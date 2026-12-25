---
route_no: 3
---

## <span class="sec-no">§0</span>这条路线做什么

把 55 篇论文按**研究问题**组织成六个专题。每个专题给出：概念预备 → 机制图/对照 → 代表实验 → 反例与开放问题 → 深入阅读顺序。专题之间允许交叉（一篇论文可属多个专题），每篇论文详情页会说明归类依据，并区分**明确引用**（论文原文的引用关系）与**编辑归类**（本站的依据内容划分）。

## <span class="sec-no">§1</span>六个专题一览

| 专题 | 核心问题 | 代表论文（非完整） |
|---|---|---|
| [现象与条件](topic-phenomena.html) | grokking 何时出现、何时消失？数据比例、wd、初始化、容量、先验各起什么作用？ | Power、Omnigrok、Zhu（临界数据规模）、Song & Ye（容量）、Howe（表征先验） |
| [模型学到了什么](topic-learns.html) | 延迟期间内部形成了什么结构？如何用频谱/消融/干预验证？ | Nanda（时钟）、Zhong（披萨）、Gromov（解析解）、Chughtai（群表示）、Stander（陪集）、Furuta/Doshi（模多项式） |
| [为什么泛化会延迟](topic-delay.html) | 十一种解释假说各自成立的条件、预测与可区分证据 | Varma（电路效率）、Kumar（lazy→rich）、Lyu（隐式偏好）、Mohamadi（核区逃逸）、Humayun（区域迁移）、综述 §4 |
| [怎样提前观察和加速](topic-observe.html) | 哪些指标能预测 grok？哪些干预能加速？指标用没用测试标签？ | Nanda（进度度量）、Notsawo（景观预测）、Clauw（信息论）、DeMoss（复杂度）、GrokFast、PassUntil（判据本身） |
| [现象的边界](topic-boundaries.html) | 模运算之外，grokking 还在哪里存在/变形/消失？ | Murty（语法）、Wang（推理）、He（ICL）、Zhu（LM）、Miller（非神经网络）、Prieto（数值稳定性）、PMLR2026（diffusion 不 grok） |
| 两篇深读 | 见 CLOSE-READINGS 对照 | Humayun（几何视角）× Wang（电路视角） |

## <span class="sec-no">§2</span>建议的研究式读法

**第一步：把判据握在手里。** 读任何一篇新论文前，先问四个问题（本站归纳的核查清单）：
1. 任务与划分是什么？（定长/变长、数据比例、测试集怎么构造）
2. grokking 的**判据**是什么？（准确率阈值？损失骤降？别的指标？）阈值多少？
3. 观察窗多长？有没有报告「不 grok 的 run」？
4. 结论的适用范围：只对该设定成立，还是作者主张普适？

**第二步：沿「解释—证据—反例」三角读。** 每个专题页都按这个结构组织：先给机制图景（解释），再列能区分解释的实验（证据），最后列反例与未决问题。例如「为什么延迟」专题里，电路效率解释预测「wd 越大切换越早」，竞争解释预测「记忆/泛化准确率曲线可分解」，lazy→rich 解释预测「停留时间随初始化尺度对数增长」——三个预测在 Mohamadi、Kumar、Lyu 的定理里分别被证明或修正。

**第三步：用交互实验把纸面结论压一遍。** 每个专题页嵌有对应的交互图解（图解 1–7 在「机制与实验」页）。凡是标「教学模拟」的曲线，形态参照原文但参数不是测量值；凡是标「本地复现」的，代码与日志可查。

## <span class="sec-no">§3</span>领域演化的一条主线

55 篇论文按年份排开（见<a href="timeline.html">时间线</a>），有一条清晰的演化线：

- **2020–2021（前身）**：catapult（大学习率相变）、非典型相变（统计物理）——「训练动态可以有相变」的思想已存在；
- **2022（发现）**：Power 报告现象；Liu 有效理论、Thilak slingshot、Žunkovič 可解模型给出第一批解释；
- **2023（机制逆向）**：Nanda 时钟算法、Gromov 解析解、Chughtai 普适性、Zhong 披萨算法、Varma 电路效率、Kumar lazy→rich——「延迟期间内部在发生什么」成为主战场；
- **2024（真实数据+理论严格化）**：Humayun（CIFAR/Imagenette/Shakespeare）、Wang（隐式推理）、Zhu（LM 临界数据规模）、Mohamadi/Lyu（定理）——现象离开玩具世界，解释变成定理；
- **2025–2026（边界与统一）**：Prieto（数值稳定性）、Carvalho（统计解释）、Song & Ye（容量定律，NeurIPS 2026）、Howe（表征先验）、预训练 grokking（ICLR 2026）、diffusion 不 grok（ICML 2026）——开始划定现象的边界条件，并尝试统一框架。

这条线的终点尚未到达：「grokking 是普适相变还是评估假象」「真实 LLM 预训练中的 grokking 与算法任务中的是否同一现象」都是开放问题（见各专题页的「开放问题」节）。
