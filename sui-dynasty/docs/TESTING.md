# 测试结果 · TESTING

测试环境：macOS · Chrome（Playwright MCP headless）· 本地服务 `python3 -m http.server 8791`
测试日期：2026-12-24

## 一、Lighthouse 审计（桌面 preset，headless Chrome）

| 页面 | 性能 | 可访问性 | 最佳实践 | SEO |
|---|---|---|---|---|
| 首页 index.html（首审） | 95 | 94 | 100 | 100 |
| 首页 index.html（迭代后） | 95 | **100** | **100** | 100 |
| 运河 canal.html（首审） | 96 | 99 | 96 | 100 |
| 运河 canal.html（迭代后） | 95 | **100** | **100** | 100 |

完整 JSON：`docs/lighthouse-index.json`、`docs/lighthouse-canal.json`。

**迭代修复清单（第一轮 → 第二轮）：**
1. `color-contrast`：页脚/弱文字对比不足 → `--muted` 加深至 `#4e5c63`、`--faint` 至 `#556066`、`--ochre` 至 `#8a6a28`；
2. `heading-order`：卡片/小传/步骤的 h4 跳级 → 统一 h2→h3 层级，页脚 h5→h4→h3 归位；
3. `label-content-name-mismatch`：brand 链接与导航按钮的 aria-label 与可见文本不符 → 移除冗余 aria-label；SVG 运河段去除与可见文本不一致的 aria-label（以内容命名）；
4. `unsized-images`：17 幅 `<img>` 注入实测 `width/height`（magick identify），并加全局 `img{height:auto}` 消除属性高度提示造成的比例失真（`image-aspect-ratio`）；
5. `favicon.ico` 404 → 内联 SVG 数据 URI 图标（朱砂「隋」印）。

## 二、Playwright 功能测试

**桌面 1440×900 / 移动 390×844：**

| 检查项 | 结果 |
|---|---|
| 11 页加载 | 全部 200，无控制台错误（favicon 修复后 0 错误） |
| 横向溢出 | 桌面/移动均 `scrollWidth == innerWidth`（1440/390），无文档级溢出 |
| 资源加载 | 17 幅图片全部 200；无 4xx/5xx（favicon 修复后） |
| 运河图点击 | 点击「永济渠」→ 面板标题更新为永济渠、渠段高亮（`.on`）✓ |
| 后世线叠加 | 点击「叠加：元明清京杭直线」→ 虚线层显示/隐藏 ✓ |
| 编年筛选 | 「工程营建」过滤：37 条 → 6 条 ✓；恢复「全部」✓ |
| 三省六部流程 | 点击「门下省」→ 详情框更新为门下省职能 ✓ |
| 两帝对比 | 点击「待民之力」→ 16 个维度块收敛为 2 块（文帝/炀帝各一）✓ |
| 户口图动画 | 滚动触发后 7 根柱高度就位（164/226/251/260/251/52/63）✓ |
| 移动抽屉导航 | 「目录」→ open=true、按钮文案变「关闭」→ 再点关闭 ✓ |
| 键盘可访问 | 运河段 `tabindex=0 role=button`，Enter/Space 触发 ✓ |

## 三、截图位置

`docs/screenshots/`（20 幅；第 3 轮起由 `scripts/browser-regression.cjs` 自动生成并刷新）：

- 桌面（1280×900，第 3 轮起视口由 1440 改为 1280）：`sui-d-home.png` `sui-d-timeline.png` `sui-d-unification.png`
  `sui-d-politics.png` `sui-d-economy.png` `sui-d-canal.png` `sui-d-military.png`
  `sui-d-culture.png` `sui-d-figures.png` `sui-d-fall.png` `sui-d-sources.png`
- 移动（390×844）：`sui-m-home.png` `sui-m-canal.png` `sui-m-timeline.png` `sui-m-figures.png`
  `sui-m-economy.png` `sui-m-politics.png` `sui-m-fall.png`（后三幅第 3 轮新增）
- 图版元素截图（第 3 轮新增）：`sui-d-tangji-lineage.png`（politics 隋唐制度因革传承图）、
  `sui-d-chengwei-flow.png`（fall 称谓流变图）

## 四、视觉复核记录

- 首屏标题断行过碎 → 改为三行排式「隋史·/三十八年，/制度千年」；
- 首屏写意图误绘「大兴—洛阳直连」（史无此渠）→ 改为大兴城西「广通渠」短段、
  涿郡移至洛阳东北（符合地理）；
- 移动端首屏复核：统计牌双列、抽屉按钮、地图方向均正常。

## 五、第 3 轮浏览器级回归（2026-12-30）

**脚本**：`scripts/browser-regression.cjs`（playwright-core + 缓存 chromium headless shell-1260；
自启 `python3 -m http.server 8791`，硬超时 300s 保险，用后即停无残留）。
运行：`export LD_LIBRARY_PATH=/tmp/opencode/shot/libs/usr/lib/x86_64-linux-gnu:$LD_LIBRARY_PATH && node scripts/browser-regression.cjs`。

**覆盖**：桌面 1280×900 + 移动 390×844 双视口遍历全部 11 页；**78 断言全过、控制台非字体错误 0、双视口无横向溢出**。

**交互实测（桌面+移动）**：

| 装置 | 断言要点 | 结果 |
|---|---|---|
| 运河地图 | 点击永济渠/江南河 → 面板标题与 `.on` 高亮更新；键盘 Enter 聚焦广通渠生效；京杭直线层叠加显示/隐藏往返 | ✓ |
| 户口图 | 7 柱滚动触发动画后就位（164/226/251/260/251/52/63）；613「户861万(估)」、618「926万口(估)」在位 | ✓ |
| 两帝对比 | 默认 16 维度块全显 → 点击维度收敛为 2（文帝/炀帝各一）；d4 双列内容互证 | ✓ |
| 年表筛选 | 六类筛选 37→6/3/16/9/3→37 往返；移动端「民变」3 条 | ✓ |
| 三省六部流程 | 门下省/六部节点点击 → 详情框更新 | ✓ |
| 移动抽屉 | 「目录」→ `.nav-scroll.open`、按钮变「关闭」 | ✓ |
| 第 3 轮新增 | #tangjiSvg 传承图（九项制度文案齐全）、#chengweiSvg 称谓图（四称谓在位）、#popnote 估数口径注记 | ✓ |

**第 2 轮纠错在位复核**：长孙平（timeline）、287 座仓窖（economy/sources）、宇文化及小传（figures）、#pingjia/#archaeology 锚点——全部通过。

**第 3 轮新增纠错**：politics 六节表格「孙忈《唐韵》」→「孙愐」（与 culture 页互证，核自维基「韵书」条与《四库全书总目》卷四二）。

## 六、第 4 轮浏览器级回归（2026-12-31）

**运行**：`PW_PORT=8110 node scripts/browser-regression.cjs`（按本轮任务书指定端口，脚本自启自停机制不变；8102/8084 未触碰）。
**结果**：**88 断言全过**（第 3 轮基线 78 ＋ 新增 10），控制台非字体错误 0，双视口 11 页无横向溢出；测毕端口释放、无残留进程（`ss`/`pgrep` 复核）。

**新增断言（10）**：

| 页 | 断言 | 结果 |
|---|---|---|
| politics | 传承图九行均可聚焦（.tj-row[tabindex=0] ×9） | ✓ |
| politics | 悬停传承图第 2 行 → 制度框描边转朱砂加粗（stroke=rgb(168,58,42)、width>2） | ✓ |
| politics | 聚焦传承图第 2 行 → 同样高亮（键盘可达） | ✓ |
| fall | 称谓图四芯片均可聚焦（.cw-chip[tabindex=0] ×4） | ✓ |
| fall | 悬停称谓图芯片 2 → 芯片描边加粗（1.5→3） | ✓ |
| fall | 聚焦称谓图芯片 2 → 同样加粗 | ✓ |
| culture | 《切韵》条含「魏著作」互校注（第 4 轮） | ✓ |
| figures | 图签体例说明 #dateLegend 在位且含「?—605」例（第 4 轮） | ✓ |
| figures | 陆法言传第 4 轮纠错在位（开皇初论韵 · 仁寿元年撰成） | ✓ |
| figures | figures 页已无「中国最早的韵书」误称（第 4 轮径正） | ✓ |

**交互设计**：高亮默认无动画，`transition` 仅在 `prefers-reduced-motion: no-preference` 下启用（style.css 第 4 轮注释块）；元素截图（sui-d-tangji-lineage.png / sui-d-chengwei-flow.png）前移开鼠标并 blur，截图态与第 3 轮一致。
**实现备注**：hover 断言用 `force: true`——rect 几何中心被上层 `<text>` 遮挡，Playwright 动作性检查不放行，但 `<text>` 为 `.tj-row`/`.cw-chip` 之子元素，真实指针悬停仍经 g 祖先触发 `:hover`（已以计算样式断言实测确认）。
**第 4 轮互校留档**：见 `docs/REFERENCES.md` 四之 4.6（「长安论韵」八人名单 ↔ 《切韵序》双向互校十一条）。
**截图**：无新增幅数（两幅图版元素截图为同态重渲，余 18 幅未动）。

## 七、第 5 轮浏览器级回归（2026-12-31）

**运行**：`PW_PORT=8110 node scripts/browser-regression.cjs`（本轮任务书指定端口；8102/8084 未触碰；脚本自启自停机制不变）。输出重定向至 `/tmp/reg5-sui.log` 再 tail（避 SIGPIPE 破坏 finally 清理）。
**结果**：**93 断言全过**（第 3 轮基线 78 ＋ 第 4 轮增 10 ＋ 第 5 轮新增 5），控制台非字体错误 0，双视口 11 页无横向溢出；测毕端口 8110 释放、无残留进程（`ss`/`ps` 复核，避 `pgrep -f` 自匹配）。

**新增断言（5，第 5 轮径正守卫）**：

| 页 | 断言 | 结果 |
|---|---|---|
| index | 皮日休《汴河怀古》其一「万艘龙舸绿丝间」径正在位（第 5 轮） | ✓ |
| index | index 已无「万艘龙舸绿丛间」误读（第 5 轮径正·负守卫） | ✓ |
| economy | 户口两数并存按语在位（9,073,926/8,907,546·第 5 轮） | ✓ |
| military | 《隋书·倭国传》「多利思比孤」点校本读法在位（第 5 轮） | ✓ |
| military | military 页已无「多利思北孤」旧刻误读（第 5 轮径正·负守卫） | ✓ |

**本轮性质**：维护性复检（内容趋饱和，径拒新增内容）——三处径正/调和（economy 户口两数并存按语、index「绿丝间」、military「比孤」）；详见 `docs/REFERENCES.md` 4.7。
**断言计数核**：脚本 86 个 `ok()` 调用点（另 1 处为函数定义）＋ 年表筛选循环 5 展 ＋ 移动溢出循环 4 展 ＝ 93 运行时断言，与上吻合。
**截图**：脚本例行同态重渲；`sui-d-home`/`sui-d-canal`/`sui-m-home` 三幅因字体渲染时序字节级差异、视觉态一致（r3/r4 同例）；本轮径正均在首屏之下，视口截图画面未变。

## 八、第 6 轮浏览器级回归（2027-01-01）

**运行**：`PW_PORT=8104 node scripts/browser-regression.cjs`（本轮任务书指定端口；8102/8084 未触碰；脚本自启自停机制不变）。输出重定向至 `/tmp/reg6-sui.log` 再 tail（避 SIGPIPE 破坏 finally 清理）。
**结果**：**104 断言全过**（第 5 轮基线 93 ＋ 第 6 轮新增 11），控制台非字体错误 0，双视口 11 页无横向溢出；测毕端口 8104 释放、无残留进程（`ss`/`ps` 复核，避 `pgrep -f` 自匹配）。

**新增断言（11，第 6 轮径正守卫）**：

| 页 | 断言 | 结果 |
|---|---|---|
| military | 征辽馈运「二百二十六万余」从《隋书》原书口径（第 6 轮） | ✓ |
| military | military 已无「另发民夫二百万运粮」旧口径（第 6 轮径正·负守卫） | ✓ |
| timeline | timeline 612 条征辽馈运「二百二十六万余」与 military 一致（第 6 轮·跨页一致） | ✓ |
| canal | 梁思成赵州桥评语署《赵县大石桥即安济桥》1934年（第 6 轮） | ✓ |
| canal | canal 已无「梁思成1933年调查语」旧署（第 6 轮径正·负守卫） | ✓ |
| sources | 五书合称「五代史」在位（第 6 轮） | ✓ |
| sources | sources 已无四书名重复错文（第 6 轮径正·负守卫） | ✓ |
| fall | 「偏信虞世基」归魏徵答问（第 6 轮径正） | ✓ |
| fall | fall 已无「又论炀帝之蔽，在」旧误署（第 6 轮径正·负守卫） | ✓ |
| fall | 「隋氏以富强而丧败」归魏徵上疏（第 6 轮径正） | ✓ |
| fall | fall 已无「唐太宗亦总结道」旧误署（第 6 轮径正·负守卫） | ✓ |

**本轮性质**：引文抽查续行（r5 建议 2）——五处径正（military 馈运口径、canal 梁思成署注、fall《贞观政要》两处误署、sources 重复＋合称）＋一项遗留解决（《贞观政要》篇名·刑法第三十一）＋「隋唐大运河」条 404 确证（条目实存，r5 之 404 系 raw 端点偶发错误）；详见 `docs/REFERENCES.md` 4.8。
**断言计数核**：脚本 `ok(` 共 98 处（含 1 处函数定义＝97 调用点），其中 2 处在循环内（年表筛选展 5、移动溢出展 4）→ 95 ＋ 5 ＋ 4 ＝ **104 运行时断言**，与上吻合。（第 5 轮基线 93 ＝ 84＋5＋4；r5 报告「88 调用点」与实态 86 〔含定义 87〕不合，径正见第 6 轮报告。）
**截图**：脚本例行同态重渲（字体渲染时序字节级差异、视觉态一致，r3/r4/r5 同例）；本轮径正均在正文/步骤卡/图注，未动版面与交互，无新增幅数。
