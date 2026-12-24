/* Plays the app's own composer with simulated players: node tests/season.test.mjs [players] [rounds]. Uses stand-in places, so only the choosing is tested; REAL=1 plays with the real ones (slow). NEXT=1 with stand-ins for all types that are still being built, too. Exit 1 if a rule does not hold. */
import { load, ok, end, waiting } from './load.mjs';
const real = !!process.env.REAL; if (!real) globalThis.TR_FAKE_ALL = true; const TR = load(real ? [] : ['tests/fake_places.js']); if (process.env.NEXT) TR.fake.next(waiting()); const C = TR.composer, R = TR.record, L = TR.level, N = TR.lines, M = TR.measure, Q = TR.moves, P = TR.params; C.lessonsBuilt = 3;
const players = +(process.argv[2] || 60), rounds = +(process.argv[3] || 60), sum = TR.sum, mean = a => a.length ? sum(a) / a.length : 0, pc = x => Math.round(100 * x) + ' %';
function play(seed, ability, sees, perVisit) {
  const r = TR.rng('p' + seed), S = TR.store.fresh(); S.player = 'sim' + seed; S.draws.seed = seed; const out = { S, hits: {}, first: [], runs: 0, maxrun: 0, named: {}, dotted: {}, third: {}, cases: [], law: [], types: [], rounds: [], where: [0, 0], skips: 0, rematch: 0, steps: [] };
  const truth = t => ability + (out['k' + t.kind] = out['k' + t.kind] === undefined ? (r() + r() + r() - 1.5) * 0.9 : out['k' + t.kind]); let day = 100, tally = null;
  const one = step => {
    const item = TR.remake(step.recipe), t = TR.type(step.type), door = item.law && !item.law.open; let q = TR.sig(truth(t) - L.difficulty(item) + (r() + r() - 1) * 0.8); if (door) q = sees ? Math.max(q, 0.85) : Math.min(q, 0.25); if (step.shown) q = 1;
    const first = r() < q, second = !first && (step.type === 'bet' ? false : r() < 0.6), res = { first, solved: first || second, tries: first ? 1 : 2, skipped: false, fits: false, ms: t.secs[1] * 1000 * (0.7 + r() * 0.6) };
    const a = R.first(S, step, item, first, day); if (step.role === 'practice') { out.first.push(first); const k = step.slot + (step.law ? ' law' : ''); (out.hits[k] = out.hits[k] || []).push([a.expected, first ? 1 : 0, S.round]); out.runs = first ? 0 : out.runs + 1; out.maxrun = Math.max(out.maxrun, out.runs); }
    R.left(S, step, item, res, day); if (step.role === 'practice') R.pace(S, step, res.ms); res.count = { expected: a.expected }; Q.first(S, step, item, res, day); return [item, res];
  };
  for (let s; (s = R.intro(S));) { const [item, res] = one(s); if (item.law && res.tries) N.met(S, item, TR.hillOf(item.place), 0, true, res.first); S.intro++; }
  for (const p of ['teach', 'order']) { const x = C.place(S, p); x.lit = x.lit || day; }
  C.start(S, day);
  for (let n = 0; n < rounds; n++) {
    if (!out.free && !L.protectedNow(S.level, S.settings.pace)) out.free = S.round; const plan = S.plan, had = { cases: 0, laws: 0, other: 0 }; let guard = 0; out.steps.push(plan.slots.map(x => x.what).join());
    for (;;) {
      const s = plan.step; if (!s || ++guard > 9) break;
      if (s.what !== 'puzzle') had.other++;
      if (s.what === 'line') { N.name(S, s.law, 'x', S.round, day); out.named[s.law] = S.round; C.left(S, s, null, null, day); } else if (s.what === 'lesson') { Q.taught(S, s.move, day); C.left(S, s, null, null, day); }
      else { const [item, res] = one(s); if (s.role === 'case') { had.cases++; out.cases.push([S.round, day, item.idea]); } if (s.law && s.role !== 'case') had.laws++; if (s.rematch) out.rematch++; C.left(S, s, item, res, day); }
      if (plan.i < plan.slots.length) C.fill(S, day); else break;
    }
    out.law.push(had.laws); out.rounds.push({ types: plan.types.slice(), secs: plan.secs, cases: had.cases, n: plan.types.length + had.other, round: S.round });
    const fin = C.finish(S, day); for (const x of fin.joined) out.dotted[x] = S.round;
    for (const x in S.lines) if (Object.keys(S.lines[x].found).length >= 3 && !out.third[x]) out.third[x] = S.round;
    if (fin.where) { const it = plan.items.find(i => i.recipe === fin.where.recipe), seen = fin.where.key ? r() < (sees ? 0.8 : 0.25) : r() < 0.5; if (fin.where.key) { out.where[0]++; out.where[1] += seen; N.where(S, fin.where.law, fin.where.key, seen, it.first, day); } }
    S.visit.rounds++; if ((n + 1) % perVisit === 0) { day += perVisit > 2 ? 1 : 2; L.rest(S.level, day); M.visit(S, day * 864e5); }
    S.saved = JSON.parse(JSON.stringify(S.plan)); C.start(S, day);
  }
  return out;
}
const all = []; for (let i = 0; i < players; i++) all.push(play(i + 1, -1.6 + 3.6 * (i % 10) / 9, i % 3 === 0, [2, 3, 4][i % 3]));
const from9 = k => all.flatMap(o => (o.hits[k] || []).filter(h => h[2] > 9)), table = [];
for (const k of ['first', 'second', 'peak', 'last', 'second law', 'peak law']) { const h = from9(k); table.push(`${k}: expected ${pc(mean(h.map(x => x[0])))}, right ${pc(mean(h.map(x => x[1])))} (${h.length})`); }
console.log(table.join('\n')); console.log('seconds a round', TR.med(all.flatMap(o => o.rounds.filter(r => r.round > 3).map(r => r.secs))));
for (const k of ['first', 'second', 'peak', 'last']) { const h = from9(k), want = P.start.luck + (1 - P.start.slip - P.start.luck) * P.round.targets[k];      // the target is the chance of knowing it; a slip or luck comes on top (TR.level.expected)
  ok(Math.abs(mean(h.map(x => x[1])) - want) < 0.07, `right first time in ${k}: ${pc(mean(h.map(x => x[1])))}, wanted about ${pc(want)}`); }
ok(all.every(o => o.rounds[0].types.join() === 'missing.figures,bet,probe.machines,order.grids'), 'round 1 is the script'); ok(all.every(o => o.named.key === 2), 'the first line gets its name in round 2');
ok(mean(all.map(o => o.named.order && o.named.order <= 11 ? 1 : 0)) > 0.87, 'the second line has its name by round 11 (94 % of 240 players, give or take 3 with 60): ' + pc(mean(all.map(o => o.named.order && o.named.order <= 11 ? 1 : 0)))); ok(all.every(o => o.dotted.order >= 7 || o.free <= o.dotted.order), 'order is dotted at the end of round 7 or later, earlier only for players who were out of the protected start in that round');
ok(mean(all.map(o => o.named.never ? 1 : 0)) > 0.75, `the third line gets a name: ${pc(mean(all.map(o => o.named.never ? 1 : 0)))}, round ${TR.med(all.filter(o => o.named.never).map(o => o.named.never))}`); ok(all.every(o => Object.keys(o.named).concat(Object.keys(o.dotted)).every(x => TR.laws[x].say.length === 4)), 'a law without sentences is never drawn or named');
ok(all.every(o => { const d = {}; for (const [rd, day] of o.cases) if (rd > 8) d[day] = (d[day] || 0) + 1; return Object.values(d).every(n => n <= P.case.per_day); }), 'at most two cases a day after the script'); ok(all.every(o => o.rounds.every(r => r.cases <= 1)), 'at most one case a round');
ok(all.every(o => o.law.every(n => n <= 1)), 'at most one law puzzle a round'); ok(all.every(o => o.rounds.every(r => new Set(r.types).size === r.types.length)), 'no type twice in a round');
ok(all.every(o => o.rounds.slice(3).every(r => r.n >= 3 && r.n <= 5)), 'three to five things a round'); ok(mean(all.map(o => o.maxrun >= 5 ? 1 : 0)) < 0.12, 'five misses in a row: ' + pc(mean(all.map(o => o.maxrun >= 5 ? 1 : 0))) + ' of players');
const share = {}; for (const o of all) for (const r of o.rounds.slice(9)) for (const t of r.types) share[t] = (share[t] || 0) + 1; const pr = TR.registry.filter(t => !t.case).map(t => share[t.id] || 0); console.log('types after round 9:', TR.registry.map(t => t.id + ' ' + (share[t.id] || 0)).join(', ')); 
/* New types come one by one (PLAN §7): a kind nobody has met first; every kind is met before a second type of a known kind; none stays away for good. */
const real27 = TR.registry.filter(t => !t.case && t.status === 'live'), met = o => o.S.open.filter(x => !TR.type(x).case).length, N27 = P.novelty, due = Math.min(real27.length, 7 + Math.floor(mean(all.map(o => o.S.puzzles)) / N27.then_every * 0.7));
console.log('types met after ' + rounds + ' rounds, median', TR.med(all.map(met)), 'of', real27.length, '| in play', TR.med(all.map(o => C.active(o.S).length))); ok(TR.med(all.map(met)) >= due, `types met: ${TR.med(all.map(met))}, at least ${due}`);
ok(all.every(o => { const A = C.active(o.S).map(TR.type), k = {}; for (const t of A) k[t.kind] = (k[t.kind] || 0) + 1; return A.length <= N27.active_max && A.filter(t => t.role === 'solver').length <= N27.active_solver_max && Object.values(k).every(n => n <= N27.active_of_one_kind_max); }), 'at most twelve types in play, seven of them solving, two of a kind');
if (real27.length > 12) { const seen = real27.map(t => sum(all.map(o => o.S.open.includes(t.id) ? 1 : 0))); ok(rounds < 150 || Math.min(...seen) > players * 0.6, 'every type is met by most players'); } else ok(Math.min(...pr) > 0.3 * mean(pr), 'no type is left out');
ok(all.filter((_, i) => i % 3 === 0).every(o => o.where[0] > 0), 'Where? is asked'); ok(mean(all.map(o => o.rematch)) > 1, 'rematches come back: ' + mean(all.map(o => o.rematch)).toFixed(1) + ' a player'); ok(all.every(o => JSON.stringify(o.S).length < 60000), 'the core stays small: ' + Math.max(...all.map(o => JSON.stringify(o.S).length)));
if (process.env.V) { for (const o of all.slice(0, 40)) o.rounds.forEach((r, i) => { if (r.n < 3 && i > 2 || r.n > 5 || o.law[i] > 1) console.log(r.round, r.types.join(), o.steps[i], 'laws', o.law[i], Math.round(r.secs)); }); }
const early = all.map(o => o.first.slice(0, 20)); console.log('first twenty first tries right:', pc(mean(early.flat().map(Number))), '| strong third:', pc(mean(all.filter((_, i) => i % 10 > 6).flatMap(o => o.first.slice(0, 20)).map(Number)))); end('season');
