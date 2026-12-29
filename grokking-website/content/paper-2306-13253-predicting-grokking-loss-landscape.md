## <span class="sec-no">§1</span>研究问题与贡献

**空缺**：grokking 只在某些超参下出现，且发生在大量步数之后——超参搜索成本高昂。Mila/蒙特利尔（联合 Meta AI Research、CHU Sainte-Justine 研究中心）的这篇论文聚焦**预测**：研究头几个 epoch 的学习曲线，论证「由早期 epoch 可预期 grokking 是否发生及早晚」（[[p.1]]：「by studying the learning curve of the first few epochs, we show that one … can expect grokking to occur」）。本地版本为 arXiv v3（2023-09-28），26 页、30 图。

**三项贡献**（[[p.2]]）：
1. 在「会 grok / 不会 grok」两种设定下研究 transformer 在算术数据上的学习曲线；
2. 提出**谱签名**（spectral signature）：对早期训练损失做 Fourier 变换、量化振荡幅度，经验上可预测潜在的泛化；
3. 沿训练轨迹分析损失景观，把景观形状与 grokking 相关现象（尤其是 slingshot 机制）联系起来。

**一句话直觉**：会 grok 的模型在训练早期损失曲线就在「振荡」；把前 400 步损失的谱能量画成热图，它与 10k 步后的验证准确率热图在 lr×wd 网格上形状相似——于是「看前 400 步」就能提前筛选「值不值得训完 10k 步」。

### 实验设置速览（均核自原文）

| 项目 | 设定 | 出处 |
|---|---|---|
| 任务 | $a\circ b \bmod q$：模 97 加法（对称）＋ $S_5$ 置换群乘法（非对称） | [[p.2]] |
| 数据量 | 对称运算 $\lvert D\rvert=p(p+1)/2$（加法 4753 对），否则 $p^2$；按训练比例 $r$ 随机切分 train/val | [[p.2]] |
| 输入形式 | 自回归 $\langle a\rangle\langle\circ\rangle\langle b\rangle\langle=\rangle\langle\text{答案}\rangle$；损失/准确率只算在答案 token $s_5$ 上；嵌入向量兼作输出分类层权重 | [[p.2]] |
| 模型 | 2 层 transformer，128 维嵌入，4 注意力头，约 $4\times10^5$ 非嵌入参数 | [[p.2]] |
| 优化 | AdamW，lr $=10^{-4}$，wd $=1$，$(\beta_1,\beta_2)=(0.9,0.98)$，前 10 步线性 warmup，全批量（batch $=\lvert D_{\text{train}}\rvert$） | [[p.2]] |
| 超参网格 | Fig.2/8/9：lr 5 档（0.001–0.005）× wd 14 档（0–5）；终点＝10k 步验证准确率；谱能量取前 400 步训练损失 | [[p.4]]、[[p.12]] |
| 景观图训练 | 曲线/景观图训练更长（坐标轴标「epochs」至约 19k） | [[p.5]]–[[p.6]] |

## <span class="sec-no">§2</span>原理与推导

**四时刻定义**（§2.3，[[p.2]]）：$t_1$ = 训练准确率首次严格 >0%（阶段 1→2 的 transition）；$t_2$ = 训练准确率首次达 100%（记忆完成）；$t_3$ = 验证准确率首次严格 >0%（记忆→理解 transition）；$t_4$ = 验证准确率首次达 100%（泛化完成）。延迟 $t_4-t_2$ 是「grokking」命名的依据。示例（Fig.1，$r=0.5$，[[p.3]]）：$t_2<300$ 步训练准确率已近完美，验证准确率却要 $t_4\approx7$k 步才到位。

**非 grokking 的操作定义与幂律**（[[p.3]]、附录 A.2，[[p.11]]）：「永远不会 grok」无法通过训到无穷来验证，论文改用经验律——在已知会 grok 的超参集合 $H_g$ 上对不同 $r$ 训练、拟合 $t_4(r)=a\,r^{-\gamma}+b$（幂律形式最早由 Žunkovič & Ilievski 2022 预测）；对新超参只训 $t_4(r)+\epsilon$ 步（$\epsilon=1$k），仍无泛化即停训、判为不 grok。拟合参数（$H_g$ 内，[[p.11]]）：模加 $(\gamma,a,b)=(7.73,\ 1.09\times10^{15},\ 1442.63)$；$S_5$ 乘法 $(1.18,\ 1.85\times10^6,\ 0.0)$。**局限（作者自报）**：该律仅在 $r\ge r_{\min}>0$ 有效、$r\to0$ 时发散；「停训」不等价于「继续训也永不 grok」。

**谱签名预测器**（§3，[[p.3]]–[[p.4]]）：把训练损失 $L(t)$ 当作信号做 Fourier 变换，用 **Hjorth 参数**（activity/mobility/complexity）量化振荡：activity 即谱能量 $m_0$（Parseval 定理下等于 $\int L^2 dt$），并先滤除非振荡的趋势成分。预测猜想（摘要）：早期出现振荡 → 训得足够久即可期待 grokking。证据形式是热图相似性（见 §3），不是分类器。

<div class="site-math" markdown="1"><span class="math-kind">本站补充推导 · 为什么损失曲线的谱能探测景观</span>
由梯度流 $\dot\theta=-G(t)$：$\dot L\approx-\lVert G(t)\rVert^2$，$\ddot L\approx 2G^\top H G=2\sum_i\lambda_i\langle G,v_i\rangle^2$（[[p.3]]）。论文脚注 2（[[p.3]]）进一步指出：Hjorth mobility$^2=m_2/m_0\approx m_0(\dot L)$，即**梯度范数信号的能量**；complexity$^2=m_4/m_2\approx m_0(\ddot L)$，即**Hessian 谱信号的能量**。于是损失曲线的三个 Hjorth 参数分别对应梯度能量、曲率加权的梯度能量、二阶曲率能量——谱签名实质是损失景观的「频域代理」。这解释了论文为何能拿同一个量既做预测（§3）又解释景观（§4）：振荡强＝曲率结构被反复触发。
</div>

<div class="site-math" markdown="1"><span class="math-kind">本站补充推导 · lr/batch 比率的量纲读法（背景结论，非本文方法）</span>
SGD 单步位移 $\approx\eta\cdot g$（$\eta$=lr）；每 epoch 位移累积 $\approx\eta\cdot(N/b)\cdot g$（$N$=数据量、$b$=batch），故「每 epoch 有效步长」$\propto\eta/b$。论文在引言引用 Jastrzębski et al. (2018)：SGD 的临界控制参数**不是 batch size 单独**，而是学习率与 batch size 的**比率**（[[p.2]]）——这是**引用的既有结论**，不是本文实验。**注意**：本文预测器本身不用 $\eta/b$ 归一化曲线，而用前 400 步损失的谱能量（Fig.2）；量纲论证与谱签名是两条正交路线——前者问「多大有效步长会 grok」，后者问「该步长下早期是否振荡」。
</div>

**景观几何**（§4，[[p.4]]–[[p.6]]）：三种候选解释——(i) 记忆相卡在局部解，grokking＝逃逸成功；(ii) 穿越病态曲面（多数方向近乎无曲率的「谷」）；(iii) 前两者的组合。论文用 Li et al. (2018) 的 **filter 归一化 1D 投影** $f(\alpha)=L(\theta+\alpha\vec\delta)$ 沿不同方向 $\vec\delta$（$\theta^*-\theta_t$、$-\nabla L$、$\theta_0-\theta_t$、随机）切景观，去除权重尺度效应（[[p.4]]）。

## <span class="sec-no">§3</span>证据与复现

**预测侧证据**（相关性，非因果）：
- Fig.2（$r=0.5$，[[p.4]]）：上＝10k 步验证准确率热图，下＝前 400 步谱能量热图，横轴 wd、纵轴 lr——两图形状相似；泛化最好处典型地出现在**小 lr、小 wd**；大 lr 虽增大振荡但不直接导致 grokking（[[p.4]]）。
- Fig.8（多个 $r$，[[p.12]]）、Fig.9（$r=0.4/0.5/0.7/0.9$，[[p.12]]）：同样相似性在多个数据比例下复现；Fig.8 右半还给出「归一化 activity × 验证准确率」散点。
- 与 Jiang et al. (2019) 的 40+ 复杂度度量研究呼应：「优化早期的困难有利于最终泛化」（[[p.4]]）。

**景观侧证据**：
- Fig.3（$r=0.3$，[[p.5]]）：初始化→grok 点的 1D 子空间「充满困难而奇异的构造」；(a) $S_5$ 乘法有**两个训练损失极小点，但只有一个同时极小化验证损失**——记忆期模型停留在前者，grokking＝挣脱到后者；
- Fig.4（$\vec\delta\propto\theta^*-\theta_t$，[[p.5]]）、Fig.6（$\vec\delta\propto\theta_{t+1}-\theta_t\propto-\nabla L$，[[p.6]]）：逐 epoch 重复上述结构；Fig.6 显示「局部平坦段→随后 slingshot」的节律；
- **Hessian/曲率**（[[p.5]]、附录 B.1 Fig.12，[[p.14]]）：轨迹上无显著负曲率；$\lambda_{\min}$ 通常近 0、$\lambda_{\max}$ 大，**slingshot 点处 $\lambda_{\min}$ 转负**；损失是 $\lambda_{\max}$-smooth 的；
- **低维动力学**（[[p.5]]、[[p.13]]）：参数空间总方差的 **>98% 集中在前 2 个 PCA 模态**（远小于参数总量）；相邻 epoch 权重余弦相似度近似常数、仅在 slingshot 处突变——模型大部分时间处于 **lazy training** 区（[[p.7]]、[[p.13]]）；
- **严格鞍点性质不成立**：$\lambda_{\min}<0$ 只在强振荡时出现，动力学因此含有 Hessian 不稳定子空间分量（[[p.6]]）；
- 验证损失呈**双下降**：先降、再升、grok 时骤降至零（[[p.7]]）。

**与 slingshot 的对接**（§6，[[p.7]]；附录 B.3，[[p.14]]）：记忆相＝受扰动景观，与理解相之间隔着一条「坏解的受扰动谷」；数据越少，SGD 在谷中推进越慢→泛化延迟。扰动点的三重特征：损失突增突降、权重余弦相似度突变、景观中出现障碍物——这**反驳** Goodfellow & Vinyals (2015)「初始化到解途中无显著障碍」的观察。Thilak et al. (2022) 已观察到 grokking 几乎只发生在 slingshot 起始处、无 slingshot 则无 grokking（[[p.3]]）。

**原文未报告**：
- 预测的**定量精度汇总**（无 AUC/混淆矩阵/精确率-召回率；证据停留在热图相似与散点层面）；
- 预测器在模 97 加法与 $S_5$ 乘法**之外**的任务验证（LM/CV 被作者列为未来工作，[[p.8]]）；
- 热图格点的种子数与方差；预测器自身的算力开销核算（400 步损失的 Fourier 变换近乎免费，但论文未讨论）；
- 「逃逸局部极小」叙事的直接因果验证（作者自报：需要更多研究确认「景观受扰动」是否真是延迟的原因，[[p.8]]）。

## <span class="sec-no">§4</span>结论与局限

**结论**：<span class="badge b-teal">原文实验</span>。
1. 前 400 步训练损失的谱能量可在超参网格层面**预警** grokking 与否（相关性证据）；
2. 非 grok 可操作化为「训 $t_4(r)+1$k 步仍不泛化即停」，$t_4(r)$ 服从幂律（[[p.11]]）；
3. 景观图景：记忆相是受扰动景观中的局部极小（训练损失极小、验证损失不极小），grokking＝逃逸到同时极小化两者的解；
4. 动力学低维（2 个 PCA 模态 >98% 方差）、大部分时间在 lazy 区、无显著负曲率（slingshot 点除外）。

**适用条件与局限**：预测是相关性工程利用，因果机制未建立（作者自报）；1D/2D 景观可视化是强降维，解释需谨慎（作者自报，[[p.7]]）；只优化了总损失的无偏估计，其结构与全局损失可能不同（作者自报，[[p.7]]–[[p.8]]）；全部结论基于 2 层、约 $4\times10^5$ 参数的小模型，向更大模型的外推未验证。

### 自测题
**问**：这篇论文的「预测」等于「找到了 grokking 的临界超参」吗？
**答**：不等于。它给的是 (i) 早期预警信号（谱能量热图，无定量精度报告）与 (ii) 「不 grok 就早停」的协议；既没有临界超参面的相图，也没有因果机制。lr/batch 比率是引自 Jastrzębski (2018) 的背景结论。它的实用价值在筛选漏斗：信号在 400 步可得、终点在 10k 步——若信号可靠，可跳过约 96% 的训练（按论文协议的算术推论，非原文报告数字）。

## <span class="sec-no">§5</span>论文关系

**明确引用**（均回原文核实）：Power et al. 2022（grokking 起源，[[p.6]]）；Liu et al. 2022（有效理论；confusion/memorization/comprehension 分类法，本文与其一致，[[p.6]]）；Thilak et al. 2022（slingshot，[[p.3]]、[[p.14]]）；Žunkovič & Ilievski 2022（$t_4(r)$ 幂律，[[p.3]]）；Jastrzębski et al. 2018（lr/batch 比率，[[p.2]]）；Li et al. 2018（filter 归一化景观可视化，[[p.4]]）；Lewkowycz et al. 2020（catapult，[[p.3]]）；Nanda & Lieberum 2022（grokking 机制可解释性，[[p.7]]）；Pezeshki et al. 2021（gradient starvation / 特征学习视角的双下降，[[p.7]]）。

**编辑归类**：「怎样提前观察」家族的预测分支；与 Clauw（互信息协同峰）、DeMoss（复杂度相变）并列「anticipate」三连；slingshot 机制对应本站 2206.04817 条目；lr/batch 比率洞见与 Kumar 的 α 旋钮同族（都改「有效步长/特征学习速率」）。与 GrokFast（2405.20233）构成观察/干预对照：两者都用谱工具，但 Notsawo 谱分解的是**损失曲线**（预测），GrokFast 谱分解的是**参数轨迹**（放大慢变分量以加速）。