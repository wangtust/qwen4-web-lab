#!/usr/bin/env python3
"""Automated verification for the grokking website.

Checks (task §6):
  1. every PDF in the papers dir has exactly one detail page and vice versa
  2. papers.json integrity: no duplicate ids/files, required fields present
  3. local links/assets referenced by generated HTML exist on disk
  4. no leftover math placeholders; pages with math include KaTeX
  5. no blank/near-empty pages
  6. JS files parse (node --check, if node available)
  7. search index covers all papers
  8. curves manifest files exist
  9. no literal ** in generated HTML outside <pre>/<code> (regression guard for
     the round-1 md_in_html fix: unparsed markdown emphasis must not reappear)
 10. reading-status badges on paper pages match the data (papers.json
     reading_status — single source since round 3; optional deep-list.json
     override still honored; draft = body exists but not deep)

Usage: python3 website/scripts/verify.py
Exit code 0 = all pass.
"""
import json
import re
import shutil
import subprocess
import sys
from pathlib import Path
from urllib.parse import unquote

# scripts/ lives inside the website dir in both layouts:
#   original repo: <repo>/website/scripts/  -> PDFs expected at <repo>/
#   standalone:    <lab>/grokking-website/scripts/ -> site dir is the root; PDFs optional
W = Path(__file__).resolve().parents[1]
ROOT = W.parent
PAGES = W / "pages"
errors, warnings = [], []


def err(msg): errors.append(msg)
def warn(msg): warnings.append(msg)


def main():
    papers_data = json.loads((W / "data" / "papers.json").read_text(encoding="utf-8"))
    papers = papers_data["papers"]

    # 1. PDF <-> page correspondence
    #    PDFs live at the website root's parent (original repo layout). Standalone
    #    copies ship without them: fall back to papers.json as the source of truth.
    pdfs = sorted(p.name for p in ROOT.glob("*.pdf"))
    pages = sorted(p.name for p in PAGES.glob("paper-*.html"))
    # map file->page properly
    def slug_of(name):
        s = Path(name).stem.lower()
        return re.sub(r"[^a-z0-9]+", "-", s).strip("-")
    if pdfs:
        expect = {f"paper-{slug_of(f)}.html" for f in pdfs}
    else:
        expect = {f"paper-{slug_of(p['file'])}.html" for p in papers}
        warn("no PDFs found at the website root; page<->index correspondence "
             "checked against papers.json instead")
    got = set(pages)
    for e in sorted(expect - got):
        err(f"missing page: {e}")
    for g in sorted(got - expect):
        err(f"orphan page (no PDF): {g}")
    if pdfs and len(pdfs) != 55:
        warn(f"PDF count is {len(pdfs)}, expected 55")
    if len(papers) != 55:
        err(f"papers.json count {len(papers)} != 55")

    # 2. papers.json integrity
    ids = [p["id"] for p in papers]
    dup = {i for i in ids if ids.count(i) > 1}
    if dup: err(f"duplicate ids: {dup}")
    files = [p["file"] for p in papers]
    dupf = {f for f in files if files.count(f) > 1}
    if dupf: err(f"duplicate files: {dupf}")
    for p in papers:
        for field in ("title", "url", "authors", "topics", "year"):
            if not p.get(field):
                err(f"{p['id']}: missing field {field}")
        if not p.get("topics"):
            err(f"{p['id']}: no topics")
        if pdfs and p["file"] not in pdfs:
            err(f"{p['id']}: file {p['file']} not in directory listing")

    # 3. local link check across generated html
    htmls = [W / "index.html"] + sorted(PAGES.glob("*.html"))
    link_re = re.compile(r'(?:href|src)="([^"]+)"')
    n_checked = 0
    for h in htmls:
        txt = h.read_text(encoding="utf-8")
        base = h.parent
        for m in link_re.finditer(txt):
            u = m.group(1)
            if u.startswith(("http://", "https://", "mailto:", "data:", "#", "javascript:")):
                continue
            u2 = unquote(u.split("#")[0].split("?")[0])
            if not u2:
                continue
            target = (base / u2).resolve()
            n_checked += 1
            if not target.exists():
                # 本地 PDF 链接指向仓库根（website 的上一级），由根目录 HTTP 服务提供
                if u2.startswith("../../") and (ROOT / u2[6:].lstrip("/")).exists():
                    continue
                err(f"{h.relative_to(W)}: broken local link {u}")

    # 4. math placeholders + katex
    for h in htmls:
        txt = h.read_text(encoding="utf-8")
        if "QQMATH" in txt:
            err(f"{h.name}: leftover math placeholder QQMATH")
        if re.search(r"\\\(|\\\$\$|\\\[", txt):
            if "katex.min.js" not in txt:
                err(f"{h.name}: has math but no KaTeX include")

    # 5. blank pages
    for h in htmls:
        size = h.stat().st_size
        txt = h.read_text(encoding="utf-8")
        body = txt.split("<main>", 1)[-1].split("</main>", 1)[0]
        if size < 2500 or len(body.strip()) < 400:
            err(f"{h.name}: suspiciously blank ({size} bytes, body {len(body.strip())})")

    # 6. JS syntax
    node = shutil.which("node")
    if node:
        for js in sorted((W / "assets" / "js").glob("*.js")):
            r = subprocess.run([node, "--check", str(js)], capture_output=True, text=True)
            if r.returncode != 0:
                err(f"{js.name}: node --check failed: {r.stderr.strip()[:200]}")
    else:
        warn("node not available; skipped JS syntax check")

    # 7. search index
    si = json.loads((W / "data" / "search.json").read_text(encoding="utf-8"))
    paper_entries = [e for e in si if e["kind"] == "论文"]
    if len(paper_entries) != 55:
        err(f"search index has {len(paper_entries)} paper entries, expected 55")

    # 8. curves manifest
    man_p = W / "data" / "curves" / "manifest.json"
    if man_p.exists():
        man = json.loads(man_p.read_text(encoding="utf-8"))
        for m in man:
            if not (W / "data" / "curves" / m["file"]).exists():
                err(f"manifest references missing file {m['file']}")

    # 9. literal ** in generated HTML (round-1 regression guard).
    #    ** inside <pre>/<code> is legitimate content; anywhere else it means
    #    markdown emphasis failed to parse (e.g. site-math div without markdown="1").
    for h in htmls:
        txt = h.read_text(encoding="utf-8")
        prose = re.sub(r"<pre.*?</pre>", "", txt, flags=re.S)
        prose = re.sub(r"<code.*?</code>", "", prose, flags=re.S)
        if "**" in prose:
            err(f"{h.name}: literal ** in generated HTML (unparsed markdown emphasis)")

    # 10. reading-status badges must match the data: build.py derives the page
    #     status from papers.json reading_status (single source since round 3:
    #     build_index.py READ_STATUS) + content presence; templates/paper.html
    #     renders it. An optional data/deep-list.json override is still honored
    #     if the file exists. A stale deep-list.json once made all 55 pages
    #     claim 本站已深读 while papers.json said pending — do not regress.
    deep_ids = set()
    dl = W / "data" / "deep-list.json"
    known_ids = {p["id"] for p in papers}
    if dl.exists():
        for x in json.loads(dl.read_text(encoding="utf-8")):
            if x not in known_ids:
                err(f"deep-list.json references unknown paper id: {x}")
            else:
                deep_ids.add(x)
    badge_re = re.compile(r'<div class="badges">(.*?)</div>', re.S)
    for p in papers:
        if p["id"] in deep_ids or p["reading_status"] == "deep":
            expect = "本站已深读"
        elif p["reading_status"] == "targeted":
            expect = "关键主张已定点核对"
        elif (W / "content" / f"paper-{p['id']}.md").exists():
            expect = "初稿"
        else:
            expect = "正文撰写中"
        page = PAGES / f"paper-{p['id']}.html"
        if not page.exists():
            continue  # reported by check 1
        m = badge_re.search(page.read_text(encoding="utf-8"))
        if not m or expect not in m.group(1):
            err(f"{page.name}: badge mismatch (expected {expect!r})")

    # report
    print(f"checked {len(pdfs)} PDFs vs {len(pages)} pages; {n_checked} local links; {len(htmls)} html files")
    if warnings:
        print(f"\nWARNINGS ({len(warnings)}):")
        for wmsg in warnings: print("  !", wmsg)
    if errors:
        print(f"\nERRORS ({len(errors)}):")
        for e in errors: print("  x", e)
        sys.exit(1)
    print("\nALL CHECKS PASSED")


if __name__ == "__main__":
    main()
