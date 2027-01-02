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
    // For the hand on the handle: the back of the blade at the heel, and how thick the handle is.
    const high = x => { for (let y = 0; y < h; y++) if (p[(y * w + Math.round(x)) * 4 + 3] > 120) return y; return 0; }, hx = Math.round(w * 0.2);
    return { pts, heel: heel / w, tip: tip / w, back: high(heel + 6) / h, grip: [high(hx) / h, (low(hx) ?? h * 0.5) / h] };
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
  /* Hands seen from above, painted once for each skin colour. All fingers point
     down in the painting. press: two fingers on the blade, the others lifted,
     the fingertips at (0, 0). point: one finger out. grip: the hand on the
     handle, with the heel of the blade at (0, 0), the first finger flat on the
     back of the knife and the thumb on the heel. under: the three fingers
     around the handle, drawn below the knife. */
  const hands = new Map(), HX = 110, HY = 640;
  function handArt(skin, white, pose = 'press') {
    const point = pose === 'point', key = skin + white + pose; if (hands.has(key)) return hands.get(key);
    const cv = document.createElement('canvas'); cv.width = 440; cv.height = 1340; const c = cv.getContext('2d'); c.scale(2, 2); c.translate(HX, HY); c.lineCap = c.lineJoin = 'round';
    const line = shade(skin, 0.42), dark = shade(skin, 0.76), lite = shade(skin, 1.1);
    // A finger as a chain of circles from knuckle to tip: [x, y, radius].
    const limb = (p, grow, col) => { c.fillStyle = col; for (let i = 0; i <= 60; i++) { const t = i / 60, k = t * (p.length - 1), a = Math.min(p.length - 2, Math.floor(k)), f = k - a, e = f * f * (3 - 2 * f); c.beginPath(); c.arc(mix(p[a][0], p[a + 1][0], f), mix(p[a][1], p[a + 1][1], f), mix(p[a][2], p[a + 1][2], e) + grow, 0, 7); c.fill(); } };
    const finger = (p, nail, joints = true) => {
      limb(p, 1.7, line); limb(p, 0, dark); limb(p.map(([x, y, q]) => [x - 1.6, y - 0.6, q - 1.7]), 0, skin); c.globalAlpha = 0.5; limb(p.map(([x, y, q]) => [x - q * 0.34, y, q * 0.3]), 0, lite); c.globalAlpha = 1;
      // The two joints.
      c.strokeStyle = dark; c.lineWidth = 1.3; if (joints) for (const k of [0.36, 0.7]) { const n = k * (p.length - 1), a = Math.floor(n), f = n - a, x = mix(p[a][0], p[a + 1][0], f), y = mix(p[a][1], p[a + 1][1], f), q = mix(p[a][2], p[a + 1][2], f); for (const d of k < 0.5 ? [-2.6, 0.4, 3.2] : [-1.4, 1.4]) { c.beginPath(); c.moveTo(x - q * 0.52, y + d); c.quadraticCurveTo(x, y + d - 2, x + q * 0.52, y + d); c.stroke(); } }
      if (nail) { const [x, y, q] = p[p.length - 1], w = q * 1.24, h = q * 1.5, Y = y - q * 0.72; c.fillStyle = white ? '#fff3ec' : mixHex(skin, '#ffd9cf', 0.62); c.strokeStyle = shade(skin, 0.66); c.lineWidth = 1; c.beginPath(); c.moveTo(x - w / 2, Y + h * 0.1); c.quadraticCurveTo(x, Y - h * 0.16, x + w / 2, Y + h * 0.1); c.lineTo(x + w * 0.46, Y + h * 0.78); c.quadraticCurveTo(x, Y + h * 1.14, x - w * 0.46, Y + h * 0.78); c.closePath(); c.fill(); c.stroke(); c.strokeStyle = 'rgba(255,255,255,0.75)'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(x - w * 0.22, Y + h * 0.24); c.lineTo(x - w * 0.2, Y + h * 0.62); c.stroke(); }
    };
    if (pose === 'under') {
      for (const y of [-92, -72, -52]) finger([[-6, y, 10.4], [12, y, 10.8], [20, y + 1, 9.6]], false, false); for (const y of [-88, -69, -50]) finger([[-10, y, 9.4], [-34, y, 9], [-39, y + 1, 8]], false, false);
      hands.set(key, cv); return cv;
    }
    // Rolled-up sleeve.
    const drawSleeve = () => { const g = c.createLinearGradient(-50, 0, 52, 0); g.addColorStop(0, '#3d5070'); g.addColorStop(0.5, '#2c3b56'); g.addColorStop(1, '#1b2639'); const sleeve = new Path2D('M-44,-250 C-20,-240 22,-240 46,-250 L60,-640 L-58,-640 Z'), cuff = new Path2D('M-47,-246 C-20,-234 24,-234 49,-246 L51,-274 C22,-262 -20,-262 -48,-274 Z'); c.strokeStyle = '#111927'; c.lineWidth = 3; c.stroke(sleeve); c.fillStyle = g; c.fill(sleeve); c.stroke(cuff); c.fillStyle = '#4a6088'; c.fill(cuff); };
    if (pose === 'grip') {
      const bent = f => { c.save(); c.translate(-13, -152); c.rotate(-0.42); c.translate(-2, 178); f(); c.restore(); }, arm = new Path2D('M-25,-170 C-29,-215 -35,-260 -37,-330 L39,-330 C37,-260 33,-215 29,-170 Z');
      const palm = new Path2D('M20,-84 C25,-108 22,-134 14,-156 C8,-172 -30,-172 -38,-152 C-46,-134 -50,-112 -47,-84 C-40,-66 -26,-72 -15,-76 C-4,-80 12,-70 20,-84 Z');
      // One outline around arm and palm, then the skin.
      c.strokeStyle = line; c.fillStyle = skin; c.lineWidth = 3.4; bent(() => c.stroke(arm)); c.stroke(palm); bent(() => c.fill(arm)); c.fill(palm);
      const soft = (x, y, q, k, a) => { const g = c.createRadialGradient(x, y, 1, x, y, q); g.addColorStop(0, shadeA(skin, k, a)); g.addColorStop(0.45, shadeA(skin, k, a * 0.8)); g.addColorStop(1, shadeA(skin, k, 0)); c.fillStyle = g; c.fillRect(x - q, y - q, q * 2, q * 2); };
      finger([[9, -96, 11.4], [8, -56, 10.4], [3, -16, 9.2], [1, 24, 8]], true);
      finger([[-31, -104, 15], [-33, -62, 12.8], [-26, -22, 11], [-19, 11, 9.4]], true);
      // Blend the roots of both fingers into the hand.
      c.save(); c.clip(palm); soft(8, -100, 25, 1, 1); soft(-31, -108, 30, 1, 1); soft(-10, -104, 24, 1, 1); soft(-12, -78, 15, 0.7, 0.5); soft(12, -94, 11, 1.12, 0.6); soft(30, -126, 30, 0.74, 0.4); soft(-44, -128, 22, 1.12, 0.5);
      c.strokeStyle = dark; c.globalAlpha = 0.24; c.lineWidth = 2.4; c.beginPath(); c.moveTo(7, -106); c.quadraticCurveTo(4, -128, -6, -150); c.moveTo(-28, -112); c.quadraticCurveTo(-28, -130, -21, -150); c.stroke(); c.restore();
      c.strokeStyle = line; c.lineWidth = 1.8; c.beginPath(); c.moveTo(20.5, -86); c.bezierCurveTo(25, -108, 22, -134, 15, -154); c.moveTo(-47, -88); c.bezierCurveTo(-50, -112, -46, -134, -39, -150); c.stroke();
      bent(drawSleeve); hands.set(key, cv); return cv;
    }
    // Forearm, then thumb, then fingers, then the back of the hand over their roots.
    const arm = new Path2D('M-25,-176 C-29,-215 -35,-260 -37,-330 L39,-330 C37,-260 33,-215 29,-176 Z'); c.fillStyle = skin; c.strokeStyle = line; c.lineWidth = 3.4; c.stroke(arm); c.fill(arm);
    let g = null;  c.save(); c.clip(arm); const ag = c.createLinearGradient(-34, 0, 38, 0); ag.addColorStop(0, 'rgba(255,255,255,0.14)'); ag.addColorStop(0.45, 'rgba(0,0,0,0)'); ag.addColorStop(1, 'rgba(60,20,10,0.24)'); c.fillStyle = ag; c.fillRect(-60, -340, 130, 160); c.restore();
    drawSleeve();
    finger(point ? [[-20, -150, 15], [-43, -116, 11.5], [-55, -84, 9.2], [-57, -62, 7.4]] : [[-20, -150, 15], [-47, -121, 11.8], [-66, -97, 9.6], [-77, -78, 7.8]], false);
    if (point) {      // only the first finger out, the others curled in
      finger([[39, -94, 9.8], [43, -78, 9.4], [42, -66, 8.6]], false); finger([[21, -98, 11.4], [24, -76, 11], [24, -60, 10]], false); finger([[-2, -102, 12], [0, -76, 11.6], [1, -57, 10.6]], false); finger([[-24, -98, 11.6], [-27, -62, 10], [-26, -26, 9], [-24, 2, 7.8]], true);
    } else {
      finger([[39, -92, 9.8], [55, -74, 8.6], [66, -62, 7.7], [72, -50, 6.8]], true);
      finger([[21, -98, 11.2], [33, -72, 9.9], [41, -54, 9], [45, -38, 7.9]], true);
      finger([[-24, -98, 11.4], [-22, -62, 10], [-20, -28, 9], [-17, 0, 7.8]], true);
      finger([[-2, -102, 11.8], [0, -62, 10.2], [1, -26, 9.2], [1, 2, 8]], true);
    }
    const back = new Path2D('M-36,-96 C-38,-112 -36,-134 -32,-150 C-29,-162 -26,-170 -25,-180 L29,-180 C33,-162 46,-132 49,-92 C47,-84 36,-82 33,-88 C30,-84 14,-82 10,-90 C6,-86 -10,-86 -14,-91 C-18,-86 -32,-86 -36,-96 Z');
    c.fillStyle = skin; c.fill(back); c.save(); c.clip(back);
    g = c.createLinearGradient(-38, 0, 50, 0); g.addColorStop(0, 'rgba(255,255,255,0.14)'); g.addColorStop(0.45, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(60,20,10,0.24)'); c.fillStyle = g; c.fillRect(-60, -190, 130, 120); c.restore(); c.save(); c.clip(back);
    // Tendons and knuckles.
    c.strokeStyle = dark; c.globalAlpha = 0.26; c.lineWidth = 2.4; for (const [a, b] of [[-24, -8], [-2, 0], [21, 8], [39, 14]]) { c.beginPath(); c.moveTo(a, -116); c.quadraticCurveTo((a + b) / 2 + 1, -136, b, -166); c.stroke(); }
    for (const [x, y, q] of [[-24, -99, 10], [-2, -103, 11], [21, -99, 10], [39, -94, 8]]) { c.save(); c.translate(x, y); c.scale(1, 0.8); let k = c.createRadialGradient(0, 4, 1, 0, 4, q * 1.15); k.addColorStop(0, shadeA(skin, 0.72, 0.42)); k.addColorStop(1, shadeA(skin, 0.72, 0)); c.fillStyle = k; c.fillRect(-20, -20, 40, 40); k = c.createRadialGradient(-1, -3, 0.5, -1, -3, q * 0.8); k.addColorStop(0, shadeA(skin, 1.16, 0.85)); k.addColorStop(1, shadeA(skin, 1.16, 0)); c.fillStyle = k; c.fillRect(-20, -20, 40, 40); c.restore(); }
    c.restore();
    c.strokeStyle = line; c.lineWidth = 1.8; c.beginPath(); c.moveTo(49, -92); c.bezierCurveTo(46, -132, 33, -162, 29, -180); c.moveTo(-36, -128); c.bezierCurveTo(-34, -146, -27, -164, -25, -180); c.stroke();
    hands.set(key, cv); return cv;
  }
  const shadeA = (hex, k, a) => shade(hex, k).replace('rgb(', 'rgba(').replace(')', `,${a})`);
  const mixHex = (a, b, k) => `rgb(${[1, 3, 5].map(i => Math.round(mix(parseInt(a.slice(i, i + 2), 16), parseInt(b.slice(i, i + 2), 16), k))).join(',')})`;
  /* Two fingers on the blade. The arm comes from you, from the other side than the handle. */
  function pressHand(c, x, y, skin, press, turned, size) {
    c.save(); c.translate(x, y); c.rotate(Math.PI - 0.38 - turned); c.scale(-0.96 * size, (0.96 - press * 0.02) * size); c.shadowColor = 'rgba(0,0,0,0.42)'; c.shadowBlur = 10; c.shadowOffsetX = 3; c.shadowOffsetY = 9 - press * 4; c.drawImage(handArt(skin, press > 0.5), -HX, -HY, 220, 670); c.restore();
  }
  /* The hand on the handle. x, y: the back of the blade at the heel. thick: the handle. */
  function gripHand(c, x, y, skin, thick, part, size = 1) {
    c.save(); c.translate(x, y); c.rotate(-Math.PI / 2); c.scale(size, size); c.translate(part === 'under' ? (28 - thick / size) * 0.5 : 0, 17);
    if (part !== 'under') { c.shadowColor = 'rgba(0,0,0,0.4)'; c.shadowBlur = 9; c.shadowOffsetX = 2; c.shadowOffsetY = 6; }
    c.drawImage(handArt(skin, false, part), -HX, -HY, 220, 670); c.restore();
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

    const go = p => { phase = p; st.words = []; shownAt = st.t; holding = false; press = 0; sweep = null; };
    const splash = (x, y, n = 7) => { const b = box(), X = (x - b.x) / b.sw * 200 + 100, Y = (y - b.y) / b.sh * 430; wc.fillStyle = 'rgba(8,26,24,0.2)'; for (let i = 0; i < n; i++) { const a = Math.random() * 7, r = Math.random() * 70; const wx = X + Math.cos(a) * r, wy = Y + Math.sin(a) * r, q = 30 + Math.random() * 46, g = wc.createRadialGradient(wx, wy, 1, wx, wy, q); g.addColorStop(0, 'rgba(8,26,24,0.2)'); g.addColorStop(0.55, 'rgba(8,26,24,0.13)'); g.addColorStop(1, 'rgba(8,26,24,0)'); wc.fillStyle = g; wc.beginPath(); wc.arc(wx, wy, q, 0, 7); wc.fill(); } wetness += n / 70; st.juice(x, y, '#cfeaf2', 6); onSound?.('water'); if (wetness >= 1 && phase === 'wet') { wc.fillStyle = 'rgba(8,26,24,0.22)'; wc.fillRect(0, 0, 200, 430); go('burr'); } };
    /* The dark film that steel leaves behind on the stone. */
    const mark = (i0, i1, a) => {
      const b = box(), rgb = leather ? '30,24,20' : '30,33,34';
      for (let n = 0; n < (i1 - i0 + 1) * 1.6; n++) { const [x, y] = at(clamp(i0 + Math.random() * (i1 - i0), 0, N - 1)), X = (x - b.x) / b.sw * 200 + 100 + (Math.random() - 0.5) * 9, Y = (y - b.y) / b.sh * 430; if (X < 0 || X > 200) continue; const l = 16 + Math.random() * 44, w = 2 + Math.random() * 11, Y2 = Y - way * l, g = sc.createLinearGradient(0, Y, 0, Y2); g.addColorStop(0, `rgba(${rgb},0)`); g.addColorStop(0.35, `rgba(${rgb},${(0.075 * a).toFixed(3)})`); g.addColorStop(1, `rgba(${rgb},0)`); sc.strokeStyle = g; sc.lineWidth = w; sc.beginPath(); sc.moveTo(X, Y); sc.lineTo(X + (Math.random() - 0.5) * 5, Y2); sc.stroke(); }
    };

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
    const makeRoll = () => cutter(st, img, E, { top: () => st.h * 0.19, low: () => st.h * 0.7, w: () => Math.min(st.w * 0.17, 76), ground: () => st.h * 0.9, sharp: total(), skin, onSound, done: () => { if (phase === 'test') end(); },
      say: q => { buzz(q >= 0.62 ? 15 : 40, calm); st.say(q >= 0.9 ? 'Like butter!' : q >= 0.62 ? 'Clean through!' : 'It got stuck', st.w / 2, 112, q >= 0.9 ? '#ffe05a' : q >= 0.62 ? '#ffffff' : '#ffd0c0', 28); } });

    st.onDown = p => {
      if (phase === 'wet') { splash(...p, 16); return; }
      if (phase === 'feel') { flip(); return; }
      if (phase === 'card') { close(); return; }
      if (phase === 'test') { roll.down(p); return; }
      down = true; moved = 0; way = 0; strokeLen = strokeGood = strokeT = 0;
      if (phase === 'burr') settle(...p);
      if (phase === 'count' && !flick) { holding = true; press = 0; const b = box(); u = N / 2; aim = clamp(p[1], b.y + b.sh * 0.35, b.y + b.sh * 0.8) - offset(u)[1]; }
    };
    st.onMove = (a, b) => {
      if (phase === 'wet') { if (Math.random() < 0.35) splash(...b, 5); return; }
      if (phase === 'test') { roll.move(a, b); return; }
      if (phase === 'burr' && down) { const y0 = aim; settle(...b); moved += Math.abs(b[1] - a[1]); grind(clamp(b[1], box().y, box().y + box().sh) - clamp(a[1], box().y, box().y + box().sh)); if (y0 === null) ky = aim; }
      if (phase === 'count' && holding) { moved += b[1] - a[1]; const lead = sets[set][2]; if ((lead ? moved : -moved) > 16) fire(); else if (Math.abs(moved) > 46) { moved = 0; st.say(lead ? 'Pull towards you' : 'Push away from you', box().x, box().y + 46, '#fff', 20); } }
    };
    st.onUp = () => { down = false; if (phase === 'count' && holding) { holding = false; press = 0; } };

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
      if (phase === 'test') { roll.step(dt); drawTest(c); hud(c); return; }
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
      const hs = clamp(b.sw / 172, 0.8, 1.12); c.save(); c.translate(b.x + dx, ky + dy); c.scale((side ? -1 : 1) * (Math.abs(k) < 0.08 ? 0.08 : Math.abs(k)), 1); c.rotate(A);
      c.shadowColor = 'rgba(0,0,0,0.5)'; c.shadowBlur = 10 + lift * 12; c.shadowOffsetY = 6 + lift * 12; const gx = (E.heel - m) * W, gy = (E.back - 0.5) * H - lift * 6, thick = (E.grip[1] - E.grip[0]) * H; gripHand(c, gx, gy, skin, thick, 'under', hs); c.drawImage(img, -m * W, -H / 2 - lift * 6, W, H); c.shadowColor = 'transparent'; gripHand(c, gx, gy, skin, thick, 'grip', hs);
      // The bright line of the burr, and the chips that are left.
      if (phase === 'burr' || phase === 'feel') for (let i = 0; i < N; i++) { const [x, y] = local(i), g = got(side, i); c.fillStyle = g >= 1 ? '#fff2b0' : `rgba(255,255,255,${0.15 + g * 0.5})`; c.fillRect(x - W * 0.0165, y - 1.5, W * 0.033, 2 + g * 2.5); if (nicks.includes(i) && known.includes(i) && g < 1) { const r = 7 * (1 - g * 0.8); c.fillStyle = '#2a1c15'; c.beginPath(); c.moveTo(x - r, y + 3); c.lineTo(x, y - r * 1.2); c.lineTo(x + r, y + 3); c.fill(); c.strokeStyle = '#ff8a6a'; c.lineWidth = 2; c.beginPath(); c.arc(x, y - 1, 13 + Math.sin(st.t * 5) * 1.5, 0, 7); c.stroke(); } }
      if (!turn && (phase === 'burr' || phase === 'count')) { const [x, y] = local(u); pressHand(c, x, y - 13, skin, phase === 'count' ? press : down || sweep ? 0.7 : 0.2, A, hs); }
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
    function drawTest(c) { slab(c, st.w / 2, st.h * 0.7 + 4, Math.min(st.w * 0.72, 330), grit); roll.draw(c); probe(box()); }
    const probe = b => { Craft.probe = { phase, side, b, u, need: Array.from({ length: N }, (_, i) => 1 - got(side, i)), x: i => b.x + offset(i)[0], press, goal: sets[Math.min(set, sets.length - 1)][1], lead: !!sets[Math.min(set, sets.length - 1)][2], flick: !!flick, vmax, flow, angle, card, raw, turn, strokes, cut: !!roll && roll.state !== 'ready', body: roll?.body }; };

    return {
      result: new Promise(d => { done = r => { onScrape?.(0); d(r); }; }),
      press() {
        const b = box();
        if (phase === 'wet') { splash(b.x + (Math.random() - 0.5) * b.sw * 0.6, b.y + Math.random() * b.sh, 24); return; }
        if (phase === 'feel') return flip(); if (phase === 'card') return close(); if (phase === 'test') { roll.auto(); return; }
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
  /* The end of a roll: paper wound round and round, with a hollow middle. */
  function rollEnd(c, x, y, w, flat, tilt) {
    const R = w / 2; c.save(); c.translate(x, y); c.rotate(Math.atan(tilt)); c.scale(1 / Math.cos(Math.atan(tilt)), flat);
    let g = c.createLinearGradient(-R, 0, R, 0); g.addColorStop(0, '#e9ddca'); g.addColorStop(0.4, '#fffdf7'); g.addColorStop(1, '#d6c7b0'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, R, 0, 7); c.fill();
    c.strokeStyle = 'rgba(132,108,82,0.55)'; c.lineWidth = Math.max(0.8, R * 0.03); c.beginPath(); for (let a = 0; a < 6.283 * 6; a += 0.16) { const q = R * (0.97 - a / 37.7 * 0.7); c[a ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); } c.stroke();
    g = c.createRadialGradient(0, -R * 0.06, 1, 0, 0, R * 0.28); g.addColorStop(0, '#3a2a1e'); g.addColorStop(1, '#7a6450'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, R * 0.25, 0, 7); c.fill(); c.restore();
  }
  /* A piece of the roll between two lines: [height, slope] at the top and at the
     bottom. end: which end you can see (1 top, -1 bottom), and how much of it. */
  function tube(c, x, w, t, b, end = 1, flat = 0.24) {
    const y = (l, e) => l[0] + l[1] * e * w / 2, bow = w * 0.13 * (end > 0 ? 1 : -1), g = c.createLinearGradient(x - w / 2, 0, x + w / 2, 0);
    [[0, '#a8957c'], [0.08, '#cdbda5'], [0.3, '#fffdf7'], [0.46, '#fbf5ea'], [0.74, '#dccdb7'], [0.93, '#a8937a'], [1, '#bba78e']].forEach(q => g.addColorStop(...q));
    c.fillStyle = g; c.beginPath(); c.moveTo(x - w / 2, y(t, -1)); if (end > 0) c.lineTo(x + w / 2, y(t, 1)); else c.quadraticCurveTo(x, t[0] + bow * 2, x + w / 2, y(t, 1)); c.lineTo(x + w / 2, y(b, 1)); if (end > 0) c.quadraticCurveTo(x, b[0] + bow * 2, x - w / 2, y(b, -1)); else c.lineTo(x - w / 2, y(b, -1)); c.closePath(); c.fill();
    c.save(); c.clip(); c.strokeStyle = 'rgba(120,96,70,0.10)'; c.lineWidth = 1; for (let q = Math.ceil((t[0] - 40) / 7) * 7; q < b[0] + 40; q += 7) { c.beginPath(); c.moveTo(x - w / 2, q); c.quadraticCurveTo(x, q + bow * 2, x + w / 2, q); c.stroke(); }
    // The loose edge of the outer sheet.
    c.fillStyle = 'rgba(96,74,52,0.28)'; c.fillRect(x + w * 0.17, t[0] - 60, w * 0.05, b[0] - t[0] + 120); c.fillStyle = 'rgba(255,255,255,0.75)'; c.fillRect(x + w * 0.155, t[0] - 60, 1.6, b[0] - t[0] + 120); c.restore();
    const e = end > 0 ? t : b; rollEnd(c, x, e[0], w, flat, e[1]);
  }

  /* ---------- A piece of paper roll with weight ----------
     It stands, slides down the cut, tips over the edge, falls, and lands. */
  function piece(x, w, t, b, g) { const h = b[0] - t[0]; return { x, y: (t[0] + b[0]) / 2, a: 0, vx: 0, vy: 0, va: 0, w, h, tk: t[1], bk: b[1], g, way: 'stay', mid: x, room: Math.max(40, x - h * 0.5 - 6), wait: 0.16, v: 0, off: 0, hits: 0, still: 0 }; }
  function tipOver(p, px, py, va) { p.way = 'tip'; p.px = px; p.py = py; p.va = va; }
  function fly(p) { const rx = p.x - p.px, ry = p.y - p.py; p.vx = -p.va * ry; p.vy = p.va * rx; p.way = 'free'; }
  function movePiece(p, dt, ground, onHit) {
    for (let n = 0; n < 5; n++) {
      const d = dt / 5, I = (p.w ** 2 + p.h ** 2) / 12;
      if (p.way === 'stay') { if ((p.wait -= d) <= 0) p.way = p.dir ? 'slide' : 'rest'; }
      else if (p.way === 'slide') {
        const slope = Math.max(0.1, p.bk * p.dir); p.v += p.g * slope / Math.hypot(1, slope) * 0.75 * d; const q = (p.v + 18) * d; p.off += q; p.x += q * p.dir; p.y += q * p.bk * p.dir; p.a += p.dir * 0.05 * d;
        if (p.off > p.w * 0.52) { const ex = p.x0 + p.dir * p.w / 2; tipOver(p, ex, p.y0 + p.bk * p.dir * p.w / 2, p.dir * 0.5); p.slip = p.v; }
      } else if (p.way === 'tip') {
        const rx = p.x - p.px, ry = p.y - p.py; p.va += p.g * rx / (I + rx * rx + ry * ry) * d; const c = Math.cos(p.va * d), s = Math.sin(p.va * d), k = (p.slip || 0) * d * 0.5;
        p.x = p.px + rx * c - ry * s + p.dir * k; p.y = p.py + rx * s + ry * c; p.a += p.va * d; if (Math.abs(p.a) > (p.whole ? 1.1 : 0.72)) fly(p);
      } else if (p.way === 'free') {
        p.vy += p.g * d; p.va *= 1 - 0.25 * d; p.vx *= 1 - (Math.abs(p.x - p.mid) > p.room && p.vx * (p.x - p.mid) > 0 ? 14 : 0.3) * d; p.x += p.vx * d; p.y += p.vy * d; p.a += p.va * d;
        // Corners against the table.
        const c = Math.cos(p.a), s = Math.sin(p.a); let deep = 0, touch = 0;
        for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
          const rx = u * p.w / 2 * c - v * p.h / 2 * s, ry = u * p.w / 2 * s + v * p.h / 2 * c, over = p.y + ry - ground; if (over <= 0) continue; deep = Math.max(deep, over); touch++;
          const vy = p.vy + p.va * rx, vx = p.vx - p.va * ry; if (vy <= 0) continue;
          const j = vy * (vy > 90 ? 1.24 : 1) / (1 + rx * rx / I); p.vy -= j; p.va -= j * rx / I; if (vy > 120 && st0(p)) onHit?.(Math.min(1, vy / 900));
          const f = Math.max(-0.45 * j, Math.min(0.45 * j, vx / (1 + ry * ry / I))); p.vx -= f; p.va += f * ry / I;
        }
        p.y -= deep; if (touch && Math.abs(p.vy) < 30 && Math.abs(p.va) < 0.5) { p.vx *= 1 - 5 * d; p.va *= 1 - 6 * d; if (Math.hypot(p.vx, p.vy) < 24 && (p.still += d) > 0.12 && touch > 1) p.way = 'rest'; }
      }
    }
  }
  const st0 = p => { const now = performance.now(); if (now - (p.hit || 0) < 130) return false; p.hit = now; p.hits++; return true; };
  function drawPiece(c, p, ground) {
    if (p.way === 'free' || (p.way === 'rest' && p.hits)) { const k = clamp(1 - (ground - p.y) / 260), wide = Math.abs(Math.cos(p.a)) * p.w / 2 + Math.abs(Math.sin(p.a)) * p.h / 2; c.fillStyle = `rgba(0,0,0,${0.42 * k})`; c.beginPath(); c.ellipse(p.x, ground + 3, wide * (1.25 - k * 0.2), 7, 0, 0, 7); c.fill(); }
    const up = Math.cos(p.a); c.save(); c.translate(p.x, p.y); c.rotate(p.a); tube(c, 0, p.w, [-p.h / 2, p.tk], [p.h / 2, p.bk], up >= -0.05 ? 1 : -1, 0.1 + 0.16 * Math.abs(up));
    if (p.mark) { const m = p.mark; c.strokeStyle = 'rgba(70,50,34,0.85)'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(-m.dir * p.w / 2, m.y - m.k * m.dir * p.w / 2); for (let i = 1; i <= 6; i++) { const q = -m.dir * p.w / 2 + m.dir * m.len * i / 6; c.lineTo(q, m.y + m.k * q + (i % 2 ? -3 : 3)); } c.stroke(); }
    c.restore();
  }

  /* The blade seen almost edge-on, with its tip at x, y. */
  function thinBlade(c, img, E, x, y, dir, k, W, skin) { const H = W * img.height / img.width; c.save(); c.translate(x, y); c.scale(dir, 1); c.rotate(Math.atan(k * dir)); c.shadowColor = 'rgba(0,0,0,0.45)'; c.shadowBlur = 12; c.shadowOffsetY = 12; const gx = (E.heel - E.tip) * W, gy = (E.back - E.pts[N - 1][1]) * H * 0.56, thick = (E.grip[1] - E.grip[0]) * H * 0.7; if (skin) gripHand(c, gx, gy, skin, thick, 'under', 0.9); c.save(); c.scale(1, 0.56); c.drawImage(img, -E.tip * W, -E.pts[N - 1][1] * H, W, H); c.restore(); if (skin) gripHand(c, gx, gy, skin, thick, 'grip', 0.9); c.restore(); }
  /* Steel seen through the thin gap it has made in the paper. */
  function gap(c, x0, x1, line, steel) { const y = x => line[0] + line[1] * (x - line[2]); c.lineCap = 'butt'; c.strokeStyle = 'rgba(64,46,32,0.9)'; c.lineWidth = steel ? 4.4 : 1.8; c.beginPath(); c.moveTo(x0, y(x0)); c.lineTo(x1, y(x1)); c.stroke(); if (steel) { c.strokeStyle = '#eef4f8'; c.lineWidth = 2; c.beginPath(); c.moveTo(x0, y(x0) - 0.4); c.lineTo(x1, y(x1) - 0.4); c.stroke(); } }

  /* One roll and one knife. The tip follows the hand into the paper. */
  function cutter(st, img, E, { top, low, w, ground, sharp, skin, onSound, done, say }) {
    const X = () => st.w / 2, W = () => Math.min(st.w * 0.86, 440), rest = () => w() / 2 + 40, G = () => 2100 * Math.max(0.6, st.h / 600);
    const o = { state: 'ready', dir: 1, tip: null, k: 0, line: null, body: null, t: 0, drive: false, good: sharp >= 0.62 }; let sum = 0, slow = 0, sent = false, lift = 0;
    const far = () => Math.min(W() * (E.tip - E.heel) - w() / 2 - 8, w() / 2 + 130), side = () => o.dir * (o.tip[0] - X());
    const advance = (dx, y) => {
      if (o.state === 'ready') {
        o.tip[0] = X() + o.dir * Math.max(-rest() - 50, side() + dx * o.dir); if (y !== null) o.tip[1] = mix(o.tip[1], clamp(y, top() + 46, low() - 44), 0.6);
        if (side() > -w() / 2) { const k = clamp(o.k, -0.5, 0.5); o.line = [clamp(o.tip[1] + k * o.dir * w() / 2, top() + 44, low() - 40), Math.abs(k) < 0.05 ? 0.05 * o.dir : k, X()]; o.state = 'in'; o.t = st.t; onSound?.('into'); }
      } else if (o.state === 'in') {
        // Paper holds back a little, and a poor edge stops halfway.
        o.tip[0] += Math.max(0, dx * o.dir) * o.dir * (o.good ? 0.5 + sharp * 0.35 : 0.3); if (Math.random() < 0.3) st.juice(X() - o.dir * w() / 2, o.line[0] - o.line[1] * o.dir * w() / 2, '#fffaf0', 1);
        if (!o.good && side() > -w() * 0.06) { o.state = 'stuck'; o.t = st.t; say(sharp); onSound?.('tear'); const p = o.body = piece(X(), w(), [top(), 0], [low(), 0], G()); p.dir = o.dir; p.whole = true; p.mark = { y: o.line[0] - p.y, k: o.line[1], dir: o.dir, len: w() * 0.5 }; tipOver(p, X() + o.dir * w() / 2, low(), o.dir * 0.9); p.x += 0; }
        else if (side() > w() / 2 + 3) {
          o.state = 'through'; o.t = st.t; slow = 0.3; say(sharp); onSound?.('paper'); const p = o.body = piece(X(), w(), [top(), 0], [o.line[0] - 1.5, o.line[1]], G()); p.dir = Math.sign(o.line[1]) || o.dir; p.x0 = X(); p.y0 = o.line[0]; st.juice(X() + o.dir * w() / 2, o.line[0], '#fffaf0', 6);
        }
      }
    };
    o.down = () => { sum = 0; };
    o.move = (a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1]; if (o.drive) return; sum += dx; if (o.state === 'ready') { if (Math.sign(sum) !== o.dir && Math.abs(sum) > 12) { o.dir = Math.sign(sum); o.tip[0] = X() - o.dir * rest(); o.k = 0; } if (Math.abs(dx) > 1) o.k = mix(o.k, clamp(dy / Math.abs(dx) * Math.sign(dx), -0.7, 0.7), 0.35); } if (dx * o.dir > 0 || o.state === 'ready') advance(dx, b[1]); };
    o.auto = () => { if (o.state === 'ready') { o.drive = true; o.k = 0.22; } };
    o.step = dt => {
      if (!o.tip) o.tip = [X() - rest(), mix(top(), low(), 0.42)];
      if (o.drive && (o.state === 'ready' || o.state === 'in')) advance(o.dir * 620 * dt, null);
      if (slow > 0) slow -= dt; const d = dt * (slow > 0 ? 0.45 : 1);
      if (o.state === 'through') { const t = st.t - o.t, goal = t < 0.17 ? far() : -rest() - W(); o.tip[0] = X() + o.dir * mix(side(), goal, 1 - Math.exp(-dt * (t < 0.17 ? 16 : 7))); lift = Math.max(0, t - 0.17); }
      if (o.state === 'stuck') { const t = st.t - o.t; if (t > 0.22) o.tip[0] = X() + o.dir * mix(side(), -rest() - W(), 1 - Math.exp(-dt * 5)); }
      if (o.body) { movePiece(o.body, d, ground(), v => onSound?.(v > 0.25 ? 'drop' : 'scrub')); if (!sent && ((o.body.way === 'rest' && st.t - o.t > 1.1) || st.t - o.t > 3.4)) { sent = true; setTimeout(() => { if (st.live) done(); }, 420); } }
    };
    o.draw = c => {
      if (!o.tip) return; const x = X(), q = w(), L = o.line, y = o.state === 'ready' ? o.tip[1] : L[0] + L[1] * (o.tip[0] - x);
      c.fillStyle = 'rgba(0,0,0,0.28)'; c.beginPath(); c.ellipse(x + 8, low() + 3, q * 0.66, 7, 0, 0, 7); if (o.state !== 'stuck') c.fill();
      if (img) thinBlade(c, img, E, o.tip[0], y, o.dir, o.state === 'ready' ? o.k * 0.8 : L[1], W(), skin);
      if (o.state === 'ready') { tube(c, x, q, [top(), 0], [low(), 0]); if (!sum) { const t = st.t * 0.9 % 1; c.globalAlpha = Math.sin(t * Math.PI) * 0.8; c.strokeStyle = '#fff'; c.lineWidth = 5; c.lineCap = 'round'; const ax = x - q * 0.9 + t * q * 2.2, ay = y + 62; c.beginPath(); c.moveTo(ax - 12, ay - 13); c.lineTo(ax, ay); c.lineTo(ax - 12, ay + 13); c.stroke(); c.globalAlpha = 1; } return; }
      if (o.state === 'stuck') { drawPiece(c, o.body, ground()); return; }
      const inside = o.state === 'in'; tube(c, x, q, [L[0] + (inside ? 1 : 0), L[1]], [low(), 0]);
      if (inside) { tube(c, x, q, [top() - 1.5, 0], [L[0] - 0.5, L[1]]); const a = x - o.dir * q / 2; gap(c, a, clamp(o.tip[0], x - q / 2, x + q / 2), L, true); return; }
      drawPiece(c, o.body, ground()); const back = side(); if (o.body.way === 'stay' || o.body.off < 3) gap(c, x - q / 2, x + q / 2, L, back > q / 2); 
    };
    return o;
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
      const s = Math.min(1.25, st.w / 330), wob = grip > 0 ? Math.sin(st.t * 60) * 2 * grip : 0; c.save(); c.translate(x + wob, y + 2); c.scale(s, s); c.rotate(0.12); c.shadowColor = 'rgba(0,0,0,0.5)'; c.shadowBlur = 12; c.rotate(Math.PI); c.scale(1.45, 1.45); c.drawImage(handArt(skin, grip > 0.2, 'point'), 24 - HX, -11 - HY, 220, 670); c.restore();
      text(c, 'Feel first, then sharpen', st.w / 2, 32, 22, '#fff3d8'); text(c, keys() ? 'Hold the right arrow: slowly along the edge' : 'Slide slowly along the edge, heel to tip', st.w / 2, 56, 15, '#f0e2cc');
      Craft.probe = { phase: 'nail', x: at(u)[0], y, a: at(0)[0], z: at(N - 1)[0], u, grip, over, found };
    };
    return { press: () => slide(u + 1, 1), dir: d => { if (d === 'right') slide(u + 0.8, 1); if (d === 'left') slide(u - 0.8, 1); }, result: new Promise(d => { done = d; }) };
  }

  /* ---------- Paper Rolls: slice after slice, and the roll must stay standing ---------- */
  CutBoard.games.paper = (st, { score, round: show, done, img = null, skin, onSound }) => {
    let n = 0, top, cuts, lean, sway, busy, slices = [], from = null, t0 = 0, knife = null; const E = img && edgeOf(img), ground = () => st.h * 0.93, grav = () => 2100 * Math.max(0.6, st.h / 600); const W = () => Math.min(st.w * 0.2, 88), low = () => st.h * 0.78, CUTS = 5;
    const next = () => { top = [st.h * 0.2, 0]; cuts = 0; lean = 0; sway = 0; busy = false; slices = slices.filter(p => !p.whole).slice(-7); show(n + 1, 3); };
    const over = () => { busy = true; n++; setTimeout(() => { if (st.live) { if (n < 3) next(); else done(); } }, 1250); };
    st.onDown = p => { from = p; t0 = st.t; };
    st.onMove = (a, b) => {
      const x = st.w / 2, w = W(); if (!from || busy) return;
      if ((from[0] - x) * (b[0] - x) >= 0 || Math.abs(b[0] - x) < w * 0.5 || Math.abs(from[0] - x) < w * 0.35) return;
      const d = Math.sign(b[0] - from[0]), k = (b[1] - from[1]) / (b[0] - from[0]), y = from[1] + k * (x - from[0]), fast = Math.abs(b[0] - from[0]) / Math.max(0.016, st.t - t0) / st.w; from = null;
      if (y < top[0] + 8) { st.say('Over the top. Lower!', x, 50, '#fff', 20); return; }
      if (y > low() - 14) { st.say('That is the stone. Higher!', x, 50, '#fff', 20); return; }
      const level = Math.max(0, 1 - Math.max(0, Math.abs(k) - 0.07) * 2.4), quickly = Math.min(1, fast / 2.2), calmly = 1 - Math.min(1, Math.abs(sway) * 5), q = level * 0.45 + quickly * 0.35 + calmly * 0.2;
      const room = (low() - y) / (low() - st.h * 0.2); const line = [y, clamp(k, -0.6, 0.6)], bit = piece(x, w, top, line, grav()); bit.way = 'free'; bit.vx = d * (70 + fast * 26); bit.vy = -70 - Math.random() * 60; bit.va = d * (1.4 + Math.random() * 1.6); bit.wait = 0.07; slices.push(bit); if (slices.length > 9) slices.shift(); knife = { t: st.t, d, line }; top = line; cuts++; lean += (1 - q) * 0.9 + 0.05; sway = (0.06 + (1 - q) * 0.2) * d;
      const pts = Math.round(20 * Math.min(1, q * 1.08)); st.juice(x, y, '#fffaf0', 10);
      if (lean > 1) { busy = true; score(0); st.say('It fell!', x, 52, '#ffb0a0', 32); const p = piece(x, w, top, [low(), 0], grav()); p.dir = d; p.whole = true; tipOver(p, x + d * w / 2, low(), d * 1.1); slices.push(p); st.fell = true; over(); return; }
      score(pts); st.say(q >= 0.9 ? `Perfect! +${pts}` : q > 0.65 ? `+${pts}` : level < 0.7 ? `Keep it level. +${pts}` : quickly < 0.6 ? `Quicker! +${pts}` : `Let it settle first. +${pts}`, x, 52, q >= 0.9 ? '#ffe05a' : '#fff', 25);
      if (cuts >= CUTS) { st.say('Still standing!', x, 88, '#b8f08a', 24); over(); } else if (room < 0.14) { st.say('No paper left', x, 88, '#fff', 20); over(); }
    };
    st.onUp = () => { from = null; };
    next(); st.fell = false; let before = st.t;
    st.over = () => {
      const c = st.c, x = st.w / 2, w = W(), dt = Math.min(0.05, st.t - before); before = st.t; room(c, st.w, st.h); slab(c, x, low() + 4, Math.min(st.w * 0.7, 340), 1000); sway *= 0.972; const a = Math.sin(st.t * 9) * sway; if (!busy) st.fell = false;
      if (knife && st.t - knife.t < 0.3 && E) { const k = (st.t - knife.t) / 0.3, W1 = Math.min(st.w * 0.86, 440), at = k < 0.45 ? mix(-w / 2, W1 * 0.5, k / 0.45) : mix(W1 * 0.5, -w / 2 - W1, (k - 0.45) / 0.55); thinBlade(c, img, E, x + knife.d * at, knife.line[0] + knife.line[1] * knife.d * at, knife.d, knife.line[1], W1, skin); }
      if (!st.fell) { c.save(); c.translate(x, low()); c.rotate(a); c.translate(-x, -low()); tube(c, x, w, top, [low(), 0]); c.restore(); }
      for (const p of slices) { movePiece(p, dt, ground(), v => v > 0.25 && onSound?.('drop')); drawPiece(c, p, ground()); }
      if (!busy) { text(c, `${CUTS - cuts} cut${CUTS - cuts === 1 ? '' : 's'} left`, x, low() + 62, 17); }
      CutBoard.probe.paper = { top: top[0], low: low(), w, sway, busy, cuts };
    };
  };

  Object.assign(Craft, { hone, feel, edgeOf, parts: { handArt, cutter, room, slab }, found: [], last: null });
})();
