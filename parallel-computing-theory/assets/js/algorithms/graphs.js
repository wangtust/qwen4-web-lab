/* ==========================================================================
   algorithms/graphs.js —— BFS、连通分量、随机化极大独立集（第 6 章）
   纯计算模块。
   1) buildBFSTrace：分层同步 BFS。前沿扩展 + test-and-set 去重；
      显示同轮「重复发现」（两个前沿节点提议同一邻居）与消解过程。
      复杂度：O(m) 工作、O(diam·log n) 深度 [S2 §6.2]。
   2) buildCCTrace：hook-and-compress（Shiloach–Vishkin 思想的教学化简 [S18]）。
      每轮：hook（每条边提议把较大根挂到较小根，快照根、冲突取最小）
      + compress（指针跳跃压缩，直到每节点直连根）。
      教学版 O(log² n) 跨度；现代线性工作算法见 [S21]。
   3) buildMISTrace：Luby 随机化 MIS [S12, S2 §6.6]。
      每轮：活跃顶点抽随机优先级 → 局部最小者入选（冲突消解：被更高优先级
      邻居阻挡）→ 移除入选点及其邻居。固定种子可复现。
      定理 6.2：每轮期望移除至少一半边 → w.h.p. O(log m) 轮。
   ========================================================================== */
(function (root, factory) {
  if (typeof module === "object" && typeof module.exports === "object") module.exports = factory();
  else { root.PCALG = root.PCALG || {}; root.PCALG.graphs = factory(); }
}(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  function mulberry32(seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function adjacency(n, edges) {
    var adj = Array.from({ length: n }, function () { return []; });
    edges.forEach(function (e) { adj[e[0]].push(e[1]); adj[e[1]].push(e[0]); });
    adj.forEach(function (l) { l.sort(function (a, b) { return a - b; }); });
    return adj;
  }

  /* ================= 1) 分层 BFS ================= */
  function buildBFSTrace(n, edges, start) {
    if (start < 0 || start >= n) throw new Error("起点越界");
    var adj = adjacency(n, edges);
    var steps = [];
    var visited = new Array(n).fill(false);
    var dist = new Array(n).fill(-1);
    var parent = new Array(n).fill(-1);
    visited[start] = true; dist[start] = 0;
    var frontier = [start];
    var round = 0;
    var totalDiscovered = 1;
    var totalCollisions = 0;

    steps.push({
      phase: "intro", codeLine: null,
      note: "分层同步 BFS：从 v" + start + " 出发，每轮把整个前沿（当前层）同时向外扩展一步。去重靠 test-and-set：邻居第一次被某前沿节点「认领」时才入树；同轮多个节点提议同一邻居时，先认领者胜、其余看到「已访问」而放弃——这就是重复发现与消解。复杂度：工作 O(m)、深度 O(diam(G))·O(log n)（每轮的认领与去重可用扫描/原子操作并行完成）[S2 §6.2]。",
      data: { round: 0, frontier: frontier.slice(), discovered: [], collisions: [], visited: visited.slice(), dist: dist.slice(), parent: parent.slice() }
    });

    while (frontier.length > 0) {
      round++;
      var discovered = [], collisions = [], claimedThisRound = {};
      var next = [];
      frontier.forEach(function (u) {
        adj[u].forEach(function (v) {
          if (visited[v]) {
            /* 之前轮次已访问：正常情况，不算竞争 */
            return;
          }
          if (claimedThisRound[v]) {
            /* 同轮重复发现：test-and-set 竞争 */
            collisions.push({ v: v, proposer: u, winner: claimedThisRound[v] });
            totalCollisions++;
            return;
          }
          /* test-and-set 成功：认领 */
          claimedThisRound[v] = u;
          visited[v] = true;
          dist[v] = round;
          parent[v] = u;
          discovered.push({ v: v, from: u });
          next.push(v);
          totalDiscovered++;
        });
      });
      steps.push({
        phase: "round", codeLine: 4,
        note: "第 " + round + " 轮：前沿 {" + frontier.join(", ") + "} 向外扩展。新访问 " + discovered.length + " 个" + (discovered.length ? "（" + discovered.map(function (d) { return "v" + d.v + " ← v" + d.from; }).join("，") + "）" : "") + (collisions.length ? "；同轮重复发现 " + collisions.length + " 次：" + collisions.map(function (c) { return "v" + c.v + " 被 v" + c.proposer + " 和 v" + c.winner + " 同时提议，v" + c.winner + " 先认领"; }).join("；") : "；无重复发现") + "。" + (next.length ? "新前沿 = {" + next.join(", ") + "}。" : "前沿已空。"),
        data: { round: round, frontier: frontier.slice(), nextFrontier: next.slice(), discovered: discovered, collisions: collisions, visited: visited.slice(), dist: dist.slice(), parent: parent.slice() }
      });
      frontier = next;
    }

    var reached = dist.filter(function (d) { return d >= 0; }).length;
    var ecc = Math.max.apply(null, dist.map(function (d, i) { return d >= 0 ? d : 0; }));
    steps.push({
      phase: "summary", codeLine: null,
      note: "BFS 完成：从 v" + start + " 可达 " + reached + " / " + n + " 个顶点，层数（离心率）= " + ecc + "，即同步 BFS 需要 " + ecc + " 轮——轮数由图的直径决定，而不是由边数决定。对照：路径图从端点出发要 n−1 轮，星形图从中心出发只要 1 轮（试试切换预设）。累计重复发现 " + totalCollisions + " 次（去重正确性的关键场景）。注意：一般图上用 polylog 深度构造 BFS 树仍是未解问题 [S2 §6.3]；实用系统用 work-stealing 遍历代替同步层 [S7 语境]。",
      data: { round: round, frontier: [], discovered: [], collisions: [], visited: visited.slice(), dist: dist.slice(), parent: parent.slice(), summary: { reached: reached, ecc: ecc, collisions: totalCollisions } }
    });

    return { steps: steps, meta: { n: n, adj: adj, start: start, rounds: round, dist: dist, parent: parent, ecc: ecc } };
  }

  /* ================= 2) 连通分量 hook-and-compress ================= */
  function buildCCTrace(n, edges) {
    var parent = [];
    for (var i = 0; i < n; i++) parent.push(i);
    function findRoot(x) { while (parent[x] !== x) x = parent[x]; return x; }

    var steps = [];
    var outer = 0;
    var totalHookRounds = 0, totalCompressRounds = 0;

    steps.push({
      phase: "intro", codeLine: null,
      note: "连通分量（无向图，hook-and-compress，Shiloach–Vishkin 思想 [S18]）。初始每个顶点自成一营（parent[i] = i）。每轮两步：① hook——并行检查每条边，若两端根不同，提议把较大的根挂到较小的根下（快照根值；同一根被多个提议挂接时取最小者，保证无环）；② compress——指针跳跃，把树压扁到每个节点直连根。重复直到一轮 hook 无任何合并。教学版总跨度 O(log² n)；工作高效版本见 [S21]。",
      data: { outer: 0, phase: "init", parent: parent.slice(), merges: [], compressRounds: [], roots: parent.slice() }
    });

    for (;;) {
      outer++;
      /* --- hook --- */
      var snapshots = [];
      for (var s = 0; s < n; s++) snapshots.push(findRoot(s));
      var proposals = {}; /* maxRoot -> minRoot 候选集合 */
      var edgeInfo = [];
      edges.forEach(function (e, ei) {
        var ru = snapshots[e[0]], rv = snapshots[e[1]];
        if (ru === rv) { edgeInfo.push({ e: e, ru: ru, rv: rv, same: true }); return; }
        var hi = Math.max(ru, rv), lo = Math.min(ru, rv);
        edgeInfo.push({ e: e, ru: ru, rv: rv, same: false, hi: hi, lo: lo });
        if (!proposals[hi] || lo < proposals[hi]) proposals[hi] = lo;
      });
      var merges = [];
      Object.keys(proposals).forEach(function (k) {
        var hi = Number(k), lo = proposals[k];
        parent[hi] = lo;
        merges.push({ a: hi, b: lo });
      });
      totalHookRounds++;
      steps.push({
        phase: "hook", codeLine: 2,
        note: "第 " + outer + " 轮 · hook：并行检查 " + edges.length + " 条边。" +
          (merges.length
            ? "发现 " + merges.length + " 处跨分量边，合并：" + merges.map(function (m) { return "根 v" + m.a + " 挂到根 v" + m.b + " 下"; }).join("；") + "（同一根被多方提议时取最小根，避免环）。"
            : "每条边的两端都已在同一分量——没有可合并的边。") +
          (Object.keys(proposals).length && merges.length < Object.keys(proposals).length ? " 被消解的冲突提议：" + (Object.keys(proposals).length - merges.length) + " 个。" : ""),
        data: { outer: outer, phase: "hook", parent: parent.slice(), merges: merges, edgeInfo: edgeInfo, compressRounds: [] }
      });
      if (merges.length === 0) break;

      /* --- compress：指针跳跃 --- */
      var compressRounds = [];
      var jumped = true;
      var cj = 0;
      while (jumped) {
        cj++;
        var oldP = parent.slice();
        jumped = false;
        for (var v = 0; v < n; v++) {
          if (parent[v] !== v && parent[parent[v]] !== parent[v]) {
            parent[v] = parent[parent[v]];
            jumped = true;
          }
        }
        totalCompressRounds++;
        compressRounds.push({ j: cj, oldParent: oldP, newParent: parent.slice(), changed: jumped });
        steps.push({
          phase: "compress", codeLine: 4,
          note: "第 " + outer + " 轮 · compress 第 " + cj + " 跳：每个节点同时执行 parent[v] ← parent[parent[v]]（读旧值快照）。" + (jumped ? "仍有节点未直连根，继续压缩。" : "所有节点已直连根（树高 1），压缩完成。"),
          data: { outer: outer, phase: "compress", parent: parent.slice(), merges: merges, edgeInfo: edgeInfo, compressRounds: compressRounds.slice(), cj: cj, oldParent: oldP }
        });
        if (cj > 20) break; /* 防御：理论上 log n 轮内完成 */
      }
    }

    var roots = [];
    for (var r = 0; r < n; r++) roots.push(findRoot(r));
    var comps = {};
    roots.forEach(function (rt, v) { (comps[rt] = comps[rt] || []).push(v); });
    var compList = Object.keys(comps).map(function (k) { return comps[k]; });

    steps.push({
      phase: "result", codeLine: null,
      note: "稳定：第 " + outer + " 轮 hook 无合并，算法结束。连通分量 " + compList.length + " 个：" + compList.map(function (c, idx) { return "C" + (idx + 1) + " = {" + c.join(",") + "}"; }).join("，") + "。共用 hook " + totalHookRounds + " 轮、compress " + totalCompressRounds + " 跳。每节点 label = 根编号，最后按 label 分组即得所有分量。教学版复杂度 O(log² n) 跨度；「线性工作 + 低深度」的实用算法是近年活跃方向 [S21]。",
      data: { outer: outer, phase: "result", parent: parent.slice(), merges: [], edgeInfo: [], compressRounds: [], roots: roots, comps: compList }
    });

    return { steps: steps, meta: { n: n, comps: compList, roots: roots, hookRounds: totalHookRounds, compressRounds: totalCompressRounds } };
  }

  /* ================= 3) 随机化 MIS（Luby） ================= */
  function buildMISTrace(n, edges, seed) {
    var adj = adjacency(n, edges);
    var rand = mulberry32(seed >>> 0);
    var active = new Array(n).fill(true);
    var mis = [];
    var steps = [];
    var round = 0;

    steps.push({
      phase: "intro", codeLine: null,
      note: "随机化极大独立集（Luby 算法 [S12]，整理见 [S2 §6.6]）。每轮：① 每个活跃顶点独立抽取随机优先级 ρ；② 「局部最小」的顶点入选——它的所有活跃邻居优先级都比它大（这就是冲突消解：两点相邻时优先级大者被小者「否决」，故入选集必独立）；③ 移除入选顶点及其全部活跃邻居。重复直到没有活跃顶点。种子 = " + seed + "（固定种子 → 完全可复现）。极大性由归纳保证：每个被移除的顶点或已入选、或与入选点相邻。",
      data: { round: 0, active: active.slice(), rho: null, selected: [], blocked: [], removed: [], mis: mis.slice() }
    });

    while (active.some(Boolean)) {
      round++;
      /* ① 优先级 */
      var rho = new Array(n).fill(null);
      for (var v = 0; v < n; v++) if (active[v]) rho[v] = Math.floor(rand() * 4294967296);
      steps.push({
        phase: "priority", codeLine: 2,
        note: "第 " + round + " 轮 · 抽优先级：每个活跃顶点独立抽取 32 位随机数 ρ（显示为十进制）。活跃顶点 " + active.filter(Boolean).length + " 个。并行抽取，互不依赖。",
        data: { round: round, active: active.slice(), rho: rho.slice(), selected: [], blocked: [], removed: [], mis: mis.slice(), stage: "priority" }
      });
      /* ② 局部最小选择 */
      var selected = [], blocked = [];
      for (var v2 = 0; v2 < n; v2++) {
        if (!active[v2]) continue;
        var blocker = null;
        for (var k = 0; k < adj[v2].length; k++) {
          var u = adj[v2][k];
          if (!active[u]) continue;
          if (rho[u] < rho[v2] || (rho[u] === rho[v2] && u < v2)) { blocker = u; break; }
        }
        if (blocker === null) selected.push(v2);
        else blocked.push({ v: v2, blocker: blocker });
      }
      steps.push({
        phase: "select", codeLine: 3,
        note: "第 " + round + " 轮 · 冲突消解与选择：局部最小者入选 I = {" + selected.join(", ") + "}（共 " + selected.length + " 个）。被阻挡的顶点：" + (blocked.length ? blocked.map(function (b) { return "v" + b.v + " 被 v" + b.blocker + "（ρ 更小）否决"; }).join("；") : "无") + "。相邻两点不可能同时局部最小 → I 一定是独立集。选择本身完全并行（每个顶点只看自己的邻居）。",
        data: { round: round, active: active.slice(), rho: rho.slice(), selected: selected.slice(), blocked: blocked.slice(), removed: [], mis: mis.slice(), stage: "select" }
      });
      /* ③ 移除 */
      var removedSet = {};
      selected.forEach(function (x) { removedSet[x] = "selected"; mis.push(x); });
      selected.forEach(function (x) {
        adj[x].forEach(function (u) { if (active[u] && !removedSet[u]) removedSet[u] = "neighbor"; });
      });
      var removed = Object.keys(removedSet).map(Number).sort(function (a, b) { return a - b; });
      removed.forEach(function (x) { active[x] = false; });
      steps.push({
        phase: "remove", codeLine: 5,
        note: "第 " + round + " 轮 · 收缩：移除 I ∪ N(I) 共 " + removed.length + " 个顶点（入选 " + selected.length + " 个 + 其活跃邻居 " + (removed.length - selected.length) + " 个）。剩余活跃 " + active.filter(Boolean).length + " 个。理论：每轮期望移除至少一半的边（定理 6.2 [S2]），因此期望 O(log m) 轮结束（w.h.p.）；每轮工作量 O(n + m)、跨度 O(log n)。注意保留的顶点比例可能高于 1/2——边的减少快于顶点。",
        data: { round: round, active: active.slice(), rho: rho.slice(), selected: selected.slice(), blocked: blocked.slice(), removed: removed, removedSet: removedSet, mis: mis.slice(), stage: "remove" }
      });
      if (round > 64) break; /* 防御 */
    }

    /* 验证 */
    var inMis = {};
    mis.forEach(function (v) { inMis[v] = true; });
    var indepOk = edges.every(function (e) { return !(inMis[e[0]] && inMis[e[1]]); });
    var maximalOk = true;
    for (var v3 = 0; v3 < n; v3++) {
      if (inMis[v3]) continue;
      var hasNeighbor = adj[v3].some(function (u) { return inMis[u]; });
      if (!hasNeighbor && n > 1) {
        /* 孤立点也必入选（无邻居即局部最小），不会出现在此分支 */
        maximalOk = false;
      }
    }
    steps.push({
      phase: "result", codeLine: null,
      note: "结束：MIS = {" + mis.slice().sort(function (a, b) { return a - b; }).join(", ") + "}，共 " + mis.length + " 个顶点，用 " + round + " 轮。验证：① 独立性——集合内无任何边 " + (indepOk ? "✓" : "✗") + "；② 极大性——每个未入选顶点都有至少一个入选邻居（无法再加入）" + (maximalOk ? "✓" : "✗") + "。注意区分：极大 ≠ 最大（maximum）——最大独立集是基数最大的独立集，那是 NP-hard 问题；本算法只保证极大。换一个种子重跑，观察入选集变化但「极大性」始终成立。",
      data: { round: round, active: active.slice(), rho: null, selected: [], blocked: [], removed: [], mis: mis.slice(), final: true, indepOk: indepOk, maximalOk: maximalOk }
    });

    return { steps: steps, meta: { n: n, adj: adj, mis: mis, rounds: round, indepOk: indepOk, maximalOk: maximalOk } };
  }

  return {
    adjacency: adjacency,
    buildBFSTrace: buildBFSTrace,
    buildCCTrace: buildCCTrace,
    buildMISTrace: buildMISTrace
  };
}));
