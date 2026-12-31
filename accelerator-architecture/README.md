# 加速器架构图谱（accelerator-architecture）

面向有计算机组成原理基础的大学生与工程师的**中文交互式技术科普网站**，主题：DCU、GPU、TPU、NPU、DPU 五类加速器的架构与功能。

- 纯静态站点（HTML/CSS/原生 JS），无构建步骤、无第三方运行时依赖（Web 字体为渐进增强，离线自动回退系统字体）。
- 所有关键事实标注**适用代际**并附**官方来源链接**；严格区分官方披露 / 业界分析 / 不予猜测；不做跨厂商 TOPS 横比；DPU 明确排除在算力指标之外。
- 示意图与交互组件全部原创（SVG/Canvas），不复制厂商架构图。

## 内容结构

| 页面 | 内容 |
|---|---|
| `index.html` | 总览：定位谱交互图、DSA 背景、五卡一览、共同架构要素、数据与对比原则 |
| `pages/dcu.html` | 海光 DCU（深算系列）：命名辨析（DCU≠DPU）、AMD 技术许可沿革、信息三级分级、DTK/DAS/DAP 生态 |
| `pages/gpu.html` | GPU：SIMT/Tensor Core、Hopper/Blackwell 与 CDNA 3 官方规格、SIMD vs SIMT 分歧动画、内存层次、NVLink/IF 互连、CUDA/ROCm |
| `pages/tpu.html` | TPU：脉动阵列 MXU、确定性执行、v1/v4 论文口径、4×4 脉动阵列步进动画、4×4×4 3D torus 悬停图、ICI/OCS、XLA/JAX |
| `pages/npu.html` | NPU：类别概念、Edge TPU/昇腾/Hexagon 官方案例、仿射量化交互演示、端侧数据流与生态碎片化 |
| `pages/dpu.html` | DPU：卸载原理、BlueField-2/3 与 Intel IPU 官方规格、基础设施卸载模拟器、DOCA；明确"非算力芯片" |
| `pages/compare.html` | 横向对比：可过滤维度对照表、官方规格速查（仅可核实数字）、Roofline 教学模型、峰值口径陷阱 |
| `pages/workloads.html` | 七类负载选型：训练/推理/HPC/推荐/端侧/云基础设施/图形，含候选、匹配点、考量与类别错误 |
| `pages/timeline.html` | 近期进展时间线（2023–2026，2023 为基线段）：五类芯片的发布/GA/上市/路线图里程碑，逐条标注状态与官方来源，可按厂商过滤（含空态提示） |
| `pages/glossary.html` | 术语表：70 余条，搜索 + 分类过滤 |
| `pages/references.html` | 全部来源清单（分级标注 + 访问日期）、版权与免责 |

## 目录结构

```
accelerator-architecture/
├── index.html              # 总览首页
├── pages/                  # 专题与功能页（10 个）
│   ├── dcu.html  gpu.html  tpu.html  npu.html  dpu.html
│   ├── compare.html  workloads.html  timeline.html
│   └── glossary.html  references.html
├── assets/
│   ├── css/style.css       # 全站设计系统（"硅上蓝图"主题）
│   ├── js/
│   │   ├── main.js         # 导航/滚动高亮/显现动效（共享）
│   │   ├── filters.js      # 对比表过滤、术语搜索、选型切换、时间线过滤+空态（共享）
│   │   ├── simt.js         # GPU 页：SIMD vs SIMT 分歧动画
│   │   ├── interconnect.js # GPU 页：互连谱系表行级口径浮层
│   │   ├── systolic.js     # TPU 页：脉动阵列矩阵-向量乘步进
│   │   ├── torus.js        # TPU 页：4×4×4 3D torus 等轴测悬停
│   │   ├── quantize.js     # NPU 页：仿射量化演示
│   │   ├── dpu-sim.js      # DPU 页：基础设施卸载模拟器
│   │   └── roofline.js     # 对比页：Roofline 教学模型（canvas）
│   └── images/             # 原创 SVG：logo、favicon、五类芯片图标
├── scripts/
│   ├── browser-regression.cjs  # 浏览器级回归（双视口 11 页断言，第 5 轮起 111 条，供后续轮次复跑）
│   └── linkcheck.sh            # 外链可达性批检（含 403 反爬白名单；第 4 轮修复全量模式 URL 提取缺陷；第 5 轮新增 hpe.com 白名单与 000 单次重试）
├── docs/
│   ├── research-notes.md   # 调研笔记：事实 → 来源 → 代际
│   ├── design.md           # 设计方案：色彩/字体/布局/组件令牌
│   └── screenshots/        # 浏览器回归截图存档（desktop-/mobile- 前缀）
└── README.md
```

## 运行方法

纯静态站点，任选一种本地方式：

```bash
cd accelerator-architecture
python3 -m http.server 8080
# 浏览器打开 http://127.0.0.1:8080
```

或直接双击 `index.html`（file:// 协议下全部功能可用，无跨域请求依赖）。

## 设计与实现说明

- **主题**："硅上蓝图"——深墨蓝工程图纸底色 + 细网格 + 制图角标；每类芯片专属强调色（DCU 蓝 / GPU 绿 / TPU 琥珀 / NPU 紫 / DPU 玫红），全站导航、卡片、图表同色编码。
- **字体**：标题 Noto Serif SC（思源宋体）× 正文 Noto Sans SC × 数据 IBM Plex Mono，均配系统中文回退栈。
- **响应式**：≤1080px 侧边栏收为抽屉；表格横滑；交互组件降级为可读静态内容。
- **可访问性**：键盘焦点可见、`aria-*` 标注、`prefers-reduced-motion` 尊重、来源角标可点击跳转。

## 来源说明

全部规格数字与事实引自官方一手资料（NVIDIA/AMD/Google/海光/华为/高通/Intel/AWS 的白皮书、数据表、文档、公告与 ISCA 论文），逐条清单见 `pages/references.html` 与 `docs/research-notes.md`，统一访问日期 2026-12-24（2024–2026 进展相关补充来源访问日期 2026-12-29；2026-12-30 做过程度回访与外链可达性批量体检，失效链接已换存档或标注；同日第 3 轮为时间线补充 2023 基线段来源 G10/A8/T8/T9，并将 403 反爬白名单固化进 `scripts/linkcheck.sh`；2026-12-31 第 4 轮补充 G11/W2/H9/N8 四组来源并复核 T9/T6 口径，径正 v5p 专博显示日期与 linkcheck 全量提取缺陷；2027-01-01 第 5 轮新增 G12（HPE Vera Rubin NVL72 官方公告，直访超时、以检索快照与第三方转载印证）与深算四号 LPDDR 版本规划报道（H8，🔶 单一媒体转述），compare 规格速查表海光 DCU 行升级为「回复口径」）。无法核实的内部细节（如海光 DCU 微架构参数）一律留白并标注信息分级（深算四号显存容量/带宽已有公司投资者互动平台回复口径，见 DCU 页分级）。商标归属各所有者；本站为教育性科普，非营利。
