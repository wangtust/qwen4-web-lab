/* ==========================================================================
   大元纪 · 全站共享脚本
   导航高亮 / 目录 scrollspy / 滚动浮现 / 术语弹出卡 / 返回顶部 / 筛选组件
   无框架依赖；尊重 prefers-reduced-motion。
   ========================================================================== */
(function () {
  "use strict";

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- 导航：当前项滚入视野 ---------- */
  function initNav() {
    var current = document.body.getAttribute("data-page");
    if (!current) return;
    var link = document.querySelector('.main-nav a[data-nav="' + current + '"]');
    if (link && link.scrollIntoView) {
      link.scrollIntoView({ block: "nearest", inline: "center" });
    }
  }

  /* ---------- 目录 scrollspy ---------- */
  function initToc() {
    var toc = document.querySelector(".toc ol");
    if (!toc) return;
    var links = Array.prototype.slice.call(toc.querySelectorAll("a[href^='#']"));
    if (!links.length) return;
    var targets = links
      .map(function (a) { return document.getElementById(decodeURIComponent(a.getAttribute("href").slice(1))); })
      .filter(Boolean);
    if (!targets.length) return;

    function setActive(id) {
      links.forEach(function (a) {
        var on = a.getAttribute("href") === "#" + id;
        a.classList.toggle("active", on);
        if (on) a.setAttribute("aria-current", "true");
        else a.removeAttribute("aria-current");
      });
    }

    if (!("IntersectionObserver" in window)) return;
    var visible = {};
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { visible[e.target.id] = e.isIntersecting ? e.intersectionRatio : 0; });
      var best = null, bestV = 0;
      targets.forEach(function (t) {
        var v = visible[t.id] || 0;
        if (v > bestV) { bestV = v; best = t.id; }
      });
      if (best) setActive(best);
    }, { rootMargin: "-72px 0px -55% 0px", threshold: [0, 0.25, 0.6, 1] });
    targets.forEach(function (t) { io.observe(t); });
  }

  /* ---------- 滚动浮现 ---------- */
  function initReveal() {
    var els = Array.prototype.slice.call(document.querySelectorAll(".reveal"));
    if (!els.length) return;
    if (reduceMotion || !("IntersectionObserver" in window)) {
      els.forEach(function (el) { el.classList.add("in"); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
      });
    }, { rootMargin: "0px 0px 12% 0px", threshold: 0.05 });
    els.forEach(function (el) { io.observe(el); });
    // 兜底：2.8 秒后仍未进入视口的元素直接显示（防止整页截图/异常环境下空白）
    setTimeout(function () {
      els.forEach(function (el) { el.classList.add("in"); });
    }, 2800);
  }

  /* ---------- 术语弹出卡 ---------- */
  var pop = null, popOwner = null;

  function closePop() {
    if (pop) { pop.remove(); pop = null; }
    if (popOwner) { popOwner.removeAttribute("aria-describedby"); popOwner = null; }
  }

  function showPop(el) {
    closePop();
    var def = el.getAttribute("data-def");
    if (!def) return;
    pop = document.createElement("div");
    pop.className = "gl-pop";
    pop.setAttribute("role", "tooltip");
    pop.id = "gl-pop-" + Date.now();
    var term = document.createElement("b");
    term.textContent = el.getAttribute("data-term") || el.textContent;
    pop.appendChild(term);
    var py = el.getAttribute("data-py");
    if (py) {
      var pyEl = document.createElement("span");
      pyEl.className = "py";
      pyEl.textContent = py;
      pop.appendChild(pyEl);
    }
    var body = document.createElement("div");
    body.textContent = def;
    pop.appendChild(body);
    document.body.appendChild(pop);

    var r = el.getBoundingClientRect();
    var pw = pop.offsetWidth, ph = pop.offsetHeight;
    var left = r.left + window.scrollX;
    var maxLeft = window.scrollX + document.documentElement.clientWidth - pw - 10;
    if (left > maxLeft) left = maxLeft;
    if (left < window.scrollX + 8) left = window.scrollX + 8;
    var top = r.bottom + window.scrollY + 8;
    if (r.bottom + ph + 16 > window.innerHeight) {
      top = r.top + window.scrollY - ph - 8;
      pop.classList.add("below");
    }
    pop.style.left = left + "px";
    pop.style.top = top + "px";
    popOwner = el;
    el.setAttribute("aria-describedby", pop.id);
  }

  function initGlossary() {
    var terms = document.querySelectorAll(".gl");
    Array.prototype.forEach.call(terms, function (el) {
      if (!el.getAttribute("data-def")) return;
      el.setAttribute("tabindex", "0");
      el.setAttribute("role", "button");
      var label = el.getAttribute("data-term") || el.textContent;
      el.setAttribute("aria-label", label + "：术语释义，按回车查看");
      el.addEventListener("mouseenter", function () { showPop(el); });
      el.addEventListener("mouseleave", closePop);
      el.addEventListener("focus", function () { showPop(el); });
      el.addEventListener("blur", closePop);
      el.addEventListener("click", function (e) { e.preventDefault(); showPop(el); });
      el.addEventListener("keydown", function (e) {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); showPop(el); }
        if (e.key === "Escape") closePop();
      });
    });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") closePop(); });
    window.addEventListener("scroll", function () { if (pop) closePop(); }, { passive: true });
    window.addEventListener("resize", function () { if (pop) closePop(); });
  }

  /* ---------- 返回顶部 ---------- */
  function initTop() {
    var btn = document.querySelector(".to-top");
    if (!btn) return;
    var onScroll = function () {
      btn.classList.toggle("show", window.scrollY > 640);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    btn.addEventListener("click", function () {
      window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
    });
  }

  /* ---------- 移动端目录：<details> 自动开合 ---------- */
  function initTocMobile() {
    var d = document.querySelector(".toc details");
    if (!d) return;
    var mq = window.matchMedia("(max-width: 960px)");
    function sync() { d.open = !mq.matches; }
    if (mq.addEventListener) mq.addEventListener("change", sync);
    sync();
  }

  /* ---------- 通用：chips 筛选（数据属性驱动，供年表/术语表复用） ---------- */
  window.dyChips = function (containerSel, itemSel, attr) {
    var box = document.querySelector(containerSel);
    if (!box) return;
    var chips = box.querySelectorAll(".chip");
    Array.prototype.forEach.call(chips, function (chip) {
      chip.addEventListener("click", function () {
        var val = chip.getAttribute("data-filter");
        var same = chip.getAttribute("aria-pressed") === "true";
        Array.prototype.forEach.call(chips, function (c) { c.setAttribute("aria-pressed", "false"); });
        chip.setAttribute("aria-pressed", same && val !== "all" ? "false" : "true");
        if (same && val !== "all") val = "all";
        var items = document.querySelectorAll(itemSel);
        Array.prototype.forEach.call(items, function (it) {
          var cat = it.getAttribute(attr);
          var show = val === "all" || cat === val || (it.hasAttribute("data-phases") && val !== "all");
          if (val !== "all") {
            show = cat === val;
          }
          it.classList.toggle("hidden", !show);
        });
        var counter = document.querySelector(".tl-count");
        if (counter) {
          var n = document.querySelectorAll(itemSel + ":not(.hidden)").length;
          counter.textContent = "显示 " + n + " 条";
        }
      });
    });
  };

  /* ---------- 启动 ---------- */
  function boot() {
    initNav();
    initToc();
    initReveal();
    initGlossary();
    initTop();
    initTocMobile();
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
