# 测试结果（Playwright + Lighthouse）

测试日期：2026-12-23 → 2026-12-24。环境：macOS、Chrome（Playwright MCP 驱动）、Lighthouse 13.9.1。
本地服务器：`python3 -m http.server 8799 --bind 127.0.0.1`（项目根目录）。

> 端口备注：最初使用 8791，后发现该端口被另一并行会话的服务占用（响应目录为其他项目，
> 导致首轮测试数据无效）。已kill 本项目旧进程、改用 8799 并重跑全部测试。下文所有数据均为 8799 端口的有效结果。

## 一、布局与溢出（Playwright）

### 桌面 1440×900
12 个页面（index + 11 卷）逐页检测 `documentElement.scrollWidth vs clientWidth`：
**全部无横向溢出**（sw==cw==1440）。每页 H1 正确渲染。

### 移动 390×844
同法逐页检测：**12/12 无横向溢出**（sw==cw==390）。

### 控制台
桌面与移动两轮全页遍历后 `browser_console_messages(level=error/warning)`：
**0 错误、0 警告**。

## 二、交互检查（Playwright evaluate/click）

| 交互 | 方法 | 结果 |
|---|---|---|
| 时代盘滑块 | 设 value=0 / 549 并派发 input | 读数「前770」/「前221」；era 标签、局势、事件卡联动正确 |
| 时代盘跳转筹码 | 点击第 6 枚筹码（前356） | 读数「前356」，滑块位置 75.4% 与读数一致（值域映射修复后） |
| 编年筛选 | 点击「变法」 | 显示 3 条（前386 吴起、前356 商鞅、前350 商鞅二次） |
| 七雄地图选项卡 | 点击「前300 · 中期」 | 面板切换，SVG 图层正确（越亡、中山存） |
| 移动端抽屉导航 | 点击 .nav-toggle | 抽屉展开（见截图 17） |
| 目录 scrollspy / 浮现 | 滚动 | 高亮与浮现正常（reduced-motion 下禁用） |

## 三、截图清单（docs/screenshots/）

| 文件 | 内容 |
|---|---|
| 01-home-desktop-top.png | 首页首屏·桌面（竖排标题、时代盘入口） |
| 02-home-mobile-top.png | 首页首屏·移动 |
| 11-home-desktop-full.png | 首页整页·桌面 |
| 12-states-map-mid.png | 七雄页·前300 中期示意地图（选项卡交互后） |
| 13-timeline-filter.png | 编年页·筛选「变法」后 |
| 14-changping-desktop.png | 长平页·桌面 |
| 15-states-mobile.png | 七雄页·移动 |
| 16-timeline-mobile.png | 编年页·移动 |
| 17-index-mobile-nav.png | 首页·移动抽屉导航展开 |
| 18-ritual-coins.png | 礼与财页·货币图组 |
| 19-home-mobile-dial.png | 首页·移动时代盘（筹码、读数、局势卡） |

## 四、Lighthouse（performance / accessibility / best-practices / seo）

### 第一轮（迭代前）
| 页面 | perf | a11y | bp | seo |
|---|---|---|---|---|
| index·mobile | 100 | 92 | 96 | 100 |
| index·desktop | 99 | 92 | 96 | 100 |
| states·mobile | 100 | 87 | 96 | 100 |

主要失败项：
- `label-content-name-mismatch`：时代盘刻度钮 aria-label 与可见文本不一致；
- `target-size`：滑块与刻度钮触控尺寸/间距不足；
- `aria-allowed-attr` / `aria-required-children`：选项卡缺 role=tab/tabpanel；
- `link-in-text-block`：行内链接仅靠颜色区分；
- `errors-in-console`：favicon 404。

### 修复（迭代一轮）
1. 刻度钮改为装饰性 tick（aria-hidden）＋新增 8 枚「跳转筹码」按钮（≥38px 触控、可见文本即 accessible name）；
2. 滑块高度 44px；
3. states 页选项卡补 `role="tab"` / `role="tabpanel"`；
4. 行内链接加下划线（不依赖颜色）；
5. 全站补内联 SVG favicon，消除 404；
6. 红底白字元素（印章、章节号、选中选项卡、skip 链接）改用深朱砂 `#A83A22` 以满足对比度；
7. **顺带修复功能 bug**：时代盘滑块值域与读数映射不一致（滑块位置与年份读数脱节），已修并重测。

### 第二轮（迭代后）
| 页面 | perf | a11y | bp | seo |
|---|---|---|---|---|
| index·mobile | 100 | **100** | **100** | 100 |
| index·desktop | 100 | **100** | **100** | 100 |
| states·mobile | 99 | **100** | **100** | 100 |

剩余未满分项为数值型性能洞察（states 页 FCP/TBT：三幅内联 SVG 的解析成本；index 页
network-dependency-tree 洞察），不影响类别得分；如后续优化，可将后两个地图面板改为惰性渲染。

## 五、结论

- 布局：桌面/移动双端 12 页零溢出、零控制台错误。
- 交互：时代盘、编年筛选、地图选项卡、抽屉导航均验证通过。
- 审计：一轮迭代后 accessibility 87–92 → 100，best-practices 96 → 100，性能 99–100，SEO 100。

## 六、第 2 轮变更说明（第 3 轮补记，2026-12-30）

第 1、2 轮 TESTS 记录之间，第 2 轮（2026-12-30）做过如下结构变更，当时未及更新本文件，现补记：

- 新增卷十一《名臣列传》（`pages/ministers.html`）：管仲、晏婴、子产、乐毅、廉颇蔺相如、春申君六传＋总表＋存疑小注；原卷十一《史料》顺延为卷十二。
- 13 页导航统一插入「名臣」入口；index「十门」改「十一门」并新增卡片；unification/sources 翻页与卷号相应调整。
- hegemons 页新增「己 霸权战争比较」——城濮／邲／桂陵／马陵四役对照表（兵力两口径）；纪年表顺延为「庚」。
- timeline 页新增前684 长勺之战条目；前353 桂陵、前341 马陵加年代存疑（unc）标记。
- schools 页稷下学宫一节重写（秩禄制度细节、田午创始说、荀卿三为祭酒、2022 遗址考古）；新增「名家脚注（逻辑史）」。
- 新增郢爰图 `ying-yuan.jpg`（Commons，CC BY-SA 4.0）嵌入 ritual-economy「刀布圜金」节。
- 以上变更均经静态验证（HTML 闭合、零坏链、lint 干净），但未做浏览器级回归——该缺口已于第 3 轮补齐，见下节。

## 七、第 3 轮浏览器级回归（2026-12-30，playwright-core）

环境：`LD_LIBRARY_PATH=/tmp/opencode/shot/libs/...`＋`NODE_PATH=/tmp/opencode/node_modules`（playwright-core），
浏览器为 `~/.cache/ms-playwright/chromium_headless_shell-1260`；自带 HTTP 服务（端口 8131，用后即停）。
两视口均启用 `reducedMotion: reduce`（与全站 prefers-reduced-motion 约定一致，截图不受浮现动画干扰）。
脚本入库：`scripts/browser-regression.cjs`，复跑命令：

```bash
export LD_LIBRARY_PATH=/tmp/opencode/shot/libs/usr/lib/x86_64-linux-gnu:$LD_LIBRARY_PATH
export NODE_PATH=/tmp/opencode/node_modules
node scripts/browser-regression.cjs
```

结果（首跑即全绿）：**160 断言通过、0 失败、站点 JS/控制台错误 0**（外部字体资源加载失败单列归类，本轮为 0 条）。

| 类别 | 覆盖 |
|---|---|
| 遍历 | 13 页 × 桌面 1280×900／移动 390×844：逐页 200、无横向溢出（容差 1px）、h1 在位、导航 aria-current 指向本页 |
| 链接 | 全站 36 个内链/图片/脚本/样式目标逐一 HEAD 校验 200（零坏链） |
| 首页 | 时代盘 17 刻度、8 跳转筹码；筹码「前651」联动读数/局势/大事卡；滑块拉至前221 读数与 aria-valuetext 同步；十一门 11 卡、三条线索 3 卡；实物图懒加载 |
| 编年 | 58 条目（期望计数由页面静态 HTML 独立解析，双保险）；10 筛选钮逐一比对（全部58/春秋25/战国32/末季秦1/战25/变法5/外交7/思想2/经济1/其他18）；unc 标记 10 处均有 title；前353/前341 存疑在位；前543 子产为政新条目在位 |
| 五霸 | #wars 锚点与目录入口；四役表 4 行；两口径关键数字（五万二千五百／近万人／乘广三十乘／沈尹将中军／游阙四十乘／带甲八万／覆十万之军／容斋随笔） |
| 名臣 | aria-current、目录 5、小传 6、总表 6、存疑小注 6（含子产卒年考）、子产执政一手依据（子皮授子产政／前554 为卿）、翻页（统一↔史料）、回链 hegemons#wars |
| 礼与财 | figure 6 处；刀布圜金 4 图＋编钟＋尊盘；6 图懒加载滚动后全部解码（郢爰 naturalWidth 1200、尊盘 1600） |
| 七雄/变法 | 7 卡片、地图 3 断面切换（hidden/aria-selected 状态机）、灭国年表 13 行、回链名臣列传在位；变法 8 节 |
| 移动端 | 抽屉开合（nav.open＋aria-expanded）、13 导航项；名臣总表与四役表 .tbl-wrap 窄屏可横滚且 scrollLeft 实际可动；编年筛选可用 |

### 第 3 轮截图清单（docs/screenshots/，编号 20 起）

| 文件 | 内容 |
|---|---|
| 20-index-dial-desktop.png | 首页·桌面时代盘（筹码跳转「前651」联动后） |
| 21-timeline-unc-desktop.png | 编年页·桌面，前353 桂陵条目（unc 存疑标记处） |
| 22-hegemons-wars-desktop.png | 五霸页·桌面，霸权战争四役对照表 |
| 23-ministers-desktop.png | 名臣列传·桌面全页顶 |
| 24-ritual-yingyuan-desktop.png | 礼与财页·桌面，郢爰图（第 3 轮压缩后） |
| 25-index-mobile-nav.png | 首页·移动抽屉导航展开 |
| 26-ministers-mobile.png | 名臣列传·移动，总表横滚处 |
| 27-hegemons-wars-mobile.png | 五霸页·移动，四役表横滚处 |
| 28-zun-pan-desktop.png | 礼与财页·桌面，曾侯乙尊盘图（第 3 轮新增） |

> 第 1 轮截图 01–19 仍有效；本轮新增 20–28 如上。脚本截图路径与编号为约定，后续轮次新增请顺延编号并登记本表。
> （第 4 轮截图 29—33 已顺延登记于第八节清单。）

## 八、第 4 轮浏览器级回归（2026-12-31，playwright-core）

环境同第七节（`LD_LIBRARY_PATH`＋`NODE_PATH`、chromium headless shell 1260、两视口 `reducedMotion: reduce`）。
**测试端口改为 8104**（任务书指定；8082／8084 被他用勿占，8131 为第 3 轮旧默认）。复跑命令同第七节（端口已内置于脚本）。

结果（两跑皆全绿：首跑 182、片段去重修正后复跑 182）：**182 断言通过、0 失败、站点 JS/控制台错误 0、外部字体加载失败 0 条**
（第 3 轮 160 → 本轮新增 22 断言）。

| 类别 | 第 4 轮新增／变更覆盖 |
|---|---|
| 首页 | 四条线索卡 4 张（新增「人物之线」卡，回链 `ministers.html#why`）；原「三条线索卡 3 张」断言改为 4 张＋回链断言 |
| 编年 | 工具行在位（关键词框＋年代跳转框＋按钮＋提示）；关键词「商鞅／孔子／长平／变法」4 词 ×（可见条数＋计数文案）与静态 HTML 解析比对（4／3／3／4）；复合过滤「变法∧商鞅」→4 条；无匹配 →0 条且空态提示可见；年代跳转前300 → 前296（自动清除筛选回到全部 58 条）、Enter 前653 → 前651、`.tl-hit` 高亮 2 秒自动移除 |
| 七雄 | 地图 3 断面各附「边界变化要点」文字层（标题在位＋每断面 ≥3 条，共 12 条）；当前断面（mid）要点层可见 |
| 长平 | 示意地图 `changping-map.jpg`（第 4 轮 png→jpg）在位且滚动后加载完成（naturalWidth>0） |
| 链接 | 内链/图片/脚本/样式 HEAD 200——**目标 31 个（去重后）**：内链收集新增「去页内锚点」步骤，`ministers.html#why` 之类不再与 `ministers.html` 重复计数（第 3 轮的 36／首跑的 37 均含锚点重复） |
| 移动 | 既有断言不变；新增工具行在 390px 宽无横向溢出（13 页遍历断言覆盖编年页） |

### 第 4 轮截图清单（docs/screenshots/，编号自 29 顺延）

| 文件 | 内容 |
|---|---|
| 29-index-threads-desktop.png | 首页·桌面，四条线索·交叉索引（含新增「人物之线」卡） |
| 30-timeline-kw-desktop.png | 编年页·桌面，工具行＋复合过滤「变法∧商鞅」（显示 4 条） |
| 31-timeline-jump-desktop.png | 编年页·桌面，年代跳转前300 落点（前296 赵灭中山，.tl-hit 高亮） |
| 32-states-mapnotes-desktop.png | 七雄页·桌面，前300 断面地图＋「边界变化要点」文字层 |
| 33-changping-map-desktop.png | 长平页·桌面，png→jpg 转换后的长平之战示意地图 |

> 第 1—3 轮截图 01—28 仍有效；本轮新增 29—33 如上。后续轮次新增请顺延编号并登记本表。

## 九、第 5 轮浏览器级回归（2027-01-01，playwright-core）

- 环境：承第 4 轮（LD_LIBRARY_PATH＋NODE_PATH、chromium headless shell 1260、两视口 reducedMotion: reduce、
  端口 8104 首查空闲；8102／8084 他用未碰）。
- **结果：191 断言通过、0 失败；站点 JS／控制台错误 0；外部字体加载失败 38 条（离线环境预期，不计）**。第 4 轮 182 → +9。
- 新增断言（期望值全部由静态 HTML 独立推导）：
  | 项 | 断言 |
  |---|---|
  | 内容 | 前334 徐州相王条目在位（334 年两条之首）且含后元改元／吴越已王／《竹书纪年》出处；前257 窃符救赵扩写含如姬／朱亥／北乡自刭 |
  | 高亮 | 「商鞅」命中 5 处 `<mark>`（期望按 `<div class="ty\|tt\|td">` 文本段统计：543×1＋356×1＋350×2＋338×1＝5，与浏览器按文本节点包裹语义一致）；可见 4 条不变；清空关键词后 `<mark>` 计 0 |
  | 微标注 | 跳转前297（该年无条目）→ 落前296 且标注「距所查前297年最近（差1年）」；跳转前353（恰中）→ 无标注且旧标注移除 |
- 编年条目计数断言随静态解析自动更新为 59（58→59）；unc 存疑标记 11 处（10→11）。
- Lighthouse：本机缺 CLI，登记「环境所限从缺」（承第 1—4 轮约定）。
- 收尾：8104 释放、无 http.server／chrome-headless 残留（ss＋ps 复核；pgrep -f 自匹配陷阱以 ps 为准）。

### 第 5 轮截图清单（docs/screenshots/，编号自 34 顺延）

| 文件 | 内容 |
|---|---|
| 34-timeline-kwhl-desktop.png | 编年页·桌面，关键词「商鞅」高亮（4 条可见、5 处金底标记） |
| 35-timeline-jumpnote-desktop.png | 编年页·桌面，跳转前297 落前296，「距所查前297年最近（差1年）」微标注 |

> 第 1—4 轮截图 01—33 仍有效；本轮新增 34—35 如上。后续轮次新增请顺延编号并登记本表。

## 十、第 6 轮浏览器级回归（2027-01-01，playwright-core）

- 环境：LD_LIBRARY_PATH＋NODE_PATH、chromium headless shell 1260、两视口 reducedMotion: reduce；
  **端口 8110**（任务书指定，首查空闲；8102／8084 他用未碰，8104 本轮未用）。
- **结果：197 断言通过、0 失败；站点 JS／控制台错误 0；外部字体加载失败 0 条**（本轮运行环境字体请求未失败，
  与 r5 的 38 条不同——两者均不计为站点错误）。第 5 轮 191 → +6。**两跑全绿**（复跑 197/197、EXIT=0）。
- 新增断言（期望值由静态 HTML 独立推导）：
  | 项 | 断言 |
  |---|---|
  | 内容 | 前233 韩非死于秦条目在位（data-year=233 ∧ data-cat=思想，计 1）且含「李斯使人遗非药」／「云阳」（《秦始皇本纪》）／「报任安书」；编年条目计数随静态解析自动更新为 60（59→60）、「思想」筛选 3 条（2→3） |
  | 今址 | 都邑今址小注 `.state .jz` 共 6 处（燕都从缺）；六串今址文字（今陕西咸阳／今安徽寿县／今山东淄博临淄／今河北邯郸／今河南开封／今河南新郑）与核实对应一致 |
  | 移动 | 跳转前297 → 落前296 且微标注「距所查前297年最近（差1年）」在位；390px 无横向溢出＋专拍 |
- 编年 unc 存疑标记仍 11 处（新条目无争议标记）；关键词高亮期望数未换关键词，无需重推；HEAD 目标 31 个全 200。
- Lighthouse：本机缺 CLI，登记「环境所限从缺」（承第 1—5 轮约定）。
- 收尾：8110 释放、无 http.server／chrome-headless 残留（ss＋ps 复核；pgrep -f 自匹配陷阱以 ps 为准）。

### 第 6 轮截图清单（docs/screenshots/，编号自 36 顺延）

| 文件 | 内容 |
|---|---|
| 36-timeline-jumpnote-mobile.png | 编年页·移动 390px，跳转前297 落前296，微标注「距所查前297年最近（差1年）」不溢出 |
| 37-states-jinshi-desktop.png | 七雄页·桌面，七雄卡片都邑今址小注〔今…〕六处在位（燕都从缺） |

> 第 1—5 轮截图 01—35 仍有效；本轮新增 36—37 如上。后续轮次新增请顺延编号并登记本表。
