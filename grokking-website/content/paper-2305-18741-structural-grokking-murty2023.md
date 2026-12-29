## <span class="sec-no">§1</span>研究问题与贡献

**空缺**：grokking 研究几乎全在定长算法任务；语言是**变长、层级结构**的。Stanford/MIT 的这篇 ACL 2023 论文（structural grokking 开山）问：transformer LM 能否层级泛化到结构新颖输入？答案：能，但要训练**极久**——远超域内准确率饱和点；命名 **structural grokking**（[[p.1]] 摘要）。

**关键发现**：(1) 多数据集上 structural grokking 存在（[[p.1]]、[[p.2]]：两个数据集上展示；种子平均准确率达 80% 后仍延迟、若干种子达近完美泛化）；(2) **深度呈倒 U 型**：中等深度的层级泛化优于极深与极浅（[[p.1]] 摘要）；(3) 最优深度可用 tree-structuredness 度量提前识别（[[p.1]]，引 Murty et al. 2023 姊妹篇）。

**数据集构造**（[[p.1]] Fig.1）：语言建模具数据集（问句形成/时态屈折类），构造使域内与结构新颖子集可分离。

## <span class="sec-no">§2</span>原理与推导

**现象结构**：域内（训练分布长度/结构）准确率先饱和；层级泛化（更长/更嵌套结构）在长平台后跃升——grokking 的「变长版」。

<div class="site-math" markdown="1"><span class="math-kind">本站补充推导 · 倒 U 的容量-优化手算</span>
设层级规则需要组合深度 $k$（嵌套层数）。浅模型（$d < k$ 的有效组合层）表达力不足：无论训多久都无法组装深度 $k$ 规则 → 泛化 plateau 在低值。深模型（$d \gg k$）：过参数化使优化轨迹在早期被无关特征占用、且注意力难以维持栈式结构 → 组合形成慢甚至失败。中等深度 $d \approx k$：组合层刚好够、优化噪声最小 → 泛化最早。toy 计数：深度 $d$ 的模型可表达嵌套模式数 $\sim (d choose k)$ 量级，样本覆盖需求在 $d\approx k$ 时最小——倒 U 的两侧分别由表达力与优化难度主导。
</div>

## <span class="sec-no">§3</span>证据与复现

- **多数据集 structural grokking**（[[p.1]] 摘要、[[p.2]]：两数据集、种子级统计）；
- **倒 U 深度标度**（[[p.1]] 摘要）；
- **tree-structuredness 预测最优深度**（[[p.1]]）；
- **原文未报告**：层级泛化跃升时刻的解析预测；更大 LM 规模验证（实验为中小 transformer LM）。

## <span class="sec-no">§4</span>结论与局限

**结论**：<span class="badge b-teal">原文实验</span>：vanilla transformer 经长期训练会发现并使用层级结构；深度非单调影响。

**适用条件**：受控语法数据集（非自然语料）；中小规模 LM；「极久训练」预算在自然语料上成本未知。

### 自测题
**问**：域内准确率饱和是否意味着「学完了」？按本文应如何正确报告泛化曲线？
**答**：不意味着——域内饱和与层级泛化是两个相。正确报告：同时画域内与结构新颖测试集曲线，标注两相分离时刻；只报域内曲线会漏掉 structural grokking（「判据敏感性」的变长版）。

## <span class="sec-no">§5</span>论文关系

**明确引用**：引用 Murty et al. 2023（tree-structuredness，同作者群姊妹篇）；被 Ahuja（TACL 2025）、Qin（EMNLP 2025）、Yedetore & Kim（EMNLP 2024）接续（归纳偏置/竞争/语义信号三条后续线）。

**编辑归类**：「现象的边界」专题变长输入条目开山；与 Qin 的竞争解释构成因果层后续修正——本文报告现象，Qin 解释延迟来源（线性 vs 层级子网络竞争）；与 Allen-Zhu（CFG 机制）构成机制侧参照。
