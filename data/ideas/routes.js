/* The ideas of The cheapest way. Each one is a sentence that says what there is to find. A map is grown first, then prices are drawn until the thought of the idea is needed:
   the habit named in `trap` costs more, and the best price is reached by one way or a few. js/places/routes.js searches every map completely. */
(function () {
  'use strict';
  const TR = globalThis.TR, P = TR.places.routes, { walk, next, solve, rest, step, first, done, list, nameOf: name } = P;
  const range = n => Array.from({ length: n }, (_, i) => i), many = (n, f) => { for (let i = 0; i < n; i++) { const x = f(i); if (x) return x; } return null; };

  /* ---------- a map: stops on a loose grid, lines that never cross, room for every price ---------- */
  const SCREENS = [[336, 286], [256, 284]], EDGE = 24;      // the two tightest maps, in px
  const far = (p, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy))); return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy); };
  const turn = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]), cross = (a, b, c, d) => turn(a, b, c) * turn(a, b, d) < 0 && turn(c, d, a) * turn(c, d, b) < 0;
  /** n stops and about m lines. Null if it can't be drawn cleanly. The start and the flag lie at opposite ends. */
  function land(r, n, m) {
    const cols = 3, rows = 4, flipX = r.chance(0.5), flipY = r.chance(0.35), all = r.shuffle(range(cols * rows)), s = [r.int(2), 3], g = [2 - r.int(2), 0], id = c => c[1] * cols + c[0], cells = [id(s), id(g)].concat(all.filter(c => c !== id(s) && c !== id(g)).slice(0, n - 2));
    const pts = cells.map((c, i) => { let x = 12 + (c % cols) * 38 + (r() - 0.5) * 13, y = 17 + Math.floor(c / cols) * 24.6 + (r() - 0.5) * 9; if (flipX) x = 100 - x; if (flipY) y = 108 - y; return [Math.round(x), Math.round(TR.clamp(y, 16, 93))]; });
    const order = [0].concat(range(n).slice(2).sort((a, b) => Math.round((pts[a][1] - pts[b][1]) / 12) || pts[a][0] - pts[b][0]), 1), P2 = order.map(i => pts[i]), px = SCREENS.map(([w, h]) => P2.map(p => [p[0] * w / 100, p[1] * h / 100]));
    const lines = [], mid = (q, a, b) => [(q[a][0] + q[b][0]) / 2, (q[a][1] + q[b][1]) / 2];
    const fits = (a, b) => px.every(q => {
      const A = q[a], B = q[b], M = mid(q, a, b); if (Math.hypot(A[0] - B[0], A[1] - B[1]) < 62) return false;
      for (let i = 0; i < n; i++) if (i !== a && i !== b && (far(q[i], A, B) < EDGE + 2 || Math.hypot(q[i][0] - M[0], q[i][1] - M[1]) < 32)) return false;
      return lines.every(([c, d]) => { if (![a, b].includes(c) && ![a, b].includes(d) && cross(A, B, q[c], q[d])) return false; const K = mid(q, c, d); return (Math.abs(K[0] - M[0]) >= 31 || Math.abs(K[1] - M[1]) >= 23) && far(K, A, B) >= 15 && far(M, q[c], q[d]) >= 15; });
    });
    const pairs = []; for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) pairs.push([Math.hypot((P2[a][0] - P2[b][0]) * 0.8, P2[a][1] - P2[b][1]) * (0.75 + r() * 0.5), a, b]);
    const deg = Array(n).fill(0); for (const [, a, b] of pairs.sort((x, y) => x[0] - y[0])) { if (lines.length >= m) break; if (deg[a] > 3 || deg[b] > 3 || !fits(a, b)) continue; lines.push([a, b]); deg[a]++; deg[b]++; }
    if (lines.length < m - 1 || deg.some(x => x < 2)) return null; const seen = new Set([0]); for (let k = 0; k < n; k++) for (const [a, b] of lines) { if (seen.has(a)) seen.add(b); if (seen.has(b)) seen.add(a); } if (seen.size < n) return null;
    return { n: P2, e: lines.sort((a, b) => a[0] - b[0] || a[1] - b[1]), goal: n - 1, deg };
  }
  const PAY = 'You pay the price on every line you walk.';
  const data = (g, price, more) => Object.assign({ n: g.n, e: g.e.map(([a, b], k) => [a, b, price(k)]), goal: g.goal, things: [], need: 0, rule: PAY }, more);

  /* ---------- habits: ways that somebody goes who doesn't look ahead ---------- */
  /** Line by line, always the one that `better` likes best, never to a stop twice (with the same things). Steps back if it is stuck. */
  function habit(d, better) {
    const been = [], go = (s, way) => { if (done(d, s)) return way; if (way.length > 12) return null; const id = s.at + 16 * s.got; been.push(id); const l = next(d, s).map(([to, k]) => { const g = step(d, s, to, k); return [better(to, g.pay), to, g.s]; }).filter(x => !been.includes(x[1] + 16 * x[2].got)).sort((a, b) => a[0] - b[0] || a[1] - b[1]); for (const [, to, q] of l) { const w = go(q, way.concat(to)); if (w) return w; } been.pop(); return null; };
    return go(first(d), [0]);
  }
  const cheapest = d => habit(d, (to, pay) => pay);
  /** Step by step, the cheapest line to a new stop, or to an old one if there is no other. It never thinks back. */
  function plod(d) { const sign = d.weak ? -1 : 1; let s = first(d); const way = [0]; for (let i = 0; i < 14 && !done(d, s); i++) { const l = next(d, s).map(([to, k]) => { const g = step(d, s, to, k); return [way.includes(to) ? 1 : 0, sign * g.pay, to, g.s]; }).sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]); if (!l.length) return null; way.push(l[0][2]); s = l[0][3]; } return done(d, s) ? way : null; }
  /** Does somebody who only looks one line ahead get it right? */
  const lucky = d => total(d, cheapest(d)) === d.best || total(d, plod(d)) === d.best;
  /** Would as few lines as possible do, or simply walking towards the flag? Then the puzzle is mostly thrown away. */
  const easy = (r, d, way) => { const few = solve(Object.assign({}, d, { heavy: 1, free: 0, weak: 0, e: d.e.map(e => [e[0], e[1], 1].concat(e[3] && (e[3].one || e[3].lock) ? { one: e[3].one, lock: e[3].lock } : [])) })).way; return (few.length >= way.length && r.chance(0.8)) || (d.goal >= 0 && !d.need && total(d, straight(d)) === d.best && r.chance(0.75)); };
  /** From the flag back to the house: at every stop the cheapest line but the one just used. Null if two are equally cheap or it comes back to a stop: then nobody could simply follow it. */
  function backwards(d) { const way = [d.goal]; let last = -1; while (way[0] !== 0) { const l = P.map(d).near[way[0]].filter(x => x[1] !== last).sort((a, b) => d.e[a[1]][2] - d.e[b[1]][2]); if (!l.length || (l.length > 1 && d.e[l[0][1]][2] === d.e[l[1][1]][2]) || way.includes(l[0][0])) return null; last = l[0][1]; way.unshift(l[0][0]); } return way; }
  /** The same without a second thought: ties by the letter, never back to a stop, the strongest bridge if it is about tons. */
  function home(d) { const way = [d.goal], sign = d.weak ? -1 : 1; for (let i = 0; i < 10 && way[0] !== 0; i++) { const l = P.map(d).near[way[0]].filter(x => !way.includes(x[0])).sort((a, b) => sign * (d.e[a[1]][2] - d.e[b[1]][2]) || a[0] - b[0]); if (!l.length) return null; way.unshift(l[0][0]); } return way; }
  const straight = d => { const G = d.n[d.goal]; return habit(d, to => Math.hypot(d.n[to][0] - G[0], d.n[to][1] - G[1])); };
  /** Fewest lines; among those the cheapest. */
  function fewest(d) { let line = new Map([[0, [0, [0]]]]); for (let k = 0; k < 9; k++) { if (line.has(d.goal)) return line.get(d.goal)[1]; const more = new Map(); for (const [at, [c, way]] of line) for (const [to, e] of P.map(d).near[at]) { if (way.includes(to)) continue; const x = c + d.e[e][2]; if (!more.has(to) || more.get(to)[0] > x) more.set(to, [x, way.concat(to)]); } line = more; } return null; }
  const total = (d, way) => { const W = way && walk(d, way); return W && W.done ? W.total : null; };
  /** One task after the other: `pick` says which of those left comes next, given what each costs from here. Then the flag. */
  function errands(d, tasks, pick) {
    let s = first(d), left = tasks.filter(i => !(s.got >> i & 1)); const way = [0], hop = to => { for (const q of to) { s = step(d, s, q, P.map(d).near[s.at].find(x => x[0] === q)[1]).s; way.push(q); if (done(d, s)) return true; } return false; };
    while (left.length) { const c = left.map(i => { const x = rest(d, s, d.things[i][0], 0); return x.way && [x.cost, i, x.way]; }).filter(Boolean), g = c.length && pick(c); if (!g) return null; if (hop(g[2])) return way; left = left.filter(i => !(s.got >> i & 1)); }
    if (d.goal >= 0 && !done(d, s)) { const x = rest(d, s, d.goal, 0); if (!x.way || !hop(x.way)) return null; } return way;
  }
  const nearest = (d, tasks) => errands(d, tasks, c => c.sort((a, b) => a[0] - b[0] || a[1] - b[1])[0]);

  /** Is our best way still a best way, and no wrong one as good, if the rule is read in another way? once: a line that was paid is paid · lift: the line to the piano costs double too.
      A state is one number again: stop, things, lines used. */
  function holds(d, how, best) {
    const M = P.map(d), once = how === 'once', pay = (k, to, e) => { const o = d.e[e][3], got = k >> 4 & 31; let p = d.e[e][2]; if (o) { if (o.lock && !(got & M.key[o.lock])) return -1; if (o.blue && got & M.ticket) p = 1; } if ((once ? got : got | M.here[to]) & M.piano) p *= d.heavy; return once && k >> 9 >> e & 1 ? 0 : p; }, on = (k, to, e) => to | (k >> 4 & 31 | M.here[to]) << 4 | (once ? k >> 9 | 1 << e : 0) << 9;
    const start = M.here[0] << 4, back = new Map(), cost = new Map([[start, 0]]), q = [[start]]; let k = start, ours = 0; for (const to of best.slice(1)) { const e = M.near[k & 15].find(x => x[0] === to)[1]; ours += pay(k, to, e); k = on(k, to, e); }
    for (let v = 0; v <= ours; v++) if (q[v]) for (let i = 0; i < q[v].length; i++) {
      const x = q[v][i], got = x >> 4 & 31; if (cost.get(x) !== v) continue; if ((got & d.need) === d.need && (d.goal < 0 || (x & 15) === d.goal)) { const w = []; for (let y = x; y !== undefined; y = back.get(y)) w.unshift(y & 15); if (v < ours || total(d, w) !== d.best) return false; continue; } if (cost.size > 3000) return false;
      for (const [to, e] of M.near[x & 15]) { const p = pay(x, to, e), z = on(x, to, e), c = v + p; if (p < 0 || c > ours || (cost.has(z) && cost.get(z) <= c)) continue; cost.set(z, c); back.set(z, x); (q[c] = q[c] || []).push(z); }
    }
    return true;
  }

  /* ---------- words ---------- */
  const say = (d, way) => way.slice(1).map(i => name(d, i)), sums = (d, way) => walk(d, way).legs.map(g => g.pay);
  const via = (d, way) => { const l = way.slice(1, d.goal < 0 ? undefined : -1).map(i => name(d, i)); return l.length ? 'Over ' + list(l) : 'Straight on'; }, bill = (d, way) => `${sums(d, way).join('+')} = ${walk(d, way).total}`;
  const TO = 'Which way to the flag is cheapest?';
  function part(d, way, trap, why, dd, more) { return Object.assign({ ask: TO, answer: way, trap: { move: 'plan', answer: trap }, d: TR.clamp(dd, 0.05, 0.95), data: Object.assign(d, { why }) }, more); }
  const SIZE = [null, [6, 8], [7, 9], [8, 11], [9, 12]];
  const hard = (d, way) => 0.1 + 0.05 * d.e.length + 0.05 * way.length;

  /* ---------- plain prices ---------- */
  /** what: which habit must fail, and what the best way must look like. Away from the flag means so on every screen. */
  function plain(r, lv, what) {
    const g = land(r, ...SIZE[lv]); if (!g) return null;
    return many(30, () => {
      const d = data(g, () => r.range(1, lv < 3 ? 7 : 9)); if (what === 'dear') { const l = d.e.filter(e => e[0] === 0), q = r.pick(l); for (const e of l) e[2] = e === q ? r.range(5, lv < 3 ? 7 : 9) : r.range(1, 3); for (const e of d.e) if (e[0] !== 0 && r.chance(0.35)) e[2] = r.range(1, 3); }
      const S = solve(d); if (S.way.length < (lv < 2 ? 3 : 4) || S.way.length > 7) return null; const W = walk(d, S.way), greedy = cheapest(d); d.best = S.best;
      if ((lv > 2 && lucky(d)) || (lv > 3 && ((total(d, home(d)) === d.best && r.chance(0.7)) || easy(r, d, S.way)))) return null; const start = next(d, first(d)).map(([to, k]) => [d.e[k][2], to]).sort((a, b) => a[0] - b[0]); let trap, why;
      if (what === 'tags') { trap = fewest(d); if (!trap || total(d, trap) <= d.best || trap.length >= S.way.length) return null; why = `${via(d, S.way)}: ${bill(d, S.way)}. Fewer lines can cost more: ${bill(d, trap)}.`; }
      else if (what === 'bait') { trap = greedy; if (!trap || total(d, trap) <= d.best || S.way[1] === start[0][1] || start.some(x => x[0] === start[0][0] && x[0] + rest(d, step(d, first(d), x[1], P.map(d).near[0].find(q => q[0] === x[1])[1]).s).cost <= d.best)) return null; why = `${via(d, S.way)}: ${bill(d, S.way)}. The cheap ${start[0][0]} at the start leads to dear lines.`; }
      else if (what === 'dear') { if (start.length < 3 || W.legs[0].pay !== start[start.length - 1][0] || start[start.length - 2][0] === W.legs[0].pay) return null; trap = greedy; if (total(d, trap) <= d.best) return null; why = `${via(d, S.way)}: ${bill(d, S.way)}. The ${W.legs[0].pay} at the start is dear, but all after it is cheap.`; if (W.legs.slice(1).some(q => q.pay >= W.legs[0].pay)) return null; }
      else { const G = d.n[d.goal]; if (![[336, 286], [256, 284], [366, 483], [470, 560]].every(([w, h]) => { const D = i => Math.hypot((d.n[i][0] - G[0]) * w, (d.n[i][1] - G[1]) * h); return D(S.way[1]) > D(0) + 4; })) return null; trap = straight(d); if (!trap || total(d, trap) <= d.best) return null; why = `${via(d, S.way)}: ${bill(d, S.way)}. It starts away from the flag and is cheaper all the same.`; }
      return part(d, S.way, trap, why, hard(d, S.way));
    });
  }
  /* ---------- start at the end (law) ---------- */
  function gate(r, lv, turned) {
    const g = land(r, ...SIZE[lv < 5 ? 3 : 4]); if (!g || g.deg[0] < 3 || g.deg[g.goal] < 2) return null;
    return many(60, () => {
      const d = data(g, () => r.range(1, 9)), S = solve(d), greedy = cheapest(d), back = backwards(d); d.best = S.best; if (S.way.length < 4 || S.way.length > 7) return null; const G = total(d, greedy), B = total(d, back); if (G <= d.best || lucky(d) || easy(r, d, S.way)) return null;
      if (!back || (turned ? B <= d.best : !TR.same(back, S.way))) return null; const into = d.e.filter(e => e[0] === d.goal || e[1] === d.goal).map(e => e[2]).sort((a, b) => a - b), last = walk(d, S.way).legs.slice(-1)[0].pay; if (into[0] === into[1] || into[0] > 4) return null; if (turned) { const [q] = P.map(d).near[d.goal].filter(x => d.e[x[1]][2] === into[0]).map(x => x[0]); if (rest(d, first(d), q, 0).cost + into[0] <= d.best) return null; }
      const why = turned ? `${via(d, S.way)}: ${bill(d, S.way)}. Here the cheap ${into[0]} at the flag comes after dear lines.` : `Seen from the flag, the cheap line leads on every time: ${sums(d, S.way).reverse().join(', ')}. Together ${d.best}.`; if (turned && last === into[0]) return null;
      return part(d, S.way, turned ? back : greedy, why, hard(d, S.way), { law: { without: turned ? back : greedy, turned } });
    });
  }
  /* ---------- the weakest bridge (law) ---------- */
  function bridge(r, lv) {
    const g = land(r, ...SIZE[lv < 6 ? 3 : 4]); if (!g || g.deg[0] < 2) return null;
    return many(40, () => {
      const d = data(g, () => r.range(2, 9) + (r.chance(0.3) ? 5 : 0), { weak: 1, rule: 'The number says how many tons a bridge can carry.' }), S = solve(d); d.best = S.best; if (S.way.length < 4 || S.way.length > 7) return null;
      const strong = habit(d, (to, pay) => -pay); if (!strong || total(d, strong) >= d.best || total(d, plod(d)) === d.best || (total(d, home(d)) === d.best && r.chance(0.6)) || easy(r, d, S.way)) return null;
      const low = Math.min(...d.e.map(e => e[2])); if (d.best <= low + 1 || sums(d, strong)[0] <= sums(d, S.way)[0]) return null; const count = d.e.filter(e => e[2] === d.best).length; if (count > 2) return null;
      const min = total(d, strong); return part(d, S.way, strong, `${via(d, S.way)} every bridge can carry ${d.best} tons. The strong ones lead to one for only ${min}.`, hard(d, S.way), { ask: 'Which way lets the heaviest truck through?', law: { without: strong } });
    });
  }

  /* ---------- something to fetch ---------- */
  const spots = (r, d, n) => r.sample(range(d.n.length).slice(1).filter(i => i !== d.goal), n);
  function key(r, lv, turned) {
    const two = lv > 6 && r.chance(0.6), g = land(r, ...SIZE[lv < 6 ? 3 : 4]); if (!g) return null;
    return many(40, () => {
      const d = data(g, () => r.range(1, 7)), at = spots(r, d, two ? 2 : 1), locks = r.sample(range(d.e.length).filter(k => !d.e[k].slice(0, 2).some(i => at.includes(i))), two ? 2 : 1); if (locks.length < at.length) return null;
      d.things = at.map((s, i) => [s, 'key' + (i + 1)]); locks.forEach((k, i) => { d.e[k] = d.e[k].slice(0, 3).concat({ lock: i + 1 }); }); d.rule = two ? 'A gate opens only if you have been at its key: round or square.' : 'The gate opens only if you have been at the key.';
      const S = solve(d), W = S.way && walk(d, S.way); if (!W) return null; const used = W.legs.filter(x => d.e[x.k][3]).map(x => d.e[x.k][3].lock), without = solve(Object.assign({}, d, { e: d.e.filter(e => !e[3]) })); d.best = S.best; if (S.way.length > 9 || S.way.length < 4 || !without.way) return null;
      if (lucky(d)) return null;
      if (turned) { if (used.length) return null; const via1 = many(two ? 2 : 1, i => { const x = rest(d, first(d), d.goal, 1 << i), w = x.way && [0].concat(x.way); return total(d, w) !== null && walk(d, w).legs.some(q => d.e[q.k][3]) ? w : null; }); if (!via1 || total(d, via1) <= d.best || total(d, via1) > d.best + 4 || easy(r, d, S.way) || !holds(d, 'once', S.way)) return null; return part(d, S.way, via1, `Round the gate: ${bill(d, S.way)}. With the detour to the key it is ${total(d, via1)}.`, hard(d, S.way) + 0.1); }
      if (!used.length || without.best <= d.best || without.best > d.best + 5 || easy(r, d, S.way) || !holds(d, 'once', S.way)) return null; const w = used[0]; return part(d, S.way, without.way, `First to the ${two ? w === 2 ? 'square ' : 'round ' : ''}key, then through the gate: ${bill(d, S.way)}. Without the key it is ${without.best}.`, hard(d, S.way) + 0.1);
    });
  }
  function ticket(r, lv, turned) {
    const g = land(r, ...SIZE[lv < 7 ? 3 : 4]); if (!g) return null;
    return many(40, () => {
      const d = data(g, () => r.range(2, 7)), at = spots(r, d, 1)[0], blue = r.sample(range(d.e.length), r.range(4, 6)); for (const k of blue) d.e[k] = [d.e[k][0], d.e[k][1], r.range(3, 7), { blue: 1 }]; d.things = [[at, 'ticket']]; d.rule = 'Once you have been at the ticket, every blue line costs 1.';
      const S = solve(d), has = S.way.includes(at); d.best = S.best; if (S.way.length > 9 || S.way.length < 4 || has === turned || lucky(d)) return null;
      const o = has ? null : rest(d, first(d), d.goal, 1), other = has ? solve(Object.assign({}, d, { things: [] })) : { best: o.cost, way: o.way && [0].concat(o.way) }; if (!other.way) return null; const cost = has ? other.best : total(d, other.way); if (cost === null || cost <= d.best || cost > d.best + 4 || (has && other.way.includes(at))) return null;
      const n = walk(d, S.way).legs.filter((q, i) => d.e[q.k][3] && S.way.indexOf(at) >= 0 && i >= S.way.indexOf(at)).length; if ((has && (n < 2 || n > 4)) || easy(r, d, S.way) || !holds(d, 'once', S.way)) return null;
      return part(d, S.way, other.way, has ? `Fetch the ticket, then ${n === 2 ? 'two' : n === 3 ? 'three' : 'four'} blue lines for 1 each: ${bill(d, S.way)}. Without it: ${cost}.` : `Without the ticket: ${bill(d, S.way)}. The detour to it costs more than it saves: ${cost}.`, hard(d, S.way) + 0.1);
    });
  }
  const FETCH = 'You pay a line every time you walk it.';
  function fetch(r, lv) {
    const n = lv < 7 ? 2 : 3, g = land(r, ...SIZE[lv < 6 ? 3 : 4]); if (!g) return null;
    return many(30, () => {
      const d = data(g, () => r.range(1, 8), { rule: FETCH }), at = spots(r, d, n); d.things = at.map(s => [s, 'parcel']); d.need = (1 << n) - 1; const S = solve(d); d.best = S.best; if (S.way.length > 10 || S.way.length < 5) return null;
      const near = nearest(d, range(n)), c = total(d, near); if (c === null || c <= d.best) return null; const w = walk(d, S.way), got = w.states.reduce((o, s, i) => { if (i) range(n).forEach(q => { if (s.got >> q & 1 && !(w.states[i - 1].got >> q & 1)) o.push(d.things[q][0]); }); return o; }, []); if (got.length < n) return null;
      const F = walk(d, near).states.find(s => s.got), firstNear = d.things.find((t, i) => F.got >> i & 1)[0]; if (firstNear === got[0] || lucky(d) || easy(r, d, S.way)) return null;
      return part(d, S.way, near, `First ${name(d, got[0])}, then ${list(got.slice(1).map(i => name(d, i)))}: ${bill(d, S.way)}. The nearer ${name(d, firstNear)} first makes it ${c}.`, hard(d, S.way) + 0.05 * n, { ask: `Fetch ${n === 2 ? 'both' : 'all three'} parcels, then go to the flag. Which way is cheapest?` });
    });
  }
  /* ---------- the same errands in another order (law) ---------- */
  /** The four sentences of the line about order: which are true here. */
  const ORDER = turned => turned ? { holds: [1, 1, 0, 1], breaks: { 2: 'Nothing goes away here.' } } : { holds: [1, 0, 0, 1], breaks: { 1: 'The piano doubles what comes after it. It comes last.', 2: 'Nothing goes away here.' } };
  function piano(r, lv, turned) {
    const g = land(r, ...SIZE[lv < 7 ? 3 : 4]); if (!g) return null; const near = i => P.map(g2).near[i].map(x => x[0]).filter(q => q && q !== g.goal), g2 = data(g, () => 1), A = near(0), B = near(g.goal);
    const lead = (d, way) => { const W = way && walk(d, way), s = W && W.states.find(q => q.got); return s ? s.got === 3 ? -1 : s.got === 1 ? 0 : 1 : -1; };      // which of the two is fetched first
    return many(60, () => {
      const d = data(g, () => r.range(1, 5), { heavy: 2, rule: 'With the piano every line costs double.' }), road = turned ? null : solve(Object.assign({}, d)).way.slice(1, -1), at = turned ? [r.pick(A), r.pick(B)] : [road.length ? r.pick(road) : -1, spots(r, d, 1)[0]]; if (at[0] < 1 || at[0] === at[1]) return null; d.things = [[at[0], 'piano'], [at[1], 'parcel']]; d.need = 3; const S = solve(d); d.best = S.best; if (S.way.length > 9 || S.way.length < 4 || d.best > 30) return null;      // the piano stands on the way, so it lures; turned: it stands by the house and the parcel by the flag
      const best = lead(d, S.way); if (best < 0 || turned !== (best === 0) || (!turned && total(d, solve(Object.assign({}, d, { heavy: 1 })).way) === d.best && r.chance(0.97))) return null;      // if doubling changed nothing, the order would not matter
      if (lucky(d)) return null; const other = d.things[best][0], to = solve(Object.assign({}, d, { things: [], need: 0, heavy: 1, goal: d.things[1 - best][0], e: d.e.filter(e => e[0] !== other && e[1] !== other) })).way; if (!to) return null;      // the other one first, not coming by this one
      const bad = to.concat(rest(d, walk(d, to).s).way), c = total(d, bad); if (c === null || c <= d.best + (lv < 7 ? 1 : 0) || easy(r, d, S.way)) return null;
      if ((!turned && lead(d, nearest(d, [0, 1])) !== 0 && r.chance(0.4)) || !holds(d, 'once', S.way) || !holds(d, 'lift', S.way)) return null;
      return part(d, S.way, bad, turned ? `This time the piano first: ${bill(d, S.way)}. The parcel first makes it ${c}.` : `The parcel first, the piano late: ${bill(d, S.way)}. The other way round it is ${c}.`, hard(d, S.way) + 0.1, { ask: 'Fetch piano and parcel, then go to the flag. Which way is cheapest?', law: Object.assign({ without: bad, turned }, ORDER(turned)) });
    });
  }

  /* ---------- lines that go one way, and prices that change ---------- */
  function arrows(r, lv) {
    const g = land(r, ...(lv < 11 ? [8, 12] : [9, 13])); if (!g) return null;
    return many(50, () => {
      const d = data(g, () => r.range(1, 7), { rule: 'A line with arrows can only be walked that way.' }), ones = r.sample(range(d.e.length), r.range(5, 7)); for (const k of ones) { const e = d.e[k]; d.e[k] = r.chance(0.5) ? [e[0], e[1], e[2], { one: 1 }] : [e[1], e[0], e[2], { one: 1 }]; }
      if (range(d.n.length).some(i => i !== d.goal && !d.e.some(e => e[0] === i || (e[1] === i && !e[3])))) return null;
      const S = solve(d); d.best = S.best; if (!S.way || S.way.length < 5 || S.way.length > 9) return null; const free = solve(Object.assign({}, d, { e: d.e.map(e => e.slice(0, 3)) })), greedy = cheapest(d), c = total(d, greedy); if (c === null || c <= d.best || free.best >= d.best || lucky(d) || easy(r, d, S.way)) return null;
      const by = S.way.slice(1, -2).find(i => d.e.some(e => e[3] && e[0] === d.goal && e[1] === i)); if (by === undefined) return null;      // the best way passes a stop beside the flag that has no line into it
      return part(d, S.way, greedy, `From ${name(d, by)} no line goes to the flag, only one back. So round it: ${bill(d, S.way)}.`, hard(d, S.way));
    });
  }
  function letters(r, lv) {
    const n = lv < 11 ? 3 : 4, g = land(r, ...(lv < 11 ? [7, 10] : [8, 11])); if (!g) return null;
    return many(50, () => {
      const d = data(g, () => r.range(1, 6), { goal: -1, rule: 'Where you end doesn’t matter. Lines with arrows go one way only.' }), at = r.sample(range(d.n.length).slice(1), n), end = at[0]; d.things = at.map(s => [s, 'letter']); d.need = (1 << n) - 1;
      d.e = d.e.map(e => e[0] === end ? [e[1], e[0], e[2], { one: 1 }] : e[1] === end ? [e[0], e[1], e[2], { one: 1 }] : r.chance(0.25) ? (r.chance(0.5) ? [e[0], e[1], e[2], { one: 1 }] : [e[1], e[0], e[2], { one: 1 }]) : e);
      const S = solve(d); d.best = S.best; if (!S.way || S.way.length < 5 || S.way.length > 10 || S.way[S.way.length - 1] !== end) return null; const near = nearest(d, range(n).slice(1)), full = near && !done(d, walk(d, near).s) ? near.concat(rest(d, walk(d, near).s).way || []) : near, c = total(d, full); if (c === null || c <= d.best || lucky(d) || easy(r, d, S.way)) return null;
      if ((nearest(d, range(n)) && r.chance(0.5)) || !holds(d, 'once', S.way)) return null;      // mostly the stop without a way out is the nearest one
      return part(d, S.way, full, `No line leaves ${name(d, end)}, so it comes last. ${say(d, S.way).join(', ')}: ${bill(d, S.way)}.`, hard(d, S.way), { ask: `Bring all ${n === 3 ? 'three' : 'four'} letters to their stops. Which way is cheapest?` });
    });
  }
  function mud(r, lv) {
    const n = lv < 11 ? 1 : 2, g = land(r, ...(lv < 11 ? [7, 10] : [8, 11])), more = lv < 11 ? r.pick([2, 3]) : 3; if (!g) return null;
    return many(50, () => {
      const d = data(g, () => r.range(1, 6), { rule: `After every use a brown line costs ${more} more, in both directions.` }), at = spots(r, d, n); d.things = at.map(s => [s, 'parcel']); d.need = (1 << n) - 1; const brown = r.sample(range(d.e.length), r.range(3, 5)); for (const k of brown) d.e[k] = [d.e[k][0], d.e[k][1], r.range(1, 3), { mud: more }];
      const S = solve(d); d.best = S.best; if (S.way.length > 10 || S.way.length < 5) return null; const dry = solve(Object.assign({}, d, { e: d.e.map(e => e.slice(0, 3)) })), c = total(d, dry.way); if (c === null || c <= d.best) return null; const W = walk(d, dry.way), twice = W.legs.find((q, i) => d.e[q.k][3] && W.legs.findIndex(z => z.k === q.k) < i); if (!twice || lucky(d) || easy(r, d, S.way)) return null;
      const a = name(d, twice.from), b = name(d, twice.to); return part(d, S.way, dry.way, `Back by another way: ${bill(d, S.way)}. Twice between ${b} and ${a} costs ${d.e[twice.k][2]} and then ${twice.pay}, in all ${c}.`, hard(d, S.way) + 0.05, { ask: `Fetch ${n === 1 ? 'the parcel' : 'both parcels'}, then go to the flag. Which way is cheapest?` });
    });
  }
  /** The best way that comes to no stop twice. */
  function simple(d) { let best = null, least = 999; const go = (s, way, paid) => { if (paid >= least) return; if (done(d, s)) { least = paid; best = way; return; } for (const [to, k] of next(d, s)) if (!way.includes(to)) { const g = step(d, s, to, k); go(g.s, way.concat(to), paid + g.pay); } }; go(first(d), [0], 0); return best; }
  function stamps(r, lv) {
    const g = land(r, ...(lv < 12 ? [8, 11] : [9, 12])), twice = lv > 11 && r.chance(0.6); if (!g) return null;      // twice: one line out and back, and then the dear one is the third
    return many(60, () => {
      const d = data(g, () => r.range(1, 6), { free: 3, rule: 'Every third line you walk is free: the 3rd, the 6th.' }); for (const k of r.sample(range(d.e.length), r.range(2, 4))) d.e[k][2] = r.range(8, 9);
      const S = solve(d), W = walk(d, S.way), was = W.legs.map(q => d.e[q.k][2]); d.best = S.best; if (S.way.length < 4 || S.way.length > 8) return null; const top = Math.max(...was.filter((q, i) => i % 3 === 2)), again = S.way.some((q, i) => S.way.indexOf(q) < i), trick = [0, 3].some(i => S.way[i + 2] !== undefined && S.way[i] === S.way[i + 2] && was[i + 2] === top); if (top < 7 || again !== twice || trick !== twice) return null;
      const habit = twice ? simple(d) : solve(Object.assign({}, d, { free: 0 })).way, c = total(d, habit); if (c === null || c <= d.best || lucky(d) || easy(r, d, S.way)) return null;
      return part(d, S.way, habit, twice ? `One line out and back, then the ${top} is the free one: ${bill(d, S.way)}. Without this it is ${c}.` : `${via(d, S.way)} the ${top} is the free one: ${bill(d, S.way)}. The way of small prices costs ${c}.`, hard(d, S.way) + 0.1);
    });
  }

  const I = (id, lv, sentence, draw, more) => P.ideas.push(Object.assign({ id, lv, say: sentence, draw }, more)), again = f => (r, lv) => many(20, () => f(r, lv)), both = (share, f) => (r, lv) => { const turned = r.chance(share); return many(60, () => f(r, lv, turned)); };      // both: whether the puzzle is turned round is drawn once, before the map
  I('tags', [1, 3], 'More lines can cost less than fewer lines. Add up.', again((r, lv) => plain(r, lv, 'tags')));
  I('bait', [1, 4], 'A cheap first line can lead to dear ones.', again((r, lv) => plain(r, lv, 'bait')));
  I('dear', [2, 4], 'A dear first line can open the cheap way.', again((r, lv) => plain(r, lv, 'dear')));
  I('away', [2, 4], 'The cheap way can start in the wrong direction.', again((r, lv) => plain(r, lv, 'away')));
  I('key', [5, 8], 'Walking away from the gate can be the way through it.', both(0.33, key));
  I('ticket', [5, 8], 'A ticket is worth the detour only if enough blue lines are still ahead.', both(0.3, ticket));
  I('fetch', [5, 8], 'The nearest parcel first can cost more in the end.', again(fetch));
  I('arrows', [9, 12], 'The stop beside the flag may have no line into it: you pass it and come round.', again(arrows));
  I('letters', [9, 12], 'The stop you can’t leave comes last, however near it is.', again(letters));
  I('mud', [9, 12], 'What you have used gets dearer, so come back another way.', again(mud));
  I('stamps', [10, 12], 'Walk so that the dear line is the free one.', again(stamps));
  I('gate', [3, 8], 'Look from the flag: there the cheap way has fewer branches.', both(0.33, gate), { law: { id: 'back' } });
  I('bridge', [4, 9], 'Only the weakest bridge on the way counts.', again(bridge), { law: { id: 'narrow' } });
  I('piano', [5, 8], 'The same errands cost less in the other order.', both(0.24, piano), { law: Object.assign({ id: 'order' }, ORDER(false)) });

  /* ---------- fixed puzzles: how the screen works, and one before every idea with a rule of its own ---------- */
  const tip = (text, at) => ({ say: text, at }), GO = tip('Walk it shows what your way costs.', 'main');
  const fixed = (n, e, goal, way, trap, more, o) => { const d = Object.assign({ n, e, goal, things: [], need: 0, rule: PAY }, more); d.best = solve(d).best; return Object.assign({ ask: TO, answer: way, trap: { move: 'plan', answer: trap }, level: 5, d: 0.1, data: d }, o); };
  P.controls = () => fixed([[50, 84], [16, 50], [84, 50], [50, 16]], [[0, 1, 1], [0, 2, 2], [1, 3, 7], [2, 3, 3]], 3, [0, 2, 3], [0, 1, 3], { why: 'Over B: 2+3 = 5. The cheap 1 at the start leads to dear lines.' },
    { level: 1, guide: [tip('Two ways to the flag. Over A you pay 1 and 7, over B 2 and 3. Tap B.', 's2'), tip('Now tap the flag.', 's3'), GO] });
  P.script.first_key = () => fixed([[50, 84], [14, 74], [84, 50], [50, 16]], [[0, 1, 1], [0, 3, 2, { lock: 1 }], [0, 2, 5], [2, 3, 4]], 3, [0, 1, 0, 3], [0, 2, 3], { things: [[1, 'key1']], rule: 'The gate opens only if you have been at the key.', why: 'First to the key, then through the gate: 1+1+2 = 4. Without the key it is 9.' },
    { guide: [tip('The short line has a gate. Its key lies at A. Tap A.', 's1'), tip('Now back to the house.', 's0'), tip('You have the key, so the gate opens. Tap the flag.', 's3'), GO] });
  P.script.first_ticket = () => fixed([[84, 84], [20, 80], [20, 24], [84, 16]], [[0, 1, 2], [0, 3, 8], [1, 2, 5, { blue: 1 }], [2, 3, 6, { blue: 1 }]], 3, [0, 1, 2, 3], [0, 3], { things: [[1, 'ticket']], rule: 'Once you have been at the ticket, every blue line costs 1.', why: 'Fetch the ticket, then two blue lines for 1 each: 2+1+1 = 4. Without it: 8.' },
    { guide: [tip('At A lies a ticket. After that every blue line costs 1. Tap A.', 's1'), tip('This line costs 1 now. Tap B.', 's2'), tip('And this one too. Tap the flag.', 's3'), GO] });
  P.script.first_fetch = () => fixed([[50, 84], [16, 60], [84, 60], [50, 16]], [[0, 1, 3], [0, 2, 1], [1, 3, 2], [2, 3, 7]], 3, [0, 2, 0, 1, 3], [0, 1, 0, 2, 3], { things: [[1, 'parcel'], [2, 'parcel']], need: 3, rule: FETCH, why: 'First B, then A: 1+1+3+2 = 7. The other way round it is 14.' },
    { ask: 'Fetch both parcels, then go to the flag. Which way is cheapest?', guide: [tip('Both parcels have to come along. Tap B.', 's2'), tip('Back to the house. You pay the line again.', 's0'), tip('Now to A.', 's1'), tip('You have both. Tap the flag.', 's3'), GO] });
  P.script.first_piano = () => fixed([[50, 84], [16, 50], [84, 50], [50, 16]], [[0, 1, 2], [1, 3, 3], [0, 2, 4], [1, 2, 1], [2, 3, 1]], 3, [0, 1, 2, 3], [0, 1, 3], { things: [[1, 'piano']], need: 1, heavy: 2, rule: 'With the piano every line costs double.', why: 'With the piano 1 and 1 cost 2 and 2: 2+2+2 = 6. The straight line costs 6 instead of 3.' },
    { ask: 'Fetch the piano, then go to the flag. Which way is cheapest?', guide: [tip('The piano stands at A. Tap A.', 's1'), tip('From here on every line costs double. 1 becomes 2. Tap B.', 's2'), tip('And again. Tap the flag.', 's3'), GO] });
  P.script.first_bridge = () => fixed([[50, 84], [16, 50], [84, 50], [50, 16]], [[0, 1, 9], [0, 2, 5], [1, 3, 2], [2, 3, 6]], 3, [0, 2, 3], [0, 1, 3], { weak: 1, rule: 'The number says how many tons a bridge can carry.', why: 'Over B every bridge can carry 5 tons. The strong ones lead to one for only 2.' },
    { level: 4, ask: 'Which way lets the heaviest truck through?', guide: [tip('A truck of 5 tons can cross 5 and 6. It can’t cross 2. Tap B.', 's2'), tip('Now tap the flag.', 's3'), tip('Walk it shows how many tons get through.', 'main')] });
  P.script.first_arrows = () => fixed([[50, 84], [30, 48], [84, 48], [50, 14]], [[0, 1, 1], [3, 1, 2, { one: 1 }], [1, 2, 2], [0, 2, 6], [2, 3, 2]], 3, [0, 1, 2, 3], [0, 2, 3], { rule: 'A line with arrows can only be walked that way.', why: 'From A no line goes to the flag, only one back. Over A and B: 1+2+2 = 5.' },
    { level: 9, guide: [tip('The arrows by the flag point down to A. Nobody gets up there. Tap A.', 's1'), tip('Round it: tap B.', 's2'), tip('Now tap the flag.', 's3'), GO] });
  P.script.first_letters = () => fixed([[50, 60], [16, 30], [84, 30], [50, 90]], [[0, 1, 1, { one: 1 }], [0, 2, 3], [0, 3, 2], [2, 3, 6]], -1, [0, 3, 0, 2, 0, 1], [0, 2, 3, 0, 1], { things: [[1, 'letter'], [2, 'letter'], [3, 'letter']], need: 7, rule: 'Where you end doesn’t matter. Lines with arrows go one way only.', why: 'No line leaves A, so it comes last. C, B, A: 2+2+3+3+1 = 11.' },
    { level: 9, ask: 'Bring all three letters to their stops. Which way is cheapest?', guide: [tip('From A no line goes on, so A comes last. Tap C.', 's3'), tip('Back to the house.', 's0'), tip('Now B.', 's2'), tip('Back to the house.', 's0'), tip('And A. You may end here.', 's1'), GO] });
  P.script.first_mud = () => fixed([[24, 80], [24, 26], [80, 66]], [[0, 1, 2, { mud: 3 }], [0, 2, 1], [1, 2, 4]], 2, [0, 1, 2], [0, 1, 0, 2], { things: [[1, 'parcel']], need: 1, rule: 'After every use a brown line costs 3 more, in both directions.', why: 'Back by another way: 2+4 = 6. Twice over the brown line costs 2 and then 5, in all 8.' },
    { level: 9, ask: 'Fetch the parcel, then go to the flag. Which way is cheapest?', guide: [tip('The brown line costs 2 now. Tap A for the parcel.', 's1'), tip('Back over it would cost 5. The other line costs 4. Tap the flag.', 's2'), GO] });
  P.script.first_stamps = () => fixed([[20, 84], [20, 26], [80, 26], [80, 80]], [[0, 1, 2], [0, 3, 4], [1, 2, 1], [2, 3, 9]], 3, [0, 1, 2, 3], [0, 3], { free: 3, rule: 'Every third line you walk is free: the 3rd, the 6th.', why: 'Over A and B the 9 is the free one: 2+1+0 = 3. The way of small prices costs 4.' },
    { level: 10, guide: [tip('The third line you walk is free. Let it be the 9. Tap A.', 's1'), tip('That is the second line. Tap B.', 's2'), tip('And the third is free. Tap the flag.', 's3'), GO] });
})();
