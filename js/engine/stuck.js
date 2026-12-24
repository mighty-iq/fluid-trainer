/* A kind that goes worse than expected for a while (docs/dev/CONTRACTS-LOOP.md §10, PLAN §7). One thing changes, then the same number of puzzles is counted again.
     S.stuck { on: null | { kind, place, change: 'lower'|'cue', move, from, before: [right, of], after: [right, of] }, past: [the finished ones], quiet: { kind: round the last one ended }, tries: { kind: [[right 1|0, expected, sign?] … 26] } }
       sign: the question whose quick answer the miss was · 'help' if the puzzle was solved with help before a first try (that is no right answer) · 'law' or 'law help' if it hid a law: such a puzzle says more about the law than about the kind, so it isn't counted here */
(function () {
  'use strict';
  const TR = globalThis.TR, P = () => TR.params, X = () => P().stuck, T = TR.stuck = {};
  const open = (S, kind) => S.open.map(TR.type).filter(t => t && !t.case && t.kind === +kind && t.status === 'live' && TR.measure.sees(S, t.id));

  /** One first try of a practice puzzle. */
  T.tried = (S, step, r, expected, law) => {
    const s = S.stuck, kind = TR.type(step.type).kind, ok = r.first === true ? 1 : 0, help = r.first === null || r.first === undefined, sign = law ? (help ? 'law help' : 'law') : help ? 'help' : !ok && r.trap && r.trap.fell ? r.trap.move : null;
    s.tries[kind] = (s.tries[kind] || []).concat([[ok, +expected.toFixed(2)].concat(sign || [])]).slice(-2 * X().of_last);
    const helped = s.tries[kind].slice(-P().loop.helped_in_a_row_before_a_word).filter(x => /help$/.test(x[2] || '')).length; if (helped) S.helped[kind] = helped; else delete S.helped[kind];
    if (s.on && s.on.kind === kind && !law) { s.on.after[0] += ok; s.on.after[1]++; }
  };
  const last = tries => tries.filter(x => !/^law/.test(x[2] || '')).slice(-X().of_last), right = tries => TR.sum(last(tries).map(x => x[0]));
  /** At most 4 of the last 13 first tries right although about 10 were expected? */
  T.is = tries => last(tries).length === X().of_last && right(tries) <= X().right_at_most && TR.sum(last(tries).map(x => x[1])) >= X().expected * X().of_last;
  /** Asked at the end of every round. Returns what the card should say, or null; it changes nothing, and it comes back until T.told:
      { end: false, kind, place, change, move, before, day } when something should change · { end: true, …, after } after eight more puzzles of the kind, with both counts and no verdict. */
  T.look = (S, day) => {
    const s = S.stuck; if (s.on && !open(S, s.on.kind).length) s.on = null;
    if (s.on) return s.on.after[1] >= P().loop.stuck_recount_puzzles ? Object.assign({ end: true }, s.on) : null;
    const kind = Object.keys(s.tries).filter(k => T.is(s.tries[k]) && open(S, k).length && S.round - (s.quiet[k] === undefined ? -99 : s.quiet[k]) >= X().change_for_rounds).sort((a, b) => right(s.tries[a]) - right(s.tries[b]))[0]; if (kind === undefined) return null;
    const miss = last(s.tries[kind]).filter(x => !x[0]), by = m => miss.filter(x => x[2] === m).length, move = P().moves.order.slice().sort((a, b) => by(b) - by(a))[0], cue = by(move) * 2 >= miss.length && S.moves[move].step > 0;
    const place = open(S, kind).map(t => [(S.places[t.place] ? S.places[t.place].hist : []).slice(-X().of_last).filter(h => !h[1]).length, t.place]).sort((a, b) => b[0] - a[0])[0][1];      // the place with the most misses gives the name
    return { end: false, kind: +kind, place, change: cue ? 'cue' : 'lower', move: cue ? move : null, before: [right(s.tries[kind]), X().of_last], day };
  };
  /** The card has said it: only now something changes. n: what T.look gave. */
  T.told = (S, n) => {
    const s = S.stuck, o = s.on; if (n.end) { if (!o) return; s.past = s.past.concat({ kind: o.kind, place: o.place, change: o.change, move: o.move, from: o.from, to: S.round, before: o.before, after: o.after }).slice(-12); s.quiet[o.kind] = S.round; s.tries[o.kind] = []; s.on = null; return; }
    s.on = { kind: n.kind, place: n.place, change: n.change, move: n.move, from: S.round, before: n.before, after: [0, 0] }; s.tries[n.kind] = []; if (n.change === 'cue') TR.moves.recall(S, n.move, n.day);
  };
  /** How many levels lower this kind comes now: 1 or 0. */
  T.lower = (S, kind) => S.stuck.on && S.stuck.on.kind === kind && S.stuck.on.change === 'lower' ? 1 : 0;
  /** The kind that has to come in this round: every second one while a change runs. Null if there is none. */
  T.turn = S => { const o = S.stuck.on; return o && !S.plan.kinds.includes(o.kind) && !S.log.slice(1 - P().loop.stuck_kind_every_rounds).some(z => z.kinds.includes(o.kind)) ? o.kind : null; };
})();
