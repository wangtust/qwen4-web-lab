# 调研笔记与来源清单

访问日期：2026-12-24。所有事实性内容均以以下官方/一手来源为准；第三方来源仅用于背景理解，-site- 中如需引用会明确标注"第三方/未官方确认"。

## 1. NVIDIA GPU（Hopper / Blackwell）

| 事实 | 适用代际 | 来源 |
|---|---|---|
| GH100：132 SM（SXM）、16 896 个 FP32 CUDA core、528 个第 4 代 Tensor Core、50 MB L2 | Hopper H100 (2022) | NVIDIA Hopper Architecture In-Depth（官方博客）https://developer.nvidia.com/blog/nvidia-hopper-architecture-in-depth ；Hopper 白皮书入口 https://nvidia.com/hopper-architecture-whitepaper |
| H100 SXM5：80 GB HBM3、峰值带宽 3.35 TB/s、Transformer Engine（FP8）、第 4 代 NVLink 900 GB/s、PCIe Gen5、MIG | Hopper H100 (2022) | 同上 + H100 产品页 https://www.nvidia.com/en-us/data-center/h100/ |
| SIMT 模型：warp=32 线程、分支分歧处理 | CUDA 通用 | CUDA C++ Programming Guide https://docs.nvidia.com/cuda/cuda-c-programming-guide/ |
| Blackwell：2080 亿晶体管、定制 TSMC 4NP、双 die 封装；B200 192 GB HBM3e、约 8 TB/s；第 2 代 Transformer Engine 支持 FP4/NVFP4；第 5 代 NVLink 1.8 TB/s/GPU | Blackwell B200 (2024) | https://www.nvidia.com/en-us/data-center/technologies/blackwell-architecture/ ；GB200 NVL72 https://www.nvidia.com/en-us/data-center/gb200-nvl72/ |

注：B200 的 SM 数量在不同来源间存在出入（工程样品/量产口径），站点不引用未确认的 SM 数。

## 2. AMD GPU（CDNA 3 / RDNA）

| 事实 | 适用代际 | 来源 |
|---|---|---|
| MI300X：CDNA 3、5 nm、chiplet（8 个 XCD + 有源中介层互连）、192 GB HBM3、8192-bit 位宽、峰值带宽 5.3 TB/s（白皮书 5.325）、Infinity Cache、全芯片 ECC | CDNA 3 MI300X (2023-12 发布) | AMD CDNA 3 白皮书 https://amd.com/content/dam/amd/en/documents/instinct-tech-docs/white-papers/amd-cdna-3-white-paper.pdf ；产品页 https://www.amd.com/en/products/accelerators/instinct/mi300/mi300x.html ；验收指南 https://instinct.docs.amd.com/projects/system-acceptance/en/latest/gpus/mi300x.html |
| UBB 2.0 平台：8×MI300X、1.5 TB HBM3、第 4 代 Infinity Fabric | MI300X Platform | https://www.amd.com/en/products/accelerators/instinct/mi300/platform.html |
| ROCm/HIP 开源软件栈 | 通用 | https://rocm.docs.amd.com/ ；https://github.com/ROCm |

## 3. Google TPU

| 事实 | 适用代际 | 来源 |
|---|---|---|
| TPU v1：65 536 个 8-bit MAC（256×256）脉动阵列、92 TOPS、28 MiB 软件管理片上统一缓冲、CISC 控制器、确定性执行、面向推理、2015 年起部署；论文自述对同期 CPU/GPU 在其生产负载上约 15–30× 加速、TOPS/Watt 约 30–80× | TPU v1 (ISCA 2017) | Jouppi et al., arXiv:1704.04760 https://arxiv.org/abs/1704.04760 |
| TPU v4：第 5 代 DSA/第 3 代 ML 超算；OCS 光路交换动态重构拓扑（可选扭曲 3D torus）；OCS 及光学器件 <5% 系统成本、<3% 功耗；SparseCore 加速嵌入 5–7×、仅占约 5% 芯片面积/功耗；4096 芯片 Pod 整体约 10× 于 v3 规模系统；较 v3 性能 2.1×、性能/瓦 2.7× | TPU v4 (ISCA 2023) | Jouppi et al., arXiv:2304.01433 https://arxiv.org/abs/2304.01433 |
| MXU：128×128（v5p 及更早，16K MAC/周期）与 256×256（v6e、TPU7x，128K bfloat16 MAC/周期）；乘法 bf16（及受支持代际的 INT8/FP8），累加 FP32；TensorCore=MXU+向量单元+标量单元 | 现行各代 | Google Cloud TPU 系统架构文档 https://cloud.google.com/tpu/docs/system-architecture |
| SparseCore：v5p/TPU7x 每芯片 4 个、v6e 每芯片 2 个；Pod/Slice/ICI 概念；4×4×4 cube=64 芯片（16 主机×4 芯片），cube 内铜缆 ICI、cube 间 OCS 光互连成 3D torus；v5e/v6e 为 2D 拓扑，最大 16×16=256 芯片 Pod；TPU VM | v4 及之后 | 同上 |
| 版本命名：v6e=Trillium、TPU7x=Ironwood（文档口径） | 现行 | 同上 + https://cloud.google.com/tpu |

## 4. 海光 DCU（深算系列）

| 事实 | 适用代际 | 来源 |
|---|---|---|
| 海光信息（688041.SH）产品布局为"CPU+DCU 双芯"，DCU 品牌名"深算"，定位智能计算/通用并行计算 | 全代际 | 海光官网 https://www.hygon.cn/ ；上交所公告（如 2026-08 产品公告 http://big5.sse.com.cn/disclosure/listedinfo/announcement/c/new/2026-08-14/688041_20260814_OHCJ.pdf） |
| 2016/2017 年通过与 AMD 的合资公司（海光微电子、海光集成）签署《技术许可协议》获得高端处理器（x86 CPU 核及外围）相关技术许可；招股说明书披露 | 历史沿革 | 海光信息招股说明书（上交所）；券商研究报告转述（第三方，仅作背景） |
| DCU 微架构业界普遍认为与 AMD GPGPU（Vega/CDNA 谱系）同源；海光未公开官方微架构细节 —— 站点按"业界分析、未官方确认"标注，不做断言 | 深算一号~三号 | 第三方分析（EET 等），仅背景参考 |
| 深算四号（DCU-4G）：2026-12-15 发布；多芯粒架构；延续对主流 AI 计算生态的兼容性设计；拓展显存容量与带宽；处于客户送样及生态适配阶段；同场发布下一代互连交换芯片 HySwitch 2.0 与 DTK/DAS/DAP 软件栈升级 | 深算四号 (2026-12) | 公司公告（上交所 PDF，见上）+ 官方发布会报道（网易/澎湃等，标注为媒体转述） |
| 软件栈：DTK（DCU Toolkit：编译器/数学库/通信库）、DAS（AI 软件栈）、DAP；兼容 ROCm/HIP 生态（"类 CUDA"迁移路线） | 现行 | 海光开发者社区 https://developer.sourcefind.cn/ （光源）；DTK 镜像 https://mirrors.hygon.com/dcu/ ；OpenCloudOS 适配文档（支持 K100_AI、BW1000，DTK 25.04.2）https://docs.opencloudos.org/OC9/ai-deployment/GPU-optimization-practice/hygon-deployment |
| 具体型号（Z100/K100_AI/BW1000 等）与显存/算力数字：官方公开规格书有限，型号出现在 OSV/社区适配文档中；具体峰值指标多来自第三方，站点谨慎引用并标注 | — | OpenCloudOS 文档（上）；第三方测评（标注） |

## 5. NPU（代表性官方资料）

| 事实 | 适用产品 | 来源 |
|---|---|---|
| Edge TPU：4 TOPS（INT8 定点）、约 2 W、2 TOPS/W；面向 TensorFlow Lite/LiteRT 推理 ASIC，不做训练；形态含 USB 加速棒、M.2、Mini PCIe、Dev Board Micro | Google Edge TPU | Coral 官方 FAQ https://coral.withgoogle.com/docs/edgetpu/faq ；Coral Accelerator Module 数据表 https://gweb-coral-full.uc.r.appspot.com/static/files/Coral-Accelerator-Module-datasheet.pdf |
| 昇腾（Ascend）：华为自研 AI 处理器（达芬奇架构口径见社区文章）、CANN 异构计算架构、Atlas 产品形态（训练/推理服务器、超节点）；开发者文档含 Ascend C 算子开发 | 昇腾 310/910 系列及 Atlas | 昇腾社区 https://www.hiascend.com/ ；产品形态说明 https://hiascend.com/document/detail/zh/Glossary/productform/hardwaredesc_0001.html ；华为企业业务页 https://e.huawei.com/cn/solutions/computing/ascend-computing |
| Hexagon NPU：高通 AI Engine 组件；现行设备约 45 TOPS、Snapdragon X 系列官方口径"下一代模型最高 80 TOPS"；支持 INT4 硬件加速；与 CPU/GPU/传感器中枢异构协同 | 骁龙 X 系列等 | https://www.qualcomm.com/processors/hexagon ；https://qualcomm.com/processors/ai-engine ；官方白皮书 https://qualcomm.com/content/dam/qcomm-martech/dm-assets/documents/Unlocking-on-device-generative-AI-with-an-NPU-and-heterogeneous-computing.pdf |

## 6. DPU（NVIDIA BlueField 为主，兼及 Intel IPU）

| 事实 | 适用代际 | 来源 |
|---|---|---|
| BlueField-3：第三代基础设施计算平台；最多 16 个 Armv8.2+ A78 Hercules 核（一致性 mesh、8 MB L2、16 MB LLC）；400 Gb/s 以太网或 NDR 400 Gb/s InfiniBand；DPA 可编程数据路径加速器（16 核/256 线程）；PCIe Gen5 x16；较上代 10× 加速计算、16× Arm 核、4× 密码学加速 | BlueField-3 | NVIDIA BF3 数据表（中）https://images.nvidia.cn/aem-dam/zh_cn/Solutions/networking/products/data-processing-unit/bluefield-3-dpu-datasheet-zh_CN.pdf ；BF3 官方新闻稿 https://nvidianews.nvidia.com/news/nvidia-extends-data-center-infrastructure-processing-roadmap-with-bluefield-3 ；技术博客 https://developer.nvidia.com/blog/power-the-next-wave-of-applications-with-Nvidia-BlueField-3-dpus ；用户指南 https://networking-docs.nvidia.com/bf3dpu/introduction |
| BlueField-2：8 个 64-bit Armv8 A72 核（一致性 mesh）、DDR4 控制器、RDMA 智能网卡（最高 200 Gb/s：双口 10/25/50/100 Gb/s 或单口 200 Gb/s）、嵌入式 PCIe 交换（endpoint+root complex）、DOCA SDK | BlueField-2 | BF2 数据表 https://network.nvidia.com/sites/default/files/doc-2020/pb-bluefield-2-dpu.pdf ；BF2 用户指南 https://networking-docs.nvidia.com/bluefield2vpihw/introduction |
| DOCA：NVIDIA DPU SDK（网络/存储/安全服务 API） | BlueField 全系 | https://developer.nvidia.com/doca-sdk |
| Intel IPU：E2000（Mount Evans，与 Google Cloud 联合开发，200 GbE，云/企业级 SoC IPU）；路线图：Mount Evans 为首个 ASIC IPU，后续 Oak Springs Canyon | IPU E2000 及路线图 | https://www.intel.com/content/www/us/en/products/details/networking/ipu.html ；官方路线图 fact sheet https://download.intel.com/newsroom/2022/corporate/vision/Intel-IPU-Roadmap-Fact-Sheet.pdf ；E2000 技术博客 https://medium.com/intel-tech/intel-ipu-e2000-a-collaborative-achievement-with-google-cloud-eb1dda8c0177 |

## 7. 概念性参考

- 脉动阵列（systolic array）：Kung & Leiserson 1978/1982 经典工作；TPU 文档与 Wikipedia 条目可交叉参考。
- Roofline 模型：Williams et al. 2009（用于"计算强度"教学可视化，站点自绘）。
- DSA（领域专用体系结构）："A New Golden Age for Computer Architecture"（Hennessy & Patterson, ACM Queue 2019）概念背景。
- 冯·诺依曼瓶颈：Google Cloud TPU 文档对 CPU/GPU/TPU 数据流的科普口径（已引用其页面）。

## 版权与署名原则

- 站内所有示意图均为原创绘制（SVG/Canvas），不复制厂商架构图。
- 规格数字仅引用官方白皮书/数据表/文档/论文，并标注代际与访问日期。
- 商标与产品名归属各所有厂商；本站为教育性科普，非营利。
