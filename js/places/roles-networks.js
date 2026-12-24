/* Same roles, Networks. The same network twice: once as it was, once shaken up. One point of the first drawing carries a star. Which point of the second one is it now?
   item.data { a, b: the two networks (world Networks), da, db: their drawings on the same lattice, s: the star, a point of a, cue: what tells it from its look-alikes, fig: the first drawing shows something (then it stands upright),
               notes: the four note signs are there, why, win }
   answer      a point of b. Right is every point that some matching of the two networks gives to the star: with a twin there are two.
   work        { a: the chosen point or null, old: it comes from the last try, pen: null or a note sign, m: [{ point: sign } of the first drawing, { … } of the second] }
   P.cues      what can tell two points apart, in the order in which somebody sees it. Each: { id, of(g, p) → something that can be compared, also between two networks }
   P.apart(D, q)   the first thing in which the star and point q of b differ: { id, say, a: what to light in the first drawing, b: in the second, at }. Null if q plays its part
   The run     lines of both points light up in step, then what tells them apart, and it stops there. If the point is right, the second drawing flows back into the first. Ideas: data/ideas/roles-networks.js */
(function () {
  'use strict';
  const TR = globalThis.TR, W = TR.worlds.networks, LAT = [3, 5], GAP = 22, SIGNS = 4, all = n => Array.from({ length: n }, (_, i) => i), uniq = l => [...new Set(l)];
  const NUM = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen'], cap = s => s[0].toUpperCase() + s.slice(1), many = (n, one, more) => `${NUM[n]} ${n === 1 ? one : more || one + 's'}`, lines = n => many(n, 'line');
  let last = { w: 336, h: 330 };                                         // the box the plate was last drawn for: the run draws into the same places

  /* ---------- a network as bits, for quick counting. Point p is bit p ---------- */
  const POP = all(1024).map(x => { let k = 0; while (x) { k += x & 1; x >>= 1; } return k; }), kept = new WeakMap(), each = (m, f) => { for (let q = 0; m; q++, m >>= 1) if (m & 1) f(q); };
  const bits = g => { let B = kept.get(g); if (B) return B; B = { n: g.n, M: g.M || Array(g.n).fill(0) }; if (!g.M) for (const [a, b] of g.e) { B.M[a] |= 1 << b; B.M[b] |= 1 << a; } B.deg = B.M.map(m => POP[m]); kept.set(g, B); return B; };
  const kinds = g => g.look || g.e.some(e => e[2]);
  /** How many triangles stand on p. */
  const triangles = (g, p) => { const B = bits(g); let k = 0; each(B.M[p], q => { k += POP[B.M[q] & B.M[p]]; }); return k / 2; };
  /** How many lines to the nearest dead end (0: it is one, 99: there is none). */
  const toEnd = (g, p) => { const B = bits(g); let ends = 0, f = 1 << p, seen = f, d = 0; B.deg.forEach((k, q) => { if (k === 1) ends |= 1 << q; }); while (f) { if (f & ends) return d; let x = 0; each(f, q => { x |= B.M[q]; }); f = x & ~seen; seen |= f; d++; } return 99; };
  /** Does p stand on a ring of four lines? The ring, or null. */
  const four = (g, p) => { const B = bits(g), l = []; each(B.M[p], q => l.push(q)); for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) { const c = B.M[l[i]] & B.M[l[j]] & ~(1 << p); if (c) return [p, l[i], all(g.n).find(q => c >> q & 1), l[j]]; } return null; };
  /** What is left without p: lists of points, the smallest first. */
  const parts = (g, p) => W.rules.parts.f(g, p).sort((x, y) => x.length - y.length || x[0] - y[0]);
  const sizes = (g, p) => { const B = bits(g), l = []; let left = (1 << g.n) - 1 & ~(1 << p); while (left) { let f = left & -left, s = f; while (f) { let x = 0; each(f, q => { x |= B.M[q]; }); f = x & ~s & ~(1 << p); s |= f; } l.push(POP[s]); left &= ~s; } return l.sort((x, y) => x - y).join(); };

  /* ---------- what tells two points apart ----------
     Lines first, stepping outwards: the point itself, its neighbours, their neighbours. In between the figures that one can see. The cue of the puzzle comes before others of its weight. */
  const step = k => (a, b) => W.tints([a, b], k);
  const CUES = [
    { id: 'count', all: step(0) }, { id: 'near', all: step(1) }, { id: 'triangle', of: triangles }, { id: 'toend', of: toEnd }, { id: 'four', of: (g, p) => !!four(g, p) }, { id: 'gate', of: (g, p) => sizes(g, p).includes(',') }, { id: 'parts', of: sizes },
    { id: 'two', all: step(2) }, { id: 'three', all: step(3) }
  ], FIGURES = ['toend', 'four', 'gate', 'parts'];
  const cuesOf = D => FIGURES.includes(D.cue) ? CUES.filter(c => !FIGURES.includes(c.id) || c.id === D.cue).slice(0, 4).concat(CUES.filter(c => FIGURES.includes(c.id) && c.id !== D.cue), CUES.slice(7)) : CUES;
  const differ = (c, D, q) => { if (c.of) return c.of(D.a, D.s) !== c.of(D.b, q); const [x, y] = c.all(D.a, D.b); return x[D.s] !== y[q]; };
  const deg = (g, p) => bits(g).deg[p], near = (g, p) => W.map(g).near[p], own = (g, p) => all(g.e.length).filter(k => g.e[k][0] === p || g.e[k][1] === p), along = (g, l) => l.slice(1).map((q, i) => W.line(g, l[i], q)), round = (g, l) => along(g, l.concat(l[0]));
  const inn = (g, p) => g.e.filter(([, b, k]) => k === 1 && b === p).length, out = (g, p) => g.e.filter(([a, , k]) => k === 1 && a === p).length, thick = (g, p) => own(g, p).filter(k => g.e[k][2] === 2).length;
  /** Which value turns up more often in x than in y, or the other way round: { v, x, y }. First one that is missing on one side, the star's side first. */
  const odd = (x, y) => { const vals = uniq(x.concat(y)).map(v => ({ v, x: x.filter(z => z === v).length, y: y.filter(z => z === v).length })).filter(o => o.x !== o.y); return vals.find(o => o.x && !o.y) || vals.find(o => !o.x) || vals.sort((p, q) => q.x - q.y - p.x + p.y)[0] || null; };
  const label = (g, l, f) => Object.fromEntries(l.map(p => [p, f ? f(p) : deg(g, p)])), numbered = l => Object.fromEntries(l.length > 1 ? l.flatMap((x, i) => x.map(p => [p, i + 1])) : []);
  /** What the way does at a point where only arrows go: [is it so, what one says, what one says of the other]. */
  const TURNS = [[(g, p) => !out(g, p), 'the way ends', 'it doesn’t'], [(g, p) => !inn(g, p), 'the way begins', 'it doesn’t'], [(g, p) => out(g, p) > 1, 'the way forks', 'it doesn’t'], [(g, p) => inn(g, p) > 1, 'two ways meet', 'they don’t']];

  /** The first thing in which the star and point q of the second drawing differ: { id, say, a, b, at } or null if nothing does and q plays its part. it: what q is called in the sentence.
      a and b: { lab: { point: text }, ink: lines that light up, hot: points that count, part: what is left without the point }, at: where one has to look */
  function apart(D, q, it) {
    const { a, b, s } = D, c = cuesOf(D).find(x => differ(x, D, q)); if (!c && W.same(a, b, s, q)) return null;
    const A = { lab: {}, ink: own(a, s), hot: [] }, B = { lab: {}, ink: own(b, q), hot: [] }, r = { id: c ? c.id : 'match', a: A, b: B, at: 'b' + q, say: '' }, t = it || 'this one', T = cap(t);
    if (r.id === 'count') {
      const k = deg(a, s), l = deg(b, q), i = inn(a, s), j = inn(b, q), n = i + out(a, s), m = j + out(b, q), u = thick(a, s), v = thick(b, q), look = x => x ? 'lit' : 'dark'; A.lab[s] = k; B.lab[q] = l; r.kind = k !== l ? 'count' : a.look && a.look[s] !== b.look[q] ? 'look' : u !== v ? 'thick' : 'arrows';
      r.say = r.kind === 'count' ? `The star has ${lines(k)}. ${T} has ${NUM[l]}.` : r.kind === 'look' ? `The star’s point is ${look(a.look[s])}. ${T} is ${look(b.look[q])}.` : r.kind === 'thick' ? `The star has ${many(u, 'thick line')}. ${T} has ${v ? NUM[v] : 'none'}.`
        : n !== m ? `The star has ${many(n, 'arrow')}. ${T} has ${m ? NUM[m] : 'none'}.` : `${cap(many(i, 'arrow'))} ${i === 1 ? 'leads' : 'lead'} to the star. ${j ? cap(NUM[j]) + (j === 1 ? ' leads' : ' lead') : 'None leads'} to ${t}.`; return r;
    }
    if (r.id === 'near') {
      if (kinds(a)) return other(D, q, r, t, it); const x = near(a, s), y = near(b, q), o = odd(x.map(p => deg(a, p)), y.map(p => deg(b, p))), X = x.filter(p => deg(a, p) === o.v), Y = y.filter(p => deg(b, p) === o.v), some = `a neighbour with ${lines(o.v)}`;
      A.lab = label(a, x); B.lab = label(b, y); A.hot = X; B.hot = Y; A.ink = X.map(p => W.line(a, s, p)); B.ink = Y.map(p => W.line(b, q, p)); r.at = X.length ? 'a' + X[0] : 'b' + Y[0];
      r.say = x.length === 1 ? `The star hangs on a point with ${lines(deg(a, x[0]))}. ${it ? 'Its look-alike’s' : 'This one’s'} has ${NUM[deg(b, y[0])]}.` : !o.y ? o.v === 1 ? `A dead end hangs on the star. None hangs on ${t}.` : `The star has ${some}. ${T} has none.` : !o.x ? o.v === 1 ? `A dead end hangs on ${t}. None hangs on the star.` : `${T} has ${some}. The star has none.`
        : o.v === 1 ? `${cap(many(o.x, 'dead end'))} ${o.x > 1 ? 'hang' : 'hangs'} on the star, ${NUM[o.y]} on ${t}.` : `The star has ${many(o.x, 'neighbour')} with ${lines(o.v)}. ${T} has ${NUM[o.y]}.`; return r;
    }
    if (r.id === 'triangle') { const x = W.rules.triangle.f(a, s), y = W.rules.triangle.f(b, q), n = l => l.length > 1 ? NUM[l.length] + ' triangles' : l.length ? 'a triangle' : 'none', put = (S, g, p, l) => { S.ink = uniq(l.flatMap(z => round(g, z))); S.hot = uniq(l.flat()).filter(z => z !== p); }; put(A, a, s, x); put(B, b, q, y); r.at = x.length ? 'a' + s : 'b' + q; r.say = !x.length ? `${T} stands in ${n(y)}. The star stands in none.` : `The star stands in ${n(x)}. ${T} stands in ${y.length === 1 ? 'only one' : n(y)}.`; return r; }
    if (r.id === 'toend') { const x = toEnd(a, s), y = toEnd(b, q), path = (g, p) => { const d = W.far(g, p), e = all(g.n).filter(z => deg(g, z) === 1).sort((u, v) => d[u] - d[v])[0]; return W.way(g, p, e); }, X = path(a, s), Y = path(b, q), put = (S, g, l) => { S.ink = along(g, l); S.hot = [l[l.length - 1]]; S.lab = label(g, l.slice(1), p => l.indexOf(p)); }; put(A, a, X); put(B, b, Y); r.at = 'a' + X[x]; r.say = it ? `From the star it is ${lines(x)} to a dead end, from ${t} ${NUM[y]}.` : `From the star it is ${lines(x)} to a dead end, from here ${NUM[y]}.`; return r; }
    if (r.id === 'four') { const x = four(a, s), y = four(b, q), S = x ? A : B, l = x || y; A.ink = B.ink = []; S.ink = round(x ? a : b, l); S.hot = l.slice(1); r.at = (x ? 'a' : 'b') + l[2]; r.say = x ? `The star stands on a ring of four. ${T} doesn’t.` : `${T} stands on a ring of four. The star doesn’t.`; return r; }
    if (r.id === 'gate' || r.id === 'parts') { const x = parts(a, s), y = parts(b, q); A.ink = B.ink = []; A.part = x; B.part = y; A.lab = numbered(x); B.lab = numbered(y); r.at = r.id === 'gate' && x.length < 2 ? 'b' + q : 'a' + s; r.say = r.id === 'gate' ? x.length > 1 ? `Without the star it falls apart. Without ${t} it doesn’t.` : `Without ${t} it falls apart. Without the star it doesn’t.` : `Without the star ${W.list(x.map(l => NUM[l.length]))} points are left. ${it ? 'Without it' : 'Here'} ${W.list(y.map(l => NUM[l.length]))}.`; return r; }
    return other(D, q, r, t, it);
  }
  const walks = (g, p, n) => { let l = [[p]]; for (let i = 0; i < n; i++) l = l.flatMap(w => near(g, w[w.length - 1]).filter(x => !w.includes(x)).map(x => w.concat(x))); return l; }, turnsOf = (g, w) => w.slice(1).map((x, i) => W.map(g).kind(w[i], x));
  /** Step by step outwards, with everything a line can be: which way from the star has no partner from q? The shortest one, with the point it leads to. */
  function other(D, q, r, t, it) {
    const { a, b, s } = D, T = cap(t), arrows = a.e.some(e => e[2] === 1), plain = a.e.some(e => !e[2]), sig = (g, p) => [g.look ? g.look[p] : 0, deg(g, p), inn(g, p), out(g, p), thick(g, p)].join(), name = (g, w) => turnsOf(g, w).join('/') + '|' + sig(g, w[w.length - 1]);
    if (!kinds(a) && reached(D, q, r, it)) return r;
    for (let n = 1; n < (r.id === 'match' ? 0 : a.n); n++) {
      const x = walks(a, s, n), y = walks(b, q, n), o = odd(x.map(w => name(a, w)), y.map(w => name(b, w))); if (!o) continue;
      const mine = o.x > o.y, g = mine ? a : b, h = mine ? b : a, w = (mine ? x : y).find(l => name(g, l) === o.v), rest = mine ? y : x, S = mine ? r.a : r.b, end = w[n], K = turnsOf(g, w), last_ = K[n - 1], you = mine ? 'The star' : T, him = mine ? it ? t : 'here' : 'the star', Him = mine ? T : 'The star', me = mine ? 'the star' : it ? t : 'here';
      S.ink = along(g, w); S.hot = w.slice(1); r.a.lab = {}; r.b.lab = {}; if (!arrows || plain) S.lab[end] = deg(g, end); (mine ? r.b : r.a).ink = []; r.at = (mine ? 'a' : 'b') + end;
      /* what one can say about the point at the end in a few words, if no way of the same kind from the other one leads to such a point */
      const lone = (f, any) => !rest.some(l => (any || turnsOf(h, l).join() === K.join()) && f(h, l[n]) === f(g, end)), L_ = lines(deg(g, end)), turn = TURNS.find(([f]) => f(g, end) && !rest.some(l => turnsOf(h, l).join() === K.join() && f(h, l[n]))), way = K.every(k => k === 1) ? 'after' : K.every(k => k === -1) ? 'before' : '';
      const say = !arrows && g.look ? n === 1 && lone((g, p) => g.look[p] + '|' + deg(g, p), true) && `${you} has a ${g.look[end] ? 'lit' : 'dark'} neighbour with ${L_}. ${Him} has none.` || n > 1 && lone((g, p) => g.look[p], true) && `${cap(lines(n))} from ${me} is a ${g.look[end] ? 'lit' : 'dark'} point. From ${him} not.`
        : a.e.some(e => e[2]) && (!arrows || plain) ? n === 1 && lone(deg) && (last_ === 1 ? `${you} sends an arrow to such a point. ${Him} doesn’t.` : last_ === -1 ? `${you} gets an arrow from such a point. ${Him} doesn’t.` : `${you} has a ${last_ === 2 ? 'thick' : arrows ? 'plain' : 'thin'} line to such a point. ${Him} doesn’t.`)      // its number of lines stands in the picture
        : !arrows ? n === 1 && lone(deg) && `${you} has a neighbour with ${L_}. ${Him} has none.`
        : way && turn ? `${n === 1 ? cap(way) : cap(many(n, 'arrow')) + ' ' + way} ${mine ? me : t} ${turn[1]}. ${cap(way)} ${mine ? t : him} ${turn[2]}.` : '';
      if (!say && n > 2) break; r.way = way; r.say = say || (n === 1 ? `The next points around ${t} are others than around the star.` : 'The next points match. The ones behind them don’t.'); r.far = n; return r;
    }
    /* the difference is far out, or every way has a partner and still nothing fits: the best that can be laid on top of each other */
    r.id = 'match'; const m = best(D, q), E = a.e, M = W.map(a), O = W.map(b), odd_ = f => all(E.length).find(i => f(E[i][0], E[i][1])), gone = odd_((x, y) => O.kind(m[x], m[y]) === undefined), k = gone === undefined ? odd_((x, y) => O.kind(m[x], m[y]) !== M.kind(x, y)) : gone, p = k === undefined ? all(a.n).find(x => a.look && a.look[x] !== b.look[m[x]]) : null, l = k === undefined ? [p] : E[k].slice(0, 2);
    r.a.ink = k === undefined ? [] : [k]; r.a.hot = l.filter(x => x !== s); r.b.ink = []; r.b.hot = l.map(x => m[x]).filter(x => x !== q); r.a.lab = {}; r.b.lab = {}; let i = 0; m.forEach((y, x) => { if (x === s) return; i++; r.a.lab[x] = i; r.b.lab[y] = i; }); r.at = 'a' + r.a.hot[0];
    const [u, v] = l.map(x => r.a.lab[x]), what = k === undefined ? `point ${u} is ${a.look[p] ? 'lit' : 'dark'} in the first and ${a.look[p] ? 'dark' : 'lit'} here` : `the line ${u && v ? `from ${u} to ${v}` : `to ${u || v}`} ${gone === undefined ? 'is of another kind' : 'finds no partner'}`; r.say = `Laid on each other, ${what}.`; return r;
  }
  /** Plain lines only: the points that are exactly 2, 3 … lines away, and how many lines those have. Lights them up and says it; false if there are as many of every kind everywhere. */
  function reached(D, q, r, it) {
    const { a, b, s } = D, da = W.far(a, s), db = W.far(b, q), here = it || 'here';
    for (let n = 2; n < a.n; n++) {
      const x = all(a.n).filter(p => da[p] === n), y = all(b.n).filter(p => db[p] === n), o = odd(x.map(p => deg(a, p)), y.map(p => deg(b, p))); if (!o) continue;
      const X = x.filter(p => deg(a, p) === o.v), Y = y.filter(p => deg(b, p) === o.v), way = (g, p, l) => uniq(l.flatMap(e => along(g, W.way(g, p, e)))), far = cap(lines(n)), what = `with ${lines(o.v)}`;
      r.a.hot = X; r.b.hot = Y; r.a.ink = way(a, s, X); r.b.ink = way(b, q, Y); r.a.lab = label(a, X); r.b.lab = label(b, Y); r.at = X.length ? 'a' + X[0] : 'b' + Y[0]; r.far = n;
      r.say = !Y.length ? `${far} from the star is a point ${what}. From ${here} not.` : !X.length ? `${far} from ${here} is a point ${what}. From the star not.` : `${far} from the star ${X.length > 1 ? 'are' : 'is'} ${many(X.length, 'point')} ${what}, from ${here} ${NUM[Y.length]}.`; return true;
    } return false;
  }
  /** A partner for every point if the star goes to q, so that as many lines as possible fit. */
  function best(D, q) {
    const { a, b, s } = D, n = a.n, A = W.map(a), B = W.map(b), go = [s]; for (const x of go) for (const y of near(a, x)) if (!go.includes(y)) go.push(y); let top = -1, keep = null; const m = Array(n).fill(-1); m[s] = q;
    const rec = (i, used, fit, lost) => { if (a.e.length - lost <= top) return; if (i === n) { top = fit; keep = m.slice(); return; } const x = go[i]; for (let y = 0; y < n; y++) if (!(used >> y & 1)) { let k = 0, miss = 0; for (let j = 0; j < i; j++) { const e = A.kind(x, go[j]); if (e !== undefined) { if (B.kind(y, m[go[j]]) === e) k++; else miss++; } } m[x] = y; rec(i + 1, used | 1 << y, fit + k, lost + miss); m[x] = -1; } }; rec(1, 1 << q, 0, 0); return keep;
  }

  /* ---------- the plate ---------- */
  const STAR = '<svg viewBox="-10 -10 20 20" aria-hidden="true"><path class="roles-networks-star" d="M0-8.600 2.500-3 8.700-2.500 4 1.600 5.400 7.700 0 4.500-5.400 7.700-4 1.600-8.700-2.500-2.500-3Z"/></svg>';
  const SIGN = ['M0-7 7.500 6H-7.500Z', 'M-6-6H6V6H-6Z', 'M0-8 7 0 0 8-7 0Z', 'M-2.500-7.500H2.500V-2.500H7.500V2.500H2.500V7.500H-2.500V2.500H-7.500V-2.500H-2.500Z'], NAME = ['triangle', 'square', 'diamond', 'cross'], sign = k => `<svg viewBox="-10 -10 20 20" aria-hidden="true"><path class="roles-networks-n${k}" d="${SIGN[k]}"/></svg>`;
  function stage(D, box) {
    const w = Math.floor(Math.min(box.w, 640)), S = W.share(w, Math.max(box.h, 150), LAT, 2, GAP, D.fig ? false : undefined), o = { turn: S.turn, whole: true, small: 19, most: 36 }, one = (d, i) => W.fit(d, S.boxes[i][2], S.boxes[i][3], o);
    return { S, w, h: S.boxes[1][1] + S.boxes[1][3], f: [one(D.da, 0), one(D.db, 1)] };
  }
  /** One of the two drawings. i: 0 the first, 1 the second. o: what the run shows: { lab, ink, hot, ok: all of it is right, bad: a point, part: lists of points, star: false, f: other places for the points, from: where they come from } */
  const pts = a => a === null || a === undefined ? [] : Array.isArray(a) ? a : [a], wrong = (D, a) => pts(a).find(p => apart(D, p));      // D.two: the star has a twin, and the answer is both points, sorted
  function side(D, w, i, f, o) {
    const g = i ? D.b : D.a, stars = i ? pts(w.a) : [D.s], star = stars.length ? stars[0] : null, live = !o, dim = o && o.dim, spoken = i ? W.order(f[1]) : null; o = o || { ink: stars.flatMap(p => own(g, p)) }; const F = o.f || f[i], ink = new Set(o.ink || []), hot = new Set(o.hot || []), part = p => o.part ? o.part.findIndex(l => l.includes(p)) : -1;
    const flat = g.e.some(e => e[2] === 2) ? ' roles-networks-flat' : '';      // where thick lines count, nothing else may make a line look thicker
    const cls = (k, a, b) => ink.has(k) ? (o.ok ? 'ok' : i && !o.even ? 'on' : 'ink') + flat : o.part && (a === star || b === star) ? 'roles-networks-off' : o.ok === 2 ? 'ok' : dim ? 'dim' : '';
    const points = all(g.n).map(p => {
      const lab = o.lab && o.lab[p] !== undefined && o.lab[p] !== null ? o.lab[p] : '', mark = w.m && w.m[i][p], me = stars.includes(p), c = me ? i ? w.old && live ? 'old' : 'mine' : 'roles-networks-me' : '', look = g.look ? g.look[p] ? ' roles-networks-lit' : ' roles-networks-dark' : '';
      const inner = me && !(lab !== '' && o.count) ? STAR : lab !== '' ? lab : mark !== undefined && !o.lab ? sign(mark) : g.look && g.look[p] ? '' : '', state = o.ok === 2 || (o.ok && (me || hot.has(p))) ? ' ok' : o.bad === p ? ' bad' : hot.has(p) ? ' roles-networks-hot' : part(p) >= 0 ? ' roles-networks-p' + Math.min(2, part(p)) : '', can = live && (i || D.notes) && !(!i && w.pen === null);
      return W.point(F, p, { id: (i ? 'b' : 'a') + p, do: i ? true : !!D.notes, label: `${i ? 'point ' + (spoken.indexOf(p) + 1) : 'point ' + letter(p)}${me ? ', the star' : ''}${mark !== undefined ? ', ' + NAME[mark] : ''}`, on: i ? me : undefined, cls: can ? '' : 'roles-networks-still', in: W.disc(inner, [c + look + state, me ? 'roles-networks-on' : ''].join(' ').trim()), from: o.from });
    }).join('');
    return `<div class="net-l">${o.from ? W.flow(g, o.from, F, cls) : W.lines(g, F, cls)}</div>${points}`;
  }
  const letter = p => 'ABCDEFGHIJ'[p], box = (S, i) => { const [x, y, w, h] = S.boxes[i]; return `left:${x}px;top:${y}px;width:${w}px;height:${h}px`; };
  function plate(it, w, b) {
    const D = it.data, G = stage(D, b), { S, f } = G; last = b; const [, , x, y] = S.boxes[0];
    return `<div class="roles-networks" style="width:${G.w}px;height:${G.h}px;--u:${f[0].u}px"><div class="net roles-networks-side" data-at="A" style="${box(S, 0)}">${side(D, w, 0, f)}</div><i class="roles-networks-to${S.row ? '' : ' down'}" style="left:${S.row ? x : 0}px;top:${S.row ? 0 : y}px;width:${S.row ? GAP : G.w}px;height:${S.row ? y : GAP}px"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h15M13 6l6 6-6 6"/></svg></i><div class="net roles-networks-side" data-at="B" style="${box(S, 1)}">${side(D, w, 1, f)}</div></div>`;
  }

  /* ---------- the run ---------- */
  /** Rings around a point: what is 0, 1, 2 … lines away, and the lines that lead there. */
  const rings = (g, p) => { const d = W.far(g, p), l = []; g.e.forEach(([a, b], k) => { const x = Math.min(d[a], d[b]); (l[x] = l[x] || []).push(k); }); return l; };
  /** q: what was tapped. Two points: the run is about the first one that is wrong. */
  function play(it, tapped, slow) {
    const D = it.data, { f } = stage(D, last), bad = wrong(D, tapped), q = bad === undefined ? pts(tapped)[0] : bad, w = { a: [q].concat(pts(tapped).filter(p => p !== q)), m: [{}, {}] }, o = [], show = (A, B, t) => { o.push({ at: 'A', show: side(D, w, 0, f, A), ok: true, t }, { at: 'B', show: side(D, w, 1, f, B), ok: true, t }); }, x = apart(D, q), A0 = { ink: own(D.a, D.s) }, B0 = { ink: own(D.b, q) };
    if (x) {
      show(A0, B0, 'a'); if (x.id !== 'count') show(Object.assign({ lab: { [D.s]: deg(D.a, D.s) }, count: true }, A0), Object.assign({ lab: { [q]: deg(D.b, q) }, count: true }, B0), 'b');      // as many lines: that isn't it
      const c = x.id === 'count' ? { count: x.kind === 'count' } : {}; show(Object.assign({}, c, x.a), Object.assign({}, c, x.b), 'c');
      o.push({ at: 'B', show: side(D, w, 1, f, Object.assign({}, c, x.b, { bad: q })), ok: true, t: 'z' }); if (x.at[0] === 'a') o.push({ at: x.at, ok: true, t: 'z' }); o.push({ at: 'b' + q, ok: false, t: 'z' }); return { x, steps: o };
    }
    const m = W.same(D.a, D.b, D.s, q), to = m.reduce((l, y, p) => { l[y] = p; return l; }, []), ra = rings(D.a, D.s), rb = rings(D.b, q), upto = (l, k) => l.slice(0, k + 1).flat(), da = W.far(D.a, D.s), db = W.far(D.b, q), reach = (d, k) => all(d.length).filter(p => d[p] > 0 && d[p] <= k + 1);
    const order = []; ra.forEach((_, k) => reach(da, k).forEach(p => { if (!order.includes(p)) order.push(p); })); const pair = p => order.indexOf(p) + 1, names = (i, k) => slow ? Object.fromEntries(reach(i ? db : da, k).map(p => [p, pair(i ? to[p] : p)])) : null;      // partners get the same number
    ra.forEach((_, k) => show({ ok: true, ink: upto(ra, k), hot: reach(da, k), lab: names(0, k) }, { ok: true, ink: upto(rb, k), hot: reach(db, k), lab: names(1, k) }, 'r' + k));
    const home = Object.assign({}, f[1], { x: to.map(p => f[0].x[p]), y: to.map(p => f[0].y[p]) }), end = { ok: 2, f: home, lab: names(1, 99) };
    o.push({ at: 'B', show: side(D, w, 1, f, Object.assign({ from: f[1] }, end)), ok: true, t: 'flow' }); if (!W.still()) for (let i = 0; i < 2; i++) o.push({ at: 'A', ok: true, t: 'wait' + i });      // it takes its time
    show({ ok: 2, lab: names(0, 99) }, end, 'end'); return { x: null, steps: o };
  }

  const none = [{}, {}];
  const P = TR.place({
    id: 'roles.networks', name: 'Same roles', version: 1,
    how: 'Both drawings show the same network: the same points, the same lines. The second one is shaken up, so the points lie somewhere else. Tap the point that the star is now. The four signs are notes: tap a sign, then one point in each drawing that you think belong together.',
    levels: ['Count the lines', 'Look at the neighbours', 'Ways and arrows', 'Triangles and gates', 'Rings and long ways', 'Two and three steps out'],
    ideas: [], script: {}, controls: () => null, pts, wrong, CUES, apart, four, triangles, toEnd, sizes, bits, own, walks, TURNS,

    start: it => Object.assign({ a: it.data.two ? [] : null }, it.data.notes ? { pen: null, m: none } : {}),
    plate,
    tools(it, w) {
      const D = it.data; if (!D.notes) return `<p class="roles-networks-note">Both have ${many(D.a.n, 'point')} and ${lines(D.a.e.length)}.</p>`;
      return `<div class="roles-networks-tray"><span class="roles-networks-note">Notes</span>${all(SIGNS).map(k => `<button class="key" data-do="n${k}" aria-pressed="${w.pen === k}" aria-label="note: ${NAME[k]}">${sign(k)}</button>`).join('')}</div>`;
    },
    toolsHeight: it => it.data.notes ? 54 : TR.ui && TR.ui.fs > 1.1 ? 54 : 44,
    tap(it, w, id) {
      const D = it.data, i = +id.slice(1); if (id === 'main') return w;
      if (id[0] === 'n') return Object.assign({}, w, { pen: w.pen === i ? null : i });
      const k = id[0] === 'b' ? 1 : 0; if (!(i >= 0 && i < D.a.n)) return w;
      if (w.pen !== null && w.pen !== undefined) { const m = w.m.map(x => Object.assign({}, x)), had = m[k][i] === w.pen; for (const p in m[k]) if (m[k][p] === w.pen) delete m[k][p]; if (!had) m[k][i] = w.pen; const both = [0, 1].every(j => Object.values(m[j]).includes(w.pen)); return Object.assign({}, w, { m }, !had && both ? { pen: null } : {}); }      // it lies in both drawings: put away by itself
      if (k && D.two) { const v = Object.assign({}, w, { a: w.old ? [i] : w.a.includes(i) ? w.a.filter(p => p !== i) : w.a.slice(-1).concat(i) }); delete v.old; return v; }
      if (!k || (i === w.a && !w.old)) return w; const v = Object.assign({}, w, { a: i }); delete v.old; return v;
    },
    main: (it, w) => ({ label: 'Check', ready: pts(w.a).length === (it.data.two ? 2 : 1), final: true, why: w.pen !== null && w.pen !== undefined ? 'The note sign is still in your hand. Tap it again to put it away.' : it.data.two ? w.a.length ? 'One more point is missing.' : 'Tap two points in the second drawing.' : 'Tap a point in the second drawing.' }),
    value: (it, w) => it.data.two ? w.a.slice().sort((x, y) => x - y) : w.a,
    fill: (it, a) => Object.assign({ a: Array.isArray(a) ? a.slice() : a }, it.data.notes ? { pen: null, m: none } : {}),
    judge: (it, a) => ({ right: it.data.two ? Array.isArray(a) && a.length === 2 && a[0] !== a[1] && wrong(it.data, a) === undefined : Number.isInteger(a) && a >= 0 && !apart(it.data, a) }),
    same: (it, a, b) => TR.same(a, b),
    keys(it, w, on) { const D = it.data, { f } = stage(D, last), k = W.keys(f[1], 'b', on); if (D.notes) ['q', 'w', 'e', 'r'].forEach((c, i) => { k[c] = 'n' + i; }); return k; },
    run(it, a, w) {
      const { x, steps } = play(it, a); if (!x) return { end: 'right', say: it.data.win, steps };
      return { end: 'breaks', say: x.say, steps, work: Object.assign({}, w || {}, { a, old: 1 }, it.data.notes ? { pen: null, m: w && w.m || none } : {}) };
    },
    tell(it, w) { const work = this.fill(it, it.answer); return { say: it.data.why, steps: play(it, it.answer, true).steps, work }; },
    refuted(it, a) { const p = wrong(it.data, a), x = p === undefined ? null : apart(it.data, p); return x ? { at: x.at } : null; },
    why: it => it.data.why,
    words(it, w) { const D = it.data, spoken = W.order(stage(D, last).f[1]), no = p => String(spoken.indexOf(+p) + 1), m = i => w.m ? Object.keys(w.m[i]).map(p => ` ${cap(NAME[w.m[i][p]])}: ${i ? no(p) : letter(p)}.`).join('') : '', lit = (g, n) => g.look ? ` Lit: ${all(g.n).filter(p => g.look[p]).map(n).join(', ')}.` : ''; return `First drawing, points A to ${letter(D.a.n - 1)}. Lines: ${W.words(D.a, letter)}.${lit(D.a, letter)} The star is ${letter(D.s)}.${m(0)} Second drawing, points 1 to ${D.b.n}. Lines: ${W.words(D.b, no)}.${lit(D.b, no)}${m(1)} ${pts(w.a).length ? 'You chose ' + W.list(pts(w.a).map(no)) + '.' : 'No point is chosen.'}`; },
    looks: it => { const l = [{ a: it.answer }]; return it.data.notes ? [{ a: it.answer, pen: 1, m: [{ 0: 0, 1: 1, 2: 2, 3: 3 }, { 0: 3, 1: 2, 2: 1, 3: 0 }] }] : l; },
    thumb(it, b) { const D = it.data, one = (g, d, s, x) => { const f = W.fit(d, 74, 66, { small: 8, most: 10 }); return `<g transform="translate(${x} 3)">${W.thumb(g, f, p => pts(s).includes(p) ? 'var(--mark)' : '')}</g>`; }; return `<svg viewBox="0 0 160 72" width="${b.w}" height="${b.h}" aria-hidden="true">${one(D.a, D.da, D.s, 2)}${one(D.b, D.db, it.answer, 84)}</svg>`; }
  });
  Object.assign(P, { LAT, NUM, lines, many, cap, STAR, stage });
})();
