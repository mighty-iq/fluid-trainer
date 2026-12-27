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
  /** How high the hill of this place stands on the map: the best of its worlds that are lit. */
  const hill = (S, id) => Math.max(0, ...TR.worldsOf(TR.hillOf(id)).map(t => S.places[t.place]).filter(p => p && p.lit).map(p => p.gauge));
  /** The first try. Only here do level and depth move. quick: it went wrong with the quick answer (R.quick). Returns { expected, before, marks, rose, stood: the height of the hill before it } */
  R.first = function (S, step, item, ok, day, quick) {
    if (step.role !== 'practice') return { expected: null, before: null, marks: [] };
    L.renew(S); const p = C.place(S, item.place), stood = hill(S, item.place), before = { level: TR.clone(S.level), place: TR.clone(p) }, knew = item.law && !item.law.open ? 0 : L.chance(S.level, step.type, L.difficulty(item));
    const a = L.answer(S.level, step.type, item, ok, step.expected, beside(step), quick), D = P().depth, marks = [];
    p.n++; S.puzzles++; S.sinceNew++; p.hist = p.hist.concat([[item.level, ok ? 1 : 0, day]]).slice(-KEPT); before.whole = TR.stuck.whole.tried(S, item.place, ok, knew, R.atTop(item), !ok && quick ? item.trap.move : null);
    const solved = Math.max(0, ...p.hist.filter(h => h[1]).map(h => h[0])), g = S.level.tries ? Math.min(L.gauge(S.level, step.type), solved + P().start.above_hardest_solved) : L.gauge(S.level, step.type), last = p.hist.slice(-D.down_after_misses[1]).filter(h => !h[1]).length;
    if (ok && g > p.gauge) p.gauge = g; else if (!ok && last >= D.down_after_misses[0] && p.gauge > Math.max(1, p.held) && g < p.gauge) { p.gauge--; before.fell = 1; }
    for (let lv = p.held + 1; lv <= item.level; lv++) {
      const w = p.hist.filter(h => h[0] >= lv).slice(-D.held[1]);
      if (w.length === D.held[1] && TR.sum(w.map(h => h[1])) >= D.held[0] && new Set(w.map(h => h[2])).size >= D.days) { p.held = lv; marks.push(lv); }
    }
    if (p.gauge < p.held) p.gauge = p.held;      // what is kept for good is never above the hill
    return { expected: a.expected, before, marks, rose: p.gauge > before.place.gauge, stood };
  };
  /** "My rule fits too": as if this one try had not been there. What was played since stays. */
  R.undo = function (S, item, before) {
    if (!before) return; const p = S.places[item.place], since = p ? p.n - before.place.n - 1 : 0; L.undo(S.level, before.level); TR.stuck.whole.undo(S, before.whole); S.puzzles = Math.max(0, S.puzzles - 1); S.sinceNew = Math.max(0, S.sinceNew - 1);
    if (since <= 0) { S.places[item.place] = before.place; return; }
    if (p.hist.length > since) p.hist.splice(p.hist.length - 1 - since, 1); p.n--; p.gauge += before.fell || 0;
  };

  /** How many of the last `of` puzzles were left this way, this one included. S.often: { later: "Not now" to one that wasn't a sure one, fits: "My rule fits too" }, each time the number of puzzles by then. */
  const often = (S, what, of) => { const o = S.often || (S.often = { later: [], fits: [] }), n = C.total(S); o[what] = o[what].filter(x => n - x < of).concat(n); return o[what].length; };
  /** What a skip says about the level. "Not now" says nothing. But whoever leaves again and again what they would miss would climb and climb, so from the third in ten puzzles on it counts a little, unless the puzzle was a sure one. */
  const reason = (S, step, item, why) => { const N = P().recovery.not_now; return why === 'later' && L.chance(S.level, step.type, L.difficulty(item)) < N.chance_below && often(S, 'later', N.of_last) >= N.from ? 'often' : why; };
  /** "My rule fits too" again: would the next one count for the level? Two in twenty puzzles don't; every further one is like a puzzle solved with help. */
  R.objects = S => { const O = P().recovery.objections, n = C.total(S) - 1; return ((S.often || {}).fits || []).filter(x => n - x < O.of_last).length >= O.free; };
  /** The puzzle is left. r.why, if it was skipped before a first try: 'easy' · 'hard' · 'later' ("Not now"). Returns { lit, askFewer: the third "Not now" to this type, and it wasn't asked about lately } */
  R.left = function (S, step, item, r, day) {
    if (!['practice', 'wall', 'sent', 'stay'].includes(step.role)) return { lit: false };      // cases, lessons, sealed puzzles, visitors and Climb leave no trace on the map or the shelf
    if (r.first === null && step.role === 'practice' && !r.fits) { L.renew(S); const q = C.place(S, item.place); q.more = (q.more || 0) + 1; S.more = (S.more || 0) + 1; S.sinceNew++; if (r.helped) L.helped(S.level, step.type, item, beside(step)); else if (r.skipped) L.skipped(S.level, step.type, item, beside(step), reason(S, step, item, r.why || 'later')); }      // help weighs a part of a miss for the level, a skip what its reason says (js/engine/level.js); neither does anything to the hill, and both count as a puzzle for what comes next
    if (r.fits && step.role === 'practice' && often(S, 'fits', P().recovery.objections.of_last) > P().recovery.objections.free) { L.renew(S); L.helped(S.level, step.type, item, beside(step)); }      // a puzzle the player objects to weighs nothing, but not every one of them
    const p = C.place(S, item.place), out = { lit: false }, idea = item.idea[0] === '_' ? item.sister : item.idea;
    if (r.solved && !r.helped && !p.lit) { p.lit = day; out.lit = true; }
    if (idea && !r.fits) {
      const m = p.met[idea] = p.met[idea] || { n: 0, won: 0, at: 0 }; m.n++; m.at = C.total(S); if (r.first) m.won++;
      if ((!r.solved || r.helped) && !r.skipped && !S.rematch.some(x => x.type === step.type && x.idea === idea)) S.rematch = S.rematch.concat({ type: step.type, idea, level: Math.max(1, item.level), round: S.round, day, recipe: item.recipe }).slice(-P().recovery.shelf);
    }
    if (step.role === 'practice' && r.first !== null && !r.fits) S.quick = (S.quick || []).concat((R.atTop(item) ? 10 : 0) + (!r.first ? 0 : r.ms < P().recovery.offer_harder.quick_below * TR.type(step.type).secs[1] * 1000 ? 2 : 1)).slice(-P().recovery.offer_harder.of_last);
    if (r.skipped && r.first === null && (r.why || 'later') === 'later' && step.role === 'practice' && !beside(step)) { const n = S.skips[step.type] = (S.skips[step.type] || 0) + 1; const Q = P().recovery, key = 'fewer:' + step.type; out.askFewer = !C.fewer(S, step.type) && n % Q.skips_of_a_kind_before_asking === 0 && !(S.round - S.seen[key] < Q.asks_again_after_rounds); if (out.askFewer) S.seen[key] = S.round; }
    return out;
  };

  /** Is this about as hard as it gets? Height 11 or 12, or the last one of a place that ends below. */
  R.atTop = item => item.level >= Math.min(P().loop.quick_round.nothing_harder_from, TR.topOf(item.place));
  /** For "That was quick. Harder?" on the card: most of the last first tries were right, and most of these took a fraction of the time the type usually takes. A miss now and then doesn't count against it: who is quick and slips often gets puzzles that are too easy, and the answers alone don't show it (docs/dev/PLAN.md §8). Not when most of them were as hard as it gets: there is nothing harder to give.
      S.quick: 0 wrong, 1 right, 2 right and quick, ten more for one at the top. */
  R.tooEasy = S => { const Q = P().recovery.offer_harder, x = S.quick || []; return S.settings.pace !== 'harder' && !L.hard(S.level) && x.length >= Q.of_last && x.filter(v => v % 10).length >= Q.right && x.filter(v => v % 10 === 2).length >= Q.quick && x.filter(v => v > 9).length * 2 <= x.length; };

  /** Is this step easier than the player's last five tries were, in the middle? */
  R.easier = (S, step) => { const l = (S.level.log || []).filter(t => t[4] !== 2 && t[4] !== 5).slice(-P().recovery.hard_run[1]), item = step.role === 'practice' && TR.remake(step.recipe); return !!item && l.length > 0 && L.difficulty(item) < TR.sum(l.map(t => t[1])) / l.length; };

  /** Personal speed: how long this player takes against the catalogue's middle, moved gently. */
  R.pace = function (S, step, ms) {
    const t = TR.type(step.type), x = TR.clamp(ms / 1000 / t.secs[1], 0.3, 3); S.speed = TR.clamp((S.speed || 1) * 0.85 + x * 0.15, 0.5, 2.2);
  };

  /** The hills that stand higher than at their first try of this round, the biggest step first, and those of which more is kept for good now: [[hill, from, to, kept: the height that is kept, or 0 if that didn't grow]]. A new hill starts at 0. */
  R.rises = function (S, round) {
    const from = round.from || {}, out = [];
    for (const h of new Set(Object.keys(from).concat(round.marks.map(m => TR.hillOf(m.place))))) {
      const now = hill(S, h), was = from[h] === undefined ? now : from[h], worlds = [...new Set(TR.worldsOf(h).map(t => t.place))].filter(p => S.places[p] && S.places[p].lit), held = Math.max(0, ...worlds.map(p => S.places[p].held || 0));
      const before = Math.max(0, ...worlds.map(p => { const l = round.marks.filter(m => m.place === p).map(m => m.level); return l.length ? Math.min(...l) - 1 : S.places[p].held || 0; })), kept = held > before ? held : 0;
      if (now > was || kept) out.push([h, was, now, kept]);
    }
    return out.sort((a, b) => (b[2] - b[1]) - (a[2] - a[1]));
  };
  const stop = x => /[?]$/.test(x) ? x : x + '.';
  /** The one sentence on the card: the first that is true. A world that is solved for the first time on a hill that is lit already says its world, too. */
  R.sentence = function (S, round) {
    const n = round;
    if (n.joined.length) return { kind: 'dotted', law: n.joined[0], text: Object.keys(S.lines[n.joined[0]].found).length > 2 ? 'Something links these three. In one of the next rounds you say what they have in common.' : 'Something links these two. A third place will turn up soon.' };
    if (n.named) return { kind: 'named', law: n.named, text: '“' + S.lines[n.named].named.name + '” is on your map now. It may run through other places.' };
    if (n.lit.length) return { kind: 'lit', place: n.lit[0], text: n.lit.length > 1 ? 'New lights on your map.' : 'New on your map: ' + stop(TR.nameOf(n.lit[0])) };
    if (n.marks.length) { const id = n.marks[0].place; return { kind: 'mark', place: id, text: `In ${TR.nameOf(id)}, height ${S.places[id].held} is yours for good.` }; }
    const up = n.rose.find(x => S.places[x].gauge > (S.places[x].said || 0)); if (up) { S.places[up].said = S.places[up].gauge; return { kind: 'gauge', place: up, text: 'You got higher in ' + stop(TR.nameOf(up)) }; }      // a height that was named before isn't news
    if (n.rematch) return { kind: 'rematch', text: 'One that beat you before didn’t this time.' };
    if (n.second) return { kind: 'second', text: n.second > 1 ? 'You won ' + ['', '', 'two', 'three', 'four'][Math.min(4, n.second)] + ' back on the second try.' : 'You won one back on the second try.' };
    const down = Object.keys(n.from || {}).filter(h => hill(S, h) < n.from[h]).length; if (down) return { kind: 'plain', text: down > 1 ? `${['', '', 'Two', 'Three', 'Four'][Math.min(4, down)]} hills went down a step. Right first tries there can take them up again.` : 'One hill went down a step. Right first tries there can take it up again.' };
    const back = R.rises(S, n)[0]; if (back) return { kind: 'back', place: back[0], text: 'You’re back up in ' + stop(TR.nameOf(back[0], true)) };      // as high as it was before
    return { kind: 'plain', text: 'The map keeps what you had. Every hill waits where you left it.' };
  };
})();
