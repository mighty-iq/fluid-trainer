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

  /** o: { par: who watches whom, or w: a wiring with two plugs, runs: [[what 0 does, { held: how }], …], now: what 0 does while one tests, hold: { who: how }, see: { who: how }, need: tests it takes (0),
           open: [those who can't be known], quick: { who: mark }, move, law, flip: [least, most] who do the opposite, turn: [who has to], keep: [who must not], why(x), d, only: at most so many single tests may settle it }
      States are meant as "like the leader when it is up": build() turns them round for those who do the opposite. */
  function build(r, l, o) {
    const n = (o.par || o.w).length, frees = o.frees || [0], perm = r.shuffle(seq(n)), at = i => perm[i], flips = Array(n).fill(0); (o.turn || []).forEach(i => { flips[i] = 1; });
    const can = r.shuffle(seq(n).filter(i => !(o.keep || []).includes(i) && !flips[i])), [lo, hi] = o.flip || [0, 0]; for (let k = sum(flips), m = r.range(lo, hi); k < m && can.length; k++) flips[can.pop()] = 1;
    const v = (i, x) => x ^ flips[i], who = kit(r, n), w = Array(n).fill(null); if (o.par) o.par.forEach((p, i) => { if (p !== null) w[at(i)] = [at(p), flips[i] ^ flips[p]]; }); else o.w.forEach((x, i) => { if (!x) return; if (x.length < 3) { w[at(i)] = [at(x[0]), x[1] ^ flips[i] ^ flips[x[0]]]; return; } let [j, k, t] = x, u = 0; for (const a of [0, 1]) for (const b of [0, 1]) { const y = t >> (2 * a + b) & 1, A = a ^ flips[j], B = b ^ flips[k], z = y ^ flips[i]; if (z) u |= 1 << (at(j) < at(k) ? 2 * A + B : 2 * B + A); } w[at(i)] = at(j) < at(k) ? [at(j), at(k), u] : [at(k), at(j), u]; });
    const free = f => pairs((Array.isArray(f) ? f : [f]).map((x, k) => [at(frees[k]), v(frees[k], x)])), hand = h => pairs(Object.entries(h || {}).map(([i, x]) => [at(+i), v(+i, x)]));
    const runs = o.runs.map(([f, h]) => { const H = hand(h); return { s: play(w, H, free(f)), h: Object.keys(H).map(Number) }; }), list = h => Object.entries(hand(h)).map(([i, x]) => [+i, x]).sort((a, b) => a[0] - b[0]);
    const d = { who, w, free: frees.length, plug: !!o.w, tape: o.shuffle ? r.shuffle(runs) : runs, hold: list(o.hold), see: list(o.see), ask: [], tests: 0, now: o.now === undefined ? null : play(w, {}, free(o.now)), good: [], why: '', win: '' };
    d.ask = seq(n).filter(i => !d.hold.concat(d.see).some(x => x[0] === i)); if (!o.now && o.now !== 0) d.now = null; if (!solve(d, []).W.length) return null;
    const settled = f => !solve(d, f).marks.includes('?'), need = o.need || 0, open = (o.open || []).map(at);
    if (need) {
      if (settled([])) return null; const ones = seq(n).filter(i => settled([i])); if (need === 1) { if (!ones.length || o.only && ones.length > o.only) return null; const want = (o.good || []).map(at).filter(i => ones.includes(i)); d.good = [want.length ? want[0] : r.pick(ones)]; if (o.good && !want.length) return null; }
      else { if (ones.length) return null; const two = (o.good || []).map(at); if (!settled(two)) return null; d.good = two; } d.tests = need + (l < 5 ? 1 : 0);
    }
    const marks = solve(d, d.good).marks; if (marks.some((x, k) => (x === '?') !== open.includes(d.ask[k])) || marks.every(x => x === '?') || d.ask.length < 2 && !o.one) return null;
    const q = o.quick && d.ask.map(i => { const j = perm.indexOf(i), x = typeof o.quick === 'function' ? o.quick(j) : o.quick[j]; return x === '?' ? '?' : v(j, x); }), trap = q && !TR.same(q, marks) ? q : null, it = { data: d, answer: marks }; if (o.quick && !trap) return null;
    if (open.length > 0) { const W = solve(d, d.good).W, A = W.find(x => TR.same(x.w, d.w)) || W[0], B = S.twin(d, W, A); if (!B || !open.every(i => B.s[i] !== A.s[i])) return null; }      // the run shows two ways, and in them all that is open goes both ways
    const without = o.law && (o.law.without ? d.ask.map(i => { const j = perm.indexOf(i); return v(j, o.law.without(j)); }) : trap); if (without && TR.same(without, marks)) return null;
    const X = { N: i => nm(d, at(i)), L: a => names(d, a.map(at).sort((x, y) => x - y)), up: (i, x) => pose(v(i, x)), d, at, does: (a, one, more) => a.length > 1 ? more : one }; d.why = o.why(X); void it;
    const ask = S.question(d); if (ask.length > 80 || d.why.split(/\s+/).length > 25) return null;
    return { ask, data: d, answer: marks, trap: trap ? { move: o.move || 'fits', answer: trap } : null, law: o.law ? { without, turned: !!o.law.turned } : null, d: TR.clamp(o.d === undefined ? 0.5 : o.d, 0.05, 0.95) };
  }
  /** Runs in which nobody was touched. */
  const watched = (r, n) => { const a = r.int(2), l = [[a, null], [NOT(a), null]]; if (n > 2) l.push([r.int(2), null]); return l; };
  const flips = l => l < 3 ? [0, 0] : l < 5 ? [0, 1] : l < 8 ? [0, 2] : [1, 3];
  const I = P.ideas, add = (id, lv, say, draw, o) => I.push(Object.assign({ id, lv, say, draw }, o));
  const others = (n, ...not) => seq(n).filter(i => !not.includes(i)), it_ = a => a.length > 1 ? 'they' : 'it';

  /* ---------- one hand ---------- */
  add('tryit', [1, 2], 'They always went together. Hold the one the question is about, and see who really follows it.', (r, l) => {
    const X = 1, some = r.chance(0.72), par = tree(r, 4, p => below(p, X).length === (some ? 1 : 0)), v = r.int(2), D = par && below(par, X), R = par && others(4, 0, X, ...D); if (!par) return null;
    return build(r, l, { par, runs: watched(r, l < 2 ? 2 : 3), now: l < 2 ? NOT(v) : r.chance(0.3) ? NOT(v) : v, hold: { [X]: v }, see: { 0: NOT(v) }, need: 1, good: [X], quick: () => v, move: 'settle', d: some ? 0.4 : 0.5, why: x => D.length ? `Hold ${x.N(X)}, and ${x.L(D)} moves with it. ${cap(x.L(R))} doesn’t: it follows ${x.N(0)}.` : `Hold ${x.N(X)}, and nobody moves with it. All the others follow ${x.N(0)}.` });
  });
  add('weathercock', [1, 3], 'A hand that turns the weathercock brings no wind: nobody follows the one that was held.', (r, l) => {
    const n = l < 3 ? 4 : 5, X = 1, par = tree(r, n, p => !below(p, X).length && (l < 3 || new Set(p).size > 2)), v0 = r.int(2), same = l < 2 && r.chance(0.5), v = same ? v0 : NOT(v0); if (!par) return null;
    return build(r, l, { par, runs: watched(r, 2).concat([[NOT(v0), { [X]: v0 }]]), hold: { [X]: v }, see: { 0: NOT(v) }, quick: () => v, flip: l < 3 ? [0, 0] : [0, 1], d: same ? 0.3 : 0.55, why: x => `When ${x.N(X)} was held, nobody else moved. So nobody watches it, and the others follow ${x.N(0)}.` });
  });
  add('newtest', [2, 4], 'Try what you don’t know yet. What the first one moves stands on the tape already.', (r, l) => {
    const n = l < 4 ? 4 : 5, X = 1, Z = 2, some = r.chance(0.7), par = tree(r, n, p => below(p, X).length > 0 && below(p, X).length < n - 2 && below(p, Z).length > 0 === some), v = r.int(2), x0 = r.int(2); if (!par) return null; const D = below(par, X), E = below(par, Z);
    return build(r, l, { par, runs: watched(r, 2).concat([[NOT(x0), { [X]: x0 }]]), now: r.int(2), hold: { [Z]: v }, see: { 0: NOT(v) }, need: 1, good: [Z], quick: i => i === X || D.includes(i) ? v : NOT(v), move: 'settle', flip: flips(l), d: E.length ? 0.5 : 0.6, why: x => `${cap(x.N(X))} was tried before, ${x.N(Z)} wasn’t. Hold ${x.N(Z)}, and ${E.length ? `${x.L(E)} ${x.does(E, 'moves', 'move')} with it, nobody else` : 'nobody moves with it'}.` });
  });
  add('heldsilent', [2, 4], 'Somebody who is seen tells you about the one it watches. Somebody who is held tells you nothing.', (r, l) => {
    /* 0 leads, somebody who follows it is seen (E), somebody else is held (C); from height 3 on K follows the held one */
    const C = 1, E = 2, K = 3, under = l > 3 || l > 2 && r.chance(0.6), par = [null, 0, 0, under ? C : 0].concat(l > 3 ? [r.pick([0, 0, E])] : []), w = r.int(2), v = NOT(w), h0 = r.int(2), up = under ? 0 : K;
    return build(r, l, { par, runs: watched(r, 2).concat([[NOT(h0), { [C]: h0 }]]), hold: { [C]: v }, see: { [E]: w }, quick: () => v, flip: l < 3 ? [0, 1] : [1, 2], d: under ? 0.6 : 0.4, why: x => `${cap(x.N(C))} is held: it says nothing about ${x.N(0)}. ${cap(x.N(E))} is ${x.up(E, w)}, so ${x.N(0)} is ${x.up(0, w)}.${up ? '' : ` ${cap(x.N(K))} follows the hand.`}` });
  });
  add('newday', [3, 6], 'Another run, another mood: the one that does as it likes may stand otherwise this time.', (r, l) => {
    const n = l < 5 ? 4 : 5, X = 1, par = tree(r, n, p => { const k = below(p, X).length; return k > 0 && k < n - (l < 5 ? 1 : 2); }), v0 = r.int(2), v = l < 5 || r.chance(0.4) ? v0 : NOT(v0), u = NOT(v0); if (!par) return null; const D = below(par, X), R = others(n, X, ...D);
    return build(r, l, { par, runs: watched(r, 2).concat([[u, { [X]: v0 }]]), hold: { [X]: v }, see: {}, open: R, quick: i => D.includes(i) ? v : u, move: 'else', flip: flips(l), shuffle: l > 4, d: v === v0 ? 0.45 : 0.6, why: x => `${cap(x.L(D))} ${x.does(D, 'follows', 'follow')} ${x.N(X)}. All the others stand as the leader likes, and nobody saw it this time.` });
  });

  /* ---------- two stories, one tape ---------- */
  add('twoways', [4, 6], 'One moves two others. Whether one of these two hangs on the other, no run has shown.', (r, l) => {
    const n = l < 5 ? 4 : 5, M = 1, B = 2, C = 3, par = [null, 0, 1, r.pick([1, 2])].concat(n > 4 ? [r.pick([0, 0, 1])] : []), v = r.int(2), m0 = r.int(2), more = n > 4 && par[4] === 1;
    return build(r, l, { par, runs: watched(r, 2).concat([[NOT(m0), { [M]: m0 }]]), hold: { [B]: v }, see: { 0: NOT(v) }, open: more ? [C, 4] : [C], quick: i => i === C || more && i === 4 ? v : NOT(v), move: 'else', flip: flips(l), shuffle: l > 4, d: 0.5, why: x => `${cap(x.N(M))} moves ${x.L(more ? [B, C, 4] : [B, C])}. Whether ${x.N(C)} watches ${x.N(B)} or ${x.N(M)}, no run has shown.` });
  });
  add('leaf', [4, 6], 'Held, it moved nobody. That says who hangs on it, and nothing about whom it hangs on.', (r, l) => {
    const n = l < 5 ? 4 : 5, M = 1, B = 2, C = 3, par = [null, 0, 1, r.pick([1, 2])].concat(n > 4 ? [0] : []), v = r.int(2), m0 = r.int(2), c0 = r.int(2);
    return build(r, l, { par, runs: watched(r, 2).concat([[NOT(m0), { [M]: m0 }], [NOT(c0), { [C]: c0 }]]), hold: { [B]: v }, see: { 0: NOT(v) }, open: [C], quick: () => NOT(v), move: 'else', flip: flips(l), shuffle: l > 4, d: 0.6, why: x => `Held, ${x.N(C)} moved nobody. That says who watches ${x.N(C)}, not whom it watches: ${x.N(M)} or ${x.N(B)}.` });
  });
  add('between', [6, 8], 'The first moves three, the third moves the fourth. Whether the second stands between them, nobody knows.', (r, l) => {
    const E = 1, B = 2, C = 3, K = 4, par = [null, 0, 1, r.pick([1, 2]), 3], v = r.int(2), e0 = r.int(2), c0 = r.int(2);
    return build(r, l, { par, runs: watched(r, 2).concat([[NOT(e0), { [E]: e0 }], [NOT(c0), { [C]: c0 }]]), hold: { [B]: v }, see: { 0: NOT(v) }, open: [C, K], quick: i => i === C || i === K ? v : NOT(v), move: 'else', flip: flips(l), shuffle: true, d: 0.5, why: x => `${cap(x.N(E))} moves all three, ${x.N(C)} moves ${x.N(K)}. Nobody held ${x.N(B)}: ${x.N(C)} may watch it, or ${x.N(E)}.` });
  });

  /* ---------- a hand cuts the chain ---------- */
  add('chaincut', [4, 6], 'A hand in the middle cuts the chain: what comes after follows the hand. Who is the middle has to be tried.', (r, l) => {
    const n = l < 6 ? 4 : 5, B = 1, C = 2, K = 3, cut = r.chance(0.7), par = (cut ? [null, 0, 1, 2] : r.pick([[null, 0, 0, 2], [null, 3, 0, 2], [null, 2, 0, 2]])).concat(n > 4 ? [r.pick([0, 0, 1])] : []), v = r.int(2), c0 = r.int(2), D = below(par, B);
    return build(r, l, { par, runs: watched(r, 2).concat([[NOT(c0), { [C]: c0 }]]), now: r.int(2), hold: { [B]: v }, see: { 0: NOT(v) }, need: 1, good: [B], quick: () => cut ? NOT(v) : v, move: 'settle', flip: flips(l), shuffle: l > 4, d: cut ? 0.5 : 0.6, why: x => D.length ? `Hold ${x.N(B)}, and ${x.L(D)} ${x.does(D, 'moves', 'move')} with it: the hand cuts ${D.length > 1 ? 'them' : 'it'} off from ${x.N(0)}.` : `Hold ${x.N(B)}, and nobody moves with it. The others hang on ${x.N(0)} without it.` });
  });
  add('threeways', [5, 7], 'One hand splits them in two: what hangs on it follows the hand, all the others follow the leader.', (r, l) => {
    const n = 5, B = 1, par = tree(r, n, p => { const k = below(p, B).length; return k > 0 && k < 3; }), v0 = r.int(2), v = NOT(v0); if (!par) return null; const D = below(par, B), R = others(n, 0, B, ...D), Z = r.pick(others(n, 0, B)), z0 = r.int(2);
    return build(r, l, { par, runs: watched(r, 2).concat([[NOT(v0), { [B]: v0 }], [NOT(z0), { [Z]: z0 }]]), hold: { [B]: v }, see: { 0: NOT(v) }, quick: () => NOT(v), flip: [l < 6 ? 0 : 1, 2], shuffle: true, d: 0.5, why: x => `${cap(x.L(D))} ${x.does(D, 'hangs', 'hang')} on ${x.N(B)} and ${x.does(D, 'follows', 'follow')} the hand. ${cap(x.L(R))} ${x.does(R, 'follows', 'follow')} ${x.N(0)}.` });
  });
  add('wouldanyway', [5, 8], 'It was held, and all stood as they do anyway. That was no test: hold it the other way.', (r, l) => {
    const n = l < 7 ? 4 : 5, X = 1, turned = r.chance(1 / 3), par = tree(r, n, p => turned ? below(p, X).length > 0 && below(p, X).length < n - 2 : !below(p, X).length), v = r.int(2); if (!par) return null; const D = below(par, X), Z = l > 5 ? r.pick(others(n, 0, X)) : null, z0 = r.int(2);
    return build(r, l, { par, runs: watched(r, 2).concat([[v, { [X]: v }]], Z !== null ? [[NOT(z0), { [Z]: z0 }]] : []), now: r.int(2), hold: { [X]: v }, see: { 0: NOT(v) }, need: 1, good: [X], quick: turned ? null : () => v, move: 'settle', law: { without: turned ? () => NOT(v) : () => v, turned }, flip: flips(l), shuffle: l > 6, d: 0.5, why: x => `When ${x.N(X)} was held, it was held where it stood anyway. Hold it the other way, and ${D.length ? `${x.L(D)} ${x.does(D, 'moves', 'move')} with it` : 'nobody moves with it'}.` });
  }, { law: { id: 'other', holds: [1, 0, 0, 0], breaks: { 1: 'Somebody moves the others. It isn’t by itself.', 2: 'The hand was new, but the leader moved them.', 3: 'Animals come up here, no lamp.' } } });

  /* ---------- two hands ---------- */
  add('onlyhand', [7, 11], 'Somebody below the hand shows you only the hand. About the leader it says nothing.', (r, l) => {
    const B = 1, C = 2, E = 3, K = 4, par = [null, r.pick([0, 0, 4]), 1, r.pick([1, 2]), 0], v = r.int(2), b0 = r.int(2); if (par[1] === 4) par[4] = 0;
    return build(r, l, { par, runs: watched(r, 2).concat([[NOT(b0), { [B]: b0 }]]), hold: { [B]: v }, see: { [C]: v }, open: [0, K], quick: () => v, move: 'else', flip: flips(l), shuffle: true, d: 0.55, why: x => `${cap(x.N(C))} hangs on ${x.N(B)}, so it only shows the hand. Nobody saw the leader: ${x.L([0, K])} may be either.` });
  });
  add('handonit', [9, 12], 'In every run that could tell, a hand was on it as well. What it does by itself nobody has seen.', (r, l) => {
    /* held alone, C moves nobody: so K and E don’t hang on it. C itself may hang on B or not */
    const B = 1, C = 2, K = 3, E = 4, par = [null, 0, r.pick([0, 1, 3]), 1, 0], v = r.int(2), b0 = r.int(2), c0 = r.int(2), c1 = r.int(2), went = c0 === b0, T = l > 10 ? r.pick([K, E]) : null, t0 = r.int(2);
    return build(r, l, { par, runs: watched(r, 2).concat([[NOT(b0), { [B]: b0, [C]: c0 }], [NOT(c1), { [C]: c1 }]], T !== null && par[C] !== T ? [[NOT(t0), { [T]: t0 }]] : []), hold: { [B]: v }, see: { 0: NOT(v) }, open: [C], quick: i => i === K || i === C && went ? v : NOT(v), move: 'else', flip: flips(l), shuffle: true, d: went ? 0.5 : 0.6, why: x => `With ${x.N(B)}, ${x.N(C)} was held as well. So nobody saw what ${x.N(C)} does by itself. ${cap(x.N(K))} follows ${x.N(B)}.` });
  });
  add('whichhand', [8, 12], 'Two hands pull different ways. It followed the first, but perhaps only through the second.', (r, l) => {
    const B = 1, C = 2, K = 3, E = 4, par = [null, 0, 1, r.pick([1, 2]), 0], v = r.int(2), b0 = r.int(2), f = r.int(2);
    return build(r, l, { par, runs: watched(r, 2).concat([[NOT(b0), { [B]: b0 }]], l > 8 ? [[NOT(b0), { [E]: b0 }]] : []), hold: { [B]: v, [C]: NOT(v) }, see: { [l > 10 ? E : 0]: f }, open: [K], quick: i => i === K ? v : f, move: 'else', flip: flips(l), shuffle: true, d: 0.5, why: x => `${cap(x.N(B))} moves ${x.L([C, K])}. If ${x.N(K)} watches ${x.N(C)}, it follows the other hand. Nobody has held ${x.N(C)} yet.` });
  });
  add('twohands', [8, 10], 'Two hands, one after the other in the chain: everybody follows the hand that is nearest.', (r, l) => {
    const B = 1, C = 2, K = 3, E = 4, par = [null, 0, 1, 2, 1], v = r.int(2), b0 = r.int(2), c0 = r.int(2), f = r.int(2);
    return build(r, l, { par, runs: watched(r, 2).concat([[NOT(b0), { [B]: b0 }], [NOT(c0), { [C]: c0 }]]), hold: { [B]: v, [C]: NOT(v) }, see: { 0: f }, quick: () => v, flip: flips(l), shuffle: true, d: 0.5, why: x => `${cap(x.N(K))} hangs on ${x.N(C)} and follows the hand there. ${cap(x.N(E))} hangs only on ${x.N(B)}.` });
  });
  add('twotests', [8, 11], 'Two hands in the question: try each of them alone, then you know who follows which.', (r, l) => {
    const B = 1, C = 2, par = tree(r, 5, p => { const b = below(p, B), c = below(p, C); return c.filter(i => i !== B).length > 0 && !(b.includes(C) && c.includes(B)); }), v = r.int(2), f = l > 9 ? v : r.int(2); if (!par) return null; const D = below(par, B).filter(i => i !== C), E = below(par, C).filter(i => i !== B), near = i => { for (let k = i; k !== null; k = par[k]) if (k === B || k === C) return k; return 0; };
    return build(r, l, { par, runs: watched(r, r.range(2, 3)), now: r.int(2), hold: { [B]: v, [C]: NOT(v) }, see: { 0: f }, need: 2, good: [B, C], quick: i => D.includes(i) ? v : f, move: 'settle', flip: flips(l), d: 0.5, why: x => { const a = others(5, 0, B, C), g = [B, C, 0].map(k => a.filter(i => near(i) === k)); return `Hold each alone: then you know that ${[g[0].length ? `${x.L(g[0])} ${x.does(g[0], 'follows', 'follow')} ${x.N(B)}` : '', g[1].length ? `${x.L(g[1])} ${x.does(g[1], 'follows', 'follow')} ${x.N(C)}` : '', g[2].length ? `${x.L(g[2])} ${x.does(g[2], 'follows', 'follow')} neither` : ''].filter(Boolean).join(', and ')}.`; } });
  });
  add('onlytest', [9, 12], 'One test, and only one hold settles it. Look for the one whose followers the question hangs on.', (r, l) => {
    const par = tree(r, 5), two = l > 9 || r.chance(0.5); if (!par) return null; const [X, Z] = r.shuffle([1, 2, 3, 4]), v = r.int(2), f = two ? r.int(2) : NOT(v), T = r.shuffle([1, 2, 3, 4]).slice(0, l > 10 ? 2 : r.range(1, 2)), hold = two ? { [X]: v, [Z]: NOT(v) } : { [X]: v };
    const runs = watched(r, 2).concat(T.map(i => { const k = r.int(2); return [NOT(k), { [i]: k }]; })), near = i => { for (let k = i; k !== null; k = par[k]) if (k === X || two && k === Z) return k; return 0; };
    if (T.includes(X) && T.includes(Z)) return null; const good = [X, Z].filter(i => !T.includes(i) && (two || i === X)); if (good.length !== 1) return null; const G = good[0], E = below(par, G), old = i => { for (let k = i; k !== null; k = par[k]) if (k !== G && (k === X || two && k === Z)) return k; return 0; };
    const val = k => k === X ? v : k === Z && two ? NOT(v) : f; return build(r, l, { par, runs, now: r.int(2), hold, see: { 0: f }, need: 1, only: 1, good: [G], quick: i => val(E.includes(i) ? old(i) : G), move: 'settle', flip: flips(l), shuffle: true, d: 0.5, why: x => { void near; return `The tape shows who follows ${x.L(T)}. What ${x.N(G)} moves is the only thing missing: ${E.length ? x.L(E) : 'nobody'}.`; } });
  });
  add('oppositechain', [9, 12], 'The opposite of an opposite: go along the chain step by step, beginning at the hand.', (r, l) => {
    /* the hand sits on B, C and K hang below it one after the other; E stands above the hand (from height 11 on perhaps) or beside it */
    const B = 1, C = 2, K = 3, E = 4, long = l > 10 && r.chance(0.6), par = long ? [null, 4, 1, 2, 0] : [null, 0, 1, 2, 0], v = r.int(2), b0 = r.int(2), c0 = r.int(2), T = [[NOT(b0), { [B]: b0 }], [NOT(c0), { [C]: c0 }]].concat(long || l > 11 ? [[c0, { [r.pick([K, E])]: NOT(c0) }]] : []);
    return build(r, l, { par, runs: watched(r, 2).concat(T), hold: { [B]: v }, see: { 0: NOT(v) }, quick: () => NOT(v), turn: r.chance(0.5) ? [B, K] : [C, 0], flip: [2, 3], shuffle: true, d: long ? 0.65 : 0.5, why: x => `${cap(x.N(B))} is held ${x.up(B, v)}, so ${x.N(C)} is ${x.up(C, v)}, so ${x.N(K)} is ${x.up(K, v)}. ${cap(x.N(E))} follows ${x.N(0)}.` });
  });
  add('groupsheld', [10, 12], 'Two do as they like. What is seen settles its own group, what is held settles all that hangs on it.', (r, l) => {
    /* 0 leads 1 and 2, 3 leads 4 */
    const par = [null, 0, 1, null, 3], v = r.int(2), a = NOT(v), e = r.int(2), more = l < 12 ? 1 : 0;
    return tries(12, () => {
      const f = r.shuffle([[1, 1], [0, 1], [0, 0], [1, 0]]).slice(0, 2 + more), b0 = r.int(2), k0 = r.int(2), runs = f.map(x => [x, null]).concat([[[NOT(b0), r.int(2)], { 1: b0 }], [[r.int(2), NOT(k0)], { 3: k0 }]]);
      return build(r, l, { par, frees: [0, 3], runs, hold: { 1: v }, see: { 0: a, 4: e }, quick: i => i === 2 ? a : NOT(e), flip: [1, 3], shuffle: true, d: 0.6, why: x => `${cap(x.N(2))} follows ${x.N(1)}, so it does what the hand does, whatever ${x.N(0)} does. ${cap(x.N(4))} is ${x.up(4, e)}, so ${x.N(3)} is ${x.up(3, e)}.` });
    });
  });

  /* ---------- held back for the measurement: somebody who looks at two others at once ---------- */
  /** g: the state of the third for (first, second): bits 0 to 3. From height 8 on there are five animals and hands on the tape, from 10 on the gate looks at a follower. */
  function plug(r, l, g, next, tell) {
    const five = l > 7, deep = l > 9, C = five ? 3 : 2, D = five ? 4 : 3, A = deep ? 2 : 0, B = 1, w = [null, null].concat(five ? [[0, 0]] : [], [[A, B, g]], [[C, 0]]), [hold, see, quick] = next(A, B);
    if (five) see[0] === undefined && hold[0] === undefined && A !== 0 && (see[0] = NOT(hold[A] !== undefined ? hold[A] : see[A]));
    return tries(14, () => {
      const all = r.shuffle([[1, 1], [0, 1], [0, 0], [1, 0]]), extra = five ? [[[r.int(2), r.int(2)], { [r.pick([2, C])]: r.int(2) }]].concat(l > 8 ? [[[r.int(2), r.int(2)], { 2: r.int(2) }]] : []) : [];
      return build(r, l, { w, frees: [0, 1], runs: all.map(f => [f, null]).concat(extra), hold, see, quick: i => i === C || i === D ? quick : i === 2 ? (hold[2] !== undefined ? hold[2] : hold[0] !== undefined ? hold[0] : see[0]) : null, turn: [D], flip: l < 7 ? [1, 1] : [1, 3], shuffle: l > 5, d: 0.5, why: x => tell(x, A, B, C, D) });
    });
  }
  /** "The owl is up only when the cat is up and the frog is down." */
  const only = (x, A, B, C, g) => { const one = [8, 4, 2, 1].includes(g), t = one ? g : 15 - g, k = [1, 2, 4, 8].indexOf(t); return `${cap(x.N(C))} is ${x.up(C, one ? 1 : 0)} only when ${x.N(A)} is ${x.up(A, k >> 1)} and ${x.N(B)} is ${x.up(B, k & 1)}.`; };
  add('both', [5, 11], 'It comes up only when both that it looks at are up. A hand on one of them isn’t enough.', (r, l) => plug(r, l, 8, (A, B) => { const s = r.chance(0.5); return [{ [s ? A : B]: 1 }, { [s ? B : A]: 0 }, 1]; }, (x, A, B, C) => `${only(x, A, B, C, 8)} One of the two isn’t enough.`), { held: true });
  add('either', [5, 11], 'It is up when either of the two is up. Holding one down doesn’t put it down.', (r, l) => plug(r, l, 14, (A, B) => { const s = r.chance(0.5); return [{ [s ? A : B]: 0 }, { [s ? B : A]: 1 }, 0]; }, (x, A, B, C) => `${only(x, A, B, C, 14)} One of the two isn’t enough.`), { held: true });
  add('butnot', [7, 12], 'One brings it up, the other keeps it down. Hold the one that blocks, and it comes up.', (r, l) => plug(r, l, 4, (A, B) => r.chance(0.5) ? [{ [B]: 0 }, { [A]: 1 }, 0] : [{ [A]: 1 }, { [B]: 1 }, 1], (x, A, B, C) => `${only(x, A, B, C, 4)} So look at both.`), { held: true });

  /* ---------- the first puzzle, and the first one with a test ---------- */
  const fixed = (d, answer, why, guide) => () => { const e = Object.assign({ free: 1, plug: false, tests: 0, now: null, good: [], win: '' }, TR.clone(d), { why }); return { ask: S.question(e), data: e, answer: answer.slice(), guide }; };
  P.controls = fixed({ who: ['cat', 'owl', 'frog'], w: [null, [0, 0], [1, 0]], tape: [{ s: [1, 1, 1], h: [] }, { s: [0, 0, 0], h: [] }, { s: [1, 0, 0], h: [1] }], hold: [[1, 1]], see: [[0, 0]], ask: [2] }, [1], 'When the owl was held down, the frog went down with it. Now the owl is held up, so the frog is up.',
    [{ say: 'The frog went down with the owl. Now a hand holds the owl up: tap Up.', at: 'up' }, { say: 'Check plays the next run.', at: 'main' }]);
  const hold1 = fixed({ who: ['duck', 'mouse', 'bear', 'pig'], w: [null, [0, 0], [1, 0], [0, 0]], tape: [{ s: [1, 1, 1, 1], h: [] }, { s: [0, 0, 0, 0], h: [] }], hold: [[1, 0]], see: [[0, 1]], ask: [2, 3], tests: 1, now: [1, 1, 1, 1], good: [1] }, [0, 1], 'Hold the mouse, and the bear moves with it. The pig doesn’t: it follows the duck.',
    [{ say: 'Who follows the mouse? Nobody has held it yet. You can: tap the mouse …', at: 'n1' }, { say: '… and hold it down.', at: 'hold' }, { say: 'The bear went down with it, the pig stayed up. Tap Answer.', at: 'main' }, { say: 'The bear: tap Down.', at: 'down' }, { say: 'The pig: tap Up.', at: 'up' }, { say: 'Now Check.', at: 'main' }]);
  hold1.once = 'hold'; for (const id of ['tryit', 'newtest', 'chaincut', 'wouldanyway', 'twotests', 'onlytest']) P.script['first_' + id] = hold1;

  /* ---------- Show me ---------- */
  const fit = (at, ...l) => { const say = l.find(x => x && x.split(/\s+/).length <= 16); return say ? { at, say } : null; };
  TR.helps.setseen = {
    ask: 'fits', kind: 'Who moved when somebody was held? And who didn’t?', kinds: { settle: 'What would you see if the others didn’t follow the held one?', else: 'Could they watch each other in another way, and fit every run?' },
    where(it, w) {
      const d = it.data, fed = w ? w.fed : [], tape = S.tapeOf(d, fed), H = d.hold.map(x => x[0]), k = tape.findIndex(q => q.h.some(i => H.includes(i)));
      if (d.tests) { const g = d.good.find(i => !fed.includes(i)); if (g === undefined) { const t = tape.length - 1; return fit('t' + t, `Here ${nm(d, tape[t].h[0])} was held. Who moved with it?`); } const h = H.find(i => !tape.some(q => q.h.includes(i))); return h !== undefined ? fit(w && w.mode === 'ask' ? 'next' : 'p' + h, `The next run holds ${nm(d, h)}. Was it ever held on the tape?`) : fit('t' + k, `Here ${nm(d, H.find(i => tape[k].h.includes(i)))} was held. Did anything change that wouldn’t have changed anyway?`); }
      if (d.plug) { const i = d.w.findIndex(x => x && x.length > 2); return fit('p' + i, `Follow ${nm(d, i)} from run to run. Does one of the others explain it?`); }
      if (k >= 0 && tape[k].h.length > 1) return fit('t' + k, `Here ${names(d, tape[k].h)} were held. What would they have done by themselves?`);
      if (k >= 0) { const i = H.find(j => tape[k].h.includes(j)); return fit('t' + k, `Here ${nm(d, i)} was held. Who moved with it, and who didn’t?`); }
      const t = tape.findIndex(q => q.h.length); return t >= 0 ? fit('t' + t, `Here ${names(d, tape[t].h)} was held, and not ${names(d, H)}. What does that leave open?`) : null;
    },
    decided(it) {
      const d = it.data, x = it.trap && P.refuted(it, it.trap.answer); if (!x || x.at[0] !== 't') return null; const k = +x.at.slice(1), q = S.tapeOf(d, d.good)[k]; if (!q.h.length || d.tests) return null; return fit(x.at, `Here ${names(d, q.h)} was held. That rules the quick answer out.`);
    }
  };
  void solve; void marksOf; void test; void and; void it_;
})();
