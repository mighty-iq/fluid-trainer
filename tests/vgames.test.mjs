/* Unknown games: the eight puzzles against the contract, against a second set of rules written from the sentences alone, and against players who tap blindly.
   node tests/vgames.test.mjs      Every check is also run on a spoiled copy and has to notice it. */
import { createHash } from 'node:crypto'; import { load, ok, end } from './load.mjs';
const T = load(), P = T.places.vgames, KEYS = Array.from({ length: 8 }, (_, i) => 'v' + (i + 1)), items = () => KEYS.map(k => T.scripted('vgames', k)), words = s => s.trim().split(/\s+/).length;
const DIGEST = '9af141c5cf6731fdc2866435';

/* ---------- the second program: the rules as the solutions tell them. A place is a name (A1 is top left), a position is { piece: place } ---------- */
const nm = ([r, c]) => String.fromCharCode(65 + c) + (r + 1), left = p => String.fromCharCode(p.charCodeAt(0) - 1) + p[1], right = p => String.fromCharCode(p.charCodeAt(0) + 1) + p[1], up = p => p[0] + (+p[1] - 1), down = p => p[0] + (+p[1] + 1), WAYS = [left, right, up, down], back = { 0: right, 1: left, 2: down, 3: up };
const land = g => { const s = new Set(); g.board.forEach((row, r) => [...row].forEach((x, c) => { if (x === '.') s.add(nm([r, c])); })); return s; };
/** Which way leads from a to b along a row or a column? The number of the way, or -1. */
const way = (a, b) => a === b ? -1 : a[1] === b[1] ? (b[0] < a[0] ? 0 : 1) : a[0] === b[0] ? (+b[1] < +a[1] ? 2 : 3) : -1, next = (a, b) => WAYS.some(f => f(a) === b);
const DAY = ['shut', 'opening', 'open', 'closing'];
const SECOND = {
  walk: { from: g => ({ dot: nm(g.dot) }), tap: (L, s, t) => L.has(t) && next(s.dot, t) ? { dot: t } : null, lit: (g, s) => [s.dot === nm(g.star)] },
  worm: { from: g => ({ a: nm(g.worm[0]), b: nm(g.worm[1]), c: nm(g.worm[2]) }), tap: (L, s, t) => L.has(t) && next(s.a, t) && ![s.a, s.b, s.c].includes(t) ? { a: t, b: s.a, c: s.b } : null, lit: (g, s) => g.marks.map(m => [s.a, s.b, s.c].includes(nm(m))) },
  crab: { from: g => ({ crab: nm(g.crab), goes: 'left right' }), lit: (g, s) => [s.crab === nm(g.star)],      // on its own square: it turns · beside it, to one of its two sides: it steps there
    tap(L, s, t) { if (t === s.crab) return { crab: t, goes: s.goes === 'left right' ? 'up down' : 'left right' }; const w = WAYS.findIndex(f => f(s.crab) === t); return L.has(t) && w >= 0 && s.goes.split(' ').includes(['left', 'right', 'up', 'down'][w]) ? { crab: t, goes: s.goes } : null; } },
  bloom: { from: g => ({ flowers: g.flowers.map(f => nm(f[0]) + ' ' + DAY[f[1]]).join(', ') }), lit: (g, s) => s.flowers.split(', ').map(f => f.endsWith('picked')),
    tap(L, s, t) { if (!L.has(t)) return null; const list = s.flowers.split(', ').map(f => [f.slice(0, 2), f.slice(3)]), hit = list.find(f => f[0] === t); if (hit && !['open', 'picked'].includes(hit[1])) return null; return { flowers: list.map(([p, d]) => p + ' ' + (d === 'picked' || p === t ? 'picked' : DAY[(DAY.indexOf(d) + 1) % 4])).join(', ') }; } },
  twins: {
    from: g => ({ round: nm(g.round), square: nm(g.square) }), lit: (g, s) => [s.round === nm(g.ringstar), s.square === nm(g.boxstar)],
    tap(L, s, t) { const w = [0, 1, 2, 3].find(i => WAYS[i](s.round) === t); if (w === undefined || !L.has(t)) return null; const mine = [right, left, up, down][w](s.square), goes = L.has(mine) && mine !== t; if (!goes && s.square === t) return null; return { round: t, square: goes ? mine : s.square }; }
  },
  paint: { from: g => ({ way: nm(g.roller) }), lit: (g, s) => g.board.map((row, r) => [...row].every((x, c) => x === '#' || s.way.split(' ').includes(nm([r, c])))),      // the way so far is what is painted; one step back along it is allowed
    tap(L, s, t) { const w = s.way.split(' '); if (!L.has(t) || !next(w[w.length - 1], t)) return null; return !w.includes(t) ? { way: s.way + ' ' + t } : w.indexOf(t) === w.length - 2 ? { way: w.slice(0, -1).join(' ') } : null; } },
  magnet: {
    from: g => ({ beads: g.beads.map(nm).sort().join(' ') }), lit: (g, s) => s.beads.split(' ').map((b, i, all) => all.some(o => next(b, o))),
    tap(L, s, t) {
      let b = s.beads.split(' '); if (!L.has(t) || b.includes(t)) return null; const far = p => Math.abs(p.charCodeAt(0) - t.charCodeAt(0)) + Math.abs(+p[1] - +t[1]);
      const line = b.filter(p => way(p, t) >= 0).sort((x, y) => far(x) - far(y) || +x[1] - +y[1] || x.charCodeAt(0) - y.charCodeAt(0)); let any = false;
      for (const p of line) { const to = WAYS[way(p, t)](p); if (L.has(to) && !b.includes(to)) { b = b.map(q => q === p ? to : q); any = true; } } return any ? { beads: b.sort().join(' ') } : null;
    }
  },
  lanterns: { from: g => ({ dot: nm(g.dot), lit: '' }), tap: (L, s, t) => L.has(t) && next(s.dot, t) ? { dot: t, lit: [...new Set(s.lit.split(' ').filter(Boolean).concat(L.lamps.includes(t) ? t : []))].sort().join(' ') } : null, lit: (g, s) => g.lanterns.map(l => s.lit.split(' ').includes(nm(l))) }
};
/** The position of the place in the words of the second program. */
const READ = { walk: s => ({ dot: nm(s.at) }), worm: s => ({ a: nm(s.body[0]), b: nm(s.body[1]), c: nm(s.body[2]) }), crab: s => ({ crab: nm(s.at), goes: s.side ? 'up down' : 'left right' }), bloom: (s, g) => ({ flowers: g.flowers.map((f, i) => nm(f[0]) + ' ' + (DAY[s.stage[i]] || 'picked')).join(', ') }), twins: s => ({ round: nm(s.a), square: nm(s.b) }), paint: s => ({ way: s.done.map(nm).join(' ') }), magnet: s => ({ beads: s.beads.map(nm).sort().join(' ') }), lanterns: (s, g) => ({ dot: nm(s.at), lit: s.lit.map(i => nm(g.lanterns[i])).sort().join(' ') }) };
const world = g => { const L = land(g), R = SECOND[g.rule], all = g.board.flatMap((row, r) => [...row].map((_, c) => nm([r, c]))); L.lamps = (g.lanterns || []).map(nm); return { L, R, all, start: R.from(g), won: s => R.lit(g, s).every(Boolean), moves: s => all.map(t => [t, R.tap(L, s, t)]).filter(x => x[1]) }; };

/** Everything there is to know about a game, from the second program: shortest ways, blind play, first taps. */
function study(g) {
  const w = world(g), K = JSON.stringify, dist = new Map([[K(w.start), 0]]), ways = new Map([[K(w.start), 1]]); let layer = [w.start], min = null, count = 0;
  for (let d = 1; layer.length && min === null; d++) { const nextLayer = new Map(); for (const s of layer) for (const [, n] of w.moves(s)) { const k = K(n); if (w.won(n)) { min = d; count += ways.get(K(s)); continue; } if (dist.has(k) && dist.get(k) < d) continue; if (!dist.has(k)) { dist.set(k, d); ways.set(k, 0); nextLayer.set(k, n); } ways.set(k, ways.get(k) + ways.get(K(s))); } layer = [...nextLayer.values()]; }
  let mass = new Map([[K(w.start), 1]]), blind = 0; for (let i = 0; i < g.budget; i++) { const n = new Map(); for (const [k, p] of mass) { const ms = w.moves(JSON.parse(k)); for (const [, s] of ms) if (w.won(s)) blind += p / ms.length; else n.set(K(s), (n.get(K(s)) || 0) + p / ms.length); } mass = n; }
  const all = new Map([[K(w.start), w.start]]), from = new Map(), need = new Map(), q = [w.start]; for (const s of q) for (const [, n] of w.won(s) ? [] : w.moves(s)) { const k = K(n); if (!from.has(k)) from.set(k, []); from.get(k).push(K(s)); if (!all.has(k)) { all.set(k, n); q.push(n); } }
  const back = [...all].filter(([, s]) => w.won(s)).map(x => x[0]); back.forEach(k => need.set(k, 0)); for (const k of back) for (const p of from.get(k) || []) if (!need.has(p)) { need.set(p, need.get(k) + 1); back.push(p); }
  /** after k taps, whatever they were: the most taps that can still be needed */
  const after = [w.start].reduce(() => { let l = [w.start]; return [1, 2, 3].map(() => { l = [...new Map(l.filter(s => !w.won(s)).flatMap(s => w.moves(s).map(([, n]) => [K(n), n]))).values()]; return Math.max(...l.map(s => need.has(K(s)) ? need.get(K(s)) : 99)); }); }, null);
  return { min, count, blind, first: w.moves(w.start), after, lost: [...all.keys()].filter(k => !need.has(k)), positions: all.size, w };
}

/* ---------- the checks: each gives a list of complaints ---------- */
const CHECK = {
  'the contract'(all) { return all.flatMap((it, i) => T.lint(it).map(b => KEYS[i] + ': ' + b).concat(T.same(T.remake(it.recipe), it) ? [] : [KEYS[i] + ' does not come back from its recipe'], it.retry ? [KEYS[i] + ' has a second try'] : [], words(P.why(it)) > 25 ? [KEYS[i] + ': long sentence'] : [])); },
  'both programs play alike'(all) {
    const bad = []; for (const [i, it] of all.entries()) {
      const g = it.data, w = world(g), R = P.game.RULES[g.rule], seen = new Set(), q = [[R.start(g), 0]];
      while (q.length && !bad.length) { const [s, d] = q.pop(), a = READ[g.rule](s, g), k = JSON.stringify(a); if (seen.has(k)) continue; seen.add(k); if (R.lamps(g, s).filter(Boolean).length !== w.R.lit(g, a).filter(Boolean).length) bad.push(`${KEYS[i]}: the lamps at ${k}`);
        for (const t of w.all) { const at = [+t[1] - 1, t.charCodeAt(0) - 65], x = R.tap(g, s, at), y = w.R.tap(w.L, a, t); if (JSON.stringify(x && READ[g.rule](x, g)) !== JSON.stringify(y)) bad.push(`${KEYS[i]}: a tap on ${t} at ${k}`); if (x && d < 14) q.push([x, d + 1]); } }
    } return bad;
  },
  'the answer is a shortest way and fits the moves'(all) { return all.flatMap((it, i) => { const s = study(it.data), w = s.w; let a = w.start; for (const t of it.answer) a = a && w.R.tap(w.L, a, nm(t)); return [!a && 'the answer has a tap that does nothing', a && !w.won(a) && 'the answer does not win', it.answer.length !== s.min && `${it.answer.length} taps, but ${s.min} are enough`, s.min > it.data.budget && 'more taps than moves'].filter(Boolean).map(x => KEYS[i] + ': ' + x); }); },
  'blind play wins at most 15 % of the time'(all) { return all.flatMap((it, i) => { const b = study(it.data).blind; return b > 0.15 ? [`${KEYS[i]}: ${(100 * b).toFixed(1)} %`] : []; }); },
  'no tap loses for good: every position that can be reached can still be won'(all) { return all.flatMap((it, i) => study(it.data).lost.slice(0, 2).map(k => `${KEYS[i]}: ${k}`)); },
  'after any three taps the moves that are left are enough'(all) { return all.flatMap((it, i) => study(it.data).after.map((n, k) => [n + k + 1, k + 1]).filter(x => x[0] > it.data.budget).map(x => `${KEYS[i]}: after ${x[1]} taps up to ${x[0] - x[1]} more are needed`)); },
  'judge agrees with the second program on 3,000 games played at random'(all) {
    const bad = [], r = T.rng('vgames'); for (const [i, it] of all.entries()) { const w = world(it.data), n = { won: 0, moves: 0, stuck: 0 };
      for (let k = 0; k < 3000; k++) { let s = w.start, work = P.start(it), used = 0; while (used < it.data.budget && !w.won(s)) { const ms = w.moves(s); if (!ms.length) break; if (r.chance(0.2)) { const t = r.pick(w.all), v = P.tap(it, work, 'c' + (+t[1] - 1) + '_' + (t.charCodeAt(0) - 65)); if (!w.R.tap(w.L, s, t) && (v.used !== work.used || !T.same(v.taps, work.taps))) bad.push(KEYS[i] + ': a tap that does nothing cost a move'); } const [t, to] = r.pick(ms); work = P.tap(it, work, 'c' + (+t[1] - 1) + '_' + (t.charCodeAt(0) - 65)); s = to; used++; }
        const won = w.won(s), end = won ? 'won' : used >= it.data.budget ? 'moves' : 'stuck'; n[end]++; if (P.judge(it, P.value(it, work)).right !== won || P.main(it, work).now !== true || P.game.over(it.data, work) !== end) { bad.push(`${KEYS[i]}: ends as ${P.game.over(it.data, work)}, not ${end}`); break; } } if (!n.won || !(n.moves + n.stuck)) bad.push(KEYS[i] + ': random play never won or never lost'); } return bad;
  },
  'every sentence is true'(all) { return all.flatMap((it, i) => { const g = it.data, s = study(g), w = s.w, C = claims(g, s, w, it), said = it.data.why, bad = Object.entries(C).filter(([, v]) => v !== true).map(([k]) => `${KEYS[i]}: not true: ${k}`); if (Object.keys(C).join(' ') !== said) bad.push(`${KEYS[i]}: sentences without a check: ${said}`);
    const lost = P.run(it, it.answer.slice(0, 1)), full = P.run(it, it.answer); if (full.say !== `${s.min} of ${g.budget} moves, and every lamp is lit.` || lost.say !== 'You stopped here.') bad.push(KEYS[i] + ': what the end says'); return bad; }); },
  'the solution plays the answer to the end'(all) { return all.flatMap((it, i) => { const t = P.tell(it), last = t.steps.filter(s => s.at === 'lamps').pop().show, n = P.game.RULES[it.data.rule].lamps(it.data, P.game.play(it.data, it.answer).state).length; return [(last.match(/vgames-lamp on/g) || []).length !== n && 'not every lamp is lit at the end', new Set(t.steps.map(s => s.t)).size !== it.answer.length && 'not one step per tap', t.say !== P.why(it) && 'says something else'].filter(Boolean).map(x => KEYS[i] + ': ' + x); }); },
  'the picture on the first page is none of the eight'(all) { const c = P.cover(), n = s => (s.match(/class="vgames-cell( rock)?"/g) || []).length + ':' + (s.match(/vgames-cell rock/g) || []).length + ':' + [...s.matchAll(/translate\(([\d. ]+)\)/g)].map(m => m[1]).slice(0, 9).join(); return (/^<svg[^>]*viewBox/.test(c) ? [] : ['no picture']).concat(all.flatMap((it, i) => n(c) === n(P.thumb(it, { w: 1, h: 1 })) ? [KEYS[i]] : [])); },
  'the eight puzzles are the ones that were given out'(all) { const h = createHash('sha256').update(JSON.stringify(all)).digest('hex').slice(0, 24); return h === DIGEST ? [] : [`the digest is ${h}`]; }
};
/** What the sentences say, one check per sentence, in the order in which they stand. */
function claims(g, s, w, it) {
  const S = w.start, tap = (st, t) => w.R.tap(w.L, st, t), N = { Two: 2, Three: 3, Four: 4, Five: 5, Six: 6 }, reach = () => { const seen = new Map([[JSON.stringify(S), S]]), q = [S]; while (q.length) for (const [, n] of w.moves(q.pop())) { const k = JSON.stringify(n); if (!seen.has(k)) { seen.set(k, n); q.push(n); } } return [...seen.values()]; }, every = f => reach().every(st => w.all.every(t => f(st, t, tap(st, t))));
  const line = it.answer.map(nm), after = line.reduce((l, t) => l.concat(tap(l[l.length - 1], t)), [S]);
  return {
    walk: () => ({ 'The dot steps onto the neighbouring square you tap.': every((st, t, n) => n ? n.dot === t && next(st.dot, t) : !(w.L.has(t) && next(st.dot, t))), 'Five steps take it to the star.': s.min === 5 && after[5].dot === nm(g.star || [0, 0]) }),
    worm: () => ({ 'The worm follows its head.': every((st, t, n) => !n || n.a === t && n.b === st.a && n.c === st.b), 'All three lamps need its whole length on the dotted squares at once.': (g.marks || []).length === 3 && reach().every(st => w.won(st) === [st.a, st.b, st.c].every(p => g.marks.map(nm).includes(p))) }),
    crab: () => ({ 'The crab walks only sideways.': every((st, t, n) => !n || t === st.crab || n.crab === t && next(st.crab, t) && n.goes === st.goes && (st.goes === 'up down') === (t[0] === st.crab[0])), 'A tap on the crab turns it, so three turns bring it round the rock.': every((st, t, n) => t !== st.crab || !!n && n.crab === st.crab && n.goes !== st.goes) && line.filter((t, i) => t === after[i].crab).length === 3 && (() => { let l = [[S, 0]], best = 99; const seen = new Set(); while (l.length) { const nx = []; for (const [st, k] of l) { if (w.won(st)) { best = Math.min(best, k); continue; } const key = JSON.stringify(st) + k; if (seen.has(key) || k > 3) continue; seen.add(key); for (const [t, n] of w.moves(st)) nx.push([n, k + (t === st.crab ? 1 : 0)]); } l = nx; } return best === 3; })() }),
    bloom: () => ({ 'Every tap opens or closes all flowers a little.': every((st, t, n) => !n || st.flowers.split(', ').every((f, i) => { const m = n.flowers.split(', ')[i], a = DAY.indexOf(f.slice(3)); return a < 0 ? m === f : f.slice(0, 2) === t || m === f.slice(0, 3) + DAY[(a + 1) % 4]; })), 'Each can be picked only when wide open, so some taps are just waiting.': every((st, t, n) => { const f = st.flowers.split(', ').find(x => x.startsWith(t)); return !f || (f.endsWith('open') || f.endsWith('picked')) === !!n; }) && line.filter((t, i) => after[i + 1].flowers.split('picked').length === after[i].flowers.split('picked').length).length === 3 && s.min === 6 && line.length === 6 }),
    twins: () => ({ 'The square twin copies every step, left and right swapped.': every((st, t, n) => { if (!n) return true; const d = [0, 1, 2, 3].find(i => WAYS[i](st.round) === t), to = [right, left, up, down][d](st.square); return n.square === to || n.square === st.square; }), 'Where it is blocked it waits, and the round one gets ahead.': after.some((n, i) => i && n.square === after[i - 1].square && n.round !== after[i - 1].round) && every((st, t, n) => { if (!n || n.square !== st.square) return true; const d = [0, 1, 2, 3].find(i => WAYS[i](st.round) === t), to = [right, left, up, down][d](st.square); return !w.L.has(to) || to === t; }) }),
    paint: () => ({ 'Every free square gets painted once, and only a step back takes paint off.': s.min === w.L.size - 1 && reach().every(st => w.won(st) === (st.way.split(' ').length === w.L.size) && new Set(st.way.split(' ')).size === st.way.split(' ').length) && every((st, t, n) => { if (!n) return true; const p = st.way.split(' '), q = n.way.split(' '); return q.length > p.length ? q.slice(0, -1).join() === p.join() : t === p[p.length - 2] && q.join() === p.slice(0, -1).join(); }), 'The corner behind the rock has to come last.': (() => { const corner = 'A3', wins = reach().filter(st => w.won(st)); return w.L.has(corner) && !w.L.has(up(corner)) && WAYS.filter(f => w.L.has(f(corner))).length === 1 && wins.length > 0 && wins.every(st => st.way.endsWith(corner)); })() }),
    magnet: () => ({ 'Rings in the row and column of your tap move one square towards it.': every((st, t, n) => { if (!n) return true; const a = st.beads.split(' '), b = n.beads.split(' '), gone = a.filter(x => !b.includes(x)), come = b.filter(x => !a.includes(x)); return come.every(c => gone.concat(a).some(p => way(p, t) >= 0 && WAYS[way(p, t)](p) === c)) && gone.every(p => way(p, t) >= 0); }), 'Four taps bring all three together.': s.min === 4 && line.length === 4 && w.won(after[4]) }),
    lanterns: () => ({ 'A lantern lights when the dot stands on it and stays lit.': every((st, t, n) => !n || st.lit.split(' ').filter(Boolean).every(l => n.lit.split(' ').includes(l)) && (!w.L.lamps.includes(t) || n.lit.split(' ').includes(t))), 'Six steps pass all three.': s.min === 6 && line.length === 6 && w.L.lamps.every(l => line.includes(l)) })
  }[g.rule]();
}

/* ---------- taps for nothing ---------- */
for (const [i, it] of items().entries()) {
  const box = { w: 366, h: 480 }, t = [...Array(30).keys()].map(k => 'c' + Math.floor(k / 5) + '_' + k % 5).find(id => { const w = P.tap(it, P.start(it), id); return w.no; }); let w = P.start(it); if (!ok(!!t, KEYS[i] + ': a square that does nothing')) continue;
  for (let k = 1; k <= 4; k++) { w = P.tap(it, w, t); ok(P.ask(it, w) === 'Nothing happens there.' && w.used === 0, `${KEYS[i]}: tap ${k} for nothing is said and costs nothing`); ok(/vgames-stir/.test(P.plate(it, w, box)) === (k === 3), `${KEYS[i]}: after three of them the pieces stir once (${k})`); }
  const m = P.fill(it, it.answer.slice(0, 1)); ok(P.ask(it, m) === it.ask && !m.dead, KEYS[i] + ': a tap that does something ends it');
}
/* ---------- run them, then spoil something and see whether each one notices ---------- */
const all = items(); for (const [name, f] of Object.entries(CHECK)) { const bad = f(all); ok(!bad.length, name + ': ' + bad.slice(0, 3).join(' | ')); }
for (const [i, it] of all.entries()) { const s = study(it.data); console.log(`  ${KEYS[i]} ${it.data.rule.padEnd(8)} shortest ${s.min} of ${it.data.budget} moves, ${s.count} ways, blind play ${(100 * s.blind).toFixed(1)} %, needed after one, two, three taps at most ${s.after.join(', ')}; ${s.positions} positions, ${s.lost.length} lost`); }
const spoil = (k, f) => { const c = items(); f(c[k - 1]); return c; }, SPOILED = {
  'the contract': () => spoil(1, it => { it.ask = 'x'.repeat(90); }),
  'both programs play alike': () => { const R = P.game.RULES.twins, f = R.tap; R.tap = (g, s, t) => { const n = f(g, s, t); return n && t[0] !== s.a[0] ? { a: n.a, b: s.b } : n; }; return [items(), () => { R.tap = f; }]; },
  'the answer is a shortest way and fits the moves': () => spoil(3, it => { it.data.budget = 5; }),
  'blind play wins at most 15 % of the time': () => spoil(8, it => { it.data.budget = 20; }),
  'no tap loses for good: every position that can be reached can still be won': () => spoil(2, it => { it.data.board = ['#...', '....', '...#', '....']; it.data.marks = [[1, 2], [0, 2], [0, 3]]; }),
  'after any three taps the moves that are left are enough': () => spoil(7, it => { it.data.budget = 9; }),
  'judge agrees with the second program on 3,000 games played at random': () => { const f = P.judge; P.judge = (it, a) => ({ right: a.length > 6 }); return [items(), () => { P.judge = f; }]; },
  'every sentence is true': () => spoil(1, it => { it.data.why = it.data.why.replace('Five', 'Four'); }),
  'the solution plays the answer to the end': () => spoil(4, it => { it.answer = it.answer.slice(0, 4); }),
  'the picture on the first page is none of the eight': () => { const f = P.cover; P.cover = () => P.thumb(items()[4], { w: 1, h: 1 }); return [items(), () => { P.cover = f; }]; },
  'the eight puzzles are the ones that were given out': () => spoil(7, it => { it.data.budget++; })
};
for (const name of Object.keys(CHECK)) { const s = SPOILED[name](), undo = typeof s[1] === 'function' ? s[1] : null; let n; try { n = CHECK[name](undo ? s[0] : s).length; } catch (e) { n = 1; } if (undo) undo(); ok(n > 0, 'spoiled on purpose, and this check did not notice: ' + name); }
end('vgames');
