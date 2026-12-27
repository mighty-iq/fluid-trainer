/* One is wrong. A row or a small table of figures follows a rule, except for one piece. The player taps it and puts it right with the figure keys. One judgement at the end.
   data: { form: 'row' (one after the other, a thread goes through it) | 'table' | 'res' (what stands on the left gives the piece on the right) | 'wall' (every brick lies on two),
           C: columns, rows: bricks per row (wall, from the top), t: the pieces in reading order, only: the cells that can be tapped (res),
           count: [1, 1, 0, 1] the looks that count here, waves: [[cell …] …] the order in which the pattern is read, tags: a short sign per cell once the rule is known, tint: its group (1 to 4),
           scene: what else shows the rule then ('water' | 'fold' | 'turn' | 'path' | 'edges'), path: the four places of the mended piece when the board turns, door: the reading behind the wrong door, by its key, right, why }
   answer: [cell, piece], a piece is [shape, fill, size, count]
   work:   { at: the tapped cell or null, p: what the keys made of it }; back: another one was changed before and has just gone back; done, told: the plate shows the rule

   readings(d, t): what somebody could take for the rule, one look at a time. A puzzle is only dealt if no reading as light as the true one, or up to 1 heavier, wants another piece changed (fair). */
(function () {
  'use strict';
  const TR = globalThis.TR, W = TR.worlds.figures, cap = W.cap, NAME = W.names, LOOK = W.table.thing, NTH = ['', 'first', 'second', 'third', 'fourth', 'fifth', 'sixth'];
  const span = n => Array.from({ length: n }, (_, i) => i), mod = (a, m) => ((a % m) + m) % m, put = (a, f, v) => { const b = a.slice(); b[f] = v; return b; }, inside = (f, v) => v >= W.lo[f] && v <= W.hi[f], values = f => { const l = []; for (let v = W.lo[f]; v <= W.hi[f]; v++) l.push(v); return l; };
  const an = s => (/^[aeiou]/.test(s) ? 'an ' : 'a ') + s, A = (f, v) => f === 0 ? an(W.word(0, v)) : f === 3 ? ['', 'a single one', 'a pair', 'a group of three', 'a group of four'][v] : an(W.word(f, v) + ' one');

  /* ---------- where a cell stands ---------- */
  const kept = new Map(), keyOf = d => d.form + d.t.length + '.' + d.C + '.' + (d.rows || '');
  /** { n, R, C, row: [], col: [], at(r, c) → cell or -1, below: [[left, right] | null] (wall) } */
  function board(d) {
    const key = keyOf(d); if (kept.has(key)) return kept.get(key);
    const n = d.t.length, C = d.C, row = [], col = [], start = [];
    if (d.rows) { let i = 0; d.rows.forEach((m, r) => { start.push(i); for (let c = 0; c < m; c++) { row.push(r); col.push(c); i++; } }); } else for (let i = 0; i < n; i++) { row.push(Math.floor(i / C)); col.push(i % C); if (i % C === 0) start.push(i); }
    const R = start.length, at = (r, c) => r < 0 || c < 0 || r >= R || c >= (d.rows ? d.rows[r] : C) || start[r] + c >= n ? -1 : start[r] + c, B = { n, R, C, row, col, at, all: span(n) };
    if (d.rows) B.below = span(n).map(i => row[i] + 1 < R ? [at(row[i] + 1, col[i]), at(row[i] + 1, col[i] + 1)] : null);
    B.near = span(n).map(i => [[0, -1], [0, 1], [-1, 0], [1, 0]].map(([a, b]) => at(row[i] + a, col[i] + b)).filter(j => j >= 0));
    B.plans = plans(d.form, B); kept.set(key, B); return B;
  }
  /** The cells of a table round the edge to the middle. */
  function snail(R, C) { const l = []; let a = 0, b = R - 1, c = 0, e = C - 1; while (a <= b && c <= e) { for (let j = c; j <= e; j++) l.push([a, j]); a++; for (let i = a; i <= b; i++) l.push([i, e]); e--; if (a <= b) { for (let j = e; j >= c; j--) l.push([b, j]); b--; } if (c <= e) { for (let i = b; i >= a; i--) l.push([i, c]); c++; } } return l; }

  /* ---------- readings ----------
     { key, id, w, f, g?, exp: [what it wants in every cell], off: [cells it gets wrong], fix: [[cell, piece] …] every single change that makes it right, order: the cells as this reading goes through them, tell }
     w: how soon somebody thinks of it, light ones first */
  /** Partitions of the board: cells of one class must have the same value (plus `add`, for steps). */
  function plans(form, B) {
    const { n, R, C, row, col } = B, L = [], all = span(n), down = all.slice().sort((a, b) => col[a] - col[b] || row[a] - row[b]), add = (id, w, fn, x) => { const raw = all.map(fn), ids = [...new Set(raw)], cls = raw.map(v => ids.indexOf(v)); if (n - ids.length >= 3) L.push(Object.assign({ id, w, cls, order: all }, x)); };
    add('all', 0, () => 0, { tell: f => `the same ${LOOK[f]} everywhere` });
    if (form === 'row') {
      for (let p = 2; p < 7; p++) if (n >= 2 * p) add('lap' + p, [0, 0, 1, 1.5, 2, 3, 3.5][p], i => i % p, { tell: f => `every ${NTH[p]} one has the same ${LOOK[f]}` });
      for (const r of [2, 3, 4]) if (n > 2 * r) add('block' + r, 2, i => Math.floor(i / r), { tell: f => `always ${W.nums(r)} with the same ${LOOK[f]}` });
      if (C > 4) add('line', 2, i => row[i], { tell: f => `one ${LOOK[f]} for each line` });
      // groups that get one longer or one shorter; the last one may be cut off if they grow
      for (const a of [1, 2, 3, 4, 5]) { const l = []; for (let k = a; l.length < n; k++) for (let q = 0; q < k && l.length < n; q++) l.push(k); add('grow' + a, 3, i => l[i], { tell: () => 'each group is one longer' }); }
      for (let top = 2; top < 7; top++) for (let low = 1; low < top; low++) if ((top + low) * (top - low + 1) / 2 === n) { const l = []; for (let k = top; k >= low; k--) for (let q = 0; q < k; q++) l.push(k); add('shrink' + top, 3, i => l[i], { tell: () => 'each group is one shorter' }); }
      if (C % 2 === 0) add('chess', 2, i => (row[i] + col[i]) % 2, { tell: f => `the ${LOOK[f]}s take turns like on a chessboard` });
      add('ends', 2.5, i => Math.min(i, n - 1 - i), { tell: f => `the ${LOOK[f]}s are the same from both ends` });
    } else if (form === 'table') {
      const square = R === C, orbit = (...fn) => i => Math.min(...fn.map(g => B.at(...g(row[i], col[i])))), I = (r, c) => [r, c], H = (r, c) => [r, C - 1 - c], V = (r, c) => [R - 1 - r, c], Z = (r, c) => [R - 1 - r, C - 1 - c];
      add('rows', 1, i => row[i], { tell: f => `one ${LOOK[f]} for each row` }); add('cols', 1, i => col[i], { order: down, tell: f => `one ${LOOK[f]} for each column` });
      for (const d of [1, -1]) { add('along' + d, 2, i => row[i], { step: all.map(i => d * col[i]), tell: f => `${W.table.step(f, d)} each time, along the row` }); add('down' + d, 2, i => col[i], { step: all.map(i => d * row[i]), order: down, tell: f => `${W.table.step(f, d)} each time, down the column` }); }
      add('chess', 1.5, i => (row[i] + col[i]) % 2, { tell: f => `the ${LOOK[f]}s take turns like on a chessboard` });
      for (const s of [1, -1]) for (const m of [3, 4]) if (Math.max(R, C) >= m) add('slant' + m + s, m === 3 ? 2.5 : 3, i => mod(col[i] + s * row[i], m), { tell: f => `one ${LOOK[f]} for each slanted line` });
      add('sides', 2, orbit(I, H), { tell: f => `the ${LOOK[f]}s are the same left and right` }); add('flip', 2, orbit(I, V), { tell: f => `the ${LOOK[f]}s are the same top and bottom` }); add('fold', 2.5, orbit(I, H, V, Z), { tell: f => `the ${LOOK[f]}s match on all four sides` }); add('half', 3, orbit(I, Z), { tell: f => `the ${LOOK[f]}s are the same upside down` });
      if (square) for (const [id, twin] of [['diag', i => B.at(col[i], row[i])], ['diagback', i => B.at(C - 1 - col[i], C - 1 - row[i])]]) add(id, 3, i => Math.min(i, twin(i)), { tell: f => `the ${LOOK[f]}s are the same across the corner` });
      if (square) add('quarter', 3.5, orbit(I, (r, c) => [c, C - 1 - r], Z, (r, c) => [C - 1 - c, r]), { tell: f => `the ${LOOK[f]}s are the same after a quarter turn` });
      if (square) add('rings', 2.5, i => Math.min(row[i], col[i], R - 1 - row[i], C - 1 - col[i]), { tell: f => `one ${LOOK[f]} for each ring` });
      const round = snail(R, C).map(([r, c]) => B.at(r, c)), there = all.slice().sort((a, b) => row[a] - row[b] || (row[a] % 2 ? col[b] - col[a] : col[a] - col[b]));
      for (let p = 2; p < 6; p++) for (const [id, w, order, how, ok] of [['page', 2.5, all, 'read like a page', C % p], ['downpage', 3, down, 'read downwards', R % p], ['plough', 3.5, there, 'there and back', C % p], ['snail', 4, round, 'round like a snail', true]]) if (ok && n >= 2 * p) add(id + p, w + (p > 3 ? 0.5 : 0), i => order.indexOf(i) % p, { order, tell: f => `every ${NTH[p]} one has one ${LOOK[f]}, ${how}` });
    } else if (form === 'wall') {
      const rowsUp = all.slice().sort((a, b) => row[b] - row[a] || col[a] - col[b]); B.up = rowsUp;
      add('rows', 1, i => row[i], { tell: f => `one ${LOOK[f]} for each row` }); add('sides', 2, i => { const m = col.filter((_, j) => row[j] === row[i]).length; return B.at(row[i], Math.min(col[i], m - 1 - col[i])); }, { tell: f => `the ${LOOK[f]}s are the same left and right` });
      add('left', 2, i => col[i], { tell: f => `one ${LOOK[f]} for each slanted line` }); add('right', 2, i => row[i] - col[i], { tell: f => `one ${LOOK[f]} for each slanted line` });
      add('turns', 1.5, i => col[i] % 2, { tell: f => `the ${LOOK[f]}s take turns in every row` });
      for (let p = 2; p < 5; p++) add('page' + p, 2.5, i => i % p, { tell: f => `every ${NTH[p]} one has one ${LOOK[f]}, read like a page` });
    }
    return L;
  }
  /** Cells of one class have one value: the most common one is what the reading wants (of two equally common ones the first). Null if more than `most` cells are off. */
  const seenN = new Int16Array(1024), topN = new Int16Array(64), topX = new Int16Array(64), sizeN = new Int16Array(64);
  function agree(t, f, cls, step, most) {
    const n = t.length, used = []; let all = 0, good = 0, kinds = 0;
    for (let i = 0; i < n; i++) { const c = cls[i]; if (c < 0) continue; const x = t[i][f] - (step ? step[i] : 0) + 6, k = c * 16 + x; if (!sizeN[c]++) { kinds++; topN[c] = 0; } if (!seenN[k]++) used.push(k); all++; }
    for (const k of used) { const c = k >> 4; if (seenN[k] > topN[c]) { topN[c] = seenN[k]; topX[c] = k & 15; } }
    for (const k of used) { const c = k >> 4; if (sizeN[c]) { good += topN[c]; } sizeN[c] = 0; seenN[k] = 0; }
    if (all - good > (most === undefined ? 4 : most)) return null;
    const exp = new Array(n), off = [], fix = [];
    for (let i = 0; i < n; i++) { const c = cls[i]; if (c < 0) continue; exp[i] = topX[c] - 6 + (step ? step[i] : 0); if (exp[i] !== t[i][f]) off.push(i); }
    if (off.length === 1) { const i = off[0]; let mate = -1, mates = 0; for (let j = 0; j < n; j++) if (j !== i && cls[j] === cls[i]) { mates++; mate = j; } if (inside(f, exp[i])) fix.push([i, put(t[i], f, exp[i])]); if (mates === 1) { const v = t[i][f] - (step ? step[i] - step[mate] : 0); if (inside(f, v)) fix.push([mate, put(t[mate], f, v)]); } }
    return { exp, off, fix, sure: all - kinds, kinds };
  }
  /** What stands in every cell is known: compare. */
  function against(t, f, exp, most) { const off = [], fix = []; let sure = 0; for (let i = 0; i < t.length; i++) { if (exp[i] === undefined) continue; if (exp[i] === t[i][f]) sure++; else if (off.push(i) > most) return null; } if (off.length === 1 && inside(f, exp[off[0]])) fix.push([off[0], put(t[off[0]], f, exp[off[0]])]); return { exp, off, fix, sure }; }
  /** All single pieces that make `holds` true, changing only these looks. A look that decides (all but the first) only takes values that are seen on the board. */
  function mend(d, t, looks, holds) {
    const res = [], cells = d.only || span(t.length), vals = looks.map((f, k) => k ? [...new Set(t.map(p => p[f]))] : values(f)); for (const i of cells) { const old = t[i]; let l = [old]; looks.forEach((f, k) => { l = l.flatMap(p => vals[k].map(v => put(p, f, v))); }); for (const p of l) { if (W.look(p) === W.look(old)) continue; const x = t.slice(); x[i] = p; if (holds(x)) res.push([i, p]); } } return res;
  }

  const RANGE = [[], [[0, 2]], [[0, 2]], [[1, 4], [1, 3], [2, 4]]], tri = (k, p) => { const q = mod(k, p); return q <= p / 2 ? q : p - q; }, SIZE = [4, 3, 3, 4], next = (f, v, s) => W.lo[f] + mod(v - W.lo[f] + s, SIZE[f]), gap = (f, a, b) => mod(b - a, SIZE[f]);
  /** Rules in which one piece tells something about another. holds(t): is it true everywhere? off(t): the pieces at which it is broken, seen from the piece before. */
  const LINK = {
    again: (f, g, u) => ({ w: 4, looks: [f, g], ok: (a, b) => (a[f] === b[f]) === (a[g] === u), tell: `after ${A(g, u)} the same ${LOOK[f]} again` }),
    apart: (f, g, u) => ({ w: 4, looks: [f, g], ok: (a, b) => (a[f] !== b[f]) === (a[g] === u), tell: `after ${A(g, u)} another ${LOOK[f]}, else the same again` }),
    turn: (f, g, u) => ({ w: 4.5, looks: [f, g], ok: null, tell: `${A(g, u)} turns it round` }),
    sets: (f, g) => ({ w: 4, looks: [f, g], ok: null, tell: `the ${LOOK[g]} tells how it goes on` })
  };
  const steps = (t, f) => { const l = []; for (let i = 1; i < t.length; i++) l.push(gap(f, t[i - 1][f], t[i][f])); return l; };
  /** Which steps a value of g makes, if every step after it is the same: { map, bad: how many steps don't fit } */
  function stepsBy(t, f, g) { const s = steps(t, f), by = {}; s.forEach((x, i) => { const v = t[i][g]; (by[v] = by[v] || {})[x] = (by[v][x] || 0) + 1; }); const map = {}; for (const v in by) map[v] = +Object.keys(by[v]).sort((a, b) => by[v][b] - by[v][a] || a - b)[0]; return { map, off: s.map((x, i) => x === map[t[i][g]] ? -1 : i + 1).filter(i => i > 0) }; }
  /** One by one, up or down; after a piece with this look it goes the other way. m: how many values there are before it starts again from the other end */
  function turned(t, f, g, u, ring) { const m = ring || SIZE[f], s = t.slice(1).map((p, i) => mod(p[f] - t[i][f], m)), off = []; let d = s[0] === 1 ? 1 : s[0] === m - 1 ? -1 : 0; if (!d) { off.push(1); d = s[1] === 1 ? 1 : -1; } for (let i = 1; i < s.length; i++) { if (t[i][g] === u) d = -d; if (s[i] !== mod(d, m)) { off.push(i + 1); if (s[i] === 1 || s[i] === m - 1) d = s[i] === 1 ? 1 : -1; } } return off; }

  /** o: { from, upto: only readings of these weights (from < w <= upto), f: only for this look } */
  function readings(d, t, o) {
    const from = o && o.from !== undefined ? o.from : -1, upto = o && o.upto !== undefined ? o.upto : 9, B = board(d), n = t.length, all = B.all, row = d.form === 'row', L = [], ok = w => w > from && w <= upto;
    const add = (id, w, f, x, tell, more) => { if (x) L.push(Object.assign({ key: id + ':' + f, id, w, f, order: all, tell }, x, more)); };
    if (d.form === 'res') return results(d, t, B, ok, o && o.f !== undefined ? [o.f] : [0, 1, 2, 3]);
    const seen = [0, 1, 2, 3].map(f => [...new Set(t.map(p => p[f]))]);
    for (const f of o && o.f !== undefined ? [o.f] : [0, 1, 2, 3]) {
      const flat = seen[f].length < 2; for (const p of B.plans) { if (!ok(p.w) || (p.step && !f) || (flat && p.id !== 'all')) continue; const r = agree(t, f, p.cls, p.step); if (r) add(p.id, p.w, f, r, p.tell(f), { order: p.order, cls: p.cls, step: p.step }); }
      if (flat) continue;
      if (f && row && ok(1.5)) {
        for (const [a, b] of RANGE[f]) {
          const per = 2 * (b - a), m = b - a + 1; let up = null; for (let q = 0; q < per; q++) { const r = against(t, f, all.map(i => a + tri(i + q, per)), 3); if (!r) continue; if (r.off.length < 2) add('breath' + a + b + q, 1.5, f, r, 'up and down, one step at a time', { through: true }); else if (!up || r.off.length < up.off.length) up = r; } if (up) add('breath' + a + b, 1.5, f, up, 'up and down, one step at a time', { through: true });
          for (const s of [1, -1]) for (let q = 0; q < m; q++) add('climb' + a + b + s + q, 1.5, f, against(t, f, all.map(i => a + mod(q + s * i, m)), 3), `${W.table.step(f, s)} each time, round and round`, { through: true });
        }
        for (const s of [1, -1]) { const off = all.filter(i => i && t[i][f] !== next(f, t[i - 1][f], s)); if (off.length < 5) add('chain' + s, 1.5, f, { exp: all.map(i => i ? next(f, t[i - 1][f], s) : t[0][f]), off, fix: off.length && off.length < 3 ? mend(d, t, [f], x => x.every((p, i) => !i || p[f] === next(f, x[i - 1][f], s))) : [], sure: n - 1 - off.length }, `${W.table.step(f, s)} each time, round and round`, { chain: true }); }
      }
      if (f && row && upto > 2) weave(d, t, f, (id, w, ...x) => { if (ok(w)) add(id, w, ...x); });
      if (d.form === 'table' && upto > 2) { const put2 = (id, w, ...x) => { if (ok(w)) add(id, w, ...x); }; mixes(d, t, f, B, put2); thirds(d, t, f, B, put2); }
      if (upto > 2) for (let g = 0; g < 4; g++) if (g !== f && seen[g].length > 1) {
        const many = Math.max(4, n / 2), G = t.map(p => p[g]);
        if (ok(2.5)) { const r = agree(t, f, G, null, 3); if (r && r.sure >= many) { if (r.off.length === 1) r.fix = r.fix.concat(mend(d, t, [g], x => !!agree(x, f, x.map(p => p[g]), null, 0))); add('map' + g, 2.5, f, r, `each ${LOOK[g]} has its own ${LOOK[f]}`, { g, cls: G }); } }
        if (ok(3) && f === 3 && g < 2) { const c = {}, x = against(t, 3, G.map(v => c[v] = (c[v] || 0) + 1), 4); if (x) { if (x.off.length) x.fix = mend(d, t, [3, g], y => { const q = {}; return y.every(p => p[3] === (q[p[g]] = (q[p[g]] || 0) + 1)); }); add('kin' + g, 3, 3, x, `each one counts its own ${LOOK[g]}`, { g }); } }
        if (row && ok(3.5)) { const b = agree(t, f, [-1].concat(G.slice(0, -1)), null, 2); if (b && b.sure >= many) { if (b.off.length) b.fix = mend(d, t, [f, g], x => !!agree(x, f, [-1].concat(x.slice(0, -1).map(p => p[g])), null, 0)); add('tells' + g, 3.5, f, b, `the ${LOOK[g]} tells the next ${LOOK[f]}`, { g }); } }
        if (row && ok(4) && seen[f].length === 2) for (const u of seen[g]) for (const id of seen[g].length > 2 ? ['again', 'apart'] : ['again']) {      // with two fillings “after a full one the other shape” is the same as “after an empty one the same again”
          const K = LINK[id](f, g, u), off = []; for (let i = 1; i < n && off.length < 4; i++) if (!K.ok(t[i - 1], t[i])) off.push(i); if (off.length > 3 || G.slice(0, -1).filter(v => v === u).length < 2) continue; add(id + g + u, 4, f, { exp: null, off, fix: off.length && off.length < 3 ? mend(d, t, [f, g], x => x.every((p, i) => !i || K.ok(x[i - 1], p)) && new Set(x.map(p => p[f])).size === 2) : [], sure: n - 1 - off.length }, K.tell, { g }); }
        if (row && ok(4) && f) { const s = stepsBy(t, f, g); if (new Set(Object.values(s.map)).size > 1 && s.off.length < 3) { const holds = x => { const q = stepsBy(x, f, g); return !q.off.length && Object.keys(q.map).every(v => s.map[v] === undefined || q.map[v] === s.map[v]); }; add('sets' + g, 4, f, { exp: null, off: s.off, fix: s.off.length ? mend(d, t, [f, g], holds) : [], sure: n - 1 - s.off.length }, LINK.sets(f, g).tell, { g }); } }
        if (row && ok(4.5) && f) for (const u of seen[g]) {
          if (G.filter(v => v === u).length < 2) continue; const put2 = (id, w, ring, lo, hi) => { const off = turned(t, f, g, u, ring); if (off.length < 3) add(id + g + u, w, f, { exp: null, off, fix: off.length ? mend(d, t, [f, g], x => x.every(p => p[f] >= lo && p[f] <= hi) && !turned(x, f, g, u, ring).length) : [], sure: n - 1 - off.length }, LINK.turn(f, g, u).tell, { g }); };
          put2('turn', 4.5, SIZE[f], W.lo[f], W.hi[f]); if (f === 3 && ok(4.7)) for (const lo of [1, 2]) if (t.filter(p => p[3] < lo || p[3] > lo + 2).length < 2) put2('ring' + lo, 4.7, 3, lo, lo + 2);      // three numbers in all: after the highest comes the lowest
        }
        if (ok(5) && f === 3 && d.form === 'table') for (const u of seen[g]) { const x = against(t, 3, all.map(i => { let q = 0; for (const j of B.near[i]) if (t[j][g] === u) q++; return q; }), 4); if (!x) continue; if (x.off.length) x.fix = mend(d, t, [3, g], y => y.every((p, i) => p[3] === B.near[i].filter(j => y[j][g] === u).length)); add('around' + g + u, 5, 3, x, `each one counts its ${W.word(g, u)} neighbours`, { g }); }
      }
      if (d.form === 'wall' && ok(4.5)) {
        const low = x => x.map((_, i) => { if (!B.below[i]) return -1; const [a, b] = B.below[i].map(j => x[j][f]); return Math.min(a, b) * 5 + Math.max(a, b); }), r = agree(t, f, low(t), null, 3); if (r && r.sure >= 4 && r.kinds > 1) { if (r.off.length) r.fix = mend(d, t, [f], x => !!agree(x, f, low(x), null, 0)); add('below', 4.5, f, r, `the two below decide the ${LOOK[f]}`, { order: B.up }); }
        if (seen[f].length === 3) { const all3 = TR.sum(seen[f]), want = x => x.map((_, i) => { if (!B.below[i]) return undefined; const [a, b] = B.below[i].map(j => x[j][f]); return a === b ? a : all3 - a - b; }), y = against(t, f, want(t), 3); if (y) { if (y.off.length) y.fix = mend(d, t, [f], x => { const e = want(x); return x.every((p, i) => e[i] === undefined || e[i] === p[f]) && x.every(p => seen[f].includes(p[f])); }); add('third', 4.5, f, y, 'two alike make the same, two different ones the third', { order: B.up }); } }
      }
    }
    return L;
  }
  /** Two rows woven into one: the first, third, fifth … follow one rule, the others another. */
  function weave(d, t, f, add) {
    const n = t.length, both = [0, 1].map(o => { const cells = span(n).filter(i => i % 2 === o), u = cells.map(i => t[i]), m = u.length, res = [], put2 = (w, r) => { if (r) res.push({ w, r }); };
      put2(0, agree(u, f, u.map(() => 0), null, 1)); if (m > 4) put2(1, agree(u, f, u.map((_, i) => i % 2), null, 1));
      for (const [a, b] of RANGE[f]) { const k = b - a + 1; for (const s of [1, -1]) for (let q = 0; q < k; q++) put2(1, against(u, f, u.map((_, i) => a + mod(q + s * i, k)), 1)); if (k > 2) for (let q = 0; q < 2 * k - 2; q++) put2(1.5, against(u, f, u.map((_, i) => a + tri(i + q, 2 * k - 2)), 1)); }
      return { cells, res }; });
    for (const x of both[0].res) for (const y of both[1].res) {
      if (x.w + y.w === 0 || x.r.off.length + y.r.off.length > 1) continue; const exp = new Array(n); both.forEach((b, o) => b.cells.forEach((c, i) => { exp[c] = (o ? y : x).r.exp[i]; }));
      const off = x.r.off.map(i => both[0].cells[i]).concat(y.r.off.map(i => both[1].cells[i])), fix = x.r.fix.map(([i, p]) => [both[0].cells[i], p]).concat(y.r.fix.map(([i, p]) => [both[1].cells[i], p])); add('weave' + x.w + y.w + exp.join(''), 2 + x.w + y.w, f, { exp, off, fix, sure: x.r.sure + y.r.sure }, 'two rows woven into one', { through: true });
    }
  }
  /** Every row, or every column, has the same mix, or the same number in all. */
  function mixes(d, t, f, B, add) {
    const lines = o => span(o ? B.C : B.R).map(k => span(o ? B.R : B.C).map(q => o ? B.at(q, k) : B.at(k, q))), most = l => { const m = {}; l.forEach(x => { m[x] = (m[x] || 0) + 1; }); return Object.keys(m).sort((a, b) => m[b] - m[a])[0]; }, res = [];
    for (const o of [0, 1]) {
      const L = lines(o); if (L.some(l => l.includes(-1)) || L.length < 3 || L[0].length < 3) return;
      const mix = L.map(l => l.map(i => t[i][f]).sort().join('')), M = most(mix), bad = L.filter((_, k) => mix[k] !== M), fix = []; if (new Set(M).size > 1 && bad.length < 3) {
        if (bad.length === 1) { const have = bad[0].map(i => t[i][f]), want = M.split('').map(Number), more = have.slice(), less = []; for (const v of want) { const k = more.indexOf(v); if (k < 0) less.push(v); else more.splice(k, 1); } if (more.length === 1) for (const i of bad[0]) if (t[i][f] === more[0]) fix.push([i, put(t[i], f, less[0])]); }
        res.push({ o, bad, fix }); add('mix' + o, 3, f, { exp: null, off: bad.map(l => l[0]), lines: bad, fix, sure: B.n - L[0].length }, `the same mix of ${LOOK[f]}s in every ${o ? 'column' : 'row'}`);
      }
      if (f === 3) { const sum = L.map(l => TR.sum(l.map(i => t[i][3]))), S = +most(sum), wrong = L.filter((_, k) => sum[k] !== S), mendS = []; if (wrong.length < 3) { if (wrong.length === 1) { const x = S - TR.sum(wrong[0].map(i => t[i][3])); for (const i of wrong[0]) if (inside(3, t[i][3] + x)) mendS.push([i, put(t[i], 3, t[i][3] + x)]); } add('sum' + o, 3.5, 3, { exp: null, off: wrong.map(l => l[0]), lines: wrong, fix: mendS, sure: B.n - L[0].length }, `${W.nums(S)} in every ${o ? 'column' : 'row'}`); } }
    }
    if (res.length === 2 && res.every(r => r.bad.length === 1)) { const fix = res[0].fix.filter(([i, p]) => res[1].fix.some(([j, q]) => i === j && W.look(p) === W.look(q))); if (fix.length) add('mixes', 3, f, { exp: null, off: [fix[0][0]], fix, sure: B.n }, `the same mix of ${LOOK[f]}s in every row and column`); }
    if (res.length === 2 && res.every(r => !r.bad.length)) add('mixes', 3, f, { exp: null, off: [], fix: [], sure: B.n }, `the same mix of ${LOOK[f]}s in every row and column`);
  }
  /** Rows of three: the last one comes from the first two. */
  function thirds(d, t, f, B, add) {
    if (B.C !== 3 || B.R < 3) return; const exp = fn => span(B.n).map(i => B.col[i] === 2 ? fn(t[i - 2][f], t[i - 1][f]) : undefined), go = (id, w, fn, tell) => { const r = against(t, f, exp(fn)); if (r.off.length < 3) add(id, w, f, r, tell); };
    go('first', 2.5, a => a, `the last one has the first one’s ${LOOK[f]}`); go('second', 2.5, (a, b) => b, `the last one has the second one’s ${LOOK[f]}`); if (f === 3) go('sum', 3, (a, b) => a + b, 'the first two together make the last');
  }
  /** What stands on the left gives the piece on the right. A reading has to say something about all rows, or all but one. */
  function results(d, t, B, ok, looks) {
    const L = [], m = B.C - 1, R = B.R, res = d.only, on = (i, k) => t[i - m + k], F = [0, 1, 2, 3], half = Math.floor(R / 2), most = l => { for (const x of l) if (l.filter(y => y === x).length * 2 > l.length) return x; return undefined; }, right = res.map(i => t[i]);
    const add = (id, w, f, fn, tell) => {
      if (!ok(w)) return; let off = 0, says = 0; const v = res.map(fn); v.forEach((x, k) => { if (x !== undefined) { says++; if (x !== right[k][f]) off++; } }); if (off > half || says < R - 1) return;
      const exp = new Array(t.length); res.forEach((i, k) => { exp[i] = v[k]; }); L.push(Object.assign({ key: id + ':' + f, id, w, f, order: res, tell }, against(t, f, exp)));
    };
    /** The look g of the k-th on the left decides: which value (base false) or which step (base true). */
    const by = (id, w, f, g, k, base, tell) => {
      if (!ok(w)) return; const val = {}, off = [], kinds = new Set(), x = res.map((i, q) => right[q][f] - (base ? on(i, k)[f] : 0)); res.forEach((i, q) => { const c = on(i, k)[g]; kinds.add(c); (val[c] = val[c] || {})[x[q]] = (val[c][x[q]] || 0) + 1; }); if (kinds.size < 2 || R - kinds.size < (m > 1 ? 3 : 2)) return;
      const best = {}; res.forEach((i, q) => { const c = on(i, k)[g]; if (best[c] === undefined || val[c][x[q]] > val[c][best[c]]) best[c] = x[q]; }); if (new Set(Object.values(best)).size < 2) return; const exp = new Array(t.length); res.forEach((i, q) => { exp[i] = best[on(i, k)[g]] + (base ? on(i, k)[f] : 0); if (exp[i] !== right[q][f]) off.push(i); }); if (off.length > half) return;
      const fix = off.length === 1 && inside(f, exp[off[0]]) ? [[off[0], put(t[off[0]], f, exp[off[0]])]] : [], cls = new Array(t.length).fill(-1), step = new Array(t.length).fill(0); res.forEach(i => { cls[i] = on(i, k)[g]; if (base) step[i] = on(i, k)[f]; }); L.push({ key: id + ':' + f, id, w, f, g, cls, step, order: res, tell, exp, off, fix, sure: R - kinds.size - off.length });
    };
    /** One piece on the left, and only those of one kind: "full ones always become pairs". Said aloud in place of "the filling decides", which would be half true where the filling says how it goes on. */
    const become = (w, f, g) => { if (!ok(w)) return; for (const c of new Set(res.map(i => on(i, 0)[g]))) { const mine = res.filter(i => on(i, 0)[g] === c), x = most(mine.map(i => t[i][f])); if (mine.length < 2 || x === undefined) continue; const exp = new Array(t.length); mine.forEach(i => { exp[i] = x; }); const cls = new Array(t.length).fill(-1); mine.forEach(i => { cls[i] = 0; }); L.push(Object.assign({ key: `to${g}${c}:${f}`, id: 'to' + g + c, w, f, order: res, cls, tell: `${W.yes.noun(['is', g, c])} always become ${W.yes.noun(['is', f, x])}`, aloud: true }, against(t, f, exp))); } };
    for (const f of looks) {
      if (m === 1 && right.some(p => p[f] !== right[0][f])) {
        const u = right.map(p => p[f]), put2 = (id, w, tell, r, x) => { if (!ok(w) || !r || r.off.length > 2) return; const exp = new Array(t.length); res.forEach((i, q) => { exp[i] = r.exp[q]; }); L.push(Object.assign({ key: id + ':' + f, id, w, f, order: res, tell, exp, off: r.off.map(q => res[q]), fix: r.fix.map(([q, p]) => [res[q], p]), sure: r.sure }, x)); };
        for (const p of [2, 3]) { const cls = new Array(t.length).fill(-1); res.forEach((i, q) => { cls[i] = q % p; }); put2('lane' + p, p === 2 ? 2 : 2.5, `every ${NTH[p]} result has the same ${LOOK[f]}`, agree(right, f, u.map((_, q) => q % p), null, 2), { cls }); }
        if (f) for (const [a, b] of RANGE[f]) { const k = b - a + 1; for (let q = 0; q < 2 * k - 2; q++) put2('lanes' + a + b + q, 2.5, 'the results go up and down by one', against(right, f, u.map((_, i) => a + tri(i + q, 2 * k - 2)), 2), { through: true }); for (const s of [1, -1]) for (let q = 0; q < k; q++) put2('laner' + a + b + s + q, 2.5, `every result is ${W.table.step(f, s)}, round and round`, against(right, f, u.map((_, i) => a + mod(q + s * i, k)), 2), { through: true }); }
      }
      const v = right.map(p => p[f]), top = v.slice().sort((a, b) => v.filter(y => y === b).length - v.filter(y => y === a).length)[0]; add('all', 0, f, () => top, `the same ${LOOK[f]} everywhere`); if (L.length && L[L.length - 1].id === 'all') L[L.length - 1].cls = new Array(t.length).fill(0);
      for (let k = 0; k < m; k++) {
        add('copy' + k, 1, f, i => on(i, k)[f], m > 1 ? `it has the ${NTH[k + 1]} one’s ${LOOK[f]}` : `the ${LOOK[f]} stays the same`);
        if (f) for (const s of [1, -1]) add('plus' + s + k, 2, f, i => on(i, k)[f] + s, m > 1 ? `${W.table.step(f, s)} than the ${NTH[k + 1]} one` : `${W.table.step(f, s)} each time`);
        for (const g of F) { if (m === 1) become(2.5, f, g); by((m > 1 ? 'map' : 'maps') + g + k, m > 1 && g !== f ? 4 : 2.5, f, g, k, false, m > 1 ? `the ${NTH[k + 1]} one’s ${LOOK[g]} decides the result’s${g === f ? '' : ' ' + LOOK[f]}` : g === f ? `the old ${LOOK[f]} decides the new one` : `the ${LOOK[g]} decides the ${LOOK[f]}`); if (f && g !== f) by('way' + g + k, m > 1 ? 4 : 3.5, f, g, k, true, `the ${LOOK[g]} says whether it goes up or down`); }
      }
      if (m > 1) {
        const all = i => span(m).map(k => on(i, k));
        if (f === 3) { add('sum', 2, 3, i => TR.sum(all(i).map(p => p[3])), 'as many as all of them together'); if (m === 2) add('less', 2.5, 3, i => Math.abs(on(i, 0)[3] - on(i, 1)[3]), 'the difference of the two'); }
        if (f) { add('max', 2, f, i => Math.max(...all(i).map(p => p[f])), `it takes the ${['', 'fullest', 'biggest', 'highest'][f]} ${LOOK[f]}`); add('min', 2, f, i => Math.min(...all(i).map(p => p[f])), `it takes the ${['', 'emptiest', 'smallest', 'lowest'][f]} ${LOOK[f]}`); }
        for (const g of [1, 2, 3]) for (const s of [1, -1]) add('wins' + g + s, g === 3 && s > 0 ? 2.5 : 3, f, i => { const l = all(i), q = l.map(p => p[g] * s), x = Math.max(...q); return q.filter(y => y === x).length === 1 ? l[q.indexOf(x)][f] : undefined; }, `it has the ${LOOK[f]} of the ${g === 3 ? s > 0 ? 'bigger group' : 'smaller group' : g === 2 ? s > 0 ? 'bigger one' : 'smaller one' : s > 0 ? 'fuller one' : 'emptier one'}`);
        if (m > 2) { add('most', 2.5, f, i => most(all(i).map(p => p[f])), `the ${LOOK[f]} most of them have`); add('few', 3, f, i => { const l = all(i).map(p => p[f]), x = l.find(y => l.filter(z => z === y).length === 1); return x === undefined ? l[0] : x; }, `the ${LOOK[f]} only one of them has`); }
      }
    }
    return L;
  }
  /** Readings that somebody takes up without much thought. Only these are said aloud, and only these stand behind a wrong door. */
  const PLAIN = /^(all|to\d\d|lane.*|lap[2-6]|block[23]|line|rows|cols|along-?1|down-?1|chess|sides|flip|breath.*|climb.*|chain-?1|page[2-5]|copy\d|plus-?1\d|map\d+|way\d+|turns|kin\d|first|second|max|min|sum|less|few|most|wins.*)$/;
  /** For fairness: `aloud` marks readings about a few pieces only; they are for quoting. */
  const isFix = (r, k, p) => r.fix.some(x => x[0] === k && W.look(x[1]) === W.look(p));
  /** Is this puzzle fair? k, p: the true repair, truth: the readings that are the idea (by id). Null if a rule as light as the true one, or up to 1 heavier, wants another repair; if a much lighter one leaves two ways out;
      if one of them has a single exception that no key can mend; or if by accident another look has a tricky rule of its own. Else { w: the weight of the true rule, list: all readings up to there } */
  function fair(d, k, p, truth) {
    let told = -1; const t = d.t, f0 = [0, 1, 2, 3].find(f => t[k][f] !== p[f]), mine = l => { let w = 99; for (const r of l) if (truth.test(r.id) && r.fix.length && isFix(r, k, p)) { if (r.fix.length > 1) return 0; if (r.w < w) { w = r.w; told = r.f; } } return w; };      // f0: the look that is wrong, told: the look that the true rule tells
    let list = readings(d, t, { upto: 2.5 }), w = mine(list), to = 2.5; if (w === 99) { list = list.concat(readings(d, t, { from: 2.5 })); w = mine(list); to = 9; } if (w === 99 || !w) return null;
    if (w + 1 > to) { list = list.concat(readings(d, t, { from: to, upto: w + 1 })); to = w + 1; }
    const own = [9, 9, 9, 9], plain = [9, 9, 9, 9]; for (const r of list) if (!r.off.length && !r.aloud) { own[r.f] = Math.min(own[r.f], r.w); if (r.g === undefined) plain[r.f] = Math.min(plain[r.f], r.w); }      // a look with a rule of its own: a rule with an exception has to be lighter to be believed
    for (const r of list) {
      if (r.w > w + 1 || r.aloud) continue; if (!r.off.length) { if (r.f === f0 || r.f === told || (r.g !== undefined && r.w <= w && plain[r.f] === 9)) return null; continue; }
      if (!r.fix.length) { if (r.off.length === 1 && r.exp && r.f === f0) return null; continue; } if (isFix(r, k, p)) { if (r.fix.length > 1 && r.w <= w - 1) return null; continue; } if (r.f === f0 || r.w < own[r.f] || (own[r.f] >= 2.5 && r.w <= own[r.f] + 0.5)) return null;
    }
    const least = r => { const c = r.fix.map(x => x[1].reduce((n, v, f) => n + (v !== t[x[0]][f]), 0)), m = Math.min(...c); return r.fix.filter((_, i) => c[i] === m); }, late = d.form === 'row' && to < 4 ? list.concat(readings(d, t, { from: to, upto: 4 })) : list;
    for (const r of late) if (/^(again|apart|ring)/.test(r.id) && r.fix.length) { const l = least(r); if (new Set(l.map(x => x[0])).size === 1 && !l.some(x => x[0] === k && W.look(x[1]) === W.look(p))) return null; }
    return { w, list };
  }

  /** Would the changed piece fit the true pattern if the real flaw were mended? Looks that don't count change nothing. For the others the idea says it (still), if its rule leaves something open: the last size, a filling that is neither full nor empty … */
  function harmless(it, at, p) {
    const d = it.data, [k, q] = it.answer, looks = [0, 1, 2, 3].filter(f => d.count[f] && p[f] !== d.t[at][f]); if (!looks.length) return true; const idea = P.ideas.find(i => i.id === it.idea); if (!idea || !idea.still) return false;
    const good = d.t.slice(), f = [0, 1, 2, 3].find(x => d.t[k][x] !== q[x]); good[k] = q; const now = good.slice(); now[at] = p; return idea.still(good, now, looks, f, d);
  }

  /** How a quoted rule goes through the pieces, once one of them is changed: the pieces it is true of, up to the first one that doesn't go with an earlier one. Where pieces have to be alike it starts with the changed one,
      and in a pattern that runs through the row it goes from there to the end and then back: so the piece that says no always has something before it that it can be compared with. */
  function walk(d, t, r, at) {
    const seen = [], base = {}, rest = r.order.filter(i => i !== at), k = r.order.indexOf(at), from = r.cls ? [at, ...rest] : r.through ? [...r.order.slice(k), ...r.order.slice(0, k).reverse()] : r.order;
    for (const i of from) {
      if (r.cls) { const c = r.cls[i]; if (c < 0) continue; const b = t[i][r.f] - (r.step ? r.step[i] : 0); if (base[c] === undefined) base[c] = b; else if (base[c] !== b) return { seen, stop: i }; } else { if (r.exp[i] === undefined) continue; if (r.exp[i] !== t[i][r.f]) return { seen, stop: i }; }
      seen.push(i);
    }
    return { seen, stop: -1 };
  }

  /** What is said when one mirror fits and the other doesn't. */
  const MIRROR = { sides: 'Left and right match now. Top and bottom don’t.', flip: 'Top and bottom match now. Left and right don’t.', half: 'Upside down it matches now. Left and right don’t.', turn: 'Upside down it matches now. After a quarter turn it doesn’t.' };
  /* ---------- why this answer? ----------
     right · heavier { r, more }: after the change this rule has no exception left, whichever piece was changed (more: 0 the true rule is lighter, 1 it is as light, 2 it isn’t lighter, but it holds more pieces together)
     breaks: { r: the plain rule behind it, seen, stop } · { how: 'half', first, seen, stop }: one mirror fits now, but it leaves two pieces to choose from, and the other mirror (or the quarter turn) says no to this one · { how: 'still' }: the right piece, not right yet · { how: 'was' }: the changed piece was right before · none: the changed piece still fits, the flaw is somewhere else (said without showing where) */
  function reason(it, a) {
    const d = it.data, k = it.answer[0], [at, p] = a; if (P.judge(it, a).right) return { end: 'right' };
    const t1 = d.t.slice(); t1[at] = p; const looks = [0, 1, 2, 3].filter(f => p[f] !== d.t[at][f]);
    if (looks.length === 1) {
      const f = looks[0], was = new Map(readings(d, d.t).map(r => [r.key, r])), now = readings(d, t1), ok = r => { const b = was.get(r.key); return !!b && b.off.length > r.off.length; }, held = g => Math.min(9, ...[...was.values()].filter(r => r.f === g && !r.off.length && !r.aloud).map(r => r.w)), fit = now.filter(r => !r.off.length && !r.aloud && ok(r) && r.w < held(r.f) && !(r.g === f && !d.t.some(q => q[f] === p[f]))).sort((x, y) => x.w - y.w)[0];      // a look that was in order isn’t mended by a change, and a filling that is seen nowhere else can’t decide anything
      if (fit) {
        const mine = [...was.values()].filter(r => P.TRUE(it, r)).sort((x, y) => x.w - y.w)[0], b = was.get(fit.key), w = MIRROR[fit.id] && mine && /^(fold|quarter)$/.test(mine.id) && b.fix.length > 1 && isFix(b, k, it.answer[1]) ? walk(d, t1, mine, at) : null; if (w && w.stop >= 0) return { end: 'breaks', how: 'half', first: mine.id === 'quarter' ? 'turn' : fit.id, seen: w.seen, stop: w.stop };
        return { end: 'heavier', r: fit, more: !mine || mine.w < fit.w ? 0 : mine.sure > fit.sure ? 2 : 1, mine };
      }
      if (at !== k) {
        const most = r => r.chain ? 4 : d.t.length > 14 && !d.only ? 3 : 2, good = now.filter(r => r.f === f && r.w <= 3.5 && PLAIN.test(r.id) && ok(r) && !r.lines && r.off.length && r.off.length <= most(r) && !(r.exp[at] !== undefined && r.exp[at] !== p[f]) && !(r.cls && r.cls[at] < 0)).sort((x, y) => x.off.length + x.w * 0.4 - y.off.length - y.w * 0.4);
        for (const r of [good.find(x => x.key === d.door), ...good]) { if (!r) continue; const w = walk(d, t1, r, at); if (w.stop >= 0 && w.stop !== at) return { end: 'breaks', r, seen: w.seen, stop: w.stop }; }
      }
    }
    return at === k ? { end: 'breaks', how: 'still', stop: k } : harmless(it, at, p) ? { end: 'none' } : { end: 'breaks', how: 'was', stop: at };
  }

  /* ---------- drawing ---------- */
  let last = { w: 336, h: 340 };                                       // the box the board was last drawn for: a run draws into the same cells
  const f1 = x => String(Math.round(x * 10) / 10), TOP = 8, svg = (w, h, m, cls) => `<svg class="${cls}" width="${f1(w)}" height="${f1(h)}" viewBox="0 0 ${f1(w)} ${f1(h)}" aria-hidden="true">${m}</svg>`;
  const TICK = '<i class="flaw-tick"><svg viewBox="0 0 24 24"><path d="m5 13 5 5L19 7"/></svg></i>', CROSS = '<i class="flaw-cross"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg></i>', PEN = '<i class="flaw-pen"><svg viewBox="0 0 24 24"><path d="M5 19l1-4L16.500 4.500l3 3L9 18z"/></svg></i>';
  /** { cw, ch, w, h, at: [[x, y] …] } for a box. */
  function geometry(d, box) {
    const B = board(d), { R, C, n } = B, tight = box.w < 300, chain = d.form === 'row', res = d.form === 'res', wall = d.form === 'wall', side = chain ? tight ? 7 : 10 : 0, gx = chain ? tight ? 8 : 12 : wall ? 4 : 6, gy = chain ? tight ? 11 : 14 : wall ? 4 : 6, arrow = res ? tight ? 20 : 28 : 0;
    const W0 = Math.min(box.w, 520), wide = wall ? Math.max(...d.rows) : C, cw0 = Math.floor((W0 - 2 * side - gx * (wide - 1) - arrow) / wide), ch0 = Math.floor((box.h - TOP - 2 - gy * (R - 1)) / R), cw = Math.max(36, Math.min(cw0, 112, Math.round(ch0 * (res || wall ? 2 : 1.35)))), ch = Math.max(36, Math.min(ch0, Math.round(cw * (R > 4 ? 0.95 : 1.06)), 108));
    const w = wide * cw + (wide - 1) * gx + 2 * side + arrow, h = TOP + R * ch + (R - 1) * gy + 2, at = span(n).map(i => [side + (wall ? (wide - d.rows[B.row[i]]) * (cw + gx) / 2 : 0) + B.col[i] * (cw + gx) + (res && B.col[i] === C - 1 ? arrow : 0), TOP + B.row[i] * (ch + gy)]);
    return { B, cw, ch, gx, gy, side, w, h, at, arrow, chain, res, wall, most: d.t.some(p => p[3] > 1) ? 4 : 1 };
  }
  /** What stands inside a cell. o: { pen: it was changed, tag, tint: its group, tick, cross } */
  function inner(d, g, i, p, o) {
    o = o || {}; const bw = g.cw - 9, bh = g.ch - 9;
    return (o.tint ? `<i class="flaw-wash flaw-t${o.tint}"></i>` : '') + W.draw(p, { w: bw, h: bh }, { most: g.most, max: 58, key: o.pen ? 'p' : '' }) + (o.edges ? edges(d, g, i, o.edges) : '') + (o.pen ? PEN : '') + (o.tag ? `<b class="flaw-tag">${o.tag}</b>` : '') + (o.tick ? TICK : '') + (o.cross ? CROSS : '');
  }
  /** Small marks on the sides on which a full neighbour stands. */
  function edges(d, g, i, t) {
    const B = g.B, m = B.near[i].filter(j => t[j][1] === 2).map(j => { const dx = B.col[j] - B.col[i], dy = B.row[j] - B.row[i], x = g.cw / 2 + dx * (g.cw / 2 - 6), y = g.ch / 2 + dy * (g.ch / 2 - 6), a = 5; return dx ? `M${f1(x)} ${f1(y - a)}l${dx * a} ${a}l${-dx * a} ${a}z` : `M${f1(x - a)} ${f1(y)}l${a} ${dy * a}l${a} ${-dy * a}z`; }).join('');
    return `<svg class="flaw-edges" width="${g.cw - 3}" height="${g.ch - 3}" viewBox="1.500 1.500 ${g.cw - 3} ${g.ch - 3}" aria-hidden="true"><path d="${m}"/></svg>`;
  }
  const line = (l, x) => l.map((p, i) => (i ? 'L' : 'M') + f1(p[0]) + ' ' + f1(p[1])).join('') + (x || '');
  /** The thread of a row: from piece to piece, and from the end of a line back to the start of the next. */
  function thread(g) {
    const { B, at, cw, ch, gx, gy, side, w } = g; let s = '', heads = '';
    for (let i = 1; i < B.n; i++) {
      const [x, y] = at[i], [u, v] = at[i - 1], my = y + ch / 2;
      if (B.row[i] === B.row[i - 1]) { s += `M${f1(u + cw)} ${f1(my)}H${f1(x)}`; heads += `M${f1(x - gx / 2 - 2)} ${f1(my - 3.5)}l4 3.500l-4 3.500`; }
      else { const mid = v + ch + gy / 2; s += `M${f1(u + cw)} ${f1(v + ch / 2)}H${f1(Math.min(w - 1.5, u + cw + side - 2))}V${f1(mid)}H1.500V${f1(my)}H${f1(x)}`; heads += `M${f1(w / 2 + 3)} ${f1(mid - 3.5)}l-4 3.500l4 3.500`; }
    }
    return `<path class="flaw-thread" d="${s}"/><path class="flaw-heads" d="${heads}"/>`;
  }
  /** What shows the rule once it is known. */
  function scene(d, g) {
    const { w, h, at, cw, ch } = g, mid = i => [at[i][0] + cw / 2, at[i][1] + ch / 2];
    if (d.scene === 'water') { let s = ''; const y0 = TOP + ch * 0.3; let wave = `M0 ${f1(y0)}`; for (let x = 0; x < w; x += 24) wave += `q6 -5 12 0t12 0`; s += `<path class="flaw-sea" d="${wave}V${f1(h)}H0z"/><path class="flaw-wave" d="${wave}"/>`; return svg(w, h, s, 'flaw-scene flaw-water'); }
    if (d.scene === 'fold') return svg(w, h, `<path class="flaw-fold" d="M${f1(w / 2)} 0V${f1(h)}M0 ${f1((h + TOP - 2) / 2)}H${f1(w)}"/>`, 'flaw-scene');
    if (d.scene === 'turn') return svg(w, h, d.path.map((i, k) => { const [x, y] = mid(i), [u, v] = mid(d.path[(k + 1) % 4]), l = Math.hypot(u - x, v - y), p = (t, o) => `${f1(x + (u - x) * t - (v - y) / l * o)} ${f1(y + (v - y) * t + (u - x) / l * o)}`, z = 11 / l; return `<path class="flaw-path" d="M${p(0, 0)}L${p(1, 0)}"/><path class="flaw-turn" d="M${p(0.5 - z, 9)}L${p(0.5 + z * 0.4, 0)}L${p(0.5 - z, -9)}"/>`; }).join(''), 'flaw-scene');
    if (d.scene === 'path') return svg(w, h, `<path class="flaw-path" d="${line(d.waves.flat().map(mid))}"/>`, 'flaw-scene');
    return '';
  }
  const known = w => w.done || w.told, pieces = (d, w) => w.at === null ? d.t : d.t.map((p, i) => i === w.at ? w.p : p), moved = (d, w) => w.at !== null && !TR.same(w.p, d.t[w.at]), can = (d, i) => !d.only || d.only.includes(i);
  /** The sign and the marks a cell gets when the pattern has been read. */
  const signs = (d, t, i) => ({ tag: d.tags && d.tags[i] || '', edges: d.scene === 'edges' ? t : null, tint: d.tint && d.tint[i] || 0 });
  function draw(d, w, box) {
    const g = geometry(d, box), t = pieces(d, w), end = known(w), ch = moved(d, w);
    const cells = t.map((p, i) => { const on = w.at === i, tap = can(d, i), cls = `flaw-cell${tap ? '' : ' flaw-given'}${on ? ch ? ' flaw-new' : ' flaw-on' : ''}`, st = `left:${f1(g.at[i][0])}px;top:${f1(g.at[i][1])}px;width:${g.cw}px;height:${g.ch}px`, body = inner(d, g, i, p, Object.assign({ pen: on && ch }, end ? signs(d, t, i) : {}));
      return tap ? `<button class="${cls}" data-do="c${i}" data-at="c${i}" aria-pressed="${on}" aria-label="${g.B.R > 1 ? `Row ${g.B.row[i] + 1}, ` : ''}${g.B.col[i] + 1}: ${W.say(p)}${on && ch ? ', changed' : ''}" style="${st}">${body}</button>` : `<span class="${cls}" data-at="c${i}" style="${st}">${body}</span>`; }).join('');
    const under = g.chain ? svg(g.w, g.h, thread(g), 'flaw-under') : g.res ? svg(g.w, g.h, span(g.B.R).map(r => { const x = g.at[g.B.at(r, g.B.C - 1)][0] - g.arrow - g.gx / 2 + 3, y = TOP + r * (g.ch + g.gy) + g.ch / 2, e = x + g.arrow - 4; return `<path class="flaw-arrow" d="M${f1(x)} ${f1(y)}H${f1(e)}M${f1(e - 6)} ${f1(y - 5)}l6 5l-6 5"/>`; }).join(''), 'flaw-under') : '';
    return `<div class="flaw-board flaw-${d.form}" style="width:${f1(g.w)}px;height:${f1(g.h)}px">${under}${cells}<div class="flaw-over" data-at="scene">${end ? scene(d, g) : ''}</div></div>`;
  }

  const P = TR.place({
    id: 'flaw', name: 'One is wrong', version: 1, ruleFits: true, readings, PLAIN, TRUE: (it, r) => r.fix.length === 1 && isFix(r, it.answer[0], it.answer[1]), walk, fair, reason, board, snail, turned, stepsBy, LOOK, A, span,
    how: 'Exactly one piece breaks the pattern. Tap it, then change it with the keys: shape, filling, number and size. If you tap another piece, the first one goes back to what it was. When everything fits, tap “Check”.',
    levels: ['One simple pattern', 'Where it stands', 'Two breaks, one piece', 'The odd one is right', 'The one before it', 'What is around it'],
    ideas: [], script: {},
    controls() {
      const t = [0, 1, 2, 3, 4, 5, 6, 7].map(i => [0, i === 5 ? 0 : 2, 2, 1]);
      return { ask: 'One piece is wrong. Tap it and put it right.', data: { form: 'row', C: 4, t, count: [1, 1, 1, 1], waves: [span(4), span(4).map(i => i + 4)], right: 'All of them are full.', why: 'All of them are full. One was empty.' }, answer: [5, [0, 2, 2, 1]], d: 0,
        guide: [{ say: 'All are full but one. Tap the one that is wrong.', at: 'c5' }, { say: 'Now make it full, like the others: tap the key with the full circle.', at: 'fill2' }, { say: 'Now it fits. Tap Check.', at: 'main' }] };
    },

    start: () => ({ at: null, p: null }),
    plate(it, w, box) { last = box; return draw(it.data, w, box); },
    tools: (it, w) => w.at === null ? '<p class="flaw-hint">Tap the one that is wrong.<br>The keys that change it come up here.</p>' : TR.places.missing.tools(null, { p: w.p }),
    toolsHeight: (it, v) => 106 + (it.guide && v.wide ? 6 : 0),
    tap(it, w, id) {
      const d = it.data, m = /^c(\d+)$/.exec(id), other = x => moved(d, w) && x.at !== w.at ? Object.assign(x, { back: 1 }) : x; if (known(w)) return w;      // back: the piece that was changed before has just gone back
      if (m) { const i = +m[1]; if (!d.t[i] || !can(d, i)) return w; return w.at === i && !moved(d, w) ? w : other({ at: i, p: d.t[i].slice() }); }
      const go = { left: [0, -1], right: [0, 1], up: [-1, 0], down: [1, 0] }[id];
      if (go) { const B = board(d), l = d.only || span(B.n); if (w.at === null) return { at: l[0], p: d.t[l[0]].slice() }; const k = l.indexOf(w.at), j = d.only ? l[k + go[0] + go[1]] : go[0] ? B.at(B.row[w.at] + go[0], B.col[w.at]) : w.at + go[1]; return j === undefined || j < 0 || j >= B.n ? w : other({ at: j, p: d.t[j].slice() }); }
      if (w.at === null) return w; const q = TR.places.missing.tap(null, { p: w.p }, id); return TR.same(q.p, w.p) ? w : { at: w.at, p: q.p };
    },
    main: (it, w) => ({ label: 'Check', ready: moved(it.data, w), final: true, why: w.at === null ? 'Tap the piece that is wrong first.' : 'Now change it with the keys.' }),
    ask: (it, w) => w.back && !known(w) ? 'Only one is wrong, so the other one went back. Now change this one.' : it.ask,
    value: (it, w) => [w.at, w.p ? w.p.slice() : null], fill: (it, a) => ({ at: a[0], p: a[1] ? a[1].slice() : null }),
    judge(it, a) { const [k, p] = it.answer; return { right: a[0] === k && !!a[1] && p.every((v, f) => !it.data.count[f] || a[1][f] === v) }; },
    keys: (it, w) => Object.assign({ ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down' }, w.at === null ? {} : TR.places.missing.keys(null, { p: w.p })),

    run(it, a) {
      const d = it.data, q = reason(it, a), g = geometry(d, last), t = d.t.map((p, i) => i === a[0] ? a[1] : p), show = (i, o) => inner(d, g, i, t[i], Object.assign({ pen: i === a[0] }, o)), steps = [], tick = (i, n) => steps.push({ at: 'c' + i, show: show(i, { tick: true }), ok: true, t: n }), stop = () => steps.push({ at: 'c' + q.stop, show: show(q.stop, { cross: true }), ok: false, t: 'stop' });
      if (q.end === 'right') return { end: 'right', say: d.right, steps: P.read(it, a, g), work: { at: a[0], p: a[1].slice(), done: true } };
      if (q.end === 'none') { tick(a[0], 0); return { end: 'none', say: 'The changed piece still fits. Another one breaks the pattern.', steps }; }
      if (q.end === 'heavier') { (q.r.order || span(t.length)).forEach((i, n) => tick(i, n)); return { end: 'heavier', say: ['That fits too. A simpler rule changes something else.', 'That fits too. Another rule changes something else.', 'That fits too. Another rule holds more of them together.'][q.more], steps }; }
      if (q.r) { q.seen.forEach(tick); stop(); return { end: 'breaks', say: `“${cap(q.r.tell)}”? This one says no.`, steps }; }
      if (q.how === 'half') { q.seen.forEach(tick); stop(); return { end: 'breaks', say: MIRROR[q.first], steps }; }
      if (q.how === 'was') { steps.push({ at: 'c' + a[0], show: inner(d, g, a[0], d.t[a[0]], { tick: true }), ok: true, t: 0 }); stop(); return { end: 'breaks', say: 'This one was right before. Now it breaks the pattern.', steps }; }
      d.waves.some((l, n) => { const halt = l.includes(q.stop); for (const i of l) if (i !== q.stop) steps.push({ at: 'c' + i, show: halt ? null : show(i, { tick: true }), ok: true, t: n }); return halt; }); stop();
      const n = it.answer[1].filter((v, f) => d.count[f] && a[1][f] !== v).length; return { end: 'breaks', say: `The right piece. ${n > 1 ? `${cap(W.nums(n))} things about it don’t` : 'One thing about it doesn’t'} fit yet.`, steps };
    },
    /** The pattern, read from start to end, with its signs. */
    read(it, a, g) {
      const d = it.data, t = d.t.map((p, i) => i === a[0] ? a[1] : p), steps = []; d.waves.forEach((l, n) => { for (const i of l) steps.push({ at: 'c' + i, show: inner(d, g, i, t[i], Object.assign({ pen: i === a[0] }, signs(d, t, i))), ok: true, t: n }); });
      if (d.scene && scene(d, g)) steps.unshift({ at: 'scene', show: scene(d, g), ok: true, t: 0 }); return steps;
    },
    tell(it) { const g = geometry(it.data, last); return { say: it.data.why, steps: P.read(it, it.answer, g), work: { at: it.answer[0], p: it.answer[1].slice(), told: true } }; },
    refuted(it, a) { const q = reason(it, a); return q.end === 'breaks' ? { at: 'c' + q.stop } : null; },
    why: it => it.data.why,
    words(it, w) {
      const d = it.data, B = board(d), t = pieces(d, w), name = d.form === 'row' ? 'Line' : 'Row';
      return span(B.R).map(r => `${name} ${r + 1}: ` + span(B.n).filter(i => B.row[i] === r).map(i => (d.only && i === d.only[r] ? 'gives ' : '') + W.say(t[i])).join(', ') + '.').join(' ') + (w.at === null ? '' : ` Chosen: ${name.toLowerCase()} ${B.row[w.at] + 1}, number ${B.col[w.at] + 1}${moved(d, w) ? ', changed' : ''}.`);
    },
    looks(it) { const a = it.answer, i = it.data.only ? it.data.only[0] : 0; return [{ at: i, p: it.data.t[i].slice() }, Object.assign(P.fill(it, a), { done: true })]; },
    thumb(it, box) {
      const d = it.data, B = board(d), t = d.t.map((p, i) => i === it.answer[0] ? it.answer[1] : p), wide = d.rows ? Math.max(...d.rows) : B.C, w = Math.min(156 / wide, 34 * 1.6), h = 68 / B.R, x0 = (160 - w * wide) / 2;
      return `<svg viewBox="0 0 160 72" width="${box.w}" height="${box.h}" aria-hidden="true">${t.map((p, i) => { const x = x0 + (B.col[i] + (d.rows ? (wide - d.rows[B.row[i]]) / 2 : 0)) * w, y = 2 + B.row[i] * h, k = i === it.answer[0]; return `<rect x="${f1(x + 0.8)}" y="${f1(y + 0.8)}" width="${f1(w - 1.6)}" height="${f1(h - 1.6)}" rx="3" fill="none" stroke="${k ? 'var(--mark)' : 'currentColor'}" stroke-width="${k ? 1.8 : 0.6}"/><g transform="translate(${f1(x + 2.5)} ${f1(y + 2)})">${W.marks(p, { w: w - 5, h: h - 4 }, { most: t.some(q => q[3] > 1) ? 4 : 1 })}</g>`; }).join('')}</svg>`;
    }
  });
})();
