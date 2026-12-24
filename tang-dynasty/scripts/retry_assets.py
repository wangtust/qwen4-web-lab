#!/usr/bin/env python3
"""重试/补充下载：按候选标题顺序解析，REST 搜索兜底，429 长退避。"""
import json, os, re, sys, time, urllib.parse, urllib.request

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
UA = {"User-Agent": "TangDynastyStudySite/1.0 (educational; contact: local)"}
API = "https://commons.wikimedia.org/w/api.php"
STRIP = lambda s: re.sub(r"<[^>]+>", "", s or "").strip()  # noqa: E731

# (path, [候选标题], [搜索词], width)
JOBS = [
    ("assets/images/portraits/xuanzong-longji.jpg", ["李隆基像.jpg", "Tang-xuanzong.jpg"], ["Emperor Xuanzong of Tang portrait"], 1280),
    ("assets/images/portraits/suzong.jpg", ["TangSuzong.jpg"], ["Emperor Suzong of Tang portrait"], 500),
    ("assets/images/portraits/dezong.jpg", ["Tang_Dezong.jpg"], ["Emperor Dezong of Tang portrait"], 500),
    ("assets/images/portraits/jingzong.jpg", ["帝鑑図説.Recueil_Historique_des_Principaux_Traits_de_la_Vie_des_Empereurs_Chinois.95帧图.彩绘册页.约18世纪_(唐敬宗)_(cropped).jpg"], ["Tang Jingzong portrait"], 500),
    ("assets/images/portraits/aidi.jpg", [], ["Emperor Ai of Tang portrait"], 500),
    ("assets/images/paintings/daolian-tu.jpg", [], ["Zhang Xuan Daolian Tu court ladies", "Daolian Tu"], 1280),
    ("assets/images/paintings/gaoyi-tu.jpg", [], ["Sun Wei Gao Yi Tu", "Gao Yi Tu painter"], 1280),
    ("assets/images/calligraphy/jiuchengqian.jpg", [], ["Jiucheng Palace Liquan", "Ouyang Xun inscription"], 1920),
    ("assets/images/artifacts/manaobei.jpg", ["Tang Agate Cup (50616899327).jpg"], ["beast head agate cup"], 500),
    ("assets/images/artifacts/wuma-hu.jpg", [], ["Tang silver ewer dancing horse", "silver pot Tang dynasty"], 500),
    ("assets/images/artifacts/mise-ci.jpg", [], ["Mise ware", "secret color celadon"], 500),
    ("assets/images/artifacts/zhaoling.jpg", [], ["Zhao Ling six steeds", "Zhaoling stone"], 1280),
    ("assets/images/dunhuang/mogao.jpg", [], ["Mogao caves Dunhuang", "Dunhuang caves"], 1920, r"159|musicians|paiban|Vishnu|Vimalakirti|Pigment|254"),
    ("assets/images/dunhuang/tang-mural.jpg", ["Mogao Caves, cave 159 musicians.jpg"], ["Dunhuang Tang mural"], 1920),
    ("assets/images/architecture/foguangsi.jpg", ["Foguang temple.jpg"], ["Foguang Temple main hall", "Foguang Si"], 1280, r"Plan|Overlooking|plan"),
    ("assets/images/books/diamond-sutra.jpg", ["Diamond Sutra of 868 AD - The Diamond Sutra (868), frontispiece and text - BL Or. 8210-P.2.jpg"], ["Diamond Sutra 868"], 1920),
    ("assets/images/maps/tang-map.jpg", ["Tang dynasty.PNG"], ["Tang dynasty map"], 1920),
    ("assets/images/maps/changan.jpg", ["Chang'an City in Tang Dynasty (9833496374).jpg"], ["Chang'an Tang dynasty map"], 1920),
]


def api(params, retries=5):
    params = dict(params); params.update({"format": "json", "formatversion": "2"})
    url = API + "?" + urllib.parse.urlencode(params)
    wait = 4.0
    for _ in range(retries):
        try:
            req = urllib.request.Request(url, headers=UA)
            with urllib.request.urlopen(req, timeout=30) as r:
                return json.loads(r.read().decode())
        except urllib.error.HTTPError as e:
            if e.code in (429, 503):
                time.sleep(wait); wait = min(wait * 2, 60); continue
            raise
        except Exception:
            time.sleep(wait); wait = min(wait * 2, 60)
    raise RuntimeError("api fail")


def info_for(title, width):
    std = 1920 if width >= 1600 else (1280 if width >= 900 else 500)
    data = api({"action": "query", "titles": "File:" + title,
                "prop": "imageinfo", "iiprop": "url|extmetadata|size|mime",
                "iiurlwidth": std})
    pages = data.get("query", {}).get("pages", [])
    if not pages or "imageinfo" not in pages[0]:
        return None
    i = pages[0]["imageinfo"][0]; m = i.get("extmetadata", {})
    return {"title": pages[0]["title"], "thumb": i.get("thumburl") or i["url"],
            "license": STRIP((m.get("LicenseShortName") or {}).get("value", "")),
            "artist": STRIP((m.get("Artist") or {}).get("value", ""))[:120],
            "w": i.get("width"), "h": i.get("height"), "mime": i.get("mime", "")}


def rest_titles(q):
    try:
        url = ("https://commons.wikimedia.org/w/rest.php/v1/search/page?q="
               + urllib.parse.quote(q) + "&limit=8")
        req = urllib.request.Request(url, headers=UA)
        with urllib.request.urlopen(req, timeout=20) as r:
            d = json.loads(r.read().decode())
        return [p["title"] for p in d.get("pages", []) if p["title"].lower().endswith((".jpg", ".jpeg", ".png"))]
    except Exception:
        return []


def download(url, dest, retries=4):
    os.makedirs(os.path.dirname(dest), exist_ok=True)
    for i in range(retries):
        try:
            req = urllib.request.Request(url, headers=UA)
            with urllib.request.urlopen(req, timeout=60) as r:
                data = r.read()
            if len(data) < 2048:
                raise RuntimeError("small")
            open(dest, "wb").write(data)
            return len(data)
        except Exception as e:
            print("   retry", i + 1, e, flush=True)
            time.sleep(5 * (i + 1))
    return 0


def main():
    meta_path = os.path.join(ROOT, "data", "images_meta.json")
    meta = {r["path"]: r for r in json.load(open(meta_path, encoding="utf-8"))} if os.path.exists(meta_path) else {}
    for rel, titles, queries, width, *exc in JOBS:
        exclude = re.compile(exc[0]) if exc else None
        dest = os.path.join(ROOT, rel)
        if os.path.exists(dest) and os.path.getsize(dest) > 2048:
            print("= skip", rel, flush=True); continue
        cand = None
        for t in titles:
            try:
                c = info_for(t, width)
            except Exception:
                c = None
            if c and c["mime"] in ("image/jpeg", "image/png") and not (exclude and exclude.search(c["title"])):
                cand = c; break
            time.sleep(1.5)
        if not cand:
            for q in queries:
                for t in rest_titles(q):
                    try:
                        c = info_for(t.replace("File:", ""), width)
                    except Exception:
                        c = None
                    if c and c["mime"] in ("image/jpeg", "image/png") and not (exclude and exclude.search(c["title"])):
                        cand = c; break
                    time.sleep(1.0)
                if cand:
                    break
        if not cand:
            print("-- not found:", rel, flush=True)
            meta[rel] = {"path": rel, "status": "not_found", "queries": queries}
            continue
        size = download(cand["thumb"], dest)
        meta[rel] = {"path": rel, "status": "ok" if size else "download_failed",
                     "commons_file": cand["title"].replace("File:", ""),
                     "commons_page": "https://commons.wikimedia.org/wiki/" + urllib.parse.quote(cand["title"].replace(" ", "_")),
                     "license": cand["license"], "artist": cand["artist"],
                     "original_px": f"{cand['w']}x{cand['h']}",
                     "downloaded_url": cand["thumb"], "bytes": size}
        print(("OK " if size else "FAIL "), size, cand["license"], cand["title"], flush=True)
        time.sleep(3)
    json.dump(list(meta.values()), open(meta_path, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
    ok = sum(1 for r in meta.values() if r["status"] == "ok")
    print(f"done: {ok}/{len(meta)}", flush=True)


if __name__ == "__main__":
    main()
