/* GPU 页 · Scale-up 互连谱系表：行级"口径说明"悬停/点按浮层（第 3 轮新增）
   设计意图：表内四行数字分属不同口径（每 GPU 链路带宽 / 协议与系统级指标 / 平台聚合），
   极易被误读为可横向排名。本组件把"这一行的数字到底是什么口径"做成可发现的提示，
   与表下 tnote 的"不可横向排名"声明互为表里。
   交互：鼠标悬停行首 ⓞ 标记即显；键盘 Tab+Enter/Space 或触屏点按切换；Esc/点击外部关闭。 */
(function () {
  "use strict";
  var table = document.getElementById("ic-table");
  if (!table) return;
  var rows = Array.prototype.slice.call(table.querySelectorAll("tbody tr[data-caliber]"));
  if (!rows.length) return;

  /* 单一浮层复用，避免每行各挂一个 DOM */
  var pop = document.createElement("div");
  pop.className = "ic-pop";
  pop.setAttribute("role", "tooltip");
  pop.hidden = true;
  document.body.appendChild(pop);

  var currentBtn = null;
  var mode = null; /* "hover"=悬停即显即隐；"click"=点按固定（再点/点外部/Esc 关闭） */

  function place(anchor) {
    /* 先显式定位再量尺寸，浮层始终夹在视口内 */
    pop.hidden = false;
    var r = anchor.getBoundingClientRect();
    var pw = pop.offsetWidth, ph = pop.offsetHeight;
    var left = Math.max(8, Math.min(r.left, window.innerWidth - pw - 8));
    var top = r.bottom + 8;
    if (top + ph > window.innerHeight - 8) top = Math.max(8, r.top - ph - 8);
    pop.style.left = (left + window.scrollX) + "px";
    pop.style.top = (top + window.scrollY) + "px";
  }

  function show(btn, m) {
    if (currentBtn && currentBtn !== btn) hide();
    currentBtn = btn;
    mode = m;
    pop.textContent = btn.getAttribute("data-caliber");
    btn.setAttribute("aria-expanded", "true");
    place(btn);
  }

  function hide() {
    if (!currentBtn) return;
    currentBtn.setAttribute("aria-expanded", "false");
    currentBtn = null;
    mode = null;
    pop.hidden = true;
  }

  rows.forEach(function (tr) {
    var th = tr.querySelector("th");
    if (!th) return;
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "ic-cal";
    btn.textContent = "ⓘ 口径";
    btn.setAttribute("data-caliber", tr.getAttribute("data-caliber"));
    btn.setAttribute("aria-expanded", "false");
    btn.setAttribute("aria-label", "查看本行数字的口径说明");
    th.appendChild(btn);

    /* 悬停（桌面）：进入即显、离开即隐；点按/键盘（触屏与无障碍）：切换。
       触屏上 tap 会先触发 mouseenter 再触发 click——若 click 不做模式区分，
       刚被 mouseenter 显示的浮层会被同一次 tap 立即关掉，故用 mode 区分：
       hover 态下收到 click 视为"转为固定显示"，仅 click 态下的再次 click 才关闭 */
    tr.addEventListener("mouseenter", function () { show(btn, "hover"); });
    tr.addEventListener("mouseleave", function () { if (mode === "hover") hide(); });
    btn.addEventListener("click", function (e) {
      e.stopPropagation();
      if (currentBtn === btn && mode === "click") hide(); else show(btn, "click");
    });
    btn.addEventListener("keydown", function (e) {
      if (e.key === "Escape") { hide(); btn.blur(); }
    });
  });

  document.addEventListener("keydown", function (e) { if (e.key === "Escape") hide(); });
  document.addEventListener("click", function (e) {
    if (currentBtn && !e.target.closest(".ic-cal")) hide();
  });
  /* 滚动/窗口变化时收起，避免浮层与表格错位 */
  window.addEventListener("scroll", hide, { passive: true });
  window.addEventListener("resize", hide);
})();
