## <span class="sec-no">§1</span>研究问题与贡献

**空缺**：Power et al. 报告 grokking 后，2022 年第一批解释里走**实证/优化动力学**路线的是 Apple 的这篇 preprint（arXiv v2，2022-06-13）：训练极晚期（作者称 **TPT**，Terminal Phase of Training——训练准确率早已完美、损失极低的阶段）是否存在某种**优化异常**本身在制造「先拟合后泛化」？作者发现 **slingshot（弹弓）机制**——自适应优化器在 TPT 的循环失稳-再稳定（[[p.1]] 摘要）。作者自陈：该机制「不 follow 任何已知的优化理论」，且不做严格数学定义（「removed all attempts at a more rigorous mathematical definition, which we feel would only serve as a distraction」，[[p.9]]）。

**五项观察**（Slingshot Effect 的实证定义，[[p.2]] 编号 1–5）：
1. TPT 期间训练在稳定/不稳定 regime 间**循环**；最显眼的 artifact 是**最后一层权重范数**的循环行为——快速生长期与平台期交替、中间有尖锐相变；
2. 训练分类完美**之后**范数仍快速增长；发生尖锐相变时模型开始**误分类训练样本**，伴随训练损失尖峰与分类层范数增长停止（进入平台）；
3. **特征图（分类层之前的表征）在范数生长期几乎不变**，在相变时刻 receive a rapid update——内部表征在跳变时更新；
4. 相变通常伴随**泛化跃升**（验证准确率跳变，即 [17] 的 dramatic 情形）；
5. **无显式正则时，grokking「almost exclusively」发生在 slingshot 起始处；无 slingshot 则无 grokking**（[[p.1]] 摘要、[[p.9]] 结论重申）。

**Slingshot Effect 定义**：从范数生长期开始、到范数平台期结束的**完整循环**；单个 run 通常出现多次（[[p.2]]）。主观察例（Fig.1，[[p.1]]）：FCN + 200 个 CIFAR-10 样本 + Adam，多次循环被红色虚线框标出。

**一句话直觉**：交叉熵按设计持续把分类层范数推大（margin 方向收敛但模长发散）→ 损失面曲率随之变大 → 自适应优化器的小梯度方向被放大到失稳 → 权重被「甩」进参数空间的另一区域（损失尖峰）→ 新区域重新平衡（平台），循环往复；每次甩动恰好是内部表征更新、泛化跃升的时刻。

### 实验设置速览（均核自原文）

| 项目 | 设定 | 出处 |
|---|---|---|
| 主设定 | Power et al. 的模除任务 $a\div b=c \pmod p$；**decoder-only transformer**：2 层、宽 128、4 头，约 450K 可训练参数 | [[p.4]]、[[p.20]] |
| 主设定优化器 | Adam：lr $=10^{-3}$、wd $=0$、$\beta_1=0.9$、$\beta_2=0.98$、$\epsilon=10^{-8}$、前 10 步线性 warmup、batch 512 | [[p.4]] |
| division 观察窗 | 训练 acc 约 step 300 已达高位；验证 acc 到 $10^5$ 步才开始改善；**验证损失呈双下降**（先降、再升、骤降至零） | [[p.4]] |
| 特征变化度量 | 逐层相对变化 $\lVert h^l_{t+1}-h^l_t\rVert/\lVert h^l_t\rVert$（Fig.2e/f 从 10K 步起画） | [[p.4]] |
| $\epsilon$ 扫描（division） | $\epsilon\in\{10^{-8},10^{-7},10^{-5}\}$：$\epsilon$ 越小循环越多、grok 越早；$10^{-5}$ 无 slingshot 亦无 grokking（500K 步仍无泛化） | [[p.6]]–[[p.7]] Fig.4 |
| 算法数据集族 | Power 的运算表（$p=97$）：四则运算、$a^2+b$、$S_5$ 群乘法等 17 式 × 多种 train/val 切分；B.3 共 **18 个数据集**全部观察到 slingshot+泛化 | [[p.20]]、[[p.24]]–[[p.25]] |
| ViT/CIFAR-10 | 12 层、宽 384、12 头；训练样本 10K–50K；lr $\in\{10^{-4},3\times10^{-4},10^{-3}\}$（原文排版「3.10e−044」，按上下文推断为 $3\times10^{-4}$）、1 epoch warmup | [[p.7]] |
| 合成数据（MLP） | 128 维、3 个信息维、8 类（类中心=3 维超立方体顶点+高斯簇）、125 个随机维；256 训练+256 验证样本；4 层 FCN + Adam（JAX 实现）；**低维数据不产生 slingshot，随机投影到高维是设计关键** | [[p.16]]、[[p.8]] |
| SGD 对照 | SGD+momentum 0.9、lr $\in\{10^{-3},10^{-2},10^{-1}\}$、**1.5M 步**（为 Adam 的 3 倍，给足收敛时间）、division 50/50：无 slingshot、无 grokking、无泛化 | [[p.23]]–[[p.24]] |
| wd 扫描 | AdamW，wd $\in\{0,0.1,0.2,0.4,0.6,0.8,1.0\}$ | [[p.32]] |
| 归一化方案 | 分类层 $w/\lVert w\rVert$、$f(x)/\lVert f(x)\rVert$，logit $=w\cdot f(x)/\tau$，$\tau\in\{0.1,0.25,0.5,0.75,1.0\}$ | [[p.34]] |

## <span class="sec-no">§2</span>原理与推导

**失稳-再稳定叙事**（[[p.5]]「Why does Slingshot happen?」）：范数增长持续进行，直到损失面曲率变得很大——「小梯度方向被放大」，把权重 effectively "flinging" 进参数空间的另一区域，如弹弓甩出弹丸。量化尝试：把参数分成表征（分类层前）与分类（最后一层）两组，测各组相对初始化的**余弦距离**——经历 slingshot 的 checkpoint 表征余弦距离更大（结果见 §3）。

<div class="site-math" markdown="1"><span class="math-kind">本站补充推导 · $\epsilon$ 二次模型走读：为什么 $\epsilon$ 控制 slingshot（论文 §3.1 原推导路线，非本站发明）</span>
初稿曾用一个虚构的一维手算例（自设曲率项 $H=1+\alpha|w|$）解释尖峰，现替换为论文自己的分析（[[p.5]]–[[p.6]]，受 Cohen et al. [4] 启发）。取二次代价 $L(A,B,C)=\tfrac12 x^\top A x+B^\top x+C$（$A$ 对称正定，全局极小 $x^\star=-A^{-1}B$，梯度 $g=Ax+B$），用「简单自适应步」$x_{t+1}=x_t-\mu\, g/(\lvert g\rvert+\epsilon)$（逐元素）。误差 $e_t=x_t-x^\star$ 满足 $e_{t+1}=M_t e_t$，$M_t=I-\mu\,\mathrm{diag}(1/(\lvert Ae_t\rvert+\epsilon))A$（Eq.1）。**收缩条件**：谱范数 $\lVert A\rVert_s<2\epsilon/\mu$ 时 $M_t$ 对一切 $t$ 是压缩映射、必收敛——对比普通 GD 的条件 $\lVert A\rVert_s<2/\mu$：$\epsilon$ 把「允许的最大曲率」显式写进了分母。推论链：$\epsilon$ 越小 → 对曲率的要求越苛刻 → 网络必须收敛到**低曲率极小点**才能稳定，否则失稳甩出（=slingshot）；且训练损失很低时梯度及其矩都很小，$\epsilon$ 在分母中比重上升——这正是 TPT 才出现该机制的原因。**可检验预测**（论文提出并在 division 上验证）：增大 $\epsilon$ 应放宽曲率限制、消除 slingshot 证据。注意：该模型只约束「二次型 + 逐元素自适应步」的玩具情形，深度网络上的对应是启发式的；且合成数据上 $\epsilon$ 的效应非单调（见 §3 并列）。
</div>

**曲率测量**（[[p.5]]–[[p.6]] Fig.3）：沿轨迹定义局部曲率 $\frac{1}{\lVert u_t\rVert^2}u_t^\top H_t u_t$（$u_t$=优化器实际更新向量，$H_t$=局部 Hessian）。在加/减/乘/除四个算法数据集上，**范数每次进入平台时曲率度量瞬时达峰再回落**——与「曲率过大触发甩动」的假说一致。

**与相邻机制的区分**（§2 Related Work，[[p.3]]，均回原文核实）：
- **catapult**（Lewkowycz et al. [11]）：vanilla/SGD + **大的初始 lr**、训练**早期**、损失先升后降、**不循环**——slingshot 是自适应优化器、**TPT 晚期**、循环多次；
- **Edge of Stability**（Cohen et al. [4]）：全批量 GD 的 progressive sharpening（Hessian 最大特征值升至 $\approx 2/\eta$）——同样晚期出现，但那是 GD、slingshot 是 Adam/AdamW/RMSProp；
- **最大边际理论族**（Soudry et al. [19]、Wang et al. [22]、Lyu & Li [13]）：可分数据上 GD/自适应优化器方向收敛到最大边际解；损失率 $O(1/t)$、margin 率 $O(1/\log t)$（[19]）；齐次网络+指数型损失下损失率 $O(1/(t(\log t)^{2-2/L}))$（[13]，$L$=齐次阶数）。**注意**：这是**损失下降率**而非范数增长率（初稿曾把两者混为一谈，已径正）；且论文指出这些理论**都解释不了范数的循环行为**（[[p.3]]）。原文内部还有一处不一致如实并列：[[p.2]] 转述 [19] 时称范数以 $O(t)$ 增长，[[p.3]] 又称 [19] 指出范数按**对数率** $O(\log t)$ 增长——两处相差甚远，原文未调和。

**理论含义**（[[p.3]]）：自适应优化器的收敛理论通常要求 $L$-smooth 代价、有界随机梯度、递减步长、稳定收敛——slingshot 的「极大梯度+尖峰+循环」与这些假设正面冲突。作者据此「对现有工作理论解释 slingshot 的能力表示怀疑」，并呼吁修正理论分析。

## <span class="sec-no">§3</span>证据与复现

- **主观察与普遍性**（[[p.5]]）：算法数据集（Power 全家）+ CIFAR-10 + 合成高斯数据；transformer + MLP + 深线性模型；Adam/AdamW/RMSProp 下**证据遍布所有实验**。反例同样明确：**Adagrad、SGD、SGD+momentum 观察不到**（[[p.5]]；SGD 的系统对照见下）——「指向该机制跨架构/数据集的普遍性」是就自适应优化器内部而言。
- **跨架构细节**（附录 A）：ViT 1000 张 CIFAR-10（12 层、10M 参数）出现 **5 个清晰循环**（[[p.13]]）；VGG11（无 BN）200 样本、6 层 FCN 200 样本均多阶段 slingshot（[[p.14]]–[[p.15]]）；**6 层深线性模型**上 AdamW/RMSProp 有、**全批量 GD 无**——作者由此推测「自适应优化器用归一化计算更新」这一做法本身可能是根源（[[p.15]]）。
- **$\epsilon$ 因果干预**（division，Fig.4，[[p.6]]–[[p.7]]）：$10^{-8}$（Adam 默认）多循环；$10^{-7}$ 减少；$10^{-5}$ 无 slingshot 亦无 grokking。跨算法数据集（Fig.5，[[p.8]]）：低 $\epsilon$ 出 slingshot、高 $\epsilon$ 消失；**绿点=slingshot+grok 同时、蓝点=只 slingshot 不 grok、红点=都无**——grokking 与 slingshot 共现。
- **$\epsilon$ 效应的非单调（如实并列）**：合成数据上 $\epsilon=10^{-5}$ 反而给出**最高**验证准确率、且该模型**经历** slingshot（[[p.17]] Fig.14，绿色标注）——与 division 上「$10^{-5}$ 无 slingshot」相反。原文未解释这一数据集依赖；「增大 $\epsilon$ 消除 slingshot」的预测并非处处成立。
- **$\beta_1/\beta_2$ 扫描**（[[p.19]] Fig.15/16）：$\beta_1=\beta_2=0$（关掉矩的指数滑动平均）slingshot 仍出现；$\beta_1>0.2$ 且 $\beta_2=0$ 的组合训练发散；经历 slingshot 的模型最佳验证准确率出现在**很晚**（示例中 60000 epoch 之后）。
- **余弦距离结果**（附录 B.1，[[p.20]]–[[p.23]] Fig.17–19）：分类参数比表征参数**更早远离初始化**；有 slingshot 的 run（$\epsilon=10^{-8}/10^{-7}$）表征参数走得更远，无 slingshot 的（$10^{-5}/10^{-4}$）保持低值——「slingshot 可能有把表征参数推离初始化的有益效果，最终帮助泛化」（[[p.22]]–[[p.23]]，作者措辞为 may）。
- **ViT×CIFAR-10 子集**（Fig.6，[[p.9]]）：最佳测试准确率**典型地出现在 slingshot 开始之后**（绿「post-slingshot」），少数组合在首个 slingshot 之前达到最佳（蓝「pre-slingshot」），红=无 slingshot；与 Power「grokking 只在窄 lr 窗口出现」的观察一致。全量 CIFAR-10（50K，更大 ViT，[[p.16]]–[[p.17]]）：多次 slingshot，**测试准确率峰值出现在 slingshot 之后的 epoch、最大值出现得很晚**。
- **wd 对照**（附录 C.1，[[p.32]]）：wd 增大 → slingshot 与 grokking **都消失**、验证准确率**更快**到达高位——但损失/准确率曲线**仍不稳定**；作者结论：slingshot 与 wd 都阻止范数无界增长，「slingshot 可能不是达到好泛化的唯一途径」，且 wd 并不解决训练不稳定——「需要替代方法来改善训练稳定性」。
- **归一化方案**（附录 C.2，[[p.34]]）：$\tau=0.25$ 在 division 与 multiplication 上是「拟合训练数据+无失稳+late grokking」的折中；subtraction 上失稳出现得很晚。与 wd 一起支撑 §3.3 的总结：**关键因子是阻止权重范数无界增长**，slingshot 只是（不自愿的）实现方式之一。
- **SGD 系统对照**（附录 B.2，[[p.23]]–[[p.24]]）：1.5M 步（3× Adam 预算）、三档 lr、momentum 0.9——无 slingshot、无 grokking、无泛化。
- **原文未报告 / 作者自报**：slingshot 时刻与 grok 时刻的**多 seed 定量对齐分布**（只有定性共现图）；尖峰后特征图**更新成什么**的机制描述（[[p.5]] 仅观察到 rapid update）；$\epsilon$ 非单调性的解释；对机制「lack a satisfactory theoretical explanation」（[[p.9]]）；SGD 只在 division 一个设定下系统对照。

## <span class="sec-no">§4</span>结论与局限

**结论**（§4，[[p.9]]）：<span class="badge b-teal">原文实验</span> + <span class="badge b-plum">部分解析（$\epsilon$ 二次模型）</span>。交叉熵+自适应优化器产生 slingshot 机制——「文献中未曾描述过的优化异常」；grokking 几乎总是出现在 TPT 的 slingshot 及其失稳区域中；这是自适应梯度优化器在 TPT 显现的**归纳偏置**，常以不同于 SGD 的方式促进泛化。开放问题（作者列出）：1) 范数平台的**因果因子**是什么？2) 有没有**不依赖这种偶然失稳**的更好泛化促进方式？——回答它们才能「把优化与正则化解耦、分别控制」。

**适用条件与局限**：分类模型+交叉熵+**自适应优化器**（Adam/AdamW/RMSProp）；SGD/Adagrad/全批量 GD 下未观察到；有显式 wd 时机制被替代（且泛化反而更快）；代价是**训练不稳定+训练时间延长**（[[p.8]]）；「失稳=隐式正则」的因果链是**假说**（<span class="badge b-amber">作者假说</span>），作者自陈无理论解释、并主动放弃了严格数学定义；综述 §4.3 还记录了反例方向——grokking 也在**不表现 slingshot 的模型**中被观察到（Levi 等的可解线性估计器模型，站内 2310.16441；其原文自述「我们的解释即使没有这些动态也成立」，[[p.2]] 其原文），以及**负正则**下（Golechha，站外 arXiv:2405.12755）——综述据此称「slingshot 不是泛化的唯一驱动」。

### 自测题
**问 1**：一个 run 用 Adam 训练模加任务，范数曲线平稳、无尖峰，训练早已拟合但测试不动。按本文预期会 grok 吗？
**答**：预期不会（或极晚）——核心实证规律是「无 slingshot 则无 grokking」（[[p.9]]）。应检查是否换用了显式正则（wd 走另一条机制路线且泛化更快，见附录 C.1）、是否误入 Adagrad/SGD 这类「无 slingshot」优化器，或观察窗是否太短（sgd 对照用了 3 倍步数才下结论，[[p.24]]）。

**问 2**：作者为什么说现有的最大边际理论（Soudry/Wang/Lyu-Li）解释不了 slingshot？
**答**：这些理论刻画的是**方向收敛**（趋近最大边际解）与**损失/范数的单调渐近率**（$O(1/t)$、$O(1/\log t)$ 型），而 slingshot 的特征是 TPT 的**循环失稳**——范数平台-暴涨交替、损失尖峰、特征图阶段性突变。单调率的语言里没有任何结构能产生循环（[[p.3]] 末段明确说 none of these papers can explain … the cyclical behavior）。这也是作者「对现有理论能力表示怀疑」（[[p.3]]）与 Prieto（数值稳定性，站内 2501.04697）一类工作存在的理由：现象本身在既有收敛理论的假设之外。

## <span class="sec-no">§5</span>论文关系

**明确引用**（均回原文核实）：Power et al. 2022 [17]（grokking 现象与全部实验设定，贯穿全文）；Lewkowycz et al. 2020 [11]（catapult，§2 区分）；Cohen et al. 2021 [4]（Edge of Stability 与二次模型灵感，[[p.3]]、[[p.6]]）；Soudry et al. 2018 [19]、Wang et al. [22]、Lyu & Li 2020 [13]（最大边际/渐近率族，[[p.2]]–[[p.3]]）；Kingma & Ba（Adam [9]）、AdamW [12]、RMSProp [20]、Adagrad [6]（优化器矩阵）；Vaswani et al. [21]（decoder-only transformer）、Dosovitskiy et al. [5]（ViT）、Simonyan & Zisserman [18]（VGG）；Power 数据集描述 [17]（附录 B 运算表，$p=97$）。**被引**：Omnigrok（2210.01117）引言把本文与 Liu 有效理论、Barak Fourier gap 并列为 Q1 的「部分回答」（[[p.1]] 其原文）；Notsawo（2306.13253）在景观侧对接本文（slingshot 点 $\lambda_{\min}$ 转负、grokking 几乎只在 slingshot 起始处）；ACM 综述 §4.3 将 slingshot 收录为独立假说并给出上述反例方向。

**编辑归类**：「为什么延迟」家族 A（优化动力学）成员，与 Detour States（Hu）、速率差（Levi）并列；与 Nanda 的 cleanup 阶段构成「跳变的两种读法」：本文读作**优化失稳**（循环多次、范数驱动），Nanda 读作**电路清理**（单次、伴随 Gini 陡升）——图解 1 的数据表状态列可对照两种形态。与 catapult（2003.02218，站内先声条目）的三维对照：优化器（自适应 vs SGD）、时机（TPT vs 早期大 lr）、形态（循环 vs 单次）。与 lazy→rich 叙事（Kumar/Mohamadi）有隐式接口：本文「特征在范数生长期冻结、相变时 rapid update」正是「大部分时间 lazy、跳变时发生特征学习」的优化侧表述；Notsawo 进一步实测「>98% 方差在 2 个 PCA 模态、大部分时间 lazy 区」。与 wd 解释的关系见 §3/§4：两者同效（阻止范数无界增长）但 wd 更快更稳——本文的价值更多在**揭示自适应优化器的晚期行为**而非给出最优训练方案。