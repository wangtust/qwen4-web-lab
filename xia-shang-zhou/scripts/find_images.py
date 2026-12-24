#!/usr/bin/env python3
"""检索候选图片（curl 版，规避 urllib TLS 问题）。"""
import json
import re
import subprocess
import time

HEADERS = ["-A", "XiaShangZhouSite/1.0 (educational project)"]
WIKI_API = "https://zh.wikipedia.org/w/api.php"
COMMONS_API = "https://commons.wikimedia.org/w/api.php"

PAGES = [
    "二里头遗址", "二里头文化", "殷墟", "妇好墓", "妇好", "甲骨文", "后母戊鼎",
    "四羊方尊", "利簋", "何尊", "毛公鼎", "大盂鼎", "周原遗址", "郑州商城",
    "偃师商城", "陶寺遗址", "晋侯苏钟", "九鼎", "周公旦", "周幽王", "国人暴动",
    "青铜器", "兽面纹", "绿松石龙形器", "琉璃河遗址", "周厉王", "周原",
    "武丁", "盘庚", "虎食人卣", "妇好鸮尊", "三星堆青铜纵目面具", "西周",
    "周昭王", "周穆王", "共国", "召康公", "秦公镈", "颂鼎", "逨盘", "虢季子白盘",
]
SEARCHES = [
    "二里头", "殷墟 宫殿", "后母戊", "四羊方尊", "利簋", "何尊", "毛公鼎",
    "大盂鼎", "甲骨 殷墟", "妇好 青铜", "晋侯 尊", "陶寺 盘", "郑州商城",
    "偃师商城", "周原 青铜", "丰镐", "王城岗", "新砦", "虎食人卣",
    "绿松石 二里头", "铜牌饰", "兽面纹 青铜", "三联甗", "铜钺",
]


def fetch(base, params, retries=4):
    q = "&".join(f"{k}={urllib_quote(v)}" for k, v in params.items())
    url = f"{base}?{q}"
    for i in range(retries):
        r = subprocess.run(["curl", "-s", "--max-time", "40", *HEADERS, url],
                           capture_output=True, text=True)
        if r.returncode == 0 and r.stdout.strip().startswith("{"):
            try:
                return json.loads(r.stdout)
            except Exception:  # noqa: BLE001
                pass
        time.sleep(5 * (i + 1))
    return {}


def urllib_quote(v):
    from urllib.parse import quote
    return quote(str(v), safe="")


def main():
    page_files = {}
    for i in range(0, len(PAGES), 20):
        chunk = PAGES[i:i + 20]
        d = fetch(WIKI_API, {
            "action": "query", "titles": "|".join(chunk),
            "prop": "pageimages", "piprop": "thumbnail", "pithumbsize": "1600",
            "redirects": "1", "format": "json",
        })
        for p in (d.get("query", {}).get("pages", {}) or {}).values():
            t, th = p.get("title"), p.get("thumbnail", {}).get("source")
            if t and th:
                page_files[t] = th
        time.sleep(2.5)

    search_hits = {}
    for s in SEARCHES:
        d = fetch(COMMONS_API, {
            "action": "query", "list": "search", "srsearch": s,
            "srnamespace": "6", "srlimit": "6", "format": "json",
        })
        search_hits[s] = [x["title"] for x in d.get("query", {}).get("search", [])]
        time.sleep(2.5)

    all_files = sorted({v for v in page_files.values()})
    # commons 搜索命中的文件名转成 File: 标题再查元数据
    file_titles = sorted({t for hits in search_hits.values() for t in hits})
    infos = {}
    for chunk_start in range(0, len(file_titles), 40):
        chunk = file_titles[chunk_start:chunk_start + 40]
        d = fetch(COMMONS_API, {
            "action": "query", "titles": "|".join(chunk),
            "prop": "imageinfo", "iiprop": "url|size|mime|extmetadata",
            "iiextmetadatafilter": "Artist|LicenseShortName",
            "iiurlwidth": "1600", "format": "json",
        })
        for p in (d.get("query", {}).get("pages", {}) or {}).values():
            if p.get("missing") or "imageinfo" not in p:
                continue
            ii = p["imageinfo"][0]
            md = ii.get("extmetadata", {})
            def clean(k):
                v = md.get(k, {}).get("value", "")
                return re.sub(r"<[^>]+>", "", v).strip()[:100]
            infos[p["title"]] = {
                "thumb": ii.get("thumburl"), "page": ii.get("descriptionurl"),
                "w": ii.get("width"), "h": ii.get("height"),
                "artist": clean("Artist"), "license": clean("LicenseShortName"),
            }
        time.sleep(2.5)

    with open("scripts/image_candidates.json", "w", encoding="utf-8") as f:
        json.dump({"page_images": page_files, "search_hits": search_hits,
                   "files": infos}, f, ensure_ascii=False, indent=1)

    print("--- wiki 主图 ---")
    for page, url in page_files.items():
        print(f"{page}\t{url}")
    print("--- commons 搜索 ---")
    for s, hits in search_hits.items():
        print(f"## {s}")
        for t in hits[:5]:
            i = infos.get(t, {})
            print(f"  {t} | {i.get('license')} | {i.get('w')}x{i.get('h')} | {str(i.get('thumb'))[:80]}")


if __name__ == "__main__":
    main()
