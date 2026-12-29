/* ==========================================================================
   dla.js — diffusion-limited aggregation (Witten & Sander, 1981).

   Drop a random walker on the edge of the disc; let it wander until it bumps
   the growing cluster, where it sticks. Repeat. From pure chance the aggregate
   grows branching, self-similar fractals — the geometry of lightning, corrosion
   and mineral dendrites. Here it grows live, particle by particle.
   ========================================================================== */

(function (global) {
  "use strict";

  function hexToRgb(hex) {
    var h = hex.replace("#", "");
    return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
  }
  function mix(a, b, t) {
    var ca = hexToRgb(a), cb = hexToRgb(b);
    return [ca[0] + (cb[0] - ca[0]) * t, ca[1] + (cb[1] - ca[1]) * t, ca[2] + (cb[2] - ca[2]) * t];
  }
  var RAMP = [[0, "#f2cd6a"], [0.5, "#8fd8a0"], [1, "#3fa876"]];
  function ramp(t) {
    for (var i = 0; i < RAMP.length - 1; i++) {
      if (t <= RAMP[i + 1][0]) {
        var k = (t - RAMP[i][0]) / (RAMP[i + 1][0] - RAMP[i][0]);
        return mix(RAMP[i][1], RAMP[i + 1][1], Math.max(0, Math.min(1, k)));
      }
    }
    return hexToRgb(RAMP[RAMP.length - 1][1]);
  }

  function DLA(canvas, options) {
    var o = options || {};
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.N = o.N || 220;
    this.walkers = o.walkers || 260;
    this.stepsPerFrame = o.stepsPerFrame || 6;
    this.inward = o.inward != null ? o.inward : 0.16;
    this.maxParticles = o.maxParticles || 26000;

    this.off = document.createElement("canvas");
    this.off.width = this.N; this.off.height = this.N;
    this.octx = this.off.getContext("2d");

    this._reduced = global.matchMedia &&
      global.matchMedia("(prefers-reduced-motion: reduce)").matches;
    this._raf = null;

    this.reset();

    this._onResize = this._resize.bind(this);
    if (global.ResizeObserver) {
      this._ro = new ResizeObserver(this._onResize);
      this._ro.observe(canvas);
    } else {
      global.addEventListener("resize", this._onResize);
    }
    this._resize();
  }

  DLA.prototype.reset = function () {
    var n2 = this.N * this.N;
    this.occ = new Uint8Array(n2);
    this.count = 0;
    this.maxR = 2;
    var c = (this.N / 2) | 0;
    this.occ[c * this.N + c] = 1;
    this.count = 1;

    // clear accumulation buffer
    this.octx.clearRect(0, 0, this.N, this.N);
    this._dot(c + 0.5, c + 0.5, 1);

    // walkers released on a ring
    this.wx = new Float32Array(this.walkers);
    this.wy = new Float32Array(this.walkers);
    for (var i = 0; i < this.walkers; i++) this._spawn(i);
    this.full = false;
  };

  DLA.prototype._spawn = function (i) {
    var N = this.N, c = N / 2;
    var rRelease = Math.min(N * 0.47, Math.max(this.maxR + 6, N * 0.4));
    var a = Math.random() * Math.PI * 2;
    this.wx[i] = c + Math.cos(a) * rRelease;
    this.wy[i] = c + Math.sin(a) * rRelease;
  };

  DLA.prototype._dot = function (x, y, rNorm) {
    var col = ramp(rNorm);
    var octx = this.octx;
    // halo
    octx.globalCompositeOperation = "lighter";
    octx.fillStyle = "rgba(" + (col[0] | 0) + "," + (col[1] | 0) + "," + (col[2] | 0) + ",0.14)";
    octx.beginPath();
    octx.arc(x, y, 2.2, 0, 6.2832);
    octx.fill();
    // core
    octx.fillStyle = "rgba(" + (col[0] | 0) + "," + (col[1] | 0) + "," + (col[2] | 0) + ",0.95)";
    octx.beginPath();
    octx.arc(x, y, 0.9, 0, 6.2832);
    octx.fill();
    octx.globalCompositeOperation = "source-over";
  };

  DLA.prototype._stepOne = function (i) {
    var N = this.N, c = N / 2;
    var x = this.wx[i], y = this.wy[i];
    // gentle drift inward, else random walk
    if (Math.random() < this.inward) {
      var dx = c - x, dy = c - y;
      var d = Math.hypot(dx, dy) || 1;
      x += (dx / d); y += (dy / d);
    } else {
      var a = Math.random() * Math.PI * 2;
      x += Math.cos(a); y += Math.sin(a);
    }
    // kill if outside
    var rc = Math.hypot(x - c, y - c);
    if (rc > N * 0.49) { this._spawn(i); return; }
    var xi = x | 0, yi = y | 0;
    if (xi < 0 || yi < 0 || xi >= N || yi >= N) { this._spawn(i); return; }
    // stick if adjacent to cluster
    for (var oy = -1; oy <= 1; oy++) {
      for (var ox = -1; ox <= 1; ox++) {
        if (!ox && !oy) continue;
        var nx = xi + ox, ny = yi + oy;
        if (nx < 0 || ny < 0 || nx >= N || ny >= N) continue;
        if (this.occ[ny * N + nx]) {
          this.occ[yi * N + xi] = 1;
          this.count++;
          var rNorm = Math.min(1, rc / (N * 0.45));
          if (rc > this.maxR) this.maxR = rc;
          this._dot(xi + 0.5, yi + 0.5, rNorm);
          this._spawn(i);
          return;
        }
      }
    }
    this.wx[i] = x; this.wy[i] = y;
  };

  DLA.prototype.grow = function (frames) {
    var f = frames || 1;
    for (var s = 0; s < f; s++) {
      for (var i = 0; i < this.walkers; i++) this._stepOne(i);
      if (this.count >= this.maxParticles) { this.full = true; break; }
    }
  };

  DLA.prototype._resize = function () {
    var dpr = Math.min(global.devicePixelRatio || 1, 2);
    var rect = this.canvas.getBoundingClientRect();
    this.w = Math.max(1, Math.round(rect.width));
    this.h = Math.max(1, Math.round(rect.height));
    this.dpr = dpr;
    this.canvas.width = this.w * dpr;
    this.canvas.height = this.h * dpr;
    this.render();
  };

  DLA.prototype.render = function () {
    var ctx = this.ctx;
    if (!ctx || !this.w) return;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.clearRect(0, 0, this.w, this.h);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(this.off, 0, 0, this.w, this.h);
  };

  DLA.prototype.start = function () {
    if (this._reduced) { this.grow(600); this.render(); return; }
    if (this._raf) return;
    var self = this;
    var tick = function () {
      if (self.full) { self._raf = null; return; }   // grown full — rest
      for (var s = 0; s < Math.max(1, Math.round(self.stepsPerFrame)); s++) {
        for (var i = 0; i < self.walkers; i++) self._stepOne(i);
        if (self.count >= self.maxParticles) { self.full = true; break; }
      }
      self.render();
      self._raf = requestAnimationFrame(tick);
    };
    this._raf = requestAnimationFrame(tick);
  };
  DLA.prototype.stop = function () {
    if (this._raf) cancelAnimationFrame(this._raf);
    this._raf = null;
  };
  DLA.prototype.setSpeed = function (steps) { this.stepsPerFrame = steps; };
  DLA.prototype.reseed = function () {
    this.reset();
    if (this._reduced) this.grow(600);   // show a finished aggregate at once
    this.render();
    if (!this._reduced && !this._raf) this.start();
  };
  DLA.prototype.destroy = function () {
    this.stop();
    if (this._ro) this._ro.disconnect();
    else global.removeEventListener("resize", this._onResize);
  };

  global.DLA = DLA;

})(window);