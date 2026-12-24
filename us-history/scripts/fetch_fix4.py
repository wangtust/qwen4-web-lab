#!/usr/bin/env python3
"""One-off: fix declaration/constitution/cold-war images via direct pageimages."""
import json, os, time, urllib.parse, urllib.request, subprocess

API = "https://en.wikipedia.org/w/api.php"
UA = "us-history-static-site/1.0 (educational; fix)"
IMG = "assets/images"
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def api(url, retries=4):
    d = 8.0
    for i in range(retries):
        try:
            r = urllib.request.Request(url, headers={"User-Agent": UA})
            with urllib.request.urlopen(r, timeout=45) as x:
                return json.loads(x.read().decode())
        except Exception:
            if i < retries - 1:
                time.sleep(d); d *= 2.5
            else:
                raise


def is_pd(l):
    s = (l or "").lower().strip()
    return s in ("pd", "cc0") or "public domain" in s or s.startswith("pd-")


def raster(n):
    return n.lower().endswith((".jpg", ".jpeg", ".png"))


CANDIDATES = {
    "declaration": ["United States Declaration of Independence"],
    "constitution": ["United States Constitution"],
    "cold-war": ["Berlin Airlift", "Berlin Blockade", "Cold War"],
}

m = json.load(open(os.path.join(ROOT, "docs", "asset-manifest.json")))
by = {i["slug"]: i for i in m["items"]}

for slug, titles in CANDIDATES.items():
    got = False
    for title in titles:
        if got:
            break
        try:
            data = api(API + "?action=query&format=json&redirects=1&prop=pageimages"
                       "&piprop=original&titles=" + urllib.parse.quote(title.replace(" ", "_")))
            pages = list(data.get("query", {}).get("pages", {}).values())
            orig = next(((p.get("original") or {}).get("source") for p in pages
                         if (p.get("original") or {}).get("source")), None)
            real_title = pages[0].get("title", title) if pages else title
            if not orig or not raster(orig):
                print("skip (no raster orig):", slug, real_title, flush=True)
                time.sleep(4)
                continue
            fname = urllib.parse.unquote(os.path.basename(urllib.parse.urlparse(orig).path))
            time.sleep(4)
            info = api(API + "?action=query&format=json&prop=imageinfo&iiprop=url|extmetadata"
                       "&titles=" + urllib.parse.quote("File:" + fname))
            for pg in info.get("query", {}).get("pages", {}).values():
                ii = (pg.get("imageinfo") or [{}])[0]
                meta = ii.get("extmetadata", {})
                lic = (meta.get("LicenseShortName", {}) or {}).get("value", "")
                if is_pd(lic) and ii.get("url"):
                    ext = os.path.splitext(urllib.parse.urlparse(ii["url"]).path)[1].lower()
                    out = os.path.join(IMG, slug + ext)
                    r = urllib.request.Request(ii["url"], headers={"User-Agent": UA})
                    with urllib.request.urlopen(r, timeout=90) as x, open(out, "wb") as f:
                        f.write(x.read())
                    subprocess.run(["sips", "--resampleWidth", "1400", out], capture_output=True)
                    e = by[slug]
                    e.update({"file": "assets/images/" + os.path.basename(out),
                              "image_url": ii["url"], "license": lic,
                              "file_page": ii.get("descriptionurl", ""),
                              "status": "saved", "retried": "2026-12-24",
                              "source_url": f"https://en.wikipedia.org/wiki/{urllib.parse.quote(real_title.replace(' ', '_'))}",
                              "artist": "", "note": "fixed via pageimages direct"})
                    print("OK", slug, "<-", fname, lic, flush=True)
                    got = True
                    break
            time.sleep(4)
        except Exception as ex:
            print("ERR", slug, title, ex, flush=True)
    if not got:
        by[slug]["status"] = "unresolved"
        print("UNRESOLVED", slug, flush=True)

# clean stale bad files
for bad in ("declaration.pdf", "constitution.djvu", "cold-war.jpg", "declaration.jpg",
            "constitution.jpg", "cold-war.png"):
    p = os.path.join(IMG, bad)
    if os.path.exists(p):
        e = by.get(bad.rsplit(".", 1)[0])
        if e and not os.path.exists(os.path.join(ROOT, e.get("file", ""))):
            os.remove(p)
            print("removed stale", bad, flush=True)

json.dump(m, open(os.path.join(ROOT, "docs", "asset-manifest.json"), "w"),
          ensure_ascii=False, indent=1)
print("saved now:", sum(1 for i in m["items"] if i["status"] == "saved"), flush=True)
