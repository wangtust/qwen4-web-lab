/* 半导体产业史 · 企业档案页：筛选与渲染 */
(function () {
  var state = { region: "all", model: "all", q: "" };
  var gridEl, countEl;

  function modelMatch(c, m) {
    if (m === "all") return true;
    return c.models.some(function (x) { return x.indexOf(m) === 0; });
  }

  function filtered() {
    var q = state.q.trim().toLowerCase();
    return SEMI.companies.filter(function (c) {
      if (state.region !== "all") {
        var r = c.region;
        if (state.region === "欧洲" ? r.indexOf("欧洲") !== 0 : r !== state.region) return false;
      }
      if (!modelMatch(c, state.model)) return false;
      if (q) {
        var hay = (c.cn + " " + c.en + " " + c.tagline + " " + c.story.join(" ") + " " + c.products.join(" ")).toLowerCase();
        if (hay.indexOf(q) === -1) return false;
      }
      return true;
    });
  }

  function cardHTML(c) {
    var tags = c.models.map(function (m) { return '<span class="tag">' + SEMI.esc(m) + "</span>"; }).join("");
    var turns = c.turns.map(function (t) {
      return '<li><span class="ty">' + SEMI.esc(t.y) + "</span><span>" + SEMI.esc(t.t) + "</span></li>";
    }).join("");
    var story = c.story.map(function (p) { return "<p>" + SEMI.esc(p) + "</p>"; }).join("");
    var src = SEMI.srcLinks(c.src);
    return '' +
      '<article class="co-card" id="co-' + c.id + '">' +
        '<div class="co-head"><h3>' + SEMI.esc(c.cn) + '<span class="en">' + SEMI.esc(c.en) + "</span></h3>" +
        '<span class="co-founded">创立 ' + SEMI.esc(c.founded) + "</span></div>" +
        '<p class="co-meta">' + SEMI.esc(c.hq) + " · " + SEMI.esc(c.region) + "</p>" +
        '<div class="co-tags">' + tags + "</div>" +
        '<p class="co-tagline">' + SEMI.esc(c.tagline) + "</p>" +
        '<div class="co-story">' + story + "</div>" +
        '<p class="co-block-t">转折时刻</p><ul class="co-turns">' + turns + "</ul>" +
        '<p class="co-block-t">代表产品 / 业务</p><p class="co-products">' + SEMI.esc(c.products.join("、")) + "</p>" +
        '<p class="co-impact"><b>影响：</b>' + SEMI.esc(c.impact) + "</p>" +
        (src ? '<p class="co-src">来源：' + src + "</p>" : "") +
      "</article>";
  }

  function render() {
    var cs = filtered();
    gridEl.innerHTML = cs.length
      ? cs.map(cardHTML).join("")
      : '<p class="empty-hint">没有符合筛选条件的企业。试试放宽条件或点击「重置」。</p>';
    countEl.textContent = "共 " + SEMI.companies.length + " 家,当前显示 " + cs.length + " 家";
  }

  function chip(label, group, value) {
    return '<button class="fbtn" data-group="' + group + '" data-value="' + value + '" aria-pressed="false">' + label + "</button>";
  }

  function ready(fn) { if (document.readyState !== "loading") fn(); else document.addEventListener("DOMContentLoaded", fn); }
  function boot() {
    gridEl = document.getElementById("co-grid");
    countEl = document.getElementById("co-count");
    if (!gridEl) return;

    var regions = ["all", "美国", "日本", "韩国", "中国大陆", "中国台北", "欧洲"];
    var h = "";
    regions.forEach(function (r) {
      h += chip(r === "all" ? "全部地区" : r, "region", r);
    });
    document.getElementById("f-region").innerHTML = h;

    var models = ["all", "IDM", "Fabless", "Foundry", "设备", "EDA/IP", "IP 授权", "研究机构"];
    h = "";
    models.forEach(function (m) { h += chip(m === "all" ? "全部模式" : m, "model", m); });
    document.getElementById("f-model").innerHTML = h;

    var qBox = document.getElementById("f-q");

    function sync() {
      var btns = document.querySelectorAll(".fbtn");
      for (var i = 0; i < btns.length; i++) {
        var b = btns[i];
        var on = state[b.getAttribute("data-group")] === b.getAttribute("data-value");
        b.setAttribute("aria-pressed", on ? "true" : "false");
      }
    }

    document.querySelector(".filters").addEventListener("click", function (e) {
      var b = e.target.closest(".fbtn");
      if (!b) return;
      state[b.getAttribute("data-group")] = b.getAttribute("data-value");
      sync(); render();
    });
    qBox.addEventListener("input", function () { state.q = qBox.value; render(); });
    document.getElementById("f-reset").addEventListener("click", function () {
      state = { region: "all", model: "all", q: "" };
      qBox.value = "";
      sync(); render();
    });

    sync(); render();

    /* 支持 companies.html#co-xxx 直达 */
    if (location.hash && location.hash.indexOf("#co-") === 0) {
      var el = document.querySelector(location.hash);
      if (el) setTimeout(function () { el.scrollIntoView(); }, 60);
    }
  }
  if (document.getElementById("co-grid")) { boot(); } else { document.addEventListener("DOMContentLoaded", boot); }
})();
