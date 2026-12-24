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

  /** The first try. Only here do level and depth move. Returns { expected, before, marks } */
  R.first = function (S, step, item, ok, day) {
    if (step.role !== 'practice') return { expected: null, before: null, marks: [] };
    L.renew(S); const p = C.place(S, item.place), before = { level: TR.clone(S.level), place: TR.clone(p), opened: p.held };
    const a = L.answer(S.level, step.type, item, ok, step.expected), D = P().depth, marks = [];
    p.n++; S.puzzles++; S.sinceNew++; p.hist = p.hist.concat([[item.level, ok ? 1 : 0, day]]).slice(-40);
    const g = L.gauge(S.level, step.type), last = p.hist.slice(-D.down_after_misses[1]).filter(h => !h[1]).length;
    if (ok && g > p.gauge) p.gauge = g; else if (!ok && last >= D.down_after_misses[0] && p.gauge > 1 && g < p.gauge) p.gauge--;
    for (let lv = p.held + 1; lv <= item.level; lv++) {
      const w = p.hist.filter(h => h[0] >= lv).slice(-D.held[1]);
      if (w.length === D.held[1] && TR.sum(w.map(h => h[1])) >= D.held[0] && new Set(w.map(h => h[2])).size >= D.days) { p.held = lv; marks.push(lv); }
    }
    return { expected: a.expected, before, marks, rose: p.gauge > before.place.gauge };
  };
  /** "My rule fits too": as if the puzzle had not been there. */
  R.undo = function (S, item, before) { if (before) { S.level = before.level; S.places[item.place] = before.place; } };

  /** The puzzle is left. Returns { lit } */
  R.left = function (S, step, item, r, day) {
    if (!['practice', 'wall', 'sent', 'stay'].includes(step.role)) return { lit: false };      // cases, lessons, sealed puzzles, visitors and Climb leave no trace on the map or the shelf
    if (r.helped && r.first === null && step.role === 'practice') { L.renew(S); L.helped(S.level, step.type, item); }      // help used: half a miss for the level, nothing for the hill
    const p = C.place(S, item.place), out = { lit: false }, idea = item.idea[0] === '_' ? item.sister : item.idea;
    if (r.solved && !r.helped && !p.lit) { p.lit = day; out.lit = true; }
    if (idea && !r.fits) {
      const m = p.met[idea] = p.met[idea] || { n: 0, won: 0, at: 0 }; m.n++; m.at = S.puzzles; if (r.first) m.won++;
      if ((!r.solved || r.helped) && !S.rematch.some(x => x.type === step.type && x.idea === idea)) S.rematch = S.rematch.concat({ type: step.type, idea, level: Math.max(1, item.level), round: S.round, day, recipe: item.recipe }).slice(-12);
    }
    if (r.skipped && r.first === null) { const k = TR.type(step.type).kind; S.skips[k] = (S.skips[k] || 0) + 1; out.askFewer = S.skips[k] === P().recovery.skips_of_a_kind_before_asking; }
    return out;
  };

  /** Personal speed: how long this player takes against the catalogue's middle, moved gently. */
  R.pace = function (S, step, ms) {
    const t = TR.type(step.type), x = TR.clamp(ms / 1000 / t.secs[1], 0.3, 3); S.speed = TR.clamp((S.speed || 1) * 0.85 + x * 0.15, 0.5, 2.2);
  };

  /** The one sentence on the card: the first that is true. */
  R.sentence = function (S, round) {
    const n = round;
    if (n.joined.length) return { kind: 'dotted', law: n.joined[0], text: 'Something links these two. A third place will turn up soon.' };
    if (n.named) return { kind: 'named', law: n.named, text: '“' + S.lines[n.named].named.name + '” is on your map now. It may run through other places.' };
    if (n.lit.length) return { kind: 'lit', place: n.lit[0], text: n.lit.length > 1 ? 'New lights on your map.' : 'New on your map: ' + TR.places[n.lit[0]].name + (/[?]$/.test(TR.places[n.lit[0]].name) ? '' : '.') };
    if (n.marks.length) return { kind: 'mark', place: n.marks[0].place, text: TR.places[n.marks[0].place].name + ': a new highest mark.' };
    if (n.rose.length) return { kind: 'gauge', place: n.rose[0], text: 'You got higher in ' + TR.places[n.rose[0]].name + (/[?]$/.test(TR.places[n.rose[0]].name) ? '' : '.') };
    if (n.rematch) return { kind: 'rematch', text: 'One that beat you before didn’t this time.' };
    if (n.second) return { kind: 'second', text: n.second > 1 ? 'You won ' + ['', '', 'two', 'three', 'four'][Math.min(4, n.second)] + ' back on the second try.' : 'You won one back on the second try.' };
    return { kind: 'plain', text: 'The map keeps what you had. Every hill waits where you left it.' };
  };
})();
