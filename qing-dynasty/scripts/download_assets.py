#!/usr/bin/env python3
"""下载清朝网站所需的开放许可图片并生成 data/images.json 清单。
来源：Wikimedia Commons（公有领域 / CC BY / CC BY-SA）。
用法：python3 scripts/download_assets.py [--only-missing]
  --only-missing  仅下载本地缺失（或损坏）的目标，清单与既有 data/images.json 合并；
                  缺省为全量重下并重建清单。
说明：本机若无 ImageMagick（magick/convert），自动跳过转码步骤，直接保留
      Special:FilePath 下载的原件（第 3 轮起；此前历轮「下载失败」多因此中断）。
"""
import json
import os
import shutil
import subprocess
import sys
import time
import urllib.parse

BASE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
UA = "QingDynastyStudySite/1.0 (educational; non-commercial)"
COMMONS = "https://commons.wikimedia.org/wiki/Special:FilePath/"

# (commons 文件标题, 站内相对路径, 目标宽度)
TARGETS = [
    # ---- 帝王像（均为宫廷画家/佚名，公有领域）----
    ("File:清 佚名 《清太祖天命皇帝朝服像》.jpg", "assets/images/portraits/nurhaci.jpg", 900),
    ("File:清 佚名 《清太宗崇德皇帝朝服像》.jpg", "assets/images/portraits/hongtaiji.jpg", 900),
    ("File:清世祖顺治皇帝朝服像.jpg", "assets/images/portraits/shunzhi.jpg", 900),
    ("File:清圣祖康熙皇帝朝服像.jpg", "assets/images/portraits/kangxi.jpg", 900),
    ("File:雍正朝服像轴.jpg", "assets/images/portraits/yongzheng.jpg", 900),
    ("File:清 郎世宁绘《清高宗乾隆帝朝服像》.jpg", "assets/images/portraits/qianlong.jpg", 900),
    ("File:清 佚名 《清仁宗嘉庆皇帝朝服像》.jpg", "assets/images/portraits/jiaqing.jpg", 900),
    ("File:清人画旻宁朝服像轴.png", "assets/images/portraits/daoguang.jpg", 900),
    ("File:《咸丰皇帝朝服像》.jpg", "assets/images/portraits/xianfeng.jpg", 900),
    ("File:清 佚名 《清穆宗同治皇帝朝服像》.jpg", "assets/images/portraits/tongzhi.jpg", 900),
    ("File:光绪帝.jpg", "assets/images/portraits/guangxu.jpg", 900),
    ("File:溥仪.jpg", "assets/images/portraits/puyi.jpg", 900),
    ("File:Empress Dowager Cixi (c. 1890).jpg", "assets/images/portraits/cixi.jpg", 900),
    # ---- 历史人物 ----
    ("File:Portrait of Lin Zexu.jpeg", "assets/images/figures/lin-zexu.jpg", 700),
    ("File:Zuo Zongtang 1875.jpg", "assets/images/figures/zuo-zongtang.jpg", 700),
    ("File:Tseng Kwo-Fan.tif", "assets/images/figures/zeng-guofan.jpg", 700),
    ("File:Li Hung Chang in 1896.jpg", "assets/images/figures/li-hongzhang.jpg", 700),
    ("File:張之洞朝服照.jpg", "assets/images/figures/zhang-zhidong.jpg", 700),
    ("File:Hong Xiuquan.jpg", "assets/images/figures/hong-xiuquan.jpg", 700),
    ("File:DengXiChang CHN.png", "assets/images/figures/deng-shichang.jpg", 700),
    ("File:Di Ruchang.jpg", "assets/images/figures/ding-ruchang.jpg", 700),
    ("File:Guan Tianpei.jpg", "assets/images/figures/guan-tianpei.jpg", 700),
    ("File:Feng Zicai.jpg", "assets/images/figures/feng-zicai.jpg", 700),
    ("File:Sengge Rinchen.jpg", "assets/images/figures/sengge-rinchen.jpg", 700),
    ("File:Prince Gong.jpg", "assets/images/figures/prince-gong.jpg", 800),
    ("File:Dorgon, the Prince Rui (17th century).jpg", "assets/images/figures/dorgon.jpg", 700),
    ("File:Wei Yuan.png", "assets/images/figures/wei-yuan.jpg", 700),
    ("File:Kang Yu-wei cph.3a36142.jpg", "assets/images/figures/kang-youwei.jpg", 700),
    ("File:MinistroDeJusticiaLiangQichao.jpg", "assets/images/figures/liang-qichao.jpg", 700),
    ("File:Tansitong.jpg", "assets/images/figures/tan-sitong.jpg", 700),
    ("File:严复.jpg", "assets/images/figures/yan-fu.jpg", 700),
    ("File:Pu Songling Portrait.jpg", "assets/images/figures/pu-songling.jpg", 700),
    ("File:Xu Shou.jpg", "assets/images/figures/xu-shou.jpg", 700),
    ("File:1918年詹天佑.jpg", "assets/images/figures/zhan-tianyou.jpg", 600),
    ("File:Gu yanwu.jpg", "assets/images/figures/gu-yanwu.jpg", 700),
    ("File:Portrait of Oboi.jpg", "assets/images/figures/aobai.jpg", 700),
    ("File:Dodo, Prince Yu.JPG", "assets/images/figures/dodo.jpg", 700),
    # ---- 晚清使臣与新政人物（第 2 轮新增）----
    ("File:Zeng Jize.jpg", "assets/images/figures/zeng-jize.jpg", 700),
    ("File:Wu Tingfang by Gutekunst 1902 (cropped).jpg", "assets/images/figures/wu-tingfang.jpg", 700),
    ("File:Tang Shaoyi.jpg", "assets/images/figures/tang-shaoyi.jpg", 600),
    ("File:SXH001.jpg", "assets/images/figures/sheng-xuanhuai.jpg", 700),
    # ---- 绘画 ----
    ("File:Prosperous Suzhou.jpg", "assets/images/paintings/gusu-fanhua-tu.jpg", 3600),
    ("File:乾隆大阅图.jpg", "assets/images/paintings/qianlong-dayue.jpg", 1400),
    ("File:The Qianlong Emperor in Ceremonial Armour on Horseback.jpg", "assets/images/paintings/qianlong-mayu.jpg", 1200),
    ("File:The Yongzheng Emperor Offering Sacrifices at the Altar of the God of Agriculture.jpg", "assets/images/paintings/yongzheng-gengji.jpg", 900),
    ("File:Peonies by Yun Shouping.jpg", "assets/images/paintings/yun-shouping-mudan.jpg", 1000),
    ("File:Wang Shimin-After Wang Wei's Snow Over Rivers and Mountains.jpg", "assets/images/paintings/wang-shimin.jpg", 1000),
    ("File:Lotus and Birds by Zhu Da.jpg", "assets/images/paintings/bada-lotus.jpg", 800),
    ("File:Hongloumeng Tuyong Hua Xiren.jpg", "assets/images/paintings/hongloumeng-xiren.jpg", 1000),
    ("File:Caligraphical work of Zheng Xie.jpg", "assets/images/paintings/zheng-xie.jpg", 1000),
    # ---- 建筑 ----
    ("File:Hall of Supreme Harmony, Forbidden City, from southeast.jpg", "assets/images/architecture/taihe-dian.jpg", 1600),
    ("File:Yuanmingyuan Ruins of Dashuifa 20120715.JPG", "assets/images/architecture/dashuifa.jpg", 1600),
    ("File:Temple of Heaven 20160323_01.jpg", "assets/images/architecture/tiantan-qiannian.jpg", 1400),
    ("File:Mukden Palace drone view 5 (cropped & rotated).jpg", "assets/images/architecture/mukden-palace.jpg", 1600),
    ("File:颐和园万寿山佛香阁.jpg", "assets/images/architecture/foxiangge.jpg", 1400),
    ("File:Eastern Qing Tombs.jpg", "assets/images/architecture/qing-dongling.jpg", 1400),
    ("File:Hangzhou Wenlan Pavilion 20161002.jpg", "assets/images/architecture/wenlan-ge.jpg", 1200),
    ("File:Palace of Heavenly Purity (20220218132818).jpg", "assets/images/architecture/qianqing-gong.jpg", 1400),
    # ---- 文物 ----
    ("File:金瓯永固杯 故宫珍宝馆.jpg", "assets/images/artifacts/jinou-bei.jpg", 1000),
    ("File:Qing Dynasty-2000 wen-1859.jpg", "assets/images/artifacts/coin-1859.jpg", 700),
    # ---- 历史照片与事件 ----
    ("File:The Signing of the Treaty of Nanking.jpg", "assets/images/history/tiaoyue-nanking.jpg", 1600),
    ("File:HMS Cornwallis and Squadron in Nanking.jpg", "assets/images/history/cornwallis-nanking.jpg", 1200),
    ("File:《辛丑条约》签字时的情景.jpg", "assets/images/history/xinchou-tiaoyue.jpg", 900),
    ("File:Beijing 1900.jpg", "assets/images/history/beijing-1900.jpg", 1400),
    ("File:Port Arthur Massacre.jpg", "assets/images/history/lushun.jpg", 700),
    ("File:海兰泡惨案.jpg", "assets/images/history/hailanpao.jpg", 600),
    ("File:LordMacartneyEmbassyToChina1793.jpg", "assets/images/history/macartney.jpg", 1400),
    ("File:Jesuites en chine.jpg", "assets/images/history/jesuits.jpg", 700),
    ("File:Hubei New Army honor guards and military band.jpg", "assets/images/history/new-army.jpg", 800),
    ("File:Zongli Yamen.jpg", "assets/images/history/zongli-yamen.jpg", 800),
    ("File:《载湉读书像》.jpg", "assets/images/history/zaitian.jpg", 900),
    ("File:W. A. P. Martin & faculty.jpg", "assets/images/history/tongwen-guan.jpg", 1400),
    ("File:ChineseSoldierByWilliamAlexander1793.JPG", "assets/images/history/qing-soldier-1793.jpg", 900),
    ("File:ChinesischeFrau ausHongkong.jpg", "assets/images/history/woman-hk.jpg", 900),
    ("File:清朝中國的婦女、小孩和女僕.jpg", "assets/images/history/qing-family.jpg", 800),
    ("File:雨下的清朝人.jpg", "assets/images/history/queue-rain.jpg", 800),
    ("File:The Complete Library in Four Sections (Siku Quanshu) WDL3020.jpg", "assets/images/history/siku-quanshu.jpg", 900),
    ("File:Haiguotuzhi.jpg", "assets/images/history/haiguotuzhi.jpg", 900),
    ("File:Da qing di guo quan tu - btv1b531099163 (06 of 37).jpg", "assets/images/history/daqing-quan-tu.jpg", 2400),
    ("File:China Map 1717 Shandong.jpg", "assets/images/history/map1717.jpg", 700),
    # ---- 地图 ----
    ("File:Map-Qing Dynasty 1820.jpg", "assets/images/maps/qing-1820.jpg", 1600),
    ("File:Map-Qing Dynasty 1911.jpg", "assets/images/maps/qing-1911.jpg", 1600),
]


def curl(url, dest, timeout=90):
    for attempt in range(3):
        r = subprocess.run(
            ["curl", "-sSL", "-m", str(timeout), "-A", UA, "-o", dest, url],
            capture_output=True, text=True, timeout=timeout + 20,
        )
        if r.returncode == 0 and os.path.exists(dest) and os.path.getsize(dest) > 3000:
            return True
        time.sleep(3 * (attempt + 1))
    return False


def is_image(path):
    """魔数校验：JPEG / PNG / BMP（与 retry_images.py 一致）。"""
    try:
        with open(path, "rb") as f:
            head = f.read(4)
    except OSError:
        return False
    return head[:2] == b"\xff\xd8" or head[:4] == b"\x89PNG" or head[:2] == b"BM"


def has_imagemagick():
    return shutil.which("magick") or shutil.which("convert")


def meta_batch(titles):
    """批量取 imageinfo（许可、作者、原图URL）"""
    import urllib.parse as up
    qs = up.urlencode({
        "action": "query", "titles": "|".join(titles),
        "prop": "imageinfo", "iiprop": "url|size|mime|extmetadata", "format": "json",
    })
    url = "https://commons.wikimedia.org/w/api.php?" + qs
    out = subprocess.run(["curl", "-sS", "-m", "40", "-A", UA, url],
                         capture_output=True, text=True, timeout=60)
    return json.loads(out.stdout)


def clean_html(s):
    import re
    s = re.sub(r"<[^>]+>", "", s or "")
    return s.replace("&amp;", "&").replace("&lt;", "<").replace("&gt;", ">").strip()[:120]


def main():
    only_missing = "--only-missing" in sys.argv[1:]
    os.makedirs(os.path.join(BASE, "data"), exist_ok=True)
    mpath = os.path.join(BASE, "data", "images.json")
    manifest = []
    if os.path.exists(mpath):
        try:
            with open(mpath, encoding="utf-8") as f:
                manifest = json.load(f)
        except Exception:
            manifest = []
    by_local = {m.get("local"): m for m in manifest}

    todo = []
    for t in TARGETS:
        dest = os.path.join(BASE, t[1])
        if only_missing and os.path.exists(dest) and os.path.getsize(dest) > 3000 and is_image(dest):
            continue
        todo.append(t)
    if only_missing:
        print(f"--only-missing：{len(TARGETS)} 个目标中待下载 {len(todo)} 个")
    if not todo:
        print("无缺失目标，清单保持不变。")
        return

    titles = [t for t, _, _ in todo]
    meta = {}
    for i in range(0, len(titles), 25):
        d = meta_batch(titles[i:i + 25])
        for p in d.get("query", {}).get("pages", {}).values():
            ii = (p.get("imageinfo") or [{}])[0]
            em = ii.get("extmetadata", {})
            meta[p.get("title")] = {
                "license": em.get("LicenseShortName", {}).get("value", "?"),
                "artist": clean_html(em.get("Artist", {}).get("value", "")),
                "credit": clean_html(em.get("Credit", {}).get("value", "")),
                "orig_url": ii.get("url"),
                "orig_w": ii.get("width"), "orig_h": ii.get("height"),
                "desc_url": f"https://commons.wikimedia.org/wiki/{urllib.parse.quote(p.get('title','').replace(' ', '_'))}",
            }
        time.sleep(2)

    conv = has_imagemagick()
    if not conv:
        print("[warn] 未检测到 ImageMagick（magick/convert），跳过转码，直接保留下载原件。")
    ok = fail = 0
    for i, (title, dest_rel, width) in enumerate(todo):
        path = os.path.join(BASE, dest_rel)
        os.makedirs(os.path.dirname(path), exist_ok=True)
        tmp = path + ".tmp"
        url = COMMONS + urllib.parse.quote(title) + (f"?width={width}" if width else "")
        got = curl(url, tmp)
        if got and is_image(tmp):
            if conv:
                # 统一转 jpeg、去元数据、限宽
                r = subprocess.run(
                    ["magick" if shutil.which("magick") else "convert", tmp, "-auto-orient",
                     "-resize", f"{width}x{width}>", "-strip", "-quality", "84", path],
                    capture_output=True, text=True, timeout=120)
                os.remove(tmp)
                good = r.returncode == 0 and os.path.getsize(path) > 3000
            else:
                os.replace(tmp, path)
                good = os.path.getsize(path) > 3000
            if good:
                m = meta.get(title, {})
                by_local[dest_rel] = {
                    "local": dest_rel,
                    "commons_title": title,
                    "license": m.get("license", "?"),
                    "artist": m.get("artist", ""),
                    "desc_url": m.get("desc_url", ""),
                    "download_width": width,
                    "bytes": os.path.getsize(path),
                }
                ok += 1
                print(f"[ok] {dest_rel} ({os.path.getsize(path)//1024}KB)")
            else:
                fail += 1
                print(f"[conv-fail] {dest_rel}")
        else:
            if os.path.exists(tmp):
                os.remove(tmp)
            fail += 1
            print(f"[FAIL] {title}")
        time.sleep(0.8)

    manifest = list(by_local.values())
    with open(mpath, "w", encoding="utf-8") as f:
        json.dump(manifest, f, ensure_ascii=False, indent=2)
    print(f"\n完成：成功 {ok} / 失败 {fail}，清单已写入 data/images.json（合计 {len(manifest)} 条）")


if __name__ == "__main__":
    main()
