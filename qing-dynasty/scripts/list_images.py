#!/usr/bin/env python3
"""列出维基条目的全部内嵌图片文件，便于挑选。用法: list_images.py <wiki> <title>..."""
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
            data = json.loads(out.stdout)
            if "error" in data:
                raise RuntimeError(str(data["error"])[:150])
            return data
        except Exception:
            if attempt < 2:
                time.sleep(6 * (attempt + 1))
                continue
            print(f"  ERROR", file=sys.stderr)
            return {}


def main(wiki, titles):
    host = {"zh": "zh.wikipedia.org", "en": "en.wikipedia.org"}[wiki]
    for t in titles:
        data = curl_json(host, {
            "action": "query", "titles": t, "prop": "images",
            "imlimit": "50", "redirects": "1", "format": "json",
        })
        for p in data.get("query", {}).get("pages", {}).values():
            print(f"\n== [{wiki}] {p.get('title')}")
            for im in p.get("images", []):
                nt = im.get("title", "")
                if any(x in nt.lower() for x in (".svg", "icon", "logo", "symbol", "edit", "wiki", "commons-logo")):
                    continue
                print("   ", nt)
        time.sleep(2.5)


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2:])
