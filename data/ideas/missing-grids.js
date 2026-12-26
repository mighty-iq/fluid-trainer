/* Ideas for Missing piece, with pictures. `say` is what there is to find. P.build (js/places/missing-grids.js) covers the cells and throws a puzzle away if another reading fits everything and says something else.
   Every height of an idea has one thing more to do; what that is stands beside its draw. The rules that are no mirrors, patches, rings or ways (L) stand here, each with what breaks it. */
(function () {
  'use strict';
  const TR = globalThis.TR, P = TR.places['missing.grids'], { K, L, range, cap, num, SAME, WORD, on } = P, SWAP = '.obg', U = 20;
  const many = (n, f) => { const l = new Array(n); for (let i = 0; i < n; i++) l[i] = f(i); return l; }, text = (l, w) => many(l.length / w, y => l.slice(y * w, y * w + w).join('')).join('/'), draw = (w, h, f) => many(w * h, i => f(i % w, Math.floor(i / w))), count = (l, c) => l.filter(x => x === c).length;
  /** A picture that follows a rule of the first family: one value for every class. pick(cells of the class, values it may have) */
  const paint = (R, w, h, pick) => { const N = P.net(R, w, h), root = N.mem.map((m, c) => pick(m, P.mayBe(N, c), c)); return range(w * h).map(i => P.from(N, i, root[N.cls[i]])); };
  const dense = (l, lo, hi) => { const n = l.filter(c => c !== '.').length / l.length; return n >= lo && n <= hi; }, rowsOf = (l, w) => text(l, w).split('/'), fits = (R, l, w, h) => { const x = P.quickRead(R, { w, h, t: l, holes: [], inks: 'bog' }); return !!x; };
  /** No picture that a glance explains: none of these may hold everywhere. */
  const plain = (l, w, h, ...but) => { const all = [['lr', w - 1, SAME], ['tb', h - 1, SAME], ['half', SAME], ['per', w, 1], ['per', 1, h], ['per', 2, 2], ['per', w, 2], ['per', 2, h]].concat(w === h ? [['turn', SAME], ['down', SAME], ['up', SAME]] : []); return !all.some(R => !but.some(b => TR.same(b, R) || b[0] === 'per' && R[0] === 'per' && R[1] % b[1] === 0 && R[2] % b[2] === 0) && fits(R, l, w, h)); };      // but: these may
  /** Values for a picture: weights for empty, blue, orange, green. */
  const dice = (r, wt) => { const all = TR.sum(wt); return may => { for (let i = 0; i < 20; i++) { let x = r() * all, k = 0; while (x >= wt[k]) x -= wt[k++]; if (may.includes('.bog'[k])) return '.bog'[k]; } return may[0]; }; };
  const thin = P.thin, bent = P.bent, mid = i => (i + 0.5) * U;

  /* ================================================================== rules of the second family ================================================================== */
  const DIR = { '0,1': 'below', '1,0': 'right of', '-1,0': 'left of', '0,-1': 'above', '1,1': 'down right of', '-1,1': 'down left of', '1,-1': 'up right of', '-1,-1': 'up left of' };
  const TO = { '0,1': 'down', '1,0': 'to the right', '-1,0': 'to the left', '0,-1': 'up' };
  /* ['shadow', a, b, dx, dy, long]: beside every a stands a b, in this direction, and nowhere else; long: from every a the b go on to the edge */
  L.shadow = {
    faults([, a, b, dx, dy, long], v, w, h) {
      const o = [], at = (x, y) => x < 0 || y < 0 || x >= w || y >= h ? null : y * w + x;
      for (let i = 0; i < v.length; i++) { const c = v[i], x = i % w, y = Math.floor(i / w); if (c !== a && c !== b) continue; const n = at(x + dx, y + dy), p = at(x - dx, y - dy); if ((c === a || long) && n !== null && v[n] !== '?' && v[n] !== b) o.push({ i: n, want: b, from: [i] }); if (c === b && (p === null || v[p] !== '?' && v[p] !== a && !(long && v[p] === b))) o.push({ i, want: '.', from: p === null ? [] : [p] }); }
      return o;
    },
    w: R => (R[3] && R[4] ? 2.6 : 2) + (R[5] ? 0.2 : 0), say: ([, a, b, dx, dy, long]) => long ? `${WORD[b]} runs ${TO[dx + ',' + dy] || 'slanting'} from every ${WORD[a]} one` : `${WORD[b]} stands ${DIR[dx + ',' + dy]} every ${WORD[a]} one`,
    wave: ([, , , dx, dy], w, h) => (x, y) => dy > 0 ? y : dy < 0 ? h - 1 - y : dx > 0 ? x : w - 1 - x, sure: ([, a, b, dx, dy], v, w, h) => { let n = 0; for (let i = 0; i < v.length; i++) { const x = i % w + dx, y = Math.floor(i / w) + dy; if (v[i] === a && x >= 0 && y >= 0 && x < w && y < h && v[y * w + x] === b) n++; } return 2 * n; },
    near: ([, a, b, , , long]) => Object.keys(DIR).map(k => k.split(',').map(Number)).flatMap(([dx, dy]) => [['shadow', a, b, dx, dy, long]].concat(dx && dy ? [] : [['shadow', a, b, dx, dy, !long]])),
    line: ([, a, , dx, dy, long], w, h, v) => { let d = ''; v.forEach((c, i) => { if (c !== a) return; let x = i % w, y = Math.floor(i / w); const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= w || Y >= h) return; x += 0; let m = 1; if (long) while (x + dx * (m + 1) >= 0 && x + dx * (m + 1) < w && y + dy * (m + 1) >= 0 && y + dy * (m + 1) < h) m++; d += `M${mid(x)} ${mid(y)}L${mid(x + dx * m)} ${mid(y + dy * m)}`; }); return bent(d); }
  };
  /* ['layers', how]: blue columns and orange rows lie over each other. how: 'mix' green where they cross · 'weave' over and under in turn */
  const bits = { mix: { b: [1, 0], o: [0, 1], g: [1, 1], '.': [0, 0] }, weave: { '.': [0, 0] } };
  L.layers = {
    faults([, how], v, w, h) {
      const o = [], B = bits[how], put = (c, k, to) => { const q = B[c]; for (const x in B) if (k ? B[x][1] === to && B[x][0] === q[0] : B[x][0] === to && B[x][1] === q[1]) return x; return '.'; };
      if (how === 'weave') return weave(v, w, h);
      for (let k = 0; k < 2; k++) for (let n = 0; n < (k ? h : w); n++) { const l = range(k ? w : h).map(m => k ? n * w + m : m * w + n).filter(i => v[i] !== '?'); let first = null; for (const i of l) { const q = B[v[i]]; if (!q) { o.push({ i, want: '.', from: [] }); continue; } if (first === null) first = i; else if (B[v[first]][k] !== q[k]) o.push({ i, want: put(v[i], k, B[v[first]][k]), from: [first] }); } }
      return o;
    },
    w: () => 3, say: ([, how]) => how === 'mix' ? 'blue columns, orange rows, green where they cross' : 'blue columns and orange rows, over and under', wave: () => (x, y) => x + y, near: (R, w, h) => [['per', w, 1], ['per', 1, h], ['layers', 'mix']],
    film: (R, w, h, v) => { const B = v.map((c, i) => i), { cols: col, rows: row } = threads(R[1], v, w, h); return [B.filter(i => col.includes(i % w)), B.filter(i => row.includes(Math.floor(i / w))), B.filter(i => col.includes(i % w) && row.includes(Math.floor(i / w)))]; },
    line: (R, w, h, v) => { const c = threads(R[1], v, w, h); return `<path class="missing-grids-col" d="${c.cols.map(x => `M${mid(x)} -5V${h * U + 5}`).join('')}"/><path class="missing-grids-row" d="${c.rows.map(y => `M-5 ${mid(y)}H${w * U + 5}`).join('')}"/>`; }
  };
  /** Which columns and rows have a thread, as far as one can see. */
  function threads(how, v, w, h) { const col = x => range(h).map(y => v[y * w + x]), row = y => range(w).map(x => v[y * w + x]); return how === 'weave' ? { cols: range(w).filter(x => !col(x).includes('.')), rows: range(h).filter(y => !row(y).includes('.')) } : { cols: range(w).filter(x => col(x).some(c => c === 'b' || c === 'g')), rows: range(h).filter(y => row(y).some(c => c === 'o' || c === 'g')) }; }
  /** Over and under: the n-th column and the m-th row that have threads cross; blue lies on top when n + m is even (or odd). A column without holes has a thread. */
  function weave(v, w, h) {
    const { cols: col, rows: row } = threads('weave', v, w, h), o = []; let turn = null, by = -1;
    for (let i = 0; i < v.length; i++) { const x = col.indexOf(i % w), y = row.indexOf(Math.floor(i / w)), c = v[i]; if (c === '?') continue; if (x < 0 && y < 0) { if (c !== '.') o.push({ i, want: '.', from: [] }); continue; } if (x >= 0 && y < 0) { if (c !== 'b') o.push({ i, want: 'b', from: [] }); continue; } if (x < 0) { if (c !== 'o') o.push({ i, want: 'o', from: [] }); continue; } const up = (x + y) % 2 === 0 ? c === 'b' : c === 'o'; if (turn === null) { turn = up; by = i; } else if (turn !== up) o.push({ i, want: c === 'b' ? 'o' : 'b', from: [by] }); }
    return o;
  }
  /* ['films', A, B]: two see-through pictures on top of each other, blue and orange; green is where both are. The blue one follows reading A, the orange one reading B (both of the first family) */
  L.films = {
    faults([, A, B], v, w, h) {
      const o = []; [A, B].forEach((R, f) => { const N = P.net(R, w, h), first = []; for (let i = 0; i < v.length; i++) { if (v[i] === '?') continue; const bit = v[i] === 'g' || v[i] === (f ? 'o' : 'b'), k = N.cls[i]; if (first[k] === undefined) { first[k] = [i, bit]; continue; } if (first[k][1] !== bit) o.push({ i, want: film(v[i], f, first[k][1]), from: [first[k][0]] }); } }); return o;
    },
    w: () => 3, say: () => 'two pictures on top of each other, each with its own rule', wave: () => (x, y) => y, sure: () => 9,
    film: (R, w, h, v) => 'bo'.split('').flatMap((c, f) => { const N = P.net(R[f + 1], w, h), l = N.mem.filter(m => m.some(i => v[i] === c || v[i] === 'g')), k = Math.max(1, Math.ceil(l.length / 3)); return many(Math.ceil(l.length / k), i => l.slice(i * k, i * k + k).flat()); }),
    line: ([, A, B], w, h) => `<g class="missing-grids-b">${K[A[0]].line(A, w, h)}</g><g class="missing-grids-o">${K[B[0]].line(B, w, h)}</g>`
  };
  /** A cell with one film changed: f 0 the blue one, 1 the orange one. */
  const film = (c, f, bit) => { const b = f ? c === 'b' || c === 'g' : bit, o = f ? bit : c === 'o' || c === 'g'; return b ? o ? 'g' : 'b' : o ? 'o' : '.'; };
  /* ['stamps', p, q, n, turned]: the picture is made of stamps of p by q cells, of n kinds; turned: one stamp, pressed in all four directions */
  const block = (v, w, p, q, bx, by) => many(p * q, i => (by * q + Math.floor(i / p)) * w + bx * p + i % p), quarter = (s, n) => many(n * n, i => s[(n - 1 - i % n) * n + Math.floor(i / n)]).join('');
  const turns = s => { const n = Math.sqrt(s.length), l = [s]; for (let k = 0; k < 3; k++) l.push(quarter([...l[k]], n)); return l; }, name = (s, turned) => turned ? turns(s).sort()[0] : s;
  L.stamps = {
    faults([, p, q, n, turned], v, w, h) {
      if (w % p || h % q) return [{ i: 0, want: null, from: [] }]; const seen = [], o = [], all = []; for (let by = 0; by < h / q; by++) for (let bx = 0; bx < w / p; bx++) { const c = block(v, w, p, q, bx, by), s = c.map(i => v[i]).join(''); all.push({ c, s: s.includes('?') ? null : name(s, turned) }); }
      for (const b of all) if (b.s !== null) { const k = seen.find(x => x.s === b.s); if (k) k.n++; else seen.push({ s: b.s, n: 1 }); } if (seen.length <= n) return o;
      const good = seen.slice().sort((a, b) => b.n - a.n).slice(0, n).map(x => x.s); for (const b of all) if (b.s !== null && !good.includes(b.s)) for (const i of b.c) o.push({ i, want: null, from: b.c.filter(j => j !== i) }); return o;
    },
    sure: ([, p, q, n, turned], v, w, h) => { const l = []; for (let by = 0; by < h / q; by++) for (let bx = 0; bx < w / p; bx++) { const s = block(v, w, p, q, bx, by).map(i => v[i]).join(''); if (!s.includes('?')) l.push(name(s, turned)); } return (l.length - new Set(l).size) * 3; },
    w: R => R[4] ? 3 : 2.6, say: ([, p, q, n, turned]) => turned ? 'one stamp, pressed in all directions' : `${num(n)} stamps of ${p} by ${q}, again and again`, wave: ([, p, q], w) => (x, y) => Math.floor(y / q) * (w / p) + Math.floor(x / p), line: ([, p, q], w, h) => thin(P.borders((x, y) => Math.floor(x / p) + '.' + Math.floor(y / q), w, h))
  };
  /** Stamps of other sizes, for pictures made of stamps: none of them may fit as well. */
  const SIZES = [[3, 2, 3], [2, 3, 3], [3, 3, 2], [1, 2, 2], [2, 1, 2], [1, 3, 3], [3, 1, 3]].map(([p, q, n]) => ['stamps', p, q, n, false]);
  /* ['shut', k, light, how]: k rows of shutters, blue is shut, and under them the light: it falls where all of them are open. how: 'all' · 'last' only the lowest one counts · 'first' · 'any' one open shutter is enough · 'alike' all open or all shut · 'even' an even number of them shut */
  L.shut = {
    faults([, k, light, how], v, w, h) {
      const o = []; for (let i = 0; i < v.length; i++) { const y = Math.floor(i / w) % (k + 1); if (v[i] !== '?' && !(y < k ? 'b.' : light + '.').includes(v[i])) o.push({ i, want: '.', from: [] }); }
      for (let g = 0; g + k < h; g += k + 1) for (let x = 0; x < w; x++) { let l = range(k).map(n => (g + n) * w + x); if (how === 'last') l = l.slice(-1); if (how === 'first') l = l.slice(0, 1); const at = (g + k) * w + x, c = v[at]; if (c === '?') continue; const shut = l.filter(i => v[i] === 'b'), open = l.filter(i => v[i] === '.'); if (how === 'alike' || how === 'even') { if (shut.length + open.length < l.length && (how === 'even' || !shut.length || !open.length)) continue; const lit = how === 'even' ? shut.length % 2 === 0 : !shut.length || !open.length; if (lit !== (c === light)) o.push({ i: at, want: lit ? light : '.', from: l }); continue; } if (how === 'any' ? shut.length === l.length : shut.length) { if (c === light) o.push({ i: at, want: '.', from: how === 'any' ? shut : shut.slice(-1) }); } else if ((how === 'any' ? open.length : open.length === l.length) && c === '.') o.push({ i: at, want: light, from: open }); }
      return o;
    },
    w: R => R[3] === 'all' ? 3.4 : 2.6, say: ([, k, , how]) => how === 'all' ? `light falls where ${k > 2 ? 'all' : 'both'} shutters are open` : how === 'last' ? 'light falls where the lowest shutter is open' : how === 'first' ? 'light falls where the first shutter is open' : how === 'alike' ? 'light falls where the shutters are alike' : how === 'even' ? 'light falls where an even number is shut' : 'light falls where one shutter is open', wave: () => x => x, sure: () => 8,
    near: ([, k, light]) => ['last', 'first', 'any', 'alike'].concat(k > 2 ? ['even'] : []).map(q => ['shut', k, light, q]),
    sills: ([, k], h) => range(h).filter(y => y && y % (k + 1) === 0),      // between two windows: a thick line, so that one sees where the next one begins
    line: ([, k, light], w, h, v) => { let d = ''; for (let g = 0; g + k < h; g += k + 1) for (let x = 0; x < w; x++) if (range(k).every(n => v[(g + n) * w + x] === '.')) d += `M${mid(x)} ${g * U - 3}V${(g + k) * U + 5}`; return `<path class="missing-grids-beam" d="${d}"/>`; }
  };
  /* ['meet', how]: the top row and the left column are the two edges; a cell looks at what stands above it and what stands to the left of it, at the edges. how: 'same' alike → that colour, different → nothing · 'third' alike → that colour, different → the third colour · 'top', 'side': only one edge counts */
  const third = (a, b) => a === b ? a : [...'bog'].find(c => c !== a && c !== b);
  L.meet = {
    faults([, how], v, w, h) {
      const o = [], want = (a, b) => how === 'same' ? a === b ? a : '.' : how === 'third' ? a === '.' || b === '.' ? '.' : third(a, b) : how === 'top' ? a : b; if (v[0] !== '?' && v[0] !== '.') o.push({ i: 0, want: '.', from: [] });
      for (let i = 1; i < v.length; i++) { const x = i % w, y = Math.floor(i / w), a = v[x], b = v[y * w]; if (!x || !y) { if (v[i] === '.') o.push({ i, want: null, from: [] }); continue; } if (v[i] === '?' || a === '?' && how !== 'side' || b === '?' && how !== 'top') continue; const c = want(a, b); if (c !== v[i]) o.push({ i, want: c, from: how === 'top' ? [x] : how === 'side' ? [y * w] : [x, y * w] }); }
      return o;
    },
    w: R => R[1] === 'same' ? 3 : R[1] === 'third' ? 3.6 : 2, say: ([, how]) => how === 'same' ? 'colour stands where both edges are alike' : how === 'third' ? 'alike stays alike, two different ones give the third' : how === 'top' ? 'every column takes the colour on top' : 'every row takes the colour on its left', wave: () => (x, y) => !x || !y ? 0 : y, sure: () => 9, near: () => [['meet', 'top'], ['meet', 'side']],
    line: (R, w, h) => `<path class="missing-grids-axis" d="M${U} -4V${h * U + 4}M-4 ${U}H${w * U + 4}"/>`
  };
  /* ['census', rb, cb, ro, co]: as many blue cells in every row (rb), as many in every column (cb), the same for orange (ro, co); null: isn't counted */
  L.census = {
    faults([, rb, cb, ro, co], v, w, h) {
      const o = [], look = (l, c, want) => { const has = l.filter(i => v[i] === c), open = l.filter(i => v[i] === '?').length; if (has.length > want || has.length + open < want) o.push({ i: has.length > want ? has[has.length - 1] : l.find(i => v[i] !== '?' && v[i] !== c) ?? l[0], want: null, from: l }); };
      for (const [n, c] of [[rb, 'b'], [ro, 'o']]) if (n !== null) for (let y = 0; y < h; y++) look(range(w).map(x => y * w + x), c, n); for (const [n, c] of [[cb, 'b'], [co, 'o']]) if (n !== null) for (let x = 0; x < w; x++) look(range(h).map(y => y * w + x), c, n);
      if (ro === null && co === null) v.forEach((c, i) => { if (c !== '.' && c !== 'b' && c !== '?') o.push({ i, want: '.', from: [] }); }); return o;
    },
    w: () => 3, say: () => 'as many of each kind in every line', wave: () => (x, y) => y, sure: (R, v, w, h) => 2 * range(h).filter(y => !range(w).some(x => v[y * w + x] === '?')).length + 2, film: (R, w, h, v) => many(h, y => many(w, x => y * w + x)).concat(many(w, x => many(h, y => y * w + x))),
    line: ([, rb, cb, ro, co], w, h) => { const tag = (x, y, t, c) => `<g class="missing-grids-tag missing-grids-${c}"><circle cx="${x}" cy="${y}" r="5.200"/><text x="${x}" y="${y + 2.600}">${t}</text></g>`, R = [[rb, 'b'], [ro, 'o']].filter(q => q[0] !== null), C = [[cb, 'b'], [co, 'o']].filter(q => q[0] !== null); return R.map(([n, c], k) => many(h, y => tag(k ? w * U : 0, mid(y), n, c)).join('')).join('') + C.map(([n, c], k) => many(w, x => tag(mid(x), k ? h * U : 0, n, c)).join('')).join(''); }
  };
  /* ['loop']: the blue cells make one closed ring: every one touches exactly two others */
  const around = (i, w, h) => [i % w ? i - 1 : -1, i % w < w - 1 ? i + 1 : -1, i - w, i + w < w * h ? i + w : -1].filter(j => j >= 0);
  L.loop = {
    faults(R, v, w, h) { const o = []; v.forEach((c, i) => { if (c !== 'b') return; const l = around(i, w, h), n = l.filter(j => v[j] === 'b'), q = l.filter(j => v[j] === '?'); if (n.length > 2) o.push({ i, want: '.', from: n }); else if (n.length + q.length < 2) o.push({ i, want: '.', from: l }); }); return o; },
    /** What is wrong with a road that isn't one closed ring: where it ends or touches itself. */
    own(R, D, v) { const N = beside(D.w, D.h), n = i => N[i].filter(j => v[j] === 'b').length, l = range(v.length).filter(i => v[i] === 'b'), bad = l.find(i => n(i) < 2) ?? l.find(i => n(i) > 2); if (bad === undefined) return { i: l[0], from: [], say: 'That makes two roads, not one.' }; const k = n(bad); return { i: bad, from: N[bad].filter(j => v[j] === 'b'), say: k > 2 ? 'Here the road touches itself.' : k ? 'Here the road just ends.' : 'This one touches no other.' }; },
    w: () => 2.4, say: () => 'one closed ring', wave: () => (x, y) => y, sure: (R, v) => count(v, 'b'), film: (R, w, h, v) => { const l = round(v, w, h); return l ? many(Math.ceil(l.length / 3), k => l.slice(3 * k, 3 * k + 3)) : [range(w * h)]; },
    line: (R, w, h, v) => { const l = round(v, w, h); return l ? bent(P.through(l, w) + 'Z') : ''; }
  };
  /** The cells of the ring in the order of a walk, or null if it isn't one closed ring. */
  function round(v, w, h) { const N = beside(w, h); let all = 0, i = -1, from = -1; for (let k = 0; k < v.length; k++) if (v[k] === 'b') { all++; if (i < 0) i = k; } if (all < 8) return null; const l = [i]; for (;;) { let a = -1, b = -1, n = 0; for (const j of N[i]) if (v[j] === 'b') { if (n++) b = j; else a = j; } if (n !== 2) return null; const to = a === from ? b : a; if (to === l[0]) break; if (l.length === all) return null; from = i; l.push(i = to); } return l.length === all ? l : null; }

  /* ================================================================== the ideas ================================================================== */
  const COL = 'bog', other = (x, y, w, h) => (h - 1 - y) * w + w - 1 - x;
  /** Woven or a mere pile of strips? Only a circle in sight tells: A over B over C over A. Strips X (columns) and Y (rows), c: the covered cells. What lies on nothing is taken away again and again; with a circle something is left. */
  const circle = (l, w, X, Y, c) => { let on = X.flatMap(x => Y.filter(y => !c.includes(y * w + x)).map(y => l[y * w + x] === 'b' ? ['x' + x, 'y' + y] : ['y' + y, 'x' + x])); for (;;) { const rest = on.filter(([, b]) => on.some(e => e[0] === b)); if (rest.length === on.length) return on.length > 0; on = rest; } };
  /** Something that looks back: ears, eyes, arms, legs. The half from the middle outwards. */
  function creature(r, w, h, three) {
    const hw = Math.ceil(w / 2), m = [], odd = w % 2; let k = r.range(Math.max(1, hw - 1), hw); for (let y = 0; y < h; y++) { m.push(k); k = Math.max(1, Math.min(hw, k + r.pick([-1, 0, 0, 1]))); }
    const ears = r.chance(0.7), legs = r.chance(0.75), eye = r.range(1, Math.min(2, h - 3)), at = odd ? 1 : r.int(hw - 1), phase = r.int(2), mouth = three && h > 4 ? eye + 1 : -1, arms = r.chance(0.5) ? r.range(eye + 1, h - 2) : -1;
    const half = (d, y) => { if (y === 0 && ears) return d === m[0] - 1 || d === hw - 1 && r.chance(0.3) ? 'b' : '.'; if (y === h - 1 && legs) return d % 2 === phase && d < hw ? 'b' : '.'; if (y === eye && d === at) return 'o'; if (y === mouth && d === 0) return r.pick(['g', 'g', 'o']); if (y === arms && d === hw - 1) return three && r.chance(0.5) ? 'g' : 'b'; return d < m[y] ? 'b' : '.'; };
    const rows = many(h, y => many(hw, d => half(d, y))); return draw(w, h, (x, y) => rows[y][odd ? Math.abs(x - hw + 1) : x < hw ? hw - 1 - x : x - hw]);
  }

  P.ideas.push(
    /* 1: two cells of a small one, two colours · 2: three cells, on both sides, three colours */
    { id: 'mirror', lv: [1, 2], say: 'Left and right are alike, as in something that looks at you.',
      draw(r, level) {
        const w = level === 1 ? 6 : r.pick([5, 6]), h = level === 1 ? r.pick([4, 5]) : r.pick([5, 6]), l = creature(r, w, h, level > 1); if (!dense(l, 0.4, 0.8) || level > 1 && !l.includes('g')) return null;
        return P.build(r, { level, full: text(l, w), rule: ['lr', w - 1, SAME], n: level + 1, from: range(w * h).filter(i => 2 * (i % w) !== w - 1), ok: c => level < 2 || c.some(i => 2 * (i % w) < w - 1) && c.some(i => 2 * (i % w) > w - 1), why: 'Fold it down the middle: the left half lies on the right half, cell on cell.', win: r.pick(['The same on both sides. It looks at you.', 'Left and right are alike, like a face.']) });
      } },
    /* 1: a small patch · 2: a bigger one, three cells · 3: three colours, and the copy beside a covered cell is covered, too: look down instead of across */
    { id: 'wallpaper', lv: [1, 3], say: 'One patch comes again and again, across and down.',
      draw(r, level) {
        const [p, q] = level === 1 ? r.pick([[2, 2], [3, 2], [2, 2]]) : level === 2 ? r.pick([[3, 2], [2, 3]]) : [3, 3], w = 6, h = level === 1 ? 4 : level === 2 ? q === 3 ? 6 : r.pick([4, 5]) : 6, three = level > 2, d = dice(r, three ? [3, 3, 3, 3] : [3, 4, 3, 0]), R = ['per', p, q], l = paint(R, w, h, (m, may) => d(may));
        if (!dense(l, 0.4, 0.8) || !plain(l, w, h, R) || three && !['b', 'o', 'g'].every(c => l.includes(c)) || !three && !(l.includes('b') && l.includes('o'))) return null;
        if (p > 1 && q > 1 && (range(q).some(y => new Set(range(p).map(x => l[y * w + x])).size < 2) || range(p).some(x => new Set(range(q).map(y => l[y * w + x])).size < 2 && level < 3))) return null; const smaller = range(p).some(a => range(q).some(b => (a + 1 < p || b + 1 < q) && p % (a + 1) === 0 && q % (b + 1) === 0 && fits(['per', a + 1, b + 1], l, w, h))); if (smaller) return null;
        return P.build(r, { level, full: text(l, w), rule: R, n: level + 1, ok: c => level < 3 || c.some(i => c.includes(Math.floor(i / w) * w + (i % w + 3) % 6)), why: `A patch of ${p} by ${q} cells comes again and again, across and down.`, win: r.pick(['The same patch, again and again.', 'Like wallpaper: one patch, many times.']) });
      } },
    /* 2: one step a row, and the copy in the same row is covered, too · 3: the row is as long as its pattern: what falls out comes in on the other side · 4: two steps a row */
    { id: 'stripes', lv: [2, 4], say: 'Every row is the row above, moved on; what falls out comes in on the other side.',
      draw(r, level) {
        const p = level === 2 ? 3 : level === 3 ? 5 : r.pick([5, 6]), w = level === 2 ? 6 : p, h = level === 4 ? 5 : 4, s = (level === 4 ? 2 : 1) * r.pick([1, -1]), R = ['slide', s, p, SAME], d = dice(r, level === 4 ? [3, 3, 3, 2] : [2, 3, 3, 0]), row = many(p, () => d('.bog')), l = draw(w, h, (x, y) => row[((x - s * y) % p + p) % p]);
        if (!dense(l, 0.4, 0.8) || new Set(row).size < (level === 4 ? 4 : level === 2 ? 3 : 2) || range(p - 1).some(k => row.every((c, i) => c === row[(i + k + 1) % p])) || !plain(l, w, h, ['down', SAME], ['up', SAME])) return null;
        return P.build(r, { level, full: text(l, w), rule: R, n: level < 4 ? 3 : 4, ok: c => level > 2 || c.some(i => c.includes(Math.floor(i / w) * w + (i % w + 3) % 6)), notby: [['per', p, h]], doors: r.chance(0.6) ? [['per', w, 1]] : [], why: `Every row is the row above, moved ${num(Math.abs(s))} to the ${s > 0 ? 'right' : 'left'}. What falls out comes in on the other side.`, win: `Every row ${Math.abs(s) > 1 ? 'two steps' : 'one step'} on.` });
      } },
    /* 3: small · 4: a middle that is its own partner, three colours · 5: most of it is alike left and right as well */
    { id: 'card', lv: [3, 5], say: 'It looks the same upside down, like a playing card.',
      draw(r, level) {
        const [w, h] = level === 3 ? r.pick([[4, 4], [5, 4]]) : level === 4 ? [5, 5] : [6, r.pick([5, 6])], R = ['half', SAME], d = dice(r, level === 3 ? [4, 4, 3, 0] : [4, 3, 3, 2]);
        let l = paint(R, w, h, (m, may) => d(may)); if (level === 5) { const k = r.pick([2, 3]), odd = r.sample(range(w * Math.floor(h / 2)), k); l = draw(w, h, (x, y) => { const i = y * w + x; return i < w * h / 2 ? l[y * w + Math.min(x, w - 1 - x)] : null; }); for (const i of odd) l[i] = r.pick([...'.bog'].filter(c => c !== l[i])); l = l.map((c, i) => c === null ? l[w * h - 1 - i] : c); if (h % 2) for (let x = 0; x < w / 2; x++) l[(h >> 1) * w + w - 1 - x] = l[(h >> 1) * w + x]; }
        if (!dense(l, 0.4, 0.75) || !plain(l, w, h, R) || !fits(R, l, w, h) || !l.includes('b') || !l.includes('o') || level > 3 && !l.includes('g')) return null;
        return P.build(r, { level, full: text(l, w), rule: R, n: level < 5 ? 3 : 4, lazy: ['upside down'], doors: [['lr', w - 1, SAME]], ok: c => level < 5 || c.some(i => l[i] !== l[Math.floor(i / w) * w + w - 1 - i % w]), why: 'Turn it upside down and it looks the same, like a playing card.', win: 'Like a playing card: the same upside down.' });
      } },
    /* 4: 4 by 4 · 5: 5 by 5, three colours · 6: 6 by 6, four cells. Always with two opposite cells, so that half a turn doesn't tell */
    { id: 'turn', lv: [4, 6], say: 'A quarter turn changes nothing; left and right are not alike.',
      draw(r, level) {
        const w = level, R = ['turn', SAME], d = dice(r, level === 4 ? [3, 4, 4, 0] : [4, 3, 3, 3]), l = paint(R, w, w, (m, may) => d(may)); if (!dense(l, 0.4, 0.8) || !plain(l, w, w, R, ['half', SAME]) || !l.includes('b') || !l.includes('o') || level > 4 && !l.includes('g')) return null;
        return P.build(r, { level, full: text(l, w), rule: R, n: level < 6 ? 3 : 4, ok: c => c.some(i => c.includes(w * w - 1 - i)), notby: [['half', SAME]], doors: r.chance(0.7) ? [['lr', w - 1, SAME]] : [], why: 'Turn it a quarter and it looks the same: every cell comes four times, once on each side.', win: 'A quarter turn, and nothing has changed.' });
      } },
    /* 4: one beside every blue one · 5: it runs on to the edge · 6: it falls slanting, and one covered cell has to be found from its shadow */
    { id: 'shadow', lv: [4, 6], say: 'No pattern for the whole picture: every piece of one colour throws a shadow, and that is all.',
      draw(r, level) {
        const [a, b] = r.sample([...COL], 2), long = level === 5, [dx, dy] = level === 6 ? r.pick([[1, 1], [-1, 1]]) : r.pick([[0, 1], [0, 1], [1, 0], [-1, 0]]), w = level === 4 ? 5 : 6, h = level === 6 ? 6 : 5, R = ['shadow', a, b, dx, dy, long], n = long ? 4 : level === 4 ? 5 : 6;
        const l = many(w * h, () => '.'), at = (x, y) => x < 0 || y < 0 || x >= w || y >= h ? -1 : y * w + x; let k = 0;
        for (let go = 0; go < 80 && k < n; go++) { const i = r.int(w * h), x = i % w, y = Math.floor(i / w), cells = [i]; let u = x + dx, v = y + dy; do { const j = at(u, v); if (j < 0) break; cells.push(j); u += dx; v += dy; } while (long); if (long ? cells.length < 2 || cells.length > 5 || range(w * h).some(j => l[j] === a && (dx ? Math.floor(j / w) === y : j % w === x)) : cells.length < 2 && r.chance(0.7)) continue; const back = at(x - dx, y - dy); if (cells.some(j => l[j] !== '.') || back >= 0 && l[back] === a) continue; cells.forEach((j, m) => { l[j] = m ? b : a; }); k++; }
        if (k < n || L.shadow.faults(R, l, w, h).length || !plain(l, w, h)) return null;
        const root = i => { const j = at(i % w + dx, Math.floor(i / w) + dy); return l[i] === a && j >= 0; }, shows = (c, i) => !c.includes(i) && !c.includes(at(i % w + dx, Math.floor(i / w) + dy));
        return P.build(r, { level, full: text(l, w), rule: R, n: level === 4 ? 3 : 4, ok: c => (level < 6 || c.some(root)) && c.some(i => l[i] === b) && range(w * h).filter(i => root(i) && shows(c, i)).length > 1,
          doors: level === 6 ? [['shadow', a, b, 0, 1, false], ['shadow', a, b, dx, 0, false]] : level === 5 ? [['shadow', a, b, dx, dy, false]] : [], why: long ? `From every ${WORD[a]} one a stripe of ${WORD[b]} runs ${TO[dx + ',' + dy]} to the edge. There is nothing else.` : level === 6 ? `Every ${WORD[a]} one throws a ${WORD[b]} shadow: one down and one to the ${dx > 0 ? 'right' : 'left'}. There is nothing else.` : `${cap(dy ? 'right below' : dx > 0 ? 'on the right of' : 'on the left of')} every ${WORD[a]} one stands ${b === 'o' ? 'an' : 'a'} ${WORD[b]} one, and nowhere else.`, win: long ? 'The paint runs to the edge.' : 'Every one has its shadow.' });
      } },
    /* 3: green where they cross · 4: over and under in turn · 5: more threads, and two of the covered cells lie where they cross. 4 and 5: what is in sight can't be a pile of strips */
    { id: 'cloth', lv: [3, 5], say: 'Blue columns and orange rows, at uneven gaps; what counts is what happens where they cross.',
      draw(r, level) {
        const w = 6, h = level === 5 ? 6 : 5, how = level === 3 ? 'mix' : 'weave', X = r.sample(range(w), level === 5 ? 4 : 3).sort((a, b) => a - b), Y = r.sample(range(h), level === 3 ? 2 : 3).sort((a, b) => a - b), gaps = l => new Set(l.slice(1).map((x, i) => x - l[i])).size > 1; if (!gaps(X) || Y.length > 2 && !gaps(Y)) return null; const f = r.int(2);
        const l = draw(w, h, (x, y) => { const a = X.indexOf(x), b = Y.indexOf(y); return a < 0 ? b < 0 ? '.' : 'o' : b < 0 ? 'b' : how === 'mix' ? 'g' : (a + b + f) % 2 ? 'b' : 'o'; }); if (!plain(l, w, h)) return null; const cross = i => X.includes(i % w) && Y.includes(Math.floor(i / w)), R = ['layers', how];
        return P.build(r, { level, full: text(l, w), rule: R, n: level === 5 ? 4 : 3, ok: c => c.filter(cross).length > (level === 5 ? 1 : 0) && c.some(i => !cross(i)) && (how === 'mix' || circle(l, w, X, Y, c)), doors: r.shuffle([['per', w, 1], ['per', 1, h]]), only: true, why: how === 'mix' ? 'Blue columns and orange rows lie on top of each other. Where they cross, it is green.' : 'Blue columns and orange rows are woven. Where they cross, one lies on top, then the other, in turn.', win: how === 'mix' ? 'Blue columns, orange rows, green where they cross.' : 'Over and under, like cloth.' });
      } },
    /* 5: out of a corner, four rings · 6: five or six rings, any corner, some of them empty · 7: out of one cell at an edge, like a rainbow */
    { id: 'corner', lv: [5, 7], say: 'Rings that don’t sit in the middle: they grow out of one corner.',
      draw(r, level) {
        const [w, h] = level === 5 ? r.pick([[4, 4], [5, 4]]) : level === 6 ? r.pick([[5, 5], [6, 5]]) : [6, r.pick([4, 5])], a = level < 7 ? r.pick([0, w - 1]) : r.range(1, w - 2), b = r.pick([0, h - 1]), R = ['ring', a, b, 'max', 0], pal = level === 5 ? 'bogb' : '.bog', seq = []; for (let k = 0; k < 6; k++) seq.push(r.pick([...pal].filter(c => c !== seq[k - 1])));
        const l = draw(w, h, (x, y) => seq[Math.max(Math.abs(x - a), Math.abs(y - b))]); if (!plain(l, w, h) || new Set(l).size < 3 || !dense(l, 0.55, 1)) return null; const c0 = P.K.ring.say(R, w, h).replace('rings grow out of ', '');
        return P.build(r, { level, full: text(l, w), inks: [...COL].filter(c => l.includes(c)).join(''), rule: R, n: level < 6 ? 3 : 4, doors: r.chance(0.5) ? [['frames', 0], ['slide', a ? -1 : 1, 0, SAME]] : [], why: `Rings grow out of ${c0}, and every ring has one colour all along.`, win: level < 7 ? 'Ring after ring, out of the corner.' : 'Like a rainbow, ring over ring.' });
      } },
    /* 5: left and right · 6: top and bottom, and green stays green · 7: upside down */
    { id: 'trade', lv: [5, 7], say: 'A mirror that swaps two colours.',
      draw(r, level) {
        const [w, h] = level === 5 ? [6, 4] : level === 6 ? r.pick([[5, 6], [6, 4]]) : r.pick([[6, 5], [5, 6], [6, 6]]), R = level === 5 ? ['lr', w - 1, SWAP] : level === 6 ? ['tb', h - 1, SWAP] : ['half', SWAP], d = dice(r, level === 5 ? [3, 4, 4, 0] : [3, 4, 4, 3]), l = paint(R, w, h, (m, may) => d(may));
        if (!dense(l, 0.5, 0.85) || !plain(l, w, h) || level > 5 && !l.includes('g') || rowsOf(l, w).some((t, i, q) => q.indexOf(t) < i)) return null; const side = level === 5 ? i => i % w < w / 2 : i => i < w * h / 2;
        return P.build(r, { level, full: text(l, w), rule: R, n: level < 6 ? 3 : 4, ok: c => c.filter(i => 'bo'.includes(l[i])).length > 1 && c.some(side) && c.some(i => !side(i)), doors: [level === 5 ? ['lr', w - 1, SAME] : level === 6 ? ['tb', h - 1, SAME] : ['half', SAME]], only: true, why: level === 5 ? 'The right half is the left half in a mirror, but blue and orange change places.' : level === 6 ? 'The lower half is the upper half in a mirror, but blue and orange change places. Green stays green.' : 'Upside down it is the same picture, but blue and orange change places. Green stays green.', win: 'A mirror that swaps blue and orange.' });
      } },
    /* 5: it stands partly outside, left or right · 6: a lake, the water line isn't in the middle, three colours · 7: outside, and the mirror swaps two colours */
    { id: 'peek', lv: [5, 7], say: 'The mirror isn’t in the middle: part of it lies outside the picture.',
      draw(r, level) {
        const lake = level === 6, [w, h] = lake ? [r.pick([5, 6]), 6] : [6, r.pick([5, 6])], m = lake ? h : w, a = r.pick([m - 3, m - 2, m, m + 1].filter(x => x > 2)), R = [lake ? 'tb' : 'lr', a, level === 7 ? SWAP : SAME], d = dice(r, level === 5 ? [4, 4, 3, 0] : [3, 3, 3, 3]), l = paint(R, w, h, (q, may) => d(may)); if (!dense(l, 0.45, 0.8) || !plain(l, w, h) || rowsOf(l, w).some((t, i, q) => q.indexOf(t) < i && !lake) || level > 5 && !l.includes('g')) return null;
        const twin = i => { const x = lake ? i % w : a - i % w, y = lake ? a - Math.floor(i / w) : Math.floor(i / w); return x >= 0 && y >= 0 && x < w && y < h && y * w + x !== i; };
        return P.build(r, { level, full: text(l, w), rule: R, n: level === 5 ? 3 : 4, from: range(w * h).filter(twin), doors: [level === 7 ? ['lr', a, SAME] : lake ? ['tb', h - 1, SAME] : ['lr', w - 1, SAME]], ok: c => level < 7 || c.filter(i => 'bo'.includes(l[i])).length > 1, why: lake ? `Top and bottom are alike, but the line between them runs ${a % 2 ? `between rows ${(a + 1) / 2} and ${(a + 3) / 2}` : `through row ${a / 2 + 1}`}, not through the middle.` : `The mirror stands ${a % 2 ? `between columns ${(a + 1) / 2} and ${(a + 3) / 2}` : `on column ${a / 2 + 1}`}, not in the middle${level === 7 ? ', and it swaps blue and orange' : '. The rest has no twin'}.`, win: lake ? 'A mirror in the water, not in the middle.' : 'It stands half outside the picture.' });
      } },
    /* 6: from the top left · 7: from the top right, three colours, four cells · 8: the slanting mirror swaps two colours */
    { id: 'slant', lv: [6, 8], say: 'The mirror stands slanting, from corner to corner.',
      draw(r, level) {
        const w = level === 6 ? 5 : r.pick([5, 6]), k = level === 7 ? 'up' : level === 6 ? 'down' : r.pick(['down', 'up']), R = [k, level === 8 ? SWAP : SAME], d = dice(r, level === 6 ? [4, 4, 4, 0] : [3, 3, 3, 3]), l = paint(R, w, w, (m, may) => d(may)); if (!dense(l, 0.45, 0.8) || !plain(l, w, w, R) || !l.includes('b') || !l.includes('o') || level > 6 && !l.includes('g')) return null;
        return P.build(r, { level, full: text(l, w), rule: R, n: level === 6 ? 3 : 4, ok: c => level < 8 || c.filter(i => 'bo'.includes(l[i])).length > 1, doors: level === 8 ? [[k, SAME]] : r.pick([[['lr', w - 1, SAME]], [['tb', w - 1, SAME]]]), why: `The mirror stands slanting, from the top ${k === 'down' ? 'left' : 'right'} corner down${level === 8 ? ', and it swaps blue and orange' : ''}. Rows on one side are columns on the other.`, win: level === 8 ? 'A slanting mirror that swaps two colours.' : 'The mirror stands slanting.' });
      } },
    /* 7: six cells, one after the other · 8: a hole in the road, seven cells: one has to try what happens if · 9: eight cells, and more than half of them stay open until then */
    { id: 'loop', lv: [7, 9], say: 'One road without an end: every piece touches exactly two others.',
      draw(r, level) {
        const w = 6, h = level === 7 ? 5 : 6, n = level - 1, l = road(r, w, h, level === 7 ? [14, 18] : [17, 24]); if (!l || !plain(l, w, h)) return null; const v0 = l.map(c => +(c === 'b')); let holes = null, quick = null;
        for (let go = 0; go < 60; go++) {
          const [a, b] = r.pick(level === 7 ? [[3, 3], [4, 3], [3, 4]] : [[3, 3], [4, 3], [3, 4], [3, 3]]), x0 = r.int(w - a + 1), y0 = r.int(h - b + 1), k = r.sample(many(a * b, q => (y0 + Math.floor(q / a)) * w + x0 + q % a), n).sort((x, y) => x - y), roads = k.filter(i => v0[i]).length; if (roads < 3 || n - roads < 2) continue;
          const v = v0.slice(); for (const i of k) v[i] = -1; const left = bySteps(v, k, w, h); if (level === 7 ? left[0] || left[1] < 2 : left[0] < (level === 8 ? 2 : 4)) continue; if (closings(v, k, w, h) !== 1) continue; const q = shortcut(v, k, w, h); if (q === k.map(i => l[i]).join('')) continue; holes = k; quick = q; break;
        }
        return holes && P.build(r, { level, full: text(l, w), inks: 'b', rule: ['loop'], n, must: holes, tries: 1, whole: v => !!round(v, w, h), wrong: quick, why: 'The blue cells are one road without an end: every one touches exactly two others.', win: 'Once round and home again.' });
      } },
    /* 7: the two colours never meet · 8: green where they do · 9: the orange one looks the same upside down, or moves */
    { id: 'films', lv: [7, 9], say: 'Two pictures lie on top of each other, and each colour has a rule of its own.', law: { id: 'two', holds: [1, 0, 0, 0], breaks: { 1: 'Blue has one rule here and orange another.', 2: 'Nothing grows here. Two pictures lie on each other.', 3: 'It is about colours.' } },
      draw(r, level) {
        const [w, h] = r.pick([[6, 5], [5, 6], [6, 6]]), kinds = level < 9 ? [['lr', w - 1, SAME], ['tb', h - 1, SAME]] : [r.pick([['lr', w - 1, SAME], ['tb', h - 1, SAME]]), r.pick([['half', SAME], ['per', w, r.pick([2, 3])], ['per', r.pick([2, 3]), h]])], [A, B] = r.shuffle(kinds), R = ['films', A, B], film1 = (Q, not) => { const N = P.net(Q, w, h), on_ = N.mem.map(m => !(not && m.some(i => not[i])) && r.chance(not ? 0.6 : 0.4)); return range(w * h).map(i => on_[N.cls[i]]); }, first = film1(A), bits = [first, film1(B, level === 7 ? first : null)];
        const l = range(w * h).map(i => bits[0][i] ? bits[1][i] ? 'g' : 'b' : bits[1][i] ? 'o' : '.'), n = count(l, 'g'); if (level === 7 ? n : n < 4 || n > 10) return null; if (count(l, 'b') < 5 || count(l, 'o') < 5 || !dense(l, 0.4, 0.8) || !plain(l, w, h) || L.films.faults(R, l, w, h).length) return null;
        const word = Q => ({ lr: 'is alike left and right', tb: 'is alike top and bottom', half: 'looks the same upside down', per: Q[1] === w ? `repeats its ${num(Q[2])} rows` : `repeats its ${num(Q[1])} columns` })[Q[0]];
        return P.build(r, { level, full: text(l, w), rule: R, n: 4, ok: c => c.filter(i => l[i] !== '.').length > 1 && c.some(i => 'og'.includes(l[i])) && c.some(i => 'bg'.includes(l[i])), doors: level < 9 ? r.shuffle([['lr', w - 1, SAME], ['tb', h - 1, SAME]]) : r.shuffle([A, B]), only: true, films: ['bg', 'og'], law: {}, why: `Look at one colour alone. Blue ${word(A)}, orange ${word(B)}.${level > 7 ? ' Green is both.' : ''}`, win: 'Two pictures in one, and each has its own rule.' });
      } },
    /* 7: two stamps · 8: three of them · 9: one stamp, pressed in all four directions */
    { id: 'stamps', lv: [7, 9], say: 'No pattern for the whole: little stamps, of two or three kinds, pressed side by side.',
      draw(r, level) {
        const n = level === 7 ? 2 : level === 8 ? 3 : 1, turned = level === 9, w = 6, h = 6, d = dice(r, level === 7 ? [3, 3, 3, 0] : [3, 3, 3, 2]), kinds = []; for (let go = 0; go < 60 && kinds.length < n; go++) { const s = many(4, () => d('.bog')).join(''); if (new Set(s).size < 3 || kinds.some(k => turns(k).includes(s) || [...k].filter((c, i) => c === s[i]).length > 1)) continue; if (turned && new Set(turns(s)).size < 4) continue; kinds.push(s); } if (kinds.length < n) return null;
        const B = w / 2 * (h / 2), put = turned ? many(B, () => turns(kinds[0])[r.int(4)]) : r.shuffle(many(B, i => kinds[i % n])), l = draw(w, h, (x, y) => put[Math.floor(y / 2) * 3 + (x >> 1)][(y % 2) * 2 + x % 2]), R = ['stamps', 2, 2, n, turned]; if (!plain(l, w, h) || !dense(l, 0.4, 0.85)) return null; const at = i => Math.floor(Math.floor(i / w) / 2) * 3 + (i % w >> 1);
        return P.build(r, { level, full: text(l, w), rule: R, n: 4, rivals: SIZES, ok: c => new Set(c.map(at)).size === c.length && kinds.every(k => range(B).filter(b => !c.some(i => at(i) === b) && (turned || put[b] === k)).length > (turned ? 3 : level === 7 ? 1 : 0)), why: turned ? 'One little stamp of 2 by 2 cells, pressed nine times, each time turned as it liked.' : `The picture is made of ${num(n)} little stamps of 2 by 2 cells, side by side in any order.`, win: turned ? 'One stamp, turned as it liked.' : `${cap(num(n))} little stamps, and that is all.` });
      } },
    /* 7: top and bottom, one colour · 8: left and right, and orange stays orange · 9: upside down */
    { id: 'negative', lv: [7, 9], say: 'The other half is the same picture with full and empty changed.',
      draw(r, level) {
        const [w, h] = level === 7 ? r.pick([[5, 6], [6, 4]]) : level === 8 ? [6, r.pick([4, 5])] : [6, r.pick([4, 5, 6])], N = 'b.og', R = level === 7 ? ['tb', h - 1, N] : level === 8 ? ['lr', w - 1, N] : ['half', N], three = level > 7, d = dice(r, three ? [4, 4, 3, 0] : [1, 1, 0, 0]), l = paint(R, w, h, (m, may) => d(may)); if (!plain(l, w, h) || three && count(l, 'o') < 4 || !three && l.includes('o')) return null;
        return P.build(r, { level, full: text(l, w), inks: three ? 'bo' : 'b', rule: R, n: three ? 4 : 5, ok: c => { const n = count(c.map(i => l[i]), 'b'); return n > 1 && c.filter(i => l[i] === '.').length > 0 && (three || n < 4); }, doors: level === 7 ? [] : [level === 8 ? ['lr', w - 1, SAME] : ['half', SAME]], only: true, why: `${level === 7 ? 'The lower half is the upper half in a mirror' : level === 8 ? 'The right half is the left half in a mirror' : 'Upside down it is the same picture'}, but blue and empty change places.${three ? ' Orange stays orange.' : ''}`, win: 'What is full here is empty there.' });
      } },
    /* 8: three colours, row by row to and fro · 9: four signs in turn, or up and down · 10: inwards, like a snail */
    { id: 'snake', lv: [8, 10], say: 'The colours follow each other along a path that isn’t read like a page.',
      draw(r, level) {
        const [w, h] = level === 8 ? r.pick([[4, 5], [5, 5], [4, 4]]) : level === 9 ? r.pick([[5, 5], [6, 5], [5, 6]]) : r.pick([[6, 5], [5, 6]]), m = level === 9 ? 4 : level === 10 ? r.pick([3, 4]) : 3, name = level === 10 ? 'snail' : 'snake', turn = level === 8 ? r.pick([0, 1]) : level === 9 ? r.pick([4, 6]) : r.int(8), seq = m === 3 ? r.pick([['b', 'o', 'g'], ['b', 'g', 'o'], ['b', 'o', '.'], ['o', 'g', '.']]) : r.pick([['b', 'o', 'g', '.'], ['b', 'b', 'o', '.'], ['b', 'o', 'o', 'g'], ['b', 'g', 'o', '.']]), R = ['way', name, m, turn], l = many(w * h, () => ''); P.way(name, turn, w, h).forEach((i, k) => { l[i] = seq[k % m]; });
        if (!plain(l, w, h)) return null; const say = seq.map(c => c === '.' ? 'nothing' : WORD[c]).join(', ');
        return P.build(r, { level, full: text(l, w), rule: R, n: level < 10 ? 3 : 4, doors: [['way', 'page', m, turn & 4]], ok: c => level < 10 || c.some(i => i % w && i % w < w - 1 && i >= w && i < w * (h - 1)), why: `Follow the path ${name === 'snail' ? 'round and round inwards, like a snail' : turn & 4 ? 'up and down, like a snake' : 'to and fro, like a snake'}: ${say}, and again from the start.`, win: name === 'snail' ? 'Round and round, like a snail shell.' : 'To and fro, like a snake.' });
      } },
    /* 8: 4 by 4 · 9: 5 by 5 or 6 by 6, green stays green · 10: every quarter turn moves all four signs on */
    { id: 'spinner', lv: [8, 10], say: 'With every quarter turn the colours change places.',
      draw(r, level) {
        const w = level === 8 ? 4 : level === 9 ? r.pick([5, 6]) : r.pick([4, 6]), p = level === 10 ? r.pick(P.FOUR) : SWAP, R = ['turn', p], d = dice(r, level === 8 ? [3, 4, 4, 0] : level === 9 ? [3, 4, 4, 3] : [1, 1, 1, 1]), l = paint(R, w, w, (m, may) => d(may)); if (!dense(l, 0.45, 0.85) || level > 8 && !l.includes('g')) return null; if (!plain(l, w, w, ['half', SAME])) return null;
        const go = []; let c = 'b'; do { go.push(c === '.' ? 'empty' : WORD[c]); c = on(p, c); } while (c !== 'b');
        return P.build(r, { level, full: text(l, w), rule: R, n: level === 8 ? 3 : 4, ok: c => c.some(i => c.includes(w * w - 1 - i)), notby: [['half', SAME], ['half', P.then(p, p)]], doors: [['turn', SAME]], only: level < 10, why: level === 10 ? `With every quarter turn to the right each cell moves on: ${go.join(', ')}, and again ${go[0]}.` : `Turn it a quarter and it is the same picture, but blue and orange change places.${level === 9 ? ' Green stays green.' : ''}`, win: level === 10 ? 'It turns, and all colours move on.' : 'A quarter turn swaps blue and orange.' });
      } },
    /* 9: blue in every row and every column · 10: blue in every row, orange in every column · 11: both colours, both ways. One known line leads to the next */
    { id: 'census', lv: [9, 11], say: 'It isn’t where they stand, it is how many there are: count one whole line, then the others.',
      draw(r, level) {
        const [w, h, a, b, c, d] = r.pick(level === 9 ? [[6, 6, 2, 2], [6, 6, 3, 3], [6, 4, 3, 2], [4, 6, 2, 3], [6, 3, 4, 2]] : level === 10 ? [[6, 5, 2, null, null, 2], [6, 6, 2, null, null, 2], [5, 6, 2, null, null, 2], [6, 5, 3, null, null, 1], [6, 6, 3, null, null, 1]] : [[5, 5, 2, 2, 1, 1], [6, 6, 2, 2, 2, 2], [5, 5, 2, 2, 2, 2], [6, 6, 3, 3, 1, 1]]), l = many(w * h, () => '.');
        /* every row its blue ones where the columns still need them most, then the orange ones */
        const fill = (sign, row, col) => { const need = many(w, () => col); for (let y = 0; y < h; y++) { const at = range(w).filter(x => l[y * w + x] === '.' && need[x] > 0).map(x => [x, need[x] + 0.9 * r()]).sort((p, q) => q[1] - p[1]).slice(0, row); if (at.length < row) return false; for (const [x] of at) { l[y * w + x] = sign; need[x]--; } } return need.every(n => !n); };
        if (level === 10) { for (let y = 0; y < h; y++) for (const x of r.sample(range(w), a)) l[y * w + x] = 'b'; for (let x = 0; x < w; x++) { const free = range(h).filter(y => l[y * w + x] === '.'); if (free.length < d) return null; for (const y of r.sample(free, d)) l[y * w + x] = 'o'; } } else if (!fill('b', a, b) || level === 11 && !fill('o', c, d)) return null;
        const two = level > 9, R = ['census', a, b, two ? c : null, two ? d : null]; if (!plain(l, w, h) || L.census.faults(R, l, w, h).length) return null; const n = level === 9 ? 4 : 5, cells = k => k === 1 ? 'one' : num(k);
        return P.build(r, { level, full: text(l, w), inks: two ? 'bo' : 'b', rule: R, n, tries: 60, ok: q => { const Y = q.map(i => Math.floor(i / w)), X = q.map(i => i % w); return h - new Set(Y).size > 0 && w - new Set(X).size > 0 && q.some(i => l[i] === 'b') && q.some(i => l[i] === (two ? 'o' : '.')) && q.filter((i, k) => Y.filter(y => y === Y[k]).length > 1 && X.filter(x => x === X[k]).length > 1).length > (level === 10 ? 0 : 1); }, why: level === 9 ? `Count: every row has ${cells(a)} blue ones, every column ${cells(b)}.` : level === 10 ? `Count: every row has ${cells(a)} blue ones, and every column has ${cells(d)} orange ${d > 1 ? 'ones' : 'one'}.` : `Count: every row and every column has ${cells(a)} blue ones and ${cells(c)} orange ${c > 1 ? 'ones' : 'one'}.`, win: 'Not where they stand, but how many.' });
      } },
    /* 10: one window · 11: two windows, two shutters to be found from the light · 12: three shutters, one behind the other */
    { id: 'shutters', lv: [10, 12], say: 'Shutters, one behind the other: light falls through where all of them are open.',
      draw(r, level) {
        const k = level === 12 ? 3 : 2, w = 6, h = level === 11 ? 6 : k + 1, light = r.pick(['o', 'g']), R = ['shut', k, light, 'all'], [open, shut] = r.sample(range(w), 2), l = draw(w, h, (x, y) => y % (k + 1) < k ? (y > k ? false : x === open) ? '.' : y < k && x === shut || r.chance(level === 12 ? 0.38 : 0.5) ? 'b' : '.' : '?');      // one column is all open and one is all shut: both can be seen
         for (let i = 0; i < l.length; i++) if (l[i] === '?') l[i] = range(k).every(n => l[i - (n + 1) * w] === '.') ? light : '.';
        const lit = count(l, light); if (lit < (level === 11 ? 3 : 2) || lit > (level === 11 ? 5 : 3)) return null; const spots = range(w * h / (k + 1));      // a column under one window
        return P.build(r, { level, full: text(l, w), inks: 'b' + light, rule: R, n: level === 11 ? 5 : 4, tries: 60, pick: () => r.sample(spots, level === 11 ? 5 : 4).map((q, i) => { const top = Math.floor(q / w) * (k + 1) * w + q % w; return top + (i < (level === 11 ? 2 : 1) ? r.int(k) : k) * w; }), ok: c => { if (!c.some(i => l[i] === light)) return false; const seen = spots.map(q => { const top = Math.floor(q / w) * (k + 1) * w + q % w, z = range(k + 1).map(n => top + n * w); return z.some(i => c.includes(i)) ? '' : z.map(i => l[i]).join(''); }); return seen.includes('.'.repeat(k) + light) && seen.includes('b'.repeat(k) + '.'); }, doors: [['shut', k, light, 'last'], ['shut', k, light, 'first']], only: true, why: `Blue is a closed shutter. Light falls to the ${level === 11 ? 'third row' : 'lowest row'} only where ${k > 2 ? 'all three' : 'both'} shutters above are open.`, win: `Light, where ${k > 2 ? 'all three' : 'both'} are open.` });
      } },
    /* 10: the stone can be seen · 11: it is covered · 12: two stones, and every cell belongs to the nearer one */
    { id: 'stone', lv: [10, 12], say: 'Slanting rings round one cell: across and down count together.',
      draw(r, level) {
        const [w, h] = r.pick(level < 12 ? [[6, 5], [6, 6], [5, 6]] : [[6, 6], [6, 5]]), a = r.range(1, w - 2), b = r.range(1, h - 2), m = 3, seq = r.shuffle(['b', 'o', 'g']); let l, R, c0 = b * w + a, c1 = -1;
        if (level < 12) { R = ['ring', a, b, 'sum', m]; l = draw(w, h, (x, y) => seq[(Math.abs(x - a) + Math.abs(y - b)) % m]); }
        else { const c = r.int(w), d = r.int(h); if (Math.abs(a - c) + Math.abs(b - d) < 4 || a === c || b === d) return null; R = ['stones', a, b, c, d, m]; l = draw(w, h, (x, y) => seq[Math.min(Math.abs(x - a) + Math.abs(y - b), Math.abs(x - c) + Math.abs(y - d)) % m]); c1 = d * w + c; }
        if (!plain(l, w, h)) return null; const at = i => `row ${Math.floor(i / w) + 1}, cell ${i % w + 1}`;
        return P.build(r, { level, full: text(l, w), rule: R, n: 4, must: level === 11 ? [c0] : [], ok: c => level === 11 || !c.includes(c0) && !c.includes(c1), notby: [['lr', 2 * a, SAME], ['tb', 2 * b, SAME]], doors: r.shuffle([['slide', 1, 0, SAME], ['slide', -1, 0, SAME]]).concat([['lr', w - 1, SAME]]), why: level < 12 ? `A stone fell on ${at(c0)}. Rings go out from it; steps across and steps down count together.` : `Two stones fell in, on ${at(Math.min(c0, c1))} and ${at(Math.max(c0, c1))}. Every cell belongs to the rings of the nearer one.`, win: level < 12 ? 'A stone fell in, and rings went out.' : 'Two stones, and their rings meet.' });
      } },
    /* 10: three stamps, the first lies like the last, and so on, but none of them is turned · 11: one stamp, a quarter turn further with every step. A whole stamp is covered */
    { id: 'quilt', lv: [10, 11], say: 'First see the little stamps, then the rule by which the stamps lie.',
      draw(r, level) {
        const w = 6, h = 6, how = level === 10 ? 'half' : 'spin', n = level === 11 ? 1 : 3, d = dice(r, [3, 3, 3, level === 10 ? 0 : 2]), kinds = []; for (let go = 0; go < 80 && kinds.length < n; go++) { const s = many(4, () => d('.bog')).join(''); if (new Set(s).size < (n > 1 ? 2 : 3) || new Set(turns(s)).size < 4 || kinds.some(k => turns(k).includes(s))) continue; kinds.push(s); } if (kinds.length < n) return null;
        const R = ['quilt', how], plan = many(5, () => r.int(3)), which = (a, b) => plan[Math.min(b * 3 + a, 8 - b * 3 - a)], l = draw(w, h, (x, y) => { const a = x >> 1, b = y >> 1, c = (y % 2) * 2 + x % 2; return (level === 11 ? turns(kinds[0])[(a + b) % 4] : kinds[which(a, b)])[c]; });
        if (!plain(l, w, h) || !dense(l, 0.4, 0.85) || level === 10 && new Set(plan).size < 3) return null;
        const B = r.pick(range(9).filter(i => how !== 'half' || i !== 4)), cells = [0, 1, 6, 7].map(k => (B % 3) * 2 + Math.floor(B / 3) * 12 + k);
        return P.build(r, { level, full: text(l, w), rule: R, n: 4, must: cells, tries: 1, rivals: SIZES, doors: level === 10 ? [['half', SAME]] : r.shuffle([['quilt', 'half'], ['quilt', 'right'], ['quilt', 'left'], ['half', SAME]]),
          why: level === 11 ? 'One little stamp of 2 by 2 cells. With every step to the right or down it is turned a quarter further.' : 'Stamps of 2 by 2 cells. The first is like the last, the second like the one before the last, and so on.', win: level === 11 ? 'One stamp, turned on with every step.' : 'First the stamps, then how they lie.' });
      } },
    /* 10: both edges can be seen · 11: one edge cell is covered · 12: two different ones give the third */
    { id: 'edges', lv: [10, 12], say: 'What stands on top and what stands on the left meet in every cell.',
      draw(r, level) {
        const w = r.pick([5, 6]), h = 5, how = level === 12 ? 'third' : 'same', pal = ['b', 'o', 'g'], R = ['meet', how], top = many(w - 1, () => r.pick(pal)), side = many(h - 1, () => r.pick(pal)); if (new Set(top).size < pal.length || new Set(side).size < pal.length) return null;
        const l = draw(w, h, (x, y) => !x && !y ? '.' : !y ? top[x - 1] : !x ? side[y - 1] : how === 'same' ? top[x - 1] === side[y - 1] ? top[x - 1] : '.' : third(top[x - 1], side[y - 1])), edge = i => i < w || i % w === 0;
        return P.build(r, { level, full: text(l, w), rule: R, n: 4, from: range(w * h).filter(i => i), ok: c => { const e = c.filter(edge); return e.length === (level === 10 ? 0 : 1) && e.every(i => range(w * h).some(j => j % w && j >= w && !c.includes(j) && l[j] !== '.' && (i < w ? j % w === i : Math.floor(j / w) === i / w))); },      // a covered edge cell shows its colour somewhere: nobody has to know that an edge is never empty
           doors: r.shuffle([['meet', 'top'], ['meet', 'side']]), only: true, why: how === 'same' ? 'Every cell looks up to the top row and left to the first column. If both have one colour, it stands here; else nothing.' : 'Every cell looks up to the top row and left to the first column. Alike: the same colour. Different: the third one.', win: how === 'same' ? 'Colour, where the two edges agree.' : 'Two different ones make the third.' });
      } }
  );
  /* the road in numbers: 1 road, 0 none, -1 covered */
  const BESIDE = {}, beside = (w, h) => BESIDE[w * 10 + h] = BESIDE[w * 10 + h] || range(w * h).map(i => around(i, w, h)), snug = (v, i, N) => { if (v[i] !== 1) return true; let n = 0, q = 0; for (const j of N[i]) if (v[j] === 1) n++; else if (v[j] < 0) q++; return n < 3 && n + q > 1; }, holds = (v, i, N) => snug(v, i, N) && N[i].every(j => snug(v, j, N));
  /** In how many ways the covered cells make one closed road (2 stands for more). */
  function closings(v, k, w, h) { const N = beside(w, h); let n = 0; (function go(q) { if (n > 1) return; if (q === k.length) { if (round(v.map(x => x ? 'b' : '.'), w, h)) n++; return; } for (const x of [0, 1]) { v[k[q]] = x; if (holds(v, k[q], N)) go(q + 1); } v[k[q]] = -1; })(0); return n; }
  /** What somebody does who only wants no loose ends: as few road cells as possible, whether the road touches itself or not. */
  function shortcut(v0, k, w, h) { const N = beside(w, h), v = v0.slice(), ends = [...new Set(k.flatMap(i => [i].concat(N[i])))]; let best = null; for (let m = 0; m < 1 << k.length; m++) { let n = 0; k.forEach((i, q) => { v[i] = m >> q & 1; n += v[i]; }); if (best && n >= best.n || ends.some(i => v[i] === 1 && N[i].filter(j => v[j] === 1).length < 2)) continue; best = { n, a: k.map(i => v[i] ? 'b' : '.').join('') }; } return best.a; }
  /** How far one gets with one cell at a time: [cells still open, rounds]. */
  function bySteps(v0, k, w, h) { const v = v0.slice(), N = beside(w, h); let left = k.slice(), rounds = 0; for (;;) { const sure = []; for (const i of left) { const l = [0, 1].filter(x => { v[i] = x; const y = holds(v, i, N); v[i] = -1; return y; }); if (l.length === 1) sure.push([i, l[0]]); } if (!sure.length) return [left.length, rounds]; rounds++; for (const [i, x] of sure) v[i] = x; left = left.filter(i => v[i] < 0); if (!left.length) return [0, rounds]; } }
  /** A closed road without touching itself: the edge of a piece of land that grows and loses little pieces until the road is long enough. */
  function road(r, w, h, [lo, hi]) {
    let land = many(w * h, () => 0), best = null; const put = (l, x0, y0, a, b, v) => { const t = l.slice(); for (let y = y0; y < y0 + b; y++) for (let x = x0; x < x0 + a; x++) t[y * w + x] = v; return t; };
    land = put(land, r.int(w - 2), r.int(h - 2), 3, 3, 1);
    for (let go = 0; go < 120; go++) { const a = r.range(1, 3), b = r.range(1, 3), t = put(land, r.int(w - a + 1), r.int(h - b + 1), a, b, r.chance(0.7) ? 1 : 0), v = shore(t, w, h), n = v ? count(v, 'b') : 0; if (!v || n > hi) continue; land = t; if (n >= lo) { best = v; if (r.chance(0.35)) return v; } }
    return best;
  }
  /** The cells of the land that touch what is outside it, if they make one closed road. */
  function shore(land, w, h) { const v = land.map((q, j) => { if (!q) return '.'; const x = j % w, y = Math.floor(j / w); for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { const X = x + a, Y = y + b; if (X < 0 || Y < 0 || X >= w || Y >= h || !land[Y * w + X]) return 'b'; } return '.'; }); return round(v, w, h) ? v : null; }

  /** The first puzzle of all: it only shows the keys. */
  P.controls = () => ({ ask: 'What belongs in the covered cells?', level: 1, data: { w: 4, h: 3, t: 'bob.b?b.bob?', inks: 'bo', rule: ['per', 4, 1], door: null, why: 'Every row is the same here, so the cells above tell what is covered.', win: 'Every row is the same.' }, answer: 'o.', retry: true,
    guide: [{ say: 'Every row is the same here, so the marked cell needs orange.', at: 'io' }, { say: 'Now this one is marked. There is nothing above it: tap “empty”.', at: 'i.' }, { say: 'Both cells are filled. Tap Check.', at: 'main' }] });

  /* ---------- Show me, and what decided it ---------- */
  const words = s => s.split(/\s+/).length, first = l => l.find(s => words(s) <= 16);
  /** Where the quick answer breaks: { i, name of its rule }. */
  const quick = it => { if (!it.trap) return null; const D = P.data(it), q = P.reason(it, it.trap.answer); return q.end !== 'breaks' || q.say ? null : { i: q.bad.i, row: Math.floor(q.bad.i / D.w) + 1, name: cap((K[q.R[0]] || L[q.R[0]]).say(q.R, D.w, D.h)) }; };
  const NONE = ['touches no other', 'touches one other', 'touches two others'];
  TR.helps['missing.grids'] = {
    ask: 'fits', kind: 'Say a rule for the picture in words. Then try it on every row.',
    where(it) {
      const q = quick(it), D = P.data(it); if (q) return { at: 'c' + q.i, say: first([`“${q.name}”? Look at row ${q.row}.`, `The first rule that comes to mind breaks in row ${q.row}.`]) };
      const v = D.t, l = range(v.length).filter(i => v[i] === 'b').map(i => ({ i, n: count(around(i, D.w, D.h).map(j => v[j]), 'b'), q: count(around(i, D.w, D.h).map(j => v[j]), '?') })).filter(x => x.q && x.n < 2).sort((a, b) => b.q - a.q)[0];
      return l ? { at: 'c' + l.i, say: `This piece ${NONE[l.n]}. How many can it still get?` } : null;
    },
    decided(it) {
      const q = quick(it); if (q) return { at: 'c' + q.i, say: first([`“${q.name}” breaks here, in row ${q.row}.`, `The first rule that comes to mind breaks here, in row ${q.row}.`]) };
      if (!it.trap) return null; const D = P.data(it), v = D.t.slice(); D.holes.forEach((i, k) => { v[i] = it.trap.answer[k]; }); const i = range(v.length).find(j => D.t[j] === 'b' && count(around(j, D.w, D.h).map(z => v[z]), 'b') > 2); return i === undefined ? null : { at: 'c' + i, say: 'The shortest way home would touch this piece.' };
    }
  };
})();
