/* ==========================================================================
   sphere.js — the golden angle wrapped onto a sphere.

   The same rule that fills a flat sunflower disc — turn the golden angle,
   step outward — becomes, on a ball, "turn the golden angle, step down a
   fixed height." The points settle into an even fibonacci lattice that covers
   the sphere uniformly: the geometry behind sunflower domes, pinecones,
   pineapples and artichokes. Drag to rotate the specimen.
   ========================================================================== */

(function (global) {
  "use strict";

  var GA = Math.PI * (3 - Math.sqrt(5)); // golden angle ≈ 2.39996 rad

  function hexToRgb(hex) {
    var h = hex.replace("#", "");
    return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
  }
  function mix(a, b, t) {
    var ca = hexToRgb(a), cb = hexToRgb(b);
    return [ca[0] + (cb[0] - ca[0]) * t, ca[1] + (cb[1] - ca[1]) * t, ca[2] + (cb[2] - ca[2]) * t];
  }
  var RAMP = [[0, "#f2cd6a"], [0.45, "#c3ca6e"], [1, "#43b47b"]];
  function ramp(t) {
    for (var i = 0; i < RAMP.length - 1; i++) {
      if (t <= RAMP[i + 1][0]) {
        var k = (t - RAMP[i][0]) / (RAMP[i + 1][0] - RAMP[i][0]);
        return mix(RAMP[i][1], RAMP[i + 1][1], Math.max(0, Math.min(1, k)));
      }
    }
    return hexToRgb(RAMP[RAMP.length - 1][1]);
  }

  function Sphere(canvas, options) {
    var o = options || {};
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.count = o.count || 1200;
    this.autoRotate = o.autoRotate !== false;
    this.spin = o.spin != null ? o.spin : 0.0035;

    this.rotY = 0.4;
    this.rotX = -0.25;
    this.dragging = false;
    this._lx = 0; this._ly = 0;

    this._reduced = global.matchMedia &&
      global.matchMedia("(prefers-reduced-motion: reduce)").matches;
    this._raf = null;

    this._build();
    this._bindPointer();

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

  Sphere.prototype._build = function () {
    var n = this.count;
    this.pts = new Array(n);
    for (var i = 0; i < n; i++) {
      var t = (i + 0.5) / n;          // 0 at top pole → 1 at bottom
      var z = 1 - 2 * t;              // latitude, +1 top
      var r = Math.sqrt(Math.max(0, 1 - z * z));
      var th = i * GA;
      this.pts[i] = { x: r * Math.cos(th), y: r * Math.sin(th), z: z, t: t };
    }
  };

  Sphere.prototype._bindPointer = function () {
    var self = this, c = this.canvas;
    c.style.cursor = "grab";
    c.addEventListener("pointerdown", function (e) {
      self.dragging = true;
      self._lx = e.clientX; self._ly = e.clientY;
      c.setPointerCapture(e.pointerId);
      c.style.cursor = "grabbing";
    });
    c.addEventListener("pointermove", function (e) {
      if (!self.dragging) return;
      var dx = e.clientX - self._lx, dy = e.clientY - self._ly;
      self._lx = e.clientX; self._ly = e.clientY;
      self.rotY += dx * 0.006;
      self.rotX += dy * 0.006;
      self.rotX = Math.max(-1.3, Math.min(1.3, self.rotX));
      if (self._reduced || !self.autoRotate) self.render();
    });
    var up = function (e) {
      self.dragging = false;
      c.style.cursor = "grab";
      if (c.hasPointerCapture && c.hasPointerCapture(e.pointerId)) {
        c.releasePointerCapture(e.pointerId);
      }
      self.render();
    };
    c.addEventListener("pointerup", up);
    c.addEventListener("pointercancel", up);

    // Keyboard steering for anyone who cannot drag: focus the specimen and
    // use the arrow keys.
    c.addEventListener("keydown", function (e) {
      var d = 0.09, handled = true;
      if (e.key === "ArrowLeft") self.rotY -= d;
      else if (e.key === "ArrowRight") self.rotY += d;
      else if (e.key === "ArrowUp") self.rotX = Math.max(-1.3, self.rotX - d);
      else if (e.key === "ArrowDown") self.rotX = Math.min(1.3, self.rotX + d);
      else handled = false;
      if (!handled) return;
      e.preventDefault();
      if (self._reduced || !self.autoRotate) self.render();
    });
  };

  Sphere.prototype.setCount = function (n) {
    this.count = n;
    this._build();
    this.render();
  };
  Sphere.prototype.setSpin = function (on) {
    this.autoRotate = on;
    if (on && !this._reduced) this._loop();
  };

  // Pause/resume with visibility so an off-screen specimen costs nothing.
  Sphere.prototype.setVisible = function (visible) {
    this._visible = visible !== false;
    if (!this._visible) {
      if (this._raf) { cancelAnimationFrame(this._raf); this._raf = null; }
    } else if (!this._reduced && !this._raf) {
      this._loop();
    }
  };

  Sphere.prototype._resize = function () {
    var dpr = Math.min(global.devicePixelRatio || 1, 2);
    var rect = this.canvas.getBoundingClientRect();
    this.w = Math.max(1, Math.round(rect.width));
    this.h = Math.max(1, Math.round(rect.height));
    this.dpr = dpr;
    this.canvas.width = this.w * dpr;
    this.canvas.height = this.h * dpr;
    this.render();
  };

  Sphere.prototype._loop = function () {
    if (this._raf) return;
    var self = this;
    var tick = function () {
      if (self._visible === false) { self._raf = null; return; }
      var moving = false;
      if (!self.dragging && self.autoRotate && !self._reduced) {
        self.rotY += self.spin;
        moving = true;
      }
      // render while spinning, and also while dragging (the loop is the
      // only renderer when spin is on)
      if (moving || self.dragging) self.render();
      self._raf = requestAnimationFrame(tick);
    };
    this._raf = requestAnimationFrame(tick);
  };

  Sphere.prototype.render = function () {
    var ctx = this.ctx;
    if (!ctx || !this.w) return;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.clearRect(0, 0, this.w, this.h);

    var cx = this.w / 2, cy = this.h / 2;
    var R = Math.min(this.w, this.h) / 2 * 0.78;
    var cy_ = Math.cos(this.rotY), sy = Math.sin(this.rotY);
    var cx_ = Math.cos(this.rotX), sx = Math.sin(this.rotX);

    // faint sphere rim for depth
    ctx.strokeStyle = "rgba(178,224,194,0.10)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(cx, cy, R * 1.06, 0, 6.2832);
    ctx.stroke();

    var pts = this.pts, n = pts.length;
    // painter's order: draw far points first
    var order = new Array(n);
    for (var i = 0; i < n; i++) order[i] = i;
    var depth = new Float32Array(n);

    for (var j = 0; j < n; j++) {
      var p = pts[j];
      // rotate about Y then X
      var x1 = p.x * cy_ + p.z * sy;
      var z1 = -p.x * sy + p.z * cy_;
      var y1 = p.y;
      var y2 = y1 * cx_ - z1 * sx;
      var z2 = y1 * sx + z1 * cx_;
      depth[j] = z2; // +1 toward viewer
      var persp = 1 / (1.9 - z2 * 0.55);
      var px = cx + x1 * R * persp * 1.6;
      var py = cy + y2 * R * persp * 1.6;
      p._px = px; p._py = py;
    }
    order.sort(function (a, b) { return depth[a] - depth[b]; });

    for (var k = 0; k < n; k++) {
      var idx = order[k];
      var q = pts[idx];
      var d = (depth[idx] + 1) / 2;         // 0 back → 1 front
      var col = ramp(q.t);
      var bright = 0.35 + 0.65 * d;
      var size = (1.1 + 1.5 * d) * (this.count > 1800 ? 0.8 : 1);
      ctx.fillStyle = "rgba(" +
        Math.round(col[0] * bright) + "," +
        Math.round(col[1] * bright) + "," +
        Math.round(col[2] * bright) + "," +
        (0.35 + 0.65 * d) + ")";
      ctx.beginPath();
      ctx.arc(q._px, q._py, size, 0, 6.2832);
      ctx.fill();
    }
  };

  Sphere.prototype.destroy = function () {
    if (this._raf) cancelAnimationFrame(this._raf);
    if (this._ro) this._ro.disconnect();
    else global.removeEventListener("resize", this._onResize);
  };

  global.Sphere = Sphere;

})(window);