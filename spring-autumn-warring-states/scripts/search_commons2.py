import json, urllib.request, urllib.parse, time, re
TERMS = [
 "Bianzhong of Marquis Yi of Zeng", "Confucius portrait", "ghost face money Chu",
 "ban liang coin Qin", "Sun Bin art of war bamboo", "Guodian Chu manuscripts",
 "Houma盟书 OR Houma covenant", "Warring States period map zh", "Qin hu fu tiger tally",
 "Battle of Changping",
]
API="https://commons.wikimedia.org/w/api.php"
def q(term, tries=3):
    p={"action":"query","format":"json","generator":"search","gsrsearch":f"filetype:bitmap {term}",
       "gsrnamespace":"6","gsrlimit":"5","prop":"imageinfo","iiprop":"url|size|extmetadata",
       "iiextmetadatafilter":"LicenseShortName|Artist"}
    u=API+"?"+urllib.parse.urlencode(p)
    for i in range(tries):
        try:
            req=urllib.request.Request(u,headers={"User-Agent":"HistorySiteResearch/1.0 (https://example.org; educational project) python-urllib"})
            with urllib.request.urlopen(req,timeout=25) as r: d=json.load(r)
            out=[]
            for pid,pg in (d.get("query",{}).get("pages",{}) or {}).items():
                ii=(pg.get("imageinfo") or [{}])[0]
                em=ii.get("extmetadata",{})
                lic=(em.get("LicenseShortName",{}) or {}).get("value","?")
                art=re.sub("<[^>]+>","",(em.get("Artist",{}) or {}).get("value","") or "")[:40]
                out.append({"f":pg["title"][5:],"lic":lic,"w":ii.get("width"),"h":ii.get("height"),"url":ii.get("url"),"art":art})
            return out
        except Exception as e:
            if i==tries-1: return [{"err":str(e)[:60]}]
            time.sleep(4)
res={}
for t in TERMS:
    res[t]=q(t); time.sleep(2.5)
print(json.dumps(res,ensure_ascii=False))
