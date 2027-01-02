/* The Knife Journey: what there is to find in the big cities. Sights, museums,
   places to eat, fish, cats, small talk and the quests that go with them.
   Saves keep the numbers and ids: add new ones at the end of a list. */
(() => {
  const D = GAME_DATA;
  const look = (skin, hair, hairColor, top, topColor, eyes, face, hat, body) => ({ skin, hair, hairColor, top, topColor, eyes, face, hat, body });

  /* ---------- Three more people in every town: one fishes, one sells old
     things, one knows the way. Places are in game-world.js. ---------- */
  const more = {
    sakai: [['Isamu', look(3, 'short', 6, 'happi', 2, 0, 'calm', 'band', 'broad')], ['Fumi', look(1, 'bun', 5, 'samue', 6, 1, 'wink', 'none', 'average')], ['Hinata', look(2, 'bob', 1, 'hoodie', 5, 3, 'happy', 'cap', 'slim')]],
    echizen: [['Kaoru', look(2, 'ponytail', 0, 'hoodie', 3, 2, 'calm', 'cap', 'average')], ['Denji', look(3, 'shaved', 6, 'apron', 4, 0, 'happy', 'none', 'broad')], ['Shizuku', look(1, 'long', 0, 'samue', 2, 4, 'calm', 'none', 'slim')]],
    seki: [['Takumi', look(3, 'spiky', 0, 'happi', 1, 0, 'determined', 'band', 'average')], ['Oume', look(1, 'bun', 6, 'samue', 0, 1, 'happy', 'none', 'average')], ['Mitsu', look(2, 'curly', 1, 'hoodie', 4, 5, 'happy', 'none', 'slim')]],
    sanjo: [['Kenta', look(2, 'short', 0, 'hoodie', 2, 0, 'sleepy', 'cap', 'broad')], ['Fuki', look(0, 'bob', 6, 'apron', 0, 2, 'wink', 'none', 'average')], ['Riku', look(2, 'spiky', 1, 'hoodie', 0, 3, 'happy', 'none', 'slim')]],
    tokyo: [['Shun', look(1, 'short', 5, 'jacket', 3, 0, 'calm', 'cap', 'average')], ['Madoka', look(2, 'ponytail', 7, 'apron', 6, 5, 'wink', 'none', 'slim')], ['Leo', look(4, 'twists', 0, 'hoodie', 5, 1, 'surprised', 'none', 'average')]],
    solingen: [['Klaus', look(0, 'short', 6, 'apron', 3, 2, 'calm', 'cap', 'broad')], ['Helga', look(1, 'bun', 4, 'apron', 6, 3, 'wink', 'none', 'average')], ['Mina', look(0, 'ponytail', 3, 'hoodie', 0, 2, 'happy', 'none', 'slim')]],
    thiers: [['Marcel', look(1, 'curly', 6, 'hoodie', 2, 1, 'sleepy', 'cap', 'broad')], ['Colette', look(2, 'bob', 4, 'apron', 1, 3, 'wink', 'none', 'average')], ['Hugo', look(4, 'curly', 0, 'hoodie', 5, 0, 'happy', 'none', 'slim')]],
    sheffield: [['Doris', look(0, 'bun', 6, 'hoodie', 3, 2, 'calm', 'cap', 'average')], ['Reg', look(0, 'shaved', 5, 'apron', 2, 2, 'wink', 'none', 'broad')], ['Priya', look(3, 'long', 0, 'hoodie', 6, 1, 'happy', 'none', 'slim')]]
  };
  const talk = {
    sakai: ['The sea has good days and bad days. So do I.', 'Every old thing has a story. Most of mine are even true.', 'I take a photo of every sight in town. Have you seen them all?'],
    echizen: ['Mountain water is so cold that the fish are always awake.', 'Rust is only dirt with a longer name.', 'Good paper needs cold, clean water. So do whetstones!'],
    seki: ['The cormorants catch more than I do. Don’t tell anybody.', 'My husband sharpened swords. I sharpen prices.', 'I paint the pond every week. It is never the same twice.'],
    sanjo: ['Winter fishing is easy. You only have to feel your fingers.', 'Snow hides many things. In spring I find them, and then I sell them.', 'When the wind is right, a whole team holds one kite!'],
    tokyo: ['Ten million people, and the gobies still bite.', 'Kappabashi sells new things. I sell the better ones.', 'I came for three days. That was two months ago.'],
    solingen: ['The river was dirty when I was young. Now the fish are back.', 'Grandmother’s drawer, grandfather’s shed: that is where good knives sleep.', 'I know every path in the valley. Ask me!'],
    thiers: ['I am not sleeping. I am listening to the river.', 'A knife without rust has no secrets, monsieur, madame.', 'The best view in town is free. Go and look!'],
    sheffield: ['Sit still, be quiet, and the river will come to you.', 'One man’s rust is another man’s Tuesday.', 'City on one side, moors on the other. You can walk from one to the other!']
  };
  Object.keys(more).forEach(t => { D.people[t].push(...more[t]); D.towns[t].folk.push(...talk[t]); });

  /* ---------- Sights: five in every town, all real ---------- */
  D.sights = {
    sakai: [
      ['Daisen Kofun', '大仙古墳', 'A tomb in the shape of a keyhole, about 486 metres long. Three moats go around it, and nobody may walk on it. It became World Heritage in 2019.'],
      ['Old Sakai Lighthouse', '旧堺燈台', 'Built of wood in 1877, and paid for by the people of Sakai. It is 11.3 metres tall, and its light shone until 1968.'],
      ['Nanshuji Temple', '南宗寺', 'Tea masters came here to learn Zen. In the grounds is a tea room of only two mats, in the style Sen no Rikyu loved.'],
      ['Sen no Rikyu', '千利休', 'The most famous tea master of Japan was born in Sakai in 1522. He made the tea ceremony small, calm and simple.'],
      ['The knife makers’ street', '堺打刃物', 'Smiths, sharpeners and handle makers still work near each other here. Many professional Japanese cooks use a knife from Sakai.']
    ],
    echizen: [
      ['Shrine of the paper goddess', '岡太神社・大瀧神社', 'Japan’s only shrine for a goddess of paper. Its roofs lie on top of each other like waves. The hall is from 1843.'],
      ['Echizen paper', '越前和紙', 'People have made paper here for about 1,500 years. Wet sheets dry on wooden boards, and nothing helps more than clean river water.'],
      ['Takefu Knife Village', 'タケフナイフビレッジ', 'Several knife makers share one big workshop here. You can watch them from above, and even make a small knife yourself.'],
      ['Mount Hino', '日野山', 'People call it the Fuji of Echizen because of its shape. It is 795 metres high, and the old road passes at its foot.'],
      ['Chiyozuru Kuniyasu', '千代鶴国安', 'The story says that this swordsmith came from Kyoto in 1337 to look for good water. He also made sickles for the farmers, and that is how it all began.']
    ],
    seki: [
      ['Monet’s Pond', '名もなき池', 'The pond has no real name. But with its clear water, water lilies and coloured carp, it looks like a painting by Claude Monet.'],
      ['Cormorant fishing at Oze', '小瀬鵜飼', 'In the dark, by the light of a fire, trained birds catch ayu for the fishermen. People have done this on the Nagara for over 1,000 years.'],
      ['Kasuga Shrine', '関鍛冶春日神社', 'The shrine of the swordsmiths of Seki. They came here to pray for good blades.'],
      ['The three cedars', '三本杉', 'The smith Magoroku Kanemoto was famous for an edge pattern that looks like a row of cedar trees. This statue is for all the sword makers of Seki.'],
      ['The Nagara and its ayu', '長良川の鮎', 'The river is so clean that it is full of ayu, the sweetfish. Since 2015 the river, the fish and the people are a farming heritage of the world.']
    ],
    sanjo: [
      ['Yagigahana', '八木ヶ鼻', 'A wall of rock about 200 metres high, right above the Ikarashi River.'],
      ['The great kite battle', '三条凧合戦', 'Every June, teams fight with six-sided kites. They cross the lines and try to bring the other kites down. It started in the Edo period.'],
      ['It began with nails', '和釘', 'About 400 years ago, floods kept ruining the fields. So the farmers learned to make nails, and that grew into a whole town of tools and knives.'],
      ['Hot spring', '温泉', 'Warm water comes out of the ground below the cliff. After a day at the anvil, nothing is better.'],
      ['Swans on the river', '白鳥', 'In winter, swans fly in from the north and rest on the Ikarashi River.']
    ],
    tokyo: [
      ['Senso-ji', '浅草寺', 'Tokyo’s oldest temple. The story starts in the year 628, when two fishermen found a statue in their net. Walk under the big red lantern!'],
      ['The golden kappa', 'かっぱ河太郎', 'Kappa are water spirits. The story says that they came out of the Sumida at night and helped to dig the canals here.'],
      ['The giant chef', 'かっぱ橋道具街', 'A huge chef looks out over Kappabashi, the kitchen street. There are about 170 shops for knives, pots, bowls and plastic food.'],
      ['Toyosu Market', '豊洲市場', 'The wholesale fish market moved here from Tsukiji in October 2018. The tuna auction is over before most people have breakfast.'],
      ['Tokyo Skytree', '東京スカイツリー', '634 metres tall, the tallest tower in Japan. 6-3-4 can be read as “Musashi”, an old name for this area.']
    ],
    solingen: [
      ['Burg Castle', 'Schloss Burg', 'The counts of Berg lived here from the 12th century. It fell into ruins, and from 1890 people built it up again.'],
      ['Müngsten Bridge', 'Müngstener Brücke', 'Germany’s highest railway bridge. Trains have crossed the Wupper here since 1897, 107 metres above the river.'],
      ['Wipperkotten', 'Schleifkotten', 'A grinding mill. The river turned the wheels, the wheels turned the stones, and the grinders made blades sharp.'],
      ['Gräfrath', 'Marktplatz', 'Black beams, white walls and green shutters: this is how old houses look in this part of Germany. The blade museum is next door.'],
      ['The Liewerfrau', 'the carrier woman', 'Women like her carried blades in a basket on their head, from the home workshops to the factories and back.']
    ],
    thiers: [
      ['Château du Pirou', 'maison à colombages', 'A house of wood and clay from the 15th century, in the middle of the old town.'],
      ['Creux de l’Enfer', 'the hollow of hell', 'The Durolle falls down right beside an old knife factory. Today there is art inside, where the hammers used to be.'],
      ['Vallée des Rouets', 'valley of the grinding wheels', 'For hundreds of years, small mills stood along this river. The grinders used water power until the 1930s, and you can still visit the last mill.'],
      ['View of the volcanoes', 'Puy de Dôme', 'On a clear day you can see over the whole plain to the old volcanoes of Auvergne.'],
      ['House of the seven sins', 'Maison des sept péchés capitaux', 'Look up! Seven carved heads hold up the first floor. Each one shows one of the seven deadly sins.']
    ],
    sheffield: [
      ['Bessemer converter', 'Kelham Island', 'It looks like a giant black egg. Air was blown through melted iron, and in half an hour it turned into steel.'],
      ['The salmon are back', 'River Don', 'Salmon were gone for about 150 years. Then people built fish passes at the weirs, and in 2019 one was found in the middle of Sheffield.'],
      ['Millstones on the moor', 'Peak District', 'More than a thousand old millstones lie around here. Nobody wanted them any more, so they stayed. Now they are the sign of the national park.'],
      ['Abbeydale', 'Industrial Hamlet', 'Water wheels drove the hammers here, and the workers made scythes. The works closed in 1933, and today it is a museum.'],
      ['The bear pit', 'Botanical Gardens', 'When the gardens opened in 1836, a black bear lived in this pit. Today there is only a bear made of steel.']
    ]
  };

  /* ---------- Knife museums: [knife or nothing, title, text] ---------- */
  D.halls = {
    sakai: { name: 'Sakai Craft Museum', show: [
      ['yanagiba', 'Ground on one side', 'The back of a sashimi knife is a little hollow. So the fish lets go of the blade, and the cut stays shiny.'],
      ['deba', 'The knife from Sakai', 'The deba is said to have been born here, in the Edo period. Thick at the spine, so it can take off a fish head.'],
      [null, 'Tobacco knives', 'Tobacco came to Japan in the 1500s, and somebody had to cut it. The rulers put their own seal on the knives from Sakai.'],
      ['lib-usuba', 'Many hands, one knife', 'In Sakai one person forges, another one sharpens, and a third one fits the handle. Each does one thing, for a whole life.']] },
    echizen: { name: 'Takefu Knife Village', show: [
      ['nakiri', 'Two at a time', 'Smiths here lay two blades on top of each other and hammer them together. They stay hot for longer and get thin evenly.'],
      [null, 'Sickles for all of Japan', 'Men who collected lacquer from the trees travelled from village to village. They sold sickles from Echizen on the way.'],
      ['bunka', 'A modern name', 'Bunka means “culture”. It was a knife for the new, modern kitchen at home.'],
      ['gyuto', 'The first of its kind', 'In 1979 the blades of Echizen became a national traditional craft. They were the first blades in Japan to get that title.']] },
    seki: { name: 'Swordsmith Museum', show: [
      [null, 'Soft heart, hard skin', 'Swordsmiths put hard steel around a softer core. The edge stayed sharp, and the sword did not break.'],
      ['gyuto', 'When the swords had to go', 'In 1876 a new law said that nobody could carry a sword in the street any more. Many smiths began to make kitchen knives.'],
      ['honesuki', 'Not only knives', 'Razors, scissors and nail clippers from Seki are sold all over the world.'],
      ['sujihiki', 'Sparks in the room', 'On some days smiths still forge steel here in front of visitors. Three hammers, one rhythm.']] },
    sanjo: { name: 'Blacksmith Hall', show: [
      [null, 'Farmers with hammers', 'In winter nobody can work in the fields. So farmers stood at the forge instead, and made nails until spring.'],
      ['nakiri', 'From start to finish', 'In many workshops in Sanjo, one smith makes the whole knife: fire, hammer, stone and handle.'],
      ['lib-kaniwari', 'For crab country', 'A small, strong cousin of the deba. It opens the shell, and it leaves the meat in one piece.'],
      ['deba', 'Try it yourself', 'Visitors can stand at a real anvil here and hammer out a small blade, next to real smiths.']] },
    tokyo: { name: 'Kappabashi Knife Gallery', show: [
      ['lib-takohiki', 'The octopus puller', 'Tokyo’s own sashimi knife. The tip is flat, so you can lift a slice with it and lay it on the plate.'],
      ['lib-magurokiri', 'Longer than a child', 'Some tuna knives are more than one and a half metres long. It often takes two people to cut a big fish.'],
      ['lib-unagisaki', 'Along the back', 'In Tokyo an eel is opened along the back. In Osaka they open it along the belly. So each place has its own eel knife.'],
      ['lib-sobakiri', 'All the way down', 'The blade goes on under the handle. So you can push straight down, and every noodle is the same.']] },
    solingen: { name: 'German Blade Museum', show: [
      ['lib-german-chef-s-knife', 'Made for rocking', 'The edge is curved from heel to tip. Keep the tip on the board and rock: tock, tock, tock.'],
      [null, 'A name with a law', 'Since 1938 a law has protected the name Solingen. Only blades that are really made here may carry it.'],
      ['lib-meat-cleaver', 'Swords first', 'In the Middle Ages, Solingen was known for its swords. Knives, forks and scissors came later.'],
      ['lib-paring-knife', 'Tough, not hard', 'German kitchen steel is a little softer than Japanese steel. It bends before it chips, and it is quick to sharpen.']] },
    thiers: { name: 'Cutlery Museum', show: [
      ['lib-french-chef-s-knife', 'A straighter line', 'The French chef’s knife has a straighter edge than the German one. It is good for long, pushing cuts.'],
      [null, 'Yellow bellies', 'The grinders lay on their stomachs over the wheel. The wet stone coloured their clothes, so people called them “yellow bellies”.'],
      ['lib-cheese-knife', 'Holes that help', 'Soft cheese sticks to steel. With holes in the blade there is less steel to stick to.'],
      ['lib-boning-knife', 'Laguiole or Thiers?', 'The famous folding knives have the name of another town, Laguiole. But many of them are made right here.']] },
    sheffield: { name: 'Kelham Island Museum', show: [
      ['lib-carving-knife', 'The steel that would not rust', 'In 1913 Harry Brearley mixed chromium into steel. It did not rust, and soon it was on every dinner table.'],
      [null, 'The clockmaker’s secret', 'In the 1740s the clockmaker Benjamin Huntsman wanted better springs. He melted steel in clay pots, and made the best steel of his time.'],
      ['lib-butcher-knife', 'Little mesters', 'Small workshops with one or two people. One forged, one ground, one made handles, and the knife walked from door to door.'],
      ['lib-salmon-slicer', 'The buffer girls', 'Young women polished the knives and spoons. They wrapped themselves in brown paper, because the work was so dirty.']] }
  };

  /* ---------- Places to eat ---------- */
  D.eat = {
    sakai: { name: 'Tea House', dish: 'Matcha and a sweet', jp: '抹茶', price: 300, icon: 'tea', text: 'First the sweet, then the tea. The bitter and the sweet look after each other.' },
    echizen: { name: 'Soba House', dish: 'Oroshi soba', jp: '越前おろしそば', price: 400, icon: 'soba', text: 'Cold buckwheat noodles with grated daikon. An emperor once ate two bowls of it here in Fukui, and kept talking about it.' },
    seki: { name: 'Eel House', dish: 'Eel on rice', jp: 'うな丼', price: 600, icon: 'unadon', text: 'Crisp outside, soft inside, with a dark sweet sauce. Swordsmiths ate eel to get strong.' },
    sanjo: { name: 'Ramen Shop', dish: 'Curry ramen', jp: '三条カレーラーメン', price: 500, icon: 'curry', text: 'Ramen with curry on top. In Sanjo this is normal, and in winter it makes perfect sense.' },
    tokyo: { name: 'Sushi Bar', dish: 'A plate of nigiri', jp: '江戸前寿司', price: 900, icon: 'sushi', text: 'Born in Tokyo as fast food: one bite, standing at a stall.' },
    solingen: { name: 'Waffle House', dish: 'Waffles with hot cherries', jp: 'Bergische Waffel', price: 500, icon: 'waffle', text: 'With cream and hot cherries. The coffee comes out of a pot with three legs and a tap, the Dröppelmina.' },
    thiers: { name: 'Bistro', dish: 'Truffade', jp: 'truffade d’Auvergne', price: 600, icon: 'truffade', text: 'Potatoes and young mountain cheese in one pan. There are no truffles in it. There is a lot of cheese.' },
    sheffield: { name: 'Garden Café', dish: 'Meat and potato pie', jp: 'with gravy', price: 500, icon: 'pie', text: 'Hot pie, hot tea, and rain on the window. Perfect.' }
  };

  /* ---------- Fish: four in every town ----------
     size in cm, how often, how hard it pulls, what it pays, art (shape, back,
     belly, mark, pattern), and what to cut it with. */
  const fish = {
    sakai: [['aji', 'Horse mackerel', 'アジ', [14, 32], 10, 0.7, 90, ['small', '#7a9aa8', '#e8eef0', '#e8d078', 'line'], 'A row of sharp scales runs along the tail. Cut those off first.'], ['suzuki', 'Sea bass', 'スズキ', [40, 95], 5, 1.15, 190, ['long', '#8a98a0', '#f0f2f0', '#5a6a74', 'line'], 'It gets a new name as it grows: seigo, fukko and then suzuki.'], ['chinu', 'Black sea bream', 'チヌ', [25, 55], 6, 1, 150, ['deep', '#5a626c', '#c4ccd0', '#3c444c', 'bars'], 'In Osaka it is called chinu, after an old name for this bay.'], ['tako', 'Octopus', 'タコ', [30, 70], 3, 1.25, 230, ['octopus', '#b85a4a', '#f0c8b8', '', ''], 'Eight arms, three hearts and a very good memory.']],
    echizen: [['iwana', 'Char', 'イワナ', [15, 38], 8, 0.85, 110, ['mid', '#6a6a4c', '#e8c890', '#f0ead0', 'spots'], 'It lives higher up in the mountains than any other fish here.'], ['yamame', 'Yamame trout', 'ヤマメ', [14, 32], 8, 0.9, 120, ['mid', '#8a9a84', '#f4ece0', '#5a6a70', 'bars'], 'People call it the queen of the mountain streams.'], ['ugui', 'Dace', 'ウグイ', [15, 36], 10, 0.65, 80, ['slim', '#6c7a70', '#f0e8dc', '#d85a3c', 'line'], 'In spring its belly turns red.'], ['funa', 'Crucian carp', 'フナ', [12, 34], 6, 0.75, 90, ['deep', '#8a7a48', '#e8dca8', '#6a5c34', 'fin'], 'The ancestors of every goldfish looked like this one.']],
    seki: [['ayu', 'Ayu (sweetfish)', '鮎', [14, 28], 10, 0.75, 130, ['slim', '#7a8a58', '#f4eed0', '#e8c040', 'dot'], 'It smells a little like cucumber, because it only eats fresh algae.'], ['satsuki', 'Red-spotted masu', 'サツキマス', [30, 48], 3, 1.2, 260, ['mid', '#7a929c', '#f4f0ec', '#d85848', 'spots'], 'It comes back from the sea in May. Satsuki is the old word for May.'], ['unagi', 'Eel', 'ウナギ', [40, 90], 4, 1.15, 220, ['eel', '#4a4c40', '#d8cc98', '', ''], 'Even the cormorants have trouble swallowing it.', 'eel'], ['namazu', 'Catfish', 'ナマズ', [30, 65], 5, 1, 140, ['long', '#5c5a4c', '#d4c8a4', '#3c3a30', 'beard'], 'In old stories, a giant catfish under Japan makes the earthquakes.']],
    sanjo: [['sake', 'Salmon', '鮭', [55, 90], 4, 1.3, 280, ['long', '#7c8c94', '#ecdcd4', '#c85a50', 'bars'], 'It swims home from the sea, to the river where it was born.'], ['sakura', 'Cherry salmon', 'サクラマス', [40, 65], 4, 1.15, 230, ['mid', '#8aa0ac', '#f6eef0', '#5a6c78', 'spots'], 'The same fish as the small yamame. But this one went to sea and came back big.'], ['koi', 'Carp', '鯉', [35, 80], 6, 1.05, 130, ['deep', '#f2eee4', '#ffffff', '#e0582c', 'patch'], 'Coloured koi were first bred by farmers in the mountains of Niigata.'], ['dojo', 'Loach', 'ドジョウ', [8, 17], 9, 0.5, 70, ['eel', '#a08a5c', '#f0e4bc', '', ''], 'It sleeps in the mud of the rice fields all winter.']],
    tokyo: [['haze', 'Goby', 'ハゼ', [10, 22], 10, 0.5, 80, ['small', '#b8a078', '#f0e8d0', '#7a6a4a', 'spots'], 'People have fished for it here since the Edo days. Best as tempura.'], ['kohada', 'Gizzard shad', 'コハダ', [12, 24], 8, 0.7, 110, ['mid', '#7a90a4', '#f2f4f4', '#3c4c5c', 'dot'], 'As it grows, it is called shinko, kohada and then konoshiro. Sushi cooks love the small ones.'], ['anago', 'Conger eel', 'アナゴ', [35, 85], 5, 1, 190, ['eel', '#8a7458', '#f4ead4', '', ''], 'Cooked until it is very soft. A classic of Tokyo sushi.', 'eel'], ['hirame', 'Flounder', 'ヒラメ', [35, 75], 3, 1.25, 270, ['flat', '#8a7450', '#8a7450', '#5c4c34', ''], 'Both eyes sit on the left side.']],
    solingen: [['asche', 'Grayling', 'Äsche', [25, 50], 7, 0.9, 130, ['mid', '#8a98a0', '#f0ece4', '#a85a8a', 'fin'], 'It smells a little like thyme. That is where its Latin name comes from.'], ['barbe', 'Barbel', 'Barbe', [35, 75], 6, 1.15, 150, ['long', '#8a7a4c', '#f0e4c0', '#c87a3c', 'beard'], 'With four whiskers it feels for food on the river bed.'], ['nase', 'Nase', 'Nase', [25, 45], 9, 0.8, 100, ['slim', '#7a8a94', '#f0f2f0', '#c85a48', 'fin'], 'Its hard lip scrapes the algae off the stones.'], ['groppe', 'Bullhead', 'Groppe', [7, 14], 6, 0.45, 70, ['small', '#8c7654', '#e4d4b0', '#4c3c28', 'spots'], 'It cannot float. So it sits under a stone and waits.']],
    thiers: [['truite', 'Brown trout', 'truite fario', [18, 45], 8, 1, 150, ['mid', '#8a7044', '#f4e4b0', '#c8402c', 'spots'], 'It needs cold, clean water, and it always sees you first.'], ['vairon', 'Minnow', 'vairon', [5, 10], 10, 0.35, 50, ['small', '#7a8a5c', '#f0dcb0', '#4a5838', 'bars'], 'Hardly longer than a finger.'], ['chevesne', 'Chub', 'chevesne', [25, 55], 7, 0.95, 120, ['long', '#7c8878', '#f2ecd8', '#d86a3c', 'fin'], 'It eats almost anything. Some people fish for it with cherries.'], ['goujon', 'Gudgeon', 'goujon', [8, 16], 8, 0.45, 70, ['small', '#a09468', '#f0e8c8', '#6a6444', 'dot'], 'Small, fried and eaten whole. Fish “goujons” have their name from it.']],
    sheffield: [['salmon', 'Atlantic salmon', 'Salmo salar', [55, 95], 3, 1.35, 300, ['long', '#7c929e', '#f2f4f2', '#3c4a54', 'spots'], 'Gone from this river for about 150 years. Now it is back!'], ['perch', 'Perch', 'Perca fluviatilis', [15, 40], 8, 0.8, 110, ['deep', '#8a9a50', '#f0ecc8', '#3c4a30', 'bars'], 'Stripes like a tiger, and a back fin full of needles.'], ['roach', 'Roach', 'Rutilus rutilus', [12, 32], 10, 0.6, 80, ['mid', '#8a9ca4', '#f4f4f0', '#d8482c', 'fin'], 'Look for the red eyes and the red fins.'], ['pike', 'Pike', 'Esox lucius', [45, 110], 4, 1.3, 220, ['long', '#6a7a48', '#f0ecc4', '#d8dc98', 'spots'], 'It can wait for hours without moving. Then it is very, very fast.']]
  };
  D.fish = {};
  D.fishOf = Object.fromEntries(Object.entries(fish).map(([town, list]) => [town, list.map(([id, name, own, size, often, pull, yen, art, text, tag = 'fish']) => { D.fish[id] = { id, town, name, own, size, often, pull, yen, art, text, tag }; return id; })]));

  /* ---------- A cat hides in every town: [name, coat, what it does] ---------- */
  D.cats = {
    sakai: ['Saba', 3, 'Saba means mackerel. She smells of it, too.'], echizen: ['Washi', 2, 'He sleeps on fresh paper. Nobody dares to move him.'], seki: ['Tsuba', 4, 'All black. At night you only see two eyes.'], sanjo: ['Yukimi', 7, 'She watches the snow. Somebody has to.'],
    tokyo: ['Maguro', 1, 'Maguro means tuna. He waits at the market every morning.'], solingen: ['Klinge', 0, 'Klinge means blade. Her claws are why.'], thiers: ['Fourme', 6, 'Named after a cheese. He has eaten a lot of it.'], sheffield: ['Chromium', 3, 'She never goes out in the rain. But she would not rust.']
  };

  /* ---------- Small talk ---------- */
  D.chat = {
    sakai: [['Bicycle maker', 'Sakai also makes bicycle parts. We were good with metal already!'], ['Student', 'Our town was so rich once that it had its own moats and its own rules.'], ['Grandmother', 'Three houses hang out a knife every day. They want it sharpened. Just knock!'], ['Fishmonger', 'Want to sell a fish? Clean it with your own knife first. It pays better.'], ['Tourist', 'I walked around the whole tomb. My feet know how big it is now.'], ['Child', 'I saw a cat near the old harbour houses!'], ['Smith', 'There is always someone at the harbour with an extra fishing rod.']],
    echizen: [['Paper maker', 'My hands are in cold water all winter. The paper likes it. I don’t.'], ['Hiker', 'The view from the trail is worth every step.'], ['Farmer', 'The soba here is the best in Japan. I am not proud, it is just true.'], ['Apprentice', 'I have hit my thumb four times today. Yesterday it was five!'], ['Grandfather', 'A white cat lives in the paper village. He thinks that he owns it.'], ['Child', 'The waterfall is louder than my sister.']],
    seki: [['Painter', 'Come to the pond in the morning, when the light is soft.'], ['Apprentice', 'They say you need ten years to learn the hammer. I have done one.'], ['Grandmother', 'Eel for lunch, and you can work all day.'], ['Boatman', 'The birds eat the small fish. The big ones are for us.'], ['Tourist', 'I came for the swords and I stayed for the pond.'], ['Child', 'There is a black cat near the pond. It went around the corner, and then it was gone!']],
    sanjo: [['Kite maker', 'Six corners. That is how a real kite from Sanjo looks.'], ['Farmer', 'In winter I make tools, and in summer I use them.'], ['Grandfather', 'I saw a cat below the cliff. In this cold! It must love the hot spring.'], ['Cook', 'Curry on ramen. Try it before you laugh.'], ['Child', 'The swans hissed at me. I hissed back.'], ['Smith', 'Cold hands, hot iron. You get used to one of them.']],
    tokyo: [['Office worker', 'I eat lunch in seven minutes. Don’t tell my mother.'], ['Shop owner', 'The plastic food in Kappabashi looks better than my cooking.'], ['Tourist', 'I can see that tower from everywhere, and I still get lost.'], ['Fish buyer', 'Look at the eyes and at the gills. A fish can’t lie.'], ['Grandmother', 'Walk under the lantern and make a wish. It is free.'], ['Student', 'A black and white cat lives behind the market. He is rounder than my backpack.'], ['Cook', 'I buy my knives in Kappabashi, and I sharpen them on Sundays.']],
    solingen: [['Scissor maker', 'We make the best scissors, too. People always forget the scissors!'], ['Hiker', 'Stand under the bridge when a train comes. Then you feel small.'], ['Grandmother', 'In the old days my mother carried blades on her head. And she sang.'], ['Student', 'The castle has a cat. She sits behind it, in the sun.'], ['Baker', 'Waffles, cherries, cream. Then you can climb up to the castle.'], ['Child', 'I fell into the Wupper. It is not warm.']],
    thiers: [['Cutler', 'People here have made knives for seven hundred years.'], ['Painter', 'The houses lean because they are tired. So am I.'], ['Shepherd', 'Red cows give the best milk, and the best milk gives the best cheese.'], ['Grandfather', 'My father lay on his belly at the wheel, with the dog on his legs.'], ['Child', 'A cat lives behind the old factory. She eats only cheese!'], ['Tourist', 'Up, down, up, down. This town is one big staircase.']],
    sheffield: [['Climber', 'The rocks are grippy, love. It is the same stone that they made millstones of.'], ['Student', 'Five rivers run through Sheffield. That is why all the mills came here.'], ['Grandfather', 'When the big hammers worked, every cup in the house danced.'], ['Gardener', 'The glass houses were broken for years. Now look at them!'], ['Child', 'I saw a grey cat high up on the moor. All alone!'], ['Barista', 'Tea first. Then everything else.']]
  };
  D.doors = {
    east: ['Nobody is at home. You hear a radio.', 'You smell rice and grilled fish.', 'A voice calls: “We sharpened ours last week, thank you!”', 'The door is locked. A note says: “Gone to the market.”', 'Somebody is practising the flute. Badly.', 'An old man opens, nods, and closes the door again.'],
    west: ['Nobody is at home. You hear a radio.', 'You smell fresh bread.', 'A voice calls: “Not today, thank you!”', 'The door is locked. A note says: “Gone fishing.”', 'Somebody is practising the trumpet. Badly.', 'A dog barks. Then it wags its tail.']
  };
  D.callers = ['It tears my tomatoes. Could you help?', 'My mother’s knife. She would be angry with me.', 'I tried it myself. Now it is worse.', 'It was sharp once. In another century.', 'My husband opened a paint tin with it.', 'Is it true that you come to the door? How lovely!'];

  /* ---------- New quests. Goals as in game-quests.js, and:
     fish n · catch fish   at the water here       round n   knives at front doors here
     rust n   old knives made like new             sights n  in this town
     cat      find it      hall  see the whole museum      meal  eat the dish here ---------- */
  const quests = {
    sakai: {
      f2: [['The Spare Rod', 'You have good hands. Take my spare rod and catch three fish in Sakai!', 'Three! The sea likes you.', 'fish', 3], ['Not a Fish', 'I want octopus tonight. It has eight arms and no manners. Catch one!', 'Ha! Look at it. Dinner for four.', 'catch', 'tako']],
      f3: [['Under the Rust', 'I sell old knives cheaply. Buy one and make it shine, and you will understand why I love this work.', 'You see? It was only sleeping.', 'rust', 1], ['House to House', 'In the old days the sharpener came to the door. Look for the houses with a knife sign, and sharpen for three of them.', 'I heard people talk about it all over town!', 'round', 3]],
      f4: [['Photo Walk', 'I am making a book about Sakai. Find three sights for me, and tell me what the signs say!', 'These will look great in my book!', 'sights', 3], ['Saba the Cat', 'My cat Saba ran off again. She loves quiet corners near the harbour. Can you find her?', 'Of course she was there. Thank you!', 'cat']]
    },
    echizen: {
      f2: [['Cold Water', 'The trout here are quick. Catch three fish, and I will believe that you are quicker.', 'Not bad for somebody from the city!', 'fish', 3], ['Queen of the Stream', 'Have you ever seen a yamame? Catch one, and look at it closely.', 'Beautiful, isn’t it? That is why I come here.', 'catch', 'yamame']],
      f3: [['Good Bones', 'Rust sits on the skin. The steel below is good. Clean two old knives, and you will never forget it.', 'You have the eye now.', 'rust', 2], ['Village Round', 'The farmers have no time to come to town. Sharpen at three front doors.', 'The whole valley says thank you.', 'round', 3]],
      f4: [['Before You Write', 'Good paper needs a good story. See four sights here, and bring me one.', 'I will write that down. On my best paper.', 'sights', 4], ['The Paper Thief', 'Something sleeps on my wet sheets and leaves paw prints. Find it, please!', 'Washi! Again! ...Fine. He can stay.', 'cat']]
    },
    seki: {
      f2: [['Faster Than a Bird', 'My cormorants catch ten fish in a minute. You may use a rod. Catch four!', 'The birds are not impressed. But I am!', 'fish', 4], ['The Sweetfish', 'No ayu, no summer. Catch one in the Nagara!', 'Smell it! Like cucumber. I told you.', 'catch', 'ayu']],
      f3: [['Sword or Knife?', 'Two rusty blades, two chances. Buy them, clean them, and keep what you learn.', 'My husband would have given you a job.', 'rust', 2], ['Knock, Knock', 'People are too shy to ask for help. Go to them! Three front doors.', 'You have a kind way with people.', 'round', 3]],
      f4: [['Lilies and Swords', 'This town is more than swords. See four of its sights!', 'You saw the pond, didn’t you? I can tell.', 'sights', 4], ['Shadow in the Reeds', 'Tsuba is black and very fast. Find him for me?', 'He let you touch him? He never does that!', 'cat']]
    },
    sanjo: {
      f2: [['Ice on the Line', 'Too cold for most people. Catch four fish, and the tea is on me.', 'Here, warm your hands. Well done!', 'fish', 4], ['Coming Home', 'The salmon are coming up the river. Will you catch one?', 'What a fish! It swam all the way from the sea.', 'catch', 'sake']],
      f3: [['Spring Cleaning', 'I find so many old knives under the snow. Make two of them shine.', 'They look younger than me now.', 'rust', 2], ['Snow Round', 'Nobody wants to go out in this weather. So go to them. Three front doors!', 'You even brushed the snow off your shoes. Lovely.', 'round', 3]],
      f4: [['Wind and Water', 'You have to see everything here! Well, four things.', 'The cliff is the best one, right? RIGHT?', 'sights', 4], ['Snow Watcher', 'Yukimi sits somewhere and looks at the snow. She forgets her dinner. Find her?', 'She was warm? She found the hot spring. Clever cat!', 'cat']]
    },
    tokyo: {
      f2: [['Big City, Small Fish', 'Everybody runs here. I fish. Catch five with me.', 'You see? The city can wait.', 'fish', 5], ['Two Eyes Left', 'A good sushi cook wants flounder. Catch one in the bay!', 'Flat as a plate, and worth more than my bicycle.', 'catch', 'hirame']],
      f3: [['Second Life', 'The cooks want old blades with a new edge. Restore three for me.', 'I have a waiting list now, thanks to you!', 'rust', 3], ['Ring the Bell', 'Nobody knows their neighbours here. Everyone has dull knives. Sharpen at six front doors.', 'Two of them had tea together yesterday. You did that.', 'round', 6]],
      f4: [['Lost Tourist', 'I have a map and I am still lost. Find all five sights, and then tell me the way!', 'So it was behind me the whole time?', 'sights', 5], ['The Market Cat', 'There is a famous cat at the fish market, and I can’t find him! Can you?', 'Did you take a photo? No? Well. I believe you.', 'cat']]
    },
    solingen: {
      f2: [['The Clean River', 'Show me that the Wupper is alive again. Catch four fish!', 'When I was a boy, there was not one. Wunderbar.', 'fish', 4], ['Whiskers', 'The barbel pulls like a tractor. Catch one, if your arms are strong.', 'Ja! That is a fish with character.', 'catch', 'barbe']],
      f3: [['Grandmother’s Drawer', 'Good steel, bad weather. Make two old knives new again.', 'She would cry. From joy!', 'rust', 2], ['Front Doors', 'In the City of Blades no kitchen may be dull. Sharpen at three front doors.', 'Order is restored!', 'round', 3]],
      f4: [['Valley Walk', 'Bridge, mill, castle, market. See four sights, and your legs will be stronger.', 'Your shoes are muddy. That means you did it right.', 'sights', 4], ['The Castle Cat', 'Klinge guards the castle. Nobody knows where she sleeps. Find out!', 'Behind it? I only looked in front!', 'cat']]
    },
    thiers: {
      f2: [['Listening to the River', 'Sit, listen, and then pull. Catch four fish, mon ami.', 'You learn fast. That is almost a pity.', 'fish', 4], ['Cherry on the Hook', 'The chub loves cherries. I am not joking. Catch one!', 'And it did not even say thank you for the cherry.', 'catch', 'chevesne']],
      f3: [['No Secrets', 'Every spot of rust hides a letter of a name. Clean two old knives.', 'A maker from the rue de la Coutellerie! Magnifique.', 'rust', 2], ['Up and Down the Stairs', 'The old people don’t like the stairs. You have young legs! Three front doors, please.', 'They all asked when you will come back.', 'round', 3]],
      f4: [['The Free Tour', 'I am a guide, but I am lazy. See four sights alone, and then tell me about them.', 'Very good. You can have my job.', 'sights', 4], ['Who Ate the Cheese?', 'A whole Fourme d’Ambert is gone. I think that it was the cat. Find him!', 'He has cheese on his nose. Case closed.', 'cat']]
    },
    sheffield: {
      f2: [['Patience, Love', 'The river is clean again, and I have waited long for that. Catch four fish with me.', 'Lovely. Put the kettle on.', 'fish', 4], ['King of the Don', 'They say there are salmon again. I want to see one before I am ninety. Catch one!', 'Well, I never. In the middle of Sheffield!', 'catch', 'salmon']],
      f3: [['Tuesday Work', 'I have two rusty beauties for you. Make them shine and keep the change.', 'Smashing. Absolutely smashing.', 'rust', 2], ['The Little Mester', 'In the old days the work walked from door to door. Do the same: three front doors.', 'You would have made a good little mester.', 'round', 3]],
      f4: [['City and Moor', 'Most visitors only see the centre. Find four sights, and go up on the moor as well!', 'Windy, wasn’t it? Brilliant.', 'sights', 4], ['Lost on the Moor', 'Chromium is my neighbour’s cat. She went up on the moor, and she hates rain. Hurry!', 'Dry as a bone! How does she do that?', 'cat']]
    }
  };
  /* One question from every curator, and a meal in every kitchen. */
  const quiz = {
    sakai: ['Seal of Quality', 'What did people cut with the first famous knives from Sakai?', ['Tobacco', 'Tuna', 'Paper'], 'Tobacco! You have read my signs. That makes me happy.'],
    echizen: ['First in Japan', 'What happened to the blades of Echizen in 1979?', ['They became a national craft', 'They got plastic handles', 'They were sold to Seki'], 'Correct! The first blades in Japan with that title.'],
    seki: ['After the Swords', 'Why did many swordsmiths begin to make kitchen knives after 1876?', ['Nobody could carry a sword any more', 'There was no more steel', 'Kitchens became bigger'], 'Yes. A new law, and a whole town had to learn again.'],
    sanjo: ['The First Thing', 'What did the farmers of Sanjo make first?', ['Nails', 'Scissors', 'Bells'], 'Nails! Small things can grow into a big town.'],
    tokyo: ['East and West', 'How is an eel opened in Tokyo?', ['Along the back', 'Along the belly', 'From the tail'], 'Along the back. In Osaka they would argue with you now.'],
    solingen: ['What’s in a Name', 'Who may write “Solingen” on a blade?', ['Only makers from Solingen', 'Everyone who pays', 'Every maker in Germany'], 'Richtig! And there is a law for it.'],
    thiers: ['Yellow Bellies', 'Why were the grinders of Thiers called “yellow bellies”?', ['The wet stone coloured their clothes', 'They ate a lot of cheese', 'They wore yellow shirts'], 'Exactement! A dirty job with a funny name.'],
    sheffield: ['Springs and Steel', 'What did Benjamin Huntsman want better steel for?', ['Clock springs', 'Ship doors', 'Horseshoes'], 'For his clocks! And then the whole world wanted it.']
  };
  const meal = {
    sakai: ['Before the Tea', 'You should try my matcha. First eat the sweet, then drink.', 'Your shoulders went down. Now you know why Rikyu loved it.'], echizen: ['One Bowl', 'Nobody leaves Echizen without soba. Sit down and eat!', 'You finished it! The emperor had two bowls, you know.'], seki: ['Strong as a Smith', 'You look tired. Eat my eel, and then hit something with a hammer.', 'There it is! Red cheeks.'], sanjo: ['Don’t Laugh', 'Curry ramen. Try it, and then you may laugh.', 'You are not laughing. Good.'],
    tokyo: ['One Bite', 'Sit at my counter. One piece, one bite, no talking.', 'You closed your eyes. That is the best review.'], solingen: ['With Everything', 'Have you had our waffles? With cherries AND cream?', 'You have cream on your nose. Everyone does.'], thiers: ['The Cheese Rule', 'In Auvergne we have one rule: more cheese. Try my truffade!', 'You see? More cheese.'], sheffield: ['Pie Weather', 'It is raining, or it will. Have a pie, love.', 'There. Now you can face the moor.']
  };
  const PAY = { fish: n => 130 * n + 150, catch: () => 600, rust: n => 350 * n + 150, round: n => 170 * n + 200, sights: n => 140 * n + 100, cat: () => 500, quiz: () => 250, meal: () => 300 };
  Object.keys(quests).forEach(town => {
    const t = D.towns[town], all = { ...quests[town], curator: [[quiz[town][0], `I have a question for you. ${quiz[town][1]}`, quiz[town][3], 'quiz', quiz[town][1], quiz[town][2]]], host: [[...meal[town], 'meal']] };
    Object.entries(all).forEach(([by, list]) => list.forEach(([name, ask, thanks, type, ...args], i) => D.quests.push({ id: `${town}-${by}-${i}`, i, town, by, name, ask, thanks, type, args, more: true, yen: Math.round(PAY[type](...args) * t.pay / 50) * 50 })));
  });
  D.long.find(q => q.id === 'long-help').goal = D.quests.length;
  D.long.find(q => q.id === 'long-coin2').goal = Object.keys(D.cities).reduce((n, id) => n + D.cities[id].finds.length + D.plans[D.towns[id].plan].finds.length, 0);
  const towns = Object.keys(D.cities), allSights = towns.reduce((n, t) => n + D.sights[t].length, 0), kinds = Object.keys(D.fish).length;
  D.long.push(...[
    ['sights', 'Every Stamp', 'Find every sight in all eight towns', g => g.sights.length, allSights, 20000],
    ['fish', 'The Fish Book', 'Catch every kind of fish', g => Object.keys(g.fish).length, kinds, 15000],
    ['rounds', 'The Travelling Sharpener', 'Sharpen at 30 front doors', g => g.stats.rounds || 0, 30, 6000],
    ['rust', 'Nothing Is Lost', 'Make 15 old knives like new', g => g.stats.rust || 0, 15, 8000],
    ['halls', 'Museum Friend', 'See everything in all eight museums', g => Object.values(g.halls).filter(l => l.length >= 4).length, towns.length, 6000]
  ].map(([id, name, text, now, goal, yen]) => ({ id: `long-${id}`, name, text, now, goal, yen })));
  D.daily.push(['fish', 3, 'Catch 3 fish'], ['rounds', 2, 'Sharpen at 2 front doors'], ['rust', 1, 'Make an old knife like new']);
  D.achievements.push(
    { id: 'sight1', name: 'Explorer', text: 'Find all five sights in one town', test: (s, g) => towns.some(t => D.sights[t].every((_, i) => g.sights.includes(`${t}:${i}`))), yen: 1500 },
    { id: 'fish1', name: 'First Catch', text: 'Catch a fish', test: (s, g) => Object.keys(g.fish).length > 0, yen: 300 },
    { id: 'cats', name: 'Nine Lives', text: 'Find the cat in every town', test: (s, g) => g.cats.length >= towns.length, yen: 8000 },
    { id: 'meals', name: 'Tasted Everything', text: 'Eat the local dish in every town', test: (s, g) => g.ate.length >= towns.length, yen: 4000 }
  );

  /* Two more rooms. v is a glass case. */
  D.rooms.museum = ['wwwwwwwwwww', 'wwbwwsswwbw', 'wooooooooow', 'wovovovovow', 'wooooooooow', 'wcooooooocw', 'wooooeoooow'];
  D.rooms.cafe = ['wwwwwwwwwww', 'wqqbwwwwbbw', 'wooooooooow', 'wkkkkkoooow', 'wooooooootw', 'wotoooootow', 'wooooeoooow'];
})();
