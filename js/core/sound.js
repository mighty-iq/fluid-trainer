/* Sound: a small set, made on the spot. Nothing plays before the first tap, nothing while something is shown that will be hidden. */
(function () {
  'use strict';
  const TR = globalThis.TR; let ctx = null, on = true;
  const S = TR.sound = {
    set(x) { on = !!x; },
    unlock() {
      if (!on) return;
      try { ctx = ctx || new (globalThis.AudioContext || globalThis.webkitAudioContext)(); if (ctx.state === 'suspended') ctx.resume(); } catch (e) { ctx = null; }
    },
    play(name, step) { if (on && ctx && ctx.state === 'running' && SET[name]) { try { SET[name](ctx.currentTime + 0.005, step || 0); } catch (e) { /* a sound never stops the game */ } } }
  };
  const note = (t, f, len, vol, type, to) => {
    const o = ctx.createOscillator(), g = ctx.createGain(), l = ctx.createBiquadFilter();
    l.type = 'lowpass'; l.frequency.value = 3200; o.type = type || 'triangle'; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + len);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    o.connect(l); l.connect(g); g.connect(ctx.destination); o.start(t); o.stop(t + len + 0.02);
  };
  const click = (t, vol, f) => {
    const n = Math.floor(ctx.sampleRate * 0.03), b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 6);
    const s = ctx.createBufferSource(), q = ctx.createBiquadFilter(), g = ctx.createGain();
    q.type = 'bandpass'; q.frequency.value = f || 1800; q.Q.value = 1.2; g.gain.value = vol; s.buffer = b; s.connect(q); q.connect(g); g.connect(ctx.destination); s.start(t);
  };
  const SCALE = [392, 440, 523.25, 587.33, 659.25, 783.99, 880, 1046.5];
  const SET = {
    tick: t => click(t, 0.12, 2600),
    tap: t => click(t, 0.25, 2200),
    set: t => { click(t, 0.4, 900); note(t, 220, 0.09, 0.08, 'sine'); },
    step: (t, i) => note(t, SCALE[Math.min(i, SCALE.length - 1)], 0.16, 0.09),
    right: t => { [523.25, 659.25, 783.99].forEach((f, i) => note(t + i * 0.07, f, 0.34, 0.1)); },
    broke: t => { note(t, 196, 0.22, 0.12, 'triangle', 138); click(t, 0.5, 500); },
    shake: t => { click(t, 0.4, 420); click(t + 0.08, 0.4, 420); },
    place: t => { [392, 587.33, 783.99, 1174.66].forEach((f, i) => note(t + i * 0.09, f, 0.5, 0.08, 'sine')); },
    line: t => { [659.25, 880].forEach((f, i) => note(t + i * 0.12, f, 0.6, 0.07, 'sine')); note(t, 329.63, 0.8, 0.05, 'sine'); }
  };
})();
