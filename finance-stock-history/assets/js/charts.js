/* ============================================================
   charts.js — 轻量 SVG 图表引擎（无外部依赖，离线可用）
   提供 Chart.line() 与 Chart.bar()，viewBox 响应式。
   所有图表数据均由调用方传入；模拟数据须标注"教学模拟"。
   ============================================================ */
(function (global) {
  'use strict';

  var SVGNS = 'http://www.w3.org/2000/svg';
  var DEFAULT_FONT = 'var(--font-sans)';

  function el(name, attrs, children) {
    var node = document.createElementNS(SVGNS, name);
    if (attrs) for (var k in attrs) if (attrs[k] != null) node.setAttribute(k, attrs[k]);
    if (children) children.forEach(function (c) { if (c) node.appendChild(c); });
    return node;
  }
  function txt(content, attrs) {
    var t = el('text', attrs);
    t.textContent = content;
    return t;
  }
  function extent(arr, acc) {
    var min = Infinity, max = -Infinity;
    arr.forEach(function (d) {
      var v = acc(d);
      if (v < min) min = v;
      if (v > max) max = v;
    });
    return [min, max];
  }
  function niceDomain(lo, hi, pad) {
    if (lo === hi) { lo -= 1; hi += 1; }
    var span = hi - lo;
    pad = pad == null ? 0.08 : pad;
    return [lo - span * pad, hi + span * pad];
  }
  function ticks(lo, hi, count) {
    var span = hi - lo;
    if (span <= 0) return [lo];
    var step = Math.pow(10, Math.floor(Math.log10(span / count)));
    var err = (count * step) / span;
    if (err <= 0.15) step *= 10; else if (err <= 0.35) step *= 5; else if (err <= 0.75) step *= 2;
    var start = Math.ceil(lo / step) * step;
    var out = [];
    for (var v = start; v <= hi + 1e-9; v += step) out.push(Math.round(v * 1e6) / 1e6);
    return out;
  }
  function fmtNum(v) {
    if (Math.abs(v) >= 1e4) return (v / 1e4).toFixed(v % 1e4 === 0 ? 0 : 1) + '万';
    if (Math.abs(v) >= 1000) return v.toLocaleString('zh-CN', { maximumFractionDigits: 0 });
    if (Number.isInteger(v)) return String(v);
    return v.toFixed(Math.abs(v) < 10 ? 2 : 1);
  }

  /* ---------- 折线图 ---------- */
  function line(container, opts) {
    var W = opts.width || 800, H = opts.height || 300;
    var m = { t: 16, r: opts.rightPad || 16, b: opts.bottomPad || 34, l: opts.leftPad || 48 };
    var iw = W - m.l - m.r, ih = H - m.t - m.b;
    var series = opts.series || [];
    var allPts = [];
    series.forEach(function (s) { s.data.forEach(function (p) { allPts.push(p); }); });
    if (!allPts.length) return;
    var xdom = opts.xDomain || niceDomain(extent(allPts, function (p) { return p[0]; })[0], extent(allPts, function (p) { return p[0]; })[1]);
    var ydom = opts.yDomain || niceDomain(extent(allPts, function (p) { return p[1]; })[0], extent(allPts, function (p) { return p[1]; })[1]);
    var xMin = xdom[0], xMax = xdom[1], yMin = ydom[0], yMax = ydom[1];
    var sx = function (x) { return m.l + ((x - xMin) / (xMax - xMin)) * iw; };
    var sy = function (y) { return m.t + ih - ((y - yMin) / (yMax - yMin)) * ih; };
    var fmtX = opts.formatX || fmtNum, fmtY = opts.formatY || fmtNum;

    var svg = el('svg', { viewBox: '0 0 ' + W + ' ' + H, role: 'img', 'aria-label': opts.ariaLabel || '折线图', preserveAspectRatio: 'xMidYMid meet' });

    // 网格 + Y 轴刻度
    var yticks = opts.yTicks || ticks(yMin, yMax, 5);
    yticks.forEach(function (v) {
      if (v < yMin || v > yMax) return;
      var y = sy(v);
      svg.appendChild(el('line', { x1: m.l, y1: y, x2: W - m.r, y2: y, stroke: 'var(--line)', 'stroke-width': 1 }));
      svg.appendChild(txt(fmtY(v), { x: m.l - 8, y: y + 4, 'text-anchor': 'end', 'font-size': 11, fill: 'var(--ink-faint)', 'font-family': DEFAULT_FONT }));
    });
    // X 轴刻度
    var xticks = opts.xTicks || ticks(xMin, xMax, 6);
    xticks.forEach(function (v) {
      if (v < xMin || v > xMax) return;
      var x = sx(v);
      svg.appendChild(el('line', { x1: x, y1: m.t + ih, x2: x, y2: m.t + ih + 5, stroke: 'var(--line-strong)', 'stroke-width': 1 }));
      svg.appendChild(txt(fmtX(v), { x: x, y: m.t + ih + 20, 'text-anchor': 'middle', 'font-size': 11, fill: 'var(--ink-faint)', 'font-family': DEFAULT_FONT }));
    });
    // 轴基线
    svg.appendChild(el('line', { x1: m.l, y1: m.t + ih, x2: W - m.r, y2: m.t + ih, stroke: 'var(--line-strong)', 'stroke-width': 1 }));

    // 参考线（如零点、阈值）
    (opts.refLines || []).forEach(function (rl) {
      if (rl.y != null && rl.y >= yMin && rl.y <= yMax) {
        var y = sy(rl.y);
        svg.appendChild(el('line', { x1: m.l, y1: y, x2: W - m.r, y2: y, stroke: rl.color || 'var(--zhusha)', 'stroke-width': 1, 'stroke-dasharray': '4 4', opacity: .7 }));
        if (rl.label) svg.appendChild(txt(rl.label, { x: W - m.r, y: y - 5, 'text-anchor': 'end', 'font-size': 10, fill: rl.color || 'var(--zhusha)', 'font-family': DEFAULT_FONT }));
      }
      if (rl.x != null && rl.x >= xMin && rl.x <= xMax) {
        var x = sx(rl.x);
        svg.appendChild(el('line', { x1: x, y1: m.t, x2: x, y2: m.t + ih, stroke: rl.color || 'var(--line-strong)', 'stroke-width': 1, 'stroke-dasharray': '4 4', opacity: .7 }));
      }
    });

    // 面积填充（可选，第一条系列）
    if (opts.areaFill && series[0]) {
      var s0 = series[0];
      var areaD = 'M ' + sx(s0.data[0][0]) + ' ' + sy(yMin);
      s0.data.forEach(function (p) { areaD += ' L ' + sx(p[0]) + ' ' + sy(p[1]); });
      areaD += ' L ' + sx(s0.data[s0.data.length - 1][0]) + ' ' + sy(yMin) + ' Z';
      svg.appendChild(el('path', { d: areaD, fill: (s0.color || 'var(--qinghua)'), opacity: .08 }));
    }

    // 折线
    series.forEach(function (s) {
      var d = '';
      s.data.forEach(function (p, i) { d += (i ? ' L ' : 'M ') + sx(p[0]) + ' ' + sy(p[1]); });
      svg.appendChild(el('path', {
        d: d, fill: 'none', stroke: s.color || 'var(--qinghua)',
        'stroke-width': s.width || 2, 'stroke-dasharray': s.dashed || null,
        'stroke-linejoin': 'round', 'stroke-linecap': 'round'
      }));
    });

    // 标注点
    (opts.markers || []).forEach(function (mk) {
      var x = sx(mk.x), y = sy(mk.y);
      svg.appendChild(el('circle', { cx: x, cy: y, r: mk.r || 4, fill: mk.color || 'var(--zhusha)', stroke: 'var(--paper-2)', 'stroke-width': 1.5 }));
      if (mk.label) {
        var anchor = mk.anchor || 'middle';
        var dx = mk.dx || 0, dy = mk.dy || -10;
        svg.appendChild(txt(mk.label, { x: x + dx, y: y + dy, 'text-anchor': anchor, 'font-size': mk.size || 11, fill: mk.color || 'var(--zhusha)', 'font-weight': 700, 'font-family': DEFAULT_FONT }));
      }
    });

    // 轴标题
    if (opts.xLabel) svg.appendChild(txt(opts.xLabel, { x: m.l + iw / 2, y: H - 4, 'text-anchor': 'middle', 'font-size': 11, fill: 'var(--ink-soft)', 'font-family': DEFAULT_FONT }));
    if (opts.yLabel) {
      var yt = txt(opts.yLabel, { x: 12, y: m.t + ih / 2, 'text-anchor': 'middle', 'font-size': 11, fill: 'var(--ink-soft)', 'font-family': DEFAULT_FONT, transform: 'rotate(-90 12 ' + (m.t + ih / 2) + ')' });
      svg.appendChild(yt);
    }

    container.innerHTML = '';
    container.appendChild(svg);
    if (opts.legend && series.length > 1) renderLegend(container, series, opts.legendBefore);
  }

  /* ---------- 条形图 ---------- */
  function bar(container, opts) {
    var data = opts.data || [];
    var horizontal = opts.horizontal !== false; // 默认横向（中文标签更易读）
    var W = opts.width || 800;
    var barH = opts.barHeight || 34, gap = opts.gap || 12;
    var labelW = opts.labelWidth || 150;
    var H = horizontal
      ? data.length * (barH + gap) + gap + (opts.bottomPad || 30)
      : (opts.height || 300);
    var m = { t: 10, r: opts.rightPad || 60, b: opts.bottomPad || 30, l: horizontal ? labelW : 44 };
    var iw = W - m.l - m.r;
    var fmtY = opts.formatY || fmtNum;
    var vmax = Math.max.apply(null, data.map(function (d) { return Math.abs(d.value); }).concat([1]));
    var vmin = Math.min.apply(null, data.map(function (d) { return d.value; }).concat([0]));
    var lo = Math.min(0, vmin), hi = vmax;
    var sx = function (v) { return m.l + ((v - lo) / (hi - lo)) * iw; };

    var svg = el('svg', { viewBox: '0 0 ' + W + ' ' + H, role: 'img', 'aria-label': opts.ariaLabel || '条形图', preserveAspectRatio: 'xMidYMid meet' });

    if (horizontal) {
      // 零轴
      svg.appendChild(el('line', { x1: sx(0), y1: m.t, x2: sx(0), y2: H - m.b, stroke: 'var(--line-strong)', 'stroke-width': 1 }));
      data.forEach(function (d, i) {
        var y = m.t + gap + i * (barH + gap);
        var x0 = sx(0), x1 = sx(d.value);
        var color = d.color || (d.value < 0 ? 'var(--zhusha)' : 'var(--qingci)');
        svg.appendChild(el('rect', { x: Math.min(x0, x1), y: y, width: Math.abs(x1 - x0), height: barH, fill: color, opacity: .85, rx: 2 }));
        svg.appendChild(txt(d.label, { x: m.l - 8, y: y + barH / 2 + 4, 'text-anchor': 'end', 'font-size': 12, fill: 'var(--ink)', 'font-family': DEFAULT_FONT }));
        svg.appendChild(txt(fmtY(d.value), { x: (d.value >= 0 ? x1 + 6 : x1 - 6), y: y + barH / 2 + 4, 'text-anchor': (d.value >= 0 ? 'start' : 'end'), 'font-size': 12, 'font-weight': 700, fill: color, 'font-family': DEFAULT_FONT }));
      });
      if (opts.xLabel) svg.appendChild(txt(opts.xLabel, { x: m.l + iw / 2, y: H - 8, 'text-anchor': 'middle', 'font-size': 11, fill: 'var(--ink-soft)', 'font-family': DEFAULT_FONT }));
    } else {
      var bw = iw / data.length;
      svg.appendChild(el('line', { x1: m.l, y1: H - m.b, x2: W - m.r, y2: H - m.b, stroke: 'var(--line-strong)', 'stroke-width': 1 }));
      data.forEach(function (d, i) {
        var x = m.l + i * bw + bw * 0.15;
        var y0 = sx === null ? 0 : (m.t + (H - m.t - m.b));
        var valY = m.t + (hi - Math.max(d.value, 0)) / (hi - lo) * (H - m.t - m.b);
        var zeroY = m.t + (hi - 0) / (hi - lo) * (H - m.t - m.b);
        var y = Math.min(valY, zeroY), h = Math.abs(zeroY - valY);
        var color = d.color || (d.value < 0 ? 'var(--zhusha)' : 'var(--qingci)');
        svg.appendChild(el('rect', { x: x, y: y, width: bw * 0.7, height: Math.max(h, 1), fill: color, opacity: .85, rx: 2 }));
        svg.appendChild(txt(d.label, { x: x + bw * 0.35, y: H - m.b + 18, 'text-anchor': 'middle', 'font-size': 11, fill: 'var(--ink-soft)', 'font-family': DEFAULT_FONT }));
        svg.appendChild(txt(fmtY(d.value), { x: x + bw * 0.35, y: y - 5, 'text-anchor': 'middle', 'font-size': 11, 'font-weight': 700, fill: color, 'font-family': DEFAULT_FONT }));
      });
    }

    container.innerHTML = '';
    container.appendChild(svg);
  }

  function renderLegend(container, series, before) {
    var leg = document.createElement('div');
    leg.className = 'chart-legend';
    series.forEach(function (s) {
      if (!s.name) return;
      var key = document.createElement('span');
      key.className = 'key';
      var sw = document.createElement('span');
      sw.className = 'swatch';
      sw.style.background = s.color || 'var(--qinghua)';
      if (s.dashed) sw.style.backgroundImage = 'repeating-linear-gradient(90deg,' + (s.color || 'var(--qinghua)') + ' 0 4px,transparent 4px 7px)';
      key.appendChild(sw);
      key.appendChild(document.createTextNode(s.name));
      leg.appendChild(key);
    });
    if (before) container.insertBefore(leg, container.firstChild); else container.appendChild(leg);
  }

  global.Chart = { line: line, bar: bar, fmtNum: fmtNum };
})(window);
