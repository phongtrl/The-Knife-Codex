/* The Knife Journey: a small pixel adventure. Content is in game-data.js and
   drawings in game-art.js. The save lives in state.game, so it is stored with
   the rest of the progress, on the device and in the account. */
(() => {
  const D = GAME_DATA, A = GameArt;
  const SW = 240, SH = 192, T = 16;      // kitchen and duel pictures are always this size
  let VW = SW, VH = SH;                  // the map can be taller on a phone
  const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
  const SOLID = new Set([...'~TLDXwhsgqbktcRWBPMFZlNjzUvK']);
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
  let pointing = false;    // no wheel: the map is the control
  const me = { x: 0, y: 0, dir: 'down', px: 0, py: 0, moving: 0, step: 0 };
  let scene = null;        // duel scene, when one is on screen
  const cv = el('g-canvas');
  const ctx = cv.getContext('2d');

  /* ---------- The save ---------- */
  function newSave(name, look) {
    return { v: 1, born: Date.now(), played: 0, name, look, town: 'sakai', room: 'forge', x: 5, y: 4, dir: 'up',
      yen: 500, knives: {}, roll: 0, stones: [1000], seals: [], quest: {}, q: {}, pin: '', day: {}, rare: {}, luck: 0, games: {}, best: {}, tale: { knife: 0, t: {}, ch: {}, guest: {} }, made: {}, keen: {}, ach: [], found: [], sights: [], fish: {}, cats: [], halls: {}, ate: [], seen: {}, fed: 0, big: 1, flags: { cities: true },
      stats: { jobs: 0, perfect: 0, shifts: 0, duels: 0, match: 0, grass: 0, earned: 0, steps: 0 } };
  }

  /* Fill in anything missing so an old or damaged save can't stop the game. */
  function repair(g) {
    // Before 6.0 the towns were small: move the chef to the same place on the big map.
    if (!g.big && !g.room && D.cities[g.town] && Number.isFinite(g.x) && Number.isFinite(g.y)) { const [a, b] = D.cities[g.town].at; g.x += a; g.y += b; }
    const base = newSave('Chef', { ...D.keepers.kitchen, hat: 'none' });
    for (const k of Object.keys(base)) if (typeof g[k] !== typeof base[k] || Array.isArray(g[k]) !== Array.isArray(base[k])) g[k] = base[k];
    g.stats = { ...base.stats, ...g.stats };
    g.tale = { ...base.tale, ...g.tale };
    Object.entries(g.made).forEach(([id, m]) => { if (D.knives[m.shape]) addMade(id, m); else delete g.made[id]; });
    if (!D.towns[g.town]) { g.town = 'sakai'; g.room = ''; }
    if (!(g.roll in D.rolls)) g.roll = 0;
    Object.keys(g.knives).forEach(id => { if (!D.knives[id]) delete g.knives[id]; });
    // An older version of the game doesn't know rare knives and drops them: put them back.
    Object.keys(g.rare).forEach(id => { if (g.rare[id] === 1 && D.knives[id] && !(id in g.knives)) g.knives[id] = 70; });
    Object.keys(g.made).forEach(id => { if (!g.made[id].sold && !(id in g.knives)) g.knives[id] = 70; });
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
  const tierOf = id => D.knives[id]?.tier || 0;
  const owns = id => knifeIds().some(k => D.base(k) === id);      // in any version
  const capacity = () => D.rolls[G.roll].cap;
  const cap = () => Math.max(...D.stones.filter(s => G.stones.includes(s.id)).map(s => s.cap));
  const knifeInfo = id => state.byId[id] || state.libById[id] || {};
  const knifeName = id => (id === 'x-friends' && D.friendsName[G?.tale.ch.name]) || D.knives[id]?.name || (D.knives[id]?.base ? `${D.rarity[tierOf(id)].name} ${knifeName(D.base(id))}` : knifeInfo(id).name || id);
  const japanSeals = () => D.japan.filter(t => G.seals.includes(t)).length;

  function earn(n) { n = Math.round(n); G.yen += n; G.stats.earned += n; hud(); }

  async function checkGoals() {
    for (const a of D.achievements) {
      if (G.ach.includes(a.id) || !a.test(G.stats, G)) continue;
      G.ach.push(a.id);
      earn(a.yen);
      await say(`Achievement: ${a.name}!\n${a.text}. You receive ${yen(a.yen)}.`);
    }
    for (const q of D.long) {
      if (G.q[q.id] === -1 || q.now(G) < q.goal) continue;
      G.q[q.id] = -1;
      earn(q.yen);
      await say(`Long quest done: ${q.name}!\n${q.text}. You receive ${yen(q.yen)}.`);
    }
    if (G.flags.reunion && !hasStone('hana')) {
      G.stones.push('hana');
      await say('This stone has done its work with me. Now it should do some with you.', 'Hana');
      await say('You receive Hana’s natural stone, the finest in the game!');
    }
    for (const [town, id] of Object.entries(D.townLegend)) {
      if (G.flags[`legend-${town}`] || !D.quests.every(q => q.town !== town || q.more || isDone(q))) continue;
      G.flags[`legend-${town}`] = true;
      await say(`You have helped everyone in ${D.towns[town].name}! ${D.towns[town].master[0]} has something for you. It has waited a long time.`);
      if (!(`${id}+3` in G.knives)) await gain(`${id}+3`);
    }
    for (const d of today()) {
      if (d.done || d.now < d.goal) continue;
      G.day.got.push(d.stat);
      G.stats.daily = (G.stats.daily || 0) + 1;
      earn(d.yen);
      await say(`Quest of the day done!\n${d.text}. You receive ${yen(d.yen)}.`);
    }
  }

  /* ---------- Maps ---------- */
  const maps = {};
  function townMap(id) {
    if (maps[id]) return maps[id];
    const t = { ...D.towns[id], town: id, pal: A.theme(D.towns[id]) }, p = P.plan(id);
    const people = [{ at: p.rival, look: t.rival[1], role: 'rival', name: t.rival[0] },
      ...p.folk.map((at, i) => ({ at, look: D.people[id][i][1], role: 'folk', i, name: D.people[id][i][0] })), ...P.people(id, p)];
    return maps[id] = { ...p, id, town: id, room: '', t, people };
  }
  /* The ground of a town, painted when it is needed. Only one town at a time
     stays in memory: these pictures are big. */
  function baseOf(id, frame = 0) {
    const m = townMap(id);
    if (!m.base) { Object.values(maps).forEach(x => { if (!x.room) x.base = null; }); m.base = [0, 1].map(f => { const c0 = A.canvas(m.w * T, m.h * T); P.ground(c0.getContext('2d'), m, m.t, f); return c0; }); }
    return m.base[frame];
  }

  function folkLook(id, i) {
    const n = [...id].reduce((a, c) => a + c.charCodeAt(0), i * 37), L = D.look;
    return { skin: n % 6, hair: L.hair[n % 10], hairColor: (n * 3) % 8, top: L.top[(n + i) % 5], topColor: (n * 7) % 8, eyes: n % 6, face: i ? 'happy' : 'calm', hat: n % 4 === 0 ? 'cap' : 'none', body: L.body[n % 3] };
  }

  function roomMap(town, room) {
    const id = `${town}/${room}`;
    if (maps[id]) return maps[id];
    const t = { ...D.towns[town] }, g = D.rooms[room];
    const people = room === 'forge'
      ? [{ at: [5, 3], look: t.master[1], role: 'master', name: t.master[0] }]
      : room === 'museum' || room === 'cafe' ? P.keepers(town, room) : [{ at: [4, 2], look: D.keepers[room], role: room, name: room === 'shop' ? 'Shopkeeper' : 'Head cook' }];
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
    fitView();
    route = null;
    Object.assign(me, { x, y, dir, px: x * T, py: y * T, moving: 0 });
    if (G) syncGuest();
    point = null; hurry = rush = false;      // a new place: point again
    if (G) P.arrived();
    hud(); goal();
  }
  function atDoor(town, kind) {
    const m = townMap(town);
    const [k] = Object.entries(m.doors).find(([, v]) => v === kind);
    const [x, y] = k.split(',').map(Number);
    enter(town, '', x, y + 1, 'down');
  }

  /* ---------- Going through doors ----------
     The picture closes around the chef, the place changes, and it opens again
     while the chef walks in. `fn` changes the place when nothing can be seen. */
  let trans = null;
  function passage(fn, half = 260) {
    return new Promise(done => { trans = { t: 0, half: calm.matches ? 120 : half, fn, done, mid: false }; });
  }
  function stepPassage(dt) {
    if (!trans) return;
    trans.t += dt;
    if (!trans.mid && trans.t >= trans.half) { trans.mid = true; trans.fn(); }
    if (trans.t >= trans.half * 2.5 + 40) { const { done } = trans; trans = null; done(); }
  }
  /* The first step into a new place, from the doorway. */
  function stepIn() {
    if (calm.matches) return;
    const [dx, dy] = DIRS[me.dir];
    me.moving = T; me.step = 1; me.px = (me.x - dx) * T; me.py = (me.y - dy) * T;
  }
  function drawPassage(cx, cy) {
    if (!trans) return;
    const { t, half } = trans, k = Math.max(0, Math.min(1, t < half ? t / half : 1 - (t - half - 40) / (half * 1.5))), shut = k * k * (3 - 2 * k);
    ctx.fillStyle = '#1c1820';
    if (calm.matches) { ctx.globalAlpha = shut; ctx.fillRect(0, 0, VW, VH); ctx.globalAlpha = 1; return; }
    const x = Math.round(me.px) + 8 - cx, y = Math.round(me.py) - cy, r = Math.hypot(Math.max(x, VW - x), Math.max(y, VH - y)) * (1 - shut);
    for (let row = 0; row < VH; row += 2) {      // two lines at a time, for a pixel edge
      const w = r > Math.abs(row + 1 - y) ? Math.round(Math.sqrt(r * r - (row + 1 - y) ** 2) / 2) * 2 : 0;
      if (!w) { ctx.fillRect(0, row, VW, 2); continue; }
      ctx.fillRect(0, row, Math.max(0, x - w), 2); ctx.fillRect(x + w, row, Math.max(0, VW - x - w), 2);
    }
  }

  const personAt = (x, y) => map.people.find(p => p.at[0] === x && p.at[1] === y);
  const at = (x, y) => map.g[y]?.[x] ?? 'X';
  /* People who walk around step aside, so they never block the way. */
  const loose = p => p?.role === 'walker' && !p.still;
  const blocked = (x, y) => { if (SOLID.has(at(x, y))) return true; const p = personAt(x, y); return !!p && !loose(p); };

  /* ---------- Walking ---------- */
  /* ---------- Pointing: hold a finger on the map and the chef follows it ---------- */
  let point = null;              // { id, x, y, t, lead }: where the finger is on the screen
  let bump = 0, rush = false;    // pushing against somebody; on the way from the town map
  let hurry = false;             // run when the finger is far away, or the way is long
  function lead() {
    if (!point?.lead) return null;
    const [tx, ty] = tileAt(point.x, point.y), dx = tx - me.x, dy = ty - me.y;
    hurry = Math.hypot(dx, dy) > 3.4;
    if (!dx && !dy) return null;
    const way = !blocked(tx, ty) && findWay(tx, ty);      // around a house or a pond
    if (way && way.length && way.length < 30) return way[0];
    const h = dx < 0 ? 'left' : 'right', v = dy < 0 ? 'up' : 'down', free = d => !blocked(me.x + DIRS[d][0], me.y + DIRS[d][1]);
    const [a, b] = Math.abs(dx) > Math.abs(dy) ? [h, v] : [v, h], other = b === h ? dx : dy;
    return free(a) || !other || !free(b) ? a : b;
  }

  function walk(dt) {
    if (trans && trans.t < trans.half * 1.75) return;      // wait until the chef can be seen
    if (me.moving > 0) {
      const sp = (rush ? 0.23 : fast || hurry ? 0.15 : 0.092) * dt;
      me.moving = Math.max(0, me.moving - sp);
      const [dx, dy] = DIRS[me.dir];
      me.px = me.x * T - dx * me.moving; me.py = me.y * T - dy * me.moving;
      if (me.moving > 0) return;
      arrive();
      if (busy) return;
    }
    if (busy || trans) return;
    const led = held.length ? null : lead();
    if (!held.length && !route && !point?.lead) hurry = false;
    if (!route) rush = false;
    if (!held.length && !point?.lead && route) { followRoute(); if (!route || busy) return; }
    let dir = held[held.length - 1] || led || (point?.lead ? null : route?.steps.shift());
    if (!dir) { bump = 0; return; }
    // Two directions at once: when one is blocked, slide along the other.
    const free = d => !blocked(me.x + DIRS[d][0], me.y + DIRS[d][1]);
    if (held.length > 1 && !free(dir) && free(held[held.length - 2])) dir = held[held.length - 2];
    me.dir = dir;
    const [dx, dy] = DIRS[dir];
    if (blocked(me.x + dx, me.y + dy)) return;
    const other = personAt(me.x + dx, me.y + dy);
    if (other) { bump += dt; if (held.length && bump < 340) return; P.swap(other, me.x, me.y); }
    bump = 0;
    me.x += dx; me.y += dy; me.moving = T; me.step = me.step === 1 ? 2 : 1;
  }

  /* ---------- Mouse and touch: click the map to walk there ---------- */
  let route = null;              // { steps, face, use, x, y }
  const view = { x: 0, y: 0 };   // the top left corner of what is on screen

  /* Shortest way to a tile, around doors, and around tall grass if possible. */
  function findWay(tx, ty, grass = false) {
    const W = map.w, from = new Int32Array(W * map.h).fill(-1), start = me.y * W + me.x, end = ty * W + tx, queue = [start], names = Object.keys(DIRS);
    if (tx < 0 || ty < 0 || tx >= W || ty >= map.h) return null;
    from[start] = start;
    for (let i = 0; i < queue.length && from[end] < 0; i++) {
      const k = queue[i], x = k % W, y = (k - x) / W;
      for (const d of names) {
        const a = x + DIRS[d][0], b = y + DIRS[d][1], n = b * W + a;
        if (a < 0 || b < 0 || a >= W || b >= map.h || from[n] >= 0 || blocked(a, b)) continue;
        if (n !== end && (map.doors[`${a},${b}`] || at(a, b) === 'e' || (!grass && at(a, b) === ','))) continue;
        from[n] = k; queue.push(n);
      }
    }
    if (from[end] < 0) return grass ? null : findWay(tx, ty, true);
    const steps = [];
    for (let k = end; k !== start; k = from[k]) { const d = k - from[k]; steps.push(d === 1 ? 'right' : d === -1 ? 'left' : d === W ? 'down' : 'up'); }
    return steps.reverse();
  }

  const tileAt = (fx, fy) => [Math.floor((fx * VW + view.x) / T), Math.floor((fy * VH + view.y) / T)];
  function goTo(tx, ty) {
    const ch = at(tx, ty);
    // A building: walk to its door.
    if (ch === 'X' && !map.room) {
      const house = map.houses.find(({ box: [x, y, w, , h = 4] }) => tx >= x && tx < x + w && ty >= y && ty < y + h), b = Object.values(map.b).find(([x, y, w]) => tx >= x && tx < x + w && ty >= y && ty < y + 4);
      if (!b && !house) return;
      [tx, ty] = b ? [b[0] + b[3], b[1] + 3] : house.at;
    }
    if (!blocked(tx, ty) && !personAt(tx, ty)) {
      const steps = findWay(tx, ty);
      route = steps && { steps, x: tx, y: ty };
      hurry = pointing && steps?.length > 5;
      return;
    }
    // Something to use or someone to talk to: stand next to it, or across the counter.
    const who = personAt(tx, ty), usable = who || 'gshq~klNvj'.includes(at(tx, ty)) || P.sightAt(tx, ty) || P.markAt(tx, ty);
    if (who?.role === 'walker') who.wait = 9000;      // they wait for you
    if (!usable) { route = null; return; }
    if (at(tx, ty) === 'k' && personAt(tx, ty - 1)) ty -= 1;
    const spots = Object.entries(DIRS).flatMap(([face, [dx, dy]]) => [1, 2].filter(n => n === 1 || at(tx - dx, ty - dy) === 'k')
      .map(n => ({ face, x: tx - dx * n, y: ty - dy * n })))
      .filter(s => !blocked(s.x, s.y) && !map.doors[`${s.x},${s.y}`])
      .map(s => ({ ...s, use: true, steps: findWay(s.x, s.y) })).filter(s => s.steps)
      .sort((a, b) => a.steps.length - b.steps.length);
    route = spots[0] ? { ...spots[0], x: tx, y: ty } : null;
    hurry = pointing && route?.steps.length > 5;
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
    P.arrived();
    if (map.room && ch === 'e') { GameMusic.sound('door'); passage(() => { atDoor(map.town, map.room); stepIn(); save(); }); return; }
    const door = map.doors[key];
    if (door === 'station') { me.y += 1; me.py = me.y * T; me.dir = 'down'; script(station); return; }
    if (door) { GameMusic.sound('door'); passage(() => { enter(map.town, door, 5, 5, 'up'); stepIn(); save(); }); return; }
    const f = map.finds.findIndex(([x, y]) => x === me.x && y === me.y);
    if (f >= 0 && !G.found.includes(`${map.id}:${f}`)) { script(() => findItem(f)); return; }
    if (ch === ',' && searchGrass()) return;
    if (ch === ',' && --grassWait <= 0 && Math.random() < 0.2) { grassWait = 7; script(traveller); return; }
    if (G.stats.steps % 10 === 0 && goalDue()) script(() => {});
  }

  /* ---------- Running conversations ---------- */
  async function script(fn) {
    if (busy || trans) return;
    busy = true; held = []; route = null; point = null; el('g-note').hidden = true;
    const mine = run;
    try { await fn(); if (G && mine === run) await checkGoals(); } catch (e) { console.warn('[game]', e); }
    if (mine !== run) return;
    closeUi(); scene = null; busy = false;
    hud(); goal(); save(); hint();
    if (goNext) { const f = goNext; goNext = null; f(); } else friendCall();
  }

  let onA = null, onB = null;
  function closeUi() {
    onA = onB = null;
    ['g-say', 'g-choice', 'g-panel'].forEach(id => { el(id).hidden = true; });
    el('g-choice').innerHTML = ''; el('g-panel').innerHTML = '';
  }

  /* The face that goes with a name. */
  const faces = {};
  function faceOf(who) {
    if (!who) return null;
    if (!faces.Kiyomi) { Object.values(D.towns).forEach(t => { faces[t.master[0]] = t.master[1]; faces[t.rival[0]] = t.rival[1]; }); Object.values(D.people).flat().forEach(([n, l]) => { faces[n] = l; }); Object.assign(faces, { 'Head cook': D.keepers.kitchen, Shopkeeper: D.keepers.shop, Kiyomi: KIYOMI, 'Champion Kiyomi': KIYOMI, Visitor: { skin: 1, hair: 'short', hairColor: 3, top: 'jacket', topColor: 4, eyes: 2, face: 'happy', hat: 'none', body: 'broad' } }); }
    return faces[who] || null;
  }
  const setFace = (name, look) => { faceOf(name); faces[name] = look; };

  /* Say something and wait for A. With `hold`, the text stays and we go on. */
  function say(text, who = '', hold = false) {
    const box = el('g-say');
    box.hidden = false;
    const look = faceOf(who);
    box.classList.toggle('face', !!look);
    box.innerHTML = `${who ? `<b>${escapeHtml(who)}</b>` : ''}${look ? '<canvas width="16" height="16"></canvas>' : ''}<span></span>`;
    if (look) box.querySelector('canvas').getContext('2d').drawImage(A.person(look, 'down'), 0, 0);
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
  /* confirm: a function that says what the big button does, as in "Use the
     Santoku". Then the first tap only picks, and you can still change your mind. */
  function choose(items, { back = 'Back', wide = false, confirm = null, hint = 'Tap a knife to pick it' } = {}) {
    const box = el('g-choice');
    box.hidden = false; box.classList.toggle('wide', wide);
    box.innerHTML = items.map((it, i) => `<button type="button" data-i="${i}"${it.off ? ' aria-disabled="true"' : ''}>${it.html || escapeHtml(it.label)}</button>`).join('')
      + (confirm ? `<div class="g-confirm">${back ? `<button type="button" data-i="-1" class="g-back">${back}</button>` : ''}<button type="button" class="g-use" aria-disabled="true">${hint}</button></div>` : back ? `<button type="button" data-i="-1" class="g-back">${back}</button>` : '');
    box.classList.toggle('picks', !!confirm);
    paintKnives(box);
    box.scrollTop = 0;
    return new Promise(done => {
      const end = v => { box.onclick = box.onpointerdown = null; box.classList.remove('picks'); onA = onB = null; box.hidden = true; box.innerHTML = ''; cv.focus({ preventScroll: true }); done(v); };
      // A tap that was meant for the screen before this one does not count.
      const born = performance.now(); let fresh = false, picked = null, since = 0;
      box.onpointerdown = () => { fresh = performance.now() - born > 320; };
      const use = box.querySelector('.g-use');
      box.onclick = e => {
        if (e.isTrusted && e.detail > 0 && !fresh) return;
        const b = e.target.closest('[data-i], .g-use');
        if (!b || b.getAttribute('aria-disabled')) return;
        if (b === use) { if (performance.now() - since > (e.isTrusted || keyMode ? 250 : 0)) end(items[picked].value ?? picked); return; }
        const it = items[+b.dataset.i];
        if (confirm && it) {
          if (picked !== +b.dataset.i) { since = performance.now(); GameMusic.sound('count'); }
          picked = +b.dataset.i;
          box.querySelectorAll('[data-i]').forEach(x => { const on = x === b; x.classList.toggle('picked', on); if (+x.dataset.i >= 0) x.setAttribute('aria-pressed', on); });
          use.innerHTML = confirm(it.value ?? picked); use.removeAttribute('aria-disabled');
          if (keyMode) use.focus({ preventScroll: true });
          b.scrollIntoView({ block: 'nearest' });
          return;
        }
        end(it ? (it.value ?? +b.dataset.i) : null);
      };
      onA = () => { const f = box.contains(document.activeElement) ? document.activeElement : box.querySelector('button:not([aria-disabled])'); f?.click(); };
      onB = back ? () => end(null) : null;
      if (!confirm || keyMode) box.querySelector('button:not([aria-disabled])')?.focus({ preventScroll: true });
    });
  }
  const ask = async (text, who, labels, back) => { await say(text, who, true); return choose(labels.map((label, i) => ({ label, value: i })), { back }); };

  function paintKnives(root) {
    root.querySelectorAll('img[data-knife]').forEach(async img => {
      const w = +img.dataset.w || 64, src = await A.knife(img.dataset.knife, w);
      if (src) img.src = src;
      if (img.parentNode.classList?.contains('g-foil')) img.parentNode.style.setProperty('--blade', `url(${await A.bladeMask(img.dataset.knife, w)})`);
    });
  }
  const knifeImg = (id, w = 64) => {
    const img = `<img class="g-knife" data-knife="${id}" data-w="${w}" alt="" />`, tier = tierOf(id);
    return tier ? `<i class="g-foil t${tier}">${tier > 1 ? '<u></u><u></u>' : ''}${img}</i>` : img;
  };
  /* The name for lists. Rare knives get their stars, legends say what they are. */
  const nameTag = id => {
    const tier = tierOf(id);
    return `${escapeHtml(knifeName(id))}${tier ? ` <b class="g-stars t${tier}" title="${D.rarity[tier].name}">${'★'.repeat(tier)}</b>` : ''}${D.knives[id].made ? `<small>Your own ${escapeHtml(knifeName(D.base(id)).toLowerCase())}</small>` : ''}${tier === 3 && D.knives[id].base ? `<small>Legendary ${escapeHtml(knifeName(D.base(id)).toLowerCase())}</small>` : ''}`;
  };
  const sharpBar = s => `<span class="g-sharp${s > 100 ? ' extra' : ''}" title="Sharpness ${Math.round(s)}%"><i style="width:${Math.min(100, Math.round(s))}%"></i></span>`;

  /* ---------- The cutting board ---------- */
  let keyMode = false, boardTier = 0;      // the last thing used was the keyboard
  document.addEventListener('keydown', () => { keyMode = true; }, true);
  document.addEventListener('pointerdown', () => { keyMode = false; }, true);
  const HINT = () => (matchMedia('(pointer: fine)').matches ? 'Drag along the red line, or press Space when the blade is on it' : 'Slice along the red line with your finger');
  /* Three cuts on one food. Resolves to { q: 0–1, perfect: 0–3 }. */
  function slicing(label, { kind, speed, easy, tier }) {
    const box = el('g-choice');
    box.hidden = false; box.classList.remove('wide');
    box.innerHTML = `<div class="g-board"><p><b>${escapeHtml(label)}</b><span>${HINT()}</span><button type="button" class="g-swap">Change knife</button></p><div class="g-cutting"></div></div>`;
    const swap = box.querySelector('.g-swap');
    const b = CutBoard.dish(box.querySelector('.g-cutting'), { kind, speed, easy, calm: calm.matches, tier, keys: () => keyMode, onCut: () => { swap.hidden = true; onB = null; } });
    onA = () => { if (CutBoard.probe.off !== null) b.press(); };      // the first key only shows the blade
    // Until the first cut you can still take another knife: then it is null.
    const other = new Promise(no => { onB = swap.onclick = () => { b.stop(); no(null); }; });
    return Promise.race([b.result, other]).then(r => { onA = onB = null; box.hidden = true; box.innerHTML = ''; return r; });
  }

  /* ---------- Chef challenges: minigames ---------- */
  const GAMES = {
    flying: { name: 'Flying Kitchen', time: 30, text: 'Cut the food as it flies, through the middle. Cut three in one move for a combo. Never hit the whetstone!' },
    paper: { name: 'Paper Rolls', text: 'A paper roll stands on the stone. Slice it from the top, five times, with quick and level cuts. It must stay standing!' },
    halves: { name: 'Fair Halves', text: 'Cut five foods into two halves of the same size. There is no line, so trust your eye.' },
    slices: { name: 'Even Slices', text: 'Cut three foods into slices of the same width. It gets harder each time.' },
    speed: { name: 'Speed Cuts', time: 25, text: 'Follow as many lines as you can before the time is up. Clean cuts score more.' }
  };
  const KIYOMI = { skin: 1, hair: 'topknot', hairColor: 6, top: 'samue', topColor: 6, eyes: 4, face: 'determined', hat: 'band', body: 'average' };
  const foes = () => [...[...D.japan, ...D.west].map(id => { const t = D.towns[id]; return { id, name: t.rival[0], look: t.rival[1], level: t.level, pay: t.pay, from: t.name, open: !!G.quest[id]?.on }; }),
    { id: 'kiyomi', name: 'Kiyomi', look: KIYOMI, level: 70, pay: 3.5, from: 'the festival', open: !!G.flags.champion }].sort((a, b) => a.level - b.level);
  const paintFoes = extra => document.querySelectorAll('#g-panel canvas[data-foe]').forEach(c => { const f = extra?.friend ? extra : foes().find(x => x.id === c.dataset.foe); c.getContext('2d').drawImage(A.person(f.look, 'down'), 0, 0); });
  const stars = id => Object.keys(GAMES).filter(g => G.games[`${g}:${id}`]).length;

  async function challenges(only = null) {
    for (;;) {
      let id = only;
      if (!id) {
        const pick = panelChoice(`<h3>Challenge a chef</h3><p>Five quick games. Only your hand and your eye count, not your knives.</p><div class="g-menu g-foes">${foes().map(f => `<button type="button" ${f.open ? `data-v="${f.id}"` : 'aria-disabled="true"'}><canvas width="16" height="24" data-foe="${f.id}"></canvas><span>${f.name}<small>${f.open ? `From ${f.from}` : f.id === 'kiyomi' ? 'Win the Grand Knife Festival first' : `Meet ${f.name} in ${f.from} first`}</small></span><em class="g-wins" title="${stars(f.id)} of ${Object.keys(GAMES).length} games won">${'★'.repeat(stars(f.id))}<i>${'★'.repeat(Object.keys(GAMES).length - stars(f.id))}</i></em></button>`).join('')}</div>`, 'Back');
        paintFoes();
        id = await pick;
        if (!id) return;
      }
      const foe = foes().find(f => f.id === id);
      for (;;) {
        const pick = panelChoice(`<h3>You against ${foe.name}</h3><div class="g-vs"><canvas width="16" height="24" data-foe="${id}"></canvas><div><p>First win in each game: <b>${yen(prize(foe, true))}</b></p><p>After that: <b>${yen(prize(foe))}</b></p></div></div><h4>Pick a game</h4>
          <div class="g-menu g-games">${Object.entries(GAMES).map(([g, x]) => `<button type="button" data-v="${g}"><span>${G.games[`${g}:${id}`] ? '★ ' : ''}${x.name}<small>${x.text}${G.best[g] ? ` Your best: ${G.best[g]}.` : ''}</small></span></button>`).join('')}</div>`, 'Back');
        paintFoes();
        let g = await pick;
        if (!g) break;
        while (g) g = await match(g, foe);
      }
      if (only) return;
    }
  }
  const prize = (foe, first = false) => foe.friend ? 300 : Math.round((first ? 500 : 150) * foe.pay / 50) * 50;

  /* One game and its result. Resolves to the game to play again, or null. */
  async function match(g, foe) {
    const r = await playGame(g, foe);
    if (!r) return null;
    const key = `${g}:${foe.id}`, win = r.mine > r.foe, first = win && !foe.friend && !G.games[key], best = r.mine > (G.best[g] || 0);
    if (best) G.best[g] = r.mine;
    if (win) { if (!foe.friend) G.games[key] = 1; G.stats.games = (G.stats.games || 0) + 1; earn(prize(foe, first)); }
    GameMusic.sound(win ? 'win' : 'lose');
    save();
    const line = win ? pick(['“How did you do that?”', '“Again! I was not ready.”', '“Beautiful hands. Well played.”']) : pick(['“You will get me next time.”', '“Close! Keep your wrist loose.”', '“Practice, practice, practice.”']);
    const wait = panelChoice(`<h3>${win ? 'You win!' : r.mine === r.foe ? 'A draw!' : `${foe.name} wins!`}</h3><div class="g-vs"><canvas width="16" height="24" data-foe="${foe.id}"></canvas><div><p>${line}</p></div></div>
      <ul class="g-list g-result"><li><span>${escapeHtml(G.name)}</span><em>${r.mine}</em></li><li><span>${foe.name}</span><em>${r.foe}</em></li></ul>
      ${best ? '<p>★ Your best score so far!</p>' : ''}${win ? `<p>You receive ${yen(prize(foe, first))}.</p>` : ''}
      <div class="g-menu"><button type="button" data-v="${g}">${win ? 'Play again' : 'Try again'}</button><button type="button" data-v="share">Challenge a friend to beat ${r.mine}</button></div>`, foe.friend ? 'Back to the game' : 'Other games');
    paintFoes(foe);
    let next = await wait;
    if (next === 'share') { await share(g, r.mine); next = null; }
    if (win) { await luck(0.04, `${foe.name} hands you a long wooden box. “A good rival deserves a good knife.”`); await checkGoals(); el('g-say').hidden = true; }
    return next;
  }

  let inGame = false;
  function playGame(g, foe) {
    const x = GAMES[g], p = panel(`<div class="g-arena"><div class="g-ahead"><div><b>${escapeHtml(G.name)}</b><em data-s="me">0</em></div><div class="g-clock">${x.time ? x.time : ''}</div><div><b>${foe.name}</b><em data-s="foe">0</em></div></div><div class="g-cutting"></div><button type="button" class="g-back">Give up</button></div>`);
    p.classList.add('play'); inGame = true; music();
    const set = (k, v) => { const e = p.querySelector(`[data-s="${k}"]`); if (e) { e.textContent = v; e.classList.remove('pop'); void e.offsetWidth; e.classList.add('pop'); } };
    const clock = t => { const e = p.querySelector('.g-clock'); if (e && e.textContent !== String(t)) e.textContent = t; };
    const st = CutBoard.stage(p.querySelector('.g-cutting'), { calm: calm.matches, tier: Math.max(0, ...knifeIds().map(tierOf)), dark: g === 'flying' });
    const rough = n => n + (Math.random() + Math.random() + Math.random() - 1.5) * 12, skill = foe.level - 42;
    return new Promise(done => {
      let mine = 0, his = 0, start = null, over = false;
      const end = v => { if (over) return; over = true; st.end(); p.classList.remove('play'); inGame = false; onA = onB = null; p.onclick = null; p.hidden = true; p.innerHTML = ''; music(); done(v); };
      onB = () => end(null);
      p.querySelector('.g-back').onclick = () => end(null);
      const left = () => start === null ? x.time : x.time - (st.t - start);
      const his3 = () => { if (over) return; his += foe.friend ? Math.round(foe.score / 3) : Math.max(20, Math.min(99, Math.round(rough(60 + skill * 0.85)))); set('foe', his); };      // after each paper roll
      const api = {
        keys: () => keyMode, seconds: left,
        score(n) {
          if (over) return;
          mine = Math.max(0, mine + n); set('me', mine); GameMusic.sound(n < 0 ? 'bad' : n >= (x.time ? (g === 'speed' ? 11 : 3) : g === 'paper' ? 19 : 92) ? 'perfect' : 'cut');
          if (!x.time && g !== 'paper') setTimeout(() => { if (!over) { his += foe.friend ? Math.round(foe.score / (g === 'halves' ? 5 : 3)) : Math.max(20, Math.min(99, Math.round(rough((g === 'halves' ? 66 : 62) + skill * 0.85)))); set('foe', his); } }, 650);
        },
        round: (n, of) => { clock(`${n}/${of}`); if (g === 'paper' && n > 1) his3(); },
        done: () => { if (g === 'paper') his3(); setTimeout(() => end({ mine, foe: foe.friend ? foe.score : his }), g === 'paper' ? 1100 : 500); }
      };
      const goal = foe.friend ? foe.score : Math.max(20, Math.round(rough(g === 'flying' ? 42 + skill * 1.9 : 110 + skill * 4)));
      const watch = setInterval(() => {
        if (over || !st.cv.isConnected) { clearInterval(watch); return; }
        if (start === null || !x.time) return;
        const t = left(); clock(Math.max(0, Math.ceil(t)));
        const due = Math.min(goal, Math.floor(goal * Math.min(1, (x.time - t) / x.time) ** 1.06));
        if (due - his >= 3 || (t <= 0 && due > his)) { his = due; set('foe', his); }
        if (t <= 0) { clearInterval(watch); his = goal; set('foe', his); st.onMove = st.onStroke = null; st.key = null; st.say('Time!', st.w / 2, st.h / 2, '#ffe05a', 40); setTimeout(() => end({ mine, foe: his }), 1000); }
      }, 100);
      let n = 3;
      const count = () => {
        if (over) return;
        if (n) { st.say(String(n--), st.w / 2, st.h / 2 + 20, '#ffffff', 56); GameMusic.sound('count'); setTimeout(count, calm.matches ? 300 : 700); return; }
        start = st.t; if (g !== 'paper') { CutBoard.games[g](st, api); return; }
        A.bigKnife(knifeIds().find(k => ['gyuto', 'santoku', 'bunka', 'sujihiki'].includes(D.base(k))) || knifeIds()[0]).then(img => { if (!over) CutBoard.games.paper(st, { ...api, img, skin: chefLook(), onSound: n => GameMusic.sound(n) }); });
      };
      count();
      onA = () => { if (CutBoard.probe.off !== null) st.key?.(); };
    });
  }

  /* ---------- Music ---------- */
  const soundHtml = () => `<div class="g-mix${GameMusic.on ? '' : ' off'}">
    <label class="g-switch"><span>Sound on</span><input type="checkbox" role="switch" data-sound ${GameMusic.on ? 'checked' : ''} /></label>
    ${[['music', 'Music'], ['fx', 'Effects']].map(([k, name]) => { const v = Math.round(GameMusic.level[k] * 100); return `<label class="g-slide"><span>${name}</span><output>${v}%</output><input type="range" min="0" max="100" step="5" value="${v}" data-level="${k}" aria-label="${name} volume" style="--v:${v}%" /></label>`; }).join('')}</div>`;
  function music() {
    if (!looping || document.hidden) { GameMusic.play(null); return; }
    if (inGame || scene?.kind === 'duel') { GameMusic.play('duel'); return; }
    if (!map) return;
    if (map.room || !G) { GameMusic.play(G ? 'room' : 'japan'); return; }
    const own = { sakai: [0, 1], echizen: [-3, 0.9], seki: [2, 1.05], sanjo: [-5, 0.84], tokyo: [3, 1.18], solingen: [0, 1], thiers: [-2, 0.92], sheffield: [2, 1.1] }[map.town];
    GameMusic.play(map.t.west ? 'west' : 'japan', { shift: own[0], tempo: own[1] });
  }

  /* ---------- Sharpening ---------- */
  /* Any craft from game-craft.js, in the lower half of the screen. */
  let onDir = null;
  /* The colours of the chef's hands and sleeves. */
  const chefLook = () => ({ skin: D.look.skin[G?.look?.skin] || D.look.skin[1], cloth: D.look.topColor[G?.look?.topColor] || D.look.topColor[2] });
  async function craft(kind, label, opts) {
    el('g-say').hidden = true;
    const box = panel(`<div class="g-arena"><div class="g-chead">${escapeHtml(label)}</div><div class="g-cutting"></div></div>`);
    box.classList.add('play');
    if (kind === 'hone' || kind === 'feel') await Promise.race([Hands.load(), new Promise(r => setTimeout(r, 2500))]);
    const quiet = kind === 'hone' || kind === 'feel'; if (quiet) GameMusic.hush(true);
    const b = Craft[kind](box.querySelector('.g-cutting'), { calm: calm.matches, keys: () => keyMode, onSound: n => GameMusic.sound(n), onScrape: (v, grit, way) => GameMusic.scrape(v, grit, way), ...chefLook(), ...opts });
    onA = () => b.press(); onDir = d => b.dir?.(d);
    return b.result.then(r => { onA = onDir = null; if (quiet) { GameMusic.scrape(0); GameMusic.hush(false); } box.classList.remove('play'); box.hidden = true; box.innerHTML = ''; return r.q; });
  }
  const stoneOf = id => D.stones.find(s => s.id === id);
  const hasStone = id => G.stones.includes(id);
  const level = tier => state.stoneById[tier];      // the whetstone page in the Codex
  /* A small picture of a stone or a tool. */
  const stoneCache = {};
  function stoneImg(id) {
    if (!stoneCache[id]) {
      const [top, low] = Craft.STONE[id], c0 = A.canvas(40, 22), c = c0.getContext('2d'), r = (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
      if (id === 'strop') { r(0, 8, 11, 6, '#2b2430'); r(1, 9, 10, 4, '#7a5232'); r(10, 5, 30, 12, '#2b2430'); r(11, 6, 28, 10, low); r(11, 6, 28, 7, top); }
      else {
        r(3, 2, 36, 1, '#2b2430'); for (let i = 0; i < 6; i++) r(5 - i, 3 + i, 35, 1, top); r(0, 8, 36, 12, '#2b2430'); r(1, 9, 34, 10, low); r(1, 9, 34, 2, top);
        for (let i = 0; i < 5; i++) { r(36, 8 + i - i, 1, 0, low); r(35 + i, 8 - i, 1, 12, '#2b2430'); } for (let i = 0; i < 4; i++) r(35 + i, 9 - i, 1, 10, low);
        r(39, 2, 1, 12, '#2b2430'); for (let i = 0; i < 6; i++) r(4 - i < 0 ? 0 : 4 - i, 3 + i, 1, 1, '#2b2430');
        if (id === 'diamond') for (let x = 4; x < 34; x += 5) { r(x, 12, 2, 2, '#5a6672'); r(x + 2, 16, 2, 2, '#5a6672'); }
        if (id === 'truing') for (let x = 4; x < 34; x += 5) r(x, 9, 1, 10, '#4c4c54');
        if (id === 'hana') { r(5, 13, 12, 1, '#6a5a38'); r(16, 14, 11, 1, '#6a5a38'); }
      }
      stoneCache[id] = c0.toDataURL();
    }
    return `<img class="g-stone" src="${stoneCache[id]}" alt="" />`;
  }

  /* One sharpening. Coarse stones are quick and forgiving, fine ones slow and
     exact; the numbers come from the Codex. Reading about a level helps, and so
     does a flat stone. */
  async function strokes(speed, stoneId, knife, more = {}) {
    const s = stoneOf(stoneId), page = level(s.tier), st = page?.stats || { speed: 5, refinement: 6 };
    const easy = (1.16 - st.refinement * 0.028) * (page && state.readStones.has(s.tier) ? 1.12 : 1) * (hasStone('truing') ? 1.1 : 1) * (1 + rankOf().n * 0.04);
    return craft('hone', stoneId === 'strop' ? 'Leather strop' : s.name, { img: await A.bigKnife(knife), grit: stoneId, speed, easy, bite: 1.22 - st.speed * 0.04, strop: hasStone('strop'), job: stoneId === 'strop' ? 'strop' : s.tier === 'coarse' ? 'grind' : s.tier === 'medium' ? 'full' : 'fine', ...more });
  }
  /* How good you are at it: counted from everything you have sharpened. */
  const RANKS = [[0, 'Beginner'], [10, 'Apprentice'], [30, 'Sharpener'], [75, 'Craftsman'], [150, 'Togishi 研ぎ師']];
  function rankOf() { const p = (G?.stats.jobs || 0) + (G?.stats.hones || 0) + (G?.stats.perfect || 0) * 2, n = RANKS.filter(([at]) => p >= at).length - 1; return { n, p, name: RANKS[n][1], next: RANKS[n + 1]?.[0] }; }
  async function ranked(before) { const now = rankOf(); if (now.n > before) { GameMusic.sound('find'); await say(`You are now: ${now.name}! Angle and pressure are a little easier to hold.`); } }
  const rankHtml = () => { const r = rankOf(); return `<div class="g-sum"><b>${r.name}</b><em>${r.next ? `${r.p} of ${r.next}` : 'The highest rank'}</em>${fill(r.p, r.next || r.p)}</div>`; };
  /* The routine from NAIFU's videos, step by step. */
  async function routine() {
    G.flags.routine = true; el('g-say').hidden = true;
    await panelChoice(`<h3>How to sharpen</h3><p>This is NAIFU’s own routine, step by step.</p>${cards([
      ['search', '1. Feel first', 'Slide a fingernail slowly along the edge. Where it grips, there is a chip.'],
      ['stone', '2. Wet the stone', 'Splash water on it before you start.'],
      ['knives', '3. Raise a burr', 'Press with your fingers on the blade and move up and down. Work from heel to tip, until you feel the same burr along the whole edge. Then turn the knife.'],
      ['count', '4. Count down', '10, 8, 6, 4 and 2 strokes on each side, spine first. Press less every time. Then one stroke with the edge first, as light as you can.'],
      ['strop', '5. Strop', 'Wipe the blade. A few light strokes on leather take off the last of the burr.'],
      ['paper', '6. The final test', 'Stand a paper roll on the stone and cut it. A sharp knife goes through, and the roll hardly moves.']
    ])}<h4>Good to know</h4><p>A steady hand keeps the angle. Even strokes build rhythm, and with good rhythm the burr comes faster.</p><p><a href="https://www.tiktok.com/@knifesharpening/video/7532986881097665814" target="_blank" rel="noopener">Watch NAIFU do it on TikTok</a></p>`, 'Back');
  }
  /* The stone that helps this edge most right now. */
  function bestStone(edge) {
    const mine = D.stones.filter(s => s.cap && hasStone(s.id)), ok = mine.filter(s => edge >= s.start && s.cap > edge).sort((a, b) => b.cap - a.cap);
    return (ok[0] || mine.sort((a, b) => a.start - b.start || b.cap - a.cap)[0]).id;
  }
  const stoneRow = (s, small, mark = '') => `${stoneImg(s.id)}<span>${s.name}${mark}<small>${small}</small></span>`;

  const LEVEL = { sakai: 0.9, echizen: 1.05, seki: 1.15, sanjo: 1.25, tokyo: 1.4 };
  async function sharpenJob() {
    const t = map.t, fits = (k, s) => k.fit.includes(s.id) || k.fit.includes(s.tier);
    const kind = pick(D.repairs.filter(k => D.stones.some(s => hasStone(s.id) && fits(k, s))));
    const knife = kind.knife || pick(['santoku', 'gyuto', 'nakiri', 'petty', 'deba', 'bunka']);
    await say(kind.line, 'Customer');
    // Feel first: the chips stay in the same places on the stone.
    const nicks = []; while (nicks.length < (kind.chips || 0)) { const n = 1 + Math.floor(Math.random() * 18); if (nicks.every(x => Math.abs(x - n) > 2)) nicks.push(n); }
    if (nicks.length) await craft('feel', 'Check the edge', { img: await A.bigKnife(knife), nicks });
    const known = (Craft.found || []).slice(), rank = rankOf().n;
    await say('What do you start with?', '', true);
    const id = await choose(D.stones.filter(s => hasStone(s.id) && s.id !== 'truing').map(s => ({ value: s.id, html: stoneRow(s, s.tier === 'tool' ? 'Tool' : `${level(s.tier).name}: ${level(s.tier).stage.toLowerCase()}`) })), { wide: true, back: 'Not now', hint: 'Tap to pick one', confirm: k => `Use the ${stoneOf(k).name.toLowerCase()}` });
    if (id === null) return false;
    const right = fits(kind, stoneOf(id));
    await say(right ? kind.why : `That is not the right one for this. ${kind.why}`);
    let pct;
    if (id === 'eraser') { D.knives[`x-job-${knife}`] = { art: [knife, ''], m: {}, at: [], price: 0 }; pct = await craft('rub', kind.rust ? 'Rub away the rust' : 'Rub the blade clean', { img: await A.bigKnife(`x-job-${knife}`) }); }
    else if (id === 'strop') pct = await strokes(LEVEL[map.town] || 1.1, 'strop', knife);
    else pct = await strokes(LEVEL[map.town] || 1.1, id, knife, nicks.length ? { nicks, known } : {});
    G.stats.jobs++;
    const q = G.quest[map.town]; if (q) q.jobs = (q.jobs || 0) + 1;
    if (pct >= 0.9) G.stats.perfect++;
    track('job', { pct });
    const pay = Math.round((120 + 480 * pct) * t.pay * (right ? kind.pay : 0.5) / 10) * 10;
    earn(pay);
    await say(!right ? `Hmm. It is a little better. You earn ${yen(pay)}.` : pct >= 0.9 ? `Perfect! You earn ${yen(pay)}.` : pct >= 0.6 ? `Much better, thank you. You earn ${yen(pay)}.` : `Well, it is a bit better. You earn ${yen(pay)}.`, 'Customer');
    if (right && pct >= 0.9) await luck(0.05, 'The customer comes back with an old box. “This belongs with someone like you.”');
    await ranked(rank);
    await checkGoals();
    return true;
  }

  async function sharpenOwn() {
    for (;;) {
      await say(`Your finest stone takes an edge to ${cap()}%. Which knife?`, '', true);
      const id = await choose(knifeIds().map(k => ({ value: k, off: G.knives[k] >= cap(), html: `${knifeImg(k)}<span>${nameTag(k)}</span>${sharpBar(G.knives[k])}` })), { wide: true, back: 'Done', confirm: k => `Sharpen ${escapeHtml(knifeName(k))}` });
      if (!id) return;
      for (;;) {
        const edge = G.knives[id], best = bestStone(edge);
        await say(`${knifeName(id)} is ${Math.round(edge)}% sharp. Which stone?`, '', true);
        const mine = D.stones.filter(s => s.cap && hasStone(s.id)).sort((a, b) => (b.id === best) - (a.id === best));
        const pickId = await choose(mine.map(s => ({ value: s.id, off: s.cap <= edge, html: `${stoneRow(s, s.cap <= edge ? 'Too rough for this edge now' : edge < s.start ? `Helps little: the knife needs ${s.start}% first` : `Up to ${s.cap}%`, s.id === best ? ' <b class="g-best-tag">Best now</b>' : '')}` })), { wide: true, back: 'Back', hint: 'Tap a stone to pick it', confirm: k => `Use the ${stoneOf(k).name.toLowerCase()}` });
        if (pickId === null) break;
        const s = stoneOf(pickId), rank = rankOf().n, pct = await strokes(0.95, pickId, id);
        const now = Math.round(Math.max(edge, edge < s.start ? Math.min(s.cap, edge + 4 + 10 * pct) : s.cap * (0.8 + 0.2 * pct)));
        G.knives[id] = now;
        G.stats.hones = (G.stats.hones || 0) + 1;
        track('hone', {});
        const strop = hasStone('strop') && s.cap >= 70;
        if (strop) G.keen[id] = 6;
        await say(`${knifeName(id)} is now ${now}% sharp.${strop ? ' Thanks to the strop, the next six cuts take only half as much off the edge.' : ''}`);
        await ranked(rank);
        if (now >= cap() * 0.97 || bestStone(now) === pickId) break;
      }
      if (knifeIds().every(k => G.knives[k] >= cap())) return;
    }
  }

  async function bench() {
    if (!G.flags.routine) await routine();
    const a = await ask(`The whetstone bench. Your rank: ${rankOf().name}.`, '', ['Sharpen for a customer', 'Sharpen my knives', 'Look at my whetstones', 'How to sharpen'], 'Leave');
    if (a === 0) { while (await sharpenJob()) { if (await ask('Another customer is waiting. Keep going?', '', ['Next knife'], 'Stop here') === null) break; } }
    if (a === 1) await sharpenOwn();
    if (a === 2) { el('g-say').hidden = true; await stoneWindow(); }
    if (a === 3) await routine();
  }

  /* All stones by level, with the words of the Codex. In the shop you can buy. */
  async function stoneWindow(shop = null) {
    let keep = 0;
    for (;;) {
      const count = D.stones.filter(s => hasStone(s.id)).length;
      const row = s => {
        const own = hasStone(s.id), lock = s.gift ? 'Nobody can buy this one' : japanSeals() < s.from ? `Needs ${s.from} seal${s.from > 1 ? 's' : ''}` : '';
        const inner = `${stoneRow(s, `${s.text}${s.cap ? ` Up to ${s.cap}%.` : ''}${!own && lock ? ` ${lock}.` : ''}`)}<em>${own ? '✓' : s.gift ? '' : yen(s.price)}</em>`;
        return shop && !own && !lock ? `<li><button type="button" class="g-row" data-v="buy:${s.id}">${inner}</button></li>` : `<li class="${own ? 'on' : 'todo'}">${inner}</li>`;
      };
      const wait = panelChoice(`<h3>Whetstones</h3><div class="g-sum"><b>Yours</b><em>${count} of ${D.stones.length}</em>${fill(count, D.stones.length)}</div>${shop ? `<p>You have ${yen(G.yen)}. Tap a stone to buy it.</p>` : ''}
        ${state.stones.map(l => `<h4>${l.name} <span lang="ja">${l.kanji}</span></h4><p class="g-lvl">${l.role}, ${l.grit}. ${l.soak}.</p><ul class="g-list">${D.stones.filter(s => s.tier === l.id).map(row).join('')}</ul><div class="g-menu"><button type="button" data-v="read:${l.id}">${state.readStones.has(l.id) ? '✓ You have read this page: the angle is easier' : 'Read the Codex page: makes the angle easier to hold'}</button></div>`).join('')}
        <h4>Tools</h4><ul class="g-list">${D.stones.filter(s => s.tier === 'tool').map(row).join('')}</ul>`, 'Back');
      document.querySelector('#g-panel .g-body').scrollTop = keep;
      const v = await wait;
      keep = panelTop;
      if (!v) return;
      const [what, id] = v.split(':');
      if (what === 'read') { openStoneModal(id); await modalClosed(); continue; }
      const s = D.stones.find(x => String(x.id) === id);
      if (G.yen < s.price) { await say(`That one is ${yen(s.price)}. Come back when you have earned it.`, shop.name); el('g-say').hidden = true; continue; }
      if (await panelChoice(`<h3>${s.name}</h3><div class="g-find">${stoneImg(s.id).replace('g-stone', 'g-stone big')}</div><p>${s.text}</p>${level(s.tier) ? `<p>${level(s.tier).purpose}</p>` : ''}<div class="g-menu"><button type="button" class="g-main" data-v="ok">Buy it for ${yen(s.price)}</button></div>`, 'Not now') !== 'ok') continue;
      G.yen -= s.price; G.stones.push(s.id); hud(); GameMusic.sound('find'); save();
    }
  }

  /* ---------- Cutting ---------- */
  /* Pick a knife for one food and make the cut. Returns { pts, m } or null. */
  async function cut(tag, food, speed = 1, back = null) {
    const ids = knifeIds();
    const id = await choose(ids.map(k => ({ value: k, html: `${knifeImg(k)}<span>${nameTag(k)}</span>${sharpBar(G.knives[k])}` })), { wide: true, back, confirm: k => `Cut with ${escapeHtml(knifeName(k))}` });
    if (!id) return null;
    const done = await slicing(knifeName(id), { kind: food.icon, speed, easy: powerOf(id).zone / D.rarity[0].zone * (G.fed > 0 ? 1.18 : 1), tier: tierOf(id) });
    if (!done) return cut(tag, food, speed, back);
    const m = D.knives[id].m[tag] || 0, sharp = G.knives[id], rare = powerOf(id), known = studied(id) ? 3 : 0;
    const { q, perfect } = done;
    G.knives[id] = Math.max(5, sharp - rare.wear * (G.keen[id] > 0 ? 0.5 : 1) - (m === 0 ? 8 : 0));
    if (G.keen[id] > 0) G.keen[id]--;
    if (m === 3) G.stats.match++;
    track('cut', { tag, id: D.base(id), m });
    const pts = Math.round([9, 40, 58, 72][m] * (0.5 + sharp / 200) + q * 30) + (m ? rare.points + known : 0) + (perfect === 3 ? 5 : 0) + (m && G.fed > 0 ? 4 : 0);
    if (G.fed > 0) { G.fed--; hud(); }
    if (scene && m && tierOf(id)) scene.spark = { from: performance.now(), tier: tierOf(id) };
    return { pts, m, id, sharp, perfect };
  }
  const verdict = ({ m, sharp, id, perfect }) => (perfect === 3 ? 'Three perfect cuts: +5! ' : '') + (m === 3 ? 'A perfect match! It glides through.' : m === 2 ? 'A good choice. Clean work.' : m === 1 ? 'It works, but another knife would suit this better.' : `${tierOf(id) === 3 ? '' : 'A '}${knifeName(id)} is the wrong knife for this.`)
    + (m && powerOf(id).points ? ` ${D.knives[id].made ? 'Your own work' : `${D.rarity[tierOf(id)].name} boost`}: +${powerOf(id).points}!` : '')
    + (sharp < 35 ? ' The edge is very dull!' : '');
  const newFood = tag => { const [name, icon] = pick(D.foods[tag]); return { tag, name, icon }; };

  async function shift() {
    const t = map.t;
    await say('Apron on! Four orders are coming in.', 'Head cook');
    let total = 0, points = 0;
    for (let i = 1; i <= 4; i++) {
      const f = newFood(pick(t.foods));
      scene = { kind: 'order', food: f.icon };
      await say(`Order ${i} of 4: ${f.name}. Which knife?`, 'Head cook', true);
      const r = await cut(f.tag, f, 1 + t.pay * 0.1);
      const pay = Math.round(2.6 * r.pts * t.pay / 10) * 10;
      total += pay; points += r.pts;
      await say(`${verdict(r)} +${yen(pay)}`, '');
    }
    scene = null;
    G.stats.shifts++;
    track('shift', { points });
    const q = G.quest[map.town]; if (q) q.shifts = (q.shifts || 0) + 1;
    earn(total);
    await say(`Good shift! ${points} points. You take home ${yen(total)}. Your knives could use the stones now.`, 'Head cook');
    if (points >= 270) await luck(0.07, 'The head cook opens a dusty drawer. “Nobody here can use this one. You can.”');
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
    track('grass', {});
    const pay = Math.round((80 + 2.4 * r.pts) * t.pay / 10) * 10;
    earn(pay);
    await say(`${verdict(r)} The traveller gives you ${yen(pay)}.`);
    scene = null;
    if (r.m >= 2) await luck(0.05, 'The traveller opens a worn bag. “I found this far from here. Please take it.”');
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
    if (win) { G.stats.duels++; track('duel', { margin: mine - foe }); await luck(0.07, 'The judges whisper, and one of them brings out a long wooden box.'); }
    return win;
  }

  /* ---------- Town quests ---------- */
  function needs(town) {
    const n = D.towns[town].need, q = G.quest[town] || {};
    const list = [];
    if (n.jobs) list.push({ text: `Sharpening jobs ${Math.min(q.jobs || 0, n.jobs)}/${n.jobs}`, done: (q.jobs || 0) >= n.jobs });
    if (n.shifts) list.push({ text: `Kitchen shifts ${Math.min(q.shifts || 0, n.shifts)}/${n.shifts}`, done: (q.shifts || 0) >= n.shifts });
    list.push({ text: `Own a ${n.own.map(knifeName).join(' or ')}`, done: n.own.some(owns) });
    if (!G.seals.includes(town)) list.push({ text: D.trouble[town].need, done: G.tale.t[town] === -1 });
    return list;
  }

  function goal() {
    const box = el('g-goal');
    marks();
    if (!G) { box.textContent = ''; el('g-today').innerHTML = ''; return; }
    const pin = D.quests.find(x => x.id === G.pin && active(x));
    const t = D.towns[map.town], q = G.quest[map.town] || {};
    let text;
    if (pin) text = ready(pin) ? `${pin.name}: go back to ${giver(pin)}${pin.town === map.town ? '' : ` in ${D.towns[pin.town].name}`}.` : `${pin.name}: ${goalText(pin)}`;
    else if (storyGoal() && (q.won || G.tale.t[map.town] >= 0)) text = `${storyGoal()}.`;
    else if (!q.on) text = `Find ${t.master[0]} in the workshop (hammer sign).`;
    else if (!q.won) { const n = needs(map.town); text = n.every(x => x.done) ? `Challenge ${t.rival[0]} to a duel outside.` : n.map(x => `${x.done ? '✓ ' : ''}${x.text}`).join('  ·  '); }
    else if (!G.seals.includes(map.town)) text = `Tell ${t.master[0]} that you won.`;
    else if (map.town === 'tokyo' && !G.flags.champion) text = 'Enter the Grand Knife Festival with Arata.';
    else { const next = D.japan.find(x => !G.seals.includes(x)); const r = D.restore[G.tale.knife]; text = next ? `Take the train from the station to ${D.towns[next].name}.` : r ? `Take the broken knife to ${r.by} in ${D.towns[r.town].name}.` : G.flags.champion ? 'Free play: collect every knife and stamp.' : 'Go to Arata in Tokyo for the Grand Knife Festival.'; }
    const n = D.quests.filter(active).length;
    el('g-today').innerHTML = P.daily();
    box.innerHTML = `<span><b>Goal</b> ${escapeHtml(text)}</span><em>Quests${n ? ` ${n}` : ''}</em>`;
  }

  /* On a computer: when the goal is long or the window is low, leave out whole
     lines of today's list, never half a line. */
  let fitKey = '';
  function fitDeck() {
    const list = el('g-today'), deck = list.parentElement, last = deck.lastElementChild;
    if (!list.offsetParent && !list.dataset.fit) return;
    const key = [deck.clientWidth, deck.clientHeight, el('g-goal').offsetHeight, list.textContent].join();
    if (key === fitKey) return;
    fitKey = key;
    for (const how of ['', 'short', 'none']) {
      list.dataset.fit = how;
      if (last.getBoundingClientRect().bottom <= deck.getBoundingClientRect().bottom - 8) break;
    }
  }

  async function master(p) {
    const town = map.town, t = map.t, q = G.quest[town] ||= {};
    if (await parcel(p)) return;
    if (q.on && await storyTalk('master')) return;
    if (!q.on) {
      if (town === 'sakai' && !owns('petty')) {
        await say(`So you are ${G.name}. You want to be a chef who truly knows knives?`, p.name);
        await say('Then start small. This petty was my first knife. Look after it.', p.name);
        G.knives.petty = 60;
        await say('You receive a Petty! It goes into your cloth wrap, which holds three knives.');
        await say('The bench with the stones is up to the right. Sharpen there for customers, or for yourself.', p.name);
      } else await say(`Welcome to ${t.name}${t.kanji ? ` (${t.kanji})` : ''}. ${t.about}`, p.name);
      await say(t.task, p.name);
      q.on = true;
      await lines(D.trouble[town].start); G.tale.t[town] = 0;
      el('g-say').hidden = true;
      await taskCard(town);
      return;
    }
    if (!q.won) {
      const open = needs(town).filter(x => !x.done);
      await say(open.length ? 'You still have work to do. Here is your list.' : `You are ready. ${t.rival[0]} is waiting outside.`, p.name);
      if (open.length) { el('g-say').hidden = true; await taskCard(town); }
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
    if (await favours(p)) return;
    if (town === 'tokyo' && !G.flags.champion) return festival(p);
    await say(pick(['Keep your stones flat and your mind calm.', 'A knife is only as good as the hand that cares for it.', 'Wipe the blade, thank the blade, put it away.']), p.name);
  }

  async function festival(p) {
    const a = await ask('The Grand Knife Festival: three duels in a row, and no stones in between. Are your knives ready?', p.name, ['Enter the festival'], 'Not yet');
    if (a === null) return;
    const foes = [[G.tale.t.tokyo === -1 ? 'Daichi' : 'Ren', 61], ['Sumire', 65], ['Champion Kiyomi', 69]];
    for (let i = 0; i < 3; i++) {
      const [name, level] = foes[i];
      const look = i === 0 ? (name === 'Daichi' ? D.towns.seki : D.towns.sakai).rival[1] : i === 1 ? D.towns.tokyo.rival[1] : KIYOMI;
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
    if (await parcel(p)) return;
    if (await storyTalk('rival')) return;
    if (q.won) {
      if (await favours(p)) return;
      const again = await ask('Want a rematch? The winner gets a small prize.', p.name, ['Duel again', 'Play a minigame'], 'No thanks');
      if (again === null) return;
      if (again === 1) { el('g-say').hidden = true; await challenges(town); return; }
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

  /* ---------- Quests ----------
     G.q holds one number per quest: how far you are, or -1 when it is done. */
  const keyOf = p => p.role === 'folk' ? `f${p.i}` : p.role === 'guest' ? 'ren' : p.role === 'kitchen' ? 'cook' : p.role;
  const whoIs = (town, key) => key === 'cook' ? 'the head cook' : key === 'curator' ? `the curator of the ${D.halls[town].name}` : key === 'host' ? `the cook of the ${D.eat[town].name}` : /^f\d/.test(key) ? D.people[town][key[1]][0] : D.towns[town][key][0];
  const giver = q => whoIs(q.town, q.by);
  const isDone = q => G.q[q.id] === -1;
  const active = q => G.q[q.id] >= 0;
  const before = q => q.i === 0 || G.q[`${q.town}-${q.by}-${q.i - 1}`] === -1;
  // Masters, rivals and the later quests wait until you have the town's seal.
  const needsSeal = q => q.by === 'master' || q.by === 'rival' || q.i >= (q.by === 'cook' ? 1 : 2);
  const offered = q => !(q.id in G.q) && before(q) && canGo(q.town) && (!needsSeal(q) || G.seals.includes(q.town)) && (q.type !== 'bring' || canGo(q.args[0]));
  const onTheSpot = q => q.type === 'dish' || q.type === 'quiz';
  const target = q => q.type === 'sharp' ? q.args[1] : ['cut', 'use'].includes(q.type) ? q.args[1] : typeof q.args[0] === 'number' && !['score', 'margin'].includes(q.type) ? q.args[0] : 1;
  function reached(q) {
    if (q.type === 'own') return q.args[0].some(owns) ? 1 : 0;
    if (q.type === 'sights') return Math.min(P.seenIn(q.town), q.args[0]);
    if (q.type === 'cat') return G.cats.includes(q.town) ? 1 : 0;
    if (q.type === 'catch') return G.q[q.id] > 0 ? 1 : 0;
    if (q.type === 'sharp') return q.args[0] === 'any' ? Math.max(...Object.values(G.knives)) : Math.max(0, ...knifeIds().filter(k => D.base(k) === q.args[0]).map(k => G.knives[k]));
    return Math.min(G.q[q.id] || 0, target(q));
  }
  const ready = q => active(q) && !onTheSpot(q) && q.type !== 'bring' && reached(q) >= target(q);
  function goalText(q) {
    const [a, b, c] = q.args, here = `in ${D.towns[q.town].name}`, n = active(q) ? ` (${reached(q)}/${target(q)})` : '';
    return { jobs: () => `Finish ${a} sharpening jobs ${here}${n}`, shifts: () => `Work ${a} kitchen shifts ${here}${n}`, grass: () => `Cook for ${a} travellers in the grass ${here}${n}`,
      duel: () => `Win ${a} duels against ${D.towns[q.town].rival[0]}${n}`, perfect: () => `Get ${a} perfect sharpenings${n}`, hone: () => `Sharpen your own knives ${a} times${n}`,
      score: () => `Score ${a} points in one shift ${here}`, margin: () => `Beat ${D.towns[q.town].rival[0]} by ${a} points or more`,
      cut: () => `Cut ${TAGS[a]} ${b} times with a good knife for it${n}`, use: () => `Use a ${knifeName(a)} on food it is good for, ${b} times${n}`,
      own: () => `Own a ${a.map(knifeName).join(' or ')}`, sharp: () => `Have ${a === 'any' ? 'any knife' : `a ${knifeName(a)}`} at ${b}% or more`,
      dish: () => `Cut ${TAGS[a]} for ${giver(q)} and get ${b} points`, quiz: () => `Answer ${giver(q)}’s question`,
      fish: () => `Catch ${a} fish ${here}${n}`, catch: () => `Catch a ${D.fish[a].name.toLowerCase()} ${here}`, round: () => `Sharpen knives at ${a} front doors ${here}${n}. Look for the knife sign`, rust: () => `Buy ${a === 1 ? 'an old knife' : `${a} old knives`} at a stall ${here} and make ${a === 1 ? 'it' : 'them'} like new${n}`,
      sights: () => `Find ${a} sights ${here}${n}`, cat: () => `Find the cat of ${D.towns[q.town].name}`, meal: () => `Eat ${D.eat[q.town].dish.toLowerCase()} at the ${D.eat[q.town].name}`,
      bring: () => `Take the ${c} to ${whoIs(a, b)} in ${D.towns[a].name}`, lost: () => `${G.q[q.id] ? 'Bring back' : 'Find'} the ${a} ${G.q[q.id] ? '' : `in the tall grass ${here}`}`.trim() }[q.type]();
  }

  let noteTimer = null;
  function note(text, ms = 3600) {
    const box = el('g-note');
    box.textContent = text; box.hidden = false;
    clearTimeout(noteTimer); noteTimer = setTimeout(() => { box.hidden = true; }, ms);
  }

  /* Something happened: count it for the quests that want it. */
  function track(what, d) {
    for (const q of D.quests) {
      if (!active(q) || ready(q)) continue;
      const [a, b] = q.args, here = q.town === map.town;
      const hit = { jobs: what === 'job' && here, perfect: what === 'job' && d.pct >= 0.9, hone: what === 'hone', shifts: what === 'shift' && here, grass: what === 'grass' && here,
        score: what === 'shift' && here && d.points >= a, duel: what === 'duel' && here, margin: what === 'duel' && here && d.margin >= a, 
        fish: what === 'fish' && here, catch: what === 'fish' && d.id === a, round: what === 'round' && here, rust: what === 'rust' && here, meal: what === 'meal' && here, cut: what === 'cut' && d.tag === a && d.m >= 2, use: what === 'cut' && d.id === a && d.m >= 2 }[q.type];
      if (!hit) continue;
      G.q[q.id]++;
      if (ready(q)) note(`Quest ready: ${q.name}`);
    }
  }

  let searched = 0;
  function searchGrass() {
    if (stepNow()?.at === 'grass') {
      if (++searched < 12 && (searched < 4 || Math.random() > 0.2)) return false;
      searched = 0; script(() => storyTalk('grass')); return true;
    }
    const q = D.quests.find(x => x.type === 'lost' && x.town === map.town && G.q[x.id] === 0);
    if (!q || (++searched < 14 && (searched < 4 || Math.random() > 0.18))) return false;
    searched = 0;
    G.q[q.id] = 1;
    script(() => say(`Something is hidden in the grass. You found the ${q.args[0]}! Take it back to ${giver(q)}.`));
    return true;
  }

  async function finish(q) {
    G.q[q.id] = -1;
    if (G.pin === q.id) G.pin = '';
    earn(q.yen);
    await say(`Quest done: ${q.name}! You receive ${yen(q.yen)}.`);
  }

  /* Hand over anything you carry for this person. */
  async function parcel(p) {
    const q = D.quests.find(x => x.type === 'bring' && active(x) && x.args[0] === map.town && x.args[1] === keyOf(p));
    if (!q) return false;
    await say(`You hand over the ${q.args[2]} from ${giver(q)}.`);
    await say(q.thanks, p.name);
    await finish(q);
    return true;
  }

  /* Cook or answer right there. */
  async function attempt(q, p) {
    if (q.type === 'quiz') {
      const [text, answers] = q.args, order = answers.map((label, value) => ({ label, value })).sort(() => Math.random() - 0.5);
      await say(text, p.name, true);
      const a = await choose(order, { back: 'I’ll think about it' });
      if (a === null) return;
      if (a !== 0) { await say('Hmm, I don’t think so. Ask around and try again!', p.name); return; }
    } else {
      const [tag, want] = q.args, f = newFood(tag);
      scene = { kind: 'order', food: f.icon, look: p.look };
      await say(`${f.name}. You need ${want} points. Which knife?`, p.name, true);
      const r = await cut(tag, f, 1, 'Not now');
      if (!r) { scene = null; return; }
      await say(`${verdict(r)} ${r.pts} points.`);
      scene = null;
      if (r.pts < want) { await say('Almost! A sharper knife, or a better one for this, would help.', p.name); await tip([tag], p.name); return; }
    }
    await say(q.thanks, p.name);
    await finish(q);
  }

  /* This person's own quests. Returns true when the talk was about one. */
  async function favours(p) {
    const list = D.quests.filter(q => q.town === map.town && q.by === keyOf(p)), now = list.find(active);
    if (now) {
      if (ready(now)) { await say(now.thanks, p.name); await finish(now); return true; }
      if (onTheSpot(now)) {
        if (await ask(now.ask, p.name, [now.type === 'quiz' ? 'Answer' : 'Cut it now'], 'Later') === null) return p.role === 'folk' && p.i < 2;
        await attempt(now, p);
        return true;
      }
      if (p.role !== 'folk' || p.i === 2 && !G.flags.rod || p.i === 3) return false;      // they have other things to offer
      await say(`How is it going? ${goalText(now)}.`, p.name);
      return true;
    }
    const q = list.find(offered);
    if (!q) return false;
    if (await ask(q.ask, p.name, [{ quiz: 'Answer', dish: 'Cut it now' }[q.type] || 'I’ll do it'], 'Not now') === null) return p.role === 'folk' && p.i < 2;
    G.q[q.id] = 0;
    if ((q.type === 'fish' || q.type === 'catch') && !G.flags.rod) await P.rod(p);
    if (onTheSpot(q)) { await attempt(q, p); return true; }
    if (ready(q)) { await say(q.thanks, p.name); await finish(q); return true; }
    el('g-say').hidden = true;
    await questCard(q);
    return p.role !== 'kitchen' && p.role !== 'host' && !(p.role === 'folk' && p.i === 3);      // these go on with their work
  }

  /* ! has a quest for you, ? is waiting for something you can do now. */
  function marks() {
    if (!map) return;
    map.people.forEach(p => {
      p.mark = '';
      if (!G) return;
      const key = keyOf(p), list = D.quests.filter(q => q.town === map.town && q.by === key), town = G.quest[map.town] || {}, sealed = G.seals.includes(map.town);
      const now = list.find(active);
      if (D.quests.some(q => q.type === 'bring' && active(q) && q.args[0] === map.town && q.args[1] === key) || (now && (ready(now) || onTheSpot(now)))) p.mark = '?';
      else if (!now && list.some(offered)) p.mark = '!';
      if (key === 'master' && !town.on) p.mark = '!';
      if (key === 'master' && town.won && !sealed) p.mark = '?';
      if (key === 'rival' && town.on && !town.won && needs(map.town).every(x => x.done)) p.mark = '!';
      if (storyWaits(key)) p.mark = 's';
    });
  }
  function drawMark(x, y, mark) {
    ctx.fillStyle = '#2b2430'; ctx.fillRect(x + 3, y, 9, 11);
    ctx.fillStyle = { '!': '#f8c860', s: '#ff8a78' }[mark] || '#a8e0a0'; ctx.fillRect(x + 4, y + 1, 7, 9);
    ctx.fillStyle = '#2b2430';
    (mark !== '?' ? [[7, 2, 1, 4], [7, 7, 1, 2]] : [[6, 2, 3, 1], [8, 3, 1, 2], [7, 5, 1, 1], [7, 7, 1, 2]]).forEach(([a, b, w, h]) => ctx.fillRect(x + a, y + b, w, h));
  }

  /* Three quests of the day. Progress counts from the first look that day. */
  function today() {
    const d = todayKey();
    if (G.day.d !== d) G.day = { d, base: { ...G.stats }, got: [] };
    let n = [...d].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
    const pool = D.daily.slice(), list = [];
    const pay = Math.max(1, ...G.seals.map(t => D.towns[t].pay));
    while (list.length < 3) {
      n = (n * 1103515245 + 12345) >>> 0;
      const [stat, goal, text] = pool.splice((n >>> 8) % pool.length, 1)[0];
      list.push({ stat, goal, text, yen: Math.round(400 * pay / 50) * 50, now: Math.min(goal, Math.max(0, (G.stats[stat] || 0) - (G.day.base[stat] || 0))), done: G.day.got.includes(stat) });
    }
    return list;
  }
  const goalDue = () => D.long.some(q => G.q[q.id] !== -1 && q.now(G) >= q.goal) || today().some(d => !d.done && d.now >= d.goal);

  /* The story as quests: a seal or stamp from each town, then the festival. */
  const story = id => id === 'festival'
    ? { name: 'The Grand Knife Festival', done: !!G.flags.champion, open: G.seals.includes('tokyo'), text: 'Win three duels in a row. Ask Arata in Tokyo', lock: 'After the seal of Tokyo' }
    : (() => { const t = D.towns[id], q = G.quest[id] || {};
      return { name: `The ${t.west ? 'Stamp' : 'Seal'} of ${t.name}`, done: G.seals.includes(id), open: canGo(id), lock: t.west ? 'After the seal of Seki' : 'After the seal before this one',
        text: !q.on ? `Meet ${t.master[0]} in the workshop` : q.won ? `Tell ${t.master[0]} that you won` : needs(id).every(x => x.done) ? `Beat ${t.rival[0]} in a duel` : needs(id).filter(x => !x.done).map(x => x.text).join(', ') }; })();
  const STORY = [...D.japan, 'festival', ...D.west];
  const questsAll = () => D.quests.length + D.long.length + STORY.length;
  const questsDone = () => D.quests.filter(isDone).length + D.long.filter(q => G.q[q.id] === -1).length + STORY.filter(id => story(id).done).length;

  function questRow({ name, text, yen: pay, done, off, part, pin, id }) {
    const inner = `<span>${done ? '✓ ' : ''}${escapeHtml(name)}<small>${escapeHtml(text)}</small>${part !== undefined && !done ? `<i class="g-bar"><u style="width:${Math.round(part * 100)}%"></u></i>` : ''}</span>${pay ? `<em>${yen(pay)}</em>` : ''}`;
    return id ? `<li><button type="button" data-v="${id}" aria-pressed="${!!pin}">${inner}<b>${pin ? 'Shown as goal' : 'Show as goal'}</b></button></li>` : `<li class="${done ? 'on' : off ? 'todo' : ''}">${inner}</li>`;
  }
  const activeRow = q => questRow({ id: q.id, pin: G.pin === q.id, name: q.name, yen: q.yen, part: target(q) > 1 ? reached(q) / target(q) : undefined,
    text: ready(q) ? `Ready! Go back to ${giver(q)} in ${D.towns[q.town].name}` : goalText(q) });
  function townRow(q) {
    const from = `${giver(q)[0].toUpperCase()}${giver(q).slice(1)}`;
    if (isDone(q)) return questRow({ name: q.name, text: from, done: true });
    if (active(q)) return questRow({ name: q.name, text: ready(q) ? `Ready! Go back to ${giver(q)}` : goalText(q), yen: q.yen, part: target(q) > 1 ? reached(q) / target(q) : undefined });
    if (offered(q)) return questRow({ name: q.name, text: `Talk to ${giver(q)}`, yen: q.yen });
    return questRow({ name: q.name, off: true, yen: q.yen, text: `${from}. ${!canGo(q.town) ? `Opens with ${D.towns[q.town].name}` : needsSeal(q) && !G.seals.includes(q.town) ? `After the ${D.towns[q.town].west ? 'stamp' : 'seal'}` : !before(q) ? 'After the quest before this one' : `Opens with ${D.towns[q.args[0]].name}`}` });
  }
  async function questList() {
    let tab = 'now', keep = 0;
    for (;;) {
      const tabs = `<h3>Quests</h3><div class="g-sum"><b>Done</b><em>${questsDone()} of ${questsAll()}</em>${fill(questsDone(), questsAll())}</div><div class="g-tabs">${[['now', 'Now'], ['all', 'All quests']].map(([v, l]) => `<button type="button" data-v="tab:${v}" aria-pressed="${tab === v}">${l}</button>`).join('')}</div>`;
      let html;
      if (tab === 'now') {
        const list = D.quests.filter(active).sort((a, b) => ready(b) - ready(a)), next = STORY.map(story).filter(s => s.open && !s.done);
        const free = D.quests.filter(q => offered(q)), here = free.filter(q => q.town === map.town);
        html = `<h4>Story</h4><ul class="g-list">${next.length ? next.slice(0, 4).map(s => questRow(s)).join('') : '<li class="on"><span>✓ You finished the story!</span></li>'}</ul>
          <h4>Your quests</h4><ul class="g-list g-active">${list.map(activeRow).join('') || '<li><span>None yet. Look for people with a ! above their head.</span></li>'}</ul>
          <h4>Today</h4><ul class="g-list">${today().map(d => questRow({ name: d.text, text: d.done ? 'Done for today' : `${d.now}/${d.goal}`, yen: d.yen, done: d.done, part: d.now / d.goal })).join('')}</ul>
          <h4>New quests</h4><p>${free.length ? `${here.length} here in ${map.t.name}${here.length ? `: talk to ${[...new Set(here.map(giver))].join(', ')}` : ''}. ${free.length - here.length} in other towns.` : 'No new quests right now. Earn the next seal to open more.'}</p>`;
      } else {
        const group = (title, rows, done, open) => `<details${open ? ' open' : ''}><summary>${title}<em>${done}/${rows.length}</em></summary><ul class="g-list">${rows.join('')}</ul></details>`;
        html = [...D.japan, ...D.west].map(id => {
          const t = D.towns[id], list = D.quests.filter(q => q.town === id), s = [story(id), ...(id === 'tokyo' ? [story('festival')] : [])];
          return group(`${t.name}${t.kanji ? ` <span lang="ja">${t.kanji}</span>` : ''}`, [...s.map(x => questRow({ ...x, off: !x.open, text: x.done ? 'Story' : x.open ? x.text : x.lock })), ...list.map(townRow)], list.filter(isDone).length + s.filter(x => x.done).length, id === map.town);
        }).join('') + group('Long quests', D.long.map(q => { const done = G.q[q.id] === -1, n = Math.min(q.goal, q.now(G)); return questRow({ name: q.name, done, yen: q.yen, part: n / q.goal, text: `${q.text}${done ? '' : ` (${n.toLocaleString('en')}/${q.goal.toLocaleString('en')})`}` }); }), D.long.filter(q => G.q[q.id] === -1).length, false);
      }
      const wait = panelChoice(tabs + html, 'Back');
      document.querySelector('#g-panel .g-body').scrollTop = keep; keep = 0;
      const v = await wait;
      if (!v) return;
      if (v.startsWith('tab:')) tab = v.slice(4);
      else { G.pin = G.pin === v ? '' : v; keep = panelTop; }
    }
  }
  function openQuests() { if (!busy && G && !me.moving) script(questList); }

  /* ---------- Story ----------
     G.tale: knife = how far the Broken Knife is (0 to 6), t[town] = the step of
     that town's problem (-1 when solved), ch = your choices, guest = met. */
  const stepNow = () => G ? D.trouble[map.town]?.steps[G.tale.t[map.town]] : undefined;
  const restoreHere = () => { const r = D.restore[G.tale.knife]; return r && r.town === map.town && G.tale.t[map.town] === -1 && G.seals.includes(map.town) ? r : null; };
  const reunionNow = () => map.town === 'tokyo' && G.tale.knife === 6 && G.flags.champion && !G.flags.reunion;
  const guestHere = town => (D.guests[town] && G.tale.t.sakai === -1 && !G.tale.guest[town]) || (town === 'tokyo' && G.tale.t.tokyo >= 0);
  function storyWaits(key) {
    if (key === 'ren') return !!D.guests[map.town] || stepNow()?.at === 'ren';
    if (stepNow()?.at === key) return true;
    return key === 'master' && !!G.quest[map.town]?.on && (G.tale.t[map.town] === undefined || !!restoreHere() || reunionNow());
  }
  function storyGoal() {
    const s = stepNow(), r = restoreHere(), q = G.quest[map.town] || {};
    return s ? s.hint : r ? `Show ${r.by} the broken knife` : reunionNow() ? 'Talk to Arata. Everyone is here' : q.on && G.tale.t[map.town] === undefined ? `Talk to ${map.t.master[0]}` : '';
  }
  const storyPlace = () => G.tale.knife === 0 ? 'Your story' : `The Broken Knife, part ${Math.min(6, G.tale.knife)} of 6`;

  /* A visitor stands a few steps from the station, out of the way. */
  function syncGuest() {
    if (map.room) return;
    map.people = map.people.filter(p => p.role !== 'guest');
    if (!guestHere(map.town)) return;
    if (!map.guestAt) {
      const [dx, dy] = Object.entries(map.doors).find(([, k]) => k === 'station')[0].split(',').map(Number), seen = new Set([`${dx},${dy + 1}`]), queue = [[dx, dy + 1, 0]];
      while (queue.length) {
        const [x, y, n] = queue.shift();
        if (n >= 3 && at(x, y) === '.' && !map.people.some(p => Math.abs(p.at[0] - x) + Math.abs(p.at[1] - y) < 3)) { map.guestAt = [x, y]; break; }
        for (const [a, b] of Object.values(DIRS)) { const k = `${x + a},${y + b}`; if (!seen.has(k) && !blocked(x + a, y + b) && !map.doors[k]) { seen.add(k); queue.push([x + a, y + b, n + 1]); } }
      }
    }
    if (map.guestAt) map.people.push({ at: map.guestAt, look: { ...D.towns.sakai.rival[1], face: map.town === 'seki' ? 'happy' : 'sleepy' }, role: 'guest', i: 0, name: 'Ren' });
  }

  async function lines(list = []) {
    for (const l of list) {
      if (!l.when) { await say(l[1], l[0]); continue; }
      const [k, v] = l.when.split('=');
      if (G.tale.ch[k] === v) await lines(l.say);
    }
  }
  async function storyAsk(a) {
    if (!a) return;
    const v = await choose(a.options.map(([value, label]) => ({ value, label })), { back: null });
    const o = a.options.find(x => x[0] === v);
    G.tale.ch[a.key] = v;
    if (o[3]) earn(o[3]);
    await lines(o[2]);
  }
  async function storyCraft(c, art) {
    if (!c) return;
    if (c.kind === 'dish') {
      const f = newFood(c.food); scene = { kind: 'order', food: f.icon };
      await say(`${f.name}. Which knife?`, 'Head cook', true);
      const r = await cut(c.food, f, 1); await say(verdict(r)); scene = null; return;
    }
    if (c.kind === 'hone') { await strokes(0.9, 3000, art || 'petty', { strop: true }); el('g-say').hidden = true; return; }
    await craft(c.kind, c.label, { img: c.theme === 'fire' || c.theme === 'boat' ? null : await A.bigKnife(art || 'petty'), strikes: c.strikes, theme: c.theme, grit: 3000, speed: 0.9 });
    el('g-say').hidden = true;
  }

  /* Talk, search or use something for the story. True when something happened. */
  async function storyTalk(key) {
    const town = map.town, trouble = D.trouble[town], i = G.tale.t[town], guest = D.guests[town];
    if (key === 'ren' && guest && !G.tale.guest[town]) { await lines(guest.say); await storyAsk(guest.ask); await lines(guest.after); G.tale.guest[town] = 1; syncGuest(); return true; }
    if (i >= 0 && trouble.steps[i].at === key) {
      const s = trouble.steps[i];
      await lines(s.say); await storyAsk(s.ask);
      if (s.craft?.art) D.knives['x-craft'] = { art: s.craft.art, m: {}, at: [], price: 0 };
      await storyCraft(s.craft, s.craft?.art ? 'x-craft' : null);
      await lines(s.after);
      if (i + 1 < trouble.steps.length) { G.tale.t[town] = i + 1; return true; }
      G.tale.t[town] = -1;
      if (town === 'sakai' && !G.tale.knife) G.tale.knife = 1;
      syncGuest();
      const n = Math.round(700 * map.t.pay / 50) * 50; earn(n); GameMusic.sound('win');
      await say(`${trouble.name}: solved! You receive ${yen(n)}. You can read it again in your journal.`);
      return true;
    }
    if (key !== 'master' || !G.quest[town]?.on) return false;
    if (i === undefined) {
      await lines(trouble.start); G.tale.t[town] = 0; el('g-say').hidden = true;
      await panelChoice(`<h3>${trouble.name}</h3>${cards([['journal', 'A new chapter', `${trouble.need}.`], ['walk', 'First step', `${trouble.steps[0].hint}.`]])}<p>People who can help have a red <b class="g-sign red">!</b> above their head.</p>`, '', 'OK');
      return true;
    }
    const r = restoreHere();
    if (r) {
      await lines(r.say); await storyCraft(r.craft, `x-broken${G.tale.knife}`); await lines(r.after);
      G.tale.knife++; el('g-say').hidden = true; GameMusic.sound('find');
      const next = D.restore[G.tale.knife];
      await panelChoice(`<h3>The Broken Knife</h3><div class="g-find">${knifeImg(`x-broken${G.tale.knife}`, 128)}<h3>${r.part}</h3></div>${brokenParts()}<p>${next ? `Next: take it to ${next.by} in ${D.towns[next.town].name}.` : 'The knife is whole again. Win the festival, and then talk to Arata.'}</p>`, '', 'OK');
      return true;
    }
    if (reunionNow()) { await reunion(); return true; }
    return false;
  }
  const brokenParts = () => `<ul class="g-parts">${D.restore.slice(1).map((r, i) => `<li class="${G.tale.knife > i + 1 ? 'on' : ''}"><b>${G.tale.knife > i + 1 ? '✓' : i + 1}</b><span>${r.part}<small>${G.tale.knife > i + 1 ? r.fact : `Ask the master of ${D.towns[r.town].name}`}</small></span></li>`).join('')}</ul>`;

  async function reunion() {
    await lines(D.reunion.say); await storyAsk(D.reunion.ask); await lines(D.reunion.after);
    G.flags.reunion = true;
    G.knives['x-friends'] = 100;      // always fits, like the festival prize
    el('g-say').hidden = true; GameMusic.sound('find');
    await panelChoice(`<h3>${knifeName('x-friends')}</h3><div class="g-find t3">${knifeImg('x-friends', 128)}<h3>${nameTag('x-friends')}</h3><p>${D.knives['x-friends'].story}</p></div>${brokenParts()}`, '', 'Put it in my roll');
    await panelChoice(`<h3>One year later</h3>${epilogue()}<p>Thank you for playing. You can keep travelling, forging and helping people.</p>`, '', 'The end, for now');
  }
  const epilogue = () => cards(D.epilogue.filter(e => !e.when || G.tale.ch[e.when.split('=')[0]] === e.when.split('=')[1]).map(e => [e.icon, e.title, e.text]));

  async function journal() {
    const k = G.tale.knife;
    await panelChoice(`<h3>Journal</h3>
      ${k ? `<div class="g-find">${knifeImg(k > 5 && G.flags.reunion ? 'x-friends' : `x-broken${k}`, 128)}</div><h4>The Broken Knife</h4><p>${k > 5 ? 'Made by five friends, broken by a young cook, and whole again.' : 'An old knife without a maker’s mark. Each master knows a part of it.'}</p>${brokenParts()}` : '<p>Your story starts with Hana in Sakai. She is missing a stone.</p>'}
      <h4>In the towns</h4><ul class="g-parts">${[...D.japan, ...D.west].map(t => { const i = G.tale.t[t], x = D.trouble[t], known = i !== undefined; return `<li class="${i === -1 ? 'on' : ''}"><b>${i === -1 ? '✓' : known ? '!' : '?'}</b><span>${known ? x.name : D.towns[t].name}<small>${i === -1 ? x.done : known ? `${x.steps[i].hint}.` : `Talk to ${D.towns[t].master[0]}`}</small></span></li>`; }).join('')}</ul>
      ${G.flags.reunion ? `<h4>One year later</h4>${epilogue()}` : ''}`, 'Back');
  }

  /* ---------- What a knife can do ---------- */
  const powerOf = id => D.knives[id]?.craft || D.rarity[tierOf(id)];
  /* You have read this knife's page in the Codex. */
  const studied = id => { const b = D.base(id); return b.startsWith('lib-') ? state.libDiscovered.has(b) : state.collected.has(b); };
  const codexPage = id => { const b = D.base(id); return b.startsWith('lib-') ? state.libById[b] : state.byId[b]; };
  function openCodex(id) { const b = D.base(id); if (b.startsWith('lib-')) openLibraryModal(b); else openModal(b); }

  async function knifeWindow(id) {
    for (;;) {
      const d = D.knives[id], r = powerOf(id), page = codexPage(id), m = G.made[id];
      const v = await panelChoice(`<h3>${escapeHtml(knifeName(id))}</h3><div class="g-find t${tierOf(id)}">${knifeImg(id, 128)}<h3>${nameTag(id)}</h3>${d.story ? `<p>${escapeHtml(d.story)}</p>` : ''}</div>
        <ul class="g-list"><li><span>Best for</span><em>${bestFor(id)}</em></li><li><span>Sharpness</span><em>${Math.round(G.knives[id])}%</em></li><li><span>Extra points per cut</span><em>+${r.points + (studied(id) ? 3 : 0)}</em></li><li><span>Sharpness lost per cut</span><em>${r.wear}%</em></li>${m ? `<li><span>Steel</span><em>${escapeHtml(state.steelById[m.steel]?.name || m.steel)}</em></li><li><span>Quality</span><em>${Math.round(m.q * 100)}%</em></li>` : ''}</ul>
        ${page ? `<div class="g-menu"><button type="button" data-v="codex">${studied(id) ? '✓ You have read its Codex page (+3)' : 'Read its Codex page for +3 points per cut'}</button></div>` : ''}`, 'Back');
      if (v !== 'codex') return;
      openCodex(id); await modalClosed();
    }
  }
  const modalClosed = () => new Promise(done => { const t = setInterval(() => { if (!document.querySelector('.modal-back.open')) { clearInterval(t); done(); } }, 200); });

  /* ---------- Forging your own knife ---------- */
  const SHAPES = ['petty', 'santoku', 'nakiri', 'bunka', 'gyuto', 'honesuki', 'sujihiki', 'deba', 'yanagiba', 'kiritsuke'];
  const BASIC = ['shirogami-2', 'aogami-2', 'vg10'];
  const LOOKS = { mono: [['migaki', 'Polished'], ['kurouchi', 'Black forge skin'], ['kurouchi+tsuchime', 'Black and hammered'], ['nashiji', 'Pear skin'], ['mirror', 'Mirror']], sanmai: [['kasumi', 'Misty line'], ['migaki+damascus', 'Damascus waves'], ['kurouchi+damascus', 'Dark waves'], ['migaki+tsuchime', 'Hammered'], ['mirror+damascus', 'Mirror waves']], honyaki: [['honyaki', 'Honyaki line']] };
  const WAYS = { mono: ['One steel', 'Simple and honest', 0], sanmai: ['San mai', 'Hard steel between soft steel. Tougher', 800], honyaki: ['Honyaki', 'One carbon steel, hardened only at the edge. Very hard to get right', 2500] };
  function addMade(id, m) {
    const r = state.steelById?.[m.steel]?.ratings || { edgeRetention: 3, toughness: 3 }, tough = r.toughness + (m.build === 'sanmai' ? 1 : 0);
    D.knives[id] = { base: m.shape, made: true, at: [], price: Math.round(m.cost * (1.2 + 1.6 * m.q) / 50) * 50, m: D.knives[m.shape].m, name: m.name, art: [m.shape, m.look],
      craft: { points: Math.max(1, Math.round(m.q * 11 + (r.edgeRetention - 3) * 1.5 + (m.build === 'honyaki' ? 4 : 0))), wear: Math.max(3, Math.round((7.4 - r.edgeRetention * 0.5 - m.q * 1.4) * 2) / 2), zone: 0.26 + (tough - 2) * 0.014 + m.q * 0.04 },
      story: m.q >= 0.9 ? 'A masterpiece. Genzo would say that the fire was good.' : m.q >= 0.7 ? 'Good, honest work from your own hands.' : 'Not perfect, but it is yours.' };
  }
  async function forge() {
    const m = { build: 'mono' };
    const pickOne = (title, intro, rows) => panelChoice(`<h3>${title}</h3><p>${intro}</p><div class="g-menu g-pick">${rows.join('')}</div>`, 'Stop');
    const btn = (v, img, name, small, em = '', off = false) => `<button type="button" ${off ? 'class="off"' : ''} data-v="${v}">${img}<span>${name}<small>${small}</small></span>${em ? `<em>${em}</em>` : ''}</button>`;
    m.shape = await pickOne('Forge: the shape', 'Which knife do you want to make?', SHAPES.map(s => btn(s, knifeImg(s), escapeHtml(knifeName(s)), `Best for ${bestFor(s)}`)));
    if (!m.shape) return;
    m.build = await pickOne('Forge: the build', 'How is the blade built?', Object.entries(WAYS).map(([v, [n, t, c]]) => btn(v, icon('anvil'), n, t, c ? `+${yen(c)}` : '')));
    if (!m.build) return;
    for (;;) {
      const ok = s => BASIC.includes(s.id) || state.steelsRead.has(s.id), cost = s => 900 + s.ratings.edgeRetention * 300 + (BASIC.includes(s.id) ? 0 : 500);
      const list = state.steels.filter(s => m.build !== 'honyaki' || s.reactive).sort((a, b) => ok(b) - ok(a));
      const v = await pickOne('Forge: the steel', 'Read about a steel in the Steel Codex, and you can forge with it here.', list.map(s => btn(s.id, '', escapeHtml(s.name), ok(s) ? `Edge ${s.ratings.edgeRetention}/5, toughness ${s.ratings.toughness}/5` : 'Tap to read about it in the Codex first', ok(s) ? yen(cost(s)) : '🔒', !ok(s))));
      if (!v) return;
      const s = state.steelById[v];
      if (!ok(s)) { openSteelModal(v); await modalClosed(); continue; }
      m.steel = v; m.cost = cost(s) + WAYS[m.build][2]; break;
    }
    LOOKS[m.build].forEach(([l]) => { D.knives[`x-see-${m.shape}-${l}`] = { art: [m.shape, l], m: {}, at: [], price: 0 }; });
    m.look = await pickOne('Forge: the finish', 'How should it look?', LOOKS[m.build].map(([l, n]) => btn(l, knifeImg(`x-see-${m.shape}-${l}`), n, finishText(l))));
    if (!m.look) return;
    if (G.yen < m.cost) { await say(`The steel costs ${yen(m.cost)}, and you have ${yen(G.yen)}.`); return; }
    if (await panelChoice(`<h3>Ready?</h3><div class="g-find">${knifeImg(`x-see-${m.shape}-${m.look}`, 128)}</div>${cards([['anvil', '1. Hammer', 'Tap the spot when the ring closes.'], ['walk', '2. Heat and quench', 'Keep the colour in the green, then into the water.'], ['stone', '3. Sharpen', 'Raise a burr, count the strokes down, and cut the paper roll.']])}<div class="g-menu"><button type="button" data-v="go">Light the fire for ${yen(m.cost)}</button></div>`, 'Stop') !== 'go') return;
    G.yen -= m.cost; hud();
    const img = await A.bigKnife(`x-see-${m.shape}-${m.look}`);
    const a = await craft('hammer', 'Hammer the blade into shape', { img, strikes: 7 });
    const b = await craft('heat', 'Heat the blade, then quench it', { img, zone: m.build === 'honyaki' ? 0.13 : 0.2 });
    const c = await craft('hone', 'Give it its first edge', { img, grit: 1000, speed: 1, strop: hasStone('strop') });
    m.q = Math.round((a * 0.35 + b * 0.35 + c * 0.3) * 100) / 100;
    G.stats.forged = (G.stats.forged || 0) + 1; if (m.q >= 0.9) G.stats.masterpiece = (G.stats.masterpiece || 0) + 1;
    const id = `m-${Date.now().toString(36)}`, plain = knifeName(m.shape); m.name = `${G.name}’s ${plain}`.slice(0, 24);
    addMade(id, m);
    GameMusic.sound(m.q >= 0.9 ? 'find' : 'win');
    const wait = panelChoice(`<h3>${m.q >= 0.9 ? 'A masterpiece!' : m.q >= 0.7 ? 'Good work!' : 'Your knife is ready'}</h3><div class="g-find">${knifeImg(id, 128)}</div>
      <div class="g-sum"><b>Quality</b><em>${Math.round(m.q * 100)}%</em>${fill(m.q, 1)}</div><ul class="g-list"><li><span>Hammering</span><em>${Math.round(a * 100)}%</em></li><li><span>Heat</span><em>${Math.round(b * 100)}%</em></li><li><span>First edge</span><em>${Math.round(c * 100)}%</em></li><li><span>Extra points per cut</span><em>+${D.knives[id].craft.points}</em></li></ul>
      <label class="g-name">Give it a name<input type="text" id="g-knifename" maxlength="24" autocomplete="off" value="${escapeHtml(m.name)}" /></label>
      <div class="g-menu"><button type="button" data-v="keep">${knifeIds().length < capacity() ? 'Put it in my roll' : 'My roll is full: sell another knife first'}</button><button type="button" data-v="sell">Sell it for ${yen(worth(id))}</button></div>`, '');
    el('g-knifename').addEventListener('input', e => { m.name = e.target.value.trim().slice(0, 24) || plain; });
    let act = await wait;
    D.knives[id].name = m.name;
    while (act === 'keep' && knifeIds().length >= capacity()) {
      const out = await panelChoice(`<h3>Sell which knife?</h3><div class="g-menu g-pick">${knifeIds().filter(canSell).map(k => btn(k, knifeImg(k), nameTag(k), `Best for ${bestFor(k)}`, yen(worth(k)))).join('')}</div>`, 'Sell the new one');
      if (out) sell(out); else act = 'sell';
    }
    if (act === 'sell') { G.yen += worth(id); hud(); await say(`You sell ${m.name} for ${yen(worth(id))}.`); delete D.knives[id]; return; }
    G.made[id] = m; G.knives[id] = Math.round(cap() * (0.85 + 0.15 * c));
    await say(`${m.name} is in your roll. Nobody else in the world has one like it.`);
  }
  const finishText = l => l.split('+').map(f => FINISHES.find(x => x.id === f)?.name).filter(Boolean).join(' and ');

  /* ---------- Town map ---------- */
  let goNext = null;      // what to do when the window is closed
  const townMapWindow = () => P.mapWindow();
  /* Walk from the map to a place, also out of a room. */
  function walkTo(x, y) { goNext = () => { const go = () => { goTo(x, y); hurry = true; rush = true; }; if (map.room) passage(() => { atDoor(map.town, map.room); stepIn(); save(); }).then(go); else go(); }; }

  /* ---------- Challenge a friend: the score travels in a link ---------- */
  async function share(g, score) {
    const url = `${location.origin}${location.pathname}?beat=${g}.${score}.${encodeURIComponent(G.name)}`, text = `I scored ${score} in ${GAMES[g].name} in The Knife Codex. Can you beat me?`;
    try { if (navigator.share && touch.matches) await navigator.share({ title: 'The Knife Codex', text, url }); else { await navigator.clipboard.writeText(`${text} ${url}`); note('The link is copied. Send it to a friend!', 5000); } }
    catch (e) { if (e.name !== 'AbortError') await panelChoice(`<h3>Challenge a friend</h3><p>Copy this link and send it:</p><p class="g-link">${escapeHtml(url)}</p>`, 'Back'); }
  }
  try {
    const q = new URLSearchParams(location.search).get('beat');
    if (q) { localStorage.setItem('kj-beat', q); history.replaceState(null, '', location.pathname + location.hash); }
  } catch (e) { /* no storage: the link just opens the app */ }
  function friendCall() {
    if (!G || busy || trans || !looping) return;
    let q = null; try { q = localStorage.getItem('kj-beat'); localStorage.removeItem('kj-beat'); } catch (e) { return; }
    const [g, s, ...rest] = (q || '').split('.'), score = Math.min(999, Math.max(1, parseInt(s, 10) || 0));
    if (!GAMES[g] || !parseInt(s, 10)) return;
    let name = rest.join('.').slice(0, 12) || 'A friend'; try { name = decodeURIComponent(name); } catch (e) { /* as it is */ }
    const foe = { id: 'friend', friend: true, name, look: folkLook(`x${name}`, 0), level: 50, pay: 1, score };
    script(async () => {
      const wait = panelChoice(`<h3>A challenge!</h3><div class="g-vs"><canvas width="16" height="24" data-foe="friend"></canvas><div><p><b>${escapeHtml(name)}</b> scored <b>${score}</b> in ${GAMES[g].name}. Can you beat that?</p></div></div><p>${GAMES[g].text}</p><div class="g-menu"><button type="button" class="g-main" data-v="go">Play</button></div>`, 'Not now');
      paintFoes(foe);
      let go = await wait === 'go' ? g : null;
      while (go) go = await match(go, foe);
    });
  }

  /* ---------- Rare knives ---------- */
  const canSell = id => D.knives[id].price > 0;
  const worth = id => D.knives[id].price / (tierOf(id) ? 4 : 2);
  function sell(id) {
    G.yen += worth(id); delete G.knives[id];
    if (id in G.rare) G.rare[id] = 0;      // still counts as found
    if (G.made[id]) G.made[id].sold = true;
    hud();
  }
  const boostText = tier => { const r = D.rarity[tier]; return `+${r.points} points per cut, stays sharp longer and is easier to keep on the line.`; };

  /* A chance to find a rare knife. It grows each time nothing turns up, and the
     very first one comes soon. */
  async function luck(chance, text) {
    const first = !Object.keys(G.rare).length;
    if (Math.random() > (first ? 0.4 : chance) + G.luck * 0.006) { G.luck++; return; }
    const open = D.bases.filter(id => id === 'petty' || D.knives[id].at.some(canGo)), r = Math.random();
    const tier = r < 0.07 ? 3 : r < 0.3 ? 2 : 1;
    for (const t of [tier, 1, 2, 3]) {
      const ids = open.map(id => `${id}+${t}`).filter(id => !(id in G.knives));
      const fresh = ids.filter(id => !(id in G.rare));
      if (!ids.length) continue;
      G.luck = 0;
      await say(text);
      await gain(pick(fresh.length ? fresh : ids));
      return;
    }
  }

  /* Show a rare knife and make room for it. */
  async function gain(id, bought = false) {
    const d = D.knives[id], name = D.rarity[d.tier].name, plain = D.rarity[0], r = D.rarity[d.tier];
    const html = buttons => `<h3>${d.tier === 3 ? 'A legendary knife!' : d.tier === 2 ? 'A holo knife!' : 'A shiny knife!'}</h3><div class="g-find t${d.tier}">${knifeImg(id, 128)}<h3>${nameTag(id)}</h3>
      <p>${escapeHtml(d.story || `Best for ${bestFor(id)}, like every ${knifeName(d.base).toLowerCase()}. But look at that steel!`)}</p>
      <ul class="g-list"><li><span>Points per cut</span><em>+${r.points}</em></li><li><span>Edge lost per cut</span><em>${r.wear}% <small>(usually ${plain.wear}%)</small></em></li><li><span>Room for error</span><em>+${Math.round((r.zone / plain.zone - 1) * 100)}%</em></li></ul>
      <div class="g-menu">${buttons.map(([v, l]) => `<button type="button" data-v="${v}">${l}</button>`).join('')}</div></div>`;
    for (;;) {
      if (knifeIds().length < capacity()) { await panelChoice(html([['ok', 'Put it in my roll']]), ''); break; }
      const a = await panelChoice(html([['room', 'My roll is full: sell another knife'], ['sell', `Sell this one for ${yen(worth(id))}`]]), '');
      if (a === 'sell') { G.rare[id] = 0; G.yen += worth(id); hud(); await say(`You sell the ${name.toLowerCase()} knife for ${yen(worth(id))}.`); return; }
      const out = await panelChoice(`<h3>Sell which knife?</h3><div class="g-menu g-pick">${knifeIds().filter(canSell).map(k => `<button type="button" data-v="${k}">${knifeImg(k)}<span>${nameTag(k)}</span><em>${yen(worth(k))}</em></button>`).join('')}</div>`, 'Back');
      if (out) sell(out);
    }
    G.rare[id] = 1;
    G.knives[id] = Math.max(70, cap());
    GameMusic.sound('find');
    if (!bought) note(`${knifeName(id)} is in your roll`);
  }

  function rareList() {
    const n = Object.keys(G.rare).length, townOf = id => Object.keys(D.townLegend).find(t => D.townLegend[t] === id);
    return `<h3>Rare knives</h3><div class="g-sum"><b>Found</b><em>${n} of ${D.bases.length * 3}</em>${fill(n, D.bases.length * 3)}</div>
      <h4>Three kinds</h4><ul class="g-list">${[1, 2, 3].map(t => `<li><span><b class="g-stars t${t}">${'★'.repeat(t)}</b> ${D.rarity[t].name}<small>${boostText(t)}</small></span></li>`).join('')}</ul>
      <h4>Where to find them</h4>${cards([['games', 'By luck', 'After a won duel, a good shift, a perfect sharpening or a meal for a traveller.'], ['yen', 'In the shops', 'Every shop has one rare find a day.'], ['quests', 'From the masters', 'Finish every quest in a town to get its legend.']])}
      <h4>Your collection</h4><ul class="g-list">${D.bases.map(id => {
        const got = [1, 2, 3].filter(t => `${id}+${t}` in G.rare), top = got[got.length - 1], town = townOf(id);
        const legend = got.includes(3) ? D.knives[`${id}+3`].name : town ? `Legend: finish every quest in ${D.towns[town].name}` : 'Legend: ???';
        return `<li class="${top ? 'on' : 'todo'}">${top ? knifeImg(`${id}+${top}`) : `<i class="g-dark">${knifeImg(id)}</i>`}<span>${escapeHtml(knifeName(id))}<small>${legend}</small></span><em class="g-pips">${[1, 2, 3].map(t => `<b class="g-stars t${got.includes(t) ? t : 0}" title="${D.rarity[t].name}${got.includes(t) ? ': found' : ''}">★</b>`).join('')}</em></li>`;
      }).join('')}</ul>`;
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
    if (await storyTalk('shop')) return;
    await say('Welcome! Have a look around.', p.name, true);
    for (;;) {
      await say(`What would you like? You have ${yen(G.yen)}.`, p.name, true);
      const rare = findOfDay();
      const a = await choose([...(rare in G.knives ? [] : [{ value: 'f', html: `${knifeImg(rare)}<span>Find of the day<small>${escapeHtml(knifeName(rare))}</small></span><em>${yen(D.knives[rare].price)}</em>` }]), { label: 'Knives', value: 'k' }, { label: 'Rolls and cases', value: 'r' }, { label: 'Whetstones', value: 's' }, { label: 'Sell a knife', value: 'x' }], { back: 'Leave' });
      if (!a) return;
      if (a === 'f') { await buyRare(p, rare); continue; }
      await { k: buyKnife, r: buyRoll, s: buyStone, x: sellKnife }[a](p);
    }
  }

  /* One rare knife a day in every shop. */
  function findOfDay() {
    let n = [...`${todayKey()}${map.town}`].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 11);
    const next = k => { n = (Math.imul(n, 1664525) + 1013904223) >>> 0; return (n >>> 9) % k; };
    const ids = D.bases.filter(id => D.knives[id].at.includes(map.town)), roll = next(100);
    return `${ids[next(ids.length)]}+${roll < 12 ? 3 : roll < 45 ? 2 : 1}`;
  }
  async function buyRare(p, id) {
    const d = D.knives[id];
    if (await ask(`My find of the day: ${knifeName(id)}, ${yen(d.price)}. ${d.story || 'Same knife, but something in this steel is special.'} ${boostText(d.tier)}`, p.name, ['Buy it'], 'No') === null) return;
    if (G.yen < d.price) { await say(`That one costs ${yen(d.price)}. It is here until tomorrow.`, p.name); return; }
    if (knifeIds().length >= capacity()) { await say('Your roll is full! Buy a bigger one first, or sell a knife.', p.name); return; }
    G.yen -= d.price; hud();
    await gain(id, true);
    await checkGoals(); save();
  }

  async function buyKnife(p) {
    for (;;) {
      const ids = Object.keys(D.knives).filter(id => D.knives[id].at.includes(map.town)).sort((a, b) => D.knives[a].price - D.knives[b].price);
      await say(`Your ${D.rolls[G.roll].name.toLowerCase()} holds ${knifeIds().length} of ${capacity()} knives. You have ${yen(G.yen)}.`, p.name, true);
      const id = await choose(ids.map(k => {
        const d = D.knives[k], own = k in G.knives, lock = lockedBy(d);      // a rare version can sit next to a plain one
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
    const a = await choose(D.rolls.slice(G.roll + 1).map((r, i) => ({ value: i + 1, off: i > 0, html: `<span>${r.name}<small>${i ? 'Buy the smaller one first' : `Holds ${r.cap} knives`}</small></span><em>${yen(r.price)}</em>` })), { wide: true, hint: 'Tap to pick it', confirm: () => `Buy it for ${yen(next.price)}` });
    if (!a) return;
    if (G.yen < next.price) { await say(`That one is ${yen(next.price)}. Come back when you have earned it.`, p.name); return; }
    G.yen -= next.price; G.roll++; hud();
    await say(`You buy the ${next.name.toLowerCase()}. Now you can carry ${next.cap} knives!`);
    await checkGoals(); save();
  }

  async function buyStone(p) {
    el('g-say').hidden = true;
    await stoneWindow(p);
    await checkGoals(); save();
  }

  async function sellKnife(p) {
    const ids = knifeIds().filter(canSell);
    if (!ids.length) { await say('I can’t buy those. They were gifts!', p.name); return; }
    await say('I pay half the price, and a quarter for rare ones. Which one?', p.name, true);
    const id = await choose(ids.map(k => ({ value: k, html: `${knifeImg(k)}<span>${nameTag(k)}</span><em>${yen(worth(k))}</em>` })), { wide: true });
    if (!id || await ask(`Sell your ${knifeName(id)} for ${yen(worth(id))}?`, p.name, ['Sell it'], 'Keep it') === null) return;
    sell(id);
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
    el('g-say').hidden = true;
    await passage(() => { atDoor(to, 'station'); stepIn(); }, 480);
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
      const act = { master, rival, shop, guest: async () => { await storyTalk('ren'); }, folk: async q => { if (!await parcel(q) && !await storyTalk(`f${q.i}`) && !await favours(q)) await P.folk(q); }, walker: P.walker, cat: P.cat, animal: P.animal, curator: P.curator, host: P.host,
        kitchen: async q => { if (await storyTalk('cook') || await favours(q)) return; if (await ask('We are short of hands! Work a shift? You need your own knives.', q.name, ['Work a shift'], 'Not today') !== null) await shift(); } }[p.role];
      script(async () => { await act(p); if (p.role !== 'walker') p.dir = 'down'; else p.wait = 1500; });
    } else if (stepNow()?.at === `spot:${ch}`) script(() => storyTalk(`spot:${ch}`));
    else if (P.sightAt(x, y)) script(() => P.sight(P.sightAt(x, y)));
    else if (ch === 'N') script(() => P.door(x, y));
    else if (ch === 'v') script(() => P.exhibit((x - 2) / 2));
    else if (ch === 'j') script(() => say(pick(['You sit down for a moment. A light wind, and nobody needs anything from you.', 'You sit down. Somewhere, somebody is sharpening a knife.', 'You sit down and watch the people.'])));
    else if (!map.room && ch === 'q') script(() => say('Warm! You put your hands in the hot spring. They feel like new.'));
    else if (ch === 'g') script(bench);
    else if (ch === 's') script(() => say(map.room === 'shop' ? 'Rows of blades. Talk to the shopkeeper to buy one.' : 'Finished blades, waiting for their handles.'));
    else if (ch === 'h') script(() => G.tale.t.echizen === -1 ? forge() : say('The forge glows orange. You don’t know how to use it yet. Genzo in Echizen does.'));
    else if (ch === 'q') script(() => say('Broth simmers on the stove. It smells wonderful.'));
    else if (P.markAt(x, y)) script(() => P.thing(P.markAt(x, y)[0]));
    else if (ch === '~' || ch === 'l') script(ch === 'l' ? () => say('Carp swim under the lilies. Nobody fishes in this pond.') : P.water);
  }

  /* ---------- Panels: menu, creator, title ---------- */
  function panel(html) {
    const p = el('g-panel');
    p.hidden = false; p.innerHTML = html; p.scrollTop = 0;
    paintKnives(p);
    return p;
  }

  /* Small pixel icons: # is ink, + the colour, - a light spot. */
  const ICONS = {
    search: ['#f0c8a0', '....###....', '...#---#...', '...#---#...', '...#+++#...', '...#+++#...', '...#+++#...', '...#####...', '...#+++#...', '...#+++#...', '...#+++#...'],
    count: ['#d8a24a', '...........', '#........#.', '##......##.', '.#......#..', '.#.#..#.#..', '.#.#..#.#..', '.#.#..#.#..', '.#.#..#.#..', '.#......#..', '...........'],
    strop: ['#7a8a5c', '...........', '...........', '....#######', '####+-----#', '#++#+++++++', '#++#+++++++', '####+++++##', '....#######', '...........', '...........'],
    paper: ['#f2e8d8', '...#####...', '..#-----#..', '..##---##..', '..#+###+#..', '..#++-++#..', '..#++-++#..', '..#++-++#..', '..#++-++#..', '..#++-++#..', '...#####...'],
    quests: ['#d8a24a', '.#########.', '#-+++++++-#', '.#+#####+#.', '.#+++++++#.', '.#+#####+#.', '.#+++++++#.', '.#+####++#.', '.#+++++++#.', '#-+++++++-#', '.#########.'],
    games: ['#f2b632', '..#######..', '###+++++###', '#.#-++++#.#', '#.#-++++#.#', '.##-++++##.', '...#+++#...', '....#+#....', '....#+#....', '...#+++#...', '..#######..'],
    knives: ['#dfe6ec', '.........##', '........#-#', '.......#-+#', '......#-+#.', '.....#-+#..', '....#-+#...', '...##+#....', '..####.....', '.###.......', '##.........'],
    rare: ['#c874d8', '.....#.....', '....#-#....', '....#-#....', '#####-+####', '.#--+++++#.', '..#-++++#..', '...#+++#...', '..#++#++#..', '..#+#.#+#..', '..##...##..'],
    seals: ['#d8483c', '...#####...', '..#+++++#..', '.#+--+--+#.', '#++-+++-++#', '#++-----++#', '#++++-++++#', '#++-----++#', '.#+++-+++#.', '..#+++++#..', '...#####...'],
    ach: ['#4f94d0', '###.....###', '#+##...##+#', '.#+##.##+#.', '..#+###+#..', '...#####...', '..#-+++#...', '..#-+++#...', '..#++++#...', '...####....', '...........'],
    look: ['#e8b488', '..#######..', '.#########.', '.##+++++##.', '.#+#+++#+#.', '.#+++++++#.', '.#+#+++#+#.', '.#++###++#.', '..#+++++#..', '...#####...', '...........'],
    help: ['#5ab07a', '..#######..', '.#+-----+#.', '#+--+++--+#', '#+++++--++#', '#++++--+++#', '#++++--+++#', '#+++++++++#', '#++++--+++#', '.#+++++++#.', '..#######..'],
    sound: ['#8a6ad0', '....######.', '....#++++#.', '....######.', '....#....#.', '....#....#.', '....#....#.', '..###..###.', '.#++#.#++#.', '.#++#.#++#.', '..##...##..'],
    new: ['#9a8c80', '...#####.#.', '..#+++++##.', '.#+###+++#.', '.#+#.####..', '.#+#.......', '.#+#....#..', '.#+#...#+#.', '.#++###++#.', '..#+++++#..', '...#####...'],
    walk: ['#5ab07a', '.....#.....', '....#+#....', '...#+++#...', '..##+#+##..', '.#++#-#++#.', '..##+#+##..', '...#+++#...', '....#+#....', '.....#.....', '...........'],
    map: ['#8ac070', '###########', '#++++-+++##', '#++++-++++#', '#+##+-++++#', '#+##+--+++#', '#+++++-+##.', '#++++--#+#.', '#+++--+###.', '#+++-++++##', '###########'],
    journal: ['#b8443c', '.#########.', '#++++#++++#', '#+---#---+#', '#+---#---+#', '#+-##-##-+#', '#+---#---+#', '#+-##-##-+#', '#+---#---+#', '#++++#++++#', '.#########.'],
    book: ['#4a8a8a', '...........', '.#########.', '#+++++++++#', '#+--+++--+#', '#+--+++--+#', '#++++#++++#', '#+++#-#+++#', '#++++#++++#', '#+++++++++#', '.#########.'],
    cafe: ['#e8e0d0', '...#..#....', '....#..#...', '...#..#....', '...........', '#########..', '#+++++++###', '#+++++++#.#', '#+++++++###', '.#+++++#...', '..#####....'],
    fish: ['#5aa0c8', '...........', '...........', '..####...##', '.#++++#.#+#', '#+#++++##+#', '#+++++++++#', '#++++++##+#', '.#++++#.#+#', '..####...##', '...........'],
    anvil: ['#7a8494', '...........', '##########.', '#++++++++##', '.##+++++#+#', '...#+++####', '...#+++#...', '...#+++#...', '..#+++++#..', '.#+++++++#.', '.#########.'],
    yen: ['#f2b632', '...#####...', '..#+++++#..', '.#+#+++#+#.', '#+++#+#+++#', '#++#####++#', '#++++#++++#', '#++#####++#', '.#+++#+++#.', '..#+++++#..', '...#####...'],
    stone: ['#a8b4c0', '...........', '..########.', '.#------##.', '#------#+#.', '########+#.', '#++++++#+#.', '#++++++#+#.', '#++++++##..', '########...', '...........']
  };
  const iconCache = {};
  function icon(id) {
    if (!iconCache[id]) {
      const [col, ...rows] = ICONS[id], c0 = A.canvas(11, 10), c = c0.getContext('2d');
      rows.forEach((r, y) => [...r].forEach((ch, x) => { if (ch !== '.') { c.fillStyle = ch === '#' ? '#2b2430' : ch === '-' ? '#fff6e0' : col; c.fillRect(x, y, 1, 1); } }));
      iconCache[id] = c0.toDataURL();
    }
    return `<img class="g-icon" src="${iconCache[id]}" alt="" />`;
  }
  const tile = (v, name, text, off = false) => `<button type="button" class="g-tile${off ? ' quiet' : ''}" data-v="${v}">${icon(v)}<span>${name}<small>${text}</small></span></button>`;
  const fill = (now, goal) => `<i class="g-bar"><u style="width:${Math.round(Math.min(1, now / goal) * 100)}%"></u></i>`;

  async function menu() {
    for (;;) {
      el('g-say').hidden = true;
      const wait = panelChoice(`<h3>Menu</h3>
        <div class="g-me"><canvas width="16" height="24"></canvas><div><b>${escapeHtml(G.name)}</b><strong>${yen(G.yen)}</strong>
          <small>${state.user && state.sync !== 'failed' ? '✓ Saved to your account' : 'Saved on this device. It goes to your account when you are online'}</small></div></div>
        <div class="g-tiles">
          ${tile('quests', 'Quests', `${questsDone()} of ${questsAll()} done`)}
          ${tile('journal', 'Journal', G.flags.reunion ? 'The story so far' : storyPlace())}
          ${tile('map', 'Town map', map.t.name)}
          ${tile('book', 'Travel book', `${G.sights.length} sights, ${Object.keys(G.fish).length} fish, ${G.cats.length} cats`)}
          ${tile('games', 'Challenge a chef', `${Object.keys(G.games).length} of ${foes().length * Object.keys(GAMES).length} won`)}
          ${tile('knives', 'My knives', `${knifeIds().length} of ${capacity()} in the roll`)}
          ${tile('rare', 'Rare knives', `${Object.keys(G.rare).length} of ${D.bases.length * 3} found`)}
          ${tile('seals', 'Seals', `${G.seals.length} of 8`)}
          ${tile('ach', 'Achievements', `${G.ach.length} of ${D.achievements.length}`)}
          ${tile('look', 'Change look', 'Name, hair, clothes')}
          ${tile('help', 'How to play', 'Controls and tips')}
          ${tile('sound', 'Sound', GameMusic.on ? `Music ${Math.round(GameMusic.level.music * 100)}%, effects ${Math.round(GameMusic.level.fx * 100)}%` : 'Off')}
          ${tile('new', 'Start again', 'Begin a new journey', true)}
        </div>`, 'Back to the game');
      document.querySelector('.g-me canvas').getContext('2d').drawImage(A.person(G.look, 'down'), 0, 0);
      const tab = await wait;
      if (!tab) return;
      if (tab === 'quests') { await questList(); continue; }
      if (tab === 'games') { await challenges(); continue; }
      if (tab === 'help') { await help(); continue; }
      if (tab === 'sound') { await panelChoice(`<h3>Sound</h3>${soundHtml()}<p>These settings are for this device only.</p>`, 'Back'); continue; }
      if (tab === 'look') { const r = await creator({ ...G.look }, G.name); if (r) { G.look = r.look; G.name = r.name; save(); } continue; }
      if (tab === 'new') {
        const ok = await panelChoice(`<h3>Start again?</h3><p>This erases your journey:</p>${cards([['knives', 'All your knives, rolls and stones', ''], ['yen', `Your ${yen(G.yen)}`, ''], ['quests', 'Your seals, quests and achievements', '']])}<p>Your Codex progress and XP are not touched.</p><div class="g-menu"><button type="button" class="g-danger" data-v="yes">Erase and start again</button></div>`, 'Keep my journey');
        if (ok === 'yes') { G = null; state.game = { v: 1, born: Date.now(), erased: true, played: 0 }; saveProgress(); load(); return; }
        continue;
      }
      const achRow = a => `<li class="${G.ach.includes(a.id) ? 'on' : 'todo'}"><span>${G.ach.includes(a.id) ? '★' : '☆'} ${a.name}<small>${a.text}</small></span><em>${yen(a.yen)}</em></li>`;
      if (tab === 'map') { if (await townMapWindow()) return; continue; }
      if (tab === 'journal') { await journal(); continue; }
      if (tab === 'book') { await P.book(); continue; }
      const picked = await panelChoice({
        knives: () => `<h3>My knives</h3><div class="g-sum"><b>${D.rolls[G.roll].name}</b><em>${knifeIds().length} of ${capacity()}</em>${fill(knifeIds().length, capacity())}</div>
          <h4>In the roll</h4><ul class="g-list">${knifeIds().map(id => `<li><button type="button" class="g-row" data-v="${id}">${knifeImg(id)}<span>${nameTag(id)}<small>Best for ${bestFor(id)}</small></span><div class="g-edge">${Math.round(G.knives[id])}%${sharpBar(G.knives[id])}</div></button></li>`).join('')}</ul>
          <h4>Sharpening</h4>${rankHtml()}<p>You have ${D.stones.filter(s => hasStone(s.id)).length} of ${D.stones.length} stones and tools. Your knives can reach ${cap()}%.</p><div class="g-menu"><button type="button" data-v="stones">Look at my whetstones</button></div>`,
        rare: rareList,
        seals: () => `<h3>Seals and stamps</h3>${[['Japan', D.japan, 'Earn all five to enter the Grand Knife Festival.'], ['Europe', D.west, 'Side trips. Fly from any station after Seki.']].map(([name, ids, text]) => `<h4>${name}: ${ids.filter(id => G.seals.includes(id)).length} of ${ids.length}</h4><p>${text}</p><ul class="g-seals">${ids.map(id => { const t = D.towns[id], on = G.seals.includes(id); return `<li class="${on ? 'on' : ''}"><b lang="${t.kanji ? 'ja' : 'en'}">${on ? t.kanji || t.name[0] : '?'}</b>${t.name}</li>`; }).join('')}</ul>`).join('')}`,
        ach: () => { const got = D.achievements.filter(a => G.ach.includes(a.id)), rest = D.achievements.filter(a => !G.ach.includes(a.id)); return `<h3>Achievements</h3><div class="g-sum"><b>Done</b><em>${got.length} of ${D.achievements.length}</em>${fill(got.length, D.achievements.length)}</div>${rest.length ? `<h4>Still to do</h4><ul class="g-list">${rest.map(achRow).join('')}</ul>` : ''}${got.length ? `<h4>Done</h4><ul class="g-list">${got.map(achRow).join('')}</ul>` : ''}`; }
      }[tab](), 'Back');
      if (tab === 'knives' && picked === 'stones') await stoneWindow();
      else if (tab === 'knives' && picked) await knifeWindow(picked);
    }
  }

  /* Short advice as cards: [icon, title, text]. */
  const cards = list => `<ul class="g-cards">${list.map(([i, name, text]) => `<li>${icon(i)}<span><b>${name}</b>${text ? `<small>${text}</small>` : ''}</span></li>`).join('')}</ul>`;
  const kbd = s => s.split(' ').map(k => `<kbd>${k}</kbd>`).join('');
  async function help() {
    let tab = 'keys';
    const pages = {
      keys: ['Controls', () => `<table class="g-keytable"><thead><tr><th></th><th>Computer</th><th>Phone</th></tr></thead><tbody>${[
        ['Walk', `${kbd('W A S D')}<br>or click the map`, 'Tap a place, or hold and lead'], ['Run', `Hold ${kbd('Shift')}`, 'Point far away'], ['Talk or use', `${kbd('E')} or click`, 'Tap the person or thing'],
        ['Go back', kbd('Esc'), 'Tap Back'], ['Menu', kbd('M'), kbd('Menu')], ['Quest list', kbd('J'), 'Tap the goal line'], ['Sound', 'Click ♪', 'Tap ♪']].map(([a, b, c]) => `<tr><th>${a}</th><td>${b}</td><td>${c}</td></tr>`).join('')}</tbody></table>${touch.matches ? `<label class="g-switch"><span>Show the wheel and the A and B buttons</span><input type="checkbox" role="switch" data-wheel ${wantsWheel() ? 'checked' : ''} /></label>` : ''}`],
      goal: ['Goals', () => cards([['seals', 'Earn the seals', 'Meet the master in each town, do the tasks, then beat the rival in a duel.'], ['journal', 'Follow the story', 'A red <b class="g-sign red">!</b> is the story of the Broken Knife. Read it again in your journal.'], ['quests', 'Help people', 'A <b class="g-sign">!</b> means a new quest. A <b class="g-sign ok">?</b> means you can finish one.'], ['games', 'Win the festival', 'Five Japanese seals let you enter the Grand Knife Festival in Tokyo.'], ['walk', 'See Europe', 'After Seki you can fly to Solingen, Thiers and Sheffield.']])],
      explore: ['Explore', () => cards([['map', 'Open the town map', 'Clouds hide the parts you have not seen. Tap a place, and the chef runs there.'], ['book', 'Collect stamps', 'Five sights in every town. Look for the small signs and the famous buildings.'], ['fish', 'Go fishing', 'Somebody by the water has a spare rod. Hold to pull, and let go when the fish runs.'], ['stone', 'Knock on doors', 'A knife sign over a door means: please sharpen mine. Three doors in every town, every day.'], ['knives', 'Save old knives', 'One rusty knife a day at the stall in every town. Clean it, sharpen it, then keep it or sell it.'], ['seals', 'Visit the museums', 'Four glass cases in each, with pages from the Codex.'], ['cafe', 'Eat something local', 'The next 6 foods you cut are easier and score 4 more.'], ['search', 'Find the cats', 'One hides in every town. People may have seen it.']])],
      cut: ['Cutting', () => cards([['knives', '1. Choose the right knife', 'Every knife has foods it is best for. Look under My knives.'], ['stone', '2. Keep it sharp', 'Use the whetstone bench in any workshop. Move up and down the stone in the green lane, and turn the knife when you feel the burr.'], ['journal', 'Read the Codex', 'A knife whose Codex page you have read scores 3 more per cut. Steels you have read about can be forged.'], ['walk', '3. Follow the red line', 'Clean cuts score more. Three perfect cuts give 5 extra points.'], ['rare', '4. Look for rare knives', '★ Shiny, ★★ Holo and ★★★ Legendary score more and stay sharp longer.']])],
      yen: ['Money', () => cards([['stone', 'Sharpen for customers', 'At the bench in the workshop. Pick the right stone for full pay. Finer stones and tools bring better paid jobs.'], ['knives', 'Work a kitchen shift', 'Four orders. Better cuts mean better pay.'], ['anvil', 'Forge and sell', 'After Genzo has taught you, you can forge knives at the fire in any workshop.'], ['games', 'Win duels and challenges', 'Beat the rivals, or play minigames from the menu.'], ['fish', 'Fish, doors and old knives', 'The big cities have work outside the workshop too.'], ['quests', 'Finish quests', 'There are three new small ones every day.'], ['yen', 'Spend it in the shop', 'New knives, finer stones and bigger rolls to carry more.']])]
    };
    for (;;) {
      const v = await panelChoice(`<h3>How to play</h3><div class="g-tabs five">${Object.entries(pages).map(([id, [l]]) => `<button type="button" data-v="${id}" aria-pressed="${id === tab}">${l}</button>`).join('')}</div>${pages[tab][1]()}`, 'Back');
      if (!v) return;
      tab = v;
    }
  }

  /* What a master wants, as a list you can tick off. */
  async function taskCard(town) {
    const t = D.towns[town], q = G.quest[town] || {}, steps = [...needs(town), { text: `Beat ${t.rival[0]} in a duel`, done: !!q.won }, { text: `Come back to ${t.master[0]} in the workshop`, done: false }];
    await panelChoice(`<h3>Your tasks in ${t.name}</h3><ol class="g-steps">${steps.map(s => `<li class="${s.done ? 'on' : ''}"><span>${escapeHtml(s.text)}</span></li>`).join('')}</ol>
      <h4>Reward</h4>${cards([['seals', `The ${t.west ? 'stamp' : 'seal'} of ${t.name}`, ''], ['yen', yen(t.prize), 'When you win the duel'], ...(t.gift ? [['stone', `A ${t.gift} whetstone`, '']] : [])])}
      <p>You can see your next step in the goal line under the map.</p>`, '', 'Let’s go');
  }
  async function questCard(q) {
    await panelChoice(`<h3>New quest</h3><h4 class="g-big">${escapeHtml(q.name)}</h4>${cards([['quests', 'What to do', `${escapeHtml(goalText(q))}.`], ['look', 'Who asked', `${giver(q)[0].toUpperCase()}${giver(q).slice(1)} in ${D.towns[q.town].name}${q.type === 'bring' ? '' : '. Go back when you are done'}.`], ['yen', `Reward: ${yen(q.yen)}`, '']])}`, '', 'OK');
  }

  /* A window with a title bar, a body that scrolls and a button that stays. */
  let panelTop = 0;      // how far the last window was scrolled
  function panelChoice(html, back, main = '') {
    const title = /^\s*<h3>([\s\S]*?)<\/h3>/.exec(html);
    const p = panel(`<div class="g-win">${title ? `<header><h3>${title[1]}</h3>${back ? `<button type="button" class="g-x" data-v="" aria-label="${back}">✕</button>` : ''}</header>` : ''}<div class="g-body">${title ? html.slice(title[0].length) : html}</div>${back || main ? `<footer>${main ? `<button type="button" class="g-main" data-v="ok">${main}</button>` : `<button type="button" class="g-back" data-v="">${back}</button>`}</footer>` : ''}</div>`);
    p.classList.add('win');
    const body = p.querySelector('.g-body');
    return new Promise(done => {
      const end = v => { panelTop = body.scrollTop; p.classList.remove('win'); p.onclick = null; onA = onB = null; p.hidden = true; p.innerHTML = ''; cv.focus({ preventScroll: true }); done(v); };
      p.onclick = e => { const b = e.target.closest('[data-v]'); if (b) end(b.dataset.v || null); };
      onA = () => { if (p.contains(document.activeElement)) document.activeElement.click(); };
      onB = back ? () => end(null) : null;
      (body.querySelector('button:not([aria-disabled])') || p.querySelector('.g-back, .g-main'))?.focus({ preventScroll: true });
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
    const a = await panelChoice(`<div class="g-title"><canvas class="g-view" width="240" height="120"></canvas><p lang="ja">包丁の旅</p><h3>Knife Journey</h3>
      <p>A broken knife without a name. Five old masters who no longer speak. And you, with one small knife of your own.</p>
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
    // Kitchen and duel pictures fade in and out instead of jumping.
    if (!!scene !== sceneWas) { sceneWas = !!scene; sceneAt = now; }
    drawWorld(now);
    const veil = 1 - (now - sceneAt) / (calm.matches ? 120 : 260);
    if (veil > 0) { ctx.globalAlpha = Math.min(1, veil); ctx.fillStyle = '#1c1820'; ctx.fillRect(0, 0, VW, VH); ctx.globalAlpha = 1; }
  }
  let sceneWas = false, sceneAt = -1e4, low = SH;
  function drawWorld(now) {
    if (scene) { drawScene(now); return; }
    if (!map) return;
    const MW = map.w * T, MH = map.h * T;
    const cam = (p, size, view) => Math.round(size <= view ? (size - view) / 2 : Math.max(0, Math.min(size - view, p + 8 - view / 2)));
    const goal = pointing && !el('g-choice').hidden ? VW * 0.8 : VH;      // the part that stays free when choices are open
    low += (goal - low) * (Math.abs(goal - low) < 1 || calm.matches ? 1 : 0.16);
    const cx = cam(me.px, MW, VW), cy = map.room ? -(wide ? Math.round((VH - MH) * 0.4) : pointing ? Math.max(20, Math.round((low - MH) * 0.4)) : 20) : MH <= low ? cam(0, MH, low) : Math.round(Math.max(0, Math.min(MH - low, me.py + 8 - low / 2)));      // rooms sit high, clear of the text box
    view.x = cx; view.y = cy;
    const frame = calm.matches ? 0 : Math.floor(now / 500) % 2;
    ctx.drawImage(map.room ? map.base[frame] : baseOf(map.town, frame), -cx, -cy);
    const spotAt = point?.lead ? tileAt(point.x, point.y) : route && !route.use && !map.doors[`${route.x},${route.y}`] ? [route.x, route.y] : null;
    if (spotAt) { const x = spotAt[0] * T - cx, y = spotAt[1] * T - cy; ctx.fillStyle = '#fbf9f4'; [[2, 2], [11, 2], [2, 13], [11, 13]].forEach(([a, b]) => ctx.fillRect(x + a, y + b, 3, 1)); [[2, 2], [13, 2], [2, 11], [13, 11]].forEach(([a, b]) => ctx.fillRect(x + a, y + b, 1, 3)); }
    map.finds.forEach(([x, y], i) => {
      if (G && !G.found.includes(`${map.id}:${i}`)) { const s = Math.floor(now / 250) % 4; ctx.fillStyle = '#fff8c8'; ctx.fillRect(x * T - cx + 7, y * T - cy + 6 - (s % 2), 2, 4 + (s % 2) * 2); ctx.fillRect(x * T - cx + 6 - (s % 2), y * T - cy + 7, 4 + (s % 2) * 2, 2); }
    });
    // Everything that can overlap is drawn from the back to the front.
    const things = [];
    const shade = (x, y, w = 12) => { ctx.fillStyle = 'rgba(30,24,50,0.22)'; ctx.fillRect(x + 1, y, w - 2, 3); ctx.fillRect(x, y + 1, w, 1); };
    if (!map.room) P.draw(ctx, things, now, cx, cy, VW, VH);
    map.people.forEach(p => {
      if (p.animal) return;
      const go = p.go || 0, [dx, dy] = go ? DIRS[p.dir] : [0, 0], x = Math.round(p.at[0] * T - dx * go), y = Math.round(p.at[1] * T - dy * go);
      if (x - cx < -20 || x - cx > VW + 4 || y - cy < -20 || y - cy > VH + 20) return;
      things.push([y, () => { shade(x + 2, y + 13); ctx.drawImage(A.person(p.look, go || (p.dir && p.dir !== 'down') ? p.dir : glance(p, now), go > 2 && go < 13 ? p.step : 0), x, y - 9); }]);
    });
    extras(things, now);
    const signs = [];      // drawn last, so the night doesn't hide them
    if (!map.room && !busy && G) signs.push([1e4, () => P.signs(ctx, now, cx / T, cy / T, (cx + VW) / T, (cy + VH) / T)]);
    if (!busy) map.people.forEach(p => { if (p.mark) signs.push([1e4, () => drawMark(p.at[0] * T, p.at[1] * T - 20 - (calm.matches ? 0 : Math.floor(now / 400) % 2), p.mark)]); });
    if (G) things.push([me.py + 0.5, () => {
      const step = me.moving > 2 && me.moving < 13 ? me.step : 0;
      const x = Math.round(me.px), y = Math.round(me.py) - 9;
      shade(x + 2, y + 22);
      ctx.drawImage(A.person(G.look, me.dir, step), x, y);
      if (at(me.x, me.y) === ',' && !me.moving) { ctx.fillStyle = map.t.pal.tall; for (let i = 0; i < 4; i++) ctx.fillRect(x + 1 + i * 4, y + 19, 2, 5); }
    }]);
    ctx.save(); ctx.translate(-cx, -cy);
    things.sort((a, b) => a[0] - b[0]).forEach(([, f]) => f());
    ctx.restore();
    atmosphere(now, cx, cy);
    ctx.save(); ctx.translate(-cx, -cy); signs.forEach(([, f]) => f()); ctx.restore();
    drawPassage(cx, cy);
  }

  /* ---------- Weather, light and small movements ---------- */
  /* People look around now and then. */
  const glance = (p, now) => calm.matches ? 'down' : ['down', 'down', 'left', 'down', 'right', 'down'][Math.floor(now / 1700 + p.at[0] * 3 + p.at[1]) % 6];
  /* How dark it is, from the clock on this device: 0 by day, 1 at night. */
  function night() { const d = new Date(), h = d.getHours() + d.getMinutes() / 60; return h < 5 || h >= 21 ? 1 : h < 8 ? (8 - h) / 3 : h >= 17 ? (h - 17) / 4 : 0; }
  let dark = night(); setInterval(() => { dark = night(); }, 30000);

  function extras(things, now) {
    const t = G?.tale.t;
    if (!t) return;
    // The fishing boat in Sanjo, in the ice or free.
    if (map.id === 'sanjo') {
      if (!map.water) { const [a, b, w, h] = map.centre; map.water = []; map.g.forEach((r, y) => [...r].forEach((c, x) => { if (c === '~' && x >= a && x < a + w && y >= b && y < b + h) map.water.push([x, y]); })); }
      const [x, y] = map.water[Math.floor(map.water.length / 2)], free = t.sanjo === -1, bx = x * T - 14, by = y * T - 6 + (free && !calm.matches ? Math.round(Math.sin(now / 700)) : 0);
      things.push([y * T, () => { const r = (a, b, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(bx + a, by + b, w, h); };
        r(0, 6, 34, 3, '#f4ead4'); r(1, 9, 32, 4, '#9a4a34'); r(4, 13, 26, 3, '#7a3626'); r(9, 0, 12, 6, '#e8dcc0'); r(11, 2, 3, 3, '#4a7088'); r(16, 2, 3, 3, '#4a7088'); r(8, -1, 14, 2, '#b8443c'); r(26, -6, 1, 12, '#6a4630');
        if (!free) { r(-3, 12, 9, 6, '#eef6fa'); r(9, 14, 12, 4, '#dcecf4'); r(24, 11, 13, 7, '#eef6fa'); } }]);
    }
    // A cold forge, and Bijou the dog.
    if (map.room === 'forge' && map.town === 'echizen' && t.echizen >= 0 && t.echizen < 4) things.push([0, () => { for (let x = 0; x < map.w; x++) if (map.g[1][x] === 'h') { ctx.fillStyle = '#2b2430'; ctx.fillRect(x * T + 2, T + 5, 12, 10); ctx.fillStyle = '#4a464e'; ctx.fillRect(x * T + 4, T + 12, 8, 3); } }]);
    if (map.id === 'thiers/forge' && t.thiers === -1) things.push([4 * T, () => { const x = 6 * T + 2, y = 3 * T + 4, r = (a, b, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(x + a, y + b, w, h); }; r(0, 4, 11, 5, '#b87c48'); r(8, 1, 5, 5, '#b87c48'); r(8, 0, 2, 3, '#7a4a2c'); r(12, 3, 1, 1, '#2b2430'); r(-2, 5 - (Math.floor(now / 400) % 2), 2, 2, '#b87c48'); }]);
  }

  const bits = Array.from({ length: 34 }, (_, i) => ({ x: (i * 97) % 331, y: (i * 61) % 307, s: 0.6 + (i % 5) * 0.16, p: i * 1.7 }));
  const WEATHER = { sakai: ['petal', ['#f8c0d4', '#f0a0bc']], tokyo: ['petal', ['#f8c0d4', '#ffffff']], seki: ['leaf', ['#e07840', '#c84c30', '#e8b040']], sanjo: ['snow', ['#ffffff']], echizen: ['mist', ['#ffffff']], solingen: ['seed', ['#fffbe8']], thiers: ['seed', ['#fffbe8']], sheffield: ['leaf', ['#8ab060', '#c8a040']] };
  function glow(x, y, r, a, col = '255,190,90') { const g = ctx.createRadialGradient(x, y, 1, x, y, r); g.addColorStop(0, `rgba(${col},${a})`); g.addColorStop(1, `rgba(${col},0)`); ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); }
  function atmosphere(now, cx, cy) {
    const s = now / 1000, still = calm.matches;
    if (map.room) {
      // Warm light from the fire, and a soft edge around the room.
      const cold = map.town === 'echizen' && G && G.tale.t.echizen >= 0 && G.tale.t.echizen < 4;
      ctx.save(); ctx.beginPath(); ctx.rect(-cx, -cy, map.w * T, map.h * T); ctx.clip(); ctx.globalCompositeOperation = 'lighter';
      for (let x = 0; x < map.w; x++) if ((map.g[1][x] === 'h' && !cold) || map.g[1][x] === 'q') glow(x * T + 8 - cx, T + 12 - cy, 52 + (still ? 0 : Math.sin(s * 9 + x) * 4), map.g[1][x] === 'h' ? 0.2 : 0.08, '255,130,40');
      ctx.restore();
      ctx.fillStyle = `rgba(24,16,40,${0.05 + dark * 0.14})`; ctx.fillRect(-cx, -cy, map.w * T, map.h * T);
      return;
    }
    const W = VW, H = Math.min(VH, map.h * T - cy), top = Math.max(0, -cy);
    ctx.save(); ctx.beginPath(); ctx.rect(0, top, W, H - top); ctx.clip();
    // Sparkles on the water.
    const X0 = Math.max(0, Math.floor(cx / T)), X1 = Math.min(map.w, Math.ceil((cx + VW) / T) + 1), Y0 = Math.max(0, Math.floor(cy / T)), Y1 = Math.min(map.h, Math.ceil((cy + VH) / T) + 1);
    for (let y = Y0; y < Y1; y++) for (let x = X0; x < X1; x++) if ((map.g[y][x] === '~' || map.g[y][x] === 'q') && !still) { const k = Math.sin(s * 1.6 + x * 2.3 + y * 4.1); if (k > 0.86) { ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.fillRect(x * T - cx + 4 + ((x * 5 + y * 3) % 8), y * T - cy + 6, 2, 1); } }
    // Smoke from the workshop chimney.
    const b = map.b.forge; if (b && !(map.town === 'echizen' && G && G.tale.t.echizen >= 0 && G.tale.t.echizen < 4)) for (let i = 0; i < 6; i++) { const k = still ? i / 6 : (s * 0.22 + i / 6) % 1, x = (b[0] + b[2]) * T - 12 - cx + Math.round(k * k * 16 + Math.sin(k * 7) * 2), y = b[1] * T - 8 - cy - Math.round(k * 34), r = 2 + Math.round(k * 5); ctx.fillStyle = `rgba(236,236,240,${0.5 * (1 - k)})`; ctx.fillRect(x - r, y - r + 1, r * 2, r * 2 - 2); ctx.fillRect(x - r + 1, y - r, r * 2 - 2, r * 2); }
    // Slow cloud shadows by day.
    if (!still && dark < 0.5) for (let i = 0; i < 3; i++) { const x = ((s * 7 + i * 190) % 620) - 130 - cx * 0.5, y = 30 + i * 90 - cy * 0.5; ctx.fillStyle = 'rgba(30,40,70,0.08)'; ctx.beginPath(); for (const [a, c, r] of [[0, 0, 36], [34, -8, 28], [62, 4, 32]]) { ctx.moveTo(x + a + r, y + c); ctx.ellipse(x + a, y + c, r, r * 0.55, 0, 0, Math.PI * 2); } ctx.fill(); }
    // Evening and night, with lamps and windows that light up.
    if (dark > 0) {
      ctx.fillStyle = dark < 0.55 ? `rgba(200,90,60,${dark * 0.28})` : `rgba(26,30,86,${0.16 + (dark - 0.55) * 0.52})`; ctx.fillRect(0, top, W, H);
      ctx.globalCompositeOperation = 'lighter';
      for (let y = Math.max(0, Y0 - 2); y < Math.min(map.h, Y1 + 2); y++) for (let x = Math.max(0, X0 - 2); x < Math.min(map.w, X1 + 2); x++) if (map.g[y][x] === 'L') glow(x * T + 8 - cx, y * T + 6 - cy, 34, 0.42 * dark);
      Object.entries(map.b).forEach(([kind, [bx, by, bw, door]]) => { for (let i = 0; i < bw; i++) if (i !== door && !(kind === 'station' && i === door - 1)) { ctx.fillStyle = `rgba(255,190,80,${0.5 * dark})`; ctx.fillRect((bx + i) * T + 5 - cx, by * T + 34 - cy, 7, 8); } glow((bx + bw / 2) * T - cx, by * T + 42 - cy, bw * 8, 0.16 * dark); });
      P.lights(cx, cy, cx + VW, cy + VH).forEach(([x, y, r, col]) => glow(x - cx, y - cy, r + (still ? 0 : Math.sin(s * 5 + x) * 1.5), 0.4 * dark, col));
      map.houses.forEach(({ i: n, box: [bx, by, bw, door, rows = 4] }) => { if (bx > X1 || bx + bw < X0 || by > Y1 || by + rows < Y0) return; for (let i = 0; i < bw; i++) if (i !== door && (n * 7 + i * 3) % 5 > 1) { ctx.fillStyle = `rgba(255,190,80,${0.5 * dark})`; ctx.fillRect((bx + i) * T + 5 - cx, by * T + (rows > 4 ? rows * T - 17 : 33) - cy, 6, 8); } glow((bx + bw / 2) * T - cx, (by + rows - 1) * T - cy, bw * 8, 0.1 * dark); });
      ctx.globalCompositeOperation = 'source-over';
    }
    // Petals, leaves, snow.
    const [kind, cols] = WEATHER[map.town] || [], n = { snow: 34, petal: 16, leaf: 14, seed: 9, mist: 0 }[kind] || 0;
    if (!still) for (let i = 0; i < n; i++) {
      const p = bits[i], fall = { snow: 15, petal: 13, leaf: 17, seed: -3 }[kind] * p.s, x = (((p.x + s * (kind === 'seed' ? 12 : 7) * p.s + Math.sin(s * 1.3 + p.p) * 9 - cx * 0.9) % (W + 20)) + W + 20) % (W + 20) - 10, y = (((p.y + s * fall - cy * 0.9) % (H + 20)) + H + 20) % (H + 20) - 10, c = cols[i % cols.length], tilt = Math.sin(s * 3 + p.p) > 0;
      ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), kind === 'snow' ? 1 + (i % 2) : tilt ? 3 : 2, kind === 'snow' ? 1 + (i % 2) : tilt ? 1 : 2);
    }
    if (kind === 'mist') { for (let i = 0; i < 4; i++) { const x = ((still ? 0 : s * 5) + i * 110) % (W + 160) - 80, y = top + 40 + i * 62; ctx.fillStyle = 'rgba(240,246,250,0.1)'; ctx.beginPath(); for (let j = 0; j < 3; j++) { ctx.moveTo(x + j * 34 + 46, y + j * 5); ctx.ellipse(x + j * 34, y + j * 5, 46, 9, 0, 0, Math.PI * 2); } ctx.fill(); } if (dark > 0.5 && !still) for (let i = 0; i < 12; i++) { const p = bits[i], k = Math.sin(s * 1.4 + p.p); if (k > 0) { const x = (p.x + Math.sin(s * 0.5 + p.p) * 18 - cx + 660) % (W + 20), y = top + (p.y + Math.cos(s * 0.4 + p.p) * 12 - cy + 600) % Math.max(40, H - top); ctx.fillStyle = `rgba(220,255,130,${k})`; ctx.fillRect(Math.round(x), Math.round(y), 2, 2); } } }
    ctx.restore();
  }

  /* The picture on the title screen: Sakai in the evening. */
  function paintTitle(c) {
    const r = (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
    ['#3a3a6a', '#5a4a7a', '#8a5a80', '#c87878', '#e89a78', '#f8c890'].forEach((col, i) => r(0, i * 13, 240, 13, col));
    for (let i = 0; i < 18; i++) r((i * 47) % 240, (i * 13) % 34, 1, 1, '#fff6e0');
    c.fillStyle = '#ffe9b8'; c.beginPath(); c.arc(176, 58, 13, 0, 7); c.fill();
    for (let y = 0; y < 44; y++) { const w = 10 + y * 2.5; r(92 - w / 2, 34 + y, w, 1, y < 11 - ((y * 7) % 4) ? '#f4eef4' : '#5a5488'); }
    for (let x = 0; x < 240; x += 4) r(x, 72 - Math.round(5 * Math.sin(x / 19) + 3 * Math.sin(x / 7)), 4, 30, '#3c4a5c');
    r(0, 92, 240, 28, '#4a6a50'); r(0, 104, 240, 16, '#b89a70'); for (let i = 0; i < 30; i++) r((i * 37) % 240, 105 + (i * 7) % 14, 3, 1, '#a08458');
    A.building(c, 'forge', [9, 2.8, 5, 2], { style: 'jp' });
    A.tree(c, 1, 5.2, { tree: 'sakura' }); A.tree(c, 2.4, 5.5, { tree: 'sakura' }); A.tree(c, 6.9, 5.3, { tree: 'sakura' }); A.tree(c, 14, 5.4, { tree: 'sakura' });
    for (let i = 0; i < 22; i++) r((i * 53) % 240, 20 + (i * 29) % 92, 2, 1, '#f8c0d4');
  }

  function drawScene(now) {
    const bob = calm.matches ? 0 : Math.round(Math.sin(now / 400));
    const r = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); }, tall = Math.ceil(VH * SW / VW);
    ctx.save(); ctx.scale(VW / SW, VW / SW);
    r(0, 0, SW, tall, '#f0e4c8');
    for (let y = 0; y < 104; y += 8) r(0, y, SW, 4, '#e8d8b8');
    r(0, 104, SW, tall - 104, '#a87848'); for (let y = 104; y < tall; y += 11) r(0, y, SW, 1, '#8a5c34');
    r(0, 102, SW, 3, '#6a4428');
    for (let x = 0; x < SW; x += 30) { r(x + 1, 0, 28, 15, '#34558a'); r(x + 14, 0, 1, 15, '#28406a'); }
    const big = (img, x, y, s) => ctx.drawImage(img, x, y, img.width * s, img.height * s);
    const shadow = (x, y, w) => r(x, y, w, 5, 'rgba(60,36,24,0.3)');
    if (scene.look) { shadow(160, 112, 56); big(A.person(scene.look, 'down'), 164, 42 + bob, 3); }
    shadow(22, 137, 58); big(A.person(G.look, 'up'), 26, 68, 3);
    if (scene.food) { r(98, 84, 52, 26, '#6a4428'); r(100, 82, 48, 24, '#d8b078'); big(A.food(scene.food), 108, 68, 2); }
    // A rare knife throws sparks.
    const sp = scene.spark, age = sp ? (performance.now() - sp.from) / 900 : 1;
    if (age < 1 && !calm.matches) {
      const colours = [[], ['#fff', '#bfe4ff'], ['#ff9ad0', '#ffe27a', '#8af0c0', '#7ac4ff', '#c49aff'], ['#ffd34a', '#fff6c8', '#ff9ad0', '#7ac4ff']][sp.tier];
      for (let i = 0; i < 8 + sp.tier * 6; i++) { const a = i * 2.4, far = 8 + age * (30 + (i % 4) * 9), s = age > 0.6 ? 1 : 2 + (i % 2); r(Math.round(124 + Math.cos(a) * far * 1.3), Math.round(84 + Math.sin(a) * far), s, s, colours[i % colours.length]); }
    }
    ctx.restore();
  }

  function hud() {
    music();
    const bar = (side, name, v) => `<div class="g-score ${side}">${escapeHtml(name)}<b>${v}</b><i><u style="width:${Math.min(100, v / scene.max * 100)}%"></u></i></div>`;
    if (scene?.kind === 'duel') { el('g-hud').innerHTML = bar('foe', scene.name, scene.foe) + bar('me', G.name, scene.me); return; }
    el('g-hud').innerHTML = G && map ? `<span>${map.t.name}</span>${G.fed > 0 ? `<span class="g-fed" title="You ate well: the next ${G.fed} foods are easier">${icon('cafe')}${G.fed}</span>` : ''}<span>${yen(G.yen)}</span>` : '';
  }

  /* ---------- Life in the big cities: game-places.js ---------- */
  const P = GamePlaces({ get G() { return G; }, get map() { return map; }, D, A, me, el, say, ask, panelChoice, craft, strokes, cut, earn, yen, note, track, knifeImg, knifeName, nameTag, cards, icon, hud, pick, rand, calm, save, fill,
    folkLook, personAt, townMap, base: id => baseOf(id), walkTo, favours, storyWaits, active, ready, verdict, checkGoals, today, lockedBy, bestStone, rankOf, ranked, capacity, openCodex, codexPage, modalClosed, face: setFace,
    scene: s => { scene = s; }, dark: () => dark, level: town => LEVEL[town] || 1.1 });

  /* ---------- Loop, input and page events ---------- */
  let looping = false, miniAt = 0;
  function loop(now) {
    if (!looping) return;
    const dt = Math.min(50, now - lastTick); lastTick = now;
    if (G && map) {
      if (document.visibilityState === 'visible') G.played += dt / 1000;
      walk(dt);
      if (!busy) P.step(dt);
      stepPassage(dt);
    }
    draw(now);
    if (now - miniAt > 180) { miniAt = now; P.mini(el('g-mini').firstElementChild); fitDeck(); }
    requestAnimationFrame(loop);
  }

  function button(name) {
    if (name === 'a') { if (busy) onA?.(); else if (G && !me.moving && !trans) interact(); }
    if (name === 'b' && busy) onB?.();
    if (name === 'menu' && !busy && G && !me.moving) script(menu);
  }
  function press(dir) {
    if (busy) {          // move between choices
      if (onDir) { onDir(dir); return; }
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
  const playing = () => state.view === 'game' && !document.body.classList.contains('gated')
    && !document.querySelector('.modal-back.open, .confirm-back.open') && el('account-pop').hidden;
  document.addEventListener('keydown', e => {
    if (!playing() || e.ctrlKey || e.metaKey || e.altKey) return;
    const t = e.target, typing = t.tagName === 'INPUT' || t.tagName === 'TEXTAREA';
    // Sliders and switches use their own keys.
    if (t.matches('[data-level], [data-sound], [data-wheel]') && e.key !== 'Escape') return;
    if (e.key === 'Escape' && !soundBox.hidden) { e.preventDefault(); openSound(false); return; }
    // Leave the keys alone when something outside the game has focus.
    if (t !== document.body && !el('view-game').contains(t)) return;
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (typing && !['Escape', 'ArrowUp', 'ArrowDown'].includes(k)) return;
    if (k === 'Shift') { fast = true; return; }
    if (KEYS[k]) { e.preventDefault(); if (!e.repeat || busy) press(KEYS[k]); return; }
    if (k === 'Enter' || k === ' ' || k === 'z' || k === 'e') { e.preventDefault(); if (!e.repeat) button('a'); }
    if (k === 'Escape' || k === 'x' || k === 'q' || k === 'Backspace') { e.preventDefault(); button('b'); }
    if (k === 'm') button('menu');
    if (k === 'j') openQuests();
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

  el('g-goal').addEventListener('click', openQuests);
  const mapBtn = el('g-mapbtn'); mapBtn.innerHTML = icon('map');
  const showMap = () => { if (!busy && G && !trans) script(townMapWindow); };
  mapBtn.addEventListener('click', showMap); el('g-mini').addEventListener('click', showMap);
  const tune = el('g-music'), showTune = () => tune.setAttribute('aria-pressed', String(GameMusic.on));
  /* Two sliders and a switch, in the small panel under the note and in the menu. */
  const soundBox = el('g-sound');
  const openSound = show => { soundBox.hidden = !show; tune.setAttribute('aria-expanded', String(show)); if (show) { soundBox.innerHTML = `<h3>Sound</h3>${soundHtml()}<button type="button" class="g-main" data-close>Done</button>`; soundBox.querySelector('input').focus({ preventScroll: true }); } else { soundBox.innerHTML = ''; cv.focus({ preventScroll: true }); } };
  tune.addEventListener('click', () => openSound(soundBox.hidden));
  soundBox.addEventListener('click', e => { if (e.target.closest('[data-close]')) openSound(false); });
  document.addEventListener('pointerdown', e => { if (!soundBox.hidden && !soundBox.contains(e.target) && !tune.contains(e.target)) openSound(false); }, true);
  document.addEventListener('codex:view', () => { if (!soundBox.hidden) openSound(false); });
  el('game').addEventListener('input', e => {
    const k = e.target.dataset.level; if (!k) return;
    GameMusic.setLevel(k, e.target.value / 100); e.target.parentNode.querySelector('output').textContent = `${e.target.value}%`;
    e.target.style.setProperty('--v', `${e.target.value}%`);
  });
  el('game').addEventListener('change', e => {
    if (e.target.dataset.level === 'fx') GameMusic.sound('perfect');      // hear the new level
    if (e.target.dataset.sound !== undefined) { if (GameMusic.on !== e.target.checked) GameMusic.toggle(); showTune(); music(); e.target.closest('.g-mix').classList.toggle('off', !GameMusic.on); }
  });
  showTune();
  ['pointerup', 'keydown'].forEach(n => document.addEventListener(n, () => { if (looping) { GameMusic.unlock(); music(); } }, true));
  document.addEventListener('visibilitychange', () => { if (document.hidden) GameMusic.sleep(); else if (looping) { GameMusic.unlock(); music(); } });
  el('g-say').addEventListener('click', () => { if (el('g-choice').hidden && el('g-panel').hidden) button('a'); });
  const tileUnder = e => {
    const b = cv.getBoundingClientRect();
    return tileAt((e.clientX - b.left) / b.width, (e.clientY - b.top) / b.height);
  };
  const fingerAt = e => { const b = cv.getBoundingClientRect(); return { x: Math.max(0, Math.min(0.999, (e.clientX - b.left) / b.width)), y: Math.max(0, Math.min(0.999, (e.clientY - b.top) / b.height)) }; };
  cv.addEventListener('pointerdown', e => {
    if (e.button > 0) return;
    cv.focus({ preventScroll: true });
    if (busy) { if (!el('g-say').hidden && el('g-choice').hidden && el('g-panel').hidden) button('a'); return; }
    if (!G || scene || trans) return;
    const [x, y] = tileUnder(e);
    // People are taller than one tile: a click on the head counts too.
    if (!personAt(x, y) && personAt(x, y + 1)) goTo(x, y + 1); else goTo(x, y);
    // Keep the finger or the button down, and the chef follows it.
    const p = point = { id: e.pointerId, ...fingerAt(e), sx: e.clientX, sy: e.clientY, lead: false };
    cv.setPointerCapture?.(e.pointerId);
    setTimeout(() => { if (point === p && !route?.use && !busy) p.lead = true; }, 260);
  });
  cv.addEventListener('pointermove', e => {
    if (point?.id !== e.pointerId) return;
    Object.assign(point, fingerAt(e));
    if (!point.lead && Math.hypot(e.clientX - point.sx, e.clientY - point.sy) > 14) { point.lead = true; route = null; }
  });
  ['pointerup', 'pointercancel'].forEach(n => cv.addEventListener(n, e => { if (point?.id !== e.pointerId) return; if (point.lead) route = null; point = null; }));
  cv.addEventListener('pointermove', e => {
    if (busy || !G || e.pointerType !== 'mouse') { cv.style.cursor = 'pointer'; return; }
    const [x, y] = tileUnder(e);
    const use = personAt(x, y) || personAt(x, y + 1) || (at(x, y) === 'X' ? y < map.h && !map.room : 'gshqk~lNvjOe'.includes(at(x, y)) || P.sightAt(x, y) || P.markAt(x, y));
    cv.style.cursor = use ? 'pointer' : 'default';
  });

  /* On a touch screen the map itself is the control: a bigger picture, no wheel. */
  const touch = matchMedia('(pointer: coarse)');
  const wantsWheel = () => { try { return localStorage.getItem('kj-wheel') === 'on'; } catch (e) { return false; } };
  let wide = false;
  function fitView() {
    pointing = touch.matches && !wantsWheel();
    el('game').classList.toggle('point', pointing);
    const w = cv.clientWidth, h = cv.clientHeight;
    let nw = SW, nh = SH;
    if (pointing && w && h) { nh = Math.min(288, Math.round(SW * h / w)); nw = Math.round(nh * w / h); if (nw < 176) { nw = 176; nh = Math.round(176 * h / w); } }
    else if (!pointing && w > 560) { const k = map?.room ? 4 : 2; nw = Math.round(w / k); nh = Math.round(h / k); }      // a computer: more of the town, and rooms twice as big
    wide = !pointing && w > 560;
    if (nw === VW && nh === VH) return;
    VW = cv.width = nw; VH = cv.height = nh; low = nh;
  }
  new ResizeObserver(fitView).observe(cv);
  touch.addEventListener?.('change', fitView);
  fitView();
  el('game').addEventListener('change', e => { if (e.target.dataset.wheel === undefined) return; try { localStorage.setItem('kj-wheel', e.target.checked ? 'on' : 'off'); } catch (x) { /* not saved */ } fitView(); });

  /* Start from the save, or from the title screen when there is none. */
  function load() {
    run++; busy = false; scene = null; trans = null; held = []; closeUi();
    const s = state.game;
    if (s && !s.erased && s.look) {
      G = repair(s);
      const ok = G.room ? D.rooms[G.room] : true;
      map = ok && G.room ? roomMap(G.town, G.room) : townMap(G.town);
      if (!ok || SOLID.has(at(G.x, G.y)) || personAt(G.x, G.y) || 'Oe'.includes(at(G.x, G.y))) atDoor(G.town, 'forge');
      else enter(G.town, G.room, G.x, G.y, G.dir);
      // Never start in a place without a way out.
      if (!map.room) { const [x, y] = Object.entries(map.doors).find(([, k]) => k === 'station')[0].split(',').map(Number); if (!findWay(x, y + 1)) atDoor(G.town, 'forge'); }
    } else {
      G = null; map = townMap('sakai');
      Object.assign(me, { px: (D.cities.sakai.at[0] + 9) * T, py: (D.cities.sakai.at[1] + 7) * T });
      hud(); goal();
      if (looping) title0();
    }
  }
  function title0() {
    script(begin);
    const v = document.querySelector('.g-view'); if (v) paintTitle(v.getContext('2d'));
    document.querySelectorAll('.g-cast canvas').forEach(c => c.getContext('2d').drawImage(A.person(D.towns[c.dataset.t].rival[1], 'down'), 0, 0));
  }

  /* Once per device: how to walk. */
  function hint() {
    if (!pointing || !G || busy) return;
    try { if (localStorage.getItem('kj-hint')) return; localStorage.setItem('kj-hint', '1'); } catch (e) { return; }
    note('Tap where you want to go, or hold your finger on the map', 7000);
  }
  let fontAsked = false;
  function onView() {
    const on = state.view === 'game' && !document.body.classList.contains('gated');
    if (on === looping) return;
    looping = on; held = []; fast = false;
    music();
    if (!on) { if (G && (unsaved || busy)) save(); return; }
    if (!fontAsked) {
      fontAsked = true;
      document.head.insertAdjacentHTML('beforeend', '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=DotGothic16&display=swap" />');
    }
    if (!map || (G && G !== state.game)) load(); else if (!G && !busy) title0();
    lastTick = performance.now();
    requestAnimationFrame(loop);
    if (G && !G.flags.cities && !busy) script(P.news); else { hint(); friendCall(); }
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

  window.KnifeJourney = { get state() { return { G, map, me, busy, scene }; }, townMap, roomMap, enter, blocked, track, ready, offered, active, luck, gain, script, findOfDay, repair, places: P, cut, craftTest: (k, o) => new Promise(r => script(async () => r(await craft(k, o.label || 'Test', { ...o, img: o.art ? await A.bigKnife(o.art) : null })))), forge, routine, rankOf, stoneWindow, sharpenJob, sharpenOwn, townMapWindow, journal, menu, view: () => view, playGame, challenges, foes };
})();
