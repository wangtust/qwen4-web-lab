/* ==========================================================================
   algorithms/scheduler.js —— DAG 贪心调度、工作窃取、丢失更新（第 2/7 章）
   纯计算模块。
   1) buildDAGTrace：单位代价 DAG 上的贪心（表）调度。
      - 下界 max(W/p, S)（观察 8.1 [S2]）；贪心上界 W/p + S（定理 8.1 [S2]）。
      - 最优调度本身是 NP-hard（Ullman 1975 [S15]），故只比较近似界。
      - 每步（时间轮）记录：就绪集、各处理器执行/空闲及空闲原因、关键路径。
   2) buildStealTrace：二分叉任务树上的工作窃取模拟（Cilk 风格 [S4]，
      界见定理 8.3 [S2]：w/p + O(d + log(1/ε))，概率 1−ε）。
      - 每线程双端队列：己方从底端弹入/弹出，窃取从对方顶端取。
      - 粒度 = 叶任务工作量单位数；随机目标用固定种子（mulberry32）。
   3) buildLostUpdateTrace：丢失更新与修复（第 7 章）。
      - 三种模式：无保护（对抗性交错 → 丢失更新）、CAS 保护（失败重试）、
        线程本地部分和 + 末尾原子归约。交错序列为教学脚本，确定性可复现。
   ========================================================================== */
(function (root, factory) {
  if (typeof module === "object" && typeof module.exports === "object") module.exports = factory();
  else { root.PCALG = root.PCALG || {}; root.PCALG.scheduler = factory(); }
}(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  /* ================= DAG 工具 ================= */

  function parseDAG(nodeCount, edgeText) {
    /* edgeText: "0-1, 0-2, 1-3" 表示 0→1, 0→2, 1→3 */
    var edges = [];
    String(edgeText || "").split(/[,，;；\n]+/).forEach(function (tok) {
      tok = tok.trim();
      if (!tok) return;
      var m = tok.match(/^(\d+)\s*(?:->|→|-)\s*(\d+)$/);
      if (!m) throw new Error("无法解析边：" + tok);
      var a = Number(m[1]), b = Number(m[2]);
      if (a >= nodeCount || b >= nodeCount) throw new Error("顶点编号越界：" + tok);
      if (a === b) return; /* 自环对这些算法无意义，忽略 */
      edges.push([a, b]);
    });
    /* 去重 */
    var seen = {};
    edges = edges.filter(function (e) {
      var k = e[0] + ">" + e[1];
      if (seen[k]) return false;
      seen[k] = 1; return true;
    });
    return edges;
  }

  function topoSort(n, edges) {
    var indeg = new Array(n).fill(0);
    var succ = Array.from({ length: n }, function () { return []; });
    edges.forEach(function (e) { indeg[e[1]]++; succ[e[0]].push(e[1]); });
    var queue = [], order = [];
    for (var i = 0; i < n; i++) if (indeg[i] === 0) queue.push(i);
    while (queue.length) {
      var v = queue.shift();
      order.push(v);
      succ[v].forEach(function (w) { if (--indeg[w] === 0) queue.push(w); });
    }
    if (order.length !== n) throw new Error("图中存在环：调度器只接受 DAG");
    return { order: order, succ: succ };
  }

  /* height[v] = 从 v 出发（含 v）的最长路径节点数；critical = 关键路径节点序列 */
  function criticalInfo(n, edges) {
    var topo = topoSort(n, edges);
    var pred = Array.from({ length: n }, function () { return []; });
    edges.forEach(function (e) { pred[e[1]].push(e[0]); });
    var height = new Array(n).fill(1);
    topo.order.forEach(function (v) {
      pred[v].forEach(function (u) { height[v] = Math.max(height[v], height[u] + 1); });
    });
    /* 从高度最大的节点沿「高度递减的前驱」回溯 */
    var start = 0;
    for (var i = 1; i < n; i++) if (height[i] > height[start]) start = i;
    var path = [start], cur = start;
    for (;;) {
      var best = -1;
      pred[cur].forEach(function (u) { if (best < 0 || height[u] > height[best]) best = u; });
      if (best >= 0 && height[best] + 1 === height[cur]) { path.unshift(best); cur = best; }
      else break;
    }
    return { height: height, critical: path, span: height[start] };
  }

  /* ================= 1) 贪心调度 ================= */

  function buildDAGTrace(nodeCount, edgeText, p, opts) {
    opts = opts || {};
    var edges = parseDAG(nodeCount, edgeText);
    var topo = topoSort(nodeCount, edges);
    var crit = criticalInfo(nodeCount, edges);
    var W = nodeCount, S = crit.span;
    var succ = topo.succ;
    var indeg = new Array(nodeCount).fill(0);
    edges.forEach(function (e) { indeg[e[1]]++; });

    var steps = [];
    var done = new Array(nodeCount).fill(false);
    var remaining = indeg.slice();
    var t = 0;
    var criticalSet = {};
    crit.critical.forEach(function (v) { criticalSet[v] = 1; });
    var maxT = 0;

    steps.push({
      phase: "intro", codeLine: null,
      note: "DAG 共 " + W + " 个任务（单位代价），边表示先后依赖。跨度 S = 关键路径长度 = " + S + "（红色节点）。用 p = " + p + " 个处理器做贪心调度：每一步，凡是所有前驱都已完成的任务即「就绪」，只要处理器有空就从就绪集中取任务（本实现按关键路径优先，即 height 大者先做——这是常见启发式，不改变上界结论）。理论下界 max(W/p, S) = max(" + (W / p).toFixed(2) + ", " + S + ") = " + Math.max(W / p, S).toFixed(2) + "；贪心上界 W/p + S = " + (W / p + S).toFixed(2) + "。实际调度长度见最后一步。",
      data: { t: 0, running: [], idle: [], ready: [], doneCount: 0, critical: crit.critical, height: crit.height }
    });

    while (true) {
      /* 计算就绪集 */
      var ready = [];
      for (var v = 0; v < nodeCount; v++) if (!done[v] && remaining[v] === 0) ready.push(v);
      if (ready.length === 0) break;
      /* 关键路径优先排序 */
      ready.sort(function (a, b) { return crit.height[b] - crit.height[a] || a - b; });
      var running = [], idle = [];
      for (var q = 0; q < p; q++) {
        if (q < ready.length) {
          var task = ready[q];
          running.push({ proc: q, task: task });
          done[task] = true;
          succ[task].forEach(function (w) { remaining[w]--; });
        } else {
          idle.push({ proc: q, reason: ready.length === 0 ? "无就绪任务" : "就绪任务不足（" + ready.length + " < " + p + "）" });
        }
      }
      t++;
      maxT = t;
      var doneCount = done.filter(Boolean).length;
      steps.push({
        phase: "round", codeLine: 2,
        note: "第 " + t + " 轮：就绪集 = {" + ready.join(", ") + "}（本步取走前 " + Math.min(ready.length, p) + " 个）。" +
          running.map(function (r) { return "P" + r.proc + " 执行 T" + r.task; }).join("；") + "。" +
          (idle.length ? "空闲：" + idle.map(function (i) { return "P" + i.proc + "（" + i.reason + "）"; }).join("；") + "。" : "无空闲。") +
          " 已完成 " + doneCount + " / " + W + "。",
        data: { t: t, running: running, idle: idle, ready: ready, doneCount: doneCount, critical: crit.critical, height: crit.height }
      });
      if (doneCount === W) break;
    }

    var lb = Math.max(W / p, S);
    var ub = W / p + S;
    var eff = (W / (p * maxT));
    steps.push({
      phase: "summary", codeLine: null,
      note: "调度完成。实际长度 T = " + maxT + " 轮；理论下界 max(W/p, S) = " + (Math.round(lb * 100) / 100) + "；贪心上界 W/p + S = " + (Math.round(ub * 100) / 100) + "（定理 8.1 [S2]：任何贪心调度都不超过它，且总在下界的 2 倍以内）。本例 T = " + maxT + (maxT <= Math.ceil(lb) ? "，达到下界（取整后）" : "，高于下界 " + (maxT - Math.ceil(lb)) + " 轮——差额来自依赖造成的强制空闲（时间线中的斜纹格）") + "。处理器时间效率 W/(p·T) = " + (Math.round(eff * 1000) / 1000) + "。注意：求最少步数的最优调度是 NP-hard [S15]，所以实用系统追求「有保证的近似」而非最优。",
      data: { t: maxT, running: [], idle: [], ready: [], doneCount: W, critical: crit.critical, height: crit.height, makespan: maxT, lb: lb, ub: ub, eff: eff }
    });

    return {
      steps: steps,
      meta: { n: nodeCount, edges: edges, p: p, W: W, S: S, makespan: maxT, lb: lb, ub: ub, height: crit.height, critical: crit.critical, succ: succ }
    };
  }

  /* ================= 2) 工作窃取 ================= */

  function buildStealTrace(opts) {
    var depth = Math.max(1, Math.min(5, opts.depth | 0 || 4));   /* 叉树深度：叶 = 2^depth */
    var p = Math.max(2, Math.min(4, opts.p | 0 || 3));           /* 线程数 */
    var grain = Math.max(1, Math.min(8, opts.grain | 0 || 2));   /* 叶任务工作量单位 */
    var seed = (opts.seed == null ? 42 : opts.seed) | 0;
    var rand = mulberry32(seed);

    /* 任务树：节点 0 为根；内部节点 i 的子节点 2i+1, 2i+2 */
    var total = Math.pow(2, depth + 1) - 1;
    var isLeaf = function (i) { return i >= Math.pow(2, depth) - 1; };
    var left = new Array(total).fill(-1);
    for (var i = 0; i < total; i++) {
      if (!isLeaf(i)) { left[2 * i + 1] = 1; left[2 * i + 2] = 1; }
    }
    var workLeft = new Array(total).fill(0);
    for (var l = Math.pow(2, depth) - 1; l < total; l++) workLeft[l] = grain;

    var deques = [];
    for (var q = 0; q < p; q++) deques.push([]);
    deques[0].push(0); /* 根入队 0 号线程 */

    var progress = new Array(total).fill(0);
    var doneCount = 0;
    var steps = [];
    var round = 0;
    var busy = new Array(p).fill(0);
    var steals = 0, forkEvents = 0, totalWork = total * 0 + (Math.pow(2, depth) - 1 + 1) * 0; /* 占位 */
    var leafCount = total - (Math.pow(2, depth) - 1);
    totalWork = leafCount * grain;
    var workDone = 0;

    function snapshotDeque(d) { return d.slice(); }

    steps.push({
      phase: "intro", codeLine: null,
      note: "任务树：深度 " + depth + " 的二分叉（叶任务 " + leafCount + " 个，每个工作量 " + grain + " 单位，总工作量 W = " + totalWork + "）。" + p + " 个线程，每个线程一条双端队列：自己只碰底端（右端），窃取只取对方顶端（左端）——这样己方操作无锁、窃取冲突少（Cilk 风格 [S4]）。理论：w/p + O(d + log(1/ε)) 步、概率 1−ε（定理 8.3 [S2]），其中 d 为树深。种子 = " + seed + "（可复现）。",
      data: { round: 0, deques: deques.map(snapshotDeque), events: [], workDone: 0, note: "" }
    });

    var guard = 0;
    while (workDone < totalWork && guard < 20000) {
      guard++;
      round++;
      var events = [];
      /* 阶段 A：各线程访问自己队列底端 */
      for (var q2 = 0; q2 < p; q2++) {
        var d = deques[q2];
        if (d.length === 0) continue;
        var task = d.pop(); /* 底端 */
        if (isLeaf(task)) {
          progress[task]++;
          workDone++;
          busy[q2]++;
          events.push({ type: "work", proc: q2, task: task, detail: "执行 T" + task + "（" + progress[task] + "/" + grain + "）" });
          if (progress[task] >= grain) {
            doneCount++;
            events.push({ type: "complete", proc: q2, task: task, detail: "T" + task + " 完成（" + doneCount + "/" + leafCount + " 叶）" });
          } else {
            d.push(task); /* 未完成：放回底端继续 */
          }
        } else {
          /* fork：先推右再推左，使左子先被弹出（与 [S2] §8.5 一致） */
          var r = task * 2 + 2, l2 = task * 2 + 1;
          d.push(r); d.push(l2);
          forkEvents++;
          events.push({ type: "fork", proc: q2, task: task, detail: "P" + q2 + " 展开 T" + task + " → 推入子任务 T" + l2 + "、T" + r + "（左先弹）" });
        }
      }
      /* 阶段 B：空队列线程尝试窃取（顶端 = 数组左端） */
      for (var q3 = 0; q3 < p; q3++) {
        if (deques[q3].length > 0) continue;
        if (workDone >= totalWork) break;
        var target = Math.floor(rand() * p);
        if (target === q3) {
          events.push({ type: "steal-fail", proc: q3, task: null, detail: "P" + q3 + " 随机选中自己，本轮无事可做" });
          continue;
        }
        if (deques[target].length === 0) {
          events.push({ type: "steal-fail", proc: q3, task: null, detail: "P" + q3 + " 窃取 P" + target + " 失败（对方也为空）" });
          continue;
        }
        var stolen = deques[target].shift(); /* 顶端 */
        deques[q3].push(stolen);             /* 放入自己底端 */
        steals++;
        events.push({ type: "steal", proc: q3, task: stolen, from: target, detail: "P" + q3 + " 从 P" + target + " 顶端偷走 T" + stolen });
      }
      var allEmpty = deques.every(function (x) { return x.length === 0; });
      var anyProgress = events.some(function (e) { return e.type === "work" || e.type === "fork" || e.type === "steal"; });
      steps.push({
        phase: "round", codeLine: 4,
        note: "第 " + round + " 轮。" + (events.length ? events.map(function (e) { return e.detail; }).join("；") + "。" : "所有队列为空且无工作可做。") + " 已完成工作量 " + workDone + " / " + totalWork + "。",
        data: { round: round, deques: deques.map(snapshotDeque), events: events, workDone: workDone, leafCount: leafCount, grain: grain }
      });
      if (workDone >= totalWork || allEmpty && !anyProgress) break;
    }

    var busySum = busy.reduce(function (a, b) { return a + b; }, 0);
    steps.push({
      phase: "summary", codeLine: null,
      note: "模拟结束：共用 " + round + " 轮，完成工作量 " + totalWork + "。理论下界 W/p = " + (totalWork / p) + "；理想（无窃取开销、完美均衡）约 " + Math.ceil(totalWork / p) + " 轮。实际包含：fork 开销、窃取失败的空轮、粒度导致的尾差。把粒度调小（每叶 1 单位）观察窃取更频繁、fork 更密集；调大粒度观察均衡变差但开销更小——这就是「任务粒度」权衡 [S2 §8.5, S4]。窃取次数 " + steals + "，展开次数 " + forkEvents + "。",
      data: { round: round, deques: deques.map(snapshotDeque), events: [], workDone: totalWork, summary: { rounds: round, busy: busy, steals: steals, forks: forkEvents, W: totalWork, p: p, lb: totalWork / p } }
    });

    return { steps: steps, meta: { depth: depth, p: p, grain: grain, seed: seed, rounds: round, totalWork: totalWork, leafCount: leafCount, busy: busy, steals: steals } };
  }

  function mulberry32(seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /* ================= 3) 丢失更新 ================= */
  /* 共享变量 counter = 0；T1、T2 各做 2 次自增（读-改-写）。
     期望结果 4。无保护时对抗性交错导致丢失更新。 */

  function buildLostUpdateTrace(mode) {
    var steps = [];
    var mem = 0;
    var regs = { T1: null, T2: null };
    var expected = 4;
    var counter = 0; /* 自增次数（CAS 模式下含重试） */

    function snap(extra) {
      return Object.assign({ mem: mem, T1: regs.T1, T2: regs.T2, actions: counter }, extra || {});
    }
    function act(thread, action, detail, data) {
      counter++;
      steps.push({
        phase: action, codeLine: data ? data.codeLine : null,
        note: detail,
        data: snap(data && data.data)
      });
    }

    if (mode === "none") {
      steps.push({ phase: "intro", codeLine: null, note: "场景：共享变量 counter = 0，线程 T1、T2 各执行两次 counter = counter + 1（编译后是「读 → 加 → 写」三条指令，非原子）。期望最终值 4。下面是一个对抗性交错：两个线程都先读、再都写——经典丢失更新（lost update）。这是数据竞争的典型后果 [S2 §2 竞争与线性化]。", data: snap({}) });
      var script = [
        ["T1", "read", "T1 读 counter = 0 到本地寄存器", null],
        ["T2", "read", "T2 读 counter = 0 到本地寄存器（T1 还没写回！）", null],
        ["T1", "write", "T1 算 0 + 1 = 1，写回 counter = 1", 1],
        ["T2", "write", "T2 算 0 + 1 = 1，写回 counter = 1 —— 覆盖了 T1 的更新：一次自增丢失", 1],
        ["T1", "read", "T1 读 counter = 1", null],
        ["T2", "read", "T2 读 counter = 1（再次竞争）", null],
        ["T1", "write", "T1 写回 counter = 2", 2],
        ["T2", "write", "T2 写回 counter = 2 —— 第二次丢失更新", 2]
      ];
      script.forEach(function (s) {
        var th = s[0];
        if (s[1] === "read") {
          regs[th] = mem;
          act(th, "read", s[2] + "。（寄存器 " + th + " = " + mem + "）");
        } else {
          mem = s[3];
          regs[th] = null;
          act(th, "write", s[2] + "。");
        }
      });
      steps.push({
        phase: "result", codeLine: null,
        note: "结果：counter = " + mem + "，期望 4 —— 丢失了 " + (expected - mem) + " 次更新。原因：两个线程的「读-改-写」交错执行，写回互相覆盖。修复思路见其他模式：原子操作（CAS）、锁、或线程本地累加后归约。注意：这个错误只在特定交错下出现——测试时可能偶然正确，这正是数据竞争危险之处。",
        data: snap({ lost: expected - mem })
      });
    } else if (mode === "cas") {
      steps.push({ phase: "intro", codeLine: null, note: "修复 1：原子比较并交换 CAS(addr, expected, new)——只有内存值仍等于 expected 才写入，否则失败返回当前值。T1、T2 用 CAS 循环重试。下面沿用同样的对抗性交错，看 CAS 如何保证每次自增都生效。", data: snap({}) });
      function casLoop(th) {
        for (var attempt = 0; attempt < 3; attempt++) {
          var old = mem;
          regs[th] = old;
          act(th, "read", th + " 读 counter = " + old + "（作为 CAS 的 expected）");
          counter++;
          if (mem === old) {
            mem = old + 1;
            act(th, "cas-ok", th + " CAS 成功：counter " + old + " → " + mem + "（原子完成「比较+写入」）");
            regs[th] = null;
            return true;
          } else {
            act(th, "cas-fail", th + " CAS 失败：内存已是 " + mem + " ≠ " + old + "，本地重读重试");
            regs[th] = null;
          }
        }
        return false;
      }
      /* 交错：T1 读后、写前，T2 插入完整一轮 */
      var o1 = mem; regs.T1 = o1;
      act("T1", "read", "T1 读 counter = " + o1);
      var o2 = mem; regs.T2 = o2;
      act("T2", "read", "T2 读 counter = " + o2 + "（与 T1 读到同一旧值）");
      /* T2 先 CAS 成功 */
      mem = o2 + 1;
      act("T2", "cas-ok", "T2 CAS 成功：counter " + o2 + " → " + mem);
      regs.T2 = null;
      /* T1 CAS 失败并重试 */
      act("T1", "cas-fail", "T1 CAS 失败：期望 " + o1 + "，实际 " + mem + " —— 不覆盖，安全失败");
      regs.T1 = null;
      regs.T1 = mem;
      act("T1", "read", "T1 重读 counter = " + mem);
      mem = mem + 1;
      act("T1", "cas-ok", "T1 CAS 成功：counter → " + mem);
      regs.T1 = null;
      /* 第二轮：两次都成功（无竞争窗口） */
      casLoop("T1"); casLoop("T2");
      steps.push({
        phase: "result", codeLine: null,
        note: "结果：counter = " + mem + " = 期望值 ✓。CAS 循环可能因竞争重试（本例 T1 重试 1 次），但绝不丢失更新。代价：失败重试是额外工作；高竞争下性能下降。其他修复：互斥锁（简单但有阻塞/死锁风险）、每线程本地累加再归约（原子操作最少，见第三种模式）。",
        data: snap({ ok: mem === expected })
      });
    } else { /* local */
      steps.push({ phase: "intro", codeLine: null, note: "修复 2：线程本地部分和 + 末尾一次归约。T1、T2 各自在本地变量累加（无共享、无竞争），结束后各做一次原子归约。原子操作次数从 4 次读改写降为 2 次，且本地部分完全并行——这是「减少共享」的通用并行设计原则。", data: snap({}) });
      var loc = { T1: 0, T2: 0 };
      act("T1", "local", "T1 本地累加：loc1 = 0 + 1（私有内存，无竞争）");
      loc.T1 = 1;
      act("T2", "local", "T2 本地累加：loc2 = 0 + 1（与 T1 完全并行）");
      loc.T2 = 1;
      act("T1", "local", "T1 本地累加：loc1 = 2");
      loc.T1 = 2;
      act("T2", "local", "T2 本地累加：loc2 = 2");
      loc.T2 = 2;
      mem = mem + loc.T1;
      act("T1", "atomic-add", "T1 归约：counter += loc1 = 2（一次原子加）→ counter = " + mem);
      mem = mem + loc.T2;
      act("T2", "atomic-add", "T2 归约：counter += loc2 = 2 → counter = " + mem);
      steps.push({
        phase: "result", codeLine: null,
        note: "结果：counter = " + mem + " = 期望值 ✓。原子加只需 2 次（CAS 模式至多 4+ 次）。归约顺序不影响整数加法结果；若换成浮点，不同归约顺序会因舍入产生微小差异——第 4 章「结合律与浮点舍入」讨论这一点。",
        data: snap({ ok: mem === expected })
      });
    }

    return { steps: steps, meta: { mode: mode, final: mem, expected: expected } };
  }

  return {
    parseDAG: parseDAG,
    topoSort: topoSort,
    criticalInfo: criticalInfo,
    buildDAGTrace: buildDAGTrace,
    buildStealTrace: buildStealTrace,
    buildLostUpdateTrace: buildLostUpdateTrace
  };
}));
