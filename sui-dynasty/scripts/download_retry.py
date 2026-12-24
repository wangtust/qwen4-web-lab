#!/usr/bin/env python3
import json, os, subprocess, sys, time, urllib.request, urllib.parse, re
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from download_assets import ROOT, API, UA, IMAGES, download, optimize

def api(params):
    url = API + urllib.parse.urlencode(params)
    last = None
    for a in range(6):
        try:
            req = urllib.request.Request(url, headers=UA)
            with urllib.request.urlopen(req, timeout=30) as r:
                return json.loads(r.read().decode())
        except Exception as e:
            last = e
            time.sleep(6 + a * 6)
    raise last

FAILED = ["portraits/sui-yangdi.jpg", "portraits/wang-tong.jpg", "art/zhiyong-qianziwen.jpg",
          "ruins/hanjia-granary.jpg", "ruins/huiluo-granary.jpg", "ruins/dingding-gate.jpg",
          "maps/sui-tang-canal.png", "maps/sui-mie-chen.png", "maps/luoyang-tang.jpg"]
by_rel = {rel: (src, title, ah, lh) for src, rel, title, ah, lh in IMAGES}
records = []
for rel in FAILED:
    src, title, ah, lh = by_rel[rel]
    try:
        j = api({"action": "query", "titles": src, "prop": "imageinfo",
                 "iiprop": "url|size|extmetadata", "iiextmetadatafilter": "Artist|LicenseShortName",
                 "iiurlwidth": "1280", "format": "json"})
        p = list(j["query"]["pages"].values())[0]
        ii = (p.get("imageinfo") or [{}])[0]
        em = ii.get("extmetadata", {})
        artist = re.sub(r"<[^>]+>", "", str(em.get("Artist", {}).get("value", "") or "")).strip()[:80]
        lic = em.get("LicenseShortName", {}).get("value", "")
        url = ii.get("thumburl") or ii.get("url")
        dest = os.path.join(ROOT, "assets/images", rel)
        if url and download(url, dest):
            optimize(dest)
            print(f"[OK] {rel} ({os.path.getsize(dest)//1024} KB) {lic}")
            records.append({"file": rel, "title": title, "source_file": src,
                            "artist": artist or ah, "license": lic or lh,
                            "page": "https://commons.wikimedia.org/wiki/" + urllib.parse.quote(src.replace(" ", "_")),
                            "usage_note": "仅用于非商业历史学习网站"})
        else:
            print(f"[失败] {rel}", file=sys.stderr)
    except Exception as e:
        print(f"[错误] {rel}: {str(e)[:70]}", file=sys.stderr)
    time.sleep(3.5)

# 合并进 data/images.json
pf = os.path.join(ROOT, "data/images.json")
old = json.load(open(pf, encoding="utf-8")) if os.path.exists(pf) else []
old = [r for r in old if r["file"] not in FAILED]
old.extend(records)
json.dump(old, open(pf, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print(f"合并后 {len(old)} 条记录")
