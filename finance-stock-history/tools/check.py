#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
tools/check.py — finance-stock-history 静态完整性校验（可复跑，供每轮优化收尾使用）

用法：
    python3 tools/check.py          # 退出码 0 = 全部通过；1 = 存在失败项
    （依赖：仅标准库；若系统有 node，另跑 JS 语法检查 node --check）

覆盖（对应 docs/verification.md 第 1—3 轮的验证项固化）：
  1. JSON 合法性：data/sources.json、data/events.json
  2. sources.json 结构：id 唯一、必填字段齐全、类别与 type 取值合法、
     URL 形如 http(s)、accessed 形如 YYYY-MM-DD；
     ★ ASCII 引号防线：note 字段不得含 ASCII 双引号（U+0022）——
       第 1、2 轮曾两次因此损坏 JSON（历史教训）；其余字段含 ASCII
       双引号仅告警不失败。
  3. events.json 结构：必填字段、detail 指向的页面存在、
     types/region 取值在顶层 types/regions 列表内、year 为整数。
  4. 内链与锚点全检：解析全部 HTML 的 href/src，本地目标文件必须存在，
     #锚点必须在目标页 id 集合中（跨页锚点解析目标页）。
  5. 脚注环闭环：全部 13 个带 fnlist 页面（basics/market/evolution/china/events
     五主页面 + 8 个事件详情页）要求 id="fnN" 集合与 href="#fnN" 引用集合
     互为闭环（无孤儿脚注、无悬空引注）。
     第 4 轮起事件详情页不再豁免：其「关键事实」块与正文均带 sup 引注。
  6. 脚注编号一致性：fnlist 内 <ol start="N"> 的 N 必须等于列表中最小
     fn 编号（保证脚注显示序号与正文引注编号一致，第 2 轮修复项的固化）；
     且 fn 编号须连续无空洞。第 4 轮全局重编号后，全站脚注 fn1–fn160
     跨页唯一（每页一段连续区间），不再存在跨页重号。
  7. 图像署名文件：sources.json 的 images[].file 必须在 assets/images/ 下存在。
  8. JS 语法：node --check assets/js/*.js（node 可用时）。
  9. 事件详情页「关键事实」块至少含 1 处 sup.fn 引注（第 4 轮交付项固化）。
"""
import json
import os
import re
import subprocess
import sys
from html.parser import HTMLParser

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FAILS = []
WARNS = []
PASSES = []

_VOID_TAGS = {"area", "base", "br", "col", "embed", "hr", "img", "input",
              "link", "meta", "param", "source", "track", "wbr"}


def fail(msg):
    FAILS.append(msg)
    print("  ✗ FAIL " + msg)


def warn(msg):
    WARNS.append(msg)
    print("  ! WARN " + msg)


def ok(msg):
    PASSES.append(msg)
    print("  ✓ " + msg)


def rel(p):
    return os.path.relpath(p, ROOT)


# ---------------------------------------------------------------- HTML 解析
class PageParser(HTMLParser):
    """收集：链接(src/href)、全部 id、fnlist 区段内的 li id 与 ol start。"""

    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.links = []          # (attr, value)
        self.ids = set()
        self.fnlist_ids = []     # fnlist 内 li 的 fn 编号（按出现顺序）
        self.fnlist_ol_start = None
        self._in_fnlist = False
        self._fnlist_depth = 0
        self._depth = 0

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if "id" in a:
            self.ids.add(a["id"])
        for attr in ("href", "src"):
            if attr in a and a[attr]:
                self.links.append((attr, a[attr]))
        # fnlist 区段识别：<div class="fnlist" ...> ... </div>
        if tag == "div" and "fnlist" in (a.get("class") or ""):
            self._in_fnlist = True
            self._fnlist_depth = self._depth
        if self._in_fnlist:
            if tag == "ol" and self.fnlist_ol_start is None and "start" in a:
                try:
                    self.fnlist_ol_start = int(a["start"])
                except (TypeError, ValueError):
                    pass
            if tag == "li" and "id" in a:
                m = re.fullmatch(r"fn(\d+)", a["id"])
                if m:
                    self.fnlist_ids.append(int(m.group(1)))
        if tag not in _VOID_TAGS:
            self._depth += 1

    def handle_endtag(self, tag):
        if tag in _VOID_TAGS:
            return
        self._depth -= 1
        if self._in_fnlist and self._depth <= self._fnlist_depth:
            self._in_fnlist = False

    def handle_startendtag(self, tag, attrs):
        # 自闭合标签（<img ... />）：void 标签不改深度，其余配对处理
        self.handle_starttag(tag, attrs)
        if tag not in _VOID_TAGS:
            self.handle_endtag(tag)


def collect_refs(html_text):
    """正文中的脚注引注 href="#fnN"（含 sup 内与任意位置）。"""
    return [int(m) for m in re.findall(r'href="#fn(\d+)"', html_text)]


# ---------------------------------------------------------------- 主流程
def main():
    print("== finance-stock-history tools/check.py ==")

    html_files = []
    for dirpath, _dirnames, filenames in os.walk(ROOT):
        # 排除脚本与数据目录之外的非页面目录（本项目仅 assets/docs/tools 无 html）
        for fn in filenames:
            if fn.endswith(".html"):
                html_files.append(os.path.join(dirpath, fn))
    html_files.sort()
    ok("发现 HTML 页面 %d 个" % len(html_files))

    # ---- 1&2. sources.json ----
    print("\n[1] data/sources.json")
    src_path = os.path.join(ROOT, "data", "sources.json")
    try:
        with open(src_path, encoding="utf-8") as f:
            src_text = f.read()
        src = json.loads(src_text)
        ok("JSON 合法")
    except Exception as e:  # noqa: BLE001
        fail("JSON 解析失败：%s" % e)
        src = None

    if src is not None:
        sources = src.get("sources", [])
        cats = src.get("categories", [])
        ids = [s.get("id") for s in sources]
        dup = {i for i in ids if ids.count(i) > 1}
        if dup:
            fail("sources id 重复：%s" % sorted(dup))
        else:
            ok("来源 %d 条，id 无重复" % len(sources))

        req = ("id", "cat", "org", "title", "url", "accessed", "type", "note")
        bad_fields = []
        bad_cat, bad_type, bad_url, bad_date = [], [], [], []
        for s in sources:
            sid = s.get("id", "?")
            for k in req:
                if k not in s or s[k] in (None, ""):
                    bad_fields.append((sid, k))
            if s.get("cat") not in cats:
                bad_cat.append(sid)
            if s.get("type") not in ("一手", "权威二手"):
                bad_type.append(sid)
            u = s.get("url", "")
            if not re.match(r"^https?://", u):
                bad_url.append(sid)
            if not re.match(r"^\d{4}-\d{2}-\d{2}", s.get("accessed", "")):
                bad_date.append(sid)
        if bad_fields:
            fail("字段缺失/为空：%s" % bad_fields[:10])
        else:
            ok("必填字段齐全（%d 条 × %d 字段）" % (len(sources), len(req)))
        if bad_cat:
            fail("cat 不在 categories 内：%s" % bad_cat[:10])
        if bad_type:
            fail("type 取值非法：%s" % bad_type[:10])
        if bad_url:
            fail("url 非 http(s)：%s" % bad_url[:10])
        if bad_date:
            fail("accessed 非 YYYY-MM-DD：%s" % bad_date[:10])
        if not (bad_cat or bad_type or bad_url or bad_date):
            ok("类别/type/URL/查阅日期取值全部合法")

        # ★ ASCII 引号防线
        ascii_q_note = [s.get("id") for s in sources if '"' in (s.get("note") or "")]
        if ascii_q_note:
            fail("note 字段含 ASCII 双引号（历史损坏源，须改用中文引号）：%s" % ascii_q_note)
        else:
            ok("ASCII 引号防线：note 字段均不含 ASCII 双引号")
        ascii_q_other = [s.get("id") for s in sources
                         if any('"' in str(s.get(k, "")) for k in ("org", "title"))]
        if ascii_q_other:
            warn("org/title 含 ASCII 双引号（合法但易在手工编辑中出错）：%s" % ascii_q_other)

        # 图像署名文件存在性
        imgs = src.get("images", [])
        missing_img = [im.get("file") for im in imgs
                       if not os.path.isfile(os.path.join(ROOT, im.get("file", "")))]
        if missing_img:
            fail("图像署名文件缺失：%s" % missing_img)
        else:
            ok("图像署名 %d 张，本地文件齐全" % len(imgs))

    # ---- 3. events.json ----
    print("\n[2] data/events.json")
    ev_path = os.path.join(ROOT, "data", "events.json")
    try:
        with open(ev_path, encoding="utf-8") as f:
            ev = json.load(f)
        ok("JSON 合法")
    except Exception as e:  # noqa: BLE001
        fail("JSON 解析失败：%s" % e)
        ev = None

    if ev is not None:
        events = ev.get("events", [])
        etypes, eregions = set(ev.get("types", [])), set(ev.get("regions", []))
        req_ev = ("year", "yearLabel", "title", "subtitle", "detail", "region", "types", "magnitude")
        prob = []
        for e in events:
            eid = e.get("title", "?")
            for k in req_ev:
                if k not in e or e[k] in (None, "", []):
                    prob.append((eid, "缺字段 " + k))
            if not isinstance(e.get("year"), int):
                prob.append((eid, "year 非整数"))
            if e.get("region") not in eregions:
                prob.append((eid, "region 非法"))
            for t in e.get("types", []):
                if t not in etypes:
                    prob.append((eid, "type 非法 " + t))
            d = e.get("detail", "")
            if d and not os.path.isfile(os.path.join(ROOT, d)):
                prob.append((eid, "detail 文件不存在 " + d))
        if prob:
            fail("events.json 问题：%s" % prob[:10])
        else:
            ok("事件 %d 条：字段/类型/区域/detail 路径全部合法" % len(events))
        ascii_q_ev = [e.get("title") for e in events
                      if any('"' in str(v) for v in e.values() if isinstance(v, str))]
        if ascii_q_ev:
            warn("events.json 字符串含 ASCII 双引号：%s" % ascii_q_ev)

    # ---- 4. 内链与锚点 ----
    print("\n[3] 内链与锚点全检")
    id_map = {}     # 文件绝对路径 -> id 集合
    parsers = {}
    for p in html_files:
        with open(p, encoding="utf-8") as f:
            text = f.read()
        pp = PageParser()
        pp.feed(text)
        parsers[p] = pp
        id_map[p] = pp.ids

    total_links = 0
    broken_file, broken_anchor, broken_same = [], [], []
    for p in html_files:
        base = os.path.dirname(p)
        for attr, val in parsers[p].links:
            if val.startswith(("http://", "https://", "mailto:", "javascript:", "data:")):
                continue
            if val.startswith("#"):
                total_links += 1
                if val[1:] and val[1:] not in parsers[p].ids:
                    broken_same.append((rel(p), val))
                continue
            total_links += 1
            path_part, _, anchor = val.partition("#")
            target = os.path.normpath(os.path.join(base, path_part)) if path_part else p
            if not os.path.isfile(target):
                broken_file.append((rel(p), val))
                continue
            if anchor and target in id_map and anchor not in id_map[target]:
                broken_anchor.append((rel(p), val))
    if broken_file:
        fail("本地目标文件缺失 %d 处：%s" % (len(broken_file), broken_file[:8]))
    if broken_anchor:
        fail("跨页锚点失效 %d 处：%s" % (len(broken_anchor), broken_anchor[:8]))
    if broken_same:
        fail("页内锚点失效 %d 处：%s" % (len(broken_same), broken_same[:8]))
    if not broken_file and not broken_anchor and not broken_same:
        ok("本地链接 %d 处全部有效（含跨页与页内锚点）" % total_links)

    # ---- 5&6. 脚注环与编号 ----
    print("\n[4] 脚注环与编号一致性")
    # 第 4 轮起：13 个带 fnlist 页面全部纳入闭环检查（事件详情页不再豁免）
    FN_PAGES = ("pages/basics.html", "pages/market.html", "pages/evolution.html",
                "pages/china.html", "pages/events.html",
                "pages/events/south-sea-1720.html", "pages/events/crash-1929.html",
                "pages/events/breton-woods.html", "pages/events/black-monday-1987.html",
                "pages/events/asian-crisis-1997.html", "pages/events/dotcom-2000.html",
                "pages/events/gfc-2008.html", "pages/events/pandemic-2020.html")
    fn_overlap = {}
    for p in html_files:
        rp = rel(p)
        pp = parsers[p]
        with open(p, encoding="utf-8") as f:
            text = f.read()
        listed = set(pp.fnlist_ids)
        cited = set(collect_refs(text))
        if rp in FN_PAGES:
            if not listed:
                fail("%s：fnlist 为空或结构异常" % rp)
                continue
            orphan = listed - cited
            dangling = cited - listed
            if orphan:
                fail("%s：孤儿脚注（有列无引）%s" % (rp, sorted("fn%d" % n for n in orphan)))
            if dangling:
                fail("%s：悬空引注（有引无列）%s" % (rp, sorted("fn%d" % n for n in dangling)))
            if not orphan and not dangling:
                ok("%s：脚注环闭环（%d 条）" % (rp, len(listed)))
            lo, hi = min(listed), max(listed)
            if sorted(listed) != list(range(lo, hi + 1)):
                fail("%s：fn 编号不连续 %s" % (rp, sorted(listed)))
            if pp.fnlist_ol_start is None:
                if lo != 1:
                    fail("%s：fnlist 缺少 <ol start>（最小脚注号 fn%d，显示编号将错位）" % (rp, lo))
                else:
                    ok("%s：脚注自 fn1 起，无需 <ol start>" % rp)
            elif pp.fnlist_ol_start != lo:
                fail("%s：<ol start=%s> 与最小脚注号 fn%d 不一致（显示编号将错位）"
                     % (rp, pp.fnlist_ol_start, lo))
            else:
                ok("%s：<ol start=%d> 与脚注编号对齐" % (rp, lo))
            for n in listed:
                fn_overlap.setdefault(n, []).append(rp)
        else:
            # index/sources 等无 fnlist 页面：若出现引注则必须闭环（防误挂）
            if cited and cited != (cited & listed):
                fail("%s：出现脚注引注但无对应 fnlist（设计外）" % rp)
    dup_pages = {n: ps for n, ps in fn_overlap.items() if len(ps) > 1}
    if dup_pages:
        fail("脚注编号跨页重叠 %d 个（第 4 轮已全局重编号 fn1–fn160，此为回归）：%s"
             % (len(dup_pages), sorted("fn%d(%s)" % (n, ",".join(ps)) for n, ps in list(dup_pages.items())[:6])))

    # ---- 6. 事件详情页「关键事实」块引注（第 4 轮交付项固化） ----
    print("\n[4b] 事件详情页关键事实块引注")
    EVENT_PAGES = tuple(p for p in FN_PAGES if p.startswith("pages/events/"))
    no_cite = []
    for p in html_files:
        rp = rel(p)
        if rp not in EVENT_PAGES:
            continue
        with open(p, encoding="utf-8") as f:
            text = f.read()
        m = re.search(r'<section id="facts".*?</section>', text, re.S)
        if not m or 'sup class="fn"' not in m.group(0):
            no_cite.append(rp)
    if no_cite:
        fail("关键事实块缺 sup 引注：%s" % no_cite)
    else:
        ok("8 个事件详情页关键事实块均含 sup 引注（共 %d 页）" % len(EVENT_PAGES))

    # ---- 7. JS 语法 ----
    print("\n[5] JS 语法（node --check）")
    js_files = [os.path.join(ROOT, "assets", "js", f) for f in
                ("main.js", "charts.js", "timeline.js", "sims.js")]
    node = None
    for cand in ("node", "/usr/bin/node", "/usr/local/bin/node"):
        r = subprocess.run(["which", cand], capture_output=True) if cand == "node" else None
        if r and r.returncode == 0:
            node = r.stdout.decode().strip()
            break
        if cand != "node" and os.path.isfile(cand):
            node = cand
            break
    if node is None:
        try:
            r = subprocess.run(["node", "--version"], capture_output=True)
            if r.returncode == 0:
                node = "node"
        except FileNotFoundError:
            pass
    if node is None:
        warn("未找到 node，跳过 JS 语法检查")
    else:
        bad_js = []
        for j in js_files:
            if not os.path.isfile(j):
                bad_js.append(rel(j) + " 不存在")
                continue
            r = subprocess.run([node, "--check", j], capture_output=True)
            if r.returncode != 0:
                bad_js.append(rel(j) + ": " + r.stderr.decode()[:200])
        if bad_js:
            fail("JS 语法错误：%s" % bad_js)
        else:
            ok("4 个 JS 文件语法通过")

    # ---- 汇总 ----
    print("\n== 汇总：%d 通过 / %d 失败 / %d 告警 ==" % (len(PASSES), len(FAILS), len(WARNS)))
    if FAILS:
        for m in FAILS:
            print("  FAIL " + m)
        sys.exit(1)
    sys.exit(0)


if __name__ == "__main__":
    main()