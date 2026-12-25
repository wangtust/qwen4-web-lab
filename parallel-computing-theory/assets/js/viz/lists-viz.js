/* viz/lists-viz.js —— 第 6 章：指针跳跃与链表排名（第二批）
   每轮并排展示旧指针、新指针与累计距离；异步反例解释同步快照为何重要。 */
(function () {
  "use strict";
  var PC = window.PC, viz = PC.viz, util = PC.util;

  var CODE_SYNC = [
    "// 指针跳跃：链表排名（同步轮语义）",
    "初始：ptr[i] ← next[i]；dist[i] ← (ptr[i] = −1 ? 0 : 1)",
    "repeat until 所有 ptr = −1：            // 跨度 = 轮数",
    "  for i in parallel（全部读本轮开始时的旧值快照）：",
    "    q ← ptr[ptr[i]]；dist[i] ← dist[i] + dist[ptr[i]]；ptr[i] ← q",
    "rank[i] ← (n−1) − dist[i]"
  ];
  var CODE_ASYNC = [
    "// 反例：没有同步快照会发生什么",
    "// T0 读 dist[1]（旧值）之后、读 ptr[1] 之前，",
    "// T1 完成了本轮更新——T0 把「旧距离」和「新指针」拼在一起：",
    "ptr[0] ← 3（新）；dist[0] ← 2（旧距离 + 旧 dist[1]）",
    "// 距离与指针不再描述同一段路径 → 排名错误",
    "// 结论：轮次内必须所有读都发生在线性化点（快照）之前"
  ];

  function stateRow(label, values, opts) {
    opts = opts || {};
    var row = util.el("div", { class: "arr-row" });
    row.appendChild(util.el("span", { class: "arr-label", text: label }));
    values.forEach(function (v, i) {
      var cls = "cell" + (opts.marks && opts.marks[i] ? " " + opts.marks[i] : "") + (opts.changed && opts.changed.indexOf(i) >= 0 ? " changed-now" : "");
      var cell = util.el("span", { class: cls });
      cell.appendChild(util.el("span", { class: "cell-idx", text: "v" + i }));
      cell.appendChild(document.createTextNode(opts.fmt ? opts.fmt(v, i) : String(v)));
      if (opts.sub && opts.sub[i]) cell.appendChild(util.el("span", { class: "cell-idx", text: opts.sub[i] }));
      row.appendChild(cell);
    });
    return row;
  }

  PC.vizInit = PC.vizInit || {};
  PC.vizInit.lists = function (mount) {
    PC.stepper.create({
      mount: mount,
      id: "viz-lists",
      no: "图 6-1",
      title: "指针跳跃与链表排名",
      sub: "旧指针 · 新指针 · 累计距离（每轮并排）",
      inputs: [
        { id: "mode", label: "模式", type: "select", value: "sync", options: [{ value: "sync", label: "同步轮模拟" }, { value: "async", label: "异步反例（快照为何重要）" }] },
        { id: "shape", label: "链表", type: "select", value: "chain", options: [{ value: "chain", label: "链（自动生成）" }, { value: "custom", label: "自定义 next[]" }] },
        { id: "n", label: "长度 n", type: "range", min: 3, max: 12, step: 1, value: 8 },
        { id: "next", label: "next[]（−1 = 表尾）", type: "text", value: "1, 2, 3, 4, 5, 6, 7, -1", size: 20 }
      ],
      code: function (trace, inputs) { return inputs.mode === "async" ? CODE_ASYNC : CODE_SYNC; },
      codeTitle: "伪代码",
      build: function (inputs) {
        if (inputs.mode === "async") {
          return PCALG.lists.buildAsyncCounterexample();
        }
        var next;
        if (inputs.shape === "chain") {
          next = [];
          for (var i = 0; i < inputs.n - 1; i++) next.push(i + 1);
          next.push(-1);
        } else {
          next = util.parseArray(inputs.next || "");
        }
        try {
          return PCALG.lists.buildListTrace(next);
        } catch (e) {
          return { steps: [{ phase: "error", codeLine: null, note: "输入有误：" + e.message, data: {} }], meta: {} };
        }
      },
      render: function (ctx) {
        var c = ctx.canvas, d = ctx.step.data || {};
        if (ctx.step.phase === "error") {
          c.appendChild(util.el("div", { class: "callout warn", html: util.esc(ctx.step.note) }));
          return;
        }
        var mode = ctx.inputs.mode;

        if (mode === "async") {
          if (!d.ptr) return;
          var prev = ctx.i > 0 ? ctx.trace.steps[ctx.i - 1].data : null;
          var chgP = [], chgD = [];
          if (prev && prev.ptr) {
            d.ptr.forEach(function (v, i) { if (prev.ptr[i] !== v) chgP.push(i); });
            d.dist.forEach(function (v, i) { if (prev.dist[i] !== v) chgD.push(i); });
          }
          c.appendChild(stateRow("ptr =", d.ptr, { changed: chgP, fmt: function (v) { return v === -1 ? "∅" : "v" + v; } }));
          c.appendChild(stateRow("dist =", d.dist, { changed: chgD, fmt: function (v) { return String(v); } }));
          if (d.rank) {
            var correct = ctx.trace.meta.correctRank;
            c.appendChild(util.el("div", { style: "margin-top:0.6rem" }));
            c.appendChild(stateRow("排名 =", d.rank, { marks: d.rank.map(function (_, i) { return d.rank[i] !== correct[i] ? "write-dst" : "selected"; }), changed: [] }));
            c.appendChild(stateRow("正确 =", correct, { fmt: function (v) { return String(v); } }));
            c.appendChild(util.el("div", { class: "callout gap", style: "margin-top:0.6em", html: "<span class='callout-title'>排名错误（红格）</span>v0 到表尾实际走 3 步，但 dist[0] 只记了 2——因为它把「T1 更新后的 ptr」与「更新前的 dist[1]」拼在了一起。同步快照（所有读发生在本轮线性化点之前）排除了这种混合。" }));
          }
          return;
        }

        /* 同步模式 */
        var n = ctx.trace.meta.n;
        if (ctx.step.phase === "round" || ctx.i === 0) {
          c.appendChild(util.el("div", { style: "font-family:var(--font-mono);font-size:0.8rem;color:var(--ink-2);margin-bottom:0.5em", text: "原始链：v0 → v1 → … → v" + (n - 1) + " → ∅（head = v0，dist 初值 = 到下一节点的距离）" }));
        }

        if (!d.ptr) return;
        var marks = {}, changed = [], subP = {}, subD = {};
        (d.ops || []).forEach(function (o) {
          if (!o.active) return;
          changed.push(o.i);
          subP[o.i] = "旧 " + (o.oldPtr === -1 ? "∅" : o.oldPtr);
          subD[o.i] = "旧 " + o.oldDist;
          if (o.newPtr !== o.oldPtr) marks[o.i] = "write-dst";
        });
        c.appendChild(stateRow("ptr =", d.ptr, { marks: marks, changed: changed, sub: subP, fmt: function (v) { return v === -1 ? "∅（到尾）" : "v" + v; } }));
        var marks2 = {};
        (d.ops || []).forEach(function (o) { if (o.active && o.newDist !== o.oldDist) marks2[o.i] = "pair"; });
        c.appendChild(stateRow("dist =", d.dist, { marks: marks2, changed: changed, fmt: function (v) { return String(v); } }));

        if (d.rank) {
          c.appendChild(util.el("div", { style: "height:0.5rem" }));
          c.appendChild(stateRow("rank =", d.rank, { marks: d.rank.map(function () { return "selected"; }), fmt: function (v) { return String(v); } }));
        }
        var activeCount = (d.ops || []).filter(function (o) { return o.active; }).length;
        c.appendChild(util.el("div", { style: "font-size:0.8rem;color:var(--ink-3);margin-top:0.4em", text: "本轮活跃节点 " + activeCount + " 个（指针非 ∅）；每个活跃节点读 2 个旧值、写 2 个新值——轮内全部并行。" }));
      },
      stats: function (ctx) {
        var d = ctx.step.data || {}, meta = ctx.trace.meta;
        if (ctx.step.phase === "error") return [];
        var chips = [];
        if (ctx.inputs.mode === "async") {
          chips.push({ label: "脚本动作", value: ctx.i + 1, cls: "accent" });
          return chips;
        }
        chips.push({ label: "n", value: meta.n });
        if (d.round != null) chips.push({ label: "轮数（跨度）", value: d.round, cls: "accent" });
        var active = (d.ops || []).filter(function (o) { return o.active; }).length;
        if (d.ptr) chips.push({ label: "仍活跃节点", value: active });
        chips.push({ label: "工作量（每轮 2n 读写）", value: meta.n * 2 * (d.round || 0) });
        return chips;
      },
      table: function (ctx) {
        var d = ctx.step.data || {};
        if (ctx.step.phase === "error" || !d.ptr) return null;
        if (ctx.inputs.mode === "async") {
          var prev = ctx.i > 0 ? ctx.trace.steps[ctx.i - 1].data : null;
          return {
            caption: "当前状态（与上一步的差异即本动作的写入）",
            head: ["节点", "ptr", "dist", "本步变化"],
            rows: d.ptr.map(function (p, i) {
              var chg = prev && prev.ptr ? (prev.ptr[i] !== p || prev.dist[i] !== d.dist[i] ? "是" : "否") : "–";
              return ["v" + i, p === -1 ? "∅" : "v" + p, d.dist[i], chg === "是" ? { t: "是", cls: "changed" } : chg];
            })
          };
        }
        if (d.rank) {
          return {
            caption: "最终排名：rank[i] = (n−1) − dist[i]",
            head: ["节点", "最终 ptr", "最终 dist（到表尾）", "rank"],
            rows: d.ptr.map(function (p, i) { return ["v" + i, "∅", d.dist[i], { t: String(d.rank[i]), cls: "changed" }]; })
          };
        }
        if (!d.ops || !d.ops.length) return null;
        return {
          caption: "第 " + d.round + " 轮逐节点状态（全部读旧值快照）",
          head: ["节点", "旧 ptr", "旧 dist", "新 ptr", "新 dist", "状态"],
          rows: (d.ops || []).map(function (o) {
            return ["v" + o.i, o.oldPtr === -1 ? "∅" : "v" + o.oldPtr, o.oldDist, o.newPtr === -1 ? "∅" : "v" + o.newPtr, o.newDist, o.active ? { t: "更新", cls: "changed" } : { t: "已在表尾", cls: "pad" }];
          })
        };
      },
      legend: [
        { label: "本轮写入", cls: "write-dst" },
        { label: "距离更新", cls: "pair" },
        { label: "最终排名", cls: "selected" }
      ],
      footnote: "同步模式下 k 轮后每个指针跳过 2^k 个位置——轮数是 ⌈log₂ n⌉ 而不是 n。切到「异步反例」模式：同样的链表，只因为 T0 读到了 T1 本轮刚写的指针，排名就错了。真实系统里这对应「缺少屏障/快照语义」的数据竞争（第 7 章）。"
    });
  };
}());
