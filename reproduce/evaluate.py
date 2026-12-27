"""Evaluate CUST Small x4 on one LR image (optional HR) or a complete EDSR benchmark split."""
import argparse
import csv
import hashlib
import io
import json
import math
import os
from pathlib import Path
import platform
import re
import statistics
import sys
import time

ROOT = Path(__file__).resolve().parents[1]
WEIGHT_SHA = "0c7f4fe58b6819e2f1e23b8af293d2bde734f9e7327ec6bf5739f16b41cfab29"
CONFIG = dict(dim=30, upscaling_factor=4, patch_size=[12, 14, 16, 18] * 2,
              window_size=8, group_size=10)
# Number of image pairs, PSNR and SSIM from the CUST-Small x4 row in Table 2.
PAPER = {"Set5": (5, 32.46, .8982), "Set14": (14, 28.85, .7862),
         "Urban100": (100, 26.60, .7995)}


def parse():
    p = argparse.ArgumentParser(description=__doc__)
    mode = p.add_mutually_exclusive_group(required=True)
    mode.add_argument("--lr", type=Path, help="Single low-resolution RGB PNG")
    mode.add_argument("--dataset", choices=PAPER, help="Complete EDSR benchmark split")
    p.add_argument("--hr", type=Path, help="Optional reference PNG for --lr")
    p.add_argument("--data", type=Path, help="Dataset directory containing HR and LR_bicubic/X4")
    p.add_argument("--protocol", choices=["benchmark", "demo"],
                   help="Defaults to demo for a single pair, benchmark for a dataset")
    p.add_argument("--weights", type=Path, required=True, help="Official cust_small_x4.pth")
    p.add_argument("--out", required=True, type=Path, help="New directory for CSV, metadata and PNGs")
    p.add_argument("--device", choices=["auto", "cpu", "cuda"], default="auto")
    p.add_argument("--save-images", action="store_true",
                   help="Save both SR and Bicubic images for datasets too")
    args = p.parse_args()
    if args.lr and args.data:
        p.error("--lr cannot be combined with --data")
    if args.dataset and (not args.data or args.hr or args.protocol == "demo"):
        p.error("--dataset requires --data and the benchmark protocol, without --hr")
    if args.out.exists():
        p.error("output directory already exists, choose a new --out")
    if not args.protocol:
        args.protocol = "benchmark" if args.dataset else "demo"
    return args


def sha(data):
    return hashlib.sha256(data).hexdigest()


def split_pairs(args):
    if not args.dataset:
        return [("pair", args.lr, args.hr)]
    # Use only names and file digests from the published metadata, never saved scores.
    if args.dataset == "Urban100":
        with (ROOT / "docs/study14/Urban100.csv").open(encoding="utf-8-sig", newline="") as f:
            items = [(r["image"], r["lr"], r["hr"]) for r in csv.DictReader(f)]
    else:
        inputs = json.loads((ROOT / "docs/benchmark/inputs.json").read_text("utf-8-sig"))["inputs"]
        items = [(r["image"], r["lr_hash"], r["hr_hash"]) for r in inputs
                 if r["dataset"] == args.dataset]
    if len(items) != PAPER[args.dataset][0] or len({r[0] for r in items}) != len(items):
        raise ValueError("Missing or duplicate entries in the published pair manifest")
    base = args.data
    if (base / "HR").is_dir():
        high = base / "HR"
        low = base / "LR_bicubic/X4"
        if not low.is_dir():
            low = base / "LR"
    else:
        high = low = base
    pairs = []
    for name, lhash, hhash in items:
        if not re.fullmatch(r"[A-Za-z0-9_-]+", name):
            raise ValueError("Invalid manifest entry")
        lr, hr = low / (name + "x4.png"), high / (name + ".png")
        for path, digest in ((lr, lhash), (hr, hhash)):
            if sha(path.read_bytes()) != digest:
                raise ValueError(f"EDSR benchmark PNG checksum mismatch: {path}")
        pairs.append((name, lr, hr))
    return pairs


def load_model(raw, device):
    from cust_net import CUSTNet

    torch.manual_seed(0)
    torch.set_num_threads(min(8, os.cpu_count() or 1))
    torch.backends.cudnn.benchmark = False
    torch.backends.cudnn.allow_tf32 = False
    torch.backends.cuda.matmul.allow_tf32 = False
    state = torch.load(io.BytesIO(raw), map_location="cpu", weights_only=True)
    model = CUSTNet(**CONFIG)
    model.load_state_dict(state["params"], strict=True)
    if sum(p.numel() for p in model.parameters()) != 309213:
        raise ValueError("Unexpected CUST network size")
    return model.eval().to(device)


def bicubic_x4(arr):
    """MATLAB-style symmetric extension and half-up rounding after each axis."""
    z = arr.astype(float)
    for axis in (0, 1):
        z = z.swapaxes(0, axis)
        n = len(z)
        u = (np.arange(4 * n) + .5) / 4 - .5
        k = np.floor(u).astype(int)[:, None] + np.arange(-1, 3)
        x = abs(u[:, None] - k)
        t = np.where(x <= 1, 1 - 2.5*x*x + 1.5*x**3,
                     np.where(x < 2, 2 - 4*x + 2.5*x*x - .5*x**3, 0))
        t /= t.sum(1, keepdims=True)
        ids = np.minimum(k % (2*n), 2*n - 1 - k % (2*n))
        z = np.einsum("ij,ijab->iab", t, z[ids]).swapaxes(0, axis)
        z = np.clip(np.floor(z + .5), 0, 255)
    return z.astype("uint8")


def luma(im, demo):
    # Preserve the distinct numeric conventions of the two original experiments.
    if demo:
        return 16. + im[4:-4, 4:-4].astype(float) @ np.array([65.481, 128.553, 24.966]) / 255.
    bgr = im[4:-4, 4:-4, ::-1].astype(np.float32) / 255.
    return ((np.dot(bgr, [24.966, 128.553, 65.481]) + 16.) / 255.).astype(np.float32) * 255.


def smooth(a):
    k = np.exp(-np.arange(-5, 6, dtype=float)**2 / 4.5)
    k /= k.sum()
    for axis in (0, 1):
        a = np.apply_along_axis(lambda t: np.convolve(t, k, "valid"), axis, a)
    return a


def score(a, b, demo):
    a, b = luma(a, demo), luma(b, demo)
    mse = np.mean((a - b)**2)
    psnr = 20. * np.log10(255. / np.sqrt(mse)) if mse > 0 else math.inf
    a, b = a.astype(float), b.astype(float)
    m, n = smooth(a), smooth(b)
    c1, c2 = (.01*255)**2, (.03*255)**2
    s = ((2*m*n + c1) * (2*(smooth(a*b) - m*n) + c2)) / (
        (m*m + n*n + c1) * (smooth(a*a) - m*m + smooth(b*b) - n*n + c2))
    return float(psnr), float(s.mean())


def read_png(path):
    data = path.read_bytes()
    with Image.open(io.BytesIO(data), formats=["PNG"]) as im:
        if getattr(im, "is_animated", False) or "A" in im.getbands() or "transparency" in im.info:
            raise ValueError(f"Expected an opaque single-frame PNG: {path}")
        return np.array(im.convert("RGB")), sha(data)


def evaluate(model, device, args, name, lr, hr):
    a, lhash = read_png(lr)
    h, w = a.shape[:2]
    if min(h, w) < 41:
        raise ValueError("LR dimensions must both be at least 41 pixels for reflection padding")
    if hr is not None:
        ref, hhash = read_png(hr)
        if not (0 <= ref.shape[0] - 4*h < 4 and 0 <= ref.shape[1] - 4*w < 4):
            raise ValueError(f"Bad x4 pair dimensions for {name}")
        ref = ref[:4*h, :4*w]
    demo = args.protocol == "demo"
    if demo:
        bc = np.array(Image.fromarray(a).resize((4*w, 4*h), Image.Resampling.BICUBIC))
    else:
        bc = bicubic_x4(a)
    if demo:
        x = torch.from_numpy(a).permute(2, 0, 1).unsqueeze(0).contiguous().float().to(device) / 255.
    else:
        x = torch.from_numpy(a.astype(np.float32) / 255.).permute(2, 0, 1).unsqueeze(0).contiguous().to(device)
    if device == "cuda":
        torch.cuda.synchronize()
    start = time.perf_counter()
    y = model(x)
    if device == "cuda":
        torch.cuda.synchronize()
    ms = (time.perf_counter() - start) * 1000
    if tuple(y.shape) != (1, 3, 4*h, 4*w) or not torch.isfinite(y).all():
        raise ValueError("Unexpected output dimensions or non-finite output")
    if demo:
        out = y[0].clamp(0, 1).mul(255).round().byte().permute(1, 2, 0).cpu().numpy()
    else:
        out = (y[0].cpu().clamp(0, 1).permute(1, 2, 0).numpy() * 255).round().astype("uint8")
    png = io.BytesIO()
    Image.fromarray(out).save(png, "PNG")
    if not args.dataset or args.save_images:
        (args.out / (name + "-cust.png")).write_bytes(png.getvalue())
        Image.fromarray(bc).save(args.out / (name + "-bicubic.png"))
    if hr is None:
        return dict(image=name, lr_w=w, lr_h=h, sr_w=w*4, sr_h=h*4, ms=ms,
                    lr_sha256=lhash, output_sha256=sha(png.getvalue()))
    ps, ss = score(out, ref, demo)
    pb, sb = score(bc, ref, demo)
    return dict(dataset=args.dataset or "single", image=name, branch="params", lr_w=w, lr_h=h,
                sr_w=w*4, sr_h=h*4, psnr_y_db=ps, ssim_y=ss, bc_psnr=pb, bc_ssim=sb,
                gain_psnr=ps-pb, gain_ssim=ss-sb, ms=ms,
                lr_sha256=lhash, hr_sha256=hhash, output_sha256=sha(png.getvalue()))


def write_csv(path, rows):
    with path.open("x", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=list(rows[0]))
        w.writeheader()
        w.writerows(rows)


def main():
    args = parse()
    if args.weights.stat().st_size != 2719995:
        raise ValueError("Unexpected checkpoint size. Use the author's Small x4 file.")
    raw = args.weights.read_bytes()
    if sha(raw) != WEIGHT_SHA:
        raise ValueError("Checkpoint SHA-256 mismatch. Refusing to load.")
    pairs = split_pairs(args)
    # Resolve the same repository network module used by the desktop app.
    global np, torch, Image
    import numpy as np
    import torch
    import PIL
    import einops
    from PIL import Image
    sys.path.insert(0, str(ROOT / "src"))
    device = args.device
    if device == "auto":
        device = "cuda" if torch.cuda.is_available() else "cpu"
    if device == "cuda" and not torch.cuda.is_available():
        raise RuntimeError("CUDA is unavailable. Try --device cpu.")
    model = load_model(raw, device)
    args.out.mkdir(parents=True)
    env = dict(device=device, gpu=torch.cuda.get_device_name(0) if device == "cuda" else None,
               python=platform.python_version(), torch=torch.__version__, cuda=torch.version.cuda,
               numpy=np.__version__, pillow=PIL.__version__, einops=einops.__version__,
               config=CONFIG, branch="params", precision="FP32, TF32 off", protocol=args.protocol,
               weights_sha256=WEIGHT_SHA, network_sha256=sha((ROOT / "src/cust_net.py").read_bytes()),
               benchmark_source="https://cv.snu.ac.kr/research/EDSR/benchmark.tar" if args.dataset else None,
               paper="https://arxiv.org/pdf/2607.11088#page=9")
    (args.out / "environment.json").write_text(json.dumps(env, indent=2), encoding="utf-8")
    print(f"{env['gpu'] or 'CPU'} / torch {torch.__version__} / {args.protocol}", flush=True)
    rows = []
    with torch.inference_mode():
        for _ in range(3):
            model(torch.zeros((1, 3, 128, 128), device=device))
        for pair in pairs:
            row = evaluate(model, device, args, *pair)
            if not args.dataset and not args.hr:
                print(f"Output: {row['sr_w']} x {row['sr_h']} px. No HR supplied, skipping scores.")
                (args.out / "inference.json").write_text(json.dumps(row, indent=2), encoding="utf-8")
                return
            rows.append(row)
            print(f"{row['image']}: {row['psnr_y_db']:.6f} dB / {row['ssim_y']:.7f}", flush=True)
    means = dict(dataset=args.dataset or "single", branch="params", protocol=args.protocol, n=len(rows))
    for name, key in [("psnr", "psnr_y_db"), ("ssim", "ssim_y"), ("bc_psnr", "bc_psnr"),
                      ("bc_ssim", "bc_ssim"), ("mean_ms", "ms")]:
        means[name] = statistics.mean(row[key] for row in rows)
    if args.dataset:
        _, ps, ss = PAPER[args.dataset]
        means.update(paper_psnr=ps, paper_ssim=ss, delta_psnr=means["psnr"]-ps, delta_ssim=means["ssim"]-ss)
    write_csv(args.out / "images.csv", rows)
    write_csv(args.out / "summary.csv", [means])
    print("MEAN", means)


if __name__ == "__main__":
    try:
        main()
    except (OSError, ValueError, RuntimeError, ImportError) as exc:
        sys.exit(f"Evaluation failed: {exc}")
