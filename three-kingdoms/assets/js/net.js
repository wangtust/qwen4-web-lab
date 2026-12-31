/* 人物关系网渲染：力导向 + 拖拽 + 邻接高亮 + 类型筛选 */
(function () {
  "use strict";
  var NS = "http://www.w3.org/2000/svg";
  function E(t, at) { var n = document.createElementNS(NS, t); for (var k in at) n.setAttribute(k, at[k]); return n; }
  var W = 920, H = 560;

  function init() {
    var host = document.getElementById("net-host");
    if (!host || !window.NET_NODES) return;
    var nodes = window.NET_NODES.map(function (nd, i) {
      var ang = i / window.NET_NODES.length * Math.PI * 2;
      return { id: nd.id, n: nd.n, f: nd.f, t: nd.t, r: nd.r, tip: nd.tip,
        x: W / 2 + Math.cos(ang) * (170 + (i % 3) * 50) + (Math.random() - .5) * 40,
        y: H / 2 + Math.sin(ang) * (130 + (i % 3) * 40) + (Math.random() - .5) * 40 };
    });
    var byId = {}; nodes.forEach(function (n) { byId[n.id] = n; });
    var links = window.NET_LINKS.map(function (lk) {
      return { a: byId[lk.a], b: byId[lk.b], k: lk.k, l: lk.l || "" };
    }).filter(function (lk) { return lk.a && lk.b; });

    var svg = E("svg", { viewBox: "0 0 " + W + " " + H, role: "img", "aria-label": "人物关系网络图，可拖拽节点" });
    svg.appendChild(E("rect", { x: 0, y: 0, width: W, height: H, fill: "#ece0c0" }));
    var gLink = E("g", {}), gNode = E("g", {});
    svg.appendChild(gLink); svg.appendChild(gNode);
    var linkEls = links.map(function (lk) {
      var ln = E("line", { class: "link", stroke: window.NET_KCOLOR[lk.k] || "#6b5d4f", "stroke-width": 2.2 });
      var tt = E("title", {}); tt.textContent = lk.a.n + " — " + lk.k + (lk.l ? "（" + lk.l + "）" : "") + " — " + lk.b.n;
      ln.appendChild(tt); gLink.appendChild(ln); return ln;
    });
    var nodeEls = nodes.map(function (nd) {
      var g = E("g", { class: "node", "data-id": nd.id });
      var rad = 9 + nd.r * 5;
      var c = E("circle", { r: rad, fill: window.MAP_FILL[nd.f] || "#6b5d4f" });
      var t = E("text", { "text-anchor": "middle", y: rad + 16 });
      t.textContent = nd.n;
      g.appendChild(c); g.appendChild(t);
      var ti = E("title", {}); ti.textContent = nd.n + " · " + ({ wei: "曹魏", shu: "蜀汉", wu: "孙吴", jin: "司马晋", qun: "群雄" }[nd.f] || "") + " · " + nd.t + (nd.tip ? " · " + nd.tip : "");
      g.appendChild(ti);
      gNode.appendChild(g); return g;
    });

    /* 力学 */
    var alpha = 1;
    function tick() {
      for (var i = 0; i < nodes.length; i++) {
        for (var j = i + 1; j < nodes.length; j++) {
          var a = nodes[i], b = nodes[j];
          var dx = b.x - a.x, dy = b.y - a.y, d2 = dx * dx + dy * dy || 1;
          var f = 2600 / d2 * alpha;
          var d = Math.sqrt(d2);
          dx /= d; dy /= d;
          a.x -= dx * f; a.y -= dy * f; b.x += dx * f; b.y += dy * f;
        }
      }
      links.forEach(function (lk) {
        var dx = lk.b.x - lk.a.x, dy = lk.b.y - lk.a.y, d = Math.sqrt(dx * dx + dy * dy) || 1;
        var target = 120 + (lk.a.r + lk.b.r) * 12;
        var f = (d - target) / d * .06 * alpha;
        dx *= f; dy *= f;
        lk.a.x += dx; lk.a.y += dy; lk.b.x -= dx; lk.b.y -= dy;
      });
      nodes.forEach(function (n) {
        n.x += (W / 2 - n.x) * .012 * alpha; n.y += (H / 2 - n.y) * .012 * alpha;
        n.x = Math.max(40, Math.min(W - 40, n.x)); n.y = Math.max(40, Math.min(H - 46, n.y));
      });
      alpha *= .985;
      draw();
      if (alpha > .02) requestAnimationFrame(tick);
    }
    function draw() {
      links.forEach(function (lk, i) {
        linkEls[i].setAttribute("x1", lk.a.x); linkEls[i].setAttribute("y1", lk.a.y);
        linkEls[i].setAttribute("x2", lk.b.x); linkEls[i].setAttribute("y2", lk.b.y);
      });
      nodes.forEach(function (n, i) { nodeEls[i].setAttribute("transform", "translate(" + n.x + "," + n.y + ")"); });
    }

    /* 拖拽 */
    var drag = null;
    svg.addEventListener("pointerdown", function (e) {
      var g = e.target.closest ? e.target.closest(".node") : null;
      if (!g) return;
      drag = nodes.filter(function (n) { return n.id === g.getAttribute("data-id"); })[0];
      svg.setPointerCapture(e.pointerId);
    });
    svg.addEventListener("pointermove", function (e) {
      if (!drag) return;
      var pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY;
      var m = pt.matrixTransform(svg.getScreenCTM().inverse());
      drag.x = m.x; drag.y = m.y; alpha = Math.max(alpha, .25); draw();
    });
    svg.addEventListener("pointerup", function () { drag = null; });

    /* 邻接高亮 */
    var adj = {};
    links.forEach(function (lk) {
      (adj[lk.a.id] = adj[lk.a.id] || []).push(lk.b.id);
      (adj[lk.b.id] = adj[lk.b.id] || []).push(lk.a.id);
    });
    function highlight(id) {
      nodeEls.forEach(function (g, i) {
        var on = !id || nodes[i].id === id || (adj[id] || []).indexOf(nodes[i].id) >= 0;
        g.classList.toggle("dim", !on);
      });
      linkEls.forEach(function (ln, i) {
        var lk = links[i];
        var on = !id || lk.a.id === id || lk.b.id === id;
        ln.classList.toggle("dim", !on);
      });
    }
    nodeEls.forEach(function (g, i) {
      g.addEventListener("pointerenter", function () { if (!drag) highlight(nodes[i].id); });
      g.addEventListener("pointerleave", function () { if (!drag) highlight(null); });
      g.addEventListener("click", function () {
        var id = nodes[i].id;
        var sec = document.getElementById("p-" + id) || document.getElementById("g-" + id);
        if (sec) { sec.scrollIntoView({ behavior: "smooth", block: "start" }); sec.classList.add("flash"); setTimeout(function () { sec.classList.remove("flash"); }, 1600); }
      });
    });

    /* 筛选 */
    var bar = document.getElementById("net-filters");
    var kinds = ["全部"].concat(Object.keys(window.NET_KCOLOR));
    kinds.forEach(function (k) {
      var b = document.createElement("button");
      b.className = "chip" + (k === "全部" ? " on" : "");
      b.textContent = k;
      b.addEventListener("click", function () {
        bar.querySelectorAll(".chip").forEach(function (x) { x.classList.remove("on"); });
        b.classList.add("on");
        linkEls.forEach(function (ln, i) {
          ln.style.display = (k === "全部" || links[i].k === k) ? "" : "none";
        });
      });
      bar.appendChild(b);
    });

    host.appendChild(svg);
    requestAnimationFrame(tick);
  }
  if (document.readyState !== "loading") init();
  else document.addEventListener("DOMContentLoaded", init);
})();
