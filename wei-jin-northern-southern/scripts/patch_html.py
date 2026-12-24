#!/usr/bin/env python3
"""批量修补 HTML：favicon、字体非阻塞、defer、img 宽高注入、brand aria-label 清理。"""
import re, os, subprocess, glob

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PAGES = glob.glob(os.path.join(ROOT, "*.html")) + glob.glob(os.path.join(ROOT, "pages", "*.html"))

# 图片尺寸表
dims = {}
for f in glob.glob(os.path.join(ROOT, "assets", "images", "**", "*.*"), recursive=True):
    try:
        out = subprocess.run(["identify", "-format", "%w %h", f], capture_output=True, text=True, timeout=20).stdout.split()
        if len(out) == 2:
            rel = os.path.relpath(f, ROOT)
            dims[rel] = (int(out[0]), int(out[1]))
            # thumb 变体
            base, ext = os.path.splitext(rel)
            if ext == ".jpg":
                t = base + "@760.jpg"
                if os.path.exists(os.path.join(ROOT, t)):
                    o2 = subprocess.run(["identify", "-format", "%w %h", os.path.join(ROOT, t)], capture_output=True, text=True, timeout=20).stdout.split()
                    dims[t] = (int(o2[0]), int(o2[1]))
    except Exception:
        pass

FAV = '<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 32 32\'%3E%3Crect width=\'32\' height=\'32\' rx=\'4\' fill=\'%23a03c2e\'/%3E%3Ctext x=\'16\' y=\'23\' font-size=\'18\' text-anchor=\'middle\' fill=\'%23f6efe0\' font-family=\'serif\'%3E%E9%AD%8F%3C/text%3E%3C/svg%3E">'

for p in PAGES:
    s = open(p, encoding="utf-8").read()
    orig = s
    # 1) brand 去 aria-label（可见文本即 accessible name）
    s = s.replace('<a class="brand" href="../index.html" aria-label="返回首页">', '<a class="brand" href="../index.html">')
    s = s.replace('<a class="brand" href="index.html" aria-label="返回首页">', '<a class="brand" href="index.html">')
    # 2) favicon
    if 'rel="icon"' not in s:
        s = s.replace('<link rel="stylesheet"', FAV + '\n<link rel="stylesheet"', 1)
    # 3) 字体非阻塞
    s = s.replace(
        '<link href="https://fonts.googleapis.com/css2?family=Ma+Shan+Zheng&family=Noto+Serif+SC:wght@400;600;700&display=swap" rel="stylesheet">',
        '<link href="https://fonts.googleapis.com/css2?family=Ma+Shan+Zheng&family=Noto+Serif+SC:wght@400;600;700&display=swap" rel="stylesheet" media="print" onload="this.media=\'all\'">\n<noscript><link href="https://fonts.googleapis.com/css2?family=Ma+Shan+Zheng&family=Noto+Serif+SC:wght@400;600;700&display=swap" rel="stylesheet"></noscript>')
    # 4) defer 脚本
    s = re.sub(r'<script src="([^"]+)"></script>', r'<script src="\1" defer></script>', s)
    # 5) img 注入 width/height（内容图，排除灯箱动态 img）
    def fix_img(m):
        tag = m.group(0)
        if "width=" in tag:
            return tag
        sm = re.search(r'src="([^"]+)"', tag)
        if not sm:
            return tag
        src = sm.group(1)
        rel = None
        if src.startswith("../"):
            rel = os.path.normpath(os.path.join(os.path.relpath(p, ROOT), src))
        elif not src.startswith("http") and src:
            rel = os.path.normpath(src)
        if rel and rel in dims:
            w, h = dims[rel]
            return tag[:-1] + f' width="{w}" height="{h}">'
        return tag
    s = re.sub(r'<img\s[^>]*>', fix_img, s)
    if s != orig:
        open(p, "w", encoding="utf-8").write(s)
        print("patched", os.path.relpath(p, ROOT))
print("dims known:", len(dims))
