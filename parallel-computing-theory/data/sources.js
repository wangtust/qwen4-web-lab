/* 资料来源记录（data/sources.js）
 * 用途：全站引用数据。pages/sources.html 在运行时渲染本文件。
 * 说明：
 *  - “查阅日期”均为 2026-12-24（本次建站研究日期）；第三轮增补条目（S37–S44）为 2026-12-26；
 *    第四轮（2026-12-30）复核：S38 经 Wayback 快照取得全文并逐行核对（excerpt→archived），
 *    S39 全文复核（ok）；S37（Valiant 1990）本轮再尝试获取原文未成（ACM 订阅/无开放镜像），维持 excerpt。
 *    第 4 轮优化（2026-12-31）：S38/S39 note 补「S37 公式另经 Wikipedia/Springer 交叉印证」指引，
 *    免后续轮次重复检索；来源状态与条目数均无变化（47 条）。
 *    第五轮（2026-12-30，lab-optimizer 第 3 轮）：新增 S46/S47（对分带宽数值来源，8.5 拓扑表）。
 *  - status 字段记录链接核实结果：ok = 直接可访问；archived = 原链接已 404，
 *    经 Wayback Machine 存档副本核实内容；secondary = 原始文献未直接下载，
 *    经由可访问的二手来源（如讲义参考文献表）核对书目信息。
 *  - 版权：课程讲义与论文仅引用书目与结论，不随站分发原文；
 *    本站正文为中文自行推导改写，图解与代码均为自制。
 *    MIT OCW 页面标注 CC BY-NC-SA 4.0（站点级许可），仅引用不转载。
 * 为什么用 .js 而不是 .json：保证 file:// 离线双击打开时也能加载（fetch 在
 * 部分浏览器对本地 JSON 有跨域限制）。
 */
window.PC_SOURCES = [
  {
    id: "S1",
    title: "CMU 15-852 Parallel and Concurrent Algorithms（课程大纲与阅读清单）",
    authors: "Guy E. Blelloch（授课）",
    venue: "Carnegie Mellon University · 15-852 · Spring 2024 · Schedule and Readings",
    url: "https://www.cs.cmu.edu/~guyb/paralg/sched.html",
    accessDate: "2026-12-24",
    status: "ok",
    usedFor: [
      "第 3 章：模型与基本操作的课程脉络",
      "第 6 章：BFS、连通分量、MIS 的延伸阅读（Luby86、ShunDhulipalaBlelloch14 等）",
      "第 7 章：工作窃取的延伸阅读（AroraBlumofePlaxton01）",
      "第 4/5 章：归并、排序、压缩的原始论文清单（Valiant75、ShiloachVishkin81、Cole88）"
    ],
    note: "任务书指定入口之一。页面本身为课程时间表，其阅读清单用于追溯原始论文。"
  },
  {
    id: "S2",
    title: "Introduction to Parallel Algorithms (DRAFT)（15-852 课程讲义）",
    authors: "Guy E. Blelloch, Laxman Dhulipala, Yihan Sun",
    venue: "Carnegie Mellon University · 15-852 课程讲义 · 2026-02-01 草稿 · 共 59 页",
    url: "https://www.cs.cmu.edu/~guyb/paralg/parallel.pdf",
    accessDate: "2026-12-24",
    status: "ok",
    usedFor: [
      "第 1/2 章：工作量、跨度、平均并行度 W/S（§1）",
      "第 2 章：观察 8.1 下界 max(w/p, d)；定理 8.1 贪心调度上界 w/p + d 及 2-近似性质（§8.4, p.54）",
      "第 2 章：定理 8.3 工作窃取高概率界 w/p + O(d + log(1/ε))，概率 1−ε（§8.5, p.56）",
      "第 3 章：MP-RAM 与 fork/join、parfor、|| 语义，竞争与线性化（§2, p.5-7）；PRAM 同步模型与 EW/ACW/PCW 写规则（§8.1, p.52-53）",
      "第 4 章：递归扫描 scanUp/scanDown，O(n) 工作、O(log n) 跨度、不要求交换律（§4.1, p.12-14）；filter/flatten 稳定压缩（§4.2, p.15）",
      "第 4/5 章：归并 Bound 4.1（二分图模型 O(n) 工作、O(log n) 跨度；MP-RAM O(log log n)）（§4.4, p.17-18）",
      "第 5 章：归并排序 O(n log n) 工作、O(log² n) 跨度（二分图模型）（§5.1, p.20-21）；随机化快排期望工作 O(n log n)、高概率跨度 O(log² n)（§5.2, p.21-23，Chernoff 界定理 5.1）",
      "第 4/9 章：计数/基数排序稳定性与开放问题「[0:n^c] 整数能否 O(n) 工作、多对数跨度排序」（§5.4, p.23-24）",
      "第 6 章：并行 BFS O(m) 工作、O(diam·log n) 深度（TS-MP-RAM）；「一般图上 polylog 深度 BFS 树仍属未解」（§6.2, p.26-27）；Luby MIS 算法与定理 6.2「每轮期望移除至少一半边」、Markov 界推出 w.h.p. O(log m) 轮（§6.6, p.32-35）",
      "第 7 章：最优调度为 NP-hard（引 Ullman75）（§8.3, p.53-54）"
    ],
    note: "任务书入口之一（sched.html 所属课程的配套讲义）。已下载 PDF 并逐节核对上述定理编号与页码；正文引用时以本文档编号为准。"
  },
  {
    id: "S3",
    title: "15-210 第 2 章 Parallelism（工作量、跨度与并行时间）",
    authors: "Umut A. Acar, Guy E. Blelloch 等（15-210 课程材料）",
    venue: "Carnegie Mellon University · 15-210 Parallel and Sequential Data Structures and Algorithms · 课程章节 parallelism.pdf · 共 6 页",
    url: "https://www.cs.cmu.edu/~15210/algobook/introduction/parallelism.pdf",
    accessDate: "2026-12-24",
    status: "archived",
    usedFor: [
      "第 1 章：工作量与跨度定义（Def 2.1：顺序组合 W=1+W1+W2, S=1+S1+S2；并行组合 S=1+max(S1,S2)）",
      "第 2 章：贪心调度上界 W/P + S（Ex 2.7 煮蛋例子）；T_p ≥ max(W/p, S) 的直观（Ex 2.7 及 §3 平行时间）",
      "第 2 章：工作效率定义（Def 2.2）与「先减工作、再降跨度」的设计原则（§3.2）",
      "第 2 章：并行归并排序 W=O(n lg n)、S=O(lg² n)（Ex 2.8）及扩展器分析（Ex 2.8 解答）",
      "第 8 章：32 核服务器实测表（排序 10^7 字符串：2.9s → 0.095s 等）；能耗与工作量成正比、提高主频的能耗代价（Ex 2.1/2.3）"
    ],
    note: "任务书指定入口。原链接于查阅日返回 404，经 Wayback Machine 2025-08-27 存档副本核实全文（web.archive.org/web/20250827042457/…）。引用以原 URL 为准。"
  },
  {
    id: "S4",
    title: "MIT 6.172 Lecture 13: The Cilk Runtime System",
    authors: "Tao B. Schardl（主讲）；课程：Charles Leiserson, Julian Shun",
    venue: "MIT OpenCourseWare · 6.172 Performance Engineering of Software Systems · Fall 2018 · Lecture 13",
    url: "https://ocw.mit.edu/courses/6-172-performance-engineering-of-software-systems-fall-2018/resources/lecture-13-the-cilk-runtime-system/",
    accessDate: "2026-12-24",
    status: "ok",
    usedFor: [
      "第 7 章：Cilk 运行时、work-first 原则（为普通串行执行优化，窃取时付出额外计算）",
      "第 7 章：deque 两端语义（主人底端 push/pop、贼顶端偷单个 continuation；底端乐观无锁 pop）、slides 18/48–50",
      "第 7 章：双端队列、窃取与调度的工程权衡；理论调度保证与运行时实际行为的区别"
    ],
    note: "任务书指定入口。OCW 页面含视频、讲义与文字稿；站点级许可 CC BY-NC-SA 4.0，本站仅引用不转载内容。"
  },
  {
    id: "S5",
    title: "UC Berkeley CS267 Applications of Parallel Computers（课程主页与讲义目录）",
    authors: "Jim Demmel（授课）",
    venue: "UC Berkeley · CS267 · Spring 1996 · 课程主页（含全部讲义链接）",
    url: "https://people.eecs.berkeley.edu/~demmel/cs267/",
    accessDate: "2026-12-24",
    status: "ok",
    usedFor: [
      "第 8 章：存储层次与内存层次下的线性代数内核设计（Lecture 2, 1996-01-18）",
      "第 8 章：并行矩阵乘（Lecture 9 part 2, 1996-02-13）、并行排序（Lecture 18, 1996-03-14）、Poisson 方程 Jacobi/ multigrid（Lectures 15-17）——模板计算与通信开销的课程案例脉络",
      "第 8 章：共享内存多线程（Lecture 6）与消息传递（Lecture 5）两种模型的对照"
    ],
    note: "任务书指定入口。1996 年课程，讲义为 HTML 形式；本机未逐篇下载，引用限于主页可见的讲次标题与日期。"
  },
  {
    id: "S6",
    title: "CMU 15-418/618 Parallel Computer Architecture and Programming（课程时间表）",
    authors: "Todd C. Mowry, Brian Railing 等（授课）",
    venue: "Carnegie Mellon University · 15-418/618 · Spring 2026（2026-12-30 复核仍在开课）与 Spring 2025 / Fall 2024 / Fall 2025 学期",
    url: "https://www.cs.cmu.edu/~418/schedule.html",
    altUrls: [
      "https://www.cs.cmu.edu/afs/cs/academic/class/15418-s25/www/schedule.html",
      "https://www.cs.cmu.edu/afs/cs/academic/class/15418-f24/www/syllabus/syllabus.pdf"
    ],
    accessDate: "2026-12-24",
    status: "archived",
    usedFor: [
      "第 7 章：工作分发与调度（Work distribution and scheduling，2025-01-27 讲）",
      "第 8 章：局部性、通信与竞争（Locality, communication, and contention，2025-01-29 讲）；缓存一致性（Lecture 12/13）；GPU 与 CUDA（Lecture 4）；互连网络（Lecture 10）"
    ],
    note: "任务书指定入口 URL 查阅日返回 404（该路径随学期切换内容；搜索索引显示其当前对应 Fall 2025 时间表，Wayback 2025-10-10 有存档）。已改用 AFS 镜像核实 Spring 2025 时间表与 Fall 2024 教学大纲，讲次名称与日期以镜像为准。2026-12-30 复核：课程主页 https://www.cs.cmu.edu/~418 实测 200，页面标题「15-418/15-618: Parallel Computer Architecture and Programming, Spring 2026」。"
  },
  {
    id: "S7",
    title: "Parallel Algorithms for Shared-Memory Machines（PRAM 分类奠基综述）",
    authors: "Richard M. Karp, Vijaya Ramachandran",
    venue: "Handbook of Theoretical Computer Science, Volume A: Algorithms and Complexity, Chapter 17, pp. 869–941 · Elsevier/MIT Press · 1990",
    url: "https://www.cs.cmu.edu/~guyb/paralg/papers/KarpRamachandran90.pdf",
    accessDate: "2026-12-24",
    status: "ok",
    usedFor: [
      "第 3 章：EREW / CREW / CRCW 定义；CRCW 写冲突规则 COMMON、ARBITRARY、PRIORITY；模型强弱关系（CREW 严格强于 EREW、严格弱于 CRCW）；多项式处理器下 n 位乘法需要 Ω(log n / log log n) 时间"
    ],
    note: "CMU 15-852 论文镜像提供 PDF（guyb/paralg/papers/ 目录）。EREW/CREW/CRCW 为经典术语；S2 讲义 §8.1 使用 EW/ACW/PCW 别称，二者对应关系已在第 3 章说明。"
  },
  {
    id: "S8",
    title: "Data Parallel Algorithms（树形归约与扫描的原始文献）",
    authors: "W. Daniel Hillis, Guy L. Steele, Jr.",
    venue: "Communications of the ACM 29(12):1170–1183 · 1986-12 · DOI 10.1145/7902.7903",
    url: "https://doi.org/10.1145/7902.7903",
    accessDate: "2026-12-24",
    status: "ok",
    usedFor: [
      "第 1 章：树形归约——n 个数求和用 O(log n) 时间（O(n) 处理器），Connection Machine 实测",
      "第 4 章：Hillis–Steele 前缀和（doubling 步长，log n 轮）；工作量为顺序版本的 O(log n) 倍"
    ],
    note: "ACM 页面可访问（摘要与参考可见）；全文需订阅。工作量精确计数 n·log₂n − n + 1 由本站实现逐步计数验证（见 scripts/verify.mjs），与文献 O(n log n) 一致。"
  },
  {
    id: "S9",
    title: "The Parallel Evaluation of General Arithmetic Expressions（Brent 定理原始文献）",
    authors: "Richard P. Brent",
    venue: "Journal of the ACM 21(2):201–206 · 1974-04 · DOI 10.1145/321812.321815",
    url: "https://maths-people.anu.edu.au/~brent/pub/pub022.html",
    accessDate: "2026-12-24",
    status: "ok",
    usedFor: [
      "第 2 章：Brent 引理（原文 Lemma 2）——若计算在无限处理器 PRAM 上需 t 步、共 q 次操作，则 p 处理器可在 t + (q−t)/p 步内完成；即 T ≤ 跨度 + (工作量−跨度)/处理器数"
    ],
    note: "作者个人出版物页面给出引理原文与 PDF 链接。该界比 S2 定理 8.1 的 w/p + d 更紧（系数 d(1−1/p) ≤ d），第 2 章同时给出两者并说明适用范围。"
  },
  {
    id: "S10",
    title: "Reevaluating Amdahl's Law（Gustafson 定律）",
    authors: "John L. Gustafson",
    venue: "Communications of the ACM 31(5):532–533 · 1988-05 · DOI 10.1145/42411.42415",
    url: "http://www.johngustafson.net/pubs/pub13/amdahl.htm",
    accessDate: "2026-12-24",
    status: "ok",
    usedFor: [
      "第 2 章：Amdahl 定律 Speedup = 1/(s + p/N) 的原始表述；「运行时间恒定、问题规模随处理器扩展」的假设对比；强/弱扩展的区别"
    ],
    note: "作者个人页面全文可读；Amdahl 1967 原始论证经由本文转引核对（见 S11）。"
  },
  {
    id: "S11",
    title: "Validity of the Single Processor Approach to Achieving Large Scale Computing Capabilities（Amdahl 定律）",
    authors: "Gene M. Amdahl",
    venue: "AFIPS Conference Proceedings（Spring Joint Computer Conference）· 1967",
    url: "https://www.computer.org/csdl/magazine/an/2006/05/gRf2006050034（索引页，正文经由 S10 转引）",
    accessDate: "2026-12-24",
    status: "secondary",
    usedFor: [
      "第 2 章：串行fraction 决定加速比上限 1/s 的经典结论"
    ],
    note: "查阅日未直接获取 1967 原文扫描件；书目信息经 S10（Gustafson 1988）与 Springer  Encyclopedia 词条「Amdahl's Law」交叉核对。站点内容仅使用其公认结论，不引用原文细节。"
  },
  {
    id: "S12",
    title: "A Simple Parallel Algorithm for the Maximal Independent Set Problem（Luby MIS）",
    authors: "Michael Luby",
    venue: "SIAM Journal on Computing 15(4):1043–1053 · 1986（经 CMU 15-852 阅读清单列出）",
    url: "https://www.cs.cmu.edu/~guyb/paralg/papers/Luby86.pdf",
    accessDate: "2026-12-24",
    status: "ok",
    usedFor: [
      "第 6 章：随机优先级 + 局部最小值选择 + 邻域收缩的 MIS 算法结构",
      "第 9 章：期望界与高概率界的分析方法（与 S2 定理 6.2、Markov 不等式配合）"
    ],
    note: "PDF 经 CMU paralg 镜像可访问。本站第 6 章的算法描述与概率分析以 S2 §6.6 的整理版为准（含定理 6.2 证明思路），Luby 原文为出处。"
  },
  {
    id: "S13",
    title: "Parallel Mergesort（Cole 归并排序）",
    authors: "Richard Cole",
    venue: "SIAM Journal on Computing 17(4):770–785 · 1988 · DOI 10.1137/0217049（经 CMU 15-852 阅读清单列出）",
    url: "https://www.cs.cmu.edu/~guyb/paralg/papers/Cole88.pdf",
    accessDate: "2026-12-24",
    status: "excerpt",
    usedFor: [
      "第 5 章：CREW PRAM 上 n 处理器、O(log n) 时间的归并排序（SIAM 摘要核对；另给 EREW 版，常数较大）——说明「跨度」与写/读模型及处理器数都有关"
    ],
    note: "PDF 经 CMU paralg 镜像可访问（200）；模型与处理器数以 SIAM 摘要原文核对：CREW、n 处理器、O(log n)。早期版本曾误记为「CRCW、n/log n 处理器」，第二轮审校已修正。"
  },
  {
    id: "S14",
    title: "Valiant 归并与排序相关早期工作（15-852 阅读清单条目）",
    authors: "Leslie G. Valiant 等",
    venue: "1975（经 CMU 15-852 阅读清单列出：Valiant, Merging (1975)）",
    url: "https://www.cs.cmu.edu/~guyb/paralg/papers/Valiant75.pdf",
    accessDate: "2026-12-24",
    status: "ok",
    usedFor: [
      "第 5 章：并行归并思想的历史脉络（S2 §1 提到 §4.4 的关键想法出自 Valiant 1975）"
    ],
    note: "PDF 经 CMU paralg 镜像可访问；本站未逐行核对原文，仅按 S2 的转述引用其历史地位。"
  },
  {
    id: "S15",
    title: "NP-complete Scheduling Problems（最优调度的 NP-hard 性）",
    authors: "Jeffrey D. Ullman",
    venue: "Journal of Computer and System Sciences 10(3):384–393 · 1975（S2 参考文献 [28]）",
    url: "https://doi.org/10.1016/S0022-0000(75)80036-8",
    accessDate: "2026-12-24",
    status: "secondary",
    usedFor: [
      "第 7 章：「最少步数调度」本身是 NP-hard，因此理论关注贪心/窃取的近似界"
    ],
    note: "书目经 S2 参考文献表 [28] 核对；DOI 为 Elsevier 存档链接，查阅日未验证全文可达。"
  },
  {
    id: "S16",
    title: "Faster Optimal Parallel Prefix Sums and List Ranking",
    authors: "Richard Cole, Uzi Vishkin",
    venue: "Information and Computation 81(3):334–352 · 1989（S2 参考文献 [12]）",
    url: "https://doi.org/10.1016/0890-5401(89)90039-6",
    accessDate: "2026-12-24",
    status: "secondary",
    usedFor: [
      "第 4 章：前缀和的最优界与链表排名（MP-RAM 上 O(log n / log log n) 跨度，S2 §4.1 末段转述）",
      "第 6 章：链表排名的最优并行算法脉络"
    ],
    note: "书目经 S2 参考文献表 [12] 核对。"
  },
  {
    id: "S17",
    title: "Parallel Tree Contraction（树收缩）",
    authors: "Gary L. Miller, Robert M. Reif",
    venue: "1989（经 CMU 15-852「List ranking and tree contraction」阅读清单列出：Miller and Reif, Parallel Tree Contraction (1989)）",
    url: "https://www.cs.cmu.edu/~guyb/paralg/sched.html#list-ranking",
    accessDate: "2026-12-24",
    status: "secondary",
    usedFor: [
      "第 6 章：树上计算的收缩/指针跳跃技术脉络（Euler tour、子树和）"
    ],
    note: "经 S1 阅读清单核对条目；原文未直接下载。"
  },
  {
    id: "S18",
    title: "Finding the Maximum, Merging, and Sorting in a Parallel Computation Model（Shiloach–Vishkin）",
    authors: "Yossi Shiloach, Uzi Vishkin",
    venue: "1981（S2 参考文献 [23]；15-852 阅读清单「Early PRAM Merging and Sorting (1981)」）",
    url: "https://www.cs.cmu.edu/~guyb/paralg/papers/ShiloachVishkin81.pdf",
    accessDate: "2026-12-24",
    status: "ok",
    usedFor: [
      "第 6 章：连通分量的 hook-and-compress（合并+指针跳跃压缩）技术源头",
      "第 5 章：早期 PRAM 排序/归并结果"
    ],
    note: "PDF 经 CMU paralg 镜像可访问。本站连通分量图解采用其 hook+compress 思想的教学化简版。"
  },
  {
    id: "S19",
    title: "Thread Scheduling for Multiprogrammed Multiprocessors（工作窃取调度理论）",
    authors: "Nikhil Arora, Robert D. Blumofe, C. Greg Plaxton",
    venue: "15-852 阅读清单条目（Arora, Blumofe and Plaxton, 2001）；原文发表于 Theory of Computing Systems / SPAA 系列",
    url: "https://www.cs.cmu.edu/~guyb/paralg/sched.html",
    accessDate: "2026-12-24",
    status: "secondary",
    usedFor: [
      "第 7 章：多道程序multiprocessor 下工作窃取的调度界（deception 分析）脉络"
    ],
    note: "经 S1 阅读清单核对条目名与年份；原文未直接下载，第 7 章理论界以 S2 定理 8.3 为准。"
  },
  {
    id: "S20",
    title: "Complexity of Network Synchronization（同步屏障的开销下界）",
    authors: "Baruch Awerbuch",
    venue: "Journal of the ACM 32(4):804–823 · 1985（S2 参考文献 [5]）",
    url: "https://doi.org/10.1145/4221.4221（经 S2 书目核对）",
    accessDate: "2026-12-24",
    status: "secondary",
    usedFor: [
      "第 8 章：同步（屏障）并非免费——网络同步复杂度的经典结果，用于「理论步数 vs 真实成本」对照"
    ],
    note: "书目经 S2 参考文献表 [5] 核对。"
  },
  {
    id: "S21",
    title: "A Simple and Practical Linear-Work Parallel Algorithm for Connectivity",
    authors: "Julian Shun, Laxman Dhulipala, Guy E. Blelloch",
    venue: "SPAA 2014, pp. 143–153（15-852 阅读清单与 S2 参考文献 [25]）",
    url: "https://www.cs.cmu.edu/~guyb/paralg/papers/ShunDhulipalaBlelloch14.pdf",
    accessDate: "2026-12-24",
    status: "ok",
    usedFor: [
      "第 6/9 章：实用线性工作连通分量算法；「工作高效图算法」的现代脉络"
    ],
    note: "PDF 经 CMU paralg 镜像可访问。"
  },
  {
    id: "S22",
    title: "Prefix Sums and Their Applications（扫描作为原语的系统整理）",
    authors: "Guy E. Blelloch",
    venue: "CMU Technical Report CMU-CS-90-190 · 1990（另见 15-852 延伸阅读语境）",
    url: "https://www.cs.cmu.edu/~guyb/papers/（经检索结果核对标题与年份）",
    accessDate: "2026-12-24",
    status: "secondary",
    usedFor: [
      "第 4 章：扫描原语的应用综述（压缩、排序、归并的关系）"
    ],
    note: "查阅日经公开检索结果核对标题/作者/年份；未直接下载原文。"
  },
  {
    id: "S23",
    title: "Parallel Prefix Sum (Scan) with CUDA（GPU 上的扫描实现）",
    authors: "Mark Harris, Shubhabrata Sengupta, John D. Owens",
    venue: "GPU Gems 3, Chapter 39 · Addison-Wesley · 2007（NVIDIA 开发者网站公开章节）",
    url: "https://developer.nvidia.com/gpugems/gpugems3/part-vi-gpu-computing/chapter-39-parallel-prefix-sum-scan-cuda",
    accessDate: "2026-12-24",
    status: "ok",
    usedFor: [
      "第 8 章：GPU 共享内存扫描、warp 级原语——理论扫描到真实机器的落地对照"
    ],
    note: "章节页面公开可读。"
  },
  {
    id: "S24",
    title: "18.337 Lecture 3: Parallel Prefix（p 处理器前缀和）",
    authors: "MIT 18.337 课程材料（2004）",
    venue: "MIT Parallel and Numerical Computing · Lecture 3 · 2004",
    url: "https://courses.csail.mit.edu/18.337/2004/book/Lecture_03-Parallel_Prefix.pdf",
    accessDate: "2026-12-24",
    status: "ok",
    usedFor: [
      "第 2 章：p < n 处理器时「分块求和 + 树形归约」的 O(n/p + log p) 模式（与 S2 §8.1 例子一致）",
      "第 4 章：前缀和树形结构"
    ],
    note: "课程 PDF 公开可读；查阅日经检索摘要核对内容要点，未逐页下载。"
  },
  {
    id: "S25",
    title: "Introduction to Algorithms（顺序基线对照）",
    authors: "Thomas H. Cormen, Charles E. Leiserson, Ronald L. Rivest, Clifford Stein",
    venue: "MIT Press · 第 3 版 · 2009（S2 参考文献 [13]）",
    url: "https://mitpress.mit.edu/9780262046305/introduction-to-algorithms/",
    accessDate: "2026-12-24",
    status: "secondary",
    usedFor: [
      "全书：顺序归并排序、顺序扫描、BFS/DFS 等基线算法的对照（本站「顺序基线」小节的通用参照）"
    ],
    note: "通用教材，书目为公众所周知；仅用于基线对照，不复制其内容。"
  },
  {
    id: "S26",
    title: "The Complexity of Graph Connectivity（讲稿：连通性与传递闭包瓶颈）",
    authors: "Avi Wigderson（与合著者）",
    venue: "Institut des Hautes Études Scientifiques 讲稿 PDF · 2003（STCONN ∈ NC² 经反复平方；单调深度下界 Ω(log² n)；传递闭包瓶颈）",
    url: "https://www.math.ias.edu/~avi/PUBLICATIONS/MYPAPERS/AVI/PRAGUE/conn.pdf",
    accessDate: "2026-12-24",
    status: "excerpt",
    usedFor: [
      "第 6 章：无向连通性作为决策问题 ∈ NC²（反复平方）；开放的是 polylog 深度 + 近线性规模（传递闭包瓶颈）",
      "第 9 章：9.1 确定性结果清单与 9.4 开放清单（传递闭包瓶颈行）"
    ],
    note: "检索返回的全文摘录核对了「STCONN ∈ NC² 经反复平方」「transitive closure bottleneck」「d_m(STCONN) = Ω(log² n)」三处；PDF 未逐页下载。"
  },
  {
    id: "S27",
    title: "Deterministic parallel algorithms for bilinear objective functions（MIS 去随机化）",
    authors: "（双线性目标去随机化框架；Algorithmica 2018 / arXiv:1711.08494）",
    venue: "Algorithmica · 2018（arXiv:1711.08494v3）· 应用：MIS Õ(log² n) 时间、(m+n)n^o(1) 处理器",
    url: "https://arxiv.org/abs/1711.08494",
    accessDate: "2026-12-24",
    status: "excerpt",
    usedFor: [
      "第 9 章：9.1 MIS ∈ NC 的确定性结果链（Luby 去随机化之后的改进）；9.4 表「MIS ∈ NC」行"
    ],
    note: "检索摘录核对了摘要中「NC algorithm for maximal independent set … Õ(log² n) time and (m+n)n^o(1) processors」与定理 3.4；原文未逐行下载。"
  },
  {
    id: "S28",
    title: "Towards True Work-Efficiency in Parallel Derandomization: MIS, Maximal Matching, and Hitting Set",
    authors: "（FOCS 2025 论文）",
    venue: "FOCS 2025 · 定理 I.1：确定性 MIS 用 O((m+n)·polyloglog n) 工作 + poly(log n) 深度",
    url: "https://ieee-focs.org/FOCS-2025-Papers/pdfs/FOCS2025-4pLZMZRP5BPG9n0GSua5T9/713200c697/713200c697.pdf",
    accessDate: "2026-12-24",
    status: "excerpt",
    usedFor: [
      "第 6 章 6.5 与练习 6-4：工作高效确定性 MIS 已解决（2025）",
      "第 9 章：9.1 与 9.4 表「工作高效确定性 MIS」行"
    ],
    note: "检索返回论文 PDF 摘录核对了定理 I.1 原文；用于修正第一轮「确定性 MIS 开放」的错误陈述。"
  },
  {
    id: "S29",
    title: "Truly work-efficient parallel deterministic (Δ+1)-coloring and maximal independent set",
    authors: "Chase Hutton, Adam Melrod（另见 Ghaffari–Jiang 独立平行工作）",
    venue: "arXiv:2608.08296 · 2026 · 定理 1.1/1.2：确定性 MIS 与 (Δ+1)-着色 O(n+m) 工作 + poly(log n) 深度",
    url: "https://arxiv.org/abs/2608.08296",
    accessDate: "2026-12-24",
    status: "excerpt",
    usedFor: [
      "第 6 章 6.5 与练习 6-4；第 9 章 9.1/9.4：工作高效确定性 MIS 的最终解决（2026）"
    ],
    note: "检索摘录核对了摘要与定理 1.1/1.2 原文（「Whether MIS or (Δ+1)-coloring admits one had remained open. Our paper answers the question in the affirmative for both」）。"
  },
  {
    id: "S30",
    title: "Polylogarithmic-time deterministic network decomposition and distributed derandomization",
    authors: "（STOC 2020 论文；Ghaffari 等）",
    venue: "ACM STOC 2020 · DOI 10.1145/3357713.3384298 · 解决分布式确定性 MIS 的 polylog 轮数问题（Linial 问题）",
    url: "https://dl.acm.org/doi/10.1145/3357713.3384298",
    accessDate: "2026-12-24",
    status: "excerpt",
    usedFor: [
      "第 9 章 9.1/9.4：分布式模型下确定性 MIS 已于 2020 解决——「开放」标签必须写明模型"
    ],
    note: "检索摘录核对了摘要中「resolving several well-known and decades-old open problems, including Linial's question about the deterministic complexity of maximal independent set」。"
  },
  {
    id: "S31",
    title: "CS225 Lecture 2: Randomized Algorithms and Complexity Classes（RNC 定义）",
    authors: "Salil Vadhan（哈佛）",
    venue: "Harvard CS225 讲义 PDF · RNC 定义 14：x∈L ⇒ 接受概率 ≥ 1/2；x∉L ⇒ 接受概率 = 0（单边错误）；可重复放大",
    url: "https://people.seas.harvard.edu/~salil/cs225/spring07/lecnotes/lec2.pdf",
    accessDate: "2026-12-24",
    status: "excerpt",
    usedFor: [
      "第 9 章 9.3：RNC 误差定义约定之一（1/2、单边）与放大前提"
    ],
    note: "检索摘录核对了定义 14 原文；与 S32（1/4）、S33（2/3）并置说明约定不统一。"
  },
  {
    id: "S32",
    title: "Limits to Parallel Computation: P-Completeness Theory（RNC_k 与 P 完全性）",
    authors: "Raymond Greenlaw, H. James Hoover, Warren L. Ruzzo（专著；PDF 镜像于 Ruzzo 个人页）",
    venue: "《Limits to Parallel Computation: P-Completeness Theory》· 定义 3.2.12：RNC_k 误差至多 1/4",
    url: "https://homes.cs.washington.edu/~ruzzo/papers/limits.pdf",
    accessDate: "2026-12-24",
    status: "excerpt",
    usedFor: [
      "第 9 章 9.3：RNC 误差约定的第三种（1/4）；P 完全性理论背景"
    ],
    note: "检索摘录核对了定义 3.2.12 原文（RNC_k 误差至多 1/4）。署名以原书为准（Greenlaw–Hoover–Ruzzo），站点 URL 为 Ruzzo 个人页镜像。"
  },
  {
    id: "S33",
    title: "Parallel Algorithms（ETH Zurich 课程章节 6）",
    authors: "ETH Zurich《Advanced Algorithms / Parallel Algorithms》课程章节",
    venue: "ti.inf.ethz.ch 课程 PDF · 章节 6：RNC(k) 正确概率 ≥ 2/3 与放大练习；引理 6.2：CRCW(k) ⊂ EREW(k+1)；RNC = NC 开放",
    url: "https://ti.inf.ethz.ch/ew/courses/APC21/Chapter_6.pdf",
    accessDate: "2026-12-24",
    status: "excerpt",
    usedFor: [
      "第 3 章：模型强弱精化 CRCW(k) ⊂ EREW(k+1)",
      "第 9 章 9.3：RNC(k) 的 2/3 约定与放大；RNC = NC 开放问题"
    ],
    note: "检索摘录核对了 RNC(k) 定义段与引理 6.2；与 S31/S32 并置说明 RNC 误差约定不统一。"
  },
  {
    id: "S34",
    title: "On Parallel Integer Sorting（整数排序的字长依赖与开放问题）",
    authors: "Sandeep Sen",
    venue: "Acta Informatica 类期刊论文（cse.iitd.ac.in 镜像 PDF）· 字长 n^ε 时 [1,n^c] 整数排序最优（EREW、O(log n)、n/log n 处理器）；§7：字长 O(log n) 的最优整数排序开放",
    url: "https://www.cse.iitd.ac.in/~ssen/journals/acta.pdf",
    accessDate: "2026-12-24",
    status: "excerpt",
    usedFor: [
      "第 4 章 4.4 与第 9 章 9.4：整数排序开放问题的字长前提；字长 n^ε 的已解决结果"
    ],
    note: "检索摘录核对了 §1.5/§7 开放问题原文与定理（字长 n^ε、O(log n)、n/log n）；另与 CMU 15-451 2025 讲义「Integer sorting is still an open problem」交叉印证。"
  },
  {
    id: "S35",
    title: "Scheduling Multithreaded Computations by Work Stealing（Blumofe–Leiserson）",
    authors: "Robert D. Blumofe, Charles E. Leiserson",
    venue: "Journal of the ACM 45(2) · 1998（dl.acm.org 摘要；deque 两端语义与窃取次数期望上界）",
    url: "https://dl.acm.org/doi/pdf/10.1145/324133.324234",
    accessDate: "2026-12-24",
    status: "excerpt",
    usedFor: [
      "第 7 章 7.2：deque top/bottom 语义原文（线程从 bottom push/pop、迁移的线程从 top 移除）；松弛充足时窃取次数少的期望上界"
    ],
    note: "检索摘录核对了 deque 语义段落原文；与 S4 幻灯片、S36 Cilk-5 论文交叉印证。"
  },
  {
    id: "S36",
    title: "The Implementation of the Cilk-5 Multithreaded Language",
    authors: "（Cilk-5 实现论文；UCSB 课程镜像 PDF）",
    venue: "PLDI 1998 · fast clone / slow clone：spawn 时快克隆立即运行、被偷时转为慢克隆；贼从队头（与主人工作端相反）窃取单个过程",
    url: "https://sites.cs.ucsb.edu/~cappello/190B/papers/cilk5.pdf",
    accessDate: "2026-12-24",
    status: "excerpt",
    usedFor: [
      "第 7 章 7.2 与 7.6 表：fast/slow clone 转换、从队头窃取单个过程实例"
    ],
    note: "检索摘录核对了「The thief steals the procedure from the head of the victim's deque … converted to a slow clone」原文；与 MIT dspace 学位论文摘录交叉印证。"
  },
  {
    id: "S37",
    title: "A Bridging Model for Parallel Computation（Valiant，BSP 原始论文）",
    authors: "Leslie G. Valiant",
    venue: "Communications of the ACM 33(8):103–111 · 1990 · DOI 10.1145/79173.79181",
    url: "https://dl.acm.org/doi/10.1145/79173.79181",
    accessDate: "2026-12-26",
    status: "excerpt",
    usedFor: [
      "第 3 章 3.5：BSP 超步（本地计算 + 批量通信 + 屏障）、h-关系、屏障参数 l；超步成本 w + h·g + l 与总成本 W + H·g + S·l",
      "第 3 章 3.5：g 为「连续流量下投递一个字的时间」；过分解（over-decomposition）带来统计负载均衡；后续发展 BSPlib（1998）与 Multi-BSP（2011）"
    ],
    note: "ACM 全文需订阅（直接访问 403）。书目信息与成本公式经 Wikipedia「Bulk synchronous parallel」条目（明确引本原文）及 Springer/Semantic Scholar 等多处二手记录交叉核对，各来源一致；原文未逐行下载。"
  },
  {
    id: "S38",
    title: "Optimization of Collective Communication Operations in MPICH",
    authors: "Rajeev Thakur, Rolf Rabenseifner, William Gropp",
    venue: "International Journal of High Performance Computing Applications 19(1):49–66 · 2005 · DOI 10.1177/1094342005051521",
    url: "https://web.cels.anl.gov/~thakur/papers/ijhpca-coll.pdf",
    altUrls: ["https://web.archive.org/web/20250104234052/https://web.cels.anl.gov/~thakur/papers/ijhpca-coll.pdf"],
    accessDate: "2026-12-30",
    status: "archived",
    usedFor: [
      "第 8 章 8.5：MPI 集合通信原语；allreduce 的递归加倍/环形等算法成本与按消息大小的选型逻辑（§4.1/§4.5 成本式经原文逐行核对，含本地归约项 γ 与「递归减半 RS + 递归加倍 AG」结构）",
      "第 8 章练习 8-5：算法选型依据；n 的约定（每处理器数据量）经 §4.1 原文定义核对"
    ],
    note: "作者页 PDF 直接访问 403（反爬）。2026-12-26 经 DOI/Google Scholar 记录核对书目（2005, IJHPCA 19(1):49–66）；2026-12-30 经同一作者页 URL 的 Wayback Machine 快照（2025-01-04 capture，见镜像）取得全文并逐行核对相关章节：§4.1（环形 allgather T=(p−1)α+(p−1)/p·nβ；n = 每进程gather到的数据总量之约定）、§4.1.1（递归加倍 allgather；非 2 的幂 p 的补齐处理）、§4.5（Rabenseifner allreduce = 递归减半 RS + 递归加倍 AG：T = 2lg p·α + 2(p−1)/p·nβ + (p−1)/p·nγ）。本次核对同时发现并修正了本站 8.5 节与练习 8-5 对 n 约定的错误表述（n 为每处理器数据量，非系统总量；见 docs/verification.md 第 9 节）。另注（第 4 轮优化补，2026-12-31）：S37（Valiant 1990 BSP）的成本公式已另经 Wikipedia「Bulk synchronous parallel」条目与 Springer/Semantic Scholar 二手记录交叉印证（与第 1 轮结论一致，详见 S37 note）——后续轮次无需再为 S37 重复检索。"
  },
  {
    id: "S39",
    title: "Bandwidth Optimal All-reduce Algorithms for Clusters of Workstations",
    authors: "Pitch Patarasuk, Xin Yuan",
    venue: "Journal of Parallel and Distributed Computing 69(2):117–124 · 2009 · DOI 10.1016/j.jpdc.2008.09.002",
    url: "https://www.cs.fsu.edu/~xyuan/paper/09jpdc.pdf",
    accessDate: "2026-12-30",
    status: "ok",
    usedFor: [
      "第 8 章 8.5：allreduce 带宽项 2(p−1)/p·n·β 为下界、环形算法达到该界（带宽最优）；n = 每处理器数据量的约定经 Lemma 4/5 与 Theorem 1 原文核对"
    ],
    note: "作者主页 PDF 直接可访问（2026-12-26 实测 200）。2026-12-30 下载全文并逐行核对相关章节：§2.1（allreduce 语义：每进程持 X 个数据项、结果为 X 项发给所有进程）、§2.2（线性模型 T(m)=m·β，忽略启动开销）、Lemma 3/4/5（下界：至少一个进程须通信 ⌈2(N−1)/N·X⌉·itsize 字节；msize = X·itsize 为每进程数据量）、Theorem 1（环形算法达到该下界、带宽最优）。与 S38 互证；本轮据此修正本站 8.5 节对 n 的约定表述。另注（第 4 轮优化补，2026-12-31）：S37（Valiant 1990 BSP）的成本公式已另经 Wikipedia「Bulk synchronous parallel」条目与 Springer/Semantic Scholar 二手记录交叉印证（与第 1 轮结论一致，详见 S37 note）——后续轮次无需再为 S37 重复检索。"
  },
  {
    id: "S40",
    title: "How to Make a Multiprocessor Computer That Correctly Executes Multiprocess Programs",
    authors: "Leslie Lamport",
    venue: "IEEE Transactions on Computers C-28(9):690–691 · 1979 · DOI 10.1109/TC.1979.1675439",
    url: "https://www.microsoft.com/en-us/research/publication/make-multiprocessor-computer-correctly-executes-multiprocess-programs/",
    accessDate: "2026-12-26",
    status: "excerpt",
    usedFor: [
      "第 7 章 7.5：顺序一致性（SC）定义与需求 R1/R2；「各处理器顺序性不保证整体 SC」的论证"
    ],
    note: "Microsoft Research 托管 PDF（直接访问 403，经检索提取全文）：SC 定义原文「the result of any execution is the same as if the operations of all the processors were executed in some sequential order…」已逐字核对；IEEE Xplore 与 ACM 记录交叉印证书目。"
  },
  {
    id: "S41",
    title: "Shared Memory Consistency Models: A Tutorial",
    authors: "Sarita V. Adve, Kourosh Gharachorloo",
    venue: "IEEE Computer 29(12) · 1996（同文亦为 WRL Research Report 95/7）",
    url: "http://www.ai.mit.edu/projects/aries/papers/consistency/computer_29_12_dec1996_p66.pdf",
    accessDate: "2026-12-26",
    status: "ok",
    usedFor: [
      "第 7 章 7.5：一致性模型分类（SC 与各类弱模型）；TSO 与 release/acquire 族的定位"
    ],
    note: "MIT AI Lab 托管 PDF 直接可访问（2026-12-26 实测 200）。分类框架经摘要与检索摘录核对；全文未逐行阅读。"
  },
  {
    id: "S42",
    title: "Technology-Driven, Highly-Scalable Dragonfly Topology",
    authors: "Jong Kim, William J. Dally, Steve Scott, Dennis Abts",
    venue: "ISCA 2008（35th International Symposium on Computer Architecture）:77–88 · DOI 10.1109/ISCA.2008.19",
    url: "https://research.google.com/pubs/archive/34926.pdf",
    accessDate: "2026-12-26",
    status: "ok",
    usedFor: [
      "第 8 章 8.5：Dragonfly 拓扑——高基数路由器组充当虚拟路由器、全局自适应路由、时延接近理想自适应路由"
    ],
    note: "Google Research 托管 PDF 直接可访问（2026-12-26 实测 200）。摘要与关键主张经检索摘录核对；全文未逐行阅读。"
  },
  {
    id: "S43",
    title: "Using CUDA Warp-Level Primitives（NVIDIA 开发者博客）",
    authors: "NVIDIA Developer Blog",
    venue: "developer.nvidia.com · CUDA 9 _sync 系列 warp 原语、cooperative groups 与 Volta 独立线程调度",
    url: "https://developer.nvidia.com/blog/using-cuda-warp-level-primitives/",
    accessDate: "2026-12-26",
    status: "ok",
    usedFor: [
      "第 8 章 8.5：warp 级 shuffle 原语（__shfl_sync 等）；Volta 及后续 GPU 上分歧分支中 _sync 语义的正确性"
    ],
    note: "页面直接可访问（2026-12-26 实测 200）。正文摘录核对关键句：CUDA 9 引入带掩码的同步 warp 原语以取代依赖隐式 warp-synchronous 行为的旧原语；在 Volta 及后续 GPU 的分歧分支中正确工作。"
  },
  {
    id: "S44",
    title: "Pregel: a system for large-scale graph processing",
    authors: "Grzegorz M. Malewicz, Matthew H. Austern, Aart J.C. Bik 等（Google）",
    venue: "SIGMOD 2010（ACM SIGMOD International Conference on Management of Data）· DOI 10.1145/1807167.1807184",
    url: "https://dl.acm.org/doi/10.1145/1807167.1807184",
    accessDate: "2026-12-26",
    status: "excerpt",
    usedFor: [
      "第 3 章 3.5：BSP 式「批量同步」执行在大规模图计算中的应用（与 Apache Hama/Giraph 并提）"
    ],
    note: "ACM 记录直接访问 403（反爬）。书目经 ACM DOI 元数据与 Wikipedia BSP 条目（将 Pregel 列为 BSP 应用）交叉核对；全文未下载。"
  },
  {
    id: "S45",
    title: "CMU 15-852 Parallel and Concurrent Algorithms（Spring 2026 课程主页与时间表）",
    authors: "Guy E. Blelloch（课程主页）",
    venue: "Carnegie Mellon University · 15-852 · Spring 2026 · Course page and Schedule（Week 1–14）",
    url: "https://www.cs.cmu.edu/~guyb/paralg",
    accessDate: "2026-12-30",
    status: "ok",
    usedFor: [
      "第 9 章 9.5：近年开设课程的入口；其时间表页的阅读清单是开放性问题的活索引（「Reachability and Shortest Paths（Transitive closure bottleneck）」小节与 9.1/9.4 的开放问题对应）"
    ],
    note: "2026-12-30 直接访问实测 200，页面标题「15-852: Parallel and Concurrent Algorithms (Spring 26)」。本课程 2026-02-01 讲义草稿即 S2；Spring 2024 版大纲与阅读清单即 S1。"
  },
  {
    id: "S46",
    title: "Principles and Practices of Interconnection Networks（互连网络教材）",
    authors: "William J. Dally, Brian Towles",
    venue: "Morgan Kaufmann（Elsevier）· 2004 · ISBN 0-12-200751-4（纸皮本，经所核副本版权页核对）",
    url: "https://dl.acm.org/doi/book/10.5555/2821589",
    accessDate: "2026-12-30",
    status: "ok",
    usedFor: [
      "第 8 章 8.5：对分带宽的定义（§3.1.3：对分 = 把网络与终端节点各对半分的切割；均匀通道带宽 b 下 B_B = b·B_C）；超立方体对分通道数（§3.5 Origin 2000 案例：binary n-cube 对分切 2^n 条通道、每方向 2^{n−1}；表 3.4）；k-ary n-cube 环面/网格的通道对分公式（式 5.1/5.2：环面 4k^{n−1} = 4N/k、网格 2k^{n−1} = 2N/k，k 偶）"
    ],
    note: "2026-12-30 核实：书目经 ACM DL 条目核对；公式经全文 PDF 副本（第三方镜像，URL 记录于 docs/research-notes.md §10）逐字核对——§3.1.3 定义、式 (5.1)(5.2) 及其「cutting 2 sets of k^{n−1} bidirectional channels or 4k^{n−1} channels total」推导、§3.5 与表 3.4 的 binary n-cube 对分数。正文引用以书目为准；引用页码以 2004 版计（§3.1.3 p.48、§5.2.1 p.92–93、§3.5 p.64–65）。"
  },
  {
    id: "S47",
    title: "Bisection bandwidth（维基百科条目）",
    authors: "Wikipedia contributors",
    venue: "en.wikipedia.org · 条目「Bisection bandwidth」（2026-11-11 修订版）",
    url: "https://en.wikipedia.org/wiki/Bisection_bandwidth",
    accessDate: "2026-12-30",
    status: "ok",
    usedFor: [
      "第 8 章 8.5：超立方体对分带宽的独立印证（「For Hyper-cube topology with n nodes, n/2 links should be broken to bisect the network」）；对分带宽的一般定义与意义"
    ],
    note: "2026-12-30 直接访问实测 200。二手来源（其超立方体结论与 S46 §3.5/表 3.4 一致，两者交叉印证）；条目同时给出线形阵列/环/树/网格的对分数，本站仅取与 8.5 表相关的部分。"
  }
];
