#!/usr/bin/env python3
"""查询候选文件的元数据（作者、许可），并补充搜索若干缺口主题。"""
import json
import re
import subprocess
import time
from urllib.parse import quote

HEADERS = ["-A", "XiaShangZhouSite/1.0 (educational project)"]
API = "https://commons.wikimedia.org/w/api.php"

TITLES = [
    "File:20240815 Erlitou Site 05.jpg",
    "File:He Zun.jpg",
    "File:He zun inscription.jpg",
    "File:Li Gui, 2016-09-09 01.jpg",
    "File:HouMuWuDingFullView.jpg",
    "File:Zhou gong.jpg",
    "File:20251026 Four-goat Square Zun 02.jpg",
    "File:Yu Bronze Ding of Western Zhou Dynasty.jpg",
    "File:Fu Hao.jpg",
    "File:Tomb Fu Hao YinXu.jpg",
    "File:Exterior, Yinxu Museum 20241002-B.jpg",
    "File:Ding cauldron of Duke Mao.jpg",
    "File:二里头文化遗址分布图.svg",
    "File:20240815 Yanshi Shang City Site 04.jpg",
    "File:Jinhousu Bianzhong.JPG",
    "File:郑州商城遗址1.JPG",
    "File:20260408 Bronze Owl-Shaped Zun with Inscriptions of Fu Hao.jpg",
    "File:La Tigresse, bronze vessel to preserve drink. Hunan, 11th BC. Cernuschi museum.jpg",
    "File:Lai Pan.JPG",
    "File:Guojizibai pan 01.jpg",
    "File:Liu Ding.jpg",
    "File:Duke of Shao.png",
    "File:King Zhao of Zhou.jpg",
    "File:武丁.jpg",
    "File:Yinxu Oracle Bone Inscriptions for Divination (10185440455).jpg",
    "File:Shang Ox Scapula Oracle Bones 1.jpg",
    "File:20241018 Grey Pottery Ding with Net Design, Wangchenggang Site 01.jpg",
    "File:Dengfeng Wangchenggang Yizhi 20181218 085045.jpg",
    "File:琉璃河遗址.jpg",
]

EXTRA_SEARCHES = [
    "turquoise dragon Erlitou",
    "绿松石 龙 二里头",
    "Taosi",
    "陶寺",
    "YH127 oracle",
    "殷墟 甲骨 窖穴",
    " Zhouyuan site",
    "成周 洛阳 东周",
]


def api(params, retries=4):
    url = API + "?" + "&".join(f"{k}={quote(str(v), safe='')}" for k, v in params.items())
    for i in range(retries):
        r = subprocess.run(["curl", "-sL", "--max-time", "45", *HEADERS, url],
                           capture_output=True, text=True)
        if r.returncode == 0 and r.stdout.strip().startswith("{"):
            try:
                return json.loads(r.stdout)
            except Exception:  # noqa: BLE001
                pass
        time.sleep(4 * (i + 1))
    return {}


def main():
    meta = {}
    for i in range(0, len(TITLES), 25):
        chunk = TITLES[i:i + 25]
        d = api({
            "action": "query", "titles": "|".join(chunk),
            "prop": "imageinfo", "iiprop": "url|size|mime|extmetadata",
            "iiextmetadatafilter": "Artist|LicenseShortName|Credit|DateTimeOriginal",
            "format": "json",
        })
        for p in (d.get("query", {}).get("pages", {}) or {}).values():
            if p.get("missing") or "imageinfo" not in p:
                print(f"MISSING: {p.get('title')}")
                continue
            ii = p["imageinfo"][0]
            md = ii.get("extmetadata", {})
            def clean(k):
                v = md.get(k, {}).get("value", "")
                return re.sub(r"<[^>]+>", "", v).strip()[:150]
            meta[p["title"]] = {
                "url": ii.get("url"), "w": ii.get("width"), "h": ii.get("height"),
                "mime": ii.get("mime"),
                "artist": clean("Artist"), "license": clean("LicenseShortName"),
                "credit": clean("Credit"), "date": clean("DateTimeOriginal")[:20],
                "page": ii.get("descriptionurl"),
            }
        time.sleep(3)

    extra = {}
    for s in EXTRA_SEARCHES:
        d = api({"action": "query", "list": "search", "srsearch": s,
                 "srnamespace": "6", "srlimit": "8", "format": "json"})
        extra[s] = [x["title"] for x in d.get("query", {}).get("search", [])]
        time.sleep(3)

    out = {"meta": meta, "extra": extra}
    with open("scripts/image_meta.json", "w", encoding="utf-8") as f:
        json.dump(out, f, ensure_ascii=False, indent=1)

    for t, m in meta.items():
        print(f"{t} | {m['license']} | {m['artist'][:50]} | {m['w']}x{m['h']}")
    print("--- extra ---")
    for s, hits in extra.items():
        print(f"## {s}")
        for h in hits[:8]:
            print("   ", h)


if __name__ == "__main__":
    main()
