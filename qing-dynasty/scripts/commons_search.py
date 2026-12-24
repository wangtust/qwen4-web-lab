#!/usr/bin/env python3
"""在维基共享资源检索候选图片，输出标题/许可/尺寸，便于人工挑选。"""
import json
import sys
import time
import urllib.parse
import urllib.request

UA = {"User-Agent": "QingDynastyStudySite/1.0 (educational; non-commercial; python-urllib)"}


def api(params):
    params = dict(params)
    params.update({"format": "json"})
    url = "https://commons.wikimedia.org/w/api.php?" + urllib.parse.urlencode(params)
    for attempt in range(4):
        try:
            req = urllib.request.Request(url, headers=UA)
            with urllib.request.urlopen(req, timeout=30) as r:
                return json.loads(r.read().decode())
        except urllib.error.HTTPError as e:
            if e.code == 429 and attempt < 3:
                time.sleep(5 * (attempt + 1))
                continue
            raise
    raise RuntimeError("unreachable")


def search(query, limit=10):
    data = api({
        "action": "query",
        "generator": "search",
        "gsrsearch": query,
        "gsrnamespace": "6",
        "gsrlimit": str(limit),
        "prop": "imageinfo",
        "iiprop": "url|size|mime|extmetadata",
    })
    pages = data.get("query", {}).get("pages", {})
    out = []
    for p in pages.values():
        ii = (p.get("imageinfo") or [{}])[0]
        if not ii or ii.get("mime") not in ("image/jpeg", "image/png"):
            continue
        em = ii.get("extmetadata", {})
        lic = em.get("LicenseShortName", {}).get("value", "?")
        artist = em.get("Artist", {}).get("value", "?")[:60]
        out.append((p["title"], lic, f"{ii.get('width')}x{ii.get('height')}", artist))
    for t, lic, dim, artist in out:
        print(f"  {t} | {lic} | {dim} | {artist}")
    if not out:
        print("  (no results)")


if __name__ == "__main__":
    for i, q in enumerate(sys.argv[1:]):
        if i:
            time.sleep(3)
        print(f"\n=== {q} ===", flush=True)
        try:
            search(q)
        except Exception as e:
            print(f"  ERROR: {e}", flush=True)
