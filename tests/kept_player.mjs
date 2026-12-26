/* A made-up player for whole seasons on the app's own engine, for tests/kept.test.mjs and tools/sims/pieces_check.mjs. Load the engine with tests/fake_places.js first: TR.fake.quick() leaves out the drawing of the puzzles, a season of 300 rounds takes a third of a second.
   season(TR, o) → { S, log: rows as js/ui/flow.js writes them, rounds: [{ round, things, dots, secs, day }], steps: every step with what was true for it, day }
     o: { seed, week: 6 | 12 | 24 | 'one' (rounds), rounds, ability, pace, unseen, draw: in the draw (true)
          world     which ideas are hard and easy by nature: the same number, the same ideas · sdIdea: by how many logits they differ (0.5)
          price     what a new idea costs, in logits (0) · own: how much people differ in one idea (0.4), in one puzzle (0.62), in one kind (0.6)
          slip      known puzzles that go wrong all the same (0.06) · helps, skips: share of the misses that are turned into "solved with help", of all puzzles that are skipped
          each(S, step, item, stage)     called before and after every puzzle, 'before' | 'after' · between(S): called between two rounds, may give another save back }
   Who knows an idea: whoever has met it before. Whether that is worth anything is `price`. */
const DAYS = { 6: [[0, 2, 4], 2], 12: [[0, 1, 3, 5], 3], 24: [[0, 1, 2, 3, 4, 5], 4], one: [[0, 1, 2, 3, 4, 5], 1] }, FIRST = 20000;
export const gauss = r => Math.sqrt(-2 * Math.log(1 - r() + 1e-12)) * Math.cos(2 * Math.PI * r());
export function season(TR, o) {
  const C = TR.composer, R = TR.record, L = TR.level, N = TR.lines, M = TR.measure, Q = TR.moves, r = TR.rng('season' + o.seed), d = TR.rng('draw' + o.seed), or = (x, y) => x === undefined ? y : x, out = { log: [], rounds: [], steps: [] };
  let S = Object.assign(TR.store.fresh(), { player: 'season' + o.seed, created: new Date(FIRST * 864e5).toISOString() }), day = FIRST, now = 0; S.draws = { kinds: d.shuffle([0, 1, 2, 3, 4, 5]), seed: d.int(2 ** 31), visitors: d.shuffle(S.draws.visitors) }; S.sealed.on = o.draw !== false; S.settings.pace = o.pace || 'normal'; S.settings.unseen = !!o.unseen;
  const kind = {}, ideas = {}, own = {}, once = (o, k, f) => o[k] === undefined ? o[k] = f() : o[k], ability = t => (o.ability || 0) + once(kind, t.kind, () => 0.6 * gauss(r)), nature = k => once(ideas, k, () => or(o.sdIdea, 0.5) * gauss(TR.rng('world' + or(o.world, o.seed) + ':' + k)));
  /** One puzzle or story, played as the flow plays it. */
  const one = step => {
    const item = TR.remake(step.recipe), t = TR.type(step.type), key = step.type + '/' + item.idea, had = S.places[item.place] && S.places[item.place].met[item.idea], isNew = !(had && had.n), door = item.law && !item.law.open, practice = step.role === 'practice' && !step.shown, back = step.look !== undefined; if (o.each) o.each(S, step, item, 'before', out);
    const core = ability(t) - L.difficulty(item), x = core - (t.case ? 0 : nature(key)) + once(own, key, () => or(o.own, 0.4) * gauss(r)) + 0.62 * gauss(r) + (isNew ? 0 : o.price || 0); let p = step.shown ? 1 : 0.03 + (0.97 - or(o.slip, 0.06)) * TR.sig(x); if (door && !step.shown) p = Math.min(p, 0.6);
    const right = r() < p, aid = !step.shown && !t.case && !right && r() < (o.helps || 0), skipped = !step.shown && !aid && r() < (o.skips || 0), second = !right && step.type !== 'bet' && r() < 0.6, quick = !right && !!item.trap && r() < 0.35, ms = t.secs[1] * 1000 * (0.7 + r() * 0.6), base = { fits: false, ms, trap: item.trap && !aid && !skipped ? { move: item.trap.move, fell: quick } : null };
    const res = Object.assign(base, aid ? { first: null, solved: true, helped: true, help: 1, tries: 1, skipped: false } : skipped ? { first: null, solved: false, skipped: true, help: 0, tries: 0 } : { first: right, solved: right || second, skipped: false, help: 0, tries: right ? 1 : 2 }); let expected = null;
    if (practice && res.first !== null) { expected = R.first(S, step, item, right, day, quick).expected; res.count = { expected }; }
    out.log.push(Object.assign({ t: new Date(FIRST * 864e5 + out.log.length * 1000).toISOString(), round: S.round, type: step.type, recipe: item.recipe, level: item.level, expected: expected !== null ? +expected.toFixed(3) : step.pair && step.exp !== undefined ? step.exp : null, role: step.shown ? 'lesson' : step.role, first: res.first, solved: res.solved, help: res.help, skipped: res.skipped, fits: false, trap: res.trap, law: item.law ? { id: item.law.id, open: item.law.open } : null }, step.rematch ? { rematch: true } : {}, step.pair ? { pair: step.pair, met: step.met || 0 } : {}, step.guided ? { guided: true } : {}));
    out.steps.push({ round: S.round, day: day - FIRST, step, idea: item.idea, level: item.level, isNew, met: had ? had.n : 0, core, setting: item.setting });
    if (!back) { R.left(S, step, item, res, day); if (practice && !skipped) R.pace(S, step, ms); Q.first(S, step, item, res, day); }
    return [item, res];
  };
  for (let s; (s = R.intro(S));) { const [item, res] = one(s); if (item.law && res.tries) N.met(S, item, TR.hillOf(item.place), 0, true, res.first); S.intro++; }
  C.start(S, day);
  const round = () => {
    let things = 0; for (let guard = 0; guard < 14; guard++) {
      const s = S.plan.step; if (!s) break; if (s.what !== 'controls') things++;      // twenty seconds before a sealed pair
      if (s.what === 'puzzle') { if (!TR.type(s.type).case) { const g = C.guides(S, s.type, s.recipe.split('~')[2], TR.remake(s.recipe)); out.guide = g.some(x => x[0] !== 'controls'); for (const [, k] of g) S.seen[k] = 1; } const [item, res] = one(s); C.left(S, s, item, res, day); if (o.each) o.each(S, s, item, 'after'); }
      else { if (s.what === 'line') N.name(S, s.law, 'x', S.round, day); else if (s.what === 'lesson') Q.taught(S, s.move, day); else if (s.what === 'sealed') s.list.forEach((x, k) => M.sealed(S, s, k, r() < 0.55, day, false)); C.left(S, s, null, null, day); }
      if (S.plan.i < S.plan.slots.length) C.fill(S, day); else break;
    }
    const plan = S.plan, fin = C.finish(S, day); if (fin.where && fin.where.key) N.where(S, fin.where.law, fin.where.key, r() < 0.4, plan.items.find(i => i.recipe === fin.where.recipe).first, day);
    out.rounds.push({ round: S.round, things, dots: plan.slots.length, secs: plan.secs, day: day - FIRST, where: fin.where, items: plan.items }); S.visit.rounds++; C.told(S, C.notice(S, day)); C.start(S, day); if (o.between) S = o.between(S) || S;
  };
  const [days, per] = DAYS[o.week || 24];
  for (let week = 0; S.round <= o.rounds; week++) for (const w of days) {
    day = FIRST + week * 7 + w; now += 864e5; M.visit(S, now); L.rest(S.level, day);
    for (let j = 0; j < per && S.round <= o.rounds; j++) { const id = M.visitorDue(S, day); if (id) { for (let k = 0; k < 8; k++) M.visitorItem(S, id, k, r() < 0.5); M.visited(S, id, { knew: false, stopped: false }, day); } else round(); }
  }
  return Object.assign(out, { S, day });
}
