/* app.js — 应用外壳：hash 路由、页面渲染、章节树、搜索、测验、进度与收藏 */
window.CW = window.CW || {};
CW.app = (function () {
  const R = CW.render, esc = R.esc;
  const D = () => window.COURSE_DATA || {};
  const LS_KEY = "cw.v1.state";

  /* ---------- 进度状态（localStorage） ---------- */
  function loadState() {
    try {
      const s = JSON.parse(localStorage.getItem(LS_KEY));
      if (s && typeof s === "object") return Object.assign({ sections: {}, quizzes: {}, bookmarks: [], last: null }, s);
    } catch (e) { /* 损坏则重置 */ }
    return { sections: {}, quizzes: {}, bookmarks: [], last: null };
  }
  const state = loadState();
  function save() { try { localStorage.setItem(LS_KEY, JSON.stringify(state)); } catch (e) { /* 隐私模式忽略 */ } }

  /* ---------- 数据访问 ---------- */
  function course() { return D().course; }
  function chapters() { return course().chapters.map(id => D()[id]).filter(Boolean); }
  function chByNum(n) { return chapters().find(c => c.num === n); }
  function secById(ch, sid) { return (ch.sections || []).find(s => s.id === sid); }
  function totalSections() { return chapters().reduce((s, c) => s + (c.sections || []).length, 0); }
  function totalQuiz() { return chapters().reduce((s, c) => s + (c.quiz || []).length, 0); }
  function flatSections() {
    const out = [];
    chapters().forEach(c => (c.sections || []).forEach(s => out.push({ ch: c, sec: s })));
    return out;
  }
  function glossaryAll() {
    const out = [];
    chapters().forEach(c => {
      const seen = new Set();
      (c.sections || []).forEach(s => {
        (s.glossary || []).forEach(g => {
          if (g && g.term && !seen.has(g.term)) { seen.add(g.term); out.push(Object.assign({ ch: c, sec: s }, g)); }
        });
        (s.blocks || []).forEach(b => {
          if (b.t === "term" && b.term && !seen.has(b.term)) { seen.add(b.term); out.push({ ch: c, sec: s, term: b.term, en: b.en, def: b.def }); }
        });
      });
    });
    return out;
  }

  /* ---------- 小工具 ---------- */
  const $ = (s, el) => (el || document).querySelector(s);
  function pagesRead() { return Object.keys(state.sections).length; }
  function chapterDone(c) { return (c.sections || []).every(s => state.sections[c.id + "/" + s.id]); }
  function quizBest(n) { const q = state.quizzes["ch" + n]; return q ? q.best : null; }

  function crumbs(items) {
    return `<nav class="crumbs" aria-label="面包屑">${items.map((it, i) =>
      (i ? '<span class="sep">/</span>' : "") + (it.href ? `<a href="${it.href}">${esc(it.label)}</a>` : esc(it.label))
    ).join("")}</nav>`;
  }

  /* ---------- 侧边栏 ---------- */
  function sidebar(current) {
    const ch = current && current.chNum ? chByNum(current.chNum) : null;
    let toolLinks = [
      { href: "#/", label: "首页", key: "home" },
      { href: "#/case", label: "贯穿案例：一次网页访问的旅程", key: "case" },
      { href: "#/labs", label: "课堂实验", key: "labs" },
      { href: "#/glossary", label: "术语索引", key: "glossary" },
      { href: "#/search", label: "全文搜索", key: "search" },
      { href: "#/bookmarks", label: "我的收藏" + (state.bookmarks.length ? "（" + state.bookmarks.length + "）" : ""), key: "bookmarks" },
    ];
    const cur = (current && current.view) || "";
    let html = `<div class="brand">
      <div class="b-kicker">中文交互学习网站</div>
      <div class="b-title">${esc(course().title)}</div>
      <div class="b-sub">依据课程课件构建 · 离线可用</div>
    </div>
    <div class="side-search">
      <form id="side-search-form" role="search" aria-label="站内搜索">
        <input id="side-search-input" type="search" placeholder="搜索章节、概念、术语…" aria-label="搜索全站内容">
      </form>
      <div class="hint">按 <kbd>/</kbd> 快速聚焦搜索框</div>
    </div>
    <nav class="nav-sec nav-tools" aria-label="功能导航">
      <span class="nav-label">学习工具</span>
      ${toolLinks.map(t => `<a href="${t.href}" ${cur === t.key || (t.key === "home" && cur === "") ? 'aria-current="page"' : ""}>${esc(t.label)}</a>`).join("")}
    </nav>
    <nav class="nav-sec" aria-label="章节树">
      <span class="nav-label">课程章节（${chapters().length} 章）</span>
      <ul class="chtree">`;
    chapters().forEach(c => {
      const isCur = ch && ch.id === c.id;
      html += `<li>
        <a class="ch-link ${isCur ? "current" : ""}" href="#/ch${c.num}" ${isCur ? 'aria-current="page"' : ""}>
          <span class="ch-num">${String(c.num).padStart(2, "0")}</span>
          <span>${esc(c.title)}</span>
          <span class="ch-pages">p.${c.pageRange[0]}–${c.pageRange[1]}</span>
        </a>`;
      if (isCur) {
        html += `<ul class="sec-links">`;
        (c.sections || []).forEach((s, i) => {
          const isCurSec = current.secId === s.id;
          const read = state.sections[c.id + "/" + s.id] ? "read" : "";
          html += `<li><a href="#/ch${c.num}/${s.id}" class="${read}" ${isCurSec ? 'aria-current="page"' : ""}><span>${i + 1}. ${esc(s.title)}</span></a></li>`;
        });
        const qBest = quizBest(c.num);
        html += `<li><a href="#/ch${c.num}/quiz" ${current.view === "quiz" ? 'aria-current="page"' : ""}>本章自测${qBest != null ? "（最好 " + qBest + "/" + (c.quiz || []).length + "）" : ""}</a></li>`;
        (c.labs || []).forEach(lid => {
          const lab = CW.labs && CW.labs[lid];
          if (lab) html += `<li><a href="#/labs/${lab.id}">实验：${esc(lab.title)}</a></li>`;
        });
        html += `</ul>`;
      }
      html += `</li>`;
    });
    html += `</ul></nav>
    <div class="nav-sec"><span class="nav-label">学习进度</span>
      <div style="padding:0 10px;font-size:13px;color:var(--muted)">
        已学节数 <b style="color:var(--accent-deep)">${pagesRead()}</b> / ${totalSections()}<br>
        收藏 <a href="#/bookmarks" style="color:var(--accent-deep)"><b>${state.bookmarks.length}</b> 条 →</a>
      </div>
    </div>`;
    return html;
  }

  function renderShell(current) {
    document.body.classList.remove("nav-open");
    $("#sidebar").innerHTML = sidebar(current);
    const tbCrumb = $("#tb-crumb");
    if (tbCrumb) tbCrumb.textContent = current && current.crumb ? current.crumb : "";
    // 侧栏搜索
    const f = $("#side-search-form");
    if (f) f.addEventListener("submit", (e) => {
      e.preventDefault();
      const q = $("#side-search-input").value.trim();
      location.hash = "#/search" + (q ? "?q=" + encodeURIComponent(q) : "");
    });
  }

  /* ---------- 页面：首页 ---------- */
  function pageHome() {
    const last = state.last && state.last.route ? state.last.route : null;
    const stages = course().case.stages;
    let html = `<section class="hero">
      <h1>${esc(course().title)}</h1>
      <p class="hero-sub">${esc(course().subtitle)} · 依据八份课程课件构建，覆盖 ${chapters().length} 章 ${totalSections()} 节，含交互实验、原创自测与贯穿案例</p>
      <div class="hero-actions">
        <a class="btn btn-primary" href="#/ch1">开始第 1 章：Internet 概述</a>
        ${last ? `<a class="btn btn-ghost" href="${last}">继续学习：${esc(lastLabel(last))}</a>` : ""}
        <a class="btn btn-ghost" href="#/case">贯穿案例</a>
      </div>
    </section>
    <div class="home-stats">
      <span><b>${chapters().length}</b>章</span>
      <span><b>${totalSections()}</b>节</span>
      <span><b>${totalQuiz()}</b>道自测题</span>
      <span><b>${Object.keys(CW.labs || {}).length}</b>个交互实验</span>
      <span><b>${glossaryAll().length}</b>条术语</span>
    </div>
    <h2 class="sec-title">一次网页访问的旅程（贯穿案例）</h2>
    <div class="case-strip" role="list">
      ${stages.map((st, i) => `<div class="case-stop" role="listitem">
        <span class="cs-num">第 ${i + 1} 站 · 第 ${st.ch.replace("ch", "")} 章</span>
        <a href="#/ch${st.ch.replace("ch", "")}"><span class="cs-title">${esc(st.title)}</span></a>
      </div>`).join("")}
    </div>
    <h2 class="sec-title">课程章节</h2>
    <div class="ch-cards">
      ${chapters().map(c => `<a class="ch-card" href="#/ch${c.num}">
        ${chapterDone(c) ? '<span class="cc-done">已学完</span>' : ""}
        <span class="cc-top"><span class="cc-num">${String(c.num).padStart(2, "0")}</span><span class="cc-title">${esc(c.title)}</span></span>
        <span class="cc-desc">${esc(c.tagline)}</span>
        <span class="cc-meta">原课件 ${esc(c.sourceFile)} · pp.${c.pageRange[0]}–${c.pageRange[1]} · ${(c.sections || []).length} 节 · ${(c.quiz || []).length} 题</span>
      </a>`).join("")}
    </div>
    <p class="foot-note">本站为课程学习网站：正文为原创中文解释与例题；协议细节以 IETF RFC 原文为准（每节末列出可点击来源）。课件页码均指原始 PPT 物理页。学习进度与收藏仅保存在本机浏览器。</p>`;
    return { html, crumb: "首页" };
  }
  function lastLabel(route) {
    const m = route.match(/^#\/ch(\d+)(\/(s\d+)|\/quiz)?/);
    if (m) {
      const c = chByNum(+m[1]); if (!c) return route;
      if (m[3]) { const s = secById(c, m[3]); return `第 ${c.num} 章 · ${s ? s.title : m[3]}`; }
      if (m[2] === "/quiz") return `第 ${c.num} 章自测`;
      return `第 ${c.num} 章 ${c.title}`;
    }
    if (route.startsWith("#/labs/")) { const l = CW.labs[route.split("/")[2]]; return l ? "实验：" + l.title : "课堂实验"; }
    if (route.startsWith("#/labs")) return "课堂实验";
    if (route.startsWith("#/case")) return "贯穿案例";
    if (route.startsWith("#/glossary")) return "术语索引";
    if (route.startsWith("#/search")) return "全文搜索";
    if (route.startsWith("#/bookmarks")) return "我的收藏";
    return "首页";
  }

  /* ---------- 页面：章概览 ---------- */
  function pageChapter(n) {
    const c = chByNum(n);
    if (!c) return notFound("第 " + n + " 章");
    const best = quizBest(n);
    let html = crumbs([{ label: "首页", href: "#/" }, { label: "第 " + n + " 章 " + c.title }]) + `
    <header class="page-head">
      <span class="ph-kicker">第 ${n} 章 · 原课件 pp.${c.pageRange[0]}–${c.pageRange[1]}</span>
      <h1 tabindex="-1">${esc(c.title)}</h1>
      <div class="ph-meta"><span>原课件：${esc(c.sourceFile)}</span><span class="mono">${(c.sections || []).length} 节 · ${(c.quiz || []).length} 道自测</span></div>
      <p class="ph-tagline">${esc(c.tagline)}</p>
    </header>
    <div class="objectives"><h2>学习目标</h2><ul>${(c.objectives || []).map(o => `<li>${R.inline(o)}</li>`).join("")}</ul></div>
    ${c.caseStage ? `<div class="note note-extra"><span class="note-tag">贯穿案例</span><span class="note-title">${esc(c.caseStage.title)}</span><p>${R.inline(c.caseStage.text)}</p></div>` : ""}
    <h2 class="sec-title">本节目录</h2>
    <ul class="sec-list">
      ${(c.sections || []).map((s, i) => `<li><a class="sec-card ${state.sections[c.id + "/" + s.id] ? "read" : ""}" href="#/ch${n}/${s.id}">
        <span class="sc-head"><span class="sc-no">${n}.${i + 1}</span><span class="sc-title">${esc(s.title)}</span><span class="sc-pages">课件 pp.${s.pages[0]}–${s.pages[1]}</span></span>
        <span class="sc-sum">${esc(s.summary)}</span>
      </a></li>`).join("")}
    </ul>
    <h2 class="sec-title">自测与实验</h2>
    <div class="ch-cards">
      <a class="ch-card" href="#/ch${n}/quiz"><span class="cc-top"><span class="cc-title">本章自测（${(c.quiz || []).length} 题）</span></span>
        <span class="cc-desc">含应用题与逐项解析，可重做，自动记录最好成绩。${best != null ? `当前最好：<b>${best}/${(c.quiz || []).length}</b>` : "尚未作答。"}</span></a>
      ${(c.labs || []).map(lid => CW.labs && CW.labs[lid] ? `<a class="ch-card" href="#/labs/${lid}"><span class="cc-top"><span class="cc-title">实验：${esc(CW.labs[lid].title)}</span></span><span class="cc-desc">${esc(CW.labs[lid].summary)}</span></a>` : "").join("")}
    </div>
    ${chapterPager(n)}`;
    return { html, crumb: "第 " + n + " 章" };
  }
  function chapterPager(n) {
    const cs = chapters(); const idx = cs.findIndex(c => c.num === n);
    const prev = cs[idx - 1], next = cs[idx + 1];
    return `<nav class="pager" aria-label="章节导航">
      ${prev ? `<a href="#/ch${prev.num}"><span class="pg-dir">上一章</span><span class="pg-title">${esc(prev.title)}</span></a>` : "<span></span>"}
      ${next ? `<a class="next" href="#/ch${next.num}"><span class="pg-dir">下一章</span><span class="pg-title">${esc(next.title)}</span></a>` : "<span></span>"}
    </nav>`;
  }

  /* ---------- 页面：节 ---------- */
  function pageSection(n, sid) {
    const c = chByNum(n);
    const s = c && secById(c, sid);
    if (!s) return notFound(`第 ${n} 章 ${sid}`);
    state.sections[c.id + "/" + s.id] = Date.now(); save();
    const anchors = R.anchors(s.blocks, s.id);
    const bm = state.bookmarks.includes(c.id + "/" + s.id);
    let html = crumbs([{ label: "首页", href: "#/" }, { label: "第 " + n + " 章 " + c.title, href: "#/ch" + n }, { label: s.title }]) + `
    <header class="page-head">
      <span class="ph-kicker">第 ${n} 章 · 第 ${(c.sections.indexOf(s) + 1)} 节 · 原课件 pp.${s.pages[0]}–${s.pages[1]}</span>
      <h1 tabindex="-1">${esc(s.title)}</h1>
      <div class="ph-meta"><span>原课件：${esc(c.sourceFile)}</span><span class="mono">pp.${s.pages[0]}–${s.pages[1]}</span></div>
      <p class="ph-tagline">${esc(s.summary)}</p>
    </header>
    <div class="toolrow">
      <button class="bm-btn ${bm ? "on" : ""}" id="bm-btn" aria-pressed="${bm}">${bm ? "★ 已收藏" : "☆ 收藏本节"}</button>
      <span class="read-badge">✓ 已自动记为已学</span>
    </div>
    ${anchors.length >= 2 ? `<nav class="objectives" aria-label="本节导览"><h2>本节导览</h2><ul>${anchors.map(a => `<li><a href="#/ch${n}/${s.id}" data-scroll="${a.id}">${esc(a.text)}</a></li>`).join("")}</ul></nav>` : ""}
    <article class="article">${R.blocks(s.blocks, { idPrefix: s.id })}</article>
    ${(s.glossary && s.glossary.length) ? `<div style="margin-top:20px">${s.glossary.map(g => `<div class="term-card"><span class="tc-name">${esc(g.term)}</span>${g.en ? `<span class="tc-en">${esc(g.en)}</span>` : ""}<div>${R.inline(g.def)}</div></div>`).join("")}</div>` : ""}
    <section class="sources"><h2>本节来源（可点击核对）</h2><ol>
      <li>原课件：${esc(c.sourceFile)}，pp.${s.pages[0]}–${s.pages[1]}<span class="src-course">课件页码</span></li>
      ${(s.sources || []).map(src => `<li><a href="${esc(src.url)}" target="_blank" rel="noopener">${esc(src.name)}</a> ${src.note ? `<span class="src-note">—— ${esc(src.note)}</span>` : ""}</li>`).join("")}
    </ol></section>
    ${sectionPager(n, sid)}`;
    return { html, crumb: s.title, after: () => {
      const btn = $("#bm-btn");
      if (btn) btn.addEventListener("click", () => {
        const key = c.id + "/" + s.id;
        const i = state.bookmarks.indexOf(key);
        if (i >= 0) state.bookmarks.splice(i, 1); else state.bookmarks.push(key);
        save();
        const on = state.bookmarks.includes(key);
        btn.classList.toggle("on", on);
        btn.setAttribute("aria-pressed", on);
        btn.textContent = on ? "★ 已收藏" : "☆ 收藏本节";
      });
    } };
  }
  function sectionPager(n, sid) {
    const flat = flatSections();
    const idx = flat.findIndex(x => x.ch.num === n && x.sec.id === sid);
    const prev = flat[idx - 1], next = flat[idx + 1];
    const label = (x) => x.ch.num === n ? x.sec.title : `第 ${x.ch.num} 章 ${x.ch.title} · ${x.sec.title}`;
    return `<nav class="pager" aria-label="节导航">
      ${prev ? `<a href="#/ch${prev.ch.num}/${prev.sec.id}"><span class="pg-dir">上一节</span><span class="pg-title">${esc(label(prev))}</span></a>` : "<span></span>"}
      ${next ? `<a class="next" href="#/ch${next.ch.num}/${next.sec.id}"><span class="pg-dir">下一节</span><span class="pg-title">${esc(label(next))}</span></a>` : "<span></span>"}
    </nav>`;
  }

  /* ---------- 页面：自测 ---------- */
  const quizDraft = {}; // chNum -> {answers:{qid:[idx]}, graded:bool}
  function pageQuiz(n) {
    const c = chByNum(n);
    if (!c) return notFound("第 " + n + " 章");
    const qs = c.quiz || [];
    const best = quizBest(n);
    const draft = quizDraft[n] || (quizDraft[n] = { answers: {}, graded: false });
    let html = crumbs([{ label: "首页", href: "#/" }, { label: "第 " + n + " 章", href: "#/ch" + n }, { label: "本章自测" }]) + `
    <header class="page-head">
      <span class="ph-kicker">第 ${n} 章 · 自测</span>
      <h1 tabindex="-1">${esc(c.title)} · 自测</h1>
      <div class="ph-meta"><span>${qs.length} 题</span><span>可重做，成绩保存在本机</span>${best != null ? `<span>最好成绩 <b>${best}/${qs.length}</b></span>` : ""}</div>
    </header>
    <div class="quiz-score" id="quiz-score" role="status"></div>
    <form class="quiz-wrap" id="quiz-form">
      ${qs.map((q, i) => quizCard(q, i, n, draft)).join("")}
      <div class="quiz-actions">
        <button type="submit" class="btn btn-primary" id="quiz-submit" ${draft.graded ? "disabled" : ""}>提交并批改</button>
        <button type="button" class="btn btn-soft" id="quiz-retry">重做本章</button>
        <a class="btn btn-ghost" style="color:var(--muted);border-color:var(--line)" href="#/ch${n}">返回章概览</a>
      </div>
    </form>`;
    return { html, crumb: "自测", after: () => bindQuiz(n, c) };
  }
  function quizCard(q, i, n, draft) {
    const typeLabel = { single: "单选", multi: "多选", judge: "判断" }[q.type] || "题";
    const inputType = q.type === "multi" ? "checkbox" : "radio";
    const chosen = draft.answers[q.id] || [];
    return `<fieldset class="q-card" data-q="${esc(q.id)}" ${draft.graded ? "disabled" : ""}>
      <legend class="q-head" style="padding:0"><span class="q-no">Q${i + 1}</span><span class="q-type">${typeLabel}</span><span class="q-pages">课件 pp.${q.pages[0]}–${q.pages[1]}</span></legend>
      <div class="q-text">${R.inline(q.question)}</div>
      <ul class="q-opts">${(q.options || []).map((o, oi) => `
        <li data-oi="${oi}"><label><input type="${inputType}" name="${esc(q.id)}" value="${oi}" ${chosen.includes(oi) ? "checked" : ""}> <span>${R.inline(o)}</span></label></li>`).join("")}
      </ul>
      <div class="q-feedback" data-fb></div>
    </fieldset>`;
  }
  function bindQuiz(n, c) {
    const qs = c.quiz || [];
    const draft = quizDraft[n];
    const form = $("#quiz-form");
    if (!form) return;
    form.addEventListener("change", () => {
      qs.forEach(q => {
        const checked = [...form.querySelectorAll(`input[name="${q.id}"]:checked`)].map(x => +x.value);
        draft.answers[q.id] = checked;
      });
    });
    if (draft.graded) showGrading(n, c, draft, false);
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const unanswered = qs.filter(q => !(draft.answers[q.id] || []).length);
      if (unanswered.length && !confirm(`还有 ${unanswered.length} 题未作答，确认提交？`)) return;
      draft.graded = true;
      let right = 0;
      qs.forEach(q => {
        const got = (draft.answers[q.id] || []).slice().sort((a, b) => a - b);
        const want = q.answer.slice().sort((a, b) => a - b);
        if (JSON.stringify(got) === JSON.stringify(want)) right++;
      });
      const prev = state.quizzes["ch" + n] || { attempts: 0, best: 0 };
      state.quizzes["ch" + n] = {
        attempts: (prev.attempts || 0) + 1,
        best: Math.max(prev.best || 0, right),
        last: right, lastAt: new Date().toISOString(), total: qs.length
      };
      save();
      showGrading(n, c, draft, true);
      $("#quiz-submit").disabled = true;
      // 批改后立即锁住题卡（与重渲染时的 disabled 态一致；此前仅按钮禁用、选项仍可点但不再刷新）
      form.querySelectorAll(".q-card").forEach(fs => { fs.disabled = true; });
    });
    $("#quiz-retry").addEventListener("click", () => {
      delete quizDraft[n];
      location.hash = "#/ch" + n + "/quiz";
      render();
    });
  }
  function showGrading(n, c, draft, scroll) {
    const qs = c.quiz || [];
    let right = 0;
    qs.forEach(q => {
      const card = $(`.q-card[data-q="${CSS.escape(q.id)}"]`);
      if (!card) return;
      const got = (draft.answers[q.id] || []).slice().sort((a, b) => a - b);
      const want = q.answer.slice().sort((a, b) => a - b);
      const ok = JSON.stringify(got) === JSON.stringify(want);
      if (ok) right++;
      card.querySelectorAll(".q-opts li").forEach(li => {
        const oi = +li.dataset.oi;
        const isWant = want.includes(oi), isGot = got.includes(oi);
        if (isWant && isGot) li.classList.add("correct");
        else if (isWant) li.classList.add("missed");
        else if (isGot) li.classList.add("wrong");
      });
      const fb = card.querySelector("[data-fb]");
      fb.classList.add("show");
      fb.innerHTML = `<div class="fb-verdict ${ok ? "good" : "bad"}">${ok ? "✓ 回答正确" : "✗ 回答有误"}</div>
        <ul>${(q.options || []).map((o, oi) => `<li><b>${oi + 1}.</b> ${R.inline((q.explain || [])[oi] || "")}</li>`).join("")}</ul>
        <div class="fb-analysis"><b>解析：</b>${R.inline(q.analysis || "")}</div>`;
    });
    const score = $("#quiz-score");
    score.classList.add("show");
    const rec = state.quizzes["ch" + n] || {};
    score.innerHTML = `本次得分 <b>${right}</b> / ${qs.length}　·　累计作答 ${rec.attempts || 1} 次　·　最好成绩 <b>${rec.best != null ? rec.best : right}</b>` +
      (right === qs.length ? "　🎉 全部正确！" : "　可点击「重做本章」再练。");
    if (scroll) score.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  /* ---------- 页面：实验 ---------- */
  function pageLabs() {
    const labs = Object.values(CW.labs || {});
    let html = crumbs([{ label: "首页", href: "#/" }, { label: "课堂实验" }]) + `
    <header class="page-head"><span class="ph-kicker">浏览器内模拟 · 不发送任何网络请求</span>
      <h1 tabindex="-1">课堂实验</h1>
      <p class="ph-tagline">动手演算与逐步演示，展示计算的依据和中间结果；示例地址均使用文档/私有地址段。</p></header>
    <div class="lab-cards">${labs.map(l => {
      const ch = chByNum(l.chapter);
      return `<a class="lab-card" href="#/labs/${l.id}"><span class="lc-tag">实验 · 第 ${l.chapter} 章${ch ? " " + esc(ch.title) : ""}</span><h3>${esc(l.title)}</h3><p>${esc(l.summary)}</p></a>`;
    }).join("")}</div>`;
    return { html, crumb: "课堂实验" };
  }
  function pageLab(id) {
    const lab = CW.labs && CW.labs[id];
    if (!lab) return notFound("实验 " + id);
    const ch = chByNum(lab.chapter);
    let html = crumbs([{ label: "首页", href: "#/" }, { label: "课堂实验", href: "#/labs" }, { label: lab.title }]) + `
    <header class="page-head">
      <span class="ph-kicker">实验${ch ? " · 配合第 " + lab.chapter + " 章" + esc(ch.title) : ""}</span>
      <h1 tabindex="-1">${esc(lab.title)}</h1>
      <p class="ph-tagline">${esc(lab.summary)}</p>
    </header>
    <div class="labbox"><div class="lab-head"><span class="lab-badge">实验</span><span>${esc(lab.title)}</span></div><div class="lab-body" id="lab-root"></div></div>`;
    return { html, crumb: lab.title, after: () => { const root = $("#lab-root"); if (root) lab.mount(root); } };
  }
  function mountEmbeddedLabs() {
    document.querySelectorAll("[data-lab]").forEach(box => {
      const lab = CW.labs && CW.labs[box.dataset.lab];
      if (!lab) { box.innerHTML = `<div class="empty">实验 ${esc(box.dataset.lab)} 未注册</div>`; return; }
      const t = box.querySelector("[data-lab-title]"); if (t) t.textContent = lab.title;
      const mount = box.querySelector("[data-lab-mount]"); if (mount) lab.mount(mount);
    });
  }

  /* ---------- 页面：贯穿案例 ---------- */
  function pageCase() {
    const cs = course().case;
    let html = crumbs([{ label: "首页", href: "#/" }, { label: "贯穿案例" }]) + `
    <header class="page-head"><span class="ph-kicker">一条主线串起八章</span>
      <h1 tabindex="-1">${esc(cs.title)}</h1>
      <p class="ph-tagline">${esc(cs.intro)}</p></header>
    ${cs.stages.map((st, i) => {
      const n = +st.ch.replace("ch", ""); const c = chByNum(n);
      return `<div class="case-stage"><span class="cs-no">第 ${i + 1} 站</span><h2>${esc(st.title)}</h2>
        <p>${R.inline(st.text)}</p>
        <a class="cs-go" href="#/ch${n}">→ 进入第 ${n} 章${c ? "「" + esc(c.title) + "」" : ""}</a></div>`;
    }).join("")}`;
    return { html, crumb: "贯穿案例" };
  }

  /* ---------- 页面：术语索引 ---------- */
  function pageGlossary() {
    const terms = glossaryAll();
    let html = crumbs([{ label: "首页", href: "#/" }, { label: "术语索引" }]) + `
    <header class="page-head"><span class="ph-kicker">${terms.length} 条术语 · 按章分组</span>
      <h1 tabindex="-1">术语索引</h1>
      <p class="ph-tagline">输入关键字即时过滤；点击术语回到出处小节。</p></header>
    <div class="search-box"><input id="gloss-filter" type="search" placeholder="过滤术语，如：子网、BGP、抖动…" aria-label="过滤术语"></div>
    <div id="gloss-list">${glossBody(terms, "")}</div>`;
    return { html, crumb: "术语索引", after: () => {
      const inp = $("#gloss-filter");
      inp.addEventListener("input", () => { $("#gloss-list").innerHTML = glossBody(terms, inp.value.trim()); });
    } };
  }
  function glossBody(terms, filter) {
    const f = filter.toLowerCase();
    const hit = terms.filter(g => !f || (g.term + " " + (g.en || "") + " " + g.def).toLowerCase().includes(f));
    if (!hit.length) return `<div class="empty">没有匹配的术语。</div>`;
    const byCh = {};
    hit.forEach(g => { (byCh[g.ch.num] = byCh[g.ch.num] || { ch: g.ch, items: [] }).items.push(g); });
    return Object.keys(byCh).sort((a, b) => a - b).map(k => {
      const { ch, items } = byCh[k];
      return `<div class="gloss-ch"><h2>第 ${ch.num} 章 ${esc(ch.title)}</h2><div class="gloss-grid">${items.map(g =>
        `<div class="gloss-item" data-g="1"><span class="gi-term">${esc(g.term)}</span>${g.en ? `<span class="gi-en">${esc(g.en)}</span>` : ""}
         <div class="gi-def">${R.inline(g.def)}</div>
         <div class="gi-from"><a href="#/ch${ch.num}/${g.sec.id}">出处：${ch.num}.${ch.sections.indexOf(g.sec) + 1} ${esc(g.sec.title)}</a></div></div>`).join("")}</div></div>`;
    }).join("");
  }

  /* ---------- 页面：我的收藏 ---------- */
  function pageBookmarks() {
    const items = [];
    state.bookmarks.forEach(key => {
      const [cid, sid] = String(key).split("/");
      const c = D()[cid];
      const s = c && secById(c, sid);
      if (s) items.push({ c, s, key }); // 数据中已不存在的收藏项不展示
    });
    let html = crumbs([{ label: "首页", href: "#/" }, { label: "我的收藏" }]) + `
    <header class="page-head"><span class="ph-kicker">${items.length} 条收藏 · 仅保存在本机浏览器</span>
      <h1 tabindex="-1">我的收藏</h1>
      <p class="ph-tagline">收藏过的节集中在这里：点标题直达，点「移除收藏」取消。在任意节页点「☆ 收藏本节」即可加入。</p></header>`;
    if (!items.length) {
      html += `<div class="empty">还没有收藏。打开任意一节（如 <a href="#/ch2/s2">第 2 章 · 子网划分、VLSM 与 CIDR</a>），点「☆ 收藏本节」试试。</div>`;
    } else {
      html += `<div class="toolrow"><button type="button" class="bm-btn" id="bm-clear-all" aria-label="清空全部收藏">🗑 全部清空（${state.bookmarks.length}）</button></div>`;
      const byCh = {};
      items.forEach(it => { (byCh[it.c.num] = byCh[it.c.num] || { c: it.c, items: [] }).items.push(it); });
      html += Object.keys(byCh).sort((a, b) => a - b).map(k => {
        const { c, items: its } = byCh[k];
        return `<div class="gloss-ch"><h2>第 ${c.num} 章 ${esc(c.title)}</h2><ul class="bm-list">${its.map(it => `
          <li class="bm-item">
            <a class="bm-title" href="#/ch${c.num}/${it.s.id}">${esc(it.s.title)}</a>
            <span class="bm-sum">${esc(it.s.summary)}</span>
            <button type="button" class="bm-btn bm-remove" data-bm="${esc(it.key)}" aria-label="取消收藏：${esc(it.s.title)}">☆ 移除收藏</button>
          </li>`).join("")}</ul></div>`;
      }).join("");
    }
    return { html, crumb: "我的收藏", after: () => {
      document.querySelectorAll("[data-bm]").forEach(btn => btn.addEventListener("click", () => {
        const i = state.bookmarks.indexOf(btn.dataset.bm);
        if (i >= 0) state.bookmarks.splice(i, 1);
        save();
        render(); // 整页重渲染，同步侧栏计数
      }));
      const clearAll = $("#bm-clear-all");
      if (clearAll) clearAll.addEventListener("click", () => {
        const n = state.bookmarks.length;
        if (!n) return;
        if (!confirm(`确定清空全部 ${n} 条收藏？此操作不可撤销。`)) return;
        state.bookmarks = [];
        save();
        render();
      });
    } };
  }

  /* ---------- 页面：搜索 ---------- */
  let searchIndex = null;
  function buildIndex() {
    if (searchIndex) return searchIndex;
    searchIndex = [];
    chapters().forEach(c => {
      const push = (o) => searchIndex.push(Object.assign({ ch: c }, o));
      push({ route: "#/ch" + c.num, kind: "章", title: `第 ${c.num} 章 ${c.title}`, text: c.tagline + " " + (c.objectives || []).join(" ") + " " + (c.caseStage ? c.caseStage.title + " " + c.caseStage.text : "") });
      (c.sections || []).forEach(s => {
        let text = s.summary + " ";
        (s.blocks || []).forEach(b => {
          if (b.text) text += b.text + " ";
          if (b.items) text += b.items.map(i => typeof i === "string" ? i : (i.t + " " + (i.d || ""))).join(" ") + " ";
          if (b.rows) text += b.rows.flat().map(x => typeof x === "string" ? x : "").join(" ") + " ";
          if (b.head) text += b.head.join(" ") + " ";
        });
        push({ route: "#/ch" + c.num + "/" + s.id, kind: "节", title: `${c.num}.${c.sections.indexOf(s) + 1} ${s.title}`, text, pages: s.pages });
        (s.glossary || []).forEach(g => push({ route: "#/ch" + c.num + "/" + s.id, kind: "术语", title: g.term + (g.en ? " " + g.en : ""), text: g.def }));
      });
      (c.quiz || []).forEach(q => push({ route: "#/ch" + c.num + "/quiz", kind: "自测", title: "自测题：" + q.question.replace(/\*\*/g, "").slice(0, 40), text: q.question + " " + (q.options || []).join(" ") }));
    });
    // 实验也纳入索引（按所属章归组）
    Object.values(CW.labs || {}).forEach(l => {
      const c = chByNum(l.chapter);
      if (c) searchIndex.push({ ch: c, route: "#/labs/" + l.id, kind: "实验", title: "实验：" + l.title, text: l.summary + " " + (l.note || "") });
    });
    return searchIndex;
  }
  function pageSearch(q) {
    let html = crumbs([{ label: "首页", href: "#/" }, { label: "全文搜索" }]) + `
    <header class="page-head"><h1 tabindex="-1">全文搜索</h1>
      <p class="ph-tagline">在全部章节正文、贯穿案例、术语、自测题与课堂实验中查找；命中处以高亮标出。</p></header>
    <div class="search-box"><input id="search-input" type="search" value="${esc(q || "")}" placeholder="输入关键字，如：CIDR、三次握手、PIM-SM…" aria-label="搜索关键字">
      <button class="btn btn-primary" id="search-go" type="button">搜索</button></div>
    <div id="search-results">${q ? searchBody(q) : ""}</div>`;
    return { html, crumb: "搜索", after: () => {
      const inp = $("#search-input");
      const go = () => { const v = inp.value.trim(); location.hash = "#/search" + (v ? "?q=" + encodeURIComponent(v) : ""); };
      $("#search-go").addEventListener("click", go);
      inp.addEventListener("keydown", (e) => { if (e.key === "Enter") go(); });
      inp.focus(); inp.select();
    } };
  }
  function searchBody(q) {
    const idx = buildIndex();
    const needle = q.toLowerCase();
    const hits = [];
    idx.forEach(item => {
      const t = (item.title + " " + item.text).toLowerCase();
      const pos = t.indexOf(needle);
      if (pos >= 0) {
        let score = 0;
        if (item.title.toLowerCase().includes(needle)) score += 10;
        if (item.kind === "术语") score += 4;
        score += Math.max(0, 6 - hits.length * 0); // 稳定排序占位
        hits.push({ item, score: score + (pos < 200 ? 3 : 0), pos: t.indexOf(needle, Math.max(0, item.title.length)) });
      }
    });
    hits.sort((a, b) => b.score - a.score || a.item.title.localeCompare(b.item.title, "zh"));
    if (!hits.length) return `<div class="empty">没有找到与「${esc(q)}」相关的内容。试试更短的关键词，或浏览 <a href="#/glossary">术语索引</a>。</div>`;
    const top = hits.slice(0, 40);
    const markHits = (text) => esc(text).replace(new RegExp(needle.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi"), (m) => `<mark>${m}</mark>`);
    return `<div class="result-meta">找到 ${hits.length} 条结果，显示前 ${top.length} 条</div>` + top.map(hh => {
      const it = hh.item;
      const raw = it.text || "";
      const p = raw.toLowerCase().indexOf(needle);
      let excerpt = "";
      if (p >= 0) {
        const start = Math.max(0, p - 30);
        excerpt = (start > 0 ? "…" : "") + raw.slice(start, p + needle.length + 70) + "…";
      } else excerpt = raw.slice(0, 100);
      return `<div class="result-item"><div class="ri-title"><a href="${it.route}">${markHits(it.title)}</a></div>
        <div class="ri-crumb">${esc(it.ch.title)} · ${it.kind}${it.pages ? ` · 课件 pp.${it.pages[0]}–${it.pages[1]}` : ""}</div>
        <div class="ri-ex">${markHits(excerpt)}</div></div>`;
    }).join("");
  }

  /* ---------- 404 ---------- */
  function notFound(what) {
    return { html: crumbs([{ label: "首页", href: "#/" }]) + `<div class="empty">未找到 ${esc(what)}。<a href="#/">返回首页</a></div>`, crumb: "未找到" };
  }

  /* ---------- 路由 ---------- */
  function parseHash() {
    let h = location.hash || "#/";
    let query = {};
    const qi = h.indexOf("?");
    if (qi >= 0) { query = Object.fromEntries(new URLSearchParams(h.slice(qi + 1))); h = h.slice(0, qi); }
    const parts = h.replace(/^#\/?/, "").split("/").filter(Boolean);
    return { parts, query };
  }
  function render() {
    const { parts, query } = parseHash();
    let out, current = {};
    if (!parts.length) { out = pageHome(); current = { view: "home" }; }
    else if (parts[0] === "case") { out = pageCase(); current = { view: "case" }; }
    else if (parts[0] === "glossary") { out = pageGlossary(); current = { view: "glossary" }; }
    else if (parts[0] === "bookmarks") { out = pageBookmarks(); current = { view: "bookmarks" }; }
    else if (parts[0] === "labs") {
      if (parts[1]) { out = pageLab(parts[1]); current = { view: "labs", chNum: CW.labs[parts[1]] ? CW.labs[parts[1]].chapter : null }; }
      else { out = pageLabs(); current = { view: "labs" }; }
    }
    else if (parts[0] === "search") { out = pageSearch(query.q || ""); current = { view: "search" }; }
    else if (parts[0] === "ch" && parts[1]) {
      const n = parseInt(parts[1].replace(/^(\d+).*$/, "$1"), 10);
      const c = chByNum(n);
      if (c && parts[1].match(/^\d+$/)) { current = { view: "chapter", chNum: n }; out = pageChapter(n); }
      else if (c) { current = { view: "chapter", chNum: n }; out = notFound(parts[1]); }
      else { current = { view: "" }; out = notFound(parts[1]); }
    }
    else if (/^ch\d+$/.test(parts[0] || "")) {
      const n = parseInt(parts[0].slice(2), 10);
      current = { view: "chapter", chNum: n };
      if (!parts[1]) out = pageChapter(n);
      else if (parts[1] === "quiz") out = pageQuiz(n);
      else out = pageSection(n, parts[1]);
    }
    else { out = notFound(location.hash); }

    state.last = { route: "#" + (location.hash.replace(/^#/, "") || "/"), ts: Date.now() }; save();
    $("#app").innerHTML = out.html;
    renderShell(current);
    mountEmbeddedLabs();
    if (CW.anim) CW.anim.mountAll($("#app"));
    if (out.after) out.after();
    // 锚点滚动 / 回顶
    const anchor = location.hash.match(/#\/[^?]*$/);
    window.scrollTo({ top: 0 });
    const h1 = $("#app h1"); if (h1) h1.focus({ preventScroll: true });
    // 导览锚点点击
    document.querySelectorAll("[data-scroll]").forEach(a => a.addEventListener("click", (e) => {
      const el = document.getElementById(a.dataset.scroll);
      if (el) { e.preventDefault(); el.scrollIntoView({ behavior: "smooth", block: "start" }); el.setAttribute("tabindex", "-1"); el.focus({ preventScroll: true }); }
    }));
  }

  /* ---------- 初始化 ---------- */
  function init() {
    if (!D().course) { $("#app").innerHTML = `<div class="empty">数据未加载：请检查 data/ 目录脚本。</div>`; return; }
    window.addEventListener("hashchange", render);
    // 移动端抽屉
    const mb = $("#menu-btn");
    if (mb) mb.addEventListener("click", () => document.body.classList.toggle("nav-open"));
    const mask = $("#drawer-mask");
    if (mask) mask.addEventListener("click", () => document.body.classList.remove("nav-open"));
    // 键盘：" / " 聚焦搜索，Esc 关抽屉
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") document.body.classList.remove("nav-open");
      const tag = (e.target.tagName || "").toLowerCase();
      if (e.key === "/" && tag !== "input" && tag !== "textarea" && !e.metaKey && !e.ctrlKey) {
        e.preventDefault();
        const inp = $("#side-search-input");
        if (inp && window.innerWidth > 920) inp.focus();
        else { location.hash = "#/search"; setTimeout(() => { const i2 = $("#search-input"); if (i2) i2.focus(); }, 60); }
      }
    });
    render();
  }
  return { init, render, state };
})();
document.addEventListener("DOMContentLoaded", CW.app.init);
