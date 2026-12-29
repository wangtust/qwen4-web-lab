## <span class="sec-no">§1</span>研究问题与贡献

**空缺**：grokking 是否需要神经网络/非线性/深度？特拉维夫大学的这篇论文在**线性估计器**（线性网络、高斯协变量 teacher-student 设定）上解析求出全部训练动态：grokking 可以「 surprisingly」发生在**最简单的网络函数**上（[[p.1]]、[[p.3]]：「Grokking can occur even for the simplest possible network function」）；并从**随机矩阵理论**视角把数据集性质与经验动态联系起来（[[p.2]]）。

**关键警世结论**（[[p.1]] 摘要）：泛化准确率的 sharp 上升**未必**意味着从「记忆」到「理解」的转变——可能只是**准确率度量的 artifact**；作者给出收敛判据的解析式（[[p.6]]：$L(t^*)\approx 95\%$ 当每损失满足 $L(t^*)=\epsilon/4$）。

**验证**（[[p.5]] Fig.1）：解析预测与数值解「in excellent agreement」；三个面板、不同阈值 $\epsilon$、diamonds/stars 标训练/泛化准确率收敛到 95% 的时刻。

## <span class="sec-no">§2</span>原理与推导

**谱速率机制**：训练/泛化损失的动态由训练数据协方差与泛化数据协方差的谱决定；延迟 = 两谱方向上收敛速率差。权重初始化的效应 = 对训练动态的**人为重缩放**，直到某临界维度后准确率度量才显现差异（[[p.2]]：「The effect of different weight initializations is to generate an artificial rescaling of the training dynamics… up to a critical dimension after which the measure of accuracy…」）。

<div class="site-math" markdown="1"><span class="math-kind">本站补充推导 · 两速率手算：平台从哪来</span>
设训练损失含两个谱方向：快方向 $e^{-\lambda_f t}$（$\lambda_f=1$）与慢方向 $e^{-\lambda_s t}$（$\lambda_s=0.05$）。训练损失 $L_{train}\approx e^{-t}$ 在 $t=10$ 已 $<10^{-4}$（拟合完成）；泛化损失 $L_{test}\approx e^{-0.05 t}$ 要到 $t\approx 60$ 才同量级——$t\in[10,60]$ 就是平台期，长度 $\approx \ln(a/b)/(\lambda_f\lambda_s/(\lambda_f-\lambda_s))$ 量级。若准确率阈值 $\epsilon$ 定得高（如 95%），「跳变时刻」$t^*$ 由慢方向的 $\epsilon$-穿越决定——与快方向无关：**跳变的突然性是阈值 × 慢速率的产物**，不需要任何「理解」叙事。这正是本文 artifact 论的解析骨架。
</div>

**N 缩放**（[[p.4]]）：训练损失不满足而泛化损失满足某种 $N$ scaling——两损失对样本量的依赖不同，是延迟随数据规模变化的来源。

## <span class="sec-no">§3</span>证据与复现

- **解析 vs 数值**（[[p.5]] Fig.1 excellent agreement；不同 $\epsilon$ 曲线）；
- **收敛判据解析式**（[[p.6]]：$L(t^*)=\epsilon/4$ 型条件）；
- **深网络/非线性激活初步结果**（[[p.1]] 摘要）；
- **阈值定义**（[[p.3]]）：设 $\epsilon>0$，预测满足阈值才算正确分类——判据本身是自由度；
- **原文未报告**：非线性设定的完整理论；跨任务普适性验证。

## <span class="sec-no">§4</span>结论与局限

**结论**：<span class="badge b-plum">理论证明</span>（线性/高斯设定）+ <span class="badge b-teal">原文实验</span>。grokking 可在「不懂」的模型中出现；准确率跳变 ≠ 认知转变。

**适用条件**：线性/高斯协变量设定；深网络外推仅初步；「artifact」论依赖度量选择（与 PassUntil 的度量批判呼应）。

### 自测题
**问**：若某任务的 grokking 完全符合线性模型的速率预测，还值得做机制逆向吗？
**答**：值得但期望应调整：机制逆向用于**描述实现路径**（网络用了哪些成分），而非解释「为何延迟」——延迟可由更简单的谱速率原因产生。本文提醒：在调用机制叙事前先排除速率差解释。

## <span class="sec-no">§5</span>论文关系

**明确引用**：引用 Power et al. 2018/2022 系（算法数据集 grokking 的首次报告 [[p.1]]）、Liu（初始化尺度）、Thilak（slingshot）、Millidge；被 Miller 2402.08946 用作 sharpness 测量的理论框架之一。

**编辑归类**：「现象的边界」（非神经网络/可解模型）与「为什么延迟」家族 A4（速率差）的交汇点；综述 §4.8「不同收敛速率」假说的代表。与 Levi-Sharpness（同作者群后续）构成「解析框架→测量工具」线。
