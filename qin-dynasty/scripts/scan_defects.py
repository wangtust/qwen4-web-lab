#!/usr/bin/env python3
"""扫描 HTML/JS 中可疑的生成瑕疵：'？ ？' 占位、混入英文单词、残留标记等。"""
import re, sys, os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
files = []
for base, dirs, fs in os.walk(ROOT):
    dirs[:] = [d for d in dirs if d not in (".git", "node_modules", "scripts", "docs", "data")]
    for f in fs:
        if f.endswith((".html", ".js", ".css")):
            files.append(os.path.join(base, f))

BAD = [
    (r"[?？]\s*[?？]", "占位问号"),
    (r"[一-鿿][a-zA-Z]{3,}", "中文后接英文(检查)"),
    (r"[a-zA-Z]{3,}[一-鿿]", "英文后接中文(检查)"),
    (r"——不，是", "自纠残留"),
    (r"<br\s*[一-鿿]", "br标签损坏"),
    (r"？\s*？", "双问号"),
]
for p in sorted(files):
    s = open(p, encoding="utf-8").read()
    for i, line in enumerate(s.split("\n"), 1):
        for pat, name in BAD:
            if re.search(pat, line):
                # 过滤合法的 class/URL/文件名上下文
                m = re.search(pat, line)
                seg = line[max(0, m.start()-30):m.end()+30]
                if re.search(r'(class|href|src|style|\.html|\.js|\.css|\.jpg|aria|role|data-)', seg):
                    continue
                print(f"{os.path.relpath(p, ROOT)}:{i} [{name}] …{seg.strip()}…")
print("扫描完成")
