#!/usr/bin/env python3
"""第二轮补图：洛神赋图 / 走马楼吴简 / 朱然漆盘 / 曹操像(换)。"""
import json, os, re, sys, time, urllib.parse, urllib.request
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from fetch_assets import api, imageinfo, wiki_title, allowed, BASE, OUT, MANIFEST, UA

def thumb(title, width=1600):
    j = api({"action": "query", "titles": title, "prop": "imageinfo",
             "iiprop": "url", "iiurlwidth": width})
    for p in ((j or {}).get("query", {}) or {}).get("pages", {}).values():
        t = (p.get("imageinfo") or [None])[0]
        if t and t.get("thumburl"): return t["thumburl"]
    return None

def try_titles(cands, fname, sub):
    for title in cands:
        if not title: continue
        ii = imageinfo(title)
        if not ii: continue
        em = ii.get("extmetadata", {}) or {}
        lic = (em.get("LicenseShortName", {}) or {}).get("value", "?")
        if not allowed(lic):
            print(f"  reject {title} [{lic}]"); continue
        url = ii.get("url")
        if ii.get("size", 0) > 2_500_000: url = thumb(title) or url
        dest_dir = os.path.join(OUT, sub); os.makedirs(dest_dir, exist_ok=True)
        dest = os.path.join(dest_dir, fname)
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA})
            with urllib.request.urlopen(req, timeout=90) as r, open(dest, "wb") as f:
                f.write(r.read())
            artist = re.sub(r"<[^>]+>", "", (em.get("Artist", {}) or {}).get("value", "?"))[:90]
            manifest = json.load(open(MANIFEST)) if os.path.exists(MANIFEST) else {}
            manifest[fname] = {"title": title,
                "page": "https://commons.wikimedia.org/wiki/" + urllib.parse.quote(title.replace("File:", "", 1)),
                "source_url": url, "license": lic, "artist": artist,
                "local": f"assets/images/{sub}/{fname}", "bytes": os.path.getsize(dest)}
            json.dump(manifest, open(MANIFEST, "w"), ensure_ascii=False, indent=1)
            print(f"  OK {fname} <- {title} [{lic}]")
            return True
        except Exception as e:
            print(f"  dl fail {title}: {e}")
        time.sleep(1)
    return False

# 候选顺序：先精确标题，再维基主图兜底
jobs = [
    ("luoshen-fu.jpg", "paintings",
     ["File:洛神赋图（顾恺之）.jpg", "File:顾恺之 洛神赋图.jpg",
      "File:Gu Kaizhi - Lo Shen Fu Tu (partial).jpg",
      "File:洛神赋图 宋摹本.jpg", "File:Admonitions Scroll (1).jpg"],
     "洛神赋图"),
    ("zoumalou-wu-slips.jpg", "artifacts",
     ["File:走马楼吴简.jpg", "File:Zoumalou Wu Slips.jpg",
      "File:长沙走马楼吴简.jpg", "File:走马楼出土吴简.jpg"],
     "走马楼吴简"),
    ("zhu-ran-lacquer-pan.jpg", "artifacts",
     ["File:朱然墓出土贵族生活图漆盘.jpg", "File:Zhu Ran tomb lacquerware.jpg",
      "File:彩绘人物故事漆屏.jpg"],
     "朱然墓出土贵族生活图漆盘"),
    ("cao-cao-portrait.jpg", "portraits",
     ["File:Cao Cao (2).jpg", "File:曹操像.jpg", "File:魏武帝曹操像.jpg",
      "File:Cao Cao portrait.jpg"],
     "曹操"),
]

if __name__ == "__main__":
    for fname, sub, cands, wiki in jobs:
        print(f"== {fname}")
        if try_titles(cands, fname, sub): continue
        t = wiki_title(wiki)
        print(f"  wiki[{wiki}] -> {t}")
        if t: try_titles([t], fname, sub)
