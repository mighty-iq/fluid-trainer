/* The draw, the sealed puzzles, when a visitor comes, the rounds of a week (docs/dev/CONTRACTS-LOOP.md §3, PLAN §9.2 and §9.3). Nothing in here moves a level.
     S.sealed    { on, band, level, order: { kind: [sixteen numbers: the first six, the second six, four spare ones] }, done: { kind: [{ n, ok, part, round, passed? }] }, last, seenPage, opened: { kind: round }, off }
                 off: how far the last ten first tries were from what was expected; kept only until the band is chosen
     S.visitors  { done: { id: { round, marks, played, of, knew, stopped, test? } }, now: { id, marks } | null, last, notToday }
   Without data/sealed.js, or without a visitor, everything answers with nothing and no kind is closed. */
(function () {
  'use strict';
  const TR = globalThis.TR, P = () => TR.params, D = () => P().draw, V = () => P().visitors, M = TR.measure = {};

  /* ---------- what may be trained ---------- */
  /** The ideas of a place that may be trained. */
  TR.trained = place => TR.places[place].ideas.filter(i => !i.held);
  /** May this puzzle be played outside the measuring? Not a held-back idea, not the guided puzzle of one, not a visitor. */
  M.free = item => {
    const p = item && TR.places[item.place]; if (!p || p.visitor) return false;
    const id = String(item.idea).replace(/^_first_/, ''), i = p.ideas.find(x => x.id === id); return !(i && i.held);
  };
  /** Without sight, when the player asked for it: only what stands in the list (data/live.json "unseen"), visitors too. */
  M.sees = (S, id) => !S.settings.unseen || !(TR.unseen && TR.unseen.length) || TR.unseen.includes(id);

  /* ---------- the draw ---------- */
  /** The finished puzzles of a kind, or null: { type, bands: [[{ part, recipe, idea, few } × 16] × 3] }. */
  const set = kind => { const k = TR.sealed && TR.sealed.kinds && TR.sealed.kinds[kind]; return k && k.bands && k.bands.length === D().bands && TR.type(k.type) ? k : null; };
  const count = (S, kind, part) => (S.sealed.done[kind] || []).filter(x => x.part === part).length;
  const left = (S, kind, part) => D()[part] - count(S, kind, part);
  /** The side this kind was drawn for: 'early' or 'late'; null for every other kind, and for a player who isn't in the draw. */
  M.side = (S, kind) => { if (!S.sealed.on) return null; const at = S.draws.kinds.indexOf(D().list.indexOf(kind)); return at < 0 ? null : at < D().early ? 'early' : 'late'; };
  /** The kinds of one side that this build has puzzles for, in the order of the draw. */
  M.kinds = (S, side) => S.sealed.on ? S.draws.kinds.map(i => D().list[i]).filter(k => M.side(S, k) === side && set(k)) : [];
  /** The type of a kind that takes part in the draw. */
  M.typeOf = kind => { const k = set(kind); return k && k.type; };
  /** A closed kind isn't dealt anywhere: an early one until its first six are done, a late one until round 120 too. Opened by hand it is open. */
  M.closed = (S, kind, round) => {
    const side = M.side(S, kind); if (!side || S.sealed.opened[kind] !== undefined || !set(kind)) return false;
    return left(S, kind, 'before') > 0 || (side === 'late' && (round === undefined ? S.round : round) < D().late_open_from_round);
  };
  /** The player opens a closed kind by hand. For the count it stays on its side. Returns the type that can be played now. */
  M.openKind = (S, kind) => { if (!M.closed(S, kind)) return null; S.sealed.opened[kind] = S.round; return set(kind).type; };

  /** An order for sixteen puzzles: the first six and the second six hold three with few steps and three with many, at most three of one idea, and are about equally hard. The rest is spare. */
  M.order = (list, r) => {
    const d = D(), all = list.map((_, n) => n), hard = x => TR.sum(x.map(n => list[n].part ? TR.level.difficulty(list[n].part) : 0)) / x.length; let best = null;
    const six = (pool, of) => {
      const half = of >> 1, x = r.shuffle(pool.filter(n => list[n].few)).slice(0, half).concat(r.shuffle(pool.filter(n => !list[n].few)).slice(0, of - half)), c = {};
      for (const n of x) c[list[n].idea] = (c[list[n].idea] || 0) + 1; return x.length === of && Object.values(c).every(v => v <= half) ? r.shuffle(x) : null;
    };
    for (let t = 0; t < 300; t++) {
      const a = six(all, d.before), b = a && six(all.filter(n => !a.includes(n)), d.after); if (!b) continue;
      const off = Math.abs(hard(a) - hard(b)); if (!best || off < best[0]) best = [off, a, b]; if (off < 0.1) break;
    }
    if (!best) { const x = r.shuffle(all); best = [0, x.slice(0, d.before), x.slice(d.before, d.before + d.after)]; }
    return best[1].concat(best[2], r.shuffle(all.filter(n => !best[1].includes(n) && !best[2].includes(n))));
  };
  /** One first try of a practice puzzle that hides no law: how far off was the level? */
  M.tried = (S, ok, expected) => { const s = S.sealed; if (s.on && s.band === null) s.off = (s.off || []).concat(+((ok ? 1 : 0) - expected).toFixed(2)).slice(-10); };
  /** Chooses the band once, for all six kinds, before and after, as soon as the level can be trusted. Until then no sealed puzzle comes. */
  const band = S => {
    const s = S.sealed, d = D(); if (s.band !== null) return true;
    if (S.round < d.early_from_round || S.puzzles < d.band_after_puzzles || (s.off || []).length < 10 || Math.abs(TR.sum(s.off)) >= d.band_when_surprise_below) return false;
    const want = S.level.G - TR.logit(d.right_at_start), r = TR.rng(S.player + ':' + S.draws.seed + ':sealed'); s.level = +S.level.G.toFixed(2); delete s.off;
    s.band = d.at.map((b, i) => [Math.abs(b - want), i]).sort((a, b) => a[0] - b[0])[0][1];
    for (const k of d.list) if (set(k)) s.order[k] = M.order(set(k).bands[s.band], r);
    return true;
  };
  /** Whose pair is next, whenever it comes: { kind, part } or null. First the early kinds, one after the other. From the window on every kind once before any comes twice. The late kinds once more from round 204. */
  M.next = S => {
    const d = D(), can = k => M.sees(S, set(k).type), early = M.kinds(S, 'early').filter(can), late = M.kinds(S, 'late').filter(can), first = early.find(k => left(S, k, 'before') > 0);
    if (first !== undefined) return S.round >= d.early_from_round ? { kind: first, part: 'before' } : null;
    const open = (list, part) => list.map(k => ({ kind: k, part, left: left(S, k, part) })).filter(x => x.left > 0); let c = [];
    if (S.round >= d.window[0]) c = open(early, 'after').concat(open(late, 'before'));
    if (!c.length && S.round >= d.late_again_from_round) c = open(late, 'after');
    const lot = x => TR.hash(S.player + ':' + S.draws.seed + ':' + x.left + ':' + x.kind), x = c.sort((a, b) => b.left - a.left || lot(a) - lot(b))[0];
    return x ? { kind: x.kind, part: x.part } : null;
  };
  /** The round of the last lesson or sealed pair. */
  const coldRound = S => Math.max(S.sealed.last || -99, ...S.lessons.map(l => l.round || -99));
  /** Not too much without a run: at most one lesson, sealed pair or visitor in any two rounds in a row. A visitor comes before the round it is noted with. */
  M.quiet = S => S.round - Math.max(coldRound(S), (S.visitors.last || -99) - 1) >= P().loop.without_run_in_rounds;
  /** The sealed step for the second place of this round, or null: { what: 'sealed', kind, part, list: [{ type, recipe, n }] }, one or two puzzles. */
  M.pair = (S, day) => {
    const d = D(), x = M.next(S); if (!x || S.level.miss >= P().recovery.after_misses_in_a_row || TR.level.hard(S.level) || !M.quiet(S) || waits(S, day) || !band(S)) return null;
    const k = set(x.kind), here = k.bands[S.sealed.band], done = (S.sealed.done[x.kind] || []).map(z => z.n), from = x.part === 'before' ? 0 : d.before;
    if (!S.sealed.order[x.kind]) S.sealed.order[x.kind] = M.order(here, TR.rng(S.player + ':' + S.draws.seed + ':sealed' + x.kind));      // a kind that came with a later build
    const list = S.sealed.order[x.kind].slice(from, from + d[x.part]).filter(n => !done.includes(n)).slice(0, Math.min(d.per_round, left(S, x.kind, x.part))).map(n => ({ type: k.type, recipe: here[n].recipe, n }));
    return list.length ? { what: 'sealed', kind: x.kind, part: x.part, list } : null;
  };
  /** The puzzle to show: a copy of the finished item. Null if this version doesn't have it. */
  /** The twelve puzzles this player will meet in a kind, in their band. */
  M.band = (S, kind) => { const k = set(kind), o = S.sealed.order[kind]; return k && o && S.sealed.band !== null ? o.slice(0, D().before + D().after).map(n => k.bands[S.sealed.band][n].part) : []; };
  M.item = (S, step, k) => { const s = set(step.kind), z = step.list[k], x = s && z && (s.bands[S.sealed.band] || []).concat(s.bands.flat()).find(y => y.recipe === z.recipe); return x ? TR.clone(x.part) : null; };
  /** Which puzzle of the step is open: 0 or 1; the length of the list when all are done. */
  M.at = (S, step) => { const done = step.test ? [] : (S.sealed.done[step.kind] || []).map(z => z.n), k = step.list.findIndex(x => !done.includes(x.n)); return k < 0 ? step.list.length : k; };
  /** One sealed puzzle is answered: save right after it. Called twice for the same puzzle it counts once. */
  M.sealed = (S, step, k, ok, day, passed) => {
    const x = step.list[k]; if (!x || step.test) return; const list = S.sealed.done[step.kind] = S.sealed.done[step.kind] || []; if (list.some(z => z.n === x.n)) return;
    list.push(Object.assign({ n: x.n, ok: ok && !passed ? 1 : 0, part: step.part, round: S.round }, passed ? { passed: 1 } : {})); S.sealed.last = S.round;
  };
  /** A finished set: the twelve puzzles of a kind with their marks, in the order they were met. Null as long as one is missing. */
  M.set = (S, kind) => { const k = set(kind), done = S.sealed.done[kind] || []; return k && done.length && left(S, kind, 'before') <= 0 && left(S, kind, 'after') <= 0 ? done.map(z => ({ item: TR.clone(k.bands[S.sealed.band][z.n].part), ok: z.ok, part: z.part, passed: !!z.passed })) : null; };
  /** For the test tools: a pair of spare ones that counts nowhere. */
  M.testPair = S => {
    const kind = D().list.find(set); if (kind === undefined) return null; const s = S.sealed, k = set(kind), b = k.bands[s.band === null ? 1 : s.band], n = s.order[kind] ? s.order[kind].slice(D().before + D().after) : [14, 15];
    return { what: 'sealed', kind, part: 'before', test: true, list: n.slice(0, D().per_round).map(i => ({ type: k.type, recipe: b[i].recipe, n: i })) };
  };

  /* ---------- visitors ---------- */
  /** The visitor whose time has come by the number of rounds, or null. One that isn't in this build is passed over and comes when it is there. */
  const coming = (S, day) => {
    const v = V(), met = Object.values(S.visitors.done).filter(x => !x.test).length, n = v.first_set.length, week = (day - Math.floor(Date.parse(S.created) / 864e5)) / 7;
    const [round, from] = met < n ? [v.first_set[met], 0] : met < 2 * n ? [v.second_set.round, v.second_set.week] : [v.third_set.round, v.third_set.week];
    if (S.round < round || week < from || (S.visitors.last && S.round - S.visitors.last < v.rounds_apart)) return null;
    return S.draws.visitors.find(id => !S.visitors.done[id] && TR.places[id] && TR.places[id].visitor && M.sees(S, id)) || null;
  };
  /** The last five visits had one round each: then a visitor may open a visit. */
  const single = S => { const n = V().unless_the_last_visits_had_one_round, p = S.visit.past || []; return p.length >= n && p.slice(-n).every(x => x <= 1); };
  /** Asked when Continue is tapped on a card, and when a visit begins: the id of the visitor that comes before the planned round, or null. */
  M.visitorDue = (S, day) => {
    const v = S.visit, id = coming(S, day); if (!id || S.visitors.notToday === v.n || v.lesson || (S.plan && S.plan.i > 0) || (S.now && S.now.step)) return null;
    return (v.rounds >= 1 || single(S)) && coldRound(S) < S.round - 1 ? id : null;
  };
  /** A visitor would come right after this round, the first of the visit. A sealed pair now would push it away every time, so the pair waits. */
  const waits = (S, day) => S.visit.rounds < 1 && !S.visit.lesson && S.visitors.notToday !== S.visit.n && !!coming(S, day);
  /** *Not today*: the next offer comes in the next visit. */
  M.notToday = S => { S.visitors.notToday = S.visit.n; };
  /** One puzzle of a visitor is answered: save right after it. */
  M.visitorItem = (S, id, k, ok) => { const v = S.visitors; if (!v.now || v.now.id !== id) v.now = { id, marks: [] }; if (v.now.marks[k] === undefined) v.now.marks[k] = ok ? 1 : 0; };
  /** The visitor has gone. r: { knew, stopped, test, played? }. Counts the round for the visit and for the goal, except in a test. */
  M.visited = (S, id, r, day) => {
    const v = S.visitors, marks = Array.from(v.now && v.now.id === id ? v.now.marks : [], x => x ? 1 : 0), x = { round: S.round, marks, played: Math.max(marks.length, r.played || 0), of: V().items, knew: !!r.knew, stopped: !!r.stopped };
    if (r.test) x.test = true; if (!v.done[id] || v.done[id].test) v.done[id] = x; v.now = null; if (r.test) return;
    v.last = S.round; S.visit.visitor = true; S.visit.rounds++; M.round(S, day);
  };

  /* ---------- visits and weeks ---------- */
  /** A new visit begins: the first tap after half an hour away. `now` in milliseconds. */
  M.visit = (S, now) => { const v = S.visit; S.visit = { at: now, rounds: 0, n: v.n + 1, past: (v.past || []).concat(v.rounds ? v.rounds : []).slice(-V().unless_the_last_visits_had_one_round), lesson: false, visitor: false }; };
  /** Whole weeks since Monday 5 January 1970, UTC. */
  M.week = day => Math.floor((day - 4) / 7);
  /** The rounds of this week so far. */
  M.rounds = (S, day) => S.week.id === M.week(day) ? S.week.rounds : 0;
  /** One round is played. */
  M.round = (S, day) => { const id = M.week(day); if (S.week.id !== id) S.week = { id, rounds: 0 }; S.week.rounds++; };

  /* ---------- after an update ---------- */
  /** May the open puzzle of a sealed pair or of a visitor stay? Ask before S.now and the step of the plan are thrown away. True: leave both alone. False: throw both away.
      A sealed puzzle that this version doesn't have any more counts as shown: a spare one of the same length takes its number. A visitor goes on at the same number, S.visitors.now has its marks. */
  M.renew = S => {
    const now = S.now, step = S.plan && S.plan.step;
    if (now && now.mode === 'visitor') { const it = now.step && TR.remake(now.step.recipe); return !!(it && TR.places[it.place].visitor); }
    if (!step || step.what !== 'sealed' || step.test) return false; const k = set(step.kind); if (!k || S.sealed.band === null) return false;
    const here = k.bands[S.sealed.band], o = S.sealed.order[step.kind], done = (S.sealed.done[step.kind] || []).map(z => z.n), lost = step.list.filter(x => !done.includes(x.n) && here[x.n].recipe !== x.recipe); if (!lost.length) return true;
    for (const x of lost) { const spare = o.slice(D().before + D().after), n = spare.find(s => !!here[s].few === !!here[x.n].few), take = n === undefined ? spare[0] : n; if (take === undefined) continue; o.splice(o.indexOf(take), 1); o[o.indexOf(x.n)] = take; }
    return false;
  };
})();
