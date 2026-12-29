## <span class="sec-no">§1</span>研究问题与贡献

**空缺**：grokking、双下降、LLM 涌现能力三现象各有解释、缺统一框架。清华的这篇论文提出**记忆电路 vs 泛化电路竞争**的统一视角，并扩展到更宽模型规模与数据量（[[p.1]] 摘要）：记忆电路效率与数据集大小**成反比**（数据越多记忆电路越低效），泛化电路效率与数据量无关（[[p.1]]：「the efficiency of the memorization circuit is inversely propor-…」）——这正是 Varma $D_{crit}$ 叙事的扩展版。

**四种动态的面板实证**（[[p.2]] Fig.2）：(a) Progression：隐层 8、3000 数据点；(b) **Ungrokking**：隐层 32、2600 点；(c) **Grokking**：隐层 64、3000 点；(d) **Semi-Grokking**：隐层 32、（更少数据）。同一框架下不同配置对同一数据量的响应不同——「variable responses of models with different configurations to specific training data volumes」（[[p.2]]）。

**临界规模的模型依赖**（[[p.2]]–[[p.3]]）：更大模型需要**更大**的临界数据集大小；临界规模曲线向上弯曲并移动 $D_{crit}$；「1. Critical dataset size for generalization decreases with…」的标度关系在 §3 给出（[[p.3]]）。

## <span class="sec-no">§2</span>原理与推导

**效率竞争的统一表述**：两电路的「效率-数据量」曲线交叉于 $D_{crit}(model)$；模型规模改变交叉点位置（容量越大、记忆电路的相对优势衰减越慢 → $D_{crit}$ 右移）。双下降与涌现能力被解读为同一竞争在**容量轴/规模轴**上的显化：规模扫描穿过不同 $D_{crit}$ 区域时，观察到的现象形态（单调/双下降/跳变）不同。

<div class="site-math" markdown="1"><span class="math-kind">本站补充推导 · 为什么大模型 D_crit 右移</span>
设记忆电路所需范数 $N_{mem}=c_1 D$ 与容量无关，但泛化电路的「效率优势」随容量增长更快（更多参数可承载结构压缩）：$N_{gen}(model) = c_2 / g(M)$，$g$ 增。交叉条件 $c_1 D = c_2/g(M)$ → $D_{crit} = c_2/(c_1 g(M))$。若 $g$ 随模型增大而**减小**（大模型的结构压缩收益递减，如过参数化使记忆电路也变「便宜」），则 $D_{crit}$ 右移——与 [[p.2]]–[[p.3]] 的观察方向一致。该式为本站补充示意，非原文闭式。
</div>

## <span class="sec-no">§3</span>证据与复现

- **四动态面板**（[[p.2]]）：progression/ungrokking/grokking/semi-grokking 同框架复现；
- **$D_{crit}$ 模型依赖**（[[p.2]]–[[p.3]]）；
- **统一三现象的论证**（[[p.1]] 摘要；§2 框架节）；
- **原文未报告**：三现象间定量统一标度律（框架为定性-半定量）；「涌现能力」部分的电路证据弱于 grokking 部分。

## <span class="sec-no">§4</span>结论与局限

**结论**：<span class="badge b-teal">原文实验</span> + 半定量框架。三现象可共框架解释；竞争机制是电路效率叙事的扩展版。

**适用条件**：电路识别依赖逆向工程（任务特定）；统一框架的解释力分散于三现象（各自关键变量不同）；大模型端证据较弱。

### 自测题
**问**：该框架对 PassUntil 的判据批评如何回应？
**答**：框架不否认度量效应；它主张电路竞争独立于度量存在，度量只影响可见性（与 Nanda/Humayun 立场一致）。可检验预测：同一模型同一 run 下换判据（accuracy vs PU 曲线）会改变「跳变可见性」但不改变内部电路动态。

## <span class="sec-no">§5</span>论文关系

**明确引用**：引用 Varma 2023（$D_{crit}$ 起源）、Nanda、Wei（涌现）、Nakkiran/Belkin（双下降）；被 GrokFast 参考文献互引（2405.20233 [[p.11]]）。

**编辑归类**：「为什么延迟」家族 C 的统一尝试；本站 delay 专题 §4 的「判别实验设计」引用其四动态面板作为对照骨架；图解 4 的竞争教学模型与其 (a)–(d) 面板一一对应。
