/* The Knife Journey: rare versions of every knife. A Shiny, Holo or Legendary
   santoku cuts the same foods as a plain one, with a boost on top. In the save
   they are "santoku+1", "santoku+2" and "santoku+3". */
(() => {
  const D = GAME_DATA, K = D.knives;

  /* points: added to every cut it suits. wear: sharpness lost per cut (plain: 7).
     zone: how wide the green zone is (plain: 0.26). */
  D.rarity = [
    { name: '', points: 0, wear: 7, zone: 0.26 },
    { name: 'Shiny', points: 6, wear: 5, zone: 0.30 },
    { name: 'Holo', points: 12, wear: 4, zone: 0.34 },
    { name: 'Legendary', points: 20, wear: 3, zone: 0.40 }
  ];

  /* The legendary ones have a name, a look and a little story. */
  const legends = {
    petty: ['First Light', 'migaki+damascus', 'They say it was made from the last bar of steel in a small workshop, before sunrise.'],
    santoku: ['Three Moons', 'migaki+damascus', 'Three moons are hidden in its waves. Nobody has ever found the third.'],
    nakiri: ['Green Thunder', 'kurouchi+tsuchime', 'The whole street hears it at dinner time.'],
    bunka: ['Fox Fire', 'kurouchi+damascus', 'A fox led the smith home through the snow. He made this to say thank you.'],
    gyuto: ['Red Ox', 'migaki+damascus+tsuchime', 'It took ten days to forge and one ox to pay for.'],
    honesuki: ['Night Heron', 'kurouchi', 'It finds the joint in the dark.'],
    sujihiki: ['Silver River', 'mirror+damascus', 'Look along the blade and you can see the Milky Way.'],
    'lib-funayuki': ['Harbour Star', 'nashiji+damascus', 'It went to sea for forty years and never rusted.'],
    deba: ['Sea Breaker', 'kasumi+damascus', 'The waves go quiet when it comes out of its box.'],
    'lib-kaniwari': ['Winter Claw', 'kasumi+damascus', 'Every crab on the coast knows its name.'],
    'lib-unagisaki': ['Summer Lightning', 'mirror+damascus', 'One flash, and the eel is ready for the grill.'],
    'lib-sobakiri': ['Thousand Threads', 'mirror+damascus', 'A thousand noodles, and every one the same.'],
    'lib-usuba': ['Paper Moon', 'kasumi+damascus', 'It once peeled a daikon into a sheet as long as the street.'],
    yanagiba: ['Willow Wind', 'mirror+damascus', 'It moves like a willow leaf on the water.'],
    'lib-takohiki': ['Eight Arms', 'mirror+damascus', 'The smith says an octopus gave him the idea.'],
    kiritsuke: ['Dragon Gate', 'kurouchi+damascus', 'Only head chefs may hold it. It can tell.'],
    'lib-magurokiri': ['Deep Blue', 'mirror+damascus', 'As long as a good story, and twice as sharp.'],
    'lib-german-chef-s-knife': ['Iron Waltz', 'mirror+damascus', 'One, two, three. One, two, three. It keeps the beat by itself.'],
    'lib-bread-knife': ['Golden Crust', 'mirror+damascus', 'Bakers leave a light on for it.'],
    'lib-meat-cleaver': ['The Anvil', 'kurouchi+damascus', 'Nobody has ever needed a second chop.'],
    'lib-french-chef-s-knife': ['La Flamme', 'mirror+damascus', 'It was quenched in the river on the longest night of the year.'],
    'lib-paring-knife': ['Tiny Queen', 'mirror+damascus', 'Small enough for a pocket, proud enough for a palace.'],
    'lib-boning-knife': ['Silent Step', 'mirror+damascus', 'You hear nothing. Then the work is done.'],
    'lib-tomato-knife': ['Ruby Drop', 'mirror+damascus', 'It has never squashed a tomato, and it never will.'],
    'lib-cheese-knife': ['Moon Cave', 'mirror+damascus', 'It slept in a cheese cave for a hundred years.'],
    'lib-carving-knife': ['Sunday King', 'mirror+damascus', 'The whole table stands up when it arrives.'],
    'lib-butcher-knife': ['Steel Bear', 'kurouchi+damascus', 'Heavy, honest and never in a hurry.'],
    'lib-salmon-slicer': ['Northern Light', 'mirror+damascus', 'Green and violet run along the edge on cold nights.']
  };

  /* Finish every quest in a town and its master gives you this legend. */
  D.townLegend = { sakai: 'yanagiba', echizen: 'nakiri', seki: 'gyuto', sanjo: 'deba', tokyo: 'lib-sobakiri', solingen: 'lib-german-chef-s-knife', thiers: 'lib-french-chef-s-knife', sheffield: 'lib-carving-knife' };

  D.base = id => K[id]?.base || id.split('+')[0];
  D.bases = Object.keys(legends);
  for (const id of D.bases) {
    const k = K[id], worth = k.price || 1000;
    [1, 2, 3].forEach(tier => {
      K[`${id}+${tier}`] = { base: id, tier, at: [], m: k.m, price: Math.round([0, worth * 2 + 1500, worth * 3 + 6000, worth * 4 + 20000][tier] / 100) * 100,
        ...(tier === 3 ? { name: legends[id][0], art: [id, legends[id][1]], story: legends[id][2] } : { art: [id, tier === 2 ? 'mirror' : 'migaki'] }) };
    });
  }
  Object.assign(K['x-honyaki'], { tier: 3, story: 'Every smith you met helped to make it.' });

  const found = (g, tier) => Object.keys(g.rare).filter(id => !tier || K[id]?.tier === tier).length;
  D.long.push(...[
    ['rare', 'Something Shines', 'Find 10 rare knives', g => found(g), 10, 3000],
    ['holo', 'All the Colours', 'Find 10 holo knives', g => found(g, 2), 10, 8000],
    ['legend', 'The Book of Legends', 'Find 12 legendary knives', g => found(g, 3), 12, 25000]
  ].map(([id, name, text, now, goal, yen]) => ({ id: `long-${id}`, name, text, now, goal, yen })));
  D.long.push(
    { id: 'long-games1', name: 'Good Sport', text: 'Win 15 chef challenges', now: g => g.stats.games || 0, goal: 15, yen: 5000 },
    { id: 'long-games2', name: 'The One to Beat', text: 'Beat every chef in every challenge', now: g => Object.keys(g.games).length, goal: 36, yen: 25000 }
  );
  D.daily.push(['games', 1, 'Win a chef challenge']);
  D.achievements.push(
    { id: 'game', name: 'Game On', text: 'Win a chef challenge', test: s => (s.games || 0) >= 1, yen: 500 },
    { id: 'rare', name: 'What a Shine!', text: 'Find your first rare knife', test: (s, g) => found(g) >= 1, yen: 500 },
    { id: 'legend', name: 'Touched by Legend', text: 'Find your first legendary knife', test: (s, g) => found(g, 3) >= 1, yen: 3000 }
  );
})();
