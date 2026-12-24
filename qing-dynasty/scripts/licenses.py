#!/usr/bin/env python3
"""批量查询 Commons 文件许可。用法: licenses.py "File:A" "File:B" ..."""
import json
import subprocess
import sys
import time

UA = "QingDynastyStudySite/1.0 (educational; non-commercial)"


def curl_json(params):
    import urllib.parse
    url = "https://commons.wikimedia.org/w/api.php?" + urllib.parse.urlencode(params)
    for attempt in range(3):
        try:
            out = subprocess.run(
                ["curl", "-sS", "-m", "30", "-A", UA, url],
                capture_output=True, text=True, timeout=45,
            )
            data = json.loads(out.stdout)
            if "error" in data:
                raise RuntimeError(str(data["error"])[:150])
            return data
        except Exception:
            if attempt < 2:
                time.sleep(6 * (attempt + 1))
                continue
            return {}


def chunked(seq, n):
    for i in range(0, len(seq), n):
        yield seq[i:i + n]


def main(files):
    for chunk in chunked(files, 25):
        d = curl_json({
            "action": "query", "titles": "|".join(chunk),
            "prop": "imageinfo", "iiprop": "url|size|mime|extmetadata", "format": "json",
        })
        for p in d.get("query", {}).get("pages", {}).values():
            ii = (p.get("imageinfo") or [{}])[0]
            if not ii:
                print(f"MISSING | {p.get('title')}")
                continue
            em = ii.get("extmetadata", {})
            lic = em.get("LicenseShortName", {}).get("value", "?")
            print(f"{lic:>16} | {ii.get('width')}x{ii.get('height')} | {p.get('title')}")
        time.sleep(3)


if __name__ == "__main__":
    main(sys.argv[1:])
