/* Fifty-five more everyday cases (second build): data only, the fields are explained in js/cases/cases.js, the worlds in js/cases/worlds.js.
   The twenty of data/cases.js stay as they are: a new case never changes the puzzle an old recipe builds.
   Read by two reviewers in December 2026; what they found and what was done stands in the tests: tests/cases2.test.mjs.
   What a bet counts out (`sure`) or compares (`share`) comes from the numbers of its story, so `better` is checked twice: here by hand, there by counting. */
(function () {
  'use strict';
  const C = globalThis.TR.cases;
  const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'], from = i => DAYS.slice(i).concat(DAYS.slice(0, i)), week = (i, n) => ({ do: 'laps', len: 7, n, yes: [0], week: 1, names: from(i) });
  const shift = (n, on, len, a, b) => ({ do: 'laps', len, n, yes: Array.from({ length: len - on }, (_, i) => on + i), names: Array.from({ length: len }, (_, i) => i < on ? a : b) });
  const TENTH = '+ a tenth', LESS = '− a tenth', SHOPS = ['Shop one', 'Shop two'];
  const cutOff = (x, need, c) => ({ do: 'steps', x, need, ways: [[['cut', 1, 10], ['less', c]], [['cut', 1, 10], ['less', 0]]], names: ['Washed, then cut', 'Only washed'], says: [['wash', 'cut ' + c], ['wash', 'no cut']] });      // the wash takes a tenth, the scissors c cm

  C.add('bet', [
    { id: 'twobuses', idea: 'Most people come in the long gap, so the bus that ends the long gap gets most of them.', setting: 'travel', pic: 'bus', names: 1,
      rows: [{ w: 2, g: 15, G: 5, win: 'blue', lose: 'red', L: 15, p: { n: [15, 5], sets: [1, 1] }, better: 0, impulse: 1 }, { w: 1, g: 2, G: 18, win: 'red', lose: 'blue', L: 18, p: { n: [2, 18], sets: [1, 1] }, better: 1, impulse: 1 }, { w: 1, g: 12, G: 3, win: 'blue', lose: 'red', L: 12, p: { n: [12, 3], sets: [1, 1] }, better: 0, impulse: 1 }],      // side 0 is drawn blue, side 1 orange
      text: 'First comes the red bus, {g} minutes later the blue bus, {G} minutes later the red bus again, all day long. {A} comes at any time and takes the next bus.', ask: 'Which bus does {A} get?', opts: ['The blue bus', 'The red bus'], best: ['The blue bus', 'The red bus'],
      world: { model: 'start', view: 'piles', glyph: ['person', 'person'], cap: 'A hundred people come, each at another minute. Which bus is next?' },
      say: 'Most come in the long wait.', why: 'The long wait of {L} minutes ends with the {win} bus. Most people come in that time.', miss: 'Only {x} of a hundred people got the {lose} bus.' },

    { id: 'shortgame', idea: 'Luck counts more in a short game, so the weaker player should want it short.', setting: 'sport', pic: 'bat', names: 2, law: { id: 'few' },
      rows: [{ w: 2, k: 4, p: { win: [4, [5, 21]] }, better: 0, impulse: 1 }, { w: 1, k: 6, p: { win: [6, [5, 21]] }, better: 1, impulse: 1, turned: true, say: 'Long games leave less to luck.', why: 'In a long game luck counts less. That helps the one who is better.', miss: '{A} wins 73 of a hundred short games, but 90 long ones.' }],
      text: '{A} and {B} play table tennis. {A} wins {k} of every 10 points. They can play one game to 5 points or one to 21.', ask: 'Which game is better for {A}?', opts: ['The short game', 'The long game'], best: ['The short game', 'The long game'],
      world: { model: 'share', view: 'field', cap: 'A hundred games of each kind. A full dot is a game that {A} wins.' },
      say: 'Short games are lucky games.', why: 'In a short game luck counts more. That helps the one who is weaker.', miss: '{A} won only {x} of a hundred long games.' },

    { id: 'pizza', idea: 'Twice as wide is four times as much.', setting: 'food', pic: 'pizza',
      rows: [{ w: 2, D: 40, d: 25, p: { do: 'pizza', D: 40, d: 25 }, better: 0, impulse: 1 }, { w: 2, D: 50, d: 30, p: { do: 'pizza', D: 50, d: 30 }, better: 0, impulse: 1 }, { w: 2, D: 30, d: 25, p: { do: 'pizza', D: 30, d: 25 }, better: 1, impulse: 1, say: 'The big one isn’t big enough.', why: '{D} cm is hardly wider than {d} cm. {D} × {D} is less than twice {d} × {d}.', miss: '{D} × {D} is less than twice {d} × {d}.' }],
      text: 'For the same price you get one pizza that is {D} cm wide, or two pizzas that are {d} cm wide.', ask: 'Where do you get more pizza?', opts: ['One big pizza', 'Two small ones'], best: ['“One big pizza”', '“Two small ones”'],
      world: { model: 'sure', view: 'pizza', cap: 'Every dot is the same amount of pizza.' },
      say: 'Pizza grows in two directions.', why: 'A wider pizza is also longer: {D} × {D} is more than twice {d} × {d}.', miss: 'Twice {d} × {d} is less than {D} × {D}.' },

    { id: 'queues', idea: 'Waiting has two parts: a fixed time for every person and a small time for every thing.', setting: 'shopping', law: { id: 'two' },
      rows: [{ w: 1, a: 2, x: 25, b: 6, y: 4, lo: 230, hi: 312, p: { do: 'queues', a: 2, x: 25, b: 6, y: 4 }, better: 0, impulse: 1 }, { w: 1, a: 2, x: 30, b: 7, y: 3, lo: 260, hi: 343, p: { do: 'queues', a: 2, x: 30, b: 7, y: 3 }, better: 0, impulse: 1 }, { w: 2, a: 3, x: 40, b: 5, y: 4, lo: 260, hi: 480, p: { do: 'queues', a: 3, x: 40, b: 5, y: 4 }, better: 1, impulse: 1, turned: true, say: 'So many things take longer.', why: '{a} people pay instead of {b}, but their {x} things each take much longer.' }],
      text: 'Two queues in the shop. Left: {a} people with {x} things each. Right: {b} people with {y} things each. One thing takes 3 seconds, paying takes 40.', ask: 'Where is it your turn sooner?', opts: ['On the left', 'On the right'], best: ['The left', 'The right'],
      world: { model: 'sure', view: 'lanes', cap: 'Time runs to the right: a person’s things, then paying.' },
      say: 'Every person has to pay.', why: 'Every person costs 40 seconds for paying. {a} people pay sooner than {b}.', miss: 'There you wait {hi} seconds, on the other side only {lo}.' },

    { id: 'light', idea: 'The usual suspect is one person; the careful ones are many.', setting: 'home', names: 1, law: { id: 'many' },
      rows: [{ w: 2, N: 'Six', o: 'five', f: '1 time in 4', p: { n: [1, 5], sets: [0.25, 0.1] }, better: 1, impulse: 0 }, { w: 1, N: 'Three', o: 'two', f: '1 time in 2', p: { n: [1, 2], sets: [0.5, 0.1] }, better: 0, impulse: 0, turned: true, say: 'Two others are too few.', why: 'In ten times, {A} forgets it five times. The other two together forget it only twice.', miss: 'It was one of the others only {x} times out of a hundred.' }],
      text: '{N} people take turns to close the kitchen at night. {A} forgets the light {f}, the other {o} 1 time in 10 each. Now it is on.', ask: 'Who forgot it?', opts: ['{A}', 'One of the others'], best: ['{A}', '“One of the others”'],
      world: { model: 'start', view: 'piles', glyph: ['person', 'person'], cap: 'The light is on a hundred times. Who was it?' },
      say: 'Five others forget more together.', why: '{A} forgets more often than each of them. But together the five forget twice as often.', miss: 'It was {A} only {x} times out of a hundred.' },

    { id: 'birthday', idea: 'A year is 52 full weeks and one day, so every date moves on by one weekday.', setting: 'friends', pic: 'cake', names: 1, law: { id: 'round' },
      rows: [{ d0: 'Saturday', d1: 'Sunday', what: 'the next birthday', n: 365, p: week(5, 365), better: 1, impulse: 0 }, { d0: 'Tuesday', d1: 'Wednesday', what: 'the next birthday', n: 365, p: week(1, 365), better: 1, impulse: 0 }, { d0: 'Friday', d1: 'Saturday', what: 'a big party', n: 364, p: week(4, 364), better: 0, impulse: 0, turned: true, say: '52 full weeks, no day left.', why: '364 days are exactly 52 weeks. No day is left, so it is a {d0} again.', miss: 'No day is left after 52 full weeks.' }],
      text: 'This year {A}’s birthday was on a {d0}. {What} comes exactly {n} days later.', ask: 'On which day is it?', opts: ['A {d0} again', 'A {d1}'], best: ['{d0}', '{d1}'],
      world: { model: 'sure', view: 'laps', cap: 'One dot is one day, one column is one week. The ring is the day.' },
      say: '52 weeks and one day.', why: '365 days are 52 full weeks and one day. That one day moves the birthday.', miss: '52 weeks bring it back to a {d0}. Then one day is left.' },

    { id: 'oven', idea: 'One oven bakes one pizza at a time; more hands before it change nothing.', setting: 'food', pic: 'pizza', names: 2, law: { id: 'narrow' },
      rows: [{ w: 2, m: 5, b: 10, p: { do: 'oven', m: 5, b: 10 }, better: 1, impulse: 0 }, { w: 1, m: 10, b: 5, p: { do: 'oven', m: 10, b: 5 }, better: 0, impulse: 0, turned: true, say: 'Here the hands were slow.', why: 'Here the oven waited for the hands. Two people make the pizzas twice as fast.', miss: 'With help it takes 40 minutes, alone 65.' }],
      text: '{A} makes six pizzas. Making one takes {m} minutes, baking takes {b}, and the oven holds only one. Now {B} comes and helps to make the six.', ask: 'Are the six pizzas ready sooner now?', opts: ['Yes, much sooner', 'No, just as late'], best: ['“Yes”', '“No”'],
      world: { model: 'sure', view: 'lanes', cap: 'Time runs to the right. The numbers are the six pizzas.' },
      say: 'Everything waits for the oven.', why: 'The oven bakes one pizza in {b} minutes. More hands don’t make it faster.', miss: 'With help it takes 65 minutes, just as before.' },

    { id: 'van', idea: 'What is needed last goes in first.', setting: 'work', law: { id: 'back' }, pick: [[['s1', 's2', 's3'], ['Hill', 'Lake', 'Park', 'Mill', 'Bridge', 'School', 'Station', 'Market']]],
      rows: [{ w: 2, end: 'first', p: { do: 'van', end: 'first' }, better: 1, impulse: 0 }, { w: 1, end: 'last', p: { do: 'van', end: 'last' }, better: 0, impulse: 1, why: 'What goes in last comes out first. So the first street goes in last.' }],
      text: 'A driver brings parcels to three streets, in this order: {s1} Street, {s2} Street, {s3} Street. The van is full and opens only at the back.', ask: 'Which parcels go into the van {end}?', opts: ['For {s1} Street', 'For {s3} Street'], best: ['{s1} Street', '{s3} Street'], pic: 'work',
      world: { model: 'sure', view: 'van', names: ['{s1}', '{s2}', '{s3}'], cap: 'Both ways: first loaded, then driven to the stops.' },
      say: 'First in, last out.', why: 'What goes in first comes out last. So the last street goes in first.', miss: 'Then the parcels for {s1} Street are behind all the others.' },

    { id: 'updown', idea: 'Two shares: the order makes no difference. A share and a fixed sum: it does.', setting: 'shopping', law: { id: 'order', holds: [1, 0, 0, 1], breaks: { 1: 'Both steps touch the whole price.', 2: 'Nothing goes away here.' } },
      rows: [{ w: 1, x: 200, cut: '20 dollars', e0: 198, e1: 200, p: { do: 'steps', x: 200, ways: [[['less', 20], ['up', 1, 10]], [['up', 1, 10], ['less', 20]]], names: SHOPS, says: [['− 20', TENTH], [TENTH, '− 20']] }, better: 0, impulse: 1 },
        { w: 1, x: 200, cut: 'a tenth', e0: 198, e1: 198, p: { do: 'steps', x: 200, ways: [[['cut', 1, 10], ['up', 1, 10]], [['up', 1, 10], ['cut', 1, 10]]], names: SHOPS, says: [[LESS, TENTH], [TENTH, LESS]] }, better: 1, impulse: 1, turned: true, holds: [0, 0, 0, 1], breaks: { 0: 'Here both orders end at the same price.', 1: 'Both steps touch the whole price.', 2: 'Nothing goes away here.' }, say: 'Both end at {e0}.', why: 'A tenth off and a tenth on, in any order: both end at {e0}, not at {x}.', miss: 'Shop one ends at {e0}, and so does shop two.' }],
      text: 'Two shops sold the same jacket for {x} dollars. Shop one cut the price by {cut}, then raised it by a tenth. Shop two did the same, but raised it first.', ask: 'Where is the jacket cheaper now?', opts: ['In shop one', 'The same in both'], best: ['“In shop one”', '“The same in both”'],
      world: { model: 'sure', view: 'steps', cap: 'The price after each step, in both shops.' },
      say: '{e0}, not {e1}.', why: 'Shop two adds a tenth of the full price, shop one a tenth of less. {e0}, not {e1}.', miss: 'Shop one ends at {e0}, shop two at {e1}.' },

    { id: 'trainapp', idea: 'No message means a lot only if a message would nearly always have come.', setting: 'work', pic: 'train', names: 1, law: { id: 'silence' },
      rows: [{ w: 1, k: 9, p: { n: [1, 2], sets: [1, 0.1] }, better: 0, impulse: 0 }, { w: 2, k: 2, p: { n: [1, 2], sets: [1, 0.8] }, better: 1, impulse: 0, turned: true, say: 'This app is mostly silent.', why: 'The app is silent for 8 of 10 late trains. So no message says little.', miss: 'The train was on time only {x} times out of a hundred.' }],
      text: '{A}’s train is late on 2 days in 3. For {k} of 10 late trains the app sends a message. Today there is no message.', ask: 'What do you bet on?', opts: ['On time', 'Late'], best: ['“On time”', '“Late”'],
      world: { model: 'start', view: 'piles', cap: 'A hundred days without a message. How was the train?' },
      say: 'Here, no message is good news.', why: 'The app speaks up for nearly every late train. So no message says a lot.', miss: 'The train was late only {x} times out of a hundred.' },

    { id: 'stairs', idea: 'Floor 1 is where you start, so floor 10 is nine floors up, not ten.', setting: 'home', pic: 'steps', names: 1,
      rows: [{ w: 2, a: 5, b: 10, x: 4, y: 9, p: { do: 'climb', a: 5, b: 10 }, better: 1, impulse: 0 }, { w: 1, a: 4, b: 8, x: 3, y: 7, p: { do: 'climb', a: 4, b: 8 }, better: 1, impulse: 0 }, { w: 2, a: 4, b: 7, x: 3, y: 6, p: { do: 'climb', a: 4, b: 7 }, better: 0, impulse: 0, say: 'Six floors up are twice three.', why: 'To floor {a} it is {x} floors up, to floor {b} it is {y}: exactly twice as many.', miss: 'It is {y} floors up, exactly twice {x}.' }],
      text: '{A} climbs the stairs from floor 1 to floor {a} in one minute, always at the same speed.', ask: 'How long does {A} need from floor 1 to floor {b}?', opts: ['Two minutes', 'Longer'], best: ['“Two minutes”', '“Longer”'],
      world: { model: 'sure', view: 'climb', cap: 'The same speed all the way up.' },
      say: 'Floor 1 is where you start.', why: 'To floor {a} it is {x} floors up, to floor {b} it is {y}: more than twice as many.', miss: 'Floor {b} is {y} floors up, more than twice {x}.' },

    { id: 'taxi', idea: 'All taxis are yellow, but most yellow cars are not taxis.', setting: 'travel', pic: 'car', law: { id: 'if' },
      rows: [{ w: 2, t: 200, c: '10,000', d: 10, o: '1,000', p: { n: [200, 10000], sets: [1, 0.1] }, better: 1, impulse: 0 }, { w: 2, t: 100, c: '6,000', d: 20, o: '300', p: { n: [100, 6000], sets: [1, 0.05] }, better: 1, impulse: 0 }, { w: 2, t: 200, c: '10,000', d: 100, o: '100', p: { n: [200, 10000], sets: [1, 0.01] }, better: 0, impulse: 0, turned: true, say: 'Only {o} other cars are yellow.', why: 'Only {o} other cars are yellow, and {t} taxis. So most yellow cars here are taxis.', miss: 'It was no taxi only {x} times out of a hundred.' }],
      text: 'On the road now: {t} taxis, all yellow, and {c} other cars, 1 in {d} of them yellow. A yellow one comes round the corner.', ask: 'What is it?', opts: ['A taxi', 'No taxi'], best: ['“A taxi”', '“No taxi”'],
      world: { model: 'start', view: 'piles', cap: 'A yellow car comes a hundred times. What was it?' },
      say: '{o} other cars are yellow, too.', why: 'All taxis are yellow. But {o} other cars on the road are yellow, too, and only {t} taxis.', miss: 'It was a taxi only {x} times out of a hundred.' },

    { id: 'league', idea: 'One game is a game for two players, so count it once.', setting: 'friends', pic: 'bat',
      rows: [{ w: 2, n: 'Six', k: 5, h: 'three', g: 15, mins: 150, p: { do: 'pairs', n: 6, have: 180 }, better: 0, impulse: 1 }, { w: 1, n: 'Five', k: 4, h: 'two', g: 10, mins: 100, p: { do: 'pairs', n: 5, have: 120 }, better: 0, impulse: 1 }, { w: 2, n: 'Six', k: 5, h: 'two', g: 15, mins: 150, p: { do: 'pairs', n: 6, have: 120 }, better: 1, impulse: 1, say: '{g} games take {mins} minutes.' }],
      text: '{n} friends play table tennis. Everyone plays one game against each of the others. A game takes 10 minutes. They have one table, for {h} hours.', ask: 'Is that enough time?', opts: ['Yes, enough', 'No, too short'], best: ['“Yes”', '“No”'],
      world: { model: 'sure', view: 'pairs', cap: 'One line is one game. It always joins two players.' },
      say: 'A game needs two players.', why: 'Every game counts for two players. So it is {g} games: {mins} minutes.', miss: 'It is {g} games, and they take {mins} minutes.' },

    { id: 'giftbags', idea: 'What runs out first is not what there is least of.', setting: 'friends', pic: 'giftbag', names: 1, law: { id: 'narrow' },
      rows: [{ w: 2, s: 30, t: 12, k: 30, now: 10, st: 12, toys: 10, p: { do: 'bags', have: [30, 12, 30] }, better: 1, impulse: 0 }, { w: 2, s: 40, t: 14, k: 36, now: 12, st: 14, toys: 12, p: { do: 'bags', have: [40, 14, 36] }, better: 1, impulse: 0 }, { w: 3, s: 30, t: 8, k: 30, now: 8, st: 8, toys: 10, p: { do: 'bags', have: [30, 8, 30] }, better: 0, impulse: 0, turned: true, say: 'The toys run out first.', why: 'The {t} toys fill only {t} bags. The stickers are enough for 10.', miss: 'More stickers: still {st} bags. More toys: {toys}.' }],
      text: 'For each gift bag {A} needs 2 sweets, 1 toy and 3 stickers. {A} has {s} sweets, {t} toys and {k} stickers, and can buy 6 more of one kind.', ask: 'What should {A} buy to fill more bags?', opts: ['6 toys', '6 stickers'], best: ['“6 toys”', '“6 stickers”'],
      world: { model: 'sure', view: 'gifts', cap: 'Bag after bag, until something runs out.' },
      say: 'The stickers run out first.', why: 'A bag takes 3 stickers, so {k} stickers fill only {now} bags. The toys are enough for {t}.', miss: 'More toys: still {toys} bags. More stickers: {st}.' },

    { id: 'bikes', idea: 'Thirty of six hundred is less than six of thirty.', setting: 'school', pic: 'bike', law: { id: 'many' },
      rows: [{ w: 1, s: 30, S: 600, q: 6, P: 30, p: { of: [[30, 600], [6, 30]] }, better: 0, impulse: 1 }, { w: 1, s: 30, S: 300, q: 6, P: 200, p: { of: [[30, 300], [6, 200]] }, better: 1, impulse: 1, turned: true, say: '3 in a hundred, not 10.', why: 'At the pool 3 of 100 bikes were stolen, at the school 10 of 100.', miss: 'At the school 10 of a hundred were stolen, at the pool 3.' }],
      text: 'Last year {s} bikes were stolen at the school and {q} at the pool. Every day, {S} bikes stand at the school and {P} at the pool.', ask: 'Where is your bike safer?', opts: ['At the school', 'At the pool'], best: ['The school', 'The pool'],
      world: { model: 'share', view: 'field', cap: 'A hundred bikes at each place. A full dot is a stolen bike.' },
      say: '5 in a hundred, not 20.', why: 'At the school 5 of 100 bikes were stolen, at the pool 20 of 100.', miss: 'At the pool 20 of a hundred were stolen, at the school 5.' },

    { id: 'driving', idea: 'The better number comes from the easier students.', setting: 'school', pic: 'car', names: 2, law: { id: 'other' },
      rows: [{ w: 2, a: 12, b: 40, p: { n: [[60, 40], [20, 80]], ok: [[0.95, 0.3], [0.95, 0.5]], mine: 1 }, better: 1, impulse: 0 }, { w: 1, a: 28, b: 40, p: { n: [[60, 40], [20, 80]], ok: [[0.95, 0.7], [0.95, 0.5]], mine: 1 }, better: 0, impulse: 0, turned: true, say: 'With new drivers, too.', why: '{A} has more students who drove before. But of new drivers, too, more pass with {A}.', miss: 'With {B} only {x} of a hundred new drivers pass.' }],
      text: 'You have never driven a car. With {A}, {a} of 40 new drivers pass the test. With {B}, {b} of 80 do. Of all students, more pass with {A}.', ask: 'Who should teach you to drive?', opts: ['{A}', '{B}'], best: ['{A}', '{B}'],
      world: { model: 'cause', view: 'split', kinds: ['not new', 'new'], cap: 'One dot is one student, new to driving or not. Full: passed the test.' },
      say: 'Look only at new drivers.', why: '{A} has more students who drove before. Of new drivers, more pass with {B}.', miss: 'With {A} only {x} of a hundred new drivers pass.' },

    { id: 'lastboat', idea: 'Count back from the boat, bus by bus, not minute by minute.', setting: 'travel', pic: 'boat', names: 1, law: { id: 'back' },
      rows: [{ w: 1, m: 35, late: '17:15', arr: '18:05', p: { do: 'boat', ride: 35, leave: [1010, 1035] }, better: 0, impulse: 1 }, { w: 1, m: 40, late: '17:10', arr: '18:10', p: { do: 'boat', ride: 40, leave: [1010, 1030] }, better: 0, impulse: 1 }, { w: 1, m: 25, late: '17:20', arr: '17:55', p: { do: 'boat', ride: 25, leave: [1010, 1040] }, better: 1, impulse: 1, turned: true, say: 'The 17:30 bus is in time.', why: 'The 17:30 bus gets there at {arr}, before the boat goes. No need to leave earlier.', miss: 'It works, but the 17:30 bus is in time, too.' }],
      text: 'The last boat leaves at 18:00. The bus to the boat takes {m} minutes and leaves at 17:00 and at 17:30. {A} walks 10 minutes to the bus.', ask: 'When must {A} leave home at the latest?', opts: ['At 16:50', 'At {late}'], best: ['16:50', '{late}'],
      world: { model: 'sure', view: 'lanes', cap: 'Both ways to the boat, minute by minute.' },
      say: 'Only the 17:00 bus is in time.', why: 'The 17:30 bus gets there at {arr}, too late. So {A} needs the bus at 17:00.', miss: 'Then {A} gets there at {arr} and sees the boat go.' },

    { id: 'nights', idea: 'Take away the full laps of work and free nights. Only what is left tells you the night.', setting: 'work', names: 1, law: { id: 'round' },
      rows: [{ on: 'three', off: 'two', n: 43, full: 8, len: 5, rest: 3, p: shift(43, 3, 5, 'work', 'free'), better: 0, impulse: 1 }, { on: 'four', off: 'two', n: 35, full: 5, len: 6, rest: 5, p: shift(35, 4, 6, 'work', 'free'), better: 0, impulse: 1 }, { on: 'three', off: 'two', n: 40, full: 8, len: 5, rest: 0, p: shift(40, 3, 5, 'work', 'free'), better: 1, impulse: 1, turned: true, say: 'Full laps, and no night left.', why: 'Take away {full} full laps of {len} nights. Nothing is left: a lap starts again, with work.', miss: 'That night is a first night of work again.' }],
      text: '{A} works {on} nights, then has {off} nights free, again and again. Tonight is the first night of work. The big game is {n} nights after tonight.', ask: 'Is {A} free that night?', opts: ['Yes, free', 'No, at work'], best: ['“Yes”', '“No”'],
      world: { model: 'sure', view: 'laps', cap: 'One dot is one night, one column is one lap. The ring is the game.' },
      say: 'Only the nights left over count.', why: 'Take away {full} full laps of {len} nights. {rest} nights are left, and then {A} is free.', miss: 'That night is a free night.' },

    { id: 'grey', idea: 'Every rainy day starts grey; not every grey morning brings rain.', setting: 'news', pic: 'grey', law: { id: 'if' },
      rows: [{ w: 2, r: 60, g: 120, p: { n: [60, 120], sets: [1, 1] }, better: 1, impulse: 0 }, { w: 1, r: 90, g: 30, p: { n: [90, 30], sets: [1, 1] }, better: 0, impulse: 0, turned: true, say: 'Few grey mornings stay dry here.', why: 'Only {g} dry days start grey, and {r} rainy ones. So a grey morning mostly brings rain here.', miss: 'It stayed dry on only {x} of a hundred grey mornings.' }],
      text: 'Here it rains on {r} days a year, and each of them starts with a grey morning. {g} other days start grey and stay dry. This morning is grey.', ask: 'What do you bet on?', opts: ['Rain', 'No rain'], best: ['“Rain”', '“No rain”'],
      world: { model: 'start', view: 'piles', cap: 'A hundred grey mornings. What came after?' },
      say: '{g} grey mornings stay dry.', why: 'Every rainy day starts grey. But {g} dry days start grey, too, and only {r} rainy ones.', miss: 'It rained on only {x} of a hundred grey mornings.' },

    { id: 'repairshops', idea: 'Three people say little, but four hundred can show for sure that something is bad.', setting: 'repairs', pic: 'broken', law: { id: 'few' },
      rows: [{ w: 2, k: 2, n: 3, K: 120, N: 400, p: { a: [2, 3], b: [120, 400] }, better: 0, impulse: 1, turned: true }, { w: 1, k: 3, n: 4, K: 160, N: 400, p: { a: [3, 4], b: [160, 400] }, better: 0, impulse: 0, turned: true }, { w: 3, k: 2, n: 2, K: 270, N: 300, p: { a: [2, 2], b: [270, 300] }, better: 1, impulse: 0, say: '{K} of {N} is no luck.', why: '{n} people can be happy by luck. {K} of {N} is no luck.', miss: 'The new shop won only {x} of a hundred times.' }],
      text: 'Your phone is broken. One repair shop is new: {k} of {n} people were happy with it. The other is old: {K} of {N} were happy.', ask: 'Which shop gets your phone?', opts: ['The new shop', 'The old shop'], best: ['The new shop', 'The old shop'],
      world: { model: 'few', view: 'bars', range: [0, 1], of: 100, bar: 'How many of 100 people are happy with it', cap: 'How good is each shop really? A hundred guesses that fit the numbers. Each dot goes to the better one.' },
      say: '{K} of {N} is surely bad.', why: '{n} people say little. But {N} people show for sure that the old shop is bad.', miss: 'The old shop won only {x} of a hundred times.' },

    /* The option names its cut: “then cut” alone could mean “then cut what is still too long”, and that is never wrong. In half of the rows the wash takes just what is too long; there the cut is the same number again. */
    { id: 'trousers', idea: 'The wash takes its share first; only then you see what is left to cut.', setting: 'shopping', pic: 'trousers', names: 1,      // no law on purpose: all four sentences of “order” would hold here, and then the question about a line has two right answers
      rows: [...[[2, 100, 90, 10, 80], [1, 110, 99, 11, 88]].map(([w, x, y, c, z]) => ({ w, x, y, c, z, w2: y, p: cutOff(x, y, c), better: 1, impulse: 0, say: 'The wash does it all.', why: 'The wash leaves {w2} cm. That is just right, and nothing is left to cut.', miss: 'The wash alone takes {c} cm. With the cut, they are only {z}.' })),
        ...[[110, 90, 99, 9], [100, 80, 90, 10], [120, 100, 108, 8]].map(([x, y, w2, c]) => ({ w: 1, x, y, c, w2, p: cutOff(x, y, c), better: 0, impulse: 0 }))],
      text: '{A}’s new trousers are {x} cm long, and {A} needs {y} cm. In the first wash they get a tenth shorter.', ask: 'What must {A} do with them?', opts: ['Wash, then cut {c} cm off', 'Only wash them'], best: ['“Wash, then cut”', '“Only wash them”'],
      world: { model: 'sure', view: 'steps', cap: 'How long they are after each step, in cm.' },
      say: '{w2} cm is still too long.', why: 'The wash leaves {w2} cm. That is still {c} cm too long.', miss: 'Only washed, they are still {w2} cm long.' }
  ]);

  const WRONG = 'Which fact shows that this is wrong?';
  /* near: [fact, what is said when it is chosen]: about the same thing as the claim and nothing against it, whether the claim stands or falls. One of them is always dealt. */
  C.add('objection', [
    { id: 'groups', idea: 'Move one student, and both averages go up while nobody got better.', setting: 'school', names: 1, stands: 0.28, law: { id: 'never' },
      text: 'In maths, class 7a and class 7b both have a better average now than in autumn.', claim: 'So the students got better!', ask: WRONG,
      sink: 'No mark changed, but {A} moved from 7a to 7b.', help: 'Every single student has a better mark than in autumn.', near: [['Class 7a is still better than class 7b.', 'Both can get better, and 7a can still be ahead.'], ['In class 7b, there are still more bad marks than in class 7a.', 'Still bad, but they can be better than in autumn.']],
      idle: ['Both classes have the same maths teacher as in autumn.', 'Class 7a has maths in the morning, class 7b after lunch.', 'The test had ten questions, like the one in autumn.', 'The two classes are next door to each other on the first floor.', 'In autumn, class 7b took the test one day later.'],
      say: 'Nobody got better. One student moved.', why: '{A} was below the average of 7a, but is above that of 7b. So one move lifts both.', whyStands: 'Every single student has a better mark. So they did get better.' },

    { id: 'oldchairs', idea: 'You only see the old things that lasted.', setting: 'home', pic: 'chair', names: 1, stands: 0.28, law: { id: 'silence' },
      text: '{A}’s two chairs from 1950 are still strong. The chairs from last year already shake.', claim: 'In 1950 they built better chairs!', ask: WRONG,
      sink: 'Most chairs from 1950 broke in their first year.', help: 'Nearly all chairs from 1950 are still in use.', near: [['In 1950, every chair was made by hand, and one took a week.', 'By hand can be good. That speaks for the Voice.'], ['The two old chairs have a few small marks.', 'A few marks, and they are still strong.']],
      idle: ['The old chairs are dark brown, the new ones are white.', '{A} got the old chairs from a grandmother.', 'Both kinds of chairs are made of wood.', 'All the chairs stand around one big table.', 'There are more new chairs in the house than old ones.'],
      say: 'Only the good ones are left.', why: 'You see only the old chairs that lasted. Most of the others broke long ago.', whyStands: 'If nearly all the old chairs lasted, they really were built better.' },

    { id: 'nearhome', idea: 'Most accidents are near home because most driving is near home.', setting: 'news', stands: 0.28, law: { id: 'many' },
      rows: [{ a: 6, b: 8, c: 3 }, { a: 7, b: 9, c: 4 }, { a: 6, b: 9, c: 2 }],
      text: 'The newspaper says: in this town, {a} of 10 car accidents happen less than 5 km from home.', claim: 'So driving near home is more dangerous!', ask: WRONG,
      sink: 'Of 10 hours of driving, {b} are less than 5 km from home.', help: 'Of 10 hours of driving, {c} are less than 5 km from home.', near: [['Some of the accidents happen far away from home, on long trips.', 'Some do. The Voice only says: more dangerous near home.'], ['There are fewer car accidents in town than before.', 'Fewer than before. That says nothing about near or far.']],
      idle: ['In this town, 7 of 10 cars are grey, white or black.', 'Most people there learn to drive when they are young.', 'Many long trips start early in the morning.', 'In this town, a car takes about ten minutes for 5 km.', 'The newspaper counted the accidents of five years.'],
      say: 'Most of the driving is near home, too.', why: '{b} of 10 hours near home, but only {a} of 10 accidents: for each hour, near home is safer.', whyStands: '{c} of 10 hours bring {a} of 10 accidents. So near home really is more dangerous there.' },

    { id: 'payday', idea: 'Twelve times four weeks leave four weeks of the year over.', setting: 'money', names: 1, stands: 0.28, law: { id: 'round' },
      text: '{A} gets money for work every four weeks, always on a Friday.', claim: 'So {A} gets paid twelve times a year!', ask: WRONG,
      sink: 'A year has 52 weeks: thirteen times four.', help: 'Every summer, one of the pay days is left out.', near: [['A year has twelve months, and most are longer than four weeks.', 'True: longer than four weeks. Count the weeks, not the months.'], ['Always the same money for {A}.', 'The same each time. But how many times?']],
      idle: ['{A} has worked at the same place for two years now.', 'On pay day, always a Friday, {A} eats out after work.', 'In February {A} had four free days.', '{A} never works on a Sunday.', 'The money comes to the bank before 9 in the morning.'],
      say: 'Thirteen times four weeks.', why: 'Twelve times four weeks are only 48 weeks. Four weeks are left: one more pay day.', whyStands: 'A year has thirteen times four weeks. One pay day is left out, so it is twelve.' },

    { id: 'threesay', idea: 'Three people who repeat one message are one voice.', setting: 'friends', pic: 'chat', names: 1, stands: 0.28,
      text: 'Three people tell {A} that the pool is closed today.', claim: 'Three people saw it, so it’s true!', ask: WRONG,
      sink: 'All three read it in one person’s message.', help: 'Each of the three was at the pool this morning.', near: [['At this time of the year, the pool is open on most days.', 'Most days, but not every day.'], ['None of the three likes to play jokes.', 'Then they mean it. That is nothing against the Voice.']],
      idle: ['All three are in {A}’s swimming club, and so is {A}.', 'The pool is ten minutes away from {A}’s house by bike.', 'One of them told it by phone, the other two wrote.', 'The pool got a new roof last summer.', 'Not one of the three likes cold water.'],
      say: 'One message, told three times.', why: 'Nobody of the three saw it. Three people who repeat one message are one voice.', whyStands: 'Three people who were each there themselves are three good reasons.' },

    { id: 'winners', idea: 'All winners trained daily; most who trained daily did not win.', setting: 'sport', pic: 'track', stands: 0.28, law: { id: 'if' },
      text: 'The winners of the last ten town runs all say: “I trained every day.”', claim: 'Train every day, and you win!', ask: WRONG,
      sink: 'Two hundred others trained every day and lost.', help: 'Nobody but these ten trained every day.', near: [['Some of the winners trained only in the evening, after work.', 'Every evening is every day, too.'], ['Who trained once a week never won.', 'That speaks for training, not against it.']],
      idle: ['The run goes around the lake and through the old town.', 'Every winner got a cup, a book and a free dinner.', 'It rained on the day of the last run.', 'Four of the ten winners are over fifty years old.', 'The first town run was thirty years ago.'],
      say: 'Many trained and lost.', why: 'All winners trained every day. But most who trained every day did not win.', whyStands: 'Everybody who trained every day won. So nothing speaks against the Voice.' },

    { id: 'called', idea: 'Count the days when the thought came and the phone stayed quiet.', setting: 'friends', pic: 'phone', names: 1, stands: 0.28, law: { id: 'many' },
      text: '{A} thought of an old friend, and one minute later the friend called.', claim: '{A} knows when this friend will call!', ask: WRONG,
      sink: 'Most days {A} thinks of this friend, and no call comes.', help: '{A} had this thought five times, and five calls came.', near: [['{A} told nobody of the thought when the old friend called.', 'Nobody heard it. That doesn’t make it wrong.'], ['The old friend calls about once a month.', 'That says how often. It doesn’t say who knew it before.']],
      idle: ['The friend lives in another town now, far away in the north.', 'After the call, {A} was happy and told everybody about it.', 'The two went to the same school for six years.', 'The phone was on the kitchen table.', 'The friend called from a train and talked for half an hour.'],
      say: 'Count the days without a call.', why: '{A} thinks of this friend nearly every day. So once in a while a call comes right after.', whyStands: 'Five thoughts and five calls: that is hard to call luck. {A} may know the friend’s free hours.' },

    { id: 'speed', idea: 'On a short way, driving faster saves almost nothing.', setting: 'work', pic: 'car', names: 1, stands: 0.28,
      text: '{A} drives home from work at 60 km an hour.', claim: 'At 80, {A} would save ten minutes!', ask: WRONG,
      sink: 'The way home is 12 km long.', help: 'The way home is 40 km long.', near: [['At 80, it costs more.', 'That is money. The Voice speaks of time.'], ['80 is allowed all the way, and the road is good.', 'Then {A} can drive 80. But how much time does it save?']],
      idle: ['The car is 3 years old, with 5 doors and a big boot.', '{A} leaves work at 17:00, together with 2 friends.', 'The road goes past a lake and a small wood.', 'On Fridays {A} drives home a bit earlier.', 'The car has no radio.'],
      say: 'It saves three minutes.', why: '12 km take 12 minutes at 60 and 9 minutes at 80. That saves only three.', whyStands: '40 km take 40 minutes at 60 and 30 at 80. That saves ten.' },

    { id: 'playground', idea: 'An average of twenty can be made of children and their parents.', setting: 'news', names: 1, stands: 0.28, law: { id: 'two' },
      text: 'At the playground in {A}’s street, the people are 20 years old on average.', claim: 'So most of them are about twenty!', ask: WRONG,
      sink: 'Half of them are about 5, the other half about 35.', help: 'Nearly all of them are between 18 and 22.', near: [['Nobody who comes to the playground is older than 40 years.', 'Nobody over 40. Most of them can still be about twenty.'], ['Last year: 20 years old on average, too.', 'The same average. It still doesn’t say who is there.']],
      idle: ['The playground is open from 8 in the morning to 8 at night.', 'People in the street can hear the playground all day long.', 'The sand there was new last spring.', 'On Sundays there are twice as many people as on Mondays.', 'Nobody may bring a dog to the playground.'],
      say: 'Two groups, nobody in the middle.', why: 'Twenty is only the middle of five and thirty-five. Nobody there is twenty.', whyStands: 'Nearly all are between 18 and 22. So most really are about twenty.' },

    { id: 'bank', idea: 'Every bank message has your name; not every message with your name is from the bank.', setting: 'money', pic: 'phone', names: 1, stands: 0.28, law: { id: 'if' },
      text: 'Messages from {A}’s bank always start with {A}’s full name. A new message with the full name says: “Tap here.”', claim: 'It has the full name, so it’s from the bank!', ask: WRONG,
      sink: 'Strangers send {A} messages with the full name, too.', help: 'The message is inside the bank’s own app.', near: [['Messages from the bank are rare.', 'Rare, yes. This can still be one of them.'], ['The last message from the bank looked just like this one.', 'It looks right. That is nothing against the Voice.']],
      idle: ['The new message came at ten o’clock in the morning, on Monday.', 'The bank has an office in the main street, near {A}’s house.', '{A} has been with this bank for six years.', 'The message is three lines long, and the name is in line one.', 'The bank never writes on Sundays.'],
      say: 'Others know the name, too.', why: 'Every bank message has the name. But not every message with the name is from the bank.', whyStands: 'In the bank’s own app only the bank can write. So it is from the bank.' },

    { id: 'ceiling', idea: 'What falls from the top lands on what is finished below.', setting: 'repairs', pic: 'brush', names: 1, stands: 0.28, law: { id: 'order' },
      text: '{A} paints a room: first the four walls, and on the next day the ceiling.', claim: 'Walls first does no harm!', ask: WRONG,
      sink: 'Paint from the ceiling runs down the finished walls.', help: '{A} covers the walls before painting the ceiling.', near: [['The floor is covered with old newspapers.', 'That helps the floor. But what about the walls?'], ['On the next day, the paint on all four walls is already dry.', 'Dry is good. But what comes down from above?']],
      idle: ['The paint for the walls is a light yellow.', 'The room has two windows, one door and a high ceiling.', 'One box of paint is enough for the whole ceiling.', '{A} paints with a wide brush on a long stick.', 'Nobody sleeps in this room until Sunday.'],
      say: 'Ceiling first, then the walls.', why: 'What comes down from the ceiling lands on the finished walls. So the ceiling comes first.', whyStands: 'On covered walls the paint does no harm. So here the walls may come first.' },

    { id: 'track', idea: 'On a round track you see the place, not the laps behind it.', setting: 'sport', pic: 'track', names: 2, stands: 0.28,      // no law: here the full rounds are what counts, whether the claim stands or not
      text: '{A} and {B} start together and run round the track. After 20 minutes they cross the start line side by side.', claim: 'So they are equally fast!', ask: WRONG,
      sink: '{A} has run five laps, {B} only four.', help: 'Both have run exactly five laps of the track.', near: [['All the way, {B} takes shorter steps than {A} does.', 'Short steps can be just as fast.'], ['Neither of them stopped on the way.', 'No stop. But how far did each of them run?']],
      idle: ['One lap of the track is 400 metres long.', 'Both wear the blue shirts of their club.', 'It is a warm evening without wind.', 'They run on this track every Tuesday evening.', 'Nobody else is on the track.'],
      say: 'One of them ran a lap more.', why: 'On a round track you see only the place, not the full laps behind it.', whyStands: 'Same time, same place, same number of laps: then they are equally fast.' },

    { id: 'boot', idea: 'Small bags fit into the gaps between big cases, but not the other way round.', setting: 'travel', names: 1, stands: 0.28, law: { id: 'order' },
      text: '{A} packs the car: first the small bags, then the big cases. Two cases don’t fit in.', claim: 'The car is too small!', ask: WRONG,
      sink: 'With the big cases first, everything fits in.', help: 'With the big cases first, two things stay out, too.', near: [['The two big cases that don’t fit in are very heavy, too.', 'Heavy or not: is there another way to pack?'], ['Last year five people fitted in.', 'People are not cases.']],
      idle: ['The car is blue and seven years old, with a small radio.', 'The trip in the car to the sea takes more than five hours.', 'One of the big cases has a broken wheel.', 'The small bags are full of beach things, and two are new.', 'It is early in the morning, and nobody has eaten yet.'],
      say: 'Big things first.', why: 'Everything fits in when the big cases go first. The small bags then fill the gaps.', whyStands: 'Even with the big cases first it doesn’t all fit. So the car is too small.' },

    { id: 'umbrella', idea: 'Rain brings out the umbrella, and rain makes the buses late.', setting: 'work', pic: 'umbrella', names: 1, stands: 0.28, law: { id: 'other' },
      text: 'On days when {A} takes the umbrella, {A} comes late to work more often.', claim: 'The umbrella makes {A} slow!', ask: WRONG,
      sink: 'On rainy days without it, {A} is late just as often.', help: 'On rainy days without it, {A} is always on time.', near: [['On some days {A} takes the umbrella and is still on time.', 'Some days, yes. {A} is still late more often with it.'], ['The umbrella is very big and heavy.', 'Big and heavy: that speaks for the Voice.']],
      idle: ['The umbrella was a present from a friend at work.', '{A} takes the umbrella out of a box behind the front door.', '{A} has already lost three umbrellas on the bus.', 'On the way to work, {A} walks past a school and a park.', 'The umbrella is black, and it is five years old.'],
      say: 'The rain does it.', why: 'Rain brings out the umbrella, and rain makes {A} late. The umbrella does nothing.', whyStands: 'Rain alone doesn’t make {A} late. So it may well be the umbrella.' },

    { id: 'floor', idea: 'The last step must lead out of the door.', setting: 'repairs', pic: 'room', names: 1, stands: 0.28, law: { id: 'back' },
      text: '{A} paints the floor of a room. {A} starts at the door and works to the far wall.', claim: 'The door is a good place to start!', ask: WRONG,
      sink: 'There is no other way out, and the paint dries slowly.', help: 'At the far wall, a second door leads out of the room.', near: [['The floor right at the door is old and needs the most paint.', 'A reason to start there. But where does it end?'], ['The door is closed while {A} paints.', 'A closed door can be opened again.']],
      idle: ['The paint for the floor is grey, and one box is enough.', 'The room is four metres long, and the far wall is blue.', 'The brush is new, wide and very soft.', 'The room is empty: all the chairs and tables are in the yard.', 'Nobody else is in the house today.'],
      say: 'End at the door.', why: 'At the end {A} stands at the far wall, behind wet paint. The last step must lead out.', whyStands: 'With a second door at the far wall, {A} can end there and walk out.' },

    { id: 'fastcar', idea: 'In a queue of cars everybody is as fast as the queue.', setting: 'work', pic: 'car', names: 1, stands: 0.28, law: { id: 'narrow' },
      text: '{A} drives through town to work. Now {A} has a much faster car.', claim: 'Now {A} is at work sooner!', ask: WRONG,
      sink: 'All the way to work, the cars stand in a queue.', help: 'The road is empty, and the old car was very slow.', near: [['There is one red light on the way to work.', 'The old car had to stop there, too.'], ['The new car needs only six seconds to get to 100 km an hour.', 'Fast, yes. That speaks for the Voice.']],
      idle: ['The new car is red, has four doors and a very good radio.', 'The way to work is nine km long and goes past a park.', '{A} starts work at eight in the morning.', 'The old car was twelve years old.', 'Nobody else at work has a red car.'],
      say: 'No car is faster than the queue.', why: 'In a queue everybody is as slow as the queue. A faster car changes nothing.', whyStands: 'The road is empty, so only the old car was slow. Now it is gone.' },

    { id: 'stars', idea: 'Three happy people can be luck; a hundred show how good it is.', setting: 'food', pic: 'coffee', names: 1, stands: 0.28, law: { id: 'few' },
      text: 'A new café opens in {A}’s street. The first three people give it five of five stars.', claim: 'So it’s a great café!', ask: WRONG,
      sink: 'The next hundred people give it two stars.', help: 'The next hundred people give it five stars, too.', near: [['Another café in the same street has five of five stars, too.', 'Two cafés can both be great.'], ['The three ate different cakes.', 'Three good cakes. That is nothing against the café.']],
      idle: ['The café opens at seven in the morning.', 'The new café has twelve tables and a small yard.', 'The owner had another café before this one.', 'The café is next to the bus stop in {A}’s street.', 'The walls of the café are green, and so are the cups.'],
      say: 'Three people say little.', why: 'Three happy people can be luck, or friends of the owner. A hundred people say much more.', whyStands: 'A hundred more people say the same. That is no luck.' },

    { id: 'cat', idea: 'Same call, other answer: find what else is different.', setting: 'home', pic: 'cat', names: 1, stands: 0.28, law: { id: 'key' },
      text: 'Sometimes {A}’s cat comes when {A} calls, and sometimes it doesn’t.', claim: 'With this cat it’s just luck!', ask: WRONG,
      sink: 'It comes when {A} holds the food box, and only then.', help: '{A} holds the food box every time.', near: [['When {A} calls, the cat hears it and looks up, every time.', 'Hearing it is one thing, coming is another.'], ['It came yesterday, not today.', 'Yes and no: that is how luck looks, too.']],
      idle: ['{A}’s cat is four years old and all grey, with white feet.', 'In the evening the cat likes to sit on the living room sofa.', '{A} has had the cat since it was very small.', 'The people next door have a cat, too.', 'The cat never goes out in the rain.'],
      say: 'It’s the food box, not luck.', why: 'The cat has a rule: it comes for food. So look at what else is different.', whyStands: 'Same call, same food box, and still two answers. Nothing here shows a rule.' },

    { id: 'fasttrain', idea: 'What must be reached at the end tells you which train to take.', setting: 'travel', pic: 'train', names: 1, stands: 0.28, law: { id: 'back' },
      text: 'Two trains go to the town where {A} must get the last bus. The fast train leaves later than the slow one.', claim: 'Take the fast one: it’s better!', ask: WRONG,
      sink: 'Only the slow train gets there before the last bus.', help: 'Both trains get there before the last bus leaves.', near: [['The slow train stops at every small station on the way.', 'Many stops: that speaks for the fast one.'], ['The two trains cost the same.', 'The same price. That is nothing against the fast one.']],
      idle: ['Both trains have blue doors and big windows.', '{A} has one small bag and a book for the trip.', 'From the town, the last bus goes ten km to a small village.', 'Not one of the two trains runs on Sundays.', 'The town has an old bridge and a big market.'],
      say: 'The last bus decides.', why: 'Count back from the last bus: with the fast train {A} comes too late.', whyStands: 'Both trains reach the last bus. So the faster one is the better one.' },

    { id: 'meter', idea: 'A taxi price is a start price plus a price for each km.', setting: 'money', pic: 'taxi', names: 1, stands: 0.28, law: { id: 'two' },
      rows: [{ p2: 8, d: 16, s: 4, k: 2, t: 12, h: 4 }, { p2: 9, d: 18, s: 5, k: 2, t: 13, h: '4.50' }, { p2: 10, d: 20, s: 4, k: 3, t: 16, h: 5 }],
      text: 'Yesterday {A} paid {p2} for 2 km in a taxi. Today {A} has to go 4 km.', claim: 'Twice as far, so it costs {d}!', ask: WRONG,
      sink: 'Every ride costs {s} before the taxi even starts.', help: 'The taxi counts only the km: {h} for each.', near: [['By bus, the same way costs much less, but it takes longer.', 'Less by bus. The Voice speaks of the taxi.'], ['By night it costs the same as by day.', 'So the hour doesn’t matter. What does?']],
      idle: ['The taxi is white and has number 25 on its door.', 'The driver knows every street in town.', 'Yesterday the ride took 6 minutes.', 'Nobody else was in the taxi.', 'Yesterday {A} had 2 bags and a big box.'],
      say: '{s} to start, then {k} for each km.', why: 'The price has two parts: {s} to start and {k} for each km. So 4 km cost {t}.', whyStands: 'Only the km count here. So twice as far costs twice as much.' },

    { id: 'eight', idea: 'More pieces of the same pizza are not more pizza.', setting: 'food', pic: 'pizza', names: 1, stands: 0.28, law: { id: 'never' },
      text: '{A}’s pizza place now cuts every pizza into eight pieces, not into six.', claim: 'Two more pieces: now you get more pizza!', ask: WRONG,
      sink: 'The whole pizza is as big as before.', help: 'Each new piece is as big as an old one.', near: [['The pizza costs the same as before.', 'The price doesn’t say how much pizza it is.'], ['Hardly anybody there can eat eight pieces alone.', 'What you can eat is not what you get.']],
      idle: ['A new cook cuts the pizza at {A}’s pizza place now.', 'Most people there eat their pizza with their hands.', 'The pizza place has a new knife for cutting every pizza.', 'Nobody has ever sent a pizza back.', 'The pizza comes on a round plate made of wood.'],
      say: 'Same pizza, smaller pieces.', why: 'The pizza didn’t grow. Eight small pieces are as much as six big ones.', whyStands: 'The pieces are as big as before, and there are two more. So it is more pizza.' },

    { id: 'bikebus', idea: 'Two answers from one driver: look for the rule behind them.', setting: 'travel', pic: 'bike', names: 1, stands: 0.28, law: { id: 'key' },
      text: 'On Sunday the bus driver let {A} in with the bike. On Monday the same driver said no.', claim: 'It’s only the driver’s mood!', ask: WRONG,
      sink: 'Bikes may ride on the bus on Sundays only.', help: 'The rule says: each time, the driver may say yes or no.', near: [['On Monday there was a lot of room for the bike on the bus, too.', 'So it wasn’t a full bus. That helps the Voice.'], ['On Monday the driver gave no reason.', 'No reason: that is how a mood looks, too.']],
      idle: ['The bike is new and has a basket in front.', 'The same driver has driven this bus for ten years.', '{A} paid for the ticket on Sunday and on Monday.', 'Nobody else had a bike on those days.', 'On both days {A} got on at the school.'],
      say: 'It’s the day, not the mood.', why: 'Two answers, one rule: bikes on Sundays only. The day decides, not the mood.', whyStands: 'The driver may say yes or no each time. So it may well be the mood.' }
  ]);

  const two = x => [x, x];
  C.add('settle', [
    { id: 'egg', idea: 'Turn it: an egg that is boiled moves differently from one that is not.', setting: 'food', pic: 'egg', names: 1,
      text: 'In {A}’s bowl are boiled eggs and eggs that are not boiled. They all look the same. {A} takes one of them.', ask: 'What tells {A} which one it is?', sides: ['It is boiled.', 'It is not boiled.'],
      split: [{ q: 'Turn it fast on the table', r: ['It turns fast.', 'It turns slowly and shakes.'] }, { q: 'Turn it fast, stop it with a finger, let go', r: ['It stays still.', 'It starts to turn again.'], say: 'Inside an egg that is not boiled, everything still moves.' }], same: [{ q: 'Look very closely at the shell', r: two('White and smooth.') }, { q: 'Feel how heavy it is, next to another one', r: two('Like the others.') }, { q: 'Smell it', r: two('No smell.') }],
      say: 'A boiled egg turns well.', why: 'A boiled egg is hard inside and turns as one piece. If it isn’t boiled, everything inside moves by itself.' },

    { id: 'walk', idea: 'Give the word without the jacket, or the jacket without the word.', setting: 'home', pic: 'dog', names: 1, law: { id: 'other' },
      text: 'When {A} says “walk”, the dog jumps up. But {A} always says it at the door, with the jacket on.', ask: 'What should {A} try next?', sides: ['The dog knows the word.', 'The dog sees the jacket.'],
      split: [{ q: 'Say the word on the sofa, without the jacket', r: ['It jumps up.', 'It stays down.'] }, { q: 'Put the jacket on at the door and say nothing', r: ['It stays down.', 'It jumps up.'] }], same: [{ q: 'Say the word with the jacket on, but not at the door', r: two('It jumps up.') }, { q: 'Say the word louder, with the jacket on', r: two('It jumps up.') }, { q: 'Take the jacket off, say nothing and sit down', r: two('It stays down.') }],
      say: 'Word alone, or jacket alone.', why: 'With word and jacket together the dog always jumps up. One of them alone shows what it waits for.' },

    { id: 'water', idea: 'Many glasses, mixed up, and no looking.', setting: 'food', pic: 'water', names: 1,
      text: '{A} says: “I can taste if water comes from the tap or from a bottle.”', ask: 'How do you find out?', sides: ['{A} can taste it.', '{A} only guesses.'],
      split: [{ q: 'Ten glasses, filled by you in the next room', r: ['Nearly all right.', 'About five right.'] }, { q: 'Ten glasses, mixed up by you while {A} looks away', r: ['Nearly all right.', 'About five right.'] }], same: [{ q: 'Ten glasses, filled while {A} looks on without a word', r: two('All right.') }, { q: 'Ask {A} again after ten glasses of water', r: two('“Yes, I can.”') }, { q: 'Let {A} fill ten glasses and then taste them all', r: two('All right.') }, { q: 'Ask {A}’s friends while {A} is away', r: two('“Oh yes, for sure.”') }],
      say: 'Many glasses, and no looking.', why: 'Whoever sees the bottle doesn’t have to taste anything. Without looking, a guess is wrong half the time.' },

    { id: 'catfed', idea: 'A cat cries fed or not, so the cat is no witness.', setting: 'home', pic: 'cat', names: 2,
      text: 'The cat cries for food, as always, and its bowl is empty. {A} doesn’t know: has {B} fed it this morning?', ask: 'How does {A} find out?', sides: ['The cat was fed.', 'The cat got nothing yet.'],
      split: [{ q: 'Send {B} a message and ask', r: ['“Yes, at seven.”', '“Not yet.”'], why: 'The cat cries and the bowl is empty in both stories. Only {B} knows what happened this morning.' }, { q: 'Look if the food box is as full as last night', r: ['No, some is gone.', 'Yes, just as full.'], why: 'The cat cries and the bowl is empty in both stories. But eaten food is missing in the box.' }], same: [{ q: 'Listen to how loudly the cat cries', r: two('It cries loudly.') }, { q: 'Look into the bowl on the floor once more', r: two('Still empty.') }, { q: 'Watch where the cat runs', r: two('To the kitchen.') }],
      say: 'This cat cries, fed or not.', why: 'The cat cries and the bowl is empty in both stories.' },

    { id: 'groupchat', idea: 'No answer means yes only if the question arrived.', setting: 'friends', pic: 'chat', names: 1, n: 4, law: { id: 'silence' },
      text: '{A} wrote to 30 people: “Write back if Saturday is bad for you.” Nobody has written back.', ask: 'What should {A} do first?', sides: ['Saturday is fine for all.', 'Nobody saw the message.'],
      split: [{ q: 'Look if the message has been read', r: ['By all thirty.', 'By nobody.'] }, { q: 'Call one of the thirty', r: ['“Yes, Saturday is fine.”', '“What message?”'] }], same: [{ q: 'Look again if there is an answer', r: two('None.') }, { q: 'Count the people on the list', r: two('Thirty.') }, { q: 'Read the message once more', r: two('No mistake in it.') }],
      say: 'First see if the message got there.', why: 'No answer means yes only if people got the question. So find out if they did.' },

    { id: 'pen', idea: 'A lucky pen is tested by the test without it.', setting: 'school', names: 1, law: { id: 'other' },
      text: '{A} writes every test with the green pen and gets good marks. {A} also learns a lot before every test.', ask: 'What should {A} try next?', sides: ['It’s the pen.', 'It’s the learning.'],
      split: [{ q: 'Another pen for the next test, learning as always', r: ['A bad mark.', 'A good mark.'] }, { q: 'The green pen for the next test, hardly any learning', r: ['A good mark.', 'A bad mark.'] }], same: [{ q: 'The green pen, learning as always, but in bed', r: two('A good mark.') }, { q: 'The green pen, and even more learning', r: two('A good mark.') }, { q: 'Another pen, hardly any learning', r: two('A bad mark.') }],
      say: 'Change only one of the two.', why: 'With both, the marks are good in both stories. Leave out one of the two, and the stories differ.' },

    { id: 'shower', idea: 'Look at the water before it reaches the shower head.', setting: 'repairs', pic: 'shower', names: 1, law: { id: 'narrow' },
      text: 'For a week, only little water has come out of {A}’s shower.', ask: 'What should {A} try?', sides: ['The shower head is full of dirt.', 'Too little water comes to the bathroom.'],
      split: [{ q: 'Open the tap next to the shower', r: ['Strong water.', 'Weak water.'] }, { q: 'Take the shower head off', r: ['Strong water.', 'Weak water.'] }], same: [{ q: 'Try the shower with the hot water off', r: two('Weak water.') }, { q: 'Turn the shower on all the way', r: two('Weak water.') }, { q: 'Hold the shower head higher', r: two('Weak water.') }],
      say: 'Leave the shower head out of it.', why: 'With the shower head the water is weak in both stories. Without it, you see what the pipe gives.' },

    { id: 'bill', idea: 'A bill is price times units; look at each alone.', setting: 'money', names: 1, law: { id: 'two' },
      text: '{A}’s bill for water is twice as high as last year.', ask: 'What should {A} look at?', sides: ['The price went up.', '{A} used more water.'],
      split: [{ q: 'How much water did {A} use each year?', r: ['The same.', 'Twice as much.'] }, { q: 'What did 100 litres cost each year?', r: ['Twice as much.', 'The same.'] }], same: [{ q: 'How high is the sum at the end of each bill?', r: two('Twice as high now.') }, { q: 'In which month of the year did each bill come?', r: two('In March.') }, { q: 'Who sent the two bills?', r: two('The same office.') }],
      say: 'Price and water, each alone.', why: 'A bill is the price times the water used. Look at one of the two alone.' },

    { id: 'clock', idea: 'Two clocks that differ need a third.', setting: 'travel', pic: 'clocks', names: 1,
      text: '{A}’s watch says 8:05. The clock at the station says 8:00.', ask: 'What tells {A} which one is right?', sides: ['The watch is right.', 'The station clock is right.'],
      split: [{ q: 'Look at the time on {A}’s phone', r: ['8:05.', '8:00.'] }, { q: 'Ask somebody else for the time', r: ['“Five past eight.”', '“Eight o’clock.”'] }], same: [{ q: 'Look at both clocks again later', r: two('Five minutes apart.') }, { q: 'Hold the watch to the ear', r: two('It ticks.') }, { q: 'Look at the station clock from behind', r: two('The same time.') }],
      say: 'Ask a third clock.', why: 'Two clocks that differ can’t tell you which one is wrong. A third one can.' },

    { id: 'wetstreet', idea: 'Rain falls on roofs, too.', setting: 'home', pic: 'weather', names: 1,
      text: 'In the morning the street in front of {A}’s house is wet.', ask: 'Where should {A} look?', sides: ['It rained in the night.', 'A cleaning car made it wet.'],
      split: [{ q: 'At the roof of {A}’s house', r: ['Wet.', 'Dry.'] }, { q: 'At the chairs in the garden behind the house', r: ['Wet.', 'Dry.'] }], same: [{ q: 'At the street in front of the next house', r: two('Wet.') }, { q: 'At the street again, from a window', r: two('Wet.') }, { q: 'At the wheels of a car that drives by', r: two('Wet.') }, { q: 'At the street once more', r: two('Wet.') }],
      say: 'Rain makes everything wet.', why: 'Both make the street wet. But only rain makes the roofs and the garden wet.' },

    { id: 'wifi', idea: 'What was there before the new thing can’t come from it: look at the time before.', setting: 'home', pic: 'tablet', names: 1,
      text: 'On Monday {A} put the wifi box behind the sofa. On Tuesday, {A}’s film stops again and again.', ask: 'What tells {A} if the sofa is the reason?', sides: ['It’s the new place.', 'It was like that before.'],
      split: [{ q: 'Ask at home: did films stop last week or not?', r: ['“No, never.”', '“Yes, every day.”'] }, { q: 'Look up how fast the wifi was on Sunday', r: ['Fast.', 'Slow.'] }], same: [{ q: 'Try the film on the other tablet', r: two('It stops, too.') }, { q: 'Turn the sound off and watch on', r: two('It stops again.') }, { q: 'Look up how fast the wifi is now', r: two('Slow.') }, { q: 'Look if the box is still behind the sofa', r: two('It is.') }],
      say: 'Look at the days before.', why: 'Now the film stops in both stories. If it stopped last week, too, the new place isn’t the reason.' },

    { id: 'shoes', idea: 'Only what is underneath the shoe makes the rule say yes or no.', setting: 'sport', pic: 'shoes', names: 1, n: 4, law: { id: 'key', holds: [1, 0, 0, 0], breaks: { 1: 'The rule of the hall stays as it is.', 2: 'Nothing gets more or fewer.', 3: 'No lamp here.' } },
      text: 'Sports hall rule: shoes must be white underneath, on top they can have any colour. {A} asks: “May I play in my new shoes?”', ask: 'What do you ask {A} first?', sides: ['{A} may play.', '{A} may not play.'],
      split: [{ q: 'What colour are they underneath?', r: ['“White.”', '“Black.”'] }, { q: 'Can you turn one over and show me?', r: ['It is white.', 'It is black.'] }], same: [{ q: 'What colour are your new shoes on top?', r: two('“Red.”') }, { q: 'What do you want to play?', r: two('“Basketball.”') }, { q: 'How long have you had these shoes?', r: two('“One week.”') }],
      say: 'Only underneath counts.', why: 'Only the colour underneath decides. On top, any colour is fine.' }
  ]);
})();
