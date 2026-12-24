/* The start of the level (js/engine/level.js): node tests/level.test.mjs. How the first tries are read, what one slip costs, kindness after misses, Harder on the card, saves from before. The numbers over many players are in tools/sims/start_check.mjs. */
import { load, ok, end } from './load.mjs';
const TR = load(); for (const p of Object.values(TR.places)) for (const i of p.ideas) i.draw = r => ({ ask: '', data: { x: r.int(1e9) }, answer: 1, setting: i.setting, law: i.law ? { without: 0 } : null });      // real levels, laws and script; only the pictures are left out
const L = TR.level, C = TR.composer, R = TR.record, P = TR.params, V = P.level, S0 = P.start, T = P.round.targets, near = (a, b, d) => Math.abs(a - b) <= d;
const it = (level, law) => ({ level, d: 0.5, law: law ? { id: 'never', open: law === 'open' } : null }), TYPES = ['teach.figures', 'order.grids', 'missing.figures', 'probe.machines', 'order.grids', 'missing.figures', 'last', 'probe.machines'];
/** Plays a list like '2+ 3- 2+': level and right or wrong. */
const after = (text, S = L.start()) => { text.split(' ').forEach((x, i) => L.answer(S, TYPES[i % 8], it(+x.slice(0, -1)), x.slice(-1) === '+')); return S; };

/* ---------- reading the first tries together ---------- */
{
  const b = lv => L.difficulty(it(lv)), a = [[b(2), 1], [b(3), 0], [b(5), 1], [b(4), 1, 1]];
  ok(near(L.read([]), V.start, 0.02), 'without a try the level is the start value: ' + L.read([]).toFixed(3)); ok(near(L.read(a), L.read(a.slice().reverse()), 1e-9), 'the order of the tries makes a difference');
  ok(L.read([[b(5), 1]]) > L.read([[b(2), 1]]) && L.read([[b(2), 1]]) > V.start, 'a right answer raises the level, on a hard puzzle more'); ok(L.read([[b(2), 0]]) < L.read([[b(6), 0]]) && L.read([[b(6), 0]]) < V.start, 'a miss lowers the level, on an easy puzzle to a lower one');
  ok(near(L.read([[b(2), 0, 1]]), V.start, 0.25), 'a miss on a puzzle that hides a law says next to nothing: ' + (L.read([[b(2), 0, 1]]) - V.start).toFixed(2)); ok(Number.isFinite(L.read(Array(60).fill([b(1), 0]))) && Number.isFinite(L.read(Array(60).fill([b(12), 1]))), 'long lists stay finite');
  const S = after('2+ 3+ 2+ 3+ 2+ 3+ 2+ 5+'); ok(S.G > V.start + 1, 'the whole script solved: well above the start, ' + S.G.toFixed(2)); ok(S.G < 1.5, 'and not at the top yet');
}
/* ---------- one slip ---------- */
{
  const free = after('2+ 3+ 2+ 3+ 2+ 3+ 2+ 5+ 6+ 7+ 6+ 7+'), slip = after('2+ 3+ 2+ 3+ 2+ 3+ 2- 5+ 6+ 7+ 6+ 7+'); ok(free.G - slip.G < 0.8, 'one slip on an easy puzzle, five right answers later: ' + (free.G - slip.G).toFixed(2) + ' lower');
  const late = after('2+ 3+ 2+ 3+ 2+ 3+ 2+ 5+ 6+ 7+ 6+ 7+ 8+ 7+ 2-'), none = after('2+ 3+ 2+ 3+ 2+ 3+ 2+ 5+ 6+ 7+ 6+ 7+ 8+ 7+'); ok(none.G - late.G < 0.5, 'a slip after fourteen right answers costs less than a level: ' + (none.G - late.G).toFixed(2));
}
/* ---------- kindness ---------- */
{
  const S = after('2+ 3- 2+ 3- 2-'); ok(L.hard(S), 'three misses in five are a hard run'); for (const p of [T.first, T.second, T.peak, T.last]) ok(L.target(S, p, T, 'normal') >= P.recovery.next_target, 'after three misses in five the next puzzle is a sure one, aimed at ' + L.target(S, p, T, 'normal').toFixed(2));
  ok(L.levelFor(S, 'last', L.target(S, T.peak, T, 'normal')) === 1, 'and it comes from the lowest level'); ok(L.protectedNow(S, 'normal'), 'no wrong doors now');
  const two = after('2+ 3+ 2+ 5- 5-'); ok(L.target(two, T.peak, T, 'normal') >= P.recovery.next_target, 'after two misses in a row too'); ok(L.target(L.start(), T.peak, T, 'normal') >= 0.9, 'nobody starts with a hard one');
  const up = after('2+ 3+ 2+ 3+ 2+ 3+ 2+ 5+ 7+ 8+'); ok(!L.protectedNow(up, 'normal'), 'who solves everything is out of the protected start early, at ' + up.G.toFixed(2)); ok(L.levelFor(up, 'last', T.peak) > 7, 'the next hard one: height ' + L.levelFor(up, 'last', T.peak));
  const first = after('2+ 3+'); ok(L.levelFor(first, 'last', S0.hardest_solved_counts_as) <= 3 && L.levelFor(first, 'last', T.second) <= 5, 'no leap after two easy puzzles: a sure one at height ' + L.levelFor(first, 'last', S0.hardest_solved_counts_as) + ', a middling one at ' + L.levelFor(first, 'last', T.second)); const quick = after('2+ 3+ 2+ 3+ 2+ 3+ 2+'); ok(L.levelFor(quick, 'last', T.second, true) > L.levelFor(quick, 'last', T.second), 'Harder lifts that limit: ' + L.levelFor(quick, 'last', T.second, true) + ' instead of ' + L.levelFor(quick, 'last', T.second));
}
/* ---------- the hand-over ---------- */
{
  const S = L.start(); let jump = 0, was = S.G; for (let i = 0; i < S0.puzzles + 12; i++) { const type = TYPES[i % 8], lv = L.levelFor(S, type, L.target(S, T.second, T, 'normal')); L.answer(S, type, it(lv), i % 4 !== 3); if (i >= S0.puzzles - 1) jump = Math.max(jump, Math.abs(S.G - was)); was = S.G; if (i === S0.puzzles - 2) ok(S.tries && S.tries.length === S0.puzzles - 1, 'the start still runs'); if (i === S0.puzzles - 1) ok(S.tries === null && S.uG === 1, 'after ' + S0.puzzles + ' tries the start is over'); }
  ok(jump < 0.45, 'no jump when the running count takes over: ' + jump.toFixed(2)); ok(!L.protectedNow(S, 'normal') && L.target(S, T.peak, T, 'normal') === T.peak, 'then the usual targets'); ok(S.uG < 1 && S.off.length <= V.catch_up.of_last, 'the running count is on');
}

/* ---------- help before the first try ---------- */
{
  const text = '2+ 3+ 2+ 3+ 2+ 3+ 2+ 5+', a = after(text), miss = after(text), help = after(text); L.answer(miss, 'last', it(5), false); L.helped(help, 'last', it(5)); const part = (a.G - help.G) / (a.G - miss.G); ok(part > 0.3 && part < 0.75, 'in the start help weighs about half a miss: ' + part.toFixed(2)); ok(help.miss === 1 && help.last5.slice(-1)[0] === 0, 'it joins the last five and the misses in a row'); ok(L.kind(help) > L.kind(a), 'and ends the row of right answers');
  const b = L.start(); b.tries = null; const m = TR.clone(b), h = TR.clone(b); L.answer(m, 'last', it(5), false); L.helped(h, 'last', it(5)); for (const [n, f] of [['level', x => x.G - b.G], ['kind', x => Object.values(x.K)[0]], ['world', x => Object.values(x.W)[0]]]) ok(near(f(h), f(m) / 2, 1e-6), 'later exactly half: ' + n);
  const S = play0(9), s = S.plan.step, item = TR.remake(s.recipe), n = S.level.tries.length, puzzles = S.puzzles; R.left(S, s, item, { first: null, solved: true, helped: true, tries: 1, fits: false, ms: 30000 }, 100); ok(S.level.tries.length === n + 1 && S.level.tries[n][3] === 1 && S.puzzles === puzzles, 'help reaches the level through the record');
}

/* ---------- in the app: undo, Harder on the card, saves from before ---------- */
function fresh(seed) { const S = TR.store.fresh(); S.player = 'level' + seed; S.draws.seed = seed; S.level = L.start(); return S; }
function play0(seed) { return play(fresh(seed), 3, () => true); }
/** Plays the opening and rounds up to the card of round `to`. right(step, item, count) says how a try goes. */
function play(S, to, right, each) {
  let k = 0; const one = s => { const item = TR.remake(s.recipe), first = s.shown || right(s, item, k), r = { first, solved: true, tries: first ? 1 : 2, skipped: false, fits: false, ms: 30000 }; if (each) each(S); R.first(S, s, item, first, 100); R.left(S, s, item, r, 100); if (s.role === 'practice') k++; return [item, r]; };
  for (let s; (s = R.intro(S));) { const [item, r] = one(s); if (item.law) TR.lines.met(S, item, item.place, 0, true, r.first); S.intro++; } if (!S.plan) C.start(S, 100);
  while (S.round <= to) { for (let s; (s = S.plan.step);) { if (s.what === 'line') { TR.lines.name(S, s.law, 'x', S.round, 100); C.left(S, s, null, null, 100); } else if (s.what === 'lesson') { S.lessons.push({}); C.left(S, s, null, null, 100); } else { const [item, r] = one(s); C.left(S, s, item, r, 100); } if (S.plan.i < S.plan.slots.length) C.fill(S, 100); else break; } C.finish(S); C.start(S, 100); }
  return S;
}
{
  const S = play(fresh(1), 3, () => true), s = S.plan.step, item = TR.remake(s.recipe), n = S.level.tries.length; C.place(S, item.place); const keep = JSON.stringify([S.level, S.places[item.place]]), a = R.first(S, s, item, false, 100); ok(S.level.tries.length === n + 1 && n + 1 === S.puzzles, 'every counted try is in the list'); R.undo(S, item, a.before); ok(JSON.stringify([S.level, S.places[item.place]]) === keep, '"My rule fits too" puts everything back');
}
for (let seed = 1; seed <= 12; seed++) for (const strong of [true, false]) {      // Harder is tapped on the card of every round of the script in turn
  const to = 1 + seed % 7, S = play(fresh(seed), to, (s, item) => strong || item.level < 3), was = S.plan.step, laws = S.plan.lawDone, line = was.slot === 'script' && was.role === 'practice' && TR.remake(was.recipe).law && TR.remake(was.recipe).law.open; S.settings.pace = 'harder'; const G = JSON.stringify(S.level), done = C.again(S), now = S.plan.step;
  const who = `round ${to + 1}, ${strong ? 'solves everything' : 'misses from height 3 on'}: `; ok(JSON.stringify(S.level) === G, who + 'Harder does not touch the level'); if (was.what !== 'puzzle' || was.role !== 'practice' || line || was.rematch) { ok(!done && now.recipe === was.recipe, who + 'a line, a case or a puzzle that prepares a line stays'); continue; }
  const T2 = P.round.harder; ok(now.type === was.type && now.p !== null && (now.p <= T2.first + 1e-9), who + `Harder is respected at once: ${was.type} aimed at ${was.p || 'the script'}, now ${now.p}`); ok(S.plan.lawDone <= Math.max(1, laws), who + 'one law puzzle a round');
  ok(TR.remake(now.recipe).level >= Math.min(TR.remake(was.recipe).level, 12) - 1, who + `height ${TR.remake(was.recipe).level}, now ${TR.remake(now.recipe).level}`); S.settings.pace = 'normal'; C.again(S); ok(!strong || S.plan.step.p === null || S.plan.step.p >= now.p, who + 'and back again');
}
{      // what comes in the rounds of the start: no place in which every puzzle has a wrong door while the player is protected, except the script's own
  let bad = 0, n = 0; for (let seed = 1; seed <= 20; seed++) { const S = fresh(100 + seed); play(S, 8, (s, item) => item.level < 2 || seed % 2, S => { const s = S.plan && S.plan.step; if (s && s.slot !== 'script' && s.role === 'practice') { n++; if (s.law && L.protectedNow(S.level, 'normal') && s.slot !== 'new') bad++; } }); } ok(n > 200 && bad <= n * 0.02, `wrong doors in the protected start: ${bad} of ${n} puzzles`);
}
{      // a save from before: { steps, climbing, settle } and no list of tries
  const before = (S, G) => { const L0 = S.level; delete L0.tries; Object.assign(L0, { G, steps: 1, climbing: false, settle: 0, off: [[0.1, 0.1]], K: { k20: 0.3 } }); return S; };
  const a = before(play(fresh(5), 4, (s, item) => item.level < 7), -2.35), n = a.puzzles; C.fill(a, 100); ok(a.level.tries && a.level.tries.length === n, 'round 5: the level is worked out afresh from all ' + n + ' tries'); ok(a.level.G > 0 && a.level.steps === undefined && a.level.K.k20 === undefined, 'and is where it belongs: ' + a.level.G.toFixed(2)); ok(a.level.last5.length === 5, 'the last five are kept');
  const b = before(play(fresh(6), 11, (s, item) => item.level < 7), -1.2); C.fill(b, 100); ok(b.level.tries === null && b.level.G === -1.2 && b.level.K.k20 === 0.3, 'after the script a save goes on from where it stands'); ok(!L.protectedNow(b.level, 'normal'), 'without a second start');
  const c = before(play(fresh(7), 2, () => true), -2.4), s = c.plan.step, item = TR.remake(s.recipe); R.first(c, s, item, true, 100); ok(c.level.tries && c.level.tries.length === c.puzzles && c.level.G > -0.5, 'an open puzzle of the old save can be answered: ' + c.level.G.toFixed(2));
  const d = before(fresh(8), -0.8); ok(R.intro(d) && play(d, 3, () => true).level.tries.length === d.puzzles, 'a save from the opening too'); ok(JSON.stringify(L.start()).length < 200 && JSON.stringify(a.level).length < 1500, 'the list stays small: ' + JSON.stringify(a.level).length);
}
end('level');
