## <span class="sec-no">§1</span>研究问题与贡献

**空缺**：transformer 在若干形式语言上弱于 RNN——为什么实践中仍成功？Oxford/Mila 的 ACL 2023 论文聚焦 **sparse Boolean functions**（稀疏奇偶类）：发现 transformer 上有 robust 的 **grokking**，且其泛化优于 LSTM 的设定条件（简单性偏置 simplicity bias）；语言简单变体上 transformer 泛化更强（[[p.1]] 摘要研究设计）。

**谱系源头**：sparse parity 是 Barak et al.「隐藏进度」的原始任务——本站 observe 专题的谱系源头在此类任务上第一次与 grokking 显式连接（grokking = 隐藏进度的显化时刻）。

## <span class="sec-no">§2</span>原理与推导

**简单性偏置**：归纳偏置使模型先学简单函数（低阶交互）；稀疏目标函数恰在「简单函数可近似」的区域 → 先记忆后简单解跃升 = grokking。架构差异（transformer vs LSTM）改变偏置的「简单函数族」定义 → 泛化排序翻转。

<div class="site-math" markdown="1"><span class="math-kind">本站补充推导 · 稀疏度的手算判据</span>
$n$ 位 sparse parity：输出 = 某 $k$ 位的异或。$k=1$（单变量）：最简单函数，立即学会、无 grok；$k=n/2$：需全部 $n$ 个变量的交互，谱弥散 → 记忆相主导。grokking 时刻应随 $k$ 增大右移（简单函数族先覆盖小 $k$）——与 Doshi-03495 的谱稀疏度判据、Power 的失败案例同判据轴。原文未报告 $k$-扫描曲线（未报告部分），该预测可检验。
</div>

## <span class="sec-no">§3</span>证据与复现

- **sparse parity 上的 grokking 曲线**（[[p.1]] 摘要及正文）；
- **架构对照**（transformer vs LSTM，语言简单变体）；
- **原文未报告**：稀疏度扫描的临界曲线；grokking 时刻的解析预测。

## <span class="sec-no">§4</span>结论与局限

**结论**：<span class="badge b-teal">原文实验</span>。grokking 存在于布尔函数学习；简单性偏置是架构级旋钮。

**适用条件**：合成布尔函数；$k$-扫描未闭合；真实语言形式之外的外推未知。

### 自测题
**问**：对「grokking 是否普适」的贡献？
**答**：把现象从模算术扩展到布尔/形式语言，但稀疏度-延迟的标度仍未建立——普适性主张仍需跨任务标度律支撑。

## <span class="sec-no">§5</span>论文关系

**明确引用**：引用 Barak et al.（隐藏进度/sparse parity）、Power；被 PMLR2026（diffusion 下 k-parity 不 grok）作为同任务正面对照。

**编辑归类**：boundaries 专题的 parity/布尔条目；与 PMLR2026 构成同任务正反对照；简单性偏置概念与 simplicity-bias 文献线连接。
