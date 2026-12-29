/* 页面过滤逻辑：对比表行组过滤 / 术语表搜索 / 选型页负载切换 / 时间线厂商过滤 */
(function () {
  "use strict";

  /* ---------- 对比页：维度行组过滤 ---------- */
  (function initCompare() {
    var bar = document.querySelector(".cmp-filters");
    var table = document.querySelector(".cmp-table");
    if (!bar || !table) return;
    var rows = Array.prototype.slice.call(table.querySelectorAll("tbody tr[data-group]"));
    bar.addEventListener("click", function (e) {
      var btn = e.target.closest(".cmp-filter");
      if (!btn) return;
      bar.querySelectorAll(".cmp-filter").forEach(function (b) { b.classList.remove("on"); });
      btn.classList.add("on");
      var g = btn.dataset.group;
      rows.forEach(function (r) {
        r.style.display = (g === "all" || r.dataset.group === g) ? "" : "none";
      });
    });
  })();

  /* ---------- 术语表：搜索 + 分类过滤 ---------- */
  (function initGlossary() {
    var search = document.getElementById("gloss-search");
    var catBar = document.querySelector(".gloss-cats");
    var groups = Array.prototype.slice.call(document.querySelectorAll(".gloss-group"));
    var emptyEl = document.getElementById("gloss-empty");
    if (!groups.length) return;

    var state = { q: "", cat: "all" };

    function apply() {
      var q = state.q.trim().toLowerCase();
      var totalVisible = 0;
      groups.forEach(function (grp) {
        var cat = grp.dataset.cat;
        var terms = Array.prototype.slice.call(grp.querySelectorAll(".term"));
        var visibleInGroup = 0;
        terms.forEach(function (t) {
          var okCat = state.cat === "all" || cat === state.cat;
          var okQ = !q || t.textContent.toLowerCase().indexOf(q) !== -1;
          var show = okCat && okQ;
          t.classList.toggle("hidden", !show);
          if (show) visibleInGroup++;
        });
        grp.style.display = visibleInGroup ? "" : "none";
        totalVisible += visibleInGroup;
      });
      if (emptyEl) emptyEl.style.display = totalVisible ? "none" : "block";
    }

    if (search) {
      search.addEventListener("input", function () {
        state.q = search.value;
        apply();
      });
    }
    if (catBar) {
      catBar.addEventListener("click", function (e) {
        var btn = e.target.closest(".gloss-cat");
        if (!btn) return;
        catBar.querySelectorAll(".gloss-cat").forEach(function (b) { b.classList.remove("on"); });
        btn.classList.add("on");
        state.cat = btn.dataset.cat;
        apply();
      });
    }
    apply();
  })();

  /* ---------- 选型页：负载切换 ---------- */
  (function initWorkloads() {
    var bar = document.querySelector(".wl-chips");
    var panels = Array.prototype.slice.call(document.querySelectorAll(".wl-panel > .wl-card"));
    if (!bar || !panels.length) return;

    function show(target) {
      panels.forEach(function (p) {
        p.style.display = (target === "all" || p.dataset.wl === target) ? "" : "none";
      });
    }

    bar.addEventListener("click", function (e) {
      var btn = e.target.closest(".wl-chip");
      if (!btn) return;
      bar.querySelectorAll(".wl-chip").forEach(function (b) { b.classList.remove("on"); });
      btn.classList.add("on");
      show(btn.dataset.wl);
    });

    /* 默认选中第一个 chip（若存在 on 态则遵循之） */
    var initial = bar.querySelector(".wl-chip.on");
    show(initial ? initial.dataset.wl : panels[0].dataset.wl);
  })();

  /* ---------- 时间线页：厂商过滤 ---------- */
  (function initTimeline() {
    var bar = document.querySelector(".tl-filters");
    var items = Array.prototype.slice.call(document.querySelectorAll(".tl-item"));
    if (!bar || !items.length) return;
    bar.addEventListener("click", function (e) {
      var btn = e.target.closest(".cmp-filter");
      if (!btn) return;
      bar.querySelectorAll(".cmp-filter").forEach(function (b) { b.classList.remove("on"); });
      btn.classList.add("on");
      var g = btn.dataset.group;
      items.forEach(function (it) {
        it.style.display = (g === "all" || it.dataset.cat === g) ? "" : "none";
      });
    });
  })();
})();
