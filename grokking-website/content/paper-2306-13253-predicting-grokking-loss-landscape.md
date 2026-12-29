## <span class="sec-no">§1</span>研究问题与贡献

**空缺**：grokking 只在某些超参下出现，且发生在大量 epoch 之后——超参搜索成本高昂。Mila/Montreal 的这篇论文聚焦**预测**：研究头几个 epoch 的学习曲线，论证「由早期 epoch 可预期 grokking 是否发生及早晚」（[[p.1]]：「by studying the learning curve of the first few epochs, we show that one … can expect grokking to occur」）。

**关键控制参数**（[[p.2]]）：SGD 的临界控制参数**不是 batch size 单独**，而是**学习率与 batch size 的比率**（lr/batch ratio）（[[p.2]]：「the critical control parameter for SGD is not the batch size alone, but the ratio of the learning rate and the batch size」）。

**时刻定义**（[[p.2]]）：$t_1$ = 训练准确率首次严格 >0%；$t_2$ = 训练准确率首次达 100%；$t_3$ = 记忆→泛化的 transition step；验证准确率首次 100% 的时刻单独记录——三个时刻的可观测性分层是预测协议的基础。

**数据集**（[[p.2]]）：$D$ 大小 $p(p+1)/2$（对称加法样本空间，与 Liu 2205.10343 同约定）；上下文表示 $h_\theta(s_{<5})\in\mathbb{R}^m$ 的 transformer 设定（§2.2 任务定义与训练方案，[[p.2]]）。

## <span class="sec-no">§2</span>原理与推导

**景观几何预测**：早期学习曲线的形状（下降速率、曲率）携带损失面内在几何信息；用 Parseval 定理去除尺度因子后比较曲线形状（[[p.4]]：「To remove this scaling … parseval's theorem」），使不同 lr/batch 配置可比（[[p.3]]–[[p.4]]）。

<div class="site-math" markdown="1"><span class="math-kind">本站补充推导 · 比率参数的量纲读法</span>
SGD 的单步位移 ≈ $\eta \cdot g$（$\eta$=lr）；每 epoch 的位移累积 ≈ $\eta \cdot (N/b) \cdot g$（$N$=数据量、$b$=batch）。故「每 epoch 有效步长」$\propto \eta/b$——预测器以 $\eta/b$ 为横轴归一化早期曲线后，grok 时刻 $t_3$ 落在同一曲线上（塌缩）。这给出可检验协议：固定 $\eta/b$、变动 $\eta$ 与 $b$，早期曲线应重合；若不重合，说明存在比率外的第二参数（如 wd）。原文以 lr/batch 比率为临界参数（[[p.2]]）与该量纲论证同向。
</div>

**>98% 观察**（[[p.5]]）：「more than 98% of the to-…」（总方差/总能量的占比陈述，原文 §5）——早期信号已承载绝大部分可预测信息。

## <span class="sec-no">§3</span>证据与复现

- **早期曲线预测 grokking**（[[p.1]] 摘要、[[p.3]]–[[p.5]]）；
- **lr/batch 比率临界性**（[[p.2]]）；
- **三时刻定义与可观测性**（[[p.2]]）；
- **Parseval 去尺度**（[[p.4]]）；
- **原文未报告**：预测精度的跨任务验证与置信区间；预测器本身的训练-评估循环成本。

## <span class="sec-no">§4</span>结论与局限

**结论**：<span class="badge b-teal">原文实验</span>。grokking 可被提前较久预测（超参层面）；临界参数是 lr/batch 比率。

**适用条件**：预测是相关性工程利用，因果机制未建立；比率塌缩协议对 wd 变动的外推未验证。

### 自测题
**问**：预测成功是否意味着理解机制？
**答**：不：预测是相关性的工程利用；Nanda 自述「缺乏一般临界性概念」正是指此缺口（被 DeMoss 2412.09810 引用）。预测路线的价值在超参搜索成本，而非解释。

## <span class="sec-no">§5</span>论文关系

**明确引用**：引用 Power、Liu 2022（有效理论/样本空间约定 [[p.2]]、[[p.6]] 提及 effective theory 传统）。

**编辑归类**：「怎样提前观察」家族的预测分支；与 Clauw（协同峰预测）、DeMoss（复杂度相变）并列「anticipate」三连；lr/batch 比率洞见与 Kumar 的 α 旋钮同族（都改「有效步长/特征学习速率」）。
