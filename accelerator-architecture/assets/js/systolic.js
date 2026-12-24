/* TPU 页 · 4×4 脉动阵列矩阵-向量乘演示（权重驻留，教学模型） */
(function () {
  "use strict";
  var grid = document.getElementById("sys-grid");
  var readout = document.getElementById("sys-readout");
  if (!grid || !readout) return;

  var x = [1, 2, 0, 3];
  var W = [
    [1, 2, 0, 1],
    [2, 1, 1, 0],
    [0, 1, 2, 1],
    [1, 0, 1, 2]
  ];
  var N = 4;
  var acc = [0, 0, 0, 0];
  var stepIdx = -1; // -1 未开始；0..3 第 k 拍；4 读出
  var timer = null;

  /* --- 构建网格：行0=输入徽章，行1-4=PE，行5=输出 --- */
  var cells = [];
  function mk(cls, html) {
    var d = document.createElement("div");
    d.className = cls;
    d.innerHTML = html;
    grid.appendChild(d);
    return d;
  }
  mk("pe head", "W·x");
  var xbadges = [];
  for (var k = 0; k < N; k++) xbadges.push(mk("pe head", "x<sub>" + k + "</sub>=" + x[k]));
  var pes = [];
  for (var j = 0; j < N; j++) {
    mk("pe head", "行 " + j);
    var row = [];
    for (var k2 = 0; k2 < N; k2++) {
      row.push(mk("pe", '<span class="pe-v">w=' + W[j][k2] + '</span><span class="acc">Σ0</span>'));
    }
    pes.push(row);
  }
  mk("pe out-cell", "y =");
  var ybadges = [];
  for (var j2 = 0; j2 < N; j2++) ybadges.push(mk("pe out-cell", "—"));

  function clearFire() {
    for (var j = 0; j < N; j++)
      for (var k = 0; k < N; k++) pes[j][k].classList.remove("fire");
    xbadges.forEach(function (b) { b.classList.remove("fire"); });
  }

  function setAccs() {
    for (var j = 0; j < N; j++) {
      for (var k = 0; k < N; k++) {
        var a = pes[j][k].querySelector(".acc");
        if (a) a.textContent = "Σ" + acc[j];
      }
    }
  }

  function render() {
    clearFire();
    setAccs();
    if (stepIdx < 0) {
      readout.innerHTML = "点击「播放」开始。示例：x = [1, 2, 0, 3]，W 为 4×4 小整数矩阵。每拍注入一列 xₖ，PE 内权重不变，行部分和逐拍累加。";
      return;
    }
    if (stepIdx <= 3) {
      var k = stepIdx;
      pes.forEach(function (row) { row[k].classList.add("fire"); });
      xbadges[k].classList.add("fire");
      var lines = ["<b>第 " + k + " 拍：</b>注入 x" + subscript(k) + " = " + x[k] + "（第 " + k + " 列）"];
      for (var j = 0; j < N; j++) {
        lines.push("行 " + j + "：Σ = " + acc[j] + "（+" + W[j][k] + "×" + x[k] + "）");
      }
      readout.innerHTML = lines.join("<br>");
    } else {
      var out = ["<b>读出：</b>y = W·x = [" + acc.join(", ") + "]"];
      out.push("4 拍完成 16 次乘加 + 12 次累加，全程未访问主存——数据在阵列内「脉动」。");
      readout.innerHTML = out.join("<br>");
      ybadges.forEach(function (b, j) { b.innerHTML = "y" + subscript(j) + "=" + acc[j]; });
    }
  }

  function subscript(n) {
    return ["₀", "₁", "₂", "₃"][n] || String(n);
  }

  function advance() {
    if (stepIdx === 3) {
      // 完成最后一拍 -> 进入读出
      stepIdx = 4;
      render();
      stop();
      return true;
    }
    var k = stepIdx + 1;
    if (k > 3) { stepIdx = 4; render(); stop(); return true; }
    // 先应用第 k 拍
    for (var j = 0; j < N; j++) acc[j] += W[j][k] * x[k];
    stepIdx = k;
    render();
    return false;
  }

  function stop() {
    if (timer) { clearInterval(timer); timer = null; }
    var btn = document.getElementById("sys-play");
    if (btn) btn.textContent = "▶ 播放";
  }

  function play() {
    if (timer) { stop(); return; }
    if (stepIdx >= 4) reset();
    var btn = document.getElementById("sys-play");
    btn.textContent = "⏸ 暂停";
    timer = setInterval(function () { advance(); }, 950);
  }

  function reset() {
    stop();
    acc = [0, 0, 0, 0];
    stepIdx = -1;
    ybadges.forEach(function (b) { b.innerHTML = "—"; });
    render();
  }

  document.getElementById("sys-play").addEventListener("click", play);
  document.getElementById("sys-step").addEventListener("click", function () {
    stop();
    if (stepIdx >= 4) reset();
    if (stepIdx === -1) {
      // 第一步：先注入再渲染
      for (var j = 0; j < N; j++) acc[j] += W[j][0] * x[0];
      stepIdx = 0;
      render();
    } else {
      advance();
    }
  });
  document.getElementById("sys-reset").addEventListener("click", reset);

  render();
})();
