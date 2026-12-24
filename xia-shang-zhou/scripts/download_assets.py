#!/usr/bin/env python3
"""下载选定图片（维基共享资源 Special:FilePath 缩略图）并用 ImageMagick 优化。
产出：assets/images/**（已压缩 jpg/svg）+ scripts/image_manifest.csv（来源与版权清单）。
"""
import csv
import json
import os
import subprocess
import time
from urllib.parse import quote

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "assets", "images")

# (本地路径, Commons 文件名, 请求宽度)
IMAGES = [
    ("sites/erlitou.jpg", "20240815_Erlitou_Site_05.jpg", 1500),
    ("sites/erlitou-distribution.svg", "二里头文化遗址分布图.svg", 0),
    ("sites/wangchenggang-pottery.jpg", "20241018_Grey_Pottery_Ding_with_Net_Design,_Wangchenggang_Site_01.jpg", 1400),
    ("sites/wangchenggang-site.jpg", "Dengfeng_Wangchenggang_Yizhi_20181218_085045.jpg", 1400),
    ("sites/yanshi-shangcheng.jpg", "20240815_Yanshi_Shang_City_Site_04.jpg", 1400),
    ("sites/zhengzhou-shangcheng.jpg", "郑州商城遗址1.JPG", 1500),
    ("sites/yinxu-museum.jpg", "Exterior,_Yinxu_Museum_20241002-B.jpg", 1500),
    ("sites/fu-hao-tomb.jpg", "Tomb_Fu_Hao_YinXu.jpg", 1000),
    ("sites/liulihe.jpg", "琉璃河遗址.jpg", 1400),
    ("artifacts/houmuwu-ding.jpg", "HouMuWuDingFullView.jpg", 1300),
    ("artifacts/si-yang-fang-zun.jpg", "20251026_Four-goat_Square_Zun_02.jpg", 1300),
    ("artifacts/fu-hao-xiao-zun.jpg", "20260408_Bronze_Owl-Shaped_Zun_with_Inscriptions_of_Fu_Hao.jpg", 1300),
    ("artifacts/li-gui.jpg", "Li_Gui,_2016-09-09_01.jpg", 1400),
    ("artifacts/he-zun.jpg", "He_Zun.jpg", 900),
    ("artifacts/he-zun-inscription.jpg", "He_zun_inscription.jpg", 1200),
    ("artifacts/mao-gong-ding.jpg", "Ding_cauldron_of_Duke_Mao.jpg", 1300),
    ("artifacts/da-yu-ding.jpg", "Yu_Bronze_Ding_of_Western_Zhou_Dynasty.jpg", 1300),
    ("artifacts/lai-pan.jpg", "Lai_Pan.JPG", 1400),
    ("artifacts/guo-jizi-bai-pan.jpg", "Guojizibai_pan_01.jpg", 1300),
    ("artifacts/hu-shi-ren-you.jpg", "La_Tigresse,_bronze_vessel_to_preserve_drink._Hunan,_11th_BC._Cernuschi_museum.jpg", 1300),
    ("artifacts/oracle-bone-1.jpg", "Yinxu_Oracle_Bone_Inscriptions_for_Divination_(10185440455).jpg", 1400),
    ("artifacts/oracle-bone-2.jpg", "Shang_Ox_Scapula_Oracle_Bones_1.jpg", 1400),
    ("artifacts/liu-ding.jpg", "Liu_Ding.jpg", 1300),
    ("artifacts/jinhou-bianzhong.jpg", "Jinhousu_Bianzhong.JPG", 1400),
    ("people/zhou-gong.jpg", "Zhou_gong.jpg", 900),
    ("people/wu-ding.jpg", "武丁.jpg", 900),
    ("people/fu-hao.jpg", "Fu_Hao.jpg", 800),
    ("people/zhao-gong.jpg", "Duke_of_Shao.png", 800),
    ("people/king-zhao.jpg", "King_Zhao_of_Zhou.jpg", 800),
]


def fetch(url, dest, retries=2):
    for i in range(retries + 1):
        r = subprocess.run(
            ["curl", "-sL", "--max-time", "90",
             "-A", "XiaShangZhouSite/1.0 (educational project)",
             "-o", dest, url],
            capture_output=True, text=True)
        if r.returncode == 0 and os.path.exists(dest) and os.path.getsize(dest) > 2000:
            return True
        time.sleep(4 * (i + 1))
    return False


def optimize(path):
    if path.endswith(".svg"):
        return
    subprocess.run([
        "magick", path, "-auto-orient",
        "-resize", "1500x1500>",
        "-background", "#ece4d0", "-flatten",
        "-strip", "-interlace", "Plane",
        "-quality", "78", path + ".tmp.jpg",
    ], check=True)
    os.replace(path + ".tmp.jpg", path)


def main():
    raw = json.load(open(os.path.join(ROOT, "scripts", "image_meta.json"), encoding="utf-8"))["meta"]
    meta = {k.replace(" ", "_"): v for k, v in raw.items()}
    rows = []
    for rel, fname, width in IMAGES:
        dest = os.path.join(OUT, rel)
        os.makedirs(os.path.dirname(dest), exist_ok=True)
        if os.path.exists(dest) and os.path.getsize(dest) > 5000:
            print(f"SKIP {rel}")
            rows.append((rel, fname, width, "cached", ""))
            continue
        if rel.endswith(".svg"):
            url = ("https://commons.wikimedia.org/wiki/Special:FilePath/"
                   + quote(fname))
        else:
            url = ("https://commons.wikimedia.org/wiki/Special:FilePath/"
                   + quote(fname) + f"?width={width}")
        ok = fetch(url, dest)
        print(("OK  " if ok else "FAIL") + f" {rel}")
        if not ok:
            continue
        try:
            optimize(dest)
        except subprocess.CalledProcessError as e:  # noqa: BLE001
            print(f"  magick failed: {e}")
        key = "File:" + fname
        m = meta.get(key, {})
        rows.append((rel, fname, width, m.get("license", "?"),
                     f"{m.get('artist','?')} | {m.get('page','')}"))
        time.sleep(1)

    with open(os.path.join(ROOT, "scripts", "image_manifest.csv"), "w",
              newline="", encoding="utf-8") as f:
        w = csv.writer(f)
        w.writerow(["local", "commons_file", "width", "license", "attribution"])
        w.writerows(rows)
    print("manifest written")


if __name__ == "__main__":
    main()
