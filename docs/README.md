# CUST ×4 · Interactive reproduction

[Open the page](index.html) · [Paper](https://doi.org/10.1007/978-3-032-37624-4_26) · [Official code](https://github.com/jwgdmkj/CUST) · [Protocol and image credits](SOURCES.md)

非官方课程项目。对 Jeongsoo Kim 的 CUST Small ×4 做小规模测试，比较 119 张标准集图像，补充真实注意力追踪、逐块干预和 JPEG 退化实验。作者与课程项目制作者的身份分开。本项目未重新训练模型。

## 本地查看 / Run locally

完整解压，双击 index.html，在 Chrome 或 Edge 使用。从顶部标签进入各章，浏览器前进、后退可切换章节。点击 EN / 中文切换语言。首页拖动滑杆，试试「全屏对比」。选一个注意力点或 JPEG 档位进入查看器。方向键调分界，WASD 平移，方括号换图，加减键缩放，Esc 返回。

Open index.html with the rest of the directory intact. Use the top navigation to switch chapters. No build system or server is required. Try the full-screen viewer, recorded attention replay, layer explorer and the three benchmark summaries. The performance numbers are from the course reproduction. Precomputed results remain available without a checkpoint.

## 可选实时推理 / Optional in-browser inference

1. 进入[本地超分](index.html#try)，选择照片或山景样图。首次使用时浏览器直接从[作者仓库](https://github.com/jwgdmkj/CUST/blob/037bfa9d912a44bfa4b3454276ce1db66150c7ac/experiments/pretrained_model/cust_small_x4.pth)下载 2,719,995 字节。校验通过后点击开始，拖动滑杆比较结果或保存 PNG。输入长边限制为 128 像素，输出最长 512 像素。
2. 相同浏览器配置和来源下，刷新后自动读取 IndexedDB 中的模型，并重新核对文件和参数。缓存有效且网页文件可用时，不需要联网。浏览器清理数据、无痕模式、换站点或更换设备可能需要重新下载。
3. 点「模型与缓存」可清除模型并停用自动加载，或导入官方 .pth 文件。若网络受限，可在作者页面点击 Download raw file 获取文件。浏览器不支持持久化时仍可在本次访问中运行。网页不上传照片。

Open Local inference to fetch the official model from its pinned upstream revision. A verified copy is kept in IndexedDB when available. The browser verifies the file and its extracted parameters on every load. Use Model & cache to disable automatic loading, clear the copy or import the official file. Photos are processed in memory. See [SOURCES.md](SOURCES.md). This folder includes neither model weights nor benchmark images.

## 本地校验 / Verification

完整解压后在本目录用 Python 3.9+ 执行 `python -I -B verify_scores.py`。脚本只依赖标准库，无需联网。它检查文件哈希、图表数据、统计和注意力记录。它不会重新生成论文结果。若更改数据或样式，须同步重新生成 records.js、layout.css 及 SHA256SUMS。

Use the verification command above to recompute the summary statistics and check the recorded attention data and file digests. It does not run inference. Keep the static tree intact, including .nojekyll and the original case of filenames. All internal links are relative so the same directory can live under a GitHub Pages project path. There is no API key or application backend.

## Citation

Jeongsoo Kim. *CUST: Clustered Unit-Level Similarity Transformer for Lightweight Image Super-Resolution*. Computer Vision – ECCV 2026, LNCS 17028, 425–444. [DOI](https://doi.org/10.1007/978-3-032-37624-4_26) · [arXiv](https://arxiv.org/abs/2607.11088)

See [CUST-LICENSE.txt](CUST-LICENSE.txt) for the upstream MIT notice. Photos have individual terms, including CC BY-SA 4.0 for the Old Hill Street Police Station photograph by Serinchii and its derived images. See [credits](SOURCES.md) before reuse.
