#!/usr/bin/env python3
"""下载 Wikimedia Commons 开放许可图片并优化（ImageMagick），记录版权。
用法: python3 scripts/download_assets.py
"""
import json, os, subprocess, sys, time, urllib.request, urllib.parse

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
UA = {"User-Agent": "SuiDynastySite/1.0 (educational project; image download)"}
API = "https://commons.wikimedia.org/w/api.php?"

# (源文件, 保存相对路径, 中文标题, 作者, 许可)
IMAGES = [
 ("File:Sui_Wendi_Tang.jpg", "portraits/sui-wendi.jpg", "隋文帝杨坚像", "Yan Li-pen（传）", "Public domain"),
 ("File:Sui_Yangdi_Tang.jpg", "portraits/sui-yangdi.jpg", "隋炀帝杨广像", "佚名（传唐画）", "Public domain"),
 ("File:TangGaozu.jpg", "portraits/tang-gaozu.jpg", "唐高祖李渊像", "佚名", "Public domain"),
 ("File:隋大儒文中子王通.png", "portraits/wang-tong.jpg", "隋代大儒文中子王通像（清宫殿藏本）", "清代宫殿藏绘本", "Public domain"),
 ("File:Stroll_About_InSpring.jpg", "art/youchun-tu.jpg", "《游春图》（旧题展子虔作）", "展子虔（旧题）", "Public domain"),
 ("File:ZhiYong1000charcter.Color.jpg", "art/zhiyong-qianziwen.jpg", "智永《真草千字文》（彩色局部）", "释智永（7世纪）", "Public domain"),
 ("File:隋-唐 白瓷缽-Bowl MET DP342509.jpg", "artifacts/white-porcelain-bowl.jpg", "隋-唐 白瓷钵", "大都会艺术博物馆藏", "CC0 1.0（The Met 开放获取）"),
 ("File:隋鎏金铜菩萨立像.jpg", "artifacts/gilt-bronze-bodhisattva.jpg", "隋鎏金铜菩萨立像", "见维基共享资源条目", "CC BY-SA 4.0"),
 ("File:Anji_Bridge,_Zhao_County,_2020-09-06_05.jpg", "ruins/zhaozhou-bridge.jpg", "赵州桥（安济桥）", "见维基共享资源条目", "CC BY-SA 4.0"),
 ("File:20240815 Site of Hanjia Granary 01.jpg", "ruins/hanjia-granary.jpg", "含嘉仓城遗址", "见维基共享资源条目", "CC BY-SA 4.0"),
 ("File:20240815 Site of Huiluo Granary 04.jpg", "ruins/huiluo-granary.jpg", "回洛仓城遗址", "见维基共享资源条目", "CC BY-SA 4.0"),
 ("File:20251018 Site of Dingding Gate 01.jpg", "ruins/dingding-gate.jpg", "定鼎门遗址", "见维基共享资源条目", "CC BY-SA 4.0"),
 ("File:隋泰陵 2024-11-24 01.jpg", "ruins/tailing.jpg", "隋泰陵（隋文帝陵）", "见维基共享资源条目", "CC BY-SA 4.0"),
 ("File:大運河.png", "maps/sui-tang-canal.png", "隋唐大运河示意图", "见维基共享资源条目", "CC BY-SA 4.0"),
 ("File:Cheui_Dynasty_581_CE.png", "maps/sui-dynasty-609.png", "隋朝疆域图（609年）", "Iscarian 等（中文维基历史地图系列）", "CC BY 3.0"),
 ("File:隋滅陳形勢圖.png", "maps/sui-mie-chen.png", "隋灭陈形势图", "见维基共享资源条目", "CC BY-SA 3.0"),
 ("File:Luoyang at Tang dynasty.jpg", "maps/luoyang-tang.jpg", "隋唐时期洛阳城（历史参考图）", "见维基共享资源条目", "CC BY-SA 3.0"),
 ("File:Grand Canal Gongchen Hangzhou.webm", "canal/gongchen-bridge.jpg", "今日大运河：杭州拱宸桥段（视频截图）", "Charlie fong", "CC BY-SA 4.0"),
]

def api(params):
    url = API + urllib.parse.urlencode(params)
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=30) as r:
        return json.loads(r.read().decode())

def get_imageinfo(title):
    j = api({"action": "query", "titles": title, "prop": "imageinfo",
             "iiprop": "url|size|extmetadata", "iiextmetadatafilter": "Artist|LicenseShortName|License",
             "iiurlwidth": "1400", "format": "json"})
    p = list(j["query"]["pages"].values())[0]
    ii = (p.get("imageinfo") or [{}])[0]
    em = ii.get("extmetadata", {})
    artist = str(em.get("Artist", {}).get("value", "") or "")
    import re
    artist = re.sub(r"<[^>]+>", "", artist).strip()[:80]
    lic = em.get("LicenseShortName", {}).get("value", "")
    return {"url": ii.get("thumburl") or ii.get("url"), "artist": artist,
            "lic": lic, "w": ii.get("thumbwidth") or ii.get("width"),
            "page": "https://commons.wikimedia.org/wiki/" + urllib.parse.quote(title.replace(" ", "_"))}

def download(url, dest, tries=3):
    for i in range(tries):
        try:
            req = urllib.request.Request(url, headers=UA)
            with urllib.request.urlopen(req, timeout=60) as r, open(dest, "wb") as f:
                f.write(r.read())
            return True
        except Exception as e:
            print(f"  重试 {i+1}: {e}", file=sys.stderr)
            time.sleep(3 + 3 * i)
    return False

def optimize(path):
    """ImageMagick 优化：方向矫正、去元数据、限宽、压缩"""
    ext = os.path.splitext(path)[1].lower()
    try:
        if ext in (".jpg", ".jpeg"):
            subprocess.run(["magick", path, "-auto-orient", "-strip",
                            "-resize", "1400x1400>", "-quality", "80", path], check=True)
        elif ext == ".png":
            subprocess.run(["magick", path, "-auto-orient", "-strip",
                            "-resize", "1400x1400>", path], check=True)
        elif ext == ".webp":
            subprocess.run(["magick", path, "-auto-orient", "-strip",
                            "-resize", "1400x1400>", "-quality", "82", path], check=True)
    except Exception as e:
        print(f"  优化失败 {path}: {e}", file=sys.stderr)

def main():
    records = []
    for src, rel, title, artist_hint, lic_hint in IMAGES:
        dest = os.path.join(ROOT, "assets/images", rel)
        os.makedirs(os.path.dirname(dest), exist_ok=True)
        try:
            info = get_imageinfo(src)
        except Exception as e:
            print(f"[跳过] {src}: {e}", file=sys.stderr)
            records.append({"file": rel, "title": title, "error": str(e)[:60]})
            continue
        url = info["url"]
        if not url:
            print(f"[跳过] {src}: 无URL", file=sys.stderr)
            records.append({"file": rel, "title": title, "error": "no url"})
            continue
        # 视频缩略图按 jpg 保存
        if src.endswith(".webm"):
            url = url  # thumburl 已是 jpg 帧
        ok = download(url, dest)
        if ok:
            optimize(dest)
            kb = os.path.getsize(dest) // 1024
            print(f"[OK] {rel} ({kb} KB) {info['lic']}")
        else:
            print(f"[失败] {rel}", file=sys.stderr)
            continue
        records.append({"file": rel, "title": title, "source_file": src,
                        "artist": info["artist"] or artist_hint,
                        "license": info["lic"] or lic_hint, "page": info["page"],
                        "usage_note": "仅用于非商业历史学习网站"})
        time.sleep(1.2)
    os.makedirs(os.path.join(ROOT, "data"), exist_ok=True)
    with open(os.path.join(ROOT, "data/images.json"), "w", encoding="utf-8") as f:
        json.dump(records, f, ensure_ascii=False, indent=1)
    print(f"完成：{sum(1 for r in records if 'error' not in r)}/{len(IMAGES)} 张")

if __name__ == "__main__":
    main()
