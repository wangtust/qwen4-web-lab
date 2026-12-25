/* ==========================================================================
   viz/shared.js —— 图解共享渲染工具（PC.viz）
   只提供「把状态画出来」的原语；所有状态数据来自算法模块的 trace。
   ========================================================================== */
(function () {
  "use strict";
  var PC = (window.PC = window.PC || {});
  var util = PC.util;
  var el = util.el, svgEl = util.svgEl, esc = util.esc;

  /* ---------- 数组行 ---------- */
  /* values: 值数组；opts: {
       marks: {idx: className} 单元格附加样式类（read-src/write-dst/pair/selected/...）
       changed: [idx] 本轮变化（加 changed-now）
       padFrom: 从该下标起视为补齐位（虚线样式）
       sub: {idx: 副文本} 单元格小字（如原下标）
       fmt: fn(v) 格式化
       title: {idx: 提示}
     } */
  function arrRow(label, values, opts) {
    opts = opts || {};
    var row = el("div", { class: "arr-row" });
    if (label != null) row.appendChild(el("span", { class: "arr-label", html: label }));
    var fmt = opts.fmt || function (v) { return String(v); };
    values.forEach(function (v, i) {
      var cls = "cell";
      if (opts.marks && opts.marks[i]) cls += " " + opts.marks[i];
      if (opts.changed && opts.changed.indexOf(i) >= 0) cls += " changed-now";
      if (opts.padFrom != null && i >= opts.padFrom) cls += " pad-cell";
      var cell = el("span", { class: cls });
      cell.appendChild(el("span", { class: "cell-idx", text: String(i) }));
      cell.appendChild(document.createTextNode(fmt(v)));
      if (opts.sub && opts.sub[i] != null) cell.appendChild(el("span", { class: "cell-idx", text: opts.sub[i] }));
      if (opts.title && opts.title[i]) cell.title = opts.title[i];
      row.appendChild(cell);
    });
    return row;
  }

  /* 操作箭头行：在「源下标 → 目标下标」处画箭头符号 */
  function opArrowRow(values, ops, opts) {
    opts = opts || {};
    var row = el("div", { class: "arrow-row" });
    row.appendChild(el("span", { class: "arr-label" }));
    var mark = {};
    (ops || []).forEach(function (o) { mark[o.to != null ? o.to : o.i] = "→"; });
    values.forEach(function (v, i) {
      row.appendChild(el("span", { class: "arr-gap", text: mark[i] || "" }));
    });
    return row;
  }

  /* ---------- 处理器色 ---------- */
  function procClass(q) { return "pc-" + (q % 8) + " tx-" + (q % 8); }

  /* ---------- 时间线（调度用） ---------- */
  /* rows: [{label, slots: [{t0, t1, cls, text, title}]}]，t 轴宽 total */
  function timeline(rows, total, opts) {
    opts = opts || {};
    var wrap = el("div", { class: "tl-wrap" });
    var cellPct = 100 / total;
    rows.forEach(function (r) {
      var row = el("div", { class: "tl-row" });
      row.appendChild(el("span", { class: "tl-label", text: r.label }));
      var track = el("span", { class: "tl-track" });
      (r.slots || []).forEach(function (s) {
        var slot = el("span", {
          class: "tl-slot " + (s.cls || ""),
          text: s.text || "",
          title: s.title || "",
          style: "left:" + (s.t0 * cellPct) + "%;width:" + ((s.t1 - s.t0) * cellPct) + "%"
        });
        track.appendChild(slot);
      });
      row.appendChild(track);
      wrap.appendChild(row);
    });
    /* 时间轴 */
    var axis = el("div", { class: "tl-axis", style: "margin-left:5.7rem;position:relative;height:1.2rem" });
    var step = total > 24 ? Math.ceil(total / 12) : 1;
    for (var t = 0; t <= total; t += step) {
      axis.appendChild(el("span", { class: "tick", text: String(t), style: "left:" + (t * cellPct) + "%" }));
    }
    wrap.appendChild(axis);
    return wrap;
  }

  /* ---------- DAG 布局与绘制 ---------- */
  /* nodes: n；edges: [[u,v],...]（u→v）。分层布局：y=深度（最长前驱链），x=层内序号。 */
  function dagLayout(n, edges) {
    var succ = Array.from({ length: n }, function () { return []; });
    var pred = Array.from({ length: n }, function () { return []; });
    edges.forEach(function (e) { succ[e[0]].push(e[1]); pred[e[1]].push(e[0]); });
    /* 深度 = 最长前驱链长度（源为 0） */
    var depth = new Array(n).fill(0);
    var indeg = pred.map(function (p) { return p.length; });
    var queue = [];
    for (var i = 0; i < n; i++) if (indeg[i] === 0) queue.push(i);
    var order = [];
    while (queue.length) {
      var v = queue.shift();
      order.push(v);
      succ[v].forEach(function (w) {
        depth[w] = Math.max(depth[w], depth[v] + 1);
        if (--indeg[w] === 0) queue.push(w);
      });
    }
    var maxDepth = Math.max.apply(null, depth.concat([0]));
    var levels = [];
    for (var d = 0; d <= maxDepth; d++) levels.push([]);
    /* 初始层内顺序：按拓扑序 push；随后做一次重心重排以减少交叉 */
    order.forEach(function (v) { levels[depth[v]].push(v); });
    var pos = {};
    levels.forEach(function (lv, d) {
      lv.forEach(function (v, k) { pos[v] = { x: k, y: d, count: lv.length }; });
    });
    for (var d3 = 1; d3 <= maxDepth; d3++) {
      var bary = levels[d3].map(function (v) {
        var ps = pred[v].filter(function (u) { return pos[u] != null; });
        var b = ps.length ? ps.reduce(function (s, u) { return s + pos[u].x; }, 0) / ps.length : pos[v].x;
        return { v: v, b: b };
      });
      bary.sort(function (p, q) { return p.b - q.b || p.v - q.v; });
      levels[d3] = bary.map(function (o) { return o.v; });
      levels[d3].forEach(function (v, k) { pos[v].x = k; });
    }
    var width = Math.max.apply(null, levels.map(function (l) { return l.length; }).concat([1]));
    return { pos: pos, depth: depth, levels: levels, width: width, maxDepth: maxDepth, succ: succ, pred: pred };
  }

  function dagSVG(n, edges, opts) {
    opts = opts || {};
    var L = dagLayout(n, edges);
    var cw = opts.cellW || 64, ch = opts.cellH || 56, pad = 26;
    var W = Math.max(L.width, 1) * cw + pad * 2;
    var H = (L.maxDepth + 1) * ch + pad * 2 + 14;
    var svg = svgEl("svg", { class: "dag-svg", viewBox: "0 0 " + W + " " + H, width: "100%", style: "max-width:" + W + "px", role: "img", "aria-label": opts.aria || "任务依赖图" });
    var defs = svgEl("defs");
    defs.innerHTML =
      '<marker id="arrowhead" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto"><path d="M0,0 L7,3.5 L0,7 Z" fill="#bfc4b7"/></marker>' +
      '<marker id="arrowhead-crit" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto"><path d="M0,0 L7,3.5 L0,7 Z" fill="#bf3f2b"/></marker>';
    svg.appendChild(defs);
    var X = function (v) { return pad + L.pos[v].x * cw + cw / 2; };
    var Y = function (v) { return pad + L.pos[v].y * ch + ch / 2; };
    var critSet = {};
    (opts.critical || []).forEach(function (v, i) { critSet[v] = i; });
    /* 边 */
    edges.forEach(function (e) {
      var isCrit = opts.critical && opts.critical.indexOf(e[0]) >= 0 && opts.critical.indexOf(e[1]) >= 0 &&
        opts.critical[opts.critical.indexOf(e[0]) + 1] === e[1];
      var cls = "edge" + (isCrit ? " crit" : "") + (opts.doneEdges && opts.doneEdges.indexOf(e[0] + ">" + e[1]) >= 0 ? " done" : "");
      var x1 = X(e[0]), y1 = Y(e[0]) + 13, x2 = X(e[1]), y2 = Y(e[1]) - 15;
      var path = svgEl("path", { class: cls, d: "M" + x1 + "," + y1 + " C" + x1 + "," + (y1 + 16) + " " + x2 + "," + (y2 - 16) + " " + x2 + "," + y2 });
      svg.appendChild(path);
    });
    /* 节点 */
    for (var v = 0; v < n; v++) {
      var g = svgEl("g", { class: "node" + (opts.done && opts.done[v] ? " done" : "") + (opts.running && opts.running[v] ? " running" : "") + (opts.critical && opts.critical.indexOf(v) >= 0 ? " crit" : "") });
      var cx = X(v), cy = Y(v);
      var rect = svgEl("rect", { x: cx - 20, y: cy - 13, width: 40, height: 26, rx: 4 });
      g.appendChild(rect);
      var t = svgEl("text", { x: cx, y: cy + 4, "text-anchor": "middle" });
      t.textContent = opts.label ? opts.label(v) : ("T" + v);
      g.appendChild(t);
      if (opts.sub) {
        var st = svgEl("text", { class: "n-sub", x: cx, y: cy + 24, "text-anchor": "middle" });
        st.textContent = opts.sub(v);
        g.appendChild(st);
      }
      if (opts.title) { var ti = svgEl("title"); ti.textContent = opts.title(v); g.appendChild(ti); }
      svg.appendChild(g);
    }
    return svg;
  }

  /* ---------- 图（无向）布局与绘制 ---------- */
  function graphSVG(n, edges, opts) {
    opts = opts || {};
    var W = opts.width || 560, H = opts.height || 300, pad = 34;
    var svg = svgEl("svg", { class: "graph-svg", viewBox: "0 0 " + W + " " + H, width: "100%", style: "max-width:" + W + "px", role: "img", "aria-label": opts.aria || "图" });
    var pos = opts.positions || circlePositions(n, W, H, pad);
    var adjSet = {};
    edges.forEach(function (e) { adjSet[Math.min(e[0], e[1]) + "-" + Math.max(e[0], e[1])] = e; });
    /* 边 */
    Object.keys(adjSet).forEach(function (k) {
      var e = adjSet[k];
      var cls = "g-edge" + (opts.treeEdges && opts.treeEdges.indexOf(e[0] + ">" + e[1]) >= 0 || opts.treeEdges && opts.treeEdges.indexOf(e[1] + ">" + e[0]) >= 0 ? " tree" : "") + (opts.removedEdges && opts.removedEdges.indexOf(k) >= 0 ? " removed" : "");
      svg.appendChild(svgEl("line", { class: cls, x1: pos[e[0]].x, y1: pos[e[0]].y, x2: pos[e[1]].x, y2: pos[e[1]].y }));
    });
    /* 节点 */
    for (var v = 0; v < n; v++) {
      var g = svgEl("g", { class: "g-node" + (opts.nodeClass ? " " + opts.nodeClass(v) : "") });
      var r = opts.r || 15;
      g.appendChild(svgEl("circle", { cx: pos[v].x, cy: pos[v].y, r: r }));
      var t = svgEl("text", { x: pos[v].x, y: pos[v].y + 0.5 });
      t.textContent = opts.nodeLabel ? opts.nodeLabel(v) : String(v);
      g.appendChild(t);
      if (opts.nodeSub) {
        var s = svgEl("text", { class: "g-label", x: pos[v].x, y: pos[v].y + r + 11 });
        s.textContent = opts.nodeSub(v);
        g.appendChild(s);
      }
      if (opts.title) { var ti = svgEl("title"); ti.textContent = opts.title(v); g.appendChild(ti); }
      svg.appendChild(g);
    }
    return svg;
  }

  function circlePositions(n, W, H, pad) {
    var cx = W / 2, cy = H / 2;
    var rx = (W - 2 * pad - 30) / 2, ry = (H - 2 * pad - 30) / 2;
    var pos = {};
    for (var i = 0; i < n; i++) {
      var a = -Math.PI / 2 + (2 * Math.PI * i) / n;
      pos[i] = { x: cx + rx * Math.cos(a), y: cy + ry * Math.sin(a) };
    }
    return pos;
  }
  function linePositions(n, W, H, pad) {
    var pos = {};
    var y = H / 2;
    var x0 = pad + 16, x1 = W - pad - 16;
    for (var i = 0; i < n; i++) pos[i] = { x: n === 1 ? W / 2 : x0 + (x1 - x0) * i / (n - 1), y: y };
    return pos;
  }
  function starPositions(n, W, H, pad) {
    var pos = {};
    pos[0] = { x: W / 2, y: H / 2 };
    for (var i = 1; i < n; i++) {
      var a = -Math.PI / 2 + (2 * Math.PI * (i - 1)) / (n - 1);
      pos[i] = { x: W / 2 + (W / 2 - pad - 20) * Math.cos(a), y: H / 2 + (H / 2 - pad - 20) * Math.sin(a) };
    }
    return pos;
  }

  /* ---------- 状态表构建辅助 ---------- */
  function statusTable(caption, head, rows) {
    return { caption: caption, head: head, rows: rows };
  }

  PC.viz = {
    arrRow: arrRow,
    opArrowRow: opArrowRow,
    procClass: procClass,
    timeline: timeline,
    dagSVG: dagSVG,
    dagLayout: dagLayout,
    graphSVG: graphSVG,
    circlePositions: circlePositions,
    linePositions: linePositions,
    starPositions: starPositions
  };
}());
