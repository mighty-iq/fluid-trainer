/* Lines: one thought in unlike places. State in the save, per law:
   { found: { placeKey: { round, recipe } }, dotted, named: { round, day, name }, stops: { placeKey: { day, first } }, chances: [[seen, first]], yours }
   A placeKey is the id of a hill or 'life:<setting>': two worlds of one hill are one place, because a line runs through unlike places. */
(function () {
  'use strict';
  const TR = globalThis.TR, P = () => TR.params.lines, E = TR.lines = {};
  const region = key => key.startsWith('life:') ? 'life' : (TR.worldsOf(key)[0] || TR.type(key)).region;
  const hasWords = law => TR.laws[law] && TR.laws[law].say.length > 0;      // a law without sentences can't get a name in this build
  const inLife = l => Object.keys(l.found).some(k => k.startsWith('life:'));
  E.of = (S, law) => S.lines[law] || (S.lines[law] = { found: {}, dotted: null, named: null, stops: {}, chances: [], yours: null });
  E.region = region;
  /** What the four sentences of a law are worth in this puzzle: { holds, breaks }. The puzzle's own word counts first, then data/lawlines.js ('place.idea', or 'place.idea turned'), then the idea. */
  E.law = item => {
    if (!item.law) return null; const own = item.law, i = TR.places[item.place].ideas.find(x => x.id === item.idea), full = x => x && x.holds && x.holds.length ? x : null, at = TR.lawlines || {}, key = item.place + '.' + item.idea;
    return full(own) || (own.turned && full(at[key + ' turned'])) || full(at[key]) || full(i && i.law);
  };

  /** Laws a place could show now: not found there, not a stop there, not named today. The one met least comes first. */
  E.pick = (S, laws, key, day, r) => {
    const open = laws.filter(x => { const l = S.lines[x]; return !l || !(l.found[key] || l.stops[key] || (l.named && l.named.day === day)); });
    if (!open.length) return null;
    const met = x => S.lines[x] ? Object.keys(S.lines[x].found).length + Object.keys(S.lines[x].stops).length + S.lines[x].chances.length : 0;
    return open.map(x => [met(x) + r() * 0.5, x]).sort((a, b) => a[0] - b[0])[0][1];
  };
  /** A law puzzle was left. Returns 'found' | 'stop?' | null. */
  E.met = (S, item, key, round, solved, first) => {
    const law = item.law && item.law.id, says = law && E.law(item);
    if (!law || (says && !says.holds[0])) return null;      // here the thought itself doesn't hold: no place on the line
    const l = E.of(S, law);
    if (!l.named) {
      if (!solved || l.found[key]) return null;
      if (key.startsWith('life:') && inLife(l)) return null;      // at most one of the first three is in Real life
      l.found[key] = { round, recipe: item.recipe };
      return 'found';
    }
    if (item.law.open || l.stops[key] || l.found[key]) return null;
    return solved ? 'stop?' : null;
  };
  const puzzlePlace = (S, law) => TR.registry.some(t => t.status === 'live' && S.open.includes(t.id) && t.laws.includes(law) && !E.of(S, law).found[TR.hillOf(t.id)] && TR.places[t.place].ideas.some(i => i.law && i.law.id === law));
  /** At the end of a round: two places are joined only when a third one is open. Returns the laws joined now. */
  E.join = (S, round) => {
    const now = [];
    for (const law of Object.keys(S.lines).sort()) {
      const l = S.lines[law], keys = Object.keys(l.found);
      if (l.dotted || l.named || keys.length < 2 || !hasWords(law) || new Set(keys.map(region)).size < P().regions_min) continue;
      if (keys.length >= P().places_to_find || puzzlePlace(S, law) || !inLife(l)) { l.dotted = round; now.push(law); }
    }
    return now;
  };
  /** Dotted lines still waiting for their third place, oldest first. */
  E.waiting = S => Object.keys(S.lines).filter(x => { const l = S.lines[x]; return l.dotted && !l.named && Object.keys(l.found).length === 2; }).sort((a, b) => S.lines[a].dotted - S.lines[b].dotted);
  E.needsCase = (S, law) => !inLife(E.of(S, law)) && !puzzlePlace(S, law);
  /** Lines that can get their name now. */
  E.ready = (S, round) => Object.keys(S.lines).filter(x => {
    const l = S.lines[x], keys = Object.keys(l.found);
    return !l.named && hasWords(x) && keys.length >= P().places_to_find && new Set(keys.map(region)).size >= P().regions_min;
  }).filter(() => round - (S.lastLineQuestion === undefined ? -99 : S.lastLineQuestion) >= P().rounds_between_questions);
  E.name = (S, law, name, round, day) => { const l = E.of(S, law); l.named = { round, day, name }; S.lastLineQuestion = round; };
  /** The answer to "Where?". */
  E.where = (S, law, key, seen, first, day) => {
    const l = E.of(S, law), Q = P();
    if (seen) l.stops[key] = { day, first: !!first };
    l.chances = l.chances.concat([[seen ? 1 : 0, seen && first ? 1 : 0]]).slice(-Q.noticed_of_last[1]);
    const w = l.chances, stops = Object.keys(l.stops);
    if (!l.yours && w.length === Q.noticed_of_last[1] && TR.sum(w.map(x => x[0])) >= Q.noticed_of_last[0] && TR.sum(w.map(x => x[1])) >= Q.first_time_of_last[0]
        && Object.keys(l.found).length + stops.length >= Q.stops_for_yours && stops.filter(k => k.startsWith('life:')).length >= Q.in_real_life && day - l.named.day >= Q.days_after_naming) { l.yours = day; return 'yours'; }
    return seen ? 'stop' : 'missed';
  };
})();
