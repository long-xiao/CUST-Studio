# CUST ×4 · 实验来源与复现协议 / Sources and protocol

## 原论文 / Research citation

Jeongsoo Kim. CUST: Clustered Unit-Level Similarity Transformer for Lightweight Image Super-Resolution. Computer Vision – ECCV 2026, LNCS 17028, pp. 425–444. [Springer 章节](https://link.springer.com/chapter/10.1007/978-3-032-37624-4_26) · [DOI](https://doi.org/10.1007/978-3-032-37624-4_26) · [arXiv v1](https://arxiv.org/abs/2607.11088v1) · [表 2](https://arxiv.org/pdf/2607.11088#page=9)

arXiv v1 提交于 2026-07-13。Springer 首次在线出版日期为 2026-09-17。本文为非官方课程复现。项目页的方法图、动态解释与附加实验由本项目制作，论文与原模型归原作者。未转载论文整图或全文。演示图中的注意力来自记录，动画展示的是选定窗口与代表的计算流程，不能把选中的键解释为对最终像素的因果贡献。

An independent course reproduction. The preprint was submitted on 13 July 2026 and the chapter was published online on 17 September. Recorded attention and explanatory animation describe selected computations. Attention scores alone do not explain causal contributions to the final image.

## 代码与权重 / Code and checkpoint

- [作者代码](https://github.com/jwgdmkj/CUST/tree/037bfa9d912a44bfa4b3454276ce1db66150c7ac) · [作者 MIT 条款](https://github.com/jwgdmkj/CUST/blob/037bfa9d912a44bfa4b3454276ce1db66150c7ac/LICENSE) · [随附许可](CUST-LICENSE.txt)。Copyright (c) 2024 Jeongsoo Kim。浏览器 CPU 实现改写为 JavaScript，使用独立 Worker。保留作者版权和许可声明。
- [网络文件](https://github.com/jwgdmkj/CUST/blob/037bfa9d912a44bfa4b3454276ce1db66150c7ac/basicsr/archs/cust_arch.py) SHA-256 `65a9924a9676ef9ee9ea4c1383de76af1354fbee0152ee68b622fe2bdd7b1b19`。
- [测试配置](https://github.com/jwgdmkj/CUST/blob/037bfa9d912a44bfa4b3454276ce1db66150c7ac/options/test/CUST_small/test_small_benchmark_x4.yml) · [Small ×4 官方权重](https://github.com/jwgdmkj/CUST/blob/037bfa9d912a44bfa4b3454276ce1db66150c7ac/experiments/pretrained_model/cust_small_x4.pth)，2,719,995 bytes，SHA-256 `0c7f4fe58b6819e2f1e23b8af293d2bde734f9e7327ec6bf5739f16b41cfab29`。公开文件内部为 net_g_497500，配置中的训练路径指向 net_g_490000，未证明与论文快照一致。
- Small ×4 uses 309,213 parameters, dim 30, patch sizes [12, 14, 16, 18] repeated twice, window 8 and group size 10. The tested checkpoint and the YAML training path have different step labels. We make no claim that the released and paper snapshots are identical.
- Browser port of the MIT-licensed implementation. The web edition excludes weights and expects the exact upstream checkpoint selected on the device. SHA-256 verifies both that file and the converted float stream. Only numerical data are read from fixed byte ranges. No checkpoint code or pickle is executed. Closing or reloading the page clears the session. Both the published page and the course archive include seven precomputed examples. Neither bundles weights. To run inference on a new image offline, first download the official checkpoint and select it locally. No license covering separate redistribution of pretrained tensors is assumed here.
- 公开页与课程源码包均不含权重，七组预计算样例可以离线浏览。自选图片推理需先获取上述官方 .pth 文件并在本机选择。本地推理不上传访客选择的内容，只在浏览器内处理。语言偏好可存于 localStorage。打开外部论文、作者仓库或数据源会访问相应网站。使用托管版会产生正常的静态资源请求。图像导出由浏览器保存到访客设备。

## 图像与处理 / Image credits and changes

| 样本 | 来源与授权 | 本项目处理 |
|---|---|---|
| shutters | [Serinchii · Old Hill Street Police Station](https://commons.wikimedia.org/wiki/File:Old_Hill_Street_Police_Station.jpg) · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) | 裁切、缩放、JPEG、插值、重建、局部和误差图。这张照片的上述衍生图沿用 CC BY-SA 4.0 |
| street | [Bert Seghers · Trafalgar Square](https://commons.wikimedia.org/wiki/File:Street_sign_Trafalgar_Square.JPG) · [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | 从 1280 px 预览版裁切并缩放 |
| tetons | [Jon Sullivan · Tetons Sunrise](https://commons.wikimedia.org/wiki/File:TetonsSunrise_crop.jpg) · public domain | 裁切并缩放 |
| portrait | [NASA · Eileen Collins，经 scikit-image](https://scikit-image.org/docs/0.26.x/api/skimage.data.html#skimage.data.astronaut) · public domain | 用于课程技术比较，无代言或认可含义 |
| facade / type / grain | 本项目程序绘制 / generated for this study | 窗框、细字和固定种子 2026 的颗粒 |
| Set5 / Set14 / Urban100 | [EDSR 基准入口](https://github.com/sanghyun-son/EDSR-PyTorch#how-to-test) · [归档来源](https://cv.snu.ac.kr/research/EDSR/benchmark.tar) | 公开页和课程包只附数值与校验信息。未确认基准图逐张再分发许可 |

All adaptations of Serinchii’s photograph, including crops, resized images, JPEG variants, super-resolution results and error maps, remain under CC BY-SA 4.0. Other image credits and public domain designations are given above. No endorsement by NASA or the pictured individual is implied. Benchmark scores and digests can be checked without redistributing benchmark images. Source file hashes, preprocessing and coordinates are recorded in [manifest.json](manifest.json).

## 复核数字 / Recheck results

在 Windows RTX 5070 Ti 上使用 PyTorch 2.10.0+cu128、FP32，关闭 TF32、自动调优和自集成。选择 params 分支，以 batch 1 整图推理，RGB 裁到 [0,1] 后乘 255 取整。参考图左上对齐至 LR 的四倍。输出和参考四边各裁 4 像素，按有限范围 BT.601 Y 计算 PSNR、SSIM，峰值 255，SSIM 使用有效区域 11×11 高斯窗，σ=1.5。先算每张图再等权平均。

| ×4 | 报告值 PSNR / SSIM | 本机 PSNR / SSIM |
|---|---|---|
| Set5 | 32.46 / 0.8982 | 32.453171 / 0.898114 |
| Set14 | 28.85 / 0.7862 | 28.852290 / 0.786372 |
| Urban100 | 26.60 / 0.7995 | 26.595950 / 0.799450 |

The reported reference uses paper Table 2 at its printed precision. Full-image FP32 evaluation, batch one, no ensemble, top-left alignment, 4-pixel shave per side, BT.601 limited-range Y and per-image averaging. For the unrounded Urban100 SSIM see [urban-mean.csv](study14/urban-mean.csv). For Set5 and Set14 filter [CUST-images.csv](benchmark/CUST-images.csv) by run1 and params. All three are inference evaluations, not retraining.

- [35 组 JPEG 结果](quality.csv)以同一低分辨率输入独立编码，对比无新增压缩与 Q95、Q90、Q75、Q50。Q50 时，按 PSNR 和 SSIM 分别有 2 张和 3 张超过双三次插值。颗粒图上两项变化都很小，不能据此判断主观清晰度。整图分数不能替代识字准确率。
- [1,898 行干预记录](study14/all.csv)来自演示七图、Set5、Set14 的 26 张输入。每图一份基线，八个单块与四档全层干预各有一份均匀权重和五份随机分组结果。随机种子 2026–2030 先按图平均。均匀化使用有效键内混合分布，分组随机化在选中的位置内置换编号，两种强度的含义不同。未在 Urban100 上干预。
- Browser inference uses different arithmetic and sorting. [Nine recorded comparisons](browser-check.csv) bound the available evidence. Online controls for the other studies use precomputed records. See [attention checks](validation.json) and [intervention summary](study14/summary.csv).

页面布局参考 [Nerfies](https://nerfies.github.io/)、[Retinexformer](https://caiyuanhao1998.github.io/project/Retinexformer/)、[Distill](https://distill.pub/2017/feature-visualization/) 和 [DreamFusion](https://dreamfusion3d.github.io/)。未将第三方的代码许可扩展至本站其余素材。
