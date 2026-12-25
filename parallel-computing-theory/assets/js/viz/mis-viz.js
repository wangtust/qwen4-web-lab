/* viz/mis-viz.js —— 第 6 章：随机化极大独立集（Luby，第二批）
   固定随机种子，显示候选、冲突消解、选中点与邻居移除；检查独立性与极大性。 */
(function () {
  "use strict";
  var PC = window.PC, viz = PC.viz, util = PC.util;

  var PRESETS = {
    path8: { label: "路径图 P8", n: 8, edges: "0-1,1-2,2-3,3-4,4-5,5-6,6-7" },
    star6: { label: "星形图 S6", n: 6, edges: "0-1,0-2,0-3,0-4,0-5" },
    cycle6: { label: "环图 C6", n: 6, edges: "0-1,1-2,2-3,3-4,4-5,5-0" },
    k5: { label: "完全图 K5", n: 5, edges: "0-1,0-2,0-3,0-4,1-2,1-3,1-4,2-3,2-4,3-4" },
    tree9: { label: "二叉树 T9", n: 9, edges: "0-1,0-2,1-3,1-4,2-5,2-6,5-7,5-8" },
    random: { label: "随机图…", n: 8, edges: "0-1,1-2,2-3,3-4,4-5,5-6,6-7,7-0,0-3,1-5" },
    custom: { label: "自定义…", n: 6, edges: "0-1,1-2,2-3,3-0" }
  };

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
      edges.push(u + "-" + v);
    }
    return edges;
  }

  PC.vizInit = PC.vizInit || {};
  PC.vizInit.mis = function (mount) {
    PC.stepper.create({
      mount: mount,
      id: "viz-mis",
      no: "图 6-3",
      title: "随机化极大独立集（Luby 算法）",
      sub: "固定种子 · 候选 → 冲突消解 → 选中与移除",
      inputs: [
        { id: "preset", label: "图", type: "select", value: "path8", options: Object.keys(PRESETS).map(function (k) { return { value: k, label: PRESETS[k].label }; }) },
        { id: "n", label: "顶点数（随机/自定义）", type: "number", min: 2, max: 14, value: 8 },
        { id: "edges", label: "边（a-b）", type: "text", value: PRESETS.path8.edges, size: 22 },
        { id: "seed", label: "随机种子", type: "number", value: 42, help: "同一种子结果完全一致；换种子观察入选集变化（但极大性始终成立）" }
      ],
      code: [
        "// Luby 随机化 MIS（固定种子 → 可复现）",
        "每轮：对每个活跃顶点 v 并行：ρ[v] ← random()",
        "  I ← { v : ρ[v] < min{ ρ[u] : u ∈ N(v) 且 u 活跃 } }   // 局部最小 → 入选",
        "  冲突消解：相邻两点中 ρ 大者被 ρ 小者否决 → I 必为独立集",
        "  移除 I ∪ N(I)（入选点及其活跃邻居），对剩余图递归",
        "无活跃顶点时结束；MIS = 各轮 I 之并（归纳保证极大性）"
      ],
      codeTitle: "伪代码",
      build: function (inputs) {
        var preset = inputs.preset;
        var n, edgesText;
        if (preset === "random") { n = Math.max(2, Math.min(14, inputs.n | 0)); edgesText = randEdges(n, inputs.seed).join(","); }
        else if (preset === "custom") { n = Math.max(2, Math.min(14, inputs.n | 0)); edgesText = inputs.edges; }
        else { n = PRESETS[preset].n; edgesText = PRESETS[preset].edges; }
        var edges;
        try { edges = PCALG.scheduler.parseDAG(n, edgesText); }
        catch (e) { return { steps: [{ phase: "error", codeLine: null, note: "边解析失败：" + e.message, data: {} }], meta: {} }; }
        try {
          var tr = PCALG.graphs.buildMISTrace(n, edges, inputs.seed | 0);
          tr.meta.preset = preset;
          return tr;
        } catch (e2) {
          return { steps: [{ phase: "error", codeLine: null, note: "算法错误：" + e2.message, data: {} }], meta: {} };
        }
      },
      render: function (ctx) {
        var c = ctx.canvas, d = ctx.step.data || {};
        var meta = ctx.trace.meta;
        if (ctx.step.phase === "error") {
          c.appendChild(util.el("div", { class: "callout warn", html: util.esc(ctx.step.note) }));
          return;
        }
        var stage = d.stage || ctx.step.phase;
        var misSet = {};
        (d.mis || (meta.mis || [])).forEach(function (v) { misSet[v] = 1; });
        var removedSet = d.removedSet || {};
        var selectedSet = {};
        (d.selected || []).forEach(function (v) { selectedSet[v] = 1; });
        var blockedBy = {};
        (d.blocked || []).forEach(function (b) { blockedBy[b.v] = b.blocker; });

        var W = 560, H = 300, pad = 36;
        var positions = meta.preset === "path8" ? viz.linePositions(meta.n || 8, W, H, pad)
          : (meta.preset === "star6" ? viz.starPositions(meta.n || 6, W, H, pad)
            : viz.circlePositions(meta.n, W, H, pad));

        var svg = viz.graphSVG(meta.n, meta.adj ? undirectedEdges(meta) : [], {
          positions: positions, width: W, height: H, r: 15,
          nodeClass: function (v) {
            if (stage === "priority") return d.active && d.active[v] ? "" : "removed";
            if (stage === "select") {
              if (selectedSet[v]) return "selected";
              if (blockedBy[v] != null) return "candidate";
              return d.active && d.active[v] ? "" : "removed";
            }
            if (stage === "remove") {
              if (misSet[v]) return "selected";
              if (removedSet[v]) return "removed";
              return d.active && d.active[v] ? "" : "removed";
            }
            if (stage === "result" || ctx.step.phase === "result") return misSet[v] ? "selected" : "removed";
            return "";
          },
          nodeSub: function (v) {
            if (stage === "priority" && d.rho && d.rho[v] != null) return "ρ=" + String(d.rho[v]).slice(0, 6);
            if (stage === "select") {
              if (selectedSet[v]) return "入选";
              if (blockedBy[v] != null) return "被 v" + blockedBy[v] + " 否决";
              return "";
            }
            if (stage === "remove") return removedSet[v] === "selected" ? "入选" : (removedSet[v] === "neighbor" ? "邻域移除" : "");
            if (misSet[v]) return "MIS";
            return "";
          },
          removedEdges: [],
          title: function (v) {
            var s = "v" + v;
            if (d.rho && d.rho[v] != null) s += "，ρ = " + d.rho[v];
            if (misSet[v]) s += "（已入选 MIS）";
            return s;
          }
        });
        c.appendChild(svg);

        if (ctx.step.phase === "result") {
          c.appendChild(util.el("div", { class: "callout key", style: "margin-top:0.5em", html: "<span class='callout-title'>结果检查</span>MIS = {" + (meta.mis || []).slice().sort(function (a, b) { return a - b; }).join(", ") + "}，共 " + meta.mis.length + " 个顶点，" + meta.rounds + " 轮。独立性（集合内无边）：" + (meta.indepOk ? "✓" : "✗") + "；极大性（未入选者都有入选邻居）：" + (meta.maximalOk ? "✓" : "✗") + "。注意：极大 ≠ 最大——最大独立集是 NP-hard。" }));
        }
        if (stage === "select" && (d.blocked || []).length) {
          c.appendChild(util.el("div", { style: "font-size:0.8rem;color:var(--ink-2);margin-top:0.4em", text: "本轮被否决：" + d.blocked.map(function (b) { return "v" + b.v + "（ρ 大于邻居 v" + b.blocker + "）"; }).join("、") + "。相邻两点不可能同时是局部最小 → 入选集必独立。" }));
        }
      },
      stats: function (ctx) {
        var d = ctx.step.data || {}, meta = ctx.trace.meta;
        if (ctx.step.phase === "error") return [];
        var chips = [{ label: "轮", value: d.round || 0 }];
        if (d.active) chips.push({ label: "活跃顶点", value: d.active.filter(Boolean).length });
        if (d.selected) chips.push({ label: "本轮入选", value: d.selected.length, cls: "accent" });
        chips.push({ label: "MIS 累计", value: (d.mis || []).length, cls: "teal" });
        return chips;
      },
      table: function (ctx) {
        var d = ctx.step.data || {};
        var stage = d.stage || ctx.step.phase;
        if (ctx.step.phase === "error" || !d.active) return null;
        var meta = ctx.trace.meta;
        if (stage === "priority") {
          return { caption: "第 " + d.round + " 轮 · 随机优先级", head: ["顶点", "ρ[v]", "状态"], rows: d.active.map(function (act, v) { return ["v" + v, d.rho[v] != null ? d.rho[v] : "–", act ? "活跃" : { t: "已移除", cls: "pad" }]; }) };
        }
        if (stage === "select") {
          var blockedBy = {};
          (d.blocked || []).forEach(function (b) { blockedBy[b.v] = b.blocker; });
          return {
            caption: "第 " + d.round + " 轮 · 局部最小判定（冲突消解）",
            head: ["顶点", "ρ[v]", "判定"],
            rows: d.active.map(function (act, v) {
              if (!act) return ["v" + v, d.rho[v] != null ? d.rho[v] : "–", { t: "已移除", cls: "pad" }];
              if ((d.selected || []).indexOf(v) >= 0) return ["v" + v, d.rho[v], { t: "入选（局部最小）", cls: "changed" }];
              return ["v" + v, d.rho[v], "被 v" + blockedBy[v] + " 否决"];
            })
          };
        }
        if (stage === "remove") {
          return {
            caption: "第 " + d.round + " 轮 · 收缩（移除 I ∪ N(I)）",
            head: ["顶点", " fate"],
            rows: d.active.map(function (act, v) {
              var fate = (d.mis || []).indexOf(v) >= 0 ? "已入选 MIS" : (act ? "剩余活跃" : (d.removedSet && d.removedSet[v] === "neighbor" ? "因邻居入选被移除" : "已移除"));
              return ["v" + v, fate === "已入选 MIS" ? { t: fate, cls: "changed" } : (act ? fate : { t: fate, cls: "pad" })];
            })
          };
        }
        return null;
      },
      legend: [
        { label: "入选（局部最小）", cls: "sel" },
        { label: "被否决（候选）", cls: "cand" },
        { label: "移除（邻域收缩）", cls: "rem" }
      ],
      footnote: "换种子重跑：入选顶点会变，但「独立性 + 极大性」始终成立（最后一步自动检查）。理论：每轮期望移除至少一半的边（定理 6.2 [S2]），故 w.h.p. O(log m) 轮结束；每轮 O(n+m) 工作、O(log n) 跨度。极大 vs 最大：星形图从中心入选时 MIS = {中心}（极大），但 {所有叶子} 更大（最大，NP-hard）。"
    });
  };

  function undirectedEdges(meta) {
    var edges = [];
    for (var u = 0; u < meta.n; u++) (meta.adj[u] || []).forEach(function (v) { if (u < v) edges.push([u, v]); });
    return edges;
  }
}());
