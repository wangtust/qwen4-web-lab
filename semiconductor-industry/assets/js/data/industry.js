/* 半导体产业史 · 产业链 / 商业模式 / 全球演进 / 关键数据 */
window.SEMI = window.SEMI || {};

/* ---- 产业链环节(点击交互) ---- */
SEMI.chain = [
{ id: "materials", name: "材料", en: "Materials",
desc: "硅片、光刻胶、特种气体、靶材、CMP 材料等——用量小、杠杆大：一种材料断供即可停线。高纯硅片与光刻胶等环节长期由日本企业主导(硅片份额约 53%,光刻胶约 50%–80%,口径因调研机构而异);2024 年全球半导体材料市场营收 675 亿美元(SEMI 口径),CMP 与光刻胶环节呈两位数增长;EUV 掩模 Blank 仅 HOYA 与 AGC 两家量产供应(SPIE 2024 论文口径;AGC 官方另称「三家之一」,见来源)。",
key: ["大硅片(300mm 为主流)","光刻胶与配套试剂","电子特气/靶材/CMP 浆料","掩模版材与 EUV 掩模 Blank"],
companies: ["shin-etsu"],
bottleneck: "高纯大硅片与 EUV 光刻胶供给集中;EUV 掩模「无缺陷」要求使供应极窄(Blank 量产供应商仅两家,行业估计 Hoya 占 70–75%);材料认证周期长、替换成本高。",
src: ["semi-materials-2024", "semi-wafer-2024", "brookings-japan-chips", "spie-euv-blank"] },
{ id: "equipment", name: "设备", en: "Equipment",
desc: "光刻、刻蚀、薄膜沉积、离子注入、CMP、检测量测、清洗、热处理与封装设备。设备是「制造能力」的物质载体：先进制程的每一步都对应设备工序;ASML(光刻)、应用材料/Lam/KLA/东京电子等构成主要供给;管制背景下中国大陆设备商(如北方华创,2024-12 被列入实体清单)加速验证与国产替代。光刻机环节,上海微电子(SMEE,2002 年成立、自「十五」起承担国家 02 专项光刻机任务)的先进封装光刻机已系列化量产,前道浸没式/EUV 则无官方量产披露——公开信息限于工商登记、专项验收与媒体报道的交集。",
key: ["光刻(ASML 独家 EUV)","刻蚀/沉积(Lam、东京电子、应用材料)","检测量测(KLA)","离子注入/CMP/清洗/热处理","先进封装设备(键合、混合键合)"],
companies: ["asml", "applied-materials", "lam-research", "kla", "tokyo-electron", "naura", "smee"],
bottleneck: "EUV 单点依赖 ASML;高端检测量测集中;设备交付周期与工程师装机能力制约扩产速度;出口管制使设备成为地缘筹码;国产前道光刻机(SMEE)浸没式/EUV 环节尚无官方量产披露。",
src: ["asml-history", "wiki-kla", "lam-history", "wiki-amat", "wiki-tel", "smee-history", "bis-smee-2022"] },
{ id: "design", name: "设计(EDA/IP)", en: "Design · EDA · IP",
desc: "芯片设计的工具与「零件库」:EDA 软件(综合、布局布线、验证)、IP 核(CPU/GPU/接口/模拟)与设计服务。市场高度寡占(Synopsys、Cadence、Siemens EDA),规模远小于芯片市场,却是先进设计的必要条件——「用亿元工具撬动百亿美元产品」。",
key: ["逻辑综合/布局布线/签核","验证与形式化","IP 核(接口、CPU、模拟)","计算光刻与 DFT","Chiplet 时代的 die-to-die 设计方法"],
companies: ["synopsys"],
bottleneck: "EDA 三巨头寡占;先进节点 PDK 与代工厂深度绑定;AI 芯片与 chiplet 设计方法学仍在演化;管制工具链(出口限制)风险。",
src: ["synopsys-40", "eejournal-eda"] },
{ id: "fab", name: "制造", en: "Foundry / IDM Fab",
desc: "把设计变成物理芯片：晶圆厂(fab)以数百道工序循环完成图形化、掺杂、薄膜与平坦化。模式上分 IDM(设计制造一体：Intel、三星、TI 等)与专业代工(Fabless 设计+Foundry 制造：TSMC、三星代工、中芯国际等);台积电的「专用代工」使设计与制造解耦成为行业默认分工。",
key: ["先进逻辑节点(2nm/GAA 量产)","DRAM/NAND 存储制造","成熟/特色工艺(射频、CIS、模拟)","先进封装共封装(CoWoS/InFO/SoIC)","良率工程与缺陷控制"],
companies: ["tsmc", "samsung", "smic", "intel", "globalfoundries", "skhynix", "micron", "umc"],
bottleneck: "资本门槛极高(一座先进 fab 数百亿美元);EUV 产能与 High-NA 导入节奏;电力/水/人才等基础设施约束;地缘管制分割供应链。",
src: ["tsmc-ar2011", "tsmc-tech-2nm", "samsung-gaa", "wiki-smic", "wiki-gf"] },
{ id: "osat", name: "封装测试", en: "Assembly & Test (OSAT)",
desc: "传统环节做切割、键合、塑封与测试;先进封装时代(2.5D/3D、扇出、HBM 堆叠)价值重估——Yole 口径 2025 年先进封装价值首次超越传统封装;封装厂与代工厂边界模糊,HBM 堆叠由存储厂完成、2.5D 共封装由代工厂主导,专业 OSAT 向 Fan-out、SiP、Chiplet 集成与面板级封装升级。",
key: ["倒装/CSP/SiP", "Fan-out 扇出封装(eWLB/InFO/FOCoS)", "2.5D 中介层/3D 堆叠", "微凸点与混合键合", "HBM 堆叠与测试", "KGD(已知合格裸片)测试", "underfill/EMC 与翘曲控制", "基板(有机/玻璃)与材料"],
companies: ["tsmc", "skhynix", "samsung", "ase", "jcet", "sony"],
bottleneck: "先进封装产能(CoWoS 类)长期紧张;热/翘曲/测试复杂度;KGD 测试与良率经济;基板(ABF/玻璃)供给;键合设备供应商集中;代工/IDM/OSAT 价值分配与定价权集中。",
src: ["tsmc-cowos", "tsmc-ar2016", "skhynix-history", "ieee-hir-wlp", "yole-ap2025", "yole-ap2026"] },
{ id: "apps", name: "应用", en: "Applications",
desc: "需求侧：手机/PC、数据中心与 AI、汽车电子、工业与物联网。应用结构决定产能投向：AI 加速器与 HBM 成为新增资本开支的最大去向(2025 年逻辑与存储增长最大,SIA 口径);汽车与工业支撑成熟制程长期需求。中国大陆的「应用侧」以国产算力生态为注脚:华为昇腾 910 系列(2019 年发布,910C 于 2025 年开始批量出货)与 2025-09 首次公布的 950/960/970 路线图构成主线,由中芯国际 N+2 工艺制造(媒体与消息人士口径);美国商务部官员 2025-06 国会证词估计昇腾 2025 年产能不超过 20 万颗,HBM 供给、先进设备与良率仍是硬约束(详见华为档案)。",
key: ["智能手机与 PC","数据中心/AI 训练与推理","国产算力生态(昇腾等)","汽车电子(电动化/智能化)","工业/物联网/航天","国防与科研"],
companies: ["nvidia", "amd", "arm", "intel", "apple", "google", "qualcomm", "huawei"],
bottleneck: "需求周期性(存储尤甚);AI 需求的可持续性与电力约束;终端市场地缘分割(出口管制下的市场切分,国产算力生态受 HBM 与先进设备约束)。",
src: ["sia-2025", "wiki-hopper", "xinhua-ascend910", "reuters-huawei-910c", "reuters-huawei-massprod", "reuters-huawei-200k", "reuters-huawei-roadmap"] }
];

/* ---- 商业模式 ---- */
SEMI.models = [
{ id: "idm", name: "IDM(整合元件制造)", en: "Integrated Device Manufacturer",
desc: "设计、制造、封测一体自有：从贝尔实验室时代到 1980 年代的行业默认形态。优势是工艺-设计协同与产能自主;劣势是资本开支沉重、产能利用率风险内部化。代表：IBM、TI、Intel、三星、SK hynix、美光、东芝(历史)。",
era: "1950s–1980s 主导;今日 Intel/三星/SK hynix/美光/TI 仍为 IDM(或称 IDM 2.0 含代工开放)。",
examples: ["ibm", "ti", "intel", "samsung", "skhynix", "micron", "motorola", "ymtc"] },
{ id: "fabless", name: "Fabless(无厂设计)", en: "Fabless Design House",
desc: "只做芯片设计,制造外包给代工厂：1990 年代随代工成熟而兴起,2009 年 AMD 分拆制造部门(格芯)是主流大厂明确转向的标志。优势是轻资产、聚焦架构与软件;劣势是产能依赖代工排期、先进封装资源竞争。代表：NVIDIA、AMD(2009 后)、高通、博通等(后两者未建站档案)。",
era: "1990s 兴起;2010s 成为 AI/移动芯片主流形态;与 Foundry 互为存在前提。",
examples: ["nvidia", "amd", "arm", "qualcomm", "broadcom", "apple"] },
{ id: "foundry", name: "Foundry(专业代工)", en: "Dedicated Foundry",
desc: "只制造、不设计(不与代工客户竞争):TSMC 1987 年定型「专用代工」模式(联电 1980 年更早实践),使芯片设计民主化——无厂公司可买到最先进产能。优势是规模效应与制程专注;劣势是资本与良率风险高度集中、客户议价与地缘绑定。代表：台积电、三星代工、格芯、中芯国际、联电。",
era: "1987 定型;2010s 后成为先进制程唯一可行路径之一;AI 时代产能即权力。",
examples: ["tsmc", "globalfoundries", "smic", "samsung", "umc", "rapidus"] }
];

/* ---- 全球产业演进 ---- */
SEMI.erasNarrative = [
{ period: "1947–1977", title: "美国奠基：从贝尔实验室到「八叛徒」",
text: "Bell Labs 发明晶体管(1947),仙童以平面工艺与「八叛徒」人才外溢奠定硅谷(1957–60),TI 发明 IC(1958),Intel 创造微处理器(1968–71)。这一阶段 IDM 是默认形态：研究、设计、制造、销售一体,需求由大型机与军队订单牵引。",
stat: "关键数据：1965 年摩尔定律发表;1970 年首款商业 DRAM;1971 年首款微处理器。" },
{ period: "1978–1995", title: "日本崛起与美日存储战",
text: "1978–1987 年日本批量生半导体份额由 28% 升至 50%,DRAM 份额 1986 年达 75%(美国跌至 20%);1986 年美日半导体协定制度化冲突。同一时期,三星(1983 年 64K、1992 年 64Mb)与现代(1983)以逆周期投资在韩国立足;TSMC(1987)开创代工分工,为美国 fabless 复兴埋下伏笔。",
stat: "关键数据：日本份额 28%→50%(1978–87);DRAM 美国份额 70%→20%(1978–86)。" },
{ period: "1996–2009", title: "分工成熟：fabless 与 foundry 的两极",
text: "PC 与互联网需求爆发,x86(Wintel 联盟)与 Arm+手机生态并行;存储经历多次周期出清(韩国双雄、奇梦达/尔必达等起落)。2009 年 AMD 分拆制造部门,标志「设计-制造解耦」成为主流大厂的可选路径;光刻完成从干式到浸没式(2003)的跃迁,EUV 完成原型(2006/2010)。",
stat: "关键事件：AMD 转 fabless(2009);首台浸没式光刻机(2003);CUDA 发布(2007)。" },
{ period: "2010–2019", title: "FinFET、EUV 与中国大陆追赶",
text: "Intel 以 22nm Tri-Gate(2011)率先量产三维晶体管,FinFET 成为标准;台积电/三星跟进 16/14/10/7nm;EUV 于 2016 年获批量订单、2019 年经 TSMC N7+ 进入量产。中国大陆：中芯国际 14nm 量产(2019),并在实体清单(2020)后走 DUV 多重曝光路线;HBM 诞生(2013 标准/2015 产品),TPU 部署(2015),AI 火种点燃。",
stat: "关键数据：2019 年 N7+ 首个 EUV 量产工艺;2019 年中芯 14nm;2020 年实体清单。" },
{ period: "2020–2024", title: "AI 超级周期与地缘重构",
text: "A100(2020)/H100(2022)把 AI 算力基建化,NVIDIA 市值 2024 年破 3 万亿美元;三星首发 3nm GAA(2022),UCIe 统一 chiplet 接口(2022);美国 CHIPS 法案(527 亿美元,2022)与中国大基金三期(3440 亿元,2024)把产业政策推向前台;出口管制与「去美化产线」成为供应链关键词——2024 年 12 月美国再度收紧,把 HBM 与 24 类设备入管、140 家实体新增实体清单(含北方华创);长江存储(232 层 NAND,2022)与长鑫存储(DRAM)在管制下推进国产化。",
stat: "关键数据：2022 年 CHIPS 527 亿美元;2024 年大基金三期 3440 亿元;2024 年 HBM3E 12 层/321 层 NAND 量产。" },
{ period: "2025– ", title: "HBM4、GAA 量产与「1 万亿美元」问题",
text: "SK hynix HBM4 开发完成并建立量产体制(2025),率先导入 High-NA EUV;台积电 N2(2nm GAA)量产(2025);2026 年 HBM4 进入量产出货(三星 2 月公告/SK hynix Q2/美光 Q1),Intel 18A(RibbonFET+PowerVia)与三星 2nm GAA(Exynos 2600)相继落地,背面供电成为新竞争轴;台积电亚利桑那/熊本/德累斯顿海外厂相继进入量产与扩产(一厂 2024 年底前后量产,熊本二厂 2026-10 获 3nm 认定);2025 年全球销售额 7917 亿美元(+25.6%)创纪录,SIA 预计 2026 年逼近 1 万亿美元。产业命题从「能不能微缩」变为「算力、电力与封装产能能否跟上需求」。",
stat: "关键数据：2025 年销售额 7917 亿美元;2026 年预测约 1 万亿美元(SIA)。" }
];

/* ---- 首页/产业页关键数据 ---- */
SEMI.stats = [
{ v: "7917<small> 亿美元</small>", l: "2025 年全球半导体销售额(+25.6%,历史最高)", s: "sia-2025" },
{ v: "6305<small> 亿美元</small>", l: "2024 年全球销售额(SIA 修订值;初值 6276 亿)", s: "sia-2024" },
{ v: "≈1<small> 万亿美元</small>", l: "SIA 对 2026 年全球销售额的预测", s: "sia-2025" },
{ v: "527<small> 亿美元</small>", l: "美国 CHIPS 法案半导体补贴(FY2022–27)", s: "chips-act-crs" },
{ v: "3440<small> 亿元</small>", l: "中国大基金三期注册资本(2024,约 475 亿美元)", s: "bigfund3" },
{ v: "28%→50%", l: "日本批量生半导体全球份额(1978–1987)", s: "wiki-usjapan" }
];
