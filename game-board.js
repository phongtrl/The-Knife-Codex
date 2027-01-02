/* The Knife Journey: the cutting board. You slice food with a finger, the mouse
   or the keyboard, and the minigames are played here too. Used by game.js. */
const CutBoard = (() => {
  'use strict';
  const FW = 300, FH = 200;      // every food is drawn in this box, around its middle

  /* ---------- Smooth food drawings ---------- */
  const FLESH = { potato: '#f6e3a8', herb: '#a8d890', cabbage: '#eef6d4', eggplant: '#f2ecd0', onion: '#fbf3e4', leek: '#f4f8e0', daikon: '#ffffff', squash: '#f7a830', tomato: '#ffb09a', fish: '#f8d6cc', salmon: '#ffc4a0', tuna: '#e8707c', eel: '#f0e4dc', crab: '#fff0e6', chicken: '#fbe6d4', steak: '#ee8a86', ribs: '#e08a78', bread: '#fbe8c0', roast: '#e8a08c', noodle: '#f2e4c4', cheese: '#fff0a8' };
  const draw = (c => ({
    /* shape helpers */
    path(p, fill, stroke, w = 4) { const q = new Path2D(p); if (fill) { c.fillStyle = fill; c.fill(q); } if (stroke) { c.strokeStyle = stroke; c.lineWidth = w; c.stroke(q); } },
    oval(x, y, rx, ry, fill, a = 0) { c.beginPath(); c.ellipse(x, y, rx, ry, a, 0, 7); c.fillStyle = fill; c.fill(); },
    down(y0, y1, ...cols) { const g = c.createLinearGradient(0, y0, 0, y1); cols.forEach((k, i) => g.addColorStop(i / (cols.length - 1), k)); return g; },
    across(x0, x1, ...cols) { const g = c.createLinearGradient(x0, 0, x1, 0); cols.forEach((k, i) => g.addColorStop(i / (cols.length - 1), k)); return g; },
    ball(x, y, r, ...cols) { const g = c.createRadialGradient(x - r * 0.35, y - r * 0.45, r * 0.1, x, y, r * 1.1); cols.forEach((k, i) => g.addColorStop(i / (cols.length - 1), k)); return g; }
  }));
  const ART = {
    potato(d) { d.path('M-98,6 C-104,-44 -50,-66 4,-60 C66,-56 106,-34 100,14 C96,58 42,68 -10,64 C-60,62 -94,46 -98,6Z', d.ball(0, 0, 105, '#ecc98a', '#cf9f5c', '#a87838')); [[-50, -14], [18, 26], [56, -18], [-16, 40], [-4, -36]].forEach(([x, y]) => d.oval(x, y, 6, 3, 'rgba(110,72,30,0.55)', 0.4)); },
    herb(d) { d.path('M0,80 C-4,40 2,0 0,-30', null, '#4f8a3c', 7); [[-44, 24, -0.5], [46, 14, 0.5], [-50, -28, -0.3], [52, -34, 0.35], [0, -50, 0]].forEach(([x, y, a], i) => { d.oval(x, y, 47, 30, d.ball(x, y, 46, '#8fd070', '#57a544', '#37802f'), a + (i < 4 ? 0 : 1.57)); d.path(`M${x - 36 * Math.cos(a)},${y - 36 * Math.sin(a)} L${x + 36 * Math.cos(a)},${y + 36 * Math.sin(a)}`, null, 'rgba(225,250,200,0.6)', 2.5); }); },
    cabbage(d) { d.oval(0, 0, 94, 86, d.ball(0, 0, 94, '#d8f0b0', '#96cc70', '#5c9c48')); ['M-92,10 C-60,-40 -20,-60 30,-82', 'M90,0 C60,30 20,20 -10,84', 'M-60,62 C-40,20 10,-6 84,-34'].forEach(p => d.path(p, null, 'rgba(238,252,214,0.85)', 5)); ['M-40,-10 L-66,-36', 'M-10,-38 L-30,-66', 'M40,22 L66,44', 'M20,44 L34,70', 'M20,0 L26,-34'].forEach(p => d.path(p, null, 'rgba(238,252,214,0.6)', 3)); },
    eggplant(d) { d.path('M-112,16 C-116,-36 -56,-58 2,-40 C50,-26 74,-24 96,-14 C108,-8 108,14 94,18 C66,24 44,44 -12,58 C-70,70 -108,56 -112,16Z', d.down(-56, 62, '#8a5cb4', '#56307e', '#2e1648')); d.path('M-88,-10 C-70,-34 -36,-38 -4,-28', null, 'rgba(255,255,255,0.45)', 9); d.path('M78,-22 C92,-36 112,-26 110,-12 L134,-10 C142,-8 142,6 134,8 L110,8 C106,26 88,28 76,22 C86,8 84,-6 78,-22Z', d.down(-30, 26, '#7cc25a', '#3f8038')); },
    onion(d) { d.path('M0,-84 C6,-62 20,-58 44,-50 C92,-34 96,40 40,66 C16,76 -16,76 -40,66 C-96,40 -92,-34 -44,-50 C-20,-58 -6,-62 0,-84Z', d.ball(0, 10, 92, '#f8d890', '#dd9c48', '#a8642a')); ['M-4,-66 C-60,-30 -60,40 -18,70', 'M4,-66 C60,-30 60,40 18,70', 'M0,-66 C-14,0 -10,40 0,72'].forEach(p => d.path(p, null, 'rgba(140,80,30,0.45)', 3)); d.path('M-12,70 L-16,84 M0,72 L0,88 M12,70 L16,84', null, '#c8a878', 3); },
    leek(d) { d.path('M-136,-22 L30,-22 L30,22 L-136,22 C-146,10 -146,-10 -136,-22Z', d.down(-22, 22, '#ffffff', '#f0f4dc', '#c8d4a4')); d.path('M10,-22 C60,-24 100,-40 142,-46 L146,-20 L120,-8 L146,6 L140,36 C100,34 60,24 10,22Z', d.across(0, 140, '#dcecb0', '#86bc5c', '#3c7e3c')); ['M-120,-8 H20 C70,-10 100,-20 136,-32', 'M-120,8 H20 C70,10 100,16 134,24'].forEach(p => d.path(p, null, 'rgba(90,140,70,0.35)', 2.5)); d.path('M-138,-10 L-150,-16 M-140,0 L-154,0 M-138,10 L-150,16', null, '#d8cca8', 3); },
    daikon(d) { d.path('M-132,0 C-120,-20 -90,-40 -40,-42 L70,-42 C96,-40 100,-24 100,0 C100,24 96,40 70,42 L-40,42 C-90,40 -120,20 -132,0Z', d.down(-42, 42, '#ffffff', '#f6f6ec', '#cfd2bc')); d.path('M60,-42 C92,-42 100,-24 100,0 C100,24 92,42 60,42 C74,16 74,-16 60,-42Z', 'rgba(160,205,110,0.55)'); ['M98,-10 C116,-40 130,-40 142,-50', 'M100,0 C120,-10 134,-6 148,-10', 'M98,10 C116,22 130,30 142,42'].forEach(p => { d.path(p, null, '#4f9440', 13); d.path(p, null, '#86c860', 4); }); ['M-60,-26 h26', 'M-10,20 h34', 'M20,-18 h20'].forEach(p => d.path(p, null, 'rgba(150,150,120,0.35)', 2.5)); },
    squash(d) { d.oval(0, 6, 122, 74, d.ball(0, 6, 122, '#7cae5c', '#3f7438', '#1e4420')); ['M-60,-56 C-98,-20 -98,30 -60,70', 'M60,-56 C98,-20 98,30 60,70', 'M-22,-66 C-40,-20 -40,40 -22,78', 'M22,-66 C40,-20 40,40 22,78'].forEach(p => d.path(p, null, 'rgba(20,50,20,0.55)', 6)); [[-84, -10], [-40, 34], [6, -20], [52, 30], [90, 0]].forEach(([x, y]) => d.oval(x, y, 10, 5, 'rgba(200,225,150,0.35)', 0.5)); d.path('M-14,-58 L-8,-86 L14,-84 L14,-58Z', '#b0905c'); },
    tomato(d) { d.path('M0,-62 C50,-82 100,-46 98,8 C96,62 48,80 0,78 C-48,80 -96,62 -98,8 C-100,-46 -50,-82 0,-62Z', d.ball(0, 8, 100, '#ff9a84', '#e2422e', '#a81e1a')); d.oval(-44, -24, 22, 11, 'rgba(255,255,255,0.5)', -0.6); d.path('M0,-60 L-44,-72 L-16,-52 L-34,-28 L-2,-46 L26,-26 L16,-52 L46,-70 L6,-62 L6,-84 L-4,-84Z', '#4c9a3c'); },
    fish(d) { d.path('M84,0 L142,-46 C130,-14 130,14 142,46Z', d.across(84, 142, '#c8604e', '#e88a70')); d.path('M-30,-44 C0,-82 44,-70 62,-36Z', '#d06a56'); d.path('M-140,4 C-112,-50 -30,-66 40,-36 C64,-26 84,-10 96,0 C84,12 64,28 40,38 C-30,64 -112,50 -140,4Z', d.down(-56, 54, '#d8685a', '#ee9a88', '#fdeee6')); d.path('M-84,-34 C-70,-10 -70,16 -84,38', null, 'rgba(140,50,40,0.5)', 4); d.oval(-108, -8, 9, 9, '#fff'); d.oval(-109, -8, 5, 5, '#2a1c20'); d.path('M-56,8 C-36,20 -36,34 -60,36Z', '#e07a66'); for (let x = -44; x < 60; x += 22) for (let y = -22; y < 26; y += 16) d.path(`M${x + (y & 16 ? 8 : 0)},${y} q9,8 0,16`, null, 'rgba(150,60,50,0.28)', 2.5); },
    salmon(d) { d.path('M-130,-30 C-60,-52 60,-48 122,-34 C138,-10 136,22 120,38 C50,52 -70,48 -128,34 C-140,14 -140,-10 -130,-30Z', d.down(-48, 48, '#ffa070', '#f47c48', '#dc5c30')); for (let x = -100; x < 110; x += 30) d.path(`M${x},-46 C${x + 24},-16 ${x + 24},16 ${x},48`, null, 'rgba(255,222,196,0.85)', 6); d.path('M-128,34 C-70,48 50,52 120,38', null, '#b8c0c4', 8); },
    tuna(d) { d.path('M-124,-40 L112,-40 C124,-38 130,-30 130,-18 L130,38 C128,46 122,50 112,50 L-120,50 C-130,48 -134,42 -134,34 L-134,-28 C-134,-36 -130,-40 -124,-40Z', d.down(-40, 50, '#d84c5c', '#b02c40', '#7e1a2e')); d.path('M-124,-40 L-104,-62 L128,-62 L112,-40Z', '#ee8490'); d.path('M112,-40 L128,-62 C140,-58 144,-50 144,-40 L144,20 L130,38 L130,-18Z', '#8e2238'); [-90, -46, -2, 42, 86].forEach(x => d.path(`M${x},-38 C${x + 14},-10 ${x + 12},20 ${x - 2},48`, null, 'rgba(255,190,196,0.5)', 4)); },
    eel(d) { d.path('M-142,10 C-110,-26 -70,-30 -30,-8 C10,14 50,20 90,-6 C112,-20 132,-18 144,-8 C130,26 90,42 44,42 C0,42 -30,24 -60,18 C-90,12 -120,20 -142,10Z', d.down(-28, 42, '#6a707c', '#3a3e4c', '#20222c')); d.path('M-120,10 C-90,2 -60,4 -30,16 C0,28 40,34 90,18', null, 'rgba(230,222,210,0.7)', 7); d.oval(-122, -2, 5, 5, '#fff'); d.oval(-123, -2, 2.6, 2.6, '#111'); d.path('M-20,-4 C20,-20 60,0 92,-8', null, 'rgba(20,22,30,0.5)', 5); },
    crab(d) { [[-1, 1], [1, 1]].forEach(([s]) => { [[-8, 30], [14, 52], [34, 66]].forEach(([y, e]) => d.path(`M${s * 70},${y} L${s * 112},${y + 4} L${s * 126},${e + 10}`, null, '#d8502c', 11)); d.path(`M${s * 66},-22 L${s * 100},-50`, null, '#d8502c', 15); d.path(`M${s * 92},-40 C${s * 74},-82 ${s * 112},-98 ${s * 120},-74 L${s * 110},-66 L${s * 134},-66 C${s * 138},-44 ${s * 112},-28 ${s * 92},-40Z`, d.down(-96, -30, '#ff9468', '#cc4422')); d.path(`M${s * 20},-46 L${s * 24},-64`, null, '#b83c20', 5); d.oval(s * 24, -67, 7, 7, '#2a1c20'); }); d.path('M-86,0 C-84,-46 -40,-54 0,-54 C40,-54 84,-46 86,0 C84,42 40,56 0,56 C-40,56 -84,42 -86,0Z', d.ball(0, 0, 90, '#ffa27a', '#e8603a', '#b43c1e')); [[-36, -18], [0, -28], [36, -18]].forEach(([x, y]) => d.oval(x, y, 7, 5, 'rgba(255,225,205,0.6)')); },
    chicken(d) { d.path('M-116,8 C-118,-44 -60,-64 -4,-58 C44,-54 66,-28 84,-16 L122,-22 C138,-30 146,-14 136,-6 C148,2 138,18 124,12 L86,18 C66,44 30,64 -20,64 C-76,64 -114,48 -116,8Z', d.ball(-10, 0, 120, '#ffe8cc', '#f2c49a', '#cc9060')); d.path('M88,-16 L122,-22 C138,-30 146,-14 136,-6 C148,2 138,18 124,12 L88,18 C96,6 96,-6 88,-16Z', '#fbf4e6'); d.path('M-80,-20 C-56,-44 -20,-46 10,-40', null, 'rgba(255,255,255,0.6)', 8); d.path('M-40,40 C-10,48 24,40 44,24', null, 'rgba(180,110,60,0.35)', 5); },
    steak(d) { d.path('M-118,-8 C-120,-56 -50,-72 10,-58 C50,-50 112,-60 124,-14 C132,34 84,62 28,58 C-20,54 -40,72 -78,60 C-108,50 -116,22 -118,-8Z', '#f8ead8'); d.path('M-102,-6 C-104,-44 -48,-58 8,-46 C48,-38 100,-48 110,-12 C116,24 78,48 28,44 C-18,40 -42,58 -74,46 C-98,38 -100,18 -102,-6Z', d.ball(0, 0, 112, '#ec6a66', '#c83e42', '#962430')); ['M-70,-16 C-40,-30 -20,-10 10,-22', 'M-50,22 C-20,8 10,26 40,10', 'M30,-24 C50,-10 70,-22 88,-8', 'M50,24 C64,18 76,24 86,16'].forEach(p => d.path(p, null, 'rgba(255,225,215,0.85)', 5)); },
    ribs(d) { d.path('M-132,-34 C-60,-50 60,-50 132,-34 C140,-10 140,20 132,40 C60,56 -60,56 -132,40 C-140,20 -140,-10 -132,-34Z', d.down(-46, 52, '#d86a52', '#a83c30', '#742420')); [-96, -58, -20, 18, 56, 94].forEach(x => { d.path(`M${x},-58 L${x + 6},62`, null, '#d8c8a8', 17); d.path(`M${x - 2},-56 L${x + 4},60`, null, '#fbf2dc', 11); d.path(`M${x + 19},-40 L${x + 23},44`, null, 'rgba(255,200,180,0.35)', 4); }); },
    bread(d) { d.path('M-136,10 C-136,-44 -90,-58 0,-58 C90,-58 136,-44 136,10 C136,42 120,50 90,52 L-90,52 C-120,50 -136,42 -136,10Z', d.down(-58, 54, '#eeb266', '#c87a34', '#96501e')); [-84, -36, 12, 60].forEach(x => d.path(`M${x},-44 C${x + 24},-34 ${x + 34},-14 ${x + 30},8 C${x + 14},-10 ${x},-24 ${x},-44Z`, '#fbdca0')); d.path('M-112,-18 C-96,-42 -60,-48 -30,-50', null, 'rgba(255,240,210,0.5)', 6); },
    roast(d) { d.path('M-116,4 C-116,-50 -60,-62 0,-62 C60,-62 116,-50 116,4 C116,52 60,62 0,62 C-60,62 -116,52 -116,4Z', d.ball(0, 0, 118, '#c47a50', '#8c4628', '#502414')); [-72, -24, 24, 72].forEach(x => { d.path(`M${x},-60 C${x + 12},-20 ${x + 12},20 ${x},60`, null, '#5a2e1a', 9); d.path(`M${x},-60 C${x + 12},-20 ${x + 12},20 ${x},60`, null, '#f4e6c8', 5); }); d.path('M-96,-22 C-80,-44 -50,-50 -34,-50', null, 'rgba(255,220,180,0.4)', 8); },
    noodle(d) { d.path('M-124,-46 H124 V46 H-124Z', d.down(-46, 46, '#e8d4ac', '#c8ac7c', '#a88858')); for (let y = -38; y < 46; y += 10) { d.path(`M-124,${y} C-60,${y + 5} 60,${y - 5} 124,${y}`, null, 'rgba(110,82,48,0.5)', 2.5); d.path(`M-124,${y - 4} C-60,${y + 1} 60,${y - 9} 124,${y - 4}`, null, 'rgba(255,246,222,0.55)', 2.5); } },
    cheese(d) { d.path('M-126,30 L112,-62 C128,-52 134,-30 134,-10 L134,52 L-126,60Z', d.down(-60, 60, '#ffe27a', '#f4c23a', '#d89a1c')); d.path('M-126,30 L112,-62 C128,-52 134,-30 134,-10 L-126,36Z', '#fff0a8'); [[-60, 44, 13, 8], [0, 26, 18, 13], [58, 36, 12, 10], [96, 8, 15, 11], [44, 6, 8, 6]].forEach(([x, y, a, b]) => { d.oval(x, y, a, b, '#c88a14'); d.oval(x + 2, y + 2, a - 3, b - 3, '#e0a428'); }); },
    stone(d) { d.path('M-104,-26 L-76,-50 L112,-50 L88,-26Z', '#c8d0d8'); d.path('M88,-26 L112,-50 L112,22 L88,48Z', '#5a6470'); d.path('M-104,-26 H88 V48 H-104Z', d.down(-26, 48, '#98a4b0', '#74808c')); d.path('M-60,10 L-30,-8 L-10,16 L24,-6', null, 'rgba(40,46,56,0.5)', 5); }
  };
  const artCache = new Map();
  function foodArt(kind) {
    if (!artCache.has(kind)) {
      const cv = document.createElement('canvas'); cv.width = FW * 2; cv.height = FH * 2;
      const c = cv.getContext('2d'); c.scale(2, 2); c.translate(FW / 2, FH / 2); c.lineCap = c.lineJoin = 'round';
      (ART[kind] || ART.potato)(draw(c));
      // Where the food is, in its own units.
      const p = c.getImageData(0, 0, cv.width, cv.height).data, cells = [];
      let x0 = 999, x1 = -999, y0 = 999, y1 = -999;
      for (let y = 0; y < cv.height; y += 6) for (let x = 0; x < cv.width; x += 6) if (p[(y * cv.width + x) * 4 + 3] > 128) { const a = x / 2 - FW / 2, b = y / 2 - FH / 2; cells.push([a, b]); x0 = Math.min(x0, a); x1 = Math.max(x1, a); y0 = Math.min(y0, b); y1 = Math.max(y1, b); }
      const mid = cells.reduce((s, [a, b]) => [s[0] + a / cells.length, s[1] + b / cells.length], [0, 0]);
      artCache.set(kind, { cv, cells, box: [x0, y0, x1, y1], mid, flesh: FLESH[kind] || '#fff' });
    }
    return artCache.get(kind);
  }

  /* ---------- A food on the board ---------- */
  const BOX = [[-FW / 2, -FH / 2], [FW / 2, -FH / 2], [FW / 2, FH / 2], [-FW / 2, FH / 2]];
  function newItem(kind, x, y, s, a = 0) {
    const art = foodArt(kind), img = document.createElement('canvas');
    img.width = art.cv.width; img.height = art.cv.height;
    img.getContext('2d').drawImage(art.cv, 0, 0);
    return { kind, art, img, x, y, s, a, parts: [{ poly: BOX, ox: 0, oy: 0, tx: 0, ty: 0 }] };
  }
  const toLocal = (it, x, y) => { const dx = x - it.x, dy = y - it.y, c = Math.cos(-it.a), s = Math.sin(-it.a); return [(dx * c - dy * s) / it.s, (dx * s + dy * c) / it.s]; };
  const toWorld = (it, u, v) => { const c = Math.cos(it.a), s = Math.sin(it.a); return [it.x + (u * c - v * s) * it.s, it.y + (u * s + v * c) * it.s]; };
  const sideOf = (p, q) => { const nx = q[1] - p[1], ny = p[0] - q[0], n = Math.hypot(nx, ny) || 1; return ([x, y]) => ((x - p[0]) * nx + (y - p[1]) * ny) / n; };      // distance to the line, with a sign

  /* Cut a food along the line p–q (its own units). `push` moves the sides apart. */
  function slice(it, p, q, pushA, pushB) {
    const d = sideOf(p, q), nx = q[1] - p[1], ny = p[0] - q[0], n = Math.hypot(nx, ny) || 1, c = it.img.getContext('2d');
    c.save(); c.globalCompositeOperation = 'source-atop'; c.scale(2, 2); c.translate(FW / 2, FH / 2);
    const ux = (q[0] - p[0]) / n * 400, uy = (q[1] - p[1]) / n * 400;
    for (const [col, w] of [['rgba(60,30,20,0.35)', 11], [it.art.flesh, 8]]) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(p[0] - ux, p[1] - uy); c.lineTo(q[0] + ux, q[1] + uy); c.stroke(); }
    c.restore();
    const clip = (poly, s) => poly.flatMap((a, i) => { const b = poly[(i + 1) % poly.length], da = d(a) * s, db = d(b) * s, out = da >= 0 ? [a] : []; if (da * db < 0) { const t = da / (da - db); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } return out; });
    it.parts = it.parts.flatMap(part => [[1, pushA], [-1, pushB]].map(([s, push]) => ({ ...part, poly: clip(part.poly, s), tx: part.tx + nx / n * push * s, ty: part.ty + ny / n * push * s, side: s })).filter(x => x.poly.length > 2));
  }
  function drawItem(c, it, shadow = true) {
    if (shadow) { const [, , , y1] = it.art.box; const g = c.createRadialGradient(0, 0, 4, 0, 0, 120 * it.s); g.addColorStop(0, 'rgba(50,24,10,0.38)'); g.addColorStop(1, 'rgba(50,24,10,0)'); c.save(); c.translate(it.x + 5, it.y + (y1 * 0.72 + 12) * it.s); c.scale(1.25, 0.34); c.fillStyle = g; c.fillRect(-150 * it.s, -150 * it.s, 300 * it.s, 300 * it.s); c.restore(); }
    for (const part of it.parts) {
      part.ox += (part.tx - part.ox) * 0.22; part.oy += (part.ty - part.oy) * 0.22;
      c.save();
      c.translate(it.x + (part.wx || 0), it.y + (part.wy || 0)); c.rotate(it.a + (part.wa || 0)); c.scale(it.s, it.s); c.translate(part.ox, part.oy);
      c.beginPath(); part.poly.forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo'](x, y)); c.closePath(); c.clip();
      c.drawImage(it.img, -FW / 2, -FH / 2, FW, FH);
      c.restore();
    }
  }

  /* ---------- The stage: canvas, pointer, trail, juice and words ---------- */
  const TRAIL = [['#ffffff', '#9fd8ff'], ['#ffffff', '#6ab8ff'], ['#ffffff', '#ff8ad0', '#8a9cff', '#6ee8c0'], ['#fffbe0', '#ffc21a', '#ff8a1a']];
  function stage(host, { calm = false, tier = 0, dark = false, back = null } = {}) {
    const cv = document.createElement('canvas'), c = cv.getContext('2d');
    host.append(cv);
    const st = { cv, c, w: 0, h: 0, t: 0, items: [], drops: [], words: [], trail: [], path: null, live: true, shake: 0, onFrame: null, onMove: null, onStroke: null, over: null };
    const fit = () => { const b = host.getBoundingClientRect(), r = Math.min(2, window.devicePixelRatio || 1); if (!b.width) return; st.w = b.width; st.h = b.height; cv.width = Math.round(b.width * r); cv.height = Math.round(b.height * r); cv.style.width = `${b.width}px`; cv.style.height = `${b.height}px`; c.setTransform(r, 0, 0, r, 0, 0); };
    fit();
    const spot = e => { const b = cv.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
    let id = null;
    cv.addEventListener('pointerdown', e => { if (id !== null || e.button > 0) return; e.preventDefault(); e.stopPropagation(); id = e.pointerId; cv.setPointerCapture?.(id); const p = spot(e); st.path = [p]; if (!back) st.trail.push({ p, t: st.t, start: true }); st.onDown?.(p); });
    cv.addEventListener('pointermove', e => {
      if (e.pointerId !== id || !st.path) return;
      for (const ev of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) { const p = spot(ev), last = st.path?.[st.path.length - 1]; if (!last || Math.hypot(p[0] - last[0], p[1] - last[1]) < 2) continue; st.path.push(p); if (!back) st.trail.push({ p, t: st.t }); st.onMove?.(last, p); }
    });
    const up = e => { if (e.pointerId !== id) return; id = null; st.onUp?.(); const path = st.path; st.path = null; if (path && path.length > 1) st.onStroke?.(path); };
    ['pointerup', 'pointercancel'].forEach(n => cv.addEventListener(n, up));
    cv.addEventListener('contextmenu', e => e.preventDefault());

    st.say = (text, x, y, col = '#ffffff', size = 26) => st.words.push({ text, x: Math.max(70, Math.min(st.w - 70, x)), y: Math.max(36, y), col, size, t: st.t });
    st.juice = (x, y, col, n = 14) => { if (!calm) for (let i = 0; i < n; i++) { const a = Math.random() * 7, v = 60 + Math.random() * 190; st.drops.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 80, r: 2 + Math.random() * 4, col, t: st.t }); } };
    st.end = () => { st.live = false; };

    function backdrop() {
      const { w, h } = st;
      if (back) { back(c, w, h, st.t); return; }
      if (dark) {
        const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#1d2740'); g.addColorStop(0.65, '#35446a'); g.addColorStop(1, '#7a4a3c'); c.fillStyle = g; c.fillRect(0, 0, w, h);
        c.fillStyle = 'rgba(255,255,255,0.045)'; for (let i = 0; i < 7; i++) { c.beginPath(); c.arc(w * ((i * 0.37 + 0.12) % 1), h * ((i * 0.23 + 0.1) % 0.8), 34 + i * 9, 0, 7); c.fill(); }
        return;
      }
      let g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#54311f'); g.addColorStop(1, '#3c2116'); c.fillStyle = g; c.fillRect(0, 0, w, h);
      const m = 8; c.save(); c.beginPath(); c.roundRect ? c.roundRect(m, m, w - m * 2, h - m * 2, 18) : c.rect(m, m, w - m * 2, h - m * 2); c.clip();
      g = c.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#eec793'); g.addColorStop(0.5, '#e2b37a'); g.addColorStop(1, '#cf9a5f'); c.fillStyle = g; c.fillRect(0, 0, w, h);
      c.lineWidth = 2; for (let y = 18; y < h; y += 17) { c.strokeStyle = `rgba(140,84,40,${0.1 + (y * 7 % 5) * 0.025})`; c.beginPath(); c.moveTo(0, y); c.bezierCurveTo(w * 0.3, y + 8 * Math.sin(y), w * 0.6, y - 9 * Math.cos(y), w, y + 3); c.stroke(); }
      c.strokeStyle = 'rgba(255,240,214,0.55)'; c.lineWidth = 3; c.strokeRect(m + 1, m + 1, w - m * 2 - 2, h); c.restore();
    }
    function trail() {
      const keep = st.trail = st.trail.filter(x => st.t - x.t < 0.28), cols = TRAIL[tier];
      c.save(); c.lineCap = 'round';
      for (const [extra, alpha] of [[12, 0.3], [0, 1]]) for (let i = 1; i < keep.length; i++) {
        if (keep[i].start) continue;
        const age = 1 - (st.t - keep[i].t) / 0.28;
        c.globalAlpha = age * alpha; c.strokeStyle = extra ? cols[1 + i % (cols.length - 1)] : cols[0]; c.lineWidth = Math.max(0.5, 7 * age + extra * age);
        c.beginPath(); c.moveTo(...keep[i - 1].p); c.lineTo(...keep[i].p); c.stroke();
      }
      c.restore();
    }
    let last = performance.now();
    const frame = now => {
      if (!st.live || !cv.isConnected) return;
      const dt = Math.min(0.05, (now - last) / 1000); last = now; st.t += dt;
      const b = host.getBoundingClientRect(); if (Math.abs(b.width - st.w) > 1 || Math.abs(b.height - st.h) > 1) fit();
      st.shake = Math.max(0, st.shake - dt * 3);
      c.save(); if (st.shake && !calm) c.translate(Math.sin(st.t * 70) * 7 * st.shake, Math.cos(st.t * 60) * 5 * st.shake);
      backdrop();
      st.onFrame?.(dt);
      st.items.forEach(it => drawItem(c, it, !dark));
      st.over?.();
      st.drops = st.drops.filter(p => st.t - p.t < 0.7);
      for (const p of st.drops) { p.vy += 620 * dt; p.x += p.vx * dt; p.y += p.vy * dt; c.globalAlpha = 1 - (st.t - p.t) / 0.7; c.fillStyle = p.col; if (st.grid) { const g = st.grid(), q = p.r > 4 ? 2 * g : g; c.fillRect(Math.round(p.x / g) * g, Math.round(p.y / g) * g, q, q); continue; } c.beginPath(); c.arc(p.x, p.y, p.r, 0, 7); c.fill(); }
      c.globalAlpha = 1; trail();
      st.words = st.words.filter(x => st.t - x.t < 1);
      c.textAlign = 'center'; c.lineJoin = 'round';
      for (const x of st.words) { const k = st.t - x.t, pop = calm ? 1 : Math.min(1, 0.5 + k * 5); c.globalAlpha = k > 0.7 ? (1 - k) / 0.3 : 1; c.font = `${Math.round(x.size * pop)}px DotGothic16, ui-monospace, monospace`; c.lineWidth = 6; c.strokeStyle = 'rgba(40,20,14,0.85)'; c.strokeText(x.text, x.x, x.y - k * 26); c.fillStyle = x.col; c.fillText(x.text, x.x, x.y - k * 26); }
      c.globalAlpha = 1; c.restore();
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
    return st;
  }

  /* ---------- Following a line ---------- */
  const GRADE = [[0.9, 'Perfect!', '#ffe05a'], [0.7, 'Great', '#b8f08a'], [0.4, 'Good', '#ffffff'], [-1, 'Rough', '#ffb0a0']];
  const grade = q => GRADE.find(g => q >= g[0]);

  /* Even samples along a stroke. */
  function along(path) {
    const out = [];
    for (let i = 1; i < path.length; i++) { const [a, b] = [path[i - 1], path[i]], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 6)); for (let j = 0; j < n; j++) out.push([a[0] + (b[0] - a[0]) * j / n, a[1] + (b[1] - a[1]) * j / n]); }
    out.push(path[path.length - 1]);
    return out;
  }
  /* How well a stroke follows the guide p–q: 0 to 1, or null when it was no cut. */
  function follow(pts, p, q, easy) {
    const len = Math.hypot(q[0] - p[0], q[1] - p[1]), u = [(q[0] - p[0]) / len, (q[1] - p[1]) / len], d = sideOf(p, q);
    const on = pts.filter(a => { const t = (a[0] - p[0]) * u[0] + (a[1] - p[1]) * u[1]; return t > 0 && t < len && Math.abs(d(a)) < 90; });
    if (on.length < 2) return null;
    const ts = on.map(a => (a[0] - p[0]) * u[0] + (a[1] - p[1]) * u[1]), cover = (Math.max(...ts) - Math.min(...ts)) / len;
    if (cover < 0.3) return null;
    const off = on.reduce((s, a) => s + Math.abs(d(a)), 0) / on.length;
    return Math.max(0, Math.min(1, 1.06 - Math.max(0, off - 3.5 * easy) / (34 * easy))) * Math.min(1, cover / 0.8);
  }
  const probe = { off: null, line: null };      // for tests: where the keyboard blade is

  /* Lines to follow on one food, one after the other. calls done(results). */
  function lines(st, { kind, cuts, speed, easy, keys, x = () => st.w / 2, y = () => st.h / 2, onCut, done }) {
    const size = Math.max(0.1, Math.min((st.w - 50) / FW, (st.h - 46) / FH)), it = newItem(kind, x(), y(), size);
    const [x0, y0, x1, y1] = it.art.box, results = [];
    let n = 0, guide = null, born = st.t, wait = 0;
    const next = () => {
      const mid = x0 + (x1 - x0) * (n + 1) / (cuts + 1) + (Math.random() - 0.5) * (x1 - x0) * 0.1, lean = (Math.random() - 0.5) * 0.9, h = (y1 - y0) / 2 + 14, cy = (y0 + y1) / 2;
      guide = [[mid - Math.sin(lean) * h, cy - Math.cos(lean) * h], [mid + Math.sin(lean) * h, cy + Math.cos(lean) * h]];
      born = st.t;
    };
    next();
    const blade = () => { const k = ((st.t - born) * 0.62 * speed + 0.15) % 2; return (Math.abs(k - 1) - 0.5) * 130; };
    const cut = (pts, q) => {
      const a = pts[0], b = pts[pts.length - 1], [, text, col] = grade(q);
      const dir = b[1] >= a[1] ? [a, b] : [b, a];      // from the top down, so the left part moves away
      slice(it, dir[0], dir[1], 0, 15);
      const [mx, my] = toWorld(it, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
      st.say(text, mx, my - 46 * size, col, q >= 0.9 ? 32 : 26); st.juice(mx, my, it.art.flesh, q >= 0.9 ? 22 : 10);
      results.push(q); n++; guide = null; wait = 0.28; onCut?.(q, results.length);
    };
    st.items = [it]; st.path = null;
    st.onMove = null;
    st.onStroke = path => {
      if (!guide) return;
      const pts = along(path).map(p => toLocal(it, ...p)), q = follow(pts, ...guide, easy);
      if (q === null) return;
      cut(pts.filter(([a, b]) => Math.abs(a) < FW / 2 && Math.abs(b) < FH / 2).filter((_, i, l) => i === 0 || i === l.length - 1), q);
    };
    st.key = () => {
      if (!guide) return;
      const off = blade(), [p, q] = guide, l = Math.hypot(q[0] - p[0], q[1] - p[1]), nx = (q[1] - p[1]) / l, ny = (p[0] - q[0]) / l;
      cut([[p[0] + nx * off, p[1] + ny * off], [q[0] + nx * off, q[1] + ny * off]], Math.max(0, Math.min(1, 1.06 - Math.max(0, Math.abs(off) - 3.5 * easy) / (34 * easy))));
    };
    st.onFrame = dt => {
      const sway = Math.min(26, 9 * speed);
      it.x = x() + Math.sin(st.t * 1.5 * speed) * sway; it.y = y() + Math.cos(st.t * 1.1 * speed) * sway * 0.4; it.a = Math.sin(st.t * 0.9 * speed) * 0.05 * speed;
      if (!guide && (wait -= dt) <= 0) { if (n >= cuts) { st.onFrame = st.over = null; st.key = null; done(results); } else next(); }
    };
    st.over = () => {
      probe.off = null; probe.line = null;
      if (!guide) return;
      const c = st.c, [p, q] = guide.map(g => toWorld(it, ...g)), glow = 0.5 + 0.5 * Math.sin(st.t * 6);
      probe.line = [p, q];
      c.save(); c.lineCap = 'round';
      c.strokeStyle = `rgba(255,255,255,${0.25 + glow * 0.25})`; c.lineWidth = 12 * easy; c.beginPath(); c.moveTo(...p); c.lineTo(...q); c.stroke();
      c.setLineDash([9, 9]); c.lineDashOffset = -st.t * 40; c.strokeStyle = '#b8302c'; c.lineWidth = 3.5; c.beginPath(); c.moveTo(...p); c.lineTo(...q); c.stroke(); c.setLineDash([]);
      for (const [e, r] of [[p, 8], [q, 5]]) { c.fillStyle = '#fff'; c.beginPath(); c.arc(...e, r, 0, 7); c.fill(); c.fillStyle = '#b8302c'; c.beginPath(); c.arc(...e, r - 3, 0, 7); c.fill(); }
      if (keys()) {
        const off = probe.off = blade(), l = Math.hypot(q[0] - p[0], q[1] - p[1]), nx = (q[1] - p[1]) / l * off * size, ny = (p[0] - q[0]) / l * off * size;
        c.strokeStyle = 'rgba(30,40,60,0.35)'; c.lineWidth = 9; c.beginPath(); c.moveTo(p[0] + nx, p[1] + ny); c.lineTo(q[0] + nx, q[1] + ny); c.stroke();
        c.strokeStyle = '#eef4fa'; c.lineWidth = 5; c.stroke();
      }
      c.restore();
    };
  }

  /* One dish: three lines to follow. Resolves to { q, perfect }. */
  function dish(host, { kind, speed = 1, easy = 1, calm, tier, keys, onCut }) {
    const st = stage(host, { calm, tier });
    return { press: () => st.key?.(), stop: () => st.end(), result: new Promise(done => lines(st, { kind, cuts: 3, speed: calm ? speed * 0.6 : speed, easy, keys, onCut,
      done: r => setTimeout(() => { st.end(); done({ q: r.reduce((a, b) => a + b, 0) / r.length, perfect: r.filter(x => x >= 0.9).length }); }, 450) })) };
  }

  /* ---------- Minigames: each calls score(points) and done() ---------- */
  const LONG = ['daikon', 'leek', 'bread', 'salmon', 'tuna', 'fish', 'ribs'], ODD = ['potato', 'eggplant', 'chicken', 'steak', 'fish', 'cheese', 'daikon', 'onion', 'crab', 'eel'];
  const FLY = ['tomato', 'potato', 'onion', 'eggplant', 'cabbage', 'squash', 'bread', 'salmon', 'cheese', 'crab'];
  const shuffle = l => l.slice().sort(() => Math.random() - 0.5);
  const games = {
    /* As many good cuts as you can before the time is up. */
    speed(st, { keys, score, seconds }) {
      const kinds = shuffle([...LONG, 'eggplant', 'cheese', 'steak', 'noodle', 'roast']); let i = 0;
      const go = () => lines(st, { kind: kinds[i++ % kinds.length], cuts: 3, speed: 1 + i * 0.08, easy: 1.1, keys, onCut: q => score(Math.round(q * 10) + (q >= 0.9 ? 2 : 0)), done: () => { if (seconds() > 0) go(); } });
      go();
    },
    /* Cut food out of the air, through the middle. Never the whetstone. */
    flying(st, { score, seconds }) {
      let next = 0.4, stroke = 0, r0 = () => Math.min(st.w, st.h) * 0.15;
      st.onStroke = () => { if (stroke >= 3) { score(stroke); st.say(`Combo of ${stroke}! +${stroke}`, st.w / 2, st.h * 0.3, '#8ae0ff', 30); } stroke = 0; };
      st.onMove = (a, b) => {
        for (const it of st.items) {
          if (it.cut) continue;
          const d = sideOf(a, b), r = r0(), dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy || 1, t = Math.max(0, Math.min(1, ((it.x - a[0]) * dx + (it.y - a[1]) * dy) / l2));
          const near = Math.hypot(a[0] + dx * t - it.x, a[1] + dy * t - it.y), line = Math.abs(d([it.x, it.y])) / r;
          if (near > r * 0.85) continue;
          it.cut = true;
          if (it.kind === 'stone') { score(-5); st.shake = 1; st.say('Not the stone! -5', it.x, it.y, '#ff9a8a', 26); stroke = 0; it.vy = Math.min(it.vy, -60); continue; }
          slice(it, toLocal(it, ...a), toLocal(it, ...b), 0, 0);
          const pts = line < 0.28 ? 3 : line < 0.62 ? 2 : 1, n = Math.hypot(dx, dy), nx = dy / n, ny = -dx / n;
          it.parts.forEach(p => { p.vx = nx * p.side * 110; p.vy = ny * p.side * 110 - 40; p.va = p.side * 2.2; });
          stroke++; score(pts); st.say(pts === 3 ? 'Perfect! +3' : `+${pts}`, it.x, it.y - 12, pts === 3 ? '#ffe05a' : '#ffffff', pts === 3 ? 26 : 22); st.juice(it.x, it.y, it.art.flesh, 16);
        }
      };
      st.onFrame = dt => {
        const g = st.h * 1.15, left = seconds();
        if (left > 1.2 && (next -= dt) <= 0) {
          next = 0.62 + left * 0.022;
          for (let n = Math.random() < 0.28 ? 3 : Math.random() < 0.45 ? 2 : 1, i = 0; i < n; i++) {
            const stone = Math.random() < 0.13, x = st.w * (0.16 + Math.random() * 0.68), it = newItem(stone ? 'stone' : FLY[Math.floor(Math.random() * FLY.length)], x, st.h + r0() * (1 + i * 0.5), r0() / 95);
            Object.assign(it, { vx: (st.w / 2 - x) * (0.25 + Math.random() * 0.4), vy: -Math.sqrt(2 * g * st.h * (0.62 + Math.random() * 0.25)), spin: (Math.random() - 0.5) * 3 });
            st.items.push(it);
          }
        }
        for (const it of st.items) { it.vy += g * dt; it.x += it.vx * dt; it.y += it.vy * dt; if (!it.cut) it.a += it.spin * dt; else it.parts.forEach(p => { p.wx = (p.wx || 0) + (p.vx || 0) * dt; p.wy = (p.wy || 0) + (p.vy || 0) * dt; p.wa = (p.wa || 0) + (p.va || 0) * dt; }); }
        st.items = st.items.filter(it => it.y < st.h + r0() * 4);
      };
    },
    /* Two halves of the same size, by eye. Five foods. */
    halves(st, { score, round, done }) {
      const kinds = shuffle(ODD).slice(0, 5); let n = 0, busy = false;
      const next = () => { busy = false; round(n + 1, 5); const s = Math.min((st.w - 30) / 330, (st.h - 60) / 250); st.items = [newItem(kinds[n], st.w / 2, st.h / 2, s, (Math.random() - 0.5) * 1.6)]; };
      next();
      st.onStroke = path => {
        if (busy) return;
        const it = st.items[0], a = toLocal(it, ...path[0]), b = toLocal(it, ...path[path.length - 1]);
        if (Math.hypot(b[0] - a[0], b[1] - a[1]) < 70) { st.say('Cut all the way through', st.w / 2, 50, '#fff', 20); return; }
        const d = sideOf(a, b), one = it.art.cells.filter(x => d(x) > 0).length / it.art.cells.length * 100;
        if (one < 3 || one > 97) { st.say('You missed it!', st.w / 2, 50, '#fff', 20); return; }
        busy = true; slice(it, a, b, 20, 20);
        const off = Math.abs(one - 50), pts = Math.max(0, Math.round(103 - off * 6)), got = Math.min(100, pts), big = Math.round(50 + off);
        score(got); st.juice(it.x, it.y, it.art.flesh, 20);
        st.say(`${big}% and ${100 - big}%`, st.w / 2, st.h * 0.2, '#fff', 28); st.say(got >= 94 ? `Perfect! +${got}` : `+${got}`, st.w / 2, st.h * 0.9, got >= 94 ? '#ffe05a' : '#fff', 28);
        n++; setTimeout(() => { if (st.live) { if (n < 5) next(); else done(); } }, 1250);
      };
    },
    /* Slices of the same width. Three foods, more cuts each time. */
    slices(st, { score, round, done }) {
      const kinds = shuffle(LONG.slice(0, 5)).slice(0, 3), need = [3, 4, 5]; let n = 0, at = [], busy = false;
      const next = () => { busy = false; at = []; round(n + 1, 3); const s = Math.min((st.w - 24) / FW, (st.h - 70) / FH); st.items = [newItem(kinds[n], st.w / 2, st.h / 2, s)]; };
      next();
      st.over = () => { if (busy) return; const left = need[n] - at.length; st.c.textAlign = 'center'; st.c.font = '18px DotGothic16, ui-monospace, monospace'; st.c.fillStyle = '#54311f'; st.c.fillText(`${need[n] + 1} equal slices: ${left} cut${left === 1 ? '' : 's'} left`, st.w / 2, 38); };
      st.onStroke = path => {
        if (busy) return;
        const it = st.items[0], [x0, y0, x1, y1] = it.art.box, a = toLocal(it, ...path[0]), b = toLocal(it, ...path[path.length - 1]);
        if (Math.abs(b[1] - a[1]) < (y1 - y0) * 0.45) { st.say('Cut from top to bottom', st.w / 2, 70, '#fff', 20); return; }
        const x = a[0] + (b[0] - a[0]) * ((y0 + y1) / 2 - a[1]) / (b[1] - a[1]);
        if (x < x0 + 4 || x > x1 - 4) { st.say('You missed it!', st.w / 2, 70, '#fff', 20); return; }
        at.push(x); slice(it, a, b, 0, 0); st.juice(...toWorld(it, x, 0), it.art.flesh, 10);
        if (at.length < need[n]) return;
        busy = true;
        const s = [x0, ...at.slice().sort((p, q) => p - q), x1], w = s.slice(1).map((v, i) => v - s[i]), mean = (x1 - x0) / w.length, off = w.reduce((t, v) => t + Math.abs(v - mean), 0) / w.length / mean;
        const got = Math.max(0, Math.min(100, Math.round(104 - off * 170)));
        it.parts.forEach(p => { const mid = p.poly.reduce((t, v) => t + v[0], 0) / p.poly.length, k = s.findIndex((v, i) => mid >= v && mid < (s[i + 1] ?? 999)); p.tx = (k - (w.length - 1) / 2) * 9; });
        it.s *= 0.9; score(got);
        st.say(got >= 92 ? `Perfect! +${got}` : `+${got}`, st.w / 2, st.h * 0.22, got >= 92 ? '#ffe05a' : '#fff', 30);
        n++; setTimeout(() => { if (st.live) { if (n < 3) next(); else done(); } }, 1350);
      };
    }
  };

  return { stage, dish, games, foodArt, probe };
})();
