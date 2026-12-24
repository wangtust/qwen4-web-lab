#!/usr/bin/env python3
"""带退避重试的元数据抓取：维基文章配图 + Commons 搜索 + 少量条目文本"""
import json, time, urllib.request, urllib.parse, sys

UA = {"User-Agent": "SuiDynastyResearch/1.0 (educational site; one-off research; python-urllib)"}

def api(params, host):
    url = f"https://{host}/w/api.php?" + urllib.parse.urlencode(params)
    last = None
    for attempt in range(5):
        try:
            req = urllib.request.Request(url, headers=UA)
            with urllib.request.urlopen(req, timeout=25) as r:
                return json.loads(r.read().decode())
        except Exception as e:
            last = e
            time.sleep(4 + attempt * 5)
    raise last

def extract(title, kws, maxlen=200, maxn=4):
    try:
        j = api({"action": "query", "prop": "extracts", "explaintext": "1",
                 "format": "json", "redirects": "1", "titles": title}, "zh.wikipedia.org")
        p = list(j["query"]["pages"].values())[0]
        text = p.get("extract", "")
        if not text:
            return {"t": title, "empty": True}
        hits = [x[:maxlen] for x in text.split("\n")
                if len(x.strip()) > 10 and any(k in x for k in kws)][:maxn]
        return {"t": title, "n": len(text), "hits": hits}
    except Exception as e:
        return {"t": title, "err": str(e)[:60]}

out = {}
# --- 1) 维基文章配图（infobox/正文图）---
titles = ["隋文帝", "隋炀帝", "李渊", "陈叔宝", "王通 (隋朝)", "杨素 (隋朝)",
          "赵州桥", "定鼎门", "含嘉仓城遗址", "回洛仓城遗址", "京杭大运河",
          "隋唐大运河", "游春图", "李静训", "切韵", "龙藏寺碑", "董美人墓志",
          "展子虔", "隋长城", "大兴城"]
try:
    j = api({"action": "query", "titles": "|".join(titles), "prop": "pageimages",
             "pithumbsize": "900", "format": "json"}, "zh.wikipedia.org")
    out["pageimages"] = {v["title"]: v.get("thumbnail", {}).get("source", "")
                         for v in j["query"]["pages"].values()}
except Exception as e:
    out["pageimages_err"] = str(e)[:80]
time.sleep(2)

# --- 2) 补抓文本 ---
out["texts"] = [
    extract("江都兵变", ["618", "杨广", "宇文化及", "斐净", "冯小宝", "绞", "花果园"], 210, 6),
    extract("隋与高句丽的战争", ["614", "乙支文德", "斛斯政", "婴阳王", "撤军"], 210, 4),
    extract("隋炀帝墓", ["曹庄", "雷塘", "扬州", "大运河", "世界遗产"], 200, 3),
]
time.sleep(2)

# --- 3) Commons 搜索（退避重试）---
queries = ["隋文帝 画像", "隋炀帝 画像", "王通 画像", "李渊 画像", "陈叔宝 画像",
           "青瓷莲花尊", "智永 千字文", "董美人 墓志", "龙藏寺碑", "开皇五铢",
           "赵州桥 照片", "回洛仓遗址", "兴洛仓遗址", "洛口仓", "京杭大运河 淮安",
           "隋唐大运河 地图", "隋朝 地图 疆域", "隋灭陈形势图", "游春图 展子虔",
           "隋 鎏金 铜 菩萨", "莫高窟 隋代", "李静训 墓", "泰陵 隋文帝",
           "隋炀帝墓 雷塘", "隋唐洛阳城 平面", "隋代 白瓷 双龙柄瓶"]
res = []
for q in queries:
    try:
        j = api({"action": "query", "list": "search", "srsearch": q,
                 "srnamespace": "6", "srlimit": "4", "format": "json"}, "commons.wikimedia.org")
        res.append({"q": q, "hits": [x["title"].replace("File:", "")
                                     for x in j.get("query", {}).get("search", [])]})
    except Exception as e:
        res.append({"q": q, "err": str(e)[:40]})
    time.sleep(1.6)
out["commons"] = res
print(json.dumps(out, ensure_ascii=False))
