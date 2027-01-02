/* The Knife Journey: sharpening by hand, after NAIFU's step by step routine.
   Wet the stone, raise a burr along the whole edge, turn, count the strokes
   down with less and less pressure, strop, and cut a standing paper roll.
   Adds hone, feel and the Paper Rolls challenge to game-craft.js. */
(() => {
  'use strict';
  const { clamp, text, round, finish, quick, STONE } = Craft;
  const N = 20, buzz = (ms, calm) => { if (!calm) try { navigator.vibrate?.(ms); } catch (e) { /* not on this phone */ } };
  const mix = (a, b, k) => a + (b - a) * k, { rect, rrect, disc, ring, chevron } = Pixels;
  const WET = 0.7;      // this much of the stone must be wet before you start
  /* Countdown: strokes on each side, and how hard to press. The last one leads with the edge. */
  const DOWN = [[10, 0.86], [8, 0.7], [6, 0.55], [4, 0.41], [2, 0.29], [1, 0.18, true]];
  const LEATHER = [[2, 0.3], [1, 0.18]];

  /* Where the cutting edge is: the lowest steel in the drawing, heel to tip. */
  function edgeOf(img) {
    const cv = document.createElement('canvas'), w = cv.width = 360, h = cv.height = Math.max(8, Math.round(360 * img.height / img.width)), c = cv.getContext('2d', { willReadFrequently: true });
    c.drawImage(img, 0, 0, w, h);
    const p = c.getImageData(0, 0, w, h).data, low = x => { for (let y = h - 1; y >= 0; y--) if (p[(y * w + Math.round(x)) * 4 + 3] > 120) return y; return null; };
    // The heel: the first place after the handle where the steel drops down to the edge.
    let deep = 0; for (let x = Math.round(w * 0.36); x < w - 2; x += 2) deep = Math.max(deep, low(x) ?? 0);
    let heel = w * 0.38; for (let x = Math.round(w * 0.3); x < w * 0.6; x++) if ((low(x) ?? 0) > deep * 0.9) { heel = x + 2; break; }
    let tip = w - 3; while (tip > heel + 40 && low(tip) === null) tip--;
    const pts = []; for (let i = 0; i < N; i++) { const x = heel + (tip - 2 - heel) * (i + 0.5) / N; pts.push([x / w, (low(x) ?? h * 0.6) / h]); }
    // For the hand on the handle: the back of the blade at the heel, and how thick the handle is.
    const high = x => { for (let y = 0; y < h; y++) if (p[(y * w + Math.round(x)) * 4 + 3] > 120) return y; return 0; }, hx = Math.round(w * 0.2);
    return { pts, heel: heel / w, tip: tip / w, back: high(heel + 6) / h, grip: [high(hx) / h, (low(hx) ?? h * 0.5) / h] };
  }

  /* Two fingers on the blade. The arm comes from you, from the other side than the handle. */
  const pressHand = (c, x, y, look, press) => { c.save(); c.translate(x, y); Hands.draw(c, 'press', { ...look, size: 0.4, white: press > 0.5, flat: true }); c.restore(); };
  /* The hand on the handle. x, y: the back of the blade at the heel. part: 'all' goes below the knife, 'over' on top of it. */
  function gripHand(c, x, y, look, part, size = 0.4, name = 'grip') { c.save(); c.translate(x, y); Hands.draw(c, name, { ...look, size, part, flat: true }); c.restore(); }

  /* ---------- Sharpening ----------
     job: 'grind' (repair), 'full' (the whole routine), 'fine' (a short polish)
     or 'strop'. nicks: cells of the edge that need more work. */
  function hone(host, { img, grit = 1000, speed = 1, easy = 1, bite = 1, skin = '#f0c8a0', cloth, job = 'full', nicks = [], known = nicks, strop = false, calm, keys, onSound, onScrape }) {
    if (quick()) return quick();
    const look = { skin, cloth }; Hands.prepare(look, [['grip', 'all'], ['grip', 'over'], ['press', 'all'], ['press', 'all', true], ['spray', 'all'], ['squeeze', 'all'], ...(job === 'full' || job === 'fine' ? [['grip-side', 'all'], ['grip-side', 'over']] : [])]);
    const leather = job === 'strop', ground = leather ? 'strop' : grit, E = img ? edgeOf(img) : { pts: Array.from({ length: N }, (_, i) => [0.4 + i * 0.03, 0.8]) };
    const paper = job === 'full' || job === 'fine', diff = Math.sqrt(easy / speed);
    const box = () => { const sw = Math.min(st.w * 0.46, 196), sh = Math.min(st.h - 190, 430); return { x: st.w / 2, sw, sh, y: 98 + Math.max(0, (st.h - 190 - sh) / 2) }; };
    const st = CutBoard.stage(host, { calm, back(c, w, h) { c.fillStyle = '#2a1c15'; c.fillRect(0, 0, w, h); } });
    const lo = Pixels.layer(st, text), slate = Pixels.stone(), air = Pixels.mist(); let table = null, B = null;
    st.grid = () => lo.P; const handSize = () => clamp(box().sw / 172, 0.8, 1.12), px = n => Math.round(n / lo.P);
    let phase = leather ? 'count' : 'wet', side = 0, turn = 0, u = N / 2, kx = null, ky = null, aim = null, down = false, v = 0, moved = 0, lastV = 0, done, shownAt = 0;
    const raw = [0, 1].map(() => new Array(N).fill(0)), need = i => nicks.includes(i) ? 2.1 : 1, got = (s, i) => clamp(raw[s][i] / need(i));
    let good = 0, all = 0, flow = 0, strokeLen = 0, strokeGood = 0, strokeT = 0, beat = 0, way = 0, angle = 15, strokes = 0;
    let sets = leather ? LEATHER : DOWN, set = 0, press = 0, holding = false, flick = null, light = [], roll = null, card = null, sweep = null;
    let wet = leather ? 1 : 0, goal = null, hand = null, squirt = 9, hold = false, ready = 0;      // the spray bottle
    const vmax = 3.9 * Math.min(1.25, diff), rate = 0.34 * bite * (job === 'fine' ? 1.7 : 1), tolP = 0.07 * Math.min(1.5, diff);

    /* The knife: image size, and where a part of the edge is on the screen. */
    const size = () => { const b = box(), L = b.sw * 1.36, W = L / (E.pts[N - 1][0] - E.pts[0][0]); return { W, H: img ? W * img.height / img.width : 60, A: -0.64 }; };
    const local = i => { const a = clamp(Math.floor(i), 0, N - 1), b = Math.min(N - 1, a + 1), k = i - a, { W, H } = size(); return [(mix(E.pts[a][0], E.pts[b][0], k) - (E.pts[0][0] + E.pts[N - 1][0]) / 2) * W, (mix(E.pts[a][1], E.pts[b][1], k) - 0.5) * H]; };
    const offset = i => { const [x, y] = local(i), { A } = size(), c = Math.cos(A), s = Math.sin(A), X = x * c - y * s, Y = x * s + y * c; return [side ? -X : X, Y]; };
    const at = i => { const [x, y] = offset(i); return [box().x + x, ky + y]; };
    const pickCell = x => { const b = box(); let best = 0, d = 1e9; for (let i = 0; i <= N - 1; i += 0.5) { const e = Math.abs(offset(i)[0] - (x - b.x)); if (e < d) { d = e; best = i; } } return best; };
    const settle = (x, y) => { const b = box(); u = pickCell(x); aim = clamp(y, b.y + 6, b.y + b.sh - 6) - offset(u)[1]; };

    const go = p => { phase = p; st.words = []; shownAt = st.t; holding = false; press = 0; sweep = null; };
    /* Where you hold the bottle, in points on the stone, and one squeeze of it. */
    const aimAt = p => { const b = box(); goal = [clamp(p[0], b.x - b.sw / 2, b.x + b.sw / 2), clamp(p[1], b.y, b.y + b.sh)]; if (!hand) hand = goal.slice(); };
    const spray = (big = 1) => {
      if (phase !== 'wet' || ready || !B) return; const b = box(), R = B.sw * 0.235 * big, x = (goal[0] - b.x) / lo.P + B.sw / 2, y = (goal[1] - b.y) / lo.P; squirt = 0; hand = goal.slice(); slate.spray(x, y, R);
      air.jet(...nozzle(), px(goal[0]), px(goal[1]), R, calm ? 14 : 60); air.puff(px(goal[0]), px(goal[1]), R, calm ? 6 : 34); if (!calm) air.burst(px(goal[0]), px(goal[1]), R * 1.15); onSound?.('spray'); wet = slate.cover();
      if (wet >= WET) { ready = st.t; hold = false; st.say('Nice and wet!', b.x, b.y + 60, '#ffe05a', 26); onSound?.('count'); buzz(18, calm); }
    };
    const nozzle = () => [px(hand[0]) - 5, px(hand[1]) + 23 + Math.round(slide() * 130)], slide = () => ready ? clamp((st.t - ready - 0.15) / 0.5) ** 2 : 0;
    /* The dark film that steel leaves behind on the stone. */
    const mark = (i0, i1, a) => {
      if (!B) return; const b = box();
      for (let n = 0; n < (i1 - i0 + 1) * 1.6; n++) { const [x, y] = at(clamp(i0 + Math.random() * (i1 - i0), 0, N - 1)); slate.streak((x - b.x) / lo.P + B.sw / 2 + (Math.random() - 0.5) * 3, (y - b.y) / lo.P, 1 + Math.random() * 3.6, (0.04 + Math.random() * 0.1) * B.sh, 0.11 * a, way); }
    };

    /* One bit of movement on the stone. */
    const grind = (d, dt) => {
      const b = box(), len = Math.abs(d) / b.sh; if (!len) return;
      const dir = Math.sign(d);
      if (way && dir !== way) {      // the end of a stroke
        const ok = strokeLen > 0.28 && strokeGood / strokeLen > 0.7, even = beat && strokeT / beat > 0.45 && strokeT / beat < 2.2;
        if (strokeLen > 0.12) { flow = ok && (even || !beat) ? Math.min(1, flow + 0.13) : flow * 0.55; beat = strokeT; strokes++; onSound?.('turn'); }
        strokeLen = strokeGood = strokeT = 0;
      }
      way = dir; strokeLen += len;
      const q = clamp(1 - Math.max(0, v / vmax - 1) * 2.2); good += q * len; all += len; strokeGood += q * len;
      const gain = len * rate * (0.25 + 0.75 * q) * (1 + flow * 0.7); let left = false;
      for (let i = 0; i < N; i++) { const was = got(side, i); raw[side][i] += gain * Math.exp(-((i - u) ** 2) / 7.5) * (i < 2 || i > N - 3 ? 1.35 : 1); if (got(side, i) < 1) left = true; else if (was < 1) { const [x, y] = at(i); st.juice(x, y, nicks.includes(i) ? '#ffe05a' : '#ffffff', nicks.includes(i) ? 12 : 3); if (nicks.includes(i)) { st.say('Chip gone!', b.x, b.y + b.sh - 24, '#ffe05a', 22); onSound?.('count'); buzz(12, calm); } } }
      mark(Math.round(u) - 2, Math.round(u) + 2, 0.5 + q * 0.3);
      if (!left) { onSound?.('perfect'); buzz(25, calm); st.shake = 0.2; go('feel'); }
    };
    const flip = () => { if (phase !== 'feel' || st.t - shownAt < 0.25) return; onSound?.('cut'); turn = 1; way = 0; beat = 0; if (!side) { side = 1; go('burr'); } else if (job === 'grind') end(); else { side = 0; set = 0; go('count'); } };

    /* The countdown: hold to press, then push away in one light move. */
    const fire = () => {
      if (phase !== 'count' || flick || !holding) return;
      const [n, goal, lead] = sets[set], q = clamp(1.06 - Math.max(0, Math.abs(press - goal) - tolP) / 0.3); light.push(q);
      flick = { t: 0, n, lead, side, q, last: -1, len: Math.min(1.05, 0.32 + n * 0.075) }; holding = false;
      const b = box(); st.say(q >= 0.9 ? 'Just right!' : press > goal ? 'Too heavy' : 'Too light', b.x, b.y + 46, q >= 0.9 ? '#ffe05a' : '#ffd0c0', 26); if (q >= 0.9) buzz(12, calm);
    };
    const after = () => { flick = null; press = 0; side = 1 - side; turn = 1; if (++set < sets.length) return; if (ground2 === 'strop' || !strop) { wipe(); } else { ground2 = 'strop'; sets = LEATHER; set = 0; go('swap'); } };
    let ground2 = ground;
    const wipe = () => { if (paper) { go('test'); roll = makeRoll(); onSound?.('wipe'); } else end(); };

    /* Results. */
    const parts = () => {
      const out = {};
      if (!leather) { out.angle = clamp(all ? good / all * 1.02 : 0); let waste = 0; for (const s of raw) s.forEach((x, i) => { waste += Math.max(0, x / need(i) - (keys() ? 3 : 1.9)); }); out.even = clamp(1.06 - waste / (N * 2) * 0.55); }
      if (light.length) out.light = light.reduce((a, b) => a + b, 0) / light.length;
      return out;
    };
    const total = () => { const p = parts(), w = { angle: 0.35, even: 0.3, light: 0.35 }; let a = 0, b = 0; for (const k in p) { a += p[k] * w[k]; b += w[k]; } return clamp(a / b); };
    const end = () => { card = parts(); card.q = total(); Craft.last = card; onSound?.(card.q >= 0.9 ? 'win' : 'find'); onScrape?.(0); go('card'); };
    const close = () => { if (phase !== 'card' || st.t - shownAt < 0.5) return; phase = 'over'; finish(st, done, card.q, 60); };

    /* The final test: a paper roll that stands on its own. */
    const makeRoll = () => cutter(st, img, E, { top: () => st.h * 0.19, low: () => st.h * 0.7, w: () => Math.min(st.w * 0.17, 76), ground: () => st.h * 0.9, sharp: total(), skin: look, onSound, done: () => { if (phase === 'test') end(); },
      say: q => { buzz(q >= 0.62 ? 15 : 40, calm); st.say(q >= 0.9 ? 'Like butter!' : q >= 0.62 ? 'Clean through!' : 'It got stuck', st.w / 2, 112, q >= 0.9 ? '#ffe05a' : q >= 0.62 ? '#ffffff' : '#ffd0c0', 28); } });

    st.onDown = p => {
      if (phase === 'wet') { if (ready) return; aimAt(p); hold = true; spray(); return; }
      if (phase === 'feel') { flip(); return; }
      if (phase === 'card') { close(); return; }
      if (phase === 'test') { roll.down(p); return; }
      down = true; moved = 0; way = 0; strokeLen = strokeGood = strokeT = 0;
      if (phase === 'burr') settle(...p);
      if (phase === 'count' && !flick) { holding = true; press = 0; const b = box(); u = N / 2; aim = clamp(p[1], b.y + b.sh * 0.35, b.y + b.sh * 0.8) - offset(u)[1]; }
    };
    st.onMove = (a, b) => {
      if (phase === 'wet') { if (hold) aimAt(b); return; }
      if (phase === 'test') { roll.move(a, b); return; }
      if (phase === 'burr' && down) { const y0 = aim; settle(...b); moved += Math.abs(b[1] - a[1]); grind(clamp(b[1], box().y, box().y + box().sh) - clamp(a[1], box().y, box().y + box().sh)); if (y0 === null) ky = aim; }
      if (phase === 'count' && holding) { moved += b[1] - a[1]; const lead = sets[set][2]; if ((lead ? moved : -moved) > 16) fire(); else if (Math.abs(moved) > 46) { moved = 0; st.say(lead ? 'Pull towards you' : 'Push away from you', box().x, box().y + 46, '#fff', 20); } }
    };
    st.onUp = () => { down = hold = false; if (phase === 'count' && holding) { holding = false; press = 0; } };

    const TITLE = { wet: 'Wet the stone', burr: 'Raise a burr', feel: 'Feel the burr', count: 'Count down', swap: 'Wipe, then strop', test: 'The final test', card: '' };
    const how = () => {
      const k = keys();
      if (phase === 'wet') return k ? 'Press Space to spray, until 70% is wet' : 'Hold and move, until 70% is wet';
      if (phase === 'burr') return k ? 'Left, right: where to press. Space: stroke' : nicks.length && known.length ? 'Press on the chips, then the whole edge' : 'Press on the blade, move up and down';
      if (phase === 'feel') return `${k ? 'Press Space' : 'Tap'} ${side && job === 'grind' ? 'to finish' : 'to turn the knife'}`;
      if (phase === 'count') return sets[set]?.[2] ? (k ? 'Space: press. Space again: pull, edge first' : 'Hold to press, then pull towards you') : k ? 'Space: press. Space again: stroke' : 'Hold to press, then push away from you';
      return phase === 'test' ? (k ? 'Press Space to cut' : 'Swipe across the paper roll') : '';
    };

    st.onFrame = dt => {
      const b = box(); turn = Math.max(0, turn - dt * 3.4);
      if (phase === 'test' || (roll && phase !== 'count')) { if (phase === 'test') roll.step(dt); drawTest(); if (phase === 'card') drawCard(st.c); return; }
      if (phase === 'swap' && st.t - shownAt > 0.9) { side = 0; go('count'); }
      const c = lo.begin(handSize()); B = { x: px(b.x), y: px(b.y), sw: px(b.sw), sh: px(b.sh), tw: px(b.sw + 150) };
      const key = [lo.w, lo.h, B.x, B.y, B.sw, B.sh, ground2].join(); if (table?.key !== key) { table = Pixels.bench(lo.w, lo.h, B, STONE[ground2] || STONE[1000]); table.key = key; }
      if (ground2 === 'strop' && slate.leather !== true) { slate.clean(); slate.leather = true; }
      slate.size(B.sw, B.sh);
      // How fast the hand moves, in stone lengths a second.
      if (aim !== null && ky === null) ky = aim;
      if (sweep) { const y = aim, goal = sweep.to - offset(u)[1]; aim += Math.sign(goal - aim) * Math.min(Math.abs(goal - aim), dt * b.sh * Math.min(3.1, vmax * 0.8)); grind(aim - y); if (Math.abs(goal - aim) < 0.5 || phase !== 'burr') sweep = null; }
      if (ky === null) { u = N / 2; aim = b.y + b.sh * 0.5 - offset(u)[1]; ky = aim; }
      const was = ky; if (!flick) ky = mix(ky, aim, 1 - Math.exp(-dt * 34)); v = mix(v, Math.abs(ky - was) / b.sh / Math.max(dt, 0.008), 0.3); if (down || sweep) strokeT += dt;
      const busy = phase === 'burr' && (down || sweep) && v > 0.15;
      onScrape?.(busy ? clamp(v / 4, 0.12, 1) : flick ? 0.5 : 0, ground2, way);
      const err = Math.max(0, v / vmax - 1); angle = mix(angle, 15 + (busy ? err * 14 + Math.sin(st.t * 3) * 0.5 : 0), 0.2);
      if (holding) press = Math.min(1, press + dt * 0.78 * Math.max(0.8, Math.min(1.35, speed)));

      if (phase === 'wet') { if (!goal) goal = [b.x, b.y + b.sh * 0.42]; hand ||= goal.slice(); squirt += dt; if (hold && squirt > 0.17) spray(); const k = 1 - Math.exp(-dt * 26); hand = [mix(hand[0], goal[0], k), mix(hand[1], goal[1], k)]; if (ready && st.t - ready > 0.7) go('burr'); }
      if (ground2 !== 'strop') { slate.flow(dt, ready > 0); if (phase === 'wet' && !ready) wet = slate.cover(); }
      c.drawImage(table, 0, 0); slate.draw(c, B.x - (B.sw >> 1), B.y, STONE[ground2] || STONE[1000], ground2, calm ? 0 : st.t);
      let lift = 0, dx = 0, dy = 0;
      if (flick) {      // quick strokes, one after the other
        flick.t += dt / flick.len; const k = flick.t * flick.n, n = Math.floor(k), f = k - n; if (n !== flick.last && n < flick.n) { flick.last = n; onSound?.('stroke'); mark(0, N - 1, 0.35); }
        const d = flick.lead ? 1 : -1; dy = (f < 0.7 ? mix(-0.5, 0.5, f / 0.7) : mix(0.5, -0.5, (f - 0.7) / 0.3)) * d * b.sh * 0.5; lift = f < 0.7 ? 0 : 1; way = d; if (flick.t >= 1) after();
      }
      if (img && phase !== 'wet' && phase !== 'swap' && phase !== 'card' && phase !== 'over') knife(c, b, dx, dy, lift);
      if (phase === 'burr' || phase === 'feel') { edgeBar(c, b); gauge(c, b); }
      if (phase === 'count') pressure(c, b);
      if (phase === 'wet') { bottle(c, dt); waterBar(c, b); }
      if (phase === 'swap') { lo.say('Wipe the blade, and on to the leather', st.w / 2, b.y + b.sh / 2, 20, '#ffe9a0'); }
      hud(c);
      if (phase === 'feel') banner(c, 'You feel the burr!', how(), b);
      lo.show();
      if (phase === 'card') drawCard(st.c);
      probe(b);
    };

    /* The bottle in your hand, and the water in the air. */
    function bottle(c, dt) {
      const [x, y] = nozzle(), pull = squirt < 0.09; c.save(); c.translate(x, y + (pull ? 1 : 0) + (hold || calm || ready ? 0 : Math.round(Math.sin(st.t * 3)))); Hands.draw(c, pull ? 'squeeze' : 'spray', { ...look, size: 0.4, flat: true }); c.restore();
      if (hold && !ready) air.jet(x, y, px(goal[0]), px(goal[1]), B.sw * 0.2, calm ? 1 : 9);
      air.draw(c, dt);
    }
    /* How much of the stone is wet. The line shows what you need. */
    function waterBar(c, b) {
      const w = px(Math.min(st.w - 36, 320)), x = (lo.w - w) >> 1, y = px(b.y + b.sh + 42), k = clamp(wet), ok = k >= WET, g = x + Math.round(w * WET);
      rrect(c, x - 2, y - 2, w + 4, 9, 2, '#17100c'); rect(c, x, y, w, 5, '#3a3430'); rect(c, x, y, w * k, 5, ok ? '#7ce0a0' : '#6ac0e8'); rect(c, x, y, w * k, 1, '#d8f4ff'); rect(c, g, y - 4, 1, 12, '#ffe05a'); rect(c, g - 1, y - 5, 3, 2, '#ffe05a');
      lo.say(`${Math.round(k * 100)}% wet`, x * lo.P + 32, y * lo.P - 9, 14, ok ? '#b8f0c8' : '#e8dccb'); lo.say('70%', g * lo.P, y * lo.P - 15, 13, '#ffe9a0');
    }

    function knife(c, b, dx, dy, lift) {
      const { W, H, A } = size(), m = (E.pts[0][0] + E.pts[N - 1][0]) / 2, P = lo.P, k = turn > 0 ? Math.cos(turn * Math.PI) : 1, sin = Math.sin(A), cos = Math.cos(A), turned = (x, y) => [Math.round((x * cos - y * sin) / P), Math.round((x * sin + y * cos) / P)];
      const pic = Pixels.knife(img, W / P, H / P, m, 0.5, A), sx = (side ? -1 : 1) * Math.max(0.08, Math.abs(k)), up = Math.round(lift * 6 / P), X = px(b.x + dx), Y = px(ky + dy) - up;
      const [gx, gy] = turned((E.heel - m) * W, (E.back - 0.5) * H), show = clamp((Math.abs(k) - 0.45) / 0.4);
      c.save(); c.setTransform(sx, 0, 0, 1, X, Y); c.drawImage(pic.shade, -pic.R + 1, -pic.R + 3 + up * 2);
      c.globalAlpha = show; if (show) gripHand(c, gx, gy, look, 'all'); c.globalAlpha = 1; c.drawImage(pic.cv, -pic.R, -pic.R); c.globalAlpha = show; if (show) gripHand(c, gx, gy, look, 'over'); c.globalAlpha = 1;
      // The bright line of the burr, and the chips that are left.
      if (phase === 'burr' || phase === 'feel') {
        let last = ''; for (let t = -0.45; t <= N - 0.55; t += 0.1) { const i = clamp(Math.round(t), 0, N - 1), [x, y] = turned(...local(clamp(t, 0, N - 1))), g = got(side, i), key = `${x},${y}`; if (key === last) continue; last = key; if (g > 0.12) rect(c, x, y, 1, 1, g >= 1 ? '#fff2b0' : g > 0.75 ? '#d4d4d8' : g > 0.45 ? '#9c9aa6' : '#686474'); if (g >= 1) rect(c, x, y + 1, 1, 1, '#ffd95a'); }
        for (const i of nicks) if (known.includes(i) && got(side, i) < 1) { const [x, y] = turned(...local(i)), r = Math.max(1, Math.round(3 * (1 - got(side, i) * 0.8))); for (let q = 0; q <= r; q++) rect(c, x - r + q, y - q * 1.3 + 1, (r - q) * 2 + 1, 2, '#17100c'); ring(c, x, y, 13 / P + (calm ? 0 : Math.round(Math.sin(st.t * 5) * 0.6)), 1, '#ff8a6a'); }
      }
      if (!turn && (phase === 'burr' || phase === 'count')) { const [x, y] = turned(local(u)[0], local(u)[1] - 14); pressHand(c, x, y, look, phase === 'count' ? press : down || sweep ? 0.7 : 0.2); }
      c.restore();
    }
    /* The edge laid out flat: where the burr is, and where it is not yet. */
    function edgeBar(c, b) {
      const P = lo.P, cw = Math.floor(px(Math.min(st.w - 36, 320)) / N), w = cw * N, x = (lo.w - w) >> 1, y = px(b.y + b.sh + 42); lo.say(side ? 'Tip' : 'Heel', x * P + 16, y * P - 9, 13, '#e8dccb'); lo.say(side ? 'Heel' : 'Tip', (x + w) * P - 16, y * P - 9, 13, '#e8dccb');
      rrect(c, x - 2, y - 2, w + 3, 9, 2, '#17100c');
      for (let i = 0; i < N; i++) { const g = got(side, i), X = x + (side ? N - 1 - i : i) * cw, n = g >= 1 ? 5 : Math.round(g * 4.4); rect(c, X, y, cw - 1, 5, '#3a3430'); if (n) { rect(c, X, y + 5 - n, cw - 1, n, g >= 1 ? '#ffe05a' : '#9fd8a0'); if (g >= 1) rect(c, X, y, cw - 1, 1, '#fff6c0'); } if (nicks.includes(i) && known.includes(i) && g < 1) rect(c, X, y, cw - 1, 1, '#ff8a6a'); }
      const ux = Math.round(x + ((side ? N - 1 - u : u) + 0.5) * cw); for (let i = 0; i < 3; i++) rect(c, ux - i, y - 4 - i, i * 2 + 1, 1, '#ffffff');
    }
    /* Left: the rhythm. Right: the blade on the stone, seen from the end. */
    function gauge(c, b) {
      const P = lo.P, R = px(33), gx = Math.min(st.w - 36, b.x + b.sw / 2 + 62), lx = Math.max(36, b.x - b.sw / 2 - 62), y = b.y + 40, bad = angle > 16.6;
      c.drawImage(Pixels.angleFace(R, angle, STONE[ground][0]), px(gx) - R - 1, px(y) - R - 1); lo.say(`${Math.round(angle)}°`, gx, y + 27, 14, bad ? '#ffb8a0' : '#d8f4d0'); if (bad && busyWord()) lo.say('Slower', gx, y + 54, 15, '#ffb8a0');
      c.drawImage(Pixels.flowFace(R, flow), px(lx) - R - 1, px(y) - R - 1); lo.say(flow > 0.95 ? 'Flow!' : 'Rhythm', lx, y + 50, 13, flow > 0.95 ? '#ffe9a0' : '#e8dccb');
    }
    const busyWord = () => down || sweep;
    function pressure(c, b) {
      const P = lo.P, x = Math.min(st.w - 40, b.x + b.sw / 2 + 52), h = b.sh * 0.72, y = b.y + b.sh * 0.14, [, want, lead] = sets[Math.min(set, sets.length - 1)], tp = tolP + 0.02, X = px(x), at = k => px(y + h * (1 - k));
      rrect(c, X - 6, px(y) - 4, 13, px(h) + 8, 4, '#17100c'); rect(c, X - 3, at(1), 7, at(0) - at(1), '#3a3430'); rect(c, X - 4, at(want + tp), 9, Math.max(2, at(want - tp) - at(want + tp)), '#6ad070'); rect(c, X - 4, at(want + tp), 9, 1, '#b8f0b0');
      rect(c, X - 1, at(press), 3, at(0) - at(press), '#fff6e0'); disc(c, X, at(press), 3, '#17100c'); disc(c, X, at(press), 2, '#fff6e0'); lo.say('Press', x, y - 18, 13, '#e8dccb');
      const lx = Math.max(40, b.x - b.sw / 2 - 56); sets.forEach(([k], i) => { const now = i === set; lo.say(String(k), lx, y + 20 + i * Math.min(44, h / sets.length), now ? 38 : 20, now ? '#ffe9a0' : i < set ? '#8a7c70' : '#d8c8b4'); });
      if (!flick && !holding && !calm) { const t = st.t * 1.2 % 1, d = lead ? 1 : -1; c.globalAlpha = Math.round(Math.sin(t * Math.PI) * 4) / 4; chevron(c, px(b.x), px(b.y + b.sh * (0.5 + d * (t - 0.5) * 0.4)), 6, d, '#ffffff'); c.globalAlpha = 1; }
      if (flick) lo.say(`${Math.min(flick.n, Math.floor(flick.t * flick.n) + 1)}`, b.x, b.y + b.sh * 0.5, 52, '#fff');
    }
    function hud(c) {
      if (phase === 'card' || phase === 'over') return;
      const list = leather ? ['count'] : job === 'grind' ? ['wet', 'burr', 'turn'] : ['wet', 'burr', 'turn', 'count', ...(strop ? ['strop'] : []), 'test'], now = phase === 'count' ? (ground2 === 'strop' && !leather ? 'strop' : 'count') : phase === 'swap' ? 'strop' : phase === 'burr' || phase === 'feel' ? (side ? 'turn' : 'burr') : phase, k = list.indexOf(now);
      const title = now === 'strop' ? 'On the leather' : now === 'turn' && phase === 'burr' ? 'The other side' : TITLE[phase];
      if (phase !== 'test') { const y = px(78); rect(c, 0, 0, lo.w, y, 'rgba(24,15,11,0.93)'); rect(c, 0, y, lo.w, 1, 'rgba(24,15,11,0.7)'); rect(c, 0, y + 1, lo.w, 2, 'rgba(24,15,11,0.4)'); }
      lo.say(title, st.w / 2, 30, 23, '#fff3d8'); lo.say(how(), st.w / 2, 53, 15, '#f0e2cc');
      if (list.length > 1) list.forEach((_, i) => { const X = px(st.w / 2 + (i - (list.length - 1) / 2) * 17), Y = px(67), col = i < k ? '#ffe05a' : i === k ? '#ffffff' : '#6a5c52'; if (i === k) { rect(c, X - 1, Y - 2, 3, 5, col); rect(c, X - 2, Y - 1, 5, 3, col); } else rect(c, X - 1, Y - 1, 3, 3, col); });
    }
    function banner(c, a, t, b) { const y = b.y + b.sh * 0.42; rect(c, 0, px(y), lo.w, px(82), 'rgba(20,14,10,0.84)'); rect(c, 0, px(y), lo.w, 1, '#d8a24a'); rect(c, 0, px(y) + px(82) - 1, lo.w, 1, '#d8a24a'); lo.say(a, st.w / 2, y + 35, 25, '#ffe05a'); lo.say(t, st.w / 2, y + 62, 17); }
    function drawCard(c) {
      const w = Math.min(st.w - 24, 340), rows = [['angle', 'Steady angle', 'Slow down a little: the angle slips when you rush.'], ['even', 'Even burr', 'Move along the edge. Do not stay in one place.'], ['light', 'Light hand', 'Less pressure for every count.']].filter(r => r[0] in card), h = 128 + rows.length * 42, x = st.w / 2 - w / 2, y = Math.max(8, st.h / 2 - h / 2), k = clamp((st.t - shownAt) * 2.2);
      c.fillStyle = `rgba(20,14,10,${0.6 * k})`; c.fillRect(0, 0, st.w, st.h); c.save(); c.globalAlpha = k; c.fillStyle = '#fbf6ea'; round(c, x, y, w, h, 12); c.fill();
      const put = (s, X, Y, size, col, al = 'left') => { c.textAlign = al; c.font = `${size}px DotGothic16, ui-monospace, monospace`; c.fillStyle = col; c.fillText(s, X, Y, w - 30); };
      put(card.q >= 0.9 ? 'Beautiful work' : card.q >= 0.65 ? 'Good work' : 'It is a start', x + 18, y + 36, 21, '#2b2430'); put(`${Math.round(card.q * 100)}%`, x + w - 18, y + 36, 22, '#a84a30', 'right');
      rows.forEach(([id, name], i) => { const Y = y + 66 + i * 42; put(name, x + 18, Y, 16, '#54463e'); put(`${Math.round(card[id] * 100)}%`, x + w - 18, Y, 16, '#54463e', 'right'); c.fillStyle = '#e4d8c4'; round(c, x + 18, Y + 8, w - 36, 8, 4); c.fill(); c.fillStyle = card[id] >= 0.9 ? '#d8a020' : card[id] >= 0.65 ? '#5a9a5a' : '#c8684a'; round(c, x + 18, Y + 8, Math.max(8, (w - 36) * card[id] * clamp((st.t - shownAt) * 1.6 - 0.2)), 8, 4); c.fill(); });
      const bad = rows.slice().sort((a, b) => card[a[0]] - card[b[0]])[0]; put(card[bad[0]] >= 0.9 ? 'Every part of it was right.' : bad[2], x + 18, y + h - 42, 14, '#6a5c58'); put(keys() ? 'Press Space to go on' : 'Tap to go on', st.w / 2, y + h - 16, 15, '#a84a30', 'center'); c.restore();
    }
    function drawTest() { const c = room(lo, st); slab(c, lo.P, st.w / 2, st.h * 0.7 + 4, Math.min(st.w * 0.72, 330), grit); roll.draw(c, lo); c.setTransform(1, 0, 0, 1, 0, 0); hud(c); lo.show(); probe(box()); }
    const probe = b => { Craft.probe = { wet, phase, side, b, u, need: Array.from({ length: N }, (_, i) => 1 - got(side, i)), x: i => b.x + offset(i)[0], press, goal: sets[Math.min(set, sets.length - 1)][1], lead: !!sets[Math.min(set, sets.length - 1)][2], flick: !!flick, vmax, flow, angle, card, raw, turn, strokes, cut: !!roll && roll.state !== 'ready', body: roll?.body }; };

    return {
      result: new Promise(d => { done = r => { onScrape?.(0); d(r); }; }),
      press() {
        const b = box();
        if (phase === 'wet') { if (!B || ready) return; const R = B.sw * 0.3, [x, y] = slate.driest(R); aimAt([b.x + (x - B.sw / 2) * lo.P, b.y + y * lo.P]); spray(1.3); return; }
        if (phase === 'feel') return flip(); if (phase === 'card') return close(); if (phase === 'test') { roll.auto(); return; }
        if (phase === 'count') { if (flick) return; if (!holding) { holding = true; press = 0; u = N / 2; aim = b.y + b.sh * 0.55 - offset(u)[1]; } else fire(); return; }
        if (phase === 'burr' && !sweep) { const y = aim + offset(u)[1]; sweep = { to: y > b.y + b.sh / 2 ? b.y + 8 : b.y + b.sh - 8 }; }
      },
      dir(d) { if (phase !== 'burr') return; const s = (d === 'left' ? -1 : d === 'right' ? 1 : 0) * (side ? -1 : 1); if (!s) return; const y = aim + offset(u)[1]; u = clamp(u + s * 1.5, 0, N - 1); aim = y - offset(u)[1]; }
    };
  }

  /* ---------- A paper roll that stands on the stone ---------- */
  const bladeSize = st => Math.min(st.w * 0.86, 440), flat = (c, paint) => { c.save(); c.setTransform(1, 0, 0, 1, 0, 0); paint(c); c.restore(); };
  /* A kitchen in the evening. Gives back the small canvas, measured in screen points. */
  let wall = null;
  function room(lo, st) {
    const c = lo.begin(bladeSize(st) / 330), { w, h, P } = lo, key = `${w},${h},${P}`;
    if (wall?.key !== key) {
      wall = Pixels.canvas(w, h); wall.key = key; const d = wall.getContext('2d'), im = d.createImageData(w, h), tones = ['#6c4d35', '#5e432f', '#503928', '#433022', '#36271c', '#2b1e16'].map(Pixels.rgb), lamps = [[0.14, 0.2, 62], [0.85, 0.14, 86], [0.72, 0.42, 40], [0.24, 0.46, 50]], table = Math.round(h * 0.8);
      for (let y = 0, q = 0; y < h; y++) for (let x = 0; x < w; x++, q += 4) {
        const b = Pixels.bay(x, y); let col = tones[Math.min(5, Math.floor(y / table * 4.6 + b))];
        for (const [a, e, r] of lamps) { const k = 1 - Math.hypot(x - w * a, y - h * e) * P / r; if (k > 0) col = Pixels.mix(col, [255, 206, 140], Math.floor(k * 3 + b) * 0.1); }
        if (y >= table) col = y === table ? [84, 82, 86] : y < table + 3 ? [58, 57, 61] : [43, 43, 47];
        im.data[q] = col[0]; im.data[q + 1] = col[1]; im.data[q + 2] = col[2]; im.data[q + 3] = 255;
      }
      d.putImageData(im, 0, 0);
    }
    c.drawImage(wall, 0, 0); c.setTransform(1 / P, 0, 0, 1 / P, 0, 0); return c;
  }
  /* The stone from the side. x: the middle, y: its front edge, in screen points. */
  function slab(c, P, x, y, w, grit) {
    const [top, low] = STONE[grit] || STONE[1000], X = Math.round(x / P), Y = Math.round(y / P), W = Math.round(w / P / 2), deep = Math.round(16 / P), side = Math.round(20 / P);
    flat(c, c => {
      rrect(c, X - W - 7, Y + side - 2, W * 2 + 14, Math.round(26 / P), 3, Pixels.INK); rrect(c, X - W - 6, Y + side - 1, W * 2 + 12, Math.round(26 / P) - 2, 2, '#1d1f22'); rect(c, X - W - 5, Y + side - 1, W * 2 + 10, 1, '#3c4045');
      for (let i = 0; i <= deep; i++) { const q = W - Math.round((deep - i) * 0.9); rect(c, X - q - 1, Y - deep + i, q * 2 + 2, 1, Pixels.INK); rect(c, X - q, Y - deep + i, q * 2, 1, i ? top : Pixels.INK); }
      rect(c, X - W - 1, Y + 1, W * 2 + 2, side, Pixels.INK); rect(c, X - W, Y + 1, W * 2, side - 1, low); rect(c, X - W, Y + 1, W * 2, 1, Pixels.css(Pixels.mix(Pixels.rgb(top), [255, 255, 255], 0.3)));
      for (let n = 0; n < W; n++) { const a = X - W + 2 + Math.floor(Pixels.hash(n, 4) * (W * 2 - 4)), b = Y + 3 + Math.floor(Pixels.hash(n, 9) * (side - 4)); rect(c, a, b, 1, 1, n % 2 ? top : Pixels.css(Pixels.mix(Pixels.rgb(low), [0, 0, 0], 0.2))); }
    });
  }
  /* The end of a roll: paper wound round and round, with a hollow middle. */
  function rollEnd(c, x, y, w, flat, tilt) {
    const R = w / 2; c.save(); c.translate(x, y); c.rotate(Math.atan(tilt)); c.scale(1 / Math.cos(Math.atan(tilt)), flat);
    c.fillStyle = '#f6eede'; c.beginPath(); c.arc(0, 0, R, 0, 7); c.lineWidth = 5; c.strokeStyle = LINE; c.stroke(); c.fill();
    c.strokeStyle = 'rgba(132,108,82,0.55)'; c.lineWidth = Math.max(0.8, R * 0.03); c.beginPath(); for (let a = 0; a < 6.283 * 6; a += 0.16) { const q = R * (0.97 - a / 37.7 * 0.7); c[a ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); } c.stroke();
    c.fillStyle = '#4a382a'; c.beginPath(); c.arc(0, 0, R * 0.25, 0, 7); c.fill(); c.restore();
  }
  /* A piece of the roll between two lines: [height, slope] at the top and at the
     bottom. end: which end you can see (1 top, -1 bottom), and how much of it. */
  const LINE = '#3a2c26';
  function tube(c, x, w, t, b, end = 1, flat = 0.24, open = false) {
    const y = (l, e) => l[0] + l[1] * e * w / 2, bow = w * 0.13 * (end > 0 ? 1 : -1), g = c.createLinearGradient(x - w / 2, 0, x + w / 2, 0);
    [[0, 0.07, '#a08c74'], [0.07, 0.18, '#d2c3ac'], [0.18, 0.3, '#eee4d2'], [0.3, 0.5, '#fffdf7'], [0.5, 0.7, '#f4ebdc'], [0.7, 0.86, '#dccdb7'], [0.86, 0.95, '#b9a58b'], [0.95, 1, '#95816a']].forEach(([a, z, q]) => { g.addColorStop(a, q); g.addColorStop(z, q); });
    c.fillStyle = g; c.beginPath(); c.moveTo(x - w / 2, y(t, -1)); if (end > 0) c.lineTo(x + w / 2, y(t, 1)); else c.quadraticCurveTo(x, t[0] + bow * 2, x + w / 2, y(t, 1)); c.lineTo(x + w / 2, y(b, 1)); if (end > 0) c.quadraticCurveTo(x, b[0] + bow * 2, x - w / 2, y(b, -1)); else c.lineTo(x - w / 2, y(b, -1)); c.closePath(); c.lineWidth = 5; c.strokeStyle = LINE; c.lineJoin = 'round'; if (!open) c.stroke(); c.fill();
    c.save(); c.clip(); c.strokeStyle = 'rgba(120,96,70,0.10)'; c.lineWidth = 1; for (let q = Math.ceil((t[0] - 40) / 7) * 7; q < b[0] + 40; q += 7) { c.beginPath(); c.moveTo(x - w / 2, q); c.quadraticCurveTo(x, q + bow * 2, x + w / 2, q); c.stroke(); }
    // The loose edge of the outer sheet.
    c.fillStyle = 'rgba(96,74,52,0.28)'; c.fillRect(x + w * 0.17, t[0] - 60, w * 0.05, b[0] - t[0] + 120); c.fillStyle = 'rgba(255,255,255,0.75)'; c.fillRect(x + w * 0.155, t[0] - 60, 1.6, b[0] - t[0] + 120); c.restore();
    const e = end > 0 ? t : b; rollEnd(c, x, e[0], w, flat, e[1]);
  }

  /* ---------- A piece of paper roll with weight ----------
     It stands, slides down the cut, tips over the edge, falls, and lands. */
  function piece(x, w, t, b, g) { const h = b[0] - t[0]; return { x, y: (t[0] + b[0]) / 2, a: 0, vx: 0, vy: 0, va: 0, w, h, tk: t[1], bk: b[1], g, way: 'stay', mid: x, room: Math.max(40, x - h * 0.5 - 6), wait: 0.16, v: 0, off: 0, hits: 0, still: 0 }; }
  function tipOver(p, px, py, va) { p.way = 'tip'; p.px = px; p.py = py; p.va = va; }
  function fly(p) { const rx = p.x - p.px, ry = p.y - p.py; p.vx = -p.va * ry; p.vy = p.va * rx; p.way = 'free'; }
  function movePiece(p, dt, ground, onHit) {
    for (let n = 0; n < 5; n++) {
      const d = dt / 5, I = (p.w ** 2 + p.h ** 2) / 12;
      if (p.way === 'stay') { if ((p.wait -= d) <= 0) p.way = p.dir ? 'slide' : 'rest'; }
      else if (p.way === 'slide') {
        const slope = Math.max(0.1, p.bk * p.dir); p.v += p.g * slope / Math.hypot(1, slope) * 0.75 * d; const q = (p.v + 18) * d; p.off += q; p.x += q * p.dir; p.y += q * p.bk * p.dir; p.a += p.dir * 0.05 * d;
        if (p.off > p.w * 0.52) { const ex = p.x0 + p.dir * p.w / 2; tipOver(p, ex, p.y0 + p.bk * p.dir * p.w / 2, p.dir * 0.5); p.slip = p.v; }
      } else if (p.way === 'tip') {
        const rx = p.x - p.px, ry = p.y - p.py; p.va += p.g * rx / (I + rx * rx + ry * ry) * d; const c = Math.cos(p.va * d), s = Math.sin(p.va * d), k = (p.slip || 0) * d * 0.5;
        p.x = p.px + rx * c - ry * s + p.dir * k; p.y = p.py + rx * s + ry * c; p.a += p.va * d; if (Math.abs(p.a) > (p.whole ? 1.1 : 0.72)) fly(p);
      } else if (p.way === 'free') {
        p.vy += p.g * d; p.va *= 1 - 0.25 * d; p.vx *= 1 - (Math.abs(p.x - p.mid) > p.room && p.vx * (p.x - p.mid) > 0 ? 14 : 0.3) * d; p.x += p.vx * d; p.y += p.vy * d; p.a += p.va * d;
        // Corners against the table.
        const c = Math.cos(p.a), s = Math.sin(p.a); let deep = 0, touch = 0;
        for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
          const rx = u * p.w / 2 * c - v * p.h / 2 * s, ry = u * p.w / 2 * s + v * p.h / 2 * c, over = p.y + ry - ground; if (over <= 0) continue; deep = Math.max(deep, over); touch++;
          const vy = p.vy + p.va * rx, vx = p.vx - p.va * ry; if (vy <= 0) continue;
          const j = vy * (vy > 90 ? 1.24 : 1) / (1 + rx * rx / I); p.vy -= j; p.va -= j * rx / I; if (vy > 120 && st0(p)) onHit?.(Math.min(1, vy / 900));
          const f = Math.max(-0.45 * j, Math.min(0.45 * j, vx / (1 + ry * ry / I))); p.vx -= f; p.va += f * ry / I;
        }
        p.y -= deep; if (touch && Math.abs(p.vy) < 30 && Math.abs(p.va) < 0.5) { p.vx *= 1 - 5 * d; p.va *= 1 - 6 * d; if (Math.hypot(p.vx, p.vy) < 24 && (p.still += d) > 0.12 && touch > 1) p.way = 'rest'; }
      }
    }
  }
  const st0 = p => { const now = performance.now(); if (now - (p.hit || 0) < 130) return false; p.hit = now; p.hits++; return true; };
  function drawPiece(c, p, ground) {
    if (p.way === 'free' || (p.way === 'rest' && p.hits)) { const k = clamp(1 - (ground - p.y) / 260), wide = Math.abs(Math.cos(p.a)) * p.w / 2 + Math.abs(Math.sin(p.a)) * p.h / 2; c.fillStyle = `rgba(0,0,0,${0.42 * k})`; c.beginPath(); c.ellipse(p.x, ground + 3, wide * (1.25 - k * 0.2), 7, 0, 0, 7); c.fill(); }
    const up = Math.cos(p.a); c.save(); c.translate(p.x, p.y); c.rotate(p.a); tube(c, 0, p.w, [-p.h / 2, p.tk], [p.h / 2, p.bk], up >= -0.05 ? 1 : -1, 0.1 + 0.16 * Math.abs(up));
    if (p.mark) { const m = p.mark; c.strokeStyle = 'rgba(70,50,34,0.85)'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(-m.dir * p.w / 2, m.y - m.k * m.dir * p.w / 2); for (let i = 1; i <= 6; i++) { const q = -m.dir * p.w / 2 + m.dir * m.len * i / 6; c.lineTo(q, m.y + m.k * q + (i % 2 ? -3 : 3)); } c.stroke(); }
    c.restore();
  }

  /* The blade seen almost edge-on, with its tip at x, y. skin: the colours of the hand, or nothing. */
  function thinBlade(c, P, img, E, x, y, dir, k, W, skin) {
    const H = W * img.height / img.width * 0.56, a = Math.round(Math.atan(k * dir) * 20) / 20, pic = Pixels.knife(img, W / P, H / P, E.tip, E.pts[N - 1][1], a), gx = (E.heel - E.tip) * W, gy = (E.back - E.pts[N - 1][1]) * H;
    const put = (what, dx = 0, dy = 0) => { c.save(); c.setTransform(dir, 0, 0, 1, Math.round(x / P) + dx * dir, Math.round(y / P) + dy); c.drawImage(what, -pic.R, -pic.R); c.restore(); }, hold = part => { if (skin) { c.save(); c.translate(x, y); c.scale(dir, 1); c.rotate(a); gripHand(c, gx, gy, skin, part, W / 330, 'grip-side'); c.restore(); } };
    put(pic.shade, 1, 4); hold('all'); put(pic.cv); hold('over');
  }
  /* Steel seen through the thin gap it has made in the paper. */
  function gap(c, x0, x1, line, steel) { const y = x => line[0] + line[1] * (x - line[2]); c.lineCap = 'butt'; c.strokeStyle = 'rgba(64,46,32,0.9)'; c.lineWidth = steel ? 4.4 : 1.8; c.beginPath(); c.moveTo(x0, y(x0)); c.lineTo(x1, y(x1)); c.stroke(); if (steel) { c.strokeStyle = '#eef4f8'; c.lineWidth = 2; c.beginPath(); c.moveTo(x0, y(x0) - 0.4); c.lineTo(x1, y(x1) - 0.4); c.stroke(); } }

  /* One roll and one knife. The tip follows the hand into the paper. */
  function cutter(st, img, E, { top, low, w, ground, sharp, skin, onSound, done, say }) {
    const X = () => st.w / 2, W = () => Math.min(st.w * 0.86, 440), rest = () => w() / 2 + 40, G = () => 2100 * Math.max(0.6, st.h / 600);
    const o = { state: 'ready', dir: 1, tip: null, k: 0, line: null, body: null, t: 0, drive: false, good: sharp >= 0.62 }; let sum = 0, slow = 0, sent = false, lift = 0;
    const far = () => Math.min(W() * (E.tip - E.heel) - w() / 2 - W() * 0.19, w() / 2 + 130), side = () => o.dir * (o.tip[0] - X());
    const advance = (dx, y) => {
      if (o.state === 'ready') {
        o.tip[0] = X() + o.dir * Math.max(-rest() - 50, side() + dx * o.dir); if (y !== null) o.tip[1] = mix(o.tip[1], clamp(y, top() + 46, low() - 44), 0.6);
        if (side() > -w() / 2) { const k = clamp(o.k, -0.5, 0.5); o.line = [clamp(o.tip[1] + k * o.dir * w() / 2, top() + 44, low() - 40), Math.abs(k) < 0.05 ? 0.05 * o.dir : k, X()]; o.state = 'in'; o.t = st.t; onSound?.('into'); }
      } else if (o.state === 'in') {
        // Paper holds back a little, and a poor edge stops halfway.
        o.tip[0] += Math.max(0, dx * o.dir) * o.dir * (o.good ? 0.5 + sharp * 0.35 : 0.3); if (Math.random() < 0.3) st.juice(X() - o.dir * w() / 2, o.line[0] - o.line[1] * o.dir * w() / 2, '#fffaf0', 1);
        if (!o.good && side() > -w() * 0.06) { o.state = 'stuck'; o.t = st.t; say(sharp); onSound?.('tear'); const p = o.body = piece(X(), w(), [top(), 0], [low(), 0], G()); p.dir = o.dir; p.whole = true; p.mark = { y: o.line[0] - p.y, k: o.line[1], dir: o.dir, len: w() * 0.5 }; tipOver(p, X() + o.dir * w() / 2, low(), o.dir * 0.9); p.x += 0; }
        else if (side() > w() / 2 + 3) {
          o.state = 'through'; o.t = st.t; slow = 0.3; say(sharp); onSound?.('paper'); const p = o.body = piece(X(), w(), [top(), 0], [o.line[0] - 1.5, o.line[1]], G()); p.dir = Math.sign(o.line[1]) || o.dir; p.x0 = X(); p.y0 = o.line[0]; st.juice(X() + o.dir * w() / 2, o.line[0], '#fffaf0', 6);
        }
      }
    };
    o.down = () => { sum = 0; };
    o.move = (a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1]; if (o.drive) return; sum += dx; if (o.state === 'ready') { if (Math.sign(sum) !== o.dir && Math.abs(sum) > 12) { o.dir = Math.sign(sum); o.tip[0] = X() - o.dir * rest(); o.k = 0; } if (Math.abs(dx) > 1) o.k = mix(o.k, clamp(dy / Math.abs(dx) * Math.sign(dx), -0.7, 0.7), 0.35); } if (dx * o.dir > 0 || o.state === 'ready') advance(dx, b[1]); };
    o.auto = () => { if (o.state === 'ready') { o.drive = true; o.k = 0.22; } };
    o.step = dt => {
      if (!o.tip) o.tip = [X() - rest(), mix(top(), low(), 0.42)];
      if (o.drive && (o.state === 'ready' || o.state === 'in')) advance(o.dir * 620 * dt, null);
      if (slow > 0) slow -= dt; const d = dt * (slow > 0 ? 0.45 : 1);
      if (o.state === 'through') { const t = st.t - o.t, goal = t < 0.17 ? far() : -rest() - W(); o.tip[0] = X() + o.dir * mix(side(), goal, 1 - Math.exp(-dt * (t < 0.17 ? 16 : 7))); lift = Math.max(0, t - 0.17); }
      if (o.state === 'stuck') { const t = st.t - o.t; if (t > 0.22) o.tip[0] = X() + o.dir * mix(side(), -rest() - W(), 1 - Math.exp(-dt * 5)); }
      if (o.body) { movePiece(o.body, d, ground(), v => onSound?.(v > 0.25 ? 'drop' : 'scrub')); if (!sent && ((o.body.way === 'rest' && st.t - o.t > 1.1) || st.t - o.t > 3.4)) { sent = true; setTimeout(() => { if (st.live) done(); }, 420); } }
    };
    o.draw = (c, lo) => {
      const P = lo.P;
      if (!o.tip) return; const x = X(), q = w(), L = o.line, y = o.state === 'ready' ? o.tip[1] : L[0] + L[1] * (o.tip[0] - x);
      c.fillStyle = 'rgba(0,0,0,0.28)'; c.beginPath(); c.ellipse(x + 8, low() + 3, q * 0.66, 7, 0, 0, 7); if (o.state !== 'stuck') c.fill();
      if (img) thinBlade(c, P, img, E, o.tip[0], y, o.dir, o.state === 'ready' ? o.k * 0.8 : L[1], W(), skin);
      if (o.state === 'ready') { tube(c, x, q, [top(), 0], [low(), 0]); if (!sum) { const t = st.t * 0.9 % 1; const ax = Math.round((x - q * 0.9 + t * q * 2.2) / P), ay = Math.round((y + 62) / P); flat(c, c => { c.globalAlpha = Math.round(Math.sin(t * Math.PI) * 4) / 4; for (let i = -5; i <= 5; i++) rect(c, ax - Math.abs(i), ay + i, 3, 1, '#ffffff'); }); } return; }
      if (o.state === 'stuck') { drawPiece(c, o.body, ground()); return; }
      const inside = o.state === 'in'; tube(c, x, q, [L[0] + (inside ? 1 : 0), L[1]], [low(), 0]);
      if (inside) { tube(c, x, q, [top() - 1.5, 0], [L[0] - 0.5, L[1]]); const a = x - o.dir * q / 2; gap(c, a, clamp(o.tip[0], x - q / 2, x + q / 2), L, true); return; }
      drawPiece(c, o.body, ground()); const back = side(); if (o.body.way === 'stay' || o.body.off < 3) gap(c, x - q / 2, x + q / 2, L, back > q / 2); 
    };
    return o;
  }

  /* ---------- The fingernail check: a chip grips the nail ---------- */
  function feel(host, { img, nicks = [], skin = '#f0c8a0', cloth, calm, keys, onSound, onScrape }) {
    if (quick()) { Craft.found = nicks.slice(); return quick(); }
    Hands.load(); const E = edgeOf(img), st = CutBoard.stage(host, { calm, back(c, w, h) { c.fillStyle = '#1b1410'; c.fillRect(0, 0, w, h); } }), lo = Pixels.layer(st, text); let cloth0 = null; st.grid = () => lo.P;
    let u = 0, far = 0, grip = 0, over = false, done, tried = new Set(); const found = [], box = () => { const W = Math.min(st.w * 0.92, 640) / (E.tip - E.heel), H = W * img.height / img.width; return { W, H, x: st.w / 2 - (E.heel + E.tip) / 2 * W, y: st.h * 0.44 - H * 0.55 }; };
    const at = i => { const b = box(), a = Math.floor(i), z = Math.min(N - 1, a + 1), k = i - a; return [b.x + mix(E.pts[a][0], E.pts[z][0], k) * b.W, b.y + mix(E.pts[a][1], E.pts[z][1], k) * b.H]; };
    const hit = i => { found.push(i); grip = 1; const [x, y] = at(i); st.say('It grips!', x, y + 74, '#ffb088', 24); onSound?.('nail'); buzz(35, calm); st.shake = 0.25; };
    const slide = (to, fast) => { if (over || grip > 0.35) return; to = clamp(to, 0, N - 1); const a = Math.min(u, to), b = Math.max(u, to); for (const i of nicks) if (!found.includes(i) && i >= a - 0.3 && i <= b + 0.3) { if (fast > 26) { tried.add(i); continue; } u = i; hit(i); return; } u = to; far = Math.max(far, u); if (far >= N - 1.3) { if (nicks.every(i => found.includes(i)) || st.t - (slide.end ??= st.t) > 0.1) stop(); } };
    const stop = () => { if (over) return; over = true; Craft.found = found.slice(); const all = nicks.every(i => found.includes(i)); st.say(!nicks.length ? 'A clean edge' : all ? `${found.length} chip${found.length > 1 ? 's' : ''} found` : 'Too quick: you missed one', st.w / 2, st.h * 0.24, all ? '#ffe05a' : '#ffd0c0', 27); onScrape?.(0); finish(st, done, nicks.length ? found.length / nicks.length : 1, 1300); };
    let lastX = 0, sp = 0;
    const cell = x => { const a = at(0)[0], b = at(N - 1)[0]; return (x - a) / (b - a) * (N - 1); };
    st.onMove = (a, b) => { const d = cell(b[0]) - cell(a[0]); sp = mix(sp, Math.abs(d) * 60, 0.15); lastX = b[0]; slide(Math.abs(cell(b[0]) - u) > 4 && u < 1 ? u : mix(u, cell(b[0]), 0.9), sp); onScrape?.(0.15, 8000, 1); };
    st.onDown = p => { lastX = p[0]; };
    st.onUp = () => onScrape?.(0);
    st.onFrame = dt => {
      const s = Math.min(1.25, st.w / 330) * 1.25, c = lo.begin(s), P = lo.P, b = box(), [x, y] = at(u); grip = Math.max(0, grip - dt * 1.7); sp *= 0.9;
      const key = `${lo.w},${lo.h}`; if (cloth0?.key !== key) {
        cloth0 = Pixels.canvas(lo.w, lo.h); cloth0.key = key; const d = cloth0.getContext('2d'), tones = ['#3d2f25', '#33271f', '#291f18', '#1f1712', '#17110d'];
        for (let j = 0; j < lo.h; j++) for (let i = 0; i < lo.w; i++) rect(d, i, j, 1, 1, tones[Math.min(4, Math.floor(Math.hypot(i / lo.w - 0.5, (j / lo.h - 0.45) * 1.1) * 6.4 + Pixels.bay(i, j)))]);
      }
      c.drawImage(cloth0, 0, 0); const pic = Pixels.knife(img, b.W / P, b.H / P, 0.5, 0.5), kx = Math.round((b.x + b.W / 2) / P), ky = Math.round((b.y + b.H / 2) / P); c.drawImage(pic.shade, kx - pic.R + 1, ky - pic.R + 5); c.drawImage(pic.cv, kx - pic.R, ky - pic.R);
      let last = -1; for (let i = 0; i <= N - 1; i += 0.06) { const [X, Y] = at(i), q = Math.round(X / P); if (q !== last) rect(c, q, Math.round(Y / P), 1, 1, '#d8dce2'); last = q; }
      for (const i of found) { const X = Math.round(at(i)[0] / P), Y = Math.round(at(i)[1] / P); for (let q = 0; q < 3; q++) rect(c, X - 2 + q, Y - q, 5 - q * 2, 1, '#17100c'); ring(c, X, Y, 14 / P, 1, '#ff8a6a'); }
      const wob = grip > 0 ? Math.round(Math.sin(st.t * 60) * grip) : 0; c.save(); c.translate(Math.round(x / P) + wob, Math.round((y + 11) / P)); Hands.draw(c, 'point', { skin, cloth, size: 0.4, white: grip > 0.2 }); c.restore();
      lo.say('Feel first, then sharpen', st.w / 2, 32, 22, '#fff3d8'); lo.say(keys() ? 'Hold the right arrow: slowly along the edge' : 'Slide slowly along the edge, heel to tip', st.w / 2, 56, 15, '#f0e2cc'); lo.show();
      Craft.probe = { phase: 'nail', x: at(u)[0], y, a: at(0)[0], z: at(N - 1)[0], u, grip, over, found };
    };
    return { press: () => slide(u + 1, 1), dir: d => { if (d === 'right') slide(u + 0.8, 1); if (d === 'left') slide(u - 0.8, 1); }, result: new Promise(d => { done = d; }) };
  }

  /* ---------- Paper Rolls: slice after slice, and the roll must stay standing ---------- */
  CutBoard.games.paper = (st, { score, round: show, done, img = null, skin, onSound }) => {
    let n = 0, top, cuts, lean, sway, busy, slices = [], from = null, t0 = 0, knife = null; const lo = Pixels.layer(st, text); st.grid = () => lo.P; const E = img && edgeOf(img), ground = () => st.h * 0.93, grav = () => 2100 * Math.max(0.6, st.h / 600); const W = () => Math.min(st.w * 0.2, 88), low = () => st.h * 0.78, CUTS = 5;
    const next = () => { top = [st.h * 0.2, 0]; cuts = 0; lean = 0; sway = 0; busy = false; slices = slices.filter(p => !p.whole).slice(-7); show(n + 1, 3); };
    const over = () => { busy = true; n++; setTimeout(() => { if (st.live) { if (n < 3) next(); else done(); } }, 1250); };
    st.onDown = p => { from = p; t0 = st.t; };
    st.onMove = (a, b) => {
      const x = st.w / 2, w = W(); if (!from || busy) return;
      if ((from[0] - x) * (b[0] - x) >= 0 || Math.abs(b[0] - x) < w * 0.5 || Math.abs(from[0] - x) < w * 0.35) return;
      const d = Math.sign(b[0] - from[0]), k = (b[1] - from[1]) / (b[0] - from[0]), y = from[1] + k * (x - from[0]), fast = Math.abs(b[0] - from[0]) / Math.max(0.016, st.t - t0) / st.w; from = null;
      if (y < top[0] + 8) { st.say('Over the top. Lower!', x, 50, '#fff', 20); return; }
      if (y > low() - 14) { st.say('That is the stone. Higher!', x, 50, '#fff', 20); return; }
      const level = Math.max(0, 1 - Math.max(0, Math.abs(k) - 0.07) * 2.4), quickly = Math.min(1, fast / 2.2), calmly = 1 - Math.min(1, Math.abs(sway) * 5), q = level * 0.45 + quickly * 0.35 + calmly * 0.2;
      const room = (low() - y) / (low() - st.h * 0.2); const line = [y, clamp(k, -0.6, 0.6)], bit = piece(x, w, top, line, grav()); bit.way = 'free'; bit.vx = d * (70 + fast * 26); bit.vy = -70 - Math.random() * 60; bit.va = d * (1.4 + Math.random() * 1.6); bit.wait = 0.07; slices.push(bit); if (slices.length > 9) slices.shift(); knife = { t: st.t, d, line }; top = line; cuts++; lean += (1 - q) * 0.9 + 0.05; sway = (0.06 + (1 - q) * 0.2) * d;
      const pts = Math.round(20 * Math.min(1, q * 1.08)); st.juice(x, y, '#fffaf0', 10);
      if (lean > 1) { busy = true; score(0); st.say('It fell!', x, 52, '#ffb0a0', 32); const p = piece(x, w, top, [low(), 0], grav()); p.dir = d; p.whole = true; tipOver(p, x + d * w / 2, low(), d * 1.1); slices.push(p); st.fell = true; over(); return; }
      score(pts); st.say(q >= 0.9 ? `Perfect! +${pts}` : q > 0.65 ? `+${pts}` : level < 0.7 ? `Keep it level. +${pts}` : quickly < 0.6 ? `Quicker! +${pts}` : `Let it settle first. +${pts}`, x, 52, q >= 0.9 ? '#ffe05a' : '#fff', 25);
      if (cuts >= CUTS) { st.say('Still standing!', x, 88, '#b8f08a', 24); over(); } else if (room < 0.14) { st.say('No paper left', x, 88, '#fff', 20); over(); }
    };
    st.onUp = () => { from = null; };
    next(); st.fell = false; let before = st.t;
    st.over = () => {
      const c = room(lo, st), x = st.w / 2, w = W(), dt = Math.min(0.05, st.t - before); before = st.t; slab(c, lo.P, x, low() + 4, Math.min(st.w * 0.7, 340), 1000); sway *= 0.972; const a = Math.sin(st.t * 9) * sway; if (!busy) st.fell = false;
      if (knife && st.t - knife.t < 0.3 && E) { const k = (st.t - knife.t) / 0.3, W1 = Math.min(st.w * 0.86, 440), at = k < 0.45 ? mix(-w / 2, W1 * 0.34, k / 0.45) : mix(W1 * 0.34, -w / 2 - W1, (k - 0.45) / 0.55); thinBlade(c, lo.P, img, E, x + knife.d * at, knife.line[0] + knife.line[1] * knife.d * at, knife.d, knife.line[1], W1, skin); }
      if (!st.fell) { c.save(); c.translate(x, low()); c.rotate(a); c.translate(-x, -low()); tube(c, x, w, top, [low(), 0]); c.restore(); }
      for (const p of slices) { movePiece(p, dt, ground(), v => v > 0.25 && onSound?.('drop')); drawPiece(c, p, ground()); }
      if (!busy) lo.say(`${CUTS - cuts} cut${CUTS - cuts === 1 ? '' : 's'} left`, x, low() + 62, 17); lo.show();
      CutBoard.probe.paper = { top: top[0], low: low(), w, sway, busy, cuts };
    };
  };

  Object.assign(Craft, { hone, feel, edgeOf, parts: { cutter, room, slab }, found: [], last: null });
})();
