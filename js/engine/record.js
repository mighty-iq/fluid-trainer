/* What an answer changes: level, depth of the place, light on the map, ideas met, the Rematch shelf. One file for the app and the season test. */
(function () {
  'use strict';
  const TR = globalThis.TR, P = () => TR.params, L = TR.level, C = TR.composer, R = TR.record = {};

  /** The puzzles before the map: { what, type, recipe, role, slot, shown } or null when the map comes. */
  R.intro = function (S) {
    const e = P().first_session.before_the_map[S.intro]; if (!e) return null;
    const shown = e[1] === 'shown', item = TR.scripted(e[0], shown ? 'shown' : e[0] === 'order.grids' ? 'lamp' : 'alone');
    if (!S.open.includes(e[0])) TR.composer.open(S, e[0]);
    return { what: 'puzzle', type: e[0], recipe: item.recipe, role: shown ? 'lesson' : 'practice', slot: 'intro', p: null, law: item.law ? item.law.id : null, expected: null, shown };
  };

  /** Played beside the round: *Play here*, a Rematch from the shelf. */
  const beside = step => step.slot === 'stay' || step.slot === 'rematch';
  /** Is this answer the quick one, the one the puzzle suggests? "Show it" gives no answer at all: that isn't it. */
  R.quick = (item, answer) => { const t = item.trap, p = TR.places[item.place]; return !!t && answer !== null && answer !== undefined && (p.same ? p.same(item, t.answer, answer) : TR.same(t.answer, answer)); };
  /** So many first tries a place remembers: enough for a mark (four of the last five at that height) and for *stuck* (the last thirteen). There are up to sixty places in a save. */
  const KEPT = 24;
  /** The first try. Only here do level and depth move. quick: it went wrong with the quick answer (R.quick). Returns { expected, before, marks } */
  R.first = function (S, step, item, ok, day, quick) {
    if (step.role !== 'practice') return { expected: null, before: null, marks: [] };
    L.renew(S); const p = C.place(S, item.place), before = { level: TR.clone(S.level), place: TR.clone(p) }, knew = item.law && !item.law.open ? 0 : L.chance(S.level, step.type, L.difficulty(item));
    const a = L.answer(S.level, step.type, item, ok, step.expected, beside(step), quick), D = P().depth, marks = [];
    p.n++; S.puzzles++; S.sinceNew++; p.hist = p.hist.concat([[item.level, ok ? 1 : 0, day]]).slice(-KEPT); before.whole = TR.stuck.whole.tried(S, item.place, ok, knew, R.atTop(item), !ok && quick ? item.trap.move : null);
    const solved = Math.max(0, ...p.hist.filter(h => h[1]).map(h => h[0])), g = S.level.tries ? Math.min(L.gauge(S.level, step.type), solved + P().start.above_hardest_solved) : L.gauge(S.level, step.type), last = p.hist.slice(-D.down_after_misses[1]).filter(h => !h[1]).length;
    if (ok && g > p.gauge) p.gauge = g; else if (!ok && last >= D.down_after_misses[0] && p.gauge > 1 && g < p.gauge) { p.gauge--; before.fell = 1; }
    for (let lv = p.held + 1; lv <= item.level; lv++) {
      const w = p.hist.filter(h => h[0] >= lv).slice(-D.held[1]);
      if (w.length === D.held[1] && TR.sum(w.map(h => h[1])) >= D.held[0] && new Set(w.map(h => h[2])).size >= D.days) { p.held = lv; marks.push(lv); }
    }
    return { expected: a.expected, before, marks, rose: p.gauge > before.place.gauge };
  };
  /** "My rule fits too": as if this one try had not been there. What was played since stays. */
  R.undo = function (S, item, before) {
    if (!before) return; const p = S.places[item.place], since = p ? p.n - before.place.n - 1 : 0; L.undo(S.level, before.level); TR.stuck.whole.undo(S, before.whole); S.puzzles = Math.max(0, S.puzzles - 1); S.sinceNew = Math.max(0, S.sinceNew - 1);
    if (since <= 0) { S.places[item.place] = before.place; return; }
    if (p.hist.length > since) p.hist.splice(p.hist.length - 1 - since, 1); p.n--; p.gauge += before.fell || 0;
  };

  /** The puzzle is left. r.why, if it was skipped before a first try: 'easy' · 'hard' · 'later' ("Not now"). Returns { lit, askFewer: the player has said "Not now" to this type every third time } */
  R.left = function (S, step, item, r, day) {
    if (!['practice', 'wall', 'sent', 'stay'].includes(step.role)) return { lit: false };      // cases, lessons, sealed puzzles, visitors and Climb leave no trace on the map or the shelf
    if (r.first === null && step.role === 'practice' && !r.fits) { L.renew(S); const q = C.place(S, item.place); q.more = (q.more || 0) + 1; S.more = (S.more || 0) + 1; S.sinceNew++; if (r.helped) L.helped(S.level, step.type, item, beside(step)); else if (r.skipped) L.skipped(S.level, step.type, item, beside(step), r.why || 'later'); }      // help weighs a part of a miss for the level, a skip what its reason says (js/engine/level.js); neither does anything to the hill, and both count as a puzzle for what comes next; a puzzle the player objects to weighs nothing
    const p = C.place(S, item.place), out = { lit: false }, idea = item.idea[0] === '_' ? item.sister : item.idea;
    if (r.solved && !r.helped && !p.lit) { p.lit = day; out.lit = true; }
    if (idea && !r.fits) {
      const m = p.met[idea] = p.met[idea] || { n: 0, won: 0, at: 0 }; m.n++; m.at = C.total(S); if (r.first) m.won++;
      if ((!r.solved || r.helped) && !r.skipped && !S.rematch.some(x => x.type === step.type && x.idea === idea)) S.rematch = S.rematch.concat({ type: step.type, idea, level: Math.max(1, item.level), round: S.round, day, recipe: item.recipe }).slice(-12);
    }
    if (step.role === 'practice' && r.first !== null && !r.fits) S.quick = (S.quick || []).concat((R.atTop(item) ? 10 : 0) + (!r.first ? 0 : r.ms < P().recovery.offer_harder.quick_below * TR.type(step.type).secs[1] * 1000 ? 2 : 1)).slice(-P().recovery.offer_harder.of_last);
    if (r.skipped && r.first === null && (r.why || 'later') === 'later' && step.role === 'practice' && !beside(step)) { const n = S.skips[step.type] = (S.skips[step.type] || 0) + 1; out.askFewer = !C.fewer(S, step.type) && n % P().recovery.skips_of_a_kind_before_asking === 0; }
    return out;
  };

  /** Is this about as hard as it gets? Height 11 or 12, or the last one of a place that ends below. */
  R.atTop = item => item.level >= Math.min(P().loop.quick_round.nothing_harder_from, TR.topOf(item.place));
  /** For "That was quick. Harder?" on the card: most of the last first tries were right, and most of these took a fraction of the time the type usually takes. A miss now and then doesn't count against it: who is quick and slips often gets puzzles that are too easy, and the answers alone don't show it (docs/dev/PLAN.md §8). Not when most of them were as hard as it gets: there is nothing harder to give.
      S.quick: 0 wrong, 1 right, 2 right and quick, ten more for one at the top. */
  R.tooEasy = S => { const Q = P().recovery.offer_harder, x = S.quick || []; return S.settings.pace !== 'harder' && !L.hard(S.level) && x.length >= Q.of_last && x.filter(v => v % 10).length >= Q.right && x.filter(v => v % 10 === 2).length >= Q.quick && x.filter(v => v > 9).length * 2 <= x.length; };

  /** Personal speed: how long this player takes against the catalogue's middle, moved gently. */
  R.pace = function (S, step, ms) {
    const t = TR.type(step.type), x = TR.clamp(ms / 1000 / t.secs[1], 0.3, 3); S.speed = TR.clamp((S.speed || 1) * 0.85 + x * 0.15, 0.5, 2.2);
  };

  const stop = x => /[?]$/.test(x) ? x : x + '.';
  /** The one sentence on the card: the first that is true. A world that is solved for the first time on a hill that is lit already says its world, too. */
  R.sentence = function (S, round) {
    const n = round;
    if (n.joined.length) return { kind: 'dotted', law: n.joined[0], text: 'Something links these two. A third place will turn up soon.' };
    if (n.named) return { kind: 'named', law: n.named, text: '“' + S.lines[n.named].named.name + '” is on your map now. It may run through other places.' };
    if (n.lit.length) return { kind: 'lit', place: n.lit[0], text: n.lit.length > 1 ? 'New lights on your map.' : 'New on your map: ' + stop(TR.nameOf(n.lit[0])) };
    if (n.marks.length) return { kind: 'mark', place: n.marks[0].place, text: TR.nameOf(n.marks[0].place) + ': a new highest mark.' };
    if (n.rose.length) return { kind: 'gauge', place: n.rose[0], text: 'You got higher in ' + stop(TR.nameOf(n.rose[0])) };
    if (n.rematch) return { kind: 'rematch', text: 'One that beat you before didn’t this time.' };
    if (n.second) return { kind: 'second', text: n.second > 1 ? 'You won ' + ['', '', 'two', 'three', 'four'][Math.min(4, n.second)] + ' back on the second try.' : 'You won one back on the second try.' };
    return { kind: 'plain', text: 'The map keeps what you had. Every hill waits where you left it.' };
  };
})();
