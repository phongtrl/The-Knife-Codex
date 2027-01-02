/* The Knife Journey: everything the game is made of. The engine is game.js. */
const GAME_DATA = (() => {
  /* What each knife is good at: 3 perfect, 2 good, 1 will do. */
  const knives = {
    petty: { price: 0, at: [], m: { peel: 3, herb: 2, tomato: 2, onion: 1, poultry: 1 } },
    santoku: { price: 1800, at: ['sakai', 'seki'], m: { onion: 3, veg: 2, meat: 2, herb: 2, tomato: 2, fish: 1, poultry: 1, daikon: 1, squash: 1 } },
    nakiri: { price: 1600, at: ['sakai', 'echizen'], m: { veg: 3, onion: 2, daikon: 2, herb: 2, squash: 2 } },
    bunka: { price: 2600, at: ['echizen'], m: { herb: 3, veg: 2, onion: 2, meat: 2, tomato: 2, fish: 1 } },
    gyuto: { price: 3600, at: ['seki', 'echizen'], m: { meat: 3, veg: 2, onion: 2, roast: 2, poultry: 2, squash: 2, tomato: 2, herb: 2, tuna: 1 } },
    honesuki: { price: 3200, at: ['seki'], m: { poultry: 3, bone: 2, meat: 1 } },
    sujihiki: { price: 4600, at: ['seki', 'tokyo'], m: { roast: 3, sashimi: 2, meat: 2, tuna: 2 } },
    'lib-funayuki': { price: 2800, at: ['sanjo'], m: { fish: 2, veg: 2, poultry: 1, sashimi: 1 } },
    deba: { price: 4200, at: ['sanjo', 'sakai'], m: { fish: 3, crab: 2, poultry: 2, bone: 1 } },
    'lib-kaniwari': { price: 5200, at: ['sanjo'], m: { crab: 3, fish: 2 } },
    'lib-unagisaki': { price: 3800, at: ['tokyo'], m: { eel: 3 } },
    'lib-sobakiri': { price: 5600, at: ['tokyo'], m: { noodle: 3 } },
    'lib-usuba': { price: 5400, at: ['sakai', 'tokyo'], need: { seals: 2 }, m: { daikon: 3, veg: 3, onion: 2 } },
    yanagiba: { price: 6800, at: ['tokyo', 'sakai'], m: { sashimi: 3, tuna: 2, fish: 1 } },
    'lib-takohiki': { price: 7800, at: ['tokyo'], need: { ach: 'world1' }, m: { sashimi: 3, tuna: 2 } },
    kiritsuke: { price: 9800, at: ['tokyo'], need: { ach: 'steady' }, m: { veg: 3, daikon: 2, sashimi: 2, tuna: 2, fish: 1 } },
    'lib-magurokiri': { price: 16000, at: ['tokyo'], need: { ach: 'match' }, m: { tuna: 3, sashimi: 1 } },
    'lib-german-chef-s-knife': { price: 3400, at: ['solingen'], m: { squash: 3, meat: 2, veg: 2, onion: 2, poultry: 2, bone: 1 } },
    'lib-bread-knife': { price: 2200, at: ['solingen', 'sheffield'], m: { bread: 3, tomato: 2 } },
    'lib-meat-cleaver': { price: 4800, at: ['solingen'], need: { ach: 'shift' }, m: { bone: 3, squash: 2, meat: 1 } },
    'lib-french-chef-s-knife': { price: 3600, at: ['thiers'], m: { herb: 3, onion: 3, meat: 2, veg: 2, tomato: 1 } },
    'lib-paring-knife': { price: 1200, at: ['thiers', 'solingen'], m: { peel: 3, tomato: 2 } },
    'lib-boning-knife': { price: 2900, at: ['thiers'], m: { poultry: 3, bone: 2, meat: 2 } },
    'lib-tomato-knife': { price: 1500, at: ['thiers'], m: { tomato: 3, bread: 1 } },
    'lib-cheese-knife': { price: 1800, at: ['thiers'], m: { cheese: 3 } },
    'lib-carving-knife': { price: 4200, at: ['sheffield'], m: { roast: 3, meat: 2 } },
    'lib-butcher-knife': { price: 4400, at: ['sheffield'], m: { meat: 3, bone: 2 } },
    'lib-salmon-slicer': { price: 3900, at: ['sheffield'], need: { ach: 'grass' }, m: { sashimi: 2, roast: 2, fish: 1 } },
    'x-honyaki': { price: 0, at: [], name: 'Festival Honyaki', art: ['yanagiba', 'honyaki'], m: { sashimi: 3, tuna: 3, fish: 2, roast: 2 } }
  };

  const foods = {
    peel: [['Potatoes', 'potato'], ['Ginger', 'potato']],
    herb: [['Shiso leaves', 'herb'], ['Chives', 'herb']],
    veg: [['Cabbage', 'cabbage'], ['Eggplant', 'eggplant']],
    onion: [['Onions', 'onion'], ['Long onions', 'leek']],
    daikon: [['Paper-thin daikon', 'daikon']],
    squash: [['Kabocha squash', 'squash']],
    tomato: [['Ripe tomatoes', 'tomato']],
    fish: [['A whole sea bream', 'fish'], ['A whole mackerel', 'fish']],
    sashimi: [['Salmon sashimi', 'salmon'], ['Squid sashimi', 'salmon']],
    tuna: [['A block of tuna', 'tuna']],
    eel: [['Fresh eel', 'eel']],
    crab: [['Snow crab', 'crab']],
    poultry: [['A whole chicken', 'chicken'], ['Chicken thighs', 'chicken']],
    meat: [['Beef', 'steak'], ['Pork shoulder', 'steak']],
    bone: [['Pork ribs', 'ribs']],
    bread: [['A crusty loaf', 'bread']],
    roast: [['A Sunday roast', 'roast'], ['Roast duck', 'roast']],
    noodle: [['Fresh soba', 'noodle']],
    cheese: [['Mountain cheese', 'cheese']]
  };

  /* Whetstones and tools. `tier` is a whetstone page in the Codex. cap: the
     sharpest edge it can give. start: how sharp a knife must be before it helps.
     from: Japanese seals you need. Saves keep the ids. */
  const stones = [
    { id: 120, tier: 'coarse', name: '120 stone', price: 500, cap: 40, start: 0, from: 0, text: 'The roughest. For a broken tip or very deep chips.' },
    { id: 220, tier: 'coarse', name: '220 stone', price: 700, cap: 50, start: 0, from: 0, text: 'Takes away steel fast. Good for thinning a thick blade.' },
    { id: 400, tier: 'coarse', name: '400 stone', price: 900, cap: 60, start: 0, from: 0, text: 'Repairs chips without removing too much.' },
    { id: 'diamond', tier: 'coarse', name: 'Diamond plate', price: 5200, cap: 65, start: 0, from: 3, text: 'Bites on hard powder steels that other stones only slide over.' },
    { id: 800, tier: 'medium', name: '800 stone', price: 800, cap: 70, start: 0, from: 0, text: 'Quick and a little rough. Leaves an edge with bite.' },
    { id: 1000, tier: 'medium', name: '1000 stone', price: 0, cap: 75, start: 0, from: 0, text: 'The everyday stone. If you own only one, own this.' },
    { id: 2000, tier: 'medium', name: '2000 stone', price: 1700, cap: 83, start: 45, from: 1, text: 'Sets a clean edge and makes the next stone easier.' },
    { id: 3000, tier: 'fine', name: '3000 stone', price: 2600, cap: 90, start: 60, from: 1, text: 'Takes out the scratches from the 1000.' },
    { id: 5000, tier: 'fine', name: '5000 stone', price: 4400, cap: 95, start: 72, from: 2, text: 'A light polish for smooth push cuts.' },
    { id: 6000, tier: 'very-fine', name: '6000 stone', price: 6000, cap: 100, start: 80, from: 2, text: 'A polishing stone for a very keen edge.' },
    { id: 8000, tier: 'very-fine', name: '8000 stone', price: 9500, cap: 105, start: 86, from: 3, text: 'For slicers. The last stone before the strop.' },
    { id: 10000, tier: 'ultra-fine', name: '10000 stone', price: 17000, cap: 110, start: 92, from: 4, text: 'A mirror edge for single-bevel sashimi knives.' },
    { id: 'hana', tier: 'ultra-fine', name: 'Hana’s natural stone', price: 0, cap: 112, start: 92, from: 9, gift: true, text: 'Out of a mountain near Kyoto. Older than anyone you know.' },
    { id: 'truing', tier: 'tool', name: 'Flattening stone', price: 1200, cap: 0, start: 0, from: 0, text: 'Keeps your stones flat, so the angle is easier to hold.' },
    { id: 'strop', tier: 'tool', name: 'Leather strop', price: 1500, cap: 0, start: 0, from: 1, text: 'Takes off the last burr. After sharpening, your edge lasts longer.' },
    { id: 'eraser', tier: 'tool', name: 'Rust eraser', price: 400, cap: 0, start: 0, from: 0, text: 'Rubs rust off carbon steel. Customers with rusty knives will come.' }
  ];
  /* What customers bring, after the repair guide in the Codex. fit: the right
     stones or levels. why: what you learn. */
  const repairs = [
    { fit: ['medium'], pay: 1, line: 'It crushes tomatoes. Just plain dull.', why: 'Dull but not damaged: start on a medium stone, around 1000.' },
    { fit: ['medium'], pay: 1, line: 'It hasn’t seen a stone for a year.', why: 'A medium stone does the main work. Most cooks need nothing more.' },
    { fit: ['medium', 'coarse'], pay: 1.05, chips: 2, line: 'My nail catches on the edge somewhere.', why: 'Small chips usually come out on a 1000. If they won’t, go coarse for a moment.' },
    { fit: ['coarse'], pay: 1.2, chips: 4, line: 'My son opened a tin with it. Can you save it?', why: 'Deep chips need a coarse stone, 120 to 400. Then you build the edge up again.' },
    { fit: ['coarse', 'medium'], pay: 1.15, knife: 'nakiri', line: 'It is sharp, but it gets stuck in every carrot.', why: 'The blade is too thick behind the edge. Thin it on a coarse or medium stone.' },
    { fit: ['fine'], pay: 1.4, line: 'It cuts, but it feels scratchy. I want it smooth.', why: 'A fine stone takes out the scratches and polishes the edge.' },
    { fit: ['fine', 'very-fine'], pay: 1.5, knife: 'sujihiki', line: 'I slice roast beef all evening. Can you make it glide?', why: 'A fine or very fine stone is right for clean slices.' },
    { fit: ['very-fine', 'ultra-fine'], pay: 1.9, knife: 'yanagiba', line: 'This is my sashimi knife. One pull, one slice, please.', why: 'Push cuts through fish need a very fine stone, 6000 or more.' },
    { fit: ['ultra-fine'], pay: 2.4, knife: 'yanagiba', line: 'For my sushi counter. I want to see my face in it.', why: 'Only an ultra fine stone, 10000 or more, gives a mirror.' },
    { fit: ['diamond'], pay: 2.1, knife: 'gyuto', line: 'It’s a modern powder steel. No stone bites on it!', why: 'Very hard powder steels are easiest with diamond.' },
    { fit: ['eraser'], pay: 1.2, knife: 'deba', rust: true, line: 'I forgot it in the sink overnight. Look at this rust!', why: 'Orange rust comes off with a rust eraser. The grey patina may stay, it protects the steel.' },
    { fit: ['strop'], pay: 1.2, line: 'I sharpened it myself, and now it feels rough on one side.', why: 'That is a leftover burr. A few light strokes on leather take it off.' }
  ];

  const rolls = [
    { name: 'Cloth wrap', cap: 3, price: 0 },
    { name: 'Canvas folder', cap: 6, price: 1500 },
    { name: 'Waxed canvas roll', cap: 10, price: 4500 },
    { name: 'Leather roll', cap: 16, price: 11000 },
    { name: 'Chef’s case', cap: 24, price: 22000 },
    { name: 'Master’s chest', cap: 40, price: 38000 }
  ];

  /* Three town plans. [tile, x, y, w, h]; buildings are [x, y, w, door]. */
  const plans = {
    grid: { w: 22, h: 18,
      ops: [['=', 1, 7, 20, 2], ['=', 10, 9, 2, 6], ['=', 5, 6, 1, 1], ['=', 15, 6, 1, 1], ['=', 5, 14, 12, 2],
        [',', 8, 10, 2, 3], [',', 18, 15, 3, 2], [',', 1, 15, 3, 2], ['f', 9, 3, 3, 2], ['f', 1, 9, 2, 1], ['L', 9, 6, 1, 1], ['L', 12, 6, 1, 1], ['D', 19, 4, 2, 2], ['D', 1, 3, 1, 2]],
      b: { forge: [3, 2, 5, 2], shop: [13, 2, 5, 2], kitchen: [3, 10, 5, 2], station: [13, 10, 6, 3] },
      rival: [8, 6], folk: [[14, 9], [3, 9]], finds: [[20, 16], [1, 16], [9, 12]] },
    pond: { w: 24, h: 19,
      ops: [['=', 11, 6, 2, 6], ['=', 3, 11, 18, 2], ['=', 7, 13, 1, 4], ['=', 7, 17, 7, 1],
        ['~', 2, 14, 4, 3], [',', 17, 14, 5, 4], [',', 2, 2, 5, 3], ['f', 17, 2, 4, 2], ['f', 8, 8, 2, 2], ['L', 10, 10, 1, 1], ['L', 13, 10, 1, 1], ['D', 20, 4, 2, 2]],
      b: { shop: [9, 2, 6, 3], kitchen: [2, 7, 5, 2], forge: [17, 7, 5, 2], station: [9, 13, 6, 3] },
      rival: [15, 10], folk: [[8, 10], [16, 13]], finds: [[21, 17], [2, 2], [18, 5]] },
    river: { w: 26, h: 18,
      ops: [['~', 12, 0, 2, 18], ['=', 2, 8, 10, 2], ['H', 12, 8, 2, 2], ['=', 14, 8, 10, 2], ['=', 5, 7, 1, 1], ['=', 19, 7, 1, 1],
        ['=', 9, 10, 1, 6], ['=', 5, 15, 5, 1], ['=', 15, 10, 1, 6], ['=', 15, 15, 6, 1], [',', 9, 2, 3, 5], [',', 14, 2, 2, 5], ['f', 10, 11, 2, 2], ['f', 23, 11, 2, 3], ['L', 8, 7, 1, 1], ['L', 16, 7, 1, 1], ['D', 1, 3, 1, 3], ['D', 23, 4, 2, 2]],
      b: { forge: [3, 3, 5, 2], kitchen: [3, 11, 5, 2], shop: [17, 3, 5, 2], station: [17, 11, 6, 3] },
      rival: [7, 10], folk: [[16, 10], [21, 7]], finds: [[11, 2], [14, 2], [24, 16]] }
  };

  /* Towns in story order. West = side trips by plane. */
  const towns = {
    sakai: { name: 'Sakai', kanji: '堺', plan: 'grid', style: 'jp', tree: 'sakura', pay: 1, level: 42, prize: 1500,
      about: 'Home of single-bevel knives near Osaka.',
      master: ['Hana', { skin: 2, hair: 'bun', hairColor: 6, top: 'samue', topColor: 3, eyes: 0, face: 'calm', hat: 'none', body: 'slim' }],
      rival: ['Ren', { skin: 1, hair: 'spiky', hairColor: 1, top: 'happi', topColor: 0, eyes: 3, face: 'determined', hat: 'band', body: 'average' }],
      need: { jobs: 2, own: ['santoku', 'nakiri'] }, foods: ['veg', 'onion', 'herb', 'peel'],
      task: 'An edge is a promise, little one. Sharpen two knives for the neighbours, buy a santoku or a nakiri, then cook against Ren.',
      taunt: 'You are Hana’s new helper? Let’s see who cuts cleaner!', lose: 'Hmph. Your edge was better. This time!',
      reward: 'Take the train to Echizen. The smiths there will teach you about fire.',
      folk: ['Sakai has made knives for around 600 years. One person forges, another grinds, another fits the handle.', 'Travellers rest in the tall grass. Cook for them and they pay you.'] },
    echizen: { name: 'Echizen', kanji: '越前', plan: 'pond', style: 'jp', tree: 'pine', pay: 1.4, level: 50, prize: 2500,
      about: 'A mountain valley of blacksmiths in Fukui.',
      master: ['Genzo', { skin: 3, hair: 'shaved', hairColor: 6, top: 'apron', topColor: 5, eyes: 1, face: 'determined', hat: 'band', body: 'broad' }],
      rival: ['Mio', { skin: 1, hair: 'bob', hairColor: 0, top: 'samue', topColor: 4, eyes: 2, face: 'happy', hat: 'none', body: 'slim' }],
      need: { jobs: 2, own: ['bunka', 'nakiri'] }, foods: ['veg', 'daikon', 'squash', 'herb'],
      task: 'Steel listens to patient hands. Do two sharpening jobs here and carry a bunka or a nakiri. Then face Mio.',
      taunt: 'Vegetables are my favourite. Ready?', lose: 'So clean! You must show me that cut.',
      reward: 'Take this 3000 stone. A finer stone leaves a finer edge. Seki is next.', gift: 3000,
      folk: ['Echizen smiths stack two blades and hammer them together, so they stay hot for longer.', 'A 1000 stone only gets a knife so sharp. Finer stones take it further.'] },
    seki: { name: 'Seki', kanji: '関', plan: 'river', style: 'jp', tree: 'maple', pay: 1.8, level: 57, prize: 3500,
      about: 'A sword town in Gifu that turned to kitchen knives.',
      master: ['Shiro', { skin: 1, hair: 'topknot', hairColor: 5, top: 'happi', topColor: 2, eyes: 4, face: 'calm', hat: 'none', body: 'average' }],
      rival: ['Daichi', { skin: 2, hair: 'short', hairColor: 2, top: 'jacket', topColor: 1, eyes: 0, face: 'determined', hat: 'toque', body: 'broad' }],
      need: { shifts: 1, own: ['gyuto'] }, foods: ['meat', 'poultry', 'roast', 'onion'],
      task: 'Our swords became kitchen knives. Work one shift in the kitchen with a gyuto in your roll, then challenge Daichi.',
      taunt: 'Meat is a serious business. Show me!', lose: 'You read the grain perfectly. Respect.',
      reward: 'Any station can now take you to the airport, and on to Europe. Their knives are worth knowing too. In Japan, Sanjo is next.',
      folk: ['Swordsmiths came to Seki long ago for its good clay, charcoal and water.', 'Use the right knife for the food. A perfect match earns the most.'] },
    sanjo: { name: 'Sanjo', kanji: '三条', plan: 'pond', flip: true, style: 'jp', snow: true, tree: 'pine', pay: 2.3, level: 63, prize: 5000,
      about: 'Snow country and metalwork in Niigata.',
      master: ['Yuki', { skin: 0, hair: 'long', hairColor: 6, top: 'samue', topColor: 2, eyes: 2, face: 'calm', hat: 'none', body: 'slim' }],
      rival: ['Koji', { skin: 3, hair: 'curly', hairColor: 0, top: 'hoodie', topColor: 1, eyes: 1, face: 'wink', hat: 'none', body: 'average' }],
      need: { jobs: 3, own: ['deba', 'lib-funayuki'] }, foods: ['fish', 'crab', 'fish', 'sashimi', 'veg'],
      task: 'The sea is close and winter is long. Do three sharpening jobs and carry a deba or a funayuki. Koji waits by the fish.',
      taunt: 'I grew up gutting fish. Careful!', lose: 'Not a bone broken. Beautiful work!',
      reward: 'You are ready for Tokyo. Bring your best knives.',
      folk: ['Floods kept ruining the fields here, so farmers began making nails. That started Sanjo’s metalwork.', 'A deba is thick and heavy so it can take off a fish head.'] },
    tokyo: { name: 'Tokyo', kanji: '東京', plan: 'grid', style: 'city', paved: true, tree: 'sakura', pay: 3, level: 64, prize: 8000,
      about: 'Kappabashi shops and the great fish market.',
      master: ['Arata', { skin: 2, hair: 'short', hairColor: 6, top: 'jacket', topColor: 1, eyes: 0, face: 'calm', hat: 'toque', body: 'average' }],
      rival: ['Sumire', { skin: 1, hair: 'ponytail', hairColor: 7, top: 'jacket', topColor: 6, eyes: 5, face: 'determined', hat: 'none', body: 'slim' }],
      need: { shifts: 2, own: ['yanagiba', 'lib-takohiki'] }, foods: ['sashimi', 'tuna', 'eel', 'noodle', 'daikon'],
      task: 'This city eats with its eyes. Work two shifts and carry a yanagiba or a takohiki. Then stand against Sumire.',
      taunt: 'One pull, one slice. Do not blink.', lose: 'Your slices shone. I have more to learn.',
      reward: 'Five seals! You may enter the Grand Knife Festival. Speak to me when your knives are sharp.',
      folk: ['Kappabashi is the street where cooks buy their knives, pots and even plastic food.', 'Long slicing knives are pulled in one stroke, never sawed.'] },
    solingen: { name: 'Solingen', west: true, plan: 'river', flip: true, style: 'timber', tree: 'oak', pay: 2, level: 52, prize: 3500,
      about: 'Germany’s city of blades.',
      master: ['Greta', { skin: 1, hair: 'bun', hairColor: 3, top: 'apron', topColor: 2, eyes: 2, face: 'happy', hat: 'none', body: 'average' }],
      rival: ['Emil', { skin: 0, hair: 'short', hairColor: 3, top: 'jacket', topColor: 1, eyes: 2, face: 'determined', hat: 'toque', body: 'broad' }],
      need: { shifts: 1, own: ['lib-german-chef-s-knife'] }, foods: ['squash', 'meat', 'bread', 'bone', 'onion'],
      task: 'Welcome! Our knives are thick, tough and curved for rocking. Buy a German chef’s knife, work one shift, then cook against Emil.',
      taunt: 'Strong knife, strong cook!', lose: 'Wunderbar! You rocked that blade like a local.',
      reward: 'Here is the stamp of Solingen. Come back any time.',
      folk: ['Only knives made in Solingen may carry the city’s name. It is protected by law.', 'German knives use softer steel. They bend before they chip, and a honing steel keeps them going.'] },
    thiers: { name: 'Thiers', west: true, plan: 'pond', style: 'stone', tree: 'oak', pay: 2, level: 55, prize: 3800,
      about: 'The French capital of cutlery.',
      master: ['Luc', { skin: 1, hair: 'curly', hairColor: 2, top: 'apron', topColor: 1, eyes: 1, face: 'wink', hat: 'none', body: 'average' }],
      rival: ['Odette', { skin: 4, hair: 'bob', hairColor: 0, top: 'jacket', topColor: 1, eyes: 3, face: 'happy', hat: 'toque', body: 'slim' }],
      need: { shifts: 1, own: ['lib-french-chef-s-knife', 'lib-paring-knife'] }, foods: ['herb', 'peel', 'tomato', 'cheese', 'poultry', 'onion'],
      task: 'The river turned our grinding wheels. Buy a French chef’s knife or a paring knife, work one shift, then meet Odette.',
      taunt: 'Small cuts, big flavour. Allez!', lose: 'Magnifique! Not one bruised leaf.',
      reward: 'The stamp of Thiers is yours. Santé!',
      folk: ['Grinders in Thiers used to lie on their stomachs over the wheel, sometimes with a dog on their legs for warmth.', 'The French chef’s knife has a straighter edge than the German one.'] },
    sheffield: { name: 'Sheffield', west: true, plan: 'grid', flip: true, style: 'brick', tree: 'oak', pay: 2.2, level: 58, prize: 4200,
      about: 'England’s Steel City.',
      master: ['Mabel', { skin: 0, hair: 'bob', hairColor: 6, top: 'hoodie', topColor: 4, eyes: 2, face: 'happy', hat: 'none', body: 'broad' }],
      rival: ['Alfie', { skin: 5, hair: 'twists', hairColor: 0, top: 'apron', topColor: 3, eyes: 0, face: 'wink', hat: 'band', body: 'average' }],
      need: { jobs: 2, own: ['lib-carving-knife', 'lib-butcher-knife'] }, foods: ['roast', 'meat', 'bread', 'roast', 'cheese'],
      task: 'Steel runs in our river, love. Do two sharpening jobs, buy a carving or a butcher knife, then try Alfie’s Sunday roast.',
      taunt: 'Nobody carves a roast like me!', lose: 'Well I never. Thin as paper, that.',
      reward: 'Sheffield’s stamp, and well earned. Mind how you go!',
      folk: ['Stainless steel took off here after Harry Brearley’s work in 1913.', 'A roast needs a long, narrow knife, so each slice comes off in one go.'] }
  };

  const achievements = [
    ['edge', 'First Edge', 'Finish a sharpening job', s => s.jobs >= 1, 200],
    ['jobs', 'Busy Stones', 'Finish 15 sharpening jobs', s => s.jobs >= 15, 1500],
    ['steady', 'Steady Hands', 'Get five perfect sharpenings', s => s.perfect >= 5, 1500],
    ['duel', 'First Win', 'Win a kitchen duel', s => s.duels >= 1, 500],
    ['match', 'The Right Knife', 'Use a perfect match 25 times', s => s.match >= 25, 2000],
    ['shift', 'Line Cook', 'Work three kitchen shifts', s => s.shifts >= 3, 800],
    ['grass', 'Friend of the Road', 'Cook for eight travellers', s => s.grass >= 8, 1200],
    ['five', 'Collector', 'Own five knives', (s, g) => Object.keys(g.knives).length >= 5, 800],
    ['ten', 'Serious Collector', 'Own ten knives', (s, g) => Object.keys(g.knives).length >= 10, 3000],
    ['twenty', 'Walking Museum', 'Own twenty knives', (s, g) => Object.keys(g.knives).length >= 20, 8000],
    ['roll', 'Room to Grow', 'Buy a bigger roll', (s, g) => g.roll >= 1, 300],
    ['mirror', 'From Rough to Mirror', 'Own a stone from all five levels in the Codex', (s, g) => ['coarse', 'medium', 'fine', 'very-fine', 'ultra-fine'].every(t => g.stones.some(id => stones.find(x => x.id === id)?.tier === t)), 4000],
    ['leather', 'Well Packed', 'Own the leather roll', (s, g) => g.roll >= 3, 2000],
    ['rich', 'Honest Money', 'Earn ¥50,000 in all', s => s.earned >= 50000, 3000],
    ['world1', 'Going West', 'Earn a stamp in Europe', (s, g) => ['solingen', 'thiers', 'sheffield'].some(t => g.seals.includes(t)), 1500],
    ['world3', 'World of Knives', 'Earn all three European stamps', (s, g) => ['solingen', 'thiers', 'sheffield'].every(t => g.seals.includes(t)), 6000],
    ['seals', 'Five Seals', 'Earn all five Japanese seals', (s, g) => ['sakai', 'echizen', 'seki', 'sanjo', 'tokyo'].every(t => g.seals.includes(t)), 5000],
    ['champion', 'Festival Champion', 'Win the Grand Knife Festival', (s, g) => !!g.flags.champion, 10000]
  ].map(([id, name, text, test, yen]) => ({ id, name, text, test, yen }));

  const rooms = {
    forge: ['wwwwwwwwwww', 'wwhhwsswggw', 'wooooooooow', 'wooooooooow', 'wcoooooootw', 'wcoooooootw', 'wooooeoooow'],
    shop: ['wwwwwwwwwww', 'wsswsswsssw', 'wooooooooow', 'wokkkkkkoow', 'wooooooooow', 'wctooooootw', 'wooooeoooow'],
    kitchen: ['wwwwwwwwwww', 'wqqqwwssbbw', 'wooooooooow', 'wokkkkkkoow', 'wooooooooow', 'wotoooootow', 'wooooeoooow']
  };

  const keepers = {
    shop: { skin: 2, hair: 'short', hairColor: 0, top: 'happi', topColor: 3, eyes: 1, face: 'happy', hat: 'none', body: 'average' },
    kitchen: { skin: 1, hair: 'short', hairColor: 1, top: 'jacket', topColor: 1, eyes: 0, face: 'calm', hat: 'toque', body: 'broad' }
  };

  return { knives, foods, stones, repairs, rolls, plans, towns, achievements, rooms, keepers,
    japan: ['sakai', 'echizen', 'seki', 'sanjo', 'tokyo'], west: ['solingen', 'thiers', 'sheffield'],
    look: {
      skin: ['#f8dcc4', '#f0c8a0', '#dca878', '#b87c50', '#8a5634', '#5e3a26'],
      hairColor: ['#2a2430', '#4a3028', '#7a4a2c', '#d8a850', '#b04a30', '#5a5a68', '#c8c8d0', '#5a4a90', '#c86a90', '#3a7a78'],
      hair: ['short', 'spiky', 'bob', 'long', 'ponytail', 'bun', 'topknot', 'curly', 'twists', 'shaved'],
      eyes: ['#4a3024', '#2a2430', '#3a78b0', '#3a8050', '#8a6a30', '#6a4a98'],
      face: ['calm', 'happy', 'determined', 'surprised', 'wink', 'sleepy'],
      body: ['slim', 'average', 'broad'],
      top: ['jacket', 'apron', 'samue', 'happi', 'hoodie'],
      topColor: ['#b8443c', '#f0ece4', '#34558a', '#4a7a50', '#8a6ab0', '#6a4a34', '#2e2c34', '#d89a3c'],
      hat: ['none', 'band', 'toque', 'cap']
    } };
})();
