/* 编年页：渲染、类别筛选、搜索、锚点定位 */
(function () {
  "use strict";
  var CATS = {
    war: "战争征伐", politics: "政治制度", econ: "经济漕运",
    culture: "文化科技", foreign: "外交域外"
  };

  function esc(s) {
    return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }

  function render() {
    var box = document.getElementById("tl-root");
    if (!box || !window.DY_EVENTS) return;
    var phases = window.DY_PHASES || [];
    var events = window.DY_EVENTS.slice().sort(function (a, b) { return a.y - b.y; });
    var html = "";
    phases.forEach(function (ph) {
      var evs = events.filter(function (e) { return e.p === ph.id; });
      if (!evs.length) return;
      html += '<div class="tl-phase" data-phase="' + ph.id + '">' +
        '<span class="range">' + esc(ph.range) + '</span>' +
        '<span class="name">' + esc(ph.name) + '</span></div>';
      html += '<p class="phase-note" style="color:var(--ink-3);font-size:14px;margin:2px 0 10px 2px;">' + esc(ph.note) + '</p>';
      html += '<ul class="tl-list">';
      evs.forEach(function (e) {
        html += '<li class="tl-item reveal" id="' + e.id + '" data-cat="' + e.cat + '" data-text="' +
          esc(e.t + " " + e.d + " " + e.y) + '">';
        html += '<div><span class="year">' + e.y + '</span>' +
          '<span class="era-name">' + esc(ph.name) + '</span>' +
          '<h3>' + esc(e.t) + '</h3>' +
          '<span class="cat-tag cat-' + e.cat + '">' + CATS[e.cat] + '</span></div>';
        html += '<p class="detail">' + esc(e.d) + '</p>';
        if (e.b) {
          html += '<div class="note note-debate" style="margin:10px 0 4px;padding:10px 14px;">' +
            '<span class="tag">争议</span><p style="font-size:14px;">' + esc(e.b) + '</p></div>';
        }
        html += '<p class="src">史料：' + esc(e.s) + '</p>';
        html += '</li>';
      });
      html += '</ul>';
    });
    box.innerHTML = html;
    var counter = document.getElementById("tl-count");
    if (counter) counter.textContent = "共 " + events.length + " 件";
    bindFilter();
    bindSearch();
    locateHash();
  }

  var curCat = "all", curQ = "";

  function applyFilter() {
    var items = document.querySelectorAll(".tl-item");
    var n = 0;
    Array.prototype.forEach.call(items, function (it) {
      var okCat = curCat === "all" || it.getAttribute("data-cat") === curCat;
      var okQ = !curQ || it.getAttribute("data-text").indexOf(curQ) !== -1;
      var show = okCat && okQ;
      it.classList.toggle("hidden", !show);
      if (show) n++;
    });
    var counter = document.getElementById("tl-count");
    if (counter) {
      counter.textContent = (curCat === "all" && !curQ)
        ? "共 " + items.length + " 件"
        : "显示 " + n + " / " + items.length + " 件";
    }
    // 空阶段隐藏
    Array.prototype.forEach.call(document.querySelectorAll(".tl-phase"), function (ph) {
      var list = ph.nextElementSibling;
      var note = list && list.classList.contains("phase-note") ? list.nextElementSibling : null;
      var ul = note || (list && list.nextElementSibling);
      var any = ul ? ul.querySelector(".tl-item:not(.hidden)") : null;
      ph.style.display = any ? "" : "none";
      if (note) note.style.display = any ? "" : "none";
      if (ul) ul.style.display = any ? "" : "none";
    });
  }

  function bindFilter() {
    var chips = document.querySelectorAll("#tl-filters .chip");
    Array.prototype.forEach.call(chips, function (chip) {
      chip.addEventListener("click", function () {
        curCat = chip.getAttribute("data-filter");
        Array.prototype.forEach.call(chips, function (c) {
          c.setAttribute("aria-pressed", c === chip ? "true" : "false");
        });
        applyFilter();
      });
    });
  }

  function bindSearch() {
    var input = document.getElementById("tl-search");
    if (!input) return;
    input.addEventListener("input", function () {
      curQ = input.value.trim();
      applyFilter();
    });
  }

  function locateHash() {
    var h = location.hash.replace("#", "");
    if (!h) return;
    var el = document.getElementById(h);
    if (!el) return;
    setTimeout(function () {
      el.scrollIntoView({ block: "center" });
      el.style.background = "linear-gradient(90deg, rgba(223,232,241,.8), transparent)";
      setTimeout(function () { el.style.background = ""; }, 2600);
    }, 60);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", render);
  } else {
    render();
  }
})();
