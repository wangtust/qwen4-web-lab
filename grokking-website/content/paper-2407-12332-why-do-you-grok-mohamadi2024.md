## <span class="sec-no">§1</span>研究问题与贡献

**空缺**：lazy→rich 叙事在 toy 回归上成立（Kumar et al. 2024，站内 2310.06110 深读页），但 grokking 的「原始问题」——模加法——缺少严格理论。UBC/TTIC/北大的 ICML 2024 论文（arXiv:2407.12332v1）自设两个根本问题（[[p.2]]–[[p.3]]）：① 为何五花八门的架构在训练初期（核区）都不泛化——是各类核碰巧共享某性质，还是模加任务本身的性质？② 弱正则化如何鼓励网络在**后期**学到可泛化特征？并以两层 MLP（二次激活，Gromov 2023 同架构）上的严格分析作答。

**四条主要结论**（[[p.1]] 摘要、[[p.3]] 贡献列表，均回原文核实）：

1. **核区下界**：梯度 descent 早期（核区近似成立时），任何**置换等变**模型在模加上要达到小 population error，**必须看到至少常数比例（Ω(1)）的全部数据点**——回归设定 n=Ω(p³)（Theorem 3.4，[[p.8]]）、分类设定 n=Ω(p²)（Theorem 4.3，[[p.11]]）；
2. **逃逸后样本效率**：以**零训练损失 + 有界 ℓ∞ 范数**实现的两层二次网络，用少得多的训练点即可泛化——回归：数据比例 Õ(1/p) 即可（n=ω̃(p²)，Theorem 3.6，[[p.8]]）；分类：零一损失意义下比例 Õ(1/p^{1/3})（n=Ω̃(p^{5/3})，Theorem 4.5，[[p.13]]）；
3. **存在性 + 可寻性**：这样的网络存在（Proposition 3.8 的 Fourier 构造，[[p.9]]），且带小 ℓ∞ 正则的梯度下降能找到（实验 Fig.3/4 实测 ℓ∞ 范数不随 p 增长，[[p.9]]–[[p.10]]、[[p.14]]）；
4. **时序实证**：这些网络与单层 transformer 都**只在 initially overfitting 之后**才离开核区（eNTK 变化在拟合训练集前可忽略、之后剧增，Fig.2/5，[[p.6]]、[[p.14]]）。

任务形式：$a+b\equiv c\pmod p$，$a,b,c\in\mathbb{Z}_p$（式 (1.1)，[[p.3]]）；回归任务（平方损失判断 (1.1) 是否成立，标签缩放使零预测器的 population 平方损失为 $p$，以允许有界 $\|\theta\|_\infty$，[[p.4]] 脚注 2）与分类任务（交叉熵 p 类）都分析；离散无噪设定下不同数据点有限：回归 $p^3$ 个、分类 $p^2$ 个（[[p.3]]）。

**对问题①的答案**：该任务对置换等变核方法**本质难**——源于其固有的对称性（[[p.3]]、§3.1.2）；且核区网络**能**达到零训练误差（Theorem 3.1，[[p.7]]），这解释了为何各架构/损失/算法上普遍观察到「剧烈过拟合+差泛化」（Power 2022；Liu 2022；Gromov 2023）。**对问题②的答案**：$\ell_\infty$ 范数是有效且实际相关的复杂度度量——与 Adam 的隐式偏置 closely related（Xie & Li 2024：AdamW 只收敛到 $\ell_\infty$ 约束优化的 KKT 点；Zhang et al. 2024：Adam 在线性模型上收敛到 $\ell_\infty$ 最大边际解，作者 conjecture 可推广到齐次模型，[[p.4]]–[[p.5]]）；回归设定靠小 $\ell_\infty$ 范数、分类设定靠大 $\ell_\infty$ 归一化边际，两者都可证明以远少于核区所需样本泛化。

**与 Gromov 的分歧（脚注 1，[[p.1]]）**：「Gromov (2023) claims this solution is the one found by gradient descent, but this did not seem to be the case in our experience.」——Gromov 声称其解析构造即 GD 实际找到的解，本文作者的经验观察并不支持；本文另给独立构造（Proposition 3.8）并实测 GD 找到小 $\ell_\infty$ 解。

## <span class="sec-no">§2</span>原理与推导

**架构与训练**（[[p.4]] §2）：$f(\theta;(e_a,e_b))=V\,(W(e_a,e_b))^{\odot 2}$，$W\in\mathbb{R}^{h\times 2p}$、$V\in\mathbb{R}^{p\times h}$，无偏置、二次激活（Gromov 2023 同架构）；输入为 one-hot 拼接 $(e_a,e_b)\in\mathbb{R}^{2p}$，故隐单元 $j$ 的预激活为 $W_{j,a}+W_{j,p+b}$（两列之和，**不是**标量 $a+b$）。训练 = 梯度下降 + 微小 $\ell_\infty$ 正则 $\lambda\|\theta\|_\infty$（式 (2.2)），意在模拟 Adam(AdamW) 的隐式偏置。

<div class="site-math" markdown="1"><span class="math-kind">原文构造走读 · Proposition 3.8：零损失 + 有界 ℓ∞ 解的 Fourier 构造（附录 F，非本站发明）</span>
**目标**：对 $h\ge 8p$，零 population 损失解集 $\Theta^*$ 非空，且 $\min_{\theta\in\Theta^*}\|\theta\|_\infty$ 有显式小上界（原文式含 $\sqrt{h/8p}$ 与 $3^{k-1}$ 因子，精确形式以原文为准）。**构造**（附录 F，[[p.40]]–[[p.41]]）：先造 $h=8p$ 的解——8 个 $p\times 2p$ 矩阵 $W^{(1)},\dots,W^{(8)}$ 作第一层，元件为 $\cos\frac{2\pi kn}{p}$、$\sin\frac{2\pi kn}{p}$（$a$ 半侧）与 $\pm\cos\frac{2\pi km}{p}$、$\pm\sin\frac{2\pi km}{p}$（$b$ 半侧）的符号/三角组合（如 $W^{(1)}$ 取 $+$cos/$+$cos、$W^{(2)}$ 取 $+$cos/$-$cos、$W^{(3)}$/$W^{(4)}$ 取 $\pm$sin/$\pm$sin、$W^{(5)}$/$W^{(6)}$ 取 $\pm$sin/$\pm$cos 等，共 8 组）。因预激活是 $W_{j,a}+W_{j,p+b}$ 之和、激活为平方，展开的交叉项生成 Fourier 基的乘积结构（$\cos_a\cos_b$、$\sin_a\sin_b$、$\sin_a\cos_b$ 等）；第二层 $V$ 按输出类 $c$ 组合这些项，完成 $\mathbb{Z}_p$ 上的 Fourier 反演，合成指示结构 $\mathbf{1}[a+b\equiv c]$。所有元件为三角函数、模长 $\le 1$，故 $\ell_\infty\le 1$。**加宽技巧**：模型对参数 3-齐次，把前 $8p$ 个神经元复制 $\sqrt{h/8p}$ 量级份、每份按 $3$ 的幂缩小幅度，即可在 $h>8p$ 时进一步压低 $\ell_\infty$ 而不改变输入输出函数（[[p.40]]）。作者注明构造受 Gromov (2023) 与 Nanda et al. (2023) 的类似构造启发；Morwani et al. (2024) 在并行工作中给出类似构造。（注：本页初稿曾以「relu 激活 + 标量 $a+b$ 输入」的虚构手算例解释此点——与原文架构（二次激活 + one-hot 输入）不符，已按深读纪律替换为上述原文构造。）
</div>

**下界的机制：对称性，不是谱**（§2 定义 + §3.1.2，均回原文核实）：学习算法的**等变性**定义（Definition 2.2：$A(\{T(x_i),y_i\})\circ T\overset{d}{=}A(\{x_i,y_i\})$）；核方法定义（Definition 2.3）；Theorem 2.4：核回归是 $G_X$-等变的 **当且仅当** 核 $K$ 对 $G$ 等变（[[p.5]]）。模加数据上的置换群 $G_X=(e_a,e_b,e_c)\mapsto(e_{\sigma_1(a)},e_{\sigma_2(b)},e_{\sigma_3(c)})$（Definition 3.2）；**Theorem 3.3**：两层二次网络 + 基于梯度的更新（GD 为例）在模加回归上是 $G_X$-等变的学习算法——且适用于**实际 GD 过程**，不只是 NTK 近似（[[p.7]]）；分类设定同样成立（Proposition 4.2，[[p.11]]），且对 Adam 等自适应算法亦成立（Corollary C.7，[[p.11]] 脚注 7）。等变 + 均匀分布 ⇒ 学真值 = 同时学所有置换版本 ⇒ **Theorem 3.4**：$n<Cp^3$ 时任何置换等变核方法的期望 population $\ell_2$ 损失 $\ge\frac{1}{2}L_{\ell_2}(\Psi_0)=p/2$（与全零预测器同量级，[[p.8]]）；一般化版本 Theorem 3.5（informal）：$m$-summand 模加、$n<Cp^m$ 量级数据时期望损失至少 $\Omega(p)$（[[p.8]]）。**Theorem 3.1**（[[p.7]]）：宽 $h>36\rho_c\log(n/\delta)$ 时 eNTK 核回归可零训练误差插值任何一致标签（$\rho_c$=最频 $c$ 值出现次数；常规设定 $n=\tilde\Omega(p\log p)$ 下阈值 $h=\tilde\Theta(n/p)$）——「能插值」与「不能泛化」在核区同时成立。

**上界的机制：乐观速率 + PAC-Bayes**：回归侧——Proposition 3.7：任何 $\|\theta\|_\infty\le R$ 的插值解，population 损失 $\le C\cdot R^6h^2/n\cdot\sqrt{p\log^3 n+\log(1/\delta)}$ 型上界（证明用有界 $\ell_\infty$ 网络的 Rademacher 复杂度 + Srebro et al. 2010 的「乐观速率」，[[p.9]]）；Theorem 3.6 汇总为「小 $\ell_\infty$ 插值解在 $n=\tilde\omega(p^2)$、$h=\Omega(p)$ 时与核区形成**严格分离**」（分类错误率 $\le\frac{2}{p}L_{\ell_2}$ 随之趋零，[[p.9]]）。分类侧——Theorem 4.6：归一化边际 $\gamma/r^3=\tilde\Omega(\sqrt{h})$ 时，0-1 误差 $\le$ 训练边际损失 + 一个小的高概率项（精确形式见原文 Eq.4.4；证明：参数高斯扰动下输出 logits 稳定 + Neyshabur et al. 2018 Lemma 1 的 PAC-Bayes 边际界，[[p.13]]）；Theorem 4.5：归一化 $\ell_\infty$ 边际 $\Omega(p)$ 的插值解 $L_0\le\tilde{O}(\sqrt{p^{5/3}/n})$（[[p.13]]；最大归一化边际至少 $\Omega(p)$ 由 Proposition 3.8 保证）。结合 Lyu & Li (2020) Theorem 4.2：数据足够时 GD 终将找到泛化解（[[p.14]]）。

**原文内部小出入（如实并列）**：[[p.6]] 引言称 Theorem 3.6 要求「宽度大于 $4p$」，定理陈述（[[p.8]]）为 $h\ge 8p$，Fig.3 实验用 $h=4p$——三处常数不一致，原文未调和。

## <span class="sec-no">§3</span>证据与复现

- **Fig.2（回归，$p=47$，[[p.6]]）**：初始化尺度 $\alpha\in\{0.1,0.05,0.01,0.005\}$——缩小初始尺度可缓解 grokking、最终消除训练/测试准确率差距（代价：两边都变慢）；右图 eNTK 在过拟合后仍显著变化（[[p.10]] 补充：过拟合后 eNTK 变化大几个量级 → 特征学习主要发生在其后；eNTK 用 Mohamadi et al. 2023 的近似、20,000 随机点）。作者解读：「grokking is indeed caused by a delayed transition from kernel (overfitting) to rich (generalizing) regime」。
- **Fig.3（回归，$p=313/433$，[[p.9]]）**：$h=4p$、$\ell_2$ 损失 + $10^{-4}$ $\ell_\infty$ 正则、$2\times p^{2.25}$ 训练样本（占 $p^3$ 的一小部分）——样本多于 $\Omega(p^2)$ 时发生泛化（Proposition 3.7 的预测）；grokking 后 $\ell_\infty$ 范数对不同 $p$ 保持同一量级（与构造一致）。
- **Fig.1（分类，[[p.14]] 引）**：减小初始化尺度可调节 grokking（过拟合与泛化的差距可大可小）；eNTK 直至过拟合前变化极小——「只要网络还在核区，不看到常数比例数据就不可能泛化」。
- **Fig.4（分类，[[p.14]]）**：GD + $10^{-20}$ $\ell_\infty$ 正则、$n=2p^{5/3}$、lr=10——$\ell_\infty$ 范数不随 $p$ 增长。
- **Fig.5（单层 transformer，[[p.14]]、附录 A.3 [[p.19]]）**：full-batch GD、lr $\eta=0.25$、$\ell_\infty$ 正则 $10^{-20}$、$2\times p^{5/3}$ 样本、PyTorch 默认初始化（迁移到 JAX）——eNTK 在拟合整个训练集前变化可忽略、之后剧增：「minimal feature learning until past overfitting」；Theorem 3.3 的等变性经小幅修改（纳入共享嵌入）亦适用于 transformer——Power 2022 的原始 transformer grokking 可能同一机制。
- **实现**（附录 A，[[p.19]]）：JAX 框架、NVIDIA V100/A100；回归数据 $2\times p^{5/3}$（附录设定；Fig.3 专用 $2\times p^{2.25}$）、He 初始化。
- **原文未报告**：下界常数 $C$ 的显式数值；transformer 上的**定理**（只有等变性延拓 + 实验，无样本复杂度定理）；理论网络与真实 transformer 的定量对应。

## <span class="sec-no">§4</span>结论与局限

**结论**（[[p.1]] 摘要）：「our results strongly support the case for grokking as a consequence of the transition from kernel-like behavior to limiting behavior of gradient descent on deep networks」——核区下界（不可能性）+ 隐式偏置上界（可能性）+ 时序实证（核区→rich 区的实际轨迹）三线合围。

**适用条件与局限**：两层二次激活 MLP（非真实 transformer）；置换等变假设（模加的结构性质，亦是下界的支点）；微小 $\ell_\infty$ 正则模拟 Adam 隐式偏置（其有效性依赖 Xie & Li / Zhang et al. 的 conjecture 级证据）；回归设定作者自认「可能是比分类更不自然的模加建模方式，但有有用的理论工具」（[[p.5]]）。

### 自测题
**问 1**：本文的下界定理为什么排除了「核区里碰运气 grok」的可能？
**答**：因为下界的机制是**对称性**而非容量运气：GD 在模加上是置换等变的（Theorem 3.3，适用于实际 GD 而非仅 NTK 近似，且延伸到 Adam），而数据分布均匀不变——学真值等于同时学所有置换版本；任何等变核方法在 $n<\Omega(N)$ 时期望损失与全零预测器同量级（Theorem 3.4/4.3）。这不是「没调好」而是等变约束下的**不可能性**。（注：本页初稿曾把机制归为「核特征谱弥散」——原文的下界走等变性论证，不走谱论证，已径正。）grok 只能发生在离开等变核区、进入小 $\ell_\infty$/大边际解空间之后。

**问 2**：为什么本文用 $\ell_\infty$ 范数/归一化边际作复杂度度量，而不是更常见的 $\ell_2$？
**答**：因为 grokking 的经典实验设定就是 Adam/AdamW（Power et al. 2022：AdamW 下现象更显著），而 Adam 的隐式偏置恰是 $\ell_\infty$ 方向的（Xie & Li 2024：AdamW 只收敛到 $\ell_\infty$ 约束 KKT 点；Zhang et al. 2024：线性模型上 Adam → $\ell_\infty$ 最大边际，本文 conjecture 推广到齐次模型）；且模型对参数 3-齐次，复制神经元可压 $\ell_\infty$（Proposition 3.8 的加宽技巧）。注意与 Varma/Kumar 的「$\ell_2$ 范数」语言区分：Kumar 说泛化解 $\ell_2$ 范数**更高**（站内 2310.06110 深读页附录 9），Mohamadi 说泛化解 $\ell_\infty$ 有界——两者不矛盾（复制加宽可增 $\ell_2$ 而保 $\ell_\infty$），但说明「范数」作为判据在不同论文里指不同对象。

## <span class="sec-no">§5</span>论文关系

**明确引用**（均回原文核实）：Power et al. 2022（原始问题；Adam/AdamW 观察；数据比例阈值观察被 Theorem 4.5 确认，[[p.13]]）；Gromov 2023（同架构；脚注 1 记载「构造≠GD 所找到解」的分歧）；Kumar et al. 2024（lazy→rich 框架的转述与「两个根本问题」的提出，[[p.1]]–[[p.3]]）；Nanda et al. 2023（构造灵感；数据阈值观察）；Liu et al. 2022/2023、Varma et al. 2023、Thilak et al. 2022、Notsawo et al. 2023、Levi et al. 2024、Rubin et al. 2024（引言的机制分类地图，[[p.1]]）；Barak et al. 2022、Bhattamishra et al. 2023（稀疏 parity）、Charton 2024（GCD）、Lyu et al. 2024（矩阵补全、k-sparse 线性预测器）、Li et al. 2022（对角线性预测器上的延迟泛化，「perhaps earlier observed」）、Xu et al. 2024（XOR）（grokking 超出模加的证据链，[[p.1]]）；Xie & Li 2024 / Zhang et al. 2024（Adam 的 $\ell_\infty$ 隐式偏置，[[p.4]]–[[p.5]]）；Srebro et al. 2010（乐观速率）；McAllester 2003（PAC-Bayes）；Neyshabur et al. 2018（边际泛化界）；Lyu & Li 2020（最大边际 Theorem 4.2，与 Theorem 4.5 合并给出「数据足够时 GD 终将泛化」）；Morwani et al. 2024（并行构造）；Mohamadi et al. 2023（eNTK 近似）；Abbe & Boix-Adsera 2022（等变性对学习效率的限制，§5）；Raab & Steger 1998（$\rho_c$ 的集中）；Jacot/Arora/Lee（NTK）；Chizat/Moroshko/Telgarsky（小初始化代价）；Álvarez et al. 2012（矩阵值核）。**被引**：ACM 综述 §4.4 把本文列为核区假说的支持证据——「核区中运行的网络在模加任务上不看到几乎全部训练数据点就无法泛化；一旦逃逸核区，就能以更小的数据比例、在有界权重范数下泛化」，其 Fig.5 重绘自 Kumar 2310.06110；Kumar 深读页（站内）§5 已记录本文对 Kumar 两个开放问题的作答；topic-delay 页 B2（核/富区）与 C4（最大边际）两条假说均指向本文。

**编辑归类**：「为什么延迟」家族 B（核/富区）的严格化终点——Kumar 给动力学的 toy 版本，本文给模加上的**信息论下界 + 隐式偏置上界**版本；与 Nanda 时钟算法构成「电路存在性 ↔ 样本复杂度下界」的双向印证：理论说逃逸后样本需求骤降（$\tilde\omega(p^2)$/$\tilde\Omega(p^{5/3})$），机制逆向说逃逸后的电路正是稀疏傅里叶电路（Proposition 3.8 的构造本身即 Fourier 构造）。对 topic-delay §5 开放问题 1（lazy→rich 与电路竞争是否同一现象）：本文提供了统一两者的词汇——Varma 的「记忆/泛化两族电路」对应「核区插值解 vs 小 $\ell_\infty$/大边际解」，而「哪族电路胜出」的判据从「$\ell_2$ 范数更低」（Varma）被替换为「$\ell_\infty$ 范数有界 / 归一化边际大」（本文）与「线性化程度」（Kumar）——「电路竞争」的严格化方向是**隐式偏置的选择**，而非电路间的静态效率比较。三角对照全景：Liu（表征几何）/ Thilak（优化失稳）/ Kumar（动力学路径）/ Mohamadi（不可能性下界 + 隐式偏置），四篇对「wd/正则是否必要」的回答一致：非必要、但常加速（本文以微小 $\ell_\infty$ 正则**模拟** Adam 偏置，是「加速器」路线的严格化）。