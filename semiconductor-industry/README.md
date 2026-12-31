# 半导体产业史 · 互动网站

一个独立完成的中文互动网站,用时间轴串起晶体管、集成电路、CMOS、微处理器、DRAM/NAND、光刻、FinFET/GAA、Chiplet、先进封装、HBM 与 AI 加速器,解释原理、瓶颈与关键里程碑,并区分**发明 / 商用 / 量产**三种节点;收录 39 家企业与机构档案、14 个技术专题、产业链交互图解与完整来源考证。

## 运行

纯静态站点,无构建步骤。任意 HTTP 服务器均可,例如:

```bash
cd semiconductor-industry
python3 -m http.server 8017
# 打开 http://127.0.0.1:8017
```

(直接用浏览器打开 `index.html` 亦可,页面无需服务端能力。)

## 页面结构

| 页面 | 文件 | 内容 |
|---|---|---|
| 首页 | `index.html` | 首屏(原创硅片 SVG)、统计、四个入口、里程碑口径说明、精选里程碑 |
| 时间轴 | `timeline.html` | 1947–2026 共 141 个事件;按时代/技术轨道/类型(发明·商用·量产·事件)筛选 + 关键词搜索;每条附来源链接与口径备注 |
| 企业档案 | `companies.html` | 39 家企业与机构;按地区与商业模式筛选;转折时刻、代表产品、影响、来源 |
| 技术专题 | `technology.html` | 14 个专题:原理 → 瓶颈 → 里程碑 → 相关企业 → 来源(先进封装专题另含「技术谱系」与「前沿观察」);侧边目录(移动端横滑) |
| 产业链 | `industry.html` | 材料→设备→设计→制造→封测→应用 可点击 SVG 图解;IDM/Fabless/Foundry 对比;全球产业演进六阶段;关键数据条 |
| 术语表 | `glossary.html` | 63 条行业术语,六组组织,支持搜索与分组筛选 |
| 来源 | `sources.html` | 242 条来源(官方档案/学术博物馆/标准/政策/百科/媒体)+ 口径与素材许可说明 |

## 项目结构

```
semiconductor-industry/
├── index.html / timeline.html / companies.html / technology.html / industry.html / sources.html
├── assets/
│   ├── css/style.css            # 设计系统(色彩/字体/组件/响应式/减弱动效)
│   └── js/
│       ├── main.js              # 导航、来源短标签、工具函数
│       ├── home.js  timeline.js  companies.js  tech.js  industry-page.js  glossary.js  sources-page.js
│       └── data/                # 内容数据(与表现分离)
│           ├── meta.js          # 技术轨道、里程碑类型、时代分期、站点元信息
│           ├── sources-1.js … sources-6.js       # 来源库 242 条(含查阅日期与口径备注)
│           ├── events-1.js … events-5.js         # 时间轴事件 141 条
│           ├── companies-1.js … companies-6.js   # 企业档案 39 家
│           ├── techs-1.js … techs-5.js       # 14 个技术专题(先进封装含谱系/前沿扩展块)
│           ├── glossary.js      # 术语表 63 条
│           └── industry.js      # 产业链环节、商业模式、演进叙事、关键数据
├── research/
│   ├── extract.py               # 研究期事实核查脚本(抓取页面并按模式摘录句子)
│   ├── notes.md                 # 研究记录:已核实事实、口径差异、未采信项
│   └── shots/                   # 截图存档(<名称>-<desktop|mobile>.png)
├── scripts/
│   └── browser-regression.cjs   # 浏览器级回归(双视口遍历/交互/溢出/控制台,供后续轮次复跑)
└── README.md
```

## 内容与考证方法

- **来源优先级**:企业官方档案/新闻室/年报 > IEEE Spectrum/RESONANCE/IEDM、Nature、CHM、ETHW、日本半导体博物馆、DPMA 等 > SIA/JEDEC/UCIe > 政府文件(CRS、商务部) > Wikipedia/媒体交叉核对。冲突时以官方/学术为准,差异在事件「口径备注」与来源页集中说明。
- **查阅日期**:来源逐条标注(首批统一 2026-12-24;2026-12-29、2026-12-30 与 2026-12-31 增补批次按实际查阅日标注)。
- **三段式口径**:发明(演示/原型/专利)、商用(首次销售/发布/进入客户量产)、量产(高 Volume 爬坡),定义见首页与来源页。
- **已知口径差异**(详见 `research/notes.md`):4004 芯片面积(12 vs 14mm²)、1103 单价(1 vs 2 美分/位)、SIA/WSTS 年度总额修订、TSMC「首家代工」vs 联电、三星 3nm「初期生产」vs TSMC N3 量产、FinFET 命名归属、HBM4「业界首套」三社口径(三星 2026-02 公告/SK hynix Q2 出货/美光 Q1)、HBM4E「样品/量产」起点三社口径(三星 2026-05 样品公告/SK hynix 2026-12 早期量产/美光记 2027 日历年量产计划,并列不裁定)、「首个 2nm」归属(三星 Exynos 2600 公告 vs TSMC N2 2025Q4 量产)、TSMC A16 量产时点(TSMC 2026H2 vs 个别报道 2027)、Mate 60 系列日期(媒体 08-29 未发先售 vs 部分百科 9 月发布说)、EUV 掩模 Blank 量产供应商数(SPIE 论文「两家」vs AGC 官方「三家之一」;2026-12-31 复核:多来源检索均未能具名第三家,站内维持「第三家未具名」表述)、日本光刻胶份额(Brookings 约 50% vs TrendForce 约 80%)、JASM 熊本二厂工艺(原认定 6/12nm,2026-10 变更认定 3nm)、SMEE 进博会指标(国产化率 90%+/流片千万片/运行率 92%/国内份额 80%+ 均为公司自报口径,非第三方实测;前道浸没式/EUV 无官方量产披露)。
- **素材许可**:未使用第三方图片/商标素材;全部图形为原创 SVG。文字 CC BY 4.0,代码 MIT。

## 验证

- **浏览器级回归**:`scripts/browser-regression.cjs`(playwright-core + 本机缓存 chromium headless shell;桌面 1280×900 与移动 390×844 双视口遍历七页;断言控制台 0 错误、无横向溢出、筛选/搜索/节点交互(含产业链节点键盘 Enter/Space、移动端应用面板点击)、计数与锚点、页脚日期;121 断言 = r4 的 117 + r5 新增 4)。运行:`export LD_LIBRARY_PATH=/tmp/opencode/shot/libs/usr/lib/x86_64-linux-gnu:$LD_LIBRARY_PATH NODE_PATH=/tmp/opencode/node_modules && node scripts/browser-regression.cjs`(端口默认 8103,可 `SEMI_TEST_PORT=8110` 覆盖;`SEMI_FULLPAGE=1` 启用 fullPage 截图模式,第 5 轮新增,默认关;playwright-core 在 `/tmp/opencode/node_modules`——`shot/node_modules` 仅有 puppeteer,无 playwright-core)。截图按 `<名称>-<desktop|mobile>.png` 惯例存 `research/shots/`;折叠线下的内容段按 `technology-hbm`/`companies-huawei` 模式补专属截图。**纪律**:增删事件/来源/企业/术语时须同步更新脚本计数断言(141 事件/242 来源/39 企业/63 术语),并为新增内容加在位断言。
- Lighthouse(headless Chrome):index 性能 91/无障碍 89/最佳实践 100/SEO 100;industry 91/92/100/100;timeline 性能 68(节流模拟下网络字体重排所致,非节流实测 CLS≈0)/无障碍 91。(第 1 轮记录)
- 无障碍:筛选按钮 `aria-pressed`、产业链节点可键盘操作、`prefers-reduced-motion` 下停用动画、焦点可见样式。
- 详细验证记录与修复清单见 `research/notes.md` 第四节。
