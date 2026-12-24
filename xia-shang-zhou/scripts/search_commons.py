#!/usr/bin/env python3
"""在维基共享资源上检索夏商周主题图片（仅查询，不下载）。"""
import json
import sys
import urllib.parse
import urllib.request

API = "https://commons.wikimedia.org/w/api.php"
HEADERS = {"User-Agent": "XiaShangZhouSite/1.0 (educational project)"}

QUERIES = [
    "Houmuwu ding",
    "Simuwu ding",
    "four ram zun",
    "Fu Hao owl zun",
    "Li gui",
    "He zun",
    "Mao Gong ding",
    "Da Yu ding",
    "oracle bone inscription",
    "Yinxu ruins",
    "Erlitou",
    "Erlitou turquoise",
    "Taosi painted pottery dragon",
    "Jin marquis bells",
    "Fenghao capital",
    "Zhengzhou Shang city",
    "Yanshi Shang city",
    "bronze taotie",
]


def search(q, limit=8):
    params = {
        "action": "query",
        "list": "search",
        "srsearch": q,
        "srnamespace": "6",
        "srlimit": str(limit),
        "format": "json",
    }
    url = API + "?" + urllib.parse.urlencode(params)
    req = urllib.request.Request(url, headers=HEADERS)
    with urllib.request.urlopen(req, timeout=25) as r:
        data = json.load(r)
    return [x["title"] for x in data.get("query", {}).get("search", [])]


def main():
    queries = sys.argv[1:] or QUERIES
    for q in queries:
        try:
            titles = search(q)
        except Exception as e:  # noqa: BLE001
            print(f"## {q}\n  ERROR {e}")
            continue
        print(f"## {q}")
        for t in titles:
            print(f"  {t}")


if __name__ == "__main__":
    main()
