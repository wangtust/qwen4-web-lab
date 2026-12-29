/* 半导体产业史 · 技术专题(三):FinFET/GAA / Chiplet / 先进封装 */
window.SEMI = window.SEMI || {};
SEMI.techs = SEMI.techs || [];
var T3 = SEMI.techs;

T3.push({ id: "node", name: "FinFET 与 GAA", en: "FinFET & Gate-All-Around",
lede: "当平面晶体管关不住电流,产业把晶体管「立了起来」:FinFET 把摩尔定律续到 5nm,GAA 完成对沟道的全包围。",
principle: [
"FinFET:沟道做成竖立的「鳍」,栅极三面包裹(tri-gate),静电控制大幅增强、漏电显著下降。结构思想来自 UC Berkeley 胡正明团队(1999 年提出并命名 FinFET);Intel 以 Tri-Gate 之名于 2011 年率先高量产(22nm),是业界首个三维晶体管量产工艺。",
"GAA/ nanosheet:栅极四面包裹沟道(纳米片/纳米线),控制力更完备,且可用片宽独立调节阈值电压。三星 3GAP 于 2022-06-30 全球首发初期生产;台积电 N2(首代 nanosheet)2025 年量产;Intel RibbonFET 等跟进——晶体管架构完成从 FinFET 到 GAA 的代际切换。2025–2026 年三大厂 GAA 工艺相继进入高量产并落地产品:台积电 N2(2025 年四季度,官方口径)、Intel 18A RibbonFET(Panther Lake 首发,2025-10 公告)、三星 2nm GAA(Exynos 2600,自称「业界首款 2nm GAA 量产」,2026 年 Galaxy S26 部分市场)。「首个 2nm」归属随口径而异。",
"同代还有背面供电(backside power delivery)入场:Intel PowerVia 与 TSMC Super Power Rail(SPR,背面直接互连)把供电网络移到晶圆背面、正面金属留给信号,成为与晶体管架构并行的新竞争轴(18A 首次将 RibbonFET+PowerVia 同时带入高量产;A16 目标 2026 年投产)。",
"注意：「3nm/2nm」等节点名是商业命名,早已不对应任何单一物理尺寸(栅长/金属间距);先进程度须看晶体管类型、间距、SRAM 密度与良率成本的综合。" ],
bottleneck: [
"FinFET 极限：5nm 以下鳍的宽高比、寄生电阻与变异性恶化;鳍数量与间距的设计规则趋硬。",
"GAA 工艺链：纳米片释放、内隔垫(inner spacer)、接触电阻与堆叠良率是新难点;设计规则变化大,IP 与 EDA 需同步迁移。",
"成本：EUV 层数与工序复杂度推高晶圆价格,先进产能资本门槛使玩家收缩到极少数;节点竞赛从「能不能」变成「值不值」。" ],
milestones: [
{ y: "1999", t: "FinFET 结构提出并命名(UC Berkeley,胡正明)", ty: "inv" },
{ y: "2011", t: "Intel 22nm Tri-Gate 率先高量产", ty: "mas" },
{ y: "2019", t: "中芯国际 14nm FinFET 宣布量产", ty: "mas" },
{ y: "2022", t: "三星 3nm GAA(3GAP)全球首发初期生产", ty: "mas" },
{ y: "2024", t: "TSMC 公布 A16:背面供电(SPR)进入路线图", ty: "oth" },
{ y: "2025", t: "台积电 N2(首代 nanosheet GAA)量产", ty: "mas" },
{ y: "2025", t: "Intel 18A(RibbonFET+PowerVia)进入高量产,Panther Lake 首发", ty: "mas" },
{ y: "2025", t: "三星宣布 2nm GAA 量产(Exynos 2600,公告口径)", ty: "mas" } ],
companies: ["intel", "tsmc", "samsung", "smic", "globalfoundries"],
src: ["wiki-finfet", "ieee-spectrum-finfet", "shmj-finfet", "intel-22nm", "ecommercetimes-trigate", "wiki-smic", "samsung-gaa", "tsmc-tech-2nm", "tsmc-a16-pr", "intel-18a-brief", "yonhap-exynos2600"] });

T3.push({ id: "chiplet", name: "Chiplet(小芯片)", en: "Chiplet / Die-to-Die",
lede: "把芯片当乐高搭：大 SoC 拆成多个已知合格小裸片,用高密度互连拼装——良率、成本与制程混搭曲线被重写。",
principle: [
"动机：光罩尺寸极限(约 26×33mm)限制单 die 面积,且 die 越大良率越低;拆分成小 die 可提升良率、允许「混合制程」(计算 die 用先进节点,IO/模拟 die 用成熟节点以省成本),并提高产品家族复用度。",
"AMD 是商业先行者：EPYC(2017-06)以多芯片模组进入服务器,Ryzen/Zen(2017-03)把多 die 思路带入消费级,Zen 2(2019)使 chiplet 架构成为消费桌面标准;Intel(UCIe 主要推动者)、苹果(自互连,如 M1 Ultra,2022,业界通说口径)与各 AI 芯片公司均走此路线。",
"UCIe 1.0 规范(2022-03-02)统一裸片到裸片互连(物理层/协议栈),目标让不同厂商的 chiplet 像内存 DIMM 一样即插即用;2.5D(硅中介层,如 CoWoS)与 3D( hybrid bonding/SoIC)是两大集成载体。" ],
bottleneck: [
"互连的带宽/延迟/功耗：die-to-die 互连密度仍远低于片内布线;UCIe 与各家私有互连(Infinity Fabric、NVLink 等)并存,生态碎片化。",
"测试与供应链：每个 die 须先「已知合格」(KGD),测试成本与多供应商协同复杂度上升。",
"封装产能：2.5D/3D 封装(尤其 CoWoS 类)产能扩张慢,长期是 AI 芯片出货的瓶颈环节(行业报道口径)。" ],
milestones: [
{ y: "2017", t: "AMD Ryzen/EPYC:chiplet 商业化元年", ty: "com" },
{ y: "2019", t: "Zen 2:chiplet 成为消费桌面标准", ty: "com" },
{ y: "2022", t: "UCIe 1.0 规范发布(2022-03-02)", ty: "oth" },
{ y: "2022", t: "苹果 M1 Ultra 自互连(通说口径)", ty: "oth" } ],
companies: ["amd", "intel", "tsmc", "arm"],
src: ["wiki-zen", "ucie-wiki", "wiki-amd", "tsmc-cowos"] });

T3.push({ id: "pkg", name: "先进封装", en: "Advanced Packaging",
lede: "当单芯片逼近光罩与良率极限,封装变成「第二制造」:互连密度、堆叠层数与基板形态决定系统性能,封装从廉价后道变为价值与定价权环节。",
principle: [
"定义:凡超出「裸片+引线框架+金/铜线键合」的互连方式都属先进封装——翻转芯片(flip-chip)、晶圆级/扇出、2.5D 中介层、3D 堆叠与 SiP。Yole 口径:2025 年先进封装价值首次超越传统封装、成为封装产业的主导 segment(2024 年约 460 亿美元、+19%)。",
"互连形态谱系:wire bonding(早期主流,手动热压)→ flip-chip/C4(IBM 1964 年随 System/360 SLT 商用;焊料凸点一次性互连全部 I/O,40 年间 IBM 芯片凸点 3→7018)→ CSP/WLCSP(1993 概念、2000 年代初量产)→ 扇出 eWLB(2009 量产)与 InFO(2016 量产)→ 2.5D 硅中介层 CoWoS(2012)与桥式 EMIB(2014 宣布/2017 量产)→ 逻辑 3D 堆叠 Foveros(2018 宣布、die-to-die 50µm)与 3D V-Cache/UltraFusion(2022)→ HBM 堆叠 die(TSV+微凸点)→ 无凸点的 Cu-Cu 混合键合(Sony 2015 全球首个量产化)。",
"为什么需要:光罩极限与良率经济推动 chiplet 化;「内存墙」推动 HBM 与宽接口;面积/功耗推动 3D 与扇出;异构集成推动把逻辑、存储、RF、光学 die 以不同工艺放进同一封装——封装成为「系统级缩放」的主战场。",
"关键工艺与材料:RDL 再布线、TSV/TGV 硅(玻璃)通孔、微凸点(间距从 C4 时代约 225µm 缩到数十 µm、混合键合 <10µm)、underfill/EMC 填缝、翘曲控制与 KGD(已知合格裸片)测试;材料侧有机基板(积层膜型,业界通称 ABF)、EMC、underfill 与下一代玻璃芯基板;设备侧键合/电镀/光刻进入封装环节(ASML 2025 年推出先进封装光刻 XT:260)。",
"代表平台:台积电 CoWoS(S/R/L 系列,2012 推出、AI 芯片「GPU+多 HBM」组合的关键)与 InFO(2016)、SoIC;Intel EMIB/Foveros/Co-EMIB;OSAT 侧 ASE 的 FOCoS/FO-PLP 与 JCET 等的高密度扇出/2.5D-3D;存储厂侧 HBM 堆叠(MR-MUF 与 TC-NCF 两条工艺路线)。",
"市场格局(Yole 口径):2024 年排名 IDM(Intel/Sony/Samsung/YMTC/SK hynix)领先、其次 OSAT 与台积电;2023 年收入前五为 ASE、Amkor、TSMC、Intel、JCET;定价权向 AI/HBM 与少数产能受限者集中。" ],
lineage: [
{ y: "1960s", t: "flip-chip/C4 生于 IBM SLT/System/360(1964);1970 MST 首个 flip-chip IC" },
{ y: "1970–80s", t: "flip-chip 限于高端主机(陶瓷封装、CTE 失配);underfill 改善可靠性" },
{ y: "1993–2000s", t: "CSP 概念(1993)→ WLCSP 高量产(2000s 初):封装贴近芯片尺寸" },
{ y: "2007–2010", t: "eWLB 扇出量产与 OSAT 授权扩散(ASE/STATS/Nanium/JCET);STATS 首创 300mm 重构晶圆" },
{ y: "2012–2016", t: "CoWoS(2012)与 InFO(2016):2.5D 中介层与扇出进入大规模量产" },
{ y: "2014–2019", t: "EMIB(2014 宣布/2017 量产)与 Foveros(2018 宣布):桥式 2.5D 与逻辑 3D" },
{ y: "2015–2022", t: "Cu-Cu 混合键合量产化(Sony 2015)→ 3D V-Cache(2022)/UltraFusion(2022):消费级 3D 集成" },
{ y: "2019–", t: "HBM 堆叠工艺路线分化:MR-MUF(SK hynix)vs TC-NCF(Samsung/Micron)" },
{ y: "2023–", t: "玻璃芯基板与面板级封装(PLP):基板形态革命试点竞赛" } ],
bottleneck: [
"微凸点与混合键合良率:翘曲、铜凸点突出控制、颗粒控制;键合设备高度集中(行业通说口径);间距缩到 <10µm 后良率窗口极窄。",
"基板与材料:有机基板(ABF 类)供给与规格迭代影响成本与尺寸;玻璃基板的可靠性(板级/系统级)尚未验证;EMC/underfill 散热规格随层数升级。",
"热:3D 堆叠与 HBM 的热流密度上升;dummy bump、EMC 热导与封装散热设计成为层数上限的决定因素。",
"KGD 测试与良率经济:chiplet 化后「先测后装」成为前提,装后几乎不可返修;测试成本与产能成为新瓶颈。",
"产能与生态:CoWoS 类产能长期紧张;平台碎片化(UCIe 等标准仍在收敛);代工/IDM/OSAT 之间的价值分配与定价权重构。" ],
milestones: [
{ y: "1964", t: "flip-chip/C4 随 System/360 SLT 商用(IBM)", ty: "inv" },
{ y: "1993", t: "CSP 概念提出(Fujitsu/Hitachi Cable)", ty: "inv" },
{ y: "2000s", t: "WLCSP 进入高量产", ty: "mas" },
{ y: "2009", t: "eWLB 扇出进入量产(Infineon+OSAT 授权)", ty: "mas" },
{ y: "2012", t: "Sony 堆叠式 CIS(Exmor RS)全球首发", ty: "com" },
{ y: "2012", t: "台积电 CoWoS 平台推出并用于 FPGA 量产", ty: "com" },
{ y: "2015", t: "Sony Cu-Cu 混合键合全球首个量产化", ty: "mas" },
{ y: "2016", t: "InFO 量产;Apple A10 首用(扇出进入主流)", ty: "mas" },
{ y: "2018", t: "Intel Foveros 宣布:逻辑-逻辑 3D 堆叠", ty: "oth" },
{ y: "2019", t: "MR-MUF 用于 HBM2E(SK hynix)", ty: "mas" },
{ y: "2022", t: "3D V-Cache(Ryzen 7 5800X3D)与 M1 Ultra(UltraFusion)", ty: "com" },
{ y: "2023", t: "Intel 公布玻璃芯基板路线", ty: "oth" },
{ y: "2025", t: "玻璃基板试点竞赛;先进封装价值超越传统封装", ty: "oth" } ],
frontier: [
"玻璃基板与 TGV:Samsung Electro-Mechanics 与住友化学合资(目标 2027 下半年量产)、Absolics 2026 年小批量商业制造、Intel 2026-01 展示 EMIB+玻璃基板样品(2 倍光罩、45µm 凸点间距);可靠性与成本仍未验证。",
"面板级封装 PLP:方形面板替代圆形晶圆提升利用率(ASE FO-PLP、TSMC CoPoS 等);Yole 口径 2025 年超 3 亿美元、未来五年 CAGR>40%。",
"per-pixel 混合键合:DBI 间距已报道 1.6µm,未来有望实现逐像素互连(图像传感器与 3D 逻辑)。",
"共封装光学与供电:玻璃基 CPO 原型(Intel Rio Rancho);背供电与封装热/供电设计耦合成为新课题。" ],
companies: ["tsmc", "intel", "amd", "apple", "skhynix", "samsung", "sony", "ase", "jcet", "asml"],
src: ["ipc-jstd012", "totta-ucla", "wiki-flipchip", "imaps-flipchip", "wiki-csp", "ieee-hir-wlp", "infineon-ewlb-pr", "semiengineering-fanout", "wiley-fo-book", "tsmc-cowos", "tsmc-ar2016", "sony-stacked", "sony-cucu", "techinsights-stacked", "3dincites-stacked", "intel-emib-pr2014", "intel-emib-brief", "intel-foveros-pr2018", "spectrum-packaging", "skhynix-mrmuf", "chosun-hbm-pkg", "semirai-mrmuf", "wiki-3dvcache", "wiki-apple-silicon", "intel-glass-2023", "mittr-glass", "tomshardware-glass", "trendforce-glass", "semi-gcs", "yole-ap2025", "yole-ap2026", "yole-eenews", "hardware-co", "asml-history"] });
