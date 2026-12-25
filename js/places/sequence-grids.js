/* Keep it going, with pictures. A film of small pictures, at most 6 x 6 cells (or strips of 7); the player draws the next one, big, by tapping its cells, or marks where somebody stands after many steps.
   item.data { w, h, f: the shown pictures ('b.o/…'), steps: the step of every shown picture and, last, of the asked one ([0,1,2,3] …), far: the pictures carry their step instead of a number, lamp: [side of the lamp, one per shown picture, and one more if it is given in the asked picture, too],
               inks: the colours on the keys, one: 'each' (every colour stands there once) | 'single' (one piece, whatever its colour) | null, keep: the asked picture begins as a copy of the last one, only: colours that are asked for (far questions), rule: [family, settings], door: id of the reading behind the wrong door, why, win }
   answer     the asked picture as text        work  { a: the same, ink: the colour in the hand, old: 1 = from the last try, won: 1, film: the shown pictures play once more }
   P.rules    families of readings { name: (settings, data) → [{ id, w, say, next(s, i, h), first? }] }. The first one is the rule, the others are what else one may think in this story.
              s: the pieces before step i, [{ k, c, x, y, … }], later ones lie on top; next gives the pieces after it, or null: it says nothing here. h(j): the picture shown at step j as a list of numbers, or null. first: the pieces at step 0, if one has to know more than can be seen. k: a piece keeps it, and the screen lets it glide
              long: true: longer to say than the rule: no puzzle is thrown away for it, but if it fits everything the player reads “That fits too” · mute: nobody is told that they thought so
   everybody  what one may read in any pictures: the same ones again, everything moved, turned, mirrored, fallen; every colour alone with a way of its own
   P.build    makes a puzzle; throws it away if any reading that fits all shown pictures gives another one, and mostly if somebody gets it who only goes on without a thought (P.lazy; r.leak: this one may, decided once by the idea). Ideas: data/ideas/sequence-grids.js
   What it shares with the hill's first world (js/places/sequence.js): Check, the question about a step further on, the run that goes along by the reading behind the answer and stops at the first picture that says no. */
(function () {
  'use strict';
  const TR = globalThis.TR, W = TR.worlds.grids, ID = 'sequence-grids', V = '.bog#', WORD = { '.': 'empty', b: 'blue', o: 'orange', g: 'green', '#': 'black' }, U = 20;
  const cap = s => s[0].toUpperCase() + s.slice(1), range = n => Array.from({ length: n }, (_, i) => i), f1 = x => String(Math.round(x * 10) / 10), NUM = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'], num = n => NUM[n] || String(n);
  const DIR = [[1, 0], [0, 1], [-1, 0], [0, -1]], SIDE = { right: [1, 0], bottom: [0, 1], left: [-1, 0], top: [0, -1] };
  let last = { w: 336, h: 440 };                                        // the box the pictures were last drawn for

  /* ---------- pictures as numbers: 0 empty, 1 blue, 2 orange, 3 green, 4 black ---------- */
  const code = t => { const s = t.replace(/\//g, ''), o = new Int8Array(s.length); for (let i = 0; i < s.length; i++) o[i] = V.indexOf(s[i]); return o; };
  const text = (o, w) => { let t = ''; for (let i = 0; i < o.length; i++) t += (i && i % w === 0 ? '/' : '') + V[o[i]]; return t; };
  /** What is seen of the pieces: the later one lies on top, what is outside is gone. */
  const paint = (s, w, h) => { const o = new Int8Array(w * h); for (const q of s) if (q.x >= 0 && q.y >= 0 && q.x < w && q.y < h) o[q.y * w + q.x] = V.indexOf(q.c); return o; };
  const alike = (a, b) => { for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false; return true; };
  const pieces = (o, w) => { const l = []; for (let i = 0; i < o.length; i++) if (o[i]) l.push({ k: 'p' + i, c: V[o[i]], x: i % w, y: Math.floor(i / w) }); return l; };
  const kept = new WeakMap();
  /** The data with everything that is needed again and again. */
  function data(it) {
    const d = it.data || it; let D = kept.get(d); if (D) return D;
    D = Object.assign({}, d); D.F = d.f.map(code); D.n = d.f.length; D.T = d.steps[D.n]; D.at = {}; d.steps.slice(0, D.n).forEach((t, j) => { D.at[t] = j; }); D.h = d.h; D.shown = t => D.at[t] === undefined ? null : D.F[D.at[t]];
    D.fixed = range(d.w * d.h).filter(i => D.F.every(f => f[i] === 4)); D.begin = pieces(D.F[0], d.w); kept.set(d, D); return D;
  }
  const strip = (D, s) => D.only ? s.filter(q => D.only.includes(q.c)) : s;

  /* ---------- reading ---------- */
  /** Follows a reading from the first picture to the asked one: { good: pictures that came out right, stop: { j, s } | null, says: text | null, end: the last pieces, all: pieces per step (if o.all) }. */
  function follow(D, r, o) {
    let s = r.first ? r.first(D) : D.begin, good = 0, stop = null, i = 1; const all = [s]; if (!alike(paint(s, D.w, D.h), D.F[0])) return { good, stop: { j: 0, s }, says: null, end: s, all };
    for (; i <= D.T; i++) {
      const f = D.shown(i), z = r.next(s, i, D.shown); if (!z) { if (!f) return { good, stop, says: null, end: null, all }; s = pieces(f, D.w); all.push(s); continue; }
      s = z; all.push(s); if (f) { const v = paint(s, D.w, D.h); if (alike(v, f)) good++; else { if (!stop) stop = { j: D.at[i], s, i }; if (o && o.fast) return { good, stop, says: null, end: null, all }; if (!r.first && !r.free) s = pieces(f, D.w); } }
    }
    return { good, stop, says: text(paint(strip(D, s), D.w, D.h), D.w), end: s, all };
  }
  const CARDS = [[['slide', 'right'], 'everything slides to the right wall'], [['slide', 'left'], 'everything slides to the left wall'], [['slide', 'top'], 'everything slides to the top'], [['slide', 'bottom'], 'everything falls to the bottom'], [['mirror'], 'left and right swap'], [['flip'], 'top and bottom swap'], [['half'], 'every picture is upside down'], [['turn'], 'everything turns a quarter to the right']];
  const word = (dx, dy) => { const p = (n, a, b) => n ? `${num(Math.abs(n))} ${n > 0 ? a : b}` : '', x = p(dx, 'right', 'left'), y = p(dy, 'down', 'up'); return x && y ? `${x} and ${y}` : x || y; };
  const LIB = {};
  /** What anybody may read in a picture as a whole, whatever the story is. */
  function whole(w, h) {
    const id = w + 'x' + h; if (LIB[id]) return LIB[id]; const list = [], add = (id, w, say, next, o) => list.push(Object.assign({ id, w, say, next }, o));
    for (let p = 2; p < 6; p++) add('again' + p, 0.8 + 0.4 * p, p === 2 ? 'two pictures take turns' : `the same ${num(p)} pictures again and again`, (s, i, H) => { const f = i >= p ? H(i - p) : null; return f ? pieces(f, w) : null; });
    add('still', 0.5, 'nothing changes any more', s => s);
    for (let dx = -2; dx < 3; dx++) for (let dy = -2; dy < 3; dy++) if (dx || dy) {
      const ok = (x, y) => x >= 0 && y >= 0 && x < w && y < h, n = Math.abs(dx) + Math.abs(dy);
      add(`go${dx}.${dy}`, 1 + 0.4 * n, `all go ${word(dx, dy)}`, s => s.map(q => q.c === '#' ? q : Object.assign({}, q, { x: q.x + dx, y: q.y + dy })).filter(q => ok(q.x, q.y)));
      add(`round${dx}.${dy}`, 1.4 + 0.4 * n, `all go ${word(dx, dy)}, and come round`, s => s.map(q => q.c === '#' ? q : Object.assign({}, q, { x: (q.x + dx + 2 * w) % w, y: (q.y + dy + 2 * h) % h })));
      add(`wall${dx}.${dy}`, 1.6 + 0.4 * n, `all go ${word(dx, dy)}, to the wall`, s => { const now = new Set(s.map(q => q.x + ',' + q.y)); return s.map(q => { const x = Math.max(0, Math.min(w - 1, q.x + dx)), y = Math.max(0, Math.min(h - 1, q.y + dy)); return q.c === '#' || now.has(x + ',' + y) && ![...s].some(z => z.x === x && z.y === y && z.c !== '#' && ok(x + dx, y + dy)) ? q : Object.assign({}, q, { x, y }); }); });
    }
    const act = c => s => W.act(c, { w, h, lamp: null, p: s }).p; for (const [c, say] of CARDS) if (c[0] !== 'turn' || w === h) add(c.join('_'), 1.6, say, act(c));
    if (w === h) { const left = s => s.map(q => Object.assign({}, q, { x: q.y, y: w - 1 - q.x })); add('left', 1.8, 'everything turns a quarter to the left', left); add('slant', 2.4, 'everything is mirrored on the slant', s => s.map(q => Object.assign({}, q, { x: q.y, y: q.x }))); add('slant2', 2.4, 'everything is mirrored on the slant', s => s.map(q => Object.assign({}, q, { x: w - 1 - q.y, y: w - 1 - q.x })));
      for (const [d, say] of [['bottom', 'fall'], ['left', 'slide left'], ['right', 'slide right'], ['top', 'slide up']]) { add('turn+' + d, 2.6, `a quarter turn to the right, then all ${say}`, s => act(['slide', d])(act(['turn'])(s))); add('left+' + d, 2.7, `a quarter turn to the left, then all ${say}`, s => act(['slide', d])(left(s))); } }
    /* cells that grow or go because of their neighbours, all at the same moment */
    const N4 = DIR, N8 = N4.concat([[1, 1], [1, -1], [-1, 1], [-1, -1]]);
    for (const [nb, n8, tail] of [[N4, 0, ''], [N8, 1, ', corners count']]) for (const [need, say] of [['1', 'exactly one full neighbour'], ['1234', 'a full neighbour'], ['2', 'exactly two full neighbours'], ['12', 'one or two full neighbours'], ['13', 'one or three full neighbours'], ['234', 'two or more full neighbours'], ['3', 'exactly three full neighbours']]) for (const keep of [1, 0]) {
      const many = need === '1234' && n8 ? '12345678' : need === '234' && n8 ? '2345678' : need;
      add(`cell${n8}${need}${keep}`, 1.8 + need.length * 0.1 + n8 * 0.6 + (keep ? 0 : 0.8), keep ? `a cell with ${say} is filled${tail}` : `only cells with ${say} are full${tail}`, s => { const c = s.length ? s[0].c : 'b'; if (s.some(q => q.c !== c)) return null; const full = new Set(s.map(q => q.y * w + q.x)), out = keep ? s.slice() : []; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { if (keep && full.has(y * w + x)) continue; let n = 0; for (const [a, b] of nb) if (ok(x + a, y + b) && full.has((y + b) * w + x + a)) n++; if (many.includes(n) && n) out.push({ k: 'n' + (y * w + x), c, x, y }); } return out; });
    }
    function ok(x, y) { return x >= 0 && y >= 0 && x < w && y < h; }
    return LIB[id] = list;
  }
  /** Ways of one piece alone: (its places so far, the picture's size) → the next place, or null. */
  const WAYS = [], ring = (w, h) => { const l = []; for (let x = 0; x < w; x++) l.push([x, 0]); for (let y = 1; y < h; y++) l.push([w - 1, y]); for (let x = w - 2; x >= 0 && h > 1; x--) l.push([x, h - 1]); for (let y = h - 2; y > 0 && w > 1; y--) l.push([0, y]); return l; };
  const way = (id, w, say, f) => WAYS.push({ id, w, say, f }), eq = (a, b) => a && b && a[0] === b[0] && a[1] === b[1], sub = (a, b) => [a[0] - b[0], a[1] - b[1]], inside = (p, w, h) => p[0] >= 0 && p[1] >= 0 && p[0] < w && p[1] < h;
  way('on', 1, 'moves on in the same direction', (P, w, h) => { const n = P.length; if (n < 2) return null; const p = P[n - 1], d = sub(p, P[n - 2]), q = [p[0] + d[0], p[1] + d[1]]; return inside(q, w, h) ? q : null; });
  way('bounce', 1.2, 'turns back at the walls', (P, w, h) => { const n = P.length; if (n < 2) return null; const p = P[n - 1], d = sub(p, P[n - 2]), one = (a, e, m) => a + e < 0 || a + e >= m ? a - e : a + e; const q = [one(p[0], d[0], w), one(p[1], d[1], h)]; return inside(q, w, h) ? q : null; });
  way('wrap', 1.6, 'comes in again on the other side', (P, w, h) => { const n = P.length; if (n < 2) return null; const p = P[n - 1], d = sub(p, P[n - 2]), m = (a, k) => (a % k + k) % k; if (n > 2) { const e = sub(P[n - 2], P[n - 3]); if (m(e[0], w) !== m(d[0], w) || m(e[1], h) !== m(d[1], h)) return null; } return [m(p[0] + d[0], w), m(p[1] + d[1], h)]; });
  way('ahead', 1.8, 'every step is one longer', (P, w, h) => { const n = P.length; if (n < 3) return null; const a = sub(P[n - 1], P[n - 2]), b = sub(P[n - 2], P[n - 3]), q = [P[n - 1][0] + 2 * a[0] - b[0], P[n - 1][1] + 2 * a[1] - b[1]]; return inside(q, w, h) && !eq(a, b) ? q : null; });
  for (const [t, n] of [[1, 'right'], [-1, 'left']]) way('screw' + t, 1.8, `turns to the ${n} at every step`, (P, w, h) => { const n = P.length; if (n < 2) return null; const p = P[n - 1], d = sub(p, P[n - 2]), q = [p[0] - t * d[1], p[1] + t * d[0]]; return inside(q, w, h) ? q : null; });
  for (const p of [2, 3]) way('steps' + p, 1.4 + 0.3 * p, `${num(p)} steps take turns`, (P, w, h) => { const n = P.length; if (n < p + 1) return null; const d = sub(P[n - p], P[n - p - 1]), q = [P[n - 1][0] + d[0], P[n - 1][1] + d[1]]; return inside(q, w, h) ? q : null; });
  for (const p of [2, 3, 4, 5]) way('back' + p, 1 + 0.3 * p, `goes through ${num(p)} places again and again`, P => P.length >= p ? P[P.length - p] : null);
  for (const [s, side] of [[1, 'right'], [-1, 'left']]) for (const v of [1, 2, 3]) way(`edge${s * v}`, 1.4 + 0.3 * v, `goes round along the edge${v > 1 ? `, ${num(v)} cells a step` : ''}`, (P, w, h) => { const l = RING(w, h), i = l.findIndex(q => eq(q, P[P.length - 1])); return i < 0 ? null : l[((i + s * v) % l.length + l.length) % l.length]; });
  for (const v of [1, 2, 3]) { way('read' + v, 1.6 + 0.2 * v, 'goes on as one reads', (P, w, h) => { const [x, y] = P[P.length - 1], i = y * w + x + v; return i < w * h ? [i % w, Math.floor(i / w)] : null; }); way('down' + v, 1.8 + 0.2 * v, 'goes column by column', (P, w, h) => { const [x, y] = P[P.length - 1], i = x * h + y + v; return i < w * h ? [Math.floor(i / h), i % h] : null; }); }
  const RINGS = {}, RING = (w, h) => RINGS[w + 'x' + h] = RINGS[w + 'x' + h] || ring(w, h);
  /** Each colour that stands there once in every picture, alone. Gives the ways that fit its whole path: [{ way, good, says }] per colour. */
  function alone(D) {
    const out = []; if (D.steps.slice(0, D.n).some((t, j) => t !== j)) return out;
    for (const c of 'bog') { const v = V.indexOf(c), P = D.F.map(f => { const i = f.indexOf(v); return i < 0 || f.indexOf(v, i + 1) >= 0 ? null : [i % D.w, Math.floor(i / D.w)]; }); if (P.some(p => !p)) continue;
      for (const y of WAYS) { let good = 0, ok = true; for (let i = 1; i < P.length && ok; i++) { const q = y.f(P.slice(0, i), D.w, D.h); if (q) { if (eq(q, P[i])) good++; else ok = false; } } if (!ok || !good) continue; const Q = P.slice(); while (Q.length <= D.T) { const q = y.f(Q, D.w, D.h); if (!q) break; Q.push(q); } if (/^(wrap|read|down)/.test(y.id) && Q.length > D.T) { const d = i => sub(Q[i], Q[i - 1]).join(), usual = d(1), odd = i => d(i) !== usual; if (range(D.T - D.n + 1).some(k => odd(D.n + k)) && !range(D.n - 1).some(k => odd(k + 1))) continue; }      // round an edge that nobody was seen to pass
        out.push({ c, y, good, says: Q.length > D.T ? Q[D.T] : null }); } }
    return out;
  }
  const family = D => P.rules[D.rule[0]](D.rule[1], D);
  const fams = new WeakMap(), own = D => { let l = fams.get(D); if (!l) { l = family(D).map((r, k) => Object.assign({ r, own: k }, follow(D, r))); fams.set(D, l); } return l; }, truth = D => own(D)[0];
  const everybody = (D, fast) => D.far ? [] : fast ? whole(D.w, D.h).map(r => { const q = follow(D, r, { fast }); q.r = r; return q; }).filter(q => !q.stop) : whole(D.w, D.h).map(r => Object.assign({ r }, follow(D, r)));
  /** Everything one may read here. */
  const readings = D => own(D).concat(everybody(D)), NEED = D => Math.min(2, D.n - 1);

  /* ---------- people who don't look for a rule ---------- */
  function lazy(D) {
    const L = D.F[D.n - 1], P2 = D.F[Math.max(0, D.n - 2)], { w, h } = D, z = {}, put = (k, o) => { z[k] = text(o, w); }, act = c => paint(W.act(c, { w, h, lamp: null, p: pieces(L, w).filter(q => q.c !== '#') }).p.concat(pieces(L, w).filter(q => q.c === '#')), w, h);
    put('the last one again', L); put('the one before it', P2); put('the first one', D.F[0]); put('the second one', D.F[1]); if (D.n > 2) put('the third last', D.F[D.n - 3]); put('mirrored', act(['mirror'])); put('upside down', act(['half'])); put('all falls', act(['slide', 'bottom'])); put('all to the right', act(['slide', 'right'])); put('all to the left', act(['slide', 'left'])); put('all to the top', act(['slide', 'top'])); if (w === h) put('turned', act(['turn']));
    const diff = (a, b) => { let n = 0; for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) n++; return n; }; let best = -1, top = 1e9; for (let j = 0; j < D.n - 1; j++) { const n = diff(D.F[j], L); if (n <= top) { top = n; best = j; } } if (best >= 0) put('what came after the one most alike', D.F[best + 1]);
    /* the change once more: what came is there, and comes once more the same way */
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { put(`all one on ${dx}.${dy}`, paint(pieces(L, w).map(q => q.c === '#' ? q : Object.assign({}, q, { x: q.x + dx, y: q.y + dy })), w, h)); }
    const way1 = pieces(L, w).map(q => { const a = pieces(P2, w).filter(x => x.c === q.c), b = pieces(L, w).filter(x => x.c === q.c); if (a.length !== 1 || b.length !== 1) return q; const x = 2 * q.x - a[0].x, y = 2 * q.y - a[0].y; return Object.assign({}, q, { x: Math.max(0, Math.min(w - 1, x)), y: Math.max(0, Math.min(h - 1, y)) }); }); put('everyone the last step once more', paint(way1, w, h)); const back1 = (a, b, m) => { const c = 2 * a - b; return c < 0 || c >= m ? b : c; }; put('everyone on, back at the walls', paint(pieces(L, w).map(q => { const a = pieces(P2, w).filter(x => x.c === q.c), b = pieces(L, w).filter(x => x.c === q.c); return a.length !== 1 || b.length !== 1 ? q : Object.assign({}, q, { x: back1(q.x, a[0].x, w), y: back1(q.y, a[0].y, h) }); }), w, h));
    const f = new Int8Array(L); for (let i = 0; i < f.length; i++) if (!f[i]) for (const [a, b] of DIR) { const x = i % w + a, y = Math.floor(i / w) + b; if (x >= 0 && y >= 0 && x < w && y < h && L[y * w + x] && L[y * w + x] < 4) { f[i] = L[y * w + x]; break; } } put('it grows on all sides', f);
    if (D.only) for (const k in z) z[k] = text(paint(strip(D, pieces(code(z[k]), w)), w, h), w); return z;
  }

  /** Why this answer? right · breaks (q: the reading, it stops at q.stop) · heavier: a reading that fits everything shown · none (off: cells that don’t fit) */
  function reason(it, a) {
    const D = data(it); if (a === it.answer) return { end: 'right' }; const say0 = truth(D).r.say, L = readings(D).filter(q => q.says === a && !q.r.mute && q.r.say !== say0), score = q => Math.min(q.good, 4) - q.r.w + (q.own !== undefined ? 1.5 : 0) + (D.door === q.r.id ? 9 : 0), best = l => l.slice().sort((x, y) => score(y) - score(x))[0];
    const fits = L.filter(q => !q.stop && q.good >= NEED(D)); if (fits.length) return { end: 'heavier', q: best(fits) }; const stops = L.filter(q => q.stop && q.stop.j > 0 && !q.r.long && (q.own !== undefined || q.good > 0 || D.door === q.r.id));      // a rule that never came out right is nobody’s reason
    if (stops.length) return { end: 'breaks', q: best(stops) };
    if (!D.far) { const t = truth(D), j = t.all.findIndex((s, i) => i > D.T && text(paint(s, D.w, D.h), D.w) === a); if (j > 0) return { end: 'none', off: 0 }; }
    if (D.far || D.T > D.n) { const t = own(D)[0].all; for (const d of [-1, 1, -2, 2]) { const s = d < 0 ? t[D.T + d] : beyond(D, d); if (s && text(paint(strip(D, s), D.w, D.h), D.w) === a) return { end: 'none', at: D.T + d }; } } else { const s = beyond(D, 1); if (s && text(paint(s, D.w, D.h), D.w) === a) return { end: 'none', at: D.T + 1 }; }
    const x = code(a), y = code(it.answer); let off = 0; for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) off++; return { end: 'none', off };
  }
  /** The right pieces so many steps after the asked picture. */
  const beyond = (D, n) => { let s = truth(D).end; for (let i = 1; i <= n && s; i++) s = truth(D).r.next(s, D.T + i, D.shown); return s; };

  /* ---------- where everything stands ---------- */
  const margin = D => D.lamp ? 0.8 : 0.06;      // of a small picture: the lamp hangs in it and stays clear of the numbers
  /** Lamps want room between the small pictures; where the pictures would become too small for it, they stand closer. */
  const layout = (D, box) => { const g = D.lamp ? lay(D, box, 16, 9) : null; return g && g.s >= 12 ? g : lay(D, box, D.lamp ? 6 : 8, 4); };
  function lay(D, box, gap, low) {
    const W0 = Math.floor(Math.min(box.w, 460)), H0 = box.h, n = D.n, m = D.lamp && D.lamp.length > D.n ? 0.72 : 0.06, z = 2 * margin(D), gw = D.w + 2 * m, gh = D.h + 2 * m, lab = 13, big = D.far || D.T !== D.n ? 17 : 15; let best = null;
    for (const least of [36, 26]) if (!best && (least > 30 || W0 / gw < 36)) for (let cols = 1; cols <= n; cols++) { const rows = Math.ceil(n / cols); for (let c = least < 36 && D.w * 36 <= W0 ? 36 : Math.min(58, Math.floor(W0 / gw)); c >= (least < 36 && D.w * 36 <= W0 ? 36 : least); c--) { const s = Math.min(c * 0.62, 26, (W0 - gap * (cols - 1)) / cols / (D.w + z), (H0 - 10 - big - c * gh - rows * (lab + low)) / rows / (D.h + z)); if (s < 4) continue; const score = Math.min(s, 20) * 2.4 + Math.min(c, 50) - (cols * rows - n) * 1.2 - (rows > 1 && D.w <= 5 && cols < 3 && D.h > 2 ? 3 : 0); if (!best || score > best.score) best = { score, cols, rows, c, s: Math.floor(s * 4) / 4 }; } }
    if (!best) best = { cols: n, rows: 1, c: 36, s: Math.min(6, Math.floor((W0 - gap * (n - 1)) / n / (D.w + z) * 4) / 4) };      // a phone on its side
    return Object.assign(best, { w: W0, m, gw, gh, lab, gap, low, big });
  }
  const label = (D, j) => D.far ? D.steps[j] === 0 ? 'start' : String(D.steps[j]) : String(D.steps[j] + 1), named = (D, j) => D.far ? D.steps[j] === 0 ? 'The start' : `Step ${D.steps[j]}` : `Picture ${D.steps[j] + 1}`;

  /* ---------- drawing ---------- */
  const none = `<rect class="${ID}-none" x="-7.500" y="-7.500" width="15" height="15" rx="3"/>`, tile = c => W.tile(c === '#' ? 'n' : c);
  const sun = (D, side) => { const w = D.w * U, h = D.h * U, [a, b] = SIDE[side], x = w / 2 + a * (w / 2 + 7.500), y = h / 2 + b * (h / 2 + 7.500); return `<g class="${ID}-sun" transform="translate(${x} ${y})"><path d="M0-6.800V6.800M-6.800 0H6.800M-4.800-4.800 4.800 4.800M4.800-4.800-4.800 4.800"/><circle r="4"/></g>`; };
  /** One picture. o: { px: cell size, k: true = the pieces glide, no: what somebody expected (numbers), big: without room for the lamp, lamp, cls } */
  function draw(D, s, o) {
    const w = D.w * U, h = D.h * U, mg = o.big ? D.lamp && D.lamp.length > D.n ? 0.72 : 0.06 : margin(D), m = mg * U, out = [], list = o.k ? s : pieces(paint(s, D.w, D.h), D.w); let lines = ''; for (let x = 1; x < D.w; x++) lines += `M${x * U} 0V${h}`; for (let y = 1; y < D.h; y++) lines += `M0 ${y * U}H${w}`;
    const now = o.no ? paint(s, D.w, D.h) : null;
    for (const q of list) { if (q.x < 0 || q.y < 0 || q.x >= D.w || q.y >= D.h) continue; const i = q.y * D.w + q.x; if (now && now[i] !== o.no[i]) continue; out.push(`<g${o.k ? ` data-k="s${q.k}"` : ''} transform="translate(${q.x * U + 10} ${q.y * U + 10})">${`<g class="${q.fresh ? ID + '-pop' : ''}">${tile(q.c)}</g>`}</g>`); }
    if (now) for (let i = 0; i < now.length; i++) if (now[i] !== o.no[i]) { const put = (v, x, y) => `<g transform="translate(${x} ${y}) scale(.56)">${v ? tile(V[v]) : none}</g>`; out.push(`<g transform="translate(${i % D.w * U + 10} ${Math.floor(i / D.w) * U + 10})"><rect class="${ID}-odd" x="-9.500" y="-9.500" width="19" height="19" rx="3"/>${put(o.no[i], -4, -4)}<path class="${ID}-cross" d="M-9 1 1-9"/>${put(now[i], 4.300, 4.300)}</g>`); }
    return `<svg class="${ID}-pic ${o.cls || ''}" viewBox="${f1(-m)} ${f1(-m)} ${f1(w + 2 * m)} ${f1(h + 2 * m)}" width="${f1((D.w + 2 * mg) * o.px)}" height="${f1((D.h + 2 * mg) * o.px)}" aria-hidden="true"><rect class="gr-sheet" x="0" y="0" width="${w}" height="${h}" rx="2"/><path class="gr-lines" d="${lines}"/>${o.lamp ? sun(D, o.lamp) : ''}${out.join('')}</svg>`;
  }
  const small = (D, g, j, o) => draw(D, pieces(D.F[j], D.w), Object.assign({ px: g.s, lamp: D.lamp && D.lamp[j] }, o));
  function plate(it, w, box) {
    const D = data(it), g = layout(D, box), a = code(w.a), blank = !a.some((v, i) => v && !D.fixed.includes(i)), step = D.steps[D.n]; last = box;
    const row = range(D.n).map(j => { const jump = j && D.steps[j] - D.steps[j - 1] > 1; return `<div class="${ID}-one${jump ? ' ' + ID + '-jump' : ''}"><b>${label(D, j)}</b><div data-at="f${j}"${w.film && !w.won ? ` class="${ID}-shows" style="animation-delay:${(j * 0.9).toFixed(1)}s"` : ''}>${small(D, g, j)}</div></div>`; }).join('');
    const cells = range(D.w * D.h).map(i => { const v = a[i], say = `Row ${Math.floor(i / D.w) + 1}, cell ${i % D.w + 1}: ${WORD[V[v]]}`, face = v ? `<svg viewBox="-10 -10 20 20" aria-hidden="true">${tile(V[v])}</svg>` : ''; return D.fixed.includes(i) || w.won ? `<span class="${ID}-c">${face}</span>` : `<button class="${ID}-c" data-do="c${i}" aria-label="${say}">${face}</button>`; }).join('');
const film = w.film && !w.won ? `<div class="${ID}-film" style="--n:${D.n}">${range(D.n).map(j => `<div style="animation-delay:${(j * 0.9).toFixed(1)}s">${small(D, { s: g.c }, j, { big: 1 })}<b>${label(D, j)}</b></div>`).join('')}</div>` : '';
    return `<div class="${ID}" style="width:${g.w}px;--c:${g.c}px;--m:${f1(g.m * g.c)}px"><div class="${ID}-row" style="grid-template-columns:repeat(${g.cols},auto);gap:${g.low}px ${g.gap}px">${row}</div><div class="${ID}-next${w.won ? ' ' + ID + '-won' : ''}${w.old ? ' ' + ID + '-old' : ''}${D.lamp && D.lamp.length === D.n ? ' ' + ID + '-aside' : ''}"><b data-at="n" style="height:${g.big}px">${D.far ? `after ${step} steps` : `picture ${step + 1}`}</b><div class="${ID}-big" style="width:${f1(g.gw * g.c)}px;height:${f1(g.gh * g.c)}px">${D.lamp && D.lamp[D.n] ? `<div class="${ID}-under">${draw(D, [], { px: g.c, big: 1, lamp: D.lamp[D.n] })}</div>` : ''}<div class="${ID}-sheet" style="grid-template-columns:repeat(${D.w},var(--c))">${cells}</div>${film}<div class="${ID}-lay" data-at="big"></div></div></div></div>`;
  }
  const SIDES_ = { top: 'above', bottom: 'below', left: 'on the left', right: 'on the right' }, PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.500v13l11-6.500z"/></svg>';
  const plays = D => !D.far && D.T === D.n && D.n > 2, bare = (D, w) => text(D.F[0].map((v, i) => D.fixed.includes(i) ? 4 : 0), D.w), ending = D => text(D.F[D.n - 1], D.w);
  const tools = (it, w) => { const D = data(it), k = [...D.inks].map(c => `<button class="key ${ID}-ink" data-do="i${c}" aria-label="${WORD[c]}" aria-pressed="${w.ink === c}"><svg viewBox="-10 -10 20 20" aria-hidden="true">${tile(c)}</svg></button>`), empty = w.a === bare(D);
    if (!D.one) k.push(`<button class="key ${ID}-word" data-do="${D.keep ? 'clear' : 'copy'}"${(D.keep ? empty : w.a === ending(D)) ? ' disabled' : ''}>${D.keep ? 'clear' : 'copy'}</button>`);      // it never changes its name under the finger; undo takes it back
 if (plays(D)) k.push(`<button class="key ${ID}-word" data-do="film" aria-label="Play the pictures">${PLAY}<span>play</span></button>`); return `<div class="${ID}-keys">${k.join('')}</div>`; };

  /* ---------- the run: a film in the big picture ---------- */
  /** The steps that are shown: all of them, or of many only what one needs to see the laps. */
  function stations(D, q) {
    if (D.T <= 12) return range(D.T + 1); const l = new Set(range(D.n + 1).map(j => D.steps[j])), lap = q.r.lap || 0; for (let i = 0; i <= 4 && i < D.T; i++) l.add(i);
    if (lap) { for (let k = lap; k <= D.T; k += lap) l.add(k); for (let i = 1; i < 4; i++) if (lap * i / 4 % 1 === 0) l.add(lap * i / 4); const r = Math.floor(D.T / lap) * lap; for (let i = r; i < D.T; i += D.T - r > 6 ? 2 : 1) l.add(i); } else for (let i = 0; i < D.T; i += Math.ceil(D.T / 14)) l.add(i);
    let s = [...l].filter(i => i <= D.T).sort((a, b) => a - b); if (s.length > 22) { const must = new Set(D.steps.concat(D.T)); s = s.filter((i, k) => must.has(i) || i === 0 || k % 2 === 0 || lap && i % lap === 0 && s.length < 40); } return s;
  }
  const caption = (D, i, lap) => D.far ? `<span>${i === 0 ? 'start' : `step ${i}`}${lap && i && i % lap === 0 ? ` · ${i / lap === 1 ? 'one round' : num(i / lap) + ' rounds'}` : ''}</span>` : `picture ${i + 1}`;
  function walk(it, q) {
    const D = data(it), g = layout(D, last), steps = [], stop = q.stop, right = q.own === 0, lit = right ? ID + '-yes' : '';
    for (const i of stations(D, q)) {
      const s = q.all[i], j = D.at[i], t = 't' + i; if (!s) continue; const asked = i === D.T, lamp = D.lamp ? asked ? D.lamp[D.n] : j !== undefined ? D.lamp[j] : null : null; if (stop && i > stop.i) break;
      if (stop && i === stop.i) { const no = paint(s, D.w, D.h); steps.push({ at: 'n', show: caption(D, i, q.r.lap), ok: true, t }, { at: 'big', show: draw(D, s, { px: g.c, big: 1, k: true, lamp }), ok: true, t }, { at: 'big', show: draw(D, pieces(D.F[j], D.w), { px: g.c, big: 1, no, lamp }), ok: true, t: 'x' }, { at: 'f' + j, show: small(D, g, j, { no }), ok: false, t: 'x' }); break; }
      steps.push({ at: 'n', show: caption(D, i, q.r.lap), ok: true, t }, { at: 'big', show: draw(D, asked ? strip(D, s) : s, { px: g.c, big: 1, k: true, lamp, cls: asked ? lit : '' }), ok: true, t }); if (j !== undefined) steps.push({ at: 'f' + j, show: small(D, g, j, { cls: lit }), ok: true, t });
    }
    return steps;
  }
  const broken = (D, q) => `“${cap(q.r.say)}”? ${named(D, q.stop.j)} says no.`;
  const NONE = (D, q) => q.at !== undefined ? D.far ? `That is step ${q.at}, not step ${D.T}.` : q.at > D.T ? 'That comes one picture later.' : 'That comes one picture earlier.' : D.one && D.far ? 'Counting on ends somewhere else.' : `It looks different. ${cap(num(q.off))} ${q.off === 1 ? 'cell is' : 'cells are'} off.`;

  const P = TR.place({
    id: 'sequence.grids', name: 'Keep it going', world: 'pictures', version: 1, ruleFits: true, plateAgain: true,
    how: 'The small pictures are a film. Draw the picture that is asked for: pick a colour, tap a cell; a second tap empties it. Sometimes it begins as a copy of the last picture, sometimes empty. Black cells stay. Play shows the film.',
    levels: ['Every step the same', 'Walls, floors and light', 'It grows, hides, turns', 'One moves the other', 'How long is a round?', 'Two things at once'],
    ideas: [], script: {}, controls: () => null, rules: {},

    start(it) { const D = data(it); return { a: D.keep ? ending(D) : bare(D), ink: D.inks[0] }; },
    plate, tools, toolsHeight: () => 54,
    tap(it, w, id) {
      const D = data(it), z = { a: w.a, ink: w.ink }; if (/^i.$/.test(id)) return D.inks.includes(id[1]) && id[1] !== w.ink ? Object.assign(z, { ink: id[1] }) : w; if (id === 'film') return plays(D) ? Object.assign(z, { film: (w.film || 0) + 1 }) : w;
      if (id === 'copy' && !D.one) return Object.assign(z, { a: ending(D) }); if (id === 'clear' && !D.one) return Object.assign(z, { a: bare(D) }); const i = /^c(\d+)$/.test(id) ? +id.slice(1) : -1; if (i < 0 || i >= D.w * D.h || D.fixed.includes(i)) return w;
      const o = code(w.a), v = V.indexOf(w.ink), was = o[i]; if (D.one === 'single') o.fill(0); if (D.one) for (let k = 0; k < o.length; k++) if (o[k] === v) o[k] = 0; for (const k of D.fixed) o[k] = 4; o[i] = was === v ? 0 : v; z.a = text(o, D.w);
      if (D.one === 'each' && was !== v) { const k = D.inks.indexOf(w.ink), n = D.inks.length, open = range(n).map(d => D.inks[(k + 1 + d) % n]).find(c => !z.a.includes(c)); if (open) z.ink = open; } return z;
    },
    main(it, w) { const D = data(it), n = [...w.a].filter(c => D.inks.includes(c)).length, all = D.one === 'each' && !D.may; const ready = all ? n === D.inks.length : D.keep ? w.a !== ending(D) : n > 0; return { label: 'Check', ready, final: true, why: all && n && !ready ? `${cap(WORD[[...D.inks].find(c => !w.a.includes(c))])} isn’t in the picture yet.` : D.keep ? 'Nothing has changed yet.' : 'Tap a cell in the big picture first.' }; },
    value: (it, w) => w.a, fill: (it, a) => ({ a, ink: it.data.inks[0] }), judge: (it, a) => ({ right: a === it.answer }),
    keys(it) { const k = { p: 'film', c: 'copy', x: 'clear' }; [...it.data.inks].forEach((c, i) => { k[i + 1] = 'i' + c; }); return k; },
    run(it, a, w) {
      const D = data(it), q = reason(it, a), next = { a, ink: w && w.ink || D.inks[0], old: 1 };
      if (q.end === 'right') return { end: 'right', say: it.data.win, steps: walk(it, truth(D)), work: { a, ink: D.inks[0], won: 1 } };
      if (q.end === 'heavier') return { end: 'heavier', say: 'That fits too. A simpler rule gives something else.', steps: walk(it, q.q), work: next };
      if (q.end === 'breaks') return { end: 'breaks', say: broken(D, q.q), steps: walk(it, q.q), work: next };
      return { end: 'none', say: NONE(D, q), steps: [], work: next };
    },
    tell(it) { return { say: it.data.why, steps: walk(it, truth(data(it))), work: { a: it.answer, ink: it.data.inks[0], won: 1 } }; },
    refuted(it, a) { const q = reason(it, a); return q.end === 'breaks' ? { at: 'f' + q.q.stop.j } : null; },
    why: it => it.data.why,
    words(it, w) {
      const D = data(it), say = o => { const l = []; for (let i = 0; i < o.length; i++) if (o[i]) l.push(`${WORD[V[o[i]]]} in row ${Math.floor(i / D.w) + 1}, cell ${i % D.w + 1}`); return l.join(', ') || 'empty'; };
      return `${D.h} rows of ${D.w} cells. ` + D.F.map((f, j) => `${named(D, j)}: ${say(f)}${D.lamp && D.lamp[j] ? `, lamp ${SIDES_[D.lamp[j]]}` : ''}.`).join(' ') + ` ${D.far ? `After ${D.T} steps` : `Picture ${D.T + 1}`}${D.lamp && D.lamp[D.n] ? `, lamp ${SIDES_[D.lamp[D.n]]}` : ''}, to draw: ${say(code(w.a))}.`;
    },
    looks: it => [P.start(it), { a: it.answer, ink: it.data.inks[0], old: 1 }, { a: it.answer, ink: it.data.inks[0], won: 1 }],
    demo(it) { const D = data(it), g = layout(D, last), q = truth(D); return D.far ? [] : range(D.T).map(i => ({ at: 'big', show: draw(D, q.all[i], { px: g.c, big: 1, k: true, lamp: D.lamp && D.lamp[D.at[i]] }), ok: true, t: i })).concat({ at: 'big', show: '', ok: true, t: 'e' }); },
    thumb(it, box) {
      const D = data(it), n = Math.min(3, D.n), l = range(n).map(k => pieces(D.F[D.n - n + k], D.w)).concat([pieces(code(it.answer), D.w)]), gw = D.w * U + 6, tall = D.w > 6 || D.h < 3, cols = tall ? 1 : n + 1, rows = tall ? n + 1 : 1, gh = D.h * U + 6, k = Math.min(156 / (cols * gw), 68 / (rows * gh)); let o = '';
      l.forEach((s, j) => { const x = (160 - cols * gw * k) / 2 + (tall ? 0 : j * gw * k), y = (72 - rows * gh * k) / 2 + (tall ? j * gh * k : 0); o += `<g transform="translate(${f1(x)} ${f1(y)}) scale(${k.toFixed(3)})"><rect x="2" y="2" width="${gw - 4}" height="${gh - 4}" rx="2" fill="none" stroke="${j === n ? 'var(--mark)' : 'currentColor'}" stroke-width="${j === n ? 5 : 2}"/>${s.map(q => `<g transform="translate(${q.x * U + 13} ${q.y * U + 13})">${tile(q.c)}</g>`).join('')}</g>`; });
      return `<svg viewBox="0 0 160 72" width="${box.w}" height="${box.h}" aria-hidden="true">${o}</svg>`;
    }
  });

  /* ---------- making a puzzle ---------- */
  /** o: { level, w, h, n: how many pictures are shown, steps (0, 1, … if left out), rule, far, one, may: a piece can be out of sight, keep, inks, only, ask, why, win, trap: ids of the readings for the wrong door, best first, needs: false if there may be none, given: the lamp of the asked picture is shown, too, habit: true if a lazy player may be right, lazy: how the names of those begin who may be right here, most: how many taps at most, law, d } */
  P.lost = {};      // counts why pictures are thrown away (tests only)
  const no = k => { P.lost[k] = (P.lost[k] || 0) + 1; return null; };
  P.build = function (r, o) {
    const steps = o.steps || range(o.n + 1), n = steps.length - 1, T = steps[n], leak = !!r.leak, base = { w: o.w, h: o.h, steps, rule: o.rule, only: o.only || null, far: !!o.far };
    const t = P.rules[o.rule[0]](o.rule[1], base)[0], s = [t.first(base)]; for (let i = 1; i <= T; i++) { const z = t.next(s[i - 1], i, () => null); if (!z) return no('rule'); s.push(z); }
    const f = steps.slice(0, n).map(i => text(paint(s[i], o.w, o.h), o.w)), D0 = { w: o.w, h: o.h, f, steps, far: !!o.far, inks: o.inks || [...'bog'].filter(c => f.some(x => x.includes(c))).join(''), one: o.one || null, may: !!o.may, keep: !!o.keep, only: o.only || null, lamp: o.lamp ? steps.slice(0, n + (o.given ? 1 : 0)).map(i => o.lamp(i)) : null, rule: o.rule, door: null, why: o.why, win: o.win };
    const D = data(D0), answer = text(paint(strip(D, s[T]), o.w, o.h), o.w), end = f[n - 1]; if (answer === (D.only ? text(paint(strip(D, pieces(D.F[n - 1], o.w)), o.w, o.h), o.w) : end) || !/[bog]/.test(answer)) return no('same'); if ([...answer].some(c => /[bog]/.test(c) && !D0.inks.includes(c))) return no('ink');
    if (o.level > 8 && !o.far && o.h > 1 && f.includes(answer)) return no('seen'); if (f.some((x, i) => i && x === f[i - 1]) && !o.rest) return no('rests'); if (o.one === 'each' && !o.may && f.concat(answer).some(x => [...D0.inks].some(c => !x.includes(c)))) return no('hidden'); const taps = D0.keep ? [...answer].filter((c, i) => c !== end[i]).length : [...answer].filter(c => /[bog]/.test(c)).length; if (taps > (o.most || 9)) return no('taps');
    const L = own(D), need = NEED(D); if (L[0].stop || L[0].says !== answer) return no('truth');
    if (o.level > 3 && !o.habit && !leak) { const z = lazy(D); for (const k in z) if (z[k] === answer && !(o.lazy && k.startsWith(o.lazy))) return no('lazy ' + k); }
    for (const q of L) if (!q.stop && q.good >= need && q.says && q.says !== answer && !q.r.long) return no('rival ' + q.r.id);
    const A = code(answer); if (!o.far) for (const x of alone(D)) if (x.good >= need && x.says && A[x.says[1] * o.w + x.says[0]] !== V.indexOf(x.c) && !(o.may || o.over)) return no('way ' + x.y.id);
    for (const q of everybody(D, true)) if (q.good >= (/^again/.test(q.r.id) ? 1 : need) && q.says && q.says !== answer && (q.r.w <= L[0].r.w + 1.4 || /^again/.test(q.r.id))) return no('rival ' + q.r.id);
    const it = { ask: o.ask || 'What does the next picture look like?', data: D0, answer, trap: null };
    if (o.trap) {
      const ok = q => q && q.own !== 0 && !q.r.long && !q.r.mute && q.stop && q.stop.j > 0 && q.says && q.says !== answer && /[bog]/.test(q.says) && q.r.say !== L[0].r.say; let all = null, door = null; for (const id of o.trap) { const q = L.find(q => q.r.id === id) || (all = all || everybody(D)).find(q => q.r.id === id); if (ok(q)) { door = q; break; } }
      if (door) { D0.door = D.door = door.r.id; if (P.reason(it, door.says).end !== 'breaks') return no('door'); it.trap = { move: 'fits', answer: door.says }; } else if (o.needs !== false) return no('no door');
    }
    if (o.law) { if (!it.trap) return no('law'); it.law = Object.assign({ without: it.trap.answer }, o.law); } if (o.d !== undefined) it.d = o.d; return it;
  };
  Object.assign(P, { data, follow, readings, own, truth, reason, layout, lazy, alone, whole, WAYS, paint, code, text, pieces, named, range, num, cap, DIR, SIDE, RING, beyond, word, W });
})();
