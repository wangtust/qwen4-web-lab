/* 算法索引（data/algorithms.js）：首页「算法索引」表的数据源。
 * work/span 为本站推导或引用来源的结论；引用编号对应 data/sources.js。
 * viz 字段指向承载该算法的图解（页面内锚点）。
 */
window.PC_ALGOS = [
  { zh: "串行累加", en: "serial accumulation", ch: 1, page: "pages/ch01-parallelism.html", work: "Θ(n)", span: "Θ(n)", viz: null, note: "顺序基线：n−1 次加法。" },
  { zh: "树形归约", en: "tree reduction", ch: 1, page: "pages/ch01-parallelism.html#viz-reduce", work: "Θ(n)", span: "Θ(log n)", viz: "#viz-reduce", note: "成对相加、逐轮减半；W/S ≈ n/log n。[S2,S3,S8]" },
  { zh: "Hillis–Steele 扫描", en: "Hillis–Steele scan", ch: 4, page: "pages/ch04-primitives.html#viz-scan", work: "n·log₂n − n + 1（n 为 2 的幂）", span: "log₂ n", viz: "#viz-scan", note: "doubling 步长；工作非高效但实现简单。[S8]" },
  { zh: "Blelloch 扫描", en: "Blelloch scan", ch: 4, page: "pages/ch04-primitives.html#viz-scan", work: "2n − 2（含单位元补齐）", span: "2·log₂ n", viz: "#viz-scan", note: "上扫+下扫；工作高效，不要求交换律。[S2 §4.1]" },
  { zh: "稳定压缩（filter）", en: "stable compaction", ch: 4, page: "pages/ch04-primitives.html#viz-compact", work: "Θ(n)", span: "Θ(log n)", viz: "#viz-compact", note: "标记→排他扫描→写回；重复元素保持原序。[S2 §4.2]" },
  { zh: "并行划分（partition）", en: "parallel partition", ch: 4, page: "pages/ch04-primitives.html#viz-compact", work: "Θ(n)", span: "Θ(log n)", viz: "#viz-compact", note: "以 pivot 比较标记后扫描定位。" },
  { zh: "计数排序 / 基数排序", en: "counting / radix sort", ch: 4, page: "pages/ch04-primitives.html", work: "O(n + m) / O(cn)", span: "—", viz: null, note: "稳定计数是基数排序并行的基础；一般整数 O(n) 工作+多对数跨度仍属开放问题。[S2 §5.4]" },
  { zh: "归并排序（串行合并）", en: "mergesort, serial merge", ch: 5, page: "pages/ch05-sorting.html", work: "Θ(n log n)", span: "Θ(n)", viz: null, note: "合并是顺序瓶颈。[S25]" },
  { zh: "归并排序（并行合并）", en: "mergesort, parallel merge", ch: 5, page: "pages/ch05-sorting.html#viz-merge", work: "Θ(n log n)", span: "Θ(log² n)（二分图模型）", viz: "#viz-merge", note: "多路分治归并 O(log n) 跨度 + 递归深度 log n。[S2 §4.4/§5.1, S3]" },
  { zh: "并行快速排序", en: "parallel quicksort", ch: 5, page: "pages/ch05-sorting.html", work: "O(n log n) 期望", span: "O(log² n) 高概率", viz: null, note: "随机 pivot；划分用扫描。[S2 §5.2]" },
  { zh: "双调排序网络", en: "bitonic sorting network", ch: 5, page: "pages/ch05-sorting.html#viz-merge", work: "Θ(n log² n)", span: "Θ(log² n)", viz: "#viz-merge", note: "比较器网络；同层比较可同时执行；不稳定。[S2 §5 语境]" },
  { zh: "指针跳跃 / 链表排名", en: "pointer jumping / list ranking", ch: 6, page: "pages/ch06-graphs.html#viz-lists", work: "O(n log n)", span: "O(log n)", viz: "#viz-lists", note: "每轮指针与距离同步 doubling；需旧值快照。[S16]" },
  { zh: "Euler 回路 / 子树和", en: "Euler tour / subtree sums", ch: 6, page: "pages/ch06-graphs.html", work: "Θ(n)", span: "Θ(log n)", viz: null, note: "树上计算区间化为扫描。[S17]" },
  { zh: "分层 BFS", en: "level-synchronous BFS", ch: 6, page: "pages/ch06-graphs.html#viz-graph", work: "O(m)", span: "O(diam(G)·log n)", viz: "#viz-graph", note: "前沿扩展+test-and-set 去重；一般图上 polylog 深度 BFS 树未解。[S2 §6.2]" },
  { zh: "连通分量（hook+compress）", en: "connected components", ch: 6, page: "pages/ch06-graphs.html#viz-graph", work: "O(m·外轮)（教学版）", span: "实测 2–4 外轮（n≤100）；最坏界未证明", viz: "#viz-graph", note: "合并最小标号+指针跳跃压缩；轮数实测见 verify.mjs；现代线性工作算法见 [S21]；决策问题连通性 ∈ NC² [S26]。" },
  { zh: "随机化 MIS（Luby）", en: "randomized MIS (Luby)", ch: 6, page: "pages/ch06-graphs.html#viz-mis", work: "O(m) 期望", span: "O(log m) 轮 w.h.p.（每轮 O(log n)）", viz: "#viz-mis", note: "随机优先级+局部最小+邻域收缩；定理 6.2。[S12, S2 §6.6]" },
  { zh: "贪心调度", en: "greedy scheduling", ch: 2, page: "pages/ch02-limits.html#viz-dag", work: "≤ W/p + S", span: "下界 max(W/p, S)", viz: "#viz-dag", note: "2-近似；最优调度 NP-hard。[S2 §8.3/8.4, S15]" },
  { zh: "工作窃取", en: "work stealing", ch: 7, page: "pages/ch07-scheduling.html#viz-steal", work: "≤ W/p + O(S + log(1/ε)) w.p. 1−ε", span: "—", viz: "#viz-steal", note: "双端队列、窃取上端；Cilk work-first。[S2 §8.5, S4, S19]" },
  { zh: "分块矩阵乘法", en: "blocked matrix multiply", ch: 8, page: "pages/ch08-machine.html#viz-matmul", work: "Θ(n³)（计算）+ 通信项", span: "—", viz: "#viz-matmul", note: "块复用摊薄通信；α–β 成本模型。[S5, S6]" },
  { zh: "并行归约（树形 vs 扁平）", en: "parallel reduction", ch: 8, page: "pages/ch08-machine.html", work: "Θ(n)", span: "Θ(log n) / Θ(n/p)", viz: null, note: "真实机器上受带宽限制；分块+树形折中。[S24, S23]" }
];
