/* ==========================================================================
   site.js —— 全站共享脚本
   职责：顶栏导航高亮、来源引用浮注、术语中英对照浮窗、练习判定、
        减少动态效果开关、资料来源页/术语页/算法索引的运行时渲染。
   依赖：data/sources.js、data/glossary.js、data/algorithms.js（可选，按页加载）
   说明：全部为经典脚本（非 module），保证 file:// 离线打开也可运行。
   ========================================================================== */
(function () {
  "use strict";

  var PC = (window.PC = window.PC || {});

  /* ---------- 小工具 ---------- */
  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }
  function el(tag, attrs, children) {
    var n = document.createElement(tag);
    if (attrs) for (var k in attrs) {
      if (k === "class") n.className = attrs[k];
      else if (k === "html") n.innerHTML = attrs[k];
      else if (k === "text") n.textContent = attrs[k];
      else if (k.slice(0, 2) === "on" && typeof attrs[k] === "function") n.addEventListener(k.slice(2), attrs[k]);
      else if (attrs[k] != null) n.setAttribute(k, attrs[k]);
    }
    (Array.isArray(children) ? children : children != null ? [children] : []).forEach(function (c) {
      if (c == null) return;
      n.appendChild(typeof c === "string" ? document.createTextNode(c) : c);
    });
    return n;
  }
  function svgEl(tag, attrs) {
    var n = document.createElementNS("http://www.w3.org/2000/svg", tag);
    if (attrs) for (var k in attrs) if (attrs[k] != null) n.setAttribute(k, attrs[k]);
    return n;
  }
  /* 确定性伪随机数（mulberry32）：随机化算法图解固定种子可复现 */
  function mulberry32(seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function parseArray(text) {
    /* 解析 "3, 1, 4" 或 "3 1 4"；支持 a-b 表示整数区间（如 1-8） */
    if (!text) return [];
    var out = [];
    String(text).split(/[,，\s]+/).forEach(function (tok) {
      tok = tok.trim();
      if (!tok) return;
      var m = tok.match(/^(-?\d+)\s*[-–]\s*(-?\d+)$/);
      if (m) {
        var lo = parseInt(m[1], 10), hi = parseInt(m[2], 10);
        if (lo <= hi && hi - lo <= 64) for (var v = lo; v <= hi; v++) out.push(v);
        return;
      }
      var num = Number(tok);
      if (isFinite(num)) out.push(num);
      else out.push(tok); /* 允许字符串元素（非交换结合运算演示用） */
    });
    return out.slice(0, 64);
  }

  PC.util = { esc: esc, el: el, svgEl: svgEl, mulberry32: mulberry32, parseArray: parseArray };

  /* ---------- 减少动态效果 ---------- */
  var rmQuery = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;
  function applyReducedMotion(on) {
    document.body.classList.toggle("reduced-motion", !!on);
    try { localStorage.setItem("pc-reduced-motion", on ? "1" : "0"); } catch (e) { /* 离线 file:// 可能失败，忽略 */ }
    var box = document.getElementById("rm-toggle");
    if (box) box.checked = !!on;
    document.dispatchEvent(new CustomEvent("pc-motion-change", { detail: { reduced: !!on } }));
  }
  PC.reducedMotion = function () {
    return document.body.classList.contains("reduced-motion") || !!(rmQuery && rmQuery.matches);
  };

  /* ---------- 浮窗（引用/术语） ---------- */
  var popEl = null, popTimer = null;
  function hidePop() {
    if (popEl && popEl.parentNode) popEl.parentNode.removeChild(popEl);
    popEl = null;
  }
  function showPop(anchor, html) {
    hidePop();
    popEl = el("div", { class: "term-pop", role: "tooltip", html: html });
    popEl.style.position = "absolute";
    document.body.appendChild(popEl);
    var r = anchor.getBoundingClientRect();
    var top = r.bottom + window.scrollY + 8;
    var left = Math.min(r.left + window.scrollX, window.scrollX + document.documentElement.clientWidth - popEl.offsetWidth - 12);
    popEl.style.top = top + "px";
    popEl.style.left = Math.max(8, left) + "px";
  }
  function bindSourcePops() {
    document.querySelectorAll("a.src[data-src], sup.src[data-src]").forEach(function (a) {
      a.addEventListener("mouseenter", function () {
        var src = (window.PC_SOURCES || []).filter(function (s) { return s.id === a.getAttribute("data-src"); })[0];
        if (!src) return;
        clearTimeout(popTimer);
        popTimer = setTimeout(function () {
          showPop(a, "<span class='tp-zh'>" + esc(src.title) + "</span><br><span class='tp-en'>" + esc(src.venue) + "</span>");
        }, 120);
      });
      a.addEventListener("mouseleave", function () { clearTimeout(popTimer); hidePop(); });
    });
  }
  function bindTermPops() {
    document.querySelectorAll(".term[data-term]").forEach(function (t) {
      if (t.__pcTermBound) return;
      t.__pcTermBound = true;
      t.setAttribute("tabindex", "0");
      function show() {
        var name = t.getAttribute("data-term");
        var g = (window.PC_GLOSSARY && window.PC_GLOSSARY.terms || []).filter(function (x) { return x.zh === name; })[0];
        if (!g) return;
        var ch = g.ch ? "（第 " + g.ch + " 章）" : "";
        showPop(t, "<span class='tp-zh'>" + esc(g.zh) + "</span> <span class='tp-en'>" + esc(g.en) + "</span>" + esc(ch) + "<br>" + esc(g.def));
      }
      t.addEventListener("mouseenter", show);
      t.addEventListener("focus", show);
      t.addEventListener("mouseleave", hidePop);
      t.addEventListener("blur", hidePop);
      t.addEventListener("keydown", function (e) { if (e.key === "Escape") hidePop(); });
    });
  }

  /* ---------- 练习判定 ---------- */
  function bindExercises() {
    document.querySelectorAll("[data-pc-check]").forEach(function (btn) {
      if (btn.__pcBound) return;
      btn.__pcBound = true;
      btn.addEventListener("click", function () {
        var input = document.getElementById(btn.getAttribute("data-pc-check"));
        var verdict = document.getElementById(btn.getAttribute("data-pc-verdict"));
        if (!input || !verdict) return;
        var expect = btn.getAttribute("data-answer").split("|");
        var got = input.value.trim();
        var ok = expect.some(function (e) { return e.trim() === got; });
        /* 数值型答案允许等价写法（如 12 vs 12.0） */
        if (!ok && got !== "" && isFinite(Number(got))) {
          ok = expect.some(function (e) { return isFinite(Number(e)) && Number(e) === Number(got); });
        }
        input.classList.toggle("correct", ok);
        input.classList.toggle("wrong", !ok);
        verdict.textContent = ok ? "✓ 正确" : "✗ 再想想";
        verdict.className = "verdict " + (ok ? "ok" : "bad");
      });
    });
  }

  /* ---------- 顶栏导航 ---------- */
  var NAV_ITEMS = [
    { href: "index.html", label: "首页" },
    { href: "pages/ch01-parallelism.html", label: "01 并行性" },
    { href: "pages/ch02-limits.html", label: "02 边界" },
    { href: "pages/ch03-models.html", label: "03 模型" },
    { href: "pages/ch04-primitives.html", label: "04 基本操作" },
    { href: "pages/ch05-sorting.html", label: "05 分治排序" },
    { href: "pages/ch06-graphs.html", label: "06 树与图" },
    { href: "pages/ch07-scheduling.html", label: "07 调度正确性" },
    { href: "pages/ch08-machine.html", label: "08 机器成本" },
    { href: "pages/ch09-advanced.html", label: "09 进阶" },
    { href: "pages/glossary.html", label: "术语表" },
    { href: "pages/sources.html", label: "资料来源" }
  ];
  function buildNav() {
    var navs = document.querySelectorAll("[data-nav]");
    if (!navs.length) return;
    var inPages = /\/pages\//.test(location.pathname);
    var pre = inPages ? "../" : "pages/";
    /* 当前页面的「根相对」路径，用于 aria-current 判定 */
    var hereRootRel = inPages ? "pages/" + location.pathname.split("/").pop() : location.pathname.split("/").pop() || "index.html";
    navs.forEach(function (nav) {
      nav.innerHTML = "";
      NAV_ITEMS.forEach(function (item) {
        var target;
        if (!inPages) target = item.href;                       /* 根目录页面：直接链接 */
        else target = item.href.indexOf("pages/") === 0 ? item.href.slice(6) : "../" + item.href;
        var a = el("a", { href: target, text: item.label });
        if (item.href === hereRootRel) a.setAttribute("aria-current", "page");
        nav.appendChild(a);
      });
    });
  }
  function initNav() {
    buildNav();
    var brand = document.querySelector(".brand");
    if (brand) brand.setAttribute("href", /\/pages\//.test(location.pathname) ? "../index.html" : "index.html");
  }

  /* ---------- 资料来源页渲染 ---------- */
  PC.renderSources = function (mountId) {
    var mount = document.getElementById(mountId);
    if (!mount || !window.PC_SOURCES) return;
    var statusText = { ok: "✓ 可直接访问", archived: "⚠ 原链接 404，经存档副本核实", secondary: "◦ 经二手来源核对书目", excerpt: "◍ 经检索全文摘录核对（未逐篇下载）" };
    var frag = document.createDocumentFragment();
    window.PC_SOURCES.forEach(function (s) {
      var card = el("div", { class: "callout", id: s.id, style: "border-left-color:var(--violet)" });
      card.style.background = "var(--panel)";
      card.appendChild(el("span", { class: "callout-title", text: s.id + " · " + s.title }));
      var meta = el("div", { style: "font-size:0.85rem;color:var(--ink-2)" });
      meta.appendChild(el("div", { text: s.authors }));
      meta.appendChild(el("div", { text: s.venue }));
      var urlLine = el("div", { style: "font-size:0.82rem;margin-top:0.3em" });
      urlLine.appendChild(document.createTextNode("链接："));
      urlLine.appendChild(el("a", { href: s.url, target: "_blank", rel: "noopener", text: s.url }));
      if (s.altUrls) s.altUrls.forEach(function (u) {
        urlLine.appendChild(document.createElement("br"));
        urlLine.appendChild(document.createTextNode("镜像："));
        urlLine.appendChild(el("a", { href: u, target: "_blank", rel: "noopener", text: u }));
      });
      meta.appendChild(urlLine);
      meta.appendChild(el("div", { style: "font-size:0.82rem", text: "查阅日期：" + s.accessDate + " · 状态：" + (statusText[s.status] || s.status) }));
      card.appendChild(meta);
      if (s.usedFor && s.usedFor.length) {
        var ul = el("ul", { class: "tight", style: "font-size:0.84rem;margin:0.4em 0 0" });
        s.usedFor.forEach(function (u) { ul.appendChild(el("li", { text: u })); });
        card.appendChild(el("div", { style: "font-size:0.8rem;color:var(--ink-3);margin-top:0.4em", text: "支撑结论：" }));
        card.appendChild(ul);
      }
      if (s.note) card.appendChild(el("div", { style: "font-size:0.8rem;color:var(--ink-3);margin-top:0.4em;border-top:1px dashed var(--rule);padding-top:0.4em", text: "核实说明：" + s.note }));
      frag.appendChild(card);
    });
    mount.appendChild(frag);
  };

  /* ---------- 术语页渲染 ---------- */
  PC.renderGlossary = function (mountNotation, mountTerms) {
    var g = window.PC_GLOSSARY;
    if (!g) return;
    var mn = document.getElementById(mountNotation);
    if (mn) {
      var t = el("table", { class: "data" });
      t.appendChild(el("thead", null, el("tr", null, [el("th", { text: "符号" }), el("th", { text: "名称" }), el("th", { text: "含义" })])));
      var tb = el("tbody");
      g.notation.forEach(function (n) {
        tb.appendChild(el("tr", null, [
          el("td", { class: "m", text: n.sym, style: "font-size:1.05em" }),
          el("td", { text: n.name }),
          el("td", { text: n.def })
        ]));
      });
      t.appendChild(tb);
      mn.appendChild(t);
    }
    var mt = document.getElementById(mountTerms);
    if (mt) {
      var byCh = {};
      g.terms.forEach(function (x) { (byCh[x.ch] = byCh[x.ch] || []).push(x); });
      Object.keys(byCh).sort(function (a, b) { return a - b; }).forEach(function (ch) {
        mt.appendChild(el("h3", { text: "第 " + ch + " 章" }));
        var t2 = el("table", { class: "data" });
        t2.appendChild(el("thead", null, el("tr", null, [el("th", { text: "中文" }), el("th", { text: "English" }), el("th", { text: "释义" })])));
        var tb2 = el("tbody");
        byCh[ch].forEach(function (x) {
          tb2.appendChild(el("tr", null, [
            el("td", { text: x.zh, style: "white-space:normal" }),
            el("td", { text: x.en, style: "font-family:var(--font-serif);font-style:italic" }),
            el("td", { text: x.def })
          ]));
        });
        t2.appendChild(tb2);
        mt.appendChild(t2);
      });
    }
  };

  /* ---------- 首页算法索引渲染 ---------- */
  PC.renderAlgoIndex = function (mountId) {
    var mount = document.getElementById(mountId);
    if (!mount || !window.PC_ALGOS) return;
    var t = el("table", { class: "data" });
    t.appendChild(el("thead", null, el("tr", null, [
      el("th", { text: "算法" }), el("th", { text: "章节" }),
      el("th", { class: "num", text: "工作量 W" }), el("th", { class: "num", text: "跨度 S" }),
      el("th", { text: "备注" })
    ])));
    var tb = el("tbody");
    window.PC_ALGOS.forEach(function (a) {
      var nameCell = el("td");
      nameCell.appendChild(el("div", { text: a.zh, style: "font-weight:600" }));
      nameCell.appendChild(el("div", { text: a.en, style: "font-size:0.78rem;color:var(--ink-3);font-family:var(--font-serif);font-style:italic" }));
      var chCell = el("td");
      var link = el("a", { href: a.page, text: "第 " + a.ch + " 章" });
      chCell.appendChild(link);
      if (a.viz) chCell.appendChild(el("div", null, el("a", { href: a.page + a.viz, text: "图解 ↘", style: "font-size:0.78rem" })));
      tb.appendChild(el("tr", null, [
        nameCell, chCell,
        el("td", { class: "num", text: a.work }),
        el("td", { class: "num", text: a.span }),
        el("td", { text: a.note || "", style: "font-size:0.82rem;color:var(--ink-2)" })
      ]));
    });
    t.appendChild(tb);
    mount.appendChild(t);
  };

  /* ---------- 启动 ---------- */
  document.addEventListener("DOMContentLoaded", function () {
    initNav();
    bindSourcePops();
    bindTermPops();
    bindExercises();
    /* 减少动态效果：读取偏好 + 顶栏开关 */
    var saved = null;
    try { saved = localStorage.getItem("pc-reduced-motion"); } catch (e) { /* ignore */ }
    var startReduced = saved != null ? saved === "1" : !!(rmQuery && rmQuery.matches);
    if (startReduced) document.body.classList.add("reduced-motion");
    var toggle = document.getElementById("rm-toggle");
    if (toggle) {
      toggle.checked = document.body.classList.contains("reduced-motion");
      toggle.addEventListener("change", function () { applyReducedMotion(toggle.checked); });
    }
    if (rmQuery && rmQuery.addEventListener) {
      rmQuery.addEventListener("change", function (e) { if (saved == null) applyReducedMotion(e.matches); });
    }
  });
})();
