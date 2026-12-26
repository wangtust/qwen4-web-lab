/* ==========================================================================
   lsystem.js — Lindenmayer systems, drawn by a turtle.

   A grammar is an axiom plus rewriting rules. Applying the rules in parallel,
   iteration after iteration, grows a string; a turtle reads that string —
   forward, turn, remember, return — and draws the plant. This is the formalism
   Aristid Lindenmayer introduced in 1968 to model plant development.
   ========================================================================== */

(function (global) {
  "use strict";

  /* --- reproducible randomness so a plant is stable while you tune it ---- */
  function mulberry32(seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function hexToRgb(hex) {
    var h = hex.replace("#", "");
    return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
  }
  function mix(a, b, t) {
    var ca = hexToRgb(a), cb = hexToRgb(b);
    return [Math.round(ca[0] + (cb[0] - ca[0]) * t),
            Math.round(ca[1] + (cb[1] - ca[1]) * t),
            Math.round(ca[2] + (cb[2] - ca[2]) * t)];
  }
  function rgba(c, a) { return "rgba(" + c[0] + "," + c[1] + "," + c[2] + "," + a + ")"; }

  // Trunk → tip colour ramp for the branches.
  function branchColor(t) {
    if (t < 0.5) return mix("#2e6b4f", "#4fae74", t / 0.5);
    return mix("#4fae74", "#8fe6ae", (t - 0.5) / 0.5);
  }

  /* --- the grammars on offer -------------------------------------------- */
  var GRAMMARS = {
    tree: {
      label: "tree",
      axiom: "X",
      rules: { X: "F[+X][-X]FX", F: "FF" },
      angle: 25, angleMin: 10, angleMax: 40, angleStep: 0.5,
      depth: 6, depthMin: 1, depthMax: 7,
      wild: 0.25, weight: 1,
      note: "X → F[+X][−X]FX · F → FF",
    },
    shrub: {
      label: "shrub",
      axiom: "F",
      rules: { F: "FF+[+F-F-F]-[-F+F+F]" },
      angle: 22.5, angleMin: 10, angleMax: 40, angleStep: 0.5,
      depth: 5, depthMin: 1, depthMax: 6,
      wild: 0.3, weight: 1,
      note: "F → FF+[+F−F−F]−[−F+F+F]",
    },
    algae: {
      label: "algae",
      axiom: "F",
      rules: { F: "F[+F]F[-F]F" },
      angle: 18, angleMin: 6, angleMax: 35, angleStep: 0.5,
      depth: 5, depthMin: 1, depthMax: 6,
      wild: 0.45, weight: 0.8,
      note: "F → F[+F]F[−F]F",
    },
    fractal: {
      label: "fractal",
      axiom: "F--F--F",
      rules: { F: "F+F--F+F" },
      angle: 60, angleMin: 30, angleMax: 90, angleStep: 1,
      depth: 4, depthMin: 1, depthMax: 5,
      wild: 0, weight: 0.42,
      note: "F → F+F−−F+F  (Koch)",
    },
  };

  var MAX_STRING = 120000;

  /* ======================================================================
     LSystem
     ====================================================================== */
  function LSystem(canvas, options) {
    var o = options || {};
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");

    this.grammar = GRAMMARS[o.grammar || "tree"];
    this.depth = o.depth != null ? o.depth : this.grammar.depth;
    this.angle = o.angle != null ? o.angle : this.grammar.angle;
    this.wild = o.wild != null ? o.wild : this.grammar.wild;
    this.seed = o.seed != null ? o.seed : (Math.random() * 1e9) | 0;

    this.showLeaves = o.showLeaves !== false;
    this._reduced = global.matchMedia &&
      global.matchMedia("(prefers-reduced-motion: reduce)").matches;

    this.segments = [];
    this.maxBirth = 1;
    this.progress = 1;
    this._raf = null;

    this._onResize = this._resize.bind(this);
    if (global.ResizeObserver) {
      this._ro = new ResizeObserver(this._onResize);
      this._ro.observe(canvas);
    } else {
      global.addEventListener("resize", this._onResize);
    }

    this._build();
    this._resize();
  }

  // Accepts a preset name ("tree") or a full grammar object (a custom one).
  LSystem.prototype.setGrammar = function (name) {
    var g = typeof name === "string" ? GRAMMARS[name] : name;
    if (!g || !g.axiom || !g.rules) return;
    this.grammar = g;
    this.depth = g.depth;
    this.angle = g.angle;
    this.wild = g.wild;
    this._build();
    this.render();
  };
  LSystem.prototype.setDepth = function (d) { this.depth = d; this._build(); this.render(); };
  LSystem.prototype.setAngle = function (a) { this.angle = a; this._build(); this.render(); };
  LSystem.prototype.setWild = function (w) { this.wild = w; this._build(); this.render(); };
  LSystem.prototype.reseed = function () { this.seed = (Math.random() * 1e9) | 0; this._build(); };

  /* --- parallel rewriting ---------------------------------------------- */
  LSystem.prototype._rewrite = function () {
    var s = this.grammar.axiom;
    var rules = this.grammar.rules;
    var gens = [s];                       // the string at every generation — for the trace
    for (var i = 0; i < this.depth; i++) {
      var next = [];
      for (var j = 0; j < s.length; j++) {
        var ch = s[j];
        next.push(rules[ch] != null ? rules[ch] : ch);
      }
      s = next.join("");
      gens.push(s);
      if (s.length > MAX_STRING) break;
    }
    this.generations = gens;
    return s;
  };

  /* --- turtle interpretation → segments --------------------------------- */
  LSystem.prototype._build = function () {
    var str = this._rewrite();
    var rand = mulberry32(this.seed);
    var delta = this.angle * Math.PI / 180;
    var wild = this.wild;

    var x = 0, y = 0, a = -Math.PI / 2;   // start pointing up
    var step = 10;
    var stack = [];
    var segs = [];
    var depth = 0;

    for (var i = 0; i < str.length; i++) {
      var c = str[i];
      if (c === "F" || c === "G") {
        var len = step * (1 + (rand() - 0.5) * wild * 0.6);
        var ang = a + (rand() - 0.5) * wild * delta * 0.7;
        var nx = x + len * Math.cos(ang);
        var ny = y + len * Math.sin(ang);
        segs.push({ x1: x, y1: y, x2: nx, y2: ny, d: depth });
        x = nx; y = ny;
      } else if (c === "f") {
        x += step * Math.cos(a); y += step * Math.sin(a);
      } else if (c === "+") {
        a += delta * (1 + (rand() - 0.5) * wild * 0.5);
      } else if (c === "-") {
        a -= delta * (1 + (rand() - 0.5) * wild * 0.5);
      } else if (c === "[") {
        stack.push({ x: x, y: y, a: a, d: depth });
        depth++;
      } else if (c === "]") {
        var st = stack.pop();
        if (st) { x = st.x; y = st.y; a = st.a; depth = st.d; }
      }
      // Any other symbol (X, A, B …) is a growth marker — nothing to draw.
    }

    // Group segments by depth and find the deepest branch.
    var byDepth = {};
    var maxD = 0;
    for (var k = 0; k < segs.length; k++) {
      var d = segs[k].d;
      if (d > maxD) maxD = d;
      (byDepth[d] = byDepth[d] || []).push(k);
    }

    // Assign a normalised "birth" time (0..1) so the plant grows trunk → tips
    // and every segment is fully opaque once growth completes.
    var maxBirth = maxD + 1;
    for (var lv = 0; lv <= maxD; lv++) {
      var group = byDepth[lv] || [];
      for (var gi = 0; gi < group.length; gi++) {
        var b = lv + (group.length ? gi / group.length : 0);
        segs[group[gi]].birth = (b / maxBirth) * 0.9;
      }
    }
    segs.sort(function (p, q) { return p.birth - q.birth; });

    this.segments = segs;
    this.maxDepth = maxD;
    this.maxBirth = 1;
    this._fit();
  };

  /* --- fit the drawing into the canvas ---------------------------------- */
  LSystem.prototype._fit = function () {
    if (!this.segments.length) { this._scale = 1; this._ox = 0; this._oy = 0; return; }
    var minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (var i = 0; i < this.segments.length; i++) {
      var s = this.segments[i];
      if (s.x1 < minX) minX = s.x1; if (s.x2 < minX) minX = s.x2;
      if (s.y1 < minY) minY = s.y1; if (s.y2 < minY) minY = s.y2;
      if (s.x1 > maxX) maxX = s.x1; if (s.x2 > maxX) maxX = s.x2;
      if (s.y1 > maxY) maxY = s.y1; if (s.y2 > maxY) maxY = s.y2;
    }
    this._bbox = { minX: minX, minY: minY, maxX: maxX, maxY: maxY };
    this._pendingFit = true;
  };

  LSystem.prototype._resize = function () {
    var dpr = Math.min(global.devicePixelRatio || 1, 2);
    var rect = this.canvas.getBoundingClientRect();
    this.w = Math.max(1, Math.round(rect.width));
    this.h = Math.max(1, Math.round(rect.height));
    this.dpr = dpr;
    this.canvas.width = this.w * dpr;
    this.canvas.height = this.h * dpr;
    this.render();
  };

  LSystem.prototype.render = function () {
    var ctx = this.ctx;
    if (!ctx || !this.w) return;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.clearRect(0, 0, this.w, this.h);
    var segs = this.segments;
    if (!segs.length) return;

    var pad = Math.min(this.w, this.h) * 0.08;
    var bb = this._bbox;
    var bw = Math.max(1e-6, bb.maxX - bb.minX);
    var bh = Math.max(1e-6, bb.maxY - bb.minY);
    var scale = Math.min((this.w - pad * 2) / bw, (this.h - pad * 2) / bh);
    var ox = (this.w - bw * scale) / 2 - bb.minX * scale;
    var oy = (this.h - bh * scale) / 2 - bb.minY * scale;

    var reveal = this.progress * this.maxBirth;
    var maxD = this.maxDepth || 1;
    var weight = this.grammar.weight || 1;

    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    // Glow pass.
    if (!this._reduced) {
      ctx.globalCompositeOperation = "lighter";
      for (var g = 0; g < segs.length; g++) {
        var sg = segs[g];
        if (sg.birth > reveal) break;
        var t = sg.d / maxD;
        var fadeIn = Math.min(1, (reveal - sg.birth) / 0.1);
        ctx.strokeStyle = rgba(branchColor(t), 0.08 * fadeIn);
        ctx.lineWidth = Math.min(15, ((1 - t) * 7 + 2) * weight * 2.1);
        ctx.beginPath();
        ctx.moveTo(ox + sg.x1 * scale, oy + sg.y1 * scale);
        ctx.lineTo(ox + sg.x2 * scale, oy + sg.y2 * scale);
        ctx.stroke();
      }
      ctx.globalCompositeOperation = "source-over";
    }

    // Core pass.
    for (var i = 0; i < segs.length; i++) {
      var s = segs[i];
      if (s.birth > reveal) break;
      var tt = s.d / maxD;
      var alpha = Math.min(1, (reveal - s.birth) / 0.1);
      var width = Math.max(0.6, ((1 - tt) * 6.5 + 1.1) * weight);
      ctx.strokeStyle = rgba(branchColor(tt), alpha);
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.moveTo(ox + s.x1 * scale, oy + s.y1 * scale);
      ctx.lineTo(ox + s.x2 * scale, oy + s.y2 * scale);
      ctx.stroke();
    }

    // Buds at the tips of the finest branches.
    if (this.showLeaves) {
      for (var b = 0; b < segs.length; b++) {
        var sb = segs[b];
        if (sb.birth > reveal) break;
        if (sb.d >= maxD - 0.5 && sb.d === this.maxDepth) {
          var la = Math.min(1, (reveal - sb.birth) / 0.1);
          ctx.fillStyle = rgba([239, 201, 107], 0.9 * la);
          ctx.beginPath();
          ctx.arc(ox + sb.x2 * scale, oy + sb.y2 * scale, 1.6, 0, 6.2832);
          ctx.fill();
        }
      }
    }
  };

  LSystem.prototype.grow = function (duration) {
    if (this._reduced || !duration) { this.progress = 1; this.render(); return; }
    var self = this;
    var start = performance.now();
    this.progress = 0;
    if (this._raf) cancelAnimationFrame(this._raf);
    var ease = function (t) { return 1 - Math.pow(1 - t, 2.2); };
    var step = function (now) {
      var t = Math.min(1, (now - start) / duration);
      self.progress = ease(t);
      self.render();
      self._raf = t < 1 ? requestAnimationFrame(step) : null;
    };
    this._raf = requestAnimationFrame(step);
  };

  LSystem.prototype.destroy = function () {
    if (this._raf) cancelAnimationFrame(this._raf);
    if (this._ro) this._ro.disconnect();
    else global.removeEventListener("resize", this._onResize);
  };

  global.LSystem = LSystem;
  global.GRAMMARS = GRAMMARS;

})(window);