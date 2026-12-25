/* ==========================================================================
   algorithms/merge.js —— 并行归并、顺序归并基线、双调排序网络（第 5 章）
   纯计算模块。
   1) buildMergeTrace(mode="parallel")：二路分治归并。
      用「双二分查找」（kth 思想 [S2 §4.4-4.5]）找输出中点的分割位置，
      把两个子问题独立递归。跨度来源：每层 O(log n) 的二分 + log n 层。
      注：S2 Bound 4.1 指出多路（√n 路）分治可把归并跨度进一步压到 O(log n)
      （二分图模型）；本图解用二路版本以看清结构。
   2) buildMergeTrace(mode="sequential")：经典顺序归并（基线）。
   3) buildBitonicTrace：双调排序网络。每层 n/2 个互不相交的比较器，
      同层可全部同时执行；总层数 Θ(log² n)，比较器总数 Θ(n log² n)。
   ========================================================================== */
(function (root, factory) {
  if (typeof module === "object" && typeof module.exports === "object") module.exports = factory();
  else { root.PCALG = root.PCALG || {}; root.PCALG.merge = factory(); }
}(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  function INF(x) { return x; }

  /* 双二分查找：在有序 A、B 中找输出前一半的分割点 i（左半从 A 取的个数）。
     有效分割 ⟺ A[i−1] ≤ B[half−i] 且 B[half−i−1] ≤ A[i]。
     谓词 f(i) = A[i−1] ≤ B[half−i] 随 i 单调（真→假），取满足 f 的最大 i；
     可证该 i 自动满足第二个条件，且在相等时偏向多取 A——保证归并稳定。 */
  function splitPoint(A, B, half, record) {
    var a = A.length, b = B.length;
    function getA(i) { return i < 0 ? -Infinity : (i >= a ? Infinity : A[i]); }
    function getB(j) { return j < 0 ? -Infinity : (j >= b ? Infinity : B[j]); }
    var lo = Math.max(0, half - b), hi = Math.min(a, half);
    var probes = [];
    while (lo < hi) {
      var mid = (lo + hi + 1) >> 1;          /* 上取中：找「满足 f 的最大 i」 */
      var cmpA = getA(mid - 1);              /* 左半中 A 侧的最后一个 */
      var cmpB = getB(half - mid);           /* 右半起点的 B 侧元素 */
      var keepLeft = cmpA <= cmpB;           /* f(mid) 成立 → 答案 ≥ mid */
      probes.push({ lo: lo, hi: hi, mid: mid, cmpA: cmpA, cmpB: cmpB, goRight: keepLeft });
      if (record) record(probes[probes.length - 1]);
      if (keepLeft) lo = mid; else hi = mid - 1;
    }
    return { i: lo, probes: probes };
  }

  function buildMergeTrace(A, B, mode, lessEq) {
    var n = A.length + B.length;
    if (mode === "sequential") return buildSequentialMerge(A, B, lessEq);

    /* ---------- 并行（二路分治）归并 ---------- */
    var steps = [];
    var out = new Array(n).fill(null);
    var comparisons = 0;
    var nodeId = 0;
    var nodes = []; /* 子问题树（渲染用） */

    function rec(aStart, aEnd, bStart, bEnd, oStart, depth, parentId) {
      var id = nodeId++;
      var node = {
        id: id, parent: parentId, depth: depth,
        a: [aStart, aEnd], b: [bStart, bEnd], o: [oStart, oStart + (aEnd - aStart) + (bEnd - bStart)],
        status: "pending", label: "A[" + aStart + ":" + aEnd + "] × B[" + bStart + ":" + bEnd + "]"
      };
      nodes.push(node);
      return node;
    }

    function mergeRec(aStart, aEnd, bStart, bEnd, oStart, depth, parentId) {
      var node = rec(aStart, aEnd, bStart, bEnd, oStart, depth, parentId);
      node.status = "active";
      steps.push({
        phase: "call", codeLine: 2,
        note: "调用子问题 " + node.label + "（输出写到 R[" + oStart + ":" + (aEnd - aStart) + ":" + (bEnd - bStart) + "+" + oStart + "]）。左右子问题相互独立——可并行递归（分治的「分」）。",
        data: snapshot(node)
      });

      var aLen = aEnd - aStart, bLen = bEnd - bStart;
      if (aLen === 0 || bLen === 0) {
        /* 基例：直接拷贝非空的一侧 */
        var src = aLen === 0 ? B.slice(bStart, bEnd) : A.slice(aStart, aEnd);
        for (var k = 0; k < src.length; k++) out[oStart + k] = src[k];
        node.status = "done";
        steps.push({
          phase: "base", codeLine: 3,
          note: "基例：一侧为空，把另一侧 " + src.length + " 个元素整体拷贝到输出（无需比较）。" + (src.length ? "R[" + oStart + ":" + (oStart + src.length) + "] ← " + JSON.stringify(src) : ""),
          data: snapshot(node)
        });
        return;
      }

      var half = Math.ceil((aLen + bLen) / 2);
      var Asub = A.slice(aStart, aEnd), Bsub = B.slice(bStart, bEnd);
      var probes = [];
      var sp = splitPoint(Asub, Bsub, half, function (p) {
        comparisons++;
        probes.push(p);
        steps.push({
          phase: "probe", codeLine: 5,
          note: "二分查找第 " + probes.length + " 次探测：候选区间 [" + p.lo + ", " + p.hi + "]，取上中点 i = " + p.mid + "；比较 A[i−1] = " + fmt(p.cmpA) + " 与 B[half−i] = " + fmt(p.cmpB) + " → " + (p.goRight ? "A[i−1] ≤ B[half−i]，分割点可以右移（lo ← " + p.mid + "）" : "A[i−1] > B[half−i]，分割点必须左移（hi ← " + (p.mid - 1) + "）") + "。每次探测淘汰一半候选——这就是「二分定位」，单次 O(log n) 跨度。",
          data: snapshot(node, p)
        });
      });
      var ia = sp.i, ib = half - ia;
      node.status = "split";
      node.split = { ia: ia, ib: ib };
      steps.push({
        phase: "split", codeLine: 6,
        note: "分割完成：输出前 " + half + " 个 = A 的前 " + ia + " 个 + B 的前 " + ib + " 个（满足 A 侧最大 ≤ B 侧最小）。两个子问题 (" + ia + "," + ib + ") 与 (" + (aLen - ia) + "," + (bLen - ib) + ") 从此完全独立——「并行合并」的并行度来自这里。共用二分探测 " + sp.probes.length + " 次。",
        data: snapshot(node)
      });

      mergeRec(aStart, aStart + ia, bStart, bStart + ib, oStart, depth + 1, node.id);
      mergeRec(aStart + ia, aEnd, bStart + ib, bEnd, oStart + half, depth + 1, node.id);

      node.status = "done";
      steps.push({
        phase: "done", codeLine: 7,
        note: "子问题 " + node.label + " 的两个半区都已完成，本层归并结束。当前输出：" + fmtOut(),
        data: snapshot(node)
      });
    }

    function fmt(v) { return v === Infinity ? "+∞" : (v === -Infinity ? "−∞" : String(v)); }
    function fmtOut() {
      return "[" + out.map(function (v) { return v === null ? "·" : v; }).join(", ") + "]";
    }
    function snapshot(node, probe) {
      return {
        nodes: JSON.parse(JSON.stringify(nodes)),
        current: node.id,
        out: out.slice(),
        A: A.slice(), B: B.slice(),
        probe: probe || null,
        comparisons: comparisons
      };
    }

    steps.push({
      phase: "intro", codeLine: null,
      note: "并行归并：两个有序序列 A = " + JSON.stringify(A) + "（长 " + A.length + "）与 B = " + JSON.stringify(B) + "（长 " + B.length + "），输出 R（长 " + n + "）。顺序归并要逐元素比较 " + (n - 1) + " 次、跨度 Θ(n)。并行做法：用双二分查找找出输出中点的分割位置（O(log n) 轮比较），然后两个半区独立递归——并行度来自「分割后的子问题互不依赖」。跨度递推：S(m) = S(m/2) + O(log m) → O(log² m)；工作量 W(m) = 2W(m/2) + O(log m) → O(m)。",
      data: { nodes: [], current: -1, out: out.slice(), A: A.slice(), B: B.slice(), probe: null, comparisons: 0 }
    });

    mergeRec(0, A.length, 0, B.length, 0, 0, -1);

    steps.push({
      phase: "result", codeLine: null,
      note: "归并完成：R = " + JSON.stringify(out) + "。总比较（二分探测中的元素比较）" + comparisons + " 次。对照顺序基线：工作量同为 O(n) 量级，但跨度从 Θ(n) 降到 O(log² n)（二路版本）。S2 §4.4 的 Bound 4.1：改用 √n 路分治可把跨度压到 O(log n)（二分图模型），MP-RAM 上甚至 O(log log n)。归并排序 = 递归排序两半 + 本归并：总跨度 O(log² n)、工作 O(n log n)（§5.1）[S2, S3]。",
      data: { nodes: JSON.parse(JSON.stringify(nodes)), current: -1, out: out.slice(), A: A.slice(), B: B.slice(), probe: null, comparisons: comparisons, final: true }
    });

    return { steps: steps, meta: { n: n, comparisons: comparisons, out: out } };
  }

  function buildSequentialMerge(A, B, lessEq) {
    var steps = [];
    var out = [];
    var pa = 0, pb = 0, cmp = 0;
    function takeFromA() { return lessEq ? lessEq(A[pa], B[pb]) : A[pa] <= B[pb]; }
    steps.push({
      phase: "intro", codeLine: null,
      note: "顺序归并基线：两个指针分别扫 A、B，每步比较队首、取小者输出。每步依赖上一步的选择——跨度 = 输出长度 = " + (A.length + B.length) + "，无法并行。相等时取 A（保证稳定）。",
      data: { pa: 0, pb: 0, out: [], A: A.slice(), B: B.slice(), cmp: 0 }
    });
    while (pa < A.length && pb < B.length) {
      cmp++;
      var takeA = takeFromA();
      var v = takeA ? A[pa] : B[pb];
      out.push(v);
      if (takeA) pa++; else pb++;
      steps.push({
        phase: "step", codeLine: 3,
        note: "第 " + out.length + " 步：比较 A[" + (takeA ? pa : pa) + "] = " + A[takeA ? pa : pa] + " 与 B[" + pb + "] = " + B[pb] + (takeA ? "" : "（比较后 pb 前移）") + " → 取 " + v + (takeA ? "（来自 A）" : "（来自 B）") + "。",
        data: { pa: pa, pb: pb, out: out.slice(), A: A.slice(), B: B.slice(), cmp: cmp, took: v }
      });
    }
    while (pa < A.length) { out.push(A[pa]); steps.push({ phase: "step", codeLine: 5, note: "B 已空：把 A 剩余元素 " + A[pa] + " 直接追加（无需比较）。", data: { pa: pa, pb: pb, out: out.slice(), A: A.slice(), B: B.slice(), cmp: cmp } }); pa++; }
    while (pb < B.length) { out.push(B[pb]); steps.push({ phase: "step", codeLine: 5, note: "A 已空：把 B 剩余元素 " + B[pb] + " 直接追加。", data: { pa: pa, pb: pb, out: out.slice(), A: A.slice(), B: B.slice(), cmp: cmp } }); pb++; }
    steps.push({
      phase: "result", codeLine: null,
      note: "顺序归并完成：R = " + JSON.stringify(out) + "，比较 " + cmp + " 次，跨度 = " + out.length + " 步。并行版把这条依赖链切成 log 层、每层内 O(log n) 的二分——跨度降到 O(log² n)。",
      data: { pa: pa, pb: pb, out: out.slice(), A: A.slice(), B: B.slice(), cmp: cmp, final: true }
    });
    return { steps: steps, meta: { n: out.length, cmp: cmp, out: out } };
  }

  /* ---------- 双调排序网络 ---------- */
  function buildBitonicTrace(x) {
    var n = x.length;
    if (n < 2 || (n & (n - 1)) !== 0) throw new Error("双调网络要求长度为 2 的幂（4、8、16）");
    var a = x.slice();
    var steps = [];
    var layers = [];
    for (var size = 2; size <= n; size *= 2) {
      for (var dist = size / 2; dist >= 1; dist /= 2) {
        var comps = [];
        for (var i = 0; i < n; i++) {
          var j = i ^ dist;
          if (j > i) {
            var asc = (i & size) === 0;
            comps.push({ i: i, j: j, asc: asc });
          }
        }
        layers.push({ size: size, dist: dist, comps: comps });
      }
    }
    var J = Math.round(Math.log2(n));
    steps.push({
      phase: "intro", codeLine: null,
      note: "双调排序网络：输入 " + JSON.stringify(a) + "（长度 " + n + " = 2^" + J + "）。网络由 " + layers.length + " 层组成（层 = (size, dist) 组合），每层 " + n / 2 + " 个比较器。关键观察：同一层的比较器两两不共享下标（i 与 i⊕dist 配对，每个下标恰属一个比较器）——线路互不相交，所以同层所有比较可以真正同时执行（硬件网络/ SIMD 语义）。总比较器 = " + (layers.length * n / 2) + " 个 → 工作 Θ(n log² n)；层数 = " + layers.length + " = log₂n·(log₂n+1)/2 → 跨度 Θ(log² n)。",
      data: { a: a.slice(), layer: null, before: null, swaps: [] }
    });

    var layerIdx = 0;
    for (var L = 0; L < layers.length; L++) {
      var lay = layers[L];
      var before = a.slice();
      var swaps = [];
      lay.comps.forEach(function (c) {
        var lo = Math.min(a[c.i], a[c.j]), hi = Math.max(a[c.i], a[c.j]);
        var ni = c.asc ? lo : hi, nj = c.asc ? hi : lo;
        if (a[c.i] !== ni || a[c.j] !== nj) swaps.push({ i: c.i, j: c.j });
        a[c.i] = ni; a[c.j] = nj;
      });
      layerIdx++;
      steps.push({
        phase: "layer", codeLine: 4,
        note: "第 " + layerIdx + " / " + layers.length + " 层（size = " + lay.size + "，dist = " + lay.dist + "）：" + lay.comps.length + " 个比较器同时工作。方向规则：下标 i 满足 (i & size) = 0 的升序排列，否则降序——先造双调序列、再逐层归并。本层发生交换 " + swaps.length + " 处。" + (L === 0 ? " 前几层构造长度为 2、4 的双调段。" : ""),
        data: { a: a.slice(), before: before, layer: layerIdx, layersTotal: layers.length, size: lay.size, dist: lay.dist, comps: lay.comps, swaps: swaps }
      });
    }

    steps.push({
      phase: "result", codeLine: null,
      note: "排序完成：" + JSON.stringify(a) + "。共用 " + layers.length + " 层、" + (layers.length * n / 2) + " 个比较器。注意：① 网络与输入无关（数据无关），适合硬件/SIMD；② 不稳定——相等元素的相对顺序可能改变（对比：归并排序稳定）；③ 工作 Θ(n log² n) 比归并排序的 Θ(n log n) 多一个 log 因子，但跨度同为 Θ(log² n) 且无数据分支。AKS 网络理论上可达 O(log n) 深度，但常数大得无用 [S2 §5 语境]。",
      data: { a: a.slice(), before: null, layer: layers.length, layersTotal: layers.length, final: true, swaps: [] }
    });

    return { steps: steps, meta: { n: n, layers: layers.length, comparators: layers.length * n / 2, sorted: a.slice() } };
  }

  return { buildMergeTrace: buildMergeTrace, buildBitonicTrace: buildBitonicTrace, splitPoint: splitPoint };
}));
