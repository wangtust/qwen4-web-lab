## <span class="sec-no">§1</span>研究问题与贡献

**空缺**：Power et al. 报告 grokking 后，第一个不依赖显式正则的解释来自 Apple 的这篇实证研究：训练后期是否存在某种**优化异常**本身在制造「先拟合后泛化」？作者发现 **slingshot（弹弓）机制**——自适应优化器在训练极晚期（Terminal Phase of Training, TPT）的循环异常（[[p.1]] 摘要）。

**机制刻画**（[[p.1]]–[[p.2]]）：交叉熵损失下，最后一层权重范数以 $O(t)$ 速率增长（梯度下降；Wang et al. 证明自适应优化器类似）（[[p.2]]）；范数增长到损失面曲率过大时发生 **sharp 相变**：特征图rapid update、损失尖峰、范数进入新平台（[[p.2]]、[[p.5]]）；循环多次即多个 slingshot（[[p.1]] Fig.1：FCN + 200 个 CIFAR-10 样本 + Adam）。理论侧：齐次网络晚期范数增长率可解析为 $O(1/t(\log t)^{2-2/L})$ 型衰减量（$L$ = 齐次阶数）（[[p.3]]）。

**与 grokking 的关联**（[[p.1]]、结论 [[p.9]]）：无显式正则时，grokking「almost exclusively」发生在 slingshot onset；无 slingshot 的 run 不 grok。

## <span class="sec-no">§2</span>原理与推导

**失稳-再稳定叙事**：logits $=w^\top h$ 持续被推大 → $|w|$ 增长 → 曲率 $\kappa$ 上升 → 有效步长 $\eta g/(1-\eta\kappa)$ 发散 → 甩进新区域（尖峰）→ 新区域重新平衡（平台）。

<div class="site-math" markdown="1"><span class="math-kind">本站补充推导 · 一维手算：尖峰何时出现</span>
取单参数损失 $L(w)=\frac{1}{2}(w-w^*)^2$ 加一个随 $|w|$ 增大的曲率项 $\frac{c}{2}w^2$（模拟 logits 尺度增长）：Hessian $H=1+c w^2 \cdot 0 + \dots$ 简化为 $H = 1 + \alpha |w|$。梯度下降步长 $\eta$ 稳定的条件 $\eta H < 2$。设 $\eta=0.1$、$\alpha=0.5$：$|w|=3$ 时 $H=2.5$、$\eta H=0.25<2$ 稳定；若 $|w|$ 被交叉熵推到 $|w|=38$，$H=20$、$\eta H=2$ 临界 → 再推一点就失稳甩出。这解释了「平台-暴涨-平台」循环的周期来源：甩出后 $|w|$ 重置变小、曲率回落、重新积累。
</div>

**与 wd 解释的关系**：作者指出 slingshot 与 wd 都阻止范数无界增长——前者隐式（失稳跳变）、后者显式；有 wd 时 slingshot 消失（[[p.9]] 一带讨论），但泛化跳变仍可发生（与 Nanda 清理阶段对照读）。

## <span class="sec-no">§3</span>证据与复现

- **主观察**（[[p.1]] Fig.1）：FCN + 200 样本 CIFAR-10 + Adam：范数平台-暴涨循环 + 损失尖峰；
- **跨架构/数据集**（[[p.1]]、[[p.9]]）：不同架构与数据集上常见且易复现；合成数据上亦存在（[[p.8]] 设计选择讨论）；
- **grokking 关联**（[[p.9]]）：无显式正则下几乎 exclusive 于 slingshot onset；
- **理论率**（[[p.3]]）：齐次网络晚期范数增长率的解析形式；
- **原文未报告**：slingshot 时刻与 grok 时刻的多 seed 定量对齐分布；尖峰后特征图更新内容的机制描述（[[p.5]] 仅观察到 rapid update）。

## <span class="sec-no">§4</span>结论与局限

**结论**：<span class="badge b-teal">原文实验</span> + <span class="badge b-plum">部分解析率</span>。slingshot 是自适应优化器晚期的真实归纳偏置；与 grokking 的关联是实证规律而非定理。<span class="badge b-amber">作者假说</span> 成分：「失稳=隐式正则」的因果链未证明。

**适用条件**：自适应优化器（Adam 系）+ 交叉熵；SGD 下未报告同等现象；有显式 wd 时机制被替代。开放问题（[[p.9]]）：范数平台的因果因子？能否不靠失稳促进泛化？

### 自测题
**问**：一个 run 用 Adam 训练模加任务，范数曲线平稳、无尖峰，训练早已拟合但测试不动。按本文预期会 grok 吗？
**答**：预期不会（或极晚）——核心实证规律是「无 slingshot 则无 grokking」（[[p.9]]）。应检查是否换用显式正则（wd 走另一条机制路线，见 Nanda 页），或观察窗是否太短。

## <span class="sec-no">§5</span>论文关系

**明确引用**：引用 Power et al.（grokking 定义）、Wang et al.（自适应优化器范数增长）、Loshchilov & Hutter（AdamW）；被综述 §4.3 收录为独立假说。

**编辑归类**：「为什么延迟」家族 A（优化动力学）成员，与 Detour States（Hu）、速率差（Levi）并列；与 Nanda 清理阶段构成「跳变的两种读法」：本文读作优化失稳（循环多次），Nanda 读作电路清理（单次、伴随 Gini 陡升）。本站图解 1 可对照两种形态（数据表状态列）。
