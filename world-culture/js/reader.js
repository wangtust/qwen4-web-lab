/*!
 * reader.js —— 《世界人的一天》阅读页（路由 read/<文章id>）
 * ------------------------------------------------------------------
 * 职责：
 *   1. 定义 window.renderReader(story)，返回阅读页 HTML 字符串：
 *      面包屑、封面、可点击章节目录（节标题锚点）、正文穿插图片与图注、
 *      引注跳转（［n］→ 参考资料）、阅读测验（交互答题+解析）、参考资料、上下篇。
 *   2. 注册一次性全局事件委托（click / scroll / resize / MutationObserver），
 *      处理目录跳转、引注跳转、大图、收藏、答题、路由导航与阅读进度条。
 *
 * 依赖（由主进程全局提供）：
 *   STORIES            文章数组（按顺序，含 id/title/place/period/summary/sections/
 *                      events/quiz/sources/group/images 字段）
 *   esc(s)             HTML 转义
 *   go(route)          路由跳转：read/<id>、home、gallery、timeline、saved
 *   save(id)           切换收藏；saved(id) 返回布尔值
 *   openImage(src)     打开大图
 *
 * 约定：
 *   - 本文件不含样式，样式由主进程统一编写。
 *     主要类名：reader、reader-progress / -fill / -text、reader-head、
 *     reader-crumbs / crumb、reader-cover、reader-title、reader-meta、
 *     reader-summary、reader-save、reader-toc / toc-link、reader-section、
 *     reader-figure / reader-caption / reader-credit、reader-cite、
 *     reader-quiz / quiz-q / quiz-opt / quiz-feedback / quiz-why、
 *     reader-sources、reader-pager；状态类 is-saved / is-correct /
 *     is-wrong / is-done / is-flash。
 *   - 交互属性：data-go、data-save、data-toc、data-cite、data-open-image、
 *     data-quiz-opt、data-quiz-reset。
 *   - 所有站内导航一律调用 go()，页内跳转一律 preventDefault/按钮 +
 *     scrollIntoView，绝不写 location.hash，避免覆盖路由。
 *   - file:// 可直接使用：无 fetch、无模块、无外部依赖。
 */
(function () {
  'use strict';

  /* ============================ 基础工具 ============================ */

  function localEsc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /* 优先使用主进程全局 esc()，缺失时退化为本地实现，保证 file:// 单独打开也不报错 */
  function esc(s) {
    if (typeof window.esc === 'function') return String(window.esc(s == null ? '' : s));
    return localEsc(s);
  }

  function callGo(route) {
    if (typeof window.go === 'function') window.go(route);
  }

  function motionBehavior() {
    try {
      if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return 'auto';
    } catch (e) { /* 忽略不支持的环境 */ }
    return 'smooth';
  }

  function optKey(j) {
    return j < 26 ? String.fromCharCode(65 + j) : String(j + 1);
  }

  function sectionId(sid, i) {
    return 'reader-sec-' + sid + '-' + i;
  }

  /* 字号档位：0 小 / 1 标准 / 2 大，存 localStorage */
  var FS_PX = { '0': 16, '1': 18, '2': 20 };
  var FS_LABEL = { '0': '小', '1': '标准', '2': '大' };

  function readFs() {
    try {
      var v = localStorage.getItem('world-reader-fs');
      return FS_PX[v] ? v : '1';
    } catch (e) { return '1'; }
  }

  function applyFs(v) {
    if (!FS_PX[v]) v = '1';
    try { localStorage.setItem('world-reader-fs', v); } catch (e) { /* 存储不可用忽略 */ }
    var root = document.getElementById('reader-root');
    if (root) root.style.setProperty('--reader-fs', FS_PX[v] + 'px');
    var btns = document.querySelectorAll('[data-fs]');
    for (var i = 0; i < btns.length; i++) {
      var on = btns[i].getAttribute('data-fs') === v;
      btns[i].setAttribute('aria-pressed', on ? 'true' : 'false');
      if (btns[i].classList) btns[i].classList.toggle('is-on', on);
    }
  }

  /* ============================ 片段渲染 ============================ */

  /* 段落：转义后把 ［n］/[n] 引注替换为可点击按钮（仅在编号存在于参考资料时） */
  function renderParagraph(text, nSources) {
    var html = esc(text);
    if (nSources > 0) {
      html = html.replace(/(?:\[|［)(\d{1,2})(?:\]|］)/g, function (whole, digits) {
        var n = parseInt(digits, 10);
        if (!(n >= 1 && n <= nSources)) return whole;
        return '<sup class="reader-cite-sup"><button type="button" class="reader-cite" data-cite="' + n +
          '" aria-label="跳转到参考资料第 ' + n + ' 条">[' + digits + ']</button></sup>';
      });
    }
    return '<p class="reader-para">' + html + '</p>';
  }

  /* 正文插图：可点击放大，附图注与图片来源 */
  function renderFigure(img, num, storyTitle) {
    if (!img || !img.src) return '';
    var src = esc(img.src);
    var caption = img.caption ? String(img.caption) : '';
    var credit = img.credit ? String(img.credit) : '';
    var alt = caption || (String(storyTitle || '') + ' 插图 ' + num);
    var h = '<figure class="reader-figure">';
    h += '<button type="button" class="reader-figure-btn" data-open-image="' + src + '" aria-label="查看大图：' + esc(alt) + '">';
    h += '<img src="' + src + '" alt="' + esc(alt) + '" loading="lazy">';
    h += '</button>';
    if (caption || credit) {
      h += '<figcaption class="reader-caption">';
      if (caption) h += '<span class="reader-caption-text">' + esc(caption) + '</span>';
      if (credit) h += '<span class="reader-credit">图片提供：' + esc(credit) + '</span>';
      h += '</figcaption>';
    }
    return h + '</figure>';
  }

  /* 封面：使用第一张配图 */
  function renderCover(img, story) {
    if (!img || !img.src) return '';
    var src = esc(img.src);
    var caption = img.caption ? String(img.caption) : '';
    var credit = img.credit ? String(img.credit) : '';
    var alt = caption || (String(story.title || '') + ' 封面图');
    var h = '<figure class="reader-cover">';
    h += '<button type="button" class="reader-cover-btn" data-open-image="' + src + '" aria-label="查看封面大图：' + esc(alt) + '">';
    h += '<img src="' + src + '" alt="' + esc(alt) + '">';
    h += '</button>';
    if (caption || credit) {
      h += '<figcaption class="reader-caption">';
      if (caption) h += '<span class="reader-caption-text">' + esc(caption) + '</span>';
      if (credit) h += '<span class="reader-credit">图片提供：' + esc(credit) + '</span>';
      h += '</figcaption>';
    }
    return h + '</figure>';
  }

  function renderSection(sec, i, sid, nSources, figuresHtml) {
    var h = '<section class="reader-section" id="' + sectionId(sid, i) + '">';
    h += '<h2 class="reader-section-title" style="scroll-margin-top:4.5rem">' + esc(sec.title || ('第' + (i + 1) + '节')) + '</h2>';
    var ps = (sec && sec.paragraphs) || [];
    for (var k = 0; k < ps.length; k++) h += renderParagraph(ps[k], nSources);
    h += figuresHtml || '';
    return h + '</section>';
  }

  /* 章节目录：按钮式锚点，点击滚动（不写 hash）；附测验与参考资料入口 */
  function renderToc(sections, sid, hasQuiz, hasSources) {
    if (!sections.length && !hasQuiz && !hasSources) return '';
    var h = '<nav class="reader-toc" aria-label="章节目录"><h2 class="reader-toc-title">目录</h2><ol class="reader-toc-list">';
    for (var i = 0; i < sections.length; i++) {
      h += '<li><button type="button" class="toc-link" data-toc="' + sectionId(sid, i) + '">' +
        '<span class="toc-num" aria-hidden="true">' + (i + 1) + '</span>' +
        '<span class="toc-text">' + esc(sections[i].title || '') + '</span></button></li>';
    }
    if (hasQuiz) {
      h += '<li><button type="button" class="toc-link" data-toc="reader-quiz">' +
        '<span class="toc-num" aria-hidden="true">✎</span><span class="toc-text">阅读测验</span></button></li>';
    }
    if (hasSources) {
      h += '<li><button type="button" class="toc-link" data-toc="reader-sources">' +
        '<span class="toc-num" aria-hidden="true">❋</span><span class="toc-text">参考资料</span></button></li>';
    }
    return h + '</ol></nav>';
  }

  /* 阅读测验：选项按钮，答对后展示解析并锁定，支持重新作答 */
  function renderQuiz(quiz) {
    var h = '<section class="reader-quiz" id="reader-quiz" aria-label="阅读测验">';
    h += '<h2 class="reader-block-title">阅读测验</h2>';
    h += '<p class="quiz-score" data-quiz-score aria-live="polite">共 ' + quiz.length + ' 题 · 点击选项作答</p>';
    for (var i = 0; i < quiz.length; i++) {
      var q = quiz[i] || {};
      var opts = q.options || [];
      var answer = parseInt(q.answer, 10);
      if (!(answer >= 0 && answer < opts.length)) answer = 0;
      h += '<div class="quiz-q" data-quiz-q="' + i + '" data-answer="' + answer + '">';
      h += '<h3 class="quiz-q-title">' + (i + 1) + '. ' + esc(q.q || '') + '</h3>';
      h += '<div class="quiz-opts" role="group" aria-label="第 ' + (i + 1) + ' 题选项">';
      for (var j = 0; j < opts.length; j++) {
        h += '<button type="button" class="quiz-opt" data-quiz-opt="' + j + '">' +
          '<span class="quiz-opt-key" aria-hidden="true">' + optKey(j) + '</span>' +
          '<span class="quiz-opt-text">' + esc(opts[j]) + '</span></button>';
      }
      h += '</div>';
      h += '<p class="quiz-feedback" data-quiz-feedback aria-live="polite"></p>';
      h += '<p class="quiz-why" hidden><strong>解析：</strong>' + esc(q.why || '') + '</p>';
      h += '</div>';
    }
    h += '<button type="button" class="quiz-reset" data-quiz-reset>重新作答</button>';
    return h + '</section>';
  }

  /* 参考资料：li 带 reader-src-N 锚点，供正文引注跳转 */
  function renderSources(sources) {
    var h = '<section class="reader-sources" id="reader-sources" aria-label="参考资料">';
    h += '<h2 class="reader-block-title">参考资料</h2><ol class="reader-source-list">';
    for (var i = 0; i < sources.length; i++) {
      var s = sources[i] || {};
      var name = s.name || s.url || ('参考资料 ' + (i + 1));
      h += '<li class="reader-source" id="reader-src-' + (i + 1) + '" data-src-item="' + (i + 1) +
        '" style="scroll-margin-top:4.5rem"><a href="' + esc(s.url || '') +
        '" target="_blank" rel="noopener noreferrer">' + esc(name) + ' ↗</a></li>';
    }
    return h + '</ol></section>';
  }

  /* 人物志：story.people 数组 {name, original, years, role, bio} */
  function renderPeople(story) {
    var people = story.people || [];
    if (!people.length) return '';
    var h = '<section class="reader-people" aria-label="人物志">' +
      '<h2 class="reader-block-title">人物志</h2><div class="reader-people-grid">';
    for (var i = 0; i < people.length; i++) {
      var p = people[i] || {};
      h += '<article class="reader-person">';
      h += '<h3 class="reader-person-name">' + esc(p.name || '') + '</h3>';
      var meta = [];
      if (p.original) meta.push(esc(p.original));
      if (p.years) meta.push(esc(p.years));
      if (meta.length) h += '<p class="reader-person-meta">' + meta.join('<span class="reader-person-dot">·</span>') + '</p>';
      if (p.role) h += '<p class="reader-person-role">' + esc(p.role) + '</p>';
      if (p.bio) h += '<p class="reader-person-bio">' + esc(p.bio) + '</p>';
      h += '</article>';
    }
    return h + '</div></section>';
  }

  /* 延伸阅读：story.related 声明的跨篇互参（ids 数组） */
  function renderRelated(story) {
    var ids = story.related || [];
    if (!ids.length) return '';
    var list = window.STORIES || [];
    var items = [];
    for (var i = 0; i < ids.length; i++) {
      for (var j = 0; j < list.length; j++) {
        if (list[j] && list[j].id === ids[i]) {
          items.push('<button type="button" class="pager-btn" data-go="read/' + esc(list[j].id) + '">' +
            esc(list[j].title || ids[i]) + ' →</button>');
          break;
        }
      }
    }
    if (!items.length) return '';
    return '<section class="reader-related" aria-label="延伸阅读">' +
      '<h2 class="reader-block-title">延伸阅读</h2><div class="reader-related-list">' +
      items.join('') + '</div></section>';
  }

  /* 上下篇：按 STORIES 顺序，经 go() 路由跳转 */
  function renderPager(story) {
    var list = window.STORIES || [];
    var idx = -1;
    for (var i = 0; i < list.length; i++) {
      if (list[i] && list[i].id === story.id) { idx = i; break; }
    }
    var prev = idx > 0 ? list[idx - 1] : null;
    var next = (idx > -1 && idx < list.length - 1) ? list[idx + 1] : null;
    var h = '<nav class="reader-pager" aria-label="上一篇下一篇">';
    h += prev
      ? '<button type="button" class="pager-btn pager-prev" data-go="read/' + esc(prev.id) + '">← 上一篇 · ' + esc(prev.title || '') + '</button>'
      : '<span class="pager-slot" aria-hidden="true"></span>';
    h += '<button type="button" class="pager-btn pager-home" data-go="home">返回目录</button>';
    h += next
      ? '<button type="button" class="pager-btn pager-next" data-go="read/' + esc(next.id) + '">下一篇 · ' + esc(next.title || '') + ' →</button>'
      : '<span class="pager-slot" aria-hidden="true"></span>';
    return h + '</nav>';
  }

  /* ============================ 交互（事件委托） ============================ */

  function scrollToEl(el, block) {
    if (!el) return;
    try { el.setAttribute('tabindex', '-1'); } catch (e) { /* 忽略 */ }
    if (typeof el.scrollIntoView === 'function') {
      el.scrollIntoView({ behavior: motionBehavior(), block: block || 'start' });
    }
    try { el.focus({ preventScroll: true }); } catch (e) { /* 忽略 */ }
  }

  function flashEl(el) {
    el.classList.add('is-flash');
    if (el.__wcFlashTimer) clearTimeout(el.__wcFlashTimer);
    el.__wcFlashTimer = setTimeout(function () { el.classList.remove('is-flash'); }, 1600);
  }

  function findSaveBtn(id) {
    var key = (window.CSS && typeof window.CSS.escape === 'function')
      ? window.CSS.escape(id)
      : String(id).replace(/["\\]/g, '\\$&');
    try { return document.querySelector('[data-save="' + key + '"]'); } catch (e) { return null; }
  }

  function setSaveState(btn, on) {
    if (!btn) return;
    btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    if (btn.classList) btn.classList.toggle('is-saved', !!on);
    btn.textContent = on ? '已收藏' : '收藏';
  }

  function handleSave(btn) {
    var id = btn.getAttribute('data-save');
    if (id == null) return;
    if (typeof window.save === 'function') window.save(id);
    var on;
    if (typeof window.saved === 'function') on = !!window.saved(id);
    else on = btn.getAttribute('aria-pressed') !== 'true';
    /* save() 可能触发整页重渲染，重新查找按钮再同步状态 */
    setSaveState(findSaveBtn(id) || btn, on);
  }

  function quizScore(scope) {
    var total = scope.querySelectorAll('.quiz-q').length;
    var done = scope.querySelectorAll('.quiz-q[data-done="1"]').length;
    var el = scope.querySelector('[data-quiz-score]');
    if (!el || !total) return;
    el.textContent = (done === total)
      ? '全部答对 ' + done + ' / ' + total + ' 题！'
      : '已答对 ' + done + ' / ' + total + ' 题';
  }

  function handleQuizOption(btn) {
    var q = btn.closest('.quiz-q');
    if (!q || q.getAttribute('data-done') === '1' || btn.disabled) return;
    var correct = parseInt(q.getAttribute('data-answer'), 10);
    if (!(correct >= 0)) correct = 0;
    var picked = parseInt(btn.getAttribute('data-quiz-opt'), 10);
    var fb = q.querySelector('[data-quiz-feedback]');
    if (picked === correct) {
      q.setAttribute('data-done', '1');
      q.classList.add('is-correct');
      btn.classList.add('is-correct');
      var opts = q.querySelectorAll('.quiz-opt');
      for (var i = 0; i < opts.length; i++) opts[i].disabled = true;
      var why = q.querySelector('.quiz-why');
      if (why) why.hidden = false;
      if (fb) fb.textContent = '回答正确！';
      var scope = q.closest('.reader-quiz');
      if (scope) quizScore(scope);
    } else {
      btn.classList.add('is-wrong');
      btn.disabled = true;
      if (fb) fb.textContent = '再想一想。';
    }
  }

  function handleQuizReset(btn) {
    var scope = btn.closest('.reader-quiz');
    if (!scope) return;
    var qs = scope.querySelectorAll('.quiz-q');
    Array.prototype.forEach.call(qs, function (q) {
      q.removeAttribute('data-done');
      q.classList.remove('is-correct');
      Array.prototype.forEach.call(q.querySelectorAll('.quiz-opt'), function (b) {
        b.disabled = false;
        b.classList.remove('is-correct', 'is-wrong');
      });
      var fb = q.querySelector('[data-quiz-feedback]');
      if (fb) fb.textContent = '';
      var why = q.querySelector('.quiz-why');
      if (why) why.hidden = true;
    });
    var el = scope.querySelector('[data-quiz-score]');
    if (el) el.textContent = '共 ' + qs.length + ' 题 · 点击选项作答';
  }

  function onClick(e) {
    var t = e.target;
    if (!t || t.nodeType !== 1 || typeof t.closest !== 'function') return;
    var el;
    if ((el = t.closest('[data-go]'))) {
      e.preventDefault();
      callGo(el.getAttribute('data-go'));
      return;
    }
    if ((el = t.closest('[data-save]'))) {
      e.preventDefault();
      handleSave(el);
      return;
    }
    if ((el = t.closest('[data-cite]'))) {
      e.preventDefault();
      var n = parseInt(el.getAttribute('data-cite'), 10);
      var target = document.getElementById('reader-src-' + n);
      if (target) { scrollToEl(target, 'center'); flashEl(target); }
      return;
    }
    if ((el = t.closest('[data-toc]'))) {
      e.preventDefault();
      scrollToEl(document.getElementById(el.getAttribute('data-toc')), 'start');
      return;
    }
    if ((el = t.closest('[data-open-image]'))) {
      e.preventDefault();
      if (typeof window.openImage === 'function') window.openImage(el.getAttribute('data-open-image'));
      return;
    }
    if ((el = t.closest('[data-fs]'))) {
      e.preventDefault();
      applyFs(el.getAttribute('data-fs'));
      return;
    }
    if ((el = t.closest('[data-quiz-opt]'))) {
      handleQuizOption(el);
      return;
    }
    if ((el = t.closest('[data-quiz-reset]'))) {
      handleQuizReset(el);
    }
  }

  /* ============================ 阅读进度 ============================ */

  var pending = false;
  function scheduleProgress() {
    if (pending) return;
    pending = true;
    var raf = window.requestAnimationFrame || function (f) { window.setTimeout(f, 16); };
    raf(function () { pending = false; updateProgress(); });
  }

  function updateProgress() {
    if (typeof document === 'undefined') return;
    var root = document.getElementById('reader-root');
    if (!root) return;
    var bar = root.querySelector('.reader-progress');
    if (!bar) return;
    var rect = root.getBoundingClientRect();
    var scrollable = rect.height - (window.innerHeight || 0);
    var p = scrollable > 4 ? (-rect.top) / scrollable : (rect.bottom <= (window.innerHeight || 0) + 4 ? 1 : 0);
    if (p < 0) p = 0;
    if (p > 1) p = 1;
    var pct = Math.round(p * 100);
    var fill = bar.querySelector('.reader-progress-fill');
    var text = bar.querySelector('.reader-progress-text');
    if (fill) fill.style.width = pct + '%';
    if (text) text.textContent = '已读 ' + pct + '%';
    bar.setAttribute('aria-valuenow', String(pct));
  }

  /* ============================ 一次性绑定 ============================ */

  function bindOnce() {
    if (window.__wcReaderBound) return;
    window.__wcReaderBound = true;
    document.addEventListener('click', onClick);
    window.addEventListener('scroll', scheduleProgress, { passive: true });
    window.addEventListener('resize', scheduleProgress);
    window.addEventListener('load', scheduleProgress);
    if (window.MutationObserver) {
      /* 主进程重渲染阅读页后自动刷新进度条 */
      new window.MutationObserver(scheduleProgress).observe(document.documentElement, { childList: true, subtree: true });
    }
    scheduleProgress();
  }

  if (typeof document !== 'undefined' && typeof window !== 'undefined') bindOnce();

  /* ============================ 对外接口 ============================ */

  window.updateReaderProgress = updateProgress;

  /*
   * renderReader(story) → HTML 字符串
   * 结构：阅读进度条 → 头部（面包屑/封面/标题/元信息/摘要/收藏）→ 目录 →
   *       正文（分节+锚点+穿插图片图注+引注跳转）→ 阅读测验 → 参考资料 → 上下篇
   */
  window.renderReader = function (story) {
    if (!story) return '';
    var sid = story.id == null ? '' : String(story.id);
    var sections = story.sections || [];
    var imgs = story.images || [];
    var sources = story.sources || [];
    var quiz = story.quiz || [];
    var nSources = sources.length;
    var fs = readFs();
    /* 预估阅读时长：正文总字数 / 400 字每分钟 */
    var chars = 0;
    for (var ci = 0; ci < sections.length; ci++) {
      var cps = sections[ci].paragraphs || [];
      for (var cj = 0; cj < cps.length; cj++) chars += String(cps[cj]).length;
    }
    var minutes = Math.max(1, Math.round(chars / 400));

    /* 封面用第一张图，其余图片均匀穿插到各节之后 */
    var coverImg = (imgs.length && imgs[0] && imgs[0].src) ? imgs[0] : null;
    var bodyImgs = coverImg ? imgs.slice(1) : imgs.slice();
    var isSaved = (typeof window.saved === 'function') ? !!window.saved(sid) : false;

    var h = '<div class="reader" id="reader-root" data-story="' + esc(sid) + '" style="--reader-fs:' + FS_PX[fs] + 'px">';

    /* 阅读进度条（填充宽度由 updateProgress 更新） */
    h += '<div class="reader-progress" role="progressbar" aria-label="阅读进度" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0">' +
      '<span class="reader-progress-fill"></span>' +
      '<span class="reader-progress-text">已读 0%</span></div>';

    /* 头部 */
    h += '<header class="reader-head">';
    h += '<nav class="reader-crumbs" aria-label="面包屑导航">';
    h += '<button type="button" class="crumb crumb-link" data-go="home">首页</button>';
    if (story.group) {
      h += '<span class="crumb-sep" aria-hidden="true">›</span><span class="crumb">' + esc(story.group) + '</span>';
    }
    h += '<span class="crumb-sep" aria-hidden="true">›</span>' +
      '<span class="crumb crumb-current" aria-current="page">' + esc(story.title || '') + '</span>';
    h += '</nav>';
    if (coverImg) h += renderCover(coverImg, story);
    h += '<h1 class="reader-title">' + esc(story.title || '') + '</h1>';
    h += '<p class="reader-meta">';
    if (story.place) h += '<span class="reader-chip reader-chip-place">地点 · ' + esc(story.place) + '</span>';
    if (story.period) h += '<span class="reader-chip reader-chip-period">时期 · ' + esc(story.period) + '</span>';
    h += '<span class="reader-chip reader-chip-read">约 ' + minutes + ' 分钟</span>';
    h += '</p>';
    if (story.summary) h += '<p class="reader-summary">' + esc(story.summary) + '</p>';
    h += '<div class="reader-actions">' +
      '<button type="button" class="reader-save' + (isSaved ? ' is-saved' : '') + '" data-save="' + esc(sid) +
      '" aria-pressed="' + (isSaved ? 'true' : 'false') + '">' + (isSaved ? '已收藏' : '收藏') + '</button>' +
      '<span class="reader-fs" role="group" aria-label="正文字号">' +
      ['0', '1', '2'].map(function (k) {
        return '<button type="button" class="fs-btn' + (k === fs ? ' is-on' : '') + '" data-fs="' + k +
          '" aria-pressed="' + (k === fs ? 'true' : 'false') + '" title="字号·' + FS_LABEL[k] + '">' + FS_LABEL[k] + '</button>';
      }).join('') +
      '</span></div>';
    h += '</header>';

    /* 章节目录 */
    h += renderToc(sections, sid, quiz.length > 0, nSources > 0);

    /* 正文：分节 + 锚点 + 穿插图片 */
    h += '<div class="reader-body">';
    var m = sections.length;
    if (!m) {
      for (var j = 0; j < bodyImgs.length; j++) h += renderFigure(bodyImgs[j], j + 2, story.title);
    } else {
      var slots = [];
      for (var s = 0; s < m; s++) slots.push([]);
      var n = bodyImgs.length;
      for (var k = 0; k < n; k++) {
        var pos = Math.floor((k * m) / n);
        if (pos >= m) pos = m - 1;
        slots[pos].push(renderFigure(bodyImgs[k], k + 2, story.title));
      }
      for (var i = 0; i < m; i++) {
        h += renderSection(sections[i], i, sid, nSources, slots[i].join(''));
      }
    }
    h += '</div>';

    /* 人物志 / 测验 / 参考资料 / 上下篇 */
    h += renderPeople(story);
    if (quiz.length) h += renderQuiz(quiz);
    if (nSources) h += renderSources(sources);
    h += renderRelated(story);
    h += renderPager(story);

    return h + '</div>';
  };
})();
