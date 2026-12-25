/* extras.js — 图解 4（记忆与泛化竞争）、图解 5（局部复杂度与区域迁移）、图解 6（隐式推理与 OOD）
   全部为教学模拟/教学构造，标注见各面板；图解 5 的区域计数为浏览器实时计算。 */
(function () {
  "use strict";
  var NS = "http://www.w3.org/2000/svg";
  function el(n, a, p) { var e = document.createElementNS(NS, n); for (var k in a) e.setAttribute(k, a[k]); if (p) p.appendChild(e); return e; }

  /* ============ 图解 4：记忆与泛化竞争 ============ */
  var c4 = document.getElementById("c4-stage");
  if (c4) {
    var P4 = 31, nTrain = Math.round(P4 * P4 * 0.4);
    // 训练对集合（固定种子）
    var seed = 7, trainSet = {};
    function rnd() { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; }
    var pairs = [];
    for (var a = 0; a < P4; a++) for (var b = 0; b < P4; b++) pairs.push([a, b]);
    for (var i = pairs.length - 1; i > 0; i--) { var j = Math.floor(rnd() * (i + 1)); var t = pairs[i]; pairs[i] = pairs[j]; pairs[j] = t; }
    pairs.slice(0, nTrain).forEach(function (p) { trainSet[p[0] + "," + p[1]] = 1; });

    var svg = el("svg", { viewBox: "0 0 640 260", width: "100%", role: "img", "aria-label": "记忆与泛化两个教学分量的预测对比" }, c4);
    var read = document.getElementById("c4-read");
    var wMem = document.getElementById("c4-wmem"), wGen = document.getElementById("c4-wgen"), press = document.getElementById("c4-press");
    var outMem = document.getElementById("c4-wmem-out"), outGen = document.getElementById("c4-wgen-out"), outPress = document.getElementById("c4-press-out");

    function draw4() {
      while (svg.firstChild) svg.removeChild(svg.firstChild);
      var wm = parseFloat(wMem.value), wg = parseFloat(wGen.value), pr = parseFloat(press.value) / 100;
      outMem.textContent = wm.toFixed(2); outGen.textContent = wg.toFixed(2); outPress.textContent = Math.round(pr * 100) + "%";
      // 记忆分量：只在训练对上有信号（幅度 wm·(1-pr·0.8)）；泛化分量：全对信号（幅度 wg·(1-pr·0.2)——wd 对更高效的分量伤害更小）
      var memGain = wm * (1 - 0.8 * pr), genGain = wg * (1 - 0.2 * pr);
      var W = 640, H = 240, pad = 30;
      // 左：训练对预测准确率；右：未见对预测准确率
      function panel(x0, title, isTrain) {
        el("rect", { x: x0, y: 20, width: 280, height: 190, fill: "#EFEFE8", stroke: "#B9BCB2" }, svg);
        var tt = el("text", { x: x0 + 8, y: 14, "font-size": 11, fill: "#565D66", "font-family": "var(--sans)" }, svg);
        tt.textContent = title;
        // 对 200 个采样点画散点：mem 预测（蓝）vs gen 预测（朱红）vs 真值
        var pts = [];
        for (var s = 0; s < 200; s++) {
          var aa = Math.floor(rnd() * P4), bb = Math.floor(rnd() * P4);
          pts.push([aa, bb]);
        }
        pts.forEach(function (p, k) {
          var truth = (p[0] + p[1]) % P4;
          var inTrain = !!trainSet[p[0] + "," + p[1]];
          if (isTrain !== inTrain) return;
          var x = x0 + 14 + (k % 20) * 13, y = 40 + Math.floor(k / 20) * 15;
          var memOK = memGain > 0.5, genOK = genGain > 0.5;
          var memMark = inTrain ? (memOK ? "#3A6EA5" : "#DCDED6") : "#DCDED6";
          el("circle", { cx: x, cy: y, r: 4, fill: memMark, opacity: inTrain ? 0.9 : 0.35 }, svg);
          el("circle", { cx: x + 6.5, cy: y, r: 4, fill: genGain > 0.5 ? "#C64B12" : "#DCDED6", opacity: 0.9 }, svg);
        });
        var n = 0, memAcc = 0, genAcc = 0;
        pts.forEach(function (p) {
          var inTrain = !!trainSet[p[0] + "," + p[1]];
          if (inTrain !== isTrain) return;
          n++;
          if (memGain > 0.5 && inTrain) memAcc++;
          if (genGain > 0.5) genAcc++;
        });
        var st = el("text", { x: x0 + 8, y: 226, "font-size": 11, fill: "#191C20", "font-family": "var(--mono)" }, svg);
        st.textContent = "记忆分量准确率 " + (n ? Math.round(100 * memAcc / n) : 0) + "% · 泛化分量 " + (n ? Math.round(100 * genAcc / n) : 0) + "%（蓝=记忆 朱红=泛化）";
      }
      panel(10, "训练对上（模型背过的格子）", true);
      panel(350, "未见对上（测试格子）", false);
      // 范数成本条
      var costMem = memGain * nTrain / (P4 * P4), costGen = genGain;
      el("rect", { x: 10, y: 236, width: 280 * costMem, height: 8, fill: "#3A6EA5", opacity: 0.7 }, svg);
      el("rect", { x: 350, y: 236, width: 280 * costGen, height: 8, fill: "#C64B12", opacity: 0.7 }, svg);
      if (read) {
        var verdict;
        if (memGain > 0.5 && genGain <= 0.5) verdict = "只剩记忆分量：训练对全对、未见对随机——grokking 前的平台期形态。";
        else if (genGain > 0.5 && memGain <= 0.5) verdict = "只剩泛化分量：训练与未见全对——grok 之后的形态；它的范数成本更低（更『便宜』），故权重衰减后存活。";
        else if (genGain > 0.5) verdict = "两分量并存：记忆分量仍在补偿细节，但泛化分量已主导未见对——对应 Nanda 的清理阶段中段。";
        else verdict = "两分量都弱：欠拟合——训练对也不全对。";
        read.innerHTML = "<b>当前状态</b>：" + verdict + " 权重衰减压力 " + Math.round(pr * 100) + "% 对记忆分量的伤害（×0.2 存活系数）大于对泛化分量（×0.8）——这是电路效率解释（Varma）的教学化：同样置信度下记忆电路需要更多参数范数。";
      }
    }
    [wMem, wGen, press].forEach(function (s) { s.addEventListener("input", draw4); });
    draw4();
  }

  /* ============ 图解 5：局部复杂度与区域迁移 ============ */
  var c5 = document.getElementById("c5-stage");
  if (c5) {
    // 教学构造：一组直线（模拟 ReLU 网络神经元零平面）；阶段 t 把直线从散布状态移向决策边界附近。
    // 决策边界固定为 x+y=0；训练点在四角。LC 代理 = 半径 r 内直线穿越次数（解析距离）。
    var s5 = 42;
    function rnd5() { s5 = (s5 * 1103515245 + 12345) % 2147483648; return s5 / 2147483648; }
    var NL = 8;
    var lines = [];
    for (var i = 0; i < NL; i++) {
      var ang = rnd5() * Math.PI;
      lines.push({ nx: Math.cos(ang), ny: Math.sin(ang), c0: rnd5() * 2 - 1, c1: (rnd5() - 0.5) * 0.24 });
    }
    var trainPts = [[-0.6, -0.5], [0.6, -0.5], [0.5, 0.6], [-0.5, 0.6]];
    function cOf(L, t) { return L.c0 * (1 - t) + L.c1 * t; }
    function distTo(px, py, L, t) { return Math.abs(L.nx * px + L.ny * py + cOf(L, t)); }
    function lcAt(px, py, r, t) {
      var n = 0;
      for (var i = 0; i < NL; i++) if (distTo(px, py, lines[i], t) < r) n++;
      return n;
    }
    var svg5 = el("svg", { viewBox: "0 0 460 320", width: "100%", role: "img", "aria-label": "线性区域边界随训练阶段的迁移" }, c5);
    var read5 = document.getElementById("c5-read");
    var tIn = document.getElementById("c5-t"), rIn = document.getElementById("c5-r");
    var outT = document.getElementById("c5-t-out"), outR = document.getElementById("c5-r-out");
    var W5 = 460, H5 = 320, PAD = 12;
    function X(x) { return PAD + (x + 1) / 2 * (W5 - 2 * PAD); }
    function Y(y) { return PAD + (y + 1) / 2 * (H5 - 2 * PAD); }

    function draw5() {
      var t = parseFloat(tIn.value), r = parseFloat(rIn.value);
      outT.textContent = t.toFixed(2); outR.textContent = r.toFixed(2);
      while (svg5.firstChild) svg5.removeChild(svg5.firstChild);
      el("rect", { x: PAD, y: PAD, width: W5 - 2 * PAD, height: H5 - 2 * PAD, fill: "#F2F2EC", stroke: "#B9BCB2" }, svg5);
      // 决策边界 x+y=0
      el("line", { x1: X(-1), y1: Y(1), x2: X(1), y2: Y(-1), stroke: "#191C20", "stroke-width": 2.5, opacity: 0.85 }, svg5);
      // 直线族（区域边界）
      lines.forEach(function (L, idx) {
        var c = cOf(L, t);
        // 参数化：沿方向 (-ny, nx) 平移
        var x1 = -L.ny, y1 = L.nx;
        // 求直线与域 [-1,1]^2 的交点段
        var pts = [];
        for (var e = -1; e <= 1; e += 0.02) {
          var px = e * x1 - c * L.nx, py = e * y1 - c * L.ny;
          if (px >= -1 && px <= 1 && py >= -1 && py <= 1) pts.push([px, py]);
        }
        if (pts.length > 1) {
          el("line", { x1: X(pts[0][0]), y1: Y(pts[0][1]), x2: X(pts[pts.length - 1][0]), y2: Y(pts[pts.length - 1][1]),
            stroke: idx % 2 ? "#3A6EA5" : "#96690A", "stroke-width": 1, opacity: 0.55 }, svg5);
        }
      });
      // 训练点
      trainPts.forEach(function (p) {
        el("circle", { cx: X(p[0]), cy: Y(p[1]), r: 6, fill: "#C64B12", stroke: "#fff", "stroke-width": 1.5 }, svg5);
      });
      // 边界探针点
      el("circle", { cx: X(0.12), cy: Y(-0.12), r: 5, fill: "none", stroke: "#177E6B", "stroke-width": 2 }, svg5);
      if (read5) {
        var lTrain = trainPts.reduce(function (s, p) { return s + lcAt(p[0], p[1], r, t); }, 0) / trainPts.length;
        var lBnd = lcAt(0.12, -0.12, r, t);
        var lRnd = lcAt(-0.85, 0.15, r, t);
        read5.innerHTML = "LC 代理读数（半径 r=" + r + "，邻域内直线穿越次数）：训练点附近 <b>" + lTrain.toFixed(1) +
          "</b> · 决策边界附近 <b>" + lBnd.toFixed(1) + "</b> · 远端随机点 <b>" + lRnd.toFixed(1) +
          "</b>。拖动阶段滑杆 t：t→1 时边界线族向决策边界集中，训练点附近 LC 下降、边界附近上升——区域迁移（Humayun Fig.2 形态）的教学再现；数值为构造上的实时计数，非论文测量。键盘：←/→ 调 t。";
      }
    }
    [tIn, rIn].forEach(function (s) { s.addEventListener("input", draw5); });
    c5.addEventListener("keydown", function (e) {
      if (e.key === "ArrowRight" || e.key === "ArrowUp") tIn.value = Math.min(1, parseFloat(tIn.value) + 0.05);
      else if (e.key === "ArrowLeft" || e.key === "ArrowDown") tIn.value = Math.max(0, parseFloat(tIn.value) - 0.05);
      else return;
      e.preventDefault(); draw5();
    });
    draw5();
  }

  /* ============ 图解 6：隐式推理与 OOD ============ */
  var c6 = document.getElementById("c6-stage");
  if (c6) {
    // 事实图：实体 0..5；关系 r1=「的妻子/的创作者」链, r2=「生于/成立于」
    var ents = ["E0", "E1", "E2", "E3", "E4", "E5"];
    var atomic = [   // [h, r, t]
      [0, "r1", 1], [1, "r2", 10], [2, "r1", 3], [3, "r2", 20], [4, "r1", 5], [5, "r2", 30],
    ];
    var values = { 10: "1964", 20: "1977", 30: "2001" };
    // 推断事实：[h, r1∘r2, t]
    var inferred = [[0, "r1r2", 10], [2, "r1r2", 20], [4, "r1r2", 30]];
    var read6 = document.getElementById("c6-read");
    var phiIn = document.getElementById("c6-phi"), covIn = document.getElementById("c6-cov"), qIn = document.getElementById("c6-query");
    var outPhi = document.getElementById("c6-phi-out");

    function draw6() {
      var phi = parseFloat(phiIn.value) / 100;
      var coverage = covIn.value === "full";
      outPhi.textContent = phi.toFixed(2);
      while (c6.firstChild) c6.removeChild(c6.firstChild);
      var wrap = document.createElement("div");
      wrap.style.fontFamily = "var(--sans)"; wrap.style.fontSize = "0.86rem"; wrap.style.lineHeight = "1.7";
      // 原子事实表
      var html = "<b>原子事实（公理）</b>：<br>";
      atomic.forEach(function (f, i) {
        html += ents[f[0]] + " —" + f[1] + "→ " + (typeof f[2] === "number" && f[2] < 6 ? ents[f[2]] : values[f[2]]) + "<br>";
      });
      html += "<b>推断事实（定理）</b>：";
      inferred.forEach(function (f, i) {
        html += ents[f[0]] + " —" + f[1] + "→ " + values[f[2]] + (i < inferred.length - 1 ? "；" : "");
      });
      html += "<br><br><b>逻辑真值</b>（由事实图直接演绎，与模型无关）：上列定理全部为真。<br><br>";
      // 教学电路模拟
      var nInferredShown = Math.round(phi * atomic.length);
      var shown = inferred.slice(0, nInferredShown);
      html += "<b>训练时模型见过的推断事实</b>（φ=" + phi.toFixed(2) + " → " + shown.length + "/" + inferred.length + " 条）：<br>";
      // C_mem：背 (h,r1,r2)→t 整条
      html += "<span class='badge b-train'>C_mem（记忆电路）</span> 把见过的整条推断事实背进权重：查询 (h,r1,r2) 时，若整条被背过→答对；否则随机。<br>";
      // C_gen-serial：下层第一跳+上层第二跳副本
      var secondHop = {};
      shown.forEach(function (f) { secondHop[f[0]] = 1; });
      atomic.forEach(function (f) { if (f[1] === "r1") secondHop[f[2]] = 1; });   // 当过第二跳的桥实体
      html += "<span class='badge b-teal'>C_gen-serial（组合电路）</span> 下层存第一跳；上层只存「曾当过第二跳」的原子事实副本。当前副本覆盖：" +
        ents.map(function (e, i) { return secondHop[i] ? e + "✓" : e + "✗"; }).join(" ") + "<br>";
      // 查询
      var q = parseInt(qIn.value, 10);
      var target = inferred[q % inferred.length];
      html += "<br><b>当前 OOD 查询</b>：补全 " + ents[target[0]] + " —r1r2→ ?（该推断事实训练时" + (shown.indexOf(target) >= 0 ? "见过" : "<b>未见过</b>") + "）<br>";
      // 信息流追踪
      var steps = [];
      steps.push("① 读入 (h=" + ents[target[0]] + ", r1, r2)");
      var hop1 = null;
      atomic.forEach(function (f) { if (f[0] === target[0] && f[1] === "r1") hop1 = f[2]; });
      steps.push("② 下层取回第一跳：" + ents[target[0]] + " —r1→ " + (hop1 != null ? ents[hop1] : "（无）"));
      var inUpper = hop1 != null && secondHop[hop1];
      steps.push("③ 上层查第二跳：桥实体 " + (hop1 != null ? ents[hop1] : "?") + (inUpper ? " 有副本 → 取回 (b,r2,t)" : " <b>无副本 → 检索失败</b>"));
      var memOK = shown.indexOf(target) >= 0;
      steps.push("④ C_mem 对照：整条背过？" + (memOK ? "是 → 答对" : "否 → 随机"));
      html += "<b>信息流追踪</b>：<br>" + steps.join("<br>") + "<br><br>";
      var serialOK = inUpper;
      var parallelOK = hop1 != null;   // 并行电路：两事实都在下层即可组合
      html += "<b>模型行为（教学电路）</b>：C_gen-serial 能答？" + (serialOK ? "<b>是</b>" : "<b>否</b>（根因：跨层记忆不共享，Wang 附录 E.2）") +
        "；C_par（比较式并行电路：两事实并行存下层、上层比较/组合）能答？" + (parallelOK ? "<b>是</b>——原子事实只需存一份，任何原子事实都可被查询（系统性泛化）" : "否") +
        "；C_mem：" + (memOK ? "是" : "否") + "。<br><br><i>说明：这是 Wang et al. 2405.15071 组合/比较电路结构的教学模拟；逻辑真值与模型行为分开呈现。真实模型的电路需因果追踪验证，非本面板所及。</i>";
      wrap.innerHTML = html;
      c6.appendChild(wrap);
    }
    [phiIn, covIn, qIn].forEach(function (s) { s.addEventListener("input", draw6); s.addEventListener("change", draw6); });
    draw6();
  }
})();
