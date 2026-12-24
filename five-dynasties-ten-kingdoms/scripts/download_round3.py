#!/usr/bin/env python3
"""第三轮：修复 .raw 压缩、补充高价值缺口检索。"""
import json, os, re, subprocess, time, urllib.parse, urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "assets", "images")
API = "https://commons.wikimedia.org/w/api.php"
UA = "WudaiShiguoEdU/1.0 (educational)"
OK_LICENSE = re.compile(r"public domain|CC0|CC[- ]BY", re.I)

TARGETS = [
    ("portraits", "song-taizong", ["Emperor Taizong of Song", "Song Taizong Zhao Guangyi"]),
    ("portraits", "liyu", ["Li Yu (emperor)", "Li Yu emperor Southern Tang"]),
    ("portraits", "chai-rong", ["Emperor Shizong of Later Zhou", "Chai Rong portrait"]),
    ("portraits", "li-cunxu", ["Emperor Zhuangzong of Later Tang", "Li Cunxu portrait"]),
    ("artifacts", "diamond-sutra", ["Diamond Sutra British Library", "Vajracchedika Sutra 868"]),
    ("paintings", "dongyuan", ["Dong Yuan painter", "Dong Yuan Xia Jing"], ),
    ("paintings", "jurran", ["Ju Ran painter", "Ju Ran landscape"]),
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


def compress(src, dst):
    subprocess.run(["magick", src, "-auto-orient", "-resize", "1500x1500>",
                    "-strip", "-quality", "82", "-background", "white", "-flatten", dst], check=True)


def main():
    cpath = os.path.join(OUT, "credits.json")
    credits = json.load(open(cpath, encoding="utf-8"))
    # 修复遗留 .raw
    for c in credits:
        base = c["file"].rsplit(".", 1)[0]
        raw = base + ".raw"
        jpg = base + ".jpg"
        if os.path.exists(raw) and not os.path.exists(jpg):
            try:
                compress(raw, jpg); os.remove(raw)
                print("修复压缩:", c["slug"])
            except Exception as e:
                print("raw 压缩失败", c["slug"], e)
    done = {c["slug"] for c in credits}
    for cat, slug, queries in TARGETS:
        if slug in done: continue
        got = None
        for q in queries:
            cands = fetch(q); time.sleep(1.6)
            if cands and not re.search(r"tao yuan|phylog|lan ying", cands[0]["title"], re.I):
                got = cands[0]; break
        if not got:
            print(f"! {slug}: 未找到"); continue
        os.makedirs(os.path.join(OUT, cat), exist_ok=True)
        tmp = os.path.join(OUT, cat, slug + ".tmp.jpg")
        ok = False
        for i in range(2):
            try:
                req = urllib.request.Request(got["url"], headers={"User-Agent": UA})
                data = urllib.request.urlopen(req, timeout=60).read()
                if len(data) > 8000:
                    open(tmp, "wb").write(data); ok = True; break
            except Exception:
                time.sleep(2)
        if not ok:
            print(f"! {slug}: 下载失败"); continue
        try:
            compress(tmp, os.path.join(ROOT, c_file := f"{cat}/{slug}.jpg") and os.path.join(OUT, cat, slug + ".jpg"))
            os.remove(tmp)
        except Exception as e:
            print("  compress err", slug, e); continue
        credits.append({"slug": slug, "cat": cat, "file": f"assets/images/{cat}/{slug}.jpg",
                        "commons_title": got["title"], "source_page": got["page"],
                        "license": got["license"], "artist": got["artist"]})
        json.dump(credits, open(cpath, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
        print(f"+ {slug}: {got['title'][:64]} [{got['license']}]")
        time.sleep(1.2)
    rows = []
    for c in sorted(credits, key=lambda x: (x["cat"], x["slug"])):
        rows.append(f'<tr><td><code>{c["file"]}</code></td>'
                    f'<td><a href="{c["source_page"]}" rel="noopener" target="_blank">{c["commons_title"]}</a></td>'
                    f'<td>{c["artist"] or "原作者不详"}</td><td>{c["license"]}</td></tr>')
    open(os.path.join(OUT, "credits_table.html"), "w", encoding="utf-8").write("\n".join(rows))
    print(f"共 {len(credits)} 张")


if __name__ == "__main__":
    main()
