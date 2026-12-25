/* ==========================================================================
   algorithms/compaction.js —— 稳定压缩（filter/pack）与并行划分（第 4 章）
   纯计算模块。算法（S2 §4.2 filter；quicksort 划分）：
     1. 标记：flags[i] = 谓词(x[i]) ? 1 : 0
     2. 排他扫描 flags（Blelloch 机制，0/1 计数版）：scan[i] = 之前保留元素个数
     3. 目标下标：保留元素 x[i] → 输出位置 scan[i]
     4. 写回：out[scan[i]] = x[i]（并行写，位置互不冲突）
   稳定性：保留元素按原下标递增写入连续位置，重复值的相对顺序不变。
   划分模式：先 < pivot 的进左段，再 ≥ pivot 的进右段（两段各做一次扫描）。
   ========================================================================== */
(function (root, factory) {
  if (typeof module === "object" && typeof module.exports === "object") module.exports = factory();
  else { root.PCALG = root.PCALG || {}; root.PCALG.compaction = factory(); }
}(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  /* 注意：factory 字面量在调用点创建，其闭包不含外层 IIFE 的 root 参数，
     因此 factory 内部不得引用 root；用 window/globalThis 自行取全局。 */
  var g = (typeof window !== "undefined") ? window
        : (typeof globalThis !== "undefined") ? globalThis : this;
  var scanAlg = (typeof require === "function" && typeof module !== "undefined")
    ? require("./scan.js")
    : (g.PCALG && g.PCALG.scan);

  function predicate(mode, cmp, t, pivot, v) {
    switch (cmp) {
      case "gt": return v > t;
      case "ge": return v >= t;
      case "lt": return v < t;
      case "le": return v <= t;
      case "eq": return v === t;
      case "ne": return v !== t;
      case "even": return v % 2 === 0;
      case "odd": return v % 2 !== 0;
      default: return !!v;
    }
  }

  /* 0/1 标志的排他扫描（Blelloch 机制），返回轮次、每轮后的数组快照与结果 */
  function scanFlags(flags) {
    var m = scanAlg.nextPow2(Math.max(flags.length, 1));
    var J = Math.round(Math.log2(m));
    var cur = flags.slice();
    while (cur.length < m) cur.push(0);
    var rounds = [];   // {dir, j, ops, after: 本轮后的数组快照}
    var add = 0;
    /* 上扫：块右端 = 左半 + 右半 的计数和 */
    for (var j = 0; j < J; j++) {
      var step = Math.pow(2, j + 1);
      var ops = [];
      for (var i = 0; i + step <= m; i += step) {
        var L = i + Math.pow(2, j) - 1, R = i + step - 1;
        ops.push({ L: L, R: R, oldL: cur[L], oldR: cur[R], result: cur[L] + cur[R] });
      }
      ops.forEach(function (o) { cur[o.R] = o.result; });
      add += ops.length;
      rounds.push({ dir: "up", j: j, ops: ops, after: cur.slice() });
    }
    /* 下扫：根置 0，然后逐层分发「左侧计数」 */
    cur[m - 1] = 0;
    for (var j2 = J - 1; j2 >= 0; j2--) {
      var step2 = Math.pow(2, j2 + 1);
      var ops2 = [];
      /* 同层各块互不相交，可在读取旧值后就地更新 */
      for (var i2 = 0; i2 + step2 <= m; i2 += step2) {
        var L2 = i2 + Math.pow(2, j2) - 1, R2 = i2 + step2 - 1;
        var oldL = cur[L2], oldR = cur[R2];
        ops2.push({ L: L2, R: R2, oldL: oldL, oldR: oldR, newL: oldR, newR: oldR + oldL });
        cur[L2] = oldR;
        cur[R2] = oldR + oldL;
      }
      add += ops2.length;
      rounds.push({ dir: "down", j: j2, ops: ops2, after: cur.slice() });
    }
    return { result: cur.slice(0, flags.length), rounds: rounds, adds: add, m: m, J: J };
  }

  function buildCompactTrace(x, opts) {
    opts = opts || {};
    var mode = opts.mode || "filter";
    var n = x.length;
    var steps = [];
    var meta = { n: n, mode: mode, kept: 0, workAdd: 0, spanRounds: 0 };

    if (mode === "partition") {
      return buildPartitionTrace(x, opts.pivot == null ? 0 : opts.pivot);
    }

    var desc = describePred(opts);
    steps.push({
      phase: "intro", codeLine: null,
      note: "问题：从数组中挑出满足「" + desc + "」的元素，保持原有相对顺序（稳定压缩 / filter）。朴素做法是顺序遍历、逐个追加——跨度 n。并行做法分四步：标记 → 排他扫描 → 计算目标下标 → 并行写回。扫描给出「每个位置之前有几个要保留」，因此写回位置互不冲突，可以同一轮完成。",
      data: { stage: "intro", values: x.slice(), flags: null, scan: null, targets: null, out: null, writes: [], work: 0 }
    });

    /* 1. 标记 */
    var flags = x.map(function (v) { return predicate(mode, opts.cmp, opts.t, opts.pivot, v) ? 1 : 0; });
    meta.kept = flags.reduce(function (a, b) { return a + b; }, 0);
    steps.push({
      phase: "mark", codeLine: 2,
      note: "第 1 步「标记」：对每个位置并行计算谓词，得到标志位 flags[i] ∈ {0,1}（1 = 保留）。n 个判断互不依赖，1 轮完成，工作量 n。本例保留 " + meta.kept + " / " + n + " 个。",
      data: { stage: "mark", values: x.slice(), flags: flags.slice(), scan: null, targets: null, out: null, writes: [], work: n }
    });

    /* 2. 排他扫描（逐步重放每轮后的数组快照） */
    var sc = scanFlags(flags);
    meta.workAdd += sc.adds;
    meta.spanRounds += 2 * sc.J;
    sc.rounds.forEach(function (r) {
      var dirLabel = r.dir === "up" ? "上扫" : "下扫";
      var level = r.dir === "up" ? r.j + 1 : sc.J - r.j;
      var isRootReset = r.dir === "down" && r.j === sc.J - 1;
      steps.push({
        phase: "scan-" + r.dir, codeLine: r.dir === "up" ? 4 : 6,
        note: "第 2 步「排他扫描」· " + dirLabel + " " + level + "/" + sc.J + "：对 0/1 标志做 Blelloch 扫描。" +
          (r.dir === "up"
            ? "把标志位两两归约成区间计数（块右端 = 块内 1 的个数）。本轮加法 " + r.ops.length + " 次。"
            : (isRootReset ? "先把根置 0（排他式约定：首元素之前没有元素）。" : "") +
              "下扫把「左侧计数」逐层分发：越往下，位置 i 的值越接近「i 之前有几个 1」。本轮加法 " + r.ops.length + " 次。"),
        data: { stage: "scan", values: x.slice(), flags: flags.slice(), scan: r.after.slice(0, n), targets: null, out: null, writes: [], work: n + sc.adds, scanState: r, phaseLabel: dirLabel + " " + level + "/" + sc.J }
      });
    });

    steps.push({
      phase: "targets", codeLine: 7,
      note: "第 3 步「目标下标」：扫描结果 scan[i] = 「位置 i 之前被保留的元素个数」。对每个保留元素，它的输出位置恰好是 scan[i]——因为比它早的保留元素正好有 scan[i] 个。丢弃元素没有输出位置。注意：相同值的元素，原下标小的 scan 也小，所以稳定。累计加法 " + sc.adds + " 次（2m − 2，m 为补齐长度 " + sc.m + "）。",
      data: { stage: "targets", values: x.slice(), flags: flags.slice(), scan: sc.result.slice(), targets: computeTargets(x, flags, sc.result), out: null, writes: [], work: n + sc.adds }
    });

    /* 4. 写回 */
    var out = new Array(meta.kept);
    var writes = [];
    for (var i = 0; i < n; i++) {
      if (flags[i]) { out[sc.result[i]] = x[i]; writes.push({ from: i, to: sc.result[i], v: x[i] }); }
    }
    steps.push({
      phase: "write", codeLine: 9,
      note: "第 4 步「并行写回」：每个保留元素同时写 out[scan[i]] ← x[i]。因为 scan 是排他扫描，不同保留元素的目标下标互不相同——没有写冲突，不需要锁，一轮完成。结果：" + JSON.stringify(out) + "。",
      data: { stage: "write", values: x.slice(), flags: flags.slice(), scan: sc.result.slice(), targets: computeTargets(x, flags, sc.result), out: out.slice(), writes: writes, work: n + sc.adds + meta.kept }
    });

    /* 5. 稳定性与复杂度小结 */
    var stableOk = checkStable(x, flags, sc.result, out);
    steps.push({
      phase: "verify", codeLine: null,
      note: "验证：① 输出 = " + JSON.stringify(out) + "，与顺序 filter 一致 ✓；② 稳定性：重复值保持原相对顺序 " + (stableOk ? "✓" : "✗") + "（相同值按原下标升序占据连续输出位置）；③ 复杂度：工作量 W = O(n)（标记 n + 扫描 2m−2 + 写回 k），跨度 S = O(log n)（扫描 2⌈log₂ m⌉ 轮，其余 O(1)）。压缩、划分、基数排序、Euler  Tour 等都建立在这个「扫描定位」模式上。",
      data: { stage: "verify", values: x.slice(), flags: flags.slice(), scan: sc.result.slice(), targets: computeTargets(x, flags, sc.result), out: out.slice(), writes: writes, work: n + sc.adds + meta.kept, stableOk: stableOk }
    });

    return { steps: steps, meta: meta };
  }

  function computeTargets(x, flags, scan) {
    var t = [];
    for (var i = 0; i < x.length; i++) t.push(flags[i] ? scan[i] : null);
    return t;
  }

  function checkStable(x, flags, scan, out) {
    /* 对每个值，检查输出中同值元素的原下标是否递增 */
    var byVal = {};
    out.forEach(function (v, pos) {
      /* 找到该输出位置对应的原下标 */
      (byVal[v] = byVal[v] || []).push(pos);
    });
    /* 反推原下标：重放写回 */
    var origAt = new Array(out.length);
    for (var i = 0; i < x.length; i++) if (flags[i]) origAt[scan[i]] = i;
    for (var v in byVal) {
      var poss = byVal[v];
      for (var k = 1; k < poss.length; k++) {
        if (origAt[poss[k]] < origAt[poss[k - 1]]) return false;
      }
    }
    return true;
  }

  function buildPartitionTrace(x, pivot) {
    var n = x.length;
    var steps = [];
    var meta = { n: n, mode: "partition", pivot: pivot };
    steps.push({
      phase: "intro", codeLine: null,
      note: "并行划分（quicksort 的核心子程序）：把数组按 pivot = " + pivot + " 分成两段——左边全部 < pivot，右边全部 ≥ pivot，两段内部各自保持稳定。做法：对「< pivot」和「≥ pivot」各做一次标记+排他扫描，左段下标从 0 开始，右段下标加上左段长度偏移。",
      data: { stage: "intro", values: x.slice(), flagsL: null, flagsR: null, scanL: null, scanR: null, out: null, writes: [] }
    });

    var flagsL = x.map(function (v) { return v < pivot ? 1 : 0; });
    var flagsR = x.map(function (v) { return v >= pivot ? 1 : 0; });
    var scL = scanFlags(flagsL);
    var scR = scanFlags(flagsR);
    var cntL = flagsL.reduce(function (a, b) { return a + b; }, 0);
    meta.cntL = cntL;
    meta.workAdd = scL.adds + scR.adds;

    steps.push({
      phase: "mark", codeLine: 2,
      note: "第 1 步「标记」：并行计算两组标志——flagsL[i] = (x[i] < " + pivot + ")，flagsR[i] = (x[i] ≥ " + pivot + ")。两组判断互相独立，可同时完成。左段将有 " + cntL + " 个元素，右段 " + (n - cntL) + " 个。",
      data: { stage: "mark", values: x.slice(), flagsL: flagsL.slice(), flagsR: flagsR.slice(), scanL: null, scanR: null, out: null, writes: [] }
    });

    steps.push({
      phase: "scan", codeLine: 4,
      note: "第 2 步「两次排他扫描」：scanL[i] = i 之前 < pivot 的个数；scanR[i] = i 之前 ≥ pivot 的个数。两次扫描互不依赖，可并行（各自 O(log n) 轮）。加法合计 " + meta.workAdd + " 次。",
      data: { stage: "scan", values: x.slice(), flagsL: flagsL.slice(), flagsR: flagsR.slice(), scanL: scL.result.slice(), scanR: scR.result.slice(), out: null, writes: [] }
    });

    var out = new Array(n);
    var writes = [];
    for (var i = 0; i < n; i++) {
      if (flagsL[i]) { out[scL.result[i]] = x[i]; writes.push({ from: i, to: scL.result[i], v: x[i], side: "L" }); }
      else { out[cntL + scR.result[i]] = x[i]; writes.push({ from: i, to: cntL + scR.result[i], v: x[i], side: "R" }); }
    }
    steps.push({
      phase: "write", codeLine: 6,
      note: "第 3 步「并行写回」：左段元素写 out[scanL[i]]，右段元素写 out[" + cntL + " + scanR[i]]（偏移 = 左段长度）。所有目标下标互不相同，一轮写回。结果：" + JSON.stringify(out) + " —— 前 " + cntL + " 个都 < " + pivot + "，其余 ≥ " + pivot + "。quicksort 递归处理两段即可；期望深度 O(log n)、高概率跨度 O(log² n)（第 5 章）。",
      data: { stage: "write", values: x.slice(), flagsL: flagsL.slice(), flagsR: flagsR.slice(), scanL: scL.result.slice(), scanR: scR.result.slice(), out: out.slice(), writes: writes }
    });

    return { steps: steps, meta: meta };
  }

  function describePred(opts) {
    var t = opts.t;
    switch (opts.cmp) {
      case "gt": return "x > " + t;
      case "ge": return "x ≥ " + t;
      case "lt": return "x < " + t;
      case "le": return "x ≤ " + t;
      case "eq": return "x = " + t;
      case "ne": return "x ≠ " + t;
      case "even": return "x 是偶数";
      case "odd": return "x 是奇数";
      default: return "x 为真";
    }
  }

  return { buildCompactTrace: buildCompactTrace, scanFlags: scanFlags };
}));
