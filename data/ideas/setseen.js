/* The ideas of Set or seen. Every idea is one thing to understand; draw() makes a wiring, a tape and a next run from it, and build() keeps them only if they hold:
   what can be known and what can't is worked out over every wiring that fits; in puzzles with tests a good test settles everything and no look at the tape alone does; the quick answer is wrong and something says so.
   Inside an idea the animals are numbers (0 leads), and all of them do the same; build() deals out animals and places and turns some of them round, so that they do the opposite. */
(function () {
  'use strict';
  const TR = globalThis.TR, P = TR.places.setseen, S = P.S, { play, solve, marksOf, test, names, nm, pose, cap, and, pairs, seq, HEAD } = S;
  const KINDS = Object.keys(HEAD), NOT = v => 1 - v, sum = l => l.reduce((a, b) => a + b, 0);
  const tries = (n, f) => { for (let i = 0; i < n; i++) { const x = f(i); if (x) return x; } return null; };
  /** n animals, their colours as different as can be. */
  function kit(r, n) { const out = [], used = {}; for (const most of [1, 2]) for (const k of r.shuffle(KINDS)) if (out.length < n && !out.includes(k) && (used[HEAD[k].c] || 0) < most) { out.push(k); used[HEAD[k].c] = (used[HEAD[k].c] || 0) + 1; } return r.shuffle(out); }
  /** Everybody who hangs on i, near or far. par: the one each of them watches. */
  const below = (par, i) => seq(par.length).filter(j => { for (let k = par[j], n = 0; k !== null && k !== undefined && n < 9; k = par[k], n++) if (k === i) return true; return false; });
  /** A random tree with 0 on top for which ok(par) holds. */
  const tree = (r, n, ok) => tries(400, () => { const p = [null]; for (let i = 1; i < n; i++) p.push(r.int(n)); if (p.some((x, i) => x === i) || seq(n).some(i => { let k = i, c = 0; while (k !== null && c < 9) { k = p[k]; c++; } return c > 8; })) return null; return !ok || ok(p) ? p : null; });

  /** Does a line of the tape show the next run? Everybody who is held or seen in the next run stands in it as asked, as it is or all of them turned round (which comes to the same, as everybody does the same or always the opposite); one of the hands of the next run was in it, whoever else was held. Such a line may stay only if copying it is wrong. */
  const copied = (d, q, marks) => { const t = new Set(d.hold.concat(d.see).map(([i, x]) => q.s[i] ^ x)); return d.hold.some(([i]) => q.h.includes(i)) && t.size === 1 && d.ask.every((i, k) => (q.s[i] ^ [...t][0]) === marks[k]); };
  /** o: { par: who watches whom, runs: [[what 0 does, { held: how }], …], now: what 0 does while one tests, hold: { who: how }, see: { who: how }, need: tests it takes (0),
           open: [those who can't be known], quick: { who: mark }, move, law, flip: [least, most] who do the opposite, turn: [who has to], keep: [who must not], why(x), d, only: at most so many single tests may settle it }
      States are meant as "like the leader when it is up": build() turns them round for those who do the opposite. */
  function build(r, l, o) {
    const n = o.par.length, frees = o.frees || [0], perm = r.shuffle(seq(n)), at = i => perm[i], flips = Array(n).fill(0); (o.turn || []).forEach(i => { flips[i] = 1; });
    const can = r.shuffle(seq(n).filter(i => !(o.keep || []).includes(i) && !flips[i])), [lo, hi] = o.flip || [0, 0]; for (let k = sum(flips), m = r.range(lo, hi); k < m && can.length; k++) flips[can.pop()] = 1;
    const v = (i, x) => x ^ flips[i], who = kit(r, n), w = Array(n).fill(null); o.par.forEach((p, i) => { if (p !== null) w[at(i)] = [at(p), flips[i] ^ flips[p]]; });
    const free = f => pairs((Array.isArray(f) ? f : [f]).map((x, k) => [at(frees[k]), v(frees[k], x)])), hand = h => pairs(Object.entries(h || {}).map(([i, x]) => [at(+i), v(+i, x)]));
    const runs = o.runs.map(([f, h]) => { const H = hand(h); return { s: play(w, H, free(f)), h: Object.keys(H).map(Number) }; }), list = h => Object.entries(hand(h)).map(([i, x]) => [+i, x]).sort((a, b) => a[0] - b[0]);
    const d = { who, w, free: frees.length, tape: o.shuffle ? r.shuffle(runs) : runs, hold: list(o.hold), see: list(o.see), ask: [], tests: 0, now: o.now === undefined ? null : play(w, {}, free(o.now)), good: [], why: '', win: '' };
    if (l < 5) { d.easy = 1; if (l < 4) d.sure = 1; if (l < 3) d.draw = seq(n).map(i => (o.lost || []).some(j => at(j) === i) ? 0 : 1); }
    d.ask = seq(n).filter(i => !d.hold.concat(d.see).some(x => x[0] === i)); if (!o.now && o.now !== 0) d.now = null; if (!solve(d, []).W.length) return null;
    const settled = f => !solve(d, f).marks.includes('?'), need = o.need || 0, open = (o.open || []).map(at);
    if (need) {
      if (settled([])) return null; const ones = seq(n).filter(i => settled([i])); if (need === 1) { if (!ones.length || o.only && ones.length > o.only) return null; const want = (o.good || []).map(at).filter(i => ones.includes(i)); d.good = [want.length ? want[0] : r.pick(ones)]; if (o.good && !want.length) return null; }
      else { if (ones.length) return null; const two = (o.good || []).map(at); if (!settled(two)) return null; d.good = two; } d.tests = need;
    }
    const marks = solve(d, d.good).marks; if (marks.some((x, k) => (x === '?') !== open.includes(d.ask[k])) || marks.every(x => x === '?') || d.ask.length < 2 && !o.one) return null;
    if (l > 4 && !open.length && d.tape.some(q => copied(d, q, marks))) return null;
    const q = o.quick && d.ask.map(i => { const j = perm.indexOf(i), x = typeof o.quick === 'function' ? o.quick(j) : o.quick[j]; return x === '?' ? '?' : v(j, x); }), trap = q && !TR.same(q, marks) ? q : null, it = { data: d, answer: marks }; if (o.quick && !trap) return null;
    if (open.length > 0) { const W = solve(d, d.good).W, A = W.find(x => TR.same(x.w, d.w)) || W[0], B = S.twin(d, W, A); if (!B || !open.every(i => B.s[i] !== A.s[i])) return null; }      // the run shows two ways, and in them all that is open goes both ways
    const without = o.law && (o.law.without ? d.ask.map(i => { const j = perm.indexOf(i); return v(j, o.law.without(j)); }) : trap); if (without && TR.same(without, marks)) return null;
    const X = { N: i => nm(d, at(i)), L: a => names(d, a.map(at).sort((x, y) => x - y)), up: (i, x) => pose(v(i, x)), d, at, does: (a, one, more) => a.length > 1 ? more : one, opp: (i, j) => flips[i] !== flips[j] }; d.why = o.why(X); void it;
    const ask = S.question(d); if (ask.length > 80 || d.why.split(/\s+/).length > 25) return null;
    return { ask, data: d, answer: marks, retry: !(d.sure && d.ask.length < 2), trap: trap ? { move: o.move || 'fits', answer: trap } : null, law: o.law ? { without, turned: !!o.law.turned } : null, d: TR.clamp(o.d === undefined ? 0.5 : o.d, 0.05, 0.95) };
  }
  /** Runs in which nobody was touched. */
  const watched = (r, n) => { const a = r.int(2), l = [[a, null], [NOT(a), null]]; if (n > 2) l.push([r.int(2), null]); return l; };
  const flips = l => l < 5 ? [0, 0] : l < 8 ? [0, 2] : [1, 3];
  const I = P.ideas, add = (id, lv, say, draw, o) => I.push(Object.assign({ id, lv, say, draw }, o));
  const others = (n, ...not) => seq(n).filter(i => !not.includes(i)), it_ = a => a.length > 1 ? 'they' : 'it';

  /* ---------- heights 1 and 2: the arrows are drawn. The one line on the tape shows once what a hand does, on somebody else ---------- */
  const ONE = { one: true }, before = (r, X) => { const v = r.int(2); return [[NOT(v), { [X]: v }]]; };
  add('arrows', [1, 1], 'The hand moves the ones its arrows lead to. The others don’t notice.', (r, l) => {
    const B = 1, D = 2, E = 3, par = [null, 0, 1, 0], v = r.int(2); return build(r, l, { par, runs: before(r, r.pick([0, 0, D, E])), hold: { [B]: v }, see: { 0: NOT(v) }, quick: () => v, d: 0.4, why: x => `The arrow leads from ${x.N(B)} to ${x.N(D)}, so it goes with the hand. ${cap(x.N(E))} goes with ${x.N(0)}.` });
  });
  add('nobodycares', [1, 2], 'A hand grabs somebody nobody watches. Much ado, and nobody cares.', (r, l) => {
    /* 1 is held and has no follower; on height 2 the arrow of 3 is missing, and the tape shows that it comes from 2 */
    const L = 1, B = 2, Z = 3, par = [null, r.pick(l < 2 ? [0, 2, 3] : [0, 2]), 0, 2], v = r.int(2); return build(r, l, { par, lost: l < 2 ? [] : [Z], runs: before(r, l < 2 ? Z : B), hold: { [L]: v }, see: { 0: NOT(v) }, quick: () => v, d: 0.3, why: x => `${l < 2 ? '' : `The missing arrow comes from ${x.N(B)}. `}No arrow starts at ${x.N(L)}. The hand holds it ${x.up(L, v)}, and nobody cares.` });
  });
  add('boss', [1, 1], 'A hand holds even the leader. Whoever watches somebody else in a hand’s grip doesn’t care.', (r, l) => {
    const B = 1, D = 2, E = 3, par = [null, 0, 1, 0], v = r.int(2); return build(r, l, { par, runs: before(r, r.pick([0, 0, D, E])), hold: { 0: v, [B]: NOT(v) }, see: {}, quick: () => v, d: 0.6, why: x => `${cap(x.N(E))} watches ${x.N(0)}, and that one is held ${x.up(0, v)}. ${cap(x.N(D))} watches ${x.N(B)}, and that one is held ${x.up(B, NOT(v))}.` });
  });
  add('lostarrow', [2, 2], 'One arrow is missing. Who went along when the hand came? There it belongs.', (r, l) => {
    const B = 1, C = 2, X = 3, par = [null, 0, 1, 2], v = r.int(2); return build(r, l, { par, lost: [X], runs: before(r, C), hold: { [B]: v }, see: { 0: NOT(v) }, quick: i => i === X ? NOT(v) : v, d: 0.6, why: x => `When ${x.N(C)} was held, ${x.N(X)} went along: there is the missing arrow. And ${x.N(C)} watches ${x.N(B)}.` });
  });
  add('wrongpal', [2, 2], 'Two look like a pair. The hand on the tape says that they are none.', (r, l) => {
    const B = 1, C = 2, X = 3, par = [null, 0, 1, 0], v = r.int(2); return build(r, l, { par, lost: [X], runs: before(r, B), hold: { [B]: v }, see: { 0: NOT(v) }, quick: () => v, d: 0.5, why: x => `When ${x.N(B)} was held, ${x.N(X)} didn’t go along, so the missing arrow comes from ${x.N(0)}. ${cap(x.N(C))} watches ${x.N(B)}.` });
  });

  /* ---------- height 3: no arrows, three animals, one run with a hand · height 4: four animals ---------- */
  add('together', [3, 4], 'They were always alike. Did they go along when the hand came, too?', (r, l) => {
    const B = 1, C = 2, K = 3, goes = l > 3 || r.chance(0.3), par = l > 3 ? [null, 0, 1, 0] : [null, 0, goes ? 1 : 0], v = r.int(2);
    return build(r, l, Object.assign({ par, runs: watched(r, 2).concat(before(r, B)), hold: { [B]: v }, see: { 0: NOT(v) }, quick: l < 4 && goes ? () => NOT(v) : () => v, shuffle: l > 3, d: 0.4, why: x => l > 3 ? `When ${x.N(B)} was held, ${x.N(C)} went along, ${x.N(K)} didn’t. It had only looked that way.` : goes ? `When ${x.N(B)} was held, ${x.N(C)} went along. So it goes with the hand.` : `They were always alike. But when ${x.N(B)} was held, ${x.N(C)} didn’t go along. It had only looked that way.` }, l < 4 ? ONE : {}));
  });
  add('tail', [3, 3], 'The tail doesn’t wag the dog.', (r, l) => {
    const T = 1, A = 2, par = r.pick([[null, 0, 0], [null, 2, 0]]), v = r.int(2); return build(r, l, { par, runs: watched(r, 2).concat(before(r, T)), hold: { [T]: v }, see: { [A]: NOT(v) }, one: true, quick: () => v, d: 0.5, why: x => `The hand on ${x.N(T)} moved nobody else: the tail doesn’t wag the dog. And ${x.N(0)} was always like ${x.N(A)}.` });
  });
  add('nearhand', [3, 3], 'Two hands, and it only minds one of them.', (r, l) => {
    const B = 1, C = 2, par = [null, 0, 1], v = r.int(2); return build(r, l, { par, runs: watched(r, 2).concat(before(r, B)), hold: { 0: NOT(v), [B]: v }, see: {}, one: true, quick: () => NOT(v), d: 0.6, why: x => `When ${x.N(B)} was held, ${x.N(C)} went along. So it minds the hand on ${x.N(B)}, not the one on ${x.N(0)}.` });
  });
  add('weathercock', [4, 4], 'Some hands bring wind, some only turn the weathercock: who moved when it was held?', (r, l) => {
    /* X moves nobody, Y moves D or nobody, each held alone on the tape; the next run holds both */
    const X = 1, Y = 2, D = 3, some = r.chance(0.5), par = [null, some ? r.pick([0, 2, 3]) : r.pick([0, 2]), 0, some ? 2 : 0], v = r.int(2);
    return build(r, l, { par, runs: watched(r, 2).concat(r.shuffle([...before(r, X), ...before(r, Y)])), hold: { [X]: v, [Y]: v }, see: { 0: NOT(v) }, one: true, quick: some ? () => NOT(v) : () => v, shuffle: true, d: 0.5, why: x => some ? `The hand on ${x.N(Y)} took ${x.N(D)} along, the one on ${x.N(X)} nobody. So ${x.N(D)} goes with ${x.N(Y)}.` : `Neither hand took ${x.N(D)} along. So it goes with ${x.N(0)}.` });
  });
  add('heldsilent', [4, 4], 'Somebody who is free tells you about the leader. Somebody who is held tells you only about the hand.', (r, l) => {
    const C = 1, E = 2, K = 3, under = r.chance(0.5), par = [null, r.pick([0, 2]), 0, under ? 1 : 0], v = r.int(2);
    return build(r, l, { par, runs: watched(r, 2).concat(before(r, C)), hold: { [C]: v }, see: { [E]: NOT(v) }, quick: () => v, shuffle: true, d: 0.6, why: x => `${cap(x.N(E))} is free and ${x.up(E, NOT(v))}, so ${x.N(0)} is ${x.up(0, NOT(v))}, too. ${cap(x.N(K))} ${under ? 'went along with' : 'didn’t go along with'} ${x.N(C)}.` });
  });
  add('mood', [4, 4], 'The leader does as it likes. If nobody saw it this time, nobody knows.', (r, l) => {
    const X = 1, D = 2, two = r.chance(0.5), par = two ? [null, 0, 1, 1] : [null, 0, 1, 0], R = two ? [0] : [0, 3], G = two ? [2, 3] : [D], v = r.int(2);
    return build(r, l, { par, runs: watched(r, 2).concat(before(r, X)), hold: { [X]: v }, see: {}, open: R, quick: i => G.includes(i) ? v : NOT(v), move: 'else', shuffle: true, d: 0.5, why: x => `${cap(x.L(G))} ${x.does(G, 'goes', 'go')} with the hand. The leader does as it likes, and nobody saw it this time.` });
  });
  add('eitherone', [4, 4], 'One took two others along. Which of them watches which, no run has shown.', (r, l) => {
    const M = 1, B = 2, C = 3, par = [null, 0, 1, r.pick([1, 2])], v = r.int(2);
    return build(r, l, { par, runs: watched(r, 2).concat(before(r, M)), hold: { [B]: v }, see: { 0: NOT(v) }, open: [C], quick: i => i === C ? v : NOT(v), move: 'else', shuffle: true, d: 0.7, why: x => `${cap(x.N(M))} took ${x.L([B, C])} along. Does ${x.N(C)} watch ${x.N(B)} or ${x.N(M)}? No run has shown it.` });
  });

  /* ---------- from height 5 on: a hand of one's own ---------- */
  add('tryit', [5, 5], 'They always went together. Hold the one the question is about, and see who really follows it.', (r, l) => {
    const X = 1, some = r.chance(0.72), par = tree(r, 4, p => below(p, X).length === (some ? 1 : 0)), v = r.int(2), D = par && below(par, X), R = par && others(4, 0, X, ...D); if (!par) return null;
    return build(r, l, { par, runs: watched(r, l < 2 ? 2 : 3), now: l < 2 ? NOT(v) : r.chance(0.3) ? NOT(v) : v, hold: { [X]: v }, see: { 0: NOT(v) }, need: 1, good: [X], quick: () => v, move: 'settle', d: some ? 0.4 : 0.5, why: x => D.length ? `Hold ${x.N(X)}, and ${x.L(D)} moves with it. ${cap(x.L(R))} doesn’t: it hangs on ${x.N(0)}.` : `Hold ${x.N(X)}, and nobody moves with it. All the others hang on ${x.N(0)}.` });
  });
  add('newtest', [5, 5], 'Try what you don’t know yet. What the first one moves stands on the tape already.', (r, l) => {
    const n = 5, X = 1, Z = 2, some = r.chance(0.7), par = tree(r, n, p => below(p, X).length > 0 && below(p, X).length < n - 2 && below(p, Z).length > 0 === some), v = r.int(2), x0 = r.int(2); if (!par) return null; const D = below(par, X), E = below(par, Z);
    return build(r, l, { par, runs: watched(r, 2).concat([[NOT(x0), { [X]: x0 }]]), now: r.int(2), hold: { [Z]: v }, see: { 0: NOT(v) }, need: 1, good: [Z], quick: i => i === X || D.includes(i) ? v : NOT(v), move: 'settle', shuffle: l > 2, d: E.length ? 0.5 : 0.6, why: x => `${cap(x.N(X))} was tried before, ${x.N(Z)} wasn’t. Hold ${x.N(Z)}, and ${E.length ? `${x.L(E)} ${x.does(E, 'moves', 'move')} with it, nobody else` : 'nobody moves with it'}.` });
  });
  add('newday', [5, 6], 'Another run, another mood: the one that does as it likes may stand otherwise this time.', (r, l) => {
    const n = l < 5 ? 4 : 5, X = 1, par = tree(r, n, p => { const k = below(p, X).length; return k > 0 && k < n - (l < 5 ? 1 : 2); }), v0 = r.int(2), v = l < 5 || r.chance(0.4) ? v0 : NOT(v0), u = NOT(v0); if (!par) return null; const D = below(par, X), R = others(n, X, ...D);
    return build(r, l, { par, runs: watched(r, 2).concat([[u, { [X]: v0 }]]), hold: { [X]: v }, see: {}, open: R, quick: i => D.includes(i) ? v : u, move: 'else', flip: flips(l), shuffle: l > 4, d: v === v0 ? 0.45 : 0.6, why: x => `${cap(x.L(D))} ${x.does(D, 'hangs', 'hang')} on ${x.N(X)}. All the others stand as the leader likes, and nobody saw it this time.` });
  });

  /* ---------- two stories, one tape ---------- */
  add('twoways', [5, 6], 'One moves two others. Whether one of these two hangs on the other, no run has shown.', (r, l) => {
    const n = l < 5 ? 4 : 5, M = 1, B = 2, C = 3, par = [null, 0, 1, r.pick([1, 2])].concat(n > 4 ? [r.pick([0, 0, 1])] : []), v = r.int(2), m0 = r.int(2), more = n > 4 && par[4] === 1;
    return build(r, l, { par, runs: watched(r, 2).concat([[NOT(m0), { [M]: m0 }]]), hold: { [B]: v }, see: { 0: NOT(v) }, open: more ? [C, 4] : [C], quick: i => i === C || more && i === 4 ? v : NOT(v), move: 'else', flip: flips(l), shuffle: l > 4, d: 0.5, why: x => `${cap(x.N(M))} moves ${x.L(more ? [B, C, 4] : [B, C])}. Whether ${x.N(C)} watches ${x.N(B)} or ${x.N(M)}, no run has shown.` });
  });
  add('leaf', [5, 6], 'Held, it moved nobody. That says who hangs on it, and nothing about whom it hangs on.', (r, l) => {
    const n = l < 5 ? 4 : 5, M = 1, B = 2, C = 3, par = [null, 0, 1, r.pick([1, 2])].concat(n > 4 ? [0] : []), v = r.int(2), m0 = r.int(2), c0 = r.int(2);
    return build(r, l, { par, runs: watched(r, 2).concat([[NOT(m0), { [M]: m0 }], [NOT(c0), { [C]: c0 }]]), hold: { [B]: v }, see: { 0: NOT(v) }, open: [C], quick: () => NOT(v), move: 'else', flip: flips(l), shuffle: l > 4, d: 0.6, why: x => `Held, ${x.N(C)} moved nobody. That says who watches ${x.N(C)}, not whom it watches: ${x.N(M)} or ${x.N(B)}.` });
  });
  add('between', [6, 8], 'The first moves three, the third moves the fourth. Whether the second stands between them, nobody knows.', (r, l) => {
    const E = 1, B = 2, C = 3, K = 4, par = [null, 0, 1, r.pick([1, 2]), 3], v = r.int(2), e0 = r.int(2), c0 = r.int(2);
    return build(r, l, { par, runs: watched(r, 2).concat([[NOT(e0), { [E]: e0 }], [NOT(c0), { [C]: c0 }]]), hold: { [B]: v }, see: { 0: NOT(v) }, open: [C, K], quick: i => i === C || i === K ? v : NOT(v), move: 'else', flip: flips(l), shuffle: true, d: 0.5, why: x => `${cap(x.N(E))} moves all three, ${x.N(C)} moves ${x.N(K)}. Nobody held ${x.N(B)}: ${x.N(C)} may watch it, or ${x.N(E)}.` });
  });

  /* ---------- a hand cuts the chain ---------- */
  add('chaincut', [5, 6], 'A hand in the middle cuts the chain: what comes after follows the hand. Who is the middle has to be tried.', (r, l) => {
    const n = l < 6 ? 4 : 5, B = 1, C = 2, K = 3, cut = r.chance(0.7), par = (cut ? [null, 0, 1, 2] : r.pick([[null, 0, 0, 2], [null, 3, 0, 2], [null, 2, 0, 2]])).concat(n > 4 ? [r.pick([0, 0, 1])] : []), v = r.int(2), c0 = r.int(2), D = below(par, B);
    return build(r, l, { par, runs: watched(r, 2).concat([[NOT(c0), { [C]: c0 }]]), now: r.int(2), hold: { [B]: v }, see: { 0: NOT(v) }, need: 1, good: [B], quick: () => cut ? NOT(v) : v, move: 'settle', flip: flips(l), shuffle: l > 4, d: cut ? 0.5 : 0.6, why: x => D.length ? `Hold ${x.N(B)}, and ${x.L(D)} ${x.does(D, 'moves', 'move')} with it: the hand cuts ${D.length > 1 ? 'them' : 'it'} off from ${x.N(0)}.` : `Hold ${x.N(B)}, and nobody moves with it. The others hang on ${x.N(0)} without it.` });
  });
  add('threeways', [5, 7], 'One hand splits them in two: what hangs on it follows the hand, all the others go with the leader.', (r, l) => {
    /* 0 → B → C → K, 0 → E. On the tape B alone, then B and C: B against the leader, C with it, so that this line doesn't show the next run, which holds C alone against the leader */
    const B = 1, C = 2, K = 3, E = 4, par = [null, 0, 1, 2, 0], v = r.int(2), b0 = r.int(2), b1 = r.int(2), e0 = r.int(2);
    return build(r, l, { par, runs: watched(r, 2).concat([[NOT(b0), { [B]: b0 }], [b1, { [B]: NOT(b1), [C]: b1 }]], l > 6 ? [[NOT(e0), { [K]: e0 }]] : []), hold: { [C]: v }, see: { 0: NOT(v) }, quick: () => NOT(v), flip: l < 6 ? [0, 1] : [1, 3], shuffle: true, d: 0.55, why: x => `When both were held, ${x.N(K)} hung on ${x.N(C)}, not on ${x.N(B)}. ${cap(x.L([B, E]))} hang on ${x.N(0)}.` });
  });
  add('wouldanyway', [5, 8], 'It was held, and all stood as they do anyway. That was no test: hold it the other way.', (r, l) => {
    const n = l < 7 ? 4 : 5, X = 1, turned = r.chance(1 / 3), some = r.chance(0.45), par = tree(r, n, p => turned || some ? below(p, X).length > 0 && below(p, X).length < n - 2 : !below(p, X).length), v = r.int(2); if (!par) return null; const D = below(par, X), Z = l > 5 ? r.pick(others(n, 0, X)) : null, z0 = r.int(2);
    return build(r, l, { par, runs: watched(r, 2).concat([[v, { [X]: v }]], Z !== null ? [[NOT(z0), { [Z]: z0 }]] : []), now: r.int(2), hold: { [X]: v }, see: { 0: NOT(v) }, need: 1, good: [X], quick: turned ? null : () => v, move: 'settle', law: { without: turned ? () => NOT(v) : () => v, turned }, flip: flips(l), shuffle: l > 6, d: 0.5, why: x => `When ${x.N(X)} was held, it was held where it stood anyway. Hold it the other way, and ${D.length ? `${x.L(D)} ${x.does(D, 'moves', 'move')} with it` : 'nobody moves with it'}.` });
  }, { law: { id: 'other' } });

  /* ---------- two hands ---------- */
  add('onlyhand', [7, 11], 'Somebody below the hand shows you only the hand. About the leader it says nothing.', (r, l) => {
    const B = 1, C = 2, E = 3, K = 4, par = [null, r.pick([0, 0, 4]), 1, r.pick([1, 2]), 0], v = r.int(2), b0 = r.int(2); if (par[1] === 4) par[4] = 0;
    return build(r, l, { par, runs: watched(r, 2).concat([[NOT(b0), { [B]: b0 }]]), hold: { [B]: v }, see: { [C]: v }, open: [0, K], quick: () => v, move: 'else', flip: flips(l), shuffle: true, d: 0.55, why: x => `${cap(x.N(C))} hangs on ${x.N(B)}, so it only shows the hand. Nobody saw the leader: ${x.L([0, K])} may be either.` });
  });
  add('handonit', [9, 12], 'In every run that could tell, a hand was on it as well. What it does by itself nobody has seen.', (r, l) => {
    /* held alone, C moves nobody: so K and E don’t hang on it. C itself may hang on B or not */
    const B = 1, C = 2, K = 3, E = 4, par = [null, 0, r.pick([0, 1, 3]), 1, 0], v = r.int(2), b0 = r.int(2), c0 = r.int(2), c1 = r.int(2), went = c0 === b0, T = l > 10 ? r.pick([K, E]) : null, t0 = r.int(2);
    return build(r, l, { par, runs: watched(r, 2).concat([[NOT(b0), { [B]: b0, [C]: c0 }], [NOT(c1), { [C]: c1 }]], T !== null && par[C] !== T ? [[NOT(t0), { [T]: t0 }]] : []), hold: { [B]: v }, see: { 0: NOT(v) }, open: [C], quick: i => i === K || i === C && went ? v : NOT(v), move: 'else', flip: flips(l), shuffle: true, d: went ? 0.5 : 0.6, why: x => `With ${x.N(B)}, ${x.N(C)} was held as well. So nobody saw what ${x.N(C)} does by itself. ${cap(x.N(K))} hangs on ${x.N(B)}.` });
  });
  add('whichhand', [8, 12], 'Two hands pull different ways. It followed the first, but perhaps only through the second.', (r, l) => {
    const B = 1, C = 2, K = 3, E = 4, par = [null, 0, 1, r.pick([1, 2]), 0], v = r.int(2), b0 = r.int(2), f = r.int(2);
    return build(r, l, { par, runs: watched(r, 2).concat([[NOT(b0), { [B]: b0 }]], l > 8 ? [[NOT(b0), { [E]: b0 }]] : []), hold: { [B]: v, [C]: NOT(v) }, see: { [l > 10 ? E : 0]: f }, open: [K], quick: i => i === K ? v : f, move: 'else', flip: flips(l), shuffle: true, d: 0.5, why: x => `${cap(x.N(B))} moves ${x.L([C, K])}. If ${x.N(K)} watches ${x.N(C)}, it follows the other hand. Nobody has held ${x.N(C)} yet.` });
  });
  add('twohands', [8, 10], 'Two hands, one after the other in the chain: everybody follows the hand that is nearest.', (r, l) => {
    const B = 1, C = 2, K = 3, E = 4, par = [null, 0, 1, 2, 1], v = r.int(2), b0 = r.int(2), c0 = r.int(2), f = r.int(2);
    return build(r, l, { par, runs: watched(r, 2).concat([[NOT(b0), { [B]: b0 }], [NOT(c0), { [C]: c0 }]]), hold: { [B]: v, [C]: NOT(v) }, see: { 0: f }, quick: () => v, flip: flips(l), shuffle: true, d: 0.5, why: x => `${cap(x.N(K))} moved with ${x.N(C)}, too, so the nearer hand counts: the one on ${x.N(C)}. ${cap(x.N(E))} moved only with ${x.N(B)}.` });
  });
  add('twotests', [8, 11], 'Two hands in the question: try each of them alone, then you know who follows which.', (r, l) => {
    const B = 1, C = 2, par = tree(r, 5, p => { const b = below(p, B), c = below(p, C); return c.filter(i => i !== B).length > 0 && !(b.includes(C) && c.includes(B)); }), v = r.int(2), f = l > 9 ? v : r.int(2); if (!par) return null; const D = below(par, B).filter(i => i !== C), E = below(par, C).filter(i => i !== B), near = i => { for (let k = i; k !== null; k = par[k]) if (k === B || k === C) return k; return 0; };
    return build(r, l, { par, runs: watched(r, r.range(2, 3)), now: r.int(2), hold: { [B]: v, [C]: NOT(v) }, see: { 0: f }, need: 2, good: [B, C], quick: i => D.includes(i) ? v : f, move: 'settle', flip: flips(l), d: 0.5, why: x => { const a = others(5, 0, B, C), g = [B, C, 0].map(k => a.filter(i => near(i) === k)); return `Hold each alone: then you know that ${[g[0].length ? `${x.L(g[0])} ${x.does(g[0], 'hangs', 'hang')} on ${x.N(B)}` : '', g[1].length ? `${x.L(g[1])} ${x.does(g[1], 'hangs', 'hang')} on ${x.N(C)}` : '', g[2].length ? `${x.L(g[2])} ${x.does(g[2], 'hangs', 'hang')} on neither` : ''].filter(Boolean).join(', and ')}.`; } });
  });
  add('onlytest', [9, 12], 'One test, and only one hold settles it. Look for the one whose followers the question hangs on.', (r, l) => {
    const par = tree(r, 5), two = true; if (!par)      /* always two hands: which of them was never tried is the question */ return null; const [X, Z] = r.shuffle([1, 2, 3, 4]), v = r.int(2), f = two ? r.int(2) : NOT(v), T = r.shuffle([1, 2, 3, 4]).slice(0, l > 10 ? 2 : r.range(1, 2)), hold = two ? { [X]: v, [Z]: NOT(v) } : { [X]: v };
    const runs = watched(r, 2).concat(T.map(i => { const k = r.int(2); return [NOT(k), { [i]: k }]; })), near = i => { for (let k = i; k !== null; k = par[k]) if (k === X || two && k === Z) return k; return 0; };
    if (T.includes(X) && T.includes(Z)) return null; const good = [X, Z].filter(i => !T.includes(i) && (two || i === X)); if (good.length !== 1) return null; const G = good[0], E = below(par, G), old = i => { for (let k = i; k !== null; k = par[k]) if (k !== G && (k === X || two && k === Z)) return k; return 0; };
    const val = k => k === X ? v : k === Z && two ? NOT(v) : f; return build(r, l, { par, runs, now: r.int(2), hold, see: { 0: f }, need: 1, only: 1, good: [G], quick: i => val(E.includes(i) ? old(i) : G), move: 'settle', flip: flips(l), shuffle: true, d: 0.5, why: x => { void near; return `The tape shows who hangs on ${x.L(T)}. What ${x.N(G)} moves is the only thing missing: ${E.length ? x.L(E) : 'nobody'}.`; } });
  });
  add('oppositechain', [9, 11], 'The opposite of an opposite: go along the chain step by step, beginning at the hand.', (r, l) => {
    /* 0 → A → B → C → K, and C and K always do the opposite of the one before them. On the tape A alone, then A and B: A against the leader, B with it. The next run holds B alone, A is seen, the leader is asked for: whoever copies that line gets the leader wrong */
    const A = 1, B = 2, C = 3, K = 4, par = [null, 0, 1, 2, 3], v = r.int(2), a0 = r.int(2), a1 = r.int(2), c0 = r.int(2), k0 = r.int(2), side = r.int(2), top = l > 10 || r.chance(0.5), a = r.int(2), says = (x, i) => x.opp(i, 0) ? 'opposite' : 'same';      // from height 11 on there is a third opposite, between A and the leader
    return build(r, l, { par, runs: watched(r, 2).concat([[NOT(a0), { [A]: a0 }], [a1, { [A]: NOT(a1), [B]: a1 }]], l > 9 ? [[c0, { [C]: NOT(c0) }]] : [], l > 10 ? [[k0, { [K]: NOT(k0) }]] : []), hold: { [B]: v }, see: { [A]: NOT(v) }, quick: () => NOT(v), turn: (side ? [B, K] : [C]).concat(a ? [A] : [], (top ? !a : a) ? [0] : []), shuffle: true, d: 0.55, why: x => `${cap(x.N(B))} is held ${x.up(B, v)}. ${cap(x.N(C))} does the opposite, ${x.N(K)} the opposite of ${x.N(C)}. ${cap(x.N(0))} does the ${says(x, A)} as ${x.N(A)}.`.replace('opposite as', 'opposite of') });
  });
  add('groupsheld', [10, 12], 'Two do as they like. What is seen settles its own group, what is held settles all that hangs on it.', (r, l) => {
    /* 0 leads 1 and 2, 3 leads 4 */
    const par = [null, 0, 1, null, 3], v = r.int(2), a = NOT(v), e = r.int(2), more = l < 12 ? 1 : 0;
    return tries(12, () => {
      const f = r.shuffle([[1, 1], [0, 1], [0, 0], [1, 0]]).slice(0, 2 + more), b0 = r.int(2), k0 = r.int(2), runs = f.map(x => [x, null]).concat([[[NOT(b0), r.int(2)], { 1: b0 }], [[r.int(2), NOT(k0)], { 3: k0 }]]);
      return build(r, l, { par, frees: [0, 3], runs, hold: { 1: v }, see: { 0: a, 4: e }, quick: i => i === 2 ? a : NOT(e), flip: [1, 3], shuffle: true, d: 0.6, why: x => `${cap(x.N(2))} hangs on ${x.N(1)}, so on the hand, whatever ${x.N(0)} does. ${cap(x.N(4))} is ${x.up(4, e)}, so ${x.N(3)} is ${x.up(3, e)}.` });
    });
  });

  /* ---------- the first puzzle, and the first one with a test ---------- */
  const fixed = (d, answer, why, guide) => () => { const e = Object.assign({ free: 1, tests: 0, now: null, good: [], win: '' }, TR.clone(d), { why }); return { ask: S.question(e), data: e, answer: answer.slice(), guide }; };
  P.controls = fixed({ who: ['cat', 'owl', 'frog', 'pig'], w: [null, [0, 0], [1, 0], [0, 0]], easy: 1, sure: 1, draw: [1, 1, 1, 1], tape: [{ s: [1, 1, 0, 1], h: [2] }], hold: [[1, 0]], see: [[0, 1]], ask: [2, 3] }, [0, 1], 'The arrow leads from the owl to the frog, so it goes with the hand. The pig goes with the cat.',
    [{ say: 'The frog watches the owl, and a hand holds the owl down: tap Down.', at: 'down' }, { say: 'The pig watches the cat, and the cat is up: tap Up.', at: 'up' }, { say: 'Check plays it.', at: 'main' }]);
  /* the first missing arrow, the first puzzle without arrows, and the first that can't be known: once each */
  const missing = fixed({ who: ['duck', 'bear', 'fox'], w: [null, [0, 0], [1, 0]], easy: 1, sure: 1, draw: [1, 1, 0], tape: [{ s: [1, 0, 0], h: [1] }], hold: [[1, 1]], see: [[0, 0]], ask: [2] }, [1], 'When the bear was held, the fox went along: there is the missing arrow.',
    [{ say: 'A hand held the bear down, and the fox went along. So now: tap Up.', at: 'up' }, { say: 'Check shows the missing arrow.', at: 'main' }]);
  missing.once = 'missing'; missing.when = item => !!item.data.draw && item.data.draw.includes(0); for (const id of ['nobodycares', 'lostarrow', 'wrongpal']) P.script['first_' + id] = missing;
  const bare = fixed({ who: ['mouse', 'pig', 'owl'], w: [null, [0, 0], [0, 0]], easy: 1, sure: 1, tape: [{ s: [1, 1, 1], h: [] }, { s: [0, 0, 0], h: [] }, { s: [1, 0, 1], h: [1] }], hold: [[1, 1]], see: [[0, 0]], ask: [2] }, [0], 'They were always alike. But when the pig was held, the owl didn’t go along. It had only looked that way.',
    [{ say: 'No arrows now. The owl didn’t go along with the held pig: tap Down.', at: 'down' }, { say: 'Check plays it.', at: 'main' }]);
  bare.once = 'bare'; for (const id of ['together', 'tail', 'nearhand']) P.script['first_' + id] = bare;
  const unknown = fixed({ who: ['fox', 'cat', 'bear'], w: [null, [0, 0], [1, 0]], easy: 1, tape: [{ s: [1, 1, 1], h: [] }, { s: [0, 0, 0], h: [] }, { s: [1, 0, 0], h: [1] }], hold: [[1, 1]], see: [], ask: [0, 2] }, ['?', 1], 'The bear goes with the hand. The leader does as it likes, and nobody saw it this time.',
    [{ say: 'The fox leads. Nobody sees it this time: tap Can’t be known.', at: 'unk' }, { say: 'The bear went along with the cat: tap Up.', at: 'up' }, { say: 'Check shows both ways.', at: 'main' }]);
  unknown.once = 'unknown'; for (const id of ['mood', 'eitherone']) P.script['first_' + id] = unknown;
  const hold1 = fixed({ who: ['duck', 'mouse', 'bear', 'pig'], w: [null, [0, 0], [1, 0], [0, 0]], tape: [{ s: [1, 1, 1, 1], h: [] }, { s: [0, 0, 0, 0], h: [] }], hold: [[1, 0]], see: [[0, 1]], ask: [2, 3], tests: 1, now: [1, 1, 1, 1], good: [1] }, [0, 1], 'Hold the mouse, and the bear moves with it. The pig doesn’t: it hangs on the duck.',
[{ say: 'Who goes with the mouse? Nobody has held it yet. Tap it.', at: 'n1' }, { say: 'It is chosen. This button holds it down for one run.', at: 'hold' }, { say: 'Your run: the bear went down, too, the pig didn’t. Tap Answer.', at: 'main' }, { say: 'The next run holds the mouse down again. So the bear: tap Down.', at: 'down' }, { say: 'The pig goes with the duck: tap Up.', at: 'up' }, { say: 'Now Check.', at: 'main' }]);
  hold1.once = 'hold'; for (const id of ['tryit', 'newtest']) P.script['first_' + id] = hold1;      // nobody does the opposite in these two, and they are the first with tests
  /* the other ideas with tests: a hand of one's own, and somebody who does the opposite */
  const hold2 = fixed({ who: ['duck', 'owl', 'mouse', 'frog'], w: [null, [0, 0], [1, 1], [0, 1]], tape: [{ s: [1, 1, 0, 0], h: [] }, { s: [0, 0, 1, 1], h: [] }], hold: [[1, 0]], see: [[0, 1]], ask: [2, 3], tests: 1, now: [1, 1, 0, 0], good: [1] }, [1, 0], 'Hold the owl, and the mouse moves with it. The frog doesn’t: it hangs on the duck.',
    [{ say: 'Who hangs on the owl? Nobody has held it yet. Tap it.', at: 'n1' }, { say: 'It is chosen. This button holds it down for one run.', at: 'hold' }, { say: 'Owl down, and the mouse went up: always the opposite. Tap Answer.', at: 'main' }, { say: 'The next run holds the owl down again. So the mouse: tap Up.', at: 'up' }, { say: 'The frog always does the opposite of the duck: tap Down.', at: 'down' }, { say: 'Now Check.', at: 'main' }]);
  hold2.once = 'hold2'; for (const id of ['chaincut', 'wouldanyway', 'twotests', 'onlytest']) P.script['first_' + id] = hold2;
  /* the first "always the opposite", once, right before a puzzle in which somebody does it */
  const against = fixed({ who: ['pig', 'owl', 'mouse'], w: [null, [0, 1], [1, 1]], tape: [{ s: [1, 0, 1], h: [] }, { s: [0, 1, 0], h: [] }, { s: [1, 1, 0], h: [1] }], hold: [[1, 0]], see: [[0, 0]], ask: [2] }, [1], 'Whenever the owl is up, the mouse is down, also under the hand. Now the owl is held down, so the mouse is up.',
    [{ say: 'New: the mouse always does the opposite of the owl. So tap Up.', at: 'up' }, { say: 'Check plays the next run.', at: 'main' }]);
  against.once = 'opposite'; against.when = item => / or always the opposite/.test(S.RULE(item.data));
  for (const i of I) if (i.lv[1] > 4 && !P.script['first_' + i.id]) P.script['first_' + i.id] = against;

  /* ---------- Show me ---------- */
  const fit = (at, ...l) => { const say = l.find(x => x && x.split(/\s+/).length <= 16); return say ? { at, say } : null; };
  TR.helps.setseen = {
    ask: 'fits', kind: 'What changes because of the hand? And what stays as it was?', kinds: { settle: 'What would you see if the others didn’t go with the held one?' },      // no other question where it can't be known: it would give that away
    where(it, w) {
      const d = it.data, fed = w ? w.fed : [], tape = S.tapeOf(d, fed), H = d.hold.map(x => x[0]), k = tape.findIndex(q => q.h.some(i => H.includes(i)));
      if (d.draw) { const x = d.ask[0], z = d.draw.indexOf(0); return z < 0 ? fit('p' + x, `Where does the arrow to ${nm(d, x)} come from? What does that one do?`) : fit('t0', `Here ${nm(d, tape[0].h[0])} was held. Did ${nm(d, z)} go along?`); }
      if (d.tests) { const g = d.good.find(i => !fed.includes(i)); if (g === undefined) { const t = tape.length - 1; return fit('t' + t, `Here ${nm(d, tape[t].h[0])} was held. Who moved with it?`); } const h = H.find(i => !tape.some(q => q.h.includes(i))); return h !== undefined ? fit(w && w.mode === 'ask' ? 'next' : 'p' + h, `The next run holds ${nm(d, h)}. Was it ever held on the tape?`) : fit('t' + k, `Here ${nm(d, H.find(i => tape[k].h.includes(i)))} was held. Did anything change that wouldn’t have changed anyway?`); }
      if (k >= 0 && tape[k].h.length > 1) return fit('t' + k, `Here ${names(d, tape[k].h)} were held. What would they have done by themselves?`);
      if (k >= 0) { const i = H.find(j => tape[k].h.includes(j)); return fit('t' + k, `Here ${nm(d, i)} was held. Who moved with it, and who didn’t?`); }
      const t = tape.findIndex(q => q.h.length); return t >= 0 ? fit('t' + t, `Here ${names(d, tape[t].h)} was held. Who moved with it, and who didn’t?`) : null;
    },
    decided(it) {
      const d = it.data, x = it.trap && P.refuted(it, it.trap.answer); if (!x || x.at[0] !== 't') return null; const k = +x.at.slice(1), q = S.tapeOf(d, d.good)[k]; if (!q.h.length || d.tests) return null; return fit(x.at, `Here ${names(d, q.h)} was held. That rules the quick answer out.`);
    }
  };
  void solve; void marksOf; void test; void and; void it_;
})();
