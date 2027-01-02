/* The Knife Journey: the chef's hands, as pixel drawings.
   Six small pictures in assets/hands, made from a posed hand: the grip on the
   handle from above and from the front, two fingers pressing on the blade, one
   finger pointing, and a spray bottle with the trigger out and pulled in. Each point holds a number (red: which ink, green: in front
   of the knife). Here they get the colours of the player's chef. */
const Hands = (() => {
  'use strict';
  const MM = 2.5;      // one pixel of a hand is this many millimetres wide
  // Where the picture starts, in pixels from the point that is held.
  const ART = { grip: [-105, -18], 'grip-side': [-136, -62], press: [-21, -7], point: [-4, -5], spray: [-14, -1], squeeze: [-14, -1] };
  // The knife lies at this angle on the stone, and the grip is drawn that way.
  const LIES = { grip: 0.64 };
  const BOTTLE = ['#8a4a14', '#c8741e', '#e8a040', '#ffe8b0', '#1c1a22', '#3a3842', '#6c6a78'].map(s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16)));
  const INK = '#2b2430', raw = {}, done = new Map(); let loading = null;
  const rgb = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16)), mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);

  function load() {
    const v = document.querySelector('meta[name="app-build"]')?.content || 'dev';
    return loading ||= Promise.all(Object.keys(ART).map(n => new Promise(ok => {
      const im = new Image(); im.onload = () => { raw[n] = im; ok(); }; im.onerror = () => { loading = null; ok(); }; im.src = `assets/hands/${n}.png?v=${v}`;
    })));
  }

  /* ink, dark skin, skin, light skin, nail, line between fingers, dark cloth, cloth, light cloth, cloth line, fold in the skin, then four for amber glass and three for black plastic */
  function inks(skin, cloth, white) {
    const S = rgb(skin), K = rgb(cloth), I = rgb(INK), dark = S.map((v, i) => v * [0.74, 0.6, 0.58][i]);
    const light = mix(S.map(v => Math.min(255, v * 1.3)), mix(S, [255, 245, 220], 0.38), Math.min(1, (S[0] * 0.3 + S[1] * 0.59 + S[2] * 0.11) / 184));
    return [I, dark, S, light, white ? mix(S, [255, 250, 240], 0.82) : mix(S, [255, 219, 214], 0.6), mix(dark, I, 0.45), mix(K, I, 0.42), K, K.map(v => Math.min(255, v * 1.14 + 14)), mix(K, I, 0.72), mix(S, dark, 0.5), ...BOTTLE];
  }

  /* One painted hand. part: 'all' (with its shadow), 'over' (only what is in front of the knife). */
  function paint(name, skin, cloth, part, white) {
    const key = [name, skin, cloth, part, white].join(); if (done.has(key)) return done.get(key); if (!raw[name]) return null;
    if (done.size > 24) done.clear();
    const w = raw[name].naturalWidth, h = raw[name].naturalHeight, cv = document.createElement('canvas'); cv.width = w + 3; cv.height = h + 3;
    const c = cv.getContext('2d', { willReadFrequently: true }); c.drawImage(raw[name], 0, 0);
    const from = c.getImageData(0, 0, w, h).data, to = c.createImageData(w + 3, h + 3), o = to.data, P = inks(skin, cloth, white), over = part === 'over';
    const at = (x, y) => { if (x < 0 || y < 0 || x >= w || y >= h) return 0; const q = (y * w + x) * 4; return over && from[q + 1] < 128 ? 0 : Math.round(from[q] / 12); };
    const [dx, dy] = over ? [1, 2] : [2, 3], shade = over || !name.startsWith('grip');
    for (let y = 0; y < h + 3; y++) for (let x = 0; x < w + 3; x++) {
      const q = (y * (w + 3) + x) * 4, n = at(x, y);
      if (n) { o[q] = P[n - 1][0]; o[q + 1] = P[n - 1][1]; o[q + 2] = P[n - 1][2]; o[q + 3] = 255; }
      else if (shade && at(x - dx, y - dy)) { o[q] = 20; o[q + 1] = 14; o[q + 2] = 24; o[q + 3] = 80; }
    }
    c.putImageData(to, 0, 0); done.set(key, cv); return cv;
  }

  /* Draw one with its held point at 0, 0. size: screen points for each millimetre.
     Every pixel of the hand covers the same whole number of screen points.
     flat: the canvas is not turned with the knife. */
  function draw(c, name, { skin, cloth = '#34558a', size = 1, part = 'all', white = false, flat = false }) {
    const im = paint(name, skin, cloth, part, white); if (!im) return;
    c.save(); if (LIES[name] && !flat) c.rotate(LIES[name]);
    const m = c.getTransform(), s = Math.hypot(m.c, m.d) || 1, u = Math.max(1, Math.round(size * MM * s)) / s;
    c.setTransform(m.a, m.b, m.c, m.d, Math.round(m.e), Math.round(m.f)); c.imageSmoothingEnabled = false;
    c.drawImage(im, ART[name][0] * u, ART[name][1] * u, im.width * u, im.height * u); c.restore();
  }
  /* Load and paint what is needed soon, so nothing stutters later. */
  async function prepare({ skin, cloth = '#34558a' }, list) {
    await load(); for (const [name, part, white = false] of list) paint(name, skin, cloth, part, white);
  }
  return { load, draw, paint, prepare, get ready() { return Object.keys(raw).length === Object.keys(ART).length; } };
})();
