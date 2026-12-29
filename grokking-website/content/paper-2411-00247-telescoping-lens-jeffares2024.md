## <span class="sec-no">§1</span>研究问题与贡献

**空缺**：树集成/梯度提升里有没有 grokking 式的延迟？剑桥的 NeurIPS 2024 论文提出「望远镜透镜」（telescoping lens）：把训练好的网络近似为**一阶近似序列的 telescoping 组合**，构成可操作的实证分析工具；在双下降、grokking、线性模式连通性等案例中导出新实证洞察（[[p.1]] 摘要）。

**贡献**：(1) 望远镜分解工具（把轨迹拆成逐阶段一阶贡献）；(2) 三案例研究（含 grokking）的新洞察；(3) 与 gradient boosting 视角的连接（标题「Grokking, Gradient Boosting & Beyond」）。

## <span class="sec-no">§2</span>原理与推导

**望远镜分解**：最终函数 $f = f_0 + \sum_{s} (f_{s} - f_{s-1})$，其中 $f_s$ 是第 $s$ 阶段（或第 $s$ 层/步）的近似——逐段测量贡献，定位 grokking 前后哪一段贡献突变。与 Hu 的 HMM 互补：HMM 离散化状态序列，望远镜线性化贡献序列。

<div class="site-math" markdown="1"><span class="math-kind">本站补充推导 · boosting 视角的 grokking</span>
梯度提升 = 逐轮拟合残差：前几轮拟合「平均模式」（简单结构），后几轮拟合残差（逐样本噪声）→ 天然的两阶段 = 记忆/泛化竞争的 boosting 版。grokking 形态对应：前段残差损失快速下降（简单结构习得）、测试指标不动；后段残差被结构化解吸收 → 测试跃升。望远镜透镜可把「哪一轮开始结构解接管」读出来——这是 boosting 模型上 grokking 的可测量定义。
</div>

## <span class="sec-no">§3</span>证据与复现

- **三案例研究（含 grokking）**（[[p.1]] 摘要及正文）；
- **与 gradient boosting 的联系**（标题/正文）；
- **原文未报告**：分解近似误差的界；跨任务普适性汇总。

## <span class="sec-no">§4</span>结论与局限

**结论**：<span class="badge b-teal">原文实验</span>。简单可操作模型可承载对复杂现象的实证洞察；boosting 侧存在 grokking 同构。

**适用条件**：一阶近似在强非线性阶段可能失效；工具性论文（解释框架而非新现象主张）。

### 自测题
**问**：望远镜透镜与进度度量的关系？
**答**：前者是分析工具（分解贡献）、后者是监控量；组合使用可把「指标变化」归因到「贡献变化」——例如 restricted loss 下降时望远镜分解显示哪一段一阶贡献在增长。

## <span class="sec-no">§5</span>论文关系

**明确引用**：引用 Power、Hu（HMM 对照）、boosting 文献（Freund & Schapire 传统）。

**编辑归类**：「怎样提前观察」家族的工具分支；与 Hu（HMM）、Notsawo（早期曲线）构成「动态分解/预测」三连；boosting 视角与 Miller/Mallinar 的非神经家族互补（算法侧 vs 模型侧）。
