#!/usr/bin/env python3
"""从 Wikimedia Commons 下载唐朝网站素材（v2：单请求搜索 + 429 长退避）。"""
import json
import os
import re
import sys
import time
import urllib.parse
import urllib.request

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
UA = {"User-Agent": "TangDynastyStudySite/1.0 (educational; contact: local)"}
API = "https://commons.wikimedia.org/w/api.php"
STRIP = lambda s: re.sub(r"<[^>]+>", "", s or "").strip()  # noqa: E731

# (保存路径, 首选文件名, 搜索词, 期望宽度)
TARGETS = [
    # —— 帝王像 ——
    ("assets/images/portraits/gaozu.jpg",         "TangGaozu.jpg",       "Tang Gaozu Li Yuan portrait",       1280),
    ("assets/images/portraits/taizong.jpg",       "TangTaizong.jpg",     "Tang Taizong portrait",             1280),
    ("assets/images/portraits/gaozong.jpg",       None,                  "Tang Gaozong portrait",             500),
    ("assets/images/portraits/zhongzong.jpg",     "Tang_Zhongzong.png",  "Tang Zhongzong portrait",           500),
    ("assets/images/portraits/ruizong.jpg",       "Tang_Ruizong.png",    "Tang Ruizong portrait",             500),
    ("assets/images/portraits/wuzetian.jpg",      "A Tang Dynasty Empress Wu Zetian.JPG", "Wu Zetian portrait", 500),
    ("assets/images/portraits/xuanzong-longji.jpg", "李隆基画像.jpg",     "Emperor Xuanzong of Tang portrait",  1280),
    ("assets/images/portraits/suzong.jpg",        "TangSuzong.jpg",      "Emperor Suzong of Tang portrait",   500),
    ("assets/images/portraits/daizong.jpg",       "Tang_Daizong.jpg",    "Emperor Daizong of Tang portrait",  500),
    ("assets/images/portraits/dezong.jpg",        "Tang_Dezong.jpg",     "Emperor Dezong of Tang portrait",   500),
    ("assets/images/portraits/xianzong.jpg",      "TangXianzong.jpg",    "Emperor Xianzong of Tang portrait", 500),
    ("assets/images/portraits/muzong.jpg",        "Muzong.jpg",          "Tang Muzong portrait",              500),
    ("assets/images/portraits/jingzong.jpg",      "帝鑑図説.Recueil_Historique_des_Principaux_Traits_de_la_Vie_des_Empereurs_Chinois.95帧图.彩绘册页.约18世纪_(唐敬宗)_(cropped).jpg", "Tang Jingzong portrait", 500),
    ("assets/images/portraits/wenzong.jpg",       "TangWenzongAlt.jpg",  "Tang Wenzong portrait",             500),
    ("assets/images/portraits/wuzong.jpg",        "Tang_Wuzong.jpg",     "Tang Wuzong portrait",              500),
    ("assets/images/portraits/xuanzong-chen.jpg", "Tangxuanzong.jpg",    "Tang Xuanzong Li Chen portrait",    500),
    ("assets/images/portraits/yizong.jpg",        "TangYizong.jpg",      "Emperor Yizong of Tang portrait",   500),
    ("assets/images/portraits/xizong.jpg",        "TangXizong.jpg",      "Emperor Xizong of Tang portrait",   500),
    ("assets/images/portraits/zhaozong.jpg",      "Zhaozong.jpg",        "Emperor Zhaozong of Tang",          500),
    ("assets/images/portraits/aidi.jpg",          None,                  "Emperor Ai of Tang portrait",       500),
    # —— 绘画 ——
    ("assets/images/paintings/bunian-tu.jpg",     "Buliantu.jpg",        "Bunian Tu Yan Liben",               1920),
    ("assets/images/paintings/wudaozi.jpg",       None,                  "Wu Daozi",                          1280),
    ("assets/images/paintings/daolian-tu.jpg",    None,                  "Zhang Xuan Daolian Tu",             1280),
    ("assets/images/paintings/zhousfang.jpg",     "Zhou Fang. Court Ladies Playing Double-sixes. Freer Gallery of Art.jpg", "Zhou Fang court ladies", 1280),
    ("assets/images/paintings/niuzi.jpg",         None,                  "Five Oxen Han Huang",               1920),
    ("assets/images/paintings/gaoyi-tu.jpg",      None,                  "Sun Wei Gao Yi Tu",                 1280),
    # —— 书法 ——
    ("assets/images/calligraphy/jiuchengqian.jpg", None,                 "Jiucheng Palace Liquan Inscription", 1920),
    ("assets/images/calligraphy/duobaota.jpg",     "MET LC-1977 375 13 at-001.jpg", "Yan Zhenqing Duobao stele", 1280),
    ("assets/images/calligraphy/ziyutie.jpg",      None,                 "Huaisu Autobiography calligraphy",  1920),
    # —— 文物 ——
    ("assets/images/artifacts/sancai-camel.jpg",  None,                  "Tang Sancai Camel",                 1280),
    ("assets/images/artifacts/manaobei.jpg",      None,                  "beast head agate cup Tang",         500),
    ("assets/images/artifacts/wuma-hu.jpg",       None,                  "Tang silver ewer dancing horse",    500),
    ("assets/images/artifacts/mise-ci.jpg",       None,                  "Mise ware celadon",                 500),
    ("assets/images/artifacts/zhaoling.jpg",      None,                  "Zhao Ling six steeds",              1280),
    # —— 敦煌 / 建筑 ——
    ("assets/images/dunhuang/mogao.jpg",          None,                  "Mogao caves Dunhuang",              1920),
    ("assets/images/dunhuang/tang-mural.jpg",     None,                  "Dunhuang Tang mural painting",      1920),
    ("assets/images/architecture/foguangsi.jpg",  None,                  "Foguang Temple Wutai",              1280),
    ("assets/images/architecture/daminggong.jpg", None,                  "Daming Palace",                     1920),
    # —— 典籍 / 地图 ——
    ("assets/images/books/diamond-sutra.jpg",     None,                  "Diamond Sutra 868",                 1920),
    ("assets/images/maps/tang-map.jpg",           None,                  "Tang dynasty map",                  1920),
    ("assets/images/maps/changan.jpg",            None,                  "Chang'an Tang dynasty city",        1920),
]


def api(params, retries=5):
    params = dict(params)
    params.update({"format": "json", "formatversion": "2", "maxlag": "5"})
    url = API + "?" + urllib.parse.urlencode(params)
    wait = 3.0
    for i in range(retries):
        try:
            req = urllib.request.Request(url, headers=UA)
            with urllib.request.urlopen(req, timeout=30) as r:
                return json.loads(r.read().decode())
        except urllib.error.HTTPError as e:
            if e.code in (429, 503):
                print(f"    … {e.code}，等待 {wait:.0f}s", flush=True)
                time.sleep(wait)
                wait = min(wait * 2, 40)
                continue
            raise
        except Exception:
            time.sleep(wait)
            wait = min(wait * 2, 40)
    raise RuntimeError("API 多次失败")


def std_width(w):
    return 1920 if w >= 1600 else (1280 if w >= 900 else 500)


def thumb_url(title, width):
    """一次请求取 imageinfo + 指定宽度缩略图。"""
    data = api({
        "action": "query", "titles": f"File:{title}",
        "prop": "imageinfo", "iiprop": "url|extmetadata|size|mime",
        "iiurlwidth": std_width(width),
    })
    pages = data.get("query", {}).get("pages", [])
    if not pages or "imageinfo" not in pages[0]:
        return None
    info = pages[0]["imageinfo"][0]
    meta = info.get("extmetadata", {})
    return {
        "title": pages[0]["title"],
        "thumb": info.get("thumburl") or info["url"],
        "orig": info["url"],
        "license": STRIP((meta.get("LicenseShortName") or {}).get("value", "")),
        "artist": STRIP((meta.get("Artist") or {}).get("value", ""))[:120],
        "w": info.get("width"), "h": info.get("height"),
        "mime": info.get("mime", ""),
    }


def rest_search(query, limit=10):
    """REST 搜索端点（不限流），返回 File: 标题列表。"""
    url = ("https://commons.wikimedia.org/w/rest.php/v1/search/page?q="
           + urllib.parse.quote(query) + f"&limit={limit}")
    try:
        req = urllib.request.Request(url, headers=UA)
        with urllib.request.urlopen(req, timeout=20) as r:
            d = json.loads(r.read().decode())
        return [p.get("title", "") for p in d.get("pages", [])
                if p.get("title", "").startswith("File:")]
    except Exception:  # noqa: BLE001
        return []


def search_one(query, width):
    """REST 找标题 → action API 取 imageinfo（带退避）。"""
    titles = rest_search(query)
    # 备用：action search
    if not titles:
        try:
            data = api({
                "action": "query", "generator": "search", "gsrnamespace": 6,
                "gsrsearch": query, "gsrlimit": 8,
            })
            pages = sorted((data.get("query") or {}).get("pages", {}).values()
                           if isinstance((data.get("query") or {}).get("pages"), dict)
                           else (data.get("query") or {}).get("pages", []),
                           key=lambda p: p.get("index", 99))
            titles = [p.get("title", "") for p in pages]
        except Exception:  # noqa: BLE001
            titles = []
    for t in titles:
        if not t.lower().endswith((".jpg", ".jpeg", ".png")):
            continue
        try:
            info = thumb_url(t.replace("File:", ""), width)
        except Exception:  # noqa: BLE001
            continue
        if info and info["mime"] in ("image/jpeg", "image/png"):
            yield info
        time.sleep(0.3)


def download(url, dest, retries=3):
    os.makedirs(os.path.dirname(dest), exist_ok=True)
    for i in range(retries):
        try:
            req = urllib.request.Request(url, headers=UA)
            with urllib.request.urlopen(req, timeout=60) as r:
                data = r.read()
            if len(data) < 2048:
                raise RuntimeError(f"响应过小({len(data)}B)")
            with open(dest, "wb") as f:
                f.write(data)
            return len(data)
        except Exception as e:  # noqa: BLE001
            print(f"    !! 下载重试 {i+1}: {e}", file=sys.stderr, flush=True)
            time.sleep(3 * (i + 1))
    return 0


def main():
    only = sys.argv[1] if len(sys.argv) > 1 else None
    results = []
    meta_path = os.path.join(ROOT, "data", "images_meta.json")
    if os.path.exists(meta_path) and only:
        results = json.load(open(meta_path, encoding="utf-8"))

    for rel, title, query, width in TARGETS:
        if only and only not in rel:
            continue
        dest = os.path.join(ROOT, rel)
        if os.path.exists(dest) and os.path.getsize(dest) > 2048 and not only:
            print(f"= {rel} 已存在，跳过", flush=True)
            continue
        print(f"→ {rel}", flush=True)
        cand = None
        try:
            if title:
                cand = thumb_url(title, width)
            if not cand:
                for c in search_one(query, width):
                    if c["mime"] in ("image/jpeg", "image/png"):
                        cand = c
                        break
        except Exception as e:  # noqa: BLE001
            print(f"    ?? 查询失败: {e}", file=sys.stderr, flush=True)
        if not cand:
            print("    -- 未找到", flush=True)
            results = [r for r in results if r["path"] != rel]
            results.append({"path": rel, "status": "not_found", "query": query})
            continue
        size = download(cand["thumb"], dest)
        results = [r for r in results if r["path"] != rel]
        results.append({
            "path": rel,
            "status": "ok" if size else "download_failed",
            "commons_file": cand["title"].replace("File:", ""),
            "commons_page": "https://commons.wikimedia.org/wiki/" +
                            urllib.parse.quote(cand["title"].replace(" ", "_")),
            "license": cand["license"],
            "artist": cand["artist"],
            "original_px": f"{cand['w']}x{cand['h']}",
            "downloaded_url": cand["thumb"],
            "bytes": size,
        })
        print(f"    {'OK' if size else 'FAIL'} {size}B  {cand['license']}  {cand['title']}", flush=True)
        time.sleep(1.2)

    with open(meta_path, "w", encoding="utf-8") as f:
        json.dump(results, f, ensure_ascii=False, indent=2)
    ok_n = sum(1 for r in results if r["status"] == "ok")
    print(f"\n完成：{ok_n}/{len(results)} 成功", flush=True)


if __name__ == "__main__":
    main()
