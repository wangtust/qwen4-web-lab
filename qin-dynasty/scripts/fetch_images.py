#!/usr/bin/env python3
"""Wikimedia Commons 图片下载 v2：候选标题直取 + 搜索回退 + 全局限速退避。
用法: python3 scripts/fetch_images.py [--dry]
输出: data/images.json, assets/images/<cat>/<slug>.jpg
"""
import json, os, re, subprocess, sys, time, urllib.parse, urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "data", "images.json")
UA = {"User-Agent": "QinDynastySite/1.0 (educational, contact: local)"}

# (cat, slug, [直接候选标题...], [搜索词回退...], 标题须含关键词)
PLAN = [
    ("terracotta", "pit1", ["File:1 terracotta army 2011.JPG", "File:20021201051552 - Terracotta Army.jpg"],
     ["Terracotta Army pit", "兵马俑 一号坑"], ["pit", "坑", "army", "terracotta"]),
    ("terracotta", "kneeling", ["File:2023-10-08 Chin dynasty Terracotta Kneeling Archer 秦始皇兵馬俑博物館文物陳列廳跪射俑 01.jpg"],
     ["kneeling archer", "跪射俑"], ["kneeling", "跪射", "Archer"]),
    ("terracotta", "archer2", ["File:2023-10-08 Chin dynasty Terracotta Standing Archer 秦始皇兵馬俑博物館文物陳列廳立射俑 01.jpg"],
     ["standing archer terracotta"], ["standing", "立射"]),
    ("bronze", "chariot", ["File:Museum of Bronze War Chariot 1.jpg", "File:Museum of Bronze War Chariot 2.jpg"],
     ["bronze chariot and horses Qin", "秦陵铜车马", "铜车马"], ["chariot", "车马", "Qin"]),
    ("bronze", "banliang", ["Qin Banliang Coins (10129197876).jpg", "Qin Ancient Chinese Banliang Coins (15437714964).jpg"],
     ["Qin banliang coin"], ["anliang", "半兩", "半两"]),
    ("bronze", "fangsheng", ["商鞅方升 163919.jpg", "商鞅方升拓片.jpg"],
     ["Shang Yang square sheng", "商鞅方升"], ["方升", "sheng"]),
    ("bronze", "ge", ["Warring States Bronze Ge -1.jpg"],
     ["bronze ge Warring States"], ["ge"]),
    ("bamboo", "shuihudi", [],
     ["Shuihudi Qin slips", "睡虎地 秦简", "Qin bamboo slips", "Yunmeng Qin"], ["睡虎地", "Shuihudi", "Yunmeng", "bamboo", "简"]),
    ("bamboo", "liye", [],
     ["Liye Qin slips", "里耶秦简", "Liye bamboo", "Qin slips", "Liye Longshan"], ["Liye", "里耶", "slips", "Qin"]),
    ("water", "lingqu", ["Lingqu Canal.jpg", "Lingqu map.png"],
     ["Lingqu Canal"], ["Lingqu", "灵渠"]),
    ("water", "dujiangyan", ["20260907 Dujiangyan National Park image 1.jpg"],
     ["Dujiangyan", "都江堰"], ["ujiangyan", "都江堰"]),
    ("defense", "greatwall", [],
     ["Qin Great Wall Lintao", "秦长城", "Great Wall rammed earth", "Qin Changcheng", "Great Wall Inner Mongolia"], ["Qin", "长城", "Great Wall", "Wall"]),
    ("mausoleum", "qinling", [],
     ["Mausoleum of the First Emperor", "秦始皇陵 兵马俑坑"], ["Mausoleum", "秦始皇陵", "Qin Shi Huang"]),
    ("stone", "yishan", [],
     ["Yishan stele", "峄山刻石", "Qin stone inscription rubbing"], ["Yi", "峄", "篆", "seal"]),
]

def api(params):
    params.update({"format": "json"})
    url = "https://commons.wikimedia.org/w/api.php?" + urllib.parse.urlencode(params)
    for attempt in range(6):
        try:
            req = urllib.request.Request(url, headers=UA)
            with urllib.request.urlopen(req, timeout=25) as r:
                return json.load(r)
        except urllib.error.HTTPError as e:
            if e.code in (429, 503) and attempt < 5:
                time.sleep(15 + attempt * 10); continue
            raise
    return {}

def norm(t):
    return t if t.startswith("File:") else "File:" + t

def info_of(titles):
    """批量取 imageinfo，返回 {title: rec}"""
    titles = [norm(t) for t in titles]
    out = {}
    for i in range(0, len(titles), 10):
        batch = titles[i:i+10]
        try:
            d = api({"action": "query", "titles": "|".join(batch), "prop": "imageinfo",
                     "iiprop": "url|size|extmetadata|mime", "iiurlwidth": "1400"})
            for p in d.get("query", {}).get("pages", {}).values():
                if p.get("imageinfo"):
                    ii = p["imageinfo"][0]; em = ii.get("extmetadata", {})
                    lic = em.get("LicenseShortName", {}).get("value", "")
                    if not any(k in lic for k in ("Public domain", "CC0", "CC BY")):
                        continue
                    if ii.get("mime") not in ("image/jpeg", "image/png"):
                        continue
                    if ii["width"] < 600:
                        continue
                    out[p["title"]] = {
                        "title": p["title"], "url": ii.get("thumburl") or ii["url"],
                        "license": lic,
                        "artist": re.sub(r"<[^>]+>", "", em.get("Artist", {}).get("value", "")).strip()[:100],
                        "desc": re.sub(r"<[^>]+>", "", em.get("ImageDescription", {}).get("value", ""))[:150],
                        "page": "https://commons.wikimedia.org/wiki/" + urllib.parse.quote(p["title"].replace(" ", "_")),
                    }
        except Exception as e:
            print(f"  ! imageinfo 失败: {e}")
        time.sleep(2)
    return out

def main():
    dry = "--dry" in sys.argv
    results = []
    prev = {}
    if os.path.exists(OUT):
        try:
            prev = {e["slug"]: e for e in json.load(open(OUT))}
        except Exception:
            prev = {}
    for cat, slug, direct, searches, must in PLAN:
        print(f"[{slug}]")
        if not dry and os.path.exists(os.path.join(ROOT, "assets", "images", cat, slug + ".jpg")):
            if slug in prev:
                results.append(prev[slug]); print(f"  = 已存在，跳过"); continue
        cand = list(direct)
        for s in searches:
            if len(cand) >= 8: break
            try:
                d = api({"action": "query", "list": "search", "srsearch": s, "srnamespace": "6", "srlimit": "10"})
                cand += [h["title"] for h in d.get("query", {}).get("search", [])]
            except Exception as e:
                print(f"  ! 搜索失败 [{s}]: {e}")
            time.sleep(2.5)
        cand = [t for t in dict.fromkeys(cand) if any(k.lower() in t.lower() for k in must)][:8]
        if not cand:
            print("  × 无候选"); continue
        infos = info_of(cand)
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
            print(f"  ! ImageMagick: {e}")
            if os.path.exists(opt): os.remove(opt)
        chosen.update({"category": cat, "slug": slug, "file": os.path.relpath(dest, ROOT),
                       "bytes": os.path.getsize(dest)})
        results.append(chosen)
        print(f"  ✓ {chosen['file']} {chosen['bytes']//1024}KB {chosen['license']}")
        time.sleep(1.5)
    if not dry:
        os.makedirs(os.path.dirname(OUT), exist_ok=True)
        json.dump(results, open(OUT, "w"), ensure_ascii=False, indent=1)
        print(f"\n完成 {len(results)} 张 → {OUT}")

if __name__ == "__main__":
    main()
