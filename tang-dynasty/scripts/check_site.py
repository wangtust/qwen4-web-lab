#!/usr/bin/env python3
"""全站自检：本地链接/资源存在性、图片有效性、HTML 基本结构、锚点完整性、
跨页锚点（pages/*.html 间 xxx.html#anchor 引用）、外链域名白名单。"""
import html.parser
import io
import json
import os
import re
import sys
from urllib.parse import urlparse

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
errors = []
warnings = []

HTML_FILES = ["index.html"] + [
    f"pages/{n}" for n in sorted(os.listdir(os.path.join(ROOT, "pages")))
    if n.endswith(".html")
]


def read(p):
    return io.open(os.path.join(ROOT, p), encoding="utf-8").read()


class LinkParser(html.parser.HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.links = []
        self.imgs = []
        self.ids = set()

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if "id" in a:
            self.ids.add(a["id"])
        if tag == "a" and "href" in a:
            self.links.append(a["href"])
        if tag == "img" and "src" in a:
            self.imgs.append(a["src"])
        if tag == "link" and a.get("rel") == "stylesheet":
            self.links.append(a.get("href", ""))
        if tag == "script" and "src" in a:
            self.links.append(a["src"])


# 外链白名单：仅允许以下域名（第 2 轮建议 4；新增外链需先在此登记）
EXTERNAL_WHITELIST = {
    "fonts.googleapis.com",   # Google Fonts 样式入口
    "fonts.gstatic.com",      # Google Fonts 字体文件
    "commons.wikimedia.org",  # 维基共享资源（图像来源链接）
}


def domain_of(url):
    try:
        return urlparse(url).netloc.lower().rsplit(":", 1)[0]
    except ValueError:
        return ""


# 第一遍：结构检查 + 解析（收集每页 ids/links/imgs）
PARSED = {}
for f in HTML_FILES:
    src = read(f)
    # 结构检查
    if not src.lstrip().startswith("<!DOCTYPE html>"):
        errors.append(f"{f}: 缺少 DOCTYPE")
    if "<title>" not in src:
        errors.append(f"{f}: 缺少 <title>")
    if 'lang="zh-CN"' not in src:
        errors.append(f"{f}: 缺少 lang=zh-CN")
    parser = LinkParser()
    parser.feed(src)
    PARSED[f] = parser

HTML_SET = set(HTML_FILES)

# 第二遍：链接/图片/锚点/外链白名单/残片
for f in HTML_FILES:
    src = read(f)
    parser = PARSED[f]
    base = os.path.dirname(f)
    for href in parser.links:
        if href == "":
            continue
        if href.startswith(("http://", "https://")):
            dom = domain_of(href)
            if dom not in EXTERNAL_WHITELIST:
                errors.append(f"{f}: 外链域名不在白名单（{dom or '无法解析'}）-> {href}")
            continue
        if href.startswith("mailto:"):
            continue
        if href.startswith("#"):
            if href[1:] and href[1:] not in parser.ids:
                errors.append(f"{f}: 锚点 {href} 无对应 id")
            continue
        target, _, frag = href.partition("#")
        target = target.split("?")[0]
        if not target:
            if frag and frag not in parser.ids:
                errors.append(f"{f}: 锚点 #{frag} 无对应 id")
            continue
        path = os.path.normpath(os.path.join(base, target))
        if not os.path.exists(os.path.join(ROOT, path)):
            errors.append(f"{f}: 链接不存在 -> {href}")
            continue
        # 跨页锚点：目标为本项目 HTML 页面时，校验 #fragment 在目标页存在
        if frag and path in HTML_SET and frag not in PARSED[path].ids:
            errors.append(f"{f}: 跨页锚点 {href} 在目标页无对应 id")
    for img in parser.imgs:
        if img.startswith("http"):
            dom = domain_of(img)
            if dom not in EXTERNAL_WHITELIST:
                errors.append(f"{f}: 外链图片域名不在白名单（{dom or '无法解析'}）-> {img}")
            continue
        path = os.path.normpath(os.path.join(base, img.split("?")[0]))
        fp = os.path.join(ROOT, path)
        if not os.path.exists(fp):
            errors.append(f"{f}: 图片不存在 -> {img}")
        elif os.path.getsize(fp) < 2048:
            errors.append(f"{f}: 图片过小({os.path.getsize(fp)}B) -> {img}")
    # 乱码/残片扫描（先遮蔽 http(s) URL，避免对合法查询串误报）
    scan_src = re.sub(r"https?://[^\s\"'<>]+", "URL", src)
    for pat in [r"\?\s*？", r"？\s*？", r"[a-zA-Z]{3,}\?", r"\?\s*/\s*\?"]:
        for m in re.finditer(pat, scan_src):
            seg = scan_src[max(0, m.start() - 40):m.start() + 40].replace("\n", " ")
            errors.append(f"{f}: 疑似残片 …{seg}…")

# images_meta 与磁盘一致性
meta = json.load(open(os.path.join(ROOT, "data", "images_meta.json"), encoding="utf-8"))
for r in meta:
    if r["status"] == "ok":
        fp = os.path.join(ROOT, r["path"])
        if not os.path.exists(fp):
            errors.append(f"meta: {r['path']} 标记 ok 但文件不存在")

# 图片有效性（文件头）
for dirpath, _, files in os.walk(os.path.join(ROOT, "assets", "images")):
    for fn in files:
        fp = os.path.join(dirpath, fn)
        head = open(fp, "rb").read(8)
        ok = head[:3] == b"\xff\xd8\xff" or head[:8] == b"\x89PNG\r\n\x1a\n"
        if not ok:
            errors.append(f"图片格式异常: {os.path.relpath(fp, ROOT)}")

# JS 语法粗检（node）
import subprocess
js = os.path.join(ROOT, "assets", "js", "main.js")
r = subprocess.run(["node", "--check", js], capture_output=True, text=True)
if r.returncode != 0:
    errors.append(f"main.js 语法错误: {r.stderr[:200]}")

print(f"检查 {len(HTML_FILES)} 个页面，{len(meta)} 条图像元数据")
if warnings:
    print("\n警告:")
    for w in warnings:
        print(" -", w)
if errors:
    print(f"\n错误 {len(errors)} 项:")
    for e in errors:
        print(" -", e)
    sys.exit(1)
print("全部通过 ✔")
