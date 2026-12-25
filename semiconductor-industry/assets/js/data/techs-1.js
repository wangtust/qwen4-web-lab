/* 半导体产业史 · 技术专题(一):晶体管 / 集成电路 / MOS-CMOS */
window.SEMI = window.SEMI || {};
SEMI.techs = SEMI.techs || [];
var T = SEMI.techs;

T.push({ id: "transistor", name: "晶体管", en: "Transistor",
lede: "一切计算的原子开关：用半导体控制电流,取代真空管,也奠定了整个产业的物理起点。",
principle: [
"1947 年 12 月,Bell Labs 的 Bardeen 与 Brattain 用压在锗片上的两个金接触点实现了晶体管作用：基极小电流控制集电极-发射极间的大电流(少数载流子的注入与收集),实现放大与开关。1948-06-30 公开宣布后,真空管替代进程启动;三人获 1956 年诺贝尔物理学奖。",
"此后的结型晶体管(BJT)与场效应晶体管(FET)两条路线并进。MOSFET(1959–60,Atalla 与 Kahng)以绝缘栅控制沟道,输入阻抗高、静态功耗低、易于集成,成为超大规模集成电路(VLSI)的基本单元;今天一颗 AI 加速器芯片内含数百亿个 MOSFET。",
"「摩尔定律」的本质就是晶体管的持续微缩与数量增长;而每一次架构跃迁(平面 → FinFET → GAA)都是对「栅极如何更好关住电流」这一问题的回答(见 FinFET/GAA 专题)。" ],
bottleneck: [
"短沟道效应：栅长缩至纳米级后,漏致势垒降低(DIBL)、亚阈值漏电恶化,平面结构的栅极失去对沟道的静电控制——这是 2000 年代制程放缓的物理根源。",
"功率密度与随机性：Dennard 缩放在 2000 年代中期失效后,频率红利消失;原子级掺杂的随机涨落使器件特性离散化。",
"破解路径：应变硅、High-K 金属栅(2000 年代末引入,业界通说)之后,是 FinFET/GAA 的结构性革命。" ],
milestones: [
{ y: "1947", t: "点接触晶体管演示成功(Bell Labs)", ty: "inv" },
{ y: "1954", t: "TI 世界首只商用硅晶体管", ty: "com" },
{ y: "1959–60", t: "MOSFET 发明(Bell Labs,Atalla/Kahng)", ty: "inv" },
{ y: "1999", t: "FinFET 结构提出并命名(UC Berkeley)", ty: "inv" },
{ y: "2011", t: "Intel 22nm Tri-Gate 率先高量产", ty: "mas" },
{ y: "2022", t: "三星 3nm GAA 初期生产(全球首发)", ty: "mas" },
{ y: "2025", t: "台积电 N2(首代 nanosheet GAA)量产", ty: "mas" } ],
companies: ["bell-labs", "ti", "intel", "tsmc", "samsung"],
src: ["chm-transistor", "wiki-history-transistor", "ethw-transistor", "wiki-ti", "wiki-mosfet", "wiki-finfet", "wiki-dennard", "intel-22nm", "samsung-gaa", "tsmc-tech-2nm"] });

T.push({ id: "ic", name: "集成电路", en: "Integrated Circuit",
lede: "把晶体管、电阻、电容做到同一块半导体芯片上——从构想到可量产只用了两年,电子设备的成本结构由此改写。",
principle: [
"1958-09-12,Kilby 在 TI 用锗做出首块工作集成电路(相移振荡器,约 1.3MHz),所有元件由同一半导体材料制成、以金丝互连,证明「集成」可行;1959 年 Noyce 在仙童提出并专利化的方案,用平面工艺在氧化层上蒸发铝布线互连扩散器件,使单片集成第一次具备可量产性。两人被并列为 IC 共同发明人(Kilby 获 2000 年诺贝尔物理学奖)。",
"支撑量产的是平面工艺(Hoerni,1959):二氧化硅层钝化保护 PN 结,光刻定义图形、扩散定义器件——「光刻+扩散/注入+薄膜+刻蚀」的循环至今仍是芯片制造的基础范式。",
"集成规模遵循摩尔定律：从 1960 年代的数十个器件到 2020 年代的数百亿,设计复杂度完全依赖 EDA 工具链(逻辑综合 1986 年商用化为拐点)。" ],
bottleneck: [
"良率与缺陷控制：微尘与缺陷即可造成短路/漏电,良率直接决定成本——检测/量测设备(KLA 等)与工艺控制由此成为独立产业环节。",
"互连延迟：金属互连从铝到铜(1990 年代末引入,业界通说)再到更先进材料,层数增加使 RC 延迟与功耗成为设计约束。",
"光刻分辨率极限：器件微缩最终受制于光刻波长与数值孔径(见光刻专题),EUV 之前的「多重曝光」时代即为此而生的补偿路线。" ],
milestones: [
{ y: "1958", t: "Kilby 演示首块 IC(锗,金丝互连)", ty: "inv" },
{ y: "1959", t: "Noyce 平面单片 IC 构想与专利;首只扩散型晶体管", ty: "inv" },
{ y: "1960", t: "仙童首块平面单片 IC(Jay Last 团队)", ty: "inv" },
{ y: "1965", t: "摩尔定律发表(Electronics)", ty: "oth" },
{ y: "1986", t: "Synopsys 逻辑综合商用化(设计自动化拐点)", ty: "oth" } ],
companies: ["ti", "fairchild", "intel", "ibm", "synopsys"],
src: ["kilby-paper", "dpma-kilby", "chm-ic", "chm-planar", "ethw-planar", "shmj-planar", "wiki-moore", "synopsys-40"] });

T.push({ id: "cmos", name: "MOS 与 CMOS", en: "MOSFET & CMOS",
lede: "赢得 VLSI 时代的「低功耗逻辑」:MOSFET 是器件基础,CMOS 是电路家族,二者共同支撑了今天几乎所有的数字芯片。",
principle: [
"MOSFET 以绝缘栅(早期 SiO₂,后 High-K)控制沟道导电;CMOS(互补 MOS,1963 年 Fairchild 的 Sah 与 Wanlass 发明)把 P 型与 N 型 MOS 管配对：稳态下总有一侧截止,静态功耗趋近于零,且噪声容限好、电源范围宽——天然适合大规模集成与电池供电。",
"1974 年 Dennard 缩放定律给出「尺寸缩小 → 同功率密度下频率提升」的理论框架,支撑了约三十年的性能红利;2000 年代中期功率密度触顶后,行业转向多核、专用架构与晶体管结构创新(FinFET/GAA)。",
"从 1980 年代的 VLSI 到今天的 SoC,CMOS 是默认选择;FD-SOI(绝缘体上硅)等路线(格芯等)则在射频/低功耗细分与其并行。" ],
bottleneck: [
"栅泄漏：氧化层减薄至数个原子层后出现直接隧穿漏电,2000 年代末业界以 High-K 金属栅解决(通说口径,约 45nm 世代起)。",
"变异性：随机掺杂涨落、阈值电压漂移、偏置温度不稳定性(BTI/NBTI)随微缩加剧,设计须预留裕量。",
"缩放红利消失后「更多晶体管 ≠ 更快」,产业被迫转向架构级创新——这也是 chiplet 与领域专用加速器兴起的背景。" ],
milestones: [
{ y: "1959–60", t: "MOSFET 发明与演示(Bell Labs)", ty: "inv" },
{ y: "1963", t: "CMOS 发明(Fairchild,Sah/Wanlass)", ty: "inv" },
{ y: "1974", t: "Dennard 缩放定律(IEEE JSSC)", ty: "oth" },
{ y: "2000s 末", t: "High-K 金属栅产业引入(通说口径)", ty: "oth" } ],
companies: ["fairchild", "bell-labs", "intel", "tsmc", "globalfoundries"],
src: ["wiki-mosfet", "wiki-history-transistor", "wiki-dennard", "wiki-finfet"] });
