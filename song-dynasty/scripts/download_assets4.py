#!/usr/bin/env python3
"""第四轮：重试失败项 + 新目标，加大延迟"""
import json, os, time, urllib.parse, urllib.request

BASE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
UA = {"User-Agent": "SongDynastyStudySite/1.0 (educational, non-commercial)"}

TARGETS = [
    (["Longquan kiln", "Longquan celadon", "celadon Longquan"], "assets/images/artifacts/longquan-celadon.jpg"),
    (["Jun ware", "Jun porcelain"], "assets/images/artifacts/jun-ware.jpg"),
    (["Ge ware"], "assets/images/artifacts/ge-ware.jpg"),
    (["梦溪笔谈"], "assets/images/books/mengxi-bitan.jpg"),
    (["资治通鉴"], "assets/images/books/zizhi-tongjian.jpg"),
    (["武经总要"], "assets/images/books/wujing-zongyao.jpg"),
    (["会子"], "assets/images/artifacts/huizi.jpg"),
    (["货郎", "货郎图", "Peddlers", "货郎儿"], "assets/images/paintings/huolang.jpg"),
    (["Song dynasty (960", "Song dynasty 960", "Song dynasty map"], "assets/images/maps/song-dynasty-map.jpg"),
    (["Southern Song", "南宋"], "assets/images/maps/southern-song.jpg"),
]

def api(params, retries=5):
    params = dict(params); params["format"] = "json"
    url = "https://commons.wikimedia.org/w/api.php?" + urllib.parse.urlencode(params)
    for i in range(retries):
        try:
            req = urllib.request.Request(url, headers=UA)
            with urllib.request.urlopen(req, timeout=40) as r:
                return json.loads(r.read().decode())
        except Exception:
            time.sleep(4 * (i + 1))
    return {}

def find_files(prefixes):
    out = []
    for prefix in prefixes:
        time.sleep(2.5)
        data = api({"action": "query", "list": "allimages", "aiprefix": prefix,
                    "ailimit": "10", "aiprop": "url|size|mime", "aiurlwidth": "1400"})
        for img in data.get("query", {}).get("allimages", []):
            if img.get("mime") in ("image/jpeg", "image/png") and img.get("size", 0) > 80000:
                out.append({"title": img["title"], "url": img.get("thumburl") or img.get("url")})
        if out:
            break
    return out

def download(url, dest):
    path = os.path.join(BASE, dest)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    for attempt in range(3):
        try:
            req = urllib.request.Request(url, headers=UA)
            with urllib.request.urlopen(req, timeout=90) as r:
                data = r.read()
            if len(data) < 20000:
                return False
            with open(path, "wb") as f:
                f.write(data)
            return True
        except Exception:
            time.sleep(5 * (attempt + 1))
    return False

ok, fail = [], []
for prefixes, dest in TARGETS:
    if os.path.exists(os.path.join(BASE, dest)):
        print(f"[SKIP] {dest}"); ok.append(dest); continue
    try:
        files = find_files(prefixes)
        if not files:
            print(f"[MISS] {prefixes[0]}"); fail.append((prefixes[0], dest)); continue
        done = False
        for f in files[:4]:
            if download(f["url"], dest):
                print(f"[ OK ] {dest} <- {f['title']}")
                ok.append(dest); done = True; break
            time.sleep(3)
        if not done:
            print(f"[FAIL] {prefixes[0]}"); fail.append((prefixes[0], dest))
    except Exception as e:
        print(f"[ERR ] {prefixes[0]}: {e}"); fail.append((prefixes[0], dest))

print(f"\n成功 {len(ok)} / 失败 {len(fail)}")
