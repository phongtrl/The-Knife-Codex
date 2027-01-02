/* The Knife Journey: life in the big cities. Sights and the travel book, the
   town map, fishing, museums, places to eat, old knives, front doors, cats and
   the people who walk around. game.js gives it the tools it needs (`api`).
   What there is to find is in game-world.js and game-life.js. */
const GamePlaces = api => {
  'use strict';
  const { D, A, me, el, say, ask, panelChoice, craft, strokes, cut, earn, yen, note, track, knifeImg, knifeName, nameTag, cards, icon, hud, pick, rand, calm, save, fill } = api;
  const S = GameSights, T = 16, TOWNS = Object.keys(D.cities), esc = escapeHtml;
  const G = () => api.G, map = () => api.map, round = (n, k = 50) => Math.round(n / k) * k;
  const hash = (s, n = 7) => { for (const c of String(s)) n = (n * 31 + c.charCodeAt(0)) >>> 0; n ^= n >>> 15; return Math.imul(n, 2654435761) >>> 0; };

  /* ---------- Building a town ---------- */
  const FEET = Object.fromEntries(Object.entries(S.LM).map(([k, v]) => [k, v.foot]));
  const plans = {};
  const plan = id => plans[id] ||= D.cityPlan(id, FEET);
  const WALK = new Set([...'=S_Yi:rH.']);
  const NAMES = { museum: id => D.halls[id].name, cafe: id => D.eat[id].name };
  const placeName = (id, kind) => NAMES[kind]?.(id) || { forge: 'Workshop', shop: 'Shop', kitchen: 'Kitchen', station: 'Station' }[kind];

  /* People who walk around, in every district. */
  function walkers(id, m) {
    const list = D.chat[id], zones = [[-1, m.centre], ...m.areas.map(([, , x, y, w, h], i) => [i, [x, y, w, h]])], out = [];
    let n = 0;
    zones.forEach(([, [x, y, w, h]], z) => {
      for (let k = 0; k < (z ? 2 : 3); k++) for (let tries = 0; tries < 60; tries++) {
        const s = hash(`${id}${z}${k}${tries}`), a = x + s % w, b = y + (s >>> 9) % h;
        if (m.g[b]?.[a] !== '=' && m.g[b]?.[a] !== 'S' && m.g[b]?.[a] !== '_') continue;
        if (out.some(p => p.at[0] === a && p.at[1] === b) || m.folk.some(p => p[0] === a && p[1] === b) || m.doors[`${a},${b - 1}`]) continue;
        const [name, line] = list[n % list.length];
        out.push({ at: [a, b], home: [a, b], look: api.folkLook(`${id}w${n}`, n % 2), role: 'walker', i: n, name, line, wait: 400 + s % 2600, go: 0, step: 0, dir: 'down' });
        n++; break;
      }
    });
    return out;
  }
  function people(id, m) {
    const c = D.cats[id];
    return [...walkers(id, m), { at: m.cat, role: 'cat', animal: 'cat', name: c[0], coat: c[1] },
      ...m.critters.filter(([k]) => k !== 'bird' && k !== 'swan').map(([k, x, y]) => ({ at: [x, y], role: 'animal', animal: k, name: '' }))];
  }

  /* ---------- Pictures ---------- */
  const box = (kind, x, y) => { const L = S.LM[kind], fw = L.foot[0].length * T, fh = L.foot.length * T; return [Math.round(x * T + (fw - L.w) / 2), y * T + fh - L.h, L.w, L.h]; };
  function ground(c, m, t, frame, x0 = 0, y0 = 0, x1 = m.w, y1 = m.h) {
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) if (!S.tile(c, m.g[y][x], x, y, t, m.g, frame)) A.tile(c, m.g[y][x], x, y, t, m.g, frame);
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) if ('TUBK'.includes(m.g[y][x])) { c.fillStyle = 'rgba(30,24,50,0.16)'; c.fillRect(x * T + 2, y * T + 13, 15, 3); }
    const near = ([x, y, w, , h = 4]) => x < x1 + 1 && x + w > x0 - 1 && y < y1 + 1 && y + h > y0 - 1;
    Object.entries(m.b).forEach(([kind, b]) => { if (!near(b)) return; const [x, y, w] = b; c.fillStyle = 'rgba(30,24,50,0.2)'; c.fillRect((x + w) * T, y * T + 16, 7, 50); c.fillRect(x * T + 4, (y + 4) * T, w * T, 4); A.building(c, kind, b, t); });
    m.houses.forEach(h => { if (near(h.box)) S.house(c, h.box, t, h.i * 3.7 + m.w); });
  }
  /* Everything that stands up, as [depth, draw]. */
  function standing(c, m, t, now, x0, y0, x1, y1) {
    const out = [];
    for (let y = Math.max(0, y0); y < Math.min(m.h, y1 + 1); y++) for (let x = Math.max(0, x0 - 1); x < Math.min(m.w, x1 + 1); x++) { const ch = m.g[y][x]; if (ch === 'T') out.push([y * T, () => A.tree(c, x, y, t)]); else if (ch === 'B' || ch === 'U' || ch === 'K') out.push([y * T, () => S.plant(c, ch, x, y, t)]); }
    m.marks.forEach(([kind, x, y, o]) => {
      const L = S.LM[kind], [a, b, w, h] = box(kind, x, y);
      if (a > x1 * T + 20 || a + w < x0 * T - 20 || b > y1 * T + 20 || b + h < y0 * T - 60) return;
      const s = S.sight(kind, t, o);
      const sway = L.sky && !calm.matches ? [Math.round(Math.sin(now / 900 + x) * 5), Math.round(Math.cos(now / 700 + x) * 4)] : [0, 0];
      const bob = (kind === 'boat' || kind === 'yakata' || kind === 'ukai') && !calm.matches ? Math.round(Math.sin(now / 800 + x)) : 0;
      out.push([L.sky ? 2e4 : L.over ? 1.5e4 : (y + L.foot.length - 1) * T + 1, () => {
        if (L.sky) { c.strokeStyle = 'rgba(70,60,60,0.5)'; c.lineWidth = 1; c.beginPath(); c.moveTo(a + w / 2 + sway[0], b + h + sway[1]); c.quadraticCurveTo(a + w / 2 + 30, b + h + 40, a + w / 2 + 44, b + h + 74); c.stroke(); }
        if (!L.sky && !L.over && !bob && kind !== 'falls') { c.fillStyle = 'rgba(30,24,50,0.18)'; c.fillRect(a + 4, b + h - 1, w - 4, 4); }
        if (L.fall) S.fall(c, a + L.fall[0], b + L.fall[1], L.fall[2], L.fall[3], calm.matches ? 1 : now / 1000);
        c.drawImage(s.cv, a + sway[0], b + sway[1] + bob); if (s.top) c.drawImage(s.top, a, b);
        if (L.wheel) S.wheel(c, a + L.wheel[0], b + L.wheel[1], L.wheel[2], calm.matches ? 0.3 : now / 1700);
        if (L.jet) { ctxJet(c, a + L.jet[0], b + L.jet[1], calm.matches ? 0 : now); }
        if (L.fire) { const f = Math.floor(now / 130) % 3; c.fillStyle = '#e8602c'; c.fillRect(a + L.fire[0] - 4, b + L.fire[1] - 4 + bob, 8, 6); c.fillStyle = '#f8c850'; c.fillRect(a + L.fire[0] - 2 + f % 2, b + L.fire[1] - 7 - f + bob, 4, 7 + f); }
        if (L.smoke) L.smoke.forEach(([p, q], n) => { for (let i = 0; i < 5; i++) { const k = calm.matches ? i / 5 : (now / 5200 + i / 5 + n * 0.4) % 1, r = 2 + Math.round(k * 6); c.fillStyle = `rgba(226,226,232,${0.45 * (1 - k)})`; c.fillRect(a + p - r + Math.round(k * k * 22), b + q - Math.round(k * 38) - r, r * 2, r * 2); } });
        if (kind === 'bridge') { const k = (now / 9000) % 2.4; if (k < 1 && !calm.matches) { const X = Math.round(a - 60 + k * (w + 120)); c.save(); c.beginPath(); c.rect(a, b, w, 20); c.clip(); for (let i = 0; i < 3; i++) { c.fillStyle = '#c8392c'; c.fillRect(X - i * 26, b + 1, 24, 10); c.fillStyle = '#dceef4'; for (let j = 0; j < 3; j++) c.fillRect(X - i * 26 + 3 + j * 7, b + 3, 5, 4); } c.restore(); } }
      }]);
    });
    return out;
  }
  const ctxJet = (c, x, y, now) => { for (let i = 0; i < 14; i++) { const k = (now / 900 + i / 14) % 1, side = i % 2 ? 1 : -1, r = 3 + (i % 5) * 2; c.fillStyle = i % 3 ? '#cfeaf6' : '#ffffff'; c.fillRect(Math.round(x + side * r * k), Math.round(y - 8 * Math.sin(k * 3.1) + k * k * 22), 2, 2); } };
  /* A picture of a part of a town, for the travel book. */
  const shots = {};
  function picture(town, [x, y, w, h]) {
    const key = `${town}${x},${y}`;
    if (!shots[key]) {
      const m = plan(town), t = { ...D.towns[town], town, pal: A.theme(D.towns[town]) }, cv = A.canvas(w * T, h * T), c = cv.getContext('2d');
      c.translate(-x * T, -y * T);
      ground(c, m, t, 0, Math.max(0, x - 1), Math.max(0, y - 1), Math.min(m.w, x + w + 1), Math.min(m.h, y + h + 1));
      standing(c, m, t, 0, x - 1, y - 1, x + w + 1, y + h + 7).sort((a, b) => a[0] - b[0]).forEach(([, f]) => f());
      shots[key] = cv;
    }
    return shots[key];
  }
  /* What to show of each sight: left, top, width, height in tiles. */
  const VIEWS = {
    sakai: [[20, 0, 32, 15], [0, 31, 9, 8], [51, 14, 11, 9], [45, 17, 7, 6], [26, 35, 12, 8]], echizen: [[52, 9, 11, 9], [48, 31, 8, 6], [7, 21, 12, 9], [18, 2, 12, 9], [13, 24, 7, 6]], seki: [[46, 4, 17, 13], [21, 37, 12, 8], [6, 2, 12, 9], [51, 22, 7, 6], [32, 35, 16, 11]],
    sanjo: [[54, 14, 14, 16], [10, 1, 14, 9], [8, 21, 16, 12], [50, 28, 11, 8], [40, 6, 12, 7]], tokyo: [[30, 12, 14, 10], [12, 29, 7, 6], [14, 16, 9, 13], [22, 41, 20, 10], [60, 11, 14, 17]], solingen: [[51, 9, 15, 13], [23, 47, 24, 13], [25, 37, 12, 9], [6, 2, 19, 11], [17, 6, 7, 6]],
    thiers: [[18, 3, 11, 10], [52, 4, 19, 15], [47, 35, 14, 9], [44, 9, 9, 7], [29, 3, 9, 9]], sheffield: [[37, 4, 11, 9], [30, 10, 13, 7], [2, 20, 14, 12], [19, 42, 20, 11], [51, 27, 11, 8]]
  };
  const sightPicture = (town, i) => picture(town, VIEWS[town][i]);
  const stampCache = {};
  const stamp = (town, i, on) => stampCache[`${town}${i}${on}`] ||= (() => { const cv = on ? sightPicture(town, i) : null; return S.stamp(cv, 0, 0, cv?.width, cv?.height, on); })();

  /* ---------- Sights and the travel book ---------- */
  const has = (town, i) => G().sights.includes(`${town}:${i}`), seenIn = town => D.sights[town].filter((_, i) => has(town, i)).length;
  /* The big sights themselves work like their signs. */
  const SAME = { sakai: { lighthouse: 1, hall: 2 }, echizen: { shrine: 0, paper: 1 }, tokyo: { gate: 0, hall: 0, pagoda: 0, chefhouse: 2, skytree: 4 }, solingen: { castle: 0, bridge: 1, mill: 2 }, thiers: { pirou: 0, factory: 1, falls: 1, mill: 2, sins: 4 }, sheffield: { bessemer: 0, millstone: 2, mill: 3, bear: 4, glass: 4 } };
  const markAt = (x, y) => map().room ? null : plan(map().town).marks.find(([kind, a, b]) => { const f = S.LM[kind].foot; return !S.LM[kind].sky && y >= b && y < b + f.length && x >= a && x < a + f[0].length && f[y - b][x - a] !== '.'; });
  function sightAt(x, y) {
    if (map().room) return null;
    const list = plan(map().town).sights, hit = list.find(s => s.at[0] === x && s.at[1] === y);
    if (hit) return hit;
    const m = markAt(x, y); if (!m) return null;
    if (m[0] === 'sign') return list.find(s => Math.abs(s.at[0] - x) + Math.abs(s.at[1] - y) < 4);
    const i = SAME[map().town]?.[m[0]];
    return i === undefined ? null : list[i];
  }
  /* Small things in the street. */
  const THINGS = {
    vend: 'Hot coffee, cold tea and corn soup, all in one machine.', bike: 'Somebody trusts this town: the bike is not locked.', truck: 'A small truck, full of empty fish boxes.', phone: 'You pick up the phone. There is only a long tone.', post: 'A letter box. Maybe you should write home one day.', well: 'The water is deep down, and very cold. Good for whetstones.', barrel: 'Empty. It still smells of pickles.', hay: 'Dry straw. Something small runs away in it.', fountain: 'The coins at the bottom are old wishes.', jizo: 'Small stone figures with red bibs. They look after travellers.', stall: 'Everything has its price here.', torii: 'You bow once and walk through the middle. No, beside the middle: the middle is for the gods.', lanterns: 'At night these lanterns glow.', boat: 'The boat moves a little on the water.', teaman: '', smithman: '', carrier: ''
  };
  const thing = kind => say(THINGS[kind] || 'You have a good look at it.');
  async function sightCard(town, i, fresh) {
    const [name, own, text] = D.sights[town][i], all = D.sights[town].length;
    const wait = panelChoice(`<h3>${name}</h3><div class="g-shot" style="width:min(100%, calc(40vh * ${(VIEWS[town][i][2] / VIEWS[town][i][3]).toFixed(3)}))"><img class="g-stampmark${fresh ? ' new' : ''}" src="${stamp(town, i, true)}" alt="Your stamp" /></div><p class="g-own">${own}</p><p>${text}</p>${fresh ? `<p class="g-got">New stamp in your travel book: ${seenIn(town)} of ${all} in ${D.towns[town].name}</p>` : ''}`, fresh ? '' : 'Back', fresh ? 'Keep exploring' : '');
    const cv = sightPicture(town, i), box = document.querySelector('.g-shot'); if (box) { const c = A.canvas(cv.width, cv.height); c.getContext('2d').drawImage(cv, 0, 0); box.prepend(c); }
    await wait;
  }
  async function sight(s) {
    const town = map().town, fresh = !has(town, s.i), t = map().t;
    if (fresh) { G().sights.push(`${town}:${s.i}`); G().stats.sights = (G().stats.sights || 0) + 1; GameMusic.sound('find'); track('sights', {}); }
    el('g-say').hidden = true;
    await sightCard(town, s.i, fresh);
    if (!fresh) return;
    const pay = round(100 * t.pay); earn(pay);
    if (seenIn(town) === D.sights[town].length) { const more = round(600 * t.pay); earn(more); GameMusic.sound('win'); await say(`You have seen every sight in ${t.name}! You receive ${yen(more + pay)} from the tourist office.`); }
    else note(`+${yen(pay)}`);
  }

  async function book(tab = 'sights') {
    const g = G(), count = n => `<b>${n}</b>`;
    for (;;) {
      const total = TOWNS.reduce((n, t) => n + D.sights[t].length, 0), kinds = Object.keys(D.fish).length;
      const pages = {
        sights: ['Sights', () => `<div class="g-sum"><b>Stamps</b><em>${g.sights.length} of ${total}</em>${fill(g.sights.length, total)}</div><p>Look for the small signs and the famous buildings. Every sight gives you a stamp.</p>${TOWNS.map(t => `<h4>${D.towns[t].name}: ${seenIn(t)} of ${D.sights[t].length}</h4><div class="g-stamps">${D.sights[t].map(([name], i) => has(t, i) ? `<button type="button" data-v="s:${t}:${i}"><img src="${stamp(t, i, true)}" alt="" /><small>${name}</small></button>` : `<span><img src="${stamp(t, i, false)}" alt="" /><small>?</small></span>`).join('')}</div>`).join('')}`],
        fish: ['Fish', () => `<div class="g-sum"><b>Fish book</b><em>${Object.keys(g.fish).length} of ${kinds}</em>${fill(Object.keys(g.fish).length, kinds)}</div>${g.flags.rod ? '' : '<p>You need a fishing rod first. In every town somebody stands by the water and has a spare one.</p>'}${TOWNS.map(t => `<h4>${D.towns[t].name}</h4><ul class="g-list">${D.fishOf[t].map(id => { const f = D.fish[id], cm = g.fish[id]; return cm ? `<li class="on"><button type="button" class="g-row" data-v="f:${id}"><img class="g-fish" src="${S.fish(f)}" alt="" /><span>${f.name}<small>${f.own}</small></span><em>${cm} cm</em></button></li>` : `<li class="todo"><img class="g-fish" src="${S.fish(f, true)}" alt="" /><span>?</span></li>`; }).join('')}</ul>`).join('')}`],
        more: ['Cats and more', () => `<h4>Cats: ${g.cats.length} of ${TOWNS.length}</h4><div class="g-stamps cats">${TOWNS.map(t => { const on = g.cats.includes(t); return `<span class="${on ? '' : 'off'}"><canvas width="24" height="18" data-cat="${t}"></canvas><small>${on ? D.cats[t][0] : D.towns[t].name}</small></span>`; }).join('')}</div>
          <h4>Museums</h4><ul class="g-list">${TOWNS.map(t => { const n = (g.halls[t] || []).length; return `<li class="${n >= 4 ? 'on' : 'todo'}"><span>${D.halls[t].name}<small>${D.towns[t].name}</small></span><em>${n >= 4 ? '✓' : `${n} of 4`}</em></li>`; }).join('')}</ul>
          <h4>Local dishes</h4><ul class="g-list">${TOWNS.map(t => { const on = g.ate.includes(t); return `<li class="${on ? 'on' : 'todo'}"><img class="g-dish" src="${dish(D.eat[t].icon, !on)}" alt="" /><span>${on ? D.eat[t].dish : '?'}<small>${D.eat[t].name}, ${D.towns[t].name}</small></span><em>${on ? '✓' : ''}</em></li>`; }).join('')}</ul>
          <h4>Front doors and old knives</h4><ul class="g-list"><li><span>Knives sharpened at front doors</span><em>${g.stats.rounds || 0}</em></li><li><span>Old knives made like new</span><em>${g.stats.rust || 0}</em></li><li><span>Fish caught</span><em>${g.stats.fish || 0}</em></li></ul>`]
      };
      const wait = panelChoice(`<h3>Travel book</h3><div class="g-tabs">${Object.entries(pages).map(([id, [l]]) => `<button type="button" data-v="${id}" aria-pressed="${id === tab}">${l}</button>`).join('')}</div>${pages[tab][1]()}`, 'Back');
      document.querySelectorAll('canvas[data-cat]').forEach(c => c.getContext('2d').drawImage(S.animal('cat', 0, D.cats[c.dataset.cat][1]), 0, 0));
      const v = await wait;
      if (!v) return;
      if (pages[v]) { tab = v; continue; }
      const [what, a, b] = v.split(':');
      if (what === 's') await sightCard(a, +b, false);
      if (what === 'f') { const f = D.fish[a]; await panelChoice(`<h3>${f.name}</h3><div class="g-find"><img class="g-fish big" src="${S.fish(f)}" alt="" /><h3>${f.own}</h3><p>${f.text}</p></div><ul class="g-list"><li><span>Your biggest</span><em>${g.fish[a]} cm</em></li><li><span>Where</span><em>${D.towns[f.town].name}</em></li></ul>`, 'Back'); }
    }
  }

  /* ---------- Districts ---------- */
  let banner = null, nowIn = null;
  const areaName = (town, i) => i < 0 ? [D.towns[town].name, 'town centre'] : D.cities[town].areas[i];
  const known = (town, i) => i < 0 || (G().seen[town] || []).includes(i);
  function arrived() {
    const m = map(); if (m.room) { nowIn = null; return; }
    const i = D.areaAt(m.town, me.x, me.y), key = `${m.town}:${i}`;
    if (key === nowIn) return;
    const first = nowIn === null; nowIn = key;
    const list = G().seen[m.town] ||= [], fresh = i >= 0 && !list.includes(i);
    if (fresh) { list.push(i); GameMusic.sound('count'); }
    if (first && i < 0) return;
    const [name, own] = areaName(m.town, i), b = el('g-place');
    b.innerHTML = `<b>${esc(name)}</b><small>${esc(own)}</small>`; b.hidden = false; b.classList.remove('in'); void b.offsetWidth; b.classList.add('in');
    clearTimeout(banner); banner = setTimeout(() => { b.hidden = true; }, 2600);
  }

  /* ---------- The town map ---------- */
  async function mapWindow() {
    const town = map().town, m = plan(town), t = { ...D.towns[town], town, pal: A.theme(D.towns[town]) }, g = G();
    const pct = (x, y) => `left:${(x + 0.5) / m.w * 100}%;top:${(y + 0.5) / m.h * 100}%`;
    const doorOf = kind => Object.entries(m.doors).find(([, k]) => k === kind)[0].split(',').map(Number);
    const [hx, hy] = map().room ? doorOf(map().room) : [me.x, me.y];
    const open = (x, y) => known(town, D.areaAt(town, x, y));
    const PIN = { forge: 'anvil', shop: 'yen', kitchen: 'knives', station: 'walk', museum: 'seals', cafe: 'cafe' };
    const places = Object.values(m.doors).map(kind => ({ kind, at: doorOf(kind), name: placeName(town, kind) })).filter(p => open(...p.at));
    const sights = m.sights.filter(s => open(...s.at)).map(s => ({ ...s, name: has(town, s.i) ? D.sights[town][s.i][0] : 'Something to see', on: has(town, s.i) }));
    const folk = api.townMap(town).people.filter(p => !p.animal && p.role !== 'walker' && open(...p.at));
    const inside = { forge: 'master', kitchen: 'cook' }, extra = kind => inside[kind] && api.storyWaits(inside[kind]) ? ' <b class="g-sign red">!</b>' : '';
    const hidden = m.areas.filter((a, i) => !known(town, i)).length;
    const row = (v, pic, name, small, mark = '') => `<button type="button" class="g-row" data-v="${v}">${pic}<span>${esc(name)}${mark}<small>${esc(small)}</small></span></button>`;
    const where = (x, y) => areaName(town, D.areaAt(town, x, y))[0];
    const wait = panelChoice(`<h3>${t.name}${t.kanji ? ` <span lang="ja">${t.kanji}</span>` : ''}</h3><div class="g-plan" style="aspect-ratio:${m.w}/${m.h}"><canvas width="${m.w * T}" height="${m.h * T}"></canvas>
      ${places.map(p => `<button type="button" class="pin" title="${esc(p.name)}" aria-label="${esc(p.name)}" data-v="${p.at}" style="${pct(p.at[0], m.b[p.kind][1] + 1.6)}">${icon(PIN[p.kind])}</button>`).join('')}
      ${sights.map(s => `<button type="button" class="pin star${s.on ? ' on' : ''}" title="${esc(s.name)}" aria-label="${esc(s.name)}" data-v="${s.at}" style="${pct(...s.at)}">${s.on ? '★' : '?'}</button>`).join('')}
      ${folk.filter(p => p.mark).map(p => `<button type="button" class="pin who" title="${esc(p.name)}" aria-label="${esc(p.name)}" data-v="${p.at}" style="${pct(p.at[0], p.at[1] - 1)}">${p.mark === '?' ? '?' : '!'}</button>`).join('')}
      <span class="you" style="${pct(hx, hy)}">You</span></div>
      <p>${hidden ? `${hidden} part${hidden > 1 ? 's' : ''} of this town you have not seen yet. Walk there to take away the clouds.` : escapeHtml(D.towns[town].about)}</p>
      <h4>Places</h4><div class="g-rows">${places.map(p => row(p.at, icon(PIN[p.kind]), p.name, where(...p.at), extra(p.kind))).join('')}</div>
      ${sights.length ? `<h4>Sights: ${seenIn(town)} of ${D.sights[town].length}</h4><div class="g-rows">${sights.map(s => row(s.at, `<i class="g-dot${s.on ? ' on' : ''}">${s.on ? '★' : '?'}</i>`, s.name, where(...s.at))).join('')}</div>` : ''}
      <h4>People</h4><div class="g-rows">${folk.map((p, i) => row(p.at, `<canvas class="g-head" width="16" height="16" data-n="${i}"></canvas>`, p.name, where(...p.at), p.mark ? ` <b class="g-sign${p.mark === '?' ? ' ok' : p.mark === 's' ? ' red' : ''}">${p.mark === '?' ? '?' : '!'}</b>` : '')).join('')}</div>`, 'Back');
    const c = document.querySelector('.g-plan canvas').getContext('2d');
    c.drawImage(api.base(town), 0, 0);
    standing(c, m, t, 0, 0, 0, m.w, m.h).sort((a, b) => a[0] - b[0]).forEach(([, f]) => f());
    // Clouds over everything that is still new.
    const shut = Array.from({ length: m.h }, (_, y) => Array.from({ length: m.w }, (_, x) => !open(x, y)));
    for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) if (shut[y][x]) { c.fillStyle = '#e9e2d2'; c.fillRect(x * T, y * T, T, T); }
    for (let y = 0; y < m.h; y += 2) for (let x = 0; x < m.w; x += 2) if (shut[y][x]) { const k = hash(`${x},${y}`); c.fillStyle = ['#f4eee0', '#ded5c2', '#efe8d8'][k % 3]; c.beginPath(); c.arc(x * T + 8 + k % 9, y * T + 8 + (k >>> 5) % 9, 16 + k % 9, 0, 7); c.fill(); }
    document.querySelectorAll('.g-head[data-n]').forEach(h => h.getContext('2d').drawImage(A.person(folk[+h.dataset.n].look, 'down'), 0, 0));
    const v = await wait;
    if (!v) return false;
    const [x, y] = v.split(',').map(Number);
    api.walkTo(x, y);
    return true;
  }

  /* The small map beside the screen on a computer. */
  let miniKey = '', miniPic = null;
  function mini(cv) {
    if (!cv.offsetParent || !G()) return;
    const m = map(), town = m.town, p = plan(town), K = 4, seen = G().seen[town] || [], key = `${town}${seen.length}${api.dark() > 0.5}`;
    if (key !== miniKey) {
      miniKey = key; miniPic = A.canvas(p.w * K, p.h * K); const c = miniPic.getContext('2d'); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
      const full = A.canvas(p.w * T, p.h * T), f = full.getContext('2d'), t = api.townMap(town).t; f.drawImage(api.base(town), 0, 0); standing(f, p, t, 0, 0, 0, p.w, p.h).sort((a, b) => a[0] - b[0]).forEach(([, d]) => d()); c.drawImage(full, 0, 0, p.w * K, p.h * K);
      for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) if (!known(town, D.areaAt(town, x, y))) { c.fillStyle = (x + y) % 2 ? '#e9e2d2' : '#e2dac8'; c.fillRect(x * K, y * K, K, K); }
      cv.width = p.w * K; cv.height = p.h * K;
    }
    const c = cv.getContext('2d'), dot = (x, y, col, n = 7) => { c.fillStyle = '#2b2430'; c.fillRect(x * K + 2 - (n >> 1) - 1, y * K + 2 - (n >> 1) - 1, n + 2, n + 2); c.fillStyle = col; c.fillRect(x * K + 2 - (n >> 1), y * K + 2 - (n >> 1), n, n); };
    c.drawImage(miniPic, 0, 0);
    api.townMap(town).people.forEach(q => { if (q.mark && known(town, D.areaAt(town, ...q.at))) dot(...q.at, q.mark === '?' ? '#a8e0a0' : q.mark === 's' ? '#ff8a78' : '#f8c860', 5); });
    const [hx, hy] = m.room ? Object.entries(p.doors).find(([, k]) => k === m.room)[0].split(',').map(Number) : [me.x, me.y];
    dot(hx, hy, Math.floor(performance.now() / 500) % 2 || calm.matches ? '#e8402c' : '#ffffff');
    // When there is little room, the map shows the part around the chef.
    cv.style.objectPosition = `${Math.round(hx / p.w * 100)}% ${Math.round(hy / p.h * 100)}%`;
  }

  /* What is left to do today, beside the screen. */
  function daily() {
    const town = map().town, left = doorsToday(town).filter(i => waiting(town, i)).length, old = (G().day.old || {})[town];
    return `<b>In ${D.towns[town].name}</b><span class="${left ? '' : 'on'}">Front doors to sharpen for<em>${left || '✓'}</em></span><span class="${old ? 'on' : ''}">An old knife at the stall<em>${old ? '✓' : '1'}</em></span><span class="${seenIn(town) === D.sights[town].length ? 'on' : ''}">Sights<em>${seenIn(town)}/${D.sights[town].length}</em></span><b>Quests of the day</b>${api.today().map(d => `<span class="${d.done ? 'on' : ''}">${d.text}<em>${d.done ? '✓' : `${d.now}/${d.goal}`}</em></span>`).join('')}`;
  }

  /* ---------- Fishing ---------- */
  const WATER = {
    sakai: { sky: ['#8cc0e4', '#f4e8d4'], water: ['#6aa8c4', '#2a5a80'], hills: ['#a4b4c0', '#7c8c9c'], sea: true }, echizen: { sky: ['#a8cce0', '#e8f0e8'], water: ['#5ca0a8', '#24586a'], hills: ['#8aa4a8', '#4a7a5c'] }, seki: { sky: ['#9cc4dc', '#f8e4cc'], water: ['#60a4b0', '#245a72'], hills: ['#9aac98', '#b87848'] }, sanjo: { sky: ['#c4d4e0', '#eef4f8'], water: ['#6c98b0', '#2c506c'], hills: ['#e4ecf2', '#8ca4a8'], snow: true },
    tokyo: { sky: ['#94bce0', '#f8dccc'], water: ['#6498b4', '#264c70'], hills: ['#9cacbc', '#74849a'], sea: true }, solingen: { sky: ['#a8ccdc', '#eef0dc'], water: ['#6a9c90', '#2c5850'], hills: ['#8cac80', '#4c7c48'] }, thiers: { sky: ['#9cc8e4', '#f4ecd0'], water: ['#68a49c', '#285c5c'], hills: ['#98a8b0', '#5c8a50'] }, sheffield: { sky: ['#b4c4d0', '#e4e8e0'], water: ['#70908c', '#30504c'], hills: ['#a890a8', '#688058'] }
  };
  async function water() {
    const g = G();
    if (!g.flags.rod) { await say('The water is clear. Something moves down there! You need a fishing rod. Somebody by the water will have one.'); return; }
    if (await ask('A good spot. Do you want to fish here?', '', ['Cast the line'], 'Not now') === null) return;
    const town = map().town, list = D.fishOf[town].map(id => D.fish[id]), t = map().t;
    for (;;) {
      let n = Math.random() * list.reduce((a, f) => a + f.often, 0), f = list.find(x => (n -= x.often) < 0) || list[0];
      const wanted = D.quests.find(q => q.type === 'catch' && q.town === town && api.active(q) && !api.ready(q));
      if (wanted && Math.random() < 0.3) f = D.fish[wanted.args[0]];
      const k = Math.random() ** 1.5, cm = Math.round(f.size[0] + (f.size[1] - f.size[0]) * k), img = new Image(); img.src = S.fish(f);
      const q = await craft('fish', `Fishing in ${t.name}`, { pull: f.pull * (0.9 + k * 0.25), size: Math.min(1, cm / 90), img, place: { ...WATER[town], dark: api.dark() } });
      if (!q) { if (await ask('It got away!', '', ['Try again'], 'Stop') === null) return; continue; }
      const best = g.fish[f.id] || 0; g.fish[f.id] = Math.max(best, cm); g.stats.fish = (g.stats.fish || 0) + 1;
      track('fish', { id: f.id }); save();
      const worth = round(f.yen * (0.7 + k * 0.8) * t.pay, 10);
      const v = await panelChoice(`<h3>${!best ? 'New in your fish book!' : cm > best ? 'Your biggest one!' : 'Got one!'}</h3><div class="g-find"><img class="g-fish big" src="${S.fish(f)}" alt="" /><h3>${f.name}, ${cm} cm</h3><p>${f.text}</p></div><div class="g-menu"><button type="button" class="g-main" data-v="cut">Clean it with a knife, then sell it</button><button type="button" data-v="sell">Sell it whole for ${yen(worth)}</button><button type="button" data-v="free">Let it go</button></div>`, '', '');
      if (v === 'cut') {
        api.scene({ kind: 'order', food: f.tag === 'eel' ? 'eel' : 'fish' });
        await say(`${f.name}. Which knife?`, '', true);
        const r = await cut(f.tag, { icon: f.tag === 'eel' ? 'eel' : 'fish' }, 1, 'Sell it whole');
        const pay = r ? round(worth * (0.5 + r.pts / 62), 10) : worth; earn(pay);
        await say(r ? `${api.verdict(r)} ${r.pts >= 31 ? 'Somebody buys it at once' : 'Nobody wants to pay much for that'}: ${yen(pay)}.` : `You sell it whole for ${yen(pay)}.`);
        api.scene(null);
      } else if (v === 'sell') { earn(worth); await say(`You sell it for ${yen(worth)}.`); } else await say('It hits the water, and it is gone.');
      await api.checkGoals();
      if (await ask('Fish again?', '', ['Cast the line'], 'Stop') === null) return;
    }
  }
  const rod = async () => { G().flags.rod = true; GameMusic.sound('find'); await say('You receive a fishing rod! Stand at any water and use it: rivers, ponds or the sea.'); };
  async function fisher(p) {
    if (!G().flags.rod) { await say('Do you want to fish too? I have a spare rod. Take it!', p.name); await rod(); return; }
    const miss = D.fishOf[map().town].filter(id => !G().fish[id]);
    await say(miss.length ? `${map().t.folk[p.i]} There are ${miss.length} kinds of fish here that you have never caught.` : 'You have caught every fish that lives here. What do I do now?', p.name);
  }

  /* ---------- Old knives ---------- */
  async function dealer(p) {
    const g = G(), town = map().town, day = api.today() && (g.day.old ||= {});
    if (day[town]) { await say('That was the last one for today. Tomorrow I will have another old knife.', p.name); return; }
    const ids = Object.keys(D.knives).filter(k => D.knives[k].price > 0 && !D.knives[k].base && D.knives[k].at.includes(town) && !api.lockedBy(D.knives[k])), id = ids[hash(`${g.day.d}${town}old`) % ids.length];
    const price = D.knives[id].price, cost = round(price * 0.3), old = `x-old-${id}`;
    D.knives[old] ||= { art: D.knives[id].art || [id, ''], rust: true, m: {}, at: [], price: 0 };
    el('g-say').hidden = true;
    const ok = await panelChoice(`<h3>An old knife</h3><div class="g-find">${knifeImg(old, 128)}<h3>${esc(knifeName(id))}</h3><p>${pick(['“It was in a box with wet newspapers.”', '“My neighbour used it in the garden.”', '“Nobody has loved it for thirty years.”'])}</p></div>${cards([['yen', `${yen(cost)}, rust and all`, `A new one costs ${yen(price)}.`], ['stone', 'Rub, then sharpen', 'The better you work, the more it is worth.']])}<div class="g-menu"><button type="button" class="g-main" data-v="ok">Buy it</button></div>`, 'Not today');
    if (ok !== 'ok') return;
    if (g.yen < cost) { await say(`It costs ${yen(cost)}. Come back when you have it.`, p.name); return; }
    g.yen -= cost; day[town] = 1; hud(); save();
    const a = await craft('rub', 'Rub away the rust', { img: await A.bigKnife(id) });
    await say('There is good steel under all that. Now the edge.', p.name);
    const b = await strokes(0.95, api.bestStone(30), id), q = (a + b) / 2, worth = round(price * (0.34 + 0.42 * q));
    g.stats.rust = (g.stats.rust || 0) + 1; track('rust', {});
    el('g-say').hidden = true; GameMusic.sound('find');
    const mine = id in g.knives, room = Object.keys(g.knives).length < api.capacity();
    const v = await panelChoice(`<h3>${q >= 0.85 ? 'Like new!' : 'Good work!'}</h3><div class="g-find">${knifeImg(id, 128)}<h3>${esc(knifeName(id))}</h3><p>${mine ? 'You already have one of these.' : room ? 'Keep it, or sell it to the next cook?' : 'Your roll is full, so you can only sell it.'}</p></div><div class="g-menu"><button type="button" data-v="sell">Sell it for ${yen(worth)}</button>${mine || !room ? '' : '<button type="button" data-v="keep">Put it in my roll</button>'}</div>`, '', '');
    if (v === 'keep') { g.knives[id] = Math.round(50 + 25 * q); note(`${knifeName(id)} is in your roll`); } else { earn(worth); await say(`Sold for ${yen(worth)}. That is ${yen(Math.max(0, worth - cost))} more than you paid.`, p.name); }
  }

  /* ---------- Front doors ---------- */
  const doorsToday = town => { api.today(); const n = plan(town).houses.length, out = []; let s = hash(`${G().day.d}${town}doors`); while (out.length < 3) { s = hash(s, 11); const k = s % n; if (!out.includes(k)) out.push(k); } return out; };
  const waiting = (town, i) => doorsToday(town).includes(i) && !(G().day.doors?.[town] || []).includes(i);
  async function door(x, y) {
    const g = G(), town = map().town, h = plan(town).houses.find(d => d.at[0] === x && d.at[1] === y), t = map().t;
    if (!h) return;
    if (!waiting(town, h.i)) { const l = D.doors[t.west ? 'west' : 'east']; await say(`Knock, knock. ${(g.day.doors?.[town] || []).includes(h.i) ? 'A voice calls: “It cuts like a dream. Thank you again!”' : l[hash(`${g.day.d}${h.i}${town}`) % l.length]}`); return; }
    const who = { name: pick(['Neighbour', 'Grandmother', 'Young father', 'Old man', 'Student']), look: api.folkLook(`${town}${h.i}${g.day.d}`, h.i % 2) };
    api.face(who.name, who.look); api.scene({ kind: 'order', look: who.look });
    const yes = await ask(pick(D.callers), who.name, ['Sharpen it'], 'Not now');
    if (yes === null) { api.scene(null); return; }
    const knife = pick(['santoku', 'petty', 'nakiri', 'gyuto', 'bunka']), rank = api.rankOf().n;
    const pct = await strokes(api.level(town), api.bestStone(50), knife, { job: 'grind' });
    (g.day.doors ||= {})[town] = [...(g.day.doors[town] || []), h.i]; g.stats.rounds = (g.stats.rounds || 0) + 1;
    if (pct >= 0.9) g.stats.perfect++;
    track('round', { pct });
    const pay = round((110 + 240 * pct) * t.pay, 10), left = 3 - g.day.doors[town].length; earn(pay);
    await say(`${pct >= 0.9 ? 'Oh! It falls through the tomato by itself.' : pct >= 0.6 ? 'So much better. Thank you!' : 'Well, it is a little better.'} ${yen(pay)}, and a cup of tea.`, who.name);
    api.scene(null);
    if (!left) { const more = round(250 * t.pay); earn(more); await say(`That was the last door in ${t.name} today. The whole street gives you ${yen(more)} extra!`); } else note(`${left} more door${left > 1 ? 's' : ''} in ${t.name} today`);
    await api.ranked(rank);
  }

  /* ---------- Museums and places to eat ---------- */
  async function curator(p) {
    if (await api.favours(p)) return;
    const n = (G().halls[map().town] || []).length;
    await say(n >= 4 ? 'You have read every sign. Come back any time!' : `Welcome to the ${D.halls[map().town].name}! Look into the glass cases. You have seen ${n} of 4.`, p.name);
  }
  async function exhibit(n) {
    const g = G(), town = map().town, [id, title, text] = D.halls[town].show[n], list = g.halls[town] ||= [], fresh = !list.includes(n), page = id && api.codexPage(id);
    if (fresh) { list.push(n); GameMusic.sound('count'); track('hall', {}); }
    el('g-say').hidden = true;
    for (;;) {
      const v = await panelChoice(`<h3>${title}</h3><div class="g-find">${id ? `${knifeImg(id, 128)}<h3>${esc(knifeName(id))}</h3>` : `<img class="g-old" src="${relic(town)}" alt="" />`}<p>${text}</p></div>${page ? '<div class="g-menu"><button type="button" data-v="page">Open it in the Codex</button></div>' : ''}`, 'Back');
      if (v !== 'page') break;
      api.openCodex(id); await api.modalClosed();
    }
    if (fresh && list.length === 4) { const pay = round(400 * map().t.pay); earn(pay); await say(`You have seen everything in the ${D.halls[town].name}. The curator gives you ${yen(pay)} for your interest.`); }
  }
  const MEAL = 6;
  async function host(p) {
    const g = G(), town = map().town, e = D.eat[town];
    if (await api.favours(p)) return;
    if (g.fed >= MEAL) { await say('You just ate! Cut something first, and then come back.', p.name); return; }
    el('g-say').hidden = true;
    const v = await panelChoice(`<h3>${e.name}</h3><div class="g-find"><img class="g-dish big" src="${dish(e.icon)}" alt="" /><h3>${e.dish}</h3><p class="g-own">${e.jp}</p><p>${e.text}</p></div>${cards([['knives', `The next ${MEAL} foods you cut`, 'Your hands are calm: the line is easier, and every food scores 4 more.']])}<div class="g-menu"><button type="button" class="g-main" data-v="ok">Eat it for ${yen(e.price)}</button></div>`, 'Not hungry');
    if (v !== 'ok') return;
    if (g.yen < e.price) { await say(`That is ${yen(e.price)}. Come back when you have it. I will keep one warm.`, p.name); return; }
    g.yen -= e.price; g.fed = MEAL; if (!g.ate.includes(town)) g.ate.push(town);
    GameMusic.sound('find'); hud(); track('meal', {});
    await say(`Delicious! The next ${MEAL} foods you cut are easier, and they score more.`);
    await api.favours(p);
  }

  /* ---------- Cats, animals, walkers ---------- */
  async function cat(p) {
    const g = G(), town = map().town, [name, , line] = D.cats[town];
    if (g.cats.includes(town)) { await say(`${name} purrs. ${line}`); return; }
    g.cats.push(town); GameMusic.sound('find'); track('cat', {});
    const pay = round(150 * map().t.pay); earn(pay);
    await say(`You found ${name}, the cat of ${map().t.name}!`);
    await say(`${line} A shiny coin lies under one paw: ${yen(pay)}.`);
  }
  const SOUNDS = { cow: 'Moo. She goes on chewing.', sheep: 'Baa. It looks at you as if you were late.' };
  const walker = p => { api.face(p.name, p.look); return say(p.line, p.name); };
  const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
  function step(dt) {
    const m = map(); if (m.room) return;
    for (const p of m.people) {
      if (p.role !== 'walker') continue;
      if (p.go > 0) { p.go = Math.max(0, p.go - dt * 0.045); continue; }
      const near = Math.abs(p.at[0] - me.x) + Math.abs(p.at[1] - me.y) <= 1;
      if ((p.wait -= dt) > 0 || near) continue;
      const free = d => { const a = p.at[0] + DIRS[d][0], b = p.at[1] + DIRS[d][1]; return WALK.has(m.g[b]?.[a]) && Math.abs(a - p.home[0]) < 7 && Math.abs(b - p.home[1]) < 6 && !api.personAt(a, b) && !(a === me.x && b === me.y) && !m.doors[`${a},${b - 1}`] && m.g[b - 1]?.[a] !== 'N'; };
      const d = Math.random() < 0.72 && free(p.dir) ? p.dir : pick(Object.keys(DIRS).filter(free));
      if (!d || Math.random() < 0.16) { p.wait = 700 + Math.random() * 2600; if (Math.random() < 0.5) p.dir = pick(Object.keys(DIRS)); continue; }
      p.dir = d; p.at = [p.at[0] + DIRS[d][0], p.at[1] + DIRS[d][1]]; p.go = T; p.step = p.step === 1 ? 2 : 1; p.wait = 0;
    }
  }
  /* The chef walks into somebody: they change places. */
  function swap(p, x, y) { const d = Object.keys(DIRS).find(k => DIRS[k][0] === x - p.at[0] && DIRS[k][1] === y - p.at[1]); p.dir = d || p.dir; p.at = [x, y]; p.go = T; p.wait = 500; }

  const birds = {};
  function draw(ctx, things, now, cx, cy, VW, VH) {
    const m = map(), id = m.town, x0 = Math.floor(cx / T), y0 = Math.floor(cy / T), x1 = Math.ceil((cx + VW) / T), y1 = Math.ceil((cy + VH) / T);
    things.push(...standing(ctx, m, m.t, now, x0, y0, x1, y1 + 7));
    const still = calm.matches, shade = (x, y, w) => { ctx.fillStyle = 'rgba(30,24,50,0.2)'; ctx.fillRect(x, y, w, 3); };
    m.people.forEach(p => { if (!p.animal) return; const [x, y] = p.at, f = Math.floor(now / 900 + x) % 4 === 0 ? 1 : 0; things.push([y * T, () => { shade(x * T + 1, y * T + 13, 16); ctx.drawImage(S.animal(p.animal, still ? 0 : f, p.coat || 0), x * T - 3, y * T - 2); }]); });
    m.critters.forEach(([kind, x, y], i) => {
      if (kind === 'swan') { const a = x * T + (still ? 0 : Math.round(Math.sin(now / 2600 + i * 2) * 10)); things.push([y * T, () => { ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fillRect(a + 2, y * T + 14, 20, 1); ctx.drawImage(S.animal('swan'), a, y * T); }]); }
      if (kind === 'bird') for (let k = 0; k < 3; k++) {
        const key = `${id}${i}${k}`, b = birds[key] ||= { fly: 0 }, bx = x * T + k * 11 - 8, by = y * T + (k % 2) * 7, d = Math.hypot(me.px + 8 - bx, me.py + 8 - by);
        if (!b.fly && d < 30) b.fly = now; const s = b.fly ? (now - b.fly) / 1000 : 0; if (b.fly && s > 16 && d > 90) b.fly = 0;
        if (b.fly && s > 2.2) continue;
        things.push([b.fly ? 1.8e4 : y * T, () => ctx.drawImage(S.animal('bird', b.fly && Math.floor(s * 12) % 2 ? 1 : 0), Math.round(bx + s * 70 * (k % 2 ? 1 : -1)), Math.round(by - s * 80 + (b.fly || still ? 0 : Math.abs(Math.sin(now / 260 + k * 2)) > 0.96 ? -1 : 0)))]);
      }
    });
    // Steam over the hot spring.
    if (id === 'sanjo') for (let i = 0; i < 6; i++) { const k = still ? i / 6 : (now / 3800 + i / 6) % 1; things.push([1.2e4, () => { ctx.fillStyle = `rgba(255,255,255,${0.32 * (1 - k)})`; const r = 3 + Math.round(k * 7); ctx.fillRect(52.5 * T + i * 13 - r + Math.round(Math.sin(k * 6 + i) * 4), 33 * T - Math.round(k * 40) - r, r * 2, r * 2); }]); }
  }
  /* What shines in the dark: [from the left, from the top, how far, colour]. */
  const SHINE = { lanterns: [[14, 20, 26], [42, 24, 30], [70, 20, 26]], lighthouse: [[20, 17, 74, '150,255,190']], ukai: [[60, 6, 62, '255,150,60']], gate: [[48, 50, 54, '255,120,70']], yakata: [[20, 18, 34], [56, 18, 34]], skytree: [[36, 60, 46, '150,200,255'], [36, 98, 54, '150,200,255']], vend: [[9, 12, 26, '190,220,255']], phone: [[10, 18, 26]], chefhouse: [[44, 140, 52]], castle: [[68, 82, 70]], glass: [[80, 34, 78, '170,230,220']], stall: [[18, 18, 26]], factory: [[72, 88, 60, '255,150,70']], hall: [[72, 66, 58]], pirou: [[56, 74, 50]] };
  function lights(x0, y0, x1, y1) {
    const out = [];
    plan(map().town).marks.forEach(([kind, x, y]) => { if (!SHINE[kind]) return; const [a, b, w, h] = box(kind, x, y); if (a > x1 + 80 || a + w < x0 - 80 || b > y1 + 80 || b + h < y0 - 80) return; SHINE[kind].forEach(([p, q, r, c]) => out.push([a + p, b + q, r, c])); });
    return out;
  }
  /* A knife sign over the doors where somebody waits. */
  function signs(ctx, now, x0, y0, x1, y1) {
    const m = map(), up = calm.matches ? 0 : Math.floor(now / 450) % 2;
    m.houses.forEach(h => { const [x, y] = h.at; if (x < x0 - 1 || x > x1 || y < y0 - 2 || y > y1 + 2 || !waiting(m.town, h.i)) return; const a = x * T - 1, b = y * T - 24 - up, r = (p, q, w, v, c) => { ctx.fillStyle = c; ctx.fillRect(a + p, b + q, w, v); }; r(0, 0, 18, 13, '#2b2430'); r(1, 1, 16, 11, '#fbf6ea'); r(7, 13, 4, 2, '#2b2430'); r(8, 12, 2, 2, '#fbf6ea'); r(3, 6, 5, 2, '#7a5232'); r(8, 5, 7, 3, '#8a929a'); r(8, 5, 6, 1, '#c8d0d8'); });
  }

  /* ---------- Small pictures: food and things in glass cases ---------- */
  const small = {};
  function pixels(key, w, h, paint, dark) {
    const id = key + (dark ? '-' : ''); if (small[id]) return small[id];
    const cv = A.canvas(w, h), c = cv.getContext('2d', { willReadFrequently: true }), r = (x, y, a, b, col) => { c.fillStyle = col; c.fillRect(x, y, a, b); }, o = (x, y, a, b, col) => { r(x + 1, y, a - 2, b, col); r(x, y + 1, a, b - 2, col); };
    paint(r, o);
    const d = c.getImageData(0, 0, w, h).data, on = (x, y) => x >= 0 && y >= 0 && x < w && y < h && d[(y * w + x) * 4 + 3] > 0;
    if (dark) { c.globalCompositeOperation = 'source-in'; c.fillStyle = '#c4b49c'; c.fillRect(0, 0, w, h); c.globalCompositeOperation = 'source-over'; }
    c.fillStyle = dark ? '#9a8a74' : '#2b2430'; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (!on(x, y) && (on(x - 1, y) || on(x + 1, y) || on(x, y - 1) || on(x, y + 1))) c.fillRect(x, y, 1, 1);
    return small[id] = cv.toDataURL();
  }
  const DISH = {
    tea: (r, o) => { o(4, 8, 16, 12, '#4a4440'); r(5, 9, 14, 3, '#7ab04a'); r(7, 9, 6, 1, '#a8d070'); r(7, 20, 10, 2, '#3a3430'); o(23, 14, 10, 7, '#f4a8b8'); r(25, 15, 3, 1, '#ffd8e0'); r(21, 21, 14, 2, '#c89860'); r(7, 4, 1, 3, '#ffffff'); r(13, 3, 1, 4, '#ffffff'); },
    soba: (r, o) => { o(3, 11, 30, 11, '#7a3a2c'); r(5, 12, 26, 4, '#a89878'); for (let i = 0; i < 9; i++) r(5 + i * 3, 12 + i % 2, 2, 3, '#8a7a5c'); o(12, 8, 11, 6, '#f8f6ee'); r(14, 7, 6, 2, '#ffffff'); r(23, 11, 2, 2, '#5a9a40'); r(26, 12, 2, 1, '#5a9a40'); r(8, 11, 4, 1, '#c8a080'); },
    unadon: (r, o) => { o(4, 8, 28, 14, '#3a2420'); r(6, 9, 24, 5, '#fbf8ee'); r(7, 7, 9, 6, '#8a4a20'); r(18, 7, 10, 6, '#8a4a20'); r(7, 7, 9, 1, '#c87838'); r(18, 7, 10, 1, '#c87838'); [9, 12, 20, 24].forEach(x => r(x, 8, 1, 4, '#5e3014')); r(6, 16, 24, 1, '#b8443c'); },
    curry: (r, o) => { o(3, 9, 30, 13, '#f4f0e4'); r(3, 13, 30, 2, '#c8392c'); r(5, 9, 26, 4, '#a8682c'); r(8, 8, 9, 3, '#c8843c'); r(20, 9, 4, 3, '#e8a040'); r(25, 8, 3, 3, '#f0d890'); r(12, 10, 3, 2, '#e8683c'); r(10, 3, 1, 4, '#ffffff'); r(18, 2, 1, 5, '#ffffff'); r(25, 3, 1, 4, '#ffffff'); },
    sushi: (r) => { r(1, 19, 34, 3, '#a87848'); [[3, '#e86a48'], [13, '#b83848'], [23, '#f0c850']].forEach(([x, a]) => { r(x, 14, 9, 5, '#fbf8ee'); r(x - 1, 10, 11, 4, a); r(x, 10, 9, 1, '#ffffff44'); r(x + 2, 11, 1, 3, '#ffffff88'); r(x + 6, 11, 1, 3, '#ffffff88'); }); r(32, 15, 3, 3, '#8ac070'); },
    waffle: (r, o) => { o(2, 17, 32, 5, '#f4f1ea'); o(5, 9, 24, 9, '#d8984c'); for (let x = 7; x < 28; x += 4) r(x, 10, 2, 7, '#b87430'); r(6, 13, 22, 1, '#b87430'); o(11, 4, 12, 7, '#ffffff'); [[9, 9], [22, 8], [16, 3], [25, 11]].forEach(([x, y]) => { r(x, y, 3, 3, '#b81c34'); r(x, y, 1, 1, '#f08a98'); }); },
    truffade: (r, o) => { o(2, 9, 26, 13, '#3a3a40'); r(28, 13, 8, 3, '#3a3a40'); r(4, 10, 22, 9, '#f0cc60'); [[6, 11], [13, 10], [20, 12], [9, 15], [17, 15]].forEach(([x, y]) => { r(x, y, 5, 3, '#e0a83c'); r(x, y, 4, 1, '#fbe8a0'); }); r(24, 11, 1, 8, '#fff4c0'); r(12, 4, 1, 4, '#ffffff'); r(19, 3, 1, 5, '#ffffff'); },
    pie: (r, o) => { o(4, 11, 28, 11, '#c8843c'); r(2, 9, 32, 5, '#e0a450'); for (let x = 3; x < 33; x += 4) r(x, 12, 2, 2, '#a86428'); r(6, 6, 24, 4, '#e0a450'); r(9, 5, 18, 2, '#f0c070'); r(16, 6, 4, 2, '#7a3a1c'); r(7, 17, 22, 1, '#a86428'); r(17, 1, 1, 4, '#ffffff'); }
  };
  const dish = (kind, dark) => pixels(`d-${kind}`, 36, 24, DISH[kind], dark);
  const RELIC = {
    sakai: r => { r(8, 16, 24, 12, '#c4ccd4'); r(8, 26, 24, 2, '#8a929a'); r(32, 18, 3, 6, '#2b2823'); r(35, 17, 13, 7, '#9a6642'); r(14, 19, 6, 5, '#b8443c'); r(16, 20, 2, 3, '#f4ead0'); },
    echizen: r => { r(36, 18, 4, 14, '#9a6642'); for (let i = 0; i < 24; i++) { const y = 18 - Math.round(11 * Math.sin(i / 24 * 2.6)); r(37 - i, y, 2, 5, i % 2 ? '#c4ccd4' : '#b0b8c0'); } },
    seki: r => { for (let i = 0; i < 40; i++) r(4 + i, 20 - Math.round(5 * Math.sin(i / 40 * 3.1)), 1, 4, i % 7 < 3 ? '#e4eaee' : '#c0c8d0'); r(43, 16, 2, 11, '#c8a040'); for (let i = 0; i < 9; i++) r(45 + (i % 9), 20, 1, 4, i % 2 ? '#2b2430' : '#f0ece4'); },
    sanjo: r => { [[10, 8], [22, 6], [34, 9]].forEach(([x, y]) => { r(x - 2, y, 7, 3, '#5a5458'); r(x, y + 3, 3, 16, '#7a7478'); r(x + 1, y + 19, 1, 4, '#7a7478'); r(x, y + 3, 1, 15, '#a09a9e'); }); },
    tokyo: r => r(0, 0, 0, 0, '#000'),
    solingen: r => { for (let i = 0; i < 3; i++) { r(8, 8 + i * 8, 26, 4, '#c4ccd4'); r(8, 8 + i * 8, 26, 1, '#f0f4f8'); r(34, 7 + i * 8, 3, 6, '#8a929a'); r(37, 8 + i * 8, 12, 4, '#33302e'); } },
    thiers: r => { r(26, 6, 22, 22, '#b8a078'); r(24, 9, 26, 16, '#b8a078'); r(34, 14, 6, 6, '#6a5a3c'); r(4, 16, 24, 4, '#7a5232'); r(2, 20, 4, 9, '#5a3a28'); r(20, 20, 4, 9, '#5a3a28'); r(6, 12, 12, 4, '#e0b840'); },
    sheffield: r => { r(16, 6, 18, 22, '#b06a48'); r(14, 10, 22, 14, '#b06a48'); r(18, 4, 14, 4, '#8a4c34'); r(19, 5, 12, 2, '#f8a038'); r(18, 10, 2, 14, '#d08a64'); r(21, 2, 1, 2, '#f8d060'); r(28, 1, 1, 3, '#f8d060'); }
  };
  const relic = town => pixels(`r-${town}`, 56, 34, RELIC[town]);

  /* Which way to the nearest sight you have not seen: for the one who knows the way. */
  async function guide(p) {
    const town = map().town, left = plan(town).sights.filter(s => !has(town, s.i)).sort((a, b) => Math.hypot(a.at[0] - me.x, a.at[1] - me.y) - Math.hypot(b.at[0] - me.x, b.at[1] - me.y))[0];
    if (!left) { await say(G().cats.includes(town) ? 'You have seen everything here. Even the cat!' : `You have seen every sight! But have you met our cat? ${map().t.folk[p.i]}`, p.name); return; }
    const dx = left.at[0] - me.x, dy = left.at[1] - me.y, way = `${Math.abs(dy) > Math.abs(dx) * 0.4 ? dy < 0 ? 'north' : 'south' : ''}${Math.abs(dx) > Math.abs(dy) * 0.4 ? dx < 0 ? 'west' : 'east' : ''}`, area = areaName(town, D.areaAt(town, ...left.at))[0];
    await say(`${map().t.folk[p.i]} Go ${way || 'on'} from here, to ${area === D.towns[town].name ? 'the centre' : area}. There is something you should see!`, p.name);
  }

  /* Once, for everybody who played before 6.0. */
  async function news() {
    G().flags.cities = true;
    await panelChoice(`<h3>The towns have grown!</h3><p>Your old streets are still in the middle, and everything you have done is saved. But now there is much more around them:</p>${cards([['map', 'Parts of town to discover', 'Walk out of the centre, or open the map. Clouds hide what you have not seen.'], ['book', 'A travel book', 'Five sights, a cat, a museum and a local dish in every town.'], ['fish', 'Fishing', 'Look for somebody by the water. They have a spare rod.'], ['stone', 'Work at front doors', 'A knife sign over a door means: please sharpen mine.'], ['knives', 'Old knives', 'One rusty knife a day at the stall in every town.']])}`, '', 'Let’s explore');
  }

  /* After a quest or the story: what these people do all day. */
  async function folk(p) { if (p.i === 2) return fisher(p); if (p.i === 3) return dealer(p); if (p.i === 4) return guide(p); await say(map().t.folk[p.i], p.name); }
  const keepers = (town, room) => room === 'museum' ? [{ at: [5, 2], look: api.folkLook(`${town}curator`, 1), role: 'curator', name: 'Curator' }]
    : [{ at: [3, 2], look: { ...api.folkLook(`${town}host`, 1), top: 'apron', hat: 'band' }, role: 'host', name: 'Cook' }, ...[[1, 5], [9, 5]].map((at, i) => { const [name, line] = D.chat[town][(i * 3 + 1) % D.chat[town].length]; return { at, look: api.folkLook(`${town}guest${i}`, i), role: 'walker', still: true, name, line }; })];

  return { plan, people, ground, keepers, sightAt, sight, book, arrived, mapWindow, mini, daily, news, markAt, thing, lights, rod, water, folk, door, curator, exhibit, host, cat, animal: p => say(SOUNDS[p.animal] || ''), walker, step, swap, draw, signs, waiting, doorsToday, seenIn, placeName, leave: () => { nowIn = null; }, dish, picture, VIEWS };
};
