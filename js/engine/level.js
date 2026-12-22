/* How hard the next puzzle should be. One general level, one offset per kind, one per world; every first try moves all three a little.
   The state L lives in the save: { G, uG, K, uK, W, uW, steps, climbing, settle, miss, last5, day } */
(function () {
  'use strict';
  const TR = globalThis.TR, P = () => TR.params, sig = TR.sig, logit = TR.logit;
  const E = TR.level = {};

  E.start = () => ({ G: P().level.start, uG: 1, K: {}, uK: {}, W: {}, uW: {}, steps: 0, climbing: true, settle: 0, miss: 0, last5: [], day: null });
  const keys = type => { const t = TR.type(type); return { k: 'k' + t.kind, w: t.world || t.place }; };
  const at = (o, k, d) => o[k] === undefined ? d : o[k];

  /** What this player can do in this type, on the scale of the difficulties. */
  E.ability = (L, type) => { const { k, w } = keys(type); return L.G + at(L.K, k, 0) + at(L.W, w, 0); };
  E.expected = (L, type, difficulty) => sig(E.ability(L, type) - difficulty);
  /** The level whose puzzles this player gets right with chance p. */
  E.levelFor = (L, type, p) => {
    const V = P().level, b = E.ability(L, type) - logit(p);
    return TR.clamp(Math.floor((b - V.zero) / V.logits_per_level) + 1, 1, V.levels);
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

  /** One first try. Returns { expected, before } — `before` puts everything back ("My rule fits too"). */
  E.answer = (L, type, item, ok, expected) => {
    const V = P().level, S = P().start, { k, w } = keys(type), before = TR.clone(L);
    const exp = expected === undefined || expected === null ? E.expected(L, type, E.difficulty(item)) : expected;
    // catching up: when the last answers keep saying the same (better, or worse, than expected), the steps grow until they agree again
    const U = V.catch_up, off = (ok ? 1 : 0) - exp, door = !!(item.law && !item.law.open);      // a puzzle that hides a law says more about the law than about the level
    if (!door) L.off = (L.off || []).concat([[+off.toFixed(2), +(exp * (1 - exp)).toFixed(3)]]).slice(-U.of_last);
    L.off = L.off || []; const z = TR.sum(L.off.map(x => x[0])) / Math.sqrt(Math.max(0.3, TR.sum(L.off.map(x => x[1])))), boost = L.off.length >= 5 && z * off > 0 && Math.abs(z) > U.from ? Math.min(U.most, 1 + (Math.abs(z) - U.from) * 2.5) : 1;
    const step = (u, share) => V.k0 * (V.sure + V.unsure * u) * share * off * (door ? V.law_counts : boost);
    L.G += step(L.uG, V.shares.overall);
    L.K[k] = (at(L.K, k, 0) + step(at(L.uK, k, 1), V.shares.kind)) * 0.995;
    L.W[w] = (at(L.W, w, 0) + step(at(L.uW, w, 1), V.shares.world)) * 0.995;
    L.uG = Math.max(0, L.uG - V.overall.fall_per_answer);
    L.uK[k] = Math.max(0, at(L.uK, k, 1) - V.offset.fall_per_answer);
    L.uW[w] = Math.max(0, at(L.uW, w, 1) - V.offset.fall_per_answer);
    if (L.climbing) {
      if (ok && exp > S.climb_counts_if_expected_at_most + 1e-9) { /* too easy for this player to say anything */ }
      else if (ok && L.steps < S.climb_steps_max) { L.G += S.climb_per_first_try; L.steps++; }
      else { L.climbing = false; if (!ok) { L.G -= S.first_miss_takes_back; L.settle = S.second_miss_within_puzzles; } }
    } else if (L.settle) {
      L.settle--;
      if (!ok) { L.G -= S.second_miss_takes_back; L.settle = 0; }
    }
    L.miss = ok ? 0 : L.miss + 1;
    L.last5 = L.last5.concat(ok ? 1 : 0).slice(-P().recovery.hard_run[1]);
    return { expected: exp, before };
  };
  E.hard = L => { const [n, of] = P().recovery.hard_run; return L.last5.length === of && L.last5.filter(x => !x).length >= n; };
  E.protectedNow = (L, round) => { const S = P().start; return L.climbing || round <= (L.steps >= S.short_if_climbed_steps ? S.short_until_round : S.kind_until_round); };
  /** The chance of success aimed at, after all the rules that soften it. */
  E.target = (L, round, p, last) => {
    const S = P().start, R = P().recovery;
    if (L.climbing) p = Math.max(p, S.first_target); else if (E.protectedNow(L, round)) p = Math.max(p, S.kind_target);
    if (L.miss >= R.after_misses_in_a_row) p = R.next_target; else if (E.hard(L)) p = Math.max(p, last);
    return p;
  };
})();
