/* The Knife Journey: fishing. Cast, wait until the float goes under, then hold
   to pull the fish in and let go when it runs. Played on the stage from
   game-board.js, like the crafts. The result is { q }: 1 when you land it. */
Craft.fish = (() => {
  'use strict';
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, k) => a + (b - a) * k;
  const text = (c, s, x, y, size = 18, col = '#fff6e0') => { c.textAlign = 'center'; c.font = `${size}px DotGothic16, ui-monospace, monospace`; c.lineWidth = 5; c.lineJoin = 'round'; c.strokeStyle = 'rgba(16,26,40,0.8)'; c.strokeText(s, x, y); c.fillStyle = col; c.fillText(s, x, y); };
  const box = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect ? c.roundRect(x, y, w, h, r) : c.rect(x, y, w, h); };

  return function fish(host, { pull = 1, size = 0.5, img, place = {}, calm, keys, onSound, skin, cloth }) {
    if (Craft.test !== null) return { press() {}, result: Promise.resolve({ q: Craft.test >= 0.3 ? 1 : 0 }) };
    const { sky = ['#9cc8e4', '#e4f0f0'], water = ['#5f9cc0', '#2c5f86'], hills = ['#7c9cac', '#5c8474'], sea = false, snow = false, dark = 0 } = place;
    let phase = 'cast', at = 0, wait = 0, nibbles = [], t0 = 0, dist = 1, strain = 0, over = 0, hold = false, run = false, next = 0, x = 0.4, sway = 0, ended = false, done, first = 0, dip = 0, early = 0;
    const rings = [];
    const st = CutBoard.stage(host, { calm, back(c, w, h, t) {
      const H = h * 0.3; let g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, sky[0]); g.addColorStop(1, sky[1]); c.fillStyle = g; c.fillRect(0, 0, w, H + 1);
      for (const [n, col, amp, base] of [[0, hills[0], 0.1, 0.1], [1, hills[1], 0.07, 0.04]]) { c.fillStyle = col; c.beginPath(); c.moveTo(0, H); for (let i = 0; i <= 24; i++) { const k = i / 24, y = sea ? base * 0.4 + (Math.floor(k * 19 + n * 3) * 37 % 11) / 11 * amp * 0.9 : base + amp * (0.5 + 0.5 * Math.sin(k * (7 + n * 4) + n * 2)) * (0.7 + 0.3 * Math.sin(k * 21)); if (sea && i) c.lineTo(k * w, H - (base * 0.4 + (Math.floor((i - 1) / 24 * 19 + n * 3) * 37 % 11) / 11 * amp * 0.9) * h); c.lineTo(k * w, H - y * h); } c.lineTo(w, H); c.fill(); if (snow && !n) { c.fillStyle = 'rgba(255,255,255,0.55)'; c.fillRect(0, H - 3, w, 3); } }
      g = c.createLinearGradient(0, H, 0, h); g.addColorStop(0, water[0]); g.addColorStop(1, water[1]); c.fillStyle = g; c.fillRect(0, H, w, h - H);
      for (let i = 0; i < 26; i++) { const k = (i / 26) ** 1.5, y = H + 4 + k * (h - H), l = 14 + k * 60, a = ((i * 83.7) % 1 + i * 0.137) % 1 * w + (calm ? 0 : Math.sin(t * 0.8 + i) * 8 * (0.4 + k)); c.fillStyle = `rgba(255,255,255,${0.1 + 0.12 * Math.abs(Math.sin(i * 2.1 + (calm ? 0 : t)))})`; box(c, a, y, l, 1.5 + k * 2, 2); c.fill(); }
      if (snow) for (let i = 0; i < 26; i++) { c.fillStyle = 'rgba(255,255,255,0.8)'; c.beginPath(); c.arc((i * 97 + (calm ? 0 : t * 12)) % w, (i * 61 + (calm ? 0 : t * (20 + i % 5 * 6))) % h, 1.4 + i % 3 * 0.7, 0, 7); c.fill(); }
      if (dark > 0) { c.fillStyle = `rgba(20,24,70,${dark * 0.42})`; c.fillRect(0, 0, w, h); }
    } });
    const go = p => { phase = p; at = st.t; };
    const spot = () => { const k = 1 - clamp(dist, 0, 1.2); return [st.w * mix(x, 0.5, clamp(k)) + sway, st.h * mix(0.44, 0.84, clamp(k)), mix(0.55, 1.15, clamp(k))]; };
    const ring = (a, b, s = 1) => rings.push({ x: a, y: b, t: st.t, s });
    const splash = (n = 14) => { const [a, b] = spot(); st.juice(a, b, '#e8f8ff', n); ring(a, b, 1.4); };
    const end = q => { if (ended) return; ended = true; setTimeout(() => { st.end(); done({ q }); }, q ? 1250 : 900); };
    const strike = () => {
      if (ended) return;
      if (phase === 'cast') { go('fly'); onSound?.('cut'); return; }
      if (phase === 'wait') { if (st.t - at < 0.4) return; early++; st.say(early > 1 ? 'Wait for the float to go under' : 'Too early!', st.w / 2, st.h * 0.4, '#ffd0c0', 24); splash(6); plan(); return; }
      if (phase === 'bite') { go('reel'); next = st.t + 0.9; run = false; strain = 0.15; st.say('Got it!', st.w / 2, st.h * 0.38, '#ffe05a', 28); splash(18); onSound?.('count'); }
    };
    function plan() { at = st.t; wait = 1.4 + Math.random() * 2.6; nibbles = Array.from({ length: Math.floor(Math.random() * 3) }, () => Math.random() * (wait - 0.7) + 0.4); }
    st.onDown = () => { if (phase === 'reel') hold = true; else { strike(); if (phase === 'reel') hold = true; } };
    st.onUp = () => { hold = false; };
    st.onFrame = dt => {
      const c = st.c, { w, h } = st;
      if (phase === 'fly' && st.t - at > 0.65) { phase = 'wait'; x = 0.36 + Math.random() * 0.2; plan(); splash(8); onSound?.('knock'); }
      if (phase === 'wait') { const k = st.t - at; dip = 0; nibbles.forEach(n => { if (k > n && k < n + 0.22) dip = Math.sin((k - n) / 0.22 * 3.14) * 5; if (k > n && k - dt <= n) ring(...spot()); }); if (k > wait) { go('bite'); dip = 20; splash(10); onSound?.('knock'); } }
      if (phase === 'bite' && st.t - at > (calm ? 1.7 : 1.15)) { st.say('Gone!', w / 2, h * 0.4, '#ffd0c0', 26); dip = 0; phase = 'wait'; plan(); }
      if (phase === 'reel' && !ended) {
        if (st.t > next) { run = !run; next = st.t + (run ? 0.55 + Math.random() * 0.75 * pull : 0.9 + Math.random() * 1.1); if (run) { splash(12); onSound?.('knock'); } }
        if (hold) { dist -= dt * (run ? 0.045 : 0.21 / Math.sqrt(pull)); strain += dt * (run ? 0.8 * pull : 0.13); } else { dist += dt * (run ? 0.11 * pull : 0.015); strain -= dt * (run ? 0.35 : 0.75); }
        dist = Math.min(1.15, dist); strain = clamp(strain, 0, 1.08); sway = calm ? 0 : mix(sway, run ? Math.sin(st.t * 7) * 26 : Math.sin(st.t * 2) * 8, 0.12);
        over = strain >= 1 ? over + dt : 0;
        if (over > 0.3) { st.say('The line broke!', w / 2, h * 0.42, '#ff9a80', 26); phase = 'lost'; onSound?.('cut'); end(0); }
        else if (dist <= 0) { go('land'); splash(34); onSound?.('win'); end(1); }
      }
      // Rings on the water.
      for (let i = rings.length - 1; i >= 0; i--) { const r = rings[i], k = (st.t - r.t) / 1.1; if (k > 1) { rings.splice(i, 1); continue; } c.strokeStyle = `rgba(255,255,255,${(1 - k) * 0.7})`; c.lineWidth = 2; c.beginPath(); c.ellipse(r.x, r.y, (6 + k * 34) * r.s, (2 + k * 11) * r.s, 0, 0, 7); c.stroke(); }
      // The fish under the water.
      let [bx, by, s] = spot();
      if (phase === 'reel') { const L = (26 + size * 34) * s; c.save(); c.translate(bx, by + 8); c.rotate(run ? Math.sin(st.t * 14) * 0.25 : Math.sin(st.t * 3) * 0.1); c.fillStyle = 'rgba(14,34,54,0.55)'; c.beginPath(); c.ellipse(0, 0, L, L * 0.3, 0, 0, 7); c.fill(); c.beginPath(); c.moveTo(-L * 0.85, 0); c.lineTo(-L * 1.4, -L * 0.34); c.lineTo(-L * 1.4, L * 0.34); c.fill(); c.restore(); if (run && !calm && Math.random() < 0.3) st.juice(bx, by, '#e8f8ff', 3); }
      // Rod, line and float.
      const bend = phase === 'reel' ? strain : phase === 'bite' ? 0.35 : 0.06, rx = w * 0.97, ry = h * 1.04, tx = mix(w * 0.74, w * 0.6, bend), ty = mix(h * 0.2, h * 0.5, bend);
      let fx = bx, fy = by + dip;
      if (phase === 'cast') { fx = tx - 4; fy = ty + 40 + Math.sin(st.t * 2) * 3; }
      if (phase === 'fly') { const k = clamp((st.t - at) / 0.65); fx = mix(tx, st.w * x, k); fy = mix(ty, st.h * 0.44, k) - Math.sin(k * 3.14) * h * 0.16; }
      if (phase !== 'land' && phase !== 'lost') { c.strokeStyle = strain > 0.85 ? '#ff9a80' : 'rgba(255,255,255,0.85)'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(tx, ty); const sag = phase === 'reel' ? (1 - strain) * 26 : 30; c.quadraticCurveTo((tx + fx) / 2, (ty + fy) / 2 + sag, fx, fy - (phase === 'reel' ? 0 : 12)); c.stroke(); }
      if (phase !== 'reel' && phase !== 'land' && phase !== 'lost') { const k = phase === 'cast' ? 1 : 0.9; c.save(); if (phase === 'wait' || phase === 'bite') { c.beginPath(); c.rect(0, 0, w, by + 4); c.clip(); } c.fillStyle = '#fbf9f4'; c.beginPath(); c.ellipse(fx, fy - 2, 7 * k, 9 * k, 0, 0, 7); c.fill(); c.fillStyle = '#d8402c'; c.beginPath(); c.ellipse(fx, fy - 4, 7 * k, 7 * k, 0, Math.PI, 0); c.fill(); c.fillRect(fx - 1.5, fy - 18 * k, 3, 10 * k); c.restore(); }
      for (const [lw, col] of [[9, '#3a2418'], [6, '#a8743c'], [2, '#d8a868']]) { c.strokeStyle = col; c.lineCap = 'round'; c.lineWidth = lw; c.beginPath(); c.moveTo(rx, ry); c.quadraticCurveTo(mix(rx, tx, 0.45) + bend * 14, mix(ry, ty, 0.72) - bend * h * 0.06, tx, ty); c.stroke(); c.lineWidth = lw; }
      c.fillStyle = cloth || '#34558a'; c.beginPath(); c.moveTo(w, h * 0.9); c.lineTo(w * 0.955, h * 0.955); c.lineTo(w * 0.985, h + 2); c.lineTo(w, h + 2); c.fill(); c.fillStyle = skin || '#dca878'; c.beginPath(); c.ellipse(w * 0.945, h * 0.955, 15, 12, -0.7, 0, 7); c.fill(); c.strokeStyle = 'rgba(60,30,20,0.35)'; c.lineWidth = 1.5; for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(w * 0.945 - 7 + i * 6, h * 0.955 - 3 + i * 3, 5, 2.4, 4.4); c.stroke(); }
      if (phase === 'bite') { const k = 1 + Math.sin(st.t * 22) * 0.12; text(c, '!', bx, by - 34, 54 * k, '#ffe05a'); }
      if (phase === 'land' && img?.complete && img.naturalWidth) { const k = clamp((st.t - at) / 0.5), e = 1 - (1 - k) ** 3, W = Math.min(w * 0.62, 150 + size * 130), q = W / img.naturalWidth; c.save(); c.imageSmoothingEnabled = false; c.translate(w / 2, mix(h * 0.84, h * 0.48, e)); c.rotate(calm ? 0 : Math.sin(st.t * 16) * 0.12 * (1 - k * 0.6)); c.drawImage(img, -W / 2, -img.naturalHeight * q / 2, W, img.naturalHeight * q); c.restore(); }
      // How tight the line is, and how far the fish has come.
      if (phase === 'reel') {
        const W = Math.min(w - 40, 360), X = (w - W) / 2, Y = 44; c.fillStyle = 'rgba(16,26,40,0.72)'; box(c, X - 10, 12, W + 20, 62, 12); c.fill();
        const g = c.createLinearGradient(X, 0, X + W, 0); g.addColorStop(0, '#6ac07a'); g.addColorStop(0.55, '#e8d050'); g.addColorStop(0.85, '#e8683c'); g.addColorStop(1, '#d83028'); c.fillStyle = 'rgba(255,255,255,0.16)'; box(c, X, Y - 8, W, 12, 6); c.fill(); c.save(); box(c, X, Y - 8, W * clamp(strain), 12, 6); c.clip(); c.fillStyle = g; c.fillRect(X, Y - 8, W, 12); c.restore();
        c.fillStyle = '#fff6e0'; c.font = '14px DotGothic16, ui-monospace, monospace'; c.textAlign = 'left'; c.fillText('Line', X, Y - 14); c.textAlign = 'right'; c.fillText(strain > 0.8 ? 'Too tight!' : 'Good', X + W, Y - 14);
        c.fillStyle = 'rgba(255,255,255,0.16)'; box(c, X, Y + 14, W, 6, 3); c.fill(); c.fillStyle = '#8ad0f0'; box(c, X, Y + 14, W * clamp(1 - dist), 6, 3); c.fill();
        first += dt; text(c, run ? 'Let go!' : 'Pull!', w / 2, 104, 26, run ? '#ff9a80' : '#b8f08a');
      }
      const k = keys?.(), say = { cast: k ? 'Press Space to cast' : 'Tap to cast', wait: 'Wait until the float goes under', bite: k ? 'Space!' : 'Tap!', reel: k ? 'Space: pull or let go' : 'Hold to pull. Let go when it runs' }[phase];
      if (say) text(c, say, w < 460 ? w * 0.44 : w / 2, h - 18, w < 460 ? 15 : 17);
    };
    if (!img && calm) at = 0;
    const probe = () => ({ phase, run, strain, dist, hold });
    Craft.probe = { get fish() { return probe(); } };
    return { press() { if (phase === 'reel') hold = !hold; else { strike(); } }, result: new Promise(r => { done = r; }) };
  };
})();
