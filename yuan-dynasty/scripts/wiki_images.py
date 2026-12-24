#!/usr/bin/env python3
"""第三轮：经中文维基百科条目主图定位元朝相关图片。
批量 pageimages -> 批量 imageinfo（zh.wikipedia）-> 交叉核对 Commons 托管与许可。
输出 data/wiki_images.json 并打印清单。"""
import json, re, time, urllib.parse, urllib.request, pathlib

ZH = "https://zh.wikipedia.org/w/api.php"
CO = "https://commons.wikimedia.org/w/api.php"
UA = "YuanDynastySiteResearch/1.0 (educational, non-commercial)"
OUT = pathlib.Path(__file__).resolve().parent.parent / "data" / "wiki_images.json"

# (本地名, 维基条目标题)
TITLES = [
    ("shundi", "元顺帝"), ("renzong", "元仁宗"), ("chengzong", "元成宗"),
    ("wuzong", "元武宗"), ("mingzong", "元明宗"), ("wenzong", "元文宗"),
    ("ningzong", "元宁宗"), ("taiding", "元泰定帝"),
    ("tolui", "拖雷"), ("mongke", "蒙哥"), ("hulegu", "旭烈兀"), ("ariqboke", "阿里不哥"),
    ("kublai_wiki", "忽必烈"), ("genghis_wiki", "铁木真"),
    ("qiuchuji", "丘处机"), ("liubingzhong", "刘秉忠"), ("yeluchucai", "耶律楚材"),
    ("zhaomengfu_wiki", "赵孟頫"), ("guanhanqing", "关汉卿"), ("guoshoujing", "郭守敬"),
    ("tuotuo", "脱脱"), ("boyan", "伯颜"), ("wentianxiang", "文天祥"), ("zhuyuanzhang", "朱元璋"),
    ("marcopolo", "马可·波罗"), ("phagspa_person", "八思巴"),
    ("yonglepalace", "永乐宫"), ("chaoyuan", "永乐宫壁画"),
    ("juyunguan", "居庸关云台"), ("dadu", "元大都"), ("xanadu", "元上都"),
    ("bluewhite", "元青花"), ("yuanqu", "元曲"), ("doueyuan", "窦娥冤"), ("xixiangji", "西厢记"),
    ("fuchun_wiki", "富春山居图"), ("wangzhen", "王祯"), ("shoushili", "授时历"),
    ("zhongtong_note", "中统元宝交钞"), ("zhiyuan_note", "至元通行宝钞"),
    ("secret_history", "蒙古秘史"), ("wenei", "文永之役"), ("ekotoba", "蒙古袭来的绘词"),
    ("yashan", "崖山海战"), ("diaoyu", "钓鱼城之战"), ("sakya", "萨迦寺"),
    ("phagspa_script", "八思巴文"), ("moni", "摩尼光佛"), ("quanzhou", "泉州"),
    ("beiyuan", "北元"), ("yuanchao_map", "元朝"), ("menggu_map", "蒙古帝国"),
    ("zhenla", "真腊风土记"), ("jingshi", "经世大典"), ("dayuan_coin_wiki", "大元通宝"),
    ("zhanchi", "站赤"), ("dishi", "帝师"), ("zhenjin", "太子真金"),
    ("nongshu", "农书"), ("sishu", "四书章句集注"),
]

def api(base, params, tries=4):
    params = dict(params, format="json")
    url = base + "?" + urllib.parse.urlencode(params)
    for i in range(tries):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA})
            with urllib.request.urlopen(req, timeout=40) as r:
                return json.load(r)
        except Exception as e:
            if getattr(e, "code", None) == 429 or "Too Many" in str(e):
                time.sleep(4 * (i + 1))
            elif i == tries - 1:
                raise
            else:
                time.sleep(3)
    return {}

def clean(md, k):
    v = (md.get(k) or {}).get("value", "") or ""
    return re.sub(r"<[^>]+>", "", v).strip()[:70]

def chunks(lst, n):
    for i in range(0, len(lst), n):
        yield lst[i:i + n]

def main():
    # 1) 批量取条目主图
    page_img = {}   # wiki title -> image file title
    for chunk in chunks([t for _, t in TITLES], 25):
        data = api(ZH, {
            "action": "query", "titles": "|".join(chunk),
            "prop": "pageimages", "piprop": "thumbnail|name",
        })
        for p in (data.get("query", {}).get("pages") or {}).values():
            t = p.get("title")
            if p.get("pageimage"):
                page_img[t] = "File:" + p["pageimage"]
        time.sleep(1.2)

    img_titles = sorted(set(page_img.values()))
    print(f"条目主图 {len(page_img)}/{len(TITLES)}，去重后图片 {len(img_titles)} 张")

    # 2) zh.wikipedia imageinfo（许可、作者、缩略图）
    zh_info = {}
    for chunk in chunks(img_titles, 30):
        data = api(ZH, {
            "action": "query", "titles": "|".join(chunk),
            "prop": "imageinfo", "iiprop": "url|extmetadata|size|mime",
            "iiurlwidth": "1200",
        })
        for p in (data.get("query", {}).get("pages") or {}).values():
            ii = (p.get("imageinfo") or [{}])[0]
            md = ii.get("extmetadata", {})
            zh_info[p.get("title")] = {
                "title": p.get("title"), "license": clean(md, "LicenseShortName"),
                "artist": clean(md, "Artist"), "w": ii.get("thumbwidth"), "h": ii.get("thumbheight"),
                "mime": ii.get("mime"), "thumb": ii.get("thumburl", ""),
                "desc": clean(md, "ImageDescription"),
            }
        time.sleep(1.2)

    # 3) 交叉核对 Commons
    co_info = {}
    for chunk in chunks(img_titles, 30):
        data = api(CO, {
            "action": "query", "titles": "|".join(chunk),
            "prop": "imageinfo", "iiprop": "url|extmetadata|size|mime",
            "iiurlwidth": "1200",
        })
        for p in (data.get("query", {}).get("pages") or {}).values():
            ii = (p.get("imageinfo") or [{}])[0]
            md = ii.get("extmetadata", {})
            co_info[p.get("title")] = {
                "title": p.get("title"), "license": clean(md, "LicenseShortName"),
                "artist": clean(md, "Artist"), "w": ii.get("thumbwidth"), "h": ii.get("thumbheight"),
                "mime": ii.get("mime"), "thumb": ii.get("thumburl", ""),
                "desc": clean(md, "ImageDescription"),
            }
        time.sleep(1.2)

    # 4) 汇总
    out = {}
    for local, wiki_title in TITLES:
        img = page_img.get(wiki_title)
        row = {"wiki": wiki_title, "image": img}
        if img:
            z = zh_info.get(img, {})
            c = co_info.get(img)
            row["zh"] = {k: z.get(k) for k in ("license", "artist", "w", "h", "mime", "thumb", "desc")}
            row["commons"] = {k: c.get(k) for k in ("license", "artist", "w", "h", "mime", "thumb")} if c else None
        out[local] = row
        lic = (row.get("zh") or {}).get("license") or "—"
        co = "Commons✓" if row.get("commons") else "zh-local"
        w = (row.get("zh") or {}).get("w") or "?"
        h = (row.get("zh") or {}).get("h") or "?"
        print(f"{local:18s} <- {wiki_title:12s} {img or '(无主图)':52s} [{lic}] {co} {w}x{h}")

    OUT.write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"saved -> {OUT}")

if __name__ == "__main__":
    main()
