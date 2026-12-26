/* Ideas for In or out. `say` is what there is to find. Up to height 6 four new cards are sorted, from height 7 on a card is built (`lock`).
   build() is the checker: it chooses the shown cards so that no rule as light as the true one (or up to half a step heavier) fits them all and says something else. */
(function () {
  'use strict';
  const TR = globalThis.TR, W = TR.worlds.figures, cap = W.cap, P = TR.places.sort, R = P.R;
  const key = c => c.map(p => p.join('')).join(), copy = c => c.map(p => p.slice()), LOOK = R.look, ALL = [0, 1, 2], vals = f => f === 0 ? [0, 1, 2, 3] : f === 3 ? [1, 2, 3, 4] : [0, 1, 2];
  /** Figures of one puzzle: the looks in `vary` differ, the others are the same on every card. count: the highest number of a group. */
  const figures = (r, vary, count) => { const fix = [r.int(4), r.int(3), r.range(1, 2), 1]; return () => [0, 1, 2, 3].map(f => vary.includes(f) ? f === 3 ? r.range(1, count || 4) : r.pick(vals(f)) : fix[f]); };
  /** The card on the board that looks most like this one: a player without a rule goes by that. */
  function nearest(c, shown, truth) {
    let top = -1, vote = 0; shown.forEach((x, k) => { let s = 0; const n = Math.max(c.length, x.length); for (let i = 0; i < n; i++) if (c[i] && x[i]) for (let f = 0; f < 4; f++) if (c[i][f] === x[i][f]) s++; s /= n; if (s > top + 1e-9) { top = s; vote = truth[k] ? 1 : -1; } else if (Math.abs(s - top) < 1e-9) vote += truth[k] ? 1 : -1; });
    return vote >= 0;
  }

  /** Readings that the library doesn't hold and that are as plain as a rule of two parts: two sentences about a card joined by "and" ("there is a full one, and the one in the middle isn't full"). They only weed: no card is ever explained by one.
      'two': all such pairs · 'alone': one stands alone as the biggest, smallest, fullest, emptiest */
  const SAY = {};
  function sentences(n) {
    if (SAY[n]) return SAY[n]; const l = [], spots = n > 2 && n % 2 ? [0, n >> 1, n - 1] : [0, n - 1];
    for (const f of ALL) { for (const v of vals(f)) { l.push(c => c.some(p => p[f] === v), c => !c.some(p => p[f] === v)); for (const i of spots) l.push(c => c[i][f] === v, c => c[i][f] !== v); } if (n > 2) l.push(c => c[0][f] === c[n - 1][f], c => c[0][f] !== c[n - 1][f]); l.push(c => c.every(p => p[f] === c[0][f]), c => c.some(p => p[f] !== c[0][f])); }
    return SAY[n] = l;
  }
  const alone = [1, 2].flatMap(f => [1, -1].map(d => c => { const m = Math.max(...c.map(p => d * p[f])); return c.filter(p => d * p[f] === m).length === 1; }));
  /** Those of them that put every shown card on its side and answer otherwise for one of `all`: [what each says about `all`]. */
  function beside(kind, n, shown, side, all, truth) {
    const out = [], keep = says => { if (says.some((s, i) => s !== truth[i])) out.push(says); }; if (kind === 'alone') { for (const f of alone) if (shown.every((c, i) => f(c) === side[i])) keep(all.map(f)); return out; }
    const ins = shown.filter((_, i) => side[i]), no = shown.filter((_, i) => !side[i]), l = sentences(n).filter(f => ins.every(f)).map(f => ({ f, no: no.map(f), says: null })), of = x => x.says = x.says || all.map(x.f);
    for (let i = 0; i < l.length; i++) for (let j = i; j < l.length; j++) if (l[i].no.every((v, k) => !(v && l[j].no[k]))) { const a = of(l[i]), b = of(l[j]); keep(a.map((v, k) => v && b[k])); }
    return out;
  }

  /** o: { rule, n: figures on a card (or a list of numbers), part: makes a figure, vary, ins, outs: functions that make cards of a kind that should be seen, yes, no: how many of each,
          doors: rules that are half of the truth: they come first when the wrong door is chosen, most, two: every card is two couples, lock: [places that may be fixed], nail: makes the fixed figure, known: a look of it that a card inside shows at that place, ok: a card that may turn up at all, first: a card that may stand there at the start, right, why, fool: false if a player who goes by likeness may get it right, true if not even below height 4,
          weed: 'two' or 'alone': readings beside the library that the board has to speak against as well } */
  function build(r, level, o) {
    const rule = o.rule, ns = [].concat(o.n), goes = c => R.fits(rule, c), form = level > 6, room = { 1: o.yes || (level < 4 ? 3 : 4), 0: o.no || (level < 3 ? 3 : 4) };
    const ok = o.ok || (() => true), card = () => { for (;;) { const c = Array.from({ length: r.pick(ns) }, (_, i) => o.part(i)); if (ok(c)) return c; } }, seen = new Set(), pool = { 1: [], 0: [] };
    const take = (fn, want, tries) => { for (let i = 0; i < tries; i++) { const c = fn(); if (!c || !ok(c) || goes(c) !== want) continue; const k = key(c); if (seen.has(k)) continue; seen.add(k); pool[+want].push(c); return; } };
    const inFns = o.ins || [card], outFns = o.outs || [card], turn = c => { const x = copy(c), i = r.int(x.length), y = o.part(i), f = r.pick(o.vary); x[i][f] = y[f]; return x; };
    for (let i = 0; i < 16; i++) { take(inFns[i % inFns.length], true, 300); take(outFns[i % outFns.length], false, 150); }
    for (let i = 0; i < 10 && pool[1].length; i++) { take(() => turn(r.pick(pool[1])), false, 20); take(() => turn(r.pick(pool[1])), true, 20); }      // near misses: one look changed
    if (pool[1].length < room[1] + 4 || pool[0].length < room[0] + 4) return null;
    const own = R.weight(rule), lim = own + 0.5, id = JSON.stringify(rule), shown = [], kinds = [], lib = R.library(ns, (o.most || 1) > 1, R.late(rule));
    // one card of every kind that has to be seen
    const add = c => { const t = goes(c); shown.push(c); room[+t]--; pool[+t].splice(pool[+t].indexOf(c), 1); };
    if (o.ins) inFns.forEach((_, i) => { if (room[1] && i < pool[1].length) kinds.push(pool[1][i]); }); if (o.outs) outFns.forEach((_, i) => { if (i < pool[0].length) kinds.push(pool[0][i]); });
    if (kinds.length < 3) kinds.push(pool[1][0], pool[0][0], pool[0][pool[0].length - 1]);
    for (const c of kinds) if (room[+goes(c)] && !shown.includes(c)) add(c);
    // every rule that could be meant instead; two rules that never differ here are one rule
    const all = pool[1].concat(pool[0], Array.from({ length: 12 }, card)), truth = all.map(goes), side0 = shown.map(goes); let alive = [];
    for (const q of lib) { if (q.w > Math.max(lim, own + 2.5)) break; let k = 0; while (k < shown.length && q.t(shown[k]) === side0[k]) k++; if (k < shown.length || JSON.stringify(q.r) === id) continue; const says = all.map(q.t); if (says.some((s, i) => s !== truth[i])) alive.push({ q, says, light: q.w <= lim }); }
    if (o.weed) for (const says of beside(o.weed, ns[0], shown, side0, all, truth)) alive.push({ q: null, says, light: true });
    const index = new Map(all.map((c, i) => [c, i]));
    while (room[1] + room[0] > 0) {      // the card that speaks against most of them comes next
      let best = null, top = -1; for (const t of [1, 0]) if (room[t]) for (const c of pool[t]) { const i = index.get(c); let k = r() * 0.3 + room[t] * 0.01; for (const a of alive) if (a.says[i] !== !!t) k += a.light ? 1 : 0.2; if (k > top) { top = k; best = c; } }
      if (!best) return null; const i = index.get(best); alive = alive.filter(a => a.says[i] === truth[i]); add(best);
    }
    if (alive.some(a => a.light)) return null; alive = alive.map(a => a.q);
    if (form) { const wild = Array.from({ length: 80 }, () => Array.from({ length: ns[0] }, (_, i) => { const p = o.part(i); for (const f of o.most > 1 ? [0, 1, 2, 3] : ALL) if (r.chance(0.5)) p[f] = r.pick(vals(f)); return p; })).concat(all), right = wild.map(goes); for (const q of lib) { if (q.w > lim) break; if (JSON.stringify(q.r) !== id && shown.every(c => q.t(c) === goes(c)) && wild.some((c, i) => q.t(c) !== right[i])) return null; } if (o.weed && beside(o.weed, ns[0], shown, shown.map(goes), wild, right).length) return null; }      // what the pool never showed the player may still build
    // the lazy rule: the light one that is true of most cards. The cards that speak against it don't come first
    const side = shown.map(goes), half = (o.doors || []).map(x => lib.find(q => TR.same(q.r, x))).filter(q => q && shown.some((c, i) => q.t(c) !== side[i])), lazy = half.concat(lib.filter(q => q.w <= Math.min(2.5, own) && !q.odd).map(q => ({ q, n: shown.reduce((n, c, i) => n + (q.t(c) === side[i]), 0) })).filter(x => x.n < shown.length).sort((a, b) => b.n - a.n || a.q.w - b.q.w).slice(0, 10).map(x => x.q));
    const order = (l, t, q) => { const x = r.shuffle(l); if (q && x.length > 2 && q.t(x[0]) !== t) { const j = x.findIndex(c => q.t(c) === t); if (j > 0) [x[0], x[j]] = [x[j], x[0]]; } return x; };
    const d = { rule, ins: shown.filter(goes), outs: shown.filter(c => !goes(c)), n: Math.max(...ns), most: o.most || 1, door: null, right: o.right, why: o.why };
    const part = form ? craft(r, d, o, shown, lazy) : sorting(r, d, o, shown, side, pool, lazy, alive, level); if (!part) return null;
    d.ins = order(d.ins, true, part.q); d.outs = order(d.outs, false, part.q); d.door = part.q ? part.q.r : null;
    if (o.two) d.two = true;
    const item = { ask: form ? 'Build one that goes in. Then change one thing and it stays out.' : o.two ? 'Every card has two couples. Where do the four new ones go?' : 'Where do the four new ones go?', data: d, answer: part.answer, trap: { move: 'fits', answer: part.trap } };
    if (R.late(rule) && P.second(item)) return null;      // a reading of the last sieve fits this board and says something else
    return P.reason(item, part.trap).end === 'breaks' ? item : null;      // some heavier rule may fit every card and still go through the wrong door: then it isn't wrong enough
  }

  /** Four new cards. They are chosen so that the lazy rule sorts at least one of them wrong, and from height 4 on also a player who goes by likeness. */
  function sorting(r, d, o, shown, side, pool, lazy, alive, level) {
    const goes = c => R.fits(d.rule, c), want = r.shuffle(r.pick([[1, 0, 0, 0], [1, 1, 0, 0], [1, 1, 0, 0], [1, 1, 0, 0], [1, 1, 1, 0]])), news = [], bad = (q, c) => q.t(c) !== goes(c), like = c => nearest(c, shown, side) !== goes(c);
    for (const t of [1, 0]) { const c = pool[t].filter(x => alive.every(q => q.odd || !bad(q, x))); if (c.length < want.filter(x => x === t).length) return null; pool[t] = c; }
    const need = lazy.slice(0, 4); let fooled = level < 4 && !o.fool || o.fool === false;
    for (const t of want) {
      let best = null, top = -1; for (const c of pool[t]) { let k = r() * 1.2; need.forEach((q, i) => { if (!news.some(x => bad(q, x)) && bad(q, c)) k += 2 - i * 0.3; }); if (!fooled && like(c)) k += 2.5; if (k > top) { top = k; best = c; } }
      if (!best) return null; news.push(best); pool[t].splice(pool[t].indexOf(best), 1); if (like(best)) fooled = true;
    }
    const answer = news.map(c => +goes(c)), q = lazy.find(x => news.some(c => bad(x, c))); if (!q || !fooled) return null; if (news.every(c => !bad(lazy[0], c))) return null;
    d.news = news; return { answer, q, trap: news.map(c => +q.t(c)) };
  }

  /** A card to build. One figure is fixed, and it is one with which the cards on the board can't simply be copied. */
  function craft(r, d, o, shown, lazy) {
    const goes = c => R.fits(d.rule, c), n = d.n, F = d.most > 1 ? [0, 1, 2, 3] : [0, 1, 2], whole = d.ins.filter(c => c.length === n), any = () => [r.int(4), r.int(3), r.int(3), d.most > 1 ? r.range(1, 4) : 1];
    let best = null; for (let k = 0; k < 24; k++) { const i = r.pick(o.lock || Array.from({ length: n }, (_, j) => j)), p = o.nail ? o.nail(i) : o.part(i); if (!p || (o.known !== undefined && !whole.some(c => c[i][o.known] === p[o.known]))) continue; const s = whole.filter(c => { const x = copy(c); x[i] = p; return goes(x); }).length / whole.length + (shown.some(c => c[i] && TR.same(c[i], p)) ? 0.3 : 0) + (goes(Array.from({ length: n }, () => p)) ? 0.2 : 0) + r() * 0.1; if (!best || s < best.s) best = { s, i, p }; }
    if (!best || best.s > 0.75) return null; const lock = best.i, free = Array.from({ length: n }, (_, j) => j).filter(j => j !== lock);
    const steps = c => { const l = []; for (const i of free) for (const f of F) for (const v of vals(f)) if (c[i][f] !== v) { const x = copy(c); x[i][f] = v; l.push(x); } return l; }, blank = fn => Array.from({ length: n }, (_, i) => i === lock ? best.p.slice() : fn(i));
    // luck: a card built blindly, then a change made blindly
    let hit = 0, turned = 0, all = 0; for (let k = 0; k < 40; k++) { const c = blank(any); if (!goes(c)) continue; hit++; const l = steps(c), z = l.filter(x => !goes(x)).length; if (!z) return null; turned += z; all += l.length; }
    if (hit && hit / 40 * turned / all > 0.125) return null;
    // the card at the start: few single changes lead in, otherwise "change something and take it back" would do
    let start = null; for (let k = 0; k < 24 && !(start && start.x <= 0.1); k++) { const c = blank(o.part); if (goes(c) || o.first && !o.first(c)) continue; const one = steps(c), good = one.filter(goes), x = good.length / one.length; if (start && x >= start.x) continue; const to = good.length ? r.pick(good) : r.shuffle(one).slice(0, 12).flatMap(steps).find(goes); if (to) start = { x, c, to }; } if (!start || start.x > 0.2) return null;
    const card = start.c, a = start.to;
    const out = steps(a).filter(c => !goes(c)); if (!out.length) return null; const b = r.pick(out);
    // the wrong door: what the lazy rule would build, near what stands on the card already
    for (const q of lazy) {
      const says = q.t, l = steps(card), two = r.shuffle(l).slice(0, 8).flatMap(steps); for (const wrong of [true, false]) { const x = [card].concat(l, two).find(c => says(c) && goes(c) !== wrong && !TR.same(c, card)); if (!x) continue; const y = steps(x).find(c => !says(c) && (wrong || goes(c))); if (y) { d.lock = lock; d.card = card; return { answer: [a, b], q, trap: [x, y] }; } }
    }
    return null;
  }

  /** Where size is what counts, all three sizes stand on the player's card at the start: whether a single figure is a medium or a big one can't be seen. */
  const sizes = f => f === 2 ? { first: c => new Set(c.map(p => p[2])).size > 2 } : {};

  /* ---------- the ideas ---------- */
  const others = (f, vary) => { const l = vary.filter(g => g !== f).map(g => LOOK[g]); return !l.length ? '' : l.length === 1 ? `The ${l[0]} doesn’t count.` : `${cap(l.slice(0, -1).join(', '))} and ${l[l.length - 1]} don’t count.`; };
  const two = (r, f) => r.sample(vals(f), 2), A = R.A, IS = R.IS, THEM = R.THEM, thing = R.thing;

  P.ideas.push(
    { id: 'lid', lv: [1, 2], say: 'The two on a card belong together: they have one look in common.',
      draw(r, level) {
        const f = r.pick(level === 1 ? [0, 1] : ALL), vary = level === 1 ? [f, r.pick(ALL.filter(g => g !== f))] : ALL;
        return build(r, level, { rule: ['same', f], n: 2, vary, part: figures(r, vary), right: ['Every lid fits its pot.', 'Two socks of one pair.', 'Same size. They could dance together.'][f], why: `Both have the same ${LOOK[f]}. ${others(f, vary)}` });
      } },
    { id: 'socks', lv: [1, 3], say: 'The two must not match in one look.',
      draw(r, level) {
        const f = r.pick(ALL), vary = level === 1 ? [f, r.pick(ALL.filter(g => g !== f))] : ALL;
        return build(r, level, { rule: ['diff', f], n: 2, vary, part: figures(r, vary), right: ['Two of a kind stay at home.', 'Odd socks, every time.', 'One of them always has to look up.'][f], why: `The two ${LOOK[f]}s are always different. ${others(f, vary)}` });
      } },
    { id: 'queue', lv: [2, 4], say: 'They stand in order: bigger or fuller from left to right, or the other way.',
      draw(r, level) {
        const f = r.pick([1, 2, 2]), d = r.pick([1, -1]), n = level === 2 ? 2 : 3, vary = level === 3 ? [f, r.pick(ALL.filter(g => g !== f))] : ALL, part = figures(r, vary), of = (...v) => () => (d > 0 ? v : v.map(x => 2 - x)).map(x => { const p = part(); p[f] = x; return p; });
        const right = f === 2 ? d > 0 ? 'Small ones in front: everybody can see.' : 'The biggest one leads the way.' : d > 0 ? 'It fills up, step by step.' : 'It runs empty, step by step.', why = `From left to right they get ${f === 2 ? d > 0 ? 'bigger' : 'smaller' : d > 0 ? 'fuller' : 'emptier'}. ${others(f, vary)}`;
        return build(r, level, Object.assign({ rule: ['up', f, d], n, vary, part, right, why }, n === 3 ? { yes: 3, no: 4, ins: [of(0, 1, 2)], outs: r.shuffle([[[0, 0, 2], [0, 2, 2]], [[0, 1, 1], [0, 1, 0]], [[1, 1, 2], [2, 1, 2]], [[2, 1, 0]]]).map(l => () => of(...r.pick(l))()) } : {}));      // each kind speaks against another half of the rule
      } },
    { id: 'only', lv: [3, 5], say: 'One of a kind on every card: none is too few, two are too many.',
      draw(r, level) {
        const f = level === 3 ? 0 : r.pick([0, 1, 2]), v = r.pick(f === 2 ? [0, 2] : vals(f)), vary = level === 3 ? [0, r.pick([1, 2])] : ALL, part = figures(r, vary), not = () => { const p = part(); if (p[f] === v) p[f] = r.pick(vals(f).filter(x => x !== v)); return p; }, is = () => { const p = part(); p[f] = v; return p; };
        return build(r, level, { rule: ['exact', f, v, 1], n: 3, weed: 'alone', vary, part, ins: [() => r.shuffle([is(), not(), not()])], outs: [() => r.shuffle([is(), is(), not()]), () => [not(), not(), not()]], right: 'There can only be one.', why: `There is always exactly one ${thing(f, v)}. None is too few, two are too many.` });
      } },
    { id: 'ends', lv: [3, 5], say: 'Only the two ends count, and they have to match.',
      draw(r, level) {
        const f = r.pick(level === 3 ? [0, 1] : ALL), n = level === 5 ? 4 : 3, vary = level === 3 ? [f, r.pick(ALL.filter(g => g !== f))] : ALL, part = figures(r, vary), like = (p, q) => { q[f] = p[f]; return q; };
        const ends = () => { const c = Array.from({ length: n }, part); like(c[0], c[n - 1]); return c; };
        return build(r, level, { rule: ['ends', f], n, vary, part, ins: [ends], outs: [() => { const c = Array.from({ length: n }, part); like(c[0], c[1]); return c; }, () => { const c = Array.from({ length: n }, part); like(c[n - 1], c[n - 2]); return c; }], right: 'The ends match. The middle may be anything.', why: `Both ends have the same ${LOOK[f]}. What stands between them doesn’t count.` });
      } },
    { id: 'hands', lv: [4, 6], say: 'The one in the middle is smaller than both its neighbours, or bigger, emptier or fuller. How big it is doesn’t count.', set: r => ({ f: r.pick([2, 1]), d: r.pick([1, -1]) }),
      draw(r, level, { f, d }) {
        const vary = level === 4 ? [f, r.pick([0, 1, 2].filter(g => g !== f))] : ALL, part = figures(r, vary), of = (...v) => () => (d > 0 ? v : v.map(x => 2 - x)).map(x => { const p = part(); p[f] = x; return p; }), more = f === 2 ? d > 0 ? 'smaller' : 'bigger' : d > 0 ? 'emptier' : 'fuller';
        return build(r, level, { rule: ['valley', f, d], n: 3, vary, part, ins: [of(2, 1, 2), of(1, 0, 2), of(2, 0, 1)], outs: [r.pick([of(0, 2, 1), of(1, 2, 0), of(0, 2, 0), of(0, 1, 0), of(1, 2, 1)])].concat(r.shuffle([of(0, 0, 2), of(2, 0, 0), of(1, 1, 2), of(0, 1, 2), of(2, 2, 2), of(2, 1, 0)])), right: f === 2 ? d > 0 ? 'The little one holds two hands.' : 'The tallest in the middle, as in a team photo.' : d > 0 ? 'A light one between two darker ones.' : 'A dark one between two lighter ones.', why: `The middle one is ${more} than both its neighbours. How ${f === 2 ? 'big' : 'full'} it is doesn’t count.` });
      } },
    { id: 'boss', lv: [4, 6], say: 'Only the biggest (or smallest) one has to have the right look.',
      draw(r, level) {
        const g = r.pick([0, 1, 1]), u = r.pick(vals(g)), d = r.pick([1, 1, -1]), vary = level === 4 ? [2, g] : ALL, part = figures(r, vary), sizes = d > 0 ? [[2, 1, 0], [2, 0, 0], [2, 1, 1], [1, 0, 0]] : [[0, 1, 2], [0, 2, 2], [0, 1, 1], [1, 2, 2]];
        const card = is => () => { const z = r.pick(sizes), c = z.map((x, i) => { const p = part(); p[2] = x; if (!i) p[g] = is ? u : r.pick(vals(g).filter(y => y !== u)); return p; }); return r.shuffle(c); };
        return build(r, level, { rule: ['boss', 2, d, g, u], n: 3, vary, part, ok: c => R.top(c, 2, d) >= 0, ins: [card(true)], outs: [() => { const c = card(false)(), k = R.top(c, 2, d), i = r.pick([0, 1, 2].filter(x => x !== k)); c[i][g] = u; return c; }, card(false)], right: `The ${d > 0 ? 'boss' : 'little one'} is ${IS(g, u)}. Nobody else has to be.`, why: `The ${d > 0 ? 'biggest' : 'smallest'} one is ${IS(g, u)}. What the others are doesn’t count.` });
      } },
    { id: 'cats', lv: [5, 6], say: 'Two kinds that are never on the same card; each of them alone may go in.',
      draw(r, level) {
        const f = r.pick([0, 0, 1]), [v, u] = two(r, f), part = figures(r, ALL), rest = vals(f).filter(x => x !== v && x !== u), of = (...l) => () => r.shuffle(l.map(x => { const p = part(); p[f] = x === 'v' ? v : x === 'u' ? u : r.pick(rest); return p; }));
        return build(r, level, { rule: ['never', f, v, f, u], n: 3, weed: 'two', vary: ALL, part, ins: [of('v', '-', 'v'), of('u', '-', 'u'), of('v', '-', '-'), of('u', '-', '-')], outs: [of('v', 'u', '-'), of('v', 'u', 'u'), of('v', 'v', 'u')], right: 'Like cat and dog: never in one room.', why: `Never ${A(f, v)} and ${A(f, u)} together. One without the other may go in.` });
      } },
    { id: 'onemore', lv: [4, 6], say: 'One more on one side, or two more. Exactly that many, always on the same side or on either.', set: r => ({ any: r.chance(1 / 3), d: r.pick([1, -1]), k: r.range(1, 2) }),
      draw(r, level, { any, d, k }) {
        const vary = level === 4 ? [3, r.pick([0, 1])] : [0, 1, 3], part = figures(r, vary), of = (a, b) => () => (d > 0 ? [a, b] : [b, a]).map(x => { const p = part(); p[3] = x; return p; }), side = d > 0 ? 'right' : 'left', N = ['', 'one', 'two'][k], few = k < 2 ? 'Two more are too many.' : 'One more is too few.';
        const good = k < 2 ? [[1, 2], [2, 3], [3, 4]] : [[1, 3], [2, 4]], near = k < 2 ? [[1, 3], [2, 4], [1, 4], [2, 2], [3, 3]] : [[1, 2], [2, 3], [3, 4], [1, 4], [2, 2], [3, 3]], back = l => l.map(([a, b]) => [b, a]);
        return build(r, level, { rule: any ? ['apart', k] : ['step', d * k], n: 2, most: 4, vary, part, ins: r.shuffle((any ? good.concat(back(good)) : good).map(x => of(...x))).slice(0, 4), outs: r.shuffle(near.concat(any ? back(near) : back(good)).map(x => of(...x))).slice(0, 7), right: any ? `${cap(N)} more on one side. It doesn’t mind which.` : k > 1 ? 'Two more, please. One is not enough.' : d > 0 ? 'One more, please. But not two.' : 'One fewer, please. But not two.',
          why: any ? `One side always has exactly ${N} more. It doesn’t matter which side. ${few}` : `There ${k > 1 ? 'are' : 'is'} always exactly ${N} more on the ${side}. ${few}` });
      } },
    { id: 'sandwich', lv: [5, 6], say: 'The ends are alike and the middle is different. Three alike stay out.',
      draw(r, level) {
        const f = r.pick(ALL), part = figures(r, level === 5 ? [f, r.pick(ALL.filter(g => g !== f))] : ALL), set = (...l) => { const [x, y, z] = r.shuffle(vals(f)), by = { x, y, z }; return l.map(k => { const p = part(); p[f] = by[k]; return p; }); };
        return build(r, level, { rule: ['oddat', f, 'mid'], n: 3, weed: 'two', vary: ALL, part, ins: [() => set('x', 'y', 'x')], outs: r.shuffle([() => set('x', 'x', 'x'), () => set('x', 'y', 'y'), () => set('x', 'x', 'y'), () => set('x', 'y', 'z')]), right: 'Bread, cheese, bread.', why: `The ends have the same ${LOOK[f]}, the middle another one. Three alike stay out.` });
      } },
    { id: 'sign', lv: [4, 6], say: 'A rule about full ones says nothing about the others: only one mixture stays out.', law: { id: 'if' },
      draw(r, level) {
        const turned = r.chance(1 / 3), [f, g] = r.sample([0, 1], 2), v = r.pick(vals(f)), u = r.pick(vals(g)), part = figures(r, [0, 1]), not = (h, x) => r.pick(vals(h).filter(y => y !== x)), of = (a, b) => () => { const p = part(), q = part(); p[f] = a ? v : not(f, v); q[g] = b ? u : not(g, u); return [p, q]; }, late = () => { const p = part(), q = part(); p[f] = not(f, v); p[g] = not(g, u); q[f] = v; q[g] = not(g, u); return [p, q]; };      // late: the named one stands last, and nothing follows from it
        const rule = turned ? ['iff', 'first', f, v, 'last', g, u] : ['ifat', 'first', f, v, 'last', g, u], lazy = turned ? ['ifat', 'first', f, v, 'last', g, u] : ['at', 'last', g, u];
        const item = build(r, level, { rule, n: 2, weed: 'two', vary: [0, 1], part, ins: turned ? [of(1, 1), late, of(0, 0)] : [of(1, 1), late, of(0, 1), of(0, 0)], outs: turned ? [of(1, 0), of(0, 1)] : [of(1, 0)], right: turned ? `The rule speaks to ${THEM(f, v)}, and to all the others.` : `The rule only speaks to ${THEM(f, v)}.`, why: turned ? `After ${A(f, v)} there is always ${A(g, u)}, after anything else never.` : `After ${A(f, v)} there must be ${A(g, u)}. Otherwise, whatever you like.` });
        // the wrong door: "only with a circle" · in the turned puzzles, where the sign does run both ways: read one way only
        if (!item) return null; const without = item.data.news.map(c => +R.fits(lazy, c)); if (TR.same(without, item.answer)) return null;
        item.data.door = lazy; item.trap.answer = without; item.law = { turned, without }; return P.reason(item, without).end === 'breaks' ? item : null;
      } },
    { id: 'common', lv: [5, 6], say: 'How many things do the two have in common: exactly one, exactly two, none, or is any number but none enough?', set: r => ({ k: r.int(4) }),
      draw(r, level, { k }) {
        const part = figures(r, ALL), pair = n => () => { const p = part(), q = part(), s = r.sample(ALL, n); for (const f of ALL) if (s.includes(f)) q[f] = p[f]; else if (q[f] === p[f]) q[f] = r.pick(vals(f).filter(x => x !== p[f])); return [p, q]; }, each = n => [0, 1, 2].map(f => () => { for (let i = 0; i < 30; i++) { const c = pair(n)(); if ((c[0][f] === c[1][f]) === (n < 2)) return c; } return null; });      // each look once as the one that is alike, or as the one that isn't
        const o = [{ rule: ['common', 1], ins: each(1), outs: [pair(0), pair(2), pair(2)], right: 'One thing in common. That is enough to talk.', why: 'Exactly one thing is the same: shape, filling or size. Two are too many.' }, { rule: ['common', 2], ins: each(2), outs: [pair(1), pair(1), pair(3), pair(0)], right: 'Almost twins. One thing gives them away.', why: 'Exactly two things are the same, and one is different: the shape, the filling or the size.' },
          { rule: ['noshare'], ins: [pair(0)], outs: each(1).concat([pair(2)]), right: 'Opposites attract.', why: 'Nothing is the same: other shape, other filling, other size. One thing alike is already too much.' }, { rule: ['share'], ins: each(1).concat([pair(2)]), outs: [pair(0)], right: 'They have something to talk about.', why: 'At least one thing is the same: shape, filling or size. More than one is fine, too.' }][k];
        return build(r, level, Object.assign({ n: 2, vary: ALL, part }, o));
      } },
    { id: 'vote', lv: [3, 6], held: true, say: 'More than half of the figures have the look; it doesn’t matter where they stand.',      // cards of three, four and five figures from level 5 on: no fixed number and no “at least” fits
      draw(r, level) {
        const f = r.pick([0, 1, 1]), v = r.pick(vals(f)), ns = level < 5 ? [3, 4] : [3, 4, 5], late = level > 5, vary = level < 5 ? [f, r.pick(ALL.filter(g => g !== f))] : ALL, part = figures(r, vary), not = () => { const p = part(); if (p[f] === v) p[f] = r.pick(vals(f).filter(x => x !== v)); return p; }, is = () => { const p = part(); p[f] = v; return p; }, of = (a, b) => () => r.shuffle(Array.from({ length: a + b }, (_, i) => i < a ? is() : not()));
        return build(r, level, { rule: ['most', f, v], doors: [['two', f, v]], n: ns, vary, part, ins: late ? [of(2, 1), of(3, 2), of(4, 1)] : [of(2, 1), of(3, 1)], outs: [() => { const [x, y] = r.sample(vals(f).filter(z => z !== v), 2), l = [is(), is(), not(), not()]; l[2][f] = x; l[3][f] = y; return r.shuffle(l); }, of(2, late ? 3 : 2), of(1, 2)], yes: 4, no: 4, right: `${cap(THEM(f, v))} win the vote.`, why: `More than half of the figures are ${R.ARE(f, v)}. Half is not enough.` });
      } },

    /* ---------- from here on the player builds ---------- */
    { id: 'sheep', lv: [7, 8], say: 'Exactly one is different, wherever it stands.',
      draw(r, level) {
        const f = r.pick(ALL), vary = level === 7 ? [f, r.pick(ALL.filter(g => g !== f))] : ALL, part = figures(r, vary), set = (...l) => () => { const [x, y, z] = r.shuffle(vals(f)), by = { x, y, z }; return r.shuffle(l).map(k => { const p = part(); p[f] = by[k]; return p; }); };
        return build(r, level, { rule: ['odd', f], n: 4, vary, part, ins: [set('x', 'x', 'x', 'y')], outs: r.shuffle([set('x', 'x', 'x', 'x'), set('x', 'x', 'y', 'y'), set('x', 'x', 'y', 'z')]), right: 'One odd one out. Not none, and not two.', why: `Exactly one has another ${LOOK[f]}, wherever it stands. The other three are alike in that.` });
      } },
    { id: 'scales', lv: [7, 8], say: 'As many on the left as on the right, or always more on one side, however big they are.', set: r => ({ tip: r.pick([0, 1, -1]) }),
      draw(r, level, { tip }) {
        const vary = level === 7 ? [2, 3, r.pick([0, 1])] : [0, 1, 2, 3], part = figures(r, vary), of = (a, b) => () => [a, b].map(x => { const p = part(); p[3] = x; return p; }), k = r.shuffle([1, 2, 3, 4]), o = { n: 2, most: 4, vary, part };
        if (!tip) return build(r, level, Object.assign(o, { rule: ['same', 3], ins: [of(k[0], k[0]), of(k[1], k[1]), of(k[2], k[2])], outs: [of(k[0], k[1]), of(k[2], k[0]), of(k[1], k[2])], nail: () => { const p = part(); p[3] = k[3]; return p; }, right: 'The scales balance.', why: `The same number on both sides. ${others(3, vary)}` }));
        const on = (a, b) => tip > 0 ? of(a, b) : of(b, a), side = tip > 0 ? 'right' : 'left';
        return build(r, level, Object.assign(o, { rule: ['up', 3, tip], ins: r.shuffle([on(1, 2), on(2, 4), on(1, 4), on(3, 4), on(2, 3), on(1, 3)]), outs: r.shuffle([on(2, 2), on(3, 1), on(4, 3), on(4, 4), on(2, 1)]), nail: i => { const p = part(); p[3] = (i === 1) === (tip > 0) ? r.range(2, 4) : r.range(1, 3); return p; }, right: `The scales always tip to the ${side}.`, why: `Always more on the ${side}. One more is enough. ${others(3, vary)}` }));
      } },
    { id: 'puddle', lv: [7, 9], say: 'Rain stays where something bigger stands on both sides, even far away. Is there such a hole, a hill, or neither?', set: r => ({ d: r.pick([1, -1]), none: r.chance(0.5) }),
      draw(r, level, { d, none }) {
        const vary = level === 7 ? [2, r.pick([0, 1])] : ALL, part = figures(r, vary), of = (...v) => () => v.map(x => { const p = part(); p[2] = d > 0 ? x : 2 - x; return p; }), low = d > 0 ? 'smaller' : 'bigger', high = d > 0 ? 'bigger' : 'smaller';
        const holes = r.shuffle([of(2, 1, 1, 2), of(1, 0, 0, 2), of(2, 0, 1, 0), of(0, 2, 1, 2), of(1, 0, 2, 2)]), dry = r.shuffle([of(0, 0, 1, 2), of(2, 1, 0, 0), of(0, 2, 1, 0), of(0, 1, 2, 2), of(2, 2, 1, 1), of(1, 2, 2, 0)]);
        return build(r, level, { rule: [none ? 'flat' : 'valley', 2, d], n: 4, vary, part, lock: none ? [0, 3] : null, nail: none ? () => { const p = part(); p[2] = d > 0 ? 2 : 0; return p; } : null, ins: none ? dry : holes, outs: none ? holes : dry, right: none ? d > 0 ? 'No puddle anywhere. The rain runs off.' : 'No hill in the way. A clear view.' : d > 0 ? 'Here the rain makes a puddle.' : 'There is a hill with a view on both sides.',
          why: none ? `Nowhere does a ${low} one stand between two ${high} ones, not even far apart.` : `Somewhere a ${low} one stands between two ${high} ones, even if they are far apart.${d > 0 ? ' Rain would stay there.' : ''}` });
      } },
    { id: 'five', lv: [8, 10], say: 'The groups together always make the same number.',
      draw(r, level) {
        const n = level === 8 ? 2 : r.pick([2, 3]), k = n === 2 ? r.pick([4, 5, 6]) : r.pick([5, 6, 7]), part = figures(r, [0, 1, 3], n === 3 ? 3 : 4), card = () => { const c = Array.from({ length: n }, part); return c; }, deal = s => () => { for (let i = 0; i < 60; i++) { const c = card(); if (TR.sum(c.map(p => p[3])) === s) return c; } return null; };
        return build(r, level, { rule: ['sum', k], n, most: 4, vary: [0, 1, 3], part, ins: n === 3 && k === 6 ? [deal(k), () => { const c = card(); c.forEach(p => { p[3] = 2; }); return c; }] : [deal(k)], outs: [deal(k + r.pick([1, -1])), deal(k + 2), deal(k - 2), card], nail: () => { const p = part(); p[3] = r.range(Math.max(1, k - 4 * (n - 1)), Math.min(4, k - n + 1)); return p; }, right: `${cap(W.nums(k))} at every table.`, why: `Every card that is in has ${W.nums(k)} figures in all. How they are split doesn’t count.` });
      } },
    { id: 'cream', lv: [9, 10], say: 'One of the two, but not both, and not neither.',
      draw(r, level) {
        const f = r.pick([0, 0, 1]), [v, u] = two(r, f), n = 3, vary = level === 9 ? [f, r.pick(ALL.filter(g => g !== f))] : ALL, part = figures(r, vary), rest = vals(f).filter(x => x !== v && x !== u), of = (...l) => () => r.shuffle(l.slice(0, n).map(x => { const p = part(); p[f] = x === 'v' ? v : x === 'u' ? u : r.pick(rest); return p; }));
        return build(r, level, { rule: ['xor', f, v, f, u], n, weed: 'two', vary, part, ins: [of('v', '-', '-'), of('u', '-', '-'), of('v', 'v', '-'), of('u', 'u', '-')], outs: [of('v', 'u', '-'), of('-', '-', '-')], right: 'Cream or nuts, but never both.', why: `There is ${A(f, v)} or ${A(f, u)} on it, never both. A card with neither stays out, too.` });
      } },
    { id: 'opposites', lv: [7, 9], say: 'What do the two have in common: nothing, everything but one thing, only one certain look, or everything but that look?', set: r => ({ k: r.int(4), f: r.int(3) }),
      draw(r, level, { k, f }) {
        const part = figures(r, ALL), some = (n, g0) => () => { const p = part(), q = part(), s = g0 === undefined ? r.sample(ALL, n) : n === 1 ? [g0] : ALL.filter(g => g !== g0); for (const g of ALL) if (s.includes(g)) q[g] = p[g]; else if (q[g] === p[g]) q[g] = r.pick(vals(g).filter(x => x !== p[g])); return [p, q]; }, rest = ALL.filter(g => g !== f), both = `${LOOK[rest[0]]} and ${LOOK[rest[1]]}`;
        const three = n => r.shuffle(ALL).map(g => some(n, g)), o = { n: 2, vary: ALL, part };      // three(n): each look once as the one that is alike, or the one that isn't
        if (!k) return build(r, level, Object.assign(o, { rule: ['noshare'], ins: [some(0)], outs: three(1).concat([some(2)]), right: 'Opposites attract.', why: 'The two have nothing in common: other shape, other filling, other size. One thing alike is already too much.' }));
        if (k === 1) return build(r, level, Object.assign(o, { rule: ['common', 2], ins: three(2), outs: [some(1), some(1), some(3), some(0)], right: 'Almost twins. One thing gives them away.', why: 'Only one thing is different: shape, filling or size. The other two are the same.' }));
        if (k === 2) return build(r, level, Object.assign(o, { rule: ['only1', f], ins: [some(1, f)], outs: r.shuffle([some(2, rest[0]), some(2, rest[1])]).concat([some(0), some(1, rest[0]), some(1, rest[1]), some(3)]), right: `The ${LOOK[f]} is all they share.`, why: `They have the same ${LOOK[f]}, and nothing else: ${both} are different.` }));
        return build(r, level, Object.assign(o, { rule: ['but1', f], ins: [some(2, f)], outs: r.shuffle([some(1, rest[0]), some(1, rest[1])]).concat([some(3), some(2, rest[0]), some(2, rest[1]), some(0)]), right: `Only the ${LOOK[f]} gives them away.`, why: `Only the ${LOOK[f]} is different. ${cap(both)} are the same.` }));
      } },
    { id: 'partners', lv: [9, 11], say: 'Two of each: everybody has exactly one partner.',
      draw(r, level) {
        const f = r.pick(ALL), vary = level === 9 ? [f, r.pick(ALL.filter(g => g !== f))] : ALL, part = figures(r, vary), set = (...l) => () => { const [x, y, z] = r.shuffle(vals(f)), by = { x, y, z }; return l.map(k => { const p = part(); p[f] = by[k]; return p; }); };
        return build(r, level, { rule: ['twice', f], n: 4, vary, part, ins: r.shuffle([set('x', 'y', 'x', 'y'), set('x', 'y', 'y', 'x'), set('x', 'x', 'y', 'y')]), outs: [set('x', 'x', 'x', 'x')].concat(r.shuffle([set('x', 'x', 'x', 'y'), set('x', 'y', 'x', 'x'), set('x', 'x', 'y', 'z'), set('x', 'y', 'z', 'x'), set('x', 'y', 'z', 'y')])), right: 'Everybody has exactly one partner.', why: `Every ${LOOK[f]} is there exactly twice. Alone is too few, and four alike are no pairs.` });
      } },
    { id: 'corner', lv: [10, 12], say: 'What the single one is says how many stand on the other side: its corners count, or its size.', set: r => ({ k: r.int(2), by: r.pick([0, 1, -1]), shown: r.chance(0.5) }),
      draw(r, level, { k, by, shown }) {
        const part = figures(r, level === 10 ? [0, 2, 3] : [0, 1, 2, 3]), lone = k ? 1 : 0, [here, there] = k ? ['right', 'left'] : ['left', 'right'], num = by ? z => by > 0 ? z + 1 : 3 - z : z => W.corners[z], f = by ? 2 : 0;
        // the single one stands at place `lone`; z is what stands on the player's own card. In half of the puzzles a card inside shows how many belong to it, in the others it is met only on a card that stays out, and the rest has to be thought on
        const of = (z, n) => () => { const c = [part(), part()]; c[lone][f] = z; c[lone][3] = 1; c[1 - lone][3] = n; return c; }, [x, y, z] = r.shuffle(by ? ALL : [1, 2, 3]), bad = z => r.pick((by ? [1, 2, 3, 4] : [2, 3, 4]).filter(n => n !== num(z)));
        return build(r, level, { rule: by ? ['sized', k, by] : ['corner', k], n: 2, most: 4, vary: [0, 1, 2, 3], part: i => { const p = part(); if (i === lone) p[3] = 1; return p; }, ins: [of(x, num(x)), of(y, num(y))].concat(shown ? [of(z, num(z))] : []), outs: [of(x, bad(x)), of(y, bad(y)), of(z, bad(z))].concat(by ? [] : [of(0, r.range(1, 4))]), lock: [lone], nail: () => { const p = part(); p[f] = z; p[3] = 1; return p; },
          right: by > 0 ? 'The bigger the boss, the bigger the crowd.' : by ? 'Little ones never come alone.' : 'As many as it has corners.',
          why: by ? `Small on the ${here}: ${by > 0 ? 'one' : 'three'} on the ${there}. Medium: two. Big: ${by > 0 ? 'three' : 'one'}.` : `The ${here} one’s corners say how many stand on the ${there}: three for a triangle, four for a square or a diamond.` });
      } },
    { id: 'ladder', lv: [10, 12], say: 'From one to the next the same number of things changes: one, two or all three.', set: r => ({ n: r.range(1, 3) }),
      draw(r, level, { n }) {
        const part = figures(r, ALL), next = (p, k) => { const q = p.slice(); for (const f of r.sample(ALL, k)) q[f] = r.pick(vals(f).filter(x => x !== p[f])); return q; }, walk = (...k) => () => { const c = [part()]; for (const x of k) c.push(next(c[c.length - 1], x)); return c; };
        const outs = { 1: [[1, 2], [2, 1], [1, 0], [0, 1], [2, 2]], 2: [[2, 1], [1, 2], [2, 3], [3, 2], [1, 1]], 3: [[3, 2], [2, 3], [3, 2], [2, 3], [2, 2]] }[n];
        return build(r, 12, { rule: ['ladder', 3 - n], n: 3, vary: ALL, part, ins: [walk(n, n)], outs: r.shuffle(outs.map(l => walk(...l))), right: ['', 'One thing at a time.', 'Two things change, one stays.', 'Everything new, every time.'][n], why: ['', 'From one to the next only one thing changes: the shape, the filling or the size.', 'From one to the next exactly two things change. One stays: the shape, the filling or the size.', 'From one to the next everything changes: the shape, the filling and the size.'][n] });
      } },
    { id: 'orders', lv: [11, 12], say: 'What the first one is decides what all the others have to be.',
      draw(r, level) {
        const [f, g] = r.sample([0, 1], 2), v = r.pick(vals(f)), [a, b] = two(r, g), n = level === 11 ? 2 : 3, part = figures(r, [0, 1, 2]), of = (first, ...l) => () => { const c = Array.from({ length: n }, part); c[0][f] = first ? v : r.pick(vals(f).filter(x => x !== v)); for (let i = 1; i < n; i++) c[i][g] = l[Math.min(i, l.length) - 1]; return c; }, other = r.pick(vals(g).filter(x => x !== a && x !== b));
        return build(r, level, { rule: ['orders', f, v, g, a, b], n, vary: ALL, part, ins: [of(1, a), of(0, b), of(0, b)], outs: n === 2 ? [of(1, b), of(1, other), of(0, a), of(0, other)] : [of(1, a, other), of(1, b), of(0, b, other), of(0, a)].map(fn => () => { const c = fn(); return r.chance(0.5) ? [c[0], c[2], c[1]] : c; }), known: f, lock: [0], right: 'The first one gives the orders.', why: `${cap(R.tell(['orders', f, v, g, a, b], n))}. The first one decides.` });
      } },
    { id: 'beat', lv: [7, 9], held: true, spare: true, say: 'Two of them take turns, from the first to the last. All alike is no beat.',
      draw(r, level) {
        const f = r.pick(level === 7 ? [0, 1] : ALL), n = level < 9 ? 4 : 5, vary = level === 7 ? [f, r.pick(ALL.filter(g => g !== f))] : ALL, part = figures(r, vary), set = (...l) => () => { const [x, y, z] = r.shuffle(vals(f)), by = { x, y, z }; return l.map(k => { const p = part(); p[f] = by[k]; return p; }); };
        return build(r, level, { ...sizes(f), rule: ['alt', f], doors: [['kinds', f, 2]], n, vary, part, ins: [set(...'xyxyx'.slice(0, n))], outs: [set(...'xxxxx'.slice(0, n))].concat(r.shuffle(n < 5 ? ['xyyx', 'xxyy', 'xyxz', 'xyzy', 'xyxx'] : ['xyyxx', 'xyxyy', 'xyxyz', 'xyzyx', 'xyxxy', 'xyyxy']).map(l => set(...l))), right: 'The beat comes again.', why: `Two ${LOOK[f]}s take turns, from the first figure to the last. If all are alike, the card stays out.` });
      } },
    { id: 'fair', lv: [7, 12], held: true, say: 'As many of one kind as of the other; the rest doesn’t count.',
      draw(r, level) {
        const f = level === 10 ? 1 : r.pick([0, 1]), [v, u] = two(r, f), rest = vals(f).filter(x => x !== v && x !== u), part = figures(r, level === 10 ? [0, 1] : ALL), of = (...l) => () => r.shuffle(l).map(x => { const p = part(); p[f] = x === 'v' ? v : x === 'u' ? u : r.pick(rest); return p; });
        return build(r, level, { rule: ['tie', f, v, u], n: 4, vary: ALL, part, ins: [of('v', 'u', '-', '-'), of('v', 'v', 'u', 'u')], outs: [of('v', 'v', 'u', '-'), of('v', 'u', 'u', '-')].concat(r.shuffle([of('v', '-', '-', '-'), of('u', '-', '-', '-'), of('v', 'v', 'v', 'u'), of('u', 'u', 'u', 'v')])), nail: () => { const p = part(); p[f] = r.pick([v, u]); return p; }, right: 'A fair match: as many on each side.', why: `There are as many ${THEM(f, v)} as ${THEM(f, u)}. All the others don’t count.` });
      } },

    { id: 'sorts', lv: [3, 4], held: true, say: 'Count the kinds, not the figures: it is always the same number.',
      draw(r, level) {
        const f = r.pick([0, 0, 1, 2]), k = r.range(2, 3), vary = level < 4 ? [f, r.pick(ALL.filter(g => g !== f))] : ALL, part = figures(r, vary), set = (...l) => () => { const [x, y, z, w] = r.shuffle(vals(f)), by = { x, y, z, w: w === undefined ? z : w }; return r.shuffle(l).map(q => { const p = part(); p[f] = by[q]; return p; }); };
        const pairs = set('x', 'x', 'y', 'y'), lone = set('x', 'x', 'x', 'y'), three = set('x', 'x', 'y', 'z'), one = set('x', 'x', 'x', 'x'), four = f ? [] : [set('x', 'y', 'z', 'w')], N = R.K.kinds.tell(4, f, k).split(' ')[3];
        return build(r, level, { rule: ['kinds', f, k], doors: k < 3 ? r.shuffle([['odd', f], ['twice', f], ['notsame', f]]) : r.shuffle([['notdiff', f], ['notsame', f]]), n: 4, vary, part, ins: k < 3 ? [pairs, lone] : [three], outs: k < 3 ? [one, three].concat(four) : [pairs, lone].concat(four), right: `${cap(N)} kinds, no more and no less.`, why: `There are always exactly ${N} different ${LOOK[f]}s on a card. How many there are of each doesn’t count.` });
      } },

    /* Held back as well. Each asks for something no other idea asks for: who stands further left · who sits beside whom · what is left over (spare: Guess my rule practises even numbers) · whether two couples do the same · a circle without a start · how often it changes · a number that points. */
    { id: 'leads', lv: [3, 6], held: true, say: 'One of the two always stands further left. How far, and who is between them, doesn’t count.',
      draw(r, level) {
        const other = level > 4, f = other ? r.int(2) : 0, g = other ? 1 - f : 0, [v, u] = other ? [r.pick(vals(f)), r.pick(vals(g))] : two(r, 0), ns = level < 4 ? 3 : level < 6 ? 4 : [4, 5], part = figures(r, level === 3 ? [0, r.pick([1, 2])] : ALL), V = thing(f, v), U = thing(g, u);
        const stand = (pick, back) => () => { const n = r.pick([].concat(ns)), l = []; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) if (pick(i, j, n)) l.push([i, j]); const [i, j] = r.pick(l), at = back ? [j, i] : [i, j]; return Array.from({ length: n }, (_, k) => { for (;;) { const p = part(); if (k === at[0]) p[f] = v; if (k === at[1]) p[g] = u; if ((k === at[0] || p[f] !== v) && (k === at[1] || p[g] !== u)) return p; } }); };
        const far = (i, j) => j > i + 1, late = (i, j) => i > 0 && j === i + 1, early = (i, j, n) => j < n - 1, find = (c, h, x) => c.findIndex(p => p[h] === x), lone = (c, h, x) => c.filter(p => p[h] === x).length === 1;
        return build(r, level, { rule: ['left', f, v, g, u], doors: r.shuffle([['at', 'first', f, v], ['at', 'last', g, u]]), n: ns, vary: ALL, part, ok: c => lone(c, f, v) && lone(c, g, u) && find(c, f, v) !== find(c, g, u), ins: [stand(far), stand(late), stand(early)], outs: r.shuffle([stand(far, true), stand(late, true), stand(early, true)]), fool: true, right: `The ${V} goes first. Anybody may walk between them.`, why: `The ${V} always stands somewhere left of the ${U}. How far, and what stands between them, doesn’t count.` });
      } },
    { id: 'feud', lv: [3, 6], held: true, say: 'Two of one kind never stand side by side. Alone, or with somebody between them, they may be anywhere.',
      draw(r, level) {
        const f = r.pick(level < 5 ? [0, 1, 1] : [0, 1, 2]), v = r.pick(f === 2 ? [0, 2] : vals(f)), ns = level < 5 ? 4 : level < 6 ? [4, 5] : 5, part = figures(r, level < 5 ? [f, r.pick(ALL.filter(g => g !== f))] : ALL), calm = l => l.every((x, i) => !i || x > l[i - 1] + 1);
        const seat = (k, good) => () => { const n = r.pick([].concat(ns)), all = r.shuffle(Array.from({ length: 1 << n }, (_, m) => Array.from({ length: n }, (_, i) => i).filter(i => m >> i & 1)).filter(l => l.length === k && calm(l) === good)); return Array.from({ length: n }, (_, i) => { const p = part(); if (all[0].includes(i)) p[f] = v; else if (p[f] === v) p[f] = r.pick(vals(f).filter(x => x !== v)); return p; }); };
        const twin = () => { const c = seat(2, true)(), i = c.findIndex((p, j) => j && p[f] !== v && c[j - 1][f] !== v); if (i > 0) c[i][f] = c[i - 1][f]; return c; };      // others may well stand beside their like
        return build(r, level, { rule: ['feud', f, v], doors: r.shuffle([['noadj', f], ['exact', f, v, 1]]), n: ns, vary: ALL, part, ok: c => c.some(p => p[f] === v), ins: [twin, seat(2, true), seat(1, true)], outs: [seat(2, false), seat(2, false), seat(3, false)], yes: 4, fool: true, right: 'Somebody always has to sit between them.', why: `Two ${THEM(f, v)} never stand side by side. One alone may stand anywhere, and so may two with somebody between them.` });
      } },
    { id: 'couples', lv: [5, 6], held: true, say: 'Compare each couple first, then compare the two answers: do both couples do the same, or just one of them?',
      draw(r, level) {
        const f = r.pick([0, 0, 1, 1, 2]), d = r.pick([1, -1]), vary = level < 6 ? [f, r.pick(ALL.filter(g => g !== f))] : ALL, part = figures(r, vary), two = (a, b) => () => { const one = same => { const x = r.pick(vals(f)), y = same ? x : r.pick(vals(f).filter(v => v !== x)); return [x, y].map(v => { const p = part(); p[f] = v; return p; }); }; return one(a).concat(one(b)); };
        const like = [two(1, 1), two(0, 0), two(1, 1), two(0, 0)], mixed = [two(1, 0), two(0, 1), two(1, 0), two(0, 1)], o = { n: 4, two: true, vary, part, ins: d > 0 ? like : mixed, outs: r.shuffle(d > 0 ? mixed : like), yes: 4, no: 4, fool: true, rule: ['couples', f, d], doors: r.shuffle([['pair', 0, f], ['pair', 1, f]]) };
        return build(r, level, Object.assign(o, d > 0 ? { right: 'They do everything alike.', why: `Both couples do the same: both alike in ${LOOK[f]}, or both different. Where only one couple is alike, the card stays out.` } : { right: 'One of each. That is the plan.', why: `One couple is alike in ${LOOK[f]}, and the other isn’t. Which one it is doesn’t count. Both alike or both different: out.` }));
      } },
    { id: 'twos', lv: [5, 6], held: true, spare: true, say: 'They always make pairs: what counts is that nobody is left over, not how many there are.',
      draw(r, level) {
        const f = r.pick([0, 1, 1]), v = r.pick(vals(f)), ns = level < 6 ? 4 : [4, 5], part = figures(r, level < 6 ? [f, r.pick(ALL.filter(g => g !== f))] : ALL), of = k => () => { const n = k === 5 ? 5 : r.pick([].concat(ns)); return r.shuffle(Array.from({ length: n }, (_, i) => { const p = part(); if (i < k) p[f] = v; else if (p[f] === v) p[f] = r.pick(vals(f).filter(x => x !== v)); return p; })); };
        return build(r, level, { rule: ['twos', f, v], doors: r.shuffle([['exact', f, v, 2], ['two', f, v]]), n: ns, vary: ALL, part, ins: [of(2), of(4), of(0), of(2)], outs: [of(3), of(1), level < 6 ? of(3) : of(5), of(1)], right: 'Two by two, and nobody is left over.', why: `The ${THEM(f, v)} always make pairs: none, two or four of them. If one is left over, the card stays out.` });
      } },
    { id: 'wheel', lv: [7, 9], held: true, say: 'The order goes round: after the last one the first comes again, so any of them can start.',
      draw(r, level) {
        const f = r.int(2) + 1, d = r.pick([1, -1]), n = level < 8 ? 3 : 4, part = figures(r, level < 9 ? [f, r.pick(ALL.filter(g => g !== f))] : ALL), walk = (...s) => () => { let x = r.int(3); return [0, ...s].slice(0, n).map(k => { x = (x + k * d + 3) % 3; const p = part(); p[f] = x; return p; }); }, W3 = f === 1 ? ['empty', 'striped', 'full'] : ['small', 'medium', 'big'], [a, b, c] = d > 0 ? W3 : W3.slice().reverse();
        const from = x => () => Array.from({ length: n }, (_, i) => { const p = part(); p[f] = (x + i * d + 6) % 3; return p; });
        return build(r, level, { ...sizes(n > 3 ? f : 0), rule: ['wheel', f, d], doors: n === 3 ? [['up', f, d], ['diff', f]] : [['ends', f], ['noadj', f]], n, vary: ALL, part, ins: r.shuffle([from(0), from(1), from(2)]), outs: r.shuffle(n === 3 ? [walk(-1, -1), walk(1, 0), walk(0, 1), walk(1, -1)] : [walk(-1, -1, -1), walk(1, 1, 0), walk(1, 1, -1), walk(0, 1, 1), walk(1, -1, 1)]), right: 'Round and round: after the last comes the first.', why: `After ${a} comes ${b}, after ${b} comes ${c}, and after ${c} comes ${a} again. Where it starts doesn’t count.` });
      } },
    { id: 'turn', lv: [7, 9], held: true, say: 'On the way from left to right it changes exactly once. Where that is doesn’t count.',
      draw(r, level) {
        const f = r.pick(ALL), n = level < 9 ? 4 : 5, part = figures(r, level < 8 ? [f, r.pick(ALL.filter(g => g !== f))] : ALL), runs = (...l) => () => { const [x, y, z] = r.shuffle(vals(f)), by = { x, y, z }, c = []; l.forEach(([k, m]) => { for (let i = 0; i < m; i++) { const p = part(); p[f] = by[k]; c.push(p); } }); return c; }, cut = r.shuffle(Array.from({ length: n - 1 }, (_, i) => i + 1));
        const outs = n === 4 ? [[['x', 2], ['y', 1], ['x', 1]], [['x', 1], ['y', 2], ['x', 1]], [['x', 1], ['y', 1], ['x', 2]], [['x', 2], ['y', 1], ['z', 1]], [['x', 1], ['y', 1], ['z', 2]], [['x', 1], ['y', 2], ['z', 1]]] : [[['x', 3], ['y', 1], ['x', 1]], [['x', 1], ['y', 3], ['x', 1]], [['x', 1], ['y', 2], ['x', 2]], [['x', 2], ['y', 2], ['z', 1]], [['x', 1], ['y', 3], ['z', 1]], [['x', 2], ['y', 1], ['z', 2]]];
        return build(r, level, { ...sizes(f), rule: ['turn', f], doors: r.shuffle([['endsdiff', f], ['kinds', f, 2]]), n, vary: ALL, part, ins: cut.map(k => runs(['x', k], ['y', n - k])), outs: [runs(['x', n])].concat(f ? () => { const k = r.sample(Array.from({ length: n - 1 }, (_, i) => i + 1), 2).sort(), up = r.chance(0.5); return Array.from({ length: n }, (_, i) => { const p = part(), v = i < k[0] ? 0 : i < k[1] ? 1 : 2; p[f] = up ? v : 2 - v; return p; }); } : [], r.shuffle(outs).map(l => runs(...l))), right: 'It changes once, and then it stays.', why: `From left to right the ${LOOK[f]} changes exactly once. How many stand before and after that doesn’t count.` });
      } },
    { id: 'points', lv: [7, 9], held: true, say: 'A number can point: the first one says how many steps it is to the one that matters.',
      draw(r, level) {
        const f = r.pick([0, 1, 1]), v = r.pick(vals(f)), n = 4, look = figures(r, level < 9 ? [f, 3] : [0, 1, 3]), part = () => { const p = look(); p[2] = 2; return p; }, plain = p => { if (p[f] === v) p[f] = r.pick(vals(f).filter(x => x !== v)); return p; };
        const card = (k, ...at) => () => Array.from({ length: n }, (_, i) => { const p = i ? plain(part()) : part(); p[3] = i ? 1 : k; if (i && at.includes(i)) p[f] = v; return p; }), ks = [1, 2, 3], own = r.pick(ks), seen = level > 7 && r.chance(0.5) ? ks.filter(k => k !== own) : ks, others = k => ks.filter(x => x !== k);
        /* On the first card one more of them stands behind the place the number leads to, on the last card one before it: so it need not be the only one, the first one or the last one. */
        const ins = seen.map((k, i) => { const l = i < 1 ? ks.filter(x => x > k) : i === seen.length - 1 ? ks.filter(x => x < k) : []; return card(k, k, l.length ? r.pick(l) : k); }), outs = [card(own, ...others(own))].concat(seen.length < 3 ? [card(own)] : [], r.shuffle(seen).map(k => card(k, r.pick(others(k)))));
        return build(r, level, { rule: ['points', f, v], n, most: 3, vary: [0, 1, 3], part: i => { const p = part(); p[3] = i ? 1 : r.range(1, 3); return p; }, ins, outs, lock: [0], nail: () => { const p = plain(part()); p[3] = own; return p; }, right: 'Like a treasure map: so many steps, and there it is.', why: `The number on the left says how many steps to go, and there always stands ${A(f, v)}. The others don’t count.` });
      } }
  );

  /* What kind of rule it is, is drawn first (`set`), and it stays while boards are tried: drawn again with every try, the kinds that work more often would come more often. */
  for (const i of P.ideas) if (i.set) { const one = i.draw; i.draw = (r, level) => { const o = i.set(r, level); for (let k = 0; k < 40; k++) { const x = one(r, level, o); if (x) return x; } return null; }; }

  /* ---------- guided puzzles ---------- */
  P.controls = () => ({ level: 1, ask: 'Where do the two new ones go?', answer: [1, 0], trap: null,
    data: { rule: ['all', 1, 2], ins: [[[0, 2, 1, 1], [1, 2, 1, 1]], [[2, 2, 1, 1], [0, 2, 1, 1]], [[1, 2, 1, 1], [1, 2, 1, 1]]], outs: [[[0, 0, 1, 1], [1, 0, 1, 1]], [[2, 0, 1, 1], [2, 0, 1, 1]], [[0, 0, 1, 1], [0, 0, 1, 1]]], news: [[[3, 2, 1, 1], [2, 2, 1, 1]], [[3, 0, 1, 1], [1, 0, 1, 1]]], n: 2, most: 1, door: null, right: 'Full ones go in, empty ones stay out.', why: 'On every card that is in, both are full. On every card that stays out, both are empty.' },
    guide: [{ say: 'Inside the fence all are full. So is this one: tap In.', at: 'in' }, { say: 'This one is empty, like those outside. Tap Out.', at: 'out' }, { say: 'All cards have a side. Check them.', at: 'main' }] });
  /* The first card to build: shown once, before the first puzzle that is built, whatever its idea. */
  const first = (rule, ins, outs, lock, card, answer, right, why, guide) => () => ({ level: 7, ask: 'Build one that goes in. Then change one thing and it stays out.', answer, trap: null, data: { rule, ins, outs, n: card.length, most: 1, door: null, lock, card, right, why }, guide });
  const F = (s, f) => [s, f, 1, 1];
  P.script.first_build = first(['same', 0], [[F(0, 2), F(0, 0)], [F(1, 0), F(1, 0)], [F(2, 0), F(2, 2)]], [[F(0, 0), F(1, 0)], [F(2, 2), F(1, 2)], [F(1, 0), F(2, 2)]], 0, [F(3, 0), F(1, 0)], [[F(3, 0), F(3, 0)], [F(3, 0), F(0, 0)]],
    'Two of a kind go in.', 'Both have the same shape. With two different shapes the card stays out.',
    [{ say: 'Inside, both have the same shape. One is locked. Make the other a diamond, too.', at: 'shape3' }, { say: 'That is your card for inside. Tap Next.', at: 'main' }, { say: 'This is a copy. Change one thing so that it stays out: make it a circle.', at: 'shape0' }, { say: 'Two cards, one judgement. Check them.', at: 'main' }]);
  P.script.first_build.once = 'build';                                  // one guided puzzle for all ideas that are built: it should be shown once, not once per idea
  for (const i of P.ideas) if (i.lv[0] > 6) P.script['first_' + i.id] = P.script.first_build;
})();
