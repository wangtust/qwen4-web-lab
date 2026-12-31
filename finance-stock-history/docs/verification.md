# 验证记录

本文件沉淀各轮优化的验证方法、结果与复现方式，供后续轮次与巡检复验使用。

---

## 第 1 轮（2026-12-24 首轮 + 2026-12-29 优化轮）

验证日期：**2026-12-24** · 工具：Playwright（MCP，Chromium）· 服务：`python3 -m http.server 8017`

### 验证范围与方法

- **页面遍历**：15 个 HTML 页面（首页、6 个专题页、8 个事件详情页）逐一 `goto` + `networkidle`。
- **控制台/网络**：全程监听 `console.error`、`pageerror`、HTTP ≥400 响应。
- **内部链接**：Node 脚本解析全部 `href`/`src`，校验本地目标存在。
- **交互**：撮合下单、时间轴筛选、来源渲染、复利/总回报/传导链、移动端导航抽屉。
- **响应式**：桌面 1440×900 与移动 390×844 两档；检查页面级横向溢出与表格内部滚动。
- **视觉**：截图人工审阅（桌面首页全页、大事件页、市场页撮合模拟器；移动首页、移动导航抽屉）。

### 结果汇总

| 检查项 | 结果 |
|---|---|
| 控制台错误 | **0** |
| 页面 JS 错误（pageerror） | **0** |
| 失败/4xx 请求 | **0** |
| 内部链接 | 389 个本地链接全部有效（2 个"broken"为 JS 模板字符串误报，非真实链接） |
| 首页结构 | 演进长河 10 节点、四卷卡片、8 事件卡 ✓ |
| 卷一 复利模拟 | SVG 曲线渲染，输出"复利终值（按月）¥60,225.75 / 单利 ¥28,000" ✓ |
| 卷二 撮合模拟 | 盘口 12 行；下单后成交明细 0→1 ✓；总回报 SVG 渲染 ✓ |
| 卷三/附卷 时间轴 | 11 / 15 个里程碑 ✓ |
| 卷四 时间轴 | 数据驱动 8 卡；筛选"股灾"→ 5 卡（计数"共 5 件"）✓；回撤 SVG ✓；传导链 7 节点 ✓ |
| 来源页 | 渲染 163 条来源 + 3 条图像署名 ✓ |
| 事件页 | 传导链 7 节点；1929 页 2 张历史图像加载 ✓（lazy，滚动后 naturalWidth=1280） |
| 移动端导航 | 抽屉可开、点链接导航并自动关闭 ✓ |
| 横向溢出（390px） | 15/15 页面无页面级溢出 ✓；表格在 `.table-wrap` 内可横向滚动（cw=312, sw=560）✓ |

### 验证中发现并修复的问题

1. **`data/sources.json` JSON 损坏**：新增"新浪财经"条目的字符串值内含未转义 ASCII 引号（`"披荆斩棘"`、`"8·10"`），导致 JSON 解析失败、来源页无法渲染。→ 改为中文弯引号后校验通过（163 条来源、3 条图像、字段完整）。
2. **移动端横向溢出**：含宽表格（`min-width:560px`）的页面在 <1100px 时，`.content` 作为 grid 项 `min-width:auto` 被表格撑宽，产生页面级横向滚动。→ 修复：`.page-layout` 列改 `minmax(0,1fr)`、`.page-layout > * { min-width:0 }`、`.content { overflow-x:clip }`（`.table-wrap` 内部仍保留横向滚动）。复测 15/15 页面无溢出。

### 结论

站点在桌面与移动端均无控制台错误、无失败请求、无横向溢出；全部交互与数据驱动视图正常；历史图像正确加载并署名。验证通过。

> 复现方式：`python3 -m http.server 8017` 后访问 `http://127.0.0.1:8017/`；验证脚本为临时文件，已清理（本记录为留存）。

---

## 第 2 轮（2026-12-30）

验证日期：**2026-12-30** · 工具：python3（JSON/链接/脚注环检查脚本）+ node（`--check`）+ curl（HTTP 抽查）+ chrome headless（尝试，见下）· 服务：`python3 -m http.server 8104`（用后即停）

### 验证范围与方法

- **JSON 校验**：`json.load` 两个数据文件；附加检查 id 唯一、字段完整（id/cat/org/title/url/accessed/type/note）、类别与 type 取值合法。
- **JS 语法**：`node --check` 四个脚本（main/charts/timeline/sims）。
- **内部链接与锚点**：Python HTMLParser 解析 15 个页面的全部 `href`/`src`，逐一校验本地文件存在与 `#锚点` 存在（跨页锚点解析目标页 id 集合）。
- **脚注环检查**：每页比对 `id="fnN"` 集合与 `href="#fnN"` 引用集合，找孤儿脚注（有列无引）与悬空引注（有引无列）。8 个事件详情页采用"页末来源列表"设计（正文无逐条引注），按设计豁免；其余 5 页要求闭环。
- **脚注编号一致性**：检查各页 fnlist `<ol>` 的 `start` 属性与首个 `fnN` id 一致（保证列表显示序号与正文引注编号相同）。
- **HTTP 抽查**：8104 端口临时服务器，curl 全部 15 页 + 5 个资源 + 2 个 JSON。
- **移动端**：原计划 chrome headless 实测 390px 渲染；因运行环境缺系统库（libnspr4/libnss3/libasound，且无 sudo 安装权限）无法启动浏览器，改为**模式比对**：本轮新增/修改的表格与第 1 轮 Playwright 已验证的 factbox 表格标记结构完全一致（`.factbox > .table-wrap > table.data`，同一 CSS），第 1 轮实测该结构在 390px 下页面级无溢出、表格内部可横滚；本轮另为全部 4 张宽表格补充了可见的横滑提示文案（复用 `.small` 类与既有内联样式习惯，无新 CSS）。

### 结果汇总

| 检查项 | 结果 |
|---|---|
| JSON（sources.json 238 条 / events.json 8 事件） | 合法，id 唯一、字段完整、类别合法 ✓ |
| JS 语法（4 个文件） | `node --check` 全部通过 ✓ |
| 内部链接 | **648** 个本地链接（含锚点）全部有效 ✓（修复 1 处，见下） |
| 脚注环 | 5 个引注页全部闭环（修复 11 个孤儿脚注，见下）✓ |
| 脚注编号 | 5 页 `<ol start>` 与首个 fn id 一致（basics=1、market=6、evolution=19、china=37、events=62）✓ |
| HTTP 抽查（8104） | 22 个 URL（15 页 + 5 资源 + 2 JSON）全部 200 ✓ |
| 移动端横滚提示 | 4 张宽表格（卷一债券vs股票、卷二历史回撤、卷二规则对照、卷三三大央行）均已加提示文案 ✓（渲染实测待有浏览器环境后补做） |

### 验证中发现并修复的问题

1. **失效锚点**：首页"演进长河"1971 节点链接 `breton-woods.html#collapse`，目标页无此锚点 → 改为 `#timeline`（1971 尼克松冲击条目所在节）。
2. **孤儿脚注 ×11**：evolution.html 加密监管时间轴的 fn56–fn62（7 条）列而未引、events.html 回撤图注的 fn62–fn65（4 条）列而未引 → 已为对应正文/图注补挂引注，脚注环闭合。
3. **脚注列表编号错位**：各页 fnlist 为简单 `<ol>`（显示序号从 1 起），与正文全局引注编号（如 [33]）不一致 → 为 market/evolution/china/events 四页补 `start` 属性，显示序号与引注编号对齐。
4. **JSON 转义（本轮两次触发同一坑）**：向 sources.json 写入含 ASCII 双引号的 note 会破坏 JSON（第 1 轮"新浪财经"条目同款问题）→ 两次均在保存后立即用 `json.load` 捕获并改为「」弯引号。**规则：sources.json 的字符串值内一律不使用 ASCII 双引号，引用原文用「」或中文弯引号。**

### 复现方式（最小脚本思路）

```bash
cd finance-stock-history
# 1) JSON
python3 -c "import json; [json.load(open(f)) for f in ['data/sources.json','data/events.json']]; print('json ok')"
# 2) JS 语法
for j in assets/js/*.js; do node --check "$j"; done
# 3) HTTP 抽查（用后即停）
python3 -m http.server 8104 & sleep 1
for u in index.html pages/*.html pages/events/*.html; do curl -s -o /dev/null -w "%{http_code} $u\n" "http://127.0.0.1:8104/$u"; done
kill %1
# 4) 链接/锚点/脚注环：见第 1 轮报告所述的一次性脚本思路，本轮以 HTMLParser 重写（文件未留存）
```

> 说明：本轮验证脚本为临时脚本，未留存于仓库（与第 1 轮一致）；如需固化为 `tools/check.py` 可列入后续轮次。chrome headless 渲染实测（390px 截图、控制台错误监听）留待具备浏览器库的环境执行。

---

## 第 3 轮（2026-12-30）

验证日期：**2026-12-30** · 工具：playwright-core 1.66.1 + chromium headless shell 1260（`~/.cache/ms-playwright`）+ `tools/check.py`（本轮固化）· 服务：`python3 -m http.server 8104`（用后即停）

### 验证范围与方法

- **浏览器级回归（本轮核心，第 2 轮最大遗留）**：`scripts/browser-regression.cjs` 入库，自带 HTTP 服务（8104）与硬超时保险，结束时确保服务与浏览器退出。
  - 桌面 1280×900 与移动 390×844 双视口遍历全部 **15 页**：页面可达、控制台/页面错误 **0**（本站无外部资源，零容忍）、页面级横向溢出 0（scrollWidth ≤ clientWidth，容差 1px）。
  - 首页：演进长河 13 节点、窄屏 `.river` 可横滚（390px 下 sw=1152 > cw=358）、横滑提示可见、可滚至末节点（2026）；四卷/事件卡/模拟入口计数；页脚年份；`aria-current` 导航高亮（首页+子页）。
  - 来源页：JS 渲染 **244** 条（与 sources.json 一致，第 2 轮为 238）、7 分组、3 图像署名、一手/权威二手标签在位。
  - 大事件页：8 卡、类型/区域筛选计数与 events.json 一致（股灾 5、美国 2）、重置恢复；传导链实验室 8 事件、默认 7 环节、点击环节详情切换（等自动高亮周期 9.8s 结束后断言，避免覆写竞态）、切换 gfc-2008 链路 7 环节；回撤条形图 4 条。
  - 模拟：撮合盘口 12 行、市价买 500 股成交明细/统计/盘口吃薄（卖一 800→300）、重置恢复；复利默认终值 60,225.75 精确匹配、改年数重算；总回报图例双序列、切「仅价格」图例消失且序列 2→1（charts.js 单序列不渲染图例的设计）。
  - 脚注：5 个带 fnlist 页面引注全部可解析、`<ol start>` 与最小脚注号一致、脚注以 list-item/decimal 渲染。**说明**：本环境 headless shell 的 computed `counter-reset` 恒为 none、`::-webkit-marker` content 为 normal（start 机制不经 computed style 暴露），故"显示编号对齐"以 属性一致性 + list-item/decimal + 截图人工复核（evolution-fnlist-desktop.png 显示 46./47./… 与引注编号一致）兜底。
  - 移动端：导航抽屉开合；3 页宽表格 `.table-wrap` 溢出者 overflow-x 均为 auto/scroll、scrollLeft 实际可动、"左右滑动"提示可见；8 事件页传导链节点数与 sims.js 一致；3 张懒加载历史图像滚动后 naturalWidth>0。
- **校验脚本固化**：`tools/check.py`（仅标准库）——JSON 合法性、sources.json 结构（id 唯一/字段/类别/type/URL/日期）、**note 字段 ASCII 双引号防线**、events.json 结构、内链与锚点全检（含跨页与页内锚点）、脚注环闭环、`<ol start>` 与编号连续性、图像署名文件存在、node --check。本轮结果：21+ 项全过、0 失败。
- **截图存档**：`research/shots/`（14 张，<名称>-<desktop|mobile>.png）：index-desktop、index-mobile-nav、index-mobile-river、sources-desktop、sources-mobile、events-mobile、events-transmission-desktop、evolution-desktop、evolution-fnlist（脚注编号人工复核）、evolution-table-mobile（横滑提示）、basics-compound-desktop、market-orderbook-desktop、makers-desktop（第 3 轮新增做市商节）、crash-1929-mobile（懒加载图像）。

### 结果汇总

| 检查项 | 结果 |
|---|---|
| 浏览器回归断言 | **174 passed / 0 failed**（原记录「172」为陈旧数，第 4 轮径正：r3 报告②与第 4 轮实测基线均为 174） |
| 控制台/页面错误（双视口 15 页） | **0** |
| 页面级横向溢出（1280 与 390） | **0**（15/15 页 × 2 视口） |
| 来源页渲染计数 | 244 条 = sources.json ✓ |
| 脚注环/编号/ol start | 5 页全闭环、对齐 ✓ |
| tools/check.py | 0 失败（244 来源、652 内链含页内锚点全有效） |

### 验证中发现并修复的问题

1. **导航高亮全页面失效**（浏览器回归首跑即捕获）：main.js 的 `aria-current` 逻辑在全部页面均未生效（链接 pathname 未去 `.html`）。已修复并加断言。
2. **回归脚本自身两处 URL/断言错误**（桌面节漏 `pages/` 前缀；总回报图例断言与 charts.js 单序列设计不符）——脚本问题，非站点问题，已修正。

### 复现方式

```bash
cd finance-stock-history
export LD_LIBRARY_PATH=/tmp/opencode/shot/libs/usr/lib/x86_64-linux-gnu:$LD_LIBRARY_PATH
export NODE_PATH=/tmp/opencode/node_modules
python3 tools/check.py                      # 静态完整性（0 失败即过）
node scripts/browser-regression.cjs         # 浏览器级回归（第 3 轮基线 174 断言；第 4 轮起 240）
```

> 环境注记：playwright-core 位于 /tmp/opencode/node_modules（/tmp/opencode/shot/node_modules 仅有 playwright 无 core，脚本已做多路径回退）；浏览器为 chromium_headless_shell-1260。

---

## 第 4 轮（2026-12-31）

### 验证范围与方法

- **主线（引注改版）**：① 脚注全局重编号——13 个带 fnlist 页面按导航/时间顺序分配连续编号段，全站 fn1–fn161 跨页唯一（任务书 r3 建议 3 小切入点 + r1–r3 遗留「跨页重叠 41 个」终结）；② 8 事件详情页「关键事实」块补 sup 引注（33 处）并将其余脚注归位正文（8 页共 82 处 sup），脚注环闭环由 5 页扩展至 13 页。
- **任务 4（内容补缺）**：dotcom-2000 页安然/世通/萨班斯-奥克斯利引注闭环——新增 1 条来源（SEC 历史学会时间线，全文抓取核实，覆盖安然 2001-11 重述、世通欺诈、SOX 2002-07-30 签署与 404 条款），sources.json 244→245。
- **工具固化**：tools/check.py 升级——跨页重叠由告警升级为失败、闭环检查扩至 13 页、新增事件页关键事实块引注检查；browser-regression.cjs 扩展——fnCheck 新增「脚注环闭环（无孤儿脚注）」「引注显示编号与 fn 编号一致」两断言，新增事件详情页桌面节（关键事实块引注 ×8 + fnCheck ×8）；端口按任务书改 8103（可经 FIN_REG_PORT 自避让）。
- **环境**：LD_LIBRARY_PATH=/tmp/opencode/shot/libs/usr/lib/x86_64-linux-gnu、NODE_PATH=/tmp/opencode/node_modules、chromium_headless_shell-1260；回归输出重定向 /tmp/reg4-fin.log 后 tail（避免 SIGPIPE 破坏 finally 清理）；测毕端口 8103 释放、ps 核验 0 残留进程。Lighthouse 本机无环境，从缺登记。

### 结果汇总

| 检查项 | 结果 |
|---|---|
| 浏览器回归断言 | **240 passed / 0 failed**（基线 174 + 净增 66：原有 5 页 fnCheck 增闭环/显示编号 +10、事件详情页 fnCheck 8×6=48、关键事实块引注 8） |
| 控制台/页面错误（双视口 15 页） | **0** |
| 脚注全局唯一 | fn1–fn161 无跨页重号（check.py 失败级校验） |
| 脚注环闭环 | 13/13 页（8 事件页不再豁免，无孤儿脚注） |
| 事件页关键事实块引注 | 8/8 页含 sup 引注（共 33 处；8 页 sup 总计 82 处） |
| 来源页渲染 | 245 条 = sources.json ✓ |
| tools/check.py | **38 通过 / 0 失败 / 0 告警**（730 处内链全有效） |
| 截图 | 新增 crash-1929-facts-desktop.png（人工复核：[120]/[123]/[122]/[124] 于关键事实块渲染正确） |

### 验证中发现并修复的问题

1. **重编号首版遗漏正文 sup 显示编号**（91 处仍为旧号）：自查捕获并修正；教训固化为回归「显示编号一致」断言（该断言首跑又暴露其自身 slice(4) off-by-one，修正为 slice(3) 后 13 页全绿——断言代码同样需要校验）。
2. **任务 4 脚本显示编号重建漏写闭合引号**（gfc/pandemic 共 24 处 href 破形）：check.py 内链/锚点与闭环检查首跑即捕获，精确修复后全绿。校验层对脚本错误有效拦截的实例。
3. **径正**：r3 节「172 断言」陈旧数 → 174（见上节径正注）。

### 复现方式

```bash
cd finance-stock-history
export LD_LIBRARY_PATH=/tmp/opencode/shot/libs/usr/lib/x86_64-linux-gnu:$LD_LIBRARY_PATH
export NODE_PATH=/tmp/opencode/node_modules
python3 tools/check.py                      # 静态完整性（38 通过 / 0 失败 / 0 告警）
node scripts/browser-regression.cjs > /tmp/reg4-fin.log 2>&1; tail /tmp/reg4-fin.log   # 240 断言
```

> 环境注记同第 3 轮；端口 8103（任务书指定，8102/8084 为他人常驻服务严禁占用；如被占可 FIN_REG_PORT 自避让）。

## 第 5 轮（2027-01-01）

### 验证范围与方法

- **主线（r4 遗留两枚小弹药）**：① Brady 口径裁定——Brady 报告第一章原文逐字核对（耶鲁 PDF 对本机 bot 403 → archive.org 公版 OCR 副本 reportofpresiden01unit），裁定 fn133 note「-769 点/-31%」与时间线「9%–10%」窗口不同、不矛盾（10-13 收盘→10-19 收盘 vs 10-13→10-16）；fn133 note 改写载明原文口径，时间线正文按任务书未动；② 多德-弗兰克来源闭环——congress.gov 403 → GPO GovInfo PLAW-111publ203 公版文本（pypdf 抽取核实首页/目录），gfc 页政策响应·监管行新增 sup fn157；FDIC《Crisis and Response》交叉参照（在库 fn151）。
- **主表缺口径正**：Brady 报告此前漏录 data/sources.json 主表（同页其余 5 条均在库）——本轮补录 brady-report-1988；主表 245→247 条（另 +govinfo-plaw-dodd-frank）。
- **编号纪律**：gfc 段新增 fn157（fn151–157）、pandemic 段顺延 fn157–161 → fn158–162（两阶段脚本：先全量校验目标串唯一命中与预期计数、无外部引用，再写盘 + 写后不变量复核；共 28 处替换）；全站脚注 fn1–fn162。
- **工具固化**：check.py 陈旧「fn1–fn160」两步径正至 fn1–fn162；browser-regression.cjs 端口按任务书 8103→8104（FIN_REG_PORT 可自避让）、头注/FN_PAGES 注释陈旧数径正、新增 4 断言（gfc 多德-弗兰克行引注 fn157、black-monday fn133 note 口径、全站脚注共 162 条无跨页重复、全站 fn1–fn162 连续无空洞）与 gfc-doddfrank-desktop.png 截图。
- **环境**：同第 4 轮（LD_LIBRARY_PATH=/tmp/opencode/shot/libs、NODE_PATH=/tmp/opencode/node_modules、chromium_headless_shell-1260）；回归输出重定向 /tmp/reg5-fin.log 后 tail（避免 SIGPIPE 破坏 finally 清理）；测毕端口 8104 释放、ps 核验 0 残留。Lighthouse 本机缺 CLI，从缺登记。

### 结果汇总

| 检查项 | 结果 |
|---|---|
| 浏览器回归断言 | **244 passed / 0 failed**（基线 240 + 净增 4：r5 专项 ×2、全站脚注不变量 ×2） |
| 控制台/页面错误（双视口 15 页） | **0** |
| 脚注全局唯一 | fn1–fn162 无跨页重号（check.py 失败级校验 + r5 浏览器端不变量双保险） |
| 脚注环闭环 | 13/13 页（gfc 段 7 条；pandemic 段顺延 fn158–162 后 ol start=158 对齐） |
| gfc 页多德-弗兰克引注 | 政策响应·监管行 sup fn157 在位（截图 gfc-doddfrank-desktop.png 人工复核） |
| black-monday fn133 | note 载明 Brady 原文口径（10-13→10-19 收盘、769 点/31%、$1 万亿/4 日、508 点/22.6%）；时间线正文未动 |
| 来源页渲染 | 247 条 = sources.json ✓ |
| tools/check.py | **38 通过 / 0 失败 / 0 告警** |
| 截图 | 新增 gfc-doddfrank-desktop.png；回归重拍 15 张更新（含 sources-desktop.png 247 条计数） |

### 验证中发现并修复的问题

1. **主表缺口（历史遗漏）**：Brady 报告（black-monday fn133 所引）此前未录入 sources.json 主表——本轮任务 1 查证时发现并补录（brady-report-1988）。
2. **check.py 与回归脚本头注陈旧数「fn1–fn160」**：r4 遗漏（r4 实际最大号 fn161）——本轮随顺延两步径正至 fn1–fn162。
3. **径拒 r4 假设**：「单周 vs 自 8 月峰值」之「自 8 月峰值」分支不成立——Brady 原文窗口为 10-13 收盘→10-19 收盘（含崩盘日）；「自 8 月峰值」在第一章未出现（research.md 9.1/9.4）。

### 复现方式

```bash
cd finance-stock-history
export LD_LIBRARY_PATH=/tmp/opencode/shot/libs/usr/lib/x86_64-linux-gnu:$LD_LIBRARY_PATH
export NODE_PATH=/tmp/opencode/node_modules
python3 tools/check.py                      # 静态完整性（38 通过 / 0 失败 / 0 告警）
node scripts/browser-regression.cjs > /tmp/reg5-fin.log 2>&1; tail /tmp/reg5-fin.log   # 244 断言
```

> 环境注记同第 4 轮；端口 8104（任务书指定，8102/8084 为他人常驻服务严禁占用；如被占可 FIN_REG_PORT 自避让）。
