/* ============================================================
   梦回大唐 · 交互脚本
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
      if (e.target.tagName === "A") {
        siteNav.classList.remove("open");
        navToggle.setAttribute("aria-expanded", "false");
      }
    });
    document.addEventListener("click", (e) => {
      if (!siteNav.contains(e.target) && !navToggle.contains(e.target)) {
        siteNav.classList.remove("open");
        navToggle.setAttribute("aria-expanded", "false");
      }
    });
  }

  /* ---------- 阅读进度条 & 回到顶部 ---------- */
  const progressBar = document.getElementById("progressBar");
  const toTop = document.getElementById("toTop");

  function onScroll() {
    const scrollTop = window.scrollY || document.documentElement.scrollTop;
    const docH = document.documentElement.scrollHeight - window.innerHeight;
    if (progressBar) {
      progressBar.style.width = (docH > 0 ? (scrollTop / docH) * 100 : 0) + "%";
    }
    if (toTop) toTop.classList.toggle("show", scrollTop > 520);
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  if (toTop) {
    toTop.addEventListener("click", () =>
      window.scrollTo({ top: 0, behavior: "smooth" })
    );
  }

  /* ---------- 滚动浮现动画 ---------- */
  const reveals = document.querySelectorAll(".reveal");
  if (reveals.length && "IntersectionObserver" in window) {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((en) => {
          if (en.isIntersecting) {
            en.target.classList.add("in");
            io.unobserve(en.target);
          }
        });
      },
      { threshold: 0.08 }
    );
    reveals.forEach((el) => io.observe(el));
  } else {
    reveals.forEach((el) => el.classList.add("in"));
  }

  /* ---------- 目录高亮（scrollspy） ---------- */
  const tocLinks = Array.from(document.querySelectorAll(".toc a[href^='#']"));
  if (tocLinks.length && "IntersectionObserver" in window) {
    const map = new Map();
    tocLinks.forEach((a) => {
      const id = a.getAttribute("href").slice(1);
      const target = document.getElementById(id);
      if (target) map.set(target, a);
    });
    const spy = new IntersectionObserver(
      (entries) => {
        entries.forEach((en) => {
          if (en.isIntersecting) {
            tocLinks.forEach((a) => a.classList.remove("active"));
            const link = map.get(en.target);
            if (link) link.classList.add("active");
          }
        });
      },
      { rootMargin: "-15% 0px -70% 0px" }
    );
    map.forEach((_, el) => spy.observe(el));
  }

  /* ---------- 年表筛选 ---------- */
  const tlBtns = document.querySelectorAll(".tl-btn[data-filter]");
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
        // 隐藏没有可见条目的时代标题
        document.querySelectorAll(".tl-era").forEach((era) => {
          let node = era.nextElementSibling;
          let any = false;
          while (node && !node.classList.contains("tl-era")) {
            if (node.classList.contains("tl-item") && !node.classList.contains("hidden")) {
              any = true;
              break;
            }
            node = node.nextElementSibling;
          }
          era.style.display = any ? "" : "none";
          if (node && node.classList.contains("tl-list")) {
            node.style.display = any ? "" : "none";
          }
        });
      });
    });
  }

  /* ---------- 跨页锚点：打开并高亮目标事件 ---------- */
  function openHashTarget() {
    const h = location.hash.slice(1);
    if (!h || !h.startsWith("ev-")) return;
    const el = document.getElementById(h);
    if (!el || el.tagName !== "DETAILS") return;
    el.open = true;
    el.scrollIntoView({ block: "center", behavior: "smooth" });
    el.classList.remove("flash");
    void el.offsetWidth;
    el.classList.add("flash");
    setTimeout(() => el.classList.remove("flash"), 2400);
  }
  if (document.querySelector("details.tl-item")) {
    openHashTarget();
    window.addEventListener("hashchange", openHashTarget);
  }

  /* ---------- 年表全部展开/收起 ---------- */
  const expandAll = document.getElementById("expandAll");
  const collapseAll = document.getElementById("collapseAll");
  if (expandAll && collapseAll) {
    expandAll.addEventListener("click", () => {
      document.querySelectorAll("details.tl-item").forEach((d) => (d.open = true));
    });
    collapseAll.addEventListener("click", () => {
      document.querySelectorAll("details.tl-item").forEach((d) => (d.open = false));
    });
  }

  /* ---------- 当前导航高亮 ---------- */
  const path = location.pathname.split("/").pop() || "index.html";
  document.querySelectorAll(".site-nav a").forEach((a) => {
    const href = (a.getAttribute("href") || "").split("/").pop();
    if (href === path) a.classList.add("active");
  });
})();
