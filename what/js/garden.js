/* ==========================================================================
   garden.js — the finale: a bed you can plant.

   Every plant is grown from a seed: a branching stem, a few leaves, and —
   because everything in this field guide should rhyme — a bloom that is a
   tiny phyllotaxis sunflower head. Plant as many as you like, name the
   garden, and take it home as a PNG.
   ========================================================================== */

(function (global) {
  "use strict";

  var GA = Math.PI * (3 - Math.sqrt(5));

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
    return [ca[0] + (cb[0] - ca[0]) * t, ca[1] + (cb[1] - ca[1]) * t, ca[2] + (cb[2] - ca[2]) * t];
  }
  function rgba(c, a) { return "rgba(" + (c[0] | 0) + "," + (c[1] | 0) + "," + (c[2] | 0) + "," + a + ")"; }

  var PALETTES = {
    meadow: { stem: ["#2e6b4f", "#8fe6ae"], bloom: ["#f2cd6a", "#43b47b"], leaf: "#3f9c63" },
    dusk:   { stem: ["#2b5f66", "#7fd8cb"], bloom: ["#efc96b", "#e07a9a"], leaf: "#4fae9a" },
    ember:  { stem: ["#5c4a2e", "#c9a25a"], bloom: ["#f2a65a", "#e0d27a"], leaf: "#8a7a3a" },
    frost:  { stem: ["#3d6b52", "#bfe8d0"], bloom: ["#bfe8ff", "#7fd8cb"], leaf: "#6fae8a" },
  };

  var ADJ = ["luminous", "quiet", "golden", "winding", "patient", "spiral", "brave", "tidal", "ember", "vernal"];
  var NOUN = ["helix", "frond", "umbel", "rachis", "theca", "volva", "stipa", "flora", "radix", "coma"];

  function gardenName(seed) {
    var r = mulberry32(seed);
    return ADJ[(r() * ADJ.length) | 0] + " " + NOUN[(r() * NOUN.length) | 0];
  }

  /* --- grow one plant's geometry in local space (base at 0,0, up = -y) --- */
  function genPlant(rng, depth, len, width) {
    var branches = [], blooms = [], leaves = [];
    function grow(x, y, angle, length, w, d) {
      var segs = 3, cx = x, cy = y, ca = angle;
      for (var s = 0; s < segs; s++) {
        var na = ca + (rng() - 0.5) * 0.3;
        var nl = length / segs;
        var nx = cx + Math.cos(na) * nl;
        var ny = cy + Math.sin(na) * nl;
        branches.push({ x1: cx, y1: cy, x2: nx, y2: ny, w: w * (1 - (s / segs) * 0.35), d: d });
        cx = nx; cy = ny; ca = na;
      }
      if (d >= depth || length < 7) {
        blooms.push({ x: cx, y: cy, r: 6 + rng() * 8, h: rng() });
        if (rng() < 0.6) leaves.push({ x: cx, y: cy, a: ca + (rng() < 0.5 ? 1 : -1) * 1.2, s: 3 + rng() * 4 });
        return;
      }
      if (rng() < 0.78) leaves.push({ x: cx, y: cy, a: ca + (rng() < 0.5 ? 1 : -1) * (1.1 + rng() * 0.5), s: 3 + rng() * 5 });
      var n = rng() < 0.82 ? 2 : 1;
      for (var c = 0; c < n; c++) {
        var dir = (c === 0 ? -1 : 1) * (rng() < 0.5 ? 1 : -1);
        grow(cx, cy, ca + dir * (0.3 + rng() * 0.5), length * (0.62 + rng() * 0.22), w * 0.66, d + 1);
      }
    }
    grow(0, 0, -Math.PI / 2, len, width, 0);
    return { branches: branches, blooms: blooms, leaves: leaves };
  }

  function Garden(canvas, options) {
    var o = options || {};
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.paletteName = o.palette || "meadow";
    this.depth = o.depth || 5;
    // Divergence angle (radians) of the tiny sunflower heads in the blooms.
    this.bloomAngle = o.bloomAngle != null ? o.bloomAngle : GA;
    // Seed count per bloom head. Parameterised so a future dial can change
    // it; k = c/√n below keeps the head's outer radius at c for any n, so
    // the bloom's silhouette never changes — only its grain.
    this.bloomSeeds = o.bloomSeeds || 26;
    this.seed = (Math.random() * 1e9) | 0;
    this.name = gardenName(this.seed);
    this.plants = [];
    this._raf = null;
    this._reduced = global.matchMedia &&
      global.matchMedia("(prefers-reduced-motion: reduce)").matches;

    this._onResize = this._resize.bind(this);
    if (global.ResizeObserver) {
      this._ro = new ResizeObserver(this._onResize);
      this._ro.observe(canvas);
    } else {
      global.addEventListener("resize", this._onResize);
    }
    this._resize();
  }

  Garden.prototype._resize = function () {
    var dpr = Math.min(global.devicePixelRatio || 1, 2);
    var rect = this.canvas.getBoundingClientRect();
    this.w = Math.max(1, Math.round(rect.width));
    this.h = Math.max(1, Math.round(rect.height));
    this.dpr = dpr;
    this.canvas.width = this.w * dpr;
    this.canvas.height = this.h * dpr;
    this.render();
  };

  Garden.prototype.groundY = function () { return this.h * 0.86; };

  // xNorm in [0,1]
  Garden.prototype.plantAt = function (xNorm, sizeScale) {
    var rng = mulberry32((Math.random() * 1e9) | 0);
    var s = sizeScale != null ? sizeScale : 0.8 + Math.random() * 0.5;
    var geo = genPlant(rng, this.depth, this.h * 0.19 * s, this.h * 0.009 * s);
    var plant = {
      x: xNorm * this.w,
      geo: geo,
      t: this._reduced ? 1 : 0,
      born: performance.now(),
      pal: PALETTES[this.paletteName],
    };
    this.plants.push(plant);
    this._animate();
    this.render();
    return plant;
  };

  Garden.prototype.clear = function () {
    this.plants = [];
    this.render();
  };

  Garden.prototype.rename = function () {
    this.seed = (Math.random() * 1e9) | 0;
    this.name = gardenName(this.seed);
    return this.name;
  };

  // Re-angle every bloom at once — Observation 01's dial, one scale down.
  Garden.prototype.setBloomAngle = function (rad) {
    this.bloomAngle = rad;
    this.render();
  };

  // Re-grain every bloom at once — the second knob on the same head. n only
  // changes the grain: k = c/√n keeps every seed within the same outer radius
  // c, so the head's silhouette is identical and only its coarseness moves.
  Garden.prototype.setBloomSeeds = function (n) {
    this.bloomSeeds = Math.max(1, Math.round(n));
    this.render();
  };

  Garden.prototype._animate = function () {
    if (this._reduced || this._raf) return;
    var self = this;
    var tick = function () {
      var moving = false;
      var now = performance.now();
      self.plants.forEach(function (p) {
        var t = Math.min(1, (now - p.born) / 900);
        p.t = 1 - Math.pow(1 - t, 3);
        if (t < 1) moving = true;
      });
      self.render();
      if (moving) self._raf = requestAnimationFrame(tick);
      else self._raf = null;
    };
    this._raf = requestAnimationFrame(tick);
  };

  Garden.prototype._drawBloom = function (ctx, b, pal) {
    // a tiny phyllotaxis sunflower head
    var n = this.bloomSeeds || 26;
    var c = b.r;
    var k = c / Math.sqrt(n);   // outer radius stays c for any n
    var colA = hexToRgb(pal.bloom[0]), colB = hexToRgb(pal.bloom[1]);
    ctx.save();
    ctx.translate(b.x, b.y);
    for (var i = 0; i < n; i++) {
      var t = i / n;
      var r = k * Math.sqrt(i);
      var th = i * this.bloomAngle + b.h * 6.28;
      var col = mix(pal.bloom[0], pal.bloom[1], t);
      ctx.fillStyle = rgba(col, 0.9);
      ctx.beginPath();
      ctx.arc(r * Math.cos(th), r * Math.sin(th), Math.max(0.6, k * 0.42), 0, 6.2832);
      ctx.fill();
    }
    ctx.restore();
  };

  Garden.prototype.render = function () {
    var ctx = this.ctx;
    if (!ctx || !this.w) return;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.clearRect(0, 0, this.w, this.h);

    var gy = this.groundY();

    // soil line
    var grad = ctx.createLinearGradient(0, gy - 6, 0, this.h);
    grad.addColorStop(0, "rgba(127,224,166,0.10)");
    grad.addColorStop(1, "rgba(12,26,19,0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, gy - 2, this.w, this.h - gy + 2);
    ctx.strokeStyle = "rgba(178,224,194,0.22)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, gy);
    ctx.lineTo(this.w, gy);
    ctx.stroke();

    var self = this;
    this.plants.forEach(function (p) {
      var pal = p.pal;
      ctx.save();
      ctx.translate(p.x, gy);
      var s = p.t;
      ctx.scale(s, s);
      ctx.lineCap = "round";
      // branches
      p.geo.branches.forEach(function (b) {
        var t = b.d / Math.max(1, self.depth);
        ctx.strokeStyle = rgba(mix(pal.stem[0], pal.stem[1], t), 0.95);
        ctx.lineWidth = Math.max(0.6, b.w);
        ctx.beginPath();
        ctx.moveTo(b.x1, b.y1);
        ctx.lineTo(b.x2, b.y2);
        ctx.stroke();
      });
      // leaves
      p.geo.leaves.forEach(function (lf) {
        ctx.save();
        ctx.translate(lf.x, lf.y);
        ctx.rotate(lf.a);
        ctx.fillStyle = rgba(hexToRgb(pal.leaf), 0.75);
        ctx.beginPath();
        ctx.ellipse(lf.s * 1.4, 0, lf.s * 1.4, lf.s * 0.55, 0, 0, 6.2832);
        ctx.fill();
        ctx.restore();
      });
      // blooms (phyllotaxis heads)
      p.geo.blooms.forEach(function (b) { self._drawBloom(ctx, b, pal); });
      ctx.restore();
    });
  };

  Garden.prototype.destroy = function () {
    if (this._raf) cancelAnimationFrame(this._raf);
    if (this._ro) this._ro.disconnect();
    else global.removeEventListener("resize", this._onResize);
  };

  global.Garden = Garden;
  global.GARDEN_PALETTES = PALETTES;
  global.gardenName = gardenName;

})(window);