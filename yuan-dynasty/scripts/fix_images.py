#!/usr/bin/env python3
"""补图：下载萧何梅瓶（CC BY-SA，署名）；试猜朝元图文件名并搜索；移除不可靠文件。"""
import json, re, time, urllib.parse, urllib.request, subprocess, pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
CO = "https://commons.wikimedia.org/w/api.php"
UA = "YuanDynastySiteResearch/1.0 (educational, non-commercial)"

def api(params, tries=5):
    params = dict(params, format="json")
    url = CO + "?" + urllib.parse.urlencode(params)
    for i in range(tries):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA})
            with urllib.request.urlopen(req, timeout=40) as r:
                return json.load(r)
        except Exception as e:
            if getattr(e, "code", None) == 429 or "Too Many" in str(e):
                time.sleep(5 * (i + 1))
            elif i == tries - 1:
                print("API FAIL", e)
                return {}
            else:
                time.sleep(3)
    return {}

def clean(md, k):
    v = (md.get(k) or {}).get("value", "") or ""
    return re.sub(r"<[^>]+>", "", v).strip()

def grab(title, dest_rel):
    data = api({"action": "query", "titles": title,
                "prop": "imageinfo", "iiprop": "url|extmetadata|size|mime", "iiurlwidth": "1280"})
    pages = (data.get("query") or {}).get("pages") or {}
    for p in pages.values():
        if p.get("missing"):
            print("MISSING:", title)
            return None
        ii = (p.get("imageinfo") or [{}])[0]
        if not ii:
            continue
        md = ii.get("extmetadata", {})
        lic = clean(md, "LicenseShortName")
        url = ii.get("thumburl") or ii.get("url")
        dest = ROOT / dest_rel
        dest.parent.mkdir(parents=True, exist_ok=True)
        req = urllib.request.Request(url, headers={"User-Agent": UA})
        with urllib.request.urlopen(req, timeout=90) as r:
            dest.write_bytes(r.read())
        subprocess.run(["magick", str(dest), "-auto-orient", "-resize", "1500x1500>",
                        "-background", "white", "-flatten", "-strip", "-quality", "82",
                        str(dest.with_suffix(".jpg"))], check=True, capture_output=True)
        if dest.suffix != ".jpg" and dest.exists():
            dest.unlink()
        final = dest.with_suffix(".jpg")
        meta = json.loads((ROOT / "data/images.json").read_text(encoding="utf-8"))
        meta[str(final.relative_to(ROOT))] = {
            "source": "commons", "file_page": ii.get("descriptionurl", ""),
            "original_title": p.get("title"), "artist": clean(md, "Artist")[:120],
            "license": lic, "credit": clean(md, "Credit")[:120], "bytes": final.stat().st_size,
        }
        (ROOT / "data/images.json").write_text(json.dumps(meta, ensure_ascii=False, indent=1), encoding="utf-8")
        print(f"OK {final} [{lic}] artist={clean(md,'Artist')[:60]}")
        return p.get("title")
    return None

# 1) 萧何梅瓶
grab("File:Xiao He meiping.jpg", "assets/images/artifacts/meiping.jpg")
time.sleep(2)

# 2) 朝元图：直接猜名 + 搜索
for guess in ["File:Chaoyuantu.jpg", "File:朝元图.jpg", "File:Yongle Palace mural.jpg",
              "File:永乐宫壁画.jpg", "File:Yonglegong Chaoyuan.jpg"]:
    r = grab(guess, "assets/images/paintings/chaoyuan_tmp.jpg")
    if r:
        # 改名
        tmp = ROOT / "assets/images/paintings/chaoyuan_tmp.jpg"
        if tmp.exists():
            tmp.rename(ROOT / "assets/images/paintings/chaoyuan.jpg")
            meta = json.loads((ROOT / "data/images.json").read_text(encoding="utf-8"))
            if "assets/images/paintings/chaoyuan_tmp.jpg" in meta:
                meta["assets/images/paintings/chaoyuan.jpg"] = meta.pop("assets/images/paintings/chaoyuan_tmp.jpg")
                (ROOT / "data/images.json").write_text(json.dumps(meta, ensure_ascii=False, indent=1), encoding="utf-8")
        break
    time.sleep(1.5)
else:
    d = api({"action": "query", "generator": "search", "gsrsearch": "Chaoyuan mural Yongle",
             "gsrnamespace": "6", "gsrlimit": "10", "prop": "imageinfo",
             "iiprop": "extmetadata|url|size"})
    pages = (d.get("query") or {}).get("pages") or {}
    print("SEARCH Chaoyuan mural Yongle:")
    for p in sorted(pages.values(), key=lambda x: x.get("index", 99)):
        ii = (p.get("imageinfo") or [{}])[0]
        md = ii.get("extmetadata", {})
        print("  ", p.get("title"), "[", clean(md, "LicenseShortName"), "]", clean(md, "ImageDescription")[:70])

# 3) 移除不可靠文件
meta = json.loads((ROOT / "data/images.json").read_text(encoding="utf-8"))
for rel in ["assets/images/portraits/mingzong.jpg", "assets/images/portraits/phagspa.jpg"]:
    f = ROOT / rel
    if f.exists():
        f.unlink()
        print("REMOVED", rel)
    meta.pop(rel, None)
(ROOT / "data/images.json").write_text(json.dumps(meta, ensure_ascii=False, indent=1), encoding="utf-8")
print("done")
