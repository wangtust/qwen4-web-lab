/*!
 * gallery.js —— 《世界人的一天》图像馆
 *
 * 用法：在页面中以普通 <script src="js/gallery.js"></script> 加载，file:// 下可直接使用。
 *
 * 依赖主进程提供的全局：
 *   - window.STORIES   文章数据（字段 id/title/place/period/summary/sections/events/quiz/sources/group/images）
 *   - esc(s)           HTML 转义
 *   - go(route)        路由跳转（read/<id>、gallery、timeline、saved、home）
 *   - openImage(src)   打开大图
 *
 * 暴露：
 *   - window.renderGallery()   返回图像馆页面的 HTML 字符串（主进程插入路由容器）
 *   - window.galleryRefresh()  按当前筛选状态就地刷新已插入的图像馆 DOM
 *   - window.gallerySetGroup / gallerySetType / galleryReset /
 *     galleryOpenImage / galleryOpenStory   供 HTML 内联事件调用的处理函数
 *
 * 本文件不写样式；类名约定：
 *   .gallery-page .gallery-head .gallery-title .gallery-sub .gallery-body
 *   .gallery-filters .gallery-filter-row .gallery-filter-name .gallery-chips
 *   .gallery-chip(.is-active/.is-disabled) .gallery-chip-count .gallery-reset
 *   .gallery-count
 *   .gallery-grid .gallery-item .gallery-thumb .gallery-meta .gallery-caption
 *   .gallery-source .gallery-type .gallery-credit .gallery-links .gallery-tag
 *   .gallery-story-link .gallery-img-error
 *   .gallery-empty .gallery-empty-title .gallery-empty-sub
 */
(function () {
  'use strict';

  var ALL = '';            // “全部”筛选值
  var NO_GROUP = '未分组';  // 文章缺少 group 时的兜底

  // ---------- 内部状态 ----------
  var state = { group: ALL, type: ALL }; // 当前筛选条件
  var gItems = [];  // 摊平后的图片条目：{idx,src,caption,credit,group,type,storyIdx}
  var gGroups = []; // 专题列表（按文章顺序去重）
  var gTypes = [];  // 图片类型列表（按出现顺序去重）

  function stories() {
    var s = window.STORIES;
    return (s && typeof s.length === 'number') ? s : [];
  }

  // ---------- 转义 ----------
  // 优先使用全局 esc；缺失或异常时退回本地实现，保证不炸页面。
  function e(v) {
    var s = (v === null || v === undefined) ? '' : String(v);
    if (typeof window.esc === 'function') {
      try { return window.esc(s); } catch (err) { /* 落到下方兜底 */ }
    }
    return s.replace(/&/g, '&amp;').replace(/</g, '&lt;')
            .replace(/>/g, '&gt;').replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
  }

  // 属性值：在 e() 基础上再补一次引号转义，双保险。
  function attr(v) {
    return e(v).replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  // ---------- 图片类型推断 ----------
  // 数据里没有显式类型时，先按 文件名+图注 的关键词归类，再退回文件扩展名。
  var TYPE_RULES = [
    ['地图', /地图|舆图|map/i],
    ['插画', /插画|插图|手绘|漫画|白描|线描|illustration|drawing|sketch/i],
    ['照片', /照片|摄影|实拍|photo/i],
    ['档案', /档案|手稿|手札|书信|文献|文书|笔记|复制件|拓片|archive|manuscript|document|letter/i],
    ['图表', /图表|图解|示意|统计|分布|chart|diagram|graph/i],
    ['封面', /封面|cover/i]
  ];

  function imageType(img) {
    var explicit = img.type || img.kind || img.category;
    if (explicit) {
      var t = String(explicit).replace(/^\s+|\s+$/g, '');
      if (t) return t;
    }
    var hay = (img.src || '') + ' ' + (img.caption || '');
    for (var i = 0; i < TYPE_RULES.length; i++) {
      if (TYPE_RULES[i][1].test(hay)) return TYPE_RULES[i][0];
    }
    var m = /\.([a-z0-9]+)(?:[?#]|$)/i.exec(img.src || '');
    if (m) return m[1].toUpperCase();
    return '其他';
  }

  // ---------- 数据收集与筛选 ----------
  function collect() {
    gItems = [];
    gGroups = [];
    gTypes = [];
    var sts = stories();
    for (var si = 0; si < sts.length; si++) {
      var st = sts[si] || {};
      var imgs = (st.images && typeof st.images.length === 'number') ? st.images : [];
      var g = (st.group === null || st.group === undefined || st.group === '') ? NO_GROUP : String(st.group);
      for (var ii = 0; ii < imgs.length; ii++) {
        var im = imgs[ii];
        if (!im || !im.src) continue;
        gItems.push({
          idx: gItems.length,
          src: String(im.src),
          caption: im.caption ? String(im.caption) : '',
          credit: im.credit ? String(im.credit) : '',
          group: g,
          type: imageType(im),
          storyIdx: si
        });
        if (gGroups.indexOf(g) === -1) gGroups.push(g);
        var ty = gItems[gItems.length - 1].type;
        if (gTypes.indexOf(ty) === -1) gTypes.push(ty);
      }
    }
    // 数据变化后，失效的筛选条件自动回到“全部”
    if (state.group !== ALL && gGroups.indexOf(state.group) === -1) state.group = ALL;
    if (state.type !== ALL && gTypes.indexOf(state.type) === -1) state.type = ALL;
  }

  function matches(it) {
    if (state.group !== ALL && it.group !== state.group) return false;
    if (state.type !== ALL && it.type !== state.type) return false;
    return true;
  }

  function filtered() {
    var out = [];
    for (var i = 0; i < gItems.length; i++) {
      if (matches(gItems[i])) out.push(gItems[i]);
    }
    return out;
  }

  // 某一维度取值下的图片数（另一维度按当前筛选联动计数）
  function countMatching(group, type) {
    var n = 0;
    for (var i = 0; i < gItems.length; i++) {
      var it = gItems[i];
      if (group !== ALL && it.group !== group) continue;
      if (type !== ALL && it.type !== type) continue;
      n++;
    }
    return n;
  }

  // ---------- HTML 片段 ----------
  function chipHTML(label, count, active, handler) {
    var disabled = (count === 0 && !active);
    return '<button type="button"' +
      ' class="gallery-chip' + (active ? ' is-active' : '') + (disabled ? ' is-disabled' : '') + '"' +
      (disabled ? ' disabled' : '') +
      ' aria-pressed="' + (active ? 'true' : 'false') + '"' +
      ' onclick="' + handler + '">' +
      e(label) +
      '<span class="gallery-chip-count">' + count + '</span>' +
      '</button>';
  }

  function filterBarHTML() {
    var h = '<div class="gallery-filters">';
    var i;

    // 专题筛选
    h += '<div class="gallery-filter-row">' +
         '<span class="gallery-filter-name">专题</span>' +
         '<span class="gallery-chips">' +
         chipHTML('全部', countMatching(ALL, state.type), state.group === ALL, 'window.gallerySetGroup(-1)');
    for (i = 0; i < gGroups.length; i++) {
      h += chipHTML(gGroups[i], countMatching(gGroups[i], state.type),
        state.group === gGroups[i], 'window.gallerySetGroup(' + i + ')');
    }
    h += '</span></div>';

    // 图片类型筛选
    h += '<div class="gallery-filter-row">' +
         '<span class="gallery-filter-name">类型</span>' +
         '<span class="gallery-chips">' +
         chipHTML('全部', countMatching(state.group, ALL), state.type === ALL, 'window.gallerySetType(-1)');
    for (i = 0; i < gTypes.length; i++) {
      h += chipHTML(gTypes[i], countMatching(state.group, gTypes[i]),
        state.type === gTypes[i], 'window.gallerySetType(' + i + ')');
    }
    h += '</span></div>';

    // 清除筛选
    if (state.group !== ALL || state.type !== ALL) {
      h += '<button type="button" class="gallery-reset" onclick="window.galleryReset()">清除筛选</button>';
    }
    h += '</div>';
    return h;
  }

  function cardHTML(it) {
    var st = stories()[it.storyIdx] || {};
    var gi = gGroups.indexOf(it.group);
    var alt = it.caption || ((st.title || '配图') + ' · ' + it.type);
    var h = '<figure class="gallery-item" data-group="' + attr(it.group) + '" data-type="' + attr(it.type) + '">';

    // 点击打开大图
    h += '<button type="button" class="gallery-thumb" onclick="window.galleryOpenImage(' + it.idx + ')"' +
         ' title="点击查看大图" aria-label="查看大图：' + attr(alt) + '">' +
         '<img src="' + attr(it.src) + '" alt="' + attr(alt) + '" loading="lazy" decoding="async"' +
         ' onerror="this.classList.add(\'gallery-img-error\')">' +
         '</button>';

    // 图注、来源（版权）、类型，以及相关专题与篇目
    h += '<figcaption class="gallery-meta">';
    if (it.caption) h += '<p class="gallery-caption">' + e(it.caption) + '</p>';
    h += '<p class="gallery-source">' +
         '<span class="gallery-type">' + e(it.type) + '</span>' +
         '<span class="gallery-credit">来源：' + e(it.credit || '未注明') + '</span>' +
         '</p>';
    h += '<p class="gallery-links">' +
         '<button type="button" class="gallery-tag" onclick="window.gallerySetGroup(' + gi + ')"' +
         ' title="只看该专题的配图">' + e(it.group) + '</button>' +
         '<button type="button" class="gallery-story-link" onclick="window.galleryOpenStory(' + it.storyIdx + ')"' +
         ' title="阅读这篇">' + e(st.title || '阅读这篇') + '</button>' +
         '</p>';
    h += '</figcaption></figure>';
    return h;
  }

  function gridHTML(items) {
    if (!items.length) {
      return '<div class="gallery-empty">' +
        '<p class="gallery-empty-title">没有符合当前筛选条件的图片。</p>' +
        '<button type="button" class="gallery-reset" onclick="window.galleryReset()">清除筛选</button>' +
        '</div>';
    }
    var h = '<div class="gallery-grid">';
    for (var i = 0; i < items.length; i++) h += cardHTML(items[i]);
    return h + '</div>';
  }

  function countText(items) {
    if (state.group === ALL && state.type === ALL) {
      var seen = {}, n = 0;
      for (var i = 0; i < gItems.length; i++) {
        var k = gItems[i].storyIdx;
        if (!seen[k]) { seen[k] = 1; n++; }
      }
      return '共 ' + gItems.length + ' 张图片，来自 ' + n + ' 篇文章。';
    }
    return '已筛选出 ' + items.length + ' 张图片（共 ' + gItems.length + ' 张）。';
  }

  function bodyHTML() {
    if (!gItems.length) {
      return '<div class="gallery-empty">' +
        '<p class="gallery-empty-title">暂无图片</p>' +
        '<p class="gallery-empty-sub">文章还没有配图，敬请期待。</p>' +
        '</div>';
    }
    var items = filtered();
    return filterBarHTML() +
      '<p class="gallery-count" aria-live="polite">' + e(countText(items)) + '</p>' +
      gridHTML(items);
  }

  // ---------- 对外接口 ----------
  window.renderGallery = function () {
    collect();
    var h = '<section class="gallery-page" id="gallery-root">';
    h += '<header class="gallery-head">' +
         '<h1 class="gallery-title">图像馆</h1>' +
         '<p class="gallery-sub">按专题与图片类型筛选；点击图片查看大图，图注、来源与相关专题见图片下方。</p>' +
         '</header>';
    h += '<div class="gallery-body">' + bodyHTML() + '</div>';
    h += '</section>';
    return h;
  };

  // 筛选变化后就地刷新已插入的 DOM（未插入时静默跳过）
  function refresh() {
    var root = document.getElementById('gallery-root');
    if (!root || !root.querySelector) return;
    var body = root.querySelector('.gallery-body');
    if (body) body.innerHTML = bodyHTML();
  }
  window.galleryRefresh = refresh;

  window.gallerySetGroup = function (i) {
    state.group = (typeof i === 'number' && i >= 0 && gGroups[i]) ? gGroups[i] : ALL;
    refresh();
  };

  window.gallerySetType = function (i) {
    state.type = (typeof i === 'number' && i >= 0 && gTypes[i]) ? gTypes[i] : ALL;
    refresh();
  };

  window.galleryReset = function () {
    state.group = ALL;
    state.type = ALL;
    refresh();
  };

  window.galleryOpenImage = function (i) {
    var it = gItems[i];
    if (!it || !it.src) return;
    if (typeof window.openImage === 'function') window.openImage(it.src);
  };

  window.galleryOpenStory = function (i) {
    var st = stories()[i];
    if (!st || !st.id) return;
    if (typeof window.go === 'function') window.go('read/' + st.id);
  };
}());
