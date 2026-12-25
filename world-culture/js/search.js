/*!
 * search.js —— 《世界人的一天》全站搜索
 *
 * 用法：在页面中以普通 <script src="js/search.js"></script> 加载（index.html 已引用），
 * file:// 下可直接使用。本文件不写样式、不依赖构建工具、不发起任何网络请求。
 *
 * 依赖主进程提供的全局：
 *   - window.STORIES   文章数组（字段 id/title/place/period/summary/sections/events/quiz/sources/group/images）
 *   - esc(s)           HTML 转义（缺失时使用内置兜底）
 *   - go(route)        路由跳转（read/<id>、gallery、timeline、saved、home）。
 *                      本文件的结果链接采用与 app.js 一致的原生 <a href="#read/<id>">
 *                      哈希路由（go 即 location.hash = route），无需显式调用。
 *
 * 暴露：
 *   - window.findStories(query)   全文检索，返回匹配文章对象数组（STORIES 中的原对象，
 *                                 按相关性排序；空关键词或无匹配返回 []）
 *   - window.searchResults(query) 返回搜索结果页 HTML 字符串（命中段落 + 高亮 + 章节跳转），
 *                                 供主进程插入路由容器（app.js 的 search 路由直接调用）
 *   - window.SEARCH_SECTION_JUMP  章节跳转信号 { id, section }（见下方约定，可为 null）
 *
 * 检索规则：
 *   - 全文范围：标题、摘要、地点、年代、分组 group、主题 theme、文章 id、章节标题与
 *     正文段落、年表 events、测验 quiz（含选项与解析）、资料来源 sources、
 *     图片说明 images（caption/detail/credit）。
 *   - 多关键词：以空格分词（中英文标点一律视为分隔符），命中任意词即收录；
 *     排序为：命中全部关键词 → 命中章节数更多（匹配章节优先）→ 综合得分 → 原顺序。
 *   - 标点兼容：，。、！？《》「」·—… 等中英文标点规范化为分隔符；
 *     全角字母数字经 NFKC 归一为半角后再匹配。
 *   - 大小写兼容：统一转小写后做子串匹配。
 *
 * 章节跳转约定：
 *   结果中的章节链接形如 <a href="#read/<id>" data-section="<章节序号，从0开始>">。
 *   点击后：
 *     1) 原生哈希路由打开文章（与 go('read/<id>') 等价，不阻止默认行为）；
 *     2) 本文件写入 window.SEARCH_SECTION_JUMP = { id, section }，并轮询等待
 *        reader.js 渲染出章节 DOM（#reader-sec-<id>-<i>，兜底 .reader-section[i]），
 *        找到后 scrollIntoView 滚动到对应章节（尊重 prefers-reduced-motion）。
 *   文章页若要自行接管滚动，可读取并清除 window.SEARCH_SECTION_JUMP。
 *
 * 本文件不写样式；类名约定：
 *   .search-results .search-count .search-empty .search-empty-tip
 *   .search-card .search-card-title .search-card-meta .search-card-summary .search-card-link
 *   .search-meta-place .search-meta-period .search-meta-group .search-meta-dot
 *   .search-card-sections .search-hit .search-hit-title .search-hit-text .search-hit-more
 *   .search-hit-none .search-hit-link .search-card-more-sections
 *   mark.search-hl（命中词高亮）
 */
(function () {
  'use strict';

  // ---------- 可调参数 ----------

  var WEIGHT = {
    title: 40,          // 标题
    summary: 16,        // 摘要
    place: 12,          // 地点
    period: 12,         // 年代
    group: 8,           // 分组（世界风俗/欧洲历史/跨洲贸易）
    theme: 8,           // 主题（catalog.js 补充的 theme 字段）
    id: 6,              // 文章 id
    sectionTitle: 10,   // 章节标题
    paragraph: 6,       // 命中段落（每命中一段计一次）
    event: 5,           // 年表 events
    quiz: 5,            // 测验 quiz（含选项与解析）
    source: 5,          // 资料来源 sources
    image: 4            // 图片说明 images
  };

  var MAX_TOKENS = 12;            // 关键词上限（超出部分忽略）
  var MAX_SECTIONS_PER_CARD = 4;  // 每篇文章最多展示的命中章节数
  var MAX_PARAS_PER_SECTION = 3;  // 每个章节最多展示的命中段落数
  var SNIPPET_LIMIT = 150;        // 摘要/段落预览的截断长度
  var SNIPPET_BEFORE = 50;        // 截断时命中位置之前保留的字数
  var SNIPPET_AFTER = 100;        // 截断时命中位置之后保留的字数
  var QUERY_DISPLAY_MAX = 30;     // 结果页回显关键词的最大长度
  var SCROLL_RETRY = 50;          // 等待文章页渲染的轮询次数
  var SCROLL_RETRY_MS = 50;       // 轮询间隔（毫秒）

  var CJK_RE = /[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff]/;

  // ---------- 基础工具 ----------

  function stories() {
    var s = window.STORIES;
    return (s && typeof s.length === 'number') ? s : [];
  }

  function str(v) {
    return (v === null || v === undefined) ? '' : String(v);
  }

  // 优先使用全局 esc；缺失或异常时退回本地实现，保证不炸页面。
  function e(v) {
    var s = str(v);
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

  // ---------- 文本规范化（标点与大小写兼容） ----------

  // 检索时一律视为分隔符的标点/符号码点。
  function isPunctCode(code) {
    return (
      (code >= 0x0021 && code <= 0x002f) ||  // ! " # $ % & ' ( ) * + , - . /
      (code >= 0x003a && code <= 0x0040) ||  // : ; < = > ? @
      (code >= 0x005b && code <= 0x0060) ||  // [ \ ] ^ _ `
      (code >= 0x007b && code <= 0x007e) ||  // { | } ~
      code === 0x00ad ||  // 软连字符
      code === 0x00a1 ||  // ¡
      code === 0x00a7 ||  // §
      code === 0x00b6 ||  // ¶
      code === 0x00b7 ||  // ·（中文常用间隔号）
      code === 0x00bb ||  // »
      code === 0x00bf ||  // ¿
      (code >= 0x2000 && code <= 0x206f) ||  // 常用标点：– — ‘ ’ “ ” … 等
      (code >= 0x2e00 && code <= 0x2e7f) ||  // 补充标点
      (code >= 0x3000 && code <= 0x303f && code !== 0x3007) || // 中文标点：、。《》「」等（〇保留，用于年份）
      (code >= 0xfe10 && code <= 0xfe1f) ||  // 竖排形式
      (code >= 0xfe30 && code <= 0xfe4f) ||  // CJK 兼容形式
      (code >= 0xfe50 && code <= 0xfe6e) ||  // 小形式变体
      code === 0xfeff ||  // 零宽不换行空格
      (code >= 0xff01 && code <= 0xff0f) ||  // 全角标点（NFKC 通常已归一，此为兜底）
      (code >= 0xff1a && code <= 0xff20) ||
      (code >= 0xff3b && code <= 0xff40) ||
      (code >= 0xff5b && code <= 0xff65)
    );
  }

  // 规范化：转小写（大小写兼容）→ NFKC（全角字母数字归一为半角）→
  // 标点替换为空格（标点兼容）→ 压缩空白。
  function normalize(text) {
    var s = str(text).toLowerCase();
    if (typeof s.normalize === 'function') {
      try { s = s.normalize('NFKC'); } catch (err) { /* 老环境跳过 */ }
    }
    var out = '';
    for (var i = 0; i < s.length; i++) {
      out += isPunctCode(s.charCodeAt(i)) ? ' ' : s.charAt(i);
    }
    return out.replace(/\s+/g, ' ').trim();
  }

  // ---------- 分词 ----------

  // 规范化后按空格分词；去重；纯外文/数字词至少 2 字符（避免单字母噪音），
  // 含中文的单字保留（如「茶」「墙」）。
  function tokenize(query) {
    var normalized = normalize(query);
    if (!normalized) return [];
    var parts = normalized.split(' ');
    var tokens = [];
    for (var i = 0; i < parts.length; i++) {
      var tok = parts[i];
      if (!tok) continue;
      if (!CJK_RE.test(tok) && tok.length < 2) continue;
      if (tokens.indexOf(tok) !== -1) continue;
      tokens.push(tok);
      if (tokens.length >= MAX_TOKENS) break;
    }
    return tokens;
  }

  // ---------- 匹配与排序 ----------

  function matchStory(story, tokens, order) {
    var score = 0;
    var tokenHit = [];
    for (var t = 0; t < tokens.length; t++) tokenHit.push(false);
    function markToken(i) { tokenHit[i] = true; }

    // 元信息字段
    var nTitle = normalize(story.title);
    var nSummary = normalize(story.summary);
    var nPlace = normalize(story.place);
    var nPeriod = normalize(story.period);
    var nGroup = normalize(story.group);
    var nTheme = normalize(story.theme);
    var nId = normalize(story.id);
    var titleHit = false;

    for (var ti = 0; ti < tokens.length; ti++) {
      var tok = tokens[ti];
      if (nTitle.indexOf(tok) !== -1) { score += WEIGHT.title; titleHit = true; markToken(ti); }
      if (nSummary.indexOf(tok) !== -1) { score += WEIGHT.summary; markToken(ti); }
      if (nPlace.indexOf(tok) !== -1) { score += WEIGHT.place; markToken(ti); }
      if (nPeriod.indexOf(tok) !== -1) { score += WEIGHT.period; markToken(ti); }
      if (nGroup.indexOf(tok) !== -1) { score += WEIGHT.group; markToken(ti); }
      if (nTheme.indexOf(tok) !== -1) { score += WEIGHT.theme; markToken(ti); }
      if (nId.indexOf(tok) !== -1) { score += WEIGHT.id; markToken(ti); }
    }

    // 章节：记录命中章节与命中段落（「匹配章节优先」的依据）
    var sections = Array.isArray(story.sections) ? story.sections : [];
    var sectionHits = [];
    for (var si = 0; si < sections.length; si++) {
      var sec = sections[si] || {};
      var paras = Array.isArray(sec.paragraphs) ? sec.paragraphs : [];
      var nSecTitle = normalize(sec.title);
      var nParas = [];
      for (var pn = 0; pn < paras.length; pn++) nParas.push(normalize(paras[pn]));

      var secTitleHit = false;
      var paraHit = [];
      var paraCount = 0;
      for (var ph = 0; ph < paras.length; ph++) paraHit.push(false);

      for (var tj = 0; tj < tokens.length; tj++) {
        var tokj = tokens[tj];
        if (!secTitleHit && nSecTitle.indexOf(tokj) !== -1) secTitleHit = true;
        for (var pk = 0; pk < nParas.length; pk++) {
          if (paraHit[pk]) continue;
          if (nParas[pk].indexOf(tokj) !== -1) {
            paraHit[pk] = true;
            paraCount++;
            markToken(tj);
          }
        }
      }

      if (secTitleHit || paraCount > 0) {
        score += (secTitleHit ? WEIGHT.sectionTitle : 0) + paraCount * WEIGHT.paragraph;
        var hitParas = [];
        for (var pp = 0; pp < paras.length; pp++) {
          if (paraHit[pp]) hitParas.push({ index: pp, text: paras[pp] });
        }
        sectionHits.push({
          index: si,
          title: str(sec.title) || ('第' + (si + 1) + '节'),
          titleHit: secTitleHit,
          paragraphs: hitParas
        });
      }
    }

    // 年表 / 测验 / 资料 / 图片说明：整块参与全文检索
    function auxHit(rawText, weight) {
      var n = normalize(rawText);
      if (!n) return;
      var hit = false;
      for (var ak = 0; ak < tokens.length; ak++) {
        if (n.indexOf(tokens[ak]) !== -1) { hit = true; markToken(ak); }
      }
      if (hit) score += weight;
    }

    var eventParts = [];
    var events = Array.isArray(story.events) ? story.events : [];
    for (var ei = 0; ei < events.length; ei++) {
      var ev = events[ei] || {};
      eventParts.push(str(ev.date), str(ev.label));
    }
    auxHit(eventParts.join(' '), WEIGHT.event);

    var quizParts = [];
    var quiz = Array.isArray(story.quiz) ? story.quiz : [];
    for (var qi = 0; qi < quiz.length; qi++) {
      var qz = quiz[qi] || {};
      quizParts.push(str(qz.q));
      if (Array.isArray(qz.options)) {
        for (var oi = 0; oi < qz.options.length; oi++) quizParts.push(str(qz.options[oi]));
      }
      quizParts.push(str(qz.why));
    }
    auxHit(quizParts.join(' '), WEIGHT.quiz);

    var sourceParts = [];
    var sources = Array.isArray(story.sources) ? story.sources : [];
    for (var fi = 0; fi < sources.length; fi++) {
      var src = sources[fi] || {};
      sourceParts.push(str(src.name), str(src.url));
    }
    auxHit(sourceParts.join(' '), WEIGHT.source);

    var imageParts = [];
    var images = Array.isArray(story.images) ? story.images : [];
    for (var mi = 0; mi < images.length; mi++) {
      var img = images[mi] || {};
      imageParts.push(str(img.caption), str(img.detail), str(img.credit));
    }
    auxHit(imageParts.join(' '), WEIGHT.image);

    // 至少命中一个关键词才收录；同时记录是否命中全部关键词
    var matchedAny = false;
    var allTokens = true;
    for (var m = 0; m < tokenHit.length; m++) {
      if (tokenHit[m]) matchedAny = true; else allTokens = false;
    }
    if (!matchedAny) return null;

    // 命中段落多的章节排前面（匹配章节优先）
    sectionHits.sort(function (a, b) {
      if (a.paragraphs.length !== b.paragraphs.length) return b.paragraphs.length - a.paragraphs.length;
      if (a.titleHit !== b.titleHit) return a.titleHit ? -1 : 1;
      return a.index - b.index;
    });

    return {
      story: story,
      order: order,
      score: score,
      titleHit: titleHit,
      allTokens: allTokens,
      sections: sectionHits
    };
  }

  function compareResults(a, b) {
    if (a.allTokens !== b.allTokens) return a.allTokens ? -1 : 1;                                  // 命中全部关键词优先
    if (a.sections.length !== b.sections.length) return b.sections.length - a.sections.length;     // 匹配章节优先
    if (a.score !== b.score) return b.score - a.score;                                             // 综合得分
    return a.order - b.order;                                                                      // 保持原顺序
  }

  function analyze(query) {
    var tokens = tokenize(query);
    var list = stories();
    var results = [];
    if (!tokens.length) return { tokens: tokens, results: results };
    for (var i = 0; i < list.length; i++) {
      if (!list[i]) continue;
      var r = matchStory(list[i], tokens, i);
      if (r) results.push(r);
    }
    results.sort(compareResults);
    return { tokens: tokens, results: results };
  }

  // ---------- HTML 输出 ----------

  function escapeRegExp(s) {
    return String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  function makeRegex(tokens) {
    if (!tokens || !tokens.length) return null;
    var pattern = '';
    for (var i = 0; i < tokens.length; i++) {
      pattern += (i ? '|' : '') + escapeRegExp(tokens[i]);
    }
    try { return new RegExp(pattern, 'gi'); } catch (err) { return null; }
  }

  // 在原文上高亮关键词（token 已去标点，直接对原文做不区分大小写匹配）
  function highlight(text, re) {
    var s = str(text);
    if (!s) return '';
    if (!re) return e(s);
    var out = '';
    var last = 0;
    var m;
    re.lastIndex = 0;
    while ((m = re.exec(s)) !== null) {
      if (m[0] === '') { re.lastIndex += 1; continue; }
      out += e(s.slice(last, m.index)) + '<mark class="search-hl">' + e(m[0]) + '</mark>';
      last = m.index + m[0].length;
    }
    return out + e(s.slice(last));
  }

  // 长段落截断：围绕第一个命中位置取窗口，两端补省略号
  function snippet(text, re) {
    var s = str(text);
    if (s.length <= SNIPPET_LIMIT) return s;
    var idx = -1;
    var matchLen = 0;
    if (re) {
      re.lastIndex = 0;
      var m = re.exec(s);
      if (m) { idx = m.index; matchLen = m[0].length; }
    }
    if (idx < 0) return s.slice(0, SNIPPET_LIMIT) + '……';
    var start = Math.max(0, idx - SNIPPET_BEFORE);
    var end = Math.min(s.length, idx + matchLen + SNIPPET_AFTER);
    var out = '';
    if (start > 0) out += '……';
    out += s.slice(start, end);
    if (end < s.length) out += '……';
    return out;
  }

  function displayQuery(raw) {
    var s = str(raw);
    if (s.length > QUERY_DISPLAY_MAX) s = s.slice(0, QUERY_DISPLAY_MAX) + '…';
    return e(s);
  }

  function renderCard(result, re) {
    var story = result.story || {};
    var id = str(story.id);
    var route = 'read/' + id;
    var html = '<article class="search-card">';

    html += '<h3 class="search-card-title"><a href="#' + attr(route) + '">' +
      highlight(story.title, re) + '</a></h3>';

    var meta = [];
    if (story.place) meta.push('<span class="search-meta-place">' + highlight(story.place, re) + '</span>');
    if (story.period) meta.push('<span class="search-meta-period">' + highlight(story.period, re) + '</span>');
    if (story.group) meta.push('<span class="search-meta-group">' + highlight(story.group, re) + '</span>');
    if (meta.length) {
      html += '<p class="search-card-meta">' + meta.join('<span class="search-meta-dot">·</span>') + '</p>';
    }

    if (story.summary) {
      html += '<p class="search-card-summary">' + highlight(snippet(story.summary, re), re) + '</p>';
    }

    if (result.sections.length) {
      html += '<div class="search-card-sections">';
      var shownSections = Math.min(result.sections.length, MAX_SECTIONS_PER_CARD);
      for (var s = 0; s < shownSections; s++) {
        var sec = result.sections[s];
        html += '<section class="search-hit">';
        html += '<h4 class="search-hit-title"><a href="#' + attr(route) + '" data-section="' + sec.index + '">' +
          highlight(sec.title, re) + '</a></h4>';
        var shownParas = Math.min(sec.paragraphs.length, MAX_PARAS_PER_SECTION);
        for (var p = 0; p < shownParas; p++) {
          html += '<p class="search-hit-text">' + highlight(snippet(sec.paragraphs[p].text, re), re) + '</p>';
        }
        if (sec.paragraphs.length > shownParas) {
          html += '<p class="search-hit-more">本节还有 ' +
            (sec.paragraphs.length - shownParas) + ' 处相关内容……</p>';
        }
        html += '<a class="search-hit-link" href="#' + attr(route) + '" data-section="' + sec.index +
          '">阅读本节 →</a>';
        html += '</section>';
      }
      if (result.sections.length > shownSections) {
        html += '<p class="search-card-more-sections">另有 ' +
          (result.sections.length - shownSections) + ' 个章节包含相关内容，打开文章可全部查看。</p>';
      }
      html += '</div>';
    } else {
      html += '<p class="search-hit-none">仅在标题、摘要或资料中命中，打开文章查看全文。</p>';
    }

    html += '<a class="search-card-link" href="#' + attr(route) + '">阅读全文 →</a>';
    html += '</article>';
    return html;
  }

  // ---------- 对外 API ----------

  /**
   * 全文检索：返回匹配文章对象数组（STORIES 中的原对象），按相关性排序。
   * 排序：命中全部关键词 → 命中章节数（匹配章节优先）→ 综合得分 → 原顺序。
   * 空关键词或无匹配时返回 []。
   */
  window.findStories = function (query) {
    var results = analyze(query).results;
    var list = [];
    for (var i = 0; i < results.length; i++) list.push(results[i].story);
    return list;
  };

  /**
   * 返回搜索结果页 HTML 字符串：命中段落 + 关键词高亮 + 章节跳转链接。
   * 由主进程插入路由容器（app.js 的 search 路由直接调用本函数）。
   * 任何异常都不向外抛出，保证页面不炸。
   */
  window.searchResults = function (query) {
    try {
      var raw = str(query).trim();
      var analysis = analyze(raw);
      var tokens = analysis.tokens;
      var results = analysis.results;

      if (!tokens.length) {
        return '<div class="search-empty"><p>输入关键词，即可检索全库 ' + stories().length +
          ' 篇文章的标题、正文、年表与问答题。</p></div>';
      }
      if (!results.length) {
        return '<div class="search-empty"><p>没有找到与「' + displayQuery(raw) + '」相关的内容。</p>' +
          '<p class="search-empty-tip">可以试试更短的关键词，或换个说法再搜一次。</p></div>';
      }

      var re = makeRegex(tokens);
      var html = '<div class="search-results">';
      html += '<p class="search-count">共找到 <strong>' + results.length + '</strong> 篇与「' +
        displayQuery(raw) + '」相关的文章</p>';
      for (var i = 0; i < results.length; i++) html += renderCard(results[i], re);
      html += '</div>';
      return html;
    } catch (err) {
      return '<div class="search-empty"><p>搜索遇到了一点问题，请换个关键词再试试。</p></div>';
    }
  };

  // ---------- 章节跳转 ----------
  // 结果中的章节链接：<a href="#read/<id>" data-section="<序号>">
  // 原生哈希路由负责打开文章（与 go('read/<id>') 等价，不阻止默认行为）；
  // 这里再补一步滚动：记录信号并轮询等待 reader.js 渲染出章节 DOM。

  window.SEARCH_SECTION_JUMP = null;

  function prefersReducedMotion() {
    try {
      if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return true;
    } catch (err) { /* 忽略不支持的环境 */ }
    return false;
  }

  function findSectionEl(id, index) {
    if (typeof document === 'undefined' || !document.getElementById) return null;
    var el = document.getElementById('reader-sec-' + id + '-' + index);
    if (el) return el;
    var secs = document.querySelectorAll ? document.querySelectorAll('.reader-section') : [];
    return (secs && secs.length > index) ? secs[index] : null;
  }

  function scheduleSectionScroll(id, index) {
    var attempts = 0;
    function tick() {
      attempts++;
      var el = findSectionEl(id, index);
      if (el && typeof el.scrollIntoView === 'function') {
        el.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start' });
        return;
      }
      if (attempts < SCROLL_RETRY) setTimeout(tick, SCROLL_RETRY_MS);
    }
    setTimeout(tick, 0);
  }

  function onDocumentClick(event) {
    var ev = event || window.event;
    if (!ev) return;
    if (typeof ev.button === 'number' && ev.button !== 0) return;      // 只响应主键
    if (ev.ctrlKey || ev.metaKey || ev.shiftKey || ev.altKey) return;   // 保留新标签页等默认行为

    var node = ev.target || ev.srcElement;
    var el = null;
    while (node && node !== document) {
      if (node.nodeType === 1 && node.getAttribute && node.getAttribute('data-section') !== null) {
        el = node;
        break;
      }
      node = node.parentNode;
    }
    if (!el) return;

    var m = /^#read\/(.+)$/.exec(el.getAttribute('href') || '');
    if (!m) return;
    var index = parseInt(el.getAttribute('data-section'), 10);
    if (isNaN(index) || index < 0) return;

    var id;
    try { id = decodeURIComponent(m[1]); } catch (err) { id = m[1]; }
    window.SEARCH_SECTION_JUMP = { id: id, section: index };
    scheduleSectionScroll(id, index);
  }

  var clickBound = false;
  function bindJumpHandler() {
    if (clickBound || typeof document === 'undefined' || !document.addEventListener) return;
    clickBound = true;
    document.addEventListener('click', onDocumentClick, false);
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', bindJumpHandler, false);
    } else {
      bindJumpHandler();
    }
  }
})();
