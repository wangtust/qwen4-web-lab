#!/usr/bin/env python3
"""由 data/tl/*.json 重建 pages/timeline.html 的事件列表（可展开详介）。"""
import glob
import io
import json
import os
import re

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")

CAT_LABEL = {"politics": "政治", "military": "军事", "economy": "经济",
             "culture": "文化", "science": "科技"}
ERA_META = {
    1: ("初唐", "617 — 712 · 立国 · 贞观 · 武周"),
    2: ("盛唐", "712 — 755 · 开元之治 · 天宝危机"),
    3: ("中唐", "755 — 820 · 安史之乱 · 元和中兴"),
    4: ("晚唐", "820 — 907 · 党争 · 黄巢之乱 · 唐亡"),
}

events = []
for f in sorted(glob.glob(os.path.join(ROOT, "data", "tl", "*.json"))):
    events.extend(json.load(open(f, encoding="utf-8")))
events.sort(key=lambda e: (e["era"], int(e["year"])))  # 稳定排序，同年保持文件内顺序

eras_html = []
for era, (name, span) in ERA_META.items():
    items = [e for e in events if e["era"] == era]
    lis = []
    for e in items:
        cat = e["cat"]
        links = "".join(
            f'<a href="{h}">{t}</a>' for h, t in e.get("links", []))
        points = "".join(f"<li>{p}</li>" for p in e.get("points", []))
        more_bits = []
        if e.get("detail"):
            more_bits.append(f"<p>{e['detail']}</p>")
        if points:
            more_bits.append(f"<ul class='tl-points'>{points}</ul>")
        if links:
            more_bits.append(f'<p class="tl-links"><b>深造之径：</b>{links}</p>')
        more = "\n            ".join(more_bits)
        eid = f' id="{e["id"]}"' if e.get("id") else ""
        lis.append(f'''            <details class="tl-item c-{cat}"{eid}>
              <summary><span class="tl-year">{e["year"]}</span><h3>{e["title"]}</h3><span class="tl-tag t-{cat}">{CAT_LABEL[cat]}</span></summary>
              <div class="tl-more">
            {more}
              </div>
            </details>''')
    eras_html.append(
        f'        <h2 class="tl-era" id="era{era}"><span class="era-name">{name}</span><span>{span}</span></h2>\n'
        f'        <div class="tl-list">\n' + "\n".join(lis) + "\n        </div>")

middle = "\n\n".join(eras_html)

p = os.path.join(ROOT, "pages", "timeline.html")
cur = io.open(p, encoding="utf-8").read()
m = re.search(r'<div class="tl-filter".*?</div>\n', cur, re.S)
filter_html = m.group(0)
head = cur[:cur.index('<article class="content">') + len('<article class="content">')]
tail = cur[cur.index("\n      </article>"):]

extra_btns = '''          <button class="tl-btn tl-toggle" id="expandAll" type="button">全部展开</button>
          <button class="tl-btn tl-toggle" id="collapseAll" type="button">全部收起</button>
'''
hint = '''        <p class="tl-hint">点击任一条目可展开详介：背景、要点与深造之径。</p>
'''

new = head + "\n" + filter_html + extra_btns + hint + "\n" + middle + tail
io.open(p, "w", encoding="utf-8").write(new)
print("timeline rebuilt:", len(events), "events")
