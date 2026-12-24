#!/usr/bin/env python3
"""Static site checker: internal links, fragments, assets, coverage, emptiness.

Usage: python3 scripts/check_site.py
Exits non-zero on any error. Warnings are reported but do not fail the build.
"""
import os
import re
import sys
from html.parser import HTMLParser

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SKIP_DIRS = {"docs", "scripts", "data", "assets", "node_modules", ".git"}


class LinkParser(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.links = []       # (href, is_asset)
        self.text_len = 0
        self._in_style = False

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == "a" and a.get("href"):
            self.links.append((a["href"], False))
        if tag in ("img", "script", "link") and (a.get("src") or a.get("href")):
            self.links.append((a.get("src") or a.get("href"), True))

    def handle_data(self, data):
        self.text_len += len(data.strip())


def html_files():
    out = []
    for dirpath, dirnames, filenames in os.walk(ROOT):
        dirnames[:] = [d for d in dirnames if d not in SKIP_DIRS]
        for f in filenames:
            if f.endswith(".html"):
                out.append(os.path.join(dirpath, f))
    return sorted(out)


def main():
    errors, warnings = [], []
    files = html_files()
    all_links = 0
    frag_cache = {}

    def file_has_fragment(path, frag):
        if path not in frag_cache:
            try:
                with open(path, encoding="utf-8") as f:
                    frag_cache[path] = f.read()
            except OSError:
                frag_cache[path] = ""
        return f'id="{frag}"' in frag_cache[path]

    for path in files:
        rel = os.path.relpath(path, ROOT)
        with open(path, encoding="utf-8") as f:
            content = f.read()
        p = LinkParser()
        p.feed(content)
        if p.text_len < 300:
            warnings.append(f"{rel}: suspiciously little text ({p.text_len} chars)")
        for pat in ("以事实表述", "? ——", "——不，"):
            if pat in content:
                errors.append(f"{rel}: drafting artifact {pat!r} present in output")
        base = os.path.dirname(path)
        for href, is_asset in p.links:
            if href.startswith(("http://", "https://", "mailto:", "javascript:", "data:")):
                continue
            if href.startswith("#"):
                frag = href[1:]
                if frag and not file_has_fragment(path, frag):
                    warnings.append(f"{rel}: same-page fragment #{frag} not found")
                continue
            all_links += 1
            clean = href.split("#")[0]
            frag = href.split("#")[1] if "#" in href else ""
            if not clean:
                target = path
            else:
                target = os.path.normpath(os.path.join(base, clean))
            if not os.path.exists(target):
                errors.append(f"{rel}: broken link -> {href}")
                continue
            if frag and target.endswith(".html") and not file_has_fragment(target, frag):
                errors.append(f"{rel}: fragment missing -> {href}")
            if is_asset and target.endswith((".jpg", ".jpeg", ".png", ".css", ".js")):
                if os.path.getsize(target) == 0:
                    errors.append(f"{rel}: empty asset {href}")

    # president coverage in the index page
    idx = os.path.join(ROOT, "pages", "presidents", "index.html")
    if os.path.exists(idx):
        with open(idx, encoding="utf-8") as f:
            c = f.read()
        nos = sorted({int(x) for x in re.findall(r'data-no="(\d+)"', c)})
        missing = [n for n in range(1, 48) if n not in nos]
        if missing:
            errors.append(f"presidents index missing numbers: {missing}")
        print(f"president plaques: {len(nos)}/47 numbers")
    else:
        errors.append("pages/presidents/index.html missing")

    # president detail pages exist for every person
    pres_dir = os.path.join(ROOT, "pages", "presidents")
    detail = [f for f in os.listdir(pres_dir) if f.endswith(".html") and f != "index.html"]
    print(f"president detail pages: {len(detail)}")
    if len(detail) < 45:
        errors.append(f"only {len(detail)} president detail pages (<45)")

    # key assets
    for a in ("assets/css/style.css", "assets/js/main.js", "data/search-index.json"):
        if not os.path.exists(os.path.join(ROOT, a)):
            errors.append(f"missing built asset: {a}")

    n_img = len([f for f in os.listdir(os.path.join(ROOT, "assets", "images"))])
    print(f"html pages: {len(files)}; internal links checked: {all_links}; images: {n_img}")
    for w in warnings[:40]:
        print("WARN:", w)
    if errors:
        print(f"\n{len(errors)} ERRORS:")
        for e in errors[:60]:
            print(" -", e)
        return 1
    print("SITE OK" + (f" ({len(warnings)} warnings)" if warnings else ""))
    return 0


if __name__ == "__main__":
    sys.exit(main())
