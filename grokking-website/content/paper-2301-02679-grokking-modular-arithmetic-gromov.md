## <span class="sec-no">§1</span>研究问题与贡献

**空缺**：模算术的 grokking 此前只有「网络碰巧学到傅里叶结构」的观察；Meta AI 的这篇论文给出**构造性答案**：(i) 全连接两层网络在 **vanilla 梯度下降 + MSE 损失、无任何正则**下即 grok 多种模算术任务（[[p.1]] 摘要 (i)）；(ii) grokking 对应学习**任务决定的特定特征图**（[[p.1]] (ii)）；(iii) 一大类模算术任务的权重（从而特征图）有**解析表达式**（[[p.1]] (iii)）；(iv) 这些特征图也被 vanilla GD 与 AdamW 找到（[[p.1]] (iv)、[[p.8]]：优化产出「very close to」解析解）。

**任务类**（[[p.4]]）：对任意 $f(n,m) = f_1(n) + f_2(m) \bmod p$ 形式成立；推论（[[p.7]]）扩展到 $\tilde f(n,m) = F(f_1(n)+f_2(m)) \bmod p$（外层任意函数 $F$）——覆盖加/减/乘及多项式组合的一大族。

**量化预测**（[[p.2]]）：模型导出临界数据量等定量预测；grokking 时间随 $n,k$ 的标度为 $n^{O(k)}$（[[p.2]]）。

## <span class="sec-no">§2</span>原理与推导

**解析权重构造**：权重由离散傅里叶/特征标结构直接写出；相位 $\phi^{(1)}$ 等分量承载频率信息（[[p.5]]：$k_n$ 为 $N\times 2p$、相位 $\phi^{(1)}_{\cdot}$ 结构）；训练动力学被压缩为少数特征分量从初始小值放大到解析值的过程。权重 (6)–(7) 对其它激活（含 ReLU）亦有效，但 100% 准确率条件变化（[[p.6]]）。

<div class="site-math" markdown="1"><span class="math-kind">本站补充推导 · p=5 的解析权重手算</span>
任务 $f(a,b)=a+b \bmod 5$。取特征 $\omega = e^{2\pi i/5}$。构造 $W_{out}[c] \propto \sum_{a} \omega^{-c a}$ 型行向量：logit $= \sum_a \omega^{a} \cdot \omega^{-c a}$ 在 $c=a+b$ 时相位对齐（相长干涉）、其余相位散开（相消）。实数化后 $\cos/\sin$ 对即 Nanda 的傅里叶电路分量。验证：$c=3$ 时 $\sum_{a=0}^{4}\omega^{3a}\omega^{-3a}=5$（最大）；$c=0$ 时 $\sum_a \omega^{3a} = 0$（相消）——解析权重的「打分矩阵」即 DFT 矩阵本身，grokking = 网络权重收敛到该矩阵的行空间。
</div>

**无正则也 grok 的含义**：与 Kumar 反例同向、与 Nanda「λ=0 不 grok」相反——差异在架构/损失（Gromov 用 MSE+两层 FC；Nanda 用 transformer+交叉熵）。提示「正则必要性」是设定依赖而非普适。

## <span class="sec-no">§3</span>证据与复现

- **解析构造 + GD/AdamW 收敛验证**（[[p.1]] (iv)、[[p.8]]）；
- **任务类定理**（[[p.4]] $f_1+f_2$ 形式；[[p.7]] 推论外层 $F$）；
- **标度预测** $n^{O(k)}$（[[p.2]]）；
- **正则加速观察**（[[p.1]]：「Various forms of regularization improve how quickly grokking happens. Weight decay…」）；
- **原文未报告**：解析解族覆盖的任务类边界；transformer 上的对应（设定为 FC 网络）。

## <span class="sec-no">§4</span>结论与局限

**结论**：<span class="badge b-plum">理论构造</span> + <span class="badge b-teal">原文实验</span>。模加/模乘类任务存在「可写出来」的 grokking 解；grokking = 向解析特征图的收敛。

**适用条件**：两层 FC + MSE 设定；置换等变/可分结构任务；transformer 对应是证据而非定理。

### 自测题
**问**：解析解的存在对「机制逆向」意味着什么？
**答**：逆向工程从「发现算法」变为「验证网络是否选择了解析解」；消融检验更直接（替换为解析权重看性能保持）。本站图解 2 的「穷举验证」即该思路的交互化：用解析打分矩阵检查 argmax 是否恰为真值。

## <span class="sec-no">§5</span>论文关系

**明确引用**：引用 Power et al. 2022（「a ◦b = c」字符串设定 [[p.1]]）；Mohamadi 2407.12332 直接以该架构为对象做严格分析（同架构对应）；被 Nanda/Zhong 反复对照。

**编辑归类**：「模型学到了什么」专题的解析解条目；与 Mohamadi（核区下界）、Nanda（机制逆向）构成「构造—下界—逆向」三角；GrokFast/GCD 等加速与扩展工作的基线。
