/* viz/scaling-viz.js —— 第 2 章：加速比计算器（Amdahl / Gustafson / 强弱扩展）
   同一问题演示「固定规模」与「扩大规模」的区别：
   - 固定规模（Amdahl）：加速比 = 1 / (f + (1−f)/p)，p→∞ 时上限 1/f。
   - 扩大规模（Gustafson）：运行时间固定、问题随 p 放大，
     加速比 = p − σ(p−1)，σ 为串行部分占（放大后）总时间的比例。 */
(function () {
  "use strict";
  var PC = window.PC, viz = PC.viz, util = PC.util;

  function amdahl(f, p) { return 1 / (f + (1 - f) / p); }
  function gustafson(sigma, p) { return p - sigma * (p - 1); }

  PC.vizInit = PC.vizInit || {};
  PC.vizInit.scaling = function (mount) {
    PC.stepper.create({
      mount: mount,
      id: "viz-scaling",
      no: "图 2-2",
      title: "加速比计算器：固定规模 对照 扩大规模",
      sub: "拖动滑块，看两条定律的分道扬镳",
      inputs: [
        { id: "f", label: "串行比例 f（%）", type: "range", min: 0, max: 50, step: 0.5, value: 5 },
        { id: "sigma", label: "串行比例 σ（%，扩大规模）", type: "range", min: 0, max: 50, step: 0.5, value: 5 },
        { id: "p", label: "处理器 p", type: "range", min: 1, max: 128, step: 1, value: 16 }
      ],
      live: true,
      build: function () { return { steps: [{ phase: "live", codeLine: null, note: "", data: {} }], meta: {} }; },
      code: [
        "// 成本模型（单位时间、单位成本抽象）",
        "Amdahl（固定规模）：加速比 = 1 / (f + (1−f)/p)",
        "Gustafson（扩大规模）：加速比 = p − σ·(p−1)",
        "并行效率 = 加速比 / p；工作（处理器）效率 = W/(p·T)"
      ],
      codeTitle: "成本模型",
      render: function (ctx) {
        var c = ctx.canvas;
        var f = ctx.inputs.f / 100, sigma = ctx.inputs.sigma / 100, p = ctx.inputs.p;
        var am = amdahl(f, p), gu = gustafson(sigma, p), ideal = p;

        /* SVG 图 */
        var W = 640, H = 300, padL = 46, padB = 34, padT = 14, padR = 12;
        var pMax = 128;
        var yMax = Math.max(ideal, gu, am, 10) * 1.08;
        var X = function (x) { return padL + (W - padL - padR) * x / pMax; };
        var Y = function (y) { return H - padB - (H - padB - padT) * Math.min(y, yMax) / yMax; };
        var svg = util.svgEl("svg", { viewBox: "0 0 " + W + " " + H, width: "100%", style: "max-width:" + W + "px", role: "img", "aria-label": "加速比曲线" });
        /* 网格与轴 */
        for (var g = 0; g <= 4; g++) {
          var yy = padT + (H - padB - padT) * g / 4;
          var val = yMax * (1 - g / 4);
          svg.appendChild(util.svgEl("line", { x1: padL, y1: yy, x2: W - padR, y2: yy, stroke: "#d3d7cc", "stroke-width": 1 }));
          var lbl = util.svgEl("text", { x: padL - 6, y: yy + 4, "text-anchor": "end", style: "font-family:var(--font-mono);font-size:10px;fill:#77828d" });
          lbl.textContent = val >= 10 ? String(Math.round(val)) : val.toFixed(1);
          svg.appendChild(lbl);
        }
        [1, 8, 16, 32, 64, 128].forEach(function (x) {
          var t = util.svgEl("text", { x: X(x), y: H - padB + 16, "text-anchor": "middle", style: "font-family:var(--font-mono);font-size:10px;fill:#77828d" });
          t.textContent = String(x);
          svg.appendChild(t);
        });
        var xt = util.svgEl("text", { x: W / 2, y: H - 4, "text-anchor": "middle", style: "font-size:11px;fill:#46525f" });
        xt.textContent = "处理器数 p";
        svg.appendChild(xt);
        /* 曲线 */
        function path(fn, color, dash) {
          var d = "";
          for (var x = 1; x <= pMax; x += 1) {
            var y = fn(x);
            d += (x === 1 ? "M" : "L") + X(x).toFixed(1) + "," + Y(y).toFixed(1);
          }
          return util.svgEl("path", { d: d, fill: "none", stroke: color, "stroke-width": 2.2, "stroke-dasharray": dash || "" });
        }
        svg.appendChild(path(function (x) { return x; }, "#bfc4b7", "5 4"));
        svg.appendChild(path(function (x) { return amdahl(f, x); }, "#bf3f2b"));
        svg.appendChild(path(function (x) { return gustafson(sigma, x); }, "#177066"));
        /* 当前 p 标记 */
        svg.appendChild(util.svgEl("line", { x1: X(p), y1: padT, x2: X(p), y2: H - padB, stroke: "#5a5e9e", "stroke-width": 1.4, "stroke-dasharray": "3 3" }));
        [[am, "#bf3f2b"], [gu, "#177066"]].forEach(function (pt) {
          svg.appendChild(util.svgEl("circle", { cx: X(p), cy: Y(pt[0]), r: 4.5, fill: pt[1], stroke: "#fff", "stroke-width": 1.5 }));
        });
        c.appendChild(svg);

        /* 图例 + 读数 */
        var lg = util.el("div", { class: "viz-legend", style: "padding:0.4rem 0 0" });
        [["理想（线性）", "#bfc4b7", "5 4"], ["Amdahl（固定规模）", "#bf3f2b", ""], ["Gustafson（扩大规模）", "#177066", ""]].forEach(function (it) {
          var item = util.el("span", { class: "lg-item" });
          item.appendChild(util.el("span", { class: "sw", style: "height:0;border:none;border-top:3px " + (it[2] ? "dashed" : "solid") + " " + it[1] + ";width:1.3rem" }));
          item.appendChild(document.createTextNode(it[0]));
          lg.appendChild(item);
        });
        c.appendChild(lg);

        var chips = util.el("div", { class: "stat-chips", style: "margin-top:0.5rem" });
        chips.appendChild(util.el("span", { class: "stat-chip", html: "p = <b>" + p + "</b>" }));
        chips.appendChild(util.el("span", { class: "stat-chip accent", html: "Amdahl 加速比 = <b>" + am.toFixed(2) + "</b>（上限 1/f = " + (f > 0 ? (1 / f).toFixed(1) : "∞") + "）" }));
        chips.appendChild(util.el("span", { class: "stat-chip teal", html: "Gustafson 加速比 = <b>" + gu.toFixed(2) + "</b>" }));
        chips.appendChild(util.el("span", { class: "stat-chip", html: "理想 = <b>" + ideal + "</b>" }));
        chips.appendChild(util.el("span", { class: "stat-chip", html: "并行效率（Amdahl）= <b>" + (am / p * 100).toFixed(1) + "%</b>" }));
        c.appendChild(chips);

        c.appendChild(util.el("div", { style: "font-size:0.82rem;color:var(--ink-2);margin-top:0.6em", text:
          "读法：固定规模下（红线），串行比例 f 决定天花板 1/f——p 再大也突破不了（f = 5% 时上限 20）。扩大规模下（绿线），问题随处理器放大、运行时间固定，串行部分占比 σ 只「吃掉」σ(p−1) 的加速——这就是「用同样的时间做更大的问题」[S10]。把 f 拖到 0 看理想线重合；把 p 拖到 1 看两条线都回到 1。" }));
      },
      stats: function () { return []; },
      table: function () { return null; },
      footnote: "同一问题、同一串行比例：固定规模问「同样的活，p 个人干多快」（Amdahl）；扩大规模问「同样的时间，p 个人能干多大的活」（Gustafson）。真实应用两者都有：交互延迟敏感的场景接近前者，吞吐量场景接近后者。"
    });
  };
}());
