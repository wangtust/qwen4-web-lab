/* ==========================================================================
   turing.js — reaction–diffusion patterns (the Gray–Scott model).

   Two virtual chemicals, U and V, diffuse through a grid at different speeds
   and react: U is consumed where V is present, V feeds on U. From nothing but
   two rules and a little noise, the grid spontaneously draws spots, stripes,
   labyrinths and waves — the patterns Turing showed in 1952 could account for
   marks on animal skins and shells.
   ========================================================================== */

(function (global) {
  "use strict";

  // Diffusion coefficients in the canonical Gray–Scott scaling (Karl Sims'
  // reference implementation uses the same pair with this stencil): the
  // inhibitor u spreads about twice as fast as the activator v.
  var Du = 1.0, Dv = 0.5, dt = 1.0;

  // Presets explored in the "pattern" observation. (f = feed, k = kill)
  var PRESETS = {
    spots:   { f: 0.0367, k: 0.0649, label: "spots" },
    stripes: { f: 0.0290, k: 0.0570, label: "stripes" },
    waves:   { f: 0.0140, k: 0.0510, label: "waves" },
    holes:   { f: 0.0390, k: 0.0580, label: "holes" },
    coral:   { f: 0.0545, k: 0.0620, label: "coral" },
  };

  function hexToRgb(hex) {
    var h = hex.replace("#", "");
    return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
  }
  function mix(a, b, t) {
    var ca = hexToRgb(a), cb = hexToRgb(b);
    return [ca[0] + (cb[0] - ca[0]) * t, ca[1] + (cb[1] - ca[1]) * t, ca[2] + (cb[2] - ca[2]) * t];
  }

  // dark ground → deep green → mint → gold core
  var STOPS = [
    [0.0, "#0b1710"],
    [0.45, "#1d5c3c"],
    [0.75, "#7fe0a6"],
    [1.0, "#efc96b"],
  ];
  function ramp(t) {
    for (var i = 0; i < STOPS.length - 1; i++) {
      if (t <= STOPS[i + 1][0]) {
        var k = (t - STOPS[i][0]) / (STOPS[i + 1][0] - STOPS[i][0]);
        return mix(STOPS[i][1], STOPS[i + 1][1], Math.max(0, Math.min(1, k)));
      }
    }
    return hexToRgb(STOPS[STOPS.length - 1][1]);
  }
  // Pre-bake the ramp into a 256-entry LUT for speed.
  var LUT = new Uint8ClampedArray(256 * 3);
  (function () {
    for (var i = 0; i < 256; i++) {
      var c = ramp(i / 255);
      LUT[i * 3] = c[0]; LUT[i * 3 + 1] = c[1]; LUT[i * 3 + 2] = c[2];
    }
  })();

  function Turing(canvas, options) {
    var o = options || {};
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.N = o.N || 190;

    var n2 = this.N * this.N;
    this.u = new Float32Array(n2);
    this.v = new Float32Array(n2);
    this.un = new Float32Array(n2);
    this.vn = new Float32Array(n2);

    this.f = o.f != null ? o.f : PRESETS.spots.f;
    this.k = o.k != null ? o.k : PRESETS.spots.k;

    // Offscreen buffer at grid resolution, upscaled for a soft look.
    this.buf = document.createElement("canvas");
    this.buf.width = this.N; this.buf.height = this.N;
    this.bctx = this.buf.getContext("2d");
    this.img = this.bctx.createImageData(this.N, this.N);

    this.stepsPerFrame = o.stepsPerFrame || 8;
    // Fill-rate valve: the render pass upscales an N×N buffer to the whole
    // canvas, so on fill-rate-bound narrow screens a dpr cap buys frames
    // without touching the chemistry (the pattern is identical either way).
    this._maxDpr = o.maxDpr || 2;
    this._reduced = global.matchMedia &&
      global.matchMedia("(prefers-reduced-motion: reduce)").matches;
    this._raf = null;

    this.seed();
    this._resize = this._resize.bind(this);
    if (global.ResizeObserver) {
      this._ro = new ResizeObserver(this._resize);
      this._ro.observe(canvas);
    } else {
      global.addEventListener("resize", this._resize);
    }
    this._resize();
  }

  Turing.prototype._resize = function () {
    var dpr = Math.min(global.devicePixelRatio || 1, this._maxDpr);
    var rect = this.canvas.getBoundingClientRect();
    this.w = Math.max(1, Math.round(rect.width));
    this.h = Math.max(1, Math.round(rect.height));
    this.dpr = dpr;
    this.canvas.width = this.w * dpr;
    this.canvas.height = this.h * dpr;
    this.render();
  };

  Turing.prototype.seed = function () {
    var N = this.N, u = this.u, v = this.v;
    for (var i = 0; i < N * N; i++) { u[i] = 1; v[i] = 0; }
    // A few random seeds of V, plus a soft centre blob.
    var blobs = 6;
    for (var b = 0; b < blobs; b++) {
      var cx = Math.random() * N, cy = Math.random() * N;
      var r = 4 + Math.random() * 8;
      for (var y = Math.floor(cy - r); y <= cy + r; y++) {
        for (var x = Math.floor(cx - r); x <= cx + r; x++) {
          if (x < 0 || y < 0 || x >= N || y >= N) continue;
          var d = Math.hypot(x - cx, y - cy);
          if (d < r) v[y * N + x] = 0.9 + Math.random() * 0.1;
        }
      }
    }
    // light noise so symmetry breaks
    for (var j = 0; j < N * N; j += 7) {
      if (Math.random() < 0.06) v[j] = Math.max(v[j], Math.random() * 0.5);
    }
    this.un.set(u); this.vn.set(v);
  };

  Turing.prototype.setPreset = function (name) {
    var p = PRESETS[name];
    if (!p) return;
    this.f = p.f; this.k = p.k;
    this.seed();
    this.runTo(this._reduced ? 900 : 400);
    this.render();
  };
  Turing.prototype.setF = function (f) { this.f = f; };
  Turing.prototype.setK = function (k) { this.k = k; };

  Turing.prototype._step = function () {
    var N = this.N, u = this.u, v = this.v, un = this.un, vn = this.vn;
    var f = this.f, k = this.k;
    for (var y = 0; y < N; y++) {
      var yU = ((y - 1 + N) % N) * N;
      var yD = ((y + 1) % N) * N;
      var yC = y * N;
      for (var x = 0; x < N; x++) {
        var xL = (x - 1 + N) % N, xR = (x + 1) % N;
        var i = yC + x;
        var uc = u[i], vc = v[i];
        // 9-point laplacian, toroidal wrap
        var lapU =
          0.2 * (u[yC + xL] + u[yC + xR] + u[yU + x] + u[yD + x]) +
          0.05 * (u[yU + xL] + u[yU + xR] + u[yD + xL] + u[yD + xR]) -
          uc;
        var lapV =
          0.2 * (v[yC + xL] + v[yC + xR] + v[yU + x] + v[yD + x]) +
          0.05 * (v[yU + xL] + v[yU + xR] + v[yD + xL] + v[yD + xR]) -
          vc;
        var uvv = uc * vc * vc;
        var nu = uc + (Du * lapU - uvv + f * (1 - uc)) * dt;
        var nv = vc + (Dv * lapV + uvv - (f + k) * vc) * dt;
        un[i] = nu < 0 ? 0 : nu > 1 ? 1 : nu;
        vn[i] = nv < 0 ? 0 : nv > 1 ? 1 : nv;
      }
    }
    // swap
    var t;
    t = this.u; this.u = this.un; this.un = t;
    t = this.v; this.v = this.vn; this.vn = t;
  };

  Turing.prototype.runTo = function (steps) {
    for (var i = 0; i < steps; i++) this._step();
  };

  // Total activator mass — a cheap pulse on the state of the chemistry.
  Turing.prototype._vsum = function () {
    var s = 0, v = this.v;
    for (var i = 0; i < v.length; i++) s += v[i];
    return s;
  };

  // Self-heal guard (r4). In some realisations the seed blobs decay before
  // spots nucleate and v underflows to nothing — the scope would then sit
  // dark forever (observed in r4 headless regression: 2 of 3 loads extinct
  // within 4 s). Every ~5 s of frames, if the activator has effectively
  // vanished, reseed. Healthy runs never dip near the threshold.
  Turing.prototype._guardExtinction = function () {
    if (this._vsum() < 50) this.seed();
  };

  Turing.prototype.render = function () {
    var ctx = this.ctx;
    if (!ctx || !this.w) return;
    var N = this.N, v = this.v, data = this.img.data;
    for (var i = 0; i < N * N; i++) {
      var t = v[i] * 2.6;           // scale into the ramp
      if (t > 1) t = 1;
      var li = (t * 255) | 0;
      var o = i * 4;
      data[o]     = LUT[li * 3];
      data[o + 1] = LUT[li * 3 + 1];
      data[o + 2] = LUT[li * 3 + 2];
      data[o + 3] = 255;
    }
    this.bctx.putImageData(this.img, 0, 0);
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.clearRect(0, 0, this.w, this.h);
    ctx.drawImage(this.buf, 0, 0, this.w, this.h);
  };

  Turing.prototype.start = function () {
    if (this._reduced) {
      if (!this._ranOnce) {
        this.runTo(900);
        // No running loop to guard with under reduced motion — retry here.
        for (var tries = 0; tries < 3 && this._vsum() < 50; tries++) {
          this.seed();
          this.runTo(900);
        }
        this._ranOnce = true;
      }
      this.render();
      return;
    }
    if (this._raf) return;
    var self = this;
    var loop = function () {
      self.runTo(self.stepsPerFrame);
      self._frames = (self._frames || 0) + 1;
      if (self._frames % 300 === 0) self._guardExtinction();
      self.render();
      self._raf = requestAnimationFrame(loop);
    };
    this._raf = requestAnimationFrame(loop);
  };
  Turing.prototype.stop = function () {
    if (this._raf) cancelAnimationFrame(this._raf);
    this._raf = null;
  };
  Turing.prototype.destroy = function () {
    this.stop();
    if (this._ro) this._ro.disconnect();
    else global.removeEventListener("resize", this._resize);
  };

  global.Turing = Turing;
  global.TURING_PRESETS = PRESETS;

})(window);