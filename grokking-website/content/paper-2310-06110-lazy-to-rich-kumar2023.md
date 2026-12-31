## <span class="sec-no">§1</span>研究问题与贡献

**空缺**：2022–2023 年 grokking 的两大主流解释——Liu et al. 2022a（Omnigrok）与 Varma et al. 2023（电路效率）——都依赖 weight decay 与权重范数下降（[[p.3]]）。但作者给出反例：两层 MLP + 多项式回归、**vanilla GD、零 weight decay** 即 grok，且训练全程**参数权重范数在增长**（[[p.2]]–[[p.3]]，§3 标题直书「WEIGHT NORM AND WEIGHT DECAY CANNOT EXPLAIN GROKKING」；模加版反例见附录 8.3，与 Gromov 2023 一致，[[p.13]]）。

**提案**：grokking = 从 **lazy（核/线性化）训练动态到 rich（特征学习）动态**的相变（[[p.1]] 摘要）。图景（[[p.2]] Fig.1(a)）：MSE 损失下 GD 先在仿射子空间 $w_0+\mathrm{span}\{\nabla_w f|_{w_0}\}$ 内找到训练极小点（= 初始 NTK 的核回归解 $w_{lazy}$）；若网络离开线性化区域，权重可走出该子空间、收敛到泛化更好的另一解 $w_{feature}$。作者假设：文献中的「记忆解」≈ 早期 lazy 动态，grokking = 晚期线性化近似失效、网络提取特征（[[p.4]] §4）。

**操作性定义**（[[p.2]] 脚注 1）：lazy = 输出 $f$ 可移动很大而 $\nabla_w f$ 近似不变（不改内部特征）；rich = 特征显著变化。论文交替使用 lazy / kernel regime / linearized model 三名。

**贡献**（[[p.2]]–[[p.3]] 列表）：① 无 wd 的两层 MLP grok 例，与现有理论不一致；② 理论+实验：grokking 与 lazy→rich 转变关联，且可被两参数调节——**尺度参数 $\alpha$**（缩放输出 → 特征学习速率 → 懒惰度）与 **NTK-任务对齐度**（初始 NTK 与标签 $y(x)$ 的对齐，以 CKA 度量）；③ **Goldilocks 训练集大小**：太少无法泛化、太多则训练损失全程追踪测试损失——**无限数据极限下 grokking 不可能**（[[p.2]]）；④ MNIST、单层 transformer、student-teacher 上同一机制「out of the box」成立的证据，并给出构造能 grok 的标签的方法。

**诱导 lazy 的等价途径**（[[p.4]]–[[p.5]] §4.1）：大宽度、大初始权重（Chizat et al. 2019——作者以此解释 Liu/Varma 为何观察到「大初始权重范数 ↔ grokking」的关联）、标签重缩放 $y\to\alpha^{-1}y$（Geiger et al. 2020）、输出重缩放 logits $\to\alpha\cdot$logits（Chizat et al. 2019）；Fig.7 显示初始权重尺度 $\sigma$ 与 $\alpha$ 效果等价（[[p.13]] 附录 8.2）。主文采用输出重缩放：$\alpha\to\infty$ 极限 Eq.1 精确成立，网络推理时即线性模型（MSE 下=初始 NTK 核回归）。

## <span class="sec-no">§2</span>原理与推导

**玩具模型**（[[p.5]] §5，Eq.3）：高维多项式回归上的两层委员会机器（readout 权重固定为 1——带 readout 的完整两层 MLP 机制相同，只是核不再只是 $(\bar w, M)$ 的函数，[[p.5]] 脚注 2、[[p.18]] 附录 12）：

- $f(w,x)=\frac{\alpha}{N}\sum_{i=1}^{N}\phi(w_i\cdot x)$，激活 $\phi(h)=h+\frac{\epsilon}{2}h^2$；
- 目标 $y(x)=\frac{1}{2}(\beta^\star\cdot x)^2$（纯二次、无线性分量）；
- 输入 $x\sim\mathcal{N}(0,D^{-1}I)$，固定训练集 $P$ 个样本。

**充分统计量**（[[p.5]] Eq.4）：$\bar w=\frac{1}{N}\sum_i w_i$、$M=\frac{1}{N}\sum_i w_iw_i^\top$；于是 $f(x)=\alpha\,\bar w\cdot x+\frac{\alpha\epsilon}{2}x^\top Mx$，NTK $K(x,x')=x\cdot x'+\epsilon(x\cdot x')\,\bar w\cdot(x+x')+\epsilon^2(x\cdot x')\,x^\top Mx'$（Eq.5）。宽网络初始化时 $\bar w=0$、$M=I$。

<div class="site-math" markdown="1"><span class="math-kind">原文推导走读 · 初始 NTK 对角化与样本复杂度分离（论文 §5 + 附录 11.1，非本站发明）</span>
初始化时 $K(x,x')=x\cdot x'+\epsilon^2(x\cdot x')^2$（Eq.10）。在 $x\sim\mathcal{N}(0,D^{-1}I)$ 下解 Mercer 本征问题（Eq.11）：① $x_i$ 是本征函数，本征值 $\lambda_{lin}=1/D$（Eq.12）；② $D$ 个本征函数 $x_i^2-c|x|^2$（$c=1/D$）与 $\frac{1}{2}(D^2-D)$ 个 $x_ix_j-c|x|^2$（$i\neq j$）的本征值同为 $\lambda_{quadr}=2\epsilon^2/D^2$（Eq.13–15）；③ $|x|^2$ 的本征值为 $\frac{1}{D}(1+\frac{2}{D})$（Eq.16）。目标函数分解 $y=\frac{1}{2}\big[(x\cdot\beta^\star)^2-D^{-1}|x|^2\big]+\frac{1}{2D}|x|^2$（Eq.17）：第一项落在二次本征空间（本征值 $2\epsilon^2/D^2$），第二项落在径向方向。**后果（原文结论）**：核回归在样本量 $P\approx D$ 时就能学会径向部分 $\frac{1}{2D}|x|^2$，要到 $P\approx D^2$ 才学会完整目标（[[p.18]]）——两个时间尺度分离。结合主文一般结论：NTK 学 $k$ 次多项式需 $P\sim D^k$ 样本（Bordelon et al. 2020；Canatar et al. 2021；Xiao et al. 2022），而特征学习区的两层网络（online 设定）只需 $P\sim D$（Saad & Solla 1995；Goldt et al. 2019；Arnaboldi et al. 2023；Berthier et al. 2023 等）——作者据此**预测**：在 $D\ll P\ll D^k$（本文 $k=2$：$D\ll P\ll D^2$）的中间区间，若特征学习发生在晚期，就必然出现 grokking 学习曲线（[[p.5]]）。$\epsilon$ 正是把核权重压向二次本征空间的旋钮：$\epsilon$ 越小，目标方向在初始核中权重越低 → 核解越不够用 → 越需要特征学习。（注：初稿曾以本站虚构的两分量指数模型解释平台期长度，现按深读纪律替换为上述原文推导。）
</div>

**损失分解**（[[p.6]]–[[p.7]] §5.3，Eq.6）：测试风险 $L=\mathbb{E}_D[(y-f)^2]$ 分解为仅依赖 $(\bar w,M)$ 的三项：① **variance error**——权重总方差 $\frac{1}{D}\mathrm{Tr}\,M$ 相对目标尺度是否正确；② **misalignment error**——权重是否对齐目标（$\|\alpha\epsilon M-\beta^\star\beta^{\star\top}\|_F^2$ 型项，与一般 CKA「紧密相关且强相关」）；③ **linear-mode power**——$\frac{\alpha^2}{D}|\bar w|^2$，惩罚线性分量（目标纯二次，权重向量须在训练中平均掉线性功率）。**最优解**：$M=\frac{1}{\alpha\epsilon}\beta^\star\beta^{\star\top}$ 且 $\bar w=0$ 使测试误差最小（[[p.7]]；Eq.6 的精确前置系数以原文为准，本页不复述）。Fig.4 把三项对到 grokking 曲线上：测试损失初升来自网络把功率放进线性分量，晚期下降来自对齐提升+线性功率回落（[[p.8]]）。

**对齐度量 CKA**（[[p.6]]）：$\mathrm{CKA}=\frac{y^\top K_0y}{\lVert K_0\rVert_F\lVert y\rVert^2}$（Kornblith et al. 2019；Cortes et al. 2012）——玩具模型中 $\epsilon$ 的任意任务推广；图中「NTK alignment」即指 CKA。附录 11.2 推导二者强相关：分子 $\langle yK_0y\rangle$ 随 $M$ 与 $\beta^\star\beta^{\star\top}$ 的对齐而增大（[[p.18]]）。

**线性化失效判据**（[[p.17]] 附录 10）：任务难度 $\equiv y^\top K^{-1}y\gg 1$；核极限近旁，MSE 下的参数移动量恰为 $|w-w_0|^2\sim y^\top K^{-1}y$（Eq.8–9）——难任务上线性化近似必然破裂，「在无限难任务上做 lazy 学习不自洽」。这给出「何时**必须**离开核区」的自洽性判据，与 §5 的「何时 grok」互补。

## <span class="sec-no">§3</span>证据与复现

- **反例细节**（附录 8.3，[[p.13]]–[[p.14]]）：模加 $a+b\equiv c\pmod p$，两层 MLP（输入 $D=2p$ one-hot 拼接、隐宽 $N=100$、$p^2$ 对的 90% 训练、$\eta=100$、**无 wd**、vanilla GD）；图用 $p=23$，$p\in\{13,17,19,29,31,\dots\}$ 同曲线；与 Gromov (2023) 一致。
- **$\alpha$ 扫描**（Fig.2(c)/Fig.3(a)，[[p.4]]/[[p.7]]）：大 $\alpha$ → 训练/测试损失下降的延迟连续变长；$\alpha\to\infty$ → 趋于初始（错配）NTK 回归、最终性能差；小 $\alpha$ → 特征立即被学到、grokking 消失（§5.1，[[p.6]]）。
- **$\epsilon$ 扫描**（Fig.3(b)，[[p.7]]）：小 $\epsilon$ → 延迟更长；大 $\epsilon$ → 测试损失几乎立即下降。**更差的初始对齐反而带来更低的最终测试损失**——「坏初始特征的网络被逼学出好特征，末期可以比好初始特征的网络做得更好」（§5.2，[[p.6]]，见附录 10）。
- **相图**（Fig.3(e)，[[p.7]]）：grokking 强度（两曲线时间延迟）随 $\alpha$（懒惰度）增大、随初始核对齐度减小而增大——「lazy 且 misaligned 的网络 grok 最剧烈」。
- **特征向量标签构造 grokking**（§6.1，[[p.8]] Fig.5）：把标签换成 $K_0(X,X)$ 第 $j$ 大本征向量——$j=1$（高度对齐）立即泛化；$j\approx70$ grokking；$j=100$（错配）在给定数据量下无法泛化（「数据再多些就能学出特征」）。附录 17 的 $j\times P$ 网格（[[p.25]]–[[p.26]] Fig.19，$j\in\{100,125,200\}\times P\in\{100,300,600\}$）：固定 $j$ 增大 $P$ 终能泛化；但若难度随数据同步增长（如 $P=j$），「多大的 $P$ 都学不会」。
- **MNIST**（Fig.6(a)，[[p.9]]）：只调 $\alpha$、**不动初始权重范数**，把 Liu et al. 2022a 的 MNIST grokking 连续调至消失（小 $\alpha$=快特征学习）——支撑「初始权重范数只是多个懒惰度参数之一」。
- **单层 transformer**（Fig.6(b)，[[p.9]]）：Nanda et al. 2023 的模加设定（交叉熵+AdamW），仅调 $\alpha$ 连续控制 grokking，$\alpha=0.15$ 时已消失——跨架构/优化器/损失函数「out of the box」。
- **student-teacher**（附录 8.3.1，[[p.14]] Fig.8）：Liu et al. 2022a 的 5-100-100-5 tanh 师生任务，调 $\alpha$ 可让诱导出的 grokking 既消失亦更显著（不动权重范数）。
- **Goldilocks 数据量**（附录 8.3.2，[[p.14]]–[[p.15]] Fig.9）：$P=50$（太少：不泛化、线性模态功率高、比随机还差）、$P=120$（grokking）、$P=500$（太多：训练/测试曲线合拢、完全泛化）；损失分解图逐相显示线性功率的升-落。
- **对齐插值**（附录 8.3.3，[[p.15]] Fig.10）：把解析晚期待解按 0%→20%→50%→75%→95% 混入初始权重——**对齐只增加一点点，grokking 式测试损失上升即消失**。
- **权重范数与 $\alpha$ 等价**（附录 8.2，[[p.13]] Fig.7）：调 $\alpha$ 与调初始尺度 $\sigma$ 趋势相同；近似保持特征学习需 $\alpha\sim\sigma^{-2}$；相对参数移动 $|w-w_0|/|w_0|$ 与最终测试损失由组合量 **$\sigma^2\alpha$** 共同控制——「权重范数本身不是基本的」。
- **任务变体**（附录 15，[[p.20]]–[[p.22]] Fig.14/15）：多指标目标（2/3 个方向）与更高阶 Hermite 目标 $H_3/H_4$（激活改为 $\phi(z)=z+\frac{\epsilon}{2}H_k(z)$、数据量加大）仍 grok——不依赖单指标二次目标（信息指数 $k=2$）的特殊性。
- **权重衰减机制+定量预测**（附录 13，[[p.19]]–[[p.20]] Fig.12）：wd 下 NTK 随时间连续演化（Lewkowycz & Gur-Ari 2020，演化率 $O(\kappa)$）——wd 把网络推离 lazy 区。实验：$\alpha=0.5/\mathrm{wd}=1$ 大延迟 → wd 增至 5 则 grokking 消失 → 再把 $\alpha$ 提到 1.4（wd=5 不变）grokking 恢复：wd 与懒惰度**相互竞争**。作者称此「精确预测」了两个已知定量事实：Liu et al. 2022a 的泛化时间对 wd $\kappa$ 线性、Nanda et al. 2023 Fig.27 的 wd×10 → 延迟 ÷10（[[p.19]]–[[p.20]]）。总结：前人之所见「大初始权重范数+wd 才 grok」，是因为前者提供**初始懒惰**、后者提供**晚期特征学习**。
- **自适应优化器（推测性）**（附录 14，[[p.20]] Fig.13）：momentum 0.95 下形状 broadly 相同（先线性后特征学习、bumps 更多）；AdamW 的 student-teacher 与 Nanda 的 transformer 均显示早期线性化追踪、但（因 wd）损失很快偏离线性化——作者结论：**lazy→rich 转变是延迟泛化的充分但非必要机制**；自适应优化器在 grokking 设定下的动态「仍不完全理解」。
- **损失 vs 准确率**（附录 16，[[p.22]]–[[p.24]] Fig.16–18）：模加上两定义等价（同一 run：训练准确率 ~2k epoch 达完美、此时训练损失 $\approx0.06$；测试损失在 ~3–4k epoch 才跌破该值——正是准确率泛化之时；早期测试准确率平直因「不可能比零更低」）。但回归任务上「grokking in accuracy」可能是阈值 $\theta$ 的伪影（student-teacher 损失曲线全无症状，准确率 grokking 随 $\theta$ 出现/消失）——**grokking in loss ⇒ grokking in accuracy，反向不成立**；损失是更强条件、是正确研究对象（与 Davies 2023、Liu 2022a、Nanda 2023、Schaeffer 2023 的立场一致）。
- **大 $\alpha$ 的实现**（附录 8.1，[[p.13]]）：预测量须取 $\tilde f=\alpha[f(x,\theta)-f(x,\theta_0)]$（减初始预测器，否则初始化不稳定），且学习率按 $\eta=\eta_0/\alpha^2$ 重标度（保持初始动态时间尺度不随 $\alpha$ 漂移）。
- **原文未报告/作者自陈**（[[p.9]] Limitations）：记忆→grok 所需样本量/训练时间无 sharp 理论刻画；自适应优化器与 wd「既非必要也非充分，但普遍存在、可放大现象」；momentum/Adam 机制 poorly understood。

## <span class="sec-no">§4</span>结论与局限

**结论**（[[p.9]] §7）：grokking 起于 lazy→rich 转变；关键决定因素是**特征学习速率**（$\alpha$）与**初始特征-任务对齐**（$\epsilon$/CKA），而非正则本身。原文措辞：「our results subsume past work on grokking and show why weight decay is not always necessary」——大初始权重范数 ≈ 线性化 ≈ 大 $\alpha$，范数类解释被**归约**为本框架的特例。

**适用条件与局限**：vanilla GD 玩具回归给解析、推广设定给证据；Goldilocks 数据区间的解析宽度未给出；自适应优化器+wd 下机制只是充分非必要（附录 14）；lazy 区理论本身依赖宽网络/大尺度初始化，有限宽度修正未系统讨论（脚注 2 只说带 readout 的 MLP 核更复杂、图不变）。与 Mohamadi 的核区下界互补：本文说「特征学习慢导致延迟」，Mohamadi 说「核区内不可能小数据泛化（下界）」——下界给出延迟的**信息论上限**，本文给出**动力学路径**。

### 自测题
**问 1**：把 $\alpha$ 调大，grokking 曲线如何变？最终测试损失如何变？$\alpha\to\infty$ 时两者为何不再单调？
**答**：延迟变长（更 lazy、特征学习更慢），但最终测试损失下降（允许学到更多特征）——Fig.3(a)/§5.1 明确「final test loss decreases with $\alpha$ as we allow the network to learn more features」。$\alpha\to\infty$ 极限下网络退化为初始（错配）NTK 的回归，最终性能反而差（[[p.6]]–[[p.7]]）——「更 lazy」与「特征学得更少」在极限处合流。注意与 Thilak 页「wd 增大 → grokking 消失」（其附录 C.1）不同：两个旋钮作用阶段不同，$\alpha$ 是连续调节延迟的主动旋钮。

**问 2**：本文与 Varma et al.「电路效率」说在哪一条主张上正面冲突、哪两条兼容？
**答**（附录 9，[[p.16]]）：Varma 三主张——①存在记忆/泛化两族电路 ≈ 本文 lazy/rich 两区域（兼容）；③记忆电路早期更强 ≈ 先 lazy 后学特征（兼容）；②泛化电路「更高效」（同等损失下参数范数更低）——**冲突**：模加与多项式回归两个任务上，达到零损失的泛化解参数范数都**高于**起点记忆解，且无需 wd 即可到达。即：「两区域」图景被接受，「区域选择的范数判据」被替换为「线性化程度」；本文同时承认参数范数与所在区域有关（附录 13 的 wd 分析与此一致）。

## <span class="sec-no">§5</span>论文关系

**明确引用**（均回原文核实）：Power et al. 2022（现象起源；附录 9 讨论其 §3.1 大数据量下训练/验证合拢的观察）；Nanda et al. 2023（机制逆向；§6 在其 transformer 上仅调 $\alpha$；附录 13 用其 wd-时间线性关系与 Fig.27 做定量对照）；Thilak et al. 2022（§2：「We find grokking with vanilla gradient descent, so this cannot be the cause of grokking in the general case」；附录 14 引其早期范数增长观察）；Varma et al. 2023（§3/附录 9 三主张逐一对照）；Liu et al. 2022a=Omnigrok（§3/附录 9：初始权重范数→线性化，**非**「泛化解在小范数球面」；MNIST 与 student-teacher 设定被复现并调控）；Liu et al. 2022b=有效理论（附录 9 把循环嵌入列为「表征几何」路线）；Gromov 2023（附录 8.3 结果与其一致）；Davies et al. 2023（§2：grokking 与双下降都关乎「不同复杂度模式被学到的速度」）；Chizat et al. 2019（lazy 训练、输出重缩放）；Jacot et al. 2018 / Lee et al. 2019（NTK 与线性化）；Geiger et al. 2020（标签重缩放）；Lewkowycz & Gur-Ari 2020（wd 下 NTK 演化 $O(\kappa)$，附录 13 的理论支点）；Barak et al. 2022（附录 9：parity 在点积核下与高斯数据 $|S|$ 次多项式回归样本复杂度相同，经 Misiakiewicz 2022）；Bordelon et al. 2020 / Canatar et al. 2021 / Xiao et al. 2022（核样本复杂度 $P\sim D^k$）；Saad & Solla 1995 / Engel 2001 / Goldt et al. 2019 / Arnaboldi et al. 2023 / Berthier et al. 2023 / Sarao Mannelli et al. 2020（特征学习 $P\sim D$）；Atanasov et al. 2022（lazy/rich 的 on-set）；Kornblith et al. 2019 / Cortes et al. 2012（CKA）；Cohen et al. 2021（EOS，附录 14）；Schaeffer et al. 2023（附录 16：硬阈值度量误导）。**被引**：Mohamadi et al. 2407.12332 明引本文为「最有希望」的 lazy→rich 理论（并转述其「训练集大小居于两端之间」的条件与输出缩放代理），同时指出它未答的两个根本问题——① 为何五花八门的架构在训练初期（核区）都不泛化：是各类核碰巧共享某性质，还是模加任务本身的性质？② 弱正则化如何鼓励网络在**后期**学到可泛化特征？——并以模加的两层 MLP（二次激活，Gromov 2023 同架构）的严格分析作答：问题① 的答案是「该任务对置换等变核方法本质难（对称性所致）」（其 §3.1/§4.1；见其 [[p.1]]–[[p.3]]，已回原文核实）；ACM 综述 §4.4 把本文列为核区假说的关键文献，其 Fig.1（lazy/rich 轨迹示意）被综述 Fig.5 直接重绘；综述的评审语：「几乎没有证据反对延迟泛化源于核区的假说，但该框架对『网络离开核区后是什么机制驱动泛化』提供的答案有限」——本文附录 14 对自适应优化器的「poorly understood」自陈正对应这一缺口。

**编辑归类**：「为什么延迟」家族 B（核/富区）的定理版起点；与 Liu 有效理论（2205.10343，表征几何）、Thilak slingshot（2206.04817，优化失稳）构成「同一现象三种严格化」三角：**本文的旋钮是特征学习速率（$\alpha$）与任务对齐（$\epsilon$/CKA）**，机制语言是「网络在 lazy 区停留多久、需要多少特征学习才能离开」；Liu 的语言是表征几何（平行四边形/RQI），Thilak 的语言是自适应优化器的失稳窗。**两个 $\epsilon$ 的对话须防混淆**：Thilak 的 $\epsilon$ 在自适应步分母里（失稳前可容忍的曲率阈值，站内 Thilak 页 $\epsilon$ 二次模型），Kumar 的 $\epsilon$ 是激活二次项权重（初始核与任务的对齐度）——同名不同物。与 Thilak 的「必要性」表述方向相反且可调和：Thilak 称「无 slingshot 则无 grokking」但限定于自适应优化器族内；Kumar 的 vanilla GD 反例把「非必要」从一般设定中确立——两者合读的结论是：slingshot/lazy→rich 都是**充分机制**，wd 与自适应优化器是常见**放大器**而非原因。与 Liu 范数旋钮的归约关系见 §2/附录 9（大初始范数≈线性化≈大 $\alpha$）。Mohamadi（2407.12332）在模加上给出核区信息论下界+逃逸时间，与本文的动力学版本合成「延迟的时长（本文）× 不可能性的下界（Mohamadi）」；对 topic-delay §5 开放问题 1（lazy→rich 与电路竞争是否同一现象），本文附录 9 已给出部分答案：Varma 的两区域图景被接受、效率判据被替换——「电路竞争」的严格化版本（效率→谱压缩）留待 Mohamadi 页。