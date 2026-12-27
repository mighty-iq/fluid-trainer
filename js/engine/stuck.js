/* When it doesn't go on (docs/dev/CONTRACTS-LOOP.md §10 and §14, PLAN §7). Two looks, one at a single kind and one at the whole level. Both change one thing, only after the card has said so, and both changes have an end.
   A KIND that goes worse for a while than was expected of this player:
     S.stuck { on: null | { kind, place, change: 'lower'|'cue', move, from, level: this player's level in the kind then, before: [right, of], after: [right, of], due: [how many right were expected, how far chance alone moves that] }, past: [the finished ones], quiet: { kind: round the last one ended }, tries: { kind: [[right 1|0, expected, sign or 0, which type of the kind] … 26] } }
       All counts are of the kind, and so is what the card says: “Puzzles like X”. place: X, the one of its places that had most of the misses.
       which type: its place among the types of the kind (0, the first one, isn't written) · sign: the question whose quick answer the miss was · 'help' if the puzzle was solved with help before a first try (that is no right answer) · 'law' or 'law help' if it hid a law: such a puzzle says more about the law than about the kind, so it isn't counted here
   THE WHOLE LEVEL, 400 puzzles later (T.whole). Every twenty counted puzzles leave one line behind:
     S.still { line: [[puzzles so far, where the player stands (TR.level.stands), misses, quick answers of the first, second, third question, hard ones, ones at the top] … the last thirty], now: the same six counts of the twenty that run, seq: the places of the last hundred,
               on: null | { why, move, from: round }, was: the reason before this one, said: the full hundred of puzzles at which it was looked at when the last word came } */
(function () {
  'use strict';
  const TR = globalThis.TR, P = () => TR.params, X = () => P().stuck, T = TR.stuck = {};
  /** The types of a kind that can be helped: met, dealt, and none the player wants fewer of. */
  const open = (S, kind) => S.open.map(TR.type).filter(t => t && !t.case && t.kind === +kind && t.status === 'live' && TR.measure.sees(S, t.id) && !TR.composer.fewer(S, t.id));
  const chance = e => e * (1 - e), ofKind = kind => TR.registry.filter(t => !t.case && t.kind === +kind);

  /** One first try of a practice puzzle. */
  T.tried = (S, step, r, expected, law) => {
    const s = S.stuck, kind = TR.type(step.type).kind, ok = r.first === true ? 1 : 0, help = r.first === null || r.first === undefined, sign = law ? (help ? 'law help' : 'law') : help ? 'help' : !ok && r.trap && r.trap.fell ? r.trap.move : null;
    const which = ofKind(kind).findIndex(t => t.id === step.type); s.tries[kind] = (s.tries[kind] || []).concat([[ok, +expected.toFixed(2)].concat(sign || (which > 0 ? 0 : []), which > 0 ? which : [])]).slice(-2 * X().of_last);
    const helped = s.tries[kind].slice(-P().loop.helped_in_a_row_before_a_word).filter(x => /help$/.test(x[2] || '')).length; if (helped) S.helped[kind] = helped; else delete S.helped[kind];
    if (s.on && s.on.kind === kind && !law) { const o = s.on, d = o.due || [0, 0]; o.after[0] += ok; o.after[1]++; o.due = [+(d[0] + expected).toFixed(2), +(d[1] + chance(expected)).toFixed(3)]; }
  };
  const last = tries => tries.filter(x => !/^law/.test(x[2] || '')).slice(-X().of_last), right = tries => TR.sum(last(tries).map(x => x[0]));
  /** How often luck alone gives so few right among the last thirteen, if what was expected of this player at each of them is true. What is expected knows this player's height and how often they slip, so it works for everybody alike. */
  T.luck = tries => { const l = last(tries); let d = [1]; for (const x of l) { const n = Array(d.length + 1).fill(0); d.forEach((v, i) => { n[i] += v * (1 - x[1]); n[i + 1] += v * x[1]; }); d = n; } return TR.sum(d.slice(0, right(tries) + 1)); };
  T.is = tries => last(tries).length === X().of_last && T.luck(tries) <= X().luck_at_most;
  /** Asked at the end of every round. Returns what the card should say, or null; it comes back until T.told:
      { end: false, kind, place, change, move, before, day } when something should change · { end: true, …, after, stays } after eight more puzzles of the kind, or after twelve rounds, with both counts and no verdict. stays: the kind keeps the lower height. */
  T.look = (S, day) => {
    const s = S.stuck, o = s.on;
    if (o) {
      if (!open(S, o.kind).length) { s.on = null; return null; } const enough = o.after[1] >= P().loop.stuck_recount_puzzles; if (!enough && S.round - o.from < X().change_for_rounds) return null;
      if (enough || o.after[1] >= X().word_from_puzzles) return Object.assign({ end: true, stays: stays(o) }, o); T.told(S, { end: true }); return null;      // too few of them came to count again: it ends without a word
    }
    const kind = Object.keys(s.tries).filter(k => T.is(s.tries[k]) && open(S, k).length && S.round - (s.quiet[k] === undefined ? -99 : s.quiet[k]) >= X().change_for_rounds).sort((a, b) => T.luck(s.tries[a]) - T.luck(s.tries[b]))[0]; if (kind === undefined) return null;
    const miss = last(s.tries[kind]).filter(x => !x[0]), by = m => miss.filter(x => x[2] === m).length, move = P().moves.order.slice().sort((a, b) => by(b) - by(a))[0], cue = by(move) * 2 >= miss.length && S.moves[move].step > 0;
    const place = open(S, kind).map(t => [miss.filter(x => ofKind(kind)[x[3] || 0] === t).length, t.place]).sort((a, b) => b[0] - a[0])[0][1];      // the place with the most of these misses gives the name
    return { end: false, kind: +kind, place, change: cue ? 'cue' : 'lower', move: cue ? move : null, before: [right(s.tries[kind]), X().of_last], day };
  };
  /** One step lower it still went worse than the level says for there: so this is where the kind stands now. */
  const stays = o => o.change === 'lower' && !!o.due && o.due[0] - o.after[0] > X().keeps_when_below * o.due[1];
  /** This player's level in a kind, as the named place shows it. */
  const level = (S, o) => { const t = ofKind(o.kind).find(t => t.place === o.place) || ofKind(o.kind)[0]; return +TR.level.ability(S.level, t.id).toFixed(2); };
  /** The kind stands one height below where it stood when the help began. What the level has learned by itself since then is a part of that. */
  const sink = (S, o) => { const by = (o.level === undefined ? level(S, o) : o.level) - P().level.logits_per_level - level(S, o); if (by < 0) TR.level.shift(S.level, o.kind, by); };
  /** The card has said it: only now something changes. n: what T.look gave. */
  T.told = (S, n) => {
    const s = S.stuck, o = s.on;
    if (n.end) {
      if (!o) return; if (stays(o)) sink(S, o);
      s.past = s.past.concat({ kind: o.kind, place: o.place, change: o.change, move: o.move, from: o.from, to: S.round, before: o.before, after: o.after }).slice(-12); s.quiet[o.kind] = S.round; s.tries[o.kind] = []; s.on = null; return;
    }
    s.on = { kind: n.kind, place: n.place, change: n.change, move: n.move, from: S.round, level: level(S, n), before: n.before, after: [0, 0], due: [0, 0] }; s.tries[n.kind] = []; if (n.change === 'cue') TR.moves.recall(S, n.move, n.day);
  };
  /** The help lasts twelve rounds at most, whatever was counted and whenever a card has room to say so. */
  const running = S => { const o = S.stuck.on; return o && S.round - o.from <= X().change_for_rounds ? o : null; };
  /** How many levels lower this kind comes now: 1 or 0. */
  T.lower = (S, kind) => { const o = running(S); return o && o.kind === kind && o.change === 'lower' ? 1 : 0; };
  /** The kind that has to come in this round: every second one while a change runs. Null if there is none. */
  T.turn = S => { const o = running(S); return o && open(S, o.kind).length && !S.plan.kinds.includes(o.kind) && !S.log.slice(1 - P().loop.stuck_kind_every_rounds).some(z => z.kinds.includes(o.kind)) ? o.kind : null; };

  /* ---------- the whole level ---------- */
  const W = T.whole = {}, Y = () => X().whole, none = () => [0, 0, 0, 0, 0, 0], order = () => P().moves.order, of = S => S.still || (S.still = { line: [], now: none(), seq: [], on: null, was: null, said: null });
  /** One counted puzzle, right after it has moved the level. knew: the chance that this player knows it, as the app saw it before the answer. top: nothing much harder lies above it. move: the question whose quick answer the miss was. Returns what was counted, for W.undo. */
  W.tried = (S, place, ok, knew, top, move) => {
    const s = of(S), x = [ok ? 0 : 1, ...order().map(m => !ok && m === move ? 1 : 0), knew <= Y().hard_up_to ? 1 : 0, top ? 1 : 0]; x.forEach((v, i) => { s.now[i] += v; }); s.seq = s.seq.concat(place).slice(-Y().look_back);
    if (S.puzzles % Y().every_puzzles === 0) { s.line = s.line.filter(l => l[0] < S.puzzles).concat([[S.puzzles, +TR.level.stands(S.level).toFixed(2), ...s.now]]).slice(-((Y().after_puzzles + Y().over_puzzles + Y().look_every) / Y().every_puzzles)); s.now = none(); } return x;
  };
  /** "My rule fits too": as if that puzzle had not been there. */
  W.undo = (S, x) => { if (!x) return; const s = of(S), here = s.now.some(Boolean) || !s.line.length, l = here ? s.now : s.line[s.line.length - 1]; x.forEach((v, i) => { const k = i + (here ? 0 : 2); l[k] = Math.max(0, l[k] - v); }); s.seq = s.seq.slice(0, -1); };
  /** The level over the hundred puzzles that end with this number. Null as long as they aren't all there, or if one of the start is among them: what the start still had to find out doesn't count. */
  const stood = (S, end) => { const n = Y().over_puzzles, x = of(S).line.filter(l => l[0] > end - n && l[0] <= end); return end - n >= P().start.puzzles && x.length === n / Y().every_puzzles ? TR.sum(x.map(l => l[1])) / x.length : null; };
  /** The reason, the first that fits and wasn't the last one: 'quick' many of the last hundred puzzles' misses were the quick answer of a question whose lesson is over (move) · 'easy' hardly any was hard, though the player didn't ask for easy ones · 'same' half of them came from a few places · 'none' nothing stands out. */
  const reason = S => {
    const s = of(S), l = s.line.slice(-Y().look_back / Y().every_puzzles), all = i => TR.sum(l.map(x => x[2 + i])), [n, k] = order().map((_, i) => [all(1 + i), i]).sort((a, b) => b[0] - a[0])[0], move = order()[k], c = {}, fits = []; for (const p of s.seq) c[p] = (c[p] || 0) + 1;
    if (n >= Y().quick_at_least && n >= Y().quick_share * all(0) && S.moves[move].step === 3) fits.push({ why: 'quick', move }); if (all(4) <= Y().hard_at_most && S.settings.pace !== 'easier') fits.push({ why: 'easy', move: null });
    if (TR.sum(Object.values(c).sort((a, b) => b - a).slice(0, Y().same_places)) >= s.seq.length / 2) fits.push({ why: 'same', move: null }); fits.push({ why: 'none', move: null }); return fits.find(x => x.why !== s.was) || fits[0];
  };
  /** Asked at the end of every round, but it looks only once every hundred puzzles, at two averages of a hundred that lie 400 apart: the level wanders by itself, and whoever looks often enough sees whatever they are looking for. At most one word in 200 puzzles:
      { up: true, by: whole heights } if the later one is a good height higher (`up`) · { up: false, why, move, day } if it is a quarter of a height lower or more (`still_below`), and there is something above to reach. In between it says nothing: two such averages of somebody who stays the same differ by half a height, and whoever gains a height in 400 puzzles must hardly ever read that they stand still. */
  W.look = (S, day) => {
    const s = of(S), end = S.puzzles - S.puzzles % Y().look_every, now = stood(S, end), then = stood(S, end - Y().after_puzzles); if (now === null || then === null || s.said !== null && end - s.said < Y().again_after_puzzles) return null;
    const by = (now - then) / P().level.logits_per_level; if (by >= Y().up) return { up: true, by: Math.floor(by) };
    if (by >= Y().still_below || S.stuck.on || 2 * TR.sum(s.line.slice(-Y().over_puzzles / Y().every_puzzles).map(x => x[7])) >= Y().over_puzzles) return null; return Object.assign({ up: false, day }, reason(S));
  };
  /** The card has said it: now one thing changes, for twelve rounds. */
  W.told = (S, n) => {
    const s = of(S); s.said = S.puzzles - S.puzzles % Y().look_every; s.on = null; if (n.up) return; s.on = { why: n.why, move: n.move, from: S.round }; s.was = n.why;
    if (n.why === 'quick') TR.moves.recall(S, n.move, n.day); else if (n.why !== 'easy') TR.composer.wake(S);
  };
  const changing = (S, ...why) => { const o = S.still && S.still.on; return !!o && why.includes(o.why) && S.round - o.from <= X().change_for_rounds; };
  /** Every round has a hard one now. */
  W.hard = S => changing(S, 'easy');
  /** The types that weren't seen for long come first now. */
  W.fresh = S => changing(S, 'same', 'none');
})();
