#!/usr/bin/env python3
"""质量检查：扫描 HTML/JS 中的乱码问号、残留占位词、未闭合标签迹象。
用法：python3 scripts/check_quality.py [文件...]（默认扫描 index.html 与 pages/*.html、assets/js/*.js）"""
import re, sys, pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
CJK = r"\u4e00-\u9fff\u3000-\u303f\uff00-\uffef"

def check_text(path):
    problems = []
    try:
        text = path.read_text(encoding="utf-8")
    except Exception as e:
        return [f"读取失败: {e}"]
    # 去掉标签与属性后检查正文（避免误报 URL/属性中的 ?）
    stripped = re.sub(r"<[^>]+>", " ", text)
    stripped = re.sub(r"https?://\S+", " ", stripped)
    # 半角问号紧邻 CJK = 乱码迹象
    for m in re.finditer(rf"[{CJK}]\?|\?[{CJK}]", stripped):
        s = max(0, m.start() - 12)
        problems.append(f"L? 乱码问号: …{stripped[s:m.end()+12].strip()}…")
    # 占位词
    for pat in (r"\bhmm\b", r"\bTODO\b", r"\bFIXME\b", r"\blorem\b", r"\bxxx\b", r"\?\?"):
        for m in re.finditer(pat, text, re.I):
            s = max(0, m.start() - 20)
            problems.append(f"占位词 {pat}: …{text[s:m.end()+20].strip()[:60]}…")
    # HTML 结构迹象
    if path.suffix == ".html":
        if "<html" not in text:
            problems.append("缺少 <html>")
        if "</html>" not in text:
            problems.append("缺少 </html>")
        for tag in ("main", "footer"):
            if f"<{tag}" in text and f"</{tag}>" not in text:
                problems.append(f"未闭合 <{tag}>")
    return problems[:12]

def main():
    targets = sys.argv[1:]
    if not targets:
        targets = [str(ROOT / "index.html")] + \
                  [str(p) for p in sorted((ROOT / "pages").glob("*.html"))] + \
                  [str(p) for p in sorted((ROOT / "assets/js").glob("*.js"))]
    bad = 0
    for t in targets:
        p = pathlib.Path(t)
        if not p.is_absolute():
            p = ROOT / p
        probs = check_text(p)
        if probs:
            bad += 1
            print(f"✗ {p.relative_to(ROOT)}")
            for x in probs:
                print("   ", x)
    print(f"\n检查 {len(targets)} 个文件，{bad} 个有问题。")
    sys.exit(1 if bad else 0)

if __name__ == "__main__":
    main()
