#!/usr/bin/env python3
"""Wikimedia Commons 开放许可图片下载 v2：单次 generator 调用 + 429 指数退避。
产出: assets/images/<分类>/<slug>.jpg + credits.json + credits_table.html
"""
import json, os, re, time, urllib.parse, urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "assets", "images")
API = "https://commons.wikimedia.org/w/api.php"
UA = "WudaiShiguoEdU/1.0 (https://localhost; educational)"
OK_LICENSE = re.compile(r"public domain|CC0|CC[- ]BY", re.I)

TARGETS = [
    ("paintings", "hanxizai-yeyan", ["韩熙载夜宴图", "Han Xizai Night Revels Gu Hongzhong"]),
    ("paintings", "chongping-huiqi", ["重屏会棋图", "Zhou Wenju Double Screen chess"]),
    ("paintings", "dongyuan", ["夏景山口待渡图", "Dong Yuan Xia Jing", "董源 夏景"]),
    ("paintings", "jurran", ["巨然 秋山问道", "Ju Ran autumn mountains", "巨然"]),
    ("paintings", "jinghao", ["匡庐图 荆浩", "Jing Hao Lu Shan", "荆浩"]),
    ("paintings", "guantong", ["关仝 关山行旅", "Guan Tong travel mountains", "关仝"]),
    ("paintings", "zhaogan", ["赵干 江宁图", "Zhao Gan Jiangning", "赵干"]),
    ("paintings", "huangquan", ["黄筌 写生珍禽", "Huang Quan rare birds", "黄筌"]),
    ("paintings", "zhakou-panche", ["闸口盘车图", "Wei Xian water-powered winch"]),
    ("paintings", "jiuhua-tie", ["韭花帖", "Yang Ningshi Jiu Hua"]),
    ("portraits", "song-taizu", ["宋太祖坐像", "Song Taizu portrait", "宋太祖"]),
    ("portraits", "song-taizong", ["宋太宗坐像", "Song Taizong portrait", "宋太宗"]),
    ("portraits", "liyu", ["李煜 画像", "Li Yu portrait Southern Tang", "李中主"]),
    ("portraits", "zhaopu", ["赵普 画像", "Zhao Pu portrait"]),
    ("portraits", "qian-liu", ["钱镠 画像", "Qian Liu portrait", "钱武肃王"]),
    ("portraits", "qian-chu", ["钱俶 画像", "Qian Chu portrait", "钱弘俶"]),
    ("portraits", "chai-rong", ["柴荣", "周世宗 画像", "Guo Rong portrait"]),
    ("portraits", "li-cunxu", ["李存勖", "后唐庄宗 画像", "Li Cunxu"]),
    ("portraits", "zhu-wen", ["朱温", "后梁太祖 画像", "Zhu Wen"]),
    ("portraits", "feng-dao", ["冯道 画像", "Feng Dao portrait"]),
    ("dunhuang", "mogao-61", ["莫高窟第61窟", "Mogao Cave 61", "莫高窟 61"]),
    ("dunhuang", "mogao-98", ["莫高窟第98窟", "Mogao Cave 98"]),
    ("dunhuang", "mogao-ext", ["莫高窟", "Mogao Caves"]),
    ("dunhuang", "yaoshi-jingbian", ["Mogao Cave 61 Medicine Buddha", "第61窟 藥師經變", "Mogao Cave 061 North Wall"]),
    ("artifacts", "mise-ci", ["秘色瓷", "越窑 秘色", "Yue kiln secret color celadon"]),
    ("artifacts", "shu-shijing", ["蜀石经", "石室十三经", "Shu stone classics"]),
    ("artifacts", "baoqie-yijing", ["宝箧印经", "宝箧印陀罗尼经"]),
    ("artifacts", "diamond-sutra", ["Diamond Sutra 868", "金刚经 咸通", "Diamond Sutra"]),
    ("artifacts", "chen-princess", ["陈国公主", "Khitan princess tomb"]),
    ("places", "chenqiao", ["陈桥驿", "Chenqiao"]),
]


def api(params, tries=4):
    params = dict(params, format="json", action="query")
    url = API + "?" + urllib.parse.urlencode(params)
    for i in range(tries):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA})
            with urllib.request.urlopen(req, timeout=40) as r:
                return json.loads(r.read().decode())
        except urllib.error.HTTPError as e:
            if e.code == 429:
                wait = 8 * (i + 1)
                print(f"    429 限流，等待 {wait}s …", flush=True)
                time.sleep(wait)
                continue
            raise
        except Exception as e:
            print(f"    net err: {e}", flush=True)
            time.sleep(3 * (i + 1))
    return {}


def fetch_candidates(q):
    """单次调用：generator=search + imageinfo，返回候选文件信息列表。"""
    d = api({
        "generator": "search", "gsrsearch": q, "gsrnamespace": "6", "gsrlimit": "6",
        "prop": "imageinfo", "iiprop": "url|size|extmetadata|mime", "iiurlwidth": "1600",
    })
    out = []
    for p in (d.get("query", {}).get("pages", {}) or {}).values():
        iis = p.get("imageinfo")
        if not iis:
            continue
        ii = iis[0]
        if ii.get("mime") not in ("image/jpeg", "image/png"):
            continue
        em = ii.get("extmetadata", {}) or {}
        lic = ((em.get("LicenseShortName") or {}).get("value") or "")
        if not OK_LICENSE.search(lic):
            continue
        artist = re.sub(r"<[^>]+>", "", (em.get("Artist") or {}).get("value") or "").strip()
        out.append({
            "title": p.get("title", ""),
            "url": ii.get("thumburl") or ii.get("url"),
            "page": ii.get("descriptionurl") or "",
            "license": lic, "artist": artist[:80],
            "w": ii.get("thumbwidth") or ii.get("width") or 0,
        })
    # 优先大图
    out.sort(key=lambda x: -x["w"])
    return out


def download(url, path, tries=2):
    for i in range(tries):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA})
            with urllib.request.urlopen(req, timeout=60) as r:
                data = r.read()
            if len(data) < 8000:
                return False
            with open(path, "wb") as f:
                f.write(data)
            return True
        except Exception as e:
            print(f"    download err: {e}", flush=True)
            time.sleep(2 * (i + 1))
    return False


def main():
    os.makedirs(OUT, exist_ok=True)
    cpath = os.path.join(OUT, "credits.json")
    credits = json.load(open(cpath, encoding="utf-8")) if os.path.exists(cpath) else []
    done = {c["slug"] for c in credits}
    for cat, slug, queries in TARGETS:
        if slug in done:
            print(f"= {slug}: 已存在")
            continue
        got = None
        for q in queries:
            cands = fetch_candidates(q)
            time.sleep(1.6)
            if cands:
                got = cands[0]
                break
        if not got:
            print(f"! {slug}: 未找到")
            continue
        os.makedirs(os.path.join(OUT, cat), exist_ok=True)
        ext = ".png" if got["url"].lower().split("?")[0].endswith(".png") else ".jpg"
        path = os.path.join(OUT, cat, slug + ext)
        if not download(got["url"], path):
            print(f"! {slug}: 下载失败")
            continue
        credits.append({"slug": slug, "cat": cat, "file": f"assets/images/{cat}/{slug}{ext}",
                        "commons_title": got["title"], "source_page": got["page"],
                        "license": got["license"], "artist": got["artist"]})
        json.dump(credits, open(cpath, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
        print(f"+ {slug}: {got['title']} [{got['license']}]")
        time.sleep(1.2)
    rows = []
    for c in sorted(credits, key=lambda x: (x["cat"], x["slug"])):
        rows.append(f'<tr><td><code>{c["file"]}</code></td>'
                    f'<td><a href="{c["source_page"]}" rel="noopener" target="_blank">{c["commons_title"]}</a></td>'
                    f'<td>{c["artist"] or "原作者不详"}</td><td>{c["license"]}</td></tr>')
    open(os.path.join(OUT, "credits_table.html"), "w", encoding="utf-8").write("\n".join(rows))
    print(f"\n共 {len(credits)} 张")


if __name__ == "__main__":
    main()
