/* The composer: what comes next. The same code runs in the app and in the season test (tests/season.test.mjs).
   A round is a plan { round, day, slots, i, kinds, types, sealed, secs, lawDone, asked, items }. A slot is planned at the start and filled when it is reached,
   because the level may have moved. A filled slot is a step:
     { what: 'puzzle', type, recipe, role, slot, p, exp, law, dry } · { what: 'line', law } · { what: 'lesson', move }
     { what: 'controls', type, guides: [script names], kind, part } · { what: 'sealed', kind, part, list: [{ type, recipe, n }] }
   A visitor is no step: it comes between two rounds (TR.measure.visitorDue). What may come when: docs/dev/CONTRACTS-LOOP.md §3. */
(function () {
  'use strict';
  const TR = globalThis.TR, P = () => TR.params, L = TR.level, N = TR.lines, M = TR.measure, Q = TR.moves, K = TR.stuck, C = TR.composer = {};
  const live = () => TR.registry.filter(t => t.status === 'live' && !t.case && TR.places[t.place]);
  const forms = () => TR.registry.filter(t => t.case);
  const GROUP = {
    tests_teaches_orders_objects: t => ['tester', 'teacher', 'programmer', 'critic'].includes(t.role),
    plans_or_plays_the_rival: t => t.role === 'rival' || t.role === 'planner',
    second_reading_or_not_enough: t => [6, 9, 16, 19].includes(t.kind)      // another reading, suppose, what never changes, enough?
  };
  C.note = (S, text) => { S.debug = (S.debug || []).concat('r' + S.round + ' ' + text).slice(-120); };
  const rnd = (S, tag) => TR.rng(S.player + ':' + S.draws.seed + ':' + S.round + ':' + (S.count = (S.count || 0) + 1) + ':' + tag);
  const place = (S, id) => S.places[id] || (S.places[id] = { n: 0, hist: [], held: 0, gauge: 0, met: {}, lit: null });
  C.place = place;
  /** The place of a type: its ideas, its puzzles, its record in the save. A world with a file of its own has its own; what means the hill asks TR.hillOf. */
  const placeOf = type => TR.type(type).place;
  const targets = S => P().round[S.settings.pace === 'harder' ? 'harder' : S.settings.pace === 'easier' ? 'easier' : 'targets'];
  const secs = (S, t) => t.secs[1] * (S.speed || 1);
  /** May this type be dealt? Not while its kind is closed by the draw; without sight only what stands in that list. */
  const may = (S, t) => !!t && !M.closed(S, t.kind) && M.sees(S, t.id);
  const blind = S => S.settings.unseen && !!(TR.unseen && TR.unseen.length);
  /** Did the player ask for fewer of this type? S.fewer: { type: how many puzzles of it there had been then }. A number as the key is a kind: it comes from a save of the time when the wish held for all types of a kind, and still does.
      Such a type comes by lot now and then. It is never brought: not by the shelf, a question that waits for its chance, a floor, a kept-back idea, a kind that is being helped or an early kind of the draw; as the third place of a line only when nothing else can be it. Its lots are halved, and from then on every puzzle of it counts twice when it comes to resting (params.novelty.fewer). */
  C.fewer = (S, id) => { const f = S.fewer, t = f && TR.type(id); return !!t && (f[id] !== undefined || f[t.kind] !== undefined); };
  /** The wish, and the way back. */
  C.askFewer = (S, id) => { (S.fewer = S.fewer || {})[id] = tries(S, id); };
  C.asUsual = (S, key) => { delete S.fewer[key]; delete S.skips[key]; };

  /* ---------- which idea, which seed ---------- */
  /** All puzzles this player has left behind, also the ones solved with help or skipped. */
  C.total = S => S.puzzles + (S.more || 0);
  /** Is an idea still fresh? It is used up after three first-time solutions, and after five meetings however they went: whoever misses it again and again wants something else, too. m: { n: meetings, won: first-time solutions } */
  const fresh = m => m.won < P().ideas.retire_after_first_time && m.n < P().ideas.retire_after_meetings;
  /** The ideas a place still has for this player: all that are trained, without those that said how often they may be met (`most`) and were. If nothing else is left, all of them. */
  C.ideasLeft = (S, id) => { const met = place(S, id).met, all = TR.trained(id), left = all.filter(i => !(i.most && met[i.id] && met[i.id].n >= i.most)); return left.length ? left : all; };
  /** Does this idea still come? One that hides a thought doesn't, once its line has this place. */
  const comes = (S, id, i) => { const l = i.law && !i.law.open && S.lines[i.law.id], key = l && TR.hillOf(id); return !(l && (l.found[key] || l.stops[key])); };
  /** The highest height for a puzzle aimed at this one. Whoever stands low (up to params.ideas.low_heights) gets nothing more than one height above: there a known idea with a new picture goes before a new one that is far too hard. */
  const highest = level => level + (level <= P().ideas.low_heights ? 1 : 2);
  /** Has this player met every idea the type has around this height, as often as it is worth? Then the known ones come back with new pictures, and the card says so once. */
  C.dry = (S, type, level) => {
    const id = placeOf(type), m = place(S, id).met, [low, top] = L.span(type); level = TR.clamp(level, low, top); const near = d => TR.trained(id).filter(i => i.lv[1] >= level - d && i.lv[0] <= highest(level)), plain = near(2).some(i => !(i.law && !i.law.open));      // without a plain idea near by the ones that hide a thought go on coming (C.idea), as in Impossible?, which has no others
    return !near(1).some(i => { const x = m[i.id] || { n: 0, won: 0 }; return fresh(x) && !(i.most && x.n >= i.most) && (!plain || comes(S, id, i)); });
  };
  /** The same at the height this player stands at, for the sheet of a hill. */
  C.known = (S, type) => C.dry(S, type, heightOf(S, type, targets(S).second));
  /** The idea of this place that fits the level and was met least. With a law: one that carries it, at the nearest level that has one; far below it still hides its thought, but more than one height above it would only be a hard puzzle.
      One that came within the last twelve puzzles waits as long as there is another within one height, new or known.
      o: { up: look upwards first, sure: a sure puzzle is meant, so nothing that hides a law as long as the place has anything else, low: no higher than this level }
      Returns { idea, level, law, dry }. dry: nothing new is left around this level (C.dry). */
  C.idea = function (S, type, level, law, r, o) {
    o = o || {}; const id = placeOf(type), m = place(S, id).met, [least1, top] = L.span(type); level = TR.clamp(level, least1, top); const most = o.low ? level : highest(level), real = lv => lv >= least1 && lv <= top && lv <= most;
    const fits = (i, lv) => lv >= i.lv[0] && lv <= i.lv[1], left = C.ideasLeft(S, id), pool = left.some(i => !(i.law && !i.law.open) && i.lv[1] >= level - 1 && i.lv[0] <= most) ? left : TR.trained(id) /* those that may only be met a few times come once more rather than something far away */, seen = i => m[i.id] || { n: 0, won: 0, at: -99 }, isNew = i => fresh(seen(i)), rested = i => C.total(S) - seen(i).at >= P().ideas.rests_puzzles;
    let c = [], at = level, open = () => true;
    if (law) for (let d = 0; d < top && !c.length; d++) for (const lv of [level - d, level + d]) if (!c.length && real(lv) && lv <= level + 1) { c = pool.filter(i => i.law && i.law.id === law && !i.law.open && fits(i, lv)); at = lv; }
    if (!c.length) {
      law = null; for (const plain of [true, false]) for (let d = 0; d < (plain && !o.sure ? 3 : top) && !c.length; d++) for (const lv of o.up ? [level + d, level - d] : [level - d, level + d]) if (!c.length && (real(lv) || d > 2 && lv >= least1 && lv <= top)) { open = i => !(plain && i.law); c = pool.filter(i => open(i) && fits(i, lv)); at = lv; }
      const near = (o.sure || level <= P().ideas.low_heights ? [at - 1, at + 1, at + 2] : [at + 1, at - 1, at + 2]).filter(real), find = (f, list) => { for (const lv of list) { const x = pool.filter(i => open(i) && fits(i, lv) && f(i)); if (x.length) { c = x; at = lv; return true; } } return false; };      // every idea here is used up, or was here a moment ago: a new one from next door comes first, then a known one that has rested
      find(i => isNew(i) && rested(i), [at].concat(near)) || find(rested, [at].concat(near.filter(lv => Math.abs(lv - at) < 2))) || find(isNew, [at]);
    }
    const unused = c.filter(isNew); if (unused.length) c = unused;
    const least = c.map(i => [seen(i).won * 1.5 + seen(i).n + (rested(i) ? 0 : 3) + r() * 0.9, i]).sort((a, b) => a[0] - b[0])[0][1];
    return { idea: least.id, level: at, law: least.law && !least.law.open ? least.law.id : null, dry: C.dry(S, type, level) };
  };
  /** A puzzle was played that isn't counted anywhere, the player's own one at the end of a lesson: its idea has been met and its picture seen all the same. */
  C.saw = (S, item) => { const m = place(S, item.place).met, i = item.idea[0] === '_' ? item.sister : item.idea; if (i) { const x = m[i] = m[i] || { n: 0, won: 0, at: 0 }; x.n++; x.at = C.total(S); } S.recent = (S.recent || []).concat(lookOf(item)).slice(-400); };
  /** What the player sees, as a short key: two recipes can build the same picture. */
  const lookOf = M.look;
  const make = (S, type, idea, level, r, most) => {
    let spare = null;
    for (let i = 0; i < 6; i++) for (const lv of [level, level - 1, level + 1, level - 2, level + 2]) {
      if (most !== undefined && lv > most) continue;
      const d = TR.places[placeOf(type)].ideas.find(x => x.id === idea), [from, top] = L.span(type); if (lv < Math.max(from, d.lv[0]) || lv > Math.min(top, d.lv[1])) continue;
      const item = TR.make(type, idea, lv, r.int(2 ** 31)); if (!item) continue; if (!(S.recent || []).includes(lookOf(item))) return item; spare = spare || item;
    }
    return spare;
  };
  /** A puzzle of this type whose quick answer belongs to the question `move`: a fresh idea at this level or next door, then one that is known already, and one that came within the last twelve puzzles only if there is no other; what was met least comes first. Null if there is none. */
  function withTrap(S, type, level, move, r, low) {
    const id = placeOf(type), m = place(S, id).met, [from, top] = L.span(type), seen = i => m[i.id] || { n: 0, won: 0, at: -99 }, rested = i => C.total(S) - seen(i).at >= P().ideas.rests_puzzles; let tried = 0;
    for (const [first, rest] of [[true, true], [false, true], [true, false], [false, false]]) for (const lv of [level, level - 1, level + 1].filter(x => x >= from && x <= top && Q.share(type, move, x) > 0 && !(low && x > level))) {
      const list = C.ideasLeft(S, id).filter(i => !(i.law && !i.law.open) && lv >= i.lv[0] && lv <= i.lv[1] && fresh(seen(i)) === first && rested(i) === rest).map(i => [seen(i).won * 1.5 + seen(i).n + r() * 0.9, i]).sort((a, b) => a[0] - b[0]);
      for (const [, i] of list) for (let k = 0; k < 4; k++) { if (++tried > 40) return null; const item = TR.make(type, i.id, lv, r.int(2 ** 31)); if (item && item.trap && item.trap.move === move && !(S.recent || []).includes(lookOf(item))) return { item, idea: i.id, dry: C.dry(S, type, level) }; }
    }
    return null;
  }
  const chanceOf = (S, type, item) => { const law = item.law && !item.law.open && S.lines[item.law.id], E = P().lines.right_first_time_expected, x = L.expected(S.level, type, L.difficulty(item)); return item.law && !item.law.open ? Math.min(E[law && law.named ? 'after' : 'before_the_name'], x) : x; };
  /** The height at which a puzzle of this type comes now, aimed at a chance p: from the level, the pace, a bad run, and one lower while the kind is being helped. */
  const heightOf = (S, type, p) => { const pace = S.settings.pace; return Math.max(L.span(type)[0], L.levelFor(S.level, type, L.target(S.level, p, targets(S), pace), pace === 'harder') - K.lower(S, TR.type(type).kind)); };
  /** One puzzle of this type, aimed at a chance p of being right first time. With `want`: one that is a chance for this question, if there is one. */
  C.puzzle = function (S, type, slot, p, law, role, want) {
    L.renew(S); const r = rnd(S, slot + type), target = L.target(S.level, p, targets(S), S.settings.pace), lower = K.lower(S, TR.type(type).kind), level = heightOf(S, type, p);
    for (let k = 0; k < 6; k++) {
      let x = want && !k && withTrap(S, type, level, want, r, !!lower), item = x && x.item;
      if (!item) { x = C.idea(S, type, level, law, r, { up: slot === 'peak', sure: noDoor(S, slot) || slot === 'new', low: !!lower }); item = make(S, type, x.idea, x.level, r, Math.max(x.level, highest(level))); }
      if (!item) continue;
      S.recent = (S.recent || []).concat(lookOf(item)).slice(-400);
      const door = !!(item.law && !item.law.open), exp = +chanceOf(S, type, item).toFixed(3); if (door && slot !== 'stay') S.plan.lawDone++;
      C.note(S, `${slot} ${type} ${x.idea} level ${item.level} p ${target.toFixed(2)}${door ? ' law ' + item.law.id : ''}${want ? ' chance ' + want : ''}`);
      return Object.assign({ what: 'puzzle', type, recipe: item.recipe, role: role || 'practice', slot, p: +target.toFixed(3), exp, law: door ? item.law.id : null, expected: door ? exp : null, dry: x.dry }, want ? { want } : {});
    }
    return null;
  };
  const scripted = (S, e) => {
    const NAME = { 'missing.figures': { new: 'darker', again: 'full' }, 'order.grids': { again: S.round === 1 ? 'mirror' : 'fall' }, 'probe.machines': { new: 'lamp', again: 'plusdouble' }, last: { new: 'win' }, impossible: { new: 'home' }, truth: { new: 'other' } };
    const name = NAME[e[0]] && NAME[e[0]][e[1]] || e[1], item = TR.scripted(e[0], name); if (!item) return null;
    if (tooFar(S, item)) { S.later = (S.later || []).concat([[e[0], name, item.law ? item.law.id : null]]); C.note(S, 'put off ' + item.recipe); return C.practice(S, 'second', targets(S).last); }
    if (S.settings.pace === 'harder' && !(item.law && item.law.open)) { const T = targets(S), own = C.puzzle(S, e[0], e[1] === 'new' ? 'new' : 'second', e[1] === 'new' ? T.last : T.second); if (own) return own; }      // who asks for harder ones gets them here too, except where the script prepares a line
    C.note(S, 'script ' + item.recipe); if (item.law) S.plan.lawDone++;
    return { what: 'puzzle', type: e[0], recipe: item.recipe, role: 'practice', slot: 'script', p: null, exp: +chanceOf(S, e[0], item).toFixed(3), law: item.law ? item.law.id : null, expected: null };
  };

  /** After two misses in a row a puzzle of the script that lies more than two heights above the careful level (at least height 1) waits for a better moment; an ordinary, easy one comes instead. */
  const tooFar = (S, item) => { const V = P().level; return S.level.miss >= P().recovery.after_misses_in_a_row && item.level > Math.max(1, Math.floor((L.careful(S.level) - V.zero) / V.logits_per_level) + 1) + 2; };
  /** What the script has put off, [type, name, thought] each, one after the other as soon as it isn't too far any more; as a step, or null. It is needed as a place of its line: when the line has found its three without it, or this place, it is dropped. */
  const putOff = S => {
    const done = ([type, , law]) => { const l = law && S.lines[law]; return !law || !!l && (!!l.named || Object.keys(l.found).length >= P().lines.places_to_find || !!l.found[TR.hillOf(type)]); }; if (S.later) S.later = S.later.filter(x => TR.scripted(x[0], x[1]) && !done(x)); if (!S.later || !S.later.length) { delete S.later; return null; }
    const [type, name] = S.later[0]; if (S.plan.lawDone || S.plan.kinds.includes(TR.type(type).kind) || L.hard(S.level) || tooFar(S, TR.scripted(type, name))) return null; S.later.shift(); return scripted(S, [type, name]);
  };

  /* ---------- guided puzzles ---------- */
  /** The key in S.seen of a guided puzzle of a type: 'controls' or 'first_<idea>'. */
  C.seenKey = (type, name) => { const id = placeOf(type), f = TR.places[id].script[name]; return name === 'controls' ? 'c:' + type : 'f:' + id + (f && f.once || name.slice(6)); };
  /** The guided puzzles this player has to see before a puzzle of this idea: [[script name, its key in S.seen]]. */
  C.guides = function (S, type, idea, item) {
    const id = placeOf(type), name = 'first_' + idea, f = TR.places[id].script[name], out = []; if (!S.seen['c:' + type] && !(S.places[id] && S.places[id].n)) out.push(['controls', 'c:' + type]);
    if (f && !S.seen[C.seenKey(type, name)] && (!f.when || f.when(item))) out.push([name, C.seenKey(type, name)]); return out;
  };
  /** The guided puzzles right before the first pair of a six, for all six at once: "sometimes it can't be known" right before a puzzle of that sort would give it away. The controls once ever; what belongs to the ideas of this six every time, on both sides of the draw, so that nobody's are weeks old. Empty once they were shown in this round, or a puzzle of the six has been played. */
  const guidesOf = (S, pair) => {
    const items = M.opening(S, pair), type = pair.list[0].type, id = placeOf(type), out = []; if (!items || (S.sealed.shown || {})[pair.kind + ' ' + pair.part] === S.round) return out; if (!S.seen['c:' + type] && !(S.places[id] && S.places[id].n)) out.push('controls');
    for (const item of items) { const name = 'first_' + item.idea, f = TR.places[id].script[name]; if (f && (!f.when || f.when(item)) && !out.some(x => x !== 'controls' && C.seenKey(type, x) === C.seenKey(type, name))) out.push(name); } return out;
  };

  /* ---------- which types are in play ---------- */
  /* S.open: every type this player has met. S.active: the ones that come by themselves now (PLAN §7: at most 12, 7 of them plain solving, 2 of one kind; at least 2 each of planning and of second readings).
     After 25 puzzles a type rests and another one that was met before comes back. Puzzles solved with help and skipped ones count for this and for the next new type. */
  const NEW = () => P().novelty, tries = (S, id) => { const p = place(S, placeOf(id)); return p.n + (p.more || 0); }, KEEP = [['plans_or_plays_the_rival', 'active_planning_min'], ['second_reading_or_not_enough', 'active_second_reading_min']];
  /** The types the script opens; it has places for them itself. */
  const SCRIPT = () => { const F = P().first_session; return F.before_the_map.concat(...Object.values(F.rounds)).map(e => e[0]); };
  /** A type that was met a few rounds ago and hasn't had its first puzzles yet, whatever its kind: { needs: how many more, left: the rounds for them, this one included, due: one should come now }, or null. They are spread: with three puzzles in six rounds the second comes from the third round on, the last one from the fifth.
      S.born: { type: the round in which it was met }, as long as it is young. Not for a type of which the player wants fewer. */
  const young = (S, id) => {
    const N = NEW(), at = (S.born || {})[id], t = TR.type(id); if (at === undefined || !t || C.fewer(S, id)) return null;
    const n = tries(S, id), needs = N.first_puzzles - n, left = at + N.first_rounds - S.round; return needs > 0 && left > 0 ? { needs, left, due: S.round >= at + Math.floor(n * N.first_rounds / N.first_puzzles) } : null;
  };
  C.young = young;
  const active = S => { const known = id => TR.type(id) && TR.type(id).status === 'live'; if (!S.active) S.active = S.open.slice(); if (!S.active.every(known)) S.active = S.active.filter(known); if (!S.active.length) S.active = S.open.filter(known); return S.active; };
  C.active = active;
  /** The last ones in play of a group that must not dry up, or of a question that needs its chances. */
  const scarce = (S, id) => KEEP.some(([g, m]) => GROUP[g](TR.type(id)) && active(S).filter(x => GROUP[g](TR.type(x))).length <= NEW()[m]) || P().moves.order.some(m => S.moves[m].step > 0 && feeds(S, id, m) && active(S).filter(x => feeds(S, x, m)).length <= 1);
  /** Has this type puzzles at the level aimed at (chance p) whose quick answer belongs to the question? */
  const gives = (S, id, move, p) => Q.best(id, move, L.levelFor(S.level, id, p), 1) > 0;
  /** The same at the level of an ordinary puzzle. */
  const feeds = (S, id, move) => gives(S, id, move, P().round.targets.second);
  /** An early kind of the draw stays in play until it has been counted again: the type its sealed puzzles are of. Other worlds of that kind come and go like everything else. */
  const stays = (S, id) => !C.fewer(S, id) && S.round <= P().draw.early_until_round && M.side(S, TR.type(id).kind) === 'early' && M.typeOf(TR.type(id).kind) === id;
  const solver = id => TR.type(id).role === 'solver';
  /** How much a type has been played, for making room and for resting. In one the player wants fewer of every puzzle since then counts twice. */
  const load = (S, id) => { const n = tries(S, id), from = (S.fewer || {})[id]; return C.fewer(S, id) ? n + (n - Math.min(n, typeof from === 'number' ? from : 0)) * (NEW().fewer.counts_as - 1) : n; };
  /** A type is met for the first time (or comes back): it joins the ones in play, and the one played most makes room. */
  C.open = function (S, id) {
    const A = active(S), N = NEW(); if (!S.open.includes(id)) { S.open.push(id); S.sinceNew = 0; if (!SCRIPT().includes(id)) (S.born = S.born || {})[id] = S.round; } if (A.includes(id)) return; A.push(id);
    const drop = list => { const c = list.filter(x => x !== id), move = c.filter(x => !stays(S, x)), grown = move.filter(x => !young(S, x)), free = grown.filter(x => !scarce(S, x)), x = [free, grown, move, c].find(l => l.length).sort((a, b) => load(S, b) - load(S, a))[0]; A.splice(A.indexOf(x), 1); };      // never one that hasn't had its first puzzles, as long as there is another
    for (let same; (same = A.filter(x => TR.type(x).kind === TR.type(id).kind)).length > N.active_of_one_kind_max;) drop(same);
    for (const s of [true, false]) for (let g; (g = A.filter(x => solver(x) === s)).length > (s ? N.active_solver_max : N.active_max - N.active_solver_max);) drop(g);
  };
  /** At the end of a round: a type with many tries changes places with one that was met before and played least. */
  C.rest = function (S) {
    const A = active(S), N = NEW(); S.woke = S.woke || {}; for (const id in S.born) if (S.round + 1 >= S.born[id] + N.first_rounds || !TR.type(id) || tries(S, id) >= N.first_puzzles) delete S.born[id];
    for (const id of A.slice()) if (load(S, id) >= N.rest_after_unaided * (1 + (S.woke[id] || 0)) && !stays(S, id)) {
      const full = k => A.filter(x => x !== id && TR.type(x).kind === k).length; let c = S.open.filter(x => TR.type(x) && TR.type(x).status === 'live' && may(S, TR.type(x)) && !A.includes(x) && solver(x) === solver(id) && full(TR.type(x).kind) < N.active_of_one_kind_max);
      if (scarce(S, id)) c = c.filter(x => KEEP.some(([g]) => GROUP[g](TR.type(id)) && GROUP[g](TR.type(x))) || P().moves.order.some(m => S.moves[m].step > 0 && feeds(S, id, m) && feeds(S, x, m)));
      if (!c.length) { S.woke[id] = (S.woke[id] || 0) + 1; continue; }
      const x = c.sort((a, b) => load(S, a) - load(S, b))[0]; A.splice(A.indexOf(id), 1); A.push(x); if (load(S, x) >= N.rest_after_unaided) S.woke[x] = Math.max((S.woke[x] || 0) + 1, Math.floor(load(S, x) / N.rest_after_unaided)); C.note(S, id + ' rests, ' + x + ' is back');      // it gets its own turn, however many there have been before
    }
    for (const m of P().moves.order) if (S.moves[m].step && !A.some(x => feeds(S, x, m) && !C.fewer(S, x))) {      // a question whose types all rest (the level has moved): one comes back
      const c = S.open.filter(x => TR.type(x) && TR.type(x).status === 'live' && may(S, TR.type(x)) && !A.includes(x) && feeds(S, x, m) && !C.fewer(S, x)).sort((a, b) => tries(S, a) - tries(S, b)); if (c.length) { C.open(S, c[0]); C.note(S, c[0] + ' is back for ' + m); }
    }
  };
  /** When a type was played last, in puzzles: the idea of it that came last tells. */
  const seenAt = (S, id) => Math.max(-1, ...Object.values(place(S, placeOf(id)).met).map(m => m.at));
  /** The types that weren't seen for long change places with those in play that were seen last (T.whole in stuck.js). The limits of the mix hold; a young type, an early kind of the draw and the last ones of a group stay, and one the player wants fewer of isn't brought back. */
  C.wake = S => {
    const A = active(S), N = NEW(), back = S.open.filter(x => !A.includes(x) && TR.type(x) && TR.type(x).status === 'live' && may(S, TR.type(x)) && !C.fewer(S, x)).sort((a, b) => seenAt(S, a) - seenAt(S, b)).slice(0, P().stuck.whole.brings_back), now = A.filter(x => !young(S, x) && !stays(S, x)); S.woke = S.woke || {};
    for (const id of back) {
      const twins = A.filter(x => TR.type(x).kind === TR.type(id).kind), full = twins.length >= N.active_of_one_kind_max, c = now.filter(x => A.includes(x) && solver(x) === solver(id) && (!full || twins.includes(x)) && (!scarce(S, x) || KEEP.some(([g]) => GROUP[g](TR.type(x)) && GROUP[g](TR.type(id))))).sort((a, b) => seenAt(S, b) - seenAt(S, a)); if (!c.length) continue;
      A.splice(A.indexOf(c[0]), 1); A.push(id); S.woke[id] = Math.max(S.woke[id] || 0, Math.floor(load(S, id) / N.rest_after_unaided)); C.note(S, `${id} is back for ${c[0]}, not seen since ${seenAt(S, id)}`);
    }
  };
  /** Which of these types comes next: a late kind of the draw that has just opened, with the type its sealed puzzles are of; then what a waiting lesson needs; then a kind this player hasn't met. When every kind is met it is drawn by lot, and a type has up to three lots if the types of its kind that are open have had many puzzles each: a second one there brings the most relief. (Before, the kind played least came first. So the second type of a kind that everybody plays a lot, like Read the rival, hardly ever came.) */
  function nextOf(S, c, tag) {
    const met = new Set(S.open.map(TR.type).filter(Boolean).map(t => t.kind)), unmet = c.filter(t => !met.has(t.kind)), r = rnd(S, tag), late = unmet.filter(t => M.side(S, t.kind)), own = late.filter(t => M.typeOf(t.kind) === t.id); if (late.length) return r.pick(own.length ? own : late);
    const want = Q.wants(S, c.map(t => t.id)); if (want.length) return TR.type(want[0]);
    const thin = S.open.length % 2 ? P().moves.order.find(m => S.moves[m].step > 0 && active(S).filter(x => feeds(S, x, m)).length < 3 && c.some(t => feeds(S, t.id, m))) : null; if (thin) return r.pick(c.filter(t => feeds(S, t.id, thin)));      // a question lives from few types: every second new one is for it, so that its chances don't always look the same
    if (unmet.length) return r.pick(unmet); const load = k => { const l = S.open.map(TR.type).filter(t => t && !t.case && t.kind === k); return l.length ? TR.sum(l.map(t => tries(S, t.id))) / l.length : 0; }, lots = c.map(t => 1 + Math.min(NEW().relief_most, load(t.kind) / NEW().relief_puzzles)); let x = r() * TR.sum(lots);
    for (let i = 0; i < c.length; i++) { x -= lots[i]; if (x <= 0) return c[i]; } return c[c.length - 1];
  }
  const unopened = S => live().filter(t => !S.open.includes(t.id) && may(S, t));
  /** The next new type if one is due. */
  C.newType = function (S) {
    if (S.round <= Math.max(...Object.keys(P().first_session.rounds))) return null;
    const all = unopened(S), met = new Set(S.open.map(TR.type).filter(Boolean).map(t => t.kind)), c = all.filter(t => !S.plan.kinds.includes(t.kind) && t.kind !== S.plan.sealed); if (!c.length) return null;
    const every = all.some(t => !met.has(t.kind)) ? NEW().new_type_every_puzzles_until_all_kinds_met : NEW().then_every; return S.sinceNew < every || M.rough(S, S.sinceNew >= 2 * every) ? null : nextOf(S, c, 'new');
  };
  /** *New land*: a type this player has never met, or null if nothing is left. Play it with F.stay, which opens it. */
  C.newLand = function (S) { const c = unopened(S); return c.length ? nextOf(S, c, 'land').id : null; };
  /** An early kind of the draw joins the types in play as soon as its first six are done. */
  const joinDraw = S => { for (const k of M.kinds(S, 'early')) if (!M.closed(S, k) && S.sealed.opened[k] === undefined && !S.open.includes(M.typeOf(k))) { C.open(S, M.typeOf(k)); C.note(S, M.typeOf(k) + ' opens (draw)'); } };
  const firstLook = (S, T, day) => { const t = C.newType(S), step = t && C.puzzle(S, t.id, 'new', T.last, null); if (step) { C.note(S, 'new type ' + t.id); S.plan.fresh = t.id; } return step; };

  /* ---------- which type ---------- */
  const windowOf = (S, n) => S.log.slice(-n);
  function need(S, types) {
    if (blind(S)) return null;
    const w = windowOf(S, 11).flatMap(z => z.types).concat(S.plan.types).map(TR.type).filter(Boolean), n = Math.min(12, S.round); let best = null;
    for (const g in GROUP) {
      const fl = P().floors_per_12_rounds[g] * 1.4 * n / 12, have = w.filter(GROUP[g]).length;
      if (have < fl && types.some(GROUP[g])) { const d = (fl - have) / fl; if (!best || d > best[0]) best = [d, g]; }
    }
    return best && best[1];
  }
  /** A place in which every idea carries a law (Impossible?) is itself the law puzzle of a round. */
  const allLaw = t => TR.places[t.place].ideas.every(i => i.law && !i.law.open);
  /** No wrong door here: as long as the start is protected, where a sure puzzle is meant (the first and the last of a round), and after a bad run. */
  const noDoor = (S, slot) => slot === 'first' || slot === 'last' || S.level.miss >= P().recovery.after_misses_in_a_row || L.hard(S.level) || L.protectedNow(S.level, S.settings.pace);
  /** The types to choose from now. Without sight: every type of that list that was met; as long as there are fewer than five, the next one opens. */
  function inPlay(S) {
    if (!blind(S)) return active(S).map(TR.type).filter(t => may(S, t));
    const all = live().filter(t => may(S, t)), c = all.filter(t => S.open.includes(t.id)); for (const t of all) if (c.length < 5 && !c.includes(t)) { C.open(S, t.id); c.push(t); } return c;
  }
  const AHEAD = [2, 1];      // so many puzzles before the last moment a chance is looked for: at the ends of a round, and in the middle, where the laws are
  /** Returns [type, question]: the question if this puzzle has to be a chance for one. */
  C.pickType = function (S, slot, r, p) {
    const all = inPlay(S), count = {}; for (const k of windowOf(S, 3).flatMap(z => z.kinds).concat(S.plan.kinds)) count[k] = (count[k] || 0) + 1;
    const last = S.plan.types.length ? null : (windowOf(S, 1)[0] || { types: [] }).types.slice(-1)[0];
    const here = t => S.plan.kinds.includes(t.kind) || t.kind === S.plan.sealed, due = Q.owed(S, 0); let c = all.filter(t => (count[t.kind] || 0) < P().mix.same_kind_max_in_4_rounds && !here(t) && (t.id !== last || due.some(m => gives(S, t.id, m, p)))), want = null;
    if (!c.length) c = all.filter(t => !here(t)); if (!c.length) c = all;
    if (S.plan.lawDone || noDoor(S, slot)) { const x = c.filter(t => !allLaw(t)); if (x.length) c = x; }
    const turn = K.turn(S), own = turn === null ? [] : S.open.map(TR.type).filter(t => t && !t.case && t.kind === turn && may(S, t) && !C.fewer(S, t.id) && !(allLaw(t) && (S.plan.lawDone || noDoor(S, slot))));      // a kind that is being helped comes every second round, in any place of it
    if (own.length && r.chance(slot === 'last' ? 1 : slot === 'first' ? 0.33 : 0.5)) return [own.sort((a, b) => tries(S, a.id) - tries(S, b.id))[0], null];
    /* The first puzzles of a new type come before everything else; a question that has waited long enough for its chance goes first, unless this is the last round for them. As long as a type is young, the others of its kind make room for it. */
    const soon = all.map(t => [t, young(S, t.id)]).filter(x => x[1]), first = soon.filter(([t, y]) => y.due && !here(t) && !(allLaw(t) && (S.plan.lawDone || noDoor(S, slot))) && (y.left <= y.needs || !due.length)).sort((a, b) => a[1].left - b[1].left)[0];
    if (first) return [first[0], Q.owed(S, 1).find(m => gives(S, first[0].id, m, p)) || null];
    if (soon.length) { const kinds = soon.map(x => x[0].kind), x = c.filter(t => !kinds.includes(t.kind) || young(S, t.id)); if (x.length) c = x; }
    for (const m of Q.owed(S, slot === 'first' || slot === 'last' ? AHEAD[0] : AHEAD[1])) { const x = c.filter(t => gives(S, t.id, m, p) && !C.fewer(S, t.id)), y = x.filter(t => young(S, t.id)); if (x.length) { c = y.length ? y : x; want = m; break; } }
    const g = need(S, all.filter(t => !C.fewer(S, t.id))), narrowed = g ? c.filter(t => GROUP[g](t) && !C.fewer(S, t.id)) : []; if (narrowed.length) c = narrowed;
    const late = windowOf(S, 3).flatMap(z => z.types), long = t => K.whole.fresh(S) && C.total(S) - seenAt(S, t.id) > P().stuck.whole.look_back ? 4 : 1, w = c.map(t => long(t) * 1 / Math.pow(1 + load(S, t.id), 0.7) * (C.fewer(S, t.id) ? NEW().fewer.lots : 1) * Math.pow(0.5, late.filter(x => x === t.id).length)); let x = r() * TR.sum(w);
    for (let i = 0; i < c.length; i++) { x -= w[i]; if (x <= 0) return [c[i], want]; } return [c[c.length - 1], want];
  };
  /** An ordinary puzzle for a slot. In the second place and the peak it may carry a law. */
  C.practice = function (S, slot, p, day, type, law) {
    const r = rnd(S, slot), [t, want] = type ? [TR.type(type), null] : C.pickType(S, slot, r, p);
    if (law === undefined && !want && (slot === 'second' || slot === 'peak') && !S.plan.lawDone && !noDoor(S, slot)) {
      const has = t.laws.filter(x => TR.places[t.place].ideas.some(i => i.law && i.law.id === x && !i.law.open)); law = N.pick(S, has, TR.hillOf(t.id), day, r);
    }
    return C.puzzle(S, t.id, slot, p, law || null, null, want);
  };

  /* ---------- everyday cases ---------- */
  /** The stories that may be told now: one that tells a sealed thought waits until that kind has been counted. */
  const stories = S => forms().flatMap(t => TR.trained(t.place).map(i => ({ t, i }))).filter(x => !M.waits(S, (TR.sealedTwins || {})[x.i.id])), heard = (S, x) => S.casesMet[x.i.id] || { n: 0, at: -99 };
  /** Those of them that could be a place of this line. One the player has met lately isn't told again, however it went: some laws have two or three stories only. */
  const telling = (S, law, all) => all.filter(c => c.i.law && c.i.law.id === law && !c.i.law.open && (!heard(S, c).n || S.round - heard(S, c).at >= P().case.again_after_rounds) && !(S.lines[law] && (S.lines[law].stops['life:' + c.i.setting] || S.lines[law].found['life:' + c.i.setting])));
  C.pickCase = function (S, day, law) {
    if (S.caseDay.day !== day) S.caseDay = { day, n: 0 };
    const all = stories(S); if (!all.length) return null;
    const r = rnd(S, 'case'), seen = x => heard(S, x), share = P().case ? { bet: 0.4, objection: 0.4, settle: 0.2 } : {}, tells = x => telling(S, x, all);
    const wait = N.waiting(S).find(x => tells(x).length && !N.inLife(S.lines[x]) && !thirdPlaces(S, x).length), named = Object.keys(S.lines).filter(x => S.lines[x].named && S.lines[x].named.day !== day);
    const kept = law || wait ? null : C.story(S, all); if (kept) return kept;      // every sixth case is one that is kept back, or its partner; only a line that waits for a case goes before it
    law = law || wait || (named.length && r.chance(P().lines.cases_for_named_lines) ? N.pick(S, named.filter(x => tells(x).length), 'life:', day, r) : null);
    let c = law ? tells(law) : []; if (!c.length) c = all.filter(x => !(x.i.law && x.i.law.open));
    { const near = x => ((TR.cases.twins || {})[x.i.id] || []).some(t => S.casesMet[t] && S.round - S.casesMet[t].at < P().case.again_after_rounds), plain = x => !(x.i.law && x.i.law.open), rested = x => S.round - seen(x).at >= P().case.again_after_rounds; c = [c.filter(x => !near(x) && rested(x)), all.filter(x => plain(x) && !near(x) && rested(x)), all.filter(x => plain(x) && rested(x)), c].find(l => l.length); }      // a story, and the same thought in another story, waits; a line waits rather than telling it again too soon
    /* The last story that could still be the partner of one that is kept back isn't told as long as there is another. */
    { const lawOf = i => i.law && !i.law.open && i.law.id, fresh = x => !S.casesMet[x.i.id], last = x => { const l = lawOf(x.i); return l && fresh(x) && TR.places[x.t.place].ideas.some(i => M.kept(i) && lawOf(i) === l && !S.pieces[pairKey(x.t, i)]) && all.filter(y => y.t.id === x.t.id && lawOf(y.i) === l && fresh(y)).length === 1; }, keep = c.filter(x => !last(x)); if (keep.length && !law) c = keep; }
    const recent = windowOf(S, 4).flatMap(z => z.types), low = Math.min(...c.map(x => seen(x).n)); c = c.filter(x => seen(x).n === low);
    const pick = c.map(x => [(recent.includes(x.t.id) ? 1 : 0) - share[x.t.id] + r() * 0.8 + seen(x).at / 1e6, x]).sort((a, b) => a[0] - b[0])[0][1];
    const item = TR.make(pick.t.id, pick.i.id, 1, r.int(2 ** 31)); if (!item) return null;
    S.caseDay.n++; if (S.round >= P().case.held_settings_from_round) S.partner.told++; C.note(S, 'case ' + pick.i.id); return { what: 'puzzle', type: pick.t.id, recipe: item.recipe, role: 'case', slot: 'case', p: null, law: item.law ? item.law.id : null, expected: null };
  };
  const scriptCase = (S, name) => {
    const [form, id] = { few: ['bet', 'recipes'], key: [null, 'ticket'], order: ['bet', 'voucher'] }[name], f = form || ['settle', 'objection', 'bet'].find(x => TR.places[x] && TR.places[x].script[id]);
    const item = f && TR.places[f] ? TR.scripted(f, id) : null; return item ? { what: 'puzzle', type: f, recipe: item.recipe, role: 'case', slot: 'script', p: null, law: item.law ? item.law.id : null, expected: null } : null;
  };

  /* ---------- what is kept back (docs/dev/CONTRACTS-M4.md §8) ---------- */
  /* Ideas that no place shows, in the kinds outside the draw, and stories in settings no other story plays in. Each comes once, without a word, and moves nothing; no round is longer for it.
     Alone it would say little: was it hard because it was new, or because it is hard? So each has a partner: the same type, the same height, the same place of a round, but an idea this player has met there before. For a story: another one with the same thought in the same form that this player hasn't heard, in a setting that is practised.
     The partner is ordinary practice. Which of the two comes first is drawn, and so is the partner: what was missed comes back sooner in practice, so the idea met least would be a hard one more often than not.
       S.pieces   { 'type/idea': round }: what was shown; a story stands there as 'form/id'
       S.partner  { idea, story: the pair of which one half is still to come, or null: { key, type, idea, level, next: 'new' | 'known', from }, start: round in which the last pair of ideas began, last, at: round of the last half of ideas, of stories, told: cases since the last pair of stories began }
     Both halves carry the key of the pair: step.pair, row.pair. */
  const met = (S, t, i) => (place(S, t.place).met[i.id] || {}).n || 0, hidden = i => !!(i.law && !i.law.open), pairKey = (t, i) => t.id + '/' + i.id;
  /** What this player knows in a type at this height: met before more than once, but not a moment ago. Nothing that hides a law, nothing that is no puzzle any more. */
  const knows = (S, t, lv) => C.ideasLeft(S, t.place).filter(i => met(S, t, i) >= P().held_pieces.known_met && !hidden(i) && lv >= i.lv[0] && lv <= i.lv[1] && C.total(S) - place(S, t.place).met[i.id].at >= P().held_pieces.known_rests_puzzles);
  /** One half of a pair that has waited too long is given up; what wasn't shown can come in another pair. */
  const open = (S, what) => { const o = S.partner[what], t = o && TR.type(o.type); if (o && (!t || t.status !== 'live' || !t.case && (!may(S, t) || C.fewer(S, t.id)) || S.round - o.from > P().held_pieces.half_waits_rounds)) S.partner[what] = null; return S.partner[what]; };
  /** The half that comes now, as a step. what: 'new', the one that is kept back · 'known', its partner. */
  const half = (S, t, what, key, item, more) => {
    S.recent = (S.recent || []).concat(lookOf(item)).slice(-400); if (what === 'new') S.pieces[key] = S.round; C.note(S, `pair ${key}: ${what === 'new' ? 'kept back' : item.idea}, level ${item.level}`);
    return Object.assign({ what: 'puzzle', type: t.id, recipe: item.recipe, law: null, expected: null, pair: key }, what === 'new' ? { look: lookOf(item) } : {}, more);
  };
  /** The second place of a round: an idea that is kept back, or its partner; null if none is due or none fits. It waits like everything new when a run was bad. */
  C.piece = function (S, T) {
    const H = P().held_pieces, s = S.partner; if (S.round < H.from_round || S.round - s.last < H.apart || M.rough(S)) return null;
    const r = rnd(S, 'piece'), here = windowOf(S, 3).flatMap(z => z.kinds).concat(S.plan.kinds), room = t => !S.plan.kinds.includes(t.kind) && here.filter(k => k === t.kind).length < P().mix.same_kind_max_in_4_rounds; let o = open(S, 'idea');
    if (!o) {
      if (S.round - s.start < H.every) return null;
      const c = S.open.map(TR.type).filter(t => t && !t.case && t.status === 'live' && !P().draw.list.includes(t.kind) && may(S, t) && !C.fewer(S, t.id) && place(S, t.place).n >= H.after_own_tries && room(t)).flatMap(t => { const lv = heightOf(S, t.id, T.second); return TR.places[t.place].ideas.filter(i => i.held && !i.spare && !S.pieces[pairKey(t, i)] && lv >= i.lv[0] - H.heights_beside && lv <= i.lv[1] + H.heights_beside).map(i => ({ key: pairKey(t, i), type: t.id, idea: i.id, level: TR.clamp(lv, i.lv[0], i.lv[1]) })); }).filter(x => knows(S, TR.type(x.type), x.level).length);
      if (!c.length) return null; o = Object.assign(r.pick(c), { next: r.chance(0.5) ? 'new' : 'known', from: S.round });
    }
    const t = TR.type(o.type); if (!TR.places[t.place].ideas.some(i => i.id === o.idea)) { s.idea = null; return null; }      // an update has taken the idea out: the pair is over
    if (!room(t)) return null; const c = o.next === 'known' ? knows(S, t, o.level) : [], id = o.next === 'new' ? o.idea : c.length ? r.pick(c).id : null, item = id && make(S, t.id, id, o.level, r); if (!item || item.level !== o.level) return null;
    const first = !s.idea; s.idea = first ? Object.assign({}, o, { next: o.next === 'new' ? 'known' : 'new' }) : null; s.last = S.round; if (first) s.start = S.round;
    return half(S, t, o.next, o.key, item, Object.assign({ role: o.next === 'new' ? 'piece' : 'practice', slot: 'second', p: T.second, exp: +L.expected(S.level, t.id, L.difficulty(item)).toFixed(3) }, o.next === 'known' ? { dry: false, met: met(S, t, { id }) } : { guided: C.guides(S, t.id, id, item).some(g => g[0] !== 'controls') }));      // guided: the app explains a new sign right before it, and never before the partner
  };
  /** How often this player has met a thought so far, in puzzles and in stories. */
  C.lawMet = (S, law) => TR.registry.reduce((n, t) => { const of = i => i.law && i.law.id === law; return n + (t.case ? TR.sum(TR.trained(t.place).filter(of).map(i => (S.casesMet[i.id] || { n: 0 }).n)) : TR.places[t.place] && S.places[t.place] ? TR.sum(TR.trained(t.place).filter(of).map(i => met(S, t, i))) : 0); }, 0);
  /** Every sixth case: a story in a setting that is kept back, or its partner. all: the stories that may be told now. Null if none is due or none fits. Not a thought that is in this round already: "Where?" would have two right answers. */
  C.story = function (S, all) {
    const A = P().case, H = P().held_pieces, s = S.partner; if (S.round < A.held_settings_from_round || S.round - s.at < H.apart) return null; let o = open(S, 'story');
    const r = rnd(S, 'story'), here = S.plan.items.map(i => i.law), near = i => ((TR.cases.twins || {})[i.id] || []).some(x => S.casesMet[x] && S.round - S.casesMet[x].at < A.again_after_rounds), like = (form, law) => all.filter(x => x.t.id === form && hidden(x.i) && x.i.law.id === law && !S.casesMet[x.i.id] && !near(x.i)).map(x => x.i);
    if (!o) {
      if (s.told < A.held_settings_every - 1) return null; const c = forms().flatMap(t => TR.places[t.place].ideas.filter(i => M.kept(i) && hidden(i) && !S.pieces[pairKey(t, i)] && !here.includes(i.law.id) && like(t.id, i.law.id).length && C.lawMet(S, i.law.id) >= A.held_settings_after_meetings).map(i => ({ key: pairKey(t, i), type: t.id, idea: i.id, level: 1 })));
      if (!c.length) return null;      // the one with the fewest partners left comes first: it would be the first to have none
      const left = x => like(x.type, TR.places[TR.type(x.type).place].ideas.find(i => i.id === x.idea).law.id).length, low = Math.min(...c.map(left)); o = Object.assign(r.pick(c.filter(x => left(x) === low)), { next: r.chance(0.5) ? 'new' : 'known', from: S.round });
    }
    const t = TR.type(o.type), idea = TR.places[t.place].ideas.find(i => i.id === o.idea); if (!idea) { s.story = null; return null; } if (here.includes(idea.law.id)) return null;
    const c = o.next === 'known' ? like(t.id, idea.law.id) : [], id = o.next === 'new' ? o.idea : c.length ? r.pick(c).id : null, item = id && TR.make(t.id, id, 1, r.int(2 ** 31)); if (!item) return null;
    const first = !s.story; s.story = first ? Object.assign({}, o, { next: o.next === 'new' ? 'known' : 'new' }) : null; s.at = S.round; s.told = first ? 0 : s.told + 1; S.caseDay.n++;
    return half(S, t, o.next, o.key, item, Object.assign({ slot: 'case', p: null }, o.next === 'new' ? { role: 'keptcase' } : { role: 'case', law: item.law ? item.law.id : null }));
  };

  /* ---------- a round ---------- */
  /** Plans the next round and fills its first slot. */
  C.start = function (S, day) {
    S.round++; joinDraw(S); const A = P(), script = A.first_session.rounds[S.round];
    S.plan = { round: S.round, day, slots: [], i: 0, kinds: [], types: [], sealed: null, pair: false, secs: 0, lawDone: 0, asked: 0, items: [], step: null };
    const slots = S.plan.slots, pair = script ? null : M.pair(S, day); if (pair) S.plan.sealed = pair.kind;      // its kind isn't practised in the same round, not before the pair either
    if (script) for (const e of script) slots.push(e[0] === 'case' ? { what: 'script-case', law: e[1] } : e[0] === 'line' ? { what: 'line', law: e[1] } : M.sees(S, e[0]) ? { what: 'script', e } : { what: 'more' });
    else { slots.push({ what: 'first' }, { what: 'second' }); if (S.round >= A.first_session.own_cases_from_round && !(S.caseDay.day === day && S.caseDay.n >= A.case.per_day)) slots.push({ what: 'case' }); }
    if (S.round > 2 && slots.length < 2) slots.push({ what: 'more' });
    /* The shape is planned here, by the middle times of the types and this player's own pace, so that the number of dots stays. As many hard ones as there is time for; if there is time for none, the second place gives one whenever nothing else is due there: who reads slowly needs them no less. */
    const n = slots.filter(s => ['script', 'first', 'second', 'more'].includes(s.what)).length, wide = K.whole.hard(S), time = TR.sum(slots.map(s => s.what === 'line' ? A.lines.question_seconds : middle(S, s.what === 'case' || s.what === 'script-case'))) + (pair ? middle(S) : 0); let hard = 0;
    if (S.round > 2) while (n + hard < A.round.puzzles_max - 1 && (time + hard * middle(S) + A.round.peak_seconds * (S.speed || 1) < A.round.seconds || wide && !hard)) { slots.push({ what: 'peak' }); hard++; }
    if (!script && !hard) slots[1].peak = true;
    if (S.round !== 1 && !(S.round === 2 && n >= 3)) slots.push({ what: 'last' });
    C.fill(S, day); return S.plan;
  };
  /** How long a puzzle or a case takes this player, by the middle times of the types in play. */
  const middle = (S, life) => { const l = life ? forms() : active(S).map(TR.type); return (l.length ? TR.sum(l.map(t => t.secs[1])) / l.length : 60) * (S.speed || 1) + 12; };
  /** Fills the slot that is due. A slot with nothing to give is dropped with its dot. */
  C.fill = function (S, day) {
    L.renew(S); M.clock(S, day); const A = P(), plan = S.plan, T = targets(S); plan.day = day;
    while (plan.i < plan.slots.length) {
      const s = plan.slots[plan.i], script = A.first_session.rounds[S.round], late = script && ['more', 'peak'].includes(s.what) && !script.some(e => e[1] === 'new') ? lesson(S) : null; let step = null; plan.laws = plan.lawDone;
      if (late) step = { what: 'lesson', move: late };      // whoever missed the first lesson in round 4, the only free one before round 9, gets it in one of the script's rounds without a new kind
      else if (s.what === 'script') step = scripted(S, s.e);
      else if (s.what === 'script-case') step = scriptCase(S, s.law);
      else if (s.what === 'line') { const l = S.lines[s.law]; if (l && !l.named && Object.keys(l.found).length >= A.lines.places_to_find) step = { what: 'line', law: s.law }; }
      else if (s.what === 'first') step = C.first(S, T, day);
      else if (s.what === 'second') step = C.second(S, T, day, s.peak);
      else if (s.what === 'sealed') step = M.pair(S, day, true);
      else if (s.what === 'case') { if (!plan.pair || plan.secs + 130 * (S.speed || 1) < A.round.seconds * 1.2) step = C.pickCase(S, day); }      // a sealed pair takes long: then the case waits for the next round
      else if (s.what === 'more') step = putOff(S) || C.practice(S, 'second', L.hard(S.level) ? T.last : T.second, day);
      else if (s.what === 'peak') step = L.hard(S.level) ? C.practice(S, 'second', T.last, day) : C.practice(S, 'peak', T.peak, day);      // no hard one in a bad run: an easy one instead
      else if (s.what === 'last') step = C.last(S, T, day);
      if (step) { if (step.what === 'puzzle' && !TR.type(step.type).case && !S.open.includes(step.type)) C.open(S, step.type); plan.step = step; return step; }
      plan.slots.splice(plan.i, 1);
    }
    plan.step = null; return null;
  };
  /** Harder or Easier was tapped while the next puzzle waits on the card: the same place gives another one for the new pace. What has been begun, a rematch and a case stay as they are. Returns true if the puzzle is another one now. */
  C.again = function (S) {
    const plan = S.plan, s = plan && plan.step, T = targets(S); if (!s || S.now || s.what !== 'puzzle' || s.role !== 'practice' || s.rematch || s.pair) return false;
    const slot = plan.slots[plan.i], laws = plan.lawDone; if (s.slot === 'script' && slot.what !== 'script') return false; plan.lawDone = plan.laws || 0; const p = s.slot === 'new' ? T.last : T[s.slot], shut = noDoor(S, s.slot), step = slot.what === 'script' ? scripted(S, slot.e) : shut && allLaw(TR.type(s.type)) ? C.practice(S, s.slot, p, plan.day) : C.puzzle(S, s.type, s.slot, p, shut ? null : s.law, s.role, s.want);
    if (!step) { plan.lawDone = laws; return false; } plan.step = step; return step.recipe !== s.recipe;
  };
  const hides = x => TR.places[TR.type(x.type).place].ideas.some(i => i.id === x.idea && i.law && !i.law.open);      // a sister with a wrong door is no sure puzzle
  C.first = function (S, T, day) {
    if (!lesson(S) && taken(S, day)) { const step = firstLook(S, T, day); if (step) return step; }
    const i = S.rematch.findIndex(x => S.round - x.round >= 2 && TR.type(x.type) && may(S, TR.type(x.type)) && !C.fewer(S, x.type) && TR.trained(TR.type(x.type).place).some(q => q.id === x.idea) && !S.plan.kinds.includes(TR.type(x.type).kind) && !hides(x) && L.chance(S.level, x.type, L.difficulty({ level: x.level })) >= P().recovery.rematch_from);
    if (i >= 0 && !(windowOf(S, 1)[0] || {}).rematch && !Q.owed(S, 0).length) {
      const x = S.rematch[i], item = make(S, x.type, x.idea, x.level, rnd(S, 'rematch'));
      if (item) { S.rematch.splice(i, 1); C.note(S, 'rematch ' + x.type + ' ' + x.idea); if (item.law && !item.law.open) S.plan.lawDone++; return { what: 'puzzle', type: x.type, recipe: item.recipe, role: 'practice', slot: 'first', p: 0.8, exp: +chanceOf(S, x.type, item).toFixed(3), law: item.law && !item.law.open ? item.law.id : null, expected: item.law && !item.law.open ? +chanceOf(S, x.type, item).toFixed(3) : null, rematch: true }; }
    }
    return C.practice(S, 'first', T.first, day);
  };
  /** The lesson that comes now, never in a round in which a new kind has opened: one explanation is enough. C.lessonsBuilt: how many of the three the screens can show (js/ui/lesson.js says so). */
  const lesson = S => { const m = S.plan.fresh ? null : Q.due(S); return m && P().moves.order.indexOf(m) < C.lessonsBuilt ? m : null; };
  C.lessonsBuilt = 1;
  /** Can this type show the law at this player's level? C.idea looks down as far as it goes, and one level up. */
  const reach = (S, t, law) => { const lv = L.levelFor(S.level, t.id, L.target(S.level, targets(S).second, targets(S), S.settings.pace), S.settings.pace === 'harder'); return TR.trained(t.place).some(i => i.law && i.law.id === law && !i.law.open && lv >= i.lv[0] - 1); };
  /** The types that can be the third place of a dotted line now. */
  const thirdPlaces = (S, law) => live().filter(t => S.open.includes(t.id) && may(S, t) && t.laws.includes(law) && !S.lines[law].found[TR.hillOf(t.id)] && reach(S, t, law));
  /** Can this line get its third place now, from a type or, if neither of its two is a story, from a story? Two places are joined only then (js/engine/lines.js), and only then a card or a sheet promises the third. */
  C.hasThird = (S, law) => thirdPlaces(S, law).length > 0 || !N.inLife(S.lines[law]) && telling(S, law, stories(S)).length > 0;
  /** A dotted line that waits, and a type that can be its third place: [law, type] or null. */
  function third(S) {
    if (S.plan.lawDone || L.protectedNow(S.level, S.settings.pace) || L.hard(S.level) || S.level.miss >= 2) return null;
    for (const law of N.waiting(S)) {
      if (S.round - S.lines[law].dotted > 2 * P().lines.third_place_within_rounds && S.round % 3) continue;      // one that waits long doesn't keep the others from the second place
      const all = thirdPlaces(S, law).filter(t => !S.plan.kinds.includes(t.kind)), liked = all.filter(t => !C.fewer(S, t.id)), c = liked.length || S.round - S.lines[law].dotted <= P().lines.third_place_within_rounds ? liked : all;      // a type the player wants fewer of only if a line has waited and nothing else can be its third place
      if (c.length) return [law, c.sort((a, b) => tries(S, a.id) - tries(S, b.id))[0].id];
    }
    return null;
  }
  /** Something else than a lesson has the second place of this round: then a new type opens the round. */
  const taken = (S, day) => !!(N.ready(S, S.round).length || third(S) || M.pair(S, day));
  /** What fills the second place, in this order: a lesson, the question about a line, what the script has put off, the third place of a dotted line, a sealed pair (the controls it needs come right before it), a new type, an idea that is kept back or its partner, the floor this player is furthest behind on, what was practised least. peak: the round has no time for a hard one later, so an ordinary puzzle here is the hard one. */
  C.second = function (S, T, day, peak) {
    const move = lesson(S); if (move) return { what: 'lesson', move };
    const ready = N.ready(S, S.round); if (ready.length) return { what: 'line', law: ready[0] }; const waited = putOff(S); if (waited) return waited;
    const x = third(S), step = x && C.practice(S, 'second', T.second, day, x[1], x[0]); if (step) { C.note(S, 'third place of ' + x[0]); return step; }
    const pair = M.pair(S, day), guides = pair ? guidesOf(S, pair) : [], next = S.plan.slots[S.plan.i + 1];
    if (guides.length) {
      const type = pair.list[0].type; if (!next || next.what !== 'sealed') S.plan.slots.splice(S.plan.i + 1, 0, { what: 'sealed' });
      for (const name of guides) if (name !== 'controls') delete S.seen[C.seenKey(type, name)];      // shown again, whoever has seen them: the screens skip what is marked as seen
      return { what: 'controls', type, guides, kind: pair.kind, part: pair.part };
    }
    return pair || firstLook(S, T, day) || C.piece(S, T) || (peak && !L.hard(S.level) ? C.practice(S, 'peak', T.peak, day) : C.practice(S, 'second', T.second, day));
  };
  /** A good end. As long as the early kinds of the draw are practised, two rounds in three end with the one that has had the fewest puzzles, unless a question has waited long enough for its chance. One that falls behind eighteen puzzles by round 84 comes in any round. */
  C.last = function (S, T, day) {
    const D = P().draw, [n, of] = D.early_ends_a_round, had = k => tries(S, M.typeOf(k)); if (S.round > D.early_until_round || K.turn(S) !== null) return C.practice(S, 'last', T.last, day);
    const near = windowOf(S, 3).flatMap(z => z.kinds), c = M.kinds(S, 'early').filter(k => S.open.includes(M.typeOf(k)) && may(S, TR.type(M.typeOf(k))) && !S.plan.kinds.includes(k) && k !== S.plan.sealed && !C.fewer(S, M.typeOf(k)) && near.filter(q => q === k).length < P().mix.same_kind_max_in_4_rounds);
    const behind = k => { const from = (S.sealed.done[k] || []).reduce((r, x) => x.part === 'before' ? x.round : r, S.round); return had(k) + (owed ? 2 : 0) < 18 * (S.round - from) / Math.max(1, D.early_until_round - from); }, owed = Q.owed(S, 0).length > 0, take = S.round % of < n && !owed ? c : c.filter(behind);
    return C.practice(S, 'last', T.last, day, take.length ? M.typeOf(take.sort((a, b) => had(a) - had(b))[0]) : undefined);
  };

  /** Tells the composer that the step is over. `r` is the result of the item screen; null for a line, a lesson, the controls and a sealed pair. Returns { found, move }: a place on a line, and what TR.moves.first said if it was called here. */
  C.left = function (S, step, item, r, day) {
    const plan = S.plan, out = { found: null, move: null }; plan.day = day;
    if (r) {
      out.move = Q.first(S, step, item, r, day); if (r.asked) plan.asked++;
      const t = TR.type(step.type), key = t.case ? 'life:' + item.setting : TR.hillOf(t.id);
      plan.types.push(step.type); if (!t.case) plan.kinds.push(t.kind); plan.secs += secs(S, t) + 12;
      plan.items.push({ recipe: item.recipe, type: step.type, key, solved: r.solved, first: r.first, one: r.first, skipped: r.skipped, rematch: !!step.rematch, law: item.law && item.law.id, ask: null }); const kept = step.role === 'keptcase'; if (kept) plan.items[plan.items.length - 1].kept = true;      // a story that is kept back is no place on a line, and none that is asked for
      if (t.case && !kept) { const c = S.casesMet[item.idea.replace(/^_/, '')] || { n: 0 }; S.casesMet[item.idea.replace(/^_/, '')] = { n: c.n + 1, at: S.round }; }
      out.found = r.fits || kept ? null : N.met(S, item, key, S.round, r.solved || r.tries > 1, !!r.first);
      if (step.type === 'bet') plan.items[plan.items.length - 1].first = false;      // one of two is right by luck: a bet can be a stop, but never a filled one
      if (out.found === 'stop?' && (!r.solved || r.helped)) out.found = null;      // solved with help: met, but never a stop
      if (out.found === 'stop?') plan.items[plan.items.length - 1].ask = item.law.id;
    } else if (step.what === 'sealed') { plan.sealed = step.kind; plan.pair = true; plan.secs += TR.sum(step.list.map(x => secs(S, TR.type(x.type)) + 4)); }
    else if (step.what === 'controls') { for (const name of step.guides) S.seen[C.seenKey(step.type, name)] = 1; if (step.part) (S.sealed.shown = S.sealed.shown || {})[step.kind + ' ' + step.part] = S.round; plan.secs += P().answer_seconds.controls * step.guides.length; }
    else plan.secs += step.what === 'line' ? P().lines.question_seconds : P().moves.lesson_seconds;
    plan.i++; plan.step = null; return out;
  };
  /** The end of a round: the log, dotted lines, one more round for the goal of the week. Returns { joined, where } for the card. */
  C.finish = function (S, day) {
    if (day === undefined) day = S.plan.day; if (day !== undefined) M.round(S, day); const plan = S.plan, joined = N.join(S, S.round), ask = P().questions; S.rounds++; C.rest(S); Q.waited(S);
    S.log = S.log.concat(Object.assign({ round: S.round, kinds: plan.kinds, types: plan.types, rematch: plan.items.some(i => i.rematch) }, M.bad(S) ? { hard: true } : {})).slice(-14);
    let where = null; const asks = plan.items.find(i => i.ask), it = asks && !plan.items.some(i => i.kept && i.law === asks.ask) ? asks : null, named = Object.keys(S.lines).filter(x => S.lines[x].named && S.lines[x].named.round < S.round), r = rnd(S, 'where');
    if (!L.hard(S.level) && plan.asked < ask.per_round && plan.items.length > 1) {
      if (it) where = { law: it.ask, key: it.key, recipe: it.recipe };
      else if (named.length && S.round > 9 && !plan.items.some(i => i.law) && r.chance(0.12)) where = { law: r.pick(named), key: null, recipe: null };
    }
    return { joined, where };
  };

  /* ---------- the one notice of a card ---------- */
  /** What this card should say, or null. Ask after C.finish and before C.start, show it, then call C.told. One at a time, in this order; what doesn't get its turn comes back on the next card.
        { what: 'opens', kinds, late, first } kinds of the draw that can be played from the next round on; first: the first late ones, a scene of its own
        { what: 'solutions', kind }           both sixes are done, TR.measure.set(S, kind) has the twelve
        { what: 'yours', move }               a question became the player's own
        { what: 'goal', rounds, goal }        the goal of this week is reached
        { what: 'stuck', … }                  as TR.stuck.look gives it: a kind that has been tough lately
        { what: 'still', … }                  as TR.stuck.whole.look gives it: the whole level is about where it was 400 puzzles ago, or a height or more above that
      After a hard round only the first two. */
  C.notice = function (S, day) {
    const said = S.told, list = P().draw.list, stuck = K.look(S, day), whole = K.whole.look(S, day), hard = L.hard(S.level);
    for (const side of ['early', 'late']) { const kinds = M.kinds(S, side).filter(k => !said['opens:' + k] && S.sealed.opened[k] === undefined && !M.closed(S, k, S.round + 1)); if (kinds.length) return { what: 'opens', kinds, late: side === 'late', first: side === 'late' && !M.kinds(S, side).some(k => said['opens:' + k]) }; }
    const done = list.find(k => !said['solutions:' + k] && M.set(S, k)); if (done !== undefined) return { what: 'solutions', kind: done };
    if (hard) return null; const own = P().moves.order.find(m => S.moves[m].own !== null && !said['yours:' + m]); if (own) return { what: 'yours', move: own };
    const rounds = M.rounds(S, day); if (S.goal && rounds >= S.goal && said.goal !== S.week.id) return { what: 'goal', rounds, goal: S.goal };
    return stuck ? Object.assign({ what: 'stuck' }, stuck) : whole ? Object.assign({ what: 'still' }, whole) : null;
  };
  /** The card has shown it. */
  C.told = function (S, n) {
    if (!n) return; if (n.what === 'opens') for (const k of n.kinds) S.told['opens:' + k] = S.round; else if (n.what === 'solutions') S.told['solutions:' + n.kind] = S.round;
    else if (n.what === 'yours') S.told['yours:' + n.move] = S.round; else if (n.what === 'goal') S.told.goal = S.week.id; else if (n.what === 'stuck') K.told(S, n); else if (n.what === 'still') K.whole.told(S, n);
  };
})();
