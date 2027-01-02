/* The Knife Journey: 8-bit background music and small sounds, made in the
   browser from simple waves. All tunes were written for this game. */
const GameMusic = (() => {
  'use strict';
  /* A tune has up to three voices and a drum line. "A4:2" is a note and how many
     steps it lasts, "-" is a rest, "|" is only for reading. */
  const TUNES = {
    japan: { bpm: 92, lead: ['square', 0.055], arp: ['pulse', 0.022],
      a: `E5:3 F5:1 E5:2 C5:2 | C5:2 A4:2 C5:1 B4:1 E5:2 | F5:2 A5:2 E5:3 C5:1 | B4:6 -:2
          A4:2 C5:1 E5:1 F5:2 E5:2 | C5:3 B4:1 A4:2 F4:2 | E4:2 A4:2 B4:2 C5:1 B4:1 | A4:6 -:2
          A5:3 F5:1 E5:2 F5:2 | E5:2 C5:2 A4:3 -:1 | C5:1 E5:1 F5:2 E5:1 C5:1 B4:2 | E5:6 -:2
          F5:2 E5:1 C5:1 B4:2 A4:2 | F4:2 A4:2 C5:2 B4:2 | E5:2 C5:1 B4:1 A4:1 B4:1 G4:2 | A4:7 -:1`,
      c: 'A3 E4 A4 E4 C4 E4 A4 E4|F3 C4 F4 C4 A3 C4 F4 C4|D3 A3 D4 A3 F3 A3 D4 A3|E3 B3 E4 B3 G3 B3 E4 B3|A3 E4 A4 E4 C4 E4 A4 E4|F3 C4 F4 C4 A3 C4 F4 C4|E3 B3 E4 B3 G3 B3 E4 B3|A3 E4 A4 E4 C4 E4 A4 E4',
      b: 'A2:3 E3:1 A2:4|F2:3 C3:1 F2:4|D2:3 A2:1 D2:4|E2:3 B2:1 E2:4|A2:3 E3:1 A2:4|F2:3 C3:1 F2:4|E2:3 B2:1 E2:4|A2:3 E3:1 A2:4', d: 'k---h---k-h-h---' },
    west: { bpm: 126, lead: ['pulse', 0.05], arp: ['square', 0.02],
      a: `G4:2 C5:2 E5:2 | D5:3 C5:1 B4:2 | C5:2 A4:2 F4:2 | G4:6 | E5:2 F5:2 G5:2 | A5:3 G5:1 E5:2 | F5:2 D5:2 B4:2 | C5:5 -:1
          G5:3 E5:1 C5:2 | A5:3 F5:1 C5:2 | G5:2 E5:2 C5:2 | D5:6 | E5:2 D5:1 C5:1 A4:2 | F4:2 A4:2 C5:2 | B4:2 D5:2 G4:2 | C5:5 -:1`,
      c: 'C3 - E4 G4 E4 G4|G2 - D4 G4 D4 G4|F2 - C4 F4 C4 F4|G2 - B3 D4 B3 D4|C3 - E4 G4 E4 G4|F2 - C4 F4 C4 F4|G2 - B3 F4 B3 F4|C3 - E4 G4 E4 G4',
      b: 'C2:2 -:4|G2:2 -:4|F2:2 -:4|G2:2 -:4|C2:2 -:4|F2:2 -:4|G2:2 -:4|C2:2 -:4', d: 'k-h-h-' },
    room: { bpm: 72, lead: ['triangle', 0.1], arp: ['pulse', 0.016],
      a: 'A4:4 C5:2 E5:2 | D5:6 -:2 | C5:4 A4:2 G4:2 | E4:6 -:2 | G4:4 A4:2 C5:2 | D5:3 E5:1 C5:4 | A4:2 G4:2 E4:2 G4:2 | A4:7 -:1',
      c: 'A3 E4 C4 E4 A3 E4 C4 E4|D3 A3 F3 A3 D3 A3 F3 A3|F3 C4 A3 C4 F3 C4 A3 C4|E3 B3 G3 B3 E3 B3 G3 B3|C3 G3 E3 G3 C3 G3 E3 G3|D3 A3 F3 A3 F3 C4 A3 C4|F3 C4 A3 C4 E3 B3 G3 B3|A3 E4 C4 E4 A3 E4 C4 E4',
      b: 'A2:8|D2:8|F2:8|E2:8|C2:8|D2:4 F2:4|F2:4 E2:4|A2:8', d: '' },
    duel: { bpm: 152, lead: ['square', 0.05], arp: ['pulse', 0.022],
      a: `A4:1 A4:1 C5:1 D5:1 E5:2 D5:1 C5:1 | D5:2 A4:2 F4:2 A4:2 | G4:1 G4:1 B4:1 D5:1 E5:2 D5:1 B4:1 | C5:2 B4:1 G4:1 A4:3 -:1
          A5:2 G5:1 E5:1 D5:1 E5:1 G5:2 | F5:2 D5:1 C5:1 A4:4 | G4:1 B4:1 D5:1 G5:1 F5:1 E5:1 D5:1 B4:1 | E5:2 G#4:2 B4:2 E5:2
          A4:1 E5:1 A4:1 D5:1 A4:1 C5:1 B4:1 C5:1 | D5:2 F5:2 E5:2 D5:2 | B4:1 D5:1 G5:2 E5:1 D5:1 B4:2 | A4:6 -:2`,
      c: 'A3 C4 E4 C4 A3 C4 E4 C4|D3 F3 A3 F3 D3 F3 A3 F3|G3 B3 D4 B3 G3 B3 D4 B3|A3 C4 E4 C4 A3 C4 E4 C4|A3 C4 E4 C4 C4 E4 G4 E4|F3 A3 C4 A3 F3 A3 C4 A3|G3 B3 D4 B3 G3 B3 D4 B3|E3 G#3 B3 G#3 E3 G#3 B3 G#3|A3 C4 E4 C4 A3 C4 E4 C4|D3 F3 A3 F3 D3 F3 A3 F3|G3 B3 D4 B3 E3 G3 B3 G3|A3 C4 E4 C4 A3 C4 E4 C4',
      b: 'A2 A2 A3 A2 A2 A2 A3 A2|D2 D2 D3 D2 D2 D2 D3 D2|G2 G2 G3 G2 G2 G2 G3 G2|A2 A2 A3 A2 G2 G2 E2 G2|A2 A2 A3 A2 C3 C3 C2 C3|F2 F2 F3 F2 F2 F2 F3 F2|G2 G2 G3 G2 G2 G2 G3 G2|E2 E2 E3 E2 E2 E2 E3 E2|A2 A2 A3 A2 A2 A2 A3 A2|D2 D2 D3 D2 D2 D2 D3 D2|G2 G2 G3 G2 E2 E2 E3 E2|A2 A2 A3 A2 A2 E2 G2 A2', d: 'k-h-s-h-k-k-s-hh' }
  };
  const SEMI = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const hz = (n, shift) => { const m = /^([A-G])(#?)(\d)$/.exec(n); return 440 * 2 ** ((SEMI[m[1]] + (m[2] ? 1 : 0) + (m[3] - 4) * 12 - 9 + shift) / 12); };
  /* [step, length, note] for every note, and how many steps there are. */
  const read = text => { let at = 0; const notes = []; for (const w of text.replace(/\|/g, ' ').trim().split(/\s+/)) { const [n, l = 1] = w.split(':'); if (n !== '-') notes.push([at, +l, n]); at += +l; } return { notes, steps: at }; };
  const songs = Object.fromEntries(Object.entries(TUNES).map(([id, t]) => [id, { ...t, lines: { a: read(t.a), c: read(t.c), b: read(t.b) } }]));

  /* Loudness of the music and of the effects, 0 to 1. Kept on this device. */
  const level = { music: 0.7, fx: 0.7 }, gains = {};
  let ac = null, out = null, pulse = null, noise = null, timer = null, on = true;
  let song = null, shift = 0, tempo = 1, step = 0, when = 0, bus = null;
  try { on = localStorage.getItem('kj-music') !== 'off'; const saved = JSON.parse(localStorage.getItem('kj-levels')); for (const k in level) if (saved?.[k] >= 0 && saved[k] <= 1) level[k] = saved[k]; } catch (e) { /* storage may be unavailable */ }

  function setup(ctx) {
    out = ctx.createGain(); out.gain.value = 0.9; out.connect(ctx.destination);
    // A thin pulse wave, the classic chip sound.
    const n = 24, re = new Float32Array(n), im = new Float32Array(n);
    for (let i = 1; i < n; i++) im[i] = 2 / (i * Math.PI) * Math.sin(Math.PI * i * 0.25);
    pulse = ctx.createPeriodicWave(re, im);
    noise = ctx.createBuffer(1, 4096, ctx.sampleRate);
    const d = noise.getChannelData(0); let r = 1; for (let i = 0; i < d.length; i++) { r = (r * 16807) % 2147483647; d[i] = r / 1073741823 - 1; }
  }
  /* Ears hear loudness in steps, so the slider is squared. 0.7 is the tuned level. */
  const loud = k => (level[k] / 0.7) ** 2;
  function mixer() { for (const k in level) { gains[k] = ac.createGain(); gains[k].gain.value = loud(k); gains[k].connect(out); } }
  function setLevel(k, v) {
    level[k] = Math.max(0, Math.min(1, v));
    if (gains[k]) gains[k].gain.setTargetAtTime(loud(k), ac.currentTime, 0.03);
    try { localStorage.setItem('kj-levels', JSON.stringify(level)); } catch (e) { /* not saved */ }
  }
  function tone(ctx, to, wave, f, t, len, vol, slide = 0) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    if (wave === 'pulse') o.setPeriodicWave(pulse); else o.type = wave;
    o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(f * slide, t + len);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.008); g.gain.linearRampToValueAtTime(vol * 0.6, t + len * 0.5); g.gain.linearRampToValueAtTime(0.0001, t + len);
    o.connect(g); g.connect(to); o.start(t); o.stop(t + len + 0.02);
  }
  function hit(ctx, to, t, len, vol, low) {
    const s = ctx.createBufferSource(), g = ctx.createGain(), f = ctx.createBiquadFilter();
    s.buffer = noise; s.loop = true; f.type = low ? 'lowpass' : 'highpass'; f.frequency.value = low ? 1800 : 6000;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    s.connect(f); f.connect(g); g.connect(to); s.start(t); s.stop(t + len);
  }
  /* Everything that starts on one step (an eighth note). Drums run twice as fast. */
  function playStep(ctx, to, s, n, t, len, sh) {
    for (const [line, [wave, vol], cut] of [['a', s.lead, 0.92], ['c', s.arp, 0.8], ['b', ['triangle', 0.13], 0.85]]) {
      const l = s.lines[line], k = n % l.steps;
      for (const [at, dur, note] of l.notes) if (at === k) tone(ctx, to, wave, hz(note, sh), t, len * dur * cut, vol);
    }
    for (let i = 0; i < 2 && s.d; i++) { const ch = s.d[(n * 2 + i) % s.d.length], at = t + i * len / 2; if (ch === 'k') tone(ctx, to, 'triangle', 130, at, 0.11, 0.17, 0.35); if (ch === 'h') hit(ctx, to, at, 0.035, 0.018); if (ch === 's') hit(ctx, to, at, 0.11, 0.05, true); }
  }
  const stepLen = () => 60 / (song.bpm * tempo) / 2;
  function tick() {
    if (!ac || ac.state !== 'running' || !song || !on) return;
    if (when < ac.currentTime) when = ac.currentTime + 0.05;
    while (when < ac.currentTime + 0.25) { playStep(ac, bus, song, step, when, stepLen(), shift); when += stepLen(); step++; }
  }
  function fade() { if (bus) { const b = bus; b.gain.setTargetAtTime(0, ac.currentTime, 0.16); setTimeout(() => b.disconnect(), 1000); } bus = null; }

  /* Play a tune, or null for silence. The same tune just carries on. */
  let want = '';
  function play(id, opts = {}) {
    const key = id && on ? `${id}/${opts.shift || 0}/${opts.tempo || 1}` : '';
    if (key === want && (bus || !ac)) return;
    want = key;
    if (!ac) { song = id ? songs[id] : null; shift = opts.shift || 0; tempo = opts.tempo || 1; return; }
    fade(); song = key ? songs[id] : null; shift = opts.shift || 0; tempo = opts.tempo || 1; step = 0; when = 0;
    if (song) { bus = ac.createGain(); bus.gain.setValueAtTime(0, ac.currentTime); bus.gain.linearRampToValueAtTime(1, ac.currentTime + 0.5); bus.connect(gains.music); tick(); }
  }
  /* Browsers only allow sound after a tap or a key. */
  function unlock() {
    if (!on) return;
    if (!ac) {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      ac = new AC(); setup(ac); mixer(); timer = setInterval(tick, 60);
      if (song) { bus = ac.createGain(); bus.connect(gains.music); }
    }
    if (ac.state !== 'running') ac.resume().catch(() => {});
  }
  /* A soft rush of noise around one pitch. */
  function band(t, len, f, vol, to = f) {
    const s = ac.createBufferSource(), g = ac.createGain(), b = ac.createBiquadFilter();
    s.buffer = noise; s.loop = true; b.type = 'bandpass'; b.Q.value = 0.9; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(to, t + len);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + len * 0.25); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    s.connect(b); b.connect(g); g.connect(gains.fx); s.start(t); s.stop(t + len + 0.02);
  }
  /* Steel on stone, for as long as the hand moves. The finer the stone, the
     softer and higher it sounds; the two directions sound a little different. */
  let rubbing = null;
  function scrape(v, grit = 1000, way = 1) {
    if (!on || !ac || ac.state !== 'running') return;
    if (!rubbing) {
      if (!v) return;
      const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(), len = ac.sampleRate * 2, buf = ac.createBuffer(1, len, ac.sampleRate), d = buf.getChannelData(0);
      let low = 0; for (let i = 0; i < len; i++) { const n = Math.random() * 2 - 1; low = low * 0.72 + n * 0.28; d[i] = low * (Math.random() < 0.004 ? 2.4 : 1); }
      s.buffer = buf; s.loop = true; b.type = 'bandpass'; b.Q.value = 0.7; g.gain.value = 0; s.connect(b); b.connect(g); g.connect(gains.fx); s.start(); rubbing = { b, g };
    }
    const n = grit === 'strop' ? 300 : grit === 'diamond' ? 400 : grit === 'hana' ? 9000 : +grit || 1000, f = 1100 + Math.log2(n / 100) * 520, t = ac.currentTime;
    rubbing.b.frequency.setTargetAtTime((f + v * 900) * (way > 0 ? 1 : 1.16), t, 0.03);
    rubbing.g.gain.setTargetAtTime(v ? (0.1 + v * 0.34) * (grit === 'strop' ? 0.5 : 1.15 - Math.min(0.55, Math.log2(n / 100) * 0.08)) : 0, t, v ? 0.025 : 0.06);
  }
  /* Softer music while you sharpen, so you can hear the stone. */
  function hush(yes) { if (gains.music) gains.music.gain.setTargetAtTime(loud('music') * (yes ? 0.3 : 1), ac.currentTime, 0.4); }
  function sound(name) {
    if (!on || !ac || ac.state !== 'running') return;
    const t = ac.currentTime, out = gains.fx;
    ({ cut: () => { hit(ac, out, t, 0.07, 0.09); tone(ac, out, 'square', 900, t, 0.06, 0.03, 0.5); },
      perfect: () => { hit(ac, out, t, 0.07, 0.09); [1047, 1319, 1568].forEach((f, i) => tone(ac, out, 'square', f, t + i * 0.055, 0.1, 0.04)); },
      bad: () => tone(ac, out, 'square', 180, t, 0.22, 0.06, 0.6),
      win: () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(ac, out, 'square', f, t + i * 0.11, i === 5 ? 0.45 : 0.12, 0.055)),
      lose: () => [392, 349, 311, 262].forEach((f, i) => tone(ac, out, 'square', f, t + i * 0.16, 0.2, 0.05)),
      find: () => [784, 988, 1175, 1568, 1976].forEach((f, i) => tone(ac, out, 'pulse', f, t + i * 0.08, 0.25, 0.05)),
      door: () => { tone(ac, out, 'triangle', 190, t, 0.09, 0.12, 0.6); tone(ac, out, 'triangle', 140, t + 0.13, 0.11, 0.1, 0.6); },
      clang: () => { [1320, 1980, 2640].forEach((f, i) => tone(ac, out, 'triangle', f * (0.98 + Math.random() * 0.04), t, 0.5 - i * 0.12, 0.07)); hit(ac, out, t, 0.05, 0.12); },
      knock: () => { tone(ac, out, 'triangle', 210, t, 0.1, 0.16, 0.5); hit(ac, out, t, 0.04, 0.08, true); },
      steam: () => { hit(ac, out, t, 1.1, 0.14); hit(ac, out, t + 0.1, 0.9, 0.1, true); },
      scrub: () => hit(ac, out, t, 0.08, 0.05),
      stroke: () => { band(t, 0.09, 2600 + Math.random() * 500, 0.16); },
      turn: () => { tone(ac, out, 'sine', 2350 + Math.random() * 120, t, 0.05, 0.012); },
      water: () => { for (let i = 0; i < 4; i++) { const a = t + i * 0.035 + Math.random() * 0.02; tone(ac, out, 'sine', 700 + Math.random() * 900, a, 0.06, 0.035, 1.7); } hit(ac, out, t, 0.12, 0.03); },
      spray: () => { tone(ac, out, 'triangle', 420, t, 0.02, 0.05, 0.6); band(t + 0.01, 0.13, 5600 + Math.random() * 600, 0.3, 3600); for (let i = 0; i < 3; i++) tone(ac, out, 'sine', 900 + Math.random() * 900, t + 0.09 + i * 0.03 + Math.random() * 0.02, 0.05, 0.02, 1.6); },
      nail: () => { hit(ac, out, t, 0.025, 0.2); tone(ac, out, 'triangle', 1500, t, 0.03, 0.1, 0.5); },
      wipe: () => { band(t, 0.28, 900, 0.14); band(t + 0.3, 0.25, 1100, 0.12); },
      paper: () => { band(t, 0.2, 4200, 0.3, 7600); tone(ac, out, 'sine', 3100, t, 0.35, 0.018); },
      into: () => { band(t, 0.16, 2600, 0.16, 3600); },
      drop: () => { tone(ac, out, 'triangle', 150, t, 0.09, 0.15, 0.55); band(t, 0.09, 700, 0.2); },
      tear: () => { for (let i = 0; i < 7; i++) band(t + i * 0.045, 0.04, 1500 + Math.random() * 1500, 0.26); },
      count: () => tone(ac, out, 'square', 660, t, 0.1, 0.05) }[name] || (() => {}))();
  }
  return {
    play, unlock, sound, scrape, hush, level, setLevel, get on() { return on; },
    toggle() { on = !on; try { localStorage.setItem('kj-music', on ? 'on' : 'off'); } catch (e) { /* not saved */ } if (!on) { fade(); want = ''; } else unlock(); return on; },
    sleep() { scrape(0); if (ac?.state === 'running') ac.suspend().catch(() => {}); },
    /* For tests: a tune as raw sound. */
    async render(id, seconds = 20) { const c = new OfflineAudioContext(1, 22050 * seconds, 22050), old = [out, pulse, noise]; setup(c); const s = songs[id], l = 60 / s.bpm / 2; for (let n = 0; n * l < seconds; n++) playStep(c, out, s, n, n * l, l, 0); const b = await c.startRendering(); [out, pulse, noise] = old; return b.getChannelData(0); },
    songs
  };
})();
