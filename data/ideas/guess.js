/* Ideas for Guess my rule. `say` is what there is to understand about testing.
   Every puzzle is a list of four rules that fit all cards at the start; one of them is drawn. The first of the list is always the narrow one that the cards at the start suggest. */
(function () {
  'use strict';
  const TR = globalThis.TR, W = TR.worlds.figures, P = TR.places.guess, G = P.G, V = [[0, 1, 2, 3], [0, 1, 2], [0, 1, 2], [1, 2, 3, 4]], ALL = [0, 1, 2], LOOK = W.table.thing;
  /* the cards at the start are small or big, never in between: on the tape one can't tell */
  const S = [V[0], V[1], [0, 2], V[3]], other = (r, f, ...no) => r.pick(S[f].filter(v => !no.includes(v))), figure = r => [r.int(4), r.int(3), r.pick(S[2]), 1], count = (a, n) => { const c = a.slice(); c[3] = n; return c; }, turn = (r, a, ...fs) => { const c = a.slice(); for (const f of fs) c[f] = other(r, f, a[f]); return c; };
  const is = (f, v) => ['yes', 'is', f, v], not = (f, v) => ['yes', 'not', f, v], a1 = (f, v) => f === 0 ? 'a ' + W.word(0, v) : (W.word(f, v) === 'empty' ? 'an ' : 'a ') + W.word(f, v) + ' one', no = (f, v) => f === 0 ? W.word(0, v) + 's' : W.word(f, v) + ' ones';
  /** list: four rules, the narrow one first · tests: how many cards the player gets · win(rule), tip(rule): short sentences */
  function build(r, o) {
    const at = r.shuffle([0, 1, 2, 3]), list = at.map(i => o.list[i]), k = r.int(4), rule = list[k], cards = o.given, seen = G.play(rule, cards);
    if (!o.mem && new Set(cards.map(c => c.join(''))).size < cards.length) return null;
    if (!seen.includes(true) || !list.every(q => G.play(q, cards).every((y, i) => y === seen[i]))) return null;
    const d = { given: cards, list, k, tests: o.tests, good: null, narrow: at.indexOf(0), mem: !!o.mem, win: o.win(rule), why: `${G.tell(rule)} ${o.tip(rule)}` }; d.good = G.good(d); if (!d.good || !d.good.length || d.good.length > o.tests || d.why.split(/\s+/).length > 25) return null;
    return { ask: o.mem ? 'This gate remembers. What is its rule?' : 'Send cards to the gate. What is its rule?', data: d, answer: k, trap: k === d.narrow ? null : { move: 'settle', answer: d.narrow } };
  }
  /** Two looks are crossed inside a common one, mostly the shape: whoever changes one look after the other, shape first, loses a card there. known: which mixtures are shown at the start, ops: the four rules that are left. */
  function crossed(r, o) {
    const [b, f, g] = o.looks || (r.chance(0.7) ? [0].concat(r.shuffle([1, 2])) : r.sample(ALL, 3)), B = r.pick(S[b]), A = r.pick(S[f]), C = r.pick(S[g]), card = (cell, n) => { const c = [0, 0, 0, n]; c[b] = B; c[f] = cell < 2 ? A : other(r, f, A); c[g] = cell % 2 ? other(r, g, C) : C; return c; };
    const n = r.range(2, 4), given = o.start(card, n, { r, b, B, f, A, g, C }), x = { b, B, f, A, g, C };
    return build(r, { given, list: o.ops.map(op => ['cross', op, b, B, f, A, g, C]), tests: o.tests, win: show, tip: q => o.tip(q[1], x) });
  }
  /* even: which numbers go in, as sets that can be said in a few words (“one or four” can't). A puzzle shows one number k that goes in. Its list: [k] alone and three wider sets which two cards can tell apart.
     out: a number that none of them lets in, shown as well (level 4: two numbers are left) · first: the numbers that two of the four let in. Level 5: two or three of these, level 6: only one, so the first card has to be found. */
  const SETS = ['1', '2', '3', '4', '12', '23', '34', '123', '234', '1234', '24', '13', '134', '124'], NUM4 = ['1', '2', '3', '4'];
  const numbers = (b, B, s) => s === '24' ? ['even', b, B] : s === '13' ? ['odd', b, B] : s === '134' ? ['skip', b, B, 2] : s === '124' ? ['skip', b, B, 3] : ['count', b, B, +s[0], +s[s.length - 1]];
  const NUMBERS = NUM4.flatMap(k => {
    const wide = SETS.filter(s => s.length > 1 && s.includes(k)), out = [], halves = (l, n) => l.filter(s => s.includes(n)).length * 2 === l.length;
    wide.forEach((x, i) => wide.slice(i + 1).forEach((y, j) => wide.slice(i + j + 2).forEach(z => {
      const sets = [k, x, y, z], first = NUM4.filter(n => halves(sets, n) && [true, false].every(yes => NUM4.some(m => halves(sets.filter(s => s.includes(n) === yes), m)))), none = NUM4.find(n => !sets.some(s => s.includes(n))); if (!first.length || !sets.some(s => ['24', '13', '134', '124'].includes(s))) return;
      out.push({ k: +k, sets, out: none ? +none : 0, open: NUM4.filter(n => n !== k && n !== none).map(Number), first: first.map(Number), level: none ? 4 : first.length > 1 ? 5 : 6 });
    }))); return out;
  });
  /* twoof: three looks A, B and C. shown: how many of them the card at the start has right (1: A, 2: A and B). rules: the four, the narrow one first (AB: both, A|B: one of the two, 1 2 3: at least so many of three).
     first: which looks a card has to have right so that two rules let it in and two don't (100: only A, 101: A and C). It is another one from set to set, so there is no fixed order of cards to learn. */
  const THREE = [{ lv: [5], shown: 2, rules: ['AB', 2, 1, 'A|B'], first: '100' }, { lv: [5, 6], shown: 2, rules: ['AB', 'A', 'B', 2], first: '101' }, { lv: [6], shown: 2, rules: ['AB', 'A', 'A|B', 2], first: '100' },
    { lv: [6, 7], shown: 1, rules: ['A', 'A|B', 'A|C', 1], first: '010' }, { lv: [7], shown: 3, rules: [3, 'AB', 'A', 2], first: '101' }, { lv: [7], shown: 3, rules: [3, 'A', 2, 1], first: '100' }];
  const away = (r, c, b) => turn(r, c, b), SHOW = { and: 'It wants them all. A fussy gate.', a: 'The other look was just for show.', c: 'The other look was just for show.', or: 'One of the two is enough for it.', all: 'It never cared about the rest.', iff: 'Both or neither. Half is no good.', must: x => `Of the ${no(x.b, x.B)}, it is strict only with ${no(x.f, x.A)}.`, turn: x => `Of the ${no(x.b, x.B)}, it is strict only with ${no(x.g, x.C)}.`, anot: 'It wants one and can’t stand the other.', xor: 'One of the two. Never both.', nand: 'Each alone is fine. Together they are not.', nor: 'It can’t stand either of them.', nota: x => `Of the ${no(x.b, x.B)}, only ${no(x.f, x.A)} stay out.`, notc: x => `Of the ${no(x.b, x.B)}, only ${no(x.g, x.C)} stay out.` }, show = q => { const w = SHOW[q[1]], [, , b, B, f, A, g, C] = q; return typeof w === 'function' ? w({ b, B, f, A, g, C }) : w; };

  P.ideas.push(
    { id: 'door', lv: [1, 3], say: 'Change one thing at a time, and you see which one counts.',
      draw(r, level) {
        const c = count(figure(r), level === 1 ? 1 : r.range(1, 3)), [f, g, h] = r.shuffle(ALL);
        return build(r, { given: [c, turn(r, c, 0, 1, 2)], list: [['yes', 'and', f, c[f], g, c[g]], is(f, c[f]), is(g, c[g]), is(h, c[h])], tests: 4, win: q => q[1] === 'and' ? 'It wanted two looks together.' : 'One look was all it wanted.', tip: () => 'One change at a time shows which look counts.' });
      } },
    { id: 'but', lv: [1, 3], say: 'Many yeses and still no rule: look for the no.',
      draw(r) {
        const f = 1, c = figure(r), d = count(turn(r, c, 0, 2), r.range(2, 4)), [x, y] = V[f].filter(v => v !== c[f]), z = other(r, 0, c[0], d[0]);
        return build(r, { given: [c, d], list: [is(f, c[f]), not(f, x), not(f, y), not(0, z)], tests: 4, win: q => q[1] === 'is' ? 'It only wants one kind.' : 'It minds only one thing.', tip: () => 'Look for a no: only there a rule shows itself.' });
      } },
    { id: 'which', lv: [2, 3], say: 'One in, one out, and two differences: test them one at a time.',
      draw(r) {
        const c = figure(r), [f, g] = r.sample(ALL, 2), d = turn(r, c, f, g);
        return build(r, { given: [c, d], list: [['yes', 'and', f, c[f], g, c[g]], is(f, c[f]), is(g, c[g]), ['cross', 'or', -1, 0, f, c[f], g, c[g]]], tests: 3, win: q => q[0] === 'cross' ? SHOW.or : q[1] === 'and' ? 'It wanted both.' : 'The other difference was just for show.', tip: () => 'Two things were different. Test them one at a time.' });
      } },
    { id: 'inside', lv: [2, 3], say: 'What the no has shown stays as it is. Inside that, try each of the two other looks without its partner.',
      draw: (r, level) => crossed(r, { ops: ['and', 'a', 'c', 'or'], tests: 4, start: (card, n, x) => { const c = card(0, 1); return [c, away(r, c, x.b), card(0, n), card(3, 1)]; }, tip: () => 'Try each of the two looks without the other.' }) },
    { id: 'even', lv: [4, 6], say: 'Numbers need no border. Two and four may go in, and three may not.',
      draw(r, level) {
        const b = r.pick([0, 0, 1, 2]), L = r.pick(NUMBERS.filter(x => x.level === level)), c = count(figure(r), L.k), d = turn(r, c, ...ALL.filter(x => x !== b)), n = away(r, r.pick([c, d]), b), num = W.num;
        return build(r, { given: [c].concat(L.out ? [count(r.pick([c, d]), L.out)] : [], [d, n]), list: L.sets.map(s => numbers(b, c[b], s)), tests: level === 4 ? 3 : 2,
          win: q => q[0] === 'even' ? 'They come in pairs, or not at all.' : q[0] === 'odd' ? 'One is always left over.' : q[0] === 'skip' ? `${W.cap(num[q[3]])} is the only number it can’t stand.` : q[3] === q[4] ? `${W.cap(num[q[3]])}, and only ${num[q[3]]}.` : q[4] < 4 ? `More than ${num[q[4]]} is a crowd.` : q[3] > 1 ? 'The more, the merrier.' : 'It never counted.',
          tip: () => L.out ? `${W.cap(num[L.open[0]])} and ${num[L.open[1]]}: only both together tell.` : `${W.cap(num[L.first[0]])} first: that halves the list.` });
      } },
    { id: 'twoof', lv: [5, 7], say: 'It counts how many of three looks are right. Which ones they are does not matter.',
      draw(r, level) {
        const c = count(figure(r), r.range(1, 4)), S = r.pick(THREE.filter(x => x.lv.includes(level))), [f, g, h] = r.shuffle(ALL), e = S.shown > 1 && r.chance(0.6) ? 3 : h, [A, B, C] = [f, g, e].map(x => [x, c[x]]), T = r.shuffle([A, B, C]), or = (a, b) => ['yes', 'or', ...a, ...b], name = ([f, v]) => `“${f === 3 ? `${W.num[v]} figure${v > 1 ? 's' : ''}` : W.word(f, v)}”`;
        const rule = { AB: ['yes', 'and', ...A, ...B], A: is(...A), B: is(...B), 'A|B': or(A, B), 'A|C': or(A, C), 1: ['least', 1, T], 2: ['least', 2, T], 3: ['least', 3, T] };
        return build(r, { given: [turn(r, c, ...[g, e].slice(S.shown - 1)), turn(r, c, 0, 1, 2, 3)], list: S.rules.map(x => rule[x]), tests: 2, win: q => q[0] === 'least' ? ['', 'It is easy to please.', 'Two out of three is good enough.', 'It wants all three. A fussy gate.'][q[1]] : { and: 'The third look was just for show.', is: 'One look was all it wanted.', or: SHOW.or }[q[1]],
          tip: () => `${S.first === '100' ? `Leave only ${name(A)} right` : S.shown > 2 ? `Take only ${name(B)} away` : S.shown > 1 ? `Swap ${name(B)} for ${name(C)}` : `Swap ${name(A)} for ${name(B)}`}: that halves the list.` });
      } },
    { id: 'fence', lv: [4, 6], say: 'If a rule is a border, start in the middle, not one step at a time.',
      draw(r, level) {
        const b = r.pick([0, 0, 1, 2]), up = r.chance(0.5), c = count(figure(r), up ? 1 : 4), d = turn(r, c, ...ALL.filter(x => x !== b)), n = away(r, r.pick([c, d]), b);
        return build(r, { given: [c, d, n], list: [1, 2, 3, 4].map(k => ['count', b, c[b], up ? 1 : 5 - k, up ? k : 4]), tests: level === 4 ? 3 : 2, win: q => q[3] === 1 && q[4] === 4 ? 'The more, the merrier.' : q[3] === q[4] ? up ? 'One at a time, please.' : 'It takes four or nothing.' : up ? `More than ${W.num[q[4]]} is a crowd.` : `Fewer than ${W.num[q[3]]} is not worth opening.`, tip: () => 'Start in the middle: that halves what is left.' });
      } },
    { id: 'exception', lv: [4, 7], say: 'Two things were wrong with the card that stayed out. Which of them kept it out, or was it both together?',
      draw: r => crossed(r, { ops: ['nor', 'nota', 'notc', 'nand'], tests: 3, start: (card, n, x) => { const c = card(3, 1); return [c, card(0, 1), card(3, n), away(r, c, x.b)]; }, tip: () => 'Try each of the two looks without the other.' }) },
    { id: 'trio', lv: [2, 3], say: 'Three looks in common. Take away one at a time.',
      draw(r) {
        const c = figure(r), [b, f, g] = r.shuffle(ALL), y = (p, q) => ['yes', 'and', p, c[p], q, c[q]];
        return build(r, { given: [c, turn(r, c, 0, 1, 2), count(c, r.range(2, 4))], list: [['cross', 'and', b, c[b], f, c[f], g, c[g]], y(b, f), y(b, g), y(f, g)], tests: 4, win: q => q[0] === 'cross' ? SHOW.and : 'The third look was just for show.', tip: () => 'Take away one look at a time.' });
      } },
    { id: 'right', lv: [6, 8], say: 'After "enough" may come "too much": a yes in the middle has two borders.',
      draw(r) {
        const b = r.pick([0, 0, 0, 1, 2]), m = r.pick([2, 3]), c = count(figure(r), m), d = turn(r, c, ...ALL.filter(x => x !== b)), n = away(r, r.pick([c, d]), b), spans = m === 2 ? [[2, 2], [2, 3], [1, 2], [2, 4]] : [[3, 3], [2, 3], [3, 4], [1, 3]];
        return build(r, { given: [c, d, n], list: spans.map(([x, y]) => ['count', b, c[b], x, y]), tests: 3, win: q => q[3] > 1 && q[4] < 4 ? 'Not too few and not too many.' : q[4] === 4 ? 'The more, the merrier.' : `More than ${W.num[q[4]]} is a crowd.`, tip: () => 'A yes in the middle has a border on both sides.' });
      } },
    { id: 'turns', lv: [8, 10], say: 'Maybe it counts. The same card can go in once and stay out the next time.',
      draw(r, level) {      // how many cards are shown moves the turns that tell: 8: one or two, 9: three, and one turn tells nothing, 10: which of two kinds, and on which turn?
        const x = figure(r), look = f => [f, x[f]], down = (a, b) => b - a, n = level === 8 ? r.pick([1, 2]) : level === 9 ? 3 : r.pick([1, 3]);
        const [b, f, g] = r.shuffle(ALL), kinds = (level === 8 ? [[f]] : level === 9 ? [[f, g]] : [[b, f], [b, g]]).map(l => l.sort(down).map(look)), given = Array.from({ length: n }, () => figure(r)); if (given.some(c => kinds.some(l => l.every(([f, v]) => c[f] === v))) || new Set(given.map(String)).size < n) return null;      // nobody has sent such a card yet
        return build(r, { mem: true, given, list: level < 10 ? [1, 2, 3].map(k => ['on', k, kinds[0]]).concat([['any']]) : kinds.flatMap(l => [['on', 2, l], ['on', 3, l]]), tests: level === 8 ? 2 : 3, win: q => q[0] === 'any' ? 'It lets everybody in. It only looks strict.' : q[1] === 1 ? 'It never forgives.' : 'It counted the cards. Now and then it is strict.',
          tip: () => level === 8 ? 'The cards at the start show no such card. Send one, and then the same again.' : level === 9 ? 'No such card was shown. Send one again and again, and count the turns.' : 'First a card of both kinds: it tells the turn. Then one of only one kind.' });
      } },
    { id: 'corners', lv: [7, 9], say: 'Number and shape belong together. Take the shape, take the number, then keep both and change them.',
      draw(r) {
        const s = r.pick([1, 2, 3]), k = W.corners[s], b = r.pick([1, 2]), c = [s, r.int(3), r.pick(S[2]), k], n = away(r, c, b), d = turn(r, c, b === 1 ? 2 : 1), q = other(r, 0, s), m = c.slice(); m[0] = q; m[3] = r.pick([1, 2, 3, 4].filter(v => v !== k && v !== W.corners[q]));      // m: another shape with a number that is no good for any of the four
        return build(r, { given: [c, n, d, m], list: [['group', b, c[b], s, k], ['group', b, c[b], s, null], ['group', b, c[b], null, k], ['corner', b, c[b]]], tests: 3, win: q => q[0] === 'corner' ? 'This gate counts corners.' : q[3] === null ? `${W.cap(W.num[k])}, please. The shape was just for show.` : q[4] === null ? 'It never counted.' : SHOW.and, tip: () => s === 2 ? 'Change only the number, then only the shape, then both.' : `${W.cap(W.num[k])} ${W.word(b, c[b])} ${no(0, 4 - s)} first: that halves the list.` });      // square and diamond have four corners each, so one card halves the list; a triangle has no such twin and gets three cards. The longest rule has 14 words: 11 are left for the tip
      } },
    { id: 'open', lv: [9, 12], say: 'Only one mixture is known. Three are open, and there are three cards.',
      draw: r => crossed(r, { looks: [0].concat(r.shuffle([1, 2])), ops: ['and'].concat(r.sample(['a', 'c', 'or', 'iff', 'must', 'turn', 'all'], 3)), tests: 3, start: (card, n, x) => { const c = card(0, 1); return [c, away(r, c, x.b), card(0, n)]; }, tip: () => 'Only one mixture was known. Try the other three.' }) },
    { id: 'bored', lv: [10, 12], say: 'The same card gets another answer the second time: the gate looks at what came before.',
      draw(r, level) {
        const x = [r.int(4), r.int(3), r.pick(S[2]), r.range(1, 4)], [g, h] = r.shuffle([1, 2]);      // height 12: two pairs of looks, so that every card has to be chosen with care
        return build(r, { mem: true, given: [x, x], list: [['mem', 0, 'ever', [0, 1, 2, 3]], ['mem', 0, 'last', [0, 1, 2, 3]], ['mem', 0, 'last', [0, g].sort()], ['mem', 0, 'last', level < 12 ? [0] : [0, h].sort()]], tests: 3, win: q => q[2] === 'ever' ? 'It never forgets a card.' : 'It gets bored easily.', tip: () => 'Send a card that is almost the same, then an old one again.' });
      } },
    { id: 'ledger', lv: [11, 12], say: 'What does it remember: the whole card or only how it looks? And how far back?',
      draw(r) {
        const x = count(figure(r), r.range(1, 3)), f = 0, g = r.pick([1, 2]), y = count(turn(r, x, 0, 1, 2), r.range(1, 4)), all = [0, 1, 2, 3];
        return build(r, { mem: true, given: [x, y, y], list: [['mem', 0, 'ever', [f, g]], ['mem', 0, 'ever', all], ['mem', 0, 'last', [f, g]], ['mem', 0, 'last', all]], tests: 3, win: q => q[2] === 'ever' ? 'It never forgets.' : 'It has a very short memory.', tip: () => 'Two questions: how far back, and what counts as the same?' });
      } },
    { id: 'echo', lv: [12, 12], say: 'Every card is compared with the card sent before, so each of your cards changes the question.',
      draw(r) {
        const x = figure(r), y = count(x, r.range(2, 4)), z = turn(r, y, 0, 1, 2), M = (...l) => ['mem', 1, 'last', l];
        return build(r, { mem: true, given: [x, y, z], list: [M(0, 1, 2), M(0, 1), M(0, 2), M(1, 2)], tests: 3, win: () => 'It likes what it knows.', tip: () => 'Keep two looks and change the third.' });
      } }
  );

  /* From height 4 on the four rules can be looked at before the cards are spent. From height 5 on there are no cards to spare: two, if one card can halve the four rules, otherwise three. */
  const need = d => W.all.some(a => !d.given.some(b => TR.same(a, b)) && d.list.filter(q => G.fits(q, a, [])).length === 2) ? 2 : 3;
  for (const i of P.ideas) { const draw = i.draw; i.draw = (r, level) => { const x = draw(r, level); if (!x) return x; const d = x.data; if (level > 3) d.open = true; if (level > 4 && !d.mem) d.tests = need(d); return d.good.length > d.tests ? null : x; }; }

  /* ---------- the guided puzzle ---------- */
  P.controls = () => ({ level: 1, ask: 'Send cards to the gate. What is its rule?', answer: 1, trap: null,
    data: { given: [[0, 2, 2, 1]], list: [is(0, 0), is(1, 2), is(2, 2), ['yes', 'and', 1, 2, 0, 0]], k: 1, tests: 2, good: [[1, 2, 0, 1], [1, 0, 0, 1]], narrow: 3, mem: false, win: 'One look was all it wanted.', why: 'Full ones go in. The square was full and went in; the empty square stayed out.' },
    guide: [{ say: 'A big full circle went in. Why? Make your card a square.', at: 'shape1' }, { say: 'Now send it and watch the gate.', at: 'send' }, { say: 'It went in, too. So it needn’t be a circle. Make it empty.', at: 'fill0' }, { say: 'Send this one as well.', at: 'send' }, { say: 'It stayed out. That was your last card. Tap Answer.', at: 'main' }, { say: 'Which rule fits all three cards? Full ones.', at: 'r1' }, { say: 'Check it.', at: 'main' }] });

  /* ---------- a rule from outside: a friend's world (docs/dev/CONTRACTS-M4.md §2) ----------
     The gate has the given rule. Three others stand beside it, and all four fit the cards at the start. Two things are left open there, and the four rules are the four ways to settle them: any of the four could be the friend's, and two cards show which it is (three in `trio`).
     Never among them: “never both”, “both or neither” and “two or three” (they stand beside held-back thoughts, tests/held_twins.json), and “all cards go in”, which nobody would send. */
  const Y = W.yes, ANY = [0, 1, 2, 3], FIRST = [2, 0, 3, 1], EACH = 'Try each of the two looks without the other.', MIXED = 'Try both looks at once, and then none of them.', at = (l, f) => l.filter(x => x[0] === f).map(x => x[1]);      // a look is [feature, value]
  /** A card with these looks and without those; everything else by lot. */
  const card = (r, yes, no) => ANY.map(f => at(yes, f).length ? at(yes, f)[0] : other(r, f, ...at(no || [], f)));
  /** A rule of the world Figures about two looks; they stand in the order in which the app says them. */
  const duo = (k, A, C) => ['yes', k].concat(k !== 'must' && (A[0] === C[0] ? A[1] > C[1] : FIRST.indexOf(A[0]) > FIRST.indexOf(C[0])) ? C.concat(A) : A.concat(C)), one = A => is(...A), but = A => not(...A), who = A => Y.noun(['is', ...A]), both = (A, C) => Y.noun(duo('and', A, C).slice(1));
  /** Two looks crossed inside a common one. */
  const inB = (op, B, A, C) => ['cross', op, ...B].concat(op !== 'must' && op !== 'anot' && A[0] > C[0] ? C.concat(A) : A.concat(C));
  /** B goes in, but no A. A number is said as a number; null where the gate has no sentence for it. */
  const without = (B, A) => B[0] > 2 ? null : A[0] < 3 ? ['cross', 'nota', ...B, ...A, 3 - B[0] - A[0], 0] : A[1] === 1 ? ['count', ...B, 2, 4] : A[1] === 4 ? ['count', ...B, 1, 3] : ['skip', ...B, A[1]];
  /** Three looks at once, or null where the gate has no sentence. */
  const all3 = (...l) => { const [s, n] = [0, 3].map(f => l.find(x => x[0] === f)), o = l.filter(x => x !== s && x !== n); return !s ? null : !n ? ['cross', 'and', ...o.sort((p, q) => q[0] - p[0]).flat(), ...s] : n[1] > 1 ? ['group', ...o[0], s[1], n[1]] : null; };
  const least = (k, ...l) => ['least', k, l.sort((p, q) => p[0] - q[0])], tell2 = (x, y, z) => ({ x, y, z: z || [] });
  const LISTS = NUMBERS.filter(L => !L.sets.includes('23')).concat([{ k: 1, sets: ['1', '12', '123', '1234'], first: [3] }, { k: 4, sets: ['4', '34', '234', '1234'], first: [2] }]), TWO = LISTS.filter(L => L.sets.includes('134') && L.sets.includes('124'));
  /** n looks of different features, from all four or from fs, those of the rule among them · a common look B, another one A, and three values of a third feature */
  const some = (r, n, look, fs) => { const l = r.shuffle(fs || ANY), own = l.filter(f => look.own.includes(f)); return r.shuffle(own.concat(l.filter(f => !own.includes(f))).slice(0, n)).map(look); }, low = (r, look) => { const f = r.int(2), [B, A] = some(r, 2, look, ALL.filter(x => x !== f)); return [B, A, ...r.sample(S[f], 3).map(v => [f, v])]; };
  /* What can stand around a rule. look(f): the rule's own look of this feature, or one by lot; look.own: the features the rule names. → [four rules, the first idea in front; the cards at the start; which cards would have shown it] */
  const AROUND = {
    two(r, look) { const [A, C] = some(r, 2, look); return [[duo('and', A, C), one(A), one(C), duo('or', A, C)], [card(r, [A, C]), card(r, [], [A, C]), r.chance(0.5) ? card(r, [A, C]) : card(r, [], [A, C])], EACH]; },
    but(r, look) { const [A, C, Z] = some(r, 3, look); return [[one(Z), but(A), but(C), duo('nand', A, C)], [card(r, [Z], [A, C]), card(r, [A, C], [Z]), card(r, [Z], [A, C])], EACH]; },
    none(r, look) { const [A, C] = some(r, 2, look, ALL); return [[but(A), inB('nor', [-1, 0], A, C), but(C), duo('nand', A, C)], [card(r, [], [A, C]), card(r, [A, C]), card(r, [], [A, C])], EACH]; },
    only(r, look) { const [A, C, Z] = some(r, 3, look), no = r.chance(0.5) && without(C, A), y = no ? [C] : [C, Z]; return [[one(C), no || duo('and', C, Z), but(A), duo('must', A, C)], [card(r, y, [A]), card(r, [A], y), card(r, y, [A])], MIXED]; },
    strict(r, look) { const [A, C, D, E] = some(r, 4, look); return [[but(A), duo('must', A, C), duo('must', A, D), duo('nand', A, E)], [card(r, [], [A]), card(r, [A, E], [C, D]), card(r, [], [A])], tell2([A, C], [A, D])]; },
    pairs(r, look) { const [A, C, D] = some(r, 3, look); return [[but(A), duo('nand', A, C), duo('nand', A, D), duo('nand', C, D)], [card(r, [], [A, C, D]), card(r, [A, C, D]), card(r, [], [A, r.pick([C, D])])], tell2([A, C], [A, D])]; },
    oneof(r, look) { const [A, C, D] = some(r, 3, look); return [[one(A), duo('or', A, C), duo('or', A, D), least(1, A, C, D)], [card(r, [A], [C, D]), card(r, [], [A, C, D]), r.chance(0.5) ? card(r, [A], [C, D]) : card(r, [], [A, C, D])], tell2([C], [D], [A])]; },
    twice(r, look) { const [A, B, C, D] = some(r, 4, look), no = [B[0], other(r, B[0], B[1])]; return [[duo('and', A, B), least(2, A, B, C), least(2, A, B, D), but(no)], [card(r, [A, B], [C, D]), card(r, [A, no], [C, D]), card(r, [no], [A, C, D])], tell2([A, C], [A, D], [B])]; },
    three(r, look) {      // as in the idea twoof above
      const l = some(r, 3, look), [A, B, C] = l, Z = r.pick(THREE), c = card(r, l), name = ([f, v]) => `“${f === 3 ? `${W.num[v]} figure${v > 1 ? 's' : ''}` : W.word(f, v)}”`, rule = { AB: duo('and', A, B), A: one(A), B: one(B), 'A|B': duo('or', A, B), 'A|C': duo('or', A, C), 1: least(1, A, B, C), 2: least(2, A, B, C), 3: least(3, A, B, C) };
      return [Z.rules.map(x => rule[x]), [turn(r, c, ...[B[0], C[0]].slice(Z.shown - 1)), turn(r, c, 0, 1, 2, 3)], `${Z.first === '100' ? `Leave only ${name(A)} right` : Z.shown > 2 ? `Take only ${name(B)} away` : Z.shown > 1 ? `Swap ${name(B)} for ${name(C)}` : `Swap ${name(A)} for ${name(B)}`}: that halves the list.`];
    },
    kinds(r) { const f = r.pick([0, 3]), [a, b, c, d] = r.shuffle(S[f]).map(v => [f, v]), x = card(r, [a]); return [[one(a), duo('or', a, b), duo('or', a, c), but(d)], [x, turn(r, x, ...ANY.filter(g => g !== f)), card(r, [d])], tell2([b], [c])]; },
    inside(r, look) { const [B, A, C] = some(r, 3, look, ALL); return [[all3(B, A, C), duo('and', B, A), duo('and', B, C), inB('or', B, A, C)], [card(r, [B, A, C]), card(r, [A, C], [B]), card(r, [B, A, C]), card(r, [B], [A, C])], EACH]; },
    loose(r, look) { const [B, A, C] = some(r, 3, look); return [[all3(B, A, C), duo('and', B, A), duo('and', B, C), one(B)], [card(r, [B, A, C]), card(r, [A, C], [B]), card(r, [B, A, C])], tell2([B, A], [B, C])]; },
    trio(r, look) { const [B, A, C] = some(r, 3, look); return [[all3(B, A, C), duo('and', B, A), duo('and', B, C), duo('and', A, C)], [card(r, [B, A, C]), card(r, [], [B, A, C]), card(r, [B, A, C])], 'Take away one look at a time.']; },
    four(r, look) { const [A, C] = some(r, 2, look, [1, 2]), B = look(0), N = look(3), l = [A, B, C, N], half = [r.pick([A, B]), r.pick([C, N])]; return [[duo('and', A, B), all3(A, B, C), all3(A, B, N), duo('and', C, N)], [card(r, l), card(r, half, l.filter(x => !half.includes(x))), card(r, [], l)], `Change only the number, then only the ${LOOK[C[0]]}.`]; },
    minus(r, look) { const [B, A, e, c, d] = low(r, look); return [[all3(B, A, e), inB('anot', B, A, c), inB('anot', B, A, d), duo('and', B, A)], [card(r, [B, A, e]), card(r, [A, e], [B]), card(r, [B, e], [A])], tell2([B, A, c], [B, A, d])]; },
    except(r, look) { const [B, A, C] = some(r, 3, look, ALL); return [[without(B, A), inB('nor', B, A, C), without(B, C), inB('nand', B, A, C)], [card(r, [B], [A, C]), card(r, [B, A, C]), card(r, [B], [A, C]), card(r, [], [A, B, C])], EACH]; },
    lean(r, look) { const [B, A, C] = some(r, 3, look, ALL); return [[duo('and', B, A), inB('anot', B, A, C), without(B, C), inB('must', B, C, A)], [card(r, [B, A], [C]), card(r, [B, C], [A]), card(r, [A], [B, C])], MIXED]; },
    third(r, look) { const [B, A, e, c, d] = low(r, look); return [[without(B, A), inB('must', B, A, c), inB('must', B, A, d), inB('nand', B, A, e)], [card(r, [B], [A]), card(r, [B, A, e]), card(r, [], [A, B])], tell2([B, A, c], [B, A, d])]; },
    open(r, look) { const [B, A, e, c, d] = low(r, look); return [[duo('and', B, A), inB('or', B, A, c), inB('or', B, A, d), inB('must', B, e, A)], [card(r, [B, A, e]), card(r, [B, e], [A]), card(r, [A], [B])], tell2([B, c], [B, d], [A])]; },
    neither(r, look) { const [B, A, e, c, d] = low(r, look); return [[without(B, A), inB('nor', B, A, c), inB('nor', B, A, d), inB('anot', B, e, A)], [card(r, [B, e], [A]), card(r, [B, e, A]), card(r, [e], [A, B])], tell2([B, c], [B, d], [A])]; },
    numbers(r, look) { const [B] = some(r, 1, look, ALL), fits = l => l.filter(L => L.sets.some(s => G.tell(numbers(...B, s)) === look.says)), two = fits(TWO), L = r.pick(two.length && r.chance(0.5) ? two : fits(LISTS).concat(LISTS.slice(0, 1))), c = card(r, [B, [3, L.k]]), d = turn(r, c, ...ALL.filter(f => f !== B[0])); return [L.sets.map(s => numbers(...B, s)), [c].concat(L.out ? [count(r.pick([c, d]), L.out)] : [], [d, away(r, r.pick([c, d]), B[0])]), L.out ? `${W.cap(W.num[L.open[0]])} and ${W.num[L.open[1]]}: only both together tell.` : `${W.cap(W.num[L.first[0]])} first: that halves the list.`]; },
    corners(r, look) {      // s1: another shape, with as many figures as it has corners. If that is the same number, a second long sentence stands in the list
      const B = r.chance(0.5) ? some(r, 1, look, [1, 2])[0] : null, l = B ? [B] : [], word = B ? W.word(...B) + ' ' : '', s = r.pick([1, 2, 3]), q = r.pick(ANY.filter(v => v !== s)), s1 = r.pick([1, 2, 3].filter(v => v !== s && v !== q)), K = [3, W.corners[s]], A = [0, s], twin = W.corners[s1] === K[1] && r.chance(0.85), c = card(r, [...l, A, K]);
      return [B ? [all3(B, A, K), duo('and', B, A), ['corner', ...B], twin ? least(2, A, B, K) : without(B, [0, q])] : [duo('and', A, K), one(A), ['yes', 'corners'], twin ? duo('or', A, K) : but([0, q])], [c, turn(r, c, ...[1, 2].filter(f => !B || f !== B[0])), card(r, [...l, [0, q]], [K, [3, W.corners[q]]])], `${W.cap(W.num[W.corners[s1]])} ${word}${W.word(0, s1)}s, then another number of ${word}${W.word(0, s)}s.`];
    }
  };
  /** Some looks as a crowd: big full circles. */
  const all = (...l) => l.length > 2 ? G.tell(all3(...l)).replace(/ go in\.$/, '').toLowerCase() : l.length > 1 ? both(...l) : who(l[0]);
  /** The cards a player can tell apart: medium looks like big when it stands alone. */
  const READ = W.all.filter(c => c[2] !== 1), fresh = d => READ.filter(a => !d.given.some(b => TR.same(a, b))), has = l => a => l.every(([f, v]) => a[f] === v), row = (d, a) => d.list.map(q => +G.fits(q, a, [])).join('');
  /** The cards of the app: the fewest that leave only the friend's rule, those before the others that are most like the cards at the start. Null if three aren't enough. */
  function plain(d) {
    const near = a => Math.max(...d.given.map(b => ANY.filter(f => a[f] === b[f]).length)) - a[3] * 0.01, best = new Map(); for (const a of fresh(d)) { const k = row(d, a), o = best.get(k); if (!o || near(a) > near(o)) best.set(k, a); }      // one card for each way in which the four can answer
    const l = [...best], left = q => d.list.filter((_, i) => q.every(([k]) => k[i] === k[d.k])).length, sum = q => q.reduce((s, x) => s + near(x[1]), 0); let sets = [[]];
    for (let n = 0; n < 3; n++) { sets = sets.flatMap(q => l.slice(q.length ? l.indexOf(q[q.length - 1]) + 1 : 0).map(x => q.concat([x]))); const good = sets.filter(q => left(q) === 1).sort((a, b) => sum(b) - sum(a))[0]; if (good) return good.map(x => x[1]); } return null;
  }
  /** Two crowds, one card of each: said only if any two such cards settle it. Else the card of the app itself: wherever two such cards can fail, one is enough. */
  function hint(d, t) {
    const l = fresh(d), A = l.filter(a => has(t.x)(a) && !has(t.y)(a) && !(t.z.length && has(t.z)(a))), B = l.filter(a => has(t.y)(a) && !has(t.x)(a) && !(t.z.length && has(t.z)(a))), a = [...new Set(A.map(c => row(d, c)))], b = [...new Set(B.map(c => row(d, c)))];
    if (a.length && b.length && a.every(p => b.every(q => new Set(ANY.map(i => p[i] + q[i])).size === 4))) return `${W.cap(all(...t.x))} and ${all(...t.y)}${t.z.length ? `, but no ${all(...t.z)}` : ''}: one card for each.`;
    return d.good.length > 1 ? '' : `This card shows it: ${W.say(d.good[0])}.`;
  }
  /* Where a rule of each kind can stand. What stands there twice comes twice as often: so the longest sentence isn't always the friend's, and the first idea isn't always right. */
  const STAND = { is: 'two but only oneof kinds loose three corners', not: 'but none only strict pairs kinds corners', and: 'two only loose inside lean open trio three twice corners four minus', or: 'two oneof three kinds kinds corners', nand: 'but none strict pairs', must: 'only strict strict strict', corners: 'corners', 'in and': 'inside loose trio four four four minus', group: 'loose trio four four corners',
    'in nota': 'except lean only third neither corners', 'in or': 'inside open open', 'in nor': 'except neither neither', 'in nand': 'except third', 'in must': 'lean third third open open', corner: 'corners', least: 'twice twice three corners', count: 'numbers numbers only', skip: 'numbers numbers only', even: 'numbers', odd: 'numbers' };
  /** What the gate says once the rule is found. */
  function remark(q) {
    const [k, ...a] = q[0] === 'yes' ? q.slice(1) : q, n = v => W.num[v] || '';
    return { is: 'One look was all it wanted.', not: 'It minds only one thing.', and: 'It wanted both at once.', or: SHOW.or, nand: SHOW.nand, must: `It is strict only with ${who(a)}.`, corners: 'This gate counts corners.', corner: 'This gate counts corners.', group: SHOW.and, least: 'Two out of three is good enough.', even: 'They come in pairs, or not at all.', odd: 'One is always left over.',
      skip: `${W.cap(n(a[2]) || '-')} is the only number it can’t stand.`, count: a[2] === 1 ? `More than ${n(a[3])} is a crowd.` : `Fewer than ${n(a[2])} is not worth opening.` }[k] || show(q);
  }
  /** A rule that somebody made becomes a gate: an item part, or null. The same rule and seed give the same gate on every device. spare: how many cards more than it takes. */
  P.fromRule = function (rule, seed, spare) {
    const r = TR.rng('world:' + seed), says = G.tell(rule), pairs = i => rule.slice(i, i + 2), own = rule[0] === 'least' ? rule[2] : rule[0] === 'group' ? [pairs(1), [0, rule[3]], [3, rule[4]]] : rule[0] === 'yes' || rule[0] === 'cross' ? [2, 4, 6].map(pairs).slice(0, rule[1] === 'nota' ? 2 : 3) : [pairs(1)], look = Object.assign(f => own.find(l => l[0] === f) || [f, r.pick(S[f])], { own: own.map(l => l[0]), says });
    for (const name of r.shuffle(STAND[rule[0] === 'yes' ? rule[1] : rule[0] === 'cross' ? 'in ' + rule[1] : rule[0]].split(' '))) for (let i = 0; i < 90; i++) {
      const [four, given, tip] = AROUND[name](r, look), said = four.map(q => q && G.tell(q)), j = said.indexOf(says); if (j < 0 || four.includes(null) || new Set(said).size < 4 || new Set(given.map(String)).size < given.length) continue;
      const order = r.shuffle(ANY), d = { given, list: order.map(i => four[i]), k: order.indexOf(j), tests: 0, good: null, narrow: order.indexOf(0), mem: false, win: remark(rule), why: says, open: true }, told = G.play(rule, given); if (!told.includes(true) || !d.list.every(q => TR.same(G.play(q, given), told))) continue;
      d.good = plain(d); if (!d.good) continue; d.tests = Math.max(d.good.length, fresh(d).some(a => (row(d, a).match(/1/g) || []).length === 2) ? 2 : 3) + (spare || 0); const s = typeof tip === 'string' ? tip : hint(d, tip); if (s && (says + ' ' + s).split(/\s+/).length <= 25) d.why = says + ' ' + s;
      return { ask: 'Send cards to the gate. What is its rule?', data: d, answer: d.k, trap: j ? { move: 'settle', answer: d.narrow } : null };
    }
    return null;
  };
})();
