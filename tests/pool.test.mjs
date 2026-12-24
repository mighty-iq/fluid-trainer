/* The pool file and the sentences for You (js/engine/pool.js): every number of a small made-up log counted by hand, nothing private in the file, what is left out, and what a player reads at every stage.
   node tests/pool.test.mjs */
import fs from 'node:fs'; import path from 'node:path'; import { load, ok, end, root } from './load.mjs';
const TR = load(), X = TR.pool, M = TR.measure, P = TR.params, D = P.draw, same = (a, b, what) => ok(JSON.stringify(a) === JSON.stringify(b), `${what}: ${JSON.stringify(a)}, wanted ${JSON.stringify(b)}`);
const early = [2, 7, 8], late = [10, 13, 15], typeOf = k => TR.registry.find(t => t.kind === k && !t.case).id, clone = TR.clone;

/** Somebody after about ten hours. Early kinds 2, 7, 8. right: how many are right in [early before, early after, late before, late after], one after the other. */
function save(right, o) {
  const S = TR.store.fresh(); Object.assign(S, { round: 130, rounds: 131, puzzles: 700, created: new Date(Date.now() - 40.5 * 864e5).toISOString(), intro: 4 }); S.draws.kinds = [0, 1, 2, 3, 4, 5]; S.sealed.on = true; S.sealed.band = 1; S.sealed.level = -0.7;
  const r = TR.rng('pool'), left = right.slice(); for (const k of D.list) { S.sealed.order[k] = M.order(TR.sealed.kinds[k].bands[1], r); S.sealed.done[k] = []; }
  [[early, 'before', 12, 0], [early, 'after', 86, 1], [late, 'before', 88, 2], [late, 'after', 206, 3]].forEach(([kinds, part, round, i]) => { if (right[i] === undefined) return; for (const k of kinds) for (let n = 0; n < 6; n++) { const ok1 = left[i] > 0 ? 1 : 0; left[i] -= ok1; S.sealed.done[k].push({ n: S.sealed.order[k][(part === 'after' ? 6 : 0) + n], ok: ok1, part, round: round + (n >> 1) * 2 }); } });
  return Object.assign(S, o);
}
const at = n => new Date(Date.UTC(2020, 0, 1, 10, 0, n)).toISOString(); let clock = 0;
const row = (type, idea, level, o) => Object.assign({ t: at(++clock), id: 'secret-row-' + clock, app: TR.version, type, recipe: `${type}~1~${idea}~${level}~seed`, level, role: 'practice', first: true, solved: true, answer: 3, expected: 0.75, trap: null, law: null, stage: null, move: null, help: 0, fits: false, round: 5 }, o);

/* ---------- every number, by hand ---------- */
{
  const S = save([7, 11, 9]), a = typeOf(2), b = typeOf(7), rows = [
    row(a, 'x', 3, { role: 'sealed', part: 'before' }), row(a, 'one', 4), row(a, 'one', 4, { first: false, expected: 0.5 }), row(a, 'two', 5, { first: null, solved: true, help: 1 }),      // three practice puzzles between the first and the second six, one of them solved with help
    row(a, 'x', 6, { role: 'sealed', part: 'after' }), row(a, 'two', 5, { rematch: true, first: false }), row(a, 'two', 5, { fits: true }), row(a, 'two', 5, { first: null, solved: false, skipped: true }),
    row(b, 'gap', 2, { trap: { move: 'fits', fell: true }, first: false }), row(b, 'gap', 2, { trap: { move: 'fits', fell: false } }), row(b, 'hall', 3, { trap: { move: 'settle', fell: true }, first: false }),
    row(b, 'gap', 2, { trap: { move: 'fits', fell: true }, first: false, stage: 'cued' }), row(b, 'gap', 2, { trap: { move: 'fits', fell: true }, first: false, stage: 'silent' }), row(b, 'gap', 2, { trap: { move: 'fits', fell: false }, first: false, stage: 'silent' }), row(b, 'gap', 2, { trap: { move: 'fits', fell: false }, stage: 'silent' }),
    row(b, 'law', 5, { law: { id: 'key', without: true, open: false }, first: false, round: 6 }), row(b, 'law', 5, { law: { id: 'key', without: false, open: false }, round: 20 }), row(b, 'law', 5, { law: { id: 'key', open: true }, round: 21 }),
    row('vkin', 'v2', 4, { role: 'visitor', trap: { move: 'fits', fell: true }, first: false }), row('vkin', 'v3', 4, { role: 'visitor', trap: { move: 'fits', fell: false } }), row('vkin', 'v4', 4, { role: 'climb', trap: { move: 'fits', fell: true } }),
    row('objection', 'light', 3, { role: 'case', answer: 'stand', first: false, setting: 'home' }), row('objection', 'light', 3, { role: 'case', answer: 'stand' }), row('objection', 'light', 3, { role: 'case', answer: 2 }) ];
  for (let i = 0; i < 24; i++) rows.push(row('probe.machines', 'p', 3, { tests: [i < 10 ? 0.2 : i > 13 ? 0.8 : 0], expected: null, trap: null }));
  S.moves.fits = Object.assign(S.moves.fits, { step: 3, own: 18000 }); S.moves.settle.step = 1;
  S.lines = { key: { found: { probe: { round: 3, recipe: 'r' }, order: { round: 9, recipe: 'r' } }, stops: { 'life:home': { day: 1, first: true } }, chances: [], named: { round: 10, day: 19000, name: 'Whatever Jo wrote' }, dotted: 9, yours: null } };
  S.visitors.done = { vkin: { round: 14, marks: [1, 0, 1, 1, 0, 1], played: 6, of: 8, knew: false, stopped: true }, vgames: { round: 9, marks: [1, 1, 1, 1, 1, 1, 1, 1], played: 8, of: 8, knew: true, stopped: false }, vcases: { round: 30, marks: [1], played: 8, of: 8, knew: false, stopped: false, test: true } };
  const events = [{ what: 'line', law: 'key', name: 'Whatever Jo wrote', t: at(16) }, { what: 'where', law: 'key', key: 'last', right: true, shown: false, t: at(30) }, { what: 'where', law: 'key', key: 'last', right: false, shown: true, t: at(31) }];
  const t = X.make(S, rows.slice().reverse(), events, { ai: false }), f = X.read(t); ok(!!f, 'the file can be read');
  if (f) {
    same([f.format, f.v, f.code, f.app, f.week, f.rounds, f.puzzles, f.helped, f.moved], ['tr-results', 1, S.poolCode, TR.version, 6, 131, 700, false, false], 'the head');
    const k = f.draw.kinds[2]; same([f.draw.version, f.draw.band, f.draw.level, Object.keys(f.draw.kinds).length], [TR.sealed.version, 2, -0.7, 6], 'the draw'); same(k.practised, [0, 3, 5], 'practice puzzles before the first six, before the second six and now'); same([k.side, k.byHand, f.draw.kinds[13].side], ['early', false, 'late'], 'the sides');
    same([k.before.right, k.before.shown, k.after.right, k.after.shown], [6, 6, 6, 6], 'right of shown'); same([k.before.few[1], k.before.many[1], k.before.few[0] + k.before.many[0]], [3, 3, 6], 'by steps'); same(k.before.rounds, [12, 16], 'the rounds of the first six'); same(k.before.marks, S.sealed.order[2].slice(0, 6).map(n => n + '+').join(' '), 'the marks');
    const done = early.concat(late).map(q => f.draw.kinds[q]); same([done.slice(0, 3).reduce((n, x) => n + x.before.right, 0), done.slice(0, 3).reduce((n, x) => n + x.after.right, 0), done.slice(3).reduce((n, x) => n + x.before.right, 0), done[4].after], [7, 11, 9, null], 'all six kinds together');
    same(f.visitors, [{ id: 'vgames', round: 9, right: 8, of: 8, played: 8, knew: true, stopped: false, quick: {} }, { id: 'vkin', round: 14, right: 4, of: 8, played: 6, knew: false, stopped: true, quick: { fits: [1, 2] } }], 'visitors, in the order they came, without the one from the test tools');
    same(f.types[a], { 4: [2, 1, 1.25] }, 'first tries by level: no rematch, no help, not "my rule fits", nothing skipped'); same(f.types[b], { 2: [6, 2, 4.5], 3: [1, 0, 0.75], 5: [1, 1, 0.75] }, 'without puzzles that hide a law');
    same(f.questions.fits, { stage: 'silent', yours: true, untaught: [2, 1], silent: [3, 2, 1] }, 'the first question'); same(f.questions.settle, { stage: 'cued', yours: false, untaught: [1, 1], silent: [0, 0, 0] }, 'the second question'); same(f.traps, { [b + '.gap']: [2, 1], [b + '.hall']: [1, 1] }, 'quick answers of players before the lesson');
    same(f.tests, { made: 24, first: 0.2, last: 0.8 }, 'own tests'); same(f.claims, { shown: 2, first: [2, 1], last: null }, 'false claims: one let through, one sunk; the true one doesn’t count'); same(f.lines, { key: { places: 3, named: true, where: [2, 1, 1], before: [1, 0], after: [1, 1] } }, 'lines');
    same(f.newKinds, { met: 3, first: [4, 6], last: null }, 'the first two tries in new kinds');
  }
  /* a wrong tap on a fact: whether the claim was false is looked up */
  const box = TR.trained('box').flatMap(i => [1, 2, 3].map(n => TR.make('box', i.id, i.lv[0], n))).filter(Boolean), no = box.find(x => x.answer !== 'stand'), yes = box.find(x => x.answer === 'stand'), c = X.read(X.make(S, [no, yes].map(x => Object.assign(row('box', 'q', 3, { first: false, answer: 1 }), { recipe: x.recipe })), [], {}));
  same(c.claims, { shown: 1, first: [1, 0], last: null }, 'a wrong tap counts only where the claim was false'); same(c.helped, null, 'the question about help wasn’t answered');

  /* ---------- nothing private, and readable ---------- */
  Object.assign(S.settings, { look: 'dark' }); for (const w of [S.player, S.fileCode, 'Jo', 'secret', 'Whatever', String(S.draws.seed), 'seed', S.created.slice(0, 7), 'home', 'answer']) ok(!t.includes(w), 'in the file stands ' + w);
  ok(!/\d{4}-\d\d|\d\d:\d\d|\b1[5-9]\d{8,}|Mozilla|innerWidth|@|https?:/.test(t), 'a date, a time, a browser or an address stands in the file'); ok(t.split('\n').every(l => l.length < 700) && t.split('\n').length > 20, 'one thing a line'); ok(S.poolCode !== S.player && S.poolCode !== S.fileCode && t.includes(S.poolCode), 'its own code');
  same(Object.keys(f), ['format', 'v', 'code', 'app', 'week', 'rounds', 'puzzles', 'helped', 'moved', 'draw', 'visitors', 'types', 'questions', 'traps', 'tests', 'claims', 'newKinds', 'lines'], 'nothing else is in the file');

  /* ---------- what is left out ---------- */
  for (const o of [{ dayShift: 7 }, { skipped: 20 }]) { const m = X.read(X.make(Object.assign(clone(S), o), rows, events, {})); same([m.moved, m.draw, m.visitors, m.rounds], [true, null, null, 131], 'days or rounds moved by hand: ' + JSON.stringify(o)); }
  const off = clone(S); off.sealed.on = false; same([X.read(X.make(off, rows, events, {})).draw, X.read(X.make(off, rows, events, {})).visitors.length], [null, 2], 'a save from before the draw'); same([X.make(TR.store.fresh(), [], [], {}), X.make(null, null, null)], ['', ''], 'nothing played yet'); ok(X.read('{"format":"tr-backup"}') === null && X.read('no') === null, 'something else isn’t read');
  const hand = clone(S); hand.sealed.opened[13] = 40; same(X.read(X.make(hand, rows, events, {})).draw.kinds[13].byHand, true, 'opened by hand'); same(X.read(X.make(hand, rows, events, {})).draw.kinds[13].side, 'late', 'for the count it stays on its side');
  const pass = clone(S); pass.sealed.done[2][0] = Object.assign({}, pass.sealed.done[2][0], { ok: 0, passed: 1 }); ok(/^\d+o /.test(X.read(X.make(pass, rows, events, {})).draw.kinds[2].before.marks) && X.read(X.make(pass, rows, events, {})).draw.kinds[2].before.right === 5, '“I can’t tell” is a mark of its own and not right'); ok(JSON.stringify(rows[0]).length > 0 && S.sealed.done[2].length === 12, 'nothing in the save is changed');
}

/* ---------- twenty kinds of puzzles: the first six and the last six ---------- */
{ const S = save([1]), kinds = [...new Set(TR.registry.filter(t => !t.case && t.kind !== undefined && TR.places[t.place] && !TR.places[t.place].visitor).map(t => t.kind))].slice(0, 14), rows = kinds.flatMap((k, i) => [row(typeOf(k), 'i', 3, { first: i > 7 }), row(typeOf(k), 'i', 3, { first: i > 7 }), row(typeOf(k), 'i', 3, { first: true })]); same(X.read(X.make(S, rows, [], {})).newKinds, { met: 14, first: [0, 12], last: [12, 12] }, 'the first six and the last six kinds'); }

/* ---------- what a player reads ---------- */
const mine = (right, o) => X.mine(save(right, o)), never = (right, o) => mine(right, o)[0];
same(never([4], {}), 'Never practised: 4 of 18 right at the start. The next ones come from round 85 on.', 'after the first six'); { const S = save([4]); S.sealed.done[8] = S.sealed.done[8].slice(0, 2); same(X.mine(S)[0], 'Never practised: 4 of 14 right so far. The first 18 are your start.', 'on the way'); }
{ const S = save([4, 9]); S.sealed.done[8].pop(); same(X.mine(S)[0], 'Never practised: 4 of 18 right at the start. The next ones are on their way.', 'in the window'); }
same(never([7, 11, 9]), 'Never practised: 7 of 18 before, 11 of 18 now. Too early to say.', 'the first moment'); for (const [a, b, up] of [[5, 10, false], [5, 11, true], [11, 5, false], [0, 18, true], [9, 9, false]]) ok(/Up/.test(never([a, b, 4])) === up, `${a} → ${b} of 18: ${never([a, b, 4])}`);
for (const [q, up, say] of [[[5, 9, 5, 8], false, '10 of 36 before, 17 of 36 now'], [[5, 9, 5, 9], true, '10 of 36 before, 18 of 36 now'], [[5, 11, 9, 9], false, '14 of 36 before, 20 of 36 now']]) ok(/Up/.test(never(q)) === up && never(q).includes(say), 'the second moment: ' + never(q));
{ const S = save([]); same(X.mine(S), [], 'nothing done yet: nothing is said'); S.sealed.on = false; same(X.mine(S), [], 'not in the draw'); same(X.mine(TR.store.fresh()), [], 'a new player'); }
const V = (round, right, o) => Object.assign({ round, marks: Array.from({ length: 8 }, (_, i) => i < right ? 1 : 0), played: 8, of: 8, knew: false, stopped: false }, o), guests = l => { const S = save([]); l.forEach((v, i) => { S.visitors.done['v' + i] = v; }); return X.mine(S); };
same(guests([V(9, 5)]), ['Guests: 5 of 8 right, on a kind you had never seen.'], 'one guest'); same(guests([V(9, 5), V(18, 4)]), ['Guests: 9 of 16 right, on kinds you had never seen.'], 'two guests');
same(guests([V(9, 5), V(18, 4), V(27, 3), V(130, 8)]), ['Guests, kinds you had never seen: 12 of 24 at the start, 8 of 8 after about ten hours. Each was another puzzle, so this says neither better nor worse.'], 'guests at two times'); same(guests([V(9, 5, { knew: true }), V(18, 4)]), ['Guests: 4 of 8 right, on a kind you had never seen.', 'One guest was no stranger to you. It isn’t counted here.'], 'one the player knew'); same(guests([V(9, 5, { test: true })]), [], 'from the test tools');
const Q = (step, miss, o) => { const S = save([]); Object.assign(S.moves.fits, { step, miss: miss.map((q, i) => [q, 19000 + i, 'puzzle']) }, o); return X.mine(S)[0]; };
same(Q(0, []), undefined, 'before the lesson'); same(Q(1, []), '“Does it fit everything?” stands beside your puzzles for now.', 'the reminder'); same(Q(2, []), '“Does it fit everything?” comes after the puzzle now: sometimes you’re asked what decided it.', 'asked afterwards');
same(Q(3, [1, 1]), '“Does it fit everything?” has no reminder any more. Too early to say how it goes.', 'too few misses'); same(Q(3, [1, 1, 0, 0, 1, 0]), '“Does it fit everything?” has no reminder any more. Of your last five misses, two were the quick answer.', 'five misses'); same(Q(3, [0, 0, 0, 1, 0], { own: 19010 }), '“Does it fit everything?” is yours. Of your last five misses, one was the quick answer.', 'yours'); same(Q(3, [0, 0, 0, 0, 0], { own: 19010 }), '“Does it fit everything?” is yours. Of your last five misses, none was the quick answer.', 'yours, none quick');
/* the words: short, no grade, no promise, nothing like a test score */
const all = [mine([4]), mine([7, 11, 9]), mine([5, 12, 4]), mine([5, 9, 5, 9]), guests([V(9, 5), V(18, 4), V(27, 3), V(130, 8), V(140, 2), V(150, 1, { knew: true })]), [1, 2, 3].map(n => Q(n, [1, 0, 1, 1, 0]))].flat();
for (const s of all) ok(s.length <= 170 && (s.replace(/“[^”]*”/g, '').match(/[.!?](\s|$)/g) || []).length <= 2 && !/'|"|IQ|score|smart|talent|percentile|weak|bad|fail|can’t|average|level|significan/i.test(s), 'the words: ' + s);

/* ---------- the numbers in the draft of what we will say are those of the receipt ---------- */
{
  const M = fs.readFileSync(path.join(root, 'docs/dev/receipts/measure_check.txt'), 'utf8'), W = fs.readFileSync(path.join(root, 'docs/dev/WHAT-WE-WILL-SAY.md'), 'utf8'), A = 'practice carries to never-practised', B = 'completely new kinds get better';
  const n = (what, effect, files, word) => { const l = (M.split(what)[1] || '').split('\n').find(x => x.includes(`if it is ${effect} SD`)) || '', p = l.split(/files\s+| \| /).find(x => x.startsWith(files + ':')) || ''; return (p.match(new RegExp(word + ' (\\d+)')) || [])[1]; }, says = x => ok(W.includes(x), 'WHAT-WE-WILL-SAY.md should say: ' + x);
  says(`this sentence comes in ${n(A, '+0.3', 100, 'yes')} % of cases`); says(`this sentence comes in ${n(A, '+0.0', 100, 'no')} % of cases with 100 files and in ${n(A, '+0.0', 300, 'no')} % with 300`); says(`100 if it costs 6 of 100: ${n(A, '-0.3', 100, 'harm')} % of cases`);
  says(`100 if it is worth 5 of 100: ${n(B, '+0.3', 100, 'yes')} % of cases`); says(`${n(B, '+0.0', 100, 'no')} % of cases with 100 files, ${n(B, '+0.0', 300, 'no')} % with 300`); says(`100 if it costs 5 of 100: ${n(B, '-0.3', 100, 'harm')} % of cases`); says(`happens to ${(M.match(/no gain: "up" at ten hours \d+ %, by twenty hours (\d+) %/) || [])[1]} of 100 players`);
  ok(/0\.3 SD is 6 of 100/.test(M.split(A)[1]) && /0\.3 SD is 5 of 100/.test(M.split(B)[1]), 'how many of 100 puzzles 0.3 SD is'); const again = M.match(/earlier sealed puzzle is worth 0\.1 SD: looks like (\S+) SD, called an effect in (\d+) %/) || []; says(`it looks like ${again[1]} of it and is called an effect in ${again[2]} % of cases with 60 files`);
  says(`one of the two readings in ${(M.match(/one of the two readings.*?says yes or harm in (\d+) %/) || [])[1]} of 100`); says('at 100 files that count, and at 300'); says('the whole range lies between −4 and +4 of 100'); ok(/all of it lies between -4 and \+4/.test(M), 'the same limits in the receipt');
  says(`from +${P.up.of_18} of 18 and from +${P.up.of_36} of 36`); ok(/DRAFT/.test(W.split('\n')[2]), 'it says on top that it is a draft');
}
end('pool');
