#!/usr/bin/env python3
"""第二轮：补齐缺失素材，带延迟与重试"""
import json, os, time, urllib.parse, urllib.request

BASE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
UA = {"User-Agent": "SongDynastyStudySite/1.0 (educational, non-commercial)"}

TARGETS = [
    ("清明上河图", "assets/images/paintings/qingming-shanghe.jpg"),
    ("谿山行旅图", "assets/images/paintings/xishan-xinglv.jpg"),
    ("千里江山图", "assets/images/paintings/qianli-jiangshan.jpg"),
    ("万壑松风图 李唐", "assets/images/paintings/wanhe-songfeng.jpg"),
    ("刘松年", "assets/images/paintings/liu-songnian.jpg"),
    ("宋仁宗", "assets/images/portraits/song-renzong.jpg"),
    ("宋孝宗", "assets/images/portraits/song-xiaozong.jpg"),
    ("宋徽宗 画像", "assets/images/portraits/song-huizong.jpg"),
    ("宋高宗 画像", "assets/images/portraits/song-gaozong.jpg"),
    ("Ru ware", "assets/images/artifacts/ru-ware.jpg"),
    ("Jian ware", "assets/images/artifacts/jian-ware.jpg"),
    ("Longquan celadon", "assets/images/artifacts/longquan-celadon.jpg"),
    ("Jun ware", "assets/images/artifacts/jun-ware.jpg"),
    ("Ge ware", "assets/images/artifacts/ge-ware.jpg"),
    ("Song dynasty map", "assets/images/maps/song-map-northern.jpg"),
    ("Song dynasty southern", "assets/images/maps/song-map-southern.jpg"),
    ("梦溪笔谈", "assets/images/books/mengxi-bitan.jpg"),
    ("资治通鉴", "assets/images/books/zizhi-tongjian.jpg"),
    ("武经总要", "assets/images/books/wujing-zongyao.jpg"),
    ("营造法式", "assets/images/books/yingzao-fashi.jpg"),
    ("会子 南宋 纸币", "assets/images/artifacts/huizi.jpg"),
    ("清明茶楼 货郎图", "assets/images/paintings/huolang.jpg"),
]

def api(params, retries=3):
    params = dict(params); params["format"] = "json"
    url = "https://commons.wikimedia.org/w/api.php?" + urllib.parse.urlencode(params)
    for i in range(retries):
        try:
            req = urllib.request.Request(url, headers=UA)
            with urllib.request.urlopen(req, timeout=30) as r:
                return json.loads(r.read().decode())
        except urllib.error.HTTPError as e:
            if e.code == 429:
                time.sleep(5 * (i + 1))
                continue
            raise
    return {}

def search(query):
    data = api({"action": "query", "generator": "search", "gsrsearch": query,
                "gsrnamespace": "6", "gsrlimit": "10",
                "prop": "imageinfo", "iiprop": "url|size|mime", "iiurlwidth": "1600"})
    out = []
    for p in data.get("query", {}).get("pages", {}).values():
        ii = (p.get("imageinfo") or [{}])[0]
        mime = ii.get("mime", "")
        if mime in ("image/jpeg", "image/png") and ii.get("width", 0) >= 400:
            out.append({"title": p["title"], "url": ii.get("thumburl") or ii.get("url")})
    return out

def download(url, dest):
    path = os.path.join(BASE, dest)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=60) as r:
        data = r.read()
    if len(data) < 20000:
        return False
    with open(path, "wb") as f:
        f.write(data)
    return True

ok, fail = [], []
for query, dest in TARGETS:
    if os.path.exists(os.path.join(BASE, dest)):
        print(f"[SKIP] {dest} 已存在")
        ok.append(dest); continue
    time.sleep(2.5)
    try:
        results = search(query)
        if not results:
            print(f"[MISS] {query} -> {dest}")
            fail.append((query, dest, "无结果")); continue
        done = False
        for r in results[:5]:
            try:
                if download(r["url"], dest):
                    print(f"[ OK ] {dest} <- {r['title']}")
                    ok.append(dest); done = True; break
            except Exception:
                continue
        if not done:
            fail.append((query, dest, "下载失败"))
            print(f"[FAIL] {query}")
    except Exception as e:
        fail.append((query, dest, str(e)))
        print(f"[ERR ] {query}: {e}")

print(f"\n成功 {len(ok)} / 失败 {len(fail)}")
for q, d, why in fail:
    print(f"  - {q} -> {d}: {why}")
