import json, os, time, urllib.parse, urllib.request, subprocess
API="https://en.wikipedia.org/w/api.php"
UA="us-history-static-site/1.0 (educational; maps)"
IMG="assets/images"
def api(url, retries=4):
    d=6.0
    for i in range(retries):
        try:
            r=urllib.request.Request(url, headers={"User-Agent":UA})
            with urllib.request.urlopen(r, timeout=45) as x: return json.loads(x.read().decode())
        except Exception:
            if i<retries-1: time.sleep(d); d*=2.5
            else: raise
def is_pd(l):
    s=(l or "").lower().strip()
    return s in ("pd","cc0") or "public domain" in s or s.startswith("pd-")
def raster(n): return n.lower().endswith((".jpg",".jpeg",".png"))
QUERIES=[
 ("map-louisiana","Louisiana Purchase map 1803 territorial"),
 ("map-texas","Texas annexation map 1845"),
 ("map-oregon","Oregon Country map 1846 boundary"),
 ("map-mexican","Mexican Cession map 1848"),
 ("map-alaska","Alaska purchase map 1867"),
 ("map-growth","United States territorial growth map acquisitions"),
]
m=json.load(open("docs/asset-manifest.json"))
by={i["slug"]:i for i in m["items"]}
for slug,q in QUERIES:
    try:
        data=api(API+"?action=query&format=json&list=search&srnamespace=6&srlimit=12&srsearch="+urllib.parse.quote(q))
        titles=[h["title"] for h in data.get("query",{}).get("search",[]) if raster(h["title"])]
        if not titles:
            print("NONE",slug,flush=True); by[slug]={"slug":slug,"kind":"map","status":"unresolved","accessed":"2026-12-24"}; continue
        time.sleep(4)
        info=api(API+"?action=query&format=json&prop=imageinfo&iiprop=url|extmetadata&titles="+urllib.parse.quote("|".join(titles)))
        hit=None
        for pg in info.get("query",{}).get("pages",{}).values():
            ii=(pg.get("imageinfo") or [{}])[0]; meta=ii.get("extmetadata",{})
            lic=(meta.get("LicenseShortName",{}) or {}).get("value","")
            if is_pd(lic) and ii.get("url") and raster(pg.get("title","")):
                hit=(pg["title"],ii["url"],lic,ii.get("descriptionurl","")); break
        if not hit:
            print("NOPD",slug,flush=True); by[slug]={"slug":slug,"kind":"map","status":"unresolved","accessed":"2026-12-24"}; continue
        t,url,lic,fp=hit
        ext=os.path.splitext(urllib.parse.urlparse(url).path)[1].lower()
        out=os.path.join(IMG,slug+ext)
        r=urllib.request.Request(url,headers={"User-Agent":UA})
        with urllib.request.urlopen(r,timeout=90) as x, open(out,"wb") as x2: x2.write(x.read())
        subprocess.run(["sips","--resampleWidth","1400",out],capture_output=True)
        by[slug]={"slug":slug,"kind":"map","file":"assets/images/"+os.path.basename(out),"image_url":url,
          "license":lic,"file_page":fp,"status":"saved","accessed":"2026-12-24",
          "source_url":f"https://commons.wikimedia.org/wiki/{urllib.parse.quote(t.replace(' ','_'))}"}
        print("OK",slug,"<-",t,lic,flush=True)
    except Exception as ex:
        print("ERR",slug,ex,flush=True)
        by[slug]={"slug":slug,"kind":"map","status":"unresolved","accessed":"2026-12-24"}
    time.sleep(4)
m["items"]=[i for i in m["items"] if i["slug"] not in by] + list(by.values())
json.dump(m,open("docs/asset-manifest.json","w"),ensure_ascii=False,indent=1)
print("maps saved:",sum(1 for k,v in by.items() if v["status"]=="saved"),flush=True)
