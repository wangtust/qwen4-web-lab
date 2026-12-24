import json, urllib.request, urllib.parse, time, re
TERMS = [
 "Zeng Hou Yi bells", "曾侯乙", "Sword of Goujian", "蚁鼻钱", "半两 秦",
 "郭店楚简", "侯马盟书", "银雀山", "虎符 秦", "战国 地图",
 "Warring States 300 BC map", "睡虎地秦简", "刀币 齐", "郢爰",
 "Chu state map", "春秋 列国",
]
API="https://commons.wikimedia.org/w/api.php"
def q(term, tries=2):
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
    res[t]=q(t); time.sleep(2.2)
print(json.dumps(res,ensure_ascii=False))
