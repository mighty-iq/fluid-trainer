/* The world Figures. A figure is a list of four numbers: [shape, fill, size, count].
     shape 0 circle, 1 square, 2 triangle, 3 diamond · fill 0 empty, 1 striped, 2 full · size 0 small, 1 medium, 2 big · count 1 to 4
   144 figures, all look different. Fill, size and count have an order, shape has none.

   draw(state, box, o)   svg of box.w × box.h px. o.most: the highest count that can turn up (4); fewer means bigger figures. o.key: data-k for each figure
   marks(state, box, o)  the same without the <svg> around it
   look(state)           equal exactly when two drawings look equal
   say(state)            neutral words
   yes                   the yes/no rules of the Sorter: list(n), fits(rule, state), tell(rule), weight(rule)
   table                 the table rules: readings(table, gap, feature, piece) and tell(reading) */
(function () {
  'use strict';
  const TR = globalThis.TR;
  const W = TR.worlds.figures = { id: 'figures', names: ['shape', 'fill', 'size', 'count'], lo: [0, 0, 0, 1], hi: [3, 2, 2, 4] };
  const SHAPE = ['circle', 'square', 'triangle', 'diamond'], FILL = ['empty', 'striped', 'full'], SIZE = ['small', 'medium', 'big'], NUM = ['no', 'one', 'two', 'three', 'four'];
  const cap = s => s[0].toUpperCase() + s.slice(1), f1 = x => String(Math.round(x * 10) / 10);
  W.corners = [0, 4, 3, 4];
  W.cap = cap; W.num = NUM;

  /* ---------- drawing ---------- */
  const SCALE = [0.42, 0.69, 1];
  /** One figure with its middle at x, y; d is its size in px. */
  function one(shape, fill, x, y, d) {
    const line = d < 10 ? Math.max(0.6, d * 0.13) : Math.max(1.5, Math.min(3, d * 0.075)), r = d / 2 - line / 2;
    let path, chord;                                                   // chord(dx) → [top, bottom] of the figure at this distance from the middle
    if (shape === 0) { chord = q => { const c = Math.sqrt(Math.max(0, r * r - q * q)); return [-c, c]; }; }
    else if (shape === 1) { const a = r * 0.9; path = `M${f1(x - a)} ${f1(y - a)}h${f1(2 * a)}v${f1(2 * a)}h${f1(-2 * a)}z`; chord = q => Math.abs(q) < a ? [-a, a] : [0, 0]; }
    else if (shape === 2) { const a = r * 1.06, t = -r * 0.98, b = r * 0.82; path = `M${f1(x)} ${f1(y + t)}L${f1(x + a)} ${f1(y + b)}H${f1(x - a)}z`; chord = q => [t + (b - t) * Math.abs(q) / a, b]; }
    else { const a = r * 1.06; path = `M${f1(x)} ${f1(y - a)}L${f1(x + a * 0.86)} ${f1(y)}L${f1(x)} ${f1(y + a)}L${f1(x - a * 0.86)} ${f1(y)}z`; chord = q => { const c = a * (1 - Math.abs(q) / (a * 0.86)); return [-c, c]; }; }
    const ink = `fill="${fill === 2 ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="${f1(line)}" stroke-linejoin="round"/>`;
    let html = shape === 0 ? `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(r)}" ${ink}` : `<path d="${path}" ${ink}`;
    if (fill === 1) {
      const gap = d < 10 ? d / 3 : Math.max(3.3, d / 5.4), bar = d < 10 ? gap * 0.4 : Math.max(1.3, gap * 0.4), n = Math.floor((r - bar) / gap); let s = '';
      for (let i = -n; i <= n; i++) { const c = chord(i * gap); if (c[1] - c[0] > bar) s += `M${f1(x + i * gap)} ${f1(y + c[0])}V${f1(y + c[1])}`; }
      html += `<path d="${s}" stroke="currentColor" stroke-width="${f1(bar)}" fill="none"/>`;
    }
    return html;
  }
  /** Where the figures of a card stand: in a row or two by two, whichever leaves more room for `most` of them. */
  function places(n, most, w, h) {
    const row = Math.min(w / most, h), two = most > 2 ? Math.min(w / 2, h / 2) : 0, inRow = row >= two, s = inRow ? row : two, x = w / 2, y = h / 2;
    if (inRow || n < 3) return { s, at: Array.from({ length: n }, (_, i) => [x + (i - (n - 1) / 2) * s, y]) };
    return { s, at: n === 3 ? [[x, y - s / 2], [x - s / 2, y + s / 2], [x + s / 2, y + s / 2]] : [[x - s / 2, y - s / 2], [x + s / 2, y - s / 2], [x - s / 2, y + s / 2], [x + s / 2, y + s / 2]] };
  }
  W.marks = function (a, box, o) {
    o = o || {}; const p = places(a[3], Math.max(o.most || 4, a[3]), box.w, box.h), d = Math.min(p.s * 0.9, o.max || 64) * SCALE[a[2]];
    return p.at.map((q, i) => `<g${o.key ? ` data-k="${o.key}${i}"` : ''}>${one(a[0], a[1], q[0], q[1], d)}</g>`).join('');
  };
  W.draw = (a, box, o) => `<svg class="fig" width="${f1(box.w)}" height="${f1(box.h)}" viewBox="0 0 ${f1(box.w)} ${f1(box.h)}" aria-hidden="true">${W.marks(a, box, o)}</svg>`;
  /** One figure of a kind, for keys: shape, fill and px. */
  W.icon = (shape, fill, d, box) => `<svg class="fig" width="${box}" height="${box}" viewBox="0 0 ${box} ${box}" aria-hidden="true">${one(shape, fill, box / 2, box / 2, d)}</svg>`;
  W.look = a => a.join('');
  W.say = a => `${NUM[a[3]]} ${SIZE[a[2]]} ${FILL[a[1]]} ${SHAPE[a[0]]}${a[3] > 1 ? 's' : ''}`;
  W.all = []; for (let s = 0; s < 4; s++) for (let f = 0; f < 3; f++) for (let z = 0; z < 3; z++) for (let n = 1; n < 5; n++) W.all.push([s, f, z, n]);
  W.word = (f, v) => f === 0 ? SHAPE[v] : f === 1 ? FILL[v] : f === 2 ? SIZE[v] : NUM[v];

  /* ---------- yes/no rules ----------
     ['is', f, v] · ['not', f, v] · ['and', f, v, g, w] · ['or', f, v, g, w] · ['nand', …] anything but both together · ['must', f, v, g, w] those with f = v need g = w, all others go in
     ['xor', …] one of the two, never both · ['corners'] as many figures as corners */
  const Y = W.yes = {}, WEIGHT = { is: 1, not: 2, and: 3, nand: 4, or: 5, corners: 6, must: 7, xor: 8 };      // the ladder: the order in which a player meets them
  Y.weight = r => WEIGHT[r[0]];
  Y.fits = function (r, a) {
    switch (r[0]) {
      case 'is': return a[r[1]] === r[2];
      case 'not': return a[r[1]] !== r[2];
      case 'and': return a[r[1]] === r[2] && a[r[3]] === r[4];
      case 'nand': return !(a[r[1]] === r[2] && a[r[3]] === r[4]);
      case 'or': return a[r[1]] === r[2] || a[r[3]] === r[4];
      case 'must': return a[r[1]] !== r[2] || a[r[3]] === r[4];
      case 'xor': return (a[r[1]] === r[2]) !== (a[r[3]] === r[4]);
      default: return a[3] === W.corners[a[0]];
    }
  };
  /** The things a rule talks about, as a noun: circles, small ones, pairs. */
  const noun = (f, v) => f === 0 ? SHAPE[v] + 's' : f === 3 ? ['', 'single ones', 'pairs', 'threes', 'fours'][v] : W.word(f, v) + ' ones';
  const both = (f, v, g, w) => {                                        // always in the order size, fill, shape; the count goes around it
    const by = { [f]: v, [g]: w }, n = by[3], words = [by[2], by[1]].map((x, i) => x === undefined ? '' : i ? FILL[x] : SIZE[x]).filter(Boolean), s = by[0];
    if (n === undefined) return words.concat(s === undefined ? 'ones' : SHAPE[s] + 's').join(' ');
    if (n === 1) return ['single'].concat(words, s === undefined ? 'ones' : SHAPE[s] + 's').join(' ');
    return s === undefined ? words.join(' ') + ' ' + noun(3, n) : noun(3, n) + ' of ' + SHAPE[s] + 's';
  };
  Y.noun = r => r[0] === 'is' || r[0] === 'not' ? noun(r[1], r[2]) : r[0] === 'and' || r[0] === 'nand' ? both(r[1], r[2], r[3], r[4]) : '';
  Y.tell = function (r) {
    const a = r.length > 3 ? noun(r[1], r[2]) : '', b = r.length > 3 ? noun(r[3], r[4]) : '';
    switch (r[0]) {
      case 'is': case 'and': return cap(Y.noun(r)) + ' go in.';
      case 'not': case 'nand': return 'Anything but ' + Y.noun(r) + ' goes in.';
      case 'or': return cap(a) + ' go in, and so do ' + b + '.';
      case 'must': return `${cap(a)} must be ${r[3] === 0 ? noun(0, r[4]) : r[3] === 3 ? noun(3, r[4]) : W.word(r[3], r[4])}. Others go in.`;
      case 'xor': return `${cap(a)} or ${b} go in, never both.`;
      default: return 'As many figures as corners: it goes in.';
    }
  };
  let list = null;
  /** All yes/no rules in the order in which the Sorter thinks of them: light ones first, then size, shape, count, fill. */
  Y.list = function () {
    if (list) return list;
    const F = [2, 0, 3, 1], vals = f => { const x = []; for (let v = W.lo[f]; v <= W.hi[f]; v++) x.push(v); return x; }, L = [];
    for (const k of ['is', 'not']) for (const f of F) for (const v of vals(f)) L.push([k, f, v]);
    for (const k of ['and', 'nand', 'or', 'must', 'xor']) for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { if (i === j || (k !== 'must' && j < i)) continue; for (const v of vals(F[i])) for (const w of vals(F[j])) L.push([k, F[i], v, F[j], w]); }
    for (const f of [0, 3]) for (const v of vals(f)) for (const w of vals(f)) if (v < w) L.push(['or', f, v, f, w]);      // squares go in, and so do triangles
    L.push(['corners']);
    return list = L.map((r, i) => ({ r, w: WEIGHT[r[0]], i })).sort((a, b) => a.w - b.w || a.i - b.i).map(x => x.r);
  };

  /* ---------- table rules ----------
     A table is a list of rows; a cell is a figure, null (the gap) or 0 (covered). One reading explains one feature f of the whole table.
     readings(t, gap, f, piece) → [{ id, w, dir, f, g, d, says, fits, at, stop }]
       says  the value it gives for the gap      fits  true if it is right for every cell one can see
       at    what it says for every cell (undefined: nothing)                stop  the first cell [i, j] where it is wrong, in reading order
       own   true if it is right for the line of the gap itself              n     how many other lines speak for it
     `piece` is what stands in the gap: rules about "what decides" need its other features. */
  const T = W.table = {};
  const OPS = { same: 0, up: 1, down: -1 };
  T.weights = { all: 0, same: 1, map: 2.5, step: 2, ends: 2.5, second: 2.5, line: 2, next: 3, relay: 3, opens: 4.5, once: 3, mix: 3, sum: 3, apart: 3, total: 3, text: 3.5, even: 3.5, round: 4, has: 4, both: 4.5, seconds: 4.5, pair: 4.5, twins: 4, 'switch': 4, tells: 4.5, sets: 4.5, spot: 5 };
  const kept = new WeakMap();
  T.readings = function (t, gap, f, piece) {
    let m = kept.get(t); if (!m) kept.set(t, m = {}); const k = f + ':' + gap + ':' + piece; return m[k] || (m[k] = read(t, gap, f, piece));
  };
  function read(t, gap, f, piece) {
    const R = t.length, C = t[0].length, ordered = f > 0, res = [], lo = W.lo[f], hi = W.hi[f];
    const seen = (i, j) => !!t[i][j], val = (i, j, g) => t[i][j] ? t[i][j][g === undefined ? f : g] : null;
    const feat = (i, j, g) => t[i][j] ? t[i][j][g] : i === gap[0] && j === gap[1] && piece ? piece[g] : null;
    const ok = v => v;                                                  // a value that no figure can have simply never fits
    const lines = { r: t.map((row, i) => row.map((_, j) => [i, j])), c: t[0].map((_, j) => t.map((_, i) => [i, j])) };
    const add = function (id, dir, x, fn, w) {
      const at = t.map(row => row.map(() => undefined)); if (fn(at) === false) return;
      const says = at[gap[0]][gap[1]]; if (says === undefined || says === null || says < lo || says > hi) return;
      let stop = null, good = 0;
      for (const l of lines[dir]) for (const [i, j] of l) if (!stop && seen(i, j) && at[i][j] !== undefined) { if (at[i][j] === val(i, j)) good++; else stop = [i, j]; }
      const home = lines[dir].find(l => l.some(c => c[0] === gap[0] && c[1] === gap[1])), others = lines[dir].filter(l => l !== home), few = id === 'same' || id === 'step' || id === 'all';
      const own = home.every(([i, j]) => !seen(i, j) || at[i][j] === undefined || at[i][j] === val(i, j)), n = others.filter(l => few ? l.filter(c => seen(...c)).length > 1 : l.every(c => seen(...c))).length;
      res.push(Object.assign({ id, w: w === undefined ? T.weights[id] : w, dir, f, says, fits: !stop, at, stop, good, own, n }, x));
    };
    const walk = (at, l, op) => { const b = l.findIndex(([i, j]) => seen(i, j)); if (b < 0) return; l.forEach(([i, j], k) => { at[i][j] = ok(val(...l[b]) + (k - b) * op); }); };
    const every = [...new Set(t.flat().filter(Boolean).map(a => a[f]))].sort();
    add('all', 'r', {}, at => { const a = t.flat().find(Boolean)[f]; at.forEach(row => row.fill(a)); });
    for (const dir of ['r', 'c']) {
      const L = lines[dir], n = L[0].length, home = L.findIndex(l => l.some(c => c[0] === gap[0] && c[1] === gap[1])), full = l => l.every(([i, j]) => seen(i, j)), at0 = L[home].findIndex(c => c[0] === gap[0] && c[1] === gap[1]);
      add('same', dir, {}, at => { for (const l of L) walk(at, l, 0); });
      if (ordered) for (const d of [1, -1]) add('step', dir, { d }, at => { for (const l of L) walk(at, l, d); });
      // every line has the same mix: each value once, or for example two full ones and one empty one
      const sorted = l => l.map(([i, j]) => val(i, j)).sort((x, y) => x - y), wholes = L.filter(full), M = wholes.length ? sorted(wholes[0]) : every.length === n ? every : null, kinds = M ? new Set(M).size : 0;
      if (n > 2 && M && kinds > 1 && (kinds === n || wholes.length > 1)) add(kinds === n ? 'once' : 'mix', dir, { M }, at => {
        for (const l of L) { const left = M.slice(), odd = []; let hid = null, k = 0;
          for (const [i, j] of l) { const v = val(i, j); if (v === null) { hid = [i, j]; k++; } else { const q = left.indexOf(v); if (q < 0) odd.push([i, j]); else { left.splice(q, 1); at[i][j] = v; } } }
          for (const [i, j] of odd) at[i][j] = left.shift();
          if (k === 1 && left.length === 1) at[hid[0]][hid[1]] = left[0]; }
      });
      if (n === 3) {
        const pairs = (id, fn) => add(id, dir, {}, at => { for (const l of L) { const v = l.map(([i, j]) => val(i, j)); l.forEach(([i, j], k) => { const x = fn(v, k); if (x !== null && x !== undefined) at[i][j] = ok(x); }); } });
        pairs('ends', (v, k) => k === 2 ? v[0] : k === 0 && v[0] === null ? v[2] : v[k]);
        pairs('second', (v, k) => k === 2 ? v[1] : k === 1 && v[1] === null ? v[2] : v[k]);
        if (ordered) for (const d of [1, -1]) add('next', dir, { d }, at => { for (const l of L) l.forEach(([i, j], k) => { const u = k === 2 ? l[1] : null; at[i][j] = u ? (seen(...u) ? ok(val(...u) + d) : undefined) : seen(i, j) ? val(i, j) : undefined; }); });
        const evenly = (id, turn) => pairs(id, (v, k) => k === 2 ? (v[0] !== null && v[1] !== null ? turn(2 * v[1] - v[0]) : null) : v[k] !== null ? v[k] : v[2] === null || v[1 - k] === null ? null : k ? ((v[0] + v[2]) % 2 ? null : (v[0] + v[2]) / 2) : turn(2 * v[1] - v[2]));
        if (ordered) { evenly('even', x => x); if (f === 3) evenly('round', x => (x + 7) % 4 + 1); }
        if (f === 3) {
          pairs('sum', (v, k) => k === 2 ? (v[0] !== null && v[1] !== null ? v[0] + v[1] : null) : v[k] === null ? (v[2] !== null && v[1 - k] !== null ? v[2] - v[1 - k] : null) : v[k]);
          for (const d of [1, -1]) add('apart', dir, { d }, at => { for (const l of L) { const v = l.map(([i, j]) => val(i, j)); l.forEach(([i, j], k) => { const x = k === 2 ? (v[0] !== null && v[1] !== null ? Math.abs(v[0] - v[1]) : null) : v[k] !== null ? v[k] : v[2] !== null && v[1 - k] !== null ? v[1 - k] + d * v[2] : null; if (x !== null) at[i][j] = x; }); } });
        }
      }
      if (f === 3) { const whole = L.find(full); if (L.filter(full).length > 1) { const k = TR.sum(whole.map(([i, j]) => val(i, j))); add('total', dir, { k }, at => { for (const l of L) { const hid = l.filter(([i, j]) => !seen(i, j)); if (hid.length > 1) continue; const e = hid[0] || l[n - 1], rest = TR.sum(l.filter(c => c !== e).map(([i, j]) => val(i, j))); for (const [i, j] of l) at[i][j] = val(i, j); at[e[0]][e[1]] = ok(k - rest); } }); } }
      /* only the line of the gap is all the same */
      const mine = L[home].filter(c => seen(...c)).length; if (mine > 1) add('line', dir, { n: mine - 1 }, at => { walk(at, L[home], 0); }, mine > 2 ? 2 : 4);
      /* a line ends as the next one starts */
      if (n > 2 && L.filter((l, i) => L[i + 1] && seen(...l[n - 1]) && seen(...L[i + 1][0])).length > 1) for (const d of ordered ? [0, 1, -1] : [0]) add('relay', dir, { d }, at => { L.forEach((l, i) => { const a = l[n - 1], b = L[i + 1] && L[i + 1][0]; if (!b) return; const u = val(...a), v = val(...b); if (v !== null) at[a[0]][a[1]] = v - d; if (u !== null) at[b[0]][b[1]] = u + d; }); }, d ? 3.5 : 3);
      /* how a line starts decides how it ends */
      if (n === 3 && at0 === 2 && seen(...L[home][0])) for (let g = 0; g < 4; g++) {
        const v = val(...L[home][0], g), first = L.map(l => seen(...l[0]) ? val(...l[0], g) : null); if (first.filter(x => x === v).length < 2 || new Set(first).size < 2) continue;
        const by = {}; let all = true; L.forEach((l, i) => { if (i === home || !seen(...l[2])) return; if (by[first[i]] === undefined) by[first[i]] = val(...l[2]); else if (by[first[i]] !== val(...l[2])) all = false; });
        for (const x of new Set(L.filter((l, i) => i !== home && first[i] === v && seen(...l[2])).map(l => val(...l[2])))) { add('opens', dir, { g, v, x, all, n: L.filter((l, i) => i !== home && first[i] === v && seen(...l[2]) && val(...l[2]) === x).length }, at => { L.forEach((l, i) => { if (first[i] === v) at[l[2][0]][l[2][1]] = x; }); }); const q = res[res.length - 1]; if (q && q.id === 'opens' && !all) q.fits = false; }
      }
      /* rows of three: other questions about the first two that could decide the third */
      if (dir === 'r' && n === 3 && at0 === 2 && L[home].slice(0, 2).every(c => seen(...c))) {
        const know = L.filter((l, i) => i !== home && l.every(c => seen(...c))), duo = (l, g) => [val(...l[0], g), val(...l[1], g)];
        const ask = (id, x, key, need) => { const m = {}, k0 = String(key(L[home])); let got = 0, good = true; for (const l of know) { const k = String(key(l)), v = val(...l[2]); if (m[k] === undefined) m[k] = v; else if (m[k] === v) got++; else good = false; } if (!good || got < need || m[k0] === undefined || new Set(Object.values(m)).size < 2) return; add(id, dir, x, at => { for (const l of L) { const k = String(key(l)); if (m[k] !== undefined) at[l[2][0]][l[2][1]] = m[k]; } }); };
        for (let g = 0; g < 4; g++) {
          for (let x = W.lo[g]; x <= W.hi[g]; x++) { ask('has', { g, x }, l => duo(l, g).includes(x), 1); ask('both', { g, x }, l => duo(l, g).every(y => y === x), 1); }
          ask('seconds', { g }, l => duo(l, g)[1], 1); ask('pair', { g }, l => duo(l, g).sort(), 0); ask('pair', { g }, l => duo(l, g), 0);
        }
      }
      /* what decides: every line has one value of g (or a first value of f), and that says which way it goes */
      if (ordered || n > 1) {
        const ops = ordered ? OPS : { same: 0 };
        const classes = [0, 1, 2, 3].map(g => [g, L.map(l => { if (g === f) { const c = l[0]; return seen(...c) ? val(...c) : null; } const v = [...new Set(l.filter(([i, j]) => seen(i, j)).map(([i, j]) => val(i, j, g)))]; return v.length === 1 ? v[0] : null; })]);
        const goes = l => Object.keys(ops).filter(o => { const at = t.map(r => r.map(() => undefined)); walk(at, l, ops[o]); return l.every(([i, j]) => !seen(i, j) || at[i][j] === val(i, j)); });
        const way = L.map(goes);
        const whole = cls => { const by = {}; for (let i = 0; i < L.length; i++) { if (cls[i] === null) return false; by[cls[i]] = (by[cls[i]] || Object.keys(ops)).filter(o => way[i].includes(o)); if (!by[cls[i]].length) return false; } return true; };
        const mates = cls => cls[home] !== null && cls.filter((c, i) => i !== home && c === cls[home]).length;
        const put = (id, cls, x, op) => { const all = whole(cls); add(id, dir, Object.assign({ op, all, n: mates(cls) }, x), at => { L.forEach((l, i) => { if (cls[i] === cls[home]) walk(at, l, ops[op]); else if (!all) l.forEach(([a, b]) => { at[a][b] = undefined; }); }); }); const r = res[res.length - 1]; if (r && r.op === op && r.id === id && !all) r.fits = false; };
        if (n > 1 && L.length > 2) {
          for (const [g, cls] of classes) if (mates(cls) && new Set(cls).size > 1) for (const op in ops) put('switch', cls, { g, v: cls[home] }, op);
          for (const m of [2, 3]) { const cls = L.map((_, i) => m === 2 ? i % 2 : +(i % 3 === home % 3)); if (mates(cls) && L.length > m) for (const op in ops) put('spot', cls, { m }, op); }
          for (let b = 1; b < L.length; b++) { const cls = L.map((_, i) => +(i >= b)); if (mates(cls)) for (const op in ops) put('spot', cls, { m: 0, b }, op); }
        }
      }
      /* one cell tells the next: its feature g says what comes (tells) or how it goes on (sets) */
      if (n > 2) for (let g = 0; g < 4; g++) {
        const before = L[home][at0 - 1]; if (!before || !seen(...before)) continue;
        if (g !== f || !ordered) add('tells', dir, { g }, at => { const m = {}; let got = 0; for (const l of L) for (let k = 1; k < n; k++) { const a = l[k - 1], b = l[k]; if (seen(...a) && seen(...b)) { if (m[val(...a, g)] === undefined) m[val(...a, g)] = val(...b); else got++; } } if (got < 2) return false; for (const l of L) l.forEach(([i, j], k) => { at[i][j] = k && seen(...l[k - 1]) ? m[val(...l[k - 1], g)] : seen(i, j) ? val(i, j) : undefined; }); });
        if (ordered && g !== f) add('sets', dir, { g }, at => { const m = {}; let got = 0; for (const l of L) for (let k = 1; k < n; k++) { const a = l[k - 1], b = l[k]; if (seen(...a) && seen(...b)) { if (m[val(...a, g)] === undefined) m[val(...a, g)] = val(...b) - val(...a); else got++; } } if (got < 2) return false; for (const l of L) l.forEach(([i, j], k) => { const u = k && seen(...l[k - 1]) ? m[val(...l[k - 1], g)] : null; at[i][j] = !k ? (seen(i, j) ? val(i, j) : undefined) : u === null || u === undefined ? undefined : ok(val(...l[k - 1]) + u); }); });
      }
      /* the first two are alike or not: that decides the third */
      if (n === 3 && at0 === 2 && L.filter(l => l.every(c => seen(...c))).length > 2) for (let g = 0; g < 4; g++) {
        const like = l => { const a = l[0], b = l[1]; return seen(...a) && seen(...b) ? +(val(...a, g) === val(...b, g)) : null; };
        add('twins', dir, { g }, at => { const m = {}; for (const l of L) { const s = like(l); if (s !== null && seen(...l[2]) && m[s] === undefined) m[s] = val(...l[2]); } if (m[0] === undefined || m[1] === undefined || m[0] === m[1]) return false; for (const l of L) { const s = like(l); l.forEach(([i, j], k) => { at[i][j] = k < 2 ? (seen(i, j) ? val(i, j) : undefined) : s === null ? undefined : m[s]; }); } });
      }
    }
    /* another feature of the same cell decides */
    for (let g = 0; g < 4; g++) if (g !== f) add('map', 'r', { g }, at => { const m = {}; for (let i = 0; i < R; i++) for (let j = 0; j < C; j++) if (seen(i, j) && m[val(i, j, g)] === undefined) m[val(i, j, g)] = val(i, j); if (new Set(Object.values(m)).size < 2) return false; for (let i = 0; i < R; i++) for (let j = 0; j < C; j++) { const v = feat(i, j, g); at[i][j] = v === null ? undefined : m[v]; } });
    /* read like a page, row after row: the same p values again and again */
    for (const p of [2, 3, 4, 5]) if (C % p && p % C) add('text', 'r', { p }, at => { const m = {}; let got = 0; const all = Array.from({ length: R * C }, (_, k) => [Math.floor(k / C), k % C]); all.forEach(([i, j], k) => { if (!seen(i, j)) return; if (m[k % p] === undefined) m[k % p] = val(i, j); else got++; }); if (got < 3 || new Set(Object.values(m)).size < 2) return false; all.forEach(([i, j], k) => { at[i][j] = m[k % p]; }); });
    return res;
  }
  /** The lightest rule for a feature, and whether every rule up to `more` heavier says the same. */
  T.solve = function (t, gap, f, piece, more) {
    const fit = T.readings(t, gap, f, piece).filter(r => r.fits).sort((a, b) => a.w - b.w); if (!fit.length) return null;
    return { best: fit[0], sure: fit.every(r => r.w > fit[0].w + (more || 0) || r.says === fit[0].says), fit };
  };
  const STEP = { 1: ['', 'darker', 'bigger', 'one more'], '-1': ['', 'lighter', 'smaller', 'one fewer'] }, THING = ['shape', 'filling', 'size', 'number'];
  T.thing = THING;
  T.step = (f, d) => STEP[d][f];
  /** A table rule in at most 8 words, small first letter. */
  T.tell = function (r) {
    const where = r.dir === 'r' ? 'row' : 'column', thing = THING[r.f], go = o => o === 'same' ? 'stay the same' : 'get ' + STEP[OPS[o]][r.f];
    switch (r.id) {
      case 'all': return 'the same ' + thing + ' everywhere';
      case 'same': return 'one ' + thing + ' for the whole ' + where;
      case 'line': return 'the same ' + thing + ' in this ' + where;
      case 'next': return 'the last ' + (r.f === 3 ? 'has ' : 'is ') + STEP[r.d][r.f] + ' than the second';
      case 'relay': return 'one ' + where + ' ends as the next starts';
      case 'opens': return W.yes.noun(['is', r.g, r.v]) + ' first, ' + (r.f === 0 ? SHAPE[r.x] : W.word(r.f, r.x)) + ' last';
      case 'step': return STEP[r.d][r.f] + ' each time' + (r.dir === 'c' ? ', going down' : '');
      case 'once': { const w = r.M.map(v => r.f === 0 ? SHAPE[v] : NUM[v]); return r.f === 0 || r.f === 3 ? w.slice(0, -1).join(', ') + ' and ' + w[w.length - 1] + ' in every ' + where : 'each ' + thing + ' once in a ' + where; }
      case 'ends': return 'the last has the first one’s ' + thing;
      case 'second': return 'the last has the second one’s ' + thing;
      case 'sum': return 'the first two together make the last';
      case 'mix': return 'the same mix of ' + thing + 's in every ' + where;
      case 'apart': return 'the last is the difference';
      case 'even': return 'even steps in every ' + where;
      case 'total': return NUMS(r.k) + ' in every ' + where;
      case 'text': return 'the same ' + NUM[r.p] + ' again, row after row';
      case 'map': return 'the ' + THING[r.g] + ' decides the ' + thing;
      case 'switch': return W.yes.noun(['is', r.g, r.v]) + ' ' + go(r.op);
      case 'spot': return r.m === 2 ? 'every second ' + where + ' does the same' : r.m === 3 ? 'every third ' + where + ' does the same' : 'neighbours do the same';
      case 'tells': return 'the ' + THING[r.g] + ' tells the next ' + thing;
      case 'sets': return 'the ' + THING[r.g] + ' tells how it goes on';
      case 'twins': return 'the last tells if the first two match';
    }
    return '';
  };
  const NUMS = k => NUM[k] || { 5: 'five', 6: 'six', 7: 'seven', 8: 'eight', 9: 'nine', 10: 'ten', 11: 'eleven', 12: 'twelve' }[k] || String(k);
  W.nums = NUMS;
})();
