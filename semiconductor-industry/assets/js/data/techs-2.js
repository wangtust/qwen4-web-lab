/* 半导体产业史 · 技术专题(二):微处理器 / DRAM-NAND / 光刻 */
window.SEMI = window.SEMI || {};
SEMI.techs = SEMI.techs || [];
var T2 = SEMI.techs;

T2.push({ id: "cpu", name: "微处理器", en: "Microprocessor",
lede: "把中央处理器集成到单一芯片——计算机从「定制机器」变成「通用平台」,软件生态成为比硬件更深的护城河。",
principle: [
"微处理器的本质是可编程的大规模逻辑：取指-译码-执行循环,配合寄存器、ALU 与多级缓存;指令集架构(ISA)是软硬件之间的契约。1971 年 Intel 4004(4 位、2,300 晶体管、10µm、740kHz)源于 Busicom 计算器订单的重新设计,Hoff 提出通用化方案、Faggin 与岛正利等完成实现,以 MCS-4 套装于 1971-11-15 发布。",
"x86(8086,1978)以向后兼容策略积累出庞大的 PC 生态;Arm(1990 年代起)以精简指令集+授权模式绑定移动设备低功耗场景;两者分别代表「兼容生态」与「授权生态」两种扩张范式。",
"性能增长早期靠频率与 IPC(Dennard 红利),2005 年后转向多核、乱序执行、缓存层次与领域专用单元(GPU/NPU/TPU);芯片设计从「造更快的核」变成「组织好一堆核与存储」。" ],
bottleneck: [
"功率墙：2000 年代中期频率难以为继,多核化成为唯一路径,单线程收益递减,Amdahl 定律限制加速比。",
"生态锁定：x86 与 Arm 的护城河在编译器、操作系统与开发者;新架构(含 RISC-V)的竞争本质是生态竞争。",
"内存墙：处理器速度远超访存速度,预取/缓存/近存计算与异构集成(HBM、chiplet)成为主战场。" ],
milestones: [
{ y: "1971", t: "Intel 4004:首款商用微处理器", ty: "com" },
{ y: "1978", t: "8086:x86 架构开端(29k 晶体管)", ty: "com" },
{ y: "1985", t: "80386:32 位 x86(275k 晶体管)", ty: "com" },
{ y: "1990", t: "Arm 成立：授权模式的 RISC 生态", ty: "oth" },
{ y: "1993", t: "Pentium:品牌化与超标量时代", ty: "com" },
{ y: "2017", t: "Zen/Ryzen 与 EPYC:chiplet 反攻", ty: "com" } ],
companies: ["intel", "amd", "arm", "ibm"],
src: ["chm-4004", "edn-4004", "intel-4004-facts", "smithsonian-4004", "intel-chips-timeline", "wiki-386", "wiki-zen", "arm-newsroom", "wiki-dennard"] });

T2.push({ id: "mem", name: "DRAM 与 NAND", en: "DRAM & NAND Flash",
lede: "数字世界的「工作记忆」与「长期记忆」:DRAM 以密度与速度取胜,NAND 以成本与非易失性取胜,两者都经历了从平面到堆叠的物理极限突破。",
principle: [
"DRAM:一管一电容存储一位,电荷泄漏须周期性刷新(「动态」得名于此)。1966–68 年 IBM 的 Dennard 发明单管单元并获专利;1970-10 Intel 1103(1Kb,三管单元)成为首款商业成功产品,以约 1–2 美分/位取代磁芯内存。密度由单元面积与制程决定,演进至 10nm 级 DDR5 与 HBM(见 HBM 专题)。",
"NAND 闪存：存储单元串联成「字符串」,以电荷捕获存储、断电不丢。1980 年东芝舛冈富士雄构想,1984/1987 年 NOR/NAND 相继发表,1980 年代末商业化;平面微缩触及单元间干扰极限后,2013 年三星商用 3D V-NAND,以垂直堆叠续命,层数竞赛从 24 层推进到 300 层以上(SK hynix 2024 年量产 321 层)。",
"存储是强周期商品市场：价格波动剧烈,逆周期投资(三星 1992 年前后的扩张)与资本开支节奏决定生死;美韩日分占美、韩、日三地形成三寡头+挑战者格局。" ],
bottleneck: [
"DRAM:电容深宽比与刷新功耗逼近极限;1x/1y/1z/1a 等节点命名混乱反映微缩难度;EUV 导入节奏影响成本曲线。",
"NAND:平面缩放到 ~20nm 以下后电荷捕获层干扰不可控;3D 化的瓶颈从光刻转到刻蚀(高深宽比孔)与薄膜沉积——设备商(Lam、东京电子等)能力决定层数上限。",
"周期性：供给过剩-价格暴跌-减产-涨价的循环从未消失;AI 需求(高带宽存储)正在重塑产品组合与资本配置。" ],
milestones: [
{ y: "1966–68", t: "Dennard 单管 DRAM 单元(IBM 专利)", ty: "inv" },
{ y: "1970", t: "Intel 1103:首款商业成功 DRAM", ty: "com" },
{ y: "1980", t: "东芝闪存构想(舛冈富士雄秘密项目)", ty: "inv" },
{ y: "1987", t: "NAND 闪存 IEDM 发表", ty: "inv" },
{ y: "1992", t: "三星全球首款 64Mb DRAM,DRAM 份额第一", ty: "com" },
{ y: "2013", t: "三星 3D V-NAND 商用", ty: "com" },
{ y: "2019", t: "SK hynix 全球首个 128 层 NAND 量产", ty: "mas" },
{ y: "2024", t: "SK hynix 321 层 NAND 量产", ty: "mas" } ],
companies: ["intel", "samsung", "skhynix", "micron", "toshiba"],
src: ["nature-dram", "nature-memorylane", "intel-timeline-1103", "shmj-dram", "chm-dram", "wiki-masuoka", "wiki-nand-paper", "samsung-semi-history", "skhynix-history", "micron-idaho"] });

T2.push({ id: "litho", name: "光刻", en: "Lithography",
lede: "用「光」把电路图形刻进晶圆：光源波长与数值孔径决定最小特征尺寸,光刻机因此成为产业皇冠上的明珠,也是单点依赖最严重的设备。",
principle: [
"光学光刻将掩模图形经投影曝光到涂有光刻胶的晶圆上;分辨率近似 r = k₁·λ/NA。两个杠杆：波长 λ(g-line 436nm → i-line 365nm → KrF 248nm → ArF 干式 193nm → ArF 浸没式 193nm+水 → EUV 13.5nm)与数值孔径 NA(干式 ~0.93 → 浸没式 1.35 → High-NA EUV 0.55 但配合更短波长)。",
"机台形态从接触/接近式 aligner 进化到步进式(stepper)再到的扫描式(step-and-scan):ASML 2001 年 TWINSCAN 双工件台(测量与曝光并行)确立主流架构;2003 年首台浸没式 AT:1150i 延长 193nm 生命周期;EUV 采用反射式掩模、真空环境与锡液滴等离子光源,2006 年首批原型(imec/SUNY)、2010 年 NXE:3100、2016 年量产型 NXE:3400、2019 年 TSMC N7+ 首个 EUV 量产工艺、2023 年首台 High-NA EXE。",
"当光刻分辨率不足时,业界以多重曝光(SAQP 等)用 DUV「雕」出更细线条——中芯国际 7nm 级工艺即此路线(TechInsights 评估);代价是工序步数、成本与良率风险。" ],
bottleneck: [
"光源功率与产能：EUV 功率决定每晶圆小时产出(wafer throughput),是商业化核心指标;ASML 2013 年收购 Cymer 即为解决光源。",
"材料与掩模：EUV 光刻胶的灵敏度-粗糙度-刻蚀抗性三角权衡;EUV 掩模「无缺陷」要求与空白掩模供应链极窄。",
"单点依赖：ASML 是全球唯一 EUV 供应商,7nm 以下先进制程形成对单一荷兰公司的结构性依赖,使之成为地缘科技政策的核心标的;检测/量测(KLA)与计算光刻构成必要闭环。" ],
milestones: [
{ y: "1959–61", t: "Noyce 光刻互连与平面工艺使 IC 可量产", ty: "inv" },
{ y: "1984", t: "ASML 成立;首台 PAS 2000 步进光刻机", ty: "oth" },
{ y: "2001", t: "TWINSCAN 双工件台平台", ty: "com" },
{ y: "2003", t: "首台浸没式光刻机(AT:1150i)", ty: "com" },
{ y: "2006", t: "首批 EUV 原型机交付(imec/SUNY)", ty: "inv" },
{ y: "2016", t: "量产型 EUV NXE:3400 获批量订单", ty: "com" },
{ y: "2019", t: "TSMC N7+:首个 EUV 量产工艺", ty: "mas" },
{ y: "2023", t: "首台 High-NA(0.55)EXE 交付", ty: "com" } ],
companies: ["asml", "tsmc", "smic", "tokyo-electron", "kla"],
src: ["asml-history", "asml-euv-stories", "asml-euv-products", "tsmc-tech-7nm", "wiki-smic", "chm-ic"] });
