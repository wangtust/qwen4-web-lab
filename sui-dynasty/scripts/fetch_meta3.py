#!/usr/bin/env python3
import json, time, urllib.request, urllib.parse
UA = {"User-Agent": "SuiDynastyResearch/1.0 (educational site; one-off research; python-urllib)"}
def api(params, host="commons.wikimedia.org"):
    url = f"https://{host}/w/api.php?" + urllib.parse.urlencode(params)
    last = None
    for a in range(4):
        try:
            req = urllib.request.Request(url, headers=UA)
            with urllib.request.urlopen(req, timeout=25) as r:
                return json.loads(r.read().decode())
        except Exception as e:
            last = e; time.sleep(4 + a * 6)
    raise last
out = {}
FILES = ["File:隋鎏金铜菩萨立像.jpg","File:隋鎏金铜观音菩萨立像.jpg","File:隋泰陵 2024-11-24 01.jpg",
 "File:20251018 Site of Dingding Gate 02.jpg","File:Luoyang at Tang dynasty.jpg",
 "File:大運河.png","File:大运河.png","File:隋滅陳形勢圖.png","File:隋灭陈形势图.png",
 "File:Grand Canal Gongchen Hangzhou.webm","File:Grand Canal of China.png"]
try:
    j = api({"action":"query","titles":"|".join(FILES),"prop":"imageinfo",
             "iiprop":"url|size|extmetadata","iiextmetadatafilter":"LicenseShortName|Artist",
             "iiurlwidth":"1200","format":"json"})
    for p in j["query"]["pages"].values():
        ii = (p.get("imageinfo") or [{}])[0]
        em = ii.get("extmetadata", {})
        out[p["title"]] = {"lic": em.get("LicenseShortName",{}).get("value","?"),
            "artist": (em.get("Artist",{}).get("value","") or "")[:50].replace("\n"," "),
            "w": ii.get("thumbwidth"), "url": ii.get("thumburl","")[:90]}
except Exception as e:
    out["err"] = str(e)[:80]
time.sleep(2)
queries = ["蓮華尊 青瓷","lotus zun","隋五銖","五銖錢","智永 真草千字文","千字文 智永",
 "董美人志","莫高窟 隋代 窟","Dunhuang Sui dynasty cave","李静训 金","Gongchen Bridge 拱宸桥",
 "含嘉仓 16号","兴洛仓 巩义","Sui dynasty 白瓷 天鹅壶","swan pot Sui"]
res = []
for q in queries:
    try:
        j = api({"action":"query","list":"search","srsearch":q,"srnamespace":"6","srlimit":"4","format":"json"})
        res.append({"q":q,"hits":[x["title"].replace("File:","") for x in j.get("query",{}).get("search",[])]})
    except Exception as e:
        res.append({"q":q,"err":str(e)[:40]})
    time.sleep(1.8)
out["search"] = res
print(json.dumps(out, ensure_ascii=False))
