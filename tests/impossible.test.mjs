/* Impossible?: every idea and level against the contract; "can" against a second checker that knows each system by a formula or a plain search of its own;
   every reason against hundreds of random moves; and players who don't think.   node tests/impossible.test.mjs [seeds] */
import { load, ok, end } from './load.mjs';
const TR = load(), P = TR.places.impossible, N = +process.argv[2] || 150, S = P.systems, words = s => s.split(/\s+/).length;
const range = n => Array.from({ length: n }, (_, i) => i), odd = x => ((x % 2) + 2) % 2, sum = TR.sum;

/* ---------- a second checker: can this start reach the goal? Written from the rules, without the search of the app ---------- */
const hops = (d, from) => { const [a, b] = d.leap, J = [[a, b], [b, a]].flatMap(([x, y]) => [[x, y], [-x, y], [x, -y], [-x, -y]]), D = Array(d.w * d.h).fill(-1), go = [from]; D[from] = 0; for (const c of go) for (const [x, y] of J) { const X = c % d.w + x, Y = Math.floor(c / d.w) + y, t = Y * d.w + X; if (X >= 0 && Y >= 0 && X < d.w && Y < d.h && !(d.hole || []).includes(t) && D[t] < 0) { D[t] = D[c] + 1; go.push(t); } } return D; };
const seats = (d, s) => { const link = range(d.n).map(i => [i]), all = d.ring ? range(d.n) : range(d.n - d.gap); for (const i of all) { const j = (i + d.gap) % d.n, a = link.find(l => l.includes(i)), b = link.find(l => l.includes(j)); if (a !== b) { a.push(...b); link.splice(link.indexOf(b), 1); } } return link.every(l => l.every(i => l.some(j => d.goal[j] === s[i]))); };
const cover = (w, c) => { const F = new Set(c), go = () => { let x = null; for (const y of c) if (F.has(y)) { x = y; break; } if (x === null) return true; F.delete(x); for (const t of [x % w < w - 1 ? x + 1 : -1, x + w]) if (F.has(t)) { F.delete(t); if (go()) return true; F.add(t); } F.add(x); return false; }; return go(); };
const CAN = {
  seats, table: seats,
  cups: (d, s) => { const down = s.filter(x => !x).length; return d.near || d.k % 2 === 0 ? down % 2 === 0 : d.n > d.k || down === d.n; },
  board: (d, s) => hops(d, d.goal)[s] >= 0,
  drops: (d, s) => s.filter(x => x[1]).length % 2 === 0,
  dials: (d, s) => sum(s) % 4 === 0,
  bowls: (d, s) => { const l = s.map(x => x.length), t = sum(l); return t % d.n === 0 && l.every(x => (x - t / d.n) % d.k === 0); },
  meet: (d, s) => { const c = range(3).map(t => s.filter(x => x === t).length); return [[0, 1], [1, 2], [0, 2]].some(([a, b]) => (c[a] - c[b]) % 3 === 0); },
  panel: (d, s) => range(d.n - 1).every(y => range(d.n - 1).every(x => odd(s[y * d.n + x] + s[y * d.n + x + 1] + s[(y + 1) * d.n + x] + s[(y + 1) * d.n + x + 1]) === 0)),
  garden: (d, s) => s[0] + s[2] === s[1] + s[3],
  tiles: (d, s) => cover(d.w, s.c)
};
/** Plain search for the length of the shortest way: no keys of the app, states as they are drawn. */
const PLAIN = { drops: s => s.map(x => x[1]).sort().join(''), bowls: s => s.map(x => x.length).join('-'), meet: s => [...s].sort().join('') };
const dist = (sys, d, s) => { const g = S[sys], key = x => (PLAIN[sys] || JSON.stringify)(x); let ring = [s]; const seen = new Set([key(s)]); for (let n = 0; ring.length; n++) { if (ring.some(x => g.done(d, x))) return n; const next = []; for (const x of ring) for (const m of g.moves(d, x)) { const k = key(m[1]); if (!seen.has(k)) { seen.add(k); next.push(m[1]); } } ring = next; } return -1; };

const DUMB = {
  'all can, first on offer': it => it.data.starts.map(() => 1),
  'nearly finished = can': it => it.trap.answer.m, 'nearly finished = can’t': it => it.trap.answer.m.map(x => 1 - x),
  'first two can': () => [1, 1, 0, 0], 'the two that look worst': it => { const g = S[it.data.sys], n = it.data.starts.map((s, i) => [g.near(it.data.d, s), i]).sort((a, b) => a[0] - b[0]).slice(0, 2).map(x => x[1]); return range(4).map(i => n.includes(i) ? 1 : 0); }
};
const score = {}, times = [], turned = [0, 0], kinds = {}, r = TR.rng('walks'), pieces = { seats: s => s.length, table: s => s.length, cups: s => s.length, board: () => 1, drops: s => s.length, dials: s => s.length, bowls: s => sum(s.map(x => x.length)), meet: s => s.length, panel: s => s.length, garden: s => sum(s), tiles: s => s.p.length };
let pat = {}, luck = 0, count = 0; const proof = {}, long = [0, 0], walks = [0, 0];

for (const idea of P.ideas) for (let level = idea.lv[0]; level <= idea.lv[1]; level++) {
  const at = idea.id + ' ' + level, seen = new Set(); let same = true;
  for (let seed = 1; seed <= N; seed++) {
    const t = performance.now(), it = TR.make('impossible', idea.id, level, seed); times.push(performance.now() - t); if (!ok(it, at + ' has no puzzle for seed ' + seed)) continue;
    const D = it.data, d = D.d, g = S[D.sys], bad = TR.lint(it), here = at + ' seed ' + seed; ok(!bad.length, here + ': ' + bad[0]); ok(TR.same(TR.remake(it.recipe), it), here + ' comes back from its recipe'); if (seed <= 40) seen.add(JSON.stringify([it.ask, D]));
    ok(D.starts.every((s, i) => CAN[D.sys](d, s) === !!D.can[i]), here + ': the second checker says ' + D.starts.map(s => +CAN[D.sys](d, s)) + ', the puzzle ' + D.can);
    ok(new Set(D.starts.map(s => JSON.stringify(s))).size === 4 && D.starts.every(s => !g.done(d, s)), here + ': four different starts, none finished'); pat[sum(D.can)] = (pat[sum(D.can)] || 0) + 1;
    turned[0]++; if (it.law && it.law.turned) turned[1]++; ok(it.law && it.law.without && !P.judge(it, it.law.without).right, here + ': the wrong door is wrong');
    ok(idea.law.holds[0] === 1 && (it.law.holds ? it.law.holds[0] === 0 && !!it.law.breaks[0] && !D.reasons : !!D.reasons), here + ': the sentences of the law belong to this puzzle');
    ok(/^You say /.test(P.tools(it, P.fill(it, it.answer), {}).replace(/<[^>]+>/g, '')) && !/data-ui|undefined/.test(P.tools(it, P.start(it), {})), here + ': the second question speaks about the marks of the player');
    /* after the last look, 26 December 2026: no reason beside the right one is a proof, too. A number that changes only in twos or threes and never fits the goal's is one: seven free fields and planks of two. The states are searched here */
    if (seed <= 80 && D.reasons) D.starts.forEach((s, i) => { if (D.can[i]) return; if (D.sys === 'tiles') ok(s.c.length % 2 === 0 || !D.reasons[i].o.includes('count'), here + ': an odd number of fields proves it, too'); const all = [s], keys = new Set([JSON.stringify(s)]); for (const x of all) { if (all.length > 3000) break; for (const m of g.moves(d, x)) { const k = JSON.stringify(m[1]); if (!keys.has(k)) { keys.add(k); all.push(m[1]); } } } const goals = g.goals ? g.goals(d, s) : [d.goal]; for (const id of D.reasons[i].o) { if (id === D.reasons[i].right) continue; const T = P.thing(D.sys, id), v = T.f(d, s); if (typeof v !== 'number') continue; for (const n of [2, 3]) ok(!all.every(x => (T.f(d, x) - v) % n === 0) || goals.some(x => (T.f(d, x) - v) % n === 0), `${idea.id}: “${T.text(d)}” is a proof, too: it only changes in steps of ${n}`); } });
    { const k = D.kind === 'why' && D.reasons ? D.reasons[D.order.find(i => !D.can[i])].right : null; if (D.sys === 'garden') ok(/lead/.test(D.good) === (k !== 'odd') && /odd/.test(D.good) === (k === 'odd'), here + ': “' + D.good + '” is another reason than ' + k); if (D.sys === 'tiles') ok(/light/.test(D.good) === (k !== 'odd') && (k === null || /light/.test(D.why) === (k !== 'odd')), here + ': “' + D.good + '” is another reason than ' + k); if (D.sys === 'dials') ok(/total/.test(D.good) === (k !== 'flat'), here + ': “' + D.good + '” is another reason than ' + k); }
    /* the second question */
    const q = P.step(it, D.can); kinds[q.kind] = (kinds[q.kind] || 0) + 1; ok(q.o.length >= 3 && q.o.filter(o => o.id === q.right).length === 1 && new Set(q.o.map(o => o.text)).size === q.o.length, here + ': one right option');
    if (q.kind === 'why') { const T = q.o.map(o => P.thing(D.sys, o.id.slice(1))), w = proof[idea.id] = proof[idea.id] || {}; ok(new Set(T.map(t => t.g)).size === T.length, here + ': two reasons sound alike'); w[q.right] = (w[q.right] || 0) + 1; long[0]++; if (Math.max(...q.o.map(o => o.text.length)) === q.o.find(o => o.id === q.right).text.length && q.o.filter(o => o.text.length === q.o.find(x => x.id === q.right).text.length).length === 1) long[1]++; } count++; luck += 1 / 15 / q.o.length;
    if (seed <= 60) {
      if (q.kind === 'way') { const s = D.starts[q.row], n = dist(D.sys, d, s); for (const o of q.o) { const t = g.moves(d, s).find(m => 'w' + m[0] === o.id)[1], x = dist(D.sys, d, t); ok((o.id === q.right) === (x === n - 1), here + ': way ' + o.text); } }
      D.starts.forEach((s, i) => { if (D.can[i] || !D.reasons) return; for (const id of D.reasons[i].o) {
        const f = x => JSON.stringify(P.thing(D.sys, id).f(d, x)), v = f(s); let x = s, moved = false; for (let k = 0; k < 240; k++) { const m = g.moves(d, x); if (!m.length) { x = s; continue; } x = r.pick(m)[1]; if (f(x) !== v) { moved = true; break; } if (D.sys === 'garden' && r.chance(0.1)) x = s; }
        if (id === D.reasons[i].right) ok(!moved && !P.fits(D.sys, d, id, s), here + ': ' + id + ' does change'); else ok(moved || P.fits(D.sys, d, id, s), here + ': ' + id + ' never changes and is a reason too'); } });
      if (pieces[D.sys] && idea.law.holds[1]) { const n = pieces[D.sys](D.starts[0]); let x = D.starts[0]; for (let k = 0; k < 6; k++) { const m = g.moves(d, x); if (m.length) x = r.pick(m)[1]; } if (pieces[D.sys](x) !== n) same = false; }
      /* every set of marks has its run */
      for (let b = 1; b < 16; b++) { const m = range(4).map(i => b >> i & 1), w = P.step(it, m), a = { m, s: w ? r.pick(w.o).id : null }, run = P.run(it, a, P.fill(it, a)), good = P.judge(it, a).right; ok(good ? run.end === 'right' && run.steps.every(x => x.ok) : run.end === 'breaks' && run.steps[run.steps.length - 1].ok === false, here + ' ' + JSON.stringify(a) + ' ends as ' + run.end); ok(new Set(run.steps.map(x => x.t)).size <= 9 && words(run.say) <= 14 && run.say.length <= 56, here + ' plays ' + run.steps.length + ' steps: ' + run.say); if (!good) { ok(P.refuted(it, a), here + ': wrong, and nothing refutes it'); ok(run.work.p === 'mark' ? run.work.m[run.work.set[0]] === D.can[run.work.set[0]] : TR.same(run.work.m, D.can) && run.work.no[0] === a.s, here + ': the second try keeps what is settled'); const i = m.findIndex((x, k) => x > D.can[k]); if (i >= 0 && m.findIndex((x, k) => x !== D.can[k]) === i) { const n = new Set(run.steps.map(x => x.t)).size; walks[0]++; if (n > 2 || (n === 1 && /move at all/.test(run.say) && !g.moves(d, D.starts[i]).length)) walks[1]++; else walks.push(here + ' ' + i); } } ok(!/undefined|NaN|null/.test(run.say + run.steps.map(x => x.show).join('') + P.plate(it, run.work || P.fill(it, a), { w: 336, h: 260 }) + P.tools(it, P.fill(it, a), { w: 336, h: 180 })), here + ': something undefined is drawn'); }
    }
    for (const [k, f] of Object.entries(DUMB)) { const m = f(it), w = m.some(Boolean) ? P.step(it, m) : null, z = (score[k] = score[k] || {}), y = (z[level] = z[level] || [0, 0, 0]); y[0]++; if (TR.same(m, D.can)) { y[1]++; if (w && w.o[0].id === w.right) y[2]++; } }
  }
  ok(seen.size === 40, at + ': only ' + seen.size + ' of the first 40 differ'); ok(!idea.law.holds[1] || same, at + ': the number of pieces does change');
  ok(idea.law.holds.every((h, i) => h || idea.law.breaks[i]), at + ': a sentence that fails says why');
}
for (let l = 1; l <= 12; l++) ok(TR.ideasFor('impossible', l).length >= 2, 'level ' + l + ' has two ideas');
ok(new Set(P.ideas.map(i => i.id)).size >= 8 && Object.keys(S).length >= 6, 'ideas and systems');
times.sort((a, b) => a - b); ok(times[times.length >> 1] < 30 && times[times.length - 1] < 200, 'speed ' + times[times.length - 1]); ok(turned[1] / turned[0] > 0.25 && turned[1] / turned[0] < 0.45, 'one in three is turned: ' + (turned[1] / turned[0]).toFixed(2)); ok(luck / count < 1 / 16, 'luck');
const most = Object.fromEntries(Object.entries(proof).map(([k, w]) => [k, Math.max(...Object.values(w)) / sum(Object.values(w))])); ok(Object.values(most).every(x => x < 0.67), 'one reason is right too often: ' + JSON.stringify(most)); ok(long[1] / long[0] < 0.25, 'the right reason is the longest text too often: ' + (long[1] / long[0]).toFixed(2));
ok((pat[4] || 0) / count < 0.1, 'all four can'); ok(walks[1] === walks[0], 'a wrong "can" always plays some moves: ' + walks.slice(0, 6));

/* ---------- the script puzzle and the controls ---------- */
for (const n of ['home', 'controls']) { const it = TR.scripted('impossible', n), bad = TR.lint(it); ok(!bad.length, n + ': ' + bad[0]); ok(TR.same(TR.remake(it.recipe), it), n + ' comes back'); ok(it.data.starts.every((s, i) => CAN[it.data.sys](it.data.d, s) === !!it.data.can[i]), n + ': can and can’t'); }
{ const it = TR.scripted('impossible', 'home'), all = []; const go = (a, l) => { if (!l.length) return all.push(a); l.forEach((x, i) => go(a.concat(x), l.filter((_, k) => k !== i))); }; go([], [...'ABCDE']); ok(all.length === 120 && all.filter(s => CAN.seats(it.data.d, s)).length === 12, '12 of the 120 orders get home'); ok(it.level === 2 && it.sister === 'leap' && it.data.starts.length === 2, 'home: two rows, level 2'); ok(TR.same(it.law.without.m, [1, 0]), 'home: the wrong door is row 1'); }
{ const it = TR.scripted('impossible', 'controls'); let w = P.start(it); for (const x of it.guide) { ok(x.at === 'main' || (P.plate(it, w, { w: 336, h: 260 }) + P.tools(it, w, { w: 336, h: 140 })).includes(`data-do="${x.at}"`), 'controls: ' + x.at + ' is there'); if (x.at !== 'main') w = P.tap(it, w, x.at); else if (!P.main(it, w).final) w = P.tap(it, w, 'main'); } ok(P.main(it, w).ready && P.judge(it, P.value(it, w)).right, 'controls end right'); }
{ const it = TR.make('impossible', 'leap', 2, 4), w = P.start(it); ok(!P.main(it, w).ready && P.main(it, w).why && P.tap(it, w, 'o0') === w, 'nothing moves before the marks are set'); const n = P.tap(it, P.tap(it, w, 's0'), 'main'); ok(n.fixed && P.tap(it, n, 'o1').fixed && P.tap(it, n, 's1') === n, 'no way back to the marks once the reasons are there'); ok(!/can’t/.test(P.plate(it, w, { w: 336, h: 260 }).replace(/aria-label="[^"]*"/g, '')), 'nothing is marked at the start'); }
{ const [, , a] = S.seats.demo({ n: 6, gap: 3 }); ok(a.join('') === 'DBCA', 'the example of "far" has two between'); }

console.log('the right reason, commonest share: ' + Object.entries(most).map(([k, x]) => k + ' ' + Math.round(100 * x) + '%').join(' ') + ' · longest text ' + Math.round(100 * long[1] / long[0]) + '%');
console.log('turned: ' + Math.round(100 * turned[1] / turned[0]) + '% · second question: ' + JSON.stringify(kinds) + ' · how many can: ' + JSON.stringify(pat) + ' · luck ' + (100 * luck / count).toFixed(1) + '%');
for (const [k, z] of Object.entries(score)) { const q = Object.entries(z), n = sum(q.map(y => y[1][0])); console.log(`${k}: marks ${Math.round(100 * sum(q.map(y => y[1][1])) / n)}%, with the second question ${(100 * sum(q.map(y => y[1][2])) / n).toFixed(1)}%  marks per level ` + q.map(([l, y]) => Math.round(100 * y[1] / y[0])).join(' ')); ok(sum(q.map(y => y[1][2])) / n < 0.1, k + ' solves too much'); }
console.log(`make: median ${times[times.length >> 1].toFixed(1)} ms, worst ${times[times.length - 1].toFixed(0)} ms`);
end('impossible');
