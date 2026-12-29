#!/usr/bin/env python3
"""Page templates B: era, topic, events, people, sources, about pages."""
from tpl_common import (page, esc, source_links, SITE_NAME, CUTOFF,
                        ERA_COLORS, TYPE_LABELS)


def _event_item(ev, ctx, root):
    era_by_id = ctx["era_by_id"]
    pres_by_no = ctx["pres_by_no"]
    color = ERA_COLORS.get(ev["eras"][0] if ev["eras"] else "", "#555")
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
    era_names = "、".join(era_by_id.get(x, {}).get("name", x) for x in ev["eras"])
    kws = " ".join([ev["title"], ev["desc"], str(ev["sort"]), era_names,
                    TYPE_LABELS.get(ev.get("type", ""), "")])
    return f"""
<article class="evt" id="{ev['id']}" data-era="{' '.join(ev['eras'])}" data-type="{esc(ev.get('type',''))}"
         data-year="{ev['sort']}" data-search="{esc(kws.lower())}">
  <div class="evt-rail" style="--c:{color}" aria-hidden="true"><span class="evt-dot"></span></div>
  <div class="evt-body">
    <h4 class="evt-title">{esc(ev["year"])} · {esc(ev["title"])}
      <span class="chip chip-type">{TYPE_LABELS.get(ev.get("type",""),"·")}</span></h4>
    <p class="evt-desc">{esc(ev["desc"])}{pres_link}</p>
    <p class="evt-era">时期：{esc(era_names)}</p>
    {'<p class="evt-src">来源：' + '；'.join(srcs) + '</p>' if srcs else ''}
  </div>
</article>"""


def render_era(era, ctx):
    root = "../../"
    era_by_id = ctx["era_by_id"]
    eras = ctx["eras"]
    idx = next((i for i, e in enumerate(eras) if e["id"] == era["id"]), None)
    prev_era = eras[idx - 1] if idx and idx > 0 else None
    next_era = eras[idx + 1] if idx is not None and idx + 1 < len(eras) else None

    evts = [e for e in ctx["events"] if era["id"] in e["eras"]]
    evts.sort(key=lambda e: e["sort"])
    timeline = "".join(_event_item(e, ctx, root) for e in evts)

    rel_topics = [t for t in ctx["topics"] if era["id"] in t["eras"]]
    topic_html = "".join(
        f'<a class="topic-card" href="{root}pages/topics/{t["id"]}.html">'
        f'<h3>{esc(t["name"])}</h3><p>{esc(t["summary"])}</p></a>' for t in rel_topics)

    rel_pres = sorted((p for p in ctx["presidents"] if era["id"] in p.get("tags", [])),
                      key=lambda p: p["nos"][0])
    pres_html = "".join(
        f'<a class="tag" href="{root}pages/presidents/{p["id"]}.html" '
        f'style="--c:{ERA_COLORS.get(era["id"],"#555")}">第{"、".join(map(str,p["nos"]))}任 {esc(p["zh"])}</a>'
        for p in rel_pres)

    rel_people = [pp for pp in ctx["people"] if era["id"] in pp.get("eras", [])]
    people_html = "".join(
        f'<a class="tag tag-plain" href="{root}pages/people.html#{pp["id"]}">{esc(pp["zh"])}</a>'
        for pp in rel_people)

    nav_html = ""
    if prev_era:
        nav_html += f'<a class="btn btn-ghost" href="{root}pages/eras/{prev_era["id"]}.html">← {esc(prev_era["name"])}</a>'
    if next_era:
        nav_html += f'<a class="btn btn-ghost" href="{root}pages/eras/{next_era["id"]}.html">{esc(next_era["name"])} →</a>'

    overview = "".join(f"<p>{esc(x)}</p>" for x in era["overview"])
    src_html = source_links(era["sources"], ctx["sources"], root=root)
    debates = era.get("debates") or []
    debates_html = ""
    if debates:
        debates_html = ('<section class="psec debates"><h2>史学争议 <small>不同解释并列</small></h2><ul>'
                        + "".join(f"<li>{esc(x)}</li>" for x in debates) + "</ul></section>")

    facts = era.get("facts") or []
    facts_html = ""
    if facts:
        rows = "".join(f"<tr><th scope=\"row\">{esc(f['label'])}</th><td>{esc(f['value'])}</td></tr>"
                       for f in facts)
        facts_html = ('<section class="psec"><h2>本时期数据一览 <small>关键数字速查</small></h2>'
                      '<div class="table-wrap"><table class="about-table facts-table">'
                      f"<tbody>{rows}</tbody></table></div></section>")

    body = f"""
<section class="era-hero" style="--c:{ERA_COLORS[era['id']]}">
  <p class="era-hero-kicker">历史分期 · {esc(era["en"])}</p>
  <h1>{esc(era["name"])}</h1>
  <p class="era-hero-years">{esc(era["years"])}</p>
  <p class="era-hero-summary">{esc(era["summary"])}</p>
  <div class="era-nav">{nav_html}</div>
</section>
<section class="psec periodization">
  <h2>分期依据与重叠说明</h2>
  <p>{esc(era["periodization"])}</p>
</section>
<section class="psec"><h2>时期综述</h2>{overview}</section>
{facts_html}
{debates_html}
<section class="psec">
  <h2>大事时间轴 <small>{len(evts)} 条</small></h2>
  <div class="timeline">{timeline}</div>
</section>
<section class="psec"><h2>关联专题</h2><div class="topic-grid">{topic_html or '<p>暂无</p>'}</div></section>
<section class="psec rel-sec">
  <h2>关联导航</h2>
  <p class="rel-line"><span class="rel-label">总统</span>{pres_html or '<span class="tag tag-plain">本时期无总统（总统制始于1789年）</span>'}</p>
  <p class="rel-line"><span class="rel-label">人物</span>{people_html or '<span>—</span>'}</p>
</section>
<section class="psec sources-sec"><h2>来源与查阅日期</h2>{src_html}</section>
"""
    return page(era["name"], body, root=root, active_nav="index.html",
                breadcrumbs=[("首页", "index.html"), ("历史分期", "index.html#eras"), (era["name"], None)],
                desc=f"{era['name']}（{era['years']}）：综述、分期依据、大事时间轴与关联专题。")


def render_topic(topic, ctx):
    root = "../../"
    topic_by_id = ctx["topic_by_id"]
    era_by_id = ctx["era_by_id"]
    overview = "".join(f"<p>{esc(x)}</p>" for x in topic["overview"])
    thread = "".join(
        f'<li><span class="thread-year">{esc(m["year"])}</span><span>{esc(m["text"])}</span></li>'
        for m in topic["thread"])
    eras_html = "".join(
        f'<a class="tag" href="{root}pages/eras/{e}.html" style="--c:{ERA_COLORS.get(e,"#555")}">{esc(era_by_id.get(e,{}).get("name",e))}</a>'
        for e in topic["eras"])
    pres_html = "".join(
        f'<a class="tag tag-plain" href="{root}pages/presidents/{p}.html">{esc(ctx["pres_by_id"].get(p,{}).get("zh",p))}</a>'
        for p in topic["presidents"])
    people = [pp for pp in ctx["people"] if topic["id"] in pp.get("topics", [])]
    people_html = "".join(
        f'<a class="tag tag-plain" href="{root}pages/people.html#{pp["id"]}">{esc(pp["zh"])}</a>' for pp in people)
    evts = sorted((e for e in ctx["events"] if topic["id"] in e.get("topics", [])),
                  key=lambda e: e["sort"])
    timeline = "".join(_event_item(e, ctx, root) for e in evts)
    src_html = source_links(topic["sources"], ctx["sources"], root=root)

    charts_html = ""
    charts = topic.get("charts") or []
    if charts:
        blocks = []
        for ch in charts:
            vals = [b["value"] for b in ch["bars"]]
            vmax = max(vals) if vals else 1
            bars = "".join(
                f'<div class="chart-row"><span class="chart-label">{esc(b["label"])}</span>'
                f'<span class="chart-track"><span class="chart-fill" '
                f'style="--w:{max(b["value"] / vmax * 100, 1.5):.1f}%"></span></span>'
                f'<span class="chart-value">{esc(b.get("display", b["value"]))}</span></div>'
                for b in ch["bars"])
            ch_srcs = "".join(
                f'<a href="{esc(ctx["sources"][sid]["url"])}" rel="noopener" target="_blank">'
                f'{esc(ctx["sources"][sid]["title"])}</a>'
                for sid in ch.get("srcs", []) if sid in ctx["sources"])
            blocks.append(
                f'<figure class="chart-card"><figcaption><strong>{esc(ch["title"])}</strong>'
                f'<small>{esc(ch.get("note", ""))}</small></figcaption>'
                f'<div class="chart" role="img" aria-label="{esc(ch["title"])}">{bars}</div>'
                + (f'<p class="chart-src">数据来源：{ch_srcs}</p>' if ch_srcs else "")
                + "</figure>")
        charts_html = ('<section class="psec"><h2>数据图表 <small>关键统计速览</small></h2>'
                       f'<div class="chart-grid">{"".join(blocks)}</div></section>')

    body = f"""
<section class="topic-hero">
  <p class="era-hero-kicker">专题 · {esc(topic["en"])}</p>
  <h1>{esc(topic["name"])}</h1>
  <p class="era-hero-summary">{esc(topic["summary"])}</p>
</section>
<section class="psec"><h2>专题综述</h2>{overview}</section>
{charts_html}
<section class="psec">
  <h2>里程碑线索 <small>{len(topic["thread"])} 个节点</small></h2>
  <ol class="thread">{thread}</ol>
</section>
{('<section class="psec"><h2>相关事件 <small>' + str(len(evts)) + ' 条</small></h2><div class="timeline">' + timeline + '</div></section>') if evts else ''}
<section class="psec rel-sec">
  <h2>关联导航</h2>
  <p class="rel-line"><span class="rel-label">时期</span>{eras_html}</p>
  <p class="rel-line"><span class="rel-label">总统</span>{pres_html}</p>
  <p class="rel-line"><span class="rel-label">人物</span>{people_html or '<span>—</span>'}</p>
</section>
<section class="psec sources-sec"><h2>来源与查阅日期</h2>{src_html}</section>
"""
    return page(topic["name"], body, root=root, active_nav="pages/topics/index.html",
                breadcrumbs=[("首页", "index.html"), ("专题", "pages/topics/index.html"), (topic["name"], None)],
                desc=f"{topic['name']}：{topic['summary']}")


def render_topics_index(ctx):
    root = "../../"
    cards = "".join(
        f'<a class="topic-card" href="{root}pages/topics/{t["id"]}.html">'
        f'<h3>{esc(t["name"])}<small>{esc(t["en"])}</small></h3>'
        f'<p>{esc(t["summary"])}</p>'
        f'<span class="topic-meta">里程碑 {len(t["thread"])} · 关联时期 {len(t["eras"])}</span></a>'
        for t in ctx["topics"])
    body = f"""
<section class="page-head"><h1>专题</h1>
<p class="page-lede">九条贯穿时期的主题线索：制度、扩张、迁徙、奴隶制与内战、种族与权利、移民、经济、社会运动、外交。每个专题提供综述、里程碑时间线与关联导航。</p></section>
<div class="topic-grid">{cards}</div>
"""
    return page("专题总览", body, root=root, active_nav="pages/topics/index.html",
                breadcrumbs=[("首页", "index.html"), ("专题", None)],
                desc="美国史九大专题：联邦制度、领土扩张、印第安政策、奴隶制与内战、种族与公民权利、移民、经济与调控、社会运动、美国与世界。")


def render_events_page(ctx):
    root = "../"
    evts = sorted(ctx["events"], key=lambda e: (e["sort"], e["title"]))
    timeline = "".join(_event_item(e, ctx, root) for e in evts)
    body = f"""
<section class="page-head"><h1>大事年表</h1>
<p class="page-lede">{len(evts)} 条事件，自史前至 {CUTOFF}。按时期、类型筛选或输入关键词；每条事件标注来源，总统任内事件附总统链接。</p></section>
<div class="filter-bar" data-filter="ev">
  <input type="search" class="filter-q" placeholder="关键词（如：1861、葛底斯堡、民权、Watergate）" aria-label="筛选关键词">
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
</div>
<div class="timeline" id="ev-list" data-filter-for="ev">{timeline}</div>
<p class="timeline-empty" hidden>没有匹配的事件。</p>
"""
    return page("大事年表", body, root=root, active_nav="pages/events.html",
                breadcrumbs=[("首页", "index.html"), ("大事年表", None)],
                desc="美国史大事年表：可按时期与类型筛选的全部事件。")


def render_people(ctx):
    root = "../"
    cards = []
    for pp in ctx["people"]:
        era_names = "、".join(ctx["era_by_id"].get(x, {}).get("name", x) for x in pp.get("eras", []))
        topic_names = "、".join(ctx["topic_by_id"].get(x, {}).get("name", x) for x in pp.get("topics", []))
        pres = pp.get("pres")
        pres_html = ""
        if pres and pres in ctx["pres_by_no"]:
            p = ctx["pres_by_no"][pres]
            pres_html = f' <a href="{root}pages/presidents/{p["id"]}.html">相关：第{pres}任 {esc(p["zh"])}</a>'
        srcs = ""
        for sid in pp.get("src", []):
            s = ctx["sources"].get(sid)
            if s:
                srcs += f' <a href="{esc(s["url"])}" rel="noopener" target="_blank">来源</a>'
        cards.append(f"""
<article class="person-card" id="{pp['id']}">
  <h3>{esc(pp["zh"])} <small>{esc(pp["en"])}</small></h3>
  <p class="person-dates">{esc(pp["dates"])} · {esc(pp["role"])}</p>
  <p class="person-blurb">{esc(pp["blurb"])}{pres_html}</p>
  <p class="person-tags"><span class="tag tag-plain">{esc(era_names)}</span> <span class="tag tag-plain">{esc(topic_names)}</span>{srcs}</p>
</article>""")
    body = f"""
<section class="page-head"><h1>关键人物</h1>
<p class="page-lede">总统之外的 {len(ctx["people"])} 位塑造美国历史的人物：建国者、废奴者、活动家、实业家与法官。每人附时代与主题标签及来源。</p></section>
<div class="person-grid">{"".join(cards)}</div>
"""
    return page("关键人物", body, root=root, active_nav="pages/people.html",
                breadcrumbs=[("首页", "index.html"), ("人物", None)],
                desc=f"美国史关键人物索引：{len(ctx['people'])} 位非总统人物，附时代与主题标签及来源。")


def render_sources(ctx):
    root = "../"
    sources = ctx["sources"]
    groups = [("reference", "权威名录与总览"), ("primary", "原始史料与档案库"),
              ("secondary", "机构与学术解释"), ("news", "新闻报道"), ("court", "司法文书")]
    secs = []
    for key, label in groups:
        items = []
        for sid, s in sources.items():
            if s.get("type") != key:
                continue
            items.append(
                f'<li><a href="{esc(s["url"])}" rel="noopener" target="_blank">{esc(s["title"])}</a>'
                f'<p class="src-meta">{esc(s.get("publisher",""))} · 查阅 {esc(s.get("accessed", CUTOFF))}</p>'
                f'<p class="src-note2">{esc(s.get("note",""))}</p></li>')
        if items:
            secs.append(f'<section class="psec"><h2>{label} <small>{len(items)}</small></h2><ul class="source-grid">{"".join(items)}</ul></section>')
    a = ctx["asset_summary"]
    body = f"""
<section class="page-head"><h1>史料与来源</h1>
<p class="page-lede">本站共登记 {len(sources)} 个来源。正文为原创中文撰写；关键事实逐条标注出处；原始史料与二手解释分别标示类型。图像素材仅使用公有领域/CC0 文件。</p></section>
{"".join(secs)}
<section class="psec"><h2>图像素材政策</h2>
<p>已下载并优化 <b>{a['saved']}</b> 张素材（ portraits {a['portraits']} 张、专题/时期图像 {a['topics']} 张），全部经 MediaWiki API 核验许可为 Public domain 或 CC0；
{a['skipped']} 张因许可不明确被拒绝下载，改为正文引用出处链接。每张素材的来源页、作者、许可与访问日期记录于
<a href="{root}docs/asset-manifest.json">docs/asset-manifest.json</a>。历史地图如为现代示意图，均在图注中标明对应年份与局限。</p></section>
"""
    return page("史料与来源", body, root=root, active_nav="pages/sources.html",
                breadcrumbs=[("首页", "index.html"), ("史料与来源", None)],
                desc="来源总表：白宫、国家档案馆、国会图书馆、国务院历史事务办公室、Miller Center、总统图书馆等。")


def render_about(ctx):
    root = "../"
    eras = ctx["eras"]
    rows = "".join(
        f'<tr><td><a href="{root}pages/eras/{e["id"]}.html" style="color:{ERA_COLORS[e["id"]]}">{esc(e["name"])}</a></td>'
        f'<td>{esc(e["years"])}</td><td>{esc(e["periodization"])}</td></tr>' for e in eras)
    stats = ctx["stats"]
    body = f"""
<section class="page-head"><h1>方法说明</h1></section>
<section class="psec"><h2>内容范围与资料截止日</h2>
<p>本站覆盖自北美原住民社会经殖民时代、独立建国、内战与重建、工业化与进步时代、两次世界大战与大萧条、冷战与民权运动，直至当代（资料截止 <b>{CUTOFF}</b>）的美国历史。
内容兼顾政治、经济、社会、外交、人口迁徙与公民权利六个维度；对存在史学争议的问题并列不同视角。</p></section>
<section class="psec"><h2>分期依据与重叠</h2>
<p>分期是分析工具而非自然切割。下表列出每个时期的断限依据与与本站其他时期的重叠关系：</p>
<div class="table-wrap"><table class="about-table"><thead><tr><th>时期</th><th>年代</th><th>分期依据与重叠</th></tr></thead><tbody>{rows}</tbody></table></div></section>
<section class="psec"><h2>总统编号口径</h2>
<p>全站总统覆盖以白宫官方“总统名人堂”名录（45 位总统、47 块牌匾）与 Miller Center 数据集交叉核对，逐条覆盖第 1 任至第 47 任：
独立人物 <b>45</b> 位；总统编号 <b>47</b> 个——克利夫兰（第22、24任）与特朗普（第45、47任）为非连续任期，各占两个编号；
累计在任约 <b>{stats['years_in_office']}</b> 年；任内病故或遇刺 <b>{stats['died_in_office']}</b> 位（另有尼克松任内辞职，为唯一辞职总统）。
“届”按当选任期计：如罗斯福当选四届；继任者（泰勒、菲尔莫尔、A·约翰逊、阿瑟、福特）未经理民选就任，当选届数记 0 并在页面注明。
事件与人物条目的“关联总统”指事件主时点的在任总统（如 Amistad 案（1839）关联第 8 任范布伦、得克萨斯并入（1845 年 12 月）关联第 11 任波尔克）；殖民时期等无总统的事件留空。</p></section>
<section class="psec"><h2>数据模型与目录结构</h2>
<pre class="code-block">us-history/
├── index.html            # 首页（生成的静态产物）
├── pages/
│   ├── presidents/       # {len(ctx["presidents"])} 位总统详情页（47 块牌匾索引）
│   ├── eras/             # {len(eras)} 个时期页（含“史学争议”栏与“本时期数据一览”）
│   ├── topics/           # {len(ctx["topics"])} 个专题页 + 专题总览（含数据图表）
│   ├── documents/        # 原始史料选读（{len(ctx["documents"])} 篇 + 索引）
│   ├── events.html       # 大事年表（{len(ctx["events"])} 条）
│   ├── cases.html        # 宪法里程碑判例（{len(ctx["cases"])} 案）
│   ├── elections.html    # 总统选举谱系（{len(ctx["elections"])} 次）
│   ├── people.html       # 关键人物（{len(ctx["people"])} 位）
│   ├── glossary.html     # 术语表（{len(ctx["glossary"])} 条）
│   ├── sources.html      # 来源总表
│   └── about.html        # 本页
├── data/                 # 数据层（JSON，可维护、可重复生成）
│   ├── presidents-*.json # 总统（{len(ctx["presidents"])} 条目，覆盖 47 编号）
│   ├── eras.json / topics.json / events-*.json / people.json / sources.json
│   ├── documents.json / cases.json / elections.json / glossary.json
│   └── search-index.json # 站内搜索索引（构建生成）
├── assets/css · assets/js · assets/images
├── scripts/              # 构建、校验、素材抓取脚本（仅标准库）
├── templates → 内嵌于 scripts/tpl_*.py
└── docs/                 # 素材清单、验证报告、抓取日志</pre>
<p>构建命令：<code>python3 scripts/build.py</code>（无第三方依赖）；本地预览：<code>python3 -m http.server 8000</code>。</p></section>
<section class="psec"><h2>验证与更新流程</h2>
<p>每次构建后运行 <code>python3 scripts/check_data.py</code>（数据完整性与残留扫描）与 <code>python3 scripts/check_site.py</code>
（内部链接、素材存在性、空白页、总统编号覆盖 1–47 核对），并用 Playwright 对桌面与移动视口抽查导航、搜索、筛选与控制台。
更新流程：修改 data/ 下 JSON → 重跑 build.py → 重跑两个校验脚本 → 抽查页面。新增来源须登记 data/sources.json（含访问日期）。</p></section>
<section class="psec"><h2>写作与版权纪律</h2>
<p>正文为面向中文读者的原创撰写；不复制大段原文、不杜撰史料、发言、日期或下载结果。原始史料与二手解释分别标示；
引用官方名录与机构综述时注明查阅日期；当代内容（2000 年后）区分可核实事实与进行中的解释。图像仅使用许可明确的公有领域/CC0 文件，
许可不明确的素材一律以出处链接替代下载。</p></section>
"""
    return page("方法说明", body, root=root, active_nav="pages/about.html",
                breadcrumbs=[("首页", "index.html"), ("方法说明", None)],
                desc="内容范围、分期依据、编号口径、数据模型、验证与更新流程。")
