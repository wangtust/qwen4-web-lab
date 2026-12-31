# 美国史鉴 · 面向中文读者的美国历史互动静态网站

一个**纯静态**的美国历史互动网站：全站总览 → 历史分期 → 时期专题 → 关键事件 / 人物 / 史料。
无后端、无第三方运行时依赖；构建与校验脚本仅使用 Python 标准库。

## 内容范围与资料截止日

- **时间范围**：欧洲殖民前的原住民社会（约 1.5 万年前起）延伸至当代。
- **资料截止日**：**2026-12-31**。所有网页来源标注查阅日期；当代内容（2000 年后）另区分可核实事实与不同历史解释。
- **主题维度**：政治、经济、社会、外交、人口迁徙、公民权利六线并行；对存在史学争议的问题（重建评价、原子弹决策、当代政治事件等）并列不同视角。
- **分期**：11 个时期（原住民社会、殖民时代、独立与制宪、联邦确立与早期共和国、杰克逊时代扩张与奴隶制危机、南北战争、重建、工业化移民与进步时代、世界大战大萧条与新政、冷战与民权时代、冷战后至当代）。分期依据与重叠关系在每个时期页的“分期依据与重叠说明”中交代，并汇总于 `pages/about.html`；重点时期页附“本时期数据一览”关键数字表。
- **总统覆盖**：第 1 任至第 47 任逐条核对白宫官方“总统名人堂”名录（45 位总统、47 块牌匾）与 Miller Center 数据集；45 个详情页、47 块牌匾索引；不连续任期（克利夫兰 22/24、特朗普 45/47）、以继任方式入主白宫者（泰勒、菲尔莫尔、A·约翰逊、阿瑟、柯立芝、TR、杜鲁门、约翰逊、福特共 9 人，其中 4 人随后当选：TR、柯立芝、杜鲁门、约翰逊）与任内离职（病故或遇刺 9 位，其中遇刺 4 位；辞职 1 位——尼克松）单独处理；每位总统按实际任期逐行列出起止日期、当选届次、副总统与备注。

## 目录结构

```
us-history/
├── index.html                 # 首页：英雄区时代时间带、总统速览、可筛选时间轴、专题与分期入口、站内搜索
├── pages/
│   ├── presidents/            # 45 个总统详情页 + index.html（47 牌匾索引，含筛选）
│   ├── eras/                  # 11 个时期页（综述、分期依据、史学争议、时间轴、关联导航）
│   ├── topics/                # 9 个专题页 + index.html（综述、里程碑线索、关联事件；移民/经济专题含数据图表）
│   ├── documents/             # 原始史料选读（18 篇 + 索引）
│   ├── events.html            # 大事年表（206 条，时期/类型/关键词筛选）
│   ├── cases.html             # 宪法里程碑判例（20 案）
│   ├── elections.html         # 总统选举谱系（60 次，含普选/选举人背离标记）
│   ├── people.html            # 39 位关键人物
│   ├── glossary.html          # 术语表（45 条）
│   ├── maps.html              # 领土演变地图（3 幅 PD 图，年份+局限标注）
│   ├── sources.html           # 107 个来源总表（类型分层 + 查阅日期）+ 图像许可说明
│   └── about.html             # 方法说明：范围、分期、编号口径、数据模型、验证流程
├── data/                      # 数据层（JSON，唯一事实来源）
│   ├── presidents-01..21.json # 总统（45 条目覆盖 47 编号）
│   ├── eras.json topics.json events-a..d.json people.json sources.json
│   ├── documents.json cases.json elections.json glossary.json
│   └── search-index.json      # 站内搜索索引（构建生成，393 条）
├── assets/
│   ├── css/style.css          # 设计系统（“国家档案”概念：深蓝/羊皮纸/牛血红/黄铜，时代色标）
│   ├── js/main.js             # 导航抽屉、搜索浮层、筛选器、键盘访问（vanilla JS）
│   └── images/                # 75 张公有领域/CC0 素材（含 45 张总统肖像）
├── scripts/
│   ├── build.py               # 构建：data/ → 静态 HTML + 搜索索引
│   ├── tpl_common.py tpl_pages_a.py tpl_pages_b.py   # 页面模板
│   ├── check_data.py          # 数据校验：引用完整性、残留扫描、编号覆盖
│   ├── check_site.py          # 站点校验：内链/锚点/素材/空白页/牌匾覆盖
│   ├── verify_playwright.py   # 【历史脚本】早期 Playwright 抽查（已被下行取代，不再维护）
│   ├── browser-regression.cjs # 浏览器级回归（playwright-core + 缓存 chromium；双视口 54 项断言）
│   └── fetch_assets.py retry_assets.py fetch_fix3.py fetch_fix4.py fetch_final3.py
│                              # 素材抓取（MediaWiki API，仅 PD/CC0，含重试与许可过滤）
└── docs/
    ├── asset-manifest.json    # 素材清单：来源页、作者、许可、访问日期
    ├── verification.md        # 验证报告
    └── screenshots/           # 浏览器回归截图 01–26（桌面 1280×900 / 移动 390×844；旧轮残留 09b/09c 已清理）
```

## 运行方法

```bash
# 1) 构建（可重复生成；无第三方依赖）
python3 scripts/build.py

# 2) 本地预览
python3 -m http.server 8123 --bind 127.0.0.1
#    浏览器打开 http://127.0.0.1:8123/index.html

# 3) 校验
python3 scripts/check_data.py     # 数据层
python3 scripts/check_site.py     # 站点层（内链、锚点、素材、空白页、47 编号）
node scripts/browser-regression.cjs   # 浏览器级回归（自启服务、双视口断言；需 playwright-core 环境）
```

注：站内搜索通过 `fetch("data/search-index.json")` 读取索引，**必须经 HTTP 服务预览**（`file://` 直接打开时搜索不可用，其余功能不受影响）。

## 资料更新流程

1. 修改 `data/` 下对应 JSON（总统/时期/专题/事件/人物/来源）。新增来源须登记 `data/sources.json`，含 `url`、`publisher`、`type`（reference/primary/secondary/news/court）与 `accessed`（查阅日期）。
2. 重跑 `python3 scripts/build.py`。
3. 重跑 `check_data.py` 与 `check_site.py`；如有告警按提示修复。
4. 重跑 `scripts/browser-regression.cjs`（唯一回归入口；`verify_playwright.py` 为历史脚本，不再维护）。
5. 图像素材：新增图片须为 Public domain / CC0，经 `scripts/fetch_assets.py` 同款许可过滤流程下载，并在 `docs/asset-manifest.json` 登记来源页、作者、许可与访问日期；许可不明确者一律不下载、改为正文出处链接。
6. 当代事实更新时同步更新页内“查阅日期”与 `docs/verification.md` 的核对记录。

## 验证摘要（最近一次构建：2026-12-31 第 5 轮）

- 总统编号覆盖 **47/47**（牌匾索引 `data-no` 逐号核对）；总统详情页 **45** 个。
- HTML 页面 **95**；内部链接与锚点 **3313** 条全部解析通过；素材 **75** 个文件无空文件。
- 数据层：11 时期（含史学争议栏；**11 个时期全部**含“本时期数据一览”表）、9 专题（移民专题 1 幅、经济专题 **5** 幅数据图表）、206 事件、39 人物、**107** 来源、**18** 史料、20 判例、60 次选举、45 术语、3 幅地图；引用完整性通过；无草稿残留模式。
- 本轮（第 5 轮）新增：经济专题「银行暂停营业数：大萧条（1930–1933）」图（FDIC《存款保险简史》表5 PDF 直读 + 《FDIC 五十年史》表3-1 交叉核对；口径为 suspensions 暂停营业、含部分复业者，非最终倒闭机构数，图注已注明并与存款保险时代图互补成“债务—危机—银行”序列）；移民图 1850/1870 端点核实升级（census.gov 2026「America 250」专题全文核读 + 2013「How Do We Know?」可视化互核，并补登此前缺失的两条来源）；CUTOFF 统一至 **2026-12-31**（页脚/总统页注记/时期页/搜索索引/回归断言一次性迁移）。
- 浏览器回归：`scripts/browser-regression.cjs` 桌面 1280×900 + 移动 390×844 双视口 **54/54 项断言通过**、控制台 0 错误；截图 `docs/screenshots/` 01–26（09b/09c 已删除；登记见 `docs/verification.md` §11.2）；Lighthouse 本机无环境，登记「环境所限从缺」。
- 详见 `docs/verification.md`（第 5 轮见其 §11；第 4 轮见 §10）。

## 写作与版权纪律

正文为面向中文读者的原创撰写；不复制大段原文、不杜撰史料、发言、日期或下载结果。
关键事实逐页标注出处；原始史料与二手解释分别标示；引用官方名录与机构综述注明查阅日期。
历史地图如为现代示意图，图注标明对应年份与局限。本站不提交、不推送任何第三方服务。
