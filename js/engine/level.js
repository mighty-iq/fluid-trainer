/* How hard the next puzzle should be. One general level, one offset per kind, one per world.
   The start: the first tries are kept in `tries` and always read together. The general level is the average of all levels that could have given them (E.read).
   After params.start.puzzles tries the list is closed. From there the level goes on from where it stands, and every first try moves all three numbers a little.
   The state L lives in the save: { G, uG, K, uK, W, uW, tries, miss, last5, off, day }
     tries: [[difficulty, right 1|0, 1 if it hides a law, 1 if help was used], …], the difficulty less the offsets of that moment · null when the start is over */
(function () {
  'use strict';
  const TR = globalThis.TR, P = () => TR.params, sig = TR.sig, logit = TR.logit;
  const E = TR.level = {};

  E.start = () => ({ G: P().level.start, uG: 1, K: {}, uK: {}, W: {}, uW: {}, tries: [], miss: 0, last5: [], off: [], day: null });
  const keys = type => { const t = TR.type(type); return { k: 'k' + t.kind, w: t.world || t.place }; };
  const at = (o, k, d) => o[k] === undefined ? d : o[k];
  const own = (L, type) => { const { k, w } = keys(type); return at(L.K, k, 0) + at(L.W, w, 0); };

  /** What this player can do in this type, on the scale of the difficulties. */
  E.ability = (L, type) => L.G + own(L, type);
  E.expected = (L, type, difficulty) => sig(E.ability(L, type) - difficulty);
  /** The level whose puzzles this player gets right with chance p. During the start nobody is taken to be better than what makes the hardest puzzle solved so far a sure one; `free` lifts that. */
  E.levelFor = (L, type, p, free) => {
    const V = P().level; let g = L.G;
    if (L.tries && !free) g = Math.min(g, Math.max(V.zero, ...L.tries.filter(t => t[1]).map(t => t[0])) + logit(P().start.hardest_solved_counts_as));
    return TR.clamp(Math.floor((g + own(L, type) - logit(p) - V.zero) / V.logits_per_level) + 1, 1, V.levels);
  };
  E.difficulty = item => { const V = P().level; return V.zero + (item.level - 1 + TR.clamp(item.d === undefined ? 0.5 : item.d, 0, 0.99)) * V.logits_per_level; };
  /** Gauge: the depth solved three times out of four in this type, 1 to 12. */
  E.gauge = (L, type) => E.levelFor(L, type, P().level.gauge_at);

  /** Time away makes the estimate less sure again. `day` counts whole days. */
  E.rest = (L, day) => {
    const V = P().level;
    if (L.day !== null && day > L.day) {
      const gap = day - L.day;
      L.uG = Math.min(1, L.uG + gap * V.overall.rise_per_day);
      for (const u of [L.uK, L.uW]) for (const k in u) u[k] = Math.min(1, u[k] + gap * V.offset.rise_per_day);
    }
    L.day = day;
  };

  /** The general level behind a list of first tries: the average of all levels, each weighed by how well it explains the list.
      Before the first try it is level.start, give or take `spread`. An easy puzzle can go wrong by a slip and a hard one right by luck, so one odd answer says little.
      A puzzle that hides a law goes wrong for most people at any level, so a miss there says next to nothing. */
  E.read = tries => {
    const S = P().start, hidden = P().lines.right_first_time_expected.before_the_name; let sum = 0, all = 0;
    for (let g = -6.5; g < 5.6; g += 0.15) {
      let w = Math.exp(-0.5 * ((g - P().level.start) / S.spread) ** 2);
      for (const [b, ok, law, help] of tries) { const p = S.luck + ((law ? hidden : 1 - S.slip) - S.luck) * sig(g - b); w *= ok ? p : help ? Math.pow(1 - p, P().recovery.help_counts) : 1 - p; }
      sum += w * g; all += w;
    }
    return sum / all;
  };

  /** Moves the general level, the offset of the kind and that of the world. help: solved with help before a first try, which weighs only a part of a miss. */
  function move(L, type, b, exp, ok, door, help) {
    const V = P().level, { k, w } = keys(type), part = help ? P().recovery.help_counts : 1, off = ((ok ? 1 : 0) - exp) * part; let boost = 1;      // a puzzle that hides a law says more about the law than about the level
    if (L.tries) { L.tries.push([+(b - own(L, type)).toFixed(2), ok ? 1 : 0].concat(help ? [door ? 1 : 0, 1] : door ? 1 : [])); L.G = E.read(L.tries); }
    else {      // catching up: when the last answers keep saying the same (better, or worse, than expected), the steps grow until they agree again
      const U = V.catch_up; if (!door) L.off = L.off.concat([[+off.toFixed(2), +(exp * (1 - exp) * part).toFixed(3)]]).slice(-U.of_last);
      const z = TR.sum(L.off.map(x => x[0])) / Math.sqrt(Math.max(0.3, TR.sum(L.off.map(x => x[1])))); if (L.off.length >= 5 && z * off > 0 && Math.abs(z) > U.from) boost = Math.min(U.most, 1 + (Math.abs(z) - U.from) * 2.5);
    }
    const step = (u, share) => V.k0 * (V.sure + V.unsure * u) * share * off * (door ? V.law_counts : boost);
    if (!L.tries) { L.G += step(L.uG, V.shares.overall); L.uG = Math.max(0, L.uG - V.overall.fall_per_answer); }
    L.K[k] = (at(L.K, k, 0) + step(at(L.uK, k, 1), V.shares.kind)) * 0.995;
    L.W[w] = (at(L.W, w, 0) + step(at(L.uW, w, 1), V.shares.world)) * 0.995;
    L.uK[k] = Math.max(0, at(L.uK, k, 1) - V.offset.fall_per_answer);
    L.uW[w] = Math.max(0, at(L.uW, w, 1) - V.offset.fall_per_answer);
    if (L.tries && L.tries.length >= P().start.puzzles) { L.tries = null; L.off = []; }
    L.miss = ok ? 0 : L.miss + 1;
    L.last5 = L.last5.concat(ok ? 1 : 0).slice(-P().recovery.hard_run[1]);
  }
  const hides = item => !!(item.law && !item.law.open);
  /** One first try. Returns { expected, before } — `before` puts everything back ("My rule fits too"). */
  E.answer = (L, type, item, ok, expected) => {
    const before = TR.clone(L), b = E.difficulty(item), exp = expected === undefined || expected === null ? E.expected(L, type, b) : expected;
    move(L, type, b, exp, ok, hides(item), false); return { expected: exp, before };
  };
  /** Solved with help before a first try: `help_counts` of a miss. For kindness it is a whole one: it joins the last five and the misses in a row. */
  E.helped = (L, type, item) => { const b = E.difficulty(item), exp = E.expected(L, type, b), door = hides(item); move(L, type, b, door ? Math.min(exp, P().lines.right_first_time_expected.before_the_name) : exp, false, door, true); };

  E.hard = L => { const [n, of] = P().recovery.hard_run; return L.last5.length === of && L.last5.filter(x => !x).length >= n; };
  /** Right answers in a row, as long as the start lasts. A miss on a puzzle that hides a law doesn't end them. */
  const row = L => { let n = 0; for (const [, ok, law, help] of L.tries.slice().reverse()) if (ok) n++; else if (!law || help) break; return n; };
  /** The least chance of success aimed at during the start: high at level.start and below. It falls the further the level has climbed and with every right answer in a row, so that nobody who gets everything right is left with easy puzzles. 0 when the start is over. */
  E.kind = L => { const S = P().start; return L.tries ? sig(logit(S.kind_target) - S.kind_falls_per_logit * Math.max(0, L.G - P().level.start) - S.kind_falls_per_right_in_a_row * row(L)) : 0; };
  /** True while the start still holds the second place of a round above its usual target. "Harder" ends it at once. */
  E.protectedNow = (L, pace) => pace !== 'harder' && E.kind(L) > P().round.targets.second;
  /** The chance of success aimed at, after all the rules that soften it. T: the targets in use, pace: normal, harder or easier. */
  E.target = (L, p, T, pace) => {
    const R = P().recovery; if (pace !== 'harder') p = Math.max(p, E.kind(L));
    if (L.miss >= R.after_misses_in_a_row) return Math.max(p, pace === 'harder' ? T.first : R.next_target);
    return E.hard(L) ? Math.max(p, T.last) : p;
  };

  /** A save from before the start was read this way (it has no `tries`): whoever is still in the opening script gets a level worked out afresh from what the places remember. Everybody else goes on from where they stand. */
  E.renew = S => {
    const L = S.level; if (!L || L.tries !== undefined) return;
    for (const x of ['steps', 'climbing', 'settle']) delete L[x]; L.off = L.off || []; L.tries = null;
    if (S.round > Math.max(...Object.keys(P().first_session.rounds))) return;
    const allHide = id => TR.places[id].ideas.every(i => i.law && !i.law.open);      // whether a puzzle hid a law isn't remembered, only that all of a place do
    const tries = Object.keys(S.places).filter(id => TR.places[id]).flatMap(id => (S.places[id].hist || []).map(([level, ok]) => [E.difficulty({ level }), ok].concat(allHide(id) ? 1 : [])));
    Object.assign(L, { G: E.read(tries), uG: 1, K: {}, uK: {}, W: {}, uW: {}, off: [], tries: tries.length < P().start.puzzles ? tries : null });
  };
})();
