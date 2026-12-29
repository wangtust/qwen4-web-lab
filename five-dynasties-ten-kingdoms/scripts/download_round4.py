#!/usr/bin/env python3
"""第四轮（优化第 2 轮）：增补三幅开放许可图像——
   莫高窟 61 窟《五台山图》（局部）、《重屏会棋图》（宋摹本）、唐咸通九年《金刚经》扉画。
   来源 URL 均经 Commons API 核实；压缩改用 PIL（本机无 ImageMagick）。
   产出：assets/images/<分类>/<slug>.jpg + credits.json + credits_table.html
"""
import io, json, os, re, time, urllib.parse, urllib.request
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "assets", "images")
API = "https://commons.wikimedia.org/w/api.php"
UA = "WudaiShiguoEdU/1.0 (educational)"

# (slug, cat, 源文件标题, 已核实 URL, 许可, 作者, 年代, 补充说明)
TARGETS = [
    ("wutai-shan-tu", "dunhuang",
     "File:Mogao Cave 61, painting of Mount Wutai monasteries.jpg",
     "https://upload.wikimedia.org/wikipedia/commons/c/ce/Mogao_Cave_61%2C_painting_of_Mount_Wutai_monasteries.jpg",
     "Public domain",
     "五代画工匿名；图像采自 Patricia Ebrey, Cambridge Illustrated History of China (1999)",
     "10 世纪（归义军曹氏窟）",
     "莫高窟第 61 窟西壁《五台山图》局部：绘五台山唐代佛寺建筑"),
    ("chongping-huiqi", "paintings",
     "File:Zhou Wenju 重屏会棋图 Palace Museum, Illustrated Section.jpg",
     "https://upload.wikimedia.org/wikipedia/commons/1/17/Zhou_Wenju_%E9%87%8D%E5%B1%8F%E4%BC%9A%E6%A3%8B%E5%9B%BE_Palace_Museum%2C_Illustrated_Section.jpg",
     "Public domain",
     "传南唐周文矩绘；今存宋（北宋）摹本，故宫博物院藏",
     "五代南唐（传）· 北宋摹本",
     "李璟与弟景遂、景达、景逷会棋；屏风画白居易《偶眠》诗意，屏中再画山水，故曰“重屏”"),
    ("diamond-sutra", "artifacts",
     "File:Diamond Sutra of 868 AD - The Diamond Sutra (868), frontispiece and text - BL Or. 8210-P.2.jpg",
     "https://upload.wikimedia.org/wikipedia/commons/a/a2/Diamond_Sutra_of_868_AD_-_The_Diamond_Sutra_%28868%29%2C_frontispiece_and_text_-_BL_Or._8210-P.2.jpg",
     "CC0",
     "大英图书馆数字特藏（Or.8210/P.2）",
     "唐咸通九年（868）",
     "世界现存最早有明确刊印日期的雕版印刷品；卷尾题记“咸通九年四月十五日王玠为二亲敬造普施”"),
]


def compress(src_path, dst_path, max_side=1500, quality=82):
    im = Image.open(src_path)
    im.load()
    if im.mode in ("RGBA", "P", "LA"):
        im = im.convert("RGBA")
        bg = Image.new("RGB", im.size, (255, 255, 255))
        bg.paste(im, mask=im.split()[-1])
        im = bg
    elif im.mode != "RGB":
        im = im.convert("RGB")
    im.thumbnail((max_side, max_side), Image.LANCZOS)
    im.save(dst_path, "JPEG", quality=quality, optimize=True)


def fetch_url_by_title(title, tries=3):
    """按标题重查直链（备用）。"""
    params = {"titles": title, "prop": "imageinfo", "iiprop": "url|mime", "format": "json", "action": "query"}
    url = API + "?" + urllib.parse.urlencode(params)
    for i in range(tries):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA})
            d = json.load(urllib.request.urlopen(req, timeout=40))
            k = next(iter(d["query"]["pages"]))
            return d["query"]["pages"][k]["imageinfo"][0]["url"]
        except Exception:
            time.sleep(2 * (i + 1))
    return None


def download(url, path, tries=3):
    for i in range(tries):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA})
            with urllib.request.urlopen(req, timeout=90) as r:
                data = r.read()
            if len(data) < 8000:
                return False
            with open(path, "wb") as f:
                f.write(data)
            return True
        except Exception as e:
            print("   download err:", e)
            time.sleep(2 * (i + 1))
    return False


def main():
    os.makedirs(OUT, exist_ok=True)
    cpath = os.path.join(OUT, "credits.json")
    credits = json.load(open(cpath, encoding="utf-8")) if os.path.exists(cpath) else []
    done = {c["slug"] for c in credits}

    for slug, cat, title, url, lic, artist, date, note in TARGETS:
        if slug in done:
            print(f"= {slug}: 已存在，跳过")
            continue
        rel = f"assets/images/{cat}/{slug}.jpg"
        dst = os.path.join(ROOT, rel)
        tmp = dst + ".raw"
        ok = download(url, tmp)
        if not ok:
            url2 = fetch_url_by_title(title)
            if url2:
                ok = download(url2, tmp)
        if not ok:
            print(f"! {slug}: 下载失败")
            continue
        try:
            compress(tmp, dst)
            os.remove(tmp)
        except Exception as e:
            print("  compress err:", slug, e)
            os.rename(tmp, dst)
        page = "https://commons.wikimedia.org/wiki/" + urllib.parse.quote(title, safe=":(),")
        credits.append({
            "slug": slug, "cat": cat, "file": rel,
            "commons_title": title, "source_page": page,
            "license": lic, "artist": artist, "date": date, "note": note,
        })
        json.dump(credits, open(cpath, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
        print(f"+ {slug}: {title[:70]} [{lic}]")
        time.sleep(1.2)

    rows = []
    for c in sorted(credits, key=lambda x: (x["cat"], x["slug"])):
        rows.append(f'<tr><td><code>{c["file"]}</code></td>'
                    f'<td><a href="{c["source_page"]}" rel="noopener" target="_blank">{c["commons_title"]}</a></td>'
                    f'<td>{c["artist"] or "原作者不详"}</td><td>{c["license"]}</td></tr>')
    open(os.path.join(OUT, "credits_table.html"), "w", encoding="utf-8").write("\n".join(rows))
    print(f"共 {len(credits)} 幅；版权表已重建")


if __name__ == "__main__":
    main()
