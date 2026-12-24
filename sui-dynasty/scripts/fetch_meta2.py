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

FILES = ["File:Sui_Wendi_Tang.jpg","File:Sui_Yangdi_Tang.jpg","File:TangGaozu.jpg",
 "File:隋大儒文中子王通.png","File:Stroll_About_InSpring.jpg",
 "File:Anji_Bridge,_Zhao_County,_2020-09-06_05.jpg","File:大运河.png",
 "File:Grand_Canal_Gongchen_Hangzhou.webm.jpg","File:20240815 Site of Hanjia Granary 01.jpg",
 "File:20240815 Site of Huiluo Granary 04.jpg","File:20251018 Site of Dingding Gate 01.jpg",
 "File:Cheui_Dynasty_581_CE.png","File:隋灭陈形势图.png",
 "File:隋-唐 白瓷缽-Bowl MET DP342509.jpg"]
out = {}
# 1) imageinfo 批量：许可证 + 作者 + 1200px 缩略图
try:
    j = api({"action":"query","titles":"|".join(FILES),"prop":"imageinfo",
             "iiprop":"url|size|extmetadata","iiextmetadatafilter":"LicenseShortName|Artist",
             "iiurlwidth":"1200","format":"json"})
    for p in j["query"]["pages"].values():
        ii = (p.get("imageinfo") or [{}])[0]
        em = ii.get("extmetadata", {})
        out[p["title"]] = {
            "lic": em.get("LicenseShortName",{}).get("value","?"),
            "artist": (em.get("Artist",{}).get("value","") or "")[:60].replace("\n"," "),
            "w": ii.get("thumbwidth"), "h": ii.get("thumbheight"),
            "url": ii.get("thumburl",""),
        }
except Exception as e:
    out["err"] = str(e)[:80]
time.sleep(2)
# 2) 补搜
queries = ["莲花尊","五铢钱 隋","董美人","智永","鎏金 铜 菩萨 隋","莫高窟 隋",
           "李静训","泰陵 隋","隋唐洛阳城","Sui dynasty coin","gilded bronze bodhisattva Sui",
           "Mogao cave Sui","Anji bridge","Hanjia granary","Grand Canal Huai'an 淮安"]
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
