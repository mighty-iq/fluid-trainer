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
        const s = r.pick([1, 2, 3]), k = W.corners[s], b = r.pick([1, 2]), c = [s, r.int(3), r.int(3), k], n = away(r, c, b), d = turn(r, c, b === 1 ? 2 : 1), q = other(r, 0, s), m = c.slice(); m[0] = q; m[3] = r.pick([1, 2, 3, 4].filter(v => v !== k && v !== W.corners[q]));      // m: another shape with a number that is no good for any of the four
        return build(r, { given: [c, n, d, m], list: [['group', b, c[b], s, k], ['group', b, c[b], s, null], ['group', b, c[b], null, k], ['corner', b, c[b]]], tests: 3, win: q => q[0] === 'corner' ? 'This gate counts corners.' : q[3] === null ? `${W.cap(W.num[k])}, please. The shape was just for show.` : q[4] === null ? 'It never counted.' : SHOW.and, tip: () => 'Take the shape without the number, then the number without the shape.' });
      } },
    { id: 'open', lv: [9, 12], say: 'Only one mixture is known. Three are open, and there are three cards.',
      draw: r => crossed(r, { looks: [0].concat(r.shuffle([1, 2])), ops: ['and'].concat(r.sample(['a', 'c', 'or', 'iff', 'must', 'turn', 'all'], 3)), tests: 3, start: (card, n, x) => { const c = card(0, 1); return [c, away(r, c, x.b), card(0, n)]; }, tip: () => 'Only one mixture was known. Try the other three.' }) },
    { id: 'bored', lv: [10, 12], say: 'The same card gets another answer the second time: the gate looks at what came before.',
      draw(r, level) {
        const x = [r.int(4), r.int(3), r.int(3), r.range(1, 4)], [g, h] = r.shuffle([1, 2]);      // height 12: two pairs of looks, so that every card has to be chosen with care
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
})();
