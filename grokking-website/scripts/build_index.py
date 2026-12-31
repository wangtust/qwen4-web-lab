#!/usr/bin/env python3
"""Assemble data/papers.json: merge arXiv verification, local stamps, README
metadata and editorial topic assignments into the master index.

Editorial assignments (topics/tasks/models/difficulty) are this site's own
grouping, based on TASK-SURVEY.md and reading of the papers; they are marked
as 编辑归类 on the site, distinct from explicit citations in the papers.
"""
import json
import re
from pathlib import Path

# scripts/ lives inside the website dir in both layouts:
#   original repo: <repo>/website/scripts/  -> W = <repo>/website, PDFs at <repo>/
#   standalone:    <lab>/grokking-website/scripts/ -> W = the site dir itself
W = Path(__file__).resolve().parents[1]
ROOT = W.parent
DOCS = W / "docs"

# ---- editorial table --------------------------------------------------------
# slug-suffix -> dict(topics, task, model, difficulty, note)
# topics: phenomena | learns | delay | observe | boundaries  (readings handled separately)
T = {
 "2003-02218": dict(topics=["phenomena","delay"], task="real-vision", model="theory+mlp", diff=3,
    note="大学习率相变（catapult）：grokking 思想的统计物理前身；可解网络+MNIST/CIFAR 实证"),
 "2110-00683": dict(topics=["phenomena","delay"], task="teacher-student", model="spin-glass", diff=3,
    note="过参数化网络非典型相变：统计物理路线，grokking 前身的理论工作"),
 "2201-02177": dict(topics=["phenomena"], task="op-tables", model="transformer", diff=1,
    note="起源论文：模除 mod 97 等二元运算表上首次系统报告延迟泛化；数据效率曲线；权重衰减消融"),
 "2205-10343": dict(topics=["delay","phenomena"], task="modular-addition", model="toy+transformer", diff=3,
    note="表征学习有效理论：四阶段、Goldilocks zone、权重范数与初始化尺度"),
 "2206-04817": dict(topics=["delay"], task="real-vision+op-tables", model="transformer", diff=2,
    note="弹弓机制：自适应优化器下最后一层范数的循环增长与损失尖峰，隐式正则化"),
 "2210-01117": dict(topics=["phenomena","delay","boundaries"], task="real-data+op-tables", model="mlp+transformer", diff=2,
    note="Omnigrok：推广到 QM9 等非算法数据（效应更弱）；训练/测试损失景观失配解释"),
 "2210-15435": dict(topics=["boundaries","phenomena"], task="cellular-automaton", model="solvable+tensor-network", diff=3,
    note="局部规则（1D 规则 30）学习的 grokking 相变：临界指数与 grokking 时间分布的解析结果"),
 "2301-02679": dict(topics=["learns"], task="modular-arithmetic", model="analytic-net", diff=2,
    note="模算术的解析权重解：完全可解释的 grokking 网络，离散傅里叶结构"),
 "2301-05217": dict(topics=["learns","observe"], task="modular-addition", model="transformer", diff=2,
    note="逆向工程出时钟算法（傅里叶乘法）；restricted/excluded loss 进度度量；三阶段"),
 "2302-03025": dict(topics=["learns"], task="group-operations", model="transformer+toy", diff=2,
    note="普适性玩具模型：S_n 不可约表示、二面体群；网络如何学群运算"),
 "2305-13673": dict(topics=["boundaries"], task="hierarchical-cfg", model="gpt", diff=3,
    note="Physics of LM Part 1：GPT 学数百 token 的 CFG 层级结构；隐状态捕获结构、注意力≈动态规划"),
 "2305-18741": dict(topics=["boundaries"], task="hierarchical-syntax", model="transformer", diff=2,
    note="structural grokking 开山（ACL 2023）：语法句子域内饱和后需超长训练才层级泛化；深度呈倒 U 型"),
 "2306-13253": dict(topics=["observe"], task="op-tables", model="transformer", diff=3,
    note="从损失景观提前预测 grokking：景观几何统计量在 grok 前很久已可分"),
 "2306-17844": dict(topics=["learns"], task="modular-addition", model="transformer+mlp", diff=2,
    note="时钟 vs 披萨算法：同一任务的不同机制解；梯度对称性/距离无关性指标；算法相图"),
 "2308-09543": dict(topics=["observe","delay"], task="multi-task", model="transformer+mlp", diff=3,
    note="潜状态模型（HMM）：延迟、绕行（detour）与分叉的训练动态分解"),
 "2309-02390": dict(topics=["delay","learns"], task="modular-addition+group", model="transformer", diff=2,
    note="电路效率解释：泛化电路参数范数更高效，权重衰减推动从记忆电路切换"),
 "2310-03262": dict(topics=["observe","boundaries"], task="llm-benchmarks", model="llm", diff=3,
    note="PassUntil：无穷分辨率评估把突变能力解析为平滑曲线，预测涌现"),
 "2310-06110": dict(topics=["delay"], task="modular-addition", model="theoretical", diff=3,
    note="lazy→rich 转变理论：核区到时滞后的相变解释"),
 "2310-13061": dict(topics=["phenomena","delay"], task="modular-addition+noise", model="transformer", diff=2,
    note="损坏数据上的 grokking：标签噪声下 disentangle 记忆与泛化"),
 "2310-16441": dict(topics=["boundaries","delay"], task="synthetic-regression", model="linear-estimator", diff=3,
    note="线性估计器中的可解 grokking：'会 grok 却不懂'，收敛速率差解释"),
 "2310-17247": dict(topics=["boundaries"], task="parity+synthetic", model="gp+bnn+rf", diff=2,
    note="非神经网络（高斯过程/BNN/随机森林）也能 grok：模型复杂度视角"),
 "2311-04163": dict(topics=["delay"], task="theory+vision", model="theory", diff=3,
    note="相反信号的离群点对优化的超额影响：与 grokking 关联待细读核实"),
 "2311-18817": dict(topics=["delay"], task="two-layers-net", model="theory", diff=3,
    note="早/晚相位隐式偏好的二分可证明诱导 grokking（流形/特征学习视角）"),
 "2312-06581": dict(topics=["learns"], task="group-multiplication", model="transformer", diff=2,
    note="陪集分解学群乘法：S4~S6、D2n、Frobenius 群 F20"),
 "2401-10463": dict(topics=["phenomena","boundaries"], task="lm-sentiment", model="gpt2", diff=2,
    note="语言模型临界数据规模：IMDb/Yelp 上构造 grokking，提出临界数据量假设"),
 "2402-08946": dict(topics=["observe"], task="parity+modular", model="mlp", diff=2,
    note="grokking 中 sharpness 的测量：尖度动态与泛化时刻"),
 "2402-15175": dict(topics=["delay"], task="unified-view", model="theory+transformer", diff=2,
    note="电路竞争统一视角：grokking=双下降=涌现能力？"),
 "2402-15555": dict(topics=["readings","boundaries","delay","observe"], task="real-vision+text", model="mlp+cnn+resnet+gpt", diff=2,
    note="精读一：延迟鲁棒性、局部复杂度、区域迁移；'DNN 总是 grok'"),
 "2402-16726": dict(topics=["learns"], task="modular-polynomials", model="transformer", diff=2,
    note="模多项式 grokked transformer 的内部电路实证解释（减法等不对称性）"),
 "2404-16367": dict(topics=["boundaries"], task="hierarchical-syntax", model="transformer", diff=2,
    note="无 planted trees 学层级语法：LM 目标是层级泛化的归纳偏置；贝叶斯视角"),
 "2405-15071": dict(topics=["readings","boundaries","learns"], task="implicit-reasoning", model="gpt2", diff=2,
    note="精读二：组合/比较隐式推理只能靠 grokking 学会；φ 分布定律；两种电路两种 OOD 命运"),
 "2405-16658": dict(topics=["observe"], task="arithmetic", model="kan-transformer", diff=3,
    note="Kolmogorov-Arnold 表征加速算术 grokking"),
 "2405-19454": dict(topics=["phenomena"], task="modular+vision", model="mlp+resnet", diff=2,
    note="Deep grokking：深度/宽度对泛化时刻的影响"),
 "2405-20233": dict(topics=["observe"], task="modular-mul", model="transformer", diff=2,
    note="GrokFast：把参数轨迹视作时间随机信号做谱分解、放大慢变（泛化）分量：模乘加速 ×50.49（GROKFAST-MA；EMA 变体 ×43.84）"),
 "2406-02550": dict(topics=["boundaries"], task="modular-linear-family", model="transformer", diff=3,
    note="上下文学习与技能组合的涌现：部分任务预训练、其余 OOD 测试"),
 "2406-03495": dict(topics=["learns"], task="modular-polynomials", model="transformer+theory", diff=3,
    note="模多项式 grokking：解析解与可学习性分类"),
 "2407-12332": dict(topics=["delay"], task="modular-addition", model="theory", diff=3,
    note="核区→逃逸核区的严格理论：最大边际与特征学习"),
 "2407-20199": dict(topics=["boundaries"], task="modular-arithmetic", model="agop-rfm", diff=3,
    note="非梯度模型（AGOP/随机森林类）也 grok：学 block-circulant 特征"),
 "2408-08944": dict(topics=["observe","phenomena"], task="modular+parity", model="mlp", diff=2,
    note="高阶互信息进度度量：grokking 是涌现相变"),
 "2410-07041": dict(topics=["phenomena","boundaries"], task="gcd+modular+eigenvalue", model="transformer", diff=2,
    note="重复样本（two-set 训练）带来的涌现性质：GCD、模乘、矩阵特征值"),
 "2411-00247": dict(topics=["delay","boundaries"], task="toy+boosting", model="telescoping-model", diff=2,
    note="望远镜透镜：简单树集成模型给 grokking/梯度提升以实证洞察"),
 "2412-04619": dict(topics=["boundaries"], task="hierarchical-syntax", model="lm", diff=2,
    note="structural grokking=线性 vs 层级训练子集竞争；无竞争则立即学会"),
 "2412-09810": dict(topics=["observe","delay"], task="modular+vision", model="transformer+cnn", diff=2,
    note="复杂度动态：压缩率代理的复杂度相变；惩罚复杂度可加速"),
 "2501-04697": dict(topics=["delay","observe"], task="modular+algorithmic", model="transformer", diff=3,
    note="数值稳定性边缘：grokking 与浮点精度/训练稳定性的关系"),
 "2502-01774": dict(topics=["delay"], task="modular", model="theory+empirical", diff=2,
    note="统计现象解释：grokking 是记忆/泛化分解的统计结果"),
 "2504-03162": dict(topics=["learns","observe"], task="prime-field-ops", model="transformer+theory", diff=3,
    note="超越进度度量：素数域运算上 grokking 机制的理论洞察"),
 "2605-09724": dict(topics=["phenomena"], task="modular-division", model="transformer", diff=3,
    note="模型容量决定 grok：记忆化速度 T_mem 与泛化速度 T_gen 相交的容量点（NeurIPS 2026）"),
 "2607-12735": dict(topics=["phenomena"], task="parity+modular", model="theory+empirical", diff=3,
    note="表征先验为何有效：特征族对齐、无标签不变性、关键窗口"),
 "acl2023": dict(topics=["boundaries"], task="sparse-boolean-parity", model="transformer+lstm", diff=2,
    note="稀疏布尔奇偶上的 simplicity bias：transformer 语言简单变体泛化优于 LSTM"),
 "emnlp2024": dict(topics=["boundaries"], task="hierarchical-syntax", model="transformer", diff=2,
    note="语义训练信号促进层级句法泛化：形式+语义使层级泛化提前"),
 "iclr2026": dict(topics=["boundaries","observe"], task="llm-pretraining", model="llm", diff=2,
    note="真实 LLM 预训练中的 grokking：记忆化完成 vs 下游泛化起飞的滞后；无测试集监控"),
 "naacl2025": dict(topics=["boundaries"], task="copying", model="gpt2", diff=2,
    note="复制能力的 grokking：induction head 自浅入深形成，速度与 token 量无关"),
 "pmlr2026": dict(topics=["boundaries"], task="k-parity", model="diffusion-lm", diff=3,
    note="masked diffusion 目标下 k-parity 不再 grok：目标函数重塑学习景观（ICML 2026）"),
 "ressquare2026": dict(topics=["boundaries","learns"], task="discrete-log", model="transformer", diff=3,
    note="离散对数的首次系统 grokking：staged 数据调度；乘性特征结构（预印本，未同行评审）"),
 "survey": dict(topics=["phenomena","delay"], task="survey", model="survey", diff=1,
    note="ACM 综述：三阶段定义；11 种解释假说系统梳理（§4）"),
}

TOPICS = {
 "phenomena": dict(title="现象与条件", slug="phenomena",
   blurb="grokking 在什么条件下出现、消失或变形：数据比例、初始化、优化器、权重衰减、训练时长、模型容量与表征先验。"),
 "learns": dict(title="模型学到了什么", slug="learns",
   blurb="逆向工程出的算法与电路：时钟算法、披萨算法、模多项式、群运算与陪集——不同电路如何完成相似任务。"),
 "delay": dict(title="为什么泛化会延迟", slug="delay",
   blurb="十一种解释假说的对照：电路效率、记忆-泛化竞争、隐式偏置、lazy-to-rich、表征学习、损失景观、局部复杂度。"),
 "observe": dict(title="怎样提前观察和加速", slug="observe",
   blurb="进度度量、信息论指标、复杂度动态、数值稳定性与加速方法：哪些能实时计算、是否用了测试标签。"),
 "boundaries": dict(title="现象的边界", slug="boundaries",
   blurb="从模运算到奇偶、语法、推理、上下文学习、预训练与非神经网络模型：哪些地方 grokking 存在、消失或变形。"),
}

ROUTES = {
 "beginner": dict(title="入门｜看懂现象", slug="beginner",
   sub="训练集拟合之后，测试集为什么可以很久不动？",
   papers=["2201-02177", "survey"], ),
 "principle": dict(title="原理｜跟着模型算一次", slug="principle",
   sub="从模加法数据表到傅里叶电路，一步一步算出答案。",
   papers=["2301-05217", "2301-02679", "2306-17844"]),
 "research": dict(title="研究｜比较不同解释", slug="research",
   sub="按研究问题组织专题，串联代表论文、验证、反例与开放问题。",
   papers=[]),
}

def slug_of(fname: str) -> str:
    s = Path(fname).stem.lower()
    s = re.sub(r"[^a-z0-9]+", "-", s)
    return s.strip("-")

def key_of(slug: str) -> str:
    m = re.match(r"(\d{4}-\d{4,5})", slug)
    if m:
        return m.group(1)
    if slug.startswith("acl"): return "acl2023"
    if slug.startswith("emnlp"): return "emnlp2024"
    if slug.startswith("iclr"): return "iclr2026"
    if slug.startswith("naacl"): return "naacl2025"
    if slug.startswith("pmlr"): return "pmlr2026"
    if slug.startswith("ressquare"): return "ressquare2026"
    if slug.startswith("survey"): return "survey"
    return slug

NON_ARXIV = {
 "acl2023": dict(
   title="Simplicity Bias in Transformers and their Ability to Learn Sparse Boolean Functions",
   authors=["Satwik Bhattamishra","Arkil Patel","Varun Kanade","Phil Blunsom"],
   year=2023, venue="ACL 2023 (Long)", url="https://aclanthology.org/2023.acl-long.317/",
   doi="", code=""),
 "emnlp2024": dict(
   title="Semantic Training Signals Promote Hierarchical Syntactic Generalization in Transformers",
   authors=["Aditya Yedetore","Najoung Kim"], year=2024,
   venue="EMNLP 2024", url="https://aclanthology.org/2024.emnlp-main.235/", doi="", code=""),
 "naacl2025": dict(
   title="Language Models \u201cGrok\u201d to Copy",
   authors=["Ang Lv","Ruobing Xie","Xingwu Sun","Zhanhui Kang","Rui Yan"], year=2025,
   venue="NAACL 2025 (Short)", url="https://aclanthology.org/2025.naacl-short.61/", doi="", code=""),
 "pmlr2026": dict(
   title="Tuning the Implicit Regularizer of Masked Diffusion Language Models: Enhancing Generalization via Insights from k-Parity",
   authors=["Jianhao Huang","Baharan Mirzasoleiman"], year=2026,
   venue="ICML 2026 (PMLR v306)", url="https://proceedings.mlr.press/v306/huang26an.html", doi="", code=""),
 "iclr2026": dict(
   title="Grokking in Pretraining? Monitor LLM's Memorization-to-Generalization Without Test",
   authors=["Ziyue Li","Chenrui Fan","Tianyi Zhou"], year=2026,
   venue="ICLR 2026 (Poster)", url="https://openreview.net/forum?id=blfwRondjY", doi="",
   code="", note="OpenReview 线上标题作 \u201cGrokking in LLM Pretraining? Monitor Memorization-to-Generalization without Test\u201d，与本地 PDF 首页措辞略异"),
 "ressquare2026": dict(
   title="Grokking the Discrete Logarithm: Scaling Across Model Capacity and Mechanistic Analysis",
   authors=["David Vesterlund"], year=2026,
   venue="Research Square 预印本（未同行评审）", url="https://doi.org/10.21203/rs.3.rs-11336985/v1",
   doi="10.21203/rs.3.rs-11336985/v1", code=""),
 "survey": dict(
   title="A Survey on Grokking",
   authors=["Francesco Bertolotti","Walter Cazzola"], year=2026,
   venue="ACM Computing Surveys 58(13), Article 327", url="https://doi.org/10.1145/3814603",
   doi="10.1145/3814603", code=""),
}

# reading status: deep = 本站已全文/主体深读；targeted = 关键主张已定点核对；pending = 待深读
READ_STATUS = {
 "2201-02177": "deep", "2301-05217": "deep", "2306-17844": "deep",
 "2205-10343": "deep", "2306-13253": "deep", "iclr2026": "deep", "survey": "deep",
 "2206-04817": "deep", "2310-06110": "deep",
 "2402-15555": "targeted", "2405-15071": "targeted", "2407-12332": "targeted",
}

CODE_URLS = {
 "2201-02177": "https://github.com/openai/grok",
 "2301-05217": "https://github.com/neelnanda-io/Grokking",
 "2306-17844": "https://github.com/fjzzq2002/pizza",
 "2401-10463": "https://github.com/Xuekai-Zhu/Critical-Data-Size",
 "2405-15071": "https://github.com/OSU-NLP-Group/GrokkedTransformer",
}

# venue overrides from verified sources (arXiv journal_ref/comment, PMLR, OpenReview)
VENUE_FIX = {
 "2310.16441": "ICLR 2024",
 "2302.03025": "ICML 2023",
 "2404.16367": "TACL 2025",
 "2411.00247": "NeurIPS 2024",
 "2605.09724": "NeurIPS 2026",
 "2407.20199": "ICML 2025 (Oral)",
 "2412.04619": "EMNLP 2025",
 "2308.09543": "TMLR 2023（2024-01 有勘误）",
 "2406.02550": "NeurIPS 2024 (Oral)",
}

def venue_from_first_page(slug):
    p = W / "extracted" / f"{slug}.txt"
    if not p.exists():
        return ""
    head = re.sub(r"\s+", " ", p.read_text(encoding="utf-8", errors="ignore")[:3000])
    m = re.search(r"Published as a conference paper at\s*(ICLR \d{4}|ICML \d{4}|NeurIPS \d{4}|COLM \d{4}|ACL \d{4}|EMNLP \d{4}|NAACL \d{4})", head)
    if m:
        return m.group(1)
    if "Published in Transactions on Machine Learning Research" in head:
        return "TMLR"
    m = re.search(r"Proceedings of the \d+(?:st|nd|rd|th) Conference of the Nations of the Americas[^)]*\)", head)
    if m:
        return "NAACL " + (re.search(r"(20\d{2})", m.group(0)).group(1) if re.search(r"(20\d{2})", m.group(0)) else "")
    m = re.search(r"Proceedings of the \d+(?:st|nd|rd|th) (?:Conference on Empirical Methods in Natural Language Processing|Annual Meeting of the Association for Computational Linguistics)[^©]{0,40}?(20\d{2})", head)
    if m:
        return m.group(0).split(",")[0][:70]
    m = re.search(r"(ICML|ICLR|NeurIPS) (20\d{2}) Workshop", head)
    if m:
        return f"{m.group(1)} {m.group(2)} Workshop"
    return ""

def main():
    verify = json.loads((DOCS / "arxiv-verify.json").read_text())
    stamps = json.loads((DOCS / "local-stamps.json").read_text())
    manifest = {m["slug"]: m for m in json.loads((W / "extracted" / "_manifest.json").read_text())}

    papers = []
    for slug, m in sorted(manifest.items()):
        if slug == "_manifest":
            continue
        k = key_of(slug)
        ed = T.get(k, {})
        entry = {
            "id": slug,
            "key": k,
            "file": m["file"],
            "pages": m.get("pages"),
            "topics": ed.get("topics", []),
            "task": ed.get("task", ""),
            "model": ed.get("model", ""),
            "difficulty": ed.get("diff", 2),
            "editor_note": ed.get("note", ""),
            "reading_status": READ_STATUS.get(k, "pending"),
            "verified": "2026-12-24",
        }
        if k in NON_ARXIV:
            na = NON_ARXIV[k]
            entry.update({
                "title": na["title"], "authors": na["authors"], "year": na["year"],
                "venue": na["venue"], "url": na["url"], "doi": na.get("doi", ""),
                "code": na.get("code", ""), "arxiv_id": "",
                "version_local": None, "version_latest": None,
                "source_note": na.get("note", ""),
                "is_survey": k == "survey",
            })
        else:
            aid = re.match(r"(\d{4}-\d{4,5})", slug)
            aid = aid.group(1).replace("-", ".") if aid else ""
            e = verify["arxiv"].get(aid, {})
            st = stamps.get(slug) or {}
            comment = e.get("comment", "")
            venue = VENUE_FIX.get(k) or e.get("journal_ref", "") or venue_from_first_page(slug)
            if not venue:
                mv = re.search(
                    r"(ICML|ICLR|NeurIPS|NIPS|TMLR|ACL|EMNLP|NAACL|COLT|COLM|AISTATS|UAI|CVPR|ICCV|ECCV|KDD|AAAI|IJCAI)[^.,;]*",
                    comment)
                if mv:
                    venue = mv.group(0).strip()
                elif comment:
                    venue = "arXiv 预印本"
                else:
                    venue = "arXiv 预印本"
            entry.update({
                "title": e.get("title", ""), "authors": e.get("authors", []),
                "year": int((e.get("published") or "2000")[:4]),
                "venue": venue,
                "url": e.get("abs_url", f"https://arxiv.org/abs/{aid}"),
                "doi": "", "code": CODE_URLS.get(k, ""),
                "arxiv_id": aid,
                "version_local": st.get("local_version"),
                "version_latest": int(e.get("latest_version") or 1),
                "comment": e.get("comment", ""),
                "is_survey": False,
            })
        papers.append(entry)

    # sanity
    ids = [p["id"] for p in papers]
    assert len(ids) == len(set(ids)), "duplicate ids"
    assert len(papers) == 55, f"expected 55, got {len(papers)}"
    missing_topics = [p["id"] for p in papers if not p["topics"]]
    assert not missing_topics, f"missing topics: {missing_topics}"

    out = {
        "generated": "2026-12-24",
        "count": len(papers),
        "topics": TOPICS,
        "routes": ROUTES,
        "papers": papers,
    }
    (W / "data" / "papers.json").write_text(
        json.dumps(out, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"wrote data/papers.json: {len(papers)} papers")
    # stats
    from collections import Counter
    tc = Counter(t for p in papers for t in p["topics"])
    print("topic counts:", dict(tc))
    print("reading:", Counter(p["reading_status"] for p in papers))

if __name__ == "__main__":
    main()
