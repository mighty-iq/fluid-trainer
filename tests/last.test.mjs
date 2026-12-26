/* Last move: every idea and level against the contract, against a second solver written from the rules alone, and against players who don't think.
   node tests/last.test.mjs [seeds] */
import { load, ok, end } from './load.mjs';
const TR = load(), P = TR.places.last, N = +process.argv[2] || 150, G = P.games, words = s => s.split(/\s+/).length;
const range = n => Array.from({ length: n }, (_, i) => i), xor = l => l.reduce((a, b) => a ^ b, 0);

/* ---------- a second solver, from the sentences on the screen: is the position lost for the one to move? ---------- */
const slow = (key, next, bad) => { const memo = new Map(), lost = s => { const k = key(s); if (memo.has(k)) return memo.get(k); const e = bad ? bad(s) : undefined, r = e !== undefined ? e : !next(s).some(lost); memo.set(k, r); return r; }; return lost; };
const LOST = {
  planks(d) { const cells = range(d.w * d.h).filter(c => !d.hole.includes(c)), at = new Set(cells), all = []; for (const c of cells) for (const n of d.n) { const h = range(n).map(i => c + i), v = range(n).map(i => c + i * d.w); if (c % d.w + n <= d.w && h.every(x => at.has(x))) all.push(h); if (v.every(x => at.has(x))) all.push(v); } const lost = slow(s => [...s].sort((a, b) => a - b).join(), s => all.filter(l => l.every(x => s.has(x))).map(l => new Set([...s].filter(x => !l.includes(x))))); return s => { const u = s.p.flat(); return lost(new Set(cells.filter(c => !u.includes(c)))); }; },
  rows: d => d.both ? s => [[0, 0], [1, 2], [3, 5], [4, 7]].some(p => p.join() === s.r.slice().sort((a, b) => a - b).join()) : s => { const big = s.r.some(x => x > 1), x = xor(s.r); return d.lose ? (big ? x === 0 : TR.sum(s.r) % 2 === 1) : x === 0; },
  track: d => { const lost = slow(String, i => d.a[i]); return s => lost(s.at); },
  path: d => { const lost = slow(p => p.join(), ([a, t]) => range(d.max).map(k => a + k + 1).filter(x => x < d.n && !d.hole.includes(x)).map(x => [x, t]).concat(t ? [[a, 0]] : []), ([a]) => a === d.n - 1 ? true : undefined); return s => lost([s.at, d.wait ? s.token : 0]); },
  walkers: () => s => xor(s.a.map((a, i) => s.b[i] - a - 1)) === 0,
  crate: d => { const no = (x, y) => d.hole.includes(y * d.w + x), lost = slow(p => p.join(), ([x, y]) => { const o = []; for (let i = x - 1; i >= 0 && !no(i, y); i--) o.push([i, y]); for (let i = y - 1; i >= 0 && !no(x, i); i--) o.push([x, i]); return o; }, ([x, y]) => x + y === 0 ? true : undefined); return s => lost([s.x, s.y]); },
  wall: () => { const lost = slow(c => c.join(), c => c.flatMap((h, i) => range(h).filter(j => i + j).map(j => c.map((x, k) => k < i ? x : Math.min(x, j))))); return s => lost(s.c); },
  shelves: d => { const lost = slow(b => b.join('|'), b => b.flatMap((r, i) => [...r].flatMap((x, j) => x === '.' ? [b.map((q, k) => k === i ? q.slice(0, j) + 'x' + q.slice(j + 1) : q)] : [])), b => b.some(r => r.includes('xxx')) ? true : undefined); return s => lost(d.r.map((n, i) => range(n).map(j => s.c.some(c => c[0] === i && c[1] === j) ? 'x' : '.').join(''))); },
  chain: d => { const lost = slow(p => p.join(), ([l, r]) => range(d.max).flatMap(k => [[l - k - 1, r], [l, r - k - 1]]), ([l, r]) => l < 0 || r < 0 ? true : undefined); return s => lost([d.gold - s.l, s.r - d.gold]); }
};

/* ---------- players who don't think ---------- */
const DUMB = {
  'biggest move': (it, m) => G[it.data.g].big(it.data.d, it.data.s)[0],
  'first move': (it, m) => m[0].id, 'last move': (it, m) => m[m.length - 1].id, 'middle one': (it, m) => m[m.length >> 1].id,
  'always none': (it, m) => it.data.none ? 'none' : m[0].id
};
const score = {}, luck = {}, late = { n: 0, none: 0 }, times = [], report = [];

for (const idea of P.ideas) for (let level = idea.lv[0]; level <= idea.lv[1]; level++) {
  const seen = new Set(), at = idea.id + ' ' + level, L = (luck[level] = luck[level] || { n: 0, p: 0 }); let traps = 0, first = 0;
  for (let seed = 1; seed <= N; seed++) {
    const t = performance.now(), it = TR.make('last', idea.id, level, seed); times.push(performance.now() - t);
    if (!ok(it, at + ' has no puzzle for seed ' + seed)) continue;
    const { d, s, none } = it.data, bad = TR.lint(it); ok(!bad.length, at + ' seed ' + seed + ': ' + bad[0]);
    ok(TR.same(TR.remake(it.recipe), it), at + ' comes back from its recipe'); if (seed <= 40) seen.add(JSON.stringify(it.data));
    const lost = LOST[d.g](d), all = P.all(d, s), wins = all.filter(m => m.win); ok(all.every(m => m.win === lost(m.s)), at + ' seed ' + seed + ': the second solver says something else');
    ok(it.answer === 'none' ? !wins.length : wins.some(m => m.id === it.answer), at + ': the answer'); ok(wins.length <= 2, at + ': too many ways to win'); ok(none === (level >= 7), at + ': the button "No move wins"');
    L.n++; L.p += (it.answer === 'none' ? 1 : wins.length) / (all.length + (none ? 1 : 0)); if (level >= 7) { late.n++; if (it.answer === 'none') late.none++; }
    if (it.trap) traps++;
    for (const [k, f] of Object.entries(DUMB)) { const a = f(it, all), q = (score[k] = score[k] || {})[level] = (score[k] || {})[level] || [0, 0]; q[0]++; if (P.judge(it, a).right) q[1]++; }
    if (seed <= 25) for (const m of all.concat(none ? [{ id: 'none', win: it.answer === 'none' }] : [])) {       // every answer has its run
      const r = P.run(it, m.id, P.fill(it, m.id)), moves = r.steps.filter(x => x.at === 'board' && x.show).length;
      ok(moves <= 6, at + ' plays ' + moves + ' moves'); ok(m.win ? r.end === 'right' && r.steps.every(x => x.ok) : r.end === 'breaks' && r.steps[r.steps.length - 1].ok === false, at + ' ' + m.id + ' ends as ' + r.end);
      ok(words(r.say) <= 14 && r.say.length <= 56, at + ' says too much: ' + r.say); ok(m.win || P.refuted(it, m.id), at + ': a losing move is refuted'); ok(!/undefined|null|NaN/.test(r.say + r.steps.map(x => x.show).join('') + P.plate(it, P.fill(it, m.id), { w: 336, h: 270 })), at + ': something undefined is drawn');
    }
  }
  report.push(at + ': ' + seen.size + ' of 40 differ'); ok(seen.size >= (idea.id === 'gold' ? 15 : 25), at + ': only ' + seen.size + ' of the first 40 differ'); ok(traps === N, at + ' has ' + traps + ' traps');
}
for (let l = 1; l <= 12; l++) ok(TR.ideasFor('last', l).length >= 2, 'level ' + l + ' has two ideas');
ok(!P.ideas.some(i => ['burnt', 'gate'].includes(i.id)) && P.ideas.length >= 8 && P.ideas.filter(i => i.law).every(i => i.law.id === 'never' && i.id === 'even'), 'ideas and law');
times.sort((a, b) => a - b); ok(times[times.length >> 1] < 30 && times[times.length - 1] < 200, 'speed'); ok(late.none / late.n > 0.18 && late.none / late.n < 0.32, 'no move wins in one of four: ' + (late.none / late.n).toFixed(2));

/* ---------- the script puzzle and the controls ---------- */
for (const n of ['win', 'controls']) { const it = TR.scripted('last', n), bad = TR.lint(it); ok(!bad.length, n + ': ' + bad[0]); ok(TR.same(TR.remake(it.recipe), it), n + ' comes back'); }
{ const it = TR.scripted('last', 'win'), all = P.all(it.data.d, it.data.s); ok(it.level === 2 && it.sister === 'gap' && all.filter(m => m.win).length === 1 && all.find(m => m.win).len === 1, 'win: exactly one move, and it wins at once'); ok(it.trap.answer.split('.').length === 3 && !P.judge(it, it.trap.answer).right, 'win: the tidy big one does not'); }
{ const it = TR.scripted('last', 'controls'); let w = P.start(it); for (const g of it.guide) if (g.at !== 'main') { ok(P.plate(it, w, { w: 336, h: 270 }).includes(`data-do="${g.at}"`), 'controls: ' + g.at + ' is there'); w = P.tap(it, w, g.at); } ok(P.main(it, w).ready && P.judge(it, P.value(it, w)).right, 'controls end right'); }
{ const it = TR.scripted('last', 'win'), w = P.start(it), a = P.tap(it, w, 'c1'), b = P.tap(it, a, 'c3'); ok(b.pick === '1.2.3' && P.main(it, b).ready && !P.main(it, a).ready && /end/.test(P.main(it, a).why), 'both ends lay the whole plank, and one end says what is missing'); ok(P.tap(it, b, 'c3').pick === '1.2' && P.tap(it, a, 'c4').pick === '4', 'a tap on an end takes it back, a tap too far away starts anew'); }
{ const it = TR.make('last', 'both', 8, 2), [a, b] = it.data.s.r, w = P.tap(it, P.start(it), 's0.' + (a - 1)); ok(P.tap(it, w, 's1.' + (b - 1)).pick === 'b:1' && P.tap(it, P.tap(it, w, 's1.' + (b - 1)), 's0.' + (a - 1)).pick === '0:1', 'the same number from both rows is taken with one tap each'); }
{ const it = TR.make('last', 'middle', 9, 3), w = P.start(it), a = it.answer === 'none' ? [] : it.answer.split('.'); let x = w; for (const c of a) x = P.tap(it, x, 'c' + c); ok(it.answer === 'none' || (P.value(it, x) === it.answer && P.main(it, x).ready), 'a plank is laid with two taps'); ok(P.tap(it, P.tap(it, w, 'none'), 'none').pick === null, 'a second tap takes "No move wins" back'); }

console.log(report.filter(x => +x.split(': ')[1].split(' ')[0] < 40).join(' · '));
console.log('luck per level: ' + Object.entries(luck).map(([l, x]) => l + ': ' + Math.round(100 * x.p / x.n) + '%').join('  '));
for (const [k, x] of Object.entries(score)) { const q = Object.entries(x), n = TR.sum(q.map(y => y[1][0])), g = TR.sum(q.map(y => y[1][1])); console.log(`${k}: ${Math.round(100 * g / n)}%  per level ` + q.map(([l, y]) => Math.round(100 * y[1] / y[0])).join(' ')); ok(g / n < 0.33, k + ' solves too much'); }
console.log(`make: median ${times[times.length >> 1].toFixed(1)} ms, worst ${times[times.length - 1].toFixed(0)} ms · no move wins: ${Math.round(100 * late.none / late.n)}% from level 7`);
ok(/tap a stone in each/.test(P.games.rows.rule({ both: 1 })), 'how to take from both rows');
end('last');
