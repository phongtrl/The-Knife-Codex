/* The Knife Journey: working with your hands. Sharpening, hammering, heating and
   rubbing off rust, all played on the stage from game-board.js. Each returns
   { press, dir, result }, and the result is { q } from 0 to 1. */
const Craft = (() => {
  'use strict';
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const word = (st, q, x, y) => st.say(q >= 0.9 ? 'Perfect!' : q >= 0.65 ? 'Good' : q >= 0.35 ? 'Hmm' : 'Too rough', x, y, q >= 0.9 ? '#ffe05a' : q >= 0.65 ? '#b8f08a' : '#ffd0c0', 26);
  const text = (c, s, x, y, size = 17, col = '#fff6e0') => { c.textAlign = 'center'; c.font = `${size}px DotGothic16, ui-monospace, monospace`; c.lineWidth = 5; c.lineJoin = 'round'; c.strokeStyle = 'rgba(30,18,14,0.75)'; const room = 2 * Math.min(x, c.canvas.clientWidth - x) - 14; c.strokeText(s, x, y, room); c.fillStyle = col; c.fillText(s, x, y, room); };
  const round = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect ? c.roundRect(x, y, w, h, r) : c.rect(x, y, w, h); };
  const finish = (st, done, q, ms = 700) => setTimeout(() => { st.end(); done({ q: clamp(q) }); }, ms);
  /* For tests: answers every craft at once. */
  const quick = () => Craft.test !== null && { press() {}, result: Promise.resolve({ q: Craft.test }) };

  /* A tinted copy of a picture, for glowing steel. */
  function tint(img, fill) { const cv = document.createElement('canvas'); cv.width = img.width; cv.height = img.height; const c = cv.getContext('2d'); c.drawImage(img, 0, 0); c.globalCompositeOperation = 'source-in'; fill(c, cv.width, cv.height); return cv; }

  /* Stone colours: top and side. Sharpening itself is in game-hone.js. */
  const STONE = { 120: ['#5c5a5e', '#414046'], 220: ['#77706c', '#585250'], 400: ['#8a7266', '#6a5448'], diamond: ['#aeb8c2', '#87929e'], 800: ['#b05a44', '#8a4434'], 1000: ['#45b06a', '#2f8a50'], 2000: ['#cf9058', '#ab7040'], 3000: ['#d8b878', '#b8965a'], 5000: ['#d4c894', '#b4a670'], 6000: ['#ece4d0', '#cfc4a8'], 8000: ['#dfe6e2', '#bccac6'], 10000: ['#f6f4f0', '#dcd8e0'], hana: ['#a8a878', '#7e8058'], strop: ['#7a8a5c', '#566440'], truing: ['#9a9aa0', '#74747c'], eraser: ['#c8a088', '#a87c64'] };

  /* ---------- Hammering: a ring closes on a spot, tap when it fits ---------- */
  function hammer(host, { img, strikes = 7, theme = 'forge', calm, keys, onSound }) {
    if (quick()) return quick();
    const st = CutBoard.stage(host, { calm, back(c, w, h, t) {
      const g = c.createLinearGradient(0, 0, 0, h); const [a, b] = theme === 'boat' ? ['#b8d4e4', '#5a88a8'] : theme === 'handle' ? ['#6a4a34', '#3a271a'] : ['#33201c', '#140d10']; g.addColorStop(0, a); g.addColorStop(1, b); c.fillStyle = g; c.fillRect(0, 0, w, h);
      if (theme === 'forge') { const f = c.createRadialGradient(w * 0.12, h * 0.3, 10, w * 0.12, h * 0.3, w * 0.75); f.addColorStop(0, `rgba(255,140,40,${0.5 + 0.1 * Math.sin(t * 9)})`); f.addColorStop(1, 'rgba(255,120,30,0)'); c.fillStyle = f; c.fillRect(0, 0, w, h); c.fillStyle = '#4c5058'; c.beginPath(); c.moveTo(w * 0.1, h * 0.66); c.lineTo(w * 0.94, h * 0.66); c.lineTo(w * 0.8, h * 0.8); c.lineTo(w * 0.68, h); c.lineTo(w * 0.32, h); c.lineTo(w * 0.24, h * 0.8); c.closePath(); c.fill(); c.fillStyle = '#787e88'; c.fillRect(w * 0.1, h * 0.64, w * 0.84, h * 0.05); }
      if (theme === 'boat') { c.fillStyle = '#eef6fa'; c.fillRect(0, h * 0.62, w, h * 0.38); c.fillStyle = '#cfe2ec'; for (let i = 0; i < 9; i++) c.fillRect((i * 97) % w, h * (0.68 + (i % 4) * 0.08), 46, 3); }
    } });
    let n = 0, sum = 0, born = 0.5, spot = null, flash = 0, over = false, done, pull = 0;
    const T = () => (calm ? 1.5 : 1.15) - Math.min(0.35, n * 0.05), W = () => Math.min(st.w * 0.94, 520);
    const hot = img && theme === 'forge' ? tint(img, (c, w, h) => { const g = c.createLinearGradient(0, 0, w, 0); g.addColorStop(0, '#3a2a2a'); g.addColorStop(0.35, '#5a2a22'); g.addColorStop(0.5, '#ff7a1a'); g.addColorStop(0.8, '#ffd24a'); g.addColorStop(1, '#fff0a8'); c.fillStyle = g; c.fillRect(0, 0, w, h); }) : img;
    const next = () => { const f = (n + 0.5) / strikes; spot = theme === 'boat' ? [st.w / 2, st.h * 0.5] : theme === 'handle' ? [st.w / 2 - W() * 0.48, st.h * 0.5] : [st.w / 2 + W() * (-0.08 + 0.52 * f), st.h * 0.53]; born = st.t; };
    const strike = (x, y) => {
      if (!spot || over) return;
      const k = (st.t - born) / T(), far = x === undefined ? 0 : Math.hypot(x - spot[0], y - spot[1]);
      if (k < 0.3) return;
      const q = far > 90 ? 0 : clamp(1.08 - Math.abs(k - 1) * 3.1);
      sum += q; n++; flash = 1; st.shake = q >= 0.9 ? 0.6 : 0.35; pull += 0.4 + q * 0.6;
      word(st, q, spot[0], spot[1] - 56); st.juice(spot[0], spot[1], theme === 'boat' ? '#ffffff' : theme === 'handle' ? '#e8c890' : '#ffd24a', 10 + Math.round(q * 18)); onSound?.(theme === 'forge' ? 'clang' : 'knock');
      spot = null; if (n >= strikes) { over = true; finish(st, done, sum / strikes, 1000); } else born = st.t + 0.35;
    };
    st.onDown = p => strike(...p);
    st.onFrame = dt => {
      const c = st.c, w = W(); flash = Math.max(0, flash - dt * 4);
      if (theme === 'boat') {
        const x = st.w * 0.5 - 40 + pull / strikes * st.w * 0.22, y = st.h * 0.56, s = Math.min(1.2, st.w / 330); c.save(); c.translate(x, y); c.scale(s, s); c.rotate(Math.sin(st.t * 2) * 0.01 - 0.04);
        c.fillStyle = '#9a4a34'; c.beginPath(); c.moveTo(-110, -20); c.quadraticCurveTo(0, 2, 112, -34); c.quadraticCurveTo(92, 34, 50, 40); c.lineTo(-74, 40); c.quadraticCurveTo(-104, 20, -110, -20); c.fill(); c.fillStyle = '#f4ead4'; c.beginPath(); c.moveTo(-110, -20); c.quadraticCurveTo(0, 2, 112, -34); c.lineTo(111, -24); c.quadraticCurveTo(0, 14, -109, -9); c.fill(); c.fillStyle = '#e8dcc0'; c.fillRect(-46, -58, 52, 46); c.fillStyle = '#4a7088'; c.fillRect(-38, -50, 16, 14); c.fillRect(-16, -50, 16, 14); c.fillStyle = '#b8443c'; c.fillRect(-52, -66, 64, 9); c.fillStyle = '#6a4630'; c.fillRect(28, -96, 5, 84); c.restore();
        c.strokeStyle = '#c8a060'; c.lineWidth = 5; c.beginPath(); c.moveTo(x + 108 * s, y - 30 * s); c.quadraticCurveTo(st.w * 0.85, y + 10, st.w + 10, y + 26); c.stroke(); c.fillStyle = 'rgba(238,246,250,0.95)'; for (let i = 0; i < 7; i++) { const a = x - 120 * s + i * 40 * s - pull * 3; c.beginPath(); c.arc(a, y + 42 * s, 22 * s * (1 - pull / strikes * 0.5), 0, 7); c.fill(); }
      } else if (img) {
        const h = w * img.height / img.width, x = st.w / 2 - w / 2, y = st.h * (theme === 'handle' ? 0.5 : 0.55) - h * 0.55, p = theme === 'forge' ? Math.min(1, n / strikes) : 1;
        c.save(); if (theme === 'forge') { c.shadowColor = 'rgba(255,140,30,0.9)'; c.shadowBlur = 18; const cut = x + w * (0.4 + 0.6 * p); c.save(); c.beginPath(); c.rect(x, y - 30, cut - x, h + 60); c.clip(); c.drawImage(hot, x, y, w, h); c.restore(); if (p < 1) { const g = c.createLinearGradient(cut, 0, cut + w * 0.2, 0); g.addColorStop(0, '#ffb02e'); g.addColorStop(1, '#fff0a8'); c.fillStyle = g; round(c, cut - 6, y + h * 0.2, w * (0.5 * (1 - p)) * 0.6 + 16, h * 0.42, 7); c.fill(); } }
        else { const off = (1 - Math.min(1, n / strikes)) * 46; c.drawImage(img, img.width * 0.36, 0, img.width * 0.64, img.height, x + w * 0.36, y, w * 0.64, h); c.drawImage(img, 0, 0, img.width * 0.36, img.height, x - off, y, w * 0.36, h); }
        c.restore();
      }
      if (!spot && !over && st.t >= born) next();
      if (flash && !calm) { c.fillStyle = `rgba(255,240,200,${flash * 0.18})`; c.fillRect(0, 0, st.w, st.h); }
      text(c, `${Math.min(n + 1, strikes)} of ${strikes}`, st.w / 2, 30, 18);
    };
    st.over = () => {
      Craft.probe = spot ? { k: (st.t - born) / T(), spot } : { k: -1 };
      if (!spot) return;
      const c = st.c, k = (st.t - born) / T(), r = 26 + Math.max(0, 1 - k) * 74;
      if (k > 1.35) { strike(); return; }
      c.lineWidth = 5; c.strokeStyle = '#ffffff'; c.beginPath(); c.arc(...spot, 26, 0, 7); c.stroke(); c.fillStyle = 'rgba(255,255,255,0.18)'; c.fill();
      c.strokeStyle = Math.abs(k - 1) < 0.07 ? '#8af08a' : '#ffe05a'; c.lineWidth = 4; c.beginPath(); c.arc(...spot, Math.max(6, k > 1 ? 26 - (k - 1) * 50 : r), 0, 7); c.stroke();
    };
    return { press: () => strike(), result: new Promise(d => { done = d; }) };
  }

  /* ---------- Heat: hold to blow air, and keep the colour right ---------- */
  function heat(host, { img, theme = 'quench', zone = 0.2, calm, keys, onSound }) {
    if (quick()) return quick();
    const st = CutBoard.stage(host, { calm, back(c, w, h) { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#2a1c20'); g.addColorStop(1, '#120c10'); c.fillStyle = g; c.fillRect(0, 0, w, h); } });
    let v = 0.15, good = 0, bad = 0, hold = false, puff = 0, phase = 'heat', at = 0, done, started = false;
    const mid = () => 0.62 + 0.1 * Math.sin(st.t * 0.7), need = 3.2;
    st.onDown = () => { if (phase === 'ready') plunge(); else hold = true; };
    st.onUp = () => { hold = false; };
    const plunge = () => { phase = 'water'; at = st.t; onSound?.('steam'); st.juice(st.w / 2, st.h * 0.7, '#dff0f8', 40); const q = clamp(1.12 - bad / 5 - Math.max(0, st.t - ready - 0.9) * 0.3); word(st, q, st.w / 2, st.h * 0.35); finish(st, done, q, 1500); };
    let ready = 0;
    const colour = k => { const s = [[58, 44, 50], [120, 30, 24], [214, 64, 28], [255, 150, 40], [255, 236, 170]], x = clamp(k) * 3.999, i = Math.floor(x), f = x - i; return `rgb(${s[i].map((a, j) => Math.round(a + (s[i + 1][j] - a) * f))})`; };
    st.onFrame = dt => {
      const c = st.c, w = st.w, h = st.h, m = mid(); puff = Math.max(0, puff - dt);
      if (phase === 'heat') {
        v = clamp(v + ((hold || puff > 0 ? 0.46 : -0.3) + Math.sin(st.t * 3.1) * 0.05) * dt);
        const inside = Math.abs(v - m) < zone / 2; if (inside) { good += dt; started = true; } else if (started) bad += dt;
        if (good >= need) { if (theme === 'fire') { phase = 'done'; at = st.t; const q = clamp(1.12 - bad / 6); word(st, q, w / 2, h * 0.3); st.juice(w / 2, h * 0.7, '#ffb02e', 40); onSound?.('win'); finish(st, done, q, 1200); } else { phase = 'ready'; ready = st.t; onSound?.('count'); } }
      }
      // The fire.
      const big = 0.35 + v * 0.75; for (let i = 0; i < 26; i++) { const t = (st.t * (0.7 + (i % 5) * 0.13) + i * 0.37) % 1, x = w * (0.12 + ((i * 37) % 60) / 100), y = h * 0.86 - t * h * 0.62 * big; c.globalAlpha = (1 - t) * 0.75; c.fillStyle = t < 0.3 ? '#fff0a8' : t < 0.6 ? '#ffa62e' : '#e0501e'; c.beginPath(); c.arc(x + Math.sin(st.t * 5 + i) * 7, y, (1 - t) * 24 * big + 3, 0, 7); c.fill(); } c.globalAlpha = 1;
      c.fillStyle = '#1c1416'; c.fillRect(w * 0.06, h * 0.84, w * 0.7, h * 0.16); c.fillStyle = '#e0501e'; for (let i = 0; i < 12; i++) c.fillRect(w * (0.08 + i * 0.056), h * (0.85 + (i % 3) * 0.02), w * 0.035, h * 0.03);
      if (img && theme === 'quench') {
        const W = Math.min(w * 0.74, 400), H = W * img.height / img.width, k = phase === 'water' ? clamp((st.t - at) * 2.5) : 0, x = w * 0.04, y = h * 0.5 - H / 2 + k * h * 0.26, steel = phase === 'water' ? colour(v * (1 - clamp((st.t - at) * 1.4))) : colour(v);
        if (phase === 'water') { c.fillStyle = '#2c5870'; c.fillRect(0, h * 0.7, w, h * 0.3); }
        const t = tint(img, (q, a, b) => { q.fillStyle = steel; q.fillRect(0, 0, a, b); q.globalCompositeOperation = 'source-atop'; q.fillStyle = '#3a2a24'; q.fillRect(0, 0, a * 0.355, b); });
        c.save(); c.shadowColor = steel; c.shadowBlur = 24 * v; c.drawImage(t, x, y, W, H); c.restore();
        if (phase === 'water') for (let i = 0; i < 20; i++) { const a = ((st.t - at) * 0.9 + i * 0.07) % 1; c.globalAlpha = (1 - a) * 0.5; c.fillStyle = '#eef6fa'; c.beginPath(); c.arc(w * (0.15 + ((i * 29) % 60) / 100), h * 0.7 - a * h * 0.55, 10 + a * 34, 0, 7); c.fill(); } c.globalAlpha = 1;
      }
      // The gauge.
      const gx = w - 46, gy = 46, gh = h - 92; c.fillStyle = 'rgba(0,0,0,0.5)'; round(c, gx - 6, gy - 6, 36, gh + 12, 16); c.fill();
      const g = c.createLinearGradient(0, gy + gh, 0, gy); [0, 0.25, 0.5, 0.75, 1].forEach(k => g.addColorStop(k, colour(k))); c.fillStyle = g; round(c, gx, gy, 24, gh, 12); c.fill();
      const zy = gy + gh * (1 - m - zone / 2); c.strokeStyle = '#7ce07a'; c.lineWidth = 5; round(c, gx - 5, zy, 34, gh * zone, 9); c.stroke();
      const vy = gy + gh * (1 - v); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(gx - 8, vy); c.lineTo(gx - 24, vy - 10); c.lineTo(gx - 24, vy + 10); c.fill();
      c.fillStyle = 'rgba(0,0,0,0.45)'; round(c, 16, 16, w - 90, 14, 7); c.fill(); c.fillStyle = '#7ce07a'; if (good > 0.05) { round(c, 16, 16, (w - 90) * clamp(good / need), 14, 7); c.fill(); }
      if (phase === 'heat' && st.t < 4) text(c, keys() ? 'Press Space again and again to blow air' : 'Hold your finger down to blow air', (w - 60) / 2, 58, 16);
      if (phase === 'ready') { text(c, 'NOW!', (w - 60) / 2, h * 0.28, 44, '#ffe05a'); text(c, keys() ? 'Press Space: into the water' : 'Tap: into the water', (w - 60) / 2, h * 0.28 + 32, 18); if (st.t - ready > 3.2) plunge(); }
      Craft.probe = { v, mid: m, phase };
    };
    return { press: () => { if (phase === 'ready') plunge(); else puff = 0.26; }, result: new Promise(d => { done = d; }) };
  }

  /* ---------- Rust: rub until the steel shines ---------- */
  function rub(host, { img, calm, keys, onSound }) {
    if (quick()) return quick();
    const st = CutBoard.stage(host, { calm });
    const W = () => Math.min(st.w * 0.96, 560), rust = document.createElement('canvas'); rust.width = img.width; rust.height = img.height;
    const rc = rust.getContext('2d', { willReadFrequently: true }); rc.drawImage(img, 0, 0); rc.globalCompositeOperation = 'source-in'; rc.fillStyle = '#8a4a24'; rc.fillRect(0, 0, rust.width, rust.height); rc.globalCompositeOperation = 'source-atop';
    for (let i = 0; i < 900; i++) { rc.fillStyle = ['#a85c2c', '#6a3418', '#c0743a', '#7c4220'][i % 4]; rc.globalAlpha = 0.6; rc.beginPath(); rc.arc((i * 7919) % rust.width, (i * 104729) % rust.height, 2 + i % 7, 0, 7); rc.fill(); }
    rc.globalAlpha = 1; rc.globalCompositeOperation = 'destination-out'; rc.fillRect(0, 0, rust.width * 0.36, rust.height);      // not the handle
    const count = () => { const p = rc.getImageData(0, 0, rust.width, rust.height).data; let n = 0; for (let i = 3; i < p.length; i += 64) if (p[i] > 60) n++; return n; };
    const all = Math.max(1, count()); let left = 1, over = false, done, tick = 0;
    const wipe = (x, y) => { const w = W(), k = img.width / w, h = w * img.height / img.width; rc.beginPath(); rc.arc((x - (st.w - w) / 2) * k, (y - (st.h / 2 - h / 2)) * k, 24 * k, 0, 7); rc.fill(); if (Math.random() < 0.25) st.juice(x, y, '#b0652e', 3); if (++tick % 6 === 0) { left = count() / all; if (Math.random() < 0.3) onSound?.('scrub'); } };
    st.onMove = (a, b) => { const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 10) || 1; for (let i = 0; i <= n; i++) wipe(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n); };
    st.onFrame = () => {
      const c = st.c, w = W(), h = w * img.height / img.width, x = (st.w - w) / 2, y = st.h / 2 - h / 2; c.save(); c.shadowColor = 'rgba(40,20,10,0.5)'; c.shadowBlur = 12; c.shadowOffsetY = 7; c.drawImage(img, x, y, w, h); c.restore(); c.drawImage(rust, x, y, w, h);
      c.fillStyle = 'rgba(60,30,16,0.35)'; round(c, 24, 20, st.w - 48, 12, 6); c.fill(); c.fillStyle = '#4a9a50'; round(c, 24, 20, Math.max(12, (st.w - 48) * clamp((1 - left) / 0.94)), 12, 6); c.fill();
      if (st.t < 4) text(c, keys() ? 'Press Space to rub' : 'Rub the blade with your finger', st.w / 2, st.h - 26, 17);
      if (left < 0.06 && !over) { over = true; rc.fillRect(0, 0, rust.width, rust.height); st.say('It shines!', st.w / 2, st.h * 0.3, '#ffe05a', 32); st.juice(st.w / 2, st.h / 2, '#ffffff', 30); onSound?.('perfect'); finish(st, done, 1, 1100); }
      Craft.probe = { left, box: [x, y, w, h] };
    };
    let kp = 0;
    return { press: () => { const w = W(), h = w * img.height / img.width; for (let i = 0; i < 9; i++) wipe((st.w - w) / 2 + w * (0.38 + 0.62 * (kp % 14) / 13), st.h / 2 - h / 2 + h * i / 8); kp++; left = count() / all; }, result: new Promise(d => { done = d; }) };
  }

  return { hammer, heat, rub, STONE, clamp, text, round, finish, quick, probe: null, test: null };
})();
