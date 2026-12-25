/* viz/dag-viz.js —— 第 2 章：DAG 与处理器调度（第一批必做图解）
   改变 p，观察就绪任务、关键路径、各处理器时间线、空闲原因与理论下界。 */
(function () {
  "use strict";
  var PC = window.PC, viz = PC.viz, util = PC.util;

  var PRESETS = {
    sumtree: { label: "求和树（8 叶，15 任务）", n: 15, edges: "0-8,1-8,2-9,3-9,4-10,5-10,6-11,7-11,8-12,9-12,10-13,11-13,12-14,13-14" },
    chain: { label: "链（6 任务，跨度=工作量）", n: 6, edges: "0-1,1-2,2-3,3-4,4-5" },
    diamond: { label: "扇出扇入（菱形）", n: 6, edges: "0-1,0-2,0-3,1-4,2-4,3-4,4-5" },
    custom: { label: "自定义…", n: 6, edges: "0-1,0-2,1-3,2-3,3-4" }
  };

  PC.vizInit = PC.vizInit || {};
  PC.vizInit.dag = function (mount) {
    var CODE = [
      "// 贪心（表）调度：处理器有空且就绪任务存在时绝不空闲",
      "1  done ← ∅；ready ← {v : v 的所有前驱 ∈ done}",
      "2  while done ≠ V：",
      "3    并行地：每个空闲处理器 P 从 ready 任取一个任务执行",
      "4    done ← done ∪ {已完成}；ready ← 重算",
      "// 下界 max(W/p, S)；贪心上界 W/p + S（定理 8.1）"
    ];

    PC.stepper.create({
      mount: mount,
      id: "viz-dag",
      no: "图 2-1",
      title: "DAG 与处理器调度",
      sub: "贪心调度：实际长度 对照 理论下界/上界",
      inputs: [
        { id: "preset", label: "DAG", type: "select", value: "sumtree", options: Object.keys(PRESETS).map(function (k) { return { value: k, label: PRESETS[k].label }; }) },
        { id: "n", label: "顶点数", type: "number", min: 1, max: 24, value: 15 },
        { id: "edges", label: "边（a-b 表示 a→b）", type: "text", value: PRESETS.sumtree.edges, size: 28 },
        { id: "p", label: "处理器 p", type: "range", min: 1, max: 8, step: 1, value: 4 }
      ],
      code: CODE,
      codeTitle: "贪心调度",
      build: function (inputs) {
        var pre = PRESETS[inputs.preset] || PRESETS.sumtree;
        var n = inputs.preset === "custom" ? Math.max(1, Math.min(24, inputs.n | 0)) : pre.n;
        var edges = inputs.preset === "custom" ? inputs.edges : pre.edges;
        try {
          return PCALG.scheduler.buildDAGTrace(n, edges, Math.max(1, Math.min(8, inputs.p | 0)));
        } catch (e) {
          return {
            steps: [{ phase: "error", codeLine: null, note: "输入有误：" + e.message + "。请检查边格式（如 0-1, 1-2）与顶点数；图必须无环。", data: { t: 0, running: [], idle: [], ready: [], doneCount: 0, critical: [], height: [], error: true } }],
            meta: { n: n, p: inputs.p, W: 0, S: 0, makespan: 0, lb: 0, ub: 0, critical: [], height: [] }
          };
        }
      },
      render: function (ctx) {
        var c = ctx.canvas, d = ctx.step.data;
        if (d.error) {
          c.appendChild(util.el("div", { class: "callout warn", html: "<span class='callout-title'>输入有误</span>" + util.esc(d.note || "请检查输入") }));
          return;
        }
        var tr = ctx.trace, meta = tr.meta;
        /* 已完成集合（截至当前步） */
        var done = {}, runningSet = {};
        for (var i = 0; i <= ctx.i; i++) {
          var s = tr.steps[i];
          if (!s.data || s.data.error) continue;
          (s.data.running || []).forEach(function (r) { done[r.task] = true; });
        }
        (d.running || []).forEach(function (r) { runningSet[r.task] = true; delete done[r.task]; });
        var doneArr = [], runArr = [];
        for (var v = 0; v < meta.n; v++) { doneArr[v] = !!done[v]; runArr[v] = !!runningSet[v]; }
        var doneEdges = [];
        meta.edges.forEach(function (e) { if (done[e[0]] && done[e[1]]) doneEdges.push(e[0] + ">" + e[1]); });

        var wrap = util.el("div", { style: "display:flex;gap:1rem;flex-wrap:wrap" });
        var left = util.el("div", { style: "flex:1 1 22rem;min-width:16rem" });
        left.appendChild(viz.dagSVG(meta.n, meta.edges, {
          critical: meta.critical, done: doneArr, running: runArr, doneEdges: doneEdges,
          label: function (v) { return "T" + v; },
          sub: function (v) { return meta.height ? "h=" + meta.height[v] : ""; },
          title: function (v) { return "任务 T" + v + (meta.critical.indexOf(v) >= 0 ? "（关键路径）" : "") + (doneArr[v] ? "（已完成）" : ""); },
          aria: "任务依赖 DAG"
        }));
        wrap.appendChild(left);

        /* 时间线 */
        var right = util.el("div", { style: "flex:1 1 24rem;min-width:18rem" });
        var total = Math.max(meta.makespan || meta.W, 1);
        var rows = [];
        for (var q = 0; q < meta.p; q++) rows.push({ label: "P" + q, slots: [] });
        for (var i2 = 0; i2 <= ctx.i; i2++) {
          var s2 = tr.steps[i2];
          if (!s2 || s2.phase !== "round") continue;
          (s2.data.running || []).forEach(function (r) {
            rows[r.proc].slots.push({ t0: s2.data.t - 1, t1: s2.data.t, cls: viz.procClass(r.proc), text: "T" + r.task, title: "第 " + s2.data.t + " 轮：P" + r.proc + " 执行 T" + r.task });
          });
          (s2.data.idle || []).forEach(function (id) {
            rows[id.proc].slots.push({ t0: s2.data.t - 1, t1: s2.data.t, cls: "idle", text: "", title: "第 " + s2.data.t + " 轮：P" + id.proc + " 空闲——" + id.reason });
          });
        }
        right.appendChild(viz.timeline(rows, total));
        right.appendChild(util.el("div", { style: "font-size:0.78rem;color:var(--ink-3);margin-top:0.3em", text: "实心 = 执行任务（编号 T#）；斜纹 = 空闲（悬停查看原因）。" }));
        wrap.appendChild(right);
        c.appendChild(wrap);
      },
      stats: function (ctx) {
        var meta = ctx.trace.meta, d = ctx.step.data;
        if (d.error) return [];
        var chips = [
          { label: "工作量 W", value: meta.W },
          { label: "跨度 S（关键路径）", value: meta.S },
          { label: "下界 max(W/p, S)", value: (Math.round(meta.lb * 100) / 100).toFixed(2) },
          { label: "贪心上界 W/p + S", value: (Math.round(meta.ub * 100) / 100).toFixed(2) }
        ];
        chips.push({ label: "当前轮 t", value: d.t, cls: "accent" });
        if (ctx.step.phase === "summary") chips.push({ label: "实际长度 T", value: meta.makespan, cls: "teal" });
        return chips;
      },
      table: function (ctx) {
        var d = ctx.step.data, meta = ctx.trace.meta;
        if (d.error) return null;
        if (ctx.step.phase === "intro") {
          return { caption: "DAG 概况", head: ["量", "值", "含义"], rows: [
            ["W（任务数）", meta.W, "总工作量"],
            ["S（关键路径）", meta.S, "跨度：无限处理器时的时间"],
            ["p", meta.p, "处理器数"],
            ["max(W/p, S)", (Math.round(meta.lb * 100) / 100).toFixed(2), "任何调度的时间下界"],
            ["W/p + S", (Math.round(meta.ub * 100) / 100).toFixed(2), "贪心调度的时间上界"]
          ] };
        }
        if (ctx.step.phase === "summary") {
          return { caption: "调度结果", head: ["量", "值"], rows: [
            ["实际调度长度 T", meta.makespan],
            ["理论下界 max(W/p, S)", (Math.round(meta.lb * 100) / 100).toFixed(2)],
            ["贪心上界 W/p + S", (Math.round(meta.ub * 100) / 100).toFixed(2)],
            ["下界取整 ⌈max(W/p,S)⌉", Math.ceil(meta.lb)],
            ["T − 下界（取整）", meta.makespan - Math.ceil(meta.lb)],
            ["处理器时间效率 W/(p·T)", (Math.round(meta.W / (meta.p * meta.makespan) * 1000) / 1000)]
          ] };
        }
        var rows = [];
        for (var q = 0; q < meta.p; q++) {
          var run = (d.running || []).filter(function (r) { return r.proc === q; })[0];
          var idl = (d.idle || []).filter(function (x) { return x.proc === q; })[0];
          rows.push(["P" + q, run ? "执行 T" + run.task + (meta.critical.indexOf(run.task) >= 0 ? "（关键）" : "") : "空闲", idl ? idl.reason : (run ? "—" : "—"), (d.ready || []).length ? d.ready.join(",") : "∅"]);
        }
        return { caption: "第 " + d.t + " 轮：就绪集 = {" + (d.ready || []).join(", ") + "}，已完成 " + d.doneCount + " / " + meta.W, head: ["处理器", "动作", "空闲原因", "本轮开始时的就绪集"], rows: rows };
      },
      legend: [
        { label: "关键路径节点", cls: "" },
        { label: "已完成", cls: "selected" }
      ],
      footnote: "操作提示：拖动「处理器 p」滑块后重新播放，比较不同 p 下的实际长度与下界。把 DAG 换成「链」：S = W，加处理器完全无效（下界就是 S）；换成「求和树」：W/S ≈ n/log n，扩展性好得多。红色节点/边构成关键路径——它上面的任务一个都不能晚。"
    });
  };
}());
