/* viz/steal-viz.js —— 第 7 章：工作窃取（第二批）
   显示每个工作线程的双端队列、任务拆分、窃取和完成事件，允许调整粒度。 */
(function () {
  "use strict";
  var PC = window.PC, viz = PC.viz, util = PC.util;

  PC.vizInit = PC.vizInit || {};
  PC.vizInit.steal = function (mount) {
    PC.stepper.create({
      mount: mount,
      id: "viz-steal",
      no: "图 7-1",
      title: "工作窃取调度器",
      sub: "双端队列 · 拆分 · 窃取 · 完成事件",
      inputs: [
        { id: "depth", label: "任务树深度", type: "select", value: "3", options: [{ value: "2", label: "2（4 叶）" }, { value: "3", label: "3（8 叶）" }, { value: "4", label: "4（16 叶）" }] },
        { id: "p", label: "线程数 p", type: "range", min: 2, max: 4, step: 1, value: 3 },
        { id: "grain", label: "粒度（叶工作量）", type: "select", value: "2", options: [{ value: "1", label: "1（细粒度）" }, { value: "2", label: "2" }, { value: "4", label: "4" }, { value: "8", label: "8（粗粒度）" }] },
        { id: "seed", label: "随机种子", type: "number", value: 5 }
      ],
      code: [
        "// 工作窃取（Cilk 风格）：己方只碰底端，窃取只取顶端",
        "每个线程 i 重复：",
        "  if 队列非空：v ← popBot(Q[i])；visit(v)：",
        "    fork → pushBot(右子)；pushBot(左子)   // 左子先被弹出",
        "    叶任务 → 执行 1 单位工作量；完成则计数",
        "  else：随机选目标 j → 尝试 stealTop(Q[j])（空/竞争则失败）",
        "所有工作量完成 → 结束"
      ],
      codeTitle: "伪代码",
      build: function (inputs) {
        return PCALG.scheduler.buildStealTrace({
          depth: parseInt(inputs.depth, 10),
          p: inputs.p,
          grain: parseInt(inputs.grain, 10),
          seed: inputs.seed
        });
      },
      render: function (ctx) {
        var c = ctx.canvas, d = ctx.step.data || {};
        var meta = ctx.trace.meta;
        if (!d.deques) return;
        var p = meta.p;

        var wrap = util.el("div", { style: "display:flex;gap:1rem;flex-wrap:wrap" });

        /* 线程队列 */
        var left = util.el("div", { style: "flex:0 0 auto" });
        for (var q = 0; q < p; q++) {
          var card = util.el("div", { style: "border:1px solid var(--rule);border-radius:3px;margin-bottom:0.5rem;background:#fff;min-width:13rem" });
          var head = util.el("div", { style: "display:flex;align-items:center;gap:0.4rem;padding:0.25rem 0.5rem;border-bottom:1px solid var(--rule);background:var(--paper-2)" });
          head.appendChild(util.el("span", { class: "sw " + viz.procClass(q), style: "width:0.9rem;height:0.9rem;border-radius:2px;display:inline-block" }));
          head.appendChild(util.el("strong", { style: "font-size:0.84rem", text: "T" + q + " 的队列" }));
          head.appendChild(util.el("span", { style: "font-size:0.72rem;color:var(--ink-3);margin-left:auto", text: "顶=被偷端 · 底=自用端" }));
          card.appendChild(head);
          var dq = util.el("div", { style: "padding:0.35rem 0.5rem;display:flex;flex-wrap:wrap;gap:0.25rem;min-height:2rem;align-items:center" });
          var tasks = d.deques[q] || [];
          if (!tasks.length) dq.appendChild(util.el("span", { style: "font-size:0.75rem;color:var(--ink-3)", text: "（空——将尝试窃取）" }));
          tasks.forEach(function (t, k) {
            var isTop = k === 0, isBot = k === tasks.length - 1;
            var chip = util.el("span", {
              class: "cell", style: "min-width:2rem;padding:0.15rem 0.3rem;font-size:0.72rem" + (isTop ? ";border-color:var(--amber)" : "") + (isBot && tasks.length > 1 ? ";border-color:var(--teal)" : ""),
              text: "T" + t,
              title: (isTop ? "顶端（窃取端）" : "") + (isBot ? " 底端（自用端）" : "")
            });
            dq.appendChild(chip);
            if (k < tasks.length - 1) dq.appendChild(util.el("span", { style: "color:var(--ink-3);font-size:0.7rem", text: "‹" }));
          });
          card.appendChild(dq);
          left.appendChild(card);
        }
        wrap.appendChild(left);

        /* 右列：进度 + 事件 */
        var right = util.el("div", { style: "flex:1 1 18rem;min-width:15rem" });
        var total = meta.totalWork;
        var done = d.workDone || 0;
        var bar = util.el("div", { style: "border:1px solid var(--rule);border-radius:3px;height:1.1rem;background:var(--paper-2);overflow:hidden;margin-bottom:0.5rem" });
        var fill = util.el("div", { style: "height:100%;background:var(--teal);width:" + (total ? (done / total * 100) : 0) + "%" });
        bar.appendChild(fill);
        right.appendChild(bar);
        right.appendChild(util.el("div", { style: "font-size:0.8rem;color:var(--ink-2);margin-bottom:0.5rem", text: "工作量完成 " + done + " / " + total + "（理论下界 W/p = " + (Math.round((total / p) * 10) / 10) + "）" }));

        var evBox = util.el("div", { style: "border:1px solid var(--rule);border-radius:3px;background:#fff;padding:0.4rem 0.6rem;font-size:0.78rem;line-height:1.7;max-height:13rem;overflow-y:auto" });
        var events = d.events || [];
        if (!events.length) evBox.appendChild(util.el("div", { style: "color:var(--ink-3)", text: "（本轮无事件）" }));
        events.forEach(function (e) {
          var color = e.type === "work" ? "var(--teal-2)" : e.type === "fork" ? "var(--blue)" : e.type === "steal" ? "var(--accent)" : e.type === "complete" ? "var(--ok)" : "var(--ink-3)";
          evBox.appendChild(util.el("div", { html: "<b style='color:" + color + "'>[" + ({ work: "执行", fork: "拆分", steal: "窃取", "steal-fail": "窃取失败", complete: "完成" })[e.type] + "]</b> " + util.esc(e.detail) }));
        });
        right.appendChild(evBox);
        right.appendChild(util.el("div", { style: "font-size:0.74rem;color:var(--ink-3);margin-top:0.4em", text: "累计：窃取成功 " + countType(ctx, "steal") + " 次 · 窃取失败 " + countType(ctx, "steal-fail") + " 次 · 拆分 " + countType(ctx, "fork") + " 次" }));
        wrap.appendChild(right);
        c.appendChild(wrap);
      },
      stats: function (ctx) {
        var d = ctx.step.data || {}, meta = ctx.trace.meta;
        if (!d.deques) return [];
        return [
          { label: "轮", value: d.round || 0, cls: "accent" },
          { label: "工作量完成", value: (d.workDone || 0) + " / " + meta.totalWork },
          { label: "队列非空线程", value: d.deques.filter(function (x) { return x.length > 0; }).length + " / " + meta.p },
          { label: "粒度 g", value: meta.grain },
          { label: "W/p（下界）", value: (meta.totalWork / meta.p).toFixed(1) }
        ];
      },
      table: function (ctx) {
        var d = ctx.step.data || {}, meta = ctx.trace.meta;
        if (!d.deques) return null;
        var rows = [];
        for (var q = 0; q < meta.p; q++) {
          var evs = (d.events || []).filter(function (e) { return e.proc === q; });
          rows.push(["T" + q, (d.deques[q] || []).length ? (d.deques[q] || []).map(function (t) { return "T" + t; }).join(" ← ") : "∅", evs.length ? evs.map(function (e) { return e.detail; }).join("；") : "–"]);
        }
        return { caption: "第 " + (d.round || 0) + " 轮：队列状态（左 = 顶端/被偷端，右 = 底端/自用端）与事件", head: ["线程", "队列（顶→底）", "本轮事件"], rows: rows };
      },
      legend: [
        { label: "队列底端（己方弹出）", cls: "sel" },
        { label: "队列顶端（被窃取）", cls: "cand" }
      ],
      footnote: "实测（本面板，深度 3 / p=3 / 种子 5，见 verify.mjs 粒度断言）：粒度 1→8 时轮数 7→28、绝对窃取次数 6→15，但<b>单位工作窃取率 0.75→0.23、轮数/下界比 2.6→1.3</b>——粗粒度摊薄 fork/窃取开销（相对更接近下界），代价是尾部单线程独占大任务数轮而其余空闲（事件日志中连续单条 [执行]）；细粒度相反：尾部绝对值小但单位开销大。本模拟为教学化简：每线程每轮至多 1 单位工作、窃取 = 顶端取一个任务、无 fast/slow clone、无底端无锁优化；真实 Cilk 语义见 [S4, S35, S36]。理论界：w/p + O(d + log(1/ε)) 步、概率 1−ε（定理 8.3 [S2]）。"
    });
  };

  function countType(ctx, type) {
    var n = 0;
    for (var i = 0; i <= ctx.i; i++) {
      var s = ctx.trace.steps[i];
      ((s.data && s.data.events) || []).forEach(function (e) { if (e.type === type) n++; });
    }
    return n;
  }
}());
