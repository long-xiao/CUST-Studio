# CUST Studio · 让小图放大四倍

**ECCV 2026 · Unofficial Reproduction**　｜　CUST Small ×4 非官方复现

[![原论文 ECCV 2026](https://img.shields.io/badge/Paper-ECCV_2026-3454B4)](https://doi.org/10.1007/978-3-032-37624-4_26)
[![原作者代码](https://img.shields.io/badge/Official_Code-CUST-24292F)](https://github.com/jwgdmkj/CUST)
[![在线交互演示](https://img.shields.io/badge/Live_Demo-4%C3%97-087E70)](https://long-xiao.github.io/CUST-Studio/)
[![原网络代码 MIT 许可](https://img.shields.io/badge/Upstream_Code-MIT-7952A5)](src/CUST-LICENSE.txt)
[![引用软件](https://img.shields.io/badge/Cite-CFF-955314)](CITATION.cff)

**[打开交互项目页](https://long-xiao.github.io/CUST-Studio/) · [原论文 PDF](https://arxiv.org/pdf/2607.11088) · [复现过程及数据](REPRODUCE.md) · [90 秒实验演示](docs/results.mp4)**

[用官方权重重跑单图与标准集](reproduce/README.md) · [比较 JPEG Q50 下的 PSNR 与 SSIM](https://long-xiao.github.io/CUST-Studio/#metric22)

通过顶部导航可分别进入网络架构、注意力追踪、标准评测和实验。追踪和干预展示预计算数据。[资料页](https://long-xiao.github.io/CUST-Studio/#film)收录改版前录制的演示。下载仓库后，可用 Chrome 或 Edge 打开 [docs/index.html](docs/index.html)。

**[在浏览器中放大图片](https://long-xiao.github.io/CUST-Studio/#try)**　选择自己的照片或山景样图，点击开始，拖动滑杆对比并导出 PNG。浏览器使用本机 CPU 运行，不需要安装 Python。整图模式先将长边限制在 128 像素，局部模式可选取原始像素，输出长边最多 512 像素。

首次进入本地超分时，浏览器从作者的 GitHub 仓库下载约 2.72 MB 权重，校验后保存在 IndexedDB。刷新时重新校验缓存。打开「模型与缓存」可手动导入官方文件，或清除缓存并停用自动加载。用户照片不上传，也不会写入模型缓存。

**桌面版快速开始**　这是 Windows 桌面工具的源码仓库。请跳到 [从源码运行](#从源码运行) 安装依赖并获取作者权重。仓库不含预训练权重、Windows 二进制包和课程内部的标准数据集图片。下文的桌面截图和离线实验展示来自本机构建。


**Windows 64 位 · 1.0.0 · 本地推理 · CUDA / CPU · 非官方课程复现**

一块街牌被放大后，字母边缘更清楚了。那些新细节可信吗？CUST Studio 把图片处理和实验放在两个入口里。先用自己的图片做 ×4 超分辨率，再打开配套实验，检查模型从哪里取信息、哪些区域容易出错。

![CUST Studio 在 Windows 上批量处理两张样图后的界面](src/docs/studio.png)

[原论文](https://doi.org/10.1007/978-3-032-37624-4_26) · [预印本](https://arxiv.org/abs/2607.11088) · [作者仓库](https://github.com/jwgdmkj/CUST) · [官方权重](https://github.com/jwgdmkj/CUST/blob/037bfa9d912a44bfa4b3454276ce1db66150c7ac/experiments/pretrained_model/cust_small_x4.pth) · [第三方说明](src/THIRD_PARTY.md)

> 这是基于 Jeongsoo Kim 的 CUST Small ×4 制作的桌面工具。模型沿用官方预训练参数。项目新增了桌面交互、批量推理、分块处理、运行记录和配套实验，未进行重新训练。

## 30 秒上手

- 将 Windows 完整包解压到可写目录，保留整个文件夹。双击 **CUST Studio.exe**。已解压的版本可直接使用，不必另装 Python、PyTorch 或 CUDA Toolkit。
- 第一次可以保留街牌示例，点击 **开始 ×4 超分辨率**。自动模式优先选择可用的 NVIDIA CUDA。首次初始化通常比后续处理慢，请等待状态栏更新。
- 左键拖动分界线。左侧是双三次插值预览，右侧是 CUST 结果。点“2×”或“4×”看局部，右键拖动平移，点“适应”回到全图。
- 点击 **打开结果目录**。软件会自动保存完整分辨率 PNG 和本次处理记录。输入文件始终保留。
- 点 **导入图片** 或按 Ctrl+O，可一次多选。新选择会替换当前队列，已保存的结果不会被删除。点开始会依次处理整个队列。
- 点 **实验与论文**，默认浏览器会打开随 Windows 包附带的 V16 离线项目页。点 **使用说明** 打开这份指南。

> 想检查 JPEG 的影响，可以对同一张图先关闭额外压缩运行一次，再选 Q50 重跑。分别打开两个输出文件，观察字母、细线和不规则纹理。JPEG 实验在输入端进行，两次输出均为 PNG。

## 功能清单

| 模块 | 行为与约束 |
|---|---|
| 图片输入 | JPG、JPEG、PNG、WebP、BMP 静态图，可单选或批量多选。按 EXIF 调正方向，透明区域合成在白底上，转为 8 位 RGB。动画请先导出单帧。 |
| 重建模型 | 固定 CUST Small ×4。宽高各乘 4，像素数乘 16。无默认缩小。输入上限 8,847,360 像素且任一边最多 8192 px。 |
| 计算设备 | 自动、NVIDIA CUDA、CPU。自动模式在 CUDA 不可用时选择 CPU。显存不足时手动改用 160 px 或 CPU。 |
| 分块 | 默认 320 px，也可选 160、480 px 或整图。整图限 1,048,576 个输入像素。小于分块尺寸时直接整图计算。 |
| JPEG 对照 | 关闭、Q95、Q90、Q75、Q50。选择质量后，以 4:4:4 单次额外编码再解码。关闭表示不再压缩，无法消除原图已有的压缩。 |
| 对比与定位 | 左键擦除式对比，滚轮 1–8 倍缩放，右键平移。两侧共享坐标。预览长边最多 2048 px，完整结果以导出的 PNG 为准。 |
| 队列 | 逐张处理，显示分块进度。一个文件解码或推理失败后继续下一张，选中失败项可查看原因。停止会等待当前计算节点结束，已保存文件保留。 |
| 结果管理 | 默认输出至程序旁的 outputs，也可选其他可写目录。自动加序号防覆盖。再次运行会产生新文件。 |
| 实验记录 | 每批写一份 JSONL，按图记录输入文件名、尺寸、设备、模型哈希、PyTorch 版本、分块、压缩、输出名、用时或失败原因。日志可能包含私人文件名，请勿直接公开。 |
| 学习资料 | 桌面界面为中文，V16 实验页支持中英文切换、两分钟导览、全屏对比与离线示例。 |

**文件名示例**　输入 `street.png`，正常输出为 `street_CUSTx4.png`。Q50 输出为 `street_Q50_CUSTx4.png`，遇到重名时依次追加 `_1`、`_2`。不保留原图 EXIF、透明通道或高位深信息。

## 配套的七部分交互实验

![预计算样本的第 4 块真实注意力追踪](src/docs/trace.png)

- **网络架构与方法。** 从浅层特征到八个主块，再到两级 PixelShuffle。动画按分窗、匹配、分组、排序、掩码、加权、归位和输出逐步播放。动画轨迹是教学表达，分组及权重来自实测。
- **注意力追踪。** 在七张示例上选点、换层、看高权重候选及距离统计，联动 Bicubic、模型结果和 HR 参考。高权重只能描述一次加权，无法单凭它判断像素因果贡献。
- **标准复现。** 查看 Set5、Set14、Urban100 的 119 张图与论文数值，切换 PSNR 和 SSIM。公开页与课程源码包只保留标准集的数值和校验信息。
- **干预实验。** 对比打乱分组与均匀化权重，查看逐块敏感性、全层强度和误差热力图。例如 Set14 上，仅在第 8 块均匀化时平均下降约 0.196 dB，全层完全均匀化下降约 0.651 dB。
- **JPEG 压力测试。** 七张样本、五种条件，共 35 组。Q50 时街牌相对 Bicubic 提升 0.828 dB，山景下降 0.205 dB。七图平均仍提高 0.142 dB，但其中五张退步。
- **浏览器试用。** 独立的 CPU 推理入口支持自选图、整图缩放或局部取样、拖动对比及导出，输入最长边 128 px。桌面端则支持大图与 GPU。
- **记录与引用。** 提供实验协议、逐图数据、复现资料、许可和论文引用。

桌面端计算用户图片的超分结果。网页追踪和干预使用预计算样本，当前没有对任意导入图片实时生成注意力图。没有对齐的高清参考时，软件不展示 PSNR 或 SSIM。

## 开发思路与实现流程

### 1. 先建立可核对的基线

固定 [作者源码快照](https://github.com/jwgdmkj/CUST/tree/037bfa9d912a44bfa4b3454276ce1db66150c7ac)，保留网络前向实现，去掉训练框架专用导入与脚本入口。以 PyTorch 的初始化函数替代 BasicSR 的同名调用。固定 30 通道、窗口 8、组尺寸 10、补丁尺寸序列 12、14、16、18 重复两次。官方权重的 `params` 分支严格匹配 309,213 个参数。

先在 128 × 128 的宇航员输入上确认像素一致，再开展三组基准和压缩、干预实验。复现数据与软件冒烟测试单独记录，方便定位模型、输入或打包环节带来的偏差。

### 2. 把计算与交互分开

```text
选取图片 → EXIF 方向与 RGB → 可选 JPEG → 整图或带上下文分块
                                         ↓
保存 PNG 与日志 ← 拼回原坐标 ← 截取有效区域 ← CUST Small ×4
       ↓
缩略预览 → 双三次与 CUST 同步查看
```

Tkinter 主线程只负责交互与预览更新。后台工作线程加载并复用模型，按队列串行推理，通过有界消息队列提交进度与结果。点击停止后在分块边界检查取消标志。已有 PyTorch 和 Tkinter 足以实现窗口和 CUDA 推理，本版无需额外的 Qt 或内置浏览器运行时。

### 3. 控制显存，同时保留边缘上下文

每块向四周最多多读 40 个低分辨率像素，推理后按 4 倍坐标裁去额外区域，再将中心部分贴回结果图。最后一块按真实尺寸收尾。边长不足 48 的输入会用边缘值补至 48 再裁回，避免模型反射填充失败。

分块改变了候选范围和分组，边界仍可能有接缝。做论文对标应使用原始评测脚本和整图口径。显存占用可以随分块减小，主内存仍需装下完整结果。3840 × 2160 输入的输出达到 15360 × 8640，仅 RGB 像素就接近 380 MiB。

### 4. 打包与验收

PyInstaller 采用 Windows 目录模式。启动时无需每次解压整套 CUDA 库。构建后对照根目录和 torch/lib 的同名 DLL，只略过长度和 SHA-256 均一致的冗余副本，保留原始构建目录作为回退。完整目录必须一起移动。使用 ZIP64 归档，再从解压副本启动图形界面，走真实按钮回调、推理和文件写入路径。

## 实测结果

测试机为 Windows x64、RTX 5070 Ti 16 GB，PyTorch 2.10.0+cu128，FP32。以下是本机观察值，不代表其他设备的速度。

| 验证项 | 结果 |
|---|---|
| 打包窗口 | 自动选择 RTX 5070 Ti，宇航员和街牌两张 128 × 128 输入均生成 512 × 512 PNG。宇航员与最早保存的 CUDA 重建逐像素一致。 |
| 1080p 压力样例 | 用三张示例构造并缩放至 1920 × 1080。默认 320 分块，输出 7680 × 4320。已预热的推理与拼接耗时 10.241 秒，PyTorch 峰值已分配显存 748.3 MiB，不含解码、写盘和驱动保留。 |
| 分块差异 | 371 × 235 合成样例用 160 分块，相对整图平均绝对误差 0.473，最大 35。改用 480 时只需一块，结果与整图一致。数值为 8 位 RGB 通道差。 |
| CPU 差异 | 宇航员样例上 CPU 相对 CUDA 的平均绝对误差 0.203，最大 11。平台和排序差异可能影响输出。 |
| 异常测试 | 透明小图白底合成、损坏文件跳过、同名保护、取消处理都已在推理模块测试。 |

首张任务可能触发运行库初始化。一次精简包验收中首张耗时约 17.7 秒，第二张约 0.067 秒，两图内容不同。日志按单张解码至写盘计时，不含最初加载模型和最后的界面刷新，不宜用两次结果计算加速比。

### 论文对照

下表使用 V16 已保存的 `params` 整图推理记录，Set5、Set14 取 run1。按亮度 Y 通道、各裁去 4 像素边界，对每张图计算再平均。桌面分块模式没有重新跑这 119 张图。

| 数据集 | 张数 | 论文 PSNR / SSIM | 复现 PSNR / SSIM | PSNR 差值 |
|---|---|---|---|---|
| Set5 | 5 | 32.46 / 0.8982 | 32.4532 / 0.89811 | −0.0068 dB |
| Set14 | 14 | 28.85 / 0.7862 | 28.8523 / 0.78637 | +0.0023 dB |
| Urban100 | 100 | 26.60 / 0.7995 | 26.5959 / 0.79945 | −0.0041 dB |

[Set5 和 Set14 汇总](src/docs/standard.csv) · [Urban100 汇总](src/docs/urban.csv) · [桌面引擎测试](src/docs/validation.json)

## 从源码运行

源码包提供程序、模型结构、样例和构建脚本。单独获取上方链接中的作者权重，保存到 `src/models/cust_small_x4.pth`。文件大小应为 2,719,995 字节。应用先核对 SHA-256，再用 `weights_only=True` 从相同字节加载，拒绝其他文件。

```text
0c7f4fe58b6819e2f1e23b8af293d2bde734f9e7327ec6bf5739f16b41cfab29
```

以下是新环境的 PowerShell 示例。在解压后的 CUST-Studio 目录运行。Windows 的 Python 3.12 x64 需带 Tcl/Tk。已经有完整桌面包的用户可以跳过这一节。

```powershell
py -3.12 -m venv .venv
.\.venv\Scripts\python.exe -m pip install torch==2.10.0 --index-url https://download.pytorch.org/whl/cu128
.\.venv\Scripts\python.exe -m pip install -r src\requirements.txt
.\.venv\Scripts\python.exe src\studio.py
```

纯 CPU 构建可按 [PyTorch 官方说明](https://pytorch.org/get-started/locally/) 选择相应 wheel。本次验证的是 CUDA 版运行库及其中的 CPU 路径，未另外构建纯 CPU 安装包。

### 文件分工

| 文件 | 内容 |
|---|---|
| studio.py | 桌面窗口、队列、缩放、分割线与验收入口 |
| engine.py | 解码、权重校验、设备选择、推理、分块、输出保护和 JSONL |
| cust_net.py | 从作者 MIT 代码适配的推理网络 |
| samples/ | 街牌、宇航员和山景三张 128 px 示例 |
| validate.py | 像素对照、分块、大图、CPU 与异常路径测试 |
| render.py | 将本项目 Markdown 转成离线使用说明 |
| build.py 和 slim.py | 冻结 Windows 应用，再生成精简目录 |
| research/ | 可选配套站点。Windows 本地完整版已附带，独立源码压缩包不含网站或权重。 |

### 构建并验证 Windows 程序

如需离线资料，将已获授权的 V16 站点放到 `src/research/`，保证其下直接有 index.html。原课程目录结构也支持从上级工程的 stage16/site 读取。构建脚本兼容原工程相邻的 runtime 与 deps，独立开发建议使用干净的新目录。生成目标已存在时脚本会退出，避免覆盖旧版。

```powershell
$py = ".\.venv\Scripts\python.exe"
& $py src\render.py
& $py src\validate.py qa\engine
& $py src\build.py
& $py src\slim.py
$exe = ".\release\CUST Studio\CUST Studio.exe"
Start-Process -FilePath $exe -ArgumentList "--verify-gui","qa\gui" -Wait
Get-Content qa\gui\gui.json -Encoding UTF8
& $py -m zipfile -c CUST-Studio-Win64.zip ".\release\CUST Studio"
```

验收目录请选新的空路径。GUI 测试会处理内置样片，导出当前应用窗口截图和报告后退出。检查 error 为空、errors 为空对象、results 有两项。独立环境缺少初次实验的原始 PNG 时，可将验证报告中的宇航员 RGB 摘要与随包 validation.json 比较。若精简版在其他机器无法启动，请同时检查未经精简的 dist 目录。

## 常见问题

- **窗口首次处理等待较久。** 首次 CUDA 运算需要加载运行库。确认设备标签和输出目录，等第一张完成后再判断性能。
- **显存不足或看到接缝。** 显存不足时选 160；发现边界差异时尝试更大块。小图可直接选择整图。遇到 CUDA 驱动问题可手动选择 CPU 并重试。
- **程序找不到文件。** 完整解压到本地可写目录，确认 EXE 旁有 _internal、models、samples 和 docs。不要从压缩软件预览窗口直接启动。
- **启动提示安全警告。** 个人构建没有代码签名。先核对可信来源与压缩包 SHA-256，遵循所在设备的安全策略。
- **图片能用作证据吗？** 超分辨率可能生成错误细节。文字、脸部和纹理应与原始素材核对，不适合作为身份、取证或医学结论的唯一依据。
- **会联网吗？** 桌面端载入本地权重后可离线推理。网页端首次使用本地超分时，若无有效缓存，会连接作者的 GitHub 仓库。使用本地网页文件和已缓存的权重，或手动导入官方文件，可离线运行。图片只在本机处理。

## 范围与后续计划

已完成 Windows 本地版、批量 PNG 输出、分块推理、JPEG 对照和配套实验。暂未实现文件夹递归导入、任意图片实时注意力、多个模型切换、透明通道原样保留、安装向导及代码签名。未验证全新系统和其他品牌显卡。后续优先做跨设备测试与大图接缝评估。

## 引用与许可

使用本项目的桌面工具或交互实验时，可从 GitHub 侧栏的 **Cite this repository** 复制 APA 或 BibTeX 引用，元数据见 [CITATION.cff](CITATION.cff)。引用 CUST 方法时，请引用下方原论文。项目页的[实验记录与引用](https://long-xiao.github.io/CUST-Studio/#resources)提供原论文 BibTeX。

Jeongsoo Kim. [CUST: Clustered Unit-level Similarity Transformer for Lightweight Image Super-Resolution](https://doi.org/10.1007/978-3-032-37624-4_26). ECCV 2026, LNCS 17028, pp. 425–444.

[原网络 MIT 许可](src/CUST-LICENSE.txt) · [样例、数据和实验来源](src/docs/V16-SOURCES.md) · [第三方组件](src/THIRD_PARTY.md)

本软件是独立课程项目。完整包仅用于本人本地与课程内部演示。权重、标准图局部、CUDA 库和第三方组件各有权利边界。作者代码的 MIT 许可不能自动代替其他内容的授权。新增应用代码尚未指定开源许可证，其他材料请遵守各自的授权范围。