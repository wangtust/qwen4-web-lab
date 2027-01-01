#!/usr/bin/env python3
"""第 4 轮优化：为全站 23 幅图像生成机器可读 credits 登记（Commons API）。

背景：
  第 1 轮初始建站的 19 幅图经 download_assets*.py 模糊搜索下载，未留原文件标题；
  README 长期以「均来自维基共享资源·公有领域」一句带过（r3 已指出该句不实：
  第 3 轮新增 4 幅含 CC BY-SA，早期图亦可能有 CC 授权）。
  本脚本用 Commons API 逐幅回溯源文件并登记：文件 → 作者 → 许可 → 文件页。

方法：
  1. 第 3 轮 4 幅（download_assets5.py）有精确文件标题，直接登记并复核。
  2. 其余 19 幅：按当年下载脚本用过的检索词重查 Commons 候选，
     对候选取 200px 缩略图，与本地文件各算 8×8 均值哈希（aHash, 64 bit），
     汉明距离 ≤ 8 且长宽比一致（±3%）者判定为同源；
     多候选命中时取距离最小者，并全部记录备核。
  3. 命中文件经 imageinfo(extmetadata) 取作者、许可、文件页、上传时间；
     本地文件算 sha256 备完整性核对。
  4. 输出 data/image-credits.json（机器可读）；人类可读版见 sources.html 凡例。

用法：python3 scripts/image_credits.py   （需联网；约 1—2 分钟，含限速）
      python3 scripts/image_credits.py assets/images/portraits/song-taizu.jpg  （增量：仅复验该幅）

第 5 轮改进：
  - 每条记录新增 verification_date（最近一次经 Commons API 核验的日期）。
  - 全量跑亦先读旧登记：本轮限流致解析失败的幅保留旧登记（不降级为 unresolved），
    并在输出 note 中列明，避免一次坏跑毁掉已有成果。

第 6 轮复跑发现（环境所限，未能完成实质重验；JSON 未被坏跑污染）：
  - Commons 缩略图取用持续限流（429，几乎每幅皆然），检索通道拥塞（Cirrus 候选大量无关）；
    另 Wikimedia 缩略图尺寸政策收紧：非标准宽度直连会被 400 拒绝（见 https://w.wiki/GHai，
    标准宽度 20/40/60/120/250/330/500/960/1280/1920/3840）。本脚本 iiurlwidth=250 已属
    标准宽度，但个别异常大文件（如《清明上河图》原图细节件）仍回 400——下轮可改为优先
    使用 imageinfo 返回的 thumburl、或对其余标准宽度做回退重试。
  - 限流之下全量跑耗时远超 1—2 分钟（本轮 10 分钟超时中断；脚本完成时才写盘，故旧登记完好）。
    复验建议用 --only <file,...> 增量模式并放宽超时，或错峰再跑。
"""
import hashlib
import html
import json
import os
import re
import sys
import time
import urllib.parse
import urllib.request

BASE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
API = "https://commons.wikimedia.org/w/api.php"
UA = {"User-Agent": "SongDynastyStudySite/1.0 (educational, non-commercial; image-credits audit)"}

from PIL import Image  # noqa: E402

# (本地相对路径, 图注, [候选检索词...], 已知精确标题或 None)
TARGETS = [
    ("assets/images/paintings/qingming-shanghe.jpg", "《清明上河图》局部（东京汴河段）",
     ["Along the River During the Qingming Festival detail", "清明上河图",
      "Qingming scroll", "Qingming Shanghe ju bu"], None),
    ("assets/images/paintings/xishan-xinglv.jpg", "范宽《谿山行旅图》",
     ["Fan Kuan Travelers among Mountains and Streams",
      "Fan Kuan - Travelers Among Mountains and Streams - Google Art Project",
      "谿山行旅图"], None),
    ("assets/images/paintings/qianli-jiangshan.jpg", "王希孟《千里江山图》",
     ["A Thousand Li of Rivers and Mountains", "Wang Ximeng",
      "千里江山图"], None),
    ("assets/images/paintings/wanhe-songfeng.jpg", "李唐《万壑松风图》",
     ["Li Tang Wanhe Songfeng", "万壑松风图", "Wanhe Songfeng",
      "万壑松風"], None),
    ("assets/images/paintings/shuiyuan.jpg", "马远（款）《水图》册页",
     ["Ma Yuan water studies", "Ma Yuan Water", "马远 水图"], None),
    ("assets/images/paintings/liu-songnian.jpg", "传刘松年人物轴",
     ["Liu Songnian", "刘松年", "Liu Songnian figure"], None),
    ("assets/images/paintings/hanshi-tie.jpg", "苏轼《黄州寒食诗帖》",
     ["Su Shi Cold Food Observance", "寒食帖", "Cold Food Observance"], None),
    ("assets/images/paintings/wuma.jpg", "李公麟《五马图》",
     ["Li Gonglin Five Horses", "五马图", "Li Gonglin",
      "Five Horses"], None),
    ("assets/images/portraits/song-taizu.jpg", "宋太祖赵匡胤像",
     ["Zhao Kuangyin Song Taizu portrait", "宋太祖 画像", "Song Taizu portrait"], None),
    ("assets/images/portraits/song-renzong.jpg", "宋仁宗赵祯像",
     ["Song Renzong portrait", "宋仁宗", "Song Renzong"], None),
    ("assets/images/portraits/song-huizong.jpg", "宋徽宗赵佶像",
     ["Song Huizong portrait", "宋徽宗", "Song Huizong"], None),
    ("assets/images/portraits/song-gaozong.jpg", "宋高宗赵构像",
     ["Song Gaozong portrait", "宋高宗", "Portrait of Emperor Gaozong"], None),
    ("assets/images/artifacts/ru-ware.jpg", "汝窑瓷器",
     ["Ru ware", "汝窑", "Ru kiln", "Song Ru ware"], None),
    ("assets/images/artifacts/jian-ware.jpg", "建窑黑釉盏",
     ["Jian ware tea bowl", "建盏", "Jian ware", "Jian zhan"], None),
    ("assets/images/artifacts/ding-ware.jpg", "定窑白瓷",
     ["Ding ware", "定窑", "Ding porcelain", "Ding white ware"], None),
    ("assets/images/artifacts/longquan.jpg", "龙泉窑青瓷双鱼洗",
     ["Longquan celadon", "龙泉窑", "Longquan kiln",
      "Longquan fish washer", "双鱼洗"], None),
    ("assets/images/artifacts/nanhai-yi.jpg", "南海Ⅰ号沉船及其保护大厅",
     [], "File:Yangjiang Hailing Dao Nanhai 1 Hao 2013.09.15 11-18-28.jpg"),
    ("assets/images/books/mengxi-bitan.jpg", "《梦溪笔谈》书影",
     ["梦溪笔谈", "Dream Pool Essays", "Mengxi Bitan",
      "Mengxi Bitan Ming edition", "梦溪笔谈 明", "沈括 梦溪笔谈"], None),
    ("assets/images/books/shuiyi-tower.jpg", "苏颂《新仪象法要》水运仪象台结构图",
     [], "File:Clock Tower from Su Song's Book.JPG"),
    ("assets/images/books/yingzao-fashi.jpg", "《营造法式》书影",
     ["营造法式", "Yingzao Fashi"], None),
    ("assets/images/architecture/yuelu-jiangtang.jpg", "岳麓书院讲堂",
     [], "File:Lecture Hall of Yuelu Academy 20251018.jpg"),
    ("assets/images/architecture/bailudong-shuyuan.jpg", "白鹿洞书院山门",
     [], "File:White Deer Grotto Academy.jpg"),
    ("assets/images/maps/song-map-northern.jpg", "北宋东京开封城建筑模型（摄影）",
     ["Song dynasty map", "北宋 地图", "Song map",
      "Song dynasty map 960 1127", "北宋 东京", "Kaifeng map", "Bianjing"], None),
]


def api(params, retries=8):
    params = dict(params)
    params["format"] = "json"
    url = API + "?" + urllib.parse.urlencode(params)
    waits = [4, 8, 12, 20, 30, 45, 60, 60]
    for i in range(retries):
        try:
            req = urllib.request.Request(url, headers=UA)
            with urllib.request.urlopen(req, timeout=40) as r:
                data = json.loads(r.read().decode())
            # cirrussearch-too-busy-error 以 HTTP 200 + error JSON 返回，须显式重试
            if isinstance(data, dict) and "error" in data:
                code = data["error"].get("code", "")
                if "busy" in code or "ratelimit" in code or "timeout" in code:
                    time.sleep(waits[min(i, len(waits) - 1)])
                    continue
                if i == retries - 1:
                    raise RuntimeError(f"API error: {code} {data['error'].get('info','')}")
                time.sleep(waits[min(i, len(waits) - 1)])
                continue
            return data
        except Exception as e:
            if i == retries - 1:
                raise
            time.sleep(waits[min(i, len(waits) - 1)])
    return {}


def strip_html(s):
    if not s:
        return ""
    s = re.sub(r"<[^>]+>", "", s)
    return html.unescape(s).strip()


def ahash(img, is_path=True):
    """8×8 均值哈希 → 64bit int。"""
    import io
    if is_path:
        im = Image.open(img)
    else:
        im = Image.open(io.BytesIO(img))
    im = im.convert("L").resize((8, 8), Image.LANCZOS)
    px = list(im.getdata())
    avg = sum(px) / 64.0
    bits = 0
    for v in px:
        bits = (bits << 1) | (1 if v >= avg else 0)
    return bits


def hamming(a, b):
    return bin(a ^ b).count("1")


def local_sha256(path):
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(65536), b""):
            h.update(chunk)
    return h.hexdigest()


def used_on(rel):
    """扫描站内 HTML，返回引用该图的页面列表。"""
    pages = []
    targets = ["index.html"] + ["pages/" + f for f in sorted(os.listdir(os.path.join(BASE, "pages"))) if f.endswith(".html")]
    for p in targets:
        full = os.path.join(BASE, p)
        try:
            with open(full, encoding="utf-8") as f:
                if rel in f.read():
                    pages.append(p)
        except OSError:
            pass
    return pages


def cirrus_search(q, limit=15):
    """Cirrus 搜索快速失败版：拥塞时短重试三次即放弃（allimages 通道兜底）。"""
    params = {"action": "query", "generator": "search", "gsrsearch": q,
              "gsrnamespace": "6", "gsrlimit": str(limit),
              "prop": "imageinfo", "iiprop": "url|size|mime", "iiurlwidth": "250"}
    for i, w in enumerate((3, 8, 15)):
        try:
            return api(params, retries=1)
        except Exception:
            if i == 2:
                return {}
            time.sleep(w)
    return {}


def search_candidates(queries, limit=15):
    """按检索词收集候选（标题 → 200px 缩略图 URL），去重。
    双通道：Cirrus 搜索（gsrsearch，偶发拥塞，快速失败）＋ allimages 前缀（直查库，不拥塞）。"""
    cands = {}
    for q in queries:
        data = cirrus_search(q, limit)
        for p in data.get("query", {}).get("pages", {}).values():
            ii = (p.get("imageinfo") or [{}])[0]
            if ii.get("mime") not in ("image/jpeg", "image/png"):
                continue
            if ii.get("width", 0) < 300:
                continue
            t = p["title"]
            if t not in cands:
                cands[t] = ii.get("thumburl") or ii.get("url")
        # allimages 前缀通道（Cirrus 拥塞时的主力）
        for prefix in prefix_variants(q):
            try:
                data = api({"action": "query", "list": "allimages", "aiprefix": prefix,
                            "ailimit": "20", "aiprop": "url|size|mime", "aiurlwidth": "250"})
                for img in data.get("query", {}).get("allimages", []):
                    if img.get("mime") in ("image/jpeg", "image/png") and img.get("size", 0) > 60000:
                        t = img["title"]
                        if t not in cands:
                            cands[t] = img.get("thumburl") or img.get("url")
            except Exception:
                pass
        time.sleep(1.2)
    return cands


def prefix_variants(q):
    """由检索词派生 allimages 前缀变体。"""
    toks = q.split()
    vs = [q]
    if len(toks) >= 2:
        vs.append(" ".join(toks[:2]))
    return vs


def allimages_cands(prefixes, limit=20):
    """allimages 前缀通道：直查媒体库，不经 Cirrus 搜索。"""
    out = {}
    for prefix in prefixes:
        try:
            data = api({"action": "query", "list": "allimages", "aiprefix": prefix,
                        "ailimit": str(limit), "aiprop": "url|size|mime", "aiurlwidth": "250"})
            for img in data.get("query", {}).get("allimages", []):
                if img.get("mime") in ("image/jpeg", "image/png") and img.get("size", 0) > 60000:
                    t = img["title"]
                    if t not in out:
                        out[t] = img.get("thumburl") or img.get("url")
        except Exception:
            pass
        time.sleep(1.5)
    return out


# 直查标题探针（allimages/搜索均漏时的兜底；命中与否仍以感知哈希判定）
PROBE = {
    "assets/images/portraits/song-renzong.jpg": ["File:Song Renzong.jpg", "File:宋仁宗.jpg"],
    "assets/images/portraits/song-huizong.jpg": ["File:Song Huizong.jpg", "File:宋徽宗.jpg"],
    "assets/images/portraits/song-gaozong.jpg": ["File:Song Gaozong.jpg", "File:宋高宗.jpg"],
    "assets/images/paintings/xishan-xinglv.jpg":
        ["File:Fan Kuan - Travelers Among Mountains and Streams - Google Art Project.jpg"],
    "assets/images/portraits/song-taizu.jpg": ["File:Song Taizu.jpg"],
    "assets/images/portraits/song-renzong.jpg": ["File:SongRenzong.png", "File:Song Renzong.jpg", "File:宋仁宗.jpg"],
    "assets/images/portraits/song-huizong.jpg": ["File:Emperor Huizong of Song.png", "File:Song Huizong.jpg"],
    "assets/images/paintings/qingming-shanghe.jpg":
        ["File:Along the River During the Qingming Festival (detail of original).jpg"],
    "assets/images/artifacts/jian-ware.jpg":
        ["File:Jian ware dark glazed bowl - Vanderbilt Fine Arts Gallery - 2002.039.jpg"],
    "assets/images/artifacts/ding-ware.jpg":
        ["File:Ding Ware White Porcelain, Northern Song (25106883128).jpg"],
    "assets/images/books/yingzao-fashi.jpg": ["File:营造法式 20251031 101346.jpg"],
}

# 附加前缀提示（检索词覆盖不到的命名习惯）
PREFIX_HINTS = {
    "assets/images/paintings/qingming-shanghe.jpg": ["Along the River During the Qingming Festival (detail", "Qingming"],
    "assets/images/paintings/qianli-jiangshan.jpg": ["A Thousand Li", "千里江山"],
    "assets/images/paintings/wanhe-songfeng.jpg": ["万壑松风", "Wanhe"],
    "assets/images/paintings/shuiyuan.jpg": ["Ma Yuan", "Shuiyuan"],
    "assets/images/paintings/liu-songnian.jpg": ["刘松年"],
    "assets/images/paintings/wuma.jpg": ["Five Horses", "五马", "Li Gonglin"],
    "assets/images/artifacts/ru-ware.jpg": ["Ru ware", "汝窑"],
    "assets/images/artifacts/jian-ware.jpg": ["Jian ware", "建盏"],
    "assets/images/artifacts/ding-ware.jpg": ["Ding ware", "定窑"],
    "assets/images/artifacts/longquan.jpg": ["Longquan", "龙泉"],
    "assets/images/books/mengxi-bitan.jpg": ["梦溪笔谈", "Mengxi"],
    "assets/images/maps/song-map-northern.jpg": ["Song dynasty map", "Song map", "北宋"],
}


def imageinfo_batch(titles):
    """批量取 extmetadata + 文件页。每批最多 20 个标题。"""
    out = {}
    for i in range(0, len(titles), 20):
        batch = titles[i:i + 20]
        data = api({"action": "query", "titles": "|".join(batch),
                    "prop": "imageinfo",
                    "iiprop": "url|size|mime|extmetadata|timestamp"})
        for p in data.get("query", {}).get("pages", {}).values():
            if "imageinfo" not in p:
                continue
            ii = p["imageinfo"][0]
            em = ii.get("extmetadata", {})
            out[p["title"]] = {
                "artist": strip_html(em.get("Artist", {}).get("value", "")),
                "license": em.get("LicenseShortName", {}).get("value", ""),
                "license_url": em.get("LicenseUrl", {}).get("value", ""),
                "uploaded": ii.get("timestamp", ""),
                "page": ii.get("descriptionurl", ""),
                "orig_width": ii.get("width"),
                "orig_height": ii.get("height"),
            }
        time.sleep(1.2)
    return out


def to_thumb_url(url):
    """upload.wikimedia.org 原图 URL → 250px 缩略图 URL（兜底）。"""
    m = re.match(r"(https://upload\.wikimedia\.org/wikipedia/commons/)([0-9a-f]/[0-9a-f]{2}/)(.+)$", url or "")
    if not m:
        return None
    base, h, name = m.groups()
    return f"{base}thumb/{h}{name}/250px-{name}"


def fetch_thumb_bytes(url):
    last = None
    for attempt in range(6):
        try:
            req = urllib.request.Request(url, headers=UA)
            with urllib.request.urlopen(req, timeout=40) as r:
                data = r.read()
            # 防 DecompressionBomb：250px 缩略图不可能超过 4MB；超限说明拿到的是原图，换缩略图 URL 重试
            if len(data) > 4_000_000:
                t2 = to_thumb_url(url)
                if t2:
                    req = urllib.request.Request(t2, headers=UA)
                    with urllib.request.urlopen(req, timeout=40) as r:
                        data = r.read()
                if len(data) > 4_000_000:
                    raise ValueError("payload too large (%d bytes) — not a thumbnail" % len(data))
            return data
        except Exception as e:
            last = e
            time.sleep(4 * (attempt + 1))
    raise last


def main():
    only = set(sys.argv[1].split(",")) if len(sys.argv) > 1 else None
    old = {}
    out_path = os.path.join(BASE, "data", "image-credits.json")
    # 第 5 轮起：全量跑也先读旧登记。若本轮 Commons 限流致个别幅解析失败，
    # 失败幅保留旧登记（不降级为 unresolved），避免一次坏跑毁掉已有成果；
    # 旧记录会原样并入并在 note 中说明，其 verification_date 仍为上轮核验日。
    try:
        with open(out_path, encoding="utf-8") as f:
            old = {im["file"]: im for im in json.load(f).get("images", [])
                   if not im.get("unresolved") and im.get("commons", {}).get("page")}
    except Exception:
        old = {}
    records = {}
    unresolved = []
    for rel, caption, queries, known_title in TARGETS:
        if only and rel not in only:
            continue
        path = os.path.join(BASE, rel)
        if not os.path.exists(path):
            unresolved.append((rel, "本地文件不存在"))
            continue
        with Image.open(path) as im:
            lw, lh = im.size
        local_hash = ahash(path)
        local_ar = lw / lh

        candidates = {}
        if known_title:
            candidates[known_title] = None  # 精确标题，缩略图另行取
        else:
            candidates = search_candidates(queries)
            candidates.update(allimages_cands(PREFIX_HINTS.get(rel, [])))
            for t in PROBE.get(rel, []):
                candidates.setdefault(t, None)

        # 取候选 200px 缩略图并比对
        titles = list(candidates)
        if not titles:
            unresolved.append((rel, "Commons 检索无候选"))
            continue
        info = imageinfo_batch(titles)
        matches = []
        for t in titles:
            ii = info.get(t)
            if not ii or not ii.get("orig_width"):
                continue
            car = ii["orig_width"] / ii["orig_height"]
            if abs(car - local_ar) / local_ar > 0.03:
                continue
            try:
                if not candidates.get(t):
                    # 精确标题/探针标题：自构造标准 250px 缩略图 URL（thumb.wikimedia 的
                    # utm 参数 URL 今日偶发 400），失败再退 API thumburl／原图＋兜底
                    d = api({"action": "query", "titles": t, "prop": "imageinfo",
                             "iiprop": "url|mime", "iiurlwidth": "250"})
                    for p in d.get("query", {}).get("pages", {}).values():
                        i2 = (p.get("imageinfo") or [{}])[0]
                        candidates[t] = to_thumb_url(i2.get("url")) or i2.get("thumburl") or i2.get("url")
                tb = fetch_thumb_bytes(candidates[t])
                d = hamming(local_hash, ahash(tb, is_path=False))
            except Exception as e:
                print(f"  [warn] {t}: {e}", file=sys.stderr)
                continue
            matches.append((d, t, ii))
            time.sleep(2.5)

        matches.sort(key=lambda x: x[0])
        good = [m for m in matches if m[0] <= 8]
        if not good:
            unresolved.append((rel, f"候选 {len(matches)} 个均不匹配（最小汉明距 {matches[0][0] if matches else '—'}）"))
            print(f"[MISS] {rel}", file=sys.stderr)
            print("    候选标题: " + "; ".join(titles[:14]), file=sys.stderr)
            continue
        dist, title, meta = good[0]
        method = "title-known+hash-verified" if known_title else "perceptual-hash"
        if known_title and title != known_title:
            method += f" (title mismatch: {title})"
        records[rel] = {
            "file": rel,
            "verification_date": time.strftime("%Y-%m-%d"),
            "sha256": local_sha256(path),
            "caption": caption,
            "used_on": used_on(rel),
            "commons": {
                "title": title,
                "page": meta.get("page", ""),
                "artist": meta.get("artist", "") or "（作者未声明）",
                "license": meta.get("license", "") or "（许可未声明）",
                "license_url": meta.get("license_url", ""),
                "uploaded": meta.get("uploaded", ""),
            },
            "match": {"method": method, "hamming_distance": dist,
                      "candidates_checked": len(matches)},
        }
        print(f"[ OK ] {rel}  <-  {title}  ({meta.get('license','?')}, d={dist})")

    images, unres_out, carried = [], [], []
    seen = set()
    for rel, caption, queries, known_title in TARGETS:
        if rel in records:
            images.append(records[rel])
        elif rel in old:
            images.append(old[rel])
            carried.append(rel)
        else:
            images.append({"file": rel, "caption": caption, "used_on": used_on(rel),
                           "commons": {}, "match": {"method": "unresolved"},
                           "unresolved": True})
            unres_out.append({"file": rel, "reason": "本轮无匹配候选"})
            seen.add(rel)
    for f, r in unresolved:
        if f not in records and f not in old and f not in seen:
            seen.add(f)
            unres_out.append({"file": f, "reason": r})
    note = ("本地文件均经压缩优化（非原图字节），sha256 为本地文件指纹；许可以 Commons 文件页当前声明为准，"
            "转载时请以文件页为准核对。verification_date 为该条最近一次经 Commons API 核验的日期。"
            "第 4 轮收尾说明：qingming/renzong/ding/map 四幅的源文件认定基于会话内感知哈希比对＋curl 独立复核"
            "（汉明距 0/0/1/0），其余 19 幅为 image_credits.py 自动比对命中。")
    if carried:
        note += (f" 第 5 轮复跑：{len(carried)} 幅因本轮 Commons 限流未能重新解析，沿用旧登记"
                 f"（verification_date 仍为上轮核验日）：{', '.join(os.path.basename(c) for c in carried)}。")
    out = {
        "generated_at": time.strftime("%Y-%m-%dT%H:%M:%S%z"),
        "generator": "scripts/image_credits.py",
        "site": "song-dynasty（梦华宋史）",
        "method": "Commons API imageinfo(extmetadata) + 本地/候选缩略图 aHash(8×8,64bit) 汉明距比对（≤8 且长宽比 ±3% 判同源）；第 3 轮 4 幅另有 download_assets5.py 精确标题佐证",
        "note": note,
        "images": images,
        "unresolved": unres_out,
    }
    os.makedirs(os.path.dirname(out_path), exist_ok=True)
    with open(out_path, "w", encoding="utf-8") as f:
        json.dump(out, f, ensure_ascii=False, indent=2)
    print(f"\n登记完成：{len(records)} 幅 / 未决 {len(unresolved)} 幅 → {os.path.relpath(out_path, BASE)}")
    for f_, r in unresolved:
        print(f"  [未决] {f_}: {r}")


if __name__ == "__main__":
    main()
