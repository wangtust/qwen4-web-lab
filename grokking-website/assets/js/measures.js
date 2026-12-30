/* measures.js — 图解 3：机制与进度指标
   A 部分：三阶段进度曲线的教学模拟（形态参照 Nanda et al. Fig.7，参数非论文测量值）。
   B 部分：频谱消融实验室——对「构造函数」做真实二维 DFT 与 restricted/excluded 消融，
           定义逐项核对自 Nanda et al. §5.1（文件页 p.8）。 */
(function () {
  "use strict";
  var NS = "http://www.w3.org/2000/svg";
  var phaseSvg = document.getElementById("m3-phases");
  var specSvg = document.getElementById("m3-spectrum");
  var scoreSvg = document.getElementById("m3-scoremap");
  if (!phaseSvg && !specSvg) return;

  function el(name, attrs, parent) {
    var e = document.createElementNS(NS, name);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }

  /* ================= A · 三阶段模拟 ================= */
  function mulberry32(seed) {
    return function () {
      seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
      var t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function sigmoid(x) { return 1 / (1 + Math.exp(-x)); }

  function drawPhases(seed) {
    if (!phaseSvg) return;
    while (phaseSvg.firstChild) phaseSvg.removeChild(phaseSvg.firstChild);
    var rnd = mulberry32(seed);
    var W = 720, H = 300, ML = 44, MR = 12, MT = 16, MB = 26;
    var midY = MT + (H - MT - MB) * 0.58;      // 上下两栏分界
    var topH = midY - MT - 8, botTop = midY + 8, botH = H - MB - botTop;
    var epochs = 16000;
    // 阶段边界（参照 Nanda 主线：1.4k / 9.4k，加种子抖动）
    var b1 = 1400 + Math.floor(rnd() * 400 - 200);
    var b2 = 9400 + Math.floor(rnd() * 1600 - 800);
    var sx = function (e) { return ML + (W - ML - MR) * e / epochs; };

    // 阶段带
    [["记忆", 0, b1, "#EFEFE8"], ["电路形成", b1, b2, "#E4E9E2"], ["清理", b2, epochs, "#E9E2DC"]].forEach(function (band) {
      el("rect", { x: sx(band[1]), y: MT, width: sx(band[2]) - sx(band[1]), height: H - MT - MB, fill: band[3] }, phaseSvg);
      var t = el("text", { x: (sx(band[1]) + sx(band[2])) / 2 - 18, y: MT + 12, "font-size": 10.5, fill: "#565D66", "font-family": "var(--sans)" }, phaseSvg);
      t.textContent = band[0];
    });

    // 曲线数据
    var pts = { train: [], test: [], restr: [], excl: [], gini: [], wnorm: [] };
    for (var e = 0; e <= epochs; e += 100) {
      var jit = 1 + (rnd() - 0.5) * 0.06;
      var fit = sigmoid((e - 600) / 250);
      var circ = sigmoid((e - b1) / ((b2 - b1) * 0.28));
      var clean = sigmoid((e - b2) / 900);
      pts.train.push([e, Math.max(2e-4, 3.2 * Math.exp(-e / 700) * jit + 4e-3)]);
      pts.test.push([e, Math.max(3e-3, 3.4 * (1 - clean) * (1 - 0.12 * circ) * jit + 6e-3)]);
      pts.restr.push([e, Math.max(1e-3, (2.6 - 1.9 * circ - 0.6 * clean) * jit + 1e-3)]);
      pts.excl.push([e, Math.max(1e-3, (0.05 + 1.5 * circ - 0.25 * clean) * jit)]);
      pts.gini.push([e, 0.25 + 0.12 * circ + 0.55 * clean + (rnd() - 0.5) * 0.01]);
      pts.wnorm.push([e, Math.max(0.2, 1.6 - 0.5 * circ - 0.9 * clean) * jit]);
    }

    function plotTop(key, color, dash) {
      var d = pts[key].map(function (p, i) {
        var v = p[1];
        var y = MT + topH - (Math.log10(Math.max(v, 1e-4)) + 4) / 4.5 * topH;
        return (i ? "L" : "M") + sx(p[0]).toFixed(1) + " " + Math.max(MT, Math.min(MT + topH, y)).toFixed(1);
      }).join(" ");
      el("path", { d: d, fill: "none", stroke: color, "stroke-width": 1.8, "stroke-dasharray": dash || "" }, phaseSvg);
    }
    var linBot = function (v) { return v; };
    function plotBot(key, color, maxV) {
      var d = pts[key].map(function (p, i) {
        var y = botTop + botH - (p[1] / maxV) * botH;
        return (i ? "L" : "M") + sx(p[0]).toFixed(1) + " " + y.toFixed(1);
      }).join(" ");
      el("path", { d: d, fill: "none", stroke: color, "stroke-width": 1.8 }, phaseSvg);
    }
    plotTop("train", "#3A6EA5");
    plotTop("test", "#C64B12");
    plotTop("restr", "#177E6B", "5 3");
    plotTop("excl", "#96690A", "2 3");
    plotBot("gini", "#6D4A7E", 1);
    plotBot("wnorm", "#2A7F9E", 2);

    // 轴与图例
    el("line", { x1: ML, x2: W - MR, y1: MT + topH + 4, y2: MT + topH + 4, stroke: "#B9BCB2" }, phaseSvg);
    el("line", { x1: ML, x2: W - MR, y1: H - MB, y2: H - MB, stroke: "#B9BCB2" }, phaseSvg);
    [0, 4000, 8000, 12000, 16000].forEach(function (e2) {
      var t = el("text", { x: sx(e2) - 12, y: H - MB + 14, "font-size": 10, fill: "#565D66", "font-family": "var(--mono)" }, phaseSvg);
      t.textContent = e2 / 1000 + "k";
    });
    var legend = [["训练损失", "#3A6EA5", ""], ["测试损失", "#C64B12", ""], ["restricted", "#177E6B", "5 3"], ["excluded", "#96690A", "2 3"], ["Gini", "#6D4A7E", ""], ["权重平方和", "#2A7F9E", ""]];
    legend.forEach(function (L, i) {
      var x = ML + 6 + (i % 3) * 128, y = MT + 10 + Math.floor(i / 3) * 14;
      el("line", { x1: x, x2: x + 16, y1: y, y2: y, stroke: L[1], "stroke-width": 2, "stroke-dasharray": L[2] }, phaseSvg);
      var t = el("text", { x: x + 20, y: y + 3.5, "font-size": 10, fill: "#191C20", "font-family": "var(--sans)" }, phaseSvg);
      t.textContent = L[0];
    });
    [b1, b2].forEach(function (bb) {
      el("line", { x1: sx(bb), x2: sx(bb), y1: MT, y2: H - MB, stroke: "#191C20", "stroke-width": 0.8, "stroke-dasharray": "4 3", opacity: 0.5 }, phaseSvg);
    });
    var note = el("text", { x: ML, y: midY + 2, "font-size": 10, fill: "#8A9099", "font-family": "var(--sans)" }, phaseSvg);
    note.textContent = "上：损失（对数纵轴）　下：Gini 与权重平方和（线性）　·　教学模拟：形态参照 Nanda Fig.7，数值非论文测量";
  }

  var seedIn = document.getElementById("m3-seed");
  var regenB = document.getElementById("m3-regen");
  var resetAB = document.getElementById("m3-reset");
  if (phaseSvg) {
    drawPhases(7);
    if (regenB) regenB.addEventListener("click", function () {
      drawPhases(parseInt(seedIn.value, 10) || 7);
    });
    if (resetAB) resetAB.addEventListener("click", function () {
      seedIn.value = 7; drawPhases(7); resetLab();
    });
  }

  /* ================= B · 频谱消融实验室 ================= */
  var Psel = document.getElementById("m3-P");
  var Tsel = document.getElementById("m3-type");
  var AblSel = document.getElementById("m3-abl");
  var Kfin = document.getElementById("m3-keyfreq");
  var out = document.getElementById("m3-out");
  var explain = document.getElementById("m3-explain");
  var specHolder = specSvg ? specSvg.parentNode : null;
  var scoreHolder = scoreSvg ? scoreSvg.parentNode : null;

  function w(P, k) { return 2 * Math.PI * k / P; }

  // 朴素 1D DFT（复数用实部/虚部两个数组）
  function dft1d(re, im, n, inverse) {
    var R = new Float64Array(n), I = new Float64Array(n);
    var sign = inverse ? 1 : -1;
    for (var k = 0; k < n; k++) {
      var sr = 0, si = 0;
      for (var t = 0; t < n; t++) {
        var ang = sign * 2 * Math.PI * k * t / n;
        var ca = Math.cos(ang), sa = Math.sin(ang);
        sr += re[t] * ca - im[t] * sa;
        si += re[t] * sa + im[t] * ca;
      }
      R[k] = sr / n; I[k] = si / n;   // inverse 时含 1/n，正向不含缩放（损失计算用相对量，缩放不影响 argmax；为一致性正向也不除）
    }
    if (!inverse) { for (var k2 = 0; k2 < n; k2++) { R[k2] *= n; I[k2] *= n; } }
    return [R, I];
  }

  function dft2d(re, im, P, inverse) {
    // separable 二维 DFT：先行后列；re/im 为 P×P 行主序复数数组
    var tmpRe = new Float64Array(P * P), tmpIm = new Float64Array(P * P);
    var rowRe = new Float64Array(P), rowIm = new Float64Array(P);
    for (var r = 0; r < P; r++) {
      for (var c = 0; c < P; c++) { rowRe[c] = re[r * P + c]; rowIm[c] = im[r * P + c]; }
      var out1 = dft1d(rowRe, rowIm, P, inverse);
      for (var c2 = 0; c2 < P; c2++) { tmpRe[r * P + c2] = out1[0][c2]; tmpIm[r * P + c2] = out1[1][c2]; }
    }
    var R = new Float64Array(P * P), I = new Float64Array(P * P);
    var colRe = new Float64Array(P), colIm = new Float64Array(P);
    for (var c3 = 0; c3 < P; c3++) {
      for (var r2 = 0; r2 < P; r2++) { colRe[r2] = tmpRe[r2 * P + c3]; colIm[r2] = tmpIm[r2 * P + c3]; }
      var out2 = dft1d(colRe, colIm, P, inverse);
      for (var r3 = 0; r3 < P; r3++) { R[r3 * P + c3] = out2[0][r3]; I[r3 * P + c3] = out2[1][r3]; }
    }
    return [R, I];
  }

  function buildScores(P, type, keys, trainFrac, seed) {
    // S(a,b,c)：返回 Float64Array(P³)，索引 (a*P+b)*P+c
    var rnd = mulberry32(seed);
    var S = new Float64Array(P * P * P);
    var train = new Uint8Array(P * P);
    // 训练集：随机 trainFrac 比例的 (a,b) 对
    for (var a = 0; a < P; a++) for (var b = 0; b < P; b++) {
      train[a * P + b] = rnd() < trainFrac ? 1 : 0;
    }
    for (var a2 = 0; a2 < P; a2++) {
      for (var b2 = 0; b2 < P; b2++) {
        var s = a2 + b2, truth = s % P;
        for (var c = 0; c < P; c++) {
          var idx = (a2 * P + b2) * P + c;
          var v = 0;
          if (type === "circuit" || type === "mix") {
            for (var i = 0; i < keys.length; i++) v += Math.cos(w(P, keys[i]) * ((s - c + P * 2) % P));
          }
          if (type === "mem" || type === "mix") {
            if (train[a2 * P + b2] && c === truth) v += 2.2;
            v += 0.18 * (rnd() - 0.5);
          }
          S[idx] = v;
        }
      }
    }
    return { S: S, train: train };
  }

  function lossAcc(S, P, train, useTrain) {
    // softmax 交叉熵 + 准确率；useTrain: 只在训练对上评估
    var loss = 0, acc = 0, n = 0;
    for (var a = 0; a < P; a++) for (var b = 0; b < P; b++) {
      if (useTrain && !train[a * P + b]) continue;
      var truth = (a + b) % P;
      var base = (a * P + b) * P;
      var mx = -Infinity;
      for (var c = 0; c < P; c++) if (S[base + c] > mx) mx = S[base + c];
      var lse = 0;
      for (var c2 = 0; c2 < P; c2++) lse += Math.exp(S[base + c2] - mx);
      lse = Math.log(lse) + mx;
      loss += lse - S[base + truth];
      var best = -Infinity, bc = 0;
      for (var c3 = 0; c3 < P; c3++) if (S[base + c3] > best) { best = S[base + c3]; bc = c3; }
      if (bc === truth) acc++;
      n++;
    }
    return { loss: loss / n, acc: acc / n, n: n };
  }

  function marginMap(S, P) {
    // margin(a,b) = S(truth) − max_{c≠truth} S(c)
    var M = new Float64Array(P * P);
    for (var a = 0; a < P; a++) for (var b = 0; b < P; b++) {
      var truth = (a + b) % P, base = (a * P + b) * P;
      var best = -Infinity, second = -Infinity;
      for (var c = 0; c < P; c++) {
        var v = S[base + c];
        if (c !== truth) { if (v > best) best = v; }
      }
      M[a * P + b] = S[base + truth] - best;
    }
    return M;
  }

  function isKeyComp(k1, k2, P, keys) {
    if (k1 === 0 && k2 === 0) return "dc";
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i];
      // cos/sin(w_k(a+b)) 的二维 DFT 支撑集恰为 (k,k) 与 (P−k,P−k)（Nanda §5.1：常数项 + 20 个分量）
      if ((k1 === k && k2 === k) || (k1 === P - k && k2 === P - k)) return "key";
    }
    return "";
  }

  function drawHeat(canvas, data, P, opts) {
    opts = opts || {};
    var ctx = canvas.getContext("2d");
    var size = Math.min(320, opts.size || 300);
    canvas.width = size; canvas.height = size;
    canvas.style.width = "100%"; canvas.style.maxWidth = size + "px";
    var cell = size / P;
    var lo = opts.lo != null ? opts.lo : Infinity, hi = opts.hi != null ? opts.hi : -Infinity;
    if (lo === Infinity) {
      for (var i = 0; i < data.length; i++) { if (data[i] < lo) lo = data[i]; if (data[i] > hi) hi = data[i]; }
    }
    for (var a = 0; a < P; a++) {
      for (var b = 0; b < P; b++) {
        var v = data[a * P + b];
        var t = (v - lo) / ((hi - lo) || 1);
        var col;
        if (opts.diverging) {
          // 蓝-白-红
          var u = Math.max(-1, Math.min(1, (v - (opts.mid || 0)) / ((opts.span || 1))));
          if (u >= 0) col = "rgb(" + Math.round(255 - 45 * u) + "," + Math.round(255 - 180 * u) + "," + Math.round(255 - 220 * u) + ")";
          else col = "rgb(" + Math.round(255 + 40 * u) + "," + Math.round(255 + 100 * u) + "," + Math.round(255 + 190 * u) + ")";
        } else {
          col = "hsl(" + (220 - 190 * t) + ", 65%, " + (92 - 45 * t) + "%)";
        }
        ctx.fillStyle = col;
        ctx.fillRect(b * cell, a * cell, Math.ceil(cell), Math.ceil(cell));
      }
    }
  }

  function resetLab() {
    if (Psel) Psel.value = "31";
    if (Tsel) Tsel.value = "mix";
    if (AblSel) AblSel.value = "none";
    if (Kfin) Kfin.value = "3,7,11";
    runLab();
  }

  function runLab() {
    if (!specSvg || !Psel) return;
    var P = parseInt(Psel.value, 10);
    var type = Tsel.value, abl = AblSel.value;
    var keys = (Kfin.value || "").split(",").map(function (s) { return parseInt(s.trim(), 10); })
      .filter(function (k) { return isFinite(k) && k >= 1 && k < P; })
      .filter(function (v, i, arr) { return arr.indexOf(v) === i; });
    if (!keys.length) keys = [Math.max(1, Math.floor(P / 4))];

    var built = buildScores(P, type, keys, 0.4, 42);
    var S = built.S, train = built.train;

    // DFT（对每个 c 做 (a,b) 平面二维 DFT）
    var specMag = new Float64Array(P * P);   // 累积 |ĉ(k1,k2)| 的 log
    var Sab = new Float64Array(S);           // 消融后的 S
    var colBuf = new Float64Array(P * P);
    for (var c = 0; c < P; c++) {
      // 提取列 S(:, :, c) 到 P×P（行=a，列=b）
      for (var a = 0; a < P; a++) for (var b = 0; b < P; b++) colBuf[a * P + b] = S[(a * P + b) * P + c];
      var zeroBuf = new Float64Array(P * P);
      var F = dft2d(colBuf, zeroBuf, P, false);
      var R = F[0], I = F[1];
      // 记录频谱 + 消融
      for (var k1 = 0; k1 < P; k1++) {
        for (var k2 = 0; k2 < P; k2++) {
          var mag = Math.sqrt(R[k1 * P + k2] * R[k1 * P + k2] + I[k1 * P + k2] * I[k1 * P + k2]);
          var kc = isKeyComp(k1, k2, P, keys);
          // 谱图累积（log 尺度显示在 canvas 上单独处理，这里存幅值平方和）
          specMag[k1 * P + k2] += mag * mag;
          var keep;
          if (abl === "none") keep = true;
          else if (abl === "restricted") keep = (kc === "dc" || kc === "key");
          else keep = !(kc === "key");
          if (!keep) { R[k1 * P + k2] = 0; I[k1 * P + k2] = 0; }
        }
      }
      var inv = dft2d(R, I, P, true);   // R/I 为复数对
      for (var a2 = 0; a2 < P; a2++) for (var b2 = 0; b2 < P; b2++) {
        Sab[(a2 * P + b2) * P + c] = inv[0][a2 * P + b2];
      }
    }

    var before = lossAcc(S, P, train, false);
    var after = lossAcc(Sab, P, train, false);
    var beforeT = lossAcc(S, P, train, true);
    var afterT = lossAcc(Sab, P, train, true);

    // 输出读数
    if (out) {
      out.innerHTML = "<strong>消融前</strong>：全对损失 " + before.loss.toFixed(3) + "，准确率 " + (before.acc * 100).toFixed(1) +
        "%（训练对：损失 " + beforeT.loss.toFixed(3) + "）<br><strong>" +
        (abl === "none" ? "无消融" : abl === "restricted" ? "restricted（只留 DC+关键频率）" : "excluded（挖掉关键频率）") +
        "</strong>：全对损失 " + after.loss.toFixed(3) + "，准确率 " + (after.acc * 100).toFixed(1) +
        "%（训练对：损失 " + afterT.loss.toFixed(3) + "）";
    }

    // 频谱热图（log 幅值）
    var logSpec = new Float64Array(P * P);
    var mx = 0;
    for (var i = 0; i < specMag.length; i++) { logSpec[i] = Math.log10(specMag[i] + 1e-12); if (logSpec[i] > mx) mx = logSpec[i]; }
    var loS = mx - 6;
    if (specHolder) {
      var cv = document.createElement("canvas");
      cv.setAttribute("role", "img");
      cv.setAttribute("aria-label", "构造函数在二维傅里叶频谱上的幅值（对数），朱红框为关键频率分量");
      if (specSvg && specSvg.parentNode) specSvg.parentNode.replaceChild(cv, specSvg);
      else specHolder.appendChild(cv);
      specSvg = cv;
      drawHeat(cv, logSpec, P, { lo: loS, hi: mx });
      var ctx = cv.getContext("2d");
      // 标出关键频率位置
      var cell = cv.width / P;
      ctx.strokeStyle = "#C64B12"; ctx.lineWidth = 1.5;
      keys.forEach(function (k) {
        [[k, k], [P - k, P - k]].forEach(function (pos) {
          ctx.strokeRect(pos[1] * cell + 0.5, pos[0] * cell + 0.5, cell - 1, cell - 1);
        });
      });
      ctx.strokeStyle = "#177E6B";
      ctx.strokeRect(0.5, 0.5, cell - 1, cell - 1);
    }

    // margin 热图：消融前（左）/后（右）
    if (scoreHolder) {
      var M0 = marginMap(S, P);
      var M1 = marginMap(Sab, P);
      var cv2 = document.createElement("canvas");
      cv2.setAttribute("role", "img");
      cv2.setAttribute("aria-label", "消融前后 margin 热图对比：左为消融前，右为消融后");
      if (scoreSvg && scoreSvg.parentNode) scoreSvg.parentNode.replaceChild(cv2, scoreSvg);
      else scoreHolder.appendChild(cv2);
      scoreSvg = cv2;
      cv2.width = 640; cv2.height = 300;
      cv2.style.width = "100%";
      var ctx2 = cv2.getContext("2d");
      // 画两幅 P×P margin 图
      function drawMargin(M, x0) {
        var cell = Math.min(300 / P, 300 / P);
        var size = cell * P;
        var lo = -1, hi = 1;
        for (var i2 = 0; i2 < M.length; i2++) { if (M[i2] < lo) lo = M[i2]; if (M[i2] > hi) hi = M[i2]; }
        for (var a3 = 0; a3 < P; a3++) for (var b3 = 0; b3 < P; b3++) {
          var t = (M[a3 * P + b3] - lo) / ((hi - lo) || 1);
          ctx2.fillStyle = "hsl(" + (10 + 140 * t) + ", 60%, " + (88 - 40 * t) + "%)";
          ctx2.fillRect(x0 + b3 * cell, a3 * cell, Math.ceil(cell), Math.ceil(cell));
        }
      }
      drawMargin(M0, 0);
      drawMargin(M1, 330);
      ctx2.fillStyle = "#191C20"; ctx2.font = "12px sans-serif";
      ctx2.fillText("消融前 margin", 4, 14);
      ctx2.fillText((abl === "none" ? "消融后（=无变化）" : abl === "restricted" ? "restricted 后 margin" : "excluded 后 margin"), 334, 14);
    }

    // 解释文字
    if (explain) {
      var txt = "";
      if (type === "circuit") {
        txt = "电路型构造：能量集中在关键频率对角线 (k,k)（朱红框）与 DC（青框）。" +
          (abl === "restricted" ? "restricted 消融几乎无损——模型本来就用这些频率工作。" :
           abl === "excluded" ? "excluded 消融摧毁性能——泛化能力全部集中在这几个频率上（Nanda Fig.6 的构造版复现）。" :
           "无消融时准确率应接近 100%。");
      } else if (type === "mem") {
        txt = "记忆型构造：能量弥散在训练对的随机分量上。" +
          (abl === "restricted" ? "restricted 后全对准确率下降但损失仍高——注意 DC（常数）分量会把训练对上的均匀提升平均成某种『平均标签』信号，这是本构造的 artifact；原文中真实记忆模型的 restricted loss 在 grok 前保持高位。" :
           abl === "excluded" ? "excluded 后性能几乎不变——记忆解不依赖关键频率（挖掉几个方向无感）。这正是 Nanda 定义两个度量的动机。" :
           "记忆型的准确率来自训练对上的死记。");
      } else {
        txt = "混合型（电路+记忆）：restricted 留下电路分量、挖掉弥散记忆——准确率通常<strong>上升或持平</strong>而损失下降（对照 Nanda：挖掉非关键频率损失改善 70%）；excluded 挖掉电路、留下记忆——训练对上仍可能不错，全对上崩塌。两个度量从两个方向夹出「电路已形成多少、记忆还剩多少」。";
      }
      explain.innerHTML = "<b>本站解读</b>：" + txt + " 注意：这是对<strong>构造函数</strong>的真实 DFT 计算（P=" + P + "，关键频率 {" + keys.join(",") + "}，训练对比例 40%，种子 42），演示指标逻辑；不是对训练后网络的测量。";
    }
  }

  if (Psel) {
    [Psel, Tsel, AblSel, Kfin].forEach(function (s) {
      if (s) s.addEventListener("change", runLab);
    });
    if (Kfin) Kfin.addEventListener("input", function () { clearTimeout(window.__m3t); window.__m3t = setTimeout(runLab, 400); });
    runLab();
  }
})();
