# 研究记录(事实核查日志)

查阅日期统一为 **2026-12-24**(2026-12-29、2026-12-30 与 2026-12-31 增补批次按实际查阅日标注)。方法:联网搜索 + 直接抓取权威页面(`extract.py` 按模式摘录句子),官方优先、交叉核对。以下记录已核实事实、口径差异与未采信项。

### 第八轮(巴龙双源补强 + EUV Blank 第三家复核 + 回归增强,2026-12-31–2027-01-01,优化流水线第 5 轮)

- 规模:**141 事件 / 39 企业 / 14 专题 / 242 来源 / 63 术语**(来源 +1:huawei-balong-5000;事件/企业/专题/术语不变,对应计数断言无需同步;来源计数断言 241→242 已同步)。
- **巴龙裁决闭环(r2 遗留 5 → r3 遗留 2 → r4 遗留 1,本轮采用「补强」)**:裁决规则(r4 定):wiki-hisilicon 原文 + 另一独立来源可证 → 补强 products 行并更新该来源 used 字段;否则删。
  - 源一(在库,2026-12-31 抓取):wiki-hisilicon 原文(en.wikipedia.org/wiki/HiSilicon,修订版 1390912811,最后编辑 2026-12-11)——「Smartphone modems」节专记巴龙八型号:700(LTE TDD/FDD)、710(MWC 2012 发布,3GPP R9、LTE Cat.4,为 K3V2 设计)、720(LTE Cat6、300 Mbit/s)、750(LTE Cat 12/13)、765(8×8 MIMO、LTE Cat.19、FDD 1.6 Gbit/s)、5G01(5G 下行 2.3 Gbit/s,sub-6+mmWave)、5000(全球首款台积电 7nm 5G 多模芯片,2019 年 Q1 推出、首个 SA/NSA、支持全 NR TDD/FDD)、6000(首见于 Mate 70 Pro,2024-11-26);信息框品牌含 Balong;该页引 hisilicon.com 巴龙产品页与官方 Balong 765 新闻为参考文献。
  - 源二(新增,2026-12-31 抓取):华为官方新闻稿(huawei-balong-5000,huawei.com,2019-01-24)——正式发布 Balong 5000:2G/3G/4G/5G 单芯片、全球首款同时支持 SA/NSA、Sub-6GHz 峰值 4.6 Gbps/mmWave 6.5 Gbps、首款支持 V2X 的多模基带,同日发布 5G CPE Pro(公司口径)。
  - 交叉核实:发布日期 2019-01-24(官方)与「Q1 2019」(维基)一致;「全球首款」两源互证。**口径注:新闻稿未提工艺节点,「全球首款 7nm」为维基口径**,已在 wiki-hisilicon used 字段明示。
  - 落地:companies-5.js products 行「巴龙(Balong)基带等(历史口径)」→「巴龙(Balong)基带系列(700/710/720/750/765/5G01/5000/6000;Balong 5000 为全球首款 7nm 5G 多模基带,2019-01 发布)」;wiki-hisilicon used 字段补巴龙覆盖;企业 src +huawei-balong-5000;sources-5.js 文件头覆盖注记同步。
- **EUV Blank「第三家」复核闭环(r2 遗留 3,本轮维持「未具名」)**:2026-12-31 检索多来源(chipsupplychain.org 2026-12-26 版、VLSI Korea 2026-10-26、SemiconductorX、SpecForge 2026-10-10、SemiEngineering 2018-11-15 等)——**无任何来源具名 AGC 所称第三家**;chipsupplychain.org 明记「AGC says only three firms… AGC and Hoya are two of them」而第三家仍不具名。候选态势(不写入站点,避免推断为事实):韩国 S&S Tech(2026 年 EUV Blank 进入客户验证阶段、目标 2027 年初完成验证——The Elec/SemiconductorX 转述口径;但未量产,SPIE「两家达到量产供应标准」口径仍成立)、Applied Materials(SemiEngineering 2018 记其在新加坡开发下一代 EUV Blank,未成为量产供应商)。站内三处(industry.js 材料环节 / techs-5.js 材料专题 / sources-6.js agc-euv-blank used)表述不变。
- **回归增强(r4 遗留 6 / 建议 5,本轮落地)**:① 移动 industry 应用面板点击断言 + industry-apps-mobile.png;② `SEMI_FULLPAGE=1` fullPage 截图模式(默认关,常规产物不变;timeline-mobile 保留显式视口截图);③ companies-huawei-desktop.png 内容截图(巴龙产品线,华为卡片在折叠线下,r4 建议 3 模式);④ 来源计数断言 241→242 + huawei-balong-5000 锚点/used 字段在位断言;⑤ 华为巴龙产品线在位断言。**121 断言全过**(117+4)、控制台/页面错误 0。
- **跨日期留档**:会话始于 2026-12-31,全部内容编辑于当日完成(meta.updated 保持 2026-12-31,即内容变更日,页脚断言不变);回归复跑与报告于 2027-01-01 完成;新增来源 accessed 记 2026-12-31(实际查阅日)。
- **截图字节对照观察**:sources-desktop/sources-mobile/index-desktop 因 +1 来源而变(预期);companies-mobile.png 与 r4 字节不同(65020→71095)——确定性复核:本环境 t0 与 t+1.2s 两次截图字节一致且与归档相同,当前产物可复现;r4 字节差推断为运行间字体加载时序差异,内容无异常(截图目验:企业档案页、39 卡、筛选器、首卡贝尔实验室在位)。
- **时效项(勿强求)**:SK hynix 2026Q4 财报(2027-01 下旬发布,2027-01-01 尚未发布)、SIA 2026 全年数据(2027-02 发布)均未到核验时点,维持现状,登记遗留。
- **验证**:浏览器回归 121 断言全过、控制台/页面错误 0(外部字体失败另计 0);改动 JS 全部 `node --check` 过;测试服务与 headless 浏览器用后即停,8104/8103 端口释放、`ps` 无残留已核验;8102(他 worktree)/8084(用户服务)未触碰。Lighthouse:本机无 CLI,登记「环境所限从缺」(沿用 r1 记录于 README)。

### 第七轮(HBM 专题里程碑同步 + 应用环节国产算力生态注脚 + 回归增强,2026-12-31,优化流水线第 4 轮)

- 规模:**141 事件 / 39 企业 / 14 专题 / 241 来源 / 63 术语**(计数不变——本轮两处内容增量均为对既有数据的同步/注脚,未新增事件/来源/企业/术语,回归计数断言无需同步)。
- **HBM 专题里程碑同步(r3 建议 2)**:techs-4.js HBM 专题里程碑 +3(2026 三星「业界首套」12 层 HBM4E 样品[5 月,公司口径]/美光 FY26Q3 财报记 HBM4E 预计 2027 日历年量产[6 月,公司口径]/SK hynix HBM4E 早期量产[12 月,公司口径]),与时间轴 2026-05-29、2026-12-27 事件对齐;原理段 HBM4E 句改写为三社「样品/量产」起点口径并列;src +2(samsung-hbm4e-pr / micron-fq326,**均已在库,无新增检索、无新事实风险**)。
- **应用环节国产算力生态注脚(r1/r2 建议 4 之①,采用)**:industry.js 应用环节 desc 加注脚——华为昇腾 910 系列(2019 年发布,910C 于 2025 年开始批量出货)与 2025-09 首次公布的 950/960/970 路线图构成主线,由中芯国际 N+2 工艺制造(媒体与消息人士口径);美国商务部官员 2025-06 国会证词估计昇腾 2025 年产能不超过 20 万颗;HBM 供给、先进设备与良率仍是硬约束。key 列表加「国产算力生态(昇腾等)」、代表企业加 huawei(面板直链档案)、bottleneck 补半句、src +5(xinhua-ascend910 / reuters-huawei-910c / reuters-huawei-massprod / reuters-huawei-200k / reuters-huawei-roadmap,**均已在库**)。全部事实逐条对照在库来源 used 字段核实,未新增检索;「核不到宁缺」前提成立(材料可支撑),故采用。
- **华为「巴龙」(r2 遗留 5 / r3 遗留 2,本轮未动,理由留档)**:任务书①/②二选一,本轮采用①。②之「补强」需新来源核验(在库 wiki-hisilicon / wiki-huawei 的 used 字段均未覆盖巴龙事实,超出「现有材料」边界);「删除」则失去一条历史真实产品线(海思巴龙基带为公开常识但站内无来源承载)——留下一轮:若 wiki-hisilicon 原文 + 另一独立来源可证,则补具体型号/年份;否则删该条 products 项。
- **回归增强与径正**:① 新增在位断言 9 条(industry 应用面板注脚/华为直链/来源链接 ×3、键盘 Enter/Space ×2、technology HBM 里程碑 ×3 + 原理段口径 ×1);② 产业链节点键盘操作断言(r3 建议 5)落地;③ 端口可 `SEMI_TEST_PORT` 覆盖(本轮用 8110,避开 8102/8084 占用);④ **径正:r3 脚本 `companies-mobile.png` 实为 glossary 页截图**(漏 `goto companies.html`,与 glossary-mobile.png 字节相同),已修复并重新生成;⑤ 新增内容专属截图 technology-hbm-desktop.png(technology-desktop 为视口截图,折叠线以下 HBM 段不可见);⑥ **径正:README「验证」节原写「91 断言」且 NODE_PATH 指 shot/node_modules(实无 playwright-core,仅 puppeteer)**;notes.md 第六轮条目「102 断言」与 r3 报告「108」不符——本轮复核 HEAD 脚本运行时断言数 = 108(117 − 本轮新增 9 = 108 ✓),README 已更新为 117 断言并修正 NODE_PATH 与同步纪律说明。
- **时效项(勿强求)**:SK hynix 2026Q4 财报(2027-01 发布)与 SIA 2026 全年数据(2027-02 发布)均未到核验时点,维持现状、登记遗留。
- **验证**:浏览器回归 **117 断言全过、控制台/页面错误 0**(外部字体失败另计 0);改动 JS 全部 `node --check` 过;截图按惯例更新(industry-apps-desktop、technology-hbm-desktop 新增,companies-mobile 修复后重新生成);测试服务与 headless 浏览器用后即停,8110/8103 端口释放、`ps` 无残留已核验。

### 第六轮(浏览器级回归 + SMEE 建档 + 数据卫生 + 2026 事件补充,2026-12-30,优化流水线第 3 轮)

- 规模:**141 事件 / 39 企业 / 14 专题 / 241 来源 / 63 术语**;新增数据文件 companies-6.js(六个内容页同步加 script 引用;glossary 页不依赖);sources-6.js 追加 5 条来源(HBM4E 跟进 ×3、A16 进展 ×2)。
- **浏览器级回归(连续两轮缺位后本轮落地,脚本入库 `scripts/browser-regression.cjs` 供后续复跑)**:playwright-core + 本机缓存 chromium headless shell(1260);桌面 1280×900 与移动 390×844 双视口遍历七页;断言控制台/页面错误 0、无横向溢出(容差 1px)、timeline 筛选/搜索/重置/全局年序/DOM id 唯一、industry 节点交互与材料/设备面板、companies/technology/glossary/sources 计数与锚点、首页统计与精选锚点、移动导航开合、页脚日期。**结果:102 断言全过、控制台错误 0**(外部字体失败单独计数,本次为 0)。截图按 `<名称>-<desktop|mobile>.png` 惯例更新 `research/shots/`,新增 industry-materials-desktop、timeline-2026-desktop、glossary-search-desktop 与 companies/technology/sources-mobile。
- **移动端横向溢出修复(回归发现,2 处)**:`.search-box` 在 ≤760px 下输入框默认 `min-width:auto` 不可收缩,nowrap 计数文案+「重置」按钮挤出视口(timeline 390px 溢出 23px、companies 7px);修复:`.search-box { flex-wrap: wrap }` + `.search-box input { min-width: 0 }`。
- **数据卫生(径正第 2 轮报告)**:① events-3.js 尾部乱序(2024→2014→2019,大基金一期/二期)已按年序插入正确位置;② 实查另发现 **events-4.js 乱序(2015 Cu-Cu 在 2014 EMIB 之前)与 events-2.js 乱序(2026 展望在 2025 销售额之前)**,一并修复——第 2 轮报告仅点名 events-3;③ **第 2 轮报告称「重复 ID…全过」不成立**:实测 `ev-年-轨道` 式 DOM id 存在 **18 对碰撞**(如 ev-2022-ind ×4、ev-2025-node ×3),timeline.js 已改为按全量数组顺序编号(首条保留原 id 兼容首页精选锚点,后续加 -2/-3 后缀),并在 render 前对事件做**按年稳定排序**(数据按批次装载并非全局年序,排序保证各时代带内按年份呈现)。回归脚本对 DOM id 唯一性与全局年序均有断言。
- **SMEE 建档(第 2 轮建议 2,本轮采用)**:按「工商登记+专项验收+媒体报道交集」成档(companies-6.js),4 条来源全部在库(smee-history/bis-smee-2022/trendforce-smee/people-smee-2016);公司自报指标(国产化率 90%+/流片千万片/运行率 92%/国内份额 80%+)逐条标注「公司自报/媒体转述,非第三方实测」;**「前道浸没式/EUV 无官方量产披露」边界在 tagline/story/impact 三处明示**;产业链设备环节代表企业列表加入 SMEE(面板直链档案)。
- **2026 事件补充(+3,当年事件 4→7 条)**:
  - **HBM4E 跟进(2026-05-29,tr:hbm,ty:com)**:三星新闻室官方公告「业界首套 12 层 HBM4E 样品」出货(稳定 14 Gb/s、可扩展 16 Gb/s、3.6 TB/s、48GB;1c DRAM+4nm 基座;能效 +16%/热阻 -14% 以上,公司口径;量产「随客户日程」);路透同日报道记其追赶 SK hynix/美光语境;美光 FY26Q3 财报(2026-06-24,官方)记 HBM4E(1-gamma)预计 2027 日历年量产、HBM4(1-beta)高量产出货。note 并列三社「样品/量产」起点口径不裁定。
  - **A16 进展(2026-08-20,tr:node,ty:oth)**:自由时报等台媒引述消息人士(TSMC 非官方公告,事件与来源均明示)记 A16(SPR/BSPDN)完成开发与验证、Q4 量产按计划;TSMC 官网 A16/HPC 页「production ready in 2026」作官方口径并列;与 2026-04「延至 2027」报道(TrendForce 转述,见 2024-04-24 事件备注)并列、不裁定。
  - **SMEE 进博会(2026-11,tr:litho,ty:oth)**:SSC800(KrF,110nm+)/SSB800(I-line,280nm+)模型展出;自报指标全部标注公司自报口径(见上)。
- **未采信/搁置**:A16「Q4 2026 量产」仅为台媒引述消息人士口径,事件明示非官方公告、不写成既成事实;美光 HBM4E 基座工艺 2026-03-18 法说材料记 1y、2026-06-24 新闻稿记 1-gamma,采后者(较新官方新闻稿)并在来源 used 中注明;三星 GTC 2026-03-16 HBM4E 首发布与 HCB 技术并入跟进事件叙述、不单独成条;EUV Blank「第三家」仍悬置。
- **验证**:浏览器回归 102 断言(见上)+ node 数据一致性脚本(141/39/14/241/63;来源死链/公司引用/era 覆盖全过;五个事件文件各自年序 ok)+ 全部改动 JS `node --check`。无残留进程(测试服务与 headless 浏览器用后即停,已核验)。

### 第五轮(材料与设备/海外厂补充 + RISC-V 数字复核,2026-12-30,优化流水线第 2 轮)

- 规模:138 事件 / 38 企业 / 14 专题 / 236 来源 / 63 术语;新增数据文件 sources-6.js(六个内容页同步加 script 引用;glossary 页不依赖)。
- 新增事实核查(第五批,约 8 次检索/抓取,全部交叉核实):
  - **材料市场数据(SEMI)**:2024 年全球半导体材料市场 675 亿美元(+3.8%),晶圆厂材料 429 亿(+3.3%)、封装材料 246 亿(+4.7%);CMP/光刻胶/光刻胶配套呈强劲两位数增长;硅片营收 -7.1%(成熟制程去库存)。2024 年硅片出货 12,266 MSI(-2.7%)/115 亿美元(-6.5%),下半年复苏(2023 年:12,602 MSI/123 亿)。来源:SEMI 新闻稿 ×2(2025-04-28、2025-02-13)。
  - **日本材料份额**:硅片约 53%、光刻胶约 50%、涂胶显影约 88%(Brookings 2024-06);TrendForce(2023-12)记日企光刻胶供给约 80%;TOK 統合報告書 2024 记 TOK 2024 年世界份额(富士キメラ総研出货口径):EUV 28.0%(第 2)/KrF 32.4%(第 1)/ArF 15.9%(第 4)/g-i 线 22.7%(第 1)。份额口径因调研机构而异(50%–80%),并列不裁定。METI 2025-12 讲习材料(富士经济:2023 年日企光刻胶销售额份额 78%)原始 PDF 抓取失败,未入来源库、未引用。
  - **EUV 掩模 Blank**:SPIE 2024 论文记仅 AGC 与 HOYA 两家达到量产供应标准;The Elec(2026-11-12)行业估计 Hoya 约 70–75%、AGC 约 20–25%,三星面临供应紧张;HOYA FY23 Q4 FAQ:EUV Blank 需求 2024-04 起快增、预期竞争者中长期以第二供应商进入、自评尖端认证领先、High-NA Blank 仍在规格提案阶段;AGC 官方(2024-12):自称「全球三家」供应商之一(与 SPIE「两家」口径不一致,第三家未具名)、EUV Blank 2017 年投产、自称全球唯一玻璃材料到研磨/成膜/检查全流程自制(公司口径)。
  - **台积电海外厂 2024–26**:亚利桑那 Fab 1 N4 量产 2024Q4(路透 2025-01-10,Raimondo 确认;CHIPS 直接补贴 66 亿美元 2024-11 敲定),Fab 2 建屋完成 2025、N3 量产目标 2027H2,Fab 3 2025-04 奠基(N2/A16、2020 年代末),Fab 4+首座先进封装厂 2026 年初建设初期(TSMC 官网里程碑页);JASM 熊本一厂 2024 年底量产(2025 年报「良率很好」公司口径),二厂 2025-10 开工(20-F)、经产省 2026-10-16 认定计划变更(原 6/12nm、月产 4.8 万片 → 3nm、2028-12 前开始生产、月产 6,000 片;EE Times Japan);TSMC 持 JASM 约 72.6%(2026-02-28 口径);德累斯顿厂 2024 年开工(2025 年报,汽车/工业应用)。新事件 1 条(y:2026,ylab:2026-10-16,tr:ind,ty:mas)。
  - **SMEE(上海微电子)**:2002-03 创立于上海张江(官网历程);自「十五」起承担 863「高端扫描投影光刻机」与 02 专项(先进封装光刻机、浸没预研、90nm 样机等)任务;2009-12 SSB500/10A 先进封装光刻机交付;2018-03 90nm 光刻机项目通过正式验收(官网);2022-12-15 与长江存储等 36 家实体同批列入美实体清单(BIS/联邦公报 87 FR 77505,2022-12-16 生效,推定拒绝);2016 人民网访谈:先进封装光刻机占国内市场 80% 以上(公司口径);2026-11 进博会展出 SSC800(KrF,110nm 及以上)/SSB800(I-line,280nm 及以上)模型,自报关键零部件国产化率超 90%、累计流片超千万片、有效运行率超 92%(TrendForce/ijiwei/EETOP 转述,均公司自报口径);上海电气集团为第一大股东(34.9099%,TrendForce 转述)。前道浸没式/EUV 无任何官方量产披露——本站仅采「工商登记+政府专项+主流媒体报道」交集,产业链设备环节已明示此边界。
  - **RISC-V 复核(上轮遗留)**:「2025 年成员逾 4500」成立——RISC-V International 官方(2025-05)「more than 4,500 members in 70 countries」、CSIS(2025-04)记 4,600、Wikipedia 同口径;站内原文不变,仅记录复核结论。
- 新增口径备注:EUV Blank 量产供应商数(SPIE「两家」vs AGC 官方「三家之一」);日本光刻胶份额(约 50%–80% 因机构而异);JASM 二厂工艺(原认定 6/12nm → 2026-10 变更认定 3nm);SMEE 进博会指标均公司自报。
- 未采信/搁置:美 trade.gov 日本页「信越+SUMCO 约 90% 硅片份额」「JSR+TOK 约 90% 光刻胶份额」与 Brookings/METI 等口径明显不一致且未说明统计范围,未采信;METI 2025-12 原始 PDF 抓取失败,未入来源库;EUV Blank「第三家」未具名,不展开;SMEE 不单独建档(按第 1 轮报告建议,仅在设备环节叙述)。
- 验证:node 数据一致性脚本(236 来源/138 事件/63 术语;来源死链/重复 ID/公司引用/srcShort 覆盖全过)+ `node --check` 全部改动 JS + 本地 8102 端口七页 HTTP 200 + jsdom 内联脚本逐页执行(timeline 138 卡片、sources 6 组 236 条、industry 材料面板与 SMEE 文案、glossary 新词条、控制台错误 0)。无可用无头浏览器(与前几轮相同环境),截图未更新、移动端未复验。

### 第四轮(2024–2026 前沿补充 + 计数修正,2026-12-29)

- 规模:137 事件 / 38 企业 / 14 专题 / 218 来源 / 61 术语;新增数据文件 events-5.js、companies-5.js、sources-5.js(六个内容页同步加 script 引用;glossary 页不依赖)。
- 新增事实核查(第四批,约 12 次检索/抓取,全部交叉核实):
  - **BIS 12·2 管制(2024-12-02)**:24 类设备+3 类软件入管;首次管制 HBM(ECCN 3A090.c,带宽密度 >2 GB/s/mm²,在产堆叠均超阈值);140 家新增实体清单+14 家修改(含北方华创);FDPR 扩展。来源:bis.gov 新闻稿、联邦公报(89 FR 96830 等)、路透、CRS R48642。
  - **JEDEC HBM4 标准 JESD270-4(2025-04-16)**:2048-bit、8 Gb/s/pin、2 TB/s/stack、32 通道、4–16 层/24–32 Gb/64GB、DRFM、兼容 HBM3 控制器;Barry Wagner(NVIDIA)任 HBM 子委员会主席。来源:JEDEC 新闻稿。
  - **Intel 18A**:RibbonFET(GAA)+PowerVia(背面供电)首次同时带入高量产;Panther Lake 2025-10-09 公告(生产中、Fab 52 年内爬坡、首 SKU 2025 年底前出货、2026-01 广泛上市);较 Intel 3 每瓦性能+15%/密度+30%(公司口径)。来源:Intel 新闻稿/平台说明、路透、Tom's Hardware。
  - **TSMC A16**:2024-04-24 北美技术研讨会公布(SPR 背面供电,较 N2P 速度+8~10%/功耗-15~20%/密度+8~10%);VLSI 2026 论文记 Q4'26 量产;2026-06 股东会计 N2P/A16 均为 2026H2;TrendForce(2026-04)转述有「延至 2027」说——并列不裁定。
  - **三星 2nm GAA/Exynos 2600**:2025-12-19 公布细节、自称「业界首款 2nm GAA 量产」;2026-02-25 Galaxy S26 发布、部分市场搭载。来源:韩联社、三星新闻室/产品页。
  - **HBM4 量产(2026)**:三星 02-12「业界首套商用 HBM4」(11.7 Gb/s、3.3 TB/s、1c+4nm 基座);美光 03-16 宣布 CY26Q1 高量产(36GB 12 层,面向 NVIDIA Vera Rubin);SK hynix Q2 量产出货、Q3 财报预计 Q4 超 HBM3E。三社「量产」定义不一,并列。
  - **SK hynix HBM4E(2026-12-27)**:完成开发并启动(早期)量产:8 层 32GB、32Gb 1c、12nm 基座、Advanced MR-MUF、>16 Gbps/pin、功耗效率+20%(公司口径);12 层 48GB 样品 2026-06-18 起送出。
  - **华为/海思**:1987 任正非等创立(Wiki);海思 1991 ASIC 组织→2004 独立法人(韩媒/券商研报/Wiki);昇腾 910/310 2018-10-10 HC 公布(CNBC)、910 2019-08-23 发布(新华社:FP16 256 TFLOPS/310W 公司口径);Mate 60 Pro 2023-08-29 未发先售、09-03 全面开售、原计划 09-12 发布会(路透/财新/界面);TechInsights:Kirin 9000S=SMIC N+2、107mm²、首个被确认的无 EUV 商业先进 SoC;910C:2024 底送样、2025Q1 推出、双 910B 组合、SMIC N+2、良率约 20%(消息人士);美商务次长 2025-06 证词:2025 昇腾产能≤20 万颗;2025-09-18 首次公布路线图:950(2026×2 变体)/960(2027)/970(2028);TSMC 自 2020-09 中停止供华为(TSMC 声明,经路透)。
- **事实错误修正**:旧版 Mate 60 事件记「2023-09-06 发布」——多家媒体(路透/财新/界面/Yicai)证实为 08-29「未发先售」、09-03 全面开售,且华为未开发布会(原计划 09-12);已改为 08-29 口径并加备注,中芯国际档案同步修正,wiki-smic 来源描述去掉具体日期。
- **计数一致性修正**:index/companies/technology/glossary 四页 meta 与正文遗留旧计数(21 家/11 专题/36 家/约 50 条)统一为实际值;README 同步;页脚「查阅日期(2026-12-24)」改为「见各来源标注」,最后更新日期推进为 2026-12-29。
- **既有内容增强**:Intel/台积电/三星/SK hynix/美光/中芯/北方华创档案追加 2024–2026 转折与来源;FinFET/GAA 专题补背面供电与 2025–26 GAA 高量产波;HBM 专题补 JESD270-4→HBM4 量产→HBM4E 演进;AI 专题补 2026 HBM4 平台化里程碑;产业链「设备」环节与演进叙事补 12·2 管制与北方华创;术语表新增 High-NA EUV、掩模版(Reticle)、背面供电(BSPDN)3 条。
- 未采信/搁置:SMEE 国产光刻机进展(无官方披露、媒体口径混乱,暂不入档);NVIDIA「Vera Rubin」细节仅采用美光新闻稿点名口径;彭博「华为 2026 年 910C 产量 60 万」等二手数字未采用(改用路透/官方证词口径)。
- 验证:node 数据一致性脚本(来源死链/轨道/类型/年份/ID 重复/公司引用/短标签覆盖全过)+ `node --check` 全部 JS + 本地 8101 端口逐页 HTTP 200 与资源引用检查 + jsdom 逐页执行验证(七页渲染、筛选/搜索交互、新事件与企业卡片、来源锚点,控制台错误 0;本轮环境无可用无头浏览器,Playwright 因缺系统库未运行)。

## 一、已核实的关键事实(节选)

| 事实 | 采信 | 主要来源 |
|---|---|---|
| 点接触晶体管演示 1947-12-23;公开宣布 1948-06-30;1956 诺奖 | CHM/Wikipedia/ETHW | chm-transistor, wiki-history-transistor, ethw-transistor |
| Kilby 首块 IC 演示 1958-09-12(振荡器 ~1.3MHz),专利 1959-02-06 申请 | Kilby 论文(RESONANCE/IEEE TED)、DPMA | kilby-paper, dpma-kilby |
| Noyce 平面 IC:构想 1959-01-23(SHMJ),专利 1959-07-30 申请、1961-04-25 授权;仙童首块平面单片 IC 1960-05 | CHM/SHMJ/ETHW | chm-ic, shmj-planar, ethw-planar |
| 平面工艺专利(Hoerni)1959-05-01 申请 US3025589;首只扩散型晶体管 1959-08 发布 | CHM/Kilby 论文 | chm-planar, kilby-paper |
| MOSFET:Atalla & Kahng,Bell Labs,1959 发明/1960 初演示;概念源头 Lilienfeld 1925 | Wikipedia MOSFET | wiki-mosfet |
| CMOS:Sah & Wanlass,Fairchild,1963-02 论文公布 | Wikipedia 晶体管史 | wiki-history-transistor |
| Dennard 单管 DRAM 单元:1966 构想、IBM 1967 申请、1968-06-04 授权 | Nature Electronics ×2、SHMJ | nature-dram, nature-memorylane, shmj-dram |
| Intel 1103:1970-10 推出,首款商业成功 DRAM;1971 底全球最畅销 | Intel 时间线、Nature、CHM、SHMJ | intel-timeline-1103 等 |
| Intel 4004:1971-11-15 Electronic News 广告发布;2,300 晶体管、10µm、740kHz | EDN、Intel 资料包、CHM、Smithsonian | edn-4004, intel-4004-facts, chm-4004, smithsonian-4004 |
| 摩尔定律:Moore, 1965-04-19, Electronics《Cramming more components…》 | Wikipedia(引 Intel 存档) | wiki-moore |
| Dennard 缩放:1974 IEEE JSSC 论文 | Wikipedia | wiki-dennard |
| Intel 创立 1968-07-18(Noyce/Moore/Arthur Rock) | Wikipedia | wiki-intel |
| AMD 创立 1969-05-01(Jerry Sanders 团队);Lisa Su 现任董事长兼 CEO;Xilinx 2020-10 宣布、2022 完成 | Wikipedia | wiki-amd |
| 仙童:1957-10-01 作为 Fairchild Camera and Instrument 部门成立;八叛徒出自肖克利实验室(1955,Beckman 资助) | Wikipedia | wiki-fairchild |
| TI:前身 GSI 1930;1951 更名;1954 首只商用硅晶体管;1967 手持计算器 | Wikipedia | wiki-ti |
| IBM System/360:1964-04-07;1960–70s 占美国计算机 ~80% | Wikipedia | wiki-ibm |
| 台积电:1987-02-21 成立;全球最大纯代工;「首家专用代工」为官方自述 | 台积电 2011 年报 PDF、官网 | tsmc-ar2011, tsmc-foundry-about |
| 联电:1980 创立(曹兴诚),代工早期实践 | Wikipedia | wiki-umc |
| TSMC N7+:2019 Q2 量产,首个 EUV 量产工艺 | 台积电官网/2019 年报 | tsmc-tech-7nm, tsmc-ar2019 |
| TSMC N2:2025 Q4 量产(首代 nanosheet) | 台积电官网 | tsmc-tech-2nm |
| CoWoS:2012 首次推出;2012 年集成 4×28nm 芯片服务 FPGA | 台积电官网 | tsmc-cowos |
| InFO:2016 量产;Apple A10(iPhone 7)首用 | 台积电 2016 年报、AppleInsider、3D Incites | tsmc-ar2016 等 |
| 三星:1938-03-01 创立(大邱);三星电子 1969-01-13;1974 进入半导体;1983 64K DRAM;1992 全球首款 64Mb + DRAM 第一;2013 V-NAND 商用;2016 HBM2 | 三星半导体官方历史、Wikipedia | samsung-semi-history, wiki-samsung |
| 三星 3nm GAA:2022-06-30 宣布初期生产(功耗-45%/性能+23%/面积-16%,公司口径) | Samsung Newsroom | samsung-gaa |
| SK hynix:1983-02-24 现代电子;1999 并购 LG Semicon;2001 更名;2012 并入 SK;2019-06 128 层 NAND;2020-10 首款 DDR5 + 宣布收购 Intel NAND;2024-09 12 层 HBM3E;2024-11 321 层 NAND;2025-03 HBM4 样品;2025-09 HBM4 量产体制 + High-NA EUV 导入 | SK hynix 官方历史(韩文)/新闻室 | skhynix-history, skhynix-news-101 |
| 美光:1978-10-05 创立(四人,博伊西);1979 最小 64K;1984 首厂破土/256K;1987 1Mb | 美光官网时间线、Idaho 议会材料、Wikipedia | micron-timeline, micron-idaho, wiki-micron |
| ASML:1984 创立(Philips+ASMI)、同年 PAS 2000;1986 PAS 2500;2001 TWINSCAN;2003 首台浸没式 AT:1150i;2006 XT:1700i(量产型浸没式)+ EUV ADT(imec/SUNY);2010 NXE:3100 原型;2013 收购 Cymer;2016 NXE:3400 批量订单;2023 首台 High-NA EXE;2025 XT:260 | ASML 官网历史/故事/产品页 | asml-history 等 |
| NVIDIA:1993-04-05 创立;CUDA 2007-02-16 发布(G80 2006-11-08);A100 2020-05-14;H100 2022-03-22(GTC);2023 底 A800/H800 受限;2024-06 市值破 3 万亿 | Wikipedia×4、Quartz、ChronLines | wiki-cuda 等 |
| Arm:1990-11-12 创立(Widelogic→Advanced RISC Machines,12-03);Acorn/Apple/VLSI 合资;SoftBank 2016-07-18 达成 £234 亿/320 亿美元、09-05 完成;NVIDIA 2020-09-13 拟 400 亿、2022-02 告吹;2023 Nasdaq IPO(545 亿美元) | Arm 官方历史、Wikipedia | arm-newsroom, wiki-arm |
| 东京电子:1963-11-11 Tokyo Electron Laboratories(1963–1978);前身 Sakura Yoko 1951;产品含涂胶显影/刻蚀/热处理/清洗/探针台;2013 AMAT 拟 90 亿美元收购未实现 | Wikipedia、NYT DealBook | wiki-tel, amt-tel-2013 |
| KLA:KLA Instruments 1975(Levy/Anderson);Tencor 1976(Urbanek/Schwabacher);1997 合并 | Wikipedia | wiki-kla |
| Lam Research:1980 David Lam 创立;首台全自动等离子刻蚀 | Lam 官网、CHM 口述史 | lam-history, chm-lam |
| 应用材料:1967-11-10 McNeilly 创立;1972 上市 | Wikipedia、tf-COM/CHM(经搜索) | wiki-amat |
| 格芯:2009-03-02 AMD 制造分拆;Mubadala 82%;2021-10 IPO | Wikipedia | wiki-gf |
| 中芯国际:2000-04-03 成立(张汝京);2019-11-14 14nm FinFET 量产;实体清单 2020-12-18;N+2 2021 起出货 7nm 级(DUV+SAQP,TechInsights 评估);Kirin 9000S/Mate 60 2023-09-06 | Wikipedia、美国商务部 | wiki-smic, smic-entity |
| Synopsys:1986-12-18 Optimal Solutions 创立(RTP);逻辑综合商用化 | Synopsys 官方博客 | synopsys-40 |
| Cadence:ECAD(Dracula 1983)1987 上市、1988 与 SDA 合并 | EEjournal | eejournal-eda |
| 闪存:舛冈富士雄 1980 秘密项目;NOR 1984 发表;NAND 1987 IEDM 论文《New ultra high density EPROM and flash EEPROM with NAND structure cell》;东芝 1980 年代末商业化 | IEEE Spectrum、Wikipedia、东芝 flash25、geschichte-der-informatik | ieee-spectrum-toshiba 等 |
| HBM:JESD235 2013-10 发布(工作始于 2010);首款产品 AMD R9 Fury X 2015-06-24 | Wikipedia HBM、Cadence 博客、AMD IR | wiki-hbm, amd-furyx |
| TPU:2015 年起部署于 Google 数据中心;ISCA 2017 论文 | arXiv/ACM ISCA | tpu-isca |
| 日美份额:1978–87 日本 28%→50%(美 55%→44%);DRAM 美 70%→20%(至 1986),日 <30%→75%;1986 协定 | Wikipedia(1986 协定条目) | wiki-usjapan |
| CHIPS 法案:2022-08-09 签署;527 亿美元(FY2022–27) | CRS、Stanford HAI | chips-act-crs, chips-act-hai |
| 大基金三期:2024-05 注册,3440 亿元人民币(≈475 亿美元,注册资本口径) | 路透(经 Yahoo) | bigfund3 |
| SIA:2025 年 7917 亿美元(+25.6%);2024 年 6305 亿;2025Q4 2366 亿(+37.1%);2026 预测≈1 万亿 | SIA 新闻稿 2026-02-06 | sia-2025, sia-2024 |
| UCIe 1.0:2022-03-02 发布 | Wikipedia UCIe | ucie-wiki |
| FinFET:胡正明(UC Berkeley)1999 提出/命名;Intel Tri-Gate 2011 率先高量产 | Wikipedia FinFET、IEEE Spectrum、SHMJ | wiki-finfet 等 |
| Intel 22nm Tri-Gate:2011 公布并展示;Ivy Bridge 为首个高量产 3D 晶体管芯片 | Intel 22nm 资料包、eCommercetimes | intel-22nm, ecommercetimes-trigate |
| 8086:1978,29,000 晶体管,3µm,5MHz;386:1985,275,000;Pentium:1993-03-22,3.1M,0.8µm | Intel 年表/处理器史、Wikipedia 80386 | intel-chips-timeline, wiki-386 |
| AMD Ryzen:2017-03 初上市;EPYC 2017-06;Zen 2 将 chiplet 带入桌面 | Wikipedia Zen | wiki-zen |
| 80386 上市月份:Wikipedia 信息框记 1985-10;正文记「1985 年引入」 | — | wiki-386 |

## 二、口径差异与处理

1. **4004 芯片面积**:CHM/Smithsonian 记 ~12mm²,EE Times 记 ~14mm² → 正文不取单一面积,事件备注并列。
2. **1103 单价**:CHM「1 美分/位」 vs Nature「21 美元/片≈2 美分/位」 → 备注「1–2 美分/位,量级一致」。
3. **SIA/WSTS 年度总额**:2024 初值 6276 亿、修订 6305 亿;2025 年 SIA 7917 亿 vs 个别追踪方 7956/8428 亿(数据源差异) → 采用 SIA 修订值并注明。
4. **「首家代工」**:TSMC 官方自述「全球首家专用 IC 代工」;联电 1980 更早 → 两处均注明口径。
5. **三星 3nm「全球首个」**:公告口径为「初期生产(initial production)」;TSMC N3(FinFET)随后量产 → 并列呈现,不裁定。
6. **晶体管日期**:12-16(制作)vs 12-23(演示) → 采 12-23,备注。
7. **NOR/NAND 发表年份**:Wikipedia 记 NOR 1984、NAND 1987;另有资料称两者均 1987 IEDM → 采 Wikipedia/东芝口径,备注。
8. **NVIDIA 市值破 3 万亿日期**:ChronLines 记 2024-06-05,qz 语境记 6 月中旬 → 采「2024 年 6 月」并备注。
9. **Intel 80386**:「1985 年引入」(正文)与「1985-10 上市」(信息框) → 用 1985 年,不取月份。
10. **SMIC 28nm**:官方未公开披露量产日期;行业回顾多记 2015 前后;Wikipedia 节点收入表显示 2018 Q3 已有 28nm 收入 → 企业档案采用「2010 年代中期(业界回顾多记 2015 年前后),官方未披露」的谨慎表述。
11. **SMIC N+2/7nm**:无官方发布会;Wikipedia 引多方报道 + TechInsights 评估 → 标注「媒体/Wikipedia 口径」。
12. **NVIDIA「GPU」术语、Apple M1 Ultra UltraFusion、High-K 金属栅、铜互连、格芯 2018 转向、三星逆周期投资等**:属业界通说/背景知识,正文以「通说口径/行业报道」标注,未列为独立核实条目。
13. **NVIDIA 市值 5 万亿**(阿拉伯商业网报道,日期不明)→ 未采信,网站不使用。
14. **Toshiba 存储业务分拆(铠侠)**:未核实具体年份 → 企业档案仅写「被分拆重组(现铠侠体系)」,不写年份。

## 三、素材

- 未使用第三方图片/商标素材(Check commons 检索结果许可与质量不达标,且历史照片多含版权方限制);全部图形为原创 SVG(硅片、晶粒网格、产业链图)。
- 来源页含 JEDEC 标准原文需注册的说明与交叉核对路径。

## 四、验证记录(Playwright + Lighthouse)

环境:`python3 -m http.server 8017`(127.0.0.1);Playwright MCP(Chromium)。截图存于 `research/shots/`。

### 第三轮(先进封装扩充,2026-12-24 当日)

- 规模:130 事件 / 37 企业 / 14 专题 / 185 来源 / 58 术语;七页控制台 error 均为 0;事件/专题/企业/产业链的来源引用死链检查为空。
- 新增事实核查(第三批,约 20 次检索/抓取,封装谱系):flip-chip/C4(IBM 1960–61  conceived、1964 随 System/360 SLT 商用、1962 Totta 实践、RTI 记 1965——四说并列);CSP 1993(Fujitsu 笠井顺一/Hitachi Cable 村上玄;三菱演示);WLCSP ~2000 HVM(IEEE HIR);eWLB(Infineon 2009 量产、2007–08 授权 ASE/STATS/Nanium/JCET/ST、STATS 2010 首创 300mm);EMIB(2014-08 宣布/2017 HVM/Vega M HBM2 2018/Stratix 10);Foveros(2018-12-12 宣布、2.5D 2019 HVM、Lakefield 首款产品、Co-EMIB、50µm);Sony 堆叠 CIS(2012 Exmor RS)与 Cu-Cu 混合键合(2015 全球首个量产化;TechInsights 记 2016;Ziptronix DBI 2009 授权 Raytheon);3D V-Cache(2022-04-20,5800X3D,+64MB,TSMC 7nm);M1 Ultra(UltraFusion、1140 亿晶体管);HBM 堆叠工艺 MR-MUF(SK hynix,HBM2E 起)vs TC-NCF(Samsung/Micron;Samsung 12 层 HBM3E 2024-02 层间距 7µm);玻璃基板(Intel 2023-09 公布、2025-27 试点竞赛、Absolics 2026 小批量、Intel 2026-01 样品 45µm、Samsung Electro-Mechanics-住友合资目标 2027H2);市场规模(Yole 多 vintage:2024 425/460 亿、2025 530–550 亿、2030/31 794–1090+ 亿;2023 前五 ASE/Amkor/TSMC/Intel/JCET)。
- 新增口径备注:C4 年份四说;Sony 堆叠 CIS/Cu-Cu 的 2012/2013 与 2015/2016 口径差;MR-MUF 散热优势为公司口径、第三方对翘曲取舍另有表述;先进封装市场规模多 vintage/多定义并列;玻璃基板量产时点为预测口径;JCET 平台表述改为不含未核实产品名。
- 验证:timeline 轨道筛选 pkg=17 条;technology#tech-pkg 渲染谱系(9)+里程碑(13)+瓶颈(5)+前沿(4)+34 来源链接+10 企业链接;移动端 390px 无溢出;截图 tech-pkg-*.png。

### 第二轮(扩充后,2026-12-24 当日)

- 规模:115 事件 / 36 企业 / 14 专题 / 150 来源 / 48 术语 / 7 页面;七页控制台 error 均为 0。
- 新增交互验证:术语页分组+搜索("HBM"→4 条);导航含术语链接(七页一致);移动端 390px 无横向溢出(含术语页)。
- 扩充事实核查(第二批,约 40 次检索/抓取):Motorola(6800/68000/EEC-III/Freescale-NXP 谱系)、Qualcomm/Broadcom(含原 Broadcom 1991 与 Avago 谱系)、Kioxia(Bain 2018/东京 IPO 2024)、ASE/JCET、信越、尼康、Rapidus、YMTC/CXMT/北方华创、Xilinx/FPGA(1984/1985)、铜互连(IBM 1997/1998)、High-K(2007)、x86-64(Opteron 2003-04-22)、GPU 词源(GeForce 256 1999-08-31,含 3Dlabs 先例口径)、华为实体清单(2019-05-16)、10·7 管制(2022-10-07,含阈值)、缺芯(Fed/S&P/SIA/商务部 RFI 四源)、大基金一二三期(987.2 亿/2041.5 亿/3440 亿)、RISC-V(2010/2015)、AI 里程碑(AlexNet 2012-09-30/AlphaGo 2016-03/Transformer 2017/ChatGPT 2022-11-30/GPT-4 2023-03)、晶圆(300mm 主流/CZ)、TSMC 海外厂(亚利桑那 2020 批准/JASM)。
- 新增口径备注:GPU 一词先例(3Dlabs)与 NVIDIA 普及;缺芯减产数字为 Fed/S&P 估算;大基金一/二期为注册资本/募集规模口径;Qualcomm-Broadcom 竞购金额不取单一值。

### 第一轮

环境:`python3 -m http.server 8017`(127.0.0.1);Playwright MCP(Chromium)。截图存于 `research/shots/`。

- **控制台**:六个页面(首页/时间轴/企业/技术/产业链/来源)error 级消息均为 0。
- **时间轴**:77 条事件;时代筛选(1980 年代→11 条)、轨道(光刻)、类型、搜索("EUV")、重置均正确;计数文案同步。
- **企业**:21 张卡片;地区(美国→13)、模式(美国+Foundry→格芯)、搜索("EUV"→台积电/SK 海力士/ASML)正确。
- **技术**:11 专题、11 目录项、65 条里程碑;目录点击设 hash 与高亮。
- **产业链**:6 节点;点击/键盘 Enter 切换面板(制造、封装测试验证);3 模式卡、6 演进阶段、6 数据条。
- **来源**:96 条、6 组;事件/专题/企业中的来源链接锚点可达(抽验 `#sia-2025`、`#tech-litho`、`#co-tsmc`、`#ev-1971-cpu`)。
- **移动端 390×844**:汉堡导航开合与 `aria-expanded` 正常;修复两处横向溢出(时代条 nowrap、企业"创立"长串 nowrap)后六页 `scrollWidth == 390`。
- **Lighthouse**(headless Chrome,节流模拟):index 性能 91/无障碍 89/最佳实践 100/SEO 100;industry 91/92/100/100;timeline 性能 68/无障碍 91/100/100。timeline 的 CLS 0.53 与 LCP 3.0s 主要源于节流模拟下网络字体(fonts.googleapis.com)加载后的重排;非节流本地实测 PerformanceObserver 记录到的 layout-shift ≈ 0。
- **修复记录**:移动端溢出 ×2;产业链数据条 auto-fit 错行(改 3×2);中文后半月宽冒号统一为全角;各页渲染改为容器存在即同步渲染(消除脚本注入位移);industry-page.js 补丁错位语法错误(手动修复)。
