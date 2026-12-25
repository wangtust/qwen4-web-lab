/* ==========================================================================
   algorithms/lists.js —— 指针跳跃与链表排名（第 6 章）
   纯计算模块。
   算法：每轮同步执行  ptr[i] ← ptr[ptr[i]]，dist[i] ← dist[i] + dist[ptr[i]]
   （全部读旧值快照）。k 轮后 ptr 指向 2^k 之后的节点，dist 为走过的距离。
   当所有 ptr 为 −1（到达表尾）时，rank[i] = (n−1) − dist[i]。
   跨度 O(log n)，工作量 O(n log n) [S16]。
   另含「异步反例」：展示若读到了别线程本轮已更新的值，距离累计会出错——
   说明同步快照（snapshot）语义为什么重要。
   ========================================================================== */
(function (root, factory) {
  if (typeof module === "object" && typeof module.exports === "object") module.exports = factory();
  else { root.PCALG = root.PCALG || {}; root.PCALG.lists = factory(); }
}(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  function validateChain(next) {
    var n = next.length;
    if (n === 0) throw new Error("空链表：无需排名");
    var isTarget = new Array(n).fill(false);
    for (var i = 0; i < n; i++) {
      if (next[i] !== -1) {
        if (next[i] < 0 || next[i] >= n) throw new Error("next[" + i + "] 越界");
        if (isTarget[next[i]]) throw new Error("有两个节点指向同一位置：不是单链");
        isTarget[next[i]] = true;
      }
    }
    var head = -1;
    for (var h = 0; h < n; h++) if (!isTarget[h]) { head = h; break; }
    if (head < 0) throw new Error("存在环：链表排名要求无环单链");
    var seen = 0, cur = head;
    while (cur !== -1) { seen++; cur = next[cur]; if (seen > n) throw new Error("存在环"); }
    if (seen !== n) throw new Error("不是从 head 出发的单链（存在游离节点）");
    return head;
  }

  function buildListTrace(next) {
    var n = next.length;
    var head = validateChain(next);
    var steps = [];
    var meta = { n: n, head: head, rounds: 0, work: 0 };

    var ptr = next.slice();
    var dist = ptr.map(function (p) { return p === -1 ? 0 : 1; });

    steps.push({
      phase: "intro", codeLine: null,
      note: "问题：给链表 " + n + " 个节点排名（每个节点到表头 head = v" + head + " 的距离）。顺序做法走一遍 O(n)。并行做法「指针跳跃」：每个节点同时把指针指向「指针的指针」，距离同步累加——k 轮后指针跳过 2^k 个节点，log n 轮即达表尾。关键：每轮的所有读取必须基于本轮开始的旧值快照（同步语义），否则结果依赖执行顺序（见「异步反例」模式）。",
      data: { ptr: ptr.slice(), dist: dist.slice(), round: null, ops: [], rank: null, done: false }
    });

    var round = 0;
    while (ptr.some(function (p) { return p !== -1; })) {
      round++;
      /* 快照语义：先用旧值算出全部新值，再统一写入 */
      var ops = [];
      var newPtr = ptr.slice(), newDist = dist.slice();
      for (var i = 0; i < n; i++) {
        var p = ptr[i];
        if (p === -1) { ops.push({ i: i, oldPtr: -1, oldDist: dist[i], newPtr: -1, newDist: dist[i], active: false }); continue; }
        /* 同步快照语义：新指针 = 旧 ptr[旧 ptr[i]]；新距离 = 旧 dist[i] + 旧 dist[p] */
        var q = ptr[p];
        var np = q;
        var nd = dist[i] + dist[p];
        ops.push({ i: i, oldPtr: p, oldDist: dist[i], mid: p, newPtr: np, newDist: nd, active: true });
        newPtr[i] = np; newDist[i] = nd;
      }
      ptr = newPtr; dist = newDist;
      meta.work += n * 2;
      meta.rounds = round;
      var allDone = ptr.every(function (p) { return p === -1; });
      steps.push({
        phase: "round", codeLine: 3,
        note: "第 " + round + " 轮：每个活跃节点同时执行——新 ptr ← 旧 ptr[旧 ptr[i]]；新 dist ← 旧 dist[i] + 旧 dist[旧 ptr[i]]。全部读取使用本轮旧值（快照）。本轮后每个节点的指针跳过 2^" + round + " = " + Math.pow(2, round) + " 个位置。" + (allDone ? "所有指针已到达表尾（−1），算法结束。" : "仍有 " + ptr.filter(function (p) { return p !== -1; }).length + " 个节点的指针未到达表尾。"),
        data: { ptr: ptr.slice(), dist: dist.slice(), round: round, ops: ops, rank: null, done: allDone }
      });
    }

    var rank = dist.map(function (d) { return (n - 1) - d; });
    steps.push({
      phase: "result", codeLine: 6,
      note: "结束：所有 ptr = −1 时，dist[i] = 「i 到表尾的距离」，故 rank[i] = (n−1) − dist[i]。结果：head = v" + head + " 的排名为 " + rank[head] + "，全表 " + JSON.stringify(rank) + "。共用 " + meta.rounds + " 轮 = ⌈log₂ " + (n - 1) + "⌉（跨度），每轮 O(n) 工作量，总工作量 O(n log n)。链表排名是树上计算、连通分量等图算法的基础构件 [S16]。",
      data: { ptr: ptr.slice(), dist: dist.slice(), round: null, ops: [], rank: rank, done: true }
    });

    return { steps: steps, meta: meta };
  }

  /* 异步反例：固定脚本（链 0→1→2→3→null），展示读到「半新半旧」的值会算错距离 */
  function buildAsyncCounterexample() {
    var n = 4;
    var next = [1, 2, 3, -1];
    var steps = [];
    var ptr = next.slice();
    var dist = [1, 1, 1, 0];
    var actions = [];

    function push(desc, statePtr, stateDist, hl) {
      actions.push({ desc: desc, ptr: statePtr.slice(), dist: stateDist.slice(), hl: hl || [] });
    }

    push("初始：ptr = [1,2,3,−1]，dist = [1,1,1,0]（dist[i] = i 到 ptr[i] 的距离）", ptr, dist);
    /* 第 1 轮，对抗性交错：T0 读到 T1 更新前的 dist，却读到更新后的 ptr */
    push("T0 开始：读 ptr[0] = 1（旧值）", ptr, dist, ["t0"]);
    push("T0 继续：读 dist[1] = 1（旧值）——注意此时 T1 还没更新", ptr, dist, ["t0"]);
    ptr[1] = 3; dist[1] = 2;
    push("T1 完成本轮更新：ptr[1] ← ptr[2] = 3；dist[1] ← 1 + 1 = 2（合法：1→2→3 共 2 步）", ptr, dist, ["t1"]);
    push("T0 继续：读 ptr[1] = 3（T1 刚写的新值！）→ T0 的下一跳变成 3 而不是 2", ptr, dist, ["t0"]);
    ptr[0] = 3; dist[0] = 1 + 1;
    push("T0 写回：ptr[0] ← 3（刚读到的新值）；dist[0] ← 1 + 先前读到的旧 dist[1] = 2。错误产生：v0 到 v3 实际距离是 3，但 dist[0] 记成了 2——「指针」与「距离」不再描述同一段路径", ptr, dist, ["t0"]);
    /* 其余节点正常完成第 1 轮 */
    ptr[2] = -1; dist[2] = 1;
    push("T2 完成：ptr[2] ← ptr[3] = −1；dist[2] ← 1 + 0 = 1", ptr, dist, ["t2"]);
    /* 第 2 轮（正常同步）：所有指针到达表尾 */
    ptr = [-1, -1, -1, -1]; dist = [2, 2, 1, 0];
    push("第 2 轮（同步）：所有 ptr 到达 −1，算法结束。dist = [2, 2, 1, 0]", ptr, dist);
    var rank = dist.map(function (d) { return (n - 1) - d; });
    actions.push({
      desc: "最终排名 = (n−1) − dist = " + JSON.stringify(rank) + "。正确答案应为 [0,1,2,3]——v0 被算成第 1 名！原因：T0 的 dist 用了旧值、ptr 用了新值，「距离」与「指针」不再描述同一段路径。结论：并发轮次必须保证所有读发生在同一快照（或等价的线性化点），这就是同步语义/屏障的意义。",
      ptr: ptr, dist: dist, rank: rank, wrong: true
    });

    return {
      steps: actions.map(function (a, idx) {
        return {
          phase: a.wrong ? "result" : (idx === 0 ? "intro" : "action"), codeLine: null,
          note: a.desc,
          data: { ptr: a.ptr, dist: a.dist, rank: a.rank || null, wrong: !!a.wrong, stepNo: idx }
        };
      }),
      meta: { n: n, wrong: true, correctRank: [0, 1, 2, 3] }
    };
  }

  return { buildListTrace: buildListTrace, buildAsyncCounterexample: buildAsyncCounterexample, validateChain: validateChain };
}));
