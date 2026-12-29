/* 夏商周专题网站 · 全站交互脚本（原生 JS，无依赖） */
(function () {
  "use strict";

  /* ---------- 页头：滚动阴影 + 移动端导航 ---------- */
  function initHeader() {
    var header = document.querySelector(".site-header");
    var toggle = document.querySelector(".nav-toggle");
    var nav = document.querySelector(".nav");
    if (!header) return;

    var onScroll = function () {
      header.classList.toggle("scrolled", window.scrollY > 8);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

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
  }

  /* ---------- 滚动浮现 ---------- */
  function initReveal() {
    var els = document.querySelectorAll(".reveal");
    if (!els.length) return;
    if (!("IntersectionObserver" in window) ||
        window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      els.forEach(function (el) { el.classList.add("in"); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          en.target.classList.add("in");
          io.unobserve(en.target);
        }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.06 });
    els.forEach(function (el) { io.observe(el); });
  }

  /* ---------- 通用标签页 ---------- */
  function initTabs() {
    document.querySelectorAll("[data-tabs]").forEach(function (box) {
      var btns = box.querySelectorAll("[role=tab]");
      var panels = box.querySelectorAll("[role=tabpanel]");
      function select(btn) {
        btns.forEach(function (b) {
          var on = b === btn;
          b.setAttribute("aria-selected", on ? "true" : "false");
          b.tabIndex = on ? 0 : -1;
        });
        panels.forEach(function (p) {
          p.hidden = p.id !== btn.getAttribute("aria-controls");
        });
      }
      btns.forEach(function (b, i) {
        b.tabIndex = i === 0 ? 0 : -1;
        b.addEventListener("click", function () { select(b); });
        b.addEventListener("keydown", function (e) {
          var d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
          if (!d) return;
          e.preventDefault();
          var next = btns[(i + d + btns.length) % btns.length];
          next.focus();
          select(next);
        });
      });
    });
  }

  /* ---------- 详情抽屉 ---------- */
  var drawerEl = null, backdropEl = null, lastFocus = null;

  function ensureDrawer() {
    if (drawerEl) return;
    backdropEl = document.createElement("div");
    backdropEl.className = "drawer-backdrop";
    drawerEl = document.createElement("aside");
    drawerEl.className = "drawer";
    drawerEl.setAttribute("role", "dialog");
    drawerEl.setAttribute("aria-modal", "true");
    drawerEl.setAttribute("aria-label", "详情");
    drawerEl.innerHTML =
      '<button class="drawer-close" type="button" aria-label="关闭">✕</button>' +
      '<div class="drawer-content"></div>';
    document.body.appendChild(backdropEl);
    document.body.appendChild(drawerEl);
    backdropEl.addEventListener("click", closeDrawer);
    drawerEl.querySelector(".drawer-close").addEventListener("click", closeDrawer);
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && drawerEl.classList.contains("open")) closeDrawer();
    });
  }

  function openDrawer(html) {
    ensureDrawer();
    lastFocus = document.activeElement;
    drawerEl.querySelector(".drawer-content").innerHTML = html;
    backdropEl.classList.add("open");
    drawerEl.classList.add("open");
    document.body.style.overflow = "hidden";
    drawerEl.querySelector(".drawer-close").focus();
  }

  function closeDrawer() {
    if (!drawerEl) return;
    backdropEl.classList.remove("open");
    drawerEl.classList.remove("open");
    document.body.style.overflow = "";
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  /* ---------- 英雄区：骨面占卜演示（仅首页） ---------- */
  function initHeroDivination() {
    var hero = document.querySelector(".hero");
    var boneBox = document.querySelector(".hero-bone-box");
    if (!hero || !boneBox) return;

    requestAnimationFrame(function () { hero.classList.add("ready"); });

    var verdicts = [
      "「贞：旬亡祸。」——占曰：吉。",
      "「贞：旬亡祸。」——占曰：弘吉。",
      "「妇好娩嘉？」——占曰：其惟丁娩，吉。",
      "「登妇好三千，登旅万。」——贞问万三千之征。",
      "「妇好弗其疾？」——问后之安否。"
    ];
    var out = boneBox.querySelector(".bone-verdict");
    if (!out) return;

    boneBox.addEventListener("click", function () {
      /* 重放裂纹动画 */
      hero.classList.remove("ready");
      void hero.offsetWidth;
      hero.classList.add("ready");
      out.textContent = verdicts[Math.floor(Math.random() * verdicts.length)];
      out.classList.add("show");
    });
  }

  document.addEventListener("DOMContentLoaded", function () {
    initHeader();
    initReveal();
    initTabs();
    initHeroDivination();
  });

  window.XSZ = { openDrawer: openDrawer, closeDrawer: closeDrawer };
})();
