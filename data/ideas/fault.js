/* The ideas of What broke?. Each one is a sentence that says what there is to find. The maps are grown at random; js/places/fault.js lists every cause that fits,
   and a puzzle is only dealt if exactly one smallest cause is left (in the questions about a curtain: exactly two, and one curtain that tells them apart). */
(function () {
  'use strict';
  const TR = globalThis.TR, P = TR.places.fault, { net, stories, bits, mask, list, LET } = P;
  const range = n => Array.from({ length: n }, (_, i) => i), num = i => String(i + 1), nums = m => list(bits(m).map(num)), size = m => bits(m).length;
  const many = (r, n, f) => { for (let i = 0; i < n; i++) { const x = f(); if (x) return x; } return null; };

  /* ---------- maps ---------- */
  /** g: { p: [[column, row, kind, line]], e: [[a, b, line]], cols, rows }. Rows and columns become per cent; parts get their numbers and windows their letters in reading order. */
  function put(r, set, g, more) {
    const T = g.top + g.rows, y = q => q === 0 ? g.top / 2 / T : (g.top + q - 0.5) / T, rank = { s: 0, j: 1, c: 1, p: 2, w: 3 };
    const all = g.p.map((q, i) => ({ i, x: (q[0] + 0.5) / g.cols, y: y(q[1]), row: Math.round(q[1]), k: q[2], t: q[3] })).sort((a, b) => rank[a.k] - rank[b.k] || (a.k === 'w' && g.byRow === false ? 0 : a.row - b.row) || a.x - b.x), at = new Map(all.map((q, i) => [q.i, i])), f = x => Math.round(x * 1000) / 10;
    return Object.assign({ set, net: 'any', shape: g.shape, route: g.route || 'line', n: all.map(q => q.t === undefined ? [f(q.x), f(q.y), q.k] : [f(q.x), f(q.y), q.k, q.t]), e: g.e.map(e => e.length > 2 ? [at.get(e[0]), at.get(e[1]), e[2]] : [at.get(e[0]), at.get(e[1])]), size: [g.cols, Math.round(T * 100) / 100], seen: [], tries: [], ask: 'broke', beast: r ? r.int(30) : 0 }, more);
  }
  /** A tree from the top down: windows side by side at the bottom, parts above the windows they feed. line: how often a second part follows right behind one. */
  function tree(r, o) {
    const w = r.range(...o.w), p = [[(w - 1) / 2, 0, 's']], e = []; let parts = 0, deep = 0;
    const add = (x, y, k, from) => { p.push([x, y, k]); e.push([from, p.length - 1]); if (k === 'p') { parts++; deep = Math.max(deep, y); } return p.length - 1; };
    const kids = (lo, hi, row, from) => {
      const n = hi - lo + 1, k = n < 2 ? 1 : Math.min(n, row > o.deep ? n : r.range(2, 3)), cut = [lo, ...r.sample(range(n - 1).map(i => lo + i + 1), k - 1).sort((a, b) => a - b)];
      cut.forEach((a, i) => {
        const b = i < k - 1 ? cut[i + 1] - 1 : hi;
        if (row > o.deep) { for (let q = a; q <= b; q++) add(q, 9, 'w', from); return; }
        if (a === b && !r.chance(o.own)) { add(a, 9, 'w', from); return; }
        let q = add((a + b) / 2, row, 'p', from), next = row + 1; if (next <= o.deep && r.chance(o.line || 0)) q = add((a + b) / 2, next++, 'p', q);
        if (a === b) add(a, 9, 'w', q); else kids(a, b, next, q);
      });
    };
    if (r.chance(o.top)) { const q = add((w - 1) / 2, 1, 'p', 0); kids(0, w - 1, 2, q); } else kids(0, w - 1, 1, 0);
    if (parts < o.p[0] || parts > o.p[1]) return null;
    for (const q of p) if (q[1] === 9) q[1] = deep + 1;
    return { p, e, cols: w, rows: deep + 1, top: 0.62, shape: 'tree', route: 'bus', byRow: false };
  }
  /** Floors: the main line runs down on the left, every floor hangs on it. long: a fifth column, and floors with two parts one behind the other. */
  function floors(r, o) {
    const F = r.range(...o.f), C = o.long ? 5 : 4, p = [[0, 0, 's']], e = []; let parts = 0, from = 0, wins = 0;
    const add = (x, y, k, a) => { p.push([x, y, k]); e.push([a, p.length - 1]); if (k === 'p') parts++; if (k === 'w') wins++; return p.length - 1; }, end = k => r.range(k, C - 1);
    for (let f = 1; f <= F; f++) {
      const main = f > 1 && r.chance(o.skip || 0) ? 'j' : 'p'; from = add(0, f, main, from);
      const kind = r.pick((f === F ? ['w', 'ww', 'wpw'] : ['w', 'ww', 'pw', 'pww', 'wpw']).concat(o.long ? ['pwpw', 'pwpw'] : []));
      if (kind === 'w') add(end(2), f, 'w', from); else if (kind === 'ww') { const x = end(3); add(x - 1, f, 'w', from); add(x, f, 'w', from); }
      else if (kind === 'wpw') { add(1, f, 'w', from); const q = add(2, f, 'p', from); add(end(3), f, 'w', q); }
      else { let q = add(1, f, 'p', from); if (kind === 'pw') add(end(2), f, 'w', q); else if (kind === 'pww') { const x = end(3); add(x - 1, f, 'w', q); add(x, f, 'w', q); } else { add(2, f, 'w', q); q = add(3, f, 'p', q); add(4, f, 'w', q); } }
    }
    if (parts < o.p[0] || parts > o.p[1] || wins < o.w[0] || wins > o.w[1]) return null;
    return { p, e, cols: C, rows: F, top: 0.62, shape: 'floors' };
  }
  /** A ring that is fed from both ends; rung: one or two ways across it. */
  function ring(r, o) {
    const p = [[2.5, 0, 's']], e = [], add = (x, y, k) => { p.push([x, y, k]); return p.length - 1; }, join = (...l) => { for (let i = 1; i < l.length; i++) e.push([l[i - 1], l[i]]); };
    const miss = r.chance(0.55) ? r.sample(['L2', 'B', 'R2'], r.pick([1, 1, 2])) : [], part = (id, x, y) => miss.includes(id) ? [] : [add(x, y, 'p')], J = {};
    const loop = [0, add(1, 0, 'c'), ...part('L1', 1, 1), J.a2 = add(1, 2, 'j'), ...part('L2', 1, 3), J.a4 = add(1, 4, 'j'), add(1, 5, 'c'), ...part('B', 2.5, 5), add(4, 5, 'c'), J.b4 = add(4, 4, 'j'), ...part('R2', 4, 3), J.b2 = add(4, 2, 'j'), ...part('R1', 4, 1), add(4, 0, 'c'), 0]; join(...loop);
    const rung = o.rung ? r.sample([2, 4], o.rung) : [];
    for (const y of [2, 4]) {
      const a = J['a' + y], b = J['b' + y]; let L = r.chance(0.7), R = r.chance(0.7);
      if (rung.includes(y)) { const w = r.pick([0, 0, 1, 2]), x = w === 1 ? 3 : w === 2 ? 2 : 2.5, q = add(x, y, 'p'); join(a, q, b); if (w === 1) { join(a, add(2, y, 'w')); L = r.chance(0.35); } else if (w === 2) { join(b, add(3, y, 'w')); R = r.chance(0.35); } else { L = L || !R; } if (!L && w !== 1) L = true; if (!R && w !== 2) R = r.chance(0.6); }
      else { const k = r.int(4); if (k === 0) { const q = add(2, y, 'p'); join(a, q, add(3, y, 'w')); } else if (k === 1) { const q = add(3, y, 'p'); join(b, q, add(2, y, 'w')); } else if (k === 2) { join(a, add(2, y, 'w')); L = L && r.chance(0.5); R = true; } else { L = true; } if (k !== 0 && k !== 2) L = true; if (k !== 1) R = R || r.chance(0.6); }
      if (L) join(a, add(0, y, 'w')); if (R) join(b, add(5, y, 'w'));
    }
    const count = k => p.filter(q => q[2] === k).length; if (count('p') < o.p[0] || count('p') > o.p[1] || count('w') < o.w[0] || count('w') > o.w[1]) return null;
    const flip = r.chance(0.5); if (flip) for (const q of p) q[0] = 5 - q[0];
    return { p, e, cols: 6, rows: 5, top: 0.8, shape: 'ring' };
  }
  /** Two sides built alike, part for part. Each kind: what one side looks like from the top down; a number is a part with so many windows of its own, 0 a part that only passes on. */
  const TWIN = [[0, 0, 1], [0, 0, 2], [0, 0, 3], [1, 0, 1], [0, 1, 1], [1, 1, 1], [0, 2], [0, 3], [1, 0, 2], [0, 1, 2], [2, 0, 1]];
  function twins(r) {
    const kind = r.pick(TWIN), w = TR.sum(kind), top = kind.length < 3 && r.chance(0.5) ? 1 : 0, mid = w < 3 ? r.pick([0, 0, 1, 2]) : 0, p = [[0, 0, 's']], e = [], add = (x, y, k, a) => { p.push([x, y, k]); e.push([a, p.length - 1]); return p.length - 1; }, cols = Math.max(4, 2 * w) + (mid ? 1 : 0), gap = (cols - (mid ? 1 : 0)) / 2, low = top + kind.length + 1, C = (cols - 1) / 2; let root = 0;
    p[0][0] = C; if (top) root = add(C, 1, 'p', 0);      // mid: a third line down the middle, with or without a part of its own
    for (const s of [0, 1]) {
      const X = q => s ? cols - 1 - (gap - w) / 2 - q : (gap - w) / 2 + q; let from = root, used = 0;
      kind.forEach((k, j) => { from = add((X(used) + X(w - 1)) / 2, top + j + 1, 'p', from); for (let q = 0; q < k; q++) add(X(used + q), low, 'w', from); used += k; });
    }
    if (mid) add(C, low, 'w', mid > 1 ? add(C, top + 1, 'p', root) : root);
    return { p, e, cols, rows: low, top: 0.62, shape: 'tree', route: 'bus', byRow: false };
  }

  /* ---------- small helpers for the ideas ---------- */
  const seen = (N, m) => N.W.map((_, i) => N.dark(m) >> i & 1 ? 0 : 1), all = N => (1 << N.W.length) - 1, ids = m => bits(m).map(i => 'p' + i).sort();
  const V = { house: ['dark window', 'lit one', 'dark'], garden: ['dry flower', 'fresh one', 'dry'], news: ['person without the news', 'one who has it', 'without the news'], village: ['dark house', 'lit one', 'dark'] };
  const letters = m => list(bits(m).map(LET)), who = (d, i) => (P.SET[d.set].w || 'Person') + ' ' + LET(i);
  /** The part closest to them that stands before all these windows, or −1. */
  const before = (N, m) => N.P.map((_, i) => i).filter(i => (N.dark(1 << i) & m) === m).sort((a, b) => size(N.dark(1 << a)) - size(N.dark(1 << b)))[0];
  const only = (d, m) => { const l = stories(d, 3); return l.length === 1 && l[0] === m; };
  /** The same picture under another reading of the rule. down: light never runs uphill · follow: every try builds on the one before · some: one line in is enough · 1, −1: a day more or less.
      True if that reading has an answer of its own that isn't ours: then the puzzle isn't dealt. */
  function other(d, answer, how) {
    const N = net(d), c = P.known(P.clue(d)), n = N.P.length; let l = [];
    if (typeof how === 'number') { if (d.days + how < 1) return false; l = P.sets(n, d.two || 1).filter(m => N.know(m, d.days + how) === mask(range(n).filter(q => d.seen[q]))); return l.length === 1 && l[0] !== answer; }
    const down = m => { const got = new Set(N.S), todo = N.S.slice(); while (todo.length) { const a = todo.pop(); for (const [b] of N.near[a]) { if (got.has(b) || d.n[b][1] < d.n[a][1]) continue; const i = N.P.indexOf(b); if (i >= 0 && m >> i & 1) continue; got.add(b); if (d.n[b][2] !== 'w') todo.push(b); } } return N.W.reduce((o, w, i) => o | (got.has(w) ? 0 : 1 << i), 0); };
    const some = m => { const on = d.n.map(() => false); d.n.map((q, i) => i).sort((a, b) => d.n[a][1] - d.n[b][1]).forEach(i => { const q = N.P.indexOf(i), up = d.e.filter(e => e[1] === i); on[i] = !(q >= 0 && m >> q & 1) && (!up.length || up.some(e => on[e[0]])); }); return N.W.reduce((o, w, i) => o | (on[w] ? 0 : 1 << i), 0); };
    const fit = how === 'down' ? m => !((down(m) ^ c.dark) & c.all) : how === 'some' ? m => !((some(m) ^ c.dark) & c.all) : m => { if ((N.dark(m) ^ c.dark) & c.all) return false; let x = m; return d.tries.every(t => { x = P.after(t, x); const k = P.known(t.seen); return !((N.dark(x) ^ k.dark) & k.all); }); };
    for (let k = 1; k < 4 && !l.length; k++) l = P.sets(n, k).filter(fit); if (d.ask !== 'look') return l.length === 1 && l[0] !== answer;
    if (l.length !== 2) return false; const x = (down(l[0]) ^ down(l[1])) & ~c.all; return size(x) === 1 && x !== answer;
  }
  const map = (r, lv, how, set) => { const f = how === 'floors', g = f ? floors(r, lv) : tree(r, lv); return g && put(r, set || r.pick(['house', 'garden', 'news']), g); };
  const done = (d, m, trap, why, dd, more) => Object.assign({ ask: P.SET[d.set].ask, answer: Array.isArray(m) ? m : ids(m), trap: { move: d.ask === 'look' ? 'settle' : 'fits', answer: trap }, d: TR.clamp(dd, 0.05, 0.95), data: Object.assign(d, { why, rule: d.rule || P.SET[d.set].rule }) }, more);
  const TREE = [null, { w: [4, 5], p: [4, 5], deep: 3, own: 0.35, top: 0.35 }, { w: [4, 5], p: [5, 6], deep: 3, own: 0.4, top: 0.4 }, { w: [5, 6], p: [6, 8], deep: 3, own: 0.45, top: 0.5 }, { w: [5, 6], p: [7, 9], deep: 3, own: 0.5, top: 0.6 }];
  const FLOOR = [null, { f: [4, 5], p: [4, 6], w: [4, 6] }, { f: [4, 5], p: [5, 7], w: [5, 7] }, { f: [4, 5], p: [6, 8], w: [5, 7] }, { f: [4, 5], p: [7, 9], w: [5, 8], skip: 0.2 }];
  const step = lv => Math.min(4, Math.max(1, lv));

  /* ---------- one thing broke ---------- */
  function one(r, lv, how) {
    const d = map(r, (how === 'floors' ? FLOOR : TREE)[step(lv)], how); if (!d) return null;
    const N = net(d), full = all(N), c = N.P.map((_, i) => i).filter(i => { const x = N.dark(1 << i); return size(x) > 1 && size(full & ~x) >= (lv > 1 ? 2 : 1); }); if (!c.length) return null;
    const p = r.pick(c), x = N.dark(1 << p); d.seen = seen(N, 1 << p); if (!only(d, 1 << p)) return null;
    const low = N.P.map((_, i) => i).filter(i => i !== p && !(N.dark(1 << i) & ~x)).sort((a, b) => size(N.dark(1 << b)) - size(N.dark(1 << a))), high = N.P.map((_, i) => i).filter(i => i !== p && (N.dark(1 << i) & x) === x), door = low.length && (!high.length || r.chance(0.6)) ? low[0] : high[0];
    if (door === undefined || (how === 'floors' && !low.length)) return null;
    return done(d, 1 << p, ['p' + door], d.set === 'news' ? `Everyone without the news stands behind ${p + 1}, and nobody who has it does.` : `Every ${V[d.set][0]} is behind ${p + 1}, and no ${V[d.set][1]} is.`, 0.15 + 0.08 * N.P.length);
  }
  /* ---------- two things broke ---------- */
  function two(r, lv, how, turned) {
    if (turned) {      // it looks like two, and one part stands before all of it
      const d = map(r, (how === 'floors' ? FLOOR : TREE)[lv < 5 ? 3 : 4], how); if (!d) return null; const N = net(d), D = i => N.dark(1 << i), c = range(N.P.length).filter(i => size(D(i)) > 2 && size(D(i)) < N.W.length && range(N.P.length).some(q => q !== i && !(D(q) & ~D(i)))); if (!c.length) return null;
      const p = r.pick(c), x = D(p), low = range(N.P.length).filter(i => i !== p && !(D(i) & ~x)).sort((a, b) => size(D(b)) - size(D(a))); d.seen = seen(N, 1 << p); if (!only(d, 1 << p)) return null;
      const a = low[0], b = low.find(i => !(D(i) & D(a)) && (D(i) | D(a)) !== x), door = b === undefined ? ['p' + a] : ['p' + a, 'p' + b].sort(); return done(d, 1 << p, door, d.set === 'news' ? `Everyone without the news stands behind ${p + 1}, and nobody who has it does. One sleeper is enough.` : `Every ${V[d.set][0]} is behind ${p + 1}, and no ${V[d.set][1]} is. One fault is enough.`, 0.2 + 0.08 * N.P.length, { law: { without: door, turned: true } });
    }
    const d = map(r, (how === 'floors' ? FLOOR : TREE)[lv < 5 ? 3 : 4], how); if (!d) return null;
    const N = net(d), n = N.P.length, c = []; for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) { const x = N.dark(1 << a), y = N.dark(1 << b); if (!(x & y) && size(x | y) >= (lv < 4 ? 2 : 3)) c.push(1 << a | 1 << b); } if (!c.length) return null;
    const m = r.pick(c), x = N.dark(m), q = before(N, x); d.seen = seen(N, m); if (x === all(N) || !only(d, m) || q === undefined) return null;
    const lit = bits(N.dark(1 << q) & ~x); if (!lit.length) return null; const w = who(d, lit[0]);
    return done(d, m, ['p' + q], d.set === 'news' ? `${w} knows it, so ${q + 1} was awake. Then two slept: ${nums(m)}.` : `${w} is ${V[d.set][1].split(' ')[0]}, so ${q + 1} works. Then it takes two: ${nums(m)}.`, 0.1 + 0.08 * n + 0.05 * size(x), { law: { without: ['p' + q], turned: false } });
  }
  /* ---------- one new part, and what it showed ---------- */
  const TAPE = 'Each row is one try with a new part there, and what it did.', TAPES = 'Each row is one try with new parts there, and what it did.', SWAP = 'Each row is one try with these two swapped, and what it did.';
  function hidden(r, lv) {
    const d = map(r, lv < 4 ? { w: [4, 4], p: [4, 6], deep: 2, own: 0.5, top: 0.2 } : lv < 6 ? { w: [4, 5], p: [5, 7], deep: 3, own: 0.4, top: 0.4 } : { w: [5, 5], p: [6, 8], deep: 3, own: 0.5, top: 0.5 }, 'tree', r.pick(['house', 'garden'])); if (!d) return null;
    const N = net(d), n = N.P.length, D = i => N.dark(1 << i), pairs = []; for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) if (a !== b && !(D(b) & ~D(a)) && D(a) !== D(b)) pairs.push([a, b]); if (!pairs.length) return null;
    const [p, q] = r.pick(pairs), idle = r.chance(0.16), m = idle ? 1 << p : 1 << p | 1 << q; d.seen = seen(N, m); if (N.dark(m) === all(N)) return null;
    const add = f => { const left = m & ~mask(f); d.tries.push({ f, seen: seen(N, left) }); };
    if (idle) { add([q]); if (lv > 5 && r.chance(0.6)) { const o = range(n).filter(i => i !== p && i !== q && !(D(i) & ~D(p))); if (!o.length) return null; add([r.pick(o)]); } } else { if (lv > 5) { const o = range(n).filter(i => i !== p && i !== q && D(i) !== D(p)); if (r.chance(0.68) && o.length) add([r.pick(o)]); else add([q]); } add([p]); d.tries.sort((x, y) => x.f[0] - y.f[0]); }      // mostly a sound part was changed as well: the rows don't name the answer
    if (!only(d, m) || (d.tries.length > 1 && other(d, m, 'follow'))) return null;
    const back = N.dark(m) & ~N.dark(1 << q), rest = D(q);
    const o = { ask: 'What was broken at first? Tap as few parts as you can.' }; d.rule = TAPE;
    if (idle) return done(d, m, ['p' + q], `A new ${q + 1} changed nothing: no light came as far as that. ${p + 1} stands before it.`.replace('no light', d.set === 'garden' ? 'no water' : 'no light'), 0.3 + 0.06 * n, o);
    return done(d, m, ['p' + p], `The new ${p + 1} brought ${letters(back)} back. But ${letters(rest)} stayed ${V[d.set][2]}, so ${q + 1} was broken too.`, 0.35 + 0.06 * n, o);
  }
  /* ---------- changing one at a time never helps when two are broken ---------- */
  function single(r, lv) {
    const d = map(r, lv < 8 ? { w: [3, 4], p: [5, 6], deep: 3, own: 0.6, top: 0.3, line: 0.55 } : { w: [4, 5], p: [6, 8], deep: 3, own: 0.6, top: 0.3, line: 0.5 }, 'tree', r.pick(['house', 'garden'])); if (!d) return null;
    const N = net(d), n = N.P.length, D = m => N.dark(m), c = []; for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) if (D(1 << a) & D(1 << b)) c.push([a, b]); if (!c.length) return null;
    const [a, b] = r.pick(c), m = 1 << a | 1 << b; d.seen = seen(N, m); if (D(m) === all(N) && N.W.length > 3) return null; if (stories(d, 1).length < 2) return null;
    const others = range(n).filter(i => i !== a && i !== b), rows = lv < 8 ? 2 : r.pick([2, 3]), T = [];
    for (let k = 0; k < rows; k++) { const f = r.pick([[a], [b], [a], [b], [a].concat(r.sample(others, 1)), [b].concat(r.sample(others, 1)), r.sample(others, 1), [a, b].concat(r.sample(others, 1)), [a, b]]).sort((x, y) => x - y); if (T.some(t => TR.same(t, f))) return null; T.push(f); }
    T.sort((x, y) => x.length - y.length || x[0] - y[0]); d.tries = T.map(f => ({ f, seen: seen(N, m & ~mask(f)) })); if (!only(d, m) || other(d, m, 'follow')) return null;
    const keep = d.tries; for (let k = 0; k < rows; k++) { d.tries = keep.filter((_, j) => j !== k); if (only(d, m)) { d.tries = keep; return null; } } d.tries = keep;      // a row that isn't needed
    if (T.some(f => TR.same(f, [a, b])) && r.chance(0.7)) return null; if (size(mask(T.flat())) === 2 && r.chance(0.6)) return null;      // the rows shouldn't name just the answer
    const flat = keep.find(t => TR.same(t.seen, d.seen) && t.f.some(i => i === a || i === b)); if (!flat) return null;      // a broken part was changed and nothing happened
    const x = flat.f.includes(a) ? a : b, y = x === a ? b : a, clear = mask(keep.filter(t => TR.same(t.seen, d.seen)).flatMap(t => t.f)), first = range(n).filter(i => D(1 << i) === D(m)), naive = first.filter(i => !(clear >> i & 1)), door = (naive.length ? naive : first).find(i => P.refuted({ data: Object.assign({}, d, { why: '' }), answer: ids(m) }, ['p' + i])); if (door === undefined) return null;
    return done(Object.assign(d, { rule: TAPES }), m, ['p' + door], `${flat.f.length > 1 ? `New parts at ${nums(mask(flat.f))}` : `A new ${x + 1}`} didn’t help, because ${y + 1} was broken as well. It takes ${nums(m)}.`, 0.3 + 0.05 * n + 0.08 * rows, { ask: 'What was broken at first? Tap as few parts as you can.' });
  }
  /* ---------- the fault that travels ---------- */
  function swaps(r, lv) {
    const g = twins(r), d = put(r, r.pick(['house', 'garden', 'news']), g), N = net(d), n = N.P.length, row = {}; N.P.forEach((q, i) => { (row[d.n[q][1]] = row[d.n[q][1]] || []).push(i); }); const pairs = Object.values(row).filter(l => l.length > 1).map(l => [l[0], l[l.length - 1]]);
    const k = lv > 6 ? 2 : 1, m = mask(r.sample(range(n), k)); d.seen = seen(N, m); if (stories(d, 3).length < 2) return null; if (k > 1 && !(N.dark(1 << bits(m)[0]) & N.dark(1 << bits(m)[1])) && r.chance(0.6)) return null;
    d.tries = r.sample(pairs, Math.min(pairs.length, k + r.int(2))).sort((a, b) => a[0] - b[0]).map(x => ({ x, seen: seen(N, P.after({ x }, m)) })); if (!only(d, m)) return null;
    const keep = d.tries; if (keep.length > 1) for (let j = 0; j < keep.length; j++) { d.tries = keep.filter((_, i) => i !== j); if (only(d, m)) { d.tries = keep; return null; } } d.tries = keep; if (keep.length > 1 && other(d, m, 'follow')) return null;
    const firsts = stories(Object.assign({}, d, { tries: [] }), 3), door = r.shuffle(firsts.filter(x => x !== m)).map(ids)[0]; if (!door) return null;
    const moved = keep.find(t => !TR.same(t.seen, d.seen) && t.x.some(i => m >> i & 1)), who = moved && moved.x.find(i => m >> i & 1), off = d.set === 'garden' ? 'dry spot' : d.set === 'news' ? 'silence' : 'dark'; let why;
    if (k === 1 && moved) why = `When ${moved.x[0] + 1} and ${moved.x[1] + 1} changed places, the ${off} changed sides too. ${who + 1} took it along.`;
    else if (k === 1) why = `${keep.map(t => `${t.x[0] + 1} and ${t.x[1] + 1}`).join(', then ')} changed places, and nothing changed. That leaves ${nums(m)}.`;
    else {      // one that moved and took the dark along, and what stays dark all the same
      let x = null; for (const t of keep) { const w = t.x.filter(i => m >> i & 1); if (w.length !== 1) continue; const now = N.dark(P.after(t, m)), was = N.dark(m), rest = now & was & ~N.dark(P.after(t, 1 << w[0])), came = now & ~was; if (came && rest) { x = [t, w[0], came, rest]; break; } } if (!x) return null; const [t, w, came, rest] = x;
      const late = nums(m & ~(1 << w)), lead = `With ${t.x[0] + 1} and ${t.x[1] + 1} swapped ${letters(came)}`; why = d.set === 'news' ? `${lead} lost the news, so ${w + 1} slept. Still without it: ${letters(rest)}, so ${late} too.` : `${lead} ${d.set === 'garden' ? 'dried out' : 'went dark'}, so ${w + 1} broke. Still ${V[d.set][2]}: ${letters(rest)}, so ${late} too.`;
    }
    return done(Object.assign(d, { rule: SWAP }), m, door, why, 0.35 + 0.15 * (k - 1) + 0.1 * keep.length, { ask: d.set === 'news' ? 'Who is asleep? Tap as few people as you can.' : 'What is broken? Tap as few parts as you can.' });
  }
  /* ---------- light from both sides ---------- */
  function round(r, lv, rung) {
    const g = ring(r, rung ? { p: lv < 10 ? [5, 8] : [6, 9], w: [4, 7], rung: lv > 10 ? r.pick([1, 1, 2]) : 1 } : { p: lv < 8 ? [4, 6] : [5, 7], w: [4, 7] }); if (!g) return null;
    const d = put(r, 'village', g), N = net(d), n = N.P.length, l = [], most = rung && lv > 9 ? 3 : 2;
    for (const k of [2, 3]) if (k <= most) for (const m of P.sets(n, k)) { const x = N.dark(m), one = bits(m).filter(i => N.dark(1 << i)).length; if (x && x !== all(N) && one <= k - 2 && !l.some(q => q[1] === x)) l.push([m, x]); }      // the first cause of a picture is a smallest one
    if (l.length < 4) return null; const [m, x] = r.pick(l), k = size(m); d.seen = seen(N, m); if (!only(d, m) || other(d, m, 'down')) return null;
    const b = bits(m), near = b.slice().sort((p, q) => d.n[N.P[p]][1] - d.n[N.P[q]][1])[0], why = k > 2 ? `With one of ${nums(m)} still working, light would come round to a dark house.` : `One break is not enough, light comes round from the other side. It takes ${nums(m)}.`;
    return done(d, m, ['p' + near], why, 0.1 + 0.07 * n + 0.15 * (k - 2) + (rung ? 0.1 : 0));
  }
  /* ---------- which curtain? ---------- */
  /** The curtains somebody opens who only looks where they hang, one per habit: the first · the last · right before the first dark window · right after the last one (none there: no such habit) · nearest to a dark one · farthest from them ·
      nearest of those that hang on another part than the dark ones · nearest to the source · farthest from it · in the row of a dark one, before it · the first in the row of a dark one · the middle one. */
  const habits = P.habits = (d, hide) => {
    const N = net(d), at = i => d.n[N.W[i]], sq = (a, b) => { const x = (a[0] - b[0]) * d.size[0], y = (a[1] - b[1]) * d.size[1]; return x * x + y * y; }, dark = d.seen.map((x, i) => x ? -1 : i).filter(i => i >= 0), pick = (l, f) => l.slice().sort((a, b) => f(a) - f(b) || a - b)[0], src = d.n[N.S[0]], own = i => N.near[N.W[i]][0][0];
    const far = i => Math.min(...dark.map(j => sq(at(i), at(j)))), end = i => sq(at(i), src), h = hide.slice().sort((a, b) => a - b), before = h.filter(i => i < dark[0]), after = h.filter(i => i > dark[dark.length - 1]), other = h.filter(i => !dark.some(j => own(j) === own(i))), row = h.filter(i => dark.some(j => at(i)[1] === at(j)[1])), left = row.filter(i => dark.some(j => at(i)[1] === at(j)[1] && at(i)[0] < at(j)[0]));
    return [h[0], h[h.length - 1], before.length ? before[before.length - 1] : -1, after.length ? after[0] : -1, pick(h, far), pick(h, i => -far(i)), pick(other.length ? other : h, far), pick(h, end), pick(h, i => -end(i)), d.shape === 'floors' && left.length ? pick(left, far) : -1, row.length ? pick(row, i => Math.abs(at(i)[0] - src[0])) : -1, h[h.length >> 1]];
  };
  function curtain(r, lv, how, wrong, place, drawn) {      // place: 0 to 1, where among the drawn curtains the telling one hangs, drawn: how many are drawn: both are settled before a map is tried, so that every place comes equally often
    const k = how === 'one' ? 1 : 2; let d;
    if (how === 'ring') { const g = ring(r, { p: [5, 8], w: [6, 8], rung: r.chance(0.4) ? 1 : 0 }); if (!g) return null; d = put(r, 'village', g); }
    else d = r.chance(0.35) ? map(r, { w: [6, 6], p: [6, 9], deep: 3, own: 0.5, top: 0.5 }, 'tree', r.pick(['house', 'news'])) : map(r, { f: [4, 5], p: [6, 9], w: [6, 8], skip: 0.15, long: k > 1 || r.chance(0.5) }, 'floors', r.pick(['house', 'news']));
    if (!d) return null; const N = net(d), n = N.P.length, w = N.W.length;
    return many(r, 30, () => {
      const m = mask(r.sample(range(n), k)), x = N.dark(m); d.ask = 'look'; if (!x || x === all(N)) return null; const real = seen(N, m), hide = r.sample(range(w), drawn);
      d.seen = real.map((q, i) => hide.includes(i) ? 2 : q); if (!d.seen.includes(0) || !d.seen.includes(1)) return null;
      const l = stories(d, k); if (l.length !== 2 || size(l[0]) !== k) return null; const diff = (N.dark(l[0]) ^ N.dark(l[1])) & mask(hide); if (size(diff) !== 1) return null;
      const good = bits(diff)[0]; if (hide.filter(i => i < good).length !== Math.floor(place * hide.length)) return null; const H = habits(d, hide); if (wrong.some(k => H[k] === good) || (how === 'ring' && other(d, diff, 'down'))) return null;
      const same = hide.filter(i => i !== good), both = same.filter(i => N.dark(l[0]) >> i & 1), door = r.pick(both.length && r.chance(0.75) ? both : same); d.real = r.int(2);
      const people = d.set === 'news', o = { ask: people ? k > 1 ? 'Two people slept, and two pairs would fit. Whom do you ask to know which?' : 'One person slept, and two would fit. Whom do you ask to know which?' : k > 1 ? 'Two parts broke, and two pairs would fit. Which curtain do you open?' : 'One part broke, and two would fit. Which curtain do you open to know?' };
      d.rule = people ? 'You may ask one person. Whoever slept passed nothing on.' : how === 'ring' ? 'You may open one curtain. Light can come from either side.' : 'You may open one curtain. Behind a broken part it is dark.';
      return done(d, ['w' + good], ['w' + door], `It was ${nums(l[0])} or ${nums(l[1])}. Only ${LET(good)} is different in the two stories.`, 0.25 + 0.05 * n + 0.1 * (k - 1), o);
    });
  }
  /* ---------- the Voice blames what is new (Something else did it) ---------- */
  function suspect(r, lv, turned, more) {
    const how = r.pick(['tree', 'floors']), d = map(r, (how === 'tree' ? TREE : FLOOR)[lv < 5 ? 3 : 4], how, r.pick(['house', 'garden'])); if (!d) return null;
    const N = net(d), D = i => N.dark(1 << i), n = N.P.length, pair = !turned && lv > 3 && more, c = range(n).filter(i => size(D(i)) > 1 && size(all(N) & ~D(i)) > 0); if (!c.length) return null; const p = r.pick(c), x = D(p);
    let m = 1 << p; if (pair) { const o = range(n).filter(i => !(D(i) & x) && size(D(i) | x) < N.W.length); if (!o.length) return null; m |= 1 << r.pick(o); }
    d.seen = seen(N, m); if (!only(d, m) || (pair && before(N, N.dark(m)) === undefined)) return null;
    const low = range(n).filter(i => i !== p && !(D(i) & ~x)).sort((a, b) => size(D(b)) - size(D(a))), high = range(n).filter(i => i !== p && (D(i) & x) === x); if (turned ? !high.length : !low.length) return null;
    const star = turned ? p : low[0], door = ['p' + (turned ? high[0] : star)], miss = bits(x & ~D(star))[0]; if (!turned && miss === undefined) return null; d.star = star; d.right = turned;
    d.voice = r.pick([`“${star + 1} is new since this morning. So it was ${star + 1}.”`, `“They put in a new ${star + 1} today. There you have it.”`, `“It all worked until the new ${star + 1} came. Case closed.”`]);
    return done(d, m, door, turned ? `Every ${V[d.set][0]} is behind ${p + 1}, and no ${V[d.set][1]} is. This time the new part did it.` : pair ? `${who(d, miss)} is ${V[d.set][2]} too, and it isn’t behind ${star + 1}. It takes ${nums(m)}. The new ${star + 1} may well be fine.` : `${who(d, miss)} is ${V[d.set][2]} too, and it isn’t behind ${star + 1}. ${p + 1} stands before them all.`, 0.2 + 0.07 * n + (pair ? 0.1 : 0), { law: { without: door, turned } });
  }
  /* ---------- who did not call (Silence is an answer too) ---------- */
  function calls(r, lv, turned) {
    const d = map(r, turned ? { w: [5, 6], p: lv < 5 ? [5, 7] : [6, 9], deep: 3, own: 0.35, top: 0.6 } : TREE[lv < 5 ? 3 : 4], 'tree', 'house'); if (!d) return null;
    const N = net(d), D = i => N.dark(1 << i), n = N.P.length, w = N.W.length; d.seen = Array(w).fill(2); let m, door, why, none;
    const own = i => N.near[N.W[i]][0][0];      // what the window hangs on directly
    if (turned) {
      const c = range(n).filter(p => { const k = bits(D(p)).filter(i => own(i) === N.P[p]); return k.length > 1 && range(n).some(q => q !== p && !(D(q) & ~D(p))) && size(all(N) & ~D(p)) > 0; }); if (!c.length) return null;
      const p = r.pick(c), direct = r.shuffle(bits(D(p)).filter(i => own(i) === N.P[p])), q = range(n).filter(i => i !== p && !(D(i) & ~D(p))).sort((a, b) => size(D(b)) - size(D(a)))[0]; none = direct[0]; m = 1 << p; door = ['p' + q];
      why = `Window ${LET(none)} has no phone, so its silence says nothing. ${p + 1} stands before everyone who called.`;
    } else {
      const c = []; for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) if (!(D(a) & D(b)) && size(D(a) | D(b)) > 2) c.push(1 << a | 1 << b); if (!c.length) return null; m = r.pick(c); const x = N.dark(m), q = before(N, x); if (q === undefined) return null;
      const quiet = bits(D(q) & ~x), out = range(w).filter(i => !(D(q) >> i & 1)); if (!quiet.length) return null; none = out.length ? r.pick(out) : quiet.length > 1 ? r.pick(quiet) : -1; if (none < 0) return null; const say = quiet.find(i => i !== none); door = ['p' + q];
      why = `From ${LET(say)} nobody called, so it has light and ${q + 1} works. Then it takes ${nums(m)}.`;
    }
    const x = N.dark(m); d.phone = range(w).map(i => i === none ? 2 : x >> i & 1 ? 1 : 0); if (d.phone.filter(q => q === 1).length < 2 || !only(d, m)) return null;
    d.rule = `Calls came from ${list(bits(x).filter(i => i !== none).map(LET))}. Window ${LET(none)} has no phone.`;
    return done(d, m, door, why, 0.25 + 0.07 * n, { ask: 'Whoever sits in the dark calls you. What broke? As few parts as you can.', law: { without: door, turned } });
  }

  /* ---------- held back for the draw: four nets that no other idea uses. They grow in three stages, one for each band of the sealed puzzles: levels 3 and 4 · 5 to 7 · 8 and 9 ---------- */
  const stage = lv => lv < 5 ? 1 : lv < 8 ? 2 : 3;
  /** What somebody taps who counts only what is missing: the part that explains most of it, then the next. */
  const count = (N, x) => { let m = 0, left = x; while (left && size(m) < 4) { const i = N.P.map((_, q) => q).sort((a, b) => size(N.dark(1 << b) & left) - size(N.dark(1 << a) & left))[0]; if (!(N.dark(1 << i) & left)) break; m |= 1 << i; left &= ~N.dark(1 << i); } return m; };
  /** Every picture this net can show that has one smallest cause of lo to hi parts, in a random order: [picture, cause]. left: how many parts at least are still possible when those are crossed out that would have done something nobody sees. */
  function pictures(r, N, lo, hi, left) {
    const n = N.P.length, first = new Map(); for (let k = 1; k <= hi; k++) for (const m of P.sets(n, k)) { const x = N.dark(m), q = first.get(x); if (!q) first.set(x, [k, m, 1]); else if (q[0] === k) q[2]++; }
    const free = x => N.P.filter((_, i) => N.dark(1 << i) && !(N.dark(1 << i) & ~x)).length; return r.shuffle([...first].filter(([x, [k, , c]]) => x && x !== all(N) && c === 1 && k >= lo && free(x) >= left)).map(([x, [, m]]) => [x, m, free(x)]);
  }
  /** A kitchen: everything needs all that comes down into it. Two rows of parts and four dishes, one fault · three rows and five dishes, one fault · three or four rows and six dishes, two or three faults. */
  const KITCHEN = [null, { rows: [[2, 3], [3, 3], [2, 4]], w: 4, k: [1, 1], left: 2 }, { rows: [[2, 3, 3], [3, 3, 3], [2, 3, 4], [1, 3, 4]], w: 5, k: [1, 1], left: 3 }, { rows: [[2, 2, 5], [1, 3, 5], [2, 3, 4], [1, 2, 2, 4], [3, 2, 4]], w: 6, k: [2, 3], left: 4 }];
  function kitchen(r, lv) {
    const K = KITCHEN[stage(lv)], rows = r.pick(K.rows), cols = K.w, p = [], e = [], line = rows.concat(K.w).map((n, y) => range(n).map(i => { p.push([(i + 0.5) * cols / n - 0.5, y + 1, y < rows.length ? 'p' : 'w']); return p.length - 1; }));
    for (let k = 1; k < line.length; k++) {      // lines that never cross: walk both rows from left to right
      const A = line[k - 1], B = line[k]; let i = 0, j = 0; e.push([A[0], B[0]]); while (i < A.length - 1 || j < B.length - 1) { const a = i < A.length - 1, b = j < B.length - 1, q = r(); if (a && b && q < 0.3) { i++; j++; } else if (a && (!b || q < 0.65)) i++; else j++; e.push([A[i], B[j]]); }
    }
    const d = put(r, 'kitchen', { p, e, cols, rows: line.length, top: 0.2, shape: 'layers', byRow: false }, { net: 'all' }), N = net(d), n = N.P.length;
    for (const [x, m, free] of pictures(r, N, K.k[0], K.k[1], K.left).slice(0, 8)) {
      const touch = q => N.near[N.W[q]].some(([z]) => m >> N.P.indexOf(z) & 1); if (size(x) < 2 || bits(x).every(touch) && r.chance(0.7) || count(N, x) === m && r.chance(0.85)) continue;      // mostly not right above every missing dish, and mostly whoever counts only those goes wrong
      d.seen = seen(N, m); if (!only(d, m) || other(d, m, 'some')) continue; const k = size(m), cover = range(n).filter(i => N.dark(1 << i) & x && !(m >> i & 1)).sort((a, b) => size(N.dark(1 << b) & x) - size(N.dark(1 << a) & x)), door = cover.find(i => P.trace(d, 1 << i).bad); if (door === undefined) continue;
      return done(d, m, ['p' + door], k > 1 ? `No single part is needed for every missing dish and for no served one. It takes ${nums(m)}.` : `Every missing dish needs ${nums(m)}, and no served one does.`, 0.5 + (d.e.length + free - [0, 13, 18.5, 21.5][stage(lv)]) * 0.07 + 0.1 * (k - K.k[0]));
    }
    return null;
  }
  /** Streets: water pipes from the top, cables from the left, phone lines either way. A hole cuts everything at that place. Two lines of one kind never share a place: one couldn't see which goes on where.
      Four or five lines and one hole · five lines and two holes · six lines of three kinds, up to three of them through one place, and two or three holes. Each line: [from the top 1 | from the left 0, 0 water · 1 light · 2 phone]. */
  const PATHS = range(27).map(i => [i % 3, Math.floor(i / 3) % 3, Math.floor(i / 9)]).filter(([a, b, c]) => Math.abs(a - b) < 2 && Math.abs(b - c) < 2), DOWN = t => [1, t], ACROSS = t => [0, t];
  const STREET = [null, { lines: [[DOWN(0), DOWN(0), ACROSS(1), ACROSS(1)], [DOWN(0), DOWN(0), DOWN(0), ACROSS(1), ACROSS(1)], [DOWN(0), DOWN(0), ACROSS(1), ACROSS(1), ACROSS(1)]], k: [1, 1], left: 2 }, { lines: [[DOWN(0), DOWN(0), DOWN(0), ACROSS(1), ACROSS(1)], [DOWN(0), DOWN(0), ACROSS(1), ACROSS(1), ACROSS(1)]], k: [2, 2], left: 2 },
    { lines: [[DOWN(0), DOWN(0), DOWN(2), ACROSS(1), ACROSS(1), ACROSS(2)], [DOWN(0), DOWN(0), DOWN(2), ACROSS(1), ACROSS(1), ACROSS(1)], [DOWN(0), DOWN(0), DOWN(0), ACROSS(1), ACROSS(1), ACROSS(2)]], k: [2, 3], left: 4 }];
  function streets(r, lv) {
    const K = STREET[stage(lv)], plan = r.shuffle(r.pick(K.lines)), cells = ([down], l) => l.map((v, k) => down ? [v + 1, k + 1] : [k + 1, v + 1]), key = (a, b) => [a.join('.'), b.join('.')].sort().join('-'), way = ([down], l) => { const c = cells([down], l); return [down ? [l[0] + 1, 0] : [0, l[0] + 1], ...c, down ? [l[2] + 1, 4] : [4, l[2] + 1]]; };
    /* one line after the other; where none fits any more, the last one is laid anew */
    const used = new Set(), mine = new Set(), laid = []; let left = 400;
    const cross = (a, b) => a[0] !== b[0] && a[1] !== b[1] && used.has(key([a[0], b[1]], [b[0], a[1]])), lay = q => {
      if (q === plan.length) return true; const [down, t] = plan[q];
      for (const l of r.shuffle(PATHS)) {
        if (left-- < 0) return false; const w = way(plan[q], l), marks = ['s' + w[0], 'z' + w[4], ...w.slice(1, 4).map(c => t + ':' + c)], steps = w.slice(1).map((b, i) => [w[i], b]); if (marks.some(x => mine.has(x)) || steps.some(([a, b]) => used.has(key(a, b)) || cross(a, b))) continue;      // two lines may only meet at a place
        marks.forEach(x => mine.add(x)); steps.forEach(x => used.add(key(...x))); laid.push([w, t]); if (lay(q + 1)) return true; laid.pop(); marks.forEach(x => mine.delete(x)); steps.forEach(x => used.delete(key(...x)));
      }
      return false;
    };
    if (!lay(0)) return null; const p = [], e = [], node = {}, side = laid.map(x => x[1]), place = c => { const k = c.join('.'); if (node[k] === undefined) { p.push([c[0], c[1], 'p']); node[k] = p.length - 1; } return node[k]; };
    laid.forEach(([w], t) => { p.push([w[0][0], w[0][1], 's', t]); const A = p.length - 1; p.push([w[4][0], w[4][1], 'w', t]); const Z = p.length - 1, l = [A, ...w.slice(1, 4).map(place), Z]; for (let k = 1; k < 5; k++) e.push([l[k - 1], l[k], t]); });
    const d = put(r, 'street', { p, e, cols: 5, rows: 4, top: 1, shape: 'streets' }, { net: 'two', side }), N = net(d), n = N.P.length; if (n < 7) return null;
    for (const [x, m, free] of pictures(r, N, K.k[0], K.k[1], K.left).slice(0, 8)) {
      const k = size(m); if (size(x) < 2 || count(N, x) === m && r.chance(0.8)) continue; d.seen = seen(N, m); if (!only(d, m)) continue;      // mostly another place lies on as many of the cut lines
      const door = range(n).filter(i => !(m >> i & 1) && N.dark(1 << i) & x && N.dark(1 << i) & ~x).sort((a, b) => size(N.dark(1 << b) & x) - size(N.dark(1 << a) & x))[0]; if (door === undefined) continue;
      return done(d, m, ['p' + door], k > 1 ? `No single place lies on every line that is cut and on no other. It takes ${nums(m)}.` : `Every line that is cut runs through ${nums(m)}, and no other line does.`, 0.5 + (d.e.length + TR.sum(range(n).map(i => N.dark(1 << i) & ~x ? 0 : size(N.dark(1 << i)))) - [0, 21.5, 23.5, 32.5][stage(lv)]) * 0.07);
    }
    return null;
  }
  /** Friends: the news walks one line further each day. Who had it first? One day, one who began · two days, one who began · two days, two who began. */
  const FRIENDS = [null, { n: [7, 8], rows: 3, days: 1, left: 2, out: 2 }, { n: [8, 9], rows: 4, days: 2, left: 3, out: 1 }, { n: [9, 9], rows: 4, days: 2, two: 2, left: 3, out: 1 }];
  function friends(r, lv) {
    const g = stage(lv), K = FRIENDS[g], cols = 3, rows = K.rows, cells = r.shuffle(range(cols * rows)).slice(0, r.range(...K.n)).sort((a, b) => a - b), at = new Map(cells.map((c, i) => [c, i])), p = cells.map(c => [c % cols + (r() - 0.5) * 0.3, Math.floor(c / cols) + 1 + (r() - 0.5) * 0.22, 'p']), e = [], has = (x, y) => x >= 0 && x < cols && y < rows && at.has(y * cols + x) ? at.get(y * cols + x) : -1;
    const add = (a, b, q) => { if (a >= 0 && b >= 0 && r.chance(q)) e.push([a, b]); };
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) { const a = has(x, y); add(a, has(x + 1, y), 0.7); add(a, has(x, y + 1), 0.7); if (r.chance(0.5)) add(a, has(x + 1, y + 1), 0.35); else add(has(x + 1, y), has(x, y + 1), 0.35); }
    const d = put(r, 'town', { p, e, cols, rows, top: 0, shape: 'friends' }, Object.assign({ net: 'days', days: K.days, ask: 'start' }, K.two ? { two: K.two } : {})), N = net(d), n = N.P.length, deg = N.P.map(q => N.near[q].length); if (deg.some(q => !q) || size(N.knows(0, n)) < n) return null;
    /* every picture that only one person (only two) can have brought about, and in which some others look possible, too */
    const by = new Map(); for (const m of P.sets(n, K.two || 1)) { const x = N.know(m, K.days); by.set(x, by.has(x) ? 0 : m); } const free = x => range(n).filter(i => !(N.knows(i, K.days) & ~x)).length;
    for (const [x, m] of r.shuffle([...by])) {
      if (!m || size(x) < 4 || size(x) > n - K.out || free(x) < K.left) continue; d.seen = range(n).map(q => x >> q & 1); if (other(d, m, 1) || other(d, m, -1)) continue;
      const inside = range(n).filter(q => !(m >> q & 1) && x >> q & 1).sort((a, b) => deg[b] - deg[a]), top = Math.min(...bits(m).map(i => deg[i])); if (inside.length < 2 || top >= deg[inside[0]] && r.chance(0.7)) continue;      // mostly somebody else has more friends
      const door = K.two ? [inside[0], inside.find(i => i !== inside[0] && N.know(1 << i | 1 << inside[0], K.days) !== x)] : [inside[0]]; if (door[1] === undefined && K.two) continue; const far = K.days === 1 ? 'one line' : 'two lines';
      return done(d, m, door.map(i => 'p' + i).sort(), K.two ? `Everyone who knows is at most ${far} away from ${nums(m).replace(' and ', ' or ')}, and everyone else is further from both.` : `From ${nums(m)} everyone who knows is at most ${far} away, and everyone else is further.`, 0.5 + (e.length + free(x) - [0, 11.5, 13, 12.5][g]) * 0.07,
        { ask: K.two ? 'Two people had the news first. After two days these know it. Which two began?' : K.days === 1 ? 'After one day these people know the news. Who had it first?' : 'After two days these people know the news. Who had it first?' });
    }
    return null;
  }
  /** The radio says sun, and everybody hands on what they heard; whoever mishears hands on the opposite. So a second one further down turns it back. Two or three of them among five or six people · two to four among seven or eight, further down · three to five among nine. */
  const RADIO = [null, { w: [4, 6], p: [5, 6], deep: 3, own: 0.5, top: 0.55, k: [2, 3] }, { w: [5, 6], p: [7, 8], deep: 4, own: 0.6, top: 0.6, k: [2, 4] }, { w: [5, 6], p: [9, 9], deep: 4, own: 0.75, top: 0.7, k: [3, 5] }];
  function turned(r, lv) {
    const g = stage(lv), K = RADIO[g], t = tree(r, K); if (!t) return null; const d = put(r, 'radio', t, { net: 'flip' }), N = net(d), n = N.P.length, up = N.P.map(q => { const e = d.e.find(x => x[1] === q); return N.P.indexOf(e[0]); }), above = i => { const l = []; for (let a = up[i]; a >= 0; a = up[a]) l.push(a); return l; };
    for (const [x, m] of pictures(r, N, K.k[0], K.k[1], 0).slice(0, 10)) {
      /* one of them turns back what another one turned: u is the first on this way, v the next */
      const back = bits(m).map(v => [above(v).filter(a => m >> a & 1), v]).filter(q => q[0].length === 1); if (!back.length) continue; const [[u], v] = r.pick(back), door = ['p' + u]; d.seen = seen(N, m); if (!P.trace(d, 1 << u).bad) continue;
      const own = mask(bits(x).map(w => N.P.indexOf(N.near[N.W[w]][0][0]))); if (own === m) continue;      // not simply everybody right above somebody who heard rain
      return done(d, m, door, `${u + 1} turned sun into rain, and further down ${v + 1} turned it back into sun. It takes ${nums(m)}.`, 0.5 + (d.e.length - [0, 10.5, 13, 14][g]) * 0.1 + 0.05 * (back.length - 1.5));
    }
    return null;
  }

  /** Tree maps for the two ideas below, one for each stage. */
  const GROWN = [null, { w: [4, 5], p: [5, 6], deep: 3, own: 0.5, top: 0.4 }, { w: [5, 6], p: [7, 8], deep: 3, own: 0.65, top: 0.5 }, { w: [6, 6], p: [9, 9], deep: 4, own: 0.75, top: 0.6 }];
  /** All windows behind a part, by the map alone. */
  const under = d => { const N = net(Object.assign({}, d, { off: undefined, candle: undefined })); return i => N.dark(1 << i); };
  /** The fewest parts that stand before every dark window and before no lit one: what is practised everywhere else in this place. */
  const cover = (d, N) => { const D = under(d), x = mask(range(N.W.length).filter(i => !d.seen[i])), may = range(N.P.length).filter(i => D(i) && !(D(i) & ~x)); let m = 0, left = x; while (left) { const i = may.slice().sort((a, b) => size(D(b) & left) - size(D(a) & left))[0]; if (i === undefined || !(D(i) & left)) return 0; m |= 1 << i; left &= ~D(i); } return m; };
  /** One lit window has no power, only a candle: one witness is not to be trusted. Four or five windows · five or six · six, and the breaks lie deeper; one or two of them, then two or three. */
  function candle(r, lv) {
    const g = stage(lv), t = tree(r, GROWN[g]); if (!t) return null; const d = put(r, 'night', t, { candle: true }), N = net(d), n = N.P.length, full = all(N), first = new Map(), most = g < 3 ? 2 : 3, want = r.chance(0.5) ? 1 : 2;
    for (let k = 1; k <= 3; k++) for (const m of P.sets(n, k)) for (const w of bits(N.dark(m))) { const x = N.dark(m) & ~(1 << w), q = first.get(x); if (!q) first.set(x, [k, m, 1]); else if (q[0] === k) q[2]++; }
    for (const [x, [k, m, c]] of r.shuffle([...first])) {
      if (c > 1 || k > most || k < (g > 2 ? 2 : 1) || g < 3 && k !== want || size(x) < 2 || size(full & ~x) < (g > 1 ? 3 : 2)) continue; d.seen = range(N.W.length).map(i => x >> i & 1 ? 0 : 1); if (!only(d, m)) continue;
      const w = P.candles(d, m)[0], c0 = cover(d, N), door = c0 && size(c0) < 5 && P.trace(d, c0).bad ? c0 : 1 << range(n).filter(i => !(m >> i & 1) && under(d)(i) & x).sort((a, b) => size(under(d)(b) & x) - size(under(d)(a) & x))[0]; if (!P.trace(d, door).bad) continue;
      const why = `Every window behind ${nums(m).replace(' and ', ' or ')} is dark but ${LET(w)}. So the candle is in ${LET(w)}.`;      // true of all of them: which parts broke is what fits when that one light is left out
      return done(d, m, ids(door), why, 0.5 + (d.e.length + size(full & ~x) - [0, 13.5, 17, 18.5][g]) * 0.07 + 0.08 * (k - (g < 3 ? 1.5 : 2.3)));
    }
    return null;
  }
  /** Every part is a switch, and some do the opposite of what they show: so what counts is not where it is dark, but where it is not as it should be. One or two of them among five or six · among seven or eight · two or three among nine. */
  function stuck(r, lv) {
    const g = stage(lv), t = tree(r, GROWN[g]); if (!t) return null; const n = t.p.filter(q => q[2] === 'p').length, d = put(r, 'levers', t, { off: r.sample(range(n), [0, 2, 3, 3][g]).sort((a, b) => a - b) }), N = net(d), D = under(d), W = N.W.length, full = all(N), first = new Map(), want = r.chance(0.5) ? 1 : 2, light = r.chance(0.85);
    for (let k = 1; k <= 3; k++) for (const m of P.sets(n, k)) { const x = N.dark(m), q = first.get(x); if (!q) first.set(x, [k, m, 1]); else if (q[0] === k) q[2]++; }
    const should = N.dark(0);
    for (const [x, [k, m, c]] of r.shuffle([...first])) {
      if (c > 1 || k > (g < 3 ? 2 : 3) || k < (g > 2 ? 2 : 1) || g < 3 && k !== want || !x || x === full || x === should || light !== !!(should & ~x)) continue;      // light where there should be none: a rule about dark windows alone doesn't find that
      const loose = bits(m).filter(i => d.off.includes(i)); d.seen = range(W).map(i => x >> i & 1 ? 0 : 1); if (!only(d, m) || size(x) < 2) continue;
      const c0 = cover(d, N), other = range(n).filter(i => !(m >> i & 1) && D(i) & x).sort((a, b) => size(D(b) & x) - size(D(a) & x))[0], door = c0 && c0 !== m && P.trace(d, c0).bad ? c0 : other === undefined ? 0 : 1 << other; if (!door || !P.trace(d, door).bad) continue;
      const i = bits(should & ~x)[0], j = bits(x & ~should)[0], one = loose.length ? `Window ${LET(i === undefined ? 0 : i)} is lit, though it stands behind a switch that is off.` : `Window ${LET(j === undefined ? 0 : j)} should be lit, and it is dark.`;
      if (loose.length ? i === undefined : j === undefined) continue; const lone = loose.length ? d.off.filter(q => D(q) >> i & 1).length : 1; if (loose.length && lone > 1) continue;
      return done(d, m, ids(door), `${one} ${k > 1 ? `It takes ${nums(m)}.` : `Only ${nums(m)} explains it all.`}`, 0.5 + (d.e.length + W - [0, 15.5, 18.5, 19.5][g]) * 0.07 + 0.08 * (k - (g < 3 ? 1.5 : 2.3)));
    }
    return null;
  }

  /** All smallest sets of parts that stand before every one of these windows and before no other. D: the windows below each part. */
  const covers = (D, x) => { const may = range(D.length).filter(i => D[i] && !(D[i] & ~x)); for (let k = 1; k < 5; k++) { const l = P.sets(D.length, k).filter(m => bits(m).every(i => may.includes(i)) && bits(m).reduce((q, i) => q | D[i], 0) === x); if (l.length) return l; } return []; };
  /** The windows below each part, by the map alone. */
  const below = d => { const N = net(d), kids = {}; for (const [a, b] of d.e) (kids[a] = kids[a] || []).push(b); const go = i => { const w = N.W.indexOf(i); return w < 0 ? (kids[i] || []).reduce((m, q) => m | go(q), 0) : 1 << w; }; return N.P.map(go); };
  /** Who still hears the same song is still joined: so nothing between those two broke, and between two others something did. Nobody sits in the dark, and there is no source.
      Four or five windows and two or three songs · five or six windows, three songs or more · six, and two or three breaks. Whoever takes the biggest group for lit and the others for dark, as everywhere else in this place, finds something else, or can't decide. */
  function songs(r, lv) {
    const g = stage(lv), t = tree(r, Object.assign({}, GROWN[g], { line: 0.45, top: 0.3 })); if (!t) return null;
    if (t.e.filter(e => !e[0]).length > 1) t.p[0][2] = 'j'; else { t.p.shift(); t.e = t.e.filter(e => e[0]).map(([a, b]) => [a - 1, b - 1]); t.top = 0.3; }      // the line begins at a joint, or at the first part
    const d = put(r, 'songs', t), N = net(d), W = N.W.length, n = N.P.length, D = below(d), first = new Map(), want = r.chance(0.5) ? 0 : 1; d.seen = Array(W).fill(1);
    for (let k = 1; k <= 3; k++) for (const m of P.sets(n, k)) { const key = N.isles(m).join(), q = first.get(key); if (!q) first.set(key, [k, m, 1]); else if (q[0] === k) q[2]++; }
    for (const [key, [k, m, c]] of r.shuffle([...first])) {
      const l = key.split(',').map(Number), kinds = Math.max(...l) + 1, by = range(kinds).map(q => l.filter(x => x === q).length), top = Math.max(...by); if (c > 1 || k !== (g > 2 ? 2 : 1) + want || kinds < (g > 1 ? 3 : 2) || kinds > g + 3 || top < 2) continue;
      const big = by.indexOf(top), x = mask(range(W).filter(i => l[i] !== big)), C = covers(D, x); if (C.includes(m)) continue;      // what is practised must not do, not even as one of two
      const signs = r.sample(range(6), kinds); d.song = l.map(q => signs[q]); const door = C.concat(bits(m).map(i => m & ~(1 << i)), N.P.map((_, i) => 1 << i)).find(q => q && q !== m && P.trace(d, q).bad); if (!door) continue;
      const [, a, b, how] = /^Then (\w) and (\w) are (no longer|still) joined/.exec(P.trace(d, door).bad.say);
      return done(d, m, ids(door), how === 'no longer' ? `${a} and ${b} hear the same song, so nothing between them broke. It takes ${nums(m)}.` : `${a} and ${b} hear different songs, so something between them broke. It takes ${nums(m)}.`, 0.5 + (d.e.length + kinds - [0, 13, 17, 19][g]) * 0.07 + 0.08 * (k - (g < 3 ? 1.5 : 2.5)));
    }
    return null;
  }
  /** What one flower gets tells how many get any: the cups are the same for all that are reached. One or two flowers that somebody has seen, the others nobody has. Four or five flowers · five or six · six, with more parts on the way. */
  function cups(r, lv, dry) {
    const g = stage(lv), t = tree(r, GROWN[g]); if (!t) return null; const d = put(r, 'cups', t), N = net(d), W = N.W.length, n = N.P.length, D = N.P.map((_, i) => N.dark(1 << i)), want = r.chance(0.5) ? 1 : 2, wet = r.chance(g < 2 ? 0 : 0.5) ? 2 : 1;
    for (const m of r.shuffle(P.sets(n, want).slice())) {
      const x = N.dark(m), k = W - size(x); if (size(x) < 2 || k < 2 || want > 1 && bits(m).some(i => size(N.dark(m & ~(1 << i))) === size(x))) continue;
      const lit = r.sample(bits(all(N) & ~x), Math.min(wet, k - 1)), off = dry ? r.sample(bits(x), 1) : []; d.seen = range(W).map(i => lit.includes(i) ? 1 : off.includes(i) ? 0 : 2); const least = [1, 2, 3, 4, 5].map(f => f * W).find(q => q % k === 0), more = [1, 2, 3, 4, 5, 6].map(f => f * least).filter(q => q > 9 && q < 31 && q / k < 13); d.cups = r.pick(more); d.get = d.cups / k; if (!only(d, m)) continue;      // so many that everybody would get whole cups if nothing were blocked, too
      const may = range(n).filter(i => D[i] && !lit.some(w => D[i] >> w & 1) && off.every(w => D[i] >> w & 1) && 1 << i !== m); if (may.length < (dry ? 3 - want : g > 1 ? 3 : 2)) continue;      // so many single parts would do if nobody counted. With a dry flower only those above it can
      const door = 1 << may.sort((a, b) => dry ? size(D[a]) - size(D[b]) : size(D[b]) - size(D[a]))[0]; if (!P.trace(d, door).bad) continue;
      d.rule = `The tank gives ${d.cups} cups, the same to each flower that gets water. “?”: not seen yet.`; const word = ['no', 'one', 'two', 'three', 'four', 'five', 'six'];
      return done(d, m, ids(door), `At ${d.get} cups each, ${d.cups} cups are enough for ${word[k]}. The other ${word[W - k]} are behind ${nums(m)}.`, 0.5 + (d.e.length + may.length - [0, 13, 17, 18.5][g]) * 0.07 + 0.08 * (want - 1.5));
    }
    return null;
  }

  const I = (id, lv, say, draw, more) => P.ideas.push(Object.assign({ id, lv, say, draw }, more));
  const plain = f => (r, lv) => many(r, 12, () => f(r, lv)), look = how => (r, lv) => { const place = r(), n = r.chance(0.15) ? 5 : 4; return many(r, 8, () => { const wrong = [2, 3, 4, 5, 6, 7, 8, 9, 10].filter(k => r.chance(k === 2 || k === 6 || k === 9 ? 0.68 : 0.48)); return many(r, 60, () => curtain(r, lv, how, wrong, place, n)); }); }, both = (share, f) => (r, lv) => { const turned = r.chance(share); return many(r, 80, () => f(r, lv, turned)); };      // the place of the telling curtain and how many there are are drawn once, and which habits of place must be wrong only again if sixty maps didn't do; then maps are tried until they are: so none of them is right in much more than a third
  I('shared', [1, 3], 'The culprit stands before everything that is dark and before nothing that is lit.', plain((r, lv) => one(r, lv, 'tree')));
  I('floors', [1, 3], 'The first dark floor tells you where it broke, not the last one.', plain((r, lv) => one(r, lv, 'floors')));
  I('apart', [3, 6], 'A lit window between dark ones means that two things broke.', (r, lv) => { const turned = r.chance(0.28); return many(r, 60, () => two(r, lv, r.pick(['tree', 'tree', 'floors']), turned)); }, { law: { id: 'two' } });
  I('hidden', [3, 7], 'A second fault can hide behind the first one.', plain(hidden));
  I('travels', [4, 9], 'Swap two parts: if the fault moves along, you have it in your hand.', plain(swaps));
  I('single', [6, 10], 'A new part that didn’t help doesn’t clear the old one.', plain(single));
  I('ring', [6, 10], 'What is fed from two sides goes dark only after two breaks.', plain((r, lv) => round(r, lv, false)));
  I('web', [8, 12], 'Every way in must be cut, and a lit window tells which ones are not.', plain((r, lv) => round(r, lv, true)));
  I('curtain', [9, 11], 'Look where the two stories differ, not where it is dark in both.', look('one'));
  I('pairs', [10, 12], 'Two pairs fit. The look that settles it is where one pair leaves light.', look('two'));
  I('circle', [11, 12], 'With light from both sides the telling curtain can be far from the dark ones.', look('ring'));
  I('suspect', [3, 6], 'What is new is blamed first. Look at the dark window it can’t have reached.', (r, lv) => { const turned = r.chance(0.28), more = r.chance(lv < 5 ? 0.75 : 0.92); return many(r, 80, () => suspect(r, lv, turned, more)); }, { law: { id: 'other' } });
  I('calls', [3, 8], 'Who has a phone and does not call has light.', both(0.33, calls), { law: { id: 'silence' } });
  I('kitchen', [3, 9], 'Whatever came out clears everything it needed.', (r, lv) => many(r, 60, () => kitchen(r, lv)), { held: true, spare: true });      // spare: held back, but not used for the draw. Its thought is practised (shared, floors)
  I('hole', [3, 9], 'Look for the place where the cut lines meet.', (r, lv) => many(r, 60, () => streets(r, lv)), { held: true, spare: true });
  I('gossip', [3, 9], 'The first one is not the one with most friends, but the one from whom all are near enough.', (r, lv) => many(r, 60, () => friends(r, lv)), { held: true, spare: true });      // spare: that the news walks one line a day is practised in Keep it going with networks
  I('turned', [3, 9], 'Two who turn it round cancel out: right at the end doesn’t mean that all went right.', (r, lv) => many(r, 60, () => turned(r, lv)), { held: true, spare: true });      // spare: that two turns cancel out is practised on the Switchboard, by the truth-tellers and at the stairs

  I('candle', [3, 9], 'One of them can’t be trusted. Look for the cause that all the others agree on.', (r, lv) => many(r, 80, () => candle(r, lv)), { held: true });
  I('stuck', [3, 9], 'Don’t ask where it is dark. Ask where it isn’t as it should be.', (r, lv) => many(r, 80, () => stuck(r, lv)), { held: true });

  I('songs', [3, 9], 'Who hears the same song is still joined, so nothing between them broke.', (r, lv) => many(r, 80, () => songs(r, lv)), { held: true });
  I('cups', [3, 9], 'How much one of them gets tells how many get any.', (r, lv) => { const dry = r.chance(0.45); return many(r, 80, () => cups(r, lv, dry)); }, { held: true });

  /* ---------- fixed puzzles: how the screen works, and one before every idea that shows something new ---------- */
  const small = (set, g, m, more, o) => { const d = put(null, set, Object.assign({ top: 0.62, shape: 'tree', route: 'bus', byRow: false }, g), Object.assign({ rule: P.SET[set].rule }, more)), N = net(d); if (!d.seen.length) d.seen = seen(N, m); d.tries.forEach(t => { t.seen = seen(N, P.after(t, m)); }); return Object.assign({ ask: P.SET[set].ask, answer: ids(m), level: 1, d: 0.1, data: d }, o); };
  const say = (text, at) => ({ say: text, at });
  P.controls = () => small('house', { cols: 3, rows: 2, p: [[1, 0, 's'], [0, 1, 'p'], [1.5, 1, 'p'], [0, 2, 'w'], [1, 2, 'w'], [2, 2, 'w']], e: [[0, 1], [0, 2], [1, 3], [2, 4], [2, 5]] }, 2, { why: 'Every dark window is behind 2, and no lit one is.' },
    { guide: [say('Windows b and c are dark. Both are behind part 2. Tap it.', 'p1'), say('Check breaks this part and holds it against every window.', 'main')] });
  P.script.first_hidden = () => small('house', { cols: 4, rows: 3, p: [[1.5, 0, 's'], [0.5, 1, 'p'], [2.5, 1, 'p'], [1, 2, 'p'], [0, 3, 'w'], [1, 3, 'w'], [2, 3, 'w'], [3, 3, 'w']], e: [[0, 1], [0, 2], [1, 4], [1, 3], [3, 5], [2, 6], [2, 7]] }, 5, { tries: [{ f: [0] }], rule: TAPE, why: 'The new 1 brought a back. But b stayed dark, so 3 was broken too.' },
    { level: 3, ask: 'What was broken at first? Tap as few parts as you can.', guide: [say('First a and b were dark. Then a new 1 went in, and a had light. So tap 1.', 'p0'), say('b was dark all the same. Tap 3 as well.', 'p2'), say('Check plays the first picture, then the row below.', 'main')] });
  P.script.first_travels = () => small('garden', { cols: 4, rows: 3, p: [[1.5, 0, 's'], [0.5, 1, 'p'], [2.5, 1, 'p'], [0.5, 2, 'p'], [2.5, 2, 'p'], [0.5, 3, 'w'], [2.5, 3, 'w']], e: [[0, 1], [0, 2], [1, 3], [2, 4], [3, 5], [4, 6]] }, 4, { tries: [{ x: [2, 3] }], rule: SWAP, why: 'When 3 and 4 changed places, the dry spot changed sides too. 3 took it along.' },
    { level: 4, ask: 'What is broken? Tap as few parts as you can.', guide: [say('First a was dry. Then 3 and 4 changed places, and b was dry. Tap 3.', 'p2'), say('Check plays the first picture, then the row below.', 'main')] });
  P.script.first_single = () => small('house', { cols: 4, rows: 3, p: [[1.5, 0, 's'], [0.5, 1, 'p'], [2.5, 1, 'p'], [0.5, 2, 'p'], [0, 3, 'w'], [1, 3, 'w'], [2, 3, 'w'], [3, 3, 'w']], e: [[0, 1], [0, 2], [1, 3], [3, 4], [3, 5], [2, 6], [2, 7]] }, 5, { tries: [{ f: [0] }, { f: [2] }, { f: [0, 2] }], rule: TAPES, why: 'A new 1 didn’t help, because 3 was broken as well. It takes both.' },
    { level: 6, ask: 'What was broken at first? Tap as few parts as you can.', guide: [say('Three tries. A new 1, a new 3, and both. Light came back only with both. Tap 1.', 'p0'), say('Now tap 3.', 'p2'), say('Check plays the first picture, then row after row.', 'main')] });
  const LOOP = (more, extra) => ({ cols: 6, rows: 4, top: 0.8, shape: 'ring', route: 'line', byRow: true, p: [[2.5, 0, 's'], [1, 0, 'c'], [1, 1, 'j'], [0, 1, 'w'], [1, 2, 'p'], [1, 3, 'c'], [2.5, 3, 'j'], [2.5, 4, 'w'], [4, 3, 'c'], [4, 2, 'p'], [4, 1, 'j'], [5, 1, 'w'], [4, 0, 'c']].concat(more || []), e: [[0, 1], [1, 2], [2, 3], [2, 4], [4, 5], [5, 6], [6, 7], [6, 8], [8, 9], [9, 10], [10, 11], [10, 12], [12, 0]].concat(extra || []) });
  P.script.first_ring = () => small('village', LOOP(), 3, { why: 'One break is not enough, light comes round from the other side. It takes 1 and 2.' },
    { level: 6, guide: [say('House c gets light from the left and from the right. Tap 1.', 'p0'), say('From the right there would still be light. Tap 2 as well.', 'p1'), say('Check breaks both and holds it against every house.', 'main')] });
  P.script.first_web = () => small('village', LOOP([[2.5, 1, 'p']], [[2, 13], [13, 10]]), 6, { why: 'One break is not enough, light comes round from the other side. It takes 2 and 3.' },
    { level: 6, guide: [say('House c gets light from two sides. 1 is only a way across. Tap 2.', 'p1'), say('From the right there would still be light. Tap 3 as well.', 'p2'), say('Check breaks both and holds it against every house.', 'main')] });
  const LOOK = 'You may open one curtain. Behind a broken part it is dark.';
  P.script.first_curtain = () => small('house', { cols: 4, rows: 3, p: [[1.5, 0, 's'], [1, 1, 'p'], [3, 1, 'p'], [1.5, 2, 'p'], [0, 3, 'w'], [1, 3, 'w'], [2, 3, 'w'], [3, 3, 'w']], e: [[0, 1], [0, 2], [1, 4], [1, 3], [3, 5], [3, 6], [2, 7]] }, 4, { seen: [2, 0, 2, 1], ask: 'look', real: 1, rule: LOOK, why: 'It was 1 or 3. Only a is different in the two stories.' },
    { level: 9, answer: ['w0'], ask: 'One part broke, and two would fit. Which curtain do you open to know?', guide: [say('Window b is dark: that was 1 or 3. Behind curtain a the two are different. Tap a.', 'w0'), say('Check plays both stories and opens the curtain.', 'main')] });
  P.script.first_pairs = () => small('house', { cols: 5, rows: 3, p: [[2, 0, 's'], [0.5, 1, 'p'], [3, 1, 'p'], [1, 2, 'p'], [3.5, 2, 'p'], [0, 3, 'w'], [1, 3, 'w'], [2, 3, 'w'], [3, 3, 'w'], [4, 3, 'w']], e: [[0, 1], [0, 2], [1, 5], [1, 3], [3, 6], [2, 7], [2, 4], [4, 8], [4, 9]] }, 12, { seen: [2, 0, 1, 0, 2], ask: 'look', real: 1, rule: LOOK, why: 'It was 1 and 4 or 3 and 4. Only a is different in the two stories.' },
    { level: 9, answer: ['w0'], ask: 'Two parts broke, and two pairs would fit. Which curtain do you open?', guide: [say('4 broke, so e is dark in both stories. Only a tells 1 from 3. Tap a.', 'w0'), say('Check plays both stories and opens the curtain.', 'main')] });
  P.script.first_circle = () => { const g = LOOP([[1, 1.5, 'x']]); g.p.pop(); g.p[4] = [1, 2, 'p']; g.p[1] = [1, 0, 'c']; g.p.push([1.6, 0, 'p'], [4, 4, 'w']); g.e = g.e.filter(e => !(e[0] === 0 && e[1] === 1)).concat([[0, 13], [13, 1], [8, 14]]); return small('village', g, 6, { seen: [2, 1, 0, 2], ask: 'look', real: 1, rule: 'You may open one curtain. Light can come from either side.', why: 'It was 1 and 3 or 2 and 3. Only a is different in the two stories.' },
    { level: 9, answer: ['w0'], ask: 'Two parts broke, and two pairs would fit. Which curtain do you open?', guide: [say('Window d is dark whenever c is. Only a tells 1 from 2. Tap curtain a.', 'w0'), say('Check plays both stories and opens the curtain.', 'main')] }); };
  P.script.first_calls = () => small('house', { cols: 4, rows: 2, p: [[1.5, 0, 's'], [0.5, 1, 'p'], [2.5, 1, 'p'], [0, 2, 'w'], [1, 2, 'w'], [2, 2, 'w'], [3, 2, 'w']], e: [[0, 1], [0, 2], [1, 3], [1, 4], [2, 5], [2, 6]] }, 2, { seen: [2, 2, 2, 2], phone: [0, 0, 1, 1], rule: 'Calls came from c and d. Behind a broken part it is dark.', why: 'Both calls came from behind 2.' },
    { level: 3, ask: 'Whoever sits in the dark calls you. What broke? As few parts as you can.', guide: [say('A ringing phone: it is dark there. c and d are behind 2. Tap it.', 'p1'), say('Check breaks this part and holds it against every phone.', 'main')] });
})();
