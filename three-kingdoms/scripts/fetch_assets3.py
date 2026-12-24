#!/usr/bin/env python3
"""第三轮：429时改用缩略图；搜索补 洛神赋图/走马楼吴简/朱然漆盘。"""
import json, os, re, sys, time, urllib.parse, urllib.request
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from fetch_assets import api, imageinfo, allowed, search_files, pick, OUT, MANIFEST, UA

def save(title, fname, sub, width=None):
    ii = imageinfo(title)
    if not ii: return False
    em = ii.get("extmetadata", {}) or {}
    lic = (em.get("LicenseShortName", {}) or {}).get("value", "?")
    if not allowed(lic):
        print(f"  reject [{lic}] {title}"); return False
    url = ii.get("url")
    if width or ii.get("size", 0) > 2_500_000:
        j = api({"action": "query", "titles": title, "prop": "imageinfo",
                 "iiprop": "url", "iiurlwidth": width or 1600})
        for p in ((j or {}).get("query", {}) or {}).get("pages", {}).values():
            t = (p.get("imageinfo") or [None])[0]
            if t and t.get("thumburl"): url = t["thumburl"]; break
    dest_dir = os.path.join(OUT, sub); os.makedirs(dest_dir, exist_ok=True)
    dest = os.path.join(dest_dir, fname)
    for attempt in range(3):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA})
            with urllib.request.urlopen(req, timeout=90) as r, open(dest, "wb") as f:
                f.write(r.read())
            manifest = json.load(open(MANIFEST)) if os.path.exists(MANIFEST) else {}
            artist = re.sub(r"<[^>]+>", "", (em.get("Artist", {}) or {}).get("value", "?"))[:90]
            manifest[fname] = {"title": title,
                "page": "https://commons.wikimedia.org/wiki/" + urllib.parse.quote(title.replace("File:", "", 1)),
                "source_url": url, "license": lic, "artist": artist,
                "local": f"assets/images/{sub}/{fname}", "bytes": os.path.getsize(dest)}
            json.dump(manifest, open(MANIFEST, "w"), ensure_ascii=False, indent=1)
            print(f"  OK {fname} <- {title} [{lic}] {os.path.getsize(dest)//1024}KB")
            return True
        except Exception as e:
            print(f"  attempt {attempt+1} fail: {str(e)[:80]}")
            time.sleep(3 * (attempt + 1))
    return False

def find_and_save(terms, fname, sub, must, bonus):
    for term in terms:
        cands = search_files(term)
        print(f"  search '{term}' -> {len(cands)}")
        t = pick(cands, must, bonus)
        if t and save(t, fname, sub): return True
        for c in cands[:3]:
            if save(c, fname, sub): return True
    return False

if __name__ == "__main__":
    print("== 朱然漆盘(缩略图)")
    save("File:贵族生活图漆盘,_2024-01-06.jpg", "zhu-ran-lacquer-pan.jpg", "artifacts", 1200)
    print("== 洛神赋图")
    find_and_save(["洛神赋图", "Lo Shen Fu Tu Gu Kaizhi", "Ku Kai-chih Lo Shen"], "luoshen-fu.jpg", "paintings", ["洛神", "lo shen", "ku"], ["顾恺之", "kau", "song", "宋"])
    print("== 走马楼吴简")
    find_and_save(["走马楼吴简", "Zoumalou Wu slips", "走马楼 简牍"], "zoumalou-wu-slips.jpg", "artifacts", ["zoumalou", "走马楼", "吴简", "wu slips"], ["简", "bamboo", "长沙"])
