/* 半导体产业史 · 企业档案(二) */
window.SEMI = window.SEMI || {};
SEMI.companies = SEMI.companies || [];
var C2 = SEMI.companies;

C2.push({ id: "nvidia", cn: "英伟达", en: "NVIDIA", founded: "1993-04-05", hq: "美国加州圣克拉拉", region: "美国", models: ["Fabless"],
tagline: "从 3D 图形到 AI 计算引擎：以 CUDA 生态与 GPU 路线图成为深度学习时代的符号公司。",
story: ["1993-04-05 由黄仁勋、Chris Malachowsky、Curtis Priem 创立,早期专注 PC 3D 图形芯片,1990 年代末以 GeForce 系列确立市场地位。",
"2006 年 G80 架构统一着色器、2007 年发布 CUDA,把 GPU 变为通用并行处理器;2010 年代以 Tesla/数据中心产品线积累 AI 训练能力;2020 年 A100、2022 年 H100(Transformer Engine)成为大模型时代的事实标准算力;2023 年底美国限制 A800/H800 对华出口后推出降规版本;2024 年 6 月市值突破 3 万亿美元。制造全部委托台积电等代工(Fabless),以「芯片+系统+软件(CUDA/NVLink)」的垂直生态构筑壁垒。"],
turns: [ { y: "1993", t: "三人创立,专注 3D 图形" }, { y: "2007", t: "CUDA 发布：GPU 通用计算" }, { y: "2020", t: "A100:AI 算力基建化" }, { y: "2022", t: "H100/Hopper:大模型平台" }, { y: "2024", t: "市值突破 3 万亿美元" } ],
products: ["GeForce(GPU)", "数据中心 GPU(A100/H100 及后续)", "CUDA 平台", "DGX/系统级方案"],
impact: "把「并行计算+开发者生态」变成 AI 时代的底层操作系统;其市值与出货深度绑定全球 AI 资本开支周期。",
src: ["wiki-nvidia", "wiki-cuda", "wiki-ampere", "wiki-hopper", "qz-nvidia", "chronlines-nvidia"] });

C2.push({ id: "arm", cn: "安谋", en: "Arm Holdings", founded: "1990-11-12", hq: "英国剑桥", region: "欧洲(英国)", models: ["IP 授权"],
tagline: "几乎全部智能手机背后的「指令集帝国」:不造芯片,靠授权 CPU 架构与核触碰数亿终端。",
story: ["源于 Acorn 的 RISC 研究;1990-11-12 以 Advanced RISC Machines Ltd 成立(11-12 注册为 Widelogic、12-03 更名),为 Acorn、Apple、VLSI Technology 三方合资;1990 年代后期放弃自造芯片、转向纯 IP 授权模式,以低功耗 RISC 架构切入移动市场。",
"2016 年 SoftBank 以约 320 亿美元(234 亿英镑)收购(9 月完成);2020-09-13 NVIDIA 宣布 400 亿美元收购案,因监管反对于 2022 年 2 月告吹;2023 年 Arm 以 545 亿美元估值在 Nasdaq 重新上市。其架构(ARM 系列指令集、Cortex 核等)覆盖手机、嵌入式至服务器/数据中心,「Arm 生态」与 x86、RISC-V 构成三条并行的指令集路线。"],
turns: [ { y: "1990", t: "Acorn/Apple/VLSI 合资成立" }, { y: "2016", t: "SoftBank 320 亿美元收购" }, { y: "2020–22", t: "NVIDIA 收购案宣布并告吹" }, { y: "2023", t: "Nasdaq IPO(估值 545 亿美元)" } ],
products: ["CPU 架构与核授权", "GPU/Mali(历史)", "系统 IP 与工具", "Armv 系列架构"],
impact: "以「授权而非制造」的轻资产模式成为移动计算的隐形枢纽;其商业与治理结构(软银、NVIDIA 案、Arm China 争议)本身就是产业权力结构的样本。",
src: ["arm-newsroom", "wiki-arm"] });

C2.push({ id: "tokyo-electron", cn: "东京电子", en: "Tokyo Electron (TEL)", founded: "1963-11-11", hq: "日本东京", region: "日本", models: ["设备"],
tagline: "涂胶显影与刻蚀设备全球龙头：日本半导体设备「国家队」之一,美日设备同盟的中坚。",
story: ["前身为 Sakura Yoko(1951);1963-11-11 以 Tokyo Electron Laboratories 成立(1963–1978 年用此名),后更名东京电子。以涂胶显影(coater/developer)、等离子刻蚀、热处理、单片沉积、清洗、探针台等前道设备组合见长,其中涂胶显影设备长期占据全球主导地位(行业通说口径)。",
"2013 年美国应用材料曾拟以约 90 亿美元收购东京电子,交易未实现(公开记录);日本设备四强(东京电子、SCREEN、爱德万、Lasertec)与美系(应用材料、Lam、KLA)共同构成设备供给的双支柱,日本在涂胶显影、刻蚀、清洗、检测等环节保持强势。"],
turns: [ { y: "1951", t: "前身 Sakura Yoko 创立" }, { y: "1963", t: "Tokyo Electron Laboratories 成立" }, { y: "1978", t: "更名东京电子" }, { y: "2013", t: "应用材料 90 亿美元收购提议未实现" } ],
products: ["涂胶显影", "等离子刻蚀", "热处理/沉积/清洗", "探针台"],
impact: "日本设备业是美日半导体分工的关键一环;东京电子的规模与制程覆盖使其成为先进产能扩张的必要条件之一。",
src: ["wiki-tel", "amt-tel-2013"] });

C2.push({ id: "smic", cn: "中芯国际", en: "Semiconductor Manufacturing International Corporation (SMIC)", founded: "2000-04-03", hq: "中国上海", region: "中国大陆", models: ["Foundry"],
tagline: "中国大陆代工龙头：从技术追赶到设备受限下的自主路线,产业地缘重构的样本。",
story: ["2000-04-03 由张汝京(Richard Chang)在上海创立,目标建设世界级晶圆代工厂;创立初期与 TSMC 发生商业机密诉讼(后和解,公开记录口径),工艺覆盖约 350nm–7nm(Wikipedia 引述口径)。",
"2010 年代中期实现 28nm 量产(业界回顾多记为 2015 年前后;SMIC 未公开披露该节点量产日期),2019-11-14 宣布 14nm FinFET 量产;2020-12-18 被列入美国实体清单后,先进设备获取受限;据 Wikipedia 引述多方报道,2021 年起以 DUV 浸没式+自对齐四重曝光(SAQP,TechInsights 评估)出货 7nm 级(N+2)芯片;2023 年 8 月末 Mate 60 Pro「未发先售」,搭载的 Kirin 9000S 经 TechInsights 拆解认定为采用该工艺(107mm² 裸片、无 EUV),成为出口管制时代中国大陆成熟制程+多重曝光路线的标志性事件;据路透报道,其 N+2 亦用于华为昇腾 910C(良率受消息人士口径约束)。"],
turns: [ { y: "2000", t: "张汝京创立,对标先进代工" }, { y: "2019", t: "14nm FinFET 宣布量产" }, { y: "2020", t: "列入实体清单" }, { y: "2021–23", t: "N+2 出货;Kirin 9000S 落地终端" } ],
products: ["晶圆代工服务(成熟至先进制程)", "特色工艺(显示驱动、CIS、模拟等)"],
impact: "在中国大陆晶圆制造中产能与技术节点领先;其受管制状态使其成为出口管制有效性与「去美化产线」进展的核心观察样本。",
src: ["wiki-smic", "smic-entity", "techinsights-9000s", "reuters-huawei-910c"] });

C2.push({ id: "globalfoundries", cn: "格罗方德", en: "GlobalFoundries", founded: "2009-03-02", hq: "美国纽约州 Malta", region: "美国", models: ["Foundry"],
tagline: "AMD 制造部门的「裂解」产物：曾激进追赶最先进制程,现聚焦差异化特色工艺。",
story: ["2009-03-02 由 AMD 制造部门分拆成立,阿布扎比 Mubadala 主权基金控股(82%),继承 AMD 多座晶圆厂与制程团队,一度是除台积电、三星、Intel 外最重要的先进产能,并推进 14/12nm 等节点。",
"2018 年公司宣布中止先进节点(7nm 以下)自主研发、转向射频、图像传感器、FD-SOI 等特色工艺(公司公告与行业报道口径);2021-10 在 Nasdaq IPO。其战略转向说明：先进制程竞赛资本门槛极高,第二梯队代工须以差异化求生。"],
turns: [ { y: "2009", t: "AMD 制造分拆,米巴达拉控股" }, { y: "2018", t: "宣布中止先进制程研发,转向特色工艺" }, { y: "2021", t: "Nasdaq IPO" } ],
products: ["特色/差异化工艺(FD-SOI、RF、CIS 等)", "成熟制程代工", "硅光子(布局)"],
impact: "其「追赶→转向」的轨迹是代工市场资本密集与竞争残酷性的直接证据;特色工艺成为差异化生存范式。",
src: ["wiki-gf", "wiki-amd"] });

C2.push({ id: "synopsys", cn: "新思科技", en: "Synopsys", founded: "1986-12-18", hq: "美国加州 Sunnyvale(创立于北卡 RTP)", region: "美国", models: ["EDA/IP"],
tagline: "EDA 产业共同缔造者：从逻辑综合到「芯片设计的操作系统」,覆盖设计基础设施与 IP 全链条。",
story: ["1986-12-18 由 Aart de Geus 等人在北卡罗来纳州 Research Triangle Park 创立(初名 Optimal Solutions),早期推动逻辑综合的大规模商用,把数字前端从手工版图带入自动化;与 Cadence(1988 年由 ECAD 与 SDA 合并)、Mentor(今 Siemens EDA)构成 EDA 第一梯队。",
"其后通过自研与并购覆盖综合、布局布线、验证、测试、TCAD 及接口/处理器 IP 等全链条;EDA 虽市场规模远小于芯片本身,却是先进设计的「氧气」——没有 EDA,数亿晶体管的时序/功耗/良率收敛不可想象;其客户覆盖全部主要 IDM、Fabless 与代工厂。"],
turns: [ { y: "1986", t: "创立(Optimal Solutions),逻辑综合商用化" }, { y: "1990s", t: "确立 EDA 龙头地位" }, { y: "2024", t: "de Geus 结束三十余年 CEO 任期(公司官方口径)" } ],
products: ["逻辑综合/布局布线", "验证/测试", "半导体 IP", "软件安全(扩展业务)"],
impact: "与 Cadence 等构成高度寡占的 EDA 市场,是产业链中「杠杆率」最高的环节之一;也是美国出口管制 toolchain 的关键节点。",
src: ["synopsys-40", "eejournal-eda"] });

C2.push({ id: "applied-materials", cn: "应用材料", en: "Applied Materials", founded: "1967-11-10", hq: "美国加州圣克拉拉", region: "美国", models: ["设备"],
tagline: "全球收入最大的半导体设备商：从 CVD 薄膜到多环节设备组合,产业的「军火商」。",
story: ["1967-11-10 由 Michael A. McNeilly 等人在加州 Mountain View 创立(以 CVD 薄膜沉积设备起家),1972 年上市;产品线扩展至刻蚀、离子注入、CMP、退火、量测等多环节,长期为全球收入最大的半导体设备公司(行业公开统计口径)。",
"2013 年曾拟以约 90 亿美元收购东京电子(未实现);在 EDA-设备-材料的管制链条中,应用材料是美国设备影响力的核心载体之一,其财报与订单周期被视为全球晶圆厂资本开支的领先指标。"],
turns: [ { y: "1967", t: "McNeilly 创立,CVD 起家" }, { y: "1972", t: "上市" }, { y: "2013", t: "收购东京电子提议未实现" } ],
products: ["CVD/PVD/外延", "刻蚀/注入/CMP", "量测与检测", "显示/光伏设备(多元)"],
impact: "设备是「制造能力」的物质载体;应用材料的规模与产品广度使其成为全球产能扩张节奏的直接调节者。",
src: ["wiki-amat", "amt-tel-2013"] });

C2.push({ id: "lam-research", cn: "泛林集团", en: "Lam Research", founded: "1980", hq: "美国加州 Fremont", region: "美国", models: ["设备"],
tagline: "刻蚀与沉积设备领导者：「三维结构专家」,3D NAND 与先进逻辑的刻蚀能力前提。",
story: ["1980 年由 David Lam 创立(CHM/SEMI 口述历史口径),推出业界首台全自动等离子体刻蚀系统,从刻蚀这一「难点环节」切入并逐步扩展至沉积、去胶清洗等。",
"在 3D NAND(高深宽比刻蚀)与先进逻辑(多图案化、GAA 相关工艺)时代,刻蚀成为决定良率的核心环节之一,Lam 与东京电子、TEL 系及中国北方华创等构成刻蚀设备的主要供给;其订单结构与存储/逻辑资本开支高度相关。"],
turns: [ { y: "1980", t: "David Lam 创立;首台全自动等离子刻蚀系统" }, { y: "2010s–20s", t: "3D NAND 层数竞赛中的刻蚀领导地位(行业口径)" } ],
products: ["等离子刻蚀", "薄膜沉积", "去胶/清洗", "晶圆搬运等"],
impact: "把刻蚀从辅助工序变成「三维结构时代」的瓶颈环节;设备能力直接决定 NAND 层数与 GAA 落地节奏。",
src: ["lam-history", "chm-lam"] });

C2.push({ id: "kla", cn: "科磊", en: "KLA", founded: "1975(KLA Instruments)", hq: "美国加州 Milpitas", region: "美国", models: ["设备(检测/量测)"],
tagline: "检测与量测的垄断级玩家：「良率时代的眼睛」,没有它,先进制程无从谈良率。",
story: ["1975 年 Ken Levy 与 Bob Anderson 创立 KLA Instruments(光罩缺陷检测起家);1976 年 Tencor(Karel Urbanek 与 John Schwabacher 创立)进入量测领域;1997 年两者合并为 KLA-Tencor,后更名 KLA,长期主导缺陷检测/量测设备市场(份额长期领先,行业口径)。",
"制程每进入一代,缺陷控制与量测反馈的权重就上升一次：先进节点中检测/量测设备占晶圆厂设备投资的比重持续提高,KLA 的图形化晶圆检测、电子束检测与计算良率方案构成良率爬坡的「闭环」;其商业地位使其在出口管制与产能竞赛中同样具有杠杆。"],
turns: [ { y: "1975", t: "KLA Instruments 创立" }, { y: "1976", t: "Tencor 创立" }, { y: "1997", t: "合并为 KLA-Tencor(后更名 KLA)" } ],
products: ["图形化晶圆检测", "电子束检测/量测", "光罩检测", "良率管理软件"],
impact: "在「看不见的环节」掌握良率命门;检测/量测是先进制程良率爬坡不可绕开的设备类别。",
src: ["wiki-kla"] });

C2.push({ id: "toshiba", cn: "东芝(半导体/闪存)", en: "Toshiba(Semiconductor / Flash)", founded: "1939(东京芝浦电气)", hq: "日本东京", region: "日本", models: ["IDM(历史)"],
tagline: "NAND 闪存的诞生地：舛冈富士雄的「秘密项目」给了行业非易失高密度存储,公司自身则逐步退出主流存储制造。",
story: ["1939 年以东京芝浦电气创立(公司官方史口径);1980 年代作为全球存储与逻辑强厂参与美日竞争。1980 年,工程师舛冈富士雄受命组建秘密小组,发明可电擦除非易失存储——NOR(1984 年发表)与 NAND(1987 年 IEDM 发表)闪存相继问世,「Flash」之名据多方回顾来自同事将快速擦除比作相机闪光;东芝随后在 1980 年代末将 NAND 商业化。",
"1990 年代东芝在 NAND/DRAM 上居全球前列;经历存储业务重组、财务风波后,其存储业务被分拆重组(现铠侠 Kioxia 体系),东芝逐步退出主流存储制造,但 NAND 架构的发明权使其在存储史上占据原点位置。"],
turns: [ { y: "1939", t: "东京芝浦电气创立" }, { y: "1980", t: "舛冈富士雄秘密项目：闪存构想" }, { y: "1984/1987", t: "NOR 发表/NAND IEDM 发表" }, { y: "2010s", t: "存储业务分拆重组(铠侠体系)" } ],
products: ["NAND 闪存(发明与早期产品)", "DRAM(历史)", "逻辑/元器件(历史)"],
impact: "闪存的发明让「断电不丢失」成为消费电子的默认前提——U 盘、存储卡、SSD 与手机存储皆源于此。",
src: ["ieee-spectrum-toshiba", "toshiba-flash", "wiki-masuoka", "wiki-nand-paper"] });
