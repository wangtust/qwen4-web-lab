#!/usr/bin/env python3
"""第二轮：定向分类 + 慢速检索"""
import json, time, urllib.request, urllib.parse

API = "https://commons.wikimedia.org/w/api.php"
UA = {"User-Agent": "WeiJinHistorySiteResearch/1.0 (educational project)"}

def api(params, tries=4):
    params.update({"format": "json", "action": "query"})
    url = API + "?" + urllib.parse.urlencode(params)
    for i in range(tries):
        try:
            req = urllib.request.Request(url, headers=UA)
            with urllib.request.urlopen(req, timeout=30) as r:
                return json.loads(r.read().decode())
        except urllib.error.HTTPError as e:
            if e.code == 429 and i < tries - 1:
                time.sleep(15 * (i + 1)); continue
            print(f"  !! HTTP {e.code} for {params.get('srsearch') or params.get('cmtitle','')}"); return None
        except Exception as e:
            if i < tries - 1:
                time.sleep(8); continue
            print(f"  !! {e}"); return None
    return None

CATS = [
    "Category:Cave 20, Yungang Grottoes",
    "Category:Binyang Grottoes",
    "Category:Cave 96, Mogao Caves",
    "Category:Mogao Caves in art",
]
for cat in CATS:
    d = api({"list": "categorymembers", "cmtitle": cat, "cmtype": "file", "cmlimit": "30"})
    time.sleep(5)
    print(f"## {cat}")
    if d:
        for m in d.get("query", {}).get("categorymembers", []):
            print(f"   - {m['title'].replace('File:','')}")

SEARCHES = [
    "Maijishan grottoes",
    "Bingling temple grottoes",
    "Tiantishan grottoes Wuwei",
    "Lanting Xu calligraphy",
    "Orchid Pavilion Preface",
    "Seven Sages Bamboo Grove painting",
    "Qimin yaoshu book",
    "Shishuo xinyu",
    "Xu Xianxiu",
    "Northern Wei map 5th century",
    "chicken head ewer southern dynasties",
    "Nymph of the Luo River painting",
    "Zu Chongzhi portrait",
    "Wang Xizhi watching geese",
]
for term in SEARCHES:
    d = api({"list": "search", "srsearch": f"{term} filetype:bitmap", "srlimit": "6", "srnamespace": "6"})
    time.sleep(5)
    print(f"## 检索: {term}")
    if d:
        for h in d.get("query", {}).get("search", []):
            print(f"   - {h['title'].replace('File:','')}")
