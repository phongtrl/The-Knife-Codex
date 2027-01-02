/* The Knife Journey: sharpening by hand, after NAIFU's step by step routine.
   Wet the stone, raise a burr along the whole edge, turn, count the strokes
   down with less and less pressure, strop, and cut a standing paper roll.
   Adds hone, feel and the Paper Rolls challenge to game-craft.js. */
(() => {
  'use strict';
  const { clamp, text, round, finish, quick, STONE } = Craft;
  const N = 20, buzz = (ms, calm) => { if (!calm) try { navigator.vibrate?.(ms); } catch (e) { /* not on this phone */ } };
  const mix = (a, b, k) => a + (b - a) * k;
  /* Countdown: strokes on each side, and how hard to press. The last one leads with the edge. */
  const DOWN = [[10, 0.86], [8, 0.7], [6, 0.55], [4, 0.41], [2, 0.29], [1, 0.18, true]];
  const LEATHER = [[2, 0.3], [1, 0.18]];

  /* Where the cutting edge is: the lowest steel in the drawing, heel to tip. */
  function edgeOf(img) {
    const cv = document.createElement('canvas'), w = cv.width = 360, h = cv.height = Math.max(8, Math.round(360 * img.height / img.width)), c = cv.getContext('2d', { willReadFrequently: true });
    c.drawImage(img, 0, 0, w, h);
    const p = c.getImageData(0, 0, w, h).data, low = x => { for (let y = h - 1; y >= 0; y--) if (p[(y * w + Math.round(x)) * 4 + 3] > 120) return y; return null; };
    // The heel: the first place after the handle where the steel drops down to the edge.
    let deep = 0; for (let x = Math.round(w * 0.36); x < w - 2; x += 2) deep = Math.max(deep, low(x) ?? 0);
    let heel = w * 0.38; for (let x = Math.round(w * 0.3); x < w * 0.6; x++) if ((low(x) ?? 0) > deep * 0.9) { heel = x + 2; break; }
    let tip = w - 3; while (tip > heel + 40 && low(tip) === null) tip--;
    const pts = []; for (let i = 0; i < N; i++) { const x = heel + (tip - 2 - heel) * (i + 0.5) / N; pts.push([x / w, (low(x) ?? h * 0.6) / h]); }
    return { pts, heel: heel / w, tip: tip / w };
  }

  /* The bench: dark wood, a tub of water, a rubber mat and the stone in its holder. */
  function bench(c, w, h, b) {
    let g = c.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#4a3426'); g.addColorStop(1, '#2a1c15'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    c.fillStyle = 'rgba(0,0,0,0.16)'; for (let x = 0; x < w; x += 74) c.fillRect(x, 0, 2, h);
    c.strokeStyle = 'rgba(255,220,180,0.05)'; c.lineWidth = 2; for (let i = 0; i < w / 18; i++) { c.beginPath(); c.moveTo(i * 18, 0); c.bezierCurveTo(i * 18 + 7, h * 0.3, i * 18 - 7, h * 0.6, i * 18 + 3, h); c.stroke(); }
    const tw = Math.min(w - 20, b.sw + 150), tx = b.x - tw / 2;
    c.save(); c.shadowColor = 'rgba(0,0,0,0.5)'; c.shadowBlur = 22; c.shadowOffsetY = 10; c.fillStyle = '#8fa3a8'; round(c, tx, b.y - 34, tw, b.sh + 62, 26); c.fill(); c.restore();
    g = c.createLinearGradient(tx, 0, tx + tw, 0); g.addColorStop(0, '#5d757c'); g.addColorStop(0.5, '#7d969c'); g.addColorStop(1, '#556c73'); c.fillStyle = g; round(c, tx + 7, b.y - 27, tw - 14, b.sh + 48, 20); c.fill();
    c.fillStyle = '#1b1d1f'; round(c, b.x - b.sw / 2 - 30, b.y - 19, b.sw + 60, b.sh + 34, 8); c.fill();
    c.fillStyle = '#33373a'; for (let y = b.y - 11; y < b.y + b.sh + 8; y += 11) for (const s of [-1, 1]) for (const k of [15, 23]) c.fillRect(b.x + s * (b.sw / 2 + k) - 2.5, y, 5, 5);
  }
  function stone(c, b, grit, wet, slurry) {
    const [top, low] = STONE[grit] || STONE[1000], x = b.x - b.sw / 2;
    c.fillStyle = '#0e0f10'; round(c, x - 7, b.y - 13, b.sw + 14, b.sh + 28, 6); c.fill(); c.fillStyle = '#3a3d40'; c.fillRect(x - 3, b.y - 10, b.sw + 6, 7); c.fillRect(x - 3, b.y + b.sh + 5, b.sw + 6, 7);
    c.fillStyle = low; round(c, x, b.y + 5, b.sw, b.sh, 5); c.fill();
    const g = c.createLinearGradient(x, b.y, x + b.sw, b.y + b.sh); g.addColorStop(0, top); g.addColorStop(1, low); c.fillStyle = top; round(c, x, b.y, b.sw, b.sh, 5); c.fill(); c.globalAlpha = 0.35; c.fillStyle = g; c.fill(); c.globalAlpha = 1;
    c.save(); round(c, x, b.y, b.sw, b.sh, 5); c.clip();
    c.fillStyle = 'rgba(255,255,255,0.1)'; for (let i = 0; i < 60; i++) c.fillRect(x + ((i * 53) % 97) / 97 * b.sw, b.y + ((i * 71) % 89) / 89 * b.sh, 2, 2);
    if (grit === 'diamond') { c.fillStyle = 'rgba(60,70,80,0.35)'; for (let y = 8; y < b.sh; y += 14) for (let q = 8 + (y % 28 ? 0 : 7); q < b.sw; q += 14) c.fillRect(x + q, b.y + y, 4, 4); }
    if (grit === 'hana') { c.strokeStyle = 'rgba(90,70,40,0.35)'; c.lineWidth = 2; for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(x, b.y + b.sh * (0.1 + i * 0.2)); c.bezierCurveTo(b.x - 30, b.y + b.sh * (0.04 + i * 0.22), b.x + 30, b.y + b.sh * (0.2 + i * 0.19), x + b.sw, b.y + b.sh * (0.1 + i * 0.21)); c.stroke(); } }
    if (wet) { c.globalAlpha = 0.9; c.drawImage(wet, x, b.y, b.sw, b.sh); c.globalAlpha = 1; }
    if (slurry) c.drawImage(slurry, x, b.y, b.sw, b.sh);
    if (wet) { const s = c.createLinearGradient(x, b.y, x + b.sw, b.y + b.sh * 0.7); s.addColorStop(0, 'rgba(255,255,255,0)'); s.addColorStop(0.42, 'rgba(255,255,255,0.16)'); s.addColorStop(0.5, 'rgba(255,255,255,0.03)'); s.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = s; c.fillRect(x, b.y, b.sw, b.sh); }
    c.restore();
  }
  /* A brush circle that grows with good rhythm. */
  function enso(c, x, y, r, k, glow) {
    c.save(); c.strokeStyle = 'rgba(255,255,255,0.14)'; c.lineWidth = 3; c.beginPath(); c.arc(x, y, r, 0, 7); c.stroke();
    if (k > 0.02) { const a0 = 1.9, steps = Math.ceil(44 * k); if (glow) { c.shadowColor = '#ffe9a0'; c.shadowBlur = 14; } c.strokeStyle = glow ? '#fff0b8' : '#f6efe2'; for (let i = 0; i < steps; i++) { const a = a0 + i / 44 * 5.9; c.lineWidth = r * (0.34 - 0.2 * i / 44) * (0.93 + 0.07 * Math.sin(i * 2.3)); c.beginPath(); c.arc(x, y, r, a, a + 0.15); c.stroke(); } }
    c.restore();
  }
  /* Three fingers on the blade, seen from above. Drawn in the knife's own space. */
  function fingers(c, x, y, skin, press) {
    const dark = shade(skin, 0.72), mid = shade(skin, 0.9), lite = shade(skin, 1.08);
    c.save(); c.translate(x, y); c.shadowColor = 'rgba(0,0,0,0.35)'; c.shadowBlur = 9; c.shadowOffsetY = 5;
    c.fillStyle = mid; c.beginPath(); c.moveTo(-36, -66); c.bezierCurveTo(-48, -110, -42, -150, -32, -200); c.lineTo(-38, -900); c.lineTo(56, -900); c.lineTo(50, -200); c.bezierCurveTo(50, -150, 46, -110, 36, -66); c.closePath(); c.fill();
    c.shadowColor = 'transparent'; c.fillStyle = '#25324a'; c.beginPath(); c.moveTo(-43, -232); c.quadraticCurveTo(8, -218, 60, -232); c.lineTo(72, -900); c.lineTo(-54, -900); c.fill(); c.fillStyle = '#34456280'; c.fillRect(-43, -246, 103, 5); c.shadowColor = 'rgba(0,0,0,0.35)';
    for (const [dx, dy] of [[-23, 5], [23, 3], [0, -3]]) { c.fillStyle = skin; round(c, dx - 11.5, -88 + dy, 23, 88, 11.5); c.fill(); c.shadowColor = 'transparent'; c.strokeStyle = dark; c.globalAlpha = 0.4; c.lineWidth = 1.5; c.stroke(); c.beginPath(); c.moveTo(dx - 7, -47 + dy); c.quadraticCurveTo(dx, -44 + dy, dx + 7, -47 + dy); c.stroke(); c.globalAlpha = 1; c.fillStyle = press > 0.55 ? '#fff6ee' : lite; round(c, dx - 7, -17 + dy, 14, 14, 6); c.fill(); }
    c.restore();
  }
  const shade = (hex, k) => `rgb(${[1, 3, 5].map(i => Math.min(255, Math.round(parseInt(hex.slice(i, i + 2), 16) * k))).join(',')})`;

  /* ---------- Sharpening ----------
     job: 'grind' (repair), 'full' (the whole routine), 'fine' (a short polish)
     or 'strop'. nicks: cells of the edge that need more work. */
  function hone(host, { img, grit = 1000, speed = 1, easy = 1, bite = 1, skin = '#f0c8a0', job = 'full', nicks = [], known = nicks, strop = false, calm, keys, onSound, onScrape }) {
    if (quick()) return quick();
    const leather = job === 'strop', ground = leather ? 'strop' : grit, E = img ? edgeOf(img) : { pts: Array.from({ length: N }, (_, i) => [0.4 + i * 0.03, 0.8]) };
    const paper = job === 'full' || job === 'fine', diff = Math.sqrt(easy / speed);
    const box = () => { const sw = Math.min(st.w * 0.46, 196), sh = Math.min(st.h - 190, 430); return { x: st.w / 2, sw, sh, y: 98 + Math.max(0, (st.h - 190 - sh) / 2) }; };
    let st = null; st = CutBoard.stage(host, { calm, back(c, w, h) { if (phase === 'test') room(c, w, h); else if (st) bench(c, w, h, box()); } });
    const layer = () => { const cv = document.createElement('canvas'); cv.width = 200; cv.height = 430; return cv; };
    const wet = layer(), slurry = layer(), wc = wet.getContext('2d'), sc = slurry.getContext('2d'); sc.lineCap = 'round';
    let phase = leather ? 'count' : 'wet', side = 0, turn = 0, u = N / 2, kx = null, ky = null, aim = null, down = false, v = 0, moved = 0, lastV = 0, done, shownAt = 0;
    const raw = [0, 1].map(() => new Array(N).fill(0)), need = i => nicks.includes(i) ? 2.1 : 1, got = (s, i) => clamp(raw[s][i] / need(i));
    let good = 0, all = 0, flow = 0, strokeLen = 0, strokeGood = 0, strokeT = 0, beat = 0, way = 0, angle = 15, wetness = 0, strokes = 0;
    let sets = leather ? LEATHER : DOWN, set = 0, press = 0, holding = false, flick = null, light = [], roll = null, card = null, sweep = null;
    const vmax = 3.9 * Math.min(1.25, diff), rate = 0.34 * bite * (job === 'fine' ? 1.7 : 1), tolP = 0.07 * Math.min(1.5, diff);

    /* The knife: image size, and where a part of the edge is on the screen. */
    const size = () => { const b = box(), L = b.sw * 1.36, W = L / (E.pts[N - 1][0] - E.pts[0][0]); return { W, H: img ? W * img.height / img.width : 60, A: -0.64 }; };
    const local = i => { const a = clamp(Math.floor(i), 0, N - 1), b = Math.min(N - 1, a + 1), k = i - a, { W, H } = size(); return [(mix(E.pts[a][0], E.pts[b][0], k) - (E.pts[0][0] + E.pts[N - 1][0]) / 2) * W, (mix(E.pts[a][1], E.pts[b][1], k) - 0.5) * H]; };
    const offset = i => { const [x, y] = local(i), { A } = size(), c = Math.cos(A), s = Math.sin(A), X = x * c - y * s, Y = x * s + y * c; return [side ? -X : X, Y]; };
    const at = i => { const [x, y] = offset(i); return [box().x + x, ky + y]; };
    const pickCell = x => { const b = box(); let best = 0, d = 1e9; for (let i = 0; i <= N - 1; i += 0.5) { const e = Math.abs(offset(i)[0] - (x - b.x)); if (e < d) { d = e; best = i; } } return best; };
    const settle = (x, y) => { const b = box(); u = pickCell(x); aim = clamp(y, b.y + 6, b.y + b.sh - 6) - offset(u)[1]; };

    const go = p => { phase = p; if (p !== 'feel') st.words = []; shownAt = st.t; holding = false; press = 0; sweep = null; };
    const splash = (x, y, n = 7) => { const b = box(), X = (x - b.x) / b.sw * 200 + 100, Y = (y - b.y) / b.sh * 430; wc.fillStyle = 'rgba(8,26,24,0.2)'; for (let i = 0; i < n; i++) { const a = Math.random() * 7, r = Math.random() * 70; wc.beginPath(); wc.arc(X + Math.cos(a) * r, Y + Math.sin(a) * r, 16 + Math.random() * 34, 0, 7); wc.fill(); } wetness += n / 70; st.juice(x, y, '#cfeaf2', 6); onSound?.('water'); if (wetness >= 1 && phase === 'wet') { wc.fillStyle = 'rgba(8,26,24,0.22)'; wc.fillRect(0, 0, 200, 430); go('burr'); } };
    /* The dark film that steel leaves behind on the stone. */
    const mark = (i0, i1, a) => { const b = box(); sc.strokeStyle = leather ? 'rgba(30,24,20,0.12)' : 'rgba(18,20,22,0.13)'; for (let i = i0; i <= i1; i++) { if (i < 0 || i > N - 1) continue; const [x, y] = at(i), X = (x - b.x) / b.sw * 200 + 100, Y = (y - b.y) / b.sh * 430; if (X < 0 || X > 200) continue; sc.lineWidth = 3 + Math.random() * 4; sc.globalAlpha = a; sc.beginPath(); sc.moveTo(X, Y); sc.lineTo(X + (Math.random() - 0.5) * 3, Y - way * (10 + Math.random() * 12)); sc.stroke(); } sc.globalAlpha = 1; };

    /* One bit of movement on the stone. */
    const grind = (d, dt) => {
      const b = box(), len = Math.abs(d) / b.sh; if (!len) return;
      const dir = Math.sign(d);
      if (way && dir !== way) {      // the end of a stroke
        const ok = strokeLen > 0.28 && strokeGood / strokeLen > 0.7, even = beat && strokeT / beat > 0.45 && strokeT / beat < 2.2;
        if (strokeLen > 0.12) { flow = ok && (even || !beat) ? Math.min(1, flow + 0.13) : flow * 0.55; beat = strokeT; strokes++; onSound?.('turn'); }
        strokeLen = strokeGood = strokeT = 0;
      }
      way = dir; strokeLen += len;
      const q = clamp(1 - Math.max(0, v / vmax - 1) * 2.2); good += q * len; all += len; strokeGood += q * len;
      const gain = len * rate * (0.25 + 0.75 * q) * (1 + flow * 0.7); let left = false;
      for (let i = 0; i < N; i++) { const was = got(side, i); raw[side][i] += gain * Math.exp(-((i - u) ** 2) / 7.5) * (i < 2 || i > N - 3 ? 1.35 : 1); if (got(side, i) < 1) left = true; else if (was < 1) { const [x, y] = at(i); st.juice(x, y, nicks.includes(i) ? '#ffe05a' : '#ffffff', nicks.includes(i) ? 12 : 3); if (nicks.includes(i)) { st.say('Chip gone!', b.x, b.y + b.sh - 24, '#ffe05a', 22); onSound?.('count'); buzz(12, calm); } } }
      mark(Math.round(u) - 2, Math.round(u) + 2, 0.5 + q * 0.3);
      if (!left) { onSound?.('perfect'); buzz(25, calm); st.shake = 0.2; go('feel'); }
    };
    const flip = () => { if (phase !== 'feel' || st.t - shownAt < 0.25) return; onSound?.('cut'); turn = 1; way = 0; beat = 0; if (!side) { side = 1; go('burr'); } else if (job === 'grind') end(); else { side = 0; set = 0; go('count'); } };

    /* The countdown: hold to press, then push away in one light move. */
    const fire = () => {
      if (phase !== 'count' || flick || !holding) return;
      const [n, goal, lead] = sets[set], q = clamp(1.06 - Math.max(0, Math.abs(press - goal) - tolP) / 0.3); light.push(q);
      flick = { t: 0, n, lead, side, q, last: -1, len: Math.min(1.05, 0.32 + n * 0.075) }; holding = false;
      const b = box(); st.say(q >= 0.9 ? 'Just right!' : press > goal ? 'Too heavy' : 'Too light', b.x, b.y + 46, q >= 0.9 ? '#ffe05a' : '#ffd0c0', 26); if (q >= 0.9) buzz(12, calm);
    };
    const after = () => { flick = null; press = 0; side = 1 - side; turn = 1; if (++set < sets.length) return; if (ground2 === 'strop' || !strop) { wipe(); } else { ground2 = 'strop'; sets = LEATHER; set = 0; sc.clearRect(0, 0, 200, 430); go('swap'); } };
    let ground2 = ground;
    const wipe = () => { if (paper) { go('test'); roll = makeRoll(); onSound?.('wipe'); } else end(); };

    /* Results. */
    const parts = () => {
      const out = {};
      if (!leather) { out.angle = clamp(all ? good / all * 1.02 : 0); let waste = 0; for (const s of raw) s.forEach((x, i) => { waste += Math.max(0, x / need(i) - (keys() ? 3 : 1.9)); }); out.even = clamp(1.06 - waste / (N * 2) * 0.55); }
      if (light.length) out.light = light.reduce((a, b) => a + b, 0) / light.length;
      return out;
    };
    const total = () => { const p = parts(), w = { angle: 0.35, even: 0.3, light: 0.35 }; let a = 0, b = 0; for (const k in p) { a += p[k] * w[k]; b += w[k]; } return clamp(a / b); };
    const end = () => { card = parts(); card.q = total(); Craft.last = card; onSound?.(card.q >= 0.9 ? 'win' : 'find'); onScrape?.(0); go('card'); };
    const close = () => { if (phase !== 'card' || st.t - shownAt < 0.5) return; phase = 'over'; finish(st, done, card.q, 60); };

    /* The final test: a paper roll that stands on its own. */
    const makeRoll = () => ({ cut: null, t: 0, from: null, knife: null });
    const slash = (a, b) => {
      if (roll.cut) return; const q = total(), w = Math.min(st.w * 0.17, 76), x0 = st.w / 2 - w / 2, X = [a, b].sort((p, r) => p[0] - r[0]), k = (X[1][1] - X[0][1]) / Math.max(20, X[1][0] - X[0][0]), y = X[0][1] + k * (x0 + w / 2 - X[0][0]), top = st.h * 0.16, low = st.h * 0.7;
      roll.cut = { y: clamp(y, top + 50, low - 46), k: clamp(k, -0.7, 0.7), d: Math.sign(b[0] - a[0]) || 1, q }; roll.t = st.t;
      const ok = q >= 0.62; onSound?.(ok ? 'paper' : 'tear'); st.juice(st.w / 2, roll.cut.y, '#ffffff', ok ? 10 : 26); buzz(ok ? 15 : 40, calm); st.say(q >= 0.9 ? 'Like butter!' : ok ? 'Clean through!' : 'It tears', st.w / 2, st.h * 0.92, q >= 0.9 ? '#ffe05a' : ok ? '#ffffff' : '#ffd0c0', 28);
      setTimeout(() => { if (st.live && phase === 'test') end(); }, 1500);
    };

    st.onDown = p => {
      if (phase === 'wet') { splash(...p, 16); return; }
      if (phase === 'feel') { flip(); return; }
      if (phase === 'card') { close(); return; }
      if (phase === 'test') { roll.from = p; return; }
      down = true; moved = 0; way = 0; strokeLen = strokeGood = strokeT = 0;
      if (phase === 'burr') settle(...p);
      if (phase === 'count' && !flick) { holding = true; press = 0; const b = box(); u = N / 2; aim = clamp(p[1], b.y + b.sh * 0.35, b.y + b.sh * 0.8) - offset(u)[1]; }
    };
    st.onMove = (a, b) => {
      if (phase === 'wet') { if (Math.random() < 0.35) splash(...b, 5); return; }
      if (phase === 'test') { roll.knife = b; if (roll.from && !roll.cut) roll.flip = roll.from[0] > st.w / 2; if (roll.from && Math.abs(b[0] - st.w / 2) < st.w * 0.5 && (roll.from[0] - st.w / 2) * (b[0] - st.w / 2) < 0 && Math.abs(b[0] - roll.from[0]) > 70) slash(roll.from, b); return; }
      if (phase === 'burr' && down) { const y0 = aim; settle(...b); moved += Math.abs(b[1] - a[1]); grind(clamp(b[1], box().y, box().y + box().sh) - clamp(a[1], box().y, box().y + box().sh)); if (y0 === null) ky = aim; }
      if (phase === 'count' && holding) { moved += b[1] - a[1]; const lead = sets[set][2]; if ((lead ? moved : -moved) > 16) fire(); else if (Math.abs(moved) > 46) { moved = 0; st.say(lead ? 'Pull towards you' : 'Push away from you', box().x, box().y + 46, '#fff', 20); } }
    };
    st.onUp = () => { down = false; if (phase === 'count' && holding) { holding = false; press = 0; } if (phase === 'test' && roll && !roll.cut) roll.from = null; };

    const TITLE = { wet: 'Wet the stone', burr: 'Raise a burr', feel: 'Feel the burr', count: 'Count down', swap: 'Wipe, then strop', test: 'The final test', card: '' };
    const how = () => {
      const k = keys();
      if (phase === 'wet') return k ? 'Press Space to splash water' : 'Tap the stone to splash water';
      if (phase === 'burr') return k ? 'Left, right: where to press. Space: stroke' : nicks.length && known.length ? 'Press on the chips, then the whole edge' : 'Press on the blade, move up and down';
      if (phase === 'feel') return `${k ? 'Press Space' : 'Tap'} ${side && job === 'grind' ? 'to finish' : 'to turn the knife'}`;
      if (phase === 'count') return sets[set]?.[2] ? (k ? 'Space: press. Space again: pull, edge first' : 'Hold to press, then pull towards you') : k ? 'Space: press. Space again: stroke' : 'Hold to press, then push away from you';
      return phase === 'test' ? (k ? 'Press Space to cut' : 'Swipe across the paper roll') : '';
    };

    st.onFrame = dt => {
      const c = st.c, b = box(); turn = Math.max(0, turn - dt * 3.4);
      if (phase === 'test') { drawTest(c); hud(c); return; }
      if (phase === 'swap' && st.t - shownAt > 0.9) { side = 0; go('count'); }
      // How fast the hand moves, in stone lengths a second.
      if (aim !== null && ky === null) ky = aim;
      if (sweep) { const y = aim, goal = sweep.to - offset(u)[1]; aim += Math.sign(goal - aim) * Math.min(Math.abs(goal - aim), dt * b.sh * Math.min(3.1, vmax * 0.8)); grind(aim - y); if (Math.abs(goal - aim) < 0.5 || phase !== 'burr') sweep = null; }
      if (ky === null) { u = N / 2; aim = b.y + b.sh * 0.5 - offset(u)[1]; ky = aim; }
      const was = ky; if (!flick) ky = mix(ky, aim, 1 - Math.exp(-dt * 34)); v = mix(v, Math.abs(ky - was) / b.sh / Math.max(dt, 0.008), 0.3); if (down || sweep) strokeT += dt;
      const busy = phase === 'burr' && (down || sweep) && v > 0.15;
      onScrape?.(busy ? clamp(v / 4, 0.12, 1) : flick ? 0.5 : 0, ground2, way);
      const err = Math.max(0, v / vmax - 1); angle = mix(angle, 15 + (busy ? err * 14 + Math.sin(st.t * 3) * 0.5 : 0), 0.2);
      if (holding) press = Math.min(1, press + dt * 0.78 * Math.max(0.8, Math.min(1.35, speed)));

      stone(c, b, ground2, wetness > 0 && ground2 !== 'strop' ? wet : null, slurry);
      let lift = 0, dx = 0, dy = 0;
      if (flick) {      // quick strokes, one after the other
        flick.t += dt / flick.len; const k = flick.t * flick.n, n = Math.floor(k), f = k - n; if (n !== flick.last && n < flick.n) { flick.last = n; onSound?.('stroke'); mark(0, N - 1, 0.35); }
        const d = flick.lead ? 1 : -1; dy = (f < 0.7 ? mix(-0.5, 0.5, f / 0.7) : mix(0.5, -0.5, (f - 0.7) / 0.3)) * d * b.sh * 0.5; lift = f < 0.7 ? 0 : 1; way = d; if (flick.t >= 1) after();
      }
      if (img && phase !== 'wet' && phase !== 'swap' && phase !== 'card' && phase !== 'over') knife(c, b, dx, dy, lift);
      if (phase === 'burr' || phase === 'feel') { edgeBar(c, b); gauge(c, b); }
      if (phase === 'count') pressure(c, b);
      if (phase === 'wet') { const t = st.t * 2 % 2; c.globalAlpha = Math.max(0, 1 - t) * 0.6; c.strokeStyle = '#dff4fa'; c.lineWidth = 3; c.beginPath(); c.arc(b.x, b.y + b.sh / 2, 20 + t * 40, 0, 7); c.stroke(); c.globalAlpha = 1; }
      if (phase === 'swap') { text(c, 'Wipe the blade, and on to the leather', st.w / 2, b.y + b.sh / 2, 20, '#ffe9a0'); }
      hud(c);
      if (phase === 'feel') banner(c, 'You feel the burr!', how(), b);
      if (phase === 'card') drawCard(c);
      probe(b);
    };

    function knife(c, b, dx, dy, lift) {
      const { W, H, A } = size(), m = (E.pts[0][0] + E.pts[N - 1][0]) / 2, k = turn > 0 ? Math.cos(turn * Math.PI) : 1;
      c.save(); c.translate(b.x + dx, ky + dy); c.scale((side ? -1 : 1) * (Math.abs(k) < 0.08 ? 0.08 : Math.abs(k)), 1); c.rotate(A);
      c.shadowColor = 'rgba(0,0,0,0.5)'; c.shadowBlur = 10 + lift * 12; c.shadowOffsetY = 6 + lift * 12; c.drawImage(img, -m * W, -H / 2 - lift * 6, W, H); c.shadowColor = 'transparent';
      // The bright line of the burr, and the chips that are left.
      if (phase === 'burr' || phase === 'feel') for (let i = 0; i < N; i++) { const [x, y] = local(i), g = got(side, i); c.fillStyle = g >= 1 ? '#fff2b0' : `rgba(255,255,255,${0.15 + g * 0.5})`; c.fillRect(x - W * 0.0165, y - 1.5, W * 0.033, 2 + g * 2.5); if (nicks.includes(i) && known.includes(i) && g < 1) { const r = 7 * (1 - g * 0.8); c.fillStyle = '#2a1c15'; c.beginPath(); c.moveTo(x - r, y + 3); c.lineTo(x, y - r * 1.2); c.lineTo(x + r, y + 3); c.fill(); c.strokeStyle = '#ff8a6a'; c.lineWidth = 2; c.beginPath(); c.arc(x, y - 1, 13 + Math.sin(st.t * 5) * 1.5, 0, 7); c.stroke(); } }
      if (!turn && (phase === 'burr' || phase === 'count')) { const [x, y] = local(u); fingers(c, x, y - 9, skin, phase === 'count' ? press : down || sweep ? 0.7 : 0.2); }
      c.restore();
    }
    /* The edge laid out flat: where the burr is, and where it is not yet. */
    function edgeBar(c, b) {
      const w = Math.min(st.w - 36, 320), x = st.w / 2 - w / 2, y = b.y + b.sh + 42; text(c, side ? 'Tip' : 'Heel', x + 16, y - 7, 13, '#e8dccb'); text(c, side ? 'Heel' : 'Tip', x + w - 16, y - 7, 13, '#e8dccb');
      c.fillStyle = 'rgba(0,0,0,0.45)'; round(c, x - 3, y - 2, w + 6, 16, 7); c.fill();
      for (let i = 0; i < N; i++) { const g = got(side, i), cw = w / N, X = x + (side ? N - 1 - i : i) * cw + 1; c.fillStyle = 'rgba(255,255,255,0.12)'; c.fillRect(X, y + 1, cw - 2, 10); c.fillStyle = g >= 1 ? '#ffe05a' : '#9fd8a0'; c.fillRect(X, y + 1 + 10 * (1 - g), cw - 2, 10 * g); if (nicks.includes(i) && known.includes(i) && g < 1) { c.fillStyle = '#ff8a6a'; c.fillRect(X, y + 1, cw - 2, 3); } }
      const ux = x + ((side ? N - 1 - u : u) + 0.5) * w / N; c.fillStyle = '#fff'; c.beginPath(); c.moveTo(ux, y - 3); c.lineTo(ux - 6, y - 12); c.lineTo(ux + 6, y - 12); c.fill();
    }
    /* Left: the rhythm. Right: the blade on the stone, seen from the end. */
    function gauge(c, b) {
      const gx = Math.min(st.w - 36, b.x + b.sw / 2 + 62), lx = Math.max(36, b.x - b.sw / 2 - 62), y = b.y + 40, bad = angle > 16.6;
      c.fillStyle = 'rgba(20,14,10,0.72)'; c.beginPath(); c.arc(gx, y, 33, 0, 7); c.fill(); c.strokeStyle = bad ? '#ff8a6a' : '#7ce07a'; c.lineWidth = 3; c.stroke();
      c.save(); c.translate(gx - 16, y + 8); c.fillStyle = STONE[ground][0]; c.fillRect(-7, 0, 46, 5); c.rotate(-angle * 1.25 * Math.PI / 180); c.fillStyle = '#e8eef2'; c.beginPath(); c.moveTo(0, 0); c.lineTo(36, -3.5); c.lineTo(36, 1.5); c.fill(); c.restore();
      text(c, `${Math.round(angle)}°`, gx, y + 28, 14, bad ? '#ffb8a0' : '#d8f4d0'); if (bad && busyWord()) text(c, 'Slower', gx, y + 54, 15, '#ffb8a0');
      c.fillStyle = 'rgba(20,14,10,0.72)'; c.beginPath(); c.arc(lx, y, 33, 0, 7); c.fill(); enso(c, lx, y, 20, flow, flow > 0.95); text(c, flow > 0.95 ? 'Flow!' : 'Rhythm', lx, y + 50, 13, flow > 0.95 ? '#ffe9a0' : '#e8dccb');
    }
    const busyWord = () => down || sweep;
    function pressure(c, b) {
      const x = Math.min(st.w - 40, b.x + b.sw / 2 + 52), h = b.sh * 0.72, y = b.y + b.sh * 0.14, [n, goal, lead] = sets[Math.min(set, sets.length - 1)], tp = tolP + 0.02;
      c.fillStyle = 'rgba(20,14,10,0.75)'; round(c, x - 14, y - 8, 28, h + 16, 14); c.fill(); c.fillStyle = 'rgba(124,224,122,0.85)'; round(c, x - 11, y + h * (1 - goal - tp), 22, h * tp * 2, 7); c.fill();
      c.fillStyle = '#fff6e0'; const p = flick ? press : press; round(c, x - 4, y + h * (1 - p), 8, h * p, 4); c.fill(); c.beginPath(); c.arc(x, y + h * (1 - p), 8, 0, 7); c.fill(); text(c, 'Press', x, y - 16, 13, '#e8dccb');
      const lx = Math.max(40, b.x - b.sw / 2 - 56); sets.forEach(([k], i) => { const now = i === set; text(c, String(k), lx, y + 20 + i * Math.min(44, h / sets.length), now ? 38 : 20, now ? '#ffe9a0' : i < set ? 'rgba(255,255,255,0.35)' : '#d8c8b4'); });
      if (!flick && !holding && !calm) { const t = st.t * 1.2 % 1, d = lead ? 1 : -1, ay = b.y + b.sh * (0.5 + d * (t - 0.5) * 0.4); c.globalAlpha = Math.sin(t * Math.PI) * 0.85; c.strokeStyle = '#fff'; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); c.moveTo(b.x - 15, ay - d * 13); c.lineTo(b.x, ay); c.lineTo(b.x + 15, ay - d * 13); c.stroke(); c.globalAlpha = 1; }
      if (flick) { text(c, `${Math.min(flick.n, Math.floor(flick.t * flick.n) + 1)}`, b.x, b.y + b.sh * 0.5, 52, '#fff'); }
    }
    function hud(c) {
      if (phase === 'card' || phase === 'over') return;
      const list = leather ? ['count'] : job === 'grind' ? ['wet', 'burr', 'turn'] : ['wet', 'burr', 'turn', 'count', ...(strop ? ['strop'] : []), 'test'], now = phase === 'count' ? (ground2 === 'strop' && !leather ? 'strop' : 'count') : phase === 'swap' ? 'strop' : phase === 'burr' || phase === 'feel' ? (side ? 'turn' : 'burr') : phase, k = list.indexOf(now);
      const title = now === 'strop' ? 'On the leather' : now === 'turn' && phase === 'burr' ? 'The other side' : TITLE[phase];
      if (phase !== 'test') { const g = c.createLinearGradient(0, 0, 0, 92); g.addColorStop(0, 'rgba(26,17,12,0.96)'); g.addColorStop(0.78, 'rgba(26,17,12,0.88)'); g.addColorStop(1, 'rgba(26,17,12,0)'); c.fillStyle = g; c.fillRect(0, 0, st.w, 92); }
      text(c, title, st.w / 2, 30, 23, '#fff3d8'); text(c, how(), st.w / 2, 53, 15, '#f0e2cc');
      if (list.length > 1) list.forEach((_, i) => { c.fillStyle = i < k ? '#ffe05a' : i === k ? '#ffffff' : 'rgba(255,255,255,0.28)'; c.beginPath(); c.arc(st.w / 2 + (i - (list.length - 1) / 2) * 17, 67, i === k ? 5 : 3.5, 0, 7); c.fill(); });
    }
    function banner(c, a, t, b) { const y = b.y + b.sh * 0.42; c.fillStyle = 'rgba(20,14,10,0.82)'; c.fillRect(0, y, st.w, 82); text(c, a, st.w / 2, y + 35, 25, '#ffe05a'); text(c, t, st.w / 2, y + 62, 17); }
    function drawCard(c) {
      const w = Math.min(st.w - 24, 340), rows = [['angle', 'Steady angle', 'Slow down a little: the angle slips when you rush.'], ['even', 'Even burr', 'Move along the edge. Do not stay in one place.'], ['light', 'Light hand', 'Less pressure for every count.']].filter(r => r[0] in card), h = 128 + rows.length * 42, x = st.w / 2 - w / 2, y = Math.max(8, st.h / 2 - h / 2), k = clamp((st.t - shownAt) * 2.2);
      c.fillStyle = `rgba(20,14,10,${0.6 * k})`; c.fillRect(0, 0, st.w, st.h); c.save(); c.globalAlpha = k; c.fillStyle = '#fbf6ea'; round(c, x, y, w, h, 12); c.fill();
      const put = (s, X, Y, size, col, al = 'left') => { c.textAlign = al; c.font = `${size}px DotGothic16, ui-monospace, monospace`; c.fillStyle = col; c.fillText(s, X, Y, w - 30); };
      put(card.q >= 0.9 ? 'Beautiful work' : card.q >= 0.65 ? 'Good work' : 'It is a start', x + 18, y + 36, 21, '#2b2430'); put(`${Math.round(card.q * 100)}%`, x + w - 18, y + 36, 22, '#a84a30', 'right');
      rows.forEach(([id, name], i) => { const Y = y + 66 + i * 42; put(name, x + 18, Y, 16, '#54463e'); put(`${Math.round(card[id] * 100)}%`, x + w - 18, Y, 16, '#54463e', 'right'); c.fillStyle = '#e4d8c4'; round(c, x + 18, Y + 8, w - 36, 8, 4); c.fill(); c.fillStyle = card[id] >= 0.9 ? '#d8a020' : card[id] >= 0.65 ? '#5a9a5a' : '#c8684a'; round(c, x + 18, Y + 8, Math.max(8, (w - 36) * card[id] * clamp((st.t - shownAt) * 1.6 - 0.2)), 8, 4); c.fill(); });
      const bad = rows.slice().sort((a, b) => card[a[0]] - card[b[0]])[0]; put(card[bad[0]] >= 0.9 ? 'Every part of it was right.' : bad[2], x + 18, y + h - 42, 14, '#6a5c58'); put(keys() ? 'Press Space to go on' : 'Tap to go on', st.w / 2, y + h - 16, 15, '#a84a30', 'center'); c.restore();
    }
    function drawTest(c) { paperRoll(c, st, roll, st.h * 0.16, st.h * 0.7, grit); if (img) cutKnife(c, st, img, E, roll); probe(box()); }
    const probe = b => { Craft.probe = { phase, side, b, u, need: Array.from({ length: N }, (_, i) => 1 - got(side, i)), x: i => b.x + offset(i)[0], press, goal: sets[Math.min(set, sets.length - 1)][1], lead: !!sets[Math.min(set, sets.length - 1)][2], flick: !!flick, vmax, flow, angle, card, raw, turn, strokes, cut: !!roll?.cut }; };

    return {
      result: new Promise(d => { done = r => { onScrape?.(0); d(r); }; }),
      press() {
        const b = box();
        if (phase === 'wet') { splash(b.x + (Math.random() - 0.5) * b.sw * 0.6, b.y + Math.random() * b.sh, 24); return; }
        if (phase === 'feel') return flip(); if (phase === 'card') return close(); if (phase === 'test') { if (!roll.cut) { roll.knife = [st.w * 0.8, st.h * 0.4]; slash([st.w * 0.2, st.h * 0.44], [st.w * 0.8, st.h * 0.38]); } return; }
        if (phase === 'count') { if (flick) return; if (!holding) { holding = true; press = 0; u = N / 2; aim = b.y + b.sh * 0.55 - offset(u)[1]; } else fire(); return; }
        if (phase === 'burr' && !sweep) { const y = aim + offset(u)[1]; sweep = { to: y > b.y + b.sh / 2 ? b.y + 8 : b.y + b.sh - 8 }; }
      },
      dir(d) { if (phase !== 'burr') return; const s = (d === 'left' ? -1 : d === 'right' ? 1 : 0) * (side ? -1 : 1); if (!s) return; const y = aim + offset(u)[1]; u = clamp(u + s * 1.5, 0, N - 1); aim = y - offset(u)[1]; }
    };
  }

  /* ---------- A paper roll that stands on the stone ---------- */
  function room(c, w, h) {
    let g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#6a4c34'); g.addColorStop(0.7, '#3c2a20'); g.addColorStop(1, '#241811'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    for (const [x, y, r, a] of [[0.14, 0.2, 60, 0.2], [0.85, 0.14, 84, 0.22], [0.72, 0.42, 40, 0.12], [0.24, 0.46, 50, 0.1]]) { g = c.createRadialGradient(w * x, h * y, 2, w * x, h * y, r); g.addColorStop(0, `rgba(255,206,140,${a * 1.6})`); g.addColorStop(1, 'rgba(255,206,140,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); }
    c.fillStyle = '#2b2b2e'; c.fillRect(0, h * 0.8, w, h * 0.2); c.fillStyle = 'rgba(255,255,255,0.06)'; c.fillRect(0, h * 0.8, w, 3);
  }
  function slab(c, x, y, w, grit) { const [top, low] = STONE[grit] || STONE[1000]; c.fillStyle = '#101112'; round(c, x - w * 0.56, y + 12, w * 1.12, 34, 6); c.fill(); c.fillStyle = low; c.fillRect(x - w / 2, y + 2, w, 22); c.fillStyle = top; c.beginPath(); c.moveTo(x - w / 2, y + 4); c.lineTo(x - w * 0.43, y - 12); c.lineTo(x + w * 0.43, y - 12); c.lineTo(x + w / 2, y + 4); c.fill(); }
  /* A piece of the roll between two lines: [height, slope] at the top and at the bottom. */
  function tube(c, x, w, t, b, seams = true) {
    const y = (l, e) => l[0] + l[1] * e * w / 2, g = c.createLinearGradient(x - w / 2, 0, x + w / 2, 0); g.addColorStop(0, '#cbbba4'); g.addColorStop(0.3, '#fffdf6'); g.addColorStop(0.65, '#f2e8d8'); g.addColorStop(1, '#b8a48c');
    c.fillStyle = g; c.beginPath(); c.moveTo(x - w / 2, y(t, -1)); c.lineTo(x + w / 2, y(t, 1)); c.lineTo(x + w / 2, y(b, 1)); c.quadraticCurveTo(x, b[0] + w * 0.16, x - w / 2, y(b, -1)); c.fill();
    if (seams) { c.strokeStyle = 'rgba(150,126,100,0.35)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x + w * 0.2, y(t, 0.4) + 3); c.lineTo(x + w * 0.2, y(b, 0.4) + 3); c.stroke(); }
    c.save(); c.translate(x, t[0]); c.rotate(Math.atan(t[1])); c.scale(1, 0.24); for (let i = 0; i < 4; i++) { c.fillStyle = i === 3 ? '#8a7660' : i % 2 ? '#e0d2bc' : '#fffaf0'; c.beginPath(); c.arc(0, 0, w / 2 * (1 - i * 0.22) / Math.cos(Math.atan(t[1])), 0, 7); c.fill(); } c.restore();
  }
  function paperRoll(c, st, r, top, low, grit) {
    const w = Math.min(st.w * 0.17, 76), x = st.w / 2; slab(c, x, low + 4, Math.min(st.w * 0.72, 330), grit);
    if (!r.cut) { tube(c, x, w, [top, 0], [low, 0]); return; }
    const k = r.cut, a = st.t - r.t, ok = k.q >= 0.62; tube(c, x, w, [k.y, k.k], [low, 0]);
    if (!ok) { c.strokeStyle = '#cbbba4'; c.lineWidth = 3; c.beginPath(); for (let i = 0; i <= 8; i++) c[i ? 'lineTo' : 'moveTo'](x - w / 2 + w * i / 8, k.y + k.k * (i / 4 - 1) * w / 2 + (i % 2 ? -9 : 4)); c.stroke(); }
    const t = Math.max(0, a - 0.14), slide = Math.min(1, t * 2.2), fall = Math.max(0, t - 0.3); c.save(); c.translate(x + k.d * (slide * w * (ok ? 0.5 : 0.24) + fall * 150), k.y + slide * 10 + fall * fall * 900); c.rotate(k.d * (slide * 0.16 + fall * 2.6)); c.translate(-x, -k.y); tube(c, x, w, [top, 0], [k.y - (ok ? 1 : 3), k.k]); c.restore();
  }
  function cutKnife(c, st, img, E, r) {
    const W = Math.min(st.w * 0.72, 380), H = W * img.height / img.width, p = r.knife || [st.w * 0.16, st.h * 0.4]; if (r.cut && st.t - r.t > 0.7) return;
    const w = Math.min(st.w * 0.17, 76), m = r.flip ? -1 : 1, far = W * 0.24 - w / 2; c.save(); c.translate(st.w / 2 + m * Math.min(far, m * (p[0] - st.w / 2)), p[1]); c.scale(m, 1); c.rotate(-0.1); c.shadowColor = 'rgba(0,0,0,0.5)'; c.shadowBlur = 12; c.shadowOffsetY = 8; c.drawImage(img, -W * 0.62, -H * 0.8, W, H); c.restore();
  }

  /* ---------- The fingernail check: a chip grips the nail ---------- */
  function feel(host, { img, nicks = [], skin = '#f0c8a0', calm, keys, onSound, onScrape }) {
    if (quick()) { Craft.found = nicks.slice(); return quick(); }
    const E = edgeOf(img), st = CutBoard.stage(host, { calm, back(c, w, h) { const g = c.createRadialGradient(w / 2, h * 0.45, 20, w / 2, h * 0.45, Math.max(w, h) * 0.7); g.addColorStop(0, '#3a2c22'); g.addColorStop(1, '#0f0b09'); c.fillStyle = g; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(190,130,70,0.08)'; for (let i = 0; i < 9; i++) c.fillRect((i * 131) % w, (i * 89) % h, 46, 34); } });
    let u = 0, far = 0, grip = 0, over = false, done, tried = new Set(); const found = [], box = () => { const W = Math.min(st.w * 0.92, 640) / (E.tip - E.heel), H = W * img.height / img.width; return { W, H, x: st.w / 2 - (E.heel + E.tip) / 2 * W, y: st.h * 0.44 - H * 0.55 }; };
    const at = i => { const b = box(), a = Math.floor(i), z = Math.min(N - 1, a + 1), k = i - a; return [b.x + mix(E.pts[a][0], E.pts[z][0], k) * b.W, b.y + mix(E.pts[a][1], E.pts[z][1], k) * b.H]; };
    const hit = i => { found.push(i); grip = 1; const [x, y] = at(i); st.say('It grips!', x, y + 74, '#ffb088', 24); onSound?.('nail'); buzz(35, calm); st.shake = 0.25; };
    const slide = (to, fast) => { if (over || grip > 0.35) return; to = clamp(to, 0, N - 1); const a = Math.min(u, to), b = Math.max(u, to); for (const i of nicks) if (!found.includes(i) && i >= a - 0.3 && i <= b + 0.3) { if (fast > 26) { tried.add(i); continue; } u = i; hit(i); return; } u = to; far = Math.max(far, u); if (far >= N - 1.3) { if (nicks.every(i => found.includes(i)) || st.t - (slide.end ??= st.t) > 0.1) stop(); } };
    const stop = () => { if (over) return; over = true; Craft.found = found.slice(); const all = nicks.every(i => found.includes(i)); st.say(!nicks.length ? 'A clean edge' : all ? `${found.length} chip${found.length > 1 ? 's' : ''} found` : 'Too quick: you missed one', st.w / 2, st.h * 0.24, all ? '#ffe05a' : '#ffd0c0', 27); onScrape?.(0); finish(st, done, nicks.length ? found.length / nicks.length : 1, 1300); };
    let lastX = 0, sp = 0;
    const cell = x => { const a = at(0)[0], b = at(N - 1)[0]; return (x - a) / (b - a) * (N - 1); };
    st.onMove = (a, b) => { const d = cell(b[0]) - cell(a[0]); sp = mix(sp, Math.abs(d) * 60, 0.15); lastX = b[0]; slide(Math.abs(cell(b[0]) - u) > 4 && u < 1 ? u : mix(u, cell(b[0]), 0.9), sp); onScrape?.(0.15, 8000, 1); };
    st.onDown = p => { lastX = p[0]; };
    st.onUp = () => onScrape?.(0);
    st.onFrame = dt => {
      const c = st.c, b = box(), [x, y] = at(u); grip = Math.max(0, grip - dt * 1.7); sp *= 0.9;
      c.save(); c.shadowColor = 'rgba(0,0,0,0.7)'; c.shadowBlur = 24; c.shadowOffsetY = 12; c.drawImage(img, b.x, b.y, b.W, b.H); c.restore();
      c.strokeStyle = 'rgba(255,255,255,0.7)'; c.lineWidth = 2; c.beginPath(); E.pts.forEach((_, i) => c[i ? 'lineTo' : 'moveTo'](...at(i))); c.stroke();
      for (const i of found) { const [X, Y] = at(i); c.fillStyle = '#120d0a'; c.beginPath(); c.moveTo(X - 7, Y + 3); c.lineTo(X, Y - 9); c.lineTo(X + 7, Y + 3); c.fill(); c.strokeStyle = '#ff8a6a'; c.lineWidth = 2.5; c.beginPath(); c.arc(X, Y, 15, 0, 7); c.stroke(); }
      const s = Math.min(1.25, st.w / 330), wob = grip > 0 ? Math.sin(st.t * 60) * 2 * grip : 0; c.save(); c.translate(x + wob, y + 2); c.scale(s, s); c.rotate(0.12); c.shadowColor = 'rgba(0,0,0,0.5)'; c.shadowBlur = 12; c.fillStyle = skin; round(c, -19, 6, 38, 900, 19); c.fill(); c.shadowColor = 'transparent'; c.fillStyle = shade(skin, 0.86); round(c, 9, 20, 9, 880, 5); c.fill(); c.fillStyle = grip > 0.2 ? '#fff' : '#fbe6dc'; round(c, -13, 1, 26, 34, 11); c.fill(); c.strokeStyle = shade(skin, 0.7); c.lineWidth = 1.5; c.stroke(); c.beginPath(); c.moveTo(-12, 76); c.quadraticCurveTo(0, 81, 12, 76); c.moveTo(-10, 83); c.quadraticCurveTo(0, 88, 10, 83); c.stroke(); c.restore();
      text(c, 'Feel first, then sharpen', st.w / 2, 32, 22, '#fff3d8'); text(c, keys() ? 'Hold the right arrow: slowly along the edge' : 'Slide slowly along the edge, heel to tip', st.w / 2, 56, 15, '#f0e2cc');
      Craft.probe = { phase: 'nail', x: at(u)[0], y, a: at(0)[0], z: at(N - 1)[0], u, grip, over, found };
    };
    return { press: () => slide(u + 1, 1), dir: d => { if (d === 'right') slide(u + 0.8, 1); if (d === 'left') slide(u - 0.8, 1); }, result: new Promise(d => { done = d; }) };
  }

  /* ---------- Paper Rolls: slice after slice, and the roll must stay standing ---------- */
  CutBoard.games.paper = (st, { score, round: show, done }) => {
    let n = 0, top, cuts, lean, sway, busy, slices, from = null, t0 = 0; const W = () => Math.min(st.w * 0.2, 88), low = () => st.h * 0.78, CUTS = 5;
    const next = () => { top = [st.h * 0.2, 0]; cuts = 0; lean = 0; sway = 0; busy = false; slices = []; show(n + 1, 3); };
    const over = () => { busy = true; n++; setTimeout(() => { if (st.live) { if (n < 3) next(); else done(); } }, 1250); };
    st.onDown = p => { from = p; t0 = st.t; };
    st.onMove = (a, b) => {
      const x = st.w / 2, w = W(); if (!from || busy) return;
      if ((from[0] - x) * (b[0] - x) >= 0 || Math.abs(b[0] - x) < w * 0.5 || Math.abs(from[0] - x) < w * 0.35) return;
      const d = Math.sign(b[0] - from[0]), k = (b[1] - from[1]) / (b[0] - from[0]), y = from[1] + k * (x - from[0]), fast = Math.abs(b[0] - from[0]) / Math.max(0.016, st.t - t0) / st.w; from = null;
      if (y < top[0] + 8) { st.say('Over the top. Lower!', x, 50, '#fff', 20); return; }
      if (y > low() - 14) { st.say('That is the stone. Higher!', x, 50, '#fff', 20); return; }
      const level = Math.max(0, 1 - Math.max(0, Math.abs(k) - 0.07) * 2.4), quickly = Math.min(1, fast / 2.2), calmly = 1 - Math.min(1, Math.abs(sway) * 5), q = level * 0.45 + quickly * 0.35 + calmly * 0.2;
      const room = (low() - y) / (low() - st.h * 0.2); slices.push({ t: st.t, a: top, b: [y, clamp(k, -0.6, 0.6)], d }); top = [y, clamp(k, -0.6, 0.6)]; cuts++; lean += (1 - q) * 0.9 + 0.05; sway = (0.06 + (1 - q) * 0.2) * d; slices.at(-1).vx = d * (130 + fast * 30);
      const pts = Math.round(20 * Math.min(1, q * 1.08)); st.juice(x, y, '#fffaf0', 10);
      if (lean > 1) { busy = true; score(0); st.say('It fell!', x, 52, '#ffb0a0', 32); st.fell = { t: st.t, d }; over(); return; }
      score(pts); st.say(q >= 0.9 ? `Perfect! +${pts}` : q > 0.65 ? `+${pts}` : level < 0.7 ? `Keep it level. +${pts}` : quickly < 0.6 ? `Quicker! +${pts}` : `Let it settle first. +${pts}`, x, 52, q >= 0.9 ? '#ffe05a' : '#fff', 25);
      if (cuts >= CUTS) { st.say('Still standing!', x, 88, '#b8f08a', 24); over(); } else if (room < 0.14) { st.say('No paper left', x, 88, '#fff', 20); over(); }
    };
    st.onUp = () => { from = null; };
    next(); st.fell = null;
    st.over = () => {
      const c = st.c, x = st.w / 2, w = W(); room(c, st.w, st.h); slab(c, x, low() + 4, Math.min(st.w * 0.7, 340), 1000); sway *= 0.972; const a = Math.sin(st.t * 9) * sway, f = st.fell && busy ? st.t - st.fell.t : 0;
      c.save(); c.translate(x, low()); c.rotate(a + (f ? st.fell.d * Math.min(1.5, f * f * 4) : 0)); c.translate(-x, -low()); tube(c, x, w, top, [low(), 0]); c.restore(); if (!busy) st.fell = null;
      for (const s of slices) { const t = st.t - s.t; if (t > 1.4) continue; c.save(); c.translate(x + s.vx * t, s.b[0] - 60 * t + 640 * t * t); c.rotate(s.d * t * 2.4); c.translate(-x, -s.b[0]); tube(c, x, w, s.a, s.b, false); c.restore(); }
      if (!busy) { text(c, `${CUTS - cuts} cut${CUTS - cuts === 1 ? '' : 's'} left`, x, st.h - 18, 17); }
      CutBoard.probe.paper = { top: top[0], low: low(), w, sway, busy, cuts };
    };
  };

  Object.assign(Craft, { hone, feel, edgeOf, found: [], last: null });
})();
