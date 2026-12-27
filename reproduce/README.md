# CUST Small ×4 复测

从原作者的公开权重重新运行推理。单图可直接使用项目随附的街牌，标准集需另备 EDSR 的配对 PNG。仅复现推理，不涉及训练。所有命令在含 `docs`、`src` 和 `reproduce` 的项目根目录执行，输入和输出均留在本机。

## 准备环境和权重

实测环境为 Windows、Python 3.12.10、PyTorch 2.10.0+cu128 和 RTX 5070 Ti。建议使用独立虚拟环境。按 [PyTorch 安装指南](https://pytorch.org/get-started/locally/) 选择适合本机的 CPU 或 CUDA 版本，再装其余依赖。以下命令适用于与上述实测环境相同的 CUDA 12.8 配置。

```powershell
python -m pip install torch==2.10.0 --index-url https://download.pytorch.org/whl/cu128
python -m pip install -r reproduce/requirements.txt
```

下载 [原作者的 cust_small_x4.pth](https://github.com/jwgdmkj/CUST/blob/037bfa9d912a44bfa4b3454276ce1db66150c7ac/experiments/pretrained_model/cust_small_x4.pth)，选择 **Download raw file**，保存到项目根目录或改写下面的 `--weights` 路径。预期大小为 2,719,995 字节，SHA-256 为 `0c7f4fe58b6819e2f1e23b8af293d2bde734f9e7327ec6bf5739f16b41cfab29`。程序先校验大小和哈希，再对同一份字节执行 `torch.load(..., weights_only=True)`，严格加载 `params`。

默认自动选择 CUDA 或 CPU。可加 `--device cuda` 或 `--device cpu` 指定设备。每次请使用新的 `--out` 目录，避免覆盖已有输出。

## 先跑一张图

```powershell
python -B reproduce/evaluate.py --weights cust_small_x4.pth --lr docs/street-clean-lr.png --hr docs/street-hr.png --out outputs/street
```

输入 128 × 128，输出 512 × 512。查看 `pair-bicubic.png`、`pair-cust.png` 及两张 CSV。可对照 [七图实验记录](../docs/quality.csv) 的 street / none 行，双三次插值约 25.462 dB，CUST 约 34.498 dB。将低清输入改为 `docs/street-q50-lr.png`、输出目录改为 `outputs/street-q50`，即可保持参考图不变，重测 JPEG Q50。

若只有一张低清 PNG，省略 `--hr`。程序仅输出两张图和 `environment.json`、`inference.json`，不报告 PSNR、SSIM 或对论文的差值。

```powershell
python -B reproduce/evaluate.py --weights cust_small_x4.pth --lr docs/street-clean-lr.png --out outputs/no-reference
```

输入须为不透明的单帧 PNG，宽高均至少 41 像素。程序整图运行，不自动缩小或切块。大图可能超出内存或显存。若提供 HR，其宽高须分别等于 LR 对应边的 4 倍，允许右侧或下侧各多 0 至 3 像素。程序按左上角对齐，用户需保证输入与参考图内容匹配。

## 复测标准集

从 [EDSR 来源](https://github.com/sanghyun-son/EDSR-PyTorch#how-to-test) 准备 [benchmark.tar](https://cv.snu.ac.kr/research/EDSR/benchmark.tar) 中所需数据集，保留原始 PNG。将 `--data` 指向对应数据集目录。例如 `benchmark/Set5` 内应有 `HR/baby.png` 和 `LR_bicubic/X4/babyx4.png`。也支持 `HR` 与 `LR` 两个子目录，或所有配对 PNG 置于同一目录。程序按公开清单中的名称和 SHA-256 核对每一对输入，缺图或重新编码均会停止，不会把部分样本当作整套数据。

```powershell
python -B reproduce/evaluate.py --weights cust_small_x4.pth --dataset Set5 --data benchmark/Set5 --out outputs/Set5
python -B reproduce/evaluate.py --weights cust_small_x4.pth --dataset Set14 --data benchmark/Set14 --out outputs/Set14
python -B reproduce/evaluate.py --weights cust_small_x4.pth --dataset Urban100 --data benchmark/Urban100 --out outputs/Urban100
```

默认只生成 CSV 和环境记录。需要查看标准集重建结果时可加 `--save-images`，请勿未经授权再分发。只重测一张标准集图时使用 `--lr`、`--hr` 和 `--protocol benchmark`，此模式不生成整套论文对比。

| 数据集 | 图像数 | 论文 PSNR / SSIM | 项目记录 PSNR / SSIM |
| --- | ---: | ---: | ---: |
| Set5 | 5 | 32.46 / 0.8982 | 32.4532 / 0.898114 |
| Set14 | 14 | 28.85 / 0.7862 | 28.8523 / 0.786372 |
| Urban100 | 100 | 26.60 / 0.7995 | 26.5959 / 0.799450 |

- `images.csv` 记录每图得分、增益（CUST 减 Bicubic）、推理耗时和 PNG 校验值。`summary.csv` 按图等权平均。完整标准集另列实测减去[论文表 2](https://arxiv.org/pdf/2607.11088#page=9)印刷值的差异。权重快照与论文是否完全一致尚未确认。
- `environment.json` 记录软件版本、硬件、网络与权重指纹。预热 3 次，计时仅含一次前向及必要的设备同步，排除读写、插值、指标和模型加载。设备、浮点实现及排序可能影响输出，PNG 编码环境也可能影响文件哈希。
- 两种口径均固定 FP32，关闭 TF32 与 cuDNN 自动调优，批量为 1，无自集成。RGB 输出限幅取整至 8 位，四边各裁 4 像素，按 BT.601 有限范围 Y 和峰值 255 计分。SSIM 采用 11 × 11 高斯窗，σ 为 1.5，只计算有效位置。
- 单图默认 `demo`，采用 Pillow 双三次插值、设备端归一化和双精度亮度转换，复用七图展示口径。完整标准集固定 `benchmark`，采用 MATLAB 风格双三次插值、CPU 归一化和单精度亮度转换，与原评测一致。两种口径的插值基线不宜混用。

网络模块见 [src/cust_net.py](../src/cust_net.py)，保留[原作者许可](../src/CUST-LICENSE.txt)。标准集仅从 [Set5 和 Set14 清单](../docs/benchmark/inputs.json) 及 [Urban100 记录](../docs/study14/Urban100.csv) 读取名称和输入校验值，分数由当前运行计算。若只想核对已保存的网页数据，可使用 `python -B docs/verify_scores.py`。该命令无需 PyTorch 或权重。

## 重跑后核对网页记录

使用上面的三个输出目录，也可以只指定一个。以下检查只依赖 Python 标准库。

```powershell
python -B reproduce/compare.py outputs/Set5 outputs/Set14 outputs/Urban100
```

脚本将每个样本与同名项目记录配对，分别列出 CUST 与 Bicubic 两项指标的最大绝对偏差及重建 PNG 文件哈希匹配数。加入 `--exact` 要求分数和文件逐项一致。不同环境下的细微数值差异和 PNG 压缩方式可能影响结果。在[本机复测记录](verified.txt)中，119 张图与本项目原始记录逐一匹配。该检查不涉及论文作者未公布的逐图输出。
