#!/usr/bin/env python3
"""从维基共享资源(Wikimedia Commons)下载汉史网站所需素材。
优先公有领域(PD)藏品图；若为 CC 许可则记录来源与许可名。
输出清单 assets/images/manifest.json，便于在 sources 页标注版权。
"""
import json
import os
import time
import urllib.parse
import urllib.request

BASE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
UA = {"User-Agent": "HanDynastyStudySite/1.0 (educational; contact: local)"}

# (查询词, 备用查询词, 保存相对路径)
TARGETS = [
    # 人物
    ("Liu Bang portrait Han", "Liu Bang Emperor Gaozu painting", "assets/images/portraits/liubang.jpg"),
    ("Xiang Yu portrait", "Xiang Yu painting", "assets/images/portraits/xiangyu.jpg"),
    ("Emperor Wu of Han portrait", "Han Wudi portrait", "assets/images/portraits/wudi.jpg"),
    ("Wang Mang portrait", "Wang Mang painting", "assets/images/portraits/wangmang.jpg"),
    ("Emperor Guangwu of Han portrait", "Liu Xiu Han Guangwudi portrait", "assets/images/portraits/guangwu.jpg"),
    ("Sima Qian portrait", "Sima Qian painting", "assets/images/portraits/simaqian.jpg"),
    ("Cai Lun portrait", "Cai Lun inventor paper", "assets/images/portraits/cailun.jpg"),
    ("Zhang Qian Zhang Saishi", "Zhang Qian diplomat Han", "assets/images/portraits/zhangqian.jpg"),
    # 文物
    ("Changxin Palace lamp", "Changxin Palace Lantern Hebei", "assets/images/artifacts/changxin-lamp.jpg"),
    ("Jade burial suit Liu Sheng", "Jinlu yuyi Liu Sheng", "assets/images/artifacts/jade-suit.jpg"),
    ("Bronze running horse Wuwei", "Flying Horse of Gansu", "assets/images/artifacts/bronze-horse.jpg"),
    ("Mawangdui T-shaped banner", "Mawangdui banner Lady Dai", "assets/images/artifacts/mawangdui-banner.jpg"),
    ("Plain gauze gown Mawangdui", "Mawangdui plain unlined gauze gown", "assets/images/artifacts/gauze-gown.jpg"),
    ("Jialiang Wang Mang Xin dynasty", "Xin jialiang measuring vessel", "assets/images/artifacts/xin-jialiang.jpg"),
    ("Han dynasty green glaze pottery tower", "Han green-glazed pottery watchtower", "assets/images/artifacts/pottery-tower.jpg"),
    ("Wu Zhu coin Han", "Han dynasty wuzhu coin", "assets/images/artifacts/wuzhu-coin.jpg"),
    ("Han dynasty lacquerware earcup", "Mawangdui lacquer earcup", "assets/images/artifacts/lacquer-earcup.jpg"),
    ("Han dynasty bronze mirror", "Han mirror pattern", "assets/images/artifacts/han-mirror.jpg"),
    ("Wu Liang shrine stone carving", "Wuliangci pictorial stone", "assets/images/artifacts/wuliang-stone.jpg"),
    ("Han dynasty roof tile wadang", "Han dynasty eaves tile inscription", "assets/images/artifacts/han-tile.jpg"),
    # 地图与景观
    ("Han dynasty map 2 AD", "Western Han 2 CE map", "assets/images/maps/han-map-west.jpg"),
    ("Silk Road map Han dynasty", "Silk Road ancient map", "assets/images/maps/silkroad-map.jpg"),
    ("Yumen Pass Han dynasty", "Yumen Pass Great Wall Gansu", "assets/images/maps/yumen-pass.jpg"),
]


def api(params):
    params = dict(params)
    params.update({"format": "json"})
    url = "https://commons.wikimedia.org/w/api.php?" + urllib.parse.urlencode(params)
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=30) as r:
        return json.loads(r.read().decode())


def search(query, limit=8):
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
        if ii.get("mime", "") not in ("image/jpeg", "image/png"):
            continue
        if ii.get("width", 0) < 400:
            continue
        md = ii.get("extmetadata", {})

        def txt(k):
            import re
            v = md.get(k, {}).get("value", "") or ""
            return urllib.parse.unescape(re.sub(r"<[^>]+>", "", v)).strip()

        results.append({
            "title": p["title"],
            "thumb": ii.get("thumburl") or ii.get("url"),
            "orig": ii.get("url"),
            "license": txt("LicenseShortName") or "unknown",
            "artist": txt("Artist")[:80],
        })
    return results


def download(url, dest, retries=2):
    os.makedirs(os.path.dirname(os.path.join(BASE, dest)), exist_ok=True)
    for i in range(retries + 1):
        try:
            req = urllib.request.Request(url, headers=UA)
            with urllib.request.urlopen(req, timeout=45) as r:
                data = r.read()
            if len(data) < 20000:
                raise ValueError("too small: %d bytes" % len(data))
            with open(os.path.join(BASE, dest), "wb") as f:
                f.write(data)
            return True
        except Exception as e:
            if i == retries:
                print("   ! %s" % e)
                return False
            time.sleep(2)


manifest = []
misses = []
for query, alt, dest in TARGETS:
    hit = None
    for q in (query, alt):
        try:
            for r in search(q):
                if download(r["thumb"], dest):
                    hit = (q, r)
                    break
        except Exception as e:
            print("[ERR] search %s: %s" % (q, e))
        if hit:
            break
    if hit:
        q, r = hit
        manifest.append({"dest": dest, "query": q, "file": r["title"],
                         "page": "https://commons.wikimedia.org/wiki/" + urllib.parse.quote(r["title"].replace("File:", "")),
                         "license": r["license"], "artist": r["artist"]})
        print("[ OK ] %-46s %s (%s)" % (dest, r["title"][:44], r["license"]))
    else:
        misses.append((query, dest))
        print("[MISS] %s" % dest)

os.makedirs(os.path.join(BASE, "assets/images"), exist_ok=True)
with open(os.path.join(BASE, "assets/images/manifest.json"), "w", encoding="utf-8") as f:
    json.dump(manifest, f, ensure_ascii=False, indent=2)
print("\n完成: %d 成功 / %d 失败" % (len(manifest), len(misses)))
for q, d in misses:
    print("  待补: %s <- %s" % (d, q))
