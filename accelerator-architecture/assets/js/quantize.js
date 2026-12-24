/* NPU 页 · 仿射量化（FP32→INT8）交互演示 */
(function () {
  "use strict";
  var elMin = document.getElementById("q-min");
  var elMax = document.getElementById("q-max");
  var elVal = document.getElementById("q-val");
  var out = document.getElementById("quant-out");
  var markF = document.getElementById("quant-mark-f");
  var markQ = document.getElementById("quant-mark-q");
  if (!elMin || !elMax || !elVal || !out) return;

  function clamp(v, lo, hi) { return Math.min(hi, Math.max(lo, v)); }

  function update() {
    var min = parseFloat(elMin.value);
    var max = parseFloat(elMax.value);
    if (max <= min) { max = min + 0.1; elMax.value = String(max); }
    var v = parseFloat(elVal.value);
    if (isNaN(v)) v = 0;

    var scale = (max - min) / 255;
    var zp = clamp(Math.round(-min / scale - 128), -128, 127);
    var q = clamp(Math.round(v / scale) + zp, -128, 127);
    var vdeq = (q - zp) * scale + min;
    var err = vdeq - v;
    var rel = v !== 0 ? (Math.abs(err / v) * 100).toFixed(2) + "%" : "—";

    document.getElementById("q-min-v").textContent = min.toFixed(1);
    document.getElementById("q-max-v").textContent = max.toFixed(1);

    out.innerHTML =
      "scale = <b>" + scale.toFixed(5) + "</b> · zero_point = <b>" + zp + "</b><br>" +
      "q = clamp(round(v/scale)+zp) = <b>" + q + "</b> （INT8 范围 −128…127）<br>" +
      "反量化 ṽ = (q−zp)×scale+min = <b>" + vdeq.toFixed(4) + "</b><br>" +
      "误差 = <b>" + err.toFixed(4) + "</b>（相对 " + rel + "）";

    // 标记位置：bar 上百分比
    var fPct = clamp((v - min) / (max - min), 0, 1) * 100;
    var qPct = ((q + 128) / 255) * 100;
    markF.style.left = "calc(" + fPct + "% - 1px)";
    markF.setAttribute("data-label", "v=" + v);
    markQ.style.left = "calc(" + qPct + "% - 1px)";
    markQ.setAttribute("data-label", "q=" + q);
    markQ.style.background = "var(--c-npu)";
  }

  [elMin, elMax, elVal].forEach(function (el) {
    el.addEventListener("input", update);
    el.addEventListener("change", update);
  });
  update();
})();
