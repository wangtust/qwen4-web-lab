/* 美国史鉴 · assets/js/main.js — vanilla JS, no dependencies.
   Features: mobile nav, site search overlay (fetches data/search-index.json),
   era/type/keyword filtering for timeline & plaque grids, keyboard access. */
(function () {
  "use strict";

  /* ---------- mobile nav ---------- */
  var navToggle = document.querySelector(".nav-toggle");
  var mainNav = document.getElementById("main-nav");
  if (navToggle && mainNav) {
    navToggle.addEventListener("click", function () {
      var open = mainNav.classList.toggle("open");
      navToggle.setAttribute("aria-expanded", open ? "true" : "false");
      navToggle.setAttribute("aria-label", open ? "关闭导航菜单" : "打开导航菜单");
    });
    mainNav.addEventListener("click", function (e) {
      if (e.target.tagName === "A") {
        mainNav.classList.remove("open");
        navToggle.setAttribute("aria-expanded", "false");
      }
    });
  }

  /* ---------- search overlay ---------- */
  var overlay = document.querySelector(".search-overlay");
  var openBtn = document.querySelector(".search-open");
  var closeBtn = document.querySelector(".search-close");
  var input = document.querySelector(".search-input");
  var resultsEl = document.querySelector(".search-results");
  var index = null;
  var lastFocus = null;

  var TYPE_LABELS = { president: "总统", era: "时期", topic: "专题", event: "事件", person: "人物",
                      document: "史料", case: "判例", term: "术语" };

  function loadIndex() {
    if (index) return Promise.resolve(index);
    return fetch("data/search-index.json")
      .catch(function () { return fetch("../data/search-index.json"); })
      .catch(function () { return fetch("../../data/search-index.json"); })
      .then(function (r) { return r.json(); })
      .then(function (d) { index = d.items || []; return index; })
      .catch(function () { index = []; return index; });
  }

  function openSearch() {
    if (!overlay) return;
    lastFocus = document.activeElement;
    overlay.hidden = false;
    overlay.setAttribute("aria-hidden", "false");
    input.value = "";
    renderResults([]);
    loadIndex().then(function () { input.focus(); });
    document.body.style.overflow = "hidden";
  }

  function closeSearch() {
    if (!overlay) return;
    overlay.hidden = true;
    overlay.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  function renderResults(items) {
    if (!resultsEl) return;
    resultsEl.innerHTML = "";
    if (!items.length) {
      var li = document.createElement("li");
      li.innerHTML = '<span class="sr-sub" style="padding:0.8rem 1.1rem;display:block">无匹配结果——试试人名、年份或事件关键词。</span>';
      resultsEl.appendChild(li);
      return;
    }
    items.slice(0, 30).forEach(function (it) {
      var li = document.createElement("li");
      var a = document.createElement("a");
      a.href = it.url;
      a.innerHTML = '<span class="sr-type">' + (TYPE_LABELS[it.t] || it.t) + "</span>" +
        escapeHtml(it.title) +
        '<span class="sr-sub">' + escapeHtml(it.sub || "") + "</span>";
      a.addEventListener("click", closeSearch);
      li.appendChild(a);
      resultsEl.appendChild(li);
    });
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function doSearch(q) {
    q = (q || "").trim().toLowerCase();
    if (!q || !index) { renderResults([]); return; }
    var scored = [];
    index.forEach(function (it) {
      var hay = (it.title + " " + (it.sub || "") + " " + (it.kws || "")).toLowerCase();
      var pos = hay.indexOf(q);
      if (pos >= 0) scored.push({ it: it, score: (it.title.toLowerCase().indexOf(q) === 0 ? 0 : 1) * 1000 + pos });
    });
    scored.sort(function (a, b) { return a.score - b.score; });
    renderResults(scored.map(function (s) { return s.it; }));
  }

  if (openBtn) openBtn.addEventListener("click", openSearch);
  if (closeBtn) closeBtn.addEventListener("click", closeSearch);
  if (overlay) overlay.addEventListener("click", function (e) { if (e.target === overlay) closeSearch(); });
  if (input) input.addEventListener("input", function () { doSearch(input.value); });
  if (input) input.addEventListener("keydown", function (e) {
    if (e.key === "Enter") {
      var first = resultsEl && resultsEl.querySelector("a");
      if (first) { e.preventDefault(); window.location.href = first.getAttribute("href"); }
    }
  });

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") { closeSearch(); if (mainNav) mainNav.classList.remove("open"); }
    if (e.key === "/" && !e.ctrlKey && !e.metaKey) {
      var tag = (document.activeElement && document.activeElement.tagName) || "";
      if (tag !== "INPUT" && tag !== "TEXTAREA") { e.preventDefault(); openSearch(); }
    }
  });

  /* ---------- filter bars ---------- */
  function setupFilter(bar) {
    var fid = bar.getAttribute("data-filter");
    var list = document.querySelector('[data-filter-for="' + fid + '"]');
    if (!list) return;
    var items = Array.prototype.slice.call(list.children);
    var qInput = bar.querySelector(".filter-q");
    var eraChips = Array.prototype.slice.call(bar.querySelectorAll(".chip[data-era]"));
    var typeChips = Array.prototype.slice.call(bar.querySelectorAll(".chip[data-type]"));
    var countEl = bar.querySelector(".filter-count");
    var emptyEl = list.parentElement ? list.parentElement.querySelector(".timeline-empty") : null;
    var state = { era: "all", type: "all", q: "" };

    // hide type chips when container has no typed items (e.g., plaques)
    var anyType = items.some(function (it) { return it.hasAttribute("data-type"); });
    if (!anyType && typeChips.length) {
      typeChips.forEach(function (c) { c.parentElement.style.display = "none"; });
    }

    function apply() {
      var shown = 0;
      items.forEach(function (it) {
        var okEra = state.era === "all" ||
          (it.getAttribute("data-era") || "").split(/\s+/).indexOf(state.era) >= 0;
        var okType = state.type === "all" || !it.hasAttribute("data-type")
          ? (state.type === "all" || it.getAttribute("data-type") === state.type)
          : it.getAttribute("data-type") === state.type;
        if (!it.hasAttribute("data-type")) okType = state.type === "all";
        var okQ = !state.q || (it.getAttribute("data-search") || "").indexOf(state.q) >= 0 ||
          (it.getAttribute("data-year") || "") === state.q;
        var show = okEra && okType && okQ;
        it.style.display = show ? "" : "none";
        if (show) shown++;
      });
      if (countEl) countEl.textContent = "显示 " + shown + " / " + items.length + " 条";
      if (emptyEl) emptyEl.hidden = shown !== 0;
    }

    function bindChips(chips, key) {
      chips.forEach(function (c) {
        c.addEventListener("click", function () {
          chips.forEach(function (x) { x.classList.remove("active"); x.setAttribute("aria-pressed", "false"); });
          c.classList.add("active");
          c.setAttribute("aria-pressed", "true");
          state[key] = c.getAttribute(key === "era" ? "data-era" : "data-type");
          apply();
        });
        c.setAttribute("aria-pressed", c.classList.contains("active") ? "true" : "false");
      });
    }
    bindChips(eraChips, "era");
    bindChips(typeChips, "type");
    if (qInput) qInput.addEventListener("input", function () {
      state.q = qInput.value.trim().toLowerCase();
      apply();
    });
    apply();
  }

  Array.prototype.forEach.call(document.querySelectorAll(".filter-bar"), setupFilter);

  /* ---------- deep-link highlight ---------- */
  if (location.hash) {
    var target = document.getElementById(location.hash.slice(1));
    if (target) {
      target.style.transition = "background 0.4s";
      setTimeout(function () { target.style.background = "rgba(176,141,71,0.18)"; }, 60);
      setTimeout(function () { target.style.background = ""; }, 2600);
    }
  }
})();
