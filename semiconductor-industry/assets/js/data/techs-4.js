/* 半导体产业史 · 技术专题(四):HBM / AI 加速器 */
window.SEMI = window.SEMI || {};
SEMI.techs = SEMI.techs || [];
var T4 = SEMI.techs;

T4.push({ id: "hbm", name: "HBM 高带宽存储器", en: "High Bandwidth Memory",
lede: "把 DRAM 垂直堆叠、贴着计算裸片缩短总线：AI 内存墙的关键部件,也是存储三强新的战略高地。",
principle: [
"HBM 将多层 DRAM die 以硅通孔(TSV)堆叠,经硅中介层与主机(GPU/加速器)共封装;以「宽接口、低速率」换取高带宽(1024-bit 级接口),以「短距离」降低功耗与延迟。JEDEC 于 2013-10 发布首个标准 JESD235(标准化工作始于 2010 年,AMD 与存储厂商推动)。",
"演进：HBM1(2013 标准;2015 年 AMD R9 Fury X 首用)→ HBM2(2016 年三星商用)→ HBM2E(2019 年开发/2020 年 SK hynix 量产)→ HBM3(H100 世代起成为 AI 训练卡标配,业界通说口径)→ HBM3E(2024-09 SK hynix 全球首个 12 层量产)→ HBM4(JEDEC JESD270-4 标准 2025-04 发布;2025-03 SK hynix 全球首个 12 层样品;2026 年进入量产:三星 2026-02「业界首套商用」公告、美光 Q1 高量产出货、SK hynix Q2 量产出货)→ HBM4E(2026-05 三星出「业界首套」12 层样品;2026-12 SK hynix 完成开发并启动早期量产,8 层 32GB;美光记 2027 日历年量产——三社「样品/量产」起点口径并列,见时间轴 2026-05-29 与 2026-12-27 事件)。",
"HBM4 的关键变化：基座 die(base die)转向代工逻辑工艺(三星 HBM4 采用 1c DRAM+4nm 逻辑基座,官方口径),存储厂与代工厂(台积电、三星等)边界模糊——「存储器件」正在变成「存储+逻辑的异构封装系统」。" ],
bottleneck: [
"堆叠良率与散热：12 层以上堆叠的热阻、翘曲与测试(KGD)复杂度上升;良率决定有效供给。",
"认证周期：进入 NVIDIA 等头部客户供应链需漫长验证(三星、美光追赶 HBM 领导者的主要障碍之一)。",
"产能与资本：TSV、堆叠与 CoWoS 类共封装产能均紧张;HBM 消耗晶圆产能约为同容量 DDR5 的数倍(行业通说口径),挤占常规存储供给。" ],
milestones: [
{ y: "2013", t: "JEDEC HBM 标准 JESD235 发布(2013-10)", ty: "oth" },
{ y: "2015", t: "AMD R9 Fury X:首款 HBM 产品", ty: "com" },
{ y: "2016", t: "HBM2 商用(三星)", ty: "com" },
{ y: "2020", t: "HBM2E 量产(SK hynix)", ty: "mas" },
{ y: "2024", t: "全球首个 12 层 HBM3E 量产(SK hynix)", ty: "mas" },
{ y: "2025", t: "HBM4 样品→开发完成、量产体制建立(SK hynix);JEDEC HBM4 标准 JESD270-4 发布", ty: "mas" },
{ y: "2026", t: "HBM4 量产出货(三星 2 月公告/SK hynix Q2/美光 Q1,口径不一)", ty: "mas" },
{ y: "2026", t: "HBM4E 样品:三星宣布出货「业界首套」12 层 HBM4E 样品(5 月;3.6 TB/s、48GB、1c DRAM+4nm 基座,公司口径;量产「随客户日程」)", ty: "com" },
{ y: "2026", t: "HBM4E 计划:美光 FY26Q3 财报记 HBM4E(1-gamma DRAM)预计 2027 日历年量产,同报 HBM4(1-beta)高量产出货(6 月,公司口径)", ty: "oth" },
{ y: "2026", t: "HBM4E 早期量产:SK hynix 完成开发并开始量产(12 月;8 层 32GB、每脚 >16 Gbps、功耗效率较 HBM4 改善 20%,公司口径)", ty: "mas" } ],
companies: ["skhynix", "samsung", "micron", "nvidia", "amd", "tsmc"],
src: ["wiki-hbm", "cadence-hbm", "amd-furyx", "wiki-samsung", "skhynix-history", "wiki-hopper", "jedec-hbm4", "samsung-hbm4-pr", "samsung-hbm4e-pr", "micron-hbm4-pr", "micron-fq326", "skhynix-hbm4e-pr", "skhynix-q326"] });

T4.push({ id: "ai", name: "AI 加速器", en: "AI Accelerators",
lede: "从图形管线到神经网络引擎：GPU、TPU 与各类 ASIC 让「算力」本身成为半导体产业最有价值的环节。",
principle: [
"神经网络计算以大规模矩阵乘累加为核心：天然并行、对低精度(FP16/INT8/FP8)容忍,适合专用硬件。三条路线：GPU(NVIDIA,CUDA 生态+通用性)、领域 ASIC(Google TPU 自 2015 年起部署于数据中心,2017 年 ISCA 论文公开;推理成本优化)、以及各家训练/推理芯片。",
"共同技术要素：高带宽存储(HBM)、芯片间/节点内高速互连、系统级集成(rack-scale);软件生态决定采用面——CUDA 自 2007-02-16 发布,十余年积累构成 NVIDIA 最深的护城河。",
"产业后果：算力需求成为半导体周期的新主引擎(2025 年全球销售额 7917 亿美元、+25.6%,逻辑与存储增长最大,SIA 口径);价值向「加速器+HBM+先进封装+代工」的组合集中。" ],
bottleneck: [
"内存墙与互连墙：算力增速远超访存与互连带宽增速,HBM 代际(HBM3E→HBM4)与互连(NVLink/UCIe/光互连)成为节奏决定项。",
"电力与土地：数据中心电力供给成为 AI 基建的物理约束(行业通说口径),推动能效比(perf/W)成为核心指标。",
"出口管制与算力主权：美国 2022–2023 年起收紧对华先进芯片与设备出口(2023 年底进一步限制 A800/H800 等,NVIDIA 推出降规版本),各国以产业政策(CHIPS 法案、大基金)回应,「算力主权」议程化。" ],
milestones: [
{ y: "2006", t: "G80 统一着色器架构(GPU 通用计算铺垫)", ty: "oth" },
{ y: "2007", t: "CUDA 发布：GPU 通用计算平台", ty: "com" },
{ y: "2015", t: "Google TPU 部署于数据中心(内部)", ty: "com" },
{ y: "2017", t: "TPU 论文发表(ISCA),领域专用架构公开化", ty: "oth" },
{ y: "2020", t: "NVIDIA A100:AI 算力基建化", ty: "com" },
{ y: "2022", t: "NVIDIA H100/Hopper:大模型平台", ty: "com" },
{ y: "2023", t: "美国限制 A800/H800 对华出口", ty: "oth" },
{ y: "2024", t: "NVIDIA 市值突破 3 万亿美元", ty: "oth" },
{ y: "2025", t: "全球销售额 7917 亿美元创纪录,AI 为主引擎", ty: "oth" },
{ y: "2026", t: "HBM4 进入新一代 AI 平台(美光新闻稿:面向 NVIDIA Vera Rubin)", ty: "com" } ],
companies: ["nvidia", "amd", "tsmc", "skhynix", "samsung", "micron", "arm"],
src: ["wiki-cuda", "tpu-isca", "wiki-ampere", "wiki-hopper", "sia-2025", "wiki-nvidia", "wiki-hbm", "micron-hbm4-pr"] });
