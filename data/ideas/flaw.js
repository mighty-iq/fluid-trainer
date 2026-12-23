/* Ideas for One is wrong. `say` is what there is to find. Every idea draws a board that follows its rule and a few ways to spoil one look of one piece;
   build() takes the first one that is fair: no rule as light as the true one, or up to 1 heavier, wants another piece changed (P.fair), and a player who only looks for what stands out rarely hits it. */
(function () {
  'use strict';
  const TR = globalThis.TR, W = TR.worlds.figures, cap = W.cap, P = TR.places.flaw, LOOK = P.LOOK, span = P.span;
  const vals = f => f === 0 ? [0, 1, 2, 3] : f === 3 ? [1, 2, 3, 4] : [0, 1, 2], put = (a, f, v) => { const b = a.slice(); b[f] = v; return b; }, word = (f, v) => W.word(f, v), look = a => a.join('');
  const names = l => l.length < 3 ? l.join(' and ') : l.slice(0, -1).join(', ') + ' and ' + l[l.length - 1], chunk = (l, k) => { const res = []; for (let i = 0; i < l.length; i += k) res.push(l.slice(i, i + k)); return res; };
  const NTH = ['', 'first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth'], ones = (f, v) => W.yes.noun(['is', f, v]);

  /* ---------- players without a rule: which piece would they tap? A list, if it is a tie ---------- */
  const best = (l, fn) => { let top = -Infinity, res = []; for (const i of l) { const s = fn(i); if (s > top + 1e-9) { top = s; res = [i]; } else if (s > top - 1e-9) res.push(i); } return res; };
  const cells = d => d.only || span(d.t.length), apart = (a, b) => a.reduce((s, v, f) => s + (v !== b[f]), 0), count = (d, f, v) => cells(d).reduce((s, i) => s + (d.t[i][f] === v), 0);
  const beside = (d, i) => { const B = P.board(d); if (d.form === 'row') return [i - 1, i + 1].filter(j => j >= 0 && j < B.n); if (d.form === 'res') return [i - 1, i - B.C, i + B.C].filter(j => j >= 0 && j < B.n); return B.near[i]; };
  const mean = l => l.length ? TR.sum(l) / l.length : 0;
  P.guess = {
    'the rarest piece': d => best(cells(d), i => -cells(d).filter(j => look(d.t[j]) === look(d.t[i])).length),
    'the rarest single look': d => best(cells(d), i => -Math.min(...[0, 1, 2, 3].map(f => count(d, f, d.t[i][f])))),
    'the most unusual in all': d => best(cells(d), i => TR.sum([0, 1, 2, 3].map(f => 1 / count(d, f, d.t[i][f])))),
    'differs most from its neighbours': d => best(cells(d), i => mean(beside(d, i).map(j => apart(d.t[i], d.t[j])))),
    'most like its neighbours': d => best(cells(d), i => -mean(beside(d, i).map(j => apart(d.t[i], d.t[j])))),
    'differs most from all': d => best(cells(d), i => TR.sum(cells(d).map(j => apart(d.t[i], d.t[j])))),
    'the most ordinary': d => best(cells(d), i => -TR.sum(cells(d).map(j => apart(d.t[i], d.t[j])))),
    'the loudest': d => best(cells(d), i => { const p = d.t[i]; return p[3] * (p[2] + 1) + p[1]; }),
    'the quietest': d => best(cells(d), i => { const p = d.t[i]; return -p[3] * (p[2] + 1) - p[1]; }),
    'the first twin beside another': d => { const l = cells(d).filter(i => beside(d, i).some(j => !apart(d.t[i], d.t[j]))); return l.length ? [l[0]] : cells(d); },
    'the last': d => [cells(d)[cells(d).length - 1]], 'the first': d => [cells(d)[0]], 'the middle': d => [cells(d)[cells(d).length >> 1]], 'any piece': cells
  };
  const FIXED = ['the last', 'the first', 'the middle', 'any piece'], hit = (d, k) => Math.max(...Object.keys(P.guess).filter(g => !FIXED.includes(g)).map(g => { const l = P.guess[g](d); return l.includes(k) ? 1 / l.length : 0; }));

  /** o: { truth: the readings that are this idea, form, C, rows, full: the board as it should be, flaws: [[cell, wrong piece] …], only, count, waves, tags, tint, scene, path, ask, right, why: text or fn(cell, right piece, wrong piece), door: which reading may be the wrong door, need: a door there must be, seen: it may be a piece that stands out, not: readings that must have more than one exception, however heavy they are, and then what doesn’t count may not have a pattern either, law } */
  function build(r, level, o) {
    if (!o.full.every(p => p.every((v, f) => v >= W.lo[f] && v <= W.hi[f]))) return null; if (o.only && new Set(o.only.map(i => o.full.slice(i - o.C + 1, i).map(look).join())).size < o.only.length) return null;      // two rows that start alike would say by themselves which result is wrong
    const n = o.full.length, say = (x, k, p, q) => typeof x === 'function' ? x(k, p, q) : x;
    for (const [k, q] of r.shuffle(o.flaws).slice(0, 8)) {
      const p = o.full[k], t = o.full.slice(), f0 = [0, 1, 2, 3].find(f => p[f] !== q[f]); t[k] = q; if (f0 === undefined) continue;
      const area = o.only || span(n), others = area.filter(i => i !== k); if (others.filter(i => t[i][f0] === q[f0]).length < (o.only ? 1 : 2)) continue;      // plausible on its own: its look is seen elsewhere
      if (!o.only && !others.some(i => t[i][f0] === p[f0])) continue;      // what it should be is seen elsewhere as well, or nobody can know that there is such a thing here
      const twin = i => area.some(j => j !== i && look(t[j]) === look(t[i])); if (!o.only && !twin(k) && others.filter(twin).length > others.length * 0.7) continue;      // where all others come more than once, this one does, too
      const d = { form: o.form, C: o.C }; for (const x of ['rows', 'only']) if (o[x]) d[x] = o[x]; d.t = t; d.count = o.count || [1, 1, 1, 1]; d.waves = o.waves || span(n).map(i => [i]); for (const x of ['tags', 'tint', 'scene', 'path']) if (o[x]) d[x] = say(o[x], k, p, q);
      const v = P.fair(d, k, p, o.truth); if (!v || (o.not && P.readings(d, t, { f: f0, upto: 3 }).some(x => o.not.test(x.id) && x.off.length < 2))) continue;
      if (o.not && [0, 1, 2, 3].some(f => f !== f0 && !d.count[f] && P.readings(d, t, { f, upto: 2.5 }).some(x => x.off.length < 2))) continue;      // for beginners: what doesn’t count has no pattern of its own, not even one with one mistake in it
      const h = o.seen ? 0 : hit(d, k); if (h > 0.3 && !r.chance(level < 3 ? 0.25 : level < 5 ? 0.35 : 0.12)) continue;
      d.right = say(o.right, k, p, q); d.why = say(o.why, k, p, q);
      const item = { ask: o.ask || 'One piece is wrong. Tap it and put it right.', data: d, answer: [k, p.slice()], trap: null }, a = door(item, v, o); if (!a && (o.need || level > 4 && !r.chance(0.6))) continue;
      if (a) item.trap = { move: 'fits', answer: a }; if (o.law) { if (!a) continue; item.law = Object.assign({ without: a }, o.law); }
      return item;
    }
    return null;
  }
  /** The wrong door: a plain reading that is right about all but two or three pieces. Its change is made to a piece that was right. */
  function door(item, v, o) {
    const d = item.data, [k] = item.answer, own = [9, 9, 9, 9], n = d.only ? d.only.length : d.t.length; for (const q of v.list) if (!q.off.length) own[q.f] = Math.min(own[q.f], q.w);
    const l = v.list.filter(q => q.exp && !q.lines && !q.aloud && (o.door || P.PLAIN.test(q.id)) && q.off.length > 1 && q.off.length <= (q.chain ? 4 : n > 8 ? 3 : 2) && q.w <= Math.max(v.w, 2.5) + 0.5 && q.w < own[q.f] && (!o.door || o.door(q))).sort((a, b) => (a.off.length - b.off.length) + (a.w - b.w) * 0.7 + (a.off.includes(k) - b.off.includes(k)) * 0.8);
    for (const q of l) for (const j of q.off) { if (j === k || q.exp[j] === undefined || q.exp[j] < W.lo[q.f] || q.exp[j] > W.hi[q.f]) continue; const a = [j, put(d.t[j], q.f, q.exp[j])]; d.door = q.key; const x = P.reason(item, a); if (x.end === 'breaks' && x.r && x.r.key === q.key) return a; }
    delete d.door; return null;
  }
  P.build = build;
  /** Every cell of these with every other value of this look that turns up on the board. */
  const spoil = (full, l, f, ok) => { const res = []; for (const i of l) for (const v of new Set(full.map(p => p[f]))) if (v !== full[i][f] && (!ok || ok(i, v))) res.push([i, put(full[i], f, v)]); return res; };
  /** Three or four values of a look, or two; and a quiet piece to start from. */
  const plain = r => [r.int(4), r.pick([0, 2, 2]), 2, 1];

  const an = s => (/^[aeiou]/.test(s) ? 'an ' : 'a ') + s;
  /** One piece gives another: it gets more or fewer, bigger or smaller. What decides? loud: full or empty jumps to the eye and has nothing to do with it.
      As shown, only one row speaks against the look that decides, and at least two against every other one, the number or size at the start included. No two rows start with the same piece.
      Which row is wrong, and how many go which way, is drawn: a fixed list of rows would tell the wrong one to whoever has seen it twice. */
  function pairs(r, level, loud) {
    const f = r.pick(level === 7 ? [3] : [3, 3, 2]), g = loud ? r.pick(f === 2 ? [0] : [0, 2]) : r.pick(level === 7 ? [1] : f === 2 ? [1, 0] : [1, 0, 2]), [A, B] = r.sample(g === 0 ? vals(0) : [0, 2], 2), R = 6, lo = W.lo[f], hi = W.hi[f], base = plain(r), main = r.pick([1, -1]), step = k => k === A ? main : -main;
    // the looks that are only noise: for a loud puzzle full or empty, otherwise the shape or the filling; where sizes change, a number helps to keep the rows apart
    const noise = [loud ? 1 : g === 1 ? 0 : 1].concat(f === 2 ? [3] : []), pool = h => h === 3 ? [1, 2] : loud ? [0, 2] : vals(h);
    for (let tries = 0; tries < 400; tries++) {
      const few = r.pick([2, 3, 3]), wrong = few < 3 ? r.range(2, 5) : r.int(6), rows = r.shuffle(span(6).map(i => [i < few ? A : B, i === wrong])).map(([k, bad]) => { const a = base.slice(), s = step(k); for (const h of noise) a[h] = r.pick(pool(h)); a[g] = k; a[f] = bad ? r.range(lo + 1, hi - 1) : s > 0 ? r.range(lo, hi - 1) : r.range(lo + 1, hi); return { a, s, bad, up: bad ? -s : s }; });
      if (new Set(rows.map(x => look(x.a))).size < R) continue; const against = h => { const m = {}; rows.forEach(x => { const c = m[x.a[h]] = m[x.a[h]] || [0, 0]; c[+(x.up > 0)]++; }); return TR.sum(Object.values(m).map(c => Math.min(...c))); }; if ([0, 1, 2, 3].some(h => h !== g && new Set(rows.map(x => x.a[h])).size > 1 && against(h) < 2)) continue;
      const full = rows.flatMap(x => [x.a, put(x.a, f, x.a[f] + x.s)]), bad = rows.findIndex(x => x.bad), at = bad * 2 + 1, does = s => f === 3 ? s > 0 ? 'get one more' : 'get one fewer' : s > 0 ? 'get bigger' : 'get smaller';
      return build(r, level, { truth: new RegExp('^way' + g), form: 'res', C: 2, full, only: span(R).map(i => i * 2 + 1), flaws: [[at, put(full[at], f, full[at - 1][f] + main)]], ask: 'One of the results is wrong. Tap it and put it right.', waves: chunk(span(2 * R), 2), door: loud ? q => q.id === 'way10' : q => q.id === 'plus' + main + '0', law: { holds: [1, 0, +(f === 3), 0], breaks: Object.assign({ 1: `All ${ones(g, A)} do the same.`, 3: 'No lamp here.' }, f === 3 ? {} : { 2: 'Here they get bigger or smaller.' }) },
        tags: full.map((_, i) => i % 2 ? step(full[i][g]) > 0 ? f === 3 ? '+1' : '↑' : f === 3 ? '−1' : '↓' : ''), tint: full.map(p => p[g] === A ? 1 : 2), right: loud ? `Full or empty was only noise. The ${LOOK[g]} decides.` : 'The wrong one was the one that looked right.', why: `${cap(ones(g, A))} ${does(main)}, ${ones(g, B)} ${does(-main)}.${loud ? ' Full or empty has nothing to do with it.' : ' First see what decides.'}` });
    }
    return null;
  }

  /* ---------- still(good, now, looks, f): does the rule of the idea hold on the board `now`, on which these looks of one piece are others than on the good one? f: the look that was wrong ---------- */
  const only = (looks, ...l) => looks.every(f => l.includes(f)), runs = (t, f) => t.reduce((l, p, i) => { if (i && p[f] === t[i - 1][f]) l[l.length - 1]++; else l.push(1); return l; }, []);
  const STILL = {
    families: (good, now, looks, f) => only(looks, f) && TR.same(runs(good, f), runs(now, f)),
    counts: (good, now, looks) => only(looks, 0, 3) && now.every((p, i) => p[3] === now.slice(0, i + 1).filter(q => q[0] === p[0]).length),
    again(good, now, looks) { const ok = (t, u) => t.every((p, i) => !i || (p[0] === t[i - 1][0]) === (t[i - 1][1] === u)), u = [2, 0, 1].find(v => ok(good, v)); return only(looks, 0, 1) && new Set(now.map(p => p[0])).size === 2 && ok(now, u); },
    strides(good, now, looks) { const by = P.stepsBy(good, 3, 2).map, now2 = P.stepsBy(now, 3, 2); return only(looks, 2, 3) && !now2.off.length && Object.keys(now2.map).every(v => by[v] === now2.map[v]); },
    reverse(good, now, looks) { const ok = (t, u) => t.every((p, i) => { const s = i && p[3] - t[i - 1][3]; return !i || (Math.abs(s) === 1 && (i < 2 || (s !== t[i - 1][3] - t[i - 2][3]) === (t[i - 1][2] === u))); }), u = [2, 0, 1].find(v => ok(good, v)); return only(looks, 2, 3) && ok(now, u); },
    around: (good, now, looks, f, d) => only(looks, 1, 3) && now.every((p, i) => p[3] === P.board(d).near[i].filter(j => now[j][1] === 2).length),
    wall(good, now, looks, f, d) { const B = P.board(d), pair = (t, i) => B.below[i] && B.below[i].map(j => t[j][f]), kinds = new Set(good.map(p => p[f])).size, up = B.all.filter(i => B.below[i]), at = same => good[up.find(i => { const [a, b] = pair(good, i); return (a === b) === same; })]; if (!only(looks, f) || new Set(now.map(p => p[f])).size > kinds) return false;
      return kinds > 2 ? up.every(i => { const [a, b] = pair(now, i), x = now[i][f]; return a === b ? x === a : x !== a && x !== b; }) : up.every(i => { const [a, b] = pair(now, i), q = at(a === b); return q && now[i][f] === q[f]; }); }
  };

  P.ideas.push(
    { id: 'lap', lv: [1, 2], say: 'The same three (or four) come again and again, wherever the lines break.',
      draw(r, level) {
        const p = level === 1 ? 3 : r.pick([3, 4]), f = p === 4 ? r.pick([0, 3]) : r.pick([0, 1, 2, 3]), n = p === 3 ? r.range(10, 12) : r.range(13, 14), C = p === 3 ? r.pick([4, 5]) : 5, lap = p === 3 && r.chance(0.6) ? (([a, b]) => r.pick([[a, a, b], [a, b, a], [b, a, a]]))(r.sample(vals(f), 2)) : r.sample(vals(f), p), base = plain(r);
        const g = level === 2 && p === 3 ? r.pick([0, 1].filter(x => x !== f)) : null, two = g === null ? null : r.sample(g === 1 ? [0, 2] : vals(g), 2), full = span(n).map(i => { const a = put(base, f, lap[i % p]); if (two) a[g] = two[i % 2]; return a; });
        return build(r, level, { truth: /^(lap|climb)/, form: 'row', C, full, flaws: spoil(full, span(n).slice(1, -1), f), waves: chunk(span(n), p), tags: full.map((_, i) => String(i % p + 1)), tint: full.map((_, i) => i % p + 1), right: 'Round and round, and nobody out of step.', why: `Always the same ${W.nums(p)}, again and again: ${names(lap.map(v => word(f, v)))}.` });
      } },
    { id: 'stairs', lv: [1, 2], say: 'Every row is a staircase: one more at every step.',
      draw(r, level) {
        const R = level === 1 ? 3 : 4, up = r.pick([1, 1, -1]), base = plain(r), noisy = r.chance(level === 1 ? 0.5 : 1), full = span(R).flatMap(() => { const a = r.pick([1, 2]), c = r.int(4); return [0, 1, 2].map(k => [level === 1 ? noisy ? c : base[0] : r.int(4), base[1], 2, up > 0 ? a + k : a + 2 - k]); }); if (new Set(full.filter((_, i) => i % 3 === 0).map(p => p[3])).size < 2) return null;
        return build(r, level, { truth: new RegExp('^along' + up), form: 'table', C: 3, full, count: [+(level === 1), 1, 1, 1], flaws: spoil(full, span(3 * R), 3), waves: chunk(span(3 * R), 3), tags: full.map((_, i) => i % 3 ? up > 0 ? '+1' : '−1' : ''), tint: full.map((_, i) => i % 3 + 1), right: 'Nobody trips on these stairs any more.', why: `Every row is a staircase: one ${up > 0 ? 'more' : 'fewer'} at every step, from left to right.${level === 1 ? '' : ' The shape doesn’t count.'}` });
      } },
    { id: 'float', lv: [1, 3], say: 'What is light floats on top, what is heavy lies at the bottom. Only one look says what is heavy.',
      draw(r, level) {
        const f = r.pick([1, 1, 2, 3]), C = 4, R = level === 1 ? 2 : 3, ord = R < 3 ? f === 3 ? r.pick([[1, 3], [1, 4], [2, 4]]) : [0, 2] : f === 3 ? r.pick([[1, 2, 3], [1, 2, 4], [1, 3, 4]]) : [0, 1, 2], noise = level < 3 ? [0] : f === 1 ? [0, 2] : [0, 1], pool = level === 1 ? r.sample(vals(0), 2) : null, base = plain(r);
        const full = span(R * C).map(i => { const a = base.slice(); for (const g of noise) a[g] = r.pick(pool || vals(g)); a[f] = ord[Math.floor(i / C)]; return a; }), count = [0, 1, 2, 3].map(g => +!noise.includes(g)), what = ord.map(v => ones(f, v));
        const right = k => k < C ? 'Lighter now: it floats.' : k < (R - 1) * C ? 'Now it hangs in the middle.' : 'Heavy enough: it sinks.';
        return build(r, level, { truth: /^rows/, not: /^map/, form: 'table', C, full, count, flaws: spoil(full, span(R * C), f), waves: chunk(span(R * C), C), scene: 'water', right, why: `${cap(what[0])} float, ${R > 2 ? `${what[1]} hang in the middle, ` : ''}${what[R - 1]} sink. ${noise.length > 1 ? cap(names(noise.map(g => LOOK[g]))) + ' don’t' : `The ${LOOK[noise[0]]} doesn’t`} count.` });
      } },
    { id: 'beat', lv: [2, 4], say: 'Every third (or fourth) one is loud. The wrong one makes no noise: it should have been loud.',
      draw(r, level) {
        const p = level < 4 ? 3 : 4, f = r.pick([1, 2, 2, 3]), [quiet, loud] = f === 3 ? r.pick([[1, 3], [1, 4]]) : [0, 2], n = p === 3 ? r.range(11, 12) : 15, C = p === 3 ? r.pick([4, 5]) : 5, q = r.int(p), base = plain(r), hits = span(n).filter(i => i % p === q), g = level === 2 ? null : 0, two = r.sample(vals(0), 2);
        const full = span(n).map(i => { const a = put(base, f, i % p === q ? loud : quiet); if (g !== null) a[0] = level === 3 ? two[i % 2] : r.pick(vals(0)); return a; }), missed = hits.slice(1, -1).map(i => [i, put(full[i], f, quiet)]), more = span(n).filter(i => i % p !== q).map(i => [i, put(full[i], f, loud)]);
        const how = f === 1 ? 'full' : f === 2 ? 'big' : `a group of ${W.num[loud]}`;
        return build(r, level, { truth: /^lap/, form: 'row', C, full, count: [level === 4 ? 0 : 1, 1, 1, 1], flaws: r.chance(0.75) ? missed : more, waves: chunk(span(n), p), tags: full.map((_, i) => String((i - q - 1 + 2 * p) % p + 1)), tint: full.map((_, i) => i % p === q ? 2 : 0), right: (k, x) => x[f] === loud ? 'The drummer had missed one beat.' : 'The drummer had hit one too many.', why: `Every ${NTH[p]} one is ${how}, none of the others.${level === 4 ? ' The shape doesn’t count.' : ''}` });
      } },
    { id: 'picture', lv: [3, 4], say: 'Step back: the full ones draw a picture.',
      draw(r, level) {
        const m = 2, abs = Math.abs, [name, inIt] = r.pick([['an X', (i, j) => abs(i - m) === abs(j - m)], ['a frame', (i, j) => i % 4 === 0 || j % 4 === 0], ['a chessboard', (i, j) => (i + j) % 2 === 0], ['a diamond', (i, j) => abs(i - m) + abs(j - m) === 2], ['an hourglass', (i, j) => abs(j - m) <= abs(i - m)], ['a bow tie', (i, j) => abs(i - m) <= abs(j - m)], ['a plus', (i, j) => i === m || j === m]]);
        const ink = r.chance(0.75) ? 2 : 0, full = span(25).map(i => [r.int(4), inIt(Math.floor(i / 5), i % 5) ? ink : 2 - ink, level === 3 ? 2 : r.pick([1, 2, 2]), 1]), off = span(25).filter(i => Math.floor(i / 5) !== m && i % 5 !== m), pic = span(25).filter(i => full[i][1] === ink);
        return build(r, level, { truth: /^fold/, form: 'table', C: 5, full, count: [0, 1, +(level === 3), 1], flaws: spoil(full, off, 1), waves: [pic, span(25).filter(i => !pic.includes(i))], tint: full.map(p => p[1] === ink ? 4 : 0), right: `Step back and look: ${name}.`, why: `The ${ink ? 'full' : 'empty'} ones draw ${name}. Step back and you see it. The ${level === 3 ? 'shapes don’t' : 'shapes and sizes don’t'} count.` });
      } },
    { id: 'echo', lv: [3, 4], say: 'Everything is heard three times, smaller each time, and it is always the same one.',
      draw(r, level) {
        const f = r.pick([2, 2, 3]), down = f === 2 ? [2, 1, 0] : r.pick([[3, 2, 1], [4, 3, 2]]), v = level === 3 ? r.pick([3, 4, 4]) : 4, C = r.pick([4, 5]), call = [], n = 3 * v; for (let i = 0; i < v; i++) { let a; do a = [r.int(4), r.int(3)]; while (i && (a[0] === call[i - 1][0] || a[1] === call[i - 1][1])); call.push(a); }
        const full = span(n).map(i => { const a = [call[Math.floor(i / 3)][0], call[Math.floor(i / 3)][1], 2, 1]; a[f] = down[i % 3]; return a; }), g = r.int(2);
        return build(r, level, { truth: /^block3/, form: 'row', C, full, flaws: spoil(full, span(n), g), waves: chunk(span(n), 3), tags: full.map((_, i) => String(i % 3 + 1)), tint: full.map((_, i) => Math.floor(i / 3) % 4 + 1), right: 'The echo says the same thing, only quieter.', why: `Each one comes three times and gets ${f === 2 ? 'smaller' : 'fewer'}. What comes back is always the same one.` });
      } },
    { id: 'carpet', lv: [4, 4], say: 'Left and right are alike, and so are top and bottom: everything is there four times.',
      draw(r, level) {
        const vary = r.sample([0, 1, 2], 2), base = plain(r), four = span(4).map(() => { const a = base.slice(); for (const f of vary) a[f] = r.pick(vals(f)); return a; }); if (new Set(four.map(look)).size < 4) return null;
        const id = i => { const a = Math.floor(i / 4), b = i % 4; return Math.min(a, 3 - a) * 2 + Math.min(b, 3 - b); }, full = span(16).map(i => four[id(i)].slice()), f = r.pick(vary);
        return build(r, level, { truth: /^fold/, form: 'table', C: 4, full, flaws: spoil(full, span(16), f), waves: span(4).map(k => span(16).filter(i => id(i) === k)), tint: full.map((_, i) => id(i) + 1), scene: 'fold', right: 'Fold it twice: each one lands on its twins.', why: 'Left and right are the same, top and bottom too. So every piece is there four times.' });
      } },
    { id: 'mill', lv: [5, 6], say: 'Turn the board by a quarter, and it looks the same. Left and right are not alike here.',
      draw(r, level) {
        const vary = level === 5 ? r.sample([0, 1, 2], 2) : [0, 1, 2], base = plain(r), four = span(4).map(() => { const a = base.slice(); for (const f of vary) a[f] = r.pick(vals(f)); return a; }); if (new Set(four.map(look)).size < 4) return null;
        const turn = i => (i % 4) * 4 + 3 - Math.floor(i / 4), ring = i => [i, turn(i), turn(turn(i)), turn(turn(turn(i)))], home = [0, 1, 2, 5].map(ring), id = i => home.findIndex(l => l.includes(i)), full = span(16).map(i => four[id(i)].slice()), f = r.pick(vary);
        return build(r, level, { truth: /^quarter/, form: 'table', C: 4, full, flaws: spoil(full, span(16), f), waves: home, tint: full.map((_, i) => id(i) + 1), scene: 'turn', path: k => home[id(k)], right: 'It turns like a mill, and nothing changes.', why: 'Turn the board by a quarter and it looks the same. So every piece is there four times.' });
      } },
    { id: 'weave', lv: [4, 6], say: 'Two rows are woven into one: every second piece belongs to the other row.',
      draw(r, level) {
        const f = 3, n = r.pick([10, 11, 12]), kinds = r.pick([['up', 'down'], ['up', 'down'], ['up', 'rest'], ['down', 'rest']]), order = r.shuffle(kinds), s = [r.range(1, 4), r.range(1, 4)], at = (kind, a, k) => kind === 'rest' ? a : (a - 1 + (kind === 'up' ? k : 3 * k)) % 4 + 1, shapes = r.sample(vals(0), 2), base = plain(r), mark = level === 4;
        const full = span(n).map(i => { const a = put(base, f, at(order[i % 2], s[i % 2], i >> 1)); if (mark) a[0] = shapes[i % 2]; else if (level === 6) a[1] = [0, 2, 1][i % 3]; return a; }), one = k => k === 'rest' ? `are always ${W.num[s[order.indexOf('rest')]]}` : `get one ${k === 'up' ? 'more' : 'fewer'} each time`;
        return build(r, level, { truth: /^weave/, form: 'row', C: 5, full, flaws: spoil(full, span(n).slice(1, -1), f), waves: [span(n).filter(i => i % 2 === 0), span(n).filter(i => i % 2)].flatMap(l => l.map(i => [i])), tint: full.map((_, i) => i % 2 ? 2 : 1), tags: full.map((_, i) => i % 2 ? 'B' : 'A'), right: 'Two queues, one door: they take turns.', why: `Two rows are woven into one. The first, third, fifth … ${one(order[0])}, the ones between ${one(order[1])}.` });
      } },
    { id: 'mix', lv: [5, 6], say: 'One row and one column are out of order. The wrong one stands where they cross.',
      draw(r, level) {
        const m = level === 5 ? 3 : r.pick([3, 4]), f = m === 4 ? 0 : r.pick([0, 0, 1, 2]), v = r.sample(vals(f), m), k = m === 4 ? r.pick([1, 3]) : r.range(1, 2), q = r.int(m), base = plain(r), g = [0, 1].find(x => x !== f), w = r.sample(vals(g), 3), side = r.chance(0.5), rows = r.shuffle(span(m));
        const full = span(m * m).map(i => { const a = Math.floor(i / m), b = i % m, p = put(base, f, v[(b + rows[a] * k + q) % m]); if (m === 4) p[1] = r.pick(vals(1)); else if (level === 6) p[g] = w[side ? (b + rows[a] * (3 - k)) % 3 : a]; return p; }), C = m;
        return build(r, level, { truth: /^mixes/, form: 'table', C, full, count: m === 4 ? [1, 0, 1, 1] : [1, 1, 1, 1], flaws: spoil(full, span(m * m), f), waves: chunk(span(m * m), m), tint: k => span(m * m).map(i => i % m === k % m || Math.floor(i / m) === Math.floor(k / m) ? 4 : 0), right: 'The crooked row and the crooked column met right here.', why: `Every row and every column has each ${LOOK[f]} once. One row and one column were wrong, and they cross here.` });
      } },
    { id: 'families', lv: [5, 6], say: 'The groups grow: one, then two, then three, then four. Or they shrink.',
      draw(r, level) {
        const S = r.pick([[1, 2, 3, 4], [4, 3, 2, 1], [3, 4, 5], [5, 4, 3], [2, 3, 4, 5], [5, 4, 3, 2], [1, 2, 3, 4, 5], [5, 4, 3, 2, 1]]), up = S[1] > S[0], f = r.pick([0, 0, 1, 2]), two = r.chance(level === 5 ? 0.35 : 0.6), v = two ? r.sample(f === 0 ? vals(0) : [0, 2], 2) : null, seq = [], groups = []; let was = -1;
        S.forEach((k, i) => { const x = two ? v[i % 2] : r.pick(vals(f).filter(y => y !== was)); was = x; groups.push(span(k).map(q => seq.length + q)); for (let q = 0; q < k; q++) seq.push(x); });
        const base = plain(r), g = level === 6 ? r.pick([0, 1].filter(x => x !== f)) : null, n = seq.length, full = seq.map(x => { const a = put(base, f, x); if (g !== null) a[g] = r.pick(vals(g)); return a; }), home = i => groups.findIndex(l => l.includes(i));
        // one piece at a border goes over to the other group. Mostly not next to the longest group: “the longest one gives a piece away” must not be a rule that finds it
        const over = groups.slice(1).flatMap((l, i) => [[groups[i][groups[i].length - 1], seq[l[0]]], [l[0], seq[groups[i][0]]]]), habit = ([i, x]) => { const m = [], t = seq.slice(); t[i] = x; t.forEach((y, j) => { if (j && y === t[j - 1]) m[m.length - 1].push(j); else m.push([j]); }); const top = Math.max(...m.map(l => l.length)), j = m.findIndex(l => l.length === top), near = [m[j - 1], m[j + 1]].filter(Boolean).sort((a, b) => b.length - a.length)[0]; return (near === m[j + 1] ? m[j][top - 1] : m[j][0]) === i; };
        const stranger = r.chance(S[0] > 4 && S.length > 3 ? 0.65 : 0.25), old = r.chance(0.2), flaws = stranger ? spoil(full, span(n).filter(i => groups[home(i)].length > 2 && groups[home(i)][0] !== i && groups[home(i)][groups[home(i)].length - 1] !== i), f) : over.filter(x => habit(x) === old).map(([i, x]) => [i, put(full[i], f, x)]);
        return build(r, level, { truth: /^(grow|shrink)/, form: 'row', C: r.pick([4, 5]), full, count: [0, 1, 2, 3].map(x => +(x !== g)), flaws, seen: stranger, waves: groups, tint: seq.map((_, i) => home(i) % 4 + 1), tags: seq.map((_, i) => String(groups[home(i)].indexOf(i) + 1)), right: up ? 'Each family has one child more.' : 'Each family has one child less.', why: `First ${S.map(k => W.nums(k)).join(', then ')}: every group is one ${up ? 'longer' : 'shorter'} than the one before.${g === null ? '' : ` The ${LOOK[g]} doesn’t count.`}` });
      } },
    { id: 'fish', lv: [6, 7], say: 'The bigger group swallows the smaller one: it stays what it is and grows by what it ate.',
      draw(r, level) {
        const R = 6, only = span(R).map(i => i * 3 + 2), full = [], base = r.pick([0, 2]), first = r.shuffle([1, 1, 1, 0, 0, 0]);
        for (let i = 0; i < R; i++) { const big = r.pick([2, 2, 3]), s = r.sample(vals(0), 2), fl = level === 7 ? r.sample(vals(1), 2) : [base, base], x = [s[0], fl[0], 2, first[i] ? big : 1], y = [s[1], fl[1], 2, first[i] ? 1 : big], w = first[i] ? x : y; full.push(x, y, [w[0], w[1], 2, big + 1]); }
        const flaws = []; only.forEach((i, k) => { const [w, lose] = first[k] ? [full[i - 2], full[i - 1]] : [full[i - 1], full[i - 2]]; flaws.push([i, put(full[i], 0, lose[0])], [i, put(full[i], 0, lose[0])], [i, put(full[i], 3, w[3])]); if (level === 7) flaws.push([i, put(full[i], 1, lose[1])], [i, put(full[i], 1, lose[1])]); });
        return build(r, level, { truth: /^(wins31|sum)/, form: 'res', C: 3, full, only, flaws, ask: 'One of the results is wrong. Tap it and put it right.', waves: chunk(span(3 * R), 3), tags: full.map((p, i) => i % 3 === 2 ? `${full[i - 2][3]}+${full[i - 1][3]}` : ''), tint: full.map((p, i) => i % 3 < 2 && p[0] === full[i - i % 3 + 2][0] ? 3 : 0), right: 'The big fish ate the small one, every time.', why: 'The bigger group swallows the smaller one. It stays what it is, and it grows by what it ate.' });
      } },
    { id: 'counts', lv: [7, 8], say: 'The number says how many of this shape there have been so far.',
      draw(r, level) {
        const n = r.range(11, 12), sh = vals(0), C = r.pick([4, 5]), had = {}, base = plain(r), full = []; for (let i = 0; i < n; i++) { const s = r.pick(sh.filter(x => (had[x] || 0) < 4)); had[s] = (had[s] || 0) + 1; full.push([s, level === 8 ? r.pick(vals(1)) : base[1], 2, had[s]]); } if (Object.keys(had).length < 4) return null;
        const nth = i => NTH[full[i][3]], kinds = [...new Set(full.map(p => p[0]))];
        return build(r, level, { truth: /^kin0/, form: 'row', C, full, count: [1, +(level === 7), 1, 1], flaws: spoil(full, span(n).slice(1), 3).filter(([i, q]) => q[3] <= Math.max(...full.map(p => p[3]))), waves: kinds.map(s => span(n).filter(i => full[i][0] === s)), tint: full.map(p => kinds.indexOf(p[0]) + 1), tags: full.map(p => ['', '1st', '2nd', '3rd', '4th'][p[3]]), right: k => `The ${nth(k)} ${word(0, full[k][0])} says ${W.num[full[k][3]]}.`, why: k => `Each one says how many of its shape there have been so far. This is the ${nth(k)} ${word(0, full[k][0])}.` });
      } },
    { id: 'president', lv: [7, 8], say: 'In every look the last one goes with the majority. So it may look like nobody.',
      draw(r, level) {
        const R = 6, only = span(R).map(i => i * 4 + 3), full = [], fs = level === 7 ? r.sample([0, 1, 2], 2) : [0, 1, 2], base = plain(r), f = r.pick(fs), odd = {}, [o, x, y] = r.shuffle([0, 1, 2]);      // who is alone with their look, row by row: often enough that nobody can seem to be copied
        let nobody = 0, tries = 0; do { for (const g of fs) odd[g] = r.shuffle(g === f ? [o, o, o, x, x, y] : [0, 0, 1, 1, 2, 2]); nobody = level === 7 ? 6 : span(R).filter(i => new Set(fs.map(g => odd[g][i])).size === 3).length; } while (nobody < 3 && ++tries < 40);
        for (let i = 0; i < R; i++) { const v = span(3).map(() => base.slice()), w = base.slice(); for (const g of fs) { const [a, b] = r.sample(g === 2 ? [0, 2] : vals(g), 2); v.forEach((p, k) => { p[g] = k === odd[g][i] ? b : a; }); w[g] = a; } full.push(...v, w); }
        const flaws = only.filter((_, i) => odd[f][i] === o).map(i => [i, put(full[i], f, full[i - 3 + o][f])]), same = k => [1, 2, 3].some(q => look(full[k - q]) === look(full[k]));
        return build(r, level, { truth: /^most/, form: 'res', C: 4, full, only, flaws, ask: 'One of the results is wrong. Tap it and put it right.', waves: chunk(span(4 * R), 4), tint: k => full.map((q, i) => i < k && i > k - 4 && q[f] === full[k][f] ? 3 : 0), right: k => same(k) ? 'It is what most of them wanted.' : 'What most of them wanted, and nobody looks like it.', why: `Look by look it goes with the majority: it takes the ${names(fs.map(g => LOOK[g]))} that two of the three have.` });
      } },
    { id: 'temper', lv: [7, 8], say: 'Full ones grow, empty ones shrink. The wrong one looks right as long as nobody asks what decides.', law: { id: 'key' }, draw: (r, level) => pairs(r, level, false) },
    { id: 'quiet', lv: [8, 9], say: 'Full or empty jumps to the eye and decides nothing; a quiet look decides.', law: { id: 'key', turned: true }, draw: (r, level) => pairs(r, level, true) },
    { id: 'snail', lv: [8, 9], say: 'The order goes round the edge to the middle, not row by row.',
      draw(r, level) {
        const f = r.pick([0, 1, 2, 3]), p = 3, lap = r.sample(vals(f), p), base = plain(r), g = level === 9 ? r.pick([0, 1].filter(x => x !== f)) : null, order = P.snail(4, 4).map(([a, b]) => a * 4 + b), full = span(16).map(i => { const a = put(base, f, lap[order.indexOf(i) % p]); if (g !== null) a[g] = r.pick(vals(g)); return a; });
        return build(r, level, { truth: /^snail3/, form: 'table', C: 4, full, count: [0, 1, 2, 3].map(x => +(x !== g)), flaws: spoil(full, order.slice(2, -1), f), waves: order.map(i => [i]), tags: full.map((_, i) => String(order.indexOf(i) % p + 1)), scene: 'path', right: 'It curls up like a snail.', why: `Start at the top left and walk round the edge to the middle: ${names(lap.map(v => word(f, v)))}, again and again.${g === null ? '' : ` The ${LOOK[g]} doesn’t count.`}` });
      } },
    { id: 'again', lv: [9, 10], say: 'After a full one the same one has another turn; after an empty one it is the other one’s turn.',
      draw(r, level) {
        const n = level === 9 ? r.range(11, 12) : r.range(12, 13), C = r.pick([4, 5]), two = r.sample(vals(0), 2), u = r.pick([2, 2, 0]), other = level === 9 ? [2 - u] : [2 - u, 1], base = plain(r), full = []; let s = 0;
        for (let i = 0; i < n; i++) { const a = [two[s], r.chance(0.42) ? u : r.pick(other), base[2], 1]; full.push(a); if (a[1] !== u) s = 1 - s; } const turns = full.slice(0, -1).filter(p => p[1] === u).length; if (turns < 4 || turns > 6) return null;
        const inside = span(n).slice(1, -1), flaws = r.chance(0.6) ? spoil(full, inside, 0) : inside.filter(i => full[i][1] === u).flatMap(i => other.map(v => [i, put(full[i], 1, v)]));      // never the other way round: then two fillings would be right
        return build(r, level, { truth: /^again/, form: 'row', C, full, flaws, tags: full.map((_, i) => i && full[i - 1][1] === u ? 'again' : ''), tint: full.map(p => two.indexOf(p[0]) + 1), right: `${cap(ones(1, u))} may play again, as in a board game.`, why: `After ${P.A(1, u)} the same shape comes again. After any other it is the other shape’s turn.` });
      } },
    { id: 'strides', lv: [9, 10], say: 'Small ones take one step, big ones take two.', law: { id: 'key', holds: [1, 0, 1, 0], breaks: { 1: 'Every small one does the same.', 3: 'No lamp here.' } },
      draw(r, level) {
        const n = level === 9 ? r.range(10, 11) : r.range(11, 13), C = 5, base = plain(r), full = [], far = level === 9 || r.chance(0.6) ? 2 : 0; let v = r.range(1, 4);
        for (let i = 0; i < n; i++) { const z = r.chance(0.36) ? far : 2 - far; full.push([base[0], base[1], z, v]); v = (v - 1 + (z === far ? 2 : 1)) % 4 + 1; } const long = full.slice(0, -1).filter(p => p[2] === far).length; if (long < 3 || long > 4) return null;
        const inner = span(n).slice(1, -1), flaws = r.chance(0.7) ? spoil(full, inner, 3) : inner.map(i => [i, put(full[i], 2, 2 - full[i][2])]), big = ones(2, far), small = ones(2, 2 - far);
        return build(r, level, { truth: /^sets/, form: 'row', C, full, flaws, door: q => q.id === 'chain1', law: {}, tags: full.map((p, i) => i < n - 1 ? p[2] === far ? '+2' : '+1' : ''), tint: full.map(p => p[2] === far ? 2 : 0), right: far ? 'Big ones take big steps.' : 'Small ones are in a hurry.', why: `After ${P.A(2, 2 - far)} there is one more, after ${P.A(2, far)} two more. After four it starts again at one.`.replace(big + small, '') });
      } },
    { id: 'reverse', lv: [10, 12], say: 'It goes up or down one by one, and every big one turns it round.',
      draw(r, level) {
        const n = level === 10 ? r.range(11, 12) : r.range(12, 14), C = 5, t = level === 12 && r.chance(0.5) ? 0 : 2, base = plain(r), full = []; let v = r.range(1, 4), d = v === 4 ? -1 : v === 1 ? 1 : r.pick([1, -1]), inner = 0;
        for (let i = 0; i < n; i++) { const must = v + d > 4 || v + d < 1, z = i && (must || r.chance(0.3)) ? t : 2 - t; if (z === t && !must) inner++; full.push([level === 12 ? r.pick(vals(0)) : base[0], base[1], z, v]); if (z === t) d = -d; v += d; } if (inner < 2) return null;
        const mid = span(n).slice(2, -1), flaws = r.chance(0.5) ? spoil(full, mid, 3) : mid.filter(i => full[i][2] === t).map(i => [i, put(full[i], 2, 2 - t)]), up = i => full[i + 1] ? full[i + 1][3] > full[i][3] : null;
        return build(r, level, { truth: /^turn/, form: 'row', C, full, count: [+(level < 12), 1, 1, 1], flaws, tags: full.map((_, i) => up(i) === null ? '' : up(i) ? '↑' : '↓'), tint: full.map(p => p[2] === t ? 2 : 0), right: `${cap(ones(2, t))} turn it round, like a U-turn.`, why: `It goes up or down, one at a time. Every ${word(2, t)} one turns it round, and nobody else does.${level === 12 ? ' The shape doesn’t count.' : ''}` });
      } },
    { id: 'around', lv: [10, 12], say: 'Each number counts the full ones that touch it. Several numbers look wrong, and one filling is.',
      draw(r, level) {
        const [R, C] = level === 12 ? [4, 4] : r.pick([[3, 4], [4, 3]]), n = R * C, base = plain(r), near = P.board({ form: 'table', t: span(n), C }).near, ink = span(n).map(() => r.chance(0.5) ? 2 : 0), num = near.map(l => l.filter(j => ink[j] === 2).length); if (num.includes(0)) return null;
        const full = span(n).map(i => [level === 12 ? r.pick(vals(0)) : base[0], ink[i], 2, num[i]]), wrongInk = near.map((l, i) => [i, put(full[i], 1, 0)]).filter(([i]) => ink[i] === 2 && near[i].length > 2), wrongNum = spoil(full, span(n), 3, (i, v) => Math.abs(v - num[i]) === 1), byInk = level > 10 && r.chance(level === 11 ? 0.7 : 0.85);
        return build(r, level, { truth: /^around1/, form: 'table', C, full, count: [+(level < 12), 1, 1, 1], flaws: byInk ? wrongInk : wrongNum, waves: span(n).map(i => [i]), tint: full.map(p => p[1] === 2 ? 4 : 0), scene: 'edges', right: k => byInk ? `${cap(W.nums(near[k].length))} numbers looked wrong. They all touch this one.` : num[k] === 1 ? 'Only one full one touches it, so it says one.' : `${cap(W.nums(num[k]))} full ones touch it, so it says ${W.nums(num[k])}.`, why: `Each number says how many full ones touch it: left, right, above and below.${level === 12 ? ' The shape doesn’t count.' : ''}` });
      } },
    { id: 'wall', lv: [11, 12], say: 'Every brick looks at the two it stands on: alike or different.',
      draw(r, level) {
        const rows = level === 11 ? [2, 3, 4, 5] : [1, 2, 3, 4, 5], n = TR.sum(rows), B = P.board({ form: 'wall', rows, t: span(n), C: 5 }), base = plain(r), three = level === 12 && r.chance(0.6), f = three ? r.pick([0, 1]) : 1, v = three ? r.sample(vals(f), 3) : r.shuffle([0, 2]), val = new Array(n);
        for (const i of B.up) { const b = B.below[i]; val[i] = !b ? r.pick(v) : val[b[0]] === val[b[1]] ? three ? val[b[0]] : v[0] : three ? v.find(x => x !== val[b[0]] && x !== val[b[1]]) : v[1]; }
        const g = level === 12 && !three ? 0 : null, both = r.sample(vals(0), 2), full = val.map(x => { const a = put(base, f, x); if (g !== null) a[g] = r.pick(both); return a; }), over = i => span(n).filter(j => B.below[j] && B.below[j].includes(i)).length, name = x => f ? word(1, x) : P.A(0, x);
        return build(r, level, { truth: /^(below|third)/, form: 'wall', C: 5, rows, full, count: [0, 1, 2, 3].map(x => +(x !== g)), flaws: spoil(full, span(n).filter(i => over(i) > 1 || (over(i) && B.below[i])), f), waves: rows.map((_, k) => span(n).filter(i => B.row[i] === rows.length - 1 - k)), tags: val.map((_, i) => B.below[i] ? val[B.below[i][0]] === val[B.below[i][1]] ? '=' : '≠' : ''),
          right: three ? 'Two alike carry the same, two different ones carry the third.' : `Two alike carry ${an(word(1, v[0]))} one, two different ones ${an(word(1, v[1]))} one.`, why: three ? `Every brick looks at the two it stands on. Two alike: the same again. Two different ones: the third ${LOOK[f]}.` : `Every brick looks at the two it stands on. Two alike make it ${name(v[0])}, two different ones make it ${name(v[1])}.${g === null ? '' : ' The shape doesn’t count.'}` });
      } }
  );
  for (const i of P.ideas) if (STILL[i.id]) i.still = STILL[i.id];
})();
