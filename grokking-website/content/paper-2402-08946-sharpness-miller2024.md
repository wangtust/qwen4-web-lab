## <span class="sec-no">§1</span>研究问题与贡献

**空缺**：「grokking 有多突然」缺少稳健量化。ANU/特拉维夫的 workshop 论文贡献一个**稳健测量技术**：对训练/验证准确率曲线拟合适当函数形式，以此量化**转变的 sharpness**；并在两个设定下检验：(1) Levi et al. 2023 的线性闭式框架（解析式 readily accessible）；(2) 两层 MLP 预测 bit parity、以 **concealment 策略**诱导 grokking（[[p.1]] 摘要）。

**concealment 策略**（[[p.1]]）：通过隐藏部分训练信号/结构使 parity 任务出现受控 grokking——把「诱导 grokking」从超参运气变成可控操作。

## <span class="sec-no">§2</span>原理与推导

**sharpness 量化**：拟合曲线（如 logistic/erf 型）的跃升斜率与宽度参数构成 sharpness 标量；跨设定比较「突然性」。<div class="site-math" markdown="1"><span class="math-kind">本站补充推导 · 拟合形式即判据自由度</span>
同一组 (step, accuracy) 数据用 logistic 拟合得斜率 $s_1$、用 erf 拟合得 $s_2$、用指数饱和得 $s_3$——三者排序可能不同。稳健做法：报告多形式拟合的 sharpness **区间**，并附拟合优度（$R^2$）；单点 sharpness 应视为区间内的一个抽样。这与 PassUntil 的「度量敏感」批评同族：sharpness 本身也是判据的一种。
</div>

**与 Levi 框架的对接**（[[p.1]]）：线性设定下解析式给出理论 sharpness（速率差 × 阈值），拟合值应与之一致——作为测量技术的校验。

## <span class="sec-no">§3</span>证据与复现

- **两设定 sharpness 测量**（[[p.1]] 摘要及正文图）；
- **线性框架解析校验**（[[p.1]]：closed form readily accessible）；
- **parity + concealment 诱导**（[[p.1]]）；
- **原文未报告**：跨任务的 sharpness 分布；拟合形式选择的敏感性汇总（workshop 篇幅）。

## <span class="sec-no">§4</span>结论与局限

**结论**：<span class="badge b-teal">原文实验</span>。grokking 的「突然性」可量化且随设定变化。

**适用条件**：workshop 篇幅、证据量有限；拟合形式依赖；concealment 诱导的 parity grokking 与自然 grokking 的等价性未验证。

### 自测题
**问**：sharpness 与 PassUntil 的连续曲线互补吗？
**答**：互补：前者量「跃升形态」（跳变多陡），后者量「能力积累本身」（跳变前有多少渐进积累）。两者合用可区分「真相变」与「度量放大」。

## <span class="sec-no">§5</span>论文关系

**明确引用**：引用 Levi et al. 2023（线性框架，同作者群延续）、Power；被后续「grokking 量化」工作并列。

**编辑归类**：「怎样提前观察」家族的判据度量分支；与 Miller 2310.17247（非神经网络）同作者群；图解 1 的阈值滑杆实验是 sharpness 思想的交互化（阈值移动 = 判据移动）。
