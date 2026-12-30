## <span class="sec-no">§1</span>研究问题与贡献

**空缺**：把 grokking 归因于权重衰减/范数下降的理论（Liu、Varma）无法解释**无正则**网络也 grok 的反例。Harvard 的 ICLR 2024 论文提出替代机制：grokking = **从 lazy（核/线性化）训练动态到 rich（特征学习）动态的相变**（[[p.1]] 摘要）。

**构造**：两层网络在多项式回归上的 **vanilla 梯度下降、无 weight decay** 即 grok（[[p.2]] 贡献首条）。作者识别测试损失的**充分统计量**并追踪：网络先试图用初始特征拟合核回归解（失败→记忆），晚期才开始特征学习、识别泛化解——此时训练损失早已很低（[[p.1]]）。

**两个旋钮 + 一个数据条件**（[[p.2]]）：(1) 尺度参数 $\alpha$（缩放网络输出/标签）控制特征学习速率（lazy 程度）；(2) 初始 NTK 与标签 $y(x)$ 的对齐度控制需要多少特征学习；(3) 「Goldilocks 数据量」：数据太少无法泛化、太多则训练损失全程追踪测试损失（无限数据极限下 grokking 不可能）（[[p.1]]、[[p.2]]）。**标签重缩放** $y \to \alpha^{-1} y$ 与**输出重缩放** logits $\to \alpha \cdot$ logits 都可诱导 lazy（[[p.5]]）——「merely tuning the network output scaling/laziness」即可控制 grokking（[[p.3]] §6）。

## <span class="sec-no">§2</span>原理与推导

**lazy/rich 的操作性定义**（[[p.2]] 脚注 1）：lazy = 输出 $f$ 可移动很大而 $\nabla_w f$ 近似不变（不改变内部特征）；rich = 特征显著变化。$\alpha$ 大 → 输出尺度大 → 相对梯度小 → 更 lazy。

**vanilla GD 也 grok 的含义**（[[p.3]]）：「We find grokking with vanilla gradient descent, so this cannot be the cause of grokking in the general case」——自适应优化器与 wd 都**非必要**；它们只是放大/加速现象（附录 13：wd 迫使 NTK 改变、离开 lazy 区；附录 14：动量/Adam 的作用仍 poorly understood）。

<div class="site-math" markdown="1"><span class="math-kind">本站补充推导 · 两分量手算：平台期长度</span>
把测试损失拆成核解分量与特征解分量：$L_{test}(t) \approx a e^{-\lambda_k t} + b e^{-\lambda_r t}$，$\lambda_k \gg \lambda_r$（核解快、特征解慢）。若任务函数在初始 NTK 顶部特征上投影小（错配），则 $a$ 大：早期 $L_{test}$ 被核解压低到平台 $a e^{-\lambda_k t}\big|_{t=t_1}$ 后几乎不动（$\lambda_k$ 已衰减完），直到 $b e^{-\lambda_r t}$ 接管才下降。平台时长 $\approx \frac{1}{\lambda_r}\ln(b/a)$。$\alpha$ 增大 → $\lambda_r$ 减小（特征学习变慢）→ 平台变长：这给出可检验标度「平台时长随 α 单调增」，与原文 §6 的 α 扫描方向一致。
</div>

## <span class="sec-no">§3</span>证据与复现

- **无正则 grok 反例**（[[p.2]]）：两层 MLP + 多项式回归 + vanilla GD；
- **α 与对齐度旋钮**（[[p.2]]、[[p.9]]）：可「out-of-the-box」induce 或消除 grokking；
- **§6 输出缩放控制**（[[p.3]]）：merely tuning output scaling 即可控制 grokking；
- **推广证据**（[[p.1]] 摘要）：MNIST、单层 transformer、student-teacher 网络上 lazy→rich 转变可控制 grokking；
- **权重范数解释的归约**（[[p.9]] 结论）：大初始权重范数 ≈ 线性化模型 → 本文框架**包含**范数类解释；
- **原文未报告/局限**（[[p.9]]）：未给记忆→grok 所需样本量/训练时间的 sharp 刻画；动量/Adam 诱导机制仍 poorly understood。

## <span class="sec-no">§4</span>结论与局限

**结论**：<span class="badge b-plum">理论证明</span>（toy 设定：充分统计量、标度关系）+ <span class="badge b-teal">原文实验</span>（推广设定）。grokking 的关键决定因素是特征学习速率与初始特征-任务对齐，而非正则本身。

**适用条件**：vanilla GD 为主；toy 回归设定给定理、推广设定给证据；「Goldilocks 数据量」区间宽度未解析给出。与 Mohamadi 的核区下界互补：本文说「特征学习慢导致延迟」，Mohamadi 说「核区内不可能小数据泛化（下界）」——下界给出延迟的**信息论上限**，本文给出**动力学路径**。

### 自测题
**问**：为什么「无限数据极限下 grokking 不可能」？这对 Power 的数据效率曲线意味着什么？
**答**：数据无限时训练损失在每个 epoch 都追踪测试损失——记忆相与泛化相不再分离，延迟失去载体（[[p.2]]）。对 Power 曲线：数据比例→1 时「拟合时刻」与「泛化时刻」应合拢为一；Power 也独立报告大数据比例下两曲线趋同——两文在此吻合。

## <span class="sec-no">§5</span>论文关系

**明确引用**：引用 Liu et al. 2022a/b、Varma et al. 2023、Thilak et al. 2022 作为被反驳/被归约对象；引用 Chizat et al. 2019、Geiger et al. 2020（lazy 训练与标签重缩放）；被 Mohamadi 2407.12332 在模加任务上给出严格对应版本。

**编辑归类**：「为什么延迟」家族 B 的定理版起点；与 Mohamadi（核区严格分析）和 Liu 有效理论（几何版）构成三角对照：本文强调**特征学习速率**、Liu 强调**表征几何**（平行四边形/RQI）、Mohamadi 强调**核区下界+逃逸**；三者对 wd 必要性一致回答：非必要、但常加速。
