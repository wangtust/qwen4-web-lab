#!/usr/bin/env python3
"""下载选定 Commons/Wikipedia 图片（1400px 缩略图），记录版权元数据到 manifest。"""
import json, os, time, urllib.request, urllib.parse, sys

UA = {"User-Agent": "WeiJinHistorySiteStudy/1.0 (educational project; local use)"}
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
IMGDIR = os.path.join(ROOT, "assets", "images")

# (标题, 本地相对路径, 中文说明)
ITEMS = [
    ("20230609 Cave 20 of Yungang caves.jpg", "grottoes/yungang-cave20.jpg", "云冈石窟第20窟露天大佛"),
    ("61262-Yungang-Grottoes (28543993326).jpg", "grottoes/yungang-cave20-detail.jpg", "云冈第20窟造像细部"),
    ("Ancient Buddhist Grottoes at Longmen- Fengxian Temple, Vairocana Buddha.jpg", "grottoes/longmen-vairocana.jpg", "龙门石窟奉先寺卢舍那大佛"),
    ("Ancient Buddhist Grottoes at Longmen- Middle Binyang Cave Main Buddha Statue with Bodhisattvas.jpg", "grottoes/longmen-binyang.jpg", "龙门石窟宾阳中洞主佛与二菩萨（北魏）"),
    ("Emperor Xiaowen and his entourage worshipping the Buddha 522-523 CE. Central Binyang Cave (also known as Cave 3) in the Longmen complex.jpg", "grottoes/binyang-donors.jpg", "宾阳中洞帝后礼佛图（北魏原刻，现藏美国博物馆，拓/摹本）"),
    ("Great Buddha, Cave 96, Mogao Caves.jpg", "grottoes/mogao-cave96.jpg", "敦煌莫高窟第96窟九层楼与北大像"),
    ("2015-09-20-113932 - Panorama von Mogao-Grotten aus.jpg", "grottoes/mogao-panorama.jpg", "莫高窟崖面全景"),
    ("Mogao Caves, cave 159 musicians.jpg", "grottoes/mogao-musicians.jpg", "莫高窟第159窟壁画伎乐（中唐）"),
    ("Majishan entire hill 20090226.jpg", "grottoes/maijishan-hill.jpg", "麦积山石窟全貌"),
    ("Majishan sculptures on crutches 20090226.jpg", "grottoes/maijishan-walkway.jpg", "麦积山悬崖栈道与泥塑"),
    ("202609 Bingling Temple 05.jpg", "grottoes/bingling-05.jpg", "炳灵寺石窟"),
    ("202609 Bingling Temple 07.jpg", "grottoes/bingling-07.jpg", "炳灵寺石窟"),
    ("Tiantishan Grotto Budda.jpg", "grottoes/tiantishan-buddha.jpg", "天梯山石窟佛像"),
    ("A Gu Kaizhi. Nymph of the Luo River. (24,2x310,9 cm) Southern Song Copy. Freer Gallery of Art. Washington..jpg", "painting/luoshen-freer.jpg", "顾恺之（传）洛神赋图 南宋摹本 弗利尔美术馆藏"),
    ("Gu Kaizhi-Nymph of the Luo River (full), Palace Museum, Beijing.jpg", "painting/luoshen-gugong.jpg", "顾恺之（传）洛神赋图 北京故宫藏本"),
    ("Admonitions Scroll Scene 4.jpg", "painting/admonitions-scene4.jpg", "顾恺之（传）女史箴图 场景"),
    ("Admonitions Scroll (center).jpg", "painting/admonitions-center.jpg", "女史箴图 中段"),
    ("Emperor Xiaowen of Northern Wei.jpg", "figures/xiaowen.jpg", "北魏孝文帝像（后世绘/ depict）"),
    ("'Tao Yuanming', ink on paper scroll by Min Zhen, 18th century china.jpg", "figures/taoyuanming.jpg", "陶渊明像 闵贞（清）"),
    ("祖冲之铜像.jpg", "figures/zu-chongzhi.jpg", "祖冲之铜像（现代纪念塑像）"),
    ("Northern Wei Pottery Figure, Tomb of Sima Jinlong, 484 AD (10100520026).jpg", "artifacts/sima-jinlong-figure.jpg", "北魏陶俑 司马金龙墓（484年）出土"),
    ("China ceramics lotus vessel.JPG", "artifacts/lotus-vessel.jpg", "南北朝青瓷莲花尊（类）"),
    ("Chicken-head Celadon Pot with Lotus Petal Designs in Yuyao Museum 2014-09.JPG", "artifacts/chicken-head-ewer.jpg", "青瓷莲瓣纹鸡首壶（六朝）"),
    ("Armored warriors, China, Eastern Wei dynasty, 534-550 AD, ceramic - Linden-Museum - Stuttgart, Germany - DSC03593.jpg", "artifacts/eastern-wei-warriors.jpg", "东魏（534-550）陶甲骑士 林登博物馆藏"),
    ("YiGuan Nandu.png", "maps/yiguan-nandu.png", "衣冠南渡示意图（维基百科）"),
    ("China 400ad.jpg", "maps/china-400ad.jpg", "约公元400年中国形势图（维基百科）"),
    ("NorthernWeiMaitreya.JPG", "artifacts/northern-wei-maitreya.jpg", "北魏铜弥勒像"),
]

def api(base, params, tries=4):
    params.update({"format": "json"})
    url = base + "?" + urllib.parse.urlencode(params)
    for i in range(tries):
        try:
            req = urllib.request.Request(url, headers=UA)
            with urllib.request.urlopen(req, timeout=40) as r:
                return json.loads(r.read().decode())
        except urllib.error.HTTPError as e:
            if e.code == 429 and i < tries - 1:
                time.sleep(15 * (i + 1)); continue
            print(f"  !! API HTTP {e.code}"); return None
        except Exception as e:
            if i < tries - 1:
                time.sleep(6); continue
            print(f"  !! API {e}"); return None
    return None

# 判断每个标题在 commons 还是 wikipedia（YiGuan Nandu.png 与 china-400ad 可能在维基）
titles = [t for t, _, _ in ITEMS]
meta = {}  # title -> dict
# 1) commons imageinfo（批量）
for i in range(0, len(titles), 25):
    chunk = titles[i:i+25]
    d = api("https://commons.wikimedia.org/w/api.php", {
        "action": "query", "titles": "|".join(chunk), "prop": "imageinfo",
        "iiprop": "url|size|mime|extmetadata", "iiurlwidth": "1400"})
    time.sleep(3)
    if not d: continue
    for p in d.get("query", {}).get("pages", {}).values():
        if "imageinfo" not in p: continue
        ii = p["imageinfo"][0]
        em = ii.get("extmetadata", {})
        meta[p["title"].replace("File:", "")] = {
            "source": "commons",
            "title": p["title"],
            "page": ii.get("descriptionurl", ""),
            "thumb": ii.get("thumburl", ii.get("url", "")),
            "orig": ii.get("url", ""),
            "w": ii.get("width"), "h": ii.get("height"), "mime": ii.get("mime"),
            "artist": (em.get("Artist", {}).get("value", "") or "")[:200],
            "license": em.get("LicenseShortName", {}).get("value", "") or "",
            "license_url": em.get("LicenseUrl", {}).get("value", "") or "",
            "credit": (em.get("Credit", {}).get("value", "") or "")[:160],
        }
# 2) 未命中的去中文/英文 wikipedia 找
missing = [t for t in titles if t not in meta]
for t in missing:
    for lang in ("zh", "en"):
        d = api(f"https://{lang}.wikipedia.org/w/api.php", {
            "action": "query", "titles": f"File:{t}", "prop": "imageinfo",
            "iiprop": "url|size|mime|extmetadata", "iiurlwidth": "1400"})
        time.sleep(3)
        if not d: continue
        for p in d.get("query", {}).get("pages", {}).values():
            if "imageinfo" not in p: continue
            ii = p["imageinfo"][0]
            em = ii.get("extmetadata", {})
            meta[t] = {
                "source": f"{lang}wikipedia",
                "title": p["title"],
                "page": ii.get("descriptionurl", ""),
                "thumb": ii.get("thumburl", ii.get("url", "")),
                "orig": ii.get("url", ""),
                "w": ii.get("width"), "h": ii.get("height"), "mime": ii.get("mime"),
                "artist": (em.get("Artist", {}).get("value", "") or "")[:200],
                "license": em.get("LicenseShortName", {}).get("value", "") or "",
                "license_url": em.get("LicenseUrl", {}).get("value", "") or "",
                "credit": (em.get("Credit", {}).get("value", "") or "")[:160],
            }
        if t in meta: break

# 3) 下载
manifest = []
ok = fail = 0
for title, local, note in ITEMS:
    m = meta.get(title)
    if not m:
        print(f"MISS  {title}"); fail += 1; continue
    dest = os.path.join(IMGDIR, local)
    os.makedirs(os.path.dirname(dest), exist_ok=True)
    url = m["thumb"] or m["orig"]
    downloaded = False
    for attempt in range(3):
        try:
            req = urllib.request.Request(url, headers=UA)
            with urllib.request.urlopen(req, timeout=90) as r, open(dest, "wb") as f:
                f.write(r.read())
            downloaded = True
            break
        except Exception as e:
            print(f"  retry {attempt+1} {local}: {e}")
            time.sleep(4 * (attempt + 1))
    if downloaded:
        size = os.path.getsize(dest)
        m.update({"local": f"assets/images/{local}", "note": note, "bytes": size})
        manifest.append(m)
        ok += 1
        print(f"OK    {local}  {size//1024}KB  [{m['license']}]")
    else:
        fail += 1
        print(f"FAIL  {local}")
    time.sleep(1.5)

os.makedirs(os.path.join(ROOT, "docs"), exist_ok=True)
with open(os.path.join(ROOT, "docs", "image-manifest.json"), "w", encoding="utf-8") as f:
    json.dump(manifest, f, ensure_ascii=False, indent=1)
print(f"\n完成: 成功 {ok} / 失败 {fail}")
