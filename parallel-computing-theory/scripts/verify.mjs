/* ==========================================================================
   scripts/verify.mjs —— 自动验收：对照顺序/朴素实现校验全部算法模块
   运行：node scripts/verify.mjs
   覆盖（任务书要求）：排序、扫描、图遍历、调度依赖、工作量计数。
   ========================================================================== */
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import path from "node:path";

const require = createRequire(import.meta.url);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const A = (p) => require(path.join(__dirname, "..", "assets", "js", "algorithms", p));

const scan = A("scan.js");
const reduce = A("reduce.js");
const compaction = A("compaction.js");
const merge = A("merge.js");
const lists = A("lists.js");
const graphs = A("graphs.js");
const scheduler = A("scheduler.js");
const matmul = A("matmul.js");

let pass = 0, fail = 0;
const failures = [];
function check(name, fn) {
  try { fn(); pass++; }
  catch (e) { fail++; failures.push(name + " :: " + e.message); }
}
function assert(cond, msg) { if (!cond) throw new Error(msg || "assertion failed"); }
function deepEq(a, b, msg) {
  const sa = JSON.stringify(a), sb = JSON.stringify(b);
  if (sa !== sb) throw new Error((msg || "deep-eq") + "\n  actual:   " + sa + "\n  expected: " + sb);
}
function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
function randArr(n, r) { const a = []; for (let i = 0; i < n; i++) a.push(Math.floor(r() * 201) - 100); return a; }

/* ---------------- 1. 扫描 ---------------- */
const taskExample = [3, 1, 4, 1, 5];
for (const [algoName, fn] of [["Hillis-Steele", scan.hillisSteeleTrace], ["Blelloch", scan.blellochTrace]]) {
  check(`scan/${algoName}/任务书示例 [3,1,4,1,5]`, () => {
    const tr = fn(taskExample);
    const last = tr.steps[tr.steps.length - 1];
    deepEq(last.data.excl.slice(0, 5), [0, 3, 4, 8, 9], "excl");
    deepEq(last.data.incl.slice(0, 5), [3, 4, 8, 9, 14], "incl");
  });
  check(`scan/${algoName}/对照顺序实现（n=0..64 及 1000，add）`, () => {
    const r = rng(7);
    for (const n of [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 15, 16, 17, 31, 33, 64, 1000]) {
      const x = n === 0 ? [] : randArr(n, r);
      const tr = fn(x);
      const last = tr.steps[tr.steps.length - 1];
      if (n === 0) { assert(last.data.excl == null, "空输入应无结果"); continue; }
      deepEq(last.data.excl.slice(0, n), scan.serialExclusive(x, scan.OPS.add), `excl n=${n}`);
      deepEq(last.data.incl.slice(0, n), scan.serialInclusive(x, scan.OPS.add), `incl n=${n}`);
    }
  });
  check(`scan/${algoName}/非交换结合运算（字符串连接）`, () => {
    const strs = ["a", "b", "c", "d", "e", "f"];
    const tr = fn(strs, { op: "concat" });
    const last = tr.steps[tr.steps.length - 1];
    deepEq(last.data.excl.slice(0, 6), scan.serialExclusive(strs, scan.OPS.concat), "excl");
    deepEq(last.data.incl.slice(0, 6), scan.serialInclusive(strs, scan.OPS.concat), "incl");
  });
}
check("scan/工作量与跨度计数（HS: mJ−(m−1)、J；Blelloch: 2m−2、2J）", () => {
  for (const n of [2, 5, 8, 13, 64, 100]) {
    const m = scan.nextPow2(n), J = Math.log2(m);
    const hs = scan.hillisSteeleTrace(randArr(n, rng(n)));
    assert(hs.meta.workAdd === m * J - (m - 1), `HS work n=${n}: ${hs.meta.workAdd} ≠ ${m * J - (m - 1)}`);
    assert(hs.meta.span === J, `HS span n=${n}`);
    const bl = scan.blellochTrace(randArr(n, rng(n + 1)));
    assert(bl.meta.workAdd === 2 * m - 2, `Blelloch work n=${n}: ${bl.meta.workAdd} ≠ ${2 * m - 2}`);
    assert(bl.meta.span === 2 * J, `Blelloch span n=${n}`);
  }
});
check("scan/同步语义：轮内写不影响本轮读（HS 快照）", () => {
  /* 若实现错误地就地更新，[3,1,4,1,5] 会得到错误结果（曾出现的真实 bug） */
  const tr = scan.hillisSteeleTrace(taskExample);
  const last = tr.steps[tr.steps.length - 1];
  deepEq(last.data.incl.slice(0, 5), [3, 4, 8, 9, 14]);
});

/* ---------------- 2. 归约 ---------------- */
check("reduce/树形归约 = 顺序求和（n=0..17, 33）", () => {
  const r = rng(11);
  for (const n of [0, 1, 2, 3, 5, 7, 8, 16, 17, 33]) {
    const x = randArr(n, r);
    const tr = reduce.buildReduceTrace(x);
    if (n === 0) continue;
    assert(tr.steps[tr.steps.length - 1].data.values[0] === x.reduce((a, b) => a + b, 0), `sum n=${n}`);
    assert(tr.meta.treeWork === n - 1, `work n=${n}`);
    assert(tr.meta.treeSpan === (n > 1 ? reduce.ceilLog2(n) : 0), `span n=${n}`);
  }
});

/* ---------------- 3. 压缩与划分 ---------------- */
check("compaction/filter = 顺序 Array.filter（多谓词、含重复值、n=0..64）", () => {
  const r = rng(23);
  const preds = {
    gt: (t) => (v) => v > t, ge: (t) => (v) => v >= t, lt: (t) => (v) => v < t,
    le: (t) => (v) => v <= t, eq: (t) => (v) => v === t, ne: (t) => (v) => v !== t,
    even: () => (v) => v % 2 === 0, odd: () => (v) => v % 2 !== 0
  };
  for (const n of [0, 1, 2, 5, 8, 17, 33, 64]) {
    const x = randArr(n, r).map(v => Math.round(v / 7) * 7); /* 制造重复值 */
    for (const key of Object.keys(preds)) {
      const t = key === "even" || key === "odd" ? 0 : 7;
      const tr = compaction.buildCompactTrace(x, { mode: "filter", cmp: key, t });
      deepEq(tr.steps[tr.steps.length - 1].data.out, x.filter(preds[key](t)), `filter ${key} n=${n}`);
      assert(tr.steps[tr.steps.length - 1].data.stableOk === true, `stable ${key} n=${n}`);
    }
  }
});
check("compaction/重复元素保持原序（稳定性显式检查）", () => {
  const x = [5, 3, 5, 1, 5, 3, 5];
  const tr = compaction.buildCompactTrace(x, { mode: "filter", cmp: "eq", t: 5 });
  deepEq(tr.steps[tr.steps.length - 1].data.out, [5, 5, 5, 5]);
  /* 原下标 [0,2,4,6] 必须按序占据输出位置 0..3 */
  const orig = tr.steps[tr.steps.length - 1].data.targets.map((v, i) => v == null ? null : i).filter(v => v != null);
  deepEq(orig, [0, 2, 4, 6]);
});
check("compaction/partition：左段 < pivot 且稳定、右段 ≥ pivot 且稳定（200 组随机）", () => {
  const r = rng(31);
  for (let t = 0; t < 200; t++) {
    const n = [0, 1, 2, 7, 16, 33][t % 6];
    const x = randArr(n, r);
    const pv = Math.floor(r() * 41) - 20;
    const tr = compaction.buildCompactTrace(x, { mode: "partition", pivot: pv });
    const out = tr.steps[tr.steps.length - 1].data.out;
    const L = x.filter(v => v < pv), R = x.filter(v => v >= pv);
    deepEq(out.slice(0, L.length), L, `L n=${n}`);
    deepEq(out.slice(L.length), R, `R n=${n}`);
  }
});

/* ---------------- 4. 归并与排序网络 ---------------- */
check("merge/并行归并 = 排序后的合并（多组、含空侧、相等元素）", () => {
  const r = rng(41);
  const cases = [
    [[], [1, 2, 3]], [[1, 2, 3], []], [[1, 3, 5], [2, 4, 6]], [[2, 2], [2, 2]],
    [[1], [1]], [[1, 2, 3, 4, 5, 6], [7, 8]], [[10, 20], [5, 15, 25, 35]]
  ];
  for (let t = 0; t < 60; t++) {
    const n1 = Math.floor(r() * 7), n2 = Math.floor(r() * 7);
    const A1 = randArr(n1, r).sort((a, b) => a - b);
    const B1 = randArr(n2, r).sort((a, b) => a - b);
    cases.push([A1, B1]);
  }
  for (const [A1, B1] of cases) {
    const expect = A1.concat(B1).sort((x, y) => x - y);
    const tp = merge.buildMergeTrace(A1, B1, "parallel");
    deepEq(tp.steps[tp.steps.length - 1].data.out, expect, `parallel ${JSON.stringify(A1)}+${JSON.stringify(B1)}`);
    const ts = merge.buildMergeTrace(A1, B1, "sequential");
    deepEq(ts.steps[ts.steps.length - 1].data.out, expect, `sequential ${JSON.stringify(A1)}+${JSON.stringify(B1)}`);
  }
});
check("merge/稳定性：相等元素保持 A 先于 B（顺序归并 + 自定义比较器）", () => {
  const A1 = [{ v: 1, t: "A1" }, { v: 2, t: "A2" }];
  const B1 = [{ v: 1, t: "B1" }, { v: 2, t: "B2" }];
  const tr = merge.buildMergeTrace(A1, B1, "sequential", (x, y) => x.v <= y.v);
  const out = tr.steps[tr.steps.length - 1].data.out.map(o => o.t);
  deepEq(out, ["A1", "B1", "A2", "B2"], "stable order");
});
check("merge/双调网络 = 正确排序（n=4,8,16 随机）", () => {
  const r = rng(53);
  for (const n of [4, 8, 16]) {
    for (let t = 0; t < 10; t++) {
      const x = randArr(n, r);
      const tr = merge.buildBitonicTrace(x);
      deepEq(tr.steps[tr.steps.length - 1].data.a, x.slice().sort((a, b) => a - b), `bitonic n=${n}`);
      assert(tr.meta.layers === (Math.log2(n) * (Math.log2(n) + 1)) / 2, `layers n=${n}`);
      assert(tr.meta.comparators === tr.meta.layers * n / 2, `comparators n=${n}`);
    }
  }
});
check("merge/网络同层比较器下标互斥（可同时执行的结构保证）", () => {
  for (const n of [4, 8, 16]) {
    const x = Array.from({ length: n }, (_, i) => i);
    const tr = merge.buildBitonicTrace(x);
    for (const s of tr.steps) {
      if (s.phase !== "layer") continue;
      const used = new Set();
      for (const c of s.data.comps) {
        assert(!used.has(c.i) && !used.has(c.j), `layer ${s.data.layer} 下标冲突`);
        used.add(c.i); used.add(c.j);
      }
      assert(used.size === n, `layer ${s.data.layer} 未覆盖全部下标`);
    }
  }
});

/* ---------------- 5. 链表排名 ---------------- */
check("lists/指针跳跃排名 = 顺序遍历（随机链 n=1..32）", () => {
  const r = rng(61);
  for (let t = 0; t < 80; t++) {
    const n = 1 + Math.floor(r() * 32);
    /* 随机生成一条链：随机排列后串起来 */
    const perm = Array.from({ length: n }, (_, i) => i);
    for (let i = n - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1));[perm[i], perm[j]] = [perm[j], perm[i]]; }
    const next = new Array(n).fill(-1);
    for (let i = 0; i + 1 < n; i++) next[perm[i]] = perm[i + 1];
    const tr = lists.buildListTrace(next);
    const rank = tr.steps[tr.steps.length - 1].data.rank;
    /* 顺序基线：从 head 走一遍 */
    const head = next.indexOf(-2); /* 未使用 */
    let h = -1; const isT = new Array(n).fill(false);
    for (let i = 0; i < n; i++) if (next[i] !== -1) isT[next[i]] = true;
    for (let i = 0; i < n; i++) if (!isT[i]) { h = i; break; }
    const expect = new Array(n);
    let cur = h, d = 0;
    while (cur !== -1) { expect[cur] = d++; cur = next[cur]; }
    deepEq(rank, expect, `rank n=${n}`);
    /* 轮数 = ceil(log2 n)（链式结构下精确成立） */
    assert(tr.meta.rounds === Math.ceil(Math.log2(n)), `rounds n=${n}: ${tr.meta.rounds}`);
  }
});
check("lists/非法输入（环、分叉）被拒绝", () => {
  let threw = false;
  try { lists.buildListTrace([1, 0]); } catch (e) { threw = true; }
  assert(threw, "环应被拒绝");
  threw = false;
  try { lists.buildListTrace([1, 1, -1]); } catch (e) { threw = true; }
  assert(threw, "分叉应被拒绝");
});
check("lists/异步反例确实产生错误排名（教学点成立）", () => {
  const tr = lists.buildAsyncCounterexample();
  const last = tr.steps[tr.steps.length - 1];
  deepEq(last.data.rank, [1, 1, 2, 3]);
  deepEq(tr.meta.correctRank, [0, 1, 2, 3]);
  assert(last.data.wrong === true);
});

/* ---------------- 6. 图算法 ---------------- */
function randGraph(n, m, r) {
  const edges = [];
  const seen = new Set();
  let guard = 0;
  while (edges.length < m && guard++ < 500) {
    const u = Math.floor(r() * n), v = Math.floor(r() * n);
    if (u === v) continue;
    const k = Math.min(u, v) + "-" + Math.max(u, v);
    if (seen.has(k)) continue;
    seen.add(k); edges.push([u, v]);
  }
  return edges;
}
check("graphs/BFS 距离与父节点 = 顺序 BFS（随机图 ×20、起点全枚举）", () => {
  const r = rng(71);
  for (let t = 0; t < 20; t++) {
    const n = 4 + Math.floor(r() * 9);
    const edges = randGraph(n, Math.floor(r() * n * 1.5), r);
    for (let s = 0; s < n; s++) {
      const tr = graphs.buildBFSTrace(n, edges, s);
      const last = tr.steps[tr.steps.length - 1];
      /* 顺序 BFS 基线 */
      const adj = graphs.adjacency(n, edges);
      const dist = new Array(n).fill(-1), parent = new Array(n).fill(-1);
      dist[s] = 0; const q = [s];
      while (q.length) { const u = q.shift(); for (const v of adj[u]) if (dist[v] < 0) { dist[v] = dist[u] + 1; parent[v] = u; q.push(v); } }
      deepEq(last.data.dist, dist, `dist n=${n} s=${s}`);
      deepEq(last.data.parent, parent, `parent n=${n} s=${s}`);
    }
  }
});
check("graphs/BFS 路径图 vs 星形图轮数对比（任务书要求可观察）", () => {
  const n = 8;
  const path = []; for (let i = 0; i + 1 < n; i++) path.push([i, i + 1]);
  const star = []; for (let i = 1; i < n; i++) star.push([0, i]);
  const tp = graphs.buildBFSTrace(n, path, 0);
  const ts = graphs.buildBFSTrace(n, star, 0);
  assert(tp.meta.ecc === n - 1, `path ecc ${tp.meta.ecc}`);
  assert(ts.meta.ecc === 1, `star ecc ${ts.meta.ecc}`);
  const tsc = graphs.buildBFSTrace(n, star, n - 1);
  assert(tsc.meta.ecc === 2, `star from leaf ecc`);
});
check("graphs/连通分量 = 顺序 DFS 标记（随机图 ×30）", () => {
  const r = rng(83);
  for (let t = 0; t < 30; t++) {
    const n = 3 + Math.floor(r() * 10);
    const edges = randGraph(n, Math.floor(r() * n), r);
    const tr = graphs.buildCCTrace(n, edges);
    /* 基线：并查集 */
    const uf = Array.from({ length: n }, (_, i) => i);
    const find = (x) => { while (uf[x] !== x) { uf[x] = uf[uf[x]]; x = uf[x]; } return x; };
    for (const [u, v] of edges) { const a = find(u), b = find(v); if (a !== b) uf[Math.max(a, b)] = Math.min(a, b); }
    const comps = {};
    for (let i = 0; i < n; i++) { const rt = find(i); (comps[rt] = comps[rt] || []).push(i); }
    const expect = Object.values(comps).map(c => c.slice().sort((a, b) => a - b)).sort((a, b) => a[0] - b[0]);
    const got = tr.meta.comps.map(c => c.slice().sort((a, b) => a - b)).sort((a, b) => a[0] - b[0]);
    deepEq(got, expect, `CC n=${n}`);
    /* roots 一致性：同分量同根 */
    for (const c of tr.meta.comps) {
      const rs = new Set(c.map(v => tr.meta.roots[v]));
      assert(rs.size === 1, "分量内根不一致");
    }
  }
});
check("graphs/MIS：独立性 + 极大性（多 seed × 路径/星/环/完全/随机图）", () => {
  const shapes = {
    path4: { n: 4, edges: [[0, 1], [1, 2], [2, 3]] },
    path8: { n: 8, edges: Array.from({ length: 7 }, (_, i) => [i, i + 1]) },
    star6: { n: 6, edges: Array.from({ length: 5 }, (_, i) => [0, i + 1]) },
    cycle6: { n: 6, edges: Array.from({ length: 6 }, (_, i) => [i, (i + 1) % 6]) },
    k4: { n: 4, edges: [[0, 1], [0, 2], [0, 3], [1, 2], [1, 3], [2, 3]] },
    empty3: { n: 3, edges: [] },
    single: { n: 1, edges: [] }
  };
  const r = rng(97);
  for (const [name, g] of Object.entries(shapes)) {
    for (const seed of [1, 2, 3, 12345, 99999]) {
      const tr = graphs.buildMISTrace(g.n, g.edges, seed);
      const adj = graphs.adjacency(g.n, g.edges);
      const inMis = new Set(tr.meta.mis);
      for (const [u, v] of g.edges) assert(!(inMis.has(u) && inMis.has(v)), `${name} seed${seed} 独立性`);
      for (let v = 0; v < g.n; v++) {
        if (inMis.has(v)) continue;
        assert(adj[v].some(u => inMis.has(u)), `${name} seed${seed} 极大性 v${v}`);
      }
      assert(tr.meta.indepOk && tr.meta.maximalOk, `${name} 自检标记`);
    }
  }
  for (let t = 0; t < 15; t++) {
    const n = 4 + Math.floor(r() * 8);
    const edges = randGraph(n, Math.floor(r() * n * 1.4), r);
    for (const seed of [t, t * 7919 + 13]) {
      const tr = graphs.buildMISTrace(n, edges, seed);
      const adj = graphs.adjacency(n, edges);
      const inMis = new Set(tr.meta.mis);
      for (const [u, v] of edges) assert(!(inMis.has(u) && inMis.has(v)), `rand 独立性`);
      for (let v = 0; v < n; v++) if (!inMis.has(v)) assert(adj[v].some(u => inMis.has(u)), `rand 极大性`);
    }
  }
});
check("graphs/MIS 固定种子可复现（同 seed 同结果，不同 seed 可不同）", () => {
  const g = { n: 8, edges: Array.from({ length: 12 }, (_, i) => [i % 8, (i * 3 + 1) % 8]) };
  const a = graphs.buildMISTrace(g.n, g.edges, 42).meta.mis.join(",");
  const b = graphs.buildMISTrace(g.n, g.edges, 42).meta.mis.join(",");
  assert(a === b, "同 seed 应一致");
});

/* ---------------- 7. 调度 ---------------- */
/* 求和树：L 叶 + (L−1) 内部节点，按层构造（L 为 2 的幂时为标准二叉归约树） */
function sumTree(L) {
  const total = 2 * L - 1;
  const edges = [];
  const levels = [];
  let start = 0, count = L;
  while (count > 1) {
    levels.push({ start, count });
    start += count;
    count = Math.ceil(count / 2);
  }
  levels.push({ start, count: 1 });
  for (let k = 0; k + 1 < levels.length; k++) {
    const upper = levels[k + 1], lower = levels[k];
    for (let j = 0; j < upper.count; j++) {
      const parent = upper.start + j;
      const c1 = lower.start + 2 * j;
      edges.push([c1, parent]);
      const c2 = lower.start + 2 * j + 1;
      if (c2 < lower.start + lower.count) edges.push([c2, parent]);
    }
  }
  return { n: total, edges };
}
check("scheduler/DAG 贪心调度：依赖正确 + 界成立（多 DAG × 多 p）", () => {
  const dagSets = [
    sumTree(8),
    { n: 6, edges: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5]] },           /* 链 */
    { n: 6, edges: [[0, 1], [0, 2], [0, 3], [1, 4], [2, 4], [3, 4], [4, 5]] }, /* 菱形扇出扇入 */
    { n: 5, edges: [[0, 1], [0, 2], [3, 4]] },                              /* 不连通 */
    { n: 4, edges: [] }                                                     /* 全独立 */
  ];
  for (const dag of dagSets) {
    for (const p of [1, 2, 3, 4, 8]) {
      const tr = scheduler.buildDAGTrace(dag.n, dag.edges.map(e => e[0] + "-" + e[1]).join(","), p);
      const last = tr.steps[tr.steps.length - 1];
      /* 重放：依赖正确性 + 每任务恰一次 + 就绪集一致性 */
      const preds = Array.from({ length: dag.n }, () => new Set());
      dag.edges.forEach(([u, v]) => preds[v].add(u));
      const doneRound = new Array(dag.n).fill(-1);
      let runs = 0;
      for (const s of tr.steps) {
        if (s.phase !== "round") continue;
        /* 1) 先用「上一轮结束时的状态」复算就绪集（与 trace 的生成时机一致） */
        const ready = [];
        for (let v = 0; v < dag.n; v++) {
          if (doneRound[v] !== -1) continue;
          let ok = true;
          for (const pu of preds[v]) if (doneRound[pu] === -1) { ok = false; break; }
          if (ok) ready.push(v);
        }
        deepEq(s.data.ready.slice().sort((a, b) => a - b), ready.sort((a, b) => a - b), `就绪集 t=${s.data.t}`);
        /* 2) 再应用本轮执行：依赖正确性 */
        for (const run of s.data.running) {
          assert(doneRound[run.task] === -1, `任务 T${run.task} 重复执行`);
          for (const pu of preds[run.task]) assert(doneRound[pu] !== -1 && doneRound[pu] < s.data.t, `T${run.task} 在前驱 T${pu} 前执行`);
          doneRound[run.task] = s.data.t;
          runs++;
        }
      }
      assert(runs === dag.n, "全部任务应执行一次");
      assert(doneRound.every(x => x !== -1), "无遗漏任务");
      /* 界 */
      const W = dag.n, S = tr.meta.S;
      assert(last.data.makespan >= Math.max(W / p, S) - 1e-9, `下界 p=${p}`);
      assert(last.data.makespan <= W / p + S + 1e-9, `上界 p=${p}（定理 8.1）`);
      assert(last.data.makespan <= 2 * Math.max(W / p, S) + 1, `2-近似 p=${p}`);
    }
  }
});
check("scheduler/环被拒绝", () => {
  let threw = false;
  try { scheduler.buildDAGTrace(3, "0-1,1-2,2-0", 2); } catch (e) { threw = true; }
  assert(threw, "环应被拒绝");
});
check("scheduler/工作窃取：全部叶任务按粒度完成、轮数 ≥ W/p", () => {
  for (const depth of [2, 3, 4]) {
    for (const p of [2, 3, 4]) {
      for (const grain of [1, 2, 4]) {
        const tr = scheduler.buildStealTrace({ depth, p, grain, seed: 5 });
        const leafCount = Math.pow(2, depth);
        const totalWork = leafCount * grain;
        assert(tr.meta.rounds >= Math.ceil(totalWork / p), `轮数下界 depth=${depth} p=${p} g=${grain}`);
        assert(tr.steps[tr.steps.length - 1].data.workDone === totalWork, "工作量应全部完成");
        /* 每个叶任务完成事件恰好一次：从 summary 前的 steps 统计 complete 事件 */
        const completes = {};
        for (const s of tr.steps) for (const e of s.data.events || []) if (e.type === "complete") completes[e.task] = (completes[e.task] || 0) + 1;
        assert(Object.keys(completes).length === leafCount, `完成叶数 depth=${depth}`);
        assert(Object.values(completes).every(c => c === 1), "每叶恰完成一次");
      }
    }
  }
});
check("scheduler/工作窃取固定种子可复现", () => {
  const a = scheduler.buildStealTrace({ depth: 3, p: 3, grain: 2, seed: 7 });
  const b = scheduler.buildStealTrace({ depth: 3, p: 3, grain: 2, seed: 7 });
  assert(JSON.stringify(a.steps.map(s => s.data.workDone)) === JSON.stringify(b.steps.map(s => s.data.workDone)));
});
check("scheduler/丢失更新：无保护=2（丢失）、CAS=4、本地归约=4", () => {
  const none = scheduler.buildLostUpdateTrace("none");
  assert(none.steps[none.steps.length - 1].data.mem === 2, `none final ${none.steps[none.steps.length - 1].data.mem}`);
  const cas = scheduler.buildLostUpdateTrace("cas");
  assert(cas.steps[cas.steps.length - 1].data.mem === 4, "cas final");
  const local = scheduler.buildLostUpdateTrace("local");
  assert(local.steps[local.steps.length - 1].data.mem === 4, "local final");
});

/* ---------------- 8. 分块矩阵乘 ---------------- */
check("matmul/成本模型公式与轮次计数", () => {
  for (const [n, b, p] of [[8, 1, 2], [8, 2, 4], [8, 4, 2], [4, 2, 2], [8, 2, 2]]) {
    const tr = matmul.buildMatmulTrace(n, b, p);
    const nb = n / b;
    const last = tr.steps[tr.steps.length - 1];
    assert(last.data.msgs === nb * nb * (1 + p), `msgs n=${n} b=${b} p=${p}: ${last.data.msgs}`);
    assert(last.data.macs === n * n * n, "macs");
    assert(last.data.elems === last.data.msgs * b * b, "elems");
    /* 每轮 perProc 消息和 = nb + p·nb */
    for (const s of tr.steps) {
      if (s.phase !== "round") continue;
      const sum = s.data.perProc.reduce((a, x) => a + x.msgs, 0);
      assert(sum === nb + p * nb, `round msgs ${sum}`);
    }
    const cm = matmul.costModel(n, b, p);
    assert(cm.msgsNaive * b * b === 2 * Math.pow(n, 3) / b, "naive elems");
  }
});
check("matmul/非法配置被拒绝", () => {
  let t1 = false, t2 = false;
  try { matmul.buildMatmulTrace(8, 3, 2); } catch (e) { t1 = true; }
  try { matmul.buildMatmulTrace(4, 2, 3); } catch (e) { t2 = true; }
  assert(t1 && t2, "应拒绝不整除配置");
});

/* ---------------- 9. 第二轮审校追加：CC 轮数实测 与 粒度模拟一致性 ---------------- */
function ccHookRounds(n, es) {
  const tr = graphs.buildCCTrace(n, es);
  return tr.steps.filter(s => s.phase === "hook").length;
}
check("审校/连通分量教学版轮数：常见图族（n≤100）≤ 6 外轮", () => {
  const path = n => Array.from({ length: n - 1 }, (_, i) => [i, i + 1]);
  const cycle = n => Array.from({ length: n }, (_, i) => [i, (i + 1) % n]);
  const star = n => Array.from({ length: n - 1 }, (_, i) => [0, i + 1]);
  const complete = n => { const e = []; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) e.push([i, j]); return e; };
  const grid = (a, b) => { const e = []; const id = (i, j) => i * b + j; for (let i = 0; i < a; i++) for (let j = 0; j < b; j++) { if (i + 1 < a) e.push([id(i, j), id(i + 1, j)]); if (j + 1 < b) e.push([id(i, j), id(i, j + 1)]); } return e; };
  const battery = [
    [8, path(8)], [64, path(64)], [8, cycle(8)], [64, cycle(64)],
    [8, star(8)], [64, star(64)], [8, complete(8)],
    [16, grid(4, 4)], [64, grid(8, 8)],
    [32, (() => { const e = []; for (let i = 0; i < 16; i++) e.push([i, i + 1]); for (let i = 16; i < 32; i++) e.push([i % 15, i]); return e; })()],
    [32, (() => { const r = rng(77); const e = []; const seen = new Set(); let g = 0; while (e.length < 60 && g++ < 900) { const u = Math.floor(r() * 32), v = Math.floor(r() * 32); if (u === v) continue; const k = Math.min(u, v) + "-" + Math.max(u, v); if (seen.has(k)) continue; seen.add(k); e.push([u, v]); } return e; })()],
    [100, (() => { const r = rng(78); const e = []; const seen = new Set(); let g = 0; while (e.length < 250 && g++ < 2000) { const u = Math.floor(r() * 100), v = Math.floor(r() * 100); if (u === v) continue; const k = Math.min(u, v) + "-" + Math.max(u, v); if (seen.has(k)) continue; seen.add(k); e.push([u, v]); } return e; })()]
  ];
  for (const [n, e] of battery) {
    const rounds = ccHookRounds(n, e);
    assert(rounds <= 6, `CC 轮数 n=${n}: ${rounds}`);
  }
});
check("审校/粒度模拟一致性：轮数单调增、单位窃取率与轮数/下界比单调减、轮数≥W/p", () => {
  const grains = [1, 2, 4, 8];
  const stats = grains.map(g => {
    const tr = scheduler.buildStealTrace({ depth: 3, p: 3, grain: g, seed: 5 });
    let steals = 0;
    for (const s of tr.steps) if (s.phase === "round") for (const e of (s.data.events || [])) if (e.type === "steal") steals++;
    const W = tr.meta.totalWork;
    return { g, rounds: tr.steps[tr.steps.length - 1].data.round, W, steals, perUnit: steals / W, ratio: tr.steps[tr.steps.length - 1].data.round / (W / 3) };
  });
  for (let i = 1; i < stats.length; i++) {
    assert(stats[i].rounds >= stats[i - 1].rounds, "轮数应随粒度不减");
    assert(stats[i].perUnit <= stats[i - 1].perUnit + 1e-9, "单位工作窃取率应随粒度不增");
    assert(stats[i].ratio <= stats[i - 1].ratio + 1e-9, "轮数/下界比应随粒度不增");
  }
  for (const s of stats) assert(s.rounds >= Math.ceil(s.W / 3), `轮数下界 g=${s.g}`);
  /* 与正文/练习引用的实测数字一致 */
  assert(stats[0].rounds === 7 && stats[3].rounds === 28, "轮数实测 7/28");
  assert(stats[0].steals === 6 && stats[3].steals === 15, "窃取实测 6/15");
});

/* ---------------- 汇总 ---------------- */
console.log("\n================ 自动验收结果 ================");
console.log(`通过 ${pass} 项，失败 ${fail} 项`);
if (fail) {
  console.log("\n失败明细：");
  failures.forEach(f => console.log("  ✗ " + f));
  process.exit(1);
} else {
  console.log("全部通过 ✓");
}
