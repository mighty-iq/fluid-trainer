/* Ideas for Guess my rule, with numbers. `say` is what there is to understand about testing.
   Every puzzle is a list of four rules that fit all numbers at the start; one of them is drawn, each as often as the others. The first of the list is the one that the numbers at the start suggest.
   From height 4 on `careless` throws out what falls to a habit: a number tells something only where the four rules part, and those places have to be looked for. */
(function () {
  'use strict';
  const TR = globalThis.TR, P = TR.places['guess.numbers'], G = P.G, ALL = G.ALL, S = n => String(n), last = l => l[l.length - 1], turn = n => +[...S(n)].reverse().join(''), cap = s => s[0].toUpperCase() + s.slice(1), WORD = ['no', 'one', 'two', 'three', 'four', 'five'];
  const plain = (r, n) => G.fits(r, n, []), clamp = n => TR.clamp(n, 1, 99), range = (a, b, s) => { const l = []; for (let n = a; n <= b; n += s || 1) l.push(n); return l; };

  /* ---------- players who don't look at the rules ----------
     What a sequence of tests is worth: the share of groups it makes of the four rules. A quarter: nothing learnt. */
  /** For gates that don't remember: what each number says about the four, as four bits. */
  const bits = d => { const o = Array(100).fill(0); for (const n of ALL) d.list.forEach((r, i) => { if (plain(r, n)) o[n] |= 1 << i; }); return o; };
  const groups = l => { const s = new Set(); for (let i = 0; i < 4; i++) s.add(l.map(m => m >> i & 1).join('')); return s.size / 4; };
  const ROUND = [50, 10, 90, 20], ENDS = [99, 1, 50, 2];
  /** The next number of a habit. d: the puzzle · seq: all numbers sent · i: how many of them are the player's */
  const HABITS = {
    next: (d, q, i) => { const y = d.given.filter((n, j) => G.play(d.list[0], d.given)[j]), s = y.length > 1 ? y[y.length - 1] - y[0] : 10, n = last(y) + s * (i + 1); return n > 99 ? n - 99 : n; },
    up: (d, q, i) => q[d.given.length - 1] + i + 1, down: (d, q, i) => q[d.given.length - 1] - i - 1, ten: (d, q, i) => q[0] + 10 * (i + 1), less: (d, q, i) => q[0] - 10 * (i + 1), turned: (d, q, i) => turn(d.given[i % d.given.length]), double: (d, q, i) => 2 * d.given[i % d.given.length], half: (d, q, i) => Math.floor(d.given[i % d.given.length] / 2),
    round: (d, q, i) => ROUND[i], ends: (d, q, i) => ENDS[i], again: (d, q) => last(q), first: (d, q) => q[0], onward: (d, q, i) => last(q) + 1, small: (d, q, i) => i + 1, over: (d, q) => Math.max(...q) + 5
  };
  P.HABITS = HABITS;
  /** What each habit gets out of the numbers it may send, and any numbers at all. */
  function careless(d) {
    const T = d.tests, res = {}, m = d.mem ? null : bits(d);
    for (const k in HABITS) {
      if (!d.mem && ['again', 'first', 'onward'].includes(k)) continue;
      const q = d.given.slice(), l = []; for (let i = 0; i < T; i++) { let n = clamp(HABITS[k](d, q, i)); if (!d.mem) { for (let j = 0; q.includes(n) && j < 99; j++) n = (n * 37 + 58) % 99 + 1; l.push(m[n]); } q.push(n); }
      res[k] = d.mem ? shareOf(d, q) : groups(l);
    }
    if (!d.mem) { const free = ALL.filter(n => !d.given.includes(n)), c = {}; for (const n of free) c[m[n]] = (c[m[n]] || 0) + 1; const keys = Object.keys(c).map(Number), go = (l, p, left, k) => { if (!k) return p * groups(l); let r = 0; for (const x of keys) if (left[x]) { const q = Object.assign({}, left); q[x]--; r += go(l.concat(x), p * left[x] / (free.length - l.length), q, k - 1); } return r; }; res.any = go([], 1, c, T); }
    else { const f = d.list.map((_, i) => i), o = G.kinds(d, d.given, f); res.any = 0.25 + 0.25 * T * Object.keys(o).filter(k => k.includes('0') && k.includes('1')).reduce((s, k) => s + o[k].length, 0) / 99; }
    return res;
  }
  const shareOf = (d, q) => new Set(d.list.map(r => G.play(r, q).map(Number).join(''))).size / 4;
  P.careless = careless;

  /* Habits with some chance in them: what they get on average, over a dozen tries with the same dice for the same puzzle. named: a number that is printed on a card · near: one beside it */
  const digit = r => r.range(1, 9), LOOSE = {
    named: (d, q, r, l) => l.length ? r.pick(l) : r.range(1, 99), beside: (d, q, r, l) => l.length ? r.pick(l) + r.pick([-1, 1]) : r.range(1, 99), small: (d, q, r) => digit(r), fives: (d, q, r) => 5 * r.range(1, 19), fifty: (d, q, r) => r.range(44, 56), close: (d, q, r) => r.pick(q) + r.pick([-6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6]),
    middle: (d, q) => Math.round((last(q) + q[q.length - 2]) / 2), centre: (d, q) => Math.round((Math.max(...q) + last(q)) / 2), above: (d, q, r) => last(q) + r.range(1, 4), below: (d, q, r) => last(q) - r.range(1, 4), top: (d, q, r) => Math.max(...q) + r.range(1, 4), under: (d, q, r) => Math.max(...q) - r.range(1, 4), first: (d, q, r) => q[0] + r.range(1, 4), underfirst: (d, q, r) => q[0] - r.range(1, 4),
    turned: (d, q, r, l, y) => turn(r.pick(y(q))) || r.range(1, 99), group: (d, q, r) => r.range(2, 13), amid: (d, q, r, l) => l.length > 1 ? Math.round((r.pick(l) + r.pick(l)) / 2) : r.range(1, 99), times: (d, q, r, l, y) => { const x = r.pick(y(q)); return r.chance(0.5) ? 2 * x : Math.round(x / 2); }, kin: (d, q, r, l, y) => r.pick(y(q)) + r.pick([-6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6]), same10: (d, q, r, l, y) => 10 * Math.floor(r.pick(y(q)) / 10) + r.range(0, 9), end: (d, q, r, l, y) => 10 * r.range(0, 9) + r.pick(y(q)) % 10,
    front: (d, q, r) => +(r.pick([...S(last(q))]) + S(digit(r))), back: (d, q, r) => +(S(digit(r)) + r.pick([...S(last(q))]))
  };
  const WATCH = ['turned', 'times', 'kin', 'same10', 'end'];                      // these start from a number that went in, so each of the four is the gate in turn
  /** What a habit gets on average: right first time, with a card that still fits at the end. upto: stop at the first habit that gets more than this. */
  function loose(d, upto) {
    const r = TR.rng('loose ' + d.given.join() + d.list.map(G.tell).sort().join()), l = d.list.flatMap(q => (G.tell(q).match(/\d+/g) || []).map(Number)).filter(n => n > 0 && n < 100), m = d.mem ? null : bits(d), res = {};
    for (const k of ['turned', 'named', 'back', 'front', 'middle', 'small', 'under'].concat(Object.keys(LOOSE)).filter((k, i, a) => a.indexOf(k) === i)) {
      let sum = 0; const see = WATCH.includes(k), W = see || d.mem && (k === 'front' || k === 'back') ? 64 : 24; for (let i = 0; i < W; i++) {
        if (upto && (i === 8 && sum / 8 > upto + 0.1 || i === 24 && sum / 24 > upto + 0.04)) { sum = W; break; }
        const q = d.given.slice(), got = [], g = d.list[i % 4], yes = see ? q => { const y = G.play(g, q); return q.filter((_, j) => y[j]); } : null; for (let t = 0; t < d.tests; t++) { let n = 0; for (let z = 0; z < 30; z++) { n = clamp(z < 8 ? LOOSE[k](d, q, r, l, yes) : r.range(1, 99)); if (d.mem || !q.includes(n)) break; } q.push(n); if (m) got.push(m[n]); }
        if (see) { const y = G.play(g, q); sum += 1 / d.list.filter(x => TR.same(G.play(x, q), y)).length; } else sum += m ? groups(got) : shareOf(d, q);
      } res[k] = sum / W; if (upto && res[k] > upto) break;
    } return res;
  }
  P.LOOSE = LOOSE; P.loose = loose;

  /** o: { given, list: four rules, the narrow one first, tests, mem, dress, win: (rule, place) → text, tip: text or (rule, place) → text, free: no look at the habits (heights 1 to 3), most: how many habits may learn something, thin: habits that would learn something too often here } */
  function build(r, o) {
    const no = w => { P.lastWhy = w; return null; }; if (o.given.some(n => !(n >= 1 && n <= 99)) || !o.mem && new Set(o.given).size < o.given.length) return no('given');
    const seen = G.play(o.list[0], o.given); if (!seen.includes(true) || !o.list.every(q => G.play(q, o.given).every((y, i) => y === seen[i]))) return no('unlike'); if (new Set(o.list.map(G.tell)).size < 4) return no('twice'); if (o.list.some(q => G.tell(q).split(/\s+/).length > 14)) return no('long');
    const at = r.shuffle([0, 1, 2, 3]), k = r.int(4), d = { given: o.given, list: at.map(i => o.list[i]), k, tests: o.tests, good: null, narrow: at.indexOf(0), mem: !!o.mem };
    if (!G.plan(d, d.given, [0, 1, 2, 3], o.tests)) return no('plan'); if (o.exact && G.plan(d, d.given, [0, 1, 2, 3], o.tests - 1)) return no('too short');
    if (o.soon && Object.values(loose(d, P.limit || o.loose || 0.64)).some(x => x > (P.limit || o.loose || 0.64))) return no('loose');
    if (!o.free) { if (P.peek) P.peek(d); const c = careless(d), l = Object.values(c); if (c.any > (o.any || 0.39)) return no('any ' + c.any.toFixed(2)); if (l.filter(x => x > 0.25 && x < 0.999).length > (o.most || (d.mem ? 8 : 5)) || l.some(x => x > 0.9) || (o.thin || []).some(h => c[h] > 0.25 && r.chance(o.hard ? 0.85 : 0.6))) return no('habits'); }
    if (!o.free && !o.soon && Object.values(loose(d, P.limit || o.loose || 0.64)).some(x => x > (P.limit || o.loose || 0.64))) return no('loose');
    const said = i => `${G.says(d.list[i])} ${typeof o.tip === 'function' ? o.tip(d.list[i], at[i]) : o.tip}`; if ([0, 1, 2, 3].some(i => said(i).split(/\s+/).length > 25)) return no('why');      // all four, not only the gate's: a card that is never the gate could be crossed out unseen
    const rule = d.list[k], j = at[k]; d.good = G.good(d); if (!d.good || d.good.length > o.tests) return no('good');
    d.win = typeof o.win === 'function' ? o.win(rule, j) : o.win; d.why = said(k);
    if (o.level > 3) d.open = true; if (o.dress) d.dress = o.dress; P.lastWhy = '';
    return { ask: o.dress === 'sweets' ? 'Each number is a group of children. Which groups get in?' : o.mem ? 'This gate remembers. What is its rule?' : 'Send numbers to the gate. What is its rule?', data: d, answer: k, trap: k === d.narrow ? null : { move: 'settle', answer: d.narrow }, d: o.d === undefined ? 0.5 : o.d };
  }
  const add = (id, lv, say, draw, more) => P.ideas.push(Object.assign({ id, lv, say, draw(r, level) { for (let i = 0; i < (P.oneTry ? 1 : 12); i++) { const o = draw(r, level); if (!o) continue; const x = build(r, Object.assign({ level, free: level < 4 }, o)); if (x) return x; } return null; } }, more || {}));
  const pack = (k, kind) => kind ? ['pack', k, kind] : ['pack', k], span = (a, b, kind) => kind ? ['span', a, b, kind] : ['span', a, b], table = (k, kind) => kind ? ['table', k, kind] : ['table', k], any = ['any'], odd = ['odd'], even = pack(2), up = (r, l) => l.slice().sort((a, b) => a - b);
  /** Numbers that all four rules let in, or keep out. */
  const all = (list, y, f) => ALL.filter(n => list.every(q => plain(q, n) === y) && (!f || f(n)));

  /* ---------- heights 1 to 3 ---------- */
  add('wider', [1, 3], 'The rule can be wider than the examples. Send what the narrow rules would refuse.', (r, level) => {
    const a = r.pick(level === 1 ? [20, 30, 15, 10, 40] : level === 2 ? [12, 18, 30] : [12, 18, 24, 36]), parts = { 10: [pack(5), even, span(10, 99)], 40: [pack(20), pack(10), pack(5), even], 15: [pack(5), odd, pack(3)], 20: [pack(10), pack(5), even], 30: level === 1 ? [pack(10), pack(5), even] : [pack(10), pack(5), pack(3), pack(6), even, pack(15)], 12: [pack(6), pack(4), pack(3), even], 18: [pack(9), pack(6), pack(3), even], 24: [pack(12), pack(8), pack(6), pack(4), even], 36: [pack(12), pack(9), pack(6), pack(4), pack(18), even] }[a];
    const list = [pack(a)].concat(r.sample(parts, 3)), mult = range(a, 99, a).filter(n => a !== 15 || n % 2), given = up(r, r.sample(mult, Math.min(mult.length, r.pick([2, 3])))); if (level > 2) { const l = all(list, false); if (!l.length) return null; given.splice(r.int(given.length + 1), 0, r.pick(l)); }
    return { given, list, tests: level < 3 ? 4 : 3, win: q => q[0] === 'pack' && q[1] === a ? 'As narrow as it looked, for once.' : 'It was wider than it looked.', tip: 'One more number of the same row proves nothing. Send one that breaks it.' };
  });
  add('open', [1, 2], 'Maybe there is no rule at all. Send something wild.', (r, level) => {
    const tens = r.pick([10, 20, 30, 40]), d = r.range(1, 9), form = r.pick(level === 1 ? ['tens', 'fives', 'small'] : ['twins', 'digit', 'decade']);
    const [given, list] = {
      tens: () => [range(tens, tens + 20, 10), [pack(10), even, pack(5), any]], fives: () => [up(r, r.sample([5, 15, 25, 35, 45, 55, 65, 75, 85, 95], 3)), [['end', 5], pack(5), odd, any]], small: () => [up(r, r.sample([2, 4, 6, 8], 3)), [even, span(1, 9), span(1, 50), any]],
      twins: () => { const o = r.int(2); return [up(r, r.sample(o ? [11, 33, 55, 77, 99] : [22, 44, 66, 88], 3)), [pack(11), o ? odd : even, span(10, 99), any]]; }, digit: () => [up(r, r.sample(range(1, 9).filter(x => x !== d).map(x => 10 * x + d), 3)), [['end', d], ['has', d], d % 2 ? odd : even, any]], decade: () => { const x = r.range(2, 8); return [up(r, r.sample(range(1, 9), 3)).map(n => 10 * x + n), [span(10 * x, 10 * x + 9), ['has', x], span(10, 99), any]]; }
    }[form]();
    return { given, list, tests: level === 1 ? 4 : 3, win: q => q[0] === 'any' ? 'It lets everybody in. It only looks strict.' : 'So there was a rule after all.', tip: q => q[0] === 'any' ? 'The first numbers only looked like a rule. Something wild shows it.' : 'A number that looks wrong tells more than one that looks right.' };
  });
  add('place', [2, 3], 'Is it the digit, or the place where it stands? Put it in the other place.', (r, level) => {
    if (level === 2) { const d = r.range(1, 9); return { given: up(r, r.sample(range(1, 9).filter(x => x !== d).map(x => 10 * x + d), 3)), list: [['end', d], ['has', d], d % 2 ? odd : even, span(10, 99)], tests: 4, win: q => q[0] === 'has' ? 'It only wants to see that digit somewhere.' : q[0] === 'end' ? 'The digit alone is not enough. It wants it at the end.' : 'The digit was just for show.', tip: `Send the ${d} in front, or a number without it that fits another rule.` }; }
    const [a, b] = r.sample(range(1, 9), 2), t = a + b; if (t < 4 || t > 14 || a === b) return null;
    return { given: r.shuffle([10 * a + b, 10 * b + a]), list: [['pair', Math.min(a, b), Math.max(a, b)], ['has', a], ['has', b], ['sum', t]], tests: 3, win: q => q[0] === 'sum' ? 'It adds up the digits. Which ones they are, it doesn’t mind.' : q[0] === 'pair' ? 'It wants both of them.' : 'One of the two was enough.', tip: `The ${a}, the ${b} or their sum: send one of them alone.` };
  });
  add('mirror', [2, 3], 'A number with one digit reads the same from both ends, too.', (r, level) => {
    const o = r.pick([1, 2]), twins = o === 1 ? [11, 33, 55, 77, 99] : [22, 44, 66, 88], both = ['both'], tip = q => q[0] === 'both' ? 'A number with one digit reads the same from both ends, too.' : q[0] === 'pack' && q[1] === 11 ? 'A single digit stays out, because this gate wants twins.' : 'Twins were only some of them. A number that is no twin shows it.';
    if (level === 2) return { given: up(r, r.sample(twins, r.pick([2, 3]))), list: [pack(11), o === 1 ? odd : even, span(10, 99), both], tests: 4, win: q => q[0] === 'both' ? 'It reads every number from both ends.' : q[0] === 'pack' && q[1] === 11 ? 'It wants twins, and nothing else.' : 'The twins were just for show.', tip };
    const list = [pack(11), both, ['both', o], o === 1 ? ['odds', 1, 1, 1] : ['evens']], out = all(list, false, n => n > 9); return { given: r.shuffle(r.sample(twins, 2).concat(r.pick(out))), list, tests: 3, win: q => q[0] === 'both' ? 'It reads every number from both ends.' : q[0] === 'pack' ? 'It wants twins, and nothing else.' : 'The twins were just for show.', tip };
  });

  /* ---------- heights 4 to 9 ---------- */
  add('between', [4, 6], 'A yes may have two borders. Ask about one at a time.', (r, level) => {
    const s = r.pick([5, 10]), tip4 = 'Two borders are two questions: one number for each.';
    if (level === 4) {      // two lower and two upper borders
      const L = 5 * r.range(4, 9), l = L - r.pick([5, 10]), U = L + 5 * r.range(2, 4), u = U + r.pick([5, 10]); if (u > 85) return null; const list = [span(L, U), span(l, U), span(L, u), span(l, u)], ins = all(list, true, n => n > L && n < U), out = all(list, false), low = out.filter(n => n < l), high = out.filter(n => n > u);
      return { given: r.shuffle(r.sample(ins, 2).concat(r.pick(low), r.pick(high))), list, tests: 2, loose: 0.52, win: 'Not too few and not too many.', tip: tip4 };
    }
    if (level === 5) {      // one inside the other, and each step moves one border
      const a = 5 * r.range(5, 9), z = a + 5 * r.range(3, 5), list = [span(a, z)]; let x = a, y = z; for (const w of r.shuffle(r.pick([[0, 0, 1], [0, 1, 1]]))) { if (w) y += 5; else x -= 5; list.push(span(x, y)); } if (x < 10 || y > 90) return null;
      const ins = all(list, true, n => n > a && n < z), out = all(list, false); return { given: r.shuffle(r.sample(ins, 2).concat(r.pick(out.filter(n => n < x)), r.pick(out.filter(n => n > y)))), list, tests: 2, loose: 0.52, win: 'Not too few and not too many.', tip: 'Each rule lies inside the next one. Start where the second and the third part.' };
    }
    const kind = r.pick([1, 2]), a = 5 * r.range(3, 10), z = a + 5 * r.range(3, 4), more = r.chance(0.5), b = more ? z + 10 : a - 10, wide = more ? k => span(a, b, k) : k => span(b, z, k); if (Math.max(z, b) > 95 || b < 5) return null; const list = [span(a, z, kind), span(a, z), wide(kind), wide(0)], ins = all(list, true, n => n > a && n < z), out = all(list, false).filter(n => Math.min(Math.abs(n - Math.min(a, b)), Math.abs(n - Math.max(z, b))) < 30);
    return { given: r.shuffle(r.sample(ins, 2).concat(r.sample(out, 2))), list, tests: 2, win: q => q[3] ? `${kind === 1 ? 'Odd' : 'Even'} ones only, and a border on each side.` : 'Odd or even was never the question.', tip: 'Odd or even is one question, the border the other.' };
  });
  add('digits', [4, 5], 'Two digits go up, go down or are the same. Try the way you haven’t seen.', (r, level) => {
    const seen = level === 4 ? r.pick([0, 1, 1, 1, 2]) : 1, pick = (l, n) => r.sample(l, n), O = [1, 3, 5, 7, 9], duo = O.flatMap(a => O.map(b => 10 * a + b)), way = n => { const a = Math.floor(n / 10), b = n % 10; return b > a ? 0 : a === b ? 1 : 2; };
    if (level === 4 || r.chance(0.5)) {
      const others = [0, 1, 2].filter(x => x !== seen), rule = l => ['odds', ...[0, 1, 2].map(x => l.includes(x) ? 1 : 0)], list = [rule([seen]), rule([seen, others[0]]), rule([seen, others[1]]), rule([0, 1, 2])], out = ALL.filter(n => n > 9 && !list.some(q => plain(q, n)));
      return { given: r.shuffle(pick(duo.filter(n => way(n) === seen), level === 4 ? 2 : 3).concat(pick(out, level === 4 ? 1 : 2))), list, tests: level === 4 ? 3 : 2, any: 0.41, thin: ['turned', 'ends'], win: q => { const n = q[1] + q[2] + q[3]; return n === 3 ? 'Odd digits, and that is all it asks.' : n === 1 ? ['It only likes them going up.', 'It wants the same digit twice.', 'It only likes them going down.'][seen] : 'One of the three ways it can’t stand.'; }, tip: `${['The same twice', 'Going up', 'Going up'][seen]} is one question, ${['going down', 'going down', 'the same twice'][seen]} the other.` };
    }
    const g = r.range(1, 4), w = r.pick([1, -1]), kind = r.pick([1, 2]), list = [['apart', g, w, kind], ['apart', g, w], ['apart', g, 0, kind], ['apart', g, 0]], ins = all(list, true), out = ALL.filter(n => n > 9 && !list.some(q => plain(q, n)) && Math.abs(Math.floor(n / 10) - n % 10) < 7); if (ins.length < 2) return null;
    return { given: r.shuffle(pick(ins, 2).concat(pick(out, 2))), list, tests: 2, win: q => q[2] ? q[3] ? 'It wants both. A fussy gate.' : 'Odd or even was just for show.' : q[3] ? 'Turned round is fine, too.' : 'Only the distance counts.', tip: `Turned round is one question, ${kind === 1 ? 'an even number' : 'an odd number'} the other.` };
  });
  const TELL = [5, 7, 8, 9, 10, 14, 15, 16, 18, 20, 21, 24, 25, 28, 30];
  /* Bags of sweets. No group is bigger than 13, so the numbers on the cards tell nothing; and any two small groups must not be enough either. */
  const BAGS = [16, 18, 20, 24, 28, 30, 36, 40, 42, 45, 48, 54, 56, 60, 66, 70, 72, 75, 80, 84, 90, 96], MOST = 13;
  add('share', [5, 7], 'Which group could share one bag and not the other? Send that one.', (r, level) => {
    for (let i = 0; i < 400; i++) {
      const bags = r.sample(BAGS.slice(0, level === 5 ? 14 : 22), level === 5 ? 3 : 4), list = up(r, bags).map(t => ['share', t, MOST]).concat(level === 5 ? [['group', MOST]] : []), m = [0].concat(range(1, MOST).map(n => list.reduce((x, q, j) => x | (plain(q, n) ? 1 << j : 0), 0))), ins = range(2, MOST).filter(n => m[n] === 15), out = level === 5 ? range(15, 40) : range(5, MOST).filter(n => !m[n]); if (ins.length < 2 || !out.length) continue;
      const given = r.shuffle(r.sample(ins, Math.min(level === 7 ? 2 : 3, ins.length))).concat(r.pick(out)), few = range(1, 9).filter(n => !given.includes(n)); let t = 0, c = 0; for (const x of few) for (const y of few) if (x < y) { t += groups([m[x], m[y]]); c++; } if (t / c > (level === 5 ? 0.58 : 0.56) || !range(1, MOST).some(x => range(1, x).some(y => groups([m[x], m[y]]) === 1))) continue;
      return { given, list, tests: 2, most: 9, loose: level === 5 ? 0.58 : 0.63, dress: 'sweets', win: q => q[0] === 'group' ? 'No sweets at all. It only keeps the crowd small.' : `${q[1]} sweets in the bag.`, tip: 'Find a group that can share one bag, but not the other.' };
    } return null;
  });
  /** A number near the others that stays out, more often above them than below. */
  const nearNo = (r, list, near) => { const top = Math.max(...near), l = all(list, false, x => near.some(y => Math.abs(x - y) < 25)), high = l.filter(x => x > top); return [r.pick(high.length && r.chance(0.6) ? high : l)]; };
  const TWINS = {
    ten(r, level) { const d = r.range(3, 7), up1 = r.chance(0.5), list = level < 5 ? [span(10 * d, 10 * d + 9), ['begin', d], span(10 * d, 10 * d + 15), span(10 * d - 5, 10 * d + 9)] : [span(10 * d, 10 * d + 9), ['begin', d], ['has', d], up1 ? span(10 * d, 10 * d + 19) : span(10 * d - 10, 10 * d + 9)], ins = ALL.filter(n => Math.floor(n / 10) === d && n % 11 && (list[2][0] === 'has' || Math.abs(n % 10 - d) > 1)), given = r.sample(ins, 2); return { given: r.shuffle(given.concat(nearNo(r, list, given))), list, win: q => q[0] === 'begin' ? `It looks at the first digit. The ${d} alone will do.` : q[0] === 'has' ? 'One look at the digits is all it takes.' : 'It looks at the size, not at the digits.', tip: `The ${d} alone begins with a ${d}, and it isn’t from ${10 * d} to ${10 * d + 9}.` }; },
    five(r) { const given = r.sample([15, 45, 75], 2), list = [table(15, 1), table(15), ['end', 5], table(5)]; if (r.chance(0.4)) given.push([15, 45, 75].find(n => !given.includes(n))); return { given: r.shuffle(given.concat(nearNo(r, list, given))), list, win: q => q[0] === 'end' ? 'It only looks at the end.' : q[1] === 5 ? 'It goes through the whole table.' : 'It was as narrow as it looked, or nearly.', tip: 'Two numbers would do: 25 and 30.' }; },
    eleven(r) { const o = r.pick([1, 2]), twins = o === 1 ? [11, 33, 55, 77, 99] : [22, 44, 66, 88], list = [table(11, o), table(11), ['both', o], ['both']], given = r.sample(twins, 2); return { given: r.shuffle(given.concat(nearNo(r, list, given))), list, win: q => q[0] === 'both' ? 'It reads every number from both ends.' : 'It wants twins, and nothing else.', tip: `Two numbers would do: ${o === 1 ? 3 : 4} and ${o === 1 ? 44 : 55}.` }; },
    twelve(r) { const given = r.sample([12, 24, 36, 48], 3), list = [table(12), ['twice'], table(6), ['evenup']]; return { given: r.shuffle(given.concat(nearNo(r, list, given))), list, win: q => q[0] === 'table' ? q[1] === 12 ? 'It wants the twelves, all of them.' : 'It was wider than it looked.' : 'It looks at the digits, not at the table.', tip: 'After 48 comes 60, and there the digits no longer double.' }; },
    nine(r) { if (r.chance(0.5)) { const given = [9].concat(r.sample([18, 27, 36, 45], 2)), list = [['only', 9, 45], ['sum', 9], table(9), table(3)]; return { given: r.shuffle(given.concat(nearNo(r, list, given))), list, win: q => q[0] === 'sum' ? 'It adds up the digits.' : q[0] === 'only' ? 'Five numbers, and not one more.' : 'It goes on to the end.', tip: 'Of 9, 18, 27 and so on only 99 has another sum.' }; }
      const given = [9].concat(r.sample([27, 45, 63, 81], 2)), list = [['sum', 9, 1], ['sum', 9], table(9, 1), table(9)]; return { given: r.shuffle(given.concat(nearNo(r, list, given))), list, win: q => q[0] === 'sum' ? 'It adds up the digits.' : 'It goes through the whole table.', tip: 'Of 9, 18, 27 and so on only 99 has another sum.' }; }
  };
  add('twins', [4, 8], 'Two rules look like one. Somewhere they part: look for that number.', (r, level) => { const f = r.pick({ 4: ['ten'], 5: ['ten'], 6: ['eleven', 'five'], 7: ['twelve', 'eleven'], 8: ['nine'] }[level]), o = TWINS[f](r, level); return o && Object.assign(o, { tests: 2, loose: level < 6 ? 0.58 : 0.64, thin: ['turned', 'double', 'small', 'ends', 'half', 'round'] }); });
  /* two reasons: each of them in a narrow and a wider form. [narrow, wider] */
  const REASONS = r => { const d = r.range(2, 9), t = r.range(3, 7); return [[['end', d], ['has', d]], [span(1, 9), span(1, r.pick([14, 15, 19]))], [span(90, 99), span(r.pick([80, 85]), 99)], [pack(20), pack(10)], [pack(10), pack(5)], [pack(11), ['both']], [span(10 * t, 10 * t + 9), ['begin', t]], [span(10 * t, 10 * t + 9), span(10 * t, 10 * t + 15)]]; };
  add('reasons', [7, 8], 'Every yes may have its own reason. Send a number that has only one of them.', (r, level) => {
    const [[a, A], [b, B]] = r.sample(REASONS(r), 2), or = (x, y) => ['or', x, y], list = [or(a, b), or(A, b), or(a, B), or(A, B)], only = (x, Y) => ALL.filter(n => plain(x, n) && !plain(Y, n)), p = only(a, B), q = only(b, A), wide = ALL.filter(n => plain(A, n) && !plain(a, n)), other = ALL.filter(n => plain(B, n) && !plain(b, n)), lost = wide.filter(n => plain(b, n)).concat(other.filter(n => plain(a, n))).length;
    if (p.length < 2 || q.length < 2 || !wide.length || !other.length || a[0] === 'span' && b[0] === 'span' && a[1] === b[1] || (level > 7 ? lost < 1 : lost > 0)) return null;      // height 8: some of the numbers one would like to send go in for the other reason
    const ins = [r.pick(p), r.pick(q)]; if (r.chance(0.5)) ins.push(r.pick(r.chance(0.5) ? p : q)); const given = r.shuffle(ins.concat(nearNo(r, list, ins)));
    return { given, list, tests: 2, thin: ['turned', 'double', 'half', 'ends', 'small', 'round'], win: 'Two reasons, and either one will do.', tip: level > 7 ? 'A number that has both reasons tells nothing.' : 'Two reasons are two questions: one number for each.' };
  });

  /* ---------- gates that remember ---------- */
  /** Numbers for the start, one after the other, on which all four rules agree. want: 1 goes in, 0 stays out · f(n, numbers so far): may this one be taken? */
  function tape(r, list, want, f) { const q = []; for (const y of want) { const n = r.shuffle(ALL).find(n => !q.includes(n) && (!f || f(n, q)) && list.every(x => G.fits(x, n, q) === !!y)); if (!n) return null; q.push(n); } return q; }
  const more = (by, g) => ['more', by, g || 1];
  add('climb', [8, 9], 'It wants more every time. More than what? Look for the number that splits the four.', (r, level) => {
    const a = r.range(28, 60), wide = r.chance(0.5), c = a + (wide ? r.range(15, 28) : r.range(6, 12)), l = a - (wide ? r.range(6, 10) : r.range(14, 26)), g = 5, pool = [more('last'), span(r.range(l + 4, a - 1), 99), more('first'), more('first', g), more('all'), more('all', g)], pickd = r.chance(0.45) ? [0].concat(r.sample([1, 2, 3, 4, 5], 3)) : r.sample([1, 2, 3, 4, 5], 4), list = pickd.sort((x, y) => x - y).map(i => pool[i]), given = level === 8 ? [a, c, l] : [a, r.range(3, l - 4), c, l];
    if (new Set(list.map(q => q[0] + (q[0] === 'more' ? q[1] : ''))).size < 3) return null;
    return { mem: true, given, list: [list[3], list[0], list[1], list[2]], tests: 2, any: 0.41, thin: ['first', 'ten'], win: q => q[0] === 'span' ? 'It remembers nothing. It has one fixed border.' : q[1] === 'all' ? 'Every number has to beat the best.' : q[1] === 'first' ? 'It never forgot the first one.' : 'It only looks at the one before.', tip: 'Each rule draws its border somewhere else. Send a number between two borders.' };
  });
  add('record', [10, 11], 'A number that tells nothing by itself can set up the next one.', (r, level) => {
    const a = r.range(22, 45), b = r.range(4, a - 8), c = a + r.range(10, 18), gap = level > 10, g = r.pick([5, 10]);
    if (r.chance(gap ? 0.55 : 0.4)) return { mem: true, given: r.pick([[a, b, c], [a, c]]).concat(r.chance(0.5) ? [] : []), list: [more('all', g), more('all'), more('last', g), more('last')], tests: 3, exact: true, loose: 0.58, any: 0.41, win: q => q[1] === 'all' ? 'Every number has to beat the best.' : 'It only looks at the one before.', tip: 'Send a low one first, then one between it and the highest.' };
    const x = r.pick([span(r.range(b + 3, a - 1), 99), more('first', g)]); return { mem: true, given: level > 10 ? [a, b, c - r.range(2, 5), c] : [a, b, c], list: [more('all'), more('last'), more('first'), x], tests: 2, exact: true, loose: 0.57, any: 0.42, win: q => q[0] === 'span' ? 'It remembers nothing. It has one fixed border.' : q[1] === 'all' ? 'Every number has to beat the best.' : q[1] === 'first' ? 'It never forgot the first one.' : 'It only looks at the one before.', tip: 'A number that stays out can set up the next one.' };
  });
  const HOW = ['begin', 'has', 'end'], WHICH = ['last', 'any', 'first'], dom = (h, w, o) => ['domino', h, w, o || 'sent'], twoDigits = n => n > 10 && n % 11 && n % 10;
  add('dominoes', [9, 12], 'Number dominoes: every number you send changes what comes next.', (r, level) => {
    /* 9: the last number, or one digit for good? 10: which digit of it? 11, 12: the one sent, or the one let in? Numbers that read the same from both ends stand at the start more often than not: whoever only turns round what went in learns nothing from them */
    let list, fixed = false, want = [1, 1, 0], T = 2; const [h, H] = r.sample(HOW, 2), [w, W] = r.sample(WHICH, 2), f = r.pick(['begin', 'end']), one = r.range(1, 9), pal = r.chance(0.6);
    if (level === 9) { fixed = true; list = [dom(f, 'last'), dom('has', 'last'), [f, one], ['has', one]]; } else if (level === 10 && r.chance(0.4)) { fixed = true; list = [dom(f, r.pick(['last', 'first'])), dom(f, 'any'), [f, one], ['has', one]]; } else if (level === 10) { list = WHICH.map(y => dom(f, y)).concat([dom('has', r.pick(['last', 'first']))]); if (!pal) want = [1, 0, 1]; }
    else { const two = r.chance(0.5) ? [[h, w], [H, w]] : [[h, w], [h, W]]; list = two.flatMap(([x, y]) => [dom(x, y, 'sent'), dom(x, y, 'in')]); if (level === 12) { want = [1, 1, 1]; T = 3; } }
    const given = tape(r, list, want, (n, q) => pal && want[q.length] ? n < 10 || n % 11 === 0 : level < 11 ? n > 10 && n % 10 > 0 : twoDigits(n)); if (!given) return null; const wide = q => q[0] !== 'domino' ? 4.5 : (q[2] === 'any' ? 2 : 1) + (q[1] === 'has' ? 2 : 1); list = r.shuffle(list).sort((x, y) => wide(x) - wide(y));
    return { mem: true, given, list, tests: T, soon: true, exact: level === 12, loose: 0.64, any: [0.46, 0.45, 0.47, 0.42][level - 9], most: level === 11 || fixed ? 15 : 12, thin: level === 11 || fixed ? [] : ['again', 'turned', 'round'], win: q => q[0] !== 'domino' ? 'It never looked at the last number.' : q[3] === 'in' ? 'What it sends away, it forgets at once.' : q[1] === 'begin' && q[2] === 'last' ? 'Number dominoes.' : 'It looks at the digits of the one before.', tip: level === 12 ? 'Make it refuse one first. Then the two differ.' : level === 11 ? 'After a no, two numbers can be meant. Fit one.' : fixed ? 'Does it follow the last number, or one digit for good?' : 'Which digits of the last number do only two rules take?' };
  });
  add('warmer', [10, 12], 'Hot and cold: a yes says that the secret number lies on your side of the middle.', (r, level) => {
    const s = 5, below = r.chance(0.5), flip = n => below ? n : 100 - n, c0 = s * r.range(7, 11), warm = (c, all) => all ? ['warm', flip(c), 1] : ['warm', flip(c)], cs = [0, 1, 2, 3].map(i => c0 + s * i);
    if (level < 12) { const l = level === 10 ? r.range(12, c0 - 14) : r.range(cs[3] + 12, 94), x = level === 10 ? r.range(1, l - 6) : r.range(4, 24), list = cs.map(c => warm(c)), given = [x, l].map(flip); return { mem: true, given, list: below ? list : list.reverse(), tests: 2, any: 0.42, thin: ['ends', 'round'], win: q => `Hot and cold, round the ${q[1]}.`, tip: 'A yes means: the secret is on the new number’s side of the middle.' }; }
    const c = c0, C = c0 + r.pick([5, 10]), list = [warm(c, 1), warm(C, 1), warm(c), warm(C)], n = r.range(12, c - 10), m = r.range(3, n - 5); const given = [n, m].map(flip); return { mem: true, given, list, tests: 2, any: 0.45, thin: ['ends', 'round', 'over', 'onward'], win: q => q[2] ? `Every number has to beat the best, round the ${q[1]}.` : `Hot and cold, round the ${q[1]}.`, tip: 'Which secret, and nearer than which number? One test for each.' };
  });
  add('purse', [11, 12], 'What went in is still in there. Add it up before you send the next one.', (r, level) => {
    const st = r.pick([5, 10]), T0 = 10 * r.range(8, 12);
    if (level === 11) { const list = [0, 1, 2, 3].map(i => ['purse', T0 + st * i]), x = 5 * r.range(3, 7), y = 5 * r.range(2, 6); if (x === y || T0 - x - y < 15 || T0 - x - y > 50) return null; const high = T0 + 3 * st - x - y, no = r.pick(range(high + 3, Math.min(95, high + 25)).filter(n => n % 5 === 0)); if (!no) return null; return { mem: true, dress: 'purse', given: r.pick([[x, y, no], [x, no, y]]), list, tests: 2, any: 0.42, thin: ['round', 'small'], win: q => `Its purse holds ${q[1]}, and not one more.`, tip: 'Add up what went in: the rest differs from rule to rule.' }; }
    const t = 10 * r.range(6, 9), S1 = t + 10 * r.range(2, 4), list = [['two', t], ['two', t + 10], ['purse', S1], ['purse', S1 + 10]], given = tape(r, list, r.pick([[1, 1, 0], [1, 0, 1], [1, 1]]), n => n % 5 === 0); if (!given) return null;
    return { mem: true, dress: 'purse', given, list, tests: 2, any: 0.45, thin: ['round', 'small'], win: q => q[0] === 'purse' ? `Its purse holds ${q[1]}, and not one more.` : 'It only counts the last one inside.', tip: 'Everything inside, or only the last one? That was the question.' };
  });

  /* ---------- the guided puzzle ---------- */
  P.controls = () => ({ level: 1, ask: 'Send numbers to the gate. What is its rule?', answer: 1, trap: null,
    data: { given: [20, 40], list: [pack(10), even, pack(5), span(10, 99)], k: 1, tests: 1, good: [6], narrow: 0, mem: false, win: 'Even, and that is all it asks.', why: 'Even numbers go in. The 6 went in, and it is no ten, no five and not from 10 up.' },
    guide: [{ say: '20 and 40 went in. Only tens? Type a number that is no ten: 6.', at: 'd6' }, { say: 'Now send it and watch the gate.', at: 'send' }, { say: 'It went in, too. That was your last number. Tap Answer.', at: 'main' }, { say: 'Which rule fits 20, 40 and 6? Even numbers.', at: 'r1' }, { say: 'Check it.', at: 'main' }] });

  /* ---------- Show me ---------- */
  const fit = (at, ...l) => ({ at, say: l.find(x => x.split(/\s+/).length <= 16) });
  /** Another rule of the four, and the first number that speaks against it, if one does. */
  function rival(it, w) { const d = it.data, seq = P.seqOf(it, w), told = P.told(it, w), l = [0, 1, 2, 3].filter(i => i !== d.k), stops = i => G.play(d.list[i], seq).findIndex((y, j) => y !== told[j]), t = it.trap ? it.trap.answer : undefined, k = t !== undefined ? t : l.find(i => stops(i) < 0), i = k === undefined ? l[0] : k; return { rule: G.tell(d.list[i]), at: stops(i), last: seq.length - 1, told, seq }; }
  TR.helps['guess.numbers'] = {
    ask: 'settle', kind: 'Which number would get another answer if your idea were wrong?',
    where(it, w) { const r = rival(it, w); if (r.at >= 0) return fit('t' + r.at, `“${r.rule}”? The ${r.seq[r.at]} ${r.told[r.at] ? 'went in' : 'stayed out'}.`, `The ${r.seq[r.at]} ${r.told[r.at] ? 'went in' : 'stayed out'}. Which rules does that take away?`); return fit('t' + r.last, `“${r.rule}” explains all numbers so far. Which number could break it?`, 'More than one rule explains all numbers so far. Which number would part them?'); },
    decided(it, w) { if (!it.trap) return null; const f = P.refuted(it, it.trap.answer, w); return f && fit(f.at, `“${G.tell(it.data.list[it.trap.answer])}” breaks at this number.`, 'The first rule that comes to mind breaks at this number.'); }
  };
})();
