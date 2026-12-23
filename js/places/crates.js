/* Moving day: the plan of a small flat from above. Boxes are pushed to their places, never pulled; every push is done for good.
   item.data = {
     w, h      fields across and down; a field is a number, row by row
     r, b      fields with a wall on their right side, fields with a wall below them (thin walls, the flat itself is closed)
     x         [[field, what, across, down]]   furniture: nobody gets there
     me        where the mover stands
     c         [[field, what]]   the boxes; what: a picture (THING), boxes with the same one can take each other's places
     p         [[field, what]]   the places. There can be more boxes than places
     home      the field the mover has to be able to reach at the end, or nothing
     wet       fields on which a box runs on until it is dry or something stops it
     door, mat [field, side 0 right or 1 below]: this wall is a door, open as long as a box stands on the field `mat`
     rule, why sentences
   }
   An answer is the list of pushes: [[box, direction, how many fields]] with 0 right, 1 down, 2 left, 3 up. Right: every place is taken by a box of its kind (and the way home is free).
   The push after which that can't be reached any more ends the try (main().now); the second try starts from the board before it. */
(function () {
  'use strict';
  const TR = globalThis.TR, range = n => Array.from({ length: n }, (_, i) => i), f1 = x => Math.round(x * 10) / 10, NUM = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'], num = n => NUM[n] || String(n), cap = s => s[0].toUpperCase() + s.slice(1);
  const DX = [1, 0, -1, 0], DY = [0, 1, 0, -1], WAY = ['right', 'down', 'left', 'up'];

  /* ---------- the flat as a table ---------- */
  const models = new WeakMap();
  /** nb[dir][field]: the field next to it, or −1 where a wall, furniture or the end of the flat is. gate: the door as [field, dir, field, dir]. */
  function model(d) {
    let M = models.get(d); if (M) return M; const n = d.w * d.h, nb = range(4).map(() => new Int8Array(n).fill(-1)), full = new Uint8Array(n), wet = new Uint8Array(n);
    for (const [c, , a, b] of d.x || []) for (let y = 0; y < b; y++) for (let x = 0; x < a; x++) full[c + y * d.w + x] = 1;
    for (let c = 0; c < n; c++) { if (full[c]) continue; if (c % d.w < d.w - 1 && !d.r.includes(c) && !full[c + 1]) { nb[0][c] = c + 1; nb[2][c + 1] = c; } if (c + d.w < n && !d.b.includes(c) && !full[c + d.w]) { nb[1][c] = c + d.w; nb[3][c + d.w] = c; } }
    for (const c of d.wet || []) wet[c] = 1; let gate = null; if (d.door) { const [c, s] = d.door; gate = [c, s, nb[s][c], s + 2]; }
    M = { n, w: d.w, nb, full, wet, gate, mat: d.door ? d.mat : -1, what: d.c.map(x => x[1]), goals: d.p, home: d.home === undefined || d.home === null ? -1 : d.home, mark: new Int32Array(n), from: new Int8Array(n), stack: new Int8Array(n * 4), stamp: 0, low: 0, known: new Map() }; models.set(d, M); return M;
  }
  /** The next field, or −1. The door counts as a wall unless a box stands on the mat. */
  const next = (M, box, c, dir) => { const t = M.nb[dir][c], g = M.gate; return t < 0 || !g || !((c === g[0] && dir === g[1]) || (c === g[2] && dir === g[3])) || box.includes(M.mat) ? t : -1; };
  /** Where somebody at `me` can walk: M.mark[field] === the number handed back. M.low: the first field of that part. M.from: where one came from. */
  function flood(M, box, me) {
    const s = ++M.stamp, mark = M.mark, st = M.stack, g = M.gate, open = !g || box.includes(M.mat); for (let i = 0; i < box.length; i++) if (box[i] >= 0) mark[box[i]] = -s; let head = 0, tail = 0, low = me; mark[me] = s; M.from[me] = -1; st[tail++] = me;
    while (head < tail) { const c = st[head++]; if (c < low) low = c; for (let q = 0; q < 4; q++) { const t = M.nb[q][c]; if (t < 0 || mark[t] === s || mark[t] === -s || (!open && ((c === g[0] && q === g[1]) || (c === g[2] && q === g[3])))) continue; mark[t] = s; M.from[t] = c; st[tail++] = t; } }
    M.low = low; return s;
  }
  /** One push of box i: where it comes to rest, or −1. On a wet field it runs on. */
  function rest(M, box, i, dir) { let c = next(M, box, box[i], dir); if (c < 0 || box.includes(c)) return -1; while (M.wet[c]) { const z = next(M, box, c, dir); if (z < 0 || box.includes(z)) break; c = z; } return c; }
  /** Every push that can be made now: [box, direction, fields, the boxes after it, where the mover stands]. A push goes on in one line as long as it stays dry. */
  function pushes(M, box, me) {
    const s = flood(M, box, me), o = [];
    for (let i = 0; i < box.length; i++) for (let dir = 0; dir < 4; dir++) {
      const back = next(M, box, box[i], dir + 2 & 3); if (back < 0 || M.mark[back] !== s) continue; let b = box;
      for (let n = 1; n < 9; n++) { const c = b[i], t = rest(M, b, i, dir); if (t < 0) break; const wet = M.wet[next(M, b, c, dir)]; b = b.slice(); b[i] = t; o.push([i, dir, n, b, c]); if (wet) break; }
    }
    return o;
  }
  const covered = (M, box) => M.goals.every(([c, k]) => box.some((x, i) => x === c && M.what[i] === k));
  const solved = (M, box, me) => { if (!covered(M, box)) return false; if (M.home < 0) return true; const s = flood(M, box, me); return M.mark[M.home] === s; };
  /** Boxes of one kind count as the same: a state as one number. */
  function key(M, box, low) { let x = low; const ks = M.what; if (box.length === 1) return x * 64 + box[0]; const done = [...new Set(ks)]; for (const k of done) for (const c of box.filter((_, i) => ks[i] === k).sort((a, b) => a - b)) x = x * 64 + c; return x; }
  /** The shortest way to the end from here: a list of pushes, or null if there is none. most: how many states to look at (null then too). */
  function solve(d, box, me, most) {
    const M = model(d); if (solved(M, box, me)) return []; flood(M, box, me); const seen = new Set([key(M, box, M.low)]), list = [[box, me, -1, null]];
    for (let q = 0; q < list.length; q++) for (const p of pushes(M, list[q][0], list[q][1])) {
      flood(M, p[3], p[4]); const k = key(M, p[3], M.low); if (seen.has(k)) continue; seen.add(k); list.push([p[3], p[4], q, p]);
      if (covered(M, p[3]) && solved(M, p[3], p[4])) { const o = []; for (let z = list.length - 1; z > 0; z = list[z][2]) o.unshift(list[z][3].slice(0, 3)); return o; } if (most && list.length > most) return null;
    }
    return null;
  }
  /** Can it still be done? Remembered for every state of a puzzle. */
  function alive(d, box, me) { const M = model(d); flood(M, box, me); const k = key(M, box, M.low); let v = M.known.get(k); if (v === undefined) { v = solve(d, box, me) !== null; M.known.set(k, v); } return v; }
  const first = d => ({ box: d.c.map(x => x[0]), me: d.me });
  /** The boards after every push of this list, or null if one can't be made: [{ box, me, i, dir, from, to, path }] */
  function play(d, list) {
    const M = model(d), o = [Object.assign({ i: -1 }, first(d))]; for (const [i, dir, n] of list) { const s = o[o.length - 1], p = pushes(M, s.box, s.me).find(q => q[0] === i && q[1] === dir && q[2] === n); if (!p) return null; const back = next(M, s.box, s.box[i], dir + 2 & 3), path = []; flood(M, s.box, s.me); for (let c = back; c >= 0; c = M.from[c]) path.unshift(c); o.push({ box: p[3], me: p[4], i, dir, from: s.box[i], to: p[3][i], path }); } return o;
  }

  /* ---------- why it can't be done any more. On a dry floor a box alone gets further than with others, so what is worked out for it alone is true on the whole board.
     On a wet floor another box can stop it, so there the whole board is walked through ---------- */
  /** All fields this box can still get to if nobody else is in the way and the mover can stand anywhere. */
  function reach(d, c) { const M = model(d), one = [c], seen = new Set([c]), q = [c]; const free = Object.assign({}, M, { gate: null }); for (const x of q) for (let dir = 0; dir < 4; dir++) { one[0] = x; const back = free.nb[dir + 2 & 3][x]; if (back < 0) continue; const t = rest(free, one, 0, dir); if (t >= 0 && !seen.has(t)) { seen.add(t); q.push(t); } } return seen; }
  /** The same board with only these boxes and the places they are wanted for. */
  const only = (d, box, keep, places) => ({ d: Object.assign({}, d, { c: keep.map(i => d.c[i]), p: places }), box: keep.map(i => box[i]) });
  /** Everything that can still come up from here: for each box the fields it comes to rest on. */
  function ahead(d, box, me) { const M = model(d), at = box.map(c => new Set([c])), seen = new Set(), list = [[box, me]], id = (b, m) => { flood(M, b, m); return b.join() + '|' + M.low; }; seen.add(id(box, me)); for (const [b, m] of list) for (const p of pushes(M, b, m)) { p[3].forEach((c, i) => at[i].add(c)); const k = id(p[3], p[4]); if (!seen.has(k)) { seen.add(k); list.push([p[3], p[4]]); } } return at; }
  /** { kind, box: [numbers], fields }: stuck · slides · few · shut · door · brake · bar · pair · end */
  function reason(d, box, me, last) {
    const M = model(d), n = box.length, need = k => d.p.filter(p => p[1] === k).length, spare = k => M.what.filter(x => x === k).length - need(k), order = [last].concat(range(n).filter(i => i !== last)), real = d.wet && n > 1 ? ahead(d, box, me) : null, can = box.map((c, i) => { const s = real ? real[i] : reach(d, c); return { s, places: d.p.filter(p => p[1] === M.what[i] && s.has(p[0])).map(p => p[0]) }; });
    /* one box alone: for the last pushed one first. A box too many may stay where it is */
    for (const i of order) if (!can[i].places.length && !spare(M.what[i])) return { kind: can[i].s.size === 1 ? 'stuck' : 'slides', box: [i], fields: [...can[i].s] };
    for (const k of new Set(M.what)) if (!spare(k)) { const l = range(n).filter(i => M.what[i] === k); for (const i of l) for (const j of l) if (i < j && can[i].places.length === 1 && can[j].places.length === 1 && can[i].places[0] === can[j].places[0]) return { kind: 'few', box: [i, j], fields: can[i].places }; }
    const s = flood(M, box, me), here = range(M.n).filter(c => M.mark[c] === s), seen = new Set(here); for (let c = 0; c < M.n; c++) if (!M.full[c] && !box.includes(c) && !seen.has(c)) { const z = flood(M, box, c); for (let q = 0; q < M.n; q++) if (M.mark[q] === z) seen.add(q); if (M.home < 0 ? alive(d, box, c) : solve(Object.assign({}, d, { home: undefined }), box, c) !== null) return { kind: 'shut', box: [last], fields: here }; }
    /* one place and a box to spare: alone neither gets there, so once it is over neither can be the brake */
    if (d.wet && d.p.length === 1 && n === 2 && range(2).every(i => { const o = only(d, box, [i], d.p); return parts(M, [box[i]]).every(c => solve(Object.assign(o.d, { home: undefined }), o.box, c) === null); })) return { kind: 'brake', box: [last], fields: [...can[last].s] };
    /* with the door open for good it could still be done; or it couldn't, and then what follows is worked out with the door open */
    const D = d.door ? Object.assign({}, d, { door: undefined, mat: undefined }) : d; if (d.door && (M.home < 0 ? alive(D, box, me) : solve(D, box, me) !== null)) return { kind: 'door', box: [last], fields: [d.mat] };
    if (n > 1) {
      /* the box that was pushed stands in the way for good, nobody can move it again: with it as a wall no other box of the two or three gets home */
      const stays = (real || ahead(d, box, me))[last].size === 1; if (stays) for (const j of range(n)) if (j !== last && !spare(M.what[j]) && !d.p.some(p => p[0] === box[j] && p[1] === M.what[j])) { const q = Object.assign({}, D, { x: (d.x || []).concat([[box[last], 0, 1, 1]]), home: undefined }), r = reach(q, box[j]); if (!d.p.some(p => p[1] === M.what[j] && p[0] !== box[last] && r.has(p[0]))) return { kind: 'bar', box: [last], fields: [...r].filter(c => c !== box[j]) }; }
      for (const i of order) for (const j of range(n)) if (i !== j && !spare(M.what[i]) && !spare(M.what[j])) { const rests = M.what[i] === M.what[j] ? d.p.filter(p => p[1] === M.what[i]) : null, sub = pairs(rests, d, M, i, j); if (sub.every(pl => { const o = only(D, box, [i, j], pl); return parts(M, o.box).every(c => solve(Object.assign(o.d, { home: undefined }), o.box, c) === null); })) return { kind: 'pair', box: [i, j], fields: [] }; }
    }
    return { kind: 'end', box: [last], fields: [] };
  }
  /** One field in every part of the flat that these boxes leave. */
  const parts = (M, box) => { const seen = new Set(box), o = []; for (let c = 0; c < M.n; c++) if (!M.full[c] && !seen.has(c)) { const z = flood(M, box, c); o.push(c); for (let q = 0; q < M.n; q++) if (M.mark[q] === z) seen.add(q); } return o; };
  /** Which places two boxes could be meant for: for boxes of one kind every two of their places. */
  const pairs = (l, d, M, i, j) => l ? l.flatMap((p, a) => l.slice(a + 1).map(q => [p, q])) : d.p.filter(p => p[1] === M.what[i]).flatMap(p => d.p.filter(q => q[1] === M.what[j]).map(q => [p, q]));
  const SAY = {
    stuck: () => 'This box is stuck. Nobody can push it any more.', bar: () => 'This box stays here now, and it bars another one’s way.', brake: () => 'Now neither box can stop the other one on its place any more.', slides: () => 'From here this box only reaches the marked fields, not its place.', few: () => 'Both boxes can only reach the same place now.',
    shut: () => 'You are on the wrong side now, and there is no way round.', door: () => 'Now the door can’t be held open long enough.', pair: () => 'From here these two can’t both get home any more.', end: () => 'After this push no way leads on.'
  };

  /* ---------- pictures: a field is 40 units wide ---------- */
  const Q = 40, at = (d, c) => [(c % d.w) * Q, Math.floor(c / d.w) * Q], mid = (d, c) => at(d, c).map(x => x + Q / 2);
  /** What can be in a box: [name, picture around (0, 0), about 18 units across]. */
  const THING = [
    ['books', '<path class="crates-1" d="M-8-7H-3V8H-8ZM-3-9H2V8H-3Z"/><path class="crates-4" d="M3-6 7.500-7.500 10 7 5.500 8Z"/>'],
    ['a plant', '<path class="crates-line" d="M0 3V-3"/><path class="crates-3" d="M0-2C-8 0-10-5-9-8-3-9 0-6 0-2ZM0-2C1-8 5-10 9-9 9-4 5-1 0-2Z"/><path class="crates-white" d="M-6 2H6L4.500 9H-4.500Z"/>'],
    ['a lamp', '<path class="crates-lamp" d="M-4-9H4L8 0H-8Z"/><path class="crates-line" d="M0 0V8M-5 8.500H5"/>'],
    ['toys', '<circle class="crates-4" cx="-3.500" cy="3" r="5.500"/><path class="crates-lamp" d="M1-8H9V0H1Z"/>']
  ];
  const TAPE = ['var(--c1)', 'var(--c3)', 'var(--lamp)', 'var(--c4)'];
  /** Furniture from above, drawn lying down: 40 or 80 wide, 40 high, around its middle. */
  const ONE = [
    '<circle class="crates-furn" r="15"/><circle class="crates-line" r="10"/>',
    '<rect class="crates-furn" x="-16" y="-16" width="32" height="32" rx="3"/><circle class="crates-line" cx="-7" cy="-7" r="4.500"/><circle class="crates-line" cx="7" cy="-7" r="4.500"/><circle class="crates-line" cx="-7" cy="7" r="4.500"/><circle class="crates-line" cx="7" cy="7" r="4.500"/>',
    '<rect class="crates-white" x="-11" y="-11" width="22" height="22" rx="5"/><path class="crates-3" d="M0 0C-14-3-16-11-12-15-5-15-1-9 0 0ZM0 0C3-14 11-16 15-12 15-5 9-1 0 0ZM0 0C14 3 16 11 12 15 5 15 1 9 0 0ZM0 0C-3 14-11 16-15 12-15 5-9 1 0 0Z"/>',
    '<rect class="crates-furn" x="-16" y="-16" width="32" height="32" rx="4"/><rect class="crates-white" x="-11" y="-6" width="22" height="18" rx="3"/><path class="crates-line" d="M-11-12H11"/>'
  ];
  const TWO = [
    '<rect class="crates-furn" x="-36" y="-16" width="72" height="32" rx="8"/><path class="crates-line" d="M-28-8H28M0-8V16M-28-8V16M28-8V16"/>',
    '<rect class="crates-white" x="-36" y="-15" width="72" height="30" rx="4"/><rect class="crates-furn" x="-36" y="-15" width="50" height="30" rx="3"/><rect class="crates-white" x="20" y="-9" width="12" height="18" rx="4"/>',
    '<rect class="crates-white" x="-36" y="-15" width="72" height="30" rx="7"/><rect class="crates-furn" x="-31" y="-10" width="62" height="20" rx="9"/><circle class="crates-line" cx="24" r="2.500"/>',
    '<rect class="crates-furn" x="-36" y="-14" width="72" height="28" rx="2"/><path class="crates-line" d="M-28-14V2M-20-14V2M-12-14V2M-3-14V2M5-14V2M13-14V2M22-14V2M-36 2H36"/>'
  ];
  const hash = (d, k) => TR.hash(k + '.' + d.w + d.h + d.p.join() + d.c.join()), line = (x, y, X, Y, cls) => `<path class="${cls}" d="M${x} ${y}L${X} ${Y}"/>`;
  function furniture(d) { return (d.x || []).map(([c, k, a, b], i) => { const [x, y] = at(d, c), l = a + b > 2 ? TWO : ONE, cx = x + a * Q / 2, cy = y + b * Q / 2, turn = b > a ? 90 : 0; return `<g transform="translate(${cx} ${cy}) rotate(${turn})">${l[(k + hash(d, 'f' + i)) % l.length]}</g>`; }).join(''); }
  /** Walls as lines, joined where they go on. */
  function walls(d, skip) {
    const o = [], W = d.w * Q, H = d.h * Q; o.push(`M0 0H${W}V${H}H0Z`); const R = new Set(d.r), B = new Set(d.b); if (skip) (skip[1] ? B : R).delete(skip[0]);
    for (const c of R) if (!R.has(c - d.w) || c < d.w) { let z = c; while (R.has(z + d.w)) z += d.w; const [x, y] = at(d, c); o.push(`M${x + Q} ${y}V${at(d, z)[1] + Q}`); }
    for (const c of B) if (!B.has(c - 1) || c % d.w === 0) { let z = c; while ((z + 1) % d.w && B.has(z + 1)) z++; const [x, y] = at(d, c); o.push(`M${x} ${y + Q}H${at(d, z)[0] + Q}`); } return `<path class="crates-wall" d="${o.join('')}"/>`;
  }
  /** Windows in the outer walls. They mean nothing. */
  const windows = d => { const r = TR.rng('w' + hash(d, 'w')), o = []; for (const [n, f] of [[d.w, x => [x * Q + 8, 0, 24, 0]], [d.h, y => [0, y * Q + 8, 0, 24]], [d.w, x => [x * Q + 8, d.h * Q, 24, 0]], [d.h, y => [d.w * Q, y * Q + 8, 0, 24]]]) if (r.chance(0.7)) { const [x, y, a, b] = f(r.int(n)); o.push(`<path class="crates-pane" d="M${x} ${y}l${a} ${b}"/>`); } return o.join(''); };
  /** Wooden floor: the boards of every second field run the other way, so the fields can be told apart. */
  const floor = d => { const o = []; for (let c = 0; c < d.w * d.h; c++) { const [x, y] = at(d, c), up = (c % d.w + Math.floor(c / d.w)) % 2; for (const q of [10, 20, 30]) o.push(up ? `M${x + q} ${y}v${Q}` : `M${x} ${y + q}h${Q}`); o.push(`M${x} ${y}h${Q}v${Q}`); } return `<path class="crates-wood" d="${o.join('')}"/>`; };
  const water = d => (d.wet || []).map(c => { const [x, y] = at(d, c); return `<rect class="crates-wet" x="${x}" y="${y}" width="${Q}" height="${Q}"/><path class="crates-drop" d="M${x + 8} ${y + 13}q5-5 10 0t10 0M${x + 13} ${y + 28}q5-5 10 0t10 0"/>`; }).join('');
  const goal = (d, i) => { const [c, k] = d.p[i], [x, y] = mid(d, c); return `<g data-at="p${i}" transform="translate(${x} ${y})"><rect class="crates-place" x="-18" y="-18" width="36" height="36" rx="6"/><g class="crates-pale">${THING[k][1]}</g></g>`; };
  /** The box from above. open: it stands in its place at the very end, and one sees what was in it. */
  const box = (k, open, cat) => `<rect class="crates-2" x="-15.500" y="-15.500" width="31" height="31" rx="2.500"/>${open ? `<path class="crates-2" d="M-15.500-15.500 -19-9V9L-15.500 15.500ZM15.500-15.500 19-9V9L15.500 15.500Z"/><rect class="crates-white" x="-12" y="-12" width="24" height="24" rx="2"/>${cat ? CAT : `<g transform="scale(1.150)">${THING[k][1]}</g>`}` : `<path d="M-3.500-15.500H3.500V15.500H-3.500Z" fill="${TAPE[k]}" stroke="none" opacity=".9"/><rect class="crates-line" x="-15.500" y="-15.500" width="31" height="31" rx="2.500"/><rect class="crates-white" x="-11.500" y="-11.500" width="23" height="23" rx="4"/>${THING[k][1]}`}`;
  const CAT = '<path class="crates-black" d="M-8-3-9-10-4-7H4L9-10 8-3C10 3 6 9 0 9S-10 3-8-3Z"/><path class="crates-eye" d="M-4-1v.1M4-1v.1"/><path class="crates-whisk" d="M-2 3.500q1 1.500 2 0 1 1.500 2 0"/>';
  /** The mover from above, looking in direction `dir`; with both hands on the box while he pushes. */
  const mover = (dir, hands) => `<g transform="rotate(${dir * 90})"><path class="crates-arm" d="${hands ? 'M0-10.500H12M0 10.500H12' : 'M0-11.500 5-12M0 11.500 5 12'}"/>${(hands ? [[14, -10.5], [14, 10.5]] : [[6, -12], [6, 12]]).map(([x, y]) => `<circle class="crates-white" cx="${x}" cy="${y}" r="3"/>`).join('')}<ellipse class="crates-coat" cx="-1" rx="6.500" ry="13.500"/><path class="crates-cap" d="M3-6.500C12-6.500 12 6.500 3 6.500Z"/><circle class="crates-cap" cx="-.500" r="7.300"/><circle class="crates-knob" cx="-.500" r="1.300"/></g>`;
  const HOME = '<rect class="crates-mat" x="-15" y="-13" width="30" height="26" rx="3"/><g class="crates-feet"><ellipse cx="-5" cy="1.500" rx="2.700" ry="4.600"/><circle cx="-5" cy="8" r="2"/><ellipse cx="5" cy="-3.500" rx="2.700" ry="4.600"/><circle cx="5" cy="3" r="2"/></g>', MAT = '<rect class="crates-button" x="-16" y="-16" width="32" height="32" rx="8"/><rect class="crates-button crates-inner" x="-10.500" y="-10.500" width="21" height="21" rx="5"/>';
  /** The door: a leaf in the gap, or swung open. A cord runs to the mat. */
  function door(d, open) { if (!d.door) return ''; const [c, s] = d.door, [x, y] = at(d, c), [mx, my] = mid(d, d.mat), gx = s ? x + Q / 2 : x + Q, gy = s ? y + Q : y + Q / 2; const cord = `<path class="crates-cord" d="M${mx} ${my}L${s ? mx : gx} ${s ? gy : my}L${gx} ${gy}"/>`, leaf = s ? open ? `M${x + 1} ${y + Q}v-34` : `M${x + 1} ${y + Q}h38` : open ? `M${x + Q} ${y + 1}h-34` : `M${x + Q} ${y + 1}v38`; return [cord, `<path class="crates-leaf${open ? ' crates-open' : ''}" d="${leaf}"/>`]; }

  /* ---------- the flat ---------- */
  const WALK = 48, PUSH = 105;
  /** The way of the last push as pieces of a straight line: [[dx, dy, from ms, for how long]] */
  function legs(d, s) {
    const path = s.path, o = [], slow = Math.min(1, 380 / Math.max(1, (path.length - 1) * WALK)) * WALK; let t = 0; for (let i = 1; i < path.length;) { let j = i; while (j + 1 < path.length && path[j + 1] - path[j] === path[i] - path[i - 1]) j++; const [x, y] = mid(d, path[i - 1]), [X, Y] = mid(d, path[j]); o.push([x - X, y - Y, Math.round(t), Math.round((j - i + 1) * slow)]); t += (j - i + 1) * slow; i = j + 1; }
    const [x, y] = mid(d, s.from), [X, Y] = mid(d, s.to), [bx, by] = mid(d, path[path.length - 1]), [ex, ey] = mid(d, s.me), n = (Math.abs(X - x) + Math.abs(Y - y)) / Q, m = (Math.abs(ex - bx) + Math.abs(ey - by)) / Q; return { walk: o, me: [bx - ex, by - ey, Math.round(t), Math.round(m * PUSH)], box: [x - X, y - Y, Math.round(t), Math.round(n * (n > m ? 80 : PUSH))], all: t + n * PUSH };
  }
  const leg = ([x, y, t, n], inner) => x || y ? `<g class="crates-leg" style="--x:${x}px;--y:${y}px;animation-delay:${t}ms;animation-duration:${n}ms">${inner}</g>` : inner;
  /** s: the board { box, me, i, dir, from, to, path }. o: sel (a box is chosen: its fields light up; lead: the push a guided puzzle speaks of now, then only its field does) · move (the last push is shown) · why (what reason() said) · end (all done) */
  function scene(item, s, o = {}) {
    const d = item.data, M = model(d), open = !d.door || s.box.includes(d.mat), L = o.move && s.i >= 0 ? legs(d, s) : null, dir = s.dir === undefined ? s.look === undefined ? 1 : s.look : s.dir, can = o.sel !== undefined && o.sel !== null ? pushes(M, s.box, s.me).filter(p => p[0] === o.sel) : [], [cord, leaf] = door(d, open) || [], R = o.why, live = o.live;
    const lead = o.lead || null, dots = can.filter(p => !lead || p[0] !== lead[0] || p[1] === lead[1] && p[2] === lead[2]).map(p => { const c = p[3][p[0]], [x, y] = at(d, c); return `<g data-do="f${c}" aria-label="Push it ${WAY[p[1]]} to ${field(d, c)}"><circle class="crates-dot" cx="${x + Q / 2}" cy="${y + Q / 2}" r="6.500"/><rect class="crates-hit" x="${x}" y="${y}" width="${Q}" height="${Q}"/></g>`; }).join('');
    const boxes = s.box.map((c, i) => { const [x, y] = mid(d, c), k = d.c[i][1], g = `<g transform="translate(${x} ${y})">${box(k, o.end && d.p.some(p => p[0] === c && p[1] === k), i === 0 && hash(d, 'cat') % 4 === 0)}${o.sel === i ? '<rect class="crates-chosen" x="-17.500" y="-17.500" width="35" height="35" rx="5"/>' : ''}</g>`, all = `<g data-at="b${i}">${L && s.i === i ? leg(L.box, g) : g}${R && R.box.includes(i) ? `<rect class="crates-stuck" x="${x - 18}" y="${y - 18}" width="36" height="36" rx="5"/>` : ''}</g>`; return live ? `<g data-do="b${i}" aria-label="Box ${i + 1}, ${THING[k][0]}, ${field(d, c)}${o.sel === i ? ', chosen' : ''}">${all}<rect class="crates-hit" x="${x - Q / 2}" y="${y - Q / 2}" width="${Q}" height="${Q}"/></g>` : all; }).join('');
    const [mx, my] = mid(d, s.me); let man = `<g transform="translate(${mx} ${my})">${o.end ? cheer() : mover(dir, s.i >= 0 && !o.free)}</g>`; if (L) man = L.walk.reduceRight((q, l) => leg(l, q), leg(L.me, man));
    const marks = R ? R.fields.map(c => { const [x, y] = at(d, c); return `<rect class="crates-${R.kind === 'shut' ? 'here' : 'only'}" x="${x + 3}" y="${y + 3}" width="${Q - 6}" height="${Q - 6}" rx="6"/>`; }).join('') : '';
    return `<svg viewBox="-6 -6 ${d.w * Q + 12} ${d.h * Q + 12}" width="100%" height="100%" class="crates-plan">${`<rect class="crates-floor" width="${d.w * Q}" height="${d.h * Q}"/>`}${floor(d)}${water(d)}${d.door ? cord : ''}${d.door ? (([x, y]) => `<g transform="translate(${x} ${y})">${MAT}</g>`)(mid(d, d.mat)) : ''}${d.home === undefined || d.home === null ? '' : (([x, y]) => `<g data-at="home" transform="translate(${x} ${y})">${HOME}</g>`)(mid(d, d.home))}${d.p.map((_, i) => goal(d, i)).join('')}${marks}${furniture(d)}${walls(d, d.door)}${windows(d)}${d.door ? leaf : ''}${dots}${boxes}<g data-at="me">${man}</g></svg>`;
  }
  const cheer = () => '<path class="crates-arm" d="M-10 3-14-9M10 3 14-9"/><circle class="crates-white" cx="-14.500" cy="-11" r="3"/><circle class="crates-white" cx="14.500" cy="-11" r="3"/><ellipse class="crates-coat" cy="4" rx="13" ry="7.500"/><circle class="crates-white" r="8"/><path class="crates-line" d="M-3.500 2.500q3.500 4 7 0M-3-1v.1M3-1v.1"/><path class="crates-cap" d="M-8.300-2.500C-7.500-11 7.500-11 8.300-2.500 3-4.500-3-4.500-8.300-2.500Z"/>';
  const field = (d, c) => `row ${Math.floor(c / d.w) + 1}, field ${c % d.w + 1}`;
  /** The board of a work: after its last push; `me` if the mover has walked on by the keys. */
  const board = (d, w) => { const P = play(d, w.way), s = P[P.length - 1]; return w.me === undefined || w.me === null ? s : Object.assign({}, s, { me: w.me, look: w.look, dir: undefined, path: [w.me] }); };
  function plate(item, w, b) {
    const d = item.data, q = Math.max(36, Math.min((b.w - 6) / (d.w + 0.3), (b.h - 6) / (d.h + 0.3), 78)); return `<div data-at="flat" class="crates-flat" style="width:${Math.round(q * (d.w + 0.3))}px;height:${Math.round(q * (d.h + 0.3))}px">${scene(item, board(d, w), { sel: w.sel, move: w.fresh, live: true, lead: item.guide && TR.same(w.way, item.answer.slice(0, w.way.length)) ? item.answer[w.way.length] : null, free: !w.fresh })}</div>`;
  }

  /* ---------- what is said ---------- */
  const BOSS = { hair: 'part', col: 1, has: ['glasses'] }, talk = (words, mood) => `<span class="crates-face">${TR.truth.person(BOSS, mood || null, true)}</span><p>${words}</p>`;
  const tools = item => `<div class="crates-tools"><div class="crates-rule" data-at="talk">${talk(item.data.rule)}</div></div>`;
  const QUIP = {
    right: ['“Lovely. Now the piano.”', '“Nothing broken. I am surprised.”', '“And who carries me upstairs?”', '“Coffee break.”', '“I would have carried it.”', '“You should do this for a living.”'], cat: ['“So that is where the cat was.”', '“The lid said something else.”'],
    stuck: ['“Then we live around it.”', '“That is a very heavy corner now.”', '“It looks good there. No?”'], slides: ['“It goes up and down very nicely.”', '“A bit like a tram.”'], shut: ['“I will bring you soup through the window.”', '“Hello? Can you hear me?”'], few: ['“They both want the same bed.”'], pair: ['“One of them can sleep in the hall.”', '“Neither wants to go first.”'], door: ['“Who is standing on the button?”', '“Knock, knock.”'], brake: ['“And off it goes.”'], end: ['“Hm. That was the last way out.”', '“We could move the wall.”']
  };
  const quip = (item, kind) => { const l = QUIP[kind] || QUIP.end; return l[TR.hash(item.idea + item.seed + kind) % l.length]; };

  /* ---------- the run ---------- */
  /** Time for the last push to be seen: the same picture for as many steps as it takes. */
  const wait = (ms, t) => range(Math.max(0, Math.ceil(ms / 300) - 1)).map(i => ({ at: 'flat', ok: true, t: t + i }));
  const placed = (d, s) => covered(model(d), s.box);
  const judge = (item, a) => { const P = Array.isArray(a) ? play(item.data, a) : null, s = P && P[P.length - 1]; return { right: !!s && solved(model(item.data), s.box, s.me) }; };
  function run(item, a) {
    const d = item.data, P = play(d, a) || play(d, []), s = P[P.length - 1], M = model(d), n = P.length - 1, T = n ? legs(d, s).all : 0;
    if (solved(M, s.box, s.me)) { const cat = hash(d, 'cat') % 4 === 0 && d.p.some(p => p[0] === s.box[0] && p[1] === d.c[0][1]); const runs = a.filter((p, i) => !i || p[0] !== a[i - 1][0] || p[1] !== a[i - 1][1]).length; return { end: 'right', say: `${cap(num(runs))} ${runs === 1 ? 'push' : 'pushes'}, and everything is in its place.`, steps: [{ at: 'flat', show: scene(item, s, { move: true }), ok: true, t: 'a' }, ...wait(T, 'a'), { at: 'flat', show: scene(item, s, { end: true }), ok: true, t: 'z' }, { at: 'talk', show: talk(quip(item, cat ? 'cat' : 'right'), 'T'), ok: true, t: 'z' }], work: { way: a.slice(), sel: null } }; }
    if (alive(d, s.box, s.me)) { const i = d.p.findIndex(([c, k]) => !s.box.some((x, j) => x === c && M.what[j] === k)); return { end: 'breaks', say: i < 0 ? 'Everything stands right, but you still have to get to the mat.' : 'Not every box is in its place yet.', steps: [{ at: i < 0 ? 'home' : 'p' + i, ok: false }], work: { way: a.slice(), sel: null } }; }
    const R = reason(d, s.box, s.me, s.i); return { end: 'breaks', say: SAY[R.kind](), steps: [{ at: 'flat', show: scene(item, s, { move: true }), ok: true, t: 'a' }, ...wait(T, 'a'), { at: 'flat', show: scene(item, s, { why: R }), ok: true, t: 'x' }, { at: 'talk', show: talk(quip(item, R.kind), '?'), ok: true, t: 'x' }, { at: 'b' + R.box[0], ok: false, t: 'x' }], work: { way: a.slice(0, -1), sel: null } };
  }
  function tell(item) {
    const d = item.data, P = play(d, item.answer), o = [{ at: 'flat', show: scene(item, P[0], {}), ok: true, t: 's' }]; P.slice(1).forEach((s, i) => o.push({ at: 'flat', show: scene(item, s, { move: true }), ok: true, t: 'p' + i })); o.push({ at: 'flat', ok: true, t: 'w' }, { at: 'flat', show: scene(item, P[P.length - 1], { end: true }), ok: true, t: 'z' });
    return { say: d.why, steps: o, work: { way: item.answer.slice(), sel: null } };
  }
  function refuted(item, a) { const d = item.data, P = play(d, a), s = P && P[P.length - 1]; if (!s || solved(model(d), s.box, s.me)) return null; return { at: alive(d, s.box, s.me) ? 'flat' : 'b' + reason(d, s.box, s.me, s.i).box[0] }; }
  const list = l => l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' and ' + l[l.length - 1];
  function words(item, w) {
    const d = item.data, s = board(d, w), M = model(d), can = w.sel === null || w.sel === undefined ? [] : pushes(M, s.box, s.me).filter(p => p[0] === w.sel), full = (d.x || []).flatMap(([c, , a, b]) => range(a * b).map(i => c + i % a + Math.floor(i / a) * d.w));
    return `${d.rule} The flat is ${num(d.w)} fields wide and ${num(d.h)} high. You stand in ${field(d, s.me)}. ${s.box.map((c, i) => `Box ${i + 1}, ${THING[d.c[i][1]][0]}: ${field(d, c)}.`).join(' ')} ${d.p.map(([c, k]) => `A place for ${THING[k][0]}: ${field(d, c)}.`).join(' ')}${full.length ? ` Furniture: ${list(full.map(c => field(d, c)))}.` : ''}${d.r.length ? ` Walls on the right side of ${list(d.r.map(c => field(d, c)))}.` : ''}${d.b.length ? ` Walls below ${list(d.b.map(c => field(d, c)))}.` : ''}${d.wet && d.wet.length ? ` Wet: ${list(d.wet.map(c => field(d, c)))}.` : ''}${d.home === undefined || d.home === null ? '' : ` The mat to go home: ${field(d, d.home)}.`}${d.door ? ` A door ${d.door[1] ? 'below' : 'on the right side of'} ${field(d, d.door[0])}, ${s.box.includes(d.mat) ? 'open' : 'closed'}. The button: ${field(d, d.mat)}.` : ''}${can.length ? ` Box ${w.sel + 1} is chosen. It can go to ${list(can.map(p => field(d, p[3][p[0]])))}.` : ''}`;
  }
  function thumb(item, b) { const d = item.data, P = play(d, item.answer), s = P[P.length - 1], h = b.h - 4, w = Math.min(b.w, h * (d.w + 0.3) / (d.h + 0.3)); return scene(item, s, { end: true }).replace('width="100%" height="100%"', `width="${b.w}" height="${b.h}" style="max-width:${f1(w * 4)}px"`); }

  TR.place({
    id: 'crates', name: 'Moving day', version: 1,
    how: 'Tap a box: the dots show where you can push it now. Tap a dot, and you walk round and push. The arrow keys work too. You can push, never pull, one box at a time, and nothing is taken back. If a box can’t get to its place any more, the try is over. So look first, tap a box as often as you like, and then push.',
    levels: ['Walk round it', 'Mind the walls', 'Who goes first?', 'First away from it', 'Wet floor and doors', 'One holds, one stops'],
    ideas: [], script: {}, controls: () => null, model, next, flood, rest, pushes, covered, solved, key, solve, alive, first, play, reach, reason, DX, DY, WAY, SAY, THING, num, cap, field,
    start: () => ({ way: [], sel: null }), plate, tools,
    toolsHeight(item, v) { const n = item.data.rule.length, low = v.wide || v.h < 600; return Math.max(low ? 52 : 56, Math.ceil(n / (low ? 31 : 22)) * (low ? 18.6 : 24.2) + 16) + (item.guide ? 6 : 0); },
    tap(item, w, id) {
      const d = item.data, M = model(d), s = board(d, w), go = p => ({ way: w.way.concat([[p[0], p[1], p[2]]]), sel: p[0], fresh: true, fixed: true });
      if (/^b\d$/.test(id)) { const i = +id[1]; if (i >= d.c.length) return w; const o = { way: w.way, sel: w.sel === i ? null : i }; if (w.me !== undefined && w.me !== null) { o.me = w.me; o.look = w.look; } return o; }
      if (/^f\d+$/.test(id)) { const p = w.sel === null || w.sel === undefined ? null : pushes(M, s.box, s.me).find(q => q[0] === w.sel && q[3][q[0]] === +id.slice(1)); return p ? go(p) : w; }
      if (/^go[0-3]$/.test(id)) { const dir = +id[2], c = next(M, s.box, s.me, dir), i = s.box.indexOf(c); if (c < 0) return w; if (i < 0) return { way: w.way, sel: w.sel, me: c, look: dir }; const p = pushes(M, s.box, s.me).find(q => q[0] === i && q[1] === dir && q[2] === 1); return p ? go(p) : w; }
      return w;
    },
    main(item, w) { const d = item.data, M = model(d), s = board(d, w), done = solved(M, s.box, s.me), over = !done && !alive(d, s.box, s.me), n = d.p.filter(([c, k]) => !s.box.some((x, i) => x === c && M.what[i] === k)).length; return { label: 'Check', ready: done || over, final: true, now: done || over, why: !n ? 'You still have to get to the mat.' : !w.way.length ? 'Tap a box, then one of the dots.' : n === 1 ? 'One box is not in its place yet.' : `${cap(num(n))} boxes are not in their places yet.` }; },
    value: (item, w) => w.way.map(p => p.slice()), fill: (item, a) => ({ way: a.map(p => p.slice()), sel: null }),
    judge, run, tell, refuted, why: item => item.data.why, words, thumb,
    /* Two tries mean the same if both work, or if they end with the same boxes in the same fields. */
    same(item, a, b) { const d = item.data, A = judge(item, a).right, B = judge(item, b).right; if (A || B) return A === B; const P = play(d, a), R = play(d, b); if (!P || !R) return TR.same(a, b); const z = q => q[q.length - 1].box.map((c, i) => d.c[i][1] * 100 + c).sort((x, y) => x - y).join(); return z(P) === z(R); },
    keys(item) { const o = { ArrowRight: 'go0', ArrowDown: 'go1', ArrowLeft: 'go2', ArrowUp: 'go3' }; item.data.c.forEach((_, i) => { o[i + 1] = 'b' + i; }); return o; },
    looks: item => item.data.c.map((_, i) => ({ way: [], sel: i }))
  });
})();
