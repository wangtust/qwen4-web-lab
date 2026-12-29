## <span class="sec-no">§1</span>研究问题与贡献

**空缺**：自然数据含重尾结构；「相反信号的离群点」如何影响优化？CMU 的这篇论文识别新现象：**成组离群点带相反信号**（一致、大幅值特征在整个训练中主导网络输出，且梯度方向相反），源于深度与数据重尾结构的交互（[[p.1]] 摘要）。它提供 progressive sharpening 与 edge of stability 的**概念新成因**，并与 grokking、simplicity bias、SAM 建立联系（[[p.1]]）。

**证据面**（[[p.2]]–[[p.3]]）：ResNet-18 全批量 GD 的训练损失曲线（Fig.1，[[p.2]]）；两层线性网络玩具模型的理论分析（[[p.1]]、[[p.3]]）；ViT 多步/多种子观察（[[p.3]]）；Adam vs SGD 案例研究（[[p.1]]、[[p.3]]、[[p.11]]：Adam 有效步长 ×3e-4 标注）。

**模式一致性**（[[p.3]]）：「precise groups and their order of appearance change, the pattern occurs consistently」——交替行为跨组/跨种子一致。

## <span class="sec-no">§2</span>原理与推导

**交替悬置机制**：相反信号对的梯度互相抵消 → 网络在这些方向「悬置」；其余方向的简单结构（simplicity bias）先行习得；悬置解除/翻转时发生 sharp 转变——与 grokking 的「记忆平台后跳变」形态同族。形式定义讨论（[[p.4]]）：定义作用于**表征空间**而非输入空间（标签与特征联合），故阈值难定（[[p.4]]：「difficult to define a clear threshold」）。

<div class="site-math" markdown="1"><span class="math-kind">本站补充推导 · 相反信号对的悬置手算</span>
设两样本梯度 $g_1 = +f\, u$、$g_2 = -f\, u$（同一方向 $u$、幅值 $f$ 大、符号相反）。平均梯度在该方向分量为 0 → 网络不学 $u$ 方向（悬置）；但**二阶效应**（Hessian 在 $u$ 方向因两样本而曲率翻倍）使 $u$ 方向成为高曲率谷：优化器沿谷壁滑动（[[p.7]] 右：valley sharpens、iterates diverge）。grokking 语境读法：悬置方向 = 「记忆特征」被相反信号冻结，结构特征（低曲率方向）先学 → 平台期；冻结解除 = 跳变。与 Barak 隐藏进度、slingshot 失稳并列第三种「平台成因」。
</div>

## <span class="sec-no">§3</span>证据与复现

- **ResNet-18/ViT 实证**（[[p.2]] Fig.1、[[p.3]]）；
- **两层线性网理论**（[[p.1]]、[[p.3]]）；
- **Adam vs SGD 对照**（[[p.1]]、[[p.3]]、[[p.11]]）；
- **形式定义讨论**（[[p.4]]）；
- **原文未报告**：对 grokking 时刻的定量预测（联系为概念性）；相反信号对在真实语料中的频率统计。

## <span class="sec-no">§4</span>结论与局限

**结论**：<span class="badge b-teal">原文实验</span> + <span class="badge b-plum">玩具理论</span>。重尾离群点结构是优化动态的重要变量；与多现象关联。

**适用条件**：与 grokking 的直接因果验证缺失（作者自列联系为主）；形式定义未闭合（[[p.4]]）。

### 自测题
**问**：若数据无重尾离群点，grokking 延迟消失吗？
**答**：按本文逻辑应减弱但不必消失（还有其它平台机制：wd 选择、特征学习速率、核区下界等）——这是可检验预测：比较重尾/轻尾数据子集上的平台时长。

## <span class="sec-no">§5</span>论文关系

**明确引用**：引用 Power、Zhang（simplicity bias）、SAM 文献、Kingma & Ba（Adam 案例 [[p.1]]）；被综述与 grokking 谱系引为数据结构视角。

**编辑归类**：「为什么延迟」家族的补充视角（数据结构）；与 Doshi（噪声标签）、Charton（重复样本）、Power 附录 A.4（离群点）构成「数据构成旋钮」家族的理论侧；本站保留「与 grokking 关联强度待深读核实」标记。
