/* ==========================================================================
   algorithms/matmul.js —— 分块矩阵乘法的通信成本模型（第 8 章）
   纯计算模块。成本模型（教学用，假设在图解中明示）：
     - n×n 矩阵，块大小 b×b（b 取 2 的幂，b ≤ n）；p 个处理器，
       每个处理器拥有 C 的连续若干「块行」。
     - 对每个 k-块轮：处理器为自己的每一块行读 1 个 A 块 (i,k)
       （缓存复用：同一 (i,k) 块被该行所有 j 复用），并流式读取
       B 的块行 (k, ·) 全部 nb 个块。
     - 每次块读取 = 1 条消息（固定延迟 α）+ b² 个元素（带宽 β）；
       每个 b×b×b 块乘 = b³ 次乘加（计算速率 r）。
     - T ≈ msgs·α + elems·β + MACs/r。α、β、r 的相对大小依机器而定 [S5, S6]。
   对照两种策略：
     - 「缓存复用」（上述）：A 块读一次复用 nb 次；
     - 「无复用朴素」：每个 (i,j,k) 都重读 A[i,k] 与 B[k,j]。
   ========================================================================== */
(function (root, factory) {
  if (typeof module === "object" && typeof module.exports === "object") module.exports = factory();
  else { root.PCALG = root.PCALG || {}; root.PCALG.matmul = factory(); }
}(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  function validConfigs(n) {
    var bs = [1, 2, 4, 8].filter(function (b) { return b <= n && n % b === 0; });
    var ps = [1, 2, 4, 8].filter(function (p) { return p <= (n / Math.min.apply(null, bs)); });
    return { bs: bs, ps: ps };
  }

  function costModel(n, b, p) {
    var nb = n / b;
    /* 缓存复用策略：每 (q,k) 读 r_q 个 A 块（各复用 nb 次）+ nb 个 B 块；Σ_q r_q = nb */
    var msgsReuse = 0;
    for (var k2 = 0; k2 < nb; k2++) {
      msgsReuse += nb /* A 块 */ + p * nb /* B 块：每处理器读整行 */;
    }
    var elemsReuse = msgsReuse * b * b;
    /* 无复用朴素策略：每 (q,k,i,j) 重读 A[i,k] 与 B[k,j] → 每轮 2·nb² 块 */
    var msgsNaive = 2 * nb * nb * nb;
    var elemsNaive = msgsNaive * b * b;
    var macs = n * n * n;
    return {
      b: b, p: p, nb: nb,
      msgsReuse: msgsReuse, elemsReuse: elemsReuse,
      msgsNaive: msgsNaive, elemsNaive: elemsNaive,
      macs: macs,
      intensityReuse: macs / elemsReuse
    };
  }

  function buildMatmulTrace(n, b, p) {
    if (n % b !== 0) throw new Error("块大小须整除 n");
    var nb = n / b;
    if (nb % p !== 0) throw new Error("块行数须被处理器数整除（调整 b 或 p）");
    var rowsPerProc = nb / p;
    var steps = [];
    var msgs = 0, elems = 0, macs = 0;
    var aReads = 0, aReuses = 0;

    /* 处理器 → 块行分配 */
    var owner = [];
    for (var q = 0; q < p; q++) owner.push({ q: q, rows: [] });
    for (var r = 0; r < nb; r++) owner[Math.floor(r / rowsPerProc)].rows.push(r);

    steps.push({
      phase: "intro", codeLine: null,
      note: "分块矩阵乘 C += A·B：n = " + n + "，块 b = " + b + "（每边 " + nb + " 块），p = " + p + " 个处理器。分配：P0 拥有块行 " + JSON.stringify(owner[0].rows) + (p > 1 ? "，P1 拥有 " + JSON.stringify(owner[1].rows) : "") + (p > 2 ? " …" : "") + "。模型假设（明示）：① 每个块读取 = 1 条消息（延迟 α）+ b² 个元素（带宽 β）；② 处理器缓存可放下 1 个 A 块——同一 (i,k) 块对该块行的所有 j 复用，只读一次；③ B 的块行 (k,·) 无法跨处理器共享，每处理器各读一份；④ 计算速率 r 次乘加/单位时间。下面逐 k-块轮追踪块读取、复用与计算量。",
      data: { k: null, nb: nb, b: b, p: p, owner: owner, perProc: [], msgs: 0, elems: 0, macs: 0 }
    });

    for (var k = 0; k < nb; k++) {
      var perProc = [];
      var roundMsgs = 0, roundElems = 0, roundMacs = 0;
      owner.forEach(function (o) {
        var aBlocks = o.rows.map(function (i) { return [i, k]; });
        var bBlocks = [];
        for (var j = 0; j < nb; j++) bBlocks.push([k, j]);
        var m = aBlocks.length + bBlocks.length;
        var e = m * b * b;
        var mc = o.rows.length * nb * b * b * b;
        roundMsgs += m; roundElems += e; roundMacs += mc;
        perProc.push({ q: o.q, rows: o.rows, aBlocks: aBlocks, bBlocks: bBlocks, msgs: m, elems: e, macs: mc, reused: o.rows.length * (nb - 1) });
      });
      msgs += roundMsgs; elems += roundElems; macs += roundMacs;
      aReads += nb; /* 每轮：Σ_q r_q = nb 个 A 块（行内复用 nb 次 → 省下 nb·(nb−1) 次读） */
      aReuses += nb * (nb - 1);
      steps.push({
        phase: "round", codeLine: 3,
        note: "k-块轮 " + (k + 1) + " / " + nb + "（B 的块行 k）：各处理器读 A 块列 (·," + k + ") 中自己的行块（缓存复用：" + perProc.map(function (x) { return "P" + x.q + " 读 " + x.aBlocks.length + " 块、复用 " + x.reused + " 次"; }).join("，") + "），并流式读取 B 块行 (" + k + ",·) 共 " + nb + " 块。本轮消息 " + roundMsgs + " 条、元素 " + roundElems + " 个、乘加 " + roundMacs + " 次。累计：消息 " + msgs + "、元素 " + elems + "、乘加 " + macs + " / " + (n * n * n) + "。",
        data: { k: k, nb: nb, b: b, p: p, owner: owner, perProc: perProc, msgs: msgs, elems: elems, macs: macs, total: n * n * n }
      });
    }

    var configs = [1, 2, 4, 8].filter(function (bb) { return bb <= n && n % bb === 0; }).map(function (bb) { return costModel(n, bb, p); });
    steps.push({
      phase: "summary", codeLine: null,
      note: "成本汇总（b = " + b + "）：消息 " + msgs + " 条、元素读取 " + elems + "、乘加 " + macs + "。A 块缓存复用省下 " + aReuses + " 次块读取（朴素无复用时 A 流量为 n³/b 量级）。下表对比不同 b（同一 p = " + p + "）：b 越大 → 消息越少（延迟 α 受益），元素总量不变（本模型中带宽 β 由 B 块行主导）；b 太小 → 消息爆炸；b 太大 → 负载均衡与缓存容量吃紧。真实机器上 α、β、缓存层级各不相同，须实测校准 [S5, S6]。理论步数（PRAM 跨度）与这里的真实通信成本是两回事——第 8 章的主线。",
      data: { k: nb, nb: nb, b: b, p: p, owner: owner, perProc: [], msgs: msgs, elems: elems, macs: macs, total: n * n * n, summary: true, configs: configs, aReads: aReads, aReuses: aReuses }
    });

    return { steps: steps, meta: { n: n, b: b, p: p, nb: nb, msgs: msgs, elems: elems, macs: macs, configs: configs } };
  }

  return { buildMatmulTrace: buildMatmulTrace, costModel: costModel, validConfigs: validConfigs };
}));
