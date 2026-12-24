/* The three questions: when a lesson is due, what stands beside a puzzle, what a miss says (docs/dev/CONTRACTS-LOOP.md §4, PLAN §4.1).
     S.moves[question] { step: 0 not shown · 1 cued · 2 asked after · 3 silent, n: chances in this step, cue: day of the last reminder, miss: [[1 if it was the quick answer, day, 'puzzle'|'life'] … the last ten misses in silent chances],
                         silent: silent chances so far, own: day it became the player's own, look: day it was last looked at again, gap: practice puzzles since the last chance }
   A chance is a puzzle whose quick answer belongs to the question. Right answers say little, because most puzzles are solved anyway: only the misses are judged. */
(function () {
  'use strict';
  const TR = globalThis.TR, P = () => TR.params, Q = () => P().loop, L = TR.level, M = TR.moves = {}, order = () => P().moves.order;
  M.name = { fits: 'Does it fit everything?', settle: 'What would settle it?', else: 'What else fits?' };
  const STAGE = [null, 'cued', 'after', 'silent'];

  /* ---------- which type has which quick answers (data/live.json "traps", made by tools/traps.mjs) ---------- */
  /** The share of puzzles of this type and level whose quick answer belongs to the question. */
  M.share = (type, move, level) => { const t = TR.traps && TR.traps[type] && TR.traps[type][move]; return t && t[level - 1] ? t[level - 1] / 100 : 0; };
  /** The best share within `far` levels of this one. Less than one puzzle in five isn't worth looking for: it would take too long to find one. */
  M.best = (type, move, level, far) => { let b = 0; for (let d = -far; d <= far; d++) b = Math.max(b, M.share(type, move, level + d)); return b >= 0.2 ? b : 0; };
  const aim = (S, type) => L.levelFor(S.level, type, Q().lesson_opening_target);
  /** The types in play that can give the lesson of this question its puzzles. Kinds of the draw that are still closed are never in play. */
  M.ready = (S, move) => TR.composer.active(S).filter(id => M.best(id, move, aim(S, id), 2) && TR.measure.sees(S, id) && !TR.measure.closed(S, TR.type(id).kind));

  /* ---------- lessons ---------- */
  const shown = (S, move) => S.moves[move].step > 0 || S.lessons.some((l, k) => (l.move || order()[k]) === move);
  /** The question whose lesson comes now, or null: after its round, with two types in play that have its quick answers, not right after something else without a run, not in a visit with a visitor. */
  M.due = S => S.visit.visitor || !TR.measure.quiet(S) ? null : order().find((m, i) => !shown(S, m) && S.round > P().moves.lesson_after_round[i] && M.ready(S, m).length >= Q().types_with_trap_for_a_lesson) || null;
  /** Types that would let a lesson come that has too few of them in play, the best first. */
  M.wants = (S, types) => { const m = order().find(x => !shown(S, x) && M.ready(S, x).length < Q().types_with_trap_for_a_lesson); return m ? types.map(id => [M.best(id, m, aim(S, id), 2), id]).filter(x => x[0]).sort((a, b) => b[0] - a[0]).map(x => x[1]) : []; };
  /** A puzzle for a lesson, whose quick answer belongs to the question, aimed at 55 % for this player: k = 0 and 1 are the two that open the lesson, from two types; 2 is the one after it.
      o: { type, level } for the one the Voice solves. The same player at the same level gets the same puzzle. Never a held-back idea, never one that needs its own guided puzzle first. Returns a step with role 'lesson', or null. */
  M.puzzle = (S, move, k, o) => {
    o = o || {}; const seed = S.player + ':' + S.draws.seed + ':lesson:' + move, list = o.type ? [o.type] : TR.rng(seed).shuffle(M.ready(S, move)).sort((a, b) => M.best(b, move, aim(S, b), 2) - M.best(a, move, aim(S, a), 2)).slice(0, 3), r = TR.rng(seed + ':' + k), types = list.slice(k % (list.length || 1)).concat(list.slice(0, k % (list.length || 1)));
    for (const type of types) for (const d of [0, 1, -1, 2, -2]) {
      const p = TR.places[TR.type(type).place], lv = (o.level || aim(S, type)) + d, met = i => { const x = S.places[p.id] && S.places[p.id].met[i.id]; return x ? x.n : 0; }, ideas = r.shuffle(TR.trained(p.id).filter(i => lv >= i.lv[0] && lv <= i.lv[1] && !(i.law && !i.law.open))).sort((a, b) => met(a) - met(b));
      for (const i of ideas) for (let s = 0; s < 4; s++) { const it = TR.make(type, i.id, lv, r.int(2 ** 31)); if (it && it.trap && it.trap.move === move && !TR.composer.guides(S, type, i.id, it).some(g => g[0] !== 'controls') && p.refuted(it, it.trap.answer)) return { what: 'puzzle', type, recipe: it.recipe, role: 'lesson', slot: 'lesson', p: +L.expected(S.level, type, L.difficulty(it)).toFixed(3) }; }
    }
    return null;
  };
  /** The lesson is over. known: both opening puzzles were right, "You already do this." */
  M.taught = (S, move, known, day) => {
    if (!S.lessons.some(l => l.move === move)) S.lessons.push({ move, round: S.round, day, known: !!known }); S.visit.lesson = true;
    if (!S.moves[move].step) Object.assign(S.moves[move], { step: known ? 3 : 1, n: 0, cue: day, miss: [], gap: 0 });
  };

  /* ---------- a puzzle ---------- */
  /** The question this puzzle is a chance for, or null: practice and everyday cases, also with a law; not a rematch, not a lesson, nothing that is measured. */
  const chance = (S, step, item) => { const m = item && item.trap && item.trap.move; return m && S.moves[m] && (step.role === 'practice' || step.role === 'case') && !step.rematch && !step.shown && step.slot !== 'intro' ? m : null; };
  /** Asked when a puzzle opens: { move, stage: 'cued'|'after'|'silent', ask } or null. ask: in the stage 'after' the question "What decided it?" may be put (two extra questions a round, one of them kept free for "Where?"). */
  M.mode = (S, step, item) => {
    const move = chance(S, step, item), stage = move && STAGE[S.moves[move].step]; if (!stage) return null; const plan = S.plan;
    return { move, stage, ask: stage === 'after' && !(plan && plan.asked + (plan.items.some(i => i.ask) ? 1 : 0) >= P().questions.per_round) };
  };
  const back = (S, move, step, day) => Object.assign(S.moves[move], { step, n: 0, cue: day, miss: [] });
  /** The question stands under the puzzles again (a kind that is stuck). */
  M.recall = (S, move, day) => { if (S.moves[move].step) back(S, move, 1, day); };
  function judge(S, move, day) {
    const m = S.moves[move], Y = Q().yours, B = Q().stage_back, quick = list => TR.sum(list.map(x => x[0]));
    if (m.own !== null) {      // it is never taken back. After thirty days the misses since then are looked at once more
      const since = m.look === null ? m.own : m.look, last = m.miss.filter(x => x[1] > since).slice(-Y.misses); if (day - since < P().moves.recheck_days || last.length < Y.misses) return null;
      m.look = day; if (quick(last) < B.quick_at_least) return null; back(S, move, 1, day); return 'back';
    }
    if (move !== 'else' && m.miss.length >= Y.misses && quick(m.miss.slice(-Y.misses)) <= Y.quick_at_most && day - m.cue >= P().moves.days_after_cue) { m.own = day; return 'yours'; }
    if (m.miss.length >= B.misses && quick(m.miss.slice(-B.misses)) >= B.quick_at_least && m.n + P().moves.asked_after >= B.chances_between) { back(S, move, 2, day); return 'back'; }
    return null;
  }
  /** Call it once when a puzzle is left, whatever it was and wherever it was played; the composer's `left` makes up for it when it was forgotten. r is the result of the item screen.
      Counts the chances, the misses, what *stuck* and the band need. Returns 'yours' when the question became the player's own, 'back' when it went back a step, else null. */
  M.first = (S, step, item, r, day) => {
    if (!r || step.counted) return null; step.counted = true; const inRound = step.role === 'practice' && !step.shown && !['intro', 'stay', 'rematch'].includes(step.slot), tried = !r.fits && (r.first !== null && r.first !== undefined || r.helped);
    if (step.role === 'practice' && !step.shown && tried) {
      const exp = r.count && r.count.expected ? r.count.expected : step.exp || L.expected(S.level, step.type, L.difficulty(item)), door = !!(item.law && !item.law.open);
      TR.stuck.tried(S, step, r, exp, door); if (!door) TR.measure.tried(S, r.first === true, exp);
    }
    const move = tried ? chance(S, step, item) : null, early = r.helpBefore !== undefined ? r.helpBefore : !!r.help && r.first === null;      // help before the first try names the question: that is a reminder, not a chance
    if (inRound) for (const m of order()) if (S.moves[m].step) S.moves[m].gap = m === move && !early ? 0 : (S.moves[m].gap || 0) + 1;
    if (!move || !S.moves[move].step) return null; const m = S.moves[move]; if (early) { m.cue = day; return null; }
    m.n++;
    if (m.step < 3) { m.cue = day; if (m.n >= (m.step === 1 ? P().moves.cued : P().moves.asked_after)) { m.step++; m.n = 0; } return null; }
    m.silent++; const wrong = r.first === false && !(r.solved && r.tries === 1);      // opened by luck: no wrong answer
    if (wrong && step.type !== 'bet') m.miss = m.miss.concat([[r.trap && r.trap.fell ? 1 : 0, day, step.role === 'case' ? 'life' : 'puzzle']]).slice(-10);      // in a bet there is only one wrong answer, and it is the quick one
    return judge(S, move, day);
  };
  /** Questions whose next chance is due, the most overdue first: at least one chance in six practice puzzles, for the third question one in ten. `ahead`: so many puzzles before the last moment. */
  M.owed = (S, ahead) => order().filter(m => S.moves[m].step).map(m => [(S.moves[m].gap || 0) + 1 + ahead - Q().chance_every_puzzles[m], m]).filter(x => x[0] >= 0).sort((a, b) => b[0] - a[0]).map(x => x[1]);

  /** What the player's misses say so far, for *You*: data only, the sentences are in pool.js. */
  M.mine = S => order().map(m => { const x = S.moves[m], last = x.miss.slice(-Q().yours.misses); return { move: m, name: M.name[m], stage: STAGE[x.step], n: x.n, silent: x.silent, misses: { quick: TR.sum(last.map(z => z[0])), of: last.length }, own: x.own, canBeOwn: m !== 'else' }; });
})();
