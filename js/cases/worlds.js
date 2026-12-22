/* Six small made-up worlds for the everyday bets. Each is TR.caseWorlds[name](p, seed) → { marks: 100 outcomes, tally: [side 0, side 1], better: 0 | 1 }.
   A mark has `s`, the side that came out ahead this time, and whatever its picture needs. Only + − × ÷ and square roots, so that every device gets the same hundred.
   Chances are dealt out evenly over the hundred (one from each hundredth) instead of being rolled, so a world shows what is typical, not a lucky streak.

     few    a few draws from a mix    { a: [good, of], b: [good, of] }      how good is each really, if most things are liked by about six in ten?
                                      { size: [15, 900], end: 'last' }       a hundred schools, half tiny, half huge: who is at the end of the list?
     drift  extremes drift back       { a: [usual, today, swing], b: [...] } the next day
     cause  a second cause            { n: [[easy, hard], [easy, hard]], ok: [[…], […]] }  two workshops, a hundred jobs each
     start  a common or rare start    { n: [2, 40], sets: [1, 0.2] }         who set it off?
     sum    a sum that stays          { a, b, max }                          two bags repacked by a hundred pairs of travellers
     order  two steps in either order { price, off, part: [1, 4] }           fixed sum first (side 0) or share first (side 1), a hundred prices */
(function () {
  'use strict';
  const TR = globalThis.TR, W = TR.caseWorlds = {}, N = 100;
  const even = r => r.shuffle(Array.from({ length: N }, (_, i) => (i + r()) / N));
  const tallied = marks => { const t = [0, 0]; for (const m of marks) t[m.s]++; return { marks, tally: t, better: t[0] >= t[1] ? 0 : 1 }; };
  const pow = (x, n) => { let y = 1; for (let i = 0; i < n; i++) y *= x; return y; };

  /** How good is something really that did well `k` times out of `n`? A hundred typical answers, 0 to 1. */
  function real(k, n, u) {
    const G = 240, a = k + 2, b = n - k + 1, top = a / (a + b), w = []; let sum = 0;      // before any try: good about six times in ten, very mixed
    for (let i = 0; i < G; i++) { const x = (i + 0.5) / G; const y = pow(x / top, a) * pow((1 - x) / (1 - top), b); w.push(y); sum += y; }
    return u.map(v => { let s = 0, i = 0; const goal = v * sum; while (i < G - 1 && s + w[i] < goal) s += w[i++]; return (i + (w[i] ? (goal - s) / w[i] : 0.5)) / G; });
  }
  /* A bell curve from evenly dealt numbers: the sum of twelve, which needs no logarithm. */
  const bell = r => { let s = -6; for (let i = 0; i < 12; i++) s += r(); return s; };

  W.few = function (p, seed) {
    const r = TR.rng('few' + seed);
    if (p.size) {
      const marks = r.shuffle(Array.from({ length: N }, (_, i) => i % 2)).map(g => ({ g, x: 0.5 + bell(r) * (0.45 / Math.sqrt(p.size[g]) + 0.012) }));
      const by = marks.map((_, i) => i).sort((a, b) => p.end === 'last' ? marks[a].x - marks[b].x : marks[b].x - marks[a].x);
      const t = [0, 0]; by.slice(0, 10).forEach(i => { t[marks[i].g]++; });
      marks.forEach(m => { m.s = m.g; });
      return { marks, tally: t, better: marks[by[0]].g, ring: by[0] };
    }
    const a = real(p.a[0], p.a[1], even(r)), b = real(p.b[0], p.b[1], even(r));
    return tallied(a.map((x, i) => ({ s: x > b[i] ? 0 : 1, x, y: b[i] })));
  };
  W.drift = function (p, seed) {
    const r = TR.rng('drift' + seed), next = q => Math.round(q[0] + (q[1] - q[0]) * 0.1 + bell(r) * q[2]);
    const marks = []; while (marks.length < N) { const x = next(p.a), y = next(p.b); if (x !== y) marks.push({ s: x > y ? 0 : 1, x, y }); }
    return tallied(marks);
  };
  W.cause = function (p, seed) {
    const r = TR.rng('cause' + seed), marks = [];
    p.n.forEach((n, s) => { const m = []; n.forEach((c, k) => { const good = Math.round(c * p.ok[s][k]); for (let i = 0; i < c; i++) m.push({ g: s, k, ok: i < good }); }); marks.push(...r.shuffle(m)); });
    const rate = [0, 1].map(s => { const m = marks.filter(x => x.g === s && x.k === p.mine); return Math.round(100 * m.filter(x => x.ok).length / m.length); });
    return { marks, tally: rate, better: rate[0] >= rate[1] ? 0 : 1 };
  };
  W.start = function (p, seed) {
    const r = TR.rng('start' + seed), a = p.n[0] * p.sets[0], b = p.n[1] * p.sets[1];
    return tallied(even(r).map(u => ({ s: u < a / (a + b) ? 0 : 1 })));
  };
  W.sum = function (p, seed) {
    const r = TR.rng('sum' + seed), T = (p.a + p.b) * 2, M = p.max * 2, marks = [];         // in half kilos
    for (let i = 0; i < N; i++) {
      const things = []; let left = T; while (left > 0) { const x = Math.min(left, r.range(1, 6)); things.push(x); left -= x; }
      let can = [true]; for (const x of things) { const c = can.slice(); can.forEach((ok, k) => { if (ok) c[k + x] = true; }); can = c; }
      const tries = []; can.forEach((ok, k) => { if (ok) tries.push(k); });
      const good = tries.filter(k => k <= M && T - k <= M), near = tries.filter(k => Math.abs(k - T / 2) <= 9), a = good.length ? r.pick(good) : r.pick(near.length ? near : tries);
      marks.push({ s: good.length ? 0 : 1, a: a / 2, b: (T - a) / 2 });
    }
    return tallied(marks);
  };
  W.order = function (p, seed) {
    const r = TR.rng('order' + seed), [u, v] = p.part, end = x => [(x - p.off) * (v - u) / v, x * (v - u) / v - p.off];
    const prices = r.shuffle(Array.from({ length: N }, (_, i) => p.off * 2 + i * 2)); prices[0] = p.price;
    return tallied(prices.map(x => { const e = end(x); return { s: e[0] < e[1] ? 0 : 1, x, e }; }));
  };
})();
