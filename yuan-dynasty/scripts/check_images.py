#!/usr/bin/env python3
"""补查：核验若干图片的文件描述；补搜梅瓶与朝元图。"""
import json, re, time, urllib.parse, urllib.request, pathlib

CO = "https://commons.wikimedia.org/w/api.php"
UA = "YuanDynastySiteResearch/1.0 (educational, non-commercial)"

def api(params, tries=5):
    params = dict(params, format="json")
    url = CO + "?" + urllib.parse.urlencode(params)
    for i in range(tries):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA})
            with urllib.request.urlopen(req, timeout=40) as r:
                return json.load(r)
        except Exception as e:
            code = getattr(e, "code", None)
            if code == 429 or "Too Many" in str(e):
                time.sleep(5 * (i + 1))
            elif i == tries - 1:
                print("API FAIL", e)
                return {}
            else:
                time.sleep(3)
    return {}

def clean(md, k):
    v = (md.get(k) or {}).get("value", "") or ""
    return re.sub(r"<[^>]+>", "", v).strip()[:200]

titles = [
    "File:YuanEmperor Kusala.jpg",
    "File:Möngke Khan.jpg",
    "File:Ariq Böke.jpg",
    "File:TuluiWithQueenSorgaqtani.jpg",
    "File:Chogyal.JPG",
    "File:Marco Polo - costume tartare.jpg",
]
data = api({"action": "query", "titles": "|".join(titles),
            "prop": "imageinfo", "iiprop": "extmetadata|url|size"})
for p in (data.get("query", {}).get("pages") or {}).values():
    ii = (p.get("imageinfo") or [{}])[0]
    md = ii.get("extmetadata", {})
    print("==", p.get("title"))
    print("   lic:", clean(md, "LicenseShortName"), "| artist:", clean(md, "Artist")[:80])
    print("   desc:", clean(md, "ImageDescription")[:180])

for q in ["萧何月下追韩信 梅瓶", "永乐宫 朝元图 壁画", "Yuan blue and white meiping"]:
    time.sleep(2)
    d = api({"action": "query", "generator": "search", "gsrsearch": q,
             "gsrnamespace": "6", "gsrlimit": "8",
             "prop": "imageinfo", "iiprop": "extmetadata|url|size"})
    print("== SEARCH:", q)
    pages = (d.get("query") or {}).get("pages") or {}
    for p in sorted(pages.values(), key=lambda x: x.get("index", 99)):
        ii = (p.get("imageinfo") or [{}])[0]
        md = ii.get("extmetadata", {})
        print("   ", p.get("title"), "[", clean(md, "LicenseShortName"), "]",
              clean(md, "ImageDescription")[:80])
