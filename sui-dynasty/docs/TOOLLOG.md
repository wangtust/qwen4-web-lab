# 工具使用记录 · TOOLLOG

按时间顺序记录本站制作过程中使用的工具与关键操作（含失败与改道）。

## 1. 设计与规范

- 读取 `~/.config/opencode/skills/frontend-design/SKILL.md` 与 `~/.config/opencode/AGENTS.md`；
- 对照同级站点 `../song-dynasty/`（梦华宋史）的页面深度与文件组织，确立本站差异化方向：
  宋站为「宣纸线装书」意象，本站另立「工程图纸 / 运河图版」意象，避免模板复制。

## 2. 史料核校（网络检索）

- `websearch` 两次查询无结果（搜索引擎不可用）→ **改道**：直接用 `webfetch` /
  Python `urllib` 调用中文维基百科 API（`action=query&prop=extracts`）抓取条目纯文本；
- 分批抓取并本地缓存：隋朝、隋唐大运河、隋炀帝、科举制度、赵州桥、隋灭陈之战、
  杨玄感、裴矩、隋与高句丽的战争、隋末民变、李渊、开皇律、定鼎门、含嘉仓城遗址、
  回洛仓城遗址、洛口仓之战、李密、宇文化及、江都兵变、隋炀帝墓、隋文帝、遣隋使、
  广通渠、隋唐洛阳城遗址；
- 命中 Wikipedia API 429 限流若干次 → 改 `scripts/fetch_meta*.py`（指数退避 + 1.1–3.5s 间隔）重试；
- `MarkItDown` 未使用：所抓条目均为维基纯文本（explaintext），无需文档转换。

## 3. 图片获取与优化（Wikimedia Commons）

- `scripts/search_commons.py` / `fetch_meta.py` / `fetch_meta2.py` / `fetch_meta3.py`：
  Commons API 检索候选 + `imageinfo` 取许可（LicenseShortName/Artist）与 1200–1280px 缩略图 URL；
- `scripts/download_assets.py` / `download_retry.py`：批量下载；
  首轮 9/18 成功后遭 429 → **改道**：`Special:FilePath` 端点仍限流 →
  最终按 MD5 哈希路径直连 `upload.wikimedia.org`（`/tmp/direct_dl.py`）补齐；
- ImageMagick 7 优化：`-auto-orient -strip -resize '1400x1400>' -quality 80`，
  形势图 PNG 转 JPG（1.3MB→167KB）；总计 17 幅、约 3.5MB；
- 许可清单落盘 `data/images.json` 与 `docs/CREDITS.md`。

## 4. 站点构建

- 原生 HTML/CSS/JS 手写（无框架、无构建步骤）；
- `Context7` 未调用：本站未引入任何第三方库/框架 API，纯平台特性
  （IntersectionObserver、SVG、CSS 变量），无需查库文档；
- 自研交互：运河地图点击/键盘操作、后世线位叠加、编年筛选、三省六部流程、
  两帝维度切换、户口图滚动动画、移动端抽屉。

## 5. 测试与审计

- `python3 -m http.server 8791` 本地服务（8765 被同级秦站占用，**改道**换端口）；
- Playwright MCP（`browser_navigate/resize/take_screenshot/evaluate/console_messages/network_requests`）：
  桌面 1440×900 与移动 390×844 双档截图、控制台错误扫描、横向溢出扫描、
  交互逐项验证（详见 `docs/TESTING.md`）；
- Lighthouse CLI（`/Users/shuai/.local/bin/lighthouse`，headless Chrome）：
  首审 首页 95/94/100/100 → 修复对比度、标题层级、标签不匹配、图片尺寸、
  页脚层级、img 高度提示 6 类问题 → 复审 首页与运河页 95/100/100/100（两轮迭代）。

## 6. 已知限制

- Wikipedia 条目与正史原文存在口径差（如征辽还军人数），本站保留多口径并标注；
- 运河/割据地图为写意示意，非实测比例（页面已注明）；
- `luoyang-tang.jpg`（隋唐洛阳城历史图）因源站限流未获取，以定鼎门遗址照片替代。

## 7. 第 3 轮：浏览器级回归与图版（2026-12-30）

- 引入 `scripts/browser-regression.cjs`（playwright-core + 缓存 chromium headless shell，
  自启 8791 服务、硬超时保险、用后即停）：双视口 11 页、78 断言、控制台 0 错误、
  无横向溢出；交互装置（运河图/户口图/两帝对比/年表筛选/流程节点/移动抽屉）全实测；
  截图 20 幅刷新存 `docs/screenshots/`（登记见 `docs/TESTING.md` 三、五节）；
- 新增两幅写意图版：politics「隋唐制度因革」传承图（#tangjiSvg，九行因革排比）、
  fall「称谓流变」图（#chengweiSvg，贼/群盗/义兵/民变四口径并列＋口径按语）；
  为移动端可读，新增 `.svg-scroll` 横滑容器类（文档级不产生溢出）；
- economy 户口图新增「估字口径说明」（#popnote）：613/618 估数溯源至维基「隋朝」条
  户口流动表（表内自标「估计」；表注《文献通考·户口考一》《旧唐书》；正文引范文澜
  《中国通史》三卷页 387），推算方法未详载故沿表标「估」；登记入 `docs/REFERENCES.md` 四；
- 纠错：politics「孙忈《唐韵》」→「孙愐」（核自维基「韵书」「切韵」条、《四库全书总目》卷四二，
  与 culture 页本字互证）；
- `docs/REFERENCES.md` 扩充「引文 → 原始出处回溯表」（四节五表）：第 2 轮通鉴/政要/两唐书
  引文与户口数据口径全部登记，核校状态如实标注（篇名未定位、世系存疑者不讳）。

## 8. 第 4 轮：长安论韵互校与图版交互（2026-12-31）

- **互校（本轮核心）**：「长安论韵」八人名单 ↔ 《切韵序》现存文字双向互校——序文全文核自
  维基文库《全隋文》卷二十七（注出宋本《广韵》），《四库全书总目》浙本卷四二、
  zh.wikipedia「切韵」条（oldid=94114712）、百度百科「切韵序」「切韵」条、鲁国尧
  《语学与史学的会通》（aisixiang）、《隋书》卷五八/卷三三（维基文库点校本）逐条对读；
  结果十一条留档 `docs/REFERENCES.md` 4.6：名单核毕无出入（唯序文本身仅标「仪同刘臻
  等八人」，全名单出后世著录）、「魏著作/魏渊/魏彦渊/魏澹（字彦深）」诸说聚讼未定、
  「涉/伤」等引文异文、193/195/206 韵数分指三种传本、论韵年份诸说复核等；
- **径正二处**（均在 figures 陆法言传）：①「601年……论韵，撰成《切韵》」混论韵、成书为
  一事——据序文「昔开皇初，有仪同刘臻等八人」与「于时岁次辛酉，大隋仁寿元年」改作
  「开皇初……论韵，仁寿元年（601）撰成」；②「中国最早的韵书」——序文自列吕静《韵集》
  等前代韵书、《四库总目》云「吕静等六家韵书各有乖互」，改作「后世韵书之祖」（culture
  页本语）；
- **culture**：「我辈数人，定则定矣」引语处补注「（序中称『魏著作』）」；
- **前会话遗留改动核查**：figures 页 16:24 一笔（#dateLegend 图签体例 ＋ 陆法言/展子虔/
  智永/李春/王薄五传「?—?」体例统一）核毕正确且完整——十九传 p-dates 全合「?」体例、
  无「生卒年不详」残留、回归脚本无旧字符串依赖；本轮补图签体例断言固化；
- **回归增强**（r3 建议 1）：传承图九行/称谓图四芯片以 `<g class="tj-row"/"cw-chip"
  tabindex="0">` 包裹，style.css 增 hover/focus 高亮（默认无动画，transition 仅在
  prefers-reduced-motion: no-preference 启用）；断言 78→88 全绿；
- **教训两则（如实登记）**：① 行包裹脚本首轮以「孙愐《唐韵》、宋《广韵》皆由此出」为末行
  锚点，该字符串在 politics 六节表格 tr 行同文，无界搜索命中表格行致索引错位、`</g>` 误入
  表格——计数校验未及位置校验未拦住，`git show HEAD:` 还原（只读 git）后改唯一锚点
  `<text x="315" y="542"` 重做，位置级校验（开标签下一行必为本行 rect）通过，diff 仅
  +18 行；② hover 断言首跑失败：rect 几何中心被上层 text 遮挡，Playwright 动作性检查
  不放行——改 `force: true`（真实 :hover 仍经 g 祖先触发，计算样式断言确认高亮生效）。
