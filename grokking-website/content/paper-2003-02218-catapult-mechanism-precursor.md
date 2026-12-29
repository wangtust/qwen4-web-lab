## <span class="sec-no">§1</span>研究问题与贡献

**空缺**：初始学习率的选择深刻影响深度网络性能，但「大学习率相」缺乏可解理论。Google Brain 2020 的论文（grokking 思想前身）提出一类**可解训练动态**的网络：小/大学习率两相由**相变**分隔；大学习率相出现 qualitatively 不同现象（含收敛到更平坦极小值），并预测**狭窄的大而稳定学习率窗口**——实验吻合（[[p.1]] 摘要）。

**与 grokking 谱系的关系**：作者未使用「grokking」一词，但「相变 + 平坦极小值 + 稳定窗口」的叙事直接预示了后续 grokking 研究的三个主题（相变隐喻、wd/平坦度、超参窗口——Power 的 lr 窗口观察可在此框架下理解）。

## <span class="sec-no">§2</span>原理与推导

**catapult 机制**：大学习率下梯度流偏离 NTK（lazy）区——特征被推动、极小值更平坦；「catapult」指参数被甩过势垒进入新相。稳定窗口预测：$\eta$ 超过某阈值后训练发散或进入混沌，窗口宽度随网络规模/数据变化可解析。

<div class="site-math" markdown="1"><span class="math-kind">本站补充推导 · 稳定窗口的量纲手算</span>
梯度下降在曲率 $\kappa$ 方向的稳定条件 $\eta \kappa < 2$。训练初期 $\kappa \approx \kappa_0$（初始化 Hessian 顶特征值）；若学习率把参数甩向曲率更低区域（平坦极小值），有效 $\kappa$ 下降 → 允许更大 $\eta$ → 正反馈直到损失面几何稳定。窗口上界由「甩出后曲率不回升」条件决定；下界由 NTK 区失效条件决定。本站复现实验中 lr=1e-3 发散、lr=1e-4 稳定的观察（docs/repro-*.log）正是窗口下侧行为的实例（示意，非原文测量）。
</div>

## <span class="sec-no">§3</span>证据与复现

- **可解模型预测 + 实际深度网络验证**（MNIST/CIFAR 式设定，[[p.1]] 摘要）；
- **稳定窗口预测的实验吻合**（[[p.1]]）；
- **原文未报告**：与 grokking 的直接连接（作者未使用该词）；窗口宽度的跨架构标度。

## <span class="sec-no">§4</span>结论与局限

**结论**：<span class="badge b-plum">可解模型</span> + <span class="badge b-teal">原文实验</span>。学习率是相变旋钮；平坦极小值与大学习率相关。

**适用条件**：可解类网络理想化；窗口预测依赖模型假设；grokking 连接为后继工作建立（编辑归类）。

### 自测题
**问**：catapult 对 grokking 的意义？
**答**：提供「相变式训练动态」的早期范式与「稳定学习率窗口」预测；grokking 的 lr 窗口（Power §3.3：约 1 个数量级）可解读为窗口内才能同时满足「甩过势垒」与「不发散」。

## <span class="sec-no">§5</span>论文关系

**明确引用**：被 Power/Nanda 等间接继承（grokking 谱系前身）；引用 NTK/lazy 文献（Chizat & Bach 传统）。

**编辑归类**：「现象与条件」专题的学习率条目；与 slingshot（Thilak）、lazy→rich（Kumar）构成「甩相」叙事三连：catapult 由 lr 驱动（早期）、slingshot 由交叉熵+自适应优化器驱动（晚期）、lazy→rich 由输出尺度驱动。
