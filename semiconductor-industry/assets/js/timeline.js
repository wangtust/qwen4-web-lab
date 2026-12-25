/* 半导体产业史 · 时间轴页：筛选与渲染 */
(function () {
  var state = { era: "all", track: "all", ty: "all", q: "" };
  var listEl, countEl;

  function eraOf(y) {
    for (var i = 0; i < SEMI.eras.length; i++) {
      if (y >= SEMI.eras[i].from && y <= SEMI.eras[i].to) return i;
    }
    return -1;
  }

  function filtered() {
    var q = state.q.trim().toLowerCase();
    return SEMI.events.filter(function (e) {
      if (state.era !== "all" && eraOf(e.y) !== Number(state.era)) return false;
      if (state.track !== "all" && e.tr !== state.track) return false;
      if (state.ty !== "all" && e.ty !== state.ty) return false;
      if (q) {
        var hay = (e.t + " " + (e.org || "") + " " + (e.d || "") + " " + (e.ylab || e.y)).toLowerCase();
        if (hay.indexOf(q) === -1) return false;
      }
      return true;
    });
  }

  function eventHTML(e) {
    var src = SEMI.srcLinks(e.src);
    return '' +
      '<article class="tl-event" id="ev-' + e.y + '-' + SEMI.esc(e.tr) + '">' +
        '<span class="node ' + e.ty + '" aria-hidden="true"></span>' +
        '<div class="tl-head">' +
          '<span class="tl-year">' + SEMI.esc(e.ylab || String(e.y)) + "</span>" +
          '<span class="tl-title">' + SEMI.esc(e.t) + "</span>" +
          (e.org ? '<span class="tl-org">' + SEMI.esc(e.org) + "</span>" : "") +
        "</div>" +
        '<div class="tl-meta">' + SEMI.trackTag(e.tr) + SEMI.badge(e.ty) + "</div>" +
        '<p class="tl-body">' + SEMI.esc(e.d) + "</p>" +
        (e.note ? '<p class="tl-note">口径备注：' + SEMI.esc(e.note) + "</p>" : "") +
        (src ? '<p class="tl-src">来源：' + src + "</p>" : "") +
      "</article>";
  }

  function render() {
    var evs = filtered();
    var html = "";
    var shown = 0;
    SEMI.eras.forEach(function (era, i) {
      var inEra = evs.filter(function (e) { return eraOf(e.y) === i; });
      if (!inEra.length) return;
      shown += inEra.length;
      html += '<div class="era-band"><span class="era-name">' + SEMI.esc(era.name) + '</span><span class="era-rule"></span><span class="era-note">' + SEMI.esc(era.note) + " · " + inEra.length + " 条</span></div>";
      html += '<div class="timeline">';
      inEra.forEach(function (e) { html += eventHTML(e); });
      html += "</div>";
    });
    if (!shown) html = '<p class="empty-hint">没有符合筛选条件的事件。试试放宽条件或点击「重置」。</p>';
    listEl.innerHTML = html;
    countEl.textContent = "共 " + SEMI.events.length + " 条,当前显示 " + shown + " 条";
  }

  function chip(label, group, value, extra) {
    return '<button class="fbtn" data-group="' + group + '" data-value="' + value + '" aria-pressed="false">' + (extra || "") + label + "</button>";
  }

  function ready(fn) { if (document.readyState !== "loading") fn(); else document.addEventListener("DOMContentLoaded", fn); }
  function boot() {
    listEl = document.getElementById("tl-list");
    countEl = document.getElementById("tl-count");
    if (!listEl) return;

    var eraBox = document.getElementById("f-era");
    var trackBox = document.getElementById("f-track");
    var tyBox = document.getElementById("f-ty");
    var qBox = document.getElementById("f-q");

    var h = chip("全部时代", "era", "all");
    SEMI.eras.forEach(function (era, i) {
      h += chip(era.name.split(" · ")[0], "era", String(i));
    });
    eraBox.innerHTML = h;

    h = chip("全部轨道", "track", "all");
    Object.keys(SEMI.tracks).forEach(function (k) {
      var t = SEMI.tracks[k];
      h += chip(t.name, "track", k, '<span class="dot" style="background:' + t.color + '"></span>');
    });
    trackBox.innerHTML = h;

    h = chip("全部", "ty", "all");
    Object.keys(SEMI.types).forEach(function (k) { h += chip(SEMI.types[k].name, "ty", k); });
    tyBox.innerHTML = h;

    function sync() {
      var btns = document.querySelectorAll(".fbtn");
      for (var i = 0; i < btns.length; i++) {
        var b = btns[i];
        var g = b.getAttribute("data-group"), v = b.getAttribute("data-value");
        var on = state[g] === v;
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
      state = { era: "all", track: "all", ty: "all", q: "" };
      qBox.value = "";
      sync(); render();
    });

    /* 默认选中「全部」 */
    sync();
    render();
  }
  if (document.getElementById("tl-list")) { boot(); } else { document.addEventListener("DOMContentLoaded", boot); }
})();
