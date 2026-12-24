import json, urllib.request, urllib.parse, time, re
CATS = [
 "Category:Bianzhong of Marquis Yi of Zeng","Category:Marquis Yi of Zeng","Category:Zeng Hou Yi",
 "Category:Ban liang","Category:Qin currency","Category:Ghost face coins","Category:Ant-nose money",
 "Category:Guodian Chu bamboo slips","Category:Houma covenant texts","Category:Tiger tally",
 "Category:Sun Bin's Art of War","Category:Yinqueshan Han tomb bamboo slips","Category:Battle of Changping",
 "Category:Knife money","Category:Spade money","Category:Historical maps of China","Category:Warring States",
 "Category:Qin dynasty coins","Category:Chu state","Category:Lacquered coffin",
]
API="https://commons.wikimedia.org/w/api.php"
UA={"User-Agent":"HistorySiteResearch/1.0 (https://example.org; educational project) python-urllib"}
def get(p):
    u=API+"?"+urllib.parse.urlencode(p)
    req=urllib.request.Request(u,headers=UA)
    with urllib.request.urlopen(req,timeout=25) as r: return json.load(r)
out={}
for c in CATS:
    try:
        d=get({"action":"query","format":"json","list":"categorymembers","cmtitle":c,"cmlimit":"6","cmtype":"file"})
        files=[m["title"] for m in d.get("query",{}).get("categorymembers",[])]
        info=[]
        for f in files[:3]:
            d2=get({"action":"query","format":"json","titles":f,"prop":"imageinfo","iiprop":"url|size|extmetadata","iiextmetadatafilter":"LicenseShortName|Artist"})
            for pid,pg in d2.get("query",{}).get("pages",{}).items():
                ii=(pg.get("imageinfo") or [{}])[0]; em=ii.get("extmetadata",{})
                info.append({"f":f[5:],"lic":(em.get("LicenseShortName",{}) or {}).get("value","?"),
                             "w":ii.get("width"),"h":ii.get("height"),"art":re.sub("<[^>]+>","",(em.get("Artist",{}) or {}).get("value","") or "")[:30]})
            time.sleep(1.0)
        out[c]=info if info else files
    except Exception as e:
        out[c]="ERR "+str(e)[:50]
    time.sleep(1.2)
print(json.dumps(out,ensure_ascii=False))
