#!/usr/bin/env python3
"""第二轮候选检索：换用中英双语与替代词，补齐第一轮空结果的主题。"""
import json, re, time, urllib.parse, urllib.request, pathlib

API = "https://commons.wikimedia.org/w/api.php"
UA = "YuanDynastySiteResearch/1.0 (educational, non-commercial)"
OUT = pathlib.Path(__file__).resolve().parent.parent / "data" / "commons_candidates2.json"

ITEMS = [
    ("album_all",       "YuanEmperorAlbum"),
    ("qiu_chuji",       "丘处机"),
    ("chaoyuan",        "永乐宫"),
    ("chaoyuan2",       "朝元图"),
    ("bluewhite",       "元青花"),
    ("bluewhite_en",    "Yuan blue-and-white porcelain"),
    ("meiping",         "萧何月下追韩信"),
    ("longquan",        "龙泉窑 元"),
    ("note_zhongtong",  "中统元宝"),
    ("note_en",         "Yuan dynasty banknote"),
    ("juyunguan",       "居庸关"),
    ("dadu",            "元大都"),
    ("dadu_ruins",      "元大都城垣遗址"),
    ("xanadu",          "元上都"),
    ("xanadu_en",       "Xanadu Shangdu Yuan"),
    ("marco",           "Marco Polo Travels"),
    ("mokosurai",       "蒙古襲来絵詞"),
    ("mokosurai_en",    "Mongol invasions scroll ekotoba"),
    ("phagspa",         "八思巴文"),
    ("phagspa_en",      "Phagspa script stele"),
    ("secret",          "蒙古秘史"),
    ("quanzhou",        "泉州开元寺"),
    ("quanzhou_port",   "泉州 古港"),
    ("tonghui",         "通惠河"),
    ("hui通",            "会通河"),
    ("guo",             "郭守敬"),
    ("armillary",       "简仪 天文"),
    ("zhuyuanzhang",    "朱元璋 画像"),
    ("tuotuo",          "脱脱 元"),
    ("liubingzhong",    "刘秉忠"),
    ("karakorum",       "Karakorum balance bar"),
    ("maragha",         "Maragha observatory"),
    ("yuanmap",         "Yuan dynasty territory map"),
    ("qianxuan",        "钱选"),
    ("guanhanqing",     "关汉卿"),
    ("warsong",         "元杂剧 壁画"),
    ("yuan_tomb_mural", "元墓 壁画"),
    ("jam",             "站赤 驿站"),
    ("polo_capital",    "Cambaluc Khanbaliq"),
]

def api(params, tries=4):
    params = dict(params, format="json")
    url = API + "?" + urllib.parse.urlencode(params)
    for i in range(tries):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA})
            with urllib.request.urlopen(req, timeout=30) as r:
                return json.load(r)
        except Exception as e:
            if getattr(e, "code", None) == 429 or "Too Many" in str(e):
                time.sleep(3 * (i + 1))
            elif i == tries - 1:
                raise
            else:
                time.sleep(2)
    return {}

def main():
    results = {}
    for key, query in ITEMS:
        try:
            data = api({
                "action": "query", "generator": "search",
                "gsrsearch": query, "gsrnamespace": "6", "gsrlimit": "6",
                "prop": "imageinfo",
                "iiprop": "url|extmetadata|size|mime",
                "iiurlwidth": "1400",
            })
            pages = data.get("query", {}).get("pages", {})
            rows = []
            for p in sorted(pages.values(), key=lambda x: x.get("index", 99)):
                ii = (p.get("imageinfo") or [{}])[0]
                md = ii.get("extmetadata", {})
                def clean(k):
                    v = md.get(k, {}).get("value", "") or ""
                    return re.sub(r"<[^>]+>", "", v).strip()[:60]
                rows.append({
                    "title": p.get("title", ""), "license": clean("LicenseShortName"),
                    "artist": clean("Artist"), "w": ii.get("thumbwidth"), "h": ii.get("thumbheight"),
                    "size": ii.get("size"), "mime": ii.get("mime"),
                    "thumb": ii.get("thumburl", ""), "page": ii.get("descriptionurl", ""),
                })
            results[key] = {"query": query, "hits": rows}
            print(f"== {key}")
            for r in rows:
                print(f"   {r['title']}  [{r['license']}] {r['w']}x{r['h']}")
        except Exception as e:
            results[key] = {"query": query, "error": str(e)}
            print(f"== {key} ERROR {e}")
        time.sleep(1.4)
    OUT.write_text(json.dumps(results, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"saved -> {OUT}")

if __name__ == "__main__":
    main()
