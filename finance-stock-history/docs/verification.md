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
