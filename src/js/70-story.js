/* The people, the words and the facts. The section is invented. The places, dates and events are real. */
const TRICKS = {
  quick: ['Quick', 'Runs faster than anyone in the company.'],
  steady: ['Steady', 'Can take one more hit than other men.'],
  nimble: ['Nimble', 'Cuts wire in half the time, and quietly.'],
  german: ['Speaks German', 'If a sentry spots him, he can call out in German once and be believed.'],
  strong: ['Strong', 'Carries a wounded man almost as fast as he runs.'],
  quiet: ['Quiet', 'Crawls faster, and sentries are slow to notice him.'],
  lucky: ['Lucky', 'The first bullet that should hit him misses.'],
  small: ['Small', 'A smaller target. Bullets miss him more often.'],
  sure: ['Sure-footed', 'Mud slows him down less.'],
  counts: ['Counts shells', 'You see where shells will land a little sooner.']
};
const MEN = {
  tom: { name: 'Tom Hollis', rank: 'Rifleman', age: 19, job: 'Footballer from Clapton', trick: 'quick', back: 'pitch', bg: ['#a9c3b6', '#6d8f6c'], kit: { hair: '#8a5a2e', skin: 'b' }, face: { sk: '#e9bb95', hair: '#9a6532', w: 15.2, jaw: 11.6, mouth: .9, eye: '#5d7a86', bh: .4 }, home: n => (n ? `Played four seasons for Clapton Orient. He bought ten tickets for his first match. ${n === 1 ? 'One seat' : numWord(n) + ' seats'} stayed empty.` : 'Played four seasons for Clapton Orient. He bought ten tickets for his first match, and the whole section came.') },
  penny: { name: 'Arthur Penny', rank: 'Corporal', age: 36, job: 'Regular soldier, 18 years in', trick: 'steady', back: 'palm', bg: ['#e8c98d', '#b9854c'], kit: { hair: '#5b4a3c', skin: 'c', stache: 1 }, face: { sk: '#cd9168', hair: '#5a4838', w: 16.4, jaw: 13.6, st: 'army', lines: 1, brow: .7, bw: 2.1, eye: '#3f4a3a', nose: 1.12, chin: .8 }, home: () => 'Left the Army in 1919 and grew roses in Deptford. His daughter Edie became a teacher.' },
  solly: { name: 'Solly Abrams', rank: 'Rifleman', age: 22, job: 'Tailor from Whitechapel', trick: 'nimble', back: 'brick', bg: ['#c98f73', '#8d5644'], kit: { hair: '#241b17', skin: 'a', scarf: '#5a6a86' }, face: { sk: '#dfae89', hair: '#231a17', w: 14.6, jaw: 10.6, curl: 1, bw: 2.1, eye: '#3a251a', nose: 1.08, mouth: .6, scarf: '#56677f' }, home: () => 'Took over the shop off Brick Lane. He sold trousers in every color but khaki.' },
  george: { name: 'George Whitcombe', rank: 'Rifleman', age: 31, job: 'Schoolmaster from Islington', trick: 'german', back: 'slate', bg: ['#b8a98a', '#7a6d55'], kit: { hair: '#6b5138', skin: 'b', specs: 1 }, face: { sk: '#e3b793', hair: '#6d5138', w: 14.4, jaw: 10.4, chin: 1.4, specs: 1, bh: .9, mouth: .3, eye: '#53687a', st: 'thin' }, home: () => 'Went back to his classroom in Islington. Boys kept asking what history was for. He showed them a diary.' },
  dai: { name: 'Dai Rees', rank: 'Rifleman', age: 27, job: 'Coal miner from the Rhondda', trick: 'strong', back: 'pit', bg: ['#9aa7ac', '#59666e'], kit: { hair: '#1f1b1a', skin: 'c' }, face: { sk: '#d2996f', hair: '#1f1a18', w: 17, jaw: 14.6, stub: 1, bw: 2.3, brow: .4, eye: '#33434a', nose: 1.18, mouth: .2 }, home: () => 'Went home to the Rhondda and refused to go below ground again. He drove a bus, and liked the view.' },
  will: { name: 'Will Tranter', rank: 'Rifleman', age: 29, job: 'Gamekeeper from Norfolk, he says', trick: 'quiet', back: 'wood', bg: ['#b9c094', '#6f7d4e'], kit: { hair: '#a7793f', skin: 'c', stache: 1 }, face: { sk: '#d49d74', hair: '#a97d44', w: 15, jaw: 11.8, st: 'thin', stub: 1, lines: 1, eo: .74, brow: .3, eye: '#5e6f4a', mouth: .4 }, home: () => 'Sat in a Norfolk wood all day, the way he said he would. He never picked up a gun again, not even for rabbits.' },
  fred: { name: 'Fred Cole', rank: 'Rifleman', age: 25, job: 'Music-hall comic', trick: 'lucky', back: 'stage', bg: ['#e9c36f', '#b8663b'], kit: { hair: '#33241a', skin: 'a' }, face: { sk: '#e2b08a', hair: '#33231a', w: 15.8, jaw: 12.4, mouth: 1.9, bh: 1.7, brow: -.5, eye: '#46321f', chin: .4 }, home: () => 'Back at the Hackney Empire by spring. He moved up the bill to second, above the dogs.' },
  jack: { name: 'Jack Reddy', rank: 'Rifleman', age: 19, ageNote: '19, it says here', job: 'Newspaper boy', trick: 'small', back: 'news', bg: ['#c9cdbd', '#8c917c'], kit: { hair: '#a8622c', skin: 'b' }, face: { sk: '#edc4a0', hair: '#b0682e', w: 13.8, jaw: 9.6, chin: -1.8, freck: 1, eo: 1.28, bh: .8, mouth: .7, nose: .82, eye: '#4f7a5c', bw: 1.3 }, home: () => 'Told people he was nineteen until he was seventy.' },
  joe: { name: 'Joe Clarke', rank: 'Rifleman', age: 26, job: "Ship's cook, born in Kingston, Jamaica", trick: 'sure', back: 'ship', bg: ['#9fc4c9', '#5e8c96'], kit: { hair: '#15100e', skin: 'd' }, face: { sk: '#7a4e35', dark: 1, hair: '#17110e', w: 15.6, jaw: 12.6, mouth: 1, nose: 1.22, eye: '#2a1a12', bw: 1.9, st: 'thin' }, draft: 1, home: () => 'Opened a café by the Royal Docks. The soup was famous.' },
  webb: { name: 'Ernest Webb', rank: 'Rifleman', age: 38, job: 'Bank clerk from Croydon', trick: 'counts', back: 'bank', bg: ['#cbbd9d', '#8d7d62'], kit: { hair: '#7d7468', skin: 'b', specs: 1 }, face: { sk: '#e6bfa0', hair: '#857a6c', w: 15.2, jaw: 11.2, specs: 1, lines: 1, mouth: -.3, bh: .6, brow: -.4, eye: '#5a6570', chin: -.4 }, draft: 1, home: () => 'Went back to the bank and counted money for twenty-two more years. He never once complained about it.' },
  pat: { name: 'Pat Doyle', rank: 'Rifleman', age: 23, job: 'Docker from Liverpool', trick: 'strong', back: 'dock', bg: ['#a5b7c4', '#60717d'], kit: { hair: '#7c3a1e', skin: 'b' }, face: { sk: '#e5b08d', hair: '#84401f', w: 16.6, jaw: 14, freck: 1, mouth: .8, brow: .3, eye: '#4c7386', nose: 1.1, stub: 1 }, draft: 1, home: () => 'Went back to the Liverpool docks and named his three sons after men from the section.' },
  alfie: { name: 'Alfie Stone', rank: 'Rifleman', age: 18, job: "Printer's apprentice, called up at 18", trick: 'quick', back: 'press', bg: ['#d3c7b4', '#94866f'], kit: { hair: '#4c3826', skin: 'b' }, face: { sk: '#ecc19c', hair: '#4e3927', w: 14.2, jaw: 10.2, chin: -.8, eo: 1.12, bh: .6, mouth: .1, eye: '#54493a', nose: .9, bw: 1.4 }, draft: 1, home: () => 'Became a printer. He was the last of them. He died in 1998, and somebody had to look up what a fire step was.' },
  bert: { name: 'Bert Lamb', rank: 'Rifleman', job: 'Greengrocer', npc: 1, kit: { hair: '#4a3524', skin: 'a', stache: 1 }, bg: ['#b7c2a0', '#75855b'], back: 'brick', face: { sk: '#dca985', hair: '#4a3524', w: 16.4, jaw: 13, st: 'army', mouth: .3 } },
  ashby: { name: 'Lieutenant Ashby', npc: 1, kit: { hair: '#c19a5c', skin: 'b' }, bg: ['#c4c9c4', '#8a948c'], back: 'bank', face: { sk: '#ecc3a0', hair: '#c7a063', w: 14, jaw: 10.4, mouth: 0, bh: .5, eye: '#5b7f95', bw: 1.3, chin: .2 } },
  mo: { name: 'The medical officer', npc: 1, kit: { hair: '#8b857c', skin: 'b' }, bg: ['#d8d3c2', '#a39c88'], back: 'brick', face: { sk: '#e0b392', hair: '#8b857c', w: 15, jaw: 11.6, st: 'army', specs: 1, lines: 1, mouth: -.2 } },
  otto: { name: 'Otto', npc: 1, hat: 'field', kit: { n: 'de', hair: '#6b4a2c', skin: 'b', stache: 1 }, bg: ['#c9d3d6', '#8f9fa3'], back: 'frost', face: { sk: '#e4b795', hair: '#7a5533', w: 16, jaw: 12.8, st: 'army', mouth: 1.2, bh: 1, grey: 1, eye: '#5a7684', scarf: '#7d7663' } }
};
const START = ['tom', 'penny', 'solly', 'george', 'dai', 'will', 'fred', 'jack'];
const DRAFTS = ['joe', 'webb', 'pat', 'alfie'];
const numWord = n => ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten'][n] || n;
const eraKit = id => ({ m14: { hat: 'cap', coat: 1 }, truce: { hat: 'cap', coat: 1 }, t14: { hat: 'cap', coat: 1 }, m15: { hat: 'cap' }, t15: { hat: 'cap' }, m16: { hat: 'brodie', pack: 1 }, dusk: { hat: 'brodie' }, t16: { hat: 'brodie' }, m17: { hat: 'brodie', box: 1 }, t17: { hat: 'brodie', box: 1 }, m18: { hat: 'brodie', box: 1 }, t18: { hat: 'brodie', box: 1, coat: 1 }, night: { hat: 'brodie', box: 1 } }[id] || { hat: 'cap' });
const eraHat = id => eraKit(id).hat;
function maxHp(id) { const m = MEN[id], s = Camp.s && Camp.s.men[id]; return Math.max(1, 3 + (m && m.trick === 'steady' ? 1 : 0) + LV().hp + (s && s.nerve <= 1 ? -1 : 0)); }

/* What they say when you sit down with them. The first talk shows you what each man is good at. 'you' is whoever you are walking as. */
const TALK = {
  tom: [[['tom', 'I signed for Clapton Orient in May. Reserve side. I got two matches.'], ['tom', 'Then it was August, and the recruiting sergeant said we’d be back for the second half of the season.'], ['you', 'Were you any good?'], ['tom', 'I was quick. Quick covers a lot of sins.']],
    [['tom', 'I brought my boots, you know. Football boots. They’re in my pack.'], ['you', 'They weigh two pounds. What for?'], ['tom', 'If I throw them away, that means something. So I carry them.']],
    [['tom', 'I can’t remember what a crowd sounds like. I try, and all I get is shellfire.'], ['you', 'It’ll come back.'], ['tom', 'First Saturday home I’m buying ten tickets. The whole section. You’re all coming.']]],
  penny: [[['penny', 'South Africa. India. Then Mons, in August 1914. I’ve been shot at on three continents.'], ['you', 'What’s the secret?'], ['penny', 'Breathe out. Frightened men hold their breath, and then they do something stupid.']],
    [['penny', 'Eleven of us came out from my old platoon. I’m what’s left.'], ['penny', 'So when I shout at you lot about your feet, it isn’t because I like feet.']],
    [['penny', 'My girl Edie was eight when I left. She writes better than I do now.'], ['you', 'What do you tell her?'], ['penny', 'That the food’s good. She knows I’m lying. She writes back that school’s good.']]],
  solly: [[['solly', 'My father has a shop off Brick Lane. Six days a week I cut trousers.'], ['solly', 'Give me a good pair of shears and I’ll cut anything. Wire is just cloth that hates you.']],
    [['solly', 'My mother sent a honey cake. It took eleven days to get here. It’s a brick.'], ['you', 'Are you going to eat it?'], ['solly', 'I’m going to share it. Every man gets a crumb. She’ll ask.']],
    [['solly', 'A rabbi came round. In uniform, with a tin hat. He wrote down my mother’s address himself.'], ['solly', 'He said, “I’ll write to her.” I said, “Write her good news.” He said, “That’s the only kind I’m looking for.”']]],
  george: [[['george', 'I taught German for nine years. Now I lie here at night and listen to Germans complain.'], ['you', 'What about?'], ['george', 'The mud. The food. Their sergeant. It’s word for word what we say.']],
    [['george', 'I had a class of thirty. I’ve seen four of their names in the paper this year.'], ['george', 'They always asked me what history was for. I used to have a good answer.']],
    [['george', 'I’m keeping a diary for the section. The weather, who did what.'], ['you', 'Who’ll want to read that?'], ['george', 'Some boy in a classroom who’d rather be outside. He’s the one I’m writing for.']]],
  dai: [[['dai', 'Down the pit at fourteen. Then this. I’ve spent my whole life in a hole.'], ['dai', 'The roof came down once and I carried my brother out. Half a mile, bent double. After that, any man’s light.']],
    [['dai', 'Put your ear on this wall. Hear that tapping?'], ['you', 'That’s water.'], ['dai', 'Let’s say it’s water, then.']],
    [['dai', 'They wanted me for the tunnellers. Six shillings a day. I said no.'], ['you', 'That’s good money.'], ['dai', 'I’ve had enough of being under things.']]],
  will: [[['will', 'I was a gamekeeper, in Norfolk.'], ['you', 'Penny says you were a poacher.'], ['will', 'It’s the same job. Different hours.'], ['will', 'Move when they’re not looking. Be a bush when they are. Rabbits, keepers, Germans, it’s all one.']],
    [['will', 'There’s a hare out there. In the wire, every morning. Nobody’s shot at her. Not us, not them.']],
    [['will', 'When I get home I’m going to sit in a wood that still has its leaves on.'], ['you', 'Hunting?'], ['will', 'No. Just sitting.']]],
  fred: [[['fred', 'I did comic songs at the Hackney Empire. Third on the bill, after the dogs.'], ['fred', 'See this cigarette case? See the dent? That dent was on its way to my heart.']],
    [['fred', 'What’s the difference between this stew and this mud?'], ['you', 'Go on.'], ['fred', 'No, I’m asking. I’ve got one in each hand and it’s dark.']],
    [['fred', 'You know why I keep joking? When I stop, I can hear it.'], ['you', 'Hear what?'], ['fred', 'That’s the thing. Nothing. It’s the quiet I can’t stand now.']]],
  jack: [[['jack', 'I’m nineteen.'], ['you', 'You’re not.'], ['jack', 'I’m nineteen on the form.'], ['jack', 'I sold papers outside Liverpool Street. You learn to get through a crowd without anyone noticing you.']],
    [['jack', 'Can you read this for me? It’s from my mum. Her writing’s bad. No. My reading’s bad.'], ['you', 'She says she’s proud. She says eat your dinner.'], ['jack', 'Read it again.']],
    [['jack', 'My mum’s written to the lieutenant. I saw the envelope.'], ['you', 'What does she say?'], ['jack', 'That I’m nineteen. She’d better. I told her to.']],
    [['jack', 'I was sixteen when I joined. I can say it now. I’m finally as old as I said I was.'], ['you', 'How does it feel?'], ['jack', 'Like I missed something. I don’t know what.']]],
  joe: [[['joe', 'Born in Kingston. Ship’s cook out of the Royal Docks for five years.'], ['you', 'You picked a bad time to come ashore. Look at this mud.'], ['joe', 'You want mud? Carry soup for forty across a wet deck in the Bay of Biscay. This is standing still.']],
    [['joe', 'The first recruiting office told me they didn’t need me. So did the second and the third.'], ['you', 'And the fourth?'], ['joe', 'By then they’d seen the Somme.']]],
  webb: [[['webb', 'I’m thirty-eight. I counted other people’s money for sixteen years. Now I count shells.'], ['you', 'Does it help?'], ['webb', 'Enormously. Most of them are for somebody else.']],
    [['webb', 'I didn’t volunteer, you know. I was fetched.'], ['webb', 'I’m told it feels just the same once you’re wet.']]],
  pat: [[['pat', 'Liverpool docks. I carried sugar. Two hundredweight a sack.'], ['pat', 'Sugar never says thank you, and it never asks for its mother. That’s the only difference.']],
    [['pat', 'My brother’s with the Irish lot, down the line. We passed on the road last week. He was going in and I was coming out.'], ['you', 'What did you say?'], ['pat', 'He said, “Is it bad?” I said, “It’s grand.”']]],
  alfie: [[['alfie', 'I got my call-up papers on my eighteenth birthday. Many happy returns.'], ['alfie', 'They gave us five months of running round a field in Kent. I was the only one who liked it.']],
    [['alfie', 'What was it like, before? In 1914?'], ['you', 'Shorter. We thought it’d be shorter.']]]
};
/* what is said round the brazier: whoever is there gets a line */
const BREW = [
  [['fred', 'Tea, gentlemen. It tastes of petrol because it came in a petrol can.'], ['dai', 'It tastes of Fred’s socks.'], ['fred', 'That’s the special.'], ['penny', 'Drink it. It’s hot. Hot’s the point.']],
  [['solly', 'Plum and apple jam again. Has anyone here ever seen a plum?'], ['will', 'There was one in 1914.'], ['tom', 'Who had it?'], ['penny', 'The general.']],
  [['george', 'I’ve worked it out. We sleep four hours, dig eight, and wait for the rest.'], ['jack', 'What are we waiting for?'], ['george', 'That’s the part I haven’t worked out.'], ['fred', 'Bacon. I’m waiting for bacon.']],
  [['fred', 'I dreamed I was at home, in a bath.'], ['joe', 'Look at your legs. You are in a bath.'], ['pat', 'There’s a rat washing its hair in the other end.'], ['webb', 'He has a point about the water. It is up two inches since breakfast.']],
  [['fred', 'What’s the first thing you’ll do?'], ['dai', 'Sleep in a bed with sides.'], ['solly', 'Eat at a table. With a cloth on it.'], ['alfie', 'Find out what everyone was singing about.'], ['tom', 'Run somewhere. Just because I want to.']]
];

/* ---------- the fact cards ---------- */
const CARDS = {
  nml: { t: 'No man’s land', art: 'field', bg: ['#8fa0a8', '#c9bd9c'], x: 'The ground between the two front lines. In some places it was more than 500 yards wide. In others, men could hear the enemy cough.' },
  star: { t: 'The flare', art: 'star', bg: ['#27323f', '#6b7c84'], x: 'Flares lit no man’s land like day. Soldiers were taught to freeze where they stood, because the eye catches movement first.' },
  tin: { t: 'The Christmas tin', art: 'tin', bg: ['#7e2a28', '#a94a38'], x: 'At Christmas 1914 the King’s daughter, Princess Mary, sent soldiers a brass box with tobacco or sweets, a card, and her picture.' },
  truce: { t: 'The Christmas Truce', art: 'truce', bg: ['#a9c0d0', '#f0dcb4'], x: 'On 24 and 25 December 1914, men along parts of the line stopped shooting, met the enemy, swapped gifts and buried their dead. It never happened on that scale again.' },
  ball: { t: 'Football, 1914', art: 'ball', bg: ['#9fb8c6', '#e4dcc4'], x: 'There was no famous match with a proper score. But some men remembered a kickabout, and one veteran said the ball came from the German side.' },
  mg: { t: 'The machine gun', art: 'mg', bg: ['#c79b6b', '#e2c793'], x: 'One German machine gun could fire about 500 bullets a minute. It did the work of dozens of men with rifles, and it hardly needed aiming.' },
  feet: { t: 'Trench foot', art: 'feet', bg: ['#9aa59a', '#c9c3a8'], x: 'Feet that stayed cold and wet for days swelled up, went numb and could rot. It put about 75,000 British soldiers out of action. Officers had to inspect toes.' },
  rat: { t: 'Rats', art: 'rat', bg: ['#8f7a58', '#c6ae7c'], x: 'Rats ate the rations, the candles and worse. Some units kept cats and terriers to hunt them.' },
  louse: { t: 'Lice', art: 'louse', bg: ['#b9b08a', '#d8cda4'], x: 'Soldiers called them “chats”. They lived in the seams of every shirt and spread trench fever, which put hundreds of thousands of soldiers out of action.' },
  gas: { t: 'Poison gas', art: 'gas', bg: ['#93a08c', '#d4c98c'], x: 'On 22 April 1915, near Ypres, the Germans opened more than 5,000 cylinders and let the wind carry about 160 tons of chlorine to the French lines. Soon both sides used gas.' },
  mask: { t: 'The first gas masks', art: 'mask', bg: ['#a8b2a0', '#d2cca6'], x: 'A wet cotton pad, tied over the mouth. When there was no water, men used urine. Later in the war, most had a proper mask with a filter.' },
  world: { t: 'A world war', art: 'world', bg: ['#c98f5c', '#e8cf98'], x: 'About 1.3 million men from India served in the war. Algerian and French soldiers were hit by the first gas attack at Ypres, and Canadians held the gap beside them.' },
  post: { t: 'The post', art: 'post', bg: ['#8d9a8a', '#c2bf9c'], x: 'At the busiest times, about 12 million letters a week went to the front. Officers read the letters going home and crossed out anything the enemy could use.' },
  boy: { t: 'Boy soldiers', art: 'boy', bg: ['#a9b9c4', '#d8cfae'], x: 'You had to be 19 to fight overseas. Perhaps 250,000 younger boys got in anyway. A recruiter told sixteen-year-old George Coppard to come back tomorrow and see if he was nineteen. So he did.' },
  orient: { t: 'The Footballers’ Battalion', art: 'orient', bg: ['#a4bd9a', '#d2cf9f'], x: 'In December 1914 a British battalion was raised for football players and fans. Clapton Orient, from east London, was the first English club to join up together.' },
  sniper: { t: 'Snipers', art: 'sniper', bg: ['#8fa1a8', '#c5bb98'], x: 'Snipers fired through small steel plates hidden in the sandbags. They were the reason nobody looked over the top, and the reason for periscopes.' },
  wire: { t: 'Barbed wire', art: 'wire', bg: ['#c08a63', '#e6cb98'], x: 'A week of shelling was supposed to cut the German wire at the Somme. In many places it didn’t. Men had to bunch up at the gaps, where the machine guns were aimed.' },
  dugout: { t: 'Deep dugouts', art: 'dugout', bg: ['#8fb0c4', '#d9dcc4'], x: 'Many Germans at the Somme waited out the week of shelling in dugouts as deep as 30 feet. When it stopped, they came up with their machine guns.' },
  somme: { t: '1 July 1916', art: 'somme', bg: ['#6f9cc0', '#dfe2c4'], x: 'The first day of the Somme cost the British Army 57,470 casualties. 19,240 of them were killed. It is still the worst single day in its history.' },
  bomb: { t: 'Out of bombs', art: 'bomb', bg: ['#a8a284', '#d2c79c'], x: 'Trenches were fought over with hand grenades. At Gommecourt, Londoners took the German trenches, then ran out. About 100 men tried to carry more across. Three came back.' },
  other: { t: 'The other truce', art: 'bearers', bg: ['#a5708a', '#efb27c'], x: 'When the fighting at Gommecourt died down, German stretcher-bearers came out for the wounded. So did the British. For about an hour, nobody fired.' },
  helmet: { t: 'The steel helmet', art: 'helmet', bg: ['#98a48c', '#cfc79c'], x: 'The British went to war in cloth caps. Steel helmets did not reach most of them until 1916.' },
  mud: { t: 'The mud of 1917', art: 'mud', bg: ['#6d7780', '#9a988c'], x: 'In August 1917, 127 millimetres of rain fell near Ypres, about double the usual amount, on ground the shells had already smashed. Men and mules drowned in shell holes.' },
  bearers: { t: 'Stretcher-bearers', art: 'bearers', bg: ['#87929a', '#c0b698'], x: 'On good ground, two men could carry a stretcher. In deep mud it could take eight.' },
  tank: { t: 'Tanks', art: 'tank', bg: ['#a7a48c', '#d2c69c'], x: 'The British first used tanks on the Somme, on 15 September 1916. They could cross trenches and flatten wire. In the mud of 1917, many simply sank.' },
  shock: { t: 'Shell shock', art: 'shock', bg: ['#5e6876', '#8e8c88'], x: 'Shaking. Silence. Nightmares. Going blind with nothing wrong with the eyes. Some officers called it cowardice. Today we call it trauma.' },
  dawn: { t: 'Shot at dawn', art: 'dawn', bg: ['#4b5670', '#e0a078'], x: 'The British Army shot 306 of its own men for desertion, cowardice and similar offences. All of them were pardoned in 2006.' },
  labour: { t: 'The Chinese Labour Corps', art: 'labour', bg: ['#a8b6a0', '#dccf9f'], x: 'About 140,000 men came from China to work for Britain and France on the Western Front. They dug trenches, unloaded ships and moved shells.' },
  women: { t: 'The shell factories', art: 'women', bg: ['#b9a37c', '#e0cf9c'], x: 'Hundreds of thousands of British women worked in weapons factories. The explosive turned some of their skin yellow. People called them canaries.' },
  chaplain: { t: 'The chaplain', art: 'chaplain', bg: ['#a7b0b4', '#d2c8a6'], x: 'The Reverend Michael Adler went to France in January 1915, the first Jewish chaplain to go to the front with the British Army. About 50,000 Jews served in the British forces.' },
  runner: { t: 'The runner', art: 'runner', bg: ['#8d8a5c', '#c4b27a'], x: 'In October 1918 about 550 New York soldiers were trapped in the Argonne forest. Private Abraham Krotoshinsky, a Jewish barber from the Bronx, got through the German lines and brought help.' },
  harlem: { t: 'The Harlem Hellfighters', art: 'harlem', bg: ['#a8895c', '#dcc08a'], x: 'The 369th Infantry, Black soldiers from New York, spent 191 days in the front lines. The U.S. Army had sent them to fight under the French.' },
  mons: { t: 'Full circle', art: 'mons', bg: ['#aab6bc', '#d8d2b8'], x: 'The British fought their first battle of the war at Mons, in August 1914, and lost the town. Canadian troops took it back on the war’s last morning.' },
  last: { t: 'The last morning', art: 'watch', bg: ['#9aa4a6', '#d0c8b0'], x: 'The Armistice was signed at about five in the morning on 11 November 1918. It began at eleven. More than 2,700 men died on that last day.' },
  bow: { t: 'The last gunner', art: 'bow', bg: ['#b9c0bf', '#e6dcbc'], x: 'Two minutes before eleven, a German machine-gunner facing the South Africans fired off a whole belt. Then he stood up, took off his helmet, bowed, and walked away.' }
};
