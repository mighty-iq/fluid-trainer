/* Twenty everyday cases: data only. The fields are explained in js/cases/cases.js. Made-up people, no brands, nothing about illness, politics or religion.
   Every case must hold for a grown-up who argues back: only one fact sinks a claim, only one check tells two stories apart. */
(function () {
  'use strict';
  const C = globalThis.TR.cases;
  const DISHES = ['pumpkin soup', 'lentil stew', 'rice salad', 'bean chili', 'onion tart', 'potato curry', 'mushroom pie', 'noodle soup', 'tomato risotto', 'spinach pie'];

  C.add('bet', [
    { id: 'recipes', idea: 'Three likes can happen to a middling dish; forty-five of fifty can’t.', setting: 'food', law: { id: 'few', open: true }, pick: [[['new', 'old'], DISHES]],
      rows: [{ n: 3, k: 45, N: 50, p: { a: [3, 3], b: [45, 50] }, better: 1, impulse: 0 }, { n: 2, k: 36, N: 40, p: { a: [2, 2], b: [36, 40] }, better: 1, impulse: 0 }, { n: 4, k: 54, N: 60, p: { a: [4, 4], b: [54, 60] }, better: 1, impulse: 0 }],
      script: { row: 0, words: ['lentil stew', 'onion tart'] },
      text: 'Guests tonight. You made the {new} for the first time last week: {n} of {n} friends liked it. The {old} is an old favourite: {k} of {N} people liked it.', ask: 'Which one do you cook?', opts: ['The {new}', 'The {old}'],
      world: { model: 'few', view: 'scale', range: [0, 1], axis: ['few like it', 'everybody likes it'], cap: 'A hundred evenings: which one did better?' },
      say: '{n} of {n} can be luck. {k} of {N} can’t.', why: 'A middling dish can please {n} friends too. After {N} people you know what you have.', miss: 'The {new} won only {x} of a hundred evenings.' },

    { id: 'schools', idea: 'Tiny groups swing most, so they sit at both ends of every list.', setting: 'school', law: { id: 'few' },
      rows: [{ w: 3, end: 'last', below: 'below', p: { size: [15, 900], end: 'last' }, better: 0, impulse: 1 }, { w: 1, end: 'first', below: 'above', p: { size: [15, 900], end: 'first' }, better: 0, impulse: 0, turned: true }],
      text: 'A hundred schools took the same test. Fifty are tiny, with 15 pupils each. Fifty are huge, with 900 each. One school came {end}, {below} all the others.', ask: 'What kind of school was that, more likely?', opts: ['A tiny one', 'A huge one'],
      world: { model: 'few', view: 'scale', range: [0.08, 0.92], axis: ['low average', 'high average'], unit: 'of the {end} ten', cap: 'A hundred schools. Each dot is the average of one' },
      say: 'A few pupils swing a tiny school, up or down.', why: 'In a tiny school a few pupils swing the average. So both ends of the list are tiny.', miss: 'Not one huge school is among the {end} ten.' },

    { id: 'weather', idea: 'Thirty tries are enough when the gap is wide: more tries alone don’t win.', setting: 'news', law: { id: 'few' },
      rows: [{ k: 28, n: 30, K: 230, N: 330, p: { a: [28, 30], b: [230, 330] }, better: 0, impulse: 0, turned: true }, { k: 27, n: 30, K: 210, N: 320, p: { a: [27, 30], b: [210, 320] }, better: 0, impulse: 0, turned: true }],
      text: 'Two weather pages. The blue one has run for a month: it was right on {k} of {n} days. The green one has run for a year: right on {K} of {N} days.', ask: 'Which page do you ask about tomorrow?', opts: ['The blue page', 'The green page'],
      world: { model: 'few', view: 'scale', range: [0.4, 1], axis: ['often wrong', 'always right'], cap: 'A hundred months: which one was right more often?' },
      say: 'A month is enough here. The long record is worse.', why: '{k} of {n} can’t be luck alone. And {N} days only show more surely who is worse.', miss: 'The green page won only {x} of a hundred months.' },

    { id: 'darts', idea: 'After a record day most people fall back to their usual score.', setting: 'sport', law: { id: 'few' }, names: 2,
      rows: [{ w: 2, u: 43, t: 58, o: 51, p: { a: [43, 58, 5], b: [51, 51, 3] }, better: 1, impulse: 0 }, { w: 1, u: 54, t: 63, o: 46, p: { a: [54, 63, 5], b: [46, 46, 3] }, better: 0, impulse: 0, turned: true, why: 'After a record day {A} falls back to about {u}. That still beats {B}.', say: '{A} falls back to about {u}, and is still ahead.', miss: '{B} was ahead on only {x} of a hundred days.' }],
      text: 'On most days {A} scores about {u} points at darts. Today it was {t}, a record. {B} scored {o} today, as nearly always. Tomorrow both throw again.', ask: 'Who scores more tomorrow?', opts: ['{A}', '{B}'],
      world: { model: 'drift', view: 'scale', range: [26, 72], flag: true, axis: ['few points', 'many points'], cap: 'A hundred tomorrows. The line is today’s score' },
      say: 'After a record day most people fall back.', why: 'One great day changes little. The next day most people are back near their usual score.', miss: '{A} was ahead on only {x} of a hundred days.' },

    { id: 'workshop', idea: 'The worse number comes from the harder jobs.', setting: 'repairs', law: { id: 'other' }, names: 2,
      rows: [{ w: 2, f: 19, p: { n: [[96, 4], [40, 60]], ok: [[0.82, 0.5], [0.95, 0.2]], mine: 0 }, better: 1, impulse: 0 }, { w: 1, f: 13, p: { n: [[96, 4], [40, 60]], ok: [[0.82, 0.5], [0.65, 0.4]], mine: 0 }, better: 0, impulse: 0, turned: true, why: '{B} gets the harder jobs. But with flat tyres alone, {A} is ahead as well.', say: 'With flat tyres alone, {A} is still ahead.', miss: '{B} has only {x} of a hundred flat tyres ready.' }],
      text: 'Your bike has a flat tyre. {A} gets hardly anything else and has 8 of 10 bikes ready the next day. {B} gets mostly wrecks: 5 of 10 are ready, but {f} of 20 flat tyres.', ask: 'Where do you take your bike?', opts: ['To {A}', 'To {B}'],
      world: { model: 'cause', view: 'split', kinds: ['flat tyres', 'wrecks'], cap: 'A hundred bikes each. Full: ready next day' },
      say: 'With flat tyres alone, {B} is ahead.', why: 'The wrecks pull {B} down. Look at flat tyres alone, and {B} is ahead.', miss: '{A} has only {x} of a hundred flat tyres ready.' },

    { id: 'lamp', idea: 'A few false alarms among many outnumber the real thing when that is rare.', setting: 'home', names: 1,
      rows: [{ w: 2, v: 2, c: 40, p: { n: [2, 40], sets: [1, 0.2] }, better: 1, impulse: 0 }, { w: 1, v: 12, c: 10, p: { n: [12, 10], sets: [1, 0.2] }, better: 0, impulse: 0, why: 'One cat in five makes two cats an evening, against twelve visitors.', say: 'Two cats an evening, and twelve visitors.', miss: 'It was a cat only {x} times out of a hundred.' }],
      text: 'The lamp over the door of {A} goes on for every visitor, and for one cat in five. On a usual evening {v} visitors come by, and {c} cats. The lamp goes on.', ask: 'Who is out there? Place your bet.', opts: ['A visitor', 'A cat'],
      world: { model: 'start', view: 'piles', glyph: ['person', 'cat'], cap: 'The lamp goes on a hundred times' },
      say: 'Eight cats an evening, and only two visitors.', why: 'One cat in five is still eight cats an evening, against two visitors.', miss: 'It was a visitor only {x} times out of a hundred.' },

    { id: 'voucher', idea: 'A share of the full price is more than a share of what is left.', setting: 'shopping', law: { id: 'order', open: true, holds: [1, 0, 0, 1], breaks: { 1: 'Both touch the whole price.', 2: 'Nothing goes away here.' } },
      rows: [{ x0: 100, off: 20, part: 'a quarter', e0: 60, e1: 55, q0: 80, p: { price: 100, off: 20, part: [1, 4] }, better: 1, impulse: 0 }, { x0: 160, off: 40, part: 'a quarter', e0: 90, e1: 80, q0: 120, p: { price: 160, off: 40, part: [1, 4] }, better: 1, impulse: 0 }, { x0: 100, off: 30, part: 'half', e0: 35, e1: 20, q0: 70, p: { price: 100, off: 30, part: [1, 2] }, better: 1, impulse: 0 }],
      script: { row: 0 },
      text: 'Shoes cost {x0}. You have a voucher for {off} off, and today everything is {part} off. At the till you may choose which one comes first.', ask: 'What do you say?', opts: ['First the {off} off', 'First {part} off'],
      world: { model: 'order', view: 'cuts', cap: 'A hundred prices: which way costs less?' },
      say: '{e1}, not {e0}: {part} off the full price is more.', why: '{Part} of {x0} is more than {part} of {q0}. So the voucher comes last.', miss: 'That way you pay {e0}. The other way it’s {e1}.' },

    { id: 'suitcases', idea: 'Moving things from bag to bag never changes what both weigh together.', setting: 'travel', names: 2, law: { id: 'never', holds: [1, 1, 0, 0], breaks: { 2: 'Things go across. Nothing has to come back.', 3: 'Nothing is split.' } },
      rows: [{ w: 3, a: 26, b: 17, s: 43, p: { a: 26, b: 17, max: 20 }, better: 1, impulse: 0 }, { w: 2, a: 24, b: 19, s: 43, p: { a: 24, b: 19, max: 20 }, better: 1, impulse: 0 }, { w: 4, a: 29, b: 9, s: 38, p: { a: 29, b: 9, max: 20 }, better: 0, impulse: 0, turned: true, why: 'Moving things never changes the sum. It is {s} kilos, and two bags may hold 40.', say: '{s} kilos together, and two bags may hold 40.', miss: 'With {s} kilos together, all hundred got through.' }],
      text: 'At the airport each bag may weigh 20 kilos. The bag of {A} weighs {a}, the bag of {B} {b}. They kneel down and move things across. Nothing may stay behind.', ask: 'Do both bags get through?', opts: ['Yes, both do', 'No, one doesn’t'],
      world: { model: 'sum', view: 'bags', cap: 'A hundred pairs of bags, packed again' },
      say: 'It stays {s} kilos together. Allowed are 40.', why: 'Moving things never changes the sum: {s} kilos, and two bags may hold only 40.', miss: 'Still {s} kilos. None of the hundred got through.' }
  ]);

  C.add('objection', [
    { id: 'friday', idea: 'An hour moved is not an hour gone.', setting: 'work', names: 1, law: { id: 'never', holds: [1, 0, 0, 1], breaks: { 1: 'One piece of time became four.', 2: 'An hour moves. Nothing comes back for it.' } },
      rows: [{ q: 'a quarter of an hour', sum: 'an hour' }, { q: 'ten minutes', sum: 'forty minutes' }, { q: 'five minutes', sum: 'twenty minutes' }],
      text: 'From May on, the office where {A} works closes {sum} earlier on Fridays.', claim: 'So {A} works {sum} less a week!', ask: 'Which fact sinks that? Or does it stand?',
      sink: 'On the other four days it closes {q} later.', idle: ['On the other four days lunch is {q} later.', 'On Fridays the canteen closes earlier too, right after lunch.', 'On Fridays hardly anybody calls the office after lunch.', 'On Mondays the first meeting starts at nine, as before.', 'The office is on the third floor of an old post office.'],
      say: 'Four times {q}: it only moved.', why: 'Nothing went away, it moved: four times {q} on the other days make {sum}.' },

    { id: 'planner', idea: 'They were ahead before the app came.', setting: 'school', names: 1, law: { id: 'other' }, stands: 0.36,
      rows: [{ app: 'planner app' }, { app: 'timer app' }, { app: 'quiz app' }],
      text: 'At the school of {A}, the pupils who use the {app} have better grades than the others.', claim: 'The app does that!', ask: 'Which fact sinks that? Or does it stand?',
      sink: 'Before the app came out, the same pupils were already ahead.', help: 'Before the app came out, the same pupils were no better.', idle: ['Before the app came out, some teachers tried it for a week.', 'The app came out at the start of the last school year.', 'The app tells them three days before that a test is coming.', 'Most of them open the app on the bus on the way to school.', 'The app costs nothing, and it works on every old phone.'],
      say: 'They were ahead before the app came.', why: 'Look at them without the app: they were ahead already. So the lead doesn’t come from the app.', whyStands: 'Without the app they were no better, with it they are. None of the four facts speaks against the app.' },

    { id: 'laps', idea: 'After a very bad day it goes up anyway.', setting: 'sport', pic: 'ball', names: 1, law: { id: 'other' }, stands: 0.36,
      rows: [{ bad: '0:6', next: '2:1' }, { bad: '1:7', next: '1:0' }, { bad: '0:5', next: '3:2' }],
      text: 'The team of {A} lost {bad}. The coach made them all run twenty laps. A week later they won {next}.', claim: 'The laps did it!', ask: 'Which fact sinks that? Or does it stand?',
      sink: 'After the last five big defeats they won too, without laps.', help: 'After the last five big defeats they lost again, without laps.', idle: ['The coach ran all of the twenty laps together with the team.', 'After the laps two players sat down and drank a lot of water.', 'The coach used to be a player and has trained teams for years.', 'Nobody in the team was happy about the laps, and they said so.', 'The team trains twice a week, always early in the evening.'],
      say: 'Five times they came back without any laps.', why: 'After a very bad day the next one is usually better anyway. Five times it was, without a single lap.', whyStands: 'Without laps they went on losing, with laps they won. None of the four facts speaks against the laps.' },

    { id: 'film', idea: 'An average of three can be made of fives and ones.', setting: 'news', names: 1, stands: 0.36,
      rows: [{ n: 'two hundred' }, { n: 'three hundred' }, { n: 'five hundred' }],
      text: '{A} reads: {n} people rated the new film. On average it got 3 of 5 stars.', claim: 'So it’s all right. Hardly anybody hates it!', ask: 'Which fact sinks that? Or does it stand?',
      sink: 'Half of them gave it five stars, the other half one star.', help: 'Nearly all of them gave it three stars, a few two or four.', idle: ['Half of them saw it alone, the other half with a friend.', 'Nearly all of them saw it in the first week, in the evening.', 'Four of them came in late, after the film had already begun.', 'The film runs for two hours, with a short break in the middle.', 'The last film by the same people got four stars on average.'],
      say: 'Half love it, half hate it. The middle is empty.', why: 'Three is only the middle between five and one. Nobody gave three stars, and half can’t stand the film.', whyStands: 'Nearly everybody gave three stars, and nobody gave one. Here the average does say what people think.' },

    { id: 'beach', idea: 'Every beach bus stops here, but so may others.', setting: 'travel', pic: 'bus', names: 1, stands: 0.36,
      text: 'Every bus to the beach stops at the school. {A} is waiting there. A bus comes and opens its doors.', claim: 'It stops here, so it goes to the beach!', ask: 'Which fact sinks that? Or does it stand?',
      sink: 'The buses to the harbour stop at the school as well.', help: 'The buses to the beach are the only ones that stop here.', idle: ['The buses to the beach are often late at this time of day.', 'The beach is seven stops away from the stop at the school.', 'The driver waves at {A} and wishes everybody a good day.', 'The first bus to the beach leaves at half past six.', 'The stop at the school has a bench, a roof and a light.'],
      say: 'This one may just as well go to the harbour.', why: 'Every beach bus stops here. That doesn’t make every bus that stops here a beach bus.', whyStands: 'If no other buses stop here, then this one can only be a beach bus.' },

    { id: 'cups', idea: 'Eighteen broken cups say nothing until you know out of how many.', setting: 'shopping', pic: 'cup', names: 1, stands: 0.36,
      rows: [{ b: 18, w0: 8, B0: 900, W0: 100, pb: 'two', pw: 'eight', nb: 2, nw: 8 }, { b: 24, w0: 9, B0: 1200, W0: 150, pb: 'two', pw: 'six', nb: 2, nw: 6 }, { b: 15, w0: 6, B0: 500, W0: 60, pb: 'three', pw: 'ten', nb: 3, nw: 10 }],
      text: '{A} sells blue cups and white cups. Last year {b} blue ones came back broken, and only {w0} white ones.', claim: 'The blue ones break more easily!', ask: 'Which fact sinks that? Or does it stand?',
      sink: 'The shop sold {B0} blue cups and {W0} white ones.', help: 'The shop sold {B0} blue cups and {B0} white ones.', idle: ['The shop pays {W0} cents for every cup, blue or white.', 'The shop has had both colours for three years now.', 'A blue cup costs exactly as much as a white one.', 'Everybody who brought one back got a new cup at once.', 'The cups stand side by side on the same shelf.'],
      say: '{nb} in 100 blue ones broke, and {nw} in 100 white ones.', why: 'Out of a hundred blue cups {pb} broke, out of a hundred white ones {pw}. So the white ones break more easily.', whyStands: 'As many were sold of each, and more of the blue ones broke. So the blue ones do break more easily.' },

    { id: 'timetable', idea: 'On the bus you only meet people who take the bus.', setting: 'news', pic: 'bus', names: 1, stands: 0.36,
      rows: [{ n: 500, y: 460 }, { n: 400, y: 370 }, { n: 600, y: 550 }],
      text: 'On the buses, {A} asked {n} people whether the timetable suits them. {y} said yes.', claim: 'So it suits nearly everybody in town!', ask: 'Which fact sinks that? Or does it stand?',
      sink: 'People whom it doesn’t suit go by car or by bike.', help: 'At {n} front doors in town, just as many said yes.', idle: ['Nobody had to answer more than this one question.', '{A} asked on every day of the week, rain or shine.', 'The timetable has been the same for more than two years.', 'Two students counted the answers, and both got {y}.', 'The answers were printed on the front page of the paper.'],
      say: 'Those it doesn’t suit aren’t on the bus.', why: 'On the bus you only meet people who take it. Those whom the timetable doesn’t suit were never asked.', whyStands: 'At the front doors people with cars and bikes were asked too, and they say the same.' },

    { id: 'cards', idea: 'Three in a row happens to everybody once in a while.', setting: 'friends', law: { id: 'few' }, names: 1, stands: 0.36,
      text: 'Four friends play cards every Thursday. Tonight {A} has won three games in a row.', claim: '{A} is simply the best of the four!', ask: 'Which fact sinks that? Or does it stand?',
      sink: 'All year long, all four have won about equally often.', help: 'All year long, {A} has won more than the others together.', idle: ['All year long, they have missed only two Thursdays.', 'Tonight they have been playing since half past seven.', 'The other three want to play at least one more game.', 'They have known each other since they were ten years old.', 'Nobody has looked at a phone since the first game.'],
      say: 'A whole year says more than one evening.', why: 'Three wins in a row happen to everybody now and then. A whole year of games says more than one evening.', whyStands: 'One evening alone would say little. But the whole year says the same.' }
  ]);

  C.add('settle', [
    { id: 'ticket', idea: 'Where it was bought decides which rule counts.', setting: 'travel', pic: 'train', names: 1, n: 4, law: { id: 'key', holds: [1, 0, 0, 0], breaks: { 1: 'The two rules stay as they are.', 2: 'Nothing gets more or fewer.', 3: 'No lamp here.' } },
      script: { names: ['Kofi'] },
      text: 'Tickets from the website can go back at any time. Tickets from the machine can’t. {A} asks: “Do I get my money back?” You may ask one question.', ask: 'Which one do you ask?', sides: ['The money comes back.', 'The money is gone.'],
      split: [{ q: 'Where did you buy it?', r: ['On the website.', 'At the machine.'] }], same: [{ q: 'When do you want to leave?', r: ['In an hour.', 'In an hour.'] }, { q: 'How much did you pay?', r: ['Forty.', 'Forty.'] }, { q: 'How far did you want to go?', r: ['Three stops.', 'Three stops.'] }],
      say: 'Where it was bought decides. Nothing else does.', why: 'The place where {A} bought it decides which rule counts. “At any time” means that the hour doesn’t matter.' },

    { id: 'fee', idea: 'Two things changed together. Change one of them.', setting: 'money', names: 1, law: { id: 'key', holds: [1, 0, 0, 0], breaks: { 1: 'The rule stays the same.', 2: 'Nothing gets more or fewer.', 3: 'No lamp here.' } },
      text: 'Twice {A} got cash from another bank’s machine, on Sundays, and paid a fee. Twice {A} went to the machine of the own bank, on Mondays, and paid nothing.', ask: 'Which try settles it?', sides: ['Sundays cost a fee.', 'Other banks cost a fee.'],
      split: [{ q: 'The own bank, on a Sunday', r: ['A fee.', 'No fee.'] }, { q: 'The other bank, on a Monday', r: ['No fee.', 'A fee.'] }], same: [{ q: 'The other bank, on a Sunday', r: ['A fee.', 'A fee.'] }, { q: 'The own bank, on a Monday', r: ['No fee.', 'No fee.'] }, { q: 'The other bank, on a Sunday evening', r: ['A fee.', 'A fee.'] }, { q: 'The own bank, on a Tuesday', r: ['No fee.', 'No fee.'] }],
      say: 'Only one thing changed, and the two stories part.', why: 'Day and bank always changed together. Change only one of them, and you see which of the two decides.' },

    { id: 'phone', idea: 'Take the suspect away and leave the rest as it is.', setting: 'health', names: 1, law: { id: 'other' },
      text: 'For a week {A} has left the phone in the kitchen at night, and falls asleep sooner. It is also the first week of the holidays.', ask: 'Which week settles it?', sides: ['It’s the phone.', 'It’s the holidays.'],
      split: [{ q: 'Holidays, phone beside the bed', r: ['Late again.', 'Still sooner.'] }, { q: 'School again, phone in the kitchen', r: ['Still sooner.', 'Late again.'] }], same: [{ q: 'Holidays, phone in the kitchen', r: ['Still sooner.', 'Still sooner.'] }, { q: 'School again, phone beside the bed', r: ['Late again.', 'Late again.'] }, { q: 'Holidays, phone in the living room', r: ['Still sooner.', 'Still sooner.'] }, { q: 'School again, phone under the bed', r: ['Late again.', 'Late again.'] }],
      say: 'Only one thing changed, and the two stories part.', why: 'Phone and holidays came together. Change only one of them, and you see which of the two did it.' },

    { id: 'cake', idea: 'Look where a dog and a person leave different marks.', setting: 'food', pic: 'cake', names: 1,
      text: 'Half of the cake is gone. It stood on the low table. Only {A} and the dog were at home.', ask: 'Which look settles it?', sides: ['{A} ate it.', 'The dog ate it.'],
      split: [{ q: 'What does the edge of the cake look like?', r: ['Cut.', 'Torn.'] }, { q: 'What does the knife in the drawer look like?', r: ['Sticky.', 'Clean.'] }], same: [{ q: 'What does the floor under the table look like?', r: ['Crumbs.', 'Crumbs.'] }, { q: 'What does the plate under the cake look like?', r: ['Half empty.', 'Half empty.'] }, { q: 'What does the door of the room look like?', r: ['Open.', 'Open.'] }, { q: 'What does the top of the table look like?', r: ['Crumbs.', 'Crumbs.'] }],
      say: 'People cut, dogs don’t. Crumbs fall either way.', why: 'Crumbs fall whoever eats. But only a person uses a knife, so that is where the two stories part.' }
  ]);
})();
