#!/usr/bin/env python3
"""搜索 Wikimedia Commons 候选图片（限速、只读、输出紧凑）"""
import json, time, urllib.request, urllib.parse

UA = {"User-Agent": "SuiDynastySiteResearch/1.0 (educational; single-user research)"}

def api(params, host="commons.wikimedia.org"):
    url = f"https://{host}/w/api.php?" + urllib.parse.urlencode(params)
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=20) as r:
        return json.loads(r.read().decode())

QUERIES = [
    "隋文帝 画像", "隋炀帝 画像", "王通 文中子", "李渊 唐高祖 画像", "陈叔宝 画像",
    "青瓷莲花尊", "隋 白瓷", "智永 千字文", "董美人墓志", "龙藏寺碑",
    "开皇五铢", "赵州桥", "定鼎门 遗址", "含嘉仓", "回洛仓", "兴洛仓",
    "京杭大运河 扬州", "隋唐大运河 图", "隋朝 疆域 地图", "隋灭陈 形势图",
    "展子虔 游春图", "隋 铜 菩萨 鎏金", "莫高窟 隋 窟", "李静训墓",
    "泰陵 隋文帝", "隋炀帝墓", "隋唐洛阳城 地图", "隋 五足 辟邪? 隋代 陶俑",
]

out = []
for q in QUERIES:
    try:
        j = api({"action": "query", "list": "search", "srsearch": q,
                 "srnamespace": "6", "srlimit": "4", "format": "json"})
        hits = [(x["title"].replace("File:", "")) for x in j.get("query", {}).get("search", [])]
        out.append({"q": q, "hits": hits})
    except Exception as e:
        out.append({"q": q, "err": str(e)[:50]})
    time.sleep(1.1)

print(json.dumps(out, ensure_ascii=False))
