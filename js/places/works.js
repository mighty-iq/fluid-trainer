/* Does it work?: a crowd of little figures. Some got something, some did not; full figures ended one way, hollow ones the other. Which two rows tell whether it helped, and what do they say?
   item.data = { s: story, x: the thing that is asked about, arms: [[things this group got], …], dims: [{ id, after: true if it came later }] ways to cut the crowd,
                 cells: [[arm, kind, second kind, [how many ended 0, 1, 2, 3 = left early]], …], cnt: [ends that are counted], up: 1 if it is good to be counted, -1 if it is bad,
                 views: ['all', 'by', 'by2', 'end'], v0: the one it starts with, order: { all: [rows], by: [rows], by2: [rows] },
                 who: null | { n: name, k: kind, has: [things that one has already] }, alt: null | [cells, cells]: two whole tables that look like this one from here,
                 veil: null | 'curtain' (how long the rows are) | 'rest' (the rows of the second kind), left: true if some went away before the end, why, say,
                 ends: null | [endings that have a row in "By ending"] }
   rows     a0 = all of arm 0 · a0k1 = those of kind 1 · a0m1 = those of the second cut · e0 = all who ended like that
   answer = { p: [row, row] | null, say: 'helps' | 'harms' | 'same' | '?' }      p: null for "can't be known"
   work   = { v: view, p: [rows], say, won: true = the answer has been run and was right, told: true = it was shown }

   Which two rows can be compared: they differ in the thing asked about and in nothing else that the board shows. So: one got what the other got and this thing on top; in both there is the same share of every kind;
   if somebody is named, both rows are of that one's kind and have what that one has. If the cuts disagree and nobody is named, the two rows of all of them count.
   The two rows of "By ending" say the same as the two rows of all, only the other way round (a connection has one direction): they count as those. */
(function () {
  'use strict';
  const TR = globalThis.TR, D = it => it.data, f1 = n => +n.toFixed(1), seq = n => Array.from({ length: n }, (_, i) => i), sum = l => l.reduce((a, b) => a + b, 0), cap = s => s[0].toUpperCase() + s.slice(1);
  const VERDICTS = ['helps', 'harms', 'same', '?'];

  /* ---------- the words of the stories ---------- */
  /** What somebody gets: how it is called in a sentence. Its picture is in PIC. */
  const THING = {
    wax: 'the boot wax', socks: 'the lucky socks', shoes: 'the new shoes', train: 'the extra training', hat: 'the hat', scarf: 'the scarf', moat: 'the moat', wall: 'the wall', clip: 'the paper clip', wings: 'the bent wings', tail: 'the long tail', string: 'the long string',
    talk: 'the kind words', towel: 'the warm towel', sugar: 'the sugar', stand: 'the headstand', bell: 'the bell', whistle: 'the whistle', treat: 'the treat', app: 'the learning app', cover: 'the phone case', shirts: 'the new shirts', drink: 'the sleep drink', cream: 'the cream',
    spray: 'the cleaner', salt: 'the salt', pillow: 'the soft pillow', blanket: 'the blanket', lid: 'the lid', bar: 'the energy bar', warm: 'the warm-up', few: 'a little', lots: 'a lot'
  };
  /** "Mia … already." */
  const HAS = { shoes: 'has new shoes', train: 'does extra training', hat: 'has a hat', scarf: 'has a scarf', moat: 'has a moat', wall: 'has a wall', clip: 'has a paper clip', wings: 'has bent wings', tail: 'has a long tail', string: 'has a long string', talk: 'gets kind words', towel: 'has a warm towel', sugar: 'takes sugar', stand: 'does a headstand', bell: 'has a bell', whistle: 'knows the whistle', treat: 'gets a treat', pillow: 'has a soft pillow', blanket: 'has a blanket' };
  /** Three endings instead of two: better, the same, worse, and "not worse". */
  const THREE = { runners: ['got faster', 'ran the same', 'got slower', 'got no slower'], school: ['did better', 'did the same', 'did worse', 'did no worse'], cats: ['slept longer', 'slept the same', 'slept less', 'slept no less'], chains: ['ran better', 'ran the same', 'ran worse', 'ran no worse'], bread: ['rose higher', 'rose the same', 'fell flat', 'did not fall flat'] };
  /** The ways to cut a crowd. by: the button, n: the two kinds on the rows, were: "30 of these 40 …", who: "Ben …", it: what it could have been just as well. */
  const DIM = {
    rain: { by: 'By rain', it: 'the rain', n: ['heavy', 'light'], were: ['had heavy rain', 'had light rain'], who: ['walks in heavy rain', 'walks in light rain'] },
    season: { by: 'By last season', it: 'last season', n: ['strong', 'weak'], were: ['were strong last season', 'were weak last season'], who: ['was strong last season', 'was weak last season'] },
    age: { by: 'By age', it: 'the age', n: ['young', 'old'], were: ['are young', 'are old'], who: ['is young', 'is old'] },
    place: { by: 'By place', it: 'the place', n: ['sun', 'shade'], were: ['stand in the sun', 'stand in the shade'], who: ['stands in the sun', 'stands in the shade'] },
    sea: { by: 'By place', it: 'the place', n: ['near', 'far'], were: ['stand near the sea', 'stand far from the sea'], who: ['stands near the sea', 'stands far from the sea'] },
    paper: { by: 'By paper', it: 'the paper', n: ['thick', 'thin'], were: ['are thick paper', 'are thin paper'], who: ['is thick paper', 'is thin paper'] },
    wind: { by: 'By wind', it: 'the wind', n: ['strong', 'light'], were: ['flew in strong wind', 'flew in light wind'], who: ['flies in strong wind', 'flies in light wind'] },
    flour: { by: 'By flour', it: 'the flour', n: ['dark', 'white'], were: ['are dark bread', 'are white bread'], who: ['is dark bread', 'is white bread'] },
    size: { by: 'By size', it: 'the size', n: ['big', 'small'], were: ['are big', 'are small'], who: ['is big', 'is small'] },
    bite: { by: 'By bite', it: 'the bite', n: ['bad', 'light'], were: ['had bad bites', 'had light bites'], who: ['has a bad bite', 'has a light bite'] },
    time: { by: 'By time', it: 'the time of day', n: ['morning', 'evening'], were: ['ran in the morning', 'ran in the evening'], who: ['runs in the morning', 'runs in the evening'] },
    home: { by: 'By home', it: 'the home', n: ['indoors', 'outdoors'], were: ['live indoors', 'live outdoors'], who: ['lives indoors', 'lives outdoors'] },
    rust: { by: 'By rust', it: 'the rust', n: ['rusty', 'clean'], were: ['were rusty before', 'were clean before'], who: ['is rusty', 'is clean'] },
    test: { by: 'By first test', it: 'what they knew before', n: ['good', 'poor'], were: ['had a good first test', 'had a poor first test'], who: ['had a good first test', 'had a poor first test'] },
    sleep: { by: 'By sleep after', it: 'the sleep', n: ['good sleep', 'bad sleep'], were: ['slept well after it', 'slept badly after it'], who: ['slept well after it', 'slept badly after it'] },
    mood: { by: 'By mood after', it: 'the mood', n: ['cheerful', 'grumpy'], were: ['were cheerful after it', 'were grumpy after it'], who: ['was cheerful after it', 'was grumpy after it'] },
    /* the same two, but they were there before it: only the word on the button says so */
    sleep0: { by: 'By sleep before', it: 'the sleep', n: ['good sleep', 'bad sleep'], were: ['slept well before it', 'slept badly before it'], who: ['slept well before it', 'slept badly before it'], twin: true },
    mood0: { by: 'By mood before', it: 'the mood', n: ['cheerful', 'grumpy'], were: ['were cheerful before it', 'were grumpy before it'], who: ['was cheerful before it', 'was grumpy before it'], twin: true },
    town: { by: 'By town', it: 'the town', n: ['A', 'B', 'C', 'D', 'E', 'F'], were: [], who: [] }
  };
  /** fig: the figure, yes and no: how it ended ("3 in 4 stayed dry"), of: "Ben’s kite" where the one who is named isn't a person, dims: the cuts that make sense, with the kind that ends well more often, two: a second thing. */
  const STORY = {
    boots: { fig: 'boot', yes: 'stayed dry', no: 'got wet', x: ['wax'], of: 'boot', dims: [['rain', 1]] },
    socks: { fig: 'person', yes: 'won', no: 'lost', x: ['socks'], dims: [['age', 0]] },
    runners: { fig: 'person', yes: 'got faster', no: 'did not', x: ['shoes', 'train'], dims: [['age', 0], ['time', 0]] },
    race: { fig: 'person', yes: 'finished', no: 'gave up', x: ['bar'], dims: [['age', 0], ['time', 0]] },
    snow: { fig: 'snowman', yes: 'still stood', no: 'melted', x: ['hat', 'scarf'], of: 'snowman', dims: [['place', 1], ['size', 0]] },
    sand: { fig: 'castle', yes: 'stood the tide', no: 'fell', x: ['moat', 'wall'], of: 'castle', dims: [['sea', 1], ['size', 0]] },
    planes: { fig: 'plane', yes: 'flew far', no: 'crashed', x: ['clip', 'wings'], of: 'plane', dims: [['paper', 1], ['size', 0]] },
    kites: { fig: 'kite', yes: 'flew', no: 'fell', x: ['tail', 'string'], of: 'kite', dims: [['wind', 0], ['size', 1]] },
    bread: { fig: 'loaf', yes: 'rose', no: 'stayed flat', x: ['talk', 'towel'], of: 'bread', dims: [['flour', 1], ['size', 1]] },
    hiccups: { fig: 'person', yes: 'lost the hiccups', no: 'still had them', x: ['sugar', 'stand'], dims: [['age', 0]] },
    sheep: { fig: 'sheep', yes: 'came home', no: 'got lost', x: ['bell', 'whistle'], of: 'sheep', dims: [['age', 1], ['size', 0]] },
    dogs: { fig: 'dog', yes: 'came back', no: 'ran off', x: ['treat', 'whistle'], of: 'dog', dims: [['age', 1], ['size', 1]] },
    cats: { fig: 'cat', yes: 'slept all night', no: 'did not', x: ['pillow', 'blanket'], of: 'cat', dims: [['age', 1], ['home', 1]] },
    phones: { fig: 'phone', yes: 'stayed whole', no: 'cracked', x: ['cover'], of: 'phone', dims: [['size', 1]] },
    eggs: { fig: 'egg', yes: 'stayed whole', no: 'cracked', x: ['salt'], of: 'egg', dims: [['size', 1]] },
    school: { fig: 'person', yes: 'passed', no: 'failed', x: ['app'], dims: [['test', 0], ['age', 1]] },
    teams: { fig: 'person', yes: 'won', no: 'lost', x: ['shirts'], of: 'team', dims: [['season', 0]] },
    night: { fig: 'person', yes: 'slept well', no: 'lay awake', x: ['drink'], dims: [['age', 0]] },
    pain: { fig: 'person', yes: 'had no pain', no: 'had pain', x: ['warm'], dims: [['time', 1], ['age', 0]] },
    bites: { fig: 'person', yes: 'healed', no: 'still itched', x: ['cream'], dims: [['bite', 1], ['age', 0]] },
    chains: { fig: 'wheel', yes: 'ran better', no: 'ran worse', x: ['spray'], of: 'bike', dims: [['rust', 1]] },
    corn: { fig: 'corn', yes: 'popped', no: 'stayed hard', x: ['lid'], of: 'corn', dims: [] }
  };

  /* ---------- pictures ---------- */
  const F = 'class="works-f"', T = 'class="works-t"', K = 'class="works-k"';
  /** What somebody gets, 24 × 24. */
  const PIC = {
    wax: `<path ${F} d="M4 9.500v7c0 2 3.600 3.500 8 3.500s8-1.500 8-3.500v-7"/><ellipse ${F} cx="12" cy="9.500" rx="8" ry="3.400"/><path ${T} d="M4 13.500c0 2 3.600 3.500 8 3.500s8-1.500 8-3.500"/><path ${F} d="M10 9.500 16.500 2l3 2.500L13.500 10Z"/>`,
    socks: `<path ${F} d="M8 2.500h7.500V12c0 1 .5 1.700 1.300 2.300l1.900 1.400c2.900 2.100.9 6-2.600 5.500-2.600-.4-6.300-2.700-7.700-4.700C7.500 15.300 8 14.200 8 13Z"/><path ${T} d="M8 6h7.500M11.700 9l.8 1.500 1.700.2-1.200 1.200.3 1.700-1.600-.8-1.500.8.200-1.700-1.200-1.200 1.700-.2Z"/>`,
    shoes: `<path ${F} d="M2.500 8.500c2 1.500 4 1.300 5.500-.5l5 5c1.500 1.300 3.500 1.800 6 2 2 .2 2.700 1.500 2.500 3.500h-19Z"/><path ${T} d="M2.500 16h19M9.500 11.500 11 10M11.500 13.500 13 12"/>`,
    train: `<path ${T} d="M6.500 12h11"/><rect ${F} x="3.700" y="7" width="3.600" height="10" rx="1.300"/><rect ${F} x="16.700" y="7" width="3.600" height="10" rx="1.300"/><path ${T} d="M1.700 10v4M22.300 10v4"/>`,
    hat: `<path ${F} d="M7 4.500h10V15H7Z"/><path ${K} d="M7 11h10v4H7Z"/><path ${F} d="M2.500 15h19v3.500h-19Z"/>`,
    scarf: `<path ${F} d="M4 6.500c5 3 11 3 16 0l1 4c-5.500 3.300-12.500 3.300-18 0Z"/><path ${F} d="M13.500 12.500l4.500-.7 1.500 9h-4.500Z"/><path ${T} d="M15 17.500l4-.4M8.500 8.300l-.5 4"/>`,
    moat: `<path ${F} d="M8 13V6h2v1.500h1.200V6h1.600v1.500H14V6h2v7Z"/><path ${T} d="M2.500 16c1.600-1.700 3.200-1.700 4.800 0s3.200 1.700 4.700 0 3.200-1.700 4.800 0 3.200 1.700 4.700 0M2.500 20c1.600-1.700 3.200-1.700 4.800 0s3.200 1.700 4.700 0 3.200-1.700 4.800 0 3.200 1.700 4.700 0"/>`,
    wall: `<path ${F} d="M3 6.500h18v12H3Z"/><path ${T} d="M3 10.500h18M3 14.500h18M9 6.500v4M15.500 6.500v4M6 10.500v4M12.500 10.500v4M18.500 10.500v4M9 14.500v4M15.500 14.500v4"/>`,
    clip: `<path ${T} d="M15.500 7.500v8.700a3.500 3.500 0 0 1-7 0V6.300a2.400 2.400 0 0 1 4.800 0v9.200a1.200 1.200 0 0 1-2.400 0V8"/>`,
    wings: `<path ${F} d="M12 9 3 5.500l2 9 7 4.500 7-4.500 2-9Z"/><path ${T} d="M12 9v10M3 5.500l1-2.500M21 5.500l-1-2.500"/>`,
    tail: `<path ${F} d="M8 2.500 12.500 7 8 11.500 3.500 7Z"/><path ${T} d="M8 11.500c0 4 5 2 6 5s4 1 5 4.500"/><path ${K} d="m12 14.500 3.500-1-.5 3.500ZM16.500 18.500l3.500-1.500v4Z"/>`,
    string: `<path ${T} d="M7 5.500h10M7 18.500h10M9 5.500v13M15 5.500v13"/><path ${F} d="M8 8h8v8H8Z"/><path ${T} d="M8 10h8M8 12h8M8 14h8M16 15c3 0 3 3 5.500 3.500"/>`,
    talk: `<path ${F} d="M3 5.500c0-1.400 1-2.300 2.300-2.300h13.400c1.300 0 2.300.9 2.300 2.300v8c0 1.400-1 2.300-2.300 2.300H11l-5 4.700v-4.700h-.7C4 15.800 3 14.900 3 13.500Z"/><path ${K} d="M12 12.800 8.700 9.700C7.400 8.300 9.300 6 12 8c2.700-2 4.600.3 3.300 1.700Z"/>`,
    towel: `<path ${F} d="M4 5h16v11.500H4Z"/><path ${T} d="M4 8.500h16M4 11h16M6 16.500V20M9 16.500V20M12 16.500V20M15 16.500V20M18 16.500V20"/>`,
    sugar: `<path ${F} d="M12 3.500 20 7.500v9L12 20.500 4 16.500v-9Z"/><path ${T} d="M4 7.500l8 4 8-4M12 11.500v9M7 12.500h.1M9 15h.1M15.500 13.500h.1M17.500 11.500h.1"/>`,
    stand: `<circle ${F} cx="12" cy="18.500" r="2.800"/><path ${T} d="M12 15.500V9M12 9 8.500 2.500M12 9l3.500-6.500M6 21l3-6.500h6l3 6.500"/>`,
    bell: `<circle ${K} cx="12" cy="19.300" r="2"/><path ${F} d="M12 3.500c4 0 6 3 6 6.800 0 3.900.9 5.400 2.800 7.200H3.200C5.100 15.700 6 14.200 6 10.300c0-3.800 2-6.800 6-6.800Z"/><path ${T} d="M12 1.500v2"/>`,
    whistle: `<path ${F} d="M2.500 8H14v3.500a5.700 5.700 0 1 1-6.500 2L2.500 12.500Z"/><circle ${K} cx="12" cy="15" r="1.800"/><path ${T} d="M17.500 6.500 20 4M19 9.500l3-1M14.500 5V2"/>`,
    treat: `<path ${F} d="M7 9.500c-3-1.500-1.500-5.500 1.200-4.300C10 3 13 5.500 10.700 8l5.600 5.600c2.500-2.300 5 .7 2.800 2.500 1.200 2.700-2.800 4.200-4.300 1.200L9 11.500Z"/>`,
    app: `<rect ${F} x="6" y="2" width="12" height="20" rx="2.500"/><path ${T} d="m9 11.500 2.300 2.300 4-4.600M10.500 19h3"/>`,
    cover: `<rect ${K} x="4.500" y="1.500" width="15" height="21" rx="4"/><rect ${F} x="7.500" y="4.500" width="9" height="15" rx="1.200"/>`,
    shirts: `<path ${F} d="M8 3.500 2.500 7l2.300 4.300L7 10.200V20.500h10V10.200l2.200 1.100L21.500 7 16 3.500c-.8 1.700-2.200 2.500-4 2.500s-3.200-.8-4-2.500Z"/><path ${T} d="M12 10v6.500"/>`,
    drink: `<path ${T} d="M16.500 10H18a2.800 2.800 0 0 1 0 5.600h-1.500"/><path ${F} d="M4 8h12.500v8.500a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4Z"/><path ${T} d="M8 5.500c-1-1.200 1-1.800 0-3M12.500 5.500c-1-1.200 1-1.800 0-3"/>`,
    cream: `<path ${F} d="M5.500 3h13L16.500 16h-9Z"/><path ${K} d="M8.500 16h7v4.500h-7Z"/><path ${T} d="M5.500 3h13M9 7.500h6"/>`,
    spray: `<path ${F} d="M7 9.500h9V21.500H7Z"/><path ${F} d="M9 5.500h5v4H9Z"/><path ${T} d="M14 6.500h3M19 4.500l2.500-1M19.200 6.500h2.800M19 8.500l2.500 1M7 14h9"/>`,
    salt: `<path ${F} d="M8 8h8l2 13H6Z"/><path ${F} d="M8 8c0-6 8-6 8 0Z"/><path ${T} d="M10.700 5.600h.1M13.200 5.600h.1M12 4.300h.1M7.200 13.500h9.600"/>`,
    pillow: `<path ${F} d="M3.500 6c5.500 1.500 11.500 1.500 17 0-1.300 4-1.300 8 0 12-5.500-1.500-11.500-1.500-17 0 1.300-4 1.300-8 0-12Z"/><path ${T} d="M7 10c1 .5 1 3.500 0 4"/>`,
    blanket: `<path ${F} d="M3 6h14.500c2 0 3.500 1.500 3.500 3.500V18H6.500V9.500C6.500 7.500 5 6 3 6Z"/><path ${T} d="M10.500 6v12M14.500 6v12M6.500 12H21M6.500 15H21"/>`,
    lid: `<path ${F} d="M3 16C3 6 21 6 21 16Z"/><circle ${K} cx="12" cy="6" r="2"/><path ${T} d="M1.500 18.500h21"/>`,
    bar: `<path ${F} d="M3 13.500 13.500 3l7.500 7.500L10.500 21Z"/><path ${T} d="M6.500 10l7.500 7.500M10 6.500l7.500 7.500"/>`,
    warm: `<circle ${F} cx="12" cy="4" r="2.400"/><path ${T} d="M12 6.500V14M12 14l-4.500 7M12 14l4.500 7M12 9 5 6M12 9l7-3M4 12c-1.500-1.500-1.500-3 0-4.500M20 12c1.500-1.500 1.500-3 0-4.500"/>`,
    few: `<circle ${F} cx="12" cy="13" r="8"/><path ${T} d="M12 13V8.500M12 13l2.500 1.500M12 2.500v2.500M9.500 2.500h5"/>`,
    lots: `<circle ${F} cx="8.500" cy="14" r="6"/><circle ${F} cx="16.500" cy="10" r="6"/><path ${T} d="M16.500 10V6.500M16.500 10l2 1.200M8.500 14v-3.500M8.500 14l2 1.200"/>`
  };
  /* The figures, 12 × 16. y: ended well, n: did not. Whether one is full or hollow is drawn on top of that. b: what lies in the other colour. */
  const b = 'class="works-b"', l = 'class="works-l"';
  const FIG = {
    person: { y: `<path ${l} d="M3.700 8.300 1.400 4.300M8.300 8.300l2.300-4"/><circle cx="6" cy="3.100" r="2.300"/><path d="M6 6.300c2 0 3 1.100 3 2.900V15H3V9.200c0-1.800 1-2.900 3-2.900Z"/>`, n: `<path ${l} d="M3.700 8.300 1.900 12.200M8.300 8.300l1.800 3.900"/><circle cx="6" cy="3.100" r="2.300"/><path d="M6 6.300c2 0 3 1.100 3 2.900V15H3V9.200c0-1.800 1-2.900 3-2.900Z"/>` },
    boot: { y: '<path d="M2.700 1.800h4.500v7l3 1.500c1 .5 1.300 1.300 1.300 2.500V15H2.700Z"/>', n: `<path d="M1.700 1.800h4.500v7l3 1.500c1 .5 1.300 1.300 1.300 2.500V15H1.700Z"/><path ${l} d="M10 2.500c1.500 2 1.500 3.300 0 3.300s-1.500-1.300 0-3.300Z"/>` },
    snowman: { y: `<circle cx="6" cy="4" r="2.700"/><circle cx="6" cy="10.800" r="4.200"/><path ${b} d="M5 3.600v.1M7 3.600v.1M6 9.500v.1M6 12v.1"/>`, n: `<path d="M.8 14.800c-.3-2.300 1.500-3 3.200-3.100.5-1.700 3.500-1.700 4 0 1.700.1 3.500.8 3.200 3.100Z"/><path ${b} d="M5.200 12.900v.1M7 12.900v.1"/>` },
    castle: { y: `<path d="M1 15V4.300h2.200v1.700h1.700V4.300h2.200v1.700h1.700V4.300H11V15Z"/><path ${b} d="M6 15v-3.300"/>`, n: '<path d="M.7 15c.4-3.400 2.200-4.500 3.900-4.800 1.200-1.500 3.200-1.200 3.800.5 1.700.4 2.600 1.900 2.900 4.300Z"/>' },
    plane: { y: `<path d="M.7 8.700 11.300 3 8.200 13.400 5.500 9.700Z"/><path ${b} d="M5.500 9.700 11.300 3"/>`, n: `<path d="M2.700 2 10 4.200 5.700 15 5.200 8.200Z"/><path ${b} d="M5.200 8.200 5.700 15"/>` },
    kite: { y: `<path ${l} d="M6 10.500c2 1.300-2 2.700 0 4.700"/><path d="M6 .9 10.500 5.700 6 10.700 1.500 5.700Z"/><path ${b} d="M6 .9v9.800M1.500 5.700h9"/>`, n: `<path ${l} d="M1.300 12.800C.3 10.500 2.700 9.500 1.700 7"/><path d="M1.300 12.800 6 8.700l5.200 2.700L6.700 15Z"/><path ${b} d="M1.300 12.800l9.900-1.400M6 8.700 6.700 15"/>` },
    loaf: { y: `<path d="M1.300 15C.2 12.500.2 10.200 1.300 8.300 1.500 5.300 3.500 3.700 6 3.700s4.500 1.600 4.700 4.600c1.100 1.900 1.100 4.200 0 6.700Z"/><path ${b} d="M3.400 8.600 5 6.600M5.700 9 7.300 6.700M8 9.300l1.200-1.900M3 12.300h6"/>`, n: `<path d="M1 15v-2.200c0-1.700 2-2.500 5-2.500s5 .8 5 2.500V15Z"/>` },
    sheep: { y: `<path ${l} d="M4 12v3M8 12v3"/><path d="M2.700 12.300C.9 12.100.5 9.700 2 9 1.600 6.700 4 5.700 5.200 6.900 6.300 5.200 8.700 5.900 8.700 7.600c2-.2 2.900 1.900 1.700 3.300.3 1.200-.7 1.800-1.900 1.400Z"/><path ${b} d="M9.500 9.200v.1"/>`, n: `<path ${l} d="M4 12v3M8 12v3"/><path d="M2.700 12.300C.9 12.100.5 9.700 2 9 1.600 6.700 4 5.700 5.200 6.900 6.300 5.200 8.700 5.900 8.700 7.600c2-.2 2.900 1.900 1.700 3.300.3 1.200-.7 1.800-1.900 1.400Z"/><path ${b} d="M9.500 9.200v.1"/>` },
    dog: { y: `<path ${l} d="M9.200 7.600 11.200 4"/><path d="M.9 6.400 2.700 5.300 3 3 4.700 4.700 5.300 7.200H9.300V15H7.500V11.700H5V15H3.200V9.300L2.600 8.300H1.200Z"/>`, n: `<path ${l} d="M9.300 7.800 10.900 11.300"/><path d="M.9 6.400 2.700 5.300 3 3 4.700 4.700 5.300 7.200H9.300V15H7.500V11.700H5V15H3.200V9.300L2.600 8.300H1.200Z"/>` },
    cat: { y: `<path d="M1.900 3 4.200 5.300c1.100-.4 2.500-.4 3.600 0L10.100 3c.9 2.600 1 5 .6 7-.5 2.400-2.400 4-4.700 4s-4.200-1.600-4.700-4c-.4-2-.3-4.400.6-7Z"/><path ${b} d="M3.300 9c.5.700 1.200.7 1.700 0M7 9c.5.700 1.200.7 1.700 0"/>`, n: `<path d="M1.900 3 4.200 5.300c1.100-.4 2.500-.4 3.600 0L10.100 3c.9 2.600 1 5 .6 7-.5 2.400-2.400 4-4.700 4s-4.200-1.600-4.700-4c-.4-2-.3-4.400.6-7Z"/><path ${b} d="M4.200 8.700v.1M7.800 8.700v.1M5.200 11.500h1.600"/>` },
    phone: { y: `<rect x="2.300" y="1.300" width="7.400" height="13.600" rx="1.500"/><path ${b} d="M5 12.800h2"/>`, n: `<rect x="2.300" y="1.300" width="7.400" height="13.600" rx="1.500"/><path ${b} d="M5.500 1.800 4.200 5.300 7.500 7.500 4.700 10l2.500 4.300"/>` },
    egg: { y: '<path d="M6 1.700c2.700 0 4.600 4.300 4.600 7.600 0 3.300-2 5.500-4.600 5.500S1.400 12.600 1.400 9.300C1.400 6 3.300 1.700 6 1.700Z"/>', n: `<path d="M6 1.700c2.700 0 4.600 4.300 4.600 7.600 0 3.300-2 5.500-4.600 5.500S1.400 12.600 1.400 9.300C1.400 6 3.300 1.700 6 1.700Z"/><path ${b} d="M1.600 8.700 3.800 10.500 6 7.800l2.200 2.700 2.200-1.800"/>` },
    wheel: { y: `<circle cx="6" cy="8.500" r="4.800"/><path ${b} d="M6 5.700v5.600M3.200 8.500h5.600"/>`, n: `<circle cx="6" cy="8.500" r="4.800"/><path ${b} d="M4.200 6.700l3.600 3.600M7.800 6.700l-3.600 3.600"/>` },
    corn: { y: '<path d="M4 14C1.700 14.300.4 11.500 2 10 .3 8.300 1.700 5.700 3.800 6.200 4 3.500 7.700 3.200 8.300 5.600c2.300-.3 3.500 2.200 2.100 3.900 1.500 1.700.2 4.400-2 4-.8 1.700-3.400 2-4.400.5Z"/>', n: '<path d="M6 7c2 1.300 3.200 3.400 3.200 5 0 1.900-1.300 3-3.200 3s-3.200-1.100-3.200-3C2.800 10.400 4 8.300 6 7Z"/>' }
  };
  const pic = (id, cls, size) => `<svg viewBox="0 0 24 24" class="works-pic ${cls || ''}"${size ? ` width="${f1(size)}" height="${f1(size)}"` : ''} aria-hidden="true">${PIC[id]}</svg>`;
  /** The ending in words. Ending 0 is drawn full: the good one, or the bad one where up is -1. */
  const word = (d, e) => { const S = STORY[d.s]; return d.mid ? THREE[d.s][e] : (d.up > 0) === (e === 0) ? S.yes : S.no; };
  /** What is counted, in words: "3 in 4 stayed dry". */
  const did = d => d.mid ? THREE[d.s][d.cnt.length > 1 ? 3 : 0] : word(d, 0);
  const fill = (d, e) => e === 3 ? 'gone' : d.mid ? ['on', 'mid', 'off'][e] : e === 0 ? 'on' : 'off';
  const shape = (d, e) => FIG[STORY[d.s].fig][(d.mid ? e < 2 : (d.up > 0) === (e === 0)) || e === 3 ? 'y' : 'n'];
  const figure = (d, e, cls, size) => `<svg viewBox="0 0 12 16" class="works-one ${cls || ''}" width="${size}" height="${f1(size * 4 / 3)}" aria-hidden="true"><g class="works-${fill(d, e)}">${shape(d, e)}</g></svg>`;

  /* ---------- the crowd ---------- */
  const table = (d, alt) => alt === undefined || alt === null ? d.cells : d.alt[alt];
  const crowds = new WeakMap();      // by table: a table is never changed, a new one is made
  /** Everybody, one entry each. The key stays the same when the crowd is cut another way, so the figures walk. */
  function folk(d, alt) {
    const t = table(d, alt); let l = crowds.get(t); if (l) return l.all; l = { all: [], rows: {} }; for (const [a, k, m, n] of t) n.forEach((c, e) => { for (let j = 0; j < c; j++) l.all.push({ a, k, m, e, key: `${a}${k}${m}${e}_${j}` }); }); crowds.set(t, l); return l.all;
  }
  const viewOf = id => id[0] === 'e' ? 'end' : id.includes('k') ? 'by' : id.includes('m') ? 'by2' : 'all';
  const read = id => { const g = c => { const m = new RegExp(c + '(\\d)').exec(id); return m ? +m[1] : null; }; return { a: g('a'), k: g('k'), m: g('m'), e: g('e') }; };
  /** Who stands in this row. */
  const crew = (d, id, alt) => { const all = folk(d, alt), l = crowds.get(table(d, alt)).rows; if (!l[id]) { const r = read(id), c = ['a', 'k', 'm', 'e'].filter(x => r[x] !== null); l[id] = all.filter(p => c.every(x => p[x] === r[x])); } return l[id]; };
  /** The rows of a view, from top to bottom. alt: in one of the two tables that look like this one, where nothing is missing. */
  const rowsOf = (d, v, alt) => { const full = alt !== undefined && alt !== null; return v === 'end' ? (d.ends && !full ? d.ends : d.mid ? [0, 1, 2] : [0, 1]).map(e => 'e' + e) : full && d.order.alt && v === 'all' ? d.order.alt : d.order[v]; };
  /** Does this row lie behind the curtain? */
  const hidden = (d, id) => d.veil === 'rest' && read(id).k === d.who.k;
  /** n: how many, e: by ending, on: those that are counted, gone: those who left before the end. */
  const count = (d, id, alt) => { const l = crew(d, id, alt), e = [0, 0, 0, 0]; for (const p of l) e[p.e]++; return { n: l.length, e, on: sum(d.cnt.map(x => e[x])), gone: e[3] }; };

  /* ---------- which rows can be compared, and what they say ---------- */
  const has = (d, a, x) => d.arms[a].includes(x), rest = (d, a) => d.arms[a].filter(x => x !== d.x).sort().join();
  const cuts = d => ['k', 'm'].map((c, i) => ({ c, i, dim: d.dims[i] })).filter(x => x.dim && !x.dim.after);
  /** The same share of every kind in both rows? */
  const evenOn = (d, A, B, c) => { const [x, y] = [A, B].map(id => crew(d, id)); return [...new Set(x.concat(y).map(p => p[c]))].every(z => x.filter(p => p[c] === z).length * y.length === y.filter(p => p[c] === z).length * x.length); };
  /** What two rows say: helps, harms, same; null if those who left could turn it round. */
  function says(d, A, B, alt) {
    const [w, o] = has(d, read(A).a, d.x) ? [A, B] : [B, A], a = count(d, w, alt), c = count(d, o, alt); if (!a.n || !c.n) return null;
    if (a.gone || c.gone) return a.on * c.n > (c.on + c.gone) * a.n ? d.up > 0 ? 'helps' : 'harms' : (a.on + a.gone) * c.n < c.on * a.n ? d.up > 0 ? 'harms' : 'helps' : null;
    const z = a.on * c.n - c.on * a.n; return z === 0 ? 'same' : (z > 0) === (d.up > 0) ? 'helps' : 'harms';
  }
  /** Why two rows can't be compared: a word for the reason, or null if they can. */
  function unfair(d, A, B) {
    if (viewOf(A) === 'end') return d.arms.length === 2 && !d.who && !d.alt && !d.mid ? unfair(d, 'a0', 'a1') : 'ending';
    const a = read(A), c = read(B), W = d.who;
    if (a.a === c.a || has(d, a.a, d.x) === has(d, c.a, d.x)) return 'notIt'; if (rest(d, a.a) !== rest(d, c.a)) return 'two'; if (a.k !== c.k || a.m !== c.m) return 'kinds';
    if (W && W.has && rest(d, a.a) !== W.has.slice().sort().join()) return 'hasNot';
    if (W && W.k !== undefined) { if (a.k === null) return 'person'; if (a.k !== W.k) return 'others'; }
    if (a.k !== null && d.dims[0].after || a.m !== null && d.dims[1].after) return 'after';
    return cuts(d).some(x => !evenOn(d, A, B, x.c)) ? 'mixed' : null;
  }
  const pairs = l => l.flatMap((a, i) => l.slice(i + 1).map(c => [a, c]));
  /* ---------- could it be chance? ---------- */
  const LF = [0]; for (let i = 1; i < 400; i++) LF.push(LF[i - 1] + Math.log(i));
  const ways = (n, k) => LF[n] - LF[k] - LF[n - k], odds = new Map();
  /** How likely tables at least as uneven as these are if it does nothing: the exact test, like rows only against like rows. l: [[good with it, all with it, good without it, all without it], …] */
  function chance(l) {
    const id = l.map(q => q.join()).join(';'); if (odds.has(id)) return odds.get(id); let all = new Map([[0, 1]]), seen_ = 0;
    for (const [a, n, b, m] of l) { const t = a + b, next = new Map(); seen_ += a; for (let x = Math.max(0, t - m); x <= Math.min(n, t); x++) { const p = Math.exp(ways(n, x) + ways(m, t - x) - ways(n + m, t)); for (const [y, q] of all) next.set(x + y, (next.get(x + y) || 0) + p * q); } all = next; }
    const own = all.get(seen_) * (1 + 1e-7); let sum_ = 0; for (const p of all.values()) if (p <= own) sum_ += p; odds.set(id, sum_); return sum_;
  }
  const AT_MOST = 0.05, TEN = 10;
  /** A verdict that nobody can put down to chance: ten figures in every row that counts, and "helps" and "harms" only where chance would hardly ever do it.
      Rows of the same view are taken together; alone: the stored pair has to be clear by itself, too. Whoever left counts against the verdict. */
  function sure(d, S, stored, alone) {
    if (S.say === '?') return true; const fair = S.fair.filter(p => viewOf(p[0]) !== 'end').map(p => has(d, read(p[0]).a, d.x) ? p : [p[1], p[0]]), views = {}; if (!fair.length) return false;
    for (const p of fair) { const [w, o] = p.map(id => count(d, id)); if (w.n < TEN || o.n < TEN) return false; const more = w.on * o.n > o.on * w.n; (views[viewOf(p[0])] = views[viewOf(p[0])] || []).push([w.on + (more ? 0 : w.gone), w.n, o.on + (more ? o.gone : 0), o.n]); }
    if (S.say === 'same') return true; if (Object.values(views).some(l => chance(l) > AT_MOST)) return false; if (!alone) return true;
    const p = plain(stored), [w, o] = (has(d, read(p[0]).a, d.x) ? p : [p[1], p[0]]).map(id => count(d, id)), more = w.on * o.n > o.on * w.n; return chance([[w.on + (more ? 0 : w.gone), w.n, o.on + (more ? o.gone : 0), o.n]]) <= AT_MOST;
  }
  const known = new WeakMap();
  /** The answer, worked out from the board: { say, fair: [[row, row], …] }. say is null if the board has no answer. */
  function solve(d) {
    if (known.has(d)) return known.get(d); let out = { say: '?', fair: [] };
    if (!d.alt) {
      const all = ['all', 'by', 'by2'].filter(v => d.order[v] && (d.views.includes(v) || v === 'all')).flatMap(v => pairs(rowsOf(d, v))).filter(([a, c]) => !unfair(d, a, c)).map(p => ({ p, say: says(d, p[0], p[1]) })).filter(x => x.say);
      let fair = all; if (new Set(all.map(x => x.say)).size > 1) fair = d.who ? [] : all.filter(x => viewOf(x.p[0]) === 'all');      // the kinds disagree and nobody is named: all of them count
      if (fair.length) out = { say: fair[0].say, fair: fair.map(x => x.p) }; else if (all.length) out = { say: null, fair: [] };
      if (fair.some(x => viewOf(x.p[0]) === 'all') && d.views.includes('end') && !unfair(d, 'e0', 'e1')) out.fair.push(['e0', 'e1']);
    }
    known.set(d, out); return out;
  }
  const key = p => p ? p.slice().sort().join('-') : '';
  const isFair = (d, p) => !!p && solve(d).fair.some(q => key(q) === key(p));
  const judge = (it, a) => { const d = D(it), s = solve(d); return { right: !!a.say && a.say === s.say && (a.say === '?' || isFair(d, a.p)) }; };

  /* ---------- sentences ---------- */
  const gcd = (a, c) => c ? gcd(c, a % c) : a;
  const nice = c => c.n / (gcd(c.on, c.n) || 1) <= 10;
  /** "3 in 4", "half", "all", or "22 of 50" where no small numbers say it. */
  const part = (c, raw) => { const g = gcd(c.on, c.n) || 1; return c.gone ? `${c.on} to ${c.on + c.gone} of ${c.n}` : raw || c.n / g > 10 ? `${c.on} of ${c.n}` : !c.on ? 'none' : c.on === c.n ? 'all' : c.n / g === 2 ? 'half' : `${c.on / g} in ${c.n / g}`; };
  /** Two shares in one way of speaking. */
  const parts = (x, y) => { const raw = x.n === y.n && !(nice(x) && nice(y)); return [part(x, raw), part(y, raw)]; };
  /** "3 in 4 stayed dry with it, 1 in 4 without." */
  function told(d, A, B, alt) {
    const [w, o] = has(d, read(A).a, d.x) ? [A, B] : [B, A], a = count(d, w, alt), c = count(d, o, alt), [p, q] = parts(a, c);
    if (a.on * c.n === c.on * a.n && !a.gone && !c.gone && p !== q) return `${cap(p)} ${did(d)} with it, ${q} without: equal shares.`;
    return a.on * c.n === c.on * a.n && !a.gone && !c.gone ? `${cap(p)} ${did(d)}, with it and without.` : `${cap(p)} ${did(d)} with it, ${q} without.`;
  }
  const PLURAL = new Set(['shoes', 'socks', 'wings', 'shirts', 'talk']), it_ = d => THING[d.x], kind = (d, i, k) => DIM[d.dims[i].id].n[k], were = (d, i, k) => DIM[d.dims[i].id].were[k];
  const named = d => { const S = STORY[d.s], W = d.who; return S.of && !d.mid ? `${W.n}’s ${S.of}` : S.of ? `${W.n}’s ${S.of}` : W.n; };
  /** "Ben is old." · "Ada’s snowman has a scarf already." */
  const about = d => { const W = d.who; return `${named(d)} ${W.has ? W.has.length ? W.has.map(x => HAS[x]).join(' and ') + ' already' : 'has nothing yet' : DIM[d.dims[0].id].who[W.k]}.`; };
  /** Why these two rows can't tell. */
  const REASON = {
    ending: d => `These rows differ in how it ended, not in ${it_(d)}.`,
    notIt: (d, p) => `${has(d, read(p[0]).a, d.x) ? 'Both' : 'Neither'} of these rows had ${it_(d)}.`,
    two: (d, p) => { const [x, y] = p.map(id => d.arms[read(id).a]), t = x.concat(y).find(z => z !== d.x && x.includes(z) !== y.includes(z)); return t === 'few' ? 'One of these rows had a little. The question is about a lot.' : `These rows differ in ${THING[t]}, too.`; },
    kinds: (d, p) => { const c = read(p[0]).m !== null ? 1 : 0, [x, y] = p.map(id => read(id)[c ? 'm' : 'k']), W = DIM[d.dims[c].id]; return d.dims[c].id === 'town' ? `One row is from town ${W.n[x]}, the other from town ${W.n[y]}.` : `One row ${W.who[x]}, the other ${W.who[y]}.`; },
    hasNot: d => { const W = d.who; return W.has.length ? `These rows are without ${THING[W.has[0]]}. ${named(d)} has ${PLURAL.has(W.has[0]) ? 'them' : 'it'} already.` : `These rows had ${THING[d.arms.flat().find(x => x !== d.x)]}, and ${named(d)} has nothing yet.`; },
    person: d => `${about(d)} These rows mix ${kind(d, 0, 0)} and ${kind(d, 0, 1)}.`,
    others: (d, p) => `${about(d)} These rows ${were(d, 0, read(p[0]).k)}.`,
    after: d => `${cap(DIM[d.dims[0].id].it)} came after it. It may be part of what it did.`,
    towns: () => 'Other towns say something else. All of them together count.'
  };
  /** Who sits in which row: "30 of these 40 flew in strong wind, 10 of those 40." */
  const makeup = (d, p, c, i) => { const [x, y] = p.map(id => crew(d, id)), z = x.filter(q => q[c] === 0).length * 2 >= x.length ? 0 : 1, [m, n] = [x, y].map(l => l.filter(q => q[c] === z).length); return m === x.length ? n ? `All ${m} of these ${were(d, i, z)}, ${n} of those ${y.length}.` : `All of these ${were(d, i, z)}, none of those.` : `${m} of these ${x.length} ${were(d, i, z)}, ${n} of those ${y.length}.`; };

  /** How to read the two bars. */
  function border(d, p, alt) {
    const [w, o] = has(d, read(p[0]).a, d.x) ? p : [p[1], p[0]], a = count(d, w, alt), c = count(d, o, alt), z = a.on * c.n - c.on * a.n; if (a.gone || c.gone) return 'The ones that left, counted both ways.';
    return z === 0 ? 'The two borders meet.' : `With it, the border lies further ${z > 0 ? 'right' : 'left'}.`;
  }

  /* ---------- the film: what happens after Check ---------- */
  const WHAT = { row: 'And without it?', curtain: 'What is behind the curtain?', ends: 'And all the others?', left: 'And the ones that left early?' };
  /** The two rows of "By ending" stand for the two rows of all. */
  const plain = p => p[0][0] === 'e' ? ['a0', 'a1'] : p;
  /** The verdict stands right below the picture: what it says needn't stand below the crowd as well. A question before it stays. */
  const once = (l, say) => { const n = l.length - 1, z = l[n], q = n && /\?$/.test(l[n - 1].cap) ? l[n - 1].cap : ''; if (z.cap && say.includes(z.cap)) l[n] = Object.assign({}, z, { cap: q }); return l; };
  /** What an answer sets going: { end, say, l: scenes }. A scene: { v, alt, mark, off: the others go pale, tint: 'k' | 'm', caps: how many of each kind, open, bars: [row, row], lab: the shares are written on them, cap, ok, t } */
  function film(it, a) {
    const d = D(it), S = solve(d), right = judge(it, a).right, l = [], add = (sc, text, ok) => l.push(Object.assign(sc, { cap: text || '', ok: ok !== false, t: l.length })), done = say => ({ end: right ? 'right' : 'breaks', say, l: once(l, say) });
    const bars = (p, ok, alt, tone) => { add({ v: viewOf(p[0]), bars: p, alt }, 'Both rows, made equally long.'); add({ v: viewOf(p[0]), bars: p, alt, lab: tone || (ok ? 'ok' : 'bad') }, border(d, p, alt), ok); };
    if (d.alt) {      // something is missing: what could it be?
      add({ v: d.v0 }, WHAT[d.veil]);
      if (right) { d.alt.forEach((_, i) => { if (i) add({ v: d.v0 }, 'But it could be another way.'); add({ v: d.v0, alt: i, open: true }, i ? 'Perhaps like this instead …' : 'Perhaps like this …'); bars(['a0', 'a1'], true, i, 'eq'); }); return done(d.say); }
      const i = d.alt.findIndex((_, k) => says(d, 'a0', 'a1', k) !== a.say), say = says(d, 'a0', 'a1', i); add({ v: d.v0, alt: i, open: true }, 'It could be like this.'); bars(['a0', 'a1'], false, i); return done(`It could be like this, and then it ${say === 'same' ? 'makes no difference' : say}.`);
    }
    if (a.say === '?') {
      if (right) {
        const W = d.who; if (W && W.k !== undefined) add({ v: 'by', mark: rowsOf(d, 'by').filter(id => read(id).k === W.k), off: true }, 'Only one row is of that kind.'); else if (W) add({ v: 'all', mark: rowsOf(d, 'all').filter(id => rest(d, read(id).a) === W.has.join()), off: true }, 'Only one row has that already.');
        else if (d.arms.some(a => a.length > 1)) add({ v: 'all', mark: rowsOf(d, 'all') }, 'One row got two things, the other none.'); else { add({ v: 'all' }, 'Who is in these two rows?'); add({ v: 'all', tint: 'k', caps: true }, makeup(d, d.order.all, 'k', 0)); }
        return done(d.say);
      }
      const p = plain(S.fair[0]); add({ v: viewOf(p[0]) }, ''); add({ v: viewOf(p[0]), mark: p, off: true }, `Only ${it_(d)} ${PLURAL.has(d.x) ? 'are' : 'is'} different here.`, false); return done(`${isTown(d) ? 'Both rows had every town. They' : d.dims[0] && d.dims[0].after ? `${cap(DIM[d.dims[0].id].it)} came after it. These rows` : 'These two rows'} can tell: chance is left out here.`);
    }
    const p = a.p, v = p && viewOf(p[0]), why = p && unfair(d, p[0], p[1]); if (!p) { add({ v: d.v0 }, '', false); return done('No two rows say that.'); }
    if (!isFair(d, p)) {
      const q = why === 'ending' ? p : plain(p), u = viewOf(q[0]); add({ v, mark: p, off: true }, ''); if (q !== p) add({ v: u, mark: q, off: true }, 'The same crowd, by what they got.');
      if (why === 'mixed') { const x = cuts(d).find(z => !evenOn(d, q[0], q[1], z.c)), at = rowsOf(d, u), s = makeup(d, q.slice().sort((y, z) => at.indexOf(y) - at.indexOf(z)), x.c, x.i);      // "these" are the upper ones
        add({ v: u, mark: q, off: true, tint: x.c }, 'Who is in these two rows?'); add({ v: u, mark: q, off: true, tint: x.c, caps: true }, s, false); return done(s); }
      const s = REASON[why || 'towns'](d, q); add({ v: u, mark: q, off: true, tint: why === 'person' ? 'k' : null, caps: why === 'person' }, s, false); return done(s);
    }
    const q = plain(p); add({ v, mark: p, off: true, open: true }, hidden(d, p[0]) ? 'Up goes the curtain.' : ''); if (q !== p) add({ v: 'all', mark: q }, 'The same crowd, by what they got.');
    bars(q, right); return done(told(d, q[0], q[1]));
  }

  /* ---------- how big everything is ---------- */
  let seen = { w: 336, h: 288 };      // run() gets no box: it draws as big as the plate did
  const scale = () => TR.ui && TR.ui.fs || 1, GAP = 9, SPACE = 4, isTown = d => !!d.dims[0] && d.dims[0].id === 'town';
  /** The clusters a row is made of: by what they got in "By ending", by kind where the kinds are pointed out. */
  function clusters(d, v, id, alt, tint) {
    const l = crew(d, id, alt), c = v === 'end' ? 'a' : tint; if (!c) return [l]; const order = v === 'end' ? d.order.alt || d.order.all : null, zs = order ? order.map(x => read(x).a) : [...new Set(l.map(p => p[c]))].sort(); return zs.map(z => l.filter(p => p[c] === z)).filter(x => x.length);
  }
  /** Every view has to fit with figures of one size, so that nobody grows or shrinks on the way. */
  function measure(d, box) {
    const fs = scale(), W = Math.min(box.w, 560), small = box.h < 330 * fs, top = Math.round((small ? 20 : 26) * Math.min(fs, 1.2)), who = d.who ? Math.round((small ? 27 : 36) * Math.min(fs, 1.25)) : 0, long = W < 300 || !small && d.dims.length > 0, foot = Math.round((long ? 30 : 19) * Math.min(fs, 1.25)), lw = Math.round((W < 300 ? 52 : 60) * Math.min(fs, 1.12)), cw = Math.round((W < 300 ? 36 : 42) * Math.min(fs, 1.15)), town = isTown(d);
    const views = ['all', 'by', 'by2', 'end'].filter(v => d.views.includes(v) || v === d.v0 || (v === 'all' && d.order.all)), alts = [null].concat(d.alt ? [0, 1] : []), two = v => town && v === 'by', R = v => two(v) ? 6 : Math.max(...alts.map(x => rowsOf(d, v, x).length)), area = v => two(v) ? (W - 8) / 2 - 62 * Math.min(fs, 1.1) : W - lw - cw - 14;
    const wide = {}; for (const v of views) wide[v] = alts.flatMap(x => rowsOf(d, v, x).flatMap(id => [null].concat(v === 'end' ? [] : cuts(d).map(q => q.c)).map(t => clusters(d, v, id, x, t).map(c => c.length)))).filter(x => x.length);
    const least = v => two(v) ? 37 : 40, avail = Math.max(box.h - top - who - foot, Math.max(...views.map(v => R(v) * (least(v) + SPACE) - SPACE))); let M = null;
    for (let s = box.h > 420 ? 32 : 24; s >= 4; s -= 0.5) {
      const px = s * 1.13, py = s * 4 / 3 + 1.6, lines = {}, need = {}; let ok = true;
      for (const v of views) { let n = 1; while (n < 9 && wide[v].some(c => sum(c.map(x => Math.ceil(x / n) * px)) + (c.length - 1) * GAP > area(v))) n++; lines[v] = n; need[v] = n * py + (two(v) ? 6 : 8 + (v === 'end' || cuts(d).length ? 12 : 0)); if (n > 8 || R(v) * (need[v] + SPACE) - SPACE > avail) { ok = false; break; } }
      if (ok) { M = { s, px, py, lines, need }; break; }
    }
    if (!M) { M = { s: 4, px: 4.5, py: 6.9, lines: {}, need: {} }; for (const v of views) { M.lines[v] = 4; M.need[v] = 38; } }
    const H = Math.round(Math.min(avail, Math.max(...views.map(v => R(v) * (Math.max(M.need[v] * 1.15 + 4, 44) + SPACE) - SPACE), box.h > 420 ? 220 : 150)));
    return Object.assign(M, { W, H, top, who, foot, long, lw, cw, fs, two, small });
  }

  /* ---------- drawing a scene ---------- */
  const HUE = { k: ['c1', 'c2', 'c1', 'c2', 'c1', 'c2'], m: ['c3', 'c4'] };
  /** What stands on the left of a row: what they got, and which kind they are. */
  function label(d, id, L) {
    const r = read(id), size = L.small ? 21 : 26; if (r.e !== null) return `<span class="works-lab">${figure(d, r.e, '', L.small ? 14 : 18)}<em>${word(d, r.e)}</em></span>`;
    const things = d.arms[r.a], z = things.length > 1 ? size * 0.95 : size, one = d.arms.length < 3 && d.arms.every(a => a.length < 2), pics = things.length ? things.map(t => pic(t, '', z)).join('') : one ? pic(d.x, 'works-not', z) : '<i class="works-nil"></i>', c = r.k !== null ? 'k' : r.m !== null ? 'm' : null;
    if (c === 'k' && isTown(d)) return `<span class="works-lab">${pics}</span>`; const says = c ? kind(d, c === 'k' ? 0 : 1, r[c]) : one ? things.length ? 'with' : 'without' : things.length ? things[0] === 'few' || things[0] === 'lots' ? THING[things[0]] : '' : 'nothing';
    return `<span class="works-lab"><span class="works-pics">${pics}</span>${says ? `<em${c && !both(d) ? ` class="works-${HUE[c][r[c]]}"` : ''}>${says}</em>` : ''}</span>`;
  }
  const got = (d, a) => d.arms[a].length ? 'with ' + d.arms[a].map(x => THING[x]).join(' and ') : d.arms.length < 3 && d.arms.every(x => x.length < 2) ? 'without ' + it_(d) : 'with nothing';
  /** A row in words: what is there to be seen, never what it means. */
  function aria(d, id, alt, veil) {
    const r = read(id), c = count(d, id, alt); let what = r.e !== null ? word(d, r.e) : got(d, r.a) + (r.k !== null ? ', ' + kind(d, 0, r.k) : '') + (r.m !== null ? ', ' + kind(d, 1, r.m) : ''); if (veil && hidden(d, id)) return what + ': behind a curtain';
    if (r.e !== null) return `${what}: ${c.n}, ${crew(d, id, alt).filter(p => has(d, p.a, d.x)).length} of them with ${it_(d)}`; if (d.veil === 'curtain' && !alt && !d.told) return `${what}: ${c.on} ${word(d, 0)}, a curtain hides how many did not`;
    if (both(d) && (r.k !== null || r.m !== null)) { const q = r.k !== null ? 'm' : 'k', l = crew(d, id, alt); what += ` (${[0, 1].map(z => `${l.filter(p => p[q] === z).length} ${kind(d, q === 'm' ? 1 : 0, z)}`).join(', ')})`; }
    return `${what}: ${d.mid ? c.e.slice(0, 3).map((n, e) => `${n} ${word(d, e)}`).join(', ') : `${c.on} of ${c.n - c.gone} ${did(d)}`}${c.gone ? `, ${c.gone} left early` : ''}`;
  }
  /** A curtain with folds that hangs over a part of a row. */
  function curtain(id, x, y, w, h) {
    const n = Math.max(2, Math.round(w / 15)), s = w / n; let p = `M${f1(x)} ${f1(y + 4)}V${f1(y + h - 4)}`; for (let i = 0; i < n; i++) p += `q${f1(s / 4)} 5 ${f1(s / 2)} 0t${f1(s / 2)} 0`;
    return `<g data-k="cur${id}"><path class="works-cloth" d="${p}V${f1(y + 4)}Z"/><path class="works-fold" d="${seq(n).map(i => `M${f1(x + (i + 0.5) * s)} ${f1(y + 7)}V${f1(y + h - 3)}`).join('')}"/><path class="works-rod" d="M${f1(x - 2)} ${f1(y + 3)}h${f1(w + 4)}"/></g>`;
  }
  /** Two ways to cut it: then the colours always tell the other one, so that everybody sees who else sits in a row. */
  const both = d => d.dims.length > 1 && !d.dims.some(x => x.after), tone = (d, v) => v === 'by' ? isTown(d) ? null : both(d) ? 'm' : 'k' : v === 'by2' ? both(d) ? 'k' : 'm' : null;
  /** The inside of the crowd for a scene. live: the rows can be tapped. */
  function crowd(d, sc, L, live) {
    if (sc.bars) return bars(d, sc, L);
    const v = sc.v, ids = rowsOf(d, v, sc.alt), two = L.two(v), n = two ? 6 : ids.length, rh = (L.H - (n - 1) * SPACE) / n, lines = L.lines[v] || 3, mark = sc.mark || [], rows = [], figs = [], more = [];
    ids.forEach((id, i) => {
      const col = two ? Math.floor(i / 2) % 2 : 0, w = two ? (L.W - 8) / 2 : L.W, x = col * (w + 8), y = (two ? Math.floor(i / 4) * 2 + i % 2 : i) * (rh + SPACE), lw = two ? Math.round(40 * Math.min(L.fs, 1.1)) : L.lw, on = mark.includes(id), off = sc.off && !on, veil = hidden(d, id) && !sc.open, c = count(d, id, sc.alt), shut = d.veil === 'curtain' && !sc.open && !sc.bars && v === d.v0;
      const num = veil || shut && !d.told ? `<b>${veil ? '?' : c.on}</b>` : v === 'end' ? `<b>${c.n}</b>` : two ? `<b>${c.on}</b>` : d.mid ? [0, 1, 2].map(e => `<u>${c.e[e]}${figure(d, e, '', 8)}</u>`).join('') : `<b>${c.on}</b><i>of ${c.n - c.gone}</i>`;
      rows.push(`<div class="works-row${on ? ' works-mine' + (sc.wrong ? ' works-off' : '') : ''}${off ? ' works-dim' : ''}${two ? ' works-half' : ''}" ${live ? `data-do="${id}" aria-pressed="${on}" ` : ''}data-at="${id}" aria-label="${TR.esc(aria(d, id, sc.alt, veil))}" style="left:${f1(x)}px;top:${f1(y)}px;width:${f1(w)}px;height:${f1(rh)}px;--lw:${lw}px">${two && i % 2 === 0 ? `<b class="works-town" style="height:${f1(2 * rh + SPACE)}px"><span>${kind(d, 0, read(id).k)}</span></b>` : ''}${label(d, id, L)}<span class="works-count">${num}</span></div>`);
      if (veil) { more.push(curtain(id, x + lw + 2, y + 4, w - lw - L.cw - 8, rh - 9)); return; }
      const cl = clusters(d, v, id, sc.alt, sc.caps ? sc.tint : null), head = v === 'end' || sc.caps ? 12 : 0, y0 = y + (rh - lines * L.py + 1.6 + head) / 2, cols = g => Math.ceil(g.length / lines) * L.px, words = g => sc.caps ? `${g.length} ${kind(d, sc.tint === 'm' ? 1 : 0, g[0][sc.tint])}`.length * 6.4 : 0; let x0 = x + lw + 4;
      const roomy = cl.reduce((t, g) => t + Math.max(cols(g), words(g)) + GAP, -GAP) <= w - lw - L.cw - 6, wide = g => roomy ? Math.max(cols(g), words(g)) : cols(g); let end = 0;      // two short labels need more room than a few small figures; without it the second one moves on
      for (const g of cl) {
        const by = sc.tint || tone(d, v), list = g.slice().sort((p, q) => p.e - q.e || p.k - q.k || p.m - q.m);
        list.forEach((p, j) => { if (shut && p.e) return; const q = by ? HUE[by][p[by]] : null; figs.push(`<g data-k="${p.key}" transform="translate(${f1(x0 + Math.floor(j / lines) * L.px)} ${f1(y0 + (j % lines) * L.py)}) scale(${(L.s / 12).toFixed(3)})" class="works-${fill(d, p.e)}${q ? ' works-' + q : ''}${off ? ' works-away' : ''}">${shape(d, p.e)}${both(d) && by && p[by] ? '<path class="works-l" d="M2 16.300h8"/>' : ''}</g>`); });
        if (v === 'end') { const a = g[0].a, t = d.arms[a]; more.push(`<g class="works-tag" transform="translate(${f1(x0)} ${f1(y0 - 13)})">${(t.length ? t : [d.x]).map((z, i) => `<svg x="${i * 12}" width="11" height="11" viewBox="0 0 24 24" class="works-pic${t.length ? '' : ' works-not'}">${PIC[z]}</svg>`).join('')}<text x="${(t.length || 1) * 12 + 2}" y="9.500">${g.length}</text></g>`); }
        else if (sc.caps) { const c = sc.tint === 'm' ? 1 : 0, z = g[0][sc.tint], tx = Math.max(x0, end + 6); end = tx + words(g); more.push(`<text class="works-tagt works-${HUE[sc.tint][z]}" x="${f1(tx)}" y="${f1(y0 - 3.500)}">${g.length} ${kind(d, c, z)}</text>`); }
        x0 += wide(g) + GAP;
      }
      if (shut) { const k = Math.ceil(c.on / lines) * L.px, a = x + lw + 6 + k; more.push(curtain(id, a, y + 4, x + w - L.cw - 6 - a, rh - 9)); }
    });
    return `${rows.join('')}<svg class="works-figs" width="${L.W}" height="${L.H}" viewBox="0 0 ${L.W} ${L.H}" aria-hidden="true">${figs.join('')}${more.join('')}</svg>`;
  }
  /** Two rows as bars of the same length: every figure is one brick, the border is the share. */
  function bars(d, sc, L) {
    const x0 = L.lw + 6, w = L.W - x0 - L.cw - 8, h = TR.clamp(L.H * 0.22, 26, 84), gap = TR.clamp(L.H * 0.17, 28, 72), Y = [L.H / 2 - gap / 2 - h, L.H / 2 + gap / 2], c = sc.bars.map(id => count(d, id, sc.alt)), names = parts(c[0], c[1]), out = [], top = [], rows = [];
    sc.bars.forEach((id, i) => {
      const l = crew(d, id, sc.alt).slice().sort((p, q) => ((p.e === 3 ? 0.5 : p.e) - (q.e === 3 ? 0.5 : q.e)) || p.k - q.k || p.m - q.m), bw = w / l.length, y = Y[i];
      l.forEach((p, j) => out.push(`<rect data-k="${p.key}" x="${f1(x0 + j * bw)}" y="${f1(y)}" width="${f1(Math.max(1.5, bw - (bw > 5 ? 1.2 : 0.7)))}" height="${f1(h)}" rx="${bw > 6 ? 1.6 : 0.8}" class="works-brick works-${fill(d, p.e)}"/>`));
      if (sc.lab) { const xs = [c[i].on, c[i].on + c[i].gone].map(q => x0 + q / c[i].n * w); for (const x of new Set(xs)) top.push(`<path class="works-edge works-${sc.lab}" d="M${f1(x)} ${f1(y - 5)}v${f1(h + 10)}"/>`); const m = (xs[0] + xs[1]) / 2, half = names[i].length * 4.2; top.push(`<text class="works-share" x="${f1(TR.clamp(m, x0 + half - 4, x0 + w - half + 4))}" y="${f1(i ? y + h + 19 : y - 9)}" text-anchor="middle">${names[i]}</text>`); }
      rows.push(`<div class="works-row works-flat" data-at="${id}" aria-label="${TR.esc(aria(d, id, sc.alt))}" style="left:0;top:${f1(y - 6)}px;width:${L.W}px;height:${f1(h + 12)}px;--lw:${L.lw}px">${label(d, id, L)}<span class="works-count">${d.mid ? [0, 1, 2].map(e => `<u>${c[i].e[e]}${figure(d, e, '', 8)}</u>`).join('') : `<b>${c[i].on}</b><i>of ${c[i].n}</i>`}</span></div>`);
    });
    if (sc.lab && !c[0].gone && !c[1].gone) { const [xa, xb] = c.map(q => x0 + q.on / q.n * w), ya = Y[0] + h + 6, yb = Y[1] - 6, ym = (ya + yb) / 2; top.push(`<path class="works-gap works-${sc.lab}" d="M${f1(xa)} ${f1(ya)}V${f1(ym)}H${f1(xb)}V${f1(yb)}"/>`); }
    return `${rows.join('')}<svg class="works-figs" width="${L.W}" height="${L.H}" viewBox="0 0 ${L.W} ${L.H}" aria-hidden="true">${out.join('')}${top.join('')}</svg>`;
  }

  /* ---------- the plate ---------- */
  /** What the buttons did, in one line: it is always the same crowd. */
  const caption = (d, v) => { if (d.note) return d.note; if (d.views.length < 2) return d.veil || d.left ? '' : 'Apart from that they were all alike.'; const n = folk(d).length; return v === 'all' ? `All ${n}, by what they got.` : v === 'end' ? `The same ${n}, by how it ended.` : `The same ${n}, ${DIM[d.dims[v === 'by' ? 0 : 1].id].by.replace(/^By/, 'by').replace(/ (after|before)$/, ' $1 it')}.`; };
  /** What the colours say, where they say something the rows don't. */
  const colours = (d, v) => { const c = both(d) && tone(d, v); if (!c) return ''; const i = c === 'm' ? 1 : 0; return ` <span class="works-hues">${[0, 1].map(z => `<b class="works-${HUE[c][z]}">${kind(d, i, z)}</b>`).join('')}</span>`; };
  /** What the work looks like. Rows that nobody had to choose aren't marked. */
  const scene = (it, w) => { if (!w.won) return { v: w.v, mark: given(D(it)) ? [] : w.p, wrong: (w.off || []).includes('rows'), cap: caption(D(it), w.v) }; const l = film(it, value(it, w)).l; if (w.told) once(l, D(it).why); return l[l.length - 1]; };
  const legend = (d, L) => (d.mid ? [0, 1, 2] : [0, 1]).map(e => `<span>${figure(d, e, '', L.small ? 11 : 14)}${word(d, e)}</span>`).join('') + (d.left ? `<span>${figure(d, 3, '', L.small ? 11 : 14)}left early</span>` : '');
  /** The line below the crowd. Where there is room for one line only, a long one gets smaller letters. */
  const below = (d, sc, L) => { const t = sc.cap || '', full = 13 * Math.min(L.fs, 1.2), px = L.long ? full : (L.W - 6) / (t.length * 0.53 || 1); return `<span${px < full ? ` style="font-size:${f1(Math.max(10.5, px))}px"` : ''}>${TR.esc(t)}${sc.bars || sc.tint ? '' : colours(d, sc.v)}</span>`; };
  function plate(it, w, box) {
    const d = D(it), L = measure(d, box), sc = scene(it, w), W = d.who; seen = { w: box.w, h: box.h };
    return `<div class="works${L.small ? ' works-small' : ''}" style="width:${L.W}px;height:${L.top + L.who + L.H + L.foot}px"><div class="works-key" data-at="key" style="height:${L.top}px">${legend(d, L)}</div>${W ? `<div class="works-who" data-at="who" style="height:${L.who - 5}px;font-size:${f1(TR.clamp((L.W - 58) / (about(d).length * 0.56), 10.5, (L.small ? 13 : 14) * Math.min(L.fs, 1.15)))}px">${figure(d, 0, W.k !== undefined ? 'works-' + HUE.k[W.k] : '', L.small ? 13 : 17)}<b>${TR.esc(about(d))}</b></div>` : ''}<div class="works-crowd" data-at="crowd" style="height:${L.H}px">${crowd(d, sc, L, !w.won && !given(d))}</div><p class="works-cap" data-at="cap" style="height:${L.foot}px">${below(d, sc, L)}</p></div>`;
  }

  /* ---------- the lower part ---------- */
  const SAY = [['helps', 'helps', 'Helps', 'M12 20V5M5.500 11.500 12 5l6.500 6.500'], ['harms', 'harms', 'Harms', 'M12 4v15M5.500 12.500 12 19l6.500-6.500'], ['same', 'same', 'No difference', 'M5 9.500h14M5 14.500h14'], ['?', 'unk', 'Can’t be known', 'M8.500 9c0-4.500 7-4.500 7 0 0 2.500-3.500 2.700-3.500 5.500M12 18.800v.1']];
  const cutName = (d, v) => v === 'all' ? 'All' : v === 'end' ? 'By ending' : DIM[d.dims[v === 'by' ? 0 : 1].id].by;
  function tools(it, w) {
    const d = D(it), many = d.views.length > 1;
    return (many ? `<div class="works-cuts" style="--n:${d.views.length}">${d.views.map(v => `<button class="key${w.v === v ? ' works-now' : ''}" data-do="v${v}" data-at="v${v}" aria-pressed="${w.v === v}">${cutName(d, v)}</button>`).join('')}</div>` : '')
      + `<div class="works-says">${SAY.map(([s, id, name, path]) => `<button class="key${w.say === s ? ' on' + ((w.off || []).includes('say') ? ' works-off' : '') : ''}" data-do="${id}" aria-pressed="${w.say === s}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg><span>${name}</span></button>`).join('')}</div>`;
  }

  /* ---------- taps ---------- */
  /** The board has one or two rows and nothing else: they are marked from the start, only the verdict is asked. */
  const given = d => d.views.length < 2 && rowsOf(d, d.v0).length < 3;
  /** A tap changes one half of the answer; if that half was marked as wrong after a miss, the mark goes. */
  const again = (w, o, half) => { const n = Object.assign({}, w, o); if (n.off) { n.off = n.off.filter(x => x !== half); if (!n.off.length) delete n.off; } return n; };
  const start = it => { const d = D(it); return { v: d.v0, p: given(d) ? rowsOf(d, d.v0).slice() : [], say: null }; };
  function tap(it, w, id) {
    const d = D(it), S = SAY.find(x => x[1] === id); if (w.won) return w; if (S) return S[0] === w.say ? w : again(w, { say: S[0] }, 'say');
    if (id[0] === 'v' && d.views.includes(id.slice(1))) return id.slice(1) === w.v ? w : again(w, { v: id.slice(1), p: [] }, 'rows');
    const ids = rowsOf(d, w.v); if (!ids.includes(id) || given(d)) return w; if (ids.length === 2) return w.p.length ? w : again(w, { p: ids.slice() }, 'rows');      // two rows: one tap takes both, and a second one doesn't take them back
    return again(w, { p: w.p.includes(id) ? w.p.filter(x => x !== id) : w.p.concat([id]).slice(-2) }, 'rows');
  }
  const value = (it, w) => ({ p: w.say === '?' || w.p.length !== 2 ? null : w.p.slice().sort(), say: w.say });
  function main(it, w) { const ok = !!w.say && (w.say === '?' || w.p.length === 2 || given(D(it))); return { label: 'Check', ready: ok, final: true, why: ok ? undefined : w.p.length === 1 && w.say !== '?' ? 'Tap the row to compare it with, too.' : !w.p.length && w.say ? 'Which two rows say so? Tap them.' : 'Now say what the rows show.' }; }
  const fillIn = (it, a) => { const d = D(it); return { v: a.p ? viewOf(a.p[0]) : d.v0, p: a.p || (given(d) ? rowsOf(d, d.v0).slice() : []), say: a.say }; };
  function keys(it, w) { const d = D(it), m = { '+': 'helps', '-': 'harms', '=': 'same', '?': 'unk' }; if (!given(d)) rowsOf(d, w.v).forEach((id, i) => { m[i + 1] = id; }); if (d.views.length > 1) for (const [k, v] of [['a', 'all'], ['b', 'by'], ['c', 'by2'], ['e', 'end']]) if (d.views.includes(v)) m[k] = 'v' + v; return m; }

  /* ---------- run, tell ---------- */
  /** Every scene is two things on the screen: the crowd, and the line below it. The one with ok: false stands last. */
  const steps = (it, l) => { const d = D(it), L = measure(d, seen); return l.flatMap(s => [{ at: 'cap', show: below(d, s, L), ok: s.ok, t: s.t }, { at: 'crowd', show: crowd(d, s, L), ok: s.ok, t: s.t }]); };
  /** Which halves of a wrong answer were wrong: the rows, the verdict. The other one stays right on the second try. */
  const wrong = (d, a) => { const S = solve(d), l = []; if (a.p && !(isFair(d, a.p))) l.push('rows'); if (a.say !== S.say) l.push('say'); return l; };
  function run(it, a, w) { const x = film(it, a); return x.end === 'right' ? { end: 'right', say: x.say, steps: steps(it, x.l), work: Object.assign({}, w || fillIn(it, a), { won: true }) } : Object.assign({ end: 'breaks', say: x.say, steps: steps(it, x.l) }, w ? { work: Object.assign({}, w, { off: wrong(D(it), a) }) } : {}); }
  /** The right way, slowly. Where the two rows of all mislead, first who is in them. */
  function tell(it) {
    const d = D(it), x = film(it, it.answer), p = it.answer.p, all = d.order.all, q = p && viewOf(p[0]) !== 'all' && all.length === 2 && !(d.who && d.who.has) ? cuts(d).find(q => !evenOn(d, all[0], all[1], q.c)) : null, first = q ? [{ v: 'all', tint: q.c, caps: true, cap: makeup(d, all, q.c, q.i), ok: true }] : [];
    return { say: d.why, steps: steps(it, first.concat(once(x.l, d.why)).map((s, i) => Object.assign({}, s, { ok: true, t: i }))), work: Object.assign(fillIn(it, it.answer), { won: true, told: true }) };
  }
  /** The first thing on the screen that says no: the row that isn't like the other, the row whose border lies elsewhere, or the rows that could be compared. */
  function refuted(it, a) {
    const d = D(it), s = solve(d); if (!a.say || judge(it, a).right) return null; if (a.say === '?') return { at: plain(s.fair[0])[0] };
    if (d.alt) return { at: rowsOf(d, d.v0)[0] }; return a.p ? { at: isFair(d, a.p) ? a.p[1] : a.p[0] } : null;
  }

  /* ---------- words, small pictures ---------- */
  function words(it, w) {
    const d = D(it), ids = rowsOf(d, w.v); return `${d.who ? about(d) + ' ' : ''}${d.views.length > 1 ? caption(d, w.v) + ' ' : ''}Rows: ${ids.map(id => aria(d, id, null, true)).join('; ')}.${w.p.length && !given(d) ? ` Marked: ${w.p.map(id => aria(d, id, null, true).split(':')[0]).join('; ')}.` : ''}${w.say ? ` Said: ${SAY.find(x => x[0] === w.say)[2]}.` : ''}${w.off ? ` Not right yet: ${w.off.map(x => x === 'rows' ? 'the two rows' : 'what they show').join(' and ')}.` : ''}`;
  }
  function thumb(it, box) {
    const d = D(it), S = solve(d), p = S.fair.length ? plain(S.fair[0]) : null, bar = (id, y, alt) => { const q = count(d, id, alt); return `<g transform="translate(8 ${y}) scale(.83)" class="works-pic${has(d, read(id).a, d.x) ? '' : ' works-not'}">${PIC[d.x]}</g><rect class="works-thumb-o" x="34" y="${y + 2}" width="118" height="16" rx="3"/><rect class="works-thumb-i" x="34" y="${y + 2}" width="${f1(118 * (q.on + q.gone / 2) / q.n)}" height="16" rx="3"/>`; };
    return `<svg viewBox="0 0 160 72" width="${box.w}" height="${box.h}" class="works-thumb">${p ? bar(p[0], 12) + bar(p[1], 40) : bar('a0', 12, d.alt ? 0 : null) + '<text class="works-thumb-i" x="93" y="59" text-anchor="middle" font-size="24" font-weight="800">?</text>'}</svg>`;
  }
  /** On the card at the end of a round: the crowd is cut once more. */
  const demo = it => { const d = D(it); return d.views.length < 2 ? [] : steps(it, d.views.filter(v => v !== 'end').concat(['all']).map((v, i) => ({ v, cap: caption(d, v), ok: true, t: i }))); };
  /** States the fit test should look at: every view with two rows marked. */
  const looks = it => D(it).views.map(v => ({ v, p: rowsOf(D(it), v).slice(0, 2), say: 'same' }));

  TR.place({
    id: 'works', name: 'Does it work?', version: 1,
    how: 'Every little figure stands for one of those the story is about. On top you see how the full and the hollow ones ended. The buttons put them into other rows, one button for everything else that could matter. Tap the two rows that answer the question, say what they show, then “Check”. Where no two rows can tell, it can’t be known. If nobody is named, the question is about all that had it. Chance is left out: what the rows show counts.',
    levels: ['With it and without it', 'Rows of other lengths', 'Cut another way', 'Who is in which row?', 'Like and unlike rows', 'One kind, one question'],
    ideas: [], script: {}, controls: () => null,
    start, plate, tools, tap, main, value, fill: fillIn, judge, keys, run, tell, refuted, words, thumb, demo, looks,
    toolsHeight: it => D(it).views.length > 1 ? 108 : 58,
    why: it => D(it).why,
    same: (it, a, c) => TR.same(a, c) || judge(it, a).right && judge(it, c).right || a.say === c.say && key(a.p) === key(c.p),
    /* for the ideas and the tests */
    W: { STORY, DIM, THING, HAS, THREE, PIC, folk, crew, rowsOf, count, says, unfair, solve, evenOn, part, parts, told, makeup, film, chance, sure, viewOf, read, about, named, hidden, given, has, word, did, kind, plain, key }
  });
})();
