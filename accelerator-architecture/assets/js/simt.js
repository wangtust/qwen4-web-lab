/* GPU 页 · SIMD vs SIMT 分支分歧演示（教学简化模型） */
(function () {
  "use strict";
  var lanesA = document.getElementById("lanes-a");
  var lanesB = document.getElementById("lanes-b");
  var logEl = document.getElementById("simt-log");
  if (!lanesA || !lanesB || !logEl) return;

  var N = 8;
  var lanes = [];
  for (var i = 0; i < N; i++) {
    var d = document.createElement("div");
    d.className = "lane";
    d.textContent = "T" + i;
    (i < 4 ? lanesA : lanesB).appendChild(d);
    lanes.push(d);
  }

  var mode = "uniform"; // uniform | diverge
  var stepIdx = -1;
  var timer = null;

  function stepsFor(m) {
    if (m === "uniform") {
      return [
        {
          log: "<b>kernel：</b>if (tid &lt; 8) { 路径A() } else { 路径B() } —— 本 warp 8 个线程 tid 均 &lt; 8，条件一致。",
          lanes: lanes.map(function (_, i) { return { s: "wait", t: "T" + i }; })
        },
        {
          log: "<b>第 1 趟：</b>整个 warp 走同一路径 A，8 条 lane 全部激活 —— SIMD 利用率 100%，一趟完成。",
          lanes: lanes.map(function (_, i) { return { s: "active", t: "A" }; })
        },
        {
          log: "<b>汇聚点：</b>warp 在 reconvergence point 汇合，继续后续统一代码。总耗时 = 1 趟。",
          lanes: lanes.map(function (_, i) { return { s: "done", t: "✓" }; })
        }
      ];
    }
    return [
      {
        log: "<b>kernel：</b>if (tid &lt; 4) { 路径A() } else { 路径B() } —— T0~T3 条件为真，T4~T7 为假，warp 内出现<b>分支分歧</b>。",
        lanes: [
          { s: "wait", t: "真" }, { s: "wait", t: "真" }, { s: "wait", t: "真" }, { s: "wait", t: "真" },
          { s: "wait", t: "假" }, { s: "wait", t: "假" }, { s: "wait", t: "假" }, { s: "wait", t: "假" }
        ]
      },
      {
        log: "<b>第 1 趟（掩码 A）：</b>硬件用活动掩码只放行 T0~T3 执行路径 A；T4~T7 被掩码停等（不执行、不写回）。",
        lanes: [
          { s: "active", t: "A" }, { s: "active", t: "A" }, { s: "active", t: "A" }, { s: "active", t: "A" },
          { s: "idle", t: "掩码" }, { s: "idle", t: "掩码" }, { s: "idle", t: "掩码" }, { s: "idle", t: "掩码" }
        ]
      },
      {
        log: "<b>第 2 趟（掩码 B）：</b>切换掩码，T4~T7 执行路径 B；T0~T3 已完成并在汇聚点等待。同一时刻仍只有一半 lane 在做有用功。",
        lanes: [
          { s: "done", t: "✓" }, { s: "done", t: "✓" }, { s: "done", t: "✓" }, { s: "done", t: "✓" },
          { s: "diverged", t: "B" }, { s: "diverged", t: "B" }, { s: "diverged", t: "B" }, { s: "diverged", t: "B" }
        ]
      },
      {
        log: "<b>汇聚：</b>两条路径先后串行通过，warp 重新汇合。总耗时 = 2 趟 —— 这就是「分歧惩罚」；调优原则：让同一 warp 的线程尽量走同一路径。",
        lanes: lanes.map(function (_, i) { return { s: "done", t: "✓" }; })
      }
    ];
  }

  function render() {
    var steps = stepsFor(mode);
    if (stepIdx < 0) {
      lanes.forEach(function (el, i) {
        el.className = "lane";
        el.textContent = "T" + i;
      });
      logEl.innerHTML =
        mode === "uniform"
          ? "场景：条件对全 warp 一致。点击「播放」观察 SIMT 锁步执行。"
          : "场景：warp 内条件分裂（T0~T3 真 / T4~T7 假）。点击「播放」观察掩码与串行化。";
      return;
    }
    var st = steps[Math.min(stepIdx, steps.length - 1)];
    st.lanes.forEach(function (l, i) {
      var el = lanes[i];
      el.className = "lane" + (l.s === "wait" ? "" : " " + l.s);
      el.textContent = l.t;
    });
    logEl.innerHTML = st.log;
  }

  function stop() {
    if (timer) { clearInterval(timer); timer = null; }
    var play = document.getElementById("simt-play");
    if (play) play.textContent = "▶ 播放";
  }

  function play() {
    if (timer) { stop(); return; }
    var steps = stepsFor(mode);
    var btn = document.getElementById("simt-play");
    if (stepIdx >= steps.length - 1) stepIdx = -1;
    btn.textContent = "⏸ 暂停";
    timer = setInterval(function () {
      if (stepIdx >= steps.length - 1) { stop(); return; }
      stepIdx++;
      render();
    }, 1400);
  }

  function setMode(m) {
    mode = m;
    stepIdx = -1;
    stop();
    document.getElementById("simt-uniform").classList.toggle("on", m === "uniform");
    document.getElementById("simt-diverge").classList.toggle("on", m === "diverge");
    render();
  }

  document.getElementById("simt-uniform").addEventListener("click", function () { setMode("uniform"); });
  document.getElementById("simt-diverge").addEventListener("click", function () { setMode("diverge"); });
  document.getElementById("simt-play").addEventListener("click", play);
  document.getElementById("simt-step").addEventListener("click", function () {
    stop();
    var steps = stepsFor(mode);
    stepIdx = Math.min(stepIdx + 1, steps.length - 1);
    render();
  });
  document.getElementById("simt-reset").addEventListener("click", function () {
    stop();
    stepIdx = -1;
    render();
  });

  render();
})();
