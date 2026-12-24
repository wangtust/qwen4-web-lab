import json, os, time, urllib.parse, urllib.request, subprocess
API="https://en.wikipedia.org/w/api.php"
UA="us-history-static-site/1.0 (educational; fix pass)"
IMG="assets/images"
def api(url, retries=4):
    d=8.0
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
def raster(name):
    n=name.lower()
    return n.endswith((".jpg",".jpeg",".png"))
targets={
 "declaration":["Declaration of Independence engrossed copy","United States Declaration of Independence document"],
 "constitution":["United States Constitution enrolled copy","Constitution of the United States first page document"],
 "cold-war":["Berlin Airlift 1948 US Air Force","Cold War Iron Curtain Churchill photo"],
}
m=json.load(open("docs/asset-manifest.json"))
by={i["slug"]:i for i in m["items"]}
for slug,queries in targets.items():
    # remove bad file if present
    for bad in ("declaration.pdf","constitution.djvu","cold-war.jpg"):
        if slug=="declaration" and bad=="declaration.pdf": 
            if os.path.exists(os.path.join(IMG,bad)): os.remove(os.path.join(IMG,bad))
        if slug=="constitution" and bad=="constitution.djvu":
            if os.path.exists(os.path.join(IMG,bad)): os.remove(os.path.join(IMG,bad))
        if slug=="cold-war" and bad=="cold-war.jpg":
            if os.path.exists(os.path.join(IMG,bad)): os.remove(os.path.join(IMG,bad))
    done=False
    for q in queries:
        if done: break
        try:
            data=api(API+"?action=query&format=json&list=search&srnamespace=6&srlimit=15&srsearch="+urllib.parse.quote(q))
            titles=[h["title"] for h in data.get("query",{}).get("search",[]) if raster(h["title"])]
            if not titles: 
                time.sleep(4); continue
            time.sleep(4)
            info=api(API+"?action=query&format=json&prop=imageinfo&iiprop=url|extmetadata&titles="+urllib.parse.quote("|".join(titles)))
            for pg in info.get("query",{}).get("pages",{}).values():
                ii=(pg.get("imageinfo") or [{}])[0]; meta=ii.get("extmetadata",{})
                lic=(meta.get("LicenseShortName",{}) or {}).get("value","")
                url=ii.get("url","")
                if is_pd(lic) and url and raster(pg.get("title","")):
                    ext=os.path.splitext(urllib.parse.urlparse(url).path)[1].lower()
                    out=os.path.join(IMG,slug+ext)
                    r=urllib.request.Request(url,headers={"User-Agent":UA})
                    with urllib.request.urlopen(r,timeout=90) as x, open(out,"wb") as f: f.write(x.read())
                    subprocess.run(["sips","--resampleWidth","1400",out],capture_output=True)
                    e=by[slug]; e.update({"file":"assets/images/"+os.path.basename(out),"image_url":url,
                      "license":lic,"file_page":ii.get("descriptionurl",""),"status":"saved","retried":"2026-12-24",
                      "source_url":f"https://commons.wikimedia.org/wiki/{urllib.parse.quote(pg['title'].replace(' ','_'))}",
                      "note":"fixed pass: raster PD only"})
                    print("OK",slug,"<-",pg["title"],lic,flush=True)
                    done=True; break
            time.sleep(4)
        except Exception as ex:
            print("ERR",slug,q,ex,flush=True)
    if not done:
        by[slug]["status"]="unresolved"
        print("UNRESOLVED",slug,flush=True)
json.dump(m,open("docs/asset-manifest.json","w"),ensure_ascii=False,indent=1)
print("saved now:",sum(1 for i in m['items'] if i['status']=='saved'),flush=True)
