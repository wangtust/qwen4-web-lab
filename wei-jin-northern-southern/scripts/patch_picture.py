#!/usr/bin/env python3
"""把全部 <img src="…@760.jpg"> 包进 <picture><source type="image/webp" srcset="…@760.webp">。

第 3 轮图像性能优化：展示层图像一次性全站切换 WebP 并保留 jpg 回退，
避免半新半旧（spring-autumn 第 3 轮报告之告诫）。规则：
  · 仅处理 src 以 @760.jpg 结尾的 <img>（展示层缩略图）；
  · yiguan-nandu.png 等其它格式不包裹（小文件/线描示意，保留原样）；
  · 逐行包裹（本项目 <img> 均在独立行），保持既有缩进与属性不动；
  · 幂等：行内已含 <picture> 者跳过。
运行：python3 scripts/patch_picture.py
"""
import os
import re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PAGES = ["index.html"] + ["pages/" + f for f in sorted(os.listdir(os.path.join(ROOT, "pages"))) if f.endswith(".html")]

IMG_PAT = re.compile(r'<img src="([^"]+?)@760\.jpg"')

total = 0
for rel in PAGES:
    p = os.path.join(ROOT, rel)
    lines = open(p, encoding="utf-8").read().split("\n")
    n = 0
    for i, line in enumerate(lines):
        m = IMG_PAT.search(line)
        if not m or "<picture>" in line:
            continue
        base, rest = line[:m.start()], line[m.start():]
        lines[i] = base + '<picture><source type="image/webp" srcset="' + m.group(1) + '@760.webp">' + rest + "</picture>"
        n += 1
    if n:
        open(p, "w", encoding="utf-8").write("\n".join(lines))
        print(f"  {rel}: 包裹 {n} 处")
        total += n
print(f"共包裹 {total} 处 <img> → <picture>（webp 源 + jpg 回退）")