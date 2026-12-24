#!/usr/bin/env python3
"""轻量研究助手：抓取 Wikipedia 纯文本摘录并按关键词提取上下文片段。
用法: research.py <zh|en> <页面标题> <关键词1>[,<关键词2>...] [--win N] [--max LINES]
"""
import sys, json, re, urllib.request, urllib.parse

def fetch(lang, title):
    url = (f"https://{lang}.wikipedia.org/w/api.php?action=query&prop=extracts"
           f"&explaintext=1&format=json&redirects=1&titles=" + urllib.parse.quote(title))
    req = urllib.request.Request(url, headers={"User-Agent": "history-research/1.0"})
    with urllib.request.urlopen(req, timeout=25) as r:
        data = json.load(r)
    pages = data["query"]["pages"]
    for p in pages.values():
        return p.get("extract", "")
    return ""

def main():
    lang, title = sys.argv[1], sys.argv[2]
    kws = [k for k in sys.argv[3].split(",") if k] if len(sys.argv) > 3 else []
    win, maxlines = 260, 14
    args = sys.argv[4:]
    for i, a in enumerate(args):
        if a == "--win" and i + 1 < len(args): win = int(args[i+1])
        if a == "--max" and i + 1 < len(args): maxlines = int(args[i+1])
    text = fetch(lang, title)
    if not text:
        print(f"[EMPTY] {lang}:{title}")
        return
    print(f"### {lang}:{title} (全文{len(text)}字)")
    if not kws:
        print(text[:1200])
        return
    shown = 0
    lines = text.split("\n")
    used_spans = []
    for kw in kws:
        if shown >= maxlines: break
        pat = re.compile(re.escape(kw))
        found = 0
        for m in pat.finditer(text):
            if any(abs(m.start()-s) < win for s in used_spans): continue
            used_spans.append(m.start())
            s = max(0, m.start()-win//2); e = min(len(text), m.start()+win)
            print(f"--[{kw}]-- …{text[s:e].strip()}…")
            found += 1
            shown += 1
            if found >= 2 or shown >= maxlines: break
    if shown == 0:
        print("[NO MATCH] 关键词:", ",".join(kws))

if __name__ == "__main__":
    main()
