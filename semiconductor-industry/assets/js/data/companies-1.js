/* 半导体产业史 · 企业档案(一) */
window.SEMI = window.SEMI || {};
SEMI.companies = SEMI.companies || [];
var C = SEMI.companies;

C.push({ id: "bell-labs", cn: "贝尔实验室", en: "Bell Laboratories", founded: "1925-01", hq: "美国新泽西州 Murray Hill", region: "美国", models: ["研究机构"],
tagline: "二十世纪工业研究的摇篮：晶体管、信息论、Unix、CCD 皆出于此。",
story: ["1925 年 1 月,AT&T 与 Western Electric 合资成立 Bell Telephone Laboratories,把基础研究、产品开发与制造工程合于一体,成为工业研究制度的原型。",
"1947 年 12 月,Bardeen、Brattain 在 Shockley 领导下发明点接触晶体管;1948 年 Shannon 发表信息论;此后陆续产出硅太阳能电池(1954)、CCD(1969)、Unix 与 C 语言等成果。AT&T 拆分(1984)后实验室历经分立重组,现以 Nokia Bell Labs 名义延续研究。"],
turns: [ { y: "1925", t: "作为 Bell Telephone Laboratories 成立(AT&T 与 Western Electric 合资)" }, { y: "1947", t: "点接触晶体管演示成功,固态电子时代开端" }, { y: "1948", t: "Shannon 信息论发表;晶体管公开宣布" }, { y: "1954", t: "硅太阳能电池(光伏)实用化" }, { y: "1969", t: "CCD 发明;Unix 诞生于同一段时期" } ],
products: ["晶体管", "信息论", "硅太阳能电池", "CCD", "Unix / C 语言"],
impact: "以「基础研究+工程化」的双轨模式定义了大型研究实验室;其成果外溢塑造了整个信息产业。",
src: ["wiki-bell", "wiki-history-transistor", "chm-transistor"] });

C.push({ id: "fairchild", cn: "仙童半导体", en: "Fairchild Semiconductor", founded: "1957-10-01", hq: "美国加州圣何塞", region: "美国", models: ["IDM(历史)"],
tagline: "「半导体摇篮」:八叛徒与平面工艺孕育了硅时代,其「仙童子女」创办了 Intel、AMD 等公司。",
story: ["1955 年 Shockley 在 Beckman 资助下于 Mountain View 创立肖克利半导体实验室;1957 年,因不满其管理,Noyce、Moore、Hoerni 等八人(「八叛徒」)出走,在 Fairchild Camera and Instrument 支持下于 1957-10-01 成立仙童半导体。",
"仙童确立了平面工艺(1959)、首只现代扩散型晶体管与首块平面单片 IC(1960),并奠定了 MOS 相关工艺基础;1968 年 Noyce/Moore 出走创立 Intel,1969 年仙童系团队创立 AMD——「八叛徒」与「仙童子女」成为硅谷人才流动文化的源头。公司后经 Schlumberger、National Semiconductor 转手,2016 年被 ON Semiconductor 收购,品牌停用。"],
turns: [ { y: "1957", t: "八叛徒出走并创立仙童半导体部门" }, { y: "1959", t: "Hoerni 平面工艺专利;首只扩散型晶体管发布" }, { y: "1960", t: "首块平面单片集成电路(Jay Last 团队)" }, { y: "1968–69", t: "Noyce/Moore 创立 Intel;仙童系创立 AMD" }, { y: "2016", t: "被 ON Semiconductor 收购,品牌退出历史" } ],
products: ["晶体管", "集成电路", "平面工艺", "MOS 工艺"],
impact: "以工艺创新与人才外溢定义了早期行业组织方式;「摇篮/子女」谱系是理解硅谷史的关键线索。",
src: ["wiki-fairchild", "chm-planar", "ethw-planar", "chm-ic"] });

C.push({ id: "ti", cn: "德州仪器", en: "Texas Instruments", founded: "1930(GSI)/ 1951 更名", hq: "美国得州 Dallas", region: "美国", models: ["IDM"],
tagline: "集成电路的发明地与硅晶体管先行者;今日全球模拟芯片龙头。",
story: ["前身 Geophysical Service(1930)由地球物理业务起家,1951 年更名 Texas Instruments。1954 年推出世界首只商用硅晶体管与晶体管收音机;1958 年 Kilby 在 TI 中央研究实验室发明集成电路(1958-09-12 演示),并获 2000 年诺贝尔物理学奖。",
"1960 年代以 TTL 逻辑家族主导数字器件;1967 年推出手持计算器。其后经历多次业务重组,聚焦模拟与嵌入式处理芯片,至今为全球模拟芯片收入领先者。"],
turns: [ { y: "1930", t: "前身 Geophysical Service 创立" }, { y: "1951", t: "更名 Texas Instruments" }, { y: "1954", t: "世界首只商用硅晶体管" }, { y: "1958", t: "Kilby 发明集成电路" }, { y: "1967", t: "手持计算器(Cal-Tech 系列)" } ],
products: ["硅晶体管", "集成电路", "TTL 逻辑", "计算器", "模拟/嵌入式芯片", "DLP 投影"],
impact: "两次定义行业起点(硅晶体管、IC),并以模拟芯片专长穿越了数字时代的周期更替。",
src: ["wiki-ti", "kilby-paper", "dpma-kilby"] });

C.push({ id: "ibm", cn: "IBM", en: "International Business Machines", founded: "1911(CTR)/ 1924 更名 IBM", hq: "美国纽约州 Armonk", region: "美国", models: ["IDM(历史)", "研究机构"],
tagline: "从制表机到 System/360:定义企业计算时代的巨头,贡献 DRAM 单元等基础发明。",
story: ["1911 年以计算-制表-记录公司(CTR)创立,1924 年更名 IBM。1964-04-07 发布 System/360——首个覆盖商用与科学计算全谱系的兼容计算机家族,带动 SLT 封装与半导体器件大规模采用;1960–70 年代 IBM 占美国计算机市场约 80%。",
"1967 年 IBM 为 Dennard 的单晶体管 DRAM 单元申请专利(1968 年获授权),为存储产业奠定器件基础;其后在 RISC 研究、大型机、PC(1981)与芯片研究(如 GMR 磁头,2007 年诺贝尔物理学奖相关成果)上持续产出;今天 IBM 以研究(量子、先进逻辑)与 Power/Telum 等自研芯片结合代工生态运作。"],
turns: [ { y: "1911", t: "CTR 创立;1924 年更名 IBM" }, { y: "1964", t: "System/360 发布,兼容机家族范式" }, { y: "1967–68", t: "Dennard DRAM 单元专利(产业源头)" }, { y: "1981", t: "IBM PC 定义开放架构 PC 产业" } ],
products: ["System/360", "SLT 封装", "DRAM 单元专利", "大型机", "PC"],
impact: "以「系统牵引器件」的模式长期定义需求侧;其研究实验室是半导体基础发明的重要来源。",
src: ["wiki-ibm", "nature-dram"] });

C.push({ id: "intel", cn: "英特尔", en: "Intel", founded: "1968-07-18", hq: "美国加州圣克拉拉", region: "美国", models: ["IDM"],
tagline: "微处理器与 x86 生态的开创者;「摩尔定律」同名公司,长期扮演制程引领者。",
story: ["1968-07-18 由 Noyce 与 Moore 在投资人 Arthur Rock 支持下创立。1970 年推出首款商业成功 DRAM(1103);1971 年 4004 开创微处理器;1978 年 8086 确立 x86 谱系;1985 年的 386、1993 年的 Pentium 连续定义 PC 算力。",
"1980 年代中期日本存储竞争后,Intel 逐步退出商用 DRAM、聚焦微处理器(行业通说口径)。2011 年以 22nm Tri-Gate 率先量产三维晶体管;2021 年 CEO Pat Gelsinger 提出「IDM 2.0」,重建先进制程节奏并进军代工服务;2025 年公布 18A——首次同时把 RibbonFET(GAA)与 PowerVia(背面供电)两项技术带入高量产的工艺——进入高量产,Panther Lake 首发(2025-10-09 公告已处于生产、亚利桑那 Fab 52 年内爬坡高量产),当前处于制程追赶与 AI PC/数据中心并行的战略调整期。"],
turns: [ { y: "1968", t: "Noyce/Moore 创立 Intel" }, { y: "1971", t: "4004:首款商用微处理器" }, { y: "1978", t: "8086:x86 架构开端" }, { y: "2011", t: "22nm Tri-Gate(FinFET)率先量产" }, { y: "2014/2018", t: "EMIB 宣布 / Foveros 宣布:封装线(桥式 2.5D 与逻辑 3D)" }, { y: "2021", t: "IDM 2.0:制造复兴与代工开放" }, { y: "2025", t: "18A 高量产:Panther Lake 首发(RibbonFET+PowerVia)" } ],
products: ["4004/8086/x86", "Pentium/Core", "DRAM(历史)", "NOR Flash(历史)", "代工服务(Intel Foundry)"],
impact: "定义了「微处理器+PC」时代的技术节奏;摩尔定律与其制程路线图长期是行业预期锚。",
src: ["wiki-intel", "intel-timeline-1103", "intel-4004-facts", "intel-chips-timeline", "intel-22nm", "ecommercetimes-trigate", "intel-18a-pr", "intel-18a-brief"] });

C.push({ id: "amd", cn: "超微", en: "Advanced Micro Devices (AMD)", founded: "1969-05-01", hq: "美国加州圣克拉拉", region: "美国", models: ["Fabless(现)", "IDM(历史)"],
tagline: "从「第二供应商」到 x86 双雄：以 Zen/chiplet 与苏姿丰完成对 Intel 的罕见逆袭。",
story: ["1969-05-01 由前仙童市场总监 Jerry Sanders 率团队创立,早期以半导体「第二供应商」与逻辑/存储产品立足;1980 年代起与 Intel 在 x86 上形成授权-竞争格局,2003 年以 x86-64(Opteron/Athlon 64)抢先引入 64 位扩展。",
"2006 年收购 ATI 获得图形能力;2009 年制造部门分拆为 GlobalFoundries,AMD 转为 Fabless;2014 年苏姿丰(Lisa Su)出任 CEO,以 Zen 架构(2017 Ryzen/EPYC,chiplet 多芯片设计)与性价比策略收复失地;2022 年完成对 Xilinx 的收购,形成 CPU+GPU+FPGA 组合,并成为 AI 加速器市场 NVIDIA 的主要挑战者。"],
turns: [ { y: "1969", t: "Jerry Sanders 率仙童系团队创立 AMD" }, { y: "2003", t: "x86-64 扩展(Opteron/Athlon 64)" }, { y: "2009", t: "制造分拆为格芯,转为 Fabless" }, { y: "2014", t: "苏姿丰出任 CEO" }, { y: "2017", t: "Zen/Ryzen 与 EPYC:chiplet 反攻" }, { y: "2022", t: "完成 Xilinx 收购" } ],
products: ["Ryzen/EPYC(CPU)", "Radeon/Instinct(GPU)", "FPGA(Xilinx/Versal)", "半定制芯片"],
impact: "证明了「Fabless+chiplet+授权生态」路线可以对垂直整合巨头构成持续竞争压力。",
src: ["wiki-amd", "wiki-gf", "wiki-zen"] });

C.push({ id: "tsmc", cn: "台积电", en: "Taiwan Semiconductor Manufacturing Company", founded: "1987-02-21", hq: "中国台北 新竹", region: "中国台北", models: ["Foundry"],
tagline: "全球最大纯晶圆代工：以「专用代工」模式把芯片设计与制造解耦,支撑全行业的制程演进。",
story: ["1985 年张忠谋受命主持 ITRI,1987-02-21 创立台积电(ITRI 与飞利浦等出资),开创「专用集成电路代工」:只制造、不与客户竞争,以制程良率与服务立厂,重塑产业分工(官方自述为全球首家专用 IC 代工企业;联电 1980 年更早实践代工)。",
"此后以约每两年一代的节奏推进制程(2010 年代末 7nm 量产、2019 年 N7+ 成为首个 EUV 量产工艺、2020 年代 5/3nm 领先),并把先进封装(CoWoS 2012、InFO 2016、SoIC)发展为 AI 芯片的关键基础设施;作为 NVIDIA、AMD、Apple、Broadcom 等几乎所有 AI/高性能芯片的制造方,处于全球供应链的枢纽位置。2024 年公布 A16(Super Power Rail 背面供电,目标 2026 年投产)等路线图技术,把制程竞争延伸到「晶圆背面」。"],
turns: [ { y: "1987", t: "张忠谋创立,专用代工模式定型" }, { y: "2012", t: "CoWoS 2.5D 封装平台推出" }, { y: "2016", t: "InFO 扇出封装量产(Apple A10 首用)" }, { y: "2019", t: "N7+:业界首个 EUV 量产工艺" }, { y: "2024", t: "A16 公布:背面供电(SPR)进入路线图" }, { y: "2025", t: "N2(2nm GAA)量产" } ],
products: ["先进逻辑工艺节点", "CoWoS/InFO/SoIC 封装", "2.5D/3D 集成服务"],
impact: "把「制造」变成可独立定价与竞赛的专业环节,使芯片设计民主化,同时自身成为地缘科技格局的中心节点。",
src: ["tsmc-ar2011", "tsmc-foundry-about", "ieee-spectrum-chang", "tsmc-cowos", "tsmc-ar2016", "tsmc-tech-7nm", "tsmc-tech-2nm", "tsmc-a16-pr"] });

C.push({ id: "samsung", cn: "三星(半导体)", en: "Samsung Electronics / Samsung Semiconductor", founded: "集团 1938-03-01 / 电子 1969-01-13 / 半导体 1974 进入", hq: "韩国 水原", region: "韩国", models: ["IDM"],
tagline: "从贸易公司到全球存储之王：以逆周期扩张与 3nm GAA 冒险确立第二极。",
story: ["三星 1938 年由李秉喆创立于大邱(起家于贸易),1969-01-13 成立三星电子(Samsung Electric Industries);1974 年通过收购进入半导体(官方历史口径),早期以记忆体代工与消费电子协同。",
"1983 年开发 64K DRAM,1992 年推出全球首款 64Mb DRAM 并成为 DRAM 份额第一;以「逆周期投资」穿越存储价格周期,长期居 DRAM/NAND 出货前列;2013 年商用 3D V-NAND 开启 NAND 堆叠时代,2016 年商用 HBM2;逻辑方面作为 Foundry 挑战者持续追赶,2022-06-30 全球首发 3nm GAA(3GAP)初期生产。2025-12 公布 Exynos 2600(自称「业界首款 2nm GAA 量产」),于 2026 年 Galaxy S26 部分市场落地;2026-02 宣布 HBM4 量产出货(「业界首套商用 HBM4」公告口径,1c DRAM+4nm 逻辑基座裸片)。"],
turns: [ { y: "1938/1969", t: "三星创立/三星电子成立" }, { y: "1974", t: "进入半导体(收购)" }, { y: "1983", t: "开发 64K DRAM" }, { y: "1992", t: "全球首款 64Mb DRAM;DRAM 份额第一" }, { y: "2013", t: "3D V-NAND 商用" }, { y: "2022", t: "全球首发 3nm GAA 初期生产" }, { y: "2024", t: "12 层 HBM3E:改良 TC-NCF、层间距 7µm(媒体口径)" }, { y: "2026", t: "HBM4 量产出货(2 月公告);2nm GAA 落地 Exynos 2600" } ],
products: ["DRAM", "NAND/V-NAND", "HBM", "Exynos SoC", "代工服务", "显示面板"],
impact: "以财阀资本+逆周期打法改变存储市场格局;其代工与 GAA 尝试是全球制程竞赛的第二引擎。",
src: ["samsung-semi-history", "samsung-gaa", "wiki-samsung", "samsung-hbm4-pr", "yonhap-exynos2600", "samsung-exynos2600"] });

C.push({ id: "skhynix", cn: "SK 海力士", en: "SK hynix", founded: "1983-02-24(现代电子)", hq: "韩国 利川/首尔", region: "韩国", models: ["IDM"],
tagline: "从破产边缘到 AI 存储中枢：HBM 头号供应商,推动堆叠存储与高带宽时代。",
story: ["1983-02-24 以 Hyundai Electronics Industries 创立(现代集团;创始人郑周永以「半导体是工业大米」的定位推动);1999 年并购 LG Semicon,2001 年更名 Hynix,2012 年并入 SK 集团,完成从财债危机到集团化重生的转变。",
"以 HBM 路线确立差异化领导地位：2019 年量产全球首个 128 层 4D NAND;2020 年推出全球首款 DDR5 并宣布收购 Intel NAND 业务(Solidigm);2024-09 量产全球首个 12 层 HBM3E、2024-11 量产全球首个 321 层 NAND;2025 年供应全球首个 12 层 HBM4 样品、9 月完成 HBM4 开发并建立量产体制,且率先导入 High-NA EUV 量产。2026 年 HBM4 于 Q2 开始量产出货(Q3 财报预计 Q4 出货与营收超过 HBM3E、成为主流产品),12 月宣布完成 HBM4E 开发并启动量产(8 层 32GB、12nm 基座裸片)。作为 NVIDIA 数据中心 GPU 的核心 HBM 供应商,处于 AI 供应链要害。"],
turns: [ { y: "1983", t: "现代电子成立" }, { y: "1999/2001", t: "并购 LG Semicon/更名 Hynix" }, { y: "2012", t: "并入 SK 集团" }, { y: "2020", t: "首款 DDR5;宣布收购 Intel NAND 业务" }, { y: "2019", t: "MR-MUF 用于 HBM2E(堆叠工艺路线分化)" }, { y: "2024", t: "12 层 HBM3E 与 321 层 NAND 量产" }, { y: "2025", t: "HBM4 样品→量产体制;High-NA EUV 导入" }, { y: "2026", t: "HBM4 量产出货(Q2);HBM4E 量产(12 月)" } ],
products: ["DRAM", "NAND/4D NAND", "HBM(HBM2E→HBM3E→HBM4→HBM4E)", "企业级 SSD(Solidigm)"],
impact: "在存储三寡头中以 HBM 先发确立 AI 时代卡位,把「带宽」变为存储竞争的主维度。",
src: ["skhynix-history", "skhynix-news-101", "wiki-skhynix", "skhynix-q326", "skhynix-hbm4e-pr"] });

C.push({ id: "micron", cn: "美光", en: "Micron Technology", founded: "1978-10-05", hq: "美国爱达荷州博伊西", region: "美国", models: ["IDM"],
tagline: "美国最后的全整合存储制造大厂：从四人设计事务所到全球 DRAM/NAND 巨头。",
story: ["1978-10-05 由 Ward Parkinson、Joe Parkinson、Dennis Wilson、Doug Pitman 四人在博伊西一间牙科诊所地下室创立,起点为半导体设计顾问;1979 年设计出当时最小 64K DRAM,1984 年首座晶圆厂破土并推出最小 256K DRAM,1987 年达 1Mb DRAM。",
"作为美国少数幸存的全整合内存制造商(IDM),美光在 DRAM/NAND 上长期位居全球前列;经历多次行业整合(含对 Intel 合作/收购安排的调整),在 AI 时代推进 HBM3E 等高端产品开发并进入主流客户供应链(行业报道口径),承担美国存储制造回归的政策角色。2026 年 HBM4(36GB 12 层)进入高量产出货,面向 NVIDIA Vera Rubin 平台(新闻稿口径)。"],
turns: [ { y: "1978", t: "四人于博伊西创立" }, { y: "1979", t: "设计当时最小 64K DRAM" }, { y: "1984", t: "首座晶圆厂破土;256K DRAM" }, { y: "2020s", t: "HBM3E 等进入 AI 供应链(行业报道口径)" }, { y: "2026", t: "HBM4 高量产出货(面向 NVIDIA Vera Rubin,新闻稿口径)" } ],
products: ["DRAM", "NAND", "Crucial 品牌", "HBM(新一代)"],
impact: "在美国产业空心化背景下保住了本土先进存储制造能力;是「存储主权」议题的美国样本。",
src: ["micron-timeline", "micron-idaho", "wiki-micron", "micron-hbm4-pr"] });

C.push({ id: "asml", cn: "阿斯麦", en: "ASML", founded: "1984", hq: "荷兰 费尔德霍芬", region: "欧洲(荷兰)", models: ["设备"],
tagline: "全球唯一 EUV 光刻机供应商：以四十年光学积累,扼住先进制程的「咽喉」。",
story: ["1984 年 Philips 与 ASM International 创立 ASML(起点是飞利浦 1970 年代初的光刻研发与一间漏雨的棚屋),同年推出首台 PAS 2000 步进光刻机;1986 年 PAS 2500 确立对齐技术基础。",
"以「整体光刻」(光刻机+计算光刻+量测)路线演进：2001 年 TWINSCAN 双工件台、2003 年首台浸没式 AT:1150i、2006 年首批 EUV Alpha Demo Tool 与量产型浸没式 XT:1700i、2010 年原型 EUV NXE:3100、2013 年收购光源厂 Cymer、2016 年量产型 NXE:3400 获批量订单、2023 年首台 High-NA(0.55)EXE 交付、2025 年推出先进封装光刻 XT:260。EUV 由多国实验室接力(imec、SUNY、美国能源部/EUV LLC)而由 ASML 独力产业化,使其成为 7nm 以下制程不可替代的单点。"],
turns: [ { y: "1984", t: "Philips/ASM 合资创立;首台 PAS 2000" }, { y: "2001/2003", t: "TWINSCAN 双工件台/首台浸没式" }, { y: "2006/2010", t: "EUV 原型(ADT/NXE:3100)" }, { y: "2013", t: "收购 Cymer 补齐光源" }, { y: "2016/2023", t: "量产型 NXE:3400/首台 High-NA EXE" } ],
products: ["DUV/EUV 光刻系统", "计算光刻", "量测(YieldStar)", "翻新系统", "先进封装光刻"],
impact: "把最复杂的光学系统工程变成可量产设备;其 EUV 垄断使全球先进制程形成单点依赖的地缘结构。",
src: ["asml-history", "asml-euv-stories", "asml-euv-products"] });
