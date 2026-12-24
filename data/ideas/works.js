/* The ideas of Does it work?. Every idea is one thing to understand; draw() makes a crowd from it. build() keeps the crowd only if the board has one answer, if that is the one the idea wants,
   if every two rows that somebody could sensibly compare are either exactly level or clearly apart (15 in a hundred or more), and if nobody can put the verdict down to chance (sure() in js/places/works.js). */
(function () {
  'use strict';
  const TR = globalThis.TR, P = TR.places.works, W = P.W, { STORY, DIM, THING, THREE, rowsOf, count, says, solve, crew, has, part, told, makeup, about, named, word, read, viewOf, unfair, chance, sure } = W;
  const seq = n => Array.from({ length: n }, (_, i) => i), sum = l => l.reduce((a, b) => a + b, 0), cap = s => s[0].toUpperCase() + s.slice(1), low = s => s[0].toLowerCase() + s.slice(1), LEAST = 0.15 - 1e-9;
  const NAMES = ['Ada', 'Bo', 'Mia', 'Ben', 'Ida', 'Tom', 'Eva', 'Leo', 'Nina', 'Max', 'Zoe', 'Sam'], PLURAL = new Set(['shoes', 'socks', 'wings', 'shirts', 'talk']);
  const tries = (n, f) => { for (let i = 0; i < n; i++) { const x = f(i); if (x) return x; } return null; };
  /** Picks a word by weights: { helps: 4, harms: 4, same: 2 }. */
  const lot = (r, w) => { let x = r() * sum(Object.values(w)); for (const [k, v] of Object.entries(w)) if ((x -= v) < 0) return k; return Object.keys(w)[0]; };
  const they = x => PLURAL.has(x) ? 'they' : 'it', flip = s => s === 'helps' ? 'harms' : s === 'harms' ? 'helps' : s;
  const tale = (r, f) => { const l = Object.keys(STORY).filter(s => f(STORY[s], s)); return r.pick(l); };
  const ONE = ['boots', 'socks', 'race', 'snow', 'sand', 'planes', 'kites', 'bread', 'sheep', 'dogs', 'cats', 'phones', 'eggs', 'school', 'teams', 'night', 'pain', 'bites', 'corn', 'hiccups'], PAIR = Object.keys(STORY).filter(s => STORY[s].x.length > 1);

  /* ---------- putting a crowd together ---------- */
  const board = (r, s, o) => { const x = r.pick(STORY[s].x); return Object.assign({ s, x, arms: [[x], []], dims: [], cells: [], cnt: [0], up: 1, views: ['all'], v0: 'all', order: {}, who: null, alt: null, veil: null, ends: null, why: '', say: '' }, o); };
  const byRows = (r, arms, kinds, c) => r.chance(0.5) ? kinds.flatMap(k => arms.map(a => `a${a}${c}${k}`)) : arms.flatMap(a => kinds.map(k => `a${a}${c}${k}`));
  /** Do all sensible pairs have a clear answer? */
  function clear(d) {
    for (const t of d.alt ? [0, 1] : [null]) for (const v of ['all', 'by', 'by2']) {
      if (!d.order[v] || t !== null && v !== 'all') continue; const l = rowsOf(d, v, t);
      for (const A of l) for (const B of l) { if (A >= B) continue; const a = read(A), b = read(B); if (a.k !== b.k || a.m !== b.m || has(d, a.a, d.x) === has(d, b.a, d.x)) continue; const p = count(d, A, t), q = count(d, B, t); if (!p.n || !q.n || p.gone || q.gone) continue; const z = Math.abs(p.on / p.n - q.on / q.n); if (z > 1e-9 && z < LEAST) return false; }
    }
    return true;
  }
  /** Of the pairs that are right, the one that says it most clearly. */
  const clearest = (d, l, say) => say === 'same' || l.length < 2 ? l[0] : l.map(p => { const [a, b] = p.map(id => count(d, id)); return [viewOf(p[0]) === 'end' || a.gone || b.gone ? 1 : chance([[a.on, a.n, b.on, b.n]]), p]; }).sort((x, y) => x[0] - y[0])[0][1];
  const clear2 = (a, n, b, m) => chance([[a, n, b, m]]) <= 0.05;      // two rows alone, without waiting for build()
  /** o: { pooled: only the like rows together have to be clear of chance, want: the verdict it has to have, trap: { p, say } | null, move, law: { without, turned }, ask, why(d), d } */
  function build(r, level, d, o) {
    const arms = seq(d.arms.length), kinds = c => [...new Set(d.cells.map(x => x[c]))].sort();
    if (!d.order.all) d.order.all = r.shuffle(arms).map(a => 'a' + a);
    if (d.dims[0] && !d.order.by) d.order.by = byRows(r, r.shuffle(arms), r.shuffle(kinds(1)), 'k').filter(id => crew(d, id).length);
    if (d.dims[1] && !d.order.by2) d.order.by2 = byRows(r, r.shuffle(arms), r.shuffle(kinds(2)), 'm').filter(id => crew(d, id).length);
    const S = solve(d); if (!S.say || o.want && S.say !== o.want || !clear(d)) return null;
    const it = { data: d }, fair = S.fair.filter(p => d.views.includes(viewOf(p[0]))), answer = { p: fair.length ? clearest(d, o.best && fair.filter(p => viewOf(p[0]) === o.best).length ? fair.filter(p => viewOf(p[0]) === o.best) : fair, S.say).slice().sort() : null, say: S.say }, fix = a => a ? { p: a.p ? a.p.slice().sort() : null, say: a.say } : null, trap = fix(o.trap), without = o.law ? fix(o.law.without) : null;
    if (!d.alt && !sure(d, S, answer.p, !o.pooled)) return null;
    if (S.say !== '?' && d.views.includes('end') && d.cells[0][3].some((_, k) => !d.cells.some(c => c[3][k]))) return null;      // everybody ended the same way: an empty row under By ending (where only the winners were asked it belongs there)
    if (trap && P.judge(it, trap).right || without && P.judge(it, without).right) return null;
    d.why = o.why(d, answer); if (!d.why) return null; const ask = o.ask || question(d);
    return { ask, data: d, answer, retry: !P.W.given(d), trap: trap ? { move: o.move || 'fits', answer: trap } : null, law: without ? { without, turned: !!o.law.turned } : null, d: TR.clamp(o.d === undefined ? 0.5 : o.d, 0.05, 0.95) };
  }
  const question = d => d.who ? `Would ${THING[d.x]} help ${named(d)}?` : `Did ${THING[d.x]} help?`;
  /** What somebody says who only looks at how many full ones there are. */
  const byCount = (d, p, t) => { const [a, b] = p.map(id => count(d, id, t).on), w = has(d, read(p[0]).a, d.x) ? a - b : b - a; return w === 0 ? 'same' : (w > 0) === (d.up > 0) ? 'helps' : 'harms'; };
  const ALL = ['a0', 'a1'], it = d => THING[d.x], does = s => s === 'same' ? 'it makes no difference' : 'it ' + s;
  const person = (r, k) => ({ n: r.pick(NAMES), k });
  /** The kinds of a story: which cut, and which of its two kinds ends well more often. */
  const dimOf = (r, s, ok) => { const l = STORY[s].dims.filter(x => !ok || ok(x[0])); return l.length ? r.pick(l) : null; };
  const DIMS = Object.keys(STORY).filter(s => STORY[s].dims.length && !['chains', 'phones', 'eggs', 'corn'].includes(s)).concat(['phones', 'eggs']);
  /** Cuts a crowd once more in a way that changes nothing: every kind sits in every row equally often and ends the same way. */
  function idle(r, d, id) { if (d.cells.some(c => c[3].some(n => n % 2))) return false; d.dims.push({ id }); const c = d.dims.length; d.cells = d.cells.flatMap(x => [0, 1].map(z => { const y = x.slice(0, 3).concat([x[3].map(n => n / 2)]); y[c] = z; return y; })); d.views.splice(d.views.indexOf('all') + 1 + (c - 1), 0, c === 1 ? 'by' : 'by2'); return true; }
  const tens = seq(11).map(i => i / 10);

  const I = P.ideas, add = (id, lv, say, draw, o) => I.push(Object.assign({ id, lv, say, draw }, o));

  /* ---------- rows on their own ---------- */
  add('plain', [1, 2], 'Two rows of the same length: more full ones with it, and it helps.', (r, l) => {
    const want = lot(r, { helps: 4, harms: 4, same: 2 }), n = l < 2 ? r.pick([10, 20]) : r.pick([20, 30]), d = board(r, r.pick(ONE));
    return tries(60, () => {
      const a = r.range(1, n - 1), b = want === 'same' ? a : r.range(1, n - 1); if (want !== 'same' && (Math.abs(a - b) / n < (l < 2 ? 0.35 : 0.2) || !clear2(a, n, b, n))) return null;
      return build(r, l, Object.assign(d, { cells: [[0, 0, 0, [a, n - a]], [1, 0, 0, [b, n - b]]] }), { want, d: 0.6 - Math.abs(a - b) / n * 0.5, why: d => want === 'same' ? `Both rows are equally long, and ${a} ${word(d, 0)} in both.` : `Both rows are equally long. ${a} ${word(d, 0)} with it and ${b} without it.` });
    });
  });
  add('broken', [1, 3], 'Here the full ones are the bad ones. Fewer of them, and it helps.', (r, l) => {
    const want = lot(r, { helps: 4, harms: 4, same: 1 }), n = l < 2 ? r.pick([10, 12]) : l < 3 ? r.pick([15, 20]) : r.pick([24, 30]), d = board(r, r.pick(['phones', 'eggs', 'kites', 'planes', 'snow', 'sand', 'sheep', 'dogs', 'bread']), { up: -1 });
    return tries(60, () => {
      const a = r.range(1, n - 1), b = want === 'same' ? a : r.range(1, n - 1); if (want !== 'same' && (Math.abs(a - b) / n < (l < 3 ? 0.35 : 0.2) || !clear2(a, n, b, n))) return null;
      return build(r, l, Object.assign(d, { cells: [[0, 0, 0, [a, n - a]], [1, 0, 0, [b, n - b]]] }), { want, trap: want === 'same' ? null : { p: ALL, say: flip(want) }, d: 0.65, why: d => want === 'same' ? `Both rows are equally long, and ${a} ${word(d, 0)} in both.` : `The full ones are those that ${word(d, 0)}: ${a} with it, ${b} without it.` });
    });
  });
  add('none', [1, 2], 'One row alone says nothing, however good it looks: how is it without?', (r, l) => {
    const s = r.pick(ONE), kind = r.pick(['?', '?', '?', 'same', 'other']), good = r.chance(0.7), n = r.pick(l < 2 ? [10, 12, 15, 16, 18, 20] : [20, 24, 25, 28, 30, 32, 35, 36, 40]), m = r.pick([10, 12, 15, 16, 20]), few = Math.round(m * r.pick([0.1, 0.2, 0.3])), row = (k, full) => good ? [full, k - full] : [k - full, full], d = board(r, s), quick = good ? 'helps' : 'harms';
    const claim = `“${good ? 'All' : 'None of the'} ${n} ${word(d, 0)} with ${it(d)}!” Did ${they(d.x)} help?`;
    if (kind === '?') { Object.assign(d, { veil: 'row', cells: [[0, 0, 0, row(n, n)]], order: { all: ['a0'], alt: r.shuffle(ALL) }, say: 'Nobody looked at any without it. It could be either.', alt: r.shuffle([[[0, 0, 0, row(n, n)], [1, 0, 0, row(m, m)]], [[0, 0, 0, row(n, n)], [1, 0, 0, row(m, few)]]]) }); return build(r, l, d, { want: '?', ask: claim, trap: { p: null, say: quick }, move: 'else', d: 0.45, why: d => `Nobody looked at any without ${it(d)}. ${good ? 'They could have done just as well' : 'They could have done just as badly'}.` }); }
    d.cells = [[0, 0, 0, row(n, n)], [1, 0, 0, row(m, kind === 'same' ? m : Math.round(m * r.pick([0.1, 0.2, 0.3, 0.4])))]];
    return build(r, l, d, { want: kind === 'same' ? 'same' : quick, ask: claim, trap: kind === 'same' ? { p: ALL, say: quick } : null, move: 'else', d: 0.3, why: d => kind === 'same' ? `${good ? 'All' : 'None'} ${word(d, 0)} with it. But ${good ? 'all' : 'none'} ${word(d, 0)} without it, ${good ? 'too' : 'either'}.` : `With it ${good ? 'all' : 'none'} ${word(d, 0)}, without it ${part(count(d, 'a1'))}.` });
  });
  add('winners', [3, 4], 'Only the ones that made it were asked. The others may have had it just as often.', (r, l) => {
    const s = r.pick(ONE), open = r.chance(0.5), rare = r.chance(0.25), d = board(r, s, { views: ['end'], v0: 'end' }), quick = rare ? 'harms' : 'helps', way = lot(r, { same: 5, turn: 2, plain: 2 });
    /* first as many who made it as who didn't, then other numbers and closer shares */
    /* n made it, q of them without it (or with it, where few had it); m did not, c of them like the many */
    const x = tries(400, () => { const n = r.pick([20, 25, 30, 40]), m = l < 4 ? n : r.pick([20, 25, 30, 35, 40].filter(z => z !== n)), b = r.range(Math.ceil(n * 0.15), Math.floor(n * (l < 4 ? 0.3 : 0.4))), a = n - b, same = m * a / n, c = open || way === 'same' ? same : way === 'turn' ? r.range(Math.ceil(same) + 1, m) : r.range(1, Math.floor(same)); if (c % 1 || c < 1 || same % 1 && open) return null; const e = m - c; return a + c >= 10 && b + e >= 10 && (open || way === 'same' || clear2(a, a + c, b, b + e)) ? { n, m, a, b, c, e } : null; }); if (!x) return null;
    const { n, m, a, b, c, e } = x, [p, q] = rare ? [b, a] : [a, b], [u, v] = rare ? [e, c] : [c, e], cells = (y, z) => [[0, 0, 0, [p, y]], [1, 0, 0, [q, z]]], ask = `Of the ${n} that ${word(d, 0)}, ${p} had ${it(d)}. Did ${they(d.x)} help?`;
    if (open) return build(r, l, Object.assign(d, { veil: 'ends', ends: [0], cells: cells(0, 0), order: { all: r.shuffle(ALL) }, alt: r.shuffle([cells(u, v), cells(v, u)]), say: 'Nobody asked the others. It could be either.' }), { want: '?', ask, trap: { p: null, say: quick }, move: 'else', d: 0.5, why: d => `Only the ones that ${word(d, 0)} were asked. ${rare ? 'Perhaps hardly anybody had it' : 'Perhaps nearly everybody had it'}, the others, too.` });
    return build(r, l, Object.assign(d, { cells: cells(u, v) }), { want: way === 'same' ? 'same' : way === 'plain' ? quick : flip(quick), ask, trap: way === 'plain' ? null : { p: ['e0', 'e1'], say: quick }, move: 'else', d: way === 'same' ? 0.5 : 0.65, why: d => [`Of the ones that ${word(d, 1)}, ${u} of ${m} had it${rare || way === 'plain' ? '' : ', too'}. ${told(d, 'a0', 'a1')}`, told(d, 'a0', 'a1')].find(q => q.split(' ').length <= 25) });
  });

  /* ---------- how long is the row? ---------- */
  const shares = (r, sizes, f, k) => tries(k || 80, () => { const n = r.pick(sizes[0]), m = r.pick(sizes[1]), a = n * r.int(11) / 10, b = m * r.int(11) / 10; return f(a, n, b, m) ? [a, n, b, m] : null; });
  /** The long row is arm 0 or arm 1. */
  function long(r, l, up, stories) {
    const turned = r.chance(1 / 3), want = turned ? 'more' : r.chance(up > 0 ? 0.4 : 0.3) ? 'same' : 'less', small = l < (up > 0 ? 3 : 4), gap = small ? 0.3 : 0.2, x = shares(r, small ? [[20, 30], [10]] : [[40, 50], [10, 20]], (a, n, b, m) => a > b && b > 0 && a < n && b < m && (want === 'same' || clear2(a, n, b, m)) && (want === 'same' ? a * m === b * n : want === 'less' ? b / m - a / n >= gap - 1e-9 : a / n - b / m >= gap - 1e-9)); if (!x) return null;
    const [a, n, b, m] = x, big = r.int(2), d = board(r, r.pick(stories), { up }), rows = [[big, 0, 0, [a, n - a]], [1 - big, 0, 0, [b, m - b]]]; d.cells = rows.sort((p, q) => p[0] - q[0]);
    const quick = byCount(d, ALL), S = says(d, 'a0', 'a1'), w = word(d, 0), c = count(d, 'a0'), e = count(d, 'a1');
    return build(r, l, d, { want: S, trap: turned ? null : { p: ALL, say: quick }, law: { turned, without: { p: ALL, say: turned ? flip(quick) : quick } }, d: want === 'same' ? 0.6 : 0.4, why: () => turned ? `The longer row has the bigger share as well: ${low(told(d, 'a0', 'a1'))}` : `${c.on} in a row of ${c.n} are ${part(c)}. ${e.on} in a row of ${e.n} are ${part(e)}.` });
  }
  add('many', [2, 3], 'More of them, but in a longer row: that can be the smaller part.', (r, l) => long(r, l, 1, ONE), { law: { id: 'many' } });      // what the sentences about a line are worth here: data/lawlines.js
  add('ill', [3, 4], 'Here the full ones are the bad ones. More of them in a much longer row is still the better row.', (r, l) => long(r, l, -1, ['phones', 'eggs', 'kites', 'planes', 'sheep', 'dogs', 'boots', 'sand']), { law: { id: 'many' } });
  add('curtain', [3, 5], 'Nobody knows how long the rows are. Then the full ones alone say nothing.', (r, l) => {
    /* with numbers: the wish first, and no row under twenty, or chance would leave only the equal shares */
    const s = r.pick(ONE), d = board(r, s, { veil: 'curtain' }), open = r.chance(0.62), want = lot(r, { same: 3, less: 7 }), least = (a, n, b, m) => b > 0 && a < n && b < m, x = open ? shares(r, l < 4 ? [[20, 30], [10]] : l < 5 ? [[30, 40], [10, 20]] : [[50], [20, 30]], (a, n, b, m) => least(a, n, b, m) && a >= 1.5 * b && (b / m - a / n >= 0.2 - 1e-9 || a * m === b * n))
      : shares(r, l < 4 ? [[40], [20]] : l < 5 ? [[50], [20]] : [[50, 60], [30]], (a, n, b, m) => least(a, n, b, m) && a > b && (want === 'same' ? a * m === b * n : b / m - a / n >= 0.2 - 1e-9 && clear2(a, n, b, m)), 2000); if (!x) return null; const [a, n, b, m] = x, big = r.int(2), row = (z, on, off) => [z, 0, 0, [on, off]];
    if (!open) { d.told = true; d.cells = [row(big, a, n - a), row(1 - big, b, m - b)].sort((p, q) => p[0] - q[0]); const c = count(d, 'a0'), e = count(d, 'a1'); return build(r, l, d, { trap: { p: ALL, say: byCount(d, ALL) }, move: 'else', d: 0.6, why: () => `The numbers say how long the rows are. ${c.on} of ${c.n} are ${part(c)}, ${e.on} of ${e.n} are ${part(e)}.` }); }
    const k = r.pick([10, 20, 30]), z = r.pick([20, 30, 40]); if (a / (a + k) - b / (b + z) < 0.2) return null;
    const one = [row(big, a, n - a), row(1 - big, b, m - b)], two = [row(big, a, k), row(1 - big, b, z)], sorted = t => t.sort((p, q) => p[0] - q[0]);
    Object.assign(d, { cells: sorted([row(big, a, 0), row(1 - big, b, 0)]), alt: r.shuffle([sorted(one), sorted(two)]), say: 'It could be either, and both look like this.' });
    return build(r, l, d, { want: '?', trap: { p: ALL, say: byCount(d, ALL) }, move: 'else', d: 0.45, why: () => `Nobody can see how long the rows are. ${a} can be a lot of a short row or little of a long one.` });
  });

  /* ---------- the same crowd, cut another way ---------- */
  /** [with and full, without and full, with and hollow, without and hollow]: most of the full ones had it, and so had most of the others. */
  const ENDED = {}, ended = want => ENDED[want] || (ENDED[want] = (() => { const out = []; for (let a = 4; a <= 40; a++) for (let b = 2; b <= a * 0.67; b++) for (let c = 2; c <= 44; c++) for (let e = 1; e <= 30; e++) { if ((a + c) % 10 || (b + e) % 10 || a + c > 50 || b + e > 40 || a + b > 50 || c + e > 50) continue; const z = a * (b + e) - b * (a + c); if (want === 'same' ? z === 0 : (want === 'other' ? -z / (a + c) / (b + e) >= 0.2 && c > e : z / (a + c) / (b + e) >= 0.2 && c >= e) && clear2(a, a + c, b, b + e)) out.push([a, b, c, e]); } return out; })());
  add('cut', [4, 6], 'The rows are cut by how it ended. Most had it who ended well, but so had most of the others.', (r, l) => {
    const want = lot(r, { same: 9, other: 5, quick: 6 }), d = board(r, r.pick(ONE), { views: ['all', 'end'], v0: 'end' }), x = r.pick(ended(want).filter(([a, b, c, e]) => l < 5 ? a + c < 50 : l < 6 ? a + c > 40 : [a, b, c, e].every(z => z % 2 === 0))), rare = r.chance(0.3), [a, b, c, e] = rare ? [x[1], x[0], x[3], x[2]] : x, quick = rare ? 'harms' : 'helps'; d.cells = [[0, 0, 0, [a, c]], [1, 0, 0, [b, e]]]; if (l > 5 && !idle(r, d, dimOf(r, d.s) ? dimOf(r, d.s)[0] : 'size')) return null;
    return build(r, l, d, { want: want === 'same' ? 'same' : want === 'quick' ? quick : flip(quick), trap: want === 'quick' ? null : { p: ['e0', 'e1'], say: quick }, move: 'else', d: want === 'same' ? 0.45 : 0.6, why: d => `Cut them by what they got, and look at each row: ${low(told(d, 'a0', 'a1'))}` });
  });
  add('bundle', [4, 5], 'Two things came together. Look at the row that got only the other one.', (r, l) => {
    const s = r.pick(PAIR), x = r.shuffle(STORY[s].x), y = x[1], d = board(r, s, { x: x[0], arms: [[x[0], y], [y], []], views: ['all', 'end'] }), n = 20, form = r.chance(0.2) ? '?' : r.chance(1 / 3) ? 'turned' : lot(r, { same: 3, worse: 1 }), lo = 2 * r.range(1, 4), hi = 2 * r.range(7, 9), row = (a, on, m) => [a, 0, 0, [on, m - on]];
    if (hi - lo < 8) return null; const m = l > 4 ? r.pick([10, 30]) : 20, z = q => q * m / 20; if (z(hi) % 1 || z(lo) % 1) return null;
    if (form === '?') { d.arms = [[x[0], y], []]; d.cells = [row(0, hi, n), row(1, z(lo), m)]; d.say = `It could just as well be ${THING[y]}.`; return build(r, l, d, { want: '?', trap: { p: ALL, say: 'helps' }, law: { without: { p: ALL, say: 'helps' } }, d: 0.55, why: d => `The one row got two things, the other none. Nobody got only one, so nobody knows which of the two did it.` }); }
    const mid = lo + 2 * r.int(2);
    d.cells = form === 'turned' ? [row(0, hi, n), row(1, z(lo), m), row(2, mid, n)] : form === 'same' ? [row(0, hi, n), row(1, z(hi), m), row(2, lo, n)] : [row(0, lo + 4, n), row(1, z(hi), m), row(2, lo, n)]; if (form === 'worse' && !clear2(lo + 4, n, z(hi), m) || form === 'turned' && !clear2(hi, n, z(lo), m)) return null;
    const quick = says(d, 'a0', 'a2'), S = says(d, 'a0', 'a1'), wrong = form === 'turned' ? { p: ALL, say: 'same' } : { p: ['a0', 'a2'], say: quick };
    return build(r, l, d, { want: S, trap: wrong, law: { without: wrong, turned: form === 'turned' }, d: form === 'worse' ? 0.65 : 0.45, why: d => `Two rows had ${THING[y]}, one of them ${THING[d.x]} as well. ${told(d, 'a0', 'a1')}` });
  }, { law: { id: 'other' } });

  /* ---------- who is in which row? ---------- */
  const books = new Map();
  /** Shares in tenths for two arms and two kinds, [arm 0 kind 0, arm 0 kind 1, arm 1 kind 0, arm 1 kind 1], in rows of these sizes. All that fit are worked out once and kept under `id`, which has to name everything the condition depends on. */
  function fourfold(r, id, sizes, ok) {
    for (const n of r.shuffle(sizes)) { const l = shelf(id, n, ok); if (!l.length) continue; const q = r.pick(l), p = [q % 11, Math.floor(q / 11) % 11, Math.floor(q / 121) % 11, Math.floor(q / 1331)]; return { on: p.map((x, i) => x * n[i] / 10), n }; } return null;
  }
  function shelf(id, n, ok) {
    const key = id + ':' + n.join(); let l = books.get(key);
    if (!l) { l = []; for (let q = 0; q < 14641; q++) { const p = [q % 11, Math.floor(q / 11) % 11, Math.floor(q / 121) % 11, Math.floor(q / 1331)]; if (p.some((x, i) => x * n[i] % 10)) continue; const on = p.map((x, i) => x * n[i] / 10), t = p.map(x => x / 10); if (ok(t, (on[0] + on[1]) / (n[0] + n[1]) - (on[2] + on[3]) / (n[2] + n[3]), n)) l.push(q); } books.set(key, l); }
    return l;
  }
  const cellsOf = x => [[0, 0], [0, 1], [1, 0], [1, 1]].map(([a, k], i) => [a, k, 0, [x.on[i], x.n[i] - x.on[i]]]).filter(c => sum(c[3]));
  const kinds = (r, l, stories) => { const s = r.pick(stories || DIMS), dim = dimOf(r, s); return { s, dim: dim[0], easy: dim[1] }; };
  /** The easy kind ends well more often in both rows, as one would expect. */
  const likely = (p, easy) => (easy ? 1 : -1) * (p[1] - p[0]) >= 0.2 - 1e-9 && (easy ? 1 : -1) * (p[3] - p[2]) >= 0.2 - 1e-9;
  const evens = p => p.on.every((x, i) => x % 2 === 0 && p.n[i] % 2 === 0);
  /** A second button that changes nothing, for the top height of an idea: one more thing to look at before one knows which cut matters. */
  const second = (r, d) => { const l = STORY[d.s].dims.filter(x => x[0] !== d.dims[0].id); return l.length > 0 && idle(r, d, r.pick(l)[0]); };
  const TWO_CUTS = DIMS.filter(s => STORY[s].dims.length > 1);
  /** Two rows that cross: arm 0 has A of the hard kind and B of the easy one, arm 1 the other way round. Every table of whole numbers for which ok(…) holds, worked out once. [hard 0, easy 0, hard 1, easy 1] */
  const crossed = new Map();
  function cross(id, A, B, ok) {
    const key = id + A + ':' + B; let l = crossed.get(key); if (l) return l; l = []; const g = 0.15 - 1e-9, step = A > 30 ? 2 : 1;
    for (let h0 = 0; h0 <= A; h0 += step) for (let h1 = 0; h1 <= B; h1++) { if (Math.abs(h0 / A - h1 / B) < g) continue; for (let e0 = 0; e0 <= B; e0++) for (let e1 = 0; e1 <= A; e1 += step) { if (Math.abs(e0 / B - e1 / A) < g || e0 / B - h0 / A < 0.2 || e1 / A - h1 / B < 0.2 || h0 / A < h1 / B || e0 / B < e1 / A) continue; const z = (h0 + e0 - h1 - e1) / (A + B); if (ok(z) && chance([[h0, A, h1, B], [e0, B, e1, A]]) <= 0.05) l.push([h0, e0, h1, e1]); } } crossed.set(key, l); return l;
  }
  /** A crossed table as { on, n } for fourfold's order. dir 1: it helps, -1: it harms; even: every number can be halved. */
  function crossing(r, id, sizes, easy, dir, ok, even) {
    for (const [A, B] of r.shuffle(sizes)) { let l = cross(id, A, B, ok); if (even) l = l.filter(q => !(A % 2 || B % 2 || q.some(x => x % 2))); if (!l.length) continue; const [h0, e0, h1, e1] = r.pick(l), at = (h, e) => easy ? [h, e] : [e, h]; const one = [at(h0, e0), at(A, B)], two = [at(h1, e1), at(B, A)], [x, y] = dir > 0 ? [one, two] : [two, one]; return { on: [...x[0], ...y[0]], n: [...x[1], ...y[1]] }; } return null;      // it harms: the same table, the other row had it
  }
  const twoKinds = (r, x) => { const b = board(r, x.s, { dims: [{ id: x.dim }], views: ['all', 'by', 'end'] }); return b; };
  add('before', [5, 7], 'They were ahead before it began. Compare like with like.', (r, l) => {
    /* level: they were only ahead, it does nothing · masked: all together it looks like nothing, and yet it does something · turned: both rows are alike, all together is right */
    const top = l > 6, x = kinds(r, l, top ? TWO_CUTS : null), d = twoKinds(r, x), form = lot(r, { level: 4, masked: 3, turned: 3 }), turned = form === 'turned', dir = r.pick([1, -1]), sizes = l < 6 ? [[20, 10, 10, 20], [10, 20, 20, 10]] : [[30, 10, 10, 30], [10, 30, 30, 10], [30, 20, 20, 30], [20, 30, 30, 20]], fine = f => f && (!top || evens(f)) ? f : null;
    const f = turned ? tries(12, () => fine(fourfold(r, 'level' + x.easy + dir, l < 6 ? [[20, 20, 20, 20], [20, 10, 20, 10]] : [[20, 20, 10, 10], [30, 20, 30, 20], [30, 10, 30, 10], [10, 30, 10, 30]], (p, z) => likely(p, x.easy) && dir * (p[0] - p[2]) >= 0.2 - 1e-9 && dir * (p[1] - p[3]) >= 0.2 - 1e-9 && dir * z >= LEAST)))
      : form === 'level' ? tries(12, () => fine(fourfold(r, 'ahead' + x.easy + dir, sizes, (p, z) => p[0] === p[2] && p[1] === p[3] && likely(p, x.easy) && p.every(q => q > 0 && q < 1) && dir * z >= LEAST)))
        : crossing(r, 'masked', l < 6 ? [[30, 10]] : [[40, 10], [40, 20], [50, 20]], x.easy, dir, z => Math.abs(z) < 1e-9, top); if (!f) return null;
    d.cells = cellsOf(f); const quick = says(d, 'a0', 'a1'), S = form === 'level' ? 'same' : dir > 0 ? 'helps' : 'harms', wrong = { p: ALL, say: turned ? 'same' : quick }; if (top && !second(r, d)) return null;
    return build(r, l, d, { pooled: form === 'masked', want: S, trap: turned ? null : wrong, law: { without: wrong, turned }, best: turned ? 'all' : 'by', d: turned ? 0.4 : form === 'level' ? 0.55 : 0.6, why: d => turned ? `Both rows have the same mix of kinds. ${told(d, 'a0', 'a1')}` : `${makeup(d, d.order.all, 'k', 0)} Like against like, ${does(S)}.` });
  }, { law: { id: 'other' } });
  add('split', [7, 10], 'One row is mostly hard cases. Kind by kind it turns round.', (r, l) => {
    const top = l > 9, x = kinds(r, l, top ? TWO_CUTS : null), d = twoKinds(r, x), turned = r.chance(0.5), dir = r.pick([1, -1]);
    const f = turned ? tries(12, () => { const f = fourfold(r, 'level' + x.easy + dir, l < 8 ? [[30, 10, 30, 10], [10, 30, 10, 30]] : l < 9 ? [[20, 20, 20, 20], [20, 10, 20, 10], [10, 20, 10, 20]] : [[20, 10, 40, 20], [40, 20, 20, 10], [10, 30, 10, 30], [30, 20, 30, 20]], (p, z) => likely(p, x.easy) && dir * (p[0] - p[2]) >= 0.2 - 1e-9 && dir * (p[1] - p[3]) >= 0.2 - 1e-9 && dir * z >= LEAST); return f && (!top || evens(f)) ? f : null; })
      : crossing(r, 'turn', l < 8 ? [[30, 10]] : l < 9 ? [[40, 10]] : l < 10 ? [[45, 15], [50, 10]] : [[40, 10], [50, 10]], x.easy, dir, z => -z >= LEAST, top); if (!f) return null;
    d.cells = cellsOf(f); const S = dir > 0 ? 'helps' : 'harms', wrong = { p: ALL, say: turned ? flip(S) : says(d, 'a0', 'a1') }; if (top && !second(r, d)) return null;
    return build(r, l, d, { pooled: !turned, want: S, trap: turned ? null : wrong, law: { without: wrong, turned }, best: turned ? 'all' : 'by', d: turned ? 0.4 : 0.6, why: d => turned ? `Both rows have the same mix of kinds. ${told(d, 'a0', 'a1')}` : `${makeup(d, d.order.all, 'k', 0)} Like against like, ${does(S)}.` });
  }, { law: { id: 'other' } });
  add('even', [5, 7], 'One row has far more of one kind, but it is the longer row. The mix is the same, so all together can tell.', (r, l) => {
    const top = l > 6, x = kinds(r, l, top ? TWO_CUTS : null), d = twoKinds(r, x), want = lot(r, { helps: 3, harms: 3, same: 3 }), dir = want === 'helps' ? 1 : -1, big = want === 'same' ? r.int(2) : want === 'helps' ? 1 : 0, sizes = (l < 6 ? [[20, 20, 10, 10], [30, 30, 10, 10]] : [[40, 20, 20, 10], [20, 40, 10, 20], [30, 20, 15, 10], [20, 30, 10, 15], [40, 20, 20, 10], [30, 30, 20, 20]]).map(n => big ? [n[2], n[3], n[0], n[1]] : n);
    /* by the number of full ones the longer row wins, whatever the share */
    const f = tries(20, () => { const f = fourfold(r, 'mix' + x.easy + want, sizes, (p, z, n) => p.every(q => q > 0 && q < 1) && likely(p, x.easy) && (want === 'same' ? p[0] === p[2] && p[1] === p[3] : dir * (p[0] - p[2]) >= 0.2 - 1e-9 && dir * (p[1] - p[3]) >= 0.2 - 1e-9 && dir * z >= LEAST && dir * (p[0] * n[0] + p[1] * n[1] - p[2] * n[2] - p[3] * n[3]) < 0)); return f && (!top || evens(f)) ? f : null; }); if (!f) return null;
    d.cells = cellsOf(f); const quick = byCount(d, ALL); if (quick === want || top && !second(r, d)) return null;
    return build(r, l, d, { want, trap: { p: ALL, say: quick }, best: 'all', d: want === 'same' ? 0.55 : 0.45, why: d => `Same mix in both rows, only the lengths differ. ${told(d, 'a0', 'a1')}` });
  });
  add('apart', [6, 8], 'The two rows have nobody of the same kind. Then it could be the kind just as well.', (r, l) => {
    const top = l > 7, x = kinds(r, l, top ? TWO_CUTS : null), d = twoKinds(r, x), good = r.chance(0.55), k = x.easy, open = r.chance(l < 7 ? 0.5 : 0.36), n = l < 7 ? 20 : r.pick([20, 30, 40]), m = l < 7 ? 20 : r.pick([20, 30]), hi = r.pick([0.7, 0.8, 0.9]), lo = r.pick([0.2, 0.3, 0.4]), A = good ? k : 1 - k, cell = (a, z, p, q) => [a, z, 0, [Math.round(p * q), q - Math.round(p * q)]];
    d.cells = [cell(0, A, good ? hi : lo, n), cell(1, 1 - A, good ? lo : hi, m)]; const quick = says(d, 'a0', 'a1'), done = () => !top || second(r, d);
    if (open) { d.say = `It could just as well be ${DIM[x.dim].it}.`; return done() ? build(r, l, d, { want: '?', trap: { p: ALL, say: quick }, move: 'else', d: 0.5, why: d => `${makeup(d, d.order.all, 'k', 0)} So ${DIM[x.dim].it} alone could have done it.` }) : null; }
    /* some of the same kind on the other side: with them it can be told */
    const want = lot(r, { same: 3, turn: 3, plain: 2 }), few = r.pick([10, 20]), p = good ? hi : lo, q = want === 'same' ? p : want === 'turn' ? (good ? 1 : 0) : r.pick([0.4, 0.5]) * (good ? -1 : 1) + p; if (want !== 'same' && !clear2(Math.round(p * n), n, Math.round(q * few), few)) return null; d.cells = d.cells.concat([cell(1, A, q, few)]);
    return done() ? build(r, l, d, { trap: { p: ALL, say: says(d, 'a0', 'a1') }, move: 'else', best: 'by', d: 0.65, why: d => `All with it ${DIM[x.dim].were[A]}. Of that kind, ${low(told(d, 'a0k' + A, 'a1k' + A))}` }) : null;
  });
  add('which', [9, 10], 'Two ways to cut it. Only one of them shows that the rows were not alike.', (r, l) => {
    const s = r.pick(Object.keys(STORY).filter(z => STORY[z].dims.length > 1 && z !== 'chains')), dims = STORY[s].dims, i = r.int(2), real = dims[i], other = dims[1 - i], dir = r.pick([1, -1]), want = lot(r, { same: 3, turn: 4, agree: 4 });      // agree: the rows are uneven, and all together says the right thing all the same
    const f = fourfold(r, 'which' + real[1] + want + dir, l < 10 ? [[20, 10, 10, 20], [10, 20, 20, 10]] : [[40, 20, 20, 40], [20, 40, 40, 20], [40, 10, 10, 40], [10, 40, 40, 10]], (p, z, n) => likely(p, real[1]) && p.every((q, j) => Math.round(q * n[j]) % 2 === 0) && (want === 'same' ? p[0] === p[2] && p[1] === p[3] && dir * z >= LEAST : dir * (p[0] - p[2]) >= 0.2 - 1e-9 && dir * (p[1] - p[3]) >= 0.2 - 1e-9 && (want === 'agree' ? dir * z >= LEAST : -dir * z >= LEAST || Math.abs(z) < 1e-9))); if (!f) return null;
    const first = r.chance(0.5), d = board(r, s, { dims: first ? [{ id: real[0] }, { id: other[0] }] : [{ id: other[0] }, { id: real[0] }], views: ['all', 'by', 'by2', 'end'] }), c = first ? 'k' : 'm', S = want === 'same' ? 'same' : dir > 0 ? 'helps' : 'harms';
    d.cells = cellsOf(f).flatMap(([a, k, , n]) => [0, 1].map(z => first ? [a, k, z, n.map(q => q / 2)] : [a, z, k, n.map(q => q / 2)])); const quick = says(d, 'a0', 'a1');
    return build(r, l, d, { pooled: want === 'turn', want: S, trap: { p: ALL, say: quick }, best: first ? 'by' : 'by2', d: 0.6, why: d => `${makeup(d, d.order.all, c, first ? 0 : 1)} Like against like, ${does(S)}.` });
  });

  /* ---------- somebody is asked about ---------- */
  /** A row that the question needs is missing (then it can't be known), or one that it doesn't need, or none. */
  const less = r => lot(r, { need: 36, spare: 26, none: 38 });
  function person2(r, l, id, sizes, o) {
    const x = kinds(r, l, o.top ? TWO_CUTS : null), d = twoKinds(r, x), k = r.int(2), dir = r.pick(o.same ? [1, -1, 1, -1, 0] : [1, -1]), gap = less(r), agree = r.chance(0.58), gapLeast = o.gap - 1e-9;
    /* the other kind says something else; all together says what the one who is asked about needs (agree), or not */
    const f = tries(o.top ? 20 : 1, () => { const f = fourfold(r, id + k + dir + agree + o.gap, sizes, (p, z) => { const a = p[k] - p[2 + k], b = p[1 - k] - p[3 - k]; return (dir ? dir * a >= gapLeast && dir * b <= -0.2 + 1e-9 : a === 0 && Math.abs(b) >= 0.2 - 1e-9) && (agree ? dir ? dir * z >= LEAST : Math.abs(z) < 1e-9 : dir ? Math.abs(z) < 1e-9 && o.level || -dir * z >= LEAST : Math.abs(z) >= LEAST); }); return f && (!o.top || evens(f)) ? f : null; }); if (!f) return null;
    d.cells = cellsOf(f); d.who = person(r, k); const quick = says(d, 'a0', 'a1'), S = dir ? dir > 0 ? 'helps' : 'harms' : 'same';
    if (gap === 'need') { const a = r.int(2); d.cells = d.cells.filter(c => !(c[0] === a && c[1] === k)); d.say = `No row shows that kind ${a ? 'without' : 'with'} it.`; if (o.top && !second(r, d)) return null; return build(r, l, d, { want: '?', trap: { p: ALL, say: says(d, 'a0', 'a1') }, move: 'else', d: 0.55, why: d => `${about(d)} There is no row of that kind ${a ? 'without' : 'with'} it, so nothing to compare.` }); }
    if (gap === 'spare') { const a = r.int(2); d.cells = d.cells.filter(c => !(c[0] === a && c[1] !== k)); } if (o.top && !second(r, d)) return null;
    return build(r, l, d, { want: S, trap: { p: ALL, say: gap === 'spare' ? says(d, 'a0', 'a1') : quick }, move: 'else', d: 0.5, why: d => `${about(d)} For that kind: ${low(told(d, 'a0k' + k, 'a1k' + k))}` });
  }
  add('forwhom', [6, 8], 'It helps one kind and harms the other. Look at the rows of the one who is asked about.', (r, l) => person2(r, l, 'whom', l < 7 ? [[20, 20, 20, 20]] : l < 8 ? [[30, 30, 20, 20], [20, 20, 30, 30], [20, 20, 10, 10], [10, 10, 20, 20]] : [[30, 10, 30, 10], [10, 30, 10, 30], [30, 20, 30, 20], [20, 30, 20, 30]], { gap: 0.3, level: true }));
  add('risk', [7, 9], 'Better, the same, worse: the question says which of them counts.', (r, l) => {
    const s = r.pick(Object.keys(THREE)), d = board(r, s, { mid: true, views: ['all', 'end'], cnt: r.chance(0.55) ? [0, 1] : [0] }), n = l < 8 ? 20 : r.pick([24, 30]), want = lot(r, { helps: 3, harms: 4, same: 3 }), safe = d.cnt.length > 1, W3 = THREE[s];
    const x = tries(3000, () => { const u = l > 8 ? 2 : 1, v = seq(2).map(() => { const a = u * r.range(1, n / u - 3), c = u * r.range(1, (n - a) / u - 1); return [a, n - a - c, c]; }), g = v.map(q => [q[0], q[0] + q[1]]), half = q => [q[0] / 2, n / 2], whole = l < 9 || (want === 'same' || chance(seq(2).map(() => [...half([g[0][safe ? 1 : 0]]), ...half([g[1][safe ? 1 : 0]])])) <= 0.05), z = g[0].map((_, i) => (g[0][i] - g[1][i]) / n), i = safe ? 1 : 0; const say = q => Math.abs(q) < 1e-9 ? 'same' : q > 0 ? 'helps' : 'harms'; return whole && z.every(q => Math.abs(q) < 1e-9 || Math.abs(q) >= 0.2) && (want === 'same' || clear2(g[0][i], n, g[1][i], n)) && say(z[i]) === want && say(z[1 - i]) !== want && z[1 - i] !== 0 ? { v, quick: say(z[1 - i]) } : null; }); if (!x) return null;
    d.cells = x.v.map((q, a) => [a, 0, 0, q]); if (l > 8 && !idle(r, d, STORY[s].dims[0][0])) return null;
    const ask = safe ? `“Above all, not ${{ runners: 'slower', school: 'worse marks', cats: 'less sleep', chains: 'worse than now', bread: 'flat bread' }[s]}!” Does ${it(d)} help with that?` : `“${{ runners: 'I want to be faster', school: 'I want better marks', cats: 'The cat has to sleep longer', chains: 'It has to run better', bread: 'It has to rise higher' }[s]}!” Does ${it(d)} help with that?`; if (ask.length > 80) return null;
    return build(r, l, d, { want, ask: PLURAL.has(d.x) ? ask.replace('Does ', 'Do ') : ask, trap: { p: ALL, say: x.quick, other: true }, d: 0.55, why: d => `The question counts all that ${W3[safe ? 3 : 0]}: ${low(told(d, 'a0', 'a1'))}` });
  });
  add('already', [9, 12], 'Somebody has one of the two already. Compare the rows that have that in common.', (r, l) => {
    /* from height to height the rows get more unequal and the margins closer */
    const s = r.pick(PAIR), x = r.shuffle(STORY[s].x), y = x[1], d = board(r, s, { x: x[0], arms: [[x[0], y], [y], [x[0]], []], views: ['all', 'end'] }), bare = r.chance(0.3), size = [() => 20, () => r.pick([20, 30]), () => r.pick([10, 20, 30, 40]), () => r.pick([30, 40, 50])][l - 9], gap = lot(r, { need: bare ? 0 : 42, spare: 22, none: 46 }), least = [0.4, 0.3, 0.3, 0.2][l - 9], agree = r.chance(0.36), level = r.chance(0.24);
    const right = bare ? ['a2', 'a3'] : ['a0', 'a1'], other = bare ? ['a0', 'a1'] : ['a2', 'a3'];
    const p = tries(600, () => { const q = seq(4).map(() => r.range(1, 9) / 10), n = seq(4).map(size), [both, only, mine, no] = q, a = bare ? mine - no : both - only, b = bare ? both - only : mine - no, ok = (z, m) => Math.abs(z) < 1e-9 || Math.abs(z) >= m - 1e-9, si = z => Math.sign(Math.round(z * 10)), i = bare ? 2 : 0; if (n.some((m, j) => Math.abs(m * q[j] - Math.round(m * q[j])) > 1e-9)) return null; const on = n.map((m, j) => Math.round(m * q[j])); return ok(a, least) && ok(b, 0.2) && (level ? !si(a) && si(b) : si(a) && (agree ? si(a) === si(b) : si(a) !== si(b)) && clear2(on[i], n[i], on[i + 1], n[i + 1])) ? { on, n } : null; }); if (!p) return null;
    d.cells = seq(4).map(a => [a, 0, 0, [p.on[a], p.n[a] - p.on[a]]]); const off = gap === 'need' ? 'a0' : gap === 'spare' ? other[r.int(2)] : null; if (off) { d.cells = d.cells.filter(c => 'a' + c[0] !== off); d.order.all = r.shuffle(['a0', 'a1', 'a2', 'a3'].filter(a => a !== off)); } d.who = { n: r.pick(NAMES), has: bare ? [] : [y] }; if (gap === 'need') d.say = 'No row had both. Nobody knows how they go together.';
    /* the quick pair: the other two rows, or, if one of those isn't there, the first two of which only one had it */
    const wrong = gap !== 'spare' ? other : tries(3, i => { const w = ['a0', 'a2'].filter(a => a !== off)[i % 2], o = ['a1', 'a3'].filter(a => a !== off).find(a => !(w === right[0] && a === right[1])); return w && o && !(w === right[0] && o === right[1]) ? [w, o] : null; }); if (!wrong) return null; const gone = gap === 'need';
    return build(r, l, d, { want: gone ? '?' : says(d, right[0], right[1]), trap: { p: wrong, say: says(d, wrong[0], wrong[1]) }, d: 0.6, ask: bare ? undefined : `Would ${THING[d.x]} help ${named(d)}, too?`, why: d => gone ? `${about(d)} No row had both, and what each does alone doesn’t say what they do together.` : [`Only rows with${bare ? 'out' : ''} ${THING[y]} count:`, `Rows with${bare ? 'out' : ''} ${THING[y]} count:`, bare ? 'Rows without it count:' : 'Rows with that count:'].map(q => `${about(d)} ${q} ${low(told(d, right[0], right[1]))}`).find(q => q.split(' ').length <= 25) || '' });
  });
  add('rest', [8, 12], 'What all did is known, and what the one kind did. What is left over is the other kind.', (r, l) => {
    const x = kinds(r, l), d = twoKinds(r, x), k = r.int(2), dir = r.pick([1, -1, 1, -1, 0]), agree = r.chance(0.36), least = l < 11 ? 0.3 : l < 12 ? 0.25 : 0.2;
    /* first rows of one length, then the same mix in rows of other lengths, then other mixes, then longer ones with closer margins */
    const sizes = [[[20, 20, 20, 20]], [[20, 10, 20, 10], [10, 20, 10, 20], [30, 20, 30, 20]], [[30, 10, 10, 20], [20, 30, 30, 10], [30, 20, 10, 20], [10, 30, 20, 20]], [[40, 10, 20, 30], [20, 40, 30, 10], [30, 20, 20, 40]], [[40, 20, 30, 30], [30, 30, 40, 20], [50, 10, 30, 30], [30, 30, 50, 10]]][l - 8];
    const f = fourfold(r, 'rest' + k + dir + agree + l, sizes, (p, z) => (dir ? dir * (p[k] - p[2 + k]) >= least - 1e-9 : p[k] === p[2 + k]) && p[k] > 0 && p[k] < 1 && (p[1 - k] === p[3 - k] || Math.abs(p[1 - k] - p[3 - k]) >= 0.2 - 1e-9) && (Math.abs(z) < 1e-9 || Math.abs(z) >= LEAST) && (agree ? dir ? dir * z >= LEAST : Math.abs(z) < 1e-9 : dir ? dir * z <= 1e-9 : Math.abs(z) >= LEAST)); if (!f) return null;
    d.cells = cellsOf(f); d.who = person(r, k); d.veil = 'rest'; const S = dir ? dir > 0 ? 'helps' : 'harms' : 'same', quick = says(d, 'a0', 'a1'), a = count(d, 'a0k' + k), c = count(d, 'a1k' + k);
    return build(r, l, d, { want: S, trap: { p: ALL, say: quick }, move: 'fits', best: 'by', d: l < 10 ? 0.45 : 0.6, why: d => `Take the ${DIM[x.dim].n[1 - k]} ones out of all: ${a.on} of ${a.n} are left with it, ${c.on} of ${c.n} without it.` });
  });
  add('mixed', [9, 12], 'The sum says one thing, and so does the bigger group. Only the rows of this one kind say another.', (r, l) => person2(r, l, 'mixed', [[[20, 10, 10, 20], [10, 20, 20, 10]], [[30, 10, 10, 30], [10, 30, 30, 10]], [[40, 10, 10, 40], [10, 40, 40, 10], [40, 20, 20, 40], [20, 40, 40, 20]], [[40, 20, 20, 40], [20, 40, 40, 20], [30, 20, 20, 30], [20, 30, 30, 20]]][l - 9], { gap: 0.2, same: true, top: l > 11 }));
  add('towns', [8, 8], 'Six towns, and somebody points at the best one. All of them together count.', (r, l) => {
    const want = lot(r, { same: 3, helps: 3, harms: 3 }), d = board(r, r.pick(['school', 'race', 'dogs', 'cats', 'sheep', 'night', 'teams', 'bites', 'pain']), { dims: [{ id: 'town' }], views: ['all', 'by', 'end'], v0: 'by' });
    /* town A says one thing clearly; the others make up for it, or more than that */
    const way = want === 'same' ? 0 : want === 'helps' ? 1 : -1, x = tries(4000, () => { const z = [way ? -way * r.range(4, 6) : r.pick([1, -1]) * r.range(4, 6), ...seq(5).map(() => way ? way * r.pick([-3, -2, 2, 3, 4, 5, 6, 7]) : r.pick([-5, -4, -3, -2, 0, 0, 2, 3, 4, 5]))], t = sum(z); if (way ? way * t < 14 : t !== 0 || z.filter(q => Math.sign(q) === Math.sign(z[0])).length > 3) return null; if (!z.some(q => q > 0) || !z.some(q => q < 0)) return null; const b = z.map(q => r.range(Math.max(1, 1 - q), Math.min(9, 9 - q))); return [b.map((q, i) => q + z[i]), b]; }); if (!x) return null;
    d.cells = seq(6).flatMap(k => [0, 1].map(a => [a, k, 0, [x[a][k], 10 - x[a][k]]])); const first = r.int(2); d.order.by = seq(6).flatMap(k => [first, 1 - first].map(a => `a${a}k${k}`)); const quick = says(d, 'a0k0', 'a1k0');
    return build(r, l, d, { want, ask: `“Look at town A!” Did ${it(d)} help?`, trap: { p: ['a0k0', 'a1k0'], say: quick }, move: 'else', d: want === 'same' ? 0.5 : 0.6, why: d => `The towns disagree, so all of them together count: ${low(told(d, 'a0', 'a1'))}` });
  });

  /* ---------- held back for the measurement: three rows by how much, some who left, and a cut that came after ---------- */
  add('much', [6, 8], 'A little of it and a lot of it are two things. The question names the amount.', (r, l) => {
    const d = board(r, r.pick(['pain', 'race', 'night', 'cats', 'bread']), { x: 'lots', arms: [['few'], ['lots'], []], views: ['all', 'end'] }), n = l < 7 ? () => 20 : l < 8 ? () => r.pick([20, 30]) : () => r.pick([10, 20, 30, 40]), level = r.chance(l < 8 ? 0.35 : 0.2), p = tries(2000, () => { const q = seq(3).map(() => r.range(1, 9) / 10), [a, b, c] = q, x = Math.round((a - c) * 10), y = Math.round((b - c) * 10); return Math.abs(x) >= 3 && (level ? y === 0 : Math.abs(y) >= (l < 7 ? 4 : 2) && x * y < 0) ? q : null; }); if (!p) return null;
    d.cells = p.map((q, a) => { const z = n(); return [a, 0, 0, [Math.round(q * z), z - Math.round(q * z)]]; }); const v = says(d, 'a1', 'a2'), few = count(d, 'a0'), no = count(d, 'a2'), quick = few.on / few.n > no.on / no.n ? 'helps' : 'harms';
    return build(r, l, d, { want: v, ask: 'Would a lot of it help?', trap: { p: ['a1', 'a2'], say: quick }, d: 0.5, why: d => `A lot against nothing: ${low(told(d, 'a1', 'a2'))} What a little does is another question.` });
  }, { held: true });
  add('left', [6, 8], 'Some left early and are not counted. With them the row could lie on either side.', (r, l) => {
    const want = lot(r, { '?': 5, helps: 2, harms: 2 }), d = board(r, r.pick(['race', 'school', 'night', 'runners', 'bites', 'teams']), { left: true }), x = tries(3000, () => {
      const n = l < 7 ? 20 : r.pick([10, 20]), on = r.range(1, n - 1), gone = r.pick(l < 7 ? [5, 10, 20] : l < 8 ? [2, 4, 5, 10] : [4, 5, 10, 20]), m = l < 7 ? 20 : r.pick([30, 40]), b = m * r.int(11) / 10, N = n + gone, lo = on / N, hi = (on + gone) / N, z = b / m, bare = on / n; if (N > 40 || b <= 0 || b >= m || Math.abs(bare - z) < 0.2) return null;
      const say = lo - z >= LEAST ? 'helps' : z - hi >= LEAST ? 'harms' : lo < z - 0.08 && hi > z + 0.08 ? '?' : null; return say === want && (want === '?' || gone / N >= 0.15) && (l < 8 || want !== '?' || Math.min(z - lo, hi - z) < 0.25) ? { n, on, gone, m, b, quick: bare > z ? 'helps' : 'harms' } : null; }); if (!x) return null;
    const row = (a, q) => [a, 0, 0, q], with_ = [x.on, x.n - x.on], no = row(1, [x.b, x.m - x.b]); d.cells = [row(0, [...with_, 0, x.gone]), no];
    if (want === '?') { d.veil = 'left'; d.alt = r.shuffle([[row(0, [x.on + x.gone, x.n - x.on]), no], [row(0, [x.on, x.n - x.on + x.gone]), no]]); d.say = 'The ones that left could turn it either way.'; }
    return build(r, l, d, { want, trap: want === '?' ? { p: ALL, say: x.quick } : { p: null, say: '?' }, move: want === '?' ? 'else' : 'fits', d: want === '?' ? 0.5 : 0.65, why: () => want === '?' ? `Counted with the ${x.gone} that left, it is ${x.on} to ${x.on + x.gone} of ${x.n + x.gone}. ${part({ on: x.b, n: x.m, gone: 0 }, true)} lies in between.` : `Even with the ${x.gone} that left it is ${x.on} to ${x.on + x.gone} of ${x.n + x.gone}. Without it, ${x.b} of ${x.m}.` });
  }, { held: true });
  /* Trained since the review: whoever has learned to compare like with like falls here, and all together is right. */
  add('after', [10, 12], 'Did the cut come before it or after it? What it did itself must not be taken out.', (r, l) => {
    const [s, x, dim, good] = r.pick([['school', 'drink', 'sleep', 0], ['race', 'drink', 'sleep', 0], ['dogs', 'treat', 'mood', 0], ['teams', 'talk', 'mood', 0], ['cats', 'blanket', 'mood', 0]]), dir = r.pick([1, -1]), first = r.chance(0.5), form = lot(r, first ? { fair: 3, against: l > 11 ? 2 : 0, level: 5 } : { fair: 5, against: l > 11 ? 3 : 0, level: 2 });      // kind by kind: nothing left of it, the other way round, or a difference that isn't there
    const f = fourfold(r, 'after' + good + dir + form + l + first, [[[20, 10, 10, 20], [30, 10, 10, 30]], [[30, 20, 20, 30], [40, 20, 20, 40]], [[40, 10, 10, 40], [50, 10, 10, 50]]][l - 10].map(n => dir > 0 ? n : [n[1], n[0], n[3], n[2]]), (p, z, n) => likely(p, good) && (form === 'fair' ? p[0] === p[2] && p[1] === p[3] : dir * (p[0] - p[2]) <= -0.2 + 1e-9 && dir * (p[1] - p[3]) <= -0.2 + 1e-9 && (!first || chance([0, 1].map(i => [Math.round(p[i] * n[i]), n[i], Math.round(p[i + 2] * n[i + 2]), n[i + 2]])) <= 0.05)) && (form === 'level' ? Math.abs(z) < 1e-9 : dir * z >= (l > 11 ? 0.18 : 0.2) - 1e-9 && clear2(Math.round(p[0] * n[0] + p[1] * n[1]), n[0] + n[1], Math.round(p[2] * n[2] + p[3] * n[3]), n[2] + n[3]))); if (!f) return null;
    /* the twin: the same numbers, but the cut was there before. Only the word on the button tells them apart, and then like has to be held against like */
    const d = board(r, s, { x, arms: [[x], []], dims: [first ? { id: dim + '0' } : { id: dim, after: true }], views: ['all', 'by', 'end'] }); d.cells = cellsOf(f); const quick = says(d, 'a0', 'a1');
    if (first) { const S = form === 'fair' ? 'same' : dir > 0 ? 'harms' : 'helps'; return build(r, l, d, { pooled: true, want: S, trap: { p: ALL, say: quick }, best: 'by', d: 0.6, why: d => `${cap(DIM[dim].it)} came first. ${makeup(d, d.order.all, 'k', 0)} Like against like, ${does(S)}.` }); }
    return build(r, l, d, { want: form === 'level' ? 'same' : dir > 0 ? 'helps' : 'harms', trap: { p: ['a0k0', 'a1k0'], say: says(d, 'a0k0', 'a1k0') }, best: 'all', d: 0.6, why: d => `${cap(DIM[dim].it)} came after, as a part of what it did. ${told(d, 'a0', 'a1')}` });
  });
  void unfair; void tens; void tale;

  /* ---------- the first puzzle, and the ones that show a new button ---------- */
  const fixed = (o, answer, ask, why, guide, more) => () => { const d = Object.assign({ arms: [[o.x], []], dims: [], cnt: [0], up: 1, views: ['all'], v0: 'all', who: null, alt: null, veil: null, ends: null, say: '' }, TR.clone(o), { why }); return Object.assign({ ask, data: d, answer: TR.clone(answer), retry: false, guide }, more); };
  P.controls = fixed({ note: 'Chance is left out: what the rows show counts.', s: 'snow', x: 'hat', cells: [[0, 0, 0, [8, 2]], [1, 0, 0, [2, 8]]], order: { all: ['a0', 'a1'] } }, { p: ALL, say: 'helps' }, 'Did the hat help?', 'Both rows are equally long. 8 still stood with it and 2 without it.',
    [{ say: 'Full ones still stood, hollow ones melted. More stood with a hat: tap Helps.', at: 'helps' }, { say: 'Check lays both rows side by side.', at: 'main' }]);
  const first = (o, a, ask, why, guide, once) => { const f = fixed(o, a, ask, why, guide); f.once = once; return f; };
  P.script.first_cut = first({ s: 'boots', x: 'wax', views: ['all', 'end'], v0: 'end', cells: [[0, 0, 0, [10, 10]], [1, 0, 0, [4, 4]]], order: { all: ['a0', 'a1'] } }, { p: ALL, say: 'same' }, 'Did the boot wax help?', 'Cut by what they got it is half with it and half without it.',
    [{ say: 'These rows are cut by how it ended. Tap All, and they line up by what they got.', at: 'vall' }, { say: 'The same boots! Tap a row. Two rows go together, so one tap marks both.', at: 'a0' }, { say: 'Half of them full in both rows. Tap No difference.', at: 'same' }, { say: 'Now Check.', at: 'main' }], 'buttons');
  const cutBy = (id, level, who) => first({ s: 'kites', x: 'tail', dims: [{ id: 'wind' }], views: ['all', 'by', 'end'], who: who ? { n: 'Ada', k: 1 } : null, cells: [[0, 0, 0, [8, 2]], [0, 1, 0, [6, 4]], [1, 0, 0, [8, 2]], [1, 1, 0, [2, 8]]], order: { all: ['a0', 'a1'], by: ['a0k0', 'a1k0', 'a0k1', 'a1k1'] } }, { p: ['a0k1', 'a1k1'], say: 'helps' }, 'Would the long tail help Ada’s kite?', 'In light wind 6 of 10 flew with it, 2 of 10 without it.',
    [{ say: 'Ada’s kite flies in light wind. Tap By wind, and every kite goes to its own kind.', at: 'vby' }, { say: 'Two rows are about light wind. Tap the first …', at: 'a0k1' }, { say: '… and the second.', at: 'a1k1' }, { say: 'More of them flew with the tail: tap Helps.', at: 'helps' }, { say: 'Now Check.', at: 'main' }], 'kinds');
  /* three rows and more: nobody has to guess which two are meant */
  const rowsOnce = first({ s: 'runners', x: 'shoes', arms: [['shoes', 'train'], ['train'], []], views: ['all', 'end'], cells: [[0, 0, 0, [16, 4]], [1, 0, 0, [16, 4]], [2, 0, 0, [4, 16]]], order: { all: ['a0', 'a1', 'a2'] } }, { p: ALL, say: 'same' }, 'Did the new shoes help?', 'With the shoes and without them 16 of 20 got faster. The extra training did it.',
    [{ say: 'Two rows can tell: alike in all but the shoes. Tap the first …', at: 'a0' }, { say: '… and this one: the same training, no new shoes. Both are marked.', at: 'a1' }, { say: 'As many got faster in both. Tap No difference.', at: 'same' }, { say: 'Now Check.', at: 'main' }], 'rows');
  for (const id of ['bundle', 'already']) P.script['first_' + id] = rowsOnce; P.script.first_risk = P.script.first_cut;
  for (const id of ['before', 'split', 'even', 'apart', 'which', 'forwhom', 'rest', 'mixed', 'after']) P.script['first_' + id] = cutBy(id, 5, true);

  /* ---------- Show me ---------- */
  const fit = (at, ...l) => { const say = l.find(x => x && x.split(/\s+/).length <= 16); return say ? { at, say } : null; };
  TR.helps.works = {
    ask: 'fits', kind: 'Which two rows differ in this one thing, and in nothing else?',      // one question for all: another one where it can't be known would give that away
    where(it_, w) {      // w: the player may have cut the crowd another way by now; the finger only points at what is there
      const d = it_.data, all = rowsOf(d, d.v0), top = all[0], c = count(d, top), x = THING[d.x], v = w && w.v || d.v0;
      if (d.veil === 'row') return fit(top, `${c.n} in this row, all with ${x}. How did the others do?`);
      if (d.veil === 'curtain') return d.told ? fit(top, `${c.on} of ${c.n} here. How much of the row is that?`) : fit(top, `${c.on} full ones here. How many could stand behind the curtain?`);
      if (d.veil === 'ends') return fit(top, `Everybody in this row ${word(d, 0)}. Who is not in the picture?`);
      if (d.left) return fit('a0', `${count(d, 'a0').gone} left early here. Where would they belong?`);
      if (d.who) return fit('who', d.who.has ? d.who.has.length ? `${about(d)} Which rows have that, too?` : `${about(d)} Which rows are like that?` : `${about(d)} Which rows are about that kind?`);
      if (d.dims[0] && d.dims[0].id === 'town') return v === d.v0 ? fit(top, 'This is one town of six. What do the others say?') : fit('vby', 'Six towns. Do they all say the same?');
      if (d.dims[0] && (d.dims[0].after || DIM[d.dims[0].id].twin)) return fit('vby', 'Read this button to the end. Did that come before it, or after it?');
      if (d.mid) return fit('key', `Three endings here. Which of them does the question ask about?`);
      if (d.v0 === 'end' && v === 'end') return fit('e1', `Here are the ones that ${word(d, 1)}. How many of them had ${x}?`);
      if ((d.arms.length > 2 || d.arms.some(a => a.length > 1)) && v !== 'all') return fit('vall', d.x === 'lots' ? 'Sort them by what they got. Which row had a lot?' : 'Sort them by what they got. Did anybody get only one of the two?');
      if (d.arms.length > 2 && d.arms.some(a => a.includes('few'))) return fit('a' + d.arms.findIndex(a => a.includes('lots')), 'The question is about a lot. Which row do you hold against this one?');
      if (d.arms.some(a => a.length > 1)) { const y = d.arms[0].find(z => z !== d.x); return fit('a0', `This row got two things. What if it was only ${THING[y]}?`); }
      if (d.dims.length > 1) return fit('vby', `Two ways to cut it. Do the rows get unequal in one of them?`);
      if (d.dims.length) return fit('vby', `Cut them ${DIM[d.dims[0].id].by.replace(/^By/, 'by')}. Is one kind mostly in one of the rows?`);
      const long = rowsOf(d, v).slice().sort((a, b) => count(d, b).n - count(d, a).n)[0], z = count(d, long); return fit(long, `${z.on} full ones here, in a row of ${z.n}. How much of it is that?`);
    },
    decided(it_, w) { const d = it_.data; void w; if (!it_.trap) return null; return d.who ? fit('who', `${about(d)} That says which rows count.`) : null; }
  };
})();
