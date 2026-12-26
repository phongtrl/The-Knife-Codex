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

/* A knife drawing. All use the same view box, so sizes compare correctly. */
function knifeArt(id, cls = '') {
  if (!KNIFE_ART[id]) return '';
  return `<svg class="knife-art ${cls}" viewBox="-162 -8 452 66" aria-hidden="true"><use href="#knife-${id}" x="-162" y="-8" width="452" height="66" /></svg>`;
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
