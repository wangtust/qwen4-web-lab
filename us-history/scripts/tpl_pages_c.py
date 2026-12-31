#!/usr/bin/env python3
"""Page templates C: documents, cases, elections, glossary."""
from tpl_common import page, esc, source_links, CUTOFF, ERA_COLORS

KIND_LABELS = {"document": "文献", "speech": "演说", "ruling": "判决", "order": "行政令"}


def _tag(root, eid, label, color=None):
    style = f' style="--c:{color}"' if color else ""
    return f'<a class="tag{" tag-plain" if not color else ""}" href="{root}pages/eras/{eid}.html"{style}>{esc(label)}</a>'


def render_documents_index(ctx):
    root = "../../"
    cards = []
    for d in ctx["documents"]:
        cards.append(f"""
<a class="doc-card" href="{root}pages/documents/{d['id']}.html">
  <span class="doc-kind chip-type">{KIND_LABELS.get(d['kind'], d['kind'])}</span>
  <h3>{esc(d['zh'])}<small>{esc(d['en'])} · {esc(d['year'])}</small></h3>
  <p>{esc(d['summary'][:96])}…</p>
</a>""")
    body = f"""
<section class="page-head"><h1>原始史料选读</h1>
<p class="page-lede">{len(ctx['documents'])} 篇奠基性文本的中文提要：独立宣言、宪法与权利法案、《联邦党人文集》（第 10、51 篇）、门罗咨文、华盛顿告别演说、邦联条例、西北条例、解放宣言、葛底斯堡演说、第十四修正案、里程碑判决、第 9066 号行政令、选举权法、罗案与 2026 年关税案判决。
每篇提供定位、提要与阅读要点；原文以公有领域档案链接为准（国家档案馆、国会图书馆、最高法院），版权在世的文本只作概述不引原文。查阅日期 {CUTOFF}。</p></section>
<div class="doc-grid">{"".join(cards)}</div>
"""
    return page("原始史料选读", body, root=root, active_nav="pages/documents/index.html",
                breadcrumbs=[("首页", "index.html"), ("原始史料选读", None)],
                desc="美国史奠基性文本的中文提要与档案链接。")


def render_document(doc, ctx):
    root = "../../"
    era_by_id, pres_by_no = ctx["era_by_id"], ctx["pres_by_no"]
    points = "".join(f"<li>{esc(x)}</li>" for x in doc["points"])
    quote = ""
    if doc.get("quote"):
        quote = (f'<figure class="doc-quote"><blockquote lang="en">{esc(doc["quote"])}</blockquote>'
                 f'<figcaption>原文摘录（公有领域文本；完整档案见下方来源）</figcaption></figure>')
    pres_links = "".join(
        f'<a class="tag tag-plain" href="{root}pages/presidents/{pres_by_no[n]["id"]}.html">第{n}任 {esc(pres_by_no[n]["zh"])}</a>'
        for n in doc.get("pres", []) if n in pres_by_no)
    era_links = "".join(
        f'<a class="tag" href="{root}pages/eras/{e}.html" style="--c:{ERA_COLORS.get(e, "#555")}">{esc(era_by_id.get(e, {}).get("name", e))}</a>'
        for e in doc.get("eras", []))
    topic_links = "".join(
        f'<a class="tag tag-plain" href="{root}pages/topics/{t}.html">{esc(ctx["topic_by_id"].get(t, {}).get("name", t))}</a>'
        for t in doc.get("topics", []))
    ev_links = "".join(
        f'<li><a href="{root}pages/events.html#{e}">{esc(ctx["event_by_id"][e]["year"])} · {esc(ctx["event_by_id"][e]["title"])}</a></li>'
        for e in doc.get("events", []) if e in ctx["event_by_id"])
    body = f"""
<section class="p-hero doc-hero">
  <div class="p-hero-inner">
    <div class="p-port doc-mark" aria-hidden="true"><span>{KIND_LABELS.get(doc['kind'], '文')}</span></div>
    <div class="p-id">
      <p class="p-en">{esc(doc['en'])} · {esc(doc['year'])}</p>
      <h1>{esc(doc['zh'])}</h1>
      <p class="p-meta">{esc(doc['origin'])}</p>
    </div>
  </div>
</section>
<section class="psec"><h2>提要</h2><p>{esc(doc['summary'])}</p>{quote}</section>
<section class="psec"><h2>阅读要点</h2><ul class="law-list">{points}</ul></section>
<section class="psec rel-sec"><h2>关联导航</h2>
  <p class="rel-line"><span class="rel-label">时期</span>{era_links}</p>
  <p class="rel-line"><span class="rel-label">总统</span>{pres_links}</p>
  <p class="rel-line"><span class="rel-label">专题</span>{topic_links}</p>
  {f'<ul class="rel-events">{ev_links}</ul>' if ev_links else ''}
</section>
<section class="psec sources-sec"><h2>档案与来源</h2>{source_links(doc['srcs'], ctx['sources'], root=root)}
<p class="src-note">延伸检索：总表见<a href="{root}pages/sources.html">史料与来源</a>；素材许可见素材清单。</p></section>
"""
    return page(doc["zh"], body, root=root, active_nav="pages/documents/index.html",
                breadcrumbs=[("首页", "index.html"), ("原始史料选读", "pages/documents/index.html"), (doc["zh"], None)],
                desc=f"{doc['zh']}（{doc['year']}）：中文提要、阅读要点与档案链接。")


def render_cases(ctx):
    root = "../"
    era_by_id, pres_by_no = ctx["era_by_id"], ctx["pres_by_no"]
    rows = []
    for c in sorted(ctx["cases"], key=lambda x: x["year"]):
        vote = esc(c["vote"]) if c.get("vote") else "记载不一"
        eras = " ".join(
            f'<a class="tag tag-plain" href="{root}pages/eras/{e}.html">{esc(era_by_id.get(e, {}).get("name", e))}</a>'
            for e in c.get("eras", []))
        pres = " ".join(
            f'<a class="tag tag-plain" href="{root}pages/presidents/{pres_by_no[n]["id"]}.html">第{n}任</a>'
            for n in c.get("pres", []) if n in pres_by_no)
        rows.append(f"""
<article class="case-card" id="{c['id']}">
  <header><span class="case-year">{c['year']}</span>
    <h3>{esc(c['name'])} <small>{esc(c['en'])}</small></h3>
    <span class="case-vote">{vote}</span></header>
  <p class="case-holding"><strong>要旨：</strong>{esc(c['holding'])}</p>
  <p class="case-cont"><strong>争议：</strong>{esc(c['controversy'])}</p>
  <p class="case-rel">{eras} {pres}</p>
</article>""")
    body = f"""
<section class="page-head"><h1>宪法里程碑判例</h1>
<p class="page-lede">{len(ctx['cases'])} 个重塑联邦秩序的判决：从马伯里案的司法审查到 2026 年关税案的紧急权力边界。每案列年份、投票比（记载不一者注明）、裁判要旨与一句争议；关联时期与总统见卡片。</p></section>
<div class="case-list">{"".join(rows)}</div>
"""
    return page("宪法里程碑判例", body, root=root, active_nav="pages/cases.html",
                breadcrumbs=[("首页", "index.html"), ("判例", None)],
                desc="美国宪法史里程碑判例索引：要旨、争议与关联。")


def render_elections(ctx):
    root = "../"
    rows = []
    for e in ctx["elections"]:
        div = ' <span class="chip chip-warn">普选/选举人背离</span>' if e.get("divergent") else ""
        note = f'<p class="el-note">{esc(e["note"])}</p>' if e.get("note") else ""
        runner = f'{esc(e["r"])}（{esc(e["rp"])}）' if e.get("r") else "无实质对手"
        rows.append(f"""
<li class="el-row" id="el-{e['year']}">
  <span class="el-year">{e['year']}</span>
  <span class="el-w"><b>{esc(e['w'])}</b>（{esc(e['wp'])}）胜 · 败者 {runner}</span>{div}{note}
</li>""")
    body = f"""
<section class="page-head"><h1>总统选举谱系</h1>
<p class="page-lede">{len(ctx['elections'])} 次选举（1788–2024）：胜选者与败者、政党归属与关键注记。
标记“普选/选举人背离”者共 5 次：1824（众议院决定）、1876、1888、2000、2016——理解“编号、人物、任期、届次”四个口径为何必须分开，这张表是最直接的证据。当选届数与继任口径见<a href="{root}pages/presidents/index.html">总统图谱</a>与<a href="{root}pages/about.html">方法说明</a>。</p></section>
<ol class="el-list">{"".join(rows)}</ol>
"""
    return page("总统选举谱系", body, root=root, active_nav="pages/elections.html",
                breadcrumbs=[("首页", "index.html"), ("选举", None)],
                desc="1788–2024 年总统选举谱系与普选/选举人背离标记。")


def render_glossary(ctx):
    root = "../"
    items = []
    for t in ctx["glossary"]:
        items.append(f"""
<dt id="g-{esc(t['term'])}">{esc(t['term'])} <small>{esc(t['en'])}</small></dt>
<dd>{esc(t['def'])}</dd>""")
    body = f"""
<section class="page-head"><h1>术语表</h1>
<p class="page-lede">{len(ctx['glossary'])} 个读美国史绕不开的概念：从选举人团、阻挠议事到吉姆·克劳、预先审查、超级PAC 与 DOGE。按主题顺序排列，非字母序。</p></section>
<dl class="glossary">{"".join(items)}</dl>
"""
    return page("术语表", body, root=root, active_nav="pages/glossary.html",
                breadcrumbs=[("首页", "index.html"), ("术语表", None)],
                desc="美国史政治与法律术语中文释义。")


MAPS = [
 {"slug": "map-louisiana", "year": "1783–1810",
  "title": "领土演变四联图（原始特许 / 1776 / 1790 / 1810）",
  "caption": "四幅历史地图合册：十三州原始特许地、1776、1790 与 1810 年的州与领地框架——路易斯安那购地（1803）前后的领土骨架。",
  "limit": "原图为英文合册扫描件；1810 面板尚未反映购地后的完整西界，须配合下幅总览图阅读。"},
 {"slug": "map-mexican", "year": "1846–1848",
  "title": "墨西哥割让（Mexican Cession）",
  "caption": "美墨战争后《瓜达卢佩-伊达尔戈条约》（1848）割让地的框架图：今加利福尼亚、内华达、犹他、新墨西哥等 territory 的来源。",
  "limit": "原图英文；边界为条约原则线，实际勘界与后续调整（加兹登购地等）须另参总览图。"},
 {"slug": "map-growth", "year": "1783–1917",
  "title": "领土 acquisitions 总览（法文原图）",
  "caption": "单幅总览：1783  original 十三州、1803 购地、1819 佛罗里达、1845 得克萨斯、1846 俄勒冈、1848 墨西哥割让、1853 加兹登、1867 阿拉斯加、1898 夏威夷与波多黎各、1917 维尔京群岛。",
  "limit": "原图标注为法文，本页以中文图注对照；图中“cession espagnole/britannique”等为法文术语，边界为历史示意而非精确勘界。"},
]


def render_maps(ctx):
    root = "../"
    figs = []
    for m in MAPS:
        a = ctx["assets_by_slug"].get(m["slug"])
        if not a:
            continue
        src = a.get("source_url") or ""
        figs.append(f"""
<figure class="map-card">
  <img src="{root}{a['file']}" alt="{esc(m['title'])}" loading="lazy">
  <figcaption>
    <span class="map-year">{esc(m['year'])}</span>
    <h3>{esc(m['title'])}</h3>
    <p>{esc(m['caption'])}</p>
    <p class="map-limit">局限：{esc(m['limit'])}</p>
    <p class="map-src">素材：公有领域/CC0 · <a href="{esc(src)}" rel="noopener" target="_blank">来源页</a> · 查阅 {CUTOFF} · 许可 {esc(a.get('license',''))}</p>
  </figcaption>
</figure>""")
    body = f"""
<section class="page-head"><h1>领土演变地图</h1>
<p class="page-lede">公有领域历史地图三幅，逐幅标注对应年份与局限：地图是历史的示意而非精确勘界，合册与法文原图均以中文图注对照阅读。
得克萨斯、俄勒冈、阿拉斯加等单项 acquisition 的条约细节见<a href="{root}pages/topics/expansion.html">“领土扩张”专题</a>。</p></section>
<div class="map-grid">{"".join(figs)}</div>
"""
    return page("领土演变地图", body, root=root, active_nav="pages/maps.html",
                breadcrumbs=[("首页", "index.html"), ("地图", None)],
                desc="美国领土演变的公有领域历史地图：年份与局限标注。")
