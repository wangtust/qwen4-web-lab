/* 半导体产业史 · 企业档案(三):扩充(第二批) */
window.SEMI = window.SEMI || {};
SEMI.companies = SEMI.companies || [];
var C3 = SEMI.companies;

C3.push({ id: "motorola", cn: "摩托罗拉", en: "Motorola", founded: "1928-09-25", hq: "美国芝加哥(历史)", region: "美国", models: ["IDM(历史)"],
tagline: "从车载收音机到 68k/PowerPC:微处理器多元时代的开创者,也是「人才外溢」的持续输出源。",
story: ["1928-09-25 以 Galvin Manufacturing 创立于芝加哥;半导体业务自 1949/1953 年起积累,1955 年推出世界首只商用大功率晶体管(车载收音机用锗管)。1974 年 MC6800、1979 年 68000(68,000 晶体管)定义 16/32 位时代,驱动早期 Macintosh、Amiga 与工作站;1980 年 EEC-III 开创微处理器发动机控制,1982 年推出首款带片上 EPROM 的 CMOS 微处理器。",
"1990 年代与 Apple、IBM 结成 AIM 联盟推 PowerPC,但错失 PC 主流;2003-2004 年分拆半导体业务为 Freescale(2015 年被 NXP 并购),1999 年分拆标准产品业务为 ON Semiconductor,2011 年公司拆分为 Motorola Solutions 与 Motorola Mobility——其半导体血脉分散为多家独立公司,构成美国产业史的特殊谱系。"],
turns: [ { y: "1955", t: "世界首只商用大功率晶体管" }, { y: "1974/1979", t: "MC6800 / 68000" }, { y: "1980/1982", t: "EEC-III 发动机控制 / 片上 EPROM CMOS µP" }, { y: "1999/2004", t: "分拆 ON Semi / Freescale" }, { y: "2011/2015", t: "公司拆分 / Freescale 并入 NXP" } ],
products: ["6800/68000/PowerPC", "MCU(68HC 系列)", "发动机控制与汽车电子", "射频与通信芯片(历史)"],
impact: "以 68k 与 PowerPC 塑造 1980-90 年代的非 x86 计算世界;其分拆谱系(ON Semi、Freescale/NXP)深刻影响美国半导体人才与产能结构。",
src: ["wiki-motorola", "nxp-history", "ieee-spectrum-68000", "chm-motorola-bg", "sec-freescale-10k", "onsemi-history"] });

C3.push({ id: "qualcomm", cn: "高通", en: "Qualcomm", founded: "1985-07-01", hq: "美国加州圣迭戈", region: "美国", models: ["Fabless"],
tagline: "CDMA 与「专利+芯片」双轮驱动:把标准必要专利变成商业模式的 fabless 巨头。",
story: ["1985-07-01 由 Irwin Jacobs、Andrew Viterbi、Franklin Antonio 等七人在圣迭戈创立;早期押注码分多址(CDMA),历经「无线圣战」后使 CDMA 成为 3G 主流制式之一。",
"以「芯片(Snapdragon)+专利授权(QTL)」双引擎盈利:持有 5G/4G/CDMA2000/TD-SCDMA/WCDMA 关键专利,向整机厂收取许可费;长期 fabless(制造委托台积电/三星),多次尝试收购(如 2017 年对 NXP、 Broadcom 竞购未遂)与自研架构(2021 年 Nuvia 团队→Oryon 自研核)体现其向计算平台扩张的意图;亦因专利费模式在多国遭遇反垄断诉讼。"],
turns: [ { y: "1985", t: "七人创立,押注 CDMA" }, { y: "1990s", t: "CDMA 商用化与标准之战" }, { y: "2000s", t: "QTL 专利授权模式确立" }, { y: "2016–17", t: "Qualcomm 收购 NXP 未获中国放行;Broadcom 千亿级竞购 Qualcomm 被特朗普政府阻止" }, { y: "2021", t: "Nuvia 自研核(Oryon)路线" } ],
products: ["Snapdragon 移动平台", "5G/4G 基带与射频前端", "专利授权(QTL)", "汽车与物联网芯片"],
impact: "定义了「标准必要专利+芯片」的盈利范式;其专利费诉讼重塑了手机产业链的利益分配。",
src: ["wiki-qualcomm"] });

C3.push({ id: "broadcom", cn: "博通", en: "Broadcom", founded: "现实体谱系 1961(HP 半导体)/ 原 Broadcom 1991-08", hq: "美国加州 Palo Alto", region: "美国", models: ["Fabless"],
tagline: "「收购机器」:以杠杆并购整合网络与连接芯片,成为市值与利润巨头。",
story: ["现实体谱系可追溯至 HP 的半导体部门(1961),经 Agilent(1999-2005)与 Avago(2005-2016);2016 年 Avago 以约 370 亿美元收购原 Broadcom Corporation(1991-08 由 UCLA 教授-学生组合 Henry Samueli 与 Henry Nicholas 创立的 fabless 公司)并沿用其名。",
"其后以连续杠杆并购扩张:LSI(2014 年完成)、Broadcom 本体、CA/Brocade/VMware 等软件资产,形成「半导体+基础设施软件」组合;在网络、宽带、存储、射频与定制 AI 芯片(为大型云厂设计 ASIC/XPU)领域居于领导地位;其「高价并购+成本削减+专利运营」打法与高通并列,构成美国无厂巨头的两种极端范式。"],
turns: [ { y: "1961/2005", t: "HP 半导体谱系 / Avago 成立" }, { y: "2016", t: "Avago 并购原 Broadcom 并更名" }, { y: "2018+", t: "软件资产整合与定制 AI 芯片扩张" } ],
products: ["网络/宽带/存储芯片", "射频前端", "定制 AI 加速器(XPU/ASIC)", "基础设施软件"],
impact: "证明了「并购整合+专利组合」可以成为与自研创新并行的扩张路径;亦引发对供应链集中度与定价的持续争论。",
src: ["wiki-broadcom", "wiki-brcm"] });

C3.push({ id: "google", cn: "谷歌", en: "Google", founded: "1998", hq: "美国加州 Mountain View", region: "美国", models: ["Fabless(自研芯片)"],
tagline: "以 TPU 开创领域专用架构(DSA)时代:云厂自研芯片的第一家。",
story: ["1998 年创立的搜索引擎公司;为降低推理成本与功耗,Google 于 2015 年起在数据中心内部部署自研张量处理器 TPU(首颗从设计到上线约 15 个月),2017 年 ISCA 论文《In-Datacenter Performance Analysis of a Tensor Processing Unit》公开其架构:256×256 矩阵乘单元、8bit 整数、大片上 SRAM、CISC 风格指令。",
"TPU 确立「领域专用架构+垂直整合(芯片-框架-模型)」路线,直接刺激 NVIDIA 的防御性迭代与其他云厂(亚马逊 Trainium/Inferentia、微软 Maia)跟进;Google 同时自研手机 SoC(Tensor 系列)与影像/网络芯片,是「系统厂自研芯片」趋势的原点之一。"],
turns: [ { y: "2015", t: "TPU 首代部署于数据中心" }, { y: "2017", t: "ISCA 论文公开 TPU 架构" }, { y: "2018+", t: "TPU v2-v6 迭代与对外开放(Google Cloud)" } ],
products: ["TPU(训练/推理)", "Tensor 手机 SoC", "Google Cloud 上的 TPU 服务"],
impact: "把「加速器」从图形外设变为数据中心一等公民;其论文与方法论是 DSA 时代的奠基文献。",
src: ["tpu-isca", "wiki-google"] });

C3.push({ id: "apple", cn: "苹果", en: "Apple", founded: "1976", hq: "美国加州 Cupertino", region: "美国", models: ["Fabless(自研芯片)"],
tagline: "系统厂自研 SoC 的标杆:以统一内存与自研微架构重塑 PC/移动芯片的功耗曲线。",
story: ["1976 年创立的个人计算公司;芯片策略长期依赖外部供应商(ARM 架构+台积电制造+自研微架构)。2010 年起收购 PA Semi 等团队自研 A 系列;2016 年 iPhone 7 的 A10 成为台积电 InFO 扇出封装首个大规模产品;2020-11 M1 将 Mac 带入自研时代(TSMC 5nm、统一内存、大小核),2021 M1 Pro/Max、后续 UltraFusion 双 die 互连(M1 Ultra,2022,通说口径)展示 chiplet 式扩展。",
"其垂直整合(芯片-系统-软件)使「每瓦性能」成为行业核心指标;同时作为台积电最大客户之一,其封装与节点选择(如 InFO、CoWoS 早期需求)深刻影响代工产能投向。"],
turns: [ { y: "2010", t: "A4:自研芯片起步" }, { y: "2016", t: "A10 首用 InFO 扇出封装" }, { y: "2020", t: "M1:Mac 自研 SoC 时代" }, { y: "2022", t: "M1 Ultra(UltraFusion 双 die,通说口径)" } ],
products: ["A/M 系列 SoC", "统一内存架构", "自研 GPU(后续世代)"],
impact: "以系统级垂直整合定义移动与 PC 芯片的功耗/性能基准;其封装与互连选择是先进封装需求的重要来源。",
src: ["wiki-m1", "tsmc-ar2016", "appleinsider-info"] });

C3.push({ id: "kioxia", cn: "铠侠", en: "Kioxia", founded: "2017-04-01(分拆)/ 2018-06 易主", hq: "日本东京", region: "日本", models: ["IDM"],
tagline: "NAND 闪存的「继承者」:承接东芝遗产,在层数竞赛与资本重整中求生。",
story: ["NAND 闪存由东芝舛冈富士雄发明(见东芝档案);2017-04-01 东芝将存储业务分拆为 Toshiba Memory,2018-06-01 由 Bain Capital 牵头财团以约 2 万亿日元完成收购(后更名 Kioxia),2024-12-18 在东京证交所 Prime IPO。",
"作为纯 NAND 厂商,其与 WD/闪迪SanDisk 合资运营 BiCS 晶圆厂(CBT 结构),层数竞赛进入 200 层级;财务杠杆与合资结构使其成为观察「存储商品周期+资本运作」的典型样本。"],
turns: [ { y: "2017", t: "东芝存储分拆(Toshiba Memory)" }, { y: "2018", t: "Bain 财团收购完成" }, { y: "2019", t: "更名 Kioxia" }, { y: "2024", t: "东京 IPO" } ],
products: ["3D NAND(BiCS,与 SanDisk/WD 合资运营)", "SSD 与存储卡", "企业级存储"],
impact: "保住日本在 NAND 领域的制造能力;其合资与 IPO 路径反映存储行业资本密集与周期残酷。",
src: ["wiki-kioxia"] });

C3.push({ id: "umc", cn: "联电", en: "United Microelectronics", founded: "1980", hq: "中国台北 新竹", region: "中国台北", models: ["Foundry"],
tagline: "全球最早的专业代工厂之一:与台积电共同定义「制造即服务」。",
story: ["1980 年由曹兴诚等创立(与荷兰飞利浦合作背景),是全球最早的专业晶圆代工企业之一;台积电(1987)随后将「专用代工」模式定型并推广。联电在成熟/特色工艺(显示驱动、模拟、射频、嵌入式存储等)长期居于前列,并经历多次制程战略调整(含曾冲刺先进逻辑后转向)。",
"其历史意义在于证明「制造」可以脱离设计独立成为商业环节——没有这一解耦,后来的 fabless 生态(包括 NVIDIA、高通、博通)无从存在。"],
turns: [ { y: "1980", t: "创立,专业代工起步" }, { y: "1990s", t: "与飞利浦技术合作与扩张" }, { y: "2010s", t: "制程战略转向特色工艺" } ],
products: ["成熟/特色工艺代工", "显示驱动与模拟芯片制造"],
impact: "代工模式的早期实践者;与台积电共同把「产能」变成可交易的市场要素。",
src: ["wiki-umc"] });

C3.push({ id: "ase", cn: "日月光", en: "ASE Group / ASE Technology", founded: "1984", hq: "中国台北 高雄", region: "中国台北", models: ["封测(OSAT)"],
tagline: "全球最大委外封装测试厂:把「后道」做成规模产业。",
story: ["1984 年创立于高雄(Jason Chang);以封装测试委外服务起家,随 fabless/代工分工扩大而成长为全球最大 OSAT(Gartner 历史口径约 19% 份额);业务覆盖封装、测试、晶圆级与模组,并在先进封装(FOPOP、2.5D/3D 相关能力)持续投资。",
"OSAT 行业是半导体分工中「资本+劳动+工程服务」密集的一环;日月光的规模使其报价与产能变化直接影响中游成本结构。"],
turns: [ { y: "1984", t: "高雄创立" }, { y: "2010s", t: "收购硅品等整合扩张" }, { y: "2020s", t: "先进封装与散热投资" } ],
products: ["封装/测试服务", "晶圆级与凸点服务", "模组与系统级集成"],
impact: "定义了 OSAT 行业标准与服务模式;封测环节的规模经济由其确立。",
src: ["wiki-ase"] });

C3.push({ id: "jcet", cn: "长电科技", en: "JCET", founded: "1972", hq: "中国江苏江阴", region: "中国大陆", models: ["封测(OSAT)"],
tagline: "中国大陆封测龙头:以跨国并购(STATS ChipPAC)一步进入全球第一梯队。",
story: ["1972 年创立于江阴;2015-08 以 18 亿美元完成对新加坡 STATS ChipPAC 的收购(后者当时为全球第四大 OSAT),一举获得国际客户与先进封装能力;2023 年营收约 296.6 亿元人民币。",
"在中国大陆封测集群(长电、通富、华天等)中居首;其先进封装平台(高密度扇出、2.5D/3D 等)服务于国产芯片的异构集成需求,是「设计-制造-封测」全链条国产化的关键环节之一。"],
turns: [ { y: "1972", t: "江阴创立" }, { y: "2015", t: "收购 STATS ChipPAC(18 亿美元)" }, { y: "2020s", t: "先进封装平台扩张" } ],
products: ["封装/测试服务", "系统级封装与先进封装"],
impact: "中国大陆封测产业的规模与技术跃迁样本;并购整合是后发者缩短差距的典型路径。",
src: ["wiki-jcet"] });

C3.push({ id: "shin-etsu", cn: "信越化学", en: "Shin-Etsu Chemical", founded: "1926-09-16", hq: "日本东京", region: "日本", models: ["材料"],
tagline: "全球硅片与化工龙头:半导体材料的「隐形基座」。",
story: ["1926-09-16 以信越氮肥料创立;业务覆盖化工、有机硅、PVC 与半导体材料,其中半导体硅片(300mm)与光刻胶、氯气等使其成为全球硅片供应的领导者(行业通说口径:与 SUMCO 等日企合计主导高纯硅片市场)。",
"材料环节特点是「量小值低、断供致命」:硅片纯度、位错与平整度直接决定良率;信越的持续资本投入与日本材料集群(与 JSR、Tokyo Ohka、SUMCO 等)共同构成美日欧管制叙事中的「日本材料优势」。"],
turns: [ { y: "1926", t: "创立(氮肥料)" }, { y: "1970s-80s", t: "硅片与有机硅扩张" }, { y: "2000s", t: "300mm 硅片主力供应" } ],
products: ["半导体硅片", "光刻胶与特种气体", "有机硅/PVC/化工"],
impact: "以化工基因支撑半导体材料体系;其地位使日本在「材料咽喉」上拥有长期议价能力。",
src: ["wiki-shinetsu"] });

C3.push({ id: "nikon", cn: "尼康", en: "Nikon", founded: "1917(日本光学)/ 光刻 1980", hq: "日本东京", region: "日本", models: ["设备"],
tagline: "光刻机的「另一极」:曾与 Canon 分享 DUV 市场,在 EUV 竞赛中缺席。",
story: ["光学仪器起家(相机与镜头);1980 年推出日本首台商用 LSI 步进光刻机,1980-90 年代与 Canon、ASML 共同分享光刻市场,在步进机时代占据可观份额。",
"EUV 时代 ASML 以独力产业化胜出,Nikon/Canon 转向 ArF 浸没与纳米压印等路线(Canon 的纳米压印 FPA-1200 系列曾用于部分量产),光刻竞争格局由「三强」收敛为「ASML 主导+尼康/Canon 细分」。其经历说明:光刻是系统工程竞赛,单点光学优势不足以维持平台地位。"],
turns: [ { y: "1980", t: "日本首台商用 LSI 步进机" }, { y: "1985-95", t: "DUV 步进机市场三强时期" }, { y: "2000s+", t: "浸没/纳米压印细分路线" } ],
products: ["步进/扫描光刻机", "纳米压印设备(细分)", "光学与计量仪器"],
impact: "DUV 时代的第二供给极;其相对衰落使先进光刻形成单点依赖,反向强化 ASML 的地缘权重。",
src: ["wiki-nikon"] });

C3.push({ id: "rapidus", cn: "Rapidus", en: "Rapidus", founded: "2022-08", hq: "日本东京", region: "日本", models: ["Foundry(目标)"],
tagline: "日本制程复兴的国家计划:八财阀出资,目标 2027 年 2nm。",
story: ["2022 年 8 月由 Denso、Kioxia、MUFG、NEC、NTT、SoftBank、Sony、Toyota 八家支持创立,获日本政府补助;承接 IBM 2021 年公布的 2nm(nanosheet)技术授权,在北海道建设试点线,目标 2027 年建成 2nm 产能。",
"其意义在于「后发者能否以国家资本+联盟模式重建先进逻辑制造」:面对台积电/三星/ Intel 的规模壁垒,Rapidus 选择小批量、高单价与政府订单切入,并绑定 IBM 技术与美日设备/材料生态;成败仍是开放问题。"],
turns: [ { y: "2022", t: "八企业支持创立" }, { y: "2023-24", t: "试点线建设与人才招募" }, { y: "2027(目标)", t: "2nm 产能目标" } ],
products: ["先进逻辑代工(目标 2nm)"],
impact: "「主权制造」议程的成员;若成功将打破代工单极,若失败则再次印证先进制程的资本壁垒。",
src: ["wiki-rapidus"] });

C3.push({ id: "ymtc", cn: "长江存储", en: "YMTC", founded: "2016-07-26", hq: "中国湖北武汉", region: "中国大陆", models: ["IDM"],
tagline: "中国大陆 3D NAND 主力:以 Xtacking 架构在管制下进入层数第一梯队。",
story: ["2016-07-26 创立于武汉(部分国资);专注 3D NAND,以 Xtacking(晶圆键合:阵列与外围电路分离制造)架构实现层数与密度追赶;2022-08 发布 X3-9070(首个 232 层 3D NAND),TechInsights 同年确认交付。",
"2022-12 被列入美国实体清单;据路透其后报道,公司以约半数国产设备替代并发展堆叠技术。其经历是「架构创新+国产设备替代」应对管制的核心样本,也牵动全球 NAND 价格与供给格局。"],
turns: [ { y: "2016", t: "武汉创立" }, { y: "2019-21", t: "Xtacking 产品量产" }, { y: "2022", t: "232 层发布 / 实体清单" }, { y: "2023+", t: "国产设备替代与扩产" } ],
products: ["3D NAND 晶圆与颗粒", "消费级 SSD(YiNAN?)", "企业级存储(拓展中)"],
impact: "中国大陆存储自主的 NAND 一极;其层数与良率进展直接改变全球 NAND 供给弹性。",
src: ["wiki-ymtc"] });

C3.push({ id: "cxmt", cn: "长鑫存储", en: "CXMT", founded: "2016-05", hq: "中国安徽合肥", region: "中国大陆", models: ["IDM"],
tagline: "中国大陆 DRAM 主力:从试产到规模出货,承接国产内存生态。",
story: ["2016 年 5 月创立于合肥(朱一明),目标大陆 DRAM 自主;2018 年中试产 19nm 8GB LPDDR4,初期产能约 2 万片/月;其后迭代至 DDR5/LPDDR5 世代并扩大产能(行业报道口径),成为国产手机与服务器内存的重要来源。",
"DRAM 是逻辑与设备密度最高的品类之一(光刻层数、电容工艺);CXMT 在 EUV 受限条件下以 DUV 多重曝光推进,其良率与成本曲线是观察「管制下追赶」的另一窗口(与 YMTC 并列构成中国大陆存储双翼)。"],
turns: [ { y: "2016", t: "合肥创立" }, { y: "2018", t: "LPDDR4 试产" }, { y: "2020s", t: "DDR5/LPDDR5 与扩产(行业报道口径)" } ],
products: ["DRAM(DDR4/DDR5/LPDDR)", "模组(合作)"],
impact: "中国大陆 DRAM 从 0 到 1 的执行者;其扩产节奏影响全球 DRAM 供需与价格周期。",
src: ["wiki-cxmt"] });

C3.push({ id: "naura", cn: "北方华创", en: "NAURA Technology Group", founded: "2001-09", hq: "中国北京", region: "中国大陆", models: ["设备"],
tagline: "中国大陆半导体设备龙头:刻蚀/PVD/CVD/清洗多线覆盖,国产替代的主承接地。",
story: ["2001 年 9 月由北京七星华电重组创立;业务覆盖等离子刻蚀、PVD、CVD、氧化/扩散、清洗、退火等前道环节与真空装备;2023 年营收约 220.8 亿元人民币。",
"在美国出口管制(2022-10 规则等)收紧设备供给的背景下,北方华创承接大陆晶圆厂的国产设备验证与扩产需求,是「设备国产化」叙事的核心标的;2024-12-02 美国新一轮管制中,北方华创被列入实体清单新增的 140 家实体之一(路透口径)——管制与国产替代互为因果;其技术差距(尤其光刻、量测)与进展同等重要。"],
turns: [ { y: "2001", t: "七星华电重组创立" }, { y: "2016-17", t: "收购与重组扩张(北方微 etc.)" }, { y: "2022+", t: "管制加速国产验证与订单" }, { y: "2024", t: "列入美国实体清单(12·2 规则,140 家之一)" } ],
products: ["等离子刻蚀", "PVD/CVD/氧化扩散", "清洗/退火", "真空与热处理装备"],
impact: "中国大陆设备自主化的规模载体;其成长速度决定大陆扩产的「去美化」可行性边界。",
src: ["wiki-naura", "reuters-dec2024"] });
