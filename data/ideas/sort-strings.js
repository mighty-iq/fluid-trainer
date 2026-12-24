/* Ideas for In or out, with beads. `say` is what there is to find. Up to height 6 four new rows are sorted, from height 7 on a row is built (`lock`).
   Every rule is about where beads stand: what a figure can't show. No idea here trains a rule that In or out keeps back for measuring (data/ideas/sort.js, held: true): tests/sort-strings.test.mjs compares them.
   build() is the checker: it chooses the shown rows so that no rule as light as the true one (or up to half a step heavier) fits them all and says something else. */
(function () {
  'use strict';
  const TR = globalThis.TR, S = TR.worlds.strings, Y = S.yes, P = TR.places['sort.strings'], cap = S.cap, name = S.name, names = S.names, an = S.an, num = S.num;
  const many = (n, f) => Array.from({ length: n }, (_, i) => f(i)), set = (c, i, k) => c.slice(0, i) + k + c.slice(i + 1), kinds = (r, n) => r.sample(S.kinds, n), rev = c => [...c].reverse().join('');
  /** The row on the board that looks most like this one: a player without a rule goes by that. */
  function nearest(c, shown, truth) {
    let top = -1, vote = 0; shown.forEach((x, k) => { let s = 0; const n = Math.max(c.length, x.length); for (let i = 0; i < n; i++) if (c[i] === x[i]) s++; s /= n; if (s > top + 1e-9) { top = s; vote = truth[k] ? 1 : -1; } else if (Math.abs(s - top) < 1e-9) vote += truth[k] ? 1 : -1; }); return vote >= 0;
  }

  /** A row built blindly, then a change made blindly: how often is that right? Counted over all rows there are, once per shape of rule (the names of the kinds don't matter). stuck: some row that goes in can't be turned with one change. */
  const LUCK = {}, blanks = (ks, n, lock, b) => { let rows = ['']; for (let i = 0; i < n; i++) { const k = lock.indexOf(i); rows = rows.flatMap(c => k >= 0 ? [c + b[k]] : ks.map(x => c + x)); } return rows; };
  function luck(rule, ks, n, lock, b) {
    const as = {}; ks.filter(k => S.kinds.includes(k)).forEach((k, i) => { as[k] = S.kinds[i]; }); const to = x => as[x] || x, R = rule.map(to), K = ks.map(to), B = b.map(to), id = JSON.stringify([R, K, n, lock, B]); if (LUCK[id]) return LUCK[id];
    const rows = blanks(K, n, lock, B), inside = new Set(rows.filter(c => Y.fits(R, c))); let hit = 0, out = 0, all = 0, stuck = false;
    for (const c of inside) { hit++; let z = 0; for (let i = 0; i < n; i++) if (!lock.includes(i)) for (const k of K) if (k !== c[i]) { all++; if (!inside.has(set(c, i, k))) z++; } out += z; if (!z) stuck = true; }
    return LUCK[id] = { blind: hit ? hit / rows.length * out / all : 1, stuck: stuck || !hit };
  }

  /** o: { rule, ks: the kinds in this puzzle, ns: how long rows are, ins, outs: functions that make rows of a kind that should be seen, ok: a row that may turn up at all, fine: the same for the player's row, if it may be freer there, doors: rules that are half of the truth: they come first when the wrong door is chosen,
          see: how many of the first functions in and out have to be on the board, near: readings close to the thought: the board has to speak against every one of them, or they say the same, any: makes a row without any aim, len: the length of the row that is built (the longest), fixed: how many beads are fixed (2), fix, free: a kind that is one of them, or never is, idle: filling up without a thought may go in, because it is the rule itself, right, why } */
  function build(r, level, o) {
    const rule = o.rule, goes = c => Y.fits(rule, c), form = level > 6, room = { 1: level < 4 ? 3 : 4, 0: level < 3 ? 3 : 4 }, ks = o.ks.join(''), ns = [].concat(o.ns), any = o.any || (() => many(r.pick(ns), () => r.pick(o.ks)).join('')), ok = c => c && c.length >= Math.min(...ns) && c.length <= Math.max(...ns) && (!o.ok || o.ok(c));
    const seen = new Set(), pool = { 1: [], 0: [] }, take = (fn, want, tries) => { for (let i = 0; i < tries; i++) { const c = fn(); if (!ok(c) || goes(c) !== want || seen.has(c)) continue; seen.add(c); pool[+want].push(c); return true; } return false; };
    const inFns = o.ins || [any], outFns = o.outs || [any], turn = c => { const i = r.int(c.length); return set(c, i, r.pick(o.ks)); }, first = { 1: [], 0: [] };
    for (const [l, t] of [[inFns, 1], [outFns, 0]]) l.forEach((fn, i) => { if (take(fn, !!t, 60) && first[t].length === i) first[t].push(pool[t][pool[t].length - 1]); });
    for (let i = 0; i < 14; i++) { take(i % 3 ? inFns[i % inFns.length] : any, true, 60); take(i % 3 ? outFns[i % outFns.length] : any, false, 40); }
    for (let i = 0; i < 10 && pool[1].length; i++) { take(() => turn(r.pick(pool[1])), false, 20); take(() => turn(r.pick(pool[1])), true, 20); }      // near misses: one bead changed
    const news = form ? 0 : 3; if (pool[1].length < room[1] + news || pool[0].length < room[0] + news) return null;
    const own = Y.weight(rule), lim = own + 0.5, id = JSON.stringify(rule), shown = [], lib = Y.library([...ks].sort(), ns), near = (o.near || []).map(Y.entry), must = lib.filter(q => q.w <= lim && q.key !== id).concat(near);
    const add = c => { const t = goes(c); shown.push(c); room[+t]--; pool[+t].splice(pool[+t].indexOf(c), 1); };      // what the explanation speaks about has to be seen: `see`, so many of the first ones in and out
    for (const t of [1, 0]) { const m = (o.see || [1, 1])[t ? 0 : 1]; if (first[t].length < m) return null; for (const c of first[t].slice(0, m)) add(c); }
    // every rule that could be meant instead; two rules that never differ here are one rule
    const all = pool[1].concat(pool[0], many(14, any).filter(ok)), truth = all.map(goes), side0 = shown.map(goes); let alive = [];
    for (const q of form ? must : must.concat(lib.filter(q => q.w > lim && q.w <= own + 2 && !q.odd))) { let k = 0; while (k < shown.length && !!q.t(shown[k]) === side0[k]) k++; if (k < shown.length) continue; const says = all.map(c => !!q.t(c)); if (says.some((s, i) => s !== truth[i])) alive.push({ q, says, light: q.w <= lim || near.includes(q) }); }
    const index = new Map(all.map((c, i) => [c, i]));
    while (room[1] + room[0] > 0) {      // the row that speaks against most of them comes next
      let best = null, top = -1; for (const t of [1, 0]) if (room[t]) for (const c of pool[t]) { const i = index.get(c); let k = r() * 0.3 + room[t] * 0.01; for (const a of alive) if (a.says[i] !== !!t) k += a.light ? 1 : 0.2; if (k > top) { top = k; best = c; } }
      if (!best) return null; const i = index.get(best); alive = alive.filter(a => a.says[i] === truth[i]); add(best);
    }
    if (alive.some(a => a.light)) return null; alive = alive.map(a => a.q);
    const open = form ? must.filter(q => shown.every((c, i) => !!q.t(c) === goes(c))) : [];                          // what no row on the board refutes
    // the lazy rule: the light one that is true of most rows. The rows that speak against it don't come first
    const side = shown.map(goes), half = (o.doors || []).map(x => { const key = JSON.stringify(x); return lib.find(q => q.key === key); }).filter(q => q && shown.some((c, i) => !!q.t(c) !== side[i])), rank = q => shown.reduce((n, c, i) => n + (!!q.t(c) === side[i]), 0), lazy = half.sort((a, b) => rank(b) - rank(a)).concat(lib.filter(q => q.w <= Math.min(2.5, own) && !q.odd && !Y.held(q.r)).map(q => ({ q, n: rank(q) })).filter(x => x.n < shown.length).sort((a, b) => b.n - a.n || a.q.w - b.q.w).slice(0, 10).map(x => x.q));
    const order = (l, t, q) => { const x = r.shuffle(l); if (q && x.length > 2 && !!q.t(x[0]) !== t) { const j = x.findIndex(c => !!q.t(c) === t); if (j > 0) [x[0], x[j]] = [x[j], x[0]]; } return x; };
    const d = { rule, ins: shown.filter(goes), outs: shown.filter(c => !goes(c)), n: Math.max(...ns), keys: S.kinds.concat('(', ')').filter(k => o.ks.includes(k)).join(''), door: null, right: o.right, why: o.why };
    const part = form ? craft(r, d, o, shown, lazy, open) : sorting(r, d, o, shown, side, pool, lazy, alive, level); if (!part) return null;
    d.ins = order(d.ins, true, part.q); d.outs = order(d.outs, false, part.q); d.door = part.q.r;
    const item = { ask: form ? 'Build one that goes in. Then change one bead and it stays out.' : 'Where do the four new ones go?', data: d, answer: part.answer, trap: { move: 'fits', answer: part.trap } };
    return P.reason(item, part.trap).end === 'breaks' ? item : null;      // some heavier rule may fit every row and still go through the wrong door: then it isn't wrong enough
  }

  /** Four new rows. They are chosen so that the lazy rule sorts at least one of them wrong, and from height 4 on also a player who goes by likeness. */
  function sorting(r, d, o, shown, side, pool, lazy, alive, level) {
    const goes = c => Y.fits(d.rule, c), want = r.shuffle(r.pick([[1, 0, 0, 0], [1, 1, 0, 0], [1, 1, 0, 0], [1, 1, 0, 0], [1, 1, 1, 0]])), news = [], bad = (q, c) => !!q.t(c) !== goes(c), like = c => nearest(c, shown, side) !== goes(c);
    for (const t of [1, 0]) { const c = pool[t].filter(x => alive.every(q => q.odd || !bad(q, x))); if (c.length < want.filter(x => x === t).length) return null; pool[t] = c; }
    const need = lazy.slice(0, 4); let fooled = level < 4;
    for (const t of want) {
      let best = null, top = -1; for (const c of pool[t]) { let k = r() * 1.2; need.forEach((q, i) => { if (!news.some(x => bad(q, x)) && bad(q, c)) k += 2 - i * 0.3; }); if (!fooled && like(c)) k += 2.5; if (k > top) { top = k; best = c; } }
      if (!best) return null; news.push(best); pool[t].splice(pool[t].indexOf(best), 1); if (like(best)) fooled = true;
    }
    const answer = news.map(c => +goes(c)), q = lazy.find(x => news.some(c => bad(x, c))); if (!q || !fooled || news.every(c => !bad(lazy[0], c))) return null;
    d.news = news; return { answer, q, trap: news.map(c => +!!q.t(c)) };
  }

  /** A row to build. Two or three different beads are fixed, in such a way that no row on the board can simply be copied, and that filling up without a thought (all like one of them, each like the nearest) doesn't go in. */
  function craft(r, d, o, shown, lazy, open) {
    const goes = c => Y.fits(d.rule, c), n = o.len || d.n, ks = [...d.keys], good = o.fine || o.ok || (() => true), tried = [], filled = (l, f) => many(n, i => l.includes(i) ? null : f(i)), idle = (l, b) => b.map(k => () => k).concat(i => b[many(l.length, j => j).sort((x, y) => Math.abs(l[x] - i) - Math.abs(l[y] - i))[0]]).some(f => goes(filled(l, f).map((k, i) => k === null ? b[l.indexOf(i)] : k).join('')));
    for (let k = 0; k < 30 && tried.length < 12; k++) { const m = o.fixed || 2, lock = r.sample(many(n, i => i), m).sort((a, b) => a - b), b = r.sample(ks, m); if (o.fix && !b.includes(o.fix) || o.free && b.includes(o.free) || !o.idle && idle(lock, b)) continue; tried.push({ lock, b, s: shown.filter(c => goes(c) && c.length === n && lock.every((i, j) => c[i] === b[j])).length + r() * 0.5 }); }
    const best = tried.sort((x, y) => x.s - y.s).slice(0, 6).find(x => { const L = luck(d.rule, o.ks, n, x.lock, x.b); return x.s < 1 && !L.stuck && L.blind <= 0.125; }); if (!best) return null;
    const lock = best.lock, free = many(n, i => i).filter(i => !lock.includes(i)), blank = () => many(n, i => lock.includes(i) ? best.b[lock.indexOf(i)] : r.pick(ks)).join(''), steps = c => free.flatMap(j => ks.filter(k => k !== c[j]).map(k => set(c, j, k))).filter(good);
    if (open.length) { const rows = blanks(ks, n, lock, best.b); if (open.some(q => rows.some(c => !!q.t(c) !== goes(c)))) return null; }      // what the board leaves open must not make a difference for any row the player can build
    // the row at the start stays out, and few single changes lead in: otherwise “change something and take it back” would do
    let start = null; for (let k = 0; k < 30 && !(start && start.x <= 0.1); k++) { const c = blank(); if (!good(c) || goes(c)) continue; const one = steps(c), l = one.filter(goes), x = l.length / one.length; if (start && x >= start.x) continue; const to = l.length ? r.pick(l) : r.shuffle(one).slice(0, 14).flatMap(y => steps(y)).find(goes); if (to) start = { x, c, to }; } if (!start || start.x > 0.2) return null;
    const card = start.c, a = start.to, b = r.pick(steps(a).filter(c => !goes(c)));
    // the wrong door: what the lazy rule would build, near what stands on the row already
    for (const q of lazy) { const says = c => !!q.t(c), l = steps(card), two = l.flatMap(c => steps(c)); for (const wrong of [true, false]) { const x = [card].concat(l, two).find(c => says(c) && goes(c) !== wrong && c !== card); if (!x) continue; const y = steps(x).find(c => !says(c) && (wrong || goes(c))); if (y) { d.lock = lock; d.card = card; return { answer: [a, b], q, trap: [x, y] }; } } }
    return null;
  }

  /* ---------- the ideas ---------- */
  /** How many kinds there are must not give the idea away: 3 to 5, whatever the idea. High up two of them may be brackets, although nothing is opened or closed. */
  const mixed = (r, level, lo) => { const l = kinds(r, r.range(lo || 3, 5)); if (level > 9 && r.chance(0.3)) { l.splice(-2, 2, '(', ')'); return l; } return l; };
  const fill = (r, l, n) => many(n, () => r.pick(l)).join(''), but = (l, ...x) => l.filter(k => !x.includes(k)), runs = c => S.runs(c), count = (c, k) => S.count(c, k), cut = (r, n, k) => { const l = many(k - 1, () => 1); let left = n - k + 1; const out = l.map(() => { const x = r.int(left); left -= x; return 1 + x; }); return out.concat(left); };
  P.ideas.push(
    { id: 'start', lv: [1, 2], say: 'It begins with one kind. What comes after it doesn’t count.',
      draw(r, level) {
        const ks = kinds(r, level === 1 ? 3 : 4), k = ks[0], rest = but(ks, k), n = () => r.range(2, level === 1 ? 4 : 5);
        return build(r, level, { rule: ['begins', k], ks, ns: level === 1 ? [2, 3, 4] : [2, 3, 4, 5], ins: [() => k + fill(r, rest, n() - 1), () => k + fill(r, ks, n() - 1), () => k + fill(r, ks, n() - 2) + k], outs: [() => { const c = r.pick(rest) + fill(r, ks, n() - 1); return c.includes(k) ? c : null; }, () => r.pick(rest) + k + fill(r, ks, n() - 2), () => fill(r, rest, n())],
          doors: [['has', k]], near: [['early', k, 2], ['front', k], ['noend', k], ['half', k], ['exact', k, 1]], right: `${cap(an(k))} goes first. Who follows doesn’t matter.`, why: `Every row that is in begins with ${an(k)}. What comes after it doesn’t count.` });
      } },
    { id: 'rainbow', lv: [1, 3], say: 'No kind comes twice, wherever the two stand.',
      draw(r, level) {
        const ks = kinds(r, level === 1 ? 4 : 5), top = level < 3 ? 4 : 5, twice = (far, m) => { const l = r.sample(ks, m - 1), i = far ? r.int(l.length - 1) : r.int(l.length), k = l[i]; l.splice(far ? r.range(i + 2, l.length) : i, 0, k); return l.join(''); };
        return build(r, level, { rule: ['once'], ks, ns: many(top - 1, i => i + 2), see: [1, 2], ins: [() => r.sample(ks, 3).join(''), () => r.sample(ks, 2).join(''), () => r.sample(ks, 4).join(''), () => r.sample(ks, Math.min(top, ks.length)).join('')], outs: [() => twice(true, r.range(3, top)), () => twice(false, r.range(2, top)), () => { const c = r.sample(ks, 3).join(''); return c + c[1]; }, () => { const [a, b, x] = r.sample(ks, 3); return a + b + a + (r.chance(0.5) ? x : ''); }],
          doors: [['calm'], ['unlike']], near: [['firstonly'], ['lastonly'], ['twiceonce'], ['morekinds', 3], ['short', 3], ['unlike'], ['calm']], right: 'One of each, like a rainbow. Nothing twice.', why: 'No kind comes twice in a row that is in. Twice side by side or twice far apart: both stay out.' });
      } },
    { id: 'guarded', lv: [2, 4], say: 'One kind has its guards: another kind on each side of it. One guard is not enough.',
      draw(r, level) {
        const [s, g, ...rest] = kinds(r, level === 2 ? 3 : 4), ks = [s, g, ...rest], pad = m => fill(r, but(ks, s), r.int(m + 1)), most = level < 4 ? 5 : 6, x = () => r.pick(rest);
        return build(r, level, { rule: ['guard', s, g], ks, ns: many(most - 1, i => i + 2), ok: c => count(c, s) === 1 || level > 3 && count(c, s) === 2, ins: [() => pad(1) + g + s + g + pad(2), () => g + s + g, () => pad(2) + g + s + g + pad(1), ...(level > 3 ? [() => g + s + g + s + g, () => pad(1) + g + s + g + s + g] : [])], outs: [() => pad(1) + g + s + x() + pad(1), () => pad(1) + x() + s + g + pad(1), () => s + g + g + pad(1), () => { const q = x(); return pad(1) + q + s + q + pad(1); }, () => g + x() + s + x() + g, () => { const q = x(); return g + q + s + q + g; }],
          doors: [['near', s, g], ['least', g, 2]], near: [['before', s, g], ['after', s, g], ['near', s, g], ['not', 'edge', s], ['twinside', s], ['flank', s, g], ['least', g, 2]], right: 'Well guarded, on both sides.', why: `Every ${name(s)} has ${an(g)} on its left and ${an(g)} on its right. One guard is not enough.` });
      } },
    { id: 'block', lv: [3, 5], say: 'All of one kind stand together; one alone is fine, too.',
      draw(r, level) {
        const ks = kinds(r, level === 3 ? 3 : 4), k = ks[0], rest = but(ks, k), top = level === 3 ? 4 : 5, m = () => r.range(2, 3), side = (a, b) => fill(r, rest, r.range(a, b));
        return build(r, level, { rule: ['block', k], ks, ns: many(top - 1, i => i + 2), see: [2, 1], ok: c => c.includes(k), ins: [() => side(0, 1) + k.repeat(m()) + side(0, 1), () => side(1, 2) + k + side(0, 2), () => { const x = r.pick(rest); return x + k + x + side(0, 1); }, () => k.repeat(m()) + side(0, 2), () => side(1, 2) + k.repeat(2)], outs: [() => side(0, 1) + k + side(1, 2) + k, () => k + side(1, 1) + k + k, () => k + k + side(1, 1) + k, () => side(1, 1) + k + side(1, 1) + k, () => k + side(1, 1) + k + side(1, 1)],
          doors: [['twin', k], ['exact', k, 1]], near: [['not', 'bothends', k], ['unlike'], ['edge', k], ['not', 'edge', k], ['nosingle', k], ['nosandwich'], ['blocks'], ['few', k, 2], ['exact', k, 1], ['twin', k]], right: `The ${names(k)} hold hands, all of them.`, why: `All ${names(k)} stand together. One alone is fine, too, but no other bead may stand between them.` });
      } },
    { id: 'mirror', lv: [4, 6], say: 'It reads the same from both ends. Alike ends alone are not enough.',
      draw(r, level) {
        const ks = kinds(r, level === 4 ? 3 : 4), top = level === 4 ? 5 : 6, mir = n => { const h = fill(r, ks, n >> 1); return h + (n % 2 ? r.pick(ks) : '') + rev(h); }, off = (n, i) => { const c = mir(n); return set(c, i, r.pick(but(ks, c[i]))); };
        return build(r, level, { rule: ['mirror'], ks, ns: many(top - 1, i => i + 2), any: () => r.chance(0.5) ? mir(r.range(2, top)) : fill(r, ks, r.range(2, top)), ins: [() => mir(4), () => mir(5), () => mir(r.range(2, top)), () => { const c = mir(5); return S.kindsOf([...c]).length > 2 ? c : null; }], outs: [() => off(4, 1), () => off(5, 1), () => { const n = r.range(3, top), h = fill(r, ks, n); return h[0] !== h[n - 1] ? h : null; }, () => { const c = r.shuffle([...mir(r.pick([4, 5, top]))]).join(''); return c; }, () => off(top, top === 6 ? 2 : 1)],
          doors: [['alike']], near: [['outer2'], ['midpair'], ['paired'], ['slipor'], ['fewkinds', 2], ['firstagain'], ['alike']], right: 'The same from both ends, like the word “noon”.', why: 'It reads the same from both ends, like the word “noon”. Alike ends are not enough.' });
      } },
    { id: 'fromend', lv: [4, 6], say: 'What counts is the second one from the end, however long the row is; or the third.', set: (r, level) => ({ i: level === 6 && r.chance(0.5) ? 2 : 1 }),
      draw(r, level, { i }) {
        const ks = kinds(r, level === 4 ? 3 : 4), k = ks[0], rest = but(ks, k), top = level === 4 ? 5 : 6, low = i + 1, put = (n, good, front, last) => { let c = fill(r, ks, n); c = set(c, n - 1 - i, good ? k : r.pick(rest)); if (front !== undefined && n - 1 - i !== i && i < n) c = set(c, i, front ? k : r.pick(rest)); if (last) c = set(c, n - 1, k); return c; };
        return build(r, level, { rule: ['atend', i, k], ks, ns: many(top - i, j => j + low), see: [2, 1], ins: [() => put(r.range(top - 1, top), true, false), () => put(r.range(low, top - 2), true, false), () => put(r.range(low, top), true, undefined, true), () => put(2 * i + 1, true)], outs: [() => put(r.range(top - 1, top), false, true), () => put(r.range(low, top), false, undefined, true), () => put(r.range(i + 2, top), false, true), () => { const c = put(r.range(low, top), false); return c.includes(k) ? c : null; }],
          doors: [['at', i, k], ['has', k]], near: [['at', i, k], ['has', k], ['late', k, i + 1], ['late', k, 2], ['half2', k], ['lastat', i, k], ['noend', k]].concat(i > 1 ? [['atend', 1, k]] : [['ends', k]], top > i + 2 ? [['atend', i + 1, k]] : []), right: `${cap(S.nth(i + 1))} from the end, however long the row is.`, why: `Count from the end: the ${S.nth(i + 1)} one is always ${an(k)}. Which place that is from the front doesn’t count.` });
      } },
    { id: 'followed', lv: [6, 8], say: 'Every bead of one kind has another kind right after it. A row without that kind goes in, too.', set: (r, level) => ({ back: level > 6 && r.chance(0.5) }),
      draw(r, level, { back }) {
        const [a, b, ...rest] = level < 7 ? kinds(r, 3) : mixed(r, level), ks = [a, b, ...rest], other = but(ks, a), free = (m, n) => fill(r, other, r.range(m, n)), w = c => back ? rev(c) : c, x = () => r.pick(rest), e = back ? -1 : 1;
        return build(r, level, { rule: [back ? 'before' : 'after', a, b], ks, ns: [2, 3, 4, 5, 6], len: 6, see: [2, 1], ins: [() => w(free(0, 1) + a + b + free(0, 2)), () => free(2, 4), () => w(a + b + free(0, 1) + a + b), () => w(free(0, 1) + a + b + x() + b)], outs: [() => w(free(0, 1) + a + b + free(0, 1) + a), () => w(free(0, 2) + a + x() + free(0, 1)), () => w(a + x() + free(0, 1) + a + b), () => w(free(0, 1) + a + a + b), () => w(a + x() + b), () => w(a + b + free(0, 1) + a + x()), () => w(b + a + x())], fix: a,
          doors: [['next', back ? b : a, back ? a : b], ['has', a]], near: [['couple', a, b, e], ['near', a, b], ['next', back ? b : a, back ? a : b], ['not', 'more', a, b], ['firsthas', a, b, e], ['lasthas', a, b, e], ['needs', a, b], ['somewhere', a, b, e], [back ? 'nobegin' : 'noend', a], ['feud', a]],
          right: back ? `${cap(an(a))} never goes without ${an(b)} before it.` : `${cap(an(a))} never goes without ${an(b)} behind it.`, why: `Every ${name(a)} has ${an(b)} right ${back ? 'before' : 'after'} it. A row without ${an(a)} is in, too.` });
      } },
    { id: 'gap', lv: [6, 8], say: 'So many beads stand between the two of a kind: always the same distance.', set: r => ({ g: r.pick([1, 2, 2, 3]) }),
      draw(r, level, { g }) {
        const ks = level < 7 ? kinds(r, r.range(3, 4)) : mixed(r, level), k = ks[0], rest = but(ks, k), pair = (m, a, b, one) => fill(r, rest, r.range(0, a)) + k + (one ? r.pick(rest).repeat(m) : fill(r, rest, m)) + k + fill(r, rest, r.range(0, b)), near = r.shuffle([0, 1, 2, 3, 4].filter(m => m !== g && m + 2 <= 6)), T = num(g), motley = () => { const c = pair(g, 1, 0); return new Set(c.replace(new RegExp(k === '*' || k === '^' ? '\\' + k : k, 'g'), '')).size > 1 ? c : null; };
        return build(r, level, { rule: ['gap', k, g], ks, ns: [2, 3, 4, 5, 6], len: 6, ok: c => count(c, k) > 0 && count(c, k) < 3, ins: [motley, () => pair(g, 0, 1), () => pair(g, 6 - g - 2, 0), () => pair(g, 0, 0)], outs: near.map(m => () => pair(m, Math.max(0, 4 - m), 1)).concat([g - 1, g + 1].filter(m => m > 0 && m < 5).map(m => () => pair(m, 1, 1, true)), () => { const c = fill(r, rest, r.range(2, 5)); return set(c, r.int(c.length), k); }), fix: k,
          doors: [['exact', k, 2], ['least', k, 2]], near: [['gapsame', k], ['gapin', k, 1, 2], ['gapin', k, 1, 3], ['gapin', k, 2, 3], ['wide', k, g], ['close', k, g], ['gapin', k, 0, g], ['gapout', k], ['gaprest', k, g], ['gapfirst', k], ['exact', k, 2]], right: 'Always the same distance.', why: `There are two ${names(k)}, and exactly ${T} ${g > 1 ? 'beads stand' : 'bead stands'} between them. Nearer or further apart stays out.` });
      } },
    { id: 'friends', lv: [7, 9], say: 'Every kind stands together: once another kind has begun, the first one never comes again.',
      draw(r, level) {
        const ks = mixed(r, level), group = (n, m) => { const l = r.sample(ks, m); return cut(r, n, m).map((x, i) => l[i].repeat(x)).join(''); }, [A, B, C] = r.sample(ks, 3), z = () => r.sample(ks, 3);
        return build(r, level, { rule: ['blocks'], ks, ns: [3, 4, 5, 6], len: 6, idle: true, any: () => r.chance(0.5) ? group(r.range(3, 6), r.range(1, 3)) : fill(r, ks, r.range(3, 6)), ins: [() => group(5, 3), () => A + B + C, () => group(r.range(4, 6), 2), () => group(r.range(4, 6), 3), () => ks.length > 3 ? group(6, 4) : group(6, 3)], outs: [() => { const [a, b, c] = z(); return a + b.repeat(r.range(1, 2)) + c + b; }, () => { const [a, b, c] = z(); return a + b + a + c.repeat(r.range(1, 2)); }, () => { const [a, b, c] = z(); return a + b + c + a.repeat(r.range(1, 2)); }, () => { const [a, b, c] = z(); return a + b + c + b + c; }, () => { const [a, b] = z(); return a + a + b + a; }, () => { const [a, b, c] = z(); return a + b + b + c + b; }, () => { const [a, b, c] = z(); return a + b + c.repeat(2) + a + c; }], 
          doors: [['unlike'], ['touch'], ['calm']], near: [['firstkind'], ['lastkind'], ['nosandwich'], ['tornonce'], ['runs', 3], ['fewruns', 3], ['unlike'], ['touch'], ['fewkinds', 3]], right: 'Friends stand together, every kind of them.', why: 'Every kind stands together. Once another kind has begun, the one before it doesn’t come again.' });
      } },
    { id: 'chain', lv: [7, 9], say: 'What counts is the longest run, not how many there are in all.',
      draw(r, level) {
        const ks = mixed(r, level), k = ks[0], rest = but(ks, k), x = () => r.pick(rest), pad = m => fill(r, rest, r.int(m + 1)), n = () => r.range(4, 6);
        return build(r, level, { rule: ['longest', k], ks, ns: [3, 4, 5, 6], len: 6, see: [1, 2], ok: c => runs(c).some(q => q.n > 1), any: () => { let c = ''; const m = n(); while (c.length < m) c += r.pick(ks).repeat(r.pick([1, 1, 2, 2, 3])); return c.slice(0, m); },
          ins: [() => { const a = x(), b = x(); return r.shuffle([k + k, a, b]).join(r.pick(['', x()])); }, () => { const a = x(); return a + x() + k + k + a; }, () => pad(1) + k + k + k + fill(r, rest, r.range(0, 2)), () => x() + k + k + k + x().repeat(2), () => k + k + x()], outs: [() => { const a = x(); return r.shuffle([k + x(), a + a, k, k]).join('').slice(0, 6); }, () => { const a = x(); return r.shuffle([k + k, a + a]).join(r.pick(['', x()])); }, () => { const a = x(); return k + k + x() + a + a + a; }, () => { const a = x(); return a + a + a + x() + k + k; }, () => { const a = x(); return k + a + a + k + x() + k; }, () => { const a = x(); return k + a + k + a + a; }],
          free: k, doors: [['twin', k], ['least', k, 2], ['has', k]], near: [['longestor', k], ['twin', k], ['least', k, 2], ['triple', k], ['half', k], ['plural', k], ['most', k], ['edge', k], ['longfirst'], ['longlast']], right: 'Not the most of them: the longest in one piece.', why: `The longest run of alike beads is made of ${names(k)}. If another one is just as long, the row stays out.` });
      } },
    { id: 'bookends', lv: [7, 9], say: 'The same run stands at both ends: the same kind, and as many of them.',
      draw(r, level) {
        const ks = mixed(r, level), z = () => r.sample(ks, 3), mid = (a, n) => { let c = ''; while (c.length < n) c += r.pick(!c || c.length === n - 1 ? but(ks, a) : ks); return c; }, block = (m, n) => { const a = r.pick(ks); return a.repeat(m) + mid(a, n) + a.repeat(m); };
        return build(r, level, { rule: ['echo'], ks, ns: [3, 4, 5, 6], len: 6, see: [1, 2], ok: c => runs(c).length > 1, any: () => r.chance(0.5) ? block(r.range(1, 2), r.range(1, 2)) : fill(r, ks, r.range(3, 6)), ins: [() => { const [a, b, c] = z(); return a + a + b + c + a + a; }, () => block(1, r.range(2, 4)), () => block(2, 1), () => { const [a, b, c] = z(); return a + b + b + c + a; }], outs: [() => { const [a, b, c] = z(), x = a + a + r.pick([b, c, b + c, c + b]) + a; return r.chance(0.5) ? x : rev(x); }, () => { const [a, b, c] = z(); return a + a + c + b + b; }, () => { const [a, b, c] = z(); return a + b + r.pick([a, b, c]) + c; }, () => { const [a, b, c] = z(); return a + b + c + c + b; }, () => { const [a, b] = z(), x = a + a + a + b + a; return r.chance(0.5) ? x : rev(x); }, () => { const [a, b] = z(); return a + a + b + a + b + b; }],
          doors: [['alike'], ['firstagain']], near: [['alike'], ['bookends'], ['outer2'], ['mirror'], ['firstagain'], ['paired'], ['slipor']], right: 'Like bookends: the same on both sides.', why: 'The same run stands at both ends: the same kind, and as many of them. What is between doesn’t count.' });
      } },
    { id: 'teams', lv: [8, 10], say: 'All runs are equally long: one each, two each or three each.',
      draw(r, level) {
        const ks = mixed(r, level), line = l => { let c = '', z = ''; for (const n of l) { z = r.pick(but(ks, z)); c += z.repeat(n); } return c; }, back = m => { const [a, b] = r.sample(ks, 2); return a.repeat(m) + b.repeat(m) + a.repeat(m); }, yes = [[2, 2], [3, 3], [2, 2, 2], [1, 1, 1], [1, 1, 1, 1], [1, 1]], no = [[2, 2, 1], [1, 2, 2], [2, 1, 2], [2, 3], [3, 2], [1, 1, 2], [2, 1, 1], [1, 2, 1], [1, 3], [3, 1], [1, 3, 1], [1, 1, 1, 2]];
        return build(r, level, { rule: ['level'], ks, ns: [2, 3, 4, 5, 6], len: 6, see: [2, 1], ok: c => runs(c).length > 1, any: () => line(r.pick(yes.concat(no))), ins: [() => back(2), () => line(r.pick([[1, 1, 1], [1, 1, 1, 1]])), () => line([3, 3]), () => line([2, 2]), () => back(1) + r.pick(['', ...ks])], outs: [() => line(r.pick([[2, 2, 1], [1, 2, 2]])), () => line([2, 1, 2]), () => line(r.pick([[2, 3], [3, 2]])), () => line(r.pick([[1, 1, 2], [2, 1, 1], [1, 2, 1]])), () => { const [a, b] = r.sample(ks, 2); return a + b + b + a; }, () => line(r.pick(no))],
          doors: [['touch'], ['calm'], ['unlike']], near: [['calm'], ['touch'], ['firsttwo'], ['lasttwo'], ['allpairs'], ['fairkinds'], ['bookends'], ['not', 'onelong'], ['blocks'], ['nodrop'], ['norise'], ['unlike'], ['even']], right: 'Teams of the same size.', why: 'All runs of alike beads are equally long: one each, two each or three each.' });
      } },
    { id: 'stairs', lv: [8, 10], say: 'Every run is longer than the run before it, or every run is shorter.', set: (r, level) => ({ down: level > 8 && r.chance(0.5) }),
      draw(r, level, { down }) {
        const ks = mixed(r, level), w = c => down ? rev(c) : c, line = l => { let c = '', z = ''; for (const n of l) { z = r.pick(but(ks, z)); c += z.repeat(n); } return w(c); }, up = [[1, 2], [1, 3], [2, 3], [1, 4], [2, 4], [1, 2, 3], [1, 5]], bad = [[1, 2, 2], [1, 1, 2], [1, 3, 2], [2, 1], [3, 1], [2, 1, 3], [2, 2], [2, 3, 1], [1, 2, 1], [1, 1, 3], [3, 1, 2]], near = down ? [['norise'], ['firstlong'], ['lastshort'], ['alonelast'], ['minusone'], ['twofirst'], ['fallen'], ['fell']] : [['nodrop'], ['lastlong'], ['firstshort'], ['alonefirst'], ['plusone'], ['twolast'], ['risen'], ['rose']];
        return build(r, level, { rule: [down ? 'shrink' : 'grow'], ks, ns: [3, 4, 5, 6], len: 6, ok: c => runs(c).length > 1, any: () => line(r.pick(up.concat(bad, bad))), ins: [() => line([1, 2, 3]), () => line([1, 2]), () => line([2, 3]), () => line(r.pick([[1, 3], [1, 4], [2, 4]])), () => line(r.pick(up))], outs: [() => line(r.pick([[1, 2, 2], [1, 1, 2], [1, 1, 3]])), () => line([1, 3, 2]), () => line([2, 1, 3]), () => line(r.pick([[2, 1], [3, 1], [3, 2]])), () => line([1, 1, 2]), () => line(r.pick(bad))],
          doors: [[down ? 'twofirst' : 'twolast'], ['touch'], ['unlike']], near: near.concat([['uneven'], ['unlike'], ['touch']]), right: down ? 'Down the stairs: every run is shorter.' : 'Up the stairs: every run is longer.', why: `Every run of alike beads is ${down ? 'shorter' : 'longer'} than the run before it. Just as long is not enough.` });
      } },
    { id: 'oddplaces', lv: [9, 11], say: 'One kind stands only on every second place: the first, the third, the fifth; or on the others.', set: r => ({ even: r.chance(0.5) }),
      draw(r, level, { even }) {
        const ks = mixed(r, level), k = ks[0], rest = but(ks, k), o = even ? 1 : 0, all = n => many(n, i => i), good = n => all(n).filter(i => i % 2 === o), bad = n => all(n).filter(i => i % 2 !== o), make = (n, l) => { let c = fill(r, rest, n); for (const i of l) c = set(c, i, k); return c; }, len = () => r.range(4, 6);
        return build(r, level, { rule: [even ? 'evenplace' : 'oddplace', k], ks, ns: [3, 4, 5, 6], len: 6, idle: true, ok: c => c.includes(k), ins: [() => make(6, r.sample(good(6), 2)), () => { const n = len(); return make(n, [r.pick(good(n))]); }, () => make(5, good(5)), () => make(6, good(6)), () => { const n = len(), g = good(n); return make(n, [g[g.length - 1]]); }, () => { const n = r.range(3, 4); return make(n, [good(n)[0]]); }], outs: [() => { const n = len(), g = r.pick(good(n)), b = bad(n).filter(i => i > g); return b.length ? make(n, [g, r.pick(b)]) : null; }, () => { const n = len(), g = r.pick(good(n)), b = bad(n).filter(i => i < g); return b.length ? make(n, [g, r.pick(b)]) : null; }, () => { const n = r.range(3, 6); return make(n, [r.pick(bad(n))]); }, () => { const n = len(); return make(n, r.sample(bad(n), 2)); }], fix: k,
          doors: [['calm'], ['begins', k], ['least', k, 2], ['exact', k, 1]], near: [['sameplace', k], ['firstpar', k, o], ['lastpar', k, o], ['endpar', k, 0], ['endpar', k, 1], ['somepar', k, o], ['feud', k], ['exact', k, 1], ['calm'], even ? ['nobegin', k] : ['begins', k], ['not', 'at', even ? 2 : 1, k]],
          right: even ? 'Only on places two, four and six.' : 'Only on places one, three and five.', why: `Every ${name(k)} stands on the ${even ? 'second, the fourth or the sixth' : 'first, the third or the fifth'} place. What stands on the other places doesn’t count.` });
      } },
    { id: 'seesaw', lv: [9, 11], say: 'As many beads stand before the first one of a kind as after the last one.',
      draw(r, level) {
        const ks = mixed(r, level), k = ks[0], rest = but(ks, k), put = (n, l) => { let c = fill(r, rest, n); for (const i of l) c = set(c, i, k); return c; }, two = (n, e) => { const i = r.int(n >> 1); return put(n, [i, Math.max(0, Math.min(n - 1, n - 1 - i + e))]); };
        return build(r, level, { rule: ['seesaw', k], ks, ns: [3, 4, 5, 6], len: 6, see: [2, 1], ok: c => c.includes(k), any: () => two(r.range(3, 6), r.pick([0, 0, 1, -1, 2, -2])), ins: [() => { const c = two(r.range(5, 6), 0); return c[0] === k ? null : c; }, () => { const n = r.pick([3, 5]); return put(n, [n >> 1]); }, () => put(6, [1, r.range(2, 3), 4]), () => put(r.range(4, 6), [0]).slice(0, -1) + k, () => { const c = two(r.range(4, 6), 0); return c; }], outs: [() => two(r.range(4, 6), r.pick([1, -1])), () => put(r.range(3, 6), [r.pick([0, 1])]), () => { const n = r.range(4, 6); return put(n, [0, r.range(1, n - 2)]); }, () => { const n = r.range(5, 6); return put(n, [1, 2, n - 1]); }, () => { const n = r.pick([4, 6]); return put(n, [n >> 1]); }], fix: k,
          doors: [['least', k, 2], ['exact', k, 2], ['alike']], near: [['symk', k], ['mirror'], ['alike'], ['least', k, 2], ['exact', k, 2], ['bothends', k], ['not', 'edge', k], ['gapout', k], ['slipor'], ['outer2']], right: 'In balance, like a seesaw.', why: `As many beads stand before the first ${name(k)} as after the last one. What they are doesn’t count.` });
      } },
    { id: 'nearer', lv: [9, 11], say: 'Every bead of one kind is nearer to a second kind than to a third.',
      draw(r, level) {
        const ks = kinds(r, r.range(4, 5)), [s, a, b, ...rest] = ks, put = (n, i, j, l) => i >= 0 && j >= 0 && l >= 0 && i < n && j < n && l < n && new Set([i, j, l]).size > 2 ? set(set(set(fill(r, rest, n), i, s), j, a), l, b) : null, row = (x, y) => { const n = r.range(4, 6), i = r.int(n), e = () => r.pick([1, -1]); return put(n, i, i + e() * x, i + e() * y); };
        return build(r, level, { rule: ['nearer', s, a, b], ks, ns: [4, 5, 6], len: 6, see: [1, 2], ok: c => count(c, s) === 1 && count(c, a) === 1 && count(c, b) === 1, fine: c => count(c, s) === 1, any: () => row(r.range(1, 3), r.range(1, 4)), ins: [() => row(2, r.range(3, 4)), () => { const n = r.range(4, 6), i = r.range(1, n - 3); return put(n, i, i - 1, i + 2); }, () => { const n = r.range(4, 6), i = r.range(2, n - 2); return put(n, i, i + 1, i - 2); }, () => row(1, r.range(2, 4)), () => { const n = 6, i = r.int(2); return put(n, i, i + 2, i + 3); }], outs: [() => { const x = r.range(1, 2); return row(x, x); }, () => row(r.range(2, 4), 1), () => row(3, 2), () => { const n = r.range(4, 6), i = r.range(1, n - 3); return put(n, i, i + 2, i - 1); }], fix: s,
          doors: [['beside', s, a]], near: [['beside', s, a], ['near', s, a], ['shuns', s, b], ['nearor', s, a, b], ['between', s, a, b], ['amid', s, a, b], ['left', s, a], ['left', a, s], ['left', a, b], ['left', b, a], ['left', s, b], ['left', b, s]], right: `${cap(an(s))} looks for ${an(a)}, not for ${an(b)}.`, why: `Every ${name(s)} is nearer to ${an(a)} than to ${an(b)}. Just as near is not enough.` });
      } },
    { id: 'without', lv: [10, 12], say: 'Take one kind away, and what is left reads the same from both ends.',
      draw(r, level) {
        const ks = mixed(r, level), k = ks[0], rest = but(ks, k), mir = n => { const h = fill(r, rest, n >> 1); return h + (n % 2 ? r.pick(rest) : '') + rev(h); }, add = (c, m, at) => { for (let i = 0; i < m; i++) { const j = at !== undefined && !i ? at < 0 ? c.length : at : r.int(c.length + 1); c = c.slice(0, j) + k + c.slice(j); } return c; }, spoil = c => { const i = r.int(c.length >> 1), j = r.chance(0.5) ? i : c.length - 1 - i; return set(c, j, r.pick(but(rest, c[j]))); }, m = () => r.range(3, 4);
        return rest.length < 2 ? null : build(r, level, { rule: ['sans', k], ks, ns: [3, 4, 5, 6], len: 6, see: [2, 1], ok: c => c.includes(k) && c.length - count(c, k) > 1, any: () => { const c = mir(r.range(2, 4)); return add(r.chance(0.5) ? c : spoil(c), r.range(1, 2)); }, ins: [() => add(mir(4), 1, r.pick([0, -1])), () => add(mir(m()), r.range(1, 2), r.range(1, 2)), () => add(mir(5), 1), () => add(mir(4), 2), () => add(mir(2), r.range(1, 2))], outs: [() => { const c = mir(4), i = r.pick([1, 2]); return add(set(c, i, r.pick(but(rest, c[i]))), 1, r.range(1, 3)); }, () => add(spoil(mir(m())), r.range(1, 2)), () => { const c = spoil(mir(m())); return k + c + k; }, () => { const [a, b] = r.sample(rest, 2); return add(a + b, 1, 1); }, () => add(spoil(spoil(mir(4))), 1), () => { const [a, b] = r.sample(rest, 2); return add(r.pick([a + a + b + b, a + b + a + b]), r.range(1, 2)); }],
          doors: [['has', k], ['alike'], ['nomirror']], near: [['mirror'], ['nomirror'], ['alike'], ['unlike'], ['slipor'], ['sansone', k], ['sansend', k], ['restpaired', k], ['paired'], ['oddkinds'], ['exact', k, 1], ['least', k, 2], ['edge', k]].concat(rest.filter(q => S.kinds.includes(q)).map(q => ['sans', q])), right: `Look past the ${names(k)}, and it is a mirror.`, why: `Take the ${names(k)} away: what is left reads the same from both ends. Where they stand doesn’t count.` });
      } },
    { id: 'promise', lv: [10, 12], say: 'If it begins with one kind, it has to end with another. Where a different one is first, the end doesn’t count.',
      draw(r, level) {
        const ks = mixed(r, level), [a, b] = ks, other = but(ks, a), not = but(ks, b), row = (x, y) => { const n = r.range(3, 6); return r.pick(x) + fill(r, ks, n - 2) + r.pick(y); };
        return build(r, level, { rule: ['ifends', a, b], ks, ns: [3, 4, 5, 6], len: 6, see: [2, 1], ins: [() => row([a], [b]), () => row(other, not), () => row(other, [b]), () => { const c = row(other, not); return c.includes(a) ? c : null; }, () => { const c = row(other, not); return c.includes(b) ? c : null; }], outs: [() => { const c = row([a], not); return c.includes(b) ? c : null; }, () => { const c = row([a], not); return c.includes(b) ? null : c; }, () => row([a], [a]), () => { const c = row([a], not); return c[c.length - 2] === b ? c : null; }], fix: a,
          doors: [['nobegin', a], ['ends', b], ['next', a, b]], near: [['nobegin', a], ['ends', b], ['frame', a, b], ['frameor', a, b], ['ifback', a, b], ['iff', a, b], ['ifhas', a, b], ['ifthere', a, b], ['needs', a, b], ['alike'], ['unlike'], ['not', 'bothends', a]], right: `${cap(an(a))} in front promises ${an(b)} at the end.`, why: `A row that begins with ${an(a)} has to end with ${an(b)}. Where another one is first, the end doesn’t count.` });
      } },
    { id: 'oneofthem', lv: [11, 12], say: 'Either one kind comes first or another comes last: never both, and never neither.',
      draw(r, level) {
        const ks = mixed(r, level), [a, b] = ks, other = but(ks, a), not = but(ks, b), row = (x, y) => { const n = r.range(3, 6); return r.pick(x) + fill(r, ks, n - 2) + r.pick(y); };
        return build(r, level, { rule: ['orends', a, b], ks, ns: [3, 4, 5, 6], len: 6, see: [2, 2], ins: [() => row([a], not), () => row(other, [b]), () => { const c = row([a], not); return c.includes(b) ? c : null; }, () => { const c = row(other, [b]); return c.includes(a) ? c : null; }], outs: [() => row([a], [b]), () => row(other, not), () => { const c = row(other, not); return c.includes(a) && c.includes(b) ? c : null; }, () => { const c = row(other, not); return c.includes(a) !== c.includes(b) ? c : null; }],
          doors: [['begins', a], ['ends', b], ['unlike']], near: [['frameor', a, b], ['begins', a], ['ends', b], ['not', 'frame', a, b], ['xor', a, b], ['or', a, b], ['unlike'], ['alike'], ['ifback', a, b], ['ifends', a, b]], right: 'One of the two, never both.', why: `Either ${an(a)} comes first or ${an(b)} comes last. With both or with neither the row stays out.` });
      } },
    { id: 'brackets', lv: [10, 12], say: 'What is opened is closed again, and nothing is closed before it was opened.',
      draw(r, level) {
        const x = r.sample(S.kinds, level === 10 ? r.int(3) : r.range(1, 3)), ks = ['(', ')', ...x], good = m => { if (!m) return ''; const a = r.int(m); return '(' + good(a) + ')' + good(m - 1 - a); }, mix = c => { if (!x.length) return c; const n = 6 - c.length; for (let i = 0; i < n && r.chance(0.7); i++) { const j = r.int(c.length + 1); c = c.slice(0, j) + r.pick(x) + c.slice(j); } return c; }, one = (...l) => () => mix(r.pick(l));
        return build(r, level, { rule: ['nest'], ks, ns: [2, 3, 4, 5, 6], len: 6, see: [1, 2], ok: c => /[()]/.test(c), any: () => mix(r.chance(0.4) ? good(r.range(1, 3)) : r.shuffle([...good(r.range(1, x.length ? 2 : 3))]).join('')), ins: [one('(())', '(()())', '((()))'), one('()()', '()'), () => mix(good(r.range(1, 3))), one('(())()', '()(())')], outs: [one('())(', '()())(', '(()))('), one('(()', '((', '(()(', '()('), one(')('), one(')()(', ')(()'), one('())', '))'), one('(()))(', '())(()'), one('((()', '())')],
          doors: [['frame', '(', ')'], ['next', '(', ')'], ['begins', '(']], near: [['tie', '(', ')'], ['frame', '(', ')'], ['early1'], ['open1'], ['openfirst'], ['closelast'], ['tiefirst'], ['tielast'], ['next', '(', ')']], right: 'What is opened is closed again.', why: 'Every opening bead gets its closing bead after it. Nothing closes before it was opened, and nothing stays open.' });
      } },
    { id: 'onemistake', lv: [10, 12], say: 'Read from both ends, exactly one pair doesn’t match: a perfect mirror stays out, too.',
      draw(r, level) {
        const ks = mixed(r, level, 4), mir = n => { const h = fill(r, ks, n >> 1); return h + (n % 2 ? r.pick(ks) : '') + rev(h); }, wrong = (c, l) => { for (const i of l) { const j = r.chance(0.5) ? i : c.length - 1 - i; c = set(c, j, r.pick(but(ks, c[j]))); } return c; }, spoil = (c, m) => wrong(c, r.sample(many(c.length >> 1, i => i), Math.min(m, c.length >> 1))), ns = level === 10 ? [4, 6] : [4, 5, 6], n = () => r.pick(ns);
        return build(r, level, { rule: ['slip'], ks, ns, len: 6, fixed: 3, see: [1, 2], any: () => spoil(mir(n()), r.int(3)), ins: [() => wrong(mir(6), [1]), () => wrong(mir(n()), [0]), () => wrong(mir(4), [1]), () => wrong(mir(6), [2]), () => spoil(mir(n()), 1)], outs: [() => mir(n()), () => wrong(mir(n()), [0, 1]), () => wrong(mir(6), [1, 2]), () => mir(6), () => spoil(mir(6), 2), () => spoil(mir(6), 3)],
          doors: [['nomirror'], ['alike'], ['unlike']], near: [['nomirror'], ['unlike'], ['alike'], ['slipor'], ['slip12'], ['inner'], ['lone'], ['oddkinds']], right: 'A mirror with exactly one mistake.', why: 'Compare the first with the last, the second with the last but one. Exactly one pair is different: none or two stay out.' });
      } },
    { id: 'vanish', lv: [11, 12], say: 'Two alike side by side vanish, the row closes up, and again: a row goes in if nothing is left of it.',
      draw(r, level) {
        const ks = mixed(r, level), good = m => { if (!m) return ''; const a = r.int(m), k = r.pick(ks); return k + good(a) + k + good(m - 1 - a); }, two = () => r.sample(ks, 2), three = () => r.sample(ks, 3);
        return build(r, level, { rule: ['vanish'], ks, ns: [2, 3, 4, 5, 6], len: 6, any: () => r.chance(0.5) ? good(r.range(1, 3)) : fill(r, ks, r.range(2, 6)), ins: [() => { const [a, b] = two(); return a + b + b + a; }, () => { const c = good(3); return c === rev(c) ? null : c; }, () => { const [a, b] = two(); return a + a + b + b; }, () => { const [a, b, c] = three(); return a + b + c + c + b + a; }, () => { const [a, b, c] = three(); return r.shuffle([a + b + b + a, c + c]).join(''); }], outs: [() => { const [a, b] = two(); return a + b + a + b; }, () => r.shuffle([...good(3)]).join(''), () => { const [a, b] = two(); return r.pick([a + a + a + b + b, a + a + a, a + b + b + b + a]); }, () => { const [a, b, c] = three(); return a + b + b + c; }, () => { const [a, b] = two(); return a + b + b; }, () => { const [a, b] = two(); return a + b + a + a + b + a + ''; }, () => { const [a, b, c] = three(); return a + b + c + a + b + c; }],
          doors: [['touch'], ['mirror'], ['alike']], near: [['evens'], ['even'], ['touch'], ['mirror'], ['popone'], ['poptwo'], ['left1'], ['nolone'], ['alike'], ['popruns']], right: 'Pop, pop, pop, and nothing is left.', why: 'Two alike side by side vanish and the row closes up, again and again. Of a row that is in nothing is left.' });
      } }
  );


  /* The four-tap puzzle: two new rows instead of four. */
  P.controls = () => ({ level: 1, ask: 'Where do the two new ones go?', answer: [1, 0], trap: null,
    data: { rule: ['begins', '*'], ins: ['*o', '*xo', '*xx'], outs: ['o*', 'xo', 'xo*'], news: ['*ox', 'ox*'], n: 3, keys: 'ox*', door: null, right: 'A star goes first. Who follows doesn’t matter.', why: 'Every row that is in begins with a star. What comes after it doesn’t count.' },
    guide: [{ say: 'Inside the fence every row begins with a star. So does this one: tap In.', at: 'in' }, { say: 'Here the star comes last, like some of those outside. Tap Out.', at: 'out' }, { say: 'All rows have a side. Check them.', at: 'main' }] });
  /* The first row to build: shown once, before the first puzzle that is built, whatever its idea. */
  const first = () => ({ level: 7, ask: 'Build one that goes in. Then change one bead and it stays out.', answer: ['xo', 'xx'], trap: null, data: { rule: ['ends', 'o'], ins: ['^o', '^xo', '^^o'], outs: ['o^', 'x^', 'ox^'], n: 3, keys: 'ox^', door: null, lock: [0], card: 'x^', right: 'A ring comes last.', why: 'Every row that is in ends with a ring. With another bead at the end it stays out.' },
    guide: [{ say: 'Inside, every row ends with a ring. One bead is locked. Make the other one a ring.', at: 'ring' }, { say: 'That is your row for inside. Tap Next.', at: 'main' }, { say: 'This is a copy. Change one bead so that it stays out: make it a cross.', at: 'cross' }, { say: 'Two rows, one judgement. Check them.', at: 'main' }] });
  first.once = 'build'; first.when = it => P.made(it.data); for (const i of P.ideas) if (i.lv[1] > 6) P.script['first_' + i.id] = first;

  /* What kind of rule it is, is drawn first (`set`), and it stays while boards are tried: drawn again with every try, the kinds that work more often would come more often. */
  for (const i of P.ideas) { const one = i.draw; i.draw = (r, level) => { const o = i.set ? i.set(r, level) : {}; for (let k = 0; k < 30; k++) { const x = one(r, level, o); if (x) return x; } return null; }; }

  /* Hints: where to look, computed from the puzzle, never the answer. */
  const quoted = it => { const at = P.refuted(it, it.trap.answer); return at && { at: at.at, rule: cap(Y.tell(it.data.door)), side: at.at[0] === 'i' ? 'is in' : 'stays out' }; };
  TR.helps = TR.helps || {}; TR.helps['sort.strings'] = {
    ask: 'fits', kind: 'Try your rule on the rows that stay out, too.',
    where(it) { const q = quoted(it); return q && { at: q.at, say: `“${q.rule}”? Look here: this one ${q.side}.` }; },
    decided(it) { const q = quoted(it); return q && { at: q.at, say: `“${q.rule}” breaks here: this one ${q.side}.` }; }
  };
})();
