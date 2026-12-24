import json, urllib.request, urllib.parse, time, re
TERMS = ["ban liang coin","Guodian bamboo","Yinqueshan","Houma covenant","虎符",
 "Warring States map","Chu gold coin Ying","圜钱","spade money bronze","Qin weight","bronze pattern Warring States"]
API="https://commons.wikimedia.org/w/api.php"
UA={"User-Agent":"HistorySiteResearch/1.0 (https://example.org; educational project) python-urllib"}
def q(term):
    p={"action":"query","format":"json","generator":"search","gsrsearch":f"filetype:bitmap {term}",
       "gsrnamespace":"6","gsrlimit":"5","prop":"imageinfo","iiprop":"url|size|extmetadata",
       "iiextmetadatafilter":"LicenseShortName|Artist"}
    u=API+"?"+urllib.parse.urlencode(p)
    for i in range(3):
        try:
            req=urllib.request.Request(u,headers=UA)
            with urllib.request.urlopen(req,timeout=25) as r: d=json.load(r)
            out=[]
            for pid,pg in (d.get("query",{}).get("pages",{}) or {}).items():
                ii=(pg.get("imageinfo") or [{}])[0]; em=ii.get("extmetadata",{})
                out.append({"f":pg["title"][5:],"lic":(em.get("LicenseShortName",{}) or {}).get("value","?"),
                            "w":ii.get("width"),"h":ii.get("height"),"art":re.sub("<[^>]+>","",(em.get("Artist",{}) or {}).get("value","") or "")[:30]})
            return out
        except Exception as e:
            if "too-busy" in str(e) or "429" in str(e): time.sleep(6)
            elif i==2: return [{"err":str(e)[:50]}]
            else: time.sleep(3)
res={}
for t in TERMS:
    res[t]=q(t); time.sleep(2.0)
print(json.dumps(res,ensure_ascii=False))
