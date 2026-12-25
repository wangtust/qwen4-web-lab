/* viz/reduce-viz.js —— 第 1 章：串行累加 vs 树形归约 */
(function () {
  "use strict";
  var PC = window.PC, viz = PC.viz, util = PC.util;

  PC.vizInit = PC.vizInit || {};
  PC.vizInit.reduce = function (mount) {
    var CODE = [
      "// 顺序基线：逐个相加，每步依赖上一步",
      "acc ← 0；for i in [0:n)：acc ← acc + x[i]",
      "// 树形归约：两两配对、逐轮减半",
      "while len(x) > 1：x' ← [x[0]+x[1], x[2]+x[3], …]   // 所有配对并行",
      "return x'[0]"
    ];

    PC.stepper.create({
      mount: mount,
      id: "viz-reduce",
      no: "图 1-1",
      title: "串行累加 对照 树形归约",
      sub: "同样的工作量，不同的跨度",
      inputs: [
        { id: "arr", label: "数组", type: "array", value: "3, 1, 4, 1, 5", size: 16, help: "逗号或空格分隔；也支持 a-b 区间写法。最多 16 个元素" }
      ],
      code: CODE,
      codeTitle: "伪代码",
      build: function (inputs) {
        var arr = inputs.arr;
        if (!arr.length) arr = [0];
        if (arr.length > 16) arr = arr.slice(0, 16);
        return PCALG.reduce.buildReduceTrace(arr);
      },
      render: function (ctx) {
        var c = ctx.canvas, d = ctx.step.data;
        if (d.mode === "intro") {
          c.appendChild(viz.arrRow("x =", d.values, {}));
          return;
        }
        if (d.mode === "serial") {
          var marks = {};
          if (d.pairIdx != null) { marks[d.pairIdx] = "write-dst"; }
          c.appendChild(viz.arrRow("x =", d.values, { marks: marks }));
          var accRow = util.el("div", { class: "arr-row" });
          accRow.appendChild(util.el("span", { class: "arr-label", text: "acc =" }));
          accRow.appendChild(util.el("span", { class: "cell write-dst", html: d.acc + '<span class="cell-idx">部分和</span>' }));
          c.appendChild(accRow);
          if (d.pairIdx > 0) {
            c.appendChild(util.el("div", { style: "font-family:var(--font-mono);font-size:0.8rem;color:var(--ink-3);margin-top:0.4em", text: "本步：acc ← acc + x[" + d.pairIdx + "]（依赖前 " + d.pairIdx + " 步的结果——依赖链长度 " + d.work + "）" }));
          }
          return;
        }
        if (d.mode === "tree") {
          if (d.prev) {
            var pm = {};
            (d.pairs || []).forEach(function (p) { p.from.forEach(function (fi) { pm[fi] = "read-src"; }); });
            c.appendChild(viz.arrRow("上一轮 =", d.prev, { marks: pm }));
            var arrows = util.el("div", { class: "arrow-row" });
            arrows.appendChild(util.el("span", { class: "arr-label" }));
            d.prev.forEach(function (_, i) {
              var pair = (d.pairs || []).filter(function (p) { return p.from.indexOf(i) >= 0; })[0];
              arrows.appendChild(util.el("span", { class: "arr-gap", text: pair ? (pair.carry ? "⟶" : "+⟶") : "" }));
            });
            c.appendChild(arrows);
          }
          var nm = {};
          (d.pairs || []).forEach(function (p) { nm[p.to] = "pair"; });
          c.appendChild(viz.arrRow("本轮结果 =", d.values, { marks: nm, changed: (d.pairs || []).map(function (p) { return p.to; }) }));
          c.appendChild(util.el("div", { style: "font-size:0.8rem;color:var(--ink-3);margin-top:0.4em", text: "青绿格 = 本轮新算出的和；每个格子只依赖上一轮——轮内所有加法互不依赖。" }));
          return;
        }
        if (d.mode === "compare") {
          c.appendChild(viz.arrRow("总和 =", [d.values[0]], { marks: { 0: "selected" } }));
        }
      },
      stats: function (ctx) {
        var m = ctx.trace.meta, d = ctx.step.data;
        var chips = [
          { label: "工作量 W", value: "n − 1 = " + m.treeWork },
          { label: "顺序跨度", value: m.serialSpan },
          { label: "树形跨度", value: "⌈log₂ n⌉ = " + m.treeSpan }
        ];
        if (m.treeSpan > 0) chips.push({ label: "平均并行度 W/S", value: (m.treeWork / m.treeSpan).toFixed(1), cls: "teal" });
        if (d.mode === "compare") chips.push({ label: "当前轮", value: d.round || m.treeSpan, cls: "accent" });
        return chips;
      },
      table: function (ctx) {
        var d = ctx.step.data;
        if (d.mode === "serial") {
          return {
            caption: "顺序累加状态（第 " + (d.work) + " 步）",
            head: ["步", "i", "x[i]", "累加前 acc", "累加后 acc"],
            rows: [[d.work, d.pairIdx, d.values[d.pairIdx], d.work === 1 ? 0 : d.acc - d.values[d.pairIdx], d.acc]]
          };
        }
        if (d.mode === "tree") {
          return {
            caption: "树形归约第 " + d.round + " 轮",
            head: ["轮", "本轮配对数", "本轮加法", "累计加法", "剩余元素"],
            rows: [[d.round, (d.pairs || []).filter(function (p) { return !p.carry; }).length, (d.pairs || []).filter(function (p) { return !p.carry; }).length, d.work, d.values.length]]
          };
        }
        if (d.mode === "compare") {
          var m = ctx.trace.meta;
          return {
            caption: "两种算法对照",
            head: ["算法", "工作量 W", "跨度 S", "p 处理器时间下界 max(W/p, S)"],
            rows: [
              ["顺序累加", m.serialWork, m.serialSpan, Math.max(m.serialWork / 4, m.serialSpan).toFixed(1)],
              ["树形归约", m.treeWork, m.treeSpan, Math.max(m.treeWork / 4, m.treeSpan).toFixed(1)]
            ]
          };
        }
        return null;
      },
      legend: [
        { label: "本轮读取（旧值）", cls: "read-src" },
        { label: "本轮写入 / 新值", cls: "pair" },
        { label: "补齐/结果", cls: "selected" }
      ],
      footnote: "试把数组改成 8 个、16 个元素：树形轮数按 ⌈log₂ n⌉ 增长，而顺序步数按 n 增长。顺序与树形的工作量始终相同（n−1 次加法）——并行改变的是「轮数」，不是「总量」。"
    });
  };
}());
