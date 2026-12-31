/* ==========================================================================
   stepper.js —— 可视化步进框架（所有图解共用）
   设计原则：
   1. 计算与渲染分离：config.build(inputs) 是纯函数，产出完整 trace；
      渲染只读取 trace.steps[i]，保证「图和数值来自同一份算法状态」。
   2. 每一步同时呈现：图解、伪代码高亮行、本轮解释、状态表、统计量。
   3. 键盘：← → 步进，空格 播放/暂停，Home/End 首尾，R 重置。
      仅当焦点不在表单控件上时生效，避免与滑块/按钮冲突。
   4. 自动播放可暂停；尊重 prefers-reduced-motion 与手动开关
      （CSS 负责禁用过渡动画，本模块负责播放节奏不变但瞬时切换）。
   ========================================================================== */
(function () {
  "use strict";
  var PC = (window.PC = window.PC || {});
  var util = PC.util;

  /* 当前「活动面板」：键盘事件作用于最近交互过的面板 */
  var activePanel = null;
  function markActive(panel) { activePanel = panel; }

  document.addEventListener("keydown", function (e) {
    if (!activePanel || !activePanel.__pcStepper) return;
    var t = e.target;
    var tag = t && t.tagName ? t.tagName.toLowerCase() : "";
    if (["input", "select", "textarea", "button", "a", "option", "summary"].indexOf(tag) >= 0) return;
    if (t && t.isContentEditable) return;
    var st = activePanel.__pcStepper;
    var handled = true;
    switch (e.key) {
      case "ArrowRight": case "PageDown": st.next(); break;
      case "ArrowLeft": case "PageUp": st.prev(); break;
      case " ": st.playing ? st.pause() : st.play(); break;
      case "Home": st.goTo(0); break;
      case "End": st.goTo(st.trace.steps.length - 1); break;
      case "r": case "R": st.reset(); break;
      default: handled = false;
    }
    if (handled) { e.preventDefault(); e.stopPropagation(); }
  }, { capture: false });

  var SPEEDS = [
    { label: "0.5×", ms: 2400 },
    { label: "1×", ms: 1200 },
    { label: "2×", ms: 600 },
    { label: "4×", ms: 280 }
  ];

  function create(config) {
    var mount = typeof config.mount === "string" ? document.getElementById(config.mount) : config.mount;
    if (!mount) throw new Error("stepper: mount not found");

    var state = {
      i: 0,
      playing: false,
      timer: null,
      speedIdx: 1,
      trace: null,
      inputs: {}
    };

    /* ---------- 面板 DOM ---------- */
    var panel = util.el("section", { class: "viz-panel", id: config.id || "", "aria-label": config.title || "交互图解" });
    panel.addEventListener("focusin", function () { markActive(panel); });
    panel.addEventListener("mouseenter", function () { markActive(panel); });
    panel.addEventListener("click", function () { markActive(panel); });

    /* 头部 */
    var head = util.el("div", { class: "viz-head" });
    head.appendChild(util.el("span", {
      class: "viz-title",
      html: (config.no ? "<span class='viz-no'>" + util.esc(config.no) + "</span>" : "") + util.esc(config.title || "")
    }));
    if (config.sub) head.appendChild(util.el("span", { class: "viz-sub", text: config.sub }));

    var controls = util.el("div", { class: "viz-controls" });
    (config.inputs || []).forEach(function (spec) { controls.appendChild(buildInput(spec)); });
    head.appendChild(controls);
    panel.appendChild(head);

    /* 主体：图解 + 伪代码 */
    var main = util.el("div", { class: "viz-main" });
    var canvas = util.el("div", { class: "viz-canvas" });
    var codeBox = util.el("div", { class: "viz-code" });
    var codeTitle = util.el("div", { class: "vc-title", text: config.codeTitle || "伪代码" });
    var codeOl = util.el("ol");
    codeBox.appendChild(codeTitle);
    codeBox.appendChild(codeOl);
    main.appendChild(canvas);
    main.appendChild(codeBox);
    panel.appendChild(main);

    /* 解释条（live 模式隐藏） */
    var explain = util.el("div", { class: "viz-explain", "aria-live": "polite" });
    var exNo = util.el("span", { class: "ex-step-no" });
    var exText = util.el("span", { class: "ex-text" });
    explain.appendChild(exNo);
    explain.appendChild(exText);
    if (!config.live) panel.appendChild(explain);

    /* 统计量 */
    var statsBox = util.el("div", { class: "viz-stats", style: "padding:0.5rem 1rem 0;" });
    panel.appendChild(statsBox);

    /* 状态表 */
    var tableWrap = util.el("div", { class: "viz-table-wrap" });
    panel.appendChild(tableWrap);

    /* 图例 */
    if (config.legend && config.legend.length) {
      var lg = util.el("div", { class: "viz-legend" });
      config.legend.forEach(function (item) {
        var it = util.el("span", { class: "lg-item" });
        it.appendChild(util.el("span", { class: "sw " + (item.cls || "") }));
        it.appendChild(document.createTextNode(item.label));
        lg.appendChild(it);
      });
      panel.appendChild(lg);
    }

    /* 传输控制 */
    var tp = util.el("div", { class: "viz-transport" });
    var btnPrev = util.el("button", { class: "btn", text: "◀ 上一步", title: "上一步（←）" });
    var btnPlay = util.el("button", { class: "btn primary", text: "▶ 播放", title: "播放/暂停（空格）" });
    var btnNext = util.el("button", { class: "btn", text: "下一步 ▶", title: "下一步（→）" });
    var btnReset = util.el("button", { class: "btn", text: "↺ 重置", title: "重置（R）" });
    var progress = util.el("span", { class: "tp-progress" });
    var bar = util.el("span", { class: "tp-bar" });
    var barFill = util.el("span", { class: "tp-bar-fill" });
    bar.appendChild(barFill);
    var speedWrap = util.el("label", { class: "tp-speed" });
    speedWrap.appendChild(document.createTextNode("速度"));
    var speedSel = util.el("select");
    SPEEDS.forEach(function (s, idx) {
      var o = util.el("option", { value: String(idx), text: s.label });
      if (idx === state.speedIdx) o.selected = true;
      speedSel.appendChild(o);
    });
    speedWrap.appendChild(speedSel);
    var kbHint = util.el("span", {
      class: "kb-hint",
      html: "键盘：<kbd>←</kbd><kbd>→</kbd> 步进 · <kbd>空格</kbd> 播放 · <kbd>R</kbd> 重置 · <kbd>Home/End</kbd> 首尾"
    });
    tp.appendChild(btnPrev); tp.appendChild(btnPlay); tp.appendChild(btnNext); tp.appendChild(btnReset);
    tp.appendChild(progress); tp.appendChild(bar); tp.appendChild(speedWrap); tp.appendChild(kbHint);
    if (!config.live) panel.appendChild(tp);

    if (config.footnote) {
      panel.appendChild(util.el("div", { class: "viz-footnote", html: config.footnote }));
    }

    mount.appendChild(panel);
    if (!activePanel) markActive(panel);

    /* ---------- 输入控件 ---------- */
    function buildInput(spec) {
      state.inputs[spec.id] = spec.type === "array" ? util.parseArray(spec.value) : spec.value;
      var label = util.el("label");
      label.appendChild(document.createTextNode(spec.label + "："));
      var input;
      if (spec.type === "select") {
        input = util.el("select");
        (spec.options || []).forEach(function (opt) {
          var o = util.el("option", { value: opt.value, text: opt.label });
          if (String(opt.value) === String(spec.value)) o.selected = true;
          input.appendChild(o);
        });
      } else if (spec.type === "checkbox") {
        input = util.el("input", { type: "checkbox" });
        input.checked = !!spec.value;
        state.inputs[spec.id] = !!spec.value;
      } else if (spec.type === "number") {
        input = util.el("input", { type: "number", min: spec.min, max: spec.max, step: spec.step || 1, value: spec.value });
      } else if (spec.type === "range") {
        input = util.el("input", { type: "range", min: spec.min, max: spec.max, step: spec.step || 1, value: spec.value });
        var out = util.el("output", { style: "font-family:var(--font-mono);min-width:2em", text: String(spec.value) });
        input.addEventListener("input", function () { out.textContent = input.value; });
        label.appendChild(input);
        label.appendChild(out);
        bindInputEvent(input, spec);
        return label;
      } else {
        input = util.el("input", { type: "text", value: spec.value, size: spec.size || 12 });
        if (spec.placeholder) input.placeholder = spec.placeholder;
      }
      label.appendChild(input);
      bindInputEvent(input, spec);
      if (spec.help) label.title = spec.help;
      return label;
    }
    function bindInputEvent(input, spec) {
      function read() {
        if (spec.type === "checkbox") return input.checked;
        if (spec.type === "number" || spec.type === "range") {
          var v = Number(input.value);
          if (!isFinite(v)) v = spec.value;
          if (spec.min != null) v = Math.max(spec.min, v);
          if (spec.max != null) v = Math.min(spec.max, v);
          return v;
        }
        if (spec.type === "array") return util.parseArray(input.value);
        return input.value;
      }
      input.addEventListener("input", function () { state.inputs[spec.id] = read(); scheduleRebuild(); });
      input.addEventListener("change", function () { state.inputs[spec.id] = read(); rebuild(); });
    }
    var rebuildTimer = null;
    function scheduleRebuild() {
      clearTimeout(rebuildTimer);
      rebuildTimer = setTimeout(rebuild, 350);
    }

    /* ---------- 构建与渲染 ---------- */
    function rebuild() {
      if (state.playing) { state.playing = false; clearTimeout(state.timer); }
      state.trace = config.build(JSON.parse(JSON.stringify(state.inputs)), util);
      if (state.i >= state.trace.steps.length) state.i = Math.max(0, state.trace.steps.length - 1);
      renderCode();
      render();
    }
    function renderCode() {
      codeOl.innerHTML = "";
      var lines = typeof config.code === "function" ? config.code(state.trace, state.inputs) : (config.code || []);
      state.codeLines = lines;
      lines.forEach(function (line, idx) {
        var li = util.el("li", { "data-line": String(idx + 1) });
        var txt = String(line);
        if (/^\s*(\/\/|#|·)/.test(txt)) li.className = "cm";
        li.textContent = txt;
        codeOl.appendChild(li);
      });
    }
    function render() {
      var steps = state.trace.steps;
      var i = Math.min(Math.max(state.i, 0), steps.length - 1);
      state.i = i;
      var step = steps[i];
      var ctx = { trace: state.trace, i: i, step: step, inputs: state.inputs, canvas: canvas, api: api };

      canvas.innerHTML = "";
      if (config.render) config.render(ctx);

      /* 伪代码高亮 */
      Array.prototype.forEach.call(codeOl.children, function (li) {
        li.classList.toggle("active", String(li.getAttribute("data-line")) === String(step.codeLine));
        li.classList.toggle("done", step.codeLine != null && Number(li.getAttribute("data-line")) < Number(step.codeLine));
      });
      var activeLi = codeOl.querySelector("li.active");
      if (activeLi && activeLi.scrollIntoView) {
        /* 仅在代码框可滚动时调整，避免整页跳动 */
        var box = codeBox;
        if (box.scrollHeight > box.clientHeight) {
          var lt = activeLi.offsetTop - box.offsetTop;
          if (lt < box.scrollTop || lt > box.scrollTop + box.clientHeight - 24) {
            box.scrollTop = Math.max(0, lt - box.clientHeight / 2);
          }
        }
      }

      /* 解释 */
      exNo.textContent = "第 " + (i + 1) + " / " + steps.length + " 步" + (step.phase ? " · " + step.phase : "");
      exText.innerHTML = step.note || "";

      /* 统计量 */
      statsBox.innerHTML = "";
      if (config.stats) {
        var chips = config.stats(ctx) || [];
        if (chips.length) {
          var sw = util.el("div", { class: "stat-chips" });
          chips.forEach(function (c) {
            var chip = util.el("span", { class: "stat-chip " + (c.cls || ""), html: c.label + " <b>" + c.value + "</b>" });
            if (c.title) chip.title = c.title;
            sw.appendChild(chip);
          });
          statsBox.appendChild(sw);
        }
      }

      /* 状态表 */
      tableWrap.innerHTML = "";
      if (config.table) {
        var tdef = config.table(ctx);
        if (tdef) {
          var t = util.el("table", { class: "viz-table" });
          if (tdef.caption) t.appendChild(util.el("caption", { text: tdef.caption }));
          if (tdef.head) {
            var tr = util.el("tr");
            tdef.head.forEach(function (h) { tr.appendChild(util.el("th", { text: h })); });
            t.appendChild(util.el("thead", null, tr));
          }
          var tb = util.el("tbody");
          (tdef.rows || []).forEach(function (row) {
            var tr2 = util.el("tr");
            row.forEach(function (cell) {
              if (cell && typeof cell === "object") tr2.appendChild(util.el("td", { class: cell.cls || "", text: cell.t }));
              else tr2.appendChild(util.el("td", { text: cell }));
            });
            tb.appendChild(tr2);
          });
          t.appendChild(tb);
          tableWrap.appendChild(t);
        }
      }

      /* 传输状态 */
      progress.textContent = (i + 1) + " / " + steps.length;
      barFill.style.width = steps.length > 1 ? ((i + 1) / steps.length * 100) + "%" : "100%";
      btnPrev.disabled = i <= 0;
      btnNext.disabled = i >= steps.length - 1;
      btnPlay.textContent = state.playing ? "⏸ 暂停" : "▶ 播放";
    }

    /* ---------- 传输控制 ---------- */
    function stopPlaying() { state.playing = false; clearTimeout(state.timer); }
    var api = {
      get trace() { return state.trace; },
      get index() { return state.i; },
      get playing() { return state.playing; },
      next: function () { if (state.i < state.trace.steps.length - 1) { state.i++; render(); } else if (state.playing) { stopPlaying(); render(); } },
      prev: function () { if (state.i > 0) { state.i--; render(); } },
      goTo: function (i) { state.i = Math.max(0, Math.min(i, state.trace.steps.length - 1)); render(); },
      reset: function () { stopPlaying(); state.i = 0; render(); },
      play: function () {
        if (state.playing) return;
        if (state.i >= state.trace.steps.length - 1) state.i = 0;
        state.playing = true;
        render();
        tick();
      },
      pause: function () {
        if (!state.playing) { render(); return; }
        state.playing = false;
        clearTimeout(state.timer);
        render();
      },
      rebuild: rebuild,
      setInputs: function (obj) { Object.assign(state.inputs, obj); rebuild(); },
      destroy: function () { stopPlaying(); if (panel.parentNode) panel.parentNode.removeChild(panel); }
    };
    function tick() {
      if (!state.playing) return;
      if (state.i >= state.trace.steps.length - 1) { stopPlaying(); render(); return; }
      state.i++;
      render();
      if (state.i >= state.trace.steps.length - 1) { stopPlaying(); render(); return; }
      state.timer = setTimeout(tick, SPEEDS[state.speedIdx].ms);
    }
    panel.__pcStepper = api;

    btnPrev.addEventListener("click", function () { pauseSilently(); api.prev(); });
    btnNext.addEventListener("click", function () { pauseSilently(); api.next(); });
    btnReset.addEventListener("click", function () { api.reset(); });
    btnPlay.addEventListener("click", function () { state.playing ? api.pause() : api.play(); });
    speedSel.addEventListener("change", function () { state.speedIdx = Number(speedSel.value); });
    function pauseSilently() { if (state.playing) { state.playing = false; clearTimeout(state.timer); } }

    document.addEventListener("visibilitychange", function () {
      if (document.hidden && state.playing) api.pause();
    });

    /* ---------- 启动 ---------- */
    rebuild();
    return api;
  }

  PC.stepper = { create: create, SPEEDS: SPEEDS };
})();
