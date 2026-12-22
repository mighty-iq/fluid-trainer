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
  /** Turns a rule and a tray into a puzzle, or null if the numbers are not right. o: { spare, par: [lo, hi], luck: highest share of sets that work, given, habit, most, want(sets, data) } */
  function build(rule, cards, o) {
    if (new Set(cards.map(W.look)).size < cards.length) return null;
    const d = { rule, cards, given: o.given || [], budget: 1, habit: o.habit || null, most: o.most || 2, why: '' }, q = S.par(d);
    if (!q || q.par < o.par[0] || q.par > o.par[1]) return null;
    d.budget = q.par + (o.spare || 0);
    const all = subsets(q.free, d.budget), luck = all.filter(s => S.taught(d, S.mask(s))).length / all.length; if (luck > (o.luck || 0.14)) return null;
    const sets = q.wins.map(S.list); let best = sets; if (o.want) { best = sets.filter(s => o.want(s, d)); if (!best.length) return null; }
    const wrong = trap(d); if (!wrong) return null;
    d.why = o.why(best[0], d); if (d.why.split(' ').length > 25) return null;
    const n = d.budget;
    return { ask: o.spare ? `Show the Sorter up to ${W.nums(n)} cards, so that it learns your rule.` : `Show the Sorter ${n === 1 ? 'one card' : W.nums(n) + ' cards'}, so that it learns your rule.`, data: d, answer: best[0], trap: { move: 'settle', answer: wrong } };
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

  P.ideas.push(
    { id: 'strangers', lv: [1, 4], say: 'Two that go in and have only one thing in common: that thing is the rule.',
      draw(r, level) {
        const rule = single(r), keep = three(r), n = level < 3 ? 6 : 8, cards = tray(r, rule, 4, n - 4, keep); if (!cards) return null;
        if (level > 2) { const i = cards.filter(a => Y.fits(rule, a)); if (subsets(i, 2).filter(([a, b]) => share(a, b).length === 1).length !== 1) return null; }
        return build(rule, cards, { spare: 1, par: [2, 2], luck: 0.5, want: (s, d) => outs(s, d).length === 0, why: () => `Both go in, and only the ${NAME[rule[1]]} is the same. So it can’t be anything else.` });
      } },
    { id: 'twins', lv: [1, 4], say: 'Two that differ in one thing, one goes in and one stays out: that thing decides.',
      draw(r, level) {
        const rule = single(r), keep = three(r), n = level < 3 ? 6 : 8, cards = tray(r, rule, 3, n - 3, keep); if (!cards) return null;
        const i = cards.filter(a => Y.fits(rule, a)); if (![0, 1, 2, 3].some(f => f !== rule[1] && i.every(a => a[f] === i[0][f]))) return null;      // the ones that go in also share something else
        return build(rule, cards, { spare: 1, par: [2, 2], luck: 0.5, want: (s, d) => ins(s, d).length === 1 && share(d.cards[s[0]], d.cards[s[1]]).length === 3, why: () => `Almost the same card, but one goes in and one stays out. Only the ${NAME[rule[1]]} is different, so that decides.` });
      } }
  );

  /* ---------- the opening ---------- */
  P.script.shown = () => ({ level: 1, sister: 'strangers', ask: 'Show the Sorter one card, so that it learns your rule.',
    data: { rule: ['is', 1, 2], cards: [[0, 2, 0, 1], [0, 0, 0, 1], [1, 2, 2, 1], [2, 0, 2, 1], [2, 2, 1, 1], [0, 0, 1, 1], [1, 0, 0, 1]], given: [0], budget: 1, habit: null, most: 1, why: 'A small one and a big one go in, a circle and a square. Only “full” is the same.', talk: true },
    answer: [2], trap: null, guide: [{ say: 'It’s wrong. Show it a big one.', at: 'c2' }, { say: 'Now it has your rule. Tap Set, and it sorts the rest.', at: 'main' }] });
  P.script.alone = () => ({ level: 2, sister: 'strangers', ask: 'Show the Sorter up to three cards, so that it learns your rule.',
    data: { rule: ['is', 0, 2], cards: [[2, 2, 2, 1], [0, 0, 2, 1], [2, 2, 1, 1], [2, 0, 0, 2], [1, 2, 0, 1], [2, 2, 2, 2]], given: [], budget: 3, habit: null, most: 2, why: 'One is big and full, two are small and empty. Both cards go in. Only the shape is the same.' },
    answer: [0, 3], trap: null });
  P.controls = () => ({ ask: 'Show the Sorter one card, so that it learns your rule.', level: 1,
    data: { rule: ['is', 2, 2], cards: [[1, 2, 2, 1], [0, 0, 2, 1], [1, 2, 0, 1], [0, 2, 0, 1], [2, 0, 0, 1]], given: [0], budget: 1, habit: null, most: 1, why: 'Both big ones go in, and nothing else about them is the same.', talk: true },
    answer: [1], trap: null, guide: [{ say: 'You know the rule, the Sorter doesn’t. Tap this card to show it.', at: 'c1' }, { say: 'The card went in, and the Sorter got it. Now set it.', at: 'main' }] });
})();
