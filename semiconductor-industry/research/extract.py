#!/usr/bin/env python3
"""Research helper: fetch a URL and print sentence snippets matching patterns.
Usage: python3 extract.py URL "pattern1" "pattern2" ...
Only used for fact-checking during site research; not part of the site.
"""
import sys, re, html, urllib.request

url = sys.argv[1]
pats = sys.argv[2:]
req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0 (compatible; research/1.0)'})
try:
    data = urllib.request.urlopen(req, timeout=40).read().decode('utf-8', 'ignore')
except Exception as e:
    print(f"FETCH-ERROR {url}: {e}")
    sys.exit(1)
text = re.sub(r'<script.*?</script>|<style.*?</style>|<!--.*?-->', ' ', data, flags=re.S | re.I)
text = re.sub(r'<[^>]+>', ' ', text)
text = html.unescape(text)
text = re.sub(r'\s+', ' ', text)
for p in pats:
    found = 0
    for m in re.finditer(p, text, flags=re.I):
        s = max(0, m.start() - 130)
        e = min(len(text), m.end() + 130)
        print(f"[{p}] ...{text[s:e]}...")
        found += 1
        if found >= 2:
            break
    if found == 0:
        print(f"[{p}] NO-MATCH")
