/* 三国史乘 · 共享交互：导航、进度条、scrollspy、滚动浮现、返回顶部 */
(function () {
  "use strict";

  /* 势力名对照 */
  window.FACTION = {
    han: "汉室", wei: "曹魏", shu: "蜀汉", wu: "孙吴",
    jin: "司马晋", qun: "群雄", liang: "董卓集团", yao: "黄巾军",
    yuan: "袁绍集团", biao: "刘表", lu: "吕布", zhang: "张鲁",
    gongsun: "公孙氏", ma: "马腾韩遂", wuhuan: "乌桓", shanyue: "山越",
    dong: "董卓", sun: "孙氏"
  };

  function ready(fn) {
    if (document.readyState !== "loading") fn();
    else document.addEventListener("DOMContentLoaded", fn);
  }

  ready(function () {
    /* 移动端导航 */
    var toggle = document.querySelector(".nav-toggle");
    var nav = document.querySelector(".mainnav");
    if (toggle && nav) {
      toggle.addEventListener("click", function () {
        var open = nav.classList.toggle("open");
        toggle.setAttribute("aria-expanded", open ? "true" : "false");
        toggle.textContent = open ? "收起 ✕" : "目录 ☰";
      });
      nav.addEventListener("click", function (e) {
        if (e.target.tagName === "A") { nav.classList.remove("open"); }
      });
    }

    /* 阅读进度条 */
    var prog = document.getElementById("progress");
    var toTop = document.getElementById("toTop");
    function onScroll() {
      var h = document.documentElement;
      var max = h.scrollHeight - h.clientHeight;
      if (prog) prog.style.width = (max > 0 ? (h.scrollTop / max) * 100 : 0) + "%";
      if (toTop) toTop.classList.toggle("show", h.scrollTop > 700);
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    if (toTop) toTop.addEventListener("click", function () {
      window.scrollTo({ top: 0, behavior: "smooth" });
    });

    /* 滚动浮现（带兜底：0.9s 后未触发者直接显现） */
    var reveals = document.querySelectorAll(".reveal");
    if ("IntersectionObserver" in window && reveals.length) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); }
        });
      }, { rootMargin: "0px 0px -6% 0px", threshold: 0.05 });
      reveals.forEach(function (r) { io.observe(r); });
      setTimeout(function () {
        reveals.forEach(function (r) { r.classList.add("in"); });
      }, 900);
    } else {
      reveals.forEach(function (r) { r.classList.add("in"); });
    }

    /* scrollspy：页内目录 */
    var spyLinks = document.querySelectorAll("[data-spy] a[href^='#']");
    if (spyLinks.length && "IntersectionObserver" in window) {
      var map = {};
      spyLinks.forEach(function (a) {
        var id = a.getAttribute("href").slice(1);
        var sec = document.getElementById(id);
        if (sec) map[id] = a;
      });
      var so = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          var a = map[en.target.id];
          if (!a) return;
          if (en.isIntersecting) {
            spyLinks.forEach(function (x) { x.style.color = ""; x.style.borderLeftColor = ""; });
            a.style.color = "var(--cinnabar)"; a.style.borderLeftColor = "var(--cinnabar)";
          }
        });
      }, { rootMargin: "-20% 0px -65% 0px" });
      Object.keys(map).forEach(function (id) { so.observe(document.getElementById(id)); });
    }
  });

  /* 小工具 */
  window.$ = function (sel, root) { return (root || document).querySelector(sel); };
  window.$$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
  window.el = function (tag, attrs, children) {
    var n = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      if (k === "class") n.className = attrs[k];
      else if (k === "html") n.innerHTML = attrs[k];
      else if (k === "text") n.textContent = attrs[k];
      else n.setAttribute(k, attrs[k]);
    });
    if (children) children.forEach(function (c) { n.appendChild(c); });
    return n;
  };
  window.esc = function (s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  };
})();
