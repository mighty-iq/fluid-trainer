/* Constraint grids. A board of lamps with signs at the ends of its lines, and signs that tie two neighbouring lines. Which lamps are lit? Exactly one board obeys every sign.

   item.data = { R, C: rows and columns (4 or 5), rows: [[sign at the left end or null, sign at the right end or null] …], cols: [[top, bottom] …], rt: [tie between row i and i + 1, or null …], ct: the same for columns,
                 dg: [number for the slanted line from top left, from top right] or none, on: [[row, column, 1 | 0] …] lamps that are given, name: what the lit lamps show, or none, why }
   Signs: 'n3' exactly three are lit · 'e2' an eye: from this end the first lit lamp is the second · 'b' block: at least one is lit, and the lit ones stand together · 'a' apart: no two lit ones side by side · 'm' mirror: the same from both ends · 'd2' the longest row of dark ones is two
   Ties, read from the first line to the second: '=' alike · '!' lit where the other is dark · '>' '<' more, fewer lit · 'i' lit here, then lit there too · 'j' the same the other way round · '+' '-' exactly one more, one fewer
   answer = the lit lamps, row by row: ['.##.', …]. Right if every sign holds.
   work   = { on: the same with 'o' for a lamp that was marked dark }
   A line is a number in the code: bit i = lamp i from its start (left, top) is lit. A set of lines is a number as well: bit p = the line p is possible. */
(function () {
  'use strict';
  const TR = globalThis.TR, D = it => it.data, seq = n => Array.from({ length: n }, (_, i) => i), f1 = x => String(Math.round(x * 10) / 10), NUM = ['none', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'], num = n => NUM[n] || String(n), cap = s => s[0].toUpperCase() + s.slice(1), list = l => l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' and ' + l[l.length - 1];

  /* ---------- lines ---------- */
  const pop = p => { let n = 0; for (; p; p &= p - 1) n++; return n; }, low = p => p ? 31 - Math.clz32(p & -p) : -1, high = p => 31 - Math.clz32(p), rev = (p, n) => { let q = 0; for (let i = 0; i < n; i++) if (p >> i & 1) q |= 1 << n - 1 - i; return q; };
  const darkRun = (p, n) => { let b = 0, k = 0; for (let i = 0; i < n; i++) { k = p >> i & 1 ? 0 : k + 1; if (k > b) b = k; } return b; };
  /** Does line p of n lamps obey a sign that stands at its start (end 0) or its end (end 1)? */
  function holds(s, end, p, n) {
    const k = +s[1]; switch (s[0]) {
      case 'n': return pop(p) === k; case 'e': return p > 0 && (end ? n - high(p) : low(p) + 1) === k; case 'b': return p > 0 && ((p / (p & -p)) + 1 & p / (p & -p)) === 0;
      case 'a': return (p & p >> 1) === 0; case 'm': return rev(p, n) === p; default: return darkRun(p, n) === k;
    }
  }
  const tied = (t, p, q, n) => { switch (t) { case '=': return p === q; case '!': return (p ^ q) === (1 << n) - 1; case '>': return pop(p) > pop(q); case '<': return pop(p) < pop(q); case 'i': return (p & ~q) === 0; case 'j': return (q & ~p) === 0; case '+': return pop(p) === pop(q) + 1; default: return pop(q) === pop(p) + 1; } };
  const SETS = {}, TIES = {};
  /** The lines of n lamps that obey a sign, as a set. */
  const lines = (s, end, n) => { const k = s + end + n; if (SETS[k] === undefined) { let m = 0; for (let p = 0; p < 1 << n; p++) if (holds(s, end, p, n)) m |= 1 << p; SETS[k] = m; } return SETS[k]; };
  /** For every line p the lines q that may stand after it, as sets. */
  const next = (t, n) => TIES[t + n] = TIES[t + n] || seq(1 << n).map(p => { let m = 0; for (let q = 0; q < 1 << n; q++) if (tied(t, p, q, n)) m |= 1 << q; return m; });
  const turned = { '=': '=', '!': '!', '>': '<', '<': '>', i: 'j', j: 'i', '+': '-', '-': '+' }, all = n => n === 5 ? -1 : (1 << (1 << n)) - 1;
  /** What each line may be, going only by its own signs and the given lamps. */
  function start0(d) {
    const own = (l, n) => l.map(e => { let m = all(n); e.forEach((s, i) => { if (s) m &= lines(s, i, n); }); return m; }), A = own(d.rows, d.C), B = own(d.cols, d.R);
    for (const [r, c, v] of d.on || []) { A[r] = fix(A[r], c, v, d.C); B[c] = fix(B[c], r, v, d.R); } return { A, B };
  }
  /** Of these lines the ones in which lamp i is v. LIT[n][i]: all lines with lamp i lit. */
  const LIT = [0, 1, 2, 3, 4, 5].map(n => seq(n).map(i => { let m = 0; for (let p = 0; p < 1 << n; p++) if (p >> i & 1) m |= 1 << p; return m; })), fix = (m, i, v, n) => v ? m & LIT[n][i] : m & ~LIT[n][i];

  /* ---------- counting boards ---------- */
  /** Up to `limit` boards that obey everything, each as a list of rows. */
  function solve(d, limit) {
    const { A, B } = start0(d), { R, C } = d, out = [], rows = [], pre = B.map(m => { const l = [1]; for (let k = 1; k <= R; k++) { let q = 0; for (let p = 0; p < 1 << R; p++) if (m >> p & 1) q |= 1 << (p & (1 << k) - 1); l[k] = q; } return l; }), part = Array(C).fill(0);
    /* ties between columns that speak lamp by lamp are a matter of each row */
    d.ct.forEach((t, c) => { if (t && '=!ij'.includes(t)) for (let r = 0; r < R; r++) { let m = 0; for (let p = 0; p < 1 << C; p++) if (tied(t, p >> c & 1, p >> c + 1 & 1, 1)) m |= 1 << p; A[r] &= m; } });
    const go = r => {
      if (r === R) { if (d.ct.every((t, c) => !t || tied(t, part[c], part[c + 1], R)) && slanted(d, rows)) out.push(rows.slice()); return; }
      let m = A[r]; if (r && d.rt[r - 1]) m &= next(d.rt[r - 1], C)[rows[r - 1]];
      for (let p = 0; p < 1 << C && out.length < limit; p++) { if (!(m >> p & 1)) continue; let c = 0; for (; c < C; c++) if (!(pre[c][r + 1] >> (part[c] | (p >> c & 1) << r) & 1)) break; if (c < C) continue; for (c = 0; c < C; c++) part[c] |= (p >> c & 1) << r; rows.push(p); go(r + 1); rows.pop(); for (c = 0; c < C; c++) part[c] &= (1 << r) - 1; }
    };
    go(0); return out;
  }
  const slant = (d, rows, i) => TR.sum(seq(Math.min(d.R, d.C)).map(k => rows[k] >> (i ? d.C - 1 - k : k) & 1)), slanted = (d, rows) => !d.dg || d.dg.every((n, i) => n === null || slant(d, rows, i) === n);

  /* ---------- line by line ---------- */
  /** What follows when every line is looked at by itself, and tied lines in pairs. S = { A, B: what the rows and columns may still be }. It changes S. Returns { steps: [{ line: 'r0' | 'c0' | 'rt0' | 'ct0' | 'd0', lamps: [[r, c, v] …] } …], broken: the line that has no way left, or null }. */
  function follow(d, S, seen) {
    const { R, C } = d, steps = [], know = seen || seq(R).map(() => Array(C).fill(-1)), { A, B } = S;
    /* lamps that are the same in every way a line has left */
    const read = (m, n) => { const l = Array(n).fill(-1); if (m) for (let i = 0; i < n; i++) { const a = m & LIT[n][i]; if (!a) l[i] = 0; else if (a === m) l[i] = 1; } return l; };
    const put = (line, cells) => { const l = cells.filter(([r, c, v]) => v >= 0 && know[r][c] < 0); if (!l.length) return false; for (const [r, c, v] of l) { know[r][c] = v; A[r] = fix(A[r], c, v, C); B[c] = fix(B[c], r, v, R); } steps.push({ line, lamps: l }); return true; };
    const row = (r, line) => put(line || 'r' + r, read(A[r], C).map((v, c) => [r, c, v])), col = (c, line) => put(line || 'c' + c, read(B[c], R).map((v, r) => [r, c, v]));
    const pair = (X, i, t, n) => { let a = 0, b = 0; const N = next(t, n); for (let p = 0; p < 1 << n; p++) if (X[i] >> p & 1 && N[p] & X[i + 1]) { a |= 1 << p; b |= N[p] & X[i + 1]; } const news = a !== X[i] || b !== X[i + 1]; X[i] = a; X[i + 1] = b; return news; };
    for (let again = true; again;) {
      again = false; const bad = A.findIndex(m => !m), bad2 = B.findIndex(m => !m); if (bad >= 0 || bad2 >= 0) return { steps, broken: bad >= 0 ? 'r' + bad : 'c' + bad2, know };
      /* the line that says the most goes first */
      let top = null; for (const [X, n, f, k] of [[A, C, row, 'r'], [B, R, col, 'c']]) X.forEach((m, i) => { const l = read(m, n), news = l.filter((v, j) => v >= 0 && (k === 'r' ? know[i][j] : know[j][i]) < 0).length; if (news && (!top || news > top.news)) top = { news, f, i }; });
      if (top) { top.f(top.i); again = true; continue; }
      for (let i = 0; i < R - 1 && !again; i++) if (d.rt[i] && pair(A, i, d.rt[i], C)) { again = true; if (!A[i]) return { steps, broken: 'rt' + i, know }; const a = row(i, 'rt' + i), b = row(i + 1, 'rt' + i); if (a && b) { const y = steps.pop(); steps[steps.length - 1].lamps.push(...y.lamps); } }
      for (let i = 0; i < C - 1 && !again; i++) if (d.ct[i] && pair(B, i, d.ct[i], R)) { again = true; if (!B[i]) return { steps, broken: 'ct' + i, know }; const a = col(i, 'ct' + i), b = col(i + 1, 'ct' + i); if (a && b) { const y = steps.pop(); steps[steps.length - 1].lamps.push(...y.lamps); } }
      if (d.dg) for (const i of [0, 1]) { if (again || d.dg[i] === null) continue; const l = seq(Math.min(R, C)).map(k => [k, i ? C - 1 - k : k]), lit = l.filter(([r, c]) => know[r][c] === 1).length, open = l.filter(([r, c]) => know[r][c] < 0); if (lit > d.dg[i] || lit + open.length < d.dg[i]) return { steps, broken: 'd' + i, know }; if (open.length && (lit === d.dg[i] || lit + open.length === d.dg[i])) again = put('d' + i, open.map(([r, c]) => [r, c, lit === d.dg[i] ? 0 : 1])); }
    }
    return { steps, broken: null, know };
  }
  const copy = S => ({ A: S.A.slice(), B: S.B.slice() }), left = know => TR.sum(know.map(r => r.filter(v => v < 0).length));
  /** The whole way to the solution: line by line, and where that stops, one lamp is supposed the other way until a line breaks; the shortest such thought first. { steps, open: lamps left when lines alone stop, tries: [{ lamp: [r, c, v], broken, long }] } or null if that isn't enough. */
  function way(d) {
    const S = start0(d), know = seq(d.R).map(() => Array(d.C).fill(-1)); for (const [r, c, v] of d.on || []) know[r][c] = v; let x = follow(d, S, know); if (x.broken) return null; const steps = x.steps.slice(), open = left(know), tries = [];
    while (left(know)) {
      let top = null; for (let r = 0; r < d.R; r++) for (let c = 0; c < d.C; c++) if (know[r][c] < 0) for (const v of [1, 0]) { const T = copy(S); T.A[r] = fix(T.A[r], c, 1 - v, d.C); T.B[c] = fix(T.B[c], r, 1 - v, d.R); const k = know.map(l => l.slice()); k[r][c] = 1 - v; const y = follow(d, T, k); if (y.broken && (!top || y.steps.length < top.long)) top = { lamp: [r, c, v], broken: y.broken, long: y.steps.length }; }
      if (!top) return null; const [r, c, v] = top.lamp; tries.push(top); know[r][c] = v; S.A[r] = fix(S.A[r], c, v, d.C); S.B[c] = fix(S.B[c], r, v, d.R); steps.push({ line: null, lamps: [top.lamp], broken: top.broken }); x = follow(d, S, know); if (x.broken) return null; steps.push(...x.steps);
    }
    return { steps, open, tries };
  }

  /* ---------- a finished board held against the signs ---------- */
  const toRows = a => a.map(s => [...s].reduce((p, x, i) => x === '#' ? p | 1 << i : p, 0)), toCols = (rows, C) => seq(C).map(c => rows.reduce((p, x, r) => p | (x >> c & 1) << r, 0)), text = (rows, C) => rows.map(p => seq(C).map(i => p >> i & 1 ? '#' : '.').join(''));
  const END = { r: ['left', 'right'], c: ['top', 'bottom'] }, NAME = { r: 'Row', c: 'Column' };
  /** Everything a board is held against, in the order of the run: [{ at, signs: [[sign, end] …] | tie | slanted line }]. */
  const order = d => seq(d.R).filter(r => d.rows[r].some(Boolean)).map(r => ({ at: 'r' + r, k: 'r', i: r })).concat(seq(d.C).filter(c => d.cols[c].some(Boolean)).map(c => ({ at: 'c' + c, k: 'c', i: c })), d.rt.flatMap((t, i) => t ? [{ at: 'rt' + i, k: 'r', i, t }] : []), d.ct.flatMap((t, i) => t ? [{ at: 'ct' + i, k: 'c', i, t }] : []), (d.dg || []).flatMap((n, i) => n === null ? [] : [{ at: 'd' + i, i, n }]));
  /** What is wrong with a line, in words; null if it is all right. */
  function fault(d, rows, o) {
    const cols = toCols(rows, d.C); if (o.n !== undefined) { const n = slant(d, rows, o.i); return n === o.n ? null : `The slanted line: ${are(n)} lit, the sign says ${num(o.n)}.`; }
    const X = o.k === 'r' ? rows : cols, n = o.k === 'r' ? d.C : d.R, p = X[o.i], me = `${NAME[o.k]} ${o.i + 1}`, one = (l, i) => l >> i & 1;
    if (o.t) {
      const q = X[o.i + 1], both = `${NAME[o.k]}s ${o.i + 1} and ${o.i + 2}`, other = `${NAME[o.k].toLowerCase()} ${o.i + 2}`, meLow = me.toLowerCase(); if (tied(o.t, p, q, n)) return null; const at = seq(n).find(i => o.t === '=' ? one(p, i) !== one(q, i) : o.t === '!' ? one(p, i) === one(q, i) : o.t === 'i' ? one(p, i) && !one(q, i) : one(q, i) && !one(p, i));
      switch (o.t) {
        case '=': return `${both} aren’t alike: look at lamp ${at + 1}.`; case '!': return `${both}: lamp ${at + 1} is ${one(p, at) ? 'lit' : 'dark'} in both.`; case 'i': return `Lamp ${at + 1} is lit in ${meLow}, but not in ${other}.`; case 'j': return `Lamp ${at + 1} is lit in ${other}, but not in ${meLow}.`;
        default: { const a = o.t === '>' || o.t === '+', [x, y] = a ? [p, q] : [q, p], [u, w] = a ? [me, other] : [cap(other), meLow]; return `${u} needs ${o.t === '+' || o.t === '-' ? 'exactly one more than' : 'more than'} ${w}: ${num(pop(x))} against ${num(pop(y))}.`; }
      }
    }
    const e = (o.k === 'r' ? d.rows : d.cols)[o.i]; for (const end of [0, 1]) {
      const s = e[end]; if (!s || holds(s, end, p, n)) continue; const k = +s[1];
      switch (s[0]) {
        case 'n': return `${me}: ${are(pop(p))} lit, the sign says ${num(k)}.`; case 'e': return `${me}, from the ${END[o.k][end]}: ${p ? `the first lit lamp is number ${end ? n - high(p) : low(p) + 1}, not ${k}` : 'no lamp is lit'}.`; case 'b': return p ? `${me}: there is a gap between the lit ones.` : `${me}: none is lit, and a block needs one.`;
        case 'a': { const i = low(p & p >> 1); return `${me}: lamps ${i + 1} and ${i + 2} are lit side by side.`; } case 'm': return `${me} isn’t the same from both ends.`; default: return `${me}: the longest dark row is ${num(darkRun(p, n))}, the sign says ${num(k)}.`;
      }
    }
    return null;
  }
  const are = n => n === 1 ? 'one is' : `${num(n)} are`, lit = a => toRows(a);
  /** The first line that a board breaks, or null. */
  const broken = (d, a) => { const rows = lit(a); return order(d).find(o => fault(d, rows, o)) || null; }, full = (d, a) => Array.isArray(a) && a.length === d.R && a.every(s => s.length === d.C);
  const judge = (it, a) => { const d = D(it); return { right: full(d, a) && (d.on || []).every(([r, c, v]) => (a[r][c] === '#') === !!v) && !broken(d, a) }; };

  /* ---------- drawing: signs ---------- */
  const dot = (x, y, r, on) => `<circle class="constraint-dot${on ? ' constraint-on' : ''}" cx="${x}" cy="${y}" r="${r}"/>`;
  /** A sign in a box of 30 × 30 around the middle. up: it belongs to a column; end: it stands at the far end. */
  function sign(s, up, end) {
    const k = s[1], g = x => `<g${up ? ' transform="rotate(90)"' : ''}>${x}</g>`, n = (x, y, big) => `<text class="constraint-n${big ? ' constraint-big' : ''}" x="${x}" y="${y}" text-anchor="middle">${k}</text>`;
    switch (s[0]) {
      case 'n': return n(0, 7, true);
      case 'e': { const [px, py] = up ? [0, end ? -2 : 2] : [end ? -3 : 3, 0], eye = `<path class="constraint-eye" d="M-10 0Q0-10.500 10 0 0 10.500-10 0Z"/><circle class="constraint-pupil" cx="${px}" cy="${py}" r="3"/>`; return up ? `<g transform="translate(-7 0) scale(.86)">${eye}</g>${n(10, 6)}` : `<g transform="translate(0 -7) scale(.9)">${eye}</g>${n(0, 15)}`; }
      case 'b': return g(`<rect class="constraint-pill" x="-13" y="-5.500" width="26" height="11" rx="5.500"/>${dot(-7.500, 0, 3, 1)}${dot(0, 0, 3, 1)}${dot(7.500, 0, 3, 1)}`);
      case 'a': return g(`${dot(-10.500, 0, 3.800, 1)}${dot(0, 0, 3.200)}${dot(10.500, 0, 3.800, 1)}`);
      case 'm': return g('<path class="constraint-half" d="M-12-6.500-3 0-12 6.500ZM12-6.500 3 0 12 6.500Z"/><path class="constraint-fold" d="M0-10V10"/>');
      default: return `<rect class="constraint-night" x="-12" y="-13" width="24" height="9" rx="4.500"/>${n(0, 14)}`;
    }
  }
  /** A tie, in a box of 20 × 20. It is drawn for two rows, the first above the second; for columns it is turned, the first on the left. */
  function tie(t, up) {
    const g = x => `<g${up ? ' transform="rotate(-90)"' : ''}>${x}</g>`;
    switch (t) {
      case '=': return '<path class="constraint-bar" d="M-6-3.200H6M-6 3.200H6"/>'; case '!': return g('<circle class="constraint-dot" r="7"/><path class="constraint-lit" d="M-7 0A7 7 0 0 1 7 0Z"/>');
      case '>': return g('<path class="constraint-wedge" d="M-8-6 0 6 8-6"/>'); case '<': return g('<path class="constraint-wedge" d="M-8 6 0-6 8 6"/>'); case 'i': return g(`${dot(0, -6, 3, 1)}<path class="constraint-arrow" d="M0-2V7M-4.500 3 0 7.500 4.500 3"/>`); case 'j': return g(`${dot(0, 6, 3, 1)}<path class="constraint-arrow" d="M0 2V-7M-4.500-3 0-7.500 4.500-3"/>`);
      default: { const first = t === '+', tip = up ? first ? 'M-13 0-7.500-5V5Z' : 'M13 0 7.500-5V5Z' : first ? 'M0-12-5-6.500H5Z' : 'M0 12-5 6.500H5Z'; return `<path class="constraint-half" d="${tip}"/><text class="constraint-plus" x="${up ? first ? 2 : -2 : 0}" y="${up ? 4.500 : first ? 7 : 3}" text-anchor="middle">+1</text>`; }
    }
  }

  /* ---------- drawing: the board ---------- */
  let lastBox = { w: 336, h: 288 };      // run() gets no box: it draws as big as the plate did
  function geo(d, box, close) {
    const W = Math.floor(Math.min(box.w, 560)), H = Math.max(box.h, 230), tight = close || W < 300, s = close ? 27 : tight ? 29 : 35, t = close ? 15 : tight ? 17 : 21, has = (l, i) => l.some(e => e[i]), dg = !!d.dg;
    const l = (d.rt.some(Boolean) ? t : 0) + (has(d.rows, 0) || dg ? s : 4), r = has(d.rows, 1) || dg ? s : 4, u = (d.ct.some(Boolean) ? t : 0) + (has(d.cols, 0) || dg ? s : 4), b = has(d.cols, 1) ? s : 4, q = Math.floor(Math.max(36, Math.min(62, (W - l - r) / d.C, (H - u - b - 2) / d.R)));
    const w = l + r + q * d.C, h = u + b + q * d.R; if (h > H && !close) return geo(d, box, true);      // many signs on a low screen: the signs move closer
    return { q, s, t, x0: l, y0: u, w, h, l, r, u, b, R: d.R, C: d.C };
  }
  const mid = (G, k, i) => (k === 'r' ? G.y0 : G.x0) + (i + 0.5) * G.q, put = (x, y, s, z) => `<g transform="translate(${f1(x)} ${f1(y)})${z ? ` scale(${z})` : ''}">${s}</g>`;
  /** A row or a column: its band and its signs. how: 'ok' it holds, 'bad' it doesn't, 'now' it is being looked at. */
  function line(d, G, k, i, how) {
    const e = (k === 'r' ? d.rows : d.cols)[i], n = k === 'r' ? d.C : d.R, m = mid(G, k, i), z = G.s < 32 ? 0.85 : 1, a = k === 'r' ? [G.x0 - G.s / 2, m] : [m, G.y0 - G.s / 2], b = k === 'r' ? [G.x0 + n * G.q + G.s / 2, m] : [m, G.y0 + n * G.q + G.s / 2], x = k === 'r' ? [G.x0, m - G.q / 2, n * G.q, G.q] : [m - G.q / 2, G.y0, G.q, n * G.q];
    const tag = s => { const w = s[0] === 'e' && k === 'c' ? 40 : 30, h = s[0] === 'e' && k === 'r' ? 38 : 30; return `<rect class="constraint-tag constraint-${how}" x="${-w / 2}" y="${s[0] === 'e' && k === 'r' ? -18 : -h / 2}" width="${w}" height="${h}" rx="8"/>`; };
    return (how ? `<rect class="constraint-band constraint-${how}" x="${f1(x[0] + 1)}" y="${f1(x[1] + 1)}" width="${f1(x[2] - 2)}" height="${f1(x[3] - 2)}" rx="${f1(G.q * 0.24)}"/>` : '') + e.map((s, j) => s ? put(...(j ? b : a), (how ? tag(s) : '') + sign(s, k === 'c', j), z) : '').join('');
  }
  /** Two lines that are tied: a bracket and the sign. */
  function bond(d, G, k, i, how) {
    const t = (k === 'r' ? d.rt : d.ct)[i], m = (k === 'r' ? G.y0 : G.x0) + (i + 1) * G.q, z = G.s < 32 ? 0.85 : 1, o = G.t / 2, a = G.q * 0.36, arm = k === 'r' ? `M${f1(o + 5)} ${f1(m - a)}H${f1(o)}V${f1(m - 11 * z)}M${f1(o)} ${f1(m + 11 * z)}V${f1(m + a)}H${f1(o + 5)}` : `M${f1(m - a)} ${f1(o + 5)}V${f1(o)}H${f1(m - 11 * z)}M${f1(m + 11 * z)} ${f1(o)}H${f1(m + a)}V${f1(o + 5)}`;
    const box = how && how !== 'now' ? (k === 'r' ? [G.x0, m - G.q, d.C * G.q, 2 * G.q] : [m - G.q, G.y0, 2 * G.q, d.R * G.q]) : null;
    return (box ? `<rect class="constraint-band constraint-${how}" x="${f1(box[0] + 1.5)}" y="${f1(box[1] + 1.5)}" width="${f1(box[2] - 3)}" height="${f1(box[3] - 3)}" rx="${f1(G.q * 0.28)}"/>` : '') + `<path class="constraint-arm${how ? ' constraint-' + how : ''}" d="${arm}"/>` + put(k === 'r' ? o : m, k === 'r' ? m : o, tie(t, k === 'c'), z);
  }
  function slope(d, G, i, how) {
    const n = Math.min(d.R, d.C), x = c => G.x0 + (c + 0.5) * G.q, y = r => G.y0 + (r + 0.5) * G.q, [cx, cy] = i ? [G.x0 + d.C * G.q + G.s / 2, G.y0 - G.s / 2] : [G.x0 - G.s / 2, G.y0 - G.s / 2], a = i ? [d.C - 1, 0] : [0, 0], b = i ? [d.C - n, n - 1] : [n - 1, n - 1], dir = i ? -1 : 1;
    return `<path class="constraint-slope${how ? ' constraint-' + how : ''}" d="M${f1(cx + dir * 11)} ${f1(cy + 11)}L${f1(x(a[0]) - dir * G.q * 0.3)} ${f1(y(0) - G.q * 0.3)}"/>` + (how ? `<path class="constraint-slope constraint-long constraint-${how}" d="M${f1(x(a[0]))} ${f1(y(a[1]))}L${f1(x(b[0]))} ${f1(y(b[1]))}"/>` : '') + put(cx, cy, `<text class="constraint-n constraint-big" x="0" y="7" text-anchor="middle">${d.dg[i]}</text>`, G.s < 32 ? 0.85 : 1);
  }
  const RAYS = seq(8).map(i => { const a = i * Math.PI / 4, x = Math.cos(a), y = Math.sin(a); return `M${f1(x * 13.5)} ${f1(y * 13.5)}L${f1(x * 17)} ${f1(y * 17)}`; }).join('');
  /** A lamp: '#' lit, 'o' marked dark, '.' open. */
  const lamp = (G, r, c, v, pin) => put(G.x0 + (c + 0.5) * G.q, G.y0 + (r + 0.5) * G.q, (v === '#' ? `<circle class="constraint-halo" r="17.500"/><path class="constraint-rays" d="${RAYS}"/>` : '') + `<circle class="constraint-bulb constraint-${v === '#' ? 'lit' : v === 'o' ? 'dark' : 'open'}" r="${v === '#' ? 11 : 10.5}"/>` + (v === 'o' ? '<path class="constraint-off" d="M-4.500 0H4.500"/>' : v === '#' ? '<path class="constraint-shine" d="M-5.500-3Q-4-6.500-.5-7"/>' : '') + (pin ? '<path class="constraint-pin" d="M-14.500-9V-14.500H-9M14.500 9V14.500H9"/>' : ''), Math.round(G.q / 40 * 100) / 100);
  const given = (d, r, c) => (d.on || []).find(x => x[0] === r && x[1] === c), WORD = { '#': 'lit', o: 'marked dark', '.': 'open' };
  function plate(it, w, box) {
    lastBox = box; const d = D(it), G = geo(d, box);
    return `<div class="constraint"><svg class="constraint-board" viewBox="0 0 ${f1(G.w)} ${f1(G.h)}" width="${f1(G.w)}" height="${f1(G.h)}">` + seq(d.R * d.C).map(i => `<rect class="constraint-tile" x="${f1(G.x0 + (i % d.C) * G.q + 2)}" y="${f1(G.y0 + Math.floor(i / d.C) * G.q + 2)}" width="${f1(G.q - 4)}" height="${f1(G.q - 4)}" rx="${f1(G.q * 0.2)}"/>`).join('') + seq(d.R).map(r => `<g data-at="r${r}">${line(d, G, 'r', r)}</g>`).join('') + seq(d.C).map(c => `<g data-at="c${c}">${line(d, G, 'c', c)}</g>`).join('') + d.rt.map((t, i) => t ? `<g data-at="rt${i}">${bond(d, G, 'r', i)}</g>` : '').join('') + d.ct.map((t, i) => t ? `<g data-at="ct${i}">${bond(d, G, 'c', i)}</g>` : '').join('') + (d.dg ? d.dg.map((n, i) => n === null ? '' : `<g data-at="d${i}">${slope(d, G, i)}</g>`).join('') : '')
      + w.on.map((s, r) => [...s].map((v, c) => { const g = given(d, r, c); return `<g data-at="l${r}${c}"${g ? '' : ` data-do="l${r}${c}" aria-label="Row ${r + 1}, lamp ${c + 1}: ${WORD[v]}"`}><rect class="constraint-hit" x="${f1(G.x0 + c * G.q)}" y="${f1(G.y0 + r * G.q)}" width="${G.q}" height="${G.q}"/><g data-at="b${r}${c}">${lamp(G, r, c, v, g)}</g></g>`; }).join('')).join('') + '</svg></div>';
  }

  /* ---------- the tools: what the signs of this board mean ---------- */
  const MEANS = {
    n: ['n3', 'exactly so many are lit'], e: ['e2', 'from here, lamp 2 is the first lit one'], b: ['b', 'at least one is lit, all together'], a: ['a', 'no two lit ones side by side'], m: ['m', 'the same from both ends'], d: ['d2', 'the longest row of dark ones'],
    '=': ['=', 'the same lamps are lit in both'], '!': ['!', 'lit in one line, dark in the other'], '>': ['>', 'more are lit on the wide side'], i: ['i', 'what is lit here is also lit there'], '+': ['+', 'one more where the arrow points'], g: ['g', 'so many are lit on the slanted line']
  };
  /** The kinds of signs on this board, in a fixed order. */
  const kinds = d => { const s = new Set(d.rows.concat(d.cols).flat().filter(Boolean).map(x => x[0])); for (const t of d.rt.concat(d.ct)) if (t) s.add({ '<': '>', j: 'i', '-': '+' }[t] || t); if (d.dg) s.add('g'); return Object.keys(MEANS).filter(k => s.has(k)); };
  const icon = (k, across) => `<svg viewBox="-15 -15 30 30" width="26" height="26" aria-hidden="true">${k === 'g' ? '<text class="constraint-n constraint-big" x="-4" y="3" text-anchor="middle">2</text><path class="constraint-slope" d="M3 4 12 13"/>' : k === 'n' ? '<text class="constraint-n constraint-big" x="0" y="7" text-anchor="middle">3</text>' : 'ebamd'.includes(k) ? sign(MEANS[k][0], k === 'e', 0) : tie(MEANS[k][0], across)}</svg>`;
  /** In the guided board: what a tap does, before the first one is asked for. */
  const TAPS = [['#', '1 tap', 'lit'], ['o', '2', 'surely dark'], ['.', '3', 'empty']], taps = () => `<p class="constraint-mean constraint-taps">${TAPS.map(([v, n, say]) => `<span><b>${n}</b><svg viewBox="0 0 34 34" width="22" height="22" aria-hidden="true">${lamp({ x0: 0, y0: 0, q: 34 }, 0, 0, v, null)}</svg>${say}</span>`).join('')}</p>`;
  const tools = it => `<div class="constraint-tools">${D(it).taps ? taps() : ''}${kinds(D(it)).map(k => `<p class="constraint-mean">${icon(k, !D(it).rt.some(t => t && ({ '<': '>', j: 'i', '-': '+' }[t] || t) === k))}<span>${MEANS[k][1]}</span></p>`).join('')}</div>`;

  /* ---------- playing ---------- */
  const start = it => { const d = D(it); return { on: seq(d.R).map(r => seq(d.C).map(c => { const g = given(d, r, c); return g ? g[2] ? '#' : 'o' : '.'; }).join('')) }; };
  function tap(it, w, x) { const m = /^l(\d)(\d)$/.exec(x), d = D(it); if (!m) return w; const r = +m[1], c = +m[2]; if (r >= d.R || c >= d.C || given(d, r, c)) return w; const v = { '.': '#', '#': 'o', o: '.' }[w.on[r][c]]; return { on: w.on.map((s, i) => i === r ? s.slice(0, c) + v + s.slice(c + 1) : s) }; }
  const value = (it, w) => w.on.map(s => s.replace(/o/g, '.')), fill = (it, a) => ({ on: start(it).on.map((s, r) => [...s].map((v, c) => v !== '.' ? v : a[r][c] === '#' ? '#' : '.').join('')) });
  const main = (it, w) => { const n = w.on.join('').split('#').length - 1 - (D(it).on || []).filter(x => x[2]).length; return { label: 'Check', ready: n > 0, final: true, why: 'Tap the lamps that are lit.' }; };

  /* ---------- the run ---------- */
  const show = (d, G, o, how) => o.n !== undefined ? slope(d, G, o.i, how) : o.t ? bond(d, G, o.k, o.i, how) : line(d, G, o.k, o.i, how);
  function run(it, a, w) {
    const d = D(it), G = geo(d, lastBox), rows = lit(a), steps = []; for (const o of order(d)) { const f = fault(d, rows, o); steps.push({ at: o.at, show: show(d, G, o, f ? 'bad' : 'ok'), ok: !f }); if (f) return { end: 'breaks', say: f, steps, work: w || fill(it, a) }; }
    return { end: 'right', say: d.name ? `Every sign holds. ${d.name}` : 'Every sign holds.', steps, work: w || fill(it, a) };
  }
  /** The way to the solution, slowly: each line that says something, and the lamps that it settles. */
  function tell(it) {
    const d = D(it), G = geo(d, lastBox), x = way(d) || { steps: [] }, w0 = start(it), at = (r, c, v) => ({ at: `b${r}${c}`, show: lamp(G, r, c, v, given(d, r, c)), ok: true }), steps = seq(d.R).flatMap(r => seq(d.C).map(c => Object.assign(at(r, c, w0.on[r][c]), { t: 0 }))), find = l => order(d).find(o => o.at === l);
    x.steps.forEach((s, i) => { const o = s.line && find(s.line), t = i + 1; if (o) steps.push({ at: o.at, show: show(d, G, o, 'now'), ok: true, t }); for (const [r, c, v] of s.lamps) steps.push(Object.assign(at(r, c, v ? '#' : 'o'), { t })); if (o) steps.push({ at: o.at, show: show(d, G, o), ok: true, t: t + 1 }); });
    return { say: d.why, steps, work: { on: it.answer.map((s, r) => [...s].map((v, c) => v === '#' ? '#' : 'o').join('')) } };
  }

  /* ---------- the rest ---------- */
  const SAY = { n: (s, k) => `exactly ${num(+s[1])} lit`, e: (s, k, end) => `seen from the ${END[k][end]}, the first lit lamp is number ${s[1]}`, b: () => 'the lit ones stand together, at least one', a: () => 'no two lit ones side by side', m: () => 'the same from both ends', d: s => `the longest row of dark ones is ${num(+s[1])}` };
  const BOTH = { '=': (a, b) => `${a} and ${b} are lit alike`, '!': (a, b) => `${a} is lit where ${b} is dark, and dark where it is lit`, '>': (a, b) => `${a} has more lit than ${b}`, '<': (a, b) => `${b} has more lit than ${a}`, i: (a, b) => `what is lit in ${a} is lit in ${b}`, j: (a, b) => `what is lit in ${b} is lit in ${a}`, '+': (a, b) => `${a} has exactly one more lit than ${b}`, '-': (a, b) => `${b} has exactly one more lit than ${a}` };
  function words(it, w) {
    const d = D(it), l = [`A board of ${num(d.R)} rows with ${num(d.C)} lamps each.`], part = (k, X) => X.forEach((e, i) => { const s = e.map((x, j) => x && SAY[x[0]](x, k, j)).filter(Boolean); if (s.length) l.push(`${NAME[k]} ${i + 1}: ${s.join('; ')}.`); }); part('r', d.rows); part('c', d.cols);
    const ties = (k, X) => X.forEach((t, i) => { if (t) l.push(cap(BOTH[t](`${NAME[k].toLowerCase()} ${i + 1}`, `${NAME[k].toLowerCase()} ${i + 2}`)) + '.'); }); ties('r', d.rt); ties('c', d.ct); if (d.dg) d.dg.forEach((n, i) => { if (n !== null) l.push(`On the slanted line from the top ${i ? 'right' : 'left'} exactly ${num(n)} lit.`); });
    w.on.forEach((s, r) => l.push(`Lamps in row ${r + 1}: ${[...s].map(v => WORD[v]).join(', ')}.`)); if ((d.on || []).length) l.push(`Given: ${d.on.map(([r, c]) => `row ${r + 1} lamp ${c + 1}`).join(', ')}.`); return l.join(' ');
  }
  const thumb = (it, b) => { const d = D(it), q = 62 / d.R, x0 = 80 - d.C * q / 2; return `<svg viewBox="0 0 160 72" width="${b.w}" height="${b.h}">${it.answer.map((s, r) => [...s].map((v, c) => `<circle class="constraint-bulb constraint-${v === '#' ? 'lit' : 'dark'}" cx="${f1(x0 + (c + 0.5) * q)}" cy="${f1(5 + (r + 0.5) * q)}" r="${f1(q * 0.36)}"/>`).join('')).join('')}</svg>`; };

  TR.place({
    id: 'constraint', name: 'Constraint grids', version: 1,
    how: 'Every lamp is lit or dark, and every sign holds. A sign at the end of a line speaks about that line; a sign between two lines speaks about both. What each sign means stands below the board. Tap a lamp to light it, tap it again to mark it dark, once more to clear it. Only the lit ones count. There is exactly one board that fits.',
    levels: ['A line at a time', 'What an eye can see', 'Two lines together', 'The whole board', 'What if it were lit?', 'Few signs, all needed'],
    ideas: [], script: {},
    controls: () => ({ ask: 'Which lamps are lit? The numbers say how many in each line.', level: 1, answer: ['####', '#..#', '####'].map(s => s), data: { R: 3, C: 4, rows: [['n4', null], ['n2', null], ['n4', null]], cols: [['n3', null], ['n2', null], ['n2', null], ['n3', null]], taps: true, rt: [null, null], ct: [null, null, null], on: [[0, 0, 1], [0, 1, 1], [0, 2, 1], [0, 3, 1], [2, 0, 1], [2, 1, 1], [2, 2, 1], [2, 3, 1]], name: 'A window.', why: 'Rows 1 and 3 are full. Columns 1 and 4 want three each, so row 2 is lit at both ends.' },
      guide: [{ say: 'The 3 above wants three lit lamps in this column. Light the open one.', at: 'l10' }, { say: 'The last column wants three as well.', at: 'l13' }, { say: 'Row 2 has its two now, so the rest of it stays dark. Every sign holds.', at: 'main' }] }),
    start, plate, tools, toolsHeight: (it, v) => { const n = kinds(D(it)).length + (D(it).taps ? 1 : 0), fs = globalThis.TR.ui ? TR.ui.fs : 1; return Math.max(44, Math.round(n * Math.max(27, 20 * Math.min(fs, 1.25)) + 8)); }, tap, main, value, fill, judge, same: (it, a, b) => TR.same(a, b) || !!a && !!b && !judge(it, a).right && !judge(it, b).right && (broken(D(it), a) || {}).at === (broken(D(it), b) || {}).at,
    keys(it, w, at) { const m = /^l(\d)(\d)$/.exec(at || ''), d = D(it), free = (r, c, dr, dc) => { for (let i = 0; i < 6; i++) { r = (r + dr + d.R) % d.R; c = (c + dc + d.C) % d.C; if (!given(d, r, c)) return `>l${r}${c}`; } return null; }; if (!m) { const r = seq(d.R).find(i => seq(d.C).some(j => !given(d, i, j))), c = seq(d.C).find(j => !given(d, r, j)), to = `>l${r}${c}`; return { ArrowRight: to, ArrowDown: to, ArrowLeft: to, ArrowUp: to }; } const r = +m[1], c = +m[2]; return { ArrowRight: free(r, c, 0, 1), ArrowLeft: free(r, c, 0, -1), ArrowDown: free(r, c, 1, 0), ArrowUp: free(r, c, -1, 0) }; },
    run, tell, why: it => D(it).why, words, refuted: (it, a) => { if (!full(D(it), a)) return null; const o = broken(D(it), a); return o && { at: o.at }; }, thumb,
    looks(it) { const w = fill(it, it.answer), n = seq(D(it).R); return [{ on: w.on.map((s, r) => r % 2 ? s.replace(/\./g, 'o') : start(it).on[r]) }, { on: w.on.map(s => s.replace(/\./g, 'o')) }, { on: n.map(r => start(it).on[r].replace(/\./g, '#')) }]; },
    /* for the ideas, the helps and the test */
    M: { lines, solve, way, follow, start0, fix, copy, holds, tied, pop, low, high, rev, toRows, toCols, text, order, fault, broken, kinds, num, cap, list, seq, slant, darkRun, given }
  });
})();
