/* The ideas of Do the same, with machines. An idea is one sentence that says what there is to find; draw(r, level) makes one puzzle of it or returns null. P.build (js/places/order-machines.js) checks it against every row of cards there is.
   Every height of an idea has one more thing to do than the height before. law.holds / law.breaks answer the four sentences of the law in data/laws.js, in their order. */
(function () {
  'use strict';
  const TR = globalThis.TR, W = TR.worlds.cards, P = TR.places['order.machines'], q = W.quote, name = W.name, range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i), num = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
  /** How strict a draw is. 2: every single run has a lighter row that fits it and is wrong, and whoever takes the nearest card step by step ends wrong. 1: that holds for the first run. 0: any good puzzle. A machine gets half of its tries at 2 and only the last few at 0. */
  let strict = 0; const many = (r, n, f) => { for (let i = 0; i < n; i++) { strict = i < n * 0.5 ? 2 : i < n * 0.85 ? 1 : 0; const p = f(r, i); if (p) return p; } return null; };
  /** The machines of a list are drawn with equal chances, however hard it is to find good numbers for one of them. */
  const each = (r, list, n, f) => { for (const m of r.shuffle(list)) { const p = many(r, n, () => f(m)); if (p) return p; } return null; }, at = (lv, from, ...l) => l[Math.min(l.length - 1, Math.max(0, lv - from))], both = c => `${q([c[0]])} and ${q([c[1]])}`;

  /* ---------- trays: few and always the same, so that the tray gives nothing away ---------- */
  const T = l => l.map(c => [c]), TRAY = {
    plain: T(['+1', '+2', '+3', '-1', 'double', 'halve', 'turn', 'most']),
    some: T(['+1', '-1', 'double', 'halve', 'most', 'odd', 'even', 'ten']),
    tens: T(['+1', '-1', 'double', 'halve', 'most', 'turn', 'odd', 'ten']),
    loop: T(['+1', '+3', '-1', 'double', 'halve', 'most', 'turn', 'again']),
    pocket: T(['+1', '+3', 'double', 'halve', 'most', 'turn', 'keep', 'pocket']),
    lamp: [['on', ['+1', '+3', '-1', 'double', 'halve', 'turn']], ['off', ['+1', '+3', '-1', 'double', 'halve', 'turn']], ...T(['+1', '-1', 'double', 'halve', 'turn', 'most'])]
  };
  /** One number out of each of these lists, all different. */
  const pick = (r, ...pools) => { const l = []; for (const p of pools) { const c = p.filter(x => !l.includes(x)); if (!c.length) return null; l.push(r.pick(c)); } return l.map(x => [x]); };
  const news = (r, a, b) => r.shuffle(range(a, b)), even = (a, b) => range(a, b).filter(x => x % 2 === 0), odd = (a, b) => range(a, b).filter(x => x % 2), out = (cards, x) => W.out(cards, [x]);
  const make = (r, o) => o.runs && P.build(Object.assign({ look: r.int(5), strict }, o));

  const add = (id, lv, say, draw, o) => P.ideas.push(Object.assign({ id, lv, say, draw }, o || {}));
  const ORDER = { holds: [1, 0, 0, 1], breaks: { 1: 'Each card changes every number here.', 2: 'Nothing goes away. Every number comes out again.' } };
  const BACK = { holds: [1, 0, 0, 0], breaks: { 1: 'Nothing looks best here. The cards have opposites.', 2: 'No card is early or late. Only their order counts.', 3: 'Nothing is in the way. The machine runs freely.' } };

  /* ================= one card ================= */
  add('one', [1, 1], 'One run fits more than one card. The second run chooses.', r => each(r, [['+1', 'double', 1], ['double', '+1', 1], ['+2', 'double', 2], ['double', '+2', 2], ['+3', 'double', 3], ['double', '+3', 3], ['halve', '-1', 2], ['-1', 'halve', 2]], 60, ([card, foe, x]) => {
    const y = r.pick(card === 'halve' ? even(6, 18) : range(4, 12)); if (y === x) return null;
    return make(r, { answer: [card], tray: TRAY.plain, runs: [[x], [y]], next: news(r, 5, 20), first: true, trap: [foe], d: 0.3, why: `${both([card, foe])} both turn ${x} into ${out([card], x)}. Only ${q([card])} turns ${y} into ${out([card], y)}.`, win: 'One run fits two cards. Two runs fit one.' });
  }));

  /** Numbers that a sleeping card leaves alone, numbers that wake it, and why. */
  const SLEEPS = {
    turn: { off: [3, 4, 5, 6, 7, 8, 9, 11, 22, 33, 44], on: [12, 13, 14, 15, 16, 21, 23, 24, 31, 32, 35, 41, 42, 45, 51], why: (a, b, x, y) => `${a} and ${b} read the same when you turn them. ${x} doesn’t: it becomes ${y}.` },
    most: { off: range(4, 20), on: [24, 25, 28, 30, 32, 36, 40, 45, 48, 50, 60, 75, 90], why: (a, b, x) => `${a} and ${b} are not over 20, so they stay. ${x} is too big and becomes 20.` },
    odd: { off: even(2, 30), on: odd(3, 29), why: (a, b, x, y) => `${a} and ${b} are even, so they stay. ${x} is odd and becomes ${y}.` },
    even: { off: odd(3, 25), on: even(4, 40), why: (a, b, x, y) => `${a} and ${b} are odd, so they stay. ${x} is even: half of it is ${y}.` },
    ten: { off: [10, 20, 30, 40, 50, 60], on: [6, 7, 8, 9, 14, 15, 16, 17, 18, 23, 26, 27, 33, 36, 45, 48], why: (a, b, x, y) => `${a} and ${b} are full tens already. ${x} goes up to the next full ten, ${y}.` }
  };
  add('sleeper', [1, 3], 'Some numbers walk straight through. Look for the one that wakes the card.', (r, lv) => many(r, 30, () => {
    if (lv < 3) {
      const card = r.pick(at(lv, 1, ['turn', 'most'], ['odd', 'even', 'ten', 'most'])), S = SLEEPS[card], [a, b] = r.sample(S.off, 2), x = r.pick(S.on), tray = lv < 2 ? TRAY.plain : TRAY.some, foe = tray.map(c => c[0]).find(c => c !== card && c !== '+1' && out([c], a) === a && out([c], b) === b); if (!foe) return null;
      return make(r, { answer: [card], tray, runs: [[a], [b], [x]], next: news(r, 5, 48), first: true, trap: [foe], d: 0.4, why: S.why(a, b, x, out([card], x)), win: 'Two slept through it. One woke the card up.' });
    }
    // two sleeping cards: a number for neither, one for each
    const [a, tray] = r.pick([['odd', TRAY.some], ['even', TRAY.some], ['ten', TRAY.some], ['turn', TRAY.plain]]), cards = r.chance(0.5) ? [a, 'most'] : ['most', a], S = SLEEPS[a], x = r.pick(S.off.filter(n => n <= 20)), y = r.pick(S.on.filter(n => n <= 20 && out([a], n) <= 20)), z = r.pick(SLEEPS.most.on);
    return make(r, { answer: cards, tray, runs: [[x], [y], [z]], next: news(r, 3, 60), trap: [a], d: 0.6, why: `${x} walks past both cards. ${y} wakes up ${q([a])}, and ${z} is too big for ${q(['most'])}.`, win: 'Two light sleepers, and each has its own alarm.' });
  }), { smile: true });

  add('nothing', [2, 2], 'Two cards that take each other back do nothing at all.', r => many(r, 20, () => {
    const runs = r.shuffle(pick(r, odd(5, 9), [12, 14, 16, 24], [30, 25, 40]));
    return make(r, { answer: ['+1', '-1'], tray: TRAY.plain, runs, next: news(r, 5, 48), still: true, trap: ['most'], ask: 'Everything comes out as it went in. Build that machine.', d: 0.5, why: '“+1” and “−1” take each other back. “Double” and “halve” do so, too.', win: 'It works hard, and nothing changes.' });
  }), { smile: true, most: 1 });

  /* ================= cards that work together ================= */
  add('makedo', [2, 3], 'The card you want isn’t there. Make it out of others.', (r, lv) => each(r, at(lv, 2,
      [[['+3', '+1'], ['double'], 4, 'adds four'], [['+3', '+2'], ['double'], 5, 'adds five'], [['+3', '+3'], ['double'], 6, 'adds six'], [['-1', '-1'], ['halve'], 4, 'takes two away']],
      [[['double', 'double'], ...r.pick([[['+3'], 1], [['+3', '+3'], 2], [['+3', '+3', '+3'], 3], [['+3', '+3', '+3', '+3'], 4]]), 'makes it four times as much'], [['halve', 'halve'], ...r.pick([[['-1', '-1', '-1'], 4], [['halve', '-1', '-1'], 8], [['halve', '-1', '-1', '-1'], 12]]), 'takes a quarter of it']]), 60, ([cards, foe, x, does]) => {
    const f = n => out(cards, n), y = r.pick(range(2, cards[0] === 'halve' ? 56 : cards[0] === 'double' ? 9 : 24).filter(n => n !== x && f(n) !== null && f(n) !== out(foe, n))), same = cards.every(c => c === cards[0]);
    return make(r, { answer: cards, tray: TRAY.plain, runs: [[x], [y]], next: news(r, 2, 40), trap: foe, d: 0.5, why: `No card ${does}. ${same ? `${q([cards[0]])} ${cards.length === 2 ? 'twice' : 'three times'} does it.` : `${cards.length === 2 ? both(cards) : `${q([cards[0]])}, ${q([cards[1]])} and ${q([cards[2]])}`} do it together.`}`, win: 'No such card? Then make one.' });
  }), { smile: true });

  add('two', [2, 3], 'Two cards, and which one comes first shows in what comes out.', (r, lv) => many(r, 40, () => {
    const a = lv < 3 ? 'double' : r.pick(['halve', 'turn']), k = r.pick(lv < 3 ? ['+1', '+2', '+3', '-1'] : a === 'halve' ? ['+2', '+1', '+3', '-1'] : ['+1', '+2', '-1']), cards = r.chance(0.5) ? [a, k] : [k, a], door = [cards[1], cards[0]], pool = lv < 3 ? range(2, 12) : a === 'halve' ? range(4, 26) : [12, 13, 14, 15, 21, 23, 24, 31, 32, 34, 41, 42, 43, 51];
    const l = r.sample(pool, 2), [x, y] = l.map(n => out(cards, n)), w = out(door, l[0]);
    return make(r, { answer: cards, tray: TRAY.plain, max: 2, runs: l.map(n => [n]), next: news(r, 4, 40), trap: door, law: { without: door }, d: 0.5, why: `First ${q([cards[0]])}, then ${q([cards[1]])}. The other way round ${l[0]} ${w === null ? 'gets stuck' : `comes out as ${w}, not ${x}`}.`, win: 'The same two cards the other way round are another machine.' });
  }), { law: Object.assign({ id: 'order' }, ORDER) });

  /* ================= fixed cards ================= */
  add('stuck', [3, 5], 'One card is fixed. Make it harmless, then do the job.', (r, lv) => many(r, 60, () => {
    const E = even(4, 40), N = range(3, 40), TWO = [12, 13, 14, 15, 21, 23, 24, 31, 32, 34, 41, 42, 43, 51, 52];
    if (lv < 5) {
      const [pre, undo, pool] = r.pick([['+2', ['-1', '-1'], N], ['+3', ['-1', '-1', '-1'], N], ['double', ['halve'], N], ['halve', ['double'], E], ['turn', ['turn'], TWO]]), job = lv < 4 ? null : r.pick(['+1', '-1', 'most', 'double'].filter(c => c !== pre)), cards = undo.concat(job ? [job] : []), l = r.sample(pool, 3); if (job === 'most' && !l.some(n => n > 20)) return null;
      return make(r, { want: cards, tray: TRAY.plain, max: 3, pre: [pre], runs: l.map(n => [n]), next: r.shuffle(pool), still: !job, trap: job ? [job] : ['-1'], ask: job ? 'The first card is fixed. Build the rest of the machine.' : 'One card is fixed. Still, all come out as they went in.', d: 0.5, why: a => a.length < cards.length ? !a.every(c => c === '-1') || !['+1', '-1'].includes(job) || (pre === '+3' ? 3 : 2) - a.length !== (job === '+1' ? 1 : -1) ? null : `${q([a[0]])} ${a.length > 1 ? num[a.length] + ' times ' : ''}is enough: ${pre === '+3' ? 'three' : 'two'} more and ${num[a.length]} less make ${job === '+1' ? 'one more' : 'one less'}.` : !TR.same(a, cards) ? null : `${q(undo.slice(0, 1))} ${undo.length > 1 ? num[undo.length] + ' times ' : ''}takes back the fixed ${q([pre])}.${job ? ` Then ${q([job])} does the job.` : ''}`, win: job ? 'First tidy up, then do the job.' : 'The fixed card can’t do any harm now.' });
    }
    // the last card is fixed: get the number ready for it
    const [post, cards, pool, foe, does] = r.pick([['double', ['halve', '+1'], E, ['+2'], 'Half of it and one more'], ['double', ['halve', '+2'], E, ['+3', '+1'], 'Half of it and two more'], ['double', ['halve', '-1'], E, ['-1', '-1'], 'Half of it and one less'], ['halve', ['+1', 'double'], N, ['+1'], 'One more, then double'], ['halve', ['+3', 'double'], N, ['+3'], 'Three more, then double'], ['turn', ['+1', 'turn'], TWO.filter(n => n % 10 < 9), ['+1'], 'One more, then turned'], ['turn', ['double', 'turn'], [12, 13, 14, 21, 23, 24, 31, 32, 34, 41, 42, 43], ['double'], 'Doubled, then turned']]), l = r.sample(pool, 3);
    return make(r, { answer: cards, tray: TRAY.plain, max: 3, post: [post], runs: l.map(n => [n]), next: r.shuffle(pool), trap: foe, loose: true, ask: 'The last card is fixed. Build what comes before it.', d: 0.6, why: `${does}: so ${q([post])} finds just what it needs and makes the right number of it.`, win: 'You got the number ready for the last card.' });
  }), { smile: true });

  /* ================= back again ================= */
  const OPP = { '+1': ['-1'], '+2': ['-1', '-1'], '+3': ['-1', '-1', '-1'], '-1': ['+1'], double: ['halve'], halve: ['double'], turn: ['turn'], most: [], odd: [] }, undo = m => m.slice().reverse().flatMap(c => OPP[c]), wrongWay = m => m.flatMap(c => OPP[c]);
  /** The machine m did its work; yours takes it back. idle: a card of m that never touched these numbers. */
  const takeBack = (r, m, n, o) => {
    const pool = m.includes('turn') ? range(3, 48).filter(x => x % 10) : range(2, 40), good = pool.filter(x => { const p = W.path(m, [x]); return !p.jam && p.out !== x && p.stops.every(s => s.x < 100) && W.out(undo(m), [p.out]) === x && (!o || !o.idle || p.stops.every((s, i) => !i || m[s.at] !== o.idle || s.x === p.stops[i - 1].x)); }), l = r.sample(good, n); if (l.length < n) return null;
    const door = wrongWay(m), want = undo(m), last = m[m.length - 1];
    return make(r, Object.assign({ answer: want, loose: true, tray: TRAY.plain, back: m, backSays: 'This one did:', runs: l.map(x => [out(m, x)]), next: r.shuffle(good.map(x => out(m, x))), trap: door, foes: want.length === 3 ? [[0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1]].map(o => o.map(i => want[i])).filter(c => !TR.same(c, want)) : [], law: { without: door }, ask: 'Build the machine that takes back what this one did.', d: 0.5, why: `The last card, ${q([last])}, is taken back first${m.length > 2 ? `, and ${q([m[0]])} at the very end` : `, then ${q([m[0]])}`}. The other way round it goes wrong.`, win: 'Last in, first out.' }, o && o.more || {}));
  };
  add('backwards', [3, 5], 'Take a machine back: the opposite cards in the opposite order.', (r, lv) => each(r, at(lv, 3,
    [['double', '+1'], ['+1', 'double'], ['double', '-1'], ['-1', 'double'], ['turn', '+1'], ['+1', 'turn'], ['halve', '+1'], ['double', 'turn'], ['turn', 'double']],
    [['double', '+3'], ['+3', 'double'], ['turn', '+2'], ['+2', 'turn'], ['turn', '+3'], ['+2', 'double']],
    [['+1', 'double', '-1'], ['double', '+1', 'turn'], ['turn', 'double', '-1'], ['double', 'turn', '+1'], ['-1', 'double', 'turn']]), 40, m => takeBack(r, m, lv < 5 ? 2 : 3)), { law: Object.assign({ id: 'back' }, BACK) });
  add('undo', [9, 12], 'Take a longer machine back. A card that never touched a number needs no opposite.', (r, lv) => each(r, at(lv, 9,
      [['+1', 'double', 'double'], ['turn', '+1', 'double'], ['halve', '+1', 'turn'], ['+1', 'turn', 'double'], ['turn', 'double', '+1']],
      [['+2', 'double', 'double'], ['turn', '+2', 'double'], ['double', '+2', 'turn'], ['+2', 'double', '+1'], ['+1', 'turn', '+2']],
      [['double', 'most', '+1'], ['+1', 'most', 'turn'], ['+3', 'most', 'double'], ['turn', 'most', '+2'], ['+2', 'most', 'turn'], ['double', '+3', 'most']],
      [['double', 'most', '+1', 'double'], ['+1', 'double', 'most', 'turn'], ['+1', 'most', 'turn', 'double'], ['+1', 'turn', 'most', 'double'], ['turn', 'most', '+1', 'double'], ['double', 'most', '+1', 'turn']]), 50, m => {
    const lid = m.includes('most');
    return takeBack(r, m, 3, lid ? { idle: 'most', more: { why: 'None of these numbers was over 20 there, so the lid did nothing. Take back the other cards, the last one first.', win: 'What never touched them needs no taking back.' } } : {});
  }), { law: Object.assign({ id: 'back' }, BACK) });

  /* ================= what the numbers tell ================= */
  add('standstill', [3, 5], 'Between the numbers that shrink and those that grow, one stands still.', (r, lv) => each(r, at(lv, 3, [['halve', '+2'], ['halve', '+3'], ['+2', 'halve'], ['+3', 'halve'], ['-1', 'double'], ['double', '-1'], ['halve', '+1']], [['-1', 'double', '-1'], ['double', '-1', '-1'], ['-1', '-1', 'double'], ['halve', '+3', '+1'], ['halve', '+3', '+2'], ['halve', '+3', '+3']], [['halve', 'halve', '+3'], ['halve', 'halve', '+3', '+3'], ['-1', '-1', '-1', 'double'], ['double', '-1', 'double', '-1'], ['-1', 'double', 'double', '-1']]), 60, cards => {
   
    const still = range(1, 20).find(x => out(cards, x) === x), pool = range(1, 48).filter(x => { const y = out(cards, x); return y !== null && y < 60 && x !== still; }), l = r.sample(pool, 2).sort((a, b) => a - b); if (!still || l.length < 2 || l[1] < still) return null; const down = out(cards, l[1]) < l[1];
    return make(r, { answer: cards, tray: TRAY.plain, runs: [[still], [l[0]], [l[1]]], next: r.shuffle(pool), trap: ['+1', '-1'], d: 0.5, why: `${still} stands still. Everything above it ${down ? 'shrinks' : 'grows'}, and everything below it ${down ? 'grows' : 'shrinks'}.`, win: `${still} walks through untouched, and still the machine works.` });
  }), { smile: true });

  /** The plain sum that makes the first run: what somebody lays who looks at one run only. null if it takes too many cards. */
  const sum = (d, most) => { if (!d) return null; const l = []; while (d >= 3) { l.push('+3'); d -= 3; } if (d > 0) l.push('+' + d); while (d < 0) { l.push('-1'); d++; } return l.length <= most ? l : null; };
  add('slope', [4, 5], 'Two numbers go in close together. How far apart do they come out?', (r, lv) => each(r, [true, false].flatMap(up => (lv < 5 ? ['+1', '+2', '+3'] : ['+1', '+2', '+3', '-1']).map(k => [up, k])), 60, ([up, k0]) => {
    const turns = lv < 5 ? 1 : 2, step = up ? 'double' : 'halve', k = lv < 5 ? [k0, '+3'] : [k0], body = Array(turns).fill(step), cards = lv < 5 || r.chance(0.5) ? body.concat(k) : k.concat(body), f = up ? 1 : 2 ** turns, times = 2 ** turns;
    const x = r.range(1, up ? 14 : 40), y = x + f * r.range(1, 2), a = out(cards, x), b = out(cards, y); if (a === null || b === null) return null; const foe = sum(a - x, 4), n = (y - x) / f; if (!foe) return null;
    return make(r, { answer: cards, tray: TRAY.plain, runs: [[x], [y]], next: news(r, 2, 40), trap: foe, d: 0.5, why: `${y - x === 1 ? 'One' : num[y - x][0].toUpperCase() + num[y - x].slice(1)} more ${y - x === 1 ? 'goes' : 'go'} in, and ${num[up ? n * times : n]} more ${up || n > 1 ? 'come' : 'comes'} out. So it ${up ? 'doubles' : 'halves'}${turns > 1 ? ' twice' : ''}.`, win: 'How far apart they come out: that tells it.' });
  }));
  /** What a card is worth that stands before so many doublings. */
  const roomy = cards => { const l = cards.map((c, i) => ({ c, n: 2 ** cards.slice(i + 1).filter(x => x === 'double').length })).filter(x => x.c !== 'double' && x.n > 1), one = ({ c, n }) => `${q([c])} counts ${n === 2 ? 'twice' : 'four times'}`; return `${l.length > 1 && TR.same(l[0], l[1]) ? `Both ${q([l[0].c])} count twice` : l.map(one).join(', and ')}, because the doubling${l.some(x => x.n > 2) ? 's come' : ' comes'} after it.`; };
  add('room', [5, 7], 'What is added before a doubling counts twice. That saves cards.', (r, lv) => each(r, at(lv, 5, [['+3', 'double', '+1'], ['+3', 'double', '+2'], ['+3', 'double', '+3'], ['+3', '+3', 'double'], ['+3', '+2', 'double']], [['double', '+3', 'double'], ['+3', 'double', 'double'], ['+2', 'double', 'double'], ['-1', 'double', 'double']], [['+1', 'double', '+3', 'double'], ['+3', 'double', '+1', 'double'], ['+3', 'double', '+3', 'double'], ['+3', 'double', '+2', 'double'], ['-1', 'double', '+3', 'double']]), 80, cards => {
    const x = r.range(1, 9), y = r.range(2, at(lv, 5, 20, 14, 14));
    return make(r, { answer: cards, tray: TRAY.plain, max: cards.length, runs: [[x], [y]], next: news(r, 2, 30), ask: `Only ${num[cards.length]} cards go in this time. Build it.`, plain: true, d: 0.5, why: roomy(cards), win: 'Add early, and it counts more.' });
  }));

  add('lid', [5, 7], 'All big numbers come out alike. That number tells what stands behind the lid.', (r, lv) => many(r, 60, () => {
    const A = r.pick(['double', '+3', '+2', '+1']), B = r.pick(['+3', '+2', '+1', '-1', 'turn', 'double', 'halve']), cards = lv < 6 ? r.chance(0.35) ? [A, 'most'] : ['most', B] : lv < 7 ? [A, 'most', B] : r.pick([[A, 'most', B, r.pick(['+1', '+2', 'double', 'turn'])], ['double', r.pick(['+1', '+3']), 'most', B]]), k = cards.indexOf('most'), end = cards.slice(k + 1), pre = cards.slice(0, k);
    const small = range(4, 24).filter(x => out(pre, x) <= 20 && out(cards, x) !== null), big = r.sample([30, 35, 40, 45, 48, 50, 60, 70, 75, 80, 90].filter(x => (pre.includes('double') ? 2 : 1) * x < 99), 2), l = r.sample(small, lv < 6 ? 1 : 2); if (l.length < (lv < 6 ? 1 : 2) || big.length < 2) return null; const top = out(cards, big[0]);
    const door = lv < 6 ? cards.slice().reverse() : pre.concat(end, ['most']);
    return make(r, { answer: cards, tray: TRAY.plain, runs: [...l, ...big].map(x => [x]), next: news(r, 25, 60), trap: door, d: 0.5, why: top === 20 ? `All big ones come out as 20. So nothing comes after “At most 20”.` : `All big ones leave the lid as 20 and come out as ${top}. So ${q(end)} comes after the lid.`, win: `Big or bigger, all the same: ${top}.` });
  }));


  add('jam', [6, 7], '“Halve” gets stuck at odd numbers. Make them even first, every time.', (r, lv) => each(r, at(lv, 6, [['+1', 'halve'], ['-1', 'halve'], ['+3', 'halve'], ['+3', 'halve', '+1'], ['+3', 'halve', '+2']], [['+1', 'halve', 'halve'], ['-1', 'halve', 'halve'], ['+3', 'halve', 'halve'], ['+2', 'halve', 'halve'], ['+3', 'halve', 'halve', '+1']]), 60, cards => {
    const all = range(5, lv < 7 ? 30 : 48).filter(x => out(cards, x) !== null && (lv > 6 && cards[0] === '+2' || x % 2)), l = r.sample(all, 3); if (l.length < 3) return null;
    const plain = ['halve'].concat(cards.filter(c => c !== 'halve'), lv > 6 ? ['halve'] : []), stuck = cards[0] === '+2';
    return make(r, { answer: cards, tray: TRAY.plain, runs: l.map(x => [x]), next: r.shuffle(all), trap: plain, d: 0.5, why: lv < 7 ? `All of them are odd, and “Halve” needs an even number. So ${q([cards[0]])} has to come first.` : stuck ? 'Halved once, they are all odd, and then “Halve” gets stuck. With two more at the start both halvings go through.' : `All are odd. ${q([cards[0]])} makes them even, so even that both halvings go through.`, win: 'No jam. It runs like clockwork.' });
  }));

  add('digits', [6, 7], 'Turning the digits and doubling can change places, until something is carried.', (r, lv) => each(r, [['turn', 'double'], ['double', 'turn'], ['turn', 'halve'], ['halve', 'turn']], 60, ([a, b]) => {
    const k = lv < 7 ? [] : [r.pick(['+1', '+2', '-1'])], front = lv > 6 && r.chance(0.35), mix = (x, y) => front ? [...k, x, y] : [x, y, ...k], cards = mix(a, b), door = mix(b, a), pool = range(12, 98).filter(x => { const y = out(cards, x); return y !== null && y > 9 && y < 100 && W.path(cards, [x]).stops.every(s => s.x < 100 && s.x > 9); });
    const same = pool.filter(x => out(door, x) === out(cards, x)), other = pool.filter(x => out(door, x) !== out(cards, x)), l = [...r.sample(same, 2), r.pick(other)]; if (same.length < 2 || !other.length) return null; const z = l[2], w = out(door, z);
    return make(r, { answer: cards, tray: TRAY.plain, runs: r.shuffle(l).map(x => [x]), next: r.shuffle(pool), trap: door, d: 0.5, why: `For ${l[0]} and ${l[1]} both orders do. Only ${z} tells: ${q([b])} first ${w === null ? 'would get stuck' : `would make ${w} of it`}.`, win: 'Two numbers couldn’t tell. The third one could.' });
  }), { smile: true });

  add('crumble', [7, 8], 'Halved as long as it goes: only odd numbers are left.', (r, lv) => many(r, 60, () => {
    const body = Array(lv < 8 ? 2 : 3).fill('even'), more = r.pick([null, '+1', 'double', '-1']), cards = body.concat(more ? [more] : []), pool = range(3, 60).filter(x => x % 2 ** (body.length + 1)), deep = pool.filter(x => x % 2 ** body.length === 0), odds = pool.filter(x => x % 2 && x < 20), mid = pool.filter(x => x % 2 === 0 && x % 2 ** body.length);
    const l = r.shuffle([r.pick(deep), r.pick(odds), r.pick(mid)].concat(lv < 8 ? [] : [r.pick(mid)])); if (new Set(l).size < l.length) return null; const x = l.find(n => deep.includes(n)), y = l.find(n => odds.includes(n)), f = n => { while (n % 2 === 0) n /= 2; return n; };
    return make(r, { answer: cards, tray: TRAY.some, runs: l.map(n => [n]), next: r.shuffle(pool.filter(n => !(n % 2))), trap: ['even'].concat(more ? [more] : []), d: 0.5, why: `Each number is halved as long as it goes: ${x} down to ${f(x)}, ${y} not at all.${more ? ` Then ${q([more])}.` : ' Only odd ones are left.'}`, win: 'It nibbles until only something odd is left.' });
  }), { smile: true });

  /* ================= something decides ================= */
  add('lamp', [7, 9], 'First look at the lamp. It says which card works.', (r, lv) => many(r, 80, () => {
    const V = ['+1', '+3', '-1', 'double', 'halve', 'turn'], [a, b, c] = r.sample(V, 3), on = 'on ' + a, off = 'off ' + b, cards = lv < 8 ? [on, off] : lv < 9 ? r.pick([[c, on, off], [on, off, c]]) : r.pick([[on, c], [c, on], [off, c], [c, off]]); if (lv > 7 && !['+1', '-1', 'double', 'halve', 'turn'].includes(c)) return null;
    const pool = range(2, 45), f = (x, l) => W.out(cards, [x, l]), ok = l => pool.filter(x => { const y = f(x, l); return y !== null && y < 90; }), A = r.sample(ok(1), 2), B = r.sample(ok(0).filter(x => !A.includes(x)), 2); if (A.length < 2 || B.length < 2) return null;
    if (r.chance(0.6)) { const same = A.find(x => f(x, 0) !== null && f(x, 0) !== f(x, 1)); if (same === undefined) return null; B[0] = same; if (B[0] === B[1]) return null; }      // the same number, once with the lamp on and once with it off
    const door = cards.map(x => x.replace(/^(on|off) /, '')).filter((x, i, l) => i < 2 || l.length < 3 || x === c), plain = lv > 8 ? cards.map(x => x.replace(/^(on|off) /, '')) : cards.includes(c) ? cards.filter(x => x !== off).map(x => x.replace(/^on /, '')) : [a], runs = [[A[0], 1], [A[1], 1], [B[0], 0], [B[1], 0]];
    return make(r, { answer: cards, tray: TRAY.lamp, max: 3, runs, next: r.shuffle(range(3, 40)).map(x => [x, r.int(2)]), trap: plain, law: { without: plain }, d: 0.5, why: lv < 9 ? `With the lamp on it is ${q([a])}, with the lamp off ${q([b])}.${cards.includes(c) ? ` ${q([c])} works every time.` : ''}` : `${q([c])} works every time. ${q([cards.find(x => x !== c).replace(/^(on|off) /, '')])} works only with the lamp ${cards.some(x => x.startsWith('on ')) ? 'on' : 'off'}.`, win: 'The lamp is the boss here.' });
  }), { law: { id: 'key', holds: [1, 1, 0, 1], breaks: { 2: 'Some numbers get more here and others get less.' } } });

  add('tempers', [8, 9], 'Cards that touch only some numbers still work on each other.', (r, lv) => each(r, [['odd', 'even'], ['even', 'odd'], ['most', 'even'], ['even', 'most'], ['ten', 'even'], ['even', 'ten']], 60, ([a, b]) => {
    const k = lv < 9 ? [] : [r.pick(['+1', '-1', 'double'])], front = r.chance(0.4), mix = (x, y) => front ? [...k, x, y] : [x, y, ...k], cards = mix(a, b), door = mix(b, a);
    const pool = range(3, a === 'most' || b === 'most' ? 60 : 34).filter(x => { const y = out(cards, x), z = out(door, x); return y !== null && z !== null && y < 90; }), other = pool.filter(x => out(door, x) !== out(cards, x)), l = r.shuffle([...r.sample(other, 2), ...r.sample(pool.filter(x => !other.includes(x)), 1)]); if (l.length < 3 || out(cards, l[0]) === undefined) return null; const z = l.find(x => other.includes(x));
    return make(r, { answer: cards, tray: TRAY.some, runs: l.map(x => [x]), next: r.shuffle(pool), trap: door, law: { without: door }, d: 0.5, why: `${q([a])} first, and then ${q([b])} looks at what came out. The other way round ${z} would become ${out(door, z)}.`, win: 'The second card only sees what the first one left.' });
  }), { law: { id: 'order', holds: [1, 0, 0, 1], breaks: { 1: 'No card touches everything here.', 2: 'Nothing goes away. Every number comes out again.' } } });

  /* ================= tricks ================= */
  add('packs', [7, 8], 'Fill up to a full ten and turn it: now you see how many tens it takes.', (r, lv) => each(r, at(lv, 7, [['ten', 'turn'], ['ten', 'turn', '+1'], ['ten', 'turn', 'double'], ['ten', 'turn', '-1']], [['double', 'ten', 'turn'], ['+1', 'ten', 'turn'], ['-1', 'ten', 'turn'], ['double', 'ten', 'turn', '+1'], ['halve', 'ten', 'turn']]), 50, cards => {
    const k = cards.indexOf('ten'), pre = cards.slice(0, k), full = x => out([...pre, 'ten'], x), pool = range(3, 88).filter(x => full(x) !== null && full(x) < 100 && out(pre, x) % 10), l = r.sample(pool, 3), n = full(l[0]) / 10; if (new Set(l.map(full)).size < 3) return null;
    return make(r, { answer: cards, tray: TRAY.tens, runs: l.map(x => [x]), next: r.shuffle(pool), d: 0.5, why: `${l[0]} ${pre.length ? `becomes ${out(pre, l[0])} and ` : ''}goes up to ${full(l[0])}. Turned round, that is ${n}: it takes ${num[n]} ten${n > 1 ? 's' : ''} to hold it.`, win: 'It counts how many tens it takes.' });
  }), { smile: true });

  const two = ['turn', 'turn'];
  add('dropzero', [8, 10], 'Turn the digits twice, and a nought at the end is lost on the way.', (r, lv) => each(r, at(lv, 8, [two, [...two, '+1'], [...two, 'double'], [...two, 'odd']], [['double', ...two], ['+1', ...two], ['-1', ...two], ['odd', ...two]], [['double', ...two, '+1'], ['double', ...two, '-1'], ['+1', ...two, 'double'], ['double', ...two, 'odd'], ['-1', ...two, 'double']]), 50, cards => {
    const k = cards.indexOf('turn'), pre = cards.slice(0, k);
    const pool = range(4, 90).filter(x => { const y = out(cards, x); return y !== null && y < 100 && W.path(cards, [x]).stops.every(s => s.x < 100); }), drops = pool.filter(x => out(pre, x) % 10 === 0), stays = pool.filter(x => out(pre, x) % 10 && out(pre, x) % 11 && out(pre, x) > 9), l = [...r.sample(drops, 2), r.pick(stays)], z = out(pre, l[0]);
    return make(r, { answer: cards, tray: TRAY.tens, runs: lv < 9 ? l.map(n => [n]) : r.shuffle(l).map(n => [n]), next: r.shuffle(pool), trap: cards.filter((c, i) => i !== k), foes: cards.includes('odd') ? [cards.map(c => c === 'odd' ? '+1' : c), cards.filter(c => c !== 'odd')] : [], first: true, d: 0.5, why: `Turned once, ${z} becomes ${z / 10}, because the nought goes to the front and is lost. Turned again, ${z / 10} stays ${z / 10}.`, win: 'Turned twice, and the nought is gone.' });
  }), { smile: true });

  add('thrice', [8, 10], 'Keep the number in the pocket, change it, and add the old one again.', (r, lv) => each(r, at(lv, 8, [['keep', 'double', 'pocket'], ['keep', 'halve', 'pocket'], ['keep', 'turn', 'pocket']], [['keep', 'double', 'double', 'pocket'], ['+1', 'keep', 'double', 'pocket'], ['keep', 'double', 'pocket', '+1'], ['keep', 'turn', 'pocket', '+1'], ['keep', 'halve', 'pocket', '+1']], [['keep', 'double', 'pocket', 'halve'], ['keep', 'halve', 'halve', 'pocket'], ['double', 'keep', 'turn', 'pocket'], ['keep', 'double', 'turn', 'pocket'], ['keep', 'turn', 'pocket', 'halve']]), 50, cards => {
   
    const pool = range(2, cards.includes('turn') ? 60 : 24).filter(x => { const y = out(cards, x); return y !== null && y < 100 && x % 10 && (!cards.includes('turn') || x > 9); }), l = r.sample(pool, lv < 9 ? 2 : 3); if (l.length < 2) return null; const x = l[0], i = cards.indexOf('pocket'), a = out(cards.slice(0, i).filter(c => c !== 'keep'), x), b = W.path(cards, [x]).stops.find(s => s.used !== undefined).used;
    return make(r, { answer: cards, tray: TRAY.pocket, runs: l.map(n => [n]), next: r.shuffle(pool), d: 0.5, why: `${b} waits in the pocket while the machine makes ${a} of the number. Then both come together: ${a + b}.`, win: 'The old number was in the pocket all along.' });
  }), { smile: true });

  const often = n => n === 1 ? 'once' : n === 2 ? 'twice' : `${num[n]} times`;
  add('loop', [9, 11], 'Small numbers go round more often than big ones, until they are big enough.', (r, lv) => each(r, at(lv, 9, [['double', 'again'], ['+3', 'again'], ['+1', 'again'], ['+1', '+1', 'again']], [['double', 'again', '+1'], ['double', 'again', 'halve'], ['+3', 'again', 'double'], ['double', 'again', 'turn'], ['+3', 'again', '-1']], [['double', '+1', 'again'], ['+1', 'double', 'again'], ['double', '-1', 'again'], ['+3', 'double', 'again'], ['-1', 'double', 'again']]), 50, cards => {
   
    const pool = range(2, 40).filter(x => { const p = W.path(cards, [x]); return !p.jam && p.out < 100 && p.laps < 5; }), by = n => pool.filter(x => W.path(cards, [x]).laps === n), some = [0, 1, 2, 3, 4].filter(n => by(n).length), three = r.sample(some, 3).sort((a, b) => a - b); if (three.length < 3 || !three[1]) return null; const l = [three[1], three[2], three[0]].map(n => r.pick(by(n))), n = W.path(cards, [l[0]]).laps + 1, body = cards.slice(0, cards.indexOf('again')), rest = cards.slice(body.length + 1), foe = [...Array(n).fill(body).flat(), ...rest].slice(0, 4);
    return make(r, { answer: cards, tray: TRAY.loop, runs: l.map(x => [x]), next: r.shuffle(by(1).concat(by(2))).concat(pool), trap: foe, d: 0.5, why: `${l[0]} goes through ${often(n)}, ${l[1]} ${often(three[2] + 1)}, ${l[2]} ${often(three[0] + 1)}. Whoever is still under 20 goes round again.`, win: 'Round and round, until it is big enough.' });
  }));

  add('wrap', [10, 12], 'Between a card and its opposite another card works at another place.', (r, lv) => each(r, at(lv, 10, [['turn', '+1', 'turn'], ['turn', '+2', 'turn'], ['turn', '+3', 'turn'], ['turn', '-1', 'turn'], ['turn', 'halve', 'turn']], [['double', 'most', 'halve'], ['halve', 'most', 'double'], ['double', 'ten', 'halve'], ['halve', 'ten', 'double']], [['+1', 'ten', '-1'], ['-1', 'ten', '+1'], ['turn', 'odd', 'turn']]), 50, cards => {
    const tray = lv < 11 ? TRAY.plain : lv < 12 ? TRAY.some : TRAY.tens;
    const pool = range(3, 90).filter(x => { const y = out(cards, x); return y !== null && y < 100 && W.path(cards, [x]).stops.every(s => s.x < 100) && (lv > 10 || x > 9 && x % 10 && W.path(cards, [x]).stops.every(s => s.x > 9 && s.x % 10)); }), wide = lv === 11 ? pool : pool.filter(x => x < 60), moved = wide.filter(x => out(cards, x) !== x), calm = wide.filter(x => out(cards, x) === x), l = calm.length ? r.shuffle([...r.sample(moved, 2), r.pick(calm)]) : r.sample(moved, 3); if (new Set(l).size < 3) return null;
    const x = l.find(n => out(cards, n) !== n), [a, b] = [out([cards[0]], x), out(cards.slice(0, 2), x)];
    return make(r, { answer: cards, tray, max: 3, runs: l.map(n => [n]), next: r.shuffle(wide), trap: [cards[1]], d: 0.5, why: `${x} becomes ${a}, then ${b}, and ${q([cards[2]])} makes ${out(cards, x)} of it. So ${q([cards[1]])} works at another place.`, win: 'A card inside another card and its opposite.' });
  }), { smile: true });

  add('pocket', [10, 12], 'The copy in the pocket remembers what the lid takes away.', (r, lv) => each(r, at(lv, 10, [['keep', 'most', 'pocket'], ['keep', 'most', 'pocket', '+1'], ['+1', 'keep', 'most', 'pocket'], ['keep', 'most', 'pocket', 'halve']], [['double', 'keep', 'most', 'pocket'], ['+3', 'keep', 'most', 'pocket'], ['keep', 'most', 'double', 'pocket'], ['keep', 'double', 'most', 'pocket']], [['keep', 'most', 'turn', 'pocket'], ['keep', 'turn', 'most', 'pocket'], ['keep', 'most', 'halve', 'pocket'], ['keep', 'double', 'most', 'pocket']]), 50, cards => {
   
    const pool = range(3, 60).filter(x => { const p = W.path(cards, [x]); return !p.jam && p.out < 100 && x % 10; }), k = cards.indexOf('most'), over = pool.filter(x => out(cards.slice(0, k).filter(c => c !== 'keep'), x) > 20), under = pool.filter(x => !over.includes(x)), l = [...r.sample(under, 2), ...r.sample(over, 2)]; if (l.length < 4) return null; const s = W.path(cards, [l[2]]).stops.find(s => s.used !== undefined);
    return make(r, { answer: cards, tray: TRAY.pocket, runs: l.map(x => [x]), next: r.shuffle(pool), d: 0.5, why: `For ${l[2]} the pocket holds ${s.used}, and ${s.x - s.used} is left of the other one. Together that makes ${s.x}. Small numbers never touch the lid.`, win: 'What the lid cut off was safe in the pocket.' });
  }));

  add('spared', [10, 12], 'Some numbers should stay as they are: change them first, so that the next card brings them back.', (r, lv) => each(r, at(lv, 10, [[['even', 'double'], 1], [['odd', '-1'], 0], [['-1', 'odd'], 1]], [[['+1', 'odd', '-1'], 0], [['+1', 'even', '-1'], 1], [['-1', 'even', '+1'], 1], [['even', 'odd', '-1'], 0]], [[['+1', 'even', 'double', '-1'], 0], [['-1', 'even', 'double', '+1'], 0], [['+1', 'even', 'even', '-1'], 1], [['even', '+1', 'odd', '-1'], 0]]), 60, ([cards, evens]) => {
   
    const pool = range(4, 40).filter(x => out(cards, x) !== null && out(cards, x) < 100), stay = pool.filter(x => out(cards, x) === x && !(x % 2) === !!evens), go = pool.filter(x => out(cards, x) !== x), l = r.shuffle([...r.sample(stay, 2), ...r.sample(go, 2)]); if (l.length < 4) return null; const x = l.find(n => stay.includes(n)), k = cards.findIndex((c, i) => W.path(cards.slice(0, i + 1), [x]).out !== x), a = out(cards.slice(0, k + 1), x);
    return make(r, { answer: cards, tray: TRAY.some, runs: l.map(n => [n]), next: r.shuffle(pool), d: 0.5, why: `All ${evens ? 'even' : 'odd'} numbers come out as they went in: ${q([cards[k]])} makes ${a} of ${x}, and later it becomes ${x} again.`, win: `The ${evens ? 'even' : 'odd'} ones only went for a walk.` });
  }), { smile: true });

  add('funnel', [10, 11], 'The small ones climb until they are all alike. What about the big ones?', (r, lv) => each(r, at(lv, 10, [[], ['halve'], ['turn'], ['double'], ['+1'], ['-1'], ['+3']], [['-1'], ['-1', 'double'], ['-1', '-1'], ['-1', 'turn']]), 60, more => {
    const cards = [r.pick(lv < 11 ? ['+3', '+1'] : ['+1']), 'again', ...(lv < 11 ? ['most'] : []), ...more], small = r.sample(range(4, 18), 2), big = r.sample([25, 28, 32, 35, 41, 43, 47, 52, 54], lv < 11 ? 1 : 2), l = r.shuffle([...small, ...big]), top = out(cards, small[0]);
    return make(r, { answer: cards, tray: TRAY.loop, runs: l.map(x => [x]), next: news(r, 12, 18).concat(news(r, 6, 60)), laps: 20, trap: lv < 11 ? ['most', ...more] : ['most'].concat(more[1] ? more.slice(1) : []), d: 0.5, ask: lv < 11 ? `Whatever goes in, ${top} comes out. Build that machine.` : null, why: `Small numbers go round until they are 20${cards[0] === '+3' ? ' or more' : ''}. ${lv < 11 ? 'The lid makes 20 out of all of them.' : 'The big ones go through once.'}${more.length ? ` Then ${W.quote(more)}.` : ''}`, win: lv < 11 ? 'In goes anything. The same comes out, always.' : `All the small ones meet at ${top}.` });
  }), { smile: true });

  add('meet', [10, 12], 'Go forward from the top and back from the bottom, and see where they meet.', (r, lv) => each(r, ['double', 'halve', '+1', '+2', '+3', '-1'].filter(k => lv > 11 || k !== 'double' && k !== 'halve').flatMap(k => (lv > 11 ? ['turn'] : ['double', 'halve']).flatMap(c => [[c, k], [k, c]])), 40, mid => {
    const [a, b] = r.sample(['double', 'halve', '+1', '+2', '+3', '-1'], 2), pre = lv === 11 && r.chance(0.5) ? 'turn' : a, post = lv === 11 && pre !== 'turn' ? 'turn' : lv === 12 && r.chance(0.6) ? 'turn' : b, cards = [pre, ...mid, post];
    if (cards.some((c, i) => i && (OPP[c] || []).join() === cards[i - 1]) || cards.filter(c => c === 'double').length > 2) return null;
    const pool = range(3, 60).filter(x => { const p = W.path(cards, [x]); return x % 10 && !p.jam && p.stops.every(s => s.x > 0 && s.x < 100 && (!cards.includes('turn') || s.x > 9 && s.x % 10)); }), l = r.sample(pool, 3); if (l.length < 3) return null; const x = l[0], from = out([pre], x), to = out([pre, ...mid], x), end = out(cards, x);
    return make(r, { want: mid, tray: TRAY.plain, max: 2, pre: [pre], post: [post], runs: l.map(n => [n]), next: r.shuffle(pool), law: 'gap', d: 0.5, ask: 'The grey cards are fixed. What is missing between them?', why: `From above, ${x} arrives as ${from}. From below, ${end} has to be ${to} there. So the gap turns ${from} into ${to}.`, win: 'From above and from below: they met in the middle.' });
  }), { law: Object.assign({ id: 'back' }, BACK) });

  /* ================= the guided puzzles ================= */
  const fixed = o => { const part = P.build(Object.assign({ first: true, loose: true, idle: true, look: 1, trap: ['-1'] }, o)); if (!part) throw new Error('a guided puzzle of Do the same, with machines, is broken'); return Object.assign(part, { trap: null, guide: o.guide, level: o.level, sister: o.sister, d: 0.2 }); };
  P.controls = () => fixed({
    answer: ['+1'], tray: TRAY.plain, runs: [[4], [9]], next: [6], level: 1, sister: 'one', why: 'One more comes out than went in.', win: 'The machine works.',
    guide: [{ say: '4 went in at the top, and 5 came out below. Try a card: tap “double”.', at: 'c-double' }, { say: 'The pink 6 comes out as 12. But 4 should make 5. Tap the card to take it out.', at: 's-0' }, { say: 'Now tap “+1”.', at: 'c-+1' }, { say: 'One more: that fits 4 and 5, and 9 and 10. Run it.', at: 'main' }]
  });
  const loop1 = () => fixed({
    answer: ['double', 'again'], tray: TRAY.loop, runs: [[5], [8], [24]], next: [3], level: 7, sister: 'loop', why: 'Whoever is under 20 goes back to the top and is doubled again.', win: 'Small ones go round, big ones go out.',
    guide: [{ say: 'A machine with a new card. First tap “double”.', at: 'c-double' }, { say: 'The new card sends every number under 20 back to the top. Tap it.', at: 'c-again' }, { say: '3 went round: 6, 12, 24. Then it was let out. Run it.', at: 'main' }]
  });
  const pocket1 = () => fixed({
    answer: ['keep', '+3', 'pocket'], tray: TRAY.pocket, runs: [[2], [5]], next: [4], level: 6, sister: 'thrice', why: 'The copy waits in the pocket and is added at the end.', win: 'Nothing gets lost in the pocket.',
    guide: [{ say: 'Two new cards. This one puts a copy of the number into a pocket. Tap it.', at: 'c-keep' }, { say: '4 goes on, and a copy waits at the side. Tap “+3”.', at: 'c-+3' }, { say: 'Now it is 7. This card adds what is in the pocket. Tap it.', at: 'c-pocket' }, { say: '7 and the 4 from the pocket: 11. Run it.', at: 'main' }]
  });
  const lamp1 = () => fixed({
    answer: ['on double'], tray: TRAY.lamp, max: 3, runs: [[3, 1], [8, 1], [4, 0]], next: [[6, 1]], level: 5, sister: 'lamp', why: 'With the lamp on it doubles. With the lamp off the card does nothing.', win: 'Only when the lamp is on.',
    guide: [{ say: 'A lamp is on in some runs. This card works only then. Tap it.', at: 'c-on' }, { say: 'What should it do when the lamp is on? Tap “double”.', at: 'v-double' }, { say: 'The lamp is on, so 6 comes out as 12. With the lamp off, 4 stays 4. Run it.', at: 'main' }]
  });
  loop1.once = 'loop'; pocket1.once = 'pocket'; lamp1.once = 'lamp';
  Object.assign(P.script, { first_loop: loop1, first_funnel: loop1, first_thrice: pocket1, first_pocket: pocket1, first_lamp: lamp1 });

  /* ================= Show me =================
     One finger on one thing and one true sentence about these numbers. The cards of the answer are never named, not even in a wrong order. */
  const words = t => t.split(/\s+/).length, run = (d, i) => `${d.runs[i][0]} → ${d.runs[i][1]}`, gain = r => r[1] - r[0], change = r => gain(r) > 0 ? `${gain(r)} more` : `${-gain(r)} less`, plain = r => r[0] === r[1];
  const LOOK = {
    one: null, nothing: null, makedo: null,      // the quick answer against the run that says no
    sleeper: d => { const i = d.runs.findIndex(r => !plain(r)); return ['r' + i, `${run(d, i)}. What is different about ${d.runs[i][0]}?`]; },
    two: d => { const [x, y] = d.runs[0]; return ['r0', d.tray.length && d.runs.every(r => r[1] % 2 === 0) ? `Every out is even. What does that say about the last card?` : d.runs.every(r => r[1] % 2) ? 'Every out is odd. What does that say about the last card?' : `Go back from ${y}. What was it one card earlier?`]; },
    stuck: d => d.pre.length ? ['m0', `This card is fixed. What does it make of ${d.runs[0][0]}?`] : ['m' + d.max, `This card is fixed. What does it need, so that ${d.runs[0][1]} comes out?`],
    backwards: d => ['back', 'Which of these cards touched the number last?'], undo: d => ['back', d.back.includes('most') ? 'Did every card here change these numbers?' : 'Which of these cards touched the number last?'],
    standstill: d => ['r2', `${d.runs[2][0]} gets ${change(d.runs[2])}, ${d.runs[1][0]} ${change(d.runs[1])}, and ${d.runs[0][0]} stands still.`],
    slope: d => ['r1', `${d.runs[1][0] - d.runs[0][0]} more ${d.runs[1][0] - d.runs[0][0] === 1 ? 'goes' : 'go'} in here than above. How many more come out?`],
    room: d => { const [p, o] = d.runs, up = Math.abs(o[0] - p[0]); return ['r1', `${o[0]} and ${p[0]} are ${up} apart. How far apart do they come out?`]; },
    lid: d => { const l = d.runs.map((r, i) => i).filter(i => d.runs.some((q, k) => k !== i && q[1] === d.runs[i][1])).sort((x, y) => d.runs[y][0] - d.runs[x][0]).slice(0, 2); return ['r' + l[0], `${d.runs[l[1]][0]} and ${d.runs[l[0]][0]} both come out as ${d.runs[l[0]][1]}. What made them alike?`]; },
    jam: d => ['r0', d.runs.every(r => r[0] % 2) ? `All that go in are odd. What does “halve” do with ${d.runs[0][0]}?` : `${d.runs[0][0]} can be halved once. And then?`],
    digits: (d, it) => { const i = it.trap ? P.miss(it, it.trap.answer).i : 2, l = d.runs.filter((_, k) => k !== i); return ['r' + i, `${l[0][0]} and ${l[1][0]} can’t say which card comes first. ${d.runs[i][0]} can.`]; },
    crumble: d => { const v = d.runs.map(r => { let n = 0, x = r[0]; while (x % 2 === 0) { x /= 2; n++; } return n; }), i = v.indexOf(Math.max(...v)); return ['r' + i, `${run(d, i)}. How often can ${d.runs[i][0]} be halved?`]; },
    lamp: d => ['r0', `The lamp is on for ${d.runs[0][0]} and ${d.runs[1][0]}. Look at those two alone.`],
    tempers: (d, it) => { const i = P.miss(it, it.trap.answer).i; return ['r' + i, `Go through ${run(d, i)} card by card. What does the second card get?`]; },
    packs: d => ['r2', `${run(d, 0)}, ${run(d, 1)}, ${run(d, 2)}: something is counted here. What?`],
    dropzero: (d, it) => { const i = P.miss(it, it.trap.answer).i, l = d.runs.filter((_, k) => k !== i); return ['r' + i, `${run(d, i)} looks plain. What is different about ${l[0][0]} and ${l[1][0]}?`]; },
    thrice: d => ['r1', `${d.runs[0][0]} gets ${change(d.runs[0])}, ${d.runs[1][0]} ${change(d.runs[1])}. Where does that come from?`],
    loop: d => { const l = d.runs.map((r, i) => [Math.abs(gain(r)), i]).sort((a, b) => b[0] - a[0]), [i, k] = [l[0][1], l[2][1]]; return ['r' + i, plain(d.runs[k]) ? `${run(d, i)}, but ${d.runs[k][0]} stays the same. No fixed row does both.` : `${d.runs[i][0]} gets ${change(d.runs[i])}, ${d.runs[k][0]} only ${change(d.runs[k]).replace(/ (more|less)$/, '')}. No fixed row does both.`]; },
    wrap: d => { const i = d.runs.findIndex(r => !plain(r)), [x, y] = d.runs[i], same = String(x).length === 2 && String(y).length === 2 && x % 10 === y % 10, twin = d.runs.findIndex((r, k) => k !== i && r[1] === y); return ['r' + i, same ? `${run(d, i)}. Only the first digit has changed.` : y % 10 === 1 || y % 10 === 9 ? `${run(d, i)}. That is one ${y % 10 === 1 ? 'more' : 'less'} than a full ten.` : twin >= 0 ? `${x} and ${d.runs[twin][0]} both come out as ${y}. Which card can do that, almost?` : `${run(d, i)}. Which card would like to do that, almost?`]; },
    pocket: d => ['r3', `${d.runs[2][0]} gets ${change(d.runs[2])}, ${d.runs[3][0]} ${change(d.runs[3])}. And the small ones?`],
    spared: d => { const l = d.runs.filter(plain), i = d.runs.indexOf(l[0]); return ['r' + i, `${l[0][0]} and ${l[1][0]} come out as they went in. What do they share?`]; },
    funnel: d => { const l = d.runs.map((r, i) => i).sort((a, b) => d.runs[a][0] - d.runs[b][0]), n = l.length; return ['r' + l[0], n < 4 ? `${d.runs[l[0]][0]} has to climb, ${d.runs[l[n - 1]][0]} has to come down.` : `${d.runs[l[0]][0]} and ${d.runs[l[1]][0]} come out alike, ${d.runs[l[2]][0]} and ${d.runs[l[3]][0]} don’t.`]; },
    meet: d => ['m3', `What has to arrive at this card, so that ${d.runs[0][1]} comes out?`]
  };
  const quickly = (it, m, a, b) => { const r = `${it.data.runs[m.i].length > 2 ? `lamp ${it.data.runs[m.i][2] ? 'on' : 'off'}, ` : ''}${run(it.data, m.i)}`, say = `${q(it.trap.answer)}${a} ${r}.`; return { at: 'r' + m.i, say: words(say) <= 16 && !(a[0] === '?' && it.answer.every(c => it.trap.answer.includes(c))) ? say : `The first idea that comes to mind breaks at ${r}.` }; };
  TR.helps['order.machines'] = {
    ask: 'fits', kind: 'Try your cards in your head on every run, not only on the first.',
    where(it) { const f = LOOK[it.idea], m = it.trap && P.miss(it, it.trap.answer); if (f) { const [at, say] = f(it.data, it); return { at, say }; } return m && quickly(it, m, '? Look at'); },
    decided(it) { const m = it.trap && P.miss(it, it.trap.answer); return m && quickly(it, m, ' breaks at'); }
  };
})();
