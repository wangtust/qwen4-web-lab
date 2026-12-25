/* curves.js — 首页 hero 曲线 + 图解 1：训练轨迹 explorer
   数据来源：教学模拟（内置参数化曲线）与本地复现实验（data/curves/*.json）。
   所有曲线绘制为 SVG；阈值、横轴、光标均支持键盘操作。 */
(function () {
  "use strict";

  var NS = "http://www.w3.org/2000/svg";

  function el(name, attrs, parent) {
    var e = document.createElementNS(NS, name);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }

  /* ---------- 教学模拟曲线生成（参数为示意，非论文测量值） ---------- */
  function sigmoid(x, mid, steep) { return 1 / (1 + Math.exp(-(x - mid) / steep)); }

  function teachSim(opts) {
    // opts: {steps, grokAt, steep, chanceTrain, seedJitter}
    var n = opts.steps, out = [];
    var J = opts.seedJitter || 0;
    for (var i = 0; i <= n; i += Math.max(1, Math.floor(n / 600))) {
      var t = i;
      var fitT = n * 0.02;
      var tra = 1 - Math.exp(-t / fitT) * (1 - opts.chanceTrain);
      tra = Math.min(1, tra + (J ? (Math.sin(t * 0.013) * J) : 0));
      var trl = Math.max(1e-4, Math.exp(-t / (fitT * 1.6)) * 3.4 + 1e-3);
      var tea = opts.grokAt
        ? 0.032 + (1 - 0.032) * sigmoid(t, opts.grokAt, n * (opts.steep || 0.012))
        : 0.032 + 0.01 * sigmoid(t, n * 0.8, n * 0.3);
      var tel = opts.grokAt
        ? Math.max(1e-3, 3.4 * (1 - sigmoid(t, opts.grokAt, n * (opts.steep || 0.012))) + 0.02)
        : Math.min(6, 3.4 + 0.9 * sigmoid(t, n * 0.5, n * 0.3));
      out.push({ step: t, train_loss: trl, test_loss: tel, train_acc: tra, test_acc: tea });
    }
    return out;
  }

  /* ---------- 通用绘图 ---------- */
  function drawCurve(svg, series, cfg) {
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    var W = cfg.width, H = cfg.height, M = { l: 46, r: 46, t: 14, b: 30 };
    var pw = W - M.l - M.r, ph = H - M.t - M.b;
    var logX = cfg.logX;
    var x0 = series[0].step, x1 = series[series.length - 1].step;
    var sx = function (x) {
      if (logX) {
        var lx = Math.log10(Math.max(x, 1)), l0 = Math.log10(Math.max(x0, 1)), l1 = Math.log10(Math.max(x1, 1));
        return M.l + ((lx - l0) / (l1 - l0 || 1)) * pw;
      }
      return M.l + ((x - x0) / (x1 - x0 || 1)) * pw;
    };
    var syAcc = function (a) { return M.t + (1 - a) * ph; };                    // 准确率 0..1（右轴）
    var lo = Math.log10(cfg.lossMin), hi = Math.log10(cfg.lossMax);
    var syLoss = function (v) {
      var lv = Math.log10(Math.max(v, cfg.lossMin));
      return M.t + (1 - (lv - lo) / (hi - lo)) * ph;
    };

    // 网格与轴
    var g = el("g", {}, svg);
    [0, 0.25, 0.5, 0.75, 1].forEach(function (a) {
      el("line", { x1: M.l, x2: M.l + pw, y1: syAcc(a), y2: syAcc(a), class: "grid-line" }, g);
      var t = el("text", { x: M.l + pw + 5, y: syAcc(a) + 3.5, class: "curve-label" }, g);
      t.textContent = a.toFixed(2);
    });
    [1e-3, 1e-2, 1e-1, 1, 10].forEach(function (v) {
      if (v < cfg.lossMin || v > cfg.lossMax) return;
      el("line", { x1: M.l, x2: M.l + pw, y1: syLoss(v), y2: syLoss(v), class: "grid-line" }, g);
      var t = el("text", { x: 4, y: syLoss(v) + 3.5, class: "curve-label" }, g);
      t.textContent = v >= 1 ? String(v) : v.toExponential(0);
    });
    el("line", { x1: M.l, x2: M.l, y1: M.t, y2: M.t + ph, class: "axis" }, g);
    el("line", { x1: M.l, x2: M.l + pw, y1: M.t + ph, y2: M.t + ph, class: "axis" }, g);
    // x 刻度
    var xt = logX ? [1, 10, 100, 1000, 10000, 100000] : [0, 0.25, 0.5, 0.75, 1].map(function (f) { return Math.round(x0 + f * (x1 - x0)); });
    xt.forEach(function (v) {
      if (v < x0 || v > x1) return;
      el("line", { x1: sx(v), x2: sx(v), y1: M.t + ph, y2: M.t + ph + 4, class: "axis" }, g);
      var t = el("text", { x: sx(v) - 10, y: M.t + ph + 16, class: "curve-label" }, g);
      t.textContent = v >= 1000 ? Math.round(v / 1000) + "k" : String(v);
    });
    var xl = el("text", { x: M.l + pw / 2 - 20, y: H - 2, class: "curve-label" }, g);
    xl.textContent = logX ? "训练步数（对数轴）" : "训练步数";
    var yl = el("text", { x: 2, y: M.t - 4, class: "curve-label" }, g);
    yl.textContent = "损失(log)";
    var yr = el("text", { x: W - 40, y: M.t - 4, class: "curve-label" }, g);
    yr.textContent = "准确率";

    // 曲线
    function path(key, sy, color, width, dash) {
      var d = series.map(function (p, i) {
        return (i ? "L" : "M") + sx(p.step).toFixed(1) + " " + sy(p[key]).toFixed(1);
      }).join(" ");
      var attrs = { d: d, fill: "none", stroke: color, "stroke-width": width };
      if (dash) attrs["stroke-dasharray"] = dash;
      el("path", attrs, svg);
    }
    if (cfg.show.train_loss) path("train_loss", syLoss, "#3A6EA5", 2);
    if (cfg.show.test_loss) path("test_loss", syLoss, "#C64B12", 2, "5 3");
    if (cfg.show.train_acc) path("train_acc", syAcc, "#3A6EA5", 1.6, "2 3");
    if (cfg.show.test_acc) path("test_acc", syAcc, "#C64B12", 2.4);

    // 阈值线（准确率轴）
    if (cfg.thAcc != null) {
      el("line", { x1: M.l, x2: M.l + pw, y1: syAcc(cfg.thAcc), y2: syAcc(cfg.thAcc), stroke: "#C64B12", "stroke-width": 1, "stroke-dasharray": "2 4", opacity: 0.7 }, svg);
    }
    if (cfg.thFit != null) {
      el("line", { x1: M.l, x2: M.l + pw, y1: syAcc(cfg.thFit), y2: syAcc(cfg.thFit), stroke: "#3A6EA5", "stroke-width": 1, "stroke-dasharray": "2 4", opacity: 0.7 }, svg);
    }

    // 标记：拟合时刻 / 泛化时刻
    function marker(x, label, color) {
      if (x == null) return;
      var px = sx(x);
      el("line", { x1: px, x2: px, y1: M.t, y2: M.t + ph, stroke: color, "stroke-width": 1.2, "stroke-dasharray": "4 3" }, svg);
      var t = el("text", { x: Math.min(px + 4, M.l + pw - 60), y: M.t + 11, class: "marker-text", fill: color }, svg);
      t.textContent = label;
    }
    marker(cfg.fitStep, "拟合", "#3A6EA5");
    marker(cfg.grokStep, "泛化", "#C64B12");

    // 光标注记
    if (cfg.cursor != null && series[cfg.cursor]) {
      var p = series[cfg.cursor];
      el("line", { x1: sx(p.step), x2: sx(p.step), y1: M.t, y2: M.t + ph, stroke: "#191C20", "stroke-width": 0.8, opacity: 0.5 }, svg);
      el("circle", { cx: sx(p.step), cy: syAcc(p.test_acc), r: 3.4, fill: "#C64B12" }, svg);
      el("circle", { cx: sx(p.step), cy: syAcc(p.train_acc), r: 3.4, fill: "#3A6EA5" }, svg);
    }
    return { sx: sx, syAcc: syAcc, syLoss: syLoss };
  }

  function findStep(series, key, th, after) {
    for (var i = 0; i < series.length; i++) {
      if (series[i].step < (after || 0)) continue;
      if (series[i][key] >= th) return series[i].step;
    }
    return null;
  }

  /* ================= 首页 hero ================= */
  var heroSvg = document.getElementById("hero-curve");
  if (heroSvg) {
    var heroSeries = teachSim({ steps: 1000000, grokAt: 620000, steep: 0.05, chanceTrain: 0.0, seedJitter: 0 });
    // 训练曲线用对数步轴的视觉：这里直接线性绘制示意
    var heroTh = 0.95, heroLog = false;
    function heroDraw() {
      drawCurve(heroSvg, heroSeries, {
        width: 560, height: 300, logX: heroLog,
        lossMin: 1e-3, lossMax: 10,
        show: { train_loss: true, test_loss: true, train_acc: false, test_acc: true },
        thAcc: heroTh, thFit: null,
        fitStep: findStep(heroSeries, "train_acc", 0.99),
        grokStep: findStep(heroSeries, "test_acc", heroTh, findStep(heroSeries, "train_acc", 0.99) || 0),
        cursor: null,
      });
      // 绘制动画（一次性）
      if (!heroSvg.dataset.animated && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        heroSvg.querySelectorAll("path").forEach(function (p, i) {
          p.classList.add("draw-in");
          if (i % 2) p.classList.add("d2");
        });
        heroSvg.dataset.animated = "1";
      }
    }
    var thIn = document.getElementById("hero-th"), thOut = document.getElementById("hero-th-out");
    if (thIn) thIn.addEventListener("input", function () {
      heroTh = parseFloat(thIn.value); thOut.textContent = heroTh.toFixed(2); heroDraw();
    });
    var axB = document.getElementById("hero-axis");
    if (axB) axB.addEventListener("click", function () {
      heroLog = !heroLog;
      axB.setAttribute("aria-pressed", String(heroLog));
      axB.textContent = heroLog ? "线性横轴" : "对数横轴";
      heroDraw();
    });
    heroDraw();
  }

  /* ================= 图解 1：训练轨迹 explorer ================= */
  var plot = document.getElementById("c1-plot");
  if (!plot) return;

  var sources = [];   // {id, label, tag, series, prov, fitStep?, grokStep?}
  var cur = 0, cursor = null;
  var st = { th: 0.95, fit: 0.99, logX: false, show: { train_loss: 1, test_loss: 1, train_acc: 1, test_acc: 1 } };

  // 教学模拟源
  sources.push({
    id: "teach-grok", tag: "teach",
    label: "教学模拟 · grokking 形态（骤升型）",
    series: teachSim({ steps: 20000, grokAt: 12000, steep: 0.02, chanceTrain: 0.02, seedJitter: 0.004 }),
    prov: "教学模拟：参数化 sigmoid 跃升曲线，形态参照 Power et al. Fig. 1 与 Nanda et al. Fig. 2 的公开描述；参数（时刻、陡度、 chance 水平）为示意值，不是论文测量数据。"
  });
  sources.push({
    id: "teach-nogrok", tag: "teach",
    label: "教学模拟 · 观察期内不泛化（对照）",
    series: teachSim({ steps: 20000, grokAt: null, chanceTrain: 0.0 }),
    prov: "教学模拟：训练拟合但测试停在随机水平的合法结局（对应 Power 的 x³+xy²+y mod 97 与 Nanda 附录 D.1 的 λ=0 设定所描述的现象类别）。参数为示意值。"
  });

  var srcSel = document.getElementById("c1-src");
  var thIn = document.getElementById("c1-th"), thOut = document.getElementById("c1-th-out");
  var fitIn = document.getElementById("c1-fit"), fitOut = document.getElementById("c1-fit-out");
  var axB = document.getElementById("c1-axis"), resetB = document.getElementById("c1-reset");
  var readout = document.getElementById("c1-readout");
  var provBox = document.getElementById("c1-prov");
  var tableBody = document.querySelector("#c1-table tbody");

  function tagSpan(tag) {
    if (tag === "repro") return '<span class="src-tag src-repro"><span class="dot"></span>本地复现实验</span>';
    if (tag === "teach") return '<span class="src-tag src-teach"><span class="dot"></span>教学模拟</span>';
    if (tag === "original") return '<span class="src-tag src-original"><span class="dot"></span>原文数据</span>';
    return "";
  }

  function addSource(s) {
    var o = document.createElement("option");
    o.value = s.id; o.textContent = s.label;
    srcSel.appendChild(o);
  }
  sources.forEach(addSource);

  // 载入本地复现曲线（rel 从本脚本的 src 推导，兼容 pages/ 子目录）
  var rel = "";
  var selfSrc = document.querySelector('script[src*="curves.js"]');
  if (selfSrc) rel = selfSrc.getAttribute("src").replace(/assets\/js\/curves\.js.*$/, "");
  fetch(rel + "data/curves/manifest.json")
    .then(function (r) { return r.ok ? r.json() : []; })
    .then(function (man) {
      (man || []).forEach(function (m) {
        fetch(rel + "data/curves/" + m.file)
          .then(function (r) { return r.json(); })
          .then(function (d) {
            (d.runs || []).forEach(function (run, i) {
              sources.push({
                id: m.file + "#" + run.seed, tag: "repro",
                label: m.label + " · seed " + run.seed + (run.summary.grok_step ? "（已泛化）" : "（未达阈值）"),
                series: run.curve.steps.map(function (s, j) {
                  return {
                    step: s,
                    train_loss: run.curve.train_loss[j], test_loss: run.curve.test_loss[j],
                    train_acc: run.curve.train_acc[j], test_acc: run.curve.test_acc[j],
                  };
                }),
                prov: "本地复现实验：" + m.label + "；代码 scripts/repro_grokking.py（numpy，梯度经数值校验 ≤1e-6）；" +
                      (d.hyper ? "P=" + d.hyper.P + "、数据比例 " + d.hyper.data_frac + "、wd=" + d.hyper.wd + "、lr=" + d.hyper.lr + "、" + d.hyper.steps + " 步、" + d.hyper.optimizer + "；" : "") +
                      "种子 " + run.seed + "；环境 " + (d.env ? d.env.python + " / numpy " + d.env.numpy : "?") + "；原始日志 data/curves/" + m.file + " 与 docs/repro-*.log。复现为独立实现，非论文数据的复制。"
              });
              addSource(sources[sources.length - 1]);
            });
            redraw();
          })
          .catch(function () { /* 无复现数据时静默跳过 */ });
      });
      redraw();
    })
    .catch(function () { redraw(); });

  function redraw() {
    var s = sources[cur];
    if (!s) return;
    var fitStep = findStep(s.series, "train_acc", st.fit);
    var grokStep = findStep(s.series, "test_acc", st.th, fitStep || 0);
    drawCurve(plot, s.series, {
      width: 720, height: 340, logX: st.logX,
      lossMin: 1e-4, lossMax: 20,
      show: st.show,
      thAcc: st.th, thFit: st.fit,
      fitStep: fitStep, grokStep: grokStep,
      cursor: cursor,
    });
    if (provBox) {
      provBox.innerHTML = tagSpan(s.tag) + "　" + s.prov +
        "<br>当前判定：拟合时刻（训练准确率 ≥ " + st.fit.toFixed(2) + "）= " +
        (fitStep == null ? "观察期内未出现" : fitStep + " 步") +
        "；泛化时刻（训练与测试准确率同时 ≥ " + st.th.toFixed(2) + "）= " +
        (grokStep == null ? "<strong>观察期内未达到</strong>" : grokStep + " 步") + "。";
    }
    if (readout && cursor != null && s.series[cursor]) {
      var p = s.series[cursor];
      readout.textContent = "step " + p.step + "：train loss " + p.train_loss.toExponential(2) +
        "，test loss " + p.test_loss.toExponential(2) +
        "，train acc " + (p.train_acc * 100).toFixed(1) + "%，test acc " + (p.test_acc * 100).toFixed(1) + "%";
    }
    // 数据表（降采样 ≤ 80 行）
    if (tableBody) {
      var stride = Math.max(1, Math.floor(s.series.length / 80));
      var rows = [];
      for (var i = 0; i < s.series.length; i += stride) rows.push(s.series[i]);
      if (rows[rows.length - 1] !== s.series[s.series.length - 1]) rows.push(s.series[s.series.length - 1]);
      tableBody.innerHTML = rows.map(function (p) {
        var status = "记忆";
        if (p.train_acc >= st.fit && p.test_acc >= st.th) status = "已泛化";
        else if (p.train_acc >= st.fit) status = "平台（已拟合未泛化）";
        else status = "拟合中";
        return "<tr><td class='num'>" + p.step + "</td><td class='num'>" + p.train_loss.toExponential(2) +
          "</td><td class='num'>" + p.test_loss.toExponential(2) + "</td><td class='num'>" +
          (p.train_acc * 100).toFixed(1) + "</td><td class='num'>" + (p.test_acc * 100).toFixed(1) +
          "</td><td>" + status + "</td></tr>";
      }).join("");
    }
  }

  if (srcSel) srcSel.addEventListener("change", function () {
    cur = sources.findIndex(function (s) { return s.id === srcSel.value; });
    if (cur < 0) cur = 0;
    cursor = null;
    redraw();
  });
  if (thIn) thIn.addEventListener("input", function () {
    st.th = parseFloat(thIn.value); thOut.textContent = st.th.toFixed(2); redraw();
  });
  if (fitIn) fitIn.addEventListener("input", function () {
    st.fit = parseFloat(fitIn.value); fitOut.textContent = st.fit.toFixed(2); redraw();
  });
  if (axB) axB.addEventListener("click", function () {
    st.logX = !st.logX;
    axB.setAttribute("aria-pressed", String(st.logX));
    axB.textContent = st.logX ? "线性横轴" : "对数横轴";
    redraw();
  });
  if (resetB) resetB.addEventListener("click", function () {
    st.th = 0.95; st.fit = 0.99; st.logX = false; cursor = null;
    thIn.value = "0.95"; thOut.textContent = "0.95";
    fitIn.value = "0.99"; fitOut.textContent = "0.99";
    axB.setAttribute("aria-pressed", "false"); axB.textContent = "对数横轴";
    st.show = { train_loss: 1, test_loss: 1, train_acc: 1, test_acc: 1 };
    document.querySelectorAll("[data-c1]").forEach(function (b) { b.setAttribute("aria-pressed", "true"); });
    redraw();
  });
  document.querySelectorAll("[data-c1]").forEach(function (b) {
    b.addEventListener("click", function () {
      var k = b.dataset.c1;
      st.show[k] = !st.show[k];
      b.setAttribute("aria-pressed", String(!!st.show[k]));
      redraw();
    });
  });
  plot.addEventListener("keydown", function (e) {
    var s = sources[cur];
    if (!s) return;
    var n = s.series.length;
    if (e.key === "ArrowRight") { cursor = cursor == null ? 0 : Math.min(cursor + 1, n - 1); }
    else if (e.key === "ArrowLeft") { cursor = cursor == null ? n - 1 : Math.max(cursor - 1, 0); }
    else if (e.key === "Home") { cursor = 0; }
    else if (e.key === "End") { cursor = n - 1; }
    else return;
    e.preventDefault();
    redraw();
  });

  redraw();
})();
