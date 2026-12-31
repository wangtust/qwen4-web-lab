# 研究原始记录（research-notes）

查阅日期：2026-12-24。本文件保留研究过程的原始核对记录，供追溯。
所有「结论核对」均指：下载或打开来源后，逐节比对本站正文所陈述的定理/界/定义。

## 一、任务书指定入口的核实结果

| # | 入口 | 查阅日状态 | 处理 |
|---|------|-----------|------|
| 1 | CMU 15-852 sched.html | ✓ 200 可访问（Spring 2024，Blelloch） | 直接引用；其阅读清单用于追溯原始论文 |
| 2 | CMU 15-210 parallelism.pdf | ✗ 404 | Wayback 2025-08-27 副本下载并逐页提取文本核对（6 页全文） |
| 3 | MIT 6.172 L13 Cilk | ✓ 200 可访问（Fall 2018，Schardl 主讲） | 引用讲次主题与 work-first 原则 |
| 4 | UC Berkeley CS267 | ✓ 200 可访问（Spring 1996，Demmel） | 引用主页讲次目录（矩阵乘、排序、Poisson、内存层次） |
| 5 | CMU 15-418 schedule.html | ✗ 404（路径随学期切换） | AFS Spring 2025 镜像 + Wayback 2025-10-10 副本核对讲次名称 |

## 二、关键结论的逐条核对（来源 → 结论）

### S2 Blelloch/Dhulipala/Sun《Introduction to Parallel Algorithms》(2026-02-01 草稿, 59 页)
下载 PDF（965 KB）用 pypdf 提取全文后逐节核对：
- §1：并行度 = W/S 的定义动机；工作高效定义。
- §2（p.5-7）：MP-RAM、fork/join、parfor、`||` 语义；竞争与线性化；「无竞争则所有线性化同结果」。
- §4.1（p.12-14）：scan 递归版 scanUp/scanDown；不变式「s = 子树左侧元素之和」；**不要求交换律**；W=O(n)、S=O(log n)（二分图模型）；MP-RAM 上 plusScan O(log n/log log n)（Cole-Vishkin）。
- §4.2（p.15）：filter = 标记→plusScan→写回；O(n) 工作、O(log n) 跨度；flatten。
- §4.4（p.17-18）：二路 D&C 归并 W=O(m)、D=O(log² m)；√n 路（f(n)=√n + 双二分）W=O(m)、D=O(log m)；**Bound 4.1**：二分图模型 O(n)/O(log n)，MP-RAM O(n)/O(log log n)；实用变体 f(n)=0.1n/log n。
- §5.1（p.20-21）：归并排序 W=O(n log n)；MP-RAM S=O(log n log log n)；二分图模型 S=O(log² n)。
- §5.2（p.21-23）：快排期望工作 O(n log n)（E[B] < 2n ln n）；Chernoff（定理 5.1）+ union bound → 深度 O(log n) w.h.p. → 跨度 O(log² n) w.h.p.。
- §5.4（p.23-24）：计数排序稳定、O(n+m)；基数排序 O(cn)；**开放问题**：[0:n^c], c>1 整数 O(n) 工作 + polylog 跨度排序。
- §6.2（p.26-27）：并行 BFS O(m) 工作、O(diam·log n) 深度（TS-MP-RAM）；test-and-set 去重；**一般图 polylog 深度 BFS 树未解**。
- §6.6（p.32-35）：Luby MIS；**定理 6.2** 每轮期望移除 ≥ 一半边；E[M_i] ≤ m·β^i（条件期望连乘，β=1/2）；Markov → 轮数 O(log m) w.h.p.；「保留顶点比例可能 > 1/2」。
- §8.1（p.52-53）：PRAM 同步语义（读先于写）；EW/ACW/PCW 命名（对应 EREW/CREW/CRCW-arbitrary/CRCW-priority）。
- §8.3（p.53-54）：最优调度 NP-hard（引 Ullman75 = 参考文献 [28]）。
- §8.4（p.54）：**观察 8.1** 下界 max(w/p, d)；**定理 8.1** p-贪心 ≤ w/p + d；2-近似；忙碌步/不完整步计数证明。
- §8.5（p.54-56）：工作窃取双端队列（己方底端、窃取顶端）；**定理 8.2** ECP prime 节点；**定理 8.3** w/p + O(d + log(1/ε))，概率 1−ε；Chernoff 证明骨架。
- 参考文献表核对：[12] Cole-Vishkin 89、[13] CLRS、[23] Shiloach-Vishkin 81、[25] Shun-Dhulipala-Blelloch 14、[28] Ullman 75、[5] Awerbuch 85。

### S3 15-210《Parallelism》章节（Wayback 2025-08-27 副本，6 页全文提取）
- Def 2.1：顺序组合 W=1+W1+W2, S=1+S1+S2；并行组合 S=1+max(S1,S2)。
- Ex 2.7：煮蛋例；**贪心上界 W/P + S** 原文陈述。
- Ex 2.8：并行归并排序 W=O(n lg n)、S=O(lg² n)；百万键时工作 >10⁷、跨度 <500。
- Def 2.2：工作高效定义；§3.2「先减工作再降跨度」。
- Ex 2.3：32 核实测表（排序 2.9→0.095s 等）；能耗论证（频率立方 → 能量）。

### S7 Karp & Ramachandran 1990（CMU 镜像 PDF 可达）
- EREW/CREW/CRCW 定义与强弱关系；COMMON/ARBITRARY/PRIORITY 写规则；多项式处理器下 n 位乘法 Ω(log n/log log n)。

### S8 Hillis & Steele 1986（ACM 页面元数据 + 检索摘要）
- 树形求和 O(log n)（O(n) 处理器）；doubling 步长前缀和；O(n) 处理器 O(log n) 时间；Connection Machine 实测。
- 工作量精确计数 n·log₂n − n + 1 由本站实现逐步计数验证（verify.mjs），与文献 O(n log n) 一致。

### S9 Brent 1974（作者出版物页，引理原文）
- **Lemma 2**：t 步 q 操作（无限处理器）→ p 处理器 t + (q−t)/p 步。本站第 2 章同时给出 S2 定理 8.1 的 w/p + d 版本并说明两者关系（Brent 更紧）。

### S10 Gustafson 1988（作者页面全文）
- Amdahl 表述 Speedup = 1/(s + p/N)；「运行时间恒定、规模随处理器扩展」假设对比；σ(p−1) 折扣形式。

### S12 Luby 1986（CMU 镜像 PDF 可达）
- MIS 原始文献存在性核对；算法描述以 S2 §6.6 整理版为准（含定理 6.2 证明）。

### S13/S14/S18/S21（CMU paralg papers 镜像，HTTP 200）
- Cole88、Valiant75、ShiloachVishkin81、ShunDhulipalaBlelloch14 PDF 均 200 可达；本站仅按 S2 转述引用其结论与历史地位，未逐行核对原文（在 sources.js 中如实标注）。

## 三、二手核对（未下载原文，书目交叉核对）

- S11 Amdahl 1967：经 S10 与 Springer 百科词条「Amdahl's Law」交叉核对；正文仅用公认结论。
- S15 Ullman 1975：经 S2 参考文献 [28] 核对。
- S16 Cole-Vishkin 1989：经 S2 [12] 核对。
- S17 Miller-Reif 1989：经 S1 阅读清单核对。
- S19 Arora-Blumofe-Plaxton：经 S1 阅读清单核对条目名与年份。
- S20 Awerbuch 1985：经 S2 [5] 核对。
- S22 Blelloch 1990 TR：经检索摘要核对标题/年份。
- P 完全典范 CVP、NC≠P 开放：标准教科书结论，**标记二手**（第 9 章 callout）。

## 四、补充来源（检索发现，可达）

- S23 GPU Gems 3 Ch.39（NVIDIA 开发者站，公开）：CUDA 扫描三层实现。
- S24 MIT 18.337 2004 L3：p 处理器前缀和 O(n/p + log p)。
- MIT OCW 站点级许可 CC BY-NC-SA 4.0（仅链接不转载）。

## 五、缺口与未核实项（明示）

1. 1967 Amdahl 原文扫描件未获取（二手标记）。
2. CVP P 完全、NC≠P 的原始论文（Cook 1974 / Jones 系列）未逐行核对（二手标记）。
3. CS267 1996 各讲 HTML 未逐篇下载；引用限于主页可见讲次标题与日期。
4. MIT 6.172 L13 视频/文字稿未逐句核对；引用限于 OCW 页面描述（work-first 原则）。
5. MIS/CC 去随机化的「开放」状态：本站未找到 2026 年的权威综述直接陈述，按领域共识标记为「开放（本站标记）」并提示回溯最新文献。
6. Cole-Vishkin 在 MP-RAM 上的前缀和/排名最优界：仅经 S2 §4.1 转述引用。

## 六、研究过程工具记录

- 抓取：webfetch（HTML 页面）、curl（PDF/状态码）、Wayback availability API + 副本下载。
- PDF 文本提取：python3 + pypdf 7.4.2（环境无 pdftotext）。
- 临时文件位于 /private/var/folders/.../T/opencode/（parallelism-archived.pdf/txt、paralg-parallel.pdf/txt），**未进入站点目录**；站点不分发任何第三方原文。

## 七、第二轮审校研究记录（2026-12-24 同日）

触发：用户指出第 9 章把「确定性 MIS / 无向连通性 polylog 深度」列为开放问题是错误。
检索与核对结果（均为检索全文摘录核对，未逐篇下载原文，来源页状态标 excerpt）：

1. **MIS 确定性 NC**：Karp–Wigderson（STOC'84/85）首个确定性 NC 算法 O(log⁴ n)；
   Luby 1986 摘要明言「second strategy … removing randomization … establishes that the MIS
   problem is in NC²」（CMU 镜像 PDF 摘录）；双线性去随机化（arXiv:1711.08494 / Algorithmica）
   Õ(log² n)、(m+n)n^o(1) 处理器；FOCS 2025 定理 I.1：(m+n)·polyloglog 工作 + poly(log n) 深度；
   arXiv:2608.08296（Hutton–Melrod，2026）与 Ghaffari–Jiang：O(n+m) 工作——工作高效确定性 MIS 已解决。
   → 第 9 章原「开放」行删除，改为已知结果链 + 真正开放项（传递闭包瓶颈等）。
2. **无向连通性**：IAS 讲稿摘录「STCONN ∈ NC² by repeatedly squaring the adjacency matrix」；
   单调电路深度下界 Ω(log² n)（Karchmer–Wigderson）；「transitive closure bottleneck …
   resisted many attacks」= polylog 深度 + 近线性规模仍开放；Reingold 2008 为**顺序** logspace 结果
   （L 类），与并行深度问题不同轴。→ 第 6/9 章区分「决策问题 ∈ NC²」与「工作高效/树构造开放」。
3. **分布式模型**：STOC 2020 摘要明言解决 Linial 的确定性分布式 MIS 问题（polylog 确定性网络分解）。
   → 第 9 章加「模型 × 年代」维度。
4. **RNC 误差定义**：三个约定并存——哈佛 CS225（≥1/2、单边）、ETH 章节（≥2/3 + 放大练习）、
   Ruzzo 专著（≤1/4）。→ 第 9 章 9.3 改为约定依赖陈述 + 放大前提（独立重复）。
5. **整数排序**：Sen 2003（Acta 镜像 PDF 摘录）：字长 n^ε 时 [1,n^c] 最优（EREW、O(log n)、n/log n）；
   §7 明言字长 O(log n) 的最优整数排序开放；CMU 15-451 2025 讲义交叉印证「still an open problem」。
   Rajasekaran–Reif 1989（SIAM 摘要）：多项式范围随机化最优。→ 第 4/9 章加字长前提。
6. **Cole 1988**：SIAM 摘要原文「CREW PRAM … n processors … O(log n) time; EREW version … more complex」。
   → 修正第 5 章「CRCW、n/log n」误记（该误记源于第一轮凭印象书写，未核摘要）。
7. **Cilk 窃取语义**：OCW L13 文字稿/幻灯片（底端 stack-like push/pop、顶端 steal、乐观无锁 pop）、
   Blumofe–Leiserson JACM 1998 摘录（top/bottom 语义、迁移线程从 top 移除）、
   Cilk-5 论文摘录（贼从 head 偷单个过程、fast→slow clone）、Leiserson 2006 讲义（期望界伪证明）。
   → 重写第 7 章 7.2；删除未核实的「chunk 半队列」「新任务局部性」说法。
8. **粒度练习 vs 模拟**：node 实测（depth 3 / p=3 / seed 5）：轮数 7/10/16/28、绝对窃取 6/7/9/15、
   单位窃取率 0.75→0.23、轮数/下界 2.6→1.3。原练习答案「窃取显著减少」与模拟相反（绝对量上升），
   已按实测重写并把数字固化为 verify.mjs 断言。
9. **CC 教学版轮数**：node 实测 12 图族（n≤100）hook 外轮 2–4；原「O(log² n) 跨度」为未经证明的
   转述，改为实测陈述 + 指向原始文献；verify.mjs 增加 ≤6 断言。

遗留（第二轮）：S26–S36 中除 Luby86（S12，已有 PDF）外均为「检索摘录核对」级别；
若需逐行引用其定理，请下载原文复核（链接见来源页）。

## 八、第三轮审校与增补记录（2026-12-26）

触发：网页实验室优化流水线第三轮（内容缺口补充 + 错误修正）。方向选择依据：
任务书候选方向中，「互连拓扑与集合通信」「GPU/CUDA」「存储层次与局部性（部分）」「计算模型（BSP）」
在现有章节中覆盖薄弱或缺失；「Amdahl/Gustafson 边界」「同步与一致性（部分）」已较完整，仅做增补。

### 8.1 新增核实（websearch 检索 + URL 可达性实测，均于 2026-12-26）

| 方向 | 核实结果 | 处理 |
|------|---------|------|
| BSP 模型 | 书目 CACM 33(8):103–111 多源一致（Semantic Scholar/Springer/Wikipedia）；超步三阶段、h-关系、g=「连续流量下投递一个字的时间」、超步成本 w + h·g + l、总成本 W + H·g + S·l、过分解统计负载均衡——均与 Wikipedia BSP 条目（明确引 Valiant 原文）一致；ACM 全文 403 | 第 3 章新增 3.5 节 + 练习 3-4；S37（excerpt） |
| 集合通信 allreduce | 环形 T = 2(p−1)α + 2(p−1)/p·n·β、递归加倍 T = 2log₂p·α + 2(p−1)/p·n·β（mlsysbook.ai Vol.2 Ch.5，明确引 Thakur 2005）；带宽项 2(p−1)/p·n·β 为下界且环形达到（Patarasuk–Yuan 2009，标题即「Bandwidth optimal」，作者页 PDF 实测 200）；Thakur PDF 403 | 第 8 章新增 8.5 节 + 练习 8-5；S38（excerpt）、S39（ok） |
| 互连拓扑 | Dragonfly：高基数路由器组充当虚拟路由器 + 全局自适应路由、时延接近理想自适应路由（ISCA 2008 摘要，Google Research PDF 实测 200）；超立方体（度 d、直径 d）与二维环面（度 4、直径 2(√p−1)）为教科书标准值，仅定性呈现 | 第 8 章 8.5 对照表；S42（ok） |
| 内存一致性 | SC 定义原文（Lamport 1979）经 Microsoft Research PDF 检索提取逐字核对（「the result of any execution is the same as if the operations of all the processors were executed in some sequential order…」）；Adve–Gharachorloo 1996 tutorial（MIT AI Lab PDF 实测 200）提供 SC→弱模型分类框架 | 第 7 章 7.5 callout；S40（excerpt）、S41（ok） |
| GPU/CUDA 近况 | CUDA 9 引入带掩码 _sync warp 原语与 cooperative groups，取代依赖隐式 warp-synchronous 的旧原语；Volta 及后续（独立线程调度）分歧分支中 _sync 语义正确（NVIDIA 开发者博客原文摘录核对，页面实测 200） | 第 8 章 8.5 callout；S43（ok）；并修正三机表 GPU 列对 S23 的过时归因 |
| BSP 工程应用 | Pregel 列为 BSP 应用（Wikipedia BSP 条目 + ACM DOI 元数据；全文 403 未获取） | 第 3 章 3.5 一句；S44（excerpt） |

### 8.2 错误修正

1. index.html 与 README：「31 项检查」→「33 项」（第二轮已增至 33，页面数字未同步）。
2. README：「来源数据（25 条）」→ 44 条；「36 条来源逐条记录」→ 44 条。
3. data/glossary.js：NC 条目「多项多个处理器」→「多项式个处理器」（脱字）。
4. 第 8 章三机表 GPU 列：「warp 级 shuffle 扫描 + 块级 + 网格级三层（S23）」——GPU Gems 3 Ch.39（2007）
   早于 warp shuffle 指令，原表述把两代技术混为一谈；改为「分层扫描：块级 + 网格级（S23）；warp 级 shuffle 原语见 8.5（S43）」。

### 8.3 结构变更

- 第 3 章：新增 3.5 节（BSP），原 3.5/3.6/3.7 顺延为 3.6/3.7/3.8；目录、正文「3.5 节」引用、
  对照表注、小结、引用块同步更新；新增练习 3-4（BSP 超步成本计算）。
- 第 8 章：新增 8.5 节（互连拓扑与集合通信），原 8.5–8.8 顺延为 8.6–8.9；目录、小结、引用块同步更新；
  新增练习 8-5（allreduce 环形 vs 递归加倍，数字经手算复核：12726/12612/252/138 μs）。
- 第 7 章：7.5 新增内存一致性模型 callout（无编号变更）。
- data/sources.js：新增 S37–S44 共 8 条（ok ×4、excerpt ×4），每条注明可达性实测与核实级别。
- data/glossary.js：新增 11 条术语（第 3 章 3、第 7 章 2、第 8 章 6）。

### 8.4 未核实项（明示）

1. S37/S38/S44 原文 PDF 均 403（订阅/反爬）：书目与公式经二手来源核对，未逐行阅读原文；
   若未来需逐行引用，应经机构获取后升级状态。
2. S39/S41/S42 全文可达但未逐行阅读；所用结论均为多源一致的标准陈述。
3. 超立方体/环面的对分带宽具体数值未写入正文（教科书级但本轮未从已核实来源取得），
   仅给定性描述与标准直径/连接度。
4. CUDA 更近的发展（如 Hopper 线程块簇、Blackwell）未写入：本轮仅核实到 CUDA 9/Volta 层级的
   稳定事实，避免写入未能逐条核实的「近况」。

## 九、第四轮审校（lab-optimizer 第 2 轮深化）记录（2026-12-30）

### 9.1 allreduce 成本公式的 n 约定修正（第 1 轮内容的重大错误发现）

第 1 轮 8.5 节正文写「n = 总数据量、每处理器持 n/p」，但公式 T = 2(p−1)α + 2(p−1)/p·n·β 在该约定下不成立：
环形 allreduce 每处理器发 2(p−1) 条消息、每条 n/p 字（n 为每处理器量时带宽项才是 2(p−1)/p·n·β）。
经原文逐行核对：

- Thakur/Rabenseifner/Gropp 2005 [S38] §4.1：「If n is the total amount of data to be gathered on each
  process, then at every step each process sends and receives n/p amount of data」——n 为每进程数据量；
  §4.5：Rabenseifner allreduce T = 2lg p·α + 2(p−1)/p·nβ + (p−1)/p·nγ（含本地归约项 γ）。
- Patarasuk–Yuan 2009 [S39] §2.1/§2.2、Lemma 4/5、Theorem 1：每进程持 X 项（msize = X·itsize 为每进程量），
  下界为「至少一个进程须通信 ⌈2(N−1)/N·X⌉·itsize 字节」，环形达到（带宽最优）。

结论：n = 每个处理器持有的数据量（MPI 缓冲/结果大小）。8.5 正文与练习 8-5 已修正
（新答案 323/209/128/14 μs；延迟差 2(p−1−log₂p)α 为与 n 无关的常数）。
S38 状态 excerpt→archived（Wayback 快照取得作者页全文，2025-01-04 capture，见 sources.js 镜像）；S39 全文复核。

### 9.2 原文获取尝试

- S38 Thakur 2005：作者页 403 → 同一作者页 URL 的 Wayback Machine 快照取得全文；逐行核对
  §4.1（环形 allgather）、§4.1.1（递归加倍；非 2 的幂 p 的补齐处理）、§4.5（Rabenseifner allreduce 与 γ 项）。
- S37 Valiant 1990：本轮再尝试未成（ACM 订阅；Wayback 无该 PDF；CiteSeerX 返回 HTML；检索未见可访问全文）。
  维持 excerpt；公式继续以 Wikipedia/Springer/Semantic Scholar 交叉印证（与第 1 轮一致）。
- S39 Patarasuk–Yuan：全文下载并逐行核对相关章节（§2.1/2.2、Lemma 3/4/5、Theorem 1）。

### 9.3 算法结构核对（图 8-2/8-3 的实现依据）

- 环形：RS p−1 轮（P_i 把块 (i−r) mod p 的部分和发 P_{i+1}，首达时并入接收方自身贡献）
  + AG p−1 轮（P_i 转发块 (i+1−t) mod p 的完整块）。追踪构造器 28 项断言（p=2/4/8）全过：
  RS 后 P_i 持块 (i+1) mod p 完整和；AG 后人人持全部块；每轮 p 条消息、总成本公式吻合。
- 递归加倍 = 递归减半 RS（轮 k 交换 n/2^{k+1} 字、第 k 位为 0 的一方留低半区；RS 后 P_i 持 1 块，
  块号为 i 的位反转置换——经断言验证）+ 递归加倍 AG（轮 k 交换全部已持有完整块并取并集）。

### 9.4 教学新资料（9.5 节）核实

- CMU 15-852 Spring 2026 课程页 https://www.cs.cmu.edu/~guyb/paralg（2026-12-30 实测 200；新增来源 S45）；
- CMU 15-418/618 Spring 2026 http://www.cs.cmu.edu/~418（实测 200；S6 venue/note 更新）；
- MIT 6.5060 Algorithm Engineering（Fall 2026，J. Shun）见于检索结果，但目录页 student.mit.edu
  未能复现 200（实测连接失败），按「核实不了的宁可不写」未写入。

### 9.5 计数与术语

- 术语新增：归约分散（reduce-scatter）、全收集（allgather）（第 8 章）→ 74 条。
- 来源 44 → 45（S45）。

## 十、第五轮审校（lab-optimizer 第 3 轮）记录（2026-12-30）

### 10.1 对分带宽具体数值（任务②：8.5 拓扑表）

第 1/2 轮遗留「超立方体/环面对分带宽具体数值未写入正文」。本轮取得可核实来源并写入：

**来源核实过程（2026-12-30）**：
1. Dragonfly 论文 [S42]（research.google.com PDF，第 2 轮已验 200）：重新下载全文检索，
   仅含 dragonfly 与 flattened butterfly「same amount of global bisection bandwidth」的相对比较，
   **无**超立方体/环面闭式数值 → 不足以支撑表格，Dragonfly 行维持定性。
2. **Dally & Towles《Principles and Practices of Interconnection Networks》（Morgan Kaufmann 2004，
   ISBN 0-12-200751-4）**：经第三方全文 PDF 副本（franki66.free.fr 镜像，208 页，当日下载）逐字核对：
   - §3.1.3（书 p.48）：对分/通道对分 B_C/对分带宽 B_B 定义；「For networks with uniform channel
     bandwidth b, B_B = b·B_C」。
   - §5.2.1（书 p.92–93）式 (5.1)(5.2)：环面通道对分 B_{C,T} = 4k^{n−1} = 4N/k、网格
     B_{C,M} = 2k^{n−1} = 2N/k（k 偶）；推导原文「cutting 2 sets of k^{n−1} bidirectional channels
     or 4k^{n−1} channels total」（直接边界 + 环绕边界两组）。
   - §3.5（书 p.64–65）Origin 2000 案例：「a binary n cube network has 2^n routers and 2^n channels
     across the bisection, 2^{n−1} in each direction」；表 3.4 的 BC 列（binary 1/2/3/4-cube →
     2/4/8/16）与之一致（表内 Size 按处理器计，最小配置 4 处理器 = binary 1-cube 即 2 个立方体节点）。
   - 第 1 章 p.22：1980 年代中期现实封装约束下低维网络优于超立方体、机器回到 2-D/3-D 网格/环面（史述）。
   - 版权页核对：ISBN 0-12-200751-4（alk. paper）、LC 控制号 TK5105.5.D327 2003。
3. **Wikipedia《Bisection bandwidth》**（当日实测 200）：超立方体「n nodes → n/2 links」；
   其 mesh 条目表述含糊（「n nodes → n links」未说明维度），本站不采；该条目与 S46 交叉印证超立方体数值。

**独立手工复核**（不依赖单一来源）：
- 超立方体 p = 2^d：沿任一维对分，每侧每节点恰有一条跨维边 → 跨越 2^{d−1} = p/2 条边（双向链接）。
- 二维环面 k×k（k 偶、p = k²）：最小对分切断直接边界 k 条 + 环绕边界 k 条 = 2k = 2√p 条双向链接
  = 4√p 条单向通道，与式 (5.1) n=2 时 4k^{n−1} = 4k 一致。

**口径决定**：教材「channel」= 单向；本站拓扑表「连接度」列按双向邻居计（环面度 4），故对分宽度列
统一用**双向链接**计：超立方体 p/2、环面 2√p（k 偶）；对分带宽 = 链接数 × b（b = 单链接带宽）。
页面同时注明两种口径的换算（4√p 单向通道 = 2√p 双向链接），避免读者照搬教材公式时差因子 2。
新增来源 S46（教材，note 注明全文核对经第三方副本、引用页码以 2004 版计）与 S47（维基百科，二手、交叉印证）。

### 10.2 PRAM 轮语义动画的语义核实（任务③）

动画实现的三条语义均为**前轮已核实结论**（本轮复核表述与来源一致，未新增未核实内容）：
- 同步轮「每个步所有活跃处理器各执行一条指令」、EREW/CREW/CRCW 定义与强弱关系、
  COMMON/ARBITRARY/PRIORITY 写规则：Karp & Ramachandran 1990 [S7]（见本文件 §二 S7 条）。
- 「读发生在写之前」（同轮读见旧值快照）：Blelloch 等 [S2] §8.1（p.52–53，见本文件 §二 S2 条）。
- 动画开发中的程序化验证还确认一个教学细节：Hillis–Steele 扫描**最后一轮**（步长 n/2）不存在并发访问
  （每单元至多被一个处理器访问）——EREW 下前几轮非法、最后一轮恰好合法；图 3-1 的汇总文字按此如实表述。

### 10.3 图位置与编号的径正（对第 2 轮报告表述的更正）

第 2 轮报告遗留第 4 条/建议第 3 条写作「第 9 章 PRAM 轮语义动画」。核实：PRAM 轮语义的定义与全部
相关表述在**第 3 章 3.2/3.3**（第 9 章仅在 NC 定义中提及 PRAM，无轮语义内容可动画化）。故动画落在
3.2 节末（图 3-1），第 9 章「仍无图解」是另一独立遗留（其内容为已知/开放清单，暂无适合的交互题材）。
按文档顺序编号惯例（与第 1/2/4/6/7/8 章一致），原图 3-1 BSP 超步图解顺延为图 3-2；
README 已知遗留第 3 条同步更新。第 2 轮报告中「图 3-1 = BSP」的表述按当时的编号理解即可。

### 10.4 验收脚本收编（任务①）

- /tmp/opencode/lab-optimizer/test-allreduce.cjs → `scripts/test-allreduce.cjs`（绝对路径改相对 __dirname，
  断言 28 项不变）。
- /tmp/opencode/lab-optimizer/pwtest/browser-test.cjs → `scripts/browser-regression.cjs`：
  ROOT 相对化；playwright-core 多路径解析（NODE_PATH → /tmp/opencode/node_modules → pwtest/node_modules）；
  chromium 启动失败时回退显式 executablePath（~/.cache/ms-playwright headless shell）；
  服务就绪改为轮询 + 240s 硬超时保险（确保无残留进程）；新增双视口横向溢出断言与图 3-1 PRAM 断言；
  截图按项目惯例写入 preview/viz-*.png（原脚本写 /tmp）。
- 新增 `scripts/test-pram.cjs`（图 3-1 追踪构造器 18 项断言）。
- 环境要求（LD_LIBRARY_PATH/NODE_PATH/浏览器缓存路径）记录于 README「自动验收」与脚本头部注释；
  仓库本身零依赖、零构建不变（脚本只在需要时引用本机既有资源）。

### 10.5 计数

- 来源 45 → 47（S46 教材、S47 维基百科条目）。
- 术语 74 条不变（PRAM/EREW-CREW-CRCW/写冲突规则条目已存在，图 3-1 未引入新术语）。
- 门禁层级：verify.mjs 33 项 + test-allreduce 28 项 + test-pram 18 项 + browser-regression 54 项
  （双视口、控制台 0 错误、无横向溢出）。

## 十一、第 4 轮优化记录（lab-optimizer 第 4 轮，2026-12-31）

### 11.1 图 8-2 双轨读数：设计与口径（无新增事实）

双轨读数是 α-β 成本模型（S38 §4.1/§4.5、S39 §2.2，均前轮已逐行核对）的**教学化呈现**，不引入新事实：

- **消息轨** = 全系统累计单向消息条数 = 轮次 × p。口径：环形每轮每处理器发 1 条（→ 右邻居）；
  递归加倍每轮 p/2 对伙伴、双向各计 1 条 = p 条/轮。消息条数 × α = 延迟项，与 n 无关。
- **字节轨** = 每处理器累计发出字数（trace 的 `words` 字段：环形每轮 n/p；递归加倍 RS 半缓冲逐轮减半、
  AG 完整块逐轮翻倍）。字数 × β = 带宽项。
- **累计成本 = 延迟项 + 带宽项**，与 trace 构造器的 `cost` 字段逐字一致（`rounds*alpha + words*beta`），
  回归断言的期望值即由此独立推导（环形 RS 轮 1：4 条 / 250 字 / 1 μs / 25 μs / 26 μs；
  rd RS 轮 1：4 条 / 500 字 / 1 μs / 50 μs / 51 μs，p=4、n=1000、α=1、β=0.1）。
- 教学意图（r2 建议 4 / r3 建议 3）：两算法带宽项相同、差别全在消息轨（轮数）——逐轮呈现「延迟/带宽
  分离」直觉；芯片 title 注明计数口径，避免读者误把「消息轨」当每处理器消息数。

### 11.2 图 9-1 三档状态板：数据来源

全部条目取自 9.4 表（12 行：已知 8 + 开放 4）与 9.2「标记：未直接核实的书目」callout（CVP 是 P 完全）
及 9.4 表内注（NC = P 的「领域公认」判断为二手）；**无新增事实、无新增来源**。计数口径在板尾注明：
已知 8 + 开放 4 = 表 12 行；「二手」是引用级别标注而非新增命题（NC = P 同时出现在开放列与二手列，不重复计数）。
静态 HTML/CSS（viz.css 新增 .status-board 一组类，≤760px 单列），无 JS、无动画。

### 11.3 径正：preview/ 早期截图实为 14 张

任务书与 r3 报告均记「13 张早期 PNG」；`ls preview/ | grep -v ^viz- | wc -l` 实数 **14**
（ch01-reduce、ch02-dag、ch02-scaling、ch04-compact、ch04-scan、ch05-merge、ch07-steal、ch08-matmul、
desktop-ch06-lists、desktop-ch09-table、home-full、home-top、mobile-ch06-mis、mobile-ch09-table）。
删除前确认项目内（README/docs/pages/index/scripts）无任何对这些文件的引用。已全部删除，仅留 viz-*.png。

### 11.4 递归加倍 init 步空指针：发现与修复

新增「rd 双轨读数」断言在 `selectOption("rd")` 触发的重建中首次渲染递归加倍的 init 步：
render 的 else 分支对非 rs 相一律读 `d.info.words`，而 init 步 `info` 为 null → PAGEERROR
（select 同时触发 input 与 change 双重建，故报错 ×2）。r3 的测试流先点「下一步」再切 rd，
i 停在 1，从未渲染 init 步，故该潜伏 bug 三轮未暴露。修复：render 按相三分支（rs / ag / 其余显示
初始状态说明）。教训记录：**断言覆盖「切换输入后回到首步」的路径是有价值的**——本轮键盘断言块
（新页面、默认态）与 rd 双轨块共同补上了这条路径。

### 11.5 S37 note 补注（免重复检索）

按 r3 建议 4，在 sources.js S38/S39 的 note 末尾补：「S37（Valiant 1990 BSP）的成本公式已另经
Wikipedia『Bulk synchronous parallel』条目与 Springer/Semantic Scholar 二手记录交叉印证（与第 1 轮结论
一致，详见 S37 note）——后续轮次无需再为 S37 重复检索。」内容与 S37 自身 note 既有表述一致，
**本轮未做新检索**（该补注的目的正是终止重复检索）。

## 十二、第 5 轮优化记录（lab-optimizer 第 5 轮，2027-01-01）

### 12.1 图 9-1 锚点链：设计语义与映射决策（无新增事实）

锚点语义 = 「本站展开该结论的章节/小节」，**不是**来源的节号（表中 [S2] §6.3 指来源 Blelloch 讲义的节，
与本站 6.3 节语义不同；两者在 ch06 恰好编号相近，锚点一律取本站节 id）。几处非显然映射的决策：

- **整数排序开放 → 本站 ch04 §4.4**：该开放问题在本站的讨论位于 4.4 基数排序段（「仍是开放问题」
  + 字长前提）；ch05 全文无「开放」讨论（grep 零命中），故不指 ch05——尽管 ch05 是排序章。
- **最优调度 NP-hard → 本站 ch02 §2.3**：NP-hard 陈述在 2.3「上界」段（贪心/Brent 的适用条件处）；
  ch07 是运行时调度器章，不作该理论结论的落点。
- **n 位乘法下界 → 本站 ch03 §3.6**：「模型给了下界，不只是上界」段在 3.6 对照表；ch02 §2.2 的
  「两个下界」是 W/S 工作-跨度下界，不同命题，不混指。
- **BFS 树开放 → 双锚 6.3 + 6.4**：开放标记句在 6.3（「本章三个未解/开放标记之一」），
  分层 BFS 本体在 6.4；单锚都会丢一半语义。
- 其余（扫描/归并/链表排名/树收缩、MIS、连通性、RNC、CVP、NC=P）按算法本体或讨论语境落点，
  逐条核对目标章节行号区间（映射表见 docs/verification.md §12.3）。

核对双保险：写前人工核对行号区间；回归断言机器核对全部 23 锚（页内锚查 DOM、跨页锚 fs 读目标
文件核对 `id=`）。跨页锚的存在使「章节改名/重编号」会被回归立即抓出——锚点链因此是活的契约。

### 12.2 双轨口径可达性（r4 遗留第 4 条消除）

计数口径原仅挂芯片 title（悬停）。触屏无悬停 → 口径文本复制到 footnote 常驻小字（「消息轨 =
全系统累计单向消息…字节轨 = 每处理器累计发出字数…」）。**文本复制自两条 title，无新增事实**；
title 保留（桌面悬停仍有用）。回归断言 footnote 含三个口径关键词。

### 12.3 回归矩阵补全（r4 遗留第 2 条消除）：92 = 80 + 12

- **第二面板键盘抽样 5 项**：stepper 键盘是 document 级处理器 + activePanel 机制，r4 只在图 8-2
  面板验证过；图 3-1 是同页第二块带传输控制的面板，其 ←/→/Home/End 通过才证明「处理器与面板
  无关」是机制事实而非单面板巧合。图 3-2（BSP）与图 8-3 为 live 模式、无传输控制，不在键盘
  矩阵射程内——带传输控制的面板（图 3-1、图 8-2）至此全部有键盘断言。
- **移动端抽样 4 项**：390×844 空格播放/暂停（0.5× 时序）+ 减少动效持久化。机制与桌面同一代码
  路径，断言价值在防「移动端布局/CSS 变化（如 sticky 顶栏、单列重排）意外破坏交互」的回归。
- **锚点链 2 项 + footnote 1 项**：见 12.1/12.2。
- 旧断言 80 项语义零删改（任务书硬约束）；新增均为追加块。

### 12.4 S37：维持 excerpt，不再尝试（任务书任务 4）

无机构渠道（外部约束，r1–r4 一致）。S38/S39 note 的免检索指引 r4 已加；本轮沿用「已加免检索
指引」表述，未做任何新检索。

### 12.5 内容饱和判断（径拒新增内容，留档理由）

本轮**零新增事实**：锚点链是导航层重构，footnote 口径是既有 title 文本的复制。判断依据：
内容已历 r1–r5 五轮审校，47 来源 / 74 术语 / 9.4 表 12 行的命题密度已饱和；r4 五项建议全部为
工程/可导航性向且本轮已执行前四项；任务书明示「若判断内容已饱和，本轮工程项即为全部交付」。
后续若有实质增量，唯一路径是外部渠道（S37 全文订阅、新来源入库如 FOCS 2026 论文集），
非「写」所能制造——不为字数而写。
