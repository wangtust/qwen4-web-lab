#!/usr/bin/env python3
"""由既有 @760.jpg 缩略图生成同名 @760.webp（PIL，quality=75，method=6）。
q75 为本轮实测最优点：26 帧合计省 32% 且无一变大（q82 省 11%、5 帧反变大）。

第 3 轮图像性能优化：页面展示层（@760 缩略图）一次性全站切换 WebP，
页面以 <picture><source type="image/webp"> 提供 WebP、<img src> 保留
jpg 回退（见 patch_picture.py）；灯箱全幅图（data-full）仍用 jpg，
按需加载、不影响首屏。yiguan-nandu.png 为 405px 线描示意小文件
（11.6KB），保留 PNG 不转换。

幂等：重复运行仅覆盖重生成。运行：python3 scripts/make_webp.py
"""
import os
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
IMGDIR = os.path.join(ROOT, "assets", "images")

total_jpg = total_webp = saved = 0
for dirpath, _dirs, files in os.walk(IMGDIR):
    for fn in sorted(files):
        if not fn.endswith("@760.jpg"):
            continue
        src = os.path.join(dirpath, fn)
        dst = src[:-len(".jpg")] + ".webp"
        with Image.open(src) as im:
            im.save(dst, "WEBP", quality=75, method=6)
        sj, sw = os.path.getsize(src), os.path.getsize(dst)
        total_jpg += sj
        total_webp += sw
        saved += sj - sw
        print(f"  {os.path.relpath(src, ROOT)}  {sj//1024}KB -> {sw//1024}KB  (-{100*(sj-sw)//sj}%)")
print(f"共 {total_jpg//1024}KB -> {total_webp//1024}KB，节省 {(total_jpg-total_webp)//1024}KB"
      f"（{100*(total_jpg-total_webp)//total_jpg}%）")