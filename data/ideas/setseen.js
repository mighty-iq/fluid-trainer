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
    if (l < 5) { d.easy = 1; if (l < 4) d.sure = 1; if (l < 2 || l < 3 && !o.loose) d.known = 1; else if (l < 3) d.maybe = [at(o.loose[0]), ...[at(o.par[o.loose[0]]), at(o.loose[1])].sort((a, b) => a - b)];
      if (l === 3) d.plays = 1; if (l > 2) d.trees = r.shuffle([o.par, ...o.trees.slice(0, l - 2)]).map(p => { const t = Array(n).fill(null); p.forEach((q, i) => { if (q !== null) t[at(i)] = [at(q), 0]; }); return t; }); }
    d.ask = seq(n).filter(i => !d.hold.concat(d.see).some(x => x[0] === i)); if (!o.now && o.now !== 0) d.now = null; if (!solve(d, []).W.length) return null;
    if (d.trees) { const fit = d.trees.filter(t => S.rules(d, t) < 0).length, say = d.trees.map(t => S.says(d, t)); if (fit !== ((o.open || []).length || o.agree ? 2 : 1) || say.some(x => x.length !== 1) || new Set(say.map(x => d.ask.map(i => x[0].s[i]).join())).size < 2) return null; }      // one tree is left, or two that say different things (or, agree, the same); and one can read the next run off each of them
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

  /* ---------- heights 1 and 2: the tree is drawn. The one line on the tape shows once what a hand does, on somebody else ---------- */
  const ONE = { one: true }, before = (r, X) => { const v = r.int(2); return [[NOT(v), { [X]: v }]]; };
  add('arrows', [1, 1], 'The hand moves the ones below it. The others don’t notice.', (r, l) => {
    const B = 1, D = 2, E = 3, par = [null, 0, 1, 0], v = r.int(2); return build(r, l, { par, runs: before(r, r.pick([0, 0, D, E])), hold: { [B]: v }, see: { 0: NOT(v) }, quick: () => v, d: 0.4, why: x => `A hand holds ${x.N(B)}, and ${x.N(D)} copies it. ${cap(x.N(E))} copies ${x.N(0)}.` });
  });
  add('nobodycares', [1, 2], 'A hand grabs somebody nobody copies. Much ado, and nobody cares.', (r, l) => {
    /* 1 is held and nobody copies it; on height 2 it isn't known whether 3 copies 2 or 1, and the tape shows that it is 2 */
    const L = 1, B = 2, Z = 3, par = [null, r.pick(l < 2 ? [0, 2, 3] : [0, 2]), 0, 2], v = r.int(2); return build(r, l, { par, loose: l < 2 ? null : [Z, L], runs: before(r, l < 2 ? Z : B), hold: { [L]: v }, see: { 0: NOT(v) }, quick: () => v, d: 0.3, why: x => `${l < 2 ? '' : `Before, ${x.N(Z)} copied ${x.N(B)}. `}Nobody copies ${x.N(L)}. The hand holds it ${x.up(L, v)}, and nobody cares.` });
  });
  add('boss', [1, 1], 'A hand holds even the one on top. Whoever copies somebody else in a hand’s grip doesn’t care.', (r, l) => {
    const B = 1, D = 2, E = 3, par = [null, 0, 1, 0], v = r.int(2); return build(r, l, { par, runs: before(r, r.pick([0, 0, D, E])), hold: { 0: v, [B]: NOT(v) }, see: {}, quick: () => v, d: 0.6, why: x => `${cap(x.N(E))} copies ${x.N(0)}, held ${x.up(0, v)}. ${cap(x.N(D))} copies ${x.N(B)}, held ${x.up(B, NOT(v))}.` });
  });
  add('lostarrow', [2, 2], 'One could stand in two places. Whom did it copy when the hand came?', (r, l) => {
    const B = 1, C = 2, X = 3, par = [null, 0, 1, 2], v = r.int(2); return build(r, l, { par, loose: [X, 0], runs: before(r, C), hold: { [B]: v }, see: { 0: NOT(v) }, quick: i => i === X ? NOT(v) : v, d: 0.6, why: x => `Before, ${x.N(X)} copied ${x.N(C)}, so it stands below it. And ${x.N(C)} copies ${x.N(B)}, held ${x.up(B, v)}.` });
  });
  add('wrongpal', [2, 2], 'It could stand in two places. The hand came to one of them, and it didn’t care.', (r, l) => {
    const B = 1, C = 2, X = 3, par = [null, 0, 1, 0], v = r.int(2); return build(r, l, { par, loose: [X, B], runs: before(r, B), hold: { [B]: v }, see: { 0: NOT(v) }, quick: () => v, d: 0.5, why: x => `Before, ${x.N(X)} didn’t copy ${x.N(B)}, so it stands below ${x.N(0)}. ${cap(x.N(C))} copies ${x.N(B)}, held ${x.up(B, v)}.` });
  });

  /* ---------- height 3: one of two small trees, three animals, one run with a hand · height 4: one of three, four animals ---------- */
  add('together', [3, 4], 'They were always alike. Whom did they copy when the hand came?', (r, l) => {
    const B = 1, C = 2, K = 3, goes = l > 3 || r.chance(0.3), fan = [null, 0, 0], chain = [null, 0, 1], par = l > 3 ? [null, 0, 1, 0] : goes ? chain : fan, v = r.int(2);
    return build(r, l, Object.assign({ par, trees: l > 3 ? [[null, 0, 1, 1], r.pick([[null, 0, 0, 1], [null, 0, 0, 0]])] : [goes ? fan : chain], runs: watched(r, 2).concat(before(r, B)), hold: { [B]: v }, see: { 0: NOT(v) }, quick: l < 4 && goes ? () => NOT(v) : () => v, shuffle: l > 3, d: 0.4, why: x => l > 3 ? `When ${x.N(B)} was held, ${x.N(C)} copied it, ${x.N(K)} didn’t. So ${x.N(K)} copies ${x.N(0)}.` : goes ? `When ${x.N(B)} was held, ${x.N(C)} copied it. So ${x.N(C)} stands below ${x.N(B)}.` : `When ${x.N(B)} was held, ${x.N(C)} didn’t copy it. So ${x.N(C)} copies ${x.N(0)}.` }, l < 4 ? ONE : {}));
  });
  add('tail', [3, 3], 'The last one in the row moves nobody.', (r, l) => {
    const T = 1, A = 2, par = r.pick([[null, 0, 0], [null, 2, 0]]), v = r.int(2); return build(r, l, { par, trees: [[1, 2, null]], runs: watched(r, 2).concat(before(r, T)), hold: { [T]: v }, see: { [A]: NOT(v) }, one: true, quick: () => v, d: 0.5, why: x => `When ${x.N(T)} was held, nobody copied it, so nobody stands below it. And ${x.N(A)} copies ${x.N(0)}.` });
  });
  add('nearhand', [3, 3], 'Two hands, and it only minds one of them.', (r, l) => {
    const B = 1, C = 2, par = [null, 0, 1], v = r.int(2); return build(r, l, { par, trees: [[null, 0, 0]], runs: watched(r, 2).concat(before(r, B)), hold: { 0: NOT(v), [B]: v }, see: {}, one: true, quick: () => NOT(v), d: 0.6, why: x => `When ${x.N(B)} was held, ${x.N(C)} copied it. So ${x.N(C)} copies ${x.N(B)}, not ${x.N(0)}.` });
  });
  add('weathercock', [4, 4], 'Some hands bring wind, some only turn the weathercock: who moved when it was held?', (r, l) => {
    /* X moves nobody, Y moves D or nobody, each held alone on the tape; the next run holds both */
    const X = 1, Y = 2, D = 3, some = r.chance(0.5), t = p => [null, 0, 0, p], v = r.int(2);
    return build(r, l, { par: t(some ? 2 : 0), trees: some ? [t(0), t(1)] : [t(1), t(2)], runs: watched(r, 2).concat(r.shuffle([...before(r, X), ...before(r, Y)])), hold: { [X]: v, [Y]: v }, see: { 0: NOT(v) }, one: true, quick: some ? () => NOT(v) : () => v, shuffle: true, d: 0.5, why: x => some ? `Before, ${x.N(D)} copied ${x.N(Y)} and not ${x.N(X)}. So it stands below ${x.N(Y)}.` : `Before, ${x.N(D)} copied neither ${x.N(X)} nor ${x.N(Y)}. So it stands below ${x.N(0)}.` });
  });
  add('heldsilent', [4, 4], 'Somebody who is free tells you about the one above. Somebody who is held tells you only about the hand.', (r, l) => {
    const C = 1, E = 2, K = 3, under = r.chance(0.5), v = r.int(2);
    return build(r, l, { par: [null, 0, 0, under ? 1 : 0], trees: [[1, 2, null, 1], [null, 0, 0, under ? 0 : 1]], runs: watched(r, 2).concat(before(r, C)), hold: { [C]: v }, see: { [E]: NOT(v) }, quick: () => v, shuffle: true, d: 0.6, why: x => `${cap(x.N(E))} copies ${x.N(0)}, so both are ${x.up(0, NOT(v))}. ${cap(x.N(K))} ${under ? 'copied' : 'didn’t copy'} ${x.N(C)} before.` });
  });
  add('nevertried', [4, 4], 'Nobody ever held this one. What do the trees that are left say about it?', (r, l) => {
    const B = 1, C = 2, K = 3, t = p => [null, 0, 0, p], p = r.int(2), v = r.int(2);
    /* one in three: nobody ever held B, and where B itself stands is open, but in both trees that are left K is below it */
    if (r.chance(1 / 3)) { const two = r.shuffle([[null, 0, 0, 1], [null, 2, 0, 1]]); return build(r, l, { par: two[0], trees: [two[1], [null, 0, 3, 0]], agree: true, runs: watched(r, 2).concat(before(r, K)), hold: { [B]: v }, see: { 0: NOT(v) }, quick: i => i === K ? '?' : NOT(v), shuffle: true, d: 0.6, why: x => `Nobody ever held ${x.N(B)}, but in both trees that are left ${x.N(K)} stands below it. So ${x.N(K)} copies the hand.` }); }
    return build(r, l, { par: t(p), trees: [t(1 - p), t(2)], runs: watched(r, 2).concat(before(r, C)), hold: { [B]: v }, see: { 0: NOT(v) }, open: [K], quick: i => i === K ? v : NOT(v), move: 'else', shuffle: true, d: 0.5, why: x => `Nobody ever held ${x.N(B)}. So two trees are left: ${x.N(K)} copies ${x.N(B)} or ${x.N(0)}.` });
  });
  add('eitherone', [4, 4], 'One moved two others. Which of them copies which, no run has shown.', (r, l) => {
    const M = 1, B = 2, C = 3, t = p => [null, 0, 1, p], p = r.pick([1, 2]), v = r.int(2);
    /* one in three: the hand comes to C, and wherever C stands, nobody is below it */
    if (r.chance(1 / 3)) return build(r, l, { par: t(p), trees: [t(3 - p), [null, 0, 3, 0]], agree: true, runs: watched(r, 2).concat(before(r, M)), hold: { [C]: v }, see: { 0: NOT(v) }, quick: i => i === B ? '?' : NOT(v), shuffle: true, d: 0.7, why: x => `Nobody ever held ${x.N(C)}, but in both trees that are left nobody stands below it. So ${x.N(B)} copies ${x.N(M)}.` });
    return build(r, l, { par: t(p), trees: [t(3 - p), t(0)], runs: watched(r, 2).concat(before(r, M)), hold: { [B]: v }, see: { 0: NOT(v) }, open: [C], quick: i => i === C ? v : NOT(v), move: 'else', shuffle: true, d: 0.7, why: x => `Two trees are left: ${x.N(C)} copies ${x.N(B)} or ${x.N(M)}. No run has shown which.` });
  });

  /* ---------- from height 5 on: a hand of one's own ---------- */
  add('tryit', [5, 5], 'They always went together. Hold the one the question is about, and see who really follows it.', (r, l) => {
    const X = 1, some = r.chance(0.72), par = tree(r, 4, p => below(p, X).length === (some ? 1 : 0)), v = r.int(2), D = par && below(par, X), R = par && others(4, 0, X, ...D); if (!par) return null;
    return build(r, l, { par, runs: watched(r, l < 2 ? 2 : 3), now: l < 2 ? NOT(v) : r.chance(0.3) ? NOT(v) : v, hold: { [X]: v }, see: { 0: NOT(v) }, need: 1, good: [X], quick: () => v, move: 'settle', d: some ? 0.4 : 0.5, why: x => D.length ? `Hold ${x.N(X)}, and ${x.L(D)} moves with it, so it’s below ${x.N(X)}. ${cap(x.L(R))} doesn’t: it isn’t.` : `Hold ${x.N(X)}, and nobody moves with it. So nobody is below it.` });
  });
  add('newtest', [5, 5], 'Try what you don’t know yet. What the first one moves stands on the tape already.', (r, l) => {
    const n = 5, X = 1, Z = 2, some = r.chance(0.7), par = tree(r, n, p => below(p, X).length > 0 && below(p, X).length < n - 2 && below(p, Z).length > 0 === some), v = r.int(2), x0 = r.int(2); if (!par) return null; const D = below(par, X), E = below(par, Z);
    return build(r, l, { par, runs: watched(r, 2).concat([[NOT(x0), { [X]: x0 }]]), now: r.int(2), hold: { [Z]: v }, see: { 0: NOT(v) }, need: 1, good: [Z], quick: i => i === X || D.includes(i) ? v : NOT(v), move: 'settle', shuffle: l > 2, d: E.length ? 0.5 : 0.6, why: x => `${cap(x.N(X))} was tried before, ${x.N(Z)} wasn’t. Hold ${x.N(Z)}, and ${E.length ? `${x.L(E)} ${x.does(E, 'moves', 'move')} with it, nobody else` : 'nobody moves with it'}.` });
  });
  add('newday', [5, 6], 'Another run, another mood: the one that does as it likes may stand otherwise this time.', (r, l) => {
    const n = l < 5 ? 4 : 5, X = 1, par = tree(r, n, p => { const k = below(p, X).length; return k > 0 && k < n - (l < 5 ? 1 : 2); }), v0 = r.int(2), v = l < 5 || r.chance(0.4) ? v0 : NOT(v0), u = NOT(v0); if (!par) return null; const D = below(par, X), R = others(n, X, ...D);
    return build(r, l, { par, runs: watched(r, 2).concat([[u, { [X]: v0 }]]), hold: { [X]: v }, see: {}, open: R, quick: i => D.includes(i) ? v : u, move: 'else', flip: flips(l), shuffle: l > 4, d: v === v0 ? 0.45 : 0.6, why: x => `${cap(x.L(D))} ${x.does(D, 'is', 'are')} below ${x.N(X)}. The one on top could be up or down now, and the others with it.` });
  });

  /* ---------- two stories, one tape ---------- */
  add('twoways', [5, 6], 'One moves two others. Whether one of these two hangs on the other, no run has shown.', (r, l) => {
    const n = l < 5 ? 4 : 5, M = 1, B = 2, C = 3, par = [null, 0, 1, r.pick([1, 2])].concat(n > 4 ? [r.pick([0, 0, 1])] : []), v = r.int(2), m0 = r.int(2), more = n > 4 && par[4] === 1;
    return build(r, l, { par, runs: watched(r, 2).concat([[NOT(m0), { [M]: m0 }]]), hold: { [B]: v }, see: { 0: NOT(v) }, open: more ? [C, 4] : [C], quick: i => i === C || more && i === 4 ? v : NOT(v), move: 'else', flip: flips(l), shuffle: l > 4, d: 0.5, why: x => `${cap(x.N(M))} moves ${x.L(more ? [B, C, 4] : [B, C])}. Whether ${x.N(C)} is right below ${x.N(B)} or ${x.N(M)}, no run has shown.` });
  });
  add('leaf', [5, 6], 'Held, it moved nobody. That says who hangs on it, and nothing about whom it hangs on.', (r, l) => {
    const n = l < 5 ? 4 : 5, M = 1, B = 2, C = 3, par = [null, 0, 1, r.pick([1, 2])].concat(n > 4 ? [0] : []), v = r.int(2), m0 = r.int(2), c0 = r.int(2);
    return build(r, l, { par, runs: watched(r, 2).concat([[NOT(m0), { [M]: m0 }], [NOT(c0), { [C]: c0 }]]), hold: { [B]: v }, see: { 0: NOT(v) }, open: [C], quick: () => NOT(v), move: 'else', flip: flips(l), shuffle: l > 4, d: 0.6, why: x => `Held, ${x.N(C)} moved nobody. That says who is below ${x.N(C)}, not who is above: ${x.N(M)} or ${x.N(B)}.` });
  });
  add('between', [6, 8], 'The first moves three, the third moves the fourth. Whether the second stands between them, nobody knows.', (r, l) => {
    const E = 1, B = 2, C = 3, K = 4, par = [null, 0, 1, r.pick([1, 2]), 3], v = r.int(2), e0 = r.int(2), c0 = r.int(2);
    return build(r, l, { par, runs: watched(r, 2).concat([[NOT(e0), { [E]: e0 }], [NOT(c0), { [C]: c0 }]]), hold: { [B]: v }, see: { 0: NOT(v) }, open: [C, K], quick: i => i === C || i === K ? v : NOT(v), move: 'else', flip: flips(l), shuffle: true, d: 0.5, why: x => `${cap(x.N(E))} moves all three, ${x.N(C)} moves ${x.N(K)}. Nobody held ${x.N(B)}: ${x.N(C)} may be right below it, or below ${x.N(E)}.` });
  });

  /* ---------- a hand cuts the chain ---------- */
  add('chaincut', [5, 6], 'A hand in the middle cuts the chain: what comes after follows the hand. Who is the middle has to be tried.', (r, l) => {
    const n = l < 6 ? 4 : 5, B = 1, C = 2, K = 3, cut = r.chance(0.7), par = (cut ? [null, 0, 1, 2] : r.pick([[null, 0, 0, 2], [null, 3, 0, 2], [null, 2, 0, 2]])).concat(n > 4 ? [r.pick([0, 0, 1])] : []), v = r.int(2), c0 = r.int(2), D = below(par, B);
    return build(r, l, { par, runs: watched(r, 2).concat([[NOT(c0), { [C]: c0 }]]), now: r.int(2), hold: { [B]: v }, see: { 0: NOT(v) }, need: 1, good: [B], quick: () => cut ? NOT(v) : v, move: 'settle', flip: flips(l), shuffle: l > 4, d: cut ? 0.5 : 0.6, why: x => D.length ? `Hold ${x.N(B)}, and ${x.L(D)} ${x.does(D, 'moves', 'move')} with it: the hand cuts ${D.length > 1 ? 'them' : 'it'} off from ${x.N(0)}.` : `Hold ${x.N(B)}, and nobody moves with it. So nobody is below it.` });
  });
  add('threeways', [5, 7], 'One hand splits them in two: what hangs on it follows the hand, all the others go with the leader.', (r, l) => {
    /* 0 → B → C → K, 0 → E. On the tape B alone, then B and C: B against the leader, C with it, so that this line doesn't show the next run, which holds C alone against the leader */
    const B = 1, C = 2, K = 3, E = 4, par = [null, 0, 1, 2, 0], v = r.int(2), b0 = r.int(2), b1 = r.int(2), e0 = r.int(2);
    return build(r, l, { par, runs: watched(r, 2).concat([[NOT(b0), { [B]: b0 }], [b1, { [B]: NOT(b1), [C]: b1 }]], l > 6 ? [[NOT(e0), { [K]: e0 }]] : []), hold: { [C]: v }, see: { 0: NOT(v) }, quick: () => NOT(v), flip: l < 6 ? [0, 1] : [1, 3], shuffle: true, d: 0.55, why: x => `When both were held, ${x.N(K)} minded ${x.N(C)}, not ${x.N(B)}. Below ${x.N(C)} there is only ${x.N(K)}.` });
  });
  add('wouldanyway', [5, 8], 'It was held, and all stood as they do anyway. That was no test: hold it the other way.', (r, l) => {
    const n = l < 7 ? 4 : 5, X = 1, turned = r.chance(1 / 3), some = r.chance(0.45), par = tree(r, n, p => turned || some ? below(p, X).length > 0 && below(p, X).length < n - 2 : !below(p, X).length), v = r.int(2); if (!par) return null; const D = below(par, X), Z = l > 5 ? r.pick(others(n, 0, X)) : null, z0 = r.int(2);
    return build(r, l, { par, runs: watched(r, 2).concat([[v, { [X]: v }]], Z !== null ? [[NOT(z0), { [Z]: z0 }]] : []), now: r.int(2), hold: { [X]: v }, see: { 0: NOT(v) }, need: 1, good: [X], quick: turned ? null : () => v, move: 'settle', law: { without: turned ? () => NOT(v) : () => v, turned }, flip: flips(l), shuffle: l > 6, d: 0.5, why: x => `When ${x.N(X)} was held, it was held where it stood anyway. Hold it the other way, and ${D.length ? `${x.L(D)} ${x.does(D, 'moves', 'move')} with it` : 'nobody moves with it'}.` });
  }, { law: { id: 'other' } });

  /* ---------- two hands ---------- */
  add('onlyhand', [7, 11], 'Somebody below the hand shows you only the hand. About the leader it says nothing.', (r, l) => {
    const B = 1, C = 2, E = 3, K = 4, par = [null, r.pick([0, 0, 4]), 1, r.pick([1, 2]), 0], v = r.int(2), b0 = r.int(2); if (par[1] === 4) par[4] = 0;
    return build(r, l, { par, runs: watched(r, 2).concat([[NOT(b0), { [B]: b0 }]]), hold: { [B]: v }, see: { [C]: v }, open: [0, K], quick: () => v, move: 'else', flip: flips(l), shuffle: true, d: 0.55, why: x => `${cap(x.N(C))} is below ${x.N(B)}, so it only shows the hand. ${cap(x.L([0, K]))} are free, and nobody sees them.` });
  });
  add('handonit', [9, 12], 'In every run that could tell, a hand was on it as well. What it does by itself nobody has seen.', (r, l) => {
    /* held alone, C moves nobody: so K and E don’t hang on it. C itself may hang on B or not */
    const B = 1, C = 2, K = 3, E = 4, par = [null, 0, r.pick([0, 1, 3]), 1, 0], v = r.int(2), b0 = r.int(2), c0 = r.int(2), c1 = r.int(2), went = c0 === b0, T = l > 10 ? r.pick([K, E]) : null, t0 = r.int(2);
    return build(r, l, { par, runs: watched(r, 2).concat([[NOT(b0), { [B]: b0, [C]: c0 }], [NOT(c1), { [C]: c1 }]], T !== null && par[C] !== T ? [[NOT(t0), { [T]: t0 }]] : []), hold: { [B]: v }, see: { 0: NOT(v) }, open: [C], quick: i => i === K || i === C && went ? v : NOT(v), move: 'else', flip: flips(l), shuffle: true, d: went ? 0.5 : 0.6, why: x => `With ${x.N(B)}, ${x.N(C)} was held as well. So nobody saw what ${x.N(C)} does by itself. ${cap(x.N(K))} is below ${x.N(B)}.` });
  });
  add('whichhand', [8, 12], 'Two hands pull different ways. It followed the first, but perhaps only through the second.', (r, l) => {
    const B = 1, C = 2, K = 3, E = 4, par = [null, 0, 1, r.pick([1, 2]), 0], v = r.int(2), b0 = r.int(2), f = r.int(2);
    return build(r, l, { par, runs: watched(r, 2).concat([[NOT(b0), { [B]: b0 }]], l > 8 ? [[NOT(b0), { [E]: b0 }]] : []), hold: { [B]: v, [C]: NOT(v) }, see: { [l > 10 ? E : 0]: f }, open: [K], quick: i => i === K ? v : f, move: 'else', flip: flips(l), shuffle: true, d: 0.5, why: x => `${cap(x.N(B))} moves ${x.L([C, K])}. If ${x.N(K)} is below ${x.N(C)}, it minds the other hand. Nobody held ${x.N(C)} yet.` });
  });
  add('twohands', [8, 10], 'Two hands, one after the other in the chain: everybody follows the hand that is nearest.', (r, l) => {
    const B = 1, C = 2, K = 3, E = 4, par = [null, 0, 1, 2, 1], v = r.int(2), b0 = r.int(2), c0 = r.int(2), f = r.int(2);
    return build(r, l, { par, runs: watched(r, 2).concat([[NOT(b0), { [B]: b0 }], [NOT(c0), { [C]: c0 }]]), hold: { [B]: v, [C]: NOT(v) }, see: { 0: f }, quick: () => v, flip: flips(l), shuffle: true, d: 0.5, why: x => `${cap(x.N(K))} moved with ${x.N(C)}, too, so the nearer hand counts: the one on ${x.N(C)}. ${cap(x.N(E))} moved only with ${x.N(B)}.` });
  });
  add('twotests', [8, 11], 'Two hands in the question: try each of them alone, then you know who follows which.', (r, l) => {
    const B = 1, C = 2, par = tree(r, 5, p => { const b = below(p, B), c = below(p, C); return c.filter(i => i !== B).length > 0 && !(b.includes(C) && c.includes(B)); }), v = r.int(2), f = l > 9 ? v : r.int(2); if (!par) return null; const D = below(par, B).filter(i => i !== C), E = below(par, C).filter(i => i !== B), near = i => { for (let k = i; k !== null; k = par[k]) if (k === B || k === C) return k; return 0; };
    return build(r, l, { par, runs: watched(r, r.range(2, 3)), now: r.int(2), hold: { [B]: v, [C]: NOT(v) }, see: { 0: f }, need: 2, good: [B, C], quick: i => D.includes(i) ? v : f, move: 'settle', flip: flips(l), d: 0.5, why: x => { const a = others(5, 0, B, C), g = [B, C, 0].map(k => a.filter(i => near(i) === k)); return `Hold each alone: then you know that ${[g[0].length ? `${x.L(g[0])} ${x.does(g[0], 'is', 'are')} below ${x.N(B)}` : '', g[1].length ? `${x.L(g[1])} ${x.does(g[1], 'is', 'are')} below ${x.N(C)}` : '', g[2].length ? `${x.L(g[2])} ${x.does(g[2], 'is', 'are')} below neither` : ''].filter(Boolean).join(', and ')}.`; } });
  });
  add('onlytest', [9, 12], 'One test, and only one hold settles it. Look for the one whose followers the question hangs on.', (r, l) => {
    const par = tree(r, 5), two = true; if (!par)      /* always two hands: which of them was never tried is the question */ return null; const [X, Z] = r.shuffle([1, 2, 3, 4]), v = r.int(2), f = two ? r.int(2) : NOT(v), T = r.shuffle([1, 2, 3, 4]).slice(0, l > 10 ? 2 : r.range(1, 2)), hold = two ? { [X]: v, [Z]: NOT(v) } : { [X]: v };
    const runs = watched(r, 2).concat(T.map(i => { const k = r.int(2); return [NOT(k), { [i]: k }]; })), near = i => { for (let k = i; k !== null; k = par[k]) if (k === X || two && k === Z) return k; return 0; };
    if (T.includes(X) && T.includes(Z)) return null; const good = [X, Z].filter(i => !T.includes(i) && (two || i === X)); if (good.length !== 1) return null; const G = good[0], E = below(par, G), old = i => { for (let k = i; k !== null; k = par[k]) if (k !== G && (k === X || two && k === Z)) return k; return 0; };
    const val = k => k === X ? v : k === Z && two ? NOT(v) : f; return build(r, l, { par, runs, now: r.int(2), hold, see: { 0: f }, need: 1, only: 1, good: [G], quick: i => val(E.includes(i) ? old(i) : G), move: 'settle', flip: flips(l), shuffle: true, d: 0.5, why: x => { void near; return `The tape shows who is below ${x.L(T)}. What ${x.N(G)} moves is the only thing missing: ${E.length ? x.L(E) : 'nobody'}.`; } });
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
      return build(r, l, { par, frees: [0, 3], runs, hold: { 1: v }, see: { 0: a, 4: e }, quick: i => i === 2 ? a : NOT(e), flip: [1, 3], shuffle: true, d: 0.6, why: x => `${cap(x.N(2))} is below ${x.N(1)}, so it minds the hand, whatever ${x.N(0)} does. ${cap(x.N(4))} is ${x.up(4, e)}, so ${x.N(3)} is ${x.up(3, e)}.` });
    });
  });

  /* ---------- the first puzzle, and the first one with a test ---------- */
  const fixed = (d, answer, why, guide) => () => { const e = Object.assign({ free: 1, tests: 0, now: null, good: [], win: '' }, TR.clone(d), { why }); return { ask: S.question(e), data: e, answer: answer.slice(), guide }; };
  P.controls = fixed({ who: ['pig', 'cat', 'owl', 'frog'], w: [[1, 0], null, [1, 0], [2, 0]], easy: 1, sure: 1, known: 1, tape: [{ s: [1, 1, 1, 0], h: [3] }], hold: [[2, 0]], see: [[1, 1]], ask: [0, 3] }, [1, 0], 'The pig copies the cat. A hand holds the owl, and the frog copies it.',
    [{ say: 'The pig stands below the cat, so it copies the cat: tap Up.', at: 'up' }, { say: 'A hand holds the owl: it can’t copy. The frog copies it: tap Down.', at: 'down' }, { say: 'Check plays it.', at: 'main' }]);
  /* the first one that could stand in two places, the first small trees, and the first that can't be known: once each */
  const two = fixed({ who: ['duck', 'bear', 'fox'], w: [null, [0, 0], [1, 0]], easy: 1, sure: 1, maybe: [2, 0, 1], tape: [{ s: [1, 0, 0], h: [1] }], hold: [[1, 1]], see: [[0, 0]], ask: [2] }, [1], 'When the bear was held, the fox copied it. So the fox stands below the bear.',
    [{ say: 'The fox copies the duck or the bear. It went down with the bear: tap Up.', at: 'up' }, { say: 'Check shows its place.', at: 'main' }]);
  two.once = 'place'; two.when = item => !!item.data.maybe; for (const id of ['nobodycares', 'lostarrow', 'wrongpal']) P.script['first_' + id] = two;
  const trees = fixed({ who: ['pig', 'mouse', 'owl'], w: [[1, 0], null, [1, 0]], easy: 1, sure: 1, plays: 1, trees: [[[1, 0], null, [0, 0]], [[1, 0], null, [1, 0]]], tape: [{ s: [1, 1, 1], h: [] }, { s: [0, 0, 0], h: [] }, { s: [0, 1, 1], h: [0] }], hold: [[0, 1]], see: [[1, 0]], ask: [2] }, [0], 'When the pig was held, the owl didn’t copy it. So the owl copies the mouse.',
    [{ say: 'Which tree is it? Tap one: it plays what was before.', at: 's0' }, { say: 'The owl would be down, but it was up. So tap the other tree.', at: 's1' }, { say: 'This one fits. The owl copies the mouse: tap Down.', at: 'down' }, { say: 'Check plays it.', at: 'main' }]);
  trees.once = 'trees'; for (const id of ['together', 'tail', 'nearhand']) P.script['first_' + id] = trees;
  const unknown = fixed({ who: ['fox', 'cat', 'bear'], w: [null, [0, 0], [1, 0]], easy: 1, pair: 1, trees: [[null, [0, 0], [1, 0]], [null, [0, 0], [0, 0]]], tape: [{ s: [1, 1, 1], h: [] }, { s: [0, 0, 0], h: [] }], hold: [[1, 1]], see: [[0, 0]], ask: [2] }, ['?'], 'Both trees are left: the bear copies the cat or the fox. No run has shown which.',
    [{ say: 'This one says up, that one says down. Nobody can know: tap that.', at: 'unk' }, { say: 'Now Check.', at: 'main' }]);
  unknown.once = 'unknown'; unknown.when = item => item.answer.includes('?'); for (const id of ['nevertried', 'eitherone']) P.script['first_' + id] = unknown;
  const hold1 = fixed({ who: ['duck', 'mouse', 'bear', 'pig'], w: [null, [0, 0], [1, 0], [0, 0]], trees: [[null, [0, 0], [0, 0], [0, 0]], [null, [0, 0], [1, 0], [0, 0]]], tape: [{ s: [1, 1, 1, 1], h: [] }, { s: [0, 0, 0, 0], h: [] }], hold: [[1, 0]], see: [[0, 1]], ask: [2, 3], tests: 1, now: [1, 1, 1, 1], good: [1] }, [0, 1], 'Hold the mouse, and the bear moves with it. The pig doesn’t.',
    [{ say: 'Nobody was held yet. Now the hand is yours: tap the mouse.', at: 'n1' }, { say: 'It is chosen. This button holds it down for one run.', at: 'hold' }, { say: 'The bear went down with it. So cross out this tree.', at: 'x0' }, { say: 'You know enough. Tap Answer.', at: 'main' }, { say: 'Now the mouse is held down. So the bear: tap Down.', at: 'down' }, { say: 'The pig copies the duck: tap Up.', at: 'up' }, { say: 'From now on there are no small trees. Check.', at: 'main' }]);
  hold1.once = 'hold'; for (const id of ['tryit', 'newtest']) P.script['first_' + id] = hold1;      // nobody does the opposite in these two, and they are the first with tests
  /* the other ideas with tests: a hand of one's own, and somebody who does the opposite */
  const hold2 = fixed({ who: ['duck', 'owl', 'mouse', 'frog'], w: [null, [0, 0], [1, 1], [0, 1]], trees: [[null, [0, 0], [1, 1], [0, 1]], [null, [0, 0], [0, 1], [0, 1]]], tape: [{ s: [1, 1, 0, 0], h: [] }, { s: [0, 0, 1, 1], h: [] }], hold: [[1, 0]], see: [[0, 1]], ask: [2, 3], tests: 1, now: [1, 1, 0, 0], good: [1] }, [1, 0], 'Hold the owl, and the mouse moves with it. The frog doesn’t.',
    [{ say: 'Who is below the owl? Nobody has held it yet. Tap it.', at: 'n1' }, { say: 'It is chosen. This button holds it down for one run.', at: 'hold' }, { say: 'The mouse went up: always the opposite of the owl. Cross out this tree.', at: 'x1' }, { say: 'You know enough. Tap Answer.', at: 'main' }, { say: 'Now the owl is held down. So the mouse: tap Up.', at: 'up' }, { say: 'The frog always does the opposite of the duck: tap Down.', at: 'down' }, { say: 'From now on there are no small trees. Check.', at: 'main' }]);
  hold2.once = 'hold2'; for (const id of ['chaincut', 'wouldanyway', 'twotests', 'onlytest']) P.script['first_' + id] = hold2;
  /* the first puzzle of height 5 without a test: the small trees for the last time, and somebody who always does the opposite */
  const against = fixed({ who: ['pig', 'owl', 'mouse'], w: [null, [0, 1], [1, 1]], trees: [[null, [0, 1], [0, 0]], [null, [0, 1], [1, 1]]], tape: [{ s: [1, 0, 1], h: [] }, { s: [0, 1, 0], h: [] }, { s: [1, 1, 0], h: [1] }], hold: [[1, 0]], see: [[0, 0]], ask: [2] }, [1], 'Whenever the owl is up, the mouse is down, also under the hand. Now the owl is held down, so the mouse is up.',
    [{ say: 'The owl was held up, and the mouse went down. Cross out this tree.', at: 'x0' }, { say: 'New: the mouse always does the opposite of the owl. So tap Up.', at: 'up' }, { say: 'From now on there are no small trees. Check.', at: 'main' }]);
  against.once = 'gone';
  for (const i of I) if (i.lv[1] > 4 && !P.script['first_' + i.id]) P.script['first_' + i.id] = against;

  /* ---------- Show me ---------- */
  const fit = (at, ...l) => { const say = l.find(x => x && x.split(/\s+/).length <= 16); return say ? { at, say } : null; };
  TR.helps.setseen = {
    ask: 'fits', kind: 'What changes because of the hand? And what stays as it was?', kinds: { settle: 'What would you see if nobody copied the held one?' },      // no other question where it can't be known: it would give that away
    where(it, w) {
      const d = it.data, fed = w ? w.fed : [], tape = S.tapeOf(d, fed), H = d.hold.map(x => x[0]), k = tape.findIndex(q => q.h.some(i => H.includes(i)));
      if (d.known) { const x = d.ask[0]; return fit('p' + x, `Who stands right above ${nm(d, x)}? What does that one do?`); }
      if (d.maybe) return fit('t0', `Here ${nm(d, tape[0].h[0])} was held. Did ${nm(d, d.maybe[0])} copy it?`);
      if (d.trees) { const t = d.trees.map(x => S.rules(d, x)).find(x => x >= 0); return t === undefined ? fit('k0', 'Is there a run that one of the trees doesn’t fit?') : fit('t' + t, `Here ${nm(d, tape[t].h[0])} was held. Which tree doesn’t fit that?`); }
      if (d.tests) { const g = d.good.find(i => !fed.includes(i)); if (g === undefined) { const t = tape.length - 1; return fit('t' + t, `Here ${nm(d, tape[t].h[0])} was held. Who moved with it?`); } const h = H.find(i => !tape.some(q => q.h.includes(i))); return h !== undefined ? fit(w && w.mode === 'ask' ? 'next' : 'p' + h, `The next run holds ${nm(d, h)}. Was it ever held on the tape?`) : fit('t' + k, `Here ${nm(d, H.find(i => tape[k].h.includes(i)))} was held. Did anything change that wouldn’t have changed anyway?`); }
      if (k >= 0 && tape[k].h.length > 1) return fit('t' + k, `Here ${names(d, tape[k].h)} were held. And without the hand?`);
      if (k >= 0) { const i = H.find(j => tape[k].h.includes(j)); return fit('t' + k, `Here ${nm(d, i)} was held. Who moved with it, and who didn’t?`); }
      const t = tape.findIndex(q => q.h.length); return t >= 0 ? fit('t' + t, tape[t].h.length > 1 ? `Here ${names(d, tape[t].h)} were held. And without the hand?` : `Here ${nm(d, tape[t].h[0])} was held. Who moved with it, and who didn’t?`) : null;
    },
    decided(it) {
      const d = it.data, x = it.trap && P.refuted(it, it.trap.answer); if (!x || x.at[0] !== 't') return null; const k = +x.at.slice(1), q = S.tapeOf(d, d.good)[k]; if (!q.h.length || d.tests) return null; return fit(x.at, `Here ${names(d, q.h)} ${q.h.length > 1 ? 'were' : 'was'} held. That rules the quick answer out.`);
    }
  };
  void solve; void marksOf; void test; void and; void it_;
})();
