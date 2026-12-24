/* TPU 页 · 4×4×4 cube 3D torus 等轴测交互示意 */
(function () {
  "use strict";
  var host = document.getElementById("torus-svg-host");
  var info = document.getElementById("torus-info");
  if (!host || !info) return;

  var NS = "http://www.w3.org/2000/svg";
  var N = 4; // 每轴 4 芯片（一个 cube = 64 芯片）
  var W = 560, H = 430;
  var svg = document.createElementNS(NS, "svg");
  svg.setAttribute("viewBox", "0 0 " + W + " " + H);
  svg.setAttribute("width", "100%");
  svg.setAttribute("role", "img");
  svg.setAttribute("aria-label", "4×4×4 TPU cube 的等轴测拓扑示意，悬停节点查看环面邻接");
  host.appendChild(svg);

  function proj(x, y, z) {
    var sx = (x - y) * 60 + W / 2;
    var sy = (x + y) * 30 - z * 60 + 200;
    return [sx, sy];
  }

  function el(tag, attrs) {
    var e = document.createElementNS(NS, tag);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    return e;
  }

  var nodes = {}; // "x,y,z" -> {circle, x,y,z}
  var edges = []; // {a:"x,y,z", b:"x,y,z", axis, wrap, line}

  function key(x, y, z) { return x + "," + y + "," + z; }
  function wrap(v) { return (v + N) % N; }

  /* 建边：每个节点向 +x/+y/+z 连一条（含绕回边 → torus） */
  for (var x = 0; x < N; x++) for (var y = 0; y < N; y++) for (var z = 0; z < N; z++) {
    [[1, 0, 0, "X"], [0, 1, 0, "Y"], [0, 0, 1, "Z"]].forEach(function (d) {
      var nx = wrap(x + d[0]), ny = wrap(y + d[1]), nz = wrap(z + d[2]);
      var isWrap = (d[0] && x + d[0] >= N) || (d[1] && y + d[1] >= N) || (d[2] && z + d[2] >= N);
      edges.push({ a: key(x, y, z), b: key(nx, ny, nz), axis: d[3], wrap: isWrap });
    });
  }

  /* 先画边（静态骨架） */
  var edgeGroup = el("g", {});
  svg.appendChild(edgeGroup);
  edges.forEach(function (e) {
    var pa = key2pos(e.a), pb = key2pos(e.b);
    var line = el("line", {
      x1: pa[0], y1: pa[1], x2: pb[0], y2: pb[1],
      stroke: e.wrap ? "#f5b843" : "rgba(148,170,210,.5)",
      "stroke-width": e.wrap ? 1.1 : 0.8,
      "stroke-dasharray": e.wrap ? "4 4" : "none",
      opacity: e.wrap ? 0.30 : 0.16
    });
    edgeGroup.appendChild(line);
    e.line = line;
  });

  function key2pos(kk) {
    var p = kk.split(",").map(Number);
    return proj(p[0], p[1], p[2]);
  }

  /* 节点：按深度排序（后→前） */
  var list = [];
  for (var x2 = 0; x2 < N; x2++) for (var y2 = 0; y2 < N; y2++) for (var z2 = 0; z2 < N; z2++) {
    list.push({ x: x2, y: y2, z: z2, sy: proj(x2, y2, z2)[1] });
  }
  list.sort(function (a, b) { return a.sy - b.sy; });

  var nodeGroup = el("g", {});
  svg.appendChild(nodeGroup);
  list.forEach(function (n) {
    var p = proj(n.x, n.y, n.z);
    var g = el("g", { class: "torus-node", tabindex: "0", role: "button" });
    g.setAttribute("aria-label", "芯片 (" + n.x + "," + n.y + "," + n.z + ")");
    var halo = el("circle", { cx: p[0], cy: p[1], r: 11, fill: "#f5b843", opacity: 0 });
    var c = el("circle", {
      cx: p[0], cy: p[1], r: 6.5,
      fill: "#f5b843",
      opacity: 0.35 + n.z * 0.18,
      stroke: "rgba(11,18,32,.9)", "stroke-width": 1.2
    });
    g.appendChild(halo);
    g.appendChild(c);
    nodeGroup.appendChild(g);
    nodes[key(n.x, n.y, n.z)] = { g: g, halo: halo, circle: c, x: n.x, y: n.y, z: n.z, pos: p };
    g.addEventListener("mouseenter", function () { highlight(key(n.x, n.y, n.z)); });
    g.addEventListener("focus", function () { highlight(key(n.x, n.y, n.z)); });
    g.addEventListener("click", function () { highlight(key(n.x, n.y, n.z), true); });
  });

  var locked = null;

  function neighborsOf(kk) {
    var p = kk.split(",").map(Number);
    var out = [];
    [[1, 0, 0, "X"], [-1, 0, 0, "X"], [0, 1, 0, "Y"], [0, -1, 0, "Y"], [0, 0, 1, "Z"], [0, 0, -1, "Z"]].forEach(function (d) {
      var nx = wrap(p[0] + d[0]), ny = wrap(p[1] + d[1]), nz = wrap(p[2] + d[2]);
      var isWrap = p[0] + d[0] < 0 || p[0] + d[0] >= N || p[1] + d[1] < 0 || p[1] + d[1] >= N || p[2] + d[2] < 0 || p[2] + d[2] >= N;
      out.push({ k: key(nx, ny, nz), axis: d[3], wrap: isWrap, coord: [nx, ny, nz] });
    });
    return out;
  }

  function clearHl() {
    Object.keys(nodes).forEach(function (k) {
      nodes[k].halo.setAttribute("opacity", 0);
      nodes[k].circle.setAttribute("opacity", 0.35 + nodes[k].z * 0.18);
      nodes[k].circle.setAttribute("r", 6.5);
    });
    edges.forEach(function (e) {
      e.line.setAttribute("opacity", e.wrap ? 0.30 : 0.16);
      e.line.setAttribute("stroke-width", e.wrap ? 1.1 : 0.8);
    });
  }

  function highlight(kk, lock) {
    clearHl();
    locked = lock ? kk : null;
    var n = nodes[kk];
    if (!n) return;
    n.circle.setAttribute("opacity", 1);
    n.circle.setAttribute("r", 8.5);
    n.halo.setAttribute("opacity", 0.25);
    var nb = neighborsOf(kk);
    var parts = [];
    nb.forEach(function (m) {
      var mn = nodes[m.k];
      if (mn) {
        mn.circle.setAttribute("opacity", 0.95);
        mn.halo.setAttribute("opacity", 0.14);
      }
      // 高亮连线
      edges.forEach(function (e) {
        if ((e.a === kk && e.b === m.k) || (e.b === kk && e.a === m.k)) {
          e.line.setAttribute("opacity", 0.95);
          e.line.setAttribute("stroke-width", 1.8);
          e.line.setAttribute("stroke", m.wrap ? "#f5b843" : "#8db9ff");
        }
      });
      parts.push(m.axis + "轴→(" + m.coord.join(",") + ")" + (m.wrap ? "〔绕回〕" : ""));
    });
    info.innerHTML =
      "<b style='color:#f5b843'>芯片 (" + n.x + "," + n.y + "," + n.z + ")</b> · z 层 " + n.z +
      "<br>邻接（环面绕回）：" + parts.join("；") +
      "<br><span style='color:#64748f'>cube 内邻接为铜缆 ICI；多 cube Pod 中，cube 外表面经 OCS 光路交换拼接为更大 3D torus（虚线=绕回边）。</span>";
  }

  document.getElementById("torus-clear").addEventListener("click", function () {
    locked = null;
    clearHl();
    edges.forEach(function (e) {
      e.line.setAttribute("stroke", e.wrap ? "#f5b843" : "rgba(148,170,210,.5)");
    });
    info.innerHTML = "已清除高亮。把鼠标移到任意芯片节点上查看环面邻接。";
  });

  /* 图例 */
  var legend = el("g", {});
  legend.appendChild(el("line", { x1: 30, y1: H - 24, x2: 62, y2: H - 24, stroke: "rgba(148,170,210,.5)", "stroke-width": 1.4 }));
  var t1 = el("text", { x: 70, y: H - 20, fill: "#64748f", "font-size": "11.5", "font-family": "var(--sans)" });
  t1.textContent = "cube 内 ICI（铜缆）";
  legend.appendChild(t1);
  legend.appendChild(el("line", { x1: 210, y1: H - 24, x2: 242, y2: H - 24, stroke: "#f5b843", "stroke-width": 1.4, "stroke-dasharray": "4 4" }));
  var t2 = el("text", { x: 250, y: H - 20, fill: "#64748f", "font-size": "11.5", "font-family": "var(--sans)" });
  t2.textContent = "绕回边（torus 特征）";
  legend.appendChild(t2);
  svg.appendChild(legend);
})();
