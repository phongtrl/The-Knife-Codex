/* The Knife Journey: the people you meet and the quests they give.
   The rules for each kind of goal are in game.js ("Quests"). A quest's id comes
   from its town, giver and place in the list, and saves use it: add new quests
   at the end of a giver's list, and never change the order. */
(() => {
  const look = (skin, hair, hairColor, top, topColor, eyes, face, hat, body) => ({ skin, hair, hairColor, top, topColor, eyes, face, hat, body });

  GAME_DATA.people = {
    sakai: [['Kenji', look(2, 'short', 0, 'hoodie', 3, 0, 'happy', 'cap', 'average')], ['Toshi', look(1, 'bun', 6, 'samue', 4, 1, 'calm', 'none', 'slim')]],
    echizen: [['Aoi', look(1, 'bob', 0, 'apron', 3, 2, 'happy', 'none', 'slim')], ['Sota', look(3, 'spiky', 1, 'happi', 2, 0, 'wink', 'none', 'average')]],
    seki: [['Emi', look(2, 'ponytail', 1, 'hoodie', 0, 4, 'happy', 'none', 'slim')], ['Goro', look(2, 'shaved', 5, 'samue', 5, 1, 'calm', 'band', 'broad')]],
    sanjo: [['Nami', look(0, 'long', 0, 'hoodie', 2, 2, 'calm', 'cap', 'average')], ['Taro', look(3, 'short', 6, 'happi', 5, 0, 'happy', 'band', 'broad')]],
    tokyo: [['Rin', look(1, 'bob', 8, 'hoodie', 6, 5, 'wink', 'none', 'slim')], ['Hiro', look(2, 'short', 0, 'jacket', 2, 1, 'determined', 'none', 'average')]],
    solingen: [['Jonas', look(0, 'curly', 3, 'hoodie', 3, 2, 'happy', 'none', 'average')], ['Lena', look(1, 'ponytail', 2, 'apron', 0, 3, 'calm', 'none', 'slim')]],
    thiers: [['Camille', look(1, 'long', 1, 'hoodie', 4, 3, 'happy', 'none', 'slim')], ['Bastien', look(4, 'short', 0, 'apron', 2, 0, 'wink', 'cap', 'broad')]],
    sheffield: [['Maggie', look(0, 'curly', 4, 'apron', 4, 2, 'happy', 'none', 'broad')], ['Arthur', look(0, 'short', 6, 'hoodie', 5, 2, 'calm', 'cap', 'average')]]
  };

  /* Each quest: [name, what they ask, how they thank you, goal...]. Goals:
     jobs n · shifts n · grass n · duel n   in this town
     perfect n                              perfect sharpenings, anywhere
     hone n                                 your own knives on the stones
     score n                                points in one shift here
     margin n                               win a duel here by n points
     cut food n · use knife n               with a good or perfect match
     own [knives] · sharp knife|any pct
     dish food points                       cook it for them on the spot
     bring town person thing                deliver it (they thank you there)
     lost thing                             search the tall grass here
     quiz question [right, wrong, wrong]  */
  const quests = {
    sakai: {
      f0: [
        ['Lost in the Grass', 'I dropped my lunch box somewhere in the tall grass. Could you look for it?', 'My lunch box! And the rice is still warm.', 'lost', 'lunch box'],
        ['Word Gets Around', 'Everyone on my street has dull knives. Sharpen three for the neighbours?', 'My street sounds different now. No more sawing!', 'jobs', 3],
        ['A Letter for Aoi', 'My cousin Aoi lives in Echizen. Would you take her this letter?', 'From Kenji? He finally wrote! Thank you for carrying it so far.', 'bring', 'echizen', 'f0', 'letter'],
        ['Roadside Kitchen', 'Travellers talk about a chef in the tall grass. Cook for four more of them!', 'They will talk about you all the way to Osaka.', 'grass', 4]
      ],
      f1: [
        ['What Santoku Means', 'I like young people who read. What does the word “santoku” mean?', 'Three virtues. Some say meat, fish and vegetables. Others say slicing, dicing and mincing.', 'quiz', 'What does “santoku” mean?', ['Three virtues', 'Three blades', 'Third knife']],
        ['Soup for One', 'My hands are tired today. Would you cut the vegetables for my soup?', 'So even! They will all be soft at the same moment.', 'dish', 'veg', 65],
        ['The Green Knife', 'My mother always used a nakiri. Cut vegetables with one five times, for her.', 'Straight down, straight up. Just like she did.', 'use', 'nakiri', 5],
        ['Onions Without Tears', 'A sharp knife makes you cry less. Cut onions well six times and see!', 'You see? A clean cut lets out less of the sting.', 'cut', 'onion', 6]
      ],
      cook: [
        ['First Apron', 'You want to learn? Then work two shifts with me.', 'You still have all ten fingers. Well done!', 'shifts', 2],
        ['A Clean Board', 'Now show me quality. Score 300 points in one shift.', 'Not one plate came back. That is how it should be.', 'score', 300],
        ['Herbs at Dawn', 'The shiso must look fresh all day. Cut herbs well five times.', 'Green to the very edge. No bruises.', 'cut', 'herb', 5]
      ],
      master: [
        ['Look After Your Own', 'A sharpener with dull knives is a sad thing. Put your own knives on the stones five times.', 'Good. Now they know whose knives they are.', 'hone', 5],
        ['The Quiet Hand', 'Listen to the stone. Sharpen three knives perfectly, wherever you travel.', 'I hear it in your voice. You have found the angle.', 'perfect', 3]
      ],
      rival: [['No Excuses', 'Last time was luck! Beat me by 40 points and I will believe it.', 'Fine. FINE. You are good.', 'margin', 40]]
    },
    echizen: {
      f0: [
        ['The Flat Stone', 'My whetstone has a dip in the middle, and nothing gets sharp. What should I do?', 'Flatten it! A hollow stone rounds the edge. I will do it today.', 'quiz', 'A whetstone has worn hollow in the middle. What helps?', ['Flatten it', 'Press harder', 'Soak it overnight']],
        ['Pumpkin Season', 'This kabocha is hard as wood. Can you open it for me?', 'Cut in half without a fight! Soup tonight.', 'dish', 'squash', 62],
        ['Mountain Neighbours', 'The snow cut us off for weeks, and every knife is dull. Could you sharpen four?', 'The whole valley is cooking again.', 'jobs', 4],
        ['Dried Persimmons', 'Hana in Sakai loves our dried persimmons. Could you take her some?', 'Persimmons from the mountains! Sit down and share them with me.', 'bring', 'sakai', 'master', 'bag of persimmons']
      ],
      f1: [
        ['The Missing Hammer', 'Genzo will shout at me. I lost his small hammer in the tall grass!', 'You saved me. Please don’t tell Genzo.', 'lost', 'small hammer'],
        ['Cutting Greens', 'I keep forgetting. What does the word “nakiri” mean?', 'Cutting greens! Now I will remember.', 'quiz', 'What does “nakiri” mean?', ['Cutting greens', 'Flat blade', 'Old knife']],
        ['Bunka Fan', 'A bunka has the best tip of all. Use one well five times and you will agree.', 'That pointed tip! I told you so.', 'use', 'bunka', 5],
        ['Hungry Hikers', 'Hikers get lost in our grass all the time. Cook for five of them.', 'They found the path again, and they were smiling.', 'grass', 5]
      ],
      cook: [
        ['Paper Daikon', 'We serve daikon so thin you can read through it. Cut it well four times.', 'I can read my own menu through it!', 'cut', 'daikon', 4],
        ['Busy Lodge', 'The lodge is full this week. Work three shifts here.', 'Nobody went to bed hungry. Thank you.', 'shifts', 3],
        ['Lodge Standard', 'The owner eats here tonight. Score 310 points in one shift.', 'The owner asked for your name.', 'score', 310]
      ],
      master: [
        ['Finer Than Fine', 'You have a 3000 stone now. Show me any knife at 85% or more.', 'Hmm. Yes. That is an edge.', 'sharp', 'any', 85],
        ['What the Burr Says', 'You sharpen one side. How do you know it is time to turn the knife?', 'The burr! When you feel it along the whole edge, turn the knife.', 'quiz', 'You sharpen one side. When do you turn the knife?', ['When you feel a burr', 'After ten strokes', 'When the blade is warm']]
      ],
      rival: [['Vegetable Queen', 'I practised all week! Win two more duels against me.', 'I still love vegetables. And now I like you too.', 'duel', 2]]
    },
    seki: {
      f0: [
        ['The Cow Sword', 'My teacher asked what “gyuto” means. Do you know?', 'Cow sword! That is the best homework answer ever.', 'quiz', 'What does “gyuto” mean?', ['Cow sword', 'Long tooth', 'Western chef']],
        ['Kite in the Grass', 'My kite fell into the tall grass by the river. Can you find it?', 'It can still fly! You are the best.', 'lost', 'paper kite'],
        ['Skewer Night', 'Grandfather makes chicken skewers tonight. Could you cut the chicken?', 'He ate nine. NINE!', 'dish', 'poultry', 65],
        ['A Photo for Rin', 'My friend Rin moved to Tokyo. Could you give her this photo of us?', 'Look at our haircuts! I missed Emi so much.', 'bring', 'tokyo', 'f0', 'photo']
      ],
      f1: [
        ['How Hard Is Hard?', 'Knife boxes say “62 HRC”. What is that number?', 'Hardness, yes. Harder steel stays sharp longer, but it chips more easily.', 'quiz', 'What does “HRC” tell you about a knife?', ['How hard the steel is', 'How long the blade is', 'How old the steel is']],
        ['Sword Town Sharpening', 'My swords are for the wall, but my neighbours cook. Sharpen four knives for them.', 'This town was built on good edges. You keep it that way.', 'jobs', 4],
        ['Bones and Joints', 'A honesuki goes around the joint, never through the bone. Use one well four times.', 'You felt the joint, didn’t you? That is the secret.', 'use', 'honesuki', 4],
        ['A Knife for Roasts', 'I would love to see a sujihiki up close. Show me one of your own.', 'Long, slim and calm. A beautiful slicer.', 'own', ['sujihiki']]
      ],
      cook: [
        ['Meat Station', 'You are on meat. Cut it well six times.', 'Even slices, even cooking. Good!', 'cut', 'meat', 6],
        ['Festival Crowd', 'The autumn festival fills this kitchen. Work three shifts.', 'The maples are red and so are my cheeks. What a week!', 'shifts', 3],
        ['Full Marks', 'I want a perfect evening. Score 320 points in one shift.', 'I will hang that order slip on the wall.', 'score', 320]
      ],
      master: [
        ['Gyuto Discipline', 'One knife, many foods. Use your gyuto well ten times.', 'It is part of your arm now.', 'use', 'gyuto', 10],
        ['Against the Grain', 'How should you slice cooked meat so it is tender?', 'Across the grain. Short fibres are easy to chew.', 'quiz', 'How should you slice cooked meat so it is tender?', ['Across the grain', 'Along the grain', 'While it is still boiling']]
      ],
      rival: [['Respect', 'I respect you. Now beat me by 45 points, so I have something to train for.', 'Forty-five! Back to the chicken for me.', 'margin', 45]]
    },
    sanjo: {
      f0: [
        ['Mitten Hunt', 'I lost one red mitten in the snowy grass. My hand is freezing!', 'Warm again! Thank you, thank you.', 'lost', 'red mitten'],
        ['Winter Crab', 'We have one crab and nobody dares to open it. Would you?', 'Look at all that meat! You opened it so neatly.', 'dish', 'crab', 62],
        ['Fish for the Family', 'Grandma wants to see real fish work. Cut whole fish well six times.', 'Grandma nodded. She never nods!', 'cut', 'fish', 6],
        ['A Scarf for Mio', 'I knitted a scarf for Mio in Echizen. Could you take it to her?', 'It matches my apron! Nami thinks of everything.', 'bring', 'echizen', 'rival', 'scarf']
      ],
      f1: [
        ['Which Number Is Finer?', 'I have a 400 stone and a 6000 stone. Which one is finer?', 'The 6000! A bigger number means smaller grains.', 'quiz', 'Which whetstone is finer?', ['The 6000', 'The 400', 'They are the same']],
        ['Chipped by Ice', 'People cut frozen fish here, and the edges chip. Sharpen five knives in town.', 'I told them: let the fish thaw first!', 'jobs', 5],
        ['Lost in the Snow', 'Travellers come in from the cold. Cook for five of them.', 'Hot food and a kind face. That is all you need in winter.', 'grass', 5],
        ['The Crab Knife', 'Not many people own a kaniwari. I would love to see yours.', 'Strong enough for a shell, careful enough for the meat.', 'own', ['lib-kaniwari']]
      ],
      cook: [
        ['Boat Is In', 'The boat is in! Work three shifts before the fish loses its shine.', 'The boat is empty and the guests are full.', 'shifts', 3],
        ['Head Off, Please', 'A deba does the heavy work. Use one well six times.', 'One push behind the gill. Lovely.', 'use', 'deba', 6],
        ['Harbour Record', 'Nobody has scored 325 points in one shift here. Can you?', 'A new record! I will tell the fishermen.', 'score', 325]
      ],
      master: [
        ['Mirror Edge', 'Snow is quiet. So is a good edge. Bring me any knife at 92% or more.', 'I can see the snow falling in it.', 'sharp', 'any', 92],
        ['Five Clean Strokes', 'Five strokes, one angle. Do it perfectly six times.', 'You no longer think about it. That is mastery.', 'perfect', 6]
      ],
      rival: [['Best of Three', 'Two more wins against me and I will carry your bags to Tokyo!', 'Carry your bags? I, uh, have to gut some fish.', 'duel', 2]]
    },
    tokyo: {
      f0: [
        ['One Long Pull', 'Why is a yanagiba so long? I need it for my food blog.', 'One pull, one clean slice. That is going in the headline!', 'quiz', 'Why is a yanagiba so long?', ['To slice in one pull', 'To reach into deep pots', 'To cut two fish at once']],
        ['Blogger’s Lunch', 'I need a photo of perfect sashimi. Would you slice some for me?', 'Ten thousand likes already!', 'dish', 'sashimi', 72],
        ['City Shifts', 'I am writing about a real Tokyo kitchen. Work three shifts here and tell me everything.', 'My readers love you. “The chef with the knife roll!”', 'shifts', 3],
        ['News for the West', 'Camille writes about food in France. Could you bring her my new article?', 'Rin’s article! We have been pen friends for years.', 'bring', 'thiers', 'f0', 'article']
      ],
      f1: [
        ['The Missing Ticket', 'My train ticket blew into the tall grass! Can you help?', 'I can still catch the last train. Thank you!', 'lost', 'train ticket'],
        ['Office Kitchen', 'Nobody in my office can sharpen. Could you do five knives in town?', 'Our lunch breaks are so much better now.', 'jobs', 5],
        ['Noodle Knife', 'I am learning to make soba. Could I see a real sobakiri?', 'So heavy, and so straight! That is why the noodles are even.', 'own', ['lib-sobakiri']],
        ['Eel Day', 'In summer we eat eel for strength. Cut eel well four times.', 'I feel stronger already!', 'cut', 'eel', 4]
      ],
      cook: [
        ['Tuna Duty', 'The tuna arrives at five. Cut it well five times.', 'Not one gram wasted. That tuna costs more than my car!', 'cut', 'tuna', 5],
        ['Soba Rush', 'Lunch is soba, soba, soba. Cut noodles well four times.', 'Every noodle the same width. A machine would be jealous.', 'cut', 'noodle', 4],
        ['Tokyo Standard', 'This city expects everything. Score 335 points in one shift.', 'You could run this kitchen.', 'score', 335]
      ],
      master: [
        ['The Octopus Puller', 'Tokyo has its own slicing knife with a flat tip. What is it called?', 'The takohiki, “octopus puller”. You know your knives.', 'quiz', 'Which sashimi knife from the Tokyo area has a flat tip?', ['Takohiki', 'Honesuki', 'Nakiri']],
        ['Ninety-Seven', 'Only a 6000 stone or finer can do this. Show me any knife at 97% or more.', 'There is nothing left for me to teach you.', 'sharp', 'any', 97]
      ],
      rival: [['Do Not Blink', 'I have a new cut. Beat me by 50 points.', 'I blinked.', 'margin', 50]]
    },
    solingen: {
      f0: [
        ['The Sharpening Steel', 'My grandmother uses a honing steel every day. What does it do?', 'It straightens the edge! And I thought it made new steel.', 'quiz', 'What does a honing steel mostly do?', ['It straightens the edge', 'It makes the blade harder', 'It removes rust']],
        ['Football in the Grass', 'Our ball is somewhere in the tall grass, and the match starts soon!', 'Game on! You can be our goalkeeper.', 'lost', 'football'],
        ['Team Breakfast', 'The team wants fresh bread. Cut bread well four times.', 'No crumbs on the floor. Well, fewer crumbs.', 'cut', 'bread', 4],
        ['Away Match', 'I owe Arthur in Sheffield a team scarf. Could you take it to him?', 'Ha! Jonas lost that bet fair and square.', 'bring', 'sheffield', 'f1', 'team scarf']
      ],
      f1: [
        ['What Is a Bolster?', 'I make them every day, but visitors never know. What is a bolster?', 'The thick part between blade and handle. Correct!', 'quiz', 'What is a bolster?', ['The thick part between blade and handle', 'The very tip of the blade', 'The box a knife comes in']],
        ['Rocking Lesson', 'Our chef’s knives are curved for rocking. Use a German one well six times.', 'You found the rhythm! Tock, tock, tock.', 'use', 'lib-german-chef-s-knife', 6],
        ['City of Blades', 'Even here people let their knives go dull. Shame! Sharpen four for them.', 'The city can hold its head high again.', 'jobs', 4],
        ['The Big Cleaver', 'Do you own a meat cleaver? I would love to see it.', 'Now THAT is a knife.', 'own', ['lib-meat-cleaver']]
      ],
      cook: [
        ['Rib Night', 'Ribs tonight. Cut through bones well four times.', 'Clean chops, no splinters. Wunderbar!', 'cut', 'bone', 4],
        ['Beer Garden', 'The sun is out and the garden is full. Work three shifts.', 'The last guest just went home. Singing.', 'shifts', 3],
        ['German Precision', 'Precision, please. Score 310 points in one shift.', 'Exactly right. To the millimetre!', 'score', 310]
      ],
      master: [
        ['Never on Ice', 'You have hard Japanese knives. What happens if you cut frozen food with them?', 'They can chip. For frozen food, take a tough, heavy knife.', 'quiz', 'What can happen if you cut frozen food with a hard, thin knife?', ['The edge can chip', 'The edge gets sharper', 'Nothing at all']],
        ['East Meets West', 'Bring Genzo in Echizen this old hammer head. Smiths understand each other.', 'Solingen steel. Heavy, honest work. I will put it on a new handle.', 'bring', 'echizen', 'master', 'hammer head']
      ],
      rival: [['Strong Cook', 'I ate a big breakfast. Win two more duels against me!', 'Tomorrow I will eat two breakfasts.', 'duel', 2]]
    },
    thiers: {
      f0: [
        ['Three in the Pot', 'Every French soup starts with a mirepoix. What is in it?', 'Onion, carrot and celery. Your soup will be delicious.', 'quiz', 'What is in a classic mirepoix?', ['Onion, carrot and celery', 'Garlic, tomato and basil', 'Leek, potato and cream']],
        ['Omelette aux Herbes', 'I am making an omelette. Would you cut the herbs?', 'Fine as dust, and still so green!', 'dish', 'herb', 70],
        ['Market Day', 'The market is full of hungry visitors. Cook for five travellers.', 'They asked me where you learned to cook!', 'grass', 5],
        ['Recipe for Nami', 'Nami in Sanjo asked for my crab soup recipe. Could you take it to her?', 'Camille’s recipe! Crab soup tonight, then.', 'bring', 'sanjo', 'f0', 'recipe']
      ],
      f1: [
        ['The Lost Cork', 'I dropped my lucky cork in the tall grass. Don’t laugh!', 'My lucky cork! Santé!', 'lost', 'lucky cork'],
        ['A Cheese Problem', 'This cheese sticks to every knife I own. Could you cut it?', 'It didn’t stick! You must tell me how.', 'dish', 'cheese', 65],
        ['Holes in the Blade', 'A cheese knife has holes, so the cheese lets go. Show me yours.', 'So simple, and so clever.', 'own', ['lib-cheese-knife']],
        ['Small Knife, Big Work', 'People forget the paring knife. Use one well six times.', 'The smallest knife does the finest work.', 'use', 'lib-paring-knife', 6]
      ],
      cook: [
        ['Tomato Tart', 'Forty tarts, and the tomatoes are ripe. Cut them well five times.', 'Not one squashed tomato. Merci!', 'cut', 'tomato', 5],
        ['Long Lunch', 'Lunch takes three hours here. Work three shifts.', 'And now, coffee. You have earned it.', 'shifts', 3],
        ['A Critic Calls', 'There is a critic at table four! Score 320 points in one shift.', 'She wrote one word: “Encore!”', 'score', 320]
      ],
      master: [
        ['River Stones', 'The old grinders worked all day and all night. Sharpen five knives here for me.', 'The river would be proud of you.', 'jobs', 5],
        ['French and Fine', 'Bring me your French chef’s knife at 85% or more.', 'You treat her well. She will last longer than both of us.', 'sharp', 'lib-french-chef-s-knife', 85]
      ],
      rival: [['Encore', 'Beat me by 45 points, and dessert is on me!', 'One crème brûlée, as promised.', 'margin', 45]]
    },
    sheffield: {
      f0: [
        ['Why It Doesn’t Rust', 'My knives never rust, love. What do they put in the steel?', 'Chromium! I will tell them at the bakery.', 'quiz', 'What makes stainless steel resist rust?', ['Chromium', 'Copper', 'Extra carbon']],
        ['Sunday Roast', 'The family is coming at one. Would you carve the roast for me?', 'Thin as paper! Even my sister said nothing.', 'dish', 'roast', 68],
        ['Cheese and Pickle', 'I am making sandwiches for the whole street. Cut bread well five times.', 'Lovely straight slices. Take one for the road.', 'cut', 'bread', 5],
        ['Tea for Toshi', 'Toshi in Sakai loves a proper cup of tea. Could you take this tin to her?', 'English tea! Maggie never forgets my birthday.', 'bring', 'sakai', 'f1', 'tin of tea']
      ],
      f1: [
        ['Arthur’s Cap', 'The wind took my cap into the tall grass. Would you look for it?', 'Forty years I have had this cap. Bless you.', 'lost', 'flat cap'],
        ['Steel City Service', 'The lads at the works still cook. Sharpen five knives for them.', 'You could have worked with us back then.', 'jobs', 5],
        ['A Proper Carver', 'Use a carving knife well five times. Let it do the work.', 'Long strokes, no pushing. Spot on.', 'use', 'lib-carving-knife', 5],
        ['Old Friends', 'Shiro in Seki once sent me a knife. Take him this polishing cloth from me.', 'Arthur! We are old men now, but good steel stays young.', 'bring', 'seki', 'master', 'polishing cloth']
      ],
      cook: [
        ['Pub Kitchen', 'Match day, and the pub is packed. Work three shifts.', 'We won, they ate, and nobody fought. Perfect day.', 'shifts', 3],
        ['Butcher’s Choice', 'The butcher’s knife needs a strong arm. Use one well five times.', 'Good, honest cuts.', 'use', 'lib-butcher-knife', 5],
        ['Best Roast in Town', 'I want that “Best Roast” sign. Score 320 points in one shift.', 'The sign is going up tonight!', 'score', 320]
      ],
      master: [
        ['Thin Slices', 'A great roast is nothing without a great carver. Cut roasts well eight times.', 'You could carve for the King, you could.', 'cut', 'roast', 8],
        ['Around the World', 'Take this old Sheffield catalogue to Arata in Tokyo. He will know why.', 'A catalogue from Steel City. Every knife has a family, and now you know them all.', 'bring', 'tokyo', 'master', 'catalogue']
      ],
      rival: [['Gravy Money', 'Two more wins against me, and I will stop bragging. For a week.', 'Right. One week. Starting tomorrow.', 'duel', 2]]
    }
  };

  /* What a goal pays before the town's own rate. */
  const PAY = { jobs: n => 150 * n + 200, shifts: n => 250 * n + 250, grass: n => 180 * n + 200, duel: n => 450 * n, perfect: n => 300 * n, hone: n => 60 * n + 100,
    score: () => 800, margin: () => 1000, cut: (f, n) => 110 * n + 200, use: (k, n) => 110 * n + 200, own: () => 700, sharp: () => 500, dish: () => 450, bring: () => 600, lost: () => 350, quiz: () => 250 };

  GAME_DATA.quests = Object.entries(quests).flatMap(([town, givers]) => Object.entries(givers).flatMap(([by, list]) => list.map(([name, ask, thanks, type, ...args], i) => {
    const t = GAME_DATA.towns[town], far = type === 'bring' && !t.west && GAME_DATA.towns[args[0]].west;
    return { id: `${town}-${by}-${i}`, i, town, by, name, ask, thanks, type, args, yen: Math.round(PAY[type](...args) * t.pay / 50) * 50 + (far ? 1500 : 0) };
  })));

  /* Long goals. They finish by themselves: [id, name, text, now, goal, yen]. */
  const own = (g, f) => new Set(Object.keys(g.knives).map(GAME_DATA.base).filter(f)).size, K = GAME_DATA.knives, sale = Object.keys(K).filter(id => K[id].price > 0);
  const western = sale.filter(id => K[id].at.every(t => GAME_DATA.towns[t].west)), tags = Object.keys(GAME_DATA.foods);
  GAME_DATA.long = [
    ['stones', 'A Stone for Every Job', 'Own every whetstone and sharpening tool', g => g.stones.length, GAME_DATA.stones.length, 12000],
    ['tools', 'Right Tool, Every Time', 'Own a perfect match for every kind of food', g => tags.filter(f => Object.keys(g.knives).some(id => K[id]?.m[f] === 3)).length, tags.length, 10000],
    ['west', 'Western Shelf', 'Own every knife sold in Europe', g => own(g, id => western.includes(id)), western.length, 8000],
    ['all', 'Full Collection', 'Own every knife in every shop', g => own(g, id => sale.includes(id)), sale.length, 25000],
    ['razor', 'Razor Row', 'Keep ten knives at 85% or more at the same time', g => Object.values(g.knives).filter(n => n >= 85).length, 10, 4000],
    ['chest', 'The Master’s Chest', 'Buy the biggest knife chest', g => g.roll, GAME_DATA.rolls.length - 1, 8000],
    ['coin1', 'Shiny Things', 'Find 10 hidden coins. Look for the sparkle', g => g.found.length, 10, 1500],
    ['coin2', 'Nothing Left Behind', 'Find every hidden coin', g => g.found.length, Object.values(GAME_DATA.towns).reduce((n, t) => n + GAME_DATA.plans[t.plan].finds.length, 0), 5000],
    ['walk1', 'Long Walk', 'Walk 2,000 steps', g => g.stats.steps, 2000, 1000],
    ['walk2', 'The Old Road', 'Walk 10,000 steps', g => g.stats.steps, 10000, 5000],
    ['jobs', 'Every Kitchen in Town', 'Finish 50 sharpening jobs', g => g.stats.jobs, 50, 5000],
    ['perfect', 'Perfect Hands', 'Get 20 perfect sharpenings', g => g.stats.perfect, 20, 5000],
    ['shifts', 'Second Home', 'Work 20 kitchen shifts', g => g.stats.shifts, 20, 4000],
    ['duels', 'Duellist', 'Win 25 kitchen duels', g => g.stats.duels, 25, 5000],
    ['road', 'Kind to Strangers', 'Cook for 30 travellers', g => g.stats.grass, 30, 4000],
    ['match', 'One Hundred Matches', 'Use a perfect match 100 times', g => g.stats.match, 100, 6000],
    ['rich', 'A Small Fortune', 'Earn ¥200,000 in all', g => g.stats.earned, 200000, 10000],
    ['daily', 'Good Days', 'Finish 15 quests of the day', g => g.stats.daily || 0, 15, 4000],
    ['help', 'Friend of Every Town', 'Finish every quest people give you', g => GAME_DATA.quests.filter(q => g.q[q.id] === -1).length, GAME_DATA.quests.length, 30000]
  ].map(([id, name, text, now, goal, yen]) => ({ id: `long-${id}`, name, text, now, goal, yen }));

  /* Three of these are picked each day: [stat, goal, text]. */
  GAME_DATA.daily = [
    ['jobs', 3, 'Finish 3 sharpening jobs'], ['perfect', 1, 'Get a perfect sharpening'], ['shifts', 1, 'Work a kitchen shift'], ['grass', 2, 'Cook for 2 travellers'],
    ['match', 4, 'Use a perfect match 4 times'], ['duels', 1, 'Win a duel'], ['steps', 250, 'Walk 250 steps'], ['hones', 3, 'Sharpen your own knives 3 times'], ['earned', 2500, 'Earn ¥2,500']
  ];

  const helped = g => Object.values(g.q).filter(n => n === -1).length;
  GAME_DATA.achievements.push(
    { id: 'help10', name: 'Helping Hand', text: 'Finish 10 quests for people', test: (s, g) => helped(g) >= 10, yen: 1000 },
    { id: 'help50', name: 'Local Hero', text: 'Finish 50 quests for people', test: (s, g) => helped(g) >= 50, yen: 5000 },
    { id: 'help100', name: 'Living Legend', text: 'Finish 100 quests for people', test: (s, g) => helped(g) >= 100, yen: 15000 }
  );
})();
