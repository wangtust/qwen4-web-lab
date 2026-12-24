/* 舆图渲染：州界平滑多边形、水系、时代切换 */
(function () {
  "use strict";
  var SVGNS = "http://www.w3.org/2000/svg";
  function svgEl(tag, attrs) {
    var n = document.createElementNS(SVGNS, tag);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    return n;
  }
  /* 圆滑闭合多边形 */
  function smoothPath(pts) {
    var n = pts.length, d = "";
    function mid(a, b) { return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; }
    var m0 = mid(pts[n - 1], pts[0]);
    d = "M" + m0[0].toFixed(1) + " " + m0[1].toFixed(1);
    for (var i = 0; i < n; i++) {
      var p = pts[i], m = mid(p, pts[(i + 1) % n]);
      d += "Q" + p[0] + " " + p[1] + " " + m[0].toFixed(1) + " " + m[1].toFixed(1);
    }
    return d + "Z";
  }
  function smoothLine(pts) {
    var d = "M" + pts[0][0] + " " + pts[0][1];
    for (var i = 1; i < pts.length - 1; i++) {
      var m = [(pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2];
      d += "Q" + pts[i][0] + " " + pts[i][1] + " " + m[0].toFixed(1) + " " + m[1].toFixed(1);
    }
    var last = pts[pts.length - 1];
    return d + "L" + last[0] + " " + last[1];
  }

  var W = window.MAP_PROVINCES, COAST = window.MAP_COAST,
      RIVERS = window.MAP_RIVERS, ERAS = window.MAP_ERAS,
      FILL = window.MAP_FILL, FNAME = window.MAP_FNAME;

  function buildMap() {
    var svg = svgEl("svg", { viewBox: "0 0 1000 810", role: "img",
      "aria-label": "三国时期势力分布示意图（依时代切换着色）" });
    /* 海 */
    var sea = "M760 0L1000 0L1000 810L470 810" +
      COAST.slice().reverse().map(function (p) { return "L" + p[0] + " " + p[1]; }).join("") + "Z";
    svg.appendChild(svgEl("path", { d: sea, fill: "#cdd8d2", stroke: "none" }));
    /* 陆地底（填补州块间缝） */
    var land = "M40 40L760 40" + smoothLine(COAST).replace(/^M[^Q]*/, "") + "L40 796Z";
    svg.appendChild(svgEl("path", { d: land, fill: "#e8dcbd", stroke: "none" }));
    /* 海岸描边 */
    svg.appendChild(svgEl("path", { d: smoothLine(COAST), fill: "none", stroke: "#93a89c", "stroke-width": 2 }));
    /* 海南岛 */
    svg.appendChild(svgEl("path", { d: smoothPath(window.MAP_HAINAN), fill: "#e9dcbb", stroke: "#93a89c", "stroke-width": 1.5 }));
    svg.appendChild(svgEl("text", { x: 598, y: 774, "font-size": 11, fill: "#5c6b60", "text-anchor": "middle" })).textContent = "海南";
    /* 州 */
    var gProv = svgEl("g", {});
    W.forEach(function (p) {
      var cx = 0, cy = 0;
      p.pts.forEach(function (q) { cx += q[0]; cy += q[1]; });
      cx /= p.pts.length; cy /= p.pts.length;
      var big = p.pts.map(function (q) {
        return [Math.round(cx + (q[0] - cx) * 1.1), Math.round(cy + (q[1] - cy) * 1.1)];
      });
      var path = svgEl("path", { id: "pv-" + p.id, d: smoothPath(big), fill: "#b9ab88",
        stroke: "#7d6a45", "stroke-width": 1.2, class: "zhou" });
      var tt = svgEl("title", {}); path.appendChild(tt);
      gProv.appendChild(path);
      var t = svgEl("text", { x: p.lx, y: p.ly, "font-size": 17, "font-weight": 700,
        fill: "#33291a", "text-anchor": "middle", "pointer-events": "none",
        style: "paint-order:stroke;stroke:rgba(247,239,219,.75);stroke-width:3px" });
      t.textContent = p.name;
      gProv.appendChild(t);
      p._t = tt; p._path = path;
    });
    svg.appendChild(gProv);
    /* 河 */
    RIVERS.forEach(function (r) {
      svg.appendChild(svgEl("path", { d: smoothLine(r.d), fill: "none", stroke: "#6f93a8",
        "stroke-width": 3.4, "stroke-linecap": "round", opacity: .8 }));
      var t = svgEl("text", { x: r.lx, y: r.ly, "font-size": 13, fill: "#4a6a7d",
        "text-anchor": "middle", style: "paint-order:stroke;stroke:rgba(247,239,219,.8);stroke-width:3px" });
      t.textContent = r.name;
      svg.appendChild(t);
    });
    /* 标注层 */
    window._mkLayer = svgEl("g", {});
    svg.appendChild(window._mkLayer);
    /* 图廓题字 */
    var cap = svgEl("text", { x: 905, y: 795, "font-size": 12, fill: "#5c6b60", "text-anchor": "end" });
    cap.textContent = "示意舆图 · 非精确边界";
    svg.appendChild(cap);
    return svg;
  }

  var cur = -1, playing = false, timer = null;
  function renderEra(i) {
    if (i === cur || !ERAS[i]) return;
    cur = i;
    var era = ERAS[i];
    window.MAP_PROVINCES.forEach(function (p) {
      var f = era.own[p.id] || "qun";
      p._path.setAttribute("fill", FILL[f] || "#b9ab88");
      p._path.setAttribute("fill-opacity", "0.88");
      p._t.textContent = p.name + " · " + (FNAME[f] || "");
    });
    /* 标注 */
    var layer = window._mkLayer;
    while (layer.firstChild) layer.removeChild(layer.firstChild);
    era.mk.forEach(function (m) {
      var g = svgEl("g", { class: "map-marker" });
      g.appendChild(svgEl("circle", { cx: m.x, cy: m.y, r: m.t === "都" || m.t === "降" ? 7 : 5,
        class: "mpt", fill: m.t === "都" ? "#8f6f1c" : m.t === "战" ? "#a63b2a" : m.t === "变" ? "#7c2a1d" : "#2b2118" }));
      var t = svgEl("text", { x: m.x, y: m.y - 11, "text-anchor": "middle", "font-size": 14 });
      t.textContent = m.n;
      g.appendChild(t);
      layer.appendChild(g);
    });
    /* 信息面板 */
    document.getElementById("era-chips").querySelectorAll(".era-chip").forEach(function (c, k) {
      c.classList.toggle("on", k === i);
    });
    document.getElementById("era-info").innerHTML =
      "<h3>" + esc(era.t) + "</h3><div class='nianhao'>" + era.y + " 年 · " + esc(era.ny) + "</div>" +
      "<p class='desc'>" + esc(era.desc) + "</p>" + forcesLine(era) ;
  }
  function forcesLine(era) {
    var seen = {};
    var order = ["shu", "wei", "wu", "jin", "han", "yao", "qun"];
    order.forEach(function (f) {
      Object.keys(era.own).forEach(function (pid) { if (era.own[pid] === f) seen[f] = true; });
    });
    var h = "<div class='forces'>";
    order.forEach(function (f) {
      if (seen[f]) h += "<span class='f-tag f-" + f + "'>" + FNAME[f] + "</span>";
    });
    return h + "</div><p class='map-hint'>悬停州域可见归属。点击年号切换时代。</p>";
  }

  function init() {
    var host = document.getElementById("map-svg-host");
    if (!host) return;
    host.appendChild(buildMap());
    var chips = document.getElementById("era-chips");
    ERAS.forEach(function (e, i) {
      var b = document.createElement("button");
      b.className = "era-chip";
      b.innerHTML = "<b>" + e.y + "</b>" + esc(e.t);
      b.addEventListener("click", function () { stopPlay(); renderEra(i); });
      chips.appendChild(b);
    });
    var btn = document.getElementById("era-play");
    btn.addEventListener("click", function () { playing ? stopPlay() : startPlay(); });
    function startPlay() {
      playing = true; btn.textContent = "■ 停止推演";
      if (cur >= ERAS.length - 1) renderEra(-1), cur = -1;
      timer = setInterval(function () {
        var n = cur + 1;
        if (n >= ERAS.length) { stopPlay(); return; }
        renderEra(n);
      }, 2600);
    }
    function stopPlay() {
      playing = false; btn.textContent = "▶ 自动推演";
      if (timer) clearInterval(timer); timer = null;
    }
    renderEra(0);
  }
  if (document.readyState !== "loading") init();
  else document.addEventListener("DOMContentLoaded", init);
})();
