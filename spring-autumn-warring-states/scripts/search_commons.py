import json, urllib.request, urllib.parse, time
TERMS = [
 "Warring States map", "春秋地图", "曾侯乙编钟", "Marquis Yi of Zeng bells",
 "商鞅方升", "Shang Yang square sheng", "孔子 画像 吴道子", "Confucius Wu Daozi",
 "楚 漆器 彩绘", "Chu lacquer Warring States", "蚁鼻钱 鬼脸钱", "anti-nose money",
 "秦半两", "Qin banliang", "银雀山 孙膑", "Sun Bin art of war",
 "郭店楚简", "Guodian Chu bamboo", "侯马盟书", "Houma covenant",
 "秦权 诏版", "Qin weight edict", "秦虎符", "Qin tiger tally",
 "战国 纹饰 青铜", "Warring States bronze pattern", "临淄 齐城", "Linzi ancient city",
 "邯郸 战国", "Handan ancient state", "晋侯苏钟", "青铜 盘蛇纹", "战国 铜壶",
]
API="https://commons.wikimedia.org/w/api.php"
def q(term):
    p={"action":"query","format":"json","generator":"search","gsrsearch":f"filetype:bitmap {term}",
       "gsrnamespace":"6","gsrlimit":"4","prop":"imageinfo","iiprop":"url|size|extmetadata","iiextmetadatafilter":"LicenseShortName|Artist|ImageDescription"}
    u=API+"?"+urllib.parse.urlencode(p)
    req=urllib.request.Request(u,headers={"User-Agent":"HistorySiteResearch/1.0 (educational)"})
    with urllib.request.urlopen(req,timeout=20) as r: d=json.load(r)
    out=[]
    for pid,pg in (d.get("query",{}).get("pages",{}) or {}).items():
        ii=(pg.get("imageinfo") or [{}])[0]
        em=ii.get("extmetadata",{})
        lic=(em.get("LicenseShortName",{}) or {}).get("value","?")
        art=(em.get("Artist",{}) or {}).get("value","?")
        import re; art=re.sub("<[^>]+>","",art)[:40]
        desc=re.sub("<[^>]+>","",(em.get("ImageDescription",{}) or {}).get("value","") or "")[:60]
        out.append({"f":pg["title"][5:],"lic":lic,"w":ii.get("width"),"h":ii.get("height"),"url":ii.get("url"),"art":art,"desc":desc})
    return out
res={}
for t in TERMS:
    try: res[t]=q(t)
    except Exception as e: res[t]=[{"err":str(e)[:60]}]
    time.sleep(0.3)
print(json.dumps(res,ensure_ascii=False,indent=None))
