# 网站实施进度日志（最终状态）

> 任务书：TASK-WEBSITE.md ｜ 完成日期：2026-12-24 ｜ 构建：`python3 scripts/build.py`；核对：`python3 scripts/verify.py`（ALL CHECKS PASSED）

## 阶段 0：资料库（完成）

- 55 份 PDF 全部提取（`extracted/`，`[[p.N]]` 文件页序标记）；39 份含控制字符已清洗。
- 48 篇 arXiv 经 API 核验（`docs/arxiv-verify.json`）；本地版本戳 = 线上最新（48/48）。
- 7 篇非 arXiv 逐一核验出处（ACL Anthology 2023.acl-long.317 / 2024.emnlp-main.235 / 2025.naacl-short.61；PMLR v306 huang26an；OpenReview blfwRondjY；RS DOI 10.21203/rs.3.rs-11336985/v1；ACM DOI 10.1145/3814603）。
- 官方代码仓库可达性核验：openai/grok、neelnanda-io/Grokking、fjzzq2002/pizza、OSU-NLP-Group/GrokkedTransformer、Xuekai-Zhu/Critical-Data-Size（ironjr/grokfast 见论文摘要）。
- 原文内部矛盾两处已标注「待核实」：Nanda 附录 D.1（wd 方向文字与数字相反）；Zhong §4 首句（Model A/B 对应写反）。ICLR2026 线上标题与本地 PDF 措辞差异已记录。

## 阶段 1：骨架 + 首页 + 入门路线 + 三篇示范页（完成）

- 设计系统（相变实验记录本：坐标纸底纹、仪器蓝/信号朱红配色、衬线中文正文）；KaTeX 0.16.22 本地化（离线公式）。
- 首页：交互训练曲线 hero（阈值滑杆/对数横轴）、三路线卡、六专题表、五维检索、资料库状态。
- 入门路线页（含嵌入图解 1）；Power / Nanda / Clock&Pizza 三篇深读示范页。

## 阶段 2：专题 + 精读 + 交互（完成）

- 六专题页（phenomena/learns/delay/observe/boundaries + topics 总览）；delay 专题以综述 §4 的 11 假说为骨架并给出判别实验设计。
- 两篇精读页（Humayun / Wang）：关键主张逐项回原文核对（页码见 locate.json）。
- 综述页（三阶段定义 + 11 假说地图 + 本站核对修正）。
- 交互图解 1–7 全部实现：训练轨迹 explorer（复现曲线+教学模拟+对照 run）、模加傅里叶电路（P=113 关键频率为原文数据；穷举验证/单频率歧义实时计算）、进度指标（阶段模拟 + 频谱消融实验室，DFT 定义逐项核对自 Nanda §5.1）、记忆-泛化竞争、局部复杂度与区域迁移（区域计数实时计算）、隐式推理与 OOD（符号电路教学模拟）、跨论文实验对照表（11 条已核实条目，缺失留空）。

## 第二轮深读升级（完成，2026-12-24）

- **49 篇初稿全部升级为深读页**：逐篇回原文核对设置/公式/实验/附录（upgrade-digest 定向提取 + 分段阅读），补充手算示例（site-math 标注）、证据定位（locate.json 共 177 条，含页码与章节/图表号）、适用条件与局限；消除模板式空话（每页含该论文特有的数字/构造/争议点）。
- **深读状态逐条确认后才改**：data/deep-list.json 55/55；页面徽章「本站已深读」；build.py 状态逻辑修正（deep-list 驱动）。
- **跨论文对照表扩充至 55 行**（每篇至少一行；仅已核实条目，缺失字段留空）。
- **图解来源对应审计**：fig-modular 关键频率 {14,35,41,42,52}、fig-measures restricted/excluded 定义、fig-complexity r=0.005、fig-compare ×43.84 均回原文命中；Wang 页补注原文记号 Cgen/Cmem。
- **修复**：6 个非 arXiv 内容文件缺 paper- 前缀导致正文未挂载；locate 表未传入模板上下文；深读徽章逻辑。
- **验收**：verify.py ALL CHECKS PASSED；Playwright 桌面 1280（Varma 页：5 定位行、33 KaTeX、0 错误）与移动 390（Mohamadi 页：无溢出、5 定位行、0 错误）通过；截图 .playwright-mcp/。
- **保留**：复现负结果（200k 步未 grok）与全部「教学模拟/示意图」标识不变。

## 阶段 3：全量补齐 + 验证（完成）

- 55/55 详情页有正文：6 篇深读（Power、Nanda、Clock&Pizza、Humayun、Wang、综述）+ 49 篇基于原文摘要/导言/结论快读的初稿（页面状态徽章如实区分「已深读/初稿」）。初稿中超出摘要范围的细节一律未补造；需要深读才能确认的点标「原文未报告/待核实」。
- 全量索引（URL 可分享筛选）、可筛选时间线、术语表（40 条）、面包屑、前后篇导航、站内搜索（论文/专题/路线/术语）。
- 自动核对 `scripts/verify.py`：PDF↔页面一一对应（55/55）、无重复记录、2057 条本地链接全通、无数学占位符残留、无空白页、JS 语法（node --check）、搜索索引覆盖 55 篇、复现 manifest 完整 → **ALL CHECKS PASSED**。
- 浏览器验证（Playwright）：桌面 1280 与移动 390 视口无横向溢出、无控制台错误；键盘操作验证（图解 1 方向键读数、图解 5 方向键调阶段、搜索下拉键盘导航）；截图见 `.playwright-mcp/`。

## 复现实验（如实记录）

- `scripts/repro_grokking.py`：numpy 实现模加 + 1 层 transformer + AdamW；梯度数值校验最差相对误差 6.4e-7。
- **负结果**：P=31、40% 数据、lr=1e-4 下，60k 步（wd=1.0/3.0）与 **200k 步（wd=1.0）**、100k 步（P=17）均**未观察到延迟泛化**：模型完成/部分完成记忆但测试停在随机水平；wd=0 运行中后期损失发散（logits 无界增长，与文献一致）。早期 lr=1e-3 发散运行归档于 `docs/archive/`。
- 结论：本站小实现未在观察窗内复现 grokking；图解 1 的复现数据源因此标注「未达阈值/未观察到泛化」，grok 形态曲线仅以明确标注的教学模拟提供。日志：`docs/repro-*.log`。

## 已知缺口（移交后续）

- 49 篇初稿页的「原理与推导/证据」深度低于 6 篇深读页；跨论文对照表仅 11 条已核实条目。
- 复现未成功观察 grokking（见上）；若后续成功，应替换图解 1 的模拟曲线为复现曲线。
- 图解 4–6 为教学模拟/符号构造，非原文数据；对应原始证据见各详情页 locate 表。
