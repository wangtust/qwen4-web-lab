## <span class="sec-no">§1</span>研究问题与贡献

**空缺**：grokking 常被视为「涌现」的例子、 neural nets + 梯度下降的特权。UCSD/Broad/IITB 的 ICML 2025（Oral）论文证明：**现象不特定于神经网络或梯度下降**——用 Recursive Feature Machines（RFM，基于 Average Gradient Outer Product, AGOP 的迭代特征学习）学模算术即出现 grokking，且学到 **block-circulant**（循环矩阵）结构特征（[[p.1]] 摘要）。

**意义**：与 Miller-17247 互补——Miller 覆盖 GP/BNN/线性（贝叶斯/核方法侧），Mallinar 覆盖**迭代特征学习算法**（非梯度、非神经）；两者合起来把「grokking = 两解竞争的优化路径属性」的立场推到梯度下降之外。

## <span class="sec-no">§2</span>原理与推导

**AGOP 迭代**：RFM 用平均梯度外积 $A = \mathbb{E}[\nabla_w \ell \nabla_w \ell^\top]$ 的迭代特征向量重加权输入特征——放大与任务标签协方差大的方向。模加的循环结构（平移等变）使 block-circulant 基成为高效基；迭代过程先拟合后结构化 = 延迟。

<div class="site-math" markdown="1"><span class="math-kind">本站补充推导 · block-circulant 的手算</span>
$p=4$ 的模加表是 $4\times4$ 循环矩阵族：行向量 = 上一行右移一位。AGOP 在随机特征上的期望外积对循环群卷积算子是**循环对角化**的（DFT 对角化循环矩阵）→ 迭代特征向量收敛到 DFT 基（特征标）——与 Gromov/Nanda 的傅里叶电路同基，但通过**非梯度迭代**到达。这证明稀疏傅里叶结构是任务的信息属性，任何高效特征学习算法都会发现它。
</div>

## <span class="sec-no">§3</span>证据与复现

- **RFM/AGOP 上的 grokking**（[[p.1]] 摘要）；
- **block-circulant 特征结构分析**（[[p.1]]）；
- **原文未报告**：与 transformer 电路的对应测量；迭代次数-延迟的标度律。

## <span class="sec-no">§4</span>结论与局限

**结论**：<span class="badge b-teal">原文实验</span>。grokking 是特征学习问题的普遍现象；稀疏傅里叶基是任务属性而非架构属性。

**适用条件**：任务族 = 模算术（循环结构）；RFM 超参依赖；非循环任务（如随机运算表）上的行为未报告。

### 自测题
**问**：对「涌现=相变」主张的意义？
**答**：支持现象层普适、机制层模型特定：解释 grokking 需要模型无关的抽象（两解竞争/信息结构）+ 模型特定的实现描述（电路/核选择/迭代特征）。

## <span class="sec-no">§5</span>论文关系

**明确引用**：引用 Power、Nanda；AGOP/RFM 文献线（Beaglehole 等前作）。

**编辑归类**：boundaries 专题非神经条目的「迭代算法」一角；与 Miller（贝叶斯/核）、Levi（线性解析）、Jeffares（树集成）构成非神经 grokking 四联；block-circulant 发现与本站图解 2 的 DFT 展示直接对应。
