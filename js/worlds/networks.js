/* World Networks: points and the lines between them. Only who is joined to whom counts. Where a point is drawn means nothing, and the puzzles use exactly that.

   A network g is plain JSON:   { n: how many points, e: [[a, b, kind], …], look: [0|1, …] }      points are 0 … n − 1 · kind left out: a plain line, 1 one way from a to b, 2 thick, 3 wavy · look (may be left out): dark or lit
   A drawing d is plain JSON:   { s: [columns, rows, bend], at: [field, …] }      every point stands in a field of its own on a lattice that nobody sees and that is bent a little, so that it looks drawn by hand

   Reading      map(g)               { near, out, into: a list for every point, kind(a, b): undefined no line, 0, 1 from a to b, -1 from b to a, 2, 3 }
                far(g, p, arrows)    how many lines it is to every point (-1: no way)            way(g, a, b, arrows)   one shortest way, both ends included
                rules                the eighteen elementary rules { say: one sentence, f }: spread far count end fall two most sprout hang friends walk ring one triangle bridge parts teams same
   Matching     same(a, b, p, q)     every point of a gets a partner in b so that all lines, their kinds and all looks agree (and p gets q): [partner, …] or null
                twins(a, p, b)       the points of b that play the part of p: nobody can tell them apart          tints(nets, rounds)   numbers: equal if nothing within so many lines tells two points apart
                make(r, n, m, most)  a random network in one piece with m lines and at most `most` lines at a point          mix(r, g)   the same network with its points numbered anew: { g, to: [new number of every point] }
   Drawing      lay(r, g, o)         a drawing that can be read, or null. o: { s: [columns, rows], cross: crossings at most, full: it reaches all four sides, bend, want(at, anchors) → faults }.
                                     It refuses a line that passes close to a point it doesn't end in, lines that leave a point side by side, and crossings that are flat or near a point; on every shape of screen (see BEND, LIMIT)
                fit(d, w, h, o)      where everything stands in a box of px: { x, y, u: size of a point, t: room for a finger, f: a field, w, h, turn }. The lattice lies on its side where that gives more room. o: { turn, whole, most }
                share(w, h, s, k, gap, turn)  k drawings on one plate, side by side or one below the other: { boxes: [[x, y, w, h], …], turn }
                lines(g, f, cls)     svg with all lines; cls(k) → classes of line k: on, ok, bad, dim, new, gone, a, b. Where two lines cross, one of them has a gap. Arrow heads stand near the middle
                tags(g, f, text, cls)   a small sign on every line
                flow(g, from, to, cls)   the same lines on their way from one drawing to another, .9 s, together with point({ from })          point(f, i, o)   one point: { id, at, do, label, cls, in, tag, from }
                mover(f, i, key, html, o)   a thing that stands on point i and glides when the html changes          perch(g, f, p, z, taken)   where it covers no arrow head          heads(g, f)   where the arrow heads are
                ways(g, f)           how well it can be read, in px and degrees: { line, disc, angle, cross, knot, n }
                thing(name, s)       cat, train, hare, bubble … or one of the things of world Numbers          thumb(g, f, cls)   small svg
   Taps, keys   next(f, i, key)      the point an arrow key goes to: the nearest one that way          keys(f, id, on, may)   a map for the place: arrows move the focus, 1 to 9 tap in reading order
   Words        words(g, name, o)    all lines as text for a screen reader          order(f)   the points in reading order          list(l)   “a, b and c”

   Every class starts with net-. Nothing here knows a puzzle. */
(function () {
  'use strict';
  const TR = globalThis.TR, W = TR.worlds.networks = {}, TAU = 2 * Math.PI, f1 = x => Math.round(x * 10) / 10, all = n => Array.from({ length: n }, (_, i) => i), hyp = Math.hypot;
  W.list = l => l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' and ' + l[l.length - 1];

  /* ---------- reading ---------- */
  const maps = new WeakMap();
  const map = W.map = g => {
    let m = maps.get(g); if (m) return m; const near = all(g.n).map(() => []), out = all(g.n).map(() => []), into = all(g.n).map(() => []), K = {};
    g.e.forEach(([a, b, k]) => { near[a].push(b); near[b].push(a); out[a].push(b); into[b].push(a); if (k !== 1) { out[b].push(a); into[a].push(b); } K[a * 32 + b] = k || 0; K[b * 32 + a] = k === 1 ? -1 : k || 0; });
    for (const l of [...near, ...out, ...into]) l.sort((x, y) => x - y);
    m = { near, out, into, kind: (a, b) => K[a * 32 + b] }; maps.set(g, m); return m;
  };
  const far = W.far = (g, p, arrows) => { const l = arrows ? map(g).out : map(g).near, d = Array(g.n).fill(-1), q = [p]; d[p] = 0; for (const x of q) for (const y of l[x]) if (d[y] < 0) { d[y] = d[x] + 1; q.push(y); } return d; };
  W.way = (g, a, b, arrows) => { const d = W.far(g, a, arrows), back = arrows ? map(g).into : map(g).near, l = [b]; if (d[b] < 0) return null; while (l[0] !== a) l.unshift(back[l[0]].find(x => d[x] === d[l[0]] - 1)); return l; };
  /** The number of the line between two points, or -1. */
  const line = W.line = (g, a, b) => g.e.findIndex(([x, y]) => (x === a && y === b) || (x === b && y === a));
  const pieces = (g, skip) => { const seen = new Set(skip === undefined ? [] : [].concat(skip)), l = []; for (let p = 0; p < g.n; p++) if (!seen.has(p)) { const q = [p]; seen.add(p); for (const x of q) for (const y of map(g).near[x]) if (!seen.has(y)) { seen.add(y); q.push(y); } l.push(q.sort((x, y) => x - y)); } return l; };

  /* ---------- the eighteen elementary rules, each with one sentence. `has` is a list with something true for every point that has it ---------- */
  const every = (g, f) => all(g.n).filter(f), told = (g, has, p) => map(g).into[p].filter(q => has[q]).length;
  W.rules = {
    spread: { say: 'What one point has, all its neighbours have a step later.', f: (g, has) => every(g, p => !has[p] && told(g, has, p) > 0) },
    far: { say: 'How far apart two points are is the fewest lines between them.', f: (g, a, b) => far(g, a)[b] },
    count: { say: 'A point is worth as many lines as end in it.', f: (g, p) => map(g).near[p].length },
    end: { say: 'A point with one line is a dead end.', f: g => every(g, p => map(g).near[p].length === 1) },
    fall: { say: 'All dead ends go at the same moment. Then one counts again.', f: (g, left) => every(g, p => left[p] && map(g).near[p].filter(q => left[q]).length < 2) },
    two: { say: 'A point changes when at least two neighbours have changed.', f: (g, has, k) => every(g, p => !has[p] && told(g, has, p) >= (k || 2)) },
    most: { say: 'A point takes the look most of its neighbours have. A tie keeps it.', f: (g, look) => look.map((x, p) => { const l = map(g).near[p], k = l.filter(q => look[q]).length * 2 - l.length; return k > 0 ? 1 : k < 0 ? 0 : x; }) },
    sprout: { say: 'Every dead end gets a new point.', f: g => { const l = W.rules.end.f(g); return { n: g.n + l.length, e: g.e.concat(l.map((p, i) => [p, g.n + i])) }; } },
    hang: { say: 'The newcomer hangs on the oldest point that still has room.', f: (hosts, k, room) => all(k).find(p => hosts.filter((h, i) => i && i < k && h === p).length < room) },
    friends: { say: 'Two points with a common neighbour get a line.', f: g => { const l = []; for (let a = 0; a < g.n; a++) for (let b = a + 1; b < g.n; b++) if (map(g).kind(a, b) === undefined && map(g).near[a].some(x => map(g).near[b].includes(x))) l.push([a, b]); return l; } },
    walk: { say: 'Go to a point not seen yet. If none is left, go back the way you came.', f: (g, way) => { const p = way[way.length - 1], l = map(g).out[p].filter(q => !way.includes(q)); return l.length ? l : [way[way.indexOf(p) - 1]].filter(x => x !== undefined); } },
    ring: { say: 'Along arrows a tail leads into a ring, and the ring never ends.', f: (g, p) => { const l = [p]; let q = map(g).out[p][0]; while (!l.includes(q)) { l.push(q); q = map(g).out[q][0]; } return { tail: l.slice(0, l.indexOf(q)), ring: l.slice(l.indexOf(q)) }; } },
    one: { say: 'A point passes things on to one neighbour a step.', f: (g, has) => { const new_ = [], l = []; for (let p = 0; p < g.n; p++) if (has[p]) { const q = map(g).out[p].find(x => !has[x] && !new_.includes(x)); if (q !== undefined) { new_.push(q); l.push([p, q]); } } return l; } },
    triangle: { say: 'Three points, each joined to both others.', f: (g, p) => { const l = map(g).near[p], o = []; l.forEach((a, i) => l.slice(i + 1).forEach(b => { if (map(g).kind(a, b) !== undefined) o.push([p, a, b]); })); return o; } },
    bridge: { say: 'A line whose loss leaves two parts.', f: g => all(g.e.length).filter(k => pieces({ n: g.n, e: g.e.filter((_, i) => i !== k) }).length > pieces(g).length) },
    parts: { say: 'Points belong together if lines lead from one to the other.', f: pieces },
    teams: { say: 'Points can be split so that every line joins the two teams.', f: g => { const t = Array(g.n).fill(-1); for (let s = 0; s < g.n; s++) if (t[s] < 0) { t[s] = 0; const q = [s]; for (const x of q) for (const y of map(g).near[x]) if (t[y] < 0) { t[y] = 1 - t[x]; q.push(y); } else if (t[y] === t[x]) return null; } return t; } },
    same: { say: 'Two drawings are one network if points can be matched line for line.', f: (a, b) => W.same(a, b) }
  };

  /* ---------- matching ---------- */
  /** Numbers for the points of several networks: equal if nothing within `rounds` lines tells two of them apart. */
  const tints = W.tints = (nets, rounds) => {
    let c = nets.map(g => all(g.n).map(p => g.look && g.look[p] ? 1 : 0)); const last = rounds === undefined ? 4 : rounds;
    for (let k = 0; k <= last; k++) {
      const ids = new Map(), next = nets.map((g, i) => { const M = map(g), o = []; for (let p = 0; p < g.n; p++) { const l = M.near[p].map(q => (M.kind(p, q) + 1) * 256 + (k ? c[i][q] : 0)).sort((x, y) => x - y), s = c[i][p] + '|' + l.join(); if (!ids.has(s)) ids.set(s, ids.size); o.push(ids.get(s)); } return o; }); c = next;
    } return c;
  };
  const pairs = new WeakMap(), joint = (a, b) => { let m = pairs.get(a); if (!m) pairs.set(a, m = new WeakMap()); let t = m.get(b); if (!t) m.set(b, t = tints([a, b])); return t; };
  const same = W.same = (a, b, p, q) => {
    if (a.n !== b.n || a.e.length !== b.e.length) return null; const [ca, cb] = joint(a, b), A = map(a), B = map(b), n = a.n, m = Array(n).fill(-1); let used = 0; if (p !== undefined && q !== undefined && ca[p] !== cb[q]) return null;
    const rare = x => ca.reduce((k, c) => k + (c === ca[x]), 0), first = p === undefined ? all(n).reduce((x, y) => rare(y) < rare(x) ? y : x) : p, go = [first]; for (const x of go) for (const y of A.near[x]) if (!go.includes(y)) go.push(y); for (let x = 0; x < n; x++) if (!go.includes(x)) go.push(x);
    const rec = i => { if (i === n) return true; const x = go[i]; for (let y = 0; y < n; y++) { if (used >> y & 1 || ca[x] !== cb[y] || (x === p && q !== undefined && y !== q)) continue; let ok = true; for (let j = 0; j < i && ok; j++) ok = A.kind(x, go[j]) === B.kind(y, m[go[j]]); if (!ok) continue; m[x] = y; used |= 1 << y; if (rec(i + 1)) return true; m[x] = -1; used &= ~(1 << y); } return false; };
    return rec(0) ? m : null;
  };
  W.twins = (a, p, b) => all(b.n).filter(q => same(a, b, p, q));

  /* ---------- making ---------- */
  W.make = (r, n, m, most) => {
    for (let t = 0; t < 60; t++) {
      const M = Array(n).fill(0), deg = Array(n).fill(0), e = [], p = r.shuffle(all(n)), add = (a, b) => { if (a === b || M[a] >> b & 1 || deg[a] >= most || deg[b] >= most) return false; M[a] |= 1 << b; M[b] |= 1 << a; deg[a]++; deg[b]++; e.push(a < b ? [a, b] : [b, a]); return true; };
      for (let i = 1; i < n; i++) for (let j = 0; j < 40 && !add(p[i], p[r.int(i)]); j++); if (e.length < n - 1) continue;
      for (let j = 0; e.length < m && j < 160; j++) add(r.int(n), r.int(n)); if (e.length === m) return { n, e };
    } return null;
  };
  /** The same network, its points numbered anew. */
  W.mix = (r, g) => { const to = r.shuffle(all(g.n)), e = r.shuffle(g.e).map(([a, b, k]) => { const [x, y] = [to[a], to[b]], t = k === 1 || x < y ? [x, y] : [y, x]; return k ? t.concat(k) : t; }), o = { n: g.n, e }; if (g.look) { o.look = []; to.forEach((x, p) => { o.look[x] = g.look[p]; }); } return { g: o, to }; };

  /* ---------- the lattice: what can be read and what can't ----------
     Lengths are in fields. A drawing is stretched to its box, so every test is made for five shapes of a field, from 2 : 3 to 3 : 2.
     Smallest field on any screen: 46 px, so 0.4 of a field is 18 px from the middle of a point: its edge is 11 px away from there. */
  const SHAPES = [0.67, 0.82, 1, 1.22, 1.5].map(q => q >= 1 ? [q, 1] : [1, 1 / q]), LIMIT = W.LIMIT = { line: 0.4, angle: 17, cross: 32, own: 0.46, two: 0.34 };
  const BEND = W.BEND = [[0, 0, 0], [0.12, 0, 0], [0.12, 0.37, 0.62], [0.12, 0.71, 0.23], [0.12, 0.18, 0.81], [0.12, 0.55, 0.09], [0.12, 0.89, 0.34]];
  const grids = {};
  /** The middle of every field, in fields. */
  const anchors = W.anchors = s => grid(s).P;
  function grid(s) {
    const key = s.join(), have = grids[key]; if (have) return have; const [C, R, b] = s, [a, p, q] = BEND[b], F = C * R, P = [];
    for (let y = 0; y < R; y++) for (let x = 0; x < C; x++) P.push([x + 0.5 + a * Math.sin(TAU * (y * 0.37 + p)), y + 0.5 + a * Math.sin(TAU * (x * 0.31 + q))]);
    return grids[key] = { F, P, Q: SHAPES.map(([sx, sy]) => P.map(([x, y]) => [x * sx, y * sy])), near: new Uint8Array(F * F * F), angle: new Uint8Array(F * F * F), cross: new Uint8Array(F * F * F * F) };
  }
  /* Each of the three is worked out when it is asked for the first time and kept: 1 fine, 2 bad; for two lines 1 they don't cross, 2 they cross and one sees it, 3 bad. */
  const passes = (T, a, b, c) => { const k = ((a < b ? a * T.F + b : b * T.F + a)) * T.F + c; let v = T.near[k]; if (v) return v; v = 1; for (const Q of T.Q) { const [ax, ay] = Q[a], [bx, by] = Q[b], [cx, cy] = Q[c], dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((cx - ax) * dx + (cy - ay) * dy) / (dx * dx + dy * dy))); if (hyp(cx - ax - t * dx, cy - ay - t * dy) < LIMIT.line) { v = 2; break; } } return T.near[k] = v; };
  const beside = (T, a, b, c) => { const k = (a * T.F + Math.min(b, c)) * T.F + Math.max(b, c); let v = T.angle[k]; if (v) return v; v = 1; for (const Q of T.Q) { const x1 = Q[b][0] - Q[a][0], y1 = Q[b][1] - Q[a][1], x2 = Q[c][0] - Q[a][0], y2 = Q[c][1] - Q[a][1]; if (Math.abs(Math.atan2(x1 * y2 - x2 * y1, x1 * x2 + y1 * y2)) * 360 / TAU < LIMIT.angle) { v = 2; break; } } return T.angle[k] = v; };
  function meet(A, B, C, D) {
    const ux = B[0] - A[0], uy = B[1] - A[1], vx = D[0] - C[0], vy = D[1] - C[1], z = ux * vy - uy * vx; if (Math.abs(z) < 1e-9) return null;
    const s = ((C[0] - A[0]) * vy - (C[1] - A[1]) * vx) / z, t = ((C[0] - A[0]) * uy - (C[1] - A[1]) * ux) / z; if (s <= 0 || s >= 1 || t <= 0 || t >= 1) return null;
    const L = hyp(ux, uy), M = hyp(vx, vy); return { s, t, x: A[0] + s * ux, y: A[1] + s * uy, sin: Math.min(1, Math.abs(z) / L / M), end: Math.min(s * L, (1 - s) * L, t * M, (1 - t) * M) };
  }
  const crosses = (T, a, b, c, d) => { if (a > b) [a, b] = [b, a]; if (c > d) [c, d] = [d, c]; if (a > c) [a, b, c, d] = [c, d, a, b]; const k = ((a * T.F + b) * T.F + c) * T.F + d; let v = T.cross[k]; if (v) return v; v = 1; for (const Q of T.Q) { const m = meet(Q[a], Q[b], Q[c], Q[d]); if (!m) break; v = 2; if (Math.asin(m.sin) * 360 / TAU < LIMIT.cross || m.end < LIMIT.own) { v = 3; break; } } return T.cross[k] = v; };
  /** Faults of a drawing: 0 if it can be read. */
  function faults(T, g, at, o) {
    const E = g.e, n = g.n; let bad = 0, x = 0;
    for (let i = 0; i < E.length; i++) {
      const p = E[i][0], q = E[i][1], a = at[p], b = at[q];
      for (let c = 0; c < n; c++) if (c !== p && c !== q && passes(T, a, b, at[c]) === 2) bad += 2;
      for (let j = i + 1; j < E.length; j++) { const u = E[j][0], v = E[j][1]; if (p === u) bad += beside(T, a, b, at[v]) - 1; else if (p === v) bad += beside(T, a, b, at[u]) - 1; else if (q === u) bad += beside(T, b, a, at[v]) - 1; else if (q === v) bad += beside(T, b, a, at[u]) - 1; else { const y = crosses(T, a, b, at[u], at[v]); if (y > 1) { x++; if (y === 3 || (E[i][2] === 3 && E[j][2] === 3)) bad += 2; } } }      // two waves that cross can't be followed
    }
    if (x > o.cross) bad += x - o.cross;
    if (o.full) { const [C, R] = o.s; let l = 1, r = 1, t = 1, u = 1; for (let c = 0; c < n; c++) { const f = at[c], y = Math.floor(f / C), z = f - y * C; if (z === 0) l = 0; if (z === C - 1) r = 0; if (y === 0) t = 0; if (y === R - 1) u = 0; } bad += l + r + t + u; }
    if (o.want) bad += o.want(at, T.P); return bad;
  }
  /** Two crossings on top of each other, or on one line side by side, can't be read either. */
  function knots(T, g, at) { for (const Q of T.Q) { const l = []; for (let i = 0; i < g.e.length; i++) for (let j = i + 1; j < g.e.length; j++) { const [a, b] = g.e[i], [c, d] = g.e[j]; if (a === c || a === d || b === c || b === d) continue; const m = meet(Q[at[a]], Q[at[b]], Q[at[c]], Q[at[d]]); if (m) l.push(m); } for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) if (hyp(l[i].x - l[j].x, l[i].y - l[j].y) < LIMIT.two) return true; } return false; }
  /** An arrow head that has no room beside a crossing on the smallest plate reads as an arrow that ends there. */
  function blunt(T, g, at) { if (!g.e.some(e => e[2] === 1)) return false; for (const Q of T.Q) { const f = { x: at.map(k => Q[k][0] * 46), y: at.map(k => Q[k][1] * 46), u: 21 }; if (heads(g, f).some(h => h && h.room < 12)) return true; } return false; }
  W.lay = function (r, g, o) {
    const [C, R] = o.s, F = C * R; o = Object.assign({ cross: 0 }, o);
    for (let k = 0; k < (o.starts || 14); k++) {
      const b = o.bend !== undefined ? o.bend : 1 + r.int(BEND.length - 1), T = grid([C, R, b]), f = r.shuffle(all(F)), at = f.slice(0, g.n), free = f.slice(g.n); let c = faults(T, g, at, o);
      for (let i = 0; i < 220 && c > 0; i++) {
        const p = r.int(g.n), j = r.int(F - 1), was = at[p]; let q = -1; if (j < free.length) { at[p] = free[j]; free[j] = was; } else { q = (p + 1 + r.int(g.n - 1)) % g.n; at[p] = at[q]; at[q] = was; }
        const d = faults(T, g, at, o); if (d <= c) c = d; else if (q < 0) { free[j] = at[p]; at[p] = was; } else { at[q] = at[p]; at[p] = was; }
      }
      if (c === 0 && !(o.cross > 1 && knots(T, g, at)) && !(o.cross && blunt(T, g, at))) return { s: [C, R, b], at };
    } return null;
  };
  /** Can this drawing be read? For drawings that are made by hand. */
  W.clear = (g, d, cross) => { const T = grid(d.s); return new Set(d.at).size === g.n && !faults(T, g, d.at, { s: d.s, cross: cross || 0 }) && !knots(T, g, d.at); };

  /* ---------- where everything stands on the screen ---------- */
  const MOST = 118;
  /** A field of C × R fields in a box: [width, height], never flatter or steeper than 2 : 3, and whether it lies on its side. */
  const field = (C, R, w, h, turn) => { const one = t => { let x = w / (t ? R : C), y = h / (t ? C : R); x = Math.min(x, 1.5 * y, MOST); y = Math.min(y, 1.5 * x, MOST); return [x, y, t]; }, a = one(false), b = one(true); return turn === true ? b : turn === false ? a : Math.min(b[0], b[1]) > Math.min(a[0], a[1]) + 0.5 ? b : a; };
  W.fit = function (d, w, h, o) {
    o = o || {}; const [C, R] = d.s, P = anchors(d.s); let x0 = 0, x1 = C, y0 = 0, y1 = R;
    if (!o.whole) { const X = d.at.map(k => k % C), Y = d.at.map(k => Math.floor(k / C)); x0 = Math.min(...X); x1 = Math.max(...X) + 1; y0 = Math.min(...Y); y1 = Math.max(...Y) + 1; }      // only the fields that are used, so that a small network is not lost in a corner
    const c = Math.max(o.whole ? 1 : 3, x1 - x0), r = Math.max(o.whole ? 1 : 2, y1 - y0), [fw, fh, turn] = field(c, r, w, h, o.turn), f = Math.min(fw, fh), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, X = [], Y = [];
    for (const k of d.at) { const a = P[k][0] - cx, b = P[k][1] - cy; X.push(f1(w / 2 + (turn ? b : a) * fw)); Y.push(f1(h / 2 + (turn ? a : b) * fh)); }
    const u = Math.round(TR.clamp(f * (o.most ? 0.46 : 0.44), o.small || 21, o.most || 44)); return { x: X, y: Y, u, t: Math.round(TR.clamp(f - 6, 36, 64)), f, w, h, turn };
  };
  /** Several drawings of the same lattice on one plate. gap: px between them, turn: false if they have to stand upright. */
  W.share = function (w, h, s, k, gap, turn) {
    gap = gap === undefined ? 14 : gap; const a = [(w - gap * (k - 1)) / k, h], b = [w, (h - gap * (k - 1)) / k], size = ([x, y]) => { const [p, q] = field(s[0], s[1], x, y, turn); return Math.min(p, q); }, row = size(a) > size(b), [x, y] = row ? a : b;
    return { row, boxes: all(k).map(i => row ? [Math.round(i * (x + gap)), 0, Math.floor(x), Math.floor(y)] : [0, Math.round(i * (y + gap)), Math.floor(x), Math.floor(y)]), turn: field(s[0], s[1], x, y, turn)[2] };
  };

  /* ---------- drawing ---------- */
  const cut = (f, g, i) => { const l = [], [a, b] = g.e[i], A = [f.x[a], f.y[a]], B = [f.x[b], f.y[b]]; g.e.forEach(([c, d], j) => { if (j === i || c === a || c === b || d === a || d === b) return; const m = meet(A, B, [f.x[c], f.y[c]], [f.x[d], f.y[d]]); if (m) l.push({ s: m.s, sin: m.sin, under: j > i, wide: g.e[j][2] === 2 ? 3 : g.e[j][2] === 3 ? 6 : 0 }); }); return l.sort((p, q) => p.s - q.s); };
  /** A wavy piece from A to B. */
  const wave = (ax, ay, bx, by) => { const L = hyp(bx - ax, by - ay), n = Math.max(2, 2 * Math.round(L / 19)), px = -(by - ay) / L * 9.5, py = (bx - ax) / L * 9.5; let s = `M${f1(ax)} ${f1(ay)}`; for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, e = (i + 1) / n, k = i % 2 ? -1 : 1; s += `Q${f1(ax + (bx - ax) * t + px * k)} ${f1(ay + (by - ay) * t + py * k)} ${f1(ax + (bx - ax) * e)} ${f1(ay + (by - ay) * e)}`; } return s; };
  const head = (x, y, a, z) => `<path class="net-h" d="M${z * 0.62} 0L${-z * 0.5} ${-z * 0.5}L${f1(-z * 0.26)} 0L${-z * 0.5} ${z * 0.5}Z" transform="translate(${f1(x)} ${f1(y)}) rotate(${f1(a)})"/>`;
  /** Where on a one-way line its head stands: near the middle, away from crossings, from both ends and from the heads that are there already. */
  const place = (cuts, L, u, put, heads) => [0.5, 0.56, 0.44, 0.63, 0.37, 0.7, 0.3, 0.77, 0.23].map(t => { const [x, y] = put(t); return [t, Math.min(...cuts.map(c => Math.abs(c.s - t) * L), ...heads.map(h => hyp(h[0] - x, h[1] - y)), t * L - u / 2 - 1, (1 - t) * L - u / 2 - 1)]; }).sort((p, q) => Math.min(q[1], 21) - Math.min(p[1], 21))[0], spot = (...a) => place(...a)[0];
  /** The arrow heads of a drawing, null for lines without one: { t: where on the line, x, y, room: px to the nearest crossing on the line }. */
  const heads = W.heads = (g, f) => { const put = []; return g.e.map(([a, b, k], i) => { if (k !== 1) return null; const ax = f.x[a], ay = f.y[a], dx = f.x[b] - ax, dy = f.y[b] - ay, L = hyp(dx, dy), c = cut(f, g, i), t = spot(c, L, f.u, s => [ax + s * dx, ay + s * dy], put), h = { t, x: ax + t * dx, y: ay + t * dy, room: Math.min(999, ...c.map(q => Math.abs(q.s - t) * L)) }; put.push([h.x, h.y]); return h; }); };
  const svg = (f, inner, more) => `<svg class="net-s" width="${f.w}" height="${f.h}" viewBox="0 0 ${f.w} ${f.h}" aria-hidden="true"${more || ''}>${inner}</svg>`;
  W.lines = function (g, f, cls) {
    const H = heads(g, f);
    return svg(f, g.e.map(([a, b, kind], i) => {
      const ax = f.x[a], ay = f.y[a], dx = f.x[b] - ax, dy = f.y[b] - ay, L = hyp(dx, dy), cuts = cut(f, g, i), c = cls ? cls(i, a, b) || '' : '', parts = []; let from = 0;
      for (const q of cuts) if (q.under) { const k = (5.5 + q.wide) / q.sin / L; parts.push([from, q.s - k]); from = q.s + k; } parts.push([from, 1]);
      const at = s => `${f1(ax + s * dx)} ${f1(ay + s * dy)}`, d = parts.map(([p, q]) => kind === 3 ? wave(ax + p * dx, ay + p * dy, ax + q * dx, ay + q * dy) : `M${at(p)}L${at(q)}`).join(''), t = kind === 1 ? H[i].t : 0;
      return `<g class="net-e${kind === 2 ? ' thick' : ''}${c ? ' ' + c : ''}"><path d="${d}"/>${kind === 1 ? head(ax + t * dx, ay + t * dy, Math.atan2(dy, dx) * 360 / TAU, TR.clamp(f.u * 0.6, 13, 20)) : ''}</g>`;
    }).join(''));
  };
  /** A small sign on every line, away from crossings, points and each other: text(k), cls(k). */
  W.tags = function (g, f, text, cls) {
    const put = []; return g.e.map(([a, b], i) => { const ax = f.x[a], ay = f.y[a], dx = f.x[b] - ax, dy = f.y[b] - ay, L = hyp(dx, dy), t = spot(cut(f, g, i), L, f.u, s => [ax + s * dx, ay + s * dy], put), x = ax + t * dx, y = ay + t * dy; put.push([x, y]); return `<b class="net-tag${cls && cls(i) ? ' ' + cls(i) : ''}" style="left:${f1(x - 10)}px;top:${f1(y - 9)}px;width:20px;height:18px">${text(i)}</b>`; }).join('');
  };
  /** Does the screen stand still for this player? Then nothing flows. */
  const still = W.still = () => !!(TR.ui && TR.ui.reduced && TR.ui.reduced());
  /** cubic-bezier(.45,0,.2,1), the easing of net-fly, at time t. */
  const STOPS = 12, ease = t => { const at = (u, p, q) => 3 * (1 - u) * (1 - u) * u * p + 3 * (1 - u) * u * u * q + u * u * u; let lo = 0, hi = 1; for (let i = 0; i < 24; i++) { const u = (lo + hi) / 2; if (at(u, 0.45, 0.2) < t) lo = u; else hi = u; } return at(lo, 0, 1); };
  W.flow = function (g, from, to, cls) {
    /* Every line is one unit long, turned and lengthened. Its two ends have to travel as the points do (net-fly), so the way is cut into twelve stops along the same easing. */
    const stand = still(), stops = stand ? [1] : all(STOPS + 1).map(k => ease(k / STOPS)), way = make_ => { const l = stops.map(make_); return ` style="transform:${l[l.length - 1]}${stand ? '' : l.map((m, k) => `;--f${k}:${m}`).join('')}"/>`; }, f2 = x => Math.round(x * 100) / 100, f4 = x => Math.round(x * 1e4) / 1e4;
    return svg(to, g.e.map(([a, b, k], i) => {
      const ends = e => { const m = (c, p) => from[c][p] + (to[c][p] - from[c][p]) * e, x = m('x', a), y = m('y', a); return [x, y, m('x', b) - x, m('y', b) - y]; }, turn = (dx, dy, x, y, r) => `matrix(${r(dx)},${r(dy)},${r(-dy)},${r(dx)},${f2(x)},${f2(y)})`;
      return `<g class="net-e${k === 2 ? ' thick' : ''} ${cls ? cls(i, a, b) || '' : ''}"><path class="net-flow" vector-effect="non-scaling-stroke" d="M0 0H1"${way(e => { const [x, y, dx, dy] = ends(e); return turn(dx || 0.01, dy, x, y, f2); })}${k === 1 ? `<path class="net-h net-flow" d="M8 0L-6-7L-3 0L-6 7Z"${way(e => { const [x, y, dx, dy] = ends(e), l = hyp(dx, dy) || 1; return turn(dx / l, dy / l, x + dx / 2, y + dy / 2, f4); })}` : ''}</g>`;
    }).join(''));
  };
  /** o: id (data-at, and data-do if o.do), label for screen readers, cls and in: what is drawn, tag: another element than a button, from: it comes from this place { x, y } of another drawing (.9 s) */
  W.point = function (f, i, o) {
    const t = o.tag || (o.do ? 'button' : 'span'), x = f1(f.x[i] - f.t / 2), y = f1(f.y[i] - f.t / 2), way = o.from ? `;--dx:${f1(o.from.x[i] - f.x[i])}px;--dy:${f1(o.from.y[i] - f.y[i])}px` : '';
    return `<${t} class="net-p${o.from ? ' net-fly' : ''}${o.cls ? ' ' + o.cls : ''}"${o.id ? ` data-at="${o.id}"${o.do ? ` data-do="${o.id}"` : ''}` : ''}${o.label ? ` aria-label="${TR.esc(o.label)}"` : ''}${o.on === undefined ? '' : ` aria-pressed="${!!o.on}"`} style="left:${x}px;top:${y}px;width:${f.t}px;height:${f.t}px${way}">${o.in || W.disc()}</${t}>`;
  };
  /** What stands in a point: a round thing with something in it. */
  W.disc = (inner, cls) => `<i class="net-d${cls ? ' ' + cls : ''}">${inner === undefined || inner === null ? '' : inner}</i>`;
  /** A thing that stands on a point; the same key glides it from its old place. o: { s: size, dx, dy: from the middle of the point, cls } */
  /** Where a thing of size z stands at point p so that it covers no arrow head, no strange line and no other point: above it if that is free, else beside it. → { dx, dy } for mover. taken: what stands there already */
  W.perch = function (g, f, p, z, taken) {
    const H = heads(g, f).filter(Boolean), d = f.u * 0.45 + z * 0.42, x = f.x[p], y = f.y[p], off = (cx, cy, a, b) => { const dx = f.x[b] - f.x[a], dy = f.y[b] - f.y[a], t = Math.max(0, Math.min(1, ((cx - f.x[a]) * dx + (cy - f.y[a]) * dy) / (dx * dx + dy * dy))); return hyp(cx - f.x[a] - t * dx, cy - f.y[a] - t * dy); };
    const free = ([sx, sy]) => { const dx = sx * d, dy = sy * d, cx = x + dx, cy = y + dy; return { dx, dy, free: Math.min(6, ...H.map(h => hyp(h.x - cx, h.y - cy) - z * 0.62), ...g.e.map(([a, b]) => a === p || b === p ? 99 : off(cx, cy, a, b) - z * 0.5), ...f.x.map((q, i) => i === p ? 99 : hyp(q - cx, f.y[i] - cy) - f.u / 2 - z * 0.46), ...(taken || []).map(q => hyp(q.dx - dx, q.dy - dy) - z * 0.9), cx - z * 0.4, f.w - cx - z * 0.4, cy - z * 0.5 + 20, f.h - cy - z * 0.5) }; };
    return [[0, -1], [0.7, -0.72], [-0.7, -0.72], [1, 0], [-1, 0], [0.72, 0.7], [-0.72, 0.7], [0, 1]].map(free).sort((a, b) => b.free - a.free)[0];
  };
  W.mover = (f, i, key, html, o) => { const s = o && o.s || f.u, x = f.x[i] + (o && o.dx || 0) - s / 2, y = f.y[i] + (o && o.dy || 0) - s / 2; return `<div class="net-go${o && o.cls ? ' ' + o.cls : ''}" data-k="${key}" style="left:${f1(x)}px;top:${f1(y)}px;width:${s}px;height:${s}px">${html}</div>`; };
  W.thumb = (g, f, cls) => `<g fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round">${g.e.map(([a, b, k], i) => `<path d="M${f.x[a]} ${f.y[a]}L${f.x[b]} ${f.y[b]}"${k === 2 ? ' stroke-width="3.6"' : ''}${k === 3 ? ' stroke-dasharray="2 3"' : ''}/>`).join('')}</g>${f.x.map((x, i) => `<circle cx="${x}" cy="${f.y[i]}" r="${cls && cls(i) ? 5 : 3.6}" fill="${cls && cls(i) || 'var(--panel)'}" stroke="currentColor" stroke-width="1.4"/>`).join('')}`;

  /* ---------- how well it can be read, measured on the screen ---------- */
  W.ways = function (g, f) {
    const o = { line: 999, disc: 999, angle: 180, cross: 90, knot: 999, n: 0 }, r = f.u / 2, P = f.x.map((x, i) => [x, f.y[i]]), X = [];
    for (let a = 0; a < g.n; a++) for (let b = a + 1; b < g.n; b++) o.disc = Math.min(o.disc, hyp(P[a][0] - P[b][0], P[a][1] - P[b][1]) - f.u);
    g.e.forEach(([a, b], i) => {
      const dx = P[b][0] - P[a][0], dy = P[b][1] - P[a][1]; for (let c = 0; c < g.n; c++) if (c !== a && c !== b) { const t = Math.max(0, Math.min(1, ((P[c][0] - P[a][0]) * dx + (P[c][1] - P[a][1]) * dy) / (dx * dx + dy * dy))); o.line = Math.min(o.line, hyp(P[c][0] - P[a][0] - t * dx, P[c][1] - P[a][1] - t * dy) - r); }
      for (let j = i + 1; j < g.e.length; j++) { const [c, d] = g.e[j], z = [a, b].find(p => p === c || p === d); if (z !== undefined) { const p = a === z ? b : a, q = c === z ? d : c, x1 = P[p][0] - P[z][0], y1 = P[p][1] - P[z][1], x2 = P[q][0] - P[z][0], y2 = P[q][1] - P[z][1]; o.angle = Math.min(o.angle, Math.abs(Math.atan2(x1 * y2 - x2 * y1, x1 * x2 + y1 * y2)) * 360 / TAU); continue; } const m = meet(P[a], P[b], P[c], P[d]); if (m) { o.n++; o.cross = Math.min(o.cross, Math.asin(m.sin) * 360 / TAU); o.knot = Math.min(o.knot, m.end - r); X.push(m); } }
    });
    for (let i = 0; i < X.length; i++) for (let j = i + 1; j < X.length; j++) o.knot = Math.min(o.knot, hyp(X[i].x - X[j].x, X[i].y - X[j].y)); return o;
  };

  /* ---------- fingers, keys, words ---------- */
  /** Points in reading order: from the top, those on about one height from the left. */
  W.order = f => { const l = all(f.x.length).sort((a, b) => f.y[a] - f.y[b]), o = []; while (l.length) { const y = f.y[l[0]], row = l.filter(i => f.y[i] - y < f.f * 0.55); row.sort((a, b) => f.x[a] - f.x[b]); row.forEach(i => { o.push(i); l.splice(l.indexOf(i), 1); }); } return o; };
  const DIR = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] };
  W.next = (f, i, key, may) => { const [dx, dy] = DIR[key]; let best = -1, least = 1e9; for (let j = 0; j < f.x.length; j++) if (j !== i && (!may || may(j))) { const x = f.x[j] - f.x[i], y = f.y[j] - f.y[i], along = x * dx + y * dy, off = Math.abs(x * dy - y * dx); if (along < 4 || off > along * 2.2) continue; const c = along + 1.6 * off; if (c < least) { least = c; best = j; } } return best; };
  W.keys = function (f, id, on, may) {
    const k = {}, l = W.order(f).filter(i => !may || may(i)), i = on && on.startsWith(id) ? +on.slice(id.length) : -1; l.slice(0, 9).forEach((p, j) => { k[j + 1] = id + p; }); if (!l.length) return k;
    for (const a in DIR) { const j = i < 0 || Number.isNaN(i) ? l[0] : W.next(f, i, a, may); if (j >= 0) k[a] = '>' + id + j; } return k;
  };
  const KIND = { 0: 'and', 1: 'to', 2: 'and' };
  W.words = (g, name) => g.e.map(([a, b, k]) => `${name(a)} ${k === 1 ? KIND[1] : KIND[0]} ${name(b)}${k === 2 ? ' (thick)' : k === 3 ? ' (wavy)' : ''}`).join(', ');

  /* ---------- things, drawn like those of world Numbers: 40 wide, the ground at y = 0, the middle at x = 0, looking to the right ---------- */
  W.things = {
    cat: '<path class="n" d="M-13-6C-21-8-19-19-13-20"/><path class="f2" d="M-14 0C-16-10-9-16-1-15 3-15 6-17 6-20L5-29 9.500-25H14.500L19-29 18-19C18-15 15-13 12-12.500V0H8L6-6H-6L-8 0Z"/><path class="n" d="M-7-14V-10M-2-15V-11"/><circle class="k" cx="9.500" cy="-20.500" r="1.200"/><circle class="k" cx="15" cy="-20.500" r="1.200"/>',
    train: '<path class="p" d="M-17-26H-4V-7H-17Z"/><path class="f4" d="M-4-18H15C17-18 18-16 18-14V-7H-19V-10H-4Z"/><path class="k" d="M-19-30H-2V-26H-19Z"/><path class="f4" d="M8-18V-26H13V-18Z"/><path class="n" d="M6-27H15"/><rect class="f1" x="-14" y="-22" width="7" height="6"/><circle class="p" cx="-11.500" cy="-4.500" r="4.500"/><circle class="p" cx="1" cy="-4.500" r="4.500"/><circle class="p" cx="12" cy="-4.500" r="4.500"/>',
    hare: '<path class="p" d="M-15-1C-17-9-9-16-1-14 3-13 4-16 4-19 1-26 1-33 4-37 8-34 9-28 8.500-23 11-28 15-32 18-33 18-28 15-22 12-20 17-18 18-13 15-11 12-9 11-7 12-1H6L4-5-4-5-3 0H-12Z"/><circle class="f4" cx="-15" cy="-7" r="3"/><circle class="k" cx="11" cy="-16" r="1.300"/>',
    bubble: '<path class="p" d="M-15-31H15C17-31 18-30 18-28V-13C18-11 17-10 15-10H-3L-10-2V-10H-15C-17-10-18-11-18-13V-28C-18-30-17-31-15-31Z"/><circle class="k" cx="-8" cy="-20.500" r="2.200"/><circle class="k" cx="0" cy="-20.500" r="2.200"/><circle class="k" cx="8" cy="-20.500" r="2.200"/>',
    bush: '<path class="n" d="M0 0V-13M0-7-9-15M0-9 9-17"/><path class="f3" d="M-9-13C-17-13-19-22-13-24-14-31-4-35 0-30 5-35 14-31 13-25 19-23 17-13 9-14 5-11-5-11-9-13Z"/>',
    lamp: '<path class="n" d="M-7 0H7M0 0V-12"/><path class="fl" d="M-5-12C-5-17-10-18-10-25A10 10 0 0 1 10-25C10-18 5-17 5-12Z"/>',
    party: '<path class="f4" d="M-12 0-2-26 9-6Z"/><path class="n" d="M-9-8 1-3M-6-16 5-10M4-24C9-26 8-32 12-33M8-17C13-18 14-23 18-22"/><circle class="k" cx="0" cy="-33" r="1.800"/><circle class="k" cx="16" cy="-13" r="1.800"/>',
    hat: '<path class="k" d="M-17-6H17V-2H-17Z"/><path class="f4" d="M-10-6V-24C-10-27 10-27 10-24V-6Z"/><path class="n" d="M-10-11H10"/>',
    brush: '<path class="p" d="M3-14 14-35 18-33 9-11Z"/><path class="f1" d="M-9 0C-15-3-9-7-6-13-3-17 7-16 8-10 8-3-2 2-9 0Z"/>',
    letter: '<path class="p" d="M-17-28H17V-5H-17Z"/><path class="n" d="M-17-28 0-14 17-28"/>'
  };
  W.thing = (name, s) => W.things[name] ? `<svg class="nu-thing" viewBox="-20 -38 40 40" width="${s}" height="${s}" aria-hidden="true">${W.things[name]}</svg>` : TR.worlds.numbers.thing(name, s);
})();
