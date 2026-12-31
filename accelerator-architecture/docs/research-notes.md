# 调研笔记与来源清单

访问日期：2026-12-24。所有事实性内容均以以下官方/一手来源为准；第三方来源仅用于背景理解，-site- 中如需引用会明确标注"第三方/未官方确认"。

## 1. NVIDIA GPU（Hopper / Blackwell）

| 事实 | 适用代际 | 来源 |
|---|---|---|
| GH100：132 SM（SXM）、16 896 个 FP32 CUDA core、528 个第 4 代 Tensor Core、50 MB L2 | Hopper H100 (2022) | NVIDIA Hopper Architecture In-Depth（官方博客）https://developer.nvidia.com/blog/nvidia-hopper-architecture-in-depth ；Hopper 白皮书入口 https://web.archive.org/web/20250521193418/https://www.nvidia.com/hopper-architecture-whitepaper/ （原 nvidia.com/hopper-architecture-whitepaper 已 404，2026-12-30 体检改存档） |
| H100 SXM5：80 GB HBM3、峰值带宽 3.35 TB/s、Transformer Engine（FP8）、第 4 代 NVLink 900 GB/s、PCIe Gen5、MIG | Hopper H100 (2022) | 同上 + H100 产品页 https://www.nvidia.com/en-us/data-center/h100/ |
| SIMT 模型：warp=32 线程、分支分歧处理 | CUDA 通用 | CUDA C++ Programming Guide https://docs.nvidia.com/cuda/cuda-c-programming-guide/index.html |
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
| 软件栈：DTK（DCU Toolkit：编译器/数学库/通信库）、DAS（AI 软件栈）、DAP；兼容 ROCm/HIP 生态（"类 CUDA"迁移路线） | 现行 | 海光开发者社区 https://developer.sourcefind.cn/ （光源）；DTK 镜像 https://mirrors.hygon.com/dcu/ （⚠️ 2026-12-30 体检无法连通，可能限区域或已停服）；OpenCloudOS 适配文档（支持 K100_AI、BW1000，DTK 25.04.2）https://docs.opencloudos.org/OC9/ai-deployment/GPU-optimization-practice/hygon-deployment |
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
| DOCA：NVIDIA DPU SDK（网络/存储/安全服务 API） | BlueField 全系 | https://developer.nvidia.com/doca （原 developer.nvidia.com/doca-sdk 已 404，2026-12-30 体检） |
| Intel IPU：E2000（Mount Evans，与 Google Cloud 联合开发，200 GbE，云/企业级 SoC IPU）；路线图：Mount Evans 为首个 ASIC IPU，后续 Oak Springs Canyon | IPU E2000 及路线图 | https://www.intel.com/content/www/us/en/products/details/networking/ipu.html ；官方路线图 fact sheet https://download.intel.com/newsroom/2022/corporate/vision/Intel-IPU-Roadmap-Fact-Sheet.pdf ；E2000 技术博客 https://medium.com/intel-tech/intel-ipu-e2000-a-collaborative-achievement-with-google-cloud-eb1dda8c0177 |

## 7. 概念性参考

- 脉动阵列（systolic array）：Kung & Leiserson 1978/1982 经典工作；TPU 文档与 Wikipedia 条目可交叉参考。
- Roofline 模型：Williams et al. 2009（用于"计算强度"教学可视化，站点自绘）。
- DSA（领域专用体系结构）："A New Golden Age for Computer Architecture"（Hennessy & Patterson, ACM Queue 2019）概念背景。
- 冯·诺依曼瓶颈：Google Cloud TPU 文档对 CPU/GPU/TPU 数据流的科普口径（已引用其页面）。

## 8. 2024–2026 补充调研（第二轮优化，访问日期 2026-12-29）

> 本轮重点：为"近期进展时间线"页（pages/timeline.html）与各专题页的代际更新收集可核实事实。
> 分级原则同前：✅ 官方一手；🔶 媒体/会议转述；路线图条目一律标注"计划"。

### 8.1 NVIDIA（GPU / DPU）

| 事实 | 适用代际 | 来源 |
|---|---|---|
| Blackwell Ultra（B300/GB300）：NVFP4 稠密 15 PFLOPS（1.5× B200）、最高 288 GB HBM3e（12-Hi）@8 TB/s、最多 160 SM/640 个 5th Tensor Core、注意力加速 2× Blackwell；GB300 NVL72：FP4 推理 1.1 EF 稠密/1.4 EF 稀疏、20 TB HBM3e、130 TB/s NVLink 域、TGP 最高 1400 W | Blackwell Ultra（2025-03-18 GTC 发布） | NVIDIA 技术博客 Inside Blackwell Ultra（2025-08）https://developer.nvidia.com/blog/inside-nvidia-blackwell-ultra-the-chip-powering-the-ai-factory-era/ ；新闻稿 https://nvidianews.nvidia.com/news/nvidia-blackwell-ultra-ai-factory-platform-paves-way-for-age-of-ai-reasoning |
| Rubin：3360 亿晶体管（全芯片）、2 计算 die（NV-HBI）、224 SM、896 Tensor Core；HBM4 最高 288 GB @最高 22 TB/s（约 2.8× Blackwell）；NVFP4 推理 50 PFLOPS（稀疏）/训练 35 PFLOPS（稠密）；3rd Transformer Engine；NVLink 6 3.6 TB/s/GPU；PCIe Gen6 ×16；2026-01-05 CES 发布、2026-03-16 GTC 宣布全面投产、合作伙伴产品 2026 下半年上市 | Rubin（2026） | CES 新闻稿 https://investor.nvidia.com/news/press-release-details/2026/NVIDIA-Kicks-Off-the-Next-Generation-of-AI-With-Rubin--Six-New-Chips-One-Incredible-AI-Supercomputer/ ；GTC 新闻稿 https://nvidianews.nvidia.com/news/nvidia-vera-rubin-platform ；技术博客 https://developer.nvidia.com/blog/inside-nvidia-rubin-gpu-architecture-powering-the-era-of-agentic-ai/ ；产品页 https://www.nvidia.com/en-us/data-center/vera-rubin-nvl72/ |
| Vera Rubin NVL72：72 Rubin GPU + 36 Vera CPU；NVFP4 推理 3,600 PFLOPS（稀疏）、20.7 TB HBM4、机架 scale-up 260 TB/s（新闻稿口径；产品页规格表 NVLink 行记 216 TB/s，口径差异未采用）；官方宣称对比 Blackwell：MoE 训练 GPU 数 1/4、推理每瓦吞吐最高 10×、每 token 成本 1/10 | Vera Rubin NVL72（2026） | 同上 GTC 新闻稿与产品页 |
| GTC 2026 平台扩展为"七芯片、五类机柜"：新增集成 Groq 3 LPU；Groq 3 LPX 推理机柜（256 LPU、128 GB 片上 SRAM、640 TB/s scale-up）；BlueField-4 STX 存储机柜（DOCA Memos，KV cache 存储，官方称推理吞吐最高 5×）；Vera CPU 机柜（256 颗 Vera CPU，88 Olympus 核/颗） | Vera Rubin 平台（2026） | GTC 新闻稿 https://nvidianews.nvidia.com/news/nvidia-vera-rubin-platform |
| BlueField-4：800 Gb/s（2× BF3）、64× Arm Neoverse V2（Grace，6× BF3 计算）、128 GB LPDDR5X @8533 MT/s（250 GB/s）、PCIe Gen6 ×16、双 QSFP112、集成 ConnectX-9（双 die）；云网络 128K 主机（BF3 32K）、NVMe 分离 20M IOPS@4K；2025-10-28 发布，2026 随 Vera Rubin 早期上市 | BlueField-4 | 发布博客 https://blogs.nvidia.com/blog/bluefield-4-ai-factory/ ；Vera Rubin 平台技术博客（BF3/BF4 对比表）https://developer.nvidia.com/blog/inside-the-nvidia-rubin-platform-six-new-chips-one-ai-supercomputer/ ；用户指南 https://networking-docs.nvidia.com/bf4dpu/introduction |
| Rubin 合作伙伴产品出货（2026-12-30 回访确认）：CES 口径"合作伙伴产品 2026 下半年上市"兑现——Dell 官方博客宣布首批 Vera Rubin 系统（PowerRack / PowerEdge XE9812）交付 CoreWeave；Supermicro 2026-09-23 官方宣布开始出货 Vera Rubin NVL72 机架（DCBBS + DLC-2 直液冷，宣称 Scalable Unit 1,152 GPU + 331 TB HBM4）；Nscale 2026-11-18 宣布首批 Dell XE9812（Vera Rubin NVL72）上线 | Vera Rubin（2026 H2） | Supermicro IR https://ir.supermicro.com/news/news-details/2026/Supermicro-Now-Shipping-NVIDIA-Vera-Rubin-NVL72-Racks ；Dell 博客 https://www.dell.com/en-us/blog/dell-first-to-ship-systems-built-on-nvidia-vera-rubin-platform-to-coreweave ；Nscale https://www.nscale.com/press-releases/nscale-first-nvidia-vera-rubin-nvl72-brought-up |

### 8.2 AMD（CDNA 4）

| 事实 | 适用代际 | 来源 |
|---|---|---|
| MI350X/MI355X（CDNA 4，2025-06-12 发布）：8× 3 nm XCD + 2× 6 nm IOD、256 CU/16,384 SP/1,024 Matrix Core、1850 亿晶体管；288 GB HBM3e @8 TB/s（8192-bit）、256 MB Infinity Cache；新增 MXFP4/MXFP6（MI350X 9.2 PF、MI355X 10.1 PF）；FP8 4.6/5 PF；FP64 72.1/78.6 TF；MI350X 风冷 1000 W、MI355X 直液冷 1400 W；平台 8× OAM = 2.3 TB HBM3e | CDNA 4（2025） | CDNA 4 白皮书 https://www.amd.com/content/dam/amd/en/documents/instinct-tech-docs/white-papers/amd-cdna-4-architecture-whitepaper.pdf ；产品页 https://www.amd.com/en/products/accelerators/instinct/mi350/mi350x.html （及 mi355x.html）；官方博客 https://www.amd.com/en/blogs/2025/amd-instinct-mi350-series-and-beyond-accelerating-the-future-of-ai-and-hpc.html |
| MI350X 商用落地（2026-12-30 回访确认）：AMD 发布博客称将通过主流云服务商"广泛可用"、Dell/HPE/Supermicro 集成；DigitalOcean 2026-02-19 上线 MI350X GPU Droplets（ATL1/RIC1，合约与 Spot）；AMD Newsroom 2026-11-17 转载 Neysa（印度）MI350X 裸金属集群投入运行。未见官方统一"全面上市日"，状态以实际商用渠道为准 | MI350X（2026 商用） | DigitalOcean https://www.digitalocean.com/blog/now-available-amd-instinct-mi350x-gpus ；AMD Newsroom https://newsroom.amd.com/news/neysa-scales-ai-infrastructure-india/ |

### 8.3 Google TPU（Trillium / Ironwood）

| 事实 | 适用代际 | 来源 |
|---|---|---|
| Trillium（v6e）：2024-05 公布、2024-12-11 GA；较 v5e 峰值算力 4.7×、HBM 容量/带宽与 ICI 翻倍、能效 +67%；单 Pod 256 芯片；10 万芯片/Jupiter fabric（13 Pb/s 对分带宽） | v6e（2024） | https://cloud.google.com/blog/products/compute/introducing-trillium-6th-gen-tpus ；https://cloud.google.com/blog/products/compute/trillium-tpu-is-ga |
| Ironwood（TPU7x，第 7 代）：2025-04-09 公布（定位"首款面向推理时代"）、2025-11 GA；单芯片 BF16 2,307 / FP8 4,614 TFLOPS；192 GiB HBM3e（8 栈）@7.37 TB/s（容量 6×/带宽 4.5× Trillium）；ICI 双向 1.2 TB/s（6×200 GB/s）；双芯粒（每芯粒 1 TensorCore+2 SparseCore+96 GiB，D2D 为 1D ICI 的 6×）；Pod 最大 9,216 芯片（144 cube，3D torus）、FP8 42.5 EFLOPS、共享 HBM 1.77 PB；perf/W 2× Trillium；较 v5p 峰值 10×、较 v6e 单芯片 4×+；JAX/PyTorch 支持（无 TensorFlow）；Pathways | TPU7x（GA 2025-11） | https://blog.google/innovation-and-ai/infrastructure-and-cloud/google-cloud/ironwood-tpu-age-of-inference/ ；https://cloud.google.com/blog/products/compute/ironwood-tpus-and-new-axion-based-vms-for-your-ai-workloads ；文档 https://docs.cloud.google.com/tpu/docs/tpu7x 与 https://docs.cloud.google.com/docs/compute-area/tpus |

### 8.4 AWS（云端自研 AI 芯片，站点参照系）

| 事实 | 适用代际 | 来源 |
|---|---|---|
| Trainium3：2025-12-02 GA（re:Invent）；AWS 首颗 3 nm；单芯片 FP8（MXFP8）2.52 PFLOPS、144 GB HBM3e @4.9 TB/s（1.5×/1.7× Trainium2）、新增 MXFP4；Trn3 UltraServer 144 芯片（362 FP8 PFLOPs、20.7 TB HBM3e、706 TB/s）；NeuronSwitch-v1（芯片间带宽 2× Trn2）；整机柜较 Trn2 UltraServer 计算 4.4×/能效 4×/内存带宽 ~3.9×；EC2 UltraClusters 3.0 可扩展数十万芯片 | Trainium3（GA 2025-12） | https://aws.amazon.com/about-aws/whats-new/2025/12/amazon-ec2-trn3-ultraservers/ ；https://press.aboutamazon.com/2025/12/trainium3-ultraservers-now-available-enabling-customers-to-train-and-deploy-ai-models-faster-at-lower-cost |
| Project Rainier：50 万+ 颗 Trainium2 集群（印第安纳）；Trn2 UltraServer 64 芯片、NeuronLink 互连；Anthropic 等在 Trainium2 上训练 | Trainium2（2024–2025） | AWS re:Invent 2025 官方演讲回顾（AIM201 专场）；同上 Trainium3 公告中的表述 |

### 8.5 华为昇腾（NPU 案例更新）

| 事实 | 适用代际 | 来源 |
|---|---|---|
| Atlas 900 超节点：2025-03 上市，384× Ascend 910C、最大 300 PFLOPS；截至 2025-09 部署 300+ 套、服务 20+ 客户；CloudMatrix384 为华为云实例 | Atlas 900（2025） | 徐直军 HC2025 主题演讲（华为官网）https://www.huawei.com/cn/news/2025/9/hc-xu-keynote-speech |
| 芯片路标（HC2025 公布）：950PR（2026Q1，Prefill/推荐）、950DT（2026Q4，Decode/训练）、960（2027Q4，HiF4）、970（2028Q4）；950 系列 FP8 1P/FP4 2P、互联 2 TB/s（2.5× 910C）、SIMD/SIMT 双编程模型、新增 FP8/MXFP8/MXFP4/HiF8；自研 HBM：HiBL 1.0（950PR）/HiZQ 2.0（950DT，144 GB/4 TB/s）；发布灵衢 UnifiedBus 协议、开放 UB 2.0 规范；Atlas 950 超节点（最大 8,192 卡、FP8 8E/FP4 16E、互联 16 PB/s、2026Q4 计划）、Atlas 960（15,488 卡、2027Q4 计划） | 昇腾路标（2025-09 公布） | 同上（华为官网演讲全文）；中新网交叉印证 https://www.chinanews.com.cn/cj/2025/09-18/10484797.shtml |
| 2026 落地：Atlas 350 加速卡（Ascend 950PR）2026-03 上市（昇腾社区官方）；MWC 2026 Atlas 950 SuperPoD 海外发布（单柜 64 卡、最大 8,192 卡）；WAIC 2026 真机 1,024 卡（1 EFLOPS FP8/2 EFLOPS FP4、256 TB 统一内存编址、3 μs RTT）；HC2026 宣布液冷/风冷超节点提前上市（Atlas 950 液冷"业界最大规模商用超节点"、千卡 MTBF 300 小时；Atlas 850E 风冷 8–1024 卡；mxFP8 训练/mxFP4 推理官方口径） | 昇腾 950 代际（2026） | https://www.hiascend.com/activities/dynamic-news/20260320-3 ；https://www.hiascend.com/activities/dynamic-news/20260918-2 ；https://www.huawei.com/cn/news/2026/7/atlas-950-superpod ；https://www.huawei.com/cn/news/2026/3/mwc-superpod-ai |
| 供货口径（2026-10 媒体圆桌）：950PR 先供推理、出货有限；950DT 规模供货预计 2026 底–2027 初；25.6 万卡集群部署测试中；计算架构命名 Peerium | 昇腾 950（2026-10） | 🔶 中国经济网圆桌整理（数工科技转载）https://www.digit.cn/news/huawei-ascend-950-supply-peerium-2026/ |
| 12 月回访（2026-12-30 确认）：950DT 规模供货仍在"2026 底–2027 初"窗口、未见提前兑现的官方公告；2026-11-30 华为云灵衢昇腾 950 智算集群服务全球商用上线；950 超节点进入"规模商用阶段"（950PR 领先、体量不大）；2026 年昇腾发货量突破百万（供应伙伴大会）；路标更新：960DT 2027Q1 就绪、960PR 2027Q3、970/980 分别 2028/2029 | 昇腾 950/960（2026-12） | 🔶 上海证券报（徐直军圆桌）https://paper.cnstock.com/html/2026-12/01/content_2296042.htm ；第一财经（供应伙伴大会）https://m.yicai.com/news/103479632.html |

### 8.6 高通（端侧 NPU 更新）

| 事实 | 适用产品 | 来源 |
|---|---|---|
| Snapdragon X2 Elite / X2 Elite Extreme：2025-09-24 发布；Hexagon NPU 80 TOPS（INT8，较 X Elite 的 45 TOPS +78%）、"全球最快笔记本 NPU"（厂商标称）、64-bit NPU 架构、Sensing Hub 双 Micro NPU；第 3 代 Oryon CPU（最多 18 核）；设备 2026 上半年上市 | 骁龙 X2 Elite 系列 | https://www.qualcomm.com/news/releases/2025/09/new-snapdragon-x2-elite-extreme-and-snapdragon-x2-elite-are-the- |

### 8.7 Intel IPU（更新）

| 事实 | 适用代际 | 来源 |
|---|---|---|
| E2200（Mount Morgan）：Intel ARK 官方口径"2200 系列 IPU 适配器（最高 400GbE）"、TDP 85 W、上市 Q1'26、状态 Announced；Hot Chips 2025 会议披露架构：24× Neoverse N2、TSMC N5、PCIe Gen5 ×32 内置交换、P4 可编程 | E2200（2026Q1 上市口径） | ✅ Intel ARK https://www.intel.com/content/www/us/en/ark/products/series/246031/intel-infrastructure-processing-unit-e2200.html ；🔶 会议报道 https://www.servethehome.com/intel-ipu-e2200-400g-dpu-at-hot-chips-2025/ 、https://chipsandcheese.com/p/intels-e2200-mount-morgan-ipu-at |
| 2022 路线图中的 800G IPU（2025/26 窗口）：截至 2026-12 未见命名 SKU 的官方出货确认，本站不写入确定性表述 | — | 第三方路线图梳理（仅背景，不引用） |

### 8.8 本轮未采用/存疑信息（留档）

- NVIDIA 产品页规格表 NVL72 "NVLink Bandwidth 216 TB/s" 与新闻稿 "260 TB/s" 口径不一致 → 本站采用新闻稿 260 TB/s 并标注出处；每 GPU 3.6 TB/s 各来源一致。（第 2 轮注：Supermicro 出货公告中 NVL72 的 scale-up 带宽亦记 216 TB/s，与产品页规格表一致，进一步印证两口径并存。）
- MI350 系列实际出货时间未见明确官方声明 → 第 1 轮时间线仅标"📣 发布"；第 2 轮回访（2026-12-30）确认已商用（DigitalOcean 2026-02 上线、AMD Newsroom 2026-11 转载客户集群），状态徽章已更新为"✅ 已商用（云/OEM 渠道）"，但仍无官方统一"全面上市日"表述。
- 昇腾 950PR 芯片级内存容量（128 GB/1.6 TB/s）与 Atlas 350 卡级参数（112 GB HBM、FP4 1.56P、600W）来自媒体转述华为材料 → 页面仅采用 HC2025 官方演讲中的芯片级口径（FP8 1P/FP4 2P、互联 2 TB/s），卡级数字不写入。
- AWS Trainium2 具体 GA 日期未逐一核实 → 表述为"2024 年公布"（re:Invent 2025 演讲回顾口径）。
- （第 2 轮新增）《财经》杂志 2026-12-13 报道中"昇腾 950 系列……950DT 主要用于推理，950PR 主要用于训练"与 HC2025 官方路标（950PR=Prefill/推理、950DT=Decode/训练）相反，且同文另处又称 950DT"批量上市"供推理——判断为该行文表述有误 → 不采用，仅采用上海证券报/第一财经转述的徐直军官方表态口径。
- （第 2 轮新增）950DT 渠道传闻（SMM 2026-12-21：白名单配额、单台约 430 万元、九卡租赁约 9.6 万元/月等）与产业链调研纪要（2026-12-24）均为非官方渠道信息 → 不写入页面，仅留档；其中"Atlas 650E 八颗 950DT（96 GB）"称有华为官方资料确认，但本站未能定位到该一手资料，暂不收录。
- （第 2 轮新增）第三方追踪站（gpuinsights.net 等）对 MI350X/MI400 状态的汇总仅作旁证，不作为页面引用来源。

### 8.9 第 2 轮回访记录（2026-12-30）：四项"进行中"事项的结论

| 事项 | 回访结论 | 页面处理 |
|---|---|---|
| 昇腾 950DT 是否规模供货 | 否。官方口径（徐直军，2026-11/12）仍为"规模供货预计 2026 年底或 2027 年初"；950 超节点整体已进入规模商用（950PR 领先）；2026 年昇腾发货量突破百万 | timeline.html 保留 2026-10 🔶 条目，新增 2026-11/12 🔶 条目 |
| Rubin 合作伙伴产品是否上市 | 是。Dell 首批交付 CoreWeave（官方博客）；Supermicro 2026-09-23 官方宣布出货 Vera Rubin NVL72 机架；Nscale 2026-11-18 上线 | timeline.html 新增 2026-09/11 ✅ 条目 |
| MI350 出货状态 | 已商用。DigitalOcean 2026-02-19 上线 MI350X Droplets；AMD Newsroom 2026-11-17 转载 Neysa 集群运行；无官方统一"全面上市日" | timeline.html 2025-06-12 条目徽章 📣→✅（云/OEM 渠道） |
| 海光深算四号是否量产 | 否。官方公告 2026-051 原文："客户送样及生态适配阶段""尚未形成规模化销售收入"，上市时间未披露 | timeline.html 2026-12-15 条目补回访段与公告 PDF 链接，徽章维持 📣 |

深算四号发布会补充口径（🔶 媒体转述，来源：澎湃新闻 https://www.thepaper.cn/newsDetail_forward_34697304 、科创板日报/财联社 https://www.cls.cn/detail/2563090 ）：三个版本（单路/双路/四路服务器与超节点集群场景）；相较深算三号取消双精度计算单元、大幅提升低精度性能；新增 MXFP4/NVFP4；配套 192 卡超节点（一级全互连，FP4 1.2 EFLOPS、统一编址显存 55.3 TB、聚合显存带宽 1.38 PB/s）；依托 HSL（Hygon System Link）总线与海光 CPU 一致性互联、支持 P/D 分离一体化部署。公告原文 PDF：https://static.cninfo.com.cn/finalpage/2026-12-15/1225725460.PDF（巨潮资讯网，2026-12-15）。

## 9. 第 3 轮补充调研（2023 基线段，访问日期 2026-12-30）

> 本轮重点：时间线页新增 2023 基线段（2024–2026 波次到来前的状态之锚）；互连谱系表升级为可交互口径组件；时间线过滤空态；浏览器级回归脚本入库。分级原则同前：✅ 官方一手；🔶 媒体/会议转述；路线图条目一律标注"计划"。

### 9.1 2023 基线段事实表（全部 ✅ 官方一手，链接见 references.html G10/A8/T8/T9 与既有 G8/A1–A3）

| 事实 | 适用代际 | 来源 |
|---|---|---|
| Hopper/H100：2022-03-22（GTC）发布；2022-09-20 官方宣布全面投产、伙伴系统自 10 月起出货；2023-03-21（GTC 2023）官方口径"H100 自 2022 年秋季起出货（began shipping in the fall）"、DGX H100 全面投产并开放订购；云端 Azure 私有预览、OCI 限量、CoreWeave/Cirrascale GA | Hopper（2022–2023） | NVIDIA 新闻稿三则（references G10） |
| Cloud TPU v5e：2023-08-29（Cloud Next '23）公布预览——定位"迄今最具成本效益"、较 v4 训练性价比最高 2×/推理 2.5×（官方口径）、单 slice 最多 256 芯片/聚合互连 400+ Tb/s、Multislice 预览；2023-11-08 GA（MLPerf Training 3.1 口径训练性价比 2.3× v4；Anthropic Claude 服务与 Bard 等使用方为官方点名） | v5e（2023） | Google Cloud 官方博客两则（references T8） |
| Cloud TPU v5p：2023-12-06 公布（与 Gemini 同场）——单 Pod 8,960 芯片（v4 的 2 倍+）、ICI 4,800 Gbps/芯片、3D torus；较 v4 FLOPS 2×+/HBM 3×、大模型训练 2.8×（GPT-3 175B、Google 内部数据口径）、嵌入密集训练 1.9×（第二代 SparseCore）；同场公布 AI Hypercomputer 概念；2024-04-09 GA | v5p（2023-12 公布 → 2024-04 GA） | Google Cloud 官方博客两则（references T9） |
| MI300X：2023-12-06 官方宣布 available 并开始供货（产品页 Launch Date 12/06/2023）；CDNA 3、chiplet（8× 5 nm XCD + 4× 6 nm IOD）、192 GB HBM3 @ 5.3 TB/s（白皮书 5.325）、FP16 1307.4 / FP8 2614.9 TFLOPS（稠密）；UBB 2.0 平台 8 卡 1.5 TB HBM3；新闻稿点名 Microsoft（Azure ND MI300x v5）/Oracle/Meta/Dell/HPE/Lenovo/Supermicro | MI300X（2023-12） | AMD 新闻稿（references A8）+ 既有 A1–A3 |
| H200：2023-11-13（SC23）公布；141 GB HBM3e @ 4.8 TB/s、FP64 34 TFLOPS、计算口径与 H100 SXM 一致（同 GH100）、HGX H200 与 HGX H100 兼容；官方"2024 Q2 起供货" | H200（2023-11） | 第 2 轮已核实（references G8），本轮复用 |

### 9.2 第 3 轮径正与留档

- **派单错误径正（BF3）**：第 3 轮任务书将 "BF3" 列为 2023 基线段候选素材。经核实：BlueField-3 于 **2021-04-12（GTC 2021）** 发布（官方新闻稿 nvidianews "NVIDIA Extends Data Center Infrastructure Processing Roadmap with BlueField-3"，2022 Q1 送样），属 2021 年事件且 2023 年无对应官方里程碑 → **不纳入 2023 基线段**，任务书该指派有误，在此径正。
- 基线段未引入任何新的未核实数字：H200/MI300X 规格复用既有已核实来源（G8、A1–A3）；新增来源仅 G10/A8/T8/T9 四组官方新闻稿/博客。
- 互连谱系表「ⓘ 口径」浮层仅解释表内既有数字的口径归属（每 GPU 链路带宽 / 协议与系统级指标 / 平台聚合），无新增外部事实；tnote"不可横向排名"声明保留。
- 时间线过滤空态为纯交互健壮性补充：当前 9 个厂商分组均非空，空态元素默认隐藏，仅在过滤结果为 0 时显示（回归脚本以 DOM 改写模拟零结果分支验证）。

### 9.3 第 3 轮工程留档

- `scripts/browser-regression.cjs`：浏览器级回归（playwright-core + chromium headless shell），桌面 1280×900 + 移动 390×844 双视口遍历 11 页；断言控制台 0 错误、无横向溢出（桌面 scrollWidth + 移动"不可横向滚动"与元素级越界双断言）、Roofline 预设/脊点出界注记、时间线筛选与空态、互连口径浮层、内部锚点无断链；截图存 `docs/screenshots/`。结果登记于第 3 轮优化报告（/tmp/opencode/lab-optimizer/reports/accelerator-architecture-round3.md）。
- `scripts/linkcheck.sh`：外链可达性批检脚本，**403 反爬白名单固化**（intel.com / investor.nvidia.com / ir.supermicro.com / medium.com / thepaper.cn——2026-12-30 经 websearch 独立证实页面存在，非浏览器 UA 返回 403 属反爬而非失效）；mirrors.hygon.com 维持 ⚠️ 无法连通标注（Wayback 无存档）。

## 10. 第 4 轮补充调研与回访（2026-12-31）

### 10.1 gpu.html 代际速览"2022 回溯"行（H100 单独成条）

来源：NVIDIA 新闻稿 2022-03-22（GTC，references G10 第一则，本轮全文核读，200）。收录事实（均官方一手）：

- 800 亿晶体管、TSMC 4N 工艺；首个 Hopper GPU；"2022 年第三季度起上市"（原文 "available starting in the third quarter"）。
- 首个支持 PCIe Gen5、首个使用 HBM3；**发布口径**显存带宽 3 TB/s（原文 "enabling 3TB/s of memory bandwidth"）。
- Transformer Engine：Transformer 网络最高 6× 上一代（"as much as 6x versus the previous generation without losing accuracy"，发布新闻稿口径）。
- 2 代 MIG：最多 7 个完全隔离实例；首个机密计算加速器；DPX 指令最高 40× CPU / 7× 上一代 GPU。
- 4 代 NVLink + NVLink Switch：scale-up 可扩展至 256 卡（"9x higher bandwidth versus the previous generation using NVIDIA HDR Quantum InfiniBand"）。
- DGX H100：8×H100 @ 32 PFLOPS（FP8 口径）；NVLink 900 GB/s（1.5× 上一代）。

**口径并列留档（勿混用）**：① 显存带宽——发布新闻稿 3 TB/s（2022-03，未分形态）vs 架构博客 H100 SXM5 3.35 TB/s（gpu.html 正文沿用，ref-1）；② Transformer Engine——发布新闻稿"网络最高 6×"（2022-03）vs 产品页"训练最高 4×"（ref-6，本站正文沿用）——两者均为官方但文档与时点不同，速览行内已双口径并列标注。

### 10.2 compare.html 规格速查表 TPU v5p 行 + T9 日期口径径正

- v5p 行事实全部出自 T9 官方博客（本轮全文复核）：单 Pod 8,960 芯片、ICI 4,800 Gbps/芯片、3D torus、较 v4 FLOPS 2×+/HBM 3×、大模型训练 2.8×（GPT-3 175B、Google 内部数据、seq-len=2048）、第二代 SparseCore 嵌入密集 1.9×、Pod 可用 FLOPs 总规模较 v4 4× 可扩展。
- 单芯片绝对容量补充官方文档口径（本轮实抓 docs.cloud.google.com/docs/compute-area/tpus 核对无误）：v5p 95 GiB @ 2,765 GBps、BF16/FP8 各 459 TFLOPs、2 TensorCore + 4 SparseCore、ICI 1,200 GBps/芯片（文档口径与博客 4,800 Gbps 属不同表述，行内分别标注出处，不互相换算）。
- **径正（r3 记录）**：r3 将 v5p 专博记为"2023-12-06"。本轮核读：专博页面显示日期为 **December 7, 2023**；而 Gemini 1.0 公布博客（blog.google，显示 Dec 06, 2023）原文明载 "Today, we're announcing… Cloud TPU v5p"——即官宣日 12-06、专博显示日 12-07，两处官方来源相差一日。处理：时间线条目日期保持 12-06（公布日），正文新增"日期口径（第 4 轮核注）"段双口径并列；references T9 增补 Gemini 博客链接并标注径正。r3 报告③表格中"2023-12-06 TPU v5p+AI Hypercomputer 公布"之日期出处以此为准修正。

### 10.3 Vera Rubin 云侧 GA（回访窗口③兑现：OCI 官方节点出现）

- **OCI**：NVIDIA 新闻稿 2026-10-27（本轮全文核读，200）——Vera Rubin NVL72 与 Vera CPU 在 OCI 正式可用（GA）；OCI 计划扩展至多吉瓦级超集群；计划引入 HGX Rubin NVL8（8×Rubin、x86：2×64 核 Intel Xeon 6、4 TB DDR5、6.4 Tbps RDMA）；OCI Supercluster = NVL72 + Oracle Acceleron + Spectrum-X（Spectrum-6/BlueField-4）；OpenAI 为 Vera CPU 早期使用方。Oracle 官方博客同题公告（blogs.oracle.com，脚本直访 403 反爬，已固化白名单；内容以 NVIDIA 新闻稿 + DatacenterDynamics 等第三方印证）。
- **AWS**：官方 What's New 2026-12-01（本轮全文核读，200）——EC2 P7-VeraRubin UltraServer（72×Rubin 单 NVLink 域；较 P6e-GB300 算力 2.3×/显存带宽 2.4×；EFAv5 最高 115.2 Tbps/机）与 P7-Rubin（8×Rubin；较 P6-B300 算力 2.6×/显存带宽 2×）GA；经 EC2 Capacity Blocks for ML；区域美东（北弗吉尼亚）/美西（俄勒冈）。
- 时间线新增节点"2026-10/12 Vera Rubin 云侧 GA"（✅ 双方官方公告）。r2/r3 待办的"HPE/Lenovo/OCI 官方节点"中 **OCI 已兑现**；HPE/Lenovo 本轮未见官方出货节点，继续登记待办。
- 未采信：Benzinga 汇编稿"racks running at … Google Cloud, Microsoft Azure"（非 NVIDIA 官方文档，转述汇编性质，不入）。

### 10.4 深算四号：2026-12-24 投资者互动平台回复（回访窗口②：仍未量产，口径更新）

- 公司投资者互动平台回复（2026-12-24，多家财经媒体逐字转述：格隆汇·新浪/凤凰/东方财富财富号/富途，文本一致；交易所平台原页未能本机直接抓取）："目前处于客户验证与**量产准备**阶段"（公告 2026-051 口径为"客户送样及生态适配阶段"）；**首次确认具体规格**：288 GB 大容量显存、7.2 TB/s 显存带宽；原生支持 FP16、FP8 并新增 MXFP4、NVFP4；配套 HySwitch 2.0。
- 分级处理：dcu.html 信息分级 ✅ 栏新增回复口径（标注"媒体逐字转述"）；⬜ 栏维持——计算单元组织/频率/制程、片上缓存层次、**显存类型**（回复未指明；个别媒体称 HBM3e，不采信）、峰值算力与实测数据仍留白。
- 结论：量产仍未开始（"量产准备阶段"≠量产），上市时间仍无官方披露。回访窗口延续（2027 Q1–Q2）。

### 10.5 昇腾 950DT 首批交付（回访窗口①：媒体转述节点，官方一手仍缺）

- 2026-12-08"昇腾 950DT 完成首批交付并上线运行、大湾区五联智算中心全国首批实际交付上线"——每经网/环球网（新浪转载）/东方财富三家独立报道，事实内核一致；上架机型 Atlas 650E 双机版为媒体口径。
- **未见华为官方一手文档**；时间线新增 🔶 节点并明示"首批交付上线 ≠ 规模供货兑现"（11/12 条目的规模供货窗口"2026 底–2027 初"维持开放，2026-12-31 再回访仍无官方公告）。
- 未采信：36kr"12 月订购排期至 2027 年 9 月后"（单一来源，仅背景理解，不入正文）；华尔街见闻"950DT 主要用于推理、950PR 主要用于训练"（与官方命名口径相反，疑为笔误，不采信）。
- 待办：华为官方公告（如有）出现后升级该节点或修订；2027 Q1–Q2 回访规模供货兑现情况。

### 10.6 工程留档（第 4 轮）

- **linkcheck.sh 全量模式缺陷径正**：原 URL 提取正则 `[^"<>[:space:])\]]+` 中 `\]` 在 POSIX 字符类内不转义——首个 `]` 闭合类、第二个 `]` 成为类外必配字面量，全量模式提取 0 条 URL 并误报"未发现外部 URL"（exit 0 假成功）。r3 白名单自验走"指定 URL"模式未触及此缺陷。修复：`]` 置类首；另修三类提取假阳性（URL 后紧跟中文/全角标点→sed 截断；w3.org/2000/svg 命名空间 URI 跳过；fonts 预连接裸根跳过）；白名单域名连接层 000（intel.com 实测 403/000 间歇，含域名根）记 ANTI-403 而非 FAIL。
- blogs.oracle.com 固化进 403 反爬白名单（页面存在性由 NVIDIA 新闻稿与第三方报道印证）。
- browser-regression.cjs：104→**108 断言**（+H100 回溯行、+TPU v5p 行、+时间线第 4 轮节点、+DCU 回复口径）；时间线条目 28→30；头注释"10 枚过滤按钮"笔误径正为 9 枚（与断言及 r3 报告一致）。
- 回归终态：108 passed / 0 failed / 0 控制台错误；8191 端口用后释放确认。Lighthouse 本机无环境，从缺（登记）。

## 11. 第 5 轮回访与内容补充（2027-01-01）

### 11.1 compare.html 规格速查表：海光 DCU 行「回复口径」升级（本轮主线）

- 原 colspan=3"计算/内存/互连具体数字一律留白"拆为三格，逐项标注「回复口径（2026-12-24）」：计算列——原生 FP16/FP8 · 新增 MXFP4/NVFP4，峰值算力留白（无白皮书）；内存列——288 GB @ 7.2 TB/s，显存类型未指明（个别媒体称 HBM3e 不采信）；互连列——配套 HySwitch 2.0（发布会同场发布），拓扑与带宽数字留白。来源列注明"公司官方渠道但非规格书"，指向 H9 / dcu.html ref-9。
- 与 dcu.html 分级严格一致：回复口径为公司投资者互动平台回复（2026-12-24，多家财经媒体逐字转述查证），✅（转述查证）级、非规格书级；算力/类型仍 ⬜。
- 同步改动：§03 引导语（声明海光行为"唯一例外"并说明标注方式）、§01 原则③括注、维度对照表三格（代表数据类型/主内存技术/带宽量级，均标注回复口径）、tnote 第 5 轮说明。
- 回归 +1 断言：规格速查表 DCU 行无 colspan 留白且含 288 GB / 7.2 TB/s / MXFP4 / NVFP4 / 回复口径（从数据源独立推导期望值）。

### 11.2 dcu.html「同一事实的三个证据层级」案例框（次选，质量判断后执行）

- 位置：§04 信息分级三卡之后。教学点：① 公司公告（2026-12-15，官方但定性，无数字）→ ② 投资者互动平台回复（2026-12-24，定量但非规格书，原页未能本机直抓）→ ③ 媒体逐字转述（查证层——是②真实性的证据，非独立来源）；若日后出现规格书/白皮书将取代②并令③退位；任何层级都未通过的项（峰值算力/显存类型）维持 ⬜。
- 执行理由（非凑数）：三卡是**横断面**分级（现在信什么、为什么），案例框是**纵向证据演化**（一条事实如何取得证据地位、更高层级出现时如何更替）——新视角新结构，与三卡互补而非同义复述。

### 11.3 回访窗口三项（2027-01-01）

- **① 950DT 规模供货**：仍无华为官方公告——🔶 维持不摘。检索仅见自媒体单源转引"12 月订的 950DT 要 2027 年 9 月后交付"（《财经》采访经自媒体转引）——不采信，仅登记背景。
- **② 深算四号量产**：仍无量产/上市官方公告，维持 12-24 回复口径（"客户验证与量产准备阶段"）。
  - **新发现（不采信）**：同花顺 2026-12-24 原创文章引回复称"客户送样及生态适配阶段……后续将根据客户验证进度推进规模化商用"——问句时间标注 2026 年 11 月，疑为对较早回复的转引，与格隆汇/凤凰所引阶段表述不同；不作为独立口径，待互动平台原页可核时甄别（时间线条目已留透明注记）。
  - **新事实（🔶 单一媒体转述）**：南都/东方财富 2026-12-16 报道——海光规划 2027 年推出采用**国产 LPDDR 内存**的深算四号版本（面向视频生成等大规模应用；报道称 LPDDR 成本与制造难度低于 HBM）。已入时间线深算四号条目与 references H8，明示"单一媒体转述、未见公司书面公告"。
- **③ Rubin HPE/Lenovo**：**实质进展 + 径正 r4 记录**。r4 记"HPE/Lenovo 官方节点仍缺"——HPE 侧径正：HPE 官方新闻稿（GTC 2026-03-16）已发布"NVIDIA Vera Rubin NVL72 by HPE"（36× Vera CPU + 72× Rubin GPU、48RU NVIDIA MGX 机架、NVLink 6 / ConnectX-9 / BlueField-4、液冷），官方口径"**2026 年 12 月起可用**"；HPE 数据表 PSN1014929476AEEN（2026-12）佐证产品文档落地；同稿另称 HPE Compute XD700（HGX Rubin NVL8，每机架最高 128 颗 Rubin GPU）2027 年初可用。**截至 2027-01-01 未见 HPE"已出货"新闻稿**——实际交付确认待查，节点不升 ✅"已出货"。
  - 抓取说明：hpe.com 本机直访两次超时（webfetch 工具与检索快照均提示反爬），内容以 hpe.com 检索快照 + investing.com / CRN 转载印证 → references 新增 **G12 ✅（转述查证）**、时间线 Rubin 伙伴出货条目新增"回访（2027-01-01）"段。
  - Lenovo：检索见官方产品页（Vera Rubin NVL72）但直访 403 未能核实，不作证据采信——Lenovo 官方出货节点仍待。
- **另见未入**：NVIDIA SC26（2026-11-16）官方——Dell/HPE/Lenovo/Supermicro 2027 年初起出货 192-CPU **Vera HPC 机架**、Rubin HPC GPU 2028 年。属 HPC 产品线（Vera CPU 机架 ≠ Rubin NVL72 AI 机架），跨产品线不本轮混入；如未来收录需另行评估分级与页面归属。

### 11.4 工程留档（第 5 轮）

- 回归：108→**111 断言**（+compare 规格速查表 DCU 回复口径行、+dcu 证据层级案例框、+timeline HPE 回访段）；时间线条目数维持 30（回访段不新增条目，条目数断言不变）。
- linkcheck：全量复跑（新增 hpe.com 新闻稿、finance.eastmoney.com 两条外链；hpe.com 若反爬/超时按白名单规则处置并留档，结果见本轮报告）。
- Lighthouse：本机无 CLI，从缺（登记，延续 r3/r4）。

## 版权与署名原则

- 站内所有示意图均为原创绘制（SVG/Canvas），不复制厂商架构图。
- 规格数字仅引用官方白皮书/数据表/文档/论文，并标注代际与访问日期。
- 商标与产品名归属各所有厂商；本站为教育性科普，非营利。
