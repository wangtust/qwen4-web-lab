# 并行计算理论与算法 · 中文交互课程

一个**纯静态**的中文交互式教学网站：面向已学过数据结构、递归、渐近分析与计算机组成的读者，
以「哪些操作可以同时做 / 最少要经过多少轮 / 实际机器还要付出什么代价」为主线，
讲并行算法的工作量 W、跨度 S、复杂度推导与机器成本。

全部图解由**同一份算法状态**实时生成（计算与渲染分离），允许修改输入、逐步验证；
不是预制动画。站点**离线可用**：无外部依赖、无 CDN、无构建步骤。

## 快速开始

```bash
# 方式一：本地 HTTP 服务（推荐，验证所用方式）
python3 -m http.server 8321 --bind 127.0.0.1
# 然后浏览器打开 http://127.0.0.1:8321/index.html

# 方式二：直接双击打开（file:// 亦可运行；数据用 .js 而非 .json 以保证离线加载）
open index.html
```

无构建工具、无依赖安装。若需任意静态服务器替代（如 `npx serve`、`php -S`），效果相同。

## 自动验收（三层门禁）

```bash
# 第 1 层：算法层回归（33 项）
node scripts/verify.mjs

# 第 2 层：图解追踪构造器正确性（离线 node，无浏览器依赖）
node scripts/test-allreduce.cjs   # 图 8-2 allreduce 环形/递归加倍：28 项
node scripts/test-pram.cjs        # 图 3-1 PRAM 轮语义（快照/冲突裁决）：18 项

# 第 3 层：浏览器级回归（80 项断言 + 控制台 0 错误 + 双视口无横向溢出；
#          需 playwright-core 与缓存 chromium，见脚本头部注释；截图写 preview/viz-*.png）
#          覆盖：双视口遍历 12 页、关键交互（图 3-1/3-2/8-2/8-3）、键盘步进与播放暂停、
#          减少动效开关与 prefers-reduced-motion、图 8-2 双轨读数、图 9-1 状态板计数
export LD_LIBRARY_PATH=/tmp/opencode/shot/libs/usr/lib/x86_64-linux-gnu:$LD_LIBRARY_PATH
export NODE_PATH=/tmp/opencode/shot/node_modules
node scripts/browser-regression.cjs   # 测试端口默认 8101，可用 PC_REG_PORT 覆盖
```

三层全部通过才算回归干净；改动 `assets/js/**` 或页面后至少重跑第 1、2 层，
改动交互/布局后重跑全部三层。

### 第 1 层覆盖（scripts/verify.mjs，33 项）

对照顺序/朴素实现校验全部算法模块：

| 类别 | 检查内容 |
| --- | --- |
| 扫描 | Hillis–Steele 与 Blelloch 对照顺序扫描：n = 0…1000（含空、单元素、非二次幂）；加法与字符串连接（非交换结合运算）；工作量公式 m·log m−(m−1) 与 2m−2；跨度 log m 与 2 log m；任务书示例 [3,1,4,1,5] → 排他 [0,3,4,8,9]、包容 [3,4,8,9,14] |
| 归约 | 树形归约 = 顺序求和（n = 0…33）；W = n−1、S = ⌈log₂ n |
| 压缩/划分 | filter = 顺序 Array.filter（8 种谓词 × n = 0…64，含重复值的稳定性显式检查）；partition 左/右段稳定（200 组随机） |
| 归并/排序 | 并行与顺序归并 = 排序后合并（67 组，含空侧、相等元素）；顺序归并稳定性（自定义比较器）；双调网络 = 正确排序（n = 4/8/16 × 10 组）；同层比较器下标互斥 |
| 链表 | 指针跳跃排名 = 顺序遍历（80 组随机链）；轮数 = ⌈log₂ n；环/分叉输入被拒绝；异步反例确实产生错误排名 |
| 图 | BFS 距离/父节点 = 顺序 BFS（20 图 × 全起点枚举）；路径 vs 星形轮数对比；连通分量 = 并查集（30 图）；MIS 独立性+极大性（5 图 × 5 种子 + 15 随机图 × 2 种子）；固定种子可复现 |
| 调度 | 贪心调度依赖重放（5 DAG × 5 个 p）：任务恰执行一次、前驱先于后继、就绪集复算一致；下界/上界/2-近似成立；环被拒绝；工作窃取全叶完成、轮数 ≥ W/p、种子可复现；丢失更新三模式终值 2/4/4 |
| 矩阵乘 | 成本模型公式（消息 = nb²(1+p)、无复用元素 = 2n³/b）与逐轮计数；非法配置被拒绝 |

## 目录结构

```
index.html                  首页：学习路径、章节地图、算法索引、符号速查
README.md                   本文件
TASK.md                     原始任务书（保留，未改动）
pages/
  ch01-parallelism.html     1 并行性从哪里来        （图解：串行 vs 树形归约）
  ch02-limits.html          2 性能边界              （图解：DAG 与处理器调度、加速比计算器）
  ch03-models.html          3 计算模型              （图解：PRAM 轮语义、BSP 超步；模型 × 操作成本对照表）
  ch04-primitives.html      4 并行基本操作          （图解：Hillis–Steele vs Blelloch 扫描、稳定压缩与划分）
  ch05-sorting.html         5 分治与排序            （图解：并行归并与双调排序网络）
  ch06-graphs.html          6 指针、树和图          （图解：指针跳跃、BFS 与连通分量、随机化 MIS）
  ch07-scheduling.html      7 调度与正确性          （图解：工作窃取、丢失更新）
  ch08-machine.html         8 通信与机器成本        （图解：分块矩阵乘与通信、allreduce 轮次与成本曲线）
  ch09-advanced.html        9 进阶专题              （已知/开放清单）
  glossary.html             符号与术语表（中英对照）
  sources.html              资料来源（含核实状态）
assets/css/main.css         设计系统（制图蓝图风格）
assets/css/viz.css          图解组件样式
assets/js/site.js           共享：导航、引用浮注、术语浮窗、练习判定、减少动效
assets/js/stepper.js        图解步进框架（上一步/下一步/重置/播放/键盘/减少动效）
assets/js/viz/shared.js     图解渲染原语（数组行、时间线、DAG/图 SVG）
assets/js/viz/*.js          各图解的渲染层（15 个模块）
assets/js/algorithms/*.js   算法逻辑层（8 个纯计算模块，浏览器/Node 双环境）
data/sources.js             来源数据（47 条，含核实状态）
data/glossary.js            术语与符号数据
data/algorithms.js          首页算法索引数据
docs/design.md              设计决策记录
docs/research-notes.md      研究原始记录（链接核实、结论核对、缺口）
docs/verification.md        验收报告（自动检查 + 浏览器检查）
scripts/                    验收脚本：verify.mjs（33 项）/ test-allreduce.cjs（28 项）/ test-pram.cjs（18 项）/ browser-regression.cjs（浏览器回归，见「自动验收」）
preview/                    Playwright 截图（验证产物）：仅保留 viz-*.png（早期 14 张截图已于第 4 轮优化清理），由 browser-regression.cjs 刷新
```

## 图解交互约定（全站统一）

- 传输条：◀ 上一步 / 下一步 ▶ / ↺ 重置 / ▶ 播放（可暂停）/ 速度 0.5×–4× / 进度条。
- 键盘（焦点在图解内或最近交互过图解时）：`←` `→` 步进，`空格` 播放/暂停，`R` 重置，`Home`/`End` 首尾。
- 减少动态效果：顶栏开关 + 跟随 `prefers-reduced-motion`；开启后所有过渡动画即时完成。
- 每一步同时呈现：图解、伪代码高亮行、本轮解释、状态表、统计条——五者来自同一步状态。
- 输入控件（数组、处理器数、种子、块大小…）修改后自动重建 trace 并回到第 1 步。

## 进度与已验证范围

- [x] 阶段 1：首页 + 第 2 章（性能模型）+ 第 4 章扫描图解；本地服务预览通过。
- [x] 阶段 2：全部 9 章 + 术语表 + 资料来源页；12 个图解模块全部接入。
- [x] 阶段 3：自动验收 33/33 通过（`node scripts/verify.mjs`；含第二轮审校追加的 CC 轮数与粒度一致性断言）。
- [x] 阶段 4：浏览器验收（Playwright）：桌面 1440px 与移动 390px 布局、键盘操作、
      控制台零错误、内部链接全通、公式与状态表渲染——详见 `docs/verification.md`。
- [x] 阶段 5（第二轮质量审校）：修正第 9 章「确定性 MIS / 无向连通性开放」的错误陈述
      （二者均已在 NC；工作高效确定性 MIS 于 2025/2026 解决、分布式版于 2020 解决）；
      区分 NC / 工作高效 / 分布式模型；复核整数排序（字长前提）、BFS（树 vs 距离）、
      RNC 误差定义（约定不统一）；第 7 章 Cilk 窃取语义按 Cilk-5/Blumofe–Leiserson/OCW L13
      原文重写（底端 push/pop、顶端偷单个最旧 continuation、fast/slow clone），
      粒度练习与模拟实测数字对齐；第 5 章 Cole 1988 修正为 CREW、n 处理器；
      第 6 章 CC 教学版轮数改为实测陈述；新增来源 S26–S36；重跑自动验证与双视口 Playwright。
- [x] 阶段 6（第三轮内容增补，2026-12-26）：第 3 章新增 3.5 节 BSP 桥接模型
      （Valiant 1990：超步、h-关系、成本公式 W + H·g + S·l）与练习 3-4，对照表/目录/小结同步更新；
      第 8 章新增 8.5 节互连拓扑与集合通信（allreduce 环形 vs 递归加倍的成本公式、
      带宽最优性、超立方体/环面/Dragonfly 对照、GPU warp 级原语）与练习 8-5；
      第 7 章 7.5 新增内存一致性模型 callout（SC / TSO / release-acquire）；
      修正 index.html 与 README 中「31 项检查」的过时数字（实为 33 项）与术语表 NC 条目错别字；
      新增来源 S37–S44（逐条标注核实状态）与术语 11 条；
      重跑 verify.mjs（33/33）与内部链接/资源扫描（见 docs/verification.md 第 8 节）。
- [x] 阶段 7（第 2 轮深化优化，2026-12-30）：第 8 章 8.5 新增图 8-2 allreduce 轮次步进图解
      （环形/递归加倍逐轮动画 + 块覆盖表，复用 stepper 框架与网格原语；追踪构造器经 28 项离线正确性断言）
      与图 8-3 成本曲线计算器（与 2.8 节加速比计算器同构）；第 3 章 3.5 新增图 3-1 BSP 超步图解
      （本地计算→通信→屏障时间线 + 各项占比，默认值 = 练习 3-4）；
      **修正 8.5 节 allreduce 成本公式的 n 约定与练习 8-5 数字**（n = 每处理器数据量而非系统总量；
      依据 Thakur 2005 §4.1/§4.5 与 Patarasuk–Yuan §2/§4 原文逐行核对：S38 经 Wayback 快照取得全文，
      状态 excerpt→archived；S39 全文复核）；第 9 章新增 9.5「教学新资料」小节
      （CMU 15-852 Spring 2026 与 15-418/618 Spring 2026，链接 2026-12-30 实测 200；新增来源 S45）；
      重跑 verify.mjs（33/33）、引用扫描（679 条 0 缺失）与双视口浏览器回归（23 项断言、控制台 0 错误，
      见 docs/verification.md 第 9 节）。
- [x] 阶段 8（第 3 轮深化优化，2026-12-30）：第 3 章 3.2 新增图 3-1 PRAM 轮语义图解
      （同步步/读快照/写裁决；扫描与认领两场景 × EREW/CREW/CRCW 五变体；追踪构造器经 18 项离线断言）；
      原图 3-1 BSP 超步图解顺延为图 3-2（按文档顺序编号）。第 8 章 8.5 拓扑表新增对分宽度列：
      超立方体 p/2 条链接、二维环面 2√p 条（k×k、k 偶）——数值经 Dally & Towles 教材全文核对
      （式 5.1/5.2、§3.5 与表 3.4；新增来源 S46）并以维基百科条目交叉印证（新增来源 S47）。
      验收脚本收编入库：scripts/test-allreduce.cjs（28 项）、scripts/test-pram.cjs（18 项）、
      scripts/browser-regression.cjs（双视口 54 项断言 + 控制台 0 错误 + 无横向溢出，
      截图自动刷新 preview/viz-*.png）——「33 + 28 + 18 + 浏览器回归」成为可重复门禁（见 docs/verification.md 第 10 节）。
- [x] 阶段 9（第 4 轮优化，2026-12-31）：浏览器回归扩至 80 项——新增键盘断言（←/→ 步进、Home/End/r、
      空格播放暂停、0.5× 时序确定性、表单控件聚焦守卫）、减少动效断言（顶栏开关 → body.reduced-motion +
      PC.reducedMotion() + localStorage 持久化 + 系统级 prefers-reduced-motion 模拟）、
      图 8-2 双轨读数断言（消息轨/字节轨芯片与延迟项/带宽项数值，期望值独立推导）、
      图 9-1 状态板断言（8/4/2 计数与 9.4 表 12 行交叉核对）；测试端口改 8101（PC_REG_PORT 可覆盖）。
      第 8 章图 8-2 统计条改双轨读数（消息轨 → 延迟项、字节轨 → 带宽项，悬停看计数口径）；
      第 9 章 9.4 新增图 9-1「已知/开放/二手」三档静态状态板（数据与表一致，无动画）；
      修复递归加倍 init 步渲染空指针（d.info 为 null 时读 .words，r3 测试流从未触达、本轮新断言抓出）；
      截图伪影修复（面板截图期间临时隐藏 sticky 顶栏，r3 遗留的遮挡问题消除）；
      preview/ 早期 14 张截图清理（仅留 viz-*.png；任务书与原报告记 13 张，实为 14 张，径正）；
      sources.js S38/S39 note 补 S37 公式交叉印证指引（免后续轮次重复检索）。
      见 docs/verification.md 第 11 节。
- 引用核实：47 条来源逐条记录；任务书给出的 5 个入口中 2 个原链接已 404，
  经 Wayback 存档副本核实（见 `pages/sources.html` 与 `docs/research-notes.md`）。

## 已知遗留

1. `preview/` 内截图为验证产物，随仓库保留仅供核对，可安全删除（第 4 轮优化已清理早期 14 张，仅留 viz-*.png 维护产物）。
2. 工作窃取模拟为教学化简版（每线程每轮至多 1 单位工作、窃取 = 从顶端取一个任务、无 fast/slow clone、无底端无锁优化）；
   真实 Cilk 语义（底端 push/pop、顶端偷最旧 continuation 单帧、slow clone 转换）见正文 7.2 与 [S4, S35, S36]。
3. 第 3 章已有 PRAM 轮语义（图 3-1）与 BSP 超步（图 3-2）图解、第 8 章已有 allreduce 轮次与成本曲线图解（图 8-2/8-3）、
   第 9 章已有图 9-1 三档静态状态板（第 4 轮优化补）；第 9 章仍无交互图解（内容为已知/开放清单，
   静态状态板已覆盖其可视化需求，暂不做动画）。
4. 浮点舍入演示为文字+练习（图 4-1 的运算切换演示结合律而非舍入）；如需要可加 Kahan 对照面板。
