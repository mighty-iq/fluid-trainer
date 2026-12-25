/* The ideas of Keep it going, with pictures. Every idea is a small film: its rule makes the pictures, the family of the rule holds what else one may think in that story. Tool: js/places/sequence-grids.js. */
(function () {
  'use strict';
  const TR = globalThis.TR, P = TR.places['sequence.grids'], R = P.rules, { range, num, cap, DIR, SIDE, RING, word } = P, NAME = { b: 'blue', o: 'orange', g: 'green' };
  const until = (n, f) => (r, level) => { r.leak = r.chance(0.08); for (let i = 0; i < n; i++) { const x = f(r, level); if (x) return x; } return null; }, two = n => range(n + 1), skip = n => range(n).concat(n + 1), mod = (a, n) => (a % n + n) % n;
  /** A reading that knows everything from the number of the step. */
  const film = (id, w, say, at, o) => Object.assign({ id, w, say, first: D => at(0, D), next: (s, i) => at(i) }, o), P_ = (k, c, x, y) => ({ k, c, x, y });

  /* ---------- pieces that go their way until something stops them ---------- */
  /* p: { s: [{ c, x, y, dx, dy }], w, h, flip: colours change at a wall } */
  R.walls = p => {
    const first = () => p.s.map((q, i) => Object.assign({ k: 'm' + i }, q)), axis = (a, e, m) => a + e < 0 || a + e >= m, swap = c => p.flip ? c === p.flip[0] ? p.flip[1] : p.flip[0] : c, inside = q => q.x >= 0 && q.y >= 0 && q.x < p.w && q.y < p.h;
    const go = f => s => s.map(q => { const X = axis(q.x, q.dx, p.w), Y = axis(q.y, q.dy, p.h); return X || Y ? f(Object.assign({}, q), X, Y) : Object.assign({}, q, { x: q.x + q.dx, y: q.y + q.dy }); }), on = q => { q.x += q.dx; q.y += q.dy; return q; };
    const turn = go((q, X, Y) => { if (X) q.dx = -q.dx; if (Y) q.dy = -q.dy; q.c = swap(q.c); return on(q); }), slant = p.s.some(q => q.dx && q.dy);
    const l = [{ id: 'turn', w: p.flip ? 2 : 1, say: p.flip ? 'at every wall it turns and changes its colour' : slant ? 'at a wall only one of its directions turns' : 'at a wall it turns back', next: turn },
      { id: 'round', w: 1.4, say: 'what goes out comes in on the other side', next: go(q => { q.x = mod(q.x + q.dx, p.w); q.y = mod(q.y + q.dy, p.h); return q; }) }, { id: 'stop', w: 1.2, say: 'at the wall it stays', next: go(q => q) }, { id: 'gone', w: 1.4, say: 'what goes out is gone', next: s => go(on)(s).filter(inside) }];
    if (slant) l.push({ id: 'back', w: 1.3, say: 'at a wall it goes back the way it came', next: go(q => { q.dx = -q.dx; q.dy = -q.dy; q.c = swap(q.c); return on(q); }) }, { id: 'along', w: 1.8, say: 'at a wall it goes on along the wall', next: go((q, X, Y) => { if (X) q.dx = 0; if (Y) q.dy = 0; return on(q); }) });
    if (p.flip) { l.push({ id: 'plain', w: 1, say: 'it turns at the walls and keeps its colour', next: go((q, X, Y) => { if (X) q.dx = -q.dx; if (Y) q.dy = -q.dy; return on(q); }) }); for (const n of [2, 3]) l.push({ id: 'beat' + n, w: 2, say: `it changes its colour every ${num(n)} pictures`, next: (s, i) => turn(s).map((q, k) => Object.assign(q, { c: i % n ? s[k].c : swapped(p.flip, s[k].c) })) }); for (const [id, side] of [['X', 'at the side walls'], ['Y', 'above and below']]) l.push({ id: 'only' + id, w: 2.6, say: `it changes its colour only ${side}`, next: go((q, X, Y) => { if (X) q.dx = -q.dx; if (Y) q.dy = -q.dy; if (id === 'X' ? X : Y) q.c = swap(q.c); return on(q); }) }); }
    if (p.over) l.push({ id: 'bump', w: 1.4, say: 'they bump into each other and turn back', next: s => { const z = turn(s), at = (a, b) => a.x === b.x && a.y === b.y, cross = z.length === 2 && z[0].y === z[1].y && (at(s[0], s[1]) || s[0].x < s[1].x !== z[0].x < z[1].x && !at(z[0], z[1])); if (!cross || s[0].met) return z.map(q => Object.assign(q, { met: 0 })); return turn(s.map(q => Object.assign({}, q, { dx: -q.dx }))).map(q => Object.assign(q, { met: 1 })); } },
      { id: 'eaten', w: 1.3, say: 'where they meet, only one is left', next: s => { const z = turn(s); return z.filter((q, i) => !z.some((u, j) => j > i && u.x === q.x && u.y === q.y)); } }, { id: 'merge', w: 1.6, say: 'one of them changes its colour', next: s => { const z = turn(s); return z.length > 1 && z[0].x === z[1].x && z[0].y === z[1].y ? [z[1]] : z; }, mute: true });
    return l.map(x => Object.assign({ first }, x));
  };
  const swapped = (f, c) => c === f[0] ? f[1] : f[0];
  /** Where the pieces of R.walls touch a wall, step by step: [[step, piece, 'x' or 'y']] */
  const hits = (p, T) => { let s = p.s.map(q => Object.assign({}, q)); const l = []; for (let i = 1; i <= T; i++) s = s.map((q, k) => { q = Object.assign({}, q); if (q.x + q.dx < 0 || q.x + q.dx >= p.w) { q.dx = -q.dx; l.push([i, k, 'x']); } if (q.y + q.dy < 0 || q.y + q.dy >= p.h) { q.dy = -q.dy; l.push([i, k, 'y']); } q.x += q.dx; q.y += q.dy; return q; }); return l; };

  /* p: { c, x: its tail, d, len: when it is short, by: how far it stretches, w } a caterpillar on a branch */
  R.worm = p => {
    const at = (a, n) => range(n).map(j => P_('w' + (a + j), p.c, a + j, 0)).map(q => p.d > 0 ? q : Object.assign(q, { x: p.w - 1 - q.x })), { x, len, by } = p;
    return [film('worm', 1.4, 'first the front goes on, then the rest comes after it', i => at(x + by * Math.floor(i / 2), len + by * (i % 2))), film('grow', 1, 'it gets longer every time', i => at(x, len + by * i)), film('walk', 1, 'it goes on and stays as long as it is', i => at(x + by * i, len)), film('fro', 1.2, 'it gets longer and shorter where it is', i => at(x, len + by * (i % 2))), film('drop', 1.6, 'first it gets longer, then it only walks', i => at(x + by * Math.max(0, i - 1), len + (i ? by : 0)))];
  };

  /* p: { t: [{ cars: colours, the first one leads, x: place of the first, y, dx, a, b: the tunnel from a to b }], w } */
  R.tunnel = p => {
    const hill = t => range(t.b - t.a + 1).map(j => P_(`h${t.y}.${j}`, '#', t.a + j, t.y)), len = t => t.b - t.a + 1, past = (t, x) => t.dx > 0 ? x >= t.a : x <= t.b, out = (t, x) => t.dx > 0 ? x > t.b : x < t.a;
    const all = f => i => p.t.flatMap(t => t.cars.split('').map((c, j) => { const x = t.x + t.dx * (i - j), z = f(t, x, j); return z && P_(`t${t.y}.${j}`, z.c || c, z.x === undefined ? x : z.x, t.y); }).filter(Boolean)).concat(p.t.flatMap(hill));
    return [film('dark', 1, 'the train goes on in the dark', all(() => ({}))), film('front', 1.2, 'the train comes out the other way round', all((t, x, j) => out(t, x) ? { c: t.cars[t.cars.length - 1 - j] } : {})), film('gone', 1, 'what goes in never comes out', all((t, x) => past(t, x) ? null : {})), film('jump', 1.3, 'the tunnel takes no time', all((t, x) => past(t, x) ? { x: x + t.dx * len(t) } : {}))];
  };

  /* p: { w, h, x, y, d: direction, turn: 1 right, -1 left, v: cells a step, k: how far it is at first, kind } a head and its trail */
  const route = (p, kind) => {
    let [x, y, d] = [p.x, p.y, p.d]; const l = [[x, y]], ok = (a, b) => a >= 0 && b >= 0 && a < p.w && b < p.h, was = (a, b) => l.some(q => q[0] === a && q[1] === b), side = mod(p.d + p.turn, 4);
    for (let i = 0; i < p.w * p.h * 2; i++) {
      let a = x + DIR[d][0], b = y + DIR[d][1]; const wall = !ok(a, b), own = !wall && was(a, b);
      if (kind === 'snake' || kind === 'type') { if (wall) { a = x + DIR[side][0]; b = y + DIR[side][1]; if (!ok(a, b)) break; if (kind === 'snake') d = mod(d + 2, 4); else if (d % 2 === 0) a = p.x; else b = p.y; } } else if (wall || own && kind === 'spiral') { d = mod(d + p.turn, 4); a = x + DIR[d][0]; b = y + DIR[d][1]; if (!ok(a, b) || kind === 'spiral' && was(a, b)) break; }
      x = a; y = b; l.push([x, y]);
    }
    return l;
  };
  const SIDES = p => p.turn > 0 ? 'right' : 'left', TRAIL = { snake: () => 'at the wall it takes the next row, back the other way', type: () => 'every row begins on the same side', spiral: p => `it turns ${SIDES(p)} at a wall and at its own trail`, wall: p => `it turns ${SIDES(p)} only at the walls` };
  R.trail = p => {
    const one = (kind, w) => { const l = route(p, kind); return film(kind, w, TRAIL[kind](p), i => { const k = p.k + p.v * i; if (k >= l.length) return null; const seen = new Set(), s = []; for (let j = 0; j < k; j++) { const id = l[j].join(','); if (id === l[k].join(',') || seen.has(id)) continue; seen.add(id); s.push(P_('g' + id, 'g', ...l[j])); } return s.concat(P_('head', 'b', ...l[k])); }); };
    return [p.kind, ...['snake', 'type', 'spiral', 'wall'].filter(k => k !== p.kind)].map((k, i) => one(k, i ? 1.4 : p.kind === 'spiral' ? 1.6 : 1.2));
  };

  /* p: { c: [{ c, x, y: where the drop is at first, lie: how high the pile is }], h } */
  R.drip = p => {
    const run = (t, i, how) => { let lie = t.lie, y = t.y, n = 0; for (let j = 0; j < i; j++) { const floor = p.h - 1 - lie; if (y === null) continue; if (y >= floor) { if (how === 'once') { lie++; y = null; } else { if (how !== 'flat') lie++; y = 0; n++; if (p.h - lie < 1) return null; } } else y++; } return range(lie).map(j => P_(`l${t.x}.${j}`, t.c, t.x, p.h - 1 - j)).concat(y === null ? [] : [P_(`d${t.x}.${t.lie + n}`, t.c, t.x, y)]); };
    const all = how => i => { const l = p.c.map(t => run(t, i, how)); return l.includes(null) ? null : l.flat(); }; return [film('pile', 1.2, 'it falls until it lies, then the next one comes', all('pile')), film('flat', 1.4, 'every drop falls to the same place', all('flat')), film('once', 1, 'when it lies, nothing comes any more', all('once')), { id: 'down', w: 1, say: 'everything falls one cell, nothing new comes', next: s => s.map(q => Object.assign({}, q, { y: Math.min(p.h - 1, q.y + 1) })) }];
  };

  /* p: { post: [[x, y]], lamp: [the side in every picture, the asked one too], len: how long, w, h } */
  R.sun = p => {
    const ROUND_ = ['right', 'bottom', 'left', 'top'], next = (side, k) => ROUND_[mod(ROUND_.indexOf(side) + k, 4)], posts = p.post.map(([x, y], j) => P_('q' + j, '#', x, y)), shade = (side, n) => !side ? null : p.post.flatMap(([x, y], j) => { const [a, b] = SIDE[side]; return range(n).map(k => P_(`s${j}.${k}`, 'b', x - a * (k + 1), y - b * (k + 1))); }).concat(posts), L = i => p.lamp[i];
    return [film('away', 1.4, 'the shadow falls away from the lamp', i => shade(L(i), p.len)), film('to', 1.2, 'the shadow falls towards the lamp', i => shade(next(L(i), 2), p.len)), film('stays', 1, 'the shadow stays where it was', i => shade(L(i ? i - 1 : 0), p.len)), film('left', 1.6, 'the shadow falls to the left of the lamp', i => shade(next(L(i), 1), p.len)), film('right', 1.6, 'the shadow falls to the right of the lamp', i => shade(next(L(i), -1), p.len)), film('grow', 1.5, 'the shadow gets longer every time', i => shade(L(i), p.len + i)), film('short', 1.5, 'every shadow is one cell long', i => shade(L(i), 1))];
  };

  /* p: { st: [[x, y, when]], m: 'square' or 'slant', w, h } */
  R.ripple = p => {
    const far = (m, x, y, a, b) => m === 'square' ? Math.max(Math.abs(x - a), Math.abs(y - b)) : Math.abs(x - a) + Math.abs(y - b), where = f => i => { const l = []; for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) if (p.st.some(([a, b, t], j) => i >= t && f(far, x, y, a, b, i - t, j))) l.push(P_('r' + y + x, 'b', x, y)); return l; }, m = p.m, z = m === 'square' ? 'slant' : 'square';
    return [film('ring', 1.5, 'the ring grows on every side and is empty inside', where((f, x, y, a, b, n) => f(m, x, y, a, b) === n)), film('full', 1, 'it grows on every side and stays full', where((f, x, y, a, b, n) => f(m, x, y, a, b) <= n)), film('stays', 1.6, 'every ring stays, and a new one comes around it', where((f, x, y, a, b, n) => f(m, x, y, a, b) <= n && (n - f(m, x, y, a, b)) % 2 === 0)), film('other', 1.8, m === 'square' ? 'the ring stands on its corner' : 'the ring is a square', where((f, x, y, a, b, n) => f(z, x, y, a, b) === n)), film('one', 1.4, 'only the first stone makes a ring', where((f, x, y, a, b, n, j) => j ? n === 0 : f(m, x, y, a, b) === n)), film('all', 1.4, 'both rings are the same size', i => where((f, x, y, a, b, n) => i >= Math.max(...p.st.map(s => s[2])) ? f(m, x, y, a, b) === i - p.st[0][2] : f(m, x, y, a, b) === n)(i))];
  };

  /* p: { f: [[x, y, 'pattern of on and off']], c } */
  R.flies = p => { const at = f => i => p.f.filter((q, j) => f(q, i, j)).map(q => P_(`f${q[0]}.${q[1]}`, p.c, q[0], q[1])); return [film('own', 2, 'every one blinks in a time of its own', at(([, , t], i) => t[i % t.length] === '1')), film('all', 1.6, 'they all light up together again', at(([, , t], i) => t[(i % 3) % t.length] === '1'))]; };

  /* p: { who: [{ c, x, y, sg: 1 to the lamp, -1 away }], lamp, lag: 1 = the lamp of the picture before, w, h } */
  R.moth = p => {
    const L = i => p.lamp[mod(i, p.lamp.length)], first = () => p.who.map((q, j) => Object.assign({ k: 'm' + j }, q)), step = (q, side, sg) => { const [a, b] = SIDE[side], x = q.x + a * sg, y = q.y + b * sg; return Object.assign({}, q, { x, y }); }, ok = q => q.x >= 0 && q.y >= 0 && q.x < p.w && q.y < p.h, both = p.who.some(q => q.sg < 0);
    const go = (f, wall) => (s, i) => s.map(q => { const z = f(q, i); return ok(z) ? z : wall ? wall(q, z) : q; });
    return [{ id: 'lamp', w: 1.6, say: p.lag ? both ? 'one goes to the lamp, the other away from it' : 'it goes one step towards the lamp' : 'it goes one step towards the lamp of that picture', next: go((q, i) => step(q, L(i - (p.lag ? 1 : 0)), q.sg)) }, { id: 'shift', w: 2.2, mute: true, say: 'it goes where the lamp was before', next: go((q, i) => step(q, L(i - (p.lag ? 0 : 1)), q.sg)) }, { id: 'every', w: 1.2, say: 'all go towards the lamp', next: go((q, i) => step(q, L(i - (p.lag ? 1 : 0)), 1)) }, { id: 'from', w: 1.2, say: 'it goes away from the lamp', next: go((q, i) => step(q, L(i - (p.lag ? 1 : 0)), -1)) },
      { id: 'on', w: 1.4, say: 'it goes on in the same direction', next: (s, i) => s.map(q => { const z = i > 1 ? Object.assign({}, q, { x: q.x + q.u, y: q.y + q.v }) : step(q, L(i - (p.lag ? 1 : 0)), q.sg); return ok(z) ? Object.assign(z, { u: z.x - q.x, v: z.y - q.y }) : Object.assign({}, q, { u: 0, v: 0 }); }) }, { id: 'jump', w: 1.4, say: 'it goes all the way to the lamp', next: (s, i) => s.map(q => { let z = q; for (let j = 0; j < 6; j++) { const y = step(z, L(i - (p.lag ? 1 : 0)), q.sg); if (!ok(y)) break; z = y; } return z; }) }].map(x => Object.assign({ first }, x));
  };

  /* p: { w, h, d: 1 or -1 round the edge, k: where the head is, len, ap: [places of the apples on the way], g: how much longer an apple makes it } */
  R.snake = p => {
    const l = RING(p.w, p.h), n = l.length, at = k => l[mod(p.d * k, n)], how = (g, late) => i => { const head = p.k + i, ate = p.ap.filter(a => a <= head - (late ? 1 : 0)).length, len = p.len + ate * g; return p.ap.filter(a => a > head).map(a => P_('a' + a, 'o', ...at(a))).concat(range(len - 1).map(j => P_('b' + (len - 2 - j), 'b', ...at(head - len + 1 + j))), P_('head', 'g', ...at(head))); };
    return [film('grow', 1.6, 'every apple makes it one longer', how(1)), film('same', 1, 'it goes on and stays as long as it is', how(0)), film('two', 1.8, 'every apple makes it two longer', how(2)), film('late', 2, 'it gets longer one step after the apple', how(1, true))];
  };

  /* p: { l: [{ c, x, v }], w } balls on a rail */
  R.rail = p => {
    const first = () => p.l.map(q => Object.assign({ k: 'q' + q.c, y: 0 }, q)), step = how => s => { const z = s.map(q => Object.assign({}, q)), m = z.find(q => q.v); if (!m) return z; if (m.x + m.v < 0 || m.x + m.v >= p.w) m.v = -m.v; const line = []; let x = m.x + m.v, q; while ((q = z.find(u => u !== m && u.x === x))) { line.push(q); x += m.v; } const out = x < 0 || x >= p.w;
      if (!line.length || how === 'through') { m.x += m.v; return z; } if (how === 'bounce') { m.v = -m.v; if (m.x + m.v < 0 || m.x + m.v >= p.w || z.some(u => u !== m && u.x === m.x + m.v)) return null; m.x += m.v; return z; } if (out) return null; if (how === 'push') { m.x += m.v; for (const u of line) u.x += m.v; return z; } const e = how === 'next' ? line[0] : line[line.length - 1]; if (how === 'next' && line.length > 1) return null; e.v = m.v; m.v = 0; e.x += e.v; return z; };
    return [{ id: 'hit', w: 1.8, say: p.l.length > 2 ? 'the one that hits stops, and the last one goes on' : 'the one that hits stops, and the other goes on', next: step('hit') }, { id: 'push', w: 1.2, say: 'it pushes the other along', next: step('push') }, { id: 'through', w: 1.2, say: 'it goes through', next: step('through') }, { id: 'bounce', w: 1.4, say: 'it turns back where it hits the other', next: step('bounce') }, { id: 'fro', w: 1.4, say: 'the film runs to and fro', next: (s, i, shown) => {      // the pictures come back in the other order from the first one on that has the same on both sides
      const n = range(9).findIndex(j => !shown(j)), F = range(n < 0 ? 9 : n).map(j => shown(j).join()), t = range(F.length).findIndex(j => j && j + 1 < F.length && F[j - 1] === F[j + 1]); if (t < 1) return null; let k = i % (2 * t); if (k > t) k = 2 * t - k; const v = shown(k); return range(p.w).filter(x => v[x] > 0).map(x => P_('q' + 'bog'[v[x] - 1], 'bog'[v[x] - 1], x, 0)); } }].map(x => Object.assign({ first }, x));
  };

  /* p: { s: [[x, y]], w, h } */
  R.mould = p => {
    const first = () => p.s.map(([x, y]) => P_('n' + (y * p.w + x), 'g', x, y)), grow = (nb, ok) => s => { const full = new Set(s.map(q => q.y * p.w + q.x)), out = s.slice(); for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) { if (full.has(y * p.w + x)) continue; let n = 0; for (const [a, b] of nb) if (x + a >= 0 && y + b >= 0 && x + a < p.w && y + b < p.h && full.has((y + b) * p.w + x + a)) n++; if (ok(n)) out.push(Object.assign(P_('n' + (y * p.w + x), 'g', x, y), { fresh: 1 })); } return out.map((q, i) => i < s.length && q.fresh ? Object.assign({}, q, { fresh: 0 }) : q); }, N8 = DIR.concat([[1, 1], [1, -1], [-1, 1], [-1, -1]]);
    return [{ id: 'one', w: 2, say: 'it grows where exactly one neighbour is full', next: grow(DIR, n => n === 1) }, { id: 'any', w: 1, say: 'it grows into every neighbour', next: grow(DIR, n => n > 0) }, { id: 'eight', w: 1.4, say: 'it grows into every neighbour, corners too', next: grow(N8, n => n > 0) }, { id: 'few', w: 2.4, say: 'it grows where at most two neighbours are full', next: grow(DIR, n => n === 1 || n === 2) }, { id: 'arms', w: 1.6, say: 'every arm gets one cell longer', next: (s, i, shown) => {      // as people see it: what was new last time goes one cell further the same way; so it begins with picture 3
      const A = i > 1 ? s.was || shown(i - 2) : null; if (!A) return null; const has = new Set(s.map(q => q.y * p.w + q.x)), old = z => A instanceof Set ? A.has(z) : A[z] > 0, out = s.slice(), at = (x, y) => x < 0 || y < 0 || x >= p.w || y >= p.h ? -1 : y * p.w + x; for (const q of s) { if (old(at(q.x, q.y))) continue; const from = DIR.filter(([a, b]) => { const z = at(q.x - a, q.y - b); return z >= 0 && old(z); }); if (from.length !== 1) continue; const [a, b] = from[0], z = at(q.x + a, q.y + b); if (z >= 0 && !has.has(z)) { has.add(z); out.push(P_('n' + z, 'g', q.x + a, q.y + b)); } }
      out.was = new Set(s.map(q => q.y * p.w + q.x)); return out; } }].map(x => Object.assign({ first }, x));
  };

  /* far away: p: { m: [{ c, k: place on the ring, d }], w, h } */
  R.guard = p => {
    const l = RING(p.w, p.h), n = l.length, sides = 2 * (p.w + p.h), one = (id, w, say, lap) => film(id, w, say, i => p.m.map(m => P_('g' + m.c, m.c, ...l[mod(m.k + m.d * (lap ? i % lap : i), n)])), { lap: lap || n });
    return [one('ring', 1.4, `a round has ${n} steps`), one('sides', 1.4, `a round has ${sides} steps`, sides), one('cells', 1.8, `a round has ${p.w * p.h} steps`, p.w * p.h), one('short', 1.8, `a round has ${n - 4} steps`, n - 4), one('corner', 2, `a round has ${n + 1} steps`, n + 1), film('fro', 1.6, 'it goes to and fro on one side', i => p.m.map(m => { const [x, y] = l[mod(m.k, n)], [u, v] = l[mod(m.k + m.d, n)], line = (a, e, w) => { a = mod((e > 0 ? a : 2 * w - 2 - a) + i, 2 * w - 2); return a < w ? a : 2 * w - 2 - a; }; return P_('g' + m.c, m.c, u === x ? x : line(x, u - x, p.w), v === y ? y : line(y, v - y, p.h)); }))];
  };
  /* p: { b: [{ c, y, w: length of its row, x, d }], w, h } */
  const tri = (a, w) => { a = mod(a, 2 * w - 2); return a < w ? a : 2 * w - 2 - a; }, wide = (a, w) => { a = mod(a, 2 * w); return a < w ? a : 2 * w - 1 - a; }, gcd = (a, b) => b ? gcd(b, a % b) : a;
  R.swing = p => {
    const wall = p.b.flatMap(b => range(p.w - b.w).map(j => P_(`w${b.y}.${j}`, '#', b.w + j, b.y))), at = (f, lap) => i => p.b.map(b => P_('b' + b.c, b.c, f(b, lap ? i % lap : i), b.y)).concat(wall), start = b => b.d > 0 ? b.x : 2 * b.w - 2 - b.x, L = p.b.map(b => 2 * b.w - 2), all = L.reduce((a, b) => a * b / gcd(a, b)), long = Math.max(...L), short = Math.min(...L);
    const wideAll = i => p.b.map(b => P_('b' + b.c, b.c, tri((b.d > 0 ? b.x : 2 * p.w - 2 - b.x) + i, p.w), b.y)).concat(wall); return [film('own', 2, 'each has a round of its own', at((b, i) => tri(start(b) + i, b.w)), { lap: all }), film('wide', 1.4, 'a round is twice as long as the row', at((b, i) => wide((b.d > 0 ? b.x : 2 * b.w - 1 - b.x) + i, b.w))), film('one', 1.6, `both are back after ${num(long)} steps`, at((b, i) => tri(start(b) + i, b.w), long), { lap: long }), film('few', 1.6, `both are back after ${num(short)} steps`, at((b, i) => tri(start(b) + i, b.w), short), { lap: short }), film('behind', 2, 'they go on behind the black cells', wideAll)];
  };
  /* p: as R.trail; only the head is asked for */
  R.spiral = p => { const l = route(p, 'spiral'), n = 2 * (p.w + p.h) - 4, at = f => i => { const k = f(i); if (k >= l.length) return null; return range(k).map(j => P_('g' + l[j].join(','), 'g', ...l[j])).concat(P_('head', 'b', ...l[k])); }; return [film('count', 2, `it turns ${SIDES(p)} at its own trail, so every round is shorter`, at(i => i), {}), film('lap', 1.4, `every round has ${n} steps`, at(i => i % n), { lap: n }), film('five', 1.6, 'every side is as long as the first one', i => { const w = Math.max(p.w, p.h) - 1; return i < l.length ? at(j => Math.min(l.length - 1, j + Math.floor(j / w / 2)))(i) : null; })]; };

  /* p: { s: [[x, y, c]], t: 1 a quarter to the right, -1 to the left, n: size } what lies loose in a drum */
  const spin = (s, t, n) => s.map(q => Object.assign({}, q, t > 0 ? { x: n - 1 - q.y, y: q.x } : { x: q.y, y: n - 1 - q.x })), fall = (s, n) => s.map(q => Object.assign({}, q, { y: n - 1 - s.filter(u => u.x === q.x && u.y > q.y).length })), WAY = t => t > 0 ? 'right' : 'left';
  R.drum = p => { const first = () => p.s.map(([x, y, c], j) => P_('d' + j, c, x, y)), n = p.n; return [{ id: 'both', w: 2, say: `a quarter turn to the ${WAY(p.t)}, then everything falls`, next: s => fall(spin(s, p.t, n), n) }, { id: 'turn', w: 1.4, say: 'it only turns, nothing falls', next: s => spin(s, p.t, n) }, { id: 'other', w: 2, say: `a quarter turn to the ${WAY(-p.t)}, then everything falls`, next: s => fall(spin(s, -p.t, n), n) }, { id: 'half', w: 2, say: 'upside down, then everything falls', next: s => fall(spin(spin(s, 1, n), 1, n), n) }].map(x => Object.assign({ first }, x)); };

  /* p: { m: [[x, y, c]] marks, who: [{ c, x, y, dx, dy }], t, n } a record that turns; places are those on the record at the start */
  R.record = p => {
    const n = p.n, turn = (x, y, i) => { let q = { x, y }; for (let j = 0; j < i % 4; j++) q = spin([q], p.t, n)[0]; return [q.x, q.y]; }, marks = i => p.m.map(([x, y, c], j) => P_('m' + j, c, ...turn(x, y, i))), walk = (q, i) => [q.x + q.dx * i, q.y + q.dy * i], many = p.who.length > 1;
    return [film('both', 2.4, `it all turns, and ${many ? 'two walk' : 'blue walks'} on it`, i => marks(i).concat(p.who.map((q, j) => P_('w' + j, q.c, ...turn(...walk(q, i), i))))), film('turns', 1.4, 'the whole picture turns and nobody walks', i => marks(i).concat(p.who.map((q, j) => P_('w' + j, q.c, ...turn(q.x, q.y, i))))), film('walks', 1.6, `the marks turn, ${many ? 'the others walk' : 'blue walks'} straight on`, i => marks(i).concat(p.who.map((q, j) => P_('w' + j, q.c, ...walk(q, i))))), film('lies', 1.8, `the marks stay, ${many ? 'the others walk' : 'blue walks'} on`, i => marks(0).concat(p.who.map((q, j) => P_('w' + j, q.c, ...turn(...walk(q, i), i))))),
      { id: 'once', w: 1.8, say: 'every quarter turn is the same, and blue makes its last step again', free: true, next: () => null, mute: true }];
  };

  /* p: { s: [[x, y, c]] in a box of 2 x 2, i: place of the box round the room, d: 1 = turns to the right } a stone that rolls along the walls of a room of 6 x 6 */
  const ROOM = [[0, 4], [2, 4], [4, 4], [4, 2], [4, 0], [2, 0], [0, 0], [0, 2]];
  R.stone = p => {
    const box = (s, i) => { const [a, b] = ROOM[mod(p.i + p.d * i, 8)]; return s.map((q, j) => P_('s' + j, q.c, a + q.x, b + q.y)); }, s0 = p.s.map(([x, y, c]) => ({ x, y, c })), t = (n, d) => { let s = s0; for (let j = 0; j < mod(n * d, 4); j++) s = spin(s, 1, 2); return s; }, corners = i => range(i).filter(j => mod(p.i + p.d * j, 8) % 2 === 0 && j > 0).length;
    const flat = i => mod(p.i + p.d * i, 8), across = i => { let s = s0; for (let j = 0; j < i; j++) { const [a, b] = ROOM[flat(j)], [c] = ROOM[flat(j + 1)]; s = s.map(q => a !== c ? { x: 1 - q.x, y: q.y, c: q.c } : { x: q.x, y: 1 - q.y, c: q.c }); } return s; };
    return [film('roll', 2.4, `it rolls: every step is a quarter turn to the ${WAY(p.d)}`, i => box(t(i, p.d), i)), film('slide', 1.2, 'it slides along the wall as it lies', i => box(s0, i)), film('other', 2.4, `every step is a quarter turn to the ${WAY(-p.d)}`, i => box(t(i, -p.d), i)), film('over', 2.2, 'it is turned over like a page', i => box(across(i), i)), film('corner', 2, 'it turns only in the corners', i => box(t(corners(i), p.d), i))];
  };

  /* ---------- the ideas ---------- */
  const C3 = ['b', 'o', 'g'], place = (r, w, h) => [r.int(w), r.int(h)], B = P.build, A = P, ALL = { b: 'Blue', o: 'Orange', g: 'Green' };
  const LONG = 'One picture is missing. What does picture ';
  const ball = until(80, (r, level) => {
    const [w, h] = level === 1 ? r.pick([[5, 3], [6, 3]]) : level === 2 ? r.pick([[4, 4], [5, 4]]) : [5, r.pick([3, 4])], [c, e] = r.sample(C3, 2), n = 4, y = r.sample(range(h), 2); let s;
    if (level === 2) { const x = r.int(w), k = r.int(h); s = [{ c, x: r.int(w), y: k, dx: r.pick([1, -1]), dy: 0 }, { c: e, x, y: r.int(h), dx: 0, dy: r.pick([1, -1]) }]; } else s = [{ c, x: r.int(w), y: y[0], dx: r.pick([1, -1]), dy: 0 }, { c: e, x: level === 3 ? 2 * r.int(3) : r.int(w), y: y[1], dx: r.pick([1, -1]) * (level === 3 ? 2 : 1), dy: 0 }];
    const p = { s, w, h }, z = hits(p, n), late = z.filter(x => x[0] === n), soon = z.filter(x => x[0] < n && x[0] > 1); if (late.length !== 1 || !soon.some(x => x[1] !== late[0][1]) || soon.some(x => x[1] === late[0][1]) || z.some(x => x[0] === 1)) return null; const q = late[0][1], o = s[1 - q].c;
    return B(r, { level, w, h, n, rule: ['walls', p], one: 'each', inks: s.map(x => x.c).join(''), trap: ['stop', 'round', 'gone'], why: `${ALL[o]} turned back at the wall in picture ${soon.filter(x => x[1] !== q).pop()[0] + 1}. ${ALL[s[q].c]} does the same now.`, win: 'At the wall it turns back.' });
  });
  const worm = until(60, (r, level) => {
    const by = level === 1 ? 1 : 2, w = level === 1 ? 6 : 7, len = r.range(1, 2) + (level === 1 || r.chance(0.5) ? 1 : 0), p = { c: r.pick(C3), x: r.int(2), d: r.pick([1, -1]), len, by, w }, n = level === 1 ? r.range(4, 5) : 4; if (p.x + by * Math.floor(n / 2) + len + by * (n % 2) > w) return null; const long = n % 2;
    return B(r, { level, w, h: 1, n, rule: ['worm', p], keep: true, inks: p.c, trap: ['drop', 'grow', 'walk', 'fro'], why: `First the front goes ${num(by)} ${by > 1 ? 'cells' : 'cell'} on, then the back comes after it. Now it is the ${long ? 'front' : 'back'}’s turn.`, win: 'Stretch, pull, stretch, pull. A caterpillar!' });
  });
  const tunnel = until(80, (r, level) => {
    const w = 7, dx = r.pick([1, -1]), big = level > 1 ? r.pick([2, 3]) : 2, cars = r.sample(C3, level === 2 ? 3 : 2).join(''), a = r.range(2, 5 - big), t = [{ cars, x: 0, y: 0, dx: 1, a, b: a + big - 1 }], rest = C3.find(c => !cars.includes(c)); t[0].x = r.range(1, a - 1);
    if (level === 3) { const l = r.pick([2, 3]), b = r.range(2, 5 - l); t.push({ cars: rest, x: 6 - r.int(6 - (b + l - 1)), y: 2, dx: -1, a: b, b: b + l - 1 }); } if (dx < 0) for (const q of t) { q.x = 6 - q.x; q.dx = -q.dx; [q.a, q.b] = [6 - q.b, 6 - q.a]; }
    const T = Math.abs((dx > 0 ? t[0].b + 1 : t[0].a - 1) - t[0].x) + r.range(1, cars.length - 1), n = T; if (n > 6 || n < 3) return null; const x = t[0].x + t[0].dx * T; if (x < 0 || x > 6) return null; if (level === 3) { const q = t[1], k = q.dx < 0 ? q.a - 1 : q.b + 1, m = Math.abs(k - q.x); if (m !== T) return null; }
    const out = cars[T - Math.abs((dx > 0 ? t[0].b + 1 : t[0].a - 1) - t[0].x)];
    return B(r, { level, w, h: level === 3 ? 3 : 1, n, rule: ['tunnel', { t, w }], one: 'each', may: true, inks: C3.filter(c => (cars + (level === 3 ? rest : '')).includes(c)).join(''), trap: ['front', 'gone', 'jump'], why: `In the dark everything goes on, one cell a step and in the same order. So ${NAME[out]} comes out ${level === 3 ? `and so does ${NAME[rest]}` : 'now'}.`, win: 'Choo choo. Nobody got lost in the dark.' });
  });
  const mower = until(60, (r, level) => {
    const [w, h] = r.pick([[3, 4], [4, 4], [4, 3], [3, 3], [5, 3], [5, 4]]), d = level === 2 ? 2 * r.int(2) : r.int(4), turn = level === 2 ? 1 - d : r.pick([1, -1]), side = DIR[mod(d + turn, 4)], x = DIR[d][0] ? DIR[d][0] > 0 ? 0 : w - 1 : side[0] > 0 ? 0 : w - 1, y = DIR[d][1] ? DIR[d][1] > 0 ? 0 : h - 1 : side[1] > 0 ? 0 : h - 1, v = level === 4 ? 2 : 1, long = d % 2 ? h : w, n = r.range(4, level === 4 ? 5 : 6), k = r.int(level === 4 ? 2 : long), p = { w, h, x, y, d, turn, v, k, kind: 'snake' }, T = k + v * n, l = route(p, 'snake'); if (T >= l.length || T < 2 * long || T > 3 * long) return null;
    return B(r, { level, w, h, n, rule: ['trail', p], keep: true, inks: 'bg', trap: ['wall', 'type'], why: `At the wall it moves over by one line and mows back the other way${v > 1 ? ', two cells in every picture' : ', as it did before'}.`, win: 'To and fro, until the lawn is done.' });
  });
  const drip = until(60, (r, level) => {
    const h = r.pick([4, 5]), w = 3, xs = level === 2 ? [r.int(3)] : [0, 2], cs = level === 2 ? [r.pick(C3)] : r.sample(C3, 2), c = xs.map((x, i) => { const lie = r.int(2); return { c: cs[i], x, lie, y: r.int(h - lie) }; }), n = r.range(4, 6), p = { c, h }; const R0 = R.drip(p)[0], z = R0.next(0, n); if (!z) return null;
    const land = c.map(t => { const l = []; let lie = t.lie, y = t.y; for (let i = 1; i <= n; i++) { if (y >= h - 1 - lie) { lie++; y = 0; l.push(i); } else y++; } return { l, y, lie }; }); if (!land.every(q => q.l.length && q.l[0] > 1) || !land.some(q => q.y === h - 1 - q.lie || q.l.includes(n))) return null;
    return B(r, { level, w, h, n, rule: ['drip', p], keep: true, inks: cs.join(''), trap: ['flat', 'once', 'down'], why: 'A drop falls one cell a step until it lies on the pile. Then the next one starts at the top.', win: 'Drip, drip, drip. The pile grows.' });
  });
  const diagonal = until(120, (r, level) => {
    const w = r.range(4, 6), h = r.range(3, 5), n = level === 3 ? 4 : r.range(4, 6), c = r.pick(['b', 'o']), at = m => level === 5 ? r.range(1, m - 2) : r.int(m), p = { s: [{ c, x: at(w), y: at(h), dx: r.pick([1, -1]), dy: r.pick([1, -1]) }], w, h };      // where a wall paints, it doesn't begin at one: nobody would see where the paint comes from
    if (level === 5) p.flip = r.pick(['bo', 'og', 'gb']); if (p.flip) p.s[0].c = r.pick([...p.flip]);
    const z = hits(p, n), late = z.filter(x => x[0] === n), soon = z.filter(x => x[0] < n && x[0] > 1); if (late.length !== 1 || !soon.length || z.some(x => x[0] === 1) || level === 3 && soon.length > 1 || level > 3 && !soon.some(x => x[2] !== late[0][2]) || new Set(z.map(x => x[0])).size < z.length) return null; if (level === 5 && soon.length < 2) return null;
    return B(r, { level, w, h, n, rule: ['walls', p], lazy: 'everyone on', one: 'single', inks: p.flip || c, trap: level === 5 ? ['plain', 'back', 'along', 'round'] : ['back', 'along', 'round', 'stop'], why: `At ${late[0][2] === 'x' ? 'a side wall only left and right' : 'the top or the floor only up and down'} change, the rest goes on${p.flip ? '. And every wall changes its colour' : ''}.`, win: p.flip ? 'It bounces, and every wall paints it again.' : 'It bounces like a real ball.' });
  });
  const sundial = until(120, (r, level) => {
    const w = r.range(4, 6), h = 4, len = level === 3 ? 1 : 2, sides = r.sample(['left', 'right', 'top', 'bottom'], 4), n = 4, shown = sides.slice(0, 3).concat(sides[r.int(2)]), lamp = shown.concat(sides[3]), spot = () => [r.range(1, w - 2), r.range(1, 2)], post = [spot()]; if (level === 4) { const q = spot(); if (Math.abs(q[0] - post[0][0]) < 2 || q[1] === post[0][1]) return null; post.push(q); }
    return B(r, { level, w, h, n, rule: ['sun', { post, lamp, len, w, h }], inks: 'b', lamp: i => lamp[i], given: true, trap: ['stays', 'left', 'right', 'to'], why: `${level === 4 ? 'The shadows fall' : 'The shadow falls'} away from the lamp. It stands ${{ left: 'on the left', right: 'on the right', top: 'above', bottom: 'below' }[sides[3]]} now, so ${level === 4 ? 'they lie' : 'it lies'} on the other side.${level === 4 ? ' The wall cuts them.' : ''}`, win: 'Light on one side, shadow on the other.' });
  });
  const ripple = until(120, (r, level) => {
    const w = r.range(5, 6), h = r.range(5, 6), m = level === 4 ? 'square' : level === 5 ? 'slant' : r.pick(['square', 'slant']), n = level === 6 ? r.pick([3, 4]) : level - 1, st = [[...place(r, w, h), 0]]; if (level === 6) { const q = place(r, w, h); if (Math.max(Math.abs(q[0] - st[0][0]), Math.abs(q[1] - st[0][1])) < 3) return null; st.push([...q, r.range(1, n - 2)]); }
    return B(r, { level, w, h, n, rule: ['ripple', { st, m, w, h }], inks: 'b', most: level === 6 ? 12 : 9, trap: level === 6 ? ['all', 'one', 'stays'] : ['full', 'stays'], why: level === 6 ? 'Each stone has a ring of its own. The second one started later, so its ring is smaller.' : 'The ring gets one cell wider on every side. What is beyond the wall isn’t seen.', win: level === 6 ? 'Two stones, two rings, each in its own time.' : 'The wall cuts the ring, and still it grows.' });
  });
  const hide = until(200, (r, level) => {
    const w = level === 5 ? r.pick([5, 6]) : r.pick([5, 7]), n = level === 7 ? 5 : r.range(4, 6), [c, e] = r.sample(C3, 2), x = r.int(w), v = level === 5 ? 1 : 2, d = r.pick([1, -1]), y = level === 5 ? r.int(w) : 2 * r.int(Math.ceil(w / 2)), p = { s: [{ c, x, y: 0, dx: d, dy: 0 }, { c: e, x: y, y: 0, dx: level === 5 ? -d : r.pick([1, -1]) * v, dy: 0 }], w, h: 1, over: 1 }, steps = level === 7 ? skip(n) : two(n), T = steps[n], f = R.walls(p)[0]; let s = f.first(), met = []; if (s[0].x === s[1].x || hits(p, 1).length) return null; for (let i = 1; i <= T; i++) { s = f.next(s); if (s[0].x === s[1].x) met.push(i); } if (!met.some(i => i < n - 1) || met.length > 2 || level === 7 && met.includes(n)) return null;
    const last = met.includes(T); return B(r, { level, w, h: 1, n, steps, rule: ['walls', p], one: 'each', may: true, over: true, inks: c + e, ask: level === 7 ? `${LONG}${T + 1} look like?` : undefined, trap: ['bump', 'eaten', 'stop', 'round'], why: `${ALL[e]} ${v > 1 ? 'goes two cells a step, ' + NAME[c] + ' one' : 'and ' + NAME[c] + ' go one cell a step'}. Both turn at the walls. Where they meet, ${NAME[c]} is behind ${NAME[e]}.`, win: last ? `${ALL[c]} is there, behind ${NAME[e]}.` : 'Hidden for a moment, but never gone.' });
  });
  const spiral = until(120, (r, level) => {
    const [w, h] = r.pick(level === 5 ? [[4, 4], [4, 5], [5, 4]] : [[5, 5], [4, 5], [5, 4], [6, 4]]), d = r.int(4), turn = level === 5 ? 1 : r.pick([1, -1]), side = DIR[mod(d + turn, 4)], x = DIR[d][0] ? DIR[d][0] > 0 ? 0 : w - 1 : side[0] > 0 ? 0 : w - 1, y = DIR[d][1] ? DIR[d][1] > 0 ? 0 : h - 1 : side[1] > 0 ? 0 : h - 1, v = level === 7 ? 2 : 1, n = r.range(4, 6), p = { w, h, x, y, d, turn, v, k: 0, kind: 'spiral' }, l = route(p, 'spiral'), dir = i => l[i + 1] ? [l[i + 1][0] - l[i][0], l[i + 1][1] - l[i][1]].join() : '', bend = range(l.length - 1).filter(i => i && dir(i) !== dir(i - 1)), own = bend.filter(i => i > 2 * (w + h) - 6); if (own.length < 2) return null;
    const i = r.int(own.length - 1), T = own[i + 1] + 1 + r.int(v), k = T - v * n; if (k < 1 || own[i] <= k || T >= l.length || k > 2 * (w + h) - 3) return null; p.k = k;
    return B(r, { level, w, h, n, rule: ['trail', p], keep: true, inks: 'bg', trap: ['wall', 'snake', 'type'], why: `It turns ${SIDES(p)} where the way ends, at a wall or at its own green trail${v > 1 ? ', and goes two cells in every picture' : ''}.`, win: 'Round and round, always further in.' });
  });
  const FLY = { 2: ['10', '01'], 3: ['100', '010', '001'], 4: ['1000', '0100', '0010', '0001'], 5: ['110', '011', '101'] };
  const flies = until(200, (r, level) => {
    const w = 4, h = r.pick([3, 4]), c = r.pick(C3), kinds = { 5: [2, 3, 3], 6: [2, 3, 3, 4], 7: [2, 3, 4, 4], 8: [2, 3, 5, 5] }[level], cells = r.sample(range(w * h), kinds.length), f = r.shuffle(kinds).map((k, i) => [cells[i] % w, Math.floor(cells[i] / w), r.pick(FLY[k])]), n = level === 7 ? 6 : 5; if (f.some((a, i) => f.some((b, j) => j < i && Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) < 2)) || new Set(f.map(q => q[2])).size < f.length - (level === 5 ? 1 : 0)) return null;
    for (const [, , t] of f) { const h_ = range(n).map(i => t[i % t.length]); if (h_.filter(x => x === '1').length < 2) return null; for (let q = 1; q < 6; q++) if (h_.every((x, i) => i < q || x === h_[i - q]) && h_[n % q] !== t[n % t.length] && q < 5) return null; } if (range(n).filter(i => !f.some(([, , t]) => t[i % t.length] === '1')).length > 1) return null;
    const lit = f.filter(([, , t]) => t[n % t.length] === '1').length; if (!lit || lit === f.length) return null;
    return B(r, { level, w, h, n, rule: ['flies', { f, c }], inks: c, trap: r.shuffle(['again2', 'again3', 'again4', 'all']), needs: false, why: `Follow one place at a time: each blinks in its own time. In picture ${n + 1} ${lit === 1 ? 'only one of them is' : `${num(lit)} of the ${num(f.length)} are`} lit.`, win: 'Each of them has its own clock.' });
  });
  const moth = until(300, (r, level) => {
    const w = 5, h = r.pick([4, 5]), S4 = ['right', 'left', 'top', 'bottom'], n = 6, lag = 1, seq = range(n + 1).map(() => r.pick(S4)), who = [{ c: 'b', x: r.int(w), y: r.int(h), sg: 1 }]; if (level > 6) who.push({ c: 'o', x: r.int(w), y: r.int(h), sg: -1 }); let lamp = seq, T = n; if (level === 8) { lamp = r.sample(S4, 3); T = n + 1; }
    const p = { who, lamp, lag, w, h }, f = R.moth(p)[0], all = [f.first()]; for (let i = 1; i <= T; i++) all.push(f.next(all[i - 1], i)); if (all.some(s => s.length > 1 && s[0].x === s[1].x && s[0].y === s[1].y)) return null; const same = (a, b) => a.x === b.x && a.y === b.y, rest = (i, k) => same(all[i][k], all[i - 1][k]); if (range(n - 1).some(i => who.every((_, k) => rest(i + 1, k))) || rest(T, 0) && who.length === 1) return null; if (level === 6 && new Set(lamp.slice(0, n - 1)).size < 3 || level < 8 && lamp[n - 1] === lamp[n - 2]) return null; if (level === 7 && !who.some((_, k) => rest(T, k))) return null; if (level > 6 && !who.some((_, k) => range(n - 1).some(i => rest(i + 1, k)))) return null;
    return B(r, { level, w, h, n, steps: level === 8 ? skip(n) : two(n), rule: ['moth', p], one: 'each', inks: who.map(q => q.c).join(''), lamp: i => lamp[i % lamp.length], ask: level === 8 ? `${LONG}${T + 1} look like?` : undefined, trap: ['every', 'on', 'from', 'jump'], lazy: level === 6 ? 'all one on' : undefined, why: level === 6 ? 'From picture to picture it goes one step towards the lamp it has just seen.' : level === 7 ? 'Blue goes one step towards the lamp it has just seen, orange one step away. A wall holds them.' : 'The three lamps come again in the same order. Blue goes towards the lamp it has just seen, orange away from it.', win: level === 6 ? 'Wherever the light is, there it goes.' : 'One loves the light, the other runs from it.' });
  });
  const snake = until(200, (r, level) => {
    const w = r.range(4, 6), h = r.range(4, 5), n = 5, N = 2 * (w + h) - 4, d = r.pick([1, -1]), len = r.range(2, 3), k = r.int(N) + N, steps = level === 7 ? skip(n) : two(n), T = steps[n], ap = [k + r.range(1, 3), k + T - (level === 7 ? r.int(2) : 0)]; if (ap[1] - ap[0] < 2 || T + len + 3 > N) return null;
    return B(r, { level, w, h, n, steps, rule: ['snake', { w, h, d, k, len, ap }], keep: true, inks: 'gbo', ask: level === 7 ? `${LONG}${T + 1} look like?` : undefined, trap: ['same', 'late'], why: `The green head goes on along the wall. When it eats an apple, the tail stays where it is for that step: one longer.`, win: 'Yum. One longer for every apple.' });
  });
  /** Where the film ends if somebody thinks that it runs to and fro: F the pictures as texts, T the asked one. null if no picture says so, or one speaks against it. */
  const backwards = (F, T) => { const t = range(F.length).findIndex(j => j && j + 1 < F.length && F[j - 1] === F[j + 1]), at = i => { const k = i % (2 * t); return F[k > t ? 2 * t - k : k]; }; return t > 0 && F.every((f, i) => f === at(i)) ? at(T) : null; };
  const cradle = until(900, (r, level) => {
    const w = r.range(5, 7), n = r.range(4, 6), k = level === 7 ? 1 : level === 8 ? 2 : r.range(1, 2), cs = r.sample(C3, k + 1), a = r.range(1, w - 1 - k), l = range(k).map(i => ({ c: cs[i], x: a + i, v: 0 })), x = r.int(w), v = r.pick([1, -1]); if (x >= a && x < a + k) return null; l.push({ c: cs[k], x, v }); const p = { l, w }, steps = level === 9 ? skip(n) : two(n), T = steps[n], f = R.rail(p)[0]; let s = f.first(), hit = [], who = l.findIndex(q => q.v); const seen = [s.map(q => q.x).join()]; for (let i = 1; i <= T; i++) { s = f.next(s); if (!s) return null; seen.push(s.map(q => q.x).join()); const m = s.findIndex(q => q.v); if (m !== who) { hit.push(i); who = m; } } if (hit.length < 2 || hit[hit.length - 1] < n && (level < 9 || r.chance(0.7)) || hit[0] >= n || hit[0] < 2 || [0, 1].some(j => seen[T] === seen[j]) && r.chance(level < 9 ? 0.4 : 0.75)) return null; const fro = backwards(seen.slice(0, n), T); if (fro !== null && fro !== seen[T]) return null;      // one is seen moving, then the hit is seen
   
    return B(r, { level, w, h: 1, n, steps, rule: ['rail', p], one: 'each', inks: cs.join(''), over: true, ask: level === 9 ? `${LONG}${T + 1} look like?` : undefined, trap: ['push', 'bounce', 'through'], why: k === 1 ? 'The one that hits stops dead, and the other one takes over its way.' : 'The one that hits stops dead, the middle one stays, and the last one takes over its way.', win: 'Click! One stops, another one goes.' });
  });
  const mould = until(200, (r, level) => {
    const w = r.range(5, 6), h = r.range(5, 6), s = [place(r, w, h)], full = level === 8 ? 2 : 3; while (s.length < full) { const [x, y] = r.pick(s), [a, b] = r.pick(DIR), q = [x + a, y + b]; if (q[0] < 0 || q[1] < 0 || q[0] >= w || q[1] >= h || s.some(z => z[0] === q[0] && z[1] === q[1])) return null; s.push(q); } if (level === 10) { const q = place(r, w, h); if (s.some(z => Math.abs(q[0] - z[0]) + Math.abs(q[1] - z[1]) < 3)) return null; s.push(q); } const n = 4, steps = two(n);
    return B(r, { level, w, h, n, steps, rule: ['mould', { s, w, h }], keep: true, inks: 'g', most: 9, trap: ['any', 'few', 'arms'], why: 'A cell fills up if exactly one of its four neighbours is full. Two are too many.', win: level === 8 ? 'One neighbour is right, two are too many.' : 'It leaves holes where two arms meet.' });
  });
  const ROUND = { id: 'round', holds: [1, 1, 0, 0], breaks: { 2: 'Some steps are left over at the end.', 3: 'No round here has seven steps.' } };
  const sentry = until(200, (r, level) => {
    const [w, h] = { 6: [4, 4], 7: [5, 4], 8: [5, 5], 9: [6, 5] }[level], lap = 2 * (w + h) - 4, sides = lap + 4, m = [{ c: 'b', k: r.int(lap), d: r.pick([1, -1]) }]; if (level === 9) m.push({ c: 'o', k: mod(m[0].k + r.range(3, lap - 3), lap), d: -m[0].d }); const far = level === 8 ? r.range(61, 110) : level === 9 ? r.range(40, 70) : r.range(2 * lap + 5, 3 * lap + 9), later = r.range(sides + 1, sides + lap - 1), steps = [0, 1, 2, 3, later, far]; if (later >= far - 3) return null; const turned = range(2).some(i => { const [x, y] = RING(w, h)[mod(m[0].k + m[0].d * (i + 1), lap)]; return x % (w - 1) === 0 && y % (h - 1) === 0; }); if (!turned) return null; const left = far % lap; if (left < 2 || left > lap - 2) return null; if (level === 9 && [later, far].some(i => mod(m[0].k + m[0].d * i, lap) === mod(m[1].k + m[1].d * i, lap))) return null;
    return B(r, { level, w, h, n: 5, steps, far: true, rule: ['guard', { m, w, h }], one: level === 9 ? 'each' : 'single', inks: m.map(q => q.c).join(''), ask: level === 9 ? `Two guards walk round the edge. Where are they after ${far} steps?` : `A guard walks round the edge. Where is it after ${far} steps?`, trap: ['sides', 'short', 'cells'], law: {}, why: `Every corner belongs to two sides, so once round takes ${lap} steps, not ${sides}. ${far} steps are ${num(Math.floor(far / lap))} times round and ${left} more.`, win: `${cap(num(Math.floor(far / lap)))} times round, and ${left} steps more.` });
  });
  const twoballs = until(300, (r, level) => {
    const w = level === 11 ? 6 : 5, ws = level === 9 ? [4, 5] : level === 10 ? [5, 3] : r.pick([[6, 4], [6, 5], [4, 6]]), cs = r.sample(C3, 2), b = ws.map((k, i) => ({ c: cs[i], y: i, w: k, x: level === 9 ? 0 : r.int(k), d: 1 })), laps = ws.map(k => 2 * k - 2); if (level > 9) for (const q of b) { if (q.x === q.w - 1) q.d = -1; else if (q.x) q.d = r.pick([1, -1]); } const far = r.range(19, 60), later = r.range(7, 13), steps = [0, 1, 2, 3, later, far]; if (laps.some(l => far % l === 0) || far % (laps[0] * laps[1] / gcd(...laps)) < 5) return null;
    return B(r, { level, w, h: 2, n: 5, steps, far: true, rule: ['swing', { b, w, h: 2 }], one: 'each', inks: cs.join(''), ask: `To and fro, black is a wall. Where are they after ${far} steps?`, trap: r.shuffle(['wide', 'one', 'few']), law: {}, why: `${b.map((q, i) => `${i ? NAME[q.c] : ALL[q.c]} is back after ${num(laps[i])} steps`).join(', ')}. What is left of ${far}: ${far % laps[0]} for ${NAME[cs[0]]}, ${far % laps[1]} for ${NAME[cs[1]]}.`, win: 'Each round counted on its own.' });
  });
  const spiralfar = until(200, (r, level) => {
    const [w, h] = { 9: [5, 5], 10: [6, 5], 11: [6, 6] }[level], d = r.int(4), turn = r.pick([1, -1]), side = DIR[mod(d + turn, 4)], x = DIR[d][0] ? DIR[d][0] > 0 ? 0 : w - 1 : side[0] > 0 ? 0 : w - 1, y = DIR[d][1] ? DIR[d][1] > 0 ? 0 : h - 1 : side[1] > 0 ? 0 : h - 1, lap = 2 * (w + h) - 4, p = { w, h, x, y, d, turn }, later = lap + r.range(1, 2), far = r.range(lap + 3, w * h - 2), steps = [0, 1, 2, 3, later, far];
    return B(r, { level, w, h, n: 5, steps, far: true, rule: ['spiral', p], one: 'single', inks: 'b', only: 'b', ask: `Where is the blue one after ${far} steps?`, trap: ['lap', 'five'], why: `The first round takes ${lap} steps. The next one runs inside the green trail, so it is shorter. Count on along the trail.`, win: 'Every round is shorter than the one before.' });
  });
  const drum = until(200, (r, level) => {
    const n = level > 10 ? 5 : 4, k = level === 9 ? 4 : level === 10 ? 5 : r.range(5, 6), t = r.pick([1, -1]), cs = r.sample(C3, level === 9 ? 2 : 3), s = [], high = Array(n).fill(0); for (let i = 0; i < k; i++) { const x = r.int(n); if (high[x] >= n - 1) return null; s.push([x, n - 1 - high[x]++, i < cs.length ? cs[i] : r.pick(cs)]); } const N = level === 9 ? 3 : 4, steps = level === 12 ? skip(N) : two(N), T = steps[N];
    return B(r, { level, w: n, h: n, n: N, steps, rule: ['drum', { s, t, n }], inks: C3.filter(c => cs.includes(c)).join(''), ask: level === 12 ? `${LONG}${T + 1} look like?` : undefined, trap: ['turn', 'other', 'half'], why: `The drum turns a quarter to the ${WAY(t)}, and what is loose falls down. Turn it in your head first, then let it fall.`, win: 'Rumble. A quarter turn, and everything drops.' });
  });
  const record = until(400, (r, level) => {
    const n = level === 12 ? 5 : 4, t = r.pick([1, -1]), N = 3, steps = level === 12 ? skip(N) : two(N), T = steps[N], m = (() => { let q = [[0, 0, 'o'], r.pick([[0, 1, 'o'], [1, 0, 'o']])].map(([x, y, c]) => ({ x, y, c })); for (let k = r.int(4); k > 0; k--) q = spin(q, 1, n); return q.map(z => [z.x, z.y, z.c]); })(), start = () => { const [dx, dy] = r.pick(level === 10 ? DIR : DIR.concat([[1, 1], [1, -1], [-1, 1]])), x = r.int(n), y = r.int(n); return { x, y, dx, dy }; }, who = range(level === 10 ? 1 : 2).map(i => Object.assign({ c: 'bg'[i] }, start())); for (const q of who) if ([1, T].some(i => q.x + q.dx * i < 0 || q.y + q.dy * i < 0 || q.x + q.dx * i >= n || q.y + q.dy * i >= n)) return null;
    for (let i = 0; i <= T; i++) { const l = m.map(q => q[0] + ',' + q[1]).concat(who.map(q => (q.x + q.dx * i) + ',' + (q.y + q.dy * i))); if (new Set(l).size < l.length) return null; }
    return B(r, { level, w: n, h: n, n: N, steps, rule: ['record', { m, who, t, n }], inks: level === 10 ? 'ob' : 'obg', ask: level === 12 ? `${LONG}${T + 1} look like?` : undefined, trap: ['turns', 'walks', 'lies'], why: `Everything turns a quarter to the ${WAY(t)} each time. On the record ${who.length > 1 ? 'blue and green go' : 'blue goes'} one cell on, always in the same direction.`, win: who.length > 1 ? 'Two walkers on a turning record.' : 'A fly on a turning record.' });
  });
  const tumble = until(200, (r, level) => {
    const d = r.pick([1, -1]), i = r.int(8), N = 4, steps = level === 12 ? skip(N) : two(N), T = steps[N], at = j => mod(i + d * j, 8), corner = j => [0, 2, 4, 6].includes(at(j)), cs = r.sample(C3, level === 10 ? 2 : 3), cells = r.shuffle([[0, 0], [1, 0], [0, 1], [1, 1]]).slice(0, 3), s = cells.map(([x, y], j) => [x, y, cs[j] || cs[r.int(cs.length)]]); if (level === 10 && corner(T - 1) || level === 11 && !corner(T - 1)) return null;      // at height 11 it has turned one corner and comes to the next
    return B(r, { level, w: 6, h: 6, n: N, steps, rule: ['stone', { s, i, d }], inks: C3.filter(c => cs.includes(c)).join(''), ask: level === 12 ? `${LONG}${T + 1} look like?` : undefined, trap: ['slide', 'corner', 'over', 'other'], why: `It doesn’t slide, it rolls along the walls: every step tips it over by a quarter turn to the ${WAY(d)}, in the corners too.`, win: 'Thump, thump, thump, round the room.' });
  });

  P.ideas = [
    { id: 'ball', lv: [1, 3], say: 'At the wall it turns back, and one of the two has already shown it.', draw: ball },
    { id: 'worm', lv: [1, 2], say: 'Front, back, front, back: two steps take turns, and so it gets along.', draw: worm },
    { id: 'tunnel', lv: [1, 3], say: 'What you can’t see goes on all the same, and comes out in the same order.', draw: tunnel },
    { id: 'mower', lv: [2, 4], say: 'To and fro, row after row: at the wall one step over, then back.', draw: mower },
    { id: 'drip', lv: [2, 3], say: 'It falls until something is in the way, and then the next one comes.', draw: drip },
    { id: 'diagonal', lv: [3, 5], say: 'A slanting way has two parts, and a wall turns only one of them.', draw: diagonal },
    { id: 'sundial', lv: [3, 4], say: 'It has nothing to do with the picture before: the lamp says where the shadow falls.', draw: sundial },
    { id: 'ripple', lv: [4, 6], say: 'A ring grows on every side, also where the wall cuts it off.', draw: ripple },
    { id: 'hide', lv: [5, 7], say: 'Two things in one place look like one. Each goes on as if it were alone.', draw: hide },
    { id: 'spiral', lv: [5, 7], say: 'Its own trail is a wall, too.', draw: spiral },
    { id: 'fireflies', lv: [5, 8], say: 'Don’t look at the whole picture: follow one place at a time.', draw: flies },
    { id: 'moth', lv: [6, 8], say: 'It has no plan of its own: something outside says where it goes.', draw: moth },
    { id: 'snake', lv: [6, 7], say: 'Longer means that the tail stays where it is for one step.', draw: snake },
    { id: 'sentry', lv: [6, 6], say: 'Full rounds change nothing, but count the round itself: every corner belongs to two sides.', law: ROUND, draw: sentry },
    { id: 'cradle', lv: [7, 9], say: 'The one that hits stops, and its push goes on in another one.', draw: cradle },
    { id: 'mould', lv: [8, 10], say: 'Exactly one neighbour: where two arms meet, a hole stays.', draw: mould },
    { id: 'spiralfar', lv: [9, 9], say: 'It looks like the same round again, but every round is shorter, so here nothing can be taken away.', draw: spiralfar },
    { id: 'twoballs', lv: [9, 11], say: 'Two that go round at once: count the rounds of each one alone.', law: { id: 'round', holds: [1, 1, 0, 0], breaks: { 2: 'Some steps are left over for each of them.', 3: 'No round here has seven steps.' } }, draw: twoballs },
    { id: 'drum', lv: [9, 12], say: 'Two things in every step, one after the other: it turns, then it falls.', draw: drum },
    { id: 'record', lv: [10, 12], say: 'Take the turning out first, and what is left is a simple walk.', draw: record },
    { id: 'tumble', lv: [10, 12], say: 'What rolls comes further and turns, both at once.', draw: tumble }
  ];

  /* ---------- the first puzzles: they only show the hand ---------- */
  const guided = (w, h, n, rule, o) => { const D = { w, h, steps: two(n), rule, only: null, far: false }, t = R[rule[0]](rule[1], D)[0], l = [t.first(D)]; for (let i = 1; i <= n; i++) l.push(t.next(l[i - 1], i, () => null)); const f = l.map(x => P.text(P.paint(x, w, h), w)); return Object.assign({ ask: 'What does the next picture look like?', level: 1, retry: true, answer: f[n] }, { guide: o.guide, data: { w, h, f: f.slice(0, n), steps: two(n), far: false, inks: o.inks, one: o.one || null, may: false, keep: !!o.keep, only: null, lamp: null, rule, door: null, why: o.why, win: o.win } }); };
  P.controls = () => guided(4, 3, 3, ['walls', { w: 4, h: 3, s: [{ c: 'b', x: 0, y: 0, dx: 1, dy: 0 }, { c: 'o', x: 3, y: 2, dx: -1, dy: 0 }] }], { inks: 'bo', one: 'each', why: 'Blue goes one cell to the right each time, orange one cell to the left.', win: 'Each goes on its way.',
    guide: [{ say: 'The small pictures are a film. Tap Play to see it move.', at: 'film' }, { say: 'Blue goes one cell to the right each time. Tap its next cell.', at: 'c3' }, { say: 'Now orange is in your hand. It goes to the left: tap its next cell.', at: 'c8' }, { say: 'Both are in. Tap Check.', at: 'main' }] });
  const paint = () => guided(4, 3, 3, ['trail', { w: 4, h: 3, x: 0, y: 0, d: 0, turn: 1, v: 1, k: 0, kind: 'snake' }], { inks: 'bg', keep: true, why: 'Blue goes one cell to the right each time and leaves green behind.', win: 'Blue goes on, and green stays behind.',
    guide: [{ say: 'This one begins as a copy of the last picture. Tap where blue goes next.', at: 'c3' }, { say: 'What it left is green. Pick green.', at: 'ig' }, { say: 'Tap the cell that blue has left.', at: 'c2' }, { say: 'Done. A second tap on a cell would empty it. Tap Check.', at: 'main' }] });
  paint.once = 'paint'; for (const id of ['worm', 'mower', 'drip', 'spiral', 'snake', 'mould']) P.script['first_' + id] = paint;

  /* ---------- Show me, and what decided it ---------- */
  const count_ = t => t.split(/\s+/).length, short = l => l.find(t => count_(t) <= 16);
  const quick = it => { if (!it.trap) return null; const q = P.reason(it, it.trap.answer); return q.end === 'breaks' ? { at: 'f' + q.q.stop.j, say: cap(q.q.r.say), where: P.named(P.data(it), q.q.stop.j) } : null; };
  TR.helps['sequence.grids'] = {
    ask: 'fits', kind: 'Say what happens from picture to picture. Is it so every time?',
    where(it) {
      const q = quick(it), D = P.data(it); if (q) return { at: q.at, say: short([`“${q.say}”? Look at ${q.where.toLowerCase()}.`, `The first rule that comes to mind breaks in ${q.where.toLowerCase()}.`]) };
      const i = D.F[0].findIndex(v => v > 0 && v < 4); return { at: 'f0', say: `Follow one cell only: row ${Math.floor(i / D.w) + 1}, cell ${i % D.w + 1}. What happens there?` };
    },
    decided(it) { const q = quick(it); return q && { at: q.at, say: short([`“${q.say}” breaks in this picture.`, 'The first rule that comes to mind breaks in this picture.']) }; }
  };
})();
