# CUST Small ×4 ｜从论文问题到可核验结果

[在线展示](https://long-xiao.github.io/CUST-Studio/) · [论文展示页源码](https://github.com/long-xiao/CUST-Studio/tree/main/docs) · [预印本 PDF](https://arxiv.org/pdf/2607.11088) · [正式出版](https://doi.org/10.1007/978-3-032-37624-4_26) · [原作者实现](https://github.com/jwgdmkj/CUST/tree/037bfa9d912a44bfa4b3454276ce1db66150c7ac) · [实验协议与素材出处](docs/SOURCES.md)

Jeongsoo Kim. **CUST: Clustered Unit-level Similarity Transformer for Lightweight Image Super-Resolution.** ECCV 2026, LNCS 17028, pp. 425–444. [arXiv v1](https://arxiv.org/abs/2607.11088v1) 于 2026 年 7 月 13 日提交。本站为独立课程复现。

## 为什么选这篇论文

放大窗框时，远处相似窗框可能比近处的墙面更有用。直接比较所有像素开销大，只看邻近区域又容易漏掉重复图案。CUST 先用小窗的代表特征组织相似位置，按组排序后在受限的候选范围内做注意力。分组解决去哪里找，权重解决候选之间如何分配信息。重建还包含其他分支和残差，不能把注意力连线当成最终像素的完整解释。

## 如何检查这条解释

1. 打开 [分步动画](docs/CUST-motion.html) 或在本地打开 docs/index.html。固定第 4 块查询点 A，可看到 128 个候选槽中有 15 个有效位置，前五项权重合计约 69.17%。换一个点看掩码的变化。动画的轨迹是示意，分组与权重来自模型。[原始示例](docs/window.json)
2. 在追踪器切换第 1、4、8 块。保持输入与选点不变，比较被引用的位置。模型输出图仍来自完整网络。[分层统计](docs/layers.csv)
3. 固定权重后打乱分组，或保留有效键并改为均匀加权。前者改变候选关系，后者消除键间偏好。Set14 上，仅第 8 块均匀化时平均 PSNR 下降 0.1964 dB，八块完全均匀化下降 0.6514 dB。同样两个范围下，打乱分组的五种子平均降幅分别为 0.0037 和 0.0277 dB。各块相互影响，不能把单块损失相加预测整网表现。[逐项记录](docs/study14/all.csv) · [汇总](docs/study14/summary.csv)
4. 保持同一低清输入，额外压缩一次再分别交给两种方法。Q50 下街牌提升 0.828 dB，山景下降 0.205 dB。按 PSNR，7 张图中 5 张退步，平均仍提升 0.142 dB。按 SSIM 则有 4 张退步。颗粒图的 PSNR 降低 0.00934 dB，SSIM 增加 0.0014669。两项变化很小，不能直接推断观感。少量较大提升会掩盖退步，应同时看分布和失败样例。[35 组记录](docs/quality.csv)

## 怎样复核标准复现

- 固定 [网络配置](https://github.com/jwgdmkj/CUST/blob/037bfa9d912a44bfa4b3454276ce1db66150c7ac/options/test/CUST_small/test_small_benchmark_x4.yml) 和 [Small ×4 参数](https://github.com/jwgdmkj/CUST/blob/037bfa9d912a44bfa4b3454276ce1db66150c7ac/experiments/pretrained_model/cust_small_x4.pth)。使用 params 分支、FP32、整图、单次推理。参数哈希及快照差异见协议。只验证推理，未重训。
- 使用 [EDSR 的 benchmark 数据源](https://cv.snu.ac.kr/research/EDSR/benchmark.tar) 中的 HR 与对应 ×4 LR。按亮度通道裁去四周各 4 px，逐图计算 PSNR 和 SSIM 后平均。基准与桌面版分块、大图和浏览器 CPU 体验分开报告。
- 打开 [论文表 2](https://arxiv.org/pdf/2607.11088#page=9)，对照 [Set5 和 Set14](docs/benchmark/CUST-images.csv) 中 run1、params 行及 [Urban100](docs/study14/Urban100.csv)。三组 PSNR 依次为 32.4532、28.8523、26.5959 dB，论文分别为 32.46、28.85、26.60 dB。接近论文报告精度，不证明训练快照完全一致。
- 在仓库根目录运行 `python -B docs/verify_scores.py`，用标准库检查导出数据、图表和哈希。该步骤不会重新执行模型。
- [运行单张推理与标准集评测](reproduce/README.md)可用官方权重和自备数据重新计算分数。另有 [桌面版测试](https://github.com/long-xiao/CUST-Studio/blob/main/src/validate.py)，用于检查分块与文件处理。仓库不分发基准原图、权重和内部复现实验包。

## 页面实现

HTML、CSS 和 JavaScript 静态文件置于 docs。预计算统计支持切换图表，Canvas 绘制连线，浏览器端推理会校验缓存，缺失时从作者仓库下载固定版本，也支持手动导入。[90 秒演示](docs/results.mp4)在分章改版前由网页交互逐帧采集，含中文字幕。推理进度经剪辑，耗时以页面记录为准。课程贡献包括选点追踪、干预、JPEG 对照、动画、展示设计和检查，模型与原始研究归原作者。大模型辅助代码、排错与文稿，结论以逐图数据为准。
