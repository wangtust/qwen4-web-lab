/* viz/graph-viz.js —— 第 6 章：BFS 与连通分量（第二批）
   BFS：可选起点，显示前沿、访问标记、重复发现和去重；路径图 vs 星形图对比轮数。
   CC：hook（合并）与 compress（指针跳跃压缩）演示。 */
(function () {
  "use strict";
  var PC = window.PC, viz = PC.viz, util = PC.util;

  var PRESETS = {
    path8: { label: "路径图 P8", n: 8, edges: "0-1,1-2,2-3,3-4,4-5,5-6,6-7" },
    star6: { label: "星形图 S6", n: 6, edges: "0-1,0-2,0-3,0-4,0-5" },
    cycle6: { label: "环图 C6", n: 6, edges: "0-1,1-2,2-3,3-4,4-5,5-0" },
    tree9: { label: "二叉树 T9", n: 9, edges: "0-1,0-2,1-3,1-4,2-5,2-6,5-7,5-8" },
    k5: { label: "完全图 K5", n: 5, edges: "0-1,0-2,0-3,0-4,1-2,1-3,1-4,2-3,2-4,3-4" },
    twoComp: { label: "两个连通分量", n: 8, edges: "0-1,1-2,2-3,4-5,5-6,6-4" },
    custom: { label: "自定义…", n: 6, edges: "0-1,1-2,2-0,2-3" }
  };

  function positionsFor(preset, n) {
    var W = 560, H = 300, pad = 36;
    if (preset === "path8") return viz.linePositions(n, W, H, pad);
    if (preset === "star6") return viz.starPositions(n, W, H, pad);
    return viz.circlePositions(n, W, H, pad);
  }

  function randEdges(n, seed) {
    var r = util.mulberry32(seed);
    var edges = [], seen = {};
    var target = Math.floor(n * 1.3);
    var guard = 0;
    while (edges.length < target && guard++ < 400) {
      var u = Math.floor(r() * n), v = Math.floor(r() * n);
      if (u === v) continue;
      var k = Math.min(u, v) + "-" + Math.max(u, v);
      if (seen[k]) continue;
      seen[k] = 1;
      edges.push([u, v]);
    }
    return edges.map(function (e) { return e[0] + "-" + e[1]; });
  }

  PC.vizInit = PC.vizInit || {};
  PC.vizInit.graph = function (mount) {
    PC.stepper.create({
      mount: mount,
      id: "viz-graph",
      no: "图 6-2",
      title: "分层 BFS 与连通分量（hook + compress）",
      sub: "前沿 · 去重 · 合并与压缩",
      inputs: [
        { id: "algo", label: "算法", type: "select", value: "bfs", options: [{ value: "bfs", label: "分层 BFS" }, { value: "cc", label: "连通分量" }] },
        { id: "preset", label: "图预设", type: "select", value: "path8", options: Object.keys(PRESETS).map(function (k) { return { value: k, label: PRESETS[k].label }; }) },
        { id: "n", label: "顶点数（自定义/随机）", type: "number", min: 2, max: 14, value: 8 },
        { id: "edges", label: "边（a-b）", type: "text", value: PRESETS.path8.edges, size: 24 },
        { id: "seed", label: "随机种子", type: "number", value: 7 },
        { id: "start", label: "BFS 起点", type: "number", min: 0, max: 13, value: 0 }
      ],
      code: function (trace, inputs) {
        if (inputs.algo === "cc") return [
          "// 连通分量：hook-and-compress（每轮两阶段）",
          "hook：对每条边 (u,v) 并行：快照根 ru、rv；不同 → 提议把较大根挂到较小根下（冲突取最小，保证无环）",
          "repeat：",
          "compress：parent[v] ← parent[parent[v]]（指针跳跃），直到每个节点直连根",
          "until 一整轮 hook 无合并；最后 label[v] ← root(v)，按 label 分组"
        ];
        return [
          "// 分层同步 BFS（test-and-set 去重）",
          "visited[start] ← true；frontier ← {start}；dist[start] ← 0",
          "while frontier ≠ ∅：",
          "  next ← ∅；对 u ∈ frontier、v ∈ N(u) 并行：",
          "    if testAndSet(visited[v])：parent[v] ← u；dist[v] ← dist[u]+1；next ∪ {v}",
          "    else：记录一次重复发现（去重，不重复入树）",
          "  frontier ← next"
        ];
      },
      codeTitle: "伪代码",
      build: function (inputs) {
        var algo = inputs.algo;
        var preset = inputs.preset;
        var n, edgesText;
        if (preset === "random") {
          n = Math.max(2, Math.min(14, inputs.n | 0));
          edgesText = randEdges(n, inputs.seed).join(",");
        } else if (preset === "custom") {
          n = Math.max(2, Math.min(14, inputs.n | 0));
          edgesText = inputs.edges;
        } else {
          n = PRESETS[preset].n;
          edgesText = PRESETS[preset].edges;
        }
        var edges;
        try { edges = PCALG.scheduler.parseDAG(n, edgesText); }
        catch (e) {
          return { steps: [{ phase: "error", codeLine: null, note: "边解析失败：" + e.message, data: {} }], meta: {} };
        }
        /* 无向图：parseDAG 按有向解析，这里把边视为无向（ adjacency 双向） */
        try {
          if (algo === "bfs") {
            var tr = PCALG.graphs.buildBFSTrace(n, edges, Math.min(inputs.start | 0, n - 1));
            tr.meta.mode = "bfs"; tr.meta.preset = preset; tr.meta.n = n;
            return tr;
          }
          var tr2 = PCALG.graphs.buildCCTrace(n, edges);
          tr2.meta.mode = "cc"; tr2.meta.preset = preset; tr2.meta.n = n; tr2.meta._edges = edges;
          return tr2;
        } catch (e2) {
          return { steps: [{ phase: "error", codeLine: null, note: "算法错误：" + e2.message, data: {} }], meta: { mode: algo } };
        }
      },
      render: function (ctx) {
        var c = ctx.canvas, d = ctx.step.data || {};
        var meta = ctx.trace.meta;
        if (ctx.step.phase === "error") {
          c.appendChild(util.el("div", { class: "callout warn", html: util.esc(ctx.step.note) }));
          return;
        }
        var edges = [];
        /* 从 trace 重建边列表（BFS: meta 无 edges → 用 steps 无法重建；改从 meta.adj） */
        if (meta.mode === "bfs") {
          for (var u = 0; u < meta.n; u++) meta.adj[u].forEach(function (v) { if (u < v) edges.push([u, v]); });
        } else {
          /* CC：用 parent 森林 + 原边（原边未存入 meta → 从 hook 步骤的 edgeInfo 取） */
          edges = ctx.trace.meta._edges || [];
        }
        var positions = positionsFor(meta.preset === "random" ? "circle" : meta.preset, meta.n);
        var svgOpts = { positions: positions, width: 560, height: 300, r: 15 };

        if (meta.mode === "bfs") {
          var inFrontier = {};
          (d.frontier || []).forEach(function (v) { inFrontier[v] = 1; });
          var disc = {};
          (d.discovered || []).forEach(function (x) { disc[x.v] = 1; });
          svgOpts.nodeClass = function (v) {
            if (v === meta.start && ctx.step.phase === "intro") return "root frontier";
            if (inFrontier[v]) return "frontier";
            if (disc[v]) return "selected";
            if (d.visited && d.visited[v]) return "visited";
            return "";
          };
          svgOpts.nodeSub = function (v) { return d.dist && d.dist[v] >= 0 ? "d=" + d.dist[v] : ""; };
          svgOpts.treeEdges = [];
          if (d.parent) for (var w = 0; w < d.parent.length; w++) if (d.parent[w] >= 0) svgOpts.treeEdges.push(d.parent[w] + ">" + w);
          svgOpts.title = function (v) {
            var s = "v" + v;
            if (d.dist && d.dist[v] >= 0) s += "，dist=" + d.dist[v] + "，parent=" + (d.parent[v] >= 0 ? "v" + d.parent[v] : "–");
            var coll = (d.collisions || []).filter(function (x) { return x.v === v; });
            if (coll.length) s += "，本轮重复发现：" + coll.map(function (x) { return "v" + x.proposer + " 与 v" + x.winner + " 竞争"; }).join("；");
            return s;
          };
          c.appendChild(viz.graphSVG(meta.n, edges, svgOpts));
          if (d.collisions && d.collisions.length) {
            c.appendChild(util.el("div", { class: "callout warn", style: "margin-top:0.5em", html: "<span class='callout-title'>本轮重复发现（去重）</span>" + d.collisions.map(function (x) { return "v" + x.v + " 同时被 v" + x.proposer + " 和 v" + x.winner + " 提议——test-and-set 只让一人认领（v" + x.winner + "），其余看到「已访问」而放弃。"; }).join("<br>") }));
          }
        } else {
          /* CC */
          var treeE = [];
          if (d.parent) for (var v2 = 0; v2 < d.parent.length; v2++) if (d.parent[v2] !== v2) treeE.push(v2 + ">" + d.parent[v2]);
          svgOpts.nodeClass = function (v) { return ""; };
          svgOpts.nodeSub = function (v) { return d.parent ? "p=" + d.parent[v] : ""; };
          svgOpts.treeEdges = treeE;
          svgOpts.title = function (v) { return "v" + v + "，parent=" + (d.parent ? d.parent[v] : v); };
          c.appendChild(viz.graphSVG(meta.n, edges, svgOpts));
          if (d.merges && d.merges.length) {
            c.appendChild(util.el("div", { class: "callout key", style: "margin-top:0.5em", html: "<span class='callout-title'>本轮合并（hook）</span>" + d.merges.map(function (m) { return "根 v" + m.a + " 挂到根 v" + m.b; }).join("；") }));
          }
          if (d.phase === "compress" && d.cj) {
            c.appendChild(util.el("div", { style: "font-size:0.8rem;color:var(--ink-3);margin-top:0.4em", text: "compress 第 " + d.cj + " 跳：parent[v] ← parent[parent[v]]（青色边 = 当前森林）。" }));
          }
        }
      },
      stats: function (ctx) {
        var d = ctx.step.data || {}, meta = ctx.trace.meta;
        if (ctx.step.phase === "error") return [];
        if (meta.mode === "bfs") {
          var reached = d.visited ? d.visited.filter(Boolean).length : 0;
          return [
            { label: "轮数", value: d.round || 0, cls: "accent" },
            { label: "前沿大小", value: (d.frontier || []).length },
            { label: "已访问", value: reached + " / " + meta.n },
            { label: "累计重复发现", value: (ctx.trace.steps.slice(0, ctx.i + 1).reduce(function (s, x) { return s + ((x.data && x.data.collisions) ? x.data.collisions.length : 0); }, 0)) }
          ];
        }
        return [
          { label: "外轮", value: d.outer || 0, cls: "accent" },
          { label: "阶段", value: d.phase === "hook" ? "hook" : (d.phase === "compress" ? "compress" : (d.phase === "result" ? "结束" : "初始")) },
          { label: "本轮合并", value: (d.merges || []).length },
          { label: "分量数", value: meta.comps ? meta.comps.length : "?" }
        ];
      },
      table: function (ctx) {
        var d = ctx.step.data || {}, meta = ctx.trace.meta;
        if (ctx.step.phase === "error" || !d) return null;
        if (meta.mode === "bfs") {
          if (!d.visited) return null;
          var rows = [];
          for (var v = 0; v < meta.n; v++) {
            var note = "";
            var coll = (d.collisions || []).filter(function (x) { return x.v === v; })[0];
            var disc = (d.discovered || []).filter(function (x) { return x.v === v; })[0];
            if (disc) note = "本轮新访问（← v" + disc.from + "）";
            else if (coll) note = "重复发现：v" + coll.proposer + " 认领给 v" + coll.winner;
            else if (d.visited[v]) note = "已访问";
            else note = "未到达";
            rows.push(["v" + v, d.visited[v] ? "✓" : "–", d.dist && d.dist[v] >= 0 ? d.dist[v] : "–", d.parent && d.parent[v] >= 0 ? "v" + d.parent[v] : "–", note]);
          }
          return { caption: "第 " + (d.round || 0) + " 轮后状态", head: ["顶点", "visited", "dist", "parent", "本轮事件"], rows: rows };
        }
        if (!d.parent) return null;
        function findR(x) { var y = x; while (d.parent[y] !== y) y = d.parent[y]; return y; }
        return {
          caption: d.phase === "result" ? "稳定：parent 森林即分量生成树" : "第 " + (d.outer || 0) + " 轮 · " + (d.phase === "hook" ? "hook 后" : "compress 第 " + (d.cj || "?") + " 跳后"),
          head: ["顶点", "parent", "根（label）", "说明"],
          rows: d.parent.map(function (p, i) {
            var r = findR(i);
            var note = p === i ? (r === i ? "根" : "") : "";
            return ["v" + i, "v" + p, "v" + r, note];
          })
        };
      },
      legend: [
        { label: "前沿（本轮展开）", cls: "fr" },
        { label: "本轮新访问", cls: "sel" },
        { label: "已访问", cls: "vis" },
        { label: "树边 / parent 边（青色）", cls: "line teal" }
      ],
      footnote: "对比轮数：路径图从端点出发要 n−1 轮（同步 BFS 的轮数 = 离心率）；星形图从中心出发只要 1 轮、从叶子出发 2 轮——换预设试试。连通分量：观察 hook 如何快速合并、compress 如何把树压扁；本站教学版实测 2–4 个外轮收敛（n≤100，见 verify.mjs 轮数断言），最坏情况理论界与本站未证明——hook+compress 族理论界见 [S18]，线性工作现代算法见 [S21]。"
    });
  };
}());
