/* Ideas for Teach the sorter. `say` is what there is to find. */
(function () {
  'use strict';
  const TR = globalThis.TR, W = TR.worlds.figures, Y = W.yes, P = TR.places.teach, S = P.S;
  const share = (a, b) => [0, 1, 2, 3].filter(f => a[f] === b[f]), ones = l => l.reduce((s, x) => s + S.bits(x), 0);
  const choose = (n, k) => { let x = 1; for (let i = 0; i < k; i++) x = x * (n - i) / (i + 1); return x; };
  const subsets = (list, k) => { if (!k) return [[]]; const r = []; list.forEach((x, i) => { for (const s of subsets(list.slice(i + 1), k - 1)) r.push([x].concat(s)); }); return r; };
  /** The untaught habit: show only what goes in, and the most alike of those. Null if that would work. */
  function trap(d) {
    const free = d.cards.map((_, i) => i).filter(i => !d.given.includes(i)), ins = free.filter(i => Y.fits(d.rule, d.cards[i])), outs = free.filter(i => !ins.includes(i));
    const sets = subsets(ins, Math.min(d.budget, ins.length)).map(s => s.concat(outs.slice(0, d.budget - s.length)).sort((a, b) => a - b)).filter(s => !S.taught(d, S.mask(s)));
    const near = s => { let n = 0; for (const i of s) for (const j of s.concat(d.given)) if (i !== j) n += share(d.cards[i], d.cards[j]).length; return n; };
    let best = null, top = -1; for (const s of sets) { const n = near(s); if (n > top) { top = n; best = s; } }
    return best;
  }
  /** Turns a rule and a tray into a puzzle, or null if the numbers are not right. o: { spare, par: [lo, hi], luck: highest share of sets that work, given, habit, most, want(set, data): which of the smallest sets to show, only: true if all of them must be like that, or a test for all,
      fresh: kinds of rules that a player may not have met yet; the puzzle is only good if they change nothing } */
  function build(rule, cards, o) {
    if (new Set(cards.map(W.look)).size < cards.length) return null;
    const d = { rule, cards, given: o.given || [], budget: 1, habit: o.habit || null, most: o.most || 2, why: '' }, q = S.par(d);
    if (!q || q.par < o.par[0] || q.par > o.par[1]) return null;
    if (o.fresh) { const p = S.par(d, o.fresh); if (!p || p.par !== q.par || p.wins.length !== q.wins.length) return null; }
    d.budget = q.par + (o.spare || 0);
    const all = subsets(q.free, d.budget), luck = all.filter(s => S.taught(d, S.mask(s))).length / all.length; if (luck > (o.luck || 0.14)) return null;
    const sets = q.wins.map(S.list); let best = sets; if (o.want) { best = sets.filter(s => o.want(s, d)); if (!best.length || (o.only === true && best.length < sets.length) || (typeof o.only === 'function' && !sets.every(s => o.only(s, d)))) return null; }
    // with a habit the untaught answer is what would teach a Sorter without one
    const plain = Object.assign({}, d, { habit: null }), wrong = d.habit ? S.rivals(plain) && all.find(s => S.taught(plain, S.mask(s)) && !S.taught(d, S.mask(s))) : trap(d); if (!wrong) return null;
    d.why = o.why(best[0], d); if (d.why.split(' ').length > 25) return null;
    const n = d.budget;
    return { ask: `Teach it your rule with ${o.spare ? 'up to ' : ''}${W.nums(n)} cards.`, data: d, answer: best[0], trap: { move: 'settle', answer: wrong.slice().sort((a, b) => a - b) } };
  }
  const isIn = (d, i) => Y.fits(d.rule, d.cards[i]), ins = (s, d) => s.filter(i => isIn(d, i)), outs = (s, d) => s.filter(i => !isIn(d, i));
  const NAME = ['shape', 'filling', 'size', 'number'];
  /** A tray: so many that go in, so many that stay out, from the figures that `keep` lets through. */
  function tray(r, rule, yes, no, keep, near) {
    const pool = W.all.filter(keep), a = pool.filter(x => Y.fits(rule, x)), b = pool.filter(x => !Y.fits(rule, x)); if (a.length < yes || b.length < no) return null;
    return r.shuffle(r.sample(a, yes).concat(r.sample(b, no)));
  }
  const three = r => { const out = r.int(4); return a => a[0] !== out && a[3] <= 2; };
  const single = r => { const f = r.pick([0, 1, 1, 2, 2, 3]); return ['is', f, f === 3 ? r.range(1, 2) : r.range(0, f === 0 ? 3 : 2)]; };

  const A = q => Y.noun(['is', q[1], q[2]]), B = q => Y.noun(['is', q[3], q[4]]);
  const value = (r, f) => f === 3 ? r.range(1, 2) : r.range(0, f === 0 ? 3 : 2);
  const not = r => { const f = r.pick([0, 0, 1, 2]); return ['not', f, value(r, f)]; };
  const pair = (r, k) => { const [f, g] = r.sample([0, 1, 2, 3], 2), o = [2, 0, 3, 1], a = o.indexOf(f) < o.indexOf(g) ? f : g, b = a === f ? g : f; return [k, a, value(r, a), b, value(r, b)]; };

  P.ideas.push(
    { id: 'strangers', lv: [1, 4], say: 'Two that go in and have only one thing in common: that thing is the rule.',
      draw(r, level) {
        const rule = single(r), keep = three(r), n = level < 3 ? 6 : 8, cards = tray(r, rule, 4, n - 4, keep); if (!cards) return null;
        if (level > 2) { const i = cards.filter(a => Y.fits(rule, a)); if (subsets(i, 2).filter(([a, b]) => share(a, b).length === 1).length !== 1) return null; }
        return build(rule, cards, { spare: level < 3 ? 1 : 0, par: [2, 2], luck: level < 3 ? 0.5 : 0.2, want: (s, d) => outs(s, d).length === 0 && share(d.cards[s[0]], d.cards[s[1]]).length === 1, why: () => `Both go in, and only the ${NAME[rule[1]]} is the same. So it can’t be anything else.` });
      } },
    { id: 'twins', lv: [1, 4], say: 'Two that differ in one thing, one goes in and one stays out: that thing decides.',
      draw(r, level) {
        const rule = single(r), keep = three(r), n = level < 3 ? 6 : 8, cards = tray(r, rule, 3, n - 3, keep); if (!cards) return null;
        const i = cards.filter(a => Y.fits(rule, a)); if (![0, 1, 2, 3].some(f => f !== rule[1] && i.every(a => a[f] === i[0][f]))) return null;      // the ones that go in also share something else
        return build(rule, cards, { spare: 1, par: [2, 2], luck: 0.5, want: (s, d) => ins(s, d).length === 1 && share(d.cards[s[0]], d.cards[s[1]]).length === 3, why: () => `One goes in, one stays out, and only the ${NAME[rule[1]]} is different. So that decides.` });
      } },
    { id: 'lookalikes', lv: [3, 4], say: 'It has seen one card. More of the same say nothing, one that is quite different says it all.',
      draw(r) {
        const rule = single(r), keep = three(r), pool = W.all.filter(keep), yes = pool.filter(a => Y.fits(rule, a)); if (yes.length < 8) return null;
        const first = r.pick(yes), near = yes.filter(a => share(a, first).length === 3), far = yes.filter(a => share(a, first).length === 1), no = pool.filter(a => !Y.fits(rule, a) && share(a, first).length < 3); if (near.length < 4 || !far.length) return null;
        const cards = [first].concat(r.shuffle(r.sample(near, 4).concat(r.sample(far, 1), r.sample(no, 3))));
        return build(rule, cards, { given: [0], spare: 1, par: [1, 1], luck: 0.5, want: (s, d) => isIn(d, s[0]), why: (s, d) => `It shares only the ${NAME[rule[1]]} with the first card. More of the same would say nothing.` });
      } },
    { id: 'outsider', lv: [5, 6], say: 'One card that stays out is enough if everything else about it goes in on other cards.',
      draw(r, level) {
        const rule = not(r), cards = tray(r, rule, level === 5 ? 5 : 6, level === 5 ? 3 : 2, three(r)); if (!cards) return null;
        return build(rule, cards, { par: [3, 3], only: true, want: (s, d) => outs(s, d).length === 1, why: () => `One stays out. All else about it was seen going in, so it must be the ${NAME[rule[1]]}.` });
      } },
    { id: 'banned', lv: [5, 6], say: 'Two cards that stay out and have only one thing in common: that is what keeps them out.',
      draw(r, level) {
        // what goes in never has p and never has q; every card that stays out has just one of them, so one alone always leaves a second idea
        const rule = not(r), [g, h] = r.sample([0, 1, 2].filter(f => f !== rule[1]), 2), p = value(r, g), q = value(r, h), keep = three(r), pool = W.all.filter(keep), k = level === 5 ? 4 : 3;
        const yes = pool.filter(a => Y.fits(rule, a) && a[g] !== p && a[h] !== q), no = pool.filter(a => !Y.fits(rule, a) && (a[g] === p) !== (a[h] === q)); if (yes.length < 8 - k || no.length < k) return null;
        const cards = r.shuffle(r.sample(yes, 8 - k).concat(r.sample(no, k)));
        return build(rule, cards, { par: [3, 4], only: (s, d) => outs(s, d).length > 1, want: (s, d) => { const o = outs(s, d); return o.length === 2 && share(d.cards[o[0]], d.cards[o[1]]).length === 1; }, why: () => `Two that stay out share only the ${NAME[rule[1]]}. So that is what keeps them out.` });
      } },
    { id: 'both', lv: [9, 10], say: 'It takes two looks together: show that each of them alone is not enough.',
      draw(r, level) {
        const rule = pair(r, 'and'), cards = tray(r, rule, 3, 5, three(r)); if (!cards) return null;
        return build(rule, cards, { par: level === 9 ? [3, 3] : [4, 4], why: () => `Some ${A(rule)} stay out, some ${B(rule)} stay out. So it takes both together.` });
      } },
    { id: 'nearMiss', lv: [9, 10], say: 'It has seen what goes in. Now it needs two that just miss: each has one of the two looks and stays out.',
      draw(r, level) {
        const rule = pair(r, 'and'), keep = three(r), pool = W.all.filter(keep), [f, v, g, w] = rule.slice(1), of = (a, b) => pool.filter(x => (x[f] === v) === a && (x[g] === w) === b), yes = of(true, true), pairs = subsets(yes, 2).filter(([a, b]) => share(a, b).length === 2); if (!pairs.length) return null;
        const given = r.pick(pairs), more = yes.filter(a => !given.includes(a)), half = 2, A1 = of(true, false), B1 = of(false, true), none = of(false, false); if (more.length < 2 || A1.length < half || B1.length < half || none.length < 2) return null;
        const cards = given.concat(r.shuffle(r.sample(more, 2).concat(r.sample(A1, half), r.sample(B1, half), r.sample(none, 2))));
        return build(rule, cards, { given: [0, 1], par: [2, 2], luck: level === 9 ? 0.15 : 0.08, why: () => `Some ${A(rule)} stay out, some ${B(rule)} stay out. So it takes both together.` });
      } },
    { id: 'notBoth', lv: [10, 11], say: 'Each look alone goes in; only the two together stay out.',
      draw(r) {
        const rule = pair(r, 'nand'), cards = tray(r, rule, 5, 3, three(r)); if (!cards) return null;
        return build(rule, cards, { par: [3, 4], why: () => `Some ${A(rule)} go in, some ${B(rule)} go in. Only what is both stays out.` });
      } },
    { id: 'either', lv: [11, 12], say: 'Two good reasons to go in: show one card for each reason, and what has neither.',
      draw(r) {
        const rule = pair(r, 'or'), cards = tray(r, rule, 4, 4, three(r)); if (!cards) return null;
        return build(rule, cards, { par: [3, 4], why: () => `${W.cap(A(rule))} go in, ${B(rule)} go in. Only what is neither stays out.` });
      } },
    { id: 'mustBe', lv: [12, 12], say: 'Big ones must be full: it only says something about big ones, the others go in anyway.',
      draw(r) {
        const g = r.pick([1, 1, 2, 0]), f = r.pick([0, 1, 2, 3].filter(x => x !== g)), rule = ['must', f, value(r, f), g, value(r, g)], cards = tray(r, rule, 5, 3, three(r)); if (!cards) return null;
        // the plan anybody would follow has to work: a big one of every filling, and one that is not big for every filling but full
        const rest = [...new Set(cards.map(a => a[g]))].filter(v => v !== rule[4]), plan = (s, d) => s.some(i => d.cards[i][f] === rule[2] && d.cards[i][g] === rule[4]) && rest.every(v => s.some(i => d.cards[i][f] === rule[2] && d.cards[i][g] === v) && s.some(i => d.cards[i][f] !== rule[2] && d.cards[i][g] === v));
        return build(rule, cards, { par: [4, 5], want: plan, why: () => `Among ${A(rule)}, only ${B(rule)} go in. All the others go in anyway.` });
      } },
    { id: 'corners', lv: [12, 12], say: 'As many figures as corners: three triangles, four squares, and nothing else about them matters.',
      draw(r) {
        const rule = ['corners'], pool = W.all.filter(a => a[1] !== 1 && a[2] !== 1), yes = pool.filter(a => a[0] && a[3] === W.corners[a[0]]), no = pool.filter(a => a[3] > 1 && a[3] !== W.corners[a[0]] && (a[0] || a[3] > 2)), cards = r.shuffle(r.sample(yes, 4).concat(r.sample(no, 4)));
        // the sentence afterwards names two of the cards that were shown: the same shape once in and once out, or the same number
        const say = a => `${W.nums(a[3])} ${['circles', 'squares', 'triangles', 'diamonds'][a[0]]}`, why = (s, d) => { for (const f of [0, 3]) for (const i of ins(s, d)) for (const j of outs(s, d)) if (d.cards[i][f] === d.cards[j][f]) return `${W.cap(say(d.cards[i]))} go in, ${say(d.cards[j])} don’t. It has to count the corners.`; return 'x '.repeat(30); };
        return build(rule, cards, { par: [4, 5], most: 4, why });
      } },
    { id: 'never2', lv: [12, 12], say: 'One or the other goes in, but never both at once.',
      draw(r) {
        const rule = pair(r, 'xor'), cards = tray(r, rule, 4, 4, three(r)); if (!cards) return null;
        return build(rule, cards, { par: [4, 5], fresh: ['must'], why: () => 'One of the two goes in. Both together stay out, and neither stays out too.' });
      } },
    { id: 'shapeFirst', lv: [7, 8], say: 'It tries shapes first: the same shape once in and once out, and it forgets about shapes.',
      draw(r, level) {
        const f = r.pick([1, 2, 3]), rule = ['is', f, value(r, f)], cards = tray(r, rule, 4, 4, three(r)); if (!cards) return null;
        return build(rule, cards, { habit: 'shape', par: level === 7 ? [2, 2] : [3, 3], only: true, want: (s, d) => ins(s, d).some(i => outs(s, d).some(j => d.cards[i][0] === d.cards[j][0])), why: () => 'The same shape once in and once out: so shapes can’t explain it.' });
      } },
    { id: 'stubborn', lv: [7, 8], say: 'One card against its idea is an accident to it, so every wrong idea needs two cards against it.',
      draw(r, level) {
        const rule = single(r), cards = tray(r, rule, 4, 4, three(r)); if (!cards) return null;
        return build(rule, cards, { habit: 'accident', par: [3, 4], luck: level === 7 ? 0.14 : 0.06, why: () => 'One card against an idea is an accident, two are not. So bring two against each.' });
      } },
    { id: 'butFirst', lv: [7, 8], say: 'It always starts with “anything but”: two that stay out and share nothing leave it without one.',
      draw(r, level) {
        const rule = single(r), cards = tray(r, rule, 4, 4, three(r)); if (!cards) return null;
        return build(rule, cards, { habit: 'but', par: level === 7 ? [2, 3] : [3, 3], luck: level === 7 ? 0.14 : 0.05, why: () => 'No “anything but” fits the cards that stay out, so it has to think again.' });
      } },
    { id: 'deaf', lv: [7, 8], say: 'It only looks at what goes in, so the best card that stays out is wasted.',
      draw(r, level) {
        const rule = single(r), cards = level === 7 ? tray(r, rule, 5, 3, three(r)) : tray(r, rule, 4, 4, three(r)); if (!cards) return null;
        return build(rule, cards, { habit: 'deaf', par: level === 7 ? [2, 2] : [3, 3], why: () => 'Cards that stay out tell it nothing. The ones that go in may share only the rule.' });
      } }
  );

  /* ---------- the opening ---------- */
  P.script.shown = () => ({ level: 1, sister: 'strangers', ask: 'Teach it your rule with one card.',
    data: { rule: ['is', 1, 2], cards: [[0, 2, 0, 1], [0, 0, 0, 1], [1, 2, 2, 1], [2, 0, 2, 1], [2, 2, 1, 1], [0, 0, 1, 1], [1, 0, 0, 1]], given: [0], budget: 1, habit: null, most: 1, why: 'A small circle and a big square go in. Both are full.', talk: true },
    answer: [2], trap: null, guide: [{ say: 'It’s wrong. Show it a big one.', at: 'c2' }, { say: 'Now it has your rule. Tap Check, and it sorts the rest.', at: 'main' }] });
  P.script.alone = () => ({ level: 2, sister: 'strangers', ask: 'Teach it your rule with up to three cards.',
    data: { rule: ['is', 0, 2], cards: [[2, 2, 2, 1], [0, 0, 2, 1], [2, 2, 1, 1], [2, 0, 0, 2], [1, 2, 0, 1], [2, 2, 2, 2]], given: [], budget: 3, habit: null, most: 2, why: 'A big full one and two small empty ones go in. Only the shape is the same.' },
    answer: [0, 3], trap: null });
  P.controls = () => ({ ask: 'Teach it your rule with one card.', level: 1,
    data: { rule: ['is', 2, 2], cards: [[1, 2, 2, 1], [0, 0, 2, 1], [1, 2, 0, 1], [0, 2, 0, 1], [2, 0, 0, 1]], given: [0], budget: 1, habit: null, most: 1, why: 'A square and a circle go in, one full and one empty. Both are big.', talk: true },
    answer: [1], trap: null, guide: [{ say: 'Only you know the rule. Tap this card to show it.', at: 'c1' }, { say: 'The card went in, and the Sorter got it. Now check it.', at: 'main' }] });

  /* ---------- a rule from outside: a friend's world (docs/dev/CONTRACTS-M4.md §2) ----------
     The same trays and the same demands as in the ideas above (strangers, twins, outsider, both, notBoth, either, mustBe, corners), around a rule that is given. */
  /** Which cards may lie on the tray: three shapes and one or two of a kind. All shapes, all numbers where the rule names two of them, and three numbers where a simpler rule would do with fewer. */
  function around(r, rule) {
    const own = f => [1, 3].filter(i => i < rule.length - 1 && rule[i] === f).map(i => rule[i + 1]), some = (f, all, n) => own(f).length > 1 ? all : own(f).concat(r.shuffle(all.filter(v => !own(f).includes(v)))).slice(0, n), more = own(3).length && (['not', 'must'].includes(rule[0]) || own(3).some(v => v > 2) || own(3).length > 1);
    const shapes = some(0, [0, 1, 2, 3], 3), numbers = some(3, more ? [1, 2, 3, 4] : [1, 2], more && rule[0] !== 'is' && rule[0] !== 'and' ? 3 : 2); return { keep: a => shapes.includes(a[0]) && numbers.includes(a[3]), most: Math.max(...numbers) };
  }
  /** What anybody would do with “big ones must be full”: a big one of every filling, and one that isn't big for every filling but full. */
  const PLAN = q => (s, d) => { const [, f, v, g, w] = q, c = s.map(i => d.cards[i]), rest = [...new Set(d.cards.map(a => a[g]))].filter(x => x !== w); return c.some(a => a[f] === v && a[g] === w) && rest.every(x => c.some(a => a[f] === v && a[g] === x) && c.some(a => a[f] !== v && a[g] === x)); };
  /* for each kind of rule: how many cards go in, how many stay out, and what build() has to find */
  const TRAYS = {
    is: q => [[4, 2, { spare: 1, par: [2, 2], luck: 0.5, want: (s, d) => outs(s, d).length === 0 && share(d.cards[s[0]], d.cards[s[1]]).length === 1, why: () => `Both go in, and only the ${NAME[q[1]]} is the same. So it can’t be anything else.` }],
      [3, 5, { spare: 1, par: [2, 2], luck: 0.5, want: (s, d) => ins(s, d).length === 1 && share(d.cards[s[0]], d.cards[s[1]]).length === 3, why: () => `One goes in, one stays out, and only the ${NAME[q[1]]} is different. So that decides.` }]],
    not: q => [[5, 3, { par: [3, 3], only: true, want: (s, d) => outs(s, d).length === 1, why: () => `One stays out. All else about it was seen going in, so it must be the ${NAME[q[1]]}.` }]],
    and: q => [[3, 5, { par: [3, 4], why: () => `Some ${A(q)} stay out, some ${B(q)} stay out. So it takes both together.` }]],
    nand: q => [[5, 3, { par: [3, 4], why: () => `Some ${A(q)} go in, some ${B(q)} go in. Only what is both stays out.` }]],
    or: q => [[4, 4, { par: [3, 4], why: () => `${W.cap(A(q))} go in, ${B(q)} go in. Only what is neither stays out.` }]],
    must: q => [[5, 3, { par: [4, 5], want: PLAN(q), why: () => `Among ${A(q)}, only ${B(q)} go in. All the others go in anyway.` }]]
  };
  /** A rule that somebody made becomes a tray of cards: an item part, or null. The same rule and seed give the same tray on every device. */
  P.fromRule = function (rule, seed) {
    const r = TR.rng('world:' + seed), corners = rule[0] === 'corners' && P.ideas.find(i => i.id === 'corners');
    for (let i = 0; i < 600; i++) {
      const [yes, no, ask] = corners ? [] : r.pick(TRAYS[rule[0]](rule)), k = corners ? null : around(r, rule), cards = k && tray(r, rule, yes, no, k.keep), p = corners ? corners.draw(r, 12) : cards && build(rule, cards, Object.assign({ most: k.most }, ask)); if (p) return p;
    } return null;
  };
})();
