/* viz/pram-viz.js —— 第 3 章 3.2：PRAM 轮语义图解（图 3-1）
    把 3.2 节的轮语义跑起来：同步步（所有活跃处理器同时执行）→ 读快照（读发生在写之前）
    → 按变体裁决冲突（EREW/CREW/CRCW COMMON/ARBITRARY/PRIORITY）→ 写提交。
    语义依据（均经原文核对，见 docs/research-notes.md）：
    - 同步轮与写规则：Karp & Ramachandran 1990 [S7]（EREW/CREW/CRCW 定义与强弱关系；
      COMMON/ARBITRARY/PRIORITY 写裁决）；
    - 「读发生在写之前」（快照语义）：Blelloch 等 15-852 讲义 [S2] §8.1（p.52–53）。
    两个场景：
    - scan：Hillis–Steele 扫描一轮（A[i] ← A[i] + A[i−2ᵏ]，i ≥ 2ᵏ 并行）——演示并发读
      （CREW/CRCW 合法、EREW 禁止 → 双缓冲替代）与「读旧值、写新值」；
    - write：全体处理器写同一单元（认领）再一起读回——演示写冲突裁决四种规则。
    追踪构造器挂在 PC.pram 上（纯函数，可离线用 node 复验：scripts/test-pram.cjs）。 */
(function () {
  "use strict";
  var PC = window.PC, viz = PC.viz, util = PC.util;

  /* ================= 追踪构造（纯函数） ================= */

  /* 对一个轮次内的读/写做变体合法性分析与裁决。
     reads/writes: [{p, cell, val}]；返回 {cells: {c: info}, violations: [...]}。
     info: {readers, writers, procs（访问该单元的不同处理器数）, violation, kind,
            winner（提交者编号；未定义时 null）, commonFail, undefined} }
     规则（[S7]）：
     - EREW：同一单元被 ≥2 个不同处理器访问（读/写任一组合）即非法；
       单个处理器「同轮读又写同一单元」不属并发，按读先于写处理（合法）。
     - CREW：并发读合法；≥2 个写者即非法。
     - CRCW：≥2 个写者按规则裁决——COMMON 要求所有写者同值（否则失败）；
       ARBITRARY 任一审裁（图示取中间编号写者，算法不得假设是谁）；
       PRIORITY 编号最小者胜（本站约定；教材亦允许「最大者胜」，随模型定义）。 */
  function analyzeRound(reads, writes, variant) {
    var readers = {}, writers = {};
    (reads || []).forEach(function (r) { (readers[r.cell] = readers[r.cell] || []).push(r.p); });
    (writes || []).forEach(function (w) { (writers[w.cell] = writers[w.cell] || []).push(w.p); });
    var cells = {}, violations = [], seen = {};
    Object.keys(readers).concat(Object.keys(writers)).forEach(function (ck) {
      if (seen[ck]) return; seen[ck] = true;
      var c = Number(ck);
      var rd = readers[c] || [], wr = writers[c] || [];
      var procsSet = {};
      rd.concat(wr).forEach(function (p) { procsSet[p] = true; });
      var procs = Object.keys(procsSet).length;
      var info = { readers: rd, writers: wr, procs: procs, violation: false, kind: null, winner: null, commonFail: false, undefined: false };
      if (variant === "erew") {
        if (procs >= 2) { info.violation = true; info.kind = "EREW：同一单元被多个处理器并发访问（读/读、读/写、写/写均禁止）"; }
      } else if (variant === "crew") {
        if (wr.length >= 2) { info.violation = true; info.kind = "CREW：禁止并发写（并发读合法）"; }
      } else {
        if (wr.length >= 2) {
          if (variant === "crcw-common") {
            var v0 = null, same = true;
            (writes || []).forEach(function (w) {
              if (w.cell !== c) return;
              if (v0 === null) v0 = w.val; else if (w.val !== v0) same = false;
            });
            if (same) { info.winner = wr[0]; }
            else { info.commonFail = true; info.undefined = true; }
          } else if (variant === "crcw-arb") {
            info.winner = wr[Math.floor(wr.length / 2)]; /* arbitrary：任取其一，此处取中间编号示意 */
          } else {
            info.winner = wr.slice().sort(function (a, b) { return a - b; })[0]; /* priority：编号最小 */
          }
        } else if (wr.length === 1) {
          info.winner = wr[0];
        }
      }
      if (info.violation || info.commonFail) {
        violations.push({ cell: c, kind: info.violation ? info.kind : "CRCW-COMMON：各写者值不同，规则失败", procs: rd.concat(wr) });
      }
      cells[c] = info;
    });
    return { cells: cells, violations: violations };
  }

  /* 提交写入。mode = "always"（扫描场景：即便本轮违规也按「假设执行」提交，便于对照语义）
     或 "defined-only"（认领场景：违规/裁决失败的单元保持未定义——该场景的要旨正是「不可表达」）。 */
  function commit(writes, cells, mode) {
    var out = {}, undef = [];
    (writes || []).forEach(function (w) {
      var info = cells[w.cell] || { winner: null, violation: false, commonFail: false, undefined: false };
      if (mode === "defined-only" && (info.violation || info.commonFail || info.undefined)) {
        if (undef.indexOf(w.cell) < 0) undef.push(w.cell);
        return;
      }
      if (info.winner !== null && info.winner !== w.p) return; /* 多写者但非胜者：不提交 */
      out[w.cell] = w.val;
    });
    return { applied: out, undefinedCells: undef };
  }

  function buildTrace(opts) {
    var variant = opts.variant || "crew";
    var scenario = opts.scenario || "scan";
    var n = Math.max(4, Math.min(8, Math.round(opts.n || 8)));
    var steps = [];
    var i, k;

    if (scenario === "scan") {
      /* Hillis–Steele 包容扫描：轮 k：i ≥ 2ᵏ 的处理器并行执行 A[i] ← A[i] + A[i−2ᵏ] */
      var src = parseArr(opts.arr || "");
      var arr = [];
      for (i = 0; i < n; i++) arr.push(i < src.length ? src[i] : 1);
      var mem = arr.slice();
      var rounds = Math.round(Math.log(n) / Math.LN2);
      var notePad = src.length !== n ? "（输入长度与 n 不符：已截取/补 1）" : "";

      steps.push({
        phase: "初始", codeLine: 1,
        note: "初始内存快照 A = [" + arr.join(", ") + "]。" + notePad + "同步轮语义：以下每一轮中，全部活跃处理器<b>同时</b>执行——所有读都发生在本轮任何写之前（读先于写，[S2] §8.1）。",
        data: { phase: "init", round: -1, memBefore: mem.slice(), memAfter: mem.slice(), reads: [], writes: [], cells: {}, violations: [], rounds: rounds, span: rounds }
      });
      for (k = 0; k < rounds; k++) {
        var dist = Math.pow(2, k);
        var reads = [], writes = [];
        for (i = dist; i < n; i++) {
          reads.push({ p: i, cell: i - dist, val: mem[i - dist] });
          reads.push({ p: i, cell: i, val: mem[i] });
          writes.push({ p: i, cell: i, val: mem[i] + mem[i - dist] });
        }
        var an = analyzeRound(reads, writes, variant);
        var cm = commit(writes, an.cells, "always");
        var memBeforeSnap = mem.slice();
        var memAfter = mem.slice();
        Object.keys(cm.applied).forEach(function (ck) { memAfter[Number(ck)] = cm.applied[ck]; });
        var illegal = an.violations.length > 0;
        mem = memAfter;
        steps.push({
          phase: "扫描轮 " + (k + 1), codeLine: 2,
          note: (illegal
            ? "<b>本轮在 " + variant.toUpperCase() + " 上非法</b>（" + an.violations.length + " 处并发访问）——图中按「假设执行」画出以供对照；合法实现须改结构（EREW 双缓冲，见下方说明）。"
            : "轮 " + k + "（步长 2^" + k + " = " + dist + "）：i ≥ " + dist + " 的处理器并行执行 A[i] ← A[i] + A[i−" + dist + "]。注意<b>读旧值、写新值</b>：每个 P<sub>i</sub> 同轮读 A[i] 的旧值、写其新值（读先于写）；且 P<sub>i+" + dist + "</sub> 读到的 A[i] 也是旧值——尽管 P<sub>i</sub> 同轮正在写它。") +
            (variant === "erew" ? " EREW 上并发读同一单元被禁止：替代是显式双缓冲——先整轮把旧值读入临时数组（每单元恰一个读者），再整轮写回；轮数与每轮读写量不变（成本不变、结构不同）。" : ""),
          data: {
            phase: "round", round: k, memBefore: memBeforeSnap, memAfter: memAfter.slice(),
            reads: reads, writes: writes, cells: an.cells, violations: an.violations,
            applied: cm.applied, undefinedCells: cm.undefinedCells,
            rounds: rounds, span: rounds, dist: dist
          }
        });
      }
      steps.push({
        phase: "汇总", codeLine: 7,
        note: "扫描完成：A = [" + mem.join(", ") + "] = 输入的前缀和（包容扫描）。跨度 = 轮数 = log₂" + n + " = " + rounds + "——「轮」是 PRAM 的良定义单位，这正是复杂度类用轮数度量并行度的原因（第 9 章 NC 的「多对数深度」即此意义的轮数）。" +
          (variant === "erew" ? " EREW 下除最后一轮外各轮均被标红（步长 2ᵏ < n/2 时存在并发访问）；最后一轮（步长 n/2）恰好无并发——每单元至多被一个处理器访问，但前几轮的非法正说明为什么 EREW 上必须双缓冲重排。" : ""),
        data: { phase: "summary", summary: true, round: rounds - 1, memBefore: mem.slice(), memAfter: mem.slice(), reads: [], writes: [], cells: {}, violations: [], rounds: rounds, span: rounds }
      });
      return { steps: steps, meta: { scenario: "scan", variant: variant, n: n, rounds: rounds } };
    }

    /* write 场景：全体处理器写同一单元 A[0]（认领），下一轮全体读回 */
    var mem2 = [0];
    steps.push({
      phase: "初始", codeLine: 1,
      note: "认领场景：共享内存只有 A[0]（初值 0），" + n + " 个处理器都试图「认领」它——各自把自己的编号写进去。这是 BFS 去重（第 6 章）与 test-and-set（3.3 节）的模型原型：同一单元被多方并发写。",
      data: { phase: "init", round: -1, memBefore: mem2.slice(), memAfter: mem2.slice(), reads: [], writes: [], cells: {}, violations: [] }
    });
    /* 轮 1：并发写 */
    var writes1 = [];
    for (i = 0; i < n; i++) writes1.push({ p: i, cell: 0, val: i });
    var an1 = analyzeRound([], writes1, variant);
    var cm1 = commit(writes1, an1.cells, "defined-only");
    var memW = mem2.slice();
    Object.keys(cm1.applied).forEach(function (ck) { memW[Number(ck)] = cm1.applied[ck]; });
    if (cm1.undefinedCells.length) memW[0] = undefined; /* 该变体下无裁决：模型未定义 */
    var v1 = an1.violations.length > 0;
    steps.push({
      phase: "并发写轮", codeLine: 3,
      note: v1
        ? "<b>本轮在 " + variant.toUpperCase() + " 上非法</b>：" + (an1.cells[0] ? an1.cells[0].kind || "CRCW-COMMON：各写者值不同，规则失败" : "") + " 模型未定义结果——这类程序在该变体上<b>不可表达</b>，必须改算法（EREW/CREW 上用扫描/排序去重，第 6 章；或用 CRCW 的 test-and-set，3.3 节）。"
        : (an1.cells[0] && an1.cells[0].winner !== null
          ? (variant === "crcw-pri"
            ? "PRIORITY 裁决：编号最小的写者 P" + an1.cells[0].winner + " 获胜——裁决是确定性的，可直接表达 max/min 归约（3.3 节表）。"
            : "ARBITRARY 裁决：任一写者获胜——图中取 P" + an1.cells[0].winner + " 示意；<b>算法不得假设是谁</b>（test-and-set 去重正依赖「返回旧值 + 任一获胜」，3.3 节）。")
          : "COMMON 裁决：所有写者同值才可提交。"),
      data: {
        phase: "round", round: 0, writePhase: true,
        memBefore: mem2.slice(), memAfter: memW.slice(),
        reads: [], writes: writes1, cells: an1.cells, violations: an1.violations,
        applied: cm1.applied, undefinedCells: cm1.undefinedCells
      }
    });
    mem2 = memW;
    /* 轮 2：全体读回 */
    var reads2 = [];
    for (i = 0; i < n; i++) reads2.push({ p: i, cell: 0, val: mem2[0] });
    var an2 = analyzeRound(reads2, [], variant);
    var undefCell = an1.cells[0] && (an1.cells[0].undefined || an1.cells[0].violation);
    var readVal = undefCell ? undefined : mem2[0];
    steps.push({
      phase: "并发读轮", codeLine: 8,
      note: undefCell
        ? "读回：上一轮的并发写未定义，A[0] 的值<b>模型未定义</b>（各机器实现可能不同）——「非法程序 + 未定义行为」的双重教训。"
        : "读回：全体处理器并发读 A[0] = " + readVal + "（认领结果）。并发读在 CREW/CRCW 合法；" + (variant === "erew" ? "但 <b>EREW 禁止并发读</b>——本轮同样非法（EREW 上连「一起看结果」都要排队或走双缓冲）。" : "EREW 上则仍非法。") + " 「写者获胜 + 读返回旧值」的组合就是 test-and-set 的语义基础。",
      data: {
        phase: "round", round: 1, readPhase: true,
        memBefore: mem2.slice(), memAfter: mem2.slice(),
        reads: reads2, writes: [], cells: an2.cells, violations: an2.violations,
        applied: {}, undefinedCells: undefCell ? [0] : [], readVal: readVal
      }
    });
    steps.push({
      phase: "汇总", codeLine: 4,
      note: "小结：同一程序（并发写同一单元再读回）在五个变体下五种命运——EREW/CREW 直接非法；CRCW-COMMON 因值不同而失败；CRCW-ARBITRARY 给出「任其一胜」（须配合读旧值做去重）；CRCW-PRIORITY 给出确定性裁决。写冲突规则的选择直接改变算法可行性（3.3 节表）；「模型允许什么」与「算法能表达什么」是同一枚硬币的两面。",
      data: { phase: "summary", summary: true, round: 1, memBefore: mem2.slice(), memAfter: mem2.slice(), reads: [], writes: [], cells: {}, violations: [] }
    });
    return { steps: steps, meta: { scenario: "write", variant: variant, n: n } };
  }

  PC.pram = { buildTrace: buildTrace, analyzeRound: analyzeRound };

  /* 离线（node）环境下 PC.util 可能未加载：提供与 site.js parseArray 同义的兜底解析 */
  var parseArr = (util && util.parseArray) || function (text) {
    var out = [];
    String(text || "").split(/[,，\s]+/).forEach(function (tok) {
      if (!tok) return;
      var v = Number(tok);
      if (isFinite(v)) out.push(v);
    });
    return out;
  };

  /* ================= 渲染 ================= */

  var VARIANT_LABEL = {
    "erew": "EREW（禁止任何并发访问）",
    "crew": "CREW（并发读可、并发写禁）",
    "crcw-common": "CRCW · COMMON（须同值）",
    "crcw-arb": "CRCW · ARBITRARY（任一获胜）",
    "crcw-pri": "CRCW · PRIORITY（编号最小胜）"
  };

  function chipRow(label, items, cls) {
    var row = util.el("div", { class: "arr-row" });
    row.appendChild(util.el("span", { class: "arr-label", text: label }));
    if (!items.length) {
      row.appendChild(util.el("span", { style: "font-size:0.75rem;color:var(--ink-3)", text: "（无）" }));
      return row;
    }
    items.forEach(function (it) {
      row.appendChild(util.el("span", { class: "cell " + (cls || ""), style: "font-size:0.7rem", text: it, title: it }));
    });
    return row;
  }

  PC.vizInit = PC.vizInit || {};
  PC.vizInit.pram = function (mount) {
    PC.stepper.create({
      mount: mount,
      id: "viz-pram",
      no: "图 3-1",
      title: "PRAM 轮语义：同步步 · 读快照 · 写裁决",
      sub: "选变体与场景，逐轮看「读旧值 → 裁决 → 写提交」",
      inputs: [
        {
          id: "variant", label: "PRAM 变体", type: "select", value: "crew",
          options: [
            { value: "erew", label: "EREW（禁止任何并发访问）" },
            { value: "crew", label: "CREW（并发读可、并发写禁）" },
            { value: "crcw-common", label: "CRCW · COMMON（所有写者须同值）" },
            { value: "crcw-arb", label: "CRCW · ARBITRARY（任一获胜）" },
            { value: "crcw-pri", label: "CRCW · PRIORITY（编号最小胜）" }
          ]
        },
        {
          id: "scenario", label: "场景", type: "select", value: "scan",
          options: [
            { value: "scan", label: "扫描一轮：读旧值写新值（并发读 + 快照）" },
            { value: "write", label: "写同一单元：认领与裁决（写冲突）" }
          ]
        },
        { id: "n", label: "处理器数 n", type: "range", min: 4, max: 8, step: 1, value: 8 },
        { id: "arr", label: "A[]（扫描场景）", type: "text", value: "1, 1, 1, 1, 1, 1, 1, 1", size: 18, help: "扫描场景的初始数组（长度 = n）；写场景只用 A[0]" }
      ],
      code: function (trace, inputs) {
        return inputs.scenario === "write" ? [
          "// 认领：n 个处理器写同一单元",
          "并行 for 每个 i：",
          "    写 A[0] ← i（各自编号）",
          "// EREW/CREW：并发写非法",
          "// COMMON：须同值——此处失败",
          "// ARBITRARY：任一获胜",
          "// PRIORITY：编号最小胜",
          "下一轮：并行读 A[0]（并发读）"
        ] : [
          "// Hillis–Steele 扫描（每步一轮）",
          "并行 for i ≥ 2ᵏ：",
          "    A[i] ← A[i] + A[i−2ᵏ]",
          "// 全部读轮初快照（读先于写）",
          "// EREW：并发读非法 → 双缓冲",
          "// CREW/CRCW：并发读合法",
          "// 跨度 = 轮数 = log₂n"
        ];
      },
      codeTitle: "轮语义与场景",
      build: function (inputs) {
        return buildTrace(inputs);
      },
      render: function (ctx) {
        var c = ctx.canvas, d = ctx.step.data || {};
        var variant = ctx.inputs.variant, scenario = ctx.inputs.scenario;

        /* 轮次标题行 */
        var head = util.el("div", { style: "display:flex;flex-wrap:wrap;gap:0.4rem 1rem;align-items:center;margin-bottom:0.6rem" });
        head.appendChild(util.el("span", { class: "stat-chip", html: "变体 <b>" + (VARIANT_LABEL[variant] || variant) + "</b>" }));
        if (d.round >= 0) {
          head.appendChild(util.el("span", { class: "stat-chip teal", html: scenario === "scan" ? ("扫描轮 " + (d.round + 1) + " / " + d.rounds + "（步长 2^" + d.round + "）") : (d.writePhase ? "第 1 轮 · 并发写" : "第 2 轮 · 并发读") }));
        } else {
          head.appendChild(util.el("span", { class: "stat-chip teal", html: "初始状态" }));
        }
        if (d.violations && d.violations.length) head.appendChild(util.el("span", { class: "stat-chip accent", html: "本轮违规 <b>" + d.violations.length + "</b> 处" }));
        c.appendChild(head);

        /* ① 读阶段（快照） */
        var reads = d.reads || [];
        if (scenario === "write" && d.readPhase) {
          c.appendChild(util.el("div", { style: "font-size:0.78rem;color:var(--ink-3);margin:0.5rem 0 0.25em", text: "① 读阶段（快照）：全体处理器并发读同一单元" }));
          c.appendChild(chipRow("", ["P0…P" + (ctx.inputs.n - 1) + " 全部读 A[0] = " + (d.readVal === undefined ? "未定义" : d.readVal)], "read-src"));
        } else if (reads.length) {
          var perProc = {};
          reads.forEach(function (r) { (perProc[r.p] = perProc[r.p] || []).push(r); });
          var chips = Object.keys(perProc).sort(function (a, b) { return a - b; }).map(function (p) {
            var rs = perProc[p];
            return "P" + p + " 读 " + rs.map(function (r) { return "A[" + r.cell + "]=" + r.val; }).join("、");
          });
          c.appendChild(util.el("div", { style: "font-size:0.78rem;color:var(--ink-3);margin:0.5rem 0 0.25em", text: "① 读阶段（快照）：全部读到轮初值——包括本轮正被写的单元" }));
          c.appendChild(chipRow("", chips, "read-src"));
        }

        /* 内存行 */
        var mem = d.memAfter || [];
        var marks = {}, subs = {}, changed = [], titles = {};
        mem.forEach(function (v, idx) {
          var info = (d.cells || {})[idx];
          if (!info) {
            if (d.phase === "init" || d.summary) return;
          }
          var cls = [];
          var rd = info ? info.readers : [], wr = info ? info.writers : [];
          if (rd.length && wr.length) cls.push("pair");
          else if (wr.length) cls.push("write-dst");
          else if (rd.length) cls.push("read-src");
          if (info && info.winner !== null && wr.length >= 2) cls.push("selected");
          if (d.applied && (idx in d.applied)) changed.push(idx);
          if (info && (info.violation || info.commonFail || info.undefined)) {
            subs[idx] = info.commonFail ? "COMMON 失败" : (info.undefined && !info.winner && info.violation ? "非法·未定义" : "违规");
          } else if (info && info.winner !== null && (rd.length + wr.length) > 1) {
            subs[idx] = "← P" + info.winner + (variant === "crcw-arb" ? "（任一）" : "（胜）");
          } else if (rd.length >= 2) {
            subs[idx] = "并发读 ×" + rd.length;
          }
          if (d.memBefore && d.memBefore[idx] !== v) {
            subs[idx] = (subs[idx] ? subs[idx] + " · " : "") + "原 " + d.memBefore[idx];
            if (changed.indexOf(idx) < 0) changed.push(idx);
          }
          marks[idx] = cls.join(" ");
          titles[idx] = "A[" + idx + "]" + (rd.length ? "：读者 {" + rd.join(",") + "}" : "") + (wr.length ? "：写者 {" + wr.join(",") + "}" : "") + (info && info.violation ? "：" + info.kind : "");
        });
        var memLabel = "A =";
        c.appendChild(viz.arrRow(memLabel, mem, { marks: marks, changed: changed, sub: subs, title: titles, fmt: function (v) { return v === undefined ? "⊥" : String(v); } }));
        if (scenario === "write") {
          c.appendChild(util.el("div", { style: "font-size:0.75rem;color:var(--ink-3);margin-top:0.25em", text: "⊥ = 模型未定义（写冲突在该变体上无裁决）" }));
        }

        /* ② 写阶段（裁决 + 提交） */
        var writes = d.writes || [];
        if (writes.length) {
          var wtxt;
          if (scenario === "write") {
            wtxt = ["P0…P" + (ctx.inputs.n - 1) + " 全部写 A[0] ← 各自编号"];
            var winfo = (d.cells || {})[0];
            if (winfo && winfo.winner !== null && winfo.writers.length >= 2) wtxt.push("提交：A[0] ← P" + winfo.winner + " 的值（裁决结果）");
            else if (winfo && (winfo.violation || winfo.commonFail)) wtxt.push("提交：无——模型未定义");
          } else {
            wtxt = writes.map(function (w) { return "P" + w.p + " 写 A[" + w.cell + "] ← " + w.val; });
          }
          c.appendChild(util.el("div", { style: "font-size:0.78rem;color:var(--ink-3);margin:0.5rem 0 0.25em", text: "② 写阶段：裁决后提交（读先于写——本轮的读已全部完成）" }));
          c.appendChild(chipRow("", wtxt, "write-dst"));
        }

        /* 违规/裁决说明 */
        if (d.violations && d.violations.length) {
          var vlist = d.violations.map(function (v) {
            return "A[" + v.cell + "]（访问者 {" + v.procs.join(",") + "}）：" + v.kind;
          }).join("；");
          c.appendChild(util.el("div", { class: "callout warn", style: "margin-top:0.6rem", html: "<span class='callout-title'>本轮在该变体上非法/" + "失败</span>" + util.esc(vlist) + (variant === "erew" && scenario === "scan" ? "。EREW 替代：显式双缓冲——先整轮读入临时数组（每单元恰一个读者），再整轮写回；轮数与读写量不变，成本不变、结构不同（3.2 节）。" : "") }));
        } else if (d.phase === "summary") {
          c.appendChild(util.el("div", { class: "callout key", style: "margin-top:0.6rem", html: "<span class='callout-title'>轮语义三件事</span>① 同步步：所有活跃处理器同时执行（「轮」因此良定义，跨度 = 轮数）；② 读先于写：本轮所有读看到轮初快照；③ 写裁决：并发写按变体规则处理（EREW/CREW 禁止，CRCW 按 COMMON/ARBITRARY/PRIORITY）。" }));
        }
      },
      stats: function (ctx) {
        var d = ctx.step.data || {};
        var chips = [];
        if (ctx.inputs.scenario === "scan") {
          chips.push({ label: "轮/跨度", value: (d.round >= 0 ? (d.round + 1) + " / " : "") + (d.span != null ? d.span : "log₂n"), cls: "teal" });
          chips.push({ label: "本轮读/写", value: (d.reads || []).length + " / " + (d.writes || []).length });
        } else {
          chips.push({ label: "写者数", value: (d.writes || []).length || "—" });
          chips.push({ label: "读者数", value: (d.reads || []).length || "—" });
        }
        chips.push({ label: "违规", value: (d.violations || []).length, cls: (d.violations || []).length ? "accent" : "" });
        var w0 = (d.cells || {})[0];
        if (ctx.inputs.scenario === "write" && w0 && w0.winner !== null && w0.writers.length >= 2) {
          chips.push({ label: "胜者", value: "P" + w0.winner, cls: "teal" });
        }
        return chips;
      },
      table: function (ctx) {
        var d = ctx.step.data || {};
        if (d.phase === "init") return null;
        var rows = [];
        var perProc = {};
        (d.reads || []).forEach(function (r) { (perProc[r.p] = perProc[r.p] || { reads: [], writes: [] }).reads.push(r); });
        (d.writes || []).forEach(function (w) { (perProc[w.p] = perProc[w.p] || { reads: [], writes: [] }).writes.push(w); });
        Object.keys(perProc).sort(function (a, b) { return a - b; }).forEach(function (p) {
          var o = perProc[p];
          var rd = o.reads.map(function (r) { return "A[" + r.cell + "]=" + (r.val === undefined ? "⊥" : r.val); }).join("、") || "—";
          var wr = o.writes.map(function (w) { return "A[" + w.cell + "]←" + w.val; }).join("、") || "—";
          var legal = "合法";
          (d.violations || []).forEach(function (v) {
            if (v.procs.indexOf(Number(p)) >= 0) legal = { t: "非法", cls: "changed" };
          });
          rows.push(["P" + p, rd, wr, legal]);
        });
        if (!rows.length) return null;
        return {
          caption: d.phase === "summary" ? "最终状态（扫描结果 = 前缀和）" : "第 " + ((d.round >= 0 ? d.round + 1 : 1)) + " 轮逐处理器动作（读均为轮初快照值）",
          head: ["处理器", "读（单元=轮初值）", "写（单元←值）", "本变体下合法性"],
          rows: rows
        };
      },
      legend: [
        { label: "本轮读", cls: "read-src" },
        { label: "本轮写", cls: "write-dst" },
        { label: "读旧→写新", cls: "pair" },
        { label: "写冲突胜者", cls: "selected" }
      ],
      footnote: "两个场景对应 3.2 节的两条语义要点：「扫描」演示同步轮 + 读先于写（Hillis–Steele 一轮内读旧值写新值的模型依据；第 4 章图 4-1 的扫描动画用的正是这套轮语义）；「认领」演示写冲突裁决（3.3 节表：test-and-set 需要 ARBITRARY/PRIORITY，BFS 去重在 EREW 上须改扫描——第 6 章练习 6-1）。EREW 最弱也最「诚实」：它禁止的恰是真实共享内存里需要缓存一致性/锁去遮掩的并发访问。"
    });
  };
}());
