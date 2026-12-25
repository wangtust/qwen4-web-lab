/* viz/lost-viz.js —— 第 7 章：丢失更新与修复（小程序演示） */
(function () {
  "use strict";
  var PC = window.PC, viz = PC.viz, util = PC.util;

  var CODE = {
    none: [
      "// counter = counter + 1 编译为三条指令：读、加、写（非原子）",
      "T1: r1 ← counter        T2: r2 ← counter     // 都读到旧值",
      "T1: counter ← r1 + 1    T2: counter ← r2 + 1 // 后写覆盖先写 → 丢失",
      "// 期望 4 次自增，实际只生效 2 次"
    ],
    cas: [
      "// 修复 1：CAS(addr, expected, new)——原子地「比较+写入」",
      "loop: old ← counter",
      "      if !CAS(counter, old, old+1): goto loop   // 失败则重读重试",
      "// 竞争时可能重试，但绝不丢失更新"
    ],
    local: [
      "// 修复 2：线程本地部分和 + 末尾归约（减少共享）",
      "T1: loc1 += 1（×2 次，私有内存，无竞争）",
      "T2: loc2 += 1（×2 次，与 T1 完全并行）",
      "atomicAdd(counter, loc1); atomicAdd(counter, loc2)  // 仅 2 次原子操作"
    ]
  };

  PC.vizInit = PC.vizInit || {};
  PC.vizInit.lost = function (mount) {
    PC.stepper.create({
      mount: mount,
      id: "viz-lost",
      no: "图 7-2",
      title: "丢失更新：演示与修复",
      sub: "counter = counter + 1 的三种命运",
      inputs: [
        { id: "mode", label: "模式", type: "select", value: "none", options: [
          { value: "none", label: "① 无保护（对抗性交错）" },
          { value: "cas", label: "② CAS 原子保护" },
          { value: "local", label: "③ 本地部分和 + 归约" }
        ] }
      ],
      code: function (trace, inputs) { return CODE[inputs.mode] || CODE.none; },
      codeTitle: "伪代码",
      build: function (inputs) {
        var mode = inputs.mode;
        var tr = PCALG.scheduler.buildLostUpdateTrace(mode);
        var line = mode === "none" ? 2 : (mode === "cas" ? 3 : 4);
        if (mode === "cas") line = 2;
        if (mode === "local") line = 2;
        tr.steps.forEach(function (s) {
          if (s.phase === "intro" || s.phase === "result") s.codeLine = null;
          else s.codeLine = line;
        });
        return tr;
      },
      render: function (ctx) {
        var c = ctx.canvas, d = ctx.step.data || {};
        var wrap = util.el("div", { style: "display:flex;gap:1.2rem;flex-wrap:wrap;align-items:flex-start" });

        /* 共享内存 */
        var memBox = util.el("div", { style: "text-align:center" });
        memBox.appendChild(util.el("div", { style: "font-size:0.78rem;color:var(--ink-3);margin-bottom:0.3em", text: "共享内存" }));
        var mem = util.el("div", { class: "cell", style: "min-width:6rem;font-size:1.6rem;padding:0.5rem 0.8rem;border-width:2.5px", text: String(d.mem != null ? d.mem : 0) });
        memBox.appendChild(mem);
        memBox.appendChild(util.el("div", { style: "font-size:0.75rem;color:var(--ink-3);margin-top:0.3em", text: "counter" }));
        wrap.appendChild(memBox);

        /* 线程寄存器 */
        ["T1", "T2"].forEach(function (th) {
          var box = util.el("div", { style: "text-align:center" });
          box.appendChild(util.el("div", { style: "font-size:0.78rem;color:var(--ink-3);margin-bottom:0.3em", text: th + " 本地寄存器" }));
          var v = d[th];
          var cellCls = "cell" + (v != null ? " read-src" : "");
          box.appendChild(util.el("div", { class: cellCls, style: "min-width:5rem;font-size:1.2rem;padding:0.4rem 0.6rem", text: v != null ? String(v) : "–" }));
          box.appendChild(util.el("div", { style: "font-size:0.72rem;color:var(--ink-3);margin-top:0.3em", text: v != null ? "持有旧值" : "空闲" }));
          wrap.appendChild(box);
        });

        /* 动作历史 */
        var hist = util.el("div", { style: "flex:1 1 16rem;min-width:14rem;max-height:12rem;overflow-y:auto;border:1px solid var(--rule);border-radius:3px;background:#fff;padding:0.4rem 0.6rem;font-size:0.78rem;line-height:1.7" });
        for (var i = 0; i <= ctx.i; i++) {
          var s = ctx.trace.steps[i];
          var isCur = i === ctx.i;
          hist.appendChild(util.el("div", {
            style: isCur ? "background:var(--accent-soft);border-radius:2px;padding:0 0.3em;font-weight:600" : (s.phase === "result" ? "font-weight:700" : ""),
            text: (i + 1) + ". " + s.note
          }));
        }
        wrap.appendChild(hist);
        c.appendChild(wrap);

        if (ctx.step.phase === "result") {
          var lost = d.lost || 0;
          var ok = d.ok;
          c.appendChild(util.el("div", {
            class: "callout " + (ok ? "key" : "gap"), style: "margin-top:0.6em",
            html: ok
              ? "<span class='callout-title'>结果正确</span>counter = " + d.mem + "，与期望一致。原子性或减少共享保证每次更新都生效。"
              : "<span class='callout-title'>丢失更新</span>期望 4，实际 " + d.mem + "——丢失 " + lost + " 次。这类错误只在特定交错下出现，测试可能偶然通过；这正是数据竞争的危险（第 3 章「竞争与线性化」、第 7 章「确定性」）。"
          }));
        }
      },
      stats: function (ctx) {
        var d = ctx.step.data || {};
        return [
          { label: "counter", value: d.mem != null ? d.mem : "–", cls: "accent" },
          { label: "期望", value: 4 },
          { label: "动作数", value: d.actions != null ? d.actions : 0 }
        ];
      },
      table: function (ctx) {
        var d = ctx.step.data || {};
        if (d.mem == null) return null;
        return {
          caption: "当前状态",
          head: ["共享 counter", "T1 寄存器", "T2 寄存器", "已执行动作"],
          rows: [[{ t: String(d.mem), cls: "changed" }, d.T1 != null ? String(d.T1) : "–", d.T2 != null ? String(d.T2) : "–", d.actions]]
        };
      },
      footnote: "三种模式用同样的「竞争压力」：① 无保护时对抗性交错让两次更新丢失；② CAS 循环安全失败、重试，最终正确（重试是额外工作，高竞争下性能下降）；③ 本地累加把原子操作减到 2 次——并行设计的通用原则：先减少共享，再考虑同步原语。浮点情况下③的归约顺序会影响舍入（第 4 章）。"
    });
  };
}());
