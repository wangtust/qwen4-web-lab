#!/usr/bin/env python3
"""最终图片下载器：逐一张核验许可（仅保留公有领域 / CC0 / CC BY / CC BY-SA），
从 Wikimedia Commons（或许可自由的 zh.wikipedia 本地文件）下载 1400px 缩略图，
用 ImageMagick 优化为 JPG，并把出处元数据写入 data/images.json。

用法：python3 scripts/download_assets.py
"""
import json, re, subprocess, time, urllib.parse, urllib.request, pathlib, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
CO = "https://commons.wikimedia.org/w/api.php"
ZH = "https://zh.wikipedia.org/w/api.php"
UA = "YuanDynastySiteResearch/1.0 (educational, non-commercial)"
META = ROOT / "data" / "images.json"

FREE_PAT = re.compile(r"public domain|^cc0|^cc by(?!-sa-?4\.0? jp)|^cc by-SA|^cc by-sa|^artwork in china|^PD", re.I)
# 允许：Public domain / CC0 / CC BY / CC BY-SA（需署名，记录之）
ALLOW = ("public domain", "cc0", "cc by", "cc by-sa")

def api(base, params, tries=5):
    params = dict(params, format="json")
    url = base + "?" + urllib.parse.urlencode(params)
    last = None
    for i in range(tries):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA})
            with urllib.request.urlopen(req, timeout=40) as r:
                return json.load(r)
        except Exception as e:
            last = e
            code = getattr(e, "code", None)
            wait = (5 * (i + 1)) if (code == 429 or "Too Many" in str(e)) else (2 + i)
            time.sleep(wait)
    print(f"    API FAIL: {last}")
    return {}

def clean(md, k):
    v = (md.get(k) or {}).get("value", "") or ""
    return re.sub(r"<[^>]+>", "", v).strip()

def fetch_imageinfo(title, base=CO):
    data = api(base, {
        "action": "query", "titles": title,
        "prop": "imageinfo", "iiprop": "url|extmetadata|size|mime",
        "iiurlwidth": "1280",
    })
    pages = (data.get("query") or {}).get("pages") or {}
    for p in pages.values():
        if p.get("missing"):
            return None
        ii = (p.get("imageinfo") or [{}])[0]
        if not ii:
            return None
        md = ii.get("extmetadata", {})
        return {
            "title": p.get("title"), "page": ii.get("descriptionurl", ""),
            "license": clean(md, "LicenseShortName"), "artist": clean(md, "Artist"),
            "credit": clean(md, "Credit"), "desc": clean(md, "ImageDescription"),
            "url": ii.get("url", ""), "thumb": ii.get("thumburl", ""),
            "w": ii.get("width"), "h": ii.get("height"), "mime": ii.get("mime"),
        }
    return None

def search_commons(query, limit=6):
    data = api(CO, {
        "action": "query", "generator": "search", "gsrsearch": query,
        "gsrnamespace": "6", "gsrlimit": str(limit),
        "prop": "imageinfo", "iiprop": "url|extmetadata|size|mime", "iiurlwidth": "1280",
    })
    out = []
    pages = (data.get("query") or {}).get("pages") or {}
    for p in sorted(pages.values(), key=lambda x: x.get("index", 99)):
        ii = (p.get("imageinfo") or [{}])[0]
        md = ii.get("extmetadata", {})
        out.append({
            "title": p.get("title"), "page": ii.get("descriptionurl", ""),
            "license": clean(md, "LicenseShortName"), "artist": clean(md, "Artist"),
            "credit": clean(md, "Credit"), "desc": clean(md, "ImageDescription"),
            "url": ii.get("url", ""), "thumb": ii.get("thumburl", ""),
            "w": ii.get("width"), "h": ii.get("height"), "mime": ii.get("mime"),
        })
    return out

def download(url, dest, tries=4):
    last = None
    for i in range(tries):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA})
            with urllib.request.urlopen(req, timeout=90) as r:
                data = r.read()
            dest.write_bytes(data)
            return len(data)
        except Exception as e:
            last = e
            if getattr(e, "code", None) == 429 or "Too Many" in str(e):
                time.sleep(12 * (i + 1))
            else:
                time.sleep(3)
    raise last

def optimize(path):
    """ImageMagick：限宽 1500、去元数据、转 JPG q82、平整透明底。"""
    try:
        subprocess.run([
            "magick", str(path), "-auto-orient",
            "-resize", "1500x1500>",
            "-background", "white", "-flatten",
            "-strip", "-quality", "82",
            str(path.with_suffix(".jpg")),
        ], check=True, capture_output=True, timeout=120)
        if path.suffix.lower() != ".jpg" and path.exists():
            path.unlink()
        return path.with_suffix(".jpg")
    except Exception as e:
        print(f"    optimize WARN: {e}")
        return path

# (本地相对路径, commons标题或None, zh标题或None, 搜索兜底词或None)
ITEMS = [
    # --- 帝后容（YuanEmperorAlbum 系列，公有领域） ---
    ("assets/images/portraits/genghis.jpg",    "File:YuanEmperorAlbumGenghisPortrait.jpg", None, None),
    ("assets/images/portraits/ogedei.jpg",     "File:YuanEmperorAlbumOgedeiPortrait.jpg", None, None),
    ("assets/images/portraits/kublai.jpg",     "File:YuanEmperorAlbumKhubilaiPortrait.jpg", None, None),
    ("assets/images/portraits/chengzong.jpg",  "File:YuanEmperorAlbumTemurOljeituPortrait.jpg", None, None),
    ("assets/images/portraits/wuzong.jpg",     "File:YuanEmperorAlbumQaishanKulugPortrait.jpg", None, None),
    ("assets/images/portraits/renzong.jpg",    "File:YuanEmperorAlbumAyurbarvadaBuyantuPortrait.jpg", None, None),
    ("assets/images/portraits/wenzong.jpg",    "File:YuanEmperorAlbumTughTemurPortrait.jpg", None, None),
    ("assets/images/portraits/ningzong.jpg",   "File:YuanEmperorAlbumIrinchinbalPortrait.jpg", None, None),
    ("assets/images/portraits/mingzong.jpg",   None, "File:YuanEmperor_Kusala.jpg", "YuanEmperor Mingzong"),
    ("assets/images/portraits/mongke.jpg",     None, "File:Möngke_Khan.jpg", "Mongke Khan portrait"),
    ("assets/images/portraits/ariqboke.jpg",   None, "File:Ariq_Böke.jpg", "Ariq Boke portrait"),
    ("assets/images/portraits/tolui.jpg",      "File:TuluiWithQueenSorgaqtani.jpg", None, None),
    ("assets/images/portraits/hulegu.jpg",     "File:HulaguAndDokuzKathun.JPG", None, None),
    ("assets/images/portraits/qiuchuji.jpg",   "File:丘處機.jpg", None, None),
    ("assets/images/portraits/wentianxiang.jpg", "File:文天祥肖像.jpg", None, None),
    ("assets/images/portraits/phagspa.jpg",    "File:Chogyal.JPG", None, None),
    ("assets/images/portraits/zhaomengfu.jpg", "File:趙魏公小像.jpg", None, None),
    ("assets/images/portraits/marcopolo.jpg",  None, "File:Marco_Polo_-_costume_tartare.jpg", "Marco Polo costume tartare"),
    # --- 绘画 ---
    ("assets/images/paintings/fuchun.jpg",     "File:Dwelling in the Fuchun Mountains (first half).JPG", None, None),
    ("assets/images/paintings/tianchi.jpg",    "File:Huang Gongwang Stone Cliff at Pond of Heaven.jpg", None, None),
    ("assets/images/paintings/sixgentlemen.jpg", "File:Ni Zan - Six Gentlemen.jpg", None, None),
    ("assets/images/paintings/wangmeng.jpg",   "File:Wang Meng The Simple Retreat Yuan dynasty 136x45 cm, ca 1370 Metmuseum N-Y.jpg", None, None),
    ("assets/images/paintings/wuzhen.jpg",     "File:Wu Zhen - Fisherman.jpg", None, None),
    ("assets/images/paintings/bathinghorses.jpg", "File:9c Zhao Mengfu. Bathing Horses. 1312. 28.1 x 155.5 cm Detail of the scroll. Palace Museum, Beijing.jpg", None, None),
    ("assets/images/paintings/chaoyuan.jpg",   None, None, "永乐宫 壁画 朝元"),
    # --- 建筑·遗迹 ---
    ("assets/images/architecture/yonglepalace.jpg", "File:无极之殿.jpg", None, None),
    ("assets/images/architecture/juyunguan.jpg", "File:Juyongguan04.JPG", None, None),
    ("assets/images/architecture/xanadu.jpg",   None, "File:Xanadu_(54565367991).jpg", "Yuan Shangdu ruins"),
    ("assets/images/architecture/sakya.jpg",    "File:TIB-sakya-nordkloster.jpg", None, None),
    ("assets/images/science/observatory.jpg",   "File:1276 AD Yuan Dynasty Gaocheng Astronomical Observatory, Dengfeng, China 06.jpg", None, None),
    # --- 文物·文献·地图 ---
    ("assets/images/artifacts/dayuan_coin.jpg", "File:10 Cash 1310-1311. Dayuan 'Phags-pa script. vz - MA-Shops.jpg", None, None),
    ("assets/images/artifacts/meiping.jpg",    None, None, "Xiao He Han Xin plum vase blue white Yuan"),
    ("assets/images/docs/doue.jpg",            "File:Dou E and Donkey Zhang.jpg", None, None),
    ("assets/images/docs/yuanqu.jpg",          "File:Illustration from the \"One Hundred Plays of the Yuan Dynasty\".jpg", None, None),
    ("assets/images/docs/secret_history.png",  "File:NLC416-08jh007931-82614 元朝秘史.pdf", None, None),
    ("assets/images/docs/xixiangji.jpg",       "File:ChenLaolian.jpg", None, None),
    ("assets/images/maps/jingshi.jpg",         "File:元经世大典地理图.png", None, None),
    ("assets/images/maps/yuan_map.png",        None, "File:Yuan_dynasty_under_Kublai_Khan.png", "Yuan dynasty map Kublai"),
    ("assets/images/maps/mongol_map.png",      None, "File:Mongol_Empire_map_2.gif", "Mongol Empire map"),
    ("assets/images/maps/beiyuan_map.png",     None, "File:Map_of_the_Northern_Yuan.png", "Northern Yuan map"),
    ("assets/images/docs/sishu.jpg",           None, "File:The_Four_Books,_with_a_Collection_of_Comments.jpg", None),
]

def main():
    meta = {}
    if META.exists():
        try:
            meta = json.loads(META.read_text(encoding="utf-8"))
        except Exception:
            meta = {}
    ok = fail = skip = 0
    for rel, co_title, zh_title, search_q in ITEMS:
        dest = ROOT / rel
        dest.parent.mkdir(parents=True, exist_ok=True)
        if dest.exists() and dest.stat().st_size > 8000 and rel in meta:
            print(f"HAVE  {rel}  (已存在，跳过)")
            ok += 1
            continue
        if dest.exists() and dest.stat().st_size > 8000:
            # 文件在但元数据缺失：仍重新登记（重走 API 取元数据）
            pass
        info = None
        src = "commons"
        if co_title:
            info = fetch_imageinfo(co_title)
        if not info and zh_title:
            info = fetch_imageinfo(zh_title, base=ZH)
            src = "zh.wikipedia"
        if not info and search_q:
            cands = search_commons(search_q)
            for c in cands:
                lic = (c.get("license") or "").lower()
                if any(a in lic for a in ALLOW):
                    info = c
                    break
            if info:
                src = "commons(search)"
        if not info:
            print(f"SKIP  {rel}  (未找到)")
            skip += 1
            continue
        lic = info.get("license") or ""
        lic_l = lic.lower()
        if not any(a in lic_l for a in ALLOW):
            print(f"SKIP  {rel}  (许可不自由: {lic})")
            skip += 1
            continue
        url = info.get("thumb") or info.get("url")
        if not url:
            print(f"SKIP  {rel}  (无可用URL)")
            skip += 1
            continue
        try:
            n = download(url, dest)
        except Exception as e:
            print(f"FAIL  {rel}  下载错误 {e}")
            fail += 1
            continue
        final = optimize(dest)
        meta[str(final.relative_to(ROOT))] = {
            "source": src, "file_page": info.get("page", ""),
            "original_title": info.get("title", ""),
            "artist": info.get("artist", "")[:120],
            "license": lic, "credit": (info.get("credit") or "")[:120],
            "bytes": n,
        }
        print(f"OK    {rel}  [{lic}] {info.get('title','')[:60]}")
        ok += 1
        time.sleep(1.6)
    META.write_text(json.dumps(meta, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"\n完成：OK {ok} / SKIP {skip} / FAIL {fail}  -> {META}")

if __name__ == "__main__":
    main()
