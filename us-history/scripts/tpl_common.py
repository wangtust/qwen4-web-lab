#!/usr/bin/env python3
"""Shared layout helpers for the static site build."""
import html

SITE_NAME = "美国史鉴"
SITE_SUB = "面向中文读者的美国历史互动图谱"
CUTOFF = "2026-12-24"

# Era color system (muted archival palette, one hue per era)
ERA_COLORS = {
    "indigenous":    "#6b7f5e",
    "colonial":      "#7a6248",
    "revolution":    "#8c2f2f",
    "early-republic":"#31556e",
    "antebellum":    "#5e4a6e",
    "civil-war":     "#4a4f5a",
    "reconstruction":"#6e5a2f",
    "gilded-progress":"#2f6e5e",
    "wars-depression":"#6e3b2f",
    "cold-war":      "#2f4a6e",
    "contemporary":  "#5a2f4a",
}

TYPE_LABELS = {
    "political": "政治", "military": "军事", "diplomacy": "外交",
    "econ": "经济", "social": "社会", "rights": "权利", "culture": "文化",
}

NAV = [
    ("index.html", "首页"),
    ("pages/events.html", "大事年表"),
    ("pages/presidents/index.html", "总统图谱"),
    ("pages/topics/index.html", "专题"),
    ("pages/people.html", "人物"),
    ("pages/sources.html", "史料与来源"),
    ("pages/about.html", "方法说明"),
]


def esc(s):
    return html.escape(str(s), quote=True)


def page(title, body, *, root="", desc="", active_nav="index.html",
         breadcrumbs=None, extra_head=""):
    """Wrap body in the global layout. root = relative prefix to site root."""
    crumbs = ""
    if breadcrumbs:
        items = []
        for label, href in breadcrumbs:
            if href:
                items.append(f'<li><a href="{root}{href}">{esc(label)}</a></li>')
            else:
                items.append(f'<li aria-current="page">{esc(label)}</li>')
        crumbs = ('<nav class="crumbs" aria-label="面包屑"><ol>'
                  + "".join(items) + "</ol></nav>")
    nav_items = []
    for href, label in NAV:
        cls = ' class="active"' if href == active_nav else ""
        nav_items.append(f'<li><a href="{root}{href}"{cls}>{esc(label)}</a></li>')
    return f"""<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{esc(title)} · {SITE_NAME}</title>
<meta name="description" content="{esc(desc or title)}">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Noto+Serif+SC:wght@500;700;900&family=Noto+Sans+SC:wght@400;500;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="{root}assets/css/style.css">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' fill='%2316243e'/%3E%3Cpath d='M16 4l3.5 8.5L28 16l-8.5 3.5L16 28l-3.5-8.5L4 16l8.5-3.5z' fill='%23b08d47'/%3E%3C/svg%3E">
{extra_head}
</head>
<body>
<a class="skip-link" href="#main">跳到主要内容</a>
<header class="site-header">
  <div class="header-inner">
    <a class="brand" href="{root}index.html">
      <span class="brand-mark" aria-hidden="true">✦</span>
      <span class="brand-text"><strong>{SITE_NAME}</strong><small>{SITE_SUB}</small></span>
    </a>
    <button class="nav-toggle" aria-expanded="false" aria-controls="main-nav"
            aria-label="打开导航菜单">☰<span class="nav-toggle-x" aria-hidden="true">×</span></button>
    <nav id="main-nav" class="main-nav" aria-label="主导航">
      <ul>{''.join(nav_items)}</ul>
    </nav>
    <button class="search-open" aria-label="打开搜索">搜索<span aria-hidden="true"> ⌕</span></button>
  </div>
</header>
{crumbs}
<main id="main">
{body}
</main>
<footer class="site-footer">
  <div class="footer-inner">
    <p><strong>{SITE_NAME}</strong> · 资料截止 {CUTOFF} · 正文为原创中文撰写，关键事实逐页标注来源；原始史料与二手解释分别标示。</p>
    <p>来源以美国政府机构（白宫、美国国家档案馆、国会图书馆、国务院历史事务办公室、Miller Center、总统图书馆、国家公园管理局、史密森尼学会）为主；图像仅使用公有领域/CC0 素材，详见<a href="{root}docs/asset-manifest.json">素材清单</a>与<a href="{root}pages/sources.html">史料页</a>。</p>
    <p class="footer-fine">当代内容（2000 年后）标注查阅日期并区分可核实事实与不同历史解释；本站为教育性静态网站，不提交、不推送任何第三方服务。</p>
  </div>
</footer>
<div class="search-overlay" hidden aria-hidden="true">
  <div class="search-panel" role="dialog" aria-modal="true" aria-label="站内搜索">
    <div class="search-head">
      <input type="search" class="search-input" placeholder="搜索总统、时期、事件、人物、专题……" aria-label="搜索关键词">
      <button class="search-close" aria-label="关闭搜索">×</button>
    </div>
    <ul class="search-results" role="listbox" aria-label="搜索结果"></ul>
    <p class="search-hint">试试：林肯 · 1861 · 新政 · 民权 · 关税 · Trump</p>
  </div>
</div>
<script src="{root}assets/js/main.js" defer></script>
</body>
</html>"""


def source_links(source_ids, sources, root="", with_access=True):
    """Render a source list from registry ids."""
    out = ['<ul class="source-list">']
    for sid in source_ids:
        s = sources.get(sid)
        if not s:
            continue
        acc = f'（查阅 {s.get("accessed", CUTOFF)}）' if with_access and s.get("accessed") else ""
        type_label = {"reference": "名录/总览", "primary": "原始史料",
                      "secondary": "机构/学术解释", "news": "新闻报道",
                      "court": "司法文书"}.get(s.get("type", ""), s.get("type", ""))
        out.append(
            f'<li><a href="{esc(s["url"])}" rel="noopener" target="_blank">{esc(s["title"])}</a>'
            f' <span class="src-meta">{esc(s.get("publisher", ""))} · {type_label}{acc}</span></li>')
    out.append("</ul>")
    return "".join(out)


def fmt_dates(p):
    """Human-readable lifespan."""
    b = p.get("born", "")
    d = p.get("died")
    if b and not d:
        return f"{b[:4]}年生（健在，截至{CUTOFF}）"
    if b and d:
        return f"{b[:4]}–{d[:4]}"
    return ""
