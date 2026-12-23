/* Twenty-one ideas for claims about cards (place `box`). Every idea builds four options and knows for each of them, by its own test, whether it shows that the claim is wrong: exactly one does, or none.
   A property is [feature, value]: 0 shape, 1 fill, 2 size, 3 how many. Sizes are only small and big here, so that nobody has to argue about the middle.
   What every idea keeps to (tests/box.test.mjs looks at it):
     - Every form of a sentence stands in some puzzles and breaks in others, and “None of these” is right about one time in four (NONE). A sentence that can’t break has a twin of the same form that can.
     - A second honest reading gives the same answer: “or” with and without “both”, a row that ends with a card nothing comes after, cards or figures that are counted.
     - Something grows with the level inside every idea; it stands in the comment of the idea. */
(function () {
  'use strict';
  const TR = globalThis.TR, P = TR.places.box, B = TR.boxWords, W = TR.worlds.figures, { ORD, noun, one, a, are, is } = B, NONE = 0.26;
  const EVERY = W.all.filter(c => c[2] !== 1), ALL = EVERY.filter(c => c[3] < 4), SINGLE = ALL.filter(c => c[3] === 1), VALS = [[0, 1, 2, 3], [0, 1, 2], [0, 2], [1, 2, 3]];
  const cap = s => s[0].toUpperCase() + s.slice(1), low = s => s[0].toLowerCase() + s.slice(1), has = (c, ps) => ps.every(([f, v]) => c[f] === v), card = c => ({ k: 'card', c }), pairOf = c => ({ k: 'pair', c }), add = i => P.ideas.push(i);
  const figures = level => level < 3 ? 1 : level < 6 ? 2 : 3;      // so many figures are on a card at most
  const w = ([f, v]) => f === 0 ? a([[f, v]]) : one([[f, v]]).replace(' one', '');      // "a square", "full", "big"
  const NO = 'No card here speaks against it.';

  /** A card that passes the test, unlike the others; `like`: as near as possible to this one. `top`: figures on it at most. */
  function deal(r, level, used, test, like, top) {
    const list = ALL.filter(c => c[3] <= (top || figures(level)) && test(c) && !used.some(u => TR.same(u, c))); if (!list.length) return null;
    const near = c => like ? [0, 1, 2, 3].filter(f => c[f] === like[f]).length : 0, best = Math.max(...list.map(near)), c = r.pick(like && level > 4 ? list.filter(x => near(x) >= best - 1) : list); used.push(c); return c;
  }
  const deals = (r, level, tests, like, top) => { const used = [], cs = []; for (const t of tests) { const c = deal(r, level, used, t, like && cs[0], top); if (!c) return null; cs.push(c); } return cs; };
  /** The other options beside the right card. Every card draws its own number of figures, so that the number doesn't show which one is meant. */
  function others(r, level, tests, used) {
    const cs = []; for (const t of tests) { const n = r.range(1, figures(level)), c = deal(r, 1, used, x => t(x) && x[3] === n, null, 3); if (!c) return null; cs.push(c); } return cs;
  }
  const props = (r, fs) => fs.map(f => [f, r.pick(VALS[f])]), other = (r, [f, v]) => [f, r.pick(VALS[f].filter(x => x !== v))];
  /** Tries again with what was drawn before it (does the claim stand? which form?), so that a kind that is hard to build doesn't get rarer. */
  const again = f => { for (let i = 0; i < 80; i++) { const p = f(); if (p) return p; } return null; };
  /** Puts it together. list: [option, sentence][], hit: index or -1. o: claim, note, table, ask, trap (index or 'stand'), sink [say, why], stand [say, why], missed, law { without, turned }.
      The others are dealt close to the right card. So that it doesn't stand out as the one all others look like, most of those deals are thrown away: the ideas call this inside again(). */
  const alike = (x, y) => x.filter((v, f) => v === y[f]).length;
  function part(r, list, hit, o) {
    if (!list || list.length !== 4 || list.some(x => !x || !x[0])) return null; if (hit >= 0 && list.every(x => x[0].k === 'card')) { const m = list.map(x => TR.sum(list.map(y => x === y ? 0 : alike(x[0].c, y[0].c)))); if (m[hit] >= Math.max(...m.filter((_, i) => i !== hit)) && r.chance(0.75)) return null; } const q = P.put(r, list, hit), i = q.answer, at = t => t === undefined ? hit < 0 ? q.at(0) : 'stand' : t === 'stand' ? t : q.at(t), d = { claim: o.claim };
    if (o.note) d.note = o.note; if (o.table) d.table = o.table; Object.assign(d, { opts: q.opts, says: q.says, say: i === 'stand' ? o.stand[0] : o.sink[0], why: i === 'stand' ? o.stand[1] : cap(o.sink[1].replace('{n}', ORD[i])) }); if (o.missed) d.missed = o.missed; if (o.fine && i !== 'stand') d.fine = true;
    const p = { ask: o.ask || 'Which card shows that this is wrong?', data: d, answer: i, d: o.d === undefined ? 0.5 : o.d, trap: { move: 'fits', answer: at(o.trap) } }; if (o.law !== undefined) p.law = o.law && { without: at(o.law.without), turned: !!o.law.turned }; return p;
  }
  /** Why a card has nothing to say about "All ps are q". */
  const beside = (c, ps) => `${is(c, ps.find(([k, v]) => c[k] !== v), true)}. The claim is only about ${noun(ps)}.`;
  const but = (c, p, q, word, no) => `${is(c, p)}, ${word} ${low(is(c, q, no))}`, nth = s => `The {n} card: ${low(s)}`;

  /* ---------- all, both, none, only, nobody: what kind of card can speak? ---------- */
  /** All ps are q. near: the others are nearly of that kind. fit: so many cards are of that kind and fit. */
  function allOf(r, level, ps, q, stands, near, claim, fit) {
    const used = [], fits = c => has(c, ps) && has(c, [q]), hits = c => has(c, ps) && !has(c, [q]), S = deal(r, level, used, hits), list = []; if (!S) return null; if (!stands) list.push([card(S), '']); else used.length = 0;
    const out = near ? r.shuffle(ps).map(p => c => !has(c, [p]) && has(c, ps.filter(x => x !== p)) && !has(c, [q])) : [c => !has(c, ps) && !has(c, [q]), c => !has(c, ps) && has(c, [q])]; if (fit) out.splice(1, 0, fits);
    while (out.length < 4 - list.length) out.push(near && r.chance(0.5) ? c => !has(c, [ps[0]]) && has(c, ps.slice(1)) : c => !has(c, ps) && (r.chance(0.5) || !has(c, [q])));
    const crowd = near && q[0] !== 3 && !stands && r.chance(0.7) ? r.pick([1, 2, 3].filter(n => n !== S[3] && n <= figures(level))) : 0;      // the others look alike, not the right one
    for (const t of out.slice(0, 4 - list.length)) { const c = deal(r, level, used, x => t(x) && !hits(x) && (!crowd || x[3] === crowd), crowd ? list[1] && list[1][0].c : S); if (!c) return null; list.push([card(c), has(c, ps) ? `${is(c, q)}, as the Voice says. That fits.` : beside(c, ps)]); }
    const some = list.some(x => has(x[0].c, ps)), own = ps.length === 1 ? but(S, ps[0], q, 'but', true) : `${S[3] > 1 ? 'They are ' + noun(ps) : 'It is ' + a(ps)}, but ${low(is(S, q, true))}`;
    return part(r, list, stands ? -1 : 0, { claim, trap: stands ? 0 : 1, sink: [own + '.', nth(own) + '. One such card is enough.'], stand: some ? [NO, `All ${noun(ps)} here ${are(q)}. The other cards say nothing about it.`] : [`There are no ${noun(ps)} here.`, `There are no ${noun(ps)} here at all. So no card can speak against the Voice.`] });
  }
  /* Level 1: shape and fill, one figure on a card. Level 2: size, too. From level 3 on: how many as well. */
  const two = (r, level) => props(r, r.pick(level < 2 ? [[0, 1], [1, 0]] : [[0, 1], [0, 2], [1, 0], [1, 2], [2, 0], [2, 1]].concat(level > 2 ? [[0, 3], [1, 3], [2, 3]] : [])));
  add({ id: 'all', lv: [1, 2], say: 'Only a card of the kind that is named can speak, and one is enough.', draw(r, level) { const [p, q] = two(r, level), st = r.chance(NONE); return again(() => allOf(r, level, [p], q, st, false, `All ${noun([p])} ${are(q)}!`, 1)); } });
  /* More figures on a card from level 6 on; the near misses are nearer from level 5 on. */
  add({ id: 'both', lv: [4, 6], say: 'Three cards are nearly the kind that is named, only one really is.', draw(r, level) { const f = r.shuffle([0, 1, 2]), ps = props(r, f.slice(0, 2)), q = props(r, [f[2]])[0], st = r.chance(NONE); return again(() => allOf(r, level, ps, q, st, true, `All ${noun(ps)} ${are(q)}!`, 1)); } });
  /* A card of that kind that fits lies beside the right one: in seven of ten puzzles at level 6, always at level 8. So finding the kind isn't enough, the end of the sentence has to be read. */
  add({ id: 'nobody', lv: [6, 8], say: 'Where there is nobody of that kind, nothing can speak against it. It stands, but it is worth nothing.', draw(r, level) {
    const stands = r.chance(NONE), fit = r.chance(stands ? 0.3 : [0.7, 0.85, 1][level - 6]); return again(() => {
      const ps = props(r, [0, 1, 2]), n = r.range(1, 3), q = [3, n], N = noun(ps), used = [], S = deal(r, 6, used, c => has(c, ps) && c[3] !== n), k = r.pick([1, 2, 3].filter(x => x !== n && x !== S[3])), cs = stands ? [] : [S]; if (stands) used.length = 0;
      const miss = r.shuffle(ps); if (r.chance(0.6)) miss[1] = miss[0]; if (stands && r.chance(0.5)) miss[2] = miss[1];      // near misses: two of the three words. Two of them often miss the same word: then the right card isn't the one in the middle
      if (fit) cs.push([...ps.map(x => x[1]), n]); used.push(...cs.slice(1)); for (let i = 0; cs.length < 4; i++) { const p = miss[i % 3], c = deal(r, 6, used, x => !has(x, [p]) && has(x, ps.filter(y => y !== p)) && x[3] === (stands && i ? r.pick([k, S[3]]) : k)); if (!c) return null; cs.push(c); }
      const own = `${S[3] > 1 ? 'They are ' + N : 'It is ' + a(ps)}, but ${low(is(S, q, true))}`;
      return part(r, cs.map(c => [card(c), has(c, ps) ? `${is(c, q)}, as the Voice says. That fits.` : beside(c, ps)]), stands ? -1 : 0, { claim: `All ${N} ${are(q)}!`, trap: stands ? 0 : fit ? 2 : 1, sink: [own + '.', nth(own) + '. One such card is enough.'], stand: fit ? [NO, `All ${N} here ${are(q)}. The other cards say nothing about it.`] : [`There are no ${N} here.`, `There are no ${N} here at all. So no card can speak against the Voice.`] });
    }); } });

  /* None: what was a good card for "all" is the bad one now. */
  add({ id: 'none', lv: [2, 4], say: '“None” falls with the very card that “all” needs.', draw(r, level) { const stands = r.chance(NONE); return again(() => {
    const [p, q] = two(r, level), T = [[1, 1], [1, 0], [0, 1], [0, 0]].map(([x, y]) => c => has(c, [p]) === !!x && has(c, [q]) === !!y); if (stands) T[0] = r.chance(0.5) ? T[1] : T[2];
    const cs = deals(r, level, T, true); if (!cs) return null; const own = but(cs[0], p, q, 'and');
    return part(r, cs.map(c => [card(c), has(c, [p]) ? `${is(c, q, true)}. That is what the Voice says.` : beside(c, [p])]), stands ? -1 : 0, { claim: `None of the ${noun([p])} ${are(q)}!`, trap: 2, sink: [own + '.', nth(own) + '. One is enough against “none”.'], stand: [NO, `The ${noun([p])} here ${are(q, true)}. The other cards say nothing about it.`] });
  }); } });

  /* Only: the little word turns the claim round. How many there are comes in from level 4 on, near misses at level 5. */
  add({ id: 'only', lv: [3, 5], say: '“Only” turns the claim round: now the small one that isn’t striped speaks.', draw(r, level) { const stands = r.chance(NONE); return again(() => {
    const [p, q] = two(r, level - 1), T = [[0, 1], [1, 0], [1, 1], [0, 0]].map(([x, y]) => c => has(c, [p]) === !!x && has(c, [q]) === !!y); if (stands) T[0] = r.chance(0.5) ? T[1] : T[3];
    const cs = deals(r, level, T, true); if (!cs) return null; const own = but(cs[0], q, p, 'but', true);
    return part(r, cs.map(c => [card(c), has(c, [q]) ? `${but(c, q, p, 'and')}. That fits.` : `${is(c, q, true)}. “Only” leaves room for that.`]), stands ? -1 : 0, { claim: `Only ${noun([p])} ${are(q)}!`, trap: 1, sink: [own + '.', nth(own) + '. “Only” forbids just that.'], stand: [NO, `Every card here that ${q[0] === 3 ? are(q).replace('come', 'comes') : 'is ' + w(q)} is ${w(p)}, too. The others don’t matter.`] });
  }); } });

  /* The number itself is still allowed. Two at levels 1 and 2, two or three at level 3. */
  add({ id: 'atleast', lv: [1, 3], say: '“No more than two” allows two.', draw(r, level) { const n = level < 3 ? 2 : r.pick([2, 3]), up = r.chance(0.5), stands = r.chance(NONE); return again(() => {
    const max = n + 1, lo = r.range(1, n - 1), good = up ? lo : max, bad = up ? max : lo, counts = stands ? [n, n, good, r.pick([n, good])] : [bad, n, r.pick([n, good]), good], used = [], num = ['', 'one figure', 'two figures', 'three figures', 'four figures'], N = num[n].split(' ')[0];
    const cs = counts.map(k => { const c = r.pick(EVERY.filter(c => c[3] === k && !used.some(u => TR.same(u, c)))); used.push(c); return c; });
    return part(r, cs.map(c => [card(c), c[3] === n ? `Exactly ${N}. That is still allowed.` : `${cap(num[c[3]])}: that fits.`]), stands ? -1 : 0, { claim: up ? `No card has more than ${N} figures!` : `Every card has at least ${N} figures!`, trap: stands ? 0 : 1, sink: [`${cap(num[bad])}: that is too ${up ? 'many' : 'few'}.`, `The {n} card has ${num[bad]}. ${cap(N)} would still be allowed.`], stand: [`${cap(N)} is still allowed.`, `No card here has ${up ? 'more' : 'fewer'} than ${N}. ${cap(N)} is ${up ? 'not more than' : 'at least'} ${N}.`] });
  }); } });

  /* Two ways to be fine; from level 6 on also exactly one. */
  add({ id: 'or', lv: [4, 7], say: 'With two ways to be fine, only a card that has neither can speak.', draw(r, level) { const never = level > 5 && r.chance(0.5), stands = r.chance(NONE); return again(() => {
    const [p, q] = props(r, r.shuffle([0, 1, 2]).slice(0, 2)), K = { neither: c => !has(c, [p]) && !has(c, [q]), one: c => has(c, [p]) !== has(c, [q]), both: c => has(c, [p, q]) }, figs = p => noun([p]).replace(/ ones$/, ' figures');
    const bad = never ? r.pick(['neither', 'both']) : 'neither', kinds = never ? ['one', 'one', 'one'] : ['one', 'one', 'both'], cs = deals(r, level, [stands ? 'one' : bad].concat(kinds).map(k => K[k]), true); if (!cs) return null; const S = cs[0], x = figs(p), y = figs(q);
    const own = bad === 'both' ? `${but(S, p, q, 'and')}, too` : `${is(S, p, true)}, and ${low(is(S, q, true))}`;
    return part(r, cs.map(c => [card(c), K.both(c) ? 'It has both. The Voice allows that.' : `${has(c, [p]) ? is(c, p) : is(c, q)}. That is enough.`]), stands ? -1 : 0, { claim: never ? `Every card shows ${x} or ${y}, but never both!` : `Every card shows ${x} or ${y}, or both!`, trap: 1, sink: [own + '.', nth(own) + `. ${bad === 'both' ? 'The Voice said: never both.' : 'One of the two was needed.'}`], stand: [NO, never ? `Every card here has exactly one of the two: ${x} or ${y}.` : `Every card here has at least one of the two: ${x} or ${y}.`] });
  }); } });

  /* True, but for a silly reason: the same word twice. Its twins have two different words and can break; the words are drawn so that every pattern of them does both. Levels 4 and 5: two of the three forms. */
  add({ id: 'silly', lv: [4, 7], say: 'Some claims can’t be wrong, whatever lies there. They say nothing.', draw(r, level) {
    const form = r.int(level < 6 ? 2 : 3), empty = r.chance(0.19), adj = empty || r.chance(0.6), stands = empty || r.chance(form > 1 ? 0.1 : adj ? 0.03 : 0.22), [p, q, z] = props(r, form > 1 ? r.shuffle([0, 1, 2]) : adj ? r.shuffle([1, 2]).concat(0) : r.pick([[0, 1, 2], [0, 2, 1], [1, 0, 2], [2, 0, 1]])), o = other(r, p), ANY = 'No card in the world can speak against that.'; let claim, bad, T, says, own, end, why, hold;
    if (form === 0) {      // no card that is p and not q: with "one of the two, not both" it would break
      claim = `Every card is ${w(p)}, or it isn’t ${w(empty ? p : q)}!`; bad = c => !has(c, [p]) && has(c, [q]); const both = c => has(c, [p, q]), none = c => !has(c, [p]) && !has(c, [q]); T = [both, none, r.pick([both, none])]; says = c => `${has(c, [p]) ? is(c, p) : is(c, q, true)}. That is enough.`; own = S => but(S, q, p, 'but', true); end = 'One of the two was needed.';
      why = `Every card in the world is ${w(p)} or isn’t. The Voice has said nothing.`; hold = `Every card here is ${w(p)}, or it isn’t ${w(q)}. One of the two is enough.`;
    } else if (form === 1) {
      claim = `No card is both ${w(p)} and ${w(empty ? o : q)}!`; bad = c => has(c, [p, q]); T = [c => has(c, [p]), c => has(c, [q]), c => !has(c, [p])]; says = c => `${is(c, has(c, [p]) ? q : p, true)}. So it isn’t both.`; own = S => but(S, p, q, 'and'); end = 'That is both.';
      why = `Nothing can be both ${w(p)} and ${w(o)}. That is true, but it says nothing.`; hold = `No card here is both ${w(p)} and ${w(q)}. Each has only one of the two, or none.`;
    } else {
      const e = empty ? r.pick([p, q]) : z, N = noun([p, q]); claim = `All ${N} ${are(e)}!`; bad = c => has(c, [p, q]) && !has(c, [z]); T = [c => has(c, [p, q]) && has(c, [z]), c => !has(c, [p]) && has(c, [q]), c => has(c, [p]) && !has(c, [q])]; says = c => has(c, [p, q]) ? `${is(c, z)}, as the Voice says. That fits.` : beside(c, [p, q]); own = S => `${S[3] > 1 ? 'They are ' + N : 'It is ' + a([p, q])}, but ${low(is(S, z, true))}`; end = 'One such card is enough.';
      why = `Of course ${N} ${are(e)}. The Voice only says it twice.`; hold = `All ${N} here ${are(z)}. The other cards say nothing about it.`;
    }
    return again(() => {
      const used = [], S = deal(r, level, used, bad); if (!S) return null; const cs = [S]; if (stands) { used.length = 0; cs.length = 0; }
      for (const t of stands ? [empty ? bad : T[0]].concat(T) : T) { const c = deal(r, level, used, x => t(x) && (empty || !bad(x)), S); if (!c) return null; cs.push(c); }
      return part(r, cs.map(c => [card(c), empty ? ANY : says(c)]), stands ? -1 : 0, { claim, trap: stands ? 0 : 'stand', d: 0.55, sink: [own(S) + '.', nth(own(S)) + `. ${end}`], stand: empty ? ['It can’t be wrong. It says nothing.', why] : [NO, hold] });
    });
  } });

  /* ---------- rows: neighbours ---------- */
  /* Level 3: two kinds that keep apart. Both are among the four, so it takes the neighbours to see which one may not come. From level 4 on also shapes that never meet themselves, from level 5 on six places.
     (One kind that never lies beside itself was a yes or no: only the card of that kind could be right.) */
  add({ id: 'next', lv: [3, 6], say: 'Look at the two neighbours of the gap, not at the card alone.', draw(r, level) {
    const n = level < 5 ? 5 : 6, form = level < 4 ? 1 : 1 + r.int(2), stands = r.chance(NONE); return again(() => {
    const pos = r.range(1, n - 2), f = form === 2 ? 0 : r.int(2), V = VALS[f], [x, y] = r.shuffle(V), clash = (u, v) => form === 1 ? u === x && v === y || u === y && v === x : u === v;
    const row = []; while (row.length < n) { const last = row[row.length - 1]; row.push(row.length === pos ? null : r.pick(V.filter(v => last === undefined || last === null || !clash(last, v)))); } const near = [row[pos - 1], row[pos + 1]], bad = V.filter(v => near.some(u => clash(u, v))), ok = V.filter(v => !bad.includes(v)), z = V.filter(v => v !== x && v !== y), count = v => row.filter(u => u === v).length;
    let vals; if (form === 1) { if (!count(x) || !count(y) || bad.length > 1 || !stands && !bad.length) return null; const mine = bad.length ? bad[0] === x ? y : x : null; if (!stands) vals = [bad[0], mine, r.pick(z), r.pick([mine, ...z])]; else if (mine !== null) vals = [mine, mine, r.pick(z), r.pick(z)]; else vals = [x, y, r.pick(z), r.pick(z)]; }
    else { if (near[0] === near[1] && r.chance(0.6)) return null; vals = stands ? [ok[0], ok[1 % ok.length], ok[0], ok[1 % ok.length]] : [r.pick(near), ok[0], r.pick(ok), r.pick(ok)]; }
    const used = [], top = level < 5 ? 1 : 2, cards = row.map(v => v === null ? null : deal(r, level, used, c => c[f] === v, null, top)); if (cards.some((c, i) => !c && i !== pos)) return null; const by = cards[pos - 1], cs = vals.map((v, i) => deal(r, level, used, c => c[f] === v && (i !== 1 || form === 1 || [0, 1, 2].some(g => g !== f && c[g] === by[g])), null, top) || deal(r, level, used, c => c[f] === v, null, 2)); if (cs.some(c => !c)) return null;
    const X = [f, x], Y = [f, y], S = [f, vals[0]], foe = v => [f, v === x ? y : x], said = c => form === 2 ? `No ${one([[0, c[0]]])} lies next to the gap. That is fine.` : c[f] === x || c[f] === y ? `${is(c, [f, c[f]])}, and next to the gap there is no ${one([foe(c[f])])}.` : `${is(c, [f, c[f]])}. The Voice speaks only about ${noun([X])} and ${noun([Y])}.`;
    const why = form === 2 ? 'None of these four shapes lies next to the gap. So every card is fine there.' : vals[0] === vals[1] ? `Next to the gap lies ${a([S])}, but none of the four is ${a([foe(vals[0])])}.` : `Next to the gap there is no ${one([X])} and no ${one([Y])}. So every card fits in.`;
    return part(r, cs.map(c => [card(c), said(c)]), stands ? -1 : 0, { claim: form === 1 ? `${cap(a([X]))} never lies next to ${a([Y])}!` : 'The same shape never lies next to itself!', table: { cards }, ask: 'Which card in the gap makes this wrong?', trap: stands ? 0 : 1,
      sink: form === 1 ? [`Then ${a([S])} lies next to ${a([foe(vals[0])])}.`, `With the {n} card in the gap, ${a([S])} lies next to ${a([foe(vals[0])])}.`] : [`Then two ${noun([S])} lie side by side.`, `With the {n} card in the gap, two ${noun([S])} lie side by side.`], stand: ['Every one of them fits in there.', why], missed: 'One of these cards does break it.' });
    });
  } });

  /* ---------- "if" runs one way ---------- */
  /* The rule says something about all others, too: so cards that look like the right one can't be in the box, one of them at levels 5 and 6, two from level 7 on. Without the rule nobody can tell them apart.
     The Voice goes the way back (it may fail) or the safe way (it can't). */
  add({ id: 'oneway', lv: [5, 8], law: { id: 'if' }, say: 'A rule from striped to small says nothing about the way back.', draw(r, level) {
    const two = level > 6, safe = r.chance(0.19), gone = !safe && r.chance(0.09); return again(() => {
    const [p, q, z] = props(r, r.shuffle([0, 1, 2])), used = [], P1 = [p], Q1 = [q];
    const allowed = c => has(c, P1) ? has(c, Q1) : has(c, [z]);
    const rest = two && z[0] === 2 && safe && r.chance(0.5) ? [2, 2 - z[1]] : null, [from, to] = rest ? [rest, p] : safe ? [p, q] : [q, p];      // the Voice: one that is `from`, so it is `to`
    const like = c => has(c, [from]) && !has(c, [to]), no = c => like(c) && !allowed(c), T = (safe || gone ? [] : [c => like(c) && allowed(c)]).concat(two ? [no, no] : [no]);
    T.push(c => has(c, [from, to]) && allowed(c)); while (T.length < 4) T.push(c => !has(c, [from]) && allowed(c)); const cs = []; for (const t of T) { const c = deal(r, level, used, t, cs[0]); if (!c) return null; cs.push(c); } const S = cs[0], stands = safe || gone, N = noun(P1); if (!stands) { const m = cs.map(x => TR.sum(cs.map(y => x === y ? 0 : alike(x, y)))); if (m.slice(1).every(v => m[0] >= v) && r.chance(0.6)) return null; }
    const said = c => !allowed(c) ? 'By the rule, this card can’t be in the box.' : !has(c, [from]) ? `${is(c, from, true)}. The Voice speaks only about ${noun([from])}.` : 'That is what the Voice says. It fits.', own = but(S, from, to, 'but', true);
    return part(r, cs.map(c => [card(c), said(c)]), stands ? -1 : 0, { note: `The rule of the box: all ${N} ${are(q)}, all others ${are(z)}.`, claim: `I see one that is ${w(from)}. So it is ${w(to)}, too!`, ask: 'Which card can be in the box and shows that this is wrong?', trap: stands ? 0 : 1, law: gone || rest ? null : safe ? { without: 0, turned: true } : { without: 'stand' },
      sink: ['The rule allows it, and the Voice is wrong.', nth(own) + '. The rule allows that.'], stand: gone ? ['No card here shows it.', 'The Voice may be wrong. But no card here that the rule allows shows it.'] : ['Here the Voice is right.', rest ? `All others ${are(z)}. So one that is ${w(rest)} must be ${w(p)}.` : `The rule itself says it: all ${N} ${are(q)}.`], missed: 'One of these cards does show it, and the rule allows it.' });
    });
  } });

  /* Two sides: which one can say no at all? From level 8 on also "never", which runs both ways. In a third of the puzzles the turned card shows that the Voice was right: one had to look all the same. */
  add({ id: 'facedown', lv: [6, 9], law: { id: 'if' }, say: 'Turn the card that could say no, not the one that could say yes.', draw(r, level) { const never = level > 7 && r.chance(0.5), stands = r.chance(NONE), byFig = !stands && r.chance(0.2), fine = !stands && r.chance(1 / 3); return again(() => {
    const s = r.int(4), n = r.range(1, 4), O = r.shuffle([0, 1, 2, 3].filter(x => x !== s)), M = r.shuffle([1, 2, 3, 4].filter(x => x !== n)), fig = one([[0, s]]), t = (up, back) => ({ k: 'turn', up, back }), F = x => ['f', x], D = x => ['n', x], any = () => D(r.range(1, 4));
    const bad = never ? n : M[0], good = never ? M[0] : n, hit = byFig ? t(F(s), D(fine ? good : bad)) : t(D(bad), F(fine ? O[2] : s));      // the one that has to be turned
    const free = never ? [t(D(M[1]), F(r.pick([s, O[1]]))), t(F(O[0]), any()), byFig || stands ? t(D(M[2]), F(r.pick([s, O[2]]))) : t(F(O[1]), any()), t(F(O[1]), any())] : [t(D(n), F(r.pick([s, O[2]]))), t(F(O[0]), any()), t(F(O[1]), any()), t(F(O[2]), any())], list = stands ? free : [hit].concat(free.slice(0, 3)); if (new Set(list.map(o => o.up.join())).size < 4) return null;
    const say = o => o.up[0] === 'f' ? `It isn’t ${a([[0, s]])}. Anything may be behind it.` : `Behind the ${o.up[1]} there may be anything, ${a([[0, s]])} or not.`, i = stands ? 0 : 1, shown = byFig ? `Behind the ${fig} there is a ${hit && hit.back[1]}.` : `Behind the ${bad} there is a ${one([[0, fine ? O[2] : s]])}.`;
    return part(r, list.map(o => [o, say(o)]), stands ? -1 : 0, { note: 'Every card has a figure on one side and a number on the other.', claim: never ? `Behind a ${fig} there is never a ${n}!` : `Behind every ${fig} there is a ${n}!`, ask: 'Which card must you turn to see if this is wrong?', d: byFig ? 0.4 : 0.6, trap: i, law: { without: i, turned: never }, fine,
      sink: [shown + (fine ? ' This time the Voice is right.' : ''), byFig ? `Only the ${fig} can say no: it needs ${never ? `anything but a ${n}` : `a ${n}`} behind it.` : `Behind the ${bad} there may be a ${fig}, and then the Voice is wrong. No other card can say no.`], stand: ['Whatever is behind them, it fits.', never ? `No ${fig} and no ${n} is on top. Whatever is behind these four, it can’t say no.` : `No ${fig} is on top, and no number but ${n}. Whatever is behind these four, it can’t say no.`], missed: 'One of these cards can say no.' });
  }); } });

  /* ---------- it takes two cards ---------- */
  /* Level 7: "never". From level 8 on also "always". */
  add({ id: 'pair', lv: [7, 9], say: 'A claim about “more” is about two cards at once.', draw(r, level) { const stands = r.chance(NONE), always = level > 7 && r.chance(0.5); return again(() => {
    const [f, up] = r.pick([[2, 'bigger'], [2, 'smaller'], [1, 'fuller']]), lo = x => up === 'smaller' ? -x[f] : x[f], used = [];
    const kind = { yes: (x, y) => x[3] > y[3] && lo(x) > lo(y), equal: (x, y) => x[3] === y[3] && lo(x) > lo(y), level: (x, y) => x[3] > y[3] && lo(x) === lo(y), no: (x, y) => x[3] > y[3] && lo(x) < lo(y) }, pick = k => { for (let i = 0; i < 60; i++) { const x = r.pick(ALL), y = r.pick(ALL); if (kind[k](x, y) && !used.some(u => TR.same(u, x) || TR.same(u, y))) { used.push(x, y); return r.shuffle([x, y]); } } return null; };
    const bad = always ? r.pick(['level', 'no']) : 'yes', ks = always ? stands ? ['equal', 'yes', 'equal', 'yes'] : [bad, 'equal', 'yes', r.pick(['equal', 'yes'])] : stands ? ['equal', 'level', 'no', r.pick(['equal', 'level'])] : ['yes', 'equal', 'level', 'no'], cs = ks.map(pick); if (cs.some(c => !c)) return null;
    const T = { equal: 'Both cards have the same number. Neither one has more.', level: f === 2 ? `Both are the same size. Neither one is ${up}.` : 'Both are filled the same. Neither one is fuller.', no: `The card with more isn’t the ${up} one. That fits.`, yes: `The card with more has the ${up} ones. That fits.` };
    return part(r, cs.map((c, i) => [pairOf(c), T[ks[i]]]), stands ? -1 : 0, { note: f === 1 ? 'Empty, striped, full: each is fuller than the one before.' : undefined, claim: `Of two cards, the one with more figures ${always ? 'always' : 'never'} has the ${up} ones!`, ask: 'Which two cards show that this is wrong?', trap: stands ? 0 : 1, d: 0.55, sink: always ? [`More figures, but not ${up}.`, `In the {n} pair, the card with more figures doesn’t have the ${up} ones.`] : [`More figures, and ${up}, too.`, `In the {n} pair, the card with more figures has the ${up} ones, too.`],
      stand: ['No pair here speaks against it.', always ? `Where one card has more, it has the ${up} ones, too. In the other pairs neither has more.` : `Where one card has more, its figures aren’t ${up}. The other pairs have no “more” or no “${up}”.`], missed: 'One of these pairs does show it.' });
  }); } });

  /* ---------- whole tables ---------- */
  const TWO = 'On which table is the first sentence true and the second one false?', WHICH = 'On which table is this wrong?', MISSED = 'On one of these tables it is wrong.';
  /* On a small phone the cards of four tables are tiny, and a small striped figure is hard to tell from an empty one: the tables have only empty and full ones. */
  const OPEN = [VALS[0], [0, 2], VALS[2]], tprops = (r, fs) => fs.map(f => [f, r.pick(OPEN[f])]), tother = (r, [f, v]) => [f, r.pick(OPEN[f].filter(x => x !== v))], any = r => [r.int(4), r.pick(OPEN[1]), r.pick(OPEN[2]), 1];
  /** A table of n cards that passes the test and isn't there yet. make: one card. */
  const table = (r, n, make, test, used) => { for (let i = 0; i < 700; i++) { const c = Array.from({ length: n }, make); if (!test(c)) continue; const key = JSON.stringify(c.slice().sort()); if (used.includes(key)) continue; used.push(key); return { k: 'set', c }; } return null; };
  const count = (list, p) => list.filter(c => has(c, [p])).length;

  /* More than half, table by table. Which table it is can't be seen from how many are against it or how many fit: 3 of 5 is most, 1 of 2 isn't. Four or five cards at level 5, up to seven at level 8.
     (One or two more cards that come were a yes or no: the card that is against it, whatever lies there.) */
  add({ id: 'most', lv: [5, 8], say: 'Not how many are against it counts, but out of how many.', draw(r, level) { const not = r.chance(0.4), stands = r.chance(NONE); return again(() => {
    const [p, q] = tprops(r, r.shuffle([0, 1, 2]).slice(0, 2)), N = noun([p]), pred = are(q, not), used = [], fits = c => has(c, [q]) !== not, tally = c => { const l = c.filter(x => has(x, [p])); return [l.filter(fits).length, l.length]; }, BAD = [[1, 2], [2, 4], [1, 3], [2, 5], [3, 6]], GOOD = [[2, 3], [3, 5], [2, 2], [3, 4], [3, 3], [4, 6]];
    const make = () => { const c = any(r); if (r.chance(0.35)) c[p[0]] = p[1]; return c; }, set = list => { const n = level - 1 + r.int(2), [k, m] = r.pick(list.filter(x => x[1] <= n)); return table(r, n, make, c => { const [a, b] = tally(c); return a === k && b === m; }, used); };
    const cs = [set(stands ? GOOD.slice(0, 2) : BAD), set(GOOD.slice(0, 2)), set(GOOD.slice(0, 4)), set(GOOD)]; if (cs.some(c => !c)) return null; const T = cs.map(o => tally(o.c));
    if (!stands) { const more = f => T.slice(1).every(t => f(T[0]) > f(t)), look = f => cs.slice(1).every(o => f(cs[0].c) > f(o.c)); if ((more(t => t[1] - t[0]) || more(t => -t[0]) || more(t => t[1]) || more(t => -t[1]) || look(c => c.filter(x => !fits(x)).length / c.length)) && r.chance(0.9)) return null; }
    return part(r, cs.map((o, i) => [o, `${T[i][0]} of ${T[i][1]} ${N} ${pred}. That is most.`]), stands ? -1 : 0, { note: '“Most” means more than half.', claim: `Most ${N} here ${pred}!`, ask: WHICH, trap: stands ? 0 : 1, d: 0.6,
      sink: [`Only ${T[0][0]} of ${T[0][1]} ${N} ${pred}.`, `On the {n} table only ${T[0][0]} of ${T[0][1]} ${N} ${pred}. That is not more than half.`], stand: ['On every table it is more than half.', `On every table more than half of the ${N} ${pred}.`], missed: MISSED });
  }); } });

  /* After it or before it: four rows, and the same two cards side by side in the other order are fine. Level 7: four cards in a row and two of the four sentences. Level 8: five cards, all four. Level 9: six cards.
     No row ends (or begins) with a card that “always” would need a neighbour for. */
  add({ id: 'before', lv: [7, 9], say: '“Right after” and “right before” look at two different neighbours.', draw(r, level) {
    const form = level < 8 ? r.pick([0, 2]) : r.int(4), n = level - 3, stands = r.chance(NONE); return again(() => {
    const mix = r.chance(0.5), [x, y] = mix ? tprops(r, r.sample([0, 1, 2], 2)) : r.sample(OPEN[0], 2).map(v => [0, v]), X = a([x]), Y = a([y]), A = c => has(c, [x]), Z = c => has(c, [y]), used = [];
    // form 0: after x never y · 1: before x never y · 2: before y always x · 3: after x always y
    const breaks = c => c.filter((k, i) => form === 0 ? i && A(c[i - 1]) && Z(k) : form === 1 ? i && Z(c[i - 1]) && A(k) : form === 2 ? Z(k) && (!i || !A(c[i - 1])) : A(k) && (i === n - 1 || !Z(c[i + 1]))).length, turned = c => c.some((k, i) => i && (form === 0 || form === 3 ? Z(c[i - 1]) && A(k) : form === 1 ? A(c[i - 1]) && Z(k) : Z(c[i - 1]) && A(k)));
    const make = () => { const c = any(r), v = r(); if (v < 0.35) c[x[0]] = x[1]; else if (v < 0.7) c[y[0]] = y[1]; return c; }, set = (bad, lure) => table(r, n, make, c => c.some(A) && c.some(Z) && breaks(c) === (bad ? 1 : 0) && (lure === null || turned(c) === lure) && !(form === 2 && Z(c[0])) && !(form === 3 && A(c[n - 1])), used);
    const cs = [set(!stands, r.chance(0.6)), set(false, true), set(false, true), set(false, null)]; if (cs.some(c => !c)) return null; const never = form < 2, side = form === 0 || form === 3 ? 'after' : 'before';
    const said = o => never ? turned(o.c) ? `${cap(Y)} comes right ${form ? 'after' : 'before'} ${X} here, not right ${side} it.` : `No ${one([y])} comes right ${side} ${X} here.` : form === 3 ? `Every ${one([x])} here has ${Y} right after it.` : `Every ${one([y])} here has ${X} right before it.`;
    return part(r, cs.map(o => [o, said(o)]), stands ? -1 : 0, { claim: [`Right after ${X} there is never ${Y}!`, `Right before ${X} there is never ${Y}!`, `Right before ${Y} there is always ${X}!`, `What comes right after ${X} is always ${w(y)}!`][form], ask: 'In which row is this wrong?', trap: stands ? 0 : 1, d: 0.6,
      sink: never ? [`There ${Y} comes right ${side} ${X}.`, `In the {n} row ${Y} comes right ${side} ${X}. The Voice said: never.`] : form === 3 ? [`There ${X} has no ${one([y])} right after it.`, `In the {n} row ${X} has no ${one([y])} right after it. The Voice said: always.`] : [`There ${Y} has no ${one([x])} right before it.`, `In the {n} row ${Y} has no ${one([x])} right before it. The Voice said: always.`],
      stand: ['In every row it holds.', never ? `In no row ${Y} comes right ${side} ${X}. The other way round is allowed.` : form === 3 ? `In every row each ${one([x])} has ${Y} right after it.` : `In every row each ${one([y])} has ${X} right before it.`], missed: 'In one of these rows it is wrong.' });
    });
  } });

  /* The average can be something that never happens. Three or four cards on a table at level 8, four or five at level 10. */
  add({ id: 'usual', lv: [8, 10], say: 'An average of three can come without a single three.', draw(r, level) { const t = r.pick([2, 3]), stands = r.chance(NONE); return again(() => {
    const shape = r.int(4), used = [], word = ['', '', 'two', 'three'][t], sum = c => TR.sum(c.map(x => x[3])), set = (avg, there) => table(r, r.range(level < 10 ? 3 : 4, level < 9 ? 4 : 5), () => [shape, 2, 2, r.range(1, 4)], c => (sum(c) === t * c.length) === avg && c.some(x => x[3] === t) === there && new Set(c.map(x => x[3])).size > 1 && Math.abs(sum(c) - t * c.length) < c.length, used);
    const ks = stands ? [[false, false], [true, true], [false, true], [false, false]] : [[true, false], [false, false], [true, true], [false, true]], cs = ks.map(k => set(...k)); if (cs.some(c => !c)) return null;
    return part(r, cs.map((o, i) => [o, !ks[i][0] ? `${sum(o.c)} figures on ${o.c.length} cards: the average isn’t ${word}.` : `Here a card with ${word} is on the table.`]), stands ? -1 : 0, { claim: `On average, a card here has ${word} figures. So at least one of them has ${word}!`, ask: TWO, trap: stands ? 0 : 1, d: 0.6,
      sink: [`The average is ${word}, and no card has ${word}.`, `On the {n} table the average is ${word}, but no card has ${word}. Some have more, some fewer.`], stand: ['On none of these tables is it wrong.', `Where the average is ${word}, a card with ${word} is there. On the other tables the first sentence is already wrong.`], missed: MISSED });
  }); } });

  /* "All" can be passed on, "most" can't. Levels 9 and 10: all or most, all the way, and an "all" that isn't handed on but only looks like it. From level 11 on also "all" and "most" mixed. */
  add({ id: 'chain', lv: [9, 12], say: '“All” can be handed on, “most” can’t.', draw(r, level) {
    // forms: [first word, second word, crossed, how often, how often no table shows it]. crossed: the second sentence runs the other way (all squares are full, all big ones are full), so nothing is handed on.
    // What can't break (it ends in “all” and isn't crossed) has a crossed twin with the same words
    const F = level < 11 ? [['most', 'most', 0, 50, 0.26], ['all', 'all', 0, 9, 1], ['all', 'all', 1, 41, 0.1]] : [['most', 'most', 0, 24, 0.24], ['most', 'all', 0, 4.5, 1], ['most', 'all', 1, 17.5, 0.1], ['all', 'most', 0, 22, 0.25], ['all', 'all', 0, 6, 1], ['all', 'all', 1, 26, 0.1]]; let x = r() * 100, form = F[0]; for (const g of F) if ((x -= g[3]) < 0) { form = g; break; }
    const [q1, q2, crossed, , none] = form, sure = none === 1, stands = sure || r.chance(none), q3 = q1 === 'all' && q2 === 'all' ? 'all' : 'most'; return again(() => {
    const [A, X, C] = tprops(r, level < 11 ? [0, 1, 2] : r.shuffle([0, 1, 2])), n = r.range(5, 6), used = [];
    const share = (q, l, p) => { const k = count(l, p); return q === 'all' ? k === l.length : k * 2 > l.length; }, S1 = crossed ? C : X, S2 = crossed ? X : C, look = c => { const l1 = c.filter(k => has(k, [A])), l2 = c.filter(k => has(k, [S1])); return l1.length > 1 && l2.length > 1 ? [share(q1, l1, X), share(q2, l2, S2), share(q3, l1, C)] : null; };
    const lean = [q1 === 'all' ? 0.62 : 0.5, q2 === 'all' ? 0.62 : 0.52], alt = [A, X, C].map(p => tother(r, p)), make = () => { const c = [0, 0, 0, 1]; [[A, 0.55, 0], [X, lean[0], 1], [C, lean[1], 2]].forEach(([p, ch, i]) => { c[p[0]] = r.chance(ch) ? p[1] : alt[i][1]; }); return c; }, set = (u, v, e) => table(r, n, make, c => { const l = look(c); return l && l[0] === u && l[1] === v && l[2] === e; }, used);
    const ks = stands ? [[false, true, false], [true, false, false], [true, true, true], r.chance(0.5) ? [false, false, false] : [false, true, false]] : [[true, true, false], [false, true, false], [true, false, false], [true, true, true]], cs = ks.map(k => set(...k)); if (cs.some(c => !c)) return null;
    const NA = noun([A]), said = q => q === 'all' ? 'all' : 'more than half of the', of = (l, p) => `${count(l, p)} of ${l.length}`, tell = c => { const l1 = c.filter(k => has(k, [A])), l2 = c.filter(k => has(k, [S1])); const t = `The {n} table: ${of(l1, X)} ${NA} ${are(X)}, ${of(l2, S2)} ${noun([S1])} ${are(S2)}, but only ${of(l1, C)} ${NA} ${are(C)}.`; return t.split(' ').length > 25 ? t.replace('but only', 'only') : t; };
    return part(r, cs.map((o, i) => [o, !ks[i][0] ? `First sentence wrong: not ${said(q1)} ${NA} ${are(X)}.` : !ks[i][1] ? `First sentence wrong: not ${said(q2)} ${noun([S1])} ${are(S2)}.` : `Here ${q3} ${NA} ${are(C)}. The second sentence is right, too.`]), stands ? -1 : 0, { note: q1 === 'most' || q2 === 'most' ? '“Most” means more than half.' : undefined, claim: `${cap(q1)} ${NA} ${are(X)}, and ${q2} ${noun([S1])} ${are(S2)}. So ${q3} ${NA} ${are(C)}!`, ask: TWO, trap: stands ? 0 : 1, d: 0.7,
      sink: [`Not ${said(q3)} ${NA} there ${are(C)}.`, tell(cs[0].c)], stand: !sure ? ['On none of these tables is it wrong.', 'Where the first sentence is true, the second one is true, too. On the other tables the first one is already wrong.'] : q1 === 'all' ? ['“All” can be handed on.', `If every ${one([A])} is ${w(X)} and every ${one([X])} is ${w(C)}, every ${one([A])} is ${w(C)}. It can’t go wrong.`] : ['Here “most” can be handed on.', `If most ${NA} ${are(X)} and every ${one([X])} is ${w(C)}, those ${NA} ${are(C)}, too. It can’t go wrong.`], missed: MISSED });
  }); } });

  /* "Unless" takes some out: a card of that kind that looks wrong may be one of them. Level 9: “All … unless”. From level 10 on also “None … unless”. Level 11: two cards are let off. */
  add({ id: 'unless', lv: [9, 11], say: 'What comes after “unless” is let off. Only the rest can speak.', draw(r, level) { const none = level > 9 && r.chance(0.5), stands = r.chance(NONE); return again(() => {
    const [p, q, e] = props(r, r.shuffle([0, 1, 2])), used = [], wrong = c => has(c, [q]) === none, S = deal(r, level, used, c => has(c, [p]) && !has(c, [e]) && wrong(c)); if (!S) return null; const cs = stands ? [] : [S]; if (stands) used.length = 0;
    const off = c => has(c, [p, e]) && wrong(c), T = [off, level > 10 ? off : c => !has(c, [p]) && !has(c, [e]) && wrong(c), c => has(c, [p]) && !has(c, [e]) && !wrong(c)]; if (stands) T.unshift(level > 10 ? c => !has(c, [p]) && !has(c, [e]) && wrong(c) : off); const more = others(r, level, T, used); if (!more) return null; cs.push(...more); if (!stands) { const m = cs.map(x => TR.sum(cs.map(y => x === y ? 0 : alike(x, y)))); if (m.slice(1).every(v => m[0] >= v) && r.chance(0.6)) return null; }
    const N = noun([p]), E = noun([e]), own = `${is(S, p)}, ${low(is(S, e, true))}, and ${low(is(S, q, !none))}`;
    return part(r, cs.map(c => [card(c), !has(c, [p]) ? beside(c, [p]) : has(c, [e]) ? `${is(c, e)}, so “unless” lets ${c[3] > 1 ? 'them' : 'it'} off.` : `${is(c, q, none)}, as the Voice says. That fits.`]), stands ? -1 : 0, { note: `“Unless they ${are(e)}”: it says nothing about the ${E}.`, claim: `${none ? 'None of the' : 'All'} ${N} ${are(q)}, unless they ${are(e)}!`, trap: stands ? 0 : 1, d: 0.6, sink: [own + '.', nth(own) + '. Nothing lets it off.'], stand: ['The ones that look wrong are let off.', `The ${N} here that ${are(q, !none)} ${are(e)}. About those the Voice says nothing.`] });
  }); } });

  /* Two claims, and one card that is of both kinds: it keeps the one and breaks the other, so every card has to be held against both. Level 9: two times “all”. From level 10 on “none” in one half. Level 11: two others are of both kinds, too. */
  add({ id: 'halves', lv: [9, 11], say: 'A big square has to keep two promises: what is said of squares, and what is said of big ones.', draw(r, level) { const stands = r.chance(NONE), k = r.int(2); return again(() => {
    const [f1, f2, g] = r.shuffle([0, 1, 2]), H = r.shuffle([[g, r.pick(VALS[g])], [3, r.range(1, 3)]]).map((q, i) => { const f = [f1, f2][i]; return { s: [f, r.pick(VALS[f])], q, none: false }; }); if (level > 9) r.pick(H).none = true;
    const of = (h, c) => has(c, [h.s]), keeps = (h, c) => has(c, [h.q]) !== h.none, [h, o] = [H[k], H[1 - k]], used = [], S = deal(r, 1, used, c => of(h, c) && of(o, c) && !keeps(h, c) && keeps(o, c), null, 3); if (!S) return null; const cs = stands ? [] : [S]; if (stands) used.length = 0;
    const both = c => of(h, c) && of(o, c) && keeps(h, c) && keeps(o, c), only = (m, t) => c => of(m, c) && !of(t, c) && keeps(m, c) && !keeps(t, c), T = [both, only(o, h), level > 10 ? both : level > 9 ? only(h, o) : c => !of(h, c) && !of(o, c)]; if (stands) T.push(only(h, o));
    for (const t of T) { const c = deal(r, 1, used, t, null, 3); if (!c) return null; cs.push(c); }
    const half = m => `${m.none ? 'none of the' : 'all'} ${noun([m.s])} ${are(m.q)}`, own = but(S, h.s, h.q, h.none ? 'and' : 'but', !h.none), it = c => c[3] > 1 ? 'them' : 'it';
    return part(r, cs.map(c => { const m = H.filter(m => of(m, c)); return [card(c), m.length > 1 ? `Both halves are about ${it(c)}, and both hold.` : m.length ? `${is(c, m[0].q, m[0].none)}. Only that half is about ${it(c)}.` : `Neither half is about ${it(c)}.`]; }), stands ? -1 : 0, { claim: `${cap(half(H[0]))}, and ${half(H[1])}!`, trap: stands ? 0 : 1, d: 0.6, sink: [own + '.', nth(own) + '. One wrong half is enough.'], stand: ['Both halves hold here.', `The ${noun([H[0].s])} here ${are(H[0].q, H[0].none)}, and the ${noun([H[1].s])} ${are(H[1].q, H[1].none)}. Both halves hold.`] });
  }); } });

  /* "Or" between two claims about a table: it takes a wrong card on both sides. Four cards on a table at level 10, up to six at level 12. */
  add({ id: 'either', lv: [10, 12], say: 'One of the two is enough. So it takes two wrong cards on the same table.', draw(r, level) { const stands = r.chance(NONE); return again(() => {
    const f = r.int(2), [x, y, z] = r.shuffle(OPEN[f]), G = [0, 1, 2].filter(g => g !== f), H = [x, y].map(v => ({ s: [f, v], q: tprops(r, [r.pick(G)])[0] })), used = [], n = level - 6, V = level < 11 || z === undefined ? [x, y] : [x, y, x, y, z];
    const make = () => { const c = any(r); c[f] = r.pick(V); const h = H.find(h => has(c, [h.s])); if (h && r.chance(0.4)) c[h.q[0]] = h.q[1]; return c; }, ok = (h, c) => { const l = c.filter(k => has(k, [h.s])); return l.length > 1 ? count(l, h.q) === l.length : null; }, set = (u, v) => table(r, n, make, c => ok(H[0], c) === u && ok(H[1], c) === v, used);
    const ks = stands ? [[true, false], [false, true], [true, true], r.pick([[true, false], [false, true]])] : [[false, false], [true, false], [false, true], r.pick([[true, false], [false, true], [true, true]])], cs = ks.map(k => set(...k)); if (cs.some(c => !c)) return null; const half = h => `all ${noun([h.s])} ${are(h.q)}`, not = h => `not ${half(h)}`;
    return part(r, cs.map((o, i) => [o, `Here ${half(H[ks[i][0] ? 0 : 1])}. One of the two is enough.`]), stands ? -1 : 0, { claim: `${cap(half(H[0]))}, or ${half(H[1])}, or both!`, ask: WHICH, trap: stands ? 0 : 1, d: 0.6, sink: [`${cap(not(H[0]))}, and ${not(H[1])}.`, `On the {n} table ${not(H[0])}, and ${not(H[1])}. It takes both to break it.`], stand: ['On every table one of the two is true.', `On every table ${half(H[0])}, or ${half(H[1])}. One of the two is enough.`], missed: MISSED });
  }); } });

  /* The same here, the same there: every two cards have to be compared. The other tables are as mixed as the right one: two values of the second thing on (nearly) every table. Four cards on a table at level 10, five at level 11, six at level 12.
     lure: alike in the second thing and not in the first, which is allowed. With shapes in front it lies on tables with two values, too; otherwise only on one that has a single one. */
  const FEATURE = ['shape', 'filling', 'size'];
  add({ id: 'twins', lv: [10, 12], say: 'Two cards that are alike in one thing have to be alike in the other. One pair breaks it.', draw(r, level) { const stands = r.chance(NONE), f = r.pick([0, 0, 1, 2]); return again(() => {
    const g = r.pick([0, 1, 2].filter(x => x !== f)), used = [], n = level - 6, make = () => any(r), kinds = (c, k) => new Set(c.map(x => x[k])).size, looks = o => new Set(o.c.map(x => x.join())).size;
    const split = c => { const out = []; c.forEach((u, i) => c.slice(0, i).forEach(v => { if (u[f] === v[f] && u[g] !== v[g]) out.push([v, u]); })); return out; }, twin = c => c.some((u, i) => c.slice(0, i).some(v => u[f] === v[f])), lure = c => c.some((u, i) => c.slice(0, i).some(v => u[g] === v[g] && u[f] !== v[f]));
    const set = (bad, m) => { const V = r.shuffle(OPEN[f]).slice(0, r.pick(f ? [2] : [2, 3, 3])), G = r.shuffle(OPEN[g]).slice(0, m), at = V.map((_, i) => G[i % m]); return table(r, n, () => { const c = make(), i = r.int(V.length); c[f] = V[i]; c[g] = bad && r.chance(1.5 / n) ? r.pick(G) : at[i]; return c; }, c => twin(c) && kinds(c, g) === m && looks({ c }) > 2 && (bad ? split(c).length > 0 && split(c).length < 4 : !split(c).length && (m > 1 || lure(c))), used); };
    const cs = [set(!stands, 2), set(false, 2), set(false, 2), set(false, f && g ? 1 : r.pick([1, 2]))]; if (cs.some(c => !c)) return null; if (!stands && (cs.slice(1).every(o => looks(cs[0]) > looks(o)) || cs.slice(1).every(o => kinds(cs[0].c, f) > kinds(o.c, f)) || cs.slice(1).every(o => kinds(cs[0].c, f) < kinds(o.c, f))) && r.chance(0.8)) return null;
    const S = cs[0].c, [u, v] = stands ? [S[0], S[1]] : split(S)[0];
    return part(r, cs.map(o => [o, lure(o.c) ? `Same ${FEATURE[g]}, other ${FEATURE[f]}: allowed. Only the same ${FEATURE[f]} counts.` : `Here the same ${FEATURE[f]} always comes with the same ${FEATURE[g]}.`]), stands ? -1 : 0, { claim: `Cards with the same ${FEATURE[f]} always have the same ${FEATURE[g]}!`, ask: WHICH, trap: stands ? 0 : 1, d: 0.6, sink: [`Two ${noun([[f, u[f]]])}: one is ${w([g, u[g]])}, one is ${w([g, v[g]])}.`, `On the {n} table there are two ${noun([[f, u[f]]])}, and one is ${w([g, u[g]])}, the other ${w([g, v[g]])}.`], stand: ['On every table it holds.', `On every table, cards with the same ${FEATURE[f]} have the same ${FEATURE[g]}. The way back doesn’t count.`], missed: MISSED });
  }); } });

  /* "Every shape at least once" and "one shape always": nearly the same words, and not the same. Two shapes on a table at level 11, three at level 12. */
  add({ id: 'each', lv: [11, 12], say: '“Every shape at least once” is not “one shape always”.', draw(r, level) { const every = r.chance(0.5), stands = r.chance(NONE); return again(() => {
    const q = tprops(r, [r.pick([1, 2])])[0], Q = w(q), used = [], k = level - 9, name = v => one([[0, +v]]);
    const by = c => { const m = {}; for (const x of c) (m[x[0]] = m[x[0]] || []).push(has(x, [q])); return Object.entries(m); }, holds = c => every ? by(c).every(([, l]) => l.some(Boolean)) : by(c).some(([, l]) => l.every(Boolean));      // by: for each shape, which of its cards are q
    const set = (good, share, right) => { for (let i = 0; i < 8; i++) { const S = r.sample([0, 1, 2, 3], k), make = () => { const c = any(r); c[0] = r.pick(S); c[q[0]] = r.chance(share) ? q[1] : tother(r, q)[1]; return c; }, o = table(r, 6, make, c => { const m = by(c); return m.length === k && m.every(([, l]) => l.length > 1) && holds(c) === good && right(count(c, q)); }, used); if (o) return o; } return null; };
    // so many of them (big ones, full ones) lie on the right table; on two of the others there are fewer, or on two of them more: counting them doesn't show which table it is
    const cs = [], n0 = every ? r.range(2, 4) : r.range(2, 6 - k); for (let i = 0; i < 4; i++) { const bad = !stands && !i, less = r.chance(0.5), o = set(!bad, every ? bad ? 0.6 : 0.45 : bad ? 0.5 : 0.55, x => bad ? x === n0 : x > 0 && x < 6 && (i > 2 || (less ? x <= n0 : x >= n0))); if (!o) return null; cs.push(o); }
    const gone = every && !stands ? name(by(cs[0].c).find(([, l]) => !l.some(Boolean))[0]) : '', whole = c => name(by(c).find(([, l]) => l.every(Boolean))[0]);
    return part(r, cs.map(o => [o, !holds(o.c) ? '' : every ? `Every shape here has ${a([q])}. The others don’t matter.` : `Here all ${whole(o.c)}s are ${Q}. One such shape is enough.`]), stands ? -1 : 0, { claim: every ? `Every shape here is ${Q} at least once!` : `There is a shape here that is always ${Q}!`, ask: WHICH, trap: stands ? 0 : 1, d: 0.65,
      sink: every ? [`Here no ${gone} is ${Q}.`, `On the {n} table no ${gone} is ${Q}. “Every shape” means the ${gone}s, too.`] : [`Every shape here has one that isn’t ${Q}.`, `On the {n} table every shape has one that isn’t ${Q}. So there is no shape with all of them ${Q}.`], stand: ['On every table it holds.', every ? `On every table each shape has at least one that is ${Q}.` : `On every table there is one shape with all of them ${Q}.`], missed: MISSED });
  }); } });

  /* ---------- guided puzzles: what has to be read differently, shown once before it. `once`: ideas with the same name share one ---------- */
  const C = (s, f, z, n) => card([s, f, z, n || 1]), first = (once, level, ask, data, answer, say) => Object.assign(() => ({ ask, level, data: TR.clone(data), answer, guide: [{ say, at: 'f' + answer }, { say: 'Now tap Check.', at: 'main' }] }), { once }), T = c => ({ k: 'set', c: c.map(x => x.concat(1)) });
  P.script.first_next = first('gap', 3, 'Which card in the gap makes this wrong?', { claim: 'A square never lies next to a circle!', table: { cards: [[2, 0, 2, 1], [0, 2, 2, 1], null, [3, 0, 2, 1], [1, 2, 2, 1]] }, opts: [C(3, 2, 2), C(0, 0, 2), C(1, 0, 2), C(2, 2, 2)], says: ['It is a diamond. The Voice speaks only about squares and circles.', 'It is a circle, and next to the gap there is no square.', '', 'It is a triangle. The Voice speaks only about squares and circles.'], say: 'Then a square lies next to a circle.', why: 'With the third card in the gap, a square lies next to a circle.' }, 2, 'The new card goes into the gap, and there it lies beside a circle. Tap the square.');
  P.script.first_before = first('rows', 7, 'In which row is this wrong?', { claim: 'Right after a square there is never a circle!', opts: [T([[0, 0, 2], [1, 2, 2], [2, 0, 2]]), T([[1, 0, 2], [2, 2, 2], [0, 2, 2]]), T([[2, 0, 2], [0, 2, 2], [1, 2, 2]]), T([[1, 2, 2], [0, 0, 2], [2, 2, 2]])], says: ['A circle comes right before a square here, not right after it.', 'No circle comes right after a square here.', 'A circle comes right before a square here, not right after it.', ''], say: 'There a circle comes right after a square.', why: 'In the fourth row a circle comes right after a square. The Voice said: never.', missed: 'In one of these rows it is wrong.' }, 3, 'Read each row from left to right. Here a circle follows the square. Tap this row.');
  P.script.first_oneway = first('rule', 5, 'Which card can be in the box and shows that this is wrong?', { claim: 'I see one that is full. So it is a square, too!', note: 'The rule of the box: all squares are full, all others are small.', opts: [C(0, 2, 2), C(1, 2, 0), C(0, 2, 0), C(2, 0, 0)], says: ['By the rule, this card can’t be in the box.', 'That is what the Voice says. It fits.', '', 'It isn’t full. The Voice speaks only about full ones.'], say: 'The rule allows it, and the Voice is wrong.', why: 'The third card: it is full, but it isn’t a square. The rule allows that.' }, 2, 'The rule says: others are small. It doesn’t say: not full. Tap this circle.');
  P.script.first_facedown = first('turn', 6, 'Which card must you turn to see if this is wrong?', { claim: 'Behind every circle there is a 2!', note: 'Every card has a figure on one side and a number on the other.', opts: [{ k: 'turn', up: ['f', 1], back: ['n', 3] }, { k: 'turn', up: ['f', 0], back: ['n', 4] }, { k: 'turn', up: ['n', 2], back: ['f', 3] }, { k: 'turn', up: ['f', 2], back: ['n', 2] }], says: ['It isn’t a circle. Anything may be behind it.', '', 'Behind the 2 there may be anything, a circle or not.', 'It isn’t a circle. Anything may be behind it.'], say: 'Behind the circle there is a 4.', why: 'Only the circle can say no: it needs a 2 behind it.' }, 1, 'You see one side of each card. Behind the circle there may be another number. Tap it.');
  P.script.first_pair = first('pairs', 7, 'Which two cards show that this is wrong?', { claim: 'Of two cards, the one with more figures never has the bigger ones!', opts: [pairOf([[0, 2, 0, 2], [1, 2, 2, 1]]), pairOf([[2, 0, 2, 1], [0, 0, 0, 1]]), pairOf([[3, 2, 2, 1], [1, 0, 2, 2]]), pairOf([[0, 2, 2, 2], [3, 0, 0, 1]])], says: ['The card with more isn’t the bigger one. That fits.', 'Both cards have the same number. Neither one has more.', 'Both are the same size. Neither one is bigger.', ''], say: 'More figures, and bigger, too.', why: 'In the fourth pair, the card with more figures has the bigger ones, too.' }, 3, 'Here two big ones lie beside one small one. Tap this pair.');
  P.script.first_usual = P.script.first_chain = first('sentences', 8, TWO, { claim: 'All big ones are full. So all full ones are big!', opts: [T([[1, 2, 2], [0, 0, 2], [2, 2, 0]]), T([[1, 2, 2], [0, 2, 2], [2, 0, 0]]), T([[3, 2, 2], [0, 2, 0], [1, 0, 0]]), T([[2, 0, 2], [3, 2, 0], [0, 2, 2]])], says: ['First sentence wrong: not all big ones are full.', 'Here all full ones are big. The second sentence is right, too.', '', 'First sentence wrong: not all big ones are full.'], say: 'All big ones are full, but one full one is small.', why: 'On the third table all big ones are full, but not all full ones are big.', missed: MISSED }, 2, 'On this table all big ones are full. But one full one is small. Tap the table.');
  P.script.first_most = P.script.first_either = P.script.first_twins = P.script.first_each = first('tables', 5, WHICH, { claim: 'All squares are full!', opts: [T([[1, 2, 2], [0, 0, 2], [1, 2, 0]]), T([[1, 2, 0], [2, 0, 0], [1, 0, 2]]), T([[1, 2, 2], [3, 0, 2], [2, 0, 2]]), T([[0, 0, 0], [1, 2, 2], [1, 2, 0]])], says: ['Here all squares are full.', '', 'Here all squares are full.', 'Here all squares are full.'], say: 'One square there isn’t full.', why: 'On the second table one square isn’t full. One is enough.', missed: MISSED }, 1, 'Now each of the four is a whole table. On this one a square isn’t full. Tap the table.');
})();
