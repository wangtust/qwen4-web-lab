/* ============================================================
   皇清 · 变局三百年 —— 交互脚本
   导航 / 进度条 / 目录高亮 / 年表筛选 / 滚动浮现 / 回到顶部
   ============================================================ */
(function () {
  "use strict";

  /* ---------- 移动端导航 ---------- */
  const navToggle = document.getElementById("navToggle");
  const siteNav = document.getElementById("siteNav");
  if (navToggle && siteNav) {
    navToggle.addEventListener("click", () => {
      siteNav.classList.toggle("open");
      navToggle.setAttribute("aria-expanded", siteNav.classList.contains("open"));
    });
    siteNav.addEventListener("click", (e) => {
      if (e.target.tagName === "A") siteNav.classList.remove("open");
    });
  }

  /* ---------- 阅读进度条 + 回到顶部 ---------- */
  const progressBar = document.getElementById("progressBar");
  const toTop = document.getElementById("toTop");

  /* 系统「减少动态效果」偏好（r6 无障碍）：CSS 侧已关闭过渡/平滑滚动，
     此处将回到顶部的平滑滚动降级为瞬时跳转。 */
  const prefersReducedMotion = window.matchMedia
    ? window.matchMedia("(prefers-reduced-motion: reduce)")
    : { matches: false };

  function onScroll() {
    const top = window.scrollY || document.documentElement.scrollTop;
    const docH = document.documentElement.scrollHeight - window.innerHeight;
    if (progressBar) progressBar.style.width = (docH > 0 ? (top / docH) * 100 : 0) + "%";
    if (toTop) toTop.classList.toggle("show", top > 520);
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();
  if (toTop) toTop.addEventListener("click", () => window.scrollTo({ top: 0, behavior: prefersReducedMotion.matches ? "auto" : "smooth" }));

  /* ---------- 滚动浮现 ---------- */
  const reveals = document.querySelectorAll(".reveal");
  if (prefersReducedMotion.matches) {
    /* reduce 偏好：直接全部置为可见，不注册观察器（CSS 已强制 .reveal 可见，此处双保险） */
    reveals.forEach((el) => el.classList.add("in"));
  } else if (reveals.length && "IntersectionObserver" in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) {
          en.target.classList.add("in");
          io.unobserve(en.target);
        }
      });
    }, { threshold: 0.07 });
    reveals.forEach((el) => io.observe(el));
  } else {
    reveals.forEach((el) => el.classList.add("in"));
  }

  /* ---------- 目录 scrollspy ---------- */
  const tocLinks = Array.from(document.querySelectorAll(".toc a[href^='#']"));
  if (tocLinks.length && "IntersectionObserver" in window) {
    const map = new Map();
    tocLinks.forEach((a) => {
      const id = a.getAttribute("href").slice(1);
      const t = document.getElementById(id);
      if (t) map.set(t, a);
    });
    const spy = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) {
          tocLinks.forEach((a) => a.classList.remove("active"));
          const link = map.get(en.target);
          if (link) link.classList.add("active");
        }
      });
    }, { rootMargin: "-12% 0px -72% 0px" });
    map.forEach((_, el) => spy.observe(el));
  }

  /* ---------- 年表分类筛选 ---------- */
  const tlBtns = document.querySelectorAll(".tl-btn");
  if (tlBtns.length) {
    tlBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        tlBtns.forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        const cat = btn.dataset.filter;
        document.querySelectorAll(".tl-item").forEach((item) => {
          const show = cat === "all" || item.classList.contains("c-" + cat);
          item.classList.toggle("hidden", !show);
        });
        // 时代标题：无可见条目则隐藏
        document.querySelectorAll(".tl-era").forEach((era) => {
          let node = era.nextElementSibling;
          let any = false;
          while (node && !node.classList.contains("tl-era")) {
            if (node.classList.contains("tl-item") && !node.classList.contains("hidden")) { any = true; break; }
            node = node.nextElementSibling;
          }
          era.style.display = any ? "" : "none";
        });
      });
    });
  }

  /* ---------- 当前页导航高亮 ---------- */
  const cur = location.pathname.split("/").pop() || "index.html";
  document.querySelectorAll(".site-nav a").forEach((a) => {
    const href = (a.getAttribute("href") || "").split("/").pop();
    if (href === cur) a.classList.add("active");
  });
})();
