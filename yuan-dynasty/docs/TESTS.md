# 测试记录（TESTS）

测试日期：2026-12-23 至 2026-12-24。环境：macOS（darwin arm64）、
Python 3.14、Node 24、Chrome（headless）、Lighthouse 13.9.1、Playwright（MCP）。
本地服务：`python3 -m http.server 8791`。

## 一、功能测试（Playwright，15 个页面全量遍历）

| 检查项 | 结果 |
|---|---|
| 每页 `<title>` / `<h1>` / `lang=zh-CN` / 跳转链接 / 主导航存在 | 15/15 通过 |
| 控制台错误（console error） | 15/15 页 0 错误 |
| 破图（naturalWidth=0，含强制加载 lazy 图后复测） | 0 破图（共 38 幅图像引用） |
| 编年页：66 件事件渲染、6 阶段分组 | 通过 |
| 编年页：类别筛选（如 econ → 7 件）、再点恢复 | 通过 |
| 编年页：检索「科举」→ 5 件 | 通过 |
| 首页轨道锚点（如 #e1351）跳转并高亮 | 通过 |
| 术语弹出卡：focus「成吉思汗」→ 弹出释义 | 通过 |
| 移动端（390px）：目录折叠为 details、导航横滑溢出 | 通过 |
| 全文件乱码/占位词扫描（scripts/check_quality.py，20 文件） | 0 问题 |

## 二、Lighthouse 审计

| 页面 / 预设 | 性能 | 可访问性 | 最佳实践 | SEO |
|---|---|---|---|---|
| index（mobile） | 91 | 100 | 100 | 100 |
| index（mobile，字体改 link 前） | 88 | 100 | 100 | 100 |
| timeline（desktop） | 97 | 100 | 100 | 100 |
| arts（desktop） | — | 100 | 100 | — |
| sources（desktop，对比度修复前） | — | 96 | 100 | — |
| sources（desktop，修复后） | — | 100 | 100 | — |

指标（index mobile）：FCP/LCP 2.8s、TBT 0ms、CLS 0、Speed Index 2.8s
（localhost + Lighthouse 移动端节流模拟）。

## 三、依据测试结果所做的修改

1. **滚动浮现兜底**：整页截图/异常环境下 `.reveal` 元素不触发 IntersectionObserver
   导致空白 → 增加 2.8s 兜底显示 + 放宽 rootMargin。
2. **字体加载**：CSS `@import` 改为 HTML `<link>`（消除渲染阻塞瀑布），
   移动端性能 88 → 91，FCP 3.1s → 2.8s。
3. **可访问性**：编年页事件标题 h4 → h3（修复 heading-order 跳级）；
   页脚 h4 → h3；brand 链接移除与可见文本不一致的 aria-label；
   搜索框 placeholder 与 aria-label 统一。可访问性 98 → 100。
4. **对比度**：--ink-3 由 #77828d 加深为 #5c6773，修复术语表拼音小字对比度
   （sources 96 → 100）。
5. **图片修正**：移除内容不可核实的两张图（元明宗「像」实为曼荼罗、无描述之
   Chogyal.JPG），改以萨迦寺、丘处机像等可核实图像；补萧何梅瓶（CC BY-SA 署名）。
6. **favicon**：内联 SVG「元」字圆标，消除 /favicon.ico 404。

## 四、截图记录（docs/shots/）

- index-desktop.png / index-mobile.png：首页巨幕、数字带、卷目、轨道、页脚。
- timeline-desktop.png：编年页头部、筛选 chips、检索框、阶段标题。
- emperors-desktop.png：世系图、十一帝帝卡、继承六模式。
- arts-desktop.png / arts-mobile.png：元曲与艺术双栏/单栏。
- sources-desktop.png：史料页与图片许可表。

## 五、已知限制

- 字体需联网加载；离线回退系统楷体/宋体，版式轻微变化但不影响阅读。
- Lighthouse 性能分受 localhost + 节流模拟影响，绝对值不代表真实网络环境。
- 部分图像（CC BY-SA）要求署名—相同方式共享；本站已在图注与许可表署名。
- 北元下限（1388/1402）等学术分歧，本站并列诸说而不强解。

## 六、第 3 轮浏览器级回归（2026-12-30）

脚本：`scripts/browser-regression.cjs`（playwright-core + chromium headless shell-1260，
自启 `python3 -m http.server 8791`，用后即停，硬超时 420s 保险）。复跑：

```bash
export LD_LIBRARY_PATH=/tmp/opencode/shot/libs/usr/lib/x86_64-linux-gnu:$LD_LIBRARY_PATH
node scripts/browser-regression.cjs
```

结果：**80 断言全过、0 失败、控制台非字体错误 0**。

| 检查面 | 结果 |
|---|---|
| 桌面 1280×900 + 移动 390×844 遍历 15 个 HTML（index + 14 卷） | 全过 |
| 横向溢出（scrollWidth − clientWidth ≤ 1px） | 全过（修复后） |
| 全站 40 幅图像逐页强制加载，0 破图 | 通过 |
| 编年：66 条 / 六阶段 / 五类筛选（19/29/7/7/4）/ 检索「科举」5 条 / 锚点定位 | 通过 |
| 术语弹出卡（focus → .gl-pop，Escape 关闭） | 通过 |
| 帝卡 11 张、世系图、计数说明修正文本 | 通过 |
| 本轮修正锚点（中统二年户口含出处与异文、岁运双口径、e1215/e1219b/e1253 文本） | 通过 |
| sources 图例表 40 行（含新增 pipaji / yinshan_zhengyao） | 通过 |
| a11y 冒烟（lang / h1 唯一 / img alt / 跳转链接 / main / 标题不跳级）×15 页 | 0 违规 |

**回归发现并修复**：移动端（≤960px）`.page-body` 网格 `1fr` 被 760px 世系图、
sources/politics 宽表格的 min-content 撑破视口（溢出 370/326/172px）——
改 `grid-template-columns: minmax(0, 1fr)` 并给 `.page-body > *` 加 `min-width: 0`，
世系图/表格转为容器内横滚，16 页移动端溢出全部归零。

**截图记录（docs/shots/，本轮新增 20 幅）**：
- yuan-d-index / timeline / empire / emperors / society / economy / sources /
  kublai / politics / traffic / culture / arts / science / military / fall（桌面 15 幅）。
- yuan-m-index / timeline / emperors / sources / fall（移动 5 幅）。

**未做（环境所限）**：Lighthouse 复检（本机无 lighthouse 可执行文件与 npm 安装源验证），
以站内 a11y 冒烟断言替代；第 1 轮 lh-*-a11y.json 基线（可访问性 100）仍为参考。

## 七、第 4 轮浏览器级回归与静态校验（2026-12-31）

脚本：`scripts/browser-regression.cjs`（复跑，断言 80 → **89**，端口 8110）；
新增 `scripts/check_timeline.cjs`（编年数据 CI 式静态校验，**18 项**，无需浏览器，
`node scripts/check_timeline.cjs` 即可复跑；基线常量在脚本头部，数据有意变更时同步更新）。

回归结果：**89 断言全过、0 失败、控制台非字体错误 0**；20 幅截图更新（yuan-d-* 15、yuan-m-* 5）。

| 检查面 | 结果 |
|---|---|
| science《秘书监志》书目考订锚点（乌赫哩/四擘算法叚数/一百九十五部/特哩医经/方豪/几何原本/马坚/王一丹） | 通过 |
| science 引文书名规范（《秘书监志》卷七；旧「元秘书监志」全站零残留） | 通过 |
| index 争议数字表第四行（征日本兵力舰数）＋标题「四组」 | 通过 |
| 阶段边界修正渲染（1280—1310／1311—1333）与 index 轨道标签一致 | 通过 |
| e1281 争议按语精确化（率十万人征日本／东路军四万、江南军十万） | 通过 |
| r3 原有 80 断言（66 条/六阶段/五类筛选/检索/锚点/术语卡/帝卡/40 图/溢出/a11y） | 全过 |

`check_timeline.cjs` 18 项全过：总数 66、id 唯一与格式、字段齐全、五类计数
（19/29/7/7/4）、阶段引用与年份区间、争议按语 12、index 轨道锚点无悬空、
timeline.html 引入顺序。**开发中检出并修复一处真实数据问题**：e1311（y=1311，
仁宗继位）属阶段 p4，而 p4 range 原自 1312 起——阶段边界改为 p3「1280—1310」／
p4「1311—1333」（index 轨道标签、timeline-data-b.js 头注同步；r3 校验只查
「阶段引用有效」，未查年份区间一致性，本轮补上）。

**边界遵守**：仅改项目目录内文件；无 git 写操作；测试端口 8110 用毕释放，
8102/8084（他属服务）未触碰；无残留进程（ps 复核）。
