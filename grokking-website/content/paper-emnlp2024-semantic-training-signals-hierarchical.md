## <span class="sec-no">§1</span>研究问题与贡献

**空缺**：儿童习得语言同时获得**形式与意义**数据；网络只训练形式（句法标注）。Boston University 的 EMNLP 2024 论文问：若两者都训练，网络泛化会否更像人类？实验方向：仅形式训练时 transformer 经历「线性→层级」的 grokking 式转变；**形式+语义信号使层级泛化提前**（[[p.1]] 摘要研究设计：「Would neural networks generalize more like humans when trained on both form and meaning? We investigate this by…」）。

**与竞争解释的接口**：语义信号提供额外任务约束，压缩「层级规则」的假设空间 → 层级子网络更早胜出/形成——与 Qin 的竞争解释兼容：语义信号改变子网络效率排序（层级解的「描述长度优势」被语义一致性加强）。

## <span class="sec-no">§2</span>原理与推导

**信号构成即旋钮**：形式信号（树标注/结构特征）教「结构形状」；语义信号（意义标注）教「结构为何」——两者联合使层级规则在早期即携带预测优势（语义一致性让层级解在训练损失上也更早占优），平台期缩短。

<div class="site-math" markdown="1"><span class="math-kind">本站补充推导 · 「提前」的量纲读法</span>
把 grokking 时刻 $t^*$ 看作两子网络效率差 $\Delta E$ 的函数：$t^* \propto 1/\Delta E$（效率差越大切换越早）。语义信号通过 (a) 降低层级解的训练损失残差、(b) 提高线性解的不可约损失，双向增大 $\Delta E$ → $t^*$ 左移。预测：语义信号强度（标注比例/一致性）与 $t^*$ 左移幅度应单调——可扫描验证（原文未报告标度律，属未报告部分）。
</div>

## <span class="sec-no">§3</span>证据与复现

- **形式 vs 形式+语义对照训练**（[[p.1]] 摘要及正文）；
- **层级泛化时刻左移**（[[p.1]]）；
- **原文未报告**：语义信号强度的标度律；跨任务（非语法）外推。

## <span class="sec-no">§4</span>结论与局限

**结论**：<span class="badge b-teal">原文实验</span>。训练信号构成是层级泛化时机的强旋钮。

**适用条件**：受控语法任务；语义标注的获取成本隐喻真实场景的弱监督；信号强度扫描未闭合。

### 自测题
**问**：对预训练 grokking（ICLR2026）的启示？
**答**：预训练语料中「意义密度」高的子集可能先行触发下游泛化——是「无测试监控」指标的候选特征之一（语义一致性可在无标签下估计）。

## <span class="sec-no">§5</span>论文关系

**明确引用**：引用 Murty 系（structural grokking）、Qin（竞争解释对照）。

**编辑归类**：boundaries 专题层级条目的信号线；与 Ahuja（LM 目标偏置）、Qin（竞争）、Allen-Zhu（机制）构成层级泛化四联；「信号构成旋钮」与 Charton（重复）、Doshi-13061（噪声）、Furuta（混合运算）同属数据构成家族。
