/*!
 * timeline.js —— 《世界人的一天》时间轴
 *
 * 用法：在页面中以普通 <script src="js/timeline.js"></script> 加载，file:// 下可直接使用。
 *
 * 依赖主进程提供的全局：
 *   - window.STORIES      文章数据（字段 id/title/place/period/summary/sections/events/quiz/sources/group/images）
 *   - esc(s)              HTML 转义
 *   - go(route)           路由跳转（read/<id>、gallery、timeline、saved、home）
 *   - save(id)/saved(id)  收藏切换 / 查询
 *
 * 暴露：
 *   - window.renderTimeline()   返回时间轴页面的 HTML 字符串（主进程插入路由容器）
 *   - window.timelineRefresh()  按当前状态就地刷新已插入的时间轴 DOM
 *   - window.timelineSetGroup / timelineSetEra / timelineReset / timelineSearch /
 *     timelineSelect / timelineClose / timelineToggleSave /
 *     timelineNoteSave / timelineNoteDel   供 HTML 内联事件调用的处理函数
 *
 * 交互说明：
 *   - 各篇文章的 events 按年代（古代/中世纪/近代/现代/年代不详）合并排列，
 *     欧洲历史与跨洲贸易、世界风俗的事件并列呈现。
 *   - 支持按专题、年代筛选与关键词搜索；筛选标签带联动计数。
 *   - 选择一条事件后，侧栏显示详细内容、阅读链接，并可添加/删除批注。
 *   - 批注保存在 localStorage（键 world-timeline-notes），file:// 下亦可用，
 *     存储不可用时静默降级为“无批注”。
 *   - 键盘（时间轴在屏时生效）：
 *       ↑/↓ 或 ←/→ 或 J/K  移动光标（详情打开时联动切换事件）
 *       Enter  查看光标处事件（焦点在按钮上时交给原生行为）
 *       Esc    关闭详情（焦点在输入框时先失焦）
 *       /      聚焦搜索框
 *       N      为当前事件写批注（未选中时先选中）
 *       S      收藏/取消收藏当前事件对应文章
 *       Ctrl/Cmd+Enter  在批注框中保存批注
 *
 * 本文件不写样式；类名约定：
 *   .timeline-page .timeline-head .timeline-title .timeline-sub .timeline-body
 *   .timeline-toolbar .timeline-filter-row .timeline-filter-name .timeline-chips
 *   .timeline-chip(.is-active/.is-disabled) .timeline-chip-count .timeline-reset
 *   .timeline-search .timeline-search-label .timeline-search-input .timeline-count
 *   .timeline-main .timeline-track .timeline-era .timeline-era-title .timeline-era-range
 *   .timeline-items .timeline-event(.is-active/.is-selected)
 *   .timeline-event-date .timeline-event-label .timeline-event-meta .timeline-event-note
 *   .timeline-detail(.timeline-detail-empty) .timeline-detail-head .timeline-detail-era
 *   .timeline-detail-close .timeline-detail-title .timeline-detail-meta
 *   .timeline-detail-summary .timeline-detail-sub .timeline-detail-sections
 *   .timeline-detail-actions .timeline-read .timeline-save(.is-saved)
 *   .timeline-notes .timeline-notes-title .timeline-notes-count .timeline-note-list
 *   .timeline-note .timeline-note-text .timeline-note-foot .timeline-note-time
 *   .timeline-note-del .timeline-note-empty .timeline-note-form .timeline-note-label
 *   .timeline-note-input .timeline-note-save
 *   .timeline-empty .timeline-empty-title .timeline-help .timeline-kbd
 */
(function () {
  'use strict';

  var ALL = '全部';            // “全部”筛选值
  var NO_GROUP = '未分组';     // 文章缺少 group 时的兜底
  var NOTES_KEY = 'world-timeline-notes';
  var ERAS = ['古代', '中世纪', '近代', '现代', '年代不详'];
  var ERA_RANGE = {
    '古代': '公元前 — 476年',
    '中世纪': '476 — 1499年',
    '近代': '1500 — 1899年',
    '现代': '1900年至今',
    '年代不详': '未标注年代'
  };

  // ---------- 内部状态 ----------
  var state = { group: ALL, era: ALL, q: '', cursor: 0, selected: null, century: null };
  var tEvents = [];   // 摊平后的全部事件（按年代排序）：{idx,key,order,date,label,storyIdx,storyId,group,place,period,title,year,era}
  var gGroups = [];   // 专题列表（按文章顺序去重）
  var tEras = [];     // 数据中实际出现的年代（按 ERAS 顺序）
  var cBins = [];     // 世纪密度：[{k:世纪序号(负=前),n:条数}]，按时间升序
  var pendingFocus = null;  // refresh 后需要恢复的焦点：'event'/'note'/'search'/null
  var pendingCaret = null;  // 搜索框光标位置

  // 世纪编号：正数为公元后世纪（1582→16），负数为公元前世纪（-45→前1世纪）
  function centuryKey(year) { return year < 0 ? -Math.ceil(-year / 100) : Math.ceil(year / 100); }
  function centuryLabel(k) { return k < 0 ? ('前' + (-k) + '世纪') : (k + '世纪'); }

  function buildBins() {
    var map = {};
    for (var i = 0; i < tEvents.length; i++) {
      var y = tEvents[i].year;
      if (y === null) continue;
      var k = centuryKey(y);
      if (!map[k]) map[k] = { k: k, n: 0 };
      map[k].n++;
    }
    cBins = [];
    for (var key in map) if (Object.prototype.hasOwnProperty.call(map, key)) cBins.push(map[key]);
    cBins.sort(function (a, b) { return a.k - b.k; });
  }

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

  // ---------- 年代解析 ----------
  // 支持 “1492年”“公元前500年”“15世纪”“公元前8世纪”“1347–1353年” 等写法；
  // 解析不出年份时返回 null，归入“年代不详”并排在最后。
  function parseYear(dateStr) {
    if (dateStr === null || dateStr === undefined) return null;
    var s = String(dateStr).replace(/^\s+|\s+$/g, '');
    if (!s) return null;
    var year = null;
    var century = /(\d{1,2})\s*个?\s*世纪/.exec(s);
    var digits = /\d{1,4}/.exec(s);
    if (century && !/\d{3}/.test(s)) {
      year = (parseInt(century[1], 10) - 1) * 100 + 50;
    } else if (digits) {
      year = parseInt(digits[0], 10);
    }
    if (year === null || isNaN(year)) return null;
    if (/前|BC|BCE/i.test(s)) year = -year;
    return year;
  }

  function eraOf(year) {
    if (year === null) return '年代不详';
    if (year < 476) return '古代';
    if (year < 1500) return '中世纪';
    if (year < 1900) return '近代';
    return '现代';
  }

  // ---------- 数据收集 ----------
  function collect() {
    tEvents = [];
    gGroups = [];
    var sts = stories();
    for (var si = 0; si < sts.length; si++) {
      var st = sts[si] || {};
      var evs = (st.events && typeof st.events.length === 'number') ? st.events : [];
      var g = (st.group === null || st.group === undefined || st.group === '') ? NO_GROUP : String(st.group);
      if (gGroups.indexOf(g) === -1) gGroups.push(g);
      var sid = st.id ? String(st.id) : ('story-' + si);
      for (var ei = 0; ei < evs.length; ei++) {
        var ev = evs[ei] || {};
        var year = parseYear(ev.date);
        tEvents.push({
          key: sid + '#' + ei,
          order: tEvents.length,
          date: (ev.date === null || ev.date === undefined) ? '' : String(ev.date),
          label: (ev.label === null || ev.label === undefined || String(ev.label) === '') ? '（未命名事件）' : String(ev.label),
          storyIdx: si,
          storyId: sid,
          group: g,
          place: st.place ? String(st.place) : '',
          period: st.period ? String(st.period) : '',
          title: st.title ? String(st.title) : '',
          year: year,
          era: eraOf(year)
        });
      }
    }
    tEvents.sort(function (a, b) {
      if (a.year === null && b.year === null) return a.order - b.order;
      if (a.year === null) return 1;
      if (b.year === null) return -1;
      if (a.year !== b.year) return a.year - b.year;
      return a.order - b.order;
    });
    for (var i = 0; i < tEvents.length; i++) tEvents[i].idx = i;
    buildBins();
    tEras = [];
    for (var j = 0; j < ERAS.length; j++) {
      for (var k = 0; k < tEvents.length; k++) {
        if (tEvents[k].era === ERAS[j] && tEras.indexOf(ERAS[j]) === -1) tEras.push(ERAS[j]);
      }
    }
    // 数据变化后，失效的筛选条件自动回到“全部”
    if (state.group !== ALL && gGroups.indexOf(state.group) === -1) state.group = ALL;
    if (state.era !== ALL && tEras.indexOf(state.era) === -1) state.era = ALL;
  }

  // ---------- 筛选 ----------
  function normQ() {
    return String(state.q || '').replace(/^\s+|\s+$/g, '').toLowerCase();
  }

  function matchesQuery(ev, q) {
    if (!q) return true;
    var hay = (ev.label + ' ' + ev.date + ' ' + ev.place + ' ' + ev.period + ' ' + ev.group + ' ' + ev.title).toLowerCase();
    return hay.indexOf(q) !== -1;
  }

  function visible() {
    var q = normQ();
    var out = [];
    for (var i = 0; i < tEvents.length; i++) {
      var ev = tEvents[i];
      if (state.group !== ALL && ev.group !== state.group) continue;
      if (state.era !== ALL && ev.era !== state.era) continue;
      if (state.century !== null && (ev.year === null || centuryKey(ev.year) !== state.century)) continue;
      if (!matchesQuery(ev, q)) continue;
      out.push(ev);
    }
    return out;
  }

  // 某一维度取值下事件数（另一维度按当前筛选联动计数）
  function countMatching(group, era) {
    var q = normQ();
    var n = 0;
    for (var i = 0; i < tEvents.length; i++) {
      var ev = tEvents[i];
      if (group !== ALL && ev.group !== group) continue;
      if (era !== ALL && ev.era !== era) continue;
      if (state.century !== null && (ev.year === null || centuryKey(ev.year) !== state.century)) continue;
      if (!matchesQuery(ev, q)) continue;
      n++;
    }
    return n;
  }

  function filtering() {
    return state.group !== ALL || state.era !== ALL || normQ() !== '' || state.century !== null;
  }

  // ---------- 批注存储 ----------
  function loadNotes() {
    try {
      var obj = JSON.parse(window.localStorage.getItem(NOTES_KEY) || 'null');
      return (obj && typeof obj === 'object') ? obj : {};
    } catch (err) { return {}; }
  }

  function storeNotes(obj) {
    try { window.localStorage.setItem(NOTES_KEY, JSON.stringify(obj)); } catch (err) { /* 存储不可用时静默忽略 */ }
  }

  function noteId() {
    return 'n' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  }

  function fmtTime(ts) {
    var n = Number(ts);
    if (!n) return '';
    var d = new Date(n);
    function p(x) { return (x < 10 ? '0' : '') + x; }
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
  }

  // ---------- HTML 片段 ----------
  function chipHTML(label, count, active, handler) {
    var disabled = (count === 0 && !active);
    return '<button type="button"' +
      ' class="timeline-chip' + (active ? ' is-active' : '') + (disabled ? ' is-disabled' : '') + '"' +
      (disabled ? ' disabled' : '') +
      ' aria-pressed="' + (active ? 'true' : 'false') + '"' +
      ' onclick="' + handler + '">' +
      e(label) +
      '<span class="timeline-chip-count">' + count + '</span>' +
      '</button>';
  }

  function toolbarHTML() {
    var h = '<div class="timeline-toolbar">';
    var i;

    // 专题筛选
    h += '<div class="timeline-filter-row">' +
         '<span class="timeline-filter-name">专题</span>' +
         '<span class="timeline-chips">' +
         chipHTML(ALL, countMatching(ALL, state.era), state.group === ALL, 'window.timelineSetGroup(-1)');
    for (i = 0; i < gGroups.length; i++) {
      h += chipHTML(gGroups[i], countMatching(gGroups[i], state.era),
        state.group === gGroups[i], 'window.timelineSetGroup(' + i + ')');
    }
    h += '</span></div>';

    // 年代筛选
    h += '<div class="timeline-filter-row">' +
         '<span class="timeline-filter-name">年代</span>' +
         '<span class="timeline-chips">' +
         chipHTML(ALL, countMatching(state.group, ALL), state.era === ALL, 'window.timelineSetEra(-1)');
    for (i = 0; i < ERAS.length; i++) {
      if (tEras.indexOf(ERAS[i]) === -1) continue;
      h += chipHTML(ERAS[i], countMatching(state.group, ERAS[i]),
        state.era === ERAS[i], 'window.timelineSetEra(' + i + ')');
    }
    h += '</span></div>';

    // 搜索与清除
    h += '<label class="timeline-search">' +
         '<span class="timeline-search-label">搜索</span>' +
         '<input type="search" class="timeline-search-input" value="' + attr(state.q) + '"' +
         ' placeholder="事件、地点或文章标题" aria-label="搜索事件"' +
         ' oninput="window.timelineSearch(this.value, this.selectionStart)"></label>';
    if (filtering()) {
      h += '<button type="button" class="timeline-reset" onclick="window.timelineReset()">清除筛选</button>';
    }
    h += '</div>';
    return h;
  }

  function countText(vis) {
    var total = tEvents.length;
    if (!filtering()) {
      var seen = {}, n = 0;
      for (var i = 0; i < tEvents.length; i++) {
        var k = tEvents[i].storyIdx;
        if (!seen[k]) { seen[k] = 1; n++; }
      }
      return '共 ' + total + ' 条事件，来自 ' + n + ' 篇文章，按年代排列。';
    }
    var extra = state.century !== null ? '（世纪筛选：' + centuryLabel(state.century) + '）' : '';
    return '已筛选出 ' + vis.length + ' 条事件（共 ' + total + ' 条）。' + extra;
  }

  /* 世纪密度图：纯 SVG 小柱状图，柱高∝事件数，点击某世纪即筛选（再点取消） */
  function densHTML() {
    if (!cBins.length) return '';
    var bw = 16, gap = 5, h = 62;
    var max = 1;
    for (var i = 0; i < cBins.length; i++) if (cBins[i].n > max) max = cBins[i].n;
    var w = cBins.length * (bw + gap);
    var step = Math.max(1, Math.ceil(cBins.length / 12));
    var h2 = '<div class="tl-dens"><svg viewBox="0 0 ' + w + ' ' + (h + 22) + '" role="group" aria-label="各世纪事件密度，点击柱条筛选">';
    for (var j = 0; j < cBins.length; j++) {
      var b = cBins[j];
      var bh = Math.max(3, Math.round(b.n / max * (h - 10)));
      var x = j * (bw + gap);
      var act = state.century === b.k;
      h2 += '<g class="tl-dens-bar' + (act ? ' is-active' : '') + '" onclick="window.timelineSetCentury(' + b.k + ')"' +
        ' tabindex="0" role="button" aria-pressed="' + (act ? 'true' : 'false') + '"' +
        ' aria-label="' + attr(centuryLabel(b.k)) + '：' + b.n + '条事件"' +
        ' onkeydown="if(event.key===\'Enter\'||event.key===\' \'){event.preventDefault();window.timelineSetCentury(' + b.k + ');}">';
      h2 += '<rect x="' + x + '" y="' + (h - bh) + '" width="' + bw + '" height="' + bh + '" rx="2"></rect>';
      h2 += '<title>' + attr(centuryLabel(b.k)) + ' · ' + b.n + '条事件</title>';
      if (j % step === 0) h2 += '<text x="' + (x + bw / 2) + '" y="' + (h + 15) + '" text-anchor="middle">' + attr(centuryLabel(b.k)) + '</text>';
      h2 += '</g>';
    }
    h2 += '</svg><p class="tl-dens-cap">各世纪事件密度：柱高为事件条数，点击柱条筛选该世纪，再点取消。</p></div>';
    return h2;
  }

  function eventHTML(ev, isCursor, isSel, nCount) {
    var cls = 'timeline-event' + (isSel ? ' is-selected' : '') + (isCursor ? ' is-active' : '');
    var meta = ev.group + (ev.place ? ' · ' + ev.place : '');
    return '<button type="button" class="' + cls + '"' +
      ' tabindex="' + (isCursor ? '0' : '-1') + '"' +
      ' aria-pressed="' + (isSel ? 'true' : 'false') + '"' +
      ' onclick="window.timelineSelect(' + ev.idx + ')"' +
      ' title="' + attr((ev.date ? ev.date + ' ' : '') + ev.label + '（' + meta + '）') + '">' +
      '<span class="timeline-event-date">' + e(ev.date || '年代不详') + '</span>' +
      '<span class="timeline-event-label">' + e(ev.label) + '</span>' +
      '<span class="timeline-event-meta">' + e(meta) + '</span>' +
      (nCount > 0 ? '<span class="timeline-event-note" title="' + nCount + ' 条批注">✎ ' + nCount + '</span>' : '') +
      '</button>';
  }

  function trackHTML(vis) {
    var total = tEvents.length;
    if (!vis.length) {
      if (!total) {
        return '<div class="timeline-empty">' +
          '<p class="timeline-empty-title">暂无时间轴事件。</p>' +
          '<p>文章还没有标注事件，敬请期待。</p>' +
          '</div>';
      }
      return '<div class="timeline-empty">' +
        '<p class="timeline-empty-title">没有符合筛选条件的事件。</p>' +
        '<button type="button" class="timeline-reset" onclick="window.timelineReset()">清除筛选</button>' +
        '</div>';
    }
    var cursorKey = (state.cursor >= 0 && state.cursor < vis.length) ? vis[state.cursor].key : null;
    var notesMap = loadNotes();
    var h = '<ol class="timeline-track" aria-label="按年代排列的事件">';
    for (var x = 0; x < ERAS.length; x++) {
      var era = ERAS[x];
      var inner = '';
      for (var i = 0; i < vis.length; i++) {
        if (vis[i].era !== era) continue;
        var ev = vis[i];
        var n = (notesMap[ev.key] || []).length;
        inner += '<li>' + eventHTML(ev, ev.key === cursorKey, state.selected === ev.idx, n) + '</li>';
      }
      if (!inner) continue;
      h += '<li class="timeline-era" data-era="' + attr(era) + '">' +
        '<h2 class="timeline-era-title">' + e(era) +
        ' <span class="timeline-era-range">' + e(ERA_RANGE[era] || '') + '</span></h2>' +
        '<ul class="timeline-items">' + inner + '</ul>' +
        '</li>';
    }
    return h + '</ol>';
  }

  function emptyDetailHTML() {
    return '<aside class="timeline-detail timeline-detail-empty">' +
      '<h2 class="timeline-detail-empty-title">事件详情</h2>' +
      '<p>选择时间轴中的任意事件，这里会显示详细内容与阅读链接，也可以留下批注。</p>' +
      '<p class="timeline-kbd"><kbd>↑</kbd><kbd>↓</kbd> 浏览 · <kbd>Enter</kbd> 查看 · <kbd>N</kbd> 批注 · <kbd>S</kbd> 收藏 · <kbd>/</kbd> 搜索 · <kbd>Esc</kbd> 关闭</p>' +
      '</aside>';
  }

  function notesHTML(ev, notesMap) {
    var list = notesMap[ev.key] || [];
    var h = '<section class="timeline-notes">' +
      '<h3 class="timeline-notes-title">批注<span class="timeline-notes-count">' + list.length + '</span></h3>';
    if (list.length) {
      h += '<ul class="timeline-note-list">';
      for (var i = 0; i < list.length; i++) {
        var n = list[i] || {};
        var nid = n.id ? String(n.id) : '';
        h += '<li class="timeline-note">' +
          '<p class="timeline-note-text">' + e(n.text || '').replace(/\n/g, '<br>') + '</p>' +
          '<p class="timeline-note-foot"><time class="timeline-note-time">' + e(fmtTime(n.ts)) + '</time>' +
          (/^[A-Za-z0-9_-]+$/.test(nid)
            ? '<button type="button" class="timeline-note-del" onclick="window.timelineNoteDel(\'' + nid + '\')" aria-label="删除这条批注">删除</button>'
            : '') +
          '</p></li>';
      }
      h += '</ul>';
    } else {
      h += '<p class="timeline-note-empty">还没有批注，写下第一条吧。</p>';
    }
    h += '<form class="timeline-note-form" onsubmit="event.preventDefault();window.timelineNoteSave()">' +
      '<label class="timeline-note-label" for="timeline-note-input">为这条事件写批注</label>' +
      '<textarea id="timeline-note-input" class="timeline-note-input" rows="3" placeholder="写下你的想法……（Ctrl+Enter 保存）"></textarea>' +
      '<button type="submit" class="timeline-note-save">保存批注</button>' +
      '</form>' +
      '</section>';
    return h;
  }

  function detailHTML() {
    if (state.selected === null) return emptyDetailHTML();
    var ev = tEvents[state.selected];
    if (!ev) { state.selected = null; return emptyDetailHTML(); }
    var st = stories()[ev.storyIdx] || {};
    var notesMap = loadNotes();

    var h = '<aside class="timeline-detail">';
    h += '<div class="timeline-detail-head">' +
      '<span class="timeline-detail-era">' + e(ev.era + (ev.date ? ' · ' + ev.date : '')) + '</span>' +
      '<button type="button" class="timeline-detail-close" onclick="window.timelineClose()" aria-label="关闭详情" title="关闭详情（Esc）">×</button>' +
      '</div>';
    h += '<h2 class="timeline-detail-title">' + e(ev.label) + '</h2>';

    var metaParts = [];
    if (ev.group) metaParts.push(ev.group);
    if (ev.place) metaParts.push(ev.place);
    if (ev.period) metaParts.push(ev.period);
    if (metaParts.length) h += '<p class="timeline-detail-meta">' + e(metaParts.join(' · ')) + '</p>';

    if (st.summary) h += '<p class="timeline-detail-summary">' + e(st.summary) + '</p>';

    var secs = (st.sections && typeof st.sections.length === 'number') ? st.sections : [];
    if (secs.length) {
      h += '<h3 class="timeline-detail-sub">本文章节</h3><ol class="timeline-detail-sections">';
      for (var i = 0; i < secs.length; i++) {
        h += '<li>' + e(secs[i] && secs[i].title ? secs[i].title : '（未命名小节）') + '</li>';
      }
      h += '</ol>';
    }

    h += '<p class="timeline-detail-actions">' +
      '<a class="timeline-read" href="#read/' + attr(ev.storyId) + '" title="前往阅读这篇专题">阅读全文：《' + e(ev.title || '这篇专题') + '》</a>';
    if (typeof window.save === 'function') {
      var isSaved = (typeof window.saved === 'function') ? !!window.saved(ev.storyId) : false;
      h += '<button type="button" class="timeline-save' + (isSaved ? ' is-saved' : '') + '"' +
        ' onclick="window.timelineToggleSave()" aria-pressed="' + (isSaved ? 'true' : 'false') + '">' +
        (isSaved ? '★ 已收藏' : '☆ 收藏本文') + '</button>';
    }
    h += '</p>';

    h += notesHTML(ev, notesMap);
    h += '</aside>';
    return h;
  }

  function bodyHTML() {
    collect();
    var vis = visible();
    if (state.cursor >= vis.length) state.cursor = Math.max(0, vis.length - 1);
    if (state.cursor < 0) state.cursor = 0;
    var h = toolbarHTML();
    h += '<p class="timeline-count" aria-live="polite">' + e(countText(vis)) + '</p>';
    h += densHTML();
    h += '<div class="timeline-main">';
    h += trackHTML(vis);
    h += detailHTML();
    h += '</div>';
    h += '<p class="timeline-help">键盘：<kbd>↑</kbd><kbd>↓</kbd> 或 <kbd>J</kbd>/<kbd>K</kbd> 浏览 · <kbd>Enter</kbd> 查看详情 · <kbd>Esc</kbd> 关闭 · <kbd>/</kbd> 搜索 · <kbd>N</kbd> 批注 · <kbd>S</kbd> 收藏</p>';
    return h;
  }

  // ---------- 焦点恢复 ----------
  function applyFocus() {
    if (!pendingFocus) { pendingCaret = null; return; }
    var f = pendingFocus;
    pendingFocus = null;
    var root = document.getElementById('timeline-root');
    if (!root || !root.querySelector) return;
    if (f === 'event') {
      var btns = root.querySelectorAll('.timeline-event');
      var b = btns[state.cursor];
      if (b && b.focus) b.focus();
    } else if (f === 'note') {
      var ta = document.getElementById('timeline-note-input');
      if (ta && ta.focus) ta.focus();
    } else if (f === 'search') {
      var inp = root.querySelector('.timeline-search-input');
      if (inp && inp.focus) {
        inp.focus();
        try {
          var len = String(inp.value || '').length;
          var pos = (pendingCaret === null || pendingCaret === undefined || pendingCaret < 0 || pendingCaret > len) ? len : pendingCaret;
          if (inp.setSelectionRange) inp.setSelectionRange(pos, pos);
        } catch (err) { /* 忽略 */ }
      }
    }
    pendingCaret = null;
  }

  // 就地刷新已插入的 DOM（未插入时静默跳过）
  function refresh(focus, caret) {
    pendingFocus = focus || null;
    pendingCaret = (typeof caret === 'number') ? caret : null;
    var root = document.getElementById('timeline-root');
    if (!root || !root.querySelector) return;
    var body = root.querySelector('.timeline-body');
    if (!body) return;
    body.innerHTML = bodyHTML();
    applyFocus();
  }

  // ---------- 键盘与光标 ----------
  function currentEvent() {
    if (state.selected !== null) return tEvents[state.selected] || null;
    var vis = visible();
    return vis[state.cursor] || null;
  }

  function move(dir) {
    var vis = visible();
    if (!vis.length) return;
    var c = state.cursor + dir;
    if (c < 0) c = 0;
    if (c > vis.length - 1) c = vis.length - 1;
    if (c === state.cursor) return;
    state.cursor = c;
    if (state.selected !== null && vis[c]) state.selected = vis[c].idx;
    refresh('event');
  }

  function onKeydown(ev) {
    var root = document.getElementById('timeline-root');
    if (!root) return;
    var t = ev.target;
    var tag = (t && t.tagName) ? t.tagName : '';
    var typing = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (t && t.isContentEditable === true);
    if (typing) {
      if (ev.key === 'Escape') { t.blur(); return; }
      if ((ev.ctrlKey || ev.metaKey) && ev.key === 'Enter' && t.id === 'timeline-note-input') {
        ev.preventDefault();
        window.timelineNoteSave();
      }
      return;
    }
    if (ev.ctrlKey || ev.metaKey || ev.altKey) return;
    var inToolbar = !!(t && t.closest && t.closest('.timeline-toolbar'));
    var k = ev.key;
    if (k === 'ArrowDown' || k === 'ArrowRight' || k === 'j' || k === 'J') {
      if (inToolbar) return;
      ev.preventDefault();
      move(1);
    } else if (k === 'ArrowUp' || k === 'ArrowLeft' || k === 'k' || k === 'K') {
      if (inToolbar) return;
      ev.preventDefault();
      move(-1);
    } else if (k === 'Enter') {
      // 焦点在可交互元素上时交给原生行为（按钮会被回车触发）
      if (t && t.closest && t.closest('button,a,input,textarea,select,label')) return;
      var vis = visible();
      var target = vis[state.cursor];
      if (target && state.selected !== target.idx) {
        ev.preventDefault();
        window.timelineSelect(target.idx);
      }
    } else if (k === 'Escape') {
      if (state.selected !== null) {
        ev.preventDefault();
        window.timelineClose();
      }
    } else if (k === '/') {
      ev.preventDefault();
      var inp = root.querySelector('.timeline-search-input');
      if (inp) {
        if (inp.focus) inp.focus();
        try { if (inp.select) inp.select(); } catch (err) { /* 忽略 */ }
      }
    } else if (k === 'n' || k === 'N') {
      if (inToolbar) return;
      ev.preventDefault();
      if (state.selected === null) {
        var vis2 = visible();
        if (!vis2.length) return;
        state.selected = vis2[state.cursor].idx;
        refresh('note');
      } else {
        var ta = document.getElementById('timeline-note-input');
        if (ta && ta.focus) ta.focus();
      }
    } else if (k === 's' || k === 'S') {
      if (inToolbar) return;
      ev.preventDefault();
      window.timelineToggleSave();
    }
  }

  // ---------- 对外接口 ----------
  window.renderTimeline = function () {
    collect();
    var h = '<section class="timeline-page" id="timeline-root">';
    h += '<header class="timeline-head">' +
      '<h1 class="timeline-title">时间轴</h1>' +
      '<p class="timeline-sub">欧洲历史与跨洲贸易、世界风俗的大事件按年代并列。选择一条事件，查看详细内容、前往阅读，并留下批注。</p>' +
      '</header>';
    h += '<div class="timeline-body">' + bodyHTML() + '</div>';
    h += '</section>';
    return h;
  };

  window.timelineRefresh = function () { refresh(); };

  window.timelineSetGroup = function (i) {
    state.group = (typeof i === 'number' && i >= 0 && gGroups[i]) ? gGroups[i] : ALL;
    state.cursor = 0;
    refresh();
  };

  window.timelineSetEra = function (i) {
    state.era = (typeof i === 'number' && i >= 0 && tEras.indexOf(ERAS[i]) !== -1) ? ERAS[i] : ALL;
    state.cursor = 0;
    refresh();
  };

  window.timelineReset = function () {
    state.group = ALL;
    state.era = ALL;
    state.q = '';
    state.century = null;
    state.cursor = 0;
    refresh();
  };

  window.timelineSetCentury = function (k) {
    state.century = (state.century === k) ? null : k;
    state.cursor = 0;
    refresh();
  };

  window.timelineSearch = function (v, caret) {
    state.q = (v === null || v === undefined) ? '' : String(v);
    state.cursor = 0;
    refresh('search', caret);
  };

  window.timelineSelect = function (idx) {
    if (typeof idx !== 'number' || !tEvents[idx]) return;
    if (state.selected === idx) {
      state.selected = null;
      refresh('event');
      return;
    }
    state.selected = idx;
    var vis = visible();
    for (var i = 0; i < vis.length; i++) {
      if (vis[i].idx === idx) { state.cursor = i; break; }
    }
    refresh('event');
  };

  window.timelineClose = function () {
    if (state.selected === null) return;
    state.selected = null;
    refresh('event');
  };

  window.timelineToggleSave = function () {
    var ev = currentEvent();
    if (!ev || typeof window.save !== 'function') return;
    window.save(ev.storyId);
    refresh(state.selected !== null ? 'event' : null);
  };

  window.timelineNoteSave = function () {
    if (state.selected === null) return;
    var ev = tEvents[state.selected];
    var inp = document.getElementById('timeline-note-input');
    if (!ev || !inp) return;
    var text = String(inp.value || '').replace(/^\s+|\s+$/g, '');
    if (!text) { if (inp.focus) inp.focus(); return; }
    var notes = loadNotes();
    var list = notes[ev.key] || (notes[ev.key] = []);
    list.push({ id: noteId(), text: text, ts: Date.now() });
    storeNotes(notes);
    refresh('note');
  };

  window.timelineNoteDel = function (id) {
    if (state.selected === null) return;
    var ev = tEvents[state.selected];
    if (!ev) return;
    var notes = loadNotes();
    var list = notes[ev.key];
    if (list && list.length) {
      var next = [];
      for (var i = 0; i < list.length; i++) {
        if (list[i] && String(list[i].id) !== String(id)) next.push(list[i]);
      }
      if (next.length) notes[ev.key] = next;
      else delete notes[ev.key];
      storeNotes(notes);
    }
    refresh();
  };

  document.addEventListener('keydown', onKeydown);
}());
