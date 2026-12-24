/* 全站共享交互：移动端导航、章节锚点高亮、滚动显现 */
(function () {
  "use strict";

  /* ---- 移动端抽屉导航 ---- */
  var menuBtn = document.querySelector(".menu-btn");
  var scrim = document.querySelector(".scrim");

  function closeNav() {
    document.body.classList.remove("nav-open");
    if (menuBtn) menuBtn.setAttribute("aria-expanded", "false");
  }

  if (menuBtn) {
    menuBtn.addEventListener("click", function () {
      var open = document.body.classList.toggle("nav-open");
      menuBtn.setAttribute("aria-expanded", open ? "true" : "false");
    });
  }
  if (scrim) scrim.addEventListener("click", closeNav);
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") closeNav();
  });
  // 点击侧边导航链接后（移动端）自动收起
  document.querySelectorAll(".sidebar .nav-link").forEach(function (a) {
    a.addEventListener("click", closeNav);
  });

  /* ---- 章节锚点胶囊：滚动高亮 ---- */
  var sectionNav = document.querySelector(".section-nav");
  if (sectionNav) {
    var links = Array.prototype.slice.call(sectionNav.querySelectorAll("a[href^='#']"));
    var map = {};
    var targets = [];
    links.forEach(function (a) {
      var id = a.getAttribute("href").slice(1);
      var el = document.getElementById(id);
      if (el) {
        map[id] = a;
        targets.push(el);
      }
    });

    if ("IntersectionObserver" in window && targets.length) {
      var current = null;
      var io = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (en) {
            if (en.isIntersecting) current = en.target.id;
          });
          if (current && map[current]) {
            links.forEach(function (a) { a.classList.remove("active"); });
            map[current].classList.add("active");
            // 让激活的胶囊保持在视野内
            var pill = map[current];
            var navRect = sectionNav.getBoundingClientRect();
            var pillRect = pill.getBoundingClientRect();
            if (pillRect.left < navRect.left || pillRect.right > navRect.right) {
              pill.scrollIntoView({ block: "nearest", inline: "center", behavior: "smooth" });
            }
          }
        },
        { rootMargin: "-15% 0px -70% 0px", threshold: 0 }
      );
      targets.forEach(function (el) { io.observe(el); });
    }
  }

  /* ---- 滚动显现（尊重减少动效偏好） ---- */
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var revealEls = document.querySelectorAll(".reveal");
  if (!reduce && "IntersectionObserver" in window && revealEls.length) {
    var io2 = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) {
            en.target.classList.add("in");
            io2.unobserve(en.target);
          }
        });
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.05 }
    );
    revealEls.forEach(function (el) { io2.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add("in"); });
  }

  /* ---- 页内来源角标：点击滚动到来源框 ---- */
  document.querySelectorAll("a.src[href^='#']").forEach(function (a) {
    a.addEventListener("click", function () {
      var t = document.querySelector(a.getAttribute("href"));
      if (t) {
        t.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "center" });
      }
    });
  });
})();
