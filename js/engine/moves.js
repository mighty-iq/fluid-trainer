/* The three questions: when a lesson is due, what stands beside a puzzle, what the silent chances say (docs/dev/CONTRACTS-LOOP.md §4 and §13, PLAN §4.1).
     S.moves[question] { step: 0 not shown · 1 cued · 2 asked after · 3 silent, n: chances in this step, cue: day of the last reminder, hold: day "Show me" last named the question before a first try, silent: silent chances so far,
                         last: [1 if the answer was the quick one, else 0 … the last twenty silent chances since the last reminder], miss: [[1|0 the same, day, 'puzzle'|'life'] … the last ten misses among them],
                         since: chances since the lesson or since the question last went back, own: day it became the player's own, look: day it was last looked at again, bad: true after a bad look, gap: practice puzzles since the last chance, late: rounds its lesson has waited }
   A chance is a puzzle whose quick answer belongs to the question. Being right says little, because most puzzles are solved anyway; what counts is how often the answer was the quick one, and how many of the misses it makes up. */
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
  const aim = (S, type) => L.levelFor(S.level, type, Q().lesson_target);
  /** The types in play that can give the lesson of this question its puzzle. Kinds of the draw that are still closed are never in play. */
  M.ready = (S, move) => TR.composer.active(S).filter(id => M.best(id, move, aim(S, id), 2) && TR.measure.sees(S, id) && !TR.measure.closed(S, TR.type(id).kind));

  /* ---------- lessons ---------- */
  const shown = (S, move) => S.moves[move].step > 0 || S.lessons.some((l, k) => (l.move || order()[k]) === move);
  /** The question whose lesson could come by its round, with two types in play that have its quick answers, or null. Everybody gets all three. */
  const next = S => order().find((m, i) => !shown(S, m) && S.round > P().moves.lesson_after_round[i] && M.ready(S, m).length >= Q().types_with_trap_for_a_lesson) || null;
  /** The question whose lesson comes now, or null: not right after something else without a run, not soon after a visitor, not in a bad run and not after a hard round. But one that has waited for three rounds only waits for two misses in a row to pass: who never checks has one hard round after the other, and needs the lesson most. */
  M.due = S => { const m = next(S), late = !!m && (S.moves[m].late || 0) >= P().moves.lesson_waits_rounds; return m && TR.measure.apart(S, S.visit.visitor) && TR.measure.quiet(S) && !TR.measure.rough(S, late) && (late || !(S.log.slice(-1)[0] || {}).hard) ? m : null; };
  /** Called at the end of a round: a lesson that could have come has waited one round more. */
  M.waited = S => { const m = next(S); if (m) S.moves[m].late = (S.moves[m].late || 0) + 1; };
  /** Types that would let a lesson come that has too few of them in play, the best first. */
  M.wants = (S, types) => { const m = order().find(x => !shown(S, x) && M.ready(S, x).length < Q().types_with_trap_for_a_lesson); return m ? types.map(id => [M.best(id, m, aim(S, id), 2), id]).filter(x => x[0]).sort((a, b) => b[0] - a[0]).map(x => x[1]) : []; };
  /** The puzzle of the player's own at the end of a lesson: its quick answer belongs to the question, and it is aimed at 60 % for this player. The quicker types first, because the whole lesson should take a minute and a half. k: another one, 0, 1, 2 …
      o: { type, level } to choose them. The same player at the same level gets the same puzzle. Never a held-back idea, never one that needs its own guided puzzle first. Returns a step with role 'lesson', or null. */
  M.puzzle = (S, move, k, o) => {
    o = o || {}; k = k || 0; const seed = S.player + ':' + S.draws.seed + ':lesson:' + move, slow = id => TR.type(id).secs[1] + (M.best(id, move, aim(S, id), 2) < 0.5 ? 60 : 0), list = o.type ? [o.type] : TR.rng(seed).shuffle(M.ready(S, move)).sort((a, b) => slow(a) - slow(b)).slice(0, 3), r = TR.rng(seed + ':' + k), types = list.slice(k % (list.length || 1)).concat(list.slice(0, k % (list.length || 1)));
    for (const type of types) for (const d of [0, 1, -1, 2, -2]) {
      const p = TR.places[TR.type(type).place], lv = (o.level || aim(S, type)) + d, [from, top] = L.span(type); if (lv < from || lv > top) continue;
      const met = i => { const x = S.places[p.id] && S.places[p.id].met[i.id]; return x ? x.n : 0; }, ideas = r.shuffle(TR.composer.ideasLeft(S, p.id).filter(i => lv >= i.lv[0] && lv <= i.lv[1] && !(i.law && !i.law.open))).sort((a, b) => met(a) - met(b));
      for (const i of ideas) for (let s = 0; s < 4; s++) { const it = TR.make(type, i.id, lv, r.int(2 ** 31)); if (it && it.trap && it.trap.move === move && !TR.composer.guides(S, type, i.id, it).some(g => g[0] !== 'controls') && p.refuted(it, it.trap.answer)) return { what: 'puzzle', type, recipe: it.recipe, role: 'lesson', slot: 'lesson', p: +L.expected(S.level, type, L.difficulty(it)).toFixed(3) }; }
    }
    return null;
  };
  /** The lesson is over: from now on the question stands beside its puzzles. */
  M.taught = (S, move, day) => {
    if (!S.lessons.some(l => l.move === move)) S.lessons.push({ move, round: S.round, day }); S.visit.lesson = S.round;
    if (!S.moves[move].step) Object.assign(S.moves[move], { step: 1, n: 0, cue: day, last: [], miss: [], since: 0, gap: 0 }); delete S.moves[move].late;
  };

  /* ---------- a puzzle ---------- */
  /** Chances this question has had in *Play here* in this visit. More than a few of them would use up a whole stage in one place within minutes. */
  const here = (S, move) => (S.visit.stay || {})[move] || 0;
  /** The question this puzzle is a chance for, or null: practice and everyday cases, also with a law; not a rematch, not a lesson, nothing that is measured. */
  const chance = (S, step, item) => { const m = item && item.trap && item.trap.move; return m && S.moves[m] && (step.role === 'practice' || step.role === 'case') && !step.rematch && !step.shown && step.slot !== 'intro' && !(step.slot === 'stay' && here(S, m) >= Q().chances_in_play_here) ? m : null; };
  /** Asked when a puzzle opens: { move, stage: 'cued'|'after'|'silent', ask } or null. ask: in the stage 'after' the question "What decided it?" may be put (two extra questions a round, one of them kept free for "Where?"; in *Play here* two a visit). */
  M.mode = (S, step, item) => {
    const move = chance(S, step, item), stage = move && STAGE[S.moves[move].step], most = P().questions.per_round; if (!stage) return null; const plan = S.plan;
    return { move, stage, ask: stage === 'after' && (step.slot === 'stay' ? (S.visit.asked || 0) < most : !(plan && plan.asked + (plan.items.some(i => i.ask) ? 1 : 0) >= most)) };
  };
  const back = (S, move, step, day) => Object.assign(S.moves[move], { step, n: 0, cue: day, last: [], miss: [], since: 0 });
  /** The question stands under the puzzles again (a kind that is stuck, a level that stands still). If it was the player's own it has to be earned anew, as after a bad look: *You* doesn't call it theirs while a card says it is back. */
  M.recall = (S, move, day) => { const m = S.moves[move]; if (!m.step) return; back(S, move, 1, day); if (m.own !== null) m.bad = true; };
  /** What the silent chances say. It is asked at every fifth of them only: asked after each one, luck would add up until everybody had it.
      The player's own: the quick answer in at most two of the last twenty chances, and in at most two of the last ten misses. It takes ten misses: somebody who never checks and plays easy puzzles gives the quick answer seldom, too, and only the misses show it. The last reminder is fourteen days back, the last "Show me" that named the question four.
      One stage back: the quick answer in eight of the last twenty. (Three of the last four misses, as it was before, happened to every careful player sooner or later: a third of their misses are the quick answer by luck.) */
  function judge(S, move, day) {
    const m = S.moves[move], Y = Q().yours, B = Q().stage_back, A = Q().look_again, miss = m.miss.map(x => x[0]), quick = l => TR.sum(l); if (m.silent % Y.look_every) return null;
    const own = move !== 'else' && m.last.length >= Y.chances && quick(m.last) <= Y.quick_share * Y.chances && miss.length >= Y.misses && quick(miss) <= Y.quick_misses && day - m.cue >= P().moves.days_after_cue && (typeof m.hold !== 'number' || day - m.hold >= Y.help_holds_days);
    if (m.own !== null && !m.bad) {      // it is never taken back. After thirty days the misses since then are looked at once more
      const from = m.look === null ? m.own : m.look, since = m.miss.filter(x => x[1] > from).map(x => x[0]); if (day - from < P().moves.recheck_days || since.length < A.misses) return null;
      m.look = day; if (quick(since) < A.quick_at_least) return null; back(S, move, 1, day); m.bad = true; return 'back';
    }
    if (own) { const first = m.own === null; if (first) m.own = day; else { delete m.bad; m.look = day; } return first ? 'yours' : null; }
    if (m.last.length >= B.chances && quick(m.last.slice(-B.chances)) >= B.quick_at_least && m.since >= B.chances_between) { back(S, move, 2, day); return 'back'; }
    return null;
  }
  /** Call it once when a puzzle is left, whatever it was and wherever it was played; the composer's `left` makes up for it when it was forgotten. r is the result of the item screen.
      Counts the chances and the quick answers, and what *stuck* and the band need. Returns 'yours' when the question became the player's own, 'back' when it went back a step, else null. */
  M.first = (S, step, item, r, day) => {
    if (!r || step.counted) return null; step.counted = true; const inRound = step.role === 'practice' && !step.shown && !['intro', 'stay', 'rematch'].includes(step.slot), tried = !r.fits && (r.first !== null && r.first !== undefined || r.helped);
    const wrong = r.first === false && !(r.solved && r.tries === 1), quick = wrong && !!(r.trap && r.trap.fell);      // opened by luck: no wrong answer
    if (step.role === 'practice' && !step.shown && tried) {
      const exp = r.count && r.count.expected ? r.count.expected : step.exp || L.expected(S.level, step.type, L.difficulty(item)), door = !!(item.law && !item.law.open);
      TR.stuck.tried(S, step, r, exp, door); if (!door && (r.first === true || r.first === false)) TR.measure.tried(S, step, item, r.first, quick);
    }
    const move = tried ? chance(S, step, item) : null, early = r.helpBefore !== undefined ? r.helpBefore : !!r.help && r.first === null;      // help before the first try names the question: that is no chance, and for a few days the question isn't called the player's own
    if (inRound) for (const m of order()) if (S.moves[m].step) S.moves[m].gap = m === move && !early || r.skipped && !tried && item.trap && item.trap.move === m ? 0 : (S.moves[m].gap || 0) + 1;      // a chance that was skipped has had its turn: otherwise the same types would be brought again and again
    if (step.slot === 'stay' && r.asked) S.visit.asked = (S.visit.asked || 0) + 1;
    if (!move || !S.moves[move].step) return null; const m = S.moves[move]; if (early) { m.hold = day; return null; }
    m.n++; m.since = (m.since || 0) + 1; if (step.slot === 'stay') (S.visit.stay = S.visit.stay || {})[move] = here(S, move) + 1;
    if (m.step < 3) { m.cue = day; if (m.n >= (m.step === 1 ? P().moves.cued : P().moves.asked_after)) { m.step++; m.n = 0; } return null; }
    m.silent++; if (step.type !== 'bet') {      // in a bet there is only one wrong answer, and it is the quick one
      m.last = (m.last || []).concat(quick ? 1 : 0).slice(-Q().yours.chances); if (wrong) m.miss = m.miss.concat([[quick ? 1 : 0, day, step.role === 'case' ? 'life' : 'puzzle']]).slice(-Q().yours.misses);
    }
    return judge(S, move, day);
  };
  /** Questions whose next chance is due, the most overdue first: at least one chance in six practice puzzles, for the third question one in ten. `ahead`: so many puzzles before the last moment. */
  M.owed = (S, ahead) => order().filter(m => S.moves[m].step).map(m => [(S.moves[m].gap || 0) + 1 + ahead - Q().chance_every_puzzles[m], m]).filter(x => x[0] >= 0).sort((a, b) => b[0] - a[0]).map(x => x[1]);

  /** What the player's silent chances say so far, for *You*: data only, the sentences are in pool.js. After a bad look it isn't called theirs until it is theirs again. */
  M.mine = S => order().map(m => { const x = S.moves[m]; return { move: m, name: M.name[m], stage: STAGE[x.step], n: x.n, silent: x.silent, misses: { quick: TR.sum(x.miss.map(z => z[0])), of: x.miss.length }, own: x.bad ? null : x.own, canBeOwn: m !== 'else' }; });
})();
