#!/usr/bin/env python3
"""第三轮：用 allimages 前缀查询代替搜索，避开限流"""
import json, os, time, urllib.parse, urllib.request

BASE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
UA = {"User-Agent": "SongDynastyStudySite/1.0 (educational, non-commercial)"}

# (前缀列表[任一匹配即可], 保存路径)
TARGETS = [
    (["Along the River During the Qingming Festival (detail of original)"], "assets/images/paintings/qingming-shanghe.jpg"),
    (["Fan Kuan - Travelers Among Mountains and Streams - Google Art Project"], "assets/images/paintings/xishan-xinglv.jpg"),
    (["A Thousand Li of Rivers and Mountains", "Qianli Jiangshan", "千里江山图"], "assets/images/paintings/qianli-jiangshan.jpg"),
    (["万壑松风", "Wanhe Songfeng", "Li Tang - Wan"], "assets/images/paintings/wanhe-songfeng.jpg"),
    (["Liu Songnian", "刘松年"], "assets/images/paintings/liu-songnian.jpg"),
    (["货郎图", "Huolang", "Peddler Li Song", "Li Song - Peddlers"], "assets/images/paintings/huolang.jpg"),
    (["Portrait of Emperor Gaozong", "Song Gaozong", "宋高宗"], "assets/images/portraits/song-gaozong.jpg"),
    (["Song Xiaozong", "宋孝宗", "Emperor Xiaozong"], "assets/images/portraits/song-xiaozong.jpg"),
    (["Ru ware", "汝窑"], "assets/images/artifacts/ru-ware.jpg"),
    (["Jian ware", "建盏", "Jianzhan"], "assets/images/artifacts/jian-ware.jpg"),
    (["Longquan celadon", "龙泉", "Longquan"], "assets/images/artifacts/longquan-celadon.jpg"),
    (["Jun ware", "钧窑", "Jun porcelain"], "assets/images/artifacts/jun-ware.jpg"),
    (["Song map", "Song dynasty map"], "assets/images/maps/song-map.jpg"),
    (["梦溪笔谈", "Dream Pool"], "assets/images/books/mengxi-bitan.jpg"),
    (["资治通鉴", "Zizhi Tongjian"], "assets/images/books/zizhi-tongjian.jpg"),
    (["武经总要", "Wujing"], "assets/images/books/wujing-zongyao.jpg"),
    (["会子", "南宋 纸币", "Huizi"], "assets/images/artifacts/huizi.jpg"),
]

def api(params, retries=4):
    params = dict(params); params["format"] = "json"
    url = "https://commons.wikimedia.org/w/api.php?" + urllib.parse.urlencode(params)
    for i in range(retries):
        try:
            req = urllib.request.Request(url, headers=UA)
            with urllib.request.urlopen(req, timeout=30) as r:
                return json.loads(r.read().decode())
        except Exception:
            time.sleep(3 * (i + 1))
    return {}

def find_files(prefixes):
    out = []
    for prefix in prefixes:
        data = api({"action": "query", "list": "allimages", "aiprefix": prefix,
                    "ailimit": "10", "aiprop": "url|size|mime", "aiurlwidth": "1600"})
        for img in data.get("query", {}).get("allimages", []):
            if img.get("mime") in ("image/jpeg", "image/png") and img.get("size", 0) > 80000:
                out.append({"title": img["title"], "url": img.get("thumburl") or img.get("url")})
        if out:
            break
        time.sleep(1.5)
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
for prefixes, dest in TARGETS:
    if os.path.exists(os.path.join(BASE, dest)):
        print(f"[SKIP] {dest}"); ok.append(dest); continue
    time.sleep(2)
    try:
        files = find_files(prefixes)
        if not files:
            print(f"[MISS] {prefixes[0]}"); fail.append((prefixes, dest)); continue
        done = False
        for f in files[:4]:
            try:
                if download(f["url"], dest):
                    print(f"[ OK ] {dest} <- {f['title']}")
                    ok.append(dest); done = True; break
            except Exception:
                time.sleep(2)
        if not done:
            print(f"[FAIL] {prefixes[0]}"); fail.append((prefixes, dest))
    except Exception as e:
        print(f"[ERR ] {prefixes[0]}: {e}"); fail.append((prefixes, dest))

print(f"\n成功 {len(ok)} / 失败 {len(fail)}")
for p, d in fail:
    print(f"  - {p[0]} -> {d}")
