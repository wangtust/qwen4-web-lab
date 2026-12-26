/* ==========================================================================
   audio.js — a small generative score for the field guide.

   Everything is synthesised with the Web Audio API: a soft ambient pad as the
   room tone, plucks drawn from a pentatonic scale for discrete moments, and a
   gentle feedback-delay for space. Nothing is sampled; it is all computed,
   like the pictures. Sound is opt-in (browsers require a gesture anyway).
   ========================================================================== */

(function (global) {
  "use strict";

  var Audio2 = {
    on: false,
    ctx: null,
    master: null,
    send: null,
    pad: null,
    _padNodes: null,
  };

  // A major-pentatonic scale over a few octaves, rooted at A3.
  var SCALE = [0, 2, 4, 7, 9];
  var ROOT = 220;

  function freqFor(index) {
    var deg = ((index % 5) + 5) % 5;
    var oct = Math.floor(index / 5);
    if (oct > 3) oct = 3;
    var semis = SCALE[deg] + 12 * oct;
    return ROOT * Math.pow(2, semis / 12);
  }

  function build() {
    var Ctx = global.AudioContext || global.webkitAudioContext;
    if (!Ctx) return false;
    var ctx = new Ctx();
    Audio2.ctx = ctx;

    var master = ctx.createGain();
    master.gain.value = 0;
    master.connect(ctx.destination);
    Audio2.master = master;

    // feedback-delay "room"
    var send = ctx.createGain();
    send.gain.value = 1;
    var delay = ctx.createDelay(1.5);
    delay.delayTime.value = 0.27;
    var fb = ctx.createGain();
    fb.gain.value = 0.32;
    var wet = ctx.createGain();
    wet.gain.value = 0.2;
    var damp = ctx.createBiquadFilter();
    damp.type = "lowpass";
    damp.frequency.value = 2600;
    send.connect(delay);
    delay.connect(fb);
    fb.connect(delay);
    delay.connect(damp);
    damp.connect(wet);
    wet.connect(master);
    Audio2.send = send;

    // ambient pad
    var padGain = ctx.createGain();
    padGain.gain.value = 0.05;
    var lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 900;
    padGain.connect(lp);
    lp.connect(master);
    var o1 = ctx.createOscillator();
    o1.type = "sine"; o1.frequency.value = 110;
    var o2 = ctx.createOscillator();
    o2.type = "sine"; o2.frequency.value = 110 * 1.005;   // slight detune
    var o3 = ctx.createOscillator();
    o3.type = "triangle"; o3.frequency.value = 165;       // a fifth up
    var g3 = ctx.createGain(); g3.gain.value = 0.35;
    o1.connect(padGain); o2.connect(padGain);
    o3.connect(g3); g3.connect(padGain);
    // slow breathing
    var lfo = ctx.createOscillator();
    lfo.frequency.value = 0.07;
    var lfoGain = ctx.createGain();
    lfoGain.gain.value = 0.02;
    lfo.connect(lfoGain);
    lfoGain.connect(padGain.gain);
    o1.start(); o2.start(); o3.start(); lfo.start();
    Audio2._padNodes = [o1, o2, o3, lfo];
    Audio2.pad = padGain;
    return true;
  }

  Audio2.enable = function () {
    if (!Audio2.ctx) {
      if (!build()) return false;
    }
    var ctx = Audio2.ctx;
    if (ctx.state === "suspended") ctx.resume();
    Audio2.on = true;
    var t = ctx.currentTime;
    Audio2.master.gain.cancelScheduledValues(t);
    Audio2.master.gain.setValueAtTime(Audio2.master.gain.value, t);
    Audio2.master.gain.linearRampToValueAtTime(0.9, t + 0.8);
    return true;
  };

  Audio2.disable = function () {
    if (!Audio2.ctx) { Audio2.on = false; return; }
    Audio2.on = false;
    var t = Audio2.ctx.currentTime;
    Audio2.master.gain.cancelScheduledValues(t);
    Audio2.master.gain.setValueAtTime(Audio2.master.gain.value, t);
    Audio2.master.gain.linearRampToValueAtTime(0, t + 0.4);
  };

  // A soft marimba-ish pluck.
  Audio2.pluck = function (index, when, gain) {
    if (!Audio2.on || !Audio2.ctx) return;
    var ctx = Audio2.ctx;
    var t = (when != null ? when : ctx.currentTime);
    var f = freqFor(index);
    var g = gain != null ? gain : 0.22;

    var o = ctx.createOscillator();
    o.type = "sine";
    o.frequency.value = f;
    var o2 = ctx.createOscillator();
    o2.type = "sine";
    o2.frequency.value = f * 2.01;             // a touch of brightness
    var g2 = ctx.createGain(); g2.gain.value = 0.25;

    var env = ctx.createGain();
    env.gain.setValueAtTime(0, t);
    env.gain.linearRampToValueAtTime(g, t + 0.006);
    env.gain.exponentialRampToValueAtTime(0.0001, t + 1.1);

    o.connect(env);
    o2.connect(g2); g2.connect(env);
    env.connect(Audio2.master);
    env.connect(Audio2.send);

    o.start(t); o2.start(t);
    o.stop(t + 1.2); o2.stop(t + 1.2);
  };

  Audio2.chime = function () {
    if (!Audio2.on) return;
    var t = Audio2.ctx.currentTime;
    Audio2.pluck(7, t, 0.16);
    Audio2.pluck(9, t + 0.09, 0.14);
  };

  // A rising run of notes, e.g. while a plant grows.
  Audio2.arpeggio = function (count, spacing, base) {
    if (!Audio2.on) return;
    var t = Audio2.ctx.currentTime;
    var n = count || 6;
    var sp = spacing || 0.12;
    var b = base || 0;
    for (var i = 0; i < n; i++) {
      Audio2.pluck(b + i * 2, t + i * sp, 0.15);
    }
  };

  global.FieldAudio = Audio2;

})(window);