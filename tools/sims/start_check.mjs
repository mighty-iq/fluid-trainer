/* Start check: does the app find a new player's level, and what do the first rounds feel like? Plays the app's own composer with simulated players: the rule for the start as it was in the first two builds against the one in js/engine/level.js.
     node tools/sims/start_check.mjs [players per cell, default 120] > docs/dev/receipts/start_level.txt      after every change of `start` or `recovery` in params.json and of js/engine/level.js; must exit 0
     node tools/sims/start_check.mjs 60 --as-before      puts the old rule in the place of the new one: must exit 1, otherwise the limits below are worth nothing
     REAL=1 node tools/sims/start_check.mjs 10           with the real puzzles (slow)
   Levels, laws, script and order are the real ones; only the pictures are left out. How people differ, slip and learn is assumed: see play(). */
import { load } from '../../tests/load.mjs';
const TR = load(), { composer: C, record: R, level: L, lines: N, params: P, sum, sig } = TR, NEW = Object.assign({}, L), args = process.argv.slice(2), n = +(args.find(a => /^\d+$/.test(a)) || 120);
if (!process.env.REAL) for (const p of Object.values(TR.places)) for (const i of p.ideas) i.draw = r => ({ ask: '', data: { x: r.int(1e9) }, answer: 1, d: 0.2 + 0.6 * r(), setting: i.setting, law: i.law ? { without: 0 } : null });

/* ---------- the rule before: half a logit up for a right answer that was expected at most nine times in ten, a whole one back at the first miss, 0.7 more at a second one within four puzzles, nothing below 85 % until the end of round 8 ---------- */
let round = 0; const V = P.level, at = (o, k, d) => o[k] === undefined ? d : o[k], keys = type => { const t = TR.type(type); return { k: 'k' + t.kind, w: t.world || t.place }; };
const OLD = {
  start: () => ({ G: V.start, uG: 1, K: {}, uK: {}, W: {}, uW: {}, steps: 0, climbing: true, settle: 0, miss: 0, last5: [], off: [], day: null, tries: null }),
  answer(L, type, item, ok, expected) {
    const { k, w } = keys(type), before = TR.clone(L), exp = expected === undefined || expected === null ? NEW.expected(L, type, NEW.difficulty(item)) : expected, U = V.catch_up, off = (ok ? 1 : 0) - exp, door = !!(item.law && !item.law.open);
    if (!door) L.off = L.off.concat([[+off.toFixed(2), +(exp * (1 - exp)).toFixed(3)]]).slice(-U.of_last);
    const z = sum(L.off.map(x => x[0])) / Math.sqrt(Math.max(0.3, sum(L.off.map(x => x[1])))), boost = L.off.length >= 5 && z * off > 0 && Math.abs(z) > U.from ? Math.min(U.most, 1 + (Math.abs(z) - U.from) * 2.5) : 1, step = (u, share) => V.k0 * (V.sure + V.unsure * u) * share * off * (door ? V.law_counts : boost);
    L.G += step(L.uG, V.shares.overall); L.K[k] = (at(L.K, k, 0) + step(at(L.uK, k, 1), V.shares.kind)) * 0.995; L.W[w] = (at(L.W, w, 0) + step(at(L.uW, w, 1), V.shares.world)) * 0.995;
    L.uG = Math.max(0, L.uG - V.overall.fall_per_answer); L.uK[k] = Math.max(0, at(L.uK, k, 1) - V.offset.fall_per_answer); L.uW[w] = Math.max(0, at(L.uW, w, 1) - V.offset.fall_per_answer);
    if (L.climbing) { if (ok && exp > 0.9 + 1e-9) { /* too easy to count */ } else if (ok && L.steps < 6) { L.G += 0.5; L.steps++; } else { L.climbing = false; if (!ok) { L.G -= 1; L.settle = 4; } } }
    else if (L.settle) { L.settle--; if (!ok) { L.G -= 0.7; L.settle = 0; } }
    L.miss = ok ? 0 : L.miss + 1; L.last5 = L.last5.concat(ok ? 1 : 0).slice(-5); return { expected: exp, before };
  },
  protectedNow: L => L.climbing || round <= (L.steps >= 4 ? 2 : 8),
  target(L, p, T) { if (L.climbing) p = Math.max(p, 0.9); else if (OLD.protectedNow(L)) p = Math.max(p, 0.85); return L.miss >= 2 ? 0.9 : NEW.hard(L) ? Math.max(p, T.last) : p; }
};
/* before, a place in which every puzzle hides a law could come in the protected rounds too, and a tap on Harder left the puzzle on the card and the script as they were */
const pick = C.pickType, pickBefore = (...x) => { const keep = L.protectedNow; L.protectedNow = () => false; const t = pick(...x); L.protectedNow = keep; return t; };

/* ---------- one player ---------- */
const ABILITIES = [-3, -2, -1, 0, 1, 2, 3], MARKS = [8, 14, 25, 40], ROUNDS = 12, mean = a => a.length ? sum(a) / a.length : NaN;
/** People differ from kind to kind (SD 0.45), puzzles from their written difficulty (SD 0.33). Slips: 5 to 10 % of all puzzles go wrong whatever they are. A fast learner gains 0.015 with every puzzle and 0.05 more in its kind. One in three sees the law behind a wrong door (85 % right), the others are right one time in four.
    o: { miss: this counted try goes wrong, harder: the round after which Harder is tapped, update: the round after which the app is updated from the old rule to the new one } */
function play(rule, ability, slips, fast, seed, o = {}) {
  const use = x => { Object.assign(L, NEW, x); C.pickType = x === OLD ? pickBefore : pick; }; use(o.update ? OLD : rule); const r = TR.rng('start' + seed), S = TR.store.fresh(); S.player = 'sim' + seed; S.draws.seed = seed; S.level = L.start();
  const kinds = {}, slip = slips ? 0.05 + 0.05 * r() : 0, sees = r() < 1 / 3, per = 2 + Math.floor(r() * 3), out = { rows: [], at: {}, run: 0, longest: 0, hard: [] }; let day = 100, count = 0, gain = 0;
  const truth = t => ability + gain + (kinds[t.kind] = kinds[t.kind] || { off: (r() + r() + r() - 1.5) * 0.9, n: 0 }).off + Math.min(1.2, (fast ? 0.05 : 0) * kinds[t.kind].n);
  const one = step => {
    const item = TR.remake(step.recipe), t = TR.type(step.type), door = item.law && !item.law.open; let q = sig(truth(t) - L.difficulty(item) + (r() + r() - 1) * 0.8); if (door) q = sees ? Math.max(q, 0.85) : Math.min(q, 0.25); const real = q; q *= 1 - slip; if (step.shown) q = 1;
    let first = r() < q; const again = r() < 0.6; if (step.role === 'practice' && count + 1 === o.miss) first = false; const second = !first && step.type !== 'bet' && again, res = { first, solved: first || second, tries: first ? 1 : 2, skipped: false, fits: false, ms: t.secs[1] * 1000 * (0.7 + r() * 0.6) };
    R.first(S, step, item, first, day); R.left(S, step, item, res, day); if (step.role !== 'practice') return [item, res];
    R.pace(S, step, res.ms); count++; kinds[t.kind].n++; if (fast) gain += 0.015; out.run = first ? 0 : out.run + 1; out.longest = Math.max(out.longest, out.run);
    out.rows.push({ round: S.round, slot: step.slot, level: item.level, real, first, door: !!door, p: step.p }); if (MARKS.includes(count)) out.at[count] = S.level.G - (ability + gain); return [item, res];
  };
  for (let s; (s = R.intro(S));) { const [item, res] = one(s); if (item.law) N.met(S, item, item.place, 0, true, res.first); S.intro++; }
  for (const p of ['teach', 'order']) { const x = C.place(S, p); x.lit = x.lit || day; }
  round = 1; C.start(S, day);
  for (let k = 0; k < ROUNDS; k++) {
    for (let guard = 0; S.plan.step && guard < 9; guard++) {
      const s = S.plan.step;
      if (s.what === 'line') { N.name(S, s.law, 'x', S.round, day); C.left(S, s, null, null, day); } else if (s.what === 'lesson') { S.lessons.push({}); C.left(S, s, null, null, day); } else { const [item, res] = one(s); C.left(S, s, item, res, day); }
      if (S.plan.i < S.plan.slots.length) C.fill(S, day); else break;
    }
    out.hard.push(L.hard(S.level) ? 1 : 0); C.finish(S); if ((k + 1) % per === 0) { day++; L.rest(S.level, day); } round = S.round + 1; C.start(S, day);
    if (o.harder === S.round - 1) { const was = S.plan.step; S.settings.pace = 'harder'; if (rule !== OLD) C.again(S); out.card = [was, S.plan.step]; }
    if (o.update === S.round - 1) { out.old = S.level.G - (ability + gain); delete S.level.tries; use(rule); C.fill(S, day); out.now = S.level.G - (ability + gain); }
  }
  out.S = S; return out;
}
const many = (count, rule, a, slips, fast, o) => Array.from({ length: count }, (_, i) => play(rule, a, slips, fast, 1000 * (a + 5) + i, o)), rows = (ps, from, to) => ps.flatMap(p => p.rows.filter(x => x.round >= from && x.round <= to)), first = x => mean(x.map(y => y.first ? 1 : 0)), heights = (ps, from, to) => mean(rows(ps, from, to).filter(x => ['second', 'peak'].includes(x.slot) && !x.door).map(x => x.level));
const cell = (rule, a, slips, fast) => {
  const ps = many(n, rule, a, slips, fast), run = ps.map(p => p.longest).sort((x, y) => x - y);
  return { err: MARKS.map(m => mean(ps.filter(p => m in p.at).map(p => Math.abs(p.at[m])))), right: first(rows(ps, 1, 8)), by: [1, 2, 3, 4, 5, 6, 7, 8].map(k => first(rows(ps, k, k))), easy: mean(rows(ps, 3, 8).map(x => x.real > 0.9 ? 1 : 0)), run: [run[n >> 1], run[Math.floor(0.9 * n)]], run4: mean(ps.map(p => p.longest >= 4 ? 1 : 0)), hard: mean(ps.flatMap(p => p.hard.slice(0, 8))), hard3: mean(ps.map(p => p.hard[2])), level: [3, 4, 6, 8].map(k => heights(ps, k, k)) };
};

/* ---------- help: a player whose truth never changes, in nine kinds, usual targets ---------- */
const TYPES = ['teach.figures', 'order.grids', 'missing.figures', 'probe.machines', 'last', 'truth', 'knows', 'who', 'barter'];
function helpTaker(a, how, seed) {
  Object.assign(L, NEW); const r = TR.rng('help' + a + ':' + seed), S = L.start(), T = P.round.targets, err = [];
  for (let j = 0; j < 200; j++) {
    const type = TYPES[(j * 4 + seed) % 9], item = { level: L.levelFor(S, type, L.target(S, T[['first', 'second', 'peak', 'last'][j % 4]], T, 'normal')), d: 0.5 }, ok = r() < sig(a - L.difficulty(item)), help = how === 'third' ? r() < 1 / 3 : how === 'misses' && !ok;
    if (help) L.helped(S, type, item); else L.answer(S, type, item, ok); err.push(mean(TYPES.map(t => L.ability(S, t))) - a);
  }
  return [mean(err.slice(0, P.start.puzzles)), mean(err.slice(P.start.puzzles, 100)), mean(err.slice(100))];
}

/* ---------- the tables and the limits ---------- */
if (process.argv[1].endsWith('start_check.mjs')) {
  const FAILS = [], check = (name, value, ok, want) => { console.log(`   ${ok ? 'ok  ' : 'FAIL'}  ${name}: ${value}  (wanted ${want})`); if (!ok) FAILS.push(name); }, pc = x => Math.round(100 * x), f2 = x => x.toFixed(2), f1 = x => x.toFixed(1), pad = (x, k) => String(x).padStart(k), pair = (a, b, k) => pad(a, k) + ' > ' + pad(b, k);
  const NOW = args.includes('--as-before') ? OLD : {}, G = [['No slips, slow learners', 0, 0], ['No slips, fast learners', 0, 1], ['Slips of 5 to 10 %, slow learners', 1, 0], ['Slips of 5 to 10 %, fast learners', 1, 1]], all = [];
  console.log(`Start check: ${n} simulated players per line, ${ROUNDS} rounds on the app's own composer. Every pair reads: before > now.${NOW === OLD ? '  THE OLD RULE PLAYS BOTH SIDES.' : ''}\nAbility and level in logits; one height of the app is ${V.logits_per_level}, a new player starts at ${V.start}. "Too easy": this player gets such a puzzle right more than nine times in ten, slips aside.\n`);
  const head = 'ability | how far the level is off after 8, 14, 25 and 40 puzzles   | right first | too easy,   | rounds that end with   | longest run of misses: | heights of the second and peak puzzles\n        |                                                           | time, r 1-8 | r 3-8       | three misses in five   | middle, nine in ten    | in rounds 3, 4, 6, 8';
  for (const [name, slips, fast] of G) { console.log(name + '\n' + head); for (const a of ABILITIES) { const o = cell(OLD, a, slips, fast), w = cell(NOW, a, slips, fast); all.push({ a, slips, fast, o, w }); console.log(`   ${pad(a, 2)}   | ${MARKS.map((_, i) => pair(f2(o.err[i]), f2(w.err[i]), 4)).join('   ')}  | ${pair(pc(o.right), pc(w.right), 2)} %  | ${pair(pc(o.easy), pc(w.easy), 2)} %  | ${pair(pc(o.hard), pc(w.hard), 2)} %              | ${o.run.join(', ')} > ${w.run.join(', ')}            | ${o.level.map(f1).join(' ')} > ${w.level.map(f1).join(' ')}`); } console.log(''); }
  console.log('Right first time in each of the rounds 1 to 8, slow learners\nability | no slips: before                  | now                               | slips: before                     | now');
  for (const a of ABILITIES) { const [x, y] = [0, 1].map(s => all.find(c => c.a === a && c.slips === s && !c.fast)); console.log(`   ${pad(a, 2)}   |${[x.o, x.w, y.o, y.w].map(c => c.by.map(v => pad(pc(v), 4)).join('')).join('  |')}`); }

  const k = Math.max(20, n >> 1), diff = (rule, m) => { const a = many(k, rule, 2, 0, 0), b = many(k, rule, 2, 0, 0, { miss: 7 }); return { g: m.map(q => mean(a.map((p, i) => p.at[q] - b[i].at[q]).filter(Number.isFinite))), h: [[3, 4], [5, 6]].map(([x, y]) => [heights(a, x, y), heights(b, x, y)]) }; }, so = diff(OLD, MARKS), sn = diff(NOW, MARKS);
  console.log(`\nWhat one slip costs: ability 2, no other slips, the easy puzzle of Last move in round 2 goes wrong (${k} players with and without it)`); for (const [nm, d] of [['before', so], ['now', sn]]) console.log(`   ${nm.padEnd(7)} level lower by ${d.g.map(f2).join(', ')} after 8, 14, 25, 40 puzzles; heights in rounds 3 and 4: ${f1(d.h[0][1])} instead of ${f1(d.h[0][0])}, in rounds 5 and 6: ${f1(d.h[1][1])} instead of ${f1(d.h[1][0])}`);
  const tap = rule => [1, 2, 4].map(q => { const a = many(k, rule, 1, 1, 0), b = many(k, rule, 1, 1, 0, { harder: q }), h = (ps, x) => mean(rows(ps, x + 1, x + 2).filter(z => !z.door).map(z => z.level)), card = b.map(p => p.card).filter(c => c[0].what === 'puzzle' && c[0].role === 'practice'); return { q, h: [h(a, q), h(b, q)], same: card.length ? mean(card.map(c => c[0].recipe === c[1].recipe ? 1 : 0)) : NaN }; }), to = tap(OLD), tn = tap(NOW);
  console.log(`\nHarder tapped on the card after round 1, 2 or 4: ability 1 with slips, heights of all puzzles in the next two rounds`); for (const [nm, d] of [['before', to], ['now', tn]]) console.log(`   ${nm.padEnd(7)} ${d.map(x => `after round ${x.q}: ${f1(x.h[1])} instead of ${f1(x.h[0])}, the puzzle on the card stays in ${pc(x.same)} %`).join('; ')}`);
  const up = [0, 2].map(a => { const ps = many(k, NOW, a, 1, 0, { update: 4 }), st = many(k, OLD, a, 1, 0); return { a, was: mean(ps.map(p => Math.abs(p.old))), now: mean(ps.map(p => Math.abs(p.now))), later: mean(ps.filter(p => 40 in p.at).map(p => Math.abs(p.at[40]))), stay: mean(st.filter(p => 40 in p.at).map(p => Math.abs(p.at[40]))) }; });
  console.log(`\nA save from before, updated after round 4 (with slips)`); for (const u of up) console.log(`   ability ${u.a}: level off by ${f2(u.was)} before the update, ${f2(u.now)} right after it, ${f2(u.later)} after 40 puzzles (${f2(u.stay)} without the update)`);

  const aid = {}; console.log(`\nHelp before the first try weighs ${P.recovery.help_counts} of a miss. Level minus truth in tries 1 to ${P.start.puzzles}, up to 100, up to 200 (${k} players each)`);
  for (const [how, name] of [['none', 'no help'], ['misses', 'help on every puzzle that would have been missed'], ['third', 'help on a third of all puzzles, for no reason']]) { aid[how] = [-2, 0, 2].map(a => { const x = Array.from({ length: k }, (_, i) => helpTaker(a, how, i)); return [0, 1, 2].map(i => mean(x.map(y => y[i]))); }); console.log(`   ${name}: ` + aid[how].map((x, i) => `ability ${[-2, 0, 2][i]}: ${x.map(v => (v < 0 ? '' : '+') + f2(v)).join(', ')}`).join('; ')); }

  console.log('\nLimits'); const avg = (f, g) => mean(all.filter(g || (() => true)).map(f)), worst = (f, g) => { const c = all.filter(g).sort((x, y) => f(y) - f(x))[0]; return [f(c), `ability ${c.a}, ${c.slips ? 'slips' : 'no slips'}, ${c.fast ? 'fast' : 'slow'}`]; }, weak = c => c.a <= -2, low = c => c.a === -1, strong = c => c.a >= 1;
  for (const [i, m] of [[1, 14], [2, 25], [3, 40]]) check(`level after ${m} puzzles, all players`, `${f2(avg(c => c.w.err[i]))} off, before ${f2(avg(c => c.o.err[i]))}`, avg(c => c.w.err[i]) <= 0.65 * avg(c => c.o.err[i]), 'at most 65 % of what it was');
  for (const [s, most] of [[0, 1], [1, 1.6]]) { const [v, who] = worst(c => c.w.err[2], c => c.slips === s); check(`level after 25 puzzles, the worst line ${s ? 'with' : 'without'} slips`, `${f2(v)} off (${who})`, v <= most, 'at most ' + most); }
  { const [v, who] = worst(c => c.o.right - c.w.right, weak); check('weak players (-3, -2), right first time in rounds 1 to 8, the worst line', `${(100 * v).toFixed(1)} points below before (${who})`, v <= 0.025, 'at most 2.5'); }
  { const [v, who] = worst(c => c.w.hard - c.o.hard, weak); check('weak players, rounds that end with three misses in five, the worst line', `${(100 * v).toFixed(1)} points above before (${who})`, v <= 0.03, 'at most 3'); }
  { const [v, who] = worst(c => c.w.run[1] - c.o.run[1], weak); check('weak players, longest run of misses for nine in ten, the worst line', `${v} longer (${who})`, v <= 1, 'at most 1'); }
  { const [v, who] = worst(c => 1 - c.w.right, low); check('players just below the start (-1), right first time in rounds 1 to 8, the worst line', `${pc(1 - v)} % (${who})`, 1 - v >= 0.74, 'at least 74 %'); } { const [v, who] = worst(c => c.w.hard, low); check('the same, rounds that end with three misses in five', `${pc(v)} % (${who})`, v <= 0.12, 'at most 12 %'); }
  for (const [s, share] of [[0, 0.65], [1, 0.8]]) { const [v, who] = worst(c => c.w.easy / c.o.easy, c => strong(c) && c.slips === s); check(`strong players (1 to 3) ${s ? 'with' : 'without'} slips, puzzles that are too easy, the worst line`, `${pc(v)} % of what it was (${who})`, v <= share, `at most ${pc(share)} %`); }
  { const [v, who] = worst(c => -c.w.level[1], c => c.a >= 2 && !c.slips); check('strong players (2, 3) without slips, second and peak puzzles in round 4, the lowest line', `height ${f1(-v)} (${who})`, -v >= 7.5, 'at least 7.5'); }
  check('one slip on an easy puzzle, level after 14 and 25 puzzles', `${f2(sn.g[1])} and ${f2(sn.g[2])} lower`, sn.g[1] <= 0.7 && sn.g[2] <= 0.35, 'at most 0.7 and 0.35');
  check('Harder after rounds 1, 2 and 4, heights in the next two rounds', tn.map(x => '+' + f1(x.h[1] - x.h[0])).join(', '), tn.every(x => x.h[1] - x.h[0] >= 0.8) && tn[1].same < 0.05, 'at least +0.8 each, and another puzzle on the card after round 2');
  check('a save from before, ability 2, right after the update', `${f2(up[1].now)} off, ${f2(up[1].was)} before it`, up[1].now <= 0.8 * up[1].was, 'at most 80 %');
  { const v = Math.max(...aid.misses.flatMap(x => x.slice(1).map(Math.abs))); check('help on every puzzle that would have been missed, level after the start', `at most ${f2(v)} off`, v <= 0.85, 'about one height of 0.6, at most 0.85'); }
  { const v = Math.max(...aid.third.flatMap(x => x.slice(1).map(Math.abs))); console.log(`   ${v <= 0.85 ? 'met ' : 'OPEN'}  help on a third of all puzzles for no reason: up to ${f2(v)} off, wanted about 0.6. Not a limit: with one fixed weight only one of the two can hold (the first needs 0.55 of a miss or more, the second about 0.2 or less)`); }
  console.log(`\n${FAILS.length ? FAILS.length + ' limits break: ' + FAILS.join('; ') : 'All limits hold.'}`); process.exit(FAILS.length ? 1 : 0);
}
export { TR, OLD, play, cell };
