#!/usr/bin/env python3
"""重试 download_assets.py 中因限流失败的图片：校验魔数、长退避、合并清单。"""
import json
import os
import shutil
import subprocess
import time
import urllib.parse

BASE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
UA = "QingDynastyStudySite/1.0 (educational; non-commercial)"
COMMONS = "https://commons.wikimedia.org/wiki/Special:FilePath/"

RETRY = [
    ("File:The Yongzheng Emperor Offering Sacrifices at the Altar of the God of Agriculture.jpg", "assets/images/paintings/yongzheng-gengji.jpg", 900),
    ("File:Peonies by Yun Shouping.jpg", "assets/images/paintings/yun-shouping-mudan.jpg", 1000),
    ("File:Wang Shimin-After Wang Wei's Snow Over Rivers and Mountains.jpg", "assets/images/paintings/wang-shimin.jpg", 1000),
    ("File:Lotus and Birds by Zhu Da.jpg", "assets/images/paintings/bada-lotus.jpg", 800),
    ("File:Caligraphical work of Zheng Xie.jpg", "assets/images/paintings/zheng-xie.jpg", 1000),
    ("File:Eastern Qing Tombs.jpg", "assets/images/architecture/qing-dongling.jpg", 1400),
    ("File:《辛丑条约》签字时的情景.jpg", "assets/images/history/xinchou-tiaoyue.jpg", 900),
    ("File:Hubei New Army honor guards and military band.jpg", "assets/images/history/new-army.jpg", 800),
    ("File:Zongli Yamen.jpg", "assets/images/history/zongli-yamen.jpg", 800),
    ("File:雨下的清朝人.jpg", "assets/images/history/queue-rain.jpg", 800),
    ("File:China Map 1717 Shandong.jpg", "assets/images/history/map1717.jpg", 700),
]


def is_image(path):
    with open(path, "rb") as f:
        head = f.read(4)
    return head[:2] == b"\xff\xd8" or head[:4] == b"\x89PNG" or head[:2] == b"BM"


def fetch(title, dest, width):
    os.makedirs(os.path.dirname(dest), exist_ok=True)
    tmp = dest + ".tmp"
    url = COMMONS + urllib.parse.quote(title) + f"?width={width}"
    conv = shutil.which("magick") or shutil.which("convert")
    for attempt in range(6):
        subprocess.run(["curl", "-sSL", "-m", "90", "-A", UA, "-o", tmp, url],
                       capture_output=True, text=True, timeout=120)
        if os.path.exists(tmp) and os.path.getsize(tmp) > 3000 and is_image(tmp):
            if conv:
                r = subprocess.run(["magick" if shutil.which("magick") else "convert",
                                    tmp, "-auto-orient", "-resize", f"{width}x{width}>",
                                    "-strip", "-quality", "84", dest],
                                   capture_output=True, text=True, timeout=120)
                os.remove(tmp)
                if r.returncode == 0:
                    return True
            else:
                # 无 ImageMagick：直接保留原件（第 3 轮起，与 download_assets.py 一致）
                os.replace(tmp, dest)
                return True
        time.sleep(30 * (attempt + 1))
    if os.path.exists(tmp):
        os.remove(tmp)
    return False


def main():
    added = []
    for title, dest, width in RETRY:
        path = os.path.join(BASE, dest)
        if fetch(title, path, width):
            print(f"[ok] {dest}")
            added.append({
                "local": dest, "commons_title": title, "license": "?",
                "artist": "", "desc_url": "", "download_width": width,
                "bytes": os.path.getsize(path),
            })
        else:
            print(f"[FAIL] {title}")
        time.sleep(20)

    # 补许可信息
    if added:
        qs = urllib.parse.urlencode({
            "action": "query", "titles": "|".join(a["commons_title"] for a in added),
            "prop": "imageinfo", "iiprop": "url|size|extmetadata", "format": "json",
        })
        out = subprocess.run(["curl", "-sS", "-m", "40", "-A", UA,
                              "https://commons.wikimedia.org/w/api.php?" + qs],
                             capture_output=True, text=True, timeout=60)
        try:
            d = json.loads(out.stdout)
            import re
            for a in added:
                for p in d.get("query", {}).get("pages", {}).values():
                    if p.get("title") == a["commons_title"]:
                        ii = (p.get("imageinfo") or [{}])[0]
                        em = ii.get("extmetadata", {})
                        a["license"] = em.get("LicenseShortName", {}).get("value", "?")
                        a["artist"] = re.sub(r"<[^>]+>", "", em.get("Artist", {}).get("value", "") or "")[:120]
                        a["desc_url"] = f"https://commons.wikimedia.org/wiki/{urllib.parse.quote(p['title'].replace(' ', '_'))}"
        except Exception as e:
            print("meta err", e)

    mpath = os.path.join(BASE, "data", "images.json")
    manifest = json.load(open(mpath, encoding="utf-8")) if os.path.exists(mpath) else []
    have = {m["local"] for m in manifest}
    manifest += [a for a in added if a["local"] not in have]
    with open(mpath, "w", encoding="utf-8") as f:
        json.dump(manifest, f, ensure_ascii=False, indent=2)
    print(f"清单合计 {len(manifest)} 条")


if __name__ == "__main__":
    main()
