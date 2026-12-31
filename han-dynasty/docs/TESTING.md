# 测试记录（TESTING）

环境：macOS · Chrome（Playwright MCP）· 本地服务 `python3 -m http.server 8745`（127.0.0.1）。
日期：2026-12-24。

## 1. 页面与控制台

12 个页面（index + 11 子页）桌面/移动两轮遍历：

- 控制台错误：修复后全部为 0（修复项见 §3）。
- 横向溢出：12/12 页 `scrollWidth ≤ clientWidth`（修复 sources 版权表后）。

## 2. 交互冒烟（Playwright evaluate）

| 页面 | 检查 | 结果 |
|---|---|---|
| timeline | 渲染条目数 / 筛选"西汉" | 66 条；筛选生效、计数更新 |
| silkroad | 城站数 / 点击玉门关 / 切换路线 | 21 站；面板更新；单路线激活 |
| artifacts | 展卡数 / 点开弹层 / 关闭 | 16 件；弹层标题"长信宫灯"；Esc/按钮关闭 |
| figures | 楚汉组节点 / 点击刘邦 / 切换汉武组 | 8 节点；侧栏出小传；切换后 7 节点且侧栏重置 |
| index（移动） | 抽屉导航开合 | 开/合正常，12 链接 |
| 全站 | 阅读进度条 / 回顶按钮 | 正常 |

## 3. 修复记录

1. `silkroad.js` 城站数组参数序错误（标签文本误入 y 属性）→ 重排字段，控制台清零。
2. 文物图像分散于 books/portraits/maps → 归并至 `artifacts/`，manifest 同步。
3. 移动端表格溢出 → `.tbl-wrap` 横向滚动容器（含 `min-width:560px`）。
4. 浏览器缓存旧 CSS → 样式链接加 `?v=2` 版本号。
5. Lighthouse r1：a11y 91（color-contrast / heading-order / link-in-text-block）→ 金底标签改深字、标题层级 h4→h3、tl-era/侧栏标题升 h2、正文链接加下划线 → r2 a11y 100、bp 100。
6. 渲染阻塞：Google Fonts 改 `media="print" onload` 非阻塞 + noscript 回退；main.js 加 `defer`。

## 4. Lighthouse（mobile preset，沙箱 Chrome）

| 轮次 | 性能 | 可访问性 | 最佳实践 |
|---|---|---|---|
| r1 | 55 | 91 | 100 |
| r2 | 55 | 100 | 100 |

- r2 实测（真实 Chrome，非节流）：FCP 636ms、DOMContentLoaded 577ms、load 601ms。
- 说明：Lighthouse 模拟网络下 FCP≈20.3s 与其沙箱首屏编译/节流伪影相关（同页真实测量 0.64s，且 network-requests 全部 <0.1s）；性能分主要受模拟环境约束，站内已做非阻塞字体、defer 脚本、图像压缩（31→8.4MB）、lazy loading 与尺寸约束。

## 5. 截图位置

第 1 轮：
- `shots/index-desktop-top.png`、`shots/index-desktop-full.png`、`shots/index-mobile-top.png`
- `shots/timeline-desktop.png`、`shots/empire-desktop.png`、`shots/silkroad-desktop.png`、`shots/silkroad-mobile.png`
- `shots/artifacts-desktop.png`、`shots/figures-desktop.png`、`shots/sources-desktop.png`
- 报告：`shots/lh-index.json`（r1）、`shots/lh-index2.json`（r2）

第 3 轮（浏览器级回归 `scripts/browser-regression.cjs` 自动生成，2026-12-30）：
- 12 页双视口全量：`<页名>-desktop.png` 与 `<页名>-mobile.png`（index/timeline/empire/war/silkroad/system/economy/culture/artifacts/latehan/figures/sources）
- 节名特写：`culture-chutu-desktop.png`、`culture-chutu-mobile.png`（出土文书节三图）、`latehan-danggu-desktop.png`、`latehan-danggu-mobile.png`（党锢节灵帝像）、`timeline-jianbo-desktop.png`、`timeline-jianbo-mobile.png`（简帛考古表）
- 交互态：`index-mobile-nav.png`（移动抽屉导航展开）
- 注：timeline/empire/artifacts/figures/sources/silkroad 之 `-desktop`/`-mobile` 旧照已被本轮刷新覆盖（旧版在 git 历史中）。

## 6. 已知限制

- 舆图为示意而非地理精确投影；丝路路线按史实顺序连接城站。
- 人物关系图为教学简化网络，非完整世系。
- 图像许可中 CC BY-SA 者若在站内裁切/压缩，原图以 manifest 链接为准。

## 7. 第 3 轮：浏览器级回归（scripts/browser-regression.cjs，2026-12-30）

环境：playwright-core（NODE_PATH=/tmp/opencode/node_modules）+ 缓存 chromium headless shell 1260；自带 8161 端口 http.server，用后即停。
结果：**121 断言全过，控制台/页面错误 0**（外部字体失败另计 0）。

- 双视口遍历 12 页：可达、无横向溢出（桌面 scrollWidth 与移动真实测量双检）、站内 #锚点无断链、全部图像懒加载触发后加载成功。
- 交互：编年四枚筛选按钮与计数（西汉筛选 39 事可见）、丝路城站点击更新面板、文物弹层开合（Esc）、人物图谱组切换（楚汉 8 节点→汉武 7 节点）、移动抽屉导航开合（aria-expanded）。
- 第 2—3 轮新增内容在位：编年 67 条（含 50 年置使匈奴中郎将）、简帛考古表 6 行、culture #chutu ↔ timeline #jianbo 双向锚点、latehan 大赦党人文句、war 肆节燕然/金微山、sources 版权表 38 行 = manifest 38 件。
- 图像测量（决策依据）：culture 三新图桌面 1048px/原宽 1600（缩）、移动 318px（缩）、悬泉置 276px/原宽 407（缩）——均不过放大；灵帝像原 260px 框内放大 1.56 倍（Laplacian 71.8→41.4），已改 175px 框原大显示（见 REFERENCES.md 六）。
- 修复：artifacts.html 弹层占位 img 空 src（无谓请求 + 回归误报）；回归脚本图像检查跳过无 src 占位图。
- 复跑方式：见脚本头注释（两条 export + node scripts/browser-regression.cjs）。

## 8. 第 4 轮：浏览器级回归（scripts/browser-regression.cjs，2026-12-31）

环境：同 §7（playwright-core + 缓存 chromium headless shell 1260）；**端口按第 4 轮派单改为 8103**（r3 原 8161；8102 为另一 worktree 常驻服务、8084 为用户服务，均避开），用后即停，测毕确认端口释放、无残留进程。
结果：**128 断言全过（121 基线 + 本轮新增 7），控制台/页面错误 0**。

- 本轮新增在位断言（7 条）：latehan `#danggu` 锚点与「标榜与钩党」新文（共相标榜/收捕钩党/党人之议自此始矣/登龙门）、timeline 桓帝行链 `latehan.html#danggu`、culture 张仲景自序与宋本题称新文（三分有二伤寒十居其七/三百九十七法/与吴质书）、culture 刘徽注新文（景元四年/割之弥细/刘徽原理/不易之率也）、`#yixue` 锚点与医学节链 `timeline.html#jianbo`、sources 考古报告表 4 行（+张家山汉墓竹简）。
- 上下文模拟 `prefers-reduced-motion: reduce`：站点对该偏好有专门处理（style.css 关闭平滑滚动与动画、main.js 使 .rev 浮现即时化、silkroad.css 关闭路线动画），断言与截图改走减动效路径，确定性成立。
- **测试加固**：移动 culture 三图测试原为「对齐 #chutu 顶部即测」，页面内容加长并模拟减动效后，帛书/悬泉置两图的 lazy 触发不稳定（本轮首跑 127/1 即捕获），改为逐图滚入视口 + waitForFunction 等待加载完成后再测；加固后 128/128 全绿（日志 /tmp/reg4.log 首跑、/tmp/reg4b.log 复跑）。
- 编年条目未增删，67/39/8/20 计数断言维持不变（派单遗留②未触发）。
- 截图：无新增文件名，9 个既有 `<页名>-<视口>.png`/节名特写被本轮运行刷新（旧版在 git 历史）。

## 9. 第 5 轮：浏览器级回归（scripts/browser-regression.cjs，2026-12-31）

环境：同 §8（playwright-core + 缓存 chromium headless shell 1260，端口 8103）。
结果：**135 断言全过（r4 基线 128＋本轮新增 7），控制台/页面错误 0**，外部字体失败 0；日志 /tmp/reg5-han.log，exit 0。

- 本轮新增在位断言（7 条）：编年分段计数 西汉39/新莽8/东汉22（期望值自 assets/js/timeline.js EVENTS 数组独立数出，条目增删须同步）、166/169 两次党锢条目在位（牢修/朱并/死徙废禁者六七百人）、党锢条目链 latehan.html#danggu（恰 2 处）、大秦遣使条链 silkroad.html#wuyu、latehan #danggu 段回链 timeline.html#dh、丝路「物与欲」第 5 轮新文在位（赛里斯/五星出东方利中国/铅钡/钠钙/遮阂不得自达/安息雀/sericum）、「物与欲」节链 timeline.html#dh。
- 计数纪律：编年 67→69 条（xh 39／xm 8／dh 22）；index.html「六十九件大事」与脚本总数断言同步更新（原两条断言为更新非新增）；脚本头注登记「条目增删须同步计数」纪律。
- 三向互链成环：编年党锢条目 → latehan#danggu → timeline#dh，加既有世系表桓帝行 → latehan#danggu；编年 166 大秦条 ↔ silkroad#wuyu 双向。
- 进程卫生：测毕 ss 确认 8103 释放、ps 复核无 http.server/headless 残留（8102/8084 他项服务未触碰）。
- 截图：既有 PNG 中 6 个被本轮回归运行刷新（同名覆盖，旧版在 git 历史；其余为内容在首屏以下、视口截图字节相同的确定性重生成）；另新增节名特写 2 件：`silkroad-wuyu-desktop.png`（「物与欲」节四段新文）、`timeline-danggu-desktop.png`（166/166/169 党锢与大秦条目），均人工目验渲染无误。灵帝像（r4 遗留 3）经 `latehan-danggu-desktop.png` 目验：175px 框原大显示、线描清晰可读，维持撤图备案不变，遗留闭环。

## 10. 第 6 轮：浏览器级回归（scripts/browser-regression.cjs，2027-01-01）

环境：同 §9（playwright-core + 缓存 chromium headless shell 1260，**端口按第 6 轮派单改为 8101**——8102 为另一 worktree 常驻服务、8084 为用户服务，均避开）；日志 /tmp/reg6-han.log，exit 0。
结果：**142 断言全过（r5 基线 135＋本轮新增 7），控制台/页面错误 0**，外部字体失败 0，一次全绿。

- 本轮新增在位断言（7 条）：176 曹鸾案/184 大赦党人条目在位（曹鸾/爰及五属/大赦党人/吕强/为变滋大）、丝路「物与欲」第 6 轮新文在位（教铸作它兵器/山有铁/雅雅丘/坎儿井/洞子井/明代中期）、旧表「凿井法西传」已降格（断言全站不再以此断语）、#zhidu 锚点在位且链 system.html#chaju、#chaju 锚点在位、system 第 6 轮新文在位（年不满四十/试家法/课笺奏/陈蕃/李膺/九品官人之法/上品无寒门）、察举节链 latehan.html#zhidu。
- 计数纪律：编年 69→71 条（xh 39／xm 8／dh 24，期望值经 node 直接数 timeline.js EVENTS 数组复核）；index.html「七十一件大事」、脚本总数断言、分段断言（39/8/24）、党锢互链「恰 2」→「恰 4」同步更新（此四条为更新非新增）。
- **测试加固（r5 遗留 3 闭环）**：桌面 culture 三图测试照 r4 移动模式改造——逐图滚入视口（scrollIntoView center/instant）＋ waitForFunction 等待加载完成后再测；加固后首跑全绿，桌面/移动三图测量一致（导引图、帛书 318px，悬泉置 276px，均缩不放大；灵帝像 175px 框原大）。
- 进程卫生：测毕 ss 确认 8101 释放、ps 复核无 http.server/headless 残留（8102/8084 他项服务未触碰）。
- 截图：`silkroad-wuyu-desktop.png` 刷新（「物与欲」节今五段，含铁器/井渠新段，由脚本元素截图生成、可复现）；新增 `system-chaju-desktop.png`（「察举与征辟」整节）、`timeline-caoluan-desktop.png`（176/184 新条目区域）；三件均人工目验渲染无误。其余既有 PNG 同名刷新。
