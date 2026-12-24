import json, urllib.request, urllib.parse, time, re
TERMS = ["郭店 楚简","银雀山 汉简","侯马 盟书","虎符","round coin Warring States","spade money 布"]
API="https://commons.wikimedia.org/w/api.php"
UA={"User-Agent":"HistorySiteResearch/1.0 (https://example.org; educational project) python-urllib"}
def q(term):
    p={"action":"query","format":"json","generator":"search","gsrsearch":f"filetype:bitmap {term}",
       "gsrnamespace":"6","gsrlimit":"6","prop":"imageinfo","iiprop":"url|size|extmetadata",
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
            if i==2: return [{"err":str(e)[:50]}]
            time.sleep(5)
res={}
for t in TERMS:
    res[t]=q(t); time.sleep(2.5)
# 勾践剑 license
try:
    d=json.load(urllib.request.urlopen(urllib.request.Request(API+"?"+urllib.parse.urlencode(
      {"action":"query","format":"json","titles":"File:20230208 Bronze sword used by King Goujian of Yue 01.jpg|File:Goujian's Sword 2024-06-21.jpg|File:Battle of Changping.png|File:商鞅方升258.jpg|File:商鞅方升 163830.jpg|File:20230208 Chime bells of Marquis Yi of Zeng.jpg|File:015 Warring States Yibi (Ant Nose) Coins, Schjoth p. 96, 1.jpg|File:011 Ming Dao Knife Coin, Yan State, Warring States.jpg|File:Chinese Money 8 - Ban Liang Coin.jpg|File:Bamboo Slips of Qin Dynasty Unearthed from Shuihudi 2013-01.JPG|File:Confucius Portrait, Kongzi (Confucius) Family Mansion, Qufu (1304419565).jpg|File:Warring States Lacquered Coffin, Chu State (10162728495).jpg",
       "prop":"imageinfo","iiprop":"url|size|extmetadata","iiextmetadatafilter":"LicenseShortName|Artist"}),headers=UA),timeout=25))
    for pid,pg in d.get("query",{}).get("pages",{}).items():
        ii=(pg.get("imageinfo") or [{}])[0]; em=ii.get("extmetadata",{})
        res.setdefault("LICENSES",[]).append({"f":pg["title"][5:],"lic":(em.get("LicenseShortName",{}) or {}).get("value","?"),
            "w":ii.get("width"),"h":ii.get("height"),"art":re.sub("<[^>]+>","",(em.get("Artist",{}) or {}).get("value","") or "")[:36],
            "desc_url":ii.get("descriptionurl","")})
except Exception as e:
    res["LICENSES"]=[{"err":str(e)[:80]}]
print(json.dumps(res,ensure_ascii=False))
