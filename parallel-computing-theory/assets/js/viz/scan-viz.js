/* viz/scan-viz.js —— 第 4 章：树形归约与前缀和（第一批必做图解）
   对照 Hillis–Steele 与 Blelloch 扫描：逐轮显示读写位置、上扫与下扫、
   包容式与排他式结果、补齐单位元及工作量。默认示例 [3,1,4,1,5]：
   排他式 [0,3,4,8,9]，包容式 [3,4,8,9,14]。 */
(function () {
  "use strict";
  var PC = window.PC, viz = PC.viz, util = PC.util;

  var CODE_HS = [
    "// Hillis–Steele 扫描（包容式）：doubling 步长，J = log₂m 轮",
    "x ← pad(x, m, ⊥)                 // 补齐到 2 的幂，补单位元",
    "for d = 0 to J−1:                 // 每轮一步",
    "  for i in parallel [2^d : m):  x[i] ← x[i − 2^d] ⊕ x[i]   // 读旧值",
    "excl[i] ← incl[i−1];  excl[0] ← ⊥  // 右移一位得排他式"
  ];
  var CODE_BL = [
    "// Blelloch 扫描（工作高效）：上扫 + 下扫，不要求交换律",
    "x ← pad(x, m, ⊥)                 // 补齐到 m = 2^J",
    "for j = 0 to J−1:                // ── 上扫：子树和 ──",
    "  for each block [i, i+2^{j+1}) in parallel:",
    "    L ← i+2^j−1; R ← i+2^{j+1}−1;  x[R] ← x[L] ⊕ x[R]",
    "x[m−1] ← ⊥                       // 下扫准备：根重置为单位元",
    "for j = J−1 down to 0:           // ── 下扫：分发前缀 ──",
    "  for each block in parallel: t ← x[L]; x[L] ← x[R]; x[R] ← x[R] ⊕ t",
    "// 轮内所有读写基于旧值快照（同步语义）",
    "excl ← 叶子行; incl[i] ← excl[i+1]; incl[m−1] ← 总和"
  ];

  function fmtVal(v, op) {
    if (op === "concat") {
      var s = String(v);
      return s.length > 9 ? s.slice(0, 8) + "…" : (s === "" ? "⊥" : s);
    }
    return String(v);
  }

  PC.vizInit = PC.vizInit || {};
  PC.vizInit.scan = function (mount) {
    PC.stepper.create({
      mount: mount,
      id: "viz-scan",
      no: "图 4-1",
      title: "树形归约与前缀和：Hillis–Steele 对照 Blelloch",
      sub: "逐轮读写位置 · 单位元补齐 · 工作量计数",
      inputs: [
        { id: "algo", label: "算法", type: "select", value: "blelloch", options: [{ value: "blelloch", label: "Blelloch（上扫+下扫）" }, { value: "hs", label: "Hillis–Steele（doubling）" }] },
        { id: "op", label: "运算 ⊕", type: "select", value: "add", options: [{ value: "add", label: "加法（可交换）" }, { value: "concat", label: "字符串连接（不可交换！）" }] },
        { id: "arr", label: "数组", type: "array", value: "3, 1, 4, 1, 5", size: 18, help: "加法模式输入数字；连接模式输入字母（如 a, b, c, d, e）。支持空输入、单元素、非二次幂长度" }
      ],
      code: function (trace, inputs) { return inputs.algo === "hs" ? CODE_HS : CODE_BL; },
      codeTitle: "伪代码",
      build: function (inputs) {
        var arr = inputs.arr;
        var op = inputs.op;
        if (op === "concat") {
          /* 连接模式：把非数字 token 当字符串；空数组保持空 */
          arr = arr.map(function (v) { return typeof v === "string" ? v : String(v); });
        }
        var opts = { op: op };
        var tr = inputs.algo === "hs" ? PCALG.scan.hillisSteeleTrace(arr, opts) : PCALG.scan.blellochTrace(arr, opts);
        tr.meta.opKey = op;
        return tr;
      },
      render: function (ctx) {
        var c = ctx.canvas, d = ctx.step.data;
        var op = ctx.trace.meta.opKey;
        var m = ctx.trace.meta.m;
        var n = ctx.trace.meta.n;
        var fmt = function (v) { return fmtVal(v, op); };

        if (!d.x || d.x.length === 0) {
          c.appendChild(util.el("div", { class: "callout", html: util.esc(ctx.step.note) }));
          return;
        }

        /* 行：x₀（原始+补齐）、x（工作数组） */
        var padFrom = n < m ? n : null;
        c.appendChild(viz.arrRow("x₀ =", d.x0, { fmt: fmt, padFrom: padFrom, title: cellTitles(d.x0, padFrom) }));

        var marks = {};
        var changed = [];
        var sub = {};
        var phase = ctx.step.phase;

        if (phase === "round" && ctx.trace.meta.opKey) {
          /* HS 轮 */
          (d.ops || []).forEach(function (o) {
            if (o.j != null) { marks[o.j] = "read-src"; marks[o.i] = "write-dst"; }
            else { marks[o.L] = "read-src"; marks[o.R] = "write-dst"; }
            changed.push(o.i != null ? o.i : o.R);
          });
        } else if (phase === "up" || phase === "down") {
          (d.ops || []).forEach(function (o) {
            marks[o.L] = "read-src";
            marks[o.R] = phase === "up" ? "write-dst" : "pair";
            if (phase === "down") marks[o.L] = "pair";
            changed.push(o.L, o.R);
          });
        } else if (phase === "reset") {
          marks[m - 1] = "write-dst"; changed.push(m - 1);
        }

        c.appendChild(viz.arrRow("x =", d.x, { fmt: fmt, marks: marks, changed: changed, padFrom: padFrom, sub: sub }));

        /* 结果行 */
        if (d.excl) {
          var em = {}, im = {};
          for (var i = 0; i < Math.min(n, m); i++) { em[i] = "read-src"; im[i] = "pair"; }
          c.appendChild(util.el("div", { style: "height:0.5rem" }));
          c.appendChild(viz.arrRow("排他式 =", d.excl, { fmt: fmt, marks: em, padFrom: padFrom }));
          c.appendChild(viz.arrRow("包容式 =", d.incl, { fmt: fmt, marks: im, padFrom: padFrom }));
        }

        /* 本轮操作明细（前 8 条） */
        if (d.ops && d.ops.length) {
          var det = util.el("div", { style: "font-family:var(--font-mono);font-size:0.76rem;color:var(--ink-2);margin-top:0.5em;line-height:1.7" });
          var shown = d.ops.slice(0, 8);
          shown.forEach(function (o) {
            var line;
            if (o.j != null) line = "x[" + o.i + "] ← x[" + o.j + "] ⊕ x[" + o.i + "] = " + fmt(o.oldA) + " ⊕ " + fmt(o.oldB) + " = " + fmt(o.result);
            else if (phase === "down") line = "块[" + o.i + "]：x[" + o.L + "] ← " + fmt(o.oldR) + "；x[" + o.R + "] ← " + fmt(o.oldR) + " ⊕ " + fmt(o.oldL) + " = " + fmt(o.result);
            else line = "块[" + o.i + "]：x[" + o.R + "] ← x[" + o.L + "] ⊕ x[" + o.R + "] = " + fmt(o.oldL) + " ⊕ " + fmt(o.oldR) + " = " + fmt(o.result);
            det.appendChild(util.el("div", { text: line }));
          });
          if (d.ops.length > 8) det.appendChild(util.el("div", { text: "… 其余 " + (d.ops.length - 8) + " 个块同类操作（并行）" }));
          c.appendChild(det);
        }
      },
      stats: function (ctx) {
        var meta = ctx.trace.meta, d = ctx.step.data;
        if (!d.x || !d.x.length) return [];
        /* 累计量按「当前步为止」重算，而非 trace 终值 */
        var adds = 0, roundsUsed = 0;
        for (var i = 0; i <= ctx.i; i++) {
          var s = ctx.trace.steps[i];
          if (s.phase === "up" || s.phase === "down") { adds += (s.data.ops || []).length; roundsUsed++; }
        }
        var chips = [
          { label: "n", value: meta.n },
          { label: "补齐后 m", value: meta.m + (meta.padded ? "（补 " + (meta.m - meta.n) + " 个 ⊥）" : "") },
          { label: "J = log₂m", value: meta.J }
        ];
        var phase = ctx.step.phase;
        if (phase === "up") chips.push({ label: "上扫轮", value: (d.round + 1) + " / " + meta.J, cls: "accent" });
        if (phase === "down") chips.push({ label: "下扫轮", value: (meta.J - d.round) + " / " + meta.J, cls: "accent" });
        chips.push({ label: "累计加法（至当前步）", value: adds });
        chips.push({ label: "已用轮数（跨度进度）", value: roundsUsed });
        return chips;
      },
      table: function (ctx) {
        var d = ctx.step.data, meta = ctx.trace.meta;
        var op = meta.opKey;
        var fmt = function (v) { return fmtVal(v, op); };
        if (!d.x || !d.x.length) return null;
        var phase = ctx.step.phase;
        if (phase === "round") {
          return {
            caption: "Hillis–Steele 第 " + (d.round + 1) + " 轮（步长 2^" + d.round + " = " + d.stride + "）操作明细",
            head: ["i", "读 x[i−2^d]", "读 x[i]", "写 x[i]（新值）"],
            rows: (d.ops || []).slice(0, 10).map(function (o) { return [o.i, fmt(o.oldA), fmt(o.oldB), { t: fmt(o.result), cls: "changed" }]; })
              .concat(d.ops.length > 10 ? [[{ t: "…", cls: "pad" }, "共 " + d.ops.length + " 个操作", "", ""]] : [])
          };
        }
        if (phase === "up" || phase === "down") {
          return {
            caption: (phase === "up" ? "上扫" : "下扫") + "第 " + ((phase === "up" ? d.round : meta.J - 1 - d.round) + 1) + " / " + meta.J + " 轮操作明细",
            head: ["块起点 i", "L", "R", "旧 x[L]", "旧 x[R]", "写入"],
            rows: (d.ops || []).slice(0, 10).map(function (o) {
              return phase === "up"
                ? [o.i, o.L, o.R, fmt(o.oldL), fmt(o.oldR), { t: "x[" + o.R + "] ← " + fmt(o.result), cls: "changed" }]
                : [o.i, o.L, o.R, fmt(o.oldL), fmt(o.oldR), { t: "x[" + o.L + "]←" + fmt(o.oldR) + "; x[" + o.R + "]←" + fmt(o.result), cls: "changed" }];
            }).concat(d.ops.length > 10 ? [[{ t: "…", cls: "pad" }, "共 " + d.ops.length + " 个块", "", "", "", ""]] : [])
          };
        }
        if (phase === "reset") {
          return { caption: "下扫准备", head: ["位置", "旧值", "新值", "原因"], rows: [[meta.m - 1, "总和（已另存）", { t: fmt(PCALG.scan.OPS[op].ident), cls: "changed" }, "排他式约定：根左侧没有元素"]] };
        }
        if (d.excl) {
          var rows = [];
          for (var i = 0; i < Math.min(meta.m, 12); i++) {
            rows.push([i, i < meta.n ? fmt(d.x0[i]) : { t: "⊥", cls: "pad" }, { t: fmt(d.excl[i]), cls: i < meta.n ? "" : "pad" }, { t: fmt(d.incl[i]), cls: i < meta.n ? "" : "pad" }]);
          }
          return { caption: "最终结果（前 " + Math.min(meta.m, 12) + " 格；n = " + meta.n + "，m = " + meta.m + "）", head: ["i", "x₀[i]", "排他式 excl[i]", "包容式 incl[i]"], rows: rows };
        }
        return null;
      },
      legend: [
        { label: "读取（旧值）", cls: "read-src" },
        { label: "写入（新值）", cls: "write-dst" },
        { label: "下扫读写对", cls: "pair" },
        { label: "补齐位 ⊥", cls: "pad-cell" }
      ],
      footnote: "验收示例：输入 3, 1, 4, 1, 5 → 排他式 [0, 3, 4, 8, 9]，包容式 [3, 4, 8, 9, 14]。试试：清空输入（空数组）、只输入一个数、输入 6 个或 7 个数（非二次幂）、把运算换成「字符串连接」观察顺序为什么重要。工作量对照：顺序 n−1 次加法；Hillis–Steele 约 n·log n；Blelloch 2m−2（见统计条）。"
    });
  };

  function cellTitles(x, padFrom) {
    if (padFrom == null) return null;
    var t = {};
    for (var i = padFrom; i < x.length; i++) t[i] = "单位元补齐位（⊥）：不影响前 " + padFrom + " 个结果";
    return t;
  }
}());
