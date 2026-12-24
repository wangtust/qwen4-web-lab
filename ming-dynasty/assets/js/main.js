/* ==========================================================================
   大明 · 日月山河 —— 交互脚本
   功能：导航吸顶阴影 / 移动端菜单 / 下拉展开 / 滚动入场 / 返回顶部
        / 皇帝筛选 / 选项卡
   ========================================================================== */
(function () {
  "use strict";

  /* ---------- 导航 ---------- */
  var nav = document.querySelector(".nav");
  var toggle = document.querySelector(".nav-toggle");
  var menu = document.querySelector(".nav-menu");

  window.addEventListener("scroll", function () {
    if (nav) nav.classList.toggle("scrolled", window.scrollY > 10);
  }, { passive: true });

  if (toggle && menu) {
    toggle.addEventListener("click", function () {
      var open = menu.classList.toggle("open");
      toggle.classList.toggle("open", open);
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
    });
    // 移动端点击带下拉的按钮时展开子菜单
    menu.querySelectorAll(":scope > li > button").forEach(function (btn) {
      btn.addEventListener("click", function () {
        btn.parentElement.classList.toggle("open");
      });
    });
    // 点击链接后收起移动菜单
    menu.querySelectorAll("a").forEach(function (a) {
      a.addEventListener("click", function () {
        menu.classList.remove("open");
        toggle.classList.remove("open");
      });
    });
  }

  /* ---------- 滚动入场动画 ---------- */
  var revealEls = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) {
          e.target.classList.add("in");
          io.unobserve(e.target);
        }
      });
    }, { threshold: 0.08, rootMargin: "0px 0px -40px 0px" });
    revealEls.forEach(function (el) { io.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add("in"); });
  }

  /* ---------- 返回顶部 ---------- */
  var backtop = document.querySelector(".backtop");
  if (backtop) {
    window.addEventListener("scroll", function () {
      backtop.classList.toggle("show", window.scrollY > 600);
    }, { passive: true });
    backtop.addEventListener("click", function () {
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }

  /* ---------- 页脚年份 ---------- */
  document.querySelectorAll("[data-year]").forEach(function (el) {
    el.textContent = new Date().getFullYear();
  });

  /* ---------- 皇帝筛选 ---------- */
  var filterBtns = document.querySelectorAll(".filter-bar button");
  var emperorCards = document.querySelectorAll(".emperor-card[data-era]");
  if (filterBtns.length && emperorCards.length) {
    filterBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        filterBtns.forEach(function (b) { b.classList.remove("on"); });
        btn.classList.add("on");
        var era = btn.getAttribute("data-filter");
        emperorCards.forEach(function (card) {
          var eras = (card.getAttribute("data-era") || "").split(/\s+/);
          var show = era === "all" || eras.indexOf(era) > -1;
          card.style.display = show ? "" : "none";
        });
      });
    });
  }

  /* ---------- 通用选项卡 ---------- */
  document.querySelectorAll("[data-tabs]").forEach(function (box) {
    var btns = box.querySelectorAll("[data-tab]");
    var panes = box.querySelectorAll("[data-pane]");
    btns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        var key = btn.getAttribute("data-tab");
        btns.forEach(function (b) { b.classList.toggle("on", b === btn); });
        panes.forEach(function (p) {
          p.style.display = p.getAttribute("data-pane") === key ? "" : "none";
        });
      });
    });
  });
})();
