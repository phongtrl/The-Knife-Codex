/* ============================================================
   The Knife Codex — knife drawings
   One drawing per Codex knife, in millimetres, so every knife is
   shown to the same scale. Profiles are measured from side-on photos of
   real knives. x = 0 is the heel, y = 0 the spine.
     top   = spine from the heel to the tip
     edge  = cutting edge from the tip back to the heel
     h     = blade height at the heel, bevel = height of the bevel
     wood  = handle: 'dark' (walnut) or 'light' (ho wood)
   ============================================================ */
const KNIFE_ART = {
  gyuto:     { h: 50, bevel: 14, wood: 'dark',  top: 'L165,1 C200,2 226,7 240,17',   edge: 'C216,30 170,42 105,47 L0,50' },
  santoku:   { h: 46, bevel: 13, wood: 'dark',  top: 'L70,1.5 C122,3 158,12 170,29',   edge: 'C150,37 112,43 70,45 L0,46' },
  nakiri:    { h: 51, bevel: 15, wood: 'dark',  top: 'L166,0 Q168,0 168,2 L165,44 Q165,46 163,46.2', edge: 'C140,50 95,51 60,51 L0,51' },
  petty:     { h: 28, bevel: 8,  wood: 'dark',  top: 'L62,1 C95,3 119,8 135,15',     edge: 'C112,21 80,25 45,26.5 L0,28' },
  sujihiki:  { h: 38, bevel: 11, wood: 'dark',  top: 'L195,1 C230,2 254,6 270,14',   edge: 'C246,22 195,29 130,33 L0,38' },
  yanagiba:  { h: 34, bevel: 15, wood: 'light', top: 'L165,1 C220,2 262,7 285,16',   edge: 'C258,21 200,27 125,31 L0,34' },
  deba:      { h: 54, bevel: 24, wood: 'light', top: 'L105,0 C140,1 166,7 180,15',   edge: 'C164,27 142,37 108,44 C72,51 35,53 0,54' },
  honesuki:  { h: 39, bevel: 11, wood: 'dark',  top: 'L122,1 L150,8',                edge: 'Q80,25 0,39' },
  kiritsuke: { h: 49, bevel: 21, wood: 'light', top: 'L196,1 L250,29',               edge: 'C214,39 160,45 95,47.5 L0,49' },
  bunka:     { h: 50, bevel: 14, wood: 'dark',  top: 'L136,1 L170,30',               edge: 'C142,40 110,46 62,48.5 L0,50' }
};

/* Draw every knife once as a <symbol>; the page then refers to them. */
(function () {
  const symbols = Object.entries(KNIFE_ART).map(([id, k]) => {
    const blade = `M-15,0.5 L0,0 ${k.top} ${k.edge} L0,20 Q0,14 -7,14 L-15,14Z`;
    return `
      <symbol id="knife-${id}" viewBox="-162 -8 452 66" overflow="visible">
        <clipPath id="clip-${id}"><path d="${blade}" /></clipPath>
        <rect class="ka-${k.wood}" x="-158" y="-5" width="112" height="24" rx="3" />
        <path class="ka-facet" d="M-156,1.5 H-46 M-156,12.5 H-46" />
        <path class="ka-ferrule" d="M-47,-5 h32 v24 h-32Z" />
        <path class="ka-shine" d="M-46,1.5 h30 M-46,12.5 h30" />
        <path class="ka-bevel" d="${blade}" />
        <g clip-path="url(#clip-${id})">
          <path class="ka-face" d="${blade}" transform="translate(0,${-k.bevel})" />
          <path class="ka-face" d="M-20,-5 H0.5 V${k.h - k.bevel} H-20Z" />
        </g>
        <path class="ka-line" d="${blade}" />
      </symbol>`;
  }).join('');
  document.body.insertAdjacentHTML('afterbegin',
    `<svg width="0" height="0" style="position:absolute" aria-hidden="true">${symbols}</svg>`);
})();

/* ---------- Finishes ----------
   A finish is saved as text, such as "kurouchi+tsuchime": at most one base,
   plus Damascus and/or hammering on top. */
const FINISH_BASES = ['kurouchi', 'nashiji', 'migaki', 'kasumi', 'mirror', 'honyaki'];

function parseFinish(finish) {
  const parts = String(finish || '').split('+');
  const base = FINISH_BASES.find(b => parts.includes(b));
  return [
    base,
    // Honyaki is one piece of steel, so it can't have Damascus layers.
    base !== 'honyaki' && parts.includes('damascus') && 'damascus',
    parts.includes('tsuchime') && 'tsuchime'
  ].filter(Boolean);
}

/* Add or remove one finish and return the new combination. */
function toggleFinish(finish, id) {
  let parts = parseFinish(finish);
  if (parts.includes(id)) return parts.filter(p => p !== id).join('+');
  if (FINISH_BASES.includes(id)) parts = parts.filter(p => !FINISH_BASES.includes(p));
  if (id === 'honyaki') parts = parts.filter(p => p !== 'damascus');
  if (id === 'damascus') parts = parts.filter(p => p !== 'honyaki');
  return parseFinish([...parts, id].join('+')).join('+');
}

/* Points along a cutting edge, from the tip back to the heel. */
function edgePoints(k) {
  const nums = s => s.match(/-?[\d.]+/g).map(Number);
  let [x, y] = nums(k.top).slice(-2);
  const pts = [[x, y]];
  k.edge.match(/[LCQ][^LCQ]+/g).forEach(seg => {
    const n = nums(seg);
    // C may hold several curves after each other; L and Q hold one.
    const size = { L: 2, Q: 4, C: 6 }[seg[0]];
    for (let i = 0; i < n.length; i += size) {
      const p = [x, y, ...n.slice(i, i + size)];
      const deg = p.length / 2 - 1;
      const bin = [[], [1, 1], [1, 2, 1], [1, 3, 3, 1]][deg];
      for (let s = 1; s <= 40; s++) {
        const t = s / 40;
        let px = 0, py = 0;
        bin.forEach((c, j) => {
          const w = c * (1 - t) ** (deg - j) * t ** j;
          px += w * p[2 * j]; py += w * p[2 * j + 1];
        });
        pts.push([px, py]);
      }
      [x, y] = p.slice(-2);
    }
  });
  return pts;
}

/* A line that follows the edge, `up` mm above it, with a wave if wanted. */
function edgeLine(k, up, amp = 0, len = 24) {
  return edgePoints(k).map(([x, y]) => {
    const w = amp * (Math.sin(x / len * 6.28) + 0.5 * Math.sin(x / len * 14.1 + 1)) / 1.5;
    return `${x.toFixed(1)},${(y - up + w).toFixed(1)}`;
  }).join(' L');
}
const aboveLine = line => `M300,-70 L${line} L-20,${line.split(',').pop()} L-20,-70Z`;

/* Colours: face (upper blade), bevel, and the hard steel along the edge. */
const FINISH_LOOK = {
  plain:    { face: '#e6e4de', bevel: '#bdbbb4' },
  kurouchi: { face: '#3b3936', bevel: '#aeaca5', core: '#efeeea' },
  nashiji:  { face: '#b3b0a8', bevel: '#c9c7c0', core: '#f3f2ee' },
  migaki:   { face: 'url(#fg-migaki)', bevel: '#d6d4ce' },
  kasumi:   { face: '#e2e0da', bevel: 'url(#fg-mist)', core: '#fbfaf8' },
  mirror:   { face: 'url(#fg-mirror)', bevel: 'url(#fg-mirror2)' },
  honyaki:  { face: '#c3c4c3', bevel: '#dcdbd7' },
  damascus: { face: '#c2bfb7', bevel: '#cfcdc6', core: '#f3f2ee' }
};

/* The surface textures, drawn once and clipped to each blade. */
function finishTextures() {
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const dots = n => Array.from({ length: n }, () =>
    `M${(rnd() * 310 - 18).toFixed(1)},${(rnd() * 56).toFixed(1)}h.1`).join('');
  let hammer = '';
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 36; col++) {
      const cx = (-14 + col * 8.6 + (row % 2) * 4.3 + rnd() * 3.4).toFixed(1);
      const cy = (1 + row * 7.4 + rnd() * 3.2).toFixed(1);
      hammer += `<use href="#fx-dent" transform="translate(${cx},${cy}) rotate(${(rnd() * 50 - 25).toFixed(0)}) scale(${(0.82 + rnd() * 0.36).toFixed(2)})" />`;
    }
  }
  let dark = '', light = '';
  for (let i = 0; i < 26; i++) {
    let d = '';
    for (let x = -20; x <= 290; x += 5) {
      const y = i * 3 - 10 + 3.4 * Math.sin(x / 17 + i * 0.32) + 2.2 * Math.sin(x / 7.3 - i * 0.55) + 1.5 * Math.sin(x / 41 + i);
      d += `${d ? 'L' : 'M'}${x},${y.toFixed(1)}`;
    }
    if (i % 2) dark += d; else light += d;
  }
  const hair = Array.from({ length: 22 }, (_, i) => `M-20,${(i * 2.5 + rnd()).toFixed(1)}H290`).join('');
  const stops = list => list.map(([o, c]) => `<stop offset="${o}" stop-color="${c}" />`).join('');
  return `
    <linearGradient id="fg-migaki" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="44">${stops([[0, '#d9d7d1'], [0.35, '#fbfaf8'], [1, '#e6e4df']])}</linearGradient>
    <linearGradient id="fg-mist" gradientUnits="userSpaceOnUse" x1="0" y1="14" x2="0" y2="52">${stops([[0, '#8f8d87'], [1, '#aaa8a1']])}</linearGradient>
    <linearGradient id="fg-mirror" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="74" y2="38" spreadMethod="repeat">${stops([[0, '#ffffff'], [0.3, '#f4f6f7'], [0.34, '#8d959a'], [0.52, '#c4cace'], [0.56, '#ffffff'], [0.8, '#dfe3e5'], [0.84, '#a4abb0'], [1, '#ffffff']])}</linearGradient>
    <linearGradient id="fg-mirror2" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="60" y2="20" spreadMethod="repeat">${stops([[0, '#aab1b5'], [0.45, '#f6f8f8'], [0.55, '#ffffff'], [1, '#aab1b5']])}</linearGradient>
    <g id="fx-dent">
      <ellipse rx="4.1" ry="3.7" fill="#2b2823" opacity="0.16" />
      <path d="M-3.6,1 A4.1,3.7 0 0 1 2,-3.1" fill="none" stroke="#1d1b18" stroke-width="1.1" opacity="0.42" stroke-linecap="round" />
      <path d="M3.7,-0.6 A4.1,3.7 0 0 1 -1.6,3.3" fill="none" stroke="#ffffff" stroke-width="1" opacity="0.5" stroke-linecap="round" />
    </g>
    <g id="fx-tsuchime">${hammer}</g>
    <g id="fx-damascus" fill="none">
      <path d="${dark}" stroke="#4a4640" stroke-width="1.3" opacity="0.62" />
      <path d="${light}" stroke="#ffffff" stroke-width="1" opacity="0.6" />
    </g>
    <g id="fx-nashiji" fill="none" stroke-linecap="round">
      <path d="${dots(1100)}" stroke="#5f5b54" stroke-width="1.3" opacity="0.55" />
      <path d="${dots(800)}" stroke="#ffffff" stroke-width="1.2" opacity="0.6" />
    </g>
    <g id="fx-kurouchi" fill="none" stroke-linecap="round">
      <path d="${dots(150)}" stroke="#6b665f" stroke-width="5" opacity="0.28" />
      <path d="${dots(320)}" stroke="#171513" stroke-width="2.6" opacity="0.4" />
      <path d="${dots(160)}" stroke="#a39d93" stroke-width="0.9" opacity="0.45" />
    </g>
    <path id="fx-migaki" d="${hair}" stroke="#8b8982" stroke-width="0.35" opacity="0.45" fill="none" />`;
}

/* The symbol for a knife in a finish, drawn the first time it is needed. */
function knifeSymbol(id, finish) {
  const parts = parseFinish(finish);
  if (!parts.length) return `knife-${id}`;
  const sym = `knife-${id}-${parts.join('-')}`;
  if (document.getElementById(sym)) return sym;
  let defs = document.getElementById('finish-defs');
  if (!defs) {
    document.body.insertAdjacentHTML('afterbegin',
      `<svg id="finish-defs" width="0" height="0" style="position:absolute" aria-hidden="true">${finishTextures()}</svg>`);
    defs = document.getElementById('finish-defs');
  }
  const k = KNIFE_ART[id];
  const blade = `M-15,0.5 L0,0 ${k.top} ${k.edge} L0,20 Q0,14 -7,14 L-15,14Z`;
  const has = p => parts.includes(p);
  const base = FINISH_BASES.find(has);
  const look = FINISH_LOOK[base || (has('damascus') ? 'damascus' : 'plain')];
  const core = has('damascus') && !base ? look.core : look.core || (has('damascus') && '#fbfaf8');
  const coreLine = edgeLine(k, k.bevel * 0.42, 0.9, 26);
  const face = aboveLine(edgeLine(k, k.bevel));
  const hamon = edgeLine(k, k.bevel + (k.h - k.bevel) * 0.24, 2.3, 21);
  const use = name => `<use href="#fx-${name}" />`;
  defs.insertAdjacentHTML('beforeend', `
    <symbol id="${sym}" viewBox="-162 -8 452 66" overflow="visible">
      <clipPath id="fc-${sym}"><path d="${face}" /></clipPath>
      <clipPath id="fk-${sym}"><path d="${aboveLine(coreLine)}" /></clipPath>
      <rect class="ka-${k.wood}" x="-158" y="-5" width="112" height="24" rx="3" />
      <path class="ka-facet" d="M-156,1.5 H-46 M-156,12.5 H-46" />
      <path class="ka-ferrule" d="M-47,-5 h32 v24 h-32Z" />
      <path class="ka-shine" d="M-46,1.5 h30 M-46,12.5 h30" />
      <g clip-path="url(#clip-${id})">
        <path d="${blade}" fill="${core || look.bevel}" />
        ${core ? `<path d="${aboveLine(coreLine)}" fill="${look.bevel}" />
        <path d="M${coreLine}" fill="none" stroke="#5b5851" stroke-width="0.8" opacity="0.6" />` : ''}
        <path d="${face}" fill="${look.face}" />
        ${base === 'honyaki' ? `
        <path d="M${hamon}" fill="none" stroke="#ffffff" stroke-width="4.5" opacity="0.55" />
        <path d="M${hamon} L${edgeLine(k, k.bevel).split(' L').reverse().join(' L')}Z" fill="#eeedea" />
        <path d="M${hamon}" fill="none" stroke="#ffffff" stroke-width="1.6" />` : ''}
        ${has('damascus') ? `<g clip-path="url(#fk-${sym})">${use('damascus')}</g>` : ''}
        <g clip-path="url(#fc-${sym})">
          ${['kurouchi', 'nashiji', 'migaki'].includes(base) ? `<g${has('damascus') ? ' opacity="0.55"' : ''}>${use(base)}</g>` : ''}
          ${has('tsuchime') ? use('tsuchime') : ''}
        </g>
        <path d="M${edgeLine(k, k.bevel)}" fill="none" stroke="#45423c" stroke-width="0.7" opacity="0.45" />
      </g>
      <path class="ka-line" d="${blade}" />
    </symbol>`);
  return sym;
}

/* A close-up square of a blade, for buttons. */
function finishSwatch(finish) {
  return `<svg class="fin-swatch" viewBox="58 2 48 50" aria-hidden="true"><use href="#${knifeSymbol('gyuto', finish)}" x="-162" y="-8" width="452" height="66" /></svg>`;
}

/* A knife drawing. All use the same view box, so sizes compare correctly. */
function knifeArt(id, cls = '', finish = '') {
  if (!KNIFE_ART[id]) return '';
  return `<svg class="knife-art ${cls}" viewBox="-162 -8 452 66" aria-hidden="true"><use href="#${knifeSymbol(id, finish)}" x="-162" y="-8" width="452" height="66" /></svg>`;
}

/* One knife standing tip up, for the rack in the Knife Roll. */
function standingKnife(id, finish) {
  if (!KNIFE_ART[id]) return '';
  return `<svg viewBox="0 0 66 452" aria-hidden="true"><g transform="translate(${33 - KNIFE_ART[id].h / 2},290) rotate(-90)"><use href="#${knifeSymbol(id, finish)}" x="-162" y="-8" width="452" height="66" /></g></svg>`;
}

/* The ten knives standing on a magnetic wooden rack. `found(id)` decides which
   are shown in full; the others stay silhouettes. */
function knifeRack(ids, found, { interactive = false, nameOf = id => id } = {}) {
  let x = 20;
  const knives = ids.filter(id => KNIFE_ART[id]).map(id => {
    const at = x;
    x += Math.max(KNIFE_ART[id].h, 30) + 15;
    const on = found(id);
    const attrs = interactive
      ? ` role="button" tabindex="0" data-id="${id}" aria-label="${on ? nameOf(id) : 'Undiscovered knife'}"` : '';
    return `<g class="rack-knife${on ? '' : ' unknown'}"${attrs} transform="translate(${at},300) rotate(-90)">
      <rect class="rack-hit" x="-162" y="-10" width="456" height="${Math.max(KNIFE_ART[id].h, 30) + 12}" />
      <use href="#knife-${id}" x="-162" y="-8" width="452" height="66" />
    </g>`;
  }).join('');
  const w = x + 5;
  return `<svg class="rack" viewBox="0 0 ${w} 466" ${interactive ? 'role="group" aria-label="Your knife rack"' : 'aria-hidden="true"'}>
    <rect class="rack-shade" x="0" y="214" width="${w}" height="42" rx="5" />
    <rect class="rack-bar" x="0" y="210" width="${w}" height="42" rx="5" />
    <path class="rack-grain" d="M8,220 H${w - 40} M30,230 H${w - 8} M8,241 H${w - 90}" />
    ${knives}
  </svg>`;
}

/* ---------- Every other knife ----------
   Same idea, for the Greater Codex. The unusual shapes are traced from photos
   and scaled to a common blade length (len, mm).
     p     = blade outline from the spine at the heel round to the heel
     own   = a complete outline, for blades without an ordinary neck
     bev   = height of the bevel, or face = the flat of the blade drawn out
     h     = handle: light, dark (Japanese), yo, yowood (Western, riveted),
             poly (butcher's), slab, bulb, two or none; s = its size
     set   = knives shown together in the size comparison
     b     = the space the drawing takes up: x, y, width, height */
const LIB_ART = {
  'lib-kiritsuke-gyuto': { p: 'L205,1 L240,24 C215,38 160,46 100,49 L0,50', len: 240, set: 'all', bev: 14, h: 'dark', b: [-160.4, -7.4, 402.8, 59.8] },
  'lib-kengata': { p: 'L176,1 L211,26 C190,38 140,45.5 80,48 L0,49', len: 210, set: 'all', bev: 14, h: 'dark', b: [-160.2, -7.2, 373.4, 58.4] },
  'lib-funayuki': { len: 180, p: 'L78.3,0 C115,1.6 151.6,9.5 179.7,24.6 C132.9,34.9 77.7,41.5 -0.3,46.3', set: 'all', bev: 15, h: 'light', b: [-160.0, -7.0, 341.8, 55.4] },
  'lib-hakata-bocho': { len: 165, p: 'L126.7,-0.1 L163.5,39.8 Q139.3,44.7 98.1,43.7 C46.7,42 22.8,39.7 -1.5,37.4', set: 'all', bev: 14, h: 'dark', b: [-159.9, -6.9, 325.4, 52.7] },
  'lib-usuba': { len: 195, p: 'L189.2,0 L195,42.3 L0,49', set: 'veg', bev: 16, h: 'light', b: [-160.1, -7.1, 357.2, 58.2] },
  'lib-kamagata-usuba': { len: 195, p: 'L144.1,0 C172.4,1.9 191.2,20.7 195,40.5 Q195,45.2 189.3,47.1 L0,49', set: 'veg', bev: 16, h: 'light', b: [-160.1, -7.1, 357.2, 58.2] },
  'lib-mukimono': { len: 190, p: 'L147.1,0 L188.5,31.7 L-1.5,40.2', face: 'M-9.4,-0.1 L147.1,0 L174.2,15.6 L-0,17.2 L-11.1,16Z', set: 'veg', h: 'light', b: [-160.1, -7.1, 350.7, 49.4] },
  'lib-kawamuki': { len: 90, p: 'L52,0 C68.3,0.8 82.7,10.7 89.8,25.2 L-0.2,30.3', set: 'veg', bev: 10, h: 'light', s: 0.85, b: [-135.8, -5.8, 227.1, 37.5] },
  'lib-negikiri': { len: 180, p: 'L175,0 L179.5,26 Q179,29.5 175,30 C150,37 110,43.5 60,44.5 C35,44.5 15,43 0,42', set: 'veg', bev: 15, h: 'light', b: [-160, -7, 342, 54] },
  'lib-suikakiri': { len: 330, p: 'L326.2,0 L329.5,46.5 Q328.9,55.5 322,57.1 C213.6,60.4 107.9,61.1 -0.5,60.3', set: 'veg', bev: 15, h: 'light', metal: 1, b: [-160.9, -7.9, 493.4, 71.5] },
  'lib-ko-bunka': { p: 'L107.4,0.7 L134.3,21.6 C112.2,28.8 86.9,33.1 49,34.9 L0,36', len: 135, set: 'small', bev: 10, h: 'dark', s: 0.9, b: [-143.9, -6.2, 279.8, 43.8] },
  'lib-ko-santoku': { p: 'L55.3,1.2 C96.4,2.4 124.8,9.6 134.3,23.2 C118.5,29.6 88.5,34.4 55.3,36 L0,36.8', len: 135, set: 'small', bev: 10, h: 'dark', s: 0.9, b: [-143.9, -6.2, 279.8, 44.6] },
  'lib-ko-gyuto': { p: 'L113.4,0.8 C137.5,1.5 155.4,5.3 165,12.9 C148.5,22.8 116.9,31.9 72.2,35.7 L0,38', len: 165, set: 'small', bev: 11, h: 'dark', s: 0.95, b: [-152.0, -6.6, 318.9, 46.5] },
  'lib-kurimuki': { len: 75, p: 'L48.6,0 L75.4,25.2 L0.4,27.6', set: 'small', bev: 13, h: 'light', s: 0.8, b: [-127.9, -5.5, 204.8, 34.6] },
  'lib-hon-deba': { p: 'L122.5,0 C163.3,1.1 193.7,7.9 210,16.9 C191.3,30.5 165.7,41.8 126,49.7 C84,57.6 40.8,59.9 0,61', len: 210, set: 'deba', bev: 27, h: 'light', s: 1.05, b: [-168.2, -7.5, 380.4, 70.8] },
  'lib-ai-deba': { len: 180, p: 'L90.4,0 C132.8,1.1 160.4,6.4 180,13.7 C140,37 92,48.5 50,51.8 L0,52.9', set: 'deba', bev: 20, h: 'light', b: [-160.0, -7.0, 342.1, 62.0] },
  'lib-ko-deba': { p: 'L61.3,0 C81.7,0.7 96.8,4.9 105,10.5 C95.7,18.9 82.8,25.9 63,30.8 C42,35.7 20.4,37.1 0,37.8', len: 105, set: 'deba', bev: 16, h: 'light', s: 0.85, b: [-135.8, -5.8, 242.3, 45.0] },
  'lib-mioroshi-deba': { len: 240, p: 'L142.4,0 C196.7,1.8 224,8.1 240.3,13.4 C207.8,27.8 153.5,35.8 99.2,37.3 L0.3,39.1', set: 'deba', bev: 16, h: 'light', b: [-160.4, -7.4, 403.1, 48.9] },
  'lib-funayuki-deba': { len: 150, p: 'L76.3,0 C110.2,1.7 131.4,5.9 150,13.6 C127.1,34.7 84.7,46.6 42.4,49.2 L0,50.8', set: 'deba', bev: 19, h: 'light', s: 0.95, b: [-151.9, -6.6, 303.7, 59.2] },
  'lib-ajikiri': { len: 105, p: 'L44.5,0.3 C74.3,2.8 92.2,8.7 104.8,15.2 C77.6,29.7 46.1,37.6 -0.2,39.2', set: 'deba', bev: 11, h: 'light', s: 0.85, b: [-135.8, -5.8, 242.1, 46.5] },
  'lib-yo-deba': { p: 'L122.5,0 C163.3,1 193.7,7.1 210,15.3 C191.3,27.5 165.7,37.7 126,44.9 C84,52 40.8,54.1 0,55.1', len: 210, set: 'deba', bev: 8, h: 'yo', b: [-133.0, -4.4, 345.1, 61.6] },
  'lib-saikachi-deba': { len: 195, p: 'L40.9,0 C90.9,0.7 150,8 191.8,20.4 L191.8,44.7 C150,57.1 72.7,66.6 21.8,66.2 Q-0.9,64.4 -3.2,60', set: 'deba', bev: 20, h: 'light', b: [-160.1, -7.1, 354.0, 75.4] },
  'lib-takohiki': { p: 'L286,1 L299,6 Q301,7 300.5,9 L298,28 C200,31 100,32.5 0,33', len: 300, set: 'sashimi', bev: 14, h: 'light', b: [-160.8, -7.8, 464.1, 43.5] },
  'lib-fuguhiki': { len: 270, p: 'C130.8,-1.2 213.3,3.1 268.5,14.2 C213.1,24.3 130.5,29.5 -1.5,30.6', set: 'sashimi', bev: 12, h: 'light', b: [-160.6, -7.6, 431.6, 40.7] },
  'lib-sakimaru-takohiki': { len: 300, p: 'L299.9,0 C298.1,12.4 292.5,19.1 283.7,22.2 C221.3,34.7 151.4,37.6 97.3,37.1 L-0.1,37.4', set: 'sashimi', bev: 17, h: 'light', b: [-160.7, -7.7, 463.4, 47.9] },
  'lib-kensaki-yanagiba': { len: 300, p: 'L270.5,0 C283.7,7.7 292.7,15 300,22.1 C253.2,35.6 189.6,36.9 119.5,34.3 L-0,31.8', set: 'sashimi', bev: 17, h: 'dark', b: [-160.7, -7.7, 463.5, 45.9] },
  'lib-sushikiri': { len: 240, p: 'L242,0 L239.6,27.7 C209.5,60.9 142.8,78.4 98.4,78.2 C54,76.8 20.8,67.8 2,52.2', face: 'M-16.6,-0.1 L242,0 L239.6,25.5 L-0.1,30 L-16.8,29.9Z', set: 'sashimi', h: 'light', b: [-160.4, -7.4, 404.8, 88.0] },
  'lib-magurokiri': { len: 540, p: 'L540.6,0 L525.4,26.4 C378.8,33.2 199.1,36.2 0.6,35.9', set: 'tuna', bev: 15, h: 'light', hl: 1.7, metal: 1, b: [-240.4, -9.7, 785.6, 50.2] },
  'lib-hancho-hocho': { p: 'C400,-3 800,-3 975,4 L1000,30 C800,41 400,43 0,42', len: 1000, set: 'tuna', bev: 17, h: 'light', hl: 2.3, metal: 1, b: [-310.1, -12.8, 1317.9, 62.9] },
  'lib-maguro-bocho': { p: 'C500,-4 950,-3 1172,6 L1200,34 C950,46 450,48 0,47', len: 1200, set: 'tuna', bev: 19, h: 'light', hl: 2.6, metal: 1, b: [-344.8, -14.2, 1554.0, 70.7] },
  'lib-oroshi-hocho': { p: 'C600,-5 1200,-4 1470,8 L1500,37 C1200,49 600,51 0,50', len: 1500, set: 'tuna', bev: 20, h: 'light', hl: 3, metal: 1, b: [-391.3, -16.3, 1902.6, 77.8] },
  'lib-edo-unagisaki': { len: 195, p: 'L194.4,0 L149,37.5 L-0.6,36.6', face: 'M-15.4,-1.9 L178.1,0.5 L142,18.6 L-0.3,17.1 L-15.7,16.8Z', set: 'eel', h: 'light', b: [-160.1, -7.1, 356.6, 46.7] },
  'lib-unagisaki': { len: 180, p: 'L179.4,0 L137.5,42.7 L-0.6,41.7', face: 'M-14.2,-2.2 L164.4,0.6 L131.1,21.2 L-0.3,19.5 L-14.5,19.2Z', set: 'eel', h: 'light', b: [-160.0, -7.0, 341.4, 51.7] },
  'lib-osaka-unagisaki': { len: 180, own: 'M0,0 L164.2,0 L123.8,29.9 L-7.2,24.5 Q-15.8,23.4 -15.8,12.2 Q-15.8,1.8 -10.8,0.7Z', face: 'M-10.8,0 L141.8,0 L108,27.4 L-7.2,22.3 Q-13.7,21.2 -14.4,12.2Z', set: 'eel', h: 'none', x: '<circle class="ka-hole" cx="-1" cy="12.6" r="3.2"/>', b: [-17.3, -1.5, 183.0, 32.9] },
  'lib-kyoto-unagisaki': { len: 107, p: 'L87.1,-0.6 C95.5,0.4 99.4,6.7 99.9,15.1 L104.6,63.7 L23.4,59.1 C19.1,46.9 12.7,31.2 -2.4,22.7', flush: 1, set: 'eel', bev: 27, h: 'light', s: 1.12, face: 'M-5,-5 H106 L104,37 L8,32 L-5,30Z', b: [-161.7, -7.2, 267.9, 72.5] },
  'lib-nagoya-unagisaki': { len: 97, p: 'L91.7,-0 Q95.1,0.2 95.9,4.6 L97.6,16 L4,22.8 L0.6,20.9', set: 'eel', bev: 5, h: 'light', b: [-159.5, -6.5, 258.7, 30.9] },
  'lib-dojosaki': { len: 120, p: 'L120,0 L87.7,33.7 L0,38.3', face: 'M-13.6,-0.2 L101.3,-0.2 L82.7,18 L0.6,20.7 L-13.4,11.8Z', set: 'eel', h: 'light', s: 0.9, b: [-143.8, -6.1, 265.3, 45.9] },
  'lib-hamo-kiri': { len: 285, p: 'L284.3,0.6 Q277.1,36.4 261.6,55.4 C198.9,60.3 104.7,61.2 -0.7,62.1', set: 'fish', bev: 31, h: 'light', s: 1.05, b: [-168.6, -8.0, 455.6, 72.8] },
  'lib-katsuo-hocho': { len: 255, p: 'L230,0 L260.9,20.2 L228.2,43 C191.7,45.5 95,50.5 5.9,44.9', face: 'M-3.9,0.1 L230,0 L242.1,9.4 L217.1,24.6 C181.5,26.3 88.1,29.2 5.8,27.6 L-1.1,20.8Z', set: 'fish', h: 'light', b: [-160.5, -7.5, 423.9, 57.5] },
  'lib-kujira-hocho': { len: 360, p: 'C100,-4 180,-4 246,-12.7 C275,-16 300,-21 324,-28.5 Q344,-29 360,-26 C356,-4 350,8 342,21 C331,38 308,51 280,59 C230,71 100,71 0,71', face: 'M-30,-40 H330 C330,-14 326,2 312,17 C302,30 285,36 261,38 C200,42 90,48 -30,49Z', set: 'fish', h: 'dark', s: 1.3, hl: 1.3, dy: 3, b: [-251, -32, 613, 106] },
  'lib-kaniwari': { len: 180, p: 'L180,0 C177,9 173,20 167,29 C161,38 148,45 132,47.5 C90,53 40,57 0,58.5', face: 'M-20,-5 H165 C169,10 161,26 141,31 C100,38 40,42 0.5,43 H-20Z', set: 'deba', h: 'light', b: [-160, -7, 342, 68] },
  'lib-sakekiri': { len: 180, p: 'L58.6,-0 C108.3,0.8 144.9,9.5 179.6,26.4 C148.8,42.5 92.6,53.4 -0.4,56', set: 'fish', bev: 15, h: 'dark', s: 1.05, b: [-168.0, -7.3, 349.6, 65.4] },
  'lib-ikasaki': { len: 120, p: 'L51.1,-0 C82.1,0.6 102.8,6.1 127.4,18.9 C113.3,25.4 82.3,32.1 51.3,33 L7.4,33.8', set: 'fish', bev: 11, h: 'dark', s: 0.9, face: 'M-20,-5 L51,-11 C82,-10 103,-5 128,8 C113,14.4 82,21 51,22 L-2,22.8 L-20,20Z', b: [-143.8, -6.1, 272.8, 41.5] },
  'lib-tarasaki': { len: 210, own: 'M-2.3,-0 L108.8,-0.6 C147.7,-0.2 179.6,10.2 207.7,32.2 C186.7,46.9 141.4,58 93.2,58.6 L1.9,60.7 Q0.3,49.3 4.3,40.7 L15.8,37.8 C25.8,30.8 23.1,15.5 11.9,16 L0.3,17Z', set: 'fish', bev: 12, h: 'dark', dx: 13, face: 'M-5,-5 L110,-12.5 C147,-12 180,-2 208,20 C187,35 141,46 93,46.6 L1,48.7 L-5,20Z', b: [-147.1, -7.1, 356.9, 69.9] },
  'lib-gishiki-bocho': { len: 330, p: 'L317.1,0 L332.5,1.2 C324.8,22.7 310.5,40.9 288.6,44.9 C224,48.6 122.7,44.5 2.5,43.8', set: 'fish', bev: 17, h: 'dark', b: [-160.9, -7.9, 496.4, 57.3] },
  'lib-kaimuki': { p: 'L78,1 Q95,2 95,11 Q95,21 78,21 L0,20', len: 95, set: 'fish', bev: 0, h: 'light', s: 0.85, flush: 1, b: [-123.1, -5.8, 219.6, 28.2] },
  'lib-garasuki': { len: 180, p: 'L166.6,0 L180,5.4 L0,43.9', set: 'meat', bev: 7, h: 'yo', b: [-132.9, -4.2, 314.7, 50.0] },
  'lib-hankotsu': { len: 150, p: 'L129.2,-0 L150.2,8.1 C129.4,14.4 90.3,18.7 64.2,20.9 C38.1,23 25.1,24 9.4,23.9 Q0.3,23 0.2,15.9', flush: 1, set: 'meat', bev: 4, h: 'yo', b: [-119.6, -4.0, 271.4, 34.4] },
  'lib-chukabocho': { len: 220, p: 'L219.1,0 L220,85.6 C158.9,92.1 64.9,91.2 0,87.4', set: 'meat', bev: 8, h: 'yo', b: [-133.1, -4.5, 355.2, 97.0] },
  'lib-reito-hocho': { p: 'L212,0 L232,12 L219,13.5 L226,23 L214,27 Q209.5,24.6 205.0,27.0 Q200.6,24.6 196.1,27.0 Q191.6,24.6 187.1,27.0 Q182.7,24.6 178.2,27.0 Q173.7,24.6 169.2,27.0 Q164.7,24.6 160.3,27.0 Q155.8,24.6 151.3,27.0 Q146.8,24.6 142.3,27.0 Q137.9,24.6 133.4,27.0 Q128.9,24.6 124.4,27.0 Q120.0,24.6 115.5,27.0 Q111.0,24.6 106.5,27.0 Q102.0,24.6 97.6,27.0 Q93.1,24.6 88.6,27.0 Q84.1,24.6 79.7,27.0 Q75.2,24.6 70.7,27.0 Q66.2,24.6 61.7,27.0 Q57.3,24.6 52.8,27.0 Q48.3,24.6 43.8,27.0 Q39.3,24.6 34.9,27.0 Q30.4,24.6 25.9,27.0 Q21.4,24.6 17.0,27.0 Q12.5,24.6 8.0,27.0 L0,27', len: 230, set: 'meat', bev: 6, h: 'yowood', flush: 1, b: [-120.1, -4.5, 354.2, 35.4] },
  'lib-mochikiri': { len: 200, own: 'M0,0 Q110,14 220,0 L220,16 Q213,18 210,26 L205,52 Q110,67 15,52 L10,26 Q7,18 0,16Z', face: 'M-5,-20 H225 V25 Q110,41 -5,25Z', set: 'noodle', h: 'pair', b: [-134, -27, 488, 92] },
  'lib-udonkiri': { len: 270, own: 'M0,0 L166.8,0 L169.3,107.9 L165.5,109.3 L-100.7,120 L-91.1,88.1 Q-88.6,82.9 -82.1,82.7 L1.9,80.8Z', set: 'noodle', bev: 20, h: 'slab', sx: -116, b: [-117.7, -4.7, 288.7, 126.4] },
  'lib-sobakiri': { len: 300, set: 'noodle', own: 'M0,0 L178,0 L178,120 L-122,120 L-122,88 Q-122,82 -115,82 L0,82Z', bev: 18, h: 'slab', sx: -122, b: [-123.8, -4.8, 303.6, 126.6] },
  'lib-menkiri': { len: 240, set: 'noodle', own: 'M0,0 L182,0 L182,106 L-58,106 L-53,86 Q-51,80 -45,80 L0,80Z', bev: 18, h: 'slab', sx: -112, b: [-113.8, -4.8, 297.5, 112.5] },
  'lib-kashikiri': { p: 'L240,0 L240,82 L0,82', len: 240, set: 'noodle', bev: 15, h: 'light', s: 1.05, b: [-168.3, -7.7, 410.8, 92.1] },
  'lib-pankiri': { p: 'L214,0 C231,1 240,12 240,24 Q240,33 233,34 Q229.0,31.4 225.0,34.0 Q220.9,31.5 216.9,34.1 Q212.9,31.5 208.9,34.1 Q204.9,31.5 200.9,34.1 Q196.8,31.6 192.8,34.2 Q188.8,31.6 184.8,34.2 Q180.8,31.6 176.8,34.2 Q172.7,31.7 168.7,34.3 Q164.7,31.7 160.7,34.3 Q156.7,31.7 152.6,34.4 Q148.6,31.8 144.6,34.4 Q140.6,31.8 136.6,34.4 Q132.6,31.8 128.5,34.5 Q124.5,31.9 120.5,34.5 Q116.5,31.9 112.5,34.5 Q108.4,32.0 104.4,34.6 Q100.4,32.0 96.4,34.6 Q92.4,32.0 88.4,34.6 Q84.3,32.1 80.3,34.7 Q76.3,32.1 72.3,34.7 Q68.3,32.1 64.2,34.8 Q60.2,32.2 56.2,34.8 Q52.2,32.2 48.2,34.8 Q44.2,32.2 40.1,34.9 Q36.1,32.3 32.1,34.9 Q28.1,32.3 24.1,34.9 Q20.1,32.3 16.0,35.0 Q12.0,32.4 8.0,35.0 L0,35', len: 240, set: 'noodle', bev: 6, h: 'yo', b: [-133.2, -4.6, 375.5, 41.8] },
  'lib-french-chef-s-knife': { p: 'C70,3 140,12 200,31 C185,37 160,42 120,43.5 L0,45', len: 200, set: 'west', bev: 5, h: 'yo', b: [-133.0, -4.4, 335.0, 51.3] },
  'lib-german-chef-s-knife': { p: 'L115,1 C160,3 186,10 200,20 C182,36 140,46 85,48 C50,49 20,48.5 0,47.5', len: 200, set: 'west', bev: 5, h: 'yo', bol: 1, b: [-133.0, -4.4, 335.0, 54.9] },
  'lib-utility-knife': { p: 'L95,1 C125,3 142,9 150,15 C130,22 95,25.5 60,26 L0,27', len: 150, set: 'west', bev: 4, h: 'yo', s: 0.9, b: [-119.5, -3.7, 271.1, 32.4] },
  'lib-paring-knife': { p: 'L50,0.5 C70,1.5 82,6 90,11 C76,17 55,19.5 35,20 L0,20', len: 90, set: 'west', bev: 3, h: 'yo', s: 0.8, flush: 1, b: [-95.9, -3.4, 187.4, 27.9] },
  'lib-bird-s-beak-knife': { len: 70, p: 'C28.8,-2 58.6,4.5 70,18.9 C48.7,14.4 23.8,15.9 0,20.4', flush: 1, set: 'west', bev: 3, h: 'yo', s: 0.8, b: [-95.9, -3.4, 167.4, 27.9] },
  'lib-sheep-s-foot-paring-knife': { p: 'L50,0 C64,1 75,9 80,19.5 L0,20', len: 80, set: 'west', bev: 3, h: 'yo', s: 0.8, flush: 1, b: [-95.9, -3.4, 177.4, 27.9] },
  'lib-tomato-knife': { p: 'L106,0 Q120,1 120,10 Q119,17 110,18 Q107.5,16.4 105.0,18.0 Q102.6,16.5 100.1,18.1 Q97.6,16.5 95.1,18.1 Q92.7,16.6 90.2,18.2 Q87.7,16.6 85.2,18.2 Q82.8,16.7 80.3,18.3 Q77.8,16.7 75.3,18.3 Q72.9,16.8 70.4,18.4 Q67.9,16.8 65.4,18.4 Q63.0,16.9 60.5,18.5 Q58.0,16.9 55.5,18.5 Q53.0,16.9 50.6,18.6 Q48.1,17.0 45.6,18.6 Q43.1,17.0 40.7,18.7 Q38.2,17.1 35.7,18.7 Q33.2,17.1 30.8,18.8 Q28.3,17.2 25.8,18.8 Q23.3,17.2 20.9,18.9 Q18.4,17.3 15.9,18.9 Q13.4,17.3 11.0,19.0 Q8.5,17.4 6.0,19.0 L0,19', len: 120, set: 'west', bev: 4, h: 'yo', s: 0.8, flush: 1, b: [-95.9, -3.4, 217.4, 27.9] },
  'lib-bread-knife': { p: 'L204,0 C222,1 230,11 230,22 Q230,31 223,32 Q218.5,29.4 214.0,32.1 Q209.6,29.5 205.1,32.2 Q200.6,29.6 196.1,32.2 Q191.6,29.7 187.2,32.3 Q182.7,29.8 178.2,32.4 Q173.7,29.9 169.2,32.5 Q164.8,29.9 160.3,32.6 Q155.8,30.0 151.3,32.7 Q146.9,30.1 142.4,32.8 Q137.9,30.2 133.4,32.8 Q128.9,30.3 124.5,32.9 Q120.0,30.4 115.5,33.0 Q111.0,30.4 106.5,33.1 Q102.1,30.5 97.6,33.2 Q93.1,30.6 88.6,33.2 Q84.1,30.7 79.7,33.3 Q75.2,30.8 70.7,33.4 Q66.2,30.9 61.8,33.5 Q57.3,30.9 52.8,33.6 Q48.3,31.0 43.8,33.7 Q39.4,31.1 34.9,33.8 Q30.4,31.2 25.9,33.8 Q21.4,31.3 17.0,33.9 Q12.5,31.4 8.0,34.0 L0,34', len: 230, set: 'west', bev: 6, h: 'yo', b: [-133.2, -4.5, 365.3, 40.7] },
  'lib-offset-bread-knife': { len: 230, set: 'west', own: 'M-34,-27 L-20,-27 Q-9,-27 -6,-18 Q-3,0 8,0 L216,0 Q230,1 230,12 L230,27 Q225.5,24.4 221.0,27.0 Q216.6,24.5 212.1,27.1 Q207.6,24.5 203.1,27.1 Q198.6,24.5 194.2,27.2 Q189.7,24.6 185.2,27.2 Q180.7,24.6 176.2,27.2 Q171.8,24.7 167.3,27.3 Q162.8,24.7 158.3,27.3 Q153.8,24.7 149.4,27.4 Q144.9,24.8 140.4,27.4 Q135.9,24.8 131.4,27.4 Q127.0,24.9 122.5,27.5 Q118.0,24.9 113.5,27.5 Q109.0,24.9 104.6,27.6 Q100.1,25.0 95.6,27.6 Q91.1,25.0 86.6,27.6 Q82.2,25.1 77.7,27.7 Q73.2,25.1 68.7,27.7 Q64.2,25.1 59.8,27.8 Q55.3,25.2 50.8,27.8 Q46.3,25.2 41.8,27.8 Q37.4,25.3 32.9,27.9 Q28.4,25.3 23.9,27.9 Q19.4,25.3 15.0,28.0 Q10.5,25.4 6.0,28.0 Q-6,28 -10,14 Q-13,-8 -34,-9Z', bev: 6, h: 'yo', dx: -20, dy: -27.5, face: 'M-40,-30 H232 V21 L-5,22 L-12,14 L-40,-4Z', b: [-153.3, -32.2, 385.6, 62.4] },
  'lib-carving-knife': { p: 'L175,1 C218,3 240,9 250,15 C232,23 190,27 130,28.5 L0,30', len: 250, set: 'west', bev: 4, h: 'yo', b: [-133.3, -4.7, 385.6, 36.9] },
  'lib-steak-knife': { p: 'C50,0 95,3 120,14 L112,16 Q110.0,14.8 108.0,16.1 Q106.0,14.9 104.0,16.2 Q102.0,15.0 100.0,16.2 Q98.0,15.1 96.0,16.3 Q94.0,15.1 92.0,16.4 Q90.0,15.2 88.0,16.5 Q86.0,15.3 84.0,16.5 Q82.0,15.4 80.0,16.6 Q78.0,15.5 76.0,16.7 Q74.0,15.5 72.0,16.8 Q70.0,15.6 68.0,16.8 Q66.0,15.7 64.0,16.9 Q62.0,15.8 60.0,17.0 Q58.0,15.8 56.0,17.1 Q54.0,15.9 52.0,17.2 Q50.0,16.0 48.0,17.2 Q46.0,16.1 44.0,17.3 Q42.0,16.1 40.0,17.4 Q38.0,16.2 36.0,17.5 Q34.0,16.3 32.0,17.5 Q30.0,16.4 28.0,17.6 Q26.0,16.5 24.0,17.7 Q22.0,16.5 20.0,17.8 Q18.0,16.6 16.0,17.8 Q14.0,16.7 12.0,17.9 Q10.0,16.8 8.0,18.0 L0,18', len: 120, set: 'west', bev: 4, h: 'yowood', s: 0.8, flush: 1, b: [-95.9, -3.4, 217.4, 27.9] },
  'lib-boning-knife': { p: 'C40,3 110,5 150,14 C130,19 90,18 50,19 C25,20 12,26 0,28', len: 150, set: 'butcher', bev: 3, h: 'poly', flush: 1, b: [-133.0, -6.2, 284.7, 38.3] },
  'lib-fillet-knife': { p: 'C60,1 130,5 180,11 C140,18 80,19 0,21', len: 180, set: 'butcher', bev: 3, h: 'poly', flush: 1, s: 0.95, b: [-126.6, -6.1, 308.4, 36.9] },
  'lib-breaking-knife': { p: 'C90,8 175,6 250,-18 C215,20 150,37 80,37 C40,37 12,33 0,30', len: 250, set: 'butcher', bev: 5, h: 'poly', flush: 1, b: [-133.6, -20.3, 385.9, 59.6] },
  'lib-cimeter': { p: 'C110,9 210,6 300,-20 C262,22 180,41 95,41 C45,41 14,35 0,31', len: 300, set: 'butcher', bev: 5, h: 'poly', flush: 1, b: [-133.9, -22.6, 436.5, 66.2] },
  'lib-butcher-knife': { p: 'L145,-1 C185,-2 212,1 230,7 C220,33 180,53 130,54 C90,54 40,47 0,44', len: 230, set: 'butcher', bev: 6, h: 'poly', b: [-141.5, -6.7, 373.7, 62.9] },
  'lib-meat-cleaver': { len: 180, p: 'C62.9,1.3 97.8,-1.3 119.5,-8.7 C132.5,-14.2 145.6,-15.4 160.4,-15.7 Q174.4,-16 175.5,-5.6 L181.8,80.8 L1.8,81.2', set: 'butcher', bev: 6, h: 'yo', x: '<circle class="ka-hole" cx="159" cy="1" r="6"/>', b: [-132.9, -17.6, 316.6, 100.7] },
  'lib-ham-slicer': { p: 'L262,0.5 C280,1.5 288,5 290,9.5 C287,15 278,17.5 260,18 L0,20', len: 290, set: 'butcher', bev: 3, h: 'yo', s: 0.95, flush: 1, b: [-114.5, -4.7, 406.9, 34.4] },
  'lib-salmon-slicer': { p: 'L287,0 Q300,1 300,13 Q300,25 287,26 L0,27', len: 300, set: 'butcher', bev: 3, h: 'yo', flush: 1, x: '<ellipse class="ka-gran" cx="22" cy="20" rx="2.6" ry="5"/><ellipse class="ka-gran" cx="35" cy="20" rx="2.6" ry="5"/><ellipse class="ka-gran" cx="48" cy="20" rx="2.6" ry="5"/><ellipse class="ka-gran" cx="61" cy="20" rx="2.6" ry="5"/><ellipse class="ka-gran" cx="74" cy="20" rx="2.6" ry="5"/><ellipse class="ka-gran" cx="87" cy="20" rx="2.6" ry="5"/><ellipse class="ka-gran" cx="100" cy="20" rx="2.6" ry="5"/><ellipse class="ka-gran" cx="113" cy="20" rx="2.6" ry="5"/><ellipse class="ka-gran" cx="126" cy="20" rx="2.6" ry="5"/><ellipse class="ka-gran" cx="139" cy="20" rx="2.6" ry="5"/><ellipse class="ka-gran" cx="152" cy="20" rx="2.6" ry="5"/><ellipse class="ka-gran" cx="165" cy="20" rx="2.6" ry="5"/><ellipse class="ka-gran" cx="178" cy="20" rx="2.6" ry="5"/><ellipse class="ka-gran" cx="191" cy="20" rx="2.6" ry="5"/><ellipse class="ka-gran" cx="204" cy="20" rx="2.6" ry="5"/><ellipse class="ka-gran" cx="217" cy="20" rx="2.6" ry="5"/><ellipse class="ka-gran" cx="230" cy="20" rx="2.6" ry="5"/><ellipse class="ka-gran" cx="243" cy="20" rx="2.6" ry="5"/><ellipse class="ka-gran" cx="256" cy="20" rx="2.6" ry="5"/><ellipse class="ka-gran" cx="269" cy="20" rx="2.6" ry="5"/><ellipse class="ka-gran" cx="282" cy="20" rx="2.6" ry="5"/>', b: [-120.5, -4.9, 423.0, 36.2] },
  'lib-cheese-knife': { p: 'L98,0 C114,-1 124,-7 134,-11 L128,-1 L140,1 C128,13 112,23 95,25 L0,26', len: 130, set: 'butcher', bev: 4, h: 'yo', s: 0.85, flush: 1, x: '<ellipse class="ka-hole" cx="22" cy="11" rx="8.5" ry="5.5"/><ellipse class="ka-hole" cx="48" cy="11" rx="8.5" ry="5.5"/><ellipse class="ka-hole" cx="74" cy="11" rx="8.5" ry="5.5"/>', b: [-101.8, -12.5, 243.3, 40.0] },
  'lib-oyster-knife': { len: 75, set: 'butcher', bev: 0, h: 'bulb', flush: 1, own: 'M0,3 L52,4 C65,5 72,8 75,11 C72,14 65,17 52,18 L0,19Z', b: [-93.5, -8.6, 170.0, 39.3] },
  'lib-mezzaluna': { len: 250, set: 'butcher', own: 'M-10,0 C45,58 205,58 260,0 L246,-4 C200,34 50,34 4,-4Z', bev: 6, h: 'two', b: [-13.6, -63.6, 277.3, 108.8] }
};
const HOME_SETS = { gyuto: 'all', santoku: 'all', bunka: 'all', kiritsuke: 'all', nakiri: 'veg', petty: 'small', deba: 'deba', yanagiba: 'sashimi', honesuki: 'meat', sujihiki: 'meat' };

function libHandle(k) {
  const s = k.s || 1, dark = k.h === 'dark';
  const g = (x, y, body) => `<g transform="translate(${x + (k.dx || 0)},${y + (k.dy || 0)}) scale(${s})">${body}</g>`;
  const yo = wood => g(k.flush ? 13 * s : 0, 0, `
    <path class="${wood ? 'ka-dark' : 'ka-black'}" d="M-26,-1 C-60,-2.500 -95,-3.500 -118,0 Q-131,3 -131,14 L-129,26 Q-123,31 -114,27 C-95,19.500 -60,20 -26,20.500Z" />
    <path class="ka-bolster" d="M-27,-1 H-13 V20 H-27Z" />
    <path class="ka-rivet" d="M-45,9.500 h.01 M-74,9 h.01 M-103,10 h.01" />`);
  switch (k.h) {
    case 'light': case 'dark': {
      const w = 111 * (k.hl || 1);
      return g(k.flush ? 15 * s : 0, 0, `
        <rect class="ka-${k.h}" x="${-47 - w}" y="-5" width="${w + 1}" height="24" rx="3" />
        <path class="ka-facet" d="M${-45 - w},1.500 H-46 M${-45 - w},12.500 H-46" />
        <path class="${k.metal ? 'ka-bolster' : 'ka-ferrule'}" d="M-47,-5 h32 v24 h-32Z" />
        <path class="ka-shine" d="M-46,1.500 h30 M-46,12.500 h30" />`);
    }
    case 'yo': return yo(false);
    case 'yowood': return yo(true);
    case 'poly': return g(k.flush ? 0 : -8, 0, `<path class="ka-black" d="M1,-2 L-20,-2 C-60,-6 -100,-5 -122,0 Q-133,3 -131,16 L-127,28 Q-119,32 -112,24 C-95,16 -60,18 -36,20 L-18,28 Q-3,33 1,28Z" />`);
    case 'slab': return `<rect class="ka-light" x="${k.sx}" y="-3" width="${-k.sx + 3}" height="40" rx="7" /><path class="ka-facet" d="M${k.sx + 6},9 H-2 M${k.sx + 6},25 H-2" />`;
    case 'bulb': return `<path class="ka-dark" d="M2,3 L-6,2 C-14,-6 -40,-9 -66,-6 C-86,-3 -92,2 -92,11 C-92,20 -86,25 -66,28 C-40,31 -14,28 -6,20 L2,19Z" />`;
    case 'pair': {
      const end = libHandle({ h: 'light', hl: 0.86, dx: 14, dy: -4 });
      return `<g transform="rotate(7)">${end}</g><g transform="translate(220,0) scale(-1,1) rotate(7)">${end}</g>`;
    }
    case 'two': return [-3, 253].map(x => `<path class="ka-bolster" d="M${x - 3},-14 h6 v14 h-6Z" /><rect class="ka-dark" x="${x - 9}" y="-62" width="18" height="50" rx="8" />`).join('');
    default: return '';
  }
}

function libSymbol(id, k) {
  const s = k.s || 1, japanese = k.h === 'light' || k.h === 'dark';
  const h = k.p ? +k.p.match(/,(-?[\d.]+)$/)[1] : 0;
  const cut = Math.min(20 * s, h - 3);
  const blade = k.own || (k.flush ? `M0,0 ${k.p}Z`
    : japanese ? `M${-15 * s},.5 L0,0 ${k.p} L0,${cut} Q0,${14 * s} ${-7 * s},${14 * s} L${-15 * s},${14 * s}Z`
    : `M${-14 * s},0 L0,0 ${k.p} ${k.bol ? `L${-13 * s},${h - 2} L${-13 * s},0Z` : `L0,${cut + 1} Q0,${18 * s} ${-4 * s},${18 * s} L${-14 * s},${18 * s}Z`}`);
  const face = k.face ? `<path class="ka-face" d="${k.face}" />`
    : `<path class="ka-face" d="${blade}" transform="translate(0,${-(k.bev || 0)})" />${k.own || k.flush ? '' : `<path class="ka-face" d="M-20,-5 H.5 V${h - (k.bev || 0)} H-20Z" />`}`;
  return `
    <symbol id="knife-${id}" viewBox="-162 -8 452 66" overflow="visible">
      <clipPath id="clip-${id}"><path d="${blade}" /></clipPath>
      ${k.h === 'slab' ? '' : libHandle(k)}
      <path class="ka-bevel" d="${blade}" />
      <g clip-path="url(#clip-${id})">${face}</g>
      <path class="ka-line" d="${blade}" />
      ${k.x || ''}${k.h === 'slab' ? libHandle(k) : ''}
    </symbol>`;
}

/* Which box a drawing needs: its own, or one shared by its whole set so the
   knives keep their real proportions to each other. */
const artBox = id => LIB_ART[id] ? LIB_ART[id].b : KNIFE_ART[id] ? [-160, -7, 160 + artLength(id) + 2, KNIFE_ART[id].h + 9] : null;
const artLength = id => LIB_ART[id] ? LIB_ART[id].len : Math.max(...KNIFE_ART[id].top.match(/-?[\d.]+(?=,)/g).map(Number));
const artSet = id => LIB_ART[id] ? LIB_ART[id].set : HOME_SETS[id];
const setMembers = set => [...Object.keys(HOME_SETS), ...Object.keys(LIB_ART)].filter(id => artSet(id) === set);
function setSpan(set) {
  const boxes = setMembers(set).map(artBox);
  const x = Math.min(...boxes.map(b => b[0]));
  return [x, Math.max(...boxes.map(b => b[0] + b[2])) - x];
}
/* One knife, filling the width, or (inSet) at the shared scale of its set. */
function anyKnifeArt(id, cls = '', inSet = false) {
  const b = artBox(id);
  if (!b) return '';
  const [x, w] = inSet ? setSpan(artSet(id)) : [b[0], b[2]];
  return `<svg class="knife-art ${cls}" viewBox="${x} ${b[1]} ${w} ${b[3]}" preserveAspectRatio="xMinYMid meet" style="--ks:${(w / 290).toFixed(2)}" aria-hidden="true"><use href="#knife-${id}" x="-162" y="-8" width="452" height="66" /></svg>`;
}
document.body.insertAdjacentHTML('afterbegin',
  `<svg width="0" height="0" style="position:absolute" aria-hidden="true">${Object.entries(LIB_ART).map(([id, k]) => libSymbol(id, k)).join('')}</svg>`);
