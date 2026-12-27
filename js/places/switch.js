/* Switchboard: lamps joined by wires that say "if … then …". Which lamps are on, which are dark, and which can't be known?
   item.data = {
     n      how many lamps; they are lettered in reading order
     at     [[x, y], …]  the lamps, then the joints, on a lattice of 7 × 5
     w      the wires. The sign at the start says when a wire speaks, the end says what it says:
              { k: 'if', f: [[i, s], …], t, v, j? }   if lamp i stands as s (1 on, 0 dark), lamp t stands as v. Two starts meet in joint j: it takes both
              { k: 'two', a, b }                       two arrowheads: a and b stand alike
              { k: 'gate', a, g, b }                   a wire through lamp g: while a is on, b stands like g
              { k: 'twist', a, b }                     never alike             (held back)
              { k: 'one', l: [a, b, c], j }            exactly one of them is on (held back)
            via: the points of a wire that goes a long way round · turn: [x, y], to which side a wire back to its own lamp bends
     set    per lamp 1 lit · 0 dark · null: not known at the start
     ask    the ringed lamps
     why    one sentence, worked out by the idea
   }
   answer = per ringed lamp 1 on · 0 dark · '?' can't be known. Right is counted: every way the lamps can stand is tried (at most nine lamps, 512 ways). */
(function () {
  'use strict';
  const TR = globalThis.TR, LET = 'ABCDEFGHJK', range = n => Array.from({ length: n }, (_, i) => i), f1 = x => String(Math.round(x * 10) / 10);
  const list = l => l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' and ' + l[l.length - 1], uniq = l => [...new Set(l)];

  /* ---------- what a wire says. m is a set of bits: bit i = lamp i is on ---------- */
  const on = (m, i) => m >> i & 1;
  const lampsOf = w => uniq(w.k === 'if' ? w.f.map(x => x[0]).concat(w.t) : w.k === 'gate' ? [w.a, w.g, w.b] : w.k === 'one' ? w.l : [w.a, w.b]);
  const holds = (w, m) => {
    switch (w.k) {
      case 'if': return !w.f.every(([i, s]) => on(m, i) === s) || on(m, w.t) === w.v;
      case 'two': return on(m, w.a) === on(m, w.b);
      case 'gate': return !on(m, w.a) || on(m, w.b) === on(m, w.g);
      case 'twist': return on(m, w.a) !== on(m, w.b);
      case 'one': return w.l.reduce((s, i) => s + on(m, i), 0) === 1;
    }
    throw new Error('unknown wire ' + w.k);
  };
  const nets = new WeakMap();
  /** The board, worked out once: per wire the states of its own lamps that it allows; every way all lamps can stand; per lamp 1, 0 or '?'. */
  function net(d) {
    let N = nets.get(d); if (N) return N;
    const wires = d.w.map(w => { const L = lampsOf(w), mask = L.reduce((m, i) => m | 1 << i, 0), ok = []; for (let x = 0; x < 1 << L.length; x++) { const m = L.reduce((s, i, j) => x >> j & 1 ? s | 1 << i : s, 0); if (holds(w, m)) ok.push(m); } return { L, mask, ok }; });
    let lit = 0, dark = 0; d.set.forEach((s, i) => { if (s === 1) lit |= 1 << i; else if (s === 0) dark |= 1 << i; });
    const ways = []; let and = -1, or = 0;
    for (let m = 0; m < 1 << d.n; m++) if (!(m & dark) && (m & lit) === lit && wires.every(l => l.ok.includes(m & l.mask))) { ways.push(m); and &= m; or |= m; }
    N = { wires, lit, dark, ways, marks: range(d.n).map(i => !ways.length ? null : and >> i & 1 ? 1 : or >> i & 1 ? '?' : 0) }; nets.set(d, N); return N;
  }
  const marks = d => { const N = net(d); return N.ways.length ? d.ask.map(i => N.marks[i]) : null; };

  /* ---------- how it can be worked out ---------- */
  const has = (K, i) => (K.lit | K.dark) >> i & 1, add = (K, i, s) => ({ lit: s ? K.lit | 1 << i : K.lit, dark: s ? K.dark : K.dark | 1 << i });
  /** What one wire tells about its own lamps when K is known: { lit, dark } that are new, or null if it can't hold. */
  function hear(l, K) { let and = -1, or = 0, n = 0; for (const m of l.ok) if (!(m & K.dark) && (m & K.lit) === (K.lit & l.mask)) { and &= m; or |= m; n++; } return n ? { lit: and & l.mask & ~K.lit, dark: l.mask & ~or & ~K.dark } : null; }
  /** Wire by wire, until nothing new comes. waves: lists of [wire, lamp, state] that follow at once; no: a wire that can't hold any more. */
  function follow(N, K) {
    const waves = []; K = { lit: K.lit, dark: K.dark };
    for (;;) {
      const got = [];
      for (let k = 0; k < N.wires.length; k++) { const r = hear(N.wires[k], K); if (!r) return { waves, no: k, K }; for (const i of N.wires[k].L) if (r.lit >> i & 1) got.push([k, i, 1]); else if (r.dark >> i & 1) got.push([k, i, 0]); }
      if (!got.length) return { waves, no: null, K };
      waves.push(got); for (const [, i, s] of got) if (!has(K, i)) K = add(K, i, s);
    }
  }
  /** Lamp i is tried as s. Null if nothing speaks against it; else the way from it to the wire that can't hold, without the side branches. */
  function attempt(N, K, i, s) {
    const f = follow(N, add(K, i, s)); if (f.no === null) return null;
    const by = {}; for (const w of f.waves) for (const [k, j, v] of w) if (!(j in by)) by[j] = k;
    const need = new Set(), todo = N.wires[f.no].L.filter(j => j in by); while (todo.length) { const j = todo.pop(); if (need.has(j)) continue; need.add(j); for (const x of N.wires[by[j]].L) if (x !== j && x in by && !has(K, x) && !need.has(x)) todo.push(x); }
    const waves = f.waves.map(w => w.filter(([k, j]) => need.has(j) && by[j] === k)).filter(w => w.length); return { i, s, waves, no: f.no, size: need.size + 1 };
  }
  /** The whole way: { flow: wave } · { try: … }, until every ringed lamp that is certain is known. Null if one of them takes more than a single "what if". */
  function path(d) {
    const N = net(d), steps = [], sure = i => N.marks[i] !== '?'; let K = { lit: N.lit, dark: N.dark };
    for (;;) {
      const f = follow(N, K); for (const w of f.waves) steps.push({ flow: w }); K = f.K;
      const open = d.ask.filter(i => sure(i) && !has(K, i)); if (!open.length) return { steps, K };
      let best = null; for (const group of [open, range(d.n).filter(i => sure(i) && !has(K, i) && !open.includes(i))]) { for (const i of group) { const t = attempt(N, K, i, 1 - N.marks[i]); if (t && (!best || t.size < best.size)) best = t; } if (best) break; }
      if (!best) return null; steps.push({ try: best }); K = add(K, best.i, 1 - best.s);
    }
  }


  /* ---------- where the lamps stand ---------- */
  /* What is too near, too short or in the way, on two screens at once: [column, row, lamp, joint] in px. The narrowest one, and a tall one. */
  const COLS = 7, ROWS = 5, SPOTS = COLS * ROWS, SHAPES = [[35, 40, 18, 9], [50, 88, 24, 11]], X = p => p % COLS, Y = p => Math.floor(p / COLS);
  let table = null; const COS = {};
  function tables() {
    if (table) return table; const n = SPOTS, near = new Uint8Array(n * n), short = new Uint8Array(n * n), far = new Uint16Array(n * n), way = new Uint8Array(n * n * n);
    for (let p = 0; p < n; p++) for (let q = 0; q < n; q++) {
      const dx = X(p) - X(q), dy = Y(p) - Y(q), [c0, r0] = SHAPES[0]; far[p * n + q] = Math.round(Math.sqrt(dx * c0 * dx * c0 + dy * r0 * dy * r0));
      for (const [c, r, R, J] of SHAPES) {
        const s = dx * c * dx * c + dy * r * dy * r, less = x => s < x * x;      // bit 0: lamp and lamp, bit 1: lamp and joint, bit 2: joint and joint, bit 3: two boxes, or a wire to or from a box
        near[p * n + q] |= (less(2 * R + 9) ? 1 : 0) | (less(R + J + 7) ? 2 : 0) | (less(2 * J + 8) ? 4 : 0) | (less(2 * R + 21) ? 8 : 0); short[p * n + q] |= (less(2 * R + 30) ? 1 : 0) | (less(R + J + 20) ? 2 : 0) | (less(2 * J + 18) ? 4 : 0) | (less(2 * R + 42) ? 8 : 0);
        for (let z = 0; z < n; z++) { const ax = (X(z) - X(q)) * c, ay = (Y(z) - Y(q)) * r, bx = dx * c, by = dy * r, dot = ax * bx + ay * by, cr = ax * by - ay * bx; if (dot > 0 && dot < s) way[(p * n + q) * n + z] |= (cr * cr < (R + 8) * (R + 8) * s ? 1 : 0) | (cr * cr < (J + 8) * (J + 8) * s ? 2 : 0); }
      }
    }
    return table = { near, short, far, way };
  }
  const side = (a, b, c) => Math.sign((X(b) - X(a)) * (Y(c) - Y(a)) - (Y(b) - Y(a)) * (X(c) - X(a))), cross = (a, b, c, d) => side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0;
  /** The angle at p between the ways to q and z, as a cosine times 100. */
  const angle = (p, q, z) => { const k = p * 10000 + q * 100 + z; if (COS[k] === undefined) { const [c, r] = SHAPES[0], ax = (X(q) - X(p)) * c, ay = (Y(q) - Y(p)) * r, bx = (X(z) - X(p)) * c, by = (Y(z) - Y(p)) * r; COS[k] = Math.round(100 * (ax * bx + ay * by) / Math.sqrt((ax * ax + ay * ay) * (bx * bx + by * by))); } return COS[k]; };
  /** Points (0 a lamp, 1 a joint), the lines between them, the bends that should be wide, the wires back to their own lamp. */
  function parts(d) {
    const kind = range(d.n).map(() => 0), lines = [], wide = [], loops = [], joint = () => { kind.push(1); return kind.length - 1; };
    for (const w of d.w) {
      if (w.via) continue;
      if (w.k === 'if' && w.f.length > 1) { w.j = joint(); for (const [i] of w.f) { lines.push([i, w.j]); wide.push([i, w.j, w.t]); } lines.push([w.j, w.t]); }
      else if (w.k === 'one') { w.j = joint(); const [a, b, c] = w.l; for (const i of w.l) lines.push([i, w.j]); wide.push([a, w.j, b], [b, w.j, c], [a, w.j, c]); }
      else if (w.k === 'gate') { lines.push([w.a, w.g, 1], [w.g, w.b, 2]); wide.push([w.a, w.g, w.b, 1]); }
      else { const [a, b] = w.k === 'if' ? [w.f[0][0], w.t] : [w.a, w.b]; if (a === b) loops.push([w, a, joint()]); else lines.push(w.k === 'if' ? [a, b] : [a, b, 1]); }
    }
    return { kind, lines, wide, loops };
  }
  /** Everything that can be wrong with a drawing, as a list of small questions about two, three or four points: [kind, a, b, c, d, small]. */
  function doubts({ kind, lines, wide, loops }) {
    const l = [], K = kind.length, box = wide.filter(w => w[3]).map(w => w[1]);
    for (let i = 0; i < K; i++) for (let j = i + 1; j < K; j++) l.push([0, i, j, -1, -1, box.includes(i) && box.includes(j) ? 3 : kind[i] + kind[j]]);
    lines.forEach(([i, j, box], a) => {
      l.push([1, i, j, -1, -1, box ? 3 : kind[i] + kind[j]]); for (let z = 0; z < K; z++) if (z !== i && z !== j) l.push([2, i, j, z, -1, kind[z]]);
      for (let b = a + 1; b < lines.length; b++) { const [k, m] = lines[b], s = i === k || i === m ? i : j === k || j === m ? j : -1; l.push(s < 0 ? [3, i, j, k, m, box === 2 || lines[b][2] === 2 ? 1 : 0] : [4, s, s === i ? j : i, s === k ? m : k, -1, 0]); }
    });
    for (const [a, k, b, g] of wide) l.push([5, k, a, b, -1, g || 0]); for (const [, a, z] of loops) { l.push([6, a, z, -1, -1, 0]); for (const [i, j] of lines) if (i === a || j === a) l.push([7, a, z, i === a ? j : i, -1, 0]); }
    return { l, of: range(K).map(i => l.filter(q => q.indexOf(i, 1) > 0 && q.indexOf(i, 1) < 5)) };
  }
  function price(q, pos, T) {
    const n = SPOTS, a = pos[q[1]], b = pos[q[2]];
    switch (q[0]) {
      case 0: return T.near[a * n + b] >> q[5] & 1 ? 400 : q[5] === 0 && T.far[a * n + b] < 78 ? 9 : 0;      // two that stand too close, or closer than they have to
      case 1: { const f = T.far[a * n + b], dx = Math.abs(X(a) - X(b)), dy = Math.abs(Y(a) - Y(b)); return (T.short[a * n + b] >> q[5] & 1 ? 260 : 0) + (f > 100 ? (f - 100) >> 1 : 0) + (dx && dy && dx !== dy ? 5 : 0); }
      case 2: return T.way[(a * n + b) * n + pos[q[3]]] >> q[5] & 1 ? 260 : 0;                   // a lamp in the way of a wire
      case 3: return cross(a, b, pos[q[3]], pos[q[4]]) ? q[5] ? 300 : 80 : 0;      // never over the line that carries the “=”
      case 4: { const v = angle(a, b, pos[q[3]]); return v > 88 ? 220 : v > 74 ? 40 : 0; }        // two wires that leave a lamp side by side
      case 5: return angle(a, b, pos[q[3]]) > (q[5] ? -40 : 20) ? q[5] ? 90 : 60 : 0;
      case 6: return Math.max(Math.abs(X(a) - X(b)), Math.abs(Y(a) - Y(b))) !== 1 ? 300 : 0;
      default: return angle(a, b, pos[q[3]]) > 22 ? 130 : 0;                                       // a wire back to its own lamp, and another one beside it
    }
  }
  /** Finds places for all lamps and joints, letters them in reading order and turns the data to match. Null if something stays in the way. */
  function lay(r, d) {
    const T = tables(), P = parts(d), K = P.kind.length, N = 240 + 90 * K, Q = doubts(P), all = (l, pos) => { let c = 0; for (let i = 0; i < l.length; i++) c += price(l[i], pos, T); return c; }; let best = null;
    for (let go = 0; go < 6 && !(best && best.c < 75); go++) {
      const spots = r.shuffle(range(SPOTS)), pos = spots.slice(0, K), free = spots.slice(K); let c = all(Q.l, pos);
      for (let s = 0; s < N && c > 0; s++) {      // one point moves to a free place; what is a little worse is allowed at first, and less and less
        const i = r.int(K), j = r.int(free.length), old = pos[i], was = all(Q.of[i], pos); if (!was) continue; pos[i] = free[j]; const q = all(Q.of[i], pos) - was;
        if (q <= Math.floor(90 * (1 - s / N) * (1 - s / N))) { c += q; free[j] = old; } else pos[i] = old;
      }
      if (!best || c < best.c) best = { c, pos: pos.slice() };
    }
    if (best.c >= 200) return null;
    const pos = best.pos; for (const [w, a, z] of P.loops) w.turn = [X(pos[z]) - X(pos[a]), Y(pos[z]) - Y(pos[a])];
    const keep = range(K).filter(i => i < d.n || !P.loops.some(l => l[2] === i)), to = {}; keep.forEach((i, k) => { to[i] = k; });
    return Object.assign(place(Object.assign({}, d, { w: d.w.map(w => w.j === undefined ? w : Object.assign({}, w, { j: to[w.j] })) }), keep.map(i => [X(pos[i]), Y(pos[i])])), { c: best.c });
  }
  /** Letters the lamps in reading order and turns the data to match. at: where the lamps stand, then the joints. */
  function place(d, at) {
    const rows = p => Math.round(p[1] * 2), order = range(d.n).sort((a, b) => rows(at[a]) - rows(at[b]) || at[a][0] - at[b][0]), to = {}; order.forEach((i, k) => { to[i] = k; });
    const w = d.w.map(x => { const y = Object.assign({}, x); if (y.f) y.f = y.f.map(([i, s]) => [to[i], s]); if (y.l) y.l = y.l.map(i => to[i]).sort(); for (const k of ['t', 'a', 'b', 'g']) if (y[k] !== undefined) y[k] = to[y[k]]; return y; });
    return { d: Object.assign({}, d, { at: order.map(i => at[i]).concat(at.slice(d.n)), w, set: order.map(i => d.set[i]), ask: d.ask.map(i => to[i]).sort((a, b) => a - b) }), to, c: 0 };
  }

  /* ---------- the board in px ---------- */
  const unit = ([x, y], [u, v]) => { const l = Math.hypot(u - x, v - y) || 1; return [(u - x) / l, (v - y) / l, l]; }, go = ([x, y], [u, v], s) => [x + u * s, y + v * s], dot = (z, r) => `M${f1(z[0] - r)} ${f1(z[1])}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`;
  const xy = p => `${f1(p[0])} ${f1(p[1])}`, arrow = (tip, u, l, h) => { const b = go(tip, u, -l), n = [-u[1], u[0]]; return `M${xy(tip)}L${xy(go(b, n, h))}L${xy(go(b, n, -h))}Z`; }, bar = (z, u, h) => { const n = [-u[1], u[0]]; return `M${xy(go(z, n, h))}L${xy(go(z, n, -h))}`; };
  /** A smooth way through some points: pieces [start, bend, bend, end]. */
  const smooth = l => l.slice(1).map((q, i) => { const p = l[i], a = l[i - 1] || p, b = l[i + 2] || q; return [p, [p[0] + (q[0] - a[0]) / 6, p[1] + (q[1] - a[1]) / 6], [q[0] - (b[0] - p[0]) / 6, q[1] - (b[1] - p[1]) / 6], q]; });
  /** How far the rim of a box is from its middle, in this direction. */
  const boxRim = (u, R) => { const a = Math.max(Math.abs(u[0]), Math.abs(u[1])), b = Math.min(Math.abs(u[0]), Math.abs(u[1])), h = R + 5.5, c = h * 0.5, k = h - c; return b * h / a <= k ? h / a : k * (a + b) + Math.sqrt(Math.max(0, c * c - k * k * (a - b) * (a - b))); };
  /** The biggest lamps for which nothing touches. In a narrow box the board lies on its side, if that gives bigger ones: M.d is the board as it is drawn. */
  function measure(d, W, H) {
    const a = fitted(d, W, H); if (a.R > 24 && a.fine || W > H) return a; const turn = p => [p[1], p[0]], q = Object.assign({}, d, { at: d.at.map(turn), w: d.w.map(w => w.via || w.turn ? Object.assign({}, w, w.via ? { via: w.via.map(turn) } : {}, w.turn ? { turn: turn(w.turn) } : {}) : w) }), b = fitted(q, W, H);
    return b.fine && (!a.fine || b.R > a.R + 1) ? Object.assign(b, { d: q }) : a;
  }
  function fitted(d, W, H) {
    const far = d.w.filter(w => w.via).flatMap(w => w.via), xs = d.at.concat(far).map(p => p[0]), ys = d.at.concat(far).map(p => p[1]), x0 = Math.min(...xs), y0 = Math.min(...ys), sx = Math.max(...xs) - x0, sy = Math.max(...ys) - y0, P = parts(TR.clone(d)), boxes = new Set(d.w.filter(w => w.k === 'gate').map(w => w.g));
    for (let R = 31; ; R--) {      // a lamp is never smaller than a finger can hit
      const J = Math.round(R * 0.46), ix = R + 9 + (d.w.some(w => w.turn && w.turn[0]) ? 20 : 0), iy = R + 9 + (d.w.some(w => w.turn && w.turn[1]) ? 20 : 0), w = Math.min(W - 2 * ix, sx * 118), h = Math.min(H - 2 * iy, sy * 104);
      const at = d.at.map(([x, y]) => [ix + (sx ? (x - x0) / sx : 0.5) * w, iy + (sy ? (y - y0) / sy : 0.5) * h]), big = i => i < d.n ? R : J, rim = (i, u) => boxes.has(i) ? boxRim(u, R) : big(i), room = i => i >= d.n ? J : R + (boxes.has(i) ? 7 : d.ask.includes(i) ? 5 : 0), gap = 7 + (R - 17) * 0.8, dist = (i, j) => Math.hypot(at[i][0] - at[j][0], at[i][1] - at[j][1]);
      const ear = Math.max(15, R * 0.72), ears = d.w.filter(z => z.turn).every(z => { const l = Math.hypot(...z.turn), e = [at[z.t][0] + z.turn[0] / l * (R + ear * 0.6), at[z.t][1] + z.turn[1] / l * (R + ear * 0.6)]; return range(d.n).every(i => i === z.t || Math.hypot(e[0] - at[i][0], e[1] - at[i][1]) >= room(i) + ear + 9); });      // a wire back to its own lamp needs room, too
      const fine = ears && range(at.length).every(i => range(i).every(j => dist(i, j) >= room(i) + room(j) + gap)) && P.lines.every(([i, j, box]) => { const [ux, uy, l] = unit(at[i], at[j]); return l >= rim(i, [ux, uy]) + rim(j, [ux, uy]) + (box ? 38 : i < d.n && j < d.n ? 32 : 21) && at.every((z, k) => { if (k === i || k === j) return true; const a = (z[0] - at[i][0]) * ux + (z[1] - at[i][1]) * uy, o = Math.abs((z[0] - at[i][0]) * uy - (z[1] - at[i][1]) * ux); return a < 0 || a > l || o >= rim(k, [uy, -ux]) + (boxes.has(k) ? 10 : 7) + (box ? 5 : 0); }); });
      const w0 = w, via = d.w.map(z => z.via && z.via.map(([x, y]) => [ix + (x - x0) / sx * w0, iy + (y - y0) / sy * h]));
      if (fine || R <= 15) return { R, J, at, via, W: 2 * ix + w, H: 2 * iy + h, fine };
    }
  }
  /** Every wire as named pieces: lines a, b, c · signs at the start s, t, u · at the end e, f. { id, d, l } */
  function wiring(d, M) {
    const { R, J, at, via } = M, A = 12, g = 6.5, z = Math.max(4.2, R * 0.2), boxes = new Set(d.w.filter(w => w.k === 'gate').map(w => w.g));
    const edge = u => boxRim(u, R), rim = (i, u) => i >= d.n ? J : boxes.has(i) ? edge(u) : R;
    return d.w.map((w, k) => {
      const o = [], put = (id, path, l) => o.push({ id, d: path, l: l && Math.round(l) });
      const line = (id, P, Q, a, b) => { const u = unit(P, Q); put(id, `M${xy(go(P, u, a))}L${xy(go(Q, u, -b))}`, u[2] - a - b); put(id.toUpperCase(), `M${xy(go(P, u, a + 13))}L${xy(go(Q, u, -b - 9))}`); return u; };      // capital letter: the free strip around the middle of it, where it runs over another wire
      const end = (id, Q, u, v, r) => v ? put(id, arrow(go(Q, u, -r - 2), u, A, 6.6)) : put(id, bar(go(Q, u, -r - 6), u, 9.5));
      if (w.via) {
        const P = at[w.f[0][0]], Q = at[w.t], l = via[k], u = unit(P, l[0]), v = unit(l[l.length - 1], Q), way = smooth([go(P, u, R), ...l, go(Q, v, -R - 12)]); put('a', `M${xy(way[0][0])}` + way.map(c => `C${xy(c[1])} ${xy(c[2])} ${xy(c[3])}`).join(''), way.reduce((s, c) => s + Math.hypot(c[3][0] - c[0][0], c[3][1] - c[0][1]) * 1.06, 0)); put('s', dot(go(P, u, R + g), z)); end('e', Q, v, w.v, R);
      } else if (w.k === 'if' && w.f.length === 1 && w.f[0][0] === w.t) {
        const P = at[w.t], l = Math.hypot(...w.turn), v = [w.turn[0] / l, w.turn[1] / l], open = 0.62, rot = a => [v[0] * Math.cos(a) - v[1] * Math.sin(a), v[0] * Math.sin(a) + v[1] * Math.cos(a)], r = Math.max(15, R * 0.72);      // a round ear on the lamp
        const S = go(P, rot(-open), R), T = go(P, rot(open), R + 2), mid = [(S[0] + T[0]) / 2, (S[1] + T[1]) / 2], half = Math.hypot(S[0] - T[0], S[1] - T[1]) / 2, up = unit(P, mid), O = go(mid, up, Math.sqrt(Math.max(1, r * r - half * half))), out = unit(O, T), cut = w.v ? 11 / r : 6 / r, c = Math.cos(-cut), q = Math.sin(-cut), E = [O[0] + r * (out[0] * c - out[1] * q), O[1] + r * (out[0] * q + out[1] * c)], hit = [-out[1], out[0]];
        put('a', `M${xy(S)}A${f1(r)} ${f1(r)} 0 1 1 ${xy(E)}`, 4.4 * r); put('s', dot(go(P, rot(-open + 0.06), R + g), z)); if (w.v) put('e', arrow(T, unit(E, T), A, 6.6)); else put('e', bar(go(T, hit, -3), hit, 8.5));
      } else if (w.k === 'if' && w.f.length === 1) { const [i] = w.f[0], u = unit(at[i], at[w.t]), a = rim(i, u), b = rim(w.t, u); line('a', at[i], at[w.t], a, b + (w.v ? 13 : 7)); put('s', dot(go(at[i], u, a + g), z)); end('e', at[w.t], u, w.v, b); }
      else if (w.k === 'if') { w.f.forEach(([i], k) => { const u = unit(at[i], at[w.j]), a = rim(i, u); line('ab'[k], at[i], at[w.j], a, J); put('st'[k], dot(go(at[i], u, a + g), z)); }); const u = unit(at[w.j], at[w.t]), b = rim(w.t, u); line('c', at[w.j], at[w.t], J, b + (w.v ? 13 : 7)); put('n', dot(at[w.j], J)); put('p', `M${xy(go(at[w.j], [-1, 0], J * 0.55))}h${f1(J * 1.1)}M${xy(go(at[w.j], [0, -1], J * 0.55))}v${f1(J * 1.1)}`); end('e', at[w.t], u, w.v, b); }
      else if (w.k === 'two') { const u = unit(at[w.a], at[w.b]), a = rim(w.a, u), b = rim(w.b, u); line('a', at[w.a], at[w.b], a + 13, b + 13); end('f', at[w.a], [-u[0], -u[1]], 1, a); end('e', at[w.b], u, 1, b); }
      else if (w.k === 'gate') {
        /* up to the box a plain wire; from there one double line with “=” in it, and none of the signs of other wires */
        const u = unit(at[w.a], at[w.g]), v = unit(at[w.g], at[w.b]), I = edge(u), O = edge(v), r0 = rim(w.a, u), r1 = rim(w.b, v); line('a', at[w.a], at[w.g], r0, I); put('s', dot(go(at[w.a], u, r0 + g), z)); line('b', at[w.g], at[w.b], O, r1);
        const m = go(at[w.g], v, (O + v[2] - r1) / 2); put('m', dot(m, 7.8)); put('i', `M${f1(m[0] - 3.6)} ${f1(m[1] - 2.3)}h7.2M${f1(m[0] - 3.6)} ${f1(m[1] + 2.3)}h7.2`);
      } else if (w.k === 'twist') { /* two strands that change places in the middle */
        const u = unit(at[w.a], at[w.b]), n = [-u[1], u[0]], P = at[w.a], Q = at[w.b], h = 5.5, m = u[2] / 2; for (const [k, s] of [[0, 1], [1, -1]]) { const a = go(go(P, u, R + 3), n, s * h), b = go(go(Q, u, -R - 3), n, -s * h), c1 = go(go(P, u, m), n, s * h), c2 = go(go(P, u, m), n, -s * h); put('ab'[k], `M${xy(a)}C${xy(c1)} ${xy(c2)} ${xy(b)}`, u[2] - 2 * R); put('st'[k], dot(go(a, u, 4), z - 0.6)); put('ef'[k], dot(go(b, u, -4), z - 0.6)); }
      } else if (w.k === 'one') { w.l.forEach((i, k) => { line('abc'[k], at[i], at[w.j], R, J); }); put('n', dot(at[w.j], J)); put('p', `M${xy(go(at[w.j], [-0.3, -0.45], J))}l${f1(J * 0.35)} ${f1(-J * 0.2)}v${f1(J * 1.25)}`); }
      return o;
    });
  }

  /* ---------- a wire and a lamp in the state they are in. Neither knows the size of the board, so the run can draw them, too ---------- */
  const tag = item => 'switch-' + TR.hash(item.recipe || JSON.stringify(item.data)).toString(36);
  /** K: per lamp 1, 0, '?' or null. A line that speaks is a pipe with light in it; one that has nothing to say is thin and dotted. */
  function wire(id, d, k, K, no, pulse) {
    const w = d.w[k], is = (i, s) => K[i] === s ? 'live' : K[i] === 1 - s ? 'off' : '', use = (n, c) => `<use href="#${id}-${k}${n}" class="${c}"/>`, L = {}, S = [];
    if (w.k === 'if' && w.f.length === 1) { const [i, s] = w.f[0]; L.a = is(i, s); S.push(['s', 's' + s], ['e', w.v ? 'ar' : 'stop']); }
    else if (w.k === 'if') { w.f.forEach(([i, s], j) => { L['ab'[j]] = is(i, s); S.push(['st'[j], 's' + s]); }); L.c = L.a === 'off' || L.b === 'off' ? 'off' : L.a && L.b ? 'live' : ''; S.push(['n', 'nd' + (L.c === 'live' ? ' on' : '')], ['p', 'np'], ['e', w.v ? 'ar' : 'stop']); }
    else if (w.k === 'two') { L.a = K[w.a] === 1 || K[w.b] === 1 ? 'live' : K[w.a] === 0 || K[w.b] === 0 ? 'off' : ''; S.push(['f', 'ar'], ['e', 'ar']); }
    else if (w.k === 'gate') { L.a = is(w.a, 1); L.b = L.a === 'off' ? 'off' : L.a && K[w.g] !== null ? K[w.g] ? 'live' : 'hush' : 'twin'; S.push(['s', 's1'], ['m', 'eq'], ['i', 'eqs']); }
    else if (w.k === 'twist') { const v = K[w.a] === 1 || K[w.b] === 0 ? 1 : K[w.a] === 0 || K[w.b] === 1 ? 0 : null; L.a = v === null ? '' : v ? 'live' : 'off'; L.b = v === null ? '' : v ? 'off' : 'live'; S.push(['s', 's1'], ['t', 's0'], ['e', 's0'], ['f', 's1']); }
    else { w.l.forEach((i, j) => { L['abc'[j]] = is(i, 1); }); S.push(['n', 'nd'], ['p', 'np']); }
    const N = Object.keys(L), c = n => no ? 'no' : L[n]; return (w.via || w.f && w.f.length < 2 && w.f[0][0] === w.t ? '' : N.map(n => use(n.toUpperCase(), 'case')).join('')) + N.map(n => ['live', 'no', 'twin', 'hush'].includes(c(n)) ? use(n, 'rim ' + c(n)) + use(n, 'core ' + c(n)) + (c(n) === 'live' || c(n) === 'hush' ? use(n, c(n) === 'live' ? 'run' : 'run still') : '') : use(n, 'cord ' + c(n))).join('') + S.map(([n, q]) => use(n, q + (no ? ' no' : ''))).join('') + Object.keys(pulse || {}).map(n => use(n, 'pulse ' + (pulse[n] > 0 ? 'fw' : 'bw'))).join('') + N.map(n => use(n, 'hit')).join('');
  }
  const RAYS = range(8).map(k => { const a = Math.PI * (k + 0.5) / 4, c = Math.cos(a), s = Math.sin(a); return `M${f1(c * 23)} ${f1(s * 23)}L${f1(c * 28)} ${f1(s * 28)}`; }).join('');
  const SIGN = { ok: 'M-4.500 .5-1.200 4 5-4', no: 'M-4-4 4 4M4-4-4 4' };
  /** A lamp, 20 units to its rim. v: 1 lit · 0 dark · '?' both can be · null. s: a sign beside it. */
  const lamp = (v, letter, s, cls) => `<svg class="switch-b ${v === 1 ? 'lit1' : v === 0 ? 'dark0' : v === '?' ? 'open' : ''} ${cls || ''}" viewBox="-30 -30 60 60" aria-hidden="true">${v === 1 && cls !== 'own' ? `<circle class="halo" r="27"/><path class="rays" d="${RAYS}"/>` : ''}<circle class="glass" r="19"/>${v === '?' ? `<path class="half" d="M0-19a19 19 0 0 0 0 38Z"/><path class="split" d="M0-19V19"/>${cls === 'flick' ? '<circle class="off" r="18"/>' : ''}` : ''}${letter ? `<text y="${v === 0 ? 4.6 : 6.6}" text-anchor="middle">${letter}</text>` : v === '?' ? '<text y="6.600" text-anchor="middle">?</text>' : ''}${v === 0 ? `<path class="lid" d="M-7 ${letter ? 10.5 : 0}H7"/>` : ''}</svg>${s ? `<i class="switch-s ${s === '?' ? 'open' : s}">${s === '?' ? '?' : `<svg viewBox="-8 -8 16 16" aria-hidden="true"><path d="${SIGN[s]}"/></svg>`}</i>` : ''}`;

  /* ---------- the signs in words, for the wires of this board ---------- */
  const KINDS = [['if11', 'If on, then on'], ['if10', 'If on, then dark'], ['if01', 'If dark, then on'], ['if00', 'If dark, then dark'], ['two', 'Always alike'], ['joint', 'If both on, then on'], ['gate', 'If on, the lamps at “=” are alike'], ['twist', 'Never alike'], ['one', 'Exactly one is on']];
  function kinds(d) { const s = new Set(); for (const w of d.w) { if (w.k === 'if') { for (const [, x] of w.f.length > 1 ? [] : w.f) s.add('if' + x + w.v); if (w.f.length > 1) s.add('joint'); } else s.add(w.k); } return KINDS.filter(k => s.has(k[0])); }
  function glyph(k) {
    const A = [4, 9], B = [40, 9], u = [1, 0], S = (z, s) => `<path class="s${s}" d="${dot(z, 3.6)}"/>`, E = v => v ? `<path class="ar" d="${arrow(B, u, 9, 5)}"/>` : `<path class="stop" d="${bar([37, 9], u, 6)}"/>`, L = (a, b, y) => `<path class="cord" d="M${a} ${y || 9}H${b}"/>`;
    const m = /^if(\d)(\d)$/.exec(k), g = m ? L(4, m[2] === '1' ? 32 : 37) + S(A, +m[1]) + E(+m[2]) : k === 'two' ? L(12, 32) + `<path class="ar" d="${arrow([4, 9], [-1, 0], 9, 5)}"/>` + E(1) : k === 'joint' ? '<path class="cord" d="M4 4 17 9 4 14M17 9H32"/>' + S([4, 4], 1) + S([4, 14], 1) + `<path class="nd" d="${dot([17, 9], 4.8)}"/><path class="np" d="M14.200 9h5.600M17 6.200v5.600"/>` + E(1)
      : k === 'gate' ? L(4, 14) + S(A, 1) + '<rect class="box" x="13" y="2.500" width="13" height="13" rx="3"/>' + '<path class="cord" d="M26 6.800H43M26 11.200H43"/>' + `<path class="eq" d="${dot([35, 9], 5.4)}"/><path class="eqs" d="M32.500 7.300h5M32.500 10.700h5"/>` : k === 'twist' ? '<path class="cord" d="M4 5C20 5 24 13 40 13M4 13C20 13 24 5 40 5"/>' + S([5, 5], 1) + S([5, 13], 0) + S([39, 13], 0) + S([39, 5], 1) : '<path class="cord" d="M4 9H40M22 9V1"/>' + `<path class="nd" d="${dot([22, 9], 5)}"/><path class="np" d="M20.500 7.800 22.300 6.600V12"/>`;
    return `<svg class="switch-g" viewBox="0 0 44 18" aria-hidden="true">${g}</svg>`;
  }
  const RULE = 'Every wire holds. Nothing else is known.';
  /** The rows of the legend: as many signs side by side as there is room for. Large text grows here, too, but only as far as the line under it still fits a small phone. */
  const big = fs => Math.min(fs, 1.12), rowsOf = (d, w, fs) => { const out = [[]]; let x = 0; for (const k of kinds(d)) { const l = 43 + k[1].length * 7.3 * big(fs); if (x && x + 12 + l > w) { out.push([]); x = 0; } x += (x ? 12 : 0) + l; out[out.length - 1].push(k); } return out; };
  const legend = (d, w) => `<div class="switch-key">${rowsOf(d, w, TR.ui && TR.ui.fs || 1).map(r => `<div>${r.map(([k, t]) => `<span>${glyph(k)}${t}</span>`).join('')}</div>`).join('')}</div><p class="switch-rule">${RULE}</p>`;

  /* ---------- the board ---------- */
  const won = (d, w) => { const N = net(d); return w.won ? N.marks : null; }, off = d => d.set.map(() => null);
  /** One lamp before Check, or after it was solved. */
  const inner = (d, i, w) => { const k = d.ask.indexOf(i), T = won(d, w), v = T ? T[i] : k >= 0 ? w.m[k] : d.set[i]; return lamp(v, LET[i], T ? k >= 0 ? 'ok' : null : w.bad === i ? 'no' : k >= 0 && v === '?' ? '?' : null, T && v === '?' ? 'flick' : k >= 0 && !T ? 'own' : ''); };
  const foot = (d, w, fs) => rowsOf(d, w, fs).length * 20 * big(fs) + 12 + 18 * big(fs);
  function plate(item, w, box) {
    const d = item.data, id = tag(item), fs = TR.ui && TR.ui.fs || 1, M = measure(d, Math.min(box.w, 560), box.h - (box.wide ? 0 : foot(d, box.w, fs))), V = wiring(M.d || d, M), K = won(d, w) || off(d), gates = new Set(d.w.filter(x => x.k === 'gate').map(x => x.g));
    const at = i => `left:${f1(M.at[i][0])}px;top:${f1(M.at[i][1])}px`, name = i => { const v = w.m[d.ask.indexOf(i)]; return `Lamp ${LET[i]}, ${v === 1 ? 'on' : v === 0 ? 'dark' : v === '?' ? 'can’t be known' : 'no mark yet'}`; };
    return `<div class="switch" style="--r:${M.R}px;width:${Math.round(Math.min(box.w, 560))}px"><div class="switch-board" style="width:${Math.round(M.W)}px;height:${Math.round(M.H)}px">`
      + range(d.n).map(i => { const k = d.ask.indexOf(i), case_ = gates.has(i) ? '<i class="switch-box"></i>' : '', in_ = `${case_}<span data-at="l${i}">${inner(d, i, w)}</span>`; return k < 0 ? `<div class="switch-lamp" style="${at(i)}">${in_}</div>` : `<button class="switch-lamp switch-ask${gates.has(i) ? ' switch-in' : ''}${w.m[k] !== null ? ' switch-set' : ''}${w.s === i ? ' switch-sel' : ''}" data-do="l${i}" aria-label="${name(i)}" style="${at(i)}">${in_}</button>`; }).join('')
      + `<svg class="switch-wires" width="${Math.round(M.W)}" height="${Math.round(M.H)}" aria-hidden="true"><defs>${V.map((o, k) => o.map(x => `<path id="${id}-${k}${x.id}" d="${x.d}"/>`).join('')).join('')}</defs>${V.map((o, k) => `<g class="switch-w" data-at="w${k}" style="--l:${Math.ceil(Math.max(...o.map(x => x.l || 0)) * 1.12 + 6)}">${wire(id, d, k, K)}</g>`).join('')}</svg></div>${box.wide ? '' : legend(d, box.w)}</div>`;
  }
  const KEYS = [['on', 1, 'On'], ['dark', 0, 'Dark'], ['open', '?', 'Can’t be known']];
  function tools(item, w, box) {
    const k = item.data.ask.indexOf(w.s), v = k < 0 ? null : w.m[k];
    return `<div class="switch-tools${box && box.wide ? ' side' : ''}"><div class="switch-keys">${KEYS.map(([id, s, t]) => `<button class="key" data-do="${id}" aria-pressed="${v === s}">${lamp(s)}<b>${t}</b></button>`).join('')}</div>${box && box.wide ? legend(item.data, box.w) : ''}</div>`;
  }

  /* ---------- the run ---------- */
  const st = s => s ? 'on' : 'dark', lamps = l => list(l.map(i => LET[i]));
  /** A wire in words, as the thing that can't hold. x: the lamp the sentence began with. */
  function said(d, k, x) {
    const w = d.w[k];
    if (w.k === 'if') return w.f.length > 1 ? `the joint of ${lamps(w.f.map(q => q[0]).sort())}` : w.f[0][0] === w.t ? w.t === x ? 'its own wire' : `the wire at ${LET[w.t]}` : `the wire from ${LET[w.f[0][0]]} to ${LET[w.t]}`;
    return w.k === 'two' ? `the wire between ${lamps([w.a, w.b].sort())}` : w.k === 'gate' ? `the wire from ${LET[w.a]} through ${LET[w.g]}` : w.k === 'twist' ? `the twist between ${lamps([w.a, w.b].sort())}` : `the 1 of ${lamps(w.l)}`;
  }
  const refuse = (d, i, s, k) => `With ${LET[i]} ${st(s)}, ${said(d, k, i)} can’t hold.`;
  /** Along which pieces of wire k the news goes that settles lamp i, and which way. */
  function news(d, k, i, K) {
    const w = d.w[k];
    if (w.k === 'if') return w.f.length === 1 ? { a: i === w.t ? 1 : -1 } : i === w.t ? {} : { c: -1, ['ab'[w.f.findIndex(q => q[0] === i)]]: -1 };
    if (w.k === 'gate') { return i === w.b ? {} : i === w.g ? { b: -1 } : { b: -1, a: -1 }; }
    if (w.k === 'one') return Object.fromEntries(w.l.map((j, q) => ['abc'[q], j === i ? -1 : 1]));
    return w.k === 'two' ? { a: i === w.b ? 1 : -1 } : { a: i === w.b ? 1 : -1, b: i === w.b ? 1 : -1 };
  }
  /** The board in pictures, one after the other; only what changes becomes a step. a: the player's marks; blank: they stay hidden until the way gets there. */
  function film(item, a, blank) {
    const d = item.data, id = tag(item), N = net(d), P = path(d), idx = i => d.ask.indexOf(i), truth = i => N.marks[i], sign = {}, last = {}, steps = []; let t = 0, K = d.set.slice(), end = null;
    d.w.forEach((w, k) => { last['w' + k] = wire(id, d, k, off(d)); }); range(d.n).forEach(i => { last['l' + i] = inner(d, i, { m: a }); });
    /** o: K what the wires know · L lamps shown otherwise · tried: lamps that stand so only for the sake of the argument · no: the wire that breaks · pulse · bad: where it stops */
    const frame = o => {
      const F = o.K || K, out = [], put = (at, html) => { if (last[at] === html && o.bad !== at) return; last[at] = html; out.push({ at, show: html, ok: true, t }); };
      d.w.forEach((w, k) => put('w' + k, wire(id, d, k, F, o.no === k, (o.pulse || {})[k])));
      range(d.n).forEach(i => { const v = F[i] !== null ? F[i] : idx(i) >= 0 && !blank ? a[idx(i)] : null; put('l' + i, lamp(v, LET[i], sign[i] || (F[i] === null && v === '?' ? '?' : null), (o.tried || []).includes(i) ? 'try' : o.last && v === '?' ? 'flick' : F[i] === null && idx(i) >= 0 ? 'own' : '')); });
      if (o.bad) { const j = out.findIndex(s => s.at === o.bad), [s] = out.splice(j, 1); s.ok = false; out.push(s); }
      steps.push(...out); t++;
    };
    const ahead = (wave, F) => { const p = {}; for (const [k, i] of wave || []) { const n = news(d, k, i, F); if (Object.keys(n).length) p[k] = Object.assign(p[k] || {}, n); } return p; };
    const stop = (i, say, at) => { end = { say, at, i }; }, wrong = i => idx(i) >= 0 && a[idx(i)] !== truth(i), waveAt = j => P.steps[j] && P.steps[j].flow;
    frame({ pulse: ahead(waveAt(0), K) });
    for (let j = 0; j < P.steps.length && !end; j++) {
      const s = P.steps[j];
      if (s.flow) {
        const bad = uniq(s.flow.map(x => x[1])).sort((x, y) => x - y).find(wrong), F = K.slice();
        for (const [, i, v] of s.flow) if (!(idx(i) >= 0 && wrong(i))) { F[i] = v; if (idx(i) >= 0) sign[i] = 'ok'; } K = F;
        if (bad !== undefined) { const [k, , v] = s.flow.find(x => x[1] === bad), G = K.slice(); G[bad] = 1 - v; sign[bad] = 'no'; frame({ K: G, no: k, bad: 'w' + k }); stop(bad, refuse(d, bad, 1 - v, k), 'w' + k); }
        else frame({ pulse: ahead(waveAt(j + 1), K) });
      } else {
        const { i, s: v, waves, no } = s.try, bad = wrong(i), G = K.slice(), tried = [i]; G[i] = v; frame({ K: G.slice(), tried: tried.slice(), pulse: ahead(waves[0], G), no: waves.length ? undefined : no });
        waves.forEach((w, q) => { for (const [, x, u] of w) { G[x] = u; tried.push(x); } const over = q === waves.length - 1; if (over && bad) sign[i] = 'no'; frame({ K: G.slice(), tried: tried.slice(), pulse: over ? undefined : ahead(waves[q + 1], G), no: over ? no : undefined, bad: over && bad ? 'w' + no : undefined }); });
        if (bad) { if (!waves.length) { sign[i] = 'no'; steps.push({ at: 'l' + i, show: lamp(v, LET[i], 'no', 'try'), ok: true, t: t - 1 }, { at: 'w' + no, ok: false, t: t - 1 }); } stop(i, refuse(d, i, v, no), 'w' + no); }
        else { K = K.slice(); K[i] = 1 - v; if (idx(i) >= 0) sign[i] = 'ok'; frame({ pulse: ahead(waveAt(j + 1), K) }); }
      }
    }
    if (end) return { steps, end };
    const open = d.ask.filter(i => truth(i) === '?'), lying = open.filter(wrong), all = m => range(d.n).map(i => on(m, i)), few = m => range(d.n).reduce((s, i) => s + on(m, i), 0);
    if (lying.length) { const x = lying[0], miss = m => lying.filter(i => on(m, i) !== a[idx(i)]).length, m = N.ways.filter(m => on(m, x) !== a[idx(x)]).sort((p, q) => miss(q) - miss(p) || few(p) - few(q))[0]; sign[x] = 'no'; frame({ K: all(m), bad: 'l' + x }); stop(x, `Here ${LET[x]} is ${st(on(m, x))}, and every wire holds.`, 'l' + x); return { steps, end }; }
    if (open.length) { for (const m of both(d, open)) frame({ K: all(m) }); for (const i of open) sign[i] = 'ok'; }
    frame({ K: N.marks, last: true }); return { steps, end: null };
  }
  /** Two ways the lamps can stand (or a few more) that together show every open lamp on and dark. */
  function both(d, open) {
    const W = net(d).ways, few = m => range(d.n).reduce((s, i) => s + on(m, i), 0), left = new Set(open.flatMap(i => [i + '.1', i + '.0'])), out = []; let from = W;
    while (left.size) { const gain = m => open.filter(i => left.has(i + '.' + on(m, i))).length, far = m => out.length ? -few(m ^ out[out.length - 1]) : few(m), m = from.slice().sort((p, q) => gain(q) - gain(p) || far(q) - far(p))[0]; out.push(m); for (const i of open) left.delete(i + '.' + on(m, i)); }
    return out;
  }
  const judge = (item, a) => ({ right: TR.same(a, item.answer) });
  /** “B is dark, C and D are on. A can’t be known.” */
  const sum = (d, a) => { const g = v => d.ask.filter((_, k) => a[k] === v), be = (l, w) => l.length ? `${lamps(l)} ${l.length > 1 ? 'are' : 'is'} ${w}` : '', sure = [be(g(1), 'on'), be(g(0), 'dark')].filter(Boolean).join(', '); return (sure ? sure + '. ' : '') + (g('?').length ? `${lamps(g('?'))} can’t be known.` : 'Every wire holds.'); };
  function run(item, a) { const d = item.data, f = film(item, a); return f.end ? { end: 'breaks', say: f.end.say, steps: f.steps, work: { m: a.slice(), s: f.end.i, bad: f.end.i } } : { end: 'right', say: sum(d, a), steps: f.steps, work: { m: a.slice(), s: null, won: 1 } }; }
  const tell = item => ({ say: item.data.why, steps: film(item, item.answer, true).steps, work: { m: item.answer.slice(), s: null } });

  /* ---------- for ears, and small ---------- */
  function told(d, k) {
    const w = d.w[k], L = i => LET[i], is = (i, s) => `${L(i)} is ${st(s)}`;
    if (w.k === 'if') return w.f.length > 1 ? `if ${is(...w.f[0])} and ${is(...w.f[1])}, ${is(w.t, w.v)}` : `if ${is(...w.f[0])}, ${is(w.t, w.v)}`;
    return w.k === 'two' ? `${lamps([w.a, w.b])} stand alike` : w.k === 'gate' ? `while ${L(w.a)} is on, ${L(w.b)} stands like ${L(w.g)}` : w.k === 'twist' ? `${lamps([w.a, w.b])} never stand alike` : `exactly one of ${lamps(w.l)} is on`;
  }
  function words(item, w) {
    const d = item.data, g = v => range(d.n).filter(i => d.set[i] === v), own = d.ask.map((i, k) => w.m[k] === null ? '' : `${LET[i]} ${w.m[k] === '?' ? 'can’t be known' : 'is ' + st(w.m[k])}`).filter(Boolean);
    return `${d.n} lamps. ${g(1).length ? `On: ${lamps(g(1))}. ` : ''}${g(0).length ? `Dark: ${lamps(g(0))}. ` : ''}${g(1).length + g(0).length ? '' : 'No lamp is given. '}Ringed: ${lamps(d.ask)}. Wires: ${d.w.map((_, k) => told(d, k)).join('; ')}. ${RULE}${own.length ? ` Your marks: ${own.join(', ')}.` : ''}`;
  }
  function thumb(item, b) {
    const d = item.data, T = net(d).marks, xs = d.at.map(p => p[0]), ys = d.at.map(p => p[1]), x0 = Math.min(...xs), y0 = Math.min(...ys), sx = Math.max(...xs) - x0 || 1, sy = Math.max(...ys) - y0 || 1, at = d.at.map(([x, y]) => [14 + (x - x0) / sx * 132, 11 + (y - y0) / sy * 50]);
    const line = (i, j, s) => `<path class="switch-t${s ? ' live' : ''}" d="M${xy(at[i])}L${xy(at[j])}"/>`, lit = i => T[i] === 1;
    const lines = d.w.map(w => w.k === 'if' ? w.f.length > 1 ? w.f.map(([i, s]) => line(i, w.j, T[i] === s)).join('') + line(w.j, w.t, w.f.every(([i, s]) => T[i] === s)) : w.f[0][0] === w.t ? '' : line(w.f[0][0], w.t, T[w.f[0][0]] === w.f[0][1]) : w.k === 'gate' ? line(w.a, w.g, lit(w.a)) + line(w.g, w.b, lit(w.a)) : w.k === 'one' ? w.l.map(i => line(i, w.j, lit(i))).join('') : line(w.a, w.b, lit(w.a) || lit(w.b))).join('');
    return `<svg viewBox="0 0 160 72" width="${b.w}" height="${b.h}" class="switch-thumb">${lines}${range(d.n).map(i => `<circle class="switch-l ${lit(i) ? 'lit1' : T[i] === 0 ? 'dark0' : ''}" cx="${f1(at[i][0])}" cy="${f1(at[i][1])}" r="7.500"/>${T[i] === '?' ? `<text x="${f1(at[i][0])}" y="${f1(at[i][1] + 3.6)}" text-anchor="middle" font-size="10.500" font-weight="700">?</text>` : ''}`).join('')}</svg>`;
  }

  const ASK = 'Which ringed lamps are on, which dark? Which can’t be known?';
  const next = (d, m, s) => { const n = d.ask.length, k = d.ask.indexOf(s); for (let q = 1; q <= n; q++) { const j = (k + q) % n; if (m[j] === null) return d.ask[j]; } return s; };
  const keep = (w, n) => { if (w.bad !== undefined) n.bad = w.bad; return n; };
  TR.place({
    id: 'switch', name: 'Switchboard', version: 1,
    how: 'The start of a wire shows when it speaks: while its lamp is on, or while it is dark. The end shows what it says. A wire through a box says that the lamps on both sides of the “=” are alike. The signs under the board say the same in words. Tap a ringed lamp, then “On”, “Dark” or “Can’t be known”. “Check” sends the current through the wires.',
    levels: ['Follow the light', 'Dark tells you, too', 'Joints, rings, boxes', 'What if it were on?', 'One tells on another', 'Both ways at once'],
    ideas: [], script: {}, ASK,
    start: item => ({ m: item.data.ask.map(() => null), s: item.data.ask[0] }),
    plate, tools, toolsHeight: (item, v) => v.wide ? 148 : 58,
    tap(item, w, id) {
      const d = item.data, L = /^l(\d)$/.exec(id); if (w.won) return w; if (L) return d.ask.includes(+L[1]) && w.s !== +L[1] ? keep(w, { m: w.m, s: +L[1] }) : w;
      const key = KEYS.find(k => k[0] === id), k = d.ask.indexOf(w.s); if (!key || k < 0) return w;
      const m = w.m.slice(); const left = w.s === w.bad ? {} : w; if (m[k] === key[1]) { m[k] = null; return keep(left, { m, s: w.s }); } const fresh = m[k] === null; m[k] = key[1]; return keep(left, { m, s: fresh ? next(d, m, w.s) : w.s });
    },
    main: (item, w) => { const k = w.m.indexOf(null); return { label: 'Check', ready: k < 0, final: true, why: k < 0 ? '' : `${LET[item.data.ask[k]]} has no mark yet.` }; },
    ask: (item, w) => w.won ? ASK : w.bad !== undefined ? `${LET[w.bad]} was wrong, the other marks are still there. On, dark, or can’t be known?` : w.m.every(x => x !== null) ? 'All marked. Check, or change one.' : `${w.m.every(x => x === null) ? 'Every ringed lamp needs a mark. First ' : ''}${LET[w.s === null ? item.data.ask[w.m.indexOf(null)] : w.s]}: on, dark, or can’t it be known?`,
    value: (item, w) => w.m.slice(), fill: (item, a) => ({ m: a.slice(), s: null }), judge, run, tell,
    refuted: (item, a) => { if (judge(item, a).right || a.some(x => x === null)) return null; const e = film(item, a).end; return e && { at: e.at }; },
    why: item => item.data.why, words, thumb,
    keys(item, w) { const d = item.data, k = { 1: 'on', 2: 'dark', 3: 'open', '?': 'open' }, j = Math.max(0, d.ask.indexOf(w.s)), n = d.ask.length; k.ArrowRight = k.ArrowDown = 'l' + d.ask[(j + 1) % n]; k.ArrowLeft = k.ArrowUp = 'l' + d.ask[(j + n - 1) % n]; for (const i of d.ask) k[LET[i]] = k[LET[i].toLowerCase()] = 'l' + i; return k; },
    looks: item => [{ m: item.data.ask.map(() => '?'), s: item.data.ask[0] }],
    demo: item => { const d = item.data, l = range(d.n).filter(i => d.set[i] !== null), put = (i, v, t) => ({ at: 'l' + i, show: lamp(v, LET[i]), ok: true, t }); return l.map(i => put(i, null, 0)).concat(l.map((i, k) => put(i, d.set[i], k + 1))); }      // on the card: the given lamps are switched
  });
  const S = TR.places.switch.S = { LET, on, lampsOf, holds, net, marks, follow, attempt, path, lay, place, measure, kinds, lamps, st, said, film, both, sum };
})();
