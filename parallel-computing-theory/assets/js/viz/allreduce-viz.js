/* viz/allreduce-viz.js —— 第 8 章 8.5：allreduce 步进图解（图 8-2）与成本曲线（图 8-3）
   算法结构经原文核对（Thakur/Rabenseifner/Gropp 2005 [S38] §4.1/§4.5；Patarasuk–Yuan 2009 [S39] §2/§4）：
   - 环形 allreduce = reduce-scatter（p−1 轮）+ allgather（p−1 轮），每轮每处理器发 1 块（n/p 字）；
   - 递归加倍 allreduce = 递归减半 reduce-scatter（log₂p 轮，每轮与 i⊕2^k 伙伴交换半缓冲、
     低位方留低半区/高位方留高半区）+ 递归加倍 allgather（log₂p 轮，每轮交换全部已持有完整块并取并集）；
   - 两算法带宽项相同 2(p−1)/p·n·β（n = 每处理器数据量），延迟项 2(p−1)α 对 2log₂p·α。
   约定：n = 每个处理器持有的数据量（MPI 缓冲/结果大小）；块 = n/p 字。
   追踪构造器挂在 PC.allreduce 上（纯函数，可离线用 node 复验正确性）。 */
(function () {
  "use strict";
  var PC = window.PC, viz = PC.viz, util = PC.util;

  /* ================= 追踪构造（纯函数） ================= */

  /* 环形 allreduce：返回 {steps, meta}。
     hold[i][b] = 处理器 i 对块 b 已合并的贡献者集合（数组）或 null。
     RS 轮 r（r=0..p−2）：P_i 把块 (i−r) mod p 的部分和发给 P_{i+1}，
       接收方合并（块首次到达时并入接收方自身贡献；每块至多 visit 每个处理器一次）。
     AG 轮 t（t=0..p−2）：P_i 把块 (i+1−t) mod p 的完整块转发给 P_{i+1}（发送方保留）。
     不变量（已对 p=2..8 程序化验证）：RS 结束后 P_i 持块 (i+1) mod p 的完整和；
     AG 结束后人人持全部 p 块完整和。 */
  function ringTrace(p, n, alpha, beta) {
    var i, b, steps = [];
    var hold = [];
    for (i = 0; i < p; i++) { hold.push([]); for (b = 0; b < p; b++) hold[i].push(null); }
    for (i = 0; i < p; i++) hold[i][i] = [i];

    function snapshot(phase, round, msgs, changed) {
      var rounds = phase === "init" ? 0 : (phase === "rs" ? round + 1 : (p - 1) + round + 1);
      var words = rounds * (n / p);
      steps.push({
        phase: phase, codeLine: phase === "init" ? 1 : (phase === "rs" ? 3 : 4),
        note: "", data: {
          phase: phase, round: round,
          hold: hold.map(function (row) { return row.map(function (s) { return s ? s.slice() : null; }); }),
          msgs: msgs || [], changed: changed || [],
          roundsDone: rounds, totalRounds: 2 * (p - 1),
          words: words, cost: rounds * alpha + words * beta
        }
      });
    }

    snapshot("init", -1, [], []);
    /* reduce-scatter */
    for (var r = 0; r < p - 1; r++) {
      var msgs = [], changed = [];
      for (i = 0; i < p; i++) {
        var c = ((i - r) % p + p) % p, j = (i + 1) % p;
        var sendSet = hold[i][c] ? hold[i][c].slice() : [];
        msgs.push({ from: i, to: j, block: c });
        if (!hold[j][c]) { hold[j][c] = sendSet.concat([j]); }
        else {
          sendSet.forEach(function (x) { if (hold[j][c].indexOf(x) < 0) hold[j][c].push(x); });
        }
        changed.push(j * p + c);
      }
      snapshot("rs", r, msgs, changed);
    }
    /* allgather */
    for (var t = 0; t < p - 1; t++) {
      var msgs2 = [], changed2 = [];
      for (i = 0; i < p; i++) {
        var c2 = ((i + 1 - t) % p + p) % p, j2 = (i + 1) % p;
        msgs2.push({ from: i, to: j2, block: c2 });
        hold[j2][c2] = hold[i][c2] ? hold[i][c2].slice() : hold[j2][c2];
        changed2.push(j2 * p + c2);
      }
      snapshot("ag", t, msgs2, changed2);
    }
    var latR = 2 * (p - 1) * alpha, bwR = 2 * (p - 1) / p * n * beta;
    steps.push({
      phase: "summary", codeLine: 5, note: "", data: {
        summary: true,
        hold: hold.map(function (row) { return row.map(function (s) { return s ? s.slice() : null; }); }),
        ring: { rounds: 2 * (p - 1), lat: latR, bw: bwR, total: latR + bwR }
      }
    });
    return { steps: steps, meta: { algo: "ring", p: p, n: n, alpha: alpha, beta: beta } };
  }

  /* 递归加倍 allreduce（递归减半 RS + 递归加倍 AG），p 为 2 的幂。
     RS：轮 k（k=0..L−1），伙伴 j = i⊕2^k；双方持有同一块区间 [lo,hi)（长度 p/2^k 块）：
       第 k 位为 0 的一方发上半区、保留下半区（与收到的下半区合并贡献者），反之亦然；
       每轮交换 n/2^{k+1} 字。RS 后 P_i 持 1 块完整结果（块号 = i 的位反转置换——蝴蝶网络特性）。
     AG：轮 k，伙伴交换各自持有的全部完整块（2^k·n/p 字）并取并集；块集合用列表跟踪
       （RS 后的块号是置换，集合未必连续，不能用区间包络表示）。 */
  function rdTrace(p, n, alpha, beta) {
    var L = Math.round(Math.log(p) / Math.LN2), i, steps = [];
    /* rs 状态：buf[i] = {lo, hi} 块区间；contrib[i] = 贡献者列表。ag 状态：blocks[i] = 块号列表。 */
    var buf = [], contrib = [], blocks = [];
    for (i = 0; i < p; i++) { buf.push({ lo: 0, hi: p }); contrib.push([i]); blocks.push(null); }

    function rangesOf(i2, phase, round) {
      if (phase === "ag" || phase === "done") {
        return (blocks[i2] || []).map(function (b) { return [b, b + 1]; });
      }
      return [[buf[i2].lo, buf[i2].hi]];
    }
    function snapshot(phase, round, pairs, info) {
      var rsDone = phase === "init" ? 0 : (phase === "rs" ? round + 1 : L);
      var agDone = phase === "ag" ? round + 1 : 0;
      var rounds = rsDone + agDone;
      var words = 0, k;
      for (k = 0; k < rsDone; k++) words += n / Math.pow(2, k + 1);
      for (k = 0; k < agDone; k++) words += Math.pow(2, k) * (n / p);
      steps.push({
        phase: phase, codeLine: phase === "init" ? 1 : (phase === "rs" ? 3 : (phase === "ag" ? 4 : 5)),
        note: "", data: {
          phase: phase, round: round,
          ranges: [], contrib: contrib.map(function (c) { return c.slice(); }),
          pairs: pairs || [], info: info || null,
          roundsDone: rounds, totalRounds: 2 * L,
          words: words, cost: rounds * alpha + words * beta
        }
      });
      /* ranges 依赖当前阶段：ag 用 blocks，否则用 buf */
      var last = steps[steps.length - 1];
      for (var q = 0; q < p; q++) {
        last.data.ranges.push(rangesOf(q, phase, round));
      }
    }

    snapshot("init", -1, [], null);
    /* RS：递归减半 */
    for (var k = 0; k < L; k++) {
      var d = Math.pow(2, k), pairs = [];
      var nbuf = [], ncontrib = [];
      for (i = 0; i < p; i++) { nbuf.push(null); ncontrib.push(null); }
      for (i = 0; i < p; i++) {
        var j = i ^ d;
        if (i > j) continue; /* 每对处理一次 */
        var lo = buf[i].lo, hi = buf[i].hi, mid = (lo + hi) / 2;
        var iLow = (i & d) === 0; /* 第 k 位为 0：保留低半区 */
        nbuf[i] = iLow ? { lo: lo, hi: mid } : { lo: mid, hi: hi };
        nbuf[j] = iLow ? { lo: mid, hi: hi } : { lo: lo, hi: mid };
        var union = contrib[i].concat(contrib[j].filter(function (x) { return contrib[i].indexOf(x) < 0; }));
        ncontrib[i] = union.slice();
        ncontrib[j] = union.slice();
        pairs.push({ a: i, b: j, words: n / Math.pow(2, k + 1), k: k });
      }
      buf = nbuf; contrib = ncontrib;
      snapshot("rs", k, pairs, { d: d, halfWords: n / Math.pow(2, k + 1) });
    }
    /* RS 结束：每个处理器持 1 块完整结果；转入块集合表示 */
    for (i = 0; i < p; i++) blocks[i] = [buf[i].lo];
    /* AG：递归加倍（交换全部完整块并取并集） */
    for (var k2 = 0; k2 < L; k2++) {
      var d2 = Math.pow(2, k2), pairs2 = [];
      var nblocks = [];
      for (i = 0; i < p; i++) nblocks.push(null);
      for (i = 0; i < p; i++) {
        var j2 = i ^ d2;
        if (i > j2) continue;
        var merged = blocks[i].concat(blocks[j2].filter(function (x) { return blocks[i].indexOf(x) < 0; })).sort(function (a, b) { return a - b; });
        nblocks[i] = merged.slice();
        nblocks[j2] = merged.slice();
        pairs2.push({ a: i, b: j2, words: blocks[i].length * (n / p), k: k2 });
      }
      blocks = nblocks;
      snapshot("ag", k2, pairs2, { d: d2, words: Math.pow(2, k2) * (n / p) });
    }
    var latD = 2 * L * alpha, bwD = 2 * (p - 1) / p * n * beta;
    steps.push({
      phase: "summary", codeLine: 5, note: "", data: {
        summary: true,
        ranges: [], contrib: contrib.map(function (c) { return c.slice(); }),
        rd: { rounds: 2 * L, lat: latD, bw: bwD, total: latD + bwD }
      }
    });
    var lastS = steps[steps.length - 1];
    for (i = 0; i < p; i++) lastS.data.ranges.push((blocks[i] || []).map(function (b) { return [b, b + 1]; }));
    return { steps: steps, meta: { algo: "rd", p: p, n: n, alpha: alpha, beta: beta } };
  }

  PC.allreduce = { ringTrace: ringTrace, rdTrace: rdTrace };

  /* ================= 渲染辅助 ================= */

  function fmtTime(us) {
    if (us >= 10000) return (us / 1000).toFixed(1) + " ms";
    if (us >= 100) return Math.round(us) + " μs";
    return (Math.round(us * 10) / 10) + " μs";
  }
  function fmtWords(w) {
    if (w >= 1e6) return (w / 1e6).toFixed(2).replace(/\.?0+$/, "") + "M";
    if (w >= 1000) return (w / 1000).toFixed(2).replace(/\.?0+$/, "") + "k";
    return String(Math.round(w * 100) / 100);
  }

  /* 处理器环形布局 SVG：环边 + 本轮消息弧 + 块标签 */
  function ringSVG(p, msgs) {
    var W = 520, H = 300, pad = 52;
    var pos = viz.circlePositions(p, W, H, pad);
    var svg = util.svgEl("svg", { viewBox: "0 0 " + W + " " + H, width: "100%", style: "max-width:" + W + "px;display:block;margin:0 auto", role: "img", "aria-label": "环形 allreduce 轮次图" });
    var defs = util.svgEl("defs");
    defs.innerHTML = '<marker id="ar-ring" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto"><path d="M0,0 L7,3.5 L0,7 Z" fill="#bf3f2b"/></marker>';
    svg.appendChild(defs);
    for (var i = 0; i < p; i++) {
      var a = pos[i], b2 = pos[(i + 1) % p];
      svg.appendChild(util.svgEl("line", { x1: a.x, y1: a.y, x2: b2.x, y2: b2.y, stroke: "#bfc4b7", "stroke-width": 1.4 }));
    }
    (msgs || []).forEach(function (m) {
      var s = pos[m.from], t = pos[m.to];
      var mx = (s.x + t.x) / 2, my = (s.y + t.y) / 2;
      var cx = W / 2, cy = H / 2;
      var vx = mx - cx, vy = my - cy, vl = Math.sqrt(vx * vx + vy * vy) || 1;
      var qx = mx + vx / vl * 16, qy = my + vy / vl * 16;
      svg.appendChild(util.svgEl("path", {
        d: "M" + s.x + "," + s.y + " Q" + qx + "," + qy + " " + t.x + "," + t.y,
        fill: "none", stroke: "#bf3f2b", "stroke-width": 2.2, "marker-end": "url(#ar-ring)"
      }));
      var lx = (s.x + 2 * qx + t.x) / 4, ly = (s.y + 2 * qy + t.y) / 4;
      var lbl = util.svgEl("text", { x: lx, y: ly - 4, "text-anchor": "middle", style: "font-family:var(--font-mono);font-size:9.5px;fill:#93301f" });
      lbl.textContent = "块" + m.block;
      svg.appendChild(lbl);
    });
    for (var q = 0; q < p; q++) {
      var pp = pos[q];
      svg.appendChild(util.svgEl("circle", { cx: pp.x, cy: pp.y, r: 17, fill: "#fff", stroke: "#46525f", "stroke-width": 1.6 }));
      var tx = util.svgEl("text", { x: pp.x, y: pp.y + 4, "text-anchor": "middle", style: "font-family:var(--font-mono);font-size:11px;fill:#1d2733" });
      tx.textContent = "P" + q;
      svg.appendChild(tx);
    }
    return svg;
  }

  /* 块覆盖网格：行 = 处理器，列 = 块；格内 = 已合并贡献者数 */
  function holdGrid(p, hold, changed) {
    var wrap = util.el("div", { style: "margin-top:0.6rem" });
    wrap.appendChild(util.el("div", { style: "font-size:0.78rem;color:var(--ink-3);margin-bottom:0.3em", text: "块覆盖表（行 = 处理器，列 = 块（各 n/p 字）；格内 = 已合并贡献者数 / p；悬停看贡献者名单）" }));
    var grid = util.el("div", { style: "display:grid;grid-template-columns:2.4rem repeat(" + p + ", minmax(2.2rem, 1fr));gap:2px;max-width:36rem" });
    grid.appendChild(util.el("div", null));
    for (var b = 0; b < p; b++) grid.appendChild(util.el("div", { style: "font-size:0.66rem;color:var(--ink-3);text-align:center", text: "块" + b }));
    var changedSet = {};
    (changed || []).forEach(function (idx) { changedSet[idx] = true; });
    for (var i = 0; i < p; i++) {
      grid.appendChild(util.el("div", { style: "font-family:var(--font-mono);font-size:0.72rem;color:var(--ink-2);text-align:right;padding-right:4px;line-height:1.9", text: "P" + i }));
      for (var b3 = 0; b3 < p; b3++) {
        var s = hold[i][b3];
        var k = s ? s.length : 0;
        var cls = "cell";
        if (k === p) cls += " pair";
        else if (k > 0) cls += " read-src";
        else cls += " pad-cell";
        if (changedSet[i * p + b3]) cls += " changed-now";
        grid.appendChild(util.el("div", {
          class: cls,
          style: "min-width:0;padding:0.22rem 0;font-size:0.68rem" + (k === p ? ";font-weight:700" : ""),
          text: k === 0 ? "·" : k + "/" + p,
          title: "P" + i + " 的块" + b3 + (s ? "：已合并贡献者 {" + s.join(",") + "}" : "：尚无贡献")
        }));
      }
    }
    wrap.appendChild(grid);
    return wrap;
  }

  /* 递归加倍：线性布局 + 伙伴弧（RS 青绿 / AG 朱红） */
  function rdSVG(p, pairs, phase) {
    var W = 560, H = 200, pad = 30;
    var pos = viz.linePositions(p, W, H - 50, pad);
    var svg = util.svgEl("svg", { viewBox: "0 0 " + W + " " + H, width: "100%", style: "max-width:" + W + "px;display:block;margin:0 auto", role: "img", "aria-label": "递归加倍轮次图" });
    var defs = util.svgEl("defs");
    defs.innerHTML = '<marker id="ar-rd" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto"><path d="M0,0 L7,3.5 L0,7 Z" fill="#177066"/></marker>' +
      '<marker id="ar-rd2" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto"><path d="M0,0 L7,3.5 L0,7 Z" fill="#bf3f2b"/></marker>';
    svg.appendChild(defs);
    var isRS = phase === "rs";
    (pairs || []).forEach(function (m, idx) {
      var s = pos[m.a], t = pos[m.b];
      var lift = 24 + (idx % 3) * 14;
      var my = Math.min(s.y, t.y) - lift;
      svg.appendChild(util.svgEl("path", {
        d: "M" + s.x + "," + (s.y - 14) + " C" + s.x + "," + my + " " + t.x + "," + my + " " + t.x + "," + (t.y - 14),
        fill: "none", stroke: isRS ? "#177066" : "#bf3f2b", "stroke-width": 2,
        "marker-end": isRS ? "url(#ar-rd)" : "url(#ar-rd2)"
      }));
      var lbl = util.svgEl("text", { x: (s.x + t.x) / 2, y: my + 1, "text-anchor": "middle", style: "font-family:var(--font-mono);font-size:9px;fill:" + (isRS ? "#0e4f48" : "#93301f") });
      lbl.textContent = fmtWords(m.words) + "字";
      svg.appendChild(lbl);
    });
    for (var q = 0; q < p; q++) {
      var pp = pos[q];
      svg.appendChild(util.svgEl("circle", { cx: pp.x, cy: pp.y, r: 15, fill: "#fff", stroke: "#46525f", "stroke-width": 1.6 }));
      var tx = util.svgEl("text", { x: pp.x, y: pp.y + 4, "text-anchor": "middle", style: "font-family:var(--font-mono);font-size:10.5px;fill:#1d2733" });
      tx.textContent = "P" + q;
      svg.appendChild(tx);
    }
    return svg;
  }

  /* 递归加倍状态芯片：每处理器当前持有的块区间 × 贡献者数 */
  function rdState(p, n, ranges, contrib) {
    var wrap = util.el("div", { style: "margin-top:0.6rem;display:flex;flex-wrap:wrap;gap:0.4rem" });
    for (var i = 0; i < p; i++) {
      var box = util.el("div", { style: "border:1px solid var(--rule);border-radius:var(--radius);padding:0.3rem 0.5rem;font-size:0.72rem;background:#fff;min-width:7.8rem" });
      box.appendChild(util.el("div", { style: "font-weight:700;font-family:var(--font-mono);margin-bottom:0.15em", text: "P" + i }));
      var k = contrib[i].length;
      var rs = ranges[i] || [];
      var txt = rs.map(function (rg) { return rg[1] - rg[0] === 1 ? "块" + rg[0] : "块[" + rg[0] + "," + rg[1] + ")"; }).join(" ");
      box.appendChild(util.el("div", {
        style: "font-family:var(--font-mono);color:" + (k === p ? "var(--teal-2);font-weight:700" : "var(--ink-2)"),
        text: (txt || "—") + " × " + k + "/" + p,
        title: "持有：" + txt + "（每块 " + fmtWords(n / p) + " 字）；已合并贡献者 {" + contrib[i].join(",") + "}"
      }));
      wrap.appendChild(box);
    }
    return wrap;
  }

  /* ================= 图 8-2：轮次步进图解 ================= */

  PC.vizInit = PC.vizInit || {};
  PC.vizInit.allreduce = function (mount) {
    PC.stepper.create({
      mount: mount,
      id: "viz-allreduce",
      no: "图 8-2",
      title: "allreduce 轮次图解：环形 对照 递归加倍",
      sub: "逐轮追踪消息与块覆盖；成本按 α-β 模型累计",
      inputs: [
        { id: "algo", label: "算法", type: "select", value: "ring", options: [{ value: "ring", label: "环形" }, { value: "rd", label: "递归加倍" }] },
        { id: "p", label: "处理器 p", type: "select", value: "4", options: [{ value: "2", label: "2" }, { value: "4", label: "4" }, { value: "8", label: "8" }] },
        { id: "n", label: "n（字/处理器）", type: "range", min: 64, max: 4096, step: 64, value: 1000 },
        { id: "alpha", label: "α（μs/消息）", type: "range", min: 0, max: 20, step: 0.5, value: 1 },
        { id: "beta", label: "β（μs/字）", type: "range", min: 0, max: 0.5, step: 0.01, value: 0.1 }
      ],
      codeTitle: "伪代码",
      code: function (trace) {
        return trace.meta.algo === "ring" ? [
          "// 环形 allreduce = reduce-scatter + allgather（共 2(p−1) 轮）",
          "// 初始：P_i 持各块的自身贡献；结果切成 p 块、每块 n/p 字",
          "RS 轮 r：P_i → P_{i+1}：块 (i−r) mod p 的部分和（n/p 字）",
          "AG 轮 t：P_i → P_{i+1}：块 (i+1−t) mod p 的完整块（n/p 字）",
          "// 成本：2(p−1)·α + 2(p−1)/p·n·β（n = 每处理器数据量）"
        ] : [
          "// 递归加倍 allreduce = 递归减半 RS + 递归加倍 AG（各 log₂p 轮）",
          "// 初始：P_i 持完整本地缓冲（n 字）；伙伴 = i XOR 2^k",
          "RS 轮 k：交换半缓冲（各 n/2^{k+1} 字），第 k 位为 0 方留低半区、为 1 方留高半区",
          "AG 轮 k：交换全部完整块（各 2^k·n/p 字），取并集",
          "// 成本：2log₂p·α + 2(p−1)/p·n·β（n = 每处理器数据量）"
        ];
      },
      build: function (inputs) {
        var p = parseInt(inputs.p, 10), n = Number(inputs.n);
        var alpha = Number(inputs.alpha), beta = Number(inputs.beta);
        if (inputs.algo === "ring") return ringTrace(p, n, alpha, beta);
        return rdTrace(p, n, alpha, beta);
      },
      render: function (ctx) {
        var c = ctx.canvas, d = ctx.step.data, meta = ctx.trace.meta;
        var p = meta.p, n = meta.n;
        if (d.summary) return renderSummary(c, d, ctx);
        if (meta.algo === "ring") {
          c.appendChild(ringSVG(p, d.msgs));
          c.appendChild(holdGrid(p, d.hold, d.changed));
          var ml = util.el("div", { style: "font-size:0.8rem;color:var(--ink-2);margin-top:0.5rem" });
          ml.innerHTML = "本轮 " + d.msgs.length + " 条消息（每处理器 1 条 × n/p = " + fmtWords(n / p) + " 字）：" +
            d.msgs.slice(0, 8).map(function (m) { return "P" + m.from + "→P" + m.to + "(块" + m.block + ")"; }).join("，") +
            (d.msgs.length > 8 ? " …" : "");
          c.appendChild(ml);
        } else {
          c.appendChild(rdSVG(p, d.pairs, d.phase));
          c.appendChild(rdState(p, n, d.ranges, d.contrib));
          c.appendChild(util.el("div", { style: "font-size:0.8rem;color:var(--ink-2);margin-top:0.5rem", text:
            d.phase === "rs"
              ? "本轮 " + d.pairs.length + " 对伙伴交换半缓冲（每方 " + fmtWords(d.info.halfWords) + " 字）；缓冲区每轮减半，贡献者集合并集。RS 结束后每个处理器恰好持有一块完整结果——落在哪一块由位结构决定（i 的位反转，蝴蝶网络特性），但不要紧：AG 阶段会把全部块分发给大家。"
              : d.phase === "ag"
                ? "本轮 " + d.pairs.length + " 对伙伴交换各自持有的全部完整块（每方 " + fmtWords(d.info.words) + " 字）并取并集；覆盖每轮翻倍。"
                : "初始状态：每个处理器持有完整本地缓冲（n = " + fmtWords(n) + " 字）；第 k 轮的伙伴 = i XOR 2^k。点「下一步」或按 → 开始递归减半。" }));
        }
      },
      stats: function (ctx) {
        var d = ctx.step.data, meta = ctx.trace.meta;
        if (d.summary) return [];
        var phaseTxt = d.phase === "init" ? "初始" :
          (d.phase === "rs" ? "reduce-scatter 轮 " + (d.round + 1) : "allgather 轮 " + (d.round + 1));
        /* 双轨读数：消息轨（条数）驱动延迟项、字节轨（字数）驱动带宽项——
           两算法带宽项相同（2(p−1)/p·n·β），差别全在消息轨（轮数）；累计成本 = 两轨之和。 */
        var msgs = d.roundsDone * meta.p;
        var lat = d.roundsDone * meta.alpha;
        var bw = d.words * meta.beta;
        return [
          { label: "阶段", value: phaseTxt },
          { label: "轮次", value: d.roundsDone + " / " + d.totalRounds, cls: d.roundsDone === d.totalRounds ? "teal" : "" },
          { label: "消息轨 · 累计消息", value: msgs + " 条", title: "全系统累计单向消息：每轮每个处理器发出 1 条（环形 → 右邻居；递归加倍 → 伙伴，双向各计 1 条）。消息条数 × α = 延迟项，与 n 无关。" },
          { label: "字节轨 · 累计字数/处理器", value: fmtWords(d.words) + " 字", title: "每个处理器累计发出的字数（环形：每轮 1 块 n/p 字；递归加倍：RS 半缓冲逐轮减半、AG 完整块逐轮翻倍）。字数 × β = 带宽项。" },
          { label: "延迟项（轮次×α）", value: fmtTime(lat), title: "消息轨驱动：每轮 1 次启动开销 α；与数据量 n 无关。" },
          { label: "带宽项（字数×β）", value: fmtTime(bw), title: "字节轨驱动：每字传输开销 β；与轮次结构无关。" },
          { label: "累计成本 = 延迟 + 带宽", value: fmtTime(d.cost), cls: "accent" }
        ];
      },
      table: function (ctx) {
        var d = ctx.step.data, meta = ctx.trace.meta;
        if (d.summary || d.phase === "init") return null;
        if (meta.algo === "ring") {
          return {
            caption: "本轮消息（每处理器 1 条，n/p = " + fmtWords(meta.n / meta.p) + " 字）",
            head: ["发送方", "接收方", "块", "类型"],
            rows: d.msgs.map(function (m) { return ["P" + m.from, "P" + m.to, "块" + m.block, d.phase === "rs" ? "部分和" : "完整块"]; })
          };
        }
        return {
          caption: "本轮交换（递归加倍：伙伴 = i XOR 2^k）",
          head: ["处理器对", "每方字数", "阶段"],
          rows: d.pairs.map(function (m) { return ["P" + m.a + " ↔ P" + m.b, fmtWords(m.words), d.phase === "rs" ? "RS（半缓冲）" : "AG（完整块并集）"]; })
        };
      },
      legend: [
        { label: "部分和（贡献者已合并）", cls: "read-src" },
        { label: "完整块（p/p 贡献者）", cls: "pair" },
        { label: "本轮变化", cls: "sel" },
        { label: "尚无贡献", cls: "pad-cell" }
      ],
      footnote: "模型与约定（连同结论一起记住）：n = 每个处理器持有的数据量（MPI 缓冲/结果大小），切成 p 块、每块 n/p 字；α-β 模型不计争用，也不计本地归约计算项 γ（Thakur 原式含 (p−1)/p·n·γ，两算法相同 [S38]）。环形每轮 p 条消息同时在飞、只走邻居边；递归加倍每轮 p/2 对伙伴同时交换、需要任意点对通信能力。两算法带宽项相同 2(p−1)/p·n·β——差别全在轮数（延迟项）；成本曲线对比见图 8-3。统计条为双轨读数：消息轨（累计消息条数 → 延迟项 = 轮次×α，与 n 无关）与字节轨（每处理器累计字数 → 带宽项 = 字数×β），累计成本 = 两轨之和。计数口径（常驻小字，触屏亦可读）：消息轨 = 全系统累计单向消息，每轮每个处理器发出 1 条（环形 → 右邻居；递归加倍 → 伙伴，双向各计 1 条）；字节轨 = 每处理器累计发出字数（环形：每轮 1 块 n/p 字；递归加倍：RS 半缓冲逐轮减半、AG 完整块逐轮翻倍）。"
    });
  };

  function renderSummary(c, d, ctx) {
    var meta = ctx.trace.meta, p = meta.p, n = meta.n;
    var ring = d.ring || null, rd = d.rd || null;
    var latR = ring ? ring.lat : 2 * (p - 1) * meta.alpha;
    var bwR = ring ? ring.bw : 2 * (p - 1) / p * n * meta.beta;
    var latD = rd ? rd.lat : 2 * Math.round(Math.log(p) / Math.LN2) * meta.alpha;
    var bwD = rd ? rd.bw : 2 * (p - 1) / p * n * meta.beta;
    var L = Math.round(Math.log(p) / Math.LN2);
    c.appendChild(util.el("div", { class: "callout key", html: "<span class='callout-title'>轮次汇总</span>本次配置（p=" + p + "，n=" + n + " 字/处理器，α=" + meta.alpha + "，β=" + meta.beta + "）：本算法共 " + (ring ? ring.rounds : rd.rounds) + " 轮；环形 T = " + fmtTime(latR + bwR) + "，递归加倍 T = " + fmtTime(latD + bwD) + "。带宽项两者相同（" + fmtTime(bwR) + "）；延迟差 = 2(p−1−log₂p)·α = " + fmtTime(2 * (p - 1 - L) * meta.alpha) + "——与 n 无关的常数。" }));
    if (meta.algo === "ring") {
      c.appendChild(holdGrid(p, d.hold, null));
      c.appendChild(util.el("div", { style: "font-size:0.82rem;color:var(--ink-2);margin-top:0.5em", text: "每个处理器都持有全部 p 块的完整归约结果（绿格 = p/p 贡献者）。RS 阶段的中间部分和只是实现细节——真实 MPI 实现会复用/丢弃缓冲区；决定成本的是消息数与字节数，不是这份覆盖表。" }));
    } else {
      c.appendChild(util.el("div", { style: "font-size:0.82rem;color:var(--ink-2);margin-top:0.5em", text: "AG 结束后每个处理器持有全部 p 块的完整归约结果（n 字）。注意 RS 阶段「谁最终持有哪一块」由位结构决定（一个固定置换）——这不要紧：AG 阶段会把所有完整块分发给所有人，这正是递归加倍 AG 的「并集」结构。" }));
    }
  }

  /* ================= 图 8-3：成本曲线计算器（live） ================= */

  PC.vizInit.allreduceCost = function (mount) {
    PC.stepper.create({
      mount: mount,
      id: "viz-allreduce-cost",
      no: "图 8-3",
      title: "allreduce 成本曲线：环形 对照 递归加倍",
      sub: "拖动 p、n、α、β，看两条成本曲线的分岔（默认值 = 练习 8-5）",
      inputs: [
        { id: "p", label: "处理器 p", type: "range", min: 2, max: 64, step: 1, value: 64 },
        { id: "n", label: "n（字/处理器）", type: "range", min: 16, max: 4096, step: 16, value: 1000 },
        { id: "alpha", label: "α（μs/消息）", type: "range", min: 0, max: 20, step: 0.5, value: 1 },
        { id: "beta", label: "β（μs/字）", type: "range", min: 0, max: 0.5, step: 0.01, value: 0.1 }
      ],
      live: true,
      build: function () { return { steps: [{ phase: "live", codeLine: null, note: "", data: {} }], meta: {} }; },
      code: [
        "// α-β 成本模型（n = 每处理器数据量；忽略 γ 与争用）",
        "环形：     T = 2(p−1)·α + 2(p−1)/p·n·β",
        "递归加倍： T = 2log₂p·α + 2(p−1)/p·n·β",
        "带宽下界（Patarasuk–Yuan）：2(p−1)/p·n·β——环形达到，故带宽最优"
      ],
      codeTitle: "成本模型",
      render: function (ctx) {
        var c = ctx.canvas;
        var p = ctx.inputs.p, n = ctx.inputs.n, alpha = ctx.inputs.alpha, beta = ctx.inputs.beta;
        var pMax = 64;
        function tRing(x) { return 2 * (x - 1) * alpha + 2 * (x - 1) / x * n * beta; }
        function tRd(x) { var Lg = Math.log(x) / Math.LN2; return 2 * Lg * alpha + 2 * (x - 1) / x * n * beta; }
        function tBw(x) { return 2 * (x - 1) / x * n * beta; }
        var yMax = Math.max(tRing(pMax), tRd(pMax), 10) * 1.08;
        var W = 640, H = 300, padL = 52, padB = 34, padT = 14, padR = 12;
        var X = function (x) { return padL + (W - padL - padR) * (x - 1) / (pMax - 1); };
        var Y = function (y) { return H - padB - (H - padB - padT) * Math.min(y, yMax) / yMax; };
        var svg = util.svgEl("svg", { viewBox: "0 0 " + W + " " + H, width: "100%", style: "max-width:" + W + "px", role: "img", "aria-label": "allreduce 成本曲线" });
        for (var g = 0; g <= 4; g++) {
          var yy = padT + (H - padB - padT) * g / 4;
          var val = yMax * (1 - g / 4);
          svg.appendChild(util.svgEl("line", { x1: padL, y1: yy, x2: W - padR, y2: yy, stroke: "#d3d7cc", "stroke-width": 1 }));
          var lbl = util.svgEl("text", { x: padL - 6, y: yy + 4, "text-anchor": "end", style: "font-family:var(--font-mono);font-size:10px;fill:#77828d" });
          lbl.textContent = val >= 1000 ? (val / 1000).toFixed(1) + "k" : String(Math.round(val * 10) / 10);
          svg.appendChild(lbl);
        }
        [2, 8, 16, 32, 64].forEach(function (x) {
          var t = util.svgEl("text", { x: X(x), y: H - padB + 16, "text-anchor": "middle", style: "font-family:var(--font-mono);font-size:10px;fill:#77828d" });
          t.textContent = String(x);
          svg.appendChild(t);
        });
        var xt = util.svgEl("text", { x: W / 2, y: H - 4, "text-anchor": "middle", style: "font-size:11px;fill:#46525f" });
        xt.textContent = "处理器数 p（y 轴：时间，μs）";
        svg.appendChild(xt);
        var dB = "";
        for (var xb = 2; xb <= pMax; xb += 1) dB += (xb === 2 ? "M" : "L") + X(xb).toFixed(1) + "," + Y(tBw(xb)).toFixed(1);
        svg.appendChild(util.svgEl("path", { d: dB, fill: "none", stroke: "#bfc4b7", "stroke-width": 2, "stroke-dasharray": "5 4" }));
        var dR = "";
        for (var xr = 2; xr <= pMax; xr += 1) dR += (xr === 2 ? "M" : "L") + X(xr).toFixed(1) + "," + Y(tRing(xr)).toFixed(1);
        svg.appendChild(util.svgEl("path", { d: dR, fill: "none", stroke: "#bf3f2b", "stroke-width": 2.2 }));
        var pw = [];
        for (var k = 1; k <= 6; k++) { var pv = Math.pow(2, k); if (pv <= pMax) pw.push(pv); }
        var dD = "";
        pw.forEach(function (pv, idx) { dD += (idx === 0 ? "M" : "L") + X(pv).toFixed(1) + "," + Y(tRd(pv)).toFixed(1); });
        svg.appendChild(util.svgEl("path", { d: dD, fill: "none", stroke: "#177066", "stroke-width": 2.2 }));
        pw.forEach(function (pv) {
          svg.appendChild(util.svgEl("circle", { cx: X(pv), cy: Y(tRd(pv)), r: 3, fill: "#177066" }));
        });
        svg.appendChild(util.svgEl("line", { x1: X(p), y1: padT, x2: X(p), y2: H - padB, stroke: "#5a5e9e", "stroke-width": 1.4, "stroke-dasharray": "3 3" }));
        svg.appendChild(util.svgEl("circle", { cx: X(p), cy: Y(tRing(p)), r: 4.5, fill: "#bf3f2b", stroke: "#fff", "stroke-width": 1.5 }));
        var isP2 = Math.abs(Math.log(p) / Math.LN2 - Math.round(Math.log(p) / Math.LN2)) < 1e-9;
        if (isP2) svg.appendChild(util.svgEl("circle", { cx: X(p), cy: Y(tRd(p)), r: 4.5, fill: "#177066", stroke: "#fff", "stroke-width": 1.5 }));
        c.appendChild(svg);

        var lg = util.el("div", { class: "viz-legend", style: "padding:0.4rem 0 0" });
        [["环形 2(p−1)α + 2(p−1)/p·n·β", "#bf3f2b", ""], ["递归加倍 2log₂p·α + 2(p−1)/p·n·β（仅 2 的幂精确）", "#177066", ""], ["带宽下界 2(p−1)/p·n·β", "#bfc4b7", "5 4"]].forEach(function (it) {
          var item = util.el("span", { class: "lg-item" });
          item.appendChild(util.el("span", { class: "sw", style: "height:0;border:none;border-top:3px " + (it[2] ? "dashed" : "solid") + " " + it[1] + ";width:1.3rem" }));
          item.appendChild(document.createTextNode(it[0]));
          lg.appendChild(item);
        });
        c.appendChild(lg);

        var chips = util.el("div", { class: "stat-chips", style: "margin-top:0.5rem" });
        chips.appendChild(util.el("span", { class: "stat-chip", html: "p = <b>" + p + "</b>" + (isP2 ? "" : "（非 2 的幂：递归加倍按公式外推）") }));
        chips.appendChild(util.el("span", { class: "stat-chip accent", html: "环形 T = <b>" + fmtTime(tRing(p)) + "</b>" }));
        chips.appendChild(util.el("span", { class: "stat-chip teal", html: "递归加倍 T = <b>" + fmtTime(tRd(p)) + "</b>" }));
        chips.appendChild(util.el("span", { class: "stat-chip", html: "延迟差 = 2(p−1−log₂p)α = <b>" + fmtTime(2 * (p - 1 - Math.log(p) / Math.LN2) * alpha) + "</b>（与 n 无关）" }));
        chips.appendChild(util.el("span", { class: "stat-chip", html: "带宽项（两者相同）= <b>" + fmtTime(tBw(p)) + "</b>" }));
        c.appendChild(chips);

        c.appendChild(util.el("div", { style: "font-size:0.82rem;color:var(--ink-2);margin-top:0.6em", text:
          "读法：两条曲线只在 p = 2 重合，此后是「分岔」而不是「交叉」——α-β 模型内递归加倍恒不慢于环形（带宽项相同，延迟项 2log₂p·α ≤ 2(p−1)α），差距 2(p−1−log₂p)·α 与 n 无关。把 α 拖到 0：两曲线并到带宽下界上（此时选型完全由模型外因素决定）。把 β 拖大、p 拖小：延迟差占比上升，递归加倍优势更明显。真实集群上大消息常选环形，理由不在公式里：递归加倍要任意点对同时通信、争用对分带宽，环形只走邻居边 [S38, S39]。" }));
      },
      stats: function () { return []; },
      table: function () { return null; },
      footnote: "与 2.8 节加速比计算器同构：同一坐标系里放两条成本曲线 + 一条理论下界，拖参数看相对位置。递归加倍的公式 2log₂p·α 只对 2 的幂 p 精确（非幂需额外轮次补齐 [S38] §4.1.1）；Thakur 原式另含本地归约项 (p−1)/p·n·γ（两算法相同，此处从略）。"
    });
  };
}());