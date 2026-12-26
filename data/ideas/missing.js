/* Ideas for Missing piece. `say` is what there is to find. */
(function () {
  'use strict';
  const TR = globalThis.TR, W = TR.worlds.figures, T = W.table, P = TR.places.missing;
  const STEP = ['', 'darker', 'bigger', 'one more'], BACK = ['', 'lighter', 'smaller', 'one fewer'], goes = (f, d) => (f === 3 ? 'there is ' : 'they get ') + (d > 0 ? STEP : BACK)[f], word = (f, d) => (d > 0 ? STEP : BACK)[f];
  const names = list => list.length < 3 ? list.join(' and ') : list.slice(0, -1).join(', ') + ' and ' + list[list.length - 1];
  const grid = (R, C, fn) => Array.from({ length: R }, (_, i) => Array.from({ length: C }, (_, j) => fn(i, j)));
  const legal = t => t.every(row => row.every(a => a.every((v, f) => v >= W.lo[f] && v <= W.hi[f])));

  /** What a quick player does without looking for a rule: the change that the first whole row makes, done to the cell before the gap. */
  P.quick = function (d) {
    const [gi, gj] = d.gap, near = d.t[gi][gj - 1] || d.t[gi][gj + 1], k = d.t[gi][gj - 1] ? gj - 1 : gj + 1; if (!near) return P.start0(d);
    const row = d.t.find((r, i) => i !== gi && r[k] && r[gj]); if (!row) return near.slice();
    return near.map((v, f) => f === 0 ? (row[gj][0] === row[k][0] ? v : row[gj][0]) : Math.max(W.lo[f], Math.min(W.hi[f], v + row[gj][f] - row[k][f])));
  };
  /** Three more players without a rule: the rarest value of every look on the table; the change of the row above; the last change in the row once more. */
  const clamp = a => a.map((v, f) => Math.max(W.lo[f], Math.min(W.hi[f], v)));
  P.rarest = d => [0, 1, 2, 3].map(f => { const m = new Map(); for (const a of d.t.flat()) if (a) m.set(a[f], (m.get(a[f]) || 0) + 1); return [...m].sort((x, y) => x[1] - y[1])[0][0]; });
  P.above = function (d) {
    const [i, j] = d.gap, q = i ? i - 1 : 1, at = (a, b) => d.t[a] && d.t[a][b] || null;
    for (const k of [j - 1, j + 1]) { const L = at(i, k), A = at(q, j), B = at(q, k); if (L && A && B) return clamp(L.map((v, f) => v + A[f] - B[f])); }
    return P.start0(d);
  };
  P.repeat = function (d) {
    const [i, j] = d.gap, at = b => d.t[i][b] || null, a = at(j - 1), b = at(j - 2), c = at(j + 1), e = at(j + 2);
    return a && b ? clamp(a.map((v, f) => 2 * v - b[f])) : c && e ? clamp(c.map((v, f) => 2 * v - e[f])) : a && c ? a.map((v, f) => Math.round((v + c[f]) / 2)) : P.above(d);
  };
  /** From level 4 on such a player may be right now and then, but not often. */
  let now = null;                                                      // the draw that is running: its random stream, if its level is guarded
  const guard = idea => { const draw = idea.draw; idea.draw = (r, level) => { now = level < 4 ? null : r; const p = draw(r, level); now = null; return p; }; return idea; };
  const tooEasy = (d, answer, two) => now && [['rarest', 0.25], ['above', two ? 1 : 0.4], ['repeat', two ? 1 : 0.4]].some(([who, keep]) => keep < 1 && W.look(P[who](d)) === W.look(answer) && !now.chance(keep));
  /** Checks a full table: every feature of the gap has one lightest rule, nothing as light (or up to `more` heavier: 1) says something else, and the untouched start is wrong.
      o: { gap, cover: [[i, j]…], dir, why, right, more, trap: { move, a } | fn, law, needs: per feature, rules of which one must fit, upto: per feature, the weight up to which nothing may say something else, two: it goes one of two ways, so the change of the row above is right half the time and nothing is held against it } */
  function build(full, o) {
    if (!legal(full)) return null;
    const [gi, gj] = o.gap, answer = full[gi][gj], t = full.map((row, i) => row.map((a, j) => i === gi && j === gj ? null : (o.cover || []).some(c => c[0] === i && c[1] === j) ? 0 : a));
    const d = { t, gap: o.gap, dir: o.dir || 'r', why: o.why }; for (const k of ['right', 'waves', 'door', 'doorSay']) if (o[k]) d[k] = o[k];
    if (W.look(P.start0(d)) === W.look(answer)) return null;
    if (o.quick && W.look(P.quick(d)) === W.look(answer)) return null;
    if (tooEasy(d, answer, o.two)) return null;
    for (const f of [3, 1, 2, 0]) {
      const s = T.solve(t, o.gap, f, answer, o.more === undefined ? 1 : o.more); if (!s || !s.sure || s.best.says !== answer[f]) return null;
      if (T.readings(t, o.gap, f, answer).some(q => q.says !== answer[f] && P.fair(q))) return null;
      if (o.upto && o.upto[f] && s.fit.some(q => q.w <= o.upto[f] && q.says !== answer[f] && !(q.id === 'line' && q.n < 2))) return null;
      if (o.needs && o.needs[f] && !s.fit.some(q => o.needs[f].includes(q.id))) return null;
    }
    const item = { ask: o.ask || 'Which piece is missing? Build it.', data: d, answer: answer.slice(), trap: null };
    if (o.trap) { const a = answer.slice(); Object.assign(a, o.trap); if (W.look(a) === W.look(answer) || P.reason(item, a).end !== 'breaks') return null; item.trap = { move: 'fits', answer: a }; }
    if (o.auto) { const a = P.tempt(d, answer); if (!a && o.auto === 'must') return null; if (a) { if (P.reason(item, a).end !== 'breaks') return null; item.trap = { move: 'fits', answer: a }; } }
    if (o.law) { if (P.reason(item, o.law.without).end !== 'breaks') return null; item.law = o.law; if (!item.trap) item.trap = { move: 'fits', answer: o.law.without }; }
    return item;
  }
  /** Three values for three rows; mostly two of them are the same, so that the rarest look on the table is no hint. */
  const alike = (r, list) => { const [a, b, c] = r.shuffle(list); return r.shuffle(r.chance(0.75) ? [a, a, b] : [a, b, c]); };
  P.build = build;

  P.ideas.push(...[
    { id: 'along', lv: [1, 2], say: 'One thing takes a step along every row; the rows start differently.',
      draw(r) {
        const f = r.pick([1, 2, 3]), up = r.chance(0.6) ? 1 : -1, s = r.shuffle([0, 1, 2, 3]), base = [0, r.int(3), r.int(3), r.range(1, 3)], g = r.pick([1, 2, 3].filter(x => x !== f)), own = r.shuffle([0, 1, 2]);
        const full = grid(3, 3, (i, j) => { const a = base.slice(); a[0] = s[i]; a[g] = W.lo[g] + own[i]; a[f] = W.lo[f] + (up > 0 ? j : 2 - j) + (f === 3 && i === 1 ? 1 : 0); return a; });
        return build(full, { gap: [r.int(3), r.range(1, 2)], why: `Along each row ${goes(f, up)}${f === 3 ? '' : ', one step'} each time. The rest stays the same.`, right: `${W.cap(word(f, up))} each time.` });
      } },
    { id: 'down', lv: [1, 2], say: 'The rows look mixed up; read it down and one thing takes a step.',
      draw(r) {
        const f = r.pick([1, 2, 3]), up = r.chance(0.5) ? 1 : -1, s = r.shuffle([0, 1, 2, 3]), o = [1, 2, 3].filter(x => x !== f), g = r.pick(o), h = o.find(x => x !== g), own = r.sample([0, 1, 2], 3), rest = W.lo[h] + r.int(3), more = f === 3 ? r.shuffle([0, 1, r.int(2)]) : [0, 0, 0];
        const full = grid(3, 3, (i, j) => { const a = [s[j], 0, 0, 0]; a[f] = W.lo[f] + (up > 0 ? i : 2 - i) + more[j]; a[g] = W.lo[g] + own[j]; a[h] = rest; return a; });
        return build(full, { gap: [r.range(1, 2), r.range(1, 2)], dir: 'c', auto: true, why: `Read it from top to bottom: down each column ${goes(f, up)}${f === 3 ? '' : ', one step'} each time.`, right: `Read down: ${word(f, up)} each time.` });
      } },
    { id: 'crossing', lv: [3, 4], say: 'Along the row one thing changes, down the column another; no row tells it all.',
      draw(r, level) {
        const [f, g] = r.sample([1, 2, 3], 2), u = r.chance(0.5) ? 1 : -1, v = r.chance(0.5) ? 1 : -1, s = r.int(4), base = [s, r.int(3), r.int(3), r.range(1, 4)];
        const full = grid(3, 3, (i, j) => { const a = base.slice(); a[f] = W.lo[f] + (u > 0 ? j : 2 - j); a[g] = W.lo[g] + (v > 0 ? i : 2 - i); return a; }), gap = [r.int(3), r.range(1, 2)];
        const cover = level === 4 ? r.sample(full.flatMap((row, i) => row.map((_, j) => [i, j])).filter(c => c[0] !== gap[0] || c[1] !== gap[1]), 3) : [];
        return build(full, { gap, cover, quick: level === 4, auto: true, why: `Along each row ${goes(f, u)} each time. Down each column ${goes(g, v)} each time.`, right: `${W.cap(word(f, u))} along, ${word(g, v)} down.` });
      } },
    { id: 'crowd', lv: [3, 4], say: 'Every row has the same numbers, and the more there are, the smaller they are.',
      draw(r, level) {
        const M = level === 3 && r.chance(0.5) ? [1, 2, 3] : r.pick([[1, 1, 3], [1, 3, 3], [1, 2, 2], [2, 2, 3], [1, 1, 2], [2, 3, 3], [1, 2, 3]]), n = grid(3, 1, () => r.shuffle(M)).map(x => x[0]); if (new Set(n.map(String)).size < 2) return null;
        const s = r.shuffle([0, 1, 2, 3]), fill = r.int(3), byRow = r.chance(0.5), full = grid(3, 3, (i, j) => [byRow ? s[i] : s[j], level === 4 ? [fill, (fill + 1) % 3, (fill + 2) % 3][byRow ? j : i] : fill, 3 - n[i][j], n[i][j]]);
        return build(full, { gap: [r.int(3), r.range(1, 2)], quick: true, auto: true, needs: { 3: ['once', 'mix'] }, why: `Each row has ${names(M.map(x => W.nums(x)))}. The more there are, the smaller they are.`, right: 'The more there are, the smaller they are.' });
      } },
    { id: 'together', lv: [5, 6], say: 'It looks like one more each time, but the first two together make the last.',
      draw(r, level) {
        const P2 = [[1, 1], [2, 1], [1, 3], [3, 1], [2, 2]], second = r.pick([[2, 1], [3, 1], [2, 2]]), rows = [[1, 2], second, r.pick(P2.filter(p => p !== second && !TR.same(p, second)))], s = r.shuffle([0, 1, 2, 3]), zs = alike(r, [0, 1, 2]), f0 = r.int(3), fl = level === 6 ? r.shuffle([0, 1, 2]) : [f0, f0, f0];
        const byRow = alike(r, [0, 1, 2]), mid = level === 6 && r.chance(0.5), full = rows.map((p, i) => [p[0], p[1], p[0] + p[1]].map((n, j) => [s[i], level === 6 ? fl[j] : byRow[i], zs[i], n]));
        const gap = [2, mid ? 1 : 2], a = rows[2], naive = mid ? a[0] + 1 : a[1] + 1; if (naive > 4 || naive === full[2][gap[1]][3]) return null;
        return build(full, { gap, quick: !mid, trap: { 3: naive }, door: mid ? { f: 3, id: 'step', dir: 'r' } : { f: 3, id: 'next', dir: 'r' }, needs: { 3: ['sum'] }, why: `The first two together make the last: ${rows.map(p => `${W.nums(p[0])} and ${W.nums(p[1])} make ${W.nums(p[0] + p[1])}`).slice(0, 2).join(', ')}.`, right: `${W.cap(W.nums(a[0]))} and ${W.nums(a[1])} make ${W.nums(a[0] + a[1])}.` });
      } },
    { id: 'shared', lv: [5, 6], say: 'It looks like one more each time, but every row has the same number in all.',
      draw(r, level) {
        const k = r.pick([6, 6, 7, 8]), first = { 6: r.pick([[1, 2, 3], [3, 2, 1]]), 7: [2, 1, 4], 8: r.pick([[4, 3, 1], [1, 3, 4]]) }[k], all = []; for (let a = 1; a < 5; a++) for (let b = 1; b < 5; b++) { const c = k - a - b; if (c > 0 && c < 5) all.push([a, b, c]); }
        const rows = [first].concat(r.sample(all.filter(x => !TR.same(x, first)), 2)), s = r.shuffle([0, 1, 2, 3]), zs = alike(r, [0, 1, 2]), f0 = r.int(3), fl = level === 6 ? r.shuffle([0, 1, 2]) : [f0, f0, f0];
        const full = rows.map((p, i) => p.map((n, j) => [s[i], fl[j], zs[i], n])), end = rows[2]; if (end[1] - end[0] === end[2] - end[1]) return null;      // even steps would give the right piece by a wrong rule
        return build(full, { gap: [2, r.range(1, 2)], quick: true, auto: 'must', needs: { 3: ['total'] }, why: `Count a whole row: it is always ${W.nums(k)}. So the last row needs ${W.nums(k)} as well.`, right: `${W.cap(W.nums(k))} in every row.` });
      } },
    { id: 'onceEach', lv: [5, 6], say: 'No steps at all: every row and every column has the same mix, for example two full ones and one empty one.',
      draw(r, level) {
        // each value once, or two of one kind and one of another; the odd ones never share a row or a column
        const mix = (f, one) => { const v = r.sample(f ? [0, 1, 2] : [0, 1, 2, 3], one ? 3 : 2), k = r.range(1, 2), q = r.int(3), at = (i, j) => (j + i * k + q) % 3; return { of: one ? v : [v[0], v[0], v[1]], at: (i, j) => one ? v[at(i, j)] : at(i, j) ? v[0] : v[1], one }; };
        const kind = level === 5 ? r.pick([[true, false], [false, true]]) : r.pick([[false, false], [true, false], [false, true]]), S = mix(0, kind[0]), F = mix(1, kind[1]), z = r.int(3), n = r.range(1, 3), zz = level === 6 ? r.shuffle([0, 2, r.pick([0, 2])]) : [z, z, z];
        const full = grid(3, 3, (i, j) => [S.at(i, j), F.at(i, j), zz[i], n]), tell = (m, f) => m.one ? `each ${f ? 'filling' : 'shape'} once` : `two ${f ? W.word(1, m.of[0]) + ' ones' : W.word(0, m.of[0]) + 's'} and ${f ? 'one ' + W.word(1, m.of[2]) + ' one' : 'one ' + W.word(0, m.of[2])}`;
        return build(full, { gap: [r.range(1, 2), r.range(1, 2)], quick: true, auto: 'must', needs: { 0: ['once', 'mix'], 1: ['once', 'mix'] }, why: `Every row and every column has the same mix: ${tell(S, 0)}, and ${tell(F, 1)}.`, right: 'The same mix in every row.' });
      } },
    { id: 'sameStart', lv: [7, 8], say: 'Full ones get one more, empty ones one fewer; the row that starts the same way goes the other way.',
      law: { id: 'key', holds: [1, 0, 1, 0], breaks: { 1: 'Two rows, one under the other, do the same.', 3: 'No lamp here.' } }, draw: (r, level) => decides(r, level, false) },
    { id: 'loud', lv: [7, 8], say: 'Full or empty jumps to the eye and decides nothing; a quiet look decides.',
      law: { id: 'key', turned: true, holds: [1, 0, 1, 0], breaks: { 1: 'Two rows, one under the other, do the same.', 3: 'No lamp here.' } }, draw: (r, level) => decides(r, level, true) },
    { id: 'likes', lv: [7, 9], say: 'If the first two have the same shape, the last one is full; if not, it is empty.',
      law: { id: 'key', holds: [1, 0, 0, 0], breaks: { 1: 'Two rows end the same way.', 2: 'The last one is always alone.', 3: 'No lamp here.' } }, draw: likes },
    { id: 'child', lv: [9, 10], say: 'The last one takes after both: the shape of the first, the filling of the second, and as many as both together.',
      draw(r, level) {
        const turn = r.chance(0.5), pairs = r.sample([[1, 1], [1, 2], [2, 1], [1, 3], [3, 1], [2, 2]], 4), z = r.int(3), zs = level === 10 ? r.shuffle([0, 1, 2, z]) : [z, z, z, z];
        const rows = pairs.map(([m, n], i) => { const [s1, s2] = r.sample([0, 1, 2, 3], 2), [f1, f2] = r.sample([0, 1, 2], 2); return [[s1, f1, zs[i], m], [s2, f2, zs[i], n], [turn ? s2 : s1, turn ? f1 : f2, zs[i], m + n]]; });
        return build(rows, { gap: [3, 2], quick: true, auto: 'must', needs: { 0: turn ? ['second'] : ['ends'], 1: turn ? ['ends'] : ['second'], 3: ['sum'] }, why: `It takes after both: shape from the ${turn ? 'second' : 'first'}, filling from the ${turn ? 'first' : 'second'}, and as many as both together.`, right: 'It takes after both of them.' });
      } },
    { id: 'page', lv: [9, 10], say: 'Four in a row, but the rows have three: read it like a page and the same four come again and again.',
      draw(r, level) {
        const f = r.pick(level === 9 ? [3, 3, 1, 0] : [3, 1, 0, 2]), [a, b, c] = r.sample(f === 3 ? [1, 2, 3, 4] : f ? [0, 1, 2] : [0, 1, 2, 3], 3), four = r.pick(level === 9 ? [[a, b, a, c], [a, a, b, c], [a, a, b, b]] : [[a, b, a, c], [a, a, b, c], [a, a, b, b], [a, a, a, b]]), q = r.int(4), run = [0, 1, 2, 3].map(k => four[(k + q) % 4]);
        const o = r.shuffle([0, 1, 2, 3].filter(x => x !== f)), own = o.map(g => { const v = r.sample(g === 3 ? [1, 2, 3] : g ? [0, 1, 2] : [0, 1, 2, 3], 2); return r.chance(0.5) ? r.shuffle([v[0], v[0], v[1]]) : [v[0], v[1], v[0]]; }), side = r.chance(0.5);
        const full = grid(3, 3, (i, j) => { const p = [0, 0, 0, 1]; p[f] = run[(i * 3 + j) % 4]; p[o[0]] = own[0][side ? i : j]; p[o[1]] = level === 10 ? own[1][side ? j : i] : own[1][0]; p[o[2]] = own[2][0]; return p; });
        return build(full, { gap: [r.range(0, 2), r.range(1, 2)], quick: true, auto: true, needs: { [f]: ['text'] }, why: `Read it like a page, row after row: ${run.map(v => W.word(f, v)).join(', ')}, and then the same four again.`, right: 'Read like a page: the same four again and again.' });
      } },
    { id: 'relay', lv: [9, 10], say: 'Every row starts with the piece with which the row above ended, sometimes with one small change.',
      draw(r, level) {
        const g = r.pick([1, 2, 3]), d = r.chance(level === 9 ? 0.12 : 0.06) ? 0 : r.pick([1, -1]), other = (lo, hi, x) => { const v = r.range(lo, hi - (x === undefined ? 0 : 1)); return x !== undefined && v >= x ? v + 1 : v; };
        const start = [], end = []; for (let i = 0; i < 4; i++) { const p = i ? end[i - 1].slice() : [r.int(4), r.int(3), r.pick([0, 2]), r.range(1, 4)]; if (i) p[g] += d; if (p[g] < W.lo[g] || p[g] > W.hi[g]) return null; start.push(p); end.push([other(0, 3, p[0]), other(0, 2, p[1]), r.pick(g === 2 ? [0, 1, 2] : [0, 2]), other(1, 4, p[3])]); }
        const mid = i => level === 9 ? [start[i][0], end[i][1], start[i][2], end[i][3]] : [end[i][0], start[i][1], end[i][2], start[i][3]], full = grid(4, 3, (i, j) => j === 0 ? start[i] : j === 2 ? end[i] : mid(i)), last = r.chance(0.6), gap = last ? [r.range(1, 2), 2] : [r.range(1, 3), 0];
        return build(full, { gap, quick: true, auto: true, more: 0.5, needs: { [g]: ['relay'] }, waves: grid(3, 1, i => [[i, 2], [i + 1, 0]]).map(x => x[0]), why: d ? `Each row starts like the row above ended, only ${g === 3 ? 'with ' : ''}${word(g, d)}. So look at the row ${last ? 'below' : 'above'}.` : 'Each row starts with the piece that ended the row above. So the missing one stands on the table already.', right: d ? `Each row starts like the last one ended, only ${g === 3 ? 'with ' : ''}${word(g, d)}.` : 'One row ends as the next one starts.' });
      } },
    { id: 'nextSays', lv: [11, 12], say: 'Each piece says how it goes on: after a full one there is one more, after an empty one there is one fewer.',
      law: { id: 'key', holds: [1, 0, 1, 0], breaks: { 1: 'It is the same rule from start to end.', 3: 'No lamp here.' } }, draw: nextSays },
    { id: 'handsOver', lv: [11, 12], say: 'The size of one tells how many come next: after a big one three, after a small one just one.',
      draw(r, level) {
        const R = 4, s = r.shuffle([0, 1, 2, 3]), fl = r.shuffle([0, 1, 2]), sizes = Array.from({ length: R }, () => r.shuffle([0, 1, 2])), up = level === 11 || r.chance(0.4), n = z => up ? z + 1 : 3 - z;
        const byRow = r.chance(0.5), full = grid(R, 3, (i, j) => [byRow ? s[i] : s[j], byRow ? fl[j] : fl[0], sizes[i][j], j ? n(sizes[i][j - 1]) : r.range(1, 3)]);
        if (new Set(sizes.map(String)).size < 4) return null;
        for (const [a, b] of [[0, 1], [1, 2], [0, 2]]) if (full.filter(w => w[a][3] === w[b][3]).length >= 3) return null;      // "these two always have the same number" is simpler
        return build(full, { gap: [r.int(4), r.range(1, 2)], quick: true, auto: 'must', needs: { 2: ['once'], 3: ['tells'] }, why: `The size tells how many come next: ${up ? 'big' : 'small'} calls three, medium two, ${up ? 'small' : 'big'} one.`, right: 'The size tells how many come next.' });
      } }
  ].map(guard));

  /** Six rows of two. One look (g) decides whether a row gets more or fewer. A row that looks like the last one and goes the other way is the wrong door. */
  function decides(r, level, loud) {
    const g = loud ? r.pick([0, 2]) : 1, vals = g === 0 ? r.sample([0, 1, 2, 3], 2) : [2, 0], up = r.chance(0.5) ? 0 : 1, way = v => v === vals[up] ? 1 : -1, shapes = r.sample([0, 1, 2, 3], 3), z0 = r.int(3), f0 = [0, 2];
    const row = (v, fill, n, s) => { const a = [s === undefined ? r.pick(shapes) : s, fill, z0, n]; if (g === 0) a[0] = v; if (g === 1) a[1] = v; if (g === 2) a[2] = v; const b = a.slice(); b[3] += way(v); return [a, b]; };
    const n = r.range(2, 3), v = r.pick(vals), o = vals.find(x => x !== v), start = x => way(x) > 0 ? r.range(1, 3) : r.range(2, 4); let rows, last; const most = r.chance(0.5), top = r.chance(0.5), near = r.chance(0.5);      // coins: do most rows, the first one and the one above go the way of the last one? So none of them tells anything
    if (!loud) { last = row(v, 0, n); rows = [row(o, 0, n, last[0][0]), row(v, 0, start(v)), row(v, 0, start(v)), row(o, 0, start(o)), row(most ? v : o, 0, 0)]; const w = rows[4][0]; rows[4] = row(w[1], 0, start(w[1])); }
    else { const L = r.pick(f0), M = 2 - L; last = row(v, L, n); rows = [row(o, L, n, r.chance(0.7) ? last[0][0] : undefined), row(o, L, start(o)), row(v, L, start(v)), row(v, M, start(v)), most ? row(v, M, start(v)) : row(o, M, start(o))]; }
    if (level === 8 && !loud) { const zs = [0, 2]; rows.concat([last]).forEach(q => { const z = r.pick(zs); q[0][2] = q[1][2] = z; }); }
    rows = r.shuffle(rows); for (const [i, yes] of [[0, top], [4, near]]) if ((rows[i][0][g] === v) !== yes) { const j = [1, 2, 3].find(j => (rows[j][0][g] === v) === yes); if (j === undefined) return null; [rows[i], rows[j]] = [rows[j], rows[i]]; }
    rows.push(last); if (new Set(rows.map(q => W.look(q[0]))).size < 6) return null;
    const ways = rows.map(q => q[1][3] - q[0][3]); if (!ways.slice(0, 4).some((w, i) => w === ways[i + 1])) return null;
    const answer = last[1], without = answer.slice(); without[3] = n - way(v);
    const name = x => W.yes.noun(['is', g, x]), A = name(vals[up]), B = name(vals[1 - up]);
    return build(rows, { gap: [5, 1], two: true, needs: { 3: ['switch'] }, ask: 'Build the last one.', right: `${W.cap(A)} get one more, ${B} one fewer.`, why: loud ? `Look at the ${g ? 'size' : 'shape'}: ${A} get one more, ${B} one fewer. Full or empty doesn’t matter.` : `The filling decides: ${A} get one more, ${B} one fewer. Shape${level === 8 ? ', size' : ''} and number don’t matter.`,
      door: { f: 3, id: 'switch', g: loud ? 1 : 3 }, law: { without }, waves: [vals[up], vals[1 - up]].map(x => rows.flatMap((q, i) => q[0][g] === x ? (i === 5 ? [[i, 0]] : [[i, 0], [i, 1]]) : [])).concat([[[5, 0], [5, 1]]]) });
  }
  /** Rows of three: whether the first two have the same shape decides what the last one looks like. */
  function likes(r, level) {
    const f = r.pick([1, 1, 2]), yes = r.pick([0, 2]), no = 2 - yes, s = r.sample([0, 1, 2, 3], 3), end = [0, 1, 2, 3].find(x => !s.includes(x)), R = 5, two = r.shuffle([true, false]);
    const rows = [], first = s[0], like = r.chance(0.5), other = x => r.pick(s.filter(y => y !== x));
    const mk = (a, same) => { const p = () => [0, r.int(3), r.int(3), level > 8 ? r.range(1, 3) : 1], x = p(), y = p(); x[0] = a; y[0] = same ? a : other(a); const q = [end, 1, 1, 1]; q[f] = same ? yes : no; return [x, y, q]; };
    const last = mk(first, like), trick = mk(first, !like), help = mk(first, like), b = mk(s[1], two[0]), c = mk(s[2], two[1]);
    if (W.look(last[0]) === W.look(help[0])) return null;
    rows.push(...r.shuffle([trick, help, b, c]), last); const ends = rows.slice(0, 4).map(q => q[2][f]); if (![0, 1, 2].some(i => ends[i] === ends[i + 1])) return null;
    const without = last[2].slice(); without[f] = like ? no : yes; const word = v => W.word(f, v);
    return build(rows, { gap: [4, 2], needs: { [f]: ['twins'] }, upto: { [f]: 5 }, right: `The same shape twice: ${word(yes)}. If not: ${word(no)}.`, why: `Compare the first two. If their shapes are the same, the last one is ${word(yes)}. If they are different, it is ${word(no)}.`,
      door: { f, id: 'opens', g: 0 }, law: { without }, waves: [true, false].map(x => rows.flatMap((q, i) => i < 4 && (q[0][0] === q[1][0]) === x ? [[i, 0], [i, 1], [i, 2]] : [])).concat([[[4, 0], [4, 1], [4, 2]]]) });
  }
  /** Rows of three: the filling of each piece says whether one more or one fewer comes after it. The last piece has the filling of the first. */
  function nextSays(r, level) {
    const up = r.pick([0, 2]), way = f => f === up ? 1 : -1, s = r.shuffle([0, 1, 2, 3]), z = r.int(3), combos = r.shuffle([[0, 0], [0, 2], [2, 0], [2, 2]]);
    const rows = combos.map(([a, b], i) => { const lo = Math.max(1, 1 - way(a), 1 - way(a) - way(b)), hi = Math.min(4, 4 - way(a), 4 - way(a) - way(b)), n = r.range(lo, hi); return [[s[i], a, z, n], [s[i], b, z, n + way(a)], [s[i], a, z, n + way(a) + way(b)]]; });
    if (level === 12) { const zs = r.shuffle([0, 1, 2]); rows.forEach(q => q.forEach((a, j) => { a[2] = zs[j]; })); }
    const gap = [r.range(1, 3), 2], me = rows[gap[0]], prev = me[1], answer = me[2], without = answer.slice(); without[3] = prev[3] - way(prev[1]); if (without[3] < 1 || without[3] > 4) return null;
    const A = up ? 'full' : 'empty', B = up ? 'empty' : 'full';
    return build(rows, { gap, needs: { 1: ['ends'], 3: ['sets'] }, right: 'Each one says how it goes on.', why: `After ${up ? 'a full' : 'an empty'} one comes one more, after ${up ? 'an empty' : 'a full'} one comes one fewer. The last one is filled like the first.`, law: { without } });
  }

  /* ---------- the opening ---------- */
  P.script.darker = () => build(grid(3, 3, (i, j) => [[1, 0, 2][i], j, [1, 2, 0][i], 1]), { gap: [2, 2], why: 'Along each row they get darker: empty, striped, full. Shape and size stay the same.', right: 'Darker each time.' });
  P.controls = () => Object.assign(build(grid(2, 3, (i, j) => [[0, 1][i], 2, 1, 1 + j]), { gap: [1, 2], why: 'One, two, three. Along each row there is one more.', right: 'One, two, three.' }) || {}, { level: 1, guide: [{ say: 'One, two, three. The marked piece is yours. Make it three.', at: 'count3' }, { say: 'It changed at once. Now check it.', at: 'main' }] });
  const darker = P.script.darker; P.script.darker = () => Object.assign(darker() || {}, { level: 2, sister: 'along' });
  P.script.full = () => {
    const item = build([[[2, 2, 1, 2], [2, 2, 1, 3], [2, 2, 1, 4]], [[0, 0, 1, 4], [0, 0, 1, 3], [0, 0, 1, 2]], [[2, 0, 1, 3], [2, 0, 1, 2], [2, 0, 1, 1]], [[1, 2, 1, 1], [1, 2, 1, 2], [1, 2, 1, 3]]],
      { gap: [3, 2], cover: [[3, 1]], ask: 'Build the last one.', more: 0, right: 'Full ones get one more each time, empty ones one fewer.', why: 'The filling decides: full ones get one more each time, empty ones one fewer. So here it is three.', waves: [[[0, 0], [0, 1], [0, 2]], [[1, 0], [1, 1], [1, 2], [2, 0], [2, 1], [2, 2]], [[3, 0], [3, 2]]] });
    return Object.assign(item || {}, { level: 3, sister: 'sameStart', law: { id: 'key', open: true, turned: false, holds: [1, 0, 1, 0], breaks: { 1: 'Rows 2 and 3 both shrink.', 3: 'No lamp here.' } } });
  };
})();
