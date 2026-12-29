## <span class="sec-no">§1</span>概念预备：边界问题的三种问法

「grokking 的边界」= 现象在哪些任务/模型/目标下**存在**、**变形**、**消失**。三种问法：
1. **换任务**：模运算之外——parity、语法、推理、图、变长输入输出、真实 LM——还有延迟泛化吗？判据分别是什么？
2. **换模型**：非神经网络（高斯过程、随机森林、AGOP、张量网络、梯度提升）也能 grok 吗？
3. **换目标函数/训练范式**：masked diffusion、预训练、上下文学习——现象对「怎么训」有多敏感？

每篇边界论文都必须回答：**它用什么判据宣称 grokking（或宣称没有）**——这是跨论文比较的最大陷阱（任务书：「比较训练分布内、分布外和长度泛化，明确各论文使用的判据」）。

## <span class="sec-no">§2</span>机制图景：边界地图

**A. 变长输入/结构任务（structural grokking 一脉）**
- Murty（ACL 2023，开山）：语法句子（变长变结构），域内饱和后需超长训练才**层级泛化**；深度呈倒 U 型。判据：层级结构句子的准确率跃升。
- Allen-Zhu & Li（Physics of LM Part 1）：GPT 学数百 token 的 CFG；隐状态捕获结构、注意力≈动态规划——结构学习的内部图景。
- Ahuja（TACL 2025）：LM 目标本身就是层级泛化的归纳偏置（无需 planted trees）；多规则子网络共存；贝叶斯视角。
- Yedetore & Kim（EMNLP 2024）：**语义信号**使层级泛化提前；纯形式训练走完整 grokking。
- Qin（EMNLP 2025）：structural grokking = 线性 vs 层级子网络**竞争**；无竞争则立即学会、无延迟——把「延迟」归因于数据驱动的竞争而非普适规律。

**B. 真实 LM 与预训练**
- Zhu（临界数据规模）：IMDb/Yelp 上构造 grokking；临界数据量假设。
- ICLR 2026：首个真实 LLM 预训练 grokking 研究（记忆化完成 vs 下游起飞滞后）；无测试集监控。
- NAACL 2025：复制能力的 grokking 形态；induction head 自浅入深；速度与 token 量无关。
- He（NeurIPS 2024 Oral）：模算术任务族上 **ICL 与技能组合的涌现**——部分任务预训练、其余 OOD 测试；延迟泛化扩展到「记忆→上下文利用」。

**C. 推理与知识**
- Wang（NeurIPS 2024，精读二）：组合/比较隐式推理只能靠 grokking 学会；ID/OOD 分开考；φ 定律；两种电路两种 OOD 命运。

**D. Parity/布尔函数**
- Bhattamishra（ACL 2023）：sparse parity 上 robust grokking；语言简单变体上 transformer > LSTM。
- PMLR 2026（ICML 2026）：masked diffusion 目标下 k-parity **不再 grok**——目标函数重塑学习景观（隐式正则器视角）。

**E. 非神经网络**
- Miller（TMLR 2024）：高斯过程/BNN/决策树/随机森林；模型复杂度匹配度框架。
- Mallinar（ICML 2025 Oral）：AGOP/RFM 迭代特征学习 grok 模算术，学 block-circulant 特征。
- Levi：线性估计器「会 grok 却不懂」。
- Jeffares：树集成（梯度提升）的望远镜模型。
- Žunkovič：细胞自动机规则 30 的可解模型（统计物理）。

**F. 分布内/外/长度泛化的判据差异**（本站归纳）
- 算法任务：测试=全部未见组合（穷举）——判据最干净；
- structural grokking：分布内句子 vs **更长/更复杂结构**句子——两种泛化分开报告；
- Wang：ID（规则内新演绎）vs OOD（新原子事实上的演绎）——**系统性泛化**单列；
- 预训练/ICLR2026：下游任务指标 vs 语言建模损失——判据最间接；
- 阅读时先问：「它的测试集是怎么构造的？」

## <span class="sec-no">§3</span>代表实验与对照

| 设定 | 论文 | grokking 形态（已核实部分） |
|---|---|---|
| 语法层级泛化 | Murty | 域内饱和→超长训练→层级跃升；深度倒 U |
| 语义 vs 形式信号 | Yedetore & Kim | 形式+语义→层级泛化提前 |
| 竞争机制 | Qin | 有竞争→延迟；无竞争→立即学会 |
| 隐式推理 | Wang | 组合/比较都 grok；OOD 命运分裂 |
| ICL 涌现 | He | 技能组合涌现伴随 grokking 式延迟 |
| LLM 预训练 | ICLR2026 | 记忆化 vs 下游起飞滞后（本站已深读：局部异步 grokking + 路由通路监控） |
| 复制能力 | NAACL2025 | grokking 形态；induction head 分层形成 |
| sparse parity | Bhattamishra | robust grok；架构差异 |
| diffusion k-parity | PMLR2026 | **不 grok**（目标函数效应） |
| 非神经网络 | Miller/Mallinar/Levi/Jeffares | 都能 grok（模型族各异） |
| 离散对数 | Vesterlund（预印本） | 首次系统 grok；staged 调度（未同行评审，谨慎引用） |

## <span class="sec-no">§4</span>反例、边界与开放问题

- **最强反例**：PMLR2026——同一任务（k-parity）、换目标函数（masked diffusion）现象消失。说明 grokking 不是任务的内在属性，而是「任务×目标函数×优化器」的联合属性。
- **预印本风险**：ResSquare 离散对数论文未经同行评审；ICLR2026 论文线上标题与本地 PDF 措辞略异（已记录）——该文已核验为 ICLR 2026 Poster（OpenReview blfwRondjY），本站已完成全文深读，早期「结论降级处理」相应解除，但「首个」主张仍按设定定义理解（见深读页）。
- **开放问题**：(1) 变长**输出**（seq2seq 生成）的受控 grokking 实验仍是空白（README 补采说明也指出）；(2) 预训练 grokking 与算法任务 grokking 是否同一机制（判据、指标、干预都未打通）；(3) 非神经网络 grokking 是否共享「记忆/泛化两解竞争」结构，还是纯核方法现象。

## <span class="sec-no">§5</span>深入阅读顺序

1. Murty（structural grokking 开山）→ 2. Qin（竞争解释）→ 3. Ahuja + Yedetore & Kim（归纳偏置与信号）→ 4. Wang（推理，精读）→ 5. He（ICL）→ 6. Zhu + ICLR2026 + NAACL2025（真实 LM/预训练）→ 7. Miller + Mallinar（非神经网络）→ 8. PMLR2026（消失的案例）。交互验证：图解 6（隐式推理与 OOD）。
