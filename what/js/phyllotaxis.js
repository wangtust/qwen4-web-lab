/* ==========================================================================
   phyllotaxis.js — Vogel's model of a sunflower head, drawn live.

   Seed n is placed at   θ = n·α   and   r = c·√n.
   The square root gives every seed an equal share of area; the angle α decides
   whether the head packs perfectly (golden angle) or collapses into spokes.
   ========================================================================== */

(function (global) {
  "use strict";

  var PHI = (1 + Math.sqrt(5)) / 2;
  // The golden angle in degrees: 360 / φ²  ≈ 137.50776405°
  var GOLDEN_ANGLE_DEG = 360 / (PHI * PHI);

  /* --- small colour helpers ------------------------------------------- */
  function hexToRgb(hex) {
    var h = hex.replace("#", "");
    return [
      parseInt(h.slice(0, 2), 16),
      parseInt(h.slice(2, 4), 16),
      parseInt(h.slice(4, 6), 16),
    ];
  }
  function mix(a, b, t) {
    var ca = hexToRgb(a), cb = hexToRgb(b);
    return [
      Math.round(ca[0] + (cb[0] - ca[0]) * t),
      Math.round(ca[1] + (cb[1] - ca[1]) * t),
      Math.round(ca[2] + (cb[2] - ca[2]) * t),
    ];
  }
  function rgba(c, a) { return "rgba(" + c[0] + "," + c[1] + "," + c[2] + "," + a + ")"; }

  // Three-stop ramp: young gold centre → yellow-green → chlorophyll rim.
  var RAMP = [
    [0.0, "#f2cd6a"],
    [0.45, "#c3ca6e"],
    [1.0, "#43b47b"],
  ];
  function rampColor(t) {
    for (var i = 0; i < RAMP.length - 1; i++) {
      var t0 = RAMP[i][0], t1 = RAMP[i + 1][0];
      if (t <= t1) {
        var k = (t - t0) / (t1 - t0);
        return mix(RAMP[i][1], RAMP[i + 1][1], Math.max(0, Math.min(1, k)));
      }
    }
    return hexToRgb(RAMP[RAMP.length - 1][1]);
  }

  /* --- easing ---------------------------------------------------------- */
  function easeOutCubic(t) { return 1 - Math.pow(1 - t, 3); }

  /* ======================================================================
     Phyllotaxis
     ====================================================================== */
  function Phyllotaxis(canvas, options) {
    var o = options || {};
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");

    this.angleDeg = o.angleDeg != null ? o.angleDeg : GOLDEN_ANGLE_DEG;
    this.count = o.count != null ? o.count : 1400;
    this.seedScale = o.seedScale != null ? o.seedScale : 1;
    this.glow = o.glow !== false;
    this.autoRotate = !!o.autoRotate;
    this.rotateSpeed = o.rotateSpeed != null ? o.rotateSpeed : 0.0016;
    this.centerX = o.centerX != null ? o.centerX : 0.5;
    this.centerY = o.centerY != null ? o.centerY : 0.5;
    this.sizeFactor = o.sizeFactor != null ? o.sizeFactor : 0.84;

    this.progress = 1;          // 0..1 growth
    this.rotation = 0;
    this.parallax = { x: 0, y: 0, tx: 0, ty: 0 };
    this.spirals = o.spirals || null;   // { a, b, showA, showB }

    this._raf = null;
    this._growStart = 0;
    this._growDur = 0;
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

    if (this.autoRotate && !this._reduced) this._loop();
  }

  Phyllotaxis.prototype._resize = function () {
    var dpr = Math.min(global.devicePixelRatio || 1, 2);
    var rect = this.canvas.getBoundingClientRect();
    var w = Math.max(1, Math.round(rect.width));
    var h = Math.max(1, Math.round(rect.height));
    this.w = w; this.h = h; this.dpr = dpr;
    this.canvas.width = w * dpr;
    this.canvas.height = h * dpr;
    this.render();
  };

  Phyllotaxis.prototype.setAngle = function (deg) {
    this.angleDeg = deg;
    this.render();
  };

  Phyllotaxis.prototype.setCount = function (n) {
    this.count = n;
    this.render();
  };

  Phyllotaxis.prototype.setSpirals = function (s) {
    this.spirals = s;
    this.render();
  };

  // Animate the head growing from the centre outwards.
  Phyllotaxis.prototype.grow = function (duration) {
    if (this._reduced || !duration) { this.progress = 1; this.render(); return; }
    var self = this;
    this._growStart = performance.now();
    this._growDur = duration;
    this.progress = 0;
    if (this._raf) cancelAnimationFrame(this._raf);
    var step = function (now) {
      var t = Math.min(1, (now - self._growStart) / self._growDur);
      self.progress = easeOutCubic(t);
      self.render();
      if (t < 1 || self.autoRotate) {
        self._raf = requestAnimationFrame(step);
      } else {
        self._raf = null;
      }
    };
    this._raf = requestAnimationFrame(step);
  };

  Phyllotaxis.prototype._loop = function () {
    var self = this;
    var tick = function () {
      if (self._visible === false) { self._raf = null; return; }
      self.rotation += self.rotateSpeed;
      // ease parallax toward its target
      self.parallax.x += (self.parallax.tx - self.parallax.x) * 0.06;
      self.parallax.y += (self.parallax.ty - self.parallax.y) * 0.06;
      self.render();
      self._raf = requestAnimationFrame(tick);
    };
    if (!this._raf) this._raf = requestAnimationFrame(tick);
  };

  Phyllotaxis.prototype.setParallaxTarget = function (nx, ny) {
    // nx, ny in [-1, 1]
    this.parallax.tx = nx * 14;
    this.parallax.ty = ny * 14;
    if (this._reduced) { this.parallax.x = this.parallax.tx; this.parallax.y = this.parallax.ty; }
  };

  // Pause/resume the animation loop while the canvas is off screen, so a
  // scrolling reader is not paying for a spinning head they cannot see.
  Phyllotaxis.prototype.setVisible = function (visible) {
    this._visible = visible !== false;
    if (!this._visible) {
      if (this._raf) { cancelAnimationFrame(this._raf); this._raf = null; }
    } else {
      // finish any growth that was interrupted while hidden
      if (this.progress < 1 && this._growDur) this.progress = 1;
      this.render();
      if (this.autoRotate && !this._reduced && !this._raf) this._loop();
    }
  };

  Phyllotaxis.prototype.render = function () {
    var ctx = this.ctx;
    if (!ctx || !this.w) return;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.clearRect(0, 0, this.w, this.h);

    var cx = this.w * this.centerX + this.parallax.x;
    var cy = this.h * this.centerY + this.parallax.y;
    var maxR = Math.min(this.w, this.h) / 2 * this.sizeFactor;

    var alphaRad = this.angleDeg * Math.PI / 180;
    var c = maxR / Math.sqrt(Math.max(1, this.count - 1));
    var rot = this.rotation;
    var n = this.count;
    var prog = this.progress;

    // Pre-compute seed positions & colours once per render.
    var pts = new Array(n);
    var spacing = maxR / Math.sqrt(n);
    for (var i = 0; i < n; i++) {
      var t = i / (n - 1 || 1);
      var r = c * Math.sqrt(i);
      var th = i * alphaRad + rot;
      var x = cx + r * Math.cos(th);
      var y = cy + r * Math.sin(th);
      var col = rampColor(t);
      var sr = spacing * 0.42 * this.seedScale * (0.62 + 0.6 * t);
      pts[i] = { x: x, y: y, r: sr, col: col, t: t };
    }

    // Growth: a soft moving frontier (only while actually growing).
    var frontier = prog * n;
    var fw = prog < 1 ? 30 : 0;

    // --- glow pass (only when glowing) ---
    if (this.glow && !this._reduced) {
      ctx.globalCompositeOperation = "lighter";
      for (var g = 0; g < n; g++) {
        if (g > frontier) break;
        var p = pts[g];
        var fade = (fw && g > frontier - fw) ? Math.max(0, (frontier - g) / fw) : 1;
        ctx.fillStyle = rgba(p.col, 0.10 * fade);
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * 2.6, 0, 6.2832);
        ctx.fill();
      }
      ctx.globalCompositeOperation = "source-over";
    }

    // --- seed pass ---
    for (var s = 0; s < n; s++) {
      if (s > frontier) break;
      var q = pts[s];
      var a = (fw && s > frontier - fw) ? Math.max(0, (frontier - s) / fw) : 1;
      ctx.fillStyle = rgba(q.col, a);
      ctx.beginPath();
      ctx.arc(q.x, q.y, q.r, 0, 6.2832);
      ctx.fill();
    }

    // --- spiral families (observation 02) ---
    if (this.spirals) this._drawSpirals(ctx, cx, cy, maxR, alphaRad, c, rot, n, pts);
  };

  Phyllotaxis.prototype._drawSpirals = function (ctx, cx, cy, maxR, alphaRad, c, rot, n, pts) {
    var fams = this.spirals;
    function family(m, color) {
      if (!m || m < 2) return;
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.1;
      ctx.globalAlpha = 0.85;
      for (var k = 0; k < m; k++) {
        ctx.beginPath();
        var started = false;
        for (var j = k; j < n; j += m) {
          var p = pts[j];
          if (!started) { ctx.moveTo(p.x, p.y); started = true; }
          else ctx.lineTo(p.x, p.y);
        }
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
    if (fams.showB) family(fams.b, "rgba(127,224,166,0.75)");
    if (fams.showA) family(fams.a, "rgba(239,201,107,0.8)");
  };

  Phyllotaxis.prototype.destroy = function () {
    if (this._raf) cancelAnimationFrame(this._raf);
    if (this._ro) this._ro.disconnect();
    else global.removeEventListener("resize", this._onResize);
  };

  // Expose
  global.Phyllotaxis = Phyllotaxis;
  global.GOLDEN_ANGLE_DEG = GOLDEN_ANGLE_DEG;

})(window);