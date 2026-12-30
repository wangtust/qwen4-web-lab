/* modular.js — 图解 2：模加法与傅里叶电路（全部实时计算）
   P=113 的默认关键频率 k∈{14,35,41,42,52} 取自 Nanda et al. 2301.05217 §4.1 Fig.3（原文数据）。
   其他模数下的频率组为本站教学构造（真实训练不保证选出这些频率）。 */
(function () {
  "use strict";
  var stage = document.getElementById("m2-stage");
  if (!stage) return;
  var NS = "http://www.w3.org/2000/svg";

  var state = {
    P: 113, a: 37, b: 89, step: 0,
    freqs: [], freqSource: "",
    verifyOn: false, ambigOn: false,
  };

  var NANDA_113 = [14, 35, 41, 42, 52];

  function el(name, attrs, parent) {
    var e = document.createElementNS(NS, name);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }
  function div(cls, parent, html) {
    var d = document.createElement("div");
    if (cls) d.className = cls;
    if (html != null) d.innerHTML = html;
    (parent || stage).appendChild(d);
    return d;
  }
  function w(P, k) { return 2 * Math.PI * k / P; }

  function setFreqs(P) {
    if (P === 113) {
      state.freqs = NANDA_113.slice();
      state.freqSource = "原文数据（Nanda et al. Fig. 3，P=113 主线模型的 5 个关键频率）";
    } else {
      var fr = [0.05, 0.15, 0.3, 0.38, 0.45].map(function (f) {
        return Math.max(1, Math.round(P * f));
      });
      state.freqs = fr.filter(function (v, i) { return fr.indexOf(v) === i && v < P; });
      state.freqSource = "教学构造（按比例散布于 [1, P/2) 的 5 个频率；真实训练选出的关键频率因种子/数据比例而异，见 Nanda 附录 C.2 Table 5）";
    }
  }

  /* ---------- 步骤 0：问题 + 余数表 ---------- */
  function drawTable(box) {
    var P = state.P, a = state.a, b = state.b;
    var cv = document.createElement("canvas");
    var cell = P > 60 ? Math.max(3, Math.floor(560 / P)) : Math.min(22, Math.floor(560 / P));
    cv.width = cell * P + 1; cv.height = cell * P + 1;
    cv.style.width = "100%"; cv.style.maxWidth = (cell * P + 1) + "px";
    cv.style.imageRendering = "pixelated";
    cv.setAttribute("role", "img");
    cv.setAttribute("aria-label", "模 " + P + " 加法余数表，高亮第 " + a + " 行第 " + b + " 列");
    var ctx = cv.getContext("2d");
    ctx.fillStyle = "#EFEFE8"; ctx.fillRect(0, 0, cv.width, cv.height);
    for (var i = 0; i < P; i++) {
      for (var j = 0; j < P; j++) {
        var v = (i + j) % P;
        var x = j * cell, y = i * cell;
        if (i === a && j === b) ctx.fillStyle = "#C64B12";
        else if (i === a || j === b) ctx.fillStyle = "#B9CBC0";
        else ctx.fillStyle = "hsl(" + (210 - v * 1.8) + ", 45%, " + (88 - v * 0.25) + "%)";
        ctx.fillRect(x, y, cell, cell);
      }
    }
    ctx.strokeStyle = "rgba(25,28,32,.35)"; ctx.lineWidth = 1;
    ctx.strokeRect(a * cell + 0.5, 0.5, cell, cv.height - 1);
    ctx.strokeRect(0.5, b * cell + 0.5, cv.width - 1, cell);
    box.appendChild(cv);
    div("fig-cap", box, "行=a，列=b，格值=(a+b) mod " + P + "。朱红格为当前输入 (" + a + "," + b + ")，答案 c*=" + ((a + b) % P) + "。整张表共 " + (P * P) + " 个方程——全部可穷举验证。");
  }

  /* ---------- 步骤 1：单位圆与嵌入 ---------- */
  function drawCircle(box) {
    var P = state.P, a = state.a, b = state.b, ks = state.freqs;
    var size = 300, cx = size / 2, cy = size / 2, R = size / 2 - 26;
    var svg = el("svg", { viewBox: "0 0 " + size + " " + size, width: "100%", style: "max-width:340px", role: "img",
      "aria-label": "单位圆上各关键频率下 a、b 的相位点" });
    el("circle", { cx: cx, cy: cy, r: R, fill: "none", stroke: "#B9BCB2" }, svg);
    el("line", { x1: cx - R, x2: cx + R, y1: cy, y2: cy, stroke: "#DCDED6" }, svg);
    el("line", { x1: cx, x2: cx, y1: cy - R, y2: cy + R, stroke: "#DCDED6" }, svg);
    var colors = ["#3A6EA5", "#177E6B", "#96690A", "#6D4A7E", "#C64B12", "#2A7F9E", "#8A5A2B"];
    ks.forEach(function (k, i) {
      var col = colors[i % colors.length];
      [[a, "a", 1], [b, "b", 0.55]].forEach(function (ab) {
        var ang = w(P, k) * ab[0];
        var x = cx + R * Math.cos(ang), y = cy - R * Math.sin(ang);
        el("line", { x1: cx, y1: cy, x2: x, y2: y, stroke: col, "stroke-width": 1, opacity: ab[2] * 0.5 }, svg);
        el("circle", { cx: x, cy: y, r: 4, fill: col, opacity: ab[2] + 0.2 }, svg);
      });
      var t = el("text", { x: 4, y: 14 + i * 15, "font-size": 11, fill: col, "font-family": "var(--mono)" }, svg);
      t.textContent = "k=" + k;
    });
    box.appendChild(svg);
    var rows = ks.map(function (k) {
      return "<tr><td class='num'>" + k + "</td><td class='num'>" + (Math.cos(w(P, k) * a)).toFixed(4) +
        "</td><td class='num'>" + (Math.sin(w(P, k) * a)).toFixed(4) + "</td><td class='num'>" +
        (Math.cos(w(P, k) * b)).toFixed(4) + "</td><td class='num'>" + (Math.sin(w(P, k) * b)).toFixed(4) + "</td></tr>";
    }).join("");
    var tb = div("table-scroll", box);
    tb.innerHTML = "<table class='data'><thead><tr><th class='num'>k</th><th class='num'>cos(wₖa)</th><th class='num'>sin(wₖa)</th><th class='num'>cos(wₖb)</th><th class='num'>sin(wₖb)</th></tr></thead><tbody>" + rows + "</tbody></table>";
    div("fig-cap", box, "嵌入矩阵把每个 token 映到各频率的圆上相位（Nanda §3.1 第一步）。实线圆为 wₖ·a 相位点，淡色为 wₖ·b。");
  }

  /* ---------- 步骤 2：三角恒等式合成 ---------- */
  function drawCompose(box) {
    var P = state.P, a = state.a, b = state.b, ks = state.freqs;
    var html = "<div class='table-scroll'><table class='data'><thead><tr><th class='num'>k</th><th>cos(wₖa)cos(wₖb) − sin(wₖa)sin(wₖb)</th><th class='num'>= cos(wₖ(a+b))</th><th class='num'>sin(wₖa)cos(wₖb)+cos(wₖa)sin(wₖb)</th><th class='num'>= sin(wₖ(a+b))</th></tr></thead><tbody>";
    ks.forEach(function (k) {
      var ca = Math.cos(w(P, k) * a), sa = Math.sin(w(P, k) * a);
      var cb = Math.cos(w(P, k) * b), sb = Math.sin(w(P, k) * b);
      var lhsC = ca * cb - sa * sb, rhsC = Math.cos(w(P, k) * ((a + b) % P));
      var lhsS = sa * cb + ca * sb, rhsS = Math.sin(w(P, k) * ((a + b) % P));
      html += "<tr><td class='num'>" + k + "</td><td class='num'>" + lhsC.toFixed(4) + "</td><td class='num'>" + rhsC.toFixed(4) +
        "</td><td class='num'>" + lhsS.toFixed(4) + "</td><td class='num'>" + rhsS.toFixed(4) + "</td></tr>";
    });
    html += "</tbody></table></div>";
    div(null, box, html);
    div("fig-cap", box, "第二步：注意力/MLP 用二次非线性近似三角恒等式（Nanda §3.1）。表中左右两列在数学上恒等（误差 &lt;1e-4，浮点舍入）；真实模型只是<strong>近似</strong>做到——84.6% 的 MLP 神经元可被单频率二次多项式解释 &gt;85% 方差（Nanda §4.3），这就是「数学构造 vs 实际学到」的差距。");
  }

  /* ---------- 步骤 3：输出打分 ---------- */
  function scoresAt(P, ks, a, b) {
    // 返回 total[c] 与 per-k 矩阵
    var s = a + b;
    var total = new Array(P).fill(0);
    var per = ks.map(function () { return new Array(P).fill(0); });
    for (var i = 0; i < ks.length; i++) {
      for (var c = 0; c < P; c++) {
        var v = Math.cos(w(P, ks[i]) * ((s - c + P * 2) % P));
        per[i][c] = v; total[c] += v;
      }
    }
    return { total: total, per: per };
  }

  function drawScores(box) {
    var P = state.P, a = state.a, b = state.b, ks = state.freqs;
    var sc = scoresAt(P, ks, a, b);
    var best = 0;
    sc.total.forEach(function (v, c) { if (v > sc.total[best]) best = c; });
    var truth = (a + b) % P;
    var size = 560, H = 190, pad = 30;
    var svg = el("svg", { viewBox: "0 0 " + size + " " + (H + 30), width: "100%", role: "img",
      "aria-label": "候选输出 c 的叠加得分条形图，峰值在 c=" + best });
    var bw = (size - 2 * pad) / P;
    for (var c = 0; c < P; c++) {
      var v = (sc.total[c] + ks.length) / (2 * ks.length);   // 归一化到 0..1
      var h = v * H;
      el("rect", { x: pad + c * bw, y: H - h + 10, width: Math.max(0.8, bw - 0.5), height: h,
        fill: c === truth ? "#C64B12" : (c === best ? "#177E6B" : "#3A6EA5"),
        opacity: c === truth || c === best ? 1 : 0.45 }, svg);
    }
    el("line", { x1: pad, x2: size - pad, y1: H + 10, y2: H + 10, stroke: "#B9BCB2" }, svg);
    [0, Math.floor(P / 4), Math.floor(P / 2), Math.floor(3 * P / 4), P - 1].forEach(function (c) {
      var t = el("text", { x: pad + c * bw - 6, y: H + 24, "font-size": 10, fill: "#565D66", "font-family": "var(--mono)" }, svg);
      t.textContent = String(c);
    });
    box.appendChild(svg);
    div("fig-cap", box, "第三步（读出打分）：对每个候选 c 计算 Σₖ cos(wₖ(a+b−c))。朱红=正确答案 c*=" + truth + "；深青=argmax（c=" + best + (best === truth ? "，与答案一致 ✓" : "，<strong>不一致 ✗</strong>——检查频率组！") + "）。单频率的得分曲线见「单一频率歧义演示」。");
  }

  /* ---------- 步骤 4：频率叠加 vs 单频率 ---------- */
  function drawSuper(box) {
    var P = state.P, a = state.a, b = state.b, ks = state.freqs;
    var size = 560, H = 200, pad = 34;
    var svg = el("svg", { viewBox: "0 0 " + size + " " + (H + 16), width: "100%", role: "img",
      "aria-label": "叠加得分曲线与单频率得分曲线对比" });
    var colors = ["#3A6EA5", "#177E6B", "#96690A", "#6D4A7E", "#2A7F9E", "#C64B12", "#8A5A2B"];
    var lo = -ks.length, hi = ks.length;
    function sy(v) { return 8 + H - (v - lo) / (hi - lo) * H; }
    function curve(get, color, width) {
      var d = "";
      for (var c = 0; c < P; c++) {
        var x = pad + (size - 2 * pad) * c / (P - 1);
        d += (c ? "L" : "M") + x.toFixed(1) + " " + sy(get(c)).toFixed(1);
      }
      el("path", { d: d, fill: "none", stroke: color, "stroke-width": width }, svg);
    }
    var total = new Array(P).fill(0);
    ks.forEach(function (k, i) {
      var vals = [];
      for (var c = 0; c < P; c++) vals.push(Math.cos(w(P, k) * ((a + b - c + P * 2) % P)));
      curve(function (cc) { return vals[cc]; }, colors[i % colors.length], 1);
      for (var c2 = 0; c2 < P; c2++) total[c2] += vals[c2];
    });
    curve(function (c) { return total[c]; }, "#C64B12", 2.4);
    el("line", { x1: pad, x2: size - pad, y1: sy(0), y2: sy(0), stroke: "#DCDED6" }, svg);
    var truth = (a + b) % P;
    el("line", { x1: pad + (size - 2 * pad) * truth / (P - 1), x2: pad + (size - 2 * pad) * truth / (P - 1), y1: 4, y2: H + 12, stroke: "#191C20", "stroke-dasharray": "3 3", opacity: 0.6 }, svg);
    box.appendChild(svg);
    var lg = div("fig-cap", box);
    lg.innerHTML = "细线 = 单频率 cos(wₖ(a+b−c))（各在 [-1,1]）；粗红线 = " + ks.length +
      " 频率叠加（共享量程 [-" + ks.length + "," + ks.length + "]），唯一尖峰在 c*=" + truth +
      "（虚线）。为什么需要多个频率：单个余弦在错误 c 处也有接近 1 的次峰（Nanda 附录 B，Fig. 8）；叠加后正确位置相长干涉修尖峰、次峰被压低。";
  }

  /* ---------- 步骤容器 ---------- */
  var stepCaps = [
    "步骤 0／4 · 问题与余数表：任务=填运算表。训练只见一部分格子，测试要填其余全部 " + "(P²) 个格子。",
    "步骤 1／4 · 嵌入与单位圆：token 被映到各关键频率的圆上相位——加法即将变成旋转相加。",
    "步骤 2／4 · 旋转合成（三角恒等式）：cos/sin(wₖ(a+b)) 由 a、b 各自的正余弦二次组合得到。",
    "步骤 3／4 · 输出打分：对每个候选 c 算 cos(wₖ(a+b−c))，频率求和，argmax 即答案。",
    "步骤 4／4 · 频率叠加：多频率相长干涉消除单频率歧义（Nanda 附录 B）。",
  ];

  function render() {
    state.a = ((state.a % state.P) + state.P) % state.P;
    state.b = ((state.b % state.P) + state.P) % state.P;
    while (stage.firstChild) stage.removeChild(stage.firstChild);
    var cap = document.getElementById("m2-stepcap");
    if (cap) cap.textContent = stepCaps[state.step];
    var left = div(null, stage), right = div(null, stage);
    left.style.minWidth = "0"; right.style.minWidth = "0";
    if (state.step === 0) { drawTable(left); drawScores(right); }
    else if (state.step === 1) { drawCircle(left); drawCircle2(right); }
    else if (state.step === 2) { drawCompose(left); drawCircle2(right); }
    else if (state.step === 3) { drawScores(left); drawSuper(right); }
    else { drawSuper(left); drawScores(right); }
    var amb = document.getElementById("m2-ambig-stage");
    if (amb) {
      amb.hidden = !state.ambigOn;
      if (state.ambigOn) drawAmbiguity(amb);
    }
  }

  function drawCircle2(box) {
    div("fig-cap", box, "右栏提示：圆上相位点随 k 变化——不同频率「看」同一个数的不同角度。P=113、k=52 时，相邻整数在圆上几乎重合（角步进 2π·52/113 ≈ 2.89 rad），这就是高频分量的「细齿」；k 小的分量提供「粗齿」。多尺度配合才能唯一确定位置。");
  }

  /* ---------- 穷举验证 ---------- */
  function runVerify() {
    var P = state.P, ks = state.freqs, out = document.getElementById("m2-verify-out");
    var t0 = performance.now();
    var bad = 0, worstMargin = Infinity, worstPair = null;
    var singleBad = 0;
    var k1 = ks[0];
    for (var a = 0; a < P; a++) {
      for (var b = 0; b < P; b++) {
        var s = a + b, truth = s % P;
        var best = -Infinity, bestC = -1, trueV = -Infinity;
        for (var c = 0; c < P; c++) {
          var v = 0;
          for (var i = 0; i < ks.length; i++) v += Math.cos(w(P, ks[i]) * ((s - c + P * 2) % P));
          if (c === truth) trueV = v;
          if (v > best) { best = v; bestC = c; }
        }
        if (bestC !== truth) { bad++; }
        else {
          var margin = trueV - best;   // bestC===truth 时 best 即真值，此处取次优
          // 重新计算次优值
          var second = -Infinity;
          for (var c3 = 0; c3 < P; c3++) {
            if (c3 === truth) continue;
            var v3 = 0;
            for (var i3 = 0; i3 < ks.length; i3++) v3 += Math.cos(w(P, ks[i3]) * ((s - c3 + P * 2) % P));
            if (v3 > second) second = v3;
          }
          margin = trueV - second;
          if (margin < worstMargin) { worstMargin = margin; worstPair = [a, b]; }
        }
        // 单频率歧义：错误 c 与真值得分差 < 0.05
        var tv1 = Math.cos(w(P, k1) * ((s - truth + P * 2) % P));
        var ambiguous = false;
        for (var c2 = 0; c2 < P && !ambiguous; c2++) {
          if (c2 === truth) continue;
          if (Math.cos(w(P, k1) * ((s - c2 + P * 2) % P)) > tv1 - 0.05) ambiguous = true;
        }
        if (ambiguous) singleBad++;
      }
    }
    var ms = Math.round(performance.now() - t0);
    out.innerHTML = "穷举 " + (P * P) + " 个 (a,b)：" +
      "<strong>" + (bad === 0 ? "全部 " : bad + " 个 ") + "</strong>叠加 argmax = 正确答案" +
      "；最小安全边际 " + (worstMargin === Infinity ? "—" : worstMargin.toFixed(3)) +
      (worstPair ? "（于 a=" + worstPair[0] + ", b=" + worstPair[1] + "）" : "") +
      "。单频率 k=" + k1 + " 存在近峰歧义（错误 c 得分距真值 &lt;0.05）的输入：<strong>" + singleBad + "</strong> / " + (P * P) +
      "（" + (100 * singleBad / (P * P)).toFixed(1) + "%）。耗时 " + ms + " ms，浏览器实时计算。";
  }

  /* ---------- 歧义演示 ---------- */
  function drawAmbiguity(box) {
    while (box.firstChild) box.removeChild(box.firstChild);
    var P = state.P, a = state.a, b = state.b, ks = state.freqs;
    var k1 = ks[ks.length - 1];
    var size = 720, H = 170, pad = 30;
    var svg = el("svg", { viewBox: "0 0 " + size + " " + (H + 40), width: "100%", role: "img",
      "aria-label": "单频率与叠加得分对比，标出错误 c 处的近峰" });
    var truth = (a + b) % P;
    function curve(get, color, width) {
      var d = "";
      var maxV = -Infinity, minV = Infinity;
      var vs = [];
      for (var c = 0; c < P; c++) { var v = get(c); vs.push(v); if (v > maxV) maxV = v; if (v < minV) minV = v; }
      for (var c3 = 0; c3 < P; c3++) {
        var x = pad + (size - 2 * pad) * c3 / (P - 1);
        var y = 8 + H - (vs[c3] - minV) / ((maxV - minV) || 1) * H;
        d += (c3 ? "L" : "M") + x.toFixed(1) + " " + y.toFixed(1);
      }
      el("path", { d: d, fill: "none", stroke: color, "stroke-width": width }, svg);
      return vs;
    }
    var single = curve(function (c) { return Math.cos(w(P, k1) * ((a + b - c + P * 2) % P)); }, "#96690A", 1.4);
    var total = curve(function (c) {
      var v = 0; for (var i = 0; i < ks.length; i++) v += Math.cos(w(P, ks[i]) * ((a + b - c + P * 2) % P));
      return v;
    }, "#C64B12", 2.2);
    // 标出单频率近峰
    var mx = Math.max.apply(null, single);
    for (var c4 = 0; c4 < P; c4++) {
      if (c4 !== truth && single[c4] > mx - 0.02) {
        var x = pad + (size - 2 * pad) * c4 / (P - 1);
        el("circle", { cx: x, cy: 8 + H - (single[c4] - Math.min.apply(null, single)) / ((mx - Math.min.apply(null, single)) || 1) * H, r: 4, fill: "none", stroke: "#96690A", "stroke-width": 1.6 }, svg);
      }
    }
    el("line", { x1: pad + (size - 2 * pad) * truth / (P - 1), x2: pad + (size - 2 * pad) * truth / (P - 1), y1: 4, y2: H + 12, stroke: "#191C20", "stroke-dasharray": "3 3", opacity: 0.55 }, svg);
    var t = el("text", { x: 4, y: 13, "font-size": 11, fill: "#96690A" }, svg);
    t.textContent = "琥珀线 = 单频率 k=" + k1 + "（圆圈=错误 c 处的近峰，歧义来源）；朱红线 = " + ks.length + " 频率叠加（唯一尖峰在 c*=" + truth + "）";
    box.appendChild(svg);
    div("fig-cap", box, "当前输入 (a,b)=(" + a + "," + b + ")。单频率打分在多个错误 c 处接近峰值——若模型只学会一个频率，logits 无法唯一确定答案；Nanda 附录 B（Fig. 8）正是用叠加曲线展示这一消除过程。切换不同 a、b 观察近峰位置如何移动。");
  }

  /* ---------- 控件 ---------- */
  var pSel = document.getElementById("m2-P"), pCustom = document.getElementById("m2-P-custom");
  var aIn = document.getElementById("m2-a"), bIn = document.getElementById("m2-b");
  var fSel = document.getElementById("m2-freq");
  var prevB = document.getElementById("m2-prev"), nextB = document.getElementById("m2-next"), resetB = document.getElementById("m2-reset");
  var verifyB = document.getElementById("m2-verify"), ambigB = document.getElementById("m2-ambig");

  function refreshFreqOptions() {
    fSel.innerHTML = "";
    var o1 = document.createElement("option");
    o1.value = "default";
    o1.textContent = state.P === 113 ? "Nanda 关键频率 {14,35,41,42,52}（原文数据）" : "教学构造频率组";
    fSel.appendChild(o1);
    var o2 = document.createElement("option");
    o2.value = "single";
    o2.textContent = "单频率演示（k=1）";
    fSel.appendChild(o2);
    var o3 = document.createElement("option");
    o3.value = "high";
    o3.textContent = "单频率演示（高频 k=" + Math.floor(state.P / 2 - 1) + "）";
    fSel.appendChild(o3);
  }

  function syncInputs() {
    aIn.max = state.P - 1; bIn.max = state.P - 1;
    aIn.value = state.a; bIn.value = state.b;
  }

  pSel.addEventListener("change", function () {
    if (pSel.value === "custom") {
      pCustom.hidden = false;
      var v = parseInt(pCustom.value, 10);
      if (v >= 5 && v <= 211) { state.P = v; setFreqs(v); syncInputs(); refreshFreqOptions(); render(); }
    } else {
      pCustom.hidden = true;
      state.P = parseInt(pSel.value, 10);
      setFreqs(state.P); syncInputs(); refreshFreqOptions(); render();
    }
  });
  pCustom.addEventListener("change", function () {
    var v = parseInt(pCustom.value, 10);
    if (v >= 5 && v <= 211) { state.P = v; setFreqs(v); syncInputs(); refreshFreqOptions(); render(); }
  });
  aIn.addEventListener("input", function () { state.a = parseInt(aIn.value, 10) || 0; render(); });
  bIn.addEventListener("input", function () { state.b = parseInt(bIn.value, 10) || 0; render(); });
  fSel.addEventListener("change", function () {
    if (fSel.value === "single") state.freqs = [1];
    else if (fSel.value === "high") state.freqs = [Math.max(1, Math.floor(state.P / 2 - 1))];
    else setFreqs(state.P);
    state.freqSource = fSel.value === "default"
      ? (state.P === 113 ? "原文数据（Nanda Fig. 3）" : "教学构造")
      : "教学构造（单频率演示）";
    render();
  });
  prevB.addEventListener("click", function () { state.step = (state.step + 4) % 5; render(); });
  nextB.addEventListener("click", function () { state.step = (state.step + 1) % 5; render(); });
  resetB.addEventListener("click", function () {
    state.P = 113; state.a = 37; state.b = 89; state.step = 0;
    state.ambigOn = false; state.verifyOn = false;
    pSel.value = "113"; pCustom.hidden = true;
    setFreqs(113); syncInputs(); refreshFreqOptions();
    ambigB.setAttribute("aria-pressed", "false");
    verifyB.setAttribute("aria-pressed", "false");
    render();
  });
  verifyB.addEventListener("click", function () {
    state.verifyOn = !state.verifyOn;
    verifyB.setAttribute("aria-pressed", String(state.verifyOn));
    if (state.verifyOn) runVerify();
    else document.getElementById("m2-verify-out").textContent = "";
  });
  ambigB.addEventListener("click", function () {
    state.ambigOn = !state.ambigOn;
    ambigB.setAttribute("aria-pressed", String(state.ambigOn));
    render();
  });
  stage.addEventListener("keydown", function (e) {
    if (e.key === "ArrowRight") { state.b = (state.b + 1) % state.P; }
    else if (e.key === "ArrowLeft") { state.b = (state.b - 1 + state.P) % state.P; }
    else if (e.key === "ArrowUp") { state.a = (state.a + 1) % state.P; }
    else if (e.key === "ArrowDown") { state.a = (state.a - 1 + state.P) % state.P; }
    else if (e.key === "]") { state.step = (state.step + 1) % 5; }
    else if (e.key === "[") { state.step = (state.step + 4) % 5; }
    else return;
    e.preventDefault(); syncInputs(); render();
  });
  stage.tabIndex = 0;

  setFreqs(113);
  refreshFreqOptions();
  syncInputs();
  render();
})();
