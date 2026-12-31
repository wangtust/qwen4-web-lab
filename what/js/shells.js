/* ==========================================================================
   shells.js — the coiling plate (Observation 07).

   A construction figure for shells that grow by constant proportion. The
   curve is the logarithmic spiral r = e^(aθ): zoom into any stretch of it
   and the whole curve appears again, only smaller — the shape a shell keeps
   when every new chamber is a scaled copy of the last.

   One number steers the plate: W, the whorl expansion rate of Raup's 1966
   model of shell coiling — the factor by which the coil grows in one full
   turn. For r = e^(aθ) that factor is W = e^(2πa), so a = ln W / 2π. The
   plate draws the spiral plus one circle per turn, each centred on the
   spiral and a scaled copy of the last — the whorls, strung out along the
   coil, each W times the one before.

   The golden spiral appears only as a warning label: it is the one
   logarithmic spiral that grows by φ per quarter turn, i.e. W = φ⁴ ≈ 6.854
   per full turn — a rate no measured shell comes close to.
   ========================================================================== */

(function (global) {
  "use strict";

  var TAU = Math.PI * 2;
  var PHI = (1 + Math.sqrt(5)) / 2;
  // φ⁴ = 3φ + 2 ≈ 6.8541 — the golden spiral's expansion per full turn
  // (φ per quarter turn, four quarter-turns to a turn). Exported so the
  // page can quote it instead of hard-coding the decimal.
  var GOLDEN_W = PHI * PHI * PHI * PHI;

  function Shells(canvas, options) {
    var o = options || {};
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.W = o.W || 1.7;            // whorl expansion per turn (Raup's W)
    this.GROWTH = o.growth || 20;   // radial growth across the drawn spiral
    this.WHORL_K = 0.45;            // whorl-circle radius / distance from pole
    this._reduced = global.matchMedia &&
      global.matchMedia("(prefers-reduced-motion: reduce)").matches;
    this._progress = 0;             // sweep-in: 0 = empty plate, 1 = whole coil
    this._raf = null;
    this._resize = this._resize.bind(this);
    if (global.ResizeObserver) {
      this._ro = new ResizeObserver(this._resize);
      this._ro.observe(canvas);
    } else {
      global.addEventListener("resize", this._resize);
    }
    this._resize();
  }

  Shells.prototype._resize = function () {
    var dpr = Math.min(global.devicePixelRatio || 1, 2);
    var rect = this.canvas.getBoundingClientRect();
    this.w = Math.max(1, Math.round(rect.width));
    this.h = Math.max(1, Math.round(rect.height));
    this.dpr = dpr;
    this.canvas.width = this.w * dpr;
    this.canvas.height = this.h * dpr;
    this.render();
  };

  Shells.prototype.setW = function (w) {
    this.W = Math.max(1.01, w);
    this.render();
  };

  // Geometry for the current W. The spiral is drawn over enough turns for
  // the radius to grow GROWTH-fold (capped at ten turns), so a tight shell
  // shows a deep coil and an open one a short arc — the plate never runs
  // empty, and the number of visible whorls itself tells the story.
  Shells.prototype._coil = function () {
    var a = Math.log(this.W) / TAU;               // r = e^(aθ)
    var span = TAU * Math.log(this.GROWTH) / Math.log(this.W);
    span = Math.min(span, TAU * 10);
    span = Math.max(span, TAU * 1.1);
    return { a: a, span: span };
  };

  Shells.prototype.render = function () {
    var ctx = this.ctx;
    if (!ctx || !this.w) return;
    var coil = this._coil();
    var a = coil.a, span = coil.span;
    var min = Math.min(this.w, this.h);
    var R = 0.31 * min;                 // radius of the outermost coil point
    var cx = this.w / 2, cy = this.h / 2;
    var phi0 = Math.PI * 0.12;          // screen angle of the coil's outer end
    var thetaEnd = -span + span * this._progress; // sweep frontier

    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.clearRect(0, 0, this.w, this.h);

    // Faint polar rays — the construction grid.
    ctx.lineWidth = 1;
    ctx.strokeStyle = "rgba(207, 227, 211, 0.07)";
    for (var g = 0; g < 12; g++) {
      var ang = phi0 + g * TAU / 12;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(ang) * R * 1.5, cy - Math.sin(ang) * R * 1.5);
      ctx.stroke();
    }
    // The pole — the axis of coiling, seen end-on.
    ctx.fillStyle = "rgba(127, 224, 166, 0.7)";
    ctx.beginPath();
    ctx.arc(cx, cy, 2, 0, TAU);
    ctx.fill();

    // Whorl circles: one per turn, centred on the spiral, radius proportional
    // to the distance from the pole — so each is W times the one before.
    // Each appears as the sweep passes its turn.
    var kMax = Math.floor(span / TAU);
    for (var k = 0; k <= kMax; k++) {
      var th = -TAU * k;
      if (th > thetaEnd) continue;
      var rk = R * Math.exp(a * th);
      var px = cx + Math.cos(th + phi0) * rk;
      var py = cy - Math.sin(th + phi0) * rk;
      ctx.beginPath();
      ctx.arc(px, py, this.WHORL_K * rk, 0, TAU);
      ctx.strokeStyle = "rgba(127, 224, 166, 0.4)";
      ctx.lineWidth = 1.1;
      ctx.stroke();
      ctx.beginPath();                    // the coiling thread through it
      ctx.arc(px, py, 1.6, 0, TAU);
      ctx.fillStyle = "rgba(127, 224, 166, 0.75)";
      ctx.fill();
    }

    // The logarithmic spiral itself — halo pass, then core.
    if (this._progress > 0) {
      var n = Math.max(2, Math.ceil((thetaEnd + span) / 0.02));
      ctx.beginPath();
      for (var i = 0; i <= n; i++) {
        var th2 = -span + (thetaEnd + span) * (i / n);
        var r = R * Math.exp(a * th2);
        var x = cx + Math.cos(th2 + phi0) * r;
        var y = cy - Math.sin(th2 + phi0) * r;
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.lineJoin = "round";
      ctx.lineCap = "round";
      ctx.strokeStyle = "rgba(239, 201, 107, 0.14)";
      ctx.lineWidth = 5;
      ctx.stroke();
      ctx.strokeStyle = "#efc96b";
      ctx.lineWidth = 1.8;
      ctx.stroke();
    }
  };

  // Sweep the coil in from the pole outward. duration 0 — or reduced motion —
  // draws the whole plate at once.
  Shells.prototype.drawIn = function (duration) {
    if (this._raf) { cancelAnimationFrame(this._raf); this._raf = null; }
    if (this._reduced || !duration) {
      this._progress = 1;
      this.render();
      return;
    }
    var self = this, start = null;
    var ease = function (t) { return 1 - Math.pow(1 - t, 3); };
    var tick = function (now) {
      if (start == null) start = now;
      var t = Math.min(1, (now - start) / duration);
      self._progress = ease(t);
      self.render();
      if (t < 1) self._raf = requestAnimationFrame(tick);
      else self._raf = null;
    };
    this._raf = requestAnimationFrame(tick);
  };

  Shells.prototype.destroy = function () {
    if (this._raf) cancelAnimationFrame(this._raf);
    if (this._ro) this._ro.disconnect();
    else global.removeEventListener("resize", this._resize);
  };

  global.Shells = Shells;
  global.SHELLS_GOLDEN_W = GOLDEN_W;

})(window);
