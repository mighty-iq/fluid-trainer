/* Ideas for Keep it going, with beads. `say` is what there is to find. Every idea has a family of readings in P.rules: the first one is the rule, the others are what else one may think in this story;
   what anybody may think in any story (a rule of the world Strings, the same rows again, one bead that walks) stands in js/places/sequence-strings.js. */
(function () {
  'use strict';
  const TR = globalThis.TR, S = TR.worlds.strings, A = S.act, P = TR.places['sequence.strings'], R = P.rules, num = S.num, name = S.name, names = S.names, an = S.an, cap = S.cap;
  const text = m => m.map(t => t[0]).join(''), rows = (rule, first, n) => { const h = [].concat(first); while (h.length < n) { const m = rule.next(h, h.length); if (!m) return null; h.push(text(m)); } return h; }, end = h => h[h.length - 1], all = r => [...r].map((k, i) => [k, i]), other = d => d > 0 ? 'right' : 'left';
  const one = (id, w, say, next, more) => Object.assign({ id, w, say, next: h => next(end(h), h) }, more), deal = (r, l) => r.shuffle(l).join(''), many = (n, f) => Array.from({ length: n }, (_, i) => f(i)), until = (n, f) => (r, level, o) => { for (let i = 0; i < n; i++) { const x = f(r, level, o); if (x) return x; } return null; };
  const lib = (r, w) => Object.assign(P.rule(r), w ? { w } : {}), count = (r, k) => S.count(r, k), steps = l => l.slice(1).map((y, i) => [l[i], y]);

  /* ---------- one rule of the world Strings, again and again ---------- */
  R.act = p => [lib(p.r), ...(p.more || []).map(q => lib(q)), ...(p.belt ? ['o', 'x', '^', '#', '*'].flatMap(k => [one('new' + k, 2.5, `a new ${name(k)} comes in at the front`, x => [[k, -1]].concat(all(x).slice(0, -1))), one('newend' + k, 2.5, `a new ${name(k)} comes in at the end`, x => all(x).slice(1).concat([[k, -1]]))]) : [])];

  /* ---------- a cold goes down the row ---------- */
  R.sneeze = p => {
    const go = keep => (x, h) => { const i = x.indexOf(p.who), j = i + p.d, was = h.length > 1 ? h[h.length - 2][i] : null; return i < 0 || j < 0 || j >= x.length ? null : [...x].map((k, q) => q === i ? [keep && p.keep && was === p.keep ? p.keep : p.ill, -1] : q === j ? [p.who, i] : [k, q]); }, back = (x, i) => p.d > 0 ? q => q < i : q => q > i;
    const l = [one('sneeze', 2, `the ${name(p.who)} moves on and leaves ${an(p.ill)}`, go(true))]; if (p.keep) l.push(one('everywhere', 2, `the ${name(p.who)} leaves ${an(p.ill)} everywhere`, go(false)));
    l.push(one('behind', 2.5, `all behind the ${name(p.who)} become ${names(p.ill)}`, x => { const i = x.indexOf(p.who), j = i + p.d, b = back(x, j); return i < 0 || j < 0 || j >= x.length ? null : [...x].map((k, q) => q === j ? [p.who, i] : b(q) ? [p.ill, x[q] === p.ill ? q : -1] : [k, q]); }), one('ahead', 3, `the one in front of the ${name(p.who)} becomes ${an(p.ill)}`, x => { const i = x.indexOf(p.who), j = i + p.d; return i < 0 || j < 0 || j >= x.length ? null : [...x].map((k, q) => q === j ? [p.ill, -1] : [k, q]); })); return l;
  };

  /* ---------- one bead walks through the others ---------- */
  const heading = (h, k) => h.length < 2 ? 0 : Math.sign(end(h).indexOf(k) - h[h.length - 2].indexOf(k));
  R.walker = p => {
    const n = name(p.who), go = f => (x, h) => { const d = heading(h, p.who), i = x.indexOf(p.who); return d ? P.jump(x, i, f(i, d, x.length, h)) : null; }, out = (j, m) => j < 0 || j >= m;
    return [one('bounce', 2.5, `the ${n} moves on and turns at the ends`, go((i, d, m) => out(i + d, m) ? i - d : i + d)), one('round', 2.4, `the ${n} moves on and comes in again behind`, go((i, d, m) => (i + d + m) % m)), one('stop', 2.6, `the ${n} moves on and stops at the end`, go((i, d, m) => out(i + d, m) ? i : i + d)), one('start', 3, `at the end the ${n} goes back to its start`, go((i, d, m, h) => out(i + d, m) ? h[0].indexOf(p.who) : i + d), { long: true }),
      one('twoback', 3.5, `at the end the ${n} jumps two places back`, go((i, d, m) => out(i + d, m) ? i - 2 * d : i + d))].concat(p.lap ? [{ id: 'lap', w: 2.5, say: `a round has ${num(p.lap)} steps`, next: (h, i) => i < p.lap ? R.walker({ who: p.who })[0].next(h) : P.still(h[i - p.lap], h[i - 1]) }] : []);
  };

  /* ---------- a dance: two by two, and the pairs shift ---------- */
  R.braid = p => {
    const step = (a, b) => (h, i) => A.move(i % 2 === (p.odd ? 1 : 0) ? [a] : [b], end(h)), ring = x => { const l = all(x), n = x.length; if (n % 2) return null; const y = l.slice(); for (let i = 1; i < n; i += 2) { const j = (i + 1) % n; y[i] = l[j]; y[j] = l[i]; } return y; };
    return [{ id: 'braid', w: 3, say: 'two by two, and each time the pairs shift', next: step('pairs', 'pairs2') }, { id: 'braidends', w: 3.5, say: 'the pairs shift, and the two ends are one', next: (h, i) => i % 2 === (p.odd ? 1 : 0) ? A.move(['pairs'], end(h)) : ring(end(h)) }, { id: 'half', w: 3, say: 'two by two, then the two ends', next: step('pairs', 'ends') }];
  };

  /* ---------- a traffic jam ---------- */
  /** ring: behind the last place comes the first; else who is at the end of the road drives off. */
  const CARS = 'cbtw';
  R.jam = p => {
    const free = (x, i) => i + 1 < x.length ? x[i + 1] === '.' : !p.ring || x[0] === '.', drive = f => (x, h) => { const n = x.length, on = all(x).filter(t => t[0] !== '.').map(t => t[1]), go = f(x, on, h), y = all(x).map(() => ['.', -1]); if (!go) return null; for (const i of on) { const j = i + go(i); if (j < n || p.ring) y[j % n] = [x[i], i]; } return y; }, only = pick => drive((x, c) => { const k = pick(c.filter(i => free(x, i))); return i => i === k ? 1 : 0; }), kinds = p.has || '';
    return [one('jam', 3, 'each moves if the place in front is free', drive(x => i => free(x, i) ? 1 : 0)), one('all', 1.5, 'all of them move one place on', drive(() => () => 1)), one('front', 2, 'only the one in front moves', drive((x, c) => i => i === end(c) && free(x, i) ? 1 : 0)), one('back', 2.5, 'only the last one that can move moves', only(l => l[0])), one('first', 2.5, 'only the first one that can move moves', only(l => end(l))), one('more', 4, 'each time one more of them moves', drive((x, c, h) => i => c.slice().reverse().indexOf(i) < h.length && free(x, i) ? 1 : 0)),
      one('stays', 3, 'at the end of the road they stop', drive(x => i => i < x.length - 1 && x[i + 1] === '.' ? 1 : 0))].concat([...kinds].map(k => one('only' + k, 2.5, `only the ${names(k)} move, if they can`, drive(x => i => x[i] === k && free(x, i) ? 1 : 0))), p.ring ? [one('off', 3, 'at the end of the road they drive off', x => { const y = all(x).map(() => ['.', -1]); for (let i = 0; i < x.length; i++) if (x[i] !== '.') { if (i + 1 === x.length) continue; if (x[i + 1] === '.') y[i + 1] = [x[i], i]; else y[i] = [x[i], i]; } return y; })] : [one('far', 3.5, 'each drives as far as it can', drive((x, c) => { let to = x.length; const by = {}; for (const i of c.slice().reverse()) by[i] = --to - i; return i => by[i]; }))]);
  };

  /* ---------- icicles ---------- */
  const lose = f => x => S.runs(x).flatMap(q => many(f(q.n), i => [q.v, q.at + i])), HALF = [['half', 'every run is halved', n => Math.ceil(n / 2)], ['halfdown', 'half of every run stays, less if odd', n => Math.floor(n / 2)], ['notone', 'every run loses one, a single one stays', n => Math.max(1, n - 1)], ['long', 'only runs of three or more lose one', n => n > 2 ? n - 1 : n], ['two', 'every run loses two', n => Math.max(0, n - 2)]];
  R.melt = () => [lib(['melt'])].concat(HALF.map(([id, say, f]) => one(id, 3.5, say, lose(f))), one('longonly', 3.5, 'only the longest run loses one', x => { const q = S.longest(x); return q ? all(x).filter(t => t[1] !== q.at) : null; }));

  /* ---------- counting on, round the end ---------- */
  /** The one that changed last. */
  const turned = h => { if (h.length < 2) return -1; const a = end(h), b = h[h.length - 2], l = [...a].map((k, i) => k === b[i] ? -1 : i).filter(i => i >= 0); return a.length === b.length && l.length === 1 ? l[0] : -1; };
  R.count = p => {
    const f = (n, skip, stay, own) => { const w = own ? 3 : 3 + (n === p.n ? 0 : 0.5) + (stay ? 0.5 : 0); return one(own ? 'count' : `count${n}${skip ? 'out' : 'all'}${stay ? 'stay' : ''}`, w, skip ? `count ${num(n)} on, but not those that are out` : `count ${num(n)} on, everybody${stay ? ', once is enough' : ''}`, (x, h) => { let at = turned(h), c = 0; if (at < 0) return null; if (skip && !x.includes(p.a)) return null; while (c < n) { at = (at + 1) % x.length; if (!skip || x[at] === p.a) c++; } return [...x].map((k, i) => i === at ? [stay ? p.b : k === p.a ? p.b : p.a, i] : [k, i]); }); };
    const l = [f(p.n, p.skip, false, true)]; for (let n = 1; n < 7; n++) for (const skip of [false, true]) for (const stay of [false, true]) if (!(n === p.n && skip === p.skip && !stay) && !(skip && stay)) l.push(f(n, skip, stay));
    l.push(one('beside', 2, `the next one beside it changes, too`, (x, h) => { const i = turned(h), j = i + 1; return i < 0 || j >= x.length ? null : [...x].map((k, q) => q === j ? [p.b, q] : [k, q]); }), one('before', 2.5, `the one before it changes, too`, (x, h) => { const i = turned(h) - 1; return i < 0 ? null : [...x].map((k, q) => q === i ? [p.b, q] : [k, q]); }), one('front', 3, `the first ${name(p.a)} becomes ${an(p.b)}`, x => { const i = x.indexOf(p.a); return i < 0 ? null : [...x].map((k, q) => q === i ? [p.b, q] : [k, q]); }), one('behind', 3, `the last ${name(p.a)} becomes ${an(p.b)}`, x => { const i = x.lastIndexOf(p.a); return i < 0 ? null : [...x].map((k, q) => q === i ? [p.b, q] : [k, q]); }));
    for (let g = 2; g < 6; g++) l.push(one('stepback' + g, 4, `count ${num(g)} back each time, round the end`, (x, h) => { const i = turned(h); if (i < 0) return null; const j = (i - g + 2 * x.length) % x.length; return [...x].map((k, q) => q === j ? [k === p.a ? p.b : p.a, q] : [k, q]); }, { long: true })); return l;      // three on in a circle of seven is four back: nobody counts like that, but it fits
  };

  /* ---------- a counter ---------- */
  R.meter = p => {
    const K = p.ks, on = k => K[(K.indexOf(k) + 1) % K.length], L = x => x.length - 1, order = (x, back) => back ? many(x.length, i => i) : many(x.length, i => L(x) - i), f = (id, w, say, does) => one(id, w, say, x => { const y = [...x]; does(y, order(x, p.left)); return y.map((k, i) => [k, i]); }), last = p.left ? 'first' : 'last', next = p.left ? 'behind' : 'before';
    return [f('meter', 4, `one begins again: the one ${next} it goes on`, (y, o) => { for (const i of o) { y[i] = on(y[i]); if (y[i] !== K[0]) break; } }), f('only', 2, `only the ${last} one changes`, (y, o) => { y[o[0]] = on(y[o[0]]); }), f('every', 2, 'every bead goes one on', (y, o) => { for (const i of o) y[i] = on(y[i]); }), f('near', 4.2, `only the two at that end ever change`, (y, o) => { y[o[0]] = on(y[o[0]]); if (y[o[0]] === K[0]) y[o[1]] = on(y[o[1]]); }), f('stuck', 4.5, `${an(K[K.length - 1])} stays as it is`, (y, o) => { for (const i of o) { if (y[i] === K[K.length - 1] && i !== o[0]) break; y[i] = on(y[i]); if (y[i] !== K[0]) break; } }),
      f('early', 4.5, `the next one goes on with ${an(K[K.length - 1])}`, (y, o) => { y[o[0]] = on(y[o[0]]); for (let q = 1; q < o.length && y[o[q - 1]] === K[K.length - 1]; q++) y[o[q]] = on(y[o[q]]); }), f('turnabout', 3.5, 'one bead after the other goes on', (y, o) => { const i = y.findIndex(k => k !== K[K.length - 1]); y[i < 0 ? 0 : i] = on(y[i < 0 ? 0 : i]); })].concat([['other', 4.5]].map(([id, w]) => one(id, w, `the same, but from the other end`, x => { const y = [...x]; for (const i of order(x, !p.left)) { y[i] = on(y[i]); if (y[i] !== K[0]) break; } return y.map((k, i) => [k, i]); })));
  };

  /* ---------- the first bead calls the rule ---------- */
  R.leader = (p, D) => [Object.assign(lib(['leader', p.k, p.a, p.b]), { id: 'leader', w: 3 }), lib(p.a), lib(p.b)].concat(D ? P.two(D).map(q => Object.assign({}, q, { long: false, shy: true, id: 'call' + q.id })) : []);

  /* ---------- two rows woven into one ---------- */
  const lane = (x, s) => all(x).filter(t => t[1] % 2 === s), MOVE = { back: l => l.slice(-1).concat(l.slice(0, -1)), round: l => l.slice(1).concat(l.slice(0, 1)), stay: l => l, turn: l => l.slice().reverse() }, SAY = { back: 'to the right', round: 'to the left', stay: 'nowhere', turn: 'round' };
  const weave = (a, b) => x => { const o = MOVE[a](lane(x, 0)), e = MOVE[b](lane(x, 1)); return all(x).map((_, i) => i % 2 ? e[i >> 1] : o[i >> 1]); };
  R.weave = p => [one('weave', 4, `odd places ${SAY[p.a]}, even ones ${SAY[p.b]}`, weave(p.a, p.b))].concat(Object.keys(MOVE).flatMap(a => Object.keys(MOVE).filter(b => a !== p.a || b !== p.b).map(b => one(`weave_${a}_${b}`, a === b ? 3 : b === 'stay' || a === 'stay' ? 3.5 : 4.5, a === b ? a === 'stay' ? 'nothing moves at all' : `every second bead moves ${SAY[a]}` : a === 'stay' ? `only those on even places go ${SAY[b]}` : b === 'stay' ? `only those on odd places go ${SAY[a]}` : `odd places ${SAY[a]}, even ones ${SAY[b]}`, weave(a, b)))));

  /* ---------- a hungry fish ---------- */
  const fishAt = x => Math.max(x.indexOf('>'), x.indexOf('<')), FLIP = { '>': '<', '<': '>' }, bite = (x, f) => { const i = fishAt(x), d = x[i] === '>' ? 1 : -1, j = i + d; if (i < 0 || j < 0 || j >= x.length) return null; return all(x).filter(t => t[1] !== j).map(([k, q]) => q === i ? [f(x[j], x) ? FLIP[k] : k, q] : [k, q]); };
  R.eat = p => { const len = h => h[0].length - end(h).length; return [one('eat', 3, `it eats, and ${an(p.hot)} turns it round`, x => bite(x, k => k === p.hot)), one('on', 1.5, 'it eats on, always the same way', x => bite(x, () => false)), one('zig', 3, 'it turns round after every bite', x => bite(x, () => true))].concat([2, 3].map(n => one('nth' + n, 3.5, `it turns round after every ${S.nth(n)} bite`, (x, h) => bite(x, () => len(h) % n === n - 1))), S.kinds.filter(k => k !== p.hot).map(k => one('hot' + k, 3.2, `it eats, and ${an(k)} turns it round`, x => bite(x, u => u === k), { shy: true })), one('spit', 3.5, `${an(p.hot)} turns it round and stays there`, x => { const i = fishAt(x), j = i + (x[i] === '>' ? 1 : -1); return j < 0 || j >= x.length ? null : x[j] === p.hot ? all(x).map(([k, q]) => q === i ? [FLIP[k], q] : [k, q]) : bite(x, () => false); }), one('longer', 4, 'it turns to the side where there is more', x => { const m = bite(x, () => false); if (!m) return null; const y = text(m), i = fishAt(y); return m.map(([k, q], c) => c === i ? [y.length - 1 - i >= i ? '>' : '<', q] : [k, q]); })); };

  /* ---------- a fish that changes what it touches ---------- */
  const touch = f => x => { const i = fishAt(x), d = x[i] === '>' ? 1 : -1, j = i + d; if (i < 0 || j < 0 || j >= x.length) return null; const [k, how] = f(x[j]); return how === 'pass' ? all(x).map(([u, q]) => q === i ? [k, j] : q === j ? [x[i], i] : [u, q]) : all(x).map(([u, q]) => q === j ? [k, j] : q === i ? [FLIP[u], i] : [u, q]); };
  R.flip = p => { const { a, b } = p, no = k => k === a ? b : a; return [one('flip', 4, `${an(a)} lets it pass, ${an(b)} sends it back`, touch(k => [no(k), k === a ? 'pass' : 'back'])), one('through', 2.5, 'it changes the next bead and passes', touch(k => [no(k), 'pass'])), one('swim', 2, 'it passes one bead after the other', touch(k => [k, 'pass'])), one('wall', 3.5, `${an(b)} sends it back and stays as it is`, touch(k => k === a ? [b, 'pass'] : [b, 'back'])), one('paint', 3, `it leaves ${names(b)} behind`, touch(() => [b, 'pass'])), one('clean', 3, `it leaves ${names(a)} behind`, touch(() => [a, 'pass'])), one('otherway', 4.2, `${an(b)} lets it pass, ${an(a)} sends it back`, touch(k => [no(k), k === b ? 'pass' : 'back'])), one('onlyturn', 3.5, `${an(b)} sends it back, nothing else changes`, touch(k => k === a ? [a, 'pass'] : [a, 'back']))]; };

  /* ---------- everybody looks at both neighbours ---------- */
  /** t: eight signs, what a bead becomes for the one before it, itself and the one after it: 000, 001 … 111 (0 the first kind, 1 the second). edge: how the row ends: round, or a kind that is thought there. */
  const look = (p, t, edge) => x => { const v = [...x].map(k => k === p.b ? 1 : 0), n = v.length, side = (i, d) => { const j = i + d; return j >= 0 && j < n ? v[j] : edge === undefined ? v[(j + n) % n] : edge; }; return v.map((u, i) => [t[4 * side(i, -1) + 2 * u + side(i, 1)] === '1' ? p.b : p.a, i]); };
  const TABLE = { differ: '01011010', alike: '10100101', before: '00111100', after: '01100110' };
  R.around = p => {
    const own = TABLE[p.t], b = name(p.b), a = name(p.a), l = [one('around', 5, 'each looks at the two beside it', look(p, own)), one('both', 3.5, `every ${b} moves to both its neighbours`, look(p, '01011111')), one('most', 4, 'each becomes like most of the three', look(p, '00010111')), one('spread', 3.5, `every ${b} changes both its neighbours, too`, look(p, '01111111')), one('onebeside', 4.5, `${S.an(p.b)} needs ${S.an(p.b)} on one side only`, look(p, '01011010'))];
    for (let i = 0; i < 256; i++) { const t = i.toString(2).padStart(8, '0'); if (t !== own) l.push(one('t' + i, 6, 'something else about its neighbours', look(p, t), { mute: true })); for (const e of [0, 1]) l.push(one(`t${i}_${e}`, 6.5, 'something else about its neighbours, and the ends have only one', look(p, t, e), { mute: true })); } for (const e of [0, 1]) l.push(one('edge' + e, 5.2, 'the ends have only one neighbour', look(p, own, e), { mute: true })); l.push(one('ends', 5.2, 'the ends stay as they are', x => look(p, own)(x).map((q, i) => i && i < x.length - 1 ? q : [x[i], i]), { mute: true })); return l;
  };

  /* ---------- rabbits ---------- */
  const grow = by => x => [...x].flatMap((k, i) => { const w = by[k]; let own = w.indexOf(k); if (own < 0) own = w.length ? w.length - 1 : -1; return [...w].map((u, j) => [u, j === own ? i : -1]); });
  R.rabbits = p => { const words = ['', p.y, p.g, p.y + p.y, p.y + p.g, p.g + p.y, p.g + p.g, p.g + p.y + p.g, p.y + p.g + p.y], own = { [p.y]: p.g, [p.g]: p.front ? p.y + p.g : p.g + p.y }, l = [one('rabbits', 5, `${names(p.y)} grow up, every ${name(p.g)} gets ${an(p.y)}`, grow(own))]; for (const u of words) for (const v of words) if (u !== own[p.y] || v !== own[p.g]) l.push(one(`w${u}_${v}`, 5.5, 'every kind becomes something else', grow({ [p.y]: u, [p.g]: v }), { mute: true })); l.push(one('onechild', 4, `every row gets one more ${name(p.y)}, in front`, x => [[p.y, -1]].concat(all(x))), one('lastchild', 4, `every row gets one more ${name(p.y)}, behind`, x => all(x).concat([[p.y, -1]]))); return l; };

  /* ================================================================== the ideas ================================================================== */
  const next = n => n > 1 ? 'What are the next two rows?' : 'What is the next row?', later = (n, who) => `What does row ${n}${who ? ` of the second ${who}` : ''} look like?`, DAYS = ['Monday', 'Tuesday'], kinds = (r, n) => r.sample(S.kinds, n);
  const EN = ['one', 'two', 'three', 'four'], rhyme = n => cap(EN.slice(0, n).join(', '));
  P.ideas.push(
    { id: 'conveyor', lv: [1, 2], say: 'A belt that goes round: every bead moves one place on, and the last one comes in again at the front.',
      draw(r, level) {
        const d = level === 1 ? 1 : r.pick([1, -1]), n = level === 1 ? r.pick([4, 5]) : r.pick([5, 6]), k = kinds(r, level === 1 ? 3 : 4), first = deal(r, [k[1], k[2], ...(level > 1 && r.chance(0.5) ? [k[3]] : []), ...Array(8).fill(k[0])].slice(0, n)), p = { r: [d > 0 ? 'back' : 'round'], belt: true }, l = rows(lib(p.r), first, 4);
        return P.build(r, { level, runs: [l], rule: ['act', p], say: 'Bags go round on a belt. ' + next(1), trap: k.slice(1).flatMap(q => [`walk${q}${d}`]).concat('auto'), why: d > 0 ? 'Every bead moves one place to the right. The last one comes in again at the front.' : 'Every bead moves one place to the left. The first one comes in again at the end.', win: 'Round and round it goes.' });
      } },
    { id: 'sneeze', lv: [1, 3], say: 'A cold goes down the row: one bead walks on, and where it was another kind stays. From height 3 on one kind doesn’t catch it.',
      draw(r, level) {
        const d = r.pick([1, -1]), [a, ill, who, keep] = kinds(r, 4), n = level === 1 ? r.pick([5, 6]) : level === 2 ? r.pick([6, 7]) : 7, seen = level === 3 ? 4 : 3, hide = level === 1 ? 0 : 1, p0 = r.int(n - seen - hide), x = Array(n).fill(a); x[p0] = who; if (level === 3) { x[p0 + r.range(1, seen - 2)] = keep; if (r.chance(0.7)) x[p0 + seen - 1 + r.int(2)] = keep; }
        const p = { who, ill, keep: level === 3 ? keep : null, d }, first = (d > 0 ? x : x.slice().reverse()).join(''), l = rows(R.sneeze(p)[0], first, seen + hide + 1); if (!l) return null;
        return P.build(r, { level, runs: [l], hide, rule: ['sneeze', p], say: 'Somebody sneezes, and a cold goes along the row. ' + (hide ? later(l.length) : next(1)), trap: level === 3 ? ['everywhere', `walk${who}${d}`] : [`walk${who}${d}`], why: p.keep ? `The ${name(who)} moves on and leaves ${an(ill)} behind. Only ${names(keep)} stay as they were.` : `The ${name(who)} moves one place on each time. Where it was, ${an(ill)} stays.`, win: p.keep ? `Bless you! The ${names(keep)} don’t catch it.` : 'Bless you! Everybody it passes catches it.' });
      } },
    { id: 'pingpong', lv: [2, 4], say: 'One bead walks through the others and turns back at the ends. The others never change their order.',
      draw(r, level) {
        const n = level === 2 ? 4 : level === 3 ? r.pick([4, 5]) : 5, k = kinds(r, n), who = k.pop(), hide = level - 2 + r.int(2), seen = n + 1, i = r.int(n), d = r.pick([1, -1]), row = j => { const x = k.slice(); x.splice(j, 0, who); return x.join(''); }; if (i + d < 0 || i + d >= n) return null;
        const p = { who }, l = rows(R.walker(p)[0], [row(i), row(i + d)], seen + hide + 1), at = l.map(x => x.indexOf(who)), edge = j => at[j] === 0 || at[j] === n - 1; if (!many(seen - 2, j => j + 1).some(edge) || !many(hide + 1, j => seen - 1 + j).some(edge)) return null;      // it has turned round once, and it turns again before the row that is asked for
        return P.build(r, { level, runs: [l], hide, rule: ['walker', p], say: 'Somebody squeezes past the others, to and fro. ' + (hide ? later(l.length) : next(1)), trap: ['round', 'auto'], why: `The ${name(who)} changes places with its neighbour each time, and at an end it turns round. The others keep their order.`, win: 'Excuse me! And back the other way.' });
      } },
    { id: 'braid', lv: [4, 6], say: 'A dance: neighbours change places two by two, and each time the pairs shift by one.',
      draw(r, level) {
        const n = level === 4 ? 5 : level === 5 ? 6 : r.pick([6, 7]), k = kinds(r, 5), first = deal(r, k.concat(r.sample(k, 2)).slice(0, n)), p = { odd: r.chance(0.5) }, hide = level === 6 ? 1 : 0; if (/(.)\1/.test(first)) return null; const l = rows(R.braid(p)[0], first, 5 + hide);
        return P.build(r, { level, runs: [l], hide, rule: ['braid', p], say: 'A dance: partners change each time. ' + (hide ? later(6) : next(1)), trap: ['pairs', 'pairs2', 'again2', 'auto'], why: 'Neighbours change places two by two. Each time the pairs shift by one, so everybody gets a new partner.', win: 'Change partners, and dance on.' });
      } },
    { id: 'jam', lv: [4, 6], say: 'A car moves only if the place in front of it is free, all at the same moment: a jam opens from the front.',
      draw: until(40, (r, level) => {
        const ring = level === 6, n = 7, hide = level === 4 ? 0 : 1, seen = ring ? 4 : 3, has = r.sample([...CARS], level === 4 ? 2 : 3).join(''), p = { ring, has }, x = deal(r, [...has, ...many(r.int(2), () => r.pick([...has])), ...(level === 4 ? [r.pick([...has])] : []), ...'.'.repeat(n)].slice(0, n)), l = rows(R.jam(p)[0], x, seen + hide + 1), go = steps(l), out = go.map(([y]) => !y.endsWith('.')), stuck = go.map(([y]) => [...y].some((k, i) => k !== '.' && (i + 1 < n ? y[i + 1] !== '.' : ring && y[0] !== '.')));
        if (l.some(y => !/[^.]/.test(y)) || !stuck[0] || !stuck.slice(seen - 1).includes(true) || (ring ? !out.slice(0, seen - 1).some((e, i) => e && go[i][0][0] === '.') : out.slice(seen - 1).includes(true) && !out.slice(0, seen - 1).includes(true))) return null;      // somebody has to wait, also where it is asked for; and what happens at the end of the road has been seen
        const off = !ring && out.includes(true); return P.build(r, { level, runs: [l], hide, keys: [...CARS].filter(k => has.includes(k)).join('') + '.', rule: ['jam', p], say: `Everybody drives to the right${ring ? ' on a ring road' : ''}. ${hide ? later(l.length) : next(1)}`, trap: ring ? ['all', 'off', 'stays', 'auto'] : ['front', 'all', 'auto'], why: `Each moves if the place in front of it was free, all at the same moment.${ring ? ' Behind the last place comes the first.' : off ? ' At the end of the road they drive off.' : ''}`, win: 'Room in front, and off it goes.' });
      }) },
    { id: 'icicles', lv: [5, 7], say: 'Every run of alike ones loses one bead. A single one is gone, and what meets then waits for the next time.',
      draw: until(20, (r, level) => {
        const hide = level === 5 ? 0 : 1, k = kinds(r, level === 7 ? 3 : 2), rule = R.melt()[0], make = m => { let x = '', n; for (let left = m; left > 0; left -= n) { n = Math.min(left, r.pick([1, 2, 2, 3, 3, 4])); x += r.pick(k.filter(u => u !== x[x.length - 1])).repeat(n); } return x; };
        const a = make(r.range(6, 7)), b = make(r.range(hide ? 6 : 5, 7)), A3 = rows(rule, a, 3), B = rows(rule, b, 2 + hide); if (!A3 || !B || A3.concat(B).some(x => !x) || a === b || S.runs(a).length < 3 || S.runs(b).length < 3) return null; const single = x => S.runs(x).some(q => q.n === 1); if (!A3.slice(0, 2).some(single) || !B.slice(0, 1 + hide).some(single)) return null;
        return P.build(r, { level, runs: [A3, B], hide, names: ['First roof', 'Second roof'], rule: ['melt', {}], say: 'Icicles melt in the sun. ' + (hide ? later(3, 'roof') : 'What is left next?'), trap: ['odds', 'notone', 'auto'], why: 'Each time every run of alike ones loses one. A single one is gone. What meets then waits for the next time.', win: 'Drip, drip. Every run gets one shorter.' });
      }) },
    { id: 'carousel', lv: [6, 8], say: 'The walker again, asked far ahead: full rounds change nothing, but a round is longer than the row.', law: { id: 'round', holds: [1, 1, 0, 0], breaks: { 2: 'Some steps are left. It ends in another row.', 3: 'A round has eight steps here, not five.' } },
      draw(r, level) {
        const n = 5, lap = 2 * (n - 1), k = kinds(r, n), who = k.pop(), i = r.int(n), d = r.pick([1, -1]), row = j => { const x = k.slice(); x.splice(j, 0, who); return x.join(''); }; if (i + d < 0 || i + d >= n) return null; const p = { who, lap: n }, l = rows(R.walker({ who })[0], [row(i), row(i + d)], 2 * lap + 1), seen = n + 1;
        const next = r.chance(0.7) ? l[seen] : '', swap = r.chance(0.5), spot = r.int(n), all = many(level === 6 ? 13 : 25, i => i + (level === 8 ? 36 : level === 6 ? 10 : 13)).filter(N => { const t = l[(N - 1) % lap]; return (N - 1) % lap && t.indexOf(who) === spot && ![l[(N - 1) % n], l[(N - 1) % (2 * n)], l[N % lap], l[(N - 2) % lap], next, swap ? l[seen - 1 - (N - seen) % 2] : ''].includes(t); }); if (!all.length) return null;      // where it stands in the end is drawn first, no wrong count ends in the same row, and the next row, or the last two taken in turn, are seldom right
        const N = r.pick(all), rest = (N - 1) % lap, full = Math.floor((N - 1) / lap);
        return P.build(r, { level, runs: [many(N, i => l[i % lap])], hide: N - 1 - seen, habit: true, rule: ['walker', p], say: `It goes on like this. What does row ${N} look like?`, trap: 'lap', law: {}, why: `There and back takes ${num(lap)} steps. Row ${N} comes ${num(full)} rounds and ${num(rest)} ${rest > 1 ? 'steps' : 'step'} after row 1, so it looks like row ${rest + 1}.`, win: `${cap(num(full))} times there and back, and ${num(rest)} ${rest > 1 ? 'steps' : 'step'} more.` });
      } },
    { id: 'skipping', lv: [6, 8], say: 'Count on, round the end, and that one changes. Everybody is counted, whatever they are.',
      draw: until(30, (r, level) => counting(r, level, false)) },
    { id: 'meter', lv: [7, 9], say: 'A counter with beads: whenever one of them begins again, the one before it goes one on.',
      draw: until(60, (r, level) => {
        const ks = kinds(r, 3).join(''), n = level === 9 ? 4 : 3, left = level > 7 && r.chance(0.5), p = { ks, left }, rule = R.meter(p)[0], any = () => many(n, () => r.pick([...ks])).join(''), full = ks[2].repeat(n), a = rows(rule, any(), 5), hide = level === 9 ? 2 : 1, b = rows(rule, any(), 2 + hide); if (a.includes(full) || b.slice(0, -1).includes(full) || a.some(x => b.includes(x))) return null;
        const moved = l => steps(l).map(([y, z]) => [...y].filter((u, i) => u !== z[i]).length), ma = moved(a), mb = moved(b); if (!ma.some(x => x === 3) || !mb.some(x => x > 1) || (level === 9 && !mb.some(x => x > 2))) return null;
        return P.build(r, { level, runs: [a, b], hide, names: ['First counter', 'Second counter'], rule: ['meter', p], say: 'An old counter clicks on. ' + later(b.length, 'one'), trap: ['only', 'near', 'auto'], why: `The ${left ? 'first' : 'last'} one goes ${[...ks].map(name).join(', ')}, again and again. Whenever one begins again, the one ${left ? 'behind' : 'before'} it goes one on.`, win: 'Click. Like the kilometres in an old car.' });
      }) },
    { id: 'leader', lv: [7, 9], say: 'The bead in front calls one of two rules, and the rule itself brings another bead to the front.', law: { id: 'key', holds: [1, 0, 0, 0], breaks: { 1: 'There are two rules, and they stay the same.', 2: 'Nothing gets more or fewer. Beads only move.', 3: 'No lamp here. A bead calls the rule.' } },
      draw: until(200, (r, level) => {
        const pool = level === 7 ? [['round'], ['back'], ['turn']] : [['round'], ['back'], ['turn'], ['ends'], ['pairs'], ['halves'], ['two']], [a, b] = r.sample(pool, 2), [k, q, ...rest] = kinds(r, 4), n = level === 7 ? 5 : r.pick([5, 6]), any = () => deal(r, [k, k, q, r.pick(rest), r.pick([k, q]), r.pick([q, ...rest])].slice(0, n)), p = { k, a, b }, rule = R.leader(p)[0], hide = level === 9 ? 1 : 0, l1 = rows(rule, any(), 4), l2 = rows(rule, any(), 4 + hide), calls = l => l.slice(0, -1).map(x => x[0]); if (l1[0] === l2[0] || !calls(l1).concat(calls(l2)).every(x => x === k || x === q)) return null;
        const c1 = calls(l1), c2 = calls(l2), seen = c1.concat(c2.slice(0, 2)), now = c2[2]; if (c2[0] !== c2[1] || c2[1] === now || seen.filter(x => x === now).length < (level === 7 ? 2 : 1) || steps(l1.concat()).concat(steps(l2)).some(([y, z]) => y === z)) return null;      // twice the one rule, then the other bead is in front
        return P.build(r, { level, runs: [l1, l2], hide, names: DAYS, habit: true, rule: ['leader', p], say: 'The same game on two days. ' + (hide ? 'What does row 5 look like on Tuesday?' : next(1)), trap: [(now === k ? b : a).join('_')], law: {}, why: `With ${an(k)} in front, ${A.tell(a)}. With ${an(q)} in front, ${A.tell(b)}.`, win: 'The first bead gives the orders.' });
      }) },
    { id: 'escalators', lv: [7, 9], say: 'Two rows are woven into one: the beads on odd places move one way, those on even places the other.', law: { id: 'two', holds: [1, 0, 0, 0], breaks: { 1: 'Two rows are woven here, and each has its own way.', 2: 'Nothing grows here. Beads only move.', 3: 'It is about beads.' } },
      draw: until(60, (r, level) => {
        const [a, b] = r.pick(level === 7 ? [['back', 'stay'], ['round', 'stay']] : [['back', 'round'], ['round', 'back']]), seen = level === 7 ? 3 : 4, hide = level === 9 ? 1 : 0, k = kinds(r, level === 9 ? 3 : 4), odd = level === 9 ? k : k.slice(0, 2), even = level === 9 ? k : k.slice(2), n = 7, first = many(n, i => r.pick(i % 2 ? even : odd)).join(''), p = { a, b }, l = rows(R.weave(p)[0], first, seen + 1 + hide); if (new Set(l).size < l.length || [0, 1].some(s => new Set([...first].filter((_, i) => i % 2 === s)).size < 2)) return null;
        const way = x => x === 'back' ? 'to the right' : x === 'round' ? 'to the left' : 'nowhere';
        return P.build(r, { level, runs: [l], hide, rule: ['weave', p], say: 'Everybody is on the way. ' + (hide ? later(l.length) : next(1)), trap: 'auto', law: {}, why: b === 'stay' ? `Every second bead stands still. Those on odd places move ${way(a)}, over the others, and round the end.` : `Every second bead belongs together. Those on odd places move ${way(a)}, round the end, the others ${way(b)}.`, win: b === 'stay' ? 'One line moves, the other stands still.' : 'Two escalators: one goes up, one goes down.' });
      }) },
    { id: 'glutton', lv: [8, 10], say: 'It eats the bead in front of it. One kind is hot and turns it round.',
      draw: until(200, (r, level) => {
        const k = kinds(r, level === 8 ? 2 : 3), hot = k[0], mild = k.slice(1), p = { hot }, rule = R.eat(p)[0], row = (n, hots) => { const x = r.shuffle([...many(hots, () => hot), ...many(n - hots, () => r.pick(mild))]); x.splice(r.int(n + 1), 0, level > 8 ? r.pick(['>', '<']) : '>'); return x.join(''); }, a = rows(rule, row(6, level === 8 ? 1 : r.range(1, 2)), 5), hide = level === 10 ? 2 : 1, b = rows(rule, row(level === 8 ? 4 : r.range(4, 6), level === 10 ? 2 : 1), 2 + hide); if (!a || !b) return null;
        const face = x => /[<>]/.exec(x)[0], turns = l => steps(l).map(([y, z]) => face(y) !== face(z)), ta = turns(a), tb = turns(b); if (!ta.includes(true) || ta[0] || ta[3] || ta.slice(ta.indexOf(true) + 1).every(Boolean) || !tb.includes(true)) return null; if (level === 10 && tb.filter(Boolean).length < 2 && r.chance(0.6)) return null;
        return P.build(r, { level, runs: [a, b], hide, names: ['First fish', 'Second fish'], rule: ['eat', p], say: 'A hungry fish eats its way along. ' + later(b.length, 'one'), trap: ['on', 'auto'], why: `Each time it eats the bead in front of it. ${cap(an(hot))} is hot and turns it round.`, win: `Hot! After ${an(hot)} it goes the other way.` });
      }) },
    { id: 'shuffle', lv: [8, 10], say: 'The row is cut in the middle and the halves are dealt in turn; or every second one goes to the end.',
      draw(r, level) {
        const back = r.chance(0.5), n = level === 8 ? 6 : r.pick([6, 7]), k = kinds(r, 5), first = deal(r, k.concat(r.sample(k, 2)).slice(0, n)), p = { r: [back ? 'oddfirst' : 'riffle'] }, l = rows(lib(p.r), first, 4); if (new Set(l).size < 4 || !sure(l.slice(0, 3))) return null;
        return P.build(r, { level, runs: [l], habit: true, rule: ['act', p], say: 'A magician shuffles, always in the same way. ' + next(1), trap: 'auto', needs: false, why: back ? 'Every second bead is taken out, and those go to the end, in the same order.' : 'The row is cut in the middle. Then the halves are dealt in turn: one from the left, one from the right.', win: back ? 'Every second one goes to the end.' : 'One from the left, one from the right.' });
      } },
    { id: 'countingout', lv: [9, 11], say: 'Count on, round the end, but whoever is out isn’t counted any more.',
      draw: until(60, (r, level) => counting(r, level, true)) },
    { id: 'neighbours', lv: [10, 12], say: 'Each bead becomes what its two neighbours make of it, all at the same moment, and the row is a circle.', set: (r, level) => ({ t: r.pick(level === 10 ? ['differ', 'alike'] : ['differ', 'alike', 'before', 'after']) }),
      draw: until(80, (r, level, o) => {
        const [a, b] = kinds(r, 2), p = { a, b, t: o.t }, rule = R.around(p)[0], any = n => many(n, () => r.chance(0.4) ? b : a).join(''), l1 = rows(rule, any(r.pick([5, 6])), 5), ask = level === 12 ? 2 : 1, l2 = rows(rule, any(level === 10 ? r.pick([5, 6]) : r.pick([6, 7])), 1 + ask); if (new Set(l1).size < 4 || new Set(l2).size < 1 + ask || l1.concat(l2).some(x => !x.includes(a) || !x.includes(b)) || l1[0].length === l2[0].length) return null;
        const A_ = an(a), B = an(b), side = { before: 'the one before it', after: 'the one after it' }[p.t], why = side ? `A bead becomes ${B} if it is different from ${side}, else ${A_}. The row is a circle.` : `A bead becomes ${B} if its two neighbours are ${p.t === 'differ' ? 'different' : 'alike'}, else ${A_}. The row is a circle, so both ends are neighbours.`;
        return P.build(r, { level, runs: [l1, l2], ask, names: DAYS, rule: ['around', p], say: 'All beads change at the same moment. ' + next(ask), trap: ['both', 'spread', 'auto'], why, win: side ? 'Each looks to one side, all at once.' : 'Each looks to both sides, all at once.' });
      }) },
    { id: 'rabbits', lv: [10, 12], say: 'Every bead is replaced at the same moment: a young one grows up, a grown-up one stays and gets a young one beside it.',
      draw: until(20, (r, level) => {
        const [y, g] = kinds(r, 2), p = { y, g, front: r.chance(0.5) }, rule = R.rabbits(p)[0], l1 = rows(rule, y, 5), l2 = rows(rule, deal(r, r.pick(level === 10 ? [[g, g], [y, y, g], [y, g, y]] : level === 11 ? [[g, g, g], [y, g, g], [g, y, g], [g, g, y]] : [[g, g], [y, y, g], [y, g], [y, y, y]])), level === 12 ? 3 : 2); if (l2.some(x => l1.includes(x)) || l2.some(x => x.length > 7)) return null;
        return P.build(r, { level, runs: [l1, l2], ask: level === 12 ? 2 : 1, names: ['First meadow', 'Second meadow'], rule: ['rabbits', p], say: 'Rabbits. Every row is one month later. ' + next(level === 12 ? 2 : 1), trap: p.front ? ['addfront_' + y, 'onechild', 'auto'] : ['addend_' + y, 'lastchild', 'auto'], why: `Every month ${an(y)} grows up into ${an(g)}, and ${an(g)} stays and gets ${an(y)} ${p.front ? 'in front of it' : 'behind it'}.`, win: 'That is how rabbits do it.' });
      }) },
    { id: 'flipper', lv: [11, 12], say: 'It changes the bead in front of it: one kind lets it pass, the other sends it back. So it makes its own way.',
      draw: until(300, (r, level) => {
        const [a, b] = kinds(r, 2), p = { a, b }, rule = R.flip(p)[0], any = n => { const x = many(n - 1, () => r.pick([a, a, b])); x.splice(r.range(1, n - 2), 0, r.pick(['>', '<'])); return x.join(''); }, l1 = rows(rule, any(r.pick([6, 7])), 6), hide = level === 11 ? 1 : 2, l2 = rows(rule, any(level === 11 ? r.pick([5, 6]) : r.pick([6, 7])), 2 + hide); if (!l1 || !l2) return null;
        const face = x => /[<>]/.exec(x)[0], turn = l => steps(l).map(([y, z]) => face(y) !== face(z)), t1 = turn(l1), t2 = turn(l2); if (t1.filter(Boolean).length < 2 || t1.filter(x => !x).length < 2 || !t2.includes(true) || (level === 12 && t2.every(Boolean) && r.chance(0.7))) return null;
        return P.build(r, { level, runs: [l1, l2], hide, names: ['First fish', 'Second fish'], rule: ['flip', p], say: 'A fish changes all it touches. ' + later(l2.length, 'one'), trap: ['through', 'wall', 'auto'], why: `In front of it ${an(a)} becomes ${an(b)}, and it swims past. ${cap(an(b))} becomes ${an(a)} and sends it back.`, win: 'It builds its own walls, and takes them down.' });
      }) }
  );

  /** The same move of places each time: is it settled for every place by what one sees, however one follows beads that are alike? */
  const sure = l => { const n = l[0].length, z = end(l); return many(n, j => many(n, i => i).filter(i => steps(l).every(([x, y]) => x[i] === y[j]))).every(s => new Set(s.map(i => z[i])).size === 1); };
  /** Counting on round the end. skip: those that are out aren't counted. The two look alike for a while: the first run shows which one it is. */
  function counting(r, level, skip) {
    const [a, b] = kinds(r, 2), n = r.range(2, 4), big = r.pick([6, 7]), small = r.pick([5, 6].filter(x => x !== big)), hide = level === 6 ? 0 : level === 11 ? 2 : 1, p = { n, skip, a, b }, go = (row, m) => { const l = [row]; let at = -1; for (let i = 1; i < m; i++) { let c = 0; if (skip && !end(l).includes(a)) return null; while (c < n) { at = (at + 1) % row.length; if (!skip || end(l)[at] === a) c++; } l.push([...end(l)].map((k, q) => q === at ? k === a ? b : a : k).join('')); } return l; }, start = m => level === 8 || level === 11 ? many(m, () => r.chance(0.25) ? b : a).join('') : a.repeat(m);
    const l1 = go(start(big), 5), l2 = go(start(small), 3 + hide); if (!l1 || !l2 || l2.slice(2).some(x => !x.includes(a)) && r.chance(0.7)) return null; const T = num(n);
    return P.build(r, { level, runs: [l1, l2], hide, names: ['First circle', 'Second circle'], rule: ['count', p], say: (skip ? 'A counting-out rhyme goes round. ' : 'A rhyme goes round the circle. ') + (hide ? later(l2.length, 'one') : next(1)), trap: skip ? [`count${n}all`, `count${n}allstay`, 'beside', 'auto'] : ['beside', `count${n}out`, 'auto'],
      why: skip ? `Count ${T} on from the last one, round the end. Whoever is out is not counted any more, and number ${T} is out next.` : `Count ${T} on from the last one that changed, round the end. Everybody is counted, and number ${T} changes.`, win: skip ? `${rhyme(n)}, and you are out!` : `${rhyme(n)}, and that is you!` });
  }

  /* What kind it is is drawn first (`set`) and stays while puzzles are tried: drawn again with every try, the kinds that work more often would come more often. */
  for (const i of P.ideas) if (i.set) { const one = i.draw; i.draw = (r, level) => { const o = i.set(r, level); for (let k = 0; k < 40; k++) { const x = one((q => q)(r), level, o); if (x) return x; } return null; }; }

  /* ---------- fixed puzzles ---------- */
  R.tale = p => [{ id: 'tale', w: 1, say: `one more ${name(p.k)} in every row`, next: h => { const x = end(h), i = [...x].findIndex(k => k !== p.k); return i < 0 ? null : [...x].map((k, j) => j === i ? [p.k, j] : [k, j]); } }];
  const tale = o => () => ({ ask: o.ask, level: o.level || 1, answer: [o.answer], data: Object.assign({ v: o.v.concat(null), ask: [o.v.length], full: [3], cols: 3, keys: o.keys, rule: ['tale', { k: 'x' }], why: o.why, win: o.win }, o.more), guide: o.guide });
  P.controls = tale({ ask: 'Every row has one more cross. What is the next row?', v: ['ooo', 'xoo', 'xxo'], answer: 'xxx', keys: 'ox', why: 'Every row has one more cross than the last.', win: 'One more cross, and the row is full.',
    guide: [{ say: 'Every row has one more cross. Build the next one: tap the cross.', at: 'cross' }, { say: 'The second place, too.', at: 'cross' }, { say: 'And the third.', at: 'cross' }, { say: 'The row is full. Check it.', at: 'main' }] });
  const far = tale({ ask: 'Every row has one more cross. What does row 4 look like?', level: 2, v: ['ooo', 'xoo'], answer: 'xxx', keys: 'ox', why: 'Every row has one more cross. Row 4 has three.', win: 'Row 3 was left out. This is row 4.', more: { far: 4 },
    guide: [{ say: 'Look at the numbers: row 3 is left out. Row 4 has three crosses.', at: 'cross' }, { say: 'The second one.', at: 'cross' }, { say: 'And the third.', at: 'cross' }, { say: 'That is row 4. Check it.', at: 'main' }] });
  const both = tale({ ask: 'The same rule above and below. What is the next row?', level: 5, v: ['ooo', 'xoo', 'xxo', '###'], answer: 'x##', keys: 'ox#', why: 'Every row gets one more cross, from the left. Below as well.', win: 'The same rule, another row.', more: { cut: 3, names: DAYS },
    guide: [{ say: 'Above, a cross comes in from the left. Below it is the same: tap the cross.', at: 'cross' }, { say: 'The others stay: a square.', at: 'square' }, { say: 'And one more.', at: 'square' }, { say: 'The same rule, another row. Check it.', at: 'main' }] });
  far.once = 'far'; far.when = it => !!it.data.far; both.once = 'both'; for (const i of ['sneeze', 'pingpong', 'braid', 'jam', 'carousel', 'escalators']) P.script['first_' + i] = far; for (const i of ['icicles', 'skipping', 'meter', 'leader', 'glutton', 'countingout', 'neighbours', 'rabbits', 'flipper']) P.script['first_' + i] = both;

  /* ---------- Show me ---------- */
  /** The quick answer: the reading behind it, and the row in which it is wrong. */
  const quick = it => { const D = it.data, q = it.trap && P.reason(it, it.trap.answer).q; return q && q.stop && { at: 'r' + q.stop.c, say: cap(q.r.say), row: `row ${q.stop.c - (D.cut && q.stop.c >= D.cut ? D.cut : 0) + 1}${D.cut && q.stop.c >= D.cut ? ' below' : ''}` }; };
  TR.helps['sequence.strings'] = {
    ask: 'fits', kind: 'Say what happens from row to row. Is it so every time?',
    where(it) {
      const q = quick(it), v = it.data.v[0]; if (q) return { at: q.at, say: `“${q.say}”? Look at ${q.row}.` }; const k = [...v].find(k => count(v, k) === 1);
      return { at: 'r0', say: k ? `Follow the ${name(k)}: place ${v.indexOf(k) + 1} here. Where is it one row later?` : `Begin here: ${S.say(v.slice(0, 2))}. Where are these two one row later?` };
    },
    decided(it) { const q = quick(it); return q && { at: q.at, say: `“${q.say}” breaks in this row.` }; }
  };
})();
