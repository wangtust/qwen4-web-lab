#!/usr/bin/env python3
"""Build the static site from data/ + content/ + templates/.

Outputs (all under website/):
  index.html, pages/*.html, data/search.json

Reproducible: rerun after editing data or content. No network access needed.
"""
import json
import re
import shutil
import sys
from pathlib import Path
from urllib.parse import quote

import markdown as md
from markupsafe import Markup
from jinja2 import Environment, FileSystemLoader, select_autoescape

W = Path(__file__).resolve().parents[1]
DATA = W / "data"
CONTENT = W / "content"
TEMPLATES = W / "templates"
PAGES = W / "pages"

DIFF_LABEL = {1: "入门", 2: "进阶", 3: "深入"}

TOPIC_ORDER = ["phenomena", "learns", "delay", "observe", "boundaries"]


# ---------- math & token protection ----------
def protect_math(text):
    store = []

    def stash(m):
        store.append(m.group(0))
        return f"QQMATH{len(store) - 1}QQ"

    text = re.sub(r"\$\$.+?\$\$", stash, text, flags=re.S)
    text = re.sub(r"\\\[.+?\\\]", stash, text, flags=re.S)
    text = re.sub(r"\\\(.+?\\\)", stash, text, flags=re.S)
    # single-dollar inline math (no $ or newline inside; not followed by digit to avoid currency)
    text = re.sub(r"(?<!\$)\$(?!\s)(?:[^$\n]+?)(?<!\s)\$(?!\d)", stash, text)
    return text, store


def restore_math(html, store):
    from html import escape
    for i, m in enumerate(store):
        html = html.replace(f"QQMATH{i}QQ", escape(m, quote=False))
    return html


def md_to_html(text):
    text, store = protect_math(text)
    # md_in_html: process markdown inside <div class="site-math" markdown="1">
    # blocks (otherwise **bold** etc. inside raw-HTML blocks stays literal).
    html = md.markdown(text, extensions=["tables", "fenced_code", "sane_lists", "md_in_html"])
    # Wrap markdown-generated bare <table> in the horizontal-scroll container:
    # on narrow viewports wide tables otherwise widen the page and cause
    # horizontal overflow (round-3 browser regression: GrokFast 速览表, topic
    # pages). Template-level tables are already wrapped by their templates.
    html = re.sub(r"<table>(.*?)</table>",
                  r'<div class="table-scroll"><table>\1</table></div>',
                  html, flags=re.S)
    return restore_math(html, store)


# ---------- content loading ----------
def load_json(name, default=None):
    p = DATA / name
    if p.exists():
        return json.loads(p.read_text(encoding="utf-8"))
    return default if default is not None else {}


def load_content(name):
    p = CONTENT / name
    return p.read_text(encoding="utf-8") if p.exists() else ""


def split_front_matter(text):
    """Optional --- yaml-ish key: value --- header (flat, one line per key)."""
    meta = {}
    if text.startswith("---\n"):
        end = text.find("\n---\n", 3)
        if end != -1:
            head = text[4:end]
            body = text[end + 5:]
            for line in head.splitlines():
                if ":" in line:
                    k, v = line.split(":", 1)
                    meta[k.strip()] = v.strip()
            return meta, body
    return meta, text


def slug_id(text):
    return re.sub(r"[^a-z0-9\u4e00-\u9fff]+", "-", text.lower()).strip("-")


def build_toc(html):
    """Extract h2/h3, assign ids, return (html, toc_html)."""
    items = []
    counter = [0]

    def repl(m):
        level, inner = m.group(1), m.group(2)
        counter[0] += 1
        hid = f"sec-{counter[0]}"
        plain = re.sub(r"<[^>]+>", "", inner)
        items.append((level, hid, plain))
        return f'<h{level} id="{hid}">{inner}</h{level}>'

    html = re.sub(r"<h([23])>(.*?)</h\1>", repl, html, flags=re.S)
    toc = []
    for level, hid, plain in items:
        cls = "l3" if level == "3" else ""
        toc.append(f'<a class="{cls}" href="#{hid}">{plain}</a>')
    return html, "\n".join(toc)


def process_tokens(html, paper=None, rel=""):
    """[[p.N]] / [[p.N|label]] reference chips; [[term:slug|label]] glossary links."""
    if paper:
        pdf = paper.get("url_pdf") or ""

        def ref(m):
            page, label = m.group(1), m.group(2) or f"p.{m.group(1)}"
            href = f"{pdf}#page={page}" if pdf else ""
            link = f'<a href="{href}">{label}</a>' if href else label
            return f'<span class="ref">{link}</span>'

        html = re.sub(r"\[\[p\.(\d+)(?:\|([^\]]+))?\]\]", ref, html)
    html = re.sub(r"\[\[term:([a-z0-9\-]+)(?:\|([^\]]+))?\]\]",
                  lambda m: f'<a href="{rel}pages/glossary.html#term-{m.group(1)}" '
                            f'class="term-link">{m.group(2) or m.group(1)}</a>', html)
    return html


# ---------- paper assembly ----------
def authors_short(authors):
    if not authors:
        return ""
    if len(authors) == 1:
        return authors[0]
    return f"{authors[0]} 等 {len(authors)} 人"


def pdf_url(p):
    if p.get("arxiv_id"):
        v = p.get("version_latest") or 1
        return f"https://arxiv.org/pdf/{p['arxiv_id']}v{v}"
    u = p.get("url", "")
    if "aclanthology.org" in u:
        return u.rstrip("/") + ".pdf"
    if "openreview.net/forum" in u:
        fid = u.split("id=")[-1]
        return f"https://openreview.net/pdf?id={fid}"
    if "proceedings.mlr.press" in u:
        stem = u.rstrip("/").split("/")[-1]
        return f"https://raw.githubusercontent.com/mlresearch/v306/main/assets/{stem}/{stem}.pdf"
    return u


def main():
    papers_data = load_json("papers.json")
    titles = load_json("titles.json").get("entries", {})
    glossary = load_json("glossary.json", [])
    experiments = load_json("experiments.json", [])
    locate = load_json("locate.json", {})
    related = load_json("related.json", {})
    extras = load_json("extras.json", {})

    topic_titles = {t: v["title"] for t, v in papers_data["topics"].items()}
    papers = []
    for p in papers_data["papers"]:
        q = dict(p)
        t = titles.get(p["id"], {})
        q["title_zh"] = t.get("title_zh", "")
        q["short_title"] = t.get("short_title", p["title"][:40])
        q["motivation"] = t.get("motivation", "")
        q["authors_short"] = authors_short(p.get("authors", []))
        q["authors_full"] = ", ".join(p.get("authors", []))
        q["difficulty_label"] = DIFF_LABEL.get(p.get("difficulty"), "进阶")
        q["topics_main"] = [t for t in p["topics"] if t != "readings"]
        q["topic_names"] = [topic_titles.get(t, t) for t in q["topics_main"]]
        q["url_pdf"] = pdf_url(p)
        # Local PDFs live at the website root's parent in the original repo layout
        # (<repo>/<file>.pdf). Standalone copies ship without them: omit the link
        # instead of emitting a broken one.
        _local_pdf = W.parent / p["file"]
        q["local_pdf"] = "../../" + quote(p["file"]) if _local_pdf.exists() else None
        q["locate_rows"] = locate.get(p["id"], [])
        # Single source of truth for reading status since round 3: papers.json
        # (generated by build_index.py READ_STATUS). data/deep-list.json was
        # removed as a redundant second source; the optional override below is
        # kept only for backward compatibility if the file is ever re-added.
        _dl = DATA / "deep-list.json"
        deep_ids = set(json.loads(_dl.read_text(encoding="utf-8"))) if _dl.exists() else set()
        has_body = (CONTENT / f"paper-{p['id']}.md").exists()
        if p["id"] in deep_ids or p["reading_status"] == "deep":
            q["reading_status"] = "deep"
        elif p["reading_status"] == "targeted":
            # keep 定点核对 status; only deep-list/deep override or the
            # draft/pending fallback below may change it
            q["reading_status"] = "targeted"
        elif has_body:
            q["reading_status"] = "draft"
        else:
            q["reading_status"] = "pending"
        q["related"] = related.get(p["id"], [])
        q["figures"] = extras.get(p["id"], {}).get("figures", [])
        papers.append(q)

    by_id = {p["id"]: p for p in papers}
    # order for prev/next: arXiv id order, then non-arXiv by year
    def sort_key(p):
        if p.get("arxiv_id"):
            return (0, p["arxiv_id"], "")
        return (1, str(p.get("year", 0)), p["id"])
    ordered = sorted(papers, key=sort_key)
    for i, p in enumerate(ordered):
        p["prev"] = ordered[i - 1] if i > 0 else None
        p["next"] = ordered[i + 1] if i < len(ordered) - 1 else None

    # topic counts & paper lists
    topics = []
    for slug in TOPIC_ORDER:
        tinfo = papers_data["topics"][slug]
        tp = [p for p in ordered if slug in p["topics"]]
        topics.append({**tinfo, "slug": slug, "count": len(tp), "papers": tp,
                       "deep_reading": any("readings" in p["topics"] for p in tp)})

    routes = papers_data["routes"]
    route_list = []
    for slug, r in routes.items():
        rp = [by_id[x] for x in r["papers"] if x in by_id]
        route_list.append({**r, "slug": slug, "route_papers": rp})

    # facets
    facets = {
        "task": sorted({p["task"] for p in papers if p["task"]}),
        "model": sorted({p["model"] for p in papers if p["model"]}),
        "year": sorted({str(p["year"]) for p in papers}),
        "diff": [DIFF_LABEL[d] for d in (1, 2, 3)],
    }
    diff_values = {"入门": 1, "进阶": 2, "深入": 3}

    env = Environment(loader=FileSystemLoader(str(TEMPLATES)),
                     autoescape=select_autoescape(["html"], default_for_string=False))

    PAGES.mkdir(exist_ok=True)

    def render(template, path, rel, ctx):
        t = env.get_template(template)
        html = t.render(rel=rel, **ctx)
        path.write_text(html, encoding="utf-8")
        return path

    # ---- repro curves manifest (for curves.js) ----
    curves_dir = DATA / "curves"
    if curves_dir.exists():
        manifest = []
        for f in sorted(curves_dir.glob("repro-*.json")):
            if "smoke" in f.name:
                continue
            try:
                d = json.loads(f.read_text(encoding="utf-8"))
            except Exception:
                continue
            h = d.get("hyper", {})
            label = (f"P={h.get('P','?')} 模加 · {int(h.get('data_frac',0)*100)}% 数据 · "
                     f"wd={h.get('wd','?')} · lr={h.get('lr','?')} · {h.get('steps','?')} 步")
            manifest.append({"file": f.name, "label": label, "tag": "repro"})
        (curves_dir / "manifest.json").write_text(
            json.dumps(manifest, ensure_ascii=False, indent=1), encoding="utf-8")
        print("curves manifest:", len(manifest), "files")

    # ---- search index ----
    search = []
    for p in papers:
        search.append({
            "kind": "论文", "id": p["id"], "title": p["short_title"],
            "subtitle": p["title"], "url": f"pages/paper-{p['id']}.html",
            "text": " ".join(filter(None, [p["title"], p.get("title_zh", ""),
                                           p["authors_full"], p.get("editor_note", ""),
                                           p.get("task", ""), p.get("model", "")])).lower(),
        })
    for t in topics:
        search.append({"kind": "专题", "id": t["slug"], "title": t["title"],
                       "subtitle": t["blurb"], "url": f"pages/topic-{t['slug']}.html",
                       "text": (t["title"] + t["blurb"]).lower()})
    for r in route_list:
        search.append({"kind": "路线", "id": r["slug"], "title": r["title"],
                       "subtitle": r["sub"], "url": f"pages/route-{r['slug']}.html",
                       "text": (r["title"] + r["sub"]).lower()})
    for g in glossary:
        search.append({"kind": "术语", "id": g["slug"], "title": f'{g["term"]} ({g["en"]})',
                       "subtitle": g["def"][:80], "url": f"pages/glossary.html#term-{g['slug']}",
                       "text": (g["term"] + g["en"] + g["def"]).lower()})
    (DATA / "search.json").write_text(json.dumps(search, ensure_ascii=False), encoding="utf-8")

    # ---- home ----
    repro_runs = len(list((DATA / "curves").glob("repro-*.json"))) if (DATA / "curves").exists() else 0
    stats = {
        "deep": sum(1 for p in papers if p["reading_status"] == "deep"),
        "targeted": sum(1 for p in papers if p["reading_status"] == "targeted"),
        "repro_runs": repro_runs,
    }
    render("home.html", W / "index.html", "", {
        "page_kind": "home", "routes": route_list, "topics": topics,
        "facets": facets, "stats": stats, "papers": ordered,
    })

    # ---- figure fragments (shared by figures page and route pages) ----
    frag_curves = env.get_template("_frag_fig_curves.html").render(rel="../")
    frag_modular = env.get_template("_frag_fig_modular.html").render(rel="../")

    def embed_figs(html):
        html = html.replace('<div id="route-fig1-slot"></div>', frag_curves)
        html = html.replace('<div id="route-fig2-slot"></div>', frag_modular)
        return html

    # ---- routes ----
    for r in route_list:
        raw = load_content(f"route-{r['slug']}.md")
        meta, body = split_front_matter(raw)
        html, toc = build_toc(md_to_html(body)) if body.strip() else ("", "")
        html = embed_figs(html)
        render("route.html", PAGES / f"route-{r['slug']}.html", "../", {
            "page_kind": f"route-{r['slug']}", "route": {**r, **meta},
            "route_papers": r["route_papers"], "content_html": Markup(html), "toc_html": Markup(toc),
        })

    # ---- topics ----
    for t in topics:
        raw = load_content(f"topic-{t['slug']}.md")
        meta, body = split_front_matter(raw)
        html, toc = build_toc(md_to_html(body)) if body.strip() else ("", "")
        render("topic.html", PAGES / f"topic-{t['slug']}.html", "../", {
            "page_kind": "topic", "topic": t, "topic_titles": topic_titles,
            "content_html": Markup(html), "toc_html": Markup(toc),
        })
    render("topics.html", PAGES / "topics.html", "../", {
        "page_kind": "topics", "topics": topics, "papers": ordered,
    })

    # ---- papers ----
    for p in ordered:
        raw = load_content(f"paper-{p['id']}.md")
        meta, body = split_front_matter(raw)
        html, toc = build_toc(md_to_html(body)) if body.strip() else ("", "")
        html = process_tokens(html, paper=p, rel="../")
        ctx = {
            "page_kind": "paper", "paper": p, "topic_titles": topic_titles,
            "content_html": Markup(html), "toc_html": Markup(toc),
            # NB: must be p["locate_rows"] (loop var), NOT q — q is a leftover
            # from the assembly loop above and silently gave every paper page
            # the last paper's locate table (found by round-3 browser regression).
            "locate_rows": p["locate_rows"],
            "prev": {"id": p["prev"]["id"], "short_title": p["prev"]["short_title"]} if p["prev"] else None,
            "next": {"id": p["next"]["id"], "short_title": p["next"]["short_title"]} if p["next"] else None,
        }
        render("paper.html", PAGES / f"paper-{p['id']}.html", "../", ctx)

    # ---- index / timeline / glossary / figures / about ----
    render("papers.html", PAGES / "papers.html", "../", {
        "page_kind": "papers", "papers": ordered, "topics": topics,
        "facets": facets, "topic_titles": topic_titles,
    })
    render("timeline.html", PAGES / "timeline.html", "../", {
        "page_kind": "timeline", "papers": ordered, "topics": topics, "facets": facets,
    })
    render("glossary.html", PAGES / "glossary.html", "../", {
        "page_kind": "glossary", "glossary": glossary, "paper_by_id": by_id,
    })
    render("figures.html", PAGES / "figures.html", "../", {
        "page_kind": "figures", "experiments": experiments, "paper_by_id": by_id,
    })
    render("about.html", PAGES / "about.html", "../", {"page_kind": "about"})

    n = 1 + len(route_list) + len(topics) + 1 + len(ordered) + 4
    print(f"built {n} pages: index + {len(route_list)} routes + {len(topics)} topics "
          f"+ topics overview + {len(ordered)} papers + index/timeline/glossary/figures/about")
    print("search index:", len(search), "entries")


if __name__ == "__main__":
    main()
