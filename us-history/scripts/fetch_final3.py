import json, os, time, urllib.parse, urllib.request, subprocess
API="https://en.wikipedia.org/w/api.php"
UA="us-history-static-site/1.0 (educational; targeted retry)"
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
targets={
 "washington-crossing":"Washington Crossing the DelawareLeutze",
 "declaration":"Declaration of Independence engrossed copy 1776",
 "constitution":"United States Constitution enrolled copy 1787",
}
m=json.load(open("docs/asset-manifest.json"))
by={i["slug"]:i for i in m["items"]}
for slug,q in targets.items():
    try:
        data=api(API+"?action=query&format=json&list=search&srnamespace=6&srlimit=10&srsearch="+urllib.parse.quote(q))
        titles=[h["title"] for h in data.get("query",{}).get("search",[])]
        time.sleep(5)
        info=api(API+"?action=query&format=json&prop=imageinfo&iiprop=url|extmetadata&titles="+urllib.parse.quote("|".join(titles)))
        hit=None
        for pg in info.get("query",{}).get("pages",{}).values():
            ii=(pg.get("imageinfo") or [{}])[0]; meta=ii.get("extmetadata",{})
            lic=(meta.get("LicenseShortName",{}) or {}).get("value","")
            if is_pd(lic) and ii.get("url"):
                hit=(pg["title"],ii["url"],lic,ii.get("descriptionurl","")); break
        if not hit:
            print("NO PD HIT:",slug,flush=True); by[slug]["status"]="unresolved"; continue
        t,url,lic,fp=hit
        ext=os.path.splitext(urllib.parse.urlparse(url).path)[1].lower() or ".jpg"
        out=os.path.join(IMG,slug+ext)
        r=urllib.request.Request(url,headers={"User-Agent":UA})
        with urllib.request.urlopen(r,timeout=90) as x, open(out,"wb") as f: f.write(x.read())
        subprocess.run(["sips","--resampleWidth","1400",out],capture_output=True)
        e=by[slug]; e.update({"file":"assets/images/"+os.path.basename(out),"image_url":url,
          "license":lic,"file_page":fp,"status":"saved","retried":"2026-12-24",
          "source_url":f"https://commons.wikimedia.org/wiki/{urllib.parse.quote(t.replace(' ','_'))}"})
        print("OK",slug,"<-",t,lic,flush=True)
    except Exception as ex:
        print("ERR",slug,ex,flush=True)
    time.sleep(5)
json.dump(m,open("docs/asset-manifest.json","w"),ensure_ascii=False,indent=1)
print("saved now:",sum(1 for i in m['items'] if i['status']=='saved'),flush=True)
