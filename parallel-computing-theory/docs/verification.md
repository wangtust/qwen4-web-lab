# 验收报告（verification）

日期：2026-12-24 · 验收方式：自动脚本 + Playwright（Chromium）桌面/移动双视口。
本报告记录**实际执行过的检查与结果**，以及验证过程中发现并修复的缺陷。

## 1. 自动验收（`node scripts/verify.mjs`）

结果：**33/33 通过**（第一轮 31 项 + 第二轮审校追加 2 项，见 §5.2）。覆盖任务书要求的「对照顺序实现，校验排序、扫描、图遍历、
调度依赖和工作量计数」：

- 扫描：Hillis–Steele 与 Blelloch 对照顺序扫描（n = 0,1,2,3,4,5,6,7,8,9,15,16,17,31,33,64,1000）；
  加法与字符串连接（非交换结合运算）；工作量公式（HS = m·log m−(m−1)；Blelloch = 2m−2）与跨度（log m / 2 log m）；
  任务书示例 [3,1,4,1,5] → 排他 [0,3,4,8,9]、包容 [3,4,8,9,14]。
- 归约：树形 = 顺序求和；W = n−1、S = ⌈log₂ n。
- 压缩/划分：filter = Array.filter（8 谓词 × 8 规模，重复值稳定性显式断言）；partition 左/右段稳定（200 组随机）。
- 归并/排序：并行与顺序归并 = 排序后合并（67 组，含空侧/相等元素）；顺序归并稳定性（自定义比较器）；
  双调网络 = 正确排序（n=4/8/16 ×10）；同层比较器下标互斥断言。
- 链表：指针跳跃 = 顺序遍历（80 组随机链）；轮数 = ⌈log₂ n；环/分叉拒绝；异步反例确实出错。
- 图：BFS = 顺序 BFS（20 图 × 全起点）；路径 vs 星形轮数；连通分量 = 并查集（30 图）；
  MIS 独立性+极大性（固定图 ×5 种子 + 随机图 ×15 ×2 种子）；种子可复现。
- 调度：贪心依赖重放（5 DAG × 5 个 p：恰执行一次、前驱先行、就绪集复算一致、下界/上界/2-近似）；
  环拒绝；窃取全叶完成、轮数 ≥ W/p、种子可复现；丢失更新三模式终值 2/4/4。
- 矩阵乘：成本模型公式与逐轮计数；非法配置拒绝。

## 2. 链接与资源完整性

脚本扫描 12 个页面的全部 `href`/`src`（排除 data:/http/#）：**295 个内部引用全部存在**。
favicon 以 data-URI 内联，无外部请求；页面零 CDN 依赖（离线可用）。

## 3. 浏览器检查（Playwright）

### 3.1 控制台
12 个页面逐页加载：**控制台错误 0**（含修复后全量复扫）。

### 3.2 渲染与布局
- 桌面 1440×900：首页全页截图、各章图解截图（preview/ 目录）；
  面板/时间线/SVG/状态表/统计条均正常渲染。
- 移动 390×844：`document.scrollWidth == innerWidth == 390`（无横向溢出）；
  `.viz-main` 在 ≤900px 折叠为单列（实测 grid-template-columns 单值）。
- 术语浮窗：hover `.term` 弹出中英对照与释义（实测内容含章号与来源）。
- 来源页 25 张卡片、术语表 17 符号行 + 61 术语行（9 章分组）渲染正常。
- 减少动效：顶栏开关切换 `body.reduced-motion`，CSS 禁用全部过渡（含 `prefers-reduced-motion` 跟随）。

### 3.3 交互（实测用例）
- 扫描图解：步进到底 → 表格末行 excl [0,3,4,8,9] / incl [3,4,8,9,14] ✓；
  键盘 ←/→/空格/R/Home/End 全生效（实测 3/9、播放⏸、重置 1/9、End 9/9）；
  切换「字符串连接」运算 → 排他式 abc/abcd 顺序敏感 ✓。
- DAG 图解：处理器 p 滑块 4→8 → 时间线行 4→8（重建生效）✓。
- 练习判定：填 16.81 → 「✓ 正确」✓。
- 矩阵乘：步进到 summary → 成本对照表（b=1/2/4/8 消息 320/80/20/5）✓。
- 工作窃取/丢失更新/压缩/划分/归并/双调/MIS/指针跳跃：各模式渲染与步进正常（截图或 DOM 断言）。

### 3.4 验证过程中发现并修复的缺陷（全部已修复并复验）
1. Hillis–Steele 轮内就地更新未用旧值快照 → 结果错误（被任务书示例断言捕获）。
2. 划分模式左段长度误用排他扫描之和 → 越界写。
3. 双调网络 dist 循环条件 `> 0` 产生约千个空层。
4. 链表指针跳跃写成三重跳转（`ptr[ptr[ptr[i]]]`）。
5. stepper：`pause` 裸调用未定义（rebuild/tick/reset）；`__pcStepper` 在 api 赋值前挂载 → 键盘失效。
6. compaction UMD factory 闭包误引外层 `root`（浏览器 ReferenceError）。
7. 数组型输入声明为 text 未解析 → `p.push is not a function`。
8. dagLayout 重心排序引用未定义 `pos` / 逗号表达式错误。
9. site.js buildNav 误用 `util`（该作用域为局部 `el`）。
10. favicon 行重复插入；链表图解 intro 步状态表显示「第 null 轮」；窃取图解 W/p 显示全精度浮点。

## 4. 截图清单（preview/）

home-top / home-full / ch02-dag / ch02-scaling / ch04-scan / ch04-compact /
ch01-reduce / ch05-merge / ch07-steal / ch08-matmul / desktop-ch06-lists / mobile-ch06-mis。

## 5. 第二轮质量审校（2026-12-24 同日）

### 5.1 事实性修正（原始文献核查后）

| 位置 | 原陈述（错误/不精确） | 修正后 | 依据 |
| --- | --- | --- | --- |
| 第 9 章 9.1/9.4 | 「MIS / 无向连通分量的确定性 polylog 深度算法——开放」 | MIS ∈ NC（Karp–Wigderson 1985；Luby 去随机化 O(log² n)，MIS ∈ NC²）；工作高效确定性 MIS 2025（(m+n)polyloglog）/2026（O(n+m)）解决；无向连通性 ∈ NC²（反复平方）；分布式确定性 MIS 2020 解决；开放的是传递闭包瓶颈等 | S26–S30 |
| 第 9 章 9.3 | 「RNC 误差 ≤ 1/2（可放大）」 | 约定不统一：1/2（S31）、2/3（S33）、1/4（S32）；单边错误为常见约定；放大前提是独立重复 | S31–S33 |
| 第 9 章 9.4 / 第 4 章 4.4 | 整数排序开放问题未提字长前提 | 开放限于字长 O(log n) 的 PRAM；字长 n^ε 已解决（Sen 2003：EREW、O(log n)、n/log n） | S34 |
| 第 6 章 6.4 | BFS 一律表述为「polylog 深度未解」 | 区分：距离/层结构可经反复平方在 NC 内计算；开放的是 BFS 树（父指针） | S2 §6.3、S26 |
| 第 6 章 6.4 / 图 6-2 脚注 | 「教学版 O(log² n) 跨度」 | 改为实测陈述：n≤100 各图族 2–4 外轮收敛（verify.mjs 断言 ≤6）；最坏界本站未证明 | 实测 + verify.mjs |
| 第 5 章 5.2/5.5/练习 5-4 | 「Cole 1988：CRCW、n/log n 处理器」 | CREW（另有 EREW 版、常数较大）、n 处理器、O(log n)、工作 O(n log n) | S13 SIAM 摘要 |
| 第 7 章 7.2 | 「偷最老任务偏向新任务局部性（缓存友好）」等不精确表述 | 按原文重写：主人底端 push/pop（work-first/fast clone、串行省略同序、缓存热）；贼从随机受害者顶端偷**单个** continuation 帧 = 最旧 = 最大未做块；期望窃取 O(P·T∞)；被偷过程转 slow clone | S4 幻灯片、S35、S36 |
| 第 7 章 练习 7-2 / 图 7-1 脚注 | 「粒度 1→8 窃取事件显著减少」等与模拟不符 | 按实测重写：轮数 7→28、绝对窃取 6→15、单位窃取率 0.75→0.23、轮数/下界 2.6→1.3；尾部行为分绝对/相对两说 | 实测 + verify.mjs 断言 |
| 第 7 章 7.6 表 / README | 「chunk 粒度、steal 半队列」 | 删除未核实说法，改为已核实语义 | S36 |

### 5.2 追加自动检查（verify.mjs，33/33）

- CC 教学版轮数：12 个图族（路径/环/星/完全/网格/双星/随机，n≤100）hook 外轮 ≤ 6。
- 粒度一致性：轮数随粒度不减；单位工作窃取率与轮数/下界比随粒度不增；轮数 ≥ ⌈W/p⌉；
  并断言正文引用的实测数字（7/28 轮、6/15 窃取）。

### 5.3 第二轮浏览器复验

见第 6 节（与第一轮同套检查重跑：12 页控制台 0 错误、双视口、链接全通）。

## 6. 验证过程记录（第一轮）

发现并修复的缺陷见上文 3.4 节清单；第二轮无新增运行时缺陷（修正均为内容/陈述层）。

## 7. 遗留与边界（与 README「已知遗留」一致）

- 工作窃取为教学化简版；第 3/9 章无必做图解；浮点舍入以文字+练习呈现。
- 引用核实缺口见 `docs/research-notes.md` 第五节（二手标记项）。
- 截图为验证产物，可删除。

## 8. 第三轮审校与增补（2026-12-26）

### 8.1 变更清单（文件级）

| 文件 | 变更 |
| --- | --- |
| pages/ch03-models.html | 新增 3.5 节 BSP 桥接模型（超步/h-关系/成本公式/与 PRAM 及 α-β 对照）；原 3.5–3.7 顺延为 3.6–3.8；目录、3.1 节引用、对照表注、小结、引用块同步；新增练习 3-4 |
| pages/ch08-machine.html | 新增 8.5 节互连拓扑与集合通信（allreduce 两算法成本、带宽最优性、三拓扑对照、GPU warp 原语 callout）；原 8.5–8.8 顺延为 8.6–8.9；目录、小结、引用块、三机表 GPU 列修正；新增练习 8-5 |
| pages/ch07-scheduling.html | 7.5 新增内存一致性模型 callout（SC/TSO/release-acquire）；引用块增 S40/S41 |
| data/sources.js | 新增 S37–S44 共 8 条（含核实状态与可达性实测记录） |
| data/glossary.js | 新增术语 11 条；修正 NC 条目脱字 |
| index.html | 「31 项检查」→「33 项」 |
| README.md | 同上数字修正；来源条数 25→44；新增阶段 6 进度记录 |
| docs/research-notes.md | 新增第八节（第三轮研究记录） |
| docs/verification.md | 本节 |

### 8.2 复验结果

- `node scripts/verify.mjs`：33/33 通过（内容变更后重跑，算法层未触及、回归确认）。
- `node --check`：data/sources.js、data/glossary.js 语法通过（改动后）。
- 内部链接与资源扫描：12 个页面全部 href/src（排除 data:/http/#）存在性检查，0 缺失。
- HTML 标签平衡：ch03/ch07/ch08/index 四页改动后平衡检查通过。
- 新增引用锚点 [S37]–[S44] 与 data-term 术语（整体同步并行/集合通信/全归约/互连拓扑/内存一致性模型/顺序一致性）
  均在数据文件中有对应条目；sources.html 与术语表运行时渲染 44 条来源 / 72 条术语。
- 本地服务（端口 8103，用后即停）冒烟测试：全部页面与新增锚点所在页返回 200。

## 9. 第四轮（lab-optimizer 第 2 轮）深化优化与原文复核（2026-12-30）

### 9.1 变更清单（文件级）

| 文件 | 变更 |
| --- | --- |
| assets/js/viz/allreduce-viz.js | 新增：图 8-2 allreduce 轮次步进图解（环形/递归加倍、块覆盖表、累计成本）与图 8-3 成本曲线计算器；追踪构造器挂 PC.allreduce（纯函数，可离线复验） |
| assets/js/viz/bsp-viz.js | 新增：图 3-1 BSP 超步图解（三阶段时间线 + 总成本占比；默认值 = 练习 3-4） |
| pages/ch08-machine.html | 8.5 加图 8-2/8-3 与引导文字；修正 n 约定；补 γ 项与「递归减半 RS + 递归加倍 AG」结构说明；练习 8-5 重写（323/209/128/14 μs）；ch-meta、脚本与初始化同步 |
| pages/ch03-models.html | 3.5 加图 3-1 与引导文字；新增 stepper/shared/bsp-viz 脚本加载；ch-meta 同步 |
| pages/ch09-advanced.html | 新增 9.5「教学新资料」；练习 9.5→9.6、小结 9.6→9.7（无外部锚点引用，重编号安全）；引用块增 S45 |
| data/sources.js | S38 excerpt→archived（Wayback 全文、§4.1/§4.5 逐行核对、增镜像）；S39 全文复核；S6 Spring 2026 复核；新增 S45；头部注释更新 |
| data/glossary.js | 新增术语归约分散、全收集（74 条） |
| README.md / docs/* | 阶段 7 记录；计数 44→45；已知遗留第 3 条更新；本节与 research-notes §9 |

### 9.2 复验结果

- `node scripts/verify.mjs`：33/33 通过。
- `node --check`：改动/新增 JS 全部通过。
- 追踪正确性断言（离线 node，28 项）：环形/递归加倍 × p=2/4/8 的步数、RS/AG 终态、位反转置换、
  每轮字数与总成本公式，全部通过。
- 引用扫描（12 页）：679 条引用 0 缺失；45 条来源、74 条术语；div/details/table/ul/ol 平衡。
- 浏览器回归（playwright-core + 缓存 chromium，LD_LIBRARY_PATH 复用 /tmp/opencode/shot/libs 既有库目录）：
  23 项断言通过、控制台/页面错误 0；双视口（1280×900 / 390×844）；验证图 8-2 步进/算法切换/汇总步、
  图 8-3 曲线与读数、图 3-1 默认值与 g 滑块联动、sources.html 45 卡片、S38 archived 文案、术语表 ≥74 行。
  截图存 /tmp/opencode/lab-optimizer/shot-*.png（验证产物，不入库）。
- 端口 8104 冒烟测试：10 个 URL 全部 200；服务用后已停（无残留后台进程）。

### 9.3 错误修正记录

1. **8.5/练习 8-5 的 n 约定**（第 1 轮内容错误）：n 为每处理器数据量而非系统总量；旧答案
   12726/12612/252/138 μs 的带宽项被高估 p 倍，修正为 323/209/128/14 μs。
   依据：[S38] §4.1/§4.5、[S39] §2/§4 原文（见 docs/research-notes.md §9.1）。
2. **bsp-viz fmtT 单位错误**（本轮引入、当轮修复）：2050 μs 曾被显示为「2.05 s」（1000 μs = 1 ms 而非 1 s）；
   改为 ≥10000 μs 显示 ms、其余 μs，并加图例行（细段名称不再只靠悬停）。
3. **ch08 练习 8-5 HTML 标签错误**（本轮引入、当轮修复）：`</div>` 应为 `</p>`（引用扫描的标签平衡检查发现）。
4. 第 1 轮报告「观察两条成本曲线交叉」表述不精确：α-β 模型内环形与递归加倍曲线只在 p=2 重合、
   此后分岔（带宽项相同，延迟项 2log₂p·α ≤ 2(p−1)α），不存在交叉点；图 8-2/8-3 与读法按真实数学
   呈现为「分岔」，并注明大消息选环形的模型外理由（争用/拓扑）。

## 10. 第五轮（lab-optimizer 第 3 轮）深化优化与浏览器级回归门禁（2026-12-30）

### 10.1 变更清单（文件级）

| 文件 | 变更 |
| --- | --- |
| `scripts/test-allreduce.cjs` | **新增（收编入库）**：图 8-2 追踪构造器 28 项离线断言（原 /tmp/opencode/lab-optimizer/test-allreduce.cjs，绝对路径改相对 __dirname） |
| `scripts/test-pram.cjs` | **新增**：图 3-1 PRAM 轮语义追踪构造器 18 项断言（前缀和终态、快照语义、EREW/CREW/CRCW 各变体合法性、COMMON 失败、ARBITRARY/PRIORITY 胜者、步数） |
| `scripts/browser-regression.cjs` | **新增（收编入库）**：双视口浏览器回归（原 pwtest/browser-test.cjs 改造）：54 项断言 + 控制台 0 错误 + 双视口无横向溢出；playwright-core 多路径解析与浏览器 executablePath 回退；服务轮询 + 硬超时保险；截图自动写 preview/viz-*.png |
| `assets/js/viz/pram-viz.js` | **新增**：图 3-1 PRAM 轮语义图解（同步步/读快照/写裁决；扫描 + 认领两场景 × 五变体；追踪构造器挂 PC.pram 可离线复验） |
| `pages/ch03-models.html` | 3.2 节末加图 3-1 挂载与引导段；3.3 节末加回指句；BSP 引导段图号 3-1→3-2；脚本加载与初始化同步 |
| `assets/js/viz/bsp-viz.js` | 图号 3-1→3-2（头部注释、viz-no、footnote） |
| `pages/ch08-machine.html` | 8.5 拓扑表新增「对分宽度（链接数）」列：超立方体 p/2、环面 2√p（k×k、k 偶）、Dragonfly 定性；对分带宽段落补具体数值、口径换算（4√p 单向通道 = 2√p 双向链接）与固定线对分成本模型说明；引用块 +S46/S47 |
| `data/sources.js` | **新增 S46**（Dally & Towles 教材：§3.1.3/§3.5 表 3.4/式 5.1-5.2/第 1 章史述，经全文 PDF 副本逐字核对）、**S47**（Wikipedia Bisection bandwidth，二手交叉印证）；头部注释更新 |
| `README.md` | 「自动验收」改为三层门禁（33 + 28 + 18 + 浏览器 54）；目录结构行更新（ch03/ch08 图解、scripts、preview/viz-*.png、viz 模块数 12→15、来源 45→47）；阶段 8 记录；已知遗留第 3 条更新 |
| `docs/research-notes.md` | 新增第十节（对分带宽核实过程与手工复核、PRAM 语义核实、图位置径正、脚本收编、计数） |
| `preview/viz-*.png` | **新增 8 张**：图 3-1/3-2/8-2/8-3 双视口（viz-cost 移动补拍）——由 browser-regression.cjs 每次运行自动刷新 |

未触碰：`scripts/verify.mjs`（33 项口径不变）、`data/algorithms.js`、`data/glossary.js`（74 条不变）、其余页面。

### 10.2 复验结果（全部通过）

- `node scripts/verify.mjs`：33/33。
- `node scripts/test-allreduce.cjs`：28/28。
- `node scripts/test-pram.cjs`：18/18。
- `node --check`：pram-viz.js、bsp-viz.js、sources.js 及全部脚本通过。
- 引用扫描（12 页）：715 条引用 0 缺失；47 来源、74 术语；div/details/table/ul/ol 平衡。
- 浏览器回归（playwright-core + 缓存 chromium headless shell，LD_LIBRARY_PATH 复用既有库目录）：
  **54 项断言通过、控制台/页面错误 0**；双视口 1280×900 / 390×844 遍历全部 12 页；
  横向溢出检查（scrollWidth ≤ clientWidth + 1px）双视口全过；
  图 3-1 断言覆盖：默认 CREW 扫描 5 步、两阶段可见、EREW 切换标非法、认领场景 PRIORITY 胜者 P0；
  图 3-2/8-2/8-3 断言沿用第 2 轮口径（默认值、滑块联动、模式切换、汇总步、曲线数、读数芯片）。
- 截图：preview/viz-{pram,bsp,allreduce}-{desktop,mobile}.png + viz-cost-{desktop,mobile}.png（8 张，随回归刷新）。
- 端口 8104：服务由脚本自管（finally + 硬超时双保险），运行后确认端口空闲、无残留 chrome/http.server 进程。

### 10.3 修正与径正记录

1. **图位置径正（对第 2 轮报告）**：第 2 轮建议「第 9 章 PRAM 轮语义动画」——PRAM 轮语义定义在
   第 3 章 3.2/3.3，第 9 章无该题材；动画落第 3 章（图 3-1），第 9 章「无图解」为另一独立遗留。
   详见 docs/research-notes.md §10.3。
2. **图编号顺延**：原图 3-1（BSP）→ 图 3-2（文档顺序编号惯例）；README 阶段 7 记录保留历史编号原文，
   阶段 8 记录说明顺延。
3. **开发期自查 bug（当轮修复）**：pram-viz 扫描轮曾把 memBefore 误记为轮后状态（快照语义断言抓出）；
   修复后快照断言全过。另有一处测试预期错误当轮纠正：Hillis–Steele 最后一轮（步长 n/2）本就不存在
   并发访问，EREW 下该轮不标非法是正确行为（图 3-1 汇总文字如实说明）。
4. **来源计数同步**：README/脚本断言中 45 → 47（S46/S47 入库当轮同步）。

## 11. 第 4 轮优化（lab-optimizer 第 4 轮，2026-12-31）：键盘/减少动效断言、双轨读数、图 9-1、preview 清理

### 11.1 变更清单

1. `scripts/browser-regression.cjs`：54 → **80 项断言**。新增四组：
   - 键盘（12 项）：点击面板标题后焦点入面板；←/→ 步进与回退；End/Home 首尾；r 重置；
     空格播放（按钮 ⏸ 暂停 + 立即步进）；0.5× 速度下 400ms 内无第二步（间隔 2400ms，时序确定性）；
     空格暂停（按钮 ▶ 播放 + 进度冻结）；守卫断言（滑块聚焦时方向键调 n 而不驱动面板）。
   - 减少动效（6 项）：默认关（no-preference 显式模拟）；勾选 → body.reduced-motion 且
     PC.reducedMotion() 为 true；localStorage pc-reduced-motion=1；重载持久化且复选框同步；
     取消写回 0；独立上下文 reducedMotion=reduce → 加载自动开启（prefers-reduced-motion 路径）。
   - 图 8-2 双轨读数（4 项）：环形 RS 轮 1 与递归加倍 RS 轮 1 的消息轨/字节轨/延迟项/带宽项/成本，
     期望值全部从 α-β 模型独立推导（环形 p=4,n=1000,α=1,β=0.1：4 条/250 字/1 μs/25 μs/26 μs；
     rd：4 条/500 字/1 μs/50 μs/51 μs）。
   - 图 9-1 状态板（3 项）：已渲染；三档计数 8/4/2；与 9.4 表交叉核对（已知 8 + 开放 4 = 表 12 行）。
   - 其余：ch09 纳入移动端溢出抽查（+1 项）；测试端口 8104 → **8101**（环境变量 PC_REG_PORT 可覆盖；
     8102/8084 为其他服务常驻，脚本头注已声明勿占）；新增 panelShot 截图助手（见 11.3）。
2. `assets/js/viz/allreduce-viz.js`：图 8-2 统计条改双轨读数——新增「消息轨 · 累计消息」「字节轨 ·
   累计字数/处理器」「延迟项（轮次×α）」「带宽项（字数×β）」四芯片（原「累计消息」「累计字数/处理器」
   拆轨并补成本分解），芯片支持 title 悬停说明计数口径；footnote 与第 8 章引导段同步说明双轨读法。
   **另修复递归加倍 init 步渲染空指针**：render 的 else 分支对非 rs 相一律读 `d.info.words`，而 init 步
   `info` 为 null（r3 的测试流从未渲染 rd 的 init 步，故未暴露；本轮 rd 双轨断言首次触达即抓出，
   PAGEERROR ×2：select 触发 input+change 双重建）。修复为按相分支，init 相显示初始状态说明。
3. `assets/js/stepper.js`：统计芯片支持可选 `title`（悬停提示），双轨读数芯片的计数口径说明挂此。
4. `pages/ch09-advanced.html` + `assets/css/viz.css`：9.4 表后新增**图 9-1 三档静态状态板**
   （已知 8 / 开放 4 / 二手标记 2；数据与 9.4 表逐行一致，无动画；≤760px 单列）。
5. `data/sources.js`：S38/S39 note 补「S37 公式另经 Wikipedia/Springer 交叉印证（与第 1 轮一致）」
   指引，免后续轮次重复检索；头部注释补第 4 轮记录。来源状态与条目数不变（47 条）。
6. `preview/`：清理早期 14 张截图（ch01-reduce…mobile-ch09-table），仅留 viz-*.png 维护产物；
   新增 viz-ch09-status.png（图 9-1 桌面截图，回归脚本刷新）。**径正**：任务书与 r3 报告记「13 张」，
   实数 14 张（ls 清点）。
7. `README.md`：自动验收第 3 层计数 54→80 与覆盖说明、preview 目录行、阶段 9 记录、已知遗留 1/3 更新。

### 11.2 复验结果（2026-12-31，全部当日）

- `node scripts/verify.mjs`：33/33；`node scripts/test-allreduce.cjs`：28/28；`node scripts/test-pram.cjs`：18/18。
- `node --check`：browser-regression.cjs、allreduce-viz.js、stepper.js、sources.js 通过。
- `node scripts/browser-regression.cjs`（端口 8101）：**80/80、控制台/页面错误 0**；
  双视口横向溢出全过（含 ch09 移动端）；9 张截图刷新（viz-* ×8 + viz-ch09-status）。
- 目检：viz-ch09-status（桌面三列/移动单列均干净）、viz-allreduce-desktop/mobile（双轨芯片入档、
  标题行完整——顶栏伪影已消除）、viz-allreduce 汇总步数字独立复核（p=4,n=1000：环形 156 μs、
  递归加倍 154 μs、带宽项同 150 μs、延迟差 2 μs，与公式一致）。
- 收尾：8101 空闲、无 chrome/http.server 残留进程。

### 11.3 截图伪影修复（r3 遗留第 2 条下半）

r3 记录的「移动端面板截图 sticky 顶栏遮挡」根因：高于视口的面板 Playwright 会顶对齐元素，sticky 顶栏
必然盖住面板标题行；且全站 `scroll-behavior: smooth` 使脚本化滚动异步、等待不足时截图时机错乱。
修复：panelShot 助手在捕获期间 `visibility:hidden` 顶栏（保持布局、面板不移动），截后恢复；
9 张面板级截图均经此路径，目检标题行完整。Lighthouse 本机无环境，登记从缺（沿 r3）。

## 12. 第 5 轮优化（lab-optimizer 第 5 轮，2027-01-01）：回归矩阵补全、图 9-1 锚点链、双轨口径可达性

### 12.1 变更清单（文件级）

1. `assets/js/viz/allreduce-viz.js`：图 8-2 footnote 末尾的「悬停芯片可见计数口径」改为**常驻口径小字**
   （消息轨 = 全系统累计单向消息、每轮每处理器 1 条；字节轨 = 每处理器累计发出字数及其逐轮形态）——
   消除触屏无悬停时口径仅悬停可达的缺口（r4 遗留第 4 条）。无新增事实（口径文本复制自芯片 title）。
2. `pages/ch09-advanced.html`：图 9-1 三档状态板**每条新增一行锚点链**（`.sb-nav`，14 条 23 锚），
   跳转到本站展开该结论的章节/小节；sb-note 补一句锚点链说明。数据与计数口径不变（8/4/2）。
3. `assets/css/viz.css`：新增 `.sb-nav` 两条样式（行距 + 链接 nowrap），其余不变。
4. `scripts/browser-regression.cjs`：**80 → 92 项断言**。新增五组：第二面板键盘抽样 5 项
   （图 3-1 PRAM ←/→/Home/End，验证全局键盘处理器与面板无关）；移动端抽样 4 项
   （390×844 空格播放/暂停 2 + 减少动效持久化 2）；图 9-1 锚点链 2 项（14 条目导航链 + 23 锚全解析，
   跨页锚以 fs 读目标文件核对 `id=`）；双轨口径 footnote 常驻 1 项。头部注释补 r5 覆盖说明；顶部补 `fs` require。
5. `README.md`：第 3 层计数 80→92 与覆盖说明；阶段 10 记录。

### 12.2 复验结果（2027-01-01，全部当日）

- `node scripts/verify.mjs`：33/33；`node scripts/test-allreduce.cjs`：28/28；`node scripts/test-pram.cjs`：18/18。
- `node --check`：browser-regression.cjs、allreduce-viz.js 通过。
- `node scripts/browser-regression.cjs`（端口 8101，输出重定向 /tmp/reg5-par.log 后 tail）：
  **92/92、控制台/页面错误 0**；双视口横向溢出全过（含 ch09 移动端——锚点链未引入溢出）；
  9 张截图刷新（viz-* ×8 + viz-ch09-status，目检锚点链行排版干净）。
- 收尾：8101 空闲、`ps` 复核无 chrome/http.server 残留；8102/8084 未触碰。

### 12.3 图 9-1 锚点映射核对表（写前逐条核对章节行号区间）

| 条目 | 锚点目标 | 核对依据（目标文本所在章节） |
| --- | --- | --- |
| 扫描/归并/链表排名/树收缩 ∈ NC | ch04#sec-4-3 · ch05#sec-5-2 · ch06#sec-6-1 · ch06#sec-6-3 | 4.3 scan 两算法、5.2 归并排序、6.1 指针跳跃排名、6.3 树上计算/Euler tour |
| MIS ∈ NC | ch06#sec-6-5 · #sec-9-1 | 6.5 随机化 MIS（算法本体）、9.1 去随机化辨析 |
| 工作高效确定性 MIS | #sec-9-1 | 9.1「工作高效确定性 MIS 已解决（近期）」段 |
| 无向连通性 ∈ NC² | ch06#sec-6-4 · #sec-9-1 | 6.4 分层 BFS 与连通分量、9.1 反复平方段 |
| 分布式确定性 MIS | #sec-9-1 | 9.1「分布式模型另算」段 |
| 连通分量、MIS ∈ RNC | ch06#sec-6-4 · ch06#sec-6-5 · #sec-9-3 | 6.4/6.5 算法本体、9.3 RNC 定义与误差约定 |
| 最优调度 NP-hard | ch02#sec-2-3 | 2.3「求最少步数的调度本身是 NP-hard」段（行 73，§2.3 区间 66–79） |
| n 位乘法下界 | ch03#sec-3-6 | 3.6「模型给了下界，不只是上界」段（行 123，§3.6 区间 107–127） |
| 整数排序最优开放 | ch04#sec-4-4 | 4.4 基数排序段「仍是开放问题」（行 85，§4.4 区间 81–90）；ch05 未讨论该开放问题，故不指 ch05 |
| BFS 树开放 | ch06#sec-6-3 · ch06#sec-6-4 | 6.3 开放标记段（行 69「本章三个未解/开放标记之一」）、6.4 分层 BFS（距离/层结构本体） |
| 传递闭包瓶颈 | #sec-9-1 | 9.1「仍开放的是传递闭包瓶颈」段 |
| NC = P / RNC = NC | #sec-9-2 · #sec-9-3 | 9.2 P 完全与 NC=P、9.3 RNC = NC 开放 |
| CVP 是 P 完全（二手） | #sec-9-2 | 9.2「标记：未直接核实的书目」callout |
| NC = P 领域公认判断（二手） | #sec-9-4 | 9.4 表 NC = P 行行内注 |

回归断言对全部 23 锚做机器核对（页内锚查 DOM、跨页锚读文件），与上表互为人工/自动双重验证。
