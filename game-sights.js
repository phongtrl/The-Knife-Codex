/* The Knife Journey: drawings for the big cities. Extra ground, houses, sights
   you can find, boats, animals and fish. Everything is drawn with code, and
   1 tile = 16 pixels, like in game-art.js. */
const GameSights = (() => {
  'use strict';
  const A = GameArt, INK = '#2b2430', shade = A.shade;
  const pen = (c, x = 0, y = 0) => (a, b, w, h, col) => { c.fillStyle = col; c.fillRect(x + a, y + b, w, h); };
  const noise = (x, y, n = 1) => { const v = Math.sin(x * 127.1 + y * 311.7 + n * 74.7) * 43758.5453; return v - Math.floor(v); };
  const japan = t => t.style === 'jp' || t.style === 'city';

  /* ---------- Ground ---------- */
  const PAVED = 'Sz_';
  const pave = (x, y, map) => [[0, -1], [0, 1], [-1, 0], [1, 0]].filter(([a, b]) => PAVED.includes(map[y + b]?.[x + a] ?? '.')).length > 1;
  const stone = t => t.paved ? ['#c2beba', '#a8a4a0'] : t.snow ? ['#d4d4d2', '#b4b6b6'] : ['#cbc2b0', '#b0a690'];
  /* Round corners where water meets land. */
  function banks(r, at, P) {
    const land = (a, b) => !'~lHq_'.includes(at(a, b)), up = land(0, -1), low = land(0, 1), left = land(-1, 0), right = land(1, 0), e = '#9c8a68';
    const cut = (on, x, y) => { if (!on) return; [[0, 6], [1, 4], [2, 3], [3, 2], [4, 1], [5, 1]].forEach(([j, w]) => { const Y = y ? 15 - j : j, X = x ? 16 - w : 0; r(X, Y, w, 1, P.grass); r(x ? X - 1 : w, Y, 1, 1, e); }); };
    if (left) r(0, 0, 1, 16, e); if (right) r(15, 0, 1, 16, e); if (low) r(0, 15, 16, 1, e);
    cut(up && left && land(-1, -1), 0, 0); cut(up && right && land(1, -1), 1, 0); cut(low && left && land(-1, 1), 0, 1); cut(low && right && land(1, 1), 1, 1);
  }
  function tile(c, ch, tx, ty, t, map, frame) {
    const x = tx * 16, y = ty * 16, P = t.pal, r = pen(c, x, y), at = (a, b) => map[ty + b]?.[tx + a] ?? 'T';
    const gravel = () => { r(0, 0, 16, 16, '#e6e2d6'); for (let i = 1; i < 16; i += 4) { r(0, i, 16, 1, '#cfcabc'); r(0, i + 1, 16, 1, '#f4f1e8'); } };
    const grass = () => { if ([at(-1, 0), at(1, 0), at(0, -1), at(0, 1)].filter(k => k === 'r').length > 1) gravel(); else if (!pave(tx, ty, map)) A.tile(c, '.', tx, ty, t, map, frame); else slab(...stone(t)); };
    const slab = (a, b) => {      // stone paving
      r(0, 0, 16, 16, a);
      if ((tx + ty) % 2) { r(0, 7, 16, 1, b); r(7, 8, 1, 8, b); r(11, 0, 1, 7, b); } else { r(0, 9, 16, 1, b); r(4, 0, 1, 9, b); r(10, 10, 1, 6, b); }
      r(0, 15, 16, 1, b); if (noise(tx, ty) > 0.7) r(2, 2, 3, 2, shade(a, 1.05));
    };
    switch (ch) {
      case 'S': case 'z': slab(...stone(t)); return true;
      case 'L': case 'D': case 'T': case 'K':      // these bring their own grass, so lay the stones first
        if (!pave(tx, ty, map)) { if (ch !== 'K') return false; grass(); return true; }
        slab(...stone(t)); if (ch !== 'T' && ch !== 'K') A.tile(c, ch, tx, ty, t, map, frame, true); else { r(1, 4, 14, 11, '#8a7a62'); r(2, 5, 12, 9, '#6a5a44'); } return true;
      case '~': A.tile(c, ch, tx, ty, t, map, frame); banks(r, at, P); return true;
      case 'Z': grass(); return true;
      case 'N': return true;      // the house paints this
      case ':': {
        r(0, 0, 16, 16, t.snow ? '#e4e2d8' : '#ead9ac');
        for (let i = 0; i < 5; i++) r(Math.floor(noise(tx, ty, i) * 15), Math.floor(noise(ty, tx, i + 5) * 15), 1, 1, i % 2 ? '#d4bf8c' : '#f6ebc8');
        if (at(-1, 0) === '~') r(0, 0, 2, 16, '#f8f4e4'); if (at(1, 0) === '~') r(14, 0, 2, 16, '#f8f4e4'); if (at(0, 1) === '~') r(0, 14, 16, 2, '#f8f4e4');
        return true;
      }
      case 'r': gravel(); return true;      // raked
      case '_': {
        r(0, 0, 16, 16, '#b0814e'); for (let i = 3; i < 16; i += 4) r(0, i, 16, 1, '#8a6038'); r(Math.floor(noise(tx, ty) * 12), 0, 1, 16, '#9a6c40');
        if (at(-1, 0) === '~') r(0, 0, 2, 16, '#6a4428'); if (at(1, 0) === '~') r(14, 0, 2, 16, '#6a4428'); if (at(0, 1) === '~') { r(0, 13, 16, 3, '#6a4428'); r(2, 13, 2, 3, '#4a2f1c'); r(12, 13, 2, 3, '#4a2f1c'); } if (at(0, -1) === '~') r(0, 0, 16, 1, '#6a4428');
        return true;
      }
      case 'Y': { const a = t.snow ? '#dfe4e6' : '#c4bcae'; for (let i = 0; i < 4; i++) { r(0, i * 4, 16, 3, shade(a, 1.04 - i * 0.02)); r(0, i * 4 + 3, 16, 1, '#8f877a'); } if (!'YS='.includes(at(-1, 0))) r(0, 0, 1, 16, '#8f877a'); if (!'YS='.includes(at(1, 0))) r(15, 0, 1, 16, '#8f877a'); return true; }
      case 'R': {
        const up = at(0, -1) === 'R', low = at(0, 1) !== 'R', a = t.town === 'sheffield' ? '#8c8272' : '#8a8a90', d = shade(a, 0.78), l = shade(a, 1.18);
        if (!up && at(-1, 0) !== 'R' && at(1, 0) !== 'R' && low) { grass(); r(2, 12, 13, 3, 'rgba(30,24,50,0.2)'); r(3, 4, 10, 10, a); r(1, 7, 14, 7, a); r(4, 4, 6, 2, l); r(3, 6, 3, 2, l); r(3, 12, 12, 2, d); r(9, 8, 1, 4, d); if (t.snow) { r(3, 3, 9, 3, '#f8fbfc'); r(2, 6, 5, 1, '#f8fbfc'); } return true; }
        r(0, 0, 16, 16, a);
        for (let i = 0; i < 3; i++) { const q = Math.floor(noise(tx, ty, i) * 12), w = 2 + Math.floor(noise(ty, tx, i) * 5); r(q, 3 + i * 5, w + 2, 1, d); r(q, 4 + i * 5, 1, 3, d); r(q + 2, 1 + i * 5, w, 1, l); }
        if (!up) { r(0, 0, 16, 4, t.snow ? '#f8fbfc' : P.grass); r(0, 4, 16, 2, l); for (let i = 1; i < 16; i += 5) r(i, 4, 2, 1 + (i % 2), t.snow ? '#f8fbfc' : P.grassD); }
        if (noise(tx, ty, 6) > 0.86) { r(3, 7, 9, 3, t.snow ? '#f8fbfc' : '#6a9a58'); r(5, 6, 5, 1, t.snow ? '#ffffff' : '#84b46c'); }
        if (low) r(0, 13, 16, 3, d); if (at(-1, 0) !== 'R') r(0, 0, 1, 16, d); if (at(1, 0) !== 'R') r(15, 0, 1, 16, d);
        return true;
      }
      case 'W': { const a = t.west ? '#a89c88' : '#a8a69c'; r(0, 0, 16, 16, a); for (let j = 2; j < 16; j += 5) { r(0, j, 16, 1, shade(a, 0.78)); for (let i = (j % 2) * 4; i < 16; i += 8) r(i, j + 1, 1, 4, shade(a, 0.78)); } if (at(0, -1) !== 'W') r(0, 0, 16, 3, t.snow ? '#f8fbfc' : shade(a, 1.18)); if (at(0, 1) !== 'W') r(0, 14, 16, 2, shade(a, 0.62)); return true; }
      case 'B': case 'U': grass(); return true;
      case 'P': {
        if (t.snow) { r(0, 0, 16, 16, '#dfe8ec'); for (let i = 2; i < 16; i += 5) { r(0, i, 16, 1, '#c4d2d8'); for (let k = (i % 2) * 2; k < 16; k += 5) r(k, i - 1, 1, 2, '#a89a70'); } }
        else if (t.west) { r(0, 0, 16, 16, '#9a7a52'); for (let i = 1; i < 16; i += 5) { r(0, i, 16, 3, '#6aa04c'); for (let k = 1; k < 16; k += 4) r(k, i, 2, 1, '#8cc068'); } }
        else { r(0, 0, 16, 16, '#7fb4b4'); for (let i = 1; i < 16; i += 5) for (let k = (i % 2) * 2; k < 16; k += 4) { r(k, i, 1, 3, '#5f9a48'); r(k + 1, i + 1, 1, 2, '#86c060'); } if (frame) r(5 + (tx % 3) * 3, 4, 3, 1, '#a8d4d4'); }
        const ridge = t.snow ? '#c8bca4' : '#a88a5c'; if (at(0, -1) !== 'P') r(0, 0, 16, 2, ridge); if (at(0, 1) !== 'P') r(0, 14, 16, 2, ridge); if (at(-1, 0) !== 'P') r(0, 0, 2, 16, ridge); if (at(1, 0) !== 'P') r(14, 0, 2, 16, ridge);
        return true;
      }
      case 'M': grass(); r(1, 13, 14, 2, 'rgba(30,24,50,0.18)'); r(1, 4, 14, 9, t.snow ? '#5f8f78' : '#4f8a48'); r(0, 6, 16, 6, t.snow ? '#5f8f78' : '#4f8a48'); r(2, 5, 4, 2, '#74b060'); r(8, 6, 5, 2, '#74b060'); r(1, 11, 14, 2, '#3c6e3c'); if (t.snow) { r(2, 3, 11, 3, '#f8fbfc'); r(1, 5, 5, 1, '#f8fbfc'); } else if (noise(tx, ty) > 0.5) { r(4, 8, 2, 2, '#f0a0b8'); r(10, 9, 2, 2, '#f8e080'); } return true;
      case 'F': grass(); r(0, 6, 16, 2, '#9a6c40'); r(0, 10, 16, 2, '#9a6c40'); r(2, 3, 3, 11, '#b08050'); r(10, 3, 3, 11, '#b08050'); r(2, 3, 3, 1, t.snow ? '#ffffff' : '#c89860'); r(10, 3, 3, 1, t.snow ? '#ffffff' : '#c89860'); return true;
      case 'j': if (t.paved) slab('#c2beba', '#a8a4a0'); else grass(); r(1, 12, 14, 3, 'rgba(30,24,50,0.2)'); r(1, 4, 14, 3, '#b08050'); r(1, 8, 14, 3, '#c89860'); r(2, 11, 2, 3, '#5a3a28'); r(12, 11, 2, 3, '#5a3a28'); r(1, 7, 14, 1, '#7a5232'); return true;
      case 'l': {
        r(0, 0, 16, 16, '#5aa0a0'); r(2 + (tx % 3) * 3, 3, 5, 1, '#86c4bc');
        const a = Math.floor(noise(tx, ty) * 6), b = Math.floor(noise(ty, tx) * 6);
        r(a, b + 3, 7, 4, '#5a9a50'); r(a + 1, b + 2, 5, 1, '#78b868'); r(a + 4, b + 5, 3, 1, '#4a8444'); r(9 - a / 2, 11, 5, 3, '#68a858');
        if (noise(tx, ty, 4) > 0.35) { r(a + 2, b + 1, 3, 2, '#f4a8c8'); r(a + 3, b, 1, 1, '#ffe0ec'); }
        if (noise(tx, ty, 8) > 0.62) { const k = frame ? 2 : 0; r(4 + k, 8, 5, 2, '#f07838'); r(9 + k, 8, 1, 2, '#ffffff'); r(3 + k, 9, 1, 1, '#ffffff'); }
        return true;
      }
      case '"': grass(); for (let i = 0; i < 6; i++) { const a = Math.floor(noise(tx, ty, i) * 13), b = Math.floor(noise(ty, tx, i + 3) * 12); r(a, b, 3, 2, i % 2 ? '#a86aa8' : '#8a5494'); r(a + 1, b, 1, 1, '#d89ad0'); r(a, b + 2, 3, 1, '#6a7a48'); } return true;
      case 'i': A.tile(c, '=', tx, ty, t, map, frame); r(0, 4, 16, 1, '#6a6a72'); r(0, 11, 16, 1, '#6a6a72'); for (let i = 2; i < 16; i += 5) r(i, 3, 2, 10, 'rgba(90,64,44,0.35)'); return true;
      case 'q': {      // hot spring
        r(0, 0, 16, 16, '#8cc4cc'); r((3 + tx * 5 + (frame ? 3 : 0)) % 11, 5, 5, 1, '#c8ecec'); r((8 + tx * 3) % 11, 11, 4, 1, '#b0dce0');
        const k = '#8a8a90', e = (a, b) => at(a, b) !== 'q'; if (e(0, -1)) for (let i = 0; i < 16; i += 6) { r(i, 0, 5, 4, k); r(i, 0, 5, 1, '#b4b4b8'); } if (e(0, 1)) for (let i = 2; i < 16; i += 6) r(i, 12, 5, 4, k); if (e(-1, 0)) { r(0, 1, 4, 6, k); r(0, 9, 3, 6, k); } if (e(1, 0)) { r(12, 2, 4, 6, k); r(13, 10, 3, 5, k); }
        return true;
      }
      default: return false;
    }
  }

  /* Bamboo and garden pines: taller than their tile, like the trees. */
  function plant(c, ch, tx, ty, t) {
    if (ch === 'K') { A.tree(c, tx, ty, { ...t, tree: t.tree === 'oak' ? 'pine' : 'oak' }); return; }
    const r = pen(c, tx * 16, ty * 16 - 12);
    if (ch === 'B') {
      [[2, 0], [7, 3], [12, 1]].forEach(([a, b], i) => { const g = ['#7ab858', '#5f9c48', '#8cc868'][i]; r(a, b, 2, 27 - b, g); for (let j = b + 5; j < 26; j += 6) r(a, j, 2, 1, '#3f6e34'); r(a - 2, b + 2, 3, 2, '#94cc70'); r(a + 2, b + 5, 3, 2, '#6aa850'); r(a - 1, b + 9, 2, 1, '#94cc70'); });
      return;
    }
    r(7, 16, 3, 12, '#6a4630'); r(5, 20, 3, 2, '#6a4630');
    [[3, 2, 10, 5], [0, 8, 9, 5], [7, 11, 9, 5]].forEach(([a, b, w, h]) => { r(a + 1, b, w - 2, h, '#3f7a54'); r(a, b + 1, w, h - 2, '#3f7a54'); r(a + 2, b, w - 4, 1, '#62a070'); r(a + 1, b + h - 1, w - 2, 1, '#2c5a40'); if (t.snow) r(a + 1, b, w - 2, 2, '#f8fbfc'); });
  }

  /* ---------- Houses ---------- */
  const STYLE = {
    jp: { roofs: ['#4a5468', '#5c4c46', '#46585a', '#565064'], walls: ['#f0e6d0', '#e0cfae', '#f4efe2', '#c8a67c'], beam: '#7a5232' },
    city: { roofs: ['#6a7888', '#7a6a68', '#5c6a72'], walls: ['#d4dce0', '#e4d8c8', '#c4ccd8', '#dcc4bc'], beam: '#566470' },
    timber: { roofs: ['#50545e', '#5c5048', '#a84c38'], walls: ['#f6f2e8', '#f4ead4', '#ece4d4'], beam: '#33302e' },
    stone: { roofs: ['#a85a3c', '#8a4c38', '#5a6478'], walls: ['#d8c8a8', '#e4cfa4', '#cdb894', '#dcb898'], beam: '#8a7656' },
    brick: { roofs: ['#4c4a52', '#5a5050', '#44505a'], walls: ['#b0583e', '#a04c38', '#bc6c4c'], beam: '#e4dcc8' }
  };
  const DOORS = ['#34558a', '#8a3a30', '#3f6b4a', '#7a5232', '#5a4a7a'];
  function house(c, [bx, by, bw, door, rows = 4], t, seed) {
    const x = bx * 16, y = by * 16, W = bw * 16, H = rows * 16, r = pen(c, x, y), S = STYLE[t.style], pick = (l, n) => l[Math.floor(noise(seed, n) * l.length)];
    const roof = pick(S.roofs, 2), wall = pick(S.walls, 5), B = S.beam, dx = door * 16, top = 24;
    c.fillStyle = 'rgba(30,24,50,0.2)'; c.fillRect(x + W, y + 16, 6, H - 14); c.fillRect(x + 4, y + H, W, 3);
    r(0, top, W, H - top, wall);
    if (t.style === 'city' && rows > 4) return tower(r, W, H, dx, wall, seed);
    if (t.style === 'brick') for (let j = 27; j < H; j += 4) for (let i = (j / 4) % 2 ? 0 : 4; i < W; i += 8) r(i, j, 1, 3, shade(wall, 0.8));
    if (t.style === 'stone') for (let j = 29; j < H; j += 7) for (let i = (j % 2) * 5; i < W; i += 11) r(i, j, 4, 1, shade(wall, 0.9));
    if (t.style === 'timber') { for (let i = 0; i < W; i += 12) r(i, top, 2, H - top, B); r(0, 42, W, 2, B); for (let i = 2; i < W - 12; i += 24) for (let k = 0; k < 10; k++) { r(i + k, 30 + k, 2, 1, B); r(i + 22 - k, 30 + k, 2, 1, B); } }
    if (t.style === 'jp') { if (noise(seed, 9) > 0.45) { r(0, 50, W, H - 50, '#a87c50'); for (let i = 0; i < W; i += 4) r(i, 50, 1, H - 50, '#8a6038'); } else { r(0, 34, W, H - 34, '#8a6444'); for (let i = 1; i < W; i += 3) r(i, 34, 1, H - 34, '#6e4c32'); } r(0, 48, W, 2, B); }
    r(0, top, 2, H - top, B); r(W - 2, top, 2, H - top, B); r(0, H - 2, W, 2, shade(B, 0.7));
    // Roof.
    const gable = t.west && noise(seed, 3) > 0.5;
    if (gable) { for (let j = 0; j < 26; j++) { const w = Math.round((W + 6) * (0.16 + j / 31)), a = Math.round((W - w) / 2); r(a, j, w, 1, j > 22 ? shade(roof, 0.7) : j % 5 === 4 ? shade(roof, 1.2) : roof); } const m = Math.round(W / 2); r(m - 5, 9, 10, 11, wall); r(m - 3, 11, 6, 7, '#34404c'); r(m - 2, 12, 4, 5, '#f4d888'); }
    else { r(-3, 4, W + 6, 20, roof); r(1, 0, W - 2, 4, roof); for (let j = 3; j < 22; j += 5) r(-3, j, W + 6, 1, shade(roof, 1.25)); for (let i = 1; i < W; i += 6) r(i, 4, 1, 19, shade(roof, 0.86)); r(-3, 23, W + 6, 2, shade(roof, 0.6)); if (t.style === 'jp') { r(-2, 0, 4, 4, shade(roof, 0.8)); r(W - 2, 0, 4, 4, shade(roof, 0.8)); } }
    if (t.snow) { r(gable ? W / 2 - 8 : -3, 1, gable ? 16 : W + 6, 8, '#f8fbfc'); if (!gable) for (let i = 0; i < W; i += 9) r(i, 9, 5, 3, '#f8fbfc'); }
    if (t.west && noise(seed, 4) > 0.3) { const a = gable ? Math.round(W * 0.66) : W - 15, b = gable ? 0 : -5; r(a, b, 7, 12, '#8a5a48'); r(a - 1, b - 2, 9, 3, '#6a4034'); }
    // Windows and the door.
    const shut = t.style === 'timber' ? '#4a7a50' : t.style === 'stone' ? pick(['#6a86a0', '#7a9a80', '#a86a5a'], 7) : null;
    for (let i = 0; i < bw; i++) if (i !== door) { r(i * 16 + 4, 32, 8, 10, '#34404c'); r(i * 16 + 5, 33, 6, 8, t.style === 'jp' ? '#f8f0d8' : '#f4d888'); r(i * 16 + 7, 32, 1, 10, '#34404c'); if (t.style === 'jp') r(i * 16 + 4, 36, 8, 1, '#34404c'); if (shut) { r(i * 16 + 1, 32, 3, 10, shut); r(i * 16 + 12, 32, 3, 10, shut); } if (t.west && noise(seed, i + 20) > 0.5) { r(i * 16 + 3, 43, 10, 2, '#5a8a48'); r(i * 16 + 4, 42, 2, 2, '#e86868'); r(i * 16 + 9, 42, 2, 2, '#f8f4f0'); } }
    const col = pick(DOORS, 6);
    r(dx + 1, 39, 14, H - 39, shade(B, 0.55));
    if (japan(t)) { r(dx + 2, 41, 12, H - 42, '#e8dcc0'); for (let i = 4; i < 14; i += 3) r(dx + i, 41, 1, H - 42, '#8a6038'); r(dx + 2, 49, 12, 1, '#8a6038'); r(dx + 2, H - 9, 12, 8, '#8a6038'); }
    else { r(dx + 3, 41, 10, H - 42, col); r(dx + 4, 43, 8, 5, shade(col, 1.3)); r(dx + 11, 52, 1, 2, '#f8d870'); }
    if (noise(seed, 8) > 0.4) { const px = dx + (door ? -9 : 18); r(px, H - 6, 6, 5, '#a85a3c'); r(px - 1, H - 11, 8, 5, '#5a9a50'); r(px + 1, H - 12, 2, 2, '#e88098'); }
  }
  /* Tokyo grows upwards. */
  function tower(r, W, H, dx, wall, seed) {
    r(0, 0, W, H, wall); r(0, 0, W, 4, shade(wall, 0.7)); r(W - 3, 0, 3, H, shade(wall, 0.85)); r(4, -5, 14, 6, '#7a8088'); r(W - 12, -9, 3, 10, '#5a6068');
    for (let j = 9; j < H - 24; j += 11) for (let i = 5; i < W - 8; i += 10) { const on = noise(i + seed, j) > 0.45; r(i, j, 7, 7, '#4a5a6a'); r(i + 1, j + 1, 5, 5, on ? '#f8e0a0' : '#8fb0c8'); }
    const neon = ['#e8587a', '#48b0d8', '#f0a030', '#58c088'][Math.floor(seed) % 4]; r(W - 11, 10, 8, H - 44, neon); for (let j = 14; j < H - 40; j += 9) { r(W - 9, j, 4, 1, '#fff'); r(W - 8, j + 2, 2, 3, '#fff'); }
    r(0, H - 23, W, 4, neon); for (let i = 0; i < W; i += 8) r(i, H - 23, 4, 4, '#fbf9f4');
    r(3, H - 18, W - 6, 15, '#3a4650'); r(4, H - 17, W - 8, 13, '#a8c8d8'); for (let i = 12; i < W - 6; i += 12) r(i, H - 17, 1, 13, '#3a4650'); r(dx + 2, H - 18, 12, 18, '#3a4650'); r(dx + 3, H - 17, 10, 17, '#cfe4ec'); r(dx + 8, H - 17, 1, 17, '#3a4650');
  }

  /* ---------- Sights ----------
     Each has a foot (Z: you can't walk there, z: the same on paving) and a
     picture that stands on it. `over` is drawn above everyone. */
  const bronze = look => { const p = A.person(look, 'down'), cv = A.canvas(16, 24), c = cv.getContext('2d', { willReadFrequently: true }); c.drawImage(p, 0, 0); const d = c.getImageData(0, 0, 16, 24); for (let i = 0; i < d.data.length; i += 4) if (d.data[i + 3]) { const v = (d.data[i] * 0.3 + d.data[i + 1] * 0.55 + d.data[i + 2] * 0.15) / 255, k = 0.25 + v * 0.75; d.data[i] = 150 * k; d.data[i + 1] = 140 * k; d.data[i + 2] = 110 * k; } c.putImageData(d, 0, 0); return cv; };
  const plinth = (c, look, extra) => { const r = pen(c); r(1, 32, 18, 14, '#a8a69c'); r(0, 30, 20, 4, '#c0beb4'); r(4, 37, 12, 5, '#7a786e'); r(5, 39, 10, 1, '#d8d4c4'); c.drawImage(bronze(look), 2, 8); extra?.(r); };
  const roofRows = (r, cx, y, h, w0, w1, col, lift = 0) => { for (let j = 0; j < h; j++) { const w = Math.round(w0 + (w1 - w0) * Math.pow(j / (h - 1), 1.35)); r(Math.round(cx - w / 2), y + j, w, 1, j % 4 === 3 ? shade(col, 1.22) : col); } r(Math.round(cx - w1 / 2), y + h, w1, 2, shade(col, 0.6)); if (lift) { r(Math.round(cx - w1 / 2) - 2, y + h - 3, 5, 3, shade(col, 0.8)); r(Math.round(cx + w1 / 2) - 3, y + h - 3, 5, 3, shade(col, 0.8)); } };
  const STALLS = { fish: ['#34558a', ['#c8d0d8', '#e88878', '#a8b4c0']], green: ['#3f7a4a', ['#78b050', '#e8803c', '#8a5a98']], old: ['#7a5a8a', ['#a8683c', '#8a929a', '#c8a050']], sweet: ['#c84a5a', ['#f4c8d4', '#f8f0d8', '#a8c878']], tool: ['#b8743c', ['#c0c8d0', '#4a4a54', '#d8b078']] };

  const LM = {
    torii: { w: 48, h: 50, foot: ['Z.Z'], draw(c, t) { const r = pen(c), a = '#cc4630', d = '#8e2c20'; r(0, 3, 48, 4, INK); r(0, 1, 5, 3, INK); r(43, 1, 5, 3, INK); r(2, 7, 44, 4, a); r(5, 18, 38, 4, a); r(5, 21, 38, 1, d); [7, 35].forEach(x => { r(x, 11, 6, 38, a); r(x + 4, 11, 2, 38, d); r(x - 1, 44, 8, 6, INK); }); r(20, 9, 8, 11, INK); r(21, 10, 6, 9, '#e8c868'); if (t.snow) { r(0, 0, 48, 2, '#f8fbfc'); } } },
    pagoda: { w: 84, h: 142, foot: ['zzzz', 'zzzz'], draw(c) { const r = pen(c), cx = 42; r(40, 0, 4, 24, '#c8a040'); for (let i = 2; i < 22; i += 4) r(37, i, 10, 2, '#e0bc58'); for (let i = 4; i >= 0; i--) { const y = 138 - i * 24, w = 44 - i * 4; r(cx - w / 2, y - 14, w, 16, '#f0e6d0'); for (let k = 0; k <= 4; k++) r(Math.round(cx - w / 2 + k * (w - 3) / 4), y - 14, 3, 16, '#b8443c'); r(cx - w / 2, y, w, 2, '#8e2c20'); r(cx - 4, y - 9, 8, 11, '#6a3428'); roofRows(r, cx, y - 26, 11, w - 2, w + 36, '#4a5468', 1); } r(8, 138, 68, 4, '#a8a69c'); } },
    hall: { w: 144, h: 96, foot: ['zzzzzzzzz', 'zzzzzzzzz', 'zzzzzzzzz'], draw(c, t, o = {}) { const r = pen(c), p = o.red ? '#b8443c' : '#7a5232', roof = o.red ? '#6a7080' : '#4a5468'; r(8, 84, 128, 12, '#b8b4a8'); for (let i = 0; i < 3; i++) r(52, 84 + i * 4, 40, 3, '#d0ccc0'); r(16, 52, 112, 32, '#f0e6d0'); for (let i = 0; i < 8; i++) r(16 + i * 15.4 | 0, 52, 4, 32, p); r(16, 52, 112, 4, p); for (let i = 0; i < 7; i++) if (i !== 3) { r(21 + i * 15.4 | 0, 60, 10, 20, '#d8c8a0'); r(25 + i * 15.4 | 0, 60, 1, 20, p); } r(62, 58, 20, 26, '#3a2420'); roofRows(r, 72, 6, 44, 74, 142, roof, 1); r(36, 2, 72, 5, shade(roof, 0.75)); r(34, 0, 5, 7, '#c8a040'); r(105, 0, 5, 7, '#c8a040'); if (o.red) { r(63, 52, 18, 20, '#d84838'); r(63, 52, 18, 3, INK); r(63, 69, 18, 3, INK); r(70, 57, 4, 10, INK); } if (t.snow) for (let j = 0; j < 12; j++) r(36 - j * 0.6 | 0, 2 + j, 72 + j * 1.2 | 0, 1, '#f8fbfc'); } },
    shrine: { w: 112, h: 104, foot: ['ZZZZZZZ', 'ZZZZZZZ'], draw(c) { const r = pen(c), b = '#7c5c46'; r(8, 94, 96, 10, '#a8a69c'); r(18, 66, 76, 28, '#8a6444'); for (let i = 0; i < 6; i++) r(18 + i * 14.4 | 0, 66, 4, 28, '#5e3f2a'); r(46, 72, 20, 22, '#33221a'); r(40, 68, 32, 3, '#e8dcb8'); [44, 54, 64].forEach(x => { r(x, 71, 3, 7, '#fbf9f4'); r(x + 1, 76, 3, 4, '#fbf9f4'); }); roofRows(r, 56, 44, 20, 70, 110, b, 1); roofRows(r, 56, 28, 18, 44, 84, shade(b, 0.92), 1); roofRows(r, 56, 12, 16, 22, 58, b, 1); r(44, 8, 24, 5, '#54402f'); for (let k = 0; k < 9; k++) { r(56 - k, 46 + k, 2, 1, '#e0c078'); r(55 + k, 46 + k, 2, 1, '#e0c078'); } } },
    lighthouse: { w: 40, h: 78, foot: ['zz'], draw(c) { const r = pen(c); for (let j = 0; j < 46; j++) { const w = Math.round(17 + j * 0.34); r(20 - (w >> 1), 26 + j, w, 1, '#f6f6f2'); r(20 + (w >> 1) - 4, 26 + j, 4, 1, '#ccd4d8'); if (j % 6 === 0) r(20 - (w >> 1), 26 + j, w - 4, 1, '#dde2e2'); } r(10, 23, 20, 3, '#4a6a60'); r(13, 12, 14, 11, '#f8e8a0'); r(13, 12, 1, 11, '#4a6a60'); r(19, 12, 1, 11, '#4a6a60'); r(26, 12, 1, 11, '#4a6a60'); r(11, 8, 18, 4, '#4a7a6c'); r(14, 5, 12, 3, '#4a7a6c'); r(19, 0, 2, 5, '#4a6a60'); r(16, 58, 8, 14, '#4a6a60'); r(18, 36, 4, 6, '#34404c'); r(3, 70, 34, 8, '#a8a69c'); r(3, 70, 34, 2, '#c8c6bc'); } },
    stall: { w: 36, h: 36, foot: ['ZZ'], draw(c, t, o = {}) { const r = pen(c), [a, goods] = STALLS[o.k] || STALLS.green; r(3, 10, 2, 24, '#6a4428'); r(31, 10, 2, 24, '#6a4428'); r(2, 22, 32, 8, '#a87848'); r(2, 22, 32, 2, '#c89860'); r(3, 30, 30, 4, '#845a34'); for (let i = 0; i < 6; i++) { r(4 + i * 5, 18 - (i % 2), 4, 5, goods[i % 3]); r(4 + i * 5, 18 - (i % 2), 2, 1, shade(goods[i % 3], 1.3)); } for (let i = 0; i < 9; i++) r(i * 4, 4, 4, 9 + (i % 2), i % 2 ? '#fbf6ea' : a); r(0, 2, 36, 3, shade(a, 0.75)); if (t.snow) r(0, 0, 36, 3, '#f8fbfc'); } },
    castle: { w: 176, h: 138, foot: ['ZZZZZZZZZZZ', 'ZZZZZZZZZZZ', 'ZZZZZZZZZZZ'], draw(c) { const r = pen(c), s = '#b4a890', d = '#8e8470', roof = '#50545e';
      const wall = (x, y, w, h) => { r(x, y, w, h, s); for (let j = y + 4; j < y + h; j += 6) for (let i = x + (j % 4) * 2; i < x + w - 3; i += 10) r(i, j, 5, 1, d); r(x + w - 3, y, 3, h, d); };
      wall(112, 30, 40, 108); roofRows(r, 132, 4, 26, 4, 50, roof); r(131, 0, 2, 6, '#c8a040'); [44, 62, 82].forEach(y => { r(122, y, 5, 9, '#34404c'); r(136, y, 5, 9, '#34404c'); });
      wall(14, 66, 100, 72); roofRows(r, 64, 36, 30, 60, 110, roof); for (let i = 20; i < 108; i += 16) { r(i, 76, 8, 11, '#34404c'); r(i + 1, 77, 6, 9, '#f4d888'); } for (let i = 14; i < 114; i += 2) if (i % 12 < 2) r(i, 66, 2, 8, '#5a4636'); r(14, 90, 100, 2, '#5a4636'); [34, 62, 90].forEach(x => { r(x, 46, 8, 12, '#f4ead4'); roofRows(r, x + 4, 42, 5, 2, 12, roof); r(x + 2, 51, 4, 5, '#34404c'); });
      wall(0, 84, 22, 54); roofRows(r, 11, 60, 24, 2, 28, roof); wall(150, 92, 26, 46); for (let i = 150; i < 176; i += 8) r(i, 87, 5, 6, s); for (let i = 22; i < 112; i += 8) r(i, 104, 5, 5, s); r(22, 108, 90, 30, shade(s, 0.94)); for (let j = 112; j < 138; j += 6) for (let i = 24 + (j % 4) * 2; i < 108; i += 11) r(i, j, 6, 1, d);
      r(56, 112, 24, 26, '#5e5444'); r(59, 115, 18, 23, '#3a2c20'); for (let i = 60; i < 77; i += 4) r(i, 115, 1, 23, '#5a4030'); r(64, 98, 8, 10, '#b8443c'); r(66, 100, 4, 5, '#f0e0b0'); } },
    bridge: { w: 352, h: 150, over: true, foot: ['ZZ..................ZZ'], draw(c) { const r = pen(c), a = '#66707a', d = '#48525c'; r(0, 14, 352, 5, a); r(0, 18, 352, 2, d); r(0, 10, 352, 1, d); for (let i = 0; i < 352; i += 11) r(i, 10, 1, 5, d);
      const arch = x => 24 + Math.pow((x - 176) / 150, 2) * 112; for (let x = 26; x < 326; x++) { const y = Math.round(arch(x)); r(x, y, 1, 3, a); r(x, y + 9 + Math.round(Math.abs(x - 176) * 0.05), 1, 2, d); if (x % 16 === 0) { r(x, 19, 2, Math.max(0, y - 19), a); } if (x % 16 < 8) r(x, y + 3 + (x % 16), 1, 1, d); else r(x, y + 3 + (16 - x % 16), 1, 1, d); }
      [[2, 28], [322, 28]].forEach(([x, w]) => { for (let j = 19; j < 134; j++) { const k = Math.round(j * 0.05); r(x + 8 - k, j, 2, 1, a); r(x + w - 10 + k, j, 2, 1, a); if (j % 14 < 1) r(x + 8 - k, j, w - 16 + k * 2, 1, d); const z = j % 14; r(x + 8 + Math.round(z * (w - 16) / 14), j, 1, 1, d); } r(x - 2, 134, w + 4, 16, '#a89c88'); r(x - 2, 134, w + 4, 3, '#c8bca4'); }); } },
    mill: { w: 104, h: 84, foot: ['ZZZZZZ', 'ZZZZZZ'], wheel: [84, 54, 20], draw(c, t) { const r = pen(c); r(8, 36, 72, 48, t.style === 'timber' ? '#f4ead4' : '#c4b494'); if (t.style === 'timber') { for (let i = 8; i < 80; i += 14) r(i, 36, 3, 48, '#33302e'); r(8, 56, 72, 3, '#33302e'); } else for (let j = 42; j < 84; j += 7) for (let i = 8 + (j % 2) * 5; i < 76; i += 11) r(i, j, 5, 1, '#a4946e'); roofRows(r, 44, 6, 30, 46, 86, t.style === 'timber' ? '#50545e' : '#8a4c38'); [18, 46].forEach(x => { r(x, 42, 10, 10, '#34404c'); r(x + 1, 43, 8, 8, '#f4d888'); r(x + 4, 42, 1, 10, '#34404c'); }); r(30, 62, 14, 22, '#5a3a28'); r(32, 64, 10, 20, '#8a5c34'); r(54, 64, 18, 12, '#34404c'); r(55, 65, 16, 10, '#c8b890'); } },
    falls: { w: 80, h: 84, foot: ['RRRRR', 'RRRRR'], fall: [24, 10, 32, 74], draw(c, t) { const r = pen(c), a = '#8a8a90', d = '#66666e', l = '#a8a8ae'; for (let j = 0; j < 84; j++) { const k = Math.round(6 * Math.sin(j / 9) + 4 * Math.sin(j / 4)); r(0 + Math.max(0, 14 - j / 3 | 0), j, 24 + k - Math.max(0, 14 - j / 3 | 0), 1, j % 11 < 2 ? d : a); r(56 - k, j, 24 + k - Math.max(0, 12 - j / 3 | 0), 1, j % 13 < 2 ? d : a); } for (let i = 0; i < 16; i++) { r((i * 23) % 20, 8 + (i * 31) % 70, 6, 2, i % 2 ? l : d); r(60 + (i * 17) % 14, 6 + (i * 37) % 72, 5, 2, i % 2 ? l : d); } r(0, 0, 0, 0, a); [[6, 8], [14, 3], [60, 4], [68, 10]].forEach(([x, y]) => { r(x, y, 10, 6, t.snow ? '#f8fbfc' : '#5f9a50'); r(x + 2, y - 2, 6, 3, t.snow ? '#ffffff' : '#78b860'); }); } },
    pirou: { w: 112, h: 112, foot: ['zzzzzzz', 'zzzzzzz', 'zzzzzzz'], draw(c) { const r = pen(c), w = '#ecdcb8', b = '#6a4030', roof = '#8a4c38'; r(8, 84, 96, 28, '#c4b494'); for (let j = 88; j < 112; j += 7) for (let i = 8 + (j % 2) * 6; i < 100; i += 12) r(i, j, 6, 1, '#a4946e'); r(4, 44, 104, 42, w); for (let i = 4; i < 108; i += 13) r(i, 44, 3, 42, b); [44, 63, 83].forEach(y => r(4, y, 104, 3, b)); for (let i = 7; i < 100; i += 26) for (let k = 0; k < 16; k++) { r(i + Math.round(k * 0.62), 47 + k, 2, 1, b); r(i + 23 - Math.round(k * 0.62), 47 + k, 2, 1, b); }
      [[28, 48], [82, 48]].forEach(([cx, ww]) => { for (let j = 0; j < 36; j++) { const k = Math.round(ww * j / 36); r(cx - (k >> 1), 10 + j, k, 1, j % 9 < 2 ? b : w); r(cx - (k >> 1) - 4, 10 + j, 4, 1, roof); r(cx + (k >> 1), 10 + j, 4, 1, roof); } r(cx - 4, 26, 8, 10, '#34404c'); r(cx - 3, 27, 6, 8, '#f4d888'); }); r(50, 6, 14, 40, w); r(50, 20, 14, 2, b); r(50, 6, 2, 40, b); r(62, 6, 2, 40, b); roofRows(r, 57, -2 + 2, 10, 2, 20, roof); [14, 40, 66, 90].forEach(x => { r(x, 67, 9, 13, '#34404c'); r(x + 1, 68, 7, 11, '#f4d888'); r(x + 4, 67, 1, 13, '#34404c'); }); r(46, 90, 18, 22, '#3a2c20'); r(48, 92, 14, 20, '#7a5232'); r(20, 94, 12, 8, '#34404c'); r(80, 94, 12, 8, '#34404c'); } },
    factory: { w: 144, h: 124, foot: ['zzzzzzzzz', 'zzzzzzzzz'], smoke: [[22, 6], [122, 18]], draw(c, t, o = {}) { const r = pen(c), w = o.stone ? '#c0ac8c' : '#a85640', d = shade(w, 0.82); [[14, 8, 16, 92], [115, 20, 14, 80]].forEach(([x, y, a, h]) => { r(x, y, a, h, w); r(x + a - 4, y, 4, h, d); for (let j = y + 6; j < y + h; j += 7) r(x, j, a, 1, d); r(x - 2, y, a + 4, 4, shade(w, 0.66)); }); r(0, 72, 144, 52, w); for (let j = 74; j < 124; j += 4) for (let i = (j / 2) % 4 ? 0 : 5; i < 144; i += 10) r(i, j, 1, 3, d); for (let i = 0; i < 6; i++) { const x = i * 24; for (let j = 0; j < 18; j++) r(x, 54 + j, Math.round(24 * (j + 1) / 18), 1, j % 5 === 4 ? '#6c6a74' : '#4c4a52'); r(x, 56, 3, 16, '#a8c8d8'); } for (let i = 6; i < 138; i += 18) { if (i > 56 && i < 78) continue; r(i, 80, 12, 16, '#34404c'); r(i + 1, 81, 10, 14, '#f4c870'); r(i + 5, 80, 1, 16, '#34404c'); r(i, 87, 12, 1, '#34404c'); } r(58, 86, 28, 38, '#3a2c28'); r(61, 89, 10, 35, '#5a6a72'); r(73, 89, 10, 35, '#5a6a72'); } },
    glass: { w: 160, h: 68, foot: ['ZZZZZZZZZZ', 'ZZZZZZZZZZ'], draw(c) { const r = pen(c), g = '#b4dce4', l = '#dcf2f4', f = '#f6f8f4', bay = (x, y, w, h) => { r(x, y, w, h, g); for (let i = x; i <= x + w; i += 6) r(i, y, 1, h, f); for (let j = y; j < y + h; j += 8) r(x, j, w, 1, f); for (let i = x + 2; i < x + w - 4; i += 12) { r(i, y + h - 12, 4, 10, '#6aa860'); r(i + 1, y + h - 15, 2, 4, '#88c070'); r(i + 5, y + h - 8, 4, 6, '#4f8a48'); } r(x + 2, y + 2, 3, h - 6, l); }; bay(22, 34, 44, 28); bay(94, 34, 44, 28); [[0, 24], [64, 32], [136, 24]].forEach(([x, w]) => { const y = w > 24 ? 20 : 26; bay(x, y, w, 62 - y); for (let j = 0; j < 14; j++) { const k = Math.round(w * Math.sin((j + 2) / 15 * 1.57)); r(x + (w - k >> 1), y - 14 + j, k, 1, j % 5 === 4 ? f : g); } r(x + w / 2 - 1, y - 19, 2, 6, f); }); r(0, 62, 160, 6, '#c4b8a0'); r(74, 42, 12, 20, f); r(76, 44, 8, 18, '#8cb8c4'); } },
    millstone: { w: 18, h: 18, foot: ['Z'], draw(c) { const r = pen(c); r(3, 3, 12, 13, '#8c8272'); r(1, 5, 16, 9, '#8c8272'); r(4, 3, 8, 2, '#b0a690'); r(2, 5, 3, 4, '#b0a690'); r(7, 8, 4, 4, '#4a443c'); r(3, 13, 12, 3, '#6a6254'); r(0, 15, 18, 3, '#5f8a48'); r(13, 6, 2, 2, '#a8b868'); } },
    bessemer: { w: 52, h: 66, foot: ['zzz'], draw(c) { const r = pen(c); r(4, 54, 44, 12, '#7a7470'); r(6, 30, 6, 26, '#5a4a44'); r(40, 30, 6, 26, '#5a4a44'); r(2, 34, 48, 5, '#8a5a3c'); r(12, 16, 28, 36, '#33343c'); r(10, 22, 32, 24, '#33343c'); r(16, 10, 18, 8, '#33343c'); r(20, 4, 20, 8, '#3c3e48'); r(34, 3, 8, 6, '#23242a'); r(14, 18, 4, 28, '#54565f'); for (let j = 22; j < 48; j += 8) for (let i = 13; i < 40; i += 5) r(i, j, 1, 1, '#8a8c94'); r(16, 50, 20, 4, '#23242a'); } },
    skytree: { w: 72, h: 214, foot: ['zzzz', 'zzzz'], draw(c) { const r = pen(c), a = '#c4d4dc', d = '#93a8b4', cx = 36; r(35, 0, 2, 36, a); r(34, 20, 4, 18, d); for (let j = 38; j < 208; j++) { const w = Math.round(9 + Math.pow((j - 38) / 170, 1.5) * 40); r(cx - (w >> 1), j, 2, 1, a); r(cx + (w >> 1) - 2, j, 2, 1, d); r(cx - 2, j, 4, 1, d); const z = (j % 12) / 12, k = Math.round(z * (w / 2 - 2)); r(cx - (w >> 1) + k, j, 1, 1, a); r(cx + (w >> 1) - k - 1, j, 1, 1, a); if (j % 12 === 0) r(cx - (w >> 1), j, w, 1, d); } [[56, 30, 9], [92, 40, 12]].forEach(([y, w, h]) => { r(cx - w / 2, y, w, h, '#e4eef2'); r(cx - w / 2 + 2, y + 3, w - 4, 3, '#5a88a8'); r(cx - w / 2 + 2, y + h, w - 4, 2, d); }); r(2, 202, 68, 12, '#a8b4bc'); r(2, 202, 68, 3, '#dce6ea'); for (let i = 6; i < 66; i += 7) r(i, 206, 5, 6, '#5a88a8'); } },
    gate: { w: 96, h: 84, foot: ['zz..zz'], over: false, draw(c) { const r = pen(c), a = '#b8443c', d = '#8e2c20'; r(6, 36, 22, 44, a); r(68, 36, 22, 44, a); [6, 24, 68, 86].forEach(x => r(x, 36, 4, 48, d)); r(11, 46, 12, 28, '#3a4a3c'); r(73, 46, 12, 28, '#3a4a3c'); r(14, 50, 6, 20, '#78a070'); r(76, 50, 6, 20, '#c87858'); r(4, 80, 26, 4, '#a8a69c'); r(66, 80, 26, 4, '#a8a69c'); r(4, 32, 88, 6, a); roofRows(r, 48, 6, 26, 54, 94, '#5a6474', 1); r(20, 3, 56, 4, '#454d5a'); } , top(c) { const r = pen(c); r(36, 36, 24, 30, '#d8402c'); r(34, 40, 28, 22, '#d8402c'); r(36, 36, 24, 3, INK); r(36, 63, 24, 3, INK); for (let j = 42; j < 62; j += 4) r(34, j, 28, 1, '#b02e20'); r(44, 42, 8, 2, INK); r(47, 42, 2, 18, INK); r(42, 48, 12, 2, INK); r(44, 54, 8, 2, INK); } },
    chefhouse: { w: 88, h: 150, foot: ['zzzzz', 'zzzzz', 'zzzzz'], draw(c) { const r = pen(c); r(4, 70, 80, 80, '#d8c8b0'); r(4, 70, 80, 4, '#a89880'); for (let j = 80; j < 124; j += 14) for (let i = 10; i < 78; i += 14) { r(i, j, 10, 8, '#4a5a6a'); r(i + 1, j + 1, 8, 6, '#8fb0c8'); } r(4, 126, 80, 5, '#3f7a4a'); for (let i = 4; i < 84; i += 8) r(i, 126, 4, 5, '#fbf9f4'); r(8, 131, 72, 19, '#3a4650'); r(10, 133, 30, 15, '#cfe4ec'); r(50, 133, 28, 15, '#cfe4ec'); r(40, 131, 10, 19, '#8a5c34'); r(54, 138, 4, 8, '#8a929a'); r(62, 136, 4, 10, '#b8743c'); r(70, 139, 5, 7, '#8a929a');
      r(26, 34, 38, 36, '#f0c8a0'); r(22, 42, 46, 20, '#f0c8a0'); r(60, 36, 8, 32, '#dcae84'); r(30, 44, 6, 7, INK); r(52, 44, 6, 7, INK); r(31, 45, 2, 2, '#fff'); r(53, 45, 2, 2, '#fff'); r(28, 39, 10, 3, '#5a4030'); r(50, 39, 10, 3, '#5a4030'); r(41, 48, 7, 8, '#e0a880'); r(32, 57, 24, 5, '#5a4030'); r(29, 55, 6, 4, '#5a4030'); r(53, 55, 6, 4, '#5a4030'); r(38, 63, 12, 3, '#a4484a'); r(20, 26, 50, 10, '#f6f4ee'); r(20, 34, 50, 3, '#d8d2c4'); r(16, 6, 24, 22, '#ffffff'); r(36, 2, 24, 26, '#ffffff'); r(54, 8, 20, 20, '#f2efe8'); r(34, 12, 2, 16, '#dcd6ca'); r(54, 12, 2, 16, '#dcd6ca'); r(28, 68, 34, 6, '#f6f4ee'); r(40, 68, 10, 8, '#b8443c'); } },
    kappa: { w: 20, h: 40, foot: ['z'], draw(c) { const r = pen(c), g = '#e0b038', d = '#b08420', l = '#f8dc78'; r(1, 30, 18, 10, '#8a8680'); r(0, 28, 20, 3, '#b0aca4'); r(6, 14, 8, 12, g); r(5, 25, 3, 4, d); r(12, 25, 3, 4, d); r(3, 15, 3, 7, d); r(14, 13, 3, 5, d); r(16, 6, 1, 14, l); r(4, 5, 12, 9, g); r(5, 4, 10, 2, '#a8d8e0'); r(3, 3, 14, 2, l); r(2, 6, 2, 5, d); r(6, 7, 2, 2, INK); r(12, 7, 2, 2, INK); r(7, 10, 6, 3, l); r(8, 11, 4, 1, d); r(7, 16, 2, 6, l); } },
    teaman: { w: 20, h: 46, foot: ['Z'], draw(c) { plinth(c, { skin: 1, hair: 'shaved', hairColor: 0, top: 'samue', topColor: 2, eyes: 0, face: 'calm', hat: 'none', body: 'average' }, r => { r(7, 22, 6, 4, '#4a4438'); r(8, 21, 4, 1, '#6a8a48'); }); } },
    smithman: { w: 24, h: 46, foot: ['Z'], draw(c) { plinth(c, { skin: 1, hair: 'topknot', hairColor: 0, top: 'samue', topColor: 2, eyes: 0, face: 'determined', hat: 'none', body: 'broad' }, r => { r(18, 12, 2, 12, '#6a5c44'); r(16, 9, 7, 4, '#7c7460'); }); } },
    carrier: { w: 24, h: 50, foot: ['Z'], draw(c) { c.translate(0, 4); plinth(c, { skin: 1, hair: 'bun', hairColor: 0, top: 'apron', topColor: 2, eyes: 0, face: 'happy', hat: 'none', body: 'average' }, r => { r(2, 1, 17, 8, '#857a5c'); r(1, 0, 19, 2, '#a89c78'); for (let i = 4; i < 18; i += 3) r(i, 3, 1, 5, '#6a6048'); r(5, -3, 2, 4, '#c8c4b0'); r(10, -4, 2, 5, '#c8c4b0'); r(14, -3, 2, 4, '#c8c4b0'); }); c.setTransform(1, 0, 0, 1, 0, 0); } },
    bear: { w: 80, h: 58, foot: ['ZZZZZ', 'ZZZZZ'], draw(c) { const r = pen(c), s = '#a89c88', d = '#857a68'; r(8, 20, 64, 36, d); r(2, 26, 76, 24, d); r(10, 22, 60, 24, '#4a443c'); r(6, 27, 68, 16, '#4a443c'); r(8, 16, 64, 6, s); r(2, 22, 8, 8, s); r(70, 22, 8, 8, s); r(2, 44, 76, 12, s); r(8, 54, 64, 4, d); for (let j = 47; j < 56; j += 4) for (let i = 4 + (j % 3) * 3; i < 74; i += 9) r(i, j, 5, 1, d); r(32, 12, 16, 26, '#4c3c34'); r(30, 18, 20, 16, '#4c3c34'); r(33, 4, 14, 11, '#4c3c34'); r(31, 2, 5, 5, '#4c3c34'); r(44, 2, 5, 5, '#4c3c34'); r(37, 9, 6, 5, '#8a7060'); r(39, 9, 2, 2, INK); r(35, 7, 2, 2, INK); r(43, 7, 2, 2, INK); r(36, 20, 8, 12, '#66524a'); r(28, 20, 4, 12, '#3c2e28'); r(48, 20, 4, 12, '#3c2e28'); r(33, 37, 5, 5, '#3c2e28'); r(42, 37, 5, 5, '#3c2e28'); } },
    paper: { w: 52, h: 36, foot: ['ZZZ'], draw(c) { const r = pen(c); [0, 18, 36].forEach((x, i) => { r(x + 1, 4, 14, 28, '#a87848'); r(x + 2, 5 + i, 12, 22, '#fbf8ee'); r(x + 2, 5 + i, 12, 1, '#ffffff'); r(x + 4, 10, 6, 1, '#e8e0cc'); r(x + 6, 17, 6, 1, '#e8e0cc'); r(x + 2, 32, 2, 4, '#6a4428'); r(x + 12, 32, 2, 4, '#6a4428'); }); r(0, 30, 52, 2, '#845a34'); } },
    sins: { w: 64, h: 92, foot: ['zzzz', 'zzzz'], draw(c) { const r = pen(c), w = '#e0c898', b = '#5e3a2a'; r(4, 66, 56, 26, '#b8a888'); r(2, 24, 60, 44, w); for (let i = 2; i < 62; i += 11) r(i, 24, 3, 44, b); r(2, 43, 60, 4, b); r(2, 64, 60, 5, b); for (let j = 0; j < 22; j++) { const k = 8 + Math.round(j * 2.5); r(32 - (k >> 1), 2 + j, k, 1, j % 5 === 4 ? '#a86048' : '#8a4c38'); } for (let i = 0; i < 7; i++) { const x = 4 + i * 8; r(x, 62, 6, 9, '#8a5c3c'); r(x + 1, 63, 4, 4, '#c89868'); r(x + 2, 64, 1, 1, INK); r(x + 4, 64, 1, 1, INK); r(x + 1, 68, 4, 2, '#6a4028'); } [12, 34].forEach(x => { r(x, 29, 9, 12, '#34404c'); r(x + 1, 30, 7, 10, '#f4d888'); r(x + 4, 29, 1, 12, '#34404c'); }); r(24, 72, 16, 20, '#3a2c20'); r(26, 74, 12, 18, '#8a3a30'); } },
    view: { w: 20, h: 30, foot: ['Z'], draw(c) { const r = pen(c); r(8, 14, 4, 14, '#5a6068'); r(5, 27, 10, 3, '#4a5058'); r(3, 6, 14, 8, '#7a8490'); r(1, 7, 4, 6, '#5a6068'); r(15, 7, 4, 6, '#34404c'); r(4, 7, 10, 2, '#a8b4c0'); } },
    sign: { w: 18, h: 24, foot: ['Z'], draw(c) { const r = pen(c); r(3, 10, 2, 13, '#6a4428'); r(13, 10, 2, 13, '#6a4428'); r(0, 2, 18, 12, '#6a4428'); r(1, 3, 16, 10, '#f4ead0'); r(3, 5, 7, 1, '#8a7a68'); r(3, 7, 9, 1, '#8a7a68'); r(3, 9, 5, 1, '#8a7a68'); r(11, 8, 5, 4, '#c8392c'); r(12, 9, 3, 2, '#f4ead0'); } },
    boat: { w: 56, h: 32, foot: ['...'], draw(c) { const r = pen(c); r(2, 16, 52, 3, '#f4ead4'); r(4, 19, 48, 5, '#4a7a8a'); r(8, 24, 40, 4, '#35606e'); r(16, 8, 16, 9, '#f6f2e8'); r(14, 6, 20, 3, '#b8443c'); r(19, 11, 4, 4, '#4a7088'); r(26, 11, 4, 4, '#4a7088'); r(42, 0, 2, 17, '#6a4630'); r(38, 20, 3, 3, '#f4ead4'); r(0, 28, 56, 2, 'rgba(255,255,255,0.35)'); } },
    yakata: { w: 76, h: 40, foot: ['....'], draw(c) { const r = pen(c); r(2, 26, 72, 4, '#8a5c34'); r(5, 30, 66, 6, '#6a4428'); r(10, 12, 56, 15, '#f0e6d0'); for (let i = 12; i < 64; i += 8) { r(i, 15, 6, 9, '#f8d880'); r(i + 3, 15, 1, 9, '#7a5232'); } r(7, 8, 62, 5, '#5a4a40'); r(7, 7, 62, 1, '#7a6a5c'); for (let i = 8; i < 68; i += 8) { r(i, 13, 5, 6, '#d8483c'); r(i, 15, 5, 1, '#f0705c'); } r(0, 36, 76, 2, 'rgba(255,255,255,0.35)'); } },
    ukai: { w: 68, h: 40, foot: ['....'], fire: [60, 8], draw(c) { const r = pen(c); r(0, 26, 66, 3, '#a87848'); r(3, 29, 60, 5, '#845a34'); r(7, 34, 50, 2, '#6a4428'); r(58, 10, 1, 17, '#3a3a44'); r(55, 9, 8, 5, '#3a3a44'); [[14, 0], [36, 1]].forEach(([x, k]) => { r(x, 12, 9, 15, k ? '#3c4a5c' : '#33343c'); r(x + 1, 6, 7, 7, '#f0c8a0'); r(x - 1, 4, 11, 3, '#33343c'); r(x + 1, 2, 7, 3, '#33343c'); r(x - 1, 22, 11, 5, '#c8a868'); }); [[26, 20], [48, 21], [6, 20]].forEach(([x, y]) => { r(x, y, 6, 6, '#23242a'); r(x + 4, y - 5, 2, 6, '#23242a'); r(x + 6, y - 5, 3, 1, '#e8b040'); }); r(0, 36, 68, 2, 'rgba(255,255,255,0.35)'); } },
    vend: { w: 18, h: 30, foot: ['z'], draw(c) { const r = pen(c); r(1, 2, 16, 27, '#d8402c'); r(1, 2, 16, 2, '#f0705c'); r(3, 5, 9, 13, '#dceef4'); ['#5a9a50', '#d8a030', '#4a78b0', '#b84a5a', '#5a9a50', '#8a5a98'].forEach((k, i) => r(4 + (i % 3) * 3, 6 + Math.floor(i / 3) * 6, 2, 4, k)); r(13, 7, 3, 3, '#33343c'); r(13, 12, 3, 2, '#f8d870'); r(4, 21, 9, 4, '#33343c'); r(1, 28, 16, 2, '#8e2c20'); } },
    bike: { w: 24, h: 18, foot: ['Z'], draw(c) { const r = pen(c), w = x => { [[2, 0, 4, 1], [1, 1, 1, 1], [6, 1, 1, 1], [0, 2, 1, 4], [7, 2, 1, 4], [1, 6, 1, 1], [6, 6, 1, 1], [2, 7, 4, 1]].forEach(([a, b, p, q]) => r(x + a, 9 + b, p, q, '#33343c')); r(x + 3, 12, 2, 2, '#8a929a'); }; w(0); w(15); for (let i = 0; i < 8; i++) { r(4 + i, 12 - Math.round(i * 0.9), 2, 1, '#3f7a8a'); r(12 + i, 6 + Math.round(i * 0.8), 2, 1, '#3f7a8a'); } r(7, 6, 10, 1, '#3f7a8a'); r(11, 13, 2, 1, '#3f7a8a'); r(5, 4, 5, 2, '#5a3a28'); r(16, 2, 2, 5, '#8a929a'); r(15, 1, 5, 1, '#33343c'); r(18, 5, 5, 4, '#c89860'); } },
    truck: { w: 46, h: 32, foot: ['zzz'], draw(c) { const r = pen(c); r(0, 6, 28, 18, '#f0eee6'); r(0, 6, 28, 2, '#ffffff'); r(3, 11, 22, 7, '#4a90b0'); r(6, 13, 9, 3, '#f0eee6'); r(28, 11, 16, 13, '#e8e4da'); r(31, 12, 11, 7, '#8fb0c8'); r(36, 12, 1, 7, '#e8e4da'); r(0, 24, 45, 3, '#5a5e66'); r(42, 20, 3, 3, '#f8d870'); [6, 33].forEach(x => { r(x, 23, 8, 8, '#26272d'); r(x + 2, 25, 4, 4, '#9aa0a8'); }); } },
    phone: { w: 20, h: 40, foot: ['Z'], draw(c) { const r = pen(c), a = '#c8302a'; r(2, 2, 16, 37, a); r(3, 0, 14, 2, a); r(2, 4, 16, 1, '#8e1e1a'); r(4, 1, 12, 2, '#f4f0e4'); for (let j = 0; j < 5; j++) for (let i = 0; i < 3; i++) r(4 + i * 4 + (i > 0 ? 1 : 0), 8 + j * 5, 3, 4, '#b4d4dc'); r(1, 37, 18, 3, '#33302e'); } },
    post: { w: 16, h: 28, foot: ['Z'], draw(c, t) { const r = pen(c), a = t.style === 'timber' || t.style === 'stone' ? '#e8b830' : '#c8302a'; r(3, 3, 10, 22, a); r(2, 2, 12, 3, shade(a, 0.85)); r(4, 0, 8, 2, a); r(5, 8, 6, 1, INK); r(5, 11, 6, 5, '#f4f0e4'); r(2, 24, 12, 3, '#33302e'); } },
    well: { w: 26, h: 34, foot: ['Z'], draw(c, t) { const r = pen(c); r(3, 8, 2, 14, '#6a4428'); r(21, 8, 2, 14, '#6a4428'); roofRows(r, 13, 0, 8, 8, 26, t.snow ? '#e4ecf0' : '#7a5a42'); r(5, 11, 16, 2, '#8a5c34'); r(12, 13, 1, 7, '#e0d0b0'); r(11, 18, 4, 4, '#8a5c34'); r(1, 21, 24, 12, '#a8a69c'); r(3, 22, 20, 3, '#33404c'); for (let i = 2; i < 24; i += 6) r(i, 27, 4, 1, '#8a8880'); for (let i = 5; i < 24; i += 6) r(i, 30, 4, 1, '#8a8880'); } },
    barrel: { w: 20, h: 22, foot: ['Z'], draw(c) { const r = pen(c); [[1, 6, 9], [10, 7, 9]].forEach(([x, y, w]) => { r(x, y, w, 14, '#a87440'); r(x, y + 3, w, 1, '#4a4a54'); r(x, y + 10, w, 1, '#4a4a54'); r(x + 1, y, w - 2, 2, '#c89860'); r(x + 3, y + 2, 1, 11, '#8a5c34'); }); r(6, 0, 9, 8, '#a87440'); r(7, 0, 7, 2, '#c89860'); r(6, 4, 9, 1, '#4a4a54'); } },
    hay: { w: 32, h: 26, foot: ['ZZ'], draw(c, t) { const r = pen(c); for (let j = 0; j < 22; j++) { const w = Math.round(30 * Math.sqrt(1 - ((21 - j) / 23) ** 2)); r(16 - (w >> 1), 3 + j, w, 1, j % 4 === 2 ? '#c8a03c' : '#e0bc58'); } r(8, 9, 5, 1, '#f4dc88'); r(18, 6, 6, 1, '#f4dc88'); if (t.snow) r(8, 2, 16, 4, '#f8fbfc'); } },
    fountain: { w: 48, h: 44, foot: ['zzz', 'zzz'], jet: [24, 8], draw(c) { const r = pen(c), a = '#b8b0a0', d = '#8f877a'; r(4, 24, 40, 18, a); r(1, 27, 46, 12, a); r(5, 26, 38, 10, '#5898c8'); r(9, 28, 10, 1, '#a8d4ec'); r(26, 32, 12, 1, '#a8d4ec'); r(1, 36, 46, 4, d); r(4, 40, 40, 3, d); r(21, 14, 6, 18, a); r(15, 13, 18, 4, a); r(17, 13, 14, 2, '#8cc0e0'); r(21, 30, 6, 2, d); } },
    jizo: { w: 30, h: 24, foot: ['ZZ'], draw(c, t) { const r = pen(c); [1, 11, 21].forEach((x, i) => { r(x, 9, 8, 13, '#a8a69c'); r(x + 1, 3, 6, 7, '#b8b6ac'); r(x + 2, 6, 1, 1, INK); r(x + 5, 6, 1, 1, INK); r(x, 10, 8, 5, '#c8392c'); r(x + 2, 15, 4, 1, '#8e2c20'); r(x - 1, 21, 10, 3, '#8a8880'); if (t.snow) r(x, 1, 8, 3, '#f8fbfc'); else if (i === 1) r(x + 1, 2, 6, 2, '#c8392c'); }); } },
    lanterns: { w: 84, h: 64, over: true, foot: ['Z....Z'], draw(c) { const r = pen(c); r(1, 6, 3, 58, '#6a4428'); r(80, 6, 3, 58, '#6a4428'); for (let i = 0; i < 78; i++) r(3 + i, 9 + Math.round(7 * Math.sin(i / 78 * Math.PI)), 1, 1, INK); for (let i = 0; i < 7; i++) { const x = 7 + i * 10.6 | 0, y = 11 + Math.round(7 * Math.sin((x + 2) / 80 * Math.PI)), k = i % 2 ? '#fbf6ea' : '#d8402c'; r(x, y, 7, 9, k); r(x + 1, y - 1, 5, 1, INK); r(x + 1, y + 9, 5, 1, INK); r(x, y + 3, 7, 1, shade(k, 0.85)); r(x, y + 6, 7, 1, shade(k, 0.85)); } } },
    kite: { w: 44, h: 54, sky: true, foot: ['.'], draw(c, t, o = {}) { const r = pen(c), a = o.c || '#c8392c'; for (let j = 0; j < 54; j++) { const w = j < 14 ? 16 + j * 2 : j < 40 ? 44 : 44 - (j - 39) * 2; r(22 - (w >> 1), j, w, 1, '#fbf6ea'); r(22 - (w >> 1), j, 2, 1, INK); r(22 + (w >> 1) - 2, j, 2, 1, INK); } r(14, 0, 16, 2, INK); r(14, 52, 16, 2, INK); r(8, 15, 28, 11, a); r(12, 30, 20, 12, '#34558a'); r(16, 19, 4, 3, '#fbf6ea'); r(26, 19, 4, 3, '#fbf6ea'); r(17, 34, 11, 3, '#fbf6ea'); } }
  };
  const lmCache = new Map();
  function sight(kind, t, o = {}) {
    const key = `${kind}|${t.style}|${t.snow ? 1 : 0}|${JSON.stringify(o)}`;
    if (!lmCache.has(key)) { const L = LM[kind], cv = A.canvas(L.w, L.h); L.draw(cv.getContext('2d'), t, o); let top = null; if (L.top) { top = A.canvas(L.w, L.h); L.top(top.getContext('2d'), t, o); } lmCache.set(key, { cv, top, L }); }
    return lmCache.get(key);
  }

  /* ---------- Things that move ---------- */
  function wheel(c, x, y, R, a) { c.fillStyle = '#5a3a28'; for (let i = 0; i < 8; i++) { const k = a + i * Math.PI / 4, dx = Math.cos(k), dy = Math.sin(k); for (let d = 2; d < R; d += 1.5) c.fillRect(Math.round(x + dx * d) - 1, Math.round(y + dy * d) - 1, 2, 2); c.fillStyle = '#8a5c34'; c.fillRect(Math.round(x + dx * R) - 3, Math.round(y + dy * R) - 3, 6, 6); c.fillStyle = '#5a3a28'; } for (let i = 0; i < 40; i++) { const k = i / 40 * Math.PI * 2; c.fillRect(Math.round(x + Math.cos(k) * (R - 3)) - 1, Math.round(y + Math.sin(k) * (R - 3)) - 1, 2, 2); } c.fillStyle = '#33302e'; c.fillRect(x - 3, y - 3, 6, 6); }
  function fall(c, x, y, w, h, s) { c.fillStyle = '#a8dcec'; c.fillRect(x, y, w, h); c.fillStyle = '#e8f8fc'; for (let i = 0; i < 9; i++) { const a = x + (i * 7) % w, o = ((s * 46 + i * 17) % h) | 0, l = 10 + (i % 3) * 5; c.fillRect(a, y + o, 2, Math.min(l, h - o)); } c.fillStyle = 'rgba(255,255,255,0.85)'; for (let i = 0; i < 7; i++) { const k = Math.sin(s * 5 + i * 2) * 2; c.fillRect(x - 3 + i * (w / 6) + k | 0, y + h - 5 + (i % 3), 5, 4); } }

  const critter = new Map();
  function animal(kind, f = 0, coat = 0) {
    const key = kind + f + coat;
    if (!critter.has(key)) {
      const big = kind === 'cow' ? 30 : 24, cv = A.canvas(big, 18), c = cv.getContext('2d', { willReadFrequently: true }), r = pen(c);
      if (kind === 'cat') { const [a, b] = [['#e0a050', '#f4d8a8'], ['#4a464e', '#f4f1ea'], ['#f4f1ea', '#e0a050'], ['#8a8a94', '#c8c8d0'], ['#3a3438', '#3a3438'], ['#c87838', '#3a3438'], ['#d8c8b0', '#6a5040'], ['#b0a08c', '#f4f1ea']][coat % 8]; r(8, 8, 8, 7, a); r(7, 10, 10, 5, a); r(9, 11, 5, 4, b); r(7, 3, 9, 7, a); r(7, 1, 2, 3, a); r(14, 1, 2, 3, a); r(9, 6, 1, 2, INK); r(13, 6, 1, 2, INK); r(11, 8, 1, 1, '#e88098'); r(17, f ? 6 : 8, 2, f ? 8 : 6, a); r(18, f ? 5 : 7, 2, 2, b); r(8, 14, 2, 2, b); r(13, 14, 2, 2, b); }
      if (kind === 'swan') { r(4, 8, 14, 6, '#ffffff'); r(3, 10, 16, 3, '#ffffff'); r(15, 6, 5, 3, '#e8eef2'); r(4, 2, 3, 8, '#ffffff'); r(3, 1, 4, 3, '#ffffff'); r(1, 2, 2, 2, '#f0a030'); r(3, 2, 1, 1, INK); r(6, 9, 9, 1, '#dce6ec'); }
      if (kind === 'sheep') { r(6, 5, 12, 8, '#f2eee2'); r(5, 7, 14, 5, '#f2eee2'); r(8, 4, 7, 2, '#fffdf4'); r(3, f ? 7 : 5, 5, 5, '#3a3438'); r(4, f ? 8 : 6, 1, 1, '#fff'); r(7, 13, 2, 3, '#3a3438'); r(15, 13, 2, 3, '#3a3438'); }
      if (kind === 'cow') { r(6, 3, 18, 9, '#a04c30'); r(5, 5, 20, 6, '#a04c30'); r(10, 3, 6, 5, '#8a3c26'); r(1, f ? 6 : 3, 7, 6, '#a04c30'); r(1, f ? 9 : 6, 3, 3, '#e8c8b0'); r(1, f ? 4 : 1, 2, 2, '#f4ead4'); r(6, f ? 4 : 1, 2, 2, '#f4ead4'); r(4, f ? 7 : 4, 1, 1, INK); r(7, 12, 3, 4, '#8a3c26'); r(20, 12, 3, 4, '#8a3c26'); r(25, 5, 1, 7, '#8a3c26'); }
      if (kind === 'bird') { r(8, 8, 5, 4, '#8a6444'); r(6, 6, 4, 4, '#a87c54'); r(5, 8, 1, 1, '#e8b040'); r(7, 7, 1, 1, INK); if (f) { r(9, 4, 6, 3, '#6a4a34'); r(12, 3, 4, 2, '#6a4a34'); } else r(12, 9, 4, 2, '#6a4a34'); }
      const d = c.getImageData(0, 0, big, 18).data, on = (x, y) => x >= 0 && y >= 0 && x < big && y < 18 && d[(y * big + x) * 4 + 3] > 0;
      c.fillStyle = INK; for (let y = 0; y < 18; y++) for (let x = 0; x < big; x++) if (!on(x, y) && (on(x - 1, y) || on(x + 1, y) || on(x, y - 1) || on(x, y + 1))) c.fillRect(x, y, 1, 1);
      critter.set(key, cv);
    }
    return critter.get(key);
  }

  /* ---------- Fish: [shape, back, belly, mark, pattern] ---------- */
  const fishCache = new Map();
  function fish(f, dark = false) {
    const key = f.id + dark;
    if (!fishCache.has(key)) {
      const cv = A.canvas(56, 30), c = cv.getContext('2d', { willReadFrequently: true }), r = pen(c), [shape, back, belly, mark, pat] = f.art;
      const body = (x0, x1, top, bot) => { for (let x = x0; x < x1; x++) { const k = (x - x0) / (x1 - x0), a = Math.round(top(k)), b = Math.round(bot(k)); r(x, 15 - a, 1, a + b, back); r(x, 15 + Math.round(b * 0.15), 1, Math.max(0, b - Math.round(b * 0.15)), belly); r(x, 15 - a, 1, 1, shade(back, 0.8)); } };
      const bow = (h, p = 0.36) => k => h * Math.pow(Math.sin(Math.PI * Math.pow(k, Math.log(0.5) / Math.log(p))), 0.8);
      if (shape === 'eel') { for (let x = 4; x < 52; x++) { const y = 15 + Math.round(4 * Math.sin(x / 7)), h = x < 10 ? 2 + (x - 4) / 3 | 0 : x > 44 ? 2 : 4; r(x, y - h + 1, 1, h, back); r(x, y + 1, 1, Math.max(1, h - 2), belly); if (x > 12 && x % 2) r(x, y - h, 1, 1, shade(back, 0.8)); } r(6, 18, 1, 1, '#fff'); }
      else if (shape === 'octopus') { r(20, 3, 16, 12, back); r(18, 6, 20, 8, back); r(22, 4, 5, 2, shade(back, 1.2)); for (let i = 0; i < 8; i++) { const x = 15 + i * 3.6 | 0; for (let j = 0; j < 12; j++) r(x + Math.round(2 * Math.sin(j / 2 + i)) + Math.round((i - 3.5) * j * 0.2), 14 + j, 3, 1, j % 3 ? back : belly); } r(23, 10, 2, 2, '#fff'); r(31, 10, 2, 2, '#fff'); r(24, 10, 1, 2, INK); r(32, 10, 1, 2, INK); }
      else if (shape === 'flat') { body(5, 44, bow(11, 0.46), bow(10, 0.46)); for (let x = 9; x < 42; x += 2) { r(x, 15 - Math.round(bow(11, 0.46)((x - 5) / 39)) - 2, 1, 2, shade(back, 0.75)); r(x, 15 + Math.round(bow(10, 0.46)((x - 5) / 39)), 1, 2, shade(back, 0.75)); } for (let i = 0; i < 16; i++) r(12 + (i * 11) % 28, 8 + (i * 7) % 14, 2, 2, mark); for (let j = 0; j < 8; j++) r(44 + j * 0.6 | 0, 15 - j, 4, 1, back), r(44 + j * 0.6 | 0, 15 + j, 4, 1, back); r(8, 11, 2, 2, '#fff'); r(12, 9, 2, 2, '#fff'); r(8, 11, 1, 1, INK); r(12, 9, 1, 1, INK); }
      else {
        const H = { slim: [5, 4], mid: [7, 6], deep: [10, 9], long: [5, 5], small: [4, 4] }[shape], x0 = { small: 14, long: 2 }[shape] ?? 5, x1 = { small: 40, long: 47 }[shape] ?? 44;
        for (let j = 0; j < 8; j++) { const w = 7 - (j > 4 ? 1 : 0); r(x1 - 2 + Math.round(j * 0.7), 15 - j, w, 1, shade(back, 0.9)); r(x1 - 2 + Math.round(j * 0.7), 15 + j, w, 1, shade(back, 0.9)); }
        const m = (x0 + x1) / 2 | 0, fx = shape === 'long' ? x1 - 13 : m - 3; for (let i = 0; i < 9; i++) r(fx + i, 15 - H[0] - 4 + (i >> 1), 1, 5, mark && pat === 'fin' ? mark : shade(back, 0.75)); r(m + 2, 15 + H[1] - 2, 6, 4, pat === 'fin' ? mark : shade(back, 0.85)); r(x0 + 12, 15 + H[1] - 1, 5, 3, pat === 'fin' ? mark : shade(back, 0.85));
        body(x0, x1, bow(H[0], shape === 'long' ? 0.5 : 0.36), bow(H[1], shape === 'long' ? 0.5 : 0.36));
        if (pat === 'spots') for (let i = 0; i < 17; i++) r(x0 + 10 + (i * 7) % (x1 - x0 - 16), 15 - H[0] + 2 + (i * 5) % (H[0] + 1), 1 + (i % 2), 1 + (i % 3 ? 0 : 1), mark);
        if (pat === 'bars') for (let i = 0; i < 6; i++) { const x = x0 + 11 + i * 5; r(x, 15 - Math.round(bow(H[0])((x - x0) / (x1 - x0))) + 1, 2, H[0] + 2, mark); }
        if (pat === 'line') r(x0 + 8, 14, x1 - x0 - 12, 1, mark);
        if (pat === 'patch') { r(x0 + 9, 15 - H[0] + 1, 8, 5, mark); r(x0 + 22, 15 - H[0] + 2, 9, 6, mark); r(x1 - 6, 11, 4, 4, mark); }
        if (pat === 'dot') r(x0 + 13, 11, 3, 3, mark);
        if (pat === 'beard') [[0, 2], [2, 4], [4, 3]].forEach(([a, b]) => { r(x0 - 1 + a, 18, 1, b + 2, mark); });
        r(x0 + 9, 12, 1, 6, shade(back, 0.7)); r(x0 + 4, 12, 3, 3, '#fff'); r(x0 + 4, 13, 2, 2, INK); r(x0, 16, 4, 1, shade(back, 0.55));
      }
      const d = c.getImageData(0, 0, 56, 30), p = d.data, on = (x, y) => x >= 0 && y >= 0 && x < 56 && y < 30 && p[(y * 56 + x) * 4 + 3] > 0, edge = [];
      for (let y = 0; y < 30; y++) for (let x = 0; x < 56; x++) if (!on(x, y) && (on(x - 1, y) || on(x + 1, y) || on(x, y - 1) || on(x, y + 1))) edge.push([x, y]);
      if (dark) { c.globalCompositeOperation = 'source-in'; c.fillStyle = '#b8a890'; c.fillRect(0, 0, 56, 30); c.globalCompositeOperation = 'source-over'; c.fillStyle = '#8a7a68'; } else c.fillStyle = INK;
      edge.forEach(([x, y]) => c.fillRect(x, y, 1, 1));
      fishCache.set(key, cv.toDataURL());
    }
    return fishCache.get(key);
  }

  /* A red stamp from any picture: dark parts become ink. */
  function stamp(src, sx, sy, sw, sh, on = true) {
    const N = 44, cv = A.canvas(N, N), c = cv.getContext('2d', { willReadFrequently: true });
    c.imageSmoothingEnabled = true; c.fillStyle = '#fff'; c.fillRect(0, 0, N, N);
    if (src) { const k = Math.min(36 / sw, 36 / sh), w = sw * k, h = sh * k; c.drawImage(src, sx, sy, sw, sh, (N - w) / 2, (N - h) / 2, w, h); }
    const d = c.getImageData(0, 0, N, N), p = d.data, lum = [], ink = on ? [196, 48, 40] : [176, 160, 140];
    for (let i = 0; i < p.length; i += 4) lum.push(p[i] * 0.35 + p[i + 1] * 0.5 + p[i + 2] * 0.15);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const i = y * N + x, R = Math.hypot(x - 21.5, y - 21.5), l = lum[i], e = Math.abs(l - (lum[i + 1] ?? l)) + Math.abs(l - (lum[i + N] ?? l));
      let a = 0; if (R < 22 && R > 19.6) a = 1; else if (R < 18.5 && src) a = l < 92 ? 1 : e > 38 ? 1 : l < 150 ? ((x + y) % 2 ? 0.75 : 0.25) : l < 205 ? ((x % 2 + y % 2) === 0 ? 0.55 : 0) : 0;
      if (a && on && noise(x, y, 3) > 0.93) a *= 0.3;
      p[i * 4] = ink[0]; p[i * 4 + 1] = ink[1]; p[i * 4 + 2] = ink[2]; p[i * 4 + 3] = a * 255;
    }
    c.putImageData(d, 0, 0);
    return cv.toDataURL();
  }

  return { tile, plant, house, sight, LM, wheel, fall, animal, fish, stamp };
})();
