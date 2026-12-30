/* viz/bsp-viz.js —— 第 3 章 3.5：BSP 超步图解（图 3-2，live 模式）
   单个超步「本地计算 → 通信 → 屏障」时间线 + 总成本 W + H·g + S·l 各项占比。
   成本公式经 Valiant 1990 [S37] 核对（Wikipedia BSP 条目交叉印证，见 sources.js S37 注）。
   默认值 = 练习 3-4 的参数（w=1000, h=1000, g=0.1, l=50, S=20 → 1150 μs / 23000 μs）。 */
(function () {
  "use strict";
  var PC = window.PC, util = PC.util;
  var el = util && util.el;

  function fmtT(us) {
    if (us >= 10000) return (us / 1000).toFixed(2).replace(/\.?0+$/, "") + " ms";
    return (Math.round(us * 10) / 10) + " μs";
  }

  /* 堆叠条：segs = [{v, color, name}]；total 为满宽基准 */
  function stackedBar(segs, total, caption) {
    var wrap = el("div", { style: "margin:0.7rem 0" });
    if (caption) wrap.appendChild(el("div", { style: "font-size:0.78rem;color:var(--ink-3);margin-bottom:0.25em", text: caption }));
    var bar = el("div", { style: "display:flex;height:2.3rem;border:1px solid var(--rule-2);border-radius:var(--radius);overflow:hidden;background:var(--paper-2)" });
    var sum = segs.reduce(function (s, x) { return s + x.v; }, 0);
    if (sum <= 0) {
      bar.appendChild(el("div", { style: "flex:1;display:flex;align-items:center;justify-content:center;font-size:0.75rem;color:var(--ink-3)", text: "（各项均为 0）" }));
    } else {
      segs.forEach(function (sg) {
        if (sg.v <= 0) return;
        var pct = sg.v / sum * 100;
        var seg = el("div", {
          style: "width:" + pct + "%;background:" + sg.color + ";color:#fff;display:flex;align-items:center;justify-content:center;overflow:hidden;white-space:nowrap;font-family:var(--font-mono);font-size:0.7rem;border-right:1px solid rgba(255,255,255,0.4)",
          text: pct >= 11 ? sg.name + " " + fmtT(sg.v) + "（" + Math.round(pct) + "%）" : (pct >= 5 ? Math.round(pct) + "%" : ""),
          title: sg.name + "：" + fmtT(sg.v) + "（占 " + pct.toFixed(1) + "%）"
        });
        bar.appendChild(seg);
      });
    }
    wrap.appendChild(bar);
    /* 图例：色块 + 名称 + 数值（细段在条内放不下名称，靠这里读） */
    var lg = el("div", { style: "display:flex;flex-wrap:wrap;gap:0.3rem 1.1rem;margin-top:0.3rem;font-size:0.72rem;color:var(--ink-2)" });
    segs.forEach(function (sg) {
      var item = el("span", { style: "display:inline-flex;align-items:center;gap:0.35em" });
      item.appendChild(el("span", { style: "width:0.8rem;height:0.8rem;border-radius:2px;background:" + sg.color + ";display:inline-block;flex:none" }));
      item.appendChild(document.createTextNode(sg.name + " = " + fmtT(sg.v) + (sum > 0 ? "（" + (sg.v / sum * 100).toFixed(1) + "%）" : "")));
      lg.appendChild(item);
    });
    wrap.appendChild(lg);
    return wrap;
  }

  PC.vizInit = PC.vizInit || {};
  PC.vizInit.bsp = function (mount) {
    PC.stepper.create({
      mount: mount,
      id: "viz-bsp",
      no: "图 3-2",
      title: "BSP 超步：本地计算 → 通信 → 屏障",
      sub: "拖动 w/h/g/l/S，看成本公式各项占比（默认值 = 练习 3-4）",
      inputs: [
        { id: "w", label: "w 本地计算（μs）", type: "range", min: 0, max: 5000, step: 10, value: 1000, help: "单个超步的最长本地计算时间" },
        { id: "h", label: "h 通信字数", type: "range", min: 0, max: 5000, step: 10, value: 1000, help: "h-关系：每处理器每超步发送/接收至多 h 个字" },
        { id: "g", label: "g（μs/字）", type: "range", min: 0, max: 2, step: 0.01, value: 0.1, help: "机器参数：连续流量下投递一个字的时间" },
        { id: "l", label: "l 屏障（μs）", type: "range", min: 0, max: 500, step: 5, value: 50, help: "机器参数：全局屏障成本" },
        { id: "S", label: "超步数 S", type: "range", min: 1, max: 100, step: 1, value: 20 }
      ],
      live: true,
      build: function () { return { steps: [{ phase: "live", codeLine: null, note: "", data: {} }], meta: {} }; },
      code: [
        "// BSP 超步（Valiant 1990 [S37]）：三个阶段串行",
        "① 本地计算：各处理器只读写本地内存（w）",
        "② 批量通信：h-关系——每处理器收发 ≤ h 字（h·g）",
        "③ 屏障同步：全局 barrier（l）",
        "// 单超步成本 ≤ w + h·g + l；S 个超步总成本 W + H·g + S·l",
        "// W、H、S = 算法属性；g、l = 机器属性（实测标定）"
      ],
      codeTitle: "成本模型",
      render: function (ctx) {
        var c = ctx.canvas;
        var w = ctx.inputs.w, h = ctx.inputs.h, g = ctx.inputs.g, l = ctx.inputs.l, S = ctx.inputs.S;
        var comm = h * g;                 /* 通信项 h·g */
        var one = w + comm + l;           /* 单超步成本 */
        var W = S * w, Hg = S * comm, Sl = S * l;
        var total = W + Hg + Sl;

        /* 单超步时间线 */
        c.appendChild(stackedBar([
          { v: w, color: "var(--teal)", name: "① 本地计算 w" },
          { v: comm, color: "var(--blue)", name: "② 通信 h·g" },
          { v: l, color: "var(--amber)", name: "③ 屏障 l" }
        ], one, "单个超步（三个阶段串行；条宽 = 时间占比）："));

        /* 总成本条 */
        c.appendChild(stackedBar([
          { v: W, color: "var(--teal)", name: "W = S·w" },
          { v: Hg, color: "var(--blue)", name: "H·g = S·h·g" },
          { v: Sl, color: "var(--amber)", name: "S·l" }
        ], total, "S = " + S + " 个超步的总成本 W + H·g + S·l："));

        /* 读数 */
        var chips = el("div", { class: "stat-chips", style: "margin-top:0.6rem" });
        chips.appendChild(el("span", { class: "stat-chip", html: "单超步 w + h·g + l = <b>" + fmtT(one) + "</b>" }));
        chips.appendChild(el("span", { class: "stat-chip teal", html: "W = <b>" + fmtT(W) + "</b>" }));
        chips.appendChild(el("span", { class: "stat-chip", html: "H·g = <b>" + fmtT(Hg) + "</b>" }));
        chips.appendChild(el("span", { class: "stat-chip", html: "S·l = <b>" + fmtT(Sl) + "</b>" }));
        chips.appendChild(el("span", { class: "stat-chip accent", html: "总成本 = <b>" + fmtT(total) + "</b>" }));
        c.appendChild(chips);

        var pctChip = el("div", { class: "stat-chips" });
        function pct(v) { return total > 0 ? (v / total * 100).toFixed(1) + "%" : "—"; }
        pctChip.appendChild(el("span", { class: "stat-chip teal", html: "计算占比 = <b>" + pct(W) + "</b>" }));
        pctChip.appendChild(el("span", { class: "stat-chip", html: "通信占比 = <b>" + pct(Hg) + "</b>" }));
        pctChip.appendChild(el("span", { class: "stat-chip", html: "屏障占比 = <b>" + pct(Sl) + "</b>" }));
        c.appendChild(pctChip);

        c.appendChild(el("div", { style: "font-size:0.82rem;color:var(--ink-2);margin-top:0.6em", text:
          "读法：默认值即练习 3-4 的参数（w=1000、h=1000、g=0.1、l=50、S=20）——单超步 1150 μs、总成本 23000 μs = 23 ms，可先口算验证。把 g 拖到 1（网络慢 10 倍）：通信占比从约 9% 升到约 49%，优化方向随之从「减计算 w」转向「减 H（更大块、更少超步）与减 S（更少屏障）」。把 S 调大：屏障项 S·l 线性增长——全局同步的代价；BSP 后续大量工作（去同步化、局部同步）动机正在于此 [S37]。注意 W、H、S 是算法属性、g、l 是机器属性：换机器只动 g、l，换算法只动 W、H、S——两条轨道解耦，这正是「桥接模型」的含义。" }));
      },
      stats: function () { return []; },
      table: function () { return null; },
      footnote: "h-关系把负载均衡化成了纯组合问题：把问题过分解成多于物理处理器数的逻辑进程再分配，统计上即可获得良好均衡 [S37]。真实系统（Pregel、Hama/Giraph）以 BSP 式超步执行图计算 [S44]，但常放松全局屏障以换吞吐——「l 太贵」正是图 3-2 里琥珀色条的直观含义。"
    });
  };
}());