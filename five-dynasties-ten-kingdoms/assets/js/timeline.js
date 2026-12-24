/* 时间轴页交互：年代疆域图、多轨时间轴、政权继承图、大事编年 */
(function () {
  "use strict";
  var D = window.DATA;
  if (!D) return;
  var SVGNS = "http://www.w3.org/2000/svg";

  /* ============ 1. 年代疆域图 ============ */
  var stage = document.getElementById("mapStage");
  var tip = document.getElementById("mapTip");
  var capEl = document.getElementById("mapCaption");
  var btnWrap = document.getElementById("mapEraBtns");
  var currentEra = 0;

  var CITIES = [
    { n: "长安", x: 452, y: 318 }, { n: "洛阳", x: 520, y: 322 }, { n: "汴州·开封", x: 588, y: 332 },
    { n: "太原", x: 478, y: 252 }, { n: "幽州", x: 652, y: 205 }, { n: "成都", x: 330, y: 470 },
    { n: "江陵", x: 505, y: 438 }, { n: "长沙", x: 545, y: 505 }, { n: "金陵", x: 640, y: 368 },
    { n: "扬州", x: 678, y: 352 }, { n: "杭州", x: 712, y: 452 }, { n: "福州", x: 702, y: 522 },
    { n: "广州", x: 580, y: 628 }, { n: "敦煌", x: 150, y: 252 }, { n: "上京", x: 762, y: 108 }
  ];

  function el(tag, attrs, parent) {
    var e = document.createElementNS(SVGNS, tag);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }
  function polyPoints(pts) { return pts.map(function (p) { return p.join(","); }).join(" "); }
  function centroid(pts) {
    var x = 0, y = 0;
    pts.forEach(function (p) { x += p[0]; y += p[1]; });
    return [x / pts.length, y / pts.length];
  }

  function buildMapSkeleton(svg) {
    // 海岸（示意）
    el("path", { d: "M 792 70 C 812 170 780 260 796 340 C 810 420 768 502 706 562 C 664 602 622 642 560 670",
      fill: "none", stroke: "#b9c4bd", "stroke-width": 2, "stroke-dasharray": "1 5", "stroke-linecap": "round" }, svg);
    // 黄河（示意）
    el("path", { d: "M 118 302 C 220 262 296 214 338 192 C 378 172 430 176 452 210 C 470 240 470 282 500 300 C 540 322 600 306 650 296 C 700 288 730 306 750 322",
      fill: "none", stroke: "#a8b6a0", "stroke-width": 3, "stroke-linecap": "round", opacity: .8 }, svg);
    // 长江（示意）
    el("path", { d: "M 238 472 C 300 440 340 472 400 452 C 460 434 500 430 540 436 C 590 444 620 420 660 400 C 690 386 712 380 738 376",
      fill: "none", stroke: "#93b3ac", "stroke-width": 3.4, "stroke-linecap": "round", opacity: .85 }, svg);
    el("text", { x: 300, y: 268, class: "map-river", fill: "#7d8a76", "font-size": 13 }, svg).textContent = "黄河";
    el("text", { x: 470, y: 452, class: "map-river", fill: "#6f938c", "font-size": 13 }, svg).textContent = "长江";
    // 城市
    CITIES.forEach(function (c) {
      el("circle", { cx: c.x, cy: c.y, r: 3.4, fill: "#26292c", opacity: .75 }, svg);
      var t = el("text", { x: c.x + 7, y: c.y + 4, fill: "#4b5157", "font-size": 12.5 }, svg);
      t.textContent = c.n;
    });
    el("g", { id: "regionLayer" }, svg);
  }

  function renderEra(idx) {
    currentEra = idx;
    var era = D.ERAS[idx];
    var layer = stage.querySelector("#regionLayer");
    while (layer.firstChild) layer.removeChild(layer.firstChild);
    era.regions.forEach(function (r) {
      var meta = D.REGIMES[r.id] || {};
      var pts = D.SHAPES[r.shape] || D.SHAPES[r.id];
      if (!pts) return;
      var g = el("g", { class: "region", tabindex: "0", role: "img",
        "aria-label": (meta.name || r.id) + " " + (meta.years || "") }, layer);
      el("polygon", { points: polyPoints(pts), fill: meta.color || "#999",
        "fill-opacity": .72, stroke: "#20262a", "stroke-opacity": .35, "stroke-width": 1.2 }, g);
      var c = centroid(pts);
      var label = el("text", { x: c[0], y: c[1] + 4, "text-anchor": "middle",
        fill: "#12161a", "font-size": 13.5, "font-weight": 700, opacity: .82, "pointer-events": "none" }, g);
      label.textContent = meta.name ? meta.name.replace(/（.*?）/, "") : r.id;
      function show(ev) {
        tip.innerHTML = "<b>" + (meta.name || r.id) + "</b>　" + (meta.years || "") +
          (meta.capital ? "　都" + meta.capital : "") + "<br>" + (meta.note || "");
        tip.style.opacity = 1;
        var rect = stage.getBoundingClientRect();
        var x = (ev.clientX || 0) - rect.left + 14, y = (ev.clientY || 0) - rect.top + 12;
        x = Math.min(x, rect.width - 250); y = Math.min(y, rect.height - 90);
        tip.style.left = x + "px"; tip.style.top = y + "px";
      }
      g.addEventListener("mousemove", show);
      g.addEventListener("mouseenter", show);
      g.addEventListener("mouseleave", function () { tip.style.opacity = 0; });
      g.addEventListener("focus", function () {
        var b = g.getBoundingClientRect(), sr = stage.getBoundingClientRect();
        show({ clientX: b.left + b.width / 2, clientY: b.top });
      });
      g.addEventListener("blur", function () { tip.style.opacity = 0; });
    });
    capEl.innerHTML = "<b>" + era.label + "</b>　" + era.caption;
    Array.prototype.forEach.call(btnWrap.children, function (b, i) {
      b.setAttribute("aria-pressed", i === idx ? "true" : "false");
    });
  }

  if (stage && btnWrap) {
    var svg = el("svg", { viewBox: "0 0 1000 720", role: "img",
      "aria-label": "五代十国疆域变迁示意图" });
    stage.appendChild(svg);
    buildMapSkeleton(svg);
    D.ERAS.forEach(function (era, i) {
      var b = document.createElement("button");
      b.type = "button";
      b.textContent = era.year + " 年";
      b.setAttribute("aria-pressed", i === 0 ? "true" : "false");
      b.addEventListener("click", function () { renderEra(i); });
      btnWrap.appendChild(b);
    });
    renderEra(0);
  }

  /* ============ 2. 多轨时间轴 ============ */
  var RANGES = {
    liang: [907, 923], tang: [923, 936], jin: [936, 947], han: [947, 950], zhou: [951, 960], song: [960, 985],
    wu: [902, 937], nantang: [937, 975], wuyue: [907, 978], min: [893, 945],
    qianshu: [907, 925], houshu: [934, 965], chu: [907, 951], nanhan: [917, 971], nanping: [907, 963],
    beihan: [951, 979], liao: [916, 985], guiyi: [851, 985]
  };
  var GROUPS = [
    { name: "中原五代", ids: ["liang", "tang", "jin", "han", "zhou", "song"] },
    { name: "江淮东南", ids: ["wu", "nantang", "wuyue", "min"] },
    { name: "西南岭表", ids: ["qianshu", "houshu", "chu", "nanhan", "nanping"] },
    { name: "北疆河西", ids: ["beihan", "liao", "guiyi"] }
  ];
  var tl = document.getElementById("timelineSvg");
  if (tl) {
    var X0 = 96, X1 = 1064, Y0 = 900, Y1 = 985;
    var xs = function (y) { return X0 + (y - Y0) * (X1 - X0) / (Y1 - Y0); };
    var LANE = 27, TOP = 34;
    var totalLanes = GROUPS.reduce(function (s, g) { return s + g.ids.length + 1; }, 0);
    var H = TOP + totalLanes * LANE + 40;
    tl.setAttribute("viewBox", "0 0 1080 " + H);
    // 年份刻度
    for (var y = 900; y <= 980; y += 10) {
      el("line", { x1: xs(y), y1: 16, x2: xs(y), y2: H - 26, stroke: "#dfe2d8", "stroke-width": 1 }, tl);
      var t = el("text", { x: xs(y), y: 12, "text-anchor": "middle", fill: "#8a9199", "font-size": 11 }, tl);
      t.textContent = y;
    }
    var row = TOP;
    GROUPS.forEach(function (g) {
      var gt = el("text", { x: 8, y: row + 12, fill: "#a83b2a", "font-size": 12, "font-weight": 700, "letter-spacing": 2 }, tl);
      gt.textContent = g.name;
      row += LANE * 0.4;
      g.ids.forEach(function (id) {
        var meta = D.REGIMES[id]; var r = RANGES[id];
        if (!meta || !r) return;
        var x = xs(r[0]), w = Math.max(xs(r[1]) - x, 6);
        var yTop = row;
        el("rect", { x: x, y: yTop, width: w, height: 15, rx: 3, fill: meta.color, opacity: .9 }, tl);
        var lt = el("text", { x: x + 4, y: yTop + 11.5, fill: "#fff", "font-size": 11, "pointer-events": "none" }, tl);
        lt.textContent = meta.name.replace(/（.*?）/, "");
        // 悬停信息
        var hit = el("rect", { x: x, y: yTop - 4, width: w, height: 23, fill: "transparent", tabindex: 0,
          role: "img", "aria-label": meta.name + " " + meta.years }, tl);
        function showT(ev) {
          var box = document.getElementById("tlTip");
          if (!box) return;
          box.innerHTML = "<b>" + meta.name + "</b>　" + meta.years + "　都" + (meta.capital || "—") + "<br>" + meta.note;
          box.style.opacity = 1;
          var host = tl.parentElement.getBoundingClientRect();
          var px = (ev.clientX || 0) - host.left + 14, py = (ev.clientY || 0) - host.top + 16;
          px = Math.min(px, host.width - 260); py = Math.min(py, host.height - 80);
          box.style.left = px + "px"; box.style.top = py + "px";
        }
        hit.addEventListener("mousemove", showT);
        hit.addEventListener("mouseleave", function () {
          var box = document.getElementById("tlTip"); if (box) box.style.opacity = 0;
        });
        row += LANE;
      });
      row += LANE * 0.5;
    });
    // 轴线
    el("line", { x1: X0 - 20, y1: H - 26, x2: X1 + 10, y2: H - 26, stroke: "#c9ccc2", "stroke-width": 1.4 }, tl);
  }

  /* ============ 3. 政权继承图 ============ */
  var sp = document.getElementById("succSvg");
  if (sp) {
    var W = 1040, H2 = 400;
    sp.setAttribute("viewBox", "0 0 " + W + " " + H2);
    var defs = el("defs", {}, sp);
    [["m-war", "#a83b2a"], ["m-shan", "#8c6d2f"], ["m-fan", "#3e6b5f"]].forEach(function (m) {
      var mk = el("marker", { id: m[0], viewBox: "0 0 10 10", refX: 9, refY: 5,
        markerWidth: 7, markerHeight: 7, orient: "auto-start-reverse" }, defs);
      el("path", { d: "M 0 0 L 10 5 L 0 10 z", fill: m[1] }, mk);
    });
    var nodeMap = {};
    D.SUCC_NODES.forEach(function (n) { nodeMap[n.id] = n; });
    var edgeEls = [];
    D.SUCC_EDGES.forEach(function (e, i) {
      var a = nodeMap[e.from], b = nodeMap[e.to];
      if (!a || !b) return;
      var x1 = a.x + a.w, y1 = a.y + 22, x2 = b.x, y2 = b.y + 22;
      var d;
      if (Math.abs(y1 - y2) < 4) {
        d = "M " + x1 + " " + y1 + " L " + (x2 - 6) + " " + y2;
      } else if (x2 < x1) {
        d = "M " + x1 + " " + y1 + " C " + (x1 + 70) + " " + (y1 + 46) + ", " + (x2 - 70) + " " + (y2 + 46) + ", " + (x2 - 6) + " " + y2;
      } else {
        d = "M " + x1 + " " + y1 + " C " + (x1 + 90) + " " + y1 + ", " + (x2 - 90) + " " + y2 + ", " + (x2 - 6) + " " + y2;
      }
      var color = e.kind === "war" ? "#a83b2a" : e.kind === "shan" ? "#8c6d2f" : "#3e6b5f";
      var marker = e.kind === "war" ? "m-war" : e.kind === "shan" ? "m-shan" : "m-fan";
      var p = el("path", { d: d, fill: "none", stroke: color, "stroke-width": 1.6,
        "stroke-dasharray": e.kind === "shan" ? "5 4" : "none", opacity: .8,
        "marker-end": "url(#" + marker + ")" }, sp);
      var mx = (x1 + x2) / 2, my = (y1 + y2) / 2 + (Math.abs(y1 - y2) < 4 ? -8 : 26);
      var lt = el("text", { x: mx, y: my, "text-anchor": "middle", fill: "#5b6167", "font-size": 10.5 }, sp);
      lt.textContent = e.label;
      edgeEls.push({ el: p, text: lt, from: e.from, to: e.to });
    });
    var nodeEls = {};
    D.SUCC_NODES.forEach(function (n) {
      var g = el("g", { tabindex: 0, role: "img", "aria-label": n.label + " " + n.sub }, sp);
      el("rect", { x: n.x, y: n.y, width: n.w, height: 44, rx: 5, fill: n.color, opacity: .92 }, g);
      el("rect", { x: n.x, y: n.y, width: n.w, height: 44, rx: 5, fill: "none",
        stroke: "#20262a", "stroke-opacity": .3 }, g);
      var t1 = el("text", { x: n.x + n.w / 2, y: n.y + 20, "text-anchor": "middle",
        fill: "#fff", "font-size": 15, "font-weight": 700 }, g);
      t1.textContent = n.label;
      var t2 = el("text", { x: n.x + n.w / 2, y: n.y + 36, "text-anchor": "middle",
        fill: "rgba(255,255,255,.85)", "font-size": 10.5 }, g);
      t2.textContent = n.sub;
      nodeEls[n.id] = g;
      function hl() {
        edgeEls.forEach(function (ee) {
          var on = ee.from === n.id || ee.to === n.id;
          ee.el.setAttribute("opacity", on ? 1 : .18);
          ee.text.setAttribute("opacity", on ? 1 : .25);
        });
        D.SUCC_NODES.forEach(function (m) {
          var conn = m.id === n.id || D.SUCC_EDGES.some(function (e) {
            return (e.from === n.id && e.to === m.id) || (e.to === n.id && e.from === m.id);
          });
          nodeEls[m.id].setAttribute("opacity", conn ? 1 : .3);
        });
      }
      function unhl() {
        edgeEls.forEach(function (ee) { ee.el.setAttribute("opacity", .8); ee.text.setAttribute("opacity", 1); });
        D.SUCC_NODES.forEach(function (m) { nodeEls[m.id].setAttribute("opacity", 1); });
      }
      g.addEventListener("mouseenter", hl);
      g.addEventListener("focus", hl);
      g.addEventListener("mouseleave", unhl);
      g.addEventListener("blur", unhl);
    });
  }

  /* ============ 4. 大事编年筛选 ============ */
  var list = document.getElementById("evtList");
  var filters = document.querySelectorAll("[data-evt-filter]");
  function renderEvents(k) {
    if (!list) return;
    list.innerHTML = "";
    D.EVENTS.filter(function (e) { return k === "all" || e.k === k; }).forEach(function (e) {
      var div = document.createElement("div");
      div.className = "evt " + e.k;
      div.innerHTML = '<span class="y">' + e.y + '</span><span><b>' + e.t + "</b>　" + e.d + "</span>";
      list.appendChild(div);
    });
  }
  filters.forEach(function (b) {
    b.addEventListener("click", function () {
      filters.forEach(function (o) { o.setAttribute("aria-pressed", "false"); });
      b.setAttribute("aria-pressed", "true");
      renderEvents(b.getAttribute("data-evt-filter"));
    });
  });
  renderEvents("all");
})();
