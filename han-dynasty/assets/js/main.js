/* 全站共用交互：导航、进度条、回顶、滚动浮现 */
(function () {
  "use strict";

  // 移动端导航
  var toggle = document.getElementById("navToggle");
  var nav = document.getElementById("mainNav");
  if (toggle && nav) {
    toggle.addEventListener("click", function () {
      var open = nav.classList.toggle("open");
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
    });
    nav.addEventListener("click", function (e) {
      if (e.target.tagName === "A") {
        nav.classList.remove("open");
        toggle.setAttribute("aria-expanded", "false");
      }
    });
  }

  // 阅读进度 + 回顶
  var bar = document.getElementById("progress");
  var toTop = document.getElementById("toTop");
  function onScroll() {
    var h = document.documentElement;
    var max = h.scrollHeight - h.clientHeight;
    if (bar) bar.style.width = (max > 0 ? (h.scrollTop / max) * 100 : 0) + "%";
    if (toTop) toTop.classList.toggle("show", h.scrollTop > 600);
  }
  document.addEventListener("scroll", onScroll, { passive: true });
  onScroll();
  if (toTop) {
    toTop.addEventListener("click", function () {
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }

  // 滚动浮现（仅在用户未要求减少动效时）
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!reduce && "IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          en.target.classList.add("in");
          io.unobserve(en.target);
        }
      });
    }, { rootMargin: "0px 0px -8% 0px" });
    document.querySelectorAll(".rev").forEach(function (el) { io.observe(el); });
  } else {
    document.querySelectorAll(".rev").forEach(function (el) { el.classList.add("in"); });
  }

  // 当年月日：把数据年份格式化工具挂到全局（供各页脚本使用）
  window.HAN = window.HAN || {};
  window.HAN.fmtYear = function (y) {
    // y 为负表示公元前
    return y < 0 ? "前" + (-y) + "年" : (y === 1 ? "公元1年" : "公元" + y + "年");
  };
})();
