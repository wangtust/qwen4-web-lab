#!/usr/bin/env python3
"""第三轮：Wikipedia(英/中) 条目图片 + Commons intitle 定向搜索（慢速）"""
import json, time, re, urllib.request, urllib.parse

UA = {"User-Agent": "WeiJinHistorySiteResearch/1.0 (educational project)"}
IMG_RE = re.compile(r"\.(jpg|jpeg|png|svg)$", re.I)

def get(url, tries=4):
    for i in range(tries):
        try:
            req = urllib.request.Request(url, headers=UA)
            with urllib.request.urlopen(req, timeout=30) as r:
                return json.loads(r.read().decode())
        except urllib.error.HTTPError as e:
            if e.code == 429 and i < tries - 1:
                time.sleep(12 * (i + 1)); continue
            print(f"  !! HTTP {e.code}"); return None
        except Exception as e:
            if i < tries - 1:
                time.sleep(6); continue
            print(f"  !! {e}"); return None
    return None

def wiki_images(lang, title, limit=12):
    api = f"https://{lang}.wikipedia.org/w/api.php"
    d = get(f"{api}?action=query&format=json&prop=images&titles={urllib.parse.quote(title)}&imlimit=50")
    if not d: return
    pages = d.get("query", {}).get("pages", {})
    names = []
    for p in pages.values():
        for im in p.get("images", []):
            t = im["title"]
            if IMG_RE.search(t) and "icon" not in t.lower() and not t.startswith("File:Commons-icon"):
                names.append(t.replace("File:", ""))
    print(f"## [{lang}] {title}")
    for n in names[:limit]:
        print(f"   - {n}")
    time.sleep(4)

EN = ["Sixteen kingdoms", "Northern and Southern dynasties", "Emperor Xiaowen of Northern Wei",
      "Zu Chongzhi", "Qimin yaoshu", "Gu Kaizhi", "Maijishan Grottoes",
      "Bingling Temple grottoes", "Tao Yuanming", "Admonitions Scroll", "Battle of Feishui"]
ZH = ["十六国", "南北朝", "衣冠南渡", "祖冲之", "齐民要术", "兰亭序", "顾恺之",
      "麦积山石窟", "炳灵寺石窟", "天梯山石窟", "世说新语", "鸡首壶", "九品中正制", "均田制"]

for t in EN: wiki_images("en", t)
for t in ZH: wiki_images("zh", t)

# Commons intitle 搜索（最慢节奏）
def csearch(term, note=""):
    api = "https://commons.wikimedia.org/w/api.php"
    d = get(f"{api}?action=query&format=json&list=search&srsearch={urllib.parse.quote(term + ' filetype:bitmap')}&srlimit=6&srnamespace=6")
    time.sleep(6)
    print(f"## Commons intitle: {term} {note}")
    if d:
        for h in d.get("query", {}).get("search", []):
            print(f"   - {h['title'].replace('File:', '')}")

csearch("intitle:Lanting Xu")
csearch("intitle:Maijishan")
csearch("intitle:Bingling")
csearch("intitle:Qimin")
csearch("intitle:Shishuo")
csearch("intitle:Nymph of the Luo")
