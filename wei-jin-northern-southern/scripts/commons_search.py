#!/usr/bin/env python3
"""Commons 素材发现：按分类浏览 + 少量检索，输出候选文件名。限速 2.5s/请求。"""
import json, time, urllib.request, urllib.parse, sys

API = "https://commons.wikimedia.org/w/api.php"
UA = {"User-Agent": "WeiJinHistorySiteResearch/1.0 (educational project; contact: local)"}

CATS = [
    "Category:Yungang Grottoes",
    "Category:Longmen Grottoes",
    "Category:Mogao Caves",
    "Category:Maijishan Grottoes",
    "Category:Bingling Temple Grottoes",
    "Category:Tiantishan Grottoes",
    "Category:Admonitions Scroll",
    "Category:Lanting Xu",
    "Category:Seven Sages of the Bamboo Grove",
    "Category:Wang Xizhi",
    "Category:Zu Chongzhi",
    "Category:Qimin yaoshu",
    "Category:Shishuo Xinyu",
    "Category:Northern Wei dynasty",
    "Category:Eastern Jin dynasty",
]
SEARCHES = [
    ("Nymph of the Luo River Gu Kaizhi", "洛神赋图"),
    ("chicken-head ewer", "鸡首壶"),
    ("Xu Xianxiu tomb mural", "徐显秀壁画"),
    ("Northern Qi white marble Buddha statue", "北齐白石佛"),
]

def api(params, tries=3):
    params.update({"format": "json", "action": "query"})
    url = API + "?" + urllib.parse.urlencode(params)
    for i in range(tries):
        try:
            req = urllib.request.Request(url, headers=UA)
            with urllib.request.urlopen(req, timeout=30) as r:
                return json.loads(r.read().decode())
        except urllib.error.HTTPError as e:
            if e.code == 429 and i < tries - 1:
                time.sleep(8 * (i + 1)); continue
            print(f"  !! HTTP {e.code}"); return None
        except Exception as e:
            if i < tries - 1:
                time.sleep(5); continue
            print(f"  !! {e}"); return None

def members(cat):
    d = api({"list": "categorymembers", "cmtitle": cat, "cmtype": "file", "cmlimit": "50"})
    if not d: return []
    return [m["title"] for m in d.get("query", {}).get("categorymembers", [])]

def subcats(cat):
    d = api({"list": "categorymembers", "cmtitle": cat, "cmtype": "subcat", "cmlimit": "20"})
    if not d: return []
    return [m["title"] for m in d.get("query", {}).get("categorymembers", [])]

out = []
for cat in CATS:
    subs = subcats(cat); time.sleep(2.5)
    files = members(cat); time.sleep(2.5)
    print(f"## {cat}  (子分类: {len(subs)})")
    for s in subs[:8]: print(f"   [子] {s.replace('Category:','')}")
    for f in files[:20]:
        print(f"   - {f.replace('File:','')}")
    out.append((cat, subs, files))

for term, note in SEARCHES:
    d = api({"list": "search", "srsearch": f"{term} filetype:bitmap", "srlimit": "6", "srnamespace": "6"})
    time.sleep(2.5)
    print(f"## 检索 {term} [{note}]")
    if d:
        for h in d.get("query", {}).get("search", []):
            print(f"   - {h['title'].replace('File:','')}")
