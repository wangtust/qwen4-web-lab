/* ==========================================================================
   algorithms/scan.js —— 扫描（前缀和）算法逻辑（纯计算，无 DOM）
   实现：
     - serialExclusive / serialInclusive：顺序基线
     - hillisSteeleTrace：doubling 步长扫描（Hillis & Steele 1986 [S8]）
     - blellochTrace：上扫+下扫的工作高效扫描（Blelloch [S2 §4.1] 的数组原地版）
   约定：
     - 输入数组先补齐到 2 的幂 m，补齐值为单位元 ⊥（不影响前 n 个结果）。
     - 每一步（轮）内的所有读写基于上一轮的快照（同步语义）。
     - 运算 op 必须满足结合律；不要求交换律（concat 演示顺序敏感性）。
     - 工作量按「加法次数」计，复制/移动单独计数。
   兼容浏览器（window.PCALG.scan）与 Node（module.exports）。
   ========================================================================== */
(function (root, factory) {
  if (typeof module === "object" && typeof module.exports === "object") {
    module.exports = factory();
  } else {
    root.PCALG = root.PCALG || {};
    root.PCALG.scan = factory();
  }
}(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  var OPS = {
    add: { key: "add", name: "加法 ⊕ = +", ident: 0, f: function (a, b) { return a + b; }, commutative: true },
    concat: { key: "concat", name: "字符串连接 ⊕ = ∘", ident: "", f: function (a, b) { return String(a) + String(b); }, commutative: false }
  };

  function nextPow2(n) { var m = 1; while (m < n) m *= 2; return m; }

  function serialExclusive(x, op) {
    var r = [], acc = op.ident;
    for (var i = 0; i < x.length; i++) { r.push(acc); acc = op.f(acc, x[i]); }
    return r;
  }
  function serialInclusive(x, op) {
    var r = [], acc = op.ident;
    for (var i = 0; i < x.length; i++) { acc = op.f(acc, x[i]); r.push(acc); }
    return r;
  }

  function pad(x, m, op) {
    var p = x.slice();
    while (p.length < m) p.push(op.ident);
    return p;
  }

  /* ---------------- Hillis–Steele（包容式，doubling 步长） ----------------
     轮 d（d = 0..J−1）：对一切 i ≥ 2^d：x[i] ← x[i − 2^d] ⊕ x[i]（旧值快照）。
     轮数 J = log2 m；每轮加法次数 m − 2^d；总加法 Σ(m − 2^d) = m·J − (m − 1)。
     跨度 = J 轮。排他式由包容式左移一位得到（末位补总和）。            */
  function hillisSteeleTrace(x, opts) {
    opts = opts || {};
    var op = OPS[opts.op || "add"] || OPS.add;
    var n = x.length;
    var steps = [];
    var meta = { n: n, m: nextPow2(Math.max(n, 1)), J: 0, padded: false, workAdd: 0, workCopy: 0, span: 0, serialWork: Math.max(n - 1, 0) };

    if (n === 0) {
      steps.push({ phase: "empty", codeLine: null, note: "空输入：扫描结果为空数组，工作量 0。", data: { x: [], x0: [], ops: [], reads: [], writes: [], changed: [] } });
      meta.span = 0;
      return { steps: steps, meta: meta, op: op };
    }

    var m = meta.m;
    meta.J = Math.round(Math.log2(m));
    var x0 = pad(x, m, op);
    meta.padded = m > n;

    steps.push({
      phase: "init", codeLine: 1,
      note: "输入长度 n = " + n + (meta.padded ? "，不是 2 的幂：先补齐到 m = " + m + "，补齐位置填单位元 ⊥ = " + JSON.stringify(op.ident) + "。⊥ 是单位元，因此补齐不会改变前 " + n + " 个结果，只影响补齐位置自身的值。" : "，恰为 2 的幂（m = " + m + "），无需补齐。") + " 算法：Hillis–Steele，共 J = log₂" + m + " = " + meta.J + " 轮，每轮所有位置同时更新。",
      data: { x: x0.slice(), x0: x0.slice(), round: null, stride: null, ops: [], reads: [], writes: [], changed: [], excl: null, incl: null }
    });

    var cur = x0.slice();
    for (var d = 0; d < meta.J; d++) {
      var s = Math.pow(2, d);
      var ops = [], reads = [], writes = [], changed = [];
      for (var i = s; i < m; i++) {
        var a = cur[i - s], b = cur[i];
        var nv = op.f(a, b);
        ops.push({ i: i, j: i - s, oldA: a, oldB: b, result: nv });
        reads.push(i - s, i);
        writes.push(i);
        changed.push(i);
      }
      /* 关键：轮内所有写入必须基于本轮开始前的旧值快照（同步语义） */
      ops.forEach(function (o) { cur[o.i] = o.result; });
      meta.workAdd += ops.length;
      meta.span = d + 1;
      steps.push({
        phase: "round", codeLine: 3,
        note: "第 " + (d + 1) + " 轮（步长 2^" + d + " = " + s + "）：每个位置 i ≥ " + s + " 同时执行 x[i] ← x[i − " + s + "] ⊕ x[i]，读取两个旧值、写入一个新值；位置 i < " + s + " 保持不变。本轮 " + ops.length + " 次加法（m − 2^" + d + " = " + m + " − " + s + "）。轮末每个位置持有向左最多 2^" + (d + 1) + " 个元素的和。",
        data: { x: cur.slice(), x0: x0.slice(), round: d, stride: s, ops: ops, reads: dedupe(reads), writes: dedupe(writes), changed: changed, excl: null, incl: null }
      });
    }

    /* 排他式：包容式左移一位 */
    var incl = cur.slice();
    var excl = [op.ident].concat(incl.slice(0, m - 1));
    meta.workCopy += m;
    steps.push({
      phase: "result", codeLine: 5,
      note: "完成：包容式结果 = 各轮后的数组（含自身的前缀和）。排他式 = 包容式整体右移一位、首位补 ⊥（即 excl[i] = incl[i−1]，excl[0] = ⊥）。本例前 " + n + " 个：排他式 " + JSON.stringify(excl.slice(0, n)) + "，包容式 " + JSON.stringify(incl.slice(0, n)) + "。工作量：加法 " + meta.workAdd + " 次 = m·J − (m − 1)；跨度 " + meta.span + " 轮。对照顺序基线只需 " + meta.serialWork + " 次加法——Hillis–Steele 多做了约 log 倍的工作，换来 log 轮跨度。",
      data: { x: cur.slice(), x0: x0.slice(), round: null, stride: null, ops: [], reads: [], writes: [], changed: [], excl: excl.slice(), incl: incl.slice() }
    });
    return { steps: steps, meta: meta, op: op };
  }

  /* ---------------- Blelloch（上扫 + 下扫，工作高效） ----------------
     原地数组布局（ Leaves 在 x[0..m−1]，内部节点值覆写槽位）：
     上扫 j = 0..J−1：对每个块 [i, i+2^{j+1})：L = i+2^j−1，R = i+2^{j+1}−1，
        x[R] ← x[L] ⊕ x[R]（旧值）。共 m−1 次加法，J 轮。
     下扫：先 x[m−1] ← ⊥；再 j = J−1..0：对每个块：
        t ← x[L]；x[L] ← x[R]；x[R] ← x[R] ⊕ t（全部读旧值）。共 m−1 次加法，J 轮。
     结束后叶子 = 排他式扫描。包容式 incl[i] = excl[i+1]（末位 = 总和）。
     总加法 2m−2（不含复制）。跨度 2J 轮。                              */
  function blellochTrace(x, opts) {
    opts = opts || {};
    var op = OPS[opts.op || "add"] || OPS.add;
    var n = x.length;
    var steps = [];
    var meta = { n: n, m: nextPow2(Math.max(n, 1)), J: 0, padded: false, workAdd: 0, workCopy: 0, span: 0, serialWork: Math.max(n - 1, 0), total: null };

    if (n === 0) {
      steps.push({ phase: "empty", codeLine: null, note: "空输入：扫描结果为空数组，工作量 0。", data: { x: [], x0: [], ops: [], reads: [], writes: [], changed: [], excl: null, incl: null, phaseLabel: "空" } });
      return { steps: steps, meta: meta, op: op };
    }

    var m = meta.m;
    meta.J = Math.round(Math.log2(m));
    var x0 = pad(x, m, op);
    meta.padded = m > n;
    var cur = x0.slice();

    steps.push({
      phase: "init", codeLine: 1,
      note: "输入 n = " + n + (meta.padded ? "，补齐到 m = " + m + "（⊥ = " + JSON.stringify(op.ident) + "）。" : "（m = " + n + "，无需补齐）。") + " Blelloch 扫描分两个阶段：上扫（up-sweep，自底向上求子树和）与下扫（down-sweep，自顶向下分发前缀）。每轮内所有块同时更新（读旧值、写新值）。总加法只需 2m − 2 次——与顺序基线同阶（工作高效），且不要求运算可交换。",
      data: { x: cur.slice(), x0: x0.slice(), round: null, ops: [], reads: [], writes: [], changed: [], excl: null, incl: null, phaseLabel: "初始" }
    });

    if (m === 1) {
      /* 单元素特例：排他式 = [⊥]，包容式 = [x0] */
      meta.total = cur[0];
      meta.workAdd = 0; meta.span = 0;
      steps.push({
        phase: "result", codeLine: 8,
        note: "单元素特例：树只有一个叶子，上扫/下扫均无操作。排他式 = [⊥]，包容式 = [x₀]，总和 = x₀。加法 0 次。",
        data: { x: cur.slice(), x0: x0.slice(), round: null, ops: [], reads: [], writes: [], changed: [], excl: [op.ident], incl: [cur[0]], phaseLabel: "结果" }
      });
      return { steps: steps, meta: meta, op: op };
    }

    /* 上扫 */
    for (var j = 0; j < meta.J; j++) {
      var step = Math.pow(2, j + 1);
      var ops = [], reads = [], writes = [];
      for (var i = 0; i + step <= m; i += step) {
        var L = i + Math.pow(2, j) - 1, R = i + step - 1;
        var a = cur[L], b = cur[R];
        var nv = op.f(a, b);
        ops.push({ i: i, L: L, R: R, oldL: a, oldR: b, result: nv });
        reads.push(L, R); writes.push(R);
      }
      ops.forEach(function (o) { cur[o.R] = o.result; });
      meta.workAdd += ops.length;
      meta.span++;
      steps.push({
        phase: "up", codeLine: 3,
        note: "上扫第 " + (j + 1) + " / " + meta.J + " 轮（块大小 2^" + (j + 1) + "）：每个块 [i, i+" + step + ") 中，右半的最后一个位置 R ← 左半最后位置 L ⊕ R。即「子树和 = 左子树和 + 右子树和」。本轮 " + ops.length + " 次加法。上扫结束后，x[" + (m - 1) + "] = 全部 " + m + " 个元素的和。",
        data: { x: cur.slice(), x0: x0.slice(), round: j, ops: ops, reads: dedupe(reads), writes: dedupe(writes), changed: ops.map(function (o) { return o.R; }), excl: null, incl: null, phaseLabel: "上扫 " + (j + 1) + "/" + meta.J }
      });
    }
    meta.total = cur[m - 1];

    /* 下扫准备：根置单位元 */
    cur[m - 1] = op.ident;
    meta.workCopy += 1;
    steps.push({
      phase: "reset", codeLine: 6,
      note: "下扫开始：把根位置 x[" + (m - 1) + "] 重置为单位元 ⊥（总和 " + JSON.stringify(meta.total) + " 已另存）。不变式：下扫过程中，每个位置保存「其子树左侧所有元素之和」；根左侧没有元素，故为 ⊥。",
      data: { x: cur.slice(), x0: x0.slice(), round: null, ops: [], reads: [], writes: [m - 1], changed: [m - 1], excl: null, incl: null, phaseLabel: "下扫准备" }
    });

    /* 下扫 */
    for (var j2 = meta.J - 1; j2 >= 0; j2--) {
      var step2 = Math.pow(2, j2 + 1);
      var ops2 = [], reads2 = [], writes2 = [];
      var tmp = [];
      for (var i2 = 0; i2 + step2 <= m; i2 += step2) {
        var L2 = i2 + Math.pow(2, j2) - 1, R2 = i2 + step2 - 1;
        var oldL = cur[L2], oldR = cur[R2];
        tmp.push({ L: L2, R: R2, newL: oldR, newR: op.f(oldR, oldL) });
        ops2.push({ i: i2, L: L2, R: R2, oldL: oldL, oldR: oldR, t: oldL, result: op.f(oldR, oldL) });
        reads2.push(L2, R2); writes2.push(L2, R2);
      }
      tmp.forEach(function (o) { cur[o.L] = o.newL; cur[o.R] = o.newR; });
      meta.workAdd += tmp.length;
      meta.workCopy += tmp.length; /* 每个块一次复制（x[L] ← x[R]） */
      meta.span++;
      var level = meta.J - 1 - j2;
      steps.push({
        phase: "down", codeLine: 8,
        note: "下扫第 " + (level + 1) + " / " + meta.J + " 轮（块大小 2^" + step2 + "）：每个块同时执行——t ← x[L]（暂存左子树和）；x[L] ← x[R]（左子树继承父辈前缀）；x[R] ← x[R] ⊕ t（右子树继承「父辈前缀 + 左子树和」）。三个动作都读上一轮的旧值。本轮 " + tmp.length + " 次加法、" + tmp.length + " 次复制。越往下的轮次，位置保存的「左侧和」越接近最终答案。",
        data: { x: cur.slice(), x0: x0.slice(), round: j2, ops: ops2, reads: dedupe(reads2), writes: dedupe(writes2), changed: dedupe(writes2), excl: null, incl: null, phaseLabel: "下扫 " + (level + 1) + "/" + meta.J }
      });
    }

    var excl = cur.slice();
    var incl = excl.slice(1); incl.push(meta.total);
    meta.workCopy += m;
    steps.push({
      phase: "result", codeLine: 10,
      note: "完成：叶子位置 = 排他式扫描。验证前 " + Math.min(n, m) + " 个：排他式 " + JSON.stringify(excl.slice(0, n)) + "。包容式由排他式左移一位得到：incl[i] = excl[i+1]，末位 incl[m−1] = 总和 " + JSON.stringify(meta.total) + "；前 " + n + " 个为 " + JSON.stringify(incl.slice(0, n)) + "。工作量：加法 2m − 2 = " + meta.workAdd + " 次（上扫 m−1，下扫 m−1），另有复制/移位若干；跨度 2J = " + meta.span + " 轮。与 Hillis–Steele 相比：跨度多一轮常数，工作量从 ~m·log m 降到 2m。",
      data: { x: cur.slice(), x0: x0.slice(), round: null, ops: [], reads: [], writes: [], changed: [], excl: excl.slice(), incl: incl.slice(), phaseLabel: "结果" }
    });
    return { steps: steps, meta: meta, op: op };
  }

  /* 供压缩/划分复用：对 0/1 标志做排他扫描（Blelloch，返回轮次步骤与结果） */
  function exclusiveScanRounds(x, opts) {
    var tr = blellochTrace(x, opts);
    var last = tr.steps[tr.steps.length - 1];
    return { steps: tr.steps, meta: tr.meta, result: last.data.excl || [] };
  }

  function dedupe(a) {
    var seen = {}, out = [];
    a.forEach(function (v) { if (!seen[v]) { seen[v] = 1; out.push(v); } });
    return out;
  }

  return {
    OPS: OPS,
    nextPow2: nextPow2,
    serialExclusive: serialExclusive,
    serialInclusive: serialInclusive,
    hillisSteeleTrace: hillisSteeleTrace,
    blellochTrace: blellochTrace,
    exclusiveScanRounds: exclusiveScanRounds
  };
}));
