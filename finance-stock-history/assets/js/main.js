/* ============================================================
   main.js — 导航、目录滚动高亮、入场动效、页脚年份
   尊重 prefers-reduced-motion；无外部依赖。
   ============================================================ */
(function () {
  'use strict';

  function ready(fn) {
    if (document.readyState !== 'loading') fn();
    else document.addEventListener('DOMContentLoaded', fn);
  }

  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  ready(function () {
    /* ---- 移动端导航 ---- */
    var toggle = document.querySelector('.nav-toggle');
    var links = document.querySelector('.nav-links');
    if (toggle && links) {
      toggle.addEventListener('click', function () {
        var open = links.classList.toggle('open');
        toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      });
      links.addEventListener('click', function (e) {
        if (e.target.tagName === 'A') {
          links.classList.remove('open');
          toggle.setAttribute('aria-expanded', 'false');
        }
      });
    }

    /* ---- 当前导航高亮 ---- */
    var path = location.pathname.replace(/\/index\.html$/, '/').replace(/\.html$/, '');
    /* 规范化：去 .html 后缀与尾部斜杠；"/index" 与 "/" 视为同一。
       修复（第 3 轮浏览器回归发现）：旧实现只从 location.pathname 去 .html、
       未从链接 pathname 去，norm("/pages/basics.html") ≠ norm("/pages/basics")，
       导致 aria-current 在所有页面都未生效（含首页）。 */
    var norm = function (p) {
      p = p.replace(/\.html$/, '').replace(/\/+$/, '');
      return (p === '' || p === '/index') ? '/' : p;
    };
    document.querySelectorAll('.nav-links a').forEach(function (a) {
      try {
        var ap = new URL(a.href, location.href).pathname;
        if (norm(ap) === norm(path)) {
          a.setAttribute('aria-current', 'page');
        }
      } catch (e) { /* ignore */ }
    });

    /* ---- 目录滚动高亮（TOC scrollspy） ---- */
    var toc = document.querySelector('.toc');
    if (toc) {
      var tocLinks = Array.prototype.slice.call(toc.querySelectorAll('a[href^="#"]'));
      var targets = tocLinks.map(function (a) {
        try { return document.querySelector(a.getAttribute('href')); } catch (e) { return null; }
      });
      var setActive = function (id) {
        tocLinks.forEach(function (a) {
          a.classList.toggle('active', a.getAttribute('href') === '#' + id);
        });
      };
      if ('IntersectionObserver' in window) {
        var visible = {};
        var io = new IntersectionObserver(function (entries) {
          entries.forEach(function (en) { visible[en.target.id] = en.isIntersecting ? en.intersectionRatio : 0; });
          var best = null, bestV = 0;
          targets.forEach(function (t, i) {
            if (t && visible[t.id] > bestV) { bestV = visible[t.id]; best = t.id; }
          });
          if (best) setActive(best);
        }, { rootMargin: '-80px 0px -60% 0px', threshold: [0, .25, .5, 1] });
        targets.forEach(function (t) { if (t) io.observe(t); });
      }
    }

    /* ---- 入场动效（仅一次，尊重 reduced motion） ---- */
    if (!reduceMotion) {
      var hero = document.querySelector('.hero');
      if (hero) hero.classList.add('hero-enter');
      var reveals = document.querySelectorAll('.reveal');
      if (reveals.length && 'IntersectionObserver' in window) {
        var ro = new IntersectionObserver(function (entries, obs) {
          entries.forEach(function (en) {
            if (en.isIntersecting) { en.target.classList.add('in'); obs.unobserve(en.target); }
          });
        }, { rootMargin: '0px 0px -8% 0px', threshold: .05 });
        reveals.forEach(function (r) { ro.observe(r); });
      } else {
        reveals.forEach(function (r) { r.classList.add('in'); });
      }
    } else {
      document.querySelectorAll('.reveal').forEach(function (r) { r.classList.add('in'); });
    }

    /* ---- 页脚年份 ---- */
    document.querySelectorAll('[data-year]').forEach(function (n) { n.textContent = new Date().getFullYear(); });
  });
})();
