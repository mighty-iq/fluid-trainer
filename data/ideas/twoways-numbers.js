/* Ideas for Two ways, with numbers. `say` is what there is to find.
   First form (heights 1 to 6): one step, both rules are named, and one start parts them. Second form (from height 4 on): a row, and the player finds a rule of their own.
   A row stands in the table ROWS; what else fits it is worked out by P.nexts and accepted, too. */
(function () {
  'use strict';
  const TR = globalThis.TR, P = TR.places['twoways.numbers'], span = n => Array.from({ length: n }, (_, i) => i), uniq = l => [...new Set(l)], cap = s => s[0].toUpperCase() + s.slice(1), last = l => l[l.length - 1], at = (level, from, ...l) => l[Math.min(l.length - 1, level - from)], WORD = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'], num = n => WORD[n] || String(n), ab = d => `${num(Math.abs(d))} ${d < 0 ? 'less' : 'more'}`;

  /* ---------- first form ---------- */
  /** o: { ex, his, mine: rules of STEPS, tells(r): a start that parts them, same(r): one that doesn't, why(n), win, tip } */
  function pickOf(r, o) {
    const one = n => P.doStep(o.his, n), two = n => P.doStep(o.mine, n), good = n => Number.isInteger(n) && n > 0 && n < 100 && n !== o.ex[0] && [one(n), two(n)].every(x => Number.isInteger(x) && x >= 0 && x < 100); if (one(o.ex[0]) !== o.ex[1] || two(o.ex[0]) !== o.ex[1]) return null;
    const find = (f, w) => { for (let i = 0; i < 60; i++) { const n = f(r); if (good(n) && (one(n) !== two(n)) === w) return n; } return null; }, t = find(o.tells, true), wrong = []; for (let i = 0; i < 80 && wrong.length < 3; i++) { const n = find(o.same, false); if (n !== null && !wrong.includes(n)) wrong.push(n); } if (t === null || wrong.length < 3) return null;
    /* looks without a thought: the biggest, the only odd one, the one far away … They may hit now and then, not often */
    const all = wrong.concat(t), only = f => { const l = all.filter(f); return l.length === 1 ? l[0] : l.length === 3 ? all.find(n => !f(n)) : null; }, by = f => all.slice().sort((a, b) => f(a) - f(b))[0], far = n => Math.abs(n - o.ex[0]); if ([by(n => n), by(n => -n), only(n => n % 2), by(far), by(n => -far(n)), by(n => n % 10), by(n => -(n % 10)), by(n => -Math.floor(n / 10))].filter(n => n === t).length > (o.looks || 2) && !r.chance(0.1)) return null;
    const opts = r.shuffle(all), swap = r.chance(0.5), h = wrong.slice().sort((a, b) => Math.abs(a - o.ex[0]) - Math.abs(b - o.ex[0]))[0];
    return { ask: 'Both rules fit this step. Which start parts them?', data: { ex: o.ex, his: swap ? o.mine : o.his, mine: swap ? o.his : o.mine, opts, why: o.why(t), win: o.win, tip: o.tip }, answer: opts.indexOf(t), trap: { move: 'fits', answer: opts.indexOf(h) }, d: 0.5 };
  }
  const add = (id, lv, say, draw, more) => P.ideas.push(Object.assign({ id, lv, say, draw(r, level) { for (let i = 0; i < 30; i++) { const x = draw(r, level); if (x) return x; } return null; } }, more || {}));

  add('nexteven', [1, 3], 'An even start can’t tell “two more” from “on to the next even number”.', (r, level) => {
    const k = at(level, 1, 2, r.pick([2, 5]), r.pick([3, 4, 5])), a = k * r.range(1, 5), into = k === 2 ? 'even numbers' : `numbers of the row ${k}, ${2 * k}, ${3 * k}`, top = Math.floor((level === 1 ? 39 : 70) / k);
    return pickOf(r, { ex: [a, a + k], his: ['more', k], mine: ['next', k], tells: r => r.range(3, level === 1 ? 39 : 70), same: r => k * r.range(1, top), why: n => `From ${n} it is ${n + k} or ${P.doStep(['next', k], n)}. With ${into} both rules say the same.`, win: k === 2 ? 'An odd start had to do it.' : 'Only a start outside the row could tell.', tip: k === 2 ? 'What if the start isn’t even?' : `What if the start isn’t in the row ${k}, ${2 * k}, ${3 * k}?` });
  });
  add('clock', [1, 3], 'Numbers can go round: on a clock, one comes after twelve.', (r, level) => {
    const k = at(level, 1, 1, r.pick([2, 3]), r.pick([4, 5, 6])), up = r.chance(0.5), a = up ? r.range(1, 12 - k) : r.range(k + 1, 12), v = n => P.doStep(['clock', up ? k : -k], n);
    return pickOf(r, { ex: [a, up ? a + k : a - k], his: [up ? 'more' : 'less', k], mine: ['clock', up ? k : -k], tells: r => up ? r.range(13 - k, 12) : r.range(Math.max(1, k - 1), k), same: r => up ? r.range(1, 12 - k) : r.range(k + 1, 12), why: n => `${cap(num(k))} ${up ? 'more' : 'less'} than ${n} is ${up ? n + k : n - k}. On a clock it is ${v(n)}, because ${up ? 'after 12 it begins again' : 'before 1 comes 12'}.`, win: up ? 'Past twelve the clock begins again.' : 'Before one o’clock the clock says twelve.', tip: up ? 'Which start goes past twelve?' : 'Which start goes back past one?' });
  });
  add('digits', [2, 4], 'A number is also two digits, and they can change places.', (r, level) => {
    const g = at(level, 2, 1, r.pick([1, 2]), r.pick([-1, -2, 2, 3])), d = Math.abs(g), of = g => r.shuffle(span(90).map(i => i + 10).filter(n => n % 10 - Math.floor(n / 10) === g && n % 10))[0], a = of(g), b = P.doStep(['turn'], a), k = 9 * g;
    return pickOf(r, { ex: [a, b], his: [k > 0 ? 'more' : 'less', Math.abs(k)], mine: ['turn'], tells: () => of(r.pick(g > 0 ? [g + 1, g + 2, g > 1 ? g - 1 : g + 3] : [g - 1, g - 2])), same: () => of(g), why: n => `From ${n} it is ${P.doStep([k > 0 ? 'more' : 'less', Math.abs(k)], n)} or ${P.doStep(['turn'], n)}. They agree only when the last digit is ${num(d)} ${g > 0 ? 'bigger' : 'smaller'} than the first.`, win: 'Another gap between the digits, and they part.', tip: 'Look at how far the two digits of each start are apart.' });
  });
  add('roundup', [2, 3], 'The last digit decides how far it is to the next ten.', (r, level) => {
    const k = at(level, 2, r.pick([2, 3]), r.pick([3, 4]), r.pick([4, 6, 7])), e = 10 - k, a = 10 * r.range(1, 6) + e;
    return pickOf(r, { ex: [a, a + k], his: ['more', k], mine: ['ten'], tells: r => 10 * r.range(1, 8) + r.pick((l => l.length ? l : [1, 2, 3, 4, 5, 6, 7, 8, 9].filter(x => x !== e))((low => [1, 2, 3, 4, 5, 6, 7, 8, 9].filter(x => (low ? x < e : x > e) && (x + e) % 2 === (r.chance(0.7) ? 0 : 1)))(r.chance(0.55)))), same: r => 10 * r.range(0, 8) + e, why: n => `From ${n} it is ${n + k} or ${P.doStep(['ten'], n)}. Every start that ends in ${e} makes both the same.`, win: 'Another last digit, and they part.', tip: 'What do three of the starts have in common?' });
  });
  add('owndigits', [3, 5], 'A number can take its own digits along. How much that is depends on the start.', (r, level) => {
    const s = r.range(4, 9), all = span(80).map(i => i + 10), f = at(level, 3, ['ones'], ['digits'], r.pick([['digits'], ['tens']])), own = n => P.doStep(f, n) - n, k = level === 3 ? r.range(2, 9) : s, a = r.pick(all.filter(n => own(n) === k)), words = f[0] === 'ones' ? 'last digit' : f[0] === 'tens' ? 'first digit' : 'digits';
    return pickOf(r, { ex: [a, a + k], his: ['more', k], mine: f, tells: r => r.pick(all), same: r => r.pick(all.filter(n => own(n) === k)), why: n => `${n} with its own ${words} on top is ${n + own(n)}, and with ${num(k)} more it is ${n + k}.`, win: 'Its own digits make another number.', tip: f[0] === 'digits' ? 'Put the two digits of each start together.' : `Look at the ${words} of each start.` });
  });
  add('carry', [4, 6], 'Digit by digit is like adding, until a digit goes over the edge.', (r, level) => {
    const k = at(level, 4, 1, 2, r.pick([2, 3])), up = r.chance(0.5), dg = up ? r => r.range(1, 9 - k) : r => r.range(k + 1, 9), a = 10 * dg(r) + dg(r), b = P.doStep(['each', up ? k : -k], a);
    return pickOf(r, { ex: [a, b], his: [up ? 'more' : 'less', 11 * k], mine: ['each', up ? k : -k], looks: 3, tells: r => 10 * dg(r) + (up ? r.range(10 - k, 9) : r.range(0, k - 1)), same: r => 10 * dg(r) + (up ? r.range(0, 9 - k) : r.range(k, 9)), why: n => `${11 * k} ${up ? 'more' : 'less'} than ${n} is ${up ? n + 11 * k : n - 11 * k}. Digit by digit it is ${P.doStep(['each', up ? k : -k], n)}, because the ${n % 10} goes ${up ? 'past 9' : 'below 0'} and the other digit doesn’t notice.`, win: 'Only a digit that goes over the edge can tell.', tip: up ? 'Where does a digit go past nine?' : 'Where does a digit go below nought?' });
  });

  /* ---------- second form: rows ----------
     Every row was found by a program, which tried pairs of rules (tests/twoways-numbers.rows.mjs, it writes the table below), and is dealt as often as every other one of its height. */
  /** Afterwards, for the number that comes next: what the rule does at the end of the row. */
  const EX = {
    step: (t, v) => `from ${last(t)} it goes to ${v}`, grow: (t, v) => { const s = t.slice(1).map((x, i) => x - t[i]); return `the steps are ${s.join(', ').replace(/-/g, '−')}, and then ${String(v - last(t)).replace('-', '−')}`; }, turns: (t, v) => EX.grow(t, v), turns3: (t, v) => EX.grow(t, v), dsteps: (t, v) => EX.grow(t, v), stepfib: (t, v) => EX.grow(t, v), fib: (t, v) => `${t[t.length - 2]} and ${last(t)} make ${v}`, fib1: (t, v, p) => `${t[t.length - 2]} and ${last(t)}, and ${ab(p)}, make ${v}`, three: (t, v) => `${t.slice(-3).join(', ')} make ${v}`, all: (t, v) => `all of them make ${v}`, prod: (t, v) => `${t[t.length - 2]} times ${last(t)} is ${v}`,
    times: (t, v, p) => `${p === 2 ? 'twice' : 'three times'} ${last(t)} is ${v}`, line: (t, v, p) => `${p[0] === 2 ? 'twice' : 'three times'} ${last(t)}, and ${ab(p[1])}, is ${v}`, dbl: (t, v) => `from ${last(t)} it goes to ${v}`, woven: (t, v) => { const o = t.concat(v).filter((x, i) => (t.length - i) % 2 === 0); return `every second number, ${o.slice(0, -1).join(', ')}, then ${v}`; }, again: (t, v, p) => `${t.slice(0, p).join(' ')}, and from the start`, shorter: (t, v, p) => `${span(p).slice(0, 3).map(i => t.slice(0, p - i).join(' ')).join(', ')}`, longer: (t, v) => `the next round begins with ${v}`, fro: (t, v) => `from ${last(t)} it goes to ${v}`, clock: (t, v, p) => `after ${last(t)} comes ${v}${(p > 6 ? v > last(t) : v < last(t)) ? `, because 12 ${p > 6 ? 'comes before' : 'is followed by'} 1` : ''}`, digits: (t, v) => `${last(t)} and ${Math.floor(last(t) / 10)} and ${last(t) % 10} make ${v}`, lastdigit: (t, v) => `${last(t)} and ${last(t) % 10} make ${v}`, firstdigit: (t, v) => `${last(t)} and ${Math.floor(last(t) / 10)} make ${v}`, back2: (t, v) => `twice ${t[t.length - 2]} is ${v}`, fib2: (t, v) => `${last(t)} and twice ${t[t.length - 2]} make ${v}`, count: (t, v) => `${last(t)} becomes ${v}`, apart: (t, v) => `${t[t.length - 2]} and ${last(t)} are ${v} apart`
  };
  P.EX = EX;
  /** Numbers that come to mind without a look at the whole row. */
  const HABIT = t => { const a = last(t), b = t[t.length - 2], c = t[t.length - 3], d = t[t.length - 4]; return [2 * a - b, a + b - c, 2 * b - d, 2 * a, a + b, a + 1, b, t[0]].filter(v => Number.isInteger(v) && v >= 0 && v < 100); };
  P.HABIT = HABIT;
  function rowPuzzle(t, his, mine, level) {
    const all = P.nexts(t), own = his.map(h => P.nextOf(t, h)), v = P.nextOf(t, mine), else_ = [...all].filter(([n]) => !own.includes(n)); if (!all.has(v) || own.includes(v) || /^even(one|dbl|tpl)$/.test(all.get(v).id) || own.some(n => all.get(n) && /^even(one|dbl|tpl)$/.test(all.get(n).id)) || else_.length > 4 || else_.some(([n, r]) => n !== v && ['step', 'times'].includes(r.id))) return null;
    { const low = v => { const x = all.get(v); return { id: x.id, p: x.p }; }; his = own.map(low); mine = low(v); } if (level > 6 && ['step', 'times'].includes(mine.id)) return null;      // too plain up there
    const d = { row: t, his, mine, why: '' }, words = `${cap(P.tellOf(mine))}: ${(EX[mine.id] || ((t, v) => `from ${last(t)} it goes to ${v}`))(t, v, mine.p)}.`; d.why = words + (words.split(/\s+/).length < 20 ? ' That fits as well.' : ''); const it = { data: d, answer: v }, no = uniq(HABIT(t)).filter(n => !P.judge(it, n).right && !own.includes(n)), ends = no.map(n => [n, P.run(it, n).say]), q = ends.find(x => /says no/.test(x[1])) || ends.find(x => /said no/.test(x[1])) || ends[0];
    return { ask: his.length > 1 ? 'Find a third rule. Which number comes next then?' : 'Another rule fits, too. Which number comes next then?', data: d, answer: v, trap: q ? { move: 'fits', answer: q[0] } : null, d: 0.5 };
  }
  P.rowPuzzle = rowPuzzle;
  /** A row of the table: “3 4 6 9>12>11”, the numbers, what the Voice says comes next (one or two numbers), and the other answer. The rules are worked out again from the numbers. */
  P.readRow = (x, level) => { const [t, his, mine] = x.split('>').map(l => l.split(' ').map(Number)), all = P.nexts(t), rule = n => all.get(n); return his.concat(mine).every(rule) ? rowPuzzle(t, his.map(rule), rule(mine[0]), level) : null; };
  const rows = (id, lv, say) => add(id, lv, say, (r, level) => P.readRow(r.pick(ROWS[id][level]), level));
  /* rows: begin */
  const ROWS = {};
  /* rows: end */
  P.ROWS = ROWS;

  rows('stepsum', [4, 6], 'The same numbers: look at the steps, put them together, or let them go round.');
  rows('rounds', [5, 7], 'It came round once. Will the next round be the same, a shorter one, or no round at all?');
  rows('doubleone', [6, 8], 'Two things can take turns, and one of them can be doubling, or three times as much.');
  rows('allbefore', [7, 9], 'How many go into the next one: two, three, or all that came before?');
  rows('woven', [7, 9], 'One row, or two rows that take turns.');
  rows('forward', [8, 10], 'A walk with steps to and fro: where does the pattern of steps begin again?');
  rows('stepfib', [9, 11], 'Do with the steps what one does with numbers: the last two make the next.');
  rows('feeds', [9, 12], 'The row feeds on itself: each number brings what it needs for the next.');
  rows('third', [10, 12], 'Two rules are found, and still the row isn’t used up.');

  /* ---------- how the screen works, and the first row ---------- */
  P.controls = () => ({ ask: 'Both rules fit this step. Which start parts them?', data: { ex: [20, 30], his: ['more', 10], mine: ['ten'], opts: [40, 70, 35, 50], why: 'From 35 it is 45 or 40. From 40, 50 and 70 both rules make the same.', win: 'Here they part.', tip: 'Which start is different from the others?' }, answer: 2, trap: null, d: 0,
    guide: [{ say: 'From 20 both rules make 30. From 35 one makes 45, the other 40. Tap 35.', at: 'o2' }, { say: 'Here they part. Tap Check.', at: 'main' }] });
  const first = () => ({ ask: 'Another rule fits, too. Which number comes next then?', data: { row: [0, 1, 2, 3], his: [{ id: 'step', p: 1 }], mine: { id: 'three', p: 1 }, why: 'The last three together: 1, 2, 3 make 6. That fits as well.' }, answer: 6, trap: null, d: 0.2, level: 4, guide: [{ say: 'The Voice counts on. But 0, 1 and 2 make 3. Then 1, 2 and 3 make …? Type a 6.', at: 'd6' }, { say: 'A second rule, and it fits the whole row. Check it.', at: 'main' }] });
  first.once = 'row'; P.script = {}; for (const i of P.ideas) if (!['nexteven', 'clock', 'digits', 'roundup', 'owndigits', 'carry'].includes(i.id)) P.script['first_' + i.id] = first;

  /* ---------- Show me ----------
     LOOK: what to look at for the other rule, [cell, sentence]. SEEN: one place where it can be seen. */
  const LOOK = {
    step: () => [1, 'Write the steps between the numbers down. That is enough here.'], times: t => [1, `How many times ${t[0]} is ${t[1]}? And the next one?`], grow: () => [1, 'Look at the steps, not at the numbers. What becomes of the steps?'], dsteps: () => [1, 'Look at the steps, not at the numbers. What becomes of the steps?'], stepfib: () => [3, 'Write the steps down. Can two of them make the next one?'], turns: () => [1, 'Write the steps down. Does one of them come back?'], turns3: () => [1, 'Write the steps down. Where do they begin again?'],
    fib: () => [2, 'Put numbers together instead of looking at the steps.'], fib1: () => [2, 'Put two numbers together. The next one is almost that.'], three: () => [3, 'Put numbers together. Two are not enough.'], all: () => [t_ => t_.length - 1, 'Put everything before the last number together.'], prod: () => [2, 'Two numbers can do more together than be added.'], dbl: () => [1, 'Two different things can take turns, and one of them is doubling.'], tpl: () => [1, 'Two different things can take turns, and one of them is three times as much.'], back3: () => [2, 'Compare each number with the one two before it.'], woven: () => [2, 'Cover every second number. What is left?'],
    again: () => [0, 'Think of the row as rounds. Where does it come back to the start?'], shorter: () => [0, 'Think of the row as rounds. Are the rounds equally long?'], longer: () => [0, 'Think of the row as rounds. Are the rounds equally long?'], fro: () => [1, 'Follow the numbers up and down. Where do they turn?'], clock: () => [1, 'Think of a clock. What comes after twelve?'], digits: t => [0, `Take ${t[0]} apart into its two digits.`], lastdigit: t => [0, `Take ${t[0]} apart into its two digits.`], firstdigit: t => [0, `Take ${t[0]} apart into its two digits.`], back2: () => [2, 'Compare each number with the one two before it.'], fib2: () => [2, 'Put two numbers together, and take one of them twice.'], apart: () => [2, 'How far are two neighbours apart?'], line: () => [1, 'Nearly double, or nearly three times as much. What is missing?'], count: () => [1, 'How many times the one before is each number?']
  };
  const sg = d => (d < 0 ? '−' : d ? '+' : '') + Math.abs(d), st = t => t.slice(1).map((x, i) => sg(x - t[i])).join(', ');
  const SEEN = {
    fib: t => [2, `${t[0]} and ${t[1]} make ${t[2]}.`], fib1: (t, p) => [2, `${t[0]} and ${t[1]} make ${t[0] + t[1]}, and ${t[2]} is ${ab(p)}.`], three: t => [3, `${t[0]}, ${t[1]} and ${t[2]} make ${t[3]}.`], all: t => [t.length - 1, `${t.slice(0, -1).join(', ')} make ${last(t)}.`], prod: t => [2, `${t[0]} times ${t[1]} is ${t[2]}.`], dbl: (t, p) => { const i = p[1] ? 1 : 2; return [i, `From ${t[i - 1]} to ${t[i]} ${p[0] ? `it is ${ab(p[0])}` : 'nothing changes'}. ${t[i + 1]} is twice ${t[i]}.`]; },
    woven: t => [2, `One row is ${t.filter((x, i) => i % 2 === 0).join(', ')}. The other is ${t.filter((x, i) => i % 2).join(', ')}.`], again: (t, p) => [p, `With ${t.slice(p)[0]} it begins again: ${t.slice(0, p).join(', ')}.`], shorter: (t, p) => [p, `The first round has ${num(p)} numbers, the second only ${num(p - 1)}.`], clock: t => [t.length - 1, `From ${t[t.length - 2]} to ${last(t)} fits a clock as well.`], digits: t => [1, `${t[0]} and ${Math.floor(t[0] / 10)} and ${t[0] % 10} make ${t[1]}.`], lastdigit: t => [1, `${t[0]} and ${t[0] % 10} make ${t[1]}.`], firstdigit: t => [1, `${t[0]} and ${Math.floor(t[0] / 10)} make ${t[1]}.`], back2: t => [2, `Twice ${t[0]} is ${t[2]}.`], fib2: t => [2, `${t[1]} and twice ${t[0]} make ${t[2]}.`], apart: t => [2, `${t[0]} and ${t[1]} are ${t[2]} apart.`]
  };
  SEEN.tpl = (t, p) => { const i = p[1] ? 1 : 2; return [i, `From ${t[i - 1]} to ${t[i]} ${p[0] ? `it is ${ab(p[0])}` : 'nothing changes'}. ${t[i + 1]} is three times ${t[i]}.`]; }; SEEN.back3 = t => [2, `Three times ${t[0]} is ${t[2]}, and three times ${t[1]} is ${t[3]}.`];
  /* the rarer ones */
  Object.assign(LOOK, {
    third: () => [3, 'Put two numbers together that don’t stand side by side.'], pair: () => [3, 'Leave out the last number, and look at the two before it.'], fibup: () => [2, 'Put two numbers together, and take one of them twice.'], fibdbl: () => [2, 'Put two numbers together. The next one is far more than that.'], prod1: () => [2, 'Take two numbers times each other. The next one is almost that.'], prod3: () => [3, 'Three numbers can do more together than be added.'], all1: () => [2, 'Put everything before a number together. The number is almost that.'], three1: () => [3, 'Put three numbers together. The next one is almost that.'],
    evenstep: () => [1, 'Write the steps down, and look at every second one only.'], turnpair: () => [1, 'Take the first two numbers as a pair. What becomes of the pair?'], steps3: () => [1, 'Look at the steps. How many times the one before is each step?'], stephalf: () => [1, 'Look at the steps. What part of the one before is each step?'], tofro: () => [1, 'It goes forth and back. What becomes of the length of the steps?'], halfway: () => [2, 'Where does each number lie between the two before it?'], primes: () => [0, 'Which of these numbers can be shared out evenly?'], stepprimes: () => [1, 'Write the steps down. Which of them can be shared out evenly?'], stepsquares: () => [1, 'Write the steps down. Each of them is a number times itself.'], halfturn: () => [1, 'Two different things can take turns, and one of them is taking half.']
  });
  const STEPPY = ['step', 'times', 'grow', 'dsteps', 'stepfib', 'turns', 'turns3', 'fro', 'line', 'steps3', 'stephalf', 'tofro', 'evenstep', 'halfway', 'stepprimes', 'stepsquares'];      // seen in the steps between the numbers
  Object.assign(SEEN, {
    third: t => [3, `${t[2]} and ${t[0]} make ${t[3]}.`], pair: t => [3, `${t[0]} and ${t[1]} make ${t[3]}, and the ${t[2]} is left out.`], fibup: t => [2, `Twice ${t[1]} and ${t[0]} make ${t[2]}.`], fibdbl: t => [2, `${t[0]} and ${t[1]} make ${t[0] + t[1]}, and twice that is ${t[2]}.`], prod1: (t, p) => [2, `${t[0]} times ${t[1]} is ${t[0] * t[1]}, and ${t[2]} is ${ab(p)}.`], prod3: t => [3, `${t[0]} times ${t[1]} times ${t[2]} is ${t[3]}.`], all1: (t, p) => [2, `${t[0]} and ${t[1]} make ${t[0] + t[1]}, and ${t[2]} is ${ab(p)}.`], three1: (t, p) => [3, `${t[0]}, ${t[1]} and ${t[2]} make ${t[0] + t[1] + t[2]}, and ${t[3]} is ${ab(p)}.`], turnpair: t => [2, `First ${t[0]} and ${t[1]}, then ${t[2]} and ${t[3]}.`], halfturn: (t, p) => { const k = p[1] ? 2 : 1; return [k, `${t[k]} is half of ${t[k - 1]}.`]; }, primes: t => [t.length - 1, `Nothing but 1 and ${last(t)} divides ${last(t)}, and so with the others.`]
  });
  const seen = d => { const h = d.mine, t = d.row, x = SEEN[h.id] && SEEN[h.id](t, h.p); if (x) return x; return STEPPY.includes(h.id) ? [t.length - 1, `The steps are ${st(t)}.`] : [t.length - 1, `“${cap(P.tellOf(h))}” fits up to this ${last(t)}.`]; };
  TR.helps['twoways.numbers'] = {
    ask: 'else', kind: 'Say the Voice’s rule in your own words. Then ask what else would make the same numbers.',
    where(it) { const d = it.data; if (d.opts) { const n = d.opts[it.trap ? it.trap.answer : d.opts.findIndex((x, i) => i !== it.answer)]; const say = `From ${n} both rules make ${P.doStep(d.his, n)}. ${d.tip}`; return { at: 'his', say: say.split(/\s+/).length > 16 ? `From ${n} both rules make ${P.doStep(d.his, n)}. Look for a different kind of start.` : say }; } const [i, say] = LOOK[d.mine.id](d.row); return { at: 'n' + (typeof i === 'function' ? i(d.row) : i), say }; },
    decided(it) { const d = it.data; if (d.opts) { const n = d.opts[it.answer]; return { at: 'mine', say: `From ${n} the two rules make ${P.doStep(d.his, n)} and ${P.doStep(d.mine, n)}.` }; } const [i, say] = seen(d); return { at: 'n' + i, say }; }
  };
})();
