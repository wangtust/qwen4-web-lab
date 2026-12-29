## <span class="sec-no">§1</span>研究问题与贡献

**空缺**：masked diffusion language models 的泛化性质相对自回归对应物研究不足；训练目标（目标函数）对 grokking 的影响缺少受控证据。UCLA 的 ICML 2026（PMLR v306）论文以 **k-parity** 为探针研究 masked diffusion 的隐式正则器：调节目标/掩码调度等观察泛化行为——核心结果方向：masked diffusion 目标下 k-parity 的 grokking 形态**改变或消失**（目标函数重塑学习景观）（[[p.1]] 摘要及正文；本站 TASK 补采说明亦记录此结论）。

**意义**：「目标函数 = 强旋钮」的最干净证据——同一任务、同一模型族，仅换训练目标即移动相变；与 Ahuja（LM 目标 vs seq2seq）、Qin（数据竞争）共同把 grokking 从「任务属性」重定位为「任务 × 目标 × 优化器」的联合属性。

## <span class="sec-no">§2</span>原理与推导

**隐式正则器视角**：masked diffusion 的去噪目标与自回归 next-token 目标的隐式正则不同（掩码位置分布、损失加权、梯度谱形状）→ 记忆/泛化两解的竞争平衡移动 → grokking 出现/消失/变形。

<div class="site-math" markdown="1"><span class="math-kind">本站补充推导 · 目标差异的手算</span>
自回归目标对序列前缀条件建模：损失权重集中在「下一个 token」的不可约不确定性上；masked diffusion 对掩码位置并行去噪：损失分散到多个掩码位 → 单样本的有效梯度信噪比下降、但结构信号的冗余度上升。对 k-parity（全局函数）：自回归目标下记忆每个前缀的 parity 后缀需逐位存储（记忆相深）；diffusion 目标下掩码并行迫使模型学「位不变组合」（parity 的异或结合律）→ 泛化基元更早可用 → 相变左移或消失。该推理为本站补充示意，原文以调度扫描呈现。
</div>

## <span class="sec-no">§3</span>证据与复现

- **k-parity 上的目标/调度对照**（[[p.1]] 摘要）；
- **隐式正则器调节**（标题：Tuning the Implicit Regularizer）；
- **原文未报告**：跨任务的目标效应汇总；diffusion LM 规模的扩展性。

## <span class="sec-no">§4</span>结论与局限

**结论**：<span class="badge b-teal">原文实验</span>。grokking 是「任务 × 目标 × 优化器」的联合属性。

**适用条件**：探针任务单一（k-parity）；diffusion LM 规模有限；调度旋钮需调。

### 自测题
**问**：对「grokking 普适性」的意义？
**答**：支持条件论：不存在脱离训练目标的「grokking 定律」；任何普适性主张必须指定目标函数与优化器组合。

## <span class="sec-no">§5</span>论文关系

**明确引用**：引用 masked diffusion LM 文献、k-parity/Barak 系、Ahuja（目标偏置对照）。

**编辑归类**：boundaries 专题的目标函数条目；与 acl2023（同任务 positive 案例）构成正反对照；「隐式正则器」标题与 wd/归一化旋钮文献线连接。
