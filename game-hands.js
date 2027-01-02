/* The Knife Journey: the chef's hands.
   Four pictures in assets/hands, rendered from a posed 3D hand: the grip on the
   handle from above and from the front, two fingers pressing on the blade, and
   one finger pointing. Each picture is five grey layers on top of each other:
   light, outline, skin tint and nails, cloth, and either "in front of the
   knife" or the shadow. Here they get the colours of the player's chef. */
const Hands = (() => {
  'use strict';
  const PX = 2.2;      // picture points for each millimetre
  // Where the picture starts, in millimetres from the point that is held.
  const ART = { grip: [-610, 48.18], 'grip-side': [-340, 190], press: [-81.82, 25.91], point: [-70, 20] };
  const raw = {}, done = new Map(); let loading = null;
  const hex = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16) / 255);

  function load() {
    const v = document.querySelector('meta[name="app-build"]')?.content || 'dev';
    return loading ||= Promise.all(Object.keys(ART).map(n => new Promise(ok => {
      const im = new Image(); im.onload = () => { raw[n] = im; ok(); }; im.onerror = () => { loading = null; ok(); }; im.src = `assets/hands/${n}.webp?v=${v}`;
    })));
  }

  /* One painted hand. part: 'all' (with its shadow), 'over' (only what is in front of the knife). */
  function paint(name, skin, cloth, part, white) {
    const key = [name, skin, cloth, part, white].join(); if (done.has(key)) return done.get(key); if (!raw[name]) return null;
    if (done.size > 14) done.clear();
    const w = raw[name].naturalWidth, h = raw[name].naturalHeight / 5, from = document.createElement('canvas'); from.width = w; from.height = h * 5; const f = from.getContext('2d', { willReadFrequently: true }); f.drawImage(raw[name], 0, 0); const g = f.getImageData(0, 0, w, h * 5).data, n = w * h;
    const to = document.createElement('canvas'); to.width = w; to.height = h; const c = to.getContext('2d'), out = c.createImageData(w, h), o = out.data, S = hex(skin), K = hex(cloth), lum = S[0] * 0.3 + S[1] * 0.59 + S[2] * 0.11, KL = K[0] * 0.3 + K[1] * 0.59 + K[2] * 0.11, mix = (a, b, k) => a + (b - a) * k, lim = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
    const DK = [0.5, 0.33, 0.3], MD = [0.86, 0.76, 0.72], WM = [1.06, 0.8, 0.76], NB = [1, 0.8, 0.75], NW = [1, 0.95, 0.91], FR = [0.98, 0.95, 0.9], split = name.startsWith('grip');
    for (let i = 0; i < n; i++) {
      const q = i * 4; let a = g[(n + i) * 4] / 255; const last = g[(4 * n + i) * 4] / 255, drop = split || part === 'over' ? 0 : last * 0.46;
      if (part === 'over') a *= split ? lim((last / Math.max(a, 0.05) - 0.25) * 2) : 1;
      if (a < 0.004 && drop < 0.004) continue;
      const s = g[i * 4] / 255 * 1.3, tint = g[(2 * n + i) * 4] / 255, cl = g[(3 * n + i) * 4] / 255, t = lim((s - 0.3) / 0.78, 0, 1.25), full = a + drop * (1 - a);
      for (let j = 0; j < 3; j++) {
        const dark = S[j] * DK[j] * (0.8 + 0.2 * lum), mid = S[j] * MD[j], lite = Math.min(1, S[j] * 1.06 + 0.045);
        let v = t < 0.45 ? mix(dark, mid, t / 0.45) : t < 0.85 ? mix(mid, S[j], (t - 0.45) / 0.4) : mix(S[j], lite, (t - 0.85) / 0.3);
        if (tint < 0.48) v *= mix(1, WM[j], 0.22 * lim(tint / 0.45));
        else { const nail = Math.min(1, mix(S[j], (white ? NW[j] : NB[j]) * (0.72 + 0.28 * lum), white ? 0.62 : 0.45)) * (0.55 + 0.5 * s), edge = Math.min(1, FR[j] * (0.5 + 0.55 * s) * (0.62 + 0.38 * lum)); v = mix(mix(v, nail, lim((tint - 0.5) / 0.25)), edge, lim((tint - 0.75) / 0.25)); }
        if (cl > 0) v = mix(v, (K[j] * 0.86 + KL * 0.14) * (0.2 + 0.78 * Math.pow(s, 1.35)) + 0.015, cl);
        o[q + j] = 255 * lim(v) * a / full;
      }
      o[q + 3] = 255 * full;
    }
    c.putImageData(out, 0, 0);
    if (part === 'over') {      // its soft shadow on the knife, painted once
      const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const d = cv.getContext('2d'); d.shadowColor = 'rgba(0,0,0,0.4)'; d.shadowBlur = 9 * PX; d.shadowOffsetX = 2 * PX; d.shadowOffsetY = 4 * PX; d.drawImage(to, 0, 0); done.set(key, cv); return cv;
    }
    done.set(key, to); return to;
  }

  /* Draw one with its held point at 0, 0. size: screen points for each millimetre. */
  function draw(c, name, { skin, cloth = '#34558a', size = 1, part = 'all', white = false }) {
    const im = paint(name, skin, cloth, part, white); if (!im) return; const [x, y] = ART[name];
    c.imageSmoothingQuality = 'high'; c.drawImage(im, x * size, -y * size, im.width / PX * size, im.height / PX * size);
  }
  /* Paint what is needed soon, a little at a time, so nothing stutters later. */
  async function prepare({ skin, cloth = '#34558a' }, list) {
    await load(); for (const [name, part, white = false] of list) { await new Promise(r => setTimeout(r, 30)); paint(name, skin, cloth, part, white); }
  }
  return { load, draw, paint, prepare, get ready() { return Object.keys(raw).length === Object.keys(ART).length; } };
})();
