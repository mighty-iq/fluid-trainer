/* Missing piece, with pictures. One picture of at most 6 x 6 cells follows one rule; two to eight cells are covered. The player says what is under them: one key a cell, the marked cell is next.
   What it shares with the hill's first world (js/places/missing.js): something is missing, and what is there says what. The answer's own rule runs over the picture and stops at the first cell that says no.

   item.data { w, h, t: the picture, row by row ('.' empty, b blue, o orange, g green, '?' covered), inks: the colours on the keys, rule: [kind, …] the right reading, door: the reading behind the wrong door, why, win }
   answer    what is under the covers, in reading order, one letter each: 'b.o'
   work      { a: the same, '_' for a cell that isn't filled yet, i: the marked one, old: 1 = the letters come from the last try, won: the plate shows the rule }

   A reading is a list, plain JSON: ['lr', 5, '.obg'] = left and right are alike around the middle of six columns, blue and orange change places. Two families:
     K[kind] = { links(R, w, h) → [[(x, y) → [x, y] or null, perm], …] }     cells that hang together: the value of the second is perm of the value of the first · or key(R, w, h) → (x, y) → a label: all cells with one label are alike
     L[kind] = { faults(R, v, w, h) → [{ i, want, from }], own?(R, D, v) → { i, from, say } what is wrong with a picture that breaks the right rule, where that may be said }     rules of another form: which visible cells break it, and what should stand there. A cell that is covered breaks nothing
   Both have w(R) how far away the thought is (1: seen at once), say(R, w, h) a short name with a small first letter, wave(R, w, h) → (x, y) → n the order in which it is shown (or film(R, w, h, v) → lists of cells), line(R, w, h, v) → svg that is laid over the picture, near(R, w, h) → readings one step away
   P.read(R, D)  → { fits, sure: cells that confirm it, says: one value or null for every covered cell, bad: the first cell that says no, … }
   P.build       makes a puzzle: throws it away if any reading that fits what can be seen says something else. Ideas: data/ideas/missing-grids.js */
(function () {
  'use strict';
  const TR = globalThis.TR, W = TR.worlds.grids, ID = 'missing-grids', V = '.bog', WORD = { '.': 'empty', b: 'blue', o: 'orange', g: 'green' }, U = 20;
  const cap = s => s[0].toUpperCase() + s.slice(1), range = n => { const l = new Array(n); for (let i = 0; i < n; i++) l[i] = i; return l; }, NUM = ['no', 'one', 'two', 'three', 'four', 'five', 'six'], num = n => NUM[n] || String(n), f1 = x => String(Math.round(x * 10) / 10);
  let last = { w: 336, h: 340 };                                        // the box the picture was last drawn for

  /* ---------- how colours change: a perm is the list of what '.', b, o, g become. Inside, values are numbers (0 empty, 1 blue, 2 orange, 3 green, -1 covered) and perms have numbers, too ---------- */
  const SAME = '.bog', on = (p, c) => p[V.indexOf(c)], back = p => [...V].map(c => V[p.indexOf(c)]).join(''), then = (p, q) => [...p].map(c => on(q, c)).join('');
  const PAIRS = ['.obg', '.gob', '.bgo', 'b.og', 'ob.g', 'gbo.'], TWICE = ['b.go', 'og.b', 'gob.'], ROUND = ['.ogb', '.gbo'], FOUR = ['bog.', 'bg.o', 'ogb.', 'o.gb', 'go.b', 'g.bo'];
  const PERMS = []; for (const a of V) for (const b of V) for (const c of V) for (const d of V) if (new Set([a, b, c, d]).size === 4) PERMS.push(a + b + c + d);
  const PN = Object.fromEntries(PERMS.map((p, i) => [p, i])), THEN = PERMS.map(p => PERMS.map(q => PN[then(p, q)])), BACK = PERMS.map(p => PN[back(p)]), GO = PERMS.map(p => [...p].map(c => V.indexOf(c))), code = t => { const o = new Int8Array(t.length); for (let i = 0; i < t.length; i++) o[i] = V.indexOf(t[i]); return o; }, HOME = PN[SAME];
  /** In words: “blue and orange swapped”. */
  const swapped = p => { const l = []; for (const c of V) { const d = on(p, c); if (d !== c && V.indexOf(d) > V.indexOf(c)) l.push(c === '.' ? `${WORD[d]} and empty` : `${WORD[c]} and ${WORD[d]}`); } return l.join(', '); };

  /* ---------- readings of the first family: cells that hang together ---------- */
  const K = {}, L = {}, kind = R => K[R[0]] || L[R[0]], perm = R => typeof R[R.length - 1] === 'string' && R[R.length - 1].length === 4 ? R[R.length - 1] : SAME, more = R => perm(R) === SAME ? 0 : PAIRS.includes(perm(R)) ? 1 : 1.5;
  const tail = (R, a, b) => perm(R) === SAME ? a : `${b || a}, ${swapped(perm(R))} swapped`;
  const dash = d => `<path class="${ID}-axis" d="${d}"/>`, thin = d => `<path class="${ID}-thin" d="${d}"/>`, bent = d => `<path class="${ID}-way" d="${d}"/>`;
  /** The borders between cells of different classes: rings, patches. */
  const borders = (f, w, h) => { let d = ''; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { if (x + 1 < w && f(x, y) !== f(x + 1, y)) d += `M${(x + 1) * U} ${y * U}v${U}`; if (y + 1 < h && f(x, y) !== f(x, y + 1)) d += `M${x * U} ${(y + 1) * U}h${U}`; } return d; };
  /** Lines from cell to cell across the corners, wherever both are equally far: slanting rings. */
  const slants = (f, w, h) => { let d = ''; for (let y = 0; y < h; y++) for (let x = 0; x + 1 < w; x++) for (const e of [1, -1]) if (y + e >= 0 && y + e < h && f(x, y) === f(x + 1, y + e)) d += `M${(x + 0.5) * U} ${(y + 0.5) * U}l${U} ${e * U}`; return d; };
  const through = (l, w) => l.map((i, k) => `${k ? 'L' : 'M'}${(i % w + 0.5) * U} ${(Math.floor(i / w) + 0.5) * U}`).join('');

  /* mirrors: R = [kind, the sum of two partners' places, perm] */
  K.lr = { links: R => [[(x, y) => [R[1] - x, y], perm(R)]], w: (R, w) => 1 + more(R) + (R[1] === w - 1 ? 0 : 1.5), say: (R, w) => tail(R, R[1] === w - 1 ? 'left and right are alike' : 'left and right are alike, but not from the middle', R[1] === w - 1 ? '' : 'a mirror, but not in the middle'), wave: () => (x, y) => y, line: (R, w, h) => dash(`M${(R[1] + 1) * U / 2} -4V${h * U + 4}`) };
  K.tb = { links: R => [[(x, y) => [x, R[1] - y], perm(R)]], w: (R, w, h) => 1.4 + more(R) + (R[1] === h - 1 ? 0 : 1.5), say: (R, w, h) => tail(R, R[1] === h - 1 ? 'top and bottom are alike' : 'top and bottom are alike, but not from the middle', R[1] === h - 1 ? '' : 'a mirror, but not in the middle'), wave: R => (x, y) => Math.floor(Math.abs(2 * y - R[1]) / 2), line: (R, w) => dash(`M-4 ${(R[1] + 1) * U / 2}H${w * U + 4}`) };
  const spin = (w, h, q) => { const r = U * 0.62, x = w * U / 2, y = h * U / 2; return `<path class="${ID}-turn" d="M${f1(x - r)} ${f1(y)}A${r} ${r} 0 ${q ? '0 1 ' + f1(x) + ' ' + f1(y - r) : '1 1 ' + f1(x + r) + ' ' + f1(y)}${q ? `m-4.500-4.500 4.500 4.500-4.500 4.500` : `m-4.500-4.500 4.500 4.500 4.500-4.500`}"/>`; };
  K.half = { links: (R, w, h) => [[(x, y) => [w - 1 - x, h - 1 - y], perm(R)]], w: R => 2 + more(R), say: R => tail(R, 'it looks the same upside down', 'upside down it looks the same'), wave: (R, w, h) => (x, y) => Math.min(y, h - 1 - y), line: (R, w, h) => spin(w, h) };
  K.turn = { square: true, links: (R, w) => [[(x, y) => [w - 1 - y, x], perm(R)]], w: R => 2 + more(R), say: R => PAIRS.concat(TWICE, SAME).includes(perm(R)) ? tail(R, 'a quarter turn changes nothing', 'a quarter turn') : 'with every quarter turn all colours move on', wave: (R, w) => (x, y) => { const a = 2 * x - w + 1, b = 2 * y - w + 1; return !a && !b ? 0 : a <= 0 && b < 0 ? 0 : a > 0 && b <= 0 ? 1 : a >= 0 && b > 0 ? 2 : 3; }, line: (R, w, h) => spin(w, h, true) };
  K.down = { links: R => [[(x, y) => [y, x], perm(R)]], w: (R, w, h) => 2.4 + more(R) + (w === h ? 0 : 1.5), say: R => tail(R, 'a slanting mirror, from the top left down', 'a slanting mirror'), wave: () => (x, y) => Math.abs(x - y), line: (R, w, h) => dash(`M-4 -4L${Math.min(w, h) * U + 4} ${Math.min(w, h) * U + 4}`) };
  K.up = { square: true, links: (R, w) => [[(x, y) => [w - 1 - y, w - 1 - x], perm(R)]], w: R => 2.4 + more(R), say: R => tail(R, 'a slanting mirror, from the top right down', 'a slanting mirror'), wave: (R, w) => (x, y) => Math.abs(x + y - w + 1), line: (R, w) => dash(`M${w * U + 4} -4L-4 ${w * U + 4}`) };

  /* a patch again and again: ['per', p across, q down, perm from one patch to the next across, perm down] */
  K.per = {
    links: R => [[(x, y) => [x + R[1], y], R[3] || SAME], [(x, y) => [x, y + R[2]], R[4] || SAME]], w: (R, w, h) => 1 + (R[1] >= w || R[2] >= h ? 0 : 0.3) + 0.12 * (Math.min(R[1], w) + Math.min(R[2], h)) + (R[3] && R[3] !== SAME ? 1 : 0) + (R[4] && R[4] !== SAME ? 1 : 0),
    say: (R, w, h) => { const [, p, q, s, t] = R, x = s && s !== SAME ? s : t && t !== SAME ? t : null; if (x) return `the next patch has ${swapped(x) || 'other colours'}${swapped(x) ? ' swapped' : ''}`; return p >= w ? q === 1 ? 'every row is the same' : `the same ${num(q)} rows again and again` : q >= h ? p === 1 ? 'every row has one colour' : `the same ${num(p)} columns again and again` : `a patch of ${p} by ${q}, again and again`; },
    wave: (R, w, h) => (x, y) => Math.floor(y / R[2]) * Math.ceil(w / R[1]) + Math.floor(x / R[1]), line: (R, w, h) => thin(borders((x, y) => Math.floor(x / R[1]) + '.' + Math.floor(y / R[2]), w, h))
  };
  /* every row is the one above, moved: ['slide', s to the right, p: what falls out comes in again after p cells (0: never), perm] */
  K.slide = {
    links: R => [[(x, y) => [x + R[1], y + 1], perm(R)]].concat(R[2] ? [[(x, y) => [x + R[2], y], SAME]] : []), w: R => 1.6 + 0.4 * (Math.abs(R[1]) - 1) + more(R) + (R[2] ? 0.2 : 0), say: R => tail(R, `every row moves ${num(Math.abs(R[1]))} to the ${R[1] > 0 ? 'right' : 'left'}`), wave: () => (x, y) => y,
    line: (R, w, h) => { let d = ''; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const [a, b] = [x - R[1], y - 1]; if (b >= 0 && a >= 0 && a < w) continue; let u = x, v = y, l = []; while (u >= 0 && u < w && v < h) { l.push(v * w + u); u += R[1]; v++; } if (l.length > 1) d += through(l, w); } return thin(d); }
  };
  /* everything comes again, so far across and so far down (it only weeds) */
  K.shift = { links: R => [[(x, y) => [x + R[1], y + R[2]], perm(R)]], w: R => 1.5 + 0.5 * (Math.abs(R[1]) + Math.abs(R[2])), say: () => 'it comes again further on', wave: () => (x, y) => y, line: () => '' };
  K.climb = { links: R => [[(x, y) => [x + 1, y + R[1]], SAME]].concat(R[2] ? [[(x, y) => [x, y + R[2]], SAME]] : []), w: () => 2.2, say: R => `every column moves ${num(Math.abs(R[1]))} ${R[1] > 0 ? 'down' : 'up'}`, wave: () => x => x, line: () => '' };

  /* rings: ['frames'] · ['ring', a, b, how, m]: around the cell (a, b), which may lie outside; how: 'max' square rings, 'sum' slanting ones, 'min' corners that open; m: the colours come again after m rings (0: never) */
  const far = { max: Math.max, sum: (a, b) => a + b, min: Math.min };
  K.frames = { key: (R, w, h) => (x, y) => { const d = Math.min(x, y, w - 1 - x, h - 1 - y); return R[1] ? d % R[1] : d; }, w: () => 1.6, say: () => 'frames inside frames', wave: (R, w, h) => (x, y) => Math.min(x, y, w - 1 - x, h - 1 - y), line: (R, w, h) => thin(borders((x, y) => Math.min(x, y, w - 1 - x, h - 1 - y), w, h)) };
  const CORNER = (a, b, w, h) => (a === 0 || a === w - 1) && (b === 0 || b === h - 1) ? `${b ? 'bottom' : 'top'} ${a ? 'right' : 'left'} corner` : null, EDGE = (a, b, w, h) => b === 0 ? 'top' : b === h - 1 ? 'bottom' : a === 0 ? 'left' : a === w - 1 ? 'right' : null;
  K.ring = {
    key: R => { const f = far[R[3]], m = R[4]; return (x, y) => { const d = f(Math.abs(x - R[1]), Math.abs(y - R[2])); return m ? d % m : d; }; },
    w: (R, w, h) => (R[3] === 'max' ? 2 : R[3] === 'sum' ? 2.6 : 2.8) + (CORNER(R[1], R[2], w, h) ? 0 : EDGE(R[1], R[2], w, h) ? 0.3 : 0.6) + (R[4] ? 0.2 : 0),
    say: (R, w, h) => { const c = CORNER(R[1], R[2], w, h), e = EDGE(R[1], R[2], w, h); return R[3] === 'max' ? c ? `rings grow out of the ${c}` : e ? `rings grow out of one cell at the ${e} edge` : 'square rings around one cell' : R[3] === 'sum' ? 'slanting rings around one cell' : `corners open towards the ${c || 'edge'}`; },
    wave: R => (x, y) => far[R[3]](Math.abs(x - R[1]), Math.abs(y - R[2])), line: (R, w, h) => { const f = (x, y) => far[R[3]](Math.abs(x - R[1]), Math.abs(y - R[2])); return R[3] === 'sum' ? bent(slants(f, w, h)) : thin(borders(f, w, h)); }
  };

  /* ['stones', a, b, c, d, m]: two of them; a cell belongs to the nearer one */
  const near2 = R => (x, y) => Math.min(Math.abs(x - R[1]) + Math.abs(y - R[2]), Math.abs(x - R[3]) + Math.abs(y - R[4]));
  K.stones = { key: R => { const f = near2(R); return (x, y) => f(x, y) % R[5]; }, w: () => 3.6, say: () => 'slanting rings around two cells', wave: near2, line: (R, w, h) => bent(slants(near2(R), w, h)) };
  /* ['quilt', how]: stamps of 2 by 2 cells, and the stamps follow a rule, but none of them is flipped. how: 'half' the first lies like the last, the second like the last but one … · 'right', 'left' every row of stamps is moved by one · 'spin' the same stamp, a quarter turn further with every step */
  const SPIN = [0, 1, 3, 2];
  K.quilt = {
    key: ([, how], w, h) => (x, y) => { const a = x >> 1, b = y >> 1, c = (y % 2) * 2 + x % 2, W2 = w >> 1, H2 = h >> 1, i = b * W2 + a; return how === 'half' ? `${Math.min(i, W2 * H2 - 1 - i)}.${c}` : how === 'spin' ? SPIN.indexOf(c) - a - b + 16 & 3 : `${(how === 'right' ? a - b + W2 : a + b) % W2}.${c}`; },
    w: R => R[1] === 'spin' ? 3.8 : 3.4, say: ([, how]) => how === 'spin' ? 'one little stamp, turned on with every step' : how === 'half' ? 'little stamps, the first like the last' : 'little stamps, every row of them moved by one',
    wave: (R, w) => (x, y) => (y >> 1) * (w >> 1) + (x >> 1), line: (R, w, h) => thin(borders((x, y) => (x >> 1) + '.' + (y >> 1), w, h)), near: () => ['half', 'right', 'left', 'spin'].map(q => ['quilt', q])
  };

  /* along a way: ['way', name, m, turn]: the same m cells in turn along a path. name: page, snake, snail; turn: 0 to 7, the picture turned and mirrored so that the way starts in another corner */
  const WAY = {}, HOW = { page: 'line by line, like a page', snake: 'to and fro, like a snake', snail: 'inwards, like a snail' };
  function way(name, turn, w, h) {
    const id = [name, turn, w, h].join(); if (WAY[id]) return WAY[id]; const flip = turn & 4, ww = flip ? h : w, hh = flip ? w : h, l = [];
    if (name === 'snail') { let x0 = 0, y0 = 0, x1 = ww - 1, y1 = hh - 1; while (x0 <= x1 && y0 <= y1) { for (let x = x0; x <= x1; x++) l.push([x, y0]); y0++; for (let y = y0; y <= y1; y++) l.push([x1, y]); x1--; if (y0 <= y1) { for (let x = x1; x >= x0; x--) l.push([x, y1]); y1--; } if (x0 <= x1) { for (let y = y1; y >= y0; y--) l.push([x0, y]); x0++; } } }
    else for (let y = 0; y < hh; y++) for (let k = 0; k < ww; k++) l.push([name === 'snake' && y % 2 ? ww - 1 - k : k, y]);
    return WAY[id] = l.map(([x, y]) => { const a = turn & 1 ? ww - 1 - x : x, b = turn & 2 ? hh - 1 - y : y; return flip ? a * w + b : b * w + a; });
  }
  K.way = {
    key: (R, w, h) => { const at = Array(w * h); way(R[1], R[3], w, h).forEach((i, k) => { at[i] = k % R[2]; }); return (x, y) => at[y * w + x]; }, w: R => ({ page: 2.2, snake: 2.8, snail: 3 })[R[1]] + 0.1 * R[2], say: R => `the same ${num(R[2])} ${HOW[R[1]]}`,
    wave: (R, w, h) => { const at = Array(w * h); way(R[1], R[3], w, h).forEach((i, k) => { at[i] = Math.floor(k / R[2]); }); return (x, y) => at[y * w + x]; },
    line: (R, w, h) => { const l = way(R[1], R[3], w, h); if (R[1] !== 'page') return bent(through(l, w)); const n = R[3] & 4 ? h : w; return bent(range(l.length / n).map(k => through(l.slice(k * n, k * n + n), w)).join('')); }
  };

  /* ---------- who hangs together with whom ---------- */
  const NET = new Map(), ROOT = new Int8Array(99);
  /** For the first family: cls the class of every cell, tw how its value follows from the value of the first cell of the class (the number of a perm), may which values that one can have (bits), mem the cells of every class, order the cells wave by wave. */
  function net(R, w, h) {
    const id = w + '.' + h + '.' + R.join(), old = NET.get(id); if (old) return old; const n = w * h, cls = new Uint8Array(n).fill(255), tw = new Uint8Array(n).fill(HOME), mem = [], may = [], T = K[R[0]], N = { cls, tw, mem, may, kin: [], order: null }; NET.set(id, N);
    if (T.key) { const f = T.key(R, w, h), at = new Map(); for (let i = 0; i < n; i++) { const k = f(i % w, Math.floor(i / w)); let c = at.get(k); if (c === undefined) { c = mem.length; at.set(k, c); mem.push([]); may.push(15); } cls[i] = c; mem[c].push(i); } return N; }
    const L_ = T.links(R, w, h).map(([f, p]) => { const to = new Int8Array(n).fill(-1), from = new Int8Array(n).fill(-1); for (let i = 0; i < n; i++) { const q = f(i % w, Math.floor(i / w)); if (q && q[0] >= 0 && q[1] >= 0 && q[0] < w && q[1] < h) { const j = q[1] * w + q[0]; to[i] = j; from[j] = i; } } return [to, from, PN[p], BACK[PN[p]]]; });
    for (let i = 0; i < n; i++) { if (cls[i] < 255) continue; const c = mem.length, todo = [i]; mem.push([i]); may.push(15); cls[i] = c; while (todo.length) { const j = todo.pop(); for (const l of L_) for (let d = 0; d < 2; d++) { const k = l[d][j]; if (k < 0) continue; const t = THEN[tw[j]][l[2 + d]]; if (cls[k] === 255) { cls[k] = c; tw[k] = t; mem[c].push(k); todo.push(k); } else if (tw[k] !== t) for (let v = 0; v < 4; v++) if (GO[tw[k]][v] !== GO[t][v]) may[c] &= ~(1 << v); } } }
    for (const m of mem) m.sort((a, b) => a - b); return N;
  }
  /** Does it fit all that can be seen? -1, or how many cells confirm it. ROOT then holds the values of the classes. It stops at the first no. */
  function sure(N, c) {
    ROOT.fill(-1, 0, N.mem.length); let n = 0; for (let i = 0; i < c.length; i++) { const v = c[i]; if (v < 0) continue; const k = N.cls[i], r = GO[BACK[N.tw[i]]][v]; if (ROOT[k] < 0) { if (!(N.may[k] >> r & 1)) return -1; ROOT[k] = r; } else if (ROOT[k] === r) n++; else return -1; }
    return n;
  }
  const mayBe = (N, k) => [...V].filter((_, v) => N.may[k] >> v & 1).join(''), from = (N, i, root) => V[GO[N.tw[i]][V.indexOf(root)]];      // for the ideas: the values the first cell of a class may have, and what the others get from it
  const told = (N, i) => { const r = ROOT[N.cls[i]]; return r < 0 ? null : V[GO[N.tw[i]][r]]; };
  /** null, or { sure, says: [value or null, one for every covered cell] } */
  function quickRead(R, D) {
    const F = L[R[0]]; if (F) { if (F.faults(R, D.t, D.w, D.h).length) return null; return { sure: F.sure ? F.sure(R, D.t, D.w, D.h) : 9, says: D.holes.map(i => { const l = open(R, D, i); return l.length === 1 ? l[0] : null; }) }; }
    const N = net(R, D.w, D.h), n = sure(N, D.c || (D.c = code(D.t))); return n < 0 ? null : { sure: n, says: D.holes.map(i => told(N, i)) };
  }
  /** Second family: the values that a covered cell can have, as far as its neighbours in the rule can be seen. */
  const open = (R, D, i) => { const F = L[R[0]], v = D.t.slice(); return [...'.' + D.inks].filter(c => { v[i] = c; return !F.faults(R, v, D.w, D.h).some(q => q.i === i || q.from.includes(i)); }); };
  const orderOf = (R, w, h) => { const N = net(R, w, h); if (!N.order) { const at = waveOf(R, w, h); N.order = range(w * h).sort((a, b) => at(a) - at(b) || a - b); } return N.order; };
  /** Who else belongs to this cell, the nearest first. */
  const kin = (R, w, h, i) => { const N = net(R, w, h); if (N.kin[i]) return N.kin[i]; const at = waveOf(R, w, h), away = j => Math.abs(j % w - i % w) + Math.abs(Math.floor(j / w) - Math.floor(i / w)) + (at(j) > at(i) ? 0.5 : 0); return N.kin[i] = N.mem[N.cls[i]].filter(j => j !== i).sort((a, b) => away(a) - away(b)); };
  /** What this reading says about one cell, and which cells say so: [{ c, j }]. */
  function sayers(R, D, i) {
    if (L[R[0]]) return open(R, D, i).map(c => ({ c, j: null })); const N = net(R, D.w, D.h), o = [], c = D.c || (D.c = code(D.t));
    for (const j of kin(R, D.w, D.h, i)) if (c[j] >= 0) o.push({ c: V[GO[N.tw[i]][GO[BACK[N.tw[j]]][c[j]]]], j }); return o;
  }
  const waveOf = (R, w, h) => { const f = kind(R).wave(R, w, h); return i => f(i % w, Math.floor(i / w)); };
  /** The whole look at one reading: how often it holds, how many cells say no, and the first of them: { sure, off, bad: { i, want, from: [cells that say so] } | null }. */
  function read(R, D) {
    const { w, h, t } = D; if (L[R[0]]) { const at = waveOf(R, w, h), F = L[R[0]].faults(R, t, w, h).sort((a, b) => at(a.i) - at(b.i) || a.i - b.i); return { sure: L[R[0]].sure ? L[R[0]].sure(R, t, w, h) : 0, off: F.length, bad: F[0] || null }; }
    const N = net(R, w, h), c = D.c || (D.c = code(t)), first = []; let n = 0, off = 0, bad = null;
    for (const i of orderOf(R, w, h)) { if (c[i] < 0) continue; const k = N.cls[i], v = GO[BACK[N.tw[i]]][c[i]]; if (!first[k]) { first[k] = { i, v }; if (!(N.may[k] >> v & 1)) { off++; bad = bad || { i, want: null, from: [] }; } } else if (first[k].v === v) n++; else { off++; bad = bad || { i, want: V[GO[N.tw[i]][first[k].v]], from: [first[k].i] }; } }
    return { sure: n, off, bad };
  }

  /* ---------- every reading there is for a picture of this size ---------- */
  const LIB = {}, TALK = {};
  function library(w, h) {
    const id = w + '.' + h; if (LIB[id]) return LIB[id]; const l = [], sq = w === h, all = [SAME, ...PAIRS, ...TWICE], add = (...R) => l.push(R);
    for (const p of all) { add('lr', w - 1, p); add('tb', h - 1, p); add('half', p); add('down', p); if (sq) add('up', p); }
    if (sq) for (const p of all.concat(FOUR)) add('turn', p);
    for (let a = 2; a <= 2 * w - 4; a++) if (a !== w - 1) for (const p of [SAME, '.obg', 'b.og']) add('lr', a, p); for (let a = 2; a <= 2 * h - 4; a++) if (a !== h - 1) for (const p of [SAME, '.obg', 'b.og']) add('tb', a, p);
    for (let dx = 0; dx < w; dx++) for (let dy = dx ? 1 - h : 1; dy < h; dy++) for (const p of [SAME, '.obg', 'b.og']) add('shift', dx, dy, p);
    for (let p = 1; p <= w; p++) for (let q = 1; q <= h; q++) { if (p === w && q === h) continue; add('per', p, q); if (p <= 3 || p === w) if (q <= 3 || q === h) for (const s of ['.obg', 'b.og', '.gob', '.bgo', ...ROUND]) { if (p < w) add('per', p, q, s, SAME); if (q < h) add('per', p, q, SAME, s); if (p < w && q < h) add('per', p, q, s, s); } }
    for (const s of [1, -1, 2, -2, 3, -3]) if (Math.abs(s) < w - 1) { for (const p of [SAME, '.obg', 'b.og', ...ROUND]) add('slide', s, 0, p); for (let p = 2; p <= w; p++) add('slide', s, p, SAME); }
    for (const s of [2, -2, 3, -3]) if (Math.abs(s) < h - 1) { add('climb', s, 0); for (let q = 2; q <= h; q++) add('climb', s, q); }
    for (const m of [0, 2, 3]) add('frames', m);
    for (let a = -1; a <= w; a++) for (let b = -1; b <= h; b++) for (const how of ['max', 'sum']) { for (const m of [0, 2, 3, 4]) add('ring', a, b, how, m); add('ring', a + 0.5, b, how, 0); add('ring', a, b + 0.5, how, 0); add('ring', a + 0.5, b + 0.5, how, 0); } for (const [a, b] of [[0, 0], [w - 1, 0], [0, h - 1], [w - 1, h - 1]]) for (const m of [0, 2, 3]) add('ring', a, b, 'min', m);
    for (let m = 2; m <= 5; m++) { add('way', 'page', m, 0); add('way', 'page', m, 4); for (const t of [0, 1, 4, 6]) add('way', 'snake', m, t); for (let t = 0; t < 8; t++) add('way', 'snail', m, t); }
    return LIB[id] = l;
  }
  const NETS = {}, nets = (w, h) => NETS[w + '.' + h] = NETS[w + '.' + h] || library(w, h).map(R => { const N = net(R, w, h); N.plain = N.tw.every(t => t === HOME); return N; });
  /** The ones that somebody holds without being asked twice: only they are said aloud. */
  function talk(w, h) {
    const id = w + '.' + h; if (TALK[id]) return TALK[id]; const l = [], sq = w === h, add = (...R) => l.push(R);
    for (const p of [SAME, '.obg', 'b.og', '.gob', '.bgo']) { add('lr', w - 1, p); add('tb', h - 1, p); add('half', p); if (sq) { add('turn', p); add('down', p); add('up', p); } }
    for (let a = 3; a <= 2 * w - 5; a++) if (a !== w - 1) add('lr', a, SAME); for (let a = 3; a <= 2 * h - 5; a++) if (a !== h - 1) add('tb', a, SAME);
    add('per', w, 1); add('per', 1, h); for (let p = 2; p <= w; p++) for (let q = 2; q <= h; q++) if ((p < w || q < h) && (p < w - 1 || p === w) && (q < h - 1 || q === h)) add('per', p, q);
    for (const s of [1, -1, 2, -2]) add('slide', s, 0, SAME); add('frames', 0); for (const [a, b] of [[0, 0], [w - 1, 0], [0, h - 1], [w - 1, h - 1]]) add('ring', a, b, 'max', 0);
    for (const m of [3, 4]) { add('way', 'page', m, 0); add('way', 'page', m, 4); add('way', 'snake', m, 0); add('way', 'snake', m, 4); }
    return TALK[id] = l;
  }

  /* ---------- what nobody would call a rule of the picture, but what may say something else: two rows alike, one colour always beside another, as many in every row ---------- */
  /** Returns true if one of these fits and wants another value in a covered cell. */
  function whisper(D, full) {
    const { w, h, t, holes } = D, at = (x, y) => x < 0 || y < 0 || x >= w || y >= h ? null : t[y * w + x], lines = [range(h).map(y => range(w).map(x => y * w + x)), range(w).map(x => range(h).map(y => y * w + x))];
    for (const l of lines) for (const a of l) { const cov = a.filter(i => t[i] === '?'); if (!cov.length) continue; for (const b of l) { if (a === b) continue; for (const c of [b, b.slice().reverse()]) { let n = 0, full_ = 0, same = true; a.forEach((i, k) => { if (t[i] === '?' || t[c[k]] === '?') return; n++; if (t[i] !== '.') full_++; if (t[i] !== t[c[k]]) same = false; }); if (same && n >= 4 && full_ > 1 && a.some((i, k) => t[i] === '?' && t[c[k]] !== '?' && t[c[k]] !== full[i])) return true; } } }
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]) for (const A of D.inks) { const seen = {}; let n = 0; const says = []; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { if (at(x, y) !== A) continue; const b = at(x + dx, y + dy); if (b === null) continue; if (b === '?') says.push((y + dy) * w + x + dx); else { seen[b] = 1; n++; } } const l = Object.keys(seen); if (says.length && l.length === 1 && n >= (l[0] === '.' ? 5 : 4) && says.some(i => full[i] !== l[0])) return true; }
    /* one colour in pairs, or never side by side: every cell of it that has all its neighbours in sight has as many of its own beside it */
    for (const A of D.inks) { const own = (v, x, y) => [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => x + a < 0 || y + b < 0 || x + a >= w || y + b >= h ? null : v[(y + b) * w + x + a]), all = v => range(w * h).filter(i => v[i] === A).map(i => own(v, i % w, Math.floor(i / w))), n = l => l.filter(c => c === A).length, s = all(t), k = s.filter(l => !l.includes('?')).map(n); if (k.length > 3 && k[0] < 2 && k.every(q => q === k[0]) && s.every(l => n(l) <= k[0]) && all(full).some(l => n(l) !== k[0])) return true; }
    for (const l of lines) for (const c of ['*', ...D.inks]) { const is = v => v !== '?' && (c === '*' ? v !== '.' : v === c), whole = l.map((a, k) => [k, a]).filter(([, a]) => a.every(i => t[i] !== '?')).map(([k, a]) => [k, a.filter(i => is(t[i])).length]); if (whole.length < 3) continue; const d = (whole[1][1] - whole[0][1]) / (whole[1][0] - whole[0][0]); const says = k => whole[0][1] + d * (k - whole[0][0]); if (!whole.every(([k, n]) => n === says(k)) || !d && !whole[0][1]) continue; const part = l.map((a, k) => [a, says(k), a.filter(i => t[i] === '?').length]).filter(q => q[2]); if (part.some(([a, n, c]) => { const v = a.filter(i => is(t[i])).length; return v > n || v + c < n; })) continue; if (part.some(([a, n]) => a.filter(i => is(full[i])).length !== n)) return true; }
    return false;
  }

  /** Plain rules that count or compare: the same pieces in every row (column, both), three lines side by side alike, all stamps in every row of stamps, three of each. True if one fits all that is seen and cannot be so in the full picture. */
  function tally(D, full) {
    const { w, h, t } = D, key = l => l.slice().sort().join(''), shut = l => l.includes('?'), Y = v => range(h).map(y => v.slice(y * w, y * w + w)), X = v => range(w).map(x => range(h).map(y => v[y * w + x]));
    const kit = l => { const f = l.filter(q => !shut(q)).map(key); return f.length && new Set(f).size === 1 ? [f[0], f.length] : null; }, may = (l, K) => l.every(q => { const left = [...K]; return q.every(c => { if (c === '?') return true; const i = left.indexOf(c); if (i < 0) return false; left.splice(i, 1); return true; }); }), off = (l, K) => l.some(q => key(q) !== K);
    const rows = Y(t), cols = X(t), R = kit(rows), C = kit(cols), r = R && may(rows, R[0]) && off(Y(full), R[0]), c = C && may(cols, C[0]) && off(X(full), C[0]); if (r && R[1] > 2 || c && C[1] > 2 || (r || c) && R && C && may(rows, R[0]) && may(cols, C[0])) return true;
    const sole = (l, K) => l.every(q => { const left = [...K]; for (const x of q) if (x !== '?') left.splice(left.indexOf(x), 1); return new Set(left).size < 2; }); if (r && sole(rows, R[0]) || c && sole(cols, C[0])) return true;      // it even says what is under every cover
    for (const [l, f] of [[rows, Y(full)], [cols, X(full)]]) for (let i = 0; i + 2 < l.length; i++) for (let n = 3; i + n <= l.length; n++) { let sure = 0, ok = true; const seen = new Set(); for (let k = 0; k < l[0].length && ok; k++) { let was = null; for (let j = i; j < i + n; j++) { const v = l[j][k]; if (v === '?') continue; seen.add(v); if (was === null) was = v; else if (was === v) sure++; else { ok = false; break; } } } if (!ok) break; if (sure > 5 && seen.size > 1 && range(n).some(j => f[i + j].join() !== f[i].join())) return true; }
    if (w === 6 && h === 6) { const S = v => range(9).map(b => [0, 1, 6, 7].map(k => v[Math.floor(b / 3) * 12 + b % 3 * 2 + k]).join('')), s = S(t), z = S(full), at = s.map((q, b) => q.includes('?') ? b : -1).filter(b => b >= 0), kinds = [...new Set(s.filter(q => !q.includes('?')))]; if (at.length === 1 && kinds.length === 3) { const b = at[0], n = k => s.filter(q => q === k).length; if (kinds.map(n).sort().join() === '2,3,3' && n(z[b]) === 3) return true; for (const line of [i => Math.floor(i / 3), i => i % 3]) { const g = range(3).map(k => range(9).filter(i => line(i) === k)), own = g[line(b)], others = own.filter(i => i !== b); if (g.every(q => q === own || new Set(q.map(i => s[i])).size === 3) && s[others[0]] !== s[others[1]] && others.some(i => s[i] === z[b])) return true; } } }
    return false;
  }

  /** One colour alone (`has`: the signs that show it): does a plain reading fit all of it that can be seen, and want it somewhere else under the covers? */
  function alone(D, full, has) {
    const c = D.t.map(v => v === '?' ? -1 : +has.includes(v)), b = Int8Array.from(c); return nets(D.w, D.h).some(N => { if (!N.plain || sure(N, b) < 6) return false; let ones = 0; for (const m of N.mem) { const n = m.filter(i => c[i] === 1).length; if (n > 1) ones += n - 1; } return ones > 0 && D.holes.some(i => { const r = ROOT[N.cls[i]]; return r >= 0 && r !== +has.includes(full[i]); }); });
  }

  /* ---------- why this answer? ---------- */
  const data = it => { const D = it.data; return D.holes ? D : Object.assign({}, D, { t: [...D.t], holes: [...D.t].map((c, i) => c === '?' ? i : -1).filter(i => i >= 0) }); };
  /** right · breaks (R: the reading that gives this answer, bad: the cell that says no, by: who says what for each cell) · none (off: so many cells that no reading gives) */
  function reason(it, a) {
    const D = data(it); if (a === it.answer) return { end: 'right' }; const wrong = D.holes.map((_, k) => k).filter(k => a[k] !== it.answer[k]);
    const F = L[D.rule[0]]; if (F && F.own) { const x = F.own(D.rule, D, filled(D, a)); if (x) return { end: 'breaks', R: D.rule, bad: { i: x.i, want: null, from: x.from }, by: [], say: x.say }; }
    const test = R => { const by = D.holes.map(i => sayers(R, D, i)), mine = by.map((l, k) => l.find(q => q.c === a[k])); if (wrong.some(k => !mine[k] || L[R[0]] && by[k].length > 1) || by.some((l, k) => l.length && !mine[k])) return null; const x = read(R, D); return x.bad && x.bad.want !== null ? Object.assign(x, { R, by: mine }) : null; };
    const door = D.door && test(D.door); if (door) return Object.assign({ end: 'breaks' }, door);
    const name = kind(D.rule).say(D.rule, D.w, D.h);      // the right thought with a slip isn’t called wrong
    let best = null; for (const R of talk(D.w, D.h).concat(near(D.rule, D.w, D.h))) { if (TR.same(R, D.rule) || kind(R).square && D.w !== D.h || kind(R).say(R, D.w, D.h) === name) continue; const x = test(R); if (!x || x.sure < 3) continue; x.score = kind(R).w(R, D.w, D.h) - 3 * x.sure / (x.sure + x.off); if (!best || x.score < best.score) best = x; }
    return best && best.sure >= best.off ? Object.assign({ end: 'breaks' }, best) : { end: 'none', off: wrong.length };
  }
  /** Readings one step away from the right one: the same thought with another direction, corner, length. */
  const near = (R, w, h) => kind(R).near ? kind(R).near(R, w, h) : R[0] === 'way' ? [3, 4].flatMap(m => range(8).map(t => ['way', R[1], m, t])) : R[0] === 'ring' ? [[0, 0], [w - 1, 0], [0, h - 1], [w - 1, h - 1], [w >> 1, h >> 1], [w - 1 >> 1, h - 1 >> 1]].flatMap(([a, b]) => ['max', 'sum'].map(q => ['ring', a, b, q, R[4]])) : R[0] === 'slide' ? [1, -1, 2, -2].map(s => ['slide', s, 0, SAME]) : [];

  /* ---------- drawing ---------- */
  const layout = (D, box) => { const c = Math.max(24, Math.floor(Math.min((box.w - 8) / D.w, (box.h - 8) / D.h, 70))); return { c, w: c * D.w, h: c * D.h }; };
  const piece = (c, cls, style) => `<svg viewBox="-10 -10 20 20" aria-hidden="true">${c === '.' ? '' : `<g${cls ? ` class="${cls}"` : ''}${style ? ` style="${style}"` : ''}>${W.tile(c)}</g>`}</svg>`;
  /** What stands in a cell. o: { fly: [dx, dy] it comes from there, no: what a rule wanted here } */
  const face = (c, o) => {
    if (o && o.no !== undefined) { const put = (v, x, y) => `<g transform="translate(${x} ${y}) scale(.56)">${v === '.' ? `<rect class="${ID}-none" x="-7.500" y="-7.500" width="15" height="15" rx="3"/>` : W.tile(v)}</g>`; return `<svg viewBox="-10 -10 20 20" aria-hidden="true"><g class="${ID}-want"${o.fly ? ` style="--dx:${f1(o.fly[0] * U)}px;--dy:${f1(o.fly[1] * U)}px"` : ''}>${put(o.no, -4, -4)}<path class="${ID}-cross" d="M-9.200 1.200 1.200-9.200"/></g>${put(c, 4.300, 4.300)}</svg>`; }
    return piece(c, o && o.fly ? ID + '-fly' : '', o && o.fly ? `--dx:${f1(o.fly[0] * U)}px;--dy:${f1(o.fly[1] * U)}px` : '');
  };
  const cover = '<b>?</b>', hole = c => c === '_' ? cover : face(c);
  function plate(it, w, box) {
    const D = data(it), g = layout(D, box), end = !!w.won; last = box;
    const cells = D.t.map((c, i) => { const k = D.holes.indexOf(i), at = `data-at="c${i}"`, x = i % D.w, y = Math.floor(i / D.w); if (k < 0) return `<div class="${ID}-c" ${at}>${face(c)}</div>`;
      const v = w.a[k]; return `<button class="${ID}-c ${ID}-hole${v === '_' ? ' ' + ID + '-shut' : ''}${w.i === k && !end ? ' ' + ID + '-on' : ''}${w.old ? ' ' + ID + '-old' : ''}${end ? ' ' + ID + '-won' : ''}" data-do="h${k}" ${at} aria-label="Row ${y + 1}, cell ${x + 1}: ${v === '_' ? 'covered' : WORD[v]}"${end ? '' : ` aria-pressed="${w.i === k}"`}>${hole(v)}</button>`; }).join('');
    return `<div class="${ID}" style="--c:${g.c}px;width:${g.w}px;height:${g.h}px"><div class="${ID}-sheet" style="grid-template-columns:repeat(${D.w},var(--c))">${cells}</div>${kind(D.rule).sills ? kind(D.rule).sills(D.rule, D.h).map(y => `<i class="${ID}-sill" style="top:calc(${y}*var(--c))"></i>`).join('') : ''}<div class="${ID}-lay" data-at="lay">${end ? over(D, D.rule, true, filled(D, w.a)) : ''}</div></div>`;
  }
  const filled = (D, a) => { const v = D.t.slice(); D.holes.forEach((i, k) => { v[i] = a[k]; }); return v; };
  /** The rule, drawn over the picture. */
  const over = (D, R, ok, full) => { const line = kind(R).line(R, D.w, D.h, full || D.t), s = (ok ? `<path class="${ID}-done" d="${D.holes.map(i => `M${i % D.w * U + 1.2} ${Math.floor(i / D.w) * U + 1.2}h${U - 2.4}v${U - 2.4}h${2.4 - U}z`).join('')}"/>` : '') + line; return s ? `<svg class="${ok ? ID + '-yes' : ''}" viewBox="0 0 ${D.w * U} ${D.h * U}" aria-hidden="true">${s}</svg>` : ''; };
  const tools = (it, w) => { const D = it.data, now = w.a[w.i]; return `<div class="${ID}-keys">${[...D.inks, '.'].map(c => `<button class="key" data-do="i${c}" aria-label="${WORD[c]}" aria-pressed="${now === c}">${c === '.' ? `<svg viewBox="-10 -10 20 20" aria-hidden="true"><rect class="${ID}-none" x="-7.500" y="-7.500" width="15" height="15" rx="3"/></svg><b>empty</b>` : piece(c)}</button>`).join('')}</div>`; };

  /* ---------- the run ---------- */
  /** The reading goes over the picture, wave after wave, and lights what it explains: until the end, or until the cell that says no. */
  function walk(it, R, a, bad, by) {
    const D = data(it), { w, h } = D, at = waveOf(R, w, h), full = filled(D, a), N = K[R[0]] ? net(R, w, h) : null, film = !bad && kind(R).film ? kind(R).film(R, w, h, full) : null;
    const steps = [{ at: 'lay', show: over(D, R, !bad, full), ok: true, t: 'lay' }], waves = film || [...new Set(range(full.length).map(at))].sort((x, y) => x - y).map(n => range(full.length).filter(i => at(i) === n)), pack = Math.max(1, Math.ceil(waves.length / 7)), dir = (i, j) => [j % w - i % w, Math.floor(j / w) - Math.floor(i / w)];
    const source = (i, k) => { const q = by && by[k]; if (q && q.j !== null && q.j !== undefined) return q.j; const l = sayers(R, D, i).filter(x => x.c === full[i] && x.j !== null); return l.length ? l[0].j : null; };
    for (let n = 0; n < waves.length; n++) {
      const t = 'w' + Math.floor(n / pack), now = waves[n], stop = bad && now.includes(bad.i);
      for (const i of now) { if (stop && i === bad.i) continue; const k = D.holes.indexOf(i); if (stop && k < 0 && !bad.from.includes(i)) continue; const j = k < 0 ? null : source(i, k); steps.push({ at: 'c' + i, show: k < 0 ? null : face(full[i], j === null ? null : { fly: dir(i, j) }), ok: true, t }); if (j !== null && N && !now.includes(j)) steps.push({ at: 'c' + j, show: null, ok: true, t }); }
      if (stop) { for (const j of bad.from) steps.push({ at: 'c' + j, show: null, ok: true, t: 'x' }); steps.push({ at: 'c' + bad.i, show: bad.want === null ? null : face(full[bad.i], { no: bad.want, fly: bad.from.length && N ? dir(bad.i, bad.from[0]) : null }), ok: false, t: 'x' }); break; }
    }
    return steps;
  }
  const row = (D, i) => Math.floor(i / D.w) + 1, broken = (D, q) => q.say || (perm(D.rule) !== SAME && TR.same(q.R, D.rule.slice(0, -1).concat(SAME)) ? `Nearly: the place is right, but the sign changes. Look at row ${row(D, q.bad.i)}.` : '') || `“${cap(kind(q.R).say(q.R, D.w, D.h))}”? Row ${row(D, q.bad.i)} says no.`;
  const NONE = (off, n) => off === n ? n === 1 ? 'I know no rule that puts this here.' : 'I know no rule that gives these cells.' : `${cap(num(off))} of your ${num(n)} cells ${off === 1 ? 'doesn’t' : 'don’t'} fit.`;

  const P = TR.place({
    id: 'missing.grids', name: 'Missing piece', world: 'pictures', version: 1, ruleFits: true, plateAgain: true,
    how: 'Some cells of the picture are covered. What you can see tells you what is under them. The keys fill the marked cell; tap another covered cell to fill that one. Empty is an answer, too.',
    levels: ['Mirrors and patterns', 'Upside down, woven', 'Off the middle, swapped', 'Two pictures in one', 'Follow it, count it', 'Stamps, stones, edges'],
    ideas: [], script: {}, controls: () => null, K, L, net, mayBe, from, library, talk, read, quickRead, sayers, reason, whisper, tally, data, near, borders, through, range, cap, num, on, back, then, perm, swapped, WORD, SAME, PAIRS, TWICE, ROUND, FOUR, thin, bent, dash, way,

    start: it => ({ a: '_'.repeat([...it.data.t].filter(c => c === '?').length), i: 0 }),
    plate, tools,
    toolsHeight: () => 54,
    tap(it, w, id) {
      const n = w.a.length; if (/^h\d$/.test(id)) { const k = +id[1]; return k >= n || k === w.i ? w : Object.assign({}, w, { i: k }); }
      if (id === 'next' || id === 'prev') return n < 2 ? w : Object.assign({}, w, { i: (w.i + (id === 'next' ? 1 : n - 1)) % n });
      if (id[0] !== 'i' || id.length !== 2 || !(it.data.inks + '.').includes(id[1])) return w; const a = w.a.slice(0, w.i) + id[1] + w.a.slice(w.i + 1), open = range(n).map(k => (w.i + 1 + k) % n).find(k => a[k] === '_');
      return a === w.a && open === undefined ? w : Object.assign({}, w, { a, i: open === undefined ? w.i : open });
    },
    main(it, w) { const n = [...w.a].filter(c => c === '_').length; return { label: 'Check', ready: !n, final: true, why: n === w.a.length ? 'Fill the marked cell first.' : n === 1 ? 'One cell is still covered.' : `${cap(num(n))} cells are still covered.` }; },
    value: (it, w) => w.a, fill: (it, a) => ({ a, i: 0 }), judge: (it, a) => ({ right: a === it.answer }),
    keys(it) { const k = { ArrowRight: 'next', ArrowLeft: 'prev', ArrowDown: 'next', ArrowUp: 'prev', e: 'i.', 0: 'i.' }; [...it.data.inks, '.'].forEach((c, i) => { k[i + 1] = 'i' + c; if (c !== '.') k[c] = 'i' + c; }); return k; },
    run(it, a) {
      const D = data(it), q = reason(it, a), next = { a, i: 0, old: 1 };
      if (q.end === 'right') return { end: 'right', say: it.data.win, steps: walk(it, D.rule, a), work: { a, i: 0, won: 1 } };
      if (q.end === 'breaks') return { end: 'breaks', say: broken(D, q), steps: walk(it, q.R, a, q.bad, q.by), work: next };
      return { end: 'none', say: NONE(q.off, a.length), steps: [], work: next };
    },
    tell(it) { return { say: it.data.why, steps: walk(it, it.data.rule, it.answer), work: { a: it.answer, i: 0, won: 1 } }; },
    refuted(it, a) { const q = reason(it, a); return q.end === 'breaks' ? { at: 'c' + q.bad.i } : null; },
    why: it => it.data.why,
    words(it, w) { const D = data(it); return range(D.h).map(y => `Row ${y + 1}: ` + range(D.w).map(x => { const i = y * D.w + x, k = D.holes.indexOf(i); return k < 0 ? WORD[D.t[i]] : w.a[k] === '_' ? 'covered' : `covered, now ${WORD[w.a[k]]}`; }).join(', ') + '.').join(' '); },
    looks: it => [{ a: it.answer.slice(0, 1) + '_'.repeat(it.answer.length - 1), i: Math.min(1, it.answer.length - 1) }, { a: it.answer, i: 0, old: 1 }, { a: it.answer, i: 0, won: 1 }],
    thumb(it, box) {
      const D = data(it), s = 68 / Math.max(D.h, D.w * 68 / 156), x0 = (160 - s * D.w) / 2, y0 = (72 - s * D.h) / 2; let o = `<rect x="${f1(x0)}" y="${f1(y0)}" width="${f1(s * D.w)}" height="${f1(s * D.h)}" rx="2" fill="none" stroke="currentColor" stroke-width="1"/>`;
      D.t.forEach((c, i) => { const k = D.holes.indexOf(i), v = k < 0 ? c : it.answer[k], x = x0 + (i % D.w) * s, y = y0 + Math.floor(i / D.w) * s; if (k >= 0) o += `<rect x="${f1(x + 0.6)}" y="${f1(y + 0.6)}" width="${f1(s - 1.2)}" height="${f1(s - 1.2)}" rx="1.500" fill="none" stroke="var(--mark)" stroke-width="1.400"/>`; if (v !== '.') o += `<g transform="translate(${f1(x + s / 2)} ${f1(y + s / 2)}) scale(${(s / U).toFixed(3)})">${W.tile(v)}</g>`; });
      return `<svg viewBox="0 0 160 72" width="${box.w}" height="${box.h}" aria-hidden="true">${o}</svg>`;
    }
  });

  /* ---------- making a puzzle ---------- */
  /** Players who don't look for a rule: what every one of them puts under the covers. */
  const lines = (D, i, down) => range(down ? D.h : D.w).map(k => down ? k * D.w + i % D.w : Math.floor(i / D.w) * D.w + k), often = l => { const n = {}; for (const c of l) n[c] = (n[c] || 0) + 1; return Object.keys(n).sort((a, b) => n[b] - n[a])[0] || '.'; };
  const beside = (dx, dy) => (D, i) => { let x = i % D.w + dx, y = Math.floor(i / D.w) + dy; while (x >= 0 && y >= 0 && x < D.w && y < D.h && D.t[y * D.w + x] === '?') { x += dx; y += dy; } return x >= 0 && y >= 0 && x < D.w && y < D.h ? D.t[y * D.w + x] : '.'; };
  const partner = f => (D, i) => { const j = f(i % D.w, Math.floor(i / D.w), D.w, D.h); return D.t[j] === '?' ? often(D.t.filter(c => c !== '?')) : D.t[j]; };
  /** Looks for the row (or the column) that is most like this one, and copies it. */
  const like = down => (D, i) => { const own = lines(D, i, down), k = own.indexOf(i); let best = '.', top = -1; for (let q = 0; q < (down ? D.w : D.h); q++) { const l = lines(D, down ? q : q * D.w, down); if (l[0] === own[0] || D.t[l[k]] === '?') continue; let n = 0; own.forEach((j, z) => { if (D.t[j] !== '?' && D.t[j] === D.t[l[z]]) n++; }); if (n > top) { top = n; best = D.t[l[k]]; } } return best; };
  /** The same, but what differs counts against it. */
  const net_ = down => (D, i) => { const own = lines(D, i, down), k = own.indexOf(i); let best = '.', top = -99; for (let q = 0; q < (down ? D.w : D.h); q++) { const l = lines(D, down ? q : q * D.w, down); if (l[0] === own[0] || D.t[l[k]] === '?') continue; let n = 0; own.forEach((j, z) => { if (D.t[j] !== '?' && D.t[l[z]] !== '?') n += D.t[j] === D.t[l[z]] ? 1 : -1; }); if (n > top) { top = n; best = D.t[l[k]]; } } return best; };
  const LAZY = {
    above: beside(0, -1), below: beside(0, 1), left: beside(-1, 0), right: beside(1, 0), 'up left': beside(-1, -1), 'up right': beside(1, -1), empty: () => '.', commonest: D => often(D.t.filter(c => c !== '?')), 'commonest colour': D => often(D.t.filter(c => c !== '?' && c !== '.')), 'commonest in the row': (D, i) => often(lines(D, i).map(j => D.t[j]).filter(c => c !== '?')), 'commonest in the column': (D, i) => often(lines(D, i, true).map(j => D.t[j]).filter(c => c !== '?')),
    'commonest around': (D, i) => often([[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => [i % D.w + a, Math.floor(i / D.w) + b]).filter(([x, y]) => x >= 0 && y >= 0 && x < D.w && y < D.h).map(([x, y]) => D.t[y * D.w + x]).filter(c => c !== '?')), mirror: partner((x, y, w) => y * w + w - 1 - x), lake: partner((x, y, w, h) => (h - 1 - y) * w + x), 'upside down': partner((x, y, w, h) => (h - 1 - y) * w + w - 1 - x), 'two back': beside(-2, 0), 'two up': beside(0, -2), 'three back': beside(-3, 0), 'row most alike': like(false), 'column most alike': like(true), 'row most alike, all in all': net_(false), 'column most alike, all in all': net_(true)
  };
  P.lazy = D => Object.fromEntries(Object.entries(LAZY).map(([k, f]) => [k, D.holes.map(i => f(D, i)).join('')]));
  /** o: { full: the whole picture ('b.o/…'), n: how many cells are covered, rule, inks, why, win, level, from: cells that may be covered (all), must: cells that have to be among them, pick() → the cells themselves, ok(cells, D) → false if this choice won't do, doors: readings for the wrong door, the first that works; without it the most tempting one of all,
          wrong: the answer of the wrong door, if no reading stands behind it, whole(all cells) → true if a rule of the second family holds in the full picture (where faults can’t see it), deep(D) → false if it is too easy (asked when everything else about this choice is fine), notby: easier readings that must not fill all the cells, rivals: more readings that may not say something else, films: [signs that show the first film, … the second]: no other plain reading of one film alone may want it somewhere else, lazy: names of lazy players who may be right here, because that is the rule, law, d } */
  P.build = function (r, o) {
    const rows = o.full.split('/'), w = rows[0].length, h = rows.length, full = [...rows.join('')], inks = o.inks || [...'bog'].filter(c => full.includes(c)).join(''), values = '.' + inks, can = o.from || range(full.length), must = o.must || [], lib = nets(w, h).concat(near(o.rule, w, h).concat(o.rivals || []).map(R => K[R[0]] ? net(R, w, h) : R));
    const leak = r.chance(0.02);      // now and then a player without a rule may be right; decided once for the whole puzzle
    for (let go = 0; go < (o.tries || 30); go++) {
      const holes = (o.pick ? o.pick() : must.concat(r.sample(can.filter(i => !must.includes(i)), o.n - must.length))).sort((a, b) => a - b), answer = holes.map(i => full[i]).join(''); if (holes.length > 1 && new Set(answer).size < 2 || !/[bog]/.test(answer)) continue;
      const t = full.map((c, i) => holes.includes(i) ? '?' : c), D = { w, h, t, holes, inks, c: code(t) }; if (o.ok && !o.ok(holes, D)) continue; if ([...inks].some(c => !t.includes(c))) continue;
      const own = quickRead(o.rule, D); if (!own || own.sure < 5 || !L[o.rule[0]] && !own.says.every((c, k) => c === answer[k])) continue;
      if (L[o.rule[0]] && ways(o, t, w, h, holes, values) !== 1) continue; if (o.deep && !o.deep(D)) continue;
      if ((o.notby || []).some(R => { const x = quickRead(R, D); return x && x.says.every((c, k) => c === answer[k]); })) continue;
      if (o.level > 3) { const z = P.lazy(D); if (!leak && Object.keys(z).some(k => z[k] === answer && !(o.lazy || []).includes(k))) continue; }
      if (lib.some(N => { let l; if (N.cls) { if (sure(N, D.c) < 4) return false; l = holes.map(i => told(N, i)); } else { const x = quickRead(N, D); if (!x || x.sure < 4) return false; l = x.says; } return l.some((c, k) => c !== null && c !== answer[k]) && l.every(c => c === null || values.includes(c)); }) || whisper(D, full) || tally(D, full) || (o.films || []).some(has => alone(D, full, has))) continue;
      const it = { ask: 'What belongs in the covered cells?', data: { w, h, t: t.join(''), inks, rule: o.rule, door: null, why: o.why, win: o.win }, answer, trap: o.wrong ? { move: 'fits', answer: o.wrong } : null }, door = o.wrong ? null : pickDoor(r, it, D, o);
      if (!door && !o.wrong && o.needs !== false) continue; if (door) { it.data.door = door.R; it.trap = { move: 'fits', answer: door.a }; }
      if (o.law) { if (!door) continue; it.law = Object.assign({ without: door.a }, o.law); } if (o.d !== undefined) it.d = o.d; return it;
    }
    return null;
  };
  /** In how many ways the covered cells can be filled so that the rule holds (2 stands for more than one). whole(picture): what can only be seen when all of it is there. */
  function ways(o, t, w, h, holes, values) {
    const v = t.slice(), F = L[o.rule[0]]; let n = 0;
    (function go(k) { if (n > 1) return; if (k === holes.length) { if (!o.whole || o.whole(v)) n++; return; } for (const c of values) { v[holes[k]] = c; if (!F.faults(o.rule, v, w, h).length) go(k + 1); } v[holes[k]] = '?'; })(0); return n;
  }
  /** The most tempting reading that breaks: it holds for many cells, it is quickly thought of, and it fills every covered cell. */
  function pickDoor(r, it, D, o) {
    const test = R => { if (kind(R).say(R, D.w, D.h) === kind(o.rule).say(o.rule, D.w, D.h) || kind(R).square && D.w !== D.h) return null; const by = D.holes.map(i => sayers(R, D, i)); if (by.some(l => !l.length)) return null; const a = by.map((l, k) => L[R[0]] && l.length > 1 && l.some(q => q.c === it.answer[k]) ? it.answer[k] : l[0].c).join(''); if (a === it.answer) return null; const x = read(R, D); if (!x.bad || x.bad.want === null || x.sure < 3) return null; return { R, a, hold: x.sure / (x.sure + x.off), w: kind(R).w(R, D.w, D.h) }; };
    for (const R of o.doors || []) { const x = test(R); if (x && P.reason(Object.assign({}, it, { data: Object.assign({}, it.data, { door: R }) }), x.a).end === 'breaks') return x; } if (o.only && (o.doors || []).length) return null;
    let best = null; for (const R of talk(D.w, D.h)) { if (perm(R) !== SAME) continue; const x = test(R); if (!x) continue; x.score = 2.2 * x.hold - 0.5 * x.w; if (!best || x.score > best.score) best = x; }
    return best && best.hold > (o.level > 4 ? 0.4 : 0.25) ? best : null;
  }
})();
