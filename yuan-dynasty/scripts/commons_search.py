#!/usr/bin/env python3
"""在 Wikimedia Commons 检索候选图片元数据（不下载），带 429 退避重试。
输出 data/commons_candidates.json 并打印精简清单。"""
import json, re, time, urllib.parse, urllib.request, pathlib

API = "https://commons.wikimedia.org/w/api.php"
UA = "YuanDynastySiteResearch/1.0 (educational, non-commercial)"
OUT = pathlib.Path(__file__).resolve().parent.parent / "data" / "commons_candidates.json"

ITEMS = [
    ("kublai_portrait",      "Kublai Khan"),
    ("yuan_emperors_album",  "Yuan dynasty emperor portrait"),
    ("yuan_shundi",          "Yuan Shundi portrait"),
    ("yuan_chengzong",       "Yuan Chengzong portrait"),
    ("yuan_renzong",         "Yuan Renzong portrait"),
    ("genghis_portrait",     "Genghis Khan portrait"),
    ("zhao_mengfu",          "Zhao Mengfu"),
    ("qiu_chuji",            "Qiu Chuji"),
    ("fuchun",               "Dwelling in the Fuchun Mountains"),
    ("huang_gongwang",       "Huang Gongwang"),
    ("ni_zan",               "Ni Zan painting"),
    ("wang_meng",            "Wang Meng Yuan painter"),
    ("wu_zhen",              "Wu Zhen painter"),
    ("chaoyuan_mural",       "Yongle palace mural"),
    ("yongle_palace",        "Yongle Palace Ruicheng"),
    ("blue_white_plum_vase", "blue and white plum vase Yuan"),
    ("blue_white_jar",       "Yuan blue and white jar"),
    ("longquan_yuan",        "Longquan celadon Yuan"),
    ("zhongtong_note",       "Zhongtong yuanbao jiaochao"),
    ("zhiyuan_note",         "Zhiyuan tongxing baochao"),
    ("dayuan_coin",          "Dayuan Tongbao"),
    ("juyunguan",            "Juyongguan Cloud Terrace"),
    ("yuan_dadu",            "Yuan Dadu"),
    ("yuan_xanadu",          "Yuan Shangdu"),
    ("dengfeng_obs",         "Dengfeng Observatory"),
    ("marco_polo_book",      "Marco Polo Travels manuscript"),
    ("mokosurai",            "Moko Shurai Ekotoba"),
    ("phagspa_stele",        "Phagspa script"),
    ("doue_illust",          "Dou E Yuan"),
    ("secret_history",       "Secret History of the Mongols"),
    ("quanzhou",             "Quanzhou Kaiyuan temple"),
    ("yuan_map",             "Yuan dynasty map"),
    ("yuan_zaqian_brick",    "Yuan dynasty zaju brick"),
    ("dadu_he",              "Tongzhou Grand Canal Yuan"),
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
            code = getattr(e, "code", None)
            if code == 429 or "Too Many" in str(e):
                wait = 3 * (i + 1)
                print(f"   [429, retry in {wait}s]")
                time.sleep(wait)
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
                    "title": p.get("title", ""),
                    "license": clean("LicenseShortName"),
                    "artist": clean("Artist"),
                    "w": ii.get("thumbwidth"), "h": ii.get("thumbheight"),
                    "size": ii.get("size"), "mime": ii.get("mime"),
                    "thumb": ii.get("thumburl", ""),
                    "page": ii.get("descriptionurl", ""),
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
