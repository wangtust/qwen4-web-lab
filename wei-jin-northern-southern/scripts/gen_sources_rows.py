#!/usr/bin/env python3
"""由 docs/image-manifest.json 生成 pages/sources.html 的版权表段落并注入页面。

作者字段在 Wikimedia API 里常带 HTML（<a>、<div class="fn value"> 等），
本脚本统一剥离标签、解码实体、压缩空白；个别无法机读的字段用 OVERRIDES 人工定值。
"""
import json, html, os, re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
man = json.load(open(os.path.join(ROOT, "docs", "image-manifest.json"), encoding="utf-8"))

# 机读失败的字段（来源页 attribution 结构异常）：按文件名人工定值
OVERRIDES = {
    "luoshen-freer.jpg": "仿顾恺之（传）",
    "luoshen-gugong.jpg": "顾恺之（传）",
    "admonitions-center.jpg": "顾恺之（传）",
    "taoyuanming.jpg": "闵贞（清）",
    "binyang-donors.jpg": "佚名",
    "china-400ad.jpg": "Tappinen（原图作者）",
    "northern-wei-maitreya.jpg": "PHG（英语维基用户）",
}


def clean_artist(fname, raw):
    if fname in OVERRIDES:
        return OVERRIDES[fname]
    s = html.unescape(raw or "")
    s = re.sub(r"<[^>]+>", " ", s)          # 去标签
    s = re.sub(r"\s+", " ", s).strip()
    m = re.match(r"Original uploader was\s+(\S+)", s)  # zh-wiki 旧上传栏
    if m:
        return m.group(1)
    return s or "佚名/待考"


rows = []
for m in man:
    lic = m.get("license") or "（见来源页）"
    fname = m["local"].split("/")[-1]
    artist = clean_artist(fname, m.get("artist"))
    if len(artist) > 60:
        artist = artist[:57] + "…"
    src = m.get("page") or ""
    rows.append(
        "<tr><td>{f}</td><td>{n}</td><td>{a}</td><td>{l}</td><td><a href=\"{s}\">来源页</a></td></tr>".format(
            f=html.escape(fname),
            n=html.escape(m.get("note", "")),
            a=html.escape(artist),
            l=html.escape(lic),
            s=html.escape(src),
        )
    )

table = "\n".join(rows)
print(f"rows={len(rows)}")
json.dump({"table": table}, open(os.path.join(ROOT, "docs", "_sources_rows.json"), "w", encoding="utf-8"), ensure_ascii=False)

# 注入 sources.html 的 <tbody id="cr-rows">…</tbody>
src_path = os.path.join(ROOT, "pages", "sources.html")
page = open(src_path, encoding="utf-8").read()
new_page, n = re.subn(
    r'(<tbody id="cr-rows">).*?(</tbody>)',
    lambda mo: mo.group(1) + table + mo.group(2),
    page, flags=re.S)
if n == 1:
    open(src_path, "w", encoding="utf-8").write(new_page)
    print("sources.html tbody replaced")
else:
    raise SystemExit("tbody marker not found exactly once")