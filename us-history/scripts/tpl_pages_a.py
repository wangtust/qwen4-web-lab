#!/usr/bin/env python3
"""Page templates A: homepage, presidents index, president detail."""
from tpl_common import (page, esc, source_links, SITE_NAME, CUTOFF,
                        ERA_COLORS, TYPE_LABELS, NAV)

# Non-overlapping band boundaries for the hero timeline (era start years).
BAND = [
    ("colonial", 1607, 1765), ("revolution", 1765, 1789),
    ("early-republic", 1789, 1828), ("antebellum", 1828, 1861),
    ("civil-war", 1861, 1865), ("reconstruction", 1865, 1877),
    ("gilded-progress", 1877, 1914), ("wars-depression", 1914, 1945),
    ("cold-war", 1945, 1991), ("contemporary", 1991, 2026),
]


def _img_tag(slug, alt, cls="portrait", root=""):
    rel = _AVAILABLE_IMAGES.get(slug)
    if rel:
        return (f'<img class="{cls}" src="{root}{rel}" '
                f'alt="{esc(alt)}" loading="lazy">')
    return None


_AVAILABLE_IMAGES = {}


def set_available_images(mapping):
    _AVAILABLE_IMAGES.update(mapping)


def _monogram(p, root=""):
    en = p.get("en", "")
    parts = [x for x in en.split() if x not in ("", ".")]
    letter = parts[-1][0] if parts else "?"
    return f'<span class="monogram" aria-hidden="true">{esc(letter)}</span>'


def _party_class(party):
    if "民主" in party:
        return "dem"
    if "共和" in party:
        return "gop"
    if "辉格" in party or "联邦党" in party or "国家统一" in party or "自由土地" in party:
        return "other"
    return "other"


def render_index(ctx):
    eras, topics, sources = ctx["eras"], ctx["topics"], ctx["sources"]
    events, presidents = ctx["events"], ctx["presidents"]
    stats = ctx["stats"]
    era_by_id = {e["id"]: e for e in eras}

    # hero band
    segs = []
    total = 2026 - 1607
    for eid, a, b in BAND:
        e = era_by_id.get(eid)
        if not e:
            continue
        w = max((b - a) / total * 100, 2.6)
        narrow = ' narrow' if w < 6 else ''
        segs.append(
            f'<a class="band-seg{narrow}" href="pages/eras/{eid}.html" '
            f'title="{esc(e["name"])}（{a}–{b}）" '
            f'style="--w:{w:.2f}%;--c:{ERA_COLORS[eid]}" '
            f'aria-label="{esc(e["name"])}（{esc(e["years"])}）">'
            f'<span class="band-label">{esc(e["name"])}</span>'
            f'<span class="band-years">{a}–{b}</span></a>')
    ind = era_by_id.get("indigenous")
    band = "".join(segs)

    # compact president strip (47 numbers, one plaque per number)
    strip = []
    for no in range(1, 48):
        p = ctx["pres_by_no"].get(no)
        if not p:
            continue
        ts = [t for t in p["terms"] if t["no"] == no]
        if not ts:
            continue
        y0 = min(t["start"] for t in ts)[:4]
        y1 = "至今" if any(t.get("ongoing") for t in ts) else max(t.get("end", "") for t in ts)[:4]
        strip.append(
            f'<a class="mini-plaque" href="pages/presidents/{p["id"]}.html#term-{no}">'
            f'<b>{no}</b><span>{esc(p["zh"])}</span>'
            f'<small>{esc(y0)}–{esc(y1)}</small></a>')
    strip = "".join(strip)

    # era cards
    era_cards = []
    for e in eras:
        era_cards.append(
            f'<a class="era-card" href="pages/eras/{e["id"]}.html" '
            f'style="--c:{ERA_COLORS[e["id"]]}">'
            f'<span class="era-chip" aria-hidden="true"></span>'
            f'<h3>{esc(e["name"])}<small>{esc(e["years"])}</small></h3>'
            f'<p>{esc(e["summary"])}</p></a>')
    era_cards = "".join(era_cards)

    # topic cards
    topic_cards = []
    for t in topics:
        topic_cards.append(
            f'<a class="topic-card" href="pages/topics/{t["id"]}.html">'
            f'<h3>{esc(t["name"])}<small>{esc(t["en"])}</small></h3>'
            f'<p>{esc(t["summary"])}</p>'
            f'<span class="topic-meta">关联时期 {len(t["eras"])} · 关联总统 {len(t["presidents"])}</span></a>')
    topic_cards = "".join(topic_cards)

    # timeline (all events, client-side filtered)
    timeline = _timeline_html(events, ctx, root="")

    body = f"""
<section class="hero">
  <div class="hero-inner">
    <p class="hero-kicker">1607 — 2026 · 资料截止 {CUTOFF}</p>
    <h1 class="hero-title">美国史鉴</h1>
    <p class="hero-sub">从原住民社会到当代：分期、总统、事件、人物与史料的一体化互动图谱。<br>
    47 个总统编号 · 45 位独立人物 · {len(events)} 条大事记 · {len(topics)} 个专题。</p>
    <div class="hero-actions">
      <a class="btn" href="pages/presidents/index.html">进入总统图谱</a>
      <a class="btn btn-ghost" href="pages/events.html">浏览大事年表</a>
    </div>
  </div>
  <div class="era-band" role="navigation" aria-label="历史分期时间带">
    <a class="band-pre" href="pages/eras/indigenous.html" style="--c:{ERA_COLORS['indigenous']}">
      <span class="band-label">原住民社会</span><span class="band-years">1607年前</span></a>
    {band}
  </div>
  <p class="band-note">时间带按 1607–2026 近似比例绘制；分期存在重叠（如独立与制宪始于 1765），详见各时期页“分期依据”。</p>
</section>

<section class="section" id="presidents">
  <div class="section-head">
    <h2>总统速览 <small>47 块牌匾 · {len(presidents)} 位人物</small></h2>
    <p>白宫官方计数为“45 位总统、47 块牌匾”：克利夫兰（第22、24任）与特朗普（第45、47任）各有两个不连续任期。点击任一块牌匾进入对应任期。</p>
  </div>
  <div class="mini-strip" role="list" aria-label="总统牌匾速览">{strip}</div>
  <p class="section-more"><a href="pages/presidents/index.html">打开完整总统图谱（含肖像与筛选）→</a></p>
</section>

<section class="section" id="timeline">
  <div class="section-head">
    <h2>可筛选时间轴 <small>{len(events)} 条事件</small></h2>
    <p>按时期与类型筛选，或直接输入关键词（人名、事件名、年份均可）。</p>
  </div>
  {_filter_bar("tl")}
  <div class="timeline" id="tl-list" data-filter-for="tl">{timeline}</div>
  <p class="timeline-empty" hidden>没有匹配的事件——试试更宽的关键词。</p>
  <p class="section-more"><a href="pages/events.html">完整大事年表 →</a></p>
</section>

<section class="section" id="eras">
  <div class="section-head"><h2>历史分期 <small>{len(eras)} 个时期</small></h2>
  <p>分期是分析工具而非自然切割：本站为每个时期给出分期依据与重叠说明，主题线索（奴隶制、公民权利、移民等）常跨越时期边界。</p></div>
  <div class="era-grid">{era_cards}</div>
</section>

<section class="section" id="topics">
  <div class="section-head"><h2>专题 <small>{len(topics)} 条主题线索</small></h2>
  <p>每个专题以里程碑时间线串起跨时期的主题演变，并链接相关时期、总统、人物与事件。</p></div>
  <div class="topic-grid">{topic_cards}</div>
</section>

<section class="section" id="deep">
  <div class="section-head"><h2>深读与参考 <small>史料 · 判例 · 选举 · 术语</small></h2>
  <p>四层参考页把散落在各页的线索收拢成可浏览的主线：奠基文本、里程碑判决、选举数据与概念释义。</p></div>
  <div class="topic-grid">
    <a class="topic-card" href="pages/documents/index.html"><h3>原始史料选读<small>Documents</small></h3><p>{len(ctx['documents'])} 篇奠基文本的中文提要、阅读要点与档案链接。</p></a>
    <a class="topic-card" href="pages/cases.html"><h3>宪法里程碑判例<small>Cases</small></h3><p>{len(ctx['cases'])} 个重塑联邦秩序的判决：要旨、争议与关联。</p></a>
    <a class="topic-card" href="pages/elections.html"><h3>总统选举谱系<small>Elections</small></h3><p>{len(ctx['elections'])} 次选举（1788–2024）与普选/选举人背离标记。</p></a>
    <a class="topic-card" href="pages/glossary.html"><h3>术语表<small>Glossary</small></h3><p>{len(ctx['glossary'])} 个政治与法律概念的中文释义。</p></a>
    <a class="topic-card" href="pages/maps.html"><h3>领土演变地图<small>Maps</small></h3><p>公有领域历史地图，逐幅标注年份与局限。</p></a>
  </div>
</section>

<section class="section section-ink" id="about-blurb">
  <div class="section-head"><h2>我们如何编写</h2></div>
  <div class="ink-cols">
    <p><strong>来源分层。</strong>关键事实逐条标注出处；原始史料（档案、文献、影像）与二手解释（机构综述、学术著作、新闻报道）分别标示。官方名录以白宫“总统名人堂”与 Miller Center 为基准交叉核对。</p>
    <p><strong>多视角呈现。</strong>对存在史学争议的内容（如重建评价、原子弹决策、当代政治事件）并列不同解释，不替读者下唯一结论。</p>
    <p><strong>当代内容的纪律。</strong>2000 年后的条目一律标注查阅日期（{CUTOFF}），区分可核实事实与进行中的解释之争。</p>
    <p><a class="btn btn-ghost" href="pages/about.html">方法说明全文 →</a> <a class="btn btn-ghost" href="pages/sources.html">来源总表 →</a></p>
  </div>
</section>
"""
    return page("首页", body, root="", active_nav="index.html",
                desc="面向中文读者的美国历史互动图谱：分期、总统、事件、人物与史料。")


def _filter_bar(fid):
    return f"""
<div class="filter-bar" data-filter="{fid}">
  <input type="search" class="filter-q" placeholder="关键词（如：内战、1861、民权、Trump）" aria-label="筛选关键词">
  <div class="filter-chips" role="group" aria-label="按时期筛选">
    <button class="chip active" data-era="all">全部时期</button>
    <button class="chip" data-era="indigenous">原住民</button>
    <button class="chip" data-era="colonial">殖民</button>
    <button class="chip" data-era="revolution">独立制宪</button>
    <button class="chip" data-era="early-republic">早期共和</button>
    <button class="chip" data-era="antebellum">扩张危机</button>
    <button class="chip" data-era="civil-war">内战</button>
    <button class="chip" data-era="reconstruction">重建</button>
    <button class="chip" data-era="gilded-progress">工业进步</button>
    <button class="chip" data-era="wars-depression">战争萧条</button>
    <button class="chip" data-era="cold-war">冷战民权</button>
    <button class="chip" data-era="contemporary">当代</button>
  </div>
  <div class="filter-chips" role="group" aria-label="按类型筛选">
    <button class="chip tchip active" data-type="all">全部类型</button>
    <button class="chip tchip" data-type="political">政治</button>
    <button class="chip tchip" data-type="military">军事</button>
    <button class="chip tchip" data-type="diplomacy">外交</button>
    <button class="chip tchip" data-type="econ">经济</button>
    <button class="chip tchip" data-type="social">社会</button>
    <button class="chip tchip" data-type="rights">权利</button>
    <button class="chip tchip" data-type="culture">文化</button>
  </div>
  <span class="filter-count" aria-live="polite"></span>
</div>"""


def _timeline_html(events, ctx, root="", era_by_id=None):
    era_by_id = era_by_id or {e["id"]: e for e in ctx["eras"]}
    pres_by_no = ctx["pres_by_no"]
    out = []
    for ev in events:
        era = ev["eras"][0] if ev["eras"] else ""
        color = ERA_COLORS.get(era, "#555")
        srcs = []
        for sid in ev.get("src", []):
            s = ctx["sources"].get(sid)
            if s:
                srcs.append(f'<a href="{esc(s["url"])}" rel="noopener" target="_blank">{esc(s["title"])}</a>')
        pres_link = ""
        pn = ev.get("pres")
        if pn and pn in pres_by_no:
            p = pres_by_no[pn]
            pres_link = f' <a class="evt-pres" href="{root}pages/presidents/{p["id"]}.html">第{pn}任 · {esc(p["zh"])}</a>'
        kws = " ".join([ev["title"], ev["desc"], str(ev["sort"]),
                        TYPE_LABELS.get(ev.get("type", ""), "")] +
                       [era_by_id.get(x, {}).get("name", "") for x in ev["eras"]])
        out.append(f"""
<article class="evt" data-era="{' '.join(ev['eras'])}" data-type="{esc(ev.get('type',''))}"
         data-year="{ev['sort']}" data-search="{esc(kws.lower())}">
  <div class="evt-rail" style="--c:{color}" aria-hidden="true"><span class="evt-dot"></span></div>
  <div class="evt-body">
    <h4 class="evt-title">{esc(ev["year"])} · {esc(ev["title"])}
      <span class="chip chip-type">{TYPE_LABELS.get(ev.get("type",""),"·")}</span></h4>
    <p class="evt-desc">{esc(ev["desc"])}{pres_link}</p>
    {'<p class="evt-src">来源：' + '；'.join(srcs) + '</p>' if srcs else ''}
  </div>
</article>""")
    return "".join(out)


def render_presidents_index(ctx):
    root = "../../"
    presidents = ctx["presidents_sorted"]
    stats = ctx["stats"]
    plaques = []
    for no in range(1, 48):
        p = ctx["pres_by_no"].get(no)
        if not p:
            continue
        ts = [t for t in p["terms"] if t["no"] == no]
        if not ts:
            continue
        y0 = min(t["start"] for t in ts)[:4]
        y1 = "至今" if any(t.get("ongoing") for t in ts) else max(t.get("end", "") for t in ts)[:4]
        years = f"{y0}–{y1}"
        img = _img_tag(p["id"], f"{p['zh']}肖像", root=root)
        port = img or _monogram(p)
        nonconsec = ' <span class="chip chip-warn">非连续任期</span>' if len(p["nos"]) > 1 and no == p["nos"][-1] else ""
        plaques.append(f"""
<a class="plaque" href="{root}pages/presidents/{p['id']}.html#term-{no}"
   data-no="{no}" data-era="{' '.join(p.get('tags', []))}" data-search="{esc((p['zh'] + ' ' + p['en'] + ' ' + p['party'] + ' ' + years + ' 第' + str(no) + '任').lower())}">
  <span class="plaque-no" aria-hidden="true">{no}</span>
  <span class="plaque-port">{port}</span>
  <span class="plaque-name">{esc(p["zh"])}{nonconsec}<small>{esc(p["en"])}</small></span>
  <span class="plaque-years">{years}</span>
  <span class="plaque-party {_party_class(p['party'])}">{esc(p["party"])}</span>
</a>""")
    plaques = "".join(plaques)

    body = f"""
<section class="page-head">
  <h1>总统图谱</h1>
  <p class="page-lede">第 1 任至第 47 任逐条核对白宫官方名录（“45 位总统、47 块牌匾”）与 Miller Center 数据集。
  每位总统详情页列出实际任期的起止日期、届次、副总统与任内重大事件；不连续任期、继任与任内离职均按史料单独处理。</p>
</section>
<section class="stat-row" aria-label="统计">
  <div class="stat"><b>47</b><span>总统编号</span></div>
  <div class="stat"><b>45</b><span>独立人物</span></div>
  <div class="stat"><b>{stats['years_in_office']}</b><span>累计在任年数（约）</span></div>
  <div class="stat"><b>{stats['died_in_office']}</b><span>任内病故/遇刺/辞职</span></div>
  <div class="stat"><b>2</b><span>非连续任期者（克利夫兰、特朗普）</span></div>
</section>
{_filter_bar("px")}
<div class="plaque-grid" id="px-list" data-filter-for="px">{plaques}</div>
<p class="timeline-empty" hidden>没有匹配的总统。</p>
<section class="note-box">
  <h2>编号口径说明</h2>
  <p>“第 X 任”指总统编号（presidency number），全美共 47 个编号；独立人物为 45 位——克利夫兰（22、24）与特朗普（45、47）各占两个编号。
  “届”指当选并完成的任期：如富兰克林·D·罗斯福当选四届（1932、1936、1940、1944），杜鲁门与约翰逊为继任后当选一届。
  继任者（如泰勒、菲尔莫尔、阿瑟、福特）未经理民选总统一职的程序获得职位，其“当选届数”记 0 并单独注明。</p>
</section>
"""
    return page("总统图谱", body, root=root, active_nav="pages/presidents/index.html",
                breadcrumbs=[("首页", "index.html"), ("总统图谱", None)],
                desc="第1任至第47任总统图谱：任期、届次、政党与肖像。")


def render_president(p, ctx):
    root = "../../"
    era_by_id = {e["id"]: e for e in ctx["eras"]}
    pres_by_no = ctx["pres_by_no"]
    pno = p["nos"]

    # prev/next by number
    prev_p = next_p = None
    if pno[0] - 1 >= 1:
        prev_p = pres_by_no.get(pno[0] - 1)
    if pno[-1] + 1 <= 47:
        next_p = pres_by_no.get(pno[-1] + 1)
    prev_html = (f'<a class="btn btn-ghost" href="{root}pages/presidents/{prev_p["id"]}.html">← 第{pno[0]-1}任 {esc(prev_p["zh"])}</a>'
                 if prev_p and prev_p["id"] != p["id"] else
                 (f'<a class="btn btn-ghost" href="{root}pages/presidents/{prev_p["id"]}.html#term-{prev_p["nos"][-1]}">← 同一人物的上一任期</a>' if prev_p else ""))
    next_html = (f'<a class="btn btn-ghost" href="{root}pages/presidents/{next_p["id"]}.html">第{pno[-1]+1}任 {esc(next_p["zh"])} →</a>'
                 if next_p and next_p["id"] != p["id"] else
                 (f'<a class="btn btn-ghost" href="{root}pages/presidents/{next_p["id"]}.html">下一任期 →</a>' if next_p else ""))

    # terms table (unique anchors: first row of a number gets #term-<no>)
    term_rows = []
    seen_no = {}
    for t in p["terms"]:
        no = t["no"]
        if no in seen_no:
            seen_no[no] += 1
            tid = f"term-{no}-{seen_no[no]}"
        else:
            seen_no[no] = 1
            tid = f"term-{no}"
        ongoing = ' <span class="chip chip-warn">任期中</span>' if t.get("ongoing") else ""
        end = "至今" if t.get("ongoing") else esc(t["end"])
        term_rows.append(f"""
<tr id="{tid}">
  <td class="term-no">第{no}任</td>
  <td>{esc(t['start'])} — {end}</td>
  <td>{esc(t.get('election',''))}</td>
  <td>{esc(t.get('vp',''))}</td>
  <td>{esc(t.get('note',''))}{ongoing}</td>
</tr>""")
    terms_table = "".join(term_rows)

    # portrait
    img = _img_tag(p["id"], f"{p['zh']}肖像", root=root)
    portrait = img or _monogram(p)

    # sections
    sec_labels = [("background", "上任背景"), ("domestic", "内政"), ("foreign", "外交与战争"),
                  ("laws", "重要法律与事件"), ("controversies", "争议"), ("legacy", "影响与遗产")]
    sec_html = []
    for key, label in sec_labels:
        items = p["sections"].get(key, [])
        if not items:
            continue
        if key == "laws":
            inner = "<ul class='law-list'>" + "".join(f"<li>{esc(x)}</li>" for x in items) + "</ul>"
        else:
            inner = "".join(f"<p>{esc(x)}</p>" for x in items)
        sec_html.append(f'<section class="psec"><h2>{label}</h2>{inner}</section>')
    sec_html = "".join(sec_html)

    short_note = ""
    if p.get("short"):
        short_note = ('<p class="note-line">※ 本任期较短，按史料密度精简呈现；详细脉络见关联时期页与大事年表。</p>')

    # related
    rel_eras = "".join(
        f'<a class="tag" href="{root}pages/eras/{e}.html" style="--c:{ERA_COLORS.get(e,"#555")}">{esc(era_by_id.get(e,{}).get("name",e))}</a>'
        for e in p.get("tags", []))
    rel_topics = "".join(
        f'<a class="tag tag-plain" href="{root}pages/topics/{t}.html">{esc(ctx["topic_by_id"].get(t,{}).get("name",t))}</a>'
        for t in p.get("topics", []))
    rel_events = []
    for eid in p.get("events", []):
        ev = ctx["event_by_id"].get(eid)
        if ev:
            rel_events.append(f'<li><a href="{root}pages/events.html#{eid}">{esc(ev["year"])} · {esc(ev["title"])}</a></li>')
    rel_events = ("<ul class='rel-events'>" + "".join(rel_events) + "</ul>") if rel_events else ""
    rel_people = "".join(
        f'<a class="tag tag-plain" href="{root}pages/people.html#{x}">{esc(ctx["person_by_id"].get(x,{}).get("zh",x))}</a>'
        for x in p.get("people", []))

    refs = p.get("refs", []) + ["ref-miller-index"] if "ref-miller-index" not in p.get("refs", []) else p.get("refs", [])
    src_html = source_links(refs, ctx["sources"], root=root)
    miller = p.get("miller")
    miller_html = ""
    if miller:
        miller_html = (f'<p class="src-note">延伸：Miller Center 总统传记页 '
                       f'<a href="https://millercenter.org/president/{miller}" rel="noopener" target="_blank">millercenter.org/president/{miller}</a>'
                       f'（查阅 {CUTOFF}）；官方任期名录见 '
                       f'<a href="https://www.whitehouse.gov/walk-of-fame/" rel="noopener" target="_blank">白宫总统名人堂</a>。</p>')

    contemporary_note = ""
    if "contemporary" in p.get("tags", []):
        contemporary_note = (f'<p class="note-line">※ 本页含 2000 年后的当代内容：所有事实标注查阅日期（{CUTOFF}）；'
                             '对仍在发展的议题，正文区分可核实事实与不同历史解释，并附多方来源。</p>')

    lifespan = ctx["fmt_dates"](p)
    body = f"""
<section class="p-hero" style="--c:{ERA_COLORS.get(p['tags'][0],'#31556e') if p.get('tags') else '#31556e'}">
  <div class="p-hero-inner">
    <div class="p-port">{portrait}
      <span class="p-no">第 {pno[0]}{"、"+str(pno[1]) if len(pno)>1 else ""} 任</span></div>
    <div class="p-id">
      <h1>{esc(p["zh"])}{'' if len(p.get('nos',[]))<2 else ' <span class="chip chip-warn">非连续任期 ×2</span>'}</h1>
      <p class="p-en">{esc(p["en"])}</p>
      <p class="p-meta">{esc(p["party"])} · {esc(lifespan)} · 生于{esc(p.get("birthplace",""))}</p>
      <div class="p-nav">{prev_html}{next_html}</div>
    </div>
  </div>
</section>
{short_note}{contemporary_note}
<section class="psec">
  <h2>任期与届次</h2>
  <div class="table-wrap"><table class="term-table">
    <thead><tr><th>编号</th><th>任期</th><th>当选</th><th>副总统</th><th>备注</th></tr></thead>
    <tbody>{terms_table}</tbody>
  </table></div>
  <p class="p-stats">当选届数：<b>{p.get("elections_won",0)}</b> · 担任编号：<b>{len(pno)}</b> 个{'（第'+ '、第'.join(map(str,pno)) +'任）' if len(pno)>1 else ''}</p>
</section>
{sec_html}
<section class="psec rel-sec">
  <h2>关联导航</h2>
  <p class="rel-line"><span class="rel-label">时期</span>{rel_eras}</p>
  <p class="rel-line"><span class="rel-label">专题</span>{rel_topics}</p>
  <p class="rel-line"><span class="rel-label">人物</span>{rel_people}</p>
  {rel_events}
</section>
<section class="psec sources-sec">
  <h2>来源与查阅日期</h2>
  {src_html}
  {miller_html}
</section>
"""
    return page(f"第{pno[0]}任 {p['zh']}", body, root=root,
                active_nav="pages/presidents/index.html",
                breadcrumbs=[("首页", "index.html"), ("总统图谱", "pages/presidents/index.html"), (p["zh"], None)],
                desc=f"{p['zh']}（{p['en']}）任期、内政、外交、争议与遗产——美国史鉴总统详情页。")
