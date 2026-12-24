#!/usr/bin/env python3
"""第二轮：清理错配、补充检索、统一压缩为 jpg、重建版权表。"""
import json, os, re, subprocess, time, urllib.parse, urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "assets", "images")
API = "https://commons.wikimedia.org/w/api.php"
UA = "WudaiShiguoEdU/1.0 (educational)"
OK_LICENSE = re.compile(r"public domain|CC0|CC[- ]BY", re.I)

DROP = ["jurran", "qian-liu", "chenqiao"]

TARGETS = [
    ("portraits", "song-taizu", ["Zhao Kuangyin portrait", "Song Taizu", "宋太祖"]),
    ("portraits", "song-taizong", ["Song Taizong portrait", "宋太宗"]),
    ("portraits", "liyu", ["Li Yu Southern Tang", "李煜 画像", "Li Yu emperor poet"]),
    ("portraits", "chai-rong", ["Chai Rong", "Zhou Shizong portrait", "柴荣"]),
    ("portraits", "li-cunxu", ["Li Cunxu", "李存勖"]),
    ("portraits", "zhu-wen", ["Zhu Wen", "朱温"]),
    ("portraits", "feng-dao", ["Feng Dao portrait", "冯道"]),
    ("portraits", "zhaopu", ["Zhao Pu portrait", "赵普"]),
    ("portraits", "qian-chu", ["Qian Chu", "钱俶", "Qian Hongzuo"]),
    ("artifacts", "diamond-sutra", ["Diamond Sutra 868", "Vajracchedika frontispiece"]),
    ("paintings", "dongyuan", ["Dong Yuan landscape", "董源 夏景", "Dong Yuan Xia Jing"]),
    ("paintings", "jurran", ["Ju Ran landscape", "巨然 秋山", "Ju Ran"]),
    ("dunhuang", "mogao-98", ["Mogao Cave 98", "莫高窟 98窟"]),
    ("artifacts", "shu-shijing", ["蜀石经", "Shu stone classics", "stone classics Chengdu"]),
]


def api(params, tries=4):
    params = dict(params, format="json", action="query")
    url = API + "?" + urllib.parse.urlencode(params)
    for i in range(tries):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA})
            with urllib.request.urlopen(req, timeout=40) as r:
                return json.loads(r.read().decode())
        except urllib.error.HTTPError as e:
            if e.code == 429:
                time.sleep(8 * (i + 1)); continue
            raise
        except Exception:
            time.sleep(3 * (i + 1))
    return {}


def fetch(q):
    d = api({"generator": "search", "gsrsearch": q, "gsrnamespace": "6", "gsrlimit": "6",
             "prop": "imageinfo", "iiprop": "url|size|extmetadata|mime", "iiurlwidth": "1600"})
    out = []
    for p in (d.get("query", {}).get("pages", {}) or {}).values():
        iis = p.get("imageinfo")
        if not iis: continue
        ii = iis[0]
        if ii.get("mime") not in ("image/jpeg", "image/png"): continue
        em = ii.get("extmetadata", {}) or {}
        lic = ((em.get("LicenseShortName") or {}).get("value") or "")
        if not OK_LICENSE.search(lic): continue
        artist = re.sub(r"<[^>]+>", "", (em.get("Artist") or {}).get("value") or "").strip()
        out.append({"title": p.get("title", ""), "url": ii.get("thumburl") or ii.get("url"),
                    "page": ii.get("descriptionurl") or "", "license": lic, "artist": artist[:80],
                    "w": ii.get("thumbwidth") or ii.get("width") or 0})
    out.sort(key=lambda x: -x["w"])
    return out


def download(url, path, tries=2):
    for i in range(tries):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA})
            with urllib.request.urlopen(req, timeout=60) as r:
                data = r.read()
            if len(data) < 8000: return False
            open(path, "wb").write(data); return True
        except Exception:
            time.sleep(2 * (i + 1))
    return False


def main():
    cpath = os.path.join(OUT, "credits.json")
    credits = json.load(open(cpath, encoding="utf-8"))
    # 1) 清理错配
    for slug in DROP:
        for c in list(credits):
            if c["slug"] == slug:
                fp = os.path.join(ROOT, c["file"])
                if os.path.exists(fp): os.remove(fp)
                credits.remove(c)
    json.dump(credits, open(cpath, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print("已清理错配:", DROP)

    # 2) 补搜
    done = {c["slug"] for c in credits}
    for cat, slug, queries in TARGETS:
        if slug in done: continue
        got = None
        for q in queries:
            cands = fetch(q); time.sleep(1.6)
            if cands:
                # 名称含排除词（如 Tao/陶、phylog、Lan Ying）则跳过
                bad = re.search(r"tao yuan|phylog|lan ying|kumquat", cands[0]["title"], re.I)
                if not bad:
                    got = cands[0]; break
        if not got:
            print(f"! {slug}: 未找到"); continue
        os.makedirs(os.path.join(OUT, cat), exist_ok=True)
        raw = os.path.join(OUT, cat, slug + ".raw")
        if not download(got["url"], raw):
            print(f"! {slug}: 下载失败"); continue
        credits.append({"slug": slug, "cat": cat, "file": f"assets/images/{cat}/{slug}.jpg",
                        "commons_title": got["title"], "source_page": got["page"],
                        "license": got["license"], "artist": got["artist"]})
        json.dump(credits, open(cpath, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
        print(f"+ {slug}: {got['title'][:70]} [{got['license']}]")
        time.sleep(1.2)

    # 3) 统一压缩为 jpg（最长边 1500，q82，去元数据）
    for c in credits:
        src = os.path.join(ROOT, c["file"])
        raw = os.path.join(ROOT, c["file"].rsplit(".", 1)[0] + ".raw")
        target = raw if os.path.exists(raw) else src
        if not os.path.exists(target): continue
        try:
            subprocess.run(["magick", target, "-auto-orient", "-resize", "1500x1500>",
                            "-strip", "-quality", "82",
                            "-background", "white", "-flatten", src], check=True)
            if os.path.exists(raw): os.remove(raw)
            if target != src and os.path.exists(target): os.remove(target)
        except Exception as e:
            print("  compress err", c["slug"], e)
    # 删除旧 png（若已转 jpg）
    for c in credits:
        alt = c["file"].rsplit(".", 1)[0] + ".png"
        if os.path.exists(alt): os.remove(alt)

    # 4) 重建版权表
    rows = []
    for c in sorted(credits, key=lambda x: (x["cat"], x["slug"])):
        rows.append(f'<tr><td><code>{c["file"]}</code></td>'
                    f'<td><a href="{c["source_page"]}" rel="noopener" target="_blank">{c["commons_title"]}</a></td>'
                    f'<td>{c["artist"] or "原作者不详"}</td><td>{c["license"]}</td></tr>')
    open(os.path.join(OUT, "credits_table.html"), "w", encoding="utf-8").write("\n".join(rows))
    print(f"共 {len(credits)} 张；压缩与版权表已更新")
    for c in credits:
        print(" ", c["slug"], "|", c["commons_title"][:60])


if __name__ == "__main__":
    main()
