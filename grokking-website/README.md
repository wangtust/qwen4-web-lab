# Grokking 研究导读与机制实验室 · website/

中文互动网站：帮助学过线性代数、概率与神经网络基础的读者理解本地 55 篇 grokking（延迟泛化）论文——它们在研究什么、各自怎样解释延迟泛化、哪些实验能区分不同解释。

任务书见上一级目录 `TASK-WEBSITE.md`；资料库背景见 `../README.md`、`../TASK-SURVEY.md`、`../CLOSE-READINGS.md`。

## 运行（本地预览）

静态网站，无外部依赖（KaTeX 已本地化于 `assets/vendor/`）。**在仓库根目录**（`grokking-papers/`）启动服务，使论文页的「本地 PDF」链接（`../<文件名>.pdf`）可解析：

```bash
cd /path/to/grokking-papers
python3 -m http.server 8080
# 浏览器打开 http://localhost:8080/website/
```

只浏览网站本身（不需要本地 PDF 链接）时，也可直接在 `website/` 内起服务：`python3 -m http.server 8081`，访问 `http://localhost:8081/`。

> **独立目录布局**：本站也可作为独立仓库目录（如 `grokking-website/`，PDF 不随附）运行。此时 `build.py` 检测到上级目录无对应 PDF，会自动把论文页的「打开本地 PDF」降级为「本站未随附 PDF，请通过上方原文链接获取」，不产生死链；`verify.py`/`build_index.py` 亦自动适配（以 `scripts/` 的上级目录为站点根，PDF 对应关系改以 `data/papers.json` 为基准并给出警告）。两种布局下 `build.py`/`verify.py` 均可直接运行。

## 构建（可重复）

```bash
python3 website/scripts/build_index.py   # 重建主索引 data/papers.json（合并 arXiv 核验结果+编辑归类）
python3 website/scripts/build.py         # 由 data/ + content/ + templates/ 生成全部 HTML 与 data/search.json
python3 website/scripts/verify.py        # 自动核对（见下）
```

依赖：Python 3 + `pymupdf`、`markdown`、`jinja2`（`pip install pymupdf markdown jinja2`）。构建不需要网络。

## 更新文献

1. 新 PDF 放入上级目录 → `python3 website/scripts/extract_pdfs.py`（全文提取到 `extracted/`，页码标记 `[[p.N]]`，N=文件页序）；
2. arXiv 论文：`python3 website/scripts/verify_arxiv.py`（在线核验版本/标题/作者，写 `docs/arxiv-verify.json`），然后在 `scripts/build_index.py` 的编辑表（T 字典）中补一行归类；非 arXiv 文献在 `NON_ARXIV` 字典中登记；
3. 在 `data/titles.json` 补中文标题/短题/动机；
4. 写正文 `content/paper-<id>.md`（结构见下）与可选 `data/locate.json` 追加原文定位行；
5. `python3 website/scripts/build.py && python3 website/scripts/verify.py`。

### 论文详情页正文约定（content/paper-<id>.md）

- 固定小节：`## §1 研究问题与贡献`、`## §2 原理与推导`、`## §3 证据与复现`、`## §4 结论与局限`（含「自测题」）、`## §5 论文关系`；
- 证据类型用徽章标注：`<span class="badge b-teal">原文实验</span>`（teal）/`b-plum` 理论证明/`b-amber` 作者假说/`b-train` 本站推导或复现/`badge`（无色彩类）待核实；
- 原文定位用 `[[p.4]]` 或 `[[p.4|§3.1 Fig.2]]`（build.py 自动转成链接 chip，指向 arXiv PDF 对应页）；
- 数学用 `\( … \)` 与 `$$ … $$`（KaTeX 渲染）；本站补充推导包在 `<div class="site-math" markdown="1">` 中并注明（`markdown="1"` 属性必加：site-math 是块级 HTML，缺了它框内的 `**强调**` 等行内 markdown 不会被解析）；
- 区分「明确引用」（论文原文引用关系）与「编辑归类」（本站归纳），不混用；
- 无法核实的细节写「待核实」并保留缺口，禁止依据文件名/摘要补造。

## 复现实验

`scripts/repro_grokking.py`：模加法 + 一层 transformer + AdamW（纯 numpy，CPU），梯度经数值校验（`--check`，最差相对误差 ~6e-7）。固定种子；原始曲线在 `data/curves/repro-*.json`（含超参与环境记录），运行日志在 `docs/repro-*.log`。早期发散超参的运行归档在 `docs/archive/`。

**结果如实记录**：在 P=31、40% 数据、lr=1e-4 的设定下，60k 步（wd=1.0 与 3.0）与 **200k 步（wd=1.0）**、100k 步（P=17）均**未观察到延迟泛化**——模型完成或部分完成记忆，但测试准确率停在随机水平；wd=0 的运行在中后期出现损失发散（logits 范数无界增长，与文献叙述一致）。早期 lr=1e-3 的发散运行归档于 `docs/archive/`。未观察到 grokking 的 run 同样保留并进入图解 1 的「本地复现实验」数据源（标注「未达阈值」）；grok 形态曲线仅以明确标注的教学模拟提供。详见 `docs/PROGRESS.md` 与 `docs/repro-*.log`。

## 验证

- `python3 scripts/verify.py`：PDF↔详情页一一对应、重复记录、缺失字段、本地断链、数学占位符残留、空白页、JS 语法（node --check）、搜索索引覆盖、复现 manifest 完整性、HTML 字面 `**` 残留（回归保险）、阅读状态徽章↔数据一致性（阅读状态自第 3 轮起单源于 papers.json——由 build_index.py 的 READ_STATUS 生成；页面徽章与推导一致）。
- 浏览器回归（Playwright，第 3 轮引入）：`node scripts/browser-regression.cjs`——桌面 1280×900 + 移动 390×844 双视口遍历首页/索引/深读页/术语表/图解页，断言控制台 0 错误、无横向溢出、KaTeX 实际渲染、搜索下拉与筛选交互、徽章三态、图解 1–7 控件（第 5 轮起 95 断言）；截图存 `screenshots/`。运行方法与本机依赖见脚本头部注释。

## 阅读状态与深读进度

- **2026-12-24（建站）**：55/55 详情页有实质正文——6 篇深读（Power、Nanda、Clock&Pizza、Humayun、Wang、ACM 综述；其中 Humayun/Wang 为「关键主张定点核对」）+ 49 篇初稿（基于原文摘要/导言/结论快读）；locate.json 原有 177 条原文定位；跨论文对照表 55 行（仅已核实条目）；手算示例以「本站补充推导」标注。当时 deep-list.json 把全部 55 篇列为深读，页面徽章因此过宽（全部显示「本站已深读」）——与 PROGRESS.md「徽章如实区分」的记载不符，已于下一轮修正。
- **2026-12-30（优化第 2 轮）**：deep-list.json 收窄为实际深读的 6 篇，徽章恢复如实（深读 6 / 定点核对 2 / 初稿 47；verify.py 新增「徽章↔数据一致性」回归检查）；**2 篇经全文深读升级**——Notsawo 2306.13253（损失景观预测；初稿的三处引用错误与一处捏造协议已径正，见其深读页）与 ICLR2026（LLM 预训练监控，含实验设置速览）；GrokFast 页补实验设置速览并径正 locate 表「无 wd 变体 ×43.84」的张冠李戴（×43.84 属 EMA 变体 wd=0.005，无 wd 的 MA 为 ×13.57）；locate.json 增至 190 条；术语表增至 41 条（新增「GROKFAST-MA vs GROKFAST(EMA)」区分）；verify.py 新增「HTML 无字面 **」回归检查。
- **2026-12-30（优化第 3 轮）**：**浏览器回归落地**（scripts/browser-regression.cjs，77 断言全过；截图入 screenshots/）并借此修复 4 类真实缺陷——① build.py 论文页循环误用上一循环遗留变量 q，导致 **55 个论文页的「原文定位」表全部渲染成 ACM 综述的行**（已修，加防回归断言）；② 图解 JS innerHTML 字符串含字面 `**`（measures.js/modular.js，verify.py 检查 9 扫不到 JS）；③ 移动端横向溢出 4 处（术语表 .ref nowrap、长 venue 徽章、markdown 表格无滚动容器×3）；④ 图解 3 频谱断言口径（svg→canvas 运行时替换）。**Liu 2205.10343（有效理论）经全文深读升级**（深读 7 / 定点核对 2 / 初稿 46）：初稿的「decoder-only toy」误述与虚构的「范数 U 形 Goldilocks」手算例已径正（后者属 Omnigrok 的 LU 机制），site-math 块替换为附录 L 真实推导；**Goldilocks zone 术语两义径正**（2205.10343=相空间区域 vs Omnigrok/2308.09543=权重范数区域，术语表/专题页同步）；locate.json 该篇 3→15 行（全站 202 条）。**deep-list.json 删除、阅读状态单源化**（build_index.py READ_STATUS → papers.json；verify.py 检查 10 与 build.py 回退路径均已适配并验证）。
- **2026-12-31（优化第 4 轮）**：**Thilak 2206.04817（slingshot）经全文深读升级**（深读 8 / 定点核对 2 / 初稿 45）：初稿的两处径正——① 把 Lyu & Li 的**损失下降率** $O(1/(t(\log t)^{2-2/L}))$ 误作「范数增长率」；② 虚构的一维尖峰手算例替换为论文 §3.1 的 **ε 二次模型真实推导**（收缩条件 $\lVert A\rVert_s<2\epsilon/\mu$）；并如实并列原文内部矛盾（[[p.2]] 范数 $O(t)$ vs [[p.3]] $O(\log t)$）与合成数据上 ε 效应的非单调。locate.json 该篇 4→19 行（全站 217 条）。**r3 遗留核实**：topic-delay B3「Liu et al.：线性区域穿越数下降」归属查清——是**站外第三篇 Liu**（Liu, Michaud & Tegmark 2023「Grokking as compression」，arXiv:2310.05918，综述 §4.5 引文 [53]），非站内两篇 Liu，已补全引用并标注非本站篇目；**Omnigrok 页 Goldilocks/LU 表述与两义辨析对齐**（其 Goldilocks=权重空间球壳 $w\approx w_c$，出处 Fort & Scherlis 2019；与前作的衔接改述为原文实际引用关系）。浏览器回归计数断言同步（深读 8/初稿 45；新增 Thilak 深读页断言块；初稿样例改用 Chughtai 2302-03025）。
- **2027-01-01（优化第 5 轮）**：**Kumar 2310.06110（lazy→rich）经全文深读升级**（深读 9 / 定点核对 2 / 初稿 44）：初稿的本站虚构两分量手算例替换为**原文 §5+附录 11.1 的初始 NTK 对角化真实推导**（线性本征值 $1/D$、二次 $2\epsilon^2/D^2$；核回归 $P\approx D$ 学径向部分、$P\approx D^2$ 才学完整目标）；新增损失分解三项与最优解 $M=(1/\alpha\epsilon)\beta^\star\beta^{\star\top}$、CKA、线性化失效判据 $y^\top K^{-1}y$、Varma 三主张逐条对照（附录 9）、wd 补偿实验与 $O(\kappa)$ 定量预测（附录 13）、「充分但非必要」的自适应优化器结论（附录 14）、损失 vs 准确率等价性（附录 16）等；三角对照补角——与 Liu 页（表征几何）、Thilak 页（优化失稳）构成「同一现象三种严格化」，并显式辨析**两个 ε 同名不同物**（Thilak=自适应步分母曲率阈值 vs Kumar=激活二次项权重）。locate.json 该篇 3→25 行（全站 239 条）；experiments.json Kumar 行回填。浏览器回归计数同步（深读 9/初稿 43；新增 Kumar 深读页断言块 7 条；初稿样例仍为 Chughtai 2302-03025）。**Mohamadi 2407.12332 经全文定点核对升级**（定点核对 3 / 初稿 43，任务书第 2 项递进）：初稿的两处径正——① 虚构手算例（relu 激活 + 标量 $a+b$ 输入）与原文架构（二次激活 + one-hot 输入）不符，替换为 Proposition 3.8 的 Fourier 构造走读（附录 F）；② 自测题把下界机制误归为「核特征谱弥散」——原文下界走**置换等变性**论证（Thm 2.4/3.3/3.4，任务书「核区谱下界」提法据此径正）；新增：两个根本问题与作答、四定理族（3.1/3.4/3.6、4.3/4.5/4.6）与样本复杂度比例（回归 Õ(1/p)、分类 Õ(1/p^{1/3})）、$\ell_\infty$ 度量选择依据（Adam 隐式偏置）、五图实证（含 transformer eNTK 时序）、与 Gromov 脚注 1 分歧、原文宽度常数 4p/8p 内部不一致如实并列。locate.json 该篇 3→14 行（全站 250 条）；experiments.json Mohamadi 行回填（原行 p=97/40% 与原文不符，径正）。回归新增 Mohamadi 徽章断言（95 断言）。

## 目录

```
website/
  index.html            首页（交互训练曲线 hero + 路线 + 专题 + 检索）
  pages/                路线页×3、专题页×6、论文详情页×55、索引/时间线/术语表/图解/关于
  assets/css/site.css   设计系统（相变实验记录本：坐标纸+仪器曲线配色）
  assets/js/            site.js（搜索/TOC/筛选）、curves.js（图解1+hero）、
                       modular.js（图解2）、measures.js（图解3）
  assets/vendor/katex/  KaTeX 0.16.22 本地化（离线公式渲染）
  data/                 papers.json（主索引）、titles.json、topics 路由、glossary.json、
                       experiments.json（跨论文对照，仅已核实条目）、locate.json（原文定位）、
                       related.json、extras.json、search.json、curves/（复现曲线+manifest）
  content/              各页中文正文（markdown，构建输入）
  templates/            Jinja2 模板
  scripts/              extract_pdfs / verify_arxiv / build_index / build / verify / repro_grokking /
                        browser-regression（Playwright 回归，第 3 轮）
  screenshots/          浏览器回归截图（desktop-*/mobile-*，第 3 轮）
  extracted/            55 篇全文提取（[[p.N]] 页码标记；工作资料，保留）
  docs/                 PROGRESS.md、arxiv-verify.json、local-stamps.json、repro 日志、archive/
```

## 数据与版权

- 原 PDF 保存在上级目录，本站不随附分发；论文页提供 arXiv/出版社原文链接与本地文件定位。
- 正文讲解、翻译标题、自绘图解为本站原创；论文图表不复制（示意图自行绘制并标注「示意图」）。
- 核验日期：2026-12-24（arXiv API、ACL Anthology、PMLR、OpenReview、DOI、GitHub 可达性）。
