"""Compare fresh evaluate.py benchmark CSVs to the exact records used in the page."""
import argparse
import csv
import math
from pathlib import Path
import statistics
import sys

DOCS = Path(__file__).resolve().parents[1] / "docs"
SIZES = {"Set5": 5, "Set14": 14, "Urban100": 100}
FIELDS = ("psnr_y_db", "ssim_y", "bc_psnr", "bc_ssim")


def rows(path):
    with path.open(encoding="utf-8-sig", newline="") as stream:
        return list(csv.DictReader(stream))


def indexed(records, count):
    result = {row["image"]: row for row in records}
    if len(result) != count or len(records) != count:
        raise ValueError(f"Expected {count} distinct images")
    return result


def compare(directory):
    summary = rows(directory / "summary.csv")
    if len(summary) != 1 or summary[0]["protocol"] != "benchmark":
        raise ValueError("Use a complete benchmark run, not a single example")
    name = summary[0]["dataset"]
    if name not in SIZES or int(summary[0]["n"]) != SIZES[name]:
        raise ValueError("Unknown or incomplete dataset")
    actual = indexed(rows(directory / "images.csv"), SIZES[name])
    aliases = {}
    if name == "Urban100":
        ref = rows(DOCS / "study14" / "Urban100.csv")
        aliases = {"psnr_y_db": "psnr", "ssim_y": "ssim", "output_sha256": "sr"}
    else:
        ref = [r for r in rows(DOCS / "benchmark" / "CUST-images.csv")
               if (r["dataset"], r["setting"], r["branch"]) == (name, "run1", "params")]
    reference = indexed(ref, SIZES[name])
    if actual.keys() != reference.keys():
        raise ValueError(f"{name}: image lists differ")
    if any(r["dataset"] != name or r["branch"] != "params" for r in actual.values()):
        raise ValueError("Mixed datasets or parameter branches")
    matches = sum(row["output_sha256"] == reference[key][aliases.get("output_sha256", "output_sha256")]
                  for key, row in actual.items())
    print(f"{name}  matching PNG SHA-256: {matches}/{len(actual)}")
    exact = matches == len(actual)
    for field in FIELDS:
        a = [float(r[field]) for r in actual.values()]
        b = [float(reference[key][aliases.get(field, field)]) for key in actual]
        if not all(map(math.isfinite, a + b)):
            raise ValueError(f"Non-finite metric: {field}")
        delta = [abs(x - y) for x, y in zip(a, b)]
        worst = max(delta)
        suffix = f" ({list(actual)[delta.index(worst)]})" if worst else ""
        print(f"  {field:10s} mean={statistics.mean(a):.8f}  max absolute difference={worst:.8g}{suffix}")
        exact = exact and worst == 0
    return exact


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("runs", nargs="+", type=Path, help="Benchmark output directories")
    parser.add_argument("--exact", action="store_true", help="Fail on any numerical or PNG byte difference")
    args = parser.parse_args()
    results = [compare(path) for path in args.runs]
    if not all(results):
        print("Numerical precision, sorting or PNG compression can differ between systems.")
        if args.exact:
            sys.exit(1)


if __name__ == "__main__":
    try:
        main()
    except (OSError, ValueError, KeyError) as error:
        sys.exit(f"Cannot compare: {error}")
