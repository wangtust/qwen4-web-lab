#!/usr/bin/env python3
"""下载少量小图用于人工核验内容。用法: verify_images.py"""
import os
import subprocess
import time

UA = "QingDynastyStudySite/1.0 (educational; non-commercial)"
OUT = "/tmp/qing_verify"
os.makedirs(OUT, exist_ok=True)

FILES = [
    ("File:Da qing di guo quan tu - btv1b531099163 (06 of 37).jpg", "daqing.jpg", 900),
    ("File:The Complete Library in Four Sections (Siku Quanshu) WDL3020.jpg", "siku.jpg", 700),
    ("File:Haiguotuzhi.jpg", "haiguotuzhi.jpg", 700),
    ("File:Temple_of_Heaven_20160323_01.jpg", "tiantan.jpg", 800),
    ("File:China Map 1717 Shandong.jpg", "map1717.jpg", 700),
    ("File:Prosperous Suzhou.jpg", "gusu.jpg", 1600),
    ("File:Qing-Jingdezhen.jpg", "jingdezhen.jpg", 600),
    ("File:Map-Qing Dynasty 1820.jpg", "map1820.jpg", 800),
    ("File:The Signing of the Treaty of Nanking.jpg", "nanking.jpg", 1200),
    ("File:Port Arthur Massacre.jpg", "lushun.jpg", 600),
    ("File:海兰泡惨案.jpg", "hailanpao.jpg", 500),
    ("File:Orchids, Bamboo and Rock.jpg", "orchids.jpg", 600),
    ("File:Pine, Plum and Cranes.jpg", "pineplum.jpg", 600),
]

for title, name, width in FILES:
    import urllib.parse
    url = f"https://commons.wikimedia.org/wiki/Special:FilePath/{urllib.parse.quote(title)}?width={width}"
    dest = os.path.join(OUT, name)
    for attempt in range(3):
        r = subprocess.run(
            ["curl", "-sSL", "-m", "90", "-A", UA, "-o", dest, url],
            capture_output=True, text=True, timeout=120,
        )
        if r.returncode == 0 and os.path.getsize(dest) > 5000:
            print(f"[ok] {name} <- {title}")
            break
        time.sleep(3 * (attempt + 1))
    else:
        print(f"[FAIL] {name} <- {title}")
    time.sleep(1)
