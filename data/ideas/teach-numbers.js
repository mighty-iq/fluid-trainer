/* Ideas for Teach the sorter, with numbers. `say` is what there is to find: not a rule about numbers (that one is given) but which numbers teach it.
   `quick` shows what somebody shows who only wants the Sorter to nod; `want` is what every smallest set has to hold, and with it the sentence afterwards is true. */
(function () {
  'use strict';
  const TR = globalThis.TR, P = TR.places['teach.numbers'], fits = P.fits, all = Array.from({ length: 98 }, (_, i) => i + 2), at = (level, from, ...l) => l[Math.min(l.length - 1, level - from)];
  const add = (id, lv, say, draw, more) => P.ideas.push(Object.assign({ id, lv, say, draw(r, level) { for (let i = 0; i < 30; i++) { const o = draw(r, level), x = o && P.build(r, Object.assign({ level }, o)); if (x) return x; } return null; } }, more || {}));
  /** Eight numbers: `ins` that go in, the rest stays out. f, g: which ones may be taken for each side. */
  const tray = (r, rule, ins, f, g) => { const a = all.filter(n => fits(rule, n) && (!f || f(n))), b = all.filter(n => !fits(rule, n) && (!g || g(n))); return a.length < ins || b.length < 8 - ins ? null : r.sample(a, ins).concat(r.sample(b, 8 - ins)); };
  /** Places of the cards that go in (yes) or stay out (no), mixed; first those that pass a test. */
  const pick = (d, r, side, f) => { const l = r.shuffle(d.cards.map((_, i) => i).filter(i => fits(d.rule, d.cards[i]) === side && !d.given.includes(i))); return f ? l.filter(i => f(d.cards[i])).concat(l.filter(i => !f(d.cards[i]))) : l; };
  const half = (d, a, b) => { const n = Math.ceil(d.budget / 2); return a.slice(0, n).concat(b.slice(0, d.budget - n)); }, ins = (l, d) => l.filter(n => fits(d.rule, n)), outs = (l, d) => l.filter(n => !fits(d.rule, n)), row = k => `${k}, ${2 * k}, ${3 * k}`;
  /** Two of these that have nothing in common: no row, no last digit (and, if all, not both even or both odd). */
  const apart = (l, all) => { for (const x of l) for (const y of l) if (x < y && !P.PROPS.some(p => (all || p.length > 1) && fits(p, x) && fits(p, y))) return [x, y]; return null; };

  add('borderpair', [1, 3], 'A border is taught by the two numbers that stand right at it.', (r, level) => {
    const up = r.chance(0.5), b = 5 * r.range(4, 14), rule = up ? ['more', b] : ['less', b], near = at(level, 1, 14, 9, 6);      // the closer the others stand to the border, the fewer pairs will do
    const low = r.sample(all.filter(n => n < b && n > b - 4 * near), 3).concat(b - r.range(1, 3)), high = r.sample(all.filter(n => n > b + 1 && n < b + 4 * near), 3).concat(b + r.range(1, 3)), cards = [...new Set(low.concat(high))];
    return { rule, cards, par: [2, 2], more: level === 1 ? 1 : 0, luck: at(level, 1, 0.4, 0.2, 0.12), quick: (d, q) => { const s = d.cards.map((n, i) => [n, i]).sort((x, y) => x[0] - y[0]).map(x => x[1]); return [s[0], s[7]]; }, want: (l, d) => ins(l, d).length === 1, why: (d, l) => `Between ${Math.min(...l)} and ${Math.max(...l)} it puts its border, right in the middle. Numbers further apart may send it to a wrong place.` };
  });
  add('strangers', [1, 4], 'Two that go in and have nothing in common but the rule.', (r, level) => {
    const k = r.pick(at(level, 1, [5, 10], [3, 5], [3, 4, 6], [3, 4, 6, 7])), rule = ['row', k];
    return { rule, cards: tray(r, rule, 4, n => n < 10 * k + 1), par: at(level, 1, [2, 2], [2, 2], [2, 2], [2, 3]), more: level < 3 ? 1 : 0, luck: at(level, 1, 0.42, 0.34, 0.16, 0.12), quick: (d, q) => { const l = pick(d, q, true); for (const i of l) for (const j of l) if (i < j && !P.taught(d, P.mask([i, j]))) return [i, j]; return null; }, want: (l, d) => ins(l, d).length > 1, why: (d, l) => { const x = ins(l, d); return `${x[0]} and ${x[1]} both go in, and nothing it thinks of earlier is true of both.`; } };
  });
  add('sandwich', [2, 4], 'A border can’t explain in, out, in.', (r, level) => {
    const rule = level < 4 ? r.pick([['even'], ['odd']]) : ['row', r.pick([3, 4, 5])], cards = tray(r, rule, 4, n => n < 70, n => n < 70); if (!cards) return null; const s = cards.slice().sort((x, y) => x - y), i = s.findIndex((n, j) => j && fits(rule, n) !== fits(rule, s[j - 1]) && j > 1 && j < 7), given = level < 4 ? [s[i - 1], s[i]] : [s[i]]; if (i < 0) return null;
    return { rule, cards, given, par: level < 4 ? [1, 1] : [2, 2], luck: at(level, 2, 0.7, 0.5, 0.25), quick: (d, q) => { const b = P.belief(d, P.mask(d.given)); return pick(d, q, true).concat(pick(d, q, false)).filter(j => !b || fits(b.r, d.cards[j]) === fits(d.rule, d.cards[j])); }, want: (l, d) => { const x = l.concat(d.given.map(j => d.cards[j])).sort((a, b) => a - b); return x.filter((n, j) => j && fits(d.rule, n) !== fits(d.rule, x[j - 1])).length > 1; }, why: 'In, out and in again: no border can do that, so it has to try something else.' };
  });
  add('nothingnew', [4, 6], 'More of the same says nothing. What differs in everything but the rule says it all.', (r, level) => {
    const e = r.pick([1, 2, 3, 4, 6, 7, 8, 9]), rule = ['end', e], cards = tray(r, rule, 4, null, n => n % 10 && (n % 2 === e % 2 || r.chance(0.5))); if (!cards) return null; const given = [r.pick(cards.filter(n => fits(rule, n)))];
    return { rule, cards, given, par: at(level, 4, [2, 2], [2, 3], [3, 3]), more: level < 5 ? 1 : 0, luck: at(level, 4, 0.24, 0.16, 0.1), quick: (d, q) => pick(d, q, true), want: (l, d) => outs(l, d).some(n => n % 2 === e % 2), why: (d, l) => { const w = e % 2 ? 'odd' : 'even'; return `All that end in ${e} are ${w}. But ${outs(l, d).find(n => n % 2 === e % 2)} is ${w}, too, and stays out. So “${w}” isn’t it.`; } };
  });
  add('anythingbut', [5, 7], 'A rule about what stays out is taught with what goes in.', (r, level) => {
    const rule = level < 7 || r.chance(0.5) ? ['norow', r.pick([3, 4, 5, 10])] : ['noend', r.pick([2, 3, 4, 6, 7, 8])];
    return { rule, cards: tray(r, rule, 5), par: at(level, 5, [2, 3], [3, 3], [3, 4]), luck: at(level, 5, 0.2, 0.12, 0.08), quick: (d, q) => half(d, pick(d, q, false), pick(d, q, true)), want: (l, d) => !!apart(ins(l, d), true), why: (d, l) => `${apart(ins(l, d), true).join(' and ')} go in and share nothing. So the rule can only be about what stays out.` };
  });
  /** What would teach a Sorter without the habit. */
  const plain = (d, r) => { const p = P.par(Object.assign({}, d, { order: P.ORDER, deaf: false })); return p ? P.list(r.pick(p.wins)) : null; };
  add('deaf', [6, 8], 'It only looks at what goes in. So those have to share the rule and nothing else.', (r, level) => {
    const rule = r.pick(at(level, 6, [['row', 3], ['row', 5]], [['row', 3], ['row', 5], ['row', 7]], [['norow', 3], ['norow', 5], ['noend', 3], ['noend', 7]]));
    return { rule, deaf: true, cards: tray(r, rule, 5), par: at(level, 6, [2, 2], [2, 3], [3, 4]), luck: at(level, 6, 0.2, 0.1, 0.08), quick: (d, q) => half(d, pick(d, q, true), pick(d, q, false)), want: (l, d) => outs(l, d).length === 0, why: (d, l) => `What stays out tells this one nothing. ${l.slice(0, -1).join(', ')} and ${l[l.length - 1]} go in, and of its ideas only yours fits them all.` };
  });
  add('butfirst', [7, 8], 'It thinks of “all but …” first. Two that stay out and share nothing take that away.', (r, level) => {
    const rule = level === 7 ? r.pick([['even'], ['odd']]) : ['row', r.pick([3, 4, 6])];
    return { rule, order: ['but', 'border', 'parity', 'row', 'digit'], cards: tray(r, rule, 4), par: at(level, 7, [2, 3], [3, 4]), luck: at(level, 7, 0.15, 0.08), quick: plain, want: (l, d) => !!apart(outs(l, d)), why: (d, l) => `${apart(outs(l, d)).join(' and ')} stay out and share no row and no last digit. So it can’t be “all but one of these”.` };
  });
  add('digitfirst', [7, 9], 'It looks at the last digit first. Show the same last digit once in and once out.', (r, level) => {
    const b = 5 * r.range(5, 13), e = r.range(0, 9), rule = level === 9 ? r.pick([['row', 3], ['row', 4]]) : level === 8 ? ['row', r.pick([3, 4, 6, 7])] : r.pick([['more', b], ['less', b]]); let cards = tray(r, rule, 4, n => level < 8 ? Math.abs(n - b) < 30 : n < 80, n => level < 8 ? Math.abs(n - b) < 30 : n < 80); if (!cards) return null; { const twins = all.filter(n => n % 10 === e && (level < 8 ? Math.abs(n - b) < 25 : n < 80)), x = r.pick(twins.filter(n => fits(rule, n))), y = r.pick(twins.filter(n => !fits(rule, n))); if (!x || !y) return null; cards = [x, y].concat(cards.filter(n => n !== x && n !== y && fits(rule, n)).slice(0, 3), cards.filter(n => n !== x && n !== y && !fits(rule, n)).slice(0, 3)); }
    return { rule, order: ['digit', 'border', 'parity', 'row'], cards, par: at(level, 7, [2, 3], [2, 2], [3, 4]), luck: at(level, 7, 0.25, 0.14, 0.07), quick: plain, want: (l, d) => { const o = outs(l, d).map(n => n % 10), y = ins(l, d).map(n => n % 10); return new Set(y).size > 1 || y.some(x => o.includes(x)); }, why: (d, l) => { const y = ins(l, d), o = outs(l, d), x = y.find(n => o.some(m => m % 10 === n % 10)); return x ? `${x} goes in, ${o.find(m => m % 10 === x % 10)} stays out, and both end in ${x % 10}. So the last digit can’t be it.` : `${y[0]} and ${y.find(n => n % 10 !== y[0] % 10)} go in and end differently. So the last digit can’t be it.`; } };
  });
  add('both', [8, 10], 'Two things together: show a near miss for each.', (r, level) => {
    const p = r.pick([['even'], ['odd'], ['row', 3], ['row', 5]]), b = 5 * r.range(5, 13), q = r.pick([['more', b], ['less', b]]), rule = ['both', p, q], x = all.filter(n => fits(rule, n) && Math.abs(n - b) < 45), y = all.filter(n => fits(p, n) && !fits(q, n) && Math.abs(n - b) < 30), z = all.filter(n => !fits(p, n) && fits(q, n) && Math.abs(n - b) < 35); if (x.length < 4 || y.length < 2 || z.length < 2) return null;
    return { rule, cards: r.sample(x, 4).concat(r.sample(y, 2), r.sample(z, 2)), par: at(level, 8, [3, 4], [4, 4], [4, 5]), luck: at(level, 8, 0.1, 0.07, 0.04), quick: (d, s) => half(d, pick(d, s, true), pick(d, s, false)), want: (l, d) => outs(l, d).some(n => fits(p, n)) && outs(l, d).some(n => fits(q, n)), why: (d, l) => `${outs(l, d).find(n => fits(p, n))} has only the first thing, ${outs(l, d).find(n => fits(q, n))} only the second. Both stay out, so it takes the two together.` };
  });
  add('either', [9, 11], 'Two reasons to go in: one number for each reason, and one that has neither.', (r, level) => {
    const p = r.pick([['row', 5], ['row', 10], ['row', 4], ['row', 3]]), b = 5 * r.range(5, 13), q = r.pick([['more', b], ['less', b]]), rule = ['either', p, q], x = all.filter(n => fits(p, n) && !fits(q, n) && Math.abs(n - b) < 40), y = all.filter(n => !fits(p, n) && fits(q, n) && Math.abs(n - b) < 25), z = all.filter(n => !fits(rule, n) && Math.abs(n - b) < 25); if (x.length < 2 || y.length < 3 || z.length < 3) return null;
    return { rule, cards: r.sample(x, 2).concat(r.sample(y, 3), r.sample(z, 3)), par: at(level, 9, [3, 4], [4, 4], [4, 5]), luck: at(level, 9, 0.1, 0.07, 0.04), quick: (d, s) => half(d, pick(d, s, true, n => fits(q, n)), pick(d, s, false)), want: (l, d) => ins(l, d).some(n => !fits(q, n)) && ins(l, d).some(n => !fits(p, n)), why: (d, l) => `${ins(l, d).find(n => !fits(q, n))} goes in for one reason, ${ins(l, d).find(n => !fits(p, n))} for the other. Without both it finds only one of them.` };
  });
  add('fence', [10, 12], 'Two borders need a number on each side of each, and nothing in the middle that looks like a rule of its own.', (r, level) => {
    const a = 5 * r.range(3, 10), w = r.pick([15, 20, 25]), out = level > 10 && r.chance(0.5), rule = out ? ['outer', a, a + w] : ['span', a, a + w], c = a + w, close = n => Math.min(Math.abs(n - a), Math.abs(n - c)) < 12, mid = all.filter(n => n > a && n < c), low = all.filter(n => n < a && n > a - 14), high = all.filter(n => n > c && n < c + 14); if (low.length < 2 || high.length < 2 || c > 88) return null;
    return { rule, cards: r.sample(mid, 4).concat(r.sample(low, 2), r.sample(high, 2)), par: at(level, 10, [3, 4], [4, 4], [4, 5]), luck: at(level, 10, 0.12, 0.08, 0.05), quick: (d, s) => half(d, pick(d, s, !out), pick(d, s, out)), want: (l, d) => l.some(n => n < a) && l.some(n => n > c), why: (d, l) => { const s = l.slice().sort((x, y) => x - y); return `${s[0]} and ${s[s.length - 1]} are on the same side, and what lies between isn’t. That makes two borders.`; } };
  });
  add('ten', [11, 12], 'A rule comes to its mind late. Every number has to take many earlier ideas away.', (r, level) => {
    const t = r.range(7, 12), rule = ['sum', t], cards = tray(r, rule, 4, n => n > 9);
    return { rule, cards, par: at(level, 11, [3, 4], [4, 5]), luck: at(level, 11, 0.1, 0.05), quick: (d, s) => half(d, pick(d, s, true), pick(d, s, false)), want: (l, d) => ins(l, d).length > 1, why: (d, l) => `${ins(l, d).slice(0, 2).join(' and ')} go in and have the sum in common. The others take the earlier ideas away.` };
  });

  /* how the screen works: three taps, nothing to find */
  P.controls = () => ({ level: 1, ask: 'Teach it your rule with two numbers.', answer: [1, 2], trap: null, data: { rule: ['more', 50], cards: [90, 45, 55, 10, 70, 30, 84, 22], given: [], budget: 2, order: P.ORDER, talk: true, why: '45 stays out, 55 goes in: halfway lies 50, and there it puts the border.' },
    guide: [{ say: 'Only you know the rule. Tap 55 to show it: it goes in.', at: 'c2' }, { say: 'Now show one that stays out, close to the border: 45.', at: 'c1' }, { say: 'It puts its border halfway, at 50. Check it.', at: 'main' }] });

  /* ---------- Show me ---------- */
  const quick = it => { if (!it.trap) return null; const q = P.sorting(it, it.trap.answer); return q.wrong === null || !q.b || !q.b.r ? null : q; }, fit = (at, ...l) => ({ at, say: l.find(x => x.split(/\s+/).length <= 16) }), cap = x => x[0].toUpperCase() + x.slice(1);
  TR.helps['teach.numbers'] = {
    ask: 'settle', kind: 'Which number would surprise the Sorter? One it expects teaches it nothing.',
    /** A number that somebody shows who only wants a yes: the Sorter's first idea explains it as well. */
    where(it, w) { const q = quick(it), d = it.data; if (!q) return null; const sure = i => !!(q.ext >> i & 1) === fits(d.rule, d.cards[i]) && (!d.deaf || fits(d.rule, d.cards[i])), l = it.trap.answer.concat(d.cards.map((_, i) => i).filter(i => !it.trap.answer.includes(i))).filter(i => !d.given.includes(i) && sure(i)), k = l.find(i => !(w && w.given || []).includes(i)), i = k === undefined ? l[0] : k; if (i === undefined) return null; return fit('c' + i, `“${cap(P.named(q.b.r))}” explains the ${d.cards[i]}, too. Which one does it get wrong?`, `Its first idea explains the ${d.cards[i]}, too. Which one does it get wrong?`); },
    decided(it) { const q = quick(it); return q && fit('c' + q.wrong, `“${cap(P.named(q.b.r))}” gets the ${it.data.cards[q.wrong]} wrong.`, `Its first idea gets the ${it.data.cards[q.wrong]} wrong.`); }
  };
})();
