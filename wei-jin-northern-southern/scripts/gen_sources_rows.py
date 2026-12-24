#!/usr/bin/env python3
"""由 docs/image-manifest.json 生成 pages/sources.html 的版权表段落并写入页面。"""
import json, html, os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
man = json.load(open(os.path.join(ROOT, "docs", "image-manifest.json"), encoding="utf-8"))

rows = []
for m in man:
    lic = m.get("license") or "（见来源页）"
    artist = (m.get("artist") or "").replace("\n", " ").strip()
    if len(artist) > 60:
        artist = artist[:57] + "…"
    src = m.get("page") or ""
    rows.append(
        "<tr><td>{f}</td><td>{n}</td><td>{a}</td><td>{l}</td><td><a href=\"{s}\">来源页</a></td></tr>".format(
            f=html.escape(m["local"].split("/")[-1]),
            n=html.escape(m.get("note", "")),
            a=html.escape(artist or "佚名/待考"),
            l=html.escape(lic),
            s=html.escape(src),
        )
    )

table = "\n".join(rows)
print(f"rows={len(rows)}")
json.dump({"table": table}, open(os.path.join(ROOT, "docs", "_sources_rows.json"), "w", encoding="utf-8"), ensure_ascii=False)
