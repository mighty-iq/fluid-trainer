/* A made-up player for the pictures of the guide: plays the app's own composer with the real puzzles and writes the save at a few moments. Nobody's progress is used.
     node guide/player.mjs OUT.json [ability, default 0.6]  →  { start, first, map: saves after the opening, after round 1, after round 60 } */
import fs from 'node:fs'; import { load } from '../tests/load.mjs';
const TR = load(), { composer: C, record: R, level: L, lines: N, sig } = TR, out = process.argv[2], ability = +(process.argv[3] || 0.6), r = TR.rng('guide player'), S = TR.store.fresh(), keep = {};
S.player = 'made-up'; S.draws.seed = 7; S.created = '2026-01-05T00:00:00.000Z';
/* names that say nothing about the thought behind a line */
const NAMES = ['Rainy Tuesday', 'My favourite', 'Number three', 'Old friend', 'That one again', 'Green tea', 'Same old song', 'The blue one', 'Sunday', 'Number ten', 'Late train', 'Number twelve'];
let day = 20500, gain = 0; const kinds = {};
const one = step => {
  const item = TR.remake(step.recipe), t = TR.type(step.type), off = kinds[t.kind] ??= (r() + r() + r() - 1.5) * 1.6, q = step.shown ? 1 : sig(ability + gain + off - L.difficulty(item)), first = r() < q, solved = first || r() < 0.6;
  const res = { first, solved, tries: first ? 1 : 2, skipped: false, fits: false, ms: t.secs[1] * 1000 }; if (step.role === 'case') { S.seenSettings = S.seenSettings || {}; S.seenSettings[item.setting] = (S.seenSettings[item.setting] || 0) + 1; }
  R.first(S, step, item, first, day); R.left(S, step, item, res, day); if (step.role === 'practice') gain += 0.003; return [item, res];
};
const save = name => { keep[name] = JSON.parse(JSON.stringify(S)); };
for (let s; (s = R.intro(S));) { const [item, res] = one(s); if (item.law) N.met(S, item, TR.hillOf(item.place), 0, true, res.first); S.intro++; }
for (const p of ['teach', 'order']) { const x = C.place(S, p); x.lit = x.lit || day; if (!x.gauge) x.gauge = 1; }
S.seen.welcome = 1; save('start'); C.start(S, day);
for (let k = 1; k <= 60; k++) {
  for (let guard = 0; S.plan.step && guard < 9; guard++) {
    const s = S.plan.step;
    if (s.what === 'line') { N.name(S, s.law, NAMES.shift() || 'One more', S.round, day); S.shownLine = s.law; C.left(S, s, null, null, day); }
    else if (s.what === 'lesson') { TR.moves.taught(S, s.move, day); C.left(S, s, null, null, day); }
    else if (s.recipe) { const [item, res] = one(s); C.left(S, s, item, res, day); } else C.left(S, s, null, null, day);
    if (S.plan.i < S.plan.slots.length) C.fill(S, day); else break;
  }
  const plan = S.plan, fin = C.finish(S, day); if (fin.joined.length) S.shownLine = fin.joined[0];
  if (fin.where) N.where(S, fin.where.law, fin.where.key, r() < 0.8, true, day);
  S.card = { sentence: { kind: fin.joined.length ? 'dotted' : 'gauge', place: 'missing', law: fin.joined[0], text: fin.joined.length ? 'Something links these two. A third place will turn up soon.' : 'You got higher in Missing piece.' }, round: S.round, types: [], marks: plan.items.map(i => i.solved ? (i.one ? 2 : 1) : 0), wrong: 0, n: plan.items.length, hard: false, items: plan.items.map(i => i.recipe), notice: null };
  S.visits = Math.ceil(k / 3); S.visit.rounds = 1; if (k % 3 === 0) { day++; L.rest(S.level, day); } C.start(S, day); if (k === 1) save('first');
}
S.card = null; S.goal = 12; save('map'); fs.writeFileSync(out, JSON.stringify(keep));
console.log('simulated player: ' + Object.values(S.places).filter(p => p.lit).length + ' lit, heights ' + Object.values(S.places).map(p => p.gauge).join(' ') + ', lines ' + Object.values(S.lines).filter(l => l.named).length);
