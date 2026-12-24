/* ============================================================
   timeline.js — 可筛选大事件时间轴（数据驱动 data/events.json）
   类型 / 区域 双维筛选（AND），计数显示，键盘可达。
   ============================================================ */
(function () {
  'use strict';

  function ready(fn) {
    if (document.readyState !== 'loading') fn();
    else document.addEventListener('DOMContentLoaded', fn);
  }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  ready(function () {
    var container = document.getElementById('event-timeline');
    if (!container) return;

    var typeWrap = document.getElementById('filter-types');
    var regionWrap = document.getElementById('filter-regions');
    var countEl = document.getElementById('filter-count');

    var state = { type: 'all', region: 'all' };
    var data = null;

    function card(ev) {
      var inst = (ev.types || []).indexOf('制度变迁') >= 0;
      var a = document.createElement('a');
      a.className = 'event-card reveal' + (inst ? ' institution' : '');
      a.href = ev.detail;
      var tags = (ev.types || []).map(function (t) { return '<span class="tag type">' + esc(t) + '</span>'; }).join('');
      tags += '<span class="tag region">' + esc(ev.region) + '</span>';
      a.innerHTML =
        '<div class="ec-year">' + esc(ev.yearLabel) + '</div>' +
        '<h3>' + esc(ev.title) + '</h3>' +
        '<p class="ec-sub">' + esc(ev.subtitle) + '</p>' +
        '<div class="ec-tags">' + tags + '</div>' +
        '<p class="ec-sub" style="font-size:.82rem;color:var(--ink-faint)">' + esc(ev.magnitude) + '</p>';
      return a;
    }

    function apply() {
      var list = (data.events || []).filter(function (ev) {
        var okType = state.type === 'all' || (ev.types || []).indexOf(state.type) >= 0;
        var okRegion = state.region === 'all' || ev.region === state.region;
        return okType && okRegion;
      });
      // 按年份升序
      list.sort(function (a, b) { return a.year - b.year; });
      container.innerHTML = '';
      if (!list.length) {
        container.innerHTML = '<p class="muted">没有符合当前筛选条件的事件。请调整类型或区域。</p>';
      } else {
        list.forEach(function (ev) { container.appendChild(card(ev)); });
        // 重新绑定 reveal
        if (window.IntersectionObserver && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
          container.querySelectorAll('.reveal').forEach(function (r) {
            var io = new IntersectionObserver(function (es, obs) {
              es.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('in'); obs.unobserve(en.target); } });
            }, { threshold: .05 });
            io.observe(r);
          });
        } else {
          container.querySelectorAll('.reveal').forEach(function (r) { r.classList.add('in'); });
        }
      }
      if (countEl) countEl.textContent = '共 ' + list.length + ' 件';
    }

    function chip(label, value, group) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'chip';
      b.textContent = label;
      b.setAttribute('aria-pressed', state[group] === value ? 'true' : 'false');
      b.addEventListener('click', function () {
        state[group] = value;
        var wrap = group === 'type' ? typeWrap : regionWrap;
        wrap.querySelectorAll('.chip').forEach(function (c) { c.setAttribute('aria-pressed', 'false'); });
        b.setAttribute('aria-pressed', 'true');
        apply();
      });
      return b;
    }

    function buildFilters() {
      if (typeWrap) {
        typeWrap.innerHTML = '<span class="filter-label">类型</span>';
        typeWrap.appendChild(chip('全部', 'all', 'type'));
        (data.types || []).forEach(function (t) { typeWrap.appendChild(chip(t, t, 'type')); });
      }
      if (regionWrap) {
        regionWrap.innerHTML = '<span class="filter-label">区域</span>';
        regionWrap.appendChild(chip('全部', 'all', 'region'));
        (data.regions || []).forEach(function (r) { regionWrap.appendChild(chip(r, r, 'region')); });
      }
    }

    fetch(container.dataset.src || 'data/events.json', { cache: 'no-cache' })
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(function (json) { data = json; buildFilters(); apply(); })
      .catch(function (err) {
        container.innerHTML = '<p class="muted">时间轴数据加载失败（' + esc(err.message) + '）。请通过本地 HTTP 服务访问本站（见 README），而非直接双击打开文件。</p>';
      });
  });
})();
