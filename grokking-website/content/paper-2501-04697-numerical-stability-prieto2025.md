## <span class="sec-no">§1</span>研究问题与贡献

**空缺**：「为什么没有正则时 grokking 常不发生」缺少数值层面的答案。Imperial College 的 ICLR 2025 论文论证：无正则的 grokking 任务把模型推到**数值稳定性边缘**——Softmax 引入浮点误差，作者命名 **Softmax Collapse (SC)**；SC 阻止 grokking，而**缓解 SC 即可在无正则下 grok**（[[p.1]] 摘要）。这把「正则必要性」从机制问题部分还原为数值问题。

**机制链**（[[p.1]]–[[p.2]]）：过拟合 + 交叉熵把 logits 沿「常数缩放方向」（权重沿当前方向放大）持续推大（[[p.2]]：「a direction that corresponds to scaling up the logits by a constant」）；缩放不改变预测但降低损失 → 优化器愿意走这条路 → 最终触发浮点误差（SC）→ 过拟合而不 grok（[[p.2]] 贡献条）。**干预**：更高浮点精度，或新的数值安全优化器 **⊥AdamW**——「不改变模型预测但通过缩放降低损失」的方向被显式管理后，延迟泛化可被反转（[[p.2]]）。

**实验面**（[[p.3]]）：最常用的 grokking 数据集族（两个 one-hot 输入）；主结果用 40%/60% 训练/测试划分，另含 60%/40% 与 70%/30%（[[p.3]]）。

## <span class="sec-no">§2</span>原理与推导

**SC 的数值机制**：logits $z_c$ 被推到大值时 $\exp(z_c)$ 溢出/下溢；Softmax 的分母被最大项主导，其余项的梯度信息在浮点下丢失 → 梯度「失明」→ 记忆成分无法被修剪 → grok 被阻止。

<div class="site-math" markdown="1"><span class="math-kind">本站补充推导 · 溢出的手算边界</span>
float32 的最大正规格约 $3.4\times10^{38}$，$\exp$ 在argument $> \approx 88.7$ 时溢出。若 logits 差 $\Delta = z_{max}-z_{second}$ 达到 $\approx 88$，则 $\exp(-\Delta)$ 下溢为 0：Softmax 给次大类的概率恰为 0、其梯度通道死亡。交叉熵在训练集全对后仍推 $z_{max}$ 增大（压低损失），$\Delta$ 单调增 → 迟早跨阈。wd 的作用在此读法下是**限制 $\Delta$ 的增长速率**；⊥AdamW 则把「沿缩放方向的步长」显式约束在数值安全区内。
</div>

## <span class="sec-no">§3</span>证据与复现

- **SC 诊断与缓解实验**（[[p.1]]–[[p.2]]）：改变精度/⊥AdamW 后无正则 grok 出现；
- **logits 缩放解释延迟**（[[p.1]]、[[p.2]]）：「this scaling of the logits explains the delay in generalization」；
- **多划分验证**（[[p.3]]）：40/60、60/40、70/30；
- **根因分析**（[[p.1]] 摘要续：「Investigating the root cause of SC, we find that be-…」）；
- **原文未报告**：跨架构/跨精度格式（float16/bf16）的完整扫描汇总；SC 阈值在不同损失函数下的普适性。

## <span class="sec-no">§4</span>结论与局限

**结论**：<span class="badge b-teal">原文实验</span> + <span class="badge b-plum">数值分析</span>。grokking 的「正则必要性」部分是数值假象的边界效应；SC 是新概念。

**适用条件**：交叉熵 + logits 无界增长的设定；缓解手段依赖任务缩放；「edge of numerical stability」的普适度量未建立。**对其它解释的约束**：任何机制理论（wd 选择、电路竞争、特征学习）都须说明其在数值安全区内成立——本文把这一约束显式化。

### 自测题
**问**：为何加 wd 能「间接」治疗 SC？
**答**：wd 压低权重范数 = 压低 logits 尺度与差值 $\Delta$，使 Softmax 回到数值安全区（$\Delta < 88$ 量级），梯度通道保持存活——记忆成分可被继续修剪，grok 得以发生。

## <span class="sec-no">§5</span>论文关系

**明确引用**：引用 Power（现象）、Nanda（λ=0 不 grok 的观察——本文给数值解释）、Liu 2023a（wd 缩放论证 [[p.1]]）、Barak et al. 2022。

**编辑归类**：「为什么延迟」家族 C5（数值稳定性）的唯一原始文献；为所有机制解释提供约束条件。与 slingshot（范数暴涨触发失稳）构成「范数增长的两副面孔」：优化面是甩相、数值面是 SC。
