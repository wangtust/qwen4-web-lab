## <span class="sec-no">§1</span>研究问题与贡献

**空缺**：Power et al. 报告 grokking 后，「泛化从何而来（Q1）、临界训练集多大（Q2）、延迟何时发生（Q3）」三问无统一答案。MIT 物理系（Liu、Kitouni、Nolte、Michaud、Tegmark、Williams）的这篇 NeurIPS 2022 论文用**物理式方法**双线回答：微观上做「表征学习的有效理论」（effective theory，类比物理学的模型约化），宏观上画超参相图（[[p.1]]）。本地版本为 arXiv v2（2022-10-14），代码 github.com/ejmichaud/grokking-squared（[[p.2]] 脚注 1）。

**三问三答**（Q1–Q3/A1–A3，[[p.1]]–[[p.2]]）：
- **A1 泛化起源**：学到与任务结构匹配的**嵌入表征**——其训练动态与数据量依赖可由有效理论预测；
- **A2 临界训练集**：能确定该表征的**最少数据量**（某些情形下表征在线性变换意义下唯一）；
- **A3 延迟泛化**：grokking 是「comprehension（理解）」与「memorization（记忆）」之间的一个相，**可通过调超参消除**（原文称「de-delay」，[[p.1]]）——即 Goldilocks 叙事：表征学习只发生在记忆相与困惑相（confusion）之间的「Goldilocks zone」（含 comprehension 与 grokking 两相，[[p.1]] 摘要）。

**一句话直觉**：把「网络学会了什么」收窄为「嵌入向量排成了什么形状」——加法任务的完美表征是等差数列 $E_k=a+kb$（嵌入落在一条直线上）；训练集里的样本对通过「平行四边形」约束把表征推向这条直线，约束够多（数据比例过临界值 $r_c$）表征才能被唯一确定，grokking 迟早发生；约束不够则永远停在记忆解。

### 实验设置速览（均核自原文）

| 项目 | 设定 | 出处 |
|---|---|---|
| toy 模型 | $(a,b)\mapsto\mathrm{Dec}(E_a+E_b)$：嵌入 $E$ 可训练；目标 $Y_c$ 为固定随机向量（回归，MSE）或 one-hot（分类，交叉熵）；**不是 transformer** | [[p.2]] |
| toy 数据 | 加法：$i+j$ 与 $j+i$ 视为同样本 → 全数据 $p(p+1)/2$ 个；$D\sqcup D'=D_0$，训练比例 $=\lvert D\rvert/\lvert D_0\rvert$ | [[p.2]] |
| toy 适用范围 | 加法数据集 + decoder 硬编码加法可推广到**所有 Abel 群**（循环群分解 + Deep Sets 表示定理：置换不变函数 $f(x_1,x_2)=\rho(\phi(x_1)+\phi(x_2))$） | 附录 B [[p.14]] |
| transformer 扩展 | $p=53$、256 维可训练嵌入、decoder-only、**不编码运算符号**；编/解码器共用同一优化器时出现 grokking | [[p.8]] |
| 非 Abel 扩展 | $S_3$ 置换群：36 样本；群元嵌入为可训练 $3\times3$ **矩阵**，decoder 前硬编码矩阵乘法 | 附录 H [[p.21]]–[[p.22]] |
| 相图优化器 | 嵌入：Adam，lr $\in[10^{-5},10^{-2}]$、wd=0；decoder：AdamW，lr $\in[10^{-5},10^{-2}]$、wd $\in[0,10]$（回归）/$[0,20]$（分类） | [[p.7]] |
| 数据切分 | 非模加法（$p=10$）45/10；$S_3$ 24/12 | [[p.7]] |
| MNIST grokking | 训练点 50k→1k；初始化尺度 ×>1（Kaiming uniform；Fig.8a 用 9.0）；depth-3 width-200 MLP、ReLU、AdamW、MSE+one-hot；相图判定阈值用 60% 验证准确率（非 95%） | 附录 J [[p.25]] |
| 计算资源 | 工作站 2× NVIDIA A6000、数天 | 可复现性声明 [[p.13]] |

## <span class="sec-no">§2</span>原理与推导

**平行四边形与 RQI**（§3.1，[[p.3]]–[[p.4]]）：定义 (i,j,m,n) 为 $\delta$-平行四边形当 $\lvert(E_i+E_j)-(E_m+E_n)\rvert\le\delta$（$\delta$ 容数值误差，推导中可取 0）。**命题 1**：训练损失为零时，任何平行四边形必满足 $i+j=m+n$（否则 $Y_{i+j}=Y_{m+n}$ 与回归任务矛盾）。由此定义**许可平行四边形集** $P_0(D)$（与 100% 训练准确率一致者）与**表征质量指数** $\mathrm{RQI}(R)=\lvert P(R)\rvert/\lvert P_0\rvert\in[0,1]$：线性表征 $E_k=a+kb$ 的 RQI=1，随机表征以高概率 RQI=0。泛化的外推机制（原文例子，[[p.4]]）：验证样本 $E_5+E_9$ 没见过，但 $(5,9,6,8)$ 是训练集诱导的平行四边形（$E_5+E_9=E_6+E_8$，$(6,8)$ 在训练集中），decoder 便可借 $E_6+E_8$ 给出正确答案。附录 D 把该机制定量化为**预测准确率** $\widehat{\mathrm{Acc}}$：用平行四边形把训练集「增广」后 $\widehat{\mathrm{Acc}}=\lvert D(D,P)\rvert/\lvert D_0\rvert$（[[p.15]]）。

**有效理论**（§3.2，[[p.5]]）：对**归一化**嵌入 $\tilde E_k=(E_k-\mu)/\sigma$ 假设梯度流 $\mathrm{d}\tilde E_i/\mathrm{d}t=-\partial\ell_{\mathrm{eff}}/\partial\tilde E_i$，有效损失只依赖嵌入、不含 decoder：
$$\ell_{\mathrm{eff}}=\frac{\ell_0}{Z_0},\quad \ell_0=\sum_{(i,j,m,n)\in P_0(D)}\frac{\lvert\tilde E_i+\tilde E_j-\tilde E_m-\til E_n\rvert^2}{\lvert P_0(D)\rvert},\quad Z_0=\sum_k\lvert\tilde E_k\rvert^2.$$
两个守恒量（附录 F 证明，[[p.18]]–[[p.19]]）：$C=\sum_k E_k$ 与 $Z_0$——嵌入不会塌缩到全零。**基态简并**：$\ell_{\mathrm{eff}}=0$ 等价于一组线性方程 $A(P)$；其零空间维数 $n_0$ 恒 $\ge2$（平移+缩放两个自由度）；$n_0=2$ 时表征在线性变换下唯一（即 $E_k=a+kb$），$n_0>2$ 时嵌入不再共线（[[p.5]]–[[p.6]]）。

<div class="site-math" markdown="1"><span class="math-kind">本站补充推导 · 有效损失从何而来（附录 L 路线，非本站发明）</span>
初稿曾以虚构的「测试损失-范数 U 形」手算例解释 Goldilocks，现替换为原文附录 L 的真实推导（[[p.28]]–[[p.29]]）。对线性回归 $D(r)=Ar+b$、MSE 损失做梯度流，并把输入 $r=E_i+E_j$ 也视为可训练：$\mathrm{d}r/\mathrm{d}t$ 可拆成两项——「内部相互作用」$-\eta_x A^\top A r$（不依赖标签 $y$）与「外力」$\eta_x e^{-2\eta_A t}A^\top y$（依赖 $y$）。取对称样本 $r'=-r$ 相减后，内部项给出**二次势能** $U(r)=\tfrac12 r^\top A^\top A r$ 与线性吸引力 $f(r)\propto r$。再取绝热极限 $\eta_A\to0$（decoder 瞬时适应）与 Xavier 初始化 $A^\top A\approx I$，得 $U=\tfrac12\lvert r\rvert^2$：两个**同标签**样本对 $(i+j=m+n)$ 的交互能 $U(i,j,m,n)=\tfrac12\lvert E_i+E_j-E_m-E_n\rvert^2$ 恰是平行四边形失配；对 $P_0(D)$ 平均得 $\ell_0$，再除以 $Z_0$ 得尺度不变的 $\ell_{\mathrm{eff}}$。——「平行四边形能量」不是拍脑袋的构造，而是线性回归梯度流在绝热极限下的**推导结果**——作者对「有效理论」的定位即「类似计算方法中的模型约化：用简单而直觉的图景描述复杂现象」（[[p.3]]）。注意：该推导只在**线性回归 toy** 内严格，非线性网络的对应是启发式的。
</div>

**grokking 速率与临界数据量**（[[p.6]]–[[p.7]]）：$\ell_{\mathrm{eff}}=\tfrac12 R^\top H R$（$H$ 为 $\ell_0$ 的 Hessian），梯度流线性：$\mathrm{d}R/\mathrm{d}t=-HR$。设 $H$ 特征值 $\lambda_i=\sigma_i^2$ 升序，则 $R(t)=\sum_i a_i\bar v_i e^{-\lambda_i t}$；前两个特征值恒为零（平移/缩放），**第三小特征值 $\lambda_3$ 决定最慢模式的时间尺度** $t_h=1/\lambda_3$（作者称 $\lambda_3$ 为 **grokking rate**），步数 $n_h=t_h/\eta$；理论与实测轨迹约 $3n_h$ 步收敛（Fig.4c/d 定性一致）。数据量依赖（Fig.5a）：数据比例低于 $r_c\approx0.4$（$p=10$ 加法）时 $\lambda_3$ 以高概率为零——**永不 grok**；高于 $r_c$ 后 $\lambda_3$ 随数据量平均增大 → grokking 时间 $t\sim1/\lambda_3$ 反而**缩短**（Power 观察的「数据越多 grok 越早」的有效理论版）。理论预测步数 $t_{th}\sim1/(\lambda_3\eta)$ 与实测「RQI>0.95 步数」定性相符（正文 [[p.6]]；Fig.5b 轴标注写作 $1/(2\lambda_3\eta)$，差一个因子 2，原文未解释，如实并列）。**相变**（Fig.4）：训练集能唯一确定线性结构的概率在 $r_c\approx0.4$ 处相变；经验上「$10^4$ 步内 RQI>0.95」的比例在同一位置相变（$p=10$）。

## <span class="sec-no">§3</span>证据与复现

- **RQI 预测准确率**（Fig.3，[[p.4]]；设定见附录 D：$p=10$、1D 嵌入、decoder 硬编码加法，[[p.15]]）：$\widehat{\mathrm{Acc}}$ 与真实 Acc 逐种子吻合。**自报局限**（附录 D，[[p.16]]）：高维下 RQI 定义过严——若仅第一维有线性结构、其余 $N-1$ 维任意，RQI≈0 但 decoder 可能丢弃无用维而正常泛化；「带 decoder 角色的 RQI」列为未来工作。
- **相变与轨迹**（Fig.4，[[p.5]]–[[p.6]]）：理论相变 $r_c=0.4$ 与经验 RQI 相变位置一致；1D 表征轨迹理论 vs 实测定性一致，定量差异作者归因于有效理论不含 decoder（假设 decoder 走无穷小步）。
- **四相相图**（Fig.6，[[p.8]]）：加法回归/加法分类/$S_3$ 三张相图均含四相——判据（表 1，[[p.14]]）：$10^5$ 步内训练 acc>90%？验证 acc>90%？两时刻差 <10^3 步？→ comprehension（都是且同步）/ grokking（都是但延迟）/ memorization（只拟合训练）/ confusion（连训练都拟合不了）。**grokking 被夹在 comprehension 与 memorization 之间**，作者明言这暗示它是「超参没调好」的产物（[[p.8]]）。
- **超参旋钮的附加相图**（附录 G，[[p.19]]–[[p.20]]）：小 batch **有害**（grokking 区在小 decoder lr+小 batch；大 batch+小 lr 直接 comprehension——「结晶需要逐渐降温的冰柜，而不是扰动系统的噪声」）；小初始化尺度有利（「冰中分子比气体中近，更易成键」）；表征（嵌入）weight decay 影响不大。
- **transformer 侧**（§4.2，[[p.8]]–[[p.9]]）：$p=53$ decoder-only；早期嵌入既无 PCA 也无 t-SNE 结构，泛化开始 coincide 于 PCA 投出**二维圆**；PCA 解释方差熵 $S=-\sum_i\sigma_i\log\sigma_i$ 先升后在泛化时骤降（「decoder 依赖低维流形、剪掉其余高维空间」）；**wd（只加 decoder、不加嵌入）显著加速泛化**——与 toy 设定相反，作者猜想源于嵌入维度/过参数化差异，「subject to further investigation」；**dropout 可把泛化时间压到 $10^3$ 步以下、grokking 完全消失**。
- **MNIST 首次 grokking 演示**（§4.3、附录 J，[[p.9]]–[[p.10]]、[[p.25]]–[[p.26]]）：1k 训练点 + 大初始化即可在主流基准上复现「先拟合后延迟泛化」；相图（最后一层 lr × wd）四相齐备——原文描述：右下（高 lr、高 wd）为 confusion、其旁为 comprehension，「随 wd 与 decoder lr 减小进入 grokking」、低 wd 低 lr 为 memorization——「足以的正则化可再次 de-grok」；泛化时间 vs 训练点数的曲线与 Power 形态相似（Fig.20）。
- **Alexander 原理**（附录 E，[[p.16]]）：作者**自报的信念**（非定理）——$P(R)\subseteq P(D)$：「今天的神经网络只会复制数据集（显式或隐式）告诉它做的事，没有自主创造力」；由此 RQI 与 $\widehat{\mathrm{Acc}}$ 有理想模型上界；Fig.10 显示训练模型**通常远离理想模型**；$p=10$ 时 <40% 数据（22/55 样本）即可能 RQI=1，与 $r_c$ 观察吻合。
- **非 Abel 群**（附录 H，[[p.21]]–[[p.23]]）：推广平行四边形 $\lVert E_aE_b-E_cE_d\rVert_F^2\le\delta$；**Abel 群两个平行四边形可推新的，非 Abel 群需要三个**；$S_3$ 上 RQI 相变 $r_c=0.5$；六嵌入矩阵的 PCA 前三主成分呈**六边形**；$S_3$ 上 $\widehat{\mathrm{Acc}}$ 是真实 Acc 的**下界**——作者明言「必存在 RQI 之外的泛化机制」。
- **图像分类移植**（附录 I，[[p.23]]–[[p.25]]）：同标签对吸引 + 尺度不变 → $\ell_{\mathrm{eff}}=\ell/Z$（$\ell=\sum_{\text{同标签对}}\lvert f(x)-f(y)\rvert^2$）；**可证明避免全局塌缩**（$\mathrm{d}Z/\mathrm{d}t=0$，Eq.33）——由此给出一个不用对比对的自监督方法（MNIST 2D 嵌入、100 步 Adam：同类塌缩到类均值、类均值可分）；与 neural collapse（Papyan et al.）的关系：能预测同类塌缩、**不能**预测类均值的等角紧框架（作者猜想需显式类间排斥，类比 Thomson 问题）。
- **彩票假说联系**（附录 K，[[p.25]]–[[p.26]]）：初始化嵌入投影到「泛化时主成分」上已含大量结构；用训练末主成分投影重构嵌入，前几个主成分即可达 99% 准确率——作者称之为彩票假说的**非标准解读**：「获胜彩票不是权重或子网络，而是特定的轴/线性组合」。
- **原文未报告**：四相边界的闭式判据（只有数值相图）；$r_c$ 的普适公式（加法 toy 0.4、$S_3$ 0.5，依任务而变）；$\delta$ 阈值敏感性扫描；有效理论与真实损失的差距定量（作者仅定性归因）；transformer 结论的强度（原文自称「初步证据」，[[p.10]]）。

## <span class="sec-no">§4</span>结论与局限

**结论**（§6，[[p.10]]）：<span class="badge b-plum">理论推导</span>（toy 有效理论：RQI、$\ell_{\mathrm{eff}}$、$\lambda_3$、守恒量）+ <span class="badge b-teal">原文实验</span>（相图、MNIST、图像分类移植）。表征反映数据结构时才使泛化成为可能；有效理论预测学习对训练比例的临界依赖；四相由 decoder 容量与学习速度决定；作者把这一步定位为「走向深度学习统计物理」——连接低层动态「微物理」与高层行为「热力学」。

**适用条件与局限**：核心理论在 toy 设定（加法、1D 嵌入、decoder 硬编码运算）内严格，transformer/Power 设定只有初步证据（作者自报）；理想模型假设（零训练损失 + 单射 decoder）现实中通常不成立（附录 E 自报「训练模型通常远离理想」）；RQI 高维过严（附录 D 自报）；理论-实测只有定性一致；「Goldilocks zone」指**超参/相空间**区域——注意与同作者群 Omnigrok（2210.01117）的「权重范数 Goldilocks 区」及 LU 机制（训练/测试损失对范数呈 L/U 形）是**两个不同概念**，本站术语表已据此区分。

### 自测题
**问**：为什么「数据越多 grok 越早」在有效理论里是自然结论，而不是反直觉的？
**答**：grokking 时间由有效 Hessian 最慢非零模式决定：$t\sim1/\lambda_3$。$\lambda_3$ 是平行四边形约束方程组的谱性质——训练样本越多，约束越多、越可能把零空间压到 $n_0=2$（唯一线性表征），且压得「快」（$\lambda_3$ 大）。低于 $r_c$ 时约束不够，$\lambda_3\approx0$，时间发散——这正是 Q2「临界训练集」的微观机制。对照 Power 的原始观察（验证准确率首达 99% 的时间随数据量下降），两者方向一致；但本文只给了定性一致（Fig.5b），没有拟合出幂律指数（对比 Notsawo 2306.13253 的 $t_4(r)=ar^{-\gamma}+b$）。

## <span class="sec-no">§5</span>论文关系

**明确引用**（均回原文核实）：Power et al. 2022 [1]（grokking 现象与设定；§4.2 以 $p=53$ 做「最小可复现例子」）；Nanda & Lieberum 2022 [2]（模加电路与相变类比）；Millidge 2022 [3]、Shah 2021 [4]（先前的非正式猜想）；Hoshen & Peleg 2016 [5]（图像学算术、数据充足故无 grokking）；Nakkiran et al. 双下降 [9,10]；Zaheer et al. 2017 Deep Sets [27]（附录 B 把 toy 推广到 Abel 群的依据）；Papyan et al. 2020 neural collapse [28]（附录 I 对照）；Olsson et al. 2022 induction heads [23]（「微观机制↔宏观性能」的方法类比）；Woodworth et al. 2020 kernel/rich [34]（附录 J 初始化尺度→体制的引据）；同作者群 Omnigrok [33]（参考文献列出，LU 机制为后续工作）。

**编辑归类**：「为什么延迟」家族奠基文本之一（与 Thilak slingshot、Žunkovič 可解模型并列为 2022 第一批解释，见入门路线）；Goldilocks zone / 四相（comprehension-grokking-memorization-confusion）术语的原始出处，Notsawo 2306.13253 与 ICLR2026 两个深读页均引用其分类法；与 Kumar 2310.06110（lazy→rich，特征学习速率）、Mohamadi 2407.12332（核区谱下界+逃逸）构成「同一现象三种严格化」的三角对照：本文旋钮是**表征几何**（平行四边形/范数比），Kumar 是**特征学习速率**（α），Mohamadi 是**核区谱**——对「wd 是否必要」三者一致回答：非必要、但常加速（本文 toy 中表征 wd 影响不大，transformer 中 decoder wd 有益，[[p.9]]、[[p.20]]）。与 Omnigrok 合读可见同作者群从「超参相空间 Goldilocks」到「权重范数 Goldilocks + LU 机制」的叙事演化；与 Nanda 合读：本文说「学出时钟般的线性表征就泛化」，Nanda 进一步指出学到的正是傅里叶时钟电路。
