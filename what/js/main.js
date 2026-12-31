/* ==========================================================================
   main.js — wiring the field guide together.
   ========================================================================== */

(function () {
  "use strict";

  var reduced = window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) {
    return Array.prototype.slice.call((root || document).querySelectorAll(sel));
  };

  /* ----------------------------------------------------------------------
     Slider fill (paints the left of the track with the leaf colour)
     ---------------------------------------------------------------------- */
  function paintSlider(input) {
    var min = parseFloat(input.min), max = parseFloat(input.max),
        val = parseFloat(input.value);
    var pct = ((val - min) / (max - min)) * 100;
    input.style.setProperty("--fill", pct + "%");
  }
  function bindSlider(input, onChange) {
    paintSlider(input);
    input.addEventListener("input", function () {
      paintSlider(input);
      if (onChange) onChange(parseFloat(input.value));
    });
  }

  /* ======================================================================
     HERO — the specimen under the scope
     ====================================================================== */
  var heroCanvas = $("#heroCanvas");
  var isNarrow = window.innerWidth <= 900;
  var hero = new Phyllotaxis(heroCanvas, {
    // Narrow screens get fewer seeds: the glow pass doubles the fill cost and
    // a phone GPU feels it first. Seed radius scales with 1/√n, so total
    // coverage is unchanged — the head reads coarser, not emptier.
    count: isNarrow ? 1100 : 1700,
    angleDeg: window.GOLDEN_ANGLE_DEG,
    glow: true,
    autoRotate: !reduced,
    rotateSpeed: 0.0012,
    centerX: isNarrow ? 0.5 : 0.62,
    centerY: isNarrow ? 0.40 : 0.46,
    sizeFactor: isNarrow ? 0.78 : 0.92,
  });

  // Count the readout up to the golden angle as the head blooms.
  var heroAngleEl = $("#heroAngle");
  function countUpReadout() {
    var target = window.GOLDEN_ANGLE_DEG;
    if (reduced) { heroAngleEl.textContent = target.toFixed(3) + "°"; return; }
    var start = performance.now(), dur = 2200;
    var ease = function (t) { return 1 - Math.pow(1 - t, 3); };
    (function tick(now) {
      var t = Math.min(1, (now - start) / dur);
      heroAngleEl.textContent = (target * ease(t)).toFixed(3) + "°";
      if (t < 1) requestAnimationFrame(tick);
    })(start);
  }

  hero.grow(reduced ? 0 : 2800);
  countUpReadout();

  // Gentle parallax toward the cursor.
  var heroEl = $(".hero");
  heroEl.addEventListener("pointermove", function (e) {
    var r = heroEl.getBoundingClientRect();
    var nx = ((e.clientX - r.left) / r.width) * 2 - 1;
    var ny = ((e.clientY - r.top) / r.height) * 2 - 1;
    hero.setParallaxTarget(nx, ny);
  });
  heroEl.addEventListener("pointerleave", function () {
    hero.setParallaxTarget(0, 0);
  });

  /* ======================================================================
     OBSERVATION 01 — the golden angle
     ====================================================================== */
  var angleCanvas = $("#angleCanvas");
  var angleSystem = new Phyllotaxis(angleCanvas, {
    count: 1400,
    angleDeg: window.GOLDEN_ANGLE_DEG,
    glow: true,
    sizeFactor: 0.86,
  });

  var angleSlider = $("#angleSlider");
  var angleValue = $("#angleValue");
  var angleStatus = $("#angleStatus");
  var GOLD = window.GOLDEN_ANGLE_DEG;

  // One verdict for every angle dial — Observation 01's and the finale's
  // bloom dial share the state machine, so a dial anywhere on the page
  // speaks the same language about how far α sits from golden.
  function goldenVerdict(deg) {
    var d = Math.abs(deg - GOLD);
    if (d < 0.05) return ["golden", "✦ at the golden angle"];
    if (d < 1.2) return ["near", "≈ near golden — arms begin to drift"];
    return ["off", "✕ off golden — the packing breaks down"];
  }
  function paintStatus(el, deg) {
    var v = goldenVerdict(deg);
    el.dataset.state = v[0];
    el.textContent = v[1];
  }
  function setStatus(deg) { paintStatus(angleStatus, deg); }
  function setAngle(deg, fromSlider) {
    angleSystem.setAngle(deg);
    angleValue.textContent = deg.toFixed(3) + "°";
    setStatus(deg);
    if (!fromSlider) angleSlider.value = deg;
    paintSlider(angleSlider);
  }
  bindSlider(angleSlider, function (v) { setAngle(v, true); });
  setAngle(GOLD, false);

  $$(".presets .preset[data-angle]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      setAngle(parseFloat(btn.dataset.angle), false);
    });
  });
  $("#randomAngle").addEventListener("click", function () {
    var v = 130 + Math.random() * 15;
    setAngle(Math.round(v * 1000) / 1000, false);
  });

  /* ======================================================================
     OBSERVATION 02 — counting the spirals
     ====================================================================== */
  var spiralCanvas = $("#spiralCanvas");
  var spiralSystem = new Phyllotaxis(spiralCanvas, {
    count: 900,
    angleDeg: window.GOLDEN_ANGLE_DEG,
    glow: true,
    seedScale: 0.85,
    sizeFactor: 0.84,
    spirals: { a: 34, b: 21, showA: true, showB: true },
  });

  var selA = $("#spiralA"), selB = $("#spiralB");
  var showA = $("#showA"), showB = $("#showB");
  var metaA = $("#spiralMetaA"), metaB = $("#spiralMetaB");
  var fibItems = $$("#fibList li");
  var fibValues = fibItems.map(function (li) { return parseInt(li.textContent, 10); });

  function updateSpirals() {
    var a = parseInt(selA.value, 10), b = parseInt(selB.value, 10);
    spiralSystem.setSpirals({ a: a, b: b, showA: showA.checked, showB: showB.checked });
    metaA.textContent = a + " spiral" + (a === 1 ? "" : "s");
    metaB.textContent = b + " spiral" + (b === 1 ? "" : "s");
    // Light the Fibonacci strip (A is gold, B is green — match the swatches).
    fibItems.forEach(function (li) { li.classList.remove("is-lit", "is-lit-b"); });
    if (showA.checked) litFibValue(a, "is-lit-b");
    if (showB.checked && !(b === a && showA.checked)) litFibValue(b, "is-lit");
  }
  function litFibValue(value, cls) {
    // Light the first unlit occurrence so 34 & 21 can glow together.
    for (var i = 0; i < fibItems.length; i++) {
      if (fibValues[i] === value && !fibItems[i].classList.contains("is-lit") &&
          !fibItems[i].classList.contains("is-lit-b")) {
        fibItems[i].classList.add(cls);
        return;
      }
    }
  }
  [selA, selB].forEach(function (el) { el.addEventListener("change", updateSpirals); });
  [showA, showB].forEach(function (el) { el.addEventListener("change", updateSpirals); });
  updateSpirals();

  /* ======================================================================
     OBSERVATION 03 — the way of the branch
     ====================================================================== */
  var branchCanvas = $("#branchCanvas");
  var branch = new LSystem(branchCanvas, {
    grammar: "tree",
    depth: 6,
    angle: 25,
    wild: 0.25,
  });

  var depthSlider = $("#depthSlider");
  var branchAngleSlider = $("#angleBranchSlider");
  var wildSlider = $("#wildSlider");
  var depthValue = $("#depthValue");
  var branchAngleValue = $("#branchAngleValue");
  var wildValue = $("#wildValue");
  var gAxiom = $("#gAxiom"), gRule = $("#gRule"), gAngle = $("#gAngle");
  var branchSegments = $("#branchSegments");

  function syncGrammarUI() {
    var g = branch.grammar;
    depthSlider.min = g.depthMin; depthSlider.max = g.depthMax;
    depthSlider.value = branch.depth;
    branchAngleSlider.min = g.angleMin; branchAngleSlider.max = g.angleMax;
    branchAngleSlider.step = g.angleStep; branchAngleSlider.value = branch.angle;
    wildSlider.value = branch.wild;

    depthValue.textContent = branch.depth;
    branchAngleValue.textContent = branch.angle + "°";
    wildValue.textContent = Number(branch.wild).toFixed(2);
    gAxiom.textContent = g.axiom;
    gRule.textContent = g.note;
    gAngle.textContent = branch.angle + "°";
    branchSegments.textContent = branch.segments.length
      ? branch.segments.length.toLocaleString() + " segments" : "—";

    paintSlider(depthSlider);
    paintSlider(branchAngleSlider);
    paintSlider(wildSlider);
  }

  bindSlider(depthSlider, function (v) {
    branch.setDepth(v); depthValue.textContent = v; paintSlider(depthSlider);
    branchSegments.textContent = branch.segments.length.toLocaleString() + " segments";
    renderTrace();
  });
  bindSlider(branchAngleSlider, function (v) {
    branch.setAngle(v); branchAngleValue.textContent = v + "°";
    gAngle.textContent = v + "°"; paintSlider(branchAngleSlider);
  });
  bindSlider(wildSlider, function (v) {
    branch.setWild(v); wildValue.textContent = v.toFixed(2); paintSlider(wildSlider);
  });

  $$(".presets--grammar .preset").forEach(function (btn) {
    btn.addEventListener("click", function () {
      if (btn.dataset.grammar === "custom") { applyCustomGrammar(); return; }
      clearEditorError();
      $$(".presets--grammar .preset").forEach(function (b) { b.classList.remove("is-active"); });
      btn.classList.add("is-active");
      branch.setGrammar(btn.dataset.grammar);
      syncGrammarUI();
      renderTrace();
      branch.grow(reduced ? 0 : 1600);
    });
  });
  $("#regrow").addEventListener("click", function () {
    branch.reseed();
    branch.grow(reduced ? 0 : 1800);
    branchSegments.textContent = branch.segments.length.toLocaleString() + " segments";
  });

  syncGrammarUI();

  /* --- write-your-own grammar + the rewriting trace ---------------------- */
  var customAxiom = $("#customAxiom");
  var customRules = $("#customRules");
  var editorError = $("#editorError");
  var customPreset = $("#customPreset");
  var rewriteList = $("#rewriteList");
  var rewriteCount = $("#rewriteCount");

  var TRACE_CHARS = 110;

  function showEditorError(errors) {
    editorError.textContent = errors[0] +
      (errors.length > 1 ? "  (+" + (errors.length - 1) + " more)" : "");
    editorError.hidden = false;
  }
  function clearEditorError() {
    editorError.hidden = true;
    editorError.textContent = "";
  }

  // "X → F[+X][−X]FX" lines in, a grammar object out. Dashes of any flavour
  // are normalised to the ASCII "-" the turtle speaks.
  function parseGrammar(axiomRaw, rulesRaw) {
    var errors = [];
    var axiom = axiomRaw.trim();
    if (!axiom) errors.push("the axiom is empty — every grammar needs a seed");
    else if (axiom.length > 64) errors.push("the axiom is too long (64 symbols max)");

    var rules = {};
    var notes = [];
    var lines = rulesRaw.split(/\n+/);
    for (var i = 0; i < lines.length; i++) {
      var line = lines[i].trim();
      if (!line || line.charAt(0) === "#") continue;
      var m = line.match(/^(.+?)\s*(?:→|->)\s*(.+)$/);
      if (!m) { errors.push("line " + (i + 1) + ": write it as  LHS → RHS"); continue; }
      var lhs = m[1].trim();
      var rhs = m[2].replace(/[\u2212\u2013\u2014]/g, "-").trim();
      if (lhs.length !== 1) { errors.push("line " + (i + 1) + ": the left side must be a single symbol"); continue; }
      if (!rhs) { errors.push("line " + (i + 1) + ": the right side is empty"); continue; }
      if (rhs.length > 300) { errors.push("line " + (i + 1) + ": the right side is too long (300 max)"); continue; }
      rules[lhs] = rhs;
      notes.push(lhs + " → " + rhs.replace(/-/g, "\u2212"));
    }
    if (!Object.keys(rules).length) {
      errors.push("no rules yet — add at least one  LHS → RHS  line");
    }
    if (errors.length) return { errors: errors };

    return {
      grammar: {
        label: "custom",
        axiom: axiom,
        rules: rules,
        angle: 25, angleMin: 5, angleMax: 90, angleStep: 0.5,
        depth: 5, depthMin: 1, depthMax: 8,
        wild: 0.2, weight: 1,
        note: notes.join(" · "),
      },
    };
  }

  // One row per generation: the string, and how long it got.
  function renderTrace() {
    var gens = branch.generations || [];
    rewriteList.textContent = "";
    for (var i = 0; i < gens.length; i++) {
      var s = gens[i];
      var li = document.createElement("li");
      li.className = "rewrite__row" + (i === gens.length - 1 ? " is-current" : "");
      var gen = document.createElement("span");
      gen.className = "rewrite__gen";
      gen.textContent = "gen " + i;
      var str = document.createElement("code");
      str.className = "rewrite__str";
      str.textContent = s.length > TRACE_CHARS ? s.slice(0, TRACE_CHARS) + "…" : s;
      var len = document.createElement("span");
      len.className = "rewrite__len";
      len.textContent = s.length.toLocaleString();
      li.appendChild(gen);
      li.appendChild(str);
      li.appendChild(len);
      rewriteList.appendChild(li);
    }
    if (gens.length && gens.length < branch.depth + 1) {
      var cap = document.createElement("li");
      cap.className = "rewrite__capped";
      cap.textContent = "growth stopped — the string was capped at 120,000 symbols";
      rewriteList.appendChild(cap);
    }
    var last = gens.length ? gens[gens.length - 1] : "";
    rewriteCount.textContent = last ? last.length.toLocaleString() + " symbols" : "—";
  }

  function applyCustomGrammar() {
    var result = parseGrammar(customAxiom.value, customRules.value);
    if (result.errors) {
      showEditorError(result.errors);
      customRules.focus();
      return;
    }
    clearEditorError();
    $$(".presets--grammar .preset").forEach(function (b) { b.classList.remove("is-active"); });
    customPreset.classList.add("is-active");
    branch.setGrammar(result.grammar);
    syncGrammarUI();
    renderTrace();
    branch.grow(reduced ? 0 : 1600);
  }

  $("#growCustom").addEventListener("click", applyCustomGrammar);
  customAxiom.addEventListener("keydown", function (e) {
    if (e.key === "Enter") { e.preventDefault(); applyCustomGrammar(); }
  });
  customRules.addEventListener("keydown", function (e) {
    if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) { e.preventDefault(); applyCustomGrammar(); }
  });
  [customAxiom, customRules].forEach(function (el) {
    el.addEventListener("input", clearEditorError);
  });

  renderTrace();

  /* ======================================================================
     OBSERVATION 04 — spots & stripes (reaction–diffusion)
     ====================================================================== */
  var turingCanvas = $("#turingCanvas");
  // Narrow screens: cap the scope's dpr at 1.5 — the Gray–Scott image is a
  // 230² buffer upscaled either way, and r3 measured this as the site's
  // heaviest path (48 fps at dpr=2, software rasterisation).
  var turing = new Turing(turingCanvas, {
    N: 230, stepsPerFrame: 7, maxDpr: isNarrow ? 1.5 : 2,
  });

  var feedSlider = $("#feedSlider"), killSlider = $("#killSlider");
  var feedValue = $("#feedValue"), killValue = $("#killValue");
  var chemMeta = $("#chemMeta");

  function chemChanged() {
    if (reduced) turing.runTo(30);
    turing.render();
  }
  bindSlider(feedSlider, function (v) {
    turing.setF(v); feedValue.textContent = v.toFixed(4); chemChanged();
  });
  bindSlider(killSlider, function (v) {
    turing.setK(v); killValue.textContent = v.toFixed(4); chemChanged();
  });

  $$(".presets--chem .preset").forEach(function (btn) {
    btn.addEventListener("click", function () {
      $$(".presets--chem .preset").forEach(function (b) { b.classList.remove("is-active"); });
      btn.classList.add("is-active");
      var name = btn.dataset.chem;
      turing.setPreset(name);
      feedSlider.value = turing.f; killSlider.value = turing.k;
      feedValue.textContent = turing.f.toFixed(4);
      killValue.textContent = turing.k.toFixed(4);
      chemMeta.textContent = name;
      paintSlider(feedSlider); paintSlider(killSlider);
    });
  });
  $("#reseed").addEventListener("click", function () {
    turing.seed();
    turing.runTo(reduced ? 900 : 400);
    turing.render();
  });

  /* ======================================================================
     Save-this-specimen — download any scope as a PNG
     ====================================================================== */
  var DL_ICON =
    '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">' +
    '<path d="M12 3v12M7 10l5 5 5-5M4 19h16" stroke="currentColor" stroke-width="2" ' +
    'stroke-linecap="round" stroke-linejoin="round"/></svg>';

  function attachSave(scope) {
    var canvas = scope.querySelector("canvas");
    if (!canvas) return;
    var btn = document.createElement("button");
    btn.className = "scope__save";
    btn.type = "button";
    btn.title = "Save this specimen";
    btn.setAttribute("aria-label", "Save this specimen as a PNG image");
    btn.innerHTML = DL_ICON;
    btn.addEventListener("click", function () {
      if (!canvas.toBlob) return;
      canvas.toBlob(function (blob) {
        if (!blob) return;
        var a = document.createElement("a");
        var url = URL.createObjectURL(blob);
        a.href = url;
        a.download = "phyllotaxis-specimen.png";
        document.body.appendChild(a);
        a.click();
        setTimeout(function () { URL.revokeObjectURL(url); a.remove(); }, 800);
      });
    });
    scope.appendChild(btn);
  }
  $$("[data-scope]").forEach(attachSave);

  /* ======================================================================
     OBSERVATION 05 — seeds in the round
     ====================================================================== */
  var sphereCanvas = $("#sphereCanvas");
  var sphere = new Sphere(sphereCanvas, { count: 1200 });

  var sphereCount = $("#sphereCount");
  var sphereCountValue = $("#sphereCountValue");
  var sphereMeta = $("#sphereMeta");
  bindSlider(sphereCount, function (v) {
    sphere.setCount(v);
    sphereCountValue.textContent = v.toLocaleString();
    sphereMeta.textContent = v.toLocaleString() + " seeds";
  });

  var spinToggle = $("#spinToggle");
  spinToggle.addEventListener("click", function () {
    var on = spinToggle.classList.toggle("is-active");
    spinToggle.setAttribute("aria-pressed", on ? "true" : "false");
    sphere.setSpin(on);
  });

  /* --- pause the always-moving specimens while they are off screen ------- */
  function gateVisibility(canvas, specimen) {
    if (!("IntersectionObserver" in window)) return;
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { specimen.setVisible(en.isIntersecting); });
    }, { threshold: 0.02 });
    io.observe(canvas);
  }
  gateVisibility(heroCanvas, hero);
  gateVisibility(sphereCanvas, sphere);

  /* ======================================================================
     OBSERVATION 06 — diffusion-limited aggregation
     ====================================================================== */
  var dlaCanvas = $("#dlaCanvas");
  var dla = new DLA(dlaCanvas, { N: 220 });
  var dlaSpeed = $("#dlaSpeed");
  var dlaSpeedValue = $("#dlaSpeedValue");
  var dlaMeta = $("#dlaMeta");
  bindSlider(dlaSpeed, function (v) {
    dla.setSpeed(v);
    dlaSpeedValue.textContent = v;
  });
  $("#dlaReseed").addEventListener("click", function () {
    dla.reseed();
    if (FieldAudio.on) FieldAudio.arpeggio(4, 0.09, 3);
  });
  setInterval(function () {
    if (dla) dlaMeta.textContent = dla.count.toLocaleString() + " particles";
  }, 500);

  if ("IntersectionObserver" in window) {
    var dio = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) dla.start(); else dla.stop();
      });
    }, { threshold: 0.05 });
    dio.observe(dlaCanvas);
  } else {
    dla.start();
  }

  /* ======================================================================
     OBSERVATION 07 — shells & spirals (the coiling plate)
     ====================================================================== */
  var shellCanvas = $("#shellCanvas");
  var shells = new Shells(shellCanvas, { W: 1.7 });

  var shellSlider = $("#shellW"), shellValue = $("#shellWValue"),
      shellMeta = $("#shellMeta");
  function setShellW(v, fromSlider) {
    shells.setW(v);
    shellValue.textContent = v.toFixed(3);
    shellMeta.textContent = "W = " + v.toFixed(3);
    if (!fromSlider) shellSlider.value = v;
    paintSlider(shellSlider);
  }
  bindSlider(shellSlider, function (v) { setShellW(v, true); });
  $$(".presets--shell .preset[data-w]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      setShellW(parseFloat(btn.dataset.w), false);
    });
  });
  setShellW(1.7, false);

  /* ======================================================================
     FINALE — the garden, your turn
     ====================================================================== */
  var gardenCanvas = $("#gardenCanvas");
  var garden = new Garden(gardenCanvas, { depth: 5, palette: "meadow" });

  var gardenDepth = $("#gardenDepth"), gardenDepthValue = $("#gardenDepthValue");
  var gardenPalette = $("#gardenPalette");
  var gardenNameEl = $("#gardenName"), gardenMetaName = $("#gardenMetaName");
  var gardenCount = $("#gardenCount");

  function updateGardenMeta() {
    gardenNameEl.textContent = garden.name;
    gardenMetaName.textContent = garden.name;
    gardenCount.textContent =
      garden.plants.length + (garden.plants.length === 1 ? " plant" : " plants");
  }

  bindSlider(gardenDepth, function (v) {
    garden.depth = v;
    gardenDepthValue.textContent = v;
  });
  gardenPalette.addEventListener("change", function () {
    garden.paletteName = gardenPalette.value;
  });

  // The bloom dial — Observation 01's lesson at finale scale: every bloom in
  // the bed re-packs live as α moves, and "golden" plants them all back.
  var gardenBloomAngle = $("#gardenBloomAngle"),
      gardenBloomAngleValue = $("#gardenBloomAngleValue"),
      gardenBloomStatus = $("#gardenBloomStatus");
  bindSlider(gardenBloomAngle, function (v) {
    garden.setBloomAngle(v * Math.PI / 180);
    gardenBloomAngleValue.textContent = v.toFixed(3) + "°";
    paintStatus(gardenBloomStatus, v);
  });
  $("#gardenGoldenAngle").addEventListener("click", function () {
    garden.setBloomAngle(GOLD * Math.PI / 180);
    gardenBloomAngle.value = GOLD;
    gardenBloomAngleValue.textContent = GOLD.toFixed(3) + "°";
    paintStatus(gardenBloomStatus, GOLD);
    paintSlider(gardenBloomAngle);
  });
  paintStatus(gardenBloomStatus, GOLD);

  // The grain dial — the second knob on the same head. n re-packs every bloom
  // live; k = c/√n keeps the head's outer radius fixed, so only the grain moves.
  var gardenBloomSeeds = $("#gardenBloomSeeds"),
      gardenBloomSeedsValue = $("#gardenBloomSeedsValue");
  bindSlider(gardenBloomSeeds, function (v) {
    garden.setBloomSeeds(v);
    gardenBloomSeedsValue.textContent = garden.bloomSeeds;
  });

  function plant(xn) {
    garden.plantAt(xn);
    updateGardenMeta();
    if (FieldAudio.on) FieldAudio.pluck(4 + ((Math.random() * 6) | 0), null, 0.14);
  }
  gardenCanvas.addEventListener("pointerdown", function (e) {
    var r = gardenCanvas.getBoundingClientRect();
    plant(Math.max(0.03, Math.min(0.97, (e.clientX - r.left) / r.width)));
  });
  $("#plantRandom").addEventListener("click", function () { plant(0.08 + Math.random() * 0.84); });
  $("#gardenRename").addEventListener("click", function () { garden.rename(); updateGardenMeta(); });
  $("#gardenClear").addEventListener("click", function () { garden.clear(); updateGardenMeta(); });
  $("#gardenSave").addEventListener("click", function () {
    gardenCanvas.toBlob(function (blob) {
      if (!blob) return;
      var a = document.createElement("a");
      var url = URL.createObjectURL(blob);
      a.href = url;
      a.download = "phyllotaxis-garden.png";
      document.body.appendChild(a);
      a.click();
      setTimeout(function () { URL.revokeObjectURL(url); a.remove(); }, 800);
    });
  });

  // Start with a small bed so the plot is never empty.
  plant(0.22); plant(0.5); plant(0.78);
  updateGardenMeta();

  /* ======================================================================
     Sound — the generative score (opt-in)
     ====================================================================== */
  var soundToggle = $("#soundToggle");
  soundToggle.addEventListener("click", function () {
    var on = soundToggle.classList.toggle("is-on");
    soundToggle.setAttribute("aria-pressed", on ? "true" : "false");
    soundToggle.setAttribute("aria-label", on ? "Turn the generative score off" : "Turn the generative score on");
    if (on) {
      if (FieldAudio.enable()) FieldAudio.arpeggio(5, 0.12, 2);
    } else {
      FieldAudio.disable();
    }
  });

  // A theremin across the divergence dial.
  var lastPluck = 0;
  angleSlider.addEventListener("input", function () {
    if (!FieldAudio.on) return;
    var now = performance.now();
    if (now - lastPluck < 110) return;
    lastPluck = now;
    var v = parseFloat(angleSlider.value);
    var idx = Math.round((v - 130) / 15 * 9) + 5;
    FieldAudio.pluck(idx, null, 0.11);
  });
  // A chime when the spiral families change.
  [selA, selB, showA, showB].forEach(function (el) {
    el.addEventListener("change", function () { if (FieldAudio.on) FieldAudio.chime(); });
  });
  // An arpeggio as a plant regrows.
  $("#regrow").addEventListener("click", function () {
    if (FieldAudio.on) FieldAudio.arpeggio(6, 0.1, 1);
  });
  $$(".presets--grammar .preset").forEach(function (btn) {
    btn.addEventListener("click", function () {
      if (FieldAudio.on) FieldAudio.arpeggio(5, 0.09, 2);
    });
  });

  /* ======================================================================
     Sticky field-guide index
     ====================================================================== */
  var indexNav = $("#indexNav");
  var indexProgress = $("#indexProgress");
  var chapterLinks = $$(".index__chapters a");
  var chapterSections = chapterLinks.map(function (a) {
    return document.getElementById(a.dataset.chapter);
  });
  var heroBlock = $(".hero");

  function onScroll() {
    var y = window.scrollY || window.pageYOffset || 0;
    var doc = document.documentElement;
    var max = doc.scrollHeight - window.innerHeight;
    indexProgress.style.width = (max > 0 ? (y / max) * 100 : 0) + "%";

    var showAfter = (heroBlock ? heroBlock.offsetHeight : 600) * 0.7;
    indexNav.classList.toggle("is-shown", y > showAfter);

    var probe = y + window.innerHeight * 0.4;
    var current = -1;
    for (var i = 0; i < chapterSections.length; i++) {
      var s = chapterSections[i];
      if (!s) continue;
      var top = s.getBoundingClientRect().top + y;
      if (top <= probe) current = i;
    }
    chapterLinks.forEach(function (a, i) {
      a.classList.toggle("is-current", i === current);
    });
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll);
  onScroll();

  /* ======================================================================
     Grow-on-view + scroll reveal
     ====================================================================== */
  function once(el, cb) {
    if (!("IntersectionObserver" in window)) { cb(); return; }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { io.disconnect(); cb(); }
      });
    }, { threshold: 0.25 });
    io.observe(el);
  }

  once(angleCanvas, function () { angleSystem.grow(reduced ? 0 : 2000); });
  once(spiralCanvas, function () { spiralSystem.grow(reduced ? 0 : 1800); });
  once(branchCanvas, function () { branch.grow(reduced ? 0 : 2000); });
  once(shellCanvas, function () { shells.drawIn(reduced ? 0 : 1800); });

  // Run the chemistry only while its specimen is on screen.
  if ("IntersectionObserver" in window) {
    var tio = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) turing.start(); else turing.stop();
      });
    }, { threshold: 0.05 });
    tio.observe(turingCanvas);
  } else {
    turing.start();
  }

  // Reveal-on-scroll for the field notes (added via JS so content is never
  // hidden if scripting is unavailable).
  if (!reduced && "IntersectionObserver" in window) {
    var revealEls = $$(".observation__note, .observation__plate, .colophon__inner, .history__inner");
    revealEls.forEach(function (el) { el.classList.add("reveal"); });
    var rio = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add("is-in"); rio.unobserve(en.target); }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -8% 0px" });
    revealEls.forEach(function (el) { rio.observe(el); });
  }
})();