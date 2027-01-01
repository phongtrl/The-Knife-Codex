/* The Knife Journey: a small pixel adventure. Content is in game-data.js and
   drawings in game-art.js. The save lives in state.game, so it is stored with
   the rest of the progress, on the device and in the account. */
(() => {
  const D = GAME_DATA, A = GameArt;
  const VW = 240, VH = 192, T = 16;
  const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
  const SOLID = new Set([...'~TLDXwhsgqbktc']);
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const el = id => document.getElementById(id);
  const yen = n => '¥' + Math.round(n).toLocaleString('en-US');
  const rand = n => Math.floor(Math.random() * n);
  const pick = a => a[rand(a.length)];
  const wait = ms => new Promise(r => setTimeout(r, ms));

  let G = null;            // the save: the same object as state.game
  let map = null;          // the map being shown
  let busy = false;        // a conversation or menu has control
  let run = 0;             // goes up when a new save is loaded, to stop old scripts
  let held = [];           // direction keys held down, newest last
  let fast = false;
  const me = { x: 0, y: 0, dir: 'down', px: 0, py: 0, moving: 0, step: 0 };
  let scene = null;        // duel scene, when one is on screen
  const cv = el('g-canvas');
  const ctx = cv.getContext('2d');

  /* ---------- The save ---------- */
  function newSave(name, look) {
    return { v: 1, born: Date.now(), played: 0, name, look, town: 'sakai', room: 'forge', x: 5, y: 4, dir: 'up',
      yen: 500, knives: {}, roll: 0, stones: [1000], seals: [], quest: {}, ach: [], found: [], flags: {},
      stats: { jobs: 0, perfect: 0, shifts: 0, duels: 0, match: 0, grass: 0, earned: 0, steps: 0 } };
  }

  /* Fill in anything missing so an old or damaged save can't stop the game. */
  function repair(g) {
    const base = newSave('Chef', { ...D.keepers.kitchen, hat: 'none' });
    for (const k of Object.keys(base)) if (typeof g[k] !== typeof base[k] || Array.isArray(g[k]) !== Array.isArray(base[k])) g[k] = base[k];
    g.stats = { ...base.stats, ...g.stats };
    if (!D.towns[g.town]) { g.town = 'sakai'; g.room = ''; }
    if (!(g.roll in D.rolls)) g.roll = 0;
    Object.keys(g.knives).forEach(id => { if (!D.knives[id]) delete g.knives[id]; });
    return g;
  }

  let lastTick = 0, unsaved = false;
  function save() {
    if (!G) return;
    Object.assign(G, { town: map.town, room: map.room, x: me.x, y: me.y, dir: me.dir });
    G.saves = (G.saves || 0) + 1;      // newerGame in app.js counts these and the steps
    state.game = G;
    unsaved = false;
    saveProgress();
  }
  const knifeIds = () => Object.keys(G.knives);
  const capacity = () => D.rolls[G.roll].cap;
  const cap = () => Math.max(...D.stones.filter(s => G.stones.includes(s.id)).map(s => s.cap));
  const knifeInfo = id => state.byId[id] || state.libById[id] || {};
  const knifeName = id => D.knives[id]?.name || knifeInfo(id).name || id;
  const japanSeals = () => D.japan.filter(t => G.seals.includes(t)).length;

  function earn(n) { n = Math.round(n); G.yen += n; G.stats.earned += n; hud(); }

  async function checkGoals() {
    for (const a of D.achievements) {
      if (G.ach.includes(a.id) || !a.test(G.stats, G)) continue;
      G.ach.push(a.id);
      earn(a.yen);
      await say(`Achievement: ${a.name}!\n${a.text}. You receive ${yen(a.yen)}.`);
    }
  }

  /* ---------- Maps ---------- */
  const maps = {};
  function townMap(id) {
    if (maps[id]) return maps[id];
    const t = { ...D.towns[id] }, p = D.plans[t.plan];
    t.pal = A.theme(t);
    const fx = (x, w = 1) => t.flip ? p.w - x - w : x;
    const g = Array.from({ length: p.h }, (_, y) => Array.from({ length: p.w }, (_, x) => (x === 0 || y === 0 || x === p.w - 1 || y === p.h - 1) ? 'T' : '.'));
    p.ops.forEach(([ch, x, y, w, h]) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) g[y + j][fx(x, w) + i] = ch; });
    const b = {}, doors = {};
    Object.entries(p.b).forEach(([kind, [x, y, w, d]]) => {
      b[kind] = [fx(x, w), y, w, t.flip ? w - 1 - d : d];
      const [bx, by, bw, bd] = b[kind];
      for (let j = 0; j < 4; j++) for (let i = 0; i < bw; i++) g[by + j][bx + i] = 'X';
      g[by + 3][bx + bd] = 'O';
      doors[`${bx + bd},${by + 3}`] = kind;
    });
    const spot = ([x, y]) => [fx(x), y];
    const people = [{ at: spot(p.rival), look: t.rival[1], role: 'rival', name: t.rival[0] },
      ...p.folk.map((at, i) => ({ at: spot(at), look: folkLook(id, i), role: 'folk', i, name: 'Neighbour' }))];
    const m = { id, town: id, room: '', t, w: p.w, h: p.h, g: g.map(r => r.join('')), b, doors, people, finds: p.finds.map(spot) };
    m.base = [0, 1].map(frame => paint(m, frame));
    return maps[id] = m;
  }

  function folkLook(id, i) {
    const n = [...id].reduce((a, c) => a + c.charCodeAt(0), i * 37), L = D.look;
    return { skin: n % 6, hair: L.hair[n % 10], hairColor: (n * 3) % 8, top: L.top[(n + i) % 5], topColor: (n * 7) % 8, eyes: n % 6, face: i ? 'happy' : 'calm', hat: n % 4 === 0 ? 'cap' : 'none', body: L.body[n % 3] };
  }

  function paint(m, frame) {
    const c0 = A.canvas(m.w * T, m.h * T), c = c0.getContext('2d');
    for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) A.tile(c, m.g[y][x], x, y, m.t, m.g, frame);
    Object.entries(m.b).forEach(([kind, b]) => A.building(c, kind, b, m.t));
    return c0;
  }

  function roomMap(town, room) {
    const id = `${town}/${room}`;
    if (maps[id]) return maps[id];
    const t = { ...D.towns[town] }, g = D.rooms[room];
    const people = room === 'forge'
      ? [{ at: [5, 3], look: t.master[1], role: 'master', name: t.master[0] }]
      : [{ at: [4, 2], look: D.keepers[room], role: room, name: room === 'shop' ? 'Shopkeeper' : 'Head cook' }];
    const m = { id, town, room, t, w: g[0].length, h: g.length, g, people, doors: {}, finds: [] };
    m.base = [0, 1].map(frame => {
      const c0 = A.canvas(m.w * T, m.h * T), c = c0.getContext('2d');
      g.forEach((row, y) => [...row].forEach((ch, x) => A.roomTile(c, ch, x, y, t, frame)));
      return c0;
    });
    return maps[id] = m;
  }

  function enter(town, room, x, y, dir) {
    map = room ? roomMap(town, room) : townMap(town);
    route = null;
    Object.assign(me, { x, y, dir, px: x * T, py: y * T, moving: 0 });
    hud(); goal();
  }
  function atDoor(town, kind) {
    const m = townMap(town);
    const [k] = Object.entries(m.doors).find(([, v]) => v === kind);
    const [x, y] = k.split(',').map(Number);
    enter(town, '', x, y + 1, 'down');
  }

  const personAt = (x, y) => map.people.find(p => p.at[0] === x && p.at[1] === y);
  const at = (x, y) => map.g[y]?.[x] ?? 'X';
  const blocked = (x, y) => SOLID.has(at(x, y)) || !!personAt(x, y);

  /* ---------- Walking ---------- */
  function walk(dt) {
    if (me.moving > 0) {
      const sp = (fast ? 0.15 : 0.092) * dt;
      me.moving = Math.max(0, me.moving - sp);
      const [dx, dy] = DIRS[me.dir];
      me.px = me.x * T - dx * me.moving; me.py = me.y * T - dy * me.moving;
      if (me.moving > 0) return;
      arrive();
      if (busy) return;
    }
    if (busy) return;
    if (!held.length && route) { followRoute(); if (!route || busy) return; }
    let dir = held[held.length - 1] || route?.steps.shift();
    if (!dir) return;
    // Two directions at once: when one is blocked, slide along the other.
    const free = d => !blocked(me.x + DIRS[d][0], me.y + DIRS[d][1]);
    if (held.length > 1 && !free(dir) && free(held[held.length - 2])) dir = held[held.length - 2];
    me.dir = dir;
    const [dx, dy] = DIRS[dir];
    if (blocked(me.x + dx, me.y + dy)) return;
    me.x += dx; me.y += dy; me.moving = T; me.step = me.step === 1 ? 2 : 1;
  }

  /* ---------- Mouse and touch: click the map to walk there ---------- */
  let route = null;              // { steps, face, use, x, y }
  const view = { x: 0, y: 0 };   // the top left corner of what is on screen

  /* Shortest way to a tile, around doors, and around tall grass if possible. */
  function findWay(tx, ty, grass = false) {
    const seen = new Set([`${me.x},${me.y}`]), queue = [[me.x, me.y, []]];
    while (queue.length) {
      const [x, y, steps] = queue.shift();
      if (x === tx && y === ty) return steps;
      for (const d in DIRS) {
        const a = x + DIRS[d][0], b = y + DIRS[d][1], k = `${a},${b}`;
        if (seen.has(k) || blocked(a, b)) continue;
        seen.add(k);
        const goal = a === tx && b === ty;
        if (!goal && (map.doors[k] || at(a, b) === 'e' || (!grass && at(a, b) === ','))) continue;
        queue.push([a, b, [...steps, d]]);
      }
    }
    return grass ? null : findWay(tx, ty, true);
  }

  function goTo(tx, ty) {
    const ch = at(tx, ty);
    // A building: walk to its door.
    if (ch === 'X' && !map.room) {
      const b = Object.values(map.b).find(([x, y, w]) => tx >= x && tx < x + w && ty >= y && ty < y + 4);
      if (!b) return;
      tx = b[0] + b[3]; ty = b[1] + 3;
    }
    if (!blocked(tx, ty)) {
      const steps = findWay(tx, ty);
      route = steps && { steps, x: tx, y: ty };
      return;
    }
    // Something to use or someone to talk to: stand next to it, or across the counter.
    const usable = personAt(tx, ty) || 'gshq~k'.includes(at(tx, ty));
    if (!usable) { route = null; return; }
    if (at(tx, ty) === 'k' && personAt(tx, ty - 1)) ty -= 1;
    const spots = Object.entries(DIRS).flatMap(([face, [dx, dy]]) => [1, 2].filter(n => n === 1 || at(tx - dx, ty - dy) === 'k')
      .map(n => ({ face, x: tx - dx * n, y: ty - dy * n })))
      .filter(s => !blocked(s.x, s.y) && !map.doors[`${s.x},${s.y}`])
      .map(s => ({ ...s, use: true, steps: findWay(s.x, s.y) })).filter(s => s.steps)
      .sort((a, b) => a.steps.length - b.steps.length);
    route = spots[0] ? { ...spots[0], x: tx, y: ty } : null;
  }

  function followRoute() {
    const r = route;
    if (r.steps.length) {
      const [dx, dy] = DIRS[r.steps[0]];
      if (blocked(me.x + dx, me.y + dy)) route = null;
      return;
    }
    route = null;
    if (r.use) { me.dir = r.face; interact(); }
  }

  let grassWait = 5;
  function arrive() {
    G.stats.steps++; unsaved = true;
    const ch = at(me.x, me.y), key = `${me.x},${me.y}`;
    if (map.room && ch === 'e') { atDoor(map.town, map.room); save(); return; }
    const door = map.doors[key];
    if (door === 'station') { me.y += 1; me.py = me.y * T; me.dir = 'down'; script(station); return; }
    if (door) { enter(map.town, door, 5, 5, 'up'); save(); return; }
    const f = map.finds.findIndex(([x, y]) => x === me.x && y === me.y);
    if (f >= 0 && !G.found.includes(`${map.id}:${f}`)) { script(() => findItem(f)); return; }
    if (ch === ',' && --grassWait <= 0 && Math.random() < 0.2) { grassWait = 7; script(traveller); }
  }

  /* ---------- Running conversations ---------- */
  async function script(fn) {
    if (busy) return;
    busy = true; held = []; route = null;
    const mine = run;
    try { await fn(); } catch (e) { console.warn('[game]', e); }
    if (mine !== run) return;
    closeUi(); scene = null; busy = false;
    hud(); goal(); save();
  }

  let onA = null, onB = null;
  function closeUi() {
    onA = onB = null;
    ['g-say', 'g-choice', 'g-panel'].forEach(id => { el(id).hidden = true; });
    el('g-choice').innerHTML = ''; el('g-panel').innerHTML = '';
  }

  /* Say something and wait for A. With `hold`, the text stays and we go on. */
  function say(text, who = '', hold = false) {
    const box = el('g-say');
    box.hidden = false;
    box.innerHTML = `${who ? `<b>${escapeHtml(who)}</b>` : ''}<span></span>`;
    const span = box.querySelector('span');
    const mine = run;
    return new Promise(done => {
      let n = calm.matches || hold ? text.length : 0;
      const show = () => { span.textContent = text.slice(0, n); box.classList.toggle('more', n >= text.length && !hold); };
      show();
      const timer = setInterval(() => {
        if (mine !== run || n >= text.length) { clearInterval(timer); return; }
        n = Math.min(text.length, n + 2); show();
      }, 24);
      if (hold) { done(); return; }
      onA = onB = () => {
        if (n < text.length) { n = text.length; show(); return; }
        clearInterval(timer); onA = onB = null; done();
      };
    });
  }

  /* Show choices: [{ label, html, off, value }]. Resolves to the value, or null on B. */
  function choose(items, { back = 'Back', wide = false } = {}) {
    const box = el('g-choice');
    box.hidden = false; box.classList.toggle('wide', wide);
    box.innerHTML = items.map((it, i) => `<button type="button" data-i="${i}"${it.off ? ' aria-disabled="true"' : ''}>${it.html || escapeHtml(it.label)}</button>`).join('')
      + (back ? `<button type="button" data-i="-1" class="g-back">${back}</button>` : '');
    paintKnives(box);
    box.scrollTop = 0;
    return new Promise(done => {
      const end = v => { box.onclick = null; onA = onB = null; box.hidden = true; box.innerHTML = ''; cv.focus({ preventScroll: true }); done(v); };
      box.onclick = e => {
        const b = e.target.closest('[data-i]');
        if (!b || b.getAttribute('aria-disabled')) return;
        const it = items[+b.dataset.i];
        end(it ? (it.value ?? +b.dataset.i) : null);
      };
      onA = () => { const f = box.contains(document.activeElement) ? document.activeElement : box.querySelector('button:not([aria-disabled])'); f?.click(); };
      onB = back ? () => end(null) : null;
      box.querySelector('button:not([aria-disabled])')?.focus({ preventScroll: true });
    });
  }
  const ask = async (text, who, labels, back) => { await say(text, who, true); return choose(labels.map((label, i) => ({ label, value: i })), { back }); };

  function paintKnives(root) {
    root.querySelectorAll('img[data-knife]').forEach(async img => { const src = await A.knife(img.dataset.knife, +img.dataset.w || 64); if (src) img.src = src; });
  }
  const knifeImg = (id, w = 64) => `<img class="g-knife" data-knife="${id}" data-w="${w}" alt="" />`;
  const sharpBar = s => `<span class="g-sharp" title="Sharpness ${Math.round(s)}%"><i style="width:${Math.round(s)}%"></i></span>`;

  /* The timing bar used for sharpening and cutting. Resolves to 0–1. */
  function meter(label, { speed = 1, zone = 0.2, button = 'Now!' } = {}) {
    const box = el('g-choice');
    const mid = 0.25 + Math.random() * 0.5;
    box.hidden = false; box.classList.remove('wide');
    box.innerHTML = `<div class="g-meter"><p>${escapeHtml(label)}</p><div class="g-track"><i class="g-zone" style="left:${(mid - zone / 2) * 100}%;width:${zone * 100}%"></i><i class="g-best" style="left:${(mid - zone * 0.19) * 100}%;width:${zone * 38}%"></i><i class="g-pin"></i></div><button type="button" class="g-hit">${button}</button></div>`;
    const pin = box.querySelector('.g-pin'), mine = run;
    return new Promise(done => {
      let t = 0, last = performance.now(), pos = 0, live = true;
      const tick = now => {
        if (!live || mine !== run) return;
        t += Math.min(50, now - last) * 0.00075 * speed * (calm.matches ? 0.6 : 1); last = now;
        pos = Math.abs((t % 2) - 1);
        pin.style.left = `${pos * 100}%`;
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
      const hit = () => {
        if (!live) return;
        live = false; onA = onB = null;
        const off = Math.abs(pos - mid);
        const score = off <= zone * 0.19 ? 1 : off <= zone / 2 ? 0.7 : off <= zone ? 0.3 : 0;
        box.querySelector('.g-track').dataset.score = score;
        setTimeout(() => { box.hidden = true; box.innerHTML = ''; done(score); }, 320);
      };
      onA = hit;
      box.querySelector('.g-track').onpointerdown = box.querySelector('.g-hit').onclick = e => { e.preventDefault(); hit(); };
    });
  }

  /* ---------- Sharpening ---------- */
  async function strokes(speed) {
    const words = { 1: 'Perfect angle!', 0.7: 'Good stroke.', 0.3: 'A little off.', 0: 'The angle slipped.' };
    let sum = 0;
    for (let i = 1; i <= 5; i++) {
      const s = await meter(`Stroke ${i} of 5: hold the angle`, { speed, zone: 0.24, button: 'Stroke' });
      sum += s;
      await say(words[s], '', true);
    }
    return sum / 5;
  }

  const LEVEL = { sakai: 0.9, echizen: 1.05, seki: 1.15, sanjo: 1.25, tokyo: 1.4 };
  async function sharpenJob() {
    const t = map.t;
    const kind = pick([['dull', 1000, 'It crushes tomatoes. Just plain dull.'], ['dull', 1000, 'It hasn’t seen a stone for a year.'],
      ['chipped', 400, 'My son opened a tin with it. Look at these chips!'], ['tired', 3000, 'It still cuts, but I want it to shine through fish.']]
      .filter(k => k[1] === 1000 || G.stones.includes(k[1]) || Math.random() < 0.25));
    await say(kind[2], 'Customer');
    await say('Which stone do you start with?', '', true);
    const stone = await choose(D.stones.map(s => ({ label: `${s.name}${G.stones.includes(s.id) ? '' : ' (not owned)'}`, off: !G.stones.includes(s.id), value: s.id })), { back: 'Not now' });
    if (stone === null) return false;
    const right = stone === kind[1];
    await say(right ? 'The right stone for the job. Keep a steady angle.' : 'Hmm, not the ideal stone, but let’s try.', '', true);
    const pct = await strokes(LEVEL[map.town] || 1.1);
    G.stats.jobs++;
    const q = G.quest[map.town]; if (q) q.jobs = (q.jobs || 0) + 1;
    if (pct >= 0.9) G.stats.perfect++;
    const pay = Math.round((120 + 480 * pct) * t.pay * (right ? 1 : 0.5) / 10) * 10;
    earn(pay);
    await say(pct >= 0.9 ? `It falls through paper! You earn ${yen(pay)}.` : pct >= 0.6 ? `Much better, thank you. You earn ${yen(pay)}.` : `Well, it is a bit sharper. You earn ${yen(pay)}.`, 'Customer');
    await checkGoals();
    return true;
  }

  async function sharpenOwn() {
    for (;;) {
      await say(`Your best stone takes an edge to ${cap()}%. Which knife?`, '', true);
      const id = await choose(knifeIds().map(k => ({ value: k, off: G.knives[k] >= cap(), html: `${knifeImg(k)}<span>${escapeHtml(knifeName(k))}</span>${sharpBar(G.knives[k])}` })), { wide: true, back: 'Done' });
      if (!id) return;
      const pct = await strokes(0.95);
      const now = Math.max(G.knives[id], Math.round(cap() * (0.8 + 0.2 * pct)));
      G.knives[id] = now;
      await say(`${knifeName(id)} is now ${now}% sharp.`);
      if (knifeIds().every(k => G.knives[k] >= cap())) return;
    }
  }

  async function bench() {
    const a = await ask('The whetstone bench. The stones are wet and ready.', '', ['Sharpen for a customer', 'Sharpen my knives'], 'Leave');
    if (a === 0) { while (await sharpenJob()) { if (await ask('Another customer is waiting. Keep going?', '', ['Next knife'], 'Stop here') === null) break; } }
    if (a === 1) await sharpenOwn();
  }

  /* ---------- Cutting ---------- */
  /* Pick a knife for one food and make the cut. Returns { pts, m } or null. */
  async function cut(tag, food, speed = 1, back = null) {
    const ids = knifeIds();
    const id = await choose(ids.map(k => ({ value: k, html: `${knifeImg(k)}<span>${escapeHtml(knifeName(k))}</span>${sharpBar(G.knives[k])}` })), { wide: true, back });
    if (!id) return null;
    const m = D.knives[id].m[tag] || 0, sharp = G.knives[id];
    const time = await meter(`${knifeName(id)}: cut in one clean move`, { speed, zone: 0.26, button: 'Cut!' });
    G.knives[id] = Math.max(5, sharp - 7 - (m === 0 ? 8 : 0));
    if (m === 3) G.stats.match++;
    const pts = Math.round([10, 45, 65, 80][m] * (0.5 + sharp / 200) + time * 20);
    return { pts, m, id, sharp };
  }
  const verdict = ({ m, sharp, id }) => (m === 3 ? 'A perfect match! It glides through.' : m === 2 ? 'A good choice. Clean work.' : m === 1 ? 'It works, but another knife would suit this better.' : `A ${knifeName(id)} is the wrong knife for this.`)
    + (sharp < 35 ? ' The edge is very dull!' : '');
  const newFood = tag => { const [name, icon] = pick(D.foods[tag]); return { tag, name, icon }; };

  async function shift() {
    const t = map.t;
    await say('Apron on! Four orders are coming in.', 'Head cook');
    let total = 0;
    for (let i = 1; i <= 4; i++) {
      const f = newFood(pick(t.foods));
      scene = { kind: 'order', food: f.icon };
      await say(`Order ${i} of 4: ${f.name}. Which knife?`, 'Head cook', true);
      const r = await cut(f.tag, f, 1 + t.pay * 0.1);
      const pay = Math.round(2.6 * r.pts * t.pay / 10) * 10;
      total += pay;
      await say(`${verdict(r)} +${yen(pay)}`, '');
    }
    scene = null;
    G.stats.shifts++;
    const q = G.quest[map.town]; if (q) q.shifts = (q.shifts || 0) + 1;
    earn(total);
    await say(`Good shift! You take home ${yen(total)}. Your knives could use the stones now.`, 'Head cook');
    await checkGoals();
  }

  async function traveller() {
    const t = map.t, f = newFood(pick(t.foods));
    scene = { kind: 'order', food: f.icon, look: folkLook(map.town + G.stats.steps, 1) };
    await say('A hungry traveller steps out of the tall grass!');
    await say(`Could you cut this for me? ${f.name}!`, 'Traveller', true);
    const r = await cut(f.tag, f, 1, 'Walk on');
    if (!r) { await say('Oh. Safe travels, then.', 'Traveller'); return; }
    G.stats.grass++;
    const pay = Math.round((80 + 2.4 * r.pts) * t.pay / 10) * 10;
    earn(pay);
    await say(`${verdict(r)} The traveller gives you ${yen(pay)}.`);
    await checkGoals();
  }

  async function findItem(i) {
    G.found.push(`${map.id}:${i}`);
    const n = Math.round(300 * map.t.pay / 50) * 50;
    earn(n);
    await say(`Something shines on the ground. You found ${yen(n)}!`);
  }

  /* ---------- Duels ---------- */
  async function duel(name, look, foods, rounds, level) {
    scene = { kind: 'duel', look, me: 0, foe: 0, max: rounds * 100, name };
    hud();
    await say(`${name} wants to cook against you!`);
    await say(`The judges will taste ${rounds} dishes. Use the right knife, and keep it sharp.`);
    let mine = 0, foe = 0;
    for (let i = 1; i <= rounds; i++) {
      const f = newFood(foods[(i - 1 + rand(2)) % foods.length]);
      scene.food = f.icon;
      await say(`Dish ${i} of ${rounds}: ${f.name}!`, 'Judge', true);
      const r = await cut(f.tag, f, 1 + level / 150);
      mine += r.pts; scene.me = mine; hud();
      await say(`${verdict(r)} ${r.pts} points.`);
      const p = Math.max(15, Math.min(98, level + rand(19) - 9));
      foe += p; scene.foe = foe; hud();
      await say(`${name} cuts next. ${p} points.`);
    }
    const win = mine >= foe;
    await say(win ? `You win, ${mine} to ${foe}!` : `${name} wins, ${foe} to ${mine}.`);
    scene = null; hud();
    if (win) G.stats.duels++;
    return win;
  }

  /* ---------- Town quests ---------- */
  function needs(town) {
    const n = D.towns[town].need, q = G.quest[town] || {};
    const list = [];
    if (n.jobs) list.push({ text: `Sharpening jobs ${Math.min(q.jobs || 0, n.jobs)}/${n.jobs}`, done: (q.jobs || 0) >= n.jobs });
    if (n.shifts) list.push({ text: `Kitchen shifts ${Math.min(q.shifts || 0, n.shifts)}/${n.shifts}`, done: (q.shifts || 0) >= n.shifts });
    list.push({ text: `Own a ${n.own.map(knifeName).join(' or ')}`, done: n.own.some(id => id in G.knives) });
    return list;
  }

  function goal() {
    const box = el('g-goal');
    if (!G) { box.textContent = ''; return; }
    const t = D.towns[map.town], q = G.quest[map.town] || {};
    let text;
    if (!q.on) text = `Find ${t.master[0]} in the workshop (hammer sign).`;
    else if (!q.won) { const n = needs(map.town); text = n.every(x => x.done) ? `Challenge ${t.rival[0]} to a duel outside.` : n.map(x => `${x.done ? '✓ ' : ''}${x.text}`).join('  ·  '); }
    else if (!G.seals.includes(map.town)) text = `Tell ${t.master[0]} that you won.`;
    else if (map.town === 'tokyo' && !G.flags.champion) text = 'Enter the Grand Knife Festival with Arata.';
    else { const next = D.japan.find(x => !G.seals.includes(x)); text = next ? `Take the train from the station to ${D.towns[next].name}.` : G.flags.champion ? 'Free play: collect every knife and stamp.' : 'Go to Arata in Tokyo for the Grand Knife Festival.'; }
    box.innerHTML = `<b>Goal</b> ${escapeHtml(text)}`;
  }

  async function master(p) {
    const town = map.town, t = map.t, q = G.quest[town] ||= {};
    if (!q.on) {
      if (town === 'sakai' && !('petty' in G.knives)) {
        await say(`So you are ${G.name}. You want to be a chef who truly knows knives?`, p.name);
        await say('Then start small. This petty was my first knife. Look after it.', p.name);
        G.knives.petty = 60;
        await say('You receive a Petty! It goes into your cloth wrap, which holds three knives.');
        await say('The bench with the stones is up to the right. Sharpen there for customers, or for yourself.', p.name);
      } else await say(`Welcome to ${t.name}${t.kanji ? ` (${t.kanji})` : ''}. ${t.about}`, p.name);
      await say(t.task, p.name);
      q.on = true;
      return;
    }
    if (!q.won) {
      const open = needs(town).filter(x => !x.done);
      await say(open.length ? `Still to do: ${open.map(x => x.text.toLowerCase()).join(', ')}.` : `You are ready. ${t.rival[0]} is waiting outside.`, p.name);
      return;
    }
    if (!G.seals.includes(town)) {
      await say(`You beat ${t.rival[0]}! I saw every cut.`, p.name);
      G.seals.push(town);
      await say(`You receive the ${t.west ? 'stamp' : 'seal'} of ${t.name}!`);
      if (t.gift && !G.stones.includes(t.gift)) G.stones.push(t.gift);
      await say(t.reward, p.name);
      await checkGoals();
      return;
    }
    if (town === 'tokyo' && !G.flags.champion) return festival(p);
    await say(pick(['Keep your stones flat and your mind calm.', 'A knife is only as good as the hand that cares for it.', 'Wipe the blade, thank the blade, put it away.']), p.name);
  }

  async function festival(p) {
    const a = await ask('The Grand Knife Festival: three duels in a row, and no stones in between. Are your knives ready?', p.name, ['Enter the festival'], 'Not yet');
    if (a === null) return;
    const foes = [['Ren', 61], ['Sumire', 65], ['Champion Kiyomi', 69]];
    for (let i = 0; i < 3; i++) {
      const [name, level] = foes[i];
      const look = i === 0 ? D.towns.sakai.rival[1] : i === 1 ? D.towns.tokyo.rival[1]
        : { skin: 1, hair: 'topknot', hairColor: 0, top: 'samue', topColor: 6, eyes: 4, face: 'determined', hat: 'band', body: 'average' };
      const foods = [['veg', 'onion', 'herb', 'daikon'], ['sashimi', 'eel', 'tuna', 'noodle'], ['tuna', 'daikon', 'meat', 'sashimi', 'fish']][i];
      if (!await duel(name, look, foods, i === 2 ? 4 : 3, level)) {
        await say('So close! Sharpen up and come back. The festival will wait for you.', p.name);
        await tip(foes.flatMap((_, n) => [['veg', 'onion', 'herb', 'daikon'], ['sashimi', 'eel', 'tuna', 'noodle'], ['tuna', 'daikon', 'meat', 'sashimi', 'fish']][n]), p.name);
        return;
      }
    }
    G.flags.champion = true;
    G.knives['x-honyaki'] = 100;      // the prize always fits, even in a full roll
    earn(20000);
    await say('The crowd roars! You are the champion of the Grand Knife Festival.');
    await say(`Every smith you met helped with this prize: the Festival Honyaki, and ${yen(20000)}.`, p.name);
    await say(`${G.name}, you came with one small knife. Now others will come to learn from you.`, p.name);
    await say('Thank you for playing! You can keep travelling and collect every knife.');
    await checkGoals();
  }

  /* After a lost duel: which of these foods has no good knife yet? */
  async function tip(foods, who) {
    const miss = [...new Set(foods)].filter(f => !knifeIds().some(id => (D.knives[id].m[f] || 0) >= 2));
    if (miss.length) await say(`A tip: you have no good knife for ${miss.map(f => TAGS[f]).join(' or ')}. The shops can help.`, who);
  }

  async function rival(p) {
    const town = map.town, t = map.t, q = G.quest[town] || {};
    if (q.won) {
      if (await ask('Want a rematch? The winner gets a small prize.', p.name, ['Duel again'], 'No thanks') === null) return;
      if (await duel(p.name, p.look, t.foods, 3, t.level + 3)) { const n = Math.round(t.prize * 0.25 / 50) * 50; earn(n); await say(`You win ${yen(n)}.`); }
      await checkGoals();
      return;
    }
    if (!q.on || !needs(town).every(x => x.done)) { await say(`Come back when ${t.master[0]} says you are ready.`, p.name); return; }
    if (await ask(t.taunt, p.name, ['Duel!'], 'Not yet') === null) return;
    if (await duel(p.name, p.look, t.foods, 3, t.level)) {
      q.won = true; earn(t.prize);
      await say(t.lose, p.name);
      await say(`You win ${yen(t.prize)}. Tell ${t.master[0]}!`);
    } else {
      earn(100 * t.pay);
      await say(`Good try! Sharpen your knives and come back. You still get ${yen(100 * t.pay)}.`, p.name);
      await tip(t.foods, p.name);
    }
    await checkGoals();
  }

  /* ---------- Shop ---------- */
  function lockedBy(k) {
    if (!k.need) return '';
    if (k.need.seals && japanSeals() < k.need.seals) return `Needs ${k.need.seals} Japanese seals`;
    if (k.need.ach && !G.ach.includes(k.need.ach)) return `Needs the achievement “${D.achievements.find(a => a.id === k.need.ach).name}”`;
    return '';
  }
  const TAGS = { peel: 'peeling', herb: 'herbs', veg: 'vegetables', onion: 'onions', daikon: 'thin daikon sheets', squash: 'hard squash', tomato: 'tomatoes', fish: 'whole fish', sashimi: 'sashimi', tuna: 'tuna', eel: 'eel', crab: 'crab', poultry: 'chicken', meat: 'meat', bone: 'bones', bread: 'bread', roast: 'roasts', noodle: 'noodles', cheese: 'cheese' };
  const bestFor = id => Object.entries(D.knives[id].m).filter(([, v]) => v === 3).map(([k]) => TAGS[k]).join(' and ')
    || Object.entries(D.knives[id].m).filter(([, v]) => v === 2).map(([k]) => TAGS[k]).join(' and ');

  async function shop(p) {
    await say('Welcome! Have a look around.', p.name, true);
    for (;;) {
      await say(`What would you like? You have ${yen(G.yen)}.`, p.name, true);
      const a = await choose([{ label: 'Knives', value: 'k' }, { label: 'Rolls and cases', value: 'r' }, { label: 'Whetstones', value: 's' }, { label: 'Sell a knife', value: 'x' }], { back: 'Leave' });
      if (!a) return;
      await { k: buyKnife, r: buyRoll, s: buyStone, x: sellKnife }[a](p);
    }
  }

  async function buyKnife(p) {
    for (;;) {
      const ids = Object.keys(D.knives).filter(id => D.knives[id].at.includes(map.town)).sort((a, b) => D.knives[a].price - D.knives[b].price);
      await say(`Your ${D.rolls[G.roll].name.toLowerCase()} holds ${knifeIds().length} of ${capacity()} knives. You have ${yen(G.yen)}.`, p.name, true);
      const id = await choose(ids.map(k => {
        const d = D.knives[k], own = k in G.knives, lock = lockedBy(d);
        return { value: k, off: own, html: `${knifeImg(k)}<span>${escapeHtml(knifeName(k))}<small>${own ? 'You own this' : lock || `Best for ${bestFor(k)}`}</small></span><em>${own ? '✓' : yen(d.price)}</em>` };
      }), { wide: true });
      if (!id) return;
      const d = D.knives[id], lock = lockedBy(d);
      if (lock) { await say(`I only sell this one to chefs I trust. ${lock}.`, p.name); continue; }
      if (knifeIds().length >= capacity()) { await say('Your roll is full! Buy a bigger one first, or sell a knife.', p.name); continue; }
      if (G.yen < d.price) { await say(`That costs ${yen(d.price)}. Sharpen for customers or work a shift to earn more.`, p.name); continue; }
      const text = knifeInfo(id).note || knifeInfo(id).purpose || '';
      if (await ask(`${knifeName(id)}, ${yen(d.price)}. Best for ${bestFor(id)}. ${text}`.trim(), p.name, ['Buy it'], 'No') === null) continue;
      G.yen -= d.price; G.knives[id] = 70; hud();
      await say(`${knifeName(id)} is yours! It comes ${G.knives[id]}% sharp.`);
      await checkGoals(); save();
    }
  }

  async function buyRoll(p) {
    const next = D.rolls[G.roll + 1];
    if (!next) { await say('You already have the biggest chest in the world!', p.name); return; }
    await say(`You carry a ${D.rolls[G.roll].name.toLowerCase()} for ${capacity()} knives.`, p.name, true);
    const a = await choose(D.rolls.slice(G.roll + 1).map((r, i) => ({ value: i + 1, off: i > 0, html: `<span>${r.name}<small>${i ? 'Buy the smaller one first' : `Holds ${r.cap} knives`}</small></span><em>${yen(r.price)}</em>` })), { wide: true });
    if (!a) return;
    if (G.yen < next.price) { await say(`That one is ${yen(next.price)}. Come back when you have earned it.`, p.name); return; }
    G.yen -= next.price; G.roll++; hud();
    await say(`You buy the ${next.name.toLowerCase()}. Now you can carry ${next.cap} knives!`);
    await checkGoals(); save();
  }

  async function buyStone(p) {
    await say('Good stones make good knives.', p.name, true);
    const id = await choose(D.stones.map(s => {
      const own = G.stones.includes(s.id), lock = japanSeals() < s.from;
      return { value: s.id, off: own || lock, html: `<span>${s.name}<small>${own ? 'You own this' : lock ? `Needs ${s.from} seal${s.from > 1 ? 's' : ''}` : s.text}</small></span><em>${own ? '✓' : yen(s.price)}</em>` };
    }), { wide: true });
    if (!id) return;
    const s = D.stones.find(x => x.id === id);
    if (G.yen < s.price) { await say(`That one is ${yen(s.price)}.`, p.name); return; }
    G.yen -= s.price; G.stones.push(id); hud();
    await say(`You buy the ${s.name}. ${s.text}`); save();
  }

  async function sellKnife(p) {
    const ids = knifeIds().filter(id => D.knives[id].price > 0);
    if (!ids.length) { await say('I can’t buy those. They were gifts!', p.name); return; }
    await say('I pay half the price. Which one?', p.name, true);
    const id = await choose(ids.map(k => ({ value: k, html: `${knifeImg(k)}<span>${escapeHtml(knifeName(k))}</span><em>${yen(D.knives[k].price / 2)}</em>` })), { wide: true });
    if (!id || await ask(`Sell your ${knifeName(id)} for ${yen(D.knives[id].price / 2)}?`, p.name, ['Sell it'], 'Keep it') === null) return;
    G.yen += D.knives[id].price / 2; delete G.knives[id]; hud();
    await say('A pleasure doing business.', p.name); save();
  }

  /* ---------- Travel ---------- */
  const FLIGHT = 1500;
  const canGo = id => D.towns[id].west ? G.seals.includes('seki') : D.japan.indexOf(id) <= japanSeals();
  async function station() {
    const from = map.town, here = D.towns[from];
    await say('Where would you like to go?', 'Station', true);
    const row = id => {
      const t = D.towns[id], open = canGo(id), cost = t.west && !here.west ? FLIGHT : 0;
      return { value: id, off: id === from || !open, html: `<span>${t.west ? '✈ ' : ''}${t.name}${t.kanji ? ` ${t.kanji}` : ''}<small>${id === from ? 'You are here' : !open ? (t.west ? 'Opens after Seki' : 'Earn the seal before this one') : t.about}</small></span><em>${G.seals.includes(id) ? '★' : cost ? yen(cost) : ''}</em>` };
    };
    const to = await choose([...D.japan, ...D.west].map(row), { wide: true, back: 'Stay' });
    if (!to) return;
    const cost = D.towns[to].west && !here.west ? FLIGHT : 0;
    if (G.yen < cost) { await say(`The flight costs ${yen(cost)}. The flight home is free.`, 'Station'); return; }
    G.yen -= cost;
    el('game').classList.add('fade');
    await wait(calm.matches ? 50 : 420);
    atDoor(to, 'station');
    el('game').classList.remove('fade');
    await say(`${D.towns[to].west !== here.west ? 'After a long flight, you' : 'You'} arrive in ${D.towns[to].name}. ${D.towns[to].about}`);
  }

  /* ---------- Talking and using things ---------- */
  function interact() {
    const [dx, dy] = DIRS[me.dir];
    let x = me.x + dx, y = me.y + dy;
    if (at(x, y) === 'k') { x += dx; y += dy; }      // talk across a counter
    const p = personAt(x, y), ch = at(x, y);
    if (p) {
      p.dir = { up: 'down', down: 'up', left: 'right', right: 'left' }[me.dir];
      const act = { master, rival, shop, folk: q => say(map.t.folk[q.i], q.name),
        kitchen: async q => { if (await ask('We are short of hands! Work a shift? You need your own knives.', q.name, ['Work a shift'], 'Not today') !== null) await shift(); } }[p.role];
      script(async () => { await act(p); p.dir = 'down'; });
    } else if (ch === 'g') script(bench);
    else if (ch === 's') script(() => say(map.room === 'shop' ? 'Rows of blades. Talk to the shopkeeper to buy one.' : 'Finished blades, waiting for their handles.'));
    else if (ch === 'h') script(() => say('The forge glows orange. Better not touch it!'));
    else if (ch === 'q') script(() => say('Broth simmers on the stove. It smells wonderful.'));
    else if (ch === '~') script(() => say('The water is clear and cold. Perfect for whetstones.'));
  }

  /* ---------- Panels: menu, creator, title ---------- */
  function panel(html) {
    const p = el('g-panel');
    p.hidden = false; p.innerHTML = html; p.scrollTop = 0;
    paintKnives(p);
    return p;
  }

  async function menu() {
    for (;;) {
      el('g-say').hidden = true;
      const tab = await panelChoice(`<h3>${escapeHtml(G.name)}</h3>
        <p class="g-stat">${yen(G.yen)} · ${knifeIds().length}/${capacity()} knives · ${G.seals.length}/8 seals and stamps</p>
        <p class="g-sync">${state.user && state.sync !== 'failed' ? 'Saved to your account. Sign in on another device to continue there.' : 'Saved on this device. It goes to your account when you are online.'}</p>
        <div class="g-menu">${[['knives', 'Knives'], ['seals', 'Seals'], ['ach', 'Achievements'], ['look', 'Change look'], ['help', 'How to play'], ['new', 'Start again']].map(([v, l]) => `<button type="button" data-v="${v}">${l}</button>`).join('')}</div>`, 'Close');
      if (!tab) return;
      if (tab === 'look') { const r = await creator({ ...G.look }, G.name); if (r) { G.look = r.look; G.name = r.name; save(); } continue; }
      if (tab === 'new') {
        const ok = await panelChoice('<h3>Start again?</h3><p>This erases your journey: knives, money, seals and achievements in the game. Your Codex progress is not touched.</p><div class="g-menu"><button type="button" data-v="yes">Erase and start again</button></div>', 'Keep my journey');
        if (ok === 'yes') { G = null; state.game = { v: 1, born: Date.now(), erased: true, played: 0 }; saveProgress(); load(); return; }
        continue;
      }
      await panelChoice({
        knives: () => `<h3>${D.rolls[G.roll].name}: ${knifeIds().length} of ${capacity()}</h3><ul class="g-list">${knifeIds().map(id => `<li>${knifeImg(id)}<span>${escapeHtml(knifeName(id))}<small>Best for ${bestFor(id)}</small></span>${sharpBar(G.knives[id])}</li>`).join('')}</ul><p>Stones: ${G.stones.slice().sort((a, b) => a - b).join(', ')}. Your knives can reach ${cap()}%.</p>`,
        seals: () => `<h3>Seals and stamps</h3><ul class="g-seals">${[...D.japan, ...D.west].map(id => { const t = D.towns[id], on = G.seals.includes(id); return `<li class="${on ? 'on' : ''}"><b lang="${t.kanji ? 'ja' : 'en'}">${on ? t.kanji || t.name[0] : '?'}</b>${t.name}</li>`; }).join('')}</ul>`,
        ach: () => `<h3>Achievements: ${G.ach.length} of ${D.achievements.length}</h3><ul class="g-list">${D.achievements.map(a => `<li class="${G.ach.includes(a.id) ? 'on' : 'todo'}"><span>${G.ach.includes(a.id) ? '★' : '☆'} ${a.name}<small>${a.text}</small></span><em>${yen(a.yen)}</em></li>`).join('')}</ul>`,
        help: () => `<h3>How to play</h3><ul class="g-help"><li><b>Move:</b> WASD or arrow keys, the wheel (push the knob, or tap its arrows), or click the map. Hold Shift (B) to run.</li><li><b>Talk and use:</b> E, Enter or Space (A), or click a person, a building or the stones. <b>Back:</b> Esc or Q (B). <b>Menu:</b> M.</li><li><b>Earn money:</b> sharpen at the whetstone bench, work kitchen shifts, win duels, and cook for travellers in tall grass.</li><li><b>Cut well:</b> choose the right knife, keep it sharp, and stop the pin in the green zone.</li><li><b>Carry more:</b> shops sell bigger rolls. Better stones make your knives sharper.</li><li>The game saves by itself, and to your account when you are signed in.</li></ul>`
      }[tab](), 'Back');
    }
  }

  function panelChoice(html, back) {
    const p = panel(`${html}${back ? `<button type="button" class="g-back" data-v="">${back}</button>` : ''}`);
    return new Promise(done => {
      const end = v => { p.onclick = null; onA = onB = null; p.hidden = true; p.innerHTML = ''; cv.focus({ preventScroll: true }); done(v); };
      p.onclick = e => { const b = e.target.closest('[data-v]'); if (b) end(b.dataset.v || null); };
      onA = () => { if (p.contains(document.activeElement)) document.activeElement.click(); };
      onB = back ? () => end(null) : null;
      p.querySelector('button')?.focus({ preventScroll: true });
    });
  }

  const OPTIONS = [['body', 'Body'], ['skin', 'Skin'], ['hair', 'Hair'], ['hairColor', 'Hair colour'], ['eyes', 'Eyes'], ['face', 'Expression'], ['top', 'Clothes'], ['topColor', 'Clothes colour'], ['hat', 'Hat']];
  const NAMES = { jacket: 'Chef jacket', apron: 'Apron', samue: 'Samue', happi: 'Happi coat', hoodie: 'Hoodie', none: 'None', band: 'Headband', toque: 'Chef hat', cap: 'Cap', bun: 'High bun', topknot: 'Topknot', twists: 'Twists' };
  const title = s => NAMES[s] || s[0].toUpperCase() + s.slice(1);

  /* The character creator. Resolves to { look, name }, or null if closed. */
  function creator(look, name, first = false) {
    const L = D.look;
    const p = panel(`<h3>${first ? 'Create your chef' : 'Change look'}</h3>
      <div class="g-create"><div class="g-stage"><canvas width="36" height="28" role="img" aria-label="Your chef"></canvas><button type="button" data-act="turn">Turn</button><button type="button" data-act="dice">Surprise me</button></div>
      <div class="g-opts"><label class="g-name">Name<input type="text" id="g-name" maxlength="12" autocomplete="off" value="${escapeHtml(name)}" /></label>
      ${OPTIONS.map(([k, label]) => Array.isArray(L[k]) && String(L[k][0]).startsWith('#')
        ? `<div class="g-opt" role="group" aria-label="${label}"><span>${label}</span><div class="g-sw">${L[k].map((c, i) => `<button type="button" data-k="${k}" data-i="${i}" style="background:${c}" aria-label="${label} ${i + 1}"></button>`).join('')}</div></div>`
        : `<div class="g-opt" role="group" aria-label="${label}"><span>${label}</span><div class="g-cycle"><button type="button" data-k="${k}" data-d="-1" aria-label="Previous ${label.toLowerCase()}">‹</button><output data-o="${k}"></output><button type="button" data-k="${k}" data-d="1" aria-label="Next ${label.toLowerCase()}">›</button></div></div>`).join('')}</div></div>
      <button type="button" class="g-go" data-act="ok">${first ? 'Begin the journey' : 'Save look'}</button>${first ? '' : '<button type="button" class="g-back" data-act="no">Cancel</button>'}`);
    const c = p.querySelector('canvas').getContext('2d');
    const turns = ['down', 'left', 'up', 'right'];
    let turn = 0;
    const show = () => {
      c.clearRect(0, 0, 36, 28);
      c.fillStyle = 'rgba(43,36,48,0.16)'; c.fillRect(11, 25, 14, 2);
      c.drawImage(A.person(look, turns[turn]), 10, 2);
      p.querySelectorAll('[data-o]').forEach(o => { o.textContent = title(look[o.dataset.o]); });
      p.querySelectorAll('.g-sw button').forEach(b => b.setAttribute('aria-pressed', String(look[b.dataset.k] === +b.dataset.i)));
    };
    show();
    return new Promise(done => {
      onA = () => { if (p.contains(document.activeElement) && document.activeElement.tagName === 'BUTTON') document.activeElement.click(); };
      const end = v => { p.onclick = null; onA = onB = null; p.hidden = true; p.innerHTML = ''; done(v); };
      onB = first ? null : () => end(null);
      p.onclick = e => {
        const b = e.target.closest('button');
        if (!b) return;
        const { k, i, d, act } = b.dataset;
        if (k === 'eyes' || k === 'face') turn = 0;      // show the face
        if (i !== undefined) look[k] = +i;
        if (d) { const list = L[k]; look[k] = list[(list.indexOf(look[k]) + +d + list.length) % list.length]; }
        if (act === 'turn') turn = (turn + 1) % 4;
        if (act === 'dice') { OPTIONS.forEach(([key]) => { const n = rand(L[key].length); look[key] = String(L[key][0]).startsWith('#') ? n : L[key][n]; }); turn = 0; }
        if (act === 'no') return end(null);
        if (act === 'ok') return end({ look, name: el('g-name').value.trim().slice(0, 12) || 'Chef' });
        show();
      };
    });
  }

  async function begin() {
    const first = { skin: 1, hair: 'short', hairColor: 0, eyes: 0, face: 'happy', body: 'average', top: 'jacket', topColor: 1, hat: 'band' };
    const a = await panelChoice(`<div class="g-title"><p lang="ja">包丁の旅</p><h3>Knife Journey</h3>
      <p>Become a chef, learn to sharpen, and collect knives across Japan, with side trips to Europe.</p>
      <div class="g-cast">${['sakai', 'echizen', 'tokyo', 'solingen', 'sheffield'].map((t, i) => `<canvas width="16" height="24" data-t="${t}"></canvas>`).join('')}</div>
      <div class="g-menu"><button type="button" data-v="go">New journey</button></div></div>`, '');
    if (!a) return;
    const r = await creator(first, (state.displayName || '').slice(0, 12), true);
    G = state.game = newSave(r.name, r.look);
    enter('sakai', 'forge', 5, 4, 'up');
    await say('Sakai, Japan. A small workshop by the sea, and the smell of wet stone.');
    await master(map.people[0]);
  }

  /* ---------- Drawing ---------- */
  function draw(now) {
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = '#1c1820'; ctx.fillRect(0, 0, VW, VH);
    if (scene) { drawScene(now); return; }
    if (!map) return;
    const MW = map.w * T, MH = map.h * T;
    const cam = (p, size, view) => Math.round(size <= view ? (size - view) / 2 : Math.max(0, Math.min(size - view, p + 8 - view / 2)));
    const cx = cam(me.px, MW, VW), cy = map.room ? -20 : cam(me.py, MH, VH);      // rooms sit high, clear of the text box
    view.x = cx; view.y = cy;
    ctx.drawImage(map.base[calm.matches ? 0 : Math.floor(now / 500) % 2], -cx, -cy);
    if (route && !route.use && !map.doors[`${route.x},${route.y}`]) { const x = route.x * T - cx, y = route.y * T - cy; ctx.fillStyle = '#fbf9f4'; [[2, 2], [11, 2], [2, 13], [11, 13]].forEach(([a, b]) => ctx.fillRect(x + a, y + b, 3, 1)); [[2, 2], [13, 2], [2, 11], [13, 11]].forEach(([a, b]) => ctx.fillRect(x + a, y + b, 1, 3)); }
    map.finds.forEach(([x, y], i) => {
      if (G && !G.found.includes(`${map.id}:${i}`)) { const s = Math.floor(now / 250) % 4; ctx.fillStyle = '#fff8c8'; ctx.fillRect(x * T - cx + 7, y * T - cy + 6 - (s % 2), 2, 4 + (s % 2) * 2); ctx.fillRect(x * T - cx + 6 - (s % 2), y * T - cy + 7, 4 + (s % 2) * 2, 2); }
    });
    // Everything that can overlap is drawn from the back to the front.
    const things = [];
    if (!map.room) for (let y = 0; y < map.h; y++) {
      if (y * T - cy < -16 || y * T - cy > VH + 8) continue;
      for (let x = 0; x < map.w; x++) if (map.g[y][x] === 'T' && x * T - cx > -16 && x * T - cx < VW) things.push([y * T, () => A.tree(ctx, x, y, map.t)]);
    }
    map.people.forEach(p => things.push([p.at[1] * T, () => ctx.drawImage(A.person(p.look, p.dir || 'down', 0), p.at[0] * T, p.at[1] * T - 9)]));
    if (G) things.push([me.py + 0.5, () => {
      const step = me.moving > 2 && me.moving < 13 ? me.step : 0;
      const x = Math.round(me.px), y = Math.round(me.py) - 9;
      ctx.drawImage(A.person(G.look, me.dir, step), x, y);
      if (at(me.x, me.y) === ',' && !me.moving) { ctx.fillStyle = map.t.pal.tall; for (let i = 0; i < 4; i++) ctx.fillRect(x + 1 + i * 4, y + 19, 2, 5); }
    }]);
    ctx.save(); ctx.translate(-cx, -cy);
    things.sort((a, b) => a[0] - b[0]).forEach(([, f]) => f());
    ctx.restore();
  }

  function drawScene(now) {
    const bob = calm.matches ? 0 : Math.round(Math.sin(now / 400));
    const r = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); };
    r(0, 0, VW, VH, '#f0e4c8');
    for (let y = 0; y < 104; y += 8) r(0, y, VW, 4, '#e8d8b8');
    r(0, 104, VW, 88, '#a87848'); for (let y = 104; y < VH; y += 11) r(0, y, VW, 1, '#8a5c34');
    r(0, 102, VW, 3, '#6a4428');
    for (let x = 0; x < VW; x += 30) { r(x + 1, 0, 28, 15, '#34558a'); r(x + 14, 0, 1, 15, '#28406a'); }
    const big = (img, x, y, s) => ctx.drawImage(img, x, y, img.width * s, img.height * s);
    const shadow = (x, y, w) => r(x, y, w, 5, 'rgba(60,36,24,0.3)');
    if (scene.look) { shadow(160, 112, 56); big(A.person(scene.look, 'down'), 164, 42 + bob, 3); }
    shadow(22, 137, 58); big(A.person(G.look, 'up'), 26, 68, 3);
    if (scene.food) { r(98, 84, 52, 26, '#6a4428'); r(100, 82, 48, 24, '#d8b078'); big(A.food(scene.food), 108, 68, 2); }
  }

  function hud() {
    const bar = (side, name, v) => `<div class="g-score ${side}">${escapeHtml(name)}<b>${v}</b><i><u style="width:${v / scene.max * 100}%"></u></i></div>`;
    if (scene?.kind === 'duel') { el('g-hud').innerHTML = bar('foe', scene.name, scene.foe) + bar('me', G.name, scene.me); return; }
    el('g-hud').innerHTML = G && map ? `<span>${map.t.name}</span><span>${yen(G.yen)}</span>` : '';
  }

  /* ---------- Loop, input and page events ---------- */
  let looping = false;
  function loop(now) {
    if (!looping) return;
    const dt = Math.min(50, now - lastTick); lastTick = now;
    if (G && map) {
      if (document.visibilityState === 'visible') G.played += dt / 1000;
      walk(dt);
    }
    draw(now);
    requestAnimationFrame(loop);
  }

  function button(name) {
    if (name === 'a') { if (busy) onA?.(); else if (G && !me.moving) interact(); }
    if (name === 'b' && busy) onB?.();
    if (name === 'menu' && !busy && G && !me.moving) script(menu);
  }
  function press(dir) {
    if (busy) {          // move between choices
      const box = [el('g-choice'), el('g-panel')].find(b => !b.hidden);
      const list = box ? [...box.querySelectorAll('button:not([aria-disabled]), input')] : [];
      if (!list.length) return;
      const i = list.indexOf(document.activeElement), d = dir === 'up' || dir === 'left' ? -1 : 1;
      const next = list[(i + d + list.length) % list.length];
      next.focus({ preventScroll: true }); next.scrollIntoView({ block: 'nearest' });
      return;
    }
    route = null;
    held = held.filter(x => x !== dir); held.push(dir);
    if (G && !me.moving) me.dir = dir;      // even the quickest tap turns the chef
  }
  const release = dir => { held = held.filter(x => x !== dir); };

  const KEYS = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', w: 'up', s: 'down', a: 'left', d: 'right' };
  const active = () => state.view === 'game' && !document.body.classList.contains('gated')
    && !document.querySelector('.modal-back.open, .confirm-back.open') && el('account-pop').hidden;
  document.addEventListener('keydown', e => {
    if (!active() || e.ctrlKey || e.metaKey || e.altKey) return;
    const t = e.target, typing = t.tagName === 'INPUT' || t.tagName === 'TEXTAREA';
    // Leave the keys alone when something outside the game has focus.
    if (t !== document.body && !el('view-game').contains(t)) return;
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (typing && !['Escape', 'ArrowUp', 'ArrowDown'].includes(k)) return;
    if (k === 'Shift') { fast = true; return; }
    if (KEYS[k]) { e.preventDefault(); if (!e.repeat || busy) press(KEYS[k]); return; }
    if (k === 'Enter' || k === ' ' || k === 'z' || k === 'e') { e.preventDefault(); if (!e.repeat) button('a'); }
    if (k === 'Escape' || k === 'x' || k === 'q' || k === 'Backspace') { e.preventDefault(); button('b'); }
    if (k === 'm') button('menu');
  });
  document.addEventListener('keyup', e => {
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (KEYS[k]) release(KEYS[k]);
    if (k === 'Shift') fast = false;
  });
  window.addEventListener('blur', () => { held = []; fast = false; });

  document.querySelectorAll('#view-game [data-pad]').forEach(b => {
    const name = b.dataset.pad, isDir = name in DIRS;
    if (!isDir) {       // the arrows belong to the wheel below
      b.addEventListener('pointerdown', e => {
        e.preventDefault(); b.setPointerCapture?.(e.pointerId); b.classList.add('down');
        if (name === 'b') fast = true;
        button(name);
      });
      ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(n => b.addEventListener(n, () => { b.classList.remove('down'); if (name === 'b') fast = false; }));
    }
    b.addEventListener('contextmenu', e => e.preventDefault());
    // Keyboard and screen readers: a click without a pointer.
    b.addEventListener('click', e => { if (e.detail === 0) { if (isDir) { press(name); setTimeout(() => release(name), 60); } else button(name); } });
  });

  /* The wheel: tap an arrow, or push the knob and steer without lifting the thumb. */
  const wheel = document.querySelector('#view-game .g-dpad'), knob = wheel.querySelector('.g-knob');
  let grip = null;               // { id, x, y }: the finger, and the middle of the wheel
  function steer(e) {
    const dx = e.clientX - grip.x, dy = e.clientY - grip.y, far = Math.hypot(dx, dy);
    const k = Math.min(1, 40 / (far || 1));
    knob.style.transform = `translate(${dx * k}px, ${dy * k}px)`;
    const now = held[held.length - 1];
    let want = [];
    if (far >= 10) {
      const h = dx < 0 ? 'left' : 'right', v = dy < 0 ? 'up' : 'down', ax = Math.abs(dx), ay = Math.abs(dy);
      // Near a diagonal, keep the direction the chef already has.
      const sideways = ax > ay * (now === h ? 0.75 : now === v ? 1.33 : 1);
      want = sideways ? [h] : [v];
      if (Math.min(ax, ay) > 0.4 * Math.max(ax, ay)) want.unshift(sideways ? v : h);
    }
    const dir = want[want.length - 1];
    wheel.querySelectorAll('[data-pad]').forEach(b => b.classList.toggle('down', b.dataset.pad === dir));
    if (busy) return;
    if (dir && dir !== now) press(dir);
    held = want;
  }
  function letGo() {
    if (!grip) return;
    grip = null; held = []; knob.style.transform = ''; wheel.classList.remove('on');
    wheel.querySelectorAll('.down').forEach(b => b.classList.remove('down'));
  }
  wheel.addEventListener('pointerdown', e => {
    if (e.button > 0 || grip) return;
    e.preventDefault(); wheel.setPointerCapture?.(e.pointerId); wheel.classList.add('on');
    const r = wheel.getBoundingClientRect();
    grip = { id: e.pointerId, x: r.left + r.width / 2, y: r.top + r.height / 2 };
    steer(e);
  });
  wheel.addEventListener('pointermove', e => { if (grip?.id === e.pointerId) steer(e); });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(n => wheel.addEventListener(n, e => { if (grip?.id === e.pointerId) letGo(); }));
  wheel.addEventListener('contextmenu', e => e.preventDefault());

  el('g-say').addEventListener('click', () => { if (el('g-choice').hidden && el('g-panel').hidden) button('a'); });
  const tileUnder = e => {
    const b = cv.getBoundingClientRect();
    return [Math.floor(((e.clientX - b.left) / b.width * VW + view.x) / T), Math.floor(((e.clientY - b.top) / b.height * VH + view.y) / T)];
  };
  cv.addEventListener('pointerdown', e => {
    if (e.button > 0) return;
    cv.focus({ preventScroll: true });
    if (busy) { if (!el('g-say').hidden && el('g-choice').hidden && el('g-panel').hidden) button('a'); return; }
    if (!G || scene) return;
    const [x, y] = tileUnder(e);
    // People are taller than one tile: a click on the head counts too.
    if (!personAt(x, y) && personAt(x, y + 1)) goTo(x, y + 1); else goTo(x, y);
  });
  cv.addEventListener('pointermove', e => {
    if (busy || !G || e.pointerType !== 'mouse') { cv.style.cursor = 'pointer'; return; }
    const [x, y] = tileUnder(e);
    const use = personAt(x, y) || personAt(x, y + 1) || (at(x, y) === 'X' ? y < map.h && !map.room : 'gshqk~Oe'.includes(at(x, y)));
    cv.style.cursor = use ? 'pointer' : 'default';
  });

  /* Start from the save, or from the title screen when there is none. */
  function load() {
    run++; busy = false; scene = null; held = []; closeUi();
    const s = state.game;
    if (s && !s.erased && s.look) {
      G = repair(s);
      const ok = G.room ? D.rooms[G.room] : true;
      map = ok && G.room ? roomMap(G.town, G.room) : townMap(G.town);
      if (!ok || SOLID.has(at(G.x, G.y)) || personAt(G.x, G.y) || 'Oe'.includes(at(G.x, G.y))) atDoor(G.town, 'forge');
      else enter(G.town, G.room, G.x, G.y, G.dir);
    } else {
      G = null; map = townMap('sakai');
      Object.assign(me, { px: 9 * T, py: 7 * T });
      hud(); goal();
      if (looping) title0();
    }
  }
  function title0() {
    script(begin);
    document.querySelectorAll('.g-cast canvas').forEach(c => c.getContext('2d').drawImage(A.person(D.towns[c.dataset.t].rival[1], 'down'), 0, 0));
  }

  let fontAsked = false;
  function onView() {
    const on = state.view === 'game' && !document.body.classList.contains('gated');
    if (on === looping) return;
    looping = on; held = []; fast = false;
    if (!on) { if (G && (unsaved || busy)) save(); return; }
    if (!fontAsked) {
      fontAsked = true;
      document.head.insertAdjacentHTML('beforeend', '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=DotGothic16&display=swap" />');
    }
    if (!map || (G && G !== state.game)) load(); else if (!G && !busy) title0();
    lastTick = performance.now();
    requestAnimationFrame(loop);
    cv.focus({ preventScroll: true });
  }
  document.addEventListener('codex:view', onView);
  // Another save was loaded (signed in or out, merged or reset): start over from it.
  document.addEventListener('codex:refreshed', () => {
    const s = state.game && !state.game.erased && state.game.look ? state.game : null;
    if (s !== G && map) load();
    onView();
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden && looping && G && unsaved) save(); }, true);      // before app.js sends it
  setInterval(() => { if (looping && G && unsaved && !busy) save(); }, 15000);

  window.KnifeJourney = { get state() { return { G, map, me, busy, scene }; }, townMap, roomMap, enter, blocked };
})();
