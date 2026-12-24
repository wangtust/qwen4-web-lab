#!/usr/bin/env python3
"""批量解析维基条目主图 -> 查许可。使用 curl 子进程 + 保守限速。
用法: python3 wiki_images.py <wiki> <title1> <title2> ...
wiki: zh | en
"""
import json
import subprocess
import sys
import time

UA = "QingDynastyStudySite/1.0 (educational; non-commercial)"


def curl_json(host, params):
    import urllib.parse
    qs = urllib.parse.urlencode(params)
    url = f"https://{host}/w/api.php?{qs}"
    for attempt in range(3):
        try:
            out = subprocess.run(
                ["curl", "-sS", "-m", "25", "-A", UA, url],
                capture_output=True, text=True, timeout=40,
            )
            if out.returncode != 0:
                raise RuntimeError(out.stderr[:200])
            data = json.loads(out.stdout)
            if "error" in data:
                raise RuntimeError(str(data["error"])[:200])
            return data
        except Exception as e:
            if attempt < 2:
                time.sleep(6 * (attempt + 1))
                continue
            print(f"    ERROR: {e}", file=sys.stderr)
            return {}


def chunked(seq, n):
    for i in range(0, len(seq), n):
        yield seq[i:i + n]


def main(wiki, titles):
    host = {"zh": "zh.wikipedia.org", "en": "en.wikipedia.org"}[wiki]
    found = []  # (wiki_title, file_title)
    for chunk in chunked(titles, 10):
        data = curl_json(host, {
            "action": "query",
            "titles": "|".join(chunk),
            "prop": "pageimages",
            "piprop": "original|thumbnail",
            "pithumbsize": "1600",
            "redirects": "1",
            "format": "json",
        })
        pages = data.get("query", {}).get("pages", {})
        for p in pages.values():
            t = p.get("title")
            if "missing" in p:
                print(f"  [missing] {t}")
                continue
            orig = (p.get("original") or {}).get("source")
            thumb = (p.get("thumbnail") or {}).get("source")
            if not orig:
                print(f"  [no-img]  {t}")
                continue
            # 从 URL 提取 File 标题
            import urllib.parse
            path = urllib.parse.urlparse(orig).path  # /wikipedia/commons/x/xx/Name.jpg
            seg = path.split("/")
            if len(seg) >= 2:
                import urllib.parse as up
                fname = "File:" + up.unquote(seg[-1]).split("?")[0]
            else:
                fname = None
            print(f"  [ok]      {t} -> {fname}")
            if fname:
                found.append((t, fname))
        time.sleep(3)

    # 查许可
    print("\n--- licenses ---")
    for chunk in chunked([f for _, f in found], 25):
        data = curl_json("commons.wikimedia.org", {
            "action": "query",
            "titles": "|".join(chunk),
            "prop": "imageinfo",
            "iiprop": "url|size|mime|extmetadata",
            "format": "json",
        })
        for p in data.get("query", {}).get("pages", {}).values():
            ii = (p.get("imageinfo") or [{}])[0]
            if not ii:
                print(f"  [noinfo] {p.get('title')}")
                continue
            em = ii.get("extmetadata", {})
            lic = em.get("LicenseShortName", {}).get("value", "?")
            print(f"  {p.get('title')} | {lic} | {ii.get('width')}x{ii.get('height')} | {ii.get('mime')}")
        time.sleep(3)


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2:])
