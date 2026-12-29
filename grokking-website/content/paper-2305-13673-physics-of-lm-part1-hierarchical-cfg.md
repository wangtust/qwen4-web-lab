## <span class="sec-no">§1</span>研究问题与贡献

**空缺**：transformer 如何推理**上下文无关文法（CFG）**定义的递归结构？Meta 的 Physics of Language Models Part 1 引入一族合成 CFG：生成数百 token、局部歧义、需动态规划解析的层级句子（[[p.1]] 摘要）。核心发现：模型隐状态**精确捕获 CFG 结构**、注意力模式** resemble 动态规划**（[[p.1]]）；推论包括解释为何绝对位置嵌入有效（[[p.1]] corollary）。

**机制词汇**（[[p.3]]、[[p.5]]）：NT boundary/NT end 定义（Definition 2.1，[[p.5]]）——层级结构中非终结符边界；「GPT 通过 mimicking information flow 对 CFG 做结构推理」（[[p.3]] Corollary）；多头线性探测方法验证隐状态承载符号/结构信息（Results 4–5，[[p.3]]）；token bag 信息直接进入 token 嵌入层（Result 10，[[p.3]]）。

**规模证据**（[[p.7]]）：cfg3f 数据集至少 $4\times10^8$ 个不同句子；生成准确率/熵/KL 散度三指标跨 CFG 数据集比较（Fig.4）。

## <span class="sec-no">§2</span>原理与推导

**动态规划式注意力**：CFG 解析的经典算法是 CKY 动态规划（子树分数递推）；论文的注意力模式对应「把子结构分数聚合到父节点」——每层注意力执行一步聚合，层数 ≈ 递归深度展开。

<div class="site-math" markdown="1"><span class="math-kind">本站补充推导 · 一层注意力 ≈ 一步 CKY 的手算</span>
设文法规则 $A \to B\ C$。CKY 递推：$\mathrm{score}(A, i, j) = \max_{i<k<j} \mathrm{score}(B,i,k) + \mathrm{score}(C,k,j)$。一步注意力在位置 $j$ 聚合「键位置 $k$ 的子树分数」：$\mathrm{attn}(j) = \sum_k \alpha_{jk}\, v_k$，其中 $\alpha_{jk}$ 由查询（父节点类型）与键（子节点类型/位置）匹配决定——匹配项即合法 $k$ 分割点。层间堆叠 = 递归深度 $d$ 的 CKY 表对角线展开。局部歧义句（[[p.3]]：RB JJ / JJ PP 蕴含父节点 ADJP）要求注意力用**远端**键携带栈信息——解释为何隐状态必须承载 NT boundary 标记。
</div>

**扰动实验**（[[p.4]]）：训练数据加 10% 扰动显著改善结构学习；15% 随机翻转的损坏前缀可被自动纠正（[[p.3]]）——结构归纳偏置对噪声鲁棒。

## <span class="sec-no">§3</span>证据与复现

- **隐状态/注意力机制分析**（[[p.3]]–[[p.5]]：线性探测、NT boundary 定义）；
- **多 CFG 数据集生成/解析指标**（[[p.7]] Fig.3/4）；
- **绝对位置嵌入有效的推论**（[[p.1]]）；
- **扰动鲁棒性**（[[p.3]]–[[p.4]]）；
- **原文未报告**：与 grokking 时刻的直接对齐测量（焦点是结构学习而非延迟相变）；更大规模真实语料的 CFG 近似度。

## <span class="sec-no">§4</span>结论与局限

**结论**：<span class="badge b-teal">原文实验</span>：LM 可学会 CFG 层级结构；机制图景 = 隐状态承载结构 + 注意力≈动态规划。

**适用条件**：合成文法；中小规模 GPT；真实语料的层级结构近似度未系统测量。

### 自测题
**问**：该文对 structural grokking 的意义？
**答**：提供「层级结构内部如何表示」的机制词汇（NT boundary、CKY 式注意力），使 Murty/Qin 的延迟现象可被机制描述：延迟 = 递归展开层数/栈表示的形成时间。

## <span class="sec-no">§5</span>论文关系

**明确引用**：引用 BERT/encoder-only 对照（[[p.1]]）、Canon layers 后续工作（[[p.1]]）、CKY/动态规划传统。

**编辑归类**：boundaries 专题变长/层级条目的机制侧参照；与 Murty（现象）、Qin（竞争）、Ahuja（归纳偏置）、Yedetore & Kim（语义信号）构成层级泛化五联；本站图解 6 的「信息流追踪」叙述借用其栈/聚合词汇。
