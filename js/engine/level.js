/* How hard the next puzzle should be: what this player can do, how sure that is, and the height that follows.
   A first try says little by itself. A miss can mean "too hard" or "slipped", and some players slip many times as often as others. So the level and the rate of slipping are read together, all the time, not only in the start:
     guess: five rates of slipping (params.level.slips), and for each of them how likely it is, the level that goes with it, and how unsure that level is. In the start each rate has five levels, from far below to far above a usual beginner; when the start is over they become one.
     K, W: a kind of puzzle and a world can lie above or below the general level. What their answers say is kept as [pull, weight] and read against what is usual: most kinds lie near the rest, three in ten don't (params.level.kinds).
   One try changes all of them by the same rule (Bayes): the guess that saw the answer coming gains, and level, kind and world each take their part of a surprise, the larger the less sure they were. Every try and every day away makes the levels a little less sure again; that is how somebody who gets better, or has a bad week, is followed.
   The state L lives in the save:
     { G: the general level, v: how unsure it is (variance), slip: how often a known puzzle goes wrong, guess: [[share, level, variance], …], K, W: { key: [pull, weight] },
       tries: how many counted tries the start still lasts, 0 after it · wait: after it, how many tries until wrong doors come as they do for everybody · mild: after it, how many tries the care still lasts · run: right answers that speak for the level, a miss takes some back · top: the hardest puzzle solved in the start · side: puzzles beside the round so far
       miss: misses in a row · last5 · day · n: how many tries there were · log: the last twenty of them, so that E.undo can take one out } */
(function () {
  'use strict';
  const TR = globalThis.TR, P = () => TR.params, V = () => P().level, sig = TR.sig, logit = TR.logit, sum = TR.sum;
  const E = TR.level = {};
  const near = (x, k) => +x.toFixed(k);

  /* ---------- what is known ---------- */
  /** The curve of a player whose level isn't sure is flatter. v: everything that isn't sure, as a variance. */
  const flat = v => 1 / Math.sqrt(1 + Math.PI / 8 * v);
  const square = x => x * x, puzzles = () => square(V().puzzles_differ);      // a puzzle is a little harder or easier for this player than the number on it
  /** One kind or world: how far it lies from the general level and how unsure that is. x: [pull, weight] of its answers. sorts: [[share, how far such a kind usually lies away], …]. Without answers: 0, and as unsure as kinds are different. */
  const read = (x, sorts) => {
    const [pull, weight] = x || [0, 0]; let all = 0, m = 0, q = 0;
    for (const [share, far] of sorts) { const v = 1 / (weight + 1 / square(far)), s = share * Math.sqrt(v) / far * Math.exp(pull * pull * v / 2); all += s; m += s * pull * v; q += s * (v + square(pull * v)); }
    return [m / all, q / all - square(m / all)];
  };
  const keys = type => { const t = TR.type(type); return { k: 'k' + t.kind, w: t.world || t.place }; };
  /** Kind and world of a type: { k, w, kind: [distance, variance], world: the same, own: both distances, v: both variances }. Without a type: the general level alone. */
  const apart = (L, type) => { if (!type) return { kind: [0, 0], world: [0, 0], own: 0, v: 0 }; const { k, w } = keys(type), kind = read(L.K[k], V().kinds), world = read(L.W[w], V().worlds); return { k, w, kind, world, own: kind[0] + world[0], v: kind[1] + world[1] }; };

  E.start = () => { const S = P().start, L = { G: 0, v: 0, slip: 0, guess: V().slips.flatMap(([share]) => S.guesses.map(([w, x]) => [near(share * w, 6), V().start + x, near(square(S.each), 4)])), K: {}, W: {}, tries: S.puzzles, wait: S.doors_wait, mild: V().care_ends_after, run: 0, top: V().zero, miss: 0, last5: [], day: null, n: 0, log: [] }; return settle(L); };
  /** The level with half of the weight below it, how unsure it is, and the rate of slipping, from the guesses. */
  const settle = L => {
    const g = L.guess, all = sum(g.map(x => x[0])), each = g.length / V().slips.length, mean = sum(g.map(x => x[0] * x[1])) / all; let a = -12, b = 12;
    for (let i = 0; i < 16; i++) { const c = (a + b) / 2; if (sum(g.map(x => x[0] * sig(1.7 * (c - x[1]) / Math.sqrt(x[2])))) < all / 2) a = c; else b = c; }
    L.G = near((a + b) / 2, 3); L.v = near(sum(g.map(x => x[0] * (x[2] + square(x[1] - mean)))) / all, 3); L.slip = near(sum(g.map((x, i) => x[0] * V().slips[Math.floor(i / each)][1])) / all, 3); return L;
  };

  /** What this player can do in this type, on the scale of the difficulties. */
  E.ability = (L, type) => { L = ready(L); return L.G + apart(L, type).own; };
  /** The chance that this player knows the answer, slips and luck aside, averaged over everything that isn't sure. */
  E.chance = (L, type, difficulty) => { L = ready(L); const a = apart(L, type); return sig(flat(L.v + a.v + puzzles()) * (L.G + a.own - difficulty)); };
  /** The chance of being right first time: what is known can still go wrong by a slip, what isn't can be right by luck. */
  E.expected = (L, type, difficulty) => { L = ready(L); const luck = P().start.luck; return luck + (1 - L.slip - luck) * E.chance(L, type, difficulty); };
  /** The level the puzzles are aimed from: the less sure the general one is, the further below it. Right answers take this care away, misses bring it back. After the start it fades within `care_ends_after` tries, whatever is missed: otherwise whoever slips often would get puzzles too easy for good. */
  E.careful = L => { L = ready(L); return L.G - V().care * L.v / (1 + L.run) * (L.tries ? 1 : (L.mild || 0) / V().care_ends_after); };
  /** Where this player stands, for looking back over hundreds of puzzles (js/engine/stuck.js): the difficulty at which two of three go right, slips and all. The level itself goes on moving while the app finds out how often somebody slips; this hardly does. */
  E.stands = L => { L = ready(L); const luck = P().start.luck; return L.G - logit((V().stands_at - luck) / (1 - L.slip - luck)) / flat(L.v + puzzles()); };
  /** The height whose puzzles this player knows with chance p. During the start no puzzle comes far above the hardest one solved so far. `free` lifts the care and this limit. */
  E.levelFor = (L, type, p, free) => {
    L = ready(L); let b = (free ? L.G : E.careful(L)) - logit(p); if (L.tries && !free) b = Math.min(b, L.top + P().start.above_hardest_solved * V().logits_per_level);
    return height(b + apart(L, type).own, ...E.span(type));
  };
  /** The lowest and the highest height a type is dealt at: 1 and 12, unless its place says otherwise. */
  E.span = type => { const p = TR.placeOf(type), most = V().levels; return [p && p.low || 1, Math.min(p && p.top || most, most)]; };
  const height = (b, low, top) => TR.clamp(Math.floor((b - V().zero) / V().logits_per_level) + 1, low, top);
  E.difficulty = item => V().zero + (item.level - 1 + TR.clamp(item.d === undefined ? 0.5 : item.d, 0, 0.99)) * V().logits_per_level;
  /** Gauge: the depth solved three times out of four in this type, 1 to 12, or to the top of its place. */
  E.gauge = (L, type) => height(E.ability(L, type) - logit(V().gauge_at), 1, E.span(type)[1]);

  /** Time away: who comes back may be better or worse than before. `day` counts whole days. */
  E.rest = (L, day) => { if (L.guess && L.day !== null && day > L.day) { for (const x of L.guess) x[2] = near(Math.min(Math.max(x[2], V().away_most), x[2] + square(V().a_day) * (day - L.day)), 4); settle(L); } L.day = day; };

  /* ---------- one first try ---------- */
  /** What a try weighs: help before it and the quick answer are parts of a miss, one that was left with "Not now" once too often is a small part of one, a puzzle skipped because it was too easy is a part of a right answer. The quick answer says how somebody goes about it, and little about how much they can do: on an easy puzzle it is just as wrong.
      Whoever always checks still hits it by luck, in about `quick_by_luck` of the misses. So that their level stays right, a right answer weighs as much less on a puzzle that has a quick answer. */
  const part = how => { const R = P().recovery; return [1, R.help_counts, R.skip_counts, R.quick_counts, 1 - (1 - R.quick_counts) * R.quick_by_luck, R.help_counts * R.not_now.counts][how || 0]; }, skipped = how => how === 2 || how === 5, aided = how => how === 1 || skipped(how);
  /** Every guess is asked how likely this answer was. x: what the try weighs for kind and world, xG: for the general level. most: no guess expects more than this (a puzzle that hides a law goes wrong for most people). */
  function learn(L, type, b, ok, x, xG, most) {
    const N = V(), S = P().start, luck = S.luck, a = apart(L, type), each = L.guess.length / N.slips.length, by = N.slips.map(() => 0), moved = (square(N.a_try) + square(S.a_try * L.tries / S.puzzles)) * xG / x; let all = 0, pull = 0, bend = 0;      // people change most while they get to know the app; a puzzle beside the round moves the general level in the same small share as it speaks for it
    L.guess.forEach((g, i) => {
      const f = flat(g[2] + a.v + puzzles()), top = Math.min(most, 1 - N.slips[Math.floor(i / each)][1]) - luck, z = sig(f * (g[1] + a.own - b)), p = luck + top * z, q = ok ? p : 1 - p, sign = ok ? 1 : -1;
      const d = sign * top * f * z * (1 - z) / q, dd = sign * top * f * f * z * (1 - z) * (1 - 2 * z) / q - d * d, s = g[0] * Math.pow(q, x);      // how the chance of this answer changes with the level: its slope and its bend
      all += s; pull += s * x * d; bend += s * (x * dd + square(x * d));
      g[0] *= Math.pow(q, xG); g[1] = near(g[1] + xG * g[2] * d, 3); g[2] = near(Math.max(0.02, g[2] * (1 + xG * g[2] * dd)) + moved, 4); by[Math.floor(i / each)] += g[0];
    });
    const sure = sum(by); L.guess.forEach((g, i) => { const j = Math.floor(i / each); g[0] = near(g[0] / by[j] * ((1 - N.slips_change) * by[j] / sure + N.slips_change * N.slips[j][0]), 6); });      // the rate of slipping can change, too, slowly
    if (type) { pull /= all; bend = bend / all - pull * pull; for (const [o, key, [m, v], moves] of [[L.K, a.k, a.kind, N.kind_moves], [L.W, a.w, a.world, N.world_moves]]) { const now = v * Math.max(0.05, 1 + v * bend), [p0, w0] = o[key] || [0, 0], w1 = Math.max(0.001, w0 + 1 / now - 1 / v), less = 1 / (1 + square(moves) * w1); o[key] = [near((p0 + (m + v * pull) / now - m / v) * less, 3), near(w1 * less, 3)]; } }
  }
  /** The start is over: each rate of slipping keeps one level, the middle of its five. */
  const close = L => { const n = L.guess.length / V().slips.length; L.guess = V().slips.map((_, j) => { const g = L.guess.slice(j * n, (j + 1) * n), s = sum(g.map(x => x[0])), m = sum(g.map(x => x[0] * x[1])) / s; return [near(s, 6), near(m, 3), near(sum(g.map(x => x[0] * (x[2] + square(x[1] - m)))) / s, 4)]; }); L.tries = 0; delete L.top; };

  /** A try: [type, difficulty, right 1|0, hides a law 1|0, how: 1 solved with help before a first try · 2 skipped as too easy · 3 wrong with the quick answer · 4 right although there was one · 5 left with "Not now" once too often, beside 1|0, the expectation handed in | null]. */
  const LOG = 20, hides = item => !!(item.law && !item.law.open), a_try = (type, item, ok, how, beside, given) => [type, near(E.difficulty(item), 3), ok ? 1 : 0, hides(item) ? 1 : 0, how, beside ? 1 : 0, given === undefined ? null : given], hidden = () => P().lines.right_first_time_expected.before_the_name;
  const expect = (L, [type, b, , door, how, , given]) => given !== null ? given : aided(how) && door ? Math.min(E.expected(L, type, b), hidden()) : E.expected(L, type, b);
  /** One try, for everything but kindness. own: the distance of its kind and world, for the hardest one solved. */
  const take = (L, [type, b, ok, door, how, beside, given], own) => {
    const S = P().start, x = part(how) * (door ? V().law_counts : 1);
    learn(L, type, b, ok, x, beside ? x * S.beside_counts : x, door ? Math.max(given || 0, hidden()) : 1);      // a puzzle that hides a law says more about the law than about the level; one beside the round says much about its own kind and little about the general level
    if (skipped(how) || beside && (L.side = (L.side || 0) + 1) % S.beside_for_a_try) return; L.run = ok ? Math.min(V().care_gone_after, L.run + 1) : door && !aided(how) ? L.run : near(Math.max(0, L.run - V().miss_takes_back * (how === 3 ? part(3) : 1)), 1);
    if (L.tries) { if (ok) L.top = Math.max(L.top, near(b - own, 2)); if (!--L.tries) close(L); } else { if (L.wait) L.wait--; if (L.mild) L.mild--; }
  };
  function move(L, t) {
    const [type, , ok, , how] = t; take(L, t, apart(L, type).own); settle(L); L.n++; L.log = L.log.concat([t]).slice(-LOG); if (skipped(how)) return;
    L.miss = ok ? 0 : L.miss + 1; L.last5 = L.last5.concat(ok).slice(-P().recovery.hard_run[1]);
  }
  /** One first try. Returns { expected, before }: the state before it, for E.undo. beside: played outside the round (Play here, a Rematch from the shelf). quick: the wrong answer was the quick one, `quick_counts` of a miss. For kindness it is a whole one. */
  E.answer = (L, type, item, ok, expected, beside, quick) => { settled(L); const before = TR.clone(L), t = a_try(type, item, ok, ok ? item.trap ? 4 : 0 : quick ? 3 : 0, beside, expected), exp = expect(L, t); move(L, t); return { expected: exp, before }; };
  /** Solved with help before a first try: `help_counts` of a miss. For kindness it is a whole one: it joins the last five and the misses in a row. */
  E.helped = (L, type, item, beside) => move(settled(L), a_try(type, item, false, 1, beside));
  /** Skipped before a first try. why: 'easy': no miss, for the level `skip_counts` of a right answer · 'hard': like help · 'often': "Not now" once too often (js/engine/record.js): a small part of that · 'later', or nothing: says nothing about the player. */
  E.skipped = (L, type, item, beside, why) => { if (why === 'hard') E.helped(L, type, item, beside); else if (why === 'easy' || why === 'often') move(settled(L), a_try(type, item, why === 'easy', why === 'easy' ? 2 : 5, beside)); };
  /** Takes one try out again ("My rule fits too"): back to the state before it, and everything played since once more. After more than twenty others it stays counted. */
  E.undo = (L, before) => {
    settled(L); const since = (L.n || 0) - (before.n || 0) - 1, later = since > 0 ? L.log.slice(-since) : [], day = L.day; if (since > LOG) return L;
    for (const k in L) delete L[k]; Object.assign(L, TR.clone(before)); settled(L); if (since > 0) { E.rest(L, day); for (const t of later) move(L, t); } return L;
  };
  /** A kind stands `by` logits further up or down from now on, whatever its answers said (js/engine/stuck.js: a kind that was helped and still went badly). Half of what they weighed is forgotten: it was read from another time. kind: its number. */
  E.shift = (L, kind, by) => {
    settled(L); const key = 'k' + kind, [, weight] = L.K[key] || [0, 0], w = near(Math.max(1, weight / 2), 3), want = read(L.K[key], V().kinds)[0] + by; let a = -60, b = 60;
    for (let i = 0; i < 24; i++) { const c = (a + b) / 2; if (read([c, w], V().kinds)[0] < want) a = c; else b = c; } L.K[key] = [near((a + b) / 2, 3), w]; return L;
  };

  /* ---------- what is aimed at ---------- */
  E.hard = L => { const [n, of] = P().recovery.hard_run; return L.last5.length === of && L.last5.filter(x => !x).length >= n; };
  /** True as long as no wrong doors come: in the start until the careful level has climbed `doors_above_start` over the start value. After it none for half of `doors_wait` tries, then in every second place. "Harder" ends it at once. */
  E.protectedNow = (L, pace) => {
    L = ready(L); const S = P().start; if (pace === 'harder' || !(L.tries || L.wait) || E.careful(L) >= V().start + S.doors_above_start) return false;
    return !!L.tries || L.wait > S.doors_wait / 2 || L.wait % 2 === 1;
  };
  /** The chance of success aimed at, after the rules that soften it. T: the targets in use, pace: normal, harder or easier. */
  E.target = (L, p, T, pace) => {
    const R = P().recovery; if (L.miss >= R.after_misses_in_a_row) return Math.max(p, pace === 'harder' ? T.first : R.next_target);
    return E.hard(L) ? Math.max(p, T.last) : p;
  };

  /** The first tries of a list read by themselves, for the choice of the band (js/engine/measure.js). tries: [[difficulty less the distance of its kind and world, right 1|0, hides a law, how, beside], …]. Returns { G, low: the careful level, slip }. */
  E.read = tries => { const L = E.start(); for (const [b, ok, law, how, beside] of tries) take(L, [null, b, ok, law, how || 0, beside, null], 0); settle(L); return { G: L.G, low: E.careful(L), slip: L.slip }; };

  /* ---------- older saves ---------- */
  /* Before 26 December 2026: { G, uG, K, uK, W, uW: numbers, tries: the list of the start | null after it, low, slip, care: [_, tries left], off, … }. Before 24 December there was no list at all: { G, steps, climbing, settle, … }. */
  /** What only looks at a level gets a copy in today's form; what changes it turns it over first. */
  const ready = L => L.guess ? L : turn(TR.clone(L)), settled = L => L.guess ? L : turn(L);
  const turn = L => {
    const S = P().start, old = TR.clone(L), list = Array.isArray(old.tries) ? old.tries : null, N = E.start(); for (const k in L) delete L[k];
    if (list) for (const [b, ok, law, how, beside] of list) { if (how !== 2) take(N, [null, b, ok, law, how || 0, beside, null], 0); }
    else { close(N); N.wait = old.care ? old.care[1] : 0; N.guess = V().slips.map(([share, slip]) => [share, near(old.G + 6 * (slip - (old.slip === undefined ? S.slip : old.slip)), 3), 0.3]); }      // the old level had been worked out for one rate of slipping: who slips more often stands higher
    for (const [o, from] of [[N.K, old.K], [N.W, old.W]]) for (const k in from || {}) if (typeof from[k] === 'number' && from[k]) o[k] = [near(4 * from[k], 3), 4];
    return Object.assign(L, settle(N), { miss: old.miss || 0, last5: old.last5 || [], day: old.day === undefined ? null : old.day, n: old.n || 0, log: old.log || [] });
  };
  /** Turns an older save over, once. One from before there was a list of tries is worked out afresh from what the places remember, at most the last 60 tries. */
  E.renew = S => {
    const L = S.level; if (!L || L.guess) return; if (L.tries !== undefined) { turn(L); return; }
    const allHide = id => TR.places[id].ideas.every(i => i.law && !i.law.open), typeOf = id => (TR.registry.find(t => t.place === id) || {}).id;      // whether a puzzle hid a law isn't remembered, only that all of a place do
    const tries = inTime(Object.keys(S.places).filter(id => TR.places[id] && typeOf(id)).flatMap(id => (S.places[id].hist || []).map(([level, ok, day]) => [[typeOf(id), near(E.difficulty({ level }), 3), ok ? 1 : 0, allHide(id) ? 1 : 0, 0, 0, null], day || 0])), L.last5 || []).slice(-60);
    const last5 = L.last5 || [], miss = L.miss || 0, day = L.day === undefined ? null : L.day; for (const k in L) delete L[k]; Object.assign(L, E.start()); for (const t of tries) move(L, t); Object.assign(L, { last5, miss, day, n: 0, log: [] });
  };
  /** The places remember the day of a try, not its turn. Within a day the misses are spread evenly; the end is put in the order of the last five. */
  const inTime = (list, last5) => {
    const days = [...new Set(list.map(x => x[1]))].sort((a, b) => a - b), out = days.flatMap(d => { const x = list.filter(y => y[1] === d).map(y => y[0]); return [0, 1].flatMap(ok => { const z = x.filter(t => t[2] === ok); return z.map((t, i) => [(i + 0.5) / z.length, t]); }).sort((a, b) => a[0] - b[0]).map(y => y[1]); }), end = [];
    for (const ok of last5.slice().reverse()) { const i = out.map(t => t[2]).lastIndexOf(ok ? 1 : 0); if (i >= 0) end.unshift(out.splice(i, 1)[0]); }
    return out.concat(end);
  };
})();
