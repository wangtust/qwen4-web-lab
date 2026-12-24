#!/usr/bin/env python3
"""下载开放许可素材（维基共享资源），记录来源与版权。可重复运行。"""
import json, os, re, time, urllib.request, urllib.parse

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "assets", "images")
os.makedirs(OUT, exist_ok=True)
UA = {"User-Agent": "HistorySiteResearch/1.0 (educational project) python-urllib"}

# (保存名, Commons 文件名, 宽, 备注)
PICKS = [
 ("bianzhong.jpg",        "20230208 Chime bells of Marquis Yi of Zeng.jpg", 1600),
 ("shangyang-fangsheng.jpg","商鞅方升258.jpg", 1600),
 ("lacquer-coffin.jpg",   "Warring States Lacquered Coffin, Chu State (10162728495).jpg", 1600),
 ("confucius.jpg",        "Confucius Portrait, Kongzi (Confucius) Family Mansion, Qufu (13044335945).jpg", 1200),
 ("yibi-coins.jpg",       "015 Warring States Yibi (Ant Nose) Coins, Schjoth p. 96, 15-17.jpg", 1400),
 ("ming-dao.jpg",         "011 Ming Dao Knife Coin, Yan State, Warring States.jpg", 1400),
 ("round-coin.jpg",       "Chinese Money 7 - Warring States Round Coin.jpg", 1400),
 ("banliang.jpg",         "Chinese Money 8 - Ban Liang Coin.jpg", 1400),
 ("goujian-sword.jpg",    "20230208 Bronze sword used by King Goujian of Yue 01.jpg", 1600),
 ("shuihudi-slips.jpg",   "Bamboo Slips of Qin Dynasty Unearthed from Shuihudi 2013-01.JPG", 1600),
 ("changping-map.png",    "Battle of Changping.png", 900),
]

def fetch(name, width):
    url = "https://commons.wikimedia.org/wiki/Special:FilePath/" + urllib.parse.quote(name.replace(" ", "_")) + f"?width={width}"
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=60) as r:
        return r.read()

ok, fail = [], []
for save, name, width in PICKS:
    dest = os.path.join(OUT, save)
    if os.path.exists(dest) and os.path.getsize(dest) > 10000:
        ok.append((save, "cached")); continue
    got = False
    for attempt in range(2):
        try:
            data = fetch(name, width)
            with open(dest, "wb") as f: f.write(data)
            ok.append((save, f"{len(data)//1024}KB")); got = True; break
        except Exception as e:
            print("retry", save, str(e)[:60]); time.sleep(4)
    if not got: fail.append((save, name))
    time.sleep(1.5)
print("OK:", len(ok)); [print("  ", *o) for o in ok]
if fail: print("FAIL:", fail)
json.dump({"picks": PICKS}, open(os.path.join(ROOT, "docs", "picked.json"), "w"), ensure_ascii=False, indent=1)
