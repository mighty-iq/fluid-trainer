/* Twenty everyday cases: data only. The fields are explained in js/cases/cases.js. Made-up people, no brands, nothing about illness, politics or religion.
   Words that everybody knows after a few years of English at school, at most about thirty before the question, and a picture that takes no side.
   Every case must hold for a grown-up who argues back: only one fact shows that a claim is wrong, only one check tells two stories apart. */
(function () {
  'use strict';
  const C = globalThis.TR.cases;
  const DISHES = ['soup', 'pizza', 'pasta', 'salad', 'curry', 'fish'];

  C.add('bet', [
    { id: 'recipes', idea: 'Three likes can be luck; forty-five of fifty can’t.', setting: 'food', pic: 'dishes', law: { id: 'few', open: true }, pick: [[['new', 'old'], DISHES]],
      rows: [{ n: 3, k: 45, N: 50, p: { a: [3, 3], b: [45, 50] }, better: 1, impulse: 0 }, { n: 2, k: 36, N: 40, p: { a: [2, 2], b: [36, 40] }, better: 1, impulse: 0 }, { n: 4, k: 54, N: 60, p: { a: [4, 4], b: [54, 60] }, better: 1, impulse: 0 }],
      script: { row: 0, words: ['soup', 'pizza'] },
      text: 'Friends come tonight. You often make {old}: {k} of {N} people liked it. The {new} is new: {n} of {n} people liked it.', ask: 'Which one do you cook?', opts: ['The {new}', 'The {old}'], best: ['The {new}', 'The {old}'],
      world: { model: 'few', view: 'bars', range: [0, 1], of: 100, bar: 'How many of 100 people like it', cap: 'One dot is one evening. It goes to what more people liked.' },
      say: '{n} of {n} can be luck.', why: '{n} people can like it by luck. {N} people hardly can.', miss: 'The {new} won only {x} of a hundred evenings.' },

    { id: 'schools', idea: 'Small groups swing most, so they sit at both ends of every list.', setting: 'school', law: { id: 'few' },
      rows: [{ w: 3, end: 'last', below: 'below', p: { size: [15, 900], end: 'last' }, better: 0, impulse: 1 }, { w: 1, end: 'first', below: 'above', p: { size: [15, 900], end: 'first' }, better: 0, impulse: 0, turned: true }],
      text: '100 schools took the same test. 50 are small, with 15 students. 50 are big, with 900. One school came {end}, {below} all the others.', ask: 'Was it a small or a big school?', opts: ['A small one', 'A big one'], best: ['A small one', 'A big one'],
      world: { model: 'few', view: 'scale', range: [0.08, 0.92], axis: ['bad result', 'good result'], unit: 'of {end} 10', cap: 'One dot is one school.' },
      say: '15 people are few.', why: 'With only 15 students, a few of them change the result a lot.', miss: 'Of the {end} ten schools, not one is big.' },

    { id: 'weather', idea: 'Thirty tries are enough when the gap is wide: more tries alone don’t win.', setting: 'news', pic: 'weather', law: { id: 'few' },
      rows: [{ k: 28, n: 30, K: 230, N: 330, p: { a: [28, 30], b: [230, 330] }, better: 0, impulse: 0, turned: true }, { k: 27, n: 30, K: 210, N: 320, p: { a: [27, 30], b: [210, 320] }, better: 0, impulse: 0, turned: true }],
      text: 'Two weather apps. The blue one is new: it was right on {k} of {n} days. The green one is old: it was right on {K} of {N} days.', ask: 'Which app do you ask about tomorrow?', opts: ['The blue app', 'The green app'], best: ['The blue app', 'The green app'],
      world: { model: 'few', view: 'bars', range: [0, 1], of: 100, bar: 'On how many of 100 days it is right', cap: 'One dot is one month. It goes to the app that was right more often.' },
      say: '{k} of {n} is no luck.', why: '{k} of {n} is no luck, and {K} of {N} is worse.', miss: 'The green app won only {x} of a hundred months.' },

    { id: 'darts', idea: 'After a record day most people fall back to their usual score.', setting: 'sport', law: { id: 'few' }, names: 2,
      rows: [{ w: 2, u: 43, t: 58, o: 51, p: { a: [43, 58, 5], b: [51, 51, 3] }, better: 1, impulse: 0 }, { w: 1, u: 54, t: 63, o: 46, p: { a: [54, 63, 5], b: [46, 46, 3] }, better: 0, impulse: 0, turned: true, say: 'On a normal day, too.', why: 'The record won’t come back, but on a normal day {A} is better, too.', miss: '{B} was better on only {x} of a hundred days.' }],
      text: '{A} and {B} play darts. {A} gets about {u} points on most days. Today it was {t}, a record! {B} gets about {o} every day.', ask: 'Who gets more points tomorrow?', opts: ['{A}', '{B}'], best: ['{A}', '{B}'],
      world: { model: 'drift', view: 'bars', range: [0, 75], flag: true, bar: 'Points', cap: 'One dot is one day. It goes to who got more points. Dashed: today.' },
      say: 'A record doesn’t come back.', why: 'After a record day, most people are back at their normal points.', miss: '{A} was better on only {x} of a hundred days.' },

    { id: 'workshop', idea: 'The worse number comes from the harder jobs.', setting: 'repairs', law: { id: 'other' }, names: 2,
      rows: [{ w: 2, f: 19, p: { n: [[96, 4], [40, 60]], ok: [[0.82, 0.5], [0.95, 0.2]], mine: 0 }, better: 1, impulse: 0 }, { w: 1, f: 13, p: { n: [[96, 4], [40, 60]], ok: [[0.82, 0.5], [0.65, 0.4]], mine: 0 }, better: 0, impulse: 0, turned: true, say: 'With flat tyres, too.', why: '{B} gets the harder jobs, but {A} is better with flat tyres, too.', miss: '{B} has only {x} of a hundred flat tyres ready.' }],
      text: 'Your bike has a flat tyre. {A} fixes 8 of 10 bikes the same day, mostly flat tyres. {B} fixes 5 of 10: mostly broken bikes, but {f} of 20 flat tyres.', ask: 'Where do you take your bike?', opts: ['To {A}', 'To {B}'], best: ['{A}', '{B}'],
      world: { model: 'cause', view: 'split', kinds: ['flat tyres', 'broken bikes'], cap: 'One dot is one bike. Full: ready the same day.' },
      say: 'Look only at flat tyres.', why: '{B} gets the harder jobs. Look only at flat tyres, and {B} is better.', miss: '{A} has only {x} of a hundred flat tyres ready.' },

    { id: 'lamp', idea: 'A few false alarms among many outnumber the real thing when that is rare.', setting: 'home', names: 1,
      rows: [{ w: 2, v: 2, c: 40, p: { n: [2, 40], sets: [1, 0.2] }, better: 1, impulse: 0 }, { w: 1, v: 12, c: 10, p: { n: [12, 10], sets: [1, 0.2] }, better: 0, impulse: 0, say: '12 visitors, 2 cats.', why: '1 cat in 5 makes only 2 cats an evening, and 12 visitors come.', miss: 'It was a cat only {x} times out of a hundred.' }],
      text: 'The lamp at {A}’s door goes on for every visitor, and for 1 cat in 5. Every evening {v} visitors and {c} cats come by. Now the lamp goes on.', ask: 'Who is at the door?', opts: ['A visitor', 'A cat'], best: ['A visitor', 'A cat'],
      world: { model: 'start', view: 'piles', glyph: ['person', 'cat'], cap: 'The lamp goes on a hundred times. Who was it?' },
      say: '8 cats, 2 visitors.', why: '1 cat in 5 makes 8 cats an evening, and only 2 visitors come.', miss: 'It was a visitor only {x} times out of a hundred.' },

    { id: 'voucher', idea: 'A share of the full price is more than a share of what is left.', setting: 'shopping', law: { id: 'order', open: true, holds: [1, 0, 0, 1], breaks: { 1: 'Both touch the whole price.', 2: 'Nothing goes away here.' } },
      rows: [{ x0: 100, off: 20, part: 'a quarter', e0: 60, e1: 55, q0: 80, p: { price: 100, off: 20, part: [1, 4] }, better: 1, impulse: 0 }, { x0: 160, off: 40, part: 'a quarter', e0: 90, e1: 80, q0: 120, p: { price: 160, off: 40, part: [1, 4] }, better: 1, impulse: 0 }, { x0: 100, off: 30, part: 'half', e0: 35, e1: 20, q0: 70, p: { price: 100, off: 30, part: [1, 2] }, better: 1, impulse: 0 }],
      script: { row: 0 },
      text: 'Shoes cost {x0}. You have a card for {off} off, and today everything is {part} off. You may choose which one comes first.', ask: 'What comes first?', opts: ['First {off} off', 'First {part} off'], best: ['First {off} off', 'First {part} off'], won: 'is cheaper.',
      world: { model: 'order', view: 'cuts', cap: 'The same two cuts, one after the other. Dashed: what is gone.' },
      say: '{e1}, not {e0}.', why: '{Part} of {x0} is more than {part} of {q0}.', miss: 'That way you pay {e0}. The other way it’s {e1}.' },

    { id: 'suitcases', idea: 'Moving things from bag to bag never changes what both weigh together.', setting: 'travel', names: 2, law: { id: 'never', holds: [1, 1, 0, 0], breaks: { 2: 'Things go across. Nothing has to come back.', 3: 'Nothing is split.' } },
      rows: [{ w: 3, a: 26, b: 17, s: 43, p: { a: 26, b: 17, max: 20 }, better: 1, impulse: 0 }, { w: 2, a: 24, b: 19, s: 43, p: { a: 24, b: 19, max: 20 }, better: 1, impulse: 0 }, { w: 4, a: 29, b: 9, s: 38, p: { a: 29, b: 9, max: 20 }, better: 0, impulse: 0, turned: true, say: 'It’s {s} kilos together.', why: 'Together it’s {s} kilos, and two bags may have 40.', miss: 'With {s} kilos together, all hundred did it.' }],
      text: 'At the airport, each bag may have 20 kilos. {A}’s bag has {a}, {B}’s bag has {b}. They move things from one bag to the other.', ask: 'Can both bags be light enough?', opts: ['Yes, both', 'No, not both'], best: ['“Yes”', '“No”'],
      world: { model: 'sum', view: 'bags', cap: 'One dot is two people who try it.' },
      say: 'It stays {s} kilos.', why: 'Together it stays {s} kilos, and two bags may have only 40.', miss: 'It stays {s} kilos together. Nobody of the hundred did it.' }
  ]);

  const WRONG = 'Which fact shows that this is wrong?';
  C.add('objection', [
    { id: 'friday', idea: 'An hour moved is not an hour gone.', setting: 'work', names: 1, law: { id: 'never', holds: [1, 0, 0, 1], breaks: { 1: 'One piece of time became four.', 2: 'An hour moves. Nothing comes back for it.' } },
      rows: [{ q: 'a quarter of an hour', sum: 'an hour' }, { q: 'ten minutes', sum: 'forty minutes' }, { q: 'five minutes', sum: 'twenty minutes' }],
      text: 'From May on, {A}’s office closes {sum} earlier on Fridays.', claim: 'So {A} works {sum} less a week!', ask: WRONG,
      sink: 'On the other four days it closes {q} later.', idle: ['On the other four days lunch is {q} later.', 'On Fridays nobody calls the office any more after lunch time.', 'On Mondays the first meeting of the week starts at nine.', 'The office is on the third floor of an old house.', 'On Fridays most people there come to work by bike.'],
      say: 'Four times {q}: it only moved.', why: 'The time isn’t gone, it moved: four times {q} on the other days make {sum}.' },

    { id: 'planner', idea: 'They were better before the app came.', setting: 'school', names: 1, law: { id: 'other' }, stands: 0.36,
      rows: [{ app: 'homework app' }, { app: 'maths app' }, { app: 'reading app' }],
      text: 'At {A}’s school, students who use the {app} get better grades than the others.', claim: 'The app makes them better!', ask: WRONG,
      sink: 'Before the app came out, the same students were better, too.', help: 'Before the app came out, the same students were no better.', idle: ['Before the app came out, some teachers tried it for a week.', 'The app came out at the start of the last school year.', 'The app tells them three days before that a test is coming.', 'Most of them open the app on the bus on their way to school.', 'The app is free, and it also works on very old phones.'],
      say: 'They were better before the app, too.', why: 'They were better before the app came out. So the app isn’t the reason.', whyStands: 'Before the app they were no better, with the app they are. Nothing here speaks against the app.' },

    { id: 'laps', idea: 'After a very bad day it goes up anyway.', setting: 'sport', pic: 'ball', names: 1, law: { id: 'other' }, stands: 0.36,
      rows: [{ bad: '0:6', next: '2:1' }, { bad: '1:7', next: '1:0' }, { bad: '0:5', next: '3:2' }],
      text: '{A}’s team lost {bad}. The trainer made them run for an hour. The next game they won {next}.', claim: 'The running did it!', ask: WRONG,
      sink: 'After five other bad games they won, too, without running.', help: 'After five other bad games they lost again, without running.', idle: ['The trainer ran with the team for the whole hour, in the rain.', 'After the run two players sat down and drank a lot of water.', 'The trainer was a player, too, for more than ten years.', 'Nobody in the team liked the running, and they said so.', 'The team trains twice a week, always in the evening.'],
      say: 'Five times they won without running.', why: 'After a very bad game the next one is often better. Five times it was, without running.', whyStands: 'Without running they lost again, with running they won. Nothing here speaks against the running.' },

    { id: 'film', idea: 'An average of three can be made of fives and ones.', setting: 'news', pic: 'film', names: 1, stands: 0.36,
      rows: [{ n: 200 }, { n: 300 }, { n: 500 }],
      text: '{A} reads about a new film: {n} people gave it 3 of 5 stars on average.', claim: 'So it’s okay. Nobody hates it!', ask: WRONG,
      sink: 'Half of them gave five stars, the other half gave only one.', help: 'Nearly all of them gave three stars, some gave two or four.', idle: ['Half of them saw it alone, the other half came with a friend.', 'Nearly all of them saw it in the first week.', 'Four of them came too late and missed the start of the film.', 'The film is two hours long, with a short break in the middle.', 'The last film by the same people got four stars.'],
      say: 'Half love it, half hate it.', why: 'Three is only the middle of five and one. Half of the people hate this film.', whyStands: 'Nearly all gave three stars, and nobody gave one. So nobody hates it.' },

    { id: 'beach', idea: 'Every beach bus stops here, but so may others.', setting: 'travel', pic: 'bus', names: 1, stands: 0.36,
      text: 'Every bus to the beach stops at the school. {A} waits there. A bus comes.', claim: 'It stops here, so it goes to the beach!', ask: WRONG,
      sink: 'The buses to the airport stop at the school, too.', help: 'Only the buses to the beach stop at the school.', idle: ['The buses to the beach are often late in the evening.', 'The beach is seven stops away from the school.', 'The driver says hello to {A} and opens the door.', 'The first bus to the beach leaves at half past six.', 'There is a light and a place to sit at the school stop.'],
      say: 'This one may go to the airport.', why: 'All beach buses stop here. But other buses stop here, too, so this may be one of them.', whyStands: 'No other bus stops here. So this one must go to the beach.' },

    { id: 'cups', idea: 'Eighteen broken cups say nothing until you know out of how many.', setting: 'shopping', pic: 'cup', names: 1, stands: 0.36,
      rows: [{ b: 18, w0: 8, B0: 900, W0: 100, nb: 2, nw: 8 }, { b: 24, w0: 9, B0: 1200, W0: 150, nb: 2, nw: 6 }, { b: 15, w0: 6, B0: 500, W0: 60, nb: 3, nw: 10 }],
      text: '{A} sells blue cups and white cups. Last year {b} blue ones came back broken, but only {w0} white ones.', claim: 'The blue ones break more easily!', ask: WRONG,
      sink: 'The shop sold {B0} blue cups and {W0} white ones.', help: 'The shop sold {B0} blue cups and {B0} white ones.', idle: ['The shop pays {W0} cents for every cup, blue or white.', 'The shop has had both colours for three years now.', 'A blue cup costs the same as a white one.', 'Everybody who brought one back got a new one.', 'All the cups stand side by side in the same place.'],
      say: '{nb} in 100 blue ones broke, and {nw} in 100 white ones.', why: 'Of 100 blue cups {nb} broke, of 100 white cups {nw}. So the white ones break more easily.', whyStands: 'The shop sold as many of each, and more blue ones broke. So the blue ones do break more easily.' },

    { id: 'timetable', idea: 'On the bus you only meet people who take the bus.', setting: 'news', pic: 'bus', names: 1, stands: 0.36,
      rows: [{ n: 500, y: 460 }, { n: 400, y: 370 }, { n: 600, y: 550 }],
      text: '{A} asked {n} people on the bus: “Are the bus times good?” {y} said yes.', claim: 'So nearly all people in town like them!', ask: WRONG,
      sink: 'People who don’t like the bus times go by car or by bike.', help: 'At {n} front doors in town, just as many people said yes.', idle: ['{A} asked only this one question and then said thank you.', '{A} asked on every day of the week, also in the rain.', 'The bus times have been the same for more than two years now.', 'Two friends counted the answers twice, and both got {y}.', 'The answers were in the newspaper the next day, on page one.'],
      say: 'Those people aren’t on the bus.', why: 'On the bus you only meet people who take the bus. Nobody asked the others.', whyStands: 'At the front doors {A} asked people with cars, too, and they said the same.' },

    { id: 'cards', idea: 'Three in a row happens to everybody once in a while.', setting: 'friends', law: { id: 'few' }, names: 1, stands: 0.36,
      text: 'Four friends play cards every Thursday. Tonight {A} won three games in a row.', claim: '{A} is the best of the four!', ask: WRONG,
      sink: 'This year, all four have won about the same number of games.', help: 'This year, {A} has won more games than the others together.', idle: ['This year, they have missed only two Thursdays.', 'Tonight they started to play half an hour later than last week.', 'The other three want to play at least one more game tonight.', 'They have known each other since they were ten years old.', 'Nobody has looked at a phone since the first game.'],
      say: 'A whole year says more than one evening.', why: 'Three in a row can happen to everybody. A whole year says more than one evening.', whyStands: 'One evening says little. But the whole year says the same.' }
  ]);

  const FEE = ['It costs 5.', 'It costs 5.'], FREE = ['It’s free.', 'It’s free.'], GOOD = ['Good sleep.', 'Good sleep.'], BAD = ['Bad sleep.', 'Bad sleep.'];
  C.add('settle', [
    { id: 'ticket', idea: 'Where it was bought decides which rule counts.', setting: 'travel', pic: 'train', names: 1, n: 4, law: { id: 'key', holds: [1, 0, 0, 0], breaks: { 1: 'The two rules stay as they are.', 2: 'Nothing gets more or fewer.', 3: 'No lamp here.' } },
      script: { names: ['Kofi'] },
      text: 'Tickets from the website can go back at any time. Tickets from the machine can’t. {A} asks: “Do I get my money back?”', ask: 'What do you ask {A} first?', sides: ['{A} gets the money.', '{A} gets nothing.'],
      split: [{ q: 'Where did you buy it?', r: ['“On the website.”', '“At the machine.”'] }], same: [{ q: 'When do you want to leave?', r: ['“In an hour.”', '“In an hour.”'] }, { q: 'How much did you pay?', r: ['“Forty.”', '“Forty.”'] }, { q: 'How far did you want to go?', r: ['“Three stops.”', '“Three stops.”'] }],
      say: 'Only the place where {A} got it decides.', why: 'Only the place where {A} bought it decides. “At any time” means that the hour doesn’t matter.' },

    { id: 'fee', idea: 'Two things changed together. Change one of them.', setting: 'money', names: 1, law: { id: 'key', holds: [1, 0, 0, 0], breaks: { 1: 'The rule stays the same.', 2: 'Nothing gets more or fewer.', 3: 'No lamp here.' } },
      text: 'Last Sunday {A} took money from another bank’s machine. It cost 5. On Monday {A} took money from the own bank’s machine. It was free.', ask: 'What should {A} try next?', sides: ['Sundays cost 5.', 'Other banks cost 5.'],
      split: [{ q: 'The own bank, on a Sunday', r: ['It costs 5.', 'It’s free.'] }, { q: 'Another bank, on a Monday', r: ['It’s free.', 'It costs 5.'] }], same: [{ q: 'Another bank, on a Sunday', r: FEE }, { q: 'The own bank, on a Monday', r: FREE }, { q: 'Another bank, on a Sunday evening', r: FEE }, { q: 'The own bank, on a Tuesday', r: FREE }],
      say: 'Only one thing changed. Now the stories differ.', why: 'Day and bank changed together. Change only one of them, and you see which one it is.' },

    { id: 'phone', idea: 'Take the suspect away and leave the rest as it is.', setting: 'health', names: 1, law: { id: 'other' },
      text: 'Now {A} leaves the phone in the kitchen at night, and sleeps better. But it is also the first week of the holidays.', ask: 'What should {A} try next?', sides: ['It’s the phone.', 'It’s the holidays.'],
      split: [{ q: 'Holidays, phone beside the bed', r: ['Bad sleep.', 'Good sleep.'] }, { q: 'School again, phone in the kitchen', r: ['Good sleep.', 'Bad sleep.'] }], same: [{ q: 'Holidays, phone in the kitchen', r: GOOD }, { q: 'School again, phone beside the bed', r: BAD }, { q: 'Holidays, phone in the living room', r: GOOD }, { q: 'School again, phone under the bed', r: BAD }],
      say: 'Only one thing changed. Now the stories differ.', why: 'Phone and holidays came together. Change only one of them, and you see which one it is.' },

    { id: 'cake', idea: 'Look where a dog and a person leave different marks.', setting: 'food', pic: 'plate', names: 1,
      text: 'Half of the cake is gone. Only {A} and the dog were at home.', ask: 'Where do you look?', sides: ['{A} ate it.', 'The dog ate it.'],
      split: [{ q: 'What does the rest of the cake look like?', r: ['Cut.', 'Torn by teeth.'] }, { q: 'What does the knife in the kitchen look like?', r: ['Dirty.', 'Clean.'] }], same: [{ q: 'What does the floor under the table look like?', r: ['Dirty.', 'Dirty.'] }, { q: 'What does the plate under the cake look like?', r: ['Half empty.', 'Half empty.'] }, { q: 'What does the door of the room look like?', r: ['Open.', 'Open.'] }, { q: 'What does the top of the table look like?', r: ['Dirty.', 'Dirty.'] }],
      say: 'People use a knife, dogs don’t.', why: 'The floor is dirty in both stories. But only a person uses a knife.' }
  ]);
})();
