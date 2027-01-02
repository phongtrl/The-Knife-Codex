/* Pixel art for the Knife Journey, drawn with code. 1 tile = 16 pixels. */
const GameArt = (() => {
  const L = GAME_DATA.look;
  const INK = '#2b2430';
  const canvas = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
  const shade = (hex, f) => '#' + [1, 3, 5].map(i =>
    Math.max(0, Math.min(255, Math.round(parseInt(hex.slice(i, i + 2), 16) * f))).toString(16).padStart(2, '0')).join('');

  /* Give a drawing a dark outline: every empty pixel that touches it. */
  function outline(cv, color = INK) {
    const c = cv.getContext('2d', { willReadFrequently: true });
    const { width: w, height: h } = cv;
    const px = c.getImageData(0, 0, w, h).data;
    const on = (x, y) => x >= 0 && y >= 0 && x < w && y < h && px[(y * w + x) * 4 + 3] > 0;
    c.fillStyle = color;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      if (!on(x, y) && (on(x - 1, y) || on(x + 1, y) || on(x, y - 1) || on(x, y + 1))) c.fillRect(x, y, 1, 1);
    }
    return cv;
  }

  /* ---------- People: 16 x 24, facing 'down', 'up', 'left' or 'right' ---------- */
  const cast = new Map();
  function person(look, dir = 'down', step = 0) {
    const key = JSON.stringify([look, dir, step]);
    if (!cast.has(key)) cast.set(key, drawPerson(look, dir, step));
    return cast.get(key);
  }

  function drawPerson(look, dir, step) {
    const cv = canvas(16, 24);
    const c = cv.getContext('2d', { willReadFrequently: true });
    if (dir === 'right') {
      c.translate(16, 0); c.scale(-1, 1);
      c.drawImage(person(look, 'left', step), 0, 0);
      return cv;
    }
    const r = (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
    const skin = L.skin[look.skin] || L.skin[1];
    const skinD = shade(skin, 0.82);
    const hair = L.hairColor[look.hairColor] || L.hairColor[0];
    const hairL = shade(hair, 1.3);
    const top = L.topColor[look.topColor] || L.topColor[0];
    const topD = shade(top, 0.78);
    const eye = L.eyes[look.eyes] || L.eyes[0];
    const wide = { slim: 0, average: 1, broad: 2 }[look.body] ?? 1;
    const side = dir === 'left', back = dir === 'up';
    const style = look.hair;

    // Hair that hangs behind the body.
    if (style === 'long' && !back) r(side ? 7 : 2, 6, side ? 6 : 12, 11, shade(hair, 0.8));

    // Legs: one foot lifts on each step.
    const leg = '#3a3a4c', shoe = '#4a3428';
    if (side) {
      const s = step === 1 ? 2 : step === 2 ? -1 : 0;
      r(6 - s, 19, 2, 3, leg); r(8 + s, 19, 2, 3, shade(leg, 0.8));
      r(5 - s, 22, 3, 1, shoe); r(7 + s, 22, 3, 1, shoe);
    } else {
      r(5, 19, 2, step === 1 ? 2 : 3, leg); r(9, 19, 2, step === 2 ? 2 : 3, leg);
      r(5, step === 1 ? 21 : 22, 2, 1, shoe); r(9, step === 2 ? 21 : 22, 2, 1, shoe);
    }

    // Body.
    const x0 = side ? 6 - (wide > 1 ? 1 : 0) : 5 - wide;
    const w = side ? 4 + wide : 6 + wide * 2;
    const apron = look.top === 'apron', hoodie = look.top === 'hoodie';
    const cloth = apron ? '#ece8de' : top, clothD = apron ? '#c9c3b4' : topD;
    r(x0, 14, w, 6, cloth);
    if (side) {
      r(7, 15 , 2, 3, clothD); r(step === 1 ? 6 : 7, 18, 2, 1, skin);
    } else {
      r(x0 - 1, 15, 1, 3, clothD); r(x0 + w, 15, 1, 3, clothD);
      r(x0 - 1, step === 2 ? 17 : 18, 1, 1, skin); r(x0 + w, step === 1 ? 17 : 18, 1, 1, skin);
    }
    if (apron) { r(side ? x0 : 5, 15, side ? 3 : 6, 5, top); if (back) { r(5, 15, 6, 5, cloth); r(x0, 17, w, 1, top); } }
    if (look.top === 'jacket' && !side && !back) { r(6, 15, 1, 1, INK); r(9, 15, 1, 1, INK); r(6, 17, 1, 1, INK); r(9, 17, 1, 1, INK); r(6, 14, 4, 1, shade(top, 1.25)); }
    if (look.top === 'samue' && !back) { r(side ? x0 : 6, 14, 2, 1, '#f0ece4'); if (!side) { r(9, 14, 1, 1, '#f0ece4'); r(7, 15, 2, 1, '#f0ece4'); r(8, 16, 1, 2, topD); } r(x0, 18, w, 1, topD); }
    if (look.top === 'happi') { if (!back && !side) { r(7, 14, 2, 4, '#f0ece4'); } r(x0, 18, w, 1, INK); if (back) r(6, 15, 4, 2, '#f0ece4'); }
    if (hoodie) { r(x0, 14, w, 1, topD); if (!back && !side) { r(7, 15, 1, 2, '#f0ece4'); r(9, 15, 1, 2, '#f0ece4'); r(6, 18, 4, 1, topD); } }

    // Head.
    r(side ? 4 : 3, 5, side ? 9 : 10, 8, skin); r(4, 4, 8, 10, skin);
    if (!side) { r(2, 8, 1, 3, skinD); r(13, 8, 1, 3, skinD); }
    r(5, 13, 6, 1, skinD);

    if (!back) face(r, look.face, eye, skin, side);
    hairdo(r, style, hair, hairL, side, back);
    hat(r, look.hat, top, side, back, look.top === 'jacket' || apron);
    return outline(cv);
  }

  function face(r, mood, eye, skin, side) {
    const dark = '#2b2430', mouth = '#a4484a', blush = '#e89a88';
    const open = x => { r(x, 8, 2, 1, dark); r(x, 9, 2, 2, eye); r(x, 9, 1, 1, '#ffffff'); };
    const shut = x => { r(x, 9, 1, 1, dark); r(x + 1, 8, 1, 1, dark); r(x + 2, 9, 1, 1, dark); };
    if (side) {
      if (mood === 'happy') { r(4, 9, 1, 1, dark); r(5, 8, 1, 1, dark); r(6, 9, 1, 1, dark); }
      else if (mood === 'sleepy') { r(4, 9, 2, 1, dark); r(5, 10, 1, 1, eye); }
      else { r(5, 8, 1, 1, dark); r(5, 9, 1, 2, eye); if (mood === 'determined') r(4, 7, 3, 1, dark); }
      r(4, 12, mood === 'surprised' ? 1 : 2, 1, mouth);
      return;
    }
    if (mood === 'happy') { shut(4); shut(9); r(3, 11, 1, 1, blush); r(12, 11, 1, 1, blush); r(6, 11, 1, 1, mouth); r(9, 11, 1, 1, mouth); r(7, 12, 2, 1, mouth); }
    else if (mood === 'determined') { open(4); open(10); r(4, 7, 1, 1, dark); r(5, 7, 2, 1, dark); r(9, 7, 2, 1, dark); r(11, 7, 1, 1, dark); r(6, 12, 4, 1, mouth); }
    else if (mood === 'surprised') { [4, 10].forEach(x => { r(x, 8, 2, 3, '#ffffff'); r(x, 9, 1, 1, eye); r(x + 1, 9, 1, 1, dark); r(x, 7, 2, 1, dark); }); r(7, 11, 2, 2, mouth); }
    else if (mood === 'wink') { open(4); shut(9); r(6, 12, 3, 1, mouth); r(9, 11, 1, 1, mouth); r(12, 11, 1, 1, blush); }
    else if (mood === 'sleepy') { [4, 10].forEach(x => { r(x, 9, 2, 1, dark); r(x, 10, 2, 1, eye); }); r(7, 12, 2, 1, mouth); }
    else { open(4); open(10); r(7, 12, 2, 1, mouth); }
  }

  function hairdo(r, style, h, hl, side, back) {
    if (style === 'shaved') {
      const s = h;
      r(4, 3, 8, 2, s); r(3, 4, 10, 1, s);
      if (back) r(3, 4, 10, 6, s);
      if (side) r(8, 4, 5, 5, s);
      return;
    }
    // The cap of hair that every other style shares.
    r(4, 2, 8, 2, h); r(3, 3, 10, 3, h);
    if (back) { r(3, 3, 10, 9, h); r(4, 12, 8, 1, h); }
    else if (side) { r(7, 3, 6, 7, h); r(9, 9, 4, 2, h); r(4, 5, 4, 1, h); }
    else { r(2, 4, 1, 5, h); r(13, 4, 1, 5, h); r(3, 6, 2, 1, h); r(7, 6, 2, 1, h); r(11, 6, 2, 1, h); }
    r(5, 3, 3, 1, hl);

    if (style === 'spiky') { [[3, 1], [6, 0], [9, 1], [12, 2]].forEach(([x, y]) => r(x, y, 2, 3, h)); r(2, 3, 1, 2, h); r(13, 3, 1, 3, h); }
    if (style === 'bob') { if (side) r(8, 4, 5, 9, h); else { r(2, 4, 2, 9, h); r(12, 4, 2, 9, h); if (back) r(2, 4, 12, 9, h); } }
    if (style === 'long') { if (side) r(9, 4, 4, 12, h); else { r(2, 4, 1, 12, h); r(13, 4, 1, 12, h); if (back) r(2, 4, 12, 13, h); } }
    if (style === 'ponytail') { if (side) { r(12, 4, 2, 9, h); } else if (back) { r(7, 5, 3, 12, hl); r(7, 5, 3, 1, '#b8443c'); } else { r(13, 5, 2, 8, h); } }
    if (style === 'bun') { r(5, 0, 6, 3, h); r(6, 0, 2, 1, hl); }
    if (style === 'topknot') { r(7, 0, 3, 3, h); r(7, 2, 3, 1, '#f0ece4'); }
    if (style === 'curly') { [[2, 2], [5, 1], [8, 1], [11, 2]].forEach(([x, y]) => r(x, y, 3, 3, h)); if (!side) { r(1, 5, 2, 3, h); r(13, 5, 2, 3, h); r(2, 8, 1, 2, h); r(13, 8, 1, 2, h); } else r(12, 5, 2, 5, h); r(6, 1, 1, 1, hl); r(9, 1, 1, 1, hl); }
    if (style === 'twists') { for (let i = 0; i < (side ? 2 : 1); i++) r(9 + i * 2, 9, 1, 4, h); if (!side) { [2, 13].forEach(x => r(x, 5, 1, 8, h)); if (back) [3, 5, 7, 9, 11].forEach(x => r(x, 12, 1, 3, h)); } [4, 7, 10].forEach(x => r(x, 2, 1, 2, hl)); }
  }

  function hat(r, kind, top, side, back, white) {
    if (kind === 'band') { r(side ? 4 : 3, 5, side ? 9 : 10, 1, '#f4f1ea'); r(2, 5, 1, 1, '#d8d2c4'); r(13, 5, 1, 1, '#d8d2c4'); if (!side && !back) r(7, 5, 2, 1, '#b8443c'); if (back) { r(6, 6, 1, 3, '#f4f1ea'); r(9, 6, 1, 2, '#f4f1ea'); } }
    if (kind === 'toque') { r(3, 4, 10, 2, '#e4dfd2'); r(4, 1, 8, 3, '#faf8f2'); r(3, 1, 3, 2, '#faf8f2'); r(10, 1, 3, 2, '#faf8f2'); r(6, 2, 1, 2, '#d8d2c4'); r(9, 2, 1, 2, '#d8d2c4'); }
    if (kind === 'cap') { const t = white && top === '#f0ece4' ? '#34558a' : top; r(3, 2, 10, 3, t); r(4, 1, 8, 1, t); r(side ? 1 : back ? 5 : 2, 5, side ? 6 : back ? 6 : 12, 1, shade(t, 0.7)); }
  }

  /* ---------- Food: 16 x 16 ---------- */
  const foodCache = new Map();
  function food(kind) {
    if (foodCache.has(kind)) return foodCache.get(kind);
    const cv = canvas(16, 16);
    const c = cv.getContext('2d', { willReadFrequently: true });
    const r = (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
    const blob = (x, y, w, h, col) => { r(x + 1, y, w - 2, h, col); r(x, y + 1, w, h - 2, col); };
    ({
      potato: () => { blob(3, 5, 10, 8, '#c89a5c'); r(5, 6, 3, 1, '#e0b880'); r(6, 9, 1, 1, '#8a6434'); r(10, 8, 1, 1, '#8a6434'); },
      herb: () => { r(7, 6, 1, 8, '#3a7a3a'); blob(3, 3, 5, 5, '#5aa04a'); blob(8, 2, 5, 5, '#4a9040'); blob(5, 7, 6, 4, '#68b058'); },
      cabbage: () => { blob(2, 3, 12, 11, '#7ab860'); blob(4, 5, 8, 7, '#a8d888'); r(7, 5, 2, 8, '#e0f0c8'); },
      eggplant: () => { blob(3, 6, 9, 8, '#5a3a78'); r(5, 7, 2, 3, '#8a68a8'); r(9, 3, 4, 4, '#5a3a78'); r(11, 2, 3, 2, '#4a9040'); },
      onion: () => { blob(3, 5, 10, 9, '#d8a050'); r(7, 2, 2, 3, '#b07830'); r(5, 7, 1, 5, '#f0c888'); r(10, 7, 1, 5, '#b07830'); },
      leek: () => { r(6, 1, 4, 7, '#4a9040'); r(5, 1, 1, 4, '#68b058'); r(10, 1, 1, 4, '#3a7a3a'); r(6, 8, 4, 6, '#f4f1e4'); },
      daikon: () => { r(5, 5, 6, 7, '#f8f6ee'); r(6, 12, 4, 2, '#e8e4d4'); r(6, 1, 1, 4, '#4a9040'); r(8, 2, 1, 3, '#68b058'); r(10, 1, 1, 4, '#4a9040'); },
      squash: () => { blob(1, 5, 14, 9, '#4a7a40'); [4, 8, 12].forEach(x => r(x, 5, 1, 9, '#2e5a2e')); r(7, 3, 2, 2, '#a08050'); r(3, 7, 1, 3, '#78a868'); },
      tomato: () => { blob(3, 4, 10, 10, '#d8443c'); r(5, 6, 2, 2, '#f08a78'); r(6, 3, 4, 2, '#4a9040'); },
      fish: () => { blob(3, 5, 9, 6, '#d87868'); r(12, 4, 2, 3, '#b85a50'); r(12, 9, 2, 3, '#b85a50'); r(4, 9, 7, 2, '#f4d8d0'); r(5, 6, 1, 1, INK); r(7, 4, 3, 1, '#b85a50'); },
      salmon: () => { r(2, 6, 12, 6, '#f08858'); [4, 7, 10].forEach(x => r(x, 6, 1, 6, '#f8c8a8')); r(2, 12, 12, 1, '#c8c4bc'); },
      tuna: () => { r(2, 4, 12, 9, '#b83848'); r(2, 4, 12, 2, '#d86070'); [5, 9].forEach(x => r(x, 6, 1, 7, '#d88088')); },
      eel: () => { r(2, 9, 5, 3, '#4a4a54'); r(6, 6, 5, 3, '#4a4a54'); r(10, 3, 4, 3, '#4a4a54'); r(6, 9, 1, 2, '#6a6a78'); r(12, 4, 1, 1, '#ffffff'); },
      crab: () => { blob(4, 6, 8, 6, '#e06038'); r(1, 3, 3, 3, '#e06038'); r(12, 3, 3, 3, '#e06038'); r(3, 6, 1, 2, '#b84828'); r(12, 6, 1, 2, '#b84828'); r(6, 5, 1, 2, INK); r(9, 5, 1, 2, INK); r(3, 12, 2, 1, '#b84828'); r(11, 12, 2, 1, '#b84828'); },
      chicken: () => { blob(2, 5, 10, 8, '#f0c8a0'); r(11, 9, 3, 2, '#e0b088'); r(13, 8, 1, 4, '#f8f4e8'); r(4, 6, 4, 1, '#f8e0c8'); },
      steak: () => { blob(2, 4, 12, 9, '#c04848'); r(2, 5, 2, 6, '#f4e4d8'); r(7, 7, 4, 1, '#e88a88'); r(6, 10, 3, 1, '#e88a88'); },
      ribs: () => { blob(2, 5, 12, 7, '#a84838'); [4, 7, 10].forEach(x => r(x, 3, 1, 11, '#f4ead8')); },
      bread: () => { blob(1, 5, 14, 8, '#c8843c'); [4, 7, 10].forEach(x => r(x, 6, 2, 3, '#f0c888')); },
      roast: () => { blob(3, 4, 10, 9, '#8a4a30'); r(4, 6, 8, 1, '#f0e0c0'); r(4, 9, 8, 1, '#f0e0c0'); r(5, 5, 3, 1, '#b87048'); },
      noodle: () => { r(2, 9, 12, 2, '#6a4a34'); r(3, 11, 10, 3, '#6a4a34'); [3, 5, 7, 9, 11].forEach(x => r(x, 5, 1, 5, '#c8b088')); r(3, 5, 10, 1, '#e0cca8'); },
      cheese: () => { r(2, 7, 12, 6, '#f0c040'); r(5, 5, 9, 2, '#f8d870'); r(8, 4, 6, 1, '#f8d870'); r(4, 9, 2, 2, '#c89420'); r(9, 10, 2, 2, '#c89420'); }
    }[kind] || (() => blob(3, 3, 10, 10, '#c89a5c')))();
    outline(cv);
    foodCache.set(kind, cv);
    return cv;
  }

  /* ---------- Map tiles ---------- */
  const noise = (x, y, n = 1) => { const v = Math.sin(x * 127.1 + y * 311.7 + n * 74.7) * 43758.5453; return v - Math.floor(v); };

  function theme(t) {
    const base = { grass: '#8cc070', grassD: '#78ac60', grassL: '#a4d488', path: '#dcc698', pathD: '#c4ac7c', water: '#5898c8', waterL: '#8cc0e0', tall: '#4a8848' };
    if (t.snow) Object.assign(base, { grass: '#e8eef0', grassD: '#cfdbe0', grassL: '#f8fbfc', path: '#c8bca4', pathD: '#b0a288', tall: '#7aa08c' });
    if (t.paved) Object.assign(base, { path: '#b8b4b0', pathD: '#9c9894' });
    if (t.west) Object.assign(base, { grass: '#90b868', grassD: '#7ca456', grassL: '#a8cc80', path: '#bcb0a0', pathD: '#a09484' });
    return base;
  }

  function tile(c, ch, tx, ty, t, map, frame, bare = false) {
    const x = tx * 16, y = ty * 16, P = t.pal;
    const r = (a, b, w, h, col) => { c.fillStyle = col; c.fillRect(x + a, y + b, w, h); };
    const ground = () => {
      if (bare) return;
      r(0, 0, 16, 16, P.grass);
      for (let i = 0; i < 4; i++) { const a = Math.floor(noise(tx, ty, i) * 14), b = Math.floor(noise(ty, tx, i + 9) * 14); r(a, b, 2, 1, i % 2 ? P.grassD : P.grassL); }
    };
    switch (ch) {
      case '=': case 'H': {
        r(0, 0, 16, 16, ch === 'H' ? '#a87848' : P.path);
        if (ch === 'H') { for (let i = 0; i < 16; i += 4) r(i, 0, 1, 16, '#845a34'); if (map[ty - 1]?.[tx] !== 'H') r(0, 0, 16, 2, '#6a4428'); if (map[ty + 1]?.[tx] !== 'H') r(0, 14, 16, 2, '#6a4428'); break; }
        if (t.paved || t.west) { r(0, 7, 16, 1, P.pathD); r(0, 15, 16, 1, P.pathD); r(ty % 2 ? 4 : 9, 0, 1, 7, P.pathD); r(ty % 2 ? 11 : 3, 8, 1, 7, P.pathD); }
        else for (let i = 0; i < 4; i++) r(Math.floor(noise(tx, ty, i) * 14), Math.floor(noise(ty, tx, i + 3) * 14), 2, 1, P.pathD);
        const edge = (dx, dy) => { const n = map[ty + dy]?.[tx + dx]; return n && !'=HXOSYiN_:rz'.includes(n); };
        if (edge(0, -1)) r(0, 0, 16, 1, P.grassD); if (edge(0, 1)) r(0, 15, 16, 1, P.grassD);
        if (edge(-1, 0)) r(0, 0, 1, 16, P.grassD); if (edge(1, 0)) r(15, 0, 1, 16, P.grassD);
        break;
      }
      case '~': {
        r(0, 0, 16, 16, P.water);
        const o = frame ? 4 : 0;
        r((3 + o + tx * 5) % 12, 4, 5, 1, P.waterL); r((9 + o + tx * 3) % 12, 11, 4, 1, P.waterL);
        if (!'~H'.includes(map[ty - 1]?.[tx] ?? '~')) r(0, 0, 16, 3, '#9c8a68');
        break;
      }
      case ',': ground(); for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) { const a = i * 4, b = j * 8; r(a + 1, b + 1, 1, 6, P.tall); r(a + 2, b + 3, 1, 5, shade(P.tall, 1.25)); r(a, b + 4, 1, 4, shade(P.tall, 0.8)); } break;
      case 'f': ground(); [[2, 3], [9, 2], [5, 9], [12, 10]].forEach(([a, b], i) => { const col = ['#e86868', '#f4d048', '#f8f4f0', '#c878c8'][(i + tx + ty) % 4]; r(a, b + 1, 3, 1, col); r(a + 1, b, 1, 3, col); r(a + 1, b + 1, 1, 1, '#f8e080'); }); break;
      case 'L': ground(); if (t.style === 'jp' || t.style === 'city') { r(5, 13, 6, 2, '#8a8880'); r(7, 9, 2, 4, '#a8a69c'); r(4, 5, 8, 4, '#a8a69c'); r(6, 6, 4, 2, '#f8d870'); r(3, 3, 10, 2, '#706e68'); r(6, 1, 4, 2, '#8a8880'); } else { r(7, 5, 2, 10, '#3a3a44'); r(5, 1, 6, 5, '#3a3a44'); r(6, 2, 4, 3, '#f8d870'); r(5, 14, 6, 1, '#3a3a44'); } break;
      case 'D': ground(); r(1, 4, 14, 11, '#8a5c34'); r(2, 5, 12, 9, '#b08050'); r(2, 9, 12, 1, '#8a5c34'); r(7, 5, 1, 9, '#8a5c34'); break;
      case 'T': ground(); break;
      case '.': ground(); break;
      default: ground();
    }
  }

  /* Trees are 16 x 22 and overlap the tile behind them. */
  function tree(c, tx, ty, t) {
    const x = tx * 16, y = ty * 16 - 6;
    const r = (a, b, w, h, col) => { c.fillStyle = col; c.fillRect(x + a, y + b, w, h); };
    const snow = t.snow;
    r(6, 16, 4, 6, '#6a4630'); r(6, 16, 1, 6, '#4a3020');
    if (t.tree === 'pine') {
      const g = '#3a7058', d = '#2a5444';
      r(6, 0, 4, 3, g); r(4, 3, 8, 4, g); r(2, 7, 12, 4, g); r(1, 11, 14, 6, g);
      r(4, 6, 8, 1, d); r(2, 10, 12, 1, d); r(1, 16, 14, 1, d);
      if (snow) { r(6, 0, 4, 2, '#fff'); r(4, 3, 4, 1, '#fff'); r(9, 7, 5, 1, '#fff'); r(2, 7, 3, 1, '#fff'); r(1, 11, 6, 1, '#fff'); }
    } else {
      const g = { sakura: '#f0a8c0', maple: '#e07840', oak: '#5a9a50' }[t.tree] || '#5a9a50';
      r(3, 1, 10, 16, g); r(1, 4, 14, 10, g); r(0, 6, 16, 6, g);
      r(3, 15, 10, 2, shade(g, 0.8)); r(1, 12, 14, 2, shade(g, 0.88));
      [[4, 3], [9, 4], [6, 8], [11, 9], [2, 8]].forEach(([a, b]) => r(a, b, 2, 2, shade(g, 1.15)));
    }
  }

  const SIGN = { forge: '#b8443c', shop: '#34558a', kitchen: '#c87830', station: '#4a7a50', museum: '#6a5a9a', cafe: '#8a5a3c' };
  function building(c, kind, [bx, by, bw, door], t) {
    const x = bx * 16, y = by * 16, W = bw * 16, H = 64;
    const r = (a, b, w, h, col) => { c.fillStyle = col; c.fillRect(x + a, y + b, w, h); };
    const S = {
      jp: { roof: '#4a5468', roofL: '#68748c', wall: '#f0e6d0', beam: '#7a5232' },
      city: { roof: '#6a7888', roofL: '#8a98a8', wall: '#d4dce0', beam: '#566470' },
      timber: { roof: '#a84c38', roofL: '#c86c50', wall: '#f4ead4', beam: '#5a3a28' },
      stone: { roof: '#5a6478', roofL: '#78849c', wall: '#d8c8a8', beam: '#a08c68' },
      brick: { roof: '#4c4a52', roofL: '#6c6a74', wall: '#b0583e', beam: '#e4dcc8' }
    }[t.style];
    r(0, 26, W, H - 26, S.wall);
    if (t.style === 'brick') for (let j = 28; j < H; j += 4) for (let i = (j / 4) % 2 ? 0 : 4; i < W; i += 8) r(i, j, 1, 3, '#8a4230');
    if (t.style === 'timber') { for (let i = 0; i < W; i += 16) { r(i, 26, 2, H - 26, S.beam); } r(0, 42, W, 2, S.beam); for (let i = 2; i < W - 14; i += 32) for (let k = 0; k < 14; k++) r(i + k, 28 + k, 2, 1, S.beam); }
    if (t.style === 'jp') { r(0, 50, W, 14, '#a87c50'); for (let i = 0; i < W; i += 4) r(i, 50, 1, 14, '#8a6038'); r(0, 48, W, 2, S.beam); }
    r(0, 26, 2, H - 26, S.beam); r(W - 2, 26, 2, H - 26, S.beam); r(0, H - 2, W, 2, shade(S.beam, 0.7));
    // Roof.
    r(-3, 4, W + 6, 22, S.roof); r(0, 0, W, 4, S.roof);
    for (let j = 3; j < 24; j += 5) r(-3, j, W + 6, 1, S.roofL);
    for (let i = 1; i < W; i += 6) r(i, 4, 1, 20, shade(S.roof, 0.85));
    r(-3, 25, W + 6, 2, shade(S.roof, 0.6));
    if (t.snow) { r(-3, 2, W + 6, 8, '#f8fbfc'); for (let i = 0; i < W; i += 10) r(i, 10, 5, 3, '#f8fbfc'); }
    if (kind === 'forge' || t.style === 'brick') { r(W - 16, -6, 8, 14, '#8a5a48'); r(W - 17, -8, 10, 3, '#6a4034'); }
    // Windows, door and sign.
    for (let i = 0; i < bw; i++) if (i !== door && i !== door + (kind === 'station' ? -1 : 9)) { r(i * 16 + 4, 33, 9, 10, '#34404c'); r(i * 16 + 5, 34, 7, 8, '#f4d888'); r(i * 16 + 8, 33, 1, 10, '#34404c'); }
    const dx = door * 16;
    r(dx, 40, 16, 24, shade(S.beam, 0.55)); r(dx + 2, 42, 12, 22, '#3a2c28');
    if (t.style === 'jp' || t.style === 'city') { r(dx - 2, 40, 20, 9, SIGN[kind]); r(dx + 4, 41, 1, 8, shade(SIGN[kind], 0.7)); r(dx + 11, 41, 1, 8, shade(SIGN[kind], 0.7)); }
    else { r(dx + 3, 43, 10, 20, SIGN[kind]); r(dx + 11, 53, 1, 2, '#f8d870'); }
    // Picture sign.
    const sx = dx + (door > bw / 2 ? -22 : 20);
    r(sx, 28, 16, 12, '#f8f2e0'); c.strokeStyle = INK; c.lineWidth = 1; c.strokeRect(x + sx + 0.5, y + 28.5, 15, 11);
    if (kind === 'shop') { r(sx + 3, 33, 4, 2, '#6a4630'); r(sx + 7, 32, 6, 3, '#8a929a'); }
    if (kind === 'forge') { r(sx + 4, 31, 7, 3, '#4a4a54'); r(sx + 7, 34, 2, 4, '#8a5c34'); }
    if (kind === 'kitchen') { r(sx + 3, 33, 10, 2, '#b8443c'); r(sx + 4, 35, 8, 2, '#b8443c'); r(sx + 6, 30, 1, 2, '#a8a69c'); r(sx + 9, 30, 1, 2, '#a8a69c'); }
    if (kind === 'museum') { r(sx + 3, 30, 10, 2, '#6a5a9a'); r(sx + 4, 32, 8, 1, '#8a7ab8'); [4, 7, 10].forEach(a => r(sx + a, 33, 2, 4, '#6a5a9a')); r(sx + 3, 37, 10, 1, '#6a5a9a'); }
    if (kind === 'cafe') { r(sx + 4, 33, 6, 5, '#b8743c'); r(sx + 10, 34, 2, 2, '#b8743c'); r(sx + 5, 30, 1, 2, '#a8a69c'); r(sx + 8, 30, 1, 2, '#a8a69c'); }
    if (kind === 'station') { r(sx + 3, 31, 10, 5, '#4a7a50'); r(sx + 4, 32, 3, 2, '#d8f0f8'); r(sx + 9, 32, 3, 2, '#d8f0f8'); r(sx + 4, 36, 2, 1, INK); r(sx + 10, 36, 2, 1, INK); }
  }

  function roomTile(c, ch, tx, ty, t, frame) {
    const x = tx * 16, y = ty * 16;
    const r = (a, b, w, h, col) => { c.fillStyle = col; c.fillRect(x + a, y + b, w, h); };
    const jp = t.style === 'jp';
    const floor = () => { r(0, 0, 16, 16, jp ? '#d4c088' : '#b88a5c'); if (jp) { r(0, 0, 16, 1, '#b8a068'); r(tx % 2 ? 0 : 15, 0, 1, 16, '#6a7a4a'); } else { r(0, 5, 16, 1, '#a07548'); r(0, 11, 16, 1, '#a07548'); r((ty % 2) * 8, 0, 1, 5, '#a07548'); } };
    const wall = () => { r(0, 0, 16, 16, jp ? '#ece0c8' : '#d8ccc0'); r(0, 13, 16, 3, '#7a5232'); r(0, 0, 16, 2, '#5a3a28'); };
    switch (ch) {
      case 'w': if (ty === 0) { r(0, 0, 16, 16, '#4a3428'); r(0, 14, 16, 2, '#2e2018'); } else if (ty === 1) wall(); else { r(0, 0, 16, 16, '#4a3428'); r(tx === 0 ? 14 : 0, 0, 2, 16, '#2e2018'); } break;
      case 'h': wall(); r(0, 2, 16, 14, '#5a5458'); r(2, 5, 12, 10, '#2b2430'); r(3, 9, 10, 6, '#e06028'); r(frame ? 4 : 6, 7, 4, 7, '#f8a038'); r(frame ? 8 : 6, 10, 3, 4, '#f8e070'); break;
      case 's': wall(); r(1, 3, 14, 3, '#8a5c34'); [2, 6, 10].forEach((a, i) => { r(a, 4, 2, 6 + (i + tx) % 3, '#b8c0c8'); r(a, 2, 2, 2, '#4a3428'); }); break;
      case 'g': wall(); r(0, 7, 16, 9, '#8a5c34'); r(0, 7, 16, 2, '#b08050'); r(3, 4, 10, 4, '#c8b8a0'); r(3, 4, 10, 1, '#e4d8c4'); r(13, 2, 2, 5, '#5898c8'); break;
      case 'q': wall(); r(0, 5, 16, 11, '#8a929a'); r(0, 5, 16, 1, '#c0c8d0'); r(3, 2, 10, 5, '#4a4a54'); r(5, frame ? 0 : 1, 1, 1, '#ffffff'); r(9, frame ? 1 : 0, 1, 1, '#ffffff'); r(3, 9, 10, 5, '#3a3a44'); r(5, 11, 6, 2, '#f8a038'); break;
      case 'b': wall(); r(1, 3, 14, 11, '#8a5c34'); [4, 9].forEach(b => { [2, 5, 8, 11].forEach((a, i) => r(a, b, 2, 4, ['#b8443c', '#34558a', '#4a7a50', '#d89a3c'][(i + tx) % 4])); }); break;
      case 'k': floor(); r(0, 2, 16, 14, '#8a5c34'); r(0, 2, 16, 5, '#c89860'); r(0, 7, 16, 1, '#6a4428'); break;
      case 'v': floor(); r(1, 6, 14, 10, '#6a4428'); r(1, 6, 14, 2, '#8a5c34'); r(2, 0, 12, 8, '#a8c8d4'); r(3, 1, 10, 6, '#dceef2'); r(4, 4, 6, 1, '#8a929a'); r(9, 3, 3, 2, '#6a4630'); r(3, 1, 2, 4, '#ffffff'); break;
      case 't': floor(); r(1, 3, 14, 10, '#a87848'); r(1, 3, 14, 7, '#c89860'); r(6, 5, 4, 3, '#f4f1ea'); break;
      case 'c': floor(); r(2, 2, 12, 13, '#9a6c40'); r(3, 3, 10, 4, '#c08c58'); r(2, 8, 12, 1, '#6a4428'); break;
      case 'e': floor(); r(1, 4, 14, 12, '#b8443c'); r(3, 6, 10, 8, '#d06a5c'); break;
      default: floor();
    }
  }

  /* ---------- Real Codex knife drawings, turned into pixels ---------- */
  const knifeCache = new Map();
  const KNIFE_CSS = '.ka-dark{fill:#9a6642}.ka-light{fill:#d8bb90}.ka-facet,.ka-shine{display:none}.ka-ferrule{fill:#2b2823}.ka-bevel{fill:#a4acb4}.ka-face{fill:#e8ecf0}.ka-line{fill:none;stroke:#2b2430;stroke-width:5}.ka-black{fill:#2f2c29}.ka-bolster{fill:#a3a19b}.ka-rivet{stroke:#d9d6cf;stroke-width:5;fill:none}.ka-hole{fill:#fff}.ka-gran{fill:#c4ccd4}';
  function knife(id, width = 64) {
    const key = id + width;
    if (!knifeCache.has(key)) knifeCache.set(key, drawKnife(id, width).catch(() => ''));
    return knifeCache.get(key);
  }
  /* Only the blade of a knife, for the shine on rare ones. */
  const maskCache = new Map();
  async function bladeMask(id, width = 64) {
    const key = id + width;
    if (!maskCache.has(key)) maskCache.set(key, (async () => {
      const img = new Image();
      await new Promise((ok, no) => { img.onload = ok; img.onerror = no; knife(id, width).then(src => { img.src = src; }); });
      const cv = canvas(img.width, img.height), c = cv.getContext('2d', { willReadFrequently: true });
      c.drawImage(img, 0, 0);
      const d = c.getImageData(0, 0, cv.width, cv.height), p = d.data;
      for (let i = 0; i < p.length; i += 4) {
        const hi = Math.max(p[i], p[i + 1], p[i + 2]), lo = Math.min(p[i], p[i + 1], p[i + 2]);
        if (hi < 70 || hi - lo > 45 || p[i] > p[i + 2] + 12) p[i + 3] = 0;      // outline, handle and ferrule
      }
      c.putImageData(d, 0, 0);
      return cv.toDataURL();
    })().catch(() => ''));
    return maskCache.get(key);
  }
  /* The same drawing, smooth and large, for the sharpening and forging scenes. */
  const bigCache = new Map();
  function bigKnife(id, width = 720) {
    const key = id + width;
    if (!bigCache.has(key)) bigCache.set(key, drawKnife(id, width, true).catch(() => null));
    return bigCache.get(key);
  }
  async function drawKnife(id, width, smooth = false) {
    const art = GAME_DATA.knives[id]?.art;
    const sym = document.getElementById(art && KNIFE_ART[art[0]] ? knifeSymbol(art[0], art[1]) : `knife-${art ? art[0] : id}`);
    const waves = art && !KNIFE_ART[art[0]] && GAME_DATA.knives[id].tier === 3;     // no Damascus drawing: add the pattern here
    const box = artBox(art ? art[0] : id);
    if (!sym || !box) return '';
    // Bring along every clip, gradient and texture the drawing points to.
    const parts = new Map();
    const collect = html => {
      for (const m of html.matchAll(/(?:url\(#|href="#)([\w-]+)/g)) {
        if (parts.has(m[1])) continue;
        const el = document.getElementById(m[1]);
        if (!el || sym.contains(el)) continue;
        parts.set(m[1], new XMLSerializer().serializeToString(el));
        collect(parts.get(m[1]));
      }
    };
    const inner = [...sym.childNodes].map(n => new XMLSerializer().serializeToString(n)).join('');
    collect(inner);
    const h = Math.max(8, Math.round(width * box[3] / box[2]));
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${h}" viewBox="${box.join(' ')}"><style>${KNIFE_CSS}</style><defs>${[...parts.values()].join('')}</defs>${inner}</svg>`;
    const img = new Image();
    await new Promise((ok, no) => { img.onload = ok; img.onerror = no; img.src = 'data:image/svg+xml,' + encodeURIComponent(svg); });
    const cv = canvas(width + 2, h + 2);
    const c = cv.getContext('2d', { willReadFrequently: true });
    c.drawImage(img, 1, 1, width, h);
    if (smooth) return cv;
    const d = c.getImageData(0, 0, cv.width, cv.height);
    for (let i = 0; i < d.data.length; i += 4) {
      if (waves && Math.min(d.data[i], d.data[i + 1], d.data[i + 2]) > 195) {
        const x = i / 4 % cv.width, y = Math.floor(i / 4 / cv.width);
        if ((y * 2 + Math.round(2.4 * Math.sin(x / 2.6) + 1.6 * Math.sin(x / 6))) % 5 === 0) for (let j = 0; j < 3; j++) d.data[i + j] = 120;
      }
      d.data[i + 3] = d.data[i + 3] > 105 ? 255 : 0;
      for (let j = 0; j < 3; j++) d.data[i + j] = Math.round(d.data[i + j] / 20) * 20;
    }
    const { rust, snapped } = GAME_DATA.knives[id] || {};
    if (rust || snapped) for (let i = 0; i < d.data.length; i += 4) {
      const x = i / 4 % cv.width, y = Math.floor(i / 4 / cv.width), p = d.data;
      if (snapped && x > cv.width * 0.86 + ((y * 5) % 4)) p[i + 3] = 0;
      if (rust && x > cv.width * 0.36 && p[i + 3] && Math.max(p[i], p[i + 1], p[i + 2]) > 70 && (x * 7 + y * 13 + ((x * y) % 5)) % 9 > 1) { const k = 0.75 + ((x * 3 + y * 5) % 4) * 0.12; p[i] = 150 * k; p[i + 1] = 82 * k; p[i + 2] = 46 * k; }
    }
    c.putImageData(d, 0, 0);
    return cv.toDataURL();
  }

  return { canvas, person, food, tile, tree, building, roomTile, theme, knife, bigKnife, bladeMask, shade };
})();
