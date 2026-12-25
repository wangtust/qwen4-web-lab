/* viz/compact-viz.js —— 第 4 章：稳定压缩与划分（第一批必做图解）
   输入数组和筛选条件，依次展示标记、排他扫描、目标下标和写回；
   追踪重复元素的原始位置（稳定性）。划分模式演示 quicksort 的核心子程序。 */
(function () {
  "use strict";
  var PC = window.PC, viz = PC.viz, util = PC.util;

  var CODE_FILTER = [
    "// 稳定压缩（filter/pack）：O(n) 工作、O(log n) 跨度",
    "flags[i] ← predicate(x[i)]          // ① 标记（n 个判断并行）",
    "// ② 排他扫描 flags（Blelloch）：scan[i] = i 之前保留的个数",
    "//    上扫：把计数两两归约到块边界",
    "//    （逐轮明细见下方解释与状态表）",
    "//    下扫：把「左侧计数」逐层分发到每个位置",
    "pos[i] ← scan[i]   （对每个保留元素）  // ③ 目标下标",
    "// ④ 并行写回：目标下标互不相同 → 无写冲突",
    "out[pos[i]] ← x[i]"
  ];
  var CODE_PARTITION = [
    "// 并行划分（quicksort 核心）：按 pivot 分成 < 与 ≥ 两段",
    "flagsL[i] ← (x[i] < pivot);  flagsR[i] ← (x[i] ≥ pivot)   // ① 两组标记",
    "scanL ← exclusiveScan(flagsL);  scanR ← exclusiveScan(flagsR)  // ② 两次扫描并行",
    "scanL[i] = i 之前 < pivot 的个数;  scanR[i] = i 之前 ≥ pivot 的个数",
    "cntL ← |左段| = scanL 的总和（= flagsL 中 1 的个数）",
    "// ③ 写回：左段 → out[scanL[i]]；右段 → out[cntL + scanR[i]]",
    "// 所有目标下标互不相同 → 一轮并行写回，两段各自稳定"
  ];

  PC.vizInit = PC.vizInit || {};
  PC.vizInit.compact = function (mount) {
    PC.stepper.create({
      mount: mount,
      id: "viz-compact",
      no: "图 4-2",
      title: "稳定压缩与并行划分",
      sub: "标记 → 排他扫描 → 目标下标 → 并行写回",
      inputs: [
        { id: "mode", label: "模式", type: "select", value: "filter", options: [{ value: "filter", label: "稳定压缩（filter）" }, { value: "partition", label: "并行划分（partition）" }] },
        { id: "arr", label: "数组", type: "array", value: "5, 3, 5, 1, 5, 3", size: 16, help: "默认数组含重复值 5 和 3，用于观察稳定性（相对顺序保持）" },
        { id: "cmp", label: "条件", type: "select", value: "ge", options: [
          { value: "gt", label: "x > t" }, { value: "ge", label: "x ≥ t" }, { value: "lt", label: "x < t" }, { value: "le", label: "x ≤ t" },
          { value: "eq", label: "x = t" }, { value: "ne", label: "x ≠ t" }, { value: "even", label: "x 是偶数" }, { value: "odd", label: "x 是奇数" }
        ] },
        { id: "t", label: "阈值 t", type: "number", value: 3 },
        { id: "pivot", label: "pivot", type: "number", value: 4 }
      ],
      code: function (trace, inputs) { return inputs.mode === "partition" ? CODE_PARTITION : CODE_FILTER; },
      codeTitle: "伪代码",
      build: function (inputs) {
        var arr = inputs.arr.filter(function (v) { return typeof v === "number"; });
        return PCALG.compaction.buildCompactTrace(arr, { mode: inputs.mode, cmp: inputs.cmp, t: inputs.t, pivot: inputs.pivot });
      },
      render: function (ctx) {
        var c = ctx.canvas, d = ctx.step.data;
        var stage = d.stage || ctx.step.phase;

        /* 原数组（下标作为副标签，便于追踪重复元素） */
        c.appendChild(viz.arrRow("x =", d.values, { sub: d.values.map(function (_, i) { return "i" + i; }) }));

        if (stage === "intro") return;

        if (ctx.step.phase === "mark" && ctx.trace.meta.mode === "partition") {
          var mL = {}, mR = {};
          d.flagsL.forEach(function (f, i) { if (f) mL[i] = "pair"; });
          d.flagsR.forEach(function (f, i) { if (f) mR[i] = "read-src"; });
          c.appendChild(viz.arrRow("flagsL =", d.flagsL, { marks: mL, fmt: function (v) { return v ? "1" : "0"; } }));
          c.appendChild(viz.arrRow("flagsR =", d.flagsR, { marks: mR, fmt: function (v) { return v ? "1" : "0"; } }));
          return;
        }
        if (ctx.step.phase === "mark") {
          var mf = {};
          d.flags.forEach(function (f, i) { mf[i] = f ? "selected" : "rejected"; });
          c.appendChild(viz.arrRow("flags =", d.flags, { marks: mf, fmt: function (v) { return v ? "留" : "弃"; } }));
          return;
        }
        if (stage === "scan") {
          if (d.flagsL) {
            /* partition 的扫描：直接展示两次扫描结果 */
            c.appendChild(viz.arrRow("scanL =", d.scanL, {}));
            c.appendChild(viz.arrRow("scanR =", d.scanR, {}));
            return;
          }
          /* filter 的扫描：展示本轮快照 + 操作 */
          var after = d.scanState ? d.scanState.after : d.scan;
          var padFrom = ctx.trace.meta.n;
          var marks = {}, changed = [];
          if (d.scanState) {
            d.scanState.ops.forEach(function (o) {
              marks[o.L] = "read-src";
              marks[o.R] = d.scanState.dir === "up" ? "write-dst" : "pair";
              if (d.scanState.dir === "down") marks[o.L] = "pair";
              changed.push(o.L, o.R);
            });
          }
          c.appendChild(viz.arrRow("scan =", after, { marks: marks, changed: changed, padFrom: padFrom, fmt: function (v) { return String(v); } }));
          if (d.scanState && d.scanState.ops.length) {
            var det = util.el("div", { style: "font-family:var(--font-mono);font-size:0.76rem;color:var(--ink-2);margin-top:0.4em" });
            d.scanState.ops.slice(0, 6).forEach(function (o) {
              det.appendChild(util.el("div", { text: d.scanState.dir === "up"
                ? "块[" + o.i + "]：x[" + o.R + "] ← " + o.oldL + " + " + o.oldR + " = " + o.result
                : "块[" + o.i + "]：x[" + o.L + "] ← " + o.oldR + "；x[" + o.R + "] ← " + o.oldR + " + " + o.oldL + " = " + o.newR }));
            });
            c.appendChild(det);
          }
          return;
        }
        if (stage === "targets") {
          var mt = {};
          d.targets.forEach(function (v, i) { if (v != null) mt[i] = "write-dst"; });
          c.appendChild(viz.arrRow("flags =", d.flags, { fmt: function (v) { return v ? "留" : "弃"; } }));
          c.appendChild(viz.arrRow("scan =", d.scan, {}));
          c.appendChild(viz.arrRow("pos =", d.targets, { marks: mt, fmt: function (v) { return v == null ? "–" : String(v); } }));
          return;
        }
        if (stage === "write" || stage === "verify") {
          var isPart = ctx.trace.meta.mode === "partition";
          if (isPart) {
            var mo = {};
            (d.writes || []).forEach(function (w) { mo[w.to] = w.side === "L" ? "pair" : "read-src"; });
            c.appendChild(viz.arrRow("out =", d.out, { marks: mo, changed: (d.writes || []).map(function (w) { return w.to; }), sub: (d.writes || []).reduce(function (acc, w) { acc[w.to] = "←i" + w.from; return acc; }, {}) }));
            var cntL = d.out.filter(function (v) { return v < ctx.inputs.pivot; }).length;
            c.appendChild(util.el("div", { style: "font-size:0.8rem;color:var(--ink-3);margin-top:0.3em", text: "青绿 = 左段（< pivot，稳定）；蓝 = 右段（≥ pivot，稳定）。分界在输出第 " + cntL + " 位。" }));
            return;
          }
          var mo2 = {};
          (d.writes || []).forEach(function (w) { mo2[w.to] = "write-dst"; });
          c.appendChild(viz.arrRow("out =", d.out, { marks: mo2, changed: d.out.map(function (_, i) { return i; }), sub: (d.writes || []).reduce(function (acc, w) { acc[w.to] = "←i" + w.from; return acc; }, {}) }));
          c.appendChild(util.el("div", { style: "font-family:var(--font-mono);font-size:0.78rem;color:var(--ink-2);margin-top:0.4em", text: (d.writes || []).map(function (w) { return "out[" + w.to + "] ← x[" + w.from + "]=" + w.v; }).join("；") }));
          if (stage === "verify") {
            c.appendChild(util.el("div", { class: "callout key", style: "margin-top:0.6em", html: "<span class='callout-title'>稳定性检查</span>重复元素按原下标升序占据连续输出位置（见每格下方 ←i 标签）：本例保留 " + (d.writes || []).length + " 个元素，写回位置互不冲突，一轮完成。" }));
          }
          return;
        }
      },
      stats: function (ctx) {
        var d = ctx.step.data, meta = ctx.trace.meta;
        var chips = [{ label: "n", value: meta.n }];
        if (meta.mode === "filter") {
          chips.push({ label: "保留 k", value: d.flags ? d.flags.reduce(function (a, b) { return a + b; }, 0) : meta.kept });
          if (ctx.step.phase !== "intro" && ctx.step.phase !== "mark") {
            chips.push({ label: "扫描加法（2m−2）", value: meta.workAdd, cls: "teal" });
          }
        } else {
          chips.push({ label: "pivot", value: meta.pivot });
          if (d.out) {
            var cntL = d.out.filter(function (v) { return v < meta.pivot; }).length;
            chips.push({ label: "左段 / 右段", value: cntL + " / " + (d.out.length - cntL) });
          }
          chips.push({ label: "两次扫描加法合计", value: meta.workAdd });
        }
        return chips;
      },
      table: function (ctx) {
        var d = ctx.step.data;
        var stage = d.stage || ctx.step.phase;
        if (stage === "intro") return null;
        if (ctx.step.phase === "mark") {
          if (d.flagsL) {
            return { caption: "两组标记（并行）", head: ["i", "x[i]", "flagsL（< pivot）", "flagsR（≥ pivot）"], rows: d.values.map(function (v, i) { return [i, v, { t: d.flagsL[i] ? "1" : "0", cls: d.flagsL[i] ? "changed" : "" }, { t: d.flagsR[i] ? "1" : "0", cls: d.flagsR[i] ? "changed" : "" }]; }) };
          }
          return { caption: "标记结果", head: ["i", "x[i]", "flag（1=保留）"], rows: d.values.map(function (v, i) { return [i, v, { t: d.flags[i] ? "1" : "0", cls: d.flags[i] ? "changed" : "" }]; }) };
        }
        if (stage === "scan") {
          if (d.flagsL) {
            return { caption: "两次排他扫描的结果", head: ["i", "x[i]", "scanL[i]（左侧 < pivot 个数）", "scanR[i]（左侧 ≥ pivot 个数）"], rows: d.values.map(function (v, i) { return [i, v, d.scanL[i], d.scanR[i]]; }) };
          }
          if (!d.scanState) return null;
          var s = d.scanState;
          return {
            caption: (s.dir === "up" ? "上扫" : "下扫") + " · 块操作明细（本轮 " + s.ops.length + " 个块并行）",
            head: s.dir === "up" ? ["块起点", "L", "R", "旧 x[L] + 旧 x[R]", "写入 x[R]"] : ["块起点", "L", "R", "旧 x[L]", "旧 x[R]", "写入"],
            rows: s.ops.slice(0, 10).map(function (o) {
              return s.dir === "up"
                ? [o.i, o.L, o.R, o.oldL + " + " + o.oldR, { t: String(o.result), cls: "changed" }]
                : [o.i, o.L, o.R, o.oldL, o.oldR, { t: "x[" + o.L + "]←" + o.oldR + "; x[" + o.R + "]←" + o.newR, cls: "changed" }];
            })
          };
        }
        if (stage === "targets") {
          return { caption: "目标下标（保留元素 → 输出位置）", head: ["i", "x[i]", "flag", "scan[i] = pos[i]"], rows: d.values.map(function (v, i) { return [i, v, d.flags[i], { t: d.targets[i] == null ? "–" : String(d.targets[i]), cls: d.targets[i] != null ? "changed" : "pad" }]; }) };
        }
        if (stage === "write" || stage === "verify") {
          return { caption: "写回明细（并行，无冲突）", head: ["输出位置", "← 来源", "值"], rows: (d.writes || []).map(function (w) { return [{ t: "out[" + w.to + "]", cls: "changed" }, "x[" + w.from + "]", w.v]; }) };
        }
        return null;
      },
      legend: [
        { label: "保留 / 左段", cls: "selected" },
        { label: "读取", cls: "read-src" },
        { label: "写入", cls: "write-dst" },
        { label: "丢弃", cls: "rejected" }
      ],
      footnote: "稳定性怎么保证？重复元素（如多个 5）的原下标递增，排他扫描给出的目标下标也递增，于是它们按原顺序落位——每格下方的 ←i 标签记录了来源。把数组改成含大量重复值的序列（如 2, 1, 2, 1, 2）再观察。划分模式：两段各自稳定，这正是并行 quicksort 保持「期望 O(log n) 深度」的前提之一。"
    });
  };
}());
