/* ==========================================================================
   algorithms/reduce.js —— 归约（求和）：顺序累加 vs 树形归约（第 1 章）
   纯计算模块。树形归约支持任意长度：奇数时末尾元素「轮空」进入下一轮。
   工作量恒为 n−1 次加法；跨度：顺序 n−1，树形 ⌈log₂ n⌉。
   ========================================================================== */
(function (root, factory) {
  if (typeof module === "object" && typeof module.exports === "object") module.exports = factory();
  else { root.PCALG = root.PCALG || {}; root.PCALG.reduce = factory(); }
}(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  function ceilLog2(n) { var k = 0; while (Math.pow(2, k) < n) k++; return k; }

  function buildReduceTrace(x) {
    var n = x.length;
    var steps = [];
    var meta = { n: n, serialWork: Math.max(n - 1, 0), serialSpan: Math.max(n - 1, 0), treeWork: Math.max(n - 1, 0), treeSpan: n > 1 ? ceilLog2(n) : 0 };

    steps.push({
      phase: "intro", codeLine: null,
      note: "问题：计算 " + n + " 个数的和。对照两种算法——顺序累加（逐个相加）与树形归约（两两成对、逐轮减半）。两者做同样多的加法（n − 1 = " + meta.treeWork + " 次，工作量相同），差别在跨度：顺序必须等前一次结果，树形每一轮的所有加法互不依赖、可以同时进行。",
      data: { mode: "intro", values: x.slice(), acc: null, pairs: [], round: null, work: 0 }
    });

    /* 顺序阶段 */
    var acc = 0;
    for (var i = 0; i < n; i++) {
      var before = acc;
      acc = acc + x[i];
      steps.push({
        phase: "serial", codeLine: 2,
        note: "顺序累加第 " + (i + 1) + " / " + n + " 步：acc ← acc + x[" + i + "]，即 " + before + " + " + x[i] + " = " + acc + "。每一步都依赖上一步的 acc——这是一条长度为 " + (n - 1) + " 的依赖链（跨度），无法并行。",
        data: { mode: "serial", values: x.slice(), acc: acc, pairIdx: i, pairs: [], round: null, work: i + 1 }
      });
    }

    /* 树形阶段 */
    var cur = x.slice();
    var round = 0;
    var work = n - 1;
    while (cur.length > 1) {
      var pairs = [], next = [], reads = [], writes = [];
      for (var k = 0; k + 1 < cur.length; k += 2) {
        var a = cur[k], b = cur[k + 1];
        pairs.push({ from: [k, k + 1], to: next.length, a: a, b: b, sum: a + b });
        reads.push(k, k + 1);
        next.push(a + b);
      }
      if (cur.length % 2 === 1) {
        /* 轮空元素直接进入下一轮 */
        pairs.push({ from: [cur.length - 1], to: next.length, a: cur[cur.length - 1], b: null, sum: cur[cur.length - 1], carry: true });
        reads.push(cur.length - 1);
        next.push(cur[cur.length - 1]);
      }
      round++;
      steps.push({
        phase: "tree", codeLine: 4,
        note: "树形归约第 " + round + " 轮：把当前 " + cur.length + " 个数两两配对相加" + (cur.length % 2 === 1 ? "（奇数个，末尾 1 个轮空进入下一轮）" : "") + "，得到 " + next.length + " 个数。本轮 " + pairs.filter(function (p) { return !p.carry; }).length + " 次加法，所有配对互不依赖——若有足够处理器，可在 1 轮内同时完成。累计加法 " + (work - next.length + 1) + " 次。",
        data: { mode: "tree", values: next.slice(), prev: cur.slice(), pairs: pairs, round: round, work: work - next.length + 1, reads: reads }
      });
      cur = next;
    }

    steps.push({
      phase: "compare", codeLine: null,
      note: "两种算法工作量相同：W = n − 1 = " + meta.treeWork + "。跨度不同：顺序 T₁ = " + meta.serialSpan + "；树形 S = ⌈log₂ " + n + "⌉ = " + meta.treeSpan + " 轮。用 p 个处理器跑树形归约，时间下界 max(W/p, S) = max(" + (meta.treeWork / 4).toFixed(2).replace(/\.00$/, "") + ", " + meta.treeSpan + ")（以 p = 4 为例）；平均并行度 W/S ≈ " + (meta.treeSpan > 0 ? (meta.treeWork / meta.treeSpan).toFixed(1) : "—") + "，即最多约这么多个处理器能同时有事做。这就是「工作量、跨度、平均并行度」三个概念的来源。",
      data: { mode: "compare", values: [cur[0]], acc: cur[0], pairs: [], round: null, work: meta.treeWork, serialSpan: meta.serialSpan, treeSpan: meta.treeSpan }
    });

    return { steps: steps, meta: meta };
  }

  return { buildReduceTrace: buildReduceTrace, ceilLog2: ceilLog2 };
}));
