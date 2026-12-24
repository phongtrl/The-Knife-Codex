/* ============================================================
   The Knife Codex — knife drawings
   One drawing per Codex knife, in millimetres, so every knife is
   shown to the same scale. x = 0 is the heel, y = 0 the spine.
     top   = spine from the heel to the tip
     edge  = cutting edge from the tip back to the heel
     h     = blade height at the heel, bevel = height of the bevel
     wood  = handle: 'dark' (walnut) or 'light' (ho wood)
   ============================================================ */
const KNIFE_ART = {
  gyuto:     { h: 49, bevel: 13, wood: 'dark',  top: 'L150,1 Q214,6 240,37',            edge: 'C206,48 150,50 95,50 L0,49' },
  santoku:   { h: 46, bevel: 12, wood: 'dark',  top: 'L112,1 C148,3 169,18 175,38',     edge: 'C150,46 112,47 80,47 L0,46' },
  nakiri:    { h: 50, bevel: 13, wood: 'dark',  top: 'L162,1 Q170,1 170,8 L170,42 Q169,49 160,50', edge: 'L0,50' },
  petty:     { h: 28, bevel: 8,  wood: 'dark',  top: 'L80,1 Q120,5 135,20',             edge: 'C112,27 75,29 50,29 L0,28' },
  sujihiki:  { h: 38, bevel: 10, wood: 'dark',  top: 'L195,1 Q248,6 270,28',            edge: 'C236,37 170,39 120,39 L0,38' },
  yanagiba:  { h: 33, bevel: 17, wood: 'light', top: 'L205,1 Q264,6 285,31',            edge: 'C250,34 180,34 120,34 L0,33' },
  deba:      { h: 54, bevel: 25, wood: 'light', top: 'L105,1 Q156,8 180,44',            edge: 'C150,54 100,55 70,55 L0,54' },
  honesuki:  { h: 40, bevel: 11, wood: 'dark',  top: 'L10,1 L150,34',                   edge: 'C120,40 90,41 60,41 L0,40' },
  kiritsuke: { h: 46, bevel: 20, wood: 'light', top: 'L212,1 L250,38',                  edge: 'C216,45 150,47 100,47 L0,46' },
  bunka:     { h: 47, bevel: 13, wood: 'dark',  top: 'L138,1 L175,37',                  edge: 'C150,46 110,48 75,48 L0,47' }
};

/* Draw every knife once as a <symbol>; the page then refers to them. */
(function () {
  const symbols = Object.entries(KNIFE_ART).map(([id, k]) => {
    const blade = `M-14,3 L0,0 ${k.top} ${k.edge} L0,24 Q0,19 -14,19Z`;
    return `
      <symbol id="knife-${id}" viewBox="-146 -4 436 62" overflow="visible">
        <clipPath id="clip-${id}"><path d="${blade}" /></clipPath>
        <rect class="ka-${k.wood}" x="-142" y="-1.5" width="104" height="25" rx="3" />
        <path class="ka-facet" d="M-140,5.5 H-38 M-140,16.5 H-38" />
        <path class="ka-ferrule" d="M-40,-1.5 h28 v25 h-28Z" />
        <path class="ka-shine" d="M-38,5.5 h25 M-38,16.5 h25" />
        <path class="ka-bevel" d="${blade}" />
        <g clip-path="url(#clip-${id})">
          <path class="ka-face" d="${blade}" transform="translate(0,${-k.bevel})" />
          <path class="ka-face" d="M-20,-5 H${id === 'nakiri' ? 300 : 60} V${k.h - k.bevel} H-20Z" />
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
  return `<svg class="knife-art ${cls}" viewBox="-146 -4 436 62" aria-hidden="true"><use href="#knife-${id}" x="-146" y="-4" width="436" height="62" /></svg>`;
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
      <rect class="rack-hit" x="-146" y="-6" width="440" height="${Math.max(KNIFE_ART[id].h, 30) + 12}" />
      <use href="#knife-${id}" x="-146" y="-4" width="436" height="62" />
    </g>`;
  }).join('');
  const w = x + 5;
  return `<svg class="rack" viewBox="0 0 ${w} 452" ${interactive ? 'role="group" aria-label="Your knife rack"' : 'aria-hidden="true"'}>
    <rect class="rack-shade" x="0" y="214" width="${w}" height="42" rx="5" />
    <rect class="rack-bar" x="0" y="210" width="${w}" height="42" rx="5" />
    <path class="rack-grain" d="M8,220 H${w - 40} M30,230 H${w - 8} M8,241 H${w - 90}" />
    ${knives}
  </svg>`;
}
