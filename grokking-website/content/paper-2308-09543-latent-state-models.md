## <span class="sec-no">§1</span>研究问题与贡献

**空缺**：随机性（数据顺序、初始化）如何**具体地** manifest 在训练动态里？NYU 的 TMLR 2023 论文（含 2024-01 勘误）方法：多 seed 训练 + 对权重统计量序列（L2 范数、均值、方差等）拟合**隐马尔可夫模型（HMM）**，把训练表示为潜状态间的随机过程转移；在 grokking 任务、图像分类、MLM 上得到低维离散表示（[[p.1]] 摘要）。识别出系统拖慢收敛的 **detour states**（绕行态）；归一化层/skip connection 可缩小状态间隙（[[p.2]]）。

**模型选择**（[[p.3]]）：用 BIC 选 HMM 状态数；**留出 20% 轨迹**做验证（[[p.3]]）。相位转移定义（[[p.4]]–[[p.5]]）：评估准确率 crossing 阈值的时刻设为 timestep，阈值取「略小于」最终值；「sharp changes」称相位转移。

**模加/稀疏奇偶上的发现**（[[p.5]]）：模加训练映射存在**多条不同长度的路径**——部分 run 走短路径直接泛化、部分 run 经 detour 态绕行（[[p.5]]：「several paths of different lengths: some training runs take the…」）。

## <span class="sec-no">§2</span>原理与推导

**HMM 视角**：观测 = 权重统计量序列；潜状态 = 训练体制（记忆/平台/泛化/detour）。转移概率编码「体制切换的风险」；detour 态 = 进入后延迟增加的吸收倾向态。

<div class="site-math" markdown="1"><span class="math-kind">本站补充推导 · detour 态的可检验签名</span>
设两状态链：主链 $M\to G$（记忆→泛化，转移率 $p_{MG}$）与 detour 支链 $M\to D\to G$（$D$ 滞留时间长）。若 detour 解释延迟，则条件于「最终泛化的 run」，其权重统计量序列在 $M$ 态停留时间应呈**双峰**（短路径 run vs 绕行 run）；且归一化层（消除 $D$ 态）应使停留时间分布塌回单峰。[[p.2]]/[[p.5]] 的「归一化缩小间隙」「多长度路径」与此签名一致。本站补充：可用图解 1 的数据表状态列做同型检验（对复现曲线的逐 step 状态标注）。
</div>

**与机制叙事的关系**：HMM 是描述性模型（非机制模型）；「detour 导致延迟」的因果性由干预（LayerNorm/BatchNorm/skip）部分支持（[[p.2]]）。

## <span class="sec-no">§3</span>证据与复现

- **多 seed HMM 拟合 + detour 态识别**（[[p.1]]–[[p.2]]）；
- **BIC 状态选择 + 20% 留出**（[[p.3]]）；
- **相位转移阈值定义**（[[p.4]]）；
- **模加/稀疏奇偶路径长度差异**（[[p.5]]）；
- **勘误**：arXiv 评论页「Updated Jan 19, 2024 with erratum」（2026-12-24 核验）；
- **原文未报告**：HMM 状态数选择的敏感性汇总；detour 态的机制归属（对应哪种内部变化）。

## <span class="sec-no">§4</span>结论与局限

**结论**：<span class="badge b-teal">原文实验</span>。训练动态可被低维离散过程描述；随机性的影响可定位到状态层。

**适用条件**：HMM 假设马尔可夫性（长程依赖会被合并）；状态可解释性依赖统计量选择；因果性为干预级而非定理级。

### 自测题
**问**：HMM 状态与 Nanda 三阶段的关系？
**答**：Nanda 阶段是确定性的机制时序（记忆/电路形成/清理）；HMM 状态是统计实现层——不同 seed 可能以不同状态路径经历相同机制阶段。两者互补：Nanda 说「内部在做什么」，HMM 说「轨迹在状态空间怎么走」。

## <span class="sec-no">§5</span>论文关系

**明确引用**：引用 Power（grokking 任务来源）、Baum & Petrie 1966（HMM）、Madhyastha & Jain / Sellam 系（seed 影响）。

**编辑归类**：「怎样提前观察」家族的动态建模分支；与 slingshot（Thilak）互补——后者给机制叙事，本文给随机性的统计描述；detour 概念与 Kumar 的「Goldilocks 数据量」并列：两者都解释「同配置下 run 间差异」。
