/* DPU 页 · 基础设施卸载模拟器（教学模型：负载从主机 CPU 转移到 DPU） */
(function () {
  "use strict";
  var items = [
    { id: "off-net", cost: 4, name: "网络虚拟化" },
    { id: "off-sto", cost: 3, name: "存储卸载" },
    { id: "off-sec", cost: 2, name: "安全与隔离" }
  ];
  var HOST_CAP = 16;
  var DPU_CAP = 16;
  var BIZ = 4; // 业务负载固定
  var state = { "off-net": false, "off-sto": false, "off-sec": false };

  var $ = function (id) { return document.getElementById(id); };

  function fmt(n) { return (Math.round(n * 10) / 10).toFixed(1); }

  function update() {
    var offloaded = 0;
    var names = [];
    items.forEach(function (it) {
      var el = $(it.id);
      if (!el) return;
      var on = state[it.id];
      el.classList.toggle("on", on);
      el.setAttribute("aria-checked", on ? "true" : "false");
      if (on) { offloaded += it.cost; names.push(it.name); }
    });

    var infraLeft = items.reduce(function (s, it) { return s + (state[it.id] ? 0 : it.cost); }, 0);
    var hostTotal = BIZ + infraLeft;

    $("host-biz-v").textContent = fmt(BIZ);
    $("host-biz-bar").style.width = (BIZ / HOST_CAP * 100) + "%";
    $("host-inf-v").textContent = fmt(infraLeft);
    $("host-inf-bar").style.width = (infraLeft / HOST_CAP * 100) + "%";
    $("host-total-v").textContent = fmt(hostTotal) + " / " + HOST_CAP;
    $("host-total-bar").style.width = (hostTotal / HOST_CAP * 100) + "%";
    $("dpu-load-v").textContent = fmt(offloaded) + " / " + DPU_CAP;
    $("dpu-load-bar").style.width = (offloaded / DPU_CAP * 100) + "%";

    var soldBefore = ((HOST_CAP - 9) / HOST_CAP * 100).toFixed(0);
    var soldNow = ((HOST_CAP - hostTotal) / HOST_CAP * 100).toFixed(0);
    var summary = $("dpu-summary");
    if (offloaded === 0) {
      summary.innerHTML =
        "当前为<strong>未卸载</strong>状态：主机 16 个 vCPU 当量中，9 个被基础设施软件占用，仅 4 个可售给业务（" + soldBefore + "%）。点击右侧开关逐项卸载，观察主机负载如何转移——这是 DPU 商业价值的直观模型（数字为教学假设，非实测）。";
    } else {
      summary.innerHTML =
        "已卸载：<strong>" + names.join("、") + "</strong>。主机基础设施开销从 9.0 降至 <strong>" + fmt(infraLeft) + "</strong> vCPU 当量，" +
        "释放约 <strong>" + fmt(offloaded) + "</strong> 个 vCPU 当量给业务；可售算力占比 " + soldBefore + "% → <strong>" + soldNow + "%</strong>。" +
        "对应负载现在运行在 DPU 的流水线/核/DPA 上（" + fmt(offloaded) + " / " + DPU_CAP + " 当量）。教学模型：真实收益取决于包率、流表规模与软件栈。";
    }
  }

  items.forEach(function (it) {
    var el = $(it.id);
    if (!el) return;
    function toggle() { state[it.id] = !state[it.id]; update(); }
    el.addEventListener("click", toggle);
    el.addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggle(); }
    });
  });

  var resetBtn = $("dpu-reset-all");
  if (resetBtn) resetBtn.addEventListener("click", function () {
    items.forEach(function (it) { state[it.id] = false; });
    update();
  });
  var onBtn = $("dpu-on-all");
  if (onBtn) onBtn.addEventListener("click", function () {
    items.forEach(function (it) { state[it.id] = true; });
    update();
  });

  update();
})();
