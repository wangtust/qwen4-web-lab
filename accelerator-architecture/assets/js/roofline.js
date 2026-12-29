/* 对比页 · Roofline 教学模型（canvas，log-log） */
(function () {
  "use strict";
  var canvas = document.getElementById("roof-canvas");
  if (!canvas) return;
  var ctx = canvas.getContext("2d");

  var peakEl = document.getElementById("roof-peak");
  var bwEl = document.getElementById("roof-bw");
  var aiEl = document.getElementById("roof-ai");
  var outEl = document.getElementById("roof-readout");
  var presetBar = document.getElementById("roof-presets");

  /* 预设：数字来源见页面 widget-note（NVIDIA Hopper 白皮书口径 / AMD CDNA 3 白皮书与数据表 /
     NVIDIA Blackwell Ultra 技术博客 2025-08 / AMD CDNA 4 白皮书与 MI350X 产品页） */
  var presets = {
    h100fp16: { peak: 989, bw: 3.35, label: "H100 SXM5 · FP16 稠密（白皮书口径）" },
    h100fp8: { peak: 1979, bw: 3.35, label: "H100 SXM5 · FP8 稠密（白皮书口径）" },
    mi300fp16: { peak: 1307.4, bw: 5.3, label: "MI300X · FP16 矩阵（数据表口径）" },
    mi300fp8: { peak: 2614.9, bw: 5.3, label: "MI300X · FP8 矩阵（数据表口径）" },
    b300fp4: { peak: 15000, bw: 8, label: "B300 · NVFP4 稠密（Blackwell Ultra 官方口径）" },
    mi350fp4: { peak: 9200, bw: 8, label: "MI350X · MXFP4（CDNA 4 官方口径）" },
    custom: null
  };

  var css = getComputedStyle(document.documentElement);
  var C_GRID = "rgba(148,170,210,.14)";
  var C_AXIS = "rgba(148,170,210,.55)";
  var C_TEXT = "#94a3bf";
  var C_PEAK = "#46d68c";
  var C_BW = "#5b9dff";
  var C_PT = "#f5b843";

  function fmt(n, d) {
    if (n >= 1000) return (n / 1000).toFixed(n >= 10000 ? 0 : 1) + "k";
    return n.toFixed(d === undefined ? (n < 10 ? 1 : 0) : d);
  }

  function draw() {
    var peak = parseFloat(peakEl.value); // TFLOPS
    var bw = parseFloat(bwEl.value);     // TB/s
    var aiLog = parseFloat(aiEl.value);  // 10^aiLog ops/byte
    if (!(peak > 0) || !(bw > 0)) return;
    var ai = Math.pow(10, aiLog);

    var dpr = window.devicePixelRatio || 1;
    var rect = canvas.getBoundingClientRect();
    var W = Math.max(320, rect.width), H = Math.max(240, rect.height || 380);
    canvas.width = W * dpr; canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);

    var padL = 56, padR = 18, padT = 16, padB = 44;
    var pw = W - padL - padR, ph = H - padT - padB;

    /* 域：AI 1e-1..1e3 ops/byte；性能 1e-1..1e5 TFLOPS（log10） */
    var X0 = -1, X1 = 3, Y0 = -1, Y1 = 5;
    function px(ax) { return padL + (ax - X0) / (X1 - X0) * pw; }
    function pyLog(v) { return py(Math.log10(Math.max(v, 1e-9))); }
    function py(p) { return padT + (1 - (p - Y0) / (Y1 - Y0)) * ph; }

    /* 网格与刻度 */
    ctx.font = "11px 'IBM Plex Mono', monospace";
    ctx.textAlign = "center"; ctx.textBaseline = "top";
    for (var gx = X0; gx <= X1; gx++) {
      ctx.strokeStyle = C_GRID; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(px(gx), padT); ctx.lineTo(px(gx), padT + ph); ctx.stroke();
      ctx.fillStyle = C_TEXT;
      var lab = gx === 0 ? "1" : gx === 1 ? "10" : gx === 2 ? "100" : gx === 3 ? "1k" : "0.1";
      ctx.fillText(lab, px(gx), padT + ph + 8);
    }
    ctx.textAlign = "right"; ctx.textBaseline = "middle";
    for (var gy = Y0; gy <= Y1; gy++) {
      ctx.strokeStyle = C_GRID;
      ctx.beginPath(); ctx.moveTo(padL, py(gy)); ctx.lineTo(padL + pw, py(gy)); ctx.stroke();
      ctx.fillStyle = C_TEXT;
      var yl = gy <= 0 ? String(Math.pow(10, gy)) : fmt(Math.pow(10, gy));
      ctx.fillText(yl, padL - 8, py(gy));
    }
    /* 轴标题 */
    ctx.textAlign = "center"; ctx.textBaseline = "top";
    ctx.fillStyle = C_TEXT;
    ctx.fillText("计算强度 AI（ops/byte，对数轴）", padL + pw / 2, H - 18);
    ctx.save();
    ctx.translate(14, padT + ph / 2); ctx.rotate(-Math.PI / 2);
    ctx.textBaseline = "middle";
    ctx.fillText("可达性能（TFLOPS，对数轴）", 0, 0);
    ctx.restore();

    /* 轴框 */
    ctx.strokeStyle = C_AXIS; ctx.lineWidth = 1.2;
    ctx.strokeRect(padL, padT, pw, ph);

    /* 带宽斜线：P = bw(TB/s)*1000(GB/TB) * AI(ops/byte) → GFLOPS? 单位换算：
       bw TB/s = bw*1000 GB/s；P[TFLOPS] = bw*1000 * AI / 1000 = bw * AI （AI=ops/byte，1op≈1FLOP 口径）
       即 P(TFLOPS) = bw(TB/s) × AI(ops/byte)。简洁且量纲自洽（按 1 FLOP/op 教学口径）。 */
    ctx.strokeStyle = C_BW; ctx.lineWidth = 2.4;
    ctx.beginPath();
    var started = false;
    for (var t = X0; t <= X1; t += 0.02) {
      var p = bw * Math.pow(10, t);
      if (p < Math.pow(10, Y0) || p > Math.pow(10, Y1)) { started = false; continue; }
      if (!started) { ctx.moveTo(px(t), pyLog(p)); started = true; }
      else ctx.lineTo(px(t), pyLog(p));
    }
    ctx.stroke();

    /* 算力天花板 */
    if (peak >= Math.pow(10, Y0) && peak <= Math.pow(10, Y1)) {
      ctx.strokeStyle = C_PEAK; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(padL, pyLog(peak)); ctx.lineTo(padL + pw, pyLog(peak)); ctx.stroke();
    }

    /* 脊点 */
    var ridge = peak / bw; // ops/byte
    if (ridge >= Math.pow(10, X0) && ridge <= Math.pow(10, X1)) {
      ctx.strokeStyle = "rgba(245,184,67,.5)"; ctx.lineWidth = 1.4; ctx.setLineDash([5, 4]);
      ctx.beginPath(); ctx.moveTo(px(Math.log10(ridge)), pyLog(peak)); ctx.lineTo(px(Math.log10(ridge)), padT + ph); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = C_PT; ctx.textAlign = "right"; ctx.textBaseline = "bottom";
      ctx.fillText("脊点 AI≈" + fmt(ridge) + " ops/byte", px(Math.log10(ridge)) - 6, pyLog(peak) - 6);
    }

    /* 工作点 */
    var achieved = Math.min(peak, bw * ai);
    var cx = px(aiLog), cy = pyLog(Math.max(achieved, Math.pow(10, Y0)));
    ctx.fillStyle = C_PT;
    ctx.beginPath(); ctx.arc(cx, cy, 6, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#0b1220"; ctx.lineWidth = 2; ctx.stroke();
    /* 竖直虚线到轴 */
    ctx.strokeStyle = "rgba(245,184,67,.45)"; ctx.setLineDash([4, 4]); ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx, padT + ph); ctx.stroke();
    ctx.setLineDash([]);

    /* 线标注 */
    ctx.textAlign = "left"; ctx.textBaseline = "bottom"; ctx.font = "11.5px 'IBM Plex Mono', monospace";
    ctx.fillStyle = C_PEAK;
    if (peak >= Math.pow(10, Y0) && peak <= Math.pow(10, Y1)) ctx.fillText("算力上界 " + fmt(peak) + " TFLOPS", padL + 8, pyLog(peak) - 5);
    ctx.fillStyle = C_BW;
    var bwLabelAI = Math.min(X1, Math.max(X0, Math.log10(peak / bw) - 2));
    if (bw * Math.pow(10, bwLabelAI) <= Math.pow(10, Y1)) {
      ctx.fillText("带宽斜率 " + fmt(bw, 2) + " TB/s", px(bwLabelAI) + 6, pyLog(bw * Math.pow(10, bwLabelAI)) - 5);
    }

    /* 读数 */
    var bound = achieved === peak ? "算力受限（compute-bound）" : "带宽受限（memory-bound）";
    outEl.innerHTML =
      "当前负载：AI = <b>" + (ai < 10 ? ai.toFixed(2) : fmt(ai)) + "</b> ops/byte<br>" +
      "可达上界：<b>" + (achieved < 10 ? achieved.toFixed(2) : fmt(achieved)) + "</b> TFLOPS<br>" +
      "判定：<b>" + bound + "</b><br>" +
      "<span style='color:#64748f'>上界= min(峰值, 带宽×AI)；未计缓存/稀疏/软件效率</span>";
  }

  function applyPreset(name) {
    var p = presets[name];
    if (!p) return;
    peakEl.value = p.peak;
    bwEl.value = p.bw;
    draw();
  }

  presetBar.addEventListener("click", function (e) {
    var btn = e.target.closest("button[data-preset]");
    if (!btn) return;
    presetBar.querySelectorAll("button").forEach(function (b) { b.classList.remove("on"); });
    btn.classList.add("on");
    applyPreset(btn.dataset.preset);
  });

  [peakEl, bwEl, aiEl].forEach(function (el) {
    el.addEventListener("input", function () {
      /* 手动改数字时切到"自定义" */
      if (el !== aiEl) {
        presetBar.querySelectorAll("button").forEach(function (b) {
          b.classList.toggle("on", b.dataset.preset === "custom");
        });
      }
      draw();
    });
  });

  window.addEventListener("resize", draw);
  draw();
})();
