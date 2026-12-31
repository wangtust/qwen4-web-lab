#!/usr/bin/env python3
"""由 data/images.json 自动生成 pages/licenses.html（图像许可页）。

背景：r2 遗留 4 / r3 遗留 3——页脚「图片来自维基共享资源」未逐图区分许可。
本轮方案：生成独立「图像许可」页（而非在各页页脚堆逐图许可行），理由见
该页「许可原则」节与第四轮优化报告。本页为生成物，请勿手改；
增删图片请改 data/images.json（或跑 download_assets.py --only-missing）后重跑本脚本。

用法：
    python3 scripts/gen_licenses.py          # 生成 pages/licenses.html
    python3 scripts/gen_licenses.py --check  # 只校验：页面是否已是最新（供回归用）
"""
import collections
import glob
import html
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
IMAGES_JSON = os.path.join(ROOT, "data", "images.json")
OUT = os.path.join(ROOT, "pages", "licenses.html")

# 页面文件名 → 中文卷名（用于「用页」列）
PAGE_NAMES = {
    "index.html": "首页",
    "history.html": "历史沿革",
    "emperors.html": "帝王谱系",
    "timeline.html": "大事编年",
    "politics.html": "政治制度",
    "economy.html": "经济生活",
    "society.html": "社会风俗",
    "culture.html": "文化艺术",
    "science.html": "科学技术",
    "military.html": "军事外交",
    "figures.html": "历史人物",
    "sources.html": "史料文献",
}
# 图片目录 → 中文类名与排序
CATS = [
    ("portraits", "帝后御容"),
    ("figures", "历史人物画像"),
    ("paintings", "书画"),
    ("architecture", "建筑 · 陵寝"),
    ("history", "历史图绘与照片"),
    ("maps", "舆图"),
    ("artifacts", "文物器物"),
]

LICENSE_LINKS = {
    "CC BY-SA 4.0": "https://creativecommons.org/licenses/by-sa/4.0/deed.zh",
    "CC BY-SA 3.0": "https://creativecommons.org/licenses/by-sa/3.0/deed.zh",
    "CC BY-SA 2.0": "https://creativecommons.org/licenses/by-sa/2.0/deed.zh",
}


def norm_artist(a: str) -> str:
    """规整 Commons extmetadata 里粘连/空缺的作者字段（仅影响展示，不改数据源）。"""
    a = (a or "").strip()
    exact = {
        "": "佚名",
        "Unknown authorUnknown author": "佚名",
        "AnonymousUnknown author": "佚名",
        "Not identified": "佚名",
        "AnonymousUnknown author Qing Dynasty Court Painter": "清代宫廷画家（佚名）",
        "Annonymous Qing Dynasty Court Painter": "清代宫廷画家（佚名）",
        "Qing Dynasty Court Painter": "清代宫廷画家（佚名）",
    }
    if a in exact:
        return exact[a]
    a = a.rstrip("。，. ")
    # 「葉衍蘭輯，黃小泉摹繪，」类：中文顿号化
    if "，" in a and not re.search(r"[A-Za-z]", a):
        a = "、".join(p for p in a.split("，") if p)
    return a or "佚名"


def lic_html(lic: str) -> str:
    lic = html.escape(lic)
    if lic.startswith("CC"):
        url = LICENSE_LINKS.get(lic.replace("&amp;", "&"), "")
        if url:
            return f'<a href="{url}" rel="license noopener">{lic}</a>'
        return lic
    if lic == "Public domain":
        return "公有领域"
    return lic


def scan_usage():
    """扫描 index 与 pages/*.html，返回 {local 路径: [页面文件名,...]}。"""
    usage = collections.defaultdict(list)
    files = [os.path.join(ROOT, "index.html")] + sorted(glob.glob(os.path.join(ROOT, "pages", "*.html")))
    for f in files:
        name = os.path.basename(f)
        try:
            text = open(f, encoding="utf-8").read()
        except OSError:
            continue
        for m in re.findall(r'(?:\.\./)*assets/images/[^"\')\s]+', text):
            local = re.sub(r"^(?:\.\./)+", "", m)
            if name not in usage[local]:
                usage[local].append(name)
    return usage


def build(entries, usage):
    stats = collections.Counter(e["license"] for e in entries)
    total = len(entries)
    unused = [e for e in entries if not usage.get(e["local"])]

    # ---- 统计节 ----
    stat_rows = []
    order = ["Public domain"] + [k for k in LICENSE_LINKS if k in stats] + [k for k in stats if k not in ("Public domain", *LICENSE_LINKS)]
    for lic in order:
        if lic not in stats:
            continue
        name = "公有领域（Public domain）" if lic == "Public domain" else lic
        stat_rows.append(
            f'<tr><td>{lic_html(lic) if lic != "Public domain" else "公有领域"}</td>'
            f'<td>{stats[lic]}</td><td>{stats[lic] * 100 // total}%</td></tr>'
        )
    stat_table = (
        '<table class="tbl"><thead><tr><th>许可</th><th>数量</th><th>占比（约）</th></tr></thead><tbody>'
        + "".join(stat_rows)
        + "</tbody></table>"
    )

    # ---- 逐图清单（按类分组） ----
    by_cat = collections.defaultdict(list)
    for e in entries:
        cat = e["local"].split("/")[2] if e["local"].count("/") >= 2 else "other"
        by_cat[cat].append(e)

    sections = []
    for cat, cat_name in CATS:
        items = by_cat.get(cat, [])
        if not items:
            continue
        rows = []
        for e in sorted(items, key=lambda x: x["local"]):
            title = e["commons_title"]
            title = title[5:] if title.startswith("File:") else title
            uses = usage.get(e["local"], [])
            if uses:
                # 本页在 pages/ 下：同级页面直接链，index 需回上一级
                uses_html = "、".join(
                    f'<a href="{"../" if u == "index.html" else ""}{html.escape(u)}">{PAGE_NAMES.get(u, u)}</a>'
                    for u in uses
                )
            else:
                uses_html = '<em>未采用（仅登记）</em>'
            rows.append(
                "<tr>"
                f'<td><code>{html.escape(os.path.basename(e["local"]))}</code></td>'
                f'<td><a href="{html.escape(e["desc_url"])}" rel="noopener">{html.escape(title)}</a></td>'
                f'<td>{html.escape(norm_artist(e["artist"]))}</td>'
                f'<td>{lic_html(e["license"])}</td>'
                f"<td>{uses_html}</td>"
                "</tr>"
            )
        sections.append(
            f'<h3 id="cat-{cat}">{html.escape(cat_name)}<small>（{len(items)} 幅）</small></h3>\n'
            '<div class="tbl-wrap"><table class="tbl"><thead><tr>'
            "<th>文件</th><th>作品（链接至共享资源文件页）</th><th>作者</th><th>许可</th><th>用页</th>"
            "</tr></thead><tbody>" + "".join(rows) + "</tbody></table></div>"
        )

    unused_note = ""
    if unused:
        names = "、".join(os.path.basename(e["local"]) for e in unused)
        unused_note = (
            f'<p class="note">另有 {len(unused)} 幅已登记而暂未上页之图（{html.escape(names)}），'
            "一并列出于此备案；其许可信息同上表，若日后启用仍须遵守相应许可。</p>"
        )

    nav_links = "\n".join(
        f'      <a href="{"../index.html" if u == "index.html" else u}">{PAGE_NAMES[u]}</a>'
        for u in ["index.html", "history.html", "emperors.html", "timeline.html", "politics.html",
                  "economy.html", "society.html", "culture.html", "science.html", "military.html",
                  "figures.html", "sources.html"]
    )

    return f"""<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>图像许可 · 皇清变局三百年</title>
  <meta name="description" content="本站全部 {total} 幅图像的逐图许可清单：作者、许可类型与共享资源文件页链接，由 data/images.json 自动生成。">
  <link rel="icon" type="image/svg+xml" href="../assets/favicon.svg">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Noto+Serif+SC:wght@400;600;700;900&family=Ma+Shan+Zheng&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="../assets/css/style.css">
</head>
<body>
  <div class="progress-bar" id="progressBar"></div>

  <header class="site-header">
    <a class="brand" href="../index.html">
      <span class="brand-seal">清</span>
      <span class="brand-text"><b>皇清 · 变局三百年</b><small>THE QING EMPIRE · 1616–1912</small></span>
    </a>
    <nav class="site-nav" id="siteNav" aria-label="主导航">
{nav_links}
    </nav>
    <button class="nav-toggle" id="navToggle" aria-label="打开菜单" aria-expanded="false">☰</button>
  </header>

  <main>
    <div class="page-hero">
      <div class="page-hero-inner">
        <div class="page-hero-num" aria-hidden="true">附錄 · 圖像</div>
        <div>
          <h1>图像许可</h1>
          <span class="en">Image Licenses &amp; Credits</span>
          <p>
            本站配图共 {total} 幅，全部来自维基共享资源（Wikimedia Commons），
            逐图登记于 <code>data/images.json</code>，本页即由该登记自动生成——
            每幅图的作者、许可类型与原始文件页链接均可在此按图索骥。
          </p>
          <div class="page-hero-meta">
            <span>共 {total} 幅</span><span>公有领域 {stats.get("Public domain", 0)} 幅</span><span>CC 许可 {total - stats.get("Public domain", 0)} 幅</span>
          </div>
        </div>
      </div>
    </div>

    <div class="page-layout">
      <aside class="toc" aria-label="本页目录">
        <b>本 页 目 录</b>
        <a href="#yuanze">一、许可原则</a>
        <a href="#tongji">二、许可统计</a>
        <a href="#qingdan">三、逐图清单</a>
        <a href="#gengxin">四、登记与更新</a>
      </aside>

      <div class="content">
        <section id="yuanze">
          <h2><span class="zi">壹</span>许可原则 <small>Attribution Policy</small></h2>
          <p>
            本站为开放研究站，配图遵循三条原则：
            <strong>一</strong>、只取公有领域或开放许可（CC BY-SA 系列）之图，不使用「禁止商用」「禁止演绎」或保留所有权利之素材；
            <strong>二</strong>、凡 CC 许可之图，依许可要求逐图署名（作者、许可类型、原始文件页链接见下表），
            本页即本站履行署名义务之总账；
            <strong>三</strong>、每幅图之许可信息在下载时经 Commons API 核验并登记于 <code>data/images.json</code>，
            登记与图片一一对应，不含来路不明之素材。
          </p>
          <p>
            需要说明：公有领域图虽无署名之法律义务，本站仍逐图标注作者（或「佚名」）与出处，
            一为存史考证之便，二为与 CC 图保持同一著录体例。
          </p>
        </section>

        <section id="tongji">
          <h2><span class="zi">贰</span>许可统计 <small>Summary</small></h2>
          {stat_table}
          {unused_note}
        </section>

        <section id="qingdan">
          <h2><span class="zi">叁</span>逐图清单 <small>Full List</small></h2>
          <p>下列按图片类别分组；「用页」列指明该图出现于何页，点击作品名可达共享资源之文件描述页（含完整来源、授权与作者信息）。</p>
{chr(10).join(sections)}
        </section>

        <section id="gengxin">
          <h2><span class="zi">肆</span>登记与更新 <small>Registry</small></h2>
          <p>
            机器可读之完整登记（含本地路径、共享资源标题、许可、作者、文件页链接、下载宽度与字节数）见
            <code>data/images.json</code>；本页由 <code>scripts/gen_licenses.py</code> 据其自动生成。
            日后增删图片，改登记后重跑脚本即可，本页随之更新——登记、图片、许可页三者始终一致。
          </p>
        </section>
      </div>
    </div>
  </main>

  <footer class="site-footer">
    <div class="footer-bottom">
      皇清 · 变局三百年 · 仅供学习研究之用 ｜ 附录 · 图像许可 ｜ 本页由 data/images.json 自动生成
    </div>
  </footer>
  <script src="../assets/js/main.js"></script>
</body>
</html>
"""


def main():
    check = "--check" in sys.argv
    entries = json.load(open(IMAGES_JSON, encoding="utf-8"))
    usage = scan_usage()
    page = build(entries, usage)
    if check:
        old = open(OUT, encoding="utf-8").read() if os.path.exists(OUT) else ""
        # 比较时忽略生成时间戳类差异（本页不含时间戳，可直接全等比较）
        if old.strip() != page.strip():
            print("STALE: pages/licenses.html 与 data/images.json 不一致，请重跑 gen_licenses.py")
            sys.exit(1)
        print(f"OK: 页面与登记一致（{len(entries)} 幅）")
        return
    with open(OUT, "w", encoding="utf-8") as f:
        f.write(page)
    stats = collections.Counter(e["license"] for e in entries)
    print(f"已生成 pages/licenses.html：{len(entries)} 幅，许可分布 {dict(stats)}")
    unused = [e["local"] for e in entries if not usage.get(e["local"])]
    if unused:
        print(f"未采用（仅登记）{len(unused)} 幅：" + "、".join(unused))


if __name__ == "__main__":
    main()
