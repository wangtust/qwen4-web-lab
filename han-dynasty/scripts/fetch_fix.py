#!/usr/bin/env python3
"""补漏与修正：
1) 用条目内 File: 链接扫描，替换/补齐特定图片（汉瓦当、T形帛画、说唱俑、卫青、刘秀等）
2) 修正许可查询（html.unescape），刷新 manifest.json
"""
import html as htmlmod
import json
import os
import re
import time
import urllib.parse
import urllib.request

BASE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
UA = {"User-Agent": "HanDynastyStudySite/1.0 (educational; python-urllib)"}
WIKI = "https://zh.wikipedia.org/zh-cn/"


def get(url, timeout=40, retries=3):
    last = None
    for i in range(retries + 1):
        try:
            req = urllib.request.Request(url, headers=UA)
            with urllib.request.urlopen(req, timeout=timeout) as r:
                return r.read()
        except Exception as e:
            last = e
            if getattr(e, "code", None) in (429, 503) and i < retries:
                time.sleep(20 * (i + 1))
                continue
            raise
    raise last


def fetch_html(article):
    try:
        return get(WIKI + urllib.parse.quote(article)).decode("utf-8", "ignore")
    except Exception as e:
        print("   ! 抓取 %s 失败: %r" % (article, e))
        return ""


def list_files(htmltext):
    """列出条目中出现的所有 Commons 文件名（含内链与图床）"""
    names = re.findall(r'/wiki/File:([^"\'>?|]+)', htmltext)
    names += re.findall(r'commons/wiki/File:([^"\'>?|]+)', htmltext)
    out, seen = [], set()
    for n in names:
        n = urllib.parse.unquote(n)
        if n not in seen:
            seen.add(n)
            out.append(n)
    return out


def download_file(name, dest, retries=2):
    url = "https://commons.wikimedia.org/wiki/Special:FilePath/" + urllib.parse.quote(name) + "?width=1600"
    os.makedirs(os.path.dirname(os.path.join(BASE, dest)), exist_ok=True)
    for i in range(retries + 1):
        try:
            data = get(url, timeout=60)
            if len(data) < 12000:
                raise ValueError("too small: %d" % len(data))
            with open(os.path.join(BASE, dest), "wb") as f:
                f.write(data)
            return True
        except Exception as e:
            if i == retries:
                print("   ! %s" % e)
                return False
            time.sleep(3)


# (条目, 文件名关键词过滤, 保存路径, 说明)
FIXES = [
    ("刘秀", ["刘秀", "光武帝", "Guangwu", "Liu_Xiu"], "assets/images/portraits/guangwu.jpg", "光武帝刘秀"),
    ("卫青", ["卫青", "Wei_Qing", "WeiQing"], "assets/images/portraits/weiqing.jpg", "卫青"),
    ("瓦当", ["未央", "长乐", "汉", "Han", "wind"], "assets/images/artifacts/han-tile.jpg", "汉代瓦当"),
    ("马王堆汉墓", ["帛画", "banner", "Banner", "帛"], "assets/images/artifacts/mawangdui-banner.jpg", "T形帛画"),
    ("马王堆一号汉墓", ["帛画", "banner", "帛"], "assets/images/artifacts/mawangdui-banner.jpg", "T形帛画"),
    ("击鼓说唱陶俑", ["说唱", "俑"], "assets/images/artifacts/storyteller.jpg", "击鼓说唱俑"),
    ("东汉击鼓说唱俑", ["说唱", "俑"], "assets/images/artifacts/storyteller.jpg", "击鼓说唱俑"),
    ("说唱俑", ["说唱", "俑"], "assets/images/artifacts/storyteller.jpg", "击鼓说唱俑"),
]

# 预先把误当光武帝的 刘庄(明帝) 图片改名保留
_old = os.path.join(BASE, "assets/images/portraits/guangwu.jpg")
_new = os.path.join(BASE, "assets/images/portraits/mingdi.jpg")
if os.path.exists(_old) and not os.path.exists(_new):
    os.rename(_old, _new)
    print("[REN] guangwu.jpg -> mingdi.jpg (刘庄为汉明帝)")


results = {}
for article, kws, dest, label in FIXES:
    if dest in results:
        continue
    htmltext = fetch_html(article)
    time.sleep(1.2)
    files = list_files(htmltext)
    pick = None
    for f in files:
        if not re.search(r"\.(jpe?g|png)$", f, re.I):
            continue
        if any(k.lower() in f.lower() for k in kws):
            pick = f
            break
    if not pick and files:
        print("   %s 候选: %s" % (label, files[:6]))
    if pick and download_file(pick, dest):
        results[dest] = {"file": "File:" + pick, "article": article, "label": label}
        print("[ OK ] %s -> %s" % (label, pick[:60]))
    else:
        print("[MISS] %s (%s)" % (label, article))

# 合并 manifest：更新已有条目 + 新增
mpath = os.path.join(BASE, "assets/images/manifest.json")
manifest = []
if os.path.exists(mpath):
    with open(mpath, encoding="utf-8") as f:
        manifest = json.load(f)

# 修正：刘庄(明帝)旧条目改名保留
for m in manifest:
    if m.get("article") == "刘庄":
        m["dest"] = "assets/images/portraits/mingdi.jpg"
        m["article"] = "刘庄(汉明帝)"

by_dest = {m["dest"]: m for m in manifest}
for dest, info in results.items():
    entry = {"dest": dest, "article": info["article"], "file": info["file"],
             "page": "https://commons.wikimedia.org/wiki/" + urllib.parse.quote(info["file"])}
    if dest in by_dest:
        by_dest[dest].update({k: v for k, v in entry.items() if k != "dest"})
    else:
        manifest.append(entry)

# 刘秀重下成功后确保 manifest 有记录（若 FIXES 中命中）
# 许可批量查询
titles = [m["file"] for m in manifest if m.get("file")]
if titles:
    for attempt in range(3):
        try:
            url = ("https://commons.wikimedia.org/w/api.php?" + urllib.parse.urlencode({
                "action": "query", "titles": "|".join(titles), "format": "json",
                "prop": "imageinfo", "iiprop": "extmetadata"}))
            d = json.loads(get(url, timeout=40).decode())
            for p in d.get("query", {}).get("pages", {}).values():
                ii = p.get("imageinfo", [{}])[0]
                md = ii.get("extmetadata", {})

                def txt(k):
                    v = md.get(k, {}).get("value", "") or ""
                    return htmlmod.unescape(re.sub(r"<[^>]+>", "", v)).strip()
                lic = txt("LicenseShortName") or "unknown"
                artist = txt("Artist")[:60]
                for m in manifest:
                    if m.get("file") == p.get("title"):
                        m["license"], m["artist"] = lic, artist
            break
        except Exception as e:
            print("   license retry: %s" % e)
            time.sleep(20)

with open(mpath, "w", encoding="utf-8") as f:
    json.dump(manifest, f, ensure_ascii=False, indent=2)
print("\nmanifest 更新完成，共 %d 条" % len(manifest))
