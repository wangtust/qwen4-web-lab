/* viz/merge-viz.js —— 第 5 章：并行归并与排序网络（第二批）
   三种模式：并行归并（二分定位+子问题划分）、顺序归并基线、双调排序网络。 */
(function () {
  "use strict";
  var PC = window.PC, viz = PC.viz, util = PC.util;

  var CODE_PAR = [
    "// 并行归并（二路分治）：稳定合并两个有序序列",
    "merge(A, B, R):  若一侧为空 → 把另一侧整体拷贝到 R（基例，无比较）",
    "half ← ⌈(|A|+|B|)/2⌉",
    "(i, j) ← 双二分查找：找输出中点的分割位置        // 每次探测淘汰一半",
    "merge(A[0:i], B[0:j], R[0:half])  ∥  merge(A[i:], B[j:], R[half:])   // 并行",
    "两个子问题都完成 → 本层结束"
  ];
  var CODE_SEQ = [
    "// 顺序归并（基线）：依赖链长度 = 输出长度",
    "while A、B 都非空：",
    "  比较 A[pa] 与 B[pb]，取小者写入 R（相等取 A → 稳定）",
    "  pa++ 或 pb++",
    "把剩余一侧直接追加到 R"
  ];
  var CODE_BIT = [
    "// 双调排序网络（数据无关，适合硬件/SIMD）",
    "for size = 2, 4, …, n:",
    "  for dist = size/2, size/4, …, 1:        // 每个 (size,dist) 为一层",
    "    for i in parallel，其中 (i ⊕ dist) > i:   // 同层比较器下标互斥",
    "      按方向 compare-exchange(x[i], x[i⊕dist])   // (i & size)=0 → 升序",
    "层数 = log₂n·(log₂n+1)/2；比较器 = 层数 × n/2"
  ];

  PC.vizInit = PC.vizInit || {};
  PC.vizInit.merge = function (mount) {
    PC.stepper.create({
      mount: mount,
      id: "viz-merge",
      no: "图 5-1",
      title: "并行归并 与 双调排序网络",
      sub: "二分定位 · 子问题划分 · 同层比较为何能同时执行",
      inputs: [
        { id: "mode", label: "模式", type: "select", value: "parallel", options: [
          { value: "parallel", label: "并行归并（二分定位+分治）" },
          { value: "sequential", label: "顺序归并（基线）" },
          { value: "bitonic", label: "双调排序网络" }
        ] },
        { id: "A", label: "序列 A（有序）", type: "array", value: "1, 3, 5, 7", size: 14 },
        { id: "B", label: "序列 B（有序）", type: "array", value: "2, 4, 6, 8", size: 14 },
        { id: "arr", label: "网络输入（2 的幂长度）", type: "array", value: "5, 3, 8, 4, 2, 7, 1, 6", size: 16 }
      ],
      code: function (trace, inputs) {
        return inputs.mode === "bitonic" ? CODE_BIT : (inputs.mode === "sequential" ? CODE_SEQ : CODE_PAR);
      },
      codeTitle: "伪代码",
      build: function (inputs) {
        if (inputs.mode === "bitonic") {
          var arr = inputs.arr.filter(function (v) { return typeof v === "number"; });
          if (arr.length < 2 || (arr.length & (arr.length - 1)) !== 0) {
            return { steps: [{ phase: "error", codeLine: null, note: "双调网络要求输入长度为 2 的幂（4、8、16）。当前长度：" + arr.length + "。", data: {} }], meta: {} };
          }
          var tr = PCALG.merge.buildBitonicTrace(arr);
          tr.meta.mode = "bitonic";
          return tr;
        }
        var A = inputs.A.filter(function (v) { return typeof v === "number"; }).sort(function (a, b) { return a - b; });
        var B = inputs.B.filter(function (v) { return typeof v === "number"; }).sort(function (a, b) { return a - b; });
        if (A.length + B.length > 14) {
          return { steps: [{ phase: "error", codeLine: null, note: "为保持可读性，|A|+|B| 请 ≤ 14。当前：" + (A.length + B.length), data: {} }], meta: {} };
        }
        var tr2 = PCALG.merge.buildMergeTrace(A, B, inputs.mode);
        tr2.meta.mode = inputs.mode;
        tr2.meta.A = A; tr2.meta.B = B;
        return tr2;
      },
      render: function (ctx) {
        var c = ctx.canvas, d = ctx.step.data || {};
        var mode = ctx.trace.meta.mode;
        if (ctx.step.phase === "error") {
          c.appendChild(util.el("div", { class: "callout warn", html: util.esc(ctx.step.note) }));
          return;
        }
        if (mode === "bitonic") return renderBitonic(c, d, ctx);
        if (mode === "sequential") return renderSequential(c, d, ctx);
        return renderParallel(c, d, ctx);
      },
      stats: function (ctx) {
        var meta = ctx.trace.meta, d = ctx.step.data || {};
        if (meta.mode === "bitonic") {
          return [
            { label: "层", value: (d.layer || 0) + " / " + (meta ? (Math.log2(ctx.trace.meta.n || 8) * (Math.log2(ctx.trace.meta.n || 8) + 1) / 2) : "?") },
            { label: "本层比较器", value: d.comps ? d.comps.length : "–" },
            { label: "本层交换", value: d.swaps ? d.swaps.length : "–" },
            { label: "比较器总数", value: meta.comparators }
          ];
        }
        if (meta.mode === "parallel") {
          var doneNodes = (d.nodes || []).filter(function (x) { return x.status === "done"; }).length;
          return [
            { label: "子问题", value: (d.nodes || []).length + "（完成 " + doneNodes + "）" },
            { label: "元素比较（探测）", value: d.comparisons || 0 },
            { label: "输出已填", value: (d.out || []).filter(function (v) { return v != null; }).length + " / " + ((meta.A || []).length + (meta.B || []).length) }
          ];
        }
        return [
          { label: "已输出", value: (d.out || []).length + " / " + ((meta.A || []).length + (meta.B || []).length) },
          { label: "比较次数", value: d.cmp || 0 },
          { label: "指针", value: "pa=" + (d.pa != null ? d.pa : 0) + ", pb=" + (d.pb != null ? d.pb : 0) }
        ];
      },
      table: function (ctx) {
        var d = ctx.step.data || {};
        var mode = ctx.trace.meta.mode;
        if (ctx.step.phase === "error") return null;
        if (mode === "bitonic") {
          if (!d.comps) return null;
          return {
            caption: "第 " + d.layer + " 层（size=" + d.size + "，dist=" + d.dist + "）比较器明细——下标互斥，可同时执行",
            head: ["比较器", "i", "j = i⊕dist", "方向", "交换前 (x[i], x[j])", "交换后"],
            rows: d.comps.slice(0, 10).map(function (cp, k) {
              var b = d.before ? [d.before[cp.i], d.before[cp.j]] : ["–", "–"];
              var af = d.a ? [d.a[cp.i], d.a[cp.j]] : b;
              var diff = af[0] !== b[0] || af[1] !== b[1];
              return ["#" + (k + 1), cp.i, cp.j, cp.asc ? "升序" : "降序", "(" + b[0] + ", " + b[1] + ")", "(" + af[0] + ", " + af[1] + ")" + (diff ? " 交换" : " 不变")];
            })
          };
        }
        if (mode === "parallel") {
          if (d.probe) {
            var p = d.probe;
            return { caption: "二分定位探测", head: ["候选区间", "中点 i", "A[i−1]", "B[half−i]", "判定"], rows: [["[" + p.lo + ", " + p.hi + "]", p.mid, p.cmpA, p.cmpB, p.goRight ? "A[i−1] ≤ B[half−i] → lo ← i" : "A[i−1] > B[half−i] → hi ← i−1"]] };
          }
          if (d.nodes && d.nodes.length) {
            return {
              caption: "子问题状态",
              head: ["子问题", "深度", "状态", "分割 (i, j)"],
              rows: d.nodes.map(function (nd) {
                return [nd.label, nd.depth, nd.status === "active" ? { t: "进行中", cls: "changed" } : (nd.status === "done" ? { t: "完成", cls: "" } : (nd.status === "split" ? { t: "已分割", cls: "" } : "等待")), nd.split ? "(" + nd.split.ia + ", " + nd.split.ib + ")" : "–"];
              })
            };
          }
          return null;
        }
        /* sequential */
        if (d.final) {
          return { caption: "顺序归并完成", head: ["输出", "值"], rows: [[("R[0.." + (d.out.length - 1) + "]"), JSON.stringify(d.out)], ["比较次数", d.cmp]] };
        }
        return { caption: "指针状态", head: ["pa", "pb", "A[pa]", "B[pb]", "本步取"], rows: [["[" + (d.pa || 0) + "]", "[" + (d.pb || 0) + "]", d.pa < (ctx.trace.meta.A || []).length ? (ctx.trace.meta.A[d.pa]) : "–", d.pb < (ctx.trace.meta.B || []).length ? (ctx.trace.meta.B[d.pb]) : "–", d.took != null ? d.took : "–"]] };
      },
      legend: [
        { label: "并行归并：当前子问题", cls: "pair" },
        { label: "写入", cls: "write-dst" },
        { label: "升序比较器", cls: "pair" },
        { label: "降序比较器", cls: "read-src" },
        { label: "本轮交换", cls: "changed-now" }
      ],
      footnote: "并行归并的并行度来自「分割后的子问题互不依赖」：二分定位 O(log n) 轮，递归 log n 层 → 跨度 O(log² n)（S2 §5.1）；改用 √n 路分治可压到 O(log n)（Bound 4.1）。双调网络：同层比较器两两不共享下标（表格可验证），所以一层内所有比较可以真正同时执行——这是「比较器网络」与「数据相关分支」的本质区别；代价是比较器总数 Θ(n log² n) 且不稳定。"
    });
  };

  function renderParallel(c, d, ctx) {
    var meta = ctx.trace.meta;
    /* 输出行 */
    var outShown = (d.out || []).map(function (v) { return v == null ? "·" : v; });
    var om = {};
    (d.out || []).forEach(function (v, i) { if (v != null) om[i] = "write-dst"; });
    c.appendChild(viz.arrRow("R =", outShown, { marks: om, fmt: function (v) { return String(v); } }));
    c.appendChild(viz.arrRow("A =", meta.A || [], {}));
    c.appendChild(viz.arrRow("B =", meta.B || [], {}));

    /* 子问题树（按 DFS 先序排 x，深度排 y） */
    if (d.nodes && d.nodes.length) {
      var W = Math.max(360, d.nodes.length * 74 + 30);
      var maxDepth = Math.max.apply(null, d.nodes.map(function (x) { return x.depth; }).concat([0]));
      var H = (maxDepth + 1) * 52 + 20;
      var svg = util.svgEl("svg", { class: "dag-svg", viewBox: "0 0 " + W + " " + H, width: "100%", style: "max-width:" + W + "px;margin-top:0.6em", role: "img", "aria-label": "归并子问题树" });
      var X = function (nd) { return 40 + nd.id * 74; };
      var Y = function (nd) { return 20 + nd.depth * 52; };
      d.nodes.forEach(function (nd) {
        if (nd.parent >= 0) {
          var p = d.nodes.filter(function (x) { return x.id === nd.parent; })[0];
          if (p) svg.appendChild(util.svgEl("line", { x1: X(p), y1: Y(p) + 14, x2: X(nd), y2: Y(nd) - 14, stroke: nd.status !== "pending" ? "#177066" : "#bfc4b7", "stroke-width": nd.status === "active" ? 2.4 : 1.5 }));
        }
      });
      d.nodes.forEach(function (nd) {
        var g = util.svgEl("g");
        var fill = nd.status === "active" ? "#f2ddd7" : (nd.status === "done" ? "#d9e9e5" : "#ffffff");
        var stroke = nd.status === "active" ? "#bf3f2b" : (nd.status === "done" ? "#0e4f48" : "#bfc4b7");
        g.appendChild(util.svgEl("rect", { x: X(nd) - 32, y: Y(nd) - 13, width: 64, height: 26, rx: 4, fill: fill, stroke: stroke, "stroke-width": nd.status === "active" ? 2.4 : 1.4 }));
        var t = util.svgEl("text", { x: X(nd), y: Y(nd) + 4, "text-anchor": "middle", style: "font-family:var(--font-mono);font-size:9.5px" });
        var parts = nd.label.match(/A\[(\d+):(\d+)\] × B\[(\d+):(\d+)\]/);
        t.textContent = parts ? ("A" + parts[1] + "-" + parts[2] + "·B" + parts[3] + "-" + parts[4]) : nd.label.slice(0, 12);
        g.appendChild(t);
        var ti = util.svgEl("title"); ti.textContent = nd.label + "（" + nd.status + "）"; g.appendChild(ti);
        svg.appendChild(g);
      });
      c.appendChild(svg);
    }

    /* 探测详情 */
    if (d.probe) {
      var p = d.probe;
      c.appendChild(util.el("div", { class: "callout", style: "margin-top:0.6em", html: "<span class='callout-title'>二分定位（双二分查找）</span>候选 i ∈ [" + p.lo + ", " + p.hi + "]，探测 i = " + p.mid + "：比较 A[i−1] = <b>" + fmtB(p.cmpA) + "</b> 与 B[half−i] = <b>" + fmtB(p.cmpB) + "</b> → " + (p.goRight ? "分割点右移（lo ← " + p.mid + "）" : "分割点左移（hi ← " + (p.mid - 1) + "）") + "。每次探测淘汰一半候选。" }));
    }
  }
  function fmtB(v) { return v === Infinity ? "+∞" : (v === -Infinity ? "−∞" : String(v)); }

  function renderSequential(c, d, ctx) {
    var meta = ctx.trace.meta;
    var outShown = (d.out || []).map(String);
    var om = {};
    if (d.took != null) om[(d.out || []).length - 1] = "write-dst";
    c.appendChild(viz.arrRow("R =", outShown, { marks: om }));
    var am = {}, bm = {};
    if (d.pa != null && d.pa < (meta.A || []).length) am[d.pa] = "read-src";
    if (d.pb != null && d.pb < (meta.B || []).length) bm[d.pb] = "read-src";
    c.appendChild(viz.arrRow("A =", meta.A || [], { marks: am, sub: (meta.A || []).map(function (_, i) { return i === d.pa ? "pa" : ""; }) }));
    c.appendChild(viz.arrRow("B =", meta.B || [], { marks: bm, sub: (meta.B || []).map(function (_, i) { return i === d.pb ? "pb" : ""; }) }));
    c.appendChild(util.el("div", { style: "font-size:0.8rem;color:var(--ink-3);margin-top:0.4em", text: "每步只比较一对队首元素——这条依赖链长度为输出长度 n，是顺序归并的跨度瓶颈。" }));
  }

  function renderBitonic(c, d, ctx) {
    if (!d.a) return;
    var marks = {};
    (d.comps || []).forEach(function (cp) { marks[cp.i] = cp.asc ? "pair" : "read-src"; marks[cp.j] = cp.asc ? "pair" : "read-src"; });
    var changed = (d.swaps || []).reduce(function (acc, s) { acc.push(s.i, s.j); return acc; }, []);
    c.appendChild(viz.arrRow("before =", d.before || d.a, { fmt: function (v) { return String(v); } }));
    c.appendChild(viz.arrRow("x =", d.a, { marks: marks, changed: changed, fmt: function (v) { return String(v); } }));
    if (d.comps) {
      c.appendChild(util.el("div", { style: "font-family:var(--font-mono);font-size:0.76rem;color:var(--ink-2);margin-top:0.5em;line-height:1.7", text: "本层比较器：" + d.comps.slice(0, 12).map(function (cp) { return "(" + cp.i + "," + cp.j + ")" + (cp.asc ? "↑" : "↓"); }).join(" ") + (d.comps.length > 12 ? " …" : "") }));
    }
  }
}());
