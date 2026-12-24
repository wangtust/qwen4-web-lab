#!/usr/bin/env python3
"""从维基共享资源下载宋史网站所需的公有领域素材"""
import json
import os
import urllib.parse
import urllib.request

BASE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
UA = {"User-Agent": "SongDynastyStudySite/1.0 (educational, non-commercial)"}

# (查询词, 保存相对路径, 期望宽度)
TARGETS = [
    ("Along the River During the Qingming Festival detail original", "assets/images/paintings/qingming-shanghe-detail.jpg", 1920),
    ("Fan Kuan Travelers among Mountains and Streams", "assets/images/paintings/xishan-xinglv.jpg", 1200),
    ("Wang Ximeng A Thousand Li of Rivers and Mountains", "assets/images/paintings/qianli-jiangshan.jpg", 1920),
    ("Li Tang Wanhe Songfeng pines stream", "assets/images/paintings/wanhe-songfeng.jpg", 1200),
    ("Ma Yuan water studies", "assets/images/paintings/shuiyuan.jpg", 1200),
    ("Liu Songnian hunting portrait", "assets/images/paintings/qiuxiang.jpg", 1200),
    ("Su Shi Cold Food Observance calligraphy", "assets/images/paintings/hanshi-tie.jpg", 1920),
    ("Li Gonglin Five Horses", "assets/images/paintings/wuma.jpg", 1200),
    ("Li Gonglin Women Admiring Ancient Vessels", "assets/images/paintings/bowengu.jpg", 1200),
    ("Su Hanchen Picture", "assets/images/paintings/?", 0),  # placeholder removed below
]

TARGETS = [t for t in TARGETS if t[2] != 0]

# 追加：帝王像、瓷器、地图、书籍
TARGETS += [
    ("Zhao Kuangyin Song Taizu portrait", "assets/images/portraits/song-taizu.jpg", 900),
    ("Song Renzong portrait", "assets/images/portraits/song-renzong.jpg", 900),
    ("Song Huizong portrait", "assets/images/portraits/song-huizong.jpg", 900),
    ("Song Gaozong portrait", "assets/images/portraits/song-gaozong.jpg", 900),
    ("Xiaozong of Song portrait", "assets/images/portraits/song-xiaozong.jpg", 900),
    ("Ru ware brush washer", "assets/images/artifacts/ru-ware.jpg", 1000),
    ("Jian ware tea bowl Song", "assets/images/artifacts/jian-ware.jpg", 1000),
    ("Longquan celadon Song", "assets/images/artifacts/longquan-celadon.jpg", 1000),
    ("Ge ware Song", "assets/images/artifacts/ge-ware.jpg", 1000),
    ("Ding ware Song", "assets/images/artifacts/ding-ware.jpg", 1000),
    ("Jun ware Song", "assets/images/artifacts/jun-ware.jpg", 1000),
    ("Song dynasty map 960 1127", "assets/images/maps/song-map-northern.jpg", 1600),
    ("Southern Song map 1142", "assets/images/maps/song-map-southern.jpg", 1600),
    ("Dream Pool Essays book", "assets/images/books/mengxi-bitan.jpg", 1000),
    ("Zizhi Tongjian", "assets/images/books/zizhi-tongjian.jpg", 1000),
    ("Wu Jing Zong Yao", "assets/images/books/wujing-zongyao.jpg", 1000),
    ("Song dynasty jiaozi paper money", "assets/images/artifacts/huizi-block.jpg", 1000),
    ("Yingzao Fashi book", "assets/images/books/yingzao-fashi.jpg", 1000),
]


def api(params):
    params = dict(params)
    params.update({"format": "json"})
    url = "https://commons.wikimedia.org/w/api.php?" + urllib.parse.urlencode(params)
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=30) as r:
        return json.loads(r.read().decode())


def search_best(query, limit=8):
    data = api({
        "action": "query",
        "generator": "search",
        "gsrsearch": query,
        "gsrnamespace": "6",
        "gsrlimit": str(limit),
        "prop": "imageinfo",
        "iiprop": "url|size|mime|extmetadata",
        "iiurlwidth": "1600",
    })
    pages = data.get("query", {}).get("pages", {})
    results = []
    for p in pages.values():
        ii = p.get("imageinfo", [{}])[0]
        if not ii:
            continue
        mime = ii.get("mime", "")
        if mime not in ("image/jpeg", "image/png"):
            continue
        if ii.get("width", 0) < 400:
            continue
        results.append({
            "title": p["title"],
            "url": ii.get("thumburl") or ii.get("url"),
            "orig": ii.get("url"),
        })
    return results


def download(url, dest):
    os.makedirs(os.path.dirname(os.path.join(BASE, dest)), exist_ok=True)
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=60) as r:
        data = r.read()
    if len(data) < 20000:
        return False
    with open(os.path.join(BASE, dest), "wb") as f:
        f.write(data)
    return True


ok, fail = [], []
for query, dest, _ in TARGETS:
    try:
        results = search_best(query)
        if not results:
            fail.append((query, "no results"))
            print(f"[MISS] {query}")
            continue
        # 优先选较大图
        done = False
        for r in results[:4]:
            if download(r["url"], dest):
                print(f"[ OK ] {dest}  <-  {r['title']}")
                ok.append(dest)
                done = True
                break
        if not done:
            fail.append((query, "download failed"))
            print(f"[FAIL] {query}")
    except Exception as e:
        fail.append((query, str(e)))
        print(f"[ERR ] {query}: {e}")

print(f"\n完成: 成功 {len(ok)} / 失败 {len(fail)}")
for q, why in fail:
    print(f"  - {q}: {why}")
