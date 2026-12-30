#!/usr/bin/env python3
"""第五轮（第 3 轮优化）：书院/仪器/沉船四类新图
检索结论（2026-12）：
  · 岳麓书院、白鹿洞书院、苏颂《新仪象法要》水运仪象台图、南海Ⅰ号
    在维基共享资源均有开放许可（CC BY-SA / 公有领域）素材，逐张目检后选用；
  · 州桥石雕壁、南海Ⅰ号出水文物特写等现代考古照片在 Commons 无开放许可
    版本（多次检索 gsrsearch / categorymembers 均空），维持纯文字，见报告。
本脚本按 Commons 文件标题精确下载（可复现），缩略图宽度 1400px。
"""
import json, os, time, urllib.parse, urllib.request

BASE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
UA = {"User-Agent": "SongDynastyStudySite/1.0 (educational, non-commercial)"}

# (Commons 文件标题, 保存相对路径, 署名说明)
TARGETS = [
    ("File:Lecture Hall of Yuelu Academy 20251018.jpg",
     "assets/images/architecture/yuelu-jiangtang.jpg",
     "颐园居 / CC BY-SA 4.0"),
    ("File:White Deer Grotto Academy.jpg",
     "assets/images/architecture/bailudong-shuyuan.jpg",
     "武铁辆玻 / CC BY-SA 2.0"),
    ("File:Clock Tower from Su Song's Book.JPG",
     "assets/images/books/shuiyi-tower.jpg",
     "苏颂《新仪象法要》原书图 / 公有领域"),
    ("File:Yangjiang Hailing Dao Nanhai 1 Hao 2013.09.15 11-18-28.jpg",
     "assets/images/artifacts/nanhai-yi.jpg",
     "Zhangzhugang / CC BY-SA 4.0"),
]


def api(params, retries=4):
    params = dict(params); params["format"] = "json"
    url = "https://commons.wikimedia.org/w/api.php?" + urllib.parse.urlencode(params)
    for i in range(retries):
        try:
            req = urllib.request.Request(url, headers=UA)
            with urllib.request.urlopen(req, timeout=40) as r:
                return json.loads(r.read().decode())
        except Exception:
            time.sleep(4 * (i + 1))
    return {}


def thumb_url(title, width=1400):
    data = api({"action": "query", "titles": title, "prop": "imageinfo",
                "iiprop": "url|mime|size", "iiurlwidth": str(width)})
    for p in data.get("query", {}).get("pages", {}).values():
        ii = (p.get("imageinfo") or [{}])[0]
        if ii.get("mime") in ("image/jpeg", "image/png"):
            return ii.get("thumburl") or ii.get("url")
    return None


def download(url, dest):
    path = os.path.join(BASE, dest)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    for attempt in range(3):
        try:
            req = urllib.request.Request(url, headers=UA)
            with urllib.request.urlopen(req, timeout=90) as r:
                data = r.read()
            if len(data) < 20000:
                return False
            with open(path, "wb") as f:
                f.write(data)
            return True
        except Exception:
            time.sleep(5 * (attempt + 1))
    return False


ok, fail = [], []
for title, dest, credit in TARGETS:
    if os.path.exists(os.path.join(BASE, dest)):
        print(f"[SKIP] {dest}"); ok.append(dest); continue
    url = thumb_url(title)
    if not url:
        print(f"[MISS] {title}"); fail.append(title); continue
    if download(url, dest):
        print(f"[ OK ] {dest} <- {title} ({credit})"); ok.append(dest)
    else:
        print(f"[FAIL] {title}"); fail.append(title)
    time.sleep(2)

print(f"\n成功 {len(ok)} / 失败 {len(fail)}")
