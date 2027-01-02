/* The Knife Journey: sharpening, drawn in whole pixels.
   The bench, the tub, the stone, the knife and the meters are painted on a small
   canvas and then shown larger, so that every pixel is as big as a pixel of the
   chef's hands. Words are written on top, sharp. Used by game-hone.js. */
const Pixels = (() => {
  'use strict';
  const INK = '#2b2430';
  const rgb = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16)), mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k), css = a => `rgb(${a.map(Math.round).join()})`;
  const lim = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const hash = (x, y = 0) => { let n = (x * 374761393 + y * 668265263) >>> 0; n = Math.imul(n ^ n >>> 13, 1274126177) >>> 0; return ((n ^ n >>> 16) >>> 0) / 4294967296; };
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + 0.5) / 16), bay = (x, y) => BAYER[(y & 3) * 4 + (x & 3)];
  const canvas = (w, h) => { const cv = document.createElement('canvas'); cv.width = Math.max(1, w); cv.height = Math.max(1, h); return cv; };

  /* ---------- A small canvas under the words ---------- */
  function layer(st, text) {
    const cv = canvas(1, 1), c = cv.getContext('2d'); let P = 2.5, words = [];
    return {
      c, get P() { return P; }, get w() { return cv.width; }, get h() { return cv.height; },
      /* size: screen points for each millimetre of the hands. */
      begin(size) {
        const r = st.c.getTransform().a || 1; P = Math.max(1, Math.round(size * 2.5 * r)) / r;
        const w = Math.ceil(st.w / P), h = Math.ceil(st.h / P); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
        c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.clearRect(0, 0, w, h); c.imageSmoothingEnabled = false; words = []; return c;
      },
      say(...a) { words.push(a); },
      show() { const o = st.c; o.save(); o.imageSmoothingEnabled = false; o.drawImage(cv, 0, 0, cv.width * P, cv.height * P); o.restore(); for (const a of words) text(o, ...a); words = []; }
    };
  }

  /* ---------- Simple shapes, without soft edges ---------- */
  const rect = (c, x, y, w, h, col) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
  function rrect(c, x, y, w, h, r, col) {
    x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h); r = Math.min(r, w >> 1, h >> 1); c.fillStyle = col;
    for (let i = 0; i < r; i++) { const q = Math.round(r - Math.sqrt(r * r - (r - i - 0.5) ** 2)); c.fillRect(x + q, y + i, w - q * 2, 1); c.fillRect(x + q, y + h - 1 - i, w - q * 2, 1); }
    c.fillRect(x, y + r, w, h - r * 2);
  }
  function disc(c, x, y, r, col) { c.fillStyle = col; for (let j = -Math.ceil(r); j <= r; j++) { const q = r * r - j * j; if (q < 0) continue; const k = Math.floor(Math.sqrt(q)); c.fillRect(Math.round(x) - k, Math.round(y) + j, k * 2 + 1, 1); } }
  function ring(c, x, y, r, w, col, part = null) {
    x = Math.round(x); y = Math.round(y); c.fillStyle = col; const R = Math.ceil(r + w);
    for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) { const d = Math.hypot(i, j); if (Math.abs(d - r) > w / 2 + 0.05 && !part) continue; if (part && !part(Math.atan2(j, i), d)) continue; c.fillRect(x + i, y + j, 1, 1); }
  }
  /* An arrow head that points up (-1) or down (1). */
  const chevron = (c, x, y, n, d, col) => { c.fillStyle = col; for (let i = -n; i <= n; i++) c.fillRect(Math.round(x) + i, Math.round(y) + d * (n - Math.abs(i)) - 1, 1, 3); };

  /* ---------- The bench with the tub, the rubber mat and the holder ---------- */
  function bench(w, h, B, [, low]) {
    const cv = canvas(w, h), c = cv.getContext('2d'), L = B.x - (B.sw >> 1);
    const wood = ['#3b291e', '#433024', '#38261b', '#402d21'], board = 27;
    for (let i = 0, x = (w >> 1) % board - board; x < w; x += board, i++) {
      rect(c, x, 0, board, h, wood[i % 4]); rect(c, x, 0, 1, h, '#21150f'); rect(c, x + 1, 0, 1, h, '#50392b');
      for (let n = 0; n < h / 9; n++) { const a = x + 3 + Math.floor(hash(i, n) * (board - 5)), y = Math.floor(hash(n, i + 40) * h), l = 4 + Math.floor(hash(n + 9, i) * 24); rect(c, a, y, 1, l, n % 3 ? '#33221a' : '#4a3427'); }
      const k = Math.floor(hash(i, 77) * h * 1.6); if (k < h - 8) { rect(c, x + 11, k, 5, 9, '#2c1d15'); rect(c, x + 12, k + 1, 3, 7, '#4a3427'); rect(c, x + 13, k + 3, 1, 3, '#2c1d15'); }
    }
    const tw = Math.min(w - 8, B.tw), tx = B.x - (tw >> 1), ty = B.y - 13, th = B.sh + 24;
    rrect(c, tx + 1, ty + 4, tw, th, 10, 'rgba(16,9,7,0.45)');
    rrect(c, tx - 1, ty - 1, tw + 2, th + 2, 11, INK); rrect(c, tx, ty, tw, th, 10, '#a4b8bc'); rrect(c, tx + 1, ty + 1, tw - 1, th - 1, 9, '#869da2'); rrect(c, tx + 3, ty + 3, tw - 6, th - 6, 8, '#4f656c');
    rrect(c, tx + 4, ty + 5, tw - 7, th - 8, 7, '#647d84');
    for (let y = ty + 8; y < ty + th - 6; y++) for (let x = tx + 6; x < tx + tw - 6; x++) { const k = (x - tx) / tw * 0.55 + (y - ty) / th * 0.6; if (k > 0.55 + bay(x, y) * 0.5) rect(c, x, y, 1, 1, '#728b91'); }
    // Water that ran off, on the floor of the tub.
    for (let n = 0; n < 16; n++) { const side = n % 2, x = side ? L + B.sw + 15 + hash(n, 3) * (tx + tw - L - B.sw - 24) : tx + 6 + hash(n, 3) * (L - tx - 24), y = ty + 10 + hash(n, 8) * (th - 24), q = 1 + Math.floor(hash(n, 5) * 3); if (x > L - 15 && x < L + B.sw + 14) continue; rect(c, x, y, q + 1, q, '#566e76'); rect(c, x, y, q, 1, '#a9c4ca'); }
    const mx = L - 11, mw = B.sw + 22, my = B.y - 8, mh = B.sh + 14;
    rrect(c, mx, my, mw, mh, 3, INK); rrect(c, mx + 1, my + 1, mw - 2, mh - 2, 2, '#1d1f22');
    for (let y = my + 4; y < my + mh - 4; y += 4) for (const x of [mx + 3, mx + 7, mx + mw - 9, mx + mw - 5]) { rect(c, x, y, 2, 2, '#34393e'); rect(c, x, y, 1, 1, '#474d53'); }
    for (const y of [my + 2, my + mh - 6]) { rrect(c, L - 2, y, B.sw + 4, 5, 1, INK); rect(c, L - 1, y + 1, B.sw + 2, 3, '#3c4045'); rect(c, L - 1, y + 1, B.sw + 2, 1, '#5b6168'); }
    rrect(c, L - 1, B.y - 1, B.sw + 2, B.sh + 4, 2, INK); rect(c, L, B.y + 2, B.sw, B.sh, low); rect(c, L, B.y + B.sh, B.sw, 2, css(mix(rgb(low), rgb(INK), 0.35)));
    return cv;
  }

  /* ---------- The stone: dry, damp or wet, and the dark film of steel ---------- */
  function stone() {
    const cv = canvas(1, 1), c = cv.getContext('2d'); let w = 0, h = 0, wet, dirt, grain, pic, pen, look = null, kind = null, dirty = true, drips = [];
    const size = (W, H) => {
      if (W === w && H === h) return;
      const a = new Float32Array(W * H), b = new Float32Array(W * H);
      if (w) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const q = Math.floor(y * h / H) * w + Math.floor(x * w / W); a[y * W + x] = wet[q]; b[y * W + x] = dirt[q]; }
      w = W; h = H; wet = a; dirt = b; cv.width = W; cv.height = H; pic = c.createImageData(W, H); pen = new Uint32Array(pic.data.buffer); kind = null; dirty = true;
    };
    /* The pattern of each stone, as steps of colour. */
    function pattern(grit) {
      grain = new Uint8Array(w * h); const rough = { 120: 0.3, 220: 0.24, 400: 0.18, 800: 0.1, 1000: 0.07, 2000: 0.05, 3000: 0.04, strop: 0.14 }[grit] ?? 0.025;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const n = hash(x + 7, y + 13); let g = (x / w + y / h) * 0.5 > 0.3 + bay(x, y) * 0.5 ? 1 : 0;
        if (n < rough * 0.5) g = 2; else if (n > 1 - rough * 0.5) g = 3;
        if (grit === 'diamond') g = (x + (Math.floor(y / 4) % 2) * 3) % 6 < 2 && y % 4 < 2 ? 2 : n > 0.97 ? 3 : 0;
        if (grit === 'hana') { const q = Math.sin(y * 0.13 + Math.sin(x * 0.07) * 1.9 + x * 0.02); if (q > 0.955) g = 2; else if (q < -0.97) g = 3; }
        if (grit === 'strop') { if ((x === 2 || x === w - 3) && y % 5 < 3) g = 3; else if (x === 2 || x === w - 3) g = 2; }
        if (x === 0 || y === 0) g = 3; if (x === w - 1 || y === h - 1) g = 2;
        grain[y * w + x] = g;
      }
      kind = grit; dirty = true;
    }
    function colours([top, low], leather) {
      const T = rgb(top), Lo = rgb(low), base = [T, mix(T, Lo, 0.5), mix(Lo, rgb(INK), 0.16), mix(T, [255, 255, 255], 0.28)], water = [14, 34, 40], film = leather ? [34, 28, 24] : [27, 32, 34], out = [];
      for (let s = 0; s < 5; s++) for (let g = 0; g < 4; g++) for (let d = 0; d < 5; d++) {
        let q = base[g]; if (s === 1) q = mix(q, water, 0.17); if (s === 2) q = mix(q, water, 0.38); if (s === 3) q = mix(mix(q, water, 0.2), [214, 240, 244], 0.24); if (s === 4) q = mix(q, [236, 250, 252], 0.8);
        q = mix(q, film, [0, 0.24, 0.44, 0.63, 0.78][d] * (s > 2 ? 0.7 : 1)); out.push((255 << 24 | Math.round(q[2]) << 16 | Math.round(q[1]) << 8 | Math.round(q[0])) >>> 0);
      }
      return out;
    }
    let pal, palKey = '';
    return {
      size, get w() { return w; }, get h() { return h; },
      /* One squeeze of the bottle. Most of it lands in the middle, drops fly further. */
      spray(x, y, R) {
        for (let j = Math.floor(y - R * 2); j <= y + R * 2; j++) for (let i = Math.floor(x - R * 2); i <= x + R * 2; i++) {
          if (i < 0 || j < 0 || i >= w || j >= h) continue; const d = Math.hypot(i - x, j - y) / R, q = j * w + i;
          if (d < 0.74 + Math.random() * 0.16) wet[q] = 1; else if (d < 1.9 && Math.random() < (1.9 - d) * 0.2) { wet[q] = Math.min(1, wet[q] + 0.75); if (i + 1 < w && Math.random() < 0.6) wet[q + 1] = Math.min(1, wet[q + 1] + 0.6); if (j + 1 < h && Math.random() < 0.5) wet[q + w] = Math.min(1, wet[q + w] + 0.6); }
        }
        for (let n = 0; n < 2; n++) drips.push({ x: Math.round(x + (Math.random() - 0.5) * R), y: y + R * 0.6, left: 6 + Math.random() * 14 }); dirty = true;
      },
      /* Water runs down a little. When the stone is wet enough, it finds the last dry places too. */
      flow(dt, all) {
        for (const p of drips) { const to = p.y + dt * 34; for (let y = Math.floor(p.y); y <= to; y++) if (y >= 0 && y < h && p.x >= 0 && p.x < w) { wet[y * w + p.x] = 1; if (p.x + 1 < w) wet[y * w + p.x + 1] = Math.max(0.6, wet[y * w + p.x + 1]); dirty = true; } p.left -= to - p.y; p.y = to; }
        drips = drips.filter(p => p.left > 0);
        if (all) for (let i = 0; i < wet.length; i++) if (wet[i] < 1) { wet[i] = Math.min(1, wet[i] + dt * 0.9); dirty = true; }
      },
      cover() { let n = 0; for (let i = 0; i < wet.length; i++) if (wet[i] > 0.5) n++; return wet.length ? n / wet.length : 0; },
      /* Which part is the driest? For playing with the keyboard. */
      driest(R) { let best = [w / 2, h / 2], most = -1; for (let n = 0; n < 40; n++) { const x = R * 0.6 + Math.random() * (w - R * 1.2), y = R * 0.6 + Math.random() * (h - R * 1.2); let dry = 0; for (let k = 0; k < 30; k++) { const a = k * 2.4, r = R * 0.8 * Math.sqrt(k / 30), i = Math.round(x + Math.cos(a) * r), j = Math.round(y + Math.sin(a) * r); if (i >= 0 && j >= 0 && i < w && j < h && wet[j * w + i] < 0.5) dry++; } if (dry > most) { most = dry; best = [x, y]; } } return best; },
      /* A streak of dark film. way: which way the knife went. */
      streak(x, y, wide, long, a, way) {
        for (let n = 0; n < long; n++) { const k = n / long, j = Math.round(y - way * n), f = (k < 0.35 ? k / 0.35 : (1 - k) / 0.65) * a; if (j < 0 || j >= h) continue; for (let i = Math.round(x - wide / 2); i < x + wide / 2; i++) if (i >= 0 && i < w) { const q = j * w + i; dirt[q] += (1 - dirt[q]) * f; } } dirty = true;
      },
      clean() { if (!w) return; dirt.fill(0); wet.fill(0); drips = []; dirty = true; },
      draw(to, x, y, cols, grit, now) {
        if (kind !== grit) pattern(grit); const key = cols.join() + grit; if (key !== palKey) { palKey = key; pal = colours(cols, grit === 'strop'); dirty = true; }
        const blink = Math.floor(now * 3); if (blink !== look) { look = blink; dirty = true; }
        if (dirty) {
          dirty = false;
          for (let j = 0, q = 0; j < h; j++) for (let i = 0; i < w; i++, q++) {
            const b = BAYER[(j & 3) * 4 + (i & 3)], v = wet[q]; let s = 0;
            if (v > 0.16 + b * 0.3) { s = v > 0.72 + b * 0.24 ? 2 : 1; if (s === 2) { const f = (i * 0.62 + j) % 74; if (f < 9 ? f > b * 3 && f < 9 - b * 3 : f > 13 && f < 15.5) s = 3; else if (((i * 73 + j * 151) % 397) === 0 && ((i + j + blink) % 5)) s = 4; } }
            const e = dirt[q] + (b - 0.5) * 0.2, d = e < 0.15 ? 0 : e < 0.34 ? 1 : e < 0.55 ? 2 : e < 0.77 ? 3 : 4;
            pen[q] = pal[(s * 4 + grain[q]) * 5 + d];
          }
          c.putImageData(pic, 0, 0);
        }
        to.drawImage(cv, x, y);
      }
    };
  }

  /* ---------- A knife in pixels, turned by a fixed angle ----------
     w, h: its size in pixels. ax, ay: the point that is held still, from 0 to 1. */
  const knives = new Map();
  function knife(img, w, h, ax, ay, angle = 0) {
    img.pixelId ||= ++knife.n; const key = [img.pixelId, w.toFixed(1), h.toFixed(1), ax.toFixed(3), ay.toFixed(3), angle.toFixed(3)].join();
    if (knives.has(key)) return knives.get(key); if (knives.size > 10) knives.clear();
    // Make it smaller in steps, so that no thin line gets lost.
    let from = img; while (from.width > w * 2.2) { const q = canvas(from.width >> 1, Math.max(1, from.height >> 1)), d = q.getContext('2d'); d.imageSmoothingQuality = 'high'; d.drawImage(from, 0, 0, q.width, q.height); from = q; }
    const R = Math.ceil(Math.hypot(Math.max(ax, 1 - ax) * w, Math.max(ay, 1 - ay) * h)) + 3, cv = canvas(R * 2, R * 2), c = cv.getContext('2d', { willReadFrequently: true });
    c.translate(R, R); c.rotate(angle); c.imageSmoothingQuality = 'high'; c.drawImage(from, -ax * w, -ay * h, w, h);
    const d = c.getImageData(0, 0, R * 2, R * 2), p = d.data, N = R * 2, full = (x, y) => x >= 0 && y >= 0 && x < N && y < N && p[(y * N + x) * 4 + 3] === 255, I = rgb(INK), edge = [];
    for (let i = 3; i < p.length; i += 4) p[i] = p[i] > 120 ? 255 : 0;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (full(x, y)) {
      const q = (y * N + x) * 4; if (!full(x - 1, y) || !full(x + 1, y) || !full(x, y - 1) || !full(x, y + 1)) edge.push(q);
      else for (let j = 0; j < 3; j++) p[q + j] = Math.min(255, Math.round(p[q + j] / 8) * 8);
    }
    // A line that is half steel and half ink becomes one or the other.
    for (let i = 0; i < p.length; i += 4) if (p[i + 3]) { const l = p[i] * 0.3 + p[i + 1] * 0.59 + p[i + 2] * 0.11, grey = Math.max(p[i], p[i + 1], p[i + 2]) - Math.min(p[i], p[i + 1], p[i + 2]) < 40; if (grey && l < 92) for (let j = 0; j < 3; j++) p[i + j] = I[j]; }
    for (const q of edge) for (let j = 0; j < 3; j++) p[q + j] = I[j];
    c.setTransform(1, 0, 0, 1, 0, 0); c.putImageData(d, 0, 0);
    const shade = canvas(N, N), s = shade.getContext('2d'); s.drawImage(cv, 0, 0); s.globalCompositeOperation = 'source-in'; s.fillStyle = 'rgba(14,9,16,0.42)'; s.fillRect(0, 0, N, N);
    const out = { cv, shade, R }; knives.set(key, out); return out;
  }
  knife.n = 0;

  /* ---------- The two round meters ---------- */
  const faces = new Map();
  function face(key, R, paint) { if (!faces.has(key)) { if (faces.size > 160) faces.clear(); const cv = canvas(R * 2 + 3, R * 2 + 3); paint(cv.getContext('2d'), R + 1, R + 1); faces.set(key, cv); } return faces.get(key); }
  /* The blade on the stone, seen from the end. */
  function angleFace(R, deg, top) {
    const bad = deg > 16.6, k = Math.round(deg * 2) / 2;
    return face(`a${R},${k},${top}`, R, (c, x, y) => {
      disc(c, x, y, R, '#17100c'); ring(c, x, y, R - 0.5, 2, bad ? '#ff8a6a' : '#7ce07a'); rect(c, x - R + 4, y + 3, R * 2 - 7, 2, top);
      const t = Math.tan(k * 1.25 * Math.PI / 180); for (let i = 0; i < R * 1.35; i++) { const a = y + 2 - Math.round(i * t), q = i < 5 ? 1 : i < 12 ? 2 : 3; rect(c, x - R + 5 + i, a - q + 1, 1, q, i > 3 && q > 1 ? '#e8eef2' : '#ffffff'); }
    });
  }
  /* A brush circle that grows with good rhythm. */
  function flowFace(R, flow) {
    const k = Math.round(flow * 30) / 30, glow = flow > 0.95, r = R * 0.62;
    return face(`f${R},${k},${glow}`, R, (c, x, y) => {
      disc(c, x, y, R, 'rgba(20,14,10,0.78)'); ring(c, x, y, r, 1, 'rgba(255,255,255,0.18)');
      if (k > 0.02) ring(c, x, y, r, 5, glow ? '#ffe9a0' : '#f6efe2', (a, d) => { const t = ((a - 1.9 + 12.566) % 6.283) / 5.9; return t <= k && Math.abs(d - r) < r * (0.2 - 0.13 * t); });
    });
  }

  /* ---------- Water in the air ---------- */
  function mist() {
    let bits = [], clouds = []; const shapes = new Map();
    /* A small cloud, from thick to thin. */
    const cloud = (R, k) => { const key = R * 10 + k; if (!shapes.has(key)) { const cv = canvas(R * 2 + 1, R * 2 + 1), c = cv.getContext('2d'); for (let y = 0; y <= R * 2; y++) for (let x = 0; x <= R * 2; x++) { const d = Math.hypot(x - R, y - R) / R + (hash(x >> 1, y >> 1) - 0.5) * 0.35; if (d < 1 && (1 - d) * 1.3 * (1 - k / 7) > bay(x, y)) rect(c, x, y, 1, 1, d < 0.45 ? 'rgba(255,255,255,0.62)' : 'rgba(206,234,244,0.5)'); } shapes.set(key, cv); } return shapes.get(key); };
    return {
      burst(x, y, R) { clouds.push({ x, y, R: Math.round(R), t: 0 }); },
      /* From the nozzle to where it lands. */
      jet(x, y, tx, ty, R, n) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, r = R * 1.1 * Math.sqrt(Math.random()), life = 0.1 + Math.random() * 0.1; bits.push({ x, y, vx: (tx + Math.cos(a) * r - x) / life, vy: (ty + Math.sin(a) * r - y) / life, t: 0, life, big: Math.random() < 0.3, kind: 0 }); } },
      puff(x, y, R, n) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, r = R * (0.3 + Math.random()); bits.push({ x: x + Math.cos(a) * r, y: y + Math.sin(a) * r, vx: Math.cos(a) * (6 + Math.random() * 16), vy: Math.sin(a) * 10 - 9, t: 0, life: 0.25 + Math.random() * 0.4, big: Math.random() < 0.45, kind: 1 }); } },
      draw(c, dt) {
        for (const q of clouds) { q.t += dt; const k = Math.floor(q.t / 0.055); if (k < 7) { const r = q.R + k, im = cloud(r, k); c.drawImage(im, Math.round(q.x) - r, Math.round(q.y - q.t * 8) - r); } } clouds = clouds.filter(q => q.t < 0.385);
        for (const p of bits) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.kind) { p.vx *= 0.94; p.vy *= 0.94; } const k = p.t / p.life; if (k >= 1) continue; c.globalAlpha = p.kind ? 0.75 * (1 - k) : 0.9; c.fillStyle = p.kind ? (p.big ? '#cfe8f2' : '#ffffff') : p.big ? '#ffffff' : '#bfe4f4'; const s = p.big ? 2 : 1; c.fillRect(Math.round(p.x), Math.round(p.y), s, s); }
        c.globalAlpha = 1; bits = bits.filter(p => p.t < p.life);
      }
    };
  }

  return { layer, rect, rrect, disc, ring, chevron, bench, stone, knife, angleFace, flowFace, mist, hash, bay, rgb, mix, css, lim, canvas, INK };
})();
