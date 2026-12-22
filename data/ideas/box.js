/* Sixteen ideas for claims about cards (place `box`). Every idea builds four options and knows for each of them, by its own test, whether it shows that the claim is wrong: exactly one does, or none.
   A property is [feature, value]: 0 shape, 1 fill, 2 size, 3 how many. Sizes are only small and big here, so that nobody has to argue about the middle. */
(function () {
  'use strict';
  const TR = globalThis.TR, P = TR.places.box, B = TR.boxWords, W = TR.worlds.figures, ALL = W.all.filter(c => c[2] !== 1 && c[3] < 4), { ORD, noun, one, a, are, is } = B, cap = s => s[0].toUpperCase() + s.slice(1);
  const has = (c, ps) => ps.every(([f, v]) => c[f] === v), card = c => ({ k: 'card', c }), most = l => l < 3 ? 1 : l < 6 ? 2 : 3;
  const VALS = [[0, 1, 2, 3], [0, 1, 2], [0, 2], [1, 2, 3]];
  /** A card that passes the test, unlike the others; `like`: as near as possible to this one. */
  function deal(r, level, used, test, like) {
    const list = ALL.filter(c => c[3] <= most(level) && test(c) && !used.some(u => TR.same(u, c))); if (!list.length) return null;
    const near = c => like ? [0, 1, 2, 3].filter(f => c[f] === like[f]).length : 0, top = Math.max(...list.map(near)), c = r.pick(like && level > 4 ? list.filter(x => near(x) >= top - 1) : list); used.push(c); return c;
  }
  const props = (r, fs) => fs.map(f => [f, r.pick(VALS[f])]);
  /** Puts it together. list: [option, sentence][], hit: index or -1. */
  function part(r, list, hit, o) {
    if (list.length !== 4 || list.some(x => !x[0])) return null; const q = P.put(r, list, hit), i = q.answer, t = o.trap === undefined ? null : o.trap === 'stand' ? 'stand' : q.at(o.trap);
    const d = Object.assign({ claim: o.claim }, o.note ? { note: o.note } : {}, o.table ? { table: o.table } : {}, { opts: q.opts, says: q.says, say: i === 'stand' ? o.stand[0] : o.sink[0], why: i === 'stand' ? o.stand[1] : cap(o.sink[1].replace('{n}', ORD[i])) }, o.missed ? { missed: o.missed } : {});
    const p = { ask: o.ask || 'Which card shows that this is wrong?', data: d, answer: i, d: o.d === undefined ? 0.5 : o.d };
    p.trap = { move: 'fits', answer: hit < 0 ? t === null || t === 'stand' ? q.at(0) : t : t === null ? 'stand' : t }; if (o.law) p.law = { without: o.law === 'stand' ? 'stand' : q.at(o.law.i), turned: !!o.law.turned }; return p;
  }
  /** "empty ones" as something on a card: "empty figures" */
  const figs = ps => noun(ps).replace(/ ones$/, ' figures');
  const NONE = 'No card here speaks against it.', add = i => P.ideas.push(i);
  /** Why a card has nothing to say about "All ps are q". */
  const beside = (c, ps) => { const f = ps.find(([k, v]) => c[k] !== v); return `${is(c, f, true)}. The claim is only about ${noun(ps)}.`; };

  /* A claim about all: only a card of that kind can speak, and one is enough. */
  function allOf(r, level, ps, q, stands, near, claim, empty) {
    const used = [], fits = c => has(c, ps) && has(c, [q]), hits = c => has(c, ps) && !has(c, [q]), S = deal(r, level, used, hits), list = [];
    if (!S) return null; if (!stands) list.push([card(S), '']); else used.length = 0;
    const out = []; if (near) for (const p of r.shuffle(ps)) out.push(c => !has(c, [p]) && has(c, ps.filter(x => x !== p)) && !has(c, [q])); else out.push(c => !has(c, ps) && !has(c, [q]), c => !has(c, ps) && has(c, [q]));
    if (!empty) out.push(fits); while (out.length < 4 - list.length) out.push(near && r.chance(0.5) ? c => !has(c, [ps[0]]) && has(c, ps.slice(1)) : c => !has(c, ps) && (r.chance(0.5) || !has(c, [q])));
    const crowd = near && q[0] !== 3 && !stands && r.chance(0.7) ? r.pick([1, 2, 3].filter(n => n !== S[3] && n <= most(level))) : 0;      // the others look alike, not the right one
    for (const t of out.slice(0, 4 - list.length)) { const c = deal(r, level, used, x => t(x) && !hits(x) && (!crowd || x[3] === crowd), crowd ? list[1] && list[1][0].c : S); if (!c) return null; list.push([card(c), has(c, ps) ? `${is(c, q)}, as the Voice says. That fits.` : beside(c, ps)]); }
    if (near && !stands) { const m = list.map(x => TR.sum(list.map(y => x === y ? 0 : x[0].c.filter((v, f) => v === y[0].c[f]).length))); if (m[0] >= Math.max(...m.slice(1)) && r.chance(0.7)) return null; }      // the right card must not be the one that all the others look like
    const some = list.some(x => has(x[0].c, ps)), own = ps.length === 1 ? `${is(S, ps[0])}, but ${is(S, q, true).toLowerCase()}` : `${S[3] > 1 ? 'They are ' + noun(ps) : 'It is ' + a(ps)}, but ${is(S, q, true).toLowerCase()}`;
    return part(r, list, stands ? -1 : 0, { claim, trap: stands ? 0 : 1, sink: [own + '.', `The {n} card: ${own[0].toLowerCase() + own.slice(1)}. One such card is enough.`],
      stand: some ? [NONE, `All ${noun(ps)} here ${are(q)}. The other cards say nothing about it.`] : [`There are no ${noun(ps)} here.`, `There are no ${noun(ps)} here at all. So no card can speak against the Voice.`] });
  }
  const again = f => { for (let i = 0; i < 25; i++) { const p = f(); if (p) return p; } return null; };
  const pair = r => { const [f, g] = r.pick([[0, 1], [0, 2], [1, 0], [1, 2], [2, 0], [2, 1], [0, 3], [1, 3], [2, 3]]); return props(r, [f, g]); };
  add({ id: 'all', lv: [1, 3], say: 'Only a card of the kind that is named can speak, and one is enough.', draw(r, level) { const [p, q] = pair(r); if (q[0] === 3 && level < 3) return null; return allOf(r, level, [p], q, r.chance(0.3), false, `All ${noun([p])} ${are(q)}!`); } });
  add({ id: 'both', lv: [4, 9], say: 'Three cards are nearly the kind that is named, only one really is.', draw(r, level) { const f = r.shuffle([0, 1, 2]), ps = props(r, f.slice(0, 2)), q = props(r, [f[2]])[0], st = r.chance(0.27); return again(() => allOf(r, level, ps, q, st, true, `All ${noun(ps)} ${are(q)}!`)); } });
  add({ id: 'nobody', lv: [6, 12], say: 'Where there is nobody of that kind, nothing can speak against it. It stands, but it is worth nothing.', draw(r, level) { const ps = props(r, [0, 1, 2]), q = [3, r.range(1, 3)], st = r.chance(0.42); return again(() => allOf(r, 6, ps, q, st, true, `All ${noun(ps)} ${are(q)}!`, true)); } });

  /* None: what was a good card for "all" is the bad one now. */
  add({ id: 'none', lv: [2, 5], say: '“None” falls with the very card that “all” needs.', draw(r, level) {
    const [p, q] = pair(r); if (q[0] === 3 && level < 3) return null; const used = [], stands = r.chance(0.22), T = [[1, 1], [1, 0], [0, 1], [0, 0]].map(([x, y]) => c => has(c, [p]) === !!x && has(c, [q]) === !!y); if (stands) T[0] = r.chance(0.5) ? T[1] : T[2];
    const cs = T.map(t => deal(r, level, used, t, used[0])); if (cs.some(c => !c)) return null; const S = cs[0], own = `${is(S, p)}, and ${is(S, q).toLowerCase()}`;
    return part(r, cs.map(c => [card(c), has(c, [p]) ? `${is(c, q, true)}. That is what the Voice says.` : beside(c, [p])]), stands ? -1 : 0, { claim: `None of the ${noun([p])} ${are(q)}!`, trap: 2, sink: [own + '.', `The {n} card: ${own[0].toLowerCase() + own.slice(1)}. One is enough against “none”.`], stand: [NONE, `The ${noun([p])} here ${are(q, true)}. The other cards say nothing about it.`] });
  } });

  /* Only: the little word turns the claim round. */
  add({ id: 'only', lv: [2, 6], say: '“Only” turns the claim round: now the small one that isn’t striped speaks.', draw(r, level) {
    const [p, q] = pair(r); if (q[0] === 3 && level < 3) return null; const used = [], stands = r.chance(0.3), T = [[0, 1], [1, 0], [1, 1], [0, 0]].map(([x, y]) => c => has(c, [p]) === !!x && has(c, [q]) === !!y); if (stands) T[0] = r.chance(0.5) ? T[1] : T[3];
    const cs = T.map(t => deal(r, level, used, t, used[0])); if (cs.some(c => !c)) return null; const S = cs[0], own = `${is(S, q)}, but ${is(S, p, true).toLowerCase()}`;
    return part(r, cs.map(c => [card(c), has(c, [q]) ? `${is(c, q)}, and ${is(c, p).toLowerCase()}. That fits.` : `${is(c, q, true)}. “Only” leaves room for that.`]), stands ? -1 : 0, { claim: `Only ${noun([p])} ${are(q)}!`, trap: 1, sink: [own + '.', `The {n} card: ${own[0].toLowerCase() + own.slice(1)}. “Only” forbids just that.`], stand: [NONE, `Every card that has to be checked here fits: whatever ${q[0] === 3 ? are(q).replace('come', 'comes') : are(q).replace('are', 'is').replace(/s$/, '').replace(/ (circle|square|triangle|diamond)$/, ' a $1')} is ${p[0] === 0 ? a([p]) : one([p]).replace(' one', '')}.`] });
  } });

  /* The number itself is still allowed. */
  add({ id: 'atleast', lv: [1, 3], say: '“No more than two” allows two.', draw(r) {
    const up = r.chance(0.5), stands = r.chance(0.33), n = 2, bad = up ? 3 : 1, good = up ? 1 : 3, counts = stands ? [n, n, good, r.pick([n, good])] : [bad, n, r.pick([n, good]), good], used = [], cs = counts.map(k => deal(r, 6, used, c => c[3] === k)); if (cs.some(c => !c)) return null;
    const num = ['', 'one figure', 'two figures', 'three figures'];
    return part(r, cs.map((c, i) => [card(c), c[3] === n ? `Exactly two. That is still allowed.` : `${cap(num[c[3]])}: that fits.`]), stands ? -1 : 0, { claim: up ? 'No card has more than two figures!' : 'Every card has at least two figures!', trap: stands ? 0 : 1, sink: [`${cap(num[bad])}: that is too ${up ? 'many' : 'few'}.`, `The {n} card has ${num[bad]}. Two would still be allowed.`], stand: ['Two is still allowed.', up ? 'No card here has three figures. Two is not more than two.' : 'No card here has only one figure. Two is at least two.'] });
  } });

  /* Two ways to be fine, or exactly one. */
  add({ id: 'or', lv: [4, 8], say: 'With two ways to be fine, only a card that has neither can speak.', draw(r, level) {
    const [p, q] = props(r, r.shuffle([0, 1, 2]).slice(0, 2)), never = level > 5 && r.chance(0.5), stands = r.chance(0.24), used = [], K = { neither: c => !has(c, [p]) && !has(c, [q]), one: c => has(c, [p]) !== has(c, [q]), both: c => has(c, [p, q]) };
    const bad = never ? r.pick(['neither', 'both']) : 'neither', kinds = never ? ['one', 'one', 'one'] : ['one', 'one', 'both']; kinds.unshift(stands ? 'one' : bad);
    const cs = kinds.map(k => deal(r, level, used, K[k], used[0])); if (cs.some(c => !c)) return null; const S = cs[0], x = figs([p]), y = figs([q]);
    const own = bad === 'both' ? `${is(S, p)}, and ${is(S, q).toLowerCase()}, too` : `${is(S, p, true)}, and ${is(S, q, true).toLowerCase()}`;
    return part(r, cs.map(c => [card(c), K.both(c) ? 'It has both. The Voice allows that.' : `${has(c, [p]) ? is(c, p) : is(c, q)}. That is enough.`]), stands ? -1 : 0, { claim: never ? `Every card shows ${x} or ${y}, but never both!` : `Every card shows ${x} or ${y}, or both!`, trap: 1, sink: [own + '.', `The {n} card: ${own[0].toLowerCase() + own.slice(1)}. ${bad === 'both' ? 'The Voice said: never both.' : 'One of the two was needed.'}`], stand: [NONE, never ? `Every card here has exactly one of the two: ${x} or ${y}.` : `Every card here has at least one of the two: ${x} or ${y}.`] });
  } });

  /* True, but for a silly reason. */
  add({ id: 'silly', lv: [3, 12], say: 'Some claims can’t be wrong, whatever lies there. They say nothing.', draw(r, level) {
    const [p, q] = props(r, r.shuffle([0, 1, 2]).slice(0, 2)), stands = r.chance(0.36), kind = r.int(3), used = [], S1 = a([p]), S2 = p[0] === 0 ? 'a ' + one([p]) : one([p]).replace(' one', ''); let claim, bad, why, own;
    const w = ([f, v]) => f === 0 ? a([[f, v]]) : one([[f, v]]).replace(' one', ''), other = r.pick(VALS[p[0]].filter(v => v !== p[1])), o = [p[0], other];
    if (kind === 0) { claim = stands ? `Every card is ${w(p)}, or it isn’t!` : `Every card is ${w(p)}, or it isn’t ${w(q)}!`; bad = c => !has(c, [p]) && has(c, [q]); why = `Every card in the world is ${w(p)} or isn’t. The Voice has said nothing.`; own = c => `${is(c, q)}, but ${is(c, p, true).toLowerCase()}`; }
    else if (kind === 1) { claim = stands ? `All ${noun([p, q])} are ${p[0] === 0 ? noun([p]) : w(p)}!` : `All ${noun([q])} are ${noun([p, q])}!`; bad = c => has(c, [q]) && !has(c, [p]); why = `Of course ${noun([p, q])} are ${p[0] === 0 ? noun([p]) : w(p)}. The Voice only says it twice.`; own = c => `${is(c, q)}, but ${is(c, p, true).toLowerCase()}`; }
    else { claim = stands ? `No card is both ${w(p)} and ${w(o)}!` : `No card is both ${w(p)} and ${w(q)}!`; bad = c => has(c, [p, q]); why = `Nothing can be both ${w(p)} and ${w(o)}. That is true, but it says nothing.`; own = c => `${is(c, p)}, and ${is(c, q).toLowerCase()}`; }
    const S = deal(r, level, used, bad); if (!S) return null; const cs = [S]; for (const t of [c => has(c, [q]), c => has(c, [p]), () => true]) { const c = deal(r, level, used, x => t(x) && (stands || !bad(x)), S); if (!c) return null; cs.push(c); }
    return part(r, cs.map(c => [card(c), stands ? 'No card in the world can speak against that.' : 'Hold it against the claim, word by word. It fits.']), stands ? -1 : 0, { claim, trap: stands ? 0 : 'stand', d: 0.55, sink: [own(S) + '.', `The {n} card: ${own(S)[0].toLowerCase() + own(S).slice(1)}. This claim can be wrong, and it is.`], stand: ['It can’t be wrong. It says nothing.', why] });
  } });

  /* Most: one card against it is not enough, unless it is close. */
  add({ id: 'most', lv: [5, 10], say: '“Most” falls only when the count tips over.', draw(r, level) {
    const [p, q] = props(r, r.shuffle([0, 1, 2]).slice(0, 2)), stands = r.chance(0.55), m = r.range(level > 7 ? 1 : 0, 2), k = stands ? m + 2 + (m < 2 && r.chance(0.3) ? 1 : 0) : m + 1, rest = Math.min(6 - k - m, r.range(1, 2)), used = [], fit = c => has(c, [p, q]), against = c => has(c, [p]) && !has(c, [q]);
    if (k + m < 2) return null; const pile = r.shuffle([].concat(Array(k).fill(fit), Array(m).fill(against), Array(Math.max(1, rest)).fill(c => !has(c, [p])))).map(t => deal(r, 2, used, t)); if (pile.some(c => !c)) return null;
    const cs = [against, c => !has(c, [p]) && !has(c, [q]), fit, c => !has(c, [p])].map((t, i) => deal(r, 5, used, c => t(c) && c[3] === 2, null)); if (cs.some(c => !c)) return null; const N = noun([p]);
    return part(r, cs.map(c => [card(c), fit(c) ? `Then ${k + 1} of ${k + m + 1} fit. That is still most.` : against(c) ? `Then ${k} of ${k + m + 1} fit. That is still most.` : beside(c, [p])]), stands ? -1 : 0, { claim: `Most ${N} on the table ${are(q)}!`, note: '“Most” means more than half of them.', table: { cards: pile, pile: true }, ask: 'One more card comes. Which one makes this wrong?', trap: stands ? 0 : 1, sink: [`Then only ${k} of ${k + m + 1} ${are(q)}.`, `With the {n} card only ${k} of ${k + m + 1} ${N} ${are(q)}. That is not more than half.`], stand: ['It stays more than half.', `Even with one more against it, ${k} of ${k + m + 1} ${are(q)}. That is still more than half.`], missed: 'One of these cards does tip it.' });
  } });

  /* Never two next to each other. */
  add({ id: 'next', lv: [3, 7], say: 'Look at the two neighbours of the gap, not at the card alone.', draw(r, level) {
    const f = level < 5 ? r.pick([0, 1]) : r.pick([0, 1, 2, 'same']), n = level < 5 ? 5 : 6, stands = r.chance(0.7), used = []; let v, row, pos, near;
    if (f === 'same') {
      row = []; while (row.length < n) { const x = r.int(4); if (x !== row[row.length - 1]) row.push(x); } pos = r.range(1, n - 2); near = [row[pos - 1], row[pos + 1]]; const free = [0, 1, 2, 3].filter(x => !near.includes(x)); if (near[0] === near[1] && r.chance(0.6)) return null;
      const cards = row.map((s, i) => i === pos ? null : deal(r, 2, used, c => c[0] === s)); if (cards.some((c, i) => !c && i !== pos)) return null; const like = cards[pos - 1][1], shapes = stands ? [free[0], free[1] === undefined ? free[0] : free[1], free[0], free[1] === undefined ? free[0] : free[1]] : [r.pick(near), free[0], r.pick(free), r.pick(free)];
      const cs = shapes.map((s, i) => deal(r, 2, used, c => c[0] === s && (i !== 1 || c[1] === like)) || deal(r, 5, used, c => c[0] === s)); if (cs.some(c => !c)) return null; const N = noun([[0, shapes[0]]]);
      return part(r, cs.map(c => [card(c), `No ${noun([[0, c[0]]]).replace(/s$/, '')} lies next to the gap. That is fine.`]), stands ? -1 : 0, { claim: 'The same shape never lies next to itself!', table: { cards }, ask: 'Which card in the gap makes this wrong?', trap: 1, sink: [`Then two ${N} lie side by side.`, `With the {n} card in the gap, two ${N} lie side by side.`], stand: ['Every one of them fits in there.', 'None of these four shapes lies next to the gap. So every card is fine there.'], missed: 'One of these cards does break it.' });
    }
    v = r.pick(VALS[f]); const p = [f, v]; row = []; while (row.length < n) row.push(row[row.length - 1] ? 0 : r.chance(0.5) ? 1 : 0); pos = r.range(1, n - 2); near = row[pos - 1] + row[pos + 1]; if ((near > 0) === stands || TR.sum(row) - row[pos] < (stands ? 2 : 1)) return null;
    const cards = row.map((x, i) => i === pos ? null : deal(r, 3, used, c => has(c, [p]) === !!x)); if (cards.some((c, i) => !c && i !== pos)) return null; const by = cards[pos - 1];
    const cs = [c => has(c, [p]), c => !has(c, [p]) && [0, 1, 2].some(g => g !== f && c[g] === by[g]), c => !has(c, [p]), c => !has(c, [p])].map(t => deal(r, 3, used, t)); if (cs.some(c => !c)) return null; const N = figs([p]);
    return part(r, cs.map(c => [card(c), has(c, [p]) ? `No other ${one([p])} lies next to the gap. That is fine.` : `${is(c, p, true)}. That is always fine there.`]), stands ? -1 : 0, { claim: `Cards with ${N} never lie side by side!`, table: { cards }, ask: 'Which card in the gap makes this wrong?', trap: stands ? 0 : 1, sink: ['Then two of them lie side by side.', `With the {n} card in the gap, two cards with ${N} lie side by side.`], stand: ['Every one of them fits in there.', `There are no ${N} on either side of the gap. So even another one is fine there.`], missed: 'One of these cards does break it.' });
  } });

  /* After it or before it: the same row, two directions. */
  add({ id: 'before', lv: [6, 12], say: '“After every full one” and “before every empty one” look at two different neighbours.', draw(r, level) {
    const kind = r.int(3), F = r.shuffle([0, 1, 2]), [x, y] = F, X = noun([[1, x]]), Y = noun([[1, y]]), xs = a([[1, x]]), ys = a([[1, y]]), n = level < 9 ? 5 : 6, stands = r.chance(0.27), used = [];
    const fine = (u, v) => kind === 0 ? !(u === x && v === y) : kind === 1 ? v !== y || u === x : u !== x || v === y, row = []; for (let i = 0; i < n; i++) { const c = [0, 1, 2].filter(v => i ? fine(row[i - 1], v) : kind !== 1 || v !== y); row.push(r.pick(c)); }
    const e = row[n - 1], ok = v => fine(e, v), inner = row.slice(0, -1); if (!(kind === 0 ? inner.includes(x) && row.includes(y) : row.some((v, i) => i && v === y && row[i - 1] === x))) return null;
    const bads = [0, 1, 2].filter(v => !ok(v)); if (stands !== !bads.length) return null; const good = [0, 1, 2].filter(ok), fills = stands ? [y, x, F[2], r.pick([x, y])] : [r.pick(bads), good[0], good[1] === undefined ? good[0] : good[1], r.pick(good)];
    const cards = row.map(v => deal(r, 4, used, c => c[1] === v)), cs = fills.map(v => deal(r, 4, used, c => c[1] === v)); if (cards.concat(cs).some(c => !c)) return null; const E = a([[1, e]]);
    const claim = [`Right after ${xs} there is never ${ys}!`, `Right before ${ys} there is always ${xs}!`, `Right after ${xs} there is always ${ys}!`][kind], S = a([[1, fills[0]]]);
    return part(r, cs.map(c => [card(c), kind === 1 && c[1] !== y ? `The claim speaks only about ${Y}. This isn’t one.` : kind !== 1 && e !== x ? `The last card isn’t ${xs}. So anything may follow.` : `After ${E}, that is fine.`]), stands ? -1 : 0, { claim, table: { cards, end: true }, ask: 'Which card at the end makes this wrong?', d: 0.6, trap: stands ? 0 : 'stand', sink: [`Then ${S} follows ${E}.`, `At the end, the {n} card follows ${E}. ${['The Voice said: never.', `The Voice said: only after ${xs}.`, `The Voice said: always ${ys}.`][kind]}`],
      stand: ['Every one of them may come next.', kind === 1 ? `The last card is ${xs}. After it, everything may come, also ${ys}.` : `The last card isn’t ${xs}. So the claim says nothing about the next one.`], missed: 'One of these cards does break it.' });
  } });

  /* "If" runs one way: from striped to small, not back. */
  add({ id: 'oneway', lv: [3, 9], law: { id: 'if' }, say: 'A rule from striped to small says nothing about the way back.', draw(r, level) {
    const [p, q] = props(r, r.shuffle([0, 1, 2]).slice(0, 2)), stands = r.chance(0.33), used = [], w = ([f, v]) => f === 0 ? a([[f, v]]) : one([[f, v]]).replace(' one', ''), T = [[0, 1], [1, 0], [1, 1], [0, 0]].map(([x, y]) => c => has(c, [p]) === !!x && has(c, [q]) === !!y);
    const cs = T.map(t => deal(r, level, used, t, used[0])); if (cs.some(c => !c)) return null; const [S] = cs;      // S: small, but not striped
    const cant = c => stands ? has(c, [q]) && !has(c, [p]) : has(c, [p]) && !has(c, [q]);
    return part(r, cs.map(c => [card(c), cant(c) ? 'By the rule, this card can’t be in the box.' : !has(c, [q]) ? `${is(c, q, true)}. The Voice speaks only about ${noun([q])}.` : 'That is what the Voice says. It fits.']), stands ? -1 : 0, { note: stands ? `The rule of the box: only ${noun([p])} ${are(q)}.` : `The rule of the box: all ${noun([p])} ${are(q)}.`, claim: `I see one that is ${w(q)}. So it is ${w(p)}, too!`, ask: 'Which card can be in the box and shows that this is wrong?', trap: stands ? 0 : 'stand', law: stands ? { i: 0, turned: true } : 'stand',
      sink: ['The rule allows it, and the Voice is wrong.', `The {n} card ${is(S, q, false, true)}, but ${is(S, p, true, true).replace(/^(is|are|come|comes)n’t/, m => m)}. The rule says nothing about that.`], stand: ['Here the way back is safe.', `Only ${noun([p])} ${are(q)}. So one that is ${w(q)} must be ${w(p)}.`], missed: 'One of these cards does show it, and the rule allows it.' });
  } });

  /* Two sides: which one can say no at all? */
  add({ id: 'facedown', lv: [5, 12], law: { id: 'if' }, say: 'Turn the card that could say no, not the one that could say yes.', draw(r, level) {
    const s = r.int(4), n = r.range(1, 4), not = level > 8 && r.chance(0.5), stands = r.chance(0.33), others = r.shuffle([0, 1, 2, 3].filter(x => x !== s)), nums = r.shuffle([1, 2, 3, 4].filter(x => x !== n)), N = W.names && ['circle', 'square', 'triangle', 'diamond'], fig = N[s];
    const good = not ? nums[0] : n, bad = not ? n : nums[0], byFig = !stands && level < 8 && r.chance(0.4), t = (up, back) => ({ k: 'turn', up, back }), F = x => ['f', x], M = x => ['n', x];
    // what is behind them: only the card that has to be turned hides something that sinks the claim
    const free = [t(F(others[0]), M(r.chance(0.5) ? n : nums[1])), t(F(others[1]), M(nums[2]))], fits = [t(M(good), F(r.pick([s, others[2]]))), t(M(not ? nums[1] : n), F(others[0]))], hit = byFig ? t(F(s), M(bad)) : t(M(bad), F(s));
    const list = (stands ? [fits[0], free[0], free[1], not ? fits[1] : t(F(others[2]), M(n))] : [hit, fits[0], free[0], not && !byFig ? fits[1] : free[1]]); if (new Set(list.map(o => o.up.join())).size < 4) return null;
    const say = o => o.up[0] === 'f' ? `It isn’t a ${fig}. Anything may be behind it.` : `Behind the ${o.up[1]} there may be anything, a ${fig} or not.`, i = stands ? 0 : 1;
    return part(r, list.map(o => [o, say(o)]), stands ? -1 : 0, { note: 'Every card has a figure on one side and a number on the other.', claim: not ? `Behind a ${fig} there is never a ${n}!` : `Behind every ${fig} there is a ${n}!`, ask: 'Which card must you turn to see if this is wrong?', d: byFig ? 0.4 : 0.6, trap: i, law: { i, turned: stands },
      sink: [byFig ? `Behind the ${fig} there is a ${bad}.` : `Behind the ${bad} there is a ${fig}.`, byFig ? `Only the ${fig} can say no: it needs ${not ? `anything but a ${n}` : `a ${n}`} behind it.` : `Behind the ${bad} there may be a ${fig}, and then the Voice is wrong. No other card can say no.`], stand: ['Whatever is behind them, it fits.', not ? `No ${fig} and no ${n} is on top. Whatever is behind these four, it can’t say no.` : `No ${fig} is on top, and no number but ${n}. Whatever is behind these four, it can’t say no.`], missed: 'One of these cards can say no.' });
  } });

  /* It takes two cards. */
  add({ id: 'pair', lv: [6, 11], say: 'A claim about “more” is about two cards at once.', draw(r) {
    const [f, up] = r.pick([[2, 'bigger'], [2, 'smaller'], [1, 'fuller']]), lo = x => up === 'smaller' ? -x[f] : x[f], used = [], stands = r.chance(0.33);      // never: more figures and also bigger
    const kind = { bad: (x, y) => x[3] > y[3] && lo(x) > lo(y), equal: (x, y) => x[3] === y[3] && lo(x) > lo(y), level: (x, y) => x[3] > y[3] && lo(x) === lo(y), good: (x, y) => x[3] > y[3] && lo(x) < lo(y) }, pick = k => { for (let i = 0; i < 60; i++) { const x = r.pick(ALL), y = r.pick(ALL); if (kind[k](x, y) && !used.some(u => TR.same(u, x) || TR.same(u, y))) { used.push(x, y); return r.shuffle([x, y]); } } return null; };
    const ks = stands ? ['equal', 'level', 'good', r.pick(['equal', 'level'])] : ['bad', 'equal', 'level', 'good'], cs = ks.map(pick); if (cs.some(c => !c)) return null; const T = { equal: 'Both cards have the same number. Neither one has more.', level: f === 2 ? 'Both are the same size. Neither one is ' + up + '.' : 'Both are filled the same. Neither one is fuller.', good: `The card with more isn’t the ${up} one. That fits.` };
    return part(r, cs.map((c, i) => [{ k: 'pair', c }, T[ks[i]] || '']), stands ? -1 : 0, { note: f === 1 ? 'Empty, striped, full: each is fuller than the one before.' : undefined, claim: `Of two cards, the one with more figures never has the ${up} ones!`, ask: 'Which two cards show that this is wrong?', trap: stands ? 0 : 1, d: 0.55, sink: [`More figures, and ${up}, too.`, `In the {n} pair, the card with more figures has the ${up} ones, too.`], stand: ['No pair here speaks against it.', `Where one card has more, its figures aren’t ${up}. The other pairs have no “more” or no “${up}”.`], missed: 'One of these pairs does show it.' });
  } });

  /* The average can be something that never happens. */
  add({ id: 'usual', lv: [7, 12], say: 'An average of three can come without a single three.', draw(r) {
    const t = r.pick([2, 3]), stands = r.chance(0.25), one = r.int(4), used = [], set = (avg, there) => { for (let i = 0; i < 300; i++) { const n = r.range(3, 5), c = Array.from({ length: n }, () => r.range(1, 4)); if ((TR.sum(c) === t * n) === avg && c.includes(t) === there && new Set(c).size > 1 && !used.includes(c.slice().sort().join()) && Math.abs(TR.sum(c) - t * n) < n) { used.push(c.slice().sort().join()); return { k: 'set', c: c.map(k => [one, 2, 2, k]) }; } } return null; };
    const ks = stands ? [[false, false], [true, true], [false, true], [false, false]] : [[true, false], [false, false], [true, true], [false, true]], cs = ks.map(k => set(...k)); if (cs.some(c => !c)) return null; const w = ['', '', 'two', 'three'][t];
    return part(r, cs.map((o, i) => { const s = TR.sum(o.c.map(c => c[3])), n = o.c.length; return [o, !ks[i][0] ? `${s} figures on ${n} cards: the average isn’t ${w}.` : `Here a card with ${w} is on the table.`]; }), stands ? -1 : 0, { claim: `On average, a card here has ${w} figures. So one of them has ${w}!`, ask: 'On which table is the start right and the end wrong?', trap: stands ? 0 : 1, d: 0.6, sink: [`The average is ${w}, and no card has ${w}.`, `On the {n} table the average is ${w}, but no card has ${w}. Some have more, some fewer.`], stand: ['On none of these tables is it wrong.', `Where the average is ${w}, a card with ${w} is there. On the other tables the start is already wrong.`], missed: 'On one of these tables it is wrong.' });
  } });

  /* "All" can be passed on, "most" can't. */
  add({ id: 'chain', lv: [9, 12], say: '“All” can be handed on, “most” can’t.', draw(r) {
    const s = r.int(4), z = r.pick([0, 2]), all = r.chance(0.3), stands = all || r.chance(0.08), N = noun([[0, s]]), Z = z ? 'big' : 'small', used = [];
    const share = (list, t) => { const n = list.filter(t).length; return list.length ? all ? n === list.length : n * 2 > list.length : false; }, look = c => { const x = c.filter(k => k[0] === s), f = c.filter(k => k[1] === 2); return [share(x, k => k[1] === 2), share(f, k => k[2] === z), share(x, k => k[2] === z), x.length > 1 && f.length > 1]; };
    const set = (a1, a2, end) => { for (let i = 0; i < 900; i++) { const n = r.range(5, 6), o = r.pick([0, 1, 2, 3].filter(x => x !== s)), c = Array.from({ length: n }, () => [r.chance(0.5) ? s : o, r.chance(0.6) ? 2 : 0, r.pick([0, 2]), 1]), l = look(c); if (l[3] && l[0] === a1 && l[1] === a2 && l[2] === end && !used.includes(JSON.stringify(c))) { used.push(JSON.stringify(c)); return { k: 'set', c }; } } return null; };
    const count = c => { const x = c.filter(k => k[0] === s), f = c.filter(k => k[1] === 2), n = (l, t) => `${l.filter(t).length} of ${l.length}`; return `The {n} table: ${n(x, k => k[1] === 2)} ${N} are full, ${n(f, k => k[2] === z)} full ones are ${Z}, but only ${n(x, k => k[2] === z)} ${N}.`; };
    const ks = stands ? [[false, true, false], [true, false, false], [true, true, true], r.chance(0.5) ? [false, false, false] : [false, true, false]] : [[true, true, false], [false, true, false], [true, false, false], [true, true, true]], cs = ks.map(k => set(...k)); if (cs.some(c => !c)) return null; const M = all ? 'all' : 'most';
    return part(r, cs.map((o, i) => [o, !ks[i][0] ? `Not ${all ? 'all' : 'most of the'} ${N} are full. The start is already wrong.` : !ks[i][1] ? `Not ${all ? 'all' : 'most of the'} full ones are ${Z}. The start is already wrong.` : `Here ${M} ${N} are ${Z}. The end is right, too.`]), stands ? -1 : 0, { note: all ? undefined : '“Most” means more than half of them.', claim: `${cap(M)} ${N} are full, and ${M} full ones are ${Z}. So ${M} ${N} are ${Z}!`, ask: 'On which table is the start right and the end wrong?', trap: stands ? 0 : 1, d: 0.7,
      sink: [`${cap(M)} full ones are ${Z}, but not ${M} ${N}.`, count(cs[0].c)], stand: all ? ['“All” can be handed on.', `Every one of the ${N} is full, and every full one is ${Z}. So it can’t go wrong.`] : ['On none of these tables is it wrong.', 'Where the start is right, the end is right, too. On the other tables the start is already wrong.'], missed: 'On one of these tables it is wrong.' });
  } });
})();
