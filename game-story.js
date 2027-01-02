/* The Knife Journey: the story of the Broken Knife, and one problem to solve in
   every town. The engine is in game.js ("Story").
   A line is [who, text]; '' is the narrator. { when: 'key=value', say: [...] }
   only plays after that choice. Choices are saved by key, so keep the keys. */
(() => {
  const D = GAME_DATA;

  /* Where a step happens: f0 and f1 are the neighbours, then master, rival, cook,
     shop and ren; grass; or spot:h (forge), spot:g (whetstones), spot:~ (water). */
  D.trouble = {
    sakai: {
      name: 'The Missing Stone', need: 'Find Hana’s missing stone',
      start: [['Hana', 'One more thing. My finishing stone is gone. It came out of a mountain near Kyoto, long before I was born.'], ['Hana', 'Will you ask around? Somebody must have seen something.']],
      steps: [
        { at: 'f1', hint: 'Ask Toshi about the missing stone', say: [['Toshi', 'A stone? I saw that boy Ren last night. He ran past with something heavy under his coat.'], ['Toshi', 'He looked guilty. But also a little proud.']] },
        { at: 'rival', hint: 'Ask Ren about the stone', say: [['Ren', 'What stone? I don’t need an old lady’s stone. I’m already the best in Sakai!'], ['', 'He looks over at the tall grass. Only for a moment.']] },
        { at: 'grass', hint: 'Search the tall grass in Sakai', say: [['', 'There it is! The stone is wrapped in a clean cloth.'], ['', 'Beside it lies a cheap knife. It has been sharpened a hundred times, and it is never quite right.'], ['', 'Somebody has been practising here. Every night, by the look of it.']] },
        { at: 'master', hint: 'Bring the stone to Hana', say: [['Hana', 'My stone! Where was it?']],
          ask: { key: 'sakai', options: [
            ['truth', 'Ren took it. He wanted to practise.', [['Hana', 'I see. Then he will come here tomorrow morning, and I will teach him.'], ['Hana', 'Taking a stone is wrong. Wanting to learn is not.']]],
            ['cover', 'It was lying in the grass.', [['Hana', 'In the grass. Wrapped in a cloth.'], ['', 'She smiles.'], ['Hana', 'You are kind. One day he will tell me himself.']]]] },
          after: [['Hana', 'You look after things, and after people. So I will show you something.'], ['', 'She lifts a board out of the floor and opens a long box. Inside lies a knife, brown with rust. The tip has broken off.'], ['Hana', 'There is no maker’s mark on it. If you ask me who made it, I will say I don’t remember.'], ['Hana', 'That is not quite true. Take it with you. The masters in the other towns will each know a part of it.'], ['', 'You receive the Broken Knife.']] }
      ],
      done: 'Ren had borrowed Hana’s old stone to practise in secret.'
    },
    echizen: {
      name: 'The Cold Forge', need: 'Get the forge burning again',
      start: [['Genzo', 'You come at a bad time. The forge is cold. It has not been cold since my father’s day.'], ['Genzo', 'My apprentice Sota put down his hammer and walked out. Young people!']],
      steps: [
        { at: 'f1', hint: 'Talk to Sota about the forge', say: [['Sota', 'I’m not going back. Twelve years, and he has never once said “good”.'], ['Sota', 'Yesterday I forged the best blade of my life. Do you know what he said? “The fire is too low.”']] },
        { at: 'f0', hint: 'Ask Aoi what she knows', say: [['Aoi', 'Genzo? He talks about Sota all the time! “That boy has better hands than me.” But never when Sota can hear it.'], ['Aoi', 'And his charcoal is wet. Here, take my dry pine charcoal.']] },
        { at: 'f1', hint: 'Go back to Sota', say: [['Sota', 'You again. What does the old man want?']],
          ask: { key: 'echizen', options: [
            ['quote', 'He says you have better hands than him.', [['Sota', 'He said that? Better than... HE said that?'], ['', 'Sota is already tying his apron.']]],
            ['ask', 'The fire needs you. Will you help me?', [['Sota', 'For the fire, then. Not for him.'], ['', 'But he walks faster and faster, all the way to the workshop.']]]] } },
        { at: 'spot:h', hint: 'Light the forge in Genzo’s workshop', say: [['', 'You lay the dry charcoal in the cold forge. Now it needs air, but not too much.']], craft: { kind: 'heat', theme: 'fire', label: 'Hold to blow air. Keep the fire in the green' },
          after: [['', 'The fire catches. The whole workshop turns orange.']] },
        { at: 'master', hint: 'Talk to Genzo', say: [['', 'Genzo looks at the fire. Then he looks at Sota in the doorway.'], ['Genzo', 'Hm. The fire is good.'], ['Genzo', '...GOOD, I said! Both of you!'], ['Sota', 'Twelve years. Worth it.'], ['Genzo', 'You may use my forge from now on. Any forge in Japan will let you in if you say my name.'], ['', 'You can now forge your own knives at the fire in every workshop!']] }
      ],
      done: 'Genzo finally told Sota that his work was good.'
    },
    seki: {
      name: 'The Right Knife', need: 'Help pay for the bridge',
      start: [['Shiro', 'Our bridge needs repair, and the town has no money.'], ['Shiro', 'But there is a rich visitor in the shop today. Perhaps that helps.']],
      steps: [
        { at: 'shop', hint: 'Meet the rich visitor in the shop', say: [['Shopkeeper', 'Just in time! This gentleman wants our most expensive slicer. ¥20,000! That is the whole bridge!'], ['Visitor', 'Only the best for me! I will use it for everything. Bones, frozen meat, opening tins.']],
          ask: { key: 'seki', options: [
            ['right', 'Show him a strong, simple knife for ¥2,000', [['Visitor', 'Cheaper? And better for me? Nobody has ever talked me out of spending money before.'], ['', 'He buys the simple knife and bows. The bridge gets ¥2,000.']]],
            ['sell', 'Sell him the expensive slicer', [['', 'He pays with a big smile. The bridge gets ¥20,000, and you get ¥3,000 for your help.'], ['', 'You try not to think about the bones.']], 3000]] } },
        { at: 'f0', hint: 'Tell Emi about the bridge', say: [{ when: 'seki=right', say: [['Emi', 'Only two thousand? Then we build it ourselves! I’ll ask EVERYONE.']] }, { when: 'seki=sell', say: [['Emi', 'We have the money! But Grandfather looks worried. He says that knife won’t last a week.']] }] },
        { at: 'f1', hint: 'Talk to Goro', say: [{ when: 'seki=right', say: [['Goro', 'I heard what you did. I will sell my sword stand and pay for the wood.'], ['Goro', 'A town that sells people the right knife deserves a bridge.']] }, { when: 'seki=sell', say: [['Goro', 'That slicer came back this morning, in two pieces. He wanted to know who sold it to him.'], ['Goro', 'I said it was me. Next time, think about the hand that will hold it.']] }] },
        { at: 'master', hint: 'Talk to Shiro', say: [{ when: 'seki=right', say: [['Shiro', 'The bridge will stand, and so will our name. Thank you.']] }, { when: 'seki=sell', say: [['Shiro', 'The bridge will stand. Our name needs some repair too. You will help with that, one honest sale at a time.']] }] }
      ],
      done: 'The town of Seki got its new bridge.'
    },
    sanjo: {
      name: 'The Frozen Boat', need: 'Free the frozen boat',
      start: [['Yuki', 'Listen. Can you hear it creak? Our fishing boat is stuck in the ice.'], ['Yuki', 'If it stays there tonight, the ice will crush it. Half the town eats from that boat.']],
      steps: [
        { at: 'f1', hint: 'Ask Taro for help with the boat', say: [['Taro', 'Pull it out? My back is sixty years old. But my rope is strong, so take that.'], ['Taro', 'And get Nami. She never gives up.']] },
        { at: 'f0', hint: 'Ask Nami to help', say: [['Nami', 'I’ll pull! But everybody is frozen. Ask the cook for something hot first. Nobody pulls on an empty stomach.']] },
        { at: 'cook', hint: 'Help the cook make hot soup', say: [['Head cook', 'Soup for the whole harbour? Then I need the vegetables cut. Quickly!']], craft: { kind: 'dish', food: 'veg' }, after: [['Head cook', 'Good! Now go, before it gets cold!']] },
        { at: 'spot:~', hint: 'Go to the boat at the water', say: [['', 'The whole town holds the rope. They look at you. You count.']], craft: { kind: 'hammer', theme: 'boat', strikes: 6, label: 'Tap when the ring closes: one, two, PULL!' }, after: [['', 'The ice cracks like thunder, and the boat slides free!'], ['Nami', 'We did it! WE DID IT!']] },
        { at: 'master', hint: 'Tell Yuki about the boat', say: [['Yuki', 'You brought this town together with a rope and a pot of soup.'], ['Yuki', 'I have not seen that since I was young.']] }
      ],
      done: 'The whole town pulled the fishing boat out of the ice.'
    },
    tokyo: {
      name: 'Ren’s Last Train', need: 'Find out what is wrong with Ren',
      start: [['Arata', 'There is a boy who sits near the station every day and watches the trains. He has a knife on his knees, and he never gets on.'], ['Arata', 'He says his name is Ren. Do you know him?']],
      steps: [
        { at: 'ren', hint: 'Find Ren near the station', say: [['Ren', 'I can’t go home, and I can’t go back to Kiyomi.'], ['Ren', '...Will you look at my edge? Please.'], ['', 'It is the first time he has ever said please.']], craft: { kind: 'hone', label: 'Sharpen together with Ren. Stay in the green lane' },
          after: [['Ren', 'Listen. It makes no sound at all.'], { when: 'sakai=truth', say: [['Ren', 'You told Hana the truth about me, and she still opened her door. I think about that a lot.']] }, { when: 'sakai=cover', say: [['Ren', 'You found that stone in the grass, and you never said a word. I think about that a lot.']] }] },
        { at: 'f0', hint: 'Ask Rin to help Ren', say: [['Rin', 'A boy who missed his train and found his edge? That’s a story! I’ll write that he is cooking tonight. People will come.']] },
        { at: 'rival', hint: 'Ask Sumire for a place in her kitchen', say: [['Sumire', 'He can have my station for one evening. If he cries in the soup, you pay.']] },
        { at: 'master', hint: 'Ask Arata how it went', say: [['Arata', 'He cooked for forty people, and nobody heard a single cut.'], ['Ren', 'Kiyomi was there. She bowed. To ME!'], ['Ren', 'I’ll help you at the festival. Your knives, my stones. Deal?']] }
      ],
      done: 'Ren found his quiet edge, and a place in a Tokyo kitchen.'
    },
    solingen: {
      name: 'The Silent Hammer', need: 'Get the big hammer working',
      start: [['Greta', 'Do you hear that? Nothing! The big hammer stopped this morning, and forty people are standing still.']],
      steps: [
        { at: 'f1', hint: 'Ask Lena about the hammer', say: [['Lena', 'A small gear is missing. And I saw Jonas playing football with something that rattled.']] },
        { at: 'f0', hint: 'Ask Jonas about the gear', say: [['Jonas', 'A gear? Oh. OH! I shot it into the tall grass. Great goal, though.']] },
        { at: 'grass', hint: 'Look for the gear in the tall grass', say: [['', 'You find the gear. It has a footprint on it.']] },
        { at: 'master', hint: 'Bring the gear to Greta', say: [['', 'BOOM. Boom. Boom. The floor shakes, and everybody cheers.'], ['Greta', 'Beautiful! Now tell me, what makes a good knife: the machine or the hand?']],
          ask: { key: 'solingen', options: [['machine', 'The machine. It never gets tired.', [['Greta', 'Ha! And it never asks for a coffee break.']]], ['hand', 'The hand. It feels what a machine can’t.', [['Greta', 'My grandfather said the same. He had three fingers left, so listen to him carefully.']]], ['both', 'The hand that looks after the machine.', [['Greta', 'You would do well in Solingen.']]]] } }
      ],
      done: 'The big hammer of Solingen works again.'
    },
    thiers: {
      name: 'The Grinder’s Dog', need: 'Find Luc’s dog',
      start: [['Luc', 'Bijou is gone! My dog! She sleeps on my legs when I grind. Without her I freeze.']],
      steps: [
        { at: 'f1', hint: 'Ask Bastien about the dog', say: [['Bastien', 'I saw her at the kitchen door this morning. Where else?']] },
        { at: 'cook', hint: 'Ask the cook about the dog', say: [['Head cook', 'That dog! She took a whole sausage and ran into the grass!']] },
        { at: 'grass', hint: 'Look for Bijou in the tall grass', say: [['', 'Two ears stick out of the grass. The sausage is gone.'], ['', 'Bijou follows you, very slowly and very full.']] },
        { at: 'master', hint: 'Bring Bijou to Luc', say: [['Luc', 'Bijou! You smell terrible. I missed you so much.'], ['', 'She is already asleep on his legs.']] }
      ],
      done: 'Bijou is back on Luc’s legs.'
    },
    sheffield: {
      name: 'Three Hundred Years in a Box', need: 'Save the old knives of Sheffield',
      start: [['Mabel', 'They want to throw these out, love. Three hundred years of Sheffield, in a box by the bins!']],
      steps: [
        { at: 'f1', hint: 'Show Arthur the old knives', say: [['Arthur', 'Well, I never. That one is mine. There, by the handle: my initials. I was sixteen.']] },
        { at: 'f0', hint: 'Ask Maggie for a good idea', say: [['Maggie', 'A little museum! In the old bakery! But they’ll have to shine, mind.']] },
        { at: 'spot:g', hint: 'Clean the old knives at the whetstones', say: [['', 'You take Arthur’s knife first.']], craft: { kind: 'rub', art: ['lib-carving-knife', ''], label: 'Rub away the rust' }, after: [['', 'The initials come back, as sharp as the day he cut them.']] },
        { at: 'master', hint: 'Show Mabel the clean knives', say: [['Mabel', 'Oh, look at them! Now, what do we do with them?']],
          ask: { key: 'sheffield', options: [['glass', 'Put them behind glass, so they are safe.', [['Mabel', 'Safe and dry. Arthur will polish the glass every Sunday, you’ll see.']]], ['use', 'Lend them to people who cook.', [['Mabel', 'Like library books! A knife wants to work. I like you.']]]] } }
      ],
      done: 'The old knives of Sheffield got a new home.'
    }
  };

  /* People who turn up in another town once. They stand near the station. */
  D.guests = {
    seki: { who: 'ren', say: [['Ren', 'You! I’m on my way to Tokyo. Kiyomi, the champion, takes one student a year. This year it’s me.'], { when: 'sakai=truth', say: [['Ren', 'Hana teaches me every morning now. I was angry with you for a week. Then I wasn’t.']] }, { when: 'sakai=cover', say: [['Ren', 'I told Hana about the stone myself. She already knew. She always knows.']] }, ['Ren', 'See you at the top. I’ll be there first!']] },
    sanjo: { who: 'ren', say: [['Ren', '...Oh. It’s you.'], ['Ren', 'Kiyomi sent me home after three days. She says my cuts are loud.'], ['Ren', 'Maybe I was never good. Maybe I only shouted that I was.']],
      ask: { key: 'ren', options: [['kind', 'You practised every night. That is the good part.', [['Ren', '...Nobody was supposed to see that.'], ['', 'But he stands up a little straighter.']]], ['honest', 'Loud cuts can become quiet. It takes work.', [['Ren', 'You sound just like Hana.'], ['', 'He almost smiles.']]]] },
      after: [['Ren', 'I’m going back to Tokyo. Only to fetch my things.']] }
  };

  /* Restoring the knife: one master after the other. */
  D.restore = [null,
    { town: 'sakai', part: 'The grind', by: 'Hana', art: 'nashiji+damascus', broken: true, say: [['Hana', 'Give me the broken knife. First we take off the rust. Rub gently, and let the steel come back.']], craft: { kind: 'rub', label: 'Rub away the rust' },
      after: [['', 'Under the rust there are waves, like rings in water. Somebody folded this steel with great care.'], ['Hana', 'The grind is mine. I was nineteen.'], ['Hana', 'There. I have not said that aloud for forty years. Go to Genzo in Echizen. And don’t tell him I sent you.']], fact: 'Hana ground the blade when she was nineteen.' },
    { town: 'echizen', part: 'The steel', by: 'Genzo', art: 'kurouchi+damascus', say: [['Genzo', 'Where did you get that knife?'], ['', 'He sits down. It takes a while before he speaks.'], ['Genzo', 'I folded this steel myself. A friend held the tongs. I was twenty, and I thought I knew everything.'], ['Genzo', 'The tip is gone, so we draw out a new one. Strike when the ring closes!']], craft: { kind: 'hammer', strikes: 7, label: 'Tap the spot when the ring closes' },
      after: [['Genzo', 'A new tip. The blade is a little shorter now, but it is honest.'], ['Genzo', 'We were five friends. One knife, five pairs of hands. Then it broke, and each of us blamed the others.'], ['Genzo', 'Ask Shiro in Seki. I always said that he made it too hard.']], fact: 'Genzo folded the steel. The knife was made by five friends, and then it broke.' },
    { town: 'seki', part: 'The hardness', by: 'Shiro', art: 'migaki+damascus', say: [['Shiro', 'So. After forty years it comes back.'], ['Shiro', 'I hardened this blade. Genzo will have told you that I made it too hard.'], ['Shiro', 'Heat it until it has the colour of the evening sun. Then into the water. Steady now.']], craft: { kind: 'heat', theme: 'quench', label: 'Hold to heat the blade. Keep the colour in the green' },
      after: [['', 'The water screams, and then it is quiet. The blade rings like a bell.'], ['Shiro', 'Now look at the old break. That is no fault in the steel. Somebody struck something hard with it. Something frozen.'], ['Shiro', 'Forty years I thought it was my fault.'], ['Shiro', 'Go to Yuki in Sanjo. She made the handle, and she was there that night.']], fact: 'Shiro hardened it well. It broke on something frozen.' },
    { town: 'sanjo', part: 'The handle', by: 'Yuki', art: 'migaki+damascus', say: [['Yuki', 'I made the handle from a tree behind my parents’ house.'], ['Yuki', 'It was the night after the very first festival. We left the knife in the kitchen and went out to celebrate. In the morning it lay there, broken.'], ['Yuki', 'Genzo shouted at Shiro. Shiro shouted at Hana. I said nothing, and I should have.'], ['Yuki', 'Help me fit a new handle. Three calm taps are better than one hard one.']], craft: { kind: 'hammer', theme: 'handle', strikes: 4, label: 'Tap when the ring closes. Calmly' },
      after: [['Yuki', 'It sits. As if it had never been away.'], ['Yuki', 'Arata was the last one in the kitchen that night. Ask him in Tokyo, and be gentle. He has carried something for a long time.']], fact: 'Yuki made the handle. Arata was the last one in the kitchen that night.' },
    { town: 'tokyo', part: 'The edge', by: 'Arata', art: 'mirror+damascus', say: [['', 'Arata looks at the knife for a long time.'], ['Arata', 'I knew this day would come. I gave it its first edge.'], ['Arata', 'That night a young cook begged me to let her hold it. I said yes, and I left. Then I heard it break.'], ['Arata', 'I never told the others. I let my friends blame each other for forty years.'], ['Arata', 'Help me with the last edge. And then we ask them all to come.']], craft: { kind: 'hone', label: 'The last edge. Stay in the green lane' },
      after: [['', 'The blade disappears when you hold it edge-on. It is finished.'], ['Arata', 'Her name? You will meet her at the festival. She has been the champion for many years.']], fact: 'Arata let a young cook hold the knife, and kept the secret for forty years.' }
  ];

  D.reunion = {
    say: [['', 'The festival kitchen is empty now. Five old friends stand around one table, and nobody knows where to look.'], ['', 'Then Kiyomi walks in.'], ['Kiyomi', 'It was me. I was nineteen, and I wanted to hold the most beautiful knife in Japan.'], ['Kiyomi', 'I used it on a frozen fish. It broke, and I ran. Then I became a champion, and every year it was harder to say.'],
      ['Genzo', 'Forty years, Shiro. I told everyone that it was you.'], ['Shiro', 'I told everyone that it was Hana.'], ['Hana', 'And I hid it under my floor and told nobody anything.'], ['Arata', 'I knew. That is worse.'], ['', 'It is very quiet. Then Yuki starts to laugh.'], ['Yuki', 'The right knife for the wrong job! Forty years, for one frozen FISH!'], ['', 'And then they are all laughing, and some of them are crying.'],
      { when: 'ren=kind', say: [['Ren', 'So even masters hide their mistakes in the grass.']] }, { when: 'ren=honest', say: [['Ren', 'I thought only I was this stupid. What a relief.']] },
      ['Hana', 'It still has no maker’s mark. We could never agree on whose name to use. You brought it back, so you decide.']],
    ask: { key: 'name', options: [
      ['friends', 'Five small marks, side by side', [['Yuki', 'Hold still, I have my chisel.'], ['', 'Five small marks, side by side. The knife is called Five Friends.']]],
      ['none', 'Leave it empty', [['Hana', 'Then whoever holds it will ask. And somebody will have to tell the story.'], ['', 'The knife is called No Name.']]],
      ['six', 'Six marks. Kiyomi’s too', [['', 'Kiyomi covers her face with her hands.'], ['Genzo', 'Six pairs of hands. Hm. GOOD.'], ['', 'The knife is called Six Hands.']]]] },
    after: [['Hana', 'It was made for a young chef at the start of a long road. Here. It was always yours.']]
  };
  D.friendsName = { friends: 'Five Friends', none: 'No Name', six: 'Six Hands' };
  D.knives['x-friends'] = { price: 0, at: [], tier: 3, name: 'Five Friends', art: ['gyuto', 'mirror+damascus'], story: 'Broken for forty years. Five masters made it, and you brought it back.', m: { meat: 3, veg: 3, onion: 3, herb: 2, fish: 2, sashimi: 2, roast: 2, poultry: 2, tomato: 2, daikon: 2, squash: 2, tuna: 2 } };
  /* The stages for the picture in the journal. */
  for (let i = 1; i <= 6; i++) D.knives[`x-broken${i}`] = { price: 0, at: [], m: {}, name: 'Broken Knife', art: ['gyuto', ['', 'nashiji+damascus', 'nashiji+damascus', 'kurouchi+damascus', 'migaki+damascus', 'migaki+damascus', 'mirror+damascus'][i]], rust: i === 1, snapped: i < 3 };

  /* How things went, from your choices. */
  D.epilogue = [
    { icon: 'stone', title: 'Hana and Ren', when: 'sakai=truth', text: 'Ren comes every morning at six. Hana has never told him that he is good. Genzo told her to hurry up.' },
    { icon: 'stone', title: 'Hana and Ren', when: 'sakai=cover', text: 'Ren told her the truth himself. The old stone now lies between them on the bench.' },
    { icon: 'walk', title: 'Genzo and Sota', when: 'echizen=quote', text: 'Sota has written “better hands than me” on the workshop wall. Genzo pretends he can’t read it.' },
    { icon: 'walk', title: 'Genzo and Sota', when: 'echizen=ask', text: 'The forge has not been cold since. They still argue about the fire.' },
    { icon: 'yen', title: 'The bridge in Seki', when: 'seki=right', text: 'The town built it with its own hands. On the first post it says: the right knife for the right job.' },
    { icon: 'yen', title: 'The bridge in Seki', when: 'seki=sell', text: 'It is a fine bridge. You went back and gave the visitor a better knife, for free.' },
    { icon: 'games', title: 'Kiyomi', when: 'name=six', text: 'She teaches ten students a year now. The first lesson is always about frozen fish.' },
    { icon: 'games', title: 'Kiyomi', when: 'name=friends', text: 'She visits all five of them, one each month, and always brings fish. Fresh.' },
    { icon: 'games', title: 'Kiyomi', when: 'name=none', text: 'She tells the story herself, to every new student, before anyone may touch a knife.' },
    { icon: 'quests', title: 'The five friends', when: '', text: 'They meet every winter. They still can’t agree on anything, and nobody would miss it.' }
  ];
  D.achievements.push(
    { id: 'kind', name: 'A Friend in Every Town', text: 'Solve the problem in all five Japanese towns', test: (s, g) => D.japan.every(t => g.tale.t[t] === -1), yen: 6000 },
    { id: 'friends', name: 'Forty Years Later', text: 'Finish the story of the Broken Knife', test: (s, g) => !!g.flags.reunion, yen: 12000 },
    { id: 'smith', name: 'My Own Mark', text: 'Forge your own knife', test: s => (s.forged || 0) >= 1, yen: 1500 },
    { id: 'smith2', name: 'Masterpiece', text: 'Forge a knife with a quality of 90% or more', test: s => (s.masterpiece || 0) >= 1, yen: 5000 }
  );
  D.long.push({ id: 'long-smith', name: 'Ten Under the Hammer', text: 'Forge ten knives', now: g => g.stats.forged || 0, goal: 10, yen: 8000 });
})();
