/* The ideas of Swap your way. Each one is a sentence that says what there is to find. Stalls and amounts are drawn, everything that can be reached is searched (P.reach),
   and a puzzle is kept only if its thought is needed: the habit named in `trap` brings less, and so do the habits of everybody who takes what looks best. */
(function () {
  'use strict';
  const TR = globalThis.TR, P = TR.places.barter, { THING, first, stop, swap, reach, solve, worth, some, one, more, num, cap, list, LET, sum } = P;
  const range = n => Array.from({ length: n }, (_, i) => i), many = (n, f) => { for (let i = 0; i < n; i++) { const x = f(i); if (x) return x; } return null; };

  /* ---------- things and people ---------- */
  const GROUPS = {}; for (const k in THING) if (!['goat', 'ice', 'pot'].includes(k)) (GROUPS[THING[k][2]] = GROUPS[THING[k][2]] || []).push(k);
  /** n things that are easy to tell apart: every colour group once before one comes again. fix: { place: name }. */
  function things(r, n, fix = {}) {
    const used = new Set(Object.values(fix)), left = r.shuffle(Object.keys(GROUPS).filter(g => !Object.values(fix).some(k => THING[k][2] === g))).concat(r.shuffle(Object.keys(GROUPS))), o = [];
    for (let i = 0; i < n; i++) { if (fix[i]) { o.push(fix[i]); continue; } for (;;) { const l = GROUPS[left.shift()].filter(k => !used.has(k)); if (l.length) { const k = r.pick(l); used.add(k); o.push(k); break; } } } return o;
  }
  const HAIR = ['crop', 'bob', 'spikes', 'braids', 'bald', 'part', 'long'];
  const SHORT = ['crop', 'spikes', 'bald', 'part'];
  const crowd = (r, n) => { const h = r.shuffle(HAIR); return range(n).map(i => ({ hair: h[i % h.length], col: r.int(4), has: i >= h.length || r.chance(0.35) ? [r.pick(['hat', 'glasses'])] : [] })); };

  /* ---------- a market. Stalls are written as [what goes in, what comes out, more], amounts as { kind: n } ---------- */
  const amount = (K, o) => range(K).map(i => o[i] || 0);
  const market = (K, have, stalls, o) => Object.assign({ kinds: [], have: amount(K, have), stalls: stalls.map(([i, x, a]) => Object.assign({ i: amount(K, i), o: amount(K, x) }, a)), wish: 1, goal: 'most' }, o);
  /** The stalls in a new order: those behind the bridge, the bridge, the others. Second: where a stall went. */
  function mix(r, d) { const l = f => r.shuffle(range(d.stalls.length).filter(k => f(d.stalls[k]))), o = l(a => a.far).concat(l(a => a.half), l(a => !a.far && !a.half)); return [Object.assign({}, d, { stalls: o.map(k => d.stalls[k].hot === undefined ? d.stalls[k] : Object.assign({}, d.stalls[k], { hot: o.indexOf(d.stalls[k].hot) })) }), k => o.indexOf(k)]; }

  /* ---------- habits: people who don't look ahead ---------- */
  /** A walk without looking back, made quick: the same amounts are changed in place. choose(stalls that can be paid now, state, way so far) → stall or -1. */
  function play(d, choose, most = 12) {
    const S = d.stalls, K = d.have.length, A = d.after, s = { c: d.have.slice(), n: 0, u: S.map(() => 0), far: 0, last: -1 }, c = s.c, way = [], lim = d.close || 99;
    const can = k => { const a = S[k]; if (a.half) return !s.far; if ((a.far || 0) !== s.far) return false; if (a.all) return sum(c) >= a.all; const x = a.more ? s.u[k] : 0; for (let i = 0; i < K; i++) if (a.i[i] && a.i[i] + x > c[i]) return false; return true; };
    for (let t = 0; t < most && t < lim; t++) {
      const l = []; for (let k = 0; k < S.length; k++) if (can(k)) l.push(k); const k = l.length ? choose(l, s, way) : -1; if (k === undefined || k < 0) break; way.push(k); const a = S[k];
      if (a.half) { s.far = 1; for (let i = 0; i < K; i++) c[i] -= c[i] >> 1; } else if (a.all) { const m = Math.floor(sum(c) / a.all); for (let i = 0; i < K; i++) c[i] = a.o[i] * m; } else { const x = a.more ? s.u[k] : 0; for (let i = 0; i < K; i++) c[i] += a.o[i] - (a.i[i] ? a.i[i] + x : 0); if (a.hot !== undefined && a.hot === s.last) c[a.o.findIndex(Boolean)]++; }
      s.u[k]++; s.n++; s.last = k; if (A) { const q = A.ice !== undefined ? A.ice : c[A.goat] ? A.food : -1; if (q >= 0 && c[q]) c[q]--; } if (d.goal === 'get' && c[d.wish] >= (d.need || 1)) break;
    }
    way.end = c; return way;
  }
  const rate = (d, s, k) => { const a = d.stalls[k]; return a.half ? 0 : a.all ? Math.floor(sum(s.c) / a.all) / sum(s.c) : sum(a.o) / (sum(a.i) + (a.more ? s.u[k] : 0)); }, gives = (d, k) => d.stalls[k].o && d.stalls[k].o[d.wish], eats = (d, k) => d.stalls[k].i && d.stalls[k].i[d.wish];
  const top = (l, f) => l.map(k => [f(k), k]).sort((a, b) => b[0] - a[0] || a[1] - b[1])[0][1], keepWish = (d, can) => { const l = can.filter(k => !eats(d, k)); return l.length ? l : [-1]; };
  /** Always the stall that gives most for each thing. */
  const pretty = d => play(d, (can, s) => { const l = keepWish(d, can); return l[0] < 0 ? -1 : top(l, k => rate(d, s, k)); });
  /** Straight to what is wanted whenever it can be paid; otherwise the pretty one. */
  const straight = d => play(d, (can, s) => { const l = keepWish(d, can), w = l.filter(k => k >= 0 && gives(d, k)); return l[0] < 0 ? -1 : top(w.length ? w : l, k => rate(d, s, k)); });
  /** The shortest line of stalls from what is there to the wish, amounts left aside; at each stall as often as it goes. */
  function through(d) {
    const back = new Map(d.have.map((n, i) => n && i !== d.wish ? [i, []] : null).filter(Boolean)); let way = null;
    for (let step = 0; step < 6 && !way; step++) for (const k of range(d.stalls.length)) { const a = d.stalls[k]; if (a.half || a.all || !a.i.some((n, i) => n && back.has(i))) continue; const from = a.i.findIndex((n, i) => n && back.has(i)); if (back.get(from).length !== step) continue; a.o.forEach((n, i) => { if (n && !back.has(i)) back.set(i, back.get(from).concat(k)); }); if (a.o[d.wish] && !way) way = back.get(from).concat(k); }
    if (!way) return null; let s = first(d); const o = []; for (const k of way) for (let i = 0; i < 12 && !stop(d, s, k) && o.length < 14; i++) { o.push(k); s = swap(d, s, k).s; } return o;
  }
  const value = (d, way) => { const c = way && (way.end || P.end(d, way)); return c ? worth(d, c) : -1; };
  /** The same way with all visits of a stall in one go, if that works as well. */
  function neat(d, way) { const v = value(d, way), l = [...new Set(way)], n = k => way.filter(x => x === k).length, go = (done, left) => { if (!left.length) return done; for (const k of left) { const w = done.concat(Array(n(k)).fill(k)); if (!P.end(d, w)) continue; const x = go(w, left.filter(q => q !== k)); if (x && value(d, x) === v) return x; } return null; }; return l.length > 6 ? way : go([], l) || way; }
  const best = d => { const Z = solve(d, 2200); if (Z && Z.way.length) Z.way = neat(d, Z.way); return Z; };
  /** How often somebody wins who goes anywhere. */
  function luck(r, d, B, n = 100) { let w = 0; for (let i = 0; i < n; i++) { if (value(d, play(d, can => can[r.int(can.length)], 11)) === B) w++; if (w > n * 0.2) return 1; } return w / n; }
  /** People who look at one number only: the biggest deal, the fullest table, the stall that hands over most of the wish. */
  const wanted = (d, s, k) => { const a = d.stalls[k]; return a.half ? 0 : a.all ? sum(s.c) : sum(a.i) + (a.more ? s.u[k] : 0); }, given = (d, s, k) => { const a = d.stalls[k]; return a.half ? 0 : a.all ? Math.floor(sum(s.c) / a.all) : sum(a.o); };
  const keepTop = (d, f) => play(d, (can, s) => { const l = keepWish(d, can); return l[0] < 0 ? -1 : top(l, k => f(d, s, k)); }, 14);
  const HABITS = [d => keepTop(d, wanted), d => keepTop(d, (d, s, k) => -wanted(d, s, k)), d => keepTop(d, given), d => play(d, (can, s) => { const l = keepWish(d, can), w = l.filter(k => k >= 0 && gives(d, k)); return l[0] < 0 ? -1 : top(w.length ? w : l, k => (gives(d, k) || 0) * 10 + wanted(d, s, k) * 0.01); }, 14), d => play(d, (can, s) => { const l = keepWish(d, can), w = l.filter(k => k >= 0 && gives(d, k)); return l[0] < 0 ? -1 : top(w.length ? w : l, k => (gives(d, k) || 0) * 10 - wanted(d, s, k) * 0.01); }, 14)];
  const habit1 = (d, best) => HABITS.some(f => value(d, f(d)) === best);
  /** Does one of those who take what looks best get it right? */
  const easy = (d, best) => value(d, straight(d)) === best || habit1(d, best) || value(d, pretty(d)) === best || (d.stalls.some(a => a.more) && value(d, play(d, (can, s) => { const l = keepWish(d, can), w = l.filter(k => k >= 0 && gives(d, k)); return l[0] < 0 ? -1 : top(w.length ? w : l, k => sum(d.stalls[k].o) / sum(d.stalls[k].i)); })) === best) || (d.stalls.some(a => a.more) && value(d, play(d, can => { const l = keepWish(d, can); return l[0] < 0 ? -1 : top(l, k => sum(d.stalls[k].o) / sum(d.stalls[k].i)); })) === best);

  /* ---------- the finished part ---------- */
  const PLAIN = 'Go to a stall as often as you like. Each one swaps one way only.';
  function part(r, d, x) {
    if (Math.max(...d.have) > 12 || P.ledger(d, x.way).all.some(q => Math.max(...q.s.c) > 12)) return null;      // nobody should have to count more than twelve of a kind
    d.best = value(d, x.way); d.kinds = things(r, d.have.length, x.fix); crowd(r, d.stalls.length).forEach((p, k) => { d.stalls[k] = Object.assign({}, d.stalls[k], d.stalls[k].half ? {} : { p: k === x.man && !SHORT.includes(p.hair) ? Object.assign({}, p, { hair: r.pick(SHORT) }) : p }); }); d.rule = x.rule ? x.rule(d) : PLAIN; d.why = x.why(d);
    return Object.assign({ ask: x.ask ? x.ask(d) : `Bring home as many ${more(d.kinds[d.wish])} as you can.`, data: d, answer: x.way.slice(), trap: { move: 'plan', answer: x.trap.slice() }, d: TR.clamp(x.d, 0.05, 0.95) }, x.with);
  }
  const N = (d, n, i) => some(n, d.kinds[i]), The = (d, k) => 'stall ' + LET(k), hard = (d, S) => 0.05 + 0.055 * d.stalls.length + 0.06 * S.n;
  /** What somebody carries after every stall of this way, stall for stall (the same one several times counts as one stop). */
  const stations = (d, way) => { const L = P.ledger(d, way).all, o = []; way.forEach((k, i) => { if (way[i + 1] !== k) o.push([k, L[i + 1].s.c]); }); return o; };

  /* ---------- 1: one for one ---------- */
  /** How often somebody arrives who goes to any stall that wants what they hold, at most twelve times. */
  function chance(d, K) { let p = range(K).map(k => k === d.wish ? 1 : 0); for (let t = 0; t < 12; t++) p = p.map((x, k) => { if (k === d.wish) return 1; const l = d.stalls.filter(a => a.i[k]); return l.length ? sum(l.map(a => p[a.o.findIndex(Boolean)])) / l.length : 0; }); return p[0]; }
  function wants(r, lv) {
    const L = 2 + lv, dead = 2, more0 = lv < 3 ? 4 : 3, K = L + 1 + dead, W = L, S = range(L).map(i => [{ [i]: 1 }, { [i + 1]: 1 }]), used = new Set(S.map((_, i) => i + '-' + (i + 1))); 
    for (let t = 0; t < 40 && S.length < L + more0; t++) { const late = S.length > L + more0 - 2 && r.chance(lv < 3 ? 0.8 : 0.4), a = late ? r.pick([L + 1, L + 2]) : r.int(L - 1), b = r.chance(0.6) || !late ? L + 1 + r.int(dead) : r.int(Math.min(a, L - 1) + 1); if (a === b || used.has(a + '-' + b) || (b < W && b > a + 1)) continue; used.add(a + '-' + b); S.push([{ [a]: 1 }, { [b]: 1 }]); }
    if (S.length < L + more0 || !range(L - 1).some(i => i && S.filter(s => s[0][i]).length > 1) || S.filter(s => s[0][0]).length < 2) return null;
    const [d, to] = mix(r, market(K, { 0: 1 }, S, { goal: 'get', wish: W })), Z = best(d); if (Z.n !== L) return null;
    const walk = pick => { const had = new Set([0]); return play(d, (can, s) => { const l = can.filter(k => !had.has(d.stalls[k].o.findIndex(Boolean))); if (!l.length) return -1; const k = pick(l); had.add(d.stalls[k].o.findIndex(Boolean)); return k; }); }, a = walk(l => l[0]), z = walk(l => l[l.length - 1]);
    const trap = [a, z].find(w => value(d, w) < 1 && w.length > 1); if (!trap || (lv > 1 && (value(d, a) > 0 || value(d, z) > 0)) || chance(d, K) > 0.19) return null;
    return part(r, d, { way: Z.way, trap, d: 0.2 + 0.12 * L, ask: d => `You have ${P.an(d.kinds[0])} and want the ${one(d.kinds[W])}. Which way?`, rule: () => 'Everybody swaps one for one, and one way only.', why: d => `Seen from the end there is one way: ${range(L).reverse().map(i => `${one(d.kinds[i + 1])} at ${LET(to(i))}`).join(', ')}.` });
  }

  /* ---------- 2: the way round brings more, or less ---------- */
  function detour(r, lv, turned) {
    const nd = lv < 3 ? 2 : lv < 4 ? r.range(2, 3) : 3, long = lv > 3 && r.chance(0.4), K = 2 + nd + (long ? 1 : 0), n = r.range(lv < 2 ? 4 : 6, lv < 2 ? 6 : lv < 3 ? 8 : 12);
    const a = [r.range(2, 4), r.range(1, 2)], m = range(nd).map(() => [r.range(1, 3), r.range(1, 4), r.range(1, 4), r.range(1, 3)]), y0 = Math.floor(n / a[0]) * a[1], ys = m.map(([p, q, u, v]) => Math.floor(Math.floor(n / p) * q / u) * v), taps = m.map(([p, q, u]) => Math.floor(n / p) + Math.floor(Math.floor(n / p) * q / u));
    const all = [y0].concat(ys), most = Math.max(...all), i = all.indexOf(most); if (y0 < 1 || (i === 0) !== turned || all.filter(y => y >= most).length > 1 || most < 2 || most > 8 || (i ? taps[i - 1] : n / a[0]) > 8 || m.some(([p, q, u, v]) => p === q && u === v) || (turned ? Math.max(...ys) : y0) < 1) return null;
    const S = [[{ 0: a[0] }, { 1: a[1] }]]; m.forEach(([p, q, u, v], j) => { if (long && j === nd - 1) return; S.push([{ 0: p }, { [2 + j]: q }], [{ [2 + j]: u }, { 1: v }]); }); if (long) { if (i === nd) return null; const [p, q, u, v] = m[nd - 1], j = nd + 1; S.push([{ 0: p }, { [j]: q }], [{ [j]: 1 }, { [j + 1]: 1 }], [{ [j + 1]: u }, { 1: v }]); }
    if (S.length > 8) return null; const [d] = mix(r, market(K, { 0: n }, S)), Z = best(d); if (!Z || Z.best !== most || Z.way.some(k => !P.end(d, Z.way) || (turned ? !gives(d, k) || !d.stalls[k].i[0] : d.stalls[k].i[0] && gives(d, k)))) return null; const T = stations(d, Z.way), over = T.slice(0, -1).map(([k]) => d.stalls[k].o.findIndex(Boolean)); if (!turned && new Set(over).size !== T.length - 1 || (!turned && T.length !== (long && over.includes(nd + 2) ? 3 : 2))) return null;
    if (lv > 2 && (turned ? value(d, pretty(d)) === most : easy(d, most))) return null; if (luck(r, d, Z.best) > 0.2) return null;
    const trap = turned ? pretty(d) : play(d, can => { const l = can.filter(k => gives(d, k) && d.stalls[k].i[0]); return l.length ? l[0] : -1; }), y = value(d, trap); if (y >= most || y < 1) return null; const last = T.slice(0, -1).map(([, c], j) => [c[over[j]], over[j]]);
    return part(r, d, { way: Z.way, trap, d: hard(d, Z), why: d => turned ? `Straight on: ${N(d, n, 0)}, ${N(d, most, 1)}. The way round over ${more(d.kinds[d.stalls[trap[0]].o.findIndex(Boolean)])} starts well and ends with ${num(y)}.` : `The way round brings more: ${[[n, 0], ...last, [most, 1]].map(([x, q]) => N(d, x, q)).join(', ')}. Straight on it is only ${num(y)}.` });
  }

  /* ---------- 3: the last stall wants some of the first thing too ---------- */
  function keep(r, lv) {
    const two = lv > 4 && r.chance(0.5), p = r.range(1, 3), q = r.range(1, 3), a = r.range(1, 3), b = r.range(1, 2), n = r.range(lv < 4 ? 5 : 7, lv < 4 ? 9 : 13), S = [[{ 0: p }, { 2: q }]]; let K = 4;
    if (two) { const p2 = r.range(1, 3), q2 = r.range(1, 3); S.push([{ 0: p2 }, { 4: q2 }], [{ 2: b, 4: r.range(1, 2) }, { 1: 1 }]); K = 5; } else S.push([{ 0: a, 2: b }, { 1: 1 }]);
    S.push(r.chance(0.5) ? [{ 2: r.range(3, 5) }, { 1: 1 }] : [{ 0: r.range(4, 6) }, { 1: 1 }], [{ 0: r.range(1, 2) }, { 3: r.range(1, 3) }]); if (lv > 3) S.push([{ 3: r.range(3, 5) }, { 1: 1 }]);
    const [d, to] = mix(r, market(K, { 0: n }, S)), Z = best(d); if (!Z || Z.best < (lv < 4 ? 1 : 2) || Z.best > 4 || Z.n > 8 || (lv > 2 && easy(d, Z.best))) return null; const M = to(0), F = to(two ? 2 : 1), x = Z.way.filter(k => k === M).length; if (Z.way.some(k => k !== M && k !== F && !(two && k === to(1))) || (!two && n - x * p < 1)) return null;
    const trap = play(d, can => can.includes(M) ? M : can.find(k => k === F) !== undefined ? F : top(can, k => gives(d, k) || 0), 12), y = value(d, trap); if (y >= Z.best || y < 0 || luck(r, d, Z.best) > 0.2) return null;
    const c = Z.way.filter(k => k === M).length * p, e = two ? Z.way.filter(k => k === to(1)).length * S[1][0][0] : n - c;
    return part(r, d, { way: Z.way, trap, d: hard(d, Z), why: d => two ? `Stall ${LET(F)} wants both, so share out: ${N(d, c, 0)} go to ${LET(M)} and ${num(e)} to ${LET(to(1))}. That makes ${N(d, Z.best, 1)}.` : `Stall ${LET(F)} wants ${more(d.kinds[0])} too. So only ${N(d, c, 0)} go to ${LET(M)}, and ${num(e)} stay${e === 1 ? 's' : ''} in the cart.` });
  }

  /* ---------- 4: the best price leaves something that buys nothing ---------- */
  function rest(r, lv) {
    const offers = lv < 5 ? 3 : r.range(3, 4), n = r.range(7, lv < 5 ? 11 : 14), l = r.sample([[2, 1], [3, 2], [4, 3], [5, 3], [5, 4], [3, 1], [4, 2], [6, 5], [6, 4], [7, 5]], offers), via = lv > 4 && r.chance(0.6) ? r.int(offers) : -1, S = []; l.forEach(([a, b], i) => { if (i === via) S.push([{ 0: a }, { 2: b + 1 }], [{ 2: b + 1 }, { 1: b }]); else S.push([{ 0: a }, { 1: b }]); }); if (via < 0) S.push([{ 0: 2 }, { 2: 3 }], [{ 2: r.range(4, 5) }, { 1: 1 }]);
    const [d, to] = mix(r, market(3, { 0: n }, S)), Z = best(d); if (!Z || Z.best > 9 || Z.n > 7 || Z.n < (lv > 4 ? 3 : 2) || easy(d, Z.best)) return null; const end = P.end(d, Z.way); if (end[0] || end[2]) return null;
    const direct = range(d.stalls.length).filter(k => d.stalls[k].i[0] && gives(d, k)), G = top(direct, k => rate(d, null, k)), trap = play(d, can => { const c = can.filter(k => direct.includes(k)); return can.includes(G) ? G : c.length ? top(c, k => rate(d, null, k)) : -1; }), y = value(d, trap), left = P.end(d, trap)[0], on = reach(d, { c: P.end(d, trap), n: trap.length, u: d.stalls.map((_, k) => trap.filter(x => x === k).length), far: 0 }); if (y >= Z.best || !left || !on || on.best > y) return null;      // and nothing more can be had from there
    const big = play(d, can => { const c = can.filter(k => direct.includes(k)); return c.length ? top(c, k => d.stalls[k].i[0]) : -1; }), small = play(d, can => { const c = can.filter(k => direct.includes(k)); return c.length ? top(c, k => -d.stalls[k].i[0]) : -1; }); if ((lv > 3 && (value(d, big) === Z.best || value(d, small) === Z.best)) || luck(r, d, Z.best) > 0.2) return null;
    const cnt = range(d.stalls.length).map(k => Z.way.filter(x => x === k).length), T = ['', 'once', 'twice', 'three times', 'four times', 'five times'];
    return part(r, d, { way: Z.way, trap, d: hard(d, Z), why: d => `${cap(list(range(d.stalls.length).filter(k => cnt[k]).map(k => `${T[cnt[k]]} ${LET(k)}`)))}: nothing is left over. ${LET(G)} looks best, but leaves ${N(d, left, 0)}, too few for one more ${one(d.kinds[1])}.` });
  }

  /* ---------- 5: give away what you came for ---------- */
  function give(r, lv, stay) {
    const w = r.range(1, 2), s = stay ? r.range(5, 9) : r.range(2, 5), X = [{ 1: 1 }, { 2: stay ? r.range(1, 2) : r.range(2, 5) }], F = [{ 2: r.range(1, stay ? 2 : 3), 0: r.range(1, 2) }, { 1: r.range(1, stay ? 2 : 3) }], S = [X, F, [{ 0: r.range(2, 4) }, { 1: 1 }]], K = lv < 7 && !stay ? 4 : 5; S.push([{ 0: r.range(1, stay ? 3 : 2) }, { 3: r.range(1, stay ? 4 : 3) }], [{ 3: r.range(2, 5) }, { 1: stay ? r.range(1, 3) : 1 }]); if (K > 4) S.push([stay ? { 0: r.range(2, 3) } : { 1: 1 }, { 4: r.range(1, 3) }], [{ 4: r.range(1, 3) }, { [r.pick([0, 3])]: 1 }]);
    const [d, to] = mix(r, market(K, { 0: s, 1: w }, S)), Z = best(d); if (!Z || Z.best < 3 || Z.best > 7 || Z.n > 8 || Z.n < 3) return null; const x = to(0); if (easy(d, Z.best)) return null;
    /* turned: what comes back for it is worth less than the thing itself */
    if (stay) { if (Z.way.some(k => eats(d, k)) || stop(d, first(d), x)) return null; const Y = reach(d, swap(d, first(d), x).s); if (!Y || !Y.way.length || Y.best < 2 || Y.best >= Z.best) return null; let lucky = 0; for (let i = 0; i < 60; i++) if (value(d, play(d, can => { const l = can.filter(k => !eats(d, k)); return l.length ? l[r.int(l.length)] : -1; }, 11)) === Z.best) lucky++; if (lucky > 10) return null; /* the one who keeps it and then goes anywhere */ return part(r, d, { way: Z.way, trap: [x].concat(Y.way), d: hard(d, Z), why: d => `If you give ${w === 1 ? `the ${one(d.kinds[1])}` : P.an(d.kinds[1])} away first, at ${LET(x)}, you end with ${num(Y.best)} at the most. If you keep ${w === 1 ? 'it' : 'both'}, with ${num(Z.best)}.` }); }
    if (!Z.way.includes(x)) return null;
    const held = Object.assign({}, d, { stalls: d.stalls.map(a => a.i[1] ? Object.assign({}, a, { i: a.i.map(q => q ? 99 : 0) }) : a) }), H = solve(held); if (!H || H.best >= Z.best || H.best <= w || !H.way.length || luck(r, d, Z.best, 60) > 0.15) return null; const give1 = Z.way.find(k => eats(d, k));
    return part(r, d, { way: Z.way, trap: H.way, d: hard(d, Z), why: d => `If you keep ${w === 1 ? `the ${one(d.kinds[1])}` : `both ${more(d.kinds[1])}`}, you end with ${num(H.best)}. If you give ${w === 1 ? 'it' : 'some'} away at ${LET(give1)}, you end with ${num(Z.best)}.` });
  }

  /* ---------- 6: no time for the good price ---------- */
  function close(r, lv) {
    const lim = r.range(3, lv < 8 ? 5 : 6), n = r.range(8, 14), S = [[{ 0: r.range(1, 2) }, { 1: r.range(1, 2) }], [{ 0: r.range(4, 6) }, { 1: r.range(2, 5) }], [{ 0: r.range(3, 4) }, { 2: r.range(2, 5) }], [{ 2: r.range(1, 3) }, { 1: r.range(1, 3) }]]; if (lv > 6) S.push([{ 0: r.range(2, 5) }, { 3: r.range(3, 6) }], [{ 3: r.range(2, 4) }, { 1: r.range(1, 4) }]); else if (r.chance(0.5)) S.push([{ 0: r.range(3, 5) }, { 1: r.range(1, 4) }]);
    const raw = market(lv > 6 ? 4 : 3, { 0: n }, S), [d] = mix(r, Object.assign(raw, { close: lim })), Z = best(d); if (!Z || Z.best < 3 || Z.best > 12 || Z.n < 3) return null; const free = solve(Object.assign({}, d, { close: 0 })); if (!free || free.best <= Z.best || free.n <= lim) return null; const trap = free.way.slice(0, lim), y = value(d, trap);
    if (y >= Z.best || y < 0 || easy(d, Z.best) || luck(r, d, Z.best, 60) > 0.13) return null;
    return part(r, d, { way: Z.way, trap, d: hard(d, Z) + 0.05, rule: () => `The market closes after ${num(lim)} swaps.`, why: d => `${cap(N(d, free.best, 1))} would take ${num(free.n)} swaps, and there is time for ${num(lim)}. ${cap(num(Z.best))} is the most then, with ${list([...new Set(Z.way)].sort((a, b) => a - b).map(LET))}.` });
  }

  /* ---------- 7: what melts ---------- */
  const MELT = d => 'After every swap one ice cube melts.';
  function ice(r, lv, late) {
    const c = r.range(3, 6), n = r.range(2, 6), K = 4; let S;
    if (!late) S = [[{ 0: r.range(1, 2) }, { [r.pick([1, 3])]: r.range(1, 4) }], [{ 2: r.range(1, 2) }, { 1: r.range(1, 4) }], [{ 3: r.range(1, 3) }, { 1: r.range(1, 3) }], [{ 2: r.range(1, 3) }, { 3: r.range(1, 3) }]];
    else S = [[{ 0: r.range(1, 2), [r.pick([2, 3])]: r.range(1, 3) }, { 1: r.range(2, 4) }], [{ 2: r.range(1, 3) }, { 3: r.range(1, 4) }], [{ 0: 1 }, { 1: 1 }], [{ 2: r.range(2, 3) }, { 1: 1 }]]; if (lv > 6) S.push([{ 0: r.range(1, 3) }, { 2: r.range(1, 3) }]);
    const [d] = mix(r, market(K, { 0: c, 2: n }, S, { after: { ice: 0 } })), Z = best(d); if (!Z || Z.best < 3 || Z.best > 12 || Z.n < 3 || Z.n > 7 || easy(d, Z.best)) return null; const cold = k => d.stalls[k].i[0] > 0, eager = play(d, can => { const l = can.filter(cold), q = l.length ? l : can; return top(q, k => rate(d, null, k)); });
    const wait = play(d, can => { const l = can.filter(k => !cold(k)), q = l.length ? l : can; return top(q, k => rate(d, null, k)); }); if (late ? cold(Z.way[0]) || value(d, eager) === Z.best : !cold(Z.way[0]) || value(d, wait) === Z.best || value(d, eager) === Z.best) return null; if (luck(r, d, Z.best) > 0.2) return null;
    const trap = late ? eager : wait, y = value(d, trap); if (y < 0) return null; const A = Object.assign({}, d, { stalls: d.stalls }), firstCold = reachFrom(A, k => cold(k)), firstDry = reachFrom(A, k => !cold(k)); if (late ? firstCold >= Z.best : firstDry >= Z.best) return null; const used = Z.way.findIndex(cold); if (used < 0) return null;
    return part(r, d, { way: Z.way, trap, d: hard(d, Z), fix: { 0: 'ice' }, rule: MELT, why: d => late ? `The ice is worth most at ${LET(Z.way[used])}. Swapped at once, it brings ${N(d, firstCold, 1)} at the most; so ${num(used)} other ${used === 1 ? 'swap comes' : 'swaps come'} first.` : `The ice can’t wait. If anything else is swapped first, ${N(d, firstDry, 1)} are the most; ice first makes ${num(Z.best)}.` });
  }
  /** The best that can be had if the first swap is of this kind. */
  function reachFrom(d, ok) { const s = first(d); let best = 0; for (const k of range(d.stalls.length)) if (ok(k) && !stop(d, s, k)) { const x = reach(d, swap(d, s, k).s); if (x) best = Math.max(best, x.best); } return best; }

  /* ---------- 8: what eats ---------- */
  function goat(r, lv, stay) {
    const n = r.range(5, 9), G = 0, F = 2, S = [[{ [G]: 1 }, stay ? { 1: 1 } : { 3: r.range(1, 2) }], [{ [F]: r.range(1, 2) }, { 1: r.range(1, 2) }], [{ [F]: r.range(2, 4) }, { 3: r.range(1, 3) }], [{ 3: r.range(1, 3), ...(stay ? { [G]: 1 } : {}) }, { 1: stay ? r.range(3, 6) : r.range(1, 3) }]]; if (!stay) S.push([{ [G]: 1, 3: r.range(1, 2) }, { 1: r.range(1, 3) }]); if (lv > 8) S.push([{ [F]: r.range(1, 3) }, { 4: r.range(1, 4) }], [{ 4: r.range(2, 4) }, { 1: r.range(1, 3) }]);
    const [d] = mix(r, market(lv > 8 ? 5 : 4, { [G]: 1, [F]: n }, S, { after: { goat: G, food: F } })), Z = best(d); if (!Z || Z.best < 3 || Z.best > 11 || Z.n < 3 || Z.n > 8 || easy(d, Z.best)) return null; const sells = k => d.stalls[k].i[G] > 0, at = Z.way.findIndex(sells); if (stay ? at < 1 : at !== 0) return null;
    const out = reachFrom(d, sells), held = reachFrom(d, k => !sells(k)); if (stay ? out >= Z.best : held >= Z.best) return null; const eager = play(d, can => { const l = can.filter(sells); return top(l.length ? l : can, k => rate(d, null, k)); }), wait = play(d, can => { const l = can.filter(k => !sells(k)); return top(l.length ? l : can, k => rate(d, null, k)); }), trap = stay ? eager : wait, y = value(d, trap); if (value(d, stay ? wait : eager) >= Z.best || y >= Z.best || y < 0 || luck(r, d, Z.best) > 0.2) return null;
    return part(r, d, { way: Z.way, trap, d: hard(d, Z), fix: { 0: 'goat' }, rule: d => `As long as the goat is with you, it eats one ${one(d.kinds[F])} after every swap.`, why: d => stay ? `The goat is worth most at ${LET(Z.way[at])}, even though it eats. Swapped first, it leaves you with ${N(d, out, 1)} at the most.` : `As long as the goat is there, it eats. Swapped first at ${LET(Z.way[0])}, it leaves you ${N(d, Z.best, 1)}; later, ${num(held)} at the most.` });
  }

  /* ---------- 9: buy the set, swap on what you don't want ---------- */
  function set(r, lv, turned) {
    const n = r.range(5, lv < 9 ? 9 : 11), S = [[{ 0: turned ? r.range(4, 7) : r.range(3, 6) }, { 1: 1, 2: 1, 3: 1 }], [{ 0: turned ? r.range(2, 3) : r.range(3, 5) }, { 1: 1 }], [{ 2: 1 }, { 0: r.range(1, 2) }], [{ 3: 1 }, { 0: r.range(1, 2) }], [{ 2: 1, 3: 1 }, { 0: r.range(1, 4) }]], K = lv > 8 || turned ? 6 : 5; S.push([{ 0: r.range(2, 5) }, { 1: 1, 4: r.range(1, 2), [r.pick([2, 3, 4])]: 1 }]); if (K > 5) S.push([{ 0: r.range(1, 3) }, { 5: r.range(1, 3) }], [{ 5: r.range(2, 4) }, { 1: 1 }]);
    if (S[5][0][0] < S[1][0][0] || S[5][0][0] >= S[0][0][0] || sum(Object.values(S[5][1])) < 3) return null; const p = S[0][0][0], back = Math.max(S[2][1][0] + S[3][1][0], S[4][1][0]); if (back >= p || S[2][1][0] + S[3][1][0] === S[4][1][0] || n < p) return null; const [d, to] = mix(r, market(K, { 0: n }, S)), Z = best(d); if (!Z || Z.best < 2 || Z.best > 5 || Z.n > 8 || Z.n < 3 || easy(d, Z.best)) return null; const B = to(0), D = to(1), C = to(5); if (Z.way.includes(B) === turned) return null;
    const plain = play(d, can => can.includes(D) ? D : -1), sell = pair => play(d, can => can.includes(B) ? B : pair && can.includes(to(4)) ? to(4) : can.includes(to(2)) ? to(2) : can.includes(to(3)) ? to(3) : can.includes(D) ? D : -1), off = solve(Object.assign({}, d, { stalls: d.stalls.map((a, k) => k === B ? Object.assign({}, a, { i: a.i.map(q => q ? 99 : 0) }) : a) })).best;
    const cheap = play(d, can => can.includes(C) ? C : can.includes(to(2)) ? to(2) : can.includes(to(3)) ? to(3) : can.includes(D) ? D : -1), traps = (turned ? [sell(true), sell(false), cheap] : [plain, sell(false), sell(true), cheap, cheap]).filter(w => w.length < 9 && value(d, w) >= 1 && value(d, w) < Z.best); if (!traps.length || (!turned && off >= Z.best) || luck(r, d, Z.best) > 0.2) return null; const with1 = turned ? reachFrom(d, k => k === B) : 0; if (turned && with1 >= Z.best) return null; const pair = Z.way.includes(to(4));
    return part(r, d, { way: Z.way, trap: r.pick(traps), d: hard(d, Z), why: d => turned ? `This time the set at ${LET(B)} costs too much for what the rest brings back. With it ${num(with1)} ${with1 === 1 ? 'is' : 'are'} the most, without it ${N(d, Z.best, 1)}.` : `The set at ${LET(B)} pays, because somebody wants the rest${pair ? `: ${LET(to(4))} takes both together` : ''}. Without it ${off === 1 ? 'one is' : num(off) + ' are'} the most, with it ${N(d, Z.best, 1)}.` });
  }

  /* ---------- 10: the man who counts and doesn't look ---------- */
  function junk(r, lv, turned) {
    const per = r.range(2, 4), a = r.range(1, 3), b = r.range(1, 3), S = [[{}, { 1: 1 }, { all: per }], [{ 0: 1 }, { 2: r.range(2, 4) }], [{ 3: r.range(1, 2) }, { 1: 1 }], [{ 0: 1 }, { 1: r.range(1, 2) }], [{ 3: 1 }, { 2: r.range(1, 3) }], [{ 2: r.range(2, 3) }, turned && r.chance(0.5) ? { 1: 1 } : { 3: 1 }]]; if (lv > 9) S.push([{ 2: 1 }, { 4: r.range(1, 2) }]);
    const [d, to] = mix(r, market(lv > 9 ? 5 : 4, { 0: a, 3: b }, S)), Z = solve(d, 2200); if (!Z || Z.best < 3 || Z.best > 6 || Z.n > 8 || Z.n < 3) return null; const J = to(0), uses = Z.way.filter(k => k === J).length; if (turned ? uses : uses !== 1 || Z.way[Z.n - 1] !== J) return null; if (easy(d, Z.best)) return null; Z.way = neat(d, Z.way);
    const off = turned ? null : solve(Object.assign({}, d, { stalls: d.stalls.map((q, k) => k === J ? Object.assign({}, q, { all: 99 }) : q) })), now = sum(d.have); let trap = off && off.way, y = off && off.best, c = 0;
    if (turned) { const T = states(Object.assign({}, d, { stalls: d.stalls.map((q, k) => k === J ? Object.assign({}, q, { all: 99 }) : q) })); if (!T) return null; const [m, q] = T.all.map(([x, i]) => [sum(x), i]).sort((x, z) => z[0] - x[0] || x[1] - z[1])[0]; c = m; y = Math.floor(m / per); if (y >= Z.best || y < 1) return null; trap = neat(d, T.Z.to(q)).concat(J); } else { if (y >= Z.best || !trap.length) return null; c = sum(P.end(d, Z.way.slice(0, -1))); }
    if (trap.length > 9 || luck(r, d, Z.best) > 0.2) return null;
    /* from 11 on the trick alone isn't enough: whatever makes more things, and then to him */
    if (lv > 10 && !turned) { const w = play(d, (can, s) => { const l = can.filter(k => k !== J && !gives(d, k) && given(d, s, k) > wanted(d, s, k)); return l.length ? top(l, k => given(d, s, k) - wanted(d, s, k)) : -1; }, 14); if (!P.end(d, w.concat(J)) || value(d, w.concat(J)) === Z.best) return null; }
    return part(r, d, { way: Z.way, trap, d: hard(d, Z), rule: d => `The man at ${LET(J)} takes all you have, ${more(d.kinds[1])} too, and gives one ${one(d.kinds[1])} for every ${num(per)} things.`, man: J, why: d => turned ? `More than ${num(c)} things can’t be made, and for those the man at ${LET(J)} gives ${num(y)}. Without him it is ${N(d, Z.best, 1)}.` : `The man at ${LET(J)} counts and doesn’t look. So make ${num(now)} things into ${num(c)} small ones first: ${N(d, Z.best, 1)}. Without him it is ${num(y)}.` });
  }

  /* ---------- 11: half of every pile ---------- */
  /** The most that can be had by crossing with two or more of a kind. */
  function piled(d, T) { const seen = new Set([d.have.join()]), row = [first(d)]; let most = 0; for (const s of row) { if (Math.max(...s.c) > 1) { const x = reach(d, swap(d, s, T).s); if (x) most = Math.max(most, x.best); } for (const k of range(d.stalls.length)) if (k !== T && !d.stalls[k].far && !stop(d, s, k)) { const q = swap(d, s, k).s, id = q.c.join(); if (!seen.has(id)) { seen.add(id); row.push(q); } } } return most; }
  function troll(r, lv) {
    const n = lv < 10 ? r.range(4, 6) : r.range(5, 7), S = [[{}, {}, { half: 1 }], [{ 0: r.range(1, 3) }, { 2: r.range(1, 2) }], [{ 0: r.range(1, 3) }, { 3: r.range(1, 2) }], [{ 0: r.range(1, 3) }, { 4: r.range(1, 2) }], [{ 2: 1 }, { 1: r.range(1, 3) }, { far: 1 }], [{ 3: 1 }, { 1: r.range(1, 3) }, { far: 1 }], [{ 0: r.range(1, 3) }, { 1: r.range(1, 2) }, { far: 1 }], [{ 4: 1 }, { 1: r.range(1, 3) }, { far: 1 }]];
    const [d] = mix(r, market(5, { 0: n }, S)), T = d.stalls.findIndex(a => a.half), Z = solve(d, 2200); if (!Z || Z.best < 3 || Z.best > 9 || Z.n < 4 || Z.n > 9 || easy(d, Z.best)) return null;
    if (lv > 9) { const w = play(d, (can, s, way) => { if (s.far) return top(can, k => rate(d, null, k)); const l = can.filter(k => k !== T && !way.includes(k)); return l.length ? l[0] : T; }, 14); if (value(d, w) === Z.best) return null; }
    Z.way = neat(d, Z.way); const at = Z.way.indexOf(T), before = P.end(d, Z.way.slice(0, at)); if (Math.max(...before) > 1 || before.filter(Boolean).length < 2) return null;
    /* the habit: everything into what brings most behind the bridge */
    const bestFar = top(range(d.stalls.length).filter(k => d.stalls[k].far), k => rate(d, null, k)), kind = d.stalls[bestFar].i.findIndex(Boolean), M = d.stalls.findIndex(a => !a.half && a.o[kind]); const trap = play(d, (can, s) => { if (!s.far) return M >= 0 && can.includes(M) ? M : T; const l = can.filter(k => gives(d, k)); return l.length ? top(l, k => rate(d, null, k)) : -1; }), y = value(d, trap); if (y >= Z.best || y < 0 || luck(r, d, Z.best) > 0.2) return null;
    /* from 10 on the trick alone, one of everything that can be had, isn't enough; and the most that a pile can bring is searched */
    const pile = piled(d, T); if (pile >= Z.best || pile < y) return null;
    return part(r, d, { way: Z.way, trap, d: hard(d, Z), rule: () => 'You cross only once. The troll keeps half of every pile. A single thing he can’t halve.', why: d => `One of each is safe: ${list(before.map((x, i) => x ? P.an(d.kinds[i]) : null).filter(Boolean))} bring ${N(d, Z.best, 1)}. With a pile it is at most ${num(pile)}.` });
  }

  /* ---------- 12: once round the market ---------- */
  function round(r, lv) {
    const n = r.range(2, 4), need = n + (lv > 10 ? r.range(2, 3) : r.range(1, 2)), K = lv < 10 ? 5 : 6, S = [[{ 0: need }, { 1: 1 }], [{ 0: r.range(1, 2) }, { 2: r.range(1, 3) }], [{ 2: r.range(1, 3) }, { 3: r.range(1, 3) }], [{ 3: r.range(1, 3) }, { 0: r.range(1, 3) }], [{ 0: 1 }, { 4: r.range(1, 2) }], [{ 4: r.range(1, 3) }, { [r.pick([0, 2, 3])]: 1 }]]; if (K > 5) S.push([{ 3: 1 }, { 5: r.range(1, 2) }], [{ 5: r.range(1, 3) }, { [r.pick([0, 2])]: r.range(1, 2) }]);
    const [d, to] = mix(r, market(K, { 0: n }, S, { goal: 'get' })), Z = best(d); if (!Z || !Z.best || Z.n < 4 || Z.n > 9) return null; const c = P.end(d, Z.way.slice(0, -1)); if (easy(d, 1) || luck(r, d, Z.best) > 0.12) return null;
    /* the habit: walks on to something new until everything has been seen once */
    const trap = play(d, (can, s, way) => { const l = can.filter(k => !way.includes(k)); return l.length ? top(l, k => rate(d, null, k)) : -1; }), y = value(d, trap); if (y > 0 || trap.length < 2) return null; const T = stations(d, Z.way).slice(0, -1); if (T.length > 5 || new Set(T.map(x => x[0])).size < 3) return null;      // a round, not there and back
    return part(r, d, { way: Z.way, trap, d: hard(d, Z), ask: d => `The ${one(d.kinds[1])} costs ${some(need, d.kinds[0])}. You have ${num(n)}. Which way?`, why: d => `Once round the market makes more of them: ${num(n)} ${more(d.kinds[0])} at the start, ${num(c[0])} at the end. Then the ${one(d.kinds[1])} can be had.` });
  }

  /* ---------- laws ---------- */
  const NEVER = (...h) => ({ holds: [1, h[0], 0, 0], breaks: Object.assign(h[0] ? {} : { 1: 'With some swaps you have more things, with some fewer.' }, { 2: 'Things change hands here, not places.', 3: 'Nothing is split here.' }) });
  /** Everything that can be reached: [[amounts, number of the state]], and the search itself. */
  function states(d) { const Z = reach(Object.assign({}, d, { goal: 'most', wish: 0 }), first(d), 900); return Z && { Z, all: range(Z.size).map(q => [Z.state(q), q]) }; }
  const same = (a, b) => a.every((x, i) => x === b[i]), apart = (a, b) => a.reduce((s, x, i) => s + Math.abs(x - b[i]), 0);
  /** Four bags, and only one can be filled. how: count (every stall gives as many as it takes) · worth (all swaps are fair) · odd (always two more or two fewer). */
  function fair(r, lv) {
    const how = lv < 6 ? 'count' : lv < 8 ? r.pick(['count', 'worth']) : r.pick(['worth', 'odd']), K = lv < 6 ? 3 : lv < 9 ? r.range(3, 4) : 4, w = [1].concat(r.shuffle([2, 3, 4]).slice(0, K - 1)), S = [], used = new Set(), n = lv < 6 ? 5 : r.range(5, lv < 9 ? 6 : 7), stalls = lv < 6 ? 5 : lv < 9 ? 6 : lv < 11 ? 7 : 8;
    for (let t = 0; t < 60 && S.length < stalls; t++) {
      const a = range(K).map(() => 0), b = a.slice(), k = r.sample(range(K), r.chance(0.35) && K > 2 ? 3 : 2);
      if (how === 'count') { const x = r.range(1, 2); if (k.length > 2) { a[k[0]] = 1; a[k[1]] = 1; b[k[2]] = 2; if (r.chance(0.5)) { a.splice(0, K, ...b.splice(0, K, ...a)); } } else { a[k[0]] = x; b[k[1]] = x; } }
      else if (how === 'worth') { const [p, q, z] = k; if (k.length > 2) { a[p] = 1; a[q] = 1; if ((w[p] + w[q]) % w[z]) continue; b[z] = (w[p] + w[q]) / w[z]; } else { const g = w[p] * w[q] / (w[p] % w[q] && w[q] % w[p] ? 1 : Math.min(w[p], w[q])); a[p] = g / w[p]; b[q] = g / w[q]; } if (r.chance(0.5)) a.splice(0, K, ...b.splice(0, K, ...a)); }
      else { const x = r.range(1, 2); a[k[0]] = x; b[k[1]] = x + 2; if (k.length > 2) { b[k[1]] = x + 1; b[k[2]] = 1; } if (r.chance(0.5)) a.splice(0, K, ...b.splice(0, K, ...a)); }
      const id = a + '>' + b; if (used.has(id) || Math.max(...a, ...b) > 4 || same(a, b)) continue; used.add(id); S.push([Object.fromEntries(a.map((x, i) => [i, x])), Object.fromEntries(b.map((x, i) => [i, x]))]);
    }
    if (S.length < 4) return null; const have = range(K).map(() => 0); for (let i = 0; i < n; i++) have[r.int(K)]++; if (have.some(x => x > 4)) return null; const [d] = mix(r, market(K, have, S, { goal: 'bag', bags: [], wish: 0 })), A = states(d); if (!A || A.all.length < 6) return null; const seen = new Set(A.all.map(([c]) => c.join())), size = sum(have);
    if (how !== 'count' && d.stalls.every(a => sum(a.i) === sum(a.o))) return null; const good = r.shuffle(A.all).find(([c, q]) => { const l = A.Z.to(q).length; return l >= (lv < 6 ? 3 : lv < 10 ? 4 : 5) && l <= 8 && sum(c) >= 2 && sum(c) <= 6 && apart(c, have) > 2; }); if (!good) return null; const wrong = [];
    for (let t = 0; t < 80 && wrong.length < 3; t++) { const c = r.pick(A.all)[0].slice(), i = r.int(K), up = r.chance(0.5) ? 1 : -1; c[i] += up; if (c[i] < 0 || sum(c) < 2 || sum(c) > 6 || seen.has(c.join()) || wrong.some(x => same(x, c)) || apart(c, have) < 3) continue; if (how === 'odd' && (sum(c) - size) % 2 === 0) continue; if (how === 'worth' && !wrong.length && t < 50 && sum(c) !== size) continue; wrong.push(c); } if (wrong.length < 3) return null;
    const bags = r.shuffle([good[0]].concat(wrong)), at = bags.indexOf(good[0]); d.bags = bags; const Z = { way: neat(d, A.Z.to(good[1])), n: A.Z.to(good[1]).length, best: 1 };
    /* the habit: towards a bag that looks near, until one thing is missing or too many */
    const near = A.all.map(([c, q]) => [Math.min(...wrong.map(b => apart(c, b))) * 10 + A.Z.to(q).length + (same(c, good[0]) ? 99 : 0), q]).sort((a, b) => a[0] - b[0])[0], trap = A.Z.to(near[1]); if (!trap.length) return null; const off = c => Math.min(...bags.map(b => apart(c, b))), close2 = (() => { let s = first(d); for (let i = 0; i < 8; i++) { const l = range(d.stalls.length).filter(k => !stop(d, s, k)).map(k => [off(swap(d, s, k).s.c), k]).sort((a, b) => a[0] - b[0] || a[1] - b[1])[0]; if (!l || l[0] >= off(s.c)) break; s = swap(d, s, l[1]).s; } return same(s.c, good[0]); })(); if (close2) return null; { let w = 0; for (let i = 0; i < 100; i++) { let q = first(d); for (let j = 0; j < 8; j++) { if (bags.some(b => same(q.c, b))) { w++; break; } const l = range(d.stalls.length).filter(k => !stop(d, q, k)); if (!l.length) break; q = swap(d, q, l[r.int(l.length)]).s; } } if (w > 16) return null; } const total = c => sum(c.map((x, i) => x * w[i])), u = have[0];
    return part(r, d, { way: Z.way, trap, d: hard(d, Z) - 0.1, ask: () => 'Which bag can be filled? Swap until your cart holds exactly that.', rule: () => 'Go home with exactly what is in one of the bags. Only one of them can be filled.', why: d => how === 'count' ? `Every stall gives as many things as it takes. You start with ${num(size)}, and only bag ${at + 1} has ${num(size)}.` : how === 'odd' ? `Every swap makes two things more or two fewer. ${cap(num(size))} is ${size % 2 ? 'odd' : 'even'}, and only bag ${at + 1} has an ${size % 2 ? 'odd' : 'even'} number.` : `Counted in ${more(d.kinds[0])}, ${range(K).slice(1).map(i => `${P.an(d.kinds[i])} is ${num(w[i])}`).join(', ')}. You have ${num(total(have))}, and so has only bag ${at + 1}.`, with: { law: Object.assign({ without: trap.slice() }, NEVER(how === 'count' ? 1 : 0)) } });
  }
  /** Count back from the end: just enough is there. */
  function parts(r, lv, turned) {
    const deep = lv > 6, need = lv > 8 && r.chance(0.5) ? 2 : 1, a = r.range(1, 2), b = r.range(1, 2), [p, q] = [r.range(1, 3), r.range(1, 2)], [u, v] = [r.range(1, 3), r.range(1, 2)], [x, y] = [r.range(1, 3), r.range(1, 3)], up = Math.ceil, m = need * b * u, n = up(need * a / q) * p + (deep ? up(m / y) * x : up(need * b / v) * u);
    if (n < 4 || n > 10 || (p === u && q === v && !deep)) return null; const S = [[{ 2: a, 3: b }, { 1: 1 }], [{ 0: p }, { 2: q }], deep ? [{ 4: u }, { 3: 1 }] : [{ 0: u }, { 3: v }]]; if (deep) S.push([{ 0: x }, { 4: y }]); const [e, f, g] = [r.range(1, 3), r.range(1, 2), r.range(2, 4)], dear = need * up(g / f) * e; if (turned && (dear <= n || dear > n + 3 || a + b < 3)) return null;
    if (turned) S.push([{ 0: e }, { 5: f }], [{ 5: g }, { 6: 1 }], [{ 6: 1 }, { 1: 1 }]); else S.push([{ 0: r.range(1, 2) }, { 5: r.range(1, 3) }], [{ 5: r.range(1, 3) }, { [r.pick([2, 3])]: 1 }], [{ 2: r.range(1, 2) }, { 5: r.range(1, 3) }]);
    const [d, to] = mix(r, market(turned ? 7 : 6, { 0: n }, S, { goal: 'get', need })), F = to(0), other = to(S.length - 1); if (easy(d, 1)) return null; const Z = best(d); if (!Z || !Z.best || Z.n < 4 || Z.n > 9 || Z.way[Z.n - 1] !== F) return null; const L = solve(Object.assign({}, d, { have: d.have.map((k, i) => i ? k : k - 1) }), 2200); if (!L || L.best) return null;      // not one too many
    const trap = turned ? play(d, can => [to(S.length - 1), to(S.length - 2), to(S.length - 3)].find(k => can.includes(k))) : straight(d); if (!trap.length || trap.length > 9 || value(d, trap) !== 0 || luck(r, d, 1) > 0.12) return null;
    const N0 = Z.way.filter(k => d.stalls[k].i[0]), cnt = [...new Set(N0)].map(k => [k, N0.filter(z => z === k).length * d.stalls[k].i[0]]); if (sum(cnt.map(z => z[1])) !== n || cnt.length > 3) return null;
    return part(r, d, { way: Z.way, trap, d: hard(d, Z), ask: d => `You want ${need > 1 ? 'two ' + more(d.kinds[1]) : 'the ' + one(d.kinds[1])}, and your cart holds just enough. Which way?`, why: d => `Count back from the ${one(d.kinds[1])} at ${LET(F)}: ${list(cnt.map(([k, z]) => `${N(d, z, 0)} for ${LET(k)}`))}. All ${num(n)} are needed.${turned ? ` ${LET(other)} only looks nearer.` : ''}`, with: { law: { without: trap.slice(), turned } } });
  }
  /** Which of the three runs out first? Not the one with the smallest number. */
  function short(r, lv, turned) {
    const A = range(3).map(() => r.range(1, 4)), have = [r.range(2, lv < 8 ? 2 : 3), 0].concat(range(3).map(() => r.range(2, 9))), give = range(3).map(() => r.range(2, 4)), S = [[{ 2: A[0], 3: A[1], 4: A[2] }, { 1: 1 }]].concat(range(3).map(i => [{ 0: 1 }, { [2 + i]: give[i] }])); if (lv > 6) S.push([{ [2 + r.int(3)]: r.range(2, 3) }, { [2 + r.int(3)]: 1 }]); if (lv > 8) S.push([{ [2 + r.int(3)]: r.range(2, 3) }, { [2 + r.int(3)]: 1 }]); if (S.slice(4).some(([a, b]) => a[Object.keys(b)[0]]) || S.length > 5 && TR.same(S[4], S[5])) return null; if (sum(A) > 7 || new Set(have.slice(2)).size < 3) return null;
    const [d, to] = mix(r, market(5, have, S)), Z = best(d); if (!Z || Z.best < 2 || Z.best > 4 || Z.n > (lv < 9 ? 7 : 8) || lv > 8 && Z.n < 5) return null; const enough = range(3).map(i => Math.floor(have[2 + i] / A[i])), now = Math.min(...enough), tight = enough.indexOf(now); if (enough.filter(x => x === now).length > 1 || Z.best < now + 1) return null; const least = c => 2 + [0, 1, 2].sort((x, y) => c[2 + x] - c[2 + y])[0], most = 2 + [0, 1, 2].sort((x, y) => A[y] - A[x])[0];
    if ((have.slice(2).indexOf(Math.min(...have.slice(2))) === tight) !== turned) return null; const fetch = pick => play(d, (can, s) => { if (s.c[0]) return to(1 + pick(s.c) - 2); return can.includes(to(0)) ? to(0) : -1; }), habit = turned ? [most, 2, 3, 4].filter(i => i !== 2 + tight).map(i => fetch(() => i)).find(w => value(d, w) >= 0 && value(d, w) < Z.best) : fetch(least); if (!habit || value(d, habit) >= Z.best || value(d, habit) < 0 || easy(d, Z.best) || luck(r, d, Z.best) > 0.2) return null;
    /* what the habit fetches instead: it must be another thing, and one the best way never fetches */
    const got = way => way.filter(k => d.stalls[k].i[0]).map(k => d.stalls[k].o.findIndex(Boolean)), low = got(habit).find(x => x !== 2 + tight); if (now < 1 || low === undefined || Z.way.some(k => d.stalls[k].o[low]) || !got(Z.way).includes(2 + tight)) return null; const at = i => d.stalls.findIndex(a => a.i[0] && a.o[i]);
    if (reachFrom(d, k => k === at(low)) >= Z.best || solve(Object.assign({}, d, { stalls: d.stalls.map((a, k) => k === at(2 + tight) ? Object.assign({}, a, { i: a.i.map(q => q ? 99 : 0) }) : a) })).best >= Z.best) return null;
    return part(r, d, { way: Z.way, trap: habit, d: hard(d, Z), why: d => { const o = range(3).sort((x, y) => enough[y] - enough[x]); return `The ${more(d.kinds[2 + o[0]])} would do for ${N(d, enough[o[0]], 1)}, the ${more(d.kinds[2 + o[1]])} for ${num(enough[o[1]])}, the ${more(d.kinds[2 + tight])} only for ${num(now)}. So fetch ${more(d.kinds[2 + tight])}, not ${more(d.kinds[low])}.`; }, with: { law: { without: habit.slice(), turned } } });
  }

  /* ---------- held back for the draw: four kinds of trade that no other idea uses. Each has three stages, levels 3 and 4, 5 to 7, 8 and 9: from one to the next there are more stalls and more swaps on the best way ---------- */
  const stage = l => l < 5 ? 1 : l < 8 ? 2 : 3, at = (s, ...x) => x[s - 1], SWAPS = [[3, 5], [5, 7], [7, 9]];
  /** Is the best way as long as it should be on this stage? And how hard is it among those of its stage: 0.5 is the middle. */
  const long = (Z, s, more = 0) => Z && Z.n >= SWAPS[s - 1][0] + more && Z.n <= SWAPS[s - 1][1] + more, middle = (Z, s, more = 0) => 0.5 + 0.08 * (Z.n - more - [4, 6, 8][s - 1]);
  /** Does somebody get it right who always goes to the first stall that can be paid, or always to the last one? */
  const blind = (d, best) => [can => can[0], can => can[can.length - 1]].some(f => value(d, play(d, f)) === best);
  /** The same street, but nobody can pay at stall k. */
  const without = (d, k) => Object.assign({}, d, { stalls: d.stalls.map((a, q) => q === k ? Object.assign({}, a, { i: a.i.map(x => x ? 99 : 0) }) : a) });
  /** A pot that comes back with every swap. turned: this time it costs more than it brings. */
  function pot(r, lv, turned) {
    const s = stage(lv); if (s > 2 && !turned) return pots(r); const n = turned ? r.range(8, 12) : r.range(5, 8) + 2 * s, c = turned ? r.range(3, 5) : r.range(1, 4), S = [[{ 0: c }, { 2: 1 }], [{ 0: r.range(1, 2), 2: 1 }, { [r.pick([1, 3])]: r.range(2, turned ? 3 : 4), 2: 1 }], turned ? [{ 0: r.range(2, 5) }, { 1: r.range(1, 3) }] : [{ 0: r.range(1, 2) }, { 1: 1 }], turned ? [{ 3: r.range(1, 4) }, { 1: r.range(1, 3) }] : [{ 3: r.range(1, 3) }, { 1: r.range(1, 2) }]];
    if (!turned || s > 1) S.push([{ 2: 1 }, { 1: r.range(1, 2) }]); if (turned || s > 1) S.push([{ 0: r.range(turned ? 1 : 2, 3) }, { 3: r.range(2, 4) }]); if (s > 2) S.push([{ 0: r.range(2, 3) }, { 4: r.range(2, 4) }], [{ 4: r.range(1, 3) }, { 1: r.range(1, 3) }]);
    const [d, to] = mix(r, market(s > 2 ? 5 : 4, { 0: n }, S)), Z = best(d); if (!long(Z, s) || Z.best < 3 || Z.best > 11 || easy(d, Z.best) || blind(d, Z.best)) return null; const B = to(0), U = to(1), uses = Z.way.filter(k => k === U).length; if (turned ? uses || Z.way.includes(B) : uses < 2) return null;
    const other = turned ? reachFrom(d, k => k === B) : solve(without(d, U)).best; if (other >= Z.best) return null; const trap = turned ? play(d, can => can.includes(U) ? U : !can.includes(B) || can.includes(U) ? top(can, k => (gives(d, k) || 0) + rate(d, null, k)) : B) : solve(without(d, U)).way, y = value(d, trap); if (y >= Z.best || y < 0 || luck(r, d, Z.best) > 0.2) return null;
    return part(r, d, { way: Z.way, trap, d: middle(Z, s), fix: { 2: 'pot' }, rule: d => `At ${LET(U)} your pot is only used. You get it back.`, why: d => turned ? `The pot costs ${N(d, c, 0)}, and there is too little left to use it often. Without it ${N(d, Z.best, 1)}, with it ${num(other)}.` : `The pot comes back every time and pays ${uses === 2 ? 'twice' : num(uses) + ' times'}. Without ${LET(U)} ${N(d, other, 1)} would be the most, with it ${num(Z.best)}.` });
  }
  /** The last stage: two stalls only use the pot, and what one of them gives goes into the other. */
  function pots(r) {
    const n = r.range(8, 12), S = [[{ 0: r.range(2, 4) }, { 2: 1 }], [{ 0: r.range(1, 2), 2: 1 }, { 3: r.range(1, 3), 2: 1 }], [{ 3: r.range(1, 3), 2: 1 }, { 1: r.range(1, 3), 2: 1 }], [{ 0: r.range(1, 3) }, { 1: 1 }], [{ 3: r.range(2, 4) }, { 1: r.range(1, 2) }], [{ 2: 1 }, { 1: r.range(1, 2) }], [{ 0: r.range(2, 3) }, { 3: r.range(2, 4) }], [{ 0: r.range(1, 2), 3: r.range(1, 2) }, { 1: r.range(1, 2) }]];
    const [d, to] = mix(r, market(4, { 0: n }, S)), Z = best(d); if (!long(Z, 3) || Z.best < 3 || Z.best > 11 || easy(d, Z.best) || blind(d, Z.best)) return null; const B = to(0), U = [to(1), to(2)], uses = Z.way.filter(k => U.includes(k)).length; if (uses < 3 || !U.every(k => Z.way.includes(k))) return null;
    const none = solve(without(d, B)); if (!none || none.best >= Z.best || none.best < 1 || none.way.length > 9 || luck(r, d, Z.best) > 0.15) return null;
    return part(r, d, { way: Z.way, trap: none.way, d: middle(Z, 3), fix: { 2: 'pot' }, rule: () => `At ${U.slice().sort().map(LET).join(' and ')} your pot is only used. You get it back.`, why: d => `The pot comes back every time and is used ${num(uses)} times. Without it ${N(d, none.best, 1)} would be the most, with it ${num(Z.best)}.` });
  }
  /** Whoever is visited again wants one more. */
  function dear(r, lv) {
    const s = stage(lv), n = at(s, r.range(6, 10), r.range(9, 12), r.range(10, 12)), S = [[{ 0: r.range(1, 2) }, { 1: r.range(1, 2) }, { more: 1 }], [{ 0: r.range(1, 3) }, { 1: r.range(1, 2) }, { more: 1 }], [{ 0: r.range(3, 5) }, { 1: r.range(1, 3) }], [{ 0: r.range(1, 3) }, { 2: r.range(2, 4) }, { more: 1 }], [{ 2: r.range(s > 2 ? 1 : 2, s > 2 ? 3 : 4) }, { 1: r.range(1, 2) }]]; if (s > 1) S.push([{ 0: r.range(4, 5) }, { 2: r.range(3, 5) }]); if (s > 2) S.push([{ 2: r.range(1, 3) }, { 3: r.range(1, 3) }], [{ 3: r.range(1, 3) }, { 1: r.range(1, 3) }]);
    const [d] = mix(r, market(s > 2 ? 4 : 3, { 0: n }, S)), Z = best(d); if (!long(Z, s) || Z.best < 3 || Z.best > 9 || easy(d, Z.best)) return null; const start = pretty(Object.assign({}, d, { stalls: d.stalls.map(a => Object.assign({}, a, { more: 0 })) }))[0], trap = play(d, can => can.includes(start) ? start : can.find(k => gives(d, k)) !== undefined ? can.find(k => gives(d, k)) : -1), y = value(d, trap); if (y >= Z.best || y < 0 || trap.filter(k => k === start).length < 2 || luck(r, d, Z.best) > 0.2) return null;
    const cnt = [...new Set(Z.way)].filter(k => d.stalls[k].i[0]), last = d.stalls[start].i[0] + trap.filter(k => k === start).length - 1; if (cnt.length < 2 || !d.stalls[start].more) return null;
    return part(r, d, { way: Z.way, trap, d: middle(Z, s), rule: () => 'Where it says +1, one more is wanted every time you come back.', why: d => `${LET(start)} is cheap only at first: the ${['', '', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh'][trap.filter(k => k === start).length]} time it wants ${num(last)}. Shared out among ${list(cnt.sort((a, b) => a - b).map(LET))} it makes ${N(d, Z.best, 1)}.` });
  }
  /** One stall gives one more to whoever comes straight from another one, where little is to be had: a visit there pays because of where it leads, before every visit anew. turned: this time it costs too much. */
  function warm(r, lv, turned) {
    const s = stage(lv), n = at(s, r.range(3, 7), r.range(5, 10), r.range(8, 12)), has = r.chance(0.5) ? r.range(1, 4) : 0, S = [[{ 0: turned ? r.range(2, 4) : r.range(1, 2) }, { 3: r.range(1, 2) }], [{ 2: r.range(1, 3) }, { 1: r.range(1, 2) }, { hot: 0 }], [{ 0: r.range(1, 3) }, { 2: r.range(1, 4) }], [{ 0: r.range(2, 4) }, { 1: r.range(1, 2) }], [{ 3: r.range(2, 4) }, { 1: r.range(1, 2) }]];
    if (s > 1) S.push(r.chance(0.5) ? [{ 3: r.range(2, 3) }, { 2: r.range(1, 3) }] : [{ 2: r.range(3, 5) }, { 1: r.range(1, 4) }]); if (s > 2) S.push([{ 0: r.range(2, 4) }, { 4: r.range(2, 5) }], [{ 4: r.range(1, 4) }, { [r.pick([1, 2])]: r.range(1, 3) }]);
    const [d, to] = mix(r, market(s > 2 ? 5 : 4, { 0: n, 2: has }, S)), C = to(0), B = to(1), pairs = way => way.filter((k, i) => k === B && way[i - 1] === C).length, Z = best(d); if (!long(Z, s, 1) || Z.best < 3 || Z.best > 11 || easy(d, Z.best) || blind(d, Z.best)) return null;
    const uses = pairs(Z.way); if (turned ? Z.way.includes(C) : uses < (s > 2 ? 3 : 2)) return null; const off = best(Object.assign({}, d, { stalls: d.stalls.map(a => a.hot === undefined ? a : Object.assign({}, a, { hot: undefined })) })); if (!off || !off.way.length) return null;
    /* the habits: as if the mark weren't there; or there and on from there as long as it goes */
    const forth = play(d, (can, q) => q.last === C && can.includes(B) ? B : q.c[2] >= d.stalls[B].i[2] && can.includes(C) ? C : can.includes(to(2)) ? to(2) : can.includes(B) ? B : -1, 14), trap = turned ? forth : off.way, y = value(d, trap); if (y >= Z.best || y < 1 || turned && pairs(forth) < 2 || luck(r, d, Z.best) > 0.2) return null;
    return part(r, d, { way: Z.way, trap, d: middle(Z, s, 1), rule: () => `Whoever comes to ${LET(B)} straight from ${LET(C)} gets one more there.`, why: d => turned ? `Going by ${LET(C)} brings one more at ${LET(B)}, but it costs ${N(d, d.stalls[C].i[0], 0)} each time. That way it is ${num(y)}, without ${LET(C)} ${N(d, Z.best, 1)}.` : `Go by ${LET(C)} before every visit to ${LET(B)}: ${uses === 2 ? 'twice' : num(uses) + ' times'} that brings one more, ${N(d, Z.best, 1)} in all. Ignoring the mark brings ${num(y)}.` });
  }
  /** Nobody wants what the other one has, but a whole circle can swap. */
  function ring(r, lv) {
    const s = stage(lv), n = at(s, 5, 6, 7), size = r.pick(at(s, [3, 4], [4, 5], [5, 6])), who = r.shuffle(range(n)), wants = range(n).map(() => new Set()), two = s < 2 ? 3 : n; for (let i = 0; i < size; i++) wants[who[(i + 1) % size]].add(who[i]);
    const a = r.pick(who.slice(0, size)), b = who[size]; wants[a].add(b); wants[b].add(a); for (let t = 0; t < 60 && (wants.some(x => !x.size) || sum(wants.map(x => x.size > 1 ? 1 : 0)) < two); t++) { const l = range(n).filter(i => !wants[i].size), i = l.length ? l[0] : r.int(n), j = r.int(n); if (i !== j && wants[i].size < 2) wants[i].add(j); } if (wants.some(x => !x.size)) return null;
    const kind = r.shuffle(range(n)), d = { kinds: [], have: range(n).map(() => 0), goal: 'ring', wish: 0, stalls: range(n).map(i => ({ i: range(n).map(() => 0), o: range(n).map(q => q === kind[i] ? 1 : 0), w: r.shuffle([...wants[i]].map(j => kind[j])) })) }, best = P.circle(d); if (best.length !== size) return null;
    const pair = []; let rings = 0; const go = way => { const l = way[way.length - 1]; if (way.length > 1 && P.likes(d, way[0], P.gives(d, l))) { if (way.length === size) rings++; if (way.length === 2) pair.push(way); } for (let k = way[0] + 1; k < n; k++) if (!way.includes(k) && P.likes(d, k, P.gives(d, l))) go(way.concat(k)); }; for (let k = 0; k < n; k++) go([k]); if (!pair.length || rings > 1) return null; const blind = way => { const l = way[way.length - 1]; if (way.length > 1 && P.likes(d, way[0], P.gives(d, l))) return way.length === size ? 1 : 0; const c = range(n).filter(k => !way.includes(k) && P.likes(d, k, P.gives(d, l))); return c.length ? sum(c.map(k => blind(way.concat(k)))) / c.length : 0; }; if (sum(range(n).map(k => blind([k]))) / n > 0.19) return null;
    d.best = size; d.kinds = things(r, n); crowd(r, n).forEach((p, k) => { d.stalls[k].p = p; }); d.rule = 'Bring each one’s thing to somebody who wants it. The last thing goes to the first one.'; d.why = size > 5 ? `${best.slice(0, -1).map(LET).join(', ')} and ${LET(best[size - 1])}: everybody’s thing goes to the next one, and the last thing to the first. No circle is bigger.` : `${best.map((k, i) => `${LET(k)}’s ${one(d.kinds[P.gives(d, k)])} to ${LET(best[(i + 1) % size])}`).join(', ')}. No circle is bigger.`;
    const looks = sum(best.map(k => range(n).filter(j => j !== k && P.likes(d, j, P.gives(d, k))).length));      // whoever wants the thing of somebody in the circle has to be looked at
    return { ask: 'Who can swap in one circle? Make it as big as you can.', data: d, answer: best, trap: { move: 'plan', answer: r.pick(pair) }, d: TR.clamp(0.5 + 0.05 * (looks - at(s, 6.4, 10.3, 12.4) - 2.2 * (size - at(s, 3, 4, 5) - 0.4)), 0.05, 0.95) };
  }

  const I = (id, lv, say, draw, o) => P.ideas.push(Object.assign({ id, lv, say, draw }, o)), again = (n, f) => (r, lv) => many(n, () => f(r, lv)), both = (share, n, f) => (r, lv) => { const turned = r.chance(share); return (turned && many(n >> 1, () => f(r, lv, true))) || many(n, () => f(r, lv, false)); };
  I('wants', [1, 3], 'Ask who gives the wish, then who gives what that one wants. Backwards there is only one way.', again(40, wants));
  I('detour', [1, 4], 'Two swaps can bring more than one, or less. Go both ways in your head.', both(0.3, 400, detour));
  I('keep', [2, 6], 'The last stall wants two things: don’t swap everything before you get there.', again(400, keep));
  I('rest', [3, 5], 'The best price can leave something that buys nothing.', again(400, rest));
  I('give', [4, 9], 'Give away what you came for, if more of it comes back.', both(0.35, 900, give));
  I('close', [5, 8], 'With few swaps left, a big bad deal beats a small good one.', again(600, close));
  I('ice', [5, 9], 'What melts goes first, unless it is worth more at the end.', both(0.4, 900, ice));
  I('goat', [6, 11], 'Get rid of what eats, even for a bad price, unless it is worth more at the end.', both(0.35, 900, goat));
  I('set', [6, 9], 'Take what you don’t want, if somebody else wants it.', both(0.25, 900, set));
  I('junk', [7, 12], 'He counts and doesn’t look: see how many small things you can make.', both(0.3, 900, junk));
  I('troll', [8, 12], 'He halves piles. One of each is safe.', again(900, troll));
  I('fair', [4, 11], 'However much you swap, one thing stays: how many there are, what they are worth, odd or even.', again(300, fair), { law: { id: 'never' } });
  I('parts', [4, 10], 'Count back from the end: what does it take, and what does that take?', both(0.33, 900, parts), { law: { id: 'back' } });
  I('short', [5, 9], 'What runs out first need not be what there is least of.', both(0.38, 900, short), { law: { id: 'narrow' } });
  /* pot and warm: whoever leaves the special stall or the mark alone always misses the best. The turned kind, where it is a lure, isn't dealt for them: it can be won without the thought. */
  I('pot', [3, 9], 'What you get back pays again and again.', again(6000, pot), { held: true });
  I('dear', [3, 9], 'The good price gets worse with every visit. Share out.', again(3000, dear), { held: true });
  I('ring', [3, 9], 'No two want each other’s thing, but a whole circle does.', again(400, ring), { held: true });
  I('warm', [3, 9], 'A stall can be worth a visit for where it leads, not for what it gives.', again(6000, warm), { held: true });
  I('round', [8, 12], 'A round of swaps can bring you back with more than you had.', again(900, round));

  /* ---------- fixed puzzles: how the screen works, and one before every idea that brings a rule of its own ---------- */
  const say = (text, at) => ({ say: text, at }), PEOPLE = [{ hair: 'bob', col: 0, has: [] }, { hair: 'bald', col: 2, has: ['glasses'] }, { hair: 'braids', col: 3, has: [] }, { hair: 'spikes', col: 1, has: ['hat'] }];
  function fixed(kinds, have, stalls, way, guide, level, o) { const d = market(kinds.length, have, stalls, Object.assign({ kinds, rule: PLAIN }, o)); d.stalls.forEach((a, k) => { if (!a.half) a.p = PEOPLE[k]; }); d.best = d.goal === 'ring' ? way.length : worth(d, P.end(d, way)); return { ask: d.ask || `Bring home as many ${more(kinds[1])} as you can.`, data: d, answer: way, guide, level, d: 0.1 }; }
  P.controls = () => fixed(['egg', 'kite', 'cup', 'nut'], { 0: 2 }, [[{ 0: 1 }, { 2: 1 }], [{ 2: 2 }, { 1: 1 }], [{ 0: 2 }, { 3: 3 }]], [0, 0, 1],
    [say('In the bubble: what is wanted. On the table: what you get. Tap stall A.', 'a0'), say('You have two eggs, so go to A once more.', 'a0'), say('For two cups stall B gives the kite. Tap B.', 'a1'), say('Swap walks your way, stall by stall.', 'main')], 1, { goal: 'get', ask: 'You have two eggs and want the kite. Which way?', why: 'Two eggs become two cups at A, and for two cups B gives the kite.' });
  P.script.first_close = () => fixed(['egg', 'kite', 'cup'], { 0: 4 }, [[{ 0: 1 }, { 1: 1 }], [{ 0: 2 }, { 1: 2 }], [{ 0: 2 }, { 2: 3 }]], [1, 1],
    [say('Two free places below: after two swaps the market closes. Tap B.', 'a1'), say('One place is left. Tap B again.', 'a1'), say('Swap walks your way.', 'main')], 5, { close: 2, rule: 'The market closes after two swaps.', why: 'There is time for two swaps, and at B each of them brings two kites.' });
  P.script.first_ice = () => fixed(['ice', 'kite', 'cup'], { 0: 3 }, [[{ 0: 1 }, { 1: 1 }], [{ 0: 3 }, { 2: 1 }]], [0, 0],
    [say('After every swap one ice cube melts. Tap A.', 'a0'), say('One cube is swapped, one melts, one is left. Tap A again.', 'a0'), say('Swap walks your way. Watch the ice in the cart.', 'main')], 5, { after: { ice: 0 }, rule: 'After every swap one ice cube melts.', why: 'Of three cubes one melts on the way, so two are left for swapping.' });
  P.script.first_goat = () => fixed(['goat', 'kite', 'apple', 'cup'], { 0: 1, 2: 3 }, [[{ 2: 1 }, { 1: 1 }], [{ 0: 1, 2: 3 }, { 3: 1 }]], [0, 0],
    [say('As long as the goat is with you, it eats an apple after every swap. Tap A.', 'a0'), say('One apple is swapped, one is eaten, one is left. Tap A again.', 'a0'), say('Swap walks your way. Watch the goat.', 'main')], 6, { after: { goat: 0, food: 2 }, rule: 'As long as the goat is with you, it eats one apple after every swap.', why: 'Of three apples the goat eats one, so two are left for swapping.' });
  P.script.first_junk = () => fixed(['egg', 'kite', 'nut'], { 0: 2, 2: 4 }, [[{ 0: 2 }, { 1: 1 }], [{}, { 1: 1 }, { all: 3 }]], [1],
    [say('The man at B takes all you have. Six things: that makes two kites. Tap B.', 'a1'), say('Swap walks your way.', 'main')], 7, { rule: 'The man at B takes all you have, kites too, and gives one kite for every three things.', why: 'Six things are twice three, so the man at B gives two kites.' });
  P.script.first_troll = () => fixed(['egg', 'kite', 'cup'], { 0: 4, 2: 1 }, [[{ 0: 1 }, { 1: 1 }, { far: 1 }], [{ 2: 1 }, { 1: 2 }, { far: 1 }], [{}, {}, { half: 1 }], [{ 0: 2 }, { 2: 1 }]], [2, 0, 0, 1],
    [say('C is the bridge. Of four eggs the troll keeps two, the single cup is safe. Tap C.', 'a2'), say('Behind the water A wants eggs. Tap A.', 'a0'), say('One egg is left. Tap A again.', 'a0'), say('B wants the cup. Tap B.', 'a1'), say('Swap walks your way.', 'main')], 8, { rule: 'You cross only once. The troll keeps half of every pile. A single thing he can’t halve.', why: 'Two eggs and the cup come over the bridge: two kites at A and two at B.' });
  P.script.first_fair = () => fixed(['egg', 'cup', 'nut'], { 0: 2, 1: 1 }, [[{ 0: 1 }, { 1: 1 }], [{ 1: 2 }, { 2: 2 }]], [0],
    [say('Bag 2 wants one egg and two cups. You have two eggs and one cup. Tap A.', 'a0'), say('Then the cart holds exactly what is in bag 2.', 'main')], 4, { goal: 'bag', bags: [[2, 2, 0], [1, 2, 0]], ask: 'Which bag can be filled? Swap until your cart holds exactly that.', rule: 'Go home with exactly what is in one of the bags. Only one of them can be filled.', why: 'Every stall gives as many things as it takes. You start with three, and only bag 2 has three.' });
  /* The four that are held back: these show what is new on the screen and how a second visit is entered, never the thought. So the pot is used once here, the stall with the +1 is visited once, nobody goes back and forth, and only two people swap. */
  P.script.first_pot = () => fixed(['nut', 'kite', 'pot', 'egg'], { 0: 2, 2: 1 }, [[{ 0: 1 }, { 3: 1 }], [{ 3: 2, 2: 1 }, { 1: 2, 2: 1 }]], [0, 0, 1],
    [say('A gives an egg for a nut. You have two nuts. Tap A.', 'a0'), say('To go there a second time, tap A again. Your way says ×2.', 'a0'), say('B wants two eggs and the pot. It also gives a pot: you get yours back. Tap B.', 'a1'), say('Swap walks your way.', 'main')], 3, { rule: 'At B your pot is only used. You get it back.', why: 'Two nuts become two eggs at A. For these B gives two kites, and the pot comes back.' });
  P.script.first_dear = () => fixed(['nut', 'kite', 'egg'], { 0: 2 }, [[{ 0: 1 }, { 2: 1 }], [{ 2: 2 }, { 1: 1 }, { more: 1 }]], [0, 0, 1],
    [say('A gives an egg for a nut. You have two nuts. Tap A.', 'a0'), say('To go there a second time, tap A again. Your way says ×2.', 'a0'), say('B has a +1: two eggs now, one more each time you come back to B. Tap B.', 'a1'), say('Swap walks your way.', 'main')], 3, { rule: 'Where it says +1, one more is wanted every time you come back.', why: 'Two nuts become two eggs at A. B takes two for a kite; the next time it would want three.' });
  P.script.first_warm = () => fixed(['nut', 'kite', 'egg', 'cup'], { 3: 2 }, [[{ 0: 2 }, { 2: 1 }], [{ 2: 1 }, { 1: 1 }, { hot: 0 }], [{ 3: 1 }, { 0: 1 }]], [2, 2, 0, 1],
    [say('C gives a nut for a cup. You have two cups. Tap C.', 'a2'), say('To go there a second time, tap C again. Your way says ×2.', 'a2'), say('For two nuts A gives an egg. Tap A.', 'a0'), say('B has a mark: straight from A you get one kite more. Tap B.', 'a1'), say('Swap walks your way.', 'main')], 3, { rule: 'Whoever comes to B straight from A gets one more there.', why: 'Two cups become two nuts and then an egg. B gives a kite for it, and one more straight from A.' });
  P.script.first_ring = () => { const d = { kinds: ['hat', 'cup', 'kite', 'drum'], have: [0, 0, 0, 0], goal: 'ring', wish: 0, best: 2, rule: 'Bring each one’s thing to somebody who wants it. The last thing goes to the first one.', why: 'A’s hat to B, B’s cup to A. No circle is bigger.', stalls: [[0, [1]], [1, [2, 0]], [2, [3]]].map(([o, w], k) => ({ i: [0, 0, 0, 0], o: [0, 1, 2, 3].map(q => q === o ? 1 : 0), w, p: PEOPLE[k] })) }; return { ask: 'Who can swap in one circle? Make it as big as you can.', data: d, answer: [0, 1], level: 2, d: 0.1, guide: [say('On the table: what somebody has. In the bubble: what they want. Tap A.', 'a0'), say('A’s hat goes to the next one you tap. B wants a kite or a hat. Tap B.', 'a1'), say('The last thing goes back to the first one. With more people it is the same.', 'main')] }; };
})();
