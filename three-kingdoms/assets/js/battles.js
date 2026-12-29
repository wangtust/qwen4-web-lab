/* 战役渲染：阶段导航 + 示意地图箭头 */
(function () {
  "use strict";
  var NS = "http://www.w3.org/2000/svg";
  function E(t, at) { var n = document.createElementNS(NS, t); for (var k in at) n.setAttribute(k, at[k]); return n; }

  /* 各战役地形（示意） */
  var TERRAIN = {
    guandu: {
      rivers: [{ d: "M0 130C200 90 500 70 800 60", w: 5, n: "黄河", lx: 120, ly: 108 }],
      spots: [
        { n: "袁绍大营", x: 250, y: 170, r: 8 }, { n: "官渡壁", x: 430, y: 230, r: 9, cap: 1 },
        { n: "乌巢（绍屯粮）", x: 600, y: 120, r: 7 }, { n: "许昌（操都）", x: 470, y: 350, r: 8, cap: 1 }
      ]
    },
    chibi: {
      rivers: [{ d: "M60 60C220 130 420 210 560 280C660 320 730 345 780 360", w: 6, n: "长江", lx: 300, ly: 190 }],
      spots: [
        { n: "江陵", x: 150, y: 118, r: 7 }, { n: "当阳", x: 215, y: 152, r: 6 },
        { n: "夏口", x: 565, y: 282, r: 7 }, { n: "柴桑", x: 640, y: 312, r: 7 },
        { n: "赤壁", x: 488, y: 262, r: 9, cap: 1 }, { n: "操军连营", x: 398, y: 188, r: 6 }
      ]
    },
    yiling: {
      rivers: [{ d: "M30 120C200 170 420 225 560 258C660 282 730 296 780 305", w: 6, n: "长江", lx: 250, ly: 150 }],
      spots: [
        { n: "成都（西）", x: 62, y: 96, r: 7 }, { n: "白帝城", x: 250, y: 176, r: 9, cap: 1 },
        { n: "夷陵", x: 392, y: 226, r: 8 }, { n: "江陵", x: 502, y: 252, r: 7 },
        { n: "公安", x: 548, y: 276, r: 6 }
      ]
    }
  };

  function terrainSVG(bid, arrows) {
    var t = TERRAIN[bid];
    var svg = E("svg", { viewBox: "0 0 800 420", role: "img", "aria-label": "战役示意地图" });
    svg.appendChild(E("rect", { x: 0, y: 0, width: 800, height: 420, fill: "#e9dcbb" }));
    t.rivers.forEach(function (r) {
      svg.appendChild(E("path", { d: r.d, fill: "none", stroke: "#6f93a8", "stroke-width": r.w, "stroke-linecap": "round", opacity: .85 }));
      var n = E("text", { x: r.lx, y: r.ly, "font-size": 15, fill: "#4a6a7d", style: "paint-order:stroke;stroke:#e9dcbb;stroke-width:4px" });
      n.textContent = r.n; svg.appendChild(n);
    });
    t.spots.forEach(function (s) {
      svg.appendChild(E("circle", { cx: s.x, cy: s.y, r: s.r, fill: s.cap ? "#8f6f1c" : "#6b5d4f", stroke: "#f7efdb", "stroke-width": 2 }));
      var n = E("text", { x: s.x, y: s.y - s.r - 6, "font-size": 14, "text-anchor": "middle", fill: "#3a2c1a", style: "paint-order:stroke;stroke:#e9dcbb;stroke-width:4px" });
      n.textContent = s.n; svg.appendChild(n);
    });
    (arrows || []).forEach(function (ar, i) {
      var dx = ar.b[0] - ar.a[0], dy = ar.b[1] - ar.a[1];
      var len = Math.sqrt(dx * dx + dy * dy) || 1;
      var ex = ar.b[0] - dx / len * 14, ey = ar.b[1] - dy / len * 14;
      var p = E("path", {
        d: "M" + ar.a[0] + " " + ar.a[1] + "Q" + ((ar.a[0] + ex) / 2 - dy * .12) + " " + ((ar.a[1] + ey) / 2 + dx * .12) + " " + ex + " " + ey,
        fill: "none", stroke: "#a63b2a", "stroke-width": 3.5, "stroke-linecap": "round", class: "arrow-anim"
      });
      svg.appendChild(p);
      var ang = Math.atan2(ey - ar.a[1], ex - ar.a[0]);
      var h = E("path", {
        d: "M" + ar.b[0] + " " + ar.b[1] +
           "L" + (ar.b[0] - 13 * Math.cos(ang - .42)) + " " + (ar.b[1] - 13 * Math.sin(ang - .42)) +
           "L" + (ar.b[0] - 13 * Math.cos(ang + .42)) + " " + (ar.b[1] - 13 * Math.sin(ang + .42)) + "Z",
        fill: "#a63b2a"
      });
      svg.appendChild(h);
      if (ar.l) {
        var t2 = E("text", { x: (ar.a[0] + ar.b[0]) / 2 - dy * .1, y: (ar.a[1] + ar.b[1]) / 2 + dx * .1 - 6, "font-size": 13.5, fill: "#7c2a1d", "text-anchor": "middle", style: "paint-order:stroke;stroke:#e9dcbb;stroke-width:4px" });
        t2.textContent = ar.l; svg.appendChild(t2);
      }
    });
    return svg;
  }

  var curB = 0, curS = 0;
  function render() {
    var host = document.getElementById("battle-host");
    var B = window.BATTLES[curB], S = B.stages[curS];
    var rows = B.forces.map(function (r) { return "<tr><td>" + r[0] + "</td><td>" + r[1] + "</td></tr>"; }).join("");
    var numsHtml = "";
    if (B.nums && B.nums.length) {
      numsHtml = "<div class='panel nums-panel' style='margin-top:24px'><h3>兵力考疑 · 出处与异说</h3>" +
        B.nums.map(function (n) {
          return "<p style='margin:12px 0'><b>" + esc(n.h) + "</b> · " + esc(n.x) +
            " <span class='cite-note'>据：" + esc(n.c) + "</span></p>";
        }).join("") + "</div>";
    }
    host.innerHTML =
      "<div class='battle-head'><div class='battle-title'><h2>" + B.t + "</h2>" +
      "<div class='meta'>" + B.meta.time + " · " + B.meta.place + " · <b>" + B.meta.result + "</b></div>" +
      "<div class='meta'>" + B.sub + "</div></div></div>" +
      "<div class='grid-2'><div class='panel'><h3>兵力与将帅</h3><table class='force-table'><tbody>" + rows + "</tbody></table></div>" +
      "<div class='panel'><h3>战后影响</h3><p>" + B.impact + "</p></div></div>" +
      numsHtml +
      "<div class='stage-layout' style='margin-top:24px'><nav class='stage-nav' aria-label='战役阶段'><ol id='stage-nav'></ol></nav>" +
      "<div class='stage-panel'><h3 id='st-t'></h3><div class='st-meta' id='st-m'></div><div id='st-x'></div>" +
      "<figure class='stage-map'><div id='st-map'></div><figcaption>行军与攻守示意（非精确地理）</figcaption></figure>" +
      "<div class='stage-ctl'><button class='btn ghost' id='st-prev'>◀ 前一阶段</button>" +
      "<button class='btn' id='st-next'>下一阶段 ▶</button><span class='pos' id='st-pos'></span></div></div></div>";
    var nav = document.getElementById("stage-nav");
    B.stages.forEach(function (st, i) {
      var li = document.createElement("li");
      if (i === curS) li.className = "on";
      var b = document.createElement("button");
      b.textContent = (i + 1) + " · " + st.t;
      b.addEventListener("click", function () { curS = i; render(); });
      li.appendChild(b); nav.appendChild(li);
    });
    document.getElementById("st-t").textContent = S.t;
    document.getElementById("st-m").textContent = "第 " + (curS + 1) + " / " + B.stages.length + " 阶段";
    document.getElementById("st-x").innerHTML = "<p>" + S.x + "</p>";
    document.getElementById("st-map").appendChild(terrainSVG(B.id, S.arrows));
    document.getElementById("st-pos").textContent = (curS + 1) + " / " + B.stages.length;
    document.getElementById("st-prev").disabled = curS === 0;
    document.getElementById("st-next").disabled = curS === B.stages.length - 1;
    document.getElementById("st-prev").addEventListener("click", function () { if (curS > 0) { curS--; render(); } });
    document.getElementById("st-next").addEventListener("click", function () { if (curS < B.stages.length - 1) { curS++; render(); } });
  }

  function init() {
    var tabs = document.getElementById("battle-tabs");
    if (!tabs) return;
    window.BATTLES.forEach(function (b, i) {
      var btn = document.createElement("button");
      btn.textContent = b.t;
      if (i === 0) btn.className = "on";
      btn.addEventListener("click", function () {
        curB = i; curS = 0;
        tabs.querySelectorAll("button").forEach(function (x) { x.classList.remove("on"); });
        btn.classList.add("on");
        render();
      });
      tabs.appendChild(btn);
    });
    /* 其他战役 */
    var mini = document.getElementById("mini-host");
    if (mini) window.MINI_BATTLES.forEach(function (m) {
      mini.appendChild(window.el("div", { class: "panel", html:
        "<h3>" + m.y + " · " + esc(m.t) + "</h3><p>" + esc(m.x) + "</p><p style='font-size:13.5px;color:var(--ink-soft)'>据：" + esc(m.s) + "</p>" }));
    });
    render();
  }
  if (document.readyState !== "loading") init();
  else document.addEventListener("DOMContentLoaded", init);
})();
