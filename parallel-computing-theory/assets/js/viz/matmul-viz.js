/* viz/matmul-viz.js —— 第 8 章：分块矩阵乘法与通信（第二批）
   改变矩阵分块和处理器数，追踪数据块的读取、复用与传输；标明成本模型和假设。 */
(function () {
  "use strict";
  var PC = window.PC, viz = PC.viz, util = PC.util;

  PC.vizInit = PC.vizInit || {};
  PC.vizInit.matmul = function (mount) {
    PC.stepper.create({
      mount: mount,
      id: "viz-matmul",
      no: "图 8-1",
      title: "分块矩阵乘法：块读取、复用与传输",
      sub: "成本模型：T ≈ 消息×α + 元素×β + 乘加/r",
      inputs: [
        { id: "n", label: "矩阵规模 n", type: "select", value: "8", options: [{ value: "4", label: "4×4" }, { value: "8", label: "8×8" }] },
        { id: "b", label: "块大小 b", type: "select", value: "2", options: [{ value: "1", label: "1（不分块效果）" }, { value: "2", label: "2×2" }, { value: "4", label: "4×4" }, { value: "8", label: "8×8（整块）" }] },
        { id: "p", label: "处理器数 p", type: "select", value: "4", options: [{ value: "1", label: "1" }, { value: "2", label: "2" }, { value: "4", label: "4" }] }
      ],
      code: [
        "// 分块矩阵乘 C += A·B（模型假设见图下注）",
        "nb ← n/b；C 的块行分给 p 个处理器（连续段）",
        "for k-块轮 k = 0..nb−1:            // 沿 B 的块行推进",
        "  每个处理器 P 并行：对其拥有的每个块行 i：",
        "    读 A[i,k] 入缓存（该行所有 j 复用，只读 1 次）",
        "    for j = 0..nb−1：读 B[k,j]（流式）；C[i,j] += A[i,k]·B[k,j]",
        "// 成本 = 消息数×α + 元素数×β + 乘加数/r"
      ],
      codeTitle: "伪代码",
      build: function (inputs) {
        var n = parseInt(inputs.n, 10), b = parseInt(inputs.b, 10), p = parseInt(inputs.p, 10);
        try {
          var tr = PCALG.matmul.buildMatmulTrace(n, b, p);
          tr.meta.n = n; tr.meta.b = b; tr.meta.p = p;
          return tr;
        } catch (e) {
          return { steps: [{ phase: "error", codeLine: null, note: "配置无效：" + e.message + "。请选择能整除的组合（如 n=8, b=4 时 p ≤ 2）。", data: {} }], meta: { n: n, b: b, p: p } };
        }
      },
      render: function (ctx) {
        var c = ctx.canvas, d = ctx.step.data || {};
        var meta = ctx.trace.meta;
        if (ctx.step.phase === "error") {
          c.appendChild(util.el("div", { class: "callout warn", html: util.esc(ctx.step.note) }));
          return;
        }
        var nb = meta.nb != null ? meta.nb : (d.nb || meta.n / meta.b);

        if (d.summary) return renderSummary(c, d, ctx);

        /* k 轮视图：A 块列 + B 块行 + C 块网格 */
        var k = d.k;
        var wrap = util.el("div", { style: "display:flex;gap:1.2rem;flex-wrap:wrap;align-items:flex-start" });

        /* C 块网格（按拥有者着色） */
        var cBox = util.el("div");
        cBox.appendChild(util.el("div", { style: "font-size:0.78rem;color:var(--ink-3);margin-bottom:0.3em", text: "C 的块网格（颜色 = 拥有处理器；本轮高亮行 = 正在更新的块行）" }));
        var grid = util.el("div", { style: "display:grid;grid-template-columns:repeat(" + nb + ", 2.4rem);gap:2px" });
        for (var i = 0; i < nb; i++) {
          for (var j = 0; j < nb; j++) {
            var owner = Math.floor(i / (nb / meta.p));
            var cell = util.el("div", {
              class: "cell " + viz.procClass(owner),
              style: "min-width:2.4rem;padding:0.25rem 0.1rem;color:#fff;font-size:0.66rem;text-align:center;border-color:rgba(0,0,0,0.3)" + (i === k ? ";box-shadow:0 0 0 2px var(--accent)" : ""),
              text: "C" + i + j,
              title: "块 C[" + i + "," + j + "]：由 P" + owner + " 拥有" + (i === k ? "；本轮 k=" + k + " 更新所有 j" : "")
            });
            grid.appendChild(cell);
          }
        }
        cBox.appendChild(grid);
        wrap.appendChild(cBox);

        /* 本轮读取明细（按处理器） */
        var rBox = util.el("div", { style: "flex:1 1 20rem;min-width:16rem" });
        rBox.appendChild(util.el("div", { style: "font-size:0.78rem;color:var(--ink-3);margin-bottom:0.3em", text: "k-块轮 " + ((d.k != null ? d.k : 0) + 1) + " / " + nb + "：各处理器的块读取" }));
        (d.perProc || []).forEach(function (pp) {
          var row = util.el("div", { style: "display:flex;gap:0.5rem;align-items:center;margin:0.3rem 0;flex-wrap:wrap" });
          row.appendChild(util.el("span", { class: "sw " + viz.procClass(pp.q), style: "width:0.9rem;height:0.9rem;border-radius:2px;display:inline-block;flex:none" }));
          row.appendChild(util.el("span", { style: "font-size:0.8rem;font-weight:600;min-width:2.2rem", text: "P" + pp.q }));
          var aChips = pp.aBlocks.map(function (ab) { return util.el("span", { class: "cell read-src", style: "min-width:auto;padding:0.1rem 0.35rem;font-size:0.7rem", text: "A[" + ab[0] + "," + ab[1] + "]", title: "读入缓存，被该行 " + nb + " 个 j 复用" }); });
          row.appendChild(util.el("span", { style: "font-size:0.75rem;color:var(--ink-3)", text: "读 A：" }));
          aChips.forEach(function (x) { row.appendChild(x); });
          row.appendChild(util.el("span", { style: "font-size:0.75rem;color:var(--teal-2);margin-left:0.3em", text: "（复用省 " + pp.reused + " 次读）" }));
          var bChips = util.el("span", { style: "display:inline-flex;gap:2px;flex-wrap:wrap" });
          row.appendChild(util.el("span", { style: "font-size:0.75rem;color:var(--ink-3)", text: "读 B：" }));
          pp.bBlocks.slice(0, 8).forEach(function (bb) {
            bChips.appendChild(util.el("span", { class: "cell pair", style: "min-width:auto;padding:0.1rem 0.3rem;font-size:0.68rem", text: "B[" + bb[0] + "," + bb[1] + "]" }));
          });
          if (pp.bBlocks.length > 8) bChips.appendChild(util.el("span", { style: "font-size:0.7rem;color:var(--ink-3)", text: "…共 " + pp.bBlocks.length }));
          row.appendChild(bChips);
          row.appendChild(util.el("span", { style: "font-size:0.75rem;color:var(--ink-2);margin-left:auto", text: pp.macs + " 乘加" }));
          rBox.appendChild(row);
        });
        wrap.appendChild(rBox);
        c.appendChild(wrap);
      },
      stats: function (ctx) {
        var d = ctx.step.data || {}, meta = ctx.trace.meta;
        if (ctx.step.phase === "error") return [];
        return [
          { label: "n", value: meta.n }, { label: "块 b", value: meta.b }, { label: "处理器 p", value: meta.p },
          { label: "累计消息", value: d.msgs || 0, cls: "accent" },
          { label: "累计元素读取", value: d.elems || 0 },
          { label: "累计乘加", value: (d.macs || 0) + " / " + (d.total || meta.n ** 3) }
        ];
      },
      table: function (ctx) {
        var d = ctx.step.data || {}, meta = ctx.trace.meta;
        if (ctx.step.phase === "error") return null;
        if (d.summary) {
          return {
            caption: "不同块大小 b 的成本对照（同一 n、p）——消息数随 b 增大而减少（延迟 α 受益）",
            head: ["b", "块数/边 nb", "消息（复用策略）", "元素读取（复用）", "元素读取（无复用朴素）", "乘加", "算术强度 MACs/元素"],
            rows: (d.configs || []).map(function (cf) {
              return [
                cf.b, cf.nb,
                { t: String(cf.msgsReuse), cls: cf.b === meta.b ? "changed" : "" },
                cf.elemsReuse, cf.elemsNaive, cf.macs,
                (Math.round(cf.intensityReuse * 100) / 100)
              ];
            })
          };
        }
        if (!d.perProc) return null;
        return {
          caption: "k-块轮 " + (d.k + 1) + "：各处理器读取与计算",
          head: ["处理器", "拥有块行", "读 A 块（复用）", "读 B 块（流式）", "消息", "元素", "乘加"],
          rows: d.perProc.map(function (pp) {
            return ["P" + pp.q, pp.rows.join(","), pp.aBlocks.length + "（省 " + pp.reused + "）", pp.bBlocks.length, pp.msgs, pp.elems, pp.macs];
          })
        };
      },
      legend: [
        { label: "读 A（缓存复用）", cls: "read-src" },
        { label: "读 B（流式）", cls: "pair" },
        { label: "本轮更新行", cls: "sel" }
      ],
      footnote: "模型假设（务必连同结论一起记住）：① 每次块读取 = 1 条消息（固定延迟 α）+ b² 个元素（带宽 β）；② 缓存可容 1 个 A 块，同行 j 循环内复用；③ B 块行不被处理器间共享，各自读取；④ 忽略写回 C 的成本（各处理器写私有块行，无冲突）。真实机器上 α、β、缓存层级、NUMA 各不相同——这正是「理论步数 ≠ 真实时间」的来源 [S5, S6]。改变 b 观察消息数与元素量的变化趋势。"
    });
  };

  function renderSummary(c, d, ctx) {
    var meta = ctx.trace.meta;
    c.appendChild(util.el("div", { class: "callout key", html: "<span class='callout-title'>成本汇总</span>本次配置（n=" + meta.n + ", b=" + meta.b + ", p=" + meta.p + "）：消息 " + d.msgs + " 条、元素读取 " + d.elems + "、乘加 " + d.macs + "。A 块缓存复用共省下 " + d.aReuses + " 次块读取；无复用的朴素策略元素读取为 2n³/b（b=1 时最贵）。" }));
    c.appendChild(util.el("div", { style: "font-size:0.85rem;color:var(--ink-2);margin-top:0.5em", text: "读法：b 增大 → 消息数按 (n/b)² 下降（延迟敏感系统受益），元素总量在本模型中基本不变（带宽由 B 块行主导）；b 过大 → 每个任务的块太大，负载与缓存容量吃紧。下一步应把「消息×α + 元素×β + 乘加/r」按真实机器的 α、β、r 代入比较——模板计算（stencil）与并行归约的通信分析同理（见第 8 章正文）。" }));
  }
}());
