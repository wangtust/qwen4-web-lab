#!/usr/bin/env python3
"""从维基共享资源检索并下载公有领域/开放许可素材。
用法: python3 scripts/fetch_assets.py
- 每个词条先在 Commons 搜索（繁忙则自动重试退避）；
- 搜索失败时以中文维基条目主图兜底（pageimages -> Commons imageinfo）；
- 仅接受公有领域 / CC0 / CC-BY 系许可，其余自动拒绝；
- 下载结果与许可信息记录到 docs/image-manifest.json。
"""
import json, os, re, sys, time, urllib.parse, urllib.request

BASE = "https://commons.wikimedia.org/w/api.php"
WIKI = "https://zh.wikipedia.org/w/api.php"
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "assets", "images")
MANIFEST = os.path.join(ROOT, "docs", "image-manifest.json")
UA = "ThreeKingdomsHistorySite/1.0 (educational project)"

# (Commons检索词, 子目录, 输出文件名, 标题必含词, 加分词, 维基兜底条目)
QUERIES = [
    ("Gu Kaizhi Admonitions Scroll", "paintings", "admonitions-scroll.jpg",
     ["admonitions", "女史箴"], ["gu kaizhi", "tang"], "女史箴图"),
    ("洛神赋图 顾恺之", "paintings", "luoshen-fu.jpg",
     ["洛神"], ["顾恺之", "lo shen", "kau chee"], "洛神赋图"),
    ("Five Stars Rise in the East benefit China brocade armband", "artifacts",
     "wuxing-china-brocade.jpg",
     ["brocade", "锦", "five stars", "护臂", "护膊"], ["armband", "han", "niya", "尼雅"], "五星出东方利中国"),
    ("Zhu Ran lacquerware Ma'anshan", "artifacts", "zhu-ran-lacquer.jpg",
     ["zhu ran", "朱然"], ["lacquer", "漆", "pan", "案"], "朱然墓"),
    ("Cao Cao Gaoling Anyang tomb", "artifacts", "caocao-gaoling.jpg",
     ["cao cao", "曹操", "gaoling", "高陵"], ["mausoleum", "陵", "anyang", "安阳"], "曹操高陵"),
    ("Zoumalou Wu slips Changsha", "artifacts", "zoumalou-wu-slips.jpg",
     ["zoumalou", "走马楼", "wu slips", "吴简", "wu jiandu"], ["bamboo", "简", "井"], "长沙走马楼吴简"),
    ("Han dynasty green glaze pottery tower mingqi", "artifacts", "han-tower-mingqi.jpg",
     ["tower", "楼"], ["han", "green", "glaze", "绿釉", "东汉"], None),
    ("Sanguozhi Records of Three Kingdoms book ancient", "books",
     "sanguozhi-book.jpg",
     ["sanguozhi", "三国志", "chen shou", "陳寿"], ["book", "卷", "siku", "四庫"], "三国志"),
    ("Zhuge Liang portrait painting", "portraits", "zhuge-liang.jpg",
     ["zhuge", "諸葛", "zhugeliang", "诸葛亮"], ["portrait", "画像", "像"], "诸葛亮"),
    ("Cao Cao portrait", "portraits", "cao-cao-portrait.jpg",
     ["cao cao", "曹操"], ["portrait", "画像"], "曹操"),
]

def api(params, tries=4, base=BASE):
    q = dict(params); q["format"] = "json"
    url = base + "?" + urllib.parse.urlencode(q)
    for i in range(tries):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA})
            with urllib.request.urlopen(req, timeout=30) as r:
                j = json.loads(r.read().decode())
            if isinstance(j, dict) and "error" in j:
                raise RuntimeError(str(j.get("error", {}).get("code", ""))[:48])
            return j
        except Exception as e:
            sys.stderr.write(f"  retry {i+1}: {e}\n")
            time.sleep(3 * (i + 1))
    return None

def search_files(term):
    j = api({"action": "query", "list": "search", "srsearch": term,
             "srnamespace": 6, "srlimit": 10})
    if not j: return []
    return [x["title"] for x in (j.get("query", {}) or {}).get("search", [])]

def pick(cands, must, bonus):
    best, score = None, -1
    for t in cands:
        tl = t.lower()
        if not any(k.lower() in tl for k in must): continue
        s = 1 + sum(2 for b in bonus if b.lower() in tl)
        if not re.search(r"\.(jpg|jpeg|png)$", tl): s -= 6
        if s > score: best, score = t, s
    return best

def imageinfo(title):
    j = api({"action": "query", "titles": title, "prop": "imageinfo",
             "iiprop": "url|mime|size|extmetadata",
             "iiextmetadatafilter": "LicenseShortName|Artist|DateTimeOriginal"})
    for p in ((j or {}).get("query", {}) or {}).get("pages", {}).values():
        ii = (p.get("imageinfo") or [None])[0]
        if ii: return ii
    return None

def wiki_title(article):
    j = api({"action": "query", "titles": article, "prop": "pageimages",
             "piprop": "name", "redirects": 1}, base=WIKI)
    if not j: return None
    for p in ((j.get("query", {}) or {}).get("pages", {}) or {}).values():
        if p.get("pageimage"): return "File:" + p["pageimage"]
    return None

def allowed(lic):
    l = (lic or "").upper()
    return ("PD" in l or "CC0" in l or "PUBLIC DOMAIN" in l
            or "CC BY" in l) and "NON" not in l and "NC" not in l

def main():
    manifest = {}
    if os.path.exists(MANIFEST):
        manifest = json.load(open(MANIFEST))
    for term, sub, fname, must, bonus, wiki in QUERIES:
        if fname in manifest and manifest[fname].get("local"):
            print(f"skip {fname}"); continue
        cands = search_files(term)
        print(f"[{term[:40]}] cands={len(cands)}")
        title = pick(cands, must, bonus)
        if not title and wiki:
            title = wiki_title(wiki)
            print(f"  fallback wiki[{wiki}] -> {title}")
        if not title:
            print("  no match, skipped"); continue
        ii = imageinfo(title)
        if not ii:
            print(f"  imageinfo failed: {title}"); continue
        em = ii.get("extmetadata", {}) or {}
        lic = (em.get("LicenseShortName", {}) or {}).get("value", "?")
        artist = re.sub(r"<[^>]+>", "", (em.get("Artist", {}) or {}).get("value", "?"))[:90]
        if not allowed(lic):
            print(f"  REJECT {fname}: license={lic}"); continue
        url = ii.get("url")
        if ii.get("size", 0) > 2_500_000:
            j = api({"action": "query", "titles": title, "prop": "imageinfo",
                     "iiprop": "url", "iiurlwidth": 1600})
            for p in ((j or {}).get("query", {}) or {}).get("pages", {}).values():
                t = (p.get("imageinfo") or [None])[0]
                if t and t.get("thumburl"): url = t["thumburl"]
        dest_dir = os.path.join(OUT, sub); os.makedirs(dest_dir, exist_ok=True)
        dest = os.path.join(dest_dir, fname)
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA})
            with urllib.request.urlopen(req, timeout=90) as r, open(dest, "wb") as f:
                f.write(r.read())
            kb = os.path.getsize(dest) // 1024
            manifest[fname] = {"title": title,
                "page": "https://commons.wikimedia.org/wiki/" + urllib.parse.quote(title.replace("File:", "", 1)),
                "source_url": url, "license": lic, "artist": artist,
                "local": f"assets/images/{sub}/{fname}", "bytes": kb * 1024}
            print(f"  OK {fname} <- {title} [{lic}] {kb}KB")
        except Exception as e:
            print(f"  download failed: {e}")
        time.sleep(1)
    os.makedirs(os.path.dirname(MANIFEST), exist_ok=True)
    json.dump(manifest, open(MANIFEST, "w"), ensure_ascii=False, indent=1)
    print("manifest:", len(manifest), "entries")

if __name__ == "__main__":
    main()
