# 金融与股票：市场如何演进

一部写给普通读者的中文互动静态网站：货币、信用、银行、股票、基金如何连接储蓄与融资；交易所、央行与国际货币体系如何演进；以及八次改变市场的重大事件。含四个教学模拟与可筛选时间轴，所有关键日期与数字均对照一手/权威来源核对。

> **免责声明**：本站为教育性静态网站，内容基于公开来源整理，仅供学习参考，**不构成任何投资建议**。市场有风险，投资需谨慎。

## 快速开始

本站为纯静态网站（无构建步骤、无外部 CDN、无追踪），需通过 HTTP 服务访问（因使用 `fetch` 加载 `data/*.json`）。

```bash
cd finance-stock-history
python3 -m http.server 8017
# 浏览器打开 http://127.0.0.1:8017/
```

或使用 Node：

```bash
npx serve -l 8017 .
```

> 直接双击 `index.html`（`file://`）会导致时间轴与来源页的数据加载失败——请通过本地 HTTP 服务访问。

## 目录结构

```
finance-stock-history/
├── index.html              # 首页：演进长河、四卷导览、大事件预览、互动入口
├── README.md               # 本文件
├── pages/                  # 各卷专题页 + 来源页
│   ├── basics.html         # 卷一 · 金融基础（含复利计算器）
│   ├── market.html         # 卷二 · 股票市场（含撮合模拟器、价格vs总回报）
│   ├── evolution.html      # 卷三 · 金融演进
│   ├── china.html          # 附卷 · 中国资本市场
│   ├── events.html         # 卷四 · 大事件（可筛选时间轴 + 传导链 + 回撤对比）
│   ├── sources.html        # 来源与引用（数据驱动）
│   └── events/             # 8 个事件详情页
│       ├── south-sea-1720.html
│       ├── crash-1929.html
│       ├── breton-woods.html
│       ├── black-monday-1987.html
│       ├── asian-crisis-1997.html
│       ├── dotcom-2000.html
│       ├── gfc-2008.html
│       └── pandemic-2020.html
├── assets/
│   ├── css/style.css       # 设计系统（"账簿与长河"）
│   ├── js/
│   │   ├── main.js         # 导航、目录滚动高亮、入场动效
│   │   ├── charts.js       # 轻量 SVG 图表引擎（无依赖）
│   │   ├── timeline.js     # 可筛选时间轴（读 data/events.json）
│   │   └── sims.js         # 四个教学模拟
│   └── images/             # 公有领域/CC0 史料图像（署名见来源页）
├── data/
│   ├── events.json         # 大事件时间轴数据
│   └── sources.json        # 来源总表 + 图像署名
└── docs/
    ├── design.md           # 设计方案（受众/导航/内容/视觉）
    ├── research.md         # 查证记录（事实、来源 URL、查阅日期、口径）
    └── verification.md     # Playwright 验证记录
```

## 四条主线

1. **卷一 · 金融基础**（`pages/basics.html`）：货币、信用、银行、利率、债券、股票、基金；储蓄→融资全景；复利计算器；术语速查（16 条）。
2. **卷二 · 股票市场**（`pages/market.html`）：股权、IPO、一级/二级市场、交易所、订单与撮合、做市商与流动性、指数、指数编制与再平衡、分红、估值、波动与风险；不同市场监管规则对照；撮合模拟器、价格vs总回报。
3. **卷三 · 金融演进**（`pages/evolution.html`）：早期信贷与贸易、股份公司与交易所、中央银行与金本位、布雷顿森林、浮动汇率、电子交易、指数化与 ETF；**新时代编年（2020–2026）**：大通胀与利率周期、AI 行情与估值争论、加密货币监管、2024–2025 市场事件、中国资产。
4. **卷四 · 大事件**（`pages/events.html` + `pages/events/*.html`）：八次事件，每次含背景/时间线/传导机制/政策响应/后续影响/证据与不同解释/股市事件 vs 金融危机/来源；可筛选时间轴、危机传导链、回撤对比。
- **附卷 · 中国资本市场**（`pages/china.html`）：从"老八股"到 2023 年全面注册制，再到 2024 年"9·24 行情"与 2025 年沪指重返 4000 点。
- **来源与引用**（`pages/sources.html`）：全部来源、查阅日期、许可、图像署名、数据口径。

## 互动（均为教学模拟 · 假设数据）

| 模拟 | 位置 | 说明 |
|---|---|---|
| 订单撮合模拟器 | `pages/market.html#sim-orderbook` | 限价/市价单、盘口更新、成交均价与价格冲击 |
| 复利计算器 | `pages/basics.html#sim-compound` | 本金/利率/年数/频率 → 曲线 + 72 法则 |
| 价格 vs 总回报 | `pages/market.html#sim-totalreturn` | 切换"仅价格/含分红再投资" |
| 危机传导链 | `pages/events.html#sim-transmission` + 各事件页 | 选择事件 → 传导链 + 政策干预点 |

## 数据来源与更新

- **来源总表**：`data/sources.json`（机构、标题、链接、查阅日期、类型[一手/权威二手]、备注）。`pages/sources.html` 由此渲染。
- **时间轴数据**：`data/events.json`（8 个事件的元数据）。`pages/events.html` 由此渲染。
- **查证记录**：`docs/research.md` 记录每个关键日期/数字的事实、来源 URL、查阅日期与口径差异。
- **查阅日期**：首轮构建日为 **2026-12-24**；第 1 轮优化（新时代编年 2020–2026、做市商与指数编制章节、术语表扩充、来源补全）新增条目查阅于 **2026-12-29**。

### 如何更新数据
1. 编辑 `data/events.json` 或 `data/sources.json`（保持 JSON 合法）。
2. 若新增/修改史实，同步更新对应页面正文与脚注，并在 `docs/research.md` 记录查证。
3. 规则类数据（交易规则、熔断档位等）会随监管调整变化，更新时请注明查阅日期。
4. 通过本地服务预览，确认时间轴与来源页正常渲染。

## 图像与许可

- 原创文字与代码：**CC BY 4.0**。
- 史料图像：仅使用公有领域（PD）或 CC0 素材，下载到 `assets/images/` 并在 `pages/sources.html`"图像署名"与图注中署名作者/藏品机构。
- 引用的数据与史料版权归原权利人所有。

## 技术说明

- 纯静态 HTML/CSS/JS，无框架、无构建、无外部 CDN、无追踪脚本。
- 字体使用系统字体栈（宋体标题 + 黑体正文），离线可用。
- 图表为手写 SVG（`assets/js/charts.js`），无第三方图表库。
- 响应式（桌面/移动）、键盘可访问、`prefers-reduced-motion` 降级。
- 验证记录见 `docs/verification.md`。
