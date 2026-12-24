/* 石窟六馆标签切换 */
(function () {
  "use strict";
  var tabs = document.querySelectorAll(".gtab");
  var panels = document.querySelectorAll(".gpanel");
  if (!tabs.length) return;
  tabs.forEach(function (t) {
    t.addEventListener("click", function () {
      tabs.forEach(function (x) { x.setAttribute("aria-selected", x === t ? "true" : "false"); });
      panels.forEach(function (p) {
        p.classList.toggle("on", p.id === t.getAttribute("data-panel"));
      });
    });
    t.addEventListener("keydown", function (e) {
      var i = Array.prototype.indexOf.call(tabs, t);
      if (e.key === "ArrowRight") { tabs[(i + 1) % tabs.length].focus(); tabs[(i + 1) % tabs.length].click(); e.preventDefault(); }
      if (e.key === "ArrowLeft") { tabs[(i - 1 + tabs.length) % tabs.length].focus(); tabs[(i - 1 + tabs.length) % tabs.length].click(); e.preventDefault(); }
    });
  });
})();
