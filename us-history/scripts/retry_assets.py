#!/usr/bin/env python3
"""Retry failed asset fetches.

- Items that failed with HTTP 429: re-download directly from the recorded URL
  (license already verified as PD).
- Items skipped for license or with no lead image: search Wikimedia Commons
  for a public-domain/CC0 alternative and download the first acceptable one.
Updates docs/asset-manifest.json in place.
"""
import json
import os
import re
import subprocess
import time
import urllib.parse
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
IMG_DIR = os.path.join(ROOT, "assets", "images")
MANIFEST_PATH = os.path.join(ROOT, "docs", "asset-manifest.json")
ACCESSED = "2026-12-24"
UA = "us-history-static-site/1.0 (educational; retry pass; python-urllib)"
API = "https://en.wikipedia.org/w/api.php"


def api_get(url, retries=5):
    delay = 6.0
    for attempt in range(retries):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA})
            with urllib.request.urlopen(req, timeout=45) as r:
                return json.loads(r.read().decode("utf-8"))
        except urllib.error.HTTPError as e:
            if e.code == 429 and attempt < retries - 1:
                time.sleep(delay); delay *= 3; continue
            raise
        except Exception:
            if attempt < retries - 1:
                time.sleep(delay); delay *= 2; continue
            raise
    return {}


def is_pd(lic):
    if not lic:
        return False
    s = lic.lower().strip()
    return s in ("pd", "cc0") or "public domain" in s or s.startswith("pd-")


def optimize(path):
    try:
        out = subprocess.run(["sips", "-g", "pixelWidth", path],
                             capture_output=True, text=True, timeout=30)
        m = re.search(r"pixelWidth:\s*(\d+)", out.stdout)
        if m and int(m.group(1)) > 1400:
            subprocess.run(["sips", "--resampleWidth", "1400", path],
                           capture_output=True, timeout=90)
    except Exception:
        pass


def download(url, slug):
    ext = os.path.splitext(urllib.parse.urlparse(url).path)[1].lower()
    if ext not in (".jpg", ".jpeg", ".png"):
        ext = ".jpg"
    out = os.path.join(IMG_DIR, slug + ext)
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=90) as r, open(out, "wb") as f:
        f.write(r.read())
    optimize(out)
    return "assets/images/" + os.path.basename(out)


def search_pd_file(query):
    """Return (filename, image_url, license, artist) of first PD/CC0 hit."""
    data = api_get(API + "?action=query&format=json&list=search&srnamespace=6"
                   "&srlimit=12&srsearch=" + urllib.parse.quote(query))
    titles = [h["title"] for h in data.get("query", {}).get("search", [])]
    if not titles:
        return None
    time.sleep(4.0)
    info = api_get(API + "?action=query&format=json&prop=imageinfo"
                   "&iiprop=url|extmetadata&titles=" +
                   urllib.parse.quote("|".join(titles)))
    for page in info.get("query", {}).get("pages", {}).values():
        ii = (page.get("imageinfo") or [{}])[0]
        meta = ii.get("extmetadata", {})
        lic = (meta.get("LicenseShortName", {}) or {}).get("value", "")
        if is_pd(lic) and ii.get("url"):
            artist = re.sub(r"<[^>]+>", "",
                            (meta.get("Artist", {}) or {}).get("value", "")).strip()
            return (page.get("title", "").replace("File:", "", 1),
                    ii["url"], lic, artist[:160], ii.get("descriptionurl", ""))
    return None


def main():
    m = json.load(open(MANIFEST_PATH, encoding="utf-8"))
    items = m["items"]
    by_slug = {i["slug"]: i for i in items}
    os.makedirs(IMG_DIR, exist_ok=True)

    queries = {
        "franklin-d-roosevelt": "Franklin D. Roosevelt portrait",
        "cahokia": "Cahokia Mounds",
        "louisiana-purchase": "Louisiana Purchase map 1803",
        "emancipation": "Emancipation Proclamation document",
        "cold-war": "Iron Curtain Churchill portrait",
        "berlin-wall": "Berlin Wall 1989",
        "mount-rushmore": "Mount Rushmore",
        "washington-crossing": "Washington Crossing the Delaware painting",
        "declaration": "Declaration of Independence engrossed copy",
        "constitution": "United States Constitution document",
    }

    for slug, entry in by_slug.items():
        st = entry.get("status", "")
        if st == "saved":
            continue
        if st.startswith("error"):
            # license already known PD; just re-download
            try:
                f = entry["image_url"]
                entry["file"] = download(f, slug)
                entry["status"] = "saved"
                entry["retried"] = ACCESSED
                print("[retry-ok]", slug, flush=True)
                time.sleep(6.0)
                continue
            except Exception as e:
                print("[retry-fail]", slug, e, flush=True)
                time.sleep(6.0)
                continue
        # license-skipped / no-lead: try Commons search
        q = queries.get(slug, entry.get("wikipedia_page", slug))
        try:
            hit = search_pd_file(q)
            time.sleep(5.0)
            if hit:
                fname, url, lic, artist, pageurl = hit
                entry.update({
                    "file": download(url, slug),
                    "image_url": url, "license": lic, "artist": artist,
                    "file_page": pageurl,
                    "source_url": f"https://commons.wikimedia.org/wiki/{urllib.parse.quote(fname.replace(' ', '_'))}",
                    "status": "saved", "retried": ACCESSED,
                    "note": "found via Commons search after license/no-lead failure",
                })
                print("[search-ok]", slug, "<-", fname, lic, flush=True)
            else:
                entry["status"] = "unresolved"
                print("[search-none]", slug, flush=True)
        except Exception as e:
            entry["status"] = f"error: {e}"
            print("[search-err]", slug, e, flush=True)
        time.sleep(4.0)

    saved = sum(1 for i in items if i["status"] == "saved")
    m["saved"] = saved
    json.dump(m, open(MANIFEST_PATH, "w", encoding="utf-8"),
              ensure_ascii=False, indent=1)
    print(f"\nDone: {saved} total saved")


if __name__ == "__main__":
    main()
