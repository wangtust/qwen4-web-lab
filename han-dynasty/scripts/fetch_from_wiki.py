#!/usr/bin/env python3
"""从中文维基百科条目的信息框主图(og:image)获取文物/人物照片。
解析文件名后经 commons.wikimedia.org Special:FilePath 下载 1600px 缩略图，
再批量查询 API 获取许可信息，写入 assets/images/manifest.json。
"""
import html as htmlmod
import json
import os
import re
import time
import urllib.parse
import urllib.request

BASE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
UA = {"User-Agent": "HanDynastyStudySite/1.0 (educational; python-urllib)"}

WIKI = "https://zh.wikipedia.org/zh-cn/"
# (维基条目, 保存路径)
TARGETS = [
    ("长信宫灯", "assets/images/artifacts/changxin-lamp.jpg"),
    ("铜奔马", "assets/images/artifacts/bronze-horse.jpg"),
    ("金缕玉衣", "assets/images/artifacts/jade-suit.jpg"),
    ("马王堆汉墓", "assets/images/artifacts/mawangdui-banner.jpg"),
    ("素纱襌衣", "assets/images/artifacts/gauze-gown.jpg"),
    ("击鼓说唱俑", "assets/images/artifacts/storyteller.jpg"),
    ("武梁祠", "assets/images/artifacts/wuliang-stone.jpg"),
    ("瓦当", "assets/images/artifacts/han-tile.jpg"),
    ("五铢钱", "assets/images/artifacts/wuzhu-coin.jpg"),
    ("嘉量", "assets/images/artifacts/jialiang.jpg"),
    ("刘邦", "assets/images/portraits/liubang.jpg"),
    ("项羽", "assets/images/portraits/xiangyu.jpg"),
    ("汉武帝", "assets/images/portraits/wudi.jpg"),
    ("汉文帝", "assets/images/portraits/wendi.jpg"),
    ("汉宣帝", "assets/images/portraits/xuandi.jpg"),
    ("刘庄", "assets/images/portraits/guangwu.jpg"),
    ("王莽", "assets/images/portraits/wangmang.jpg"),
    ("司马迁", "assets/images/portraits/simaqian.jpg"),
    ("蔡伦", "assets/images/portraits/cailun.jpg"),
    ("张骞", "assets/images/portraits/zhangqian.jpg"),
    ("霍去病", "assets/images/portraits/huoqubing.jpg"),
    ("卫青", "assets/images/portraits/weiqing.jpg"),
    ("班超", "assets/images/portraits/banchao.jpg"),
    ("董仲舒", "assets/images/portraits/dongzhongshu.jpg"),
    ("王昭君", "assets/images/portraits/wangzhaojun.jpg"),
    ("西汉", "assets/images/maps/han-map-west.jpg"),
    ("丝绸之路", "assets/images/maps/silkroad-map.jpg"),
    ("西域都护府", "assets/images/maps/xiyu-duhufu.jpg"),
    ("玉门关", "assets/images/maps/yumen-pass.jpg"),
    ("造纸术", "assets/images/books/papermaking.jpg"),
    ("九章算术", "assets/images/books/jiuzhang.jpg"),
    ("史记", "assets/images/books/shiji.jpg"),
]


def get(url, timeout=40, retries=3):
    last = None
    for i in range(retries + 1):
        try:
            req = urllib.request.Request(url, headers=UA)
            with urllib.request.urlopen(req, timeout=timeout) as r:
                return r.read()
        except Exception as e:
            last = e
            code = getattr(e, "code", None)
            if code in (429, 503) and i < retries:
                wait = 20 * (i + 1)
                print("   ~ 限流(%s)，等待 %ds 重试" % (code, wait))
                time.sleep(wait)
                continue
            raise
    raise last


def og_image(article):
    """返回 (文件名, 原始thumb URL) 或 None"""
    try:
        html = get(WIKI + urllib.parse.quote(article)).decode("utf-8", "ignore")
    except Exception as e:
        print("   ! 抓取 %s 失败: %r" % (article, e))
        return None
    m = re.search(r'property="og:image"\s+content="([^"]+)"', html)
    if not m:
        return None
    u = urllib.parse.urlparse(m.group(1).split("?")[0])
    # /wikipedia/commons/thumb/a/ab/NAME.jpg/960px-NAME.jpg 或 /wikipedia/commons/a/ab/NAME.jpg
    path = u.path
    mm = re.search(r"/commons/thumb/[0-9a-f]{1,2}/[0-9a-f]{1,2}/(.+?)/\d+px-.+$", path)
    if mm:
        return urllib.parse.unquote(mm.group(1)), m.group(1).split("?")[0]
    mm = re.search(r"/commons/[0-9a-f]{1,2}/[0-9a-f]{1,2}/(.+?)$", path)
    if mm:
        return urllib.parse.unquote(mm.group(1)), m.group(1).split("?")[0]
    print("   ! 无法解析图片路径: %s" % path[:90])
    return None


def download_file(name, dest, retries=2):
    url = "https://commons.wikimedia.org/wiki/Special:FilePath/" + urllib.parse.quote(name) + "?width=1600"
    os.makedirs(os.path.dirname(os.path.join(BASE, dest)), exist_ok=True)
    for i in range(retries + 1):
        try:
            data = get(url, timeout=60)
            if len(data) < 15000:
                raise ValueError("too small")
            with open(os.path.join(BASE, dest), "wb") as f:
                f.write(data)
            return True
        except Exception as e:
            if i == retries:
                print("   ! %s" % e)
                return False
            time.sleep(3)


def main():
    manifest, misses = [], []
    for article, dest in TARGETS:
        r = og_image(article)
        time.sleep(1.5)
        if not r:
            misses.append((article, dest, "no og:image"))
            print("[MISS] %-24s %s" % (article, dest))
            continue
        name, _ = r
        if not re.search(r"\.(jpe?g|png)$", name, re.I):
            misses.append((article, dest, "non-raster: " + name))
            print("[SKIP] %-24s %s" % (article, name[:40]))
            continue
        if download_file(name, dest):
            manifest.append({"dest": dest, "article": article, "file": "File:" + name,
                             "page": "https://commons.wikimedia.org/wiki/" + urllib.parse.quote("File:" + name)})
            print("[ OK ] %-24s -> %s" % (article, name[:52]))
        else:
            misses.append((article, dest, "download failed"))
            print("[FAIL] %s" % article)

    # 批量查询许可
    if manifest:
        titles = "|".join(m["file"] for m in manifest)
        for attempt in range(3):
            try:
                url = ("https://commons.wikimedia.org/w/api.php?" + urllib.parse.urlencode({
                    "action": "query", "titles": titles, "format": "json",
                    "prop": "imageinfo", "iiprop": "extmetadata|url"}))
                d = json.loads(get(url, timeout=40).decode())
                for p in d.get("query", {}).get("pages", {}).values():
                    ii = p.get("imageinfo", [{}])[0]
                    md = ii.get("extmetadata", {})

                    def txt(k):
                        v = md.get(k, {}).get("value", "") or ""
                        return urllib.parse.unescape(re.sub(r"<[^>]+>", "", v)).strip()
                    lic = txt("LicenseShortName") or "unknown"
                    artist = txt("Artist")[:60]
                    for m in manifest:
                        if m["file"] == p.get("title"):
                            m["license"], m["artist"] = lic, artist
                break
            except Exception as e:
                print("   license query retry: %s" % e)
                time.sleep(20)

    with open(os.path.join(BASE, "assets/images/manifest.json"), "w", encoding="utf-8") as f:
        json.dump(manifest, f, ensure_ascii=False, indent=2)
    print("\n完成: %d 成功 / %d 失败" % (len(manifest), len(misses)))
    for a, d, why in misses:
        print("  待补: %s (%s) %s" % (d, a, why))


if __name__ == "__main__":
    main()
