/* 全站通用交互：导航、灯箱、滚动显现 */
(function () {
  "use strict";

  // 移动端导航
  var toggle = document.querySelector(".nav-toggle");
  var nav = document.querySelector(".nav");
  if (toggle && nav) {
    toggle.addEventListener("click", function () {
      var open = nav.classList.toggle("open");
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
    });
    nav.addEventListener("click", function (e) {
      if (e.target.tagName === "A") { nav.classList.remove("open"); toggle.setAttribute("aria-expanded", "false"); }
    });
  }

  // 灯箱：任何带 data-lb 的 figure/img 可点击放大
  var lb = document.createElement("div");
  lb.className = "lightbox";
  lb.setAttribute("role", "dialog");
  lb.setAttribute("aria-modal", "true");
  lb.setAttribute("aria-label", "图片放大查看");
  lb.innerHTML =
    '<button class="lb-close" type="button">关闭 Esc</button>' +
    '<figure><img alt="" width="1200" height="800"><figcaption></figcaption></figure>';
  document.body.appendChild(lb);
  var lbImg = lb.querySelector("img");
  var lbCap = lb.querySelector("figcaption");

  function openLb(src, cap, alt) {
    lbImg.src = src;
    lbImg.alt = alt || cap || "";
    lbCap.textContent = cap || "";
    lb.classList.add("open");
    document.body.style.overflow = "hidden";
    lb.querySelector(".lb-close").focus();
  }
  function closeLb() {
    lb.classList.remove("open");
    document.body.style.overflow = "";
    lbImg.src = "";
  }
  lb.addEventListener("click", function (e) { if (e.target === lb || e.target.classList.contains("lb-close")) closeLb(); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && lb.classList.contains("open")) closeLb(); });

  document.addEventListener("click", function (e) {
    var fig = e.target.closest("[data-lb]");
    if (!fig) return;
    var img = fig.matches("img") ? fig : fig.querySelector("img");
    if (!img) return;
    var cap = fig.getAttribute("data-lb") || (fig.querySelector("figcaption") ? fig.querySelector("figcaption").textContent : "");
    openLb(img.getAttribute("data-full") || img.src, cap, img.alt);
  });

  // 轻微滚动显现（仅标注 .reveal 的区块，且尊重减少动态偏好）
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!reduce && "IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.style.opacity = 1; en.target.style.transform = "none"; io.unobserve(en.target); }
      });
    }, { rootMargin: "0px 0px -8% 0px" });
    document.querySelectorAll(".reveal").forEach(function (el) {
      el.style.opacity = 0; el.style.transform = "translateY(14px)";
      el.style.transition = "opacity .6s ease, transform .6s ease";
      io.observe(el);
    });
  }
})();
