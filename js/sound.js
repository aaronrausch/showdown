/* Showdown sounds, made with Web Audio (no files to load). */
(function (root) {
  'use strict';

  var ctx = null, master = null;
  var enabled = true, volume = 0.7;

  function audio() {
    if (!enabled) return null;
    try {
      if (!ctx) {
        var AC = root.AudioContext || root.webkitAudioContext;
        if (!AC) return null;
        ctx = new AC();
        master = ctx.createGain();
        master.connect(ctx.destination);
      }
      if (ctx.state === 'suspended') ctx.resume();
      master.gain.value = volume * 0.9;
      return ctx;
    } catch (e) {
      return null;
    }
  }

  // One note: frequency (Hz), start offset (s), length (s), wave, loudness, optional slide target.
  function tone(a, freq, at, dur, type, gain, slideTo) {
    var t = a.currentTime + at;
    var o = a.createOscillator(), g = a.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain || 0.3, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g);
    g.connect(master);
    o.start(t);
    o.stop(t + dur + 0.05);
  }

  // A burst of filtered noise, for whooshes.
  function whoosh(a, at, dur, gain, from, to) {
    var t = a.currentTime + at;
    var len = Math.floor(a.sampleRate * dur);
    var buf = a.createBuffer(1, len, a.sampleRate);
    var d = buf.getChannelData(0);
    for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    var src = a.createBufferSource();
    src.buffer = buf;
    var f = a.createBiquadFilter();
    f.type = 'bandpass';
    f.Q.value = 1.2;
    f.frequency.setValueAtTime(from, t);
    f.frequency.exponentialRampToValueAtTime(to, t + dur);
    var g = a.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + dur * 0.35);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f);
    f.connect(g);
    g.connect(master);
    src.start(t);
    src.stop(t + dur + 0.05);
  }

  var SOUNDS = {
    start: function (a) { tone(a, 523, 0, 0.12, 'triangle', 0.22); tone(a, 784, 0.08, 0.18, 'triangle', 0.22); },
    tick: function (a) { tone(a, 1400, 0, 0.05, 'square', 0.05); },
    end: function (a) {
      tone(a, 392, 0, 0.32, 'sawtooth', 0.12);
      tone(a, 523, 0, 0.32, 'triangle', 0.22);
      tone(a, 392, 0.36, 0.5, 'sawtooth', 0.12);
      tone(a, 523, 0.36, 0.5, 'triangle', 0.22);
    },
    boards: function (a) { whoosh(a, 0, 0.55, 0.5, 300, 2400); },
    reveal: function (a) { tone(a, 660, 0, 0.09, 'triangle', 0.25, 990); tone(a, 990, 0.07, 0.16, 'sine', 0.2); },
    flicker: function (a) { tone(a, 900 + Math.random() * 500, 0, 0.035, 'square', 0.04); },
    land: function (a) { tone(a, 180, 0, 0.18, 'sine', 0.5, 90); tone(a, 880, 0.03, 0.25, 'triangle', 0.22); tone(a, 1320, 0.09, 0.3, 'sine', 0.14); },
    tap: function (a) { tone(a, 740, 0, 0.06, 'triangle', 0.16); },
    untap: function (a) { tone(a, 440, 0, 0.07, 'triangle', 0.14); },
    miss: function (a) { tone(a, 300, 0, 0.14, 'triangle', 0.18, 220); },
    points: function (a) {
      [523, 659, 784, 1047].forEach(function (f, i) { tone(a, f, i * 0.07, 0.22, 'triangle', 0.2); });
    },
    celebrate: function (a) {
      [523, 659, 784, 1047, 784, 1047, 1319].forEach(function (f, i) {
        tone(a, f, i * 0.11, i === 6 ? 0.7 : 0.2, 'triangle', 0.22);
        tone(a, f / 2, i * 0.11, i === 6 ? 0.7 : 0.2, 'sine', 0.12);
      });
      whoosh(a, 0, 0.6, 0.25, 600, 3000);
    }
  };

  function play(name) {
    var a = audio();
    if (!a || !SOUNDS[name]) return;
    try { SOUNDS[name](a); } catch (e) { /* sound is never essential */ }
  }

  root.ShowdownSound = {
    play: play,
    unlock: function () { audio(); },
    setEnabled: function (on) { enabled = !!on; },
    setVolume: function (v) { volume = Math.max(0, Math.min(1, +v || 0)); if (master) master.gain.value = volume * 0.9; }
  };
})(this);
