/* site.js — 全局：站内搜索、TOC 滚动高亮、术语 popover */
(function () {
  "use strict";

  /* ---------- 站内搜索 ---------- */
  var input = document.getElementById("global-search");
  var box = document.getElementById("search-results");
  var items = null;

  function loadIndex(cb) {
    if (items) return cb(items);
    var rel = input ? (input.getAttribute("data-rel") || "") : "";
    fetch(rel + "data/search.json")
      .then(function (r) { return r.json(); })
      .then(function (d) { items = d; cb(d); })
      .catch(function () { cb([]); });
  }

  function renderResults(q) {
    if (!box) return;
    q = q.trim().toLowerCase();
    if (q.length < 1) { box.classList.remove("open"); box.innerHTML = ""; return; }
    loadIndex(function (list) {
      var hits = list.filter(function (it) {
        return it.text.indexOf(q) !== -1 || it.title.toLowerCase().indexOf(q) !== -1;
      }).slice(0, 12);
      if (!hits.length) {
        box.innerHTML = '<div class="sr-none">没有匹配的条目。试试「模加」「进度度量」「区域迁移」或作者名。</div>';
        box.classList.add("open");
        return;
      }
      box.innerHTML = hits.map(function (it) {
        var url = (input.getAttribute("data-rel") || "") + it.url;
        return '<a role="option" href="' + url + '">' +
          '<span class="sr-kind">' + it.kind + "</span> · " +
          "<strong>" + it.title + "</strong><br>" +
          '<span style="color:var(--ink-soft)">' + (it.subtitle || "").slice(0, 90) + "</span></a>";
      }).join("");
      box.classList.add("open");
    });
  }

  if (input && box) {
    input.addEventListener("input", function () { renderResults(input.value); });
    input.addEventListener("focus", function () { if (input.value) renderResults(input.value); });
    document.addEventListener("click", function (e) {
      if (!box.contains(e.target) && e.target !== input) box.classList.remove("open");
    });
    input.addEventListener("keydown", function (e) {
      if (e.key === "Escape") { box.classList.remove("open"); }
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        var links = box.querySelectorAll("a");
        if (!links.length) return;
        e.preventDefault();
        var cur = box.querySelector("a.active");
        var i = cur ? Array.prototype.indexOf.call(links, cur) : -1;
        i = e.key === "ArrowDown" ? Math.min(i + 1, links.length - 1) : Math.max(i - 1, 0);
        links.forEach(function (l) { l.classList.remove("active"); });
        links[i].classList.add("active");
        links[i].scrollIntoView({ block: "nearest" });
      }
      if (e.key === "Enter") {
        var a = box.querySelector("a.active") || box.querySelector("a");
        if (a) { window.location.href = a.href; }
      }
    });
  }

  /* ---------- TOC 滚动高亮 ---------- */
  var toc = document.querySelector("aside.toc");
  if (toc) {
    var links = Array.prototype.slice.call(toc.querySelectorAll("a[href^='#']"));
    var targets = links.map(function (a) {
      return document.getElementById(a.getAttribute("href").slice(1));
    }).filter(Boolean);
    if (targets.length && "IntersectionObserver" in window) {
      var current = null;
      var obs = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) {
            var id = en.target.id;
            links.forEach(function (a) {
              a.classList.toggle("active", a.getAttribute("href") === "#" + id);
            });
            current = id;
          }
        });
      }, { rootMargin: "-10% 0px -70% 0px" });
      targets.forEach(function (t) { obs.observe(t); });
    }
  }

  /* ---------- 全量索引页筛选（papers.html / timeline.html） ---------- */
  function wireFilters(tableId, chipGroup, selects, countOut) {
    var table = document.getElementById(tableId);
    if (!table) return;
    var rows = Array.prototype.slice.call(table.querySelectorAll("tbody tr"));
    var state = { topic: "", task: "", model: "", year: "", diff: "", status: "", q: "" };

    function apply() {
      var n = 0;
      rows.forEach(function (tr) {
        var ok = true;
        for (var k in state) {
          if (!state[k]) continue;
          if (k === "topic") ok = ok && (tr.dataset.topics || "").split(",").indexOf(state[k]) !== -1;
          else if (k === "q") ok = ok && (tr.dataset.q || "").indexOf(state[k]) !== -1;
          else ok = ok && (tr.dataset[k] || "") === state[k];
        }
        tr.style.display = ok ? "" : "none";
        if (ok) n++;
      });
      if (countOut) countOut.textContent = n + " / " + rows.length + " 篇";
      // URL 同步
      try {
        var p = new URLSearchParams();
        for (var k2 in state) if (state[k2]) p.set(k2, state[k2]);
        history.replaceState(null, "", p.toString() ? "?" + p : location.pathname);
      } catch (e) { /* file:// 下忽略 */ }
    }

    if (chipGroup) {
      chipGroup.addEventListener("click", function (e) {
        var b = e.target.closest("[data-f]");
        if (!b) return;
        chipGroup.querySelectorAll("[data-f]").forEach(function (x) {
          x.setAttribute("aria-pressed", String(x === b));
        });
        state[b.dataset.f] = b.dataset.v;
        apply();
      });
    }
    (selects || []).forEach(function (s) {
      if (!s) return;
      s.addEventListener("change", function () {
        state[s.id.replace(/^(ix|tl)-/, "")] = s.value;
        apply();
      });
    });
    var q = document.getElementById("ix-q");
    if (q) q.addEventListener("input", function () { state.q = q.value.trim().toLowerCase(); apply(); });

    // 从 URL 恢复
    try {
      var params = new URLSearchParams(location.search);
      ["topic", "task", "model", "year", "diff", "status", "q"].forEach(function (k) {
        if (params.get(k)) state[k] = params.get(k);
      });
      if (chipGroup && state.topic) {
        chipGroup.querySelectorAll("[data-f]").forEach(function (x) {
          x.setAttribute("aria-pressed", String(x.dataset.v === state.topic));
        });
      }
      (selects || []).forEach(function (s) {
        if (s && state[s.id.replace(/^(ix|tl)-/, "")]) s.value = state[s.id.replace(/^(ix|tl)-/, "")];
      });
      if (q && state.q) q.value = state.q;
    } catch (e) { /* ignore */ }
    apply();
  }

  wireFilters("paper-index",
    document.getElementById("filter-chips"),
    [document.getElementById("ix-task"), document.getElementById("ix-model"),
     document.getElementById("ix-year"), document.getElementById("ix-diff"),
     document.getElementById("ix-status")],
    document.getElementById("ix-count"));

  /* timeline 筛选 */
  var tl = document.getElementById("timeline");
  if (tl) {
    var tlItems = Array.prototype.slice.call(tl.querySelectorAll("li"));
    var tlState = { topic: "", task: "", year: "" };
    var tlChips = document.querySelectorAll("[data-tf]");
    var tlApply = function () {
      var n = 0;
      tlItems.forEach(function (li) {
        var ok = (!tlState.topic || (li.dataset.topics || "").split(",").indexOf(tlState.topic) !== -1) &&
                 (!tlState.task || li.dataset.task === tlState.task) &&
                 (!tlState.year || li.dataset.year === tlState.year);
        li.style.display = ok ? "" : "none";
        if (ok) n++;
      });
    };
    tlChips.forEach(function (c) {
      c.addEventListener("click", function () {
        tlChips.forEach(function (x) { x.setAttribute("aria-pressed", String(x === c)); });
        tlState.topic = c.dataset.tf;
        tlApply();
      });
    });
    var t1 = document.getElementById("tl-task"), t2 = document.getElementById("tl-year");
    if (t1) t1.addEventListener("change", function () { tlState.task = t1.value; tlApply(); });
    if (t2) t2.addEventListener("change", function () { tlState.year = t2.value; tlApply(); });
    tlApply();
  }

  /* glossary 过滤 */
  var glq = document.getElementById("gl-q");
  if (glq) {
    glq.addEventListener("input", function () {
      var q = glq.value.trim().toLowerCase();
      document.querySelectorAll("#glossary dt").forEach(function (dt) {
        var dd = dt.nextElementSibling;
        var hit = !q || (dt.textContent + " " + (dd ? dd.textContent : "")).toLowerCase().indexOf(q) !== -1;
        dt.style.display = hit ? "" : "none";
        if (dd) dd.style.display = hit ? "" : "none";
      });
    });
  }

  /* figures 页数据表折叠 */
  document.addEventListener("click", function (e) {
    var b = e.target.closest("#c1-table-toggle");
    if (b) {
      var w = document.getElementById("c1-table-wrap");
      var open = w.hasAttribute("hidden");
      if (open) w.removeAttribute("hidden"); else w.setAttribute("hidden", "");
      b.setAttribute("aria-expanded", String(open));
      b.textContent = open ? "收起数据表 ▴" : "显示数据表 ▾";
    }
  });
})();
