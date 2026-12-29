## <span class="sec-no">§1</span>研究问题与贡献

**空缺**：既有基于进度度量的研究暗示 grokking 依赖于「损失函数由 weight decay 项主导时」的优化动态；这篇 2025 论文发现**该优化仅导致 token uniformity**（输出趋向均匀分布），并不等于理解/泛化机制本身——需要超越进度度量的理论（[[p.1]] 摘要：「we find that this optimization merely leads to token uniformity」）。

**含义**：wd 主导期的梯度流把权重压向低范数解；若任务谱弥散，低范数极限 = 均匀输出（无信息）——故「wd 主导」≠「grok 前夜」，而是**另一种平凡 attractor**。这把「wd 必要性」叙事细化：wd 提供的是**逃离记忆相的力**，但逃离后的去向由任务谱决定；token uniformity 是去路之一而非 grok。

## <span class="sec-no">§2</span>原理与推导

**两 attractor 的区分**：wd 主导动力学 $ \dot\theta \approx -\lambda\theta + $（小梯度项）的解轨迹趋向 $\theta\to 0$ 方向；若同时任务信号（损失梯度）足够结构化，轨迹进入谱压缩通道（grok）；若信号弱，轨迹进入 uniformity 通道（输出均匀、损失 $=\log p$）。

<div class="site-math" markdown="1"><span class="math-kind">本站补充推导 · uniformity 的手算签名</span>
$p=5$ 任务，输出 logits $z_c$。uniformity attractor 上 $z_c \approx \bar z$ 对所有 $c$ → softmax 均匀 → 交叉熵 $=\log 5 \approx 1.61$。grok attractor 上 $z_{c^*} \gg z_{c\ne c^*}$ → 损失 $\to 0$。判据：观察 wd 主导期的损失平台值——若平台 $\approx \log p$ 且 logits 方差 $\to 0$，则为 uniformity 而非 grok 前夜；若平台损失低且 logits 方差保持/增长，则为记忆相正常形态。该判据可手算验证（本站图解 3 的构造实验即两 attractor 的离散版）。
</div>

## <span class="sec-no">§3</span>证据与复现

- **wd 主导动态的解析/数值分析**（[[p.1]] 摘要及正文）；
- **与进度度量预测的分歧点**（[[p.1]]：进度度量暗示的「wd 主导=进展」不成立）；
- **素数域运算设定**（摘要续）；
- **原文未报告**：区分两 attractor 的实时判据（在线监控协议）；跨任务普适性汇总。

## <span class="sec-no">§4</span>结论与局限

**结论**：<span class="badge b-plum">理论分析</span> + <span class="badge b-teal">原文实验</span>。进度度量的「wd 主导=进展」解读不成立；grokking 机制需更细理论。

**适用条件**：分析设定（素数域运算）有限；「仅导致 uniformity」的结论依赖 wd 主导假设的强度；实时判据未建立。

### 自测题
**问**：restricted loss 下降但输出趋向 uniformity 时，应解读为什么？
**答**：解读为「谱压缩未完成」：保留的分量尚不足以承载任务信息；进度度量需要配对的任务特异性校验（如损失平台值 vs $\log p$ 的对比、logits 方差监控）。本文正是该批判的最尖锐实例。

## <span class="sec-no">§5</span>论文关系

**明确引用**：引用 Nanda（进度度量）、Varma（电路效率）、Liu（有效理论传统）。

**编辑归类**：「怎样提前观察」家族的自我批判分支；与 Levi（准确率 artifact 论）、PassUntil（度量批判）、Gu 前作构成「度量可信度」四连；本站图解 3 的「记忆型 vs 电路型」实验补充了 uniformity attractor 的构造演示。
