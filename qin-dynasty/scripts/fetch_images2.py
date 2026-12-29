#!/usr/bin/env python3
"""Wikimedia Commons 图片增补 v3（第 2 轮优化）：
复用 fetch_images.py 的 API 与许可过滤逻辑（仅接受 Public domain / CC0 / CC BY / CC BY-SA，
宽度≥600，jpeg/png），只增补新图，不改动既有 images.json 条目。
用法: python3 scripts/fetch_images2.py [--dry]
输出: 追加 data/images.json；下载 assets/images/<cat>/<slug>.jpg（≤1400px 缩略图）
"""
import json, os, subprocess, sys, time, urllib.request
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from fetch_images import api, info_of, norm, ROOT, UA  # 复用许可过滤逻辑

OUT = os.path.join(ROOT, "data", "images.json")

# (cat, slug, [直接候选标题...], [搜索词回退...], 标题须含关键词)
PLAN2 = [
    ("stone", "shijia", ["File:2011 Photo of Qin Stone Armor Pit.jpg"],
     ["Qin stone armor pit", "秦始皇陵 石铠甲"], ["stone", "armor", "石"]),
    ("stone", "shizhou", ["File:Qin Stone Helmet.jpg"],
     ["Qin stone helmet", "秦始皇陵 石胄"], ["helmet", "Stone"]),
    ("terracotta", "acrobat", ["File:Qin Terracotta Acrobat (9897907493).jpg"],
     ["Qin terracotta acrobat", "百戏俑"], ["Acrobat"]),
    ("bamboo", "jiujiu", ["File:Liye Qing Slips, multiplication table.jpg"],
     ["Liye multiplication table slips", "里耶 九九表"], ["multiplication"]),
]

def main():
    dry = "--dry" in sys.argv
    prev = []
    if os.path.exists(OUT):
        try:
            prev = json.load(open(OUT))
        except Exception:
            prev = []
    have = {e.get("slug") for e in prev}
    results = list(prev)
    added = 0
    for cat, slug, direct, searches, must in PLAN2:
        print(f"[{slug}]")
        if slug in have:
            print("  = 已存在，跳过"); continue
        cand = list(direct)
        for s in searches:
            if len(cand) >= 6: break
            try:
                d = api({"action": "query", "list": "search", "srsearch": s,
                         "srnamespace": "6", "srlimit": "10"})
                cand += [h["title"] for h in d.get("query", {}).get("search", [])]
            except Exception as e:
                print(f"  ! 搜索失败 [{s}]: {e}")
            time.sleep(2.5)
        cand = [t for t in dict.fromkeys(cand)
                if any(k.lower() in t.lower() for k in must)][:6]
        if not cand:
            print("  × 无候选"); continue
        infos = info_of(cand)  # 许可/尺寸过滤在 info_of 内完成
        chosen = None
        for t in [norm(x) for x in direct]:
            if t in infos: chosen = infos[t]; break
        if not chosen and cand:
            chosen = infos.get(norm(cand[0]))
        if not chosen:
            print(f"  × 许可/尺寸不合格: {cand[:3]}"); continue
        if dry:
            print(f"  [dry] 选定 {chosen['title']} ({chosen['license']})"); continue
        dest_dir = os.path.join(ROOT, "assets", "images", cat); os.makedirs(dest_dir, exist_ok=True)
        dest = os.path.join(dest_dir, slug + ".jpg")
        ok = False
        for attempt in range(2):
            try:
                req = urllib.request.Request(chosen["url"], headers=UA)
                with urllib.request.urlopen(req, timeout=45) as r, open(dest, "wb") as f:
                    while True:
                        c = r.read(65536)
                        if not c: break
                        f.write(c)
                ok = True; break
            except Exception as e:
                print(f"  ! 下载失败: {e}"); time.sleep(3)
        if not ok:
            print("  × 下载失败"); continue
        opt = dest + ".opt.jpg"
        try:
            subprocess.run(["magick", dest, "-auto-orient", "-resize", "1400x1400>",
                            "-strip", "-quality", "78", "-interlace", "Plane", opt],
                           check=True, timeout=90)
            os.replace(opt, dest)
        except Exception as e:
            print(f"  ! ImageMagick 不可用，保留缩略图原样: {e}")
            if os.path.exists(opt): os.remove(opt)
        chosen.update({"category": cat, "slug": slug, "file": os.path.relpath(dest, ROOT),
                       "bytes": os.path.getsize(dest)})
        results.append(chosen)
        have.add(slug)
        added += 1
        print(f"  ✓ {chosen['file']} {chosen['bytes']//1024}KB {chosen['license']}")
        time.sleep(1.5)
    if not dry and added:
        json.dump(results, open(OUT, "w"), ensure_ascii=False, indent=1)
        print(f"\n新增 {added} 张 → {OUT}（共 {len(results)} 条）")
    elif not dry:
        print("\n无新增（images.json 未改动）")

if __name__ == "__main__":
    main()
