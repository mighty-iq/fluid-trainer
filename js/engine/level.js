/* How hard the next puzzle should be. One general level, one offset per kind, one per world.
   The start: the first tries are kept in `tries` and always read together (E.read). That gives the level, the careful level below it from which the puzzles are aimed, and how often this player misses a puzzle all the same.
   After params.start.puzzles tries the list is closed. From there the level goes on from where it stands, every first try moves all three numbers a little, and the care goes away over the next tries.
   The state L lives in the save: { G, uG, K, uK, W, uW, tries, low, slip, care, miss, last5, off, day, n, log }
     tries: [[difficulty, right 1|0, 1 if it hides a law, how: 1 help was used · 2 skipped · 3 wrong with the quick answer · 4 right on a puzzle that has a quick answer, 1 if played beside the round], …], the difficulty less the offsets of that moment, zeros at the end left out · null when the start is over
     low: the careful level, as long as the start lasts · care: [how far below the level the puzzles are aimed from, tries left] after it
     n: how many tries there were · log: the last twenty of them, [type, difficulty, right, hides a law, how, beside, expectation handed in | null], so that E.undo can take one out */
(function () {
  'use strict';
  const TR = globalThis.TR, P = () => TR.params, sig = TR.sig, logit = TR.logit;
  const E = TR.level = {};

  E.start = () => { const r = E.read([]); return { G: P().level.start, uG: 1, K: {}, uK: {}, W: {}, uW: {}, tries: [], low: +r.low.toFixed(3), slip: +r.slip.toFixed(3), miss: 0, last5: [], off: [], day: null, n: 0, log: [] }; };
  const keys = type => { const t = TR.type(type); return { k: 'k' + t.kind, w: t.world || t.place }; };
  const at = (o, k, d) => o[k] === undefined ? d : o[k];
  const own = (L, type) => { const { k, w } = keys(type); return at(L.K, k, 0) + at(L.W, w, 0); };

  /** What this player can do in this type, on the scale of the difficulties. */
  E.ability = (L, type) => L.G + own(L, type);
  /** The chance that this player knows the answer, slips and luck aside. */
  E.chance = (L, type, difficulty) => sig(E.ability(L, type) - difficulty);
  /** The chance of being right first time: what is known can still go wrong by a slip, what isn't can be right by luck. */
  E.expected = (L, type, difficulty) => { const S = P().start, slip = L.slip === undefined ? S.slip : L.slip; return S.luck + (1 - slip - S.luck) * E.chance(L, type, difficulty); };
  /** The level the puzzles are aimed from: below the general one as long as that isn't sure. */
  E.careful = L => L.tries ? L.low === undefined ? E.read(L.tries).low : L.low : L.care ? L.G - L.care[0] * L.care[1] / P().start.careful_after : L.G;
  /** The level whose puzzles this player knows with chance p. During the start nobody is taken to be better than what makes the hardest puzzle solved so far a sure one, and no puzzle is more than two levels above it. `free` lifts the care and both limits. */
  E.levelFor = (L, type, p, free) => {
    const V = P().level; let b = (free ? L.G : E.careful(L)) - logit(p);
    if (L.tries && !free) { const S = P().start, solved = Math.max(V.zero, ...L.tries.filter(t => t[1] && !t[4]).map(t => t[0])); b = Math.min(b, solved + logit(S.hardest_solved_counts_as) - logit(p), solved + S.above_hardest_solved * V.logits_per_level); }
    return height(b + own(L, type), ...E.span(type));
  };
  /** The lowest and the highest height a type is dealt at: 1 and 12, unless its place says otherwise. */
  E.span = type => { const p = TR.placeOf(type), most = P().level.levels; return [p && p.low || 1, Math.min(p && p.top || most, most)]; };
  const height = (b, low, top) => { const V = P().level; return TR.clamp(Math.floor((b - V.zero) / V.logits_per_level) + 1, low, top); };
  E.difficulty = item => { const V = P().level; return V.zero + (item.level - 1 + TR.clamp(item.d === undefined ? 0.5 : item.d, 0, 0.99)) * V.logits_per_level; };
  /** Gauge: the depth solved three times out of four in this type, 1 to 12, or to the top of its place. */
  E.gauge = (L, type) => height(E.ability(L, type) - logit(P().level.gauge_at), 1, E.span(type)[1]);

  /** Time away makes the estimate less sure again: the steps after the start get larger. `day` counts whole days. */
  E.rest = (L, day) => {
    const V = P().level;
    if (L.day !== null && day > L.day) {
      const gap = day - L.day;
      L.uG = Math.min(1, L.uG + gap * V.overall.rise_per_day);
      for (const u of [L.uK, L.uW]) for (const k in u) u[k] = Math.min(1, u[k] + gap * V.offset.rise_per_day);
    }
    L.day = day;
  };

  /* ---------- the start: a list of first tries, read together ---------- */
  const GRID = Array.from({ length: 81 }, (_, i) => -6.5 + 0.15 * i);
  /** What a try weighs: help before it, a skip and the quick answer are parts of a miss. The quick answer says how somebody goes about it, and little about how much they can do: on an easy puzzle it is just as wrong.
      Whoever always checks still hits it by luck, in about `quick_by_luck` of the misses. So that their level stays right, a right answer weighs as much less on a puzzle that has a quick answer. */
  const part = how => { const R = P().recovery; return [1, R.help_counts, R.skip_counts, R.quick_counts, 1 - (1 - R.quick_counts) * R.quick_by_luck][how || 0]; }, aided = how => how === 1 || how === 2;
  const weight = t => part(t[3]) * (t[4] ? P().start.beside_counts : 1);
  /** How far right answers have taken the care away: each one counts one, a miss takes `miss_takes_back` of them back. A miss on a puzzle that hides a law says nothing here, and neither does a puzzle played beside the round. */
  E.score = tries => { const S = P().start, most = (S.careful_at_most - S.careful) / S.bolder_per_right; let n = 0; for (const [, ok, law, how, beside] of tries) if (!beside) n = ok ? Math.min(most, n + 1) : law && !aided(how) ? n : Math.max(0, n - S.miss_takes_back * (how === 3 ? part(3) : 1)); return n; };
  /** Reads the list: { G, low, slip }. All levels are weighed by how well they explain it.
      Before the first try that is level.start, give or take `spread`. A known puzzle can go wrong by a slip and an unknown one be right by luck, so one odd answer says little; and some players slip often, whatever their level (`slippery`), which shows in misses far below what they solve. A puzzle that hides a law goes wrong for most people, so a miss there says next to nothing. Older tries count less and less.
      G: the middle of them, half lie below it. low: the careful level, with only a share of `careful` below it; right answers move it up to the level itself and a little above it (E.score), and who reads as weak is spared a little more. slip: how often this player gets a known puzzle wrong. */
  E.read = tries => {
    const S = P().start, hidden = P().lines.right_first_time_expected.before_the_name, w = tries.map(weight), post = GRID.map(() => 0); let later = 0, all = 0, slip = 0;
    for (let i = tries.length - 1; i >= 0; i--) { const x = w[i]; w[i] = x * Math.pow(S.fades, later); later += x; }
    for (const [share, s] of [[1 - S.slippery.share, S.slip], [S.slippery.share, S.slippery.slip]]) GRID.forEach((g, j) => {
      let l = Math.log(share) - 0.5 * ((g - P().level.start) / S.spread) ** 2; tries.forEach(([b, ok, law], i) => { const p = S.luck + ((law ? hidden : 1 - s) - S.luck) * sig(g - b); l += w[i] * Math.log(ok ? p : 1 - p); });
      const v = Math.exp(l); post[j] += v; all += v; slip += v * s;
    });
    const below = share => { let sum = 0, j = 0; while (j < GRID.length - 1 && sum + post[j] < share * all) sum += post[j++]; return GRID[j] + 0.15 * ((share * all - sum) / post[j] - 0.5); };      // the level with this share of the weight below it
    const low = below(S.careful + S.bolder_per_right * E.score(tries)), W = S.weak; return { G: below(0.5), low: low - W.spared * TR.clamp((W.below - low) / W.over, 0, 1), slip: slip / all };
  };
  const reread = L => { const r = E.read(L.tries); L.G = r.G; L.low = +r.low.toFixed(3); L.slip = +r.slip.toFixed(3); };
  /** The start is over after so many counted tries. Skipped puzzles and those played beside the round don't use it up. */
  const over = tries => tries.filter(t => !t[4] && t[3] !== 2).length >= P().start.puzzles;
  const close = L => { L.care = [+Math.max(0, L.G - L.low).toFixed(3), P().start.careful_after]; L.tries = null; delete L.low; };
  const KEPT = 60;

  /* ---------- one first try ---------- */
  /** A try: [type, difficulty, right 1|0, hides a law 1|0, how: 1 solved with help before a first try · 2 skipped without a try · 3 wrong with the quick answer · 4 right although there was one, beside 1|0, the expectation handed in | null]. */
  const LOG = 20, hides = item => !!(item.law && !item.law.open), a_try = (type, item, ok, how, beside, given) => [type, +E.difficulty(item).toFixed(3), ok ? 1 : 0, hides(item) ? 1 : 0, how, beside ? 1 : 0, given === undefined ? null : given];
  const expect = (L, [type, b, , door, how, , given]) => given !== null ? given : aided(how) && door ? Math.min(E.expected(L, type, b), P().lines.right_first_time_expected.before_the_name) : E.expected(L, type, b);
  /** Moves the general level, the offset of the kind and that of the world. */
  function move(L, t) {
    const [type, b, ok, door, how, beside] = t, V = P().level, U = V.catch_up, { k, w } = keys(type), exp = expect(L, t), x = part(how), off = (ok - exp) * x, open = !!L.tries; let boost = 1;
    if (!door) L.off = L.off.concat([[+off.toFixed(2), +(exp * (1 - exp) * x).toFixed(3)]]).slice(-U.of_last);
    if (open) { const e = [+(b - own(L, type)).toFixed(2), ok, door, how, beside]; while (e.length > 2 && !e[e.length - 1]) e.pop(); L.tries.push(e); while (L.tries.length > KEPT) { const i = L.tries.findIndex(t => t[4] || t[3] === 2); L.tries.splice(Math.max(0, i), 1); } reread(L); }
    else {      // catching up: when the last answers keep saying the same (better, or worse, than expected), the steps grow until they agree again
      const z = TR.sum(L.off.map(o => o[0])) / Math.sqrt(Math.max(0.3, TR.sum(L.off.map(o => o[1])))); if (L.off.length >= 5 && z * off > 0 && Math.abs(z) > U.from) boost = Math.min(U.most, 1 + (Math.abs(z) - U.from) * 2.5);
    }
    const step = (u, share) => V.k0 * (V.sure + V.unsure * u) * share * off * (door ? V.law_counts : boost), more = open && beside ? V.shares.overall * (1 - P().start.beside_counts) / 2 : 0;      // a puzzle that hides a law says more about the law than about the level; one beside the round says about its kind and world what it doesn't say about the general level
    if (!open) L.G += step(L.uG, V.shares.overall); L.uG = Math.max(0, L.uG - V.overall.fall_per_answer);
    L.K[k] = (at(L.K, k, 0) + step(at(L.uK, k, 1), V.shares.kind + more)) * 0.995;
    L.W[w] = (at(L.W, w, 0) + step(at(L.uW, w, 1), V.shares.world + more)) * 0.995;
    L.uK[k] = Math.max(0, at(L.uK, k, 1) - V.offset.fall_per_answer);
    L.uW[w] = Math.max(0, at(L.uW, w, 1) - V.offset.fall_per_answer);
    if (open) { if (over(L.tries)) close(L); } else if (L.care && !beside && how !== 2 && !--L.care[1]) delete L.care;
    L.n = (L.n || 0) + 1; L.log = (L.log || []).concat([t]).slice(-LOG); L.miss = ok ? 0 : L.miss + 1;
    if (how !== 2) L.last5 = L.last5.concat(ok).slice(-P().recovery.hard_run[1]);
  }
  /** One first try. Returns { expected, before }: the state before it, for E.undo. beside: played outside the round (Play here, a Rematch from the shelf). quick: the wrong answer was the quick one, `quick_counts` of a miss. For kindness it is a whole one. */
  E.answer = (L, type, item, ok, expected, beside, quick) => { const before = TR.clone(L), t = a_try(type, item, ok, ok ? item.trap ? 4 : 0 : quick ? 3 : 0, beside, expected), exp = expect(L, t); move(L, t); return { expected: exp, before }; };
  /** Solved with help before a first try: `help_counts` of a miss. For kindness it is a whole one: it joins the last five and the misses in a row. */
  E.helped = (L, type, item, beside) => move(L, a_try(type, item, false, 1, beside));
  /** Skipped before a first try: `skip_counts` of a miss. It joins the misses in a row, but not the last five. */
  E.skipped = (L, type, item, beside) => move(L, a_try(type, item, false, 2, beside));
  /** Takes one try out again ("My rule fits too"): back to the state before it, and everything played since once more. After more than twenty others it stays counted. */
  E.undo = (L, before) => {
    const since = (L.n || 0) - (before.n || 0) - 1, later = since > 0 ? L.log.slice(-since) : [], day = L.day; if (since > LOG) return L;
    for (const k in L) delete L[k]; Object.assign(L, TR.clone(before)); if (since > 0) { E.rest(L, day); for (const t of later) move(L, t); } return L;
  };

  /* ---------- what is aimed at ---------- */
  E.hard = L => { const [n, of] = P().recovery.hard_run; return L.last5.length === of && L.last5.filter(x => !x).length >= n; };
  /** True as long as no wrong doors come: in the start until the careful level has climbed `doors_above_start` over the start value. After it none for half of the time in which the care goes away, then in every second place. "Harder" ends it at once. */
  E.protectedNow = (L, pace) => {
    const S = P().start; if (pace === 'harder' || !(L.tries || L.care) || E.careful(L) >= P().level.start + S.doors_above_start) return false;
    return !!L.tries || L.care[1] > S.careful_after / 2 || L.care[1] % 2 === 1;
  };
  /** The chance of success aimed at, after the rules that soften it. T: the targets in use, pace: normal, harder or easier. */
  E.target = (L, p, T, pace) => {
    const R = P().recovery; if (L.miss >= R.after_misses_in_a_row) return Math.max(p, pace === 'harder' ? T.first : R.next_target);
    return E.hard(L) ? Math.max(p, T.last) : p;
  };

  /* ---------- older saves ---------- */
  /** A save from before the start was read this way has no `tries`: the level is worked out afresh from what the places remember, at most the last 60 tries. */
  E.renew = S => {
    const L = S.level; if (!L) return;
    if (L.tries !== undefined) { if (L.tries && L.low === undefined) reread(L); return; }
    for (const x of ['steps', 'climbing', 'settle']) delete L[x];
    const allHide = id => TR.places[id].ideas.every(i => i.law && !i.law.open);      // whether a puzzle hid a law isn't remembered, only that all of a place do
    const tries = inTime(Object.keys(S.places).filter(id => TR.places[id]).flatMap(id => (S.places[id].hist || []).map(([level, ok, day]) => [[+E.difficulty({ level }).toFixed(2), ok ? 1 : 0].concat(allHide(id) ? 1 : []), day || 0])), L.last5 || []).slice(-KEPT);
    Object.assign(L, { uG: Math.min(L.uG === undefined ? 1 : L.uG, Math.max(0, 1 - tries.length * P().level.overall.fall_per_answer)), K: {}, uK: {}, W: {}, uW: {}, off: [], n: 0, log: [], tries }); reread(L); if (over(tries)) close(L);
  };
  /** The places remember the day of a try, not its turn. Within a day the misses are spread evenly; the end is put in the order of the last five. */
  const inTime = (list, last5) => {
    const days = [...new Set(list.map(x => x[1]))].sort((a, b) => a - b), out = days.flatMap(d => { const x = list.filter(y => y[1] === d).map(y => y[0]); return [0, 1].flatMap(ok => { const z = x.filter(t => t[1] === ok); return z.map((t, i) => [(i + 0.5) / z.length, t]); }).sort((a, b) => a[0] - b[0]).map(y => y[1]); }), end = [];
    for (const ok of last5.slice().reverse()) { const i = out.map(t => t[1]).lastIndexOf(ok ? 1 : 0); if (i >= 0) end.unshift(out.splice(i, 1)[0]); }
    return out.concat(end);
  };
})();
