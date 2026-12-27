/* The draw, the sealed puzzles, when a visitor comes, the rounds of a week (docs/dev/CONTRACTS-LOOP.md §3 and §13, PLAN §9.2 and §9.3). Nothing in here moves a level.
     S.sealed    { on, band, level, order: { kind: [sixteen numbers: the first six, the second six, four spare ones] }, done: { kind: [{ n, ok, part, round, passed? }] }, last, seenPage, opened: { kind: round },
                   shown: { 'kind part': round in which its guided puzzles were shown }, tries }
                 tries: the first tries so far, as TR.level.read takes them, for the choice of the band; kept only until then
     S.visitors  { done: { id: { round, marks, played, of, knew, stopped, test? } }, now: { id, marks } | null, last, notToday }
   Without data/sealed.js, or without a visitor, everything answers with nothing and no kind is closed. */
(function () {
  'use strict';
  const TR = globalThis.TR, P = () => TR.params, D = () => P().draw, V = () => P().visitors, L = TR.level, M = TR.measure = {};

  /* ---------- what may be trained ---------- */
  /** Is this idea kept back? It is marked `held`, or it is a story in one of the settings no other story plays in. */
  M.kept = i => !!i.held || !!i.setting && P().case.held_settings.includes(i.setting);
  /** The ideas of a place that may be trained. */
  TR.trained = place => TR.places[place].ideas.filter(i => !M.kept(i));
  /** May this puzzle be played outside the measuring? Not a held-back idea, not the guided puzzle of one, not a visitor. */
  M.free = item => {
    const p = item && TR.places[item.place]; if (!p || p.visitor) return false;
    const id = String(item.idea).replace(/^_first_/, ''), i = p.ideas.find(x => x.id === id); return !(i && M.kept(i));
  };
  /** What the player sees, as a short key: two recipes can build the same picture, and after an update one recipe can build another. */
  M.look = item => TR.hash(item.place + JSON.stringify(item.data));
  /** For playtests: a kept-back idea that this player has met, as another puzzle. Null as long as there is none; one that is still to come is never given away. */
  M.pieceAgain = (S, seed) => { const r = TR.rng('again' + seed), l = Object.keys(S.pieces).map(k => k.split('/')).filter(([t]) => TR.type(t) && !TR.type(t).case); if (!l.length) return null; const [t, id] = r.pick(l), i = TR.placeOf(t).ideas.find(x => x.id === id); return i ? TR.make(t, id, i.lv[0], r.int(2 ** 31)) : null; };
  /** Without sight, when the player asked for it: only what stands in the list (data/live.json "unseen"), visitors too. */
  M.sees = (S, id) => !S.settings.unseen || !(TR.unseen && TR.unseen.length) || TR.unseen.includes(id);

  /* ---------- the draw ---------- */
  /** The finished puzzles of a kind, or null: { type, bands: [[{ part, recipe, idea, few } × 16] × 3] }. */
  const set = kind => { const k = TR.sealed && TR.sealed.kinds && TR.sealed.kinds[kind]; return k && k.bands && k.bands.length === D().bands && TR.type(k.type) ? k : null; };
  const met = (S, kind, part) => (S.sealed.done[kind] || []).filter(x => x.part === part).length, left = (S, kind, part) => D()[part] - met(S, kind, part);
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
  /** True until the player's twelve sealed puzzles of this kind are done: so long nothing is told that would teach one of their thoughts. */
  M.waits = (S, kind) => !!kind && !!M.side(S, kind) && !!set(kind) && left(S, kind, 'before') + left(S, kind, 'after') > 0;
  /** The player opens a closed kind by hand. For the count it stays on its side. Returns the type that can be played now. */
  M.openKind = (S, kind) => { if (!M.closed(S, kind)) return null; S.sealed.opened[kind] = S.round; return set(kind).type; };

  const NEAR = 0.0999;      // logits between the two sixes: one puzzle of one level more makes exactly 0.1
  /** An order for the sixteen puzzles of a band: four ideas with four puzzles each. Two of the ideas make the first six, the other two the second six, so that nobody meets an idea a second time; which two come first is drawn.
      A six holds three puzzles of each of its ideas, three with few steps and three with many, and the two sixes are about equally hard. The four that are left are spare, one for each idea. */
  M.order = (list, r) => {
    const all = list.map((_, n) => n), half = D().before / 2, hard = l => TR.sum(l.map(n => list[n].part ? L.difficulty(list[n].part) : 0)) / l.length, ideas = r.shuffle([...new Set(list.map(x => x.idea))].sort());
    const threes = idea => { const l = all.filter(n => list[n].idea === idea); return l.map(out => l.filter(n => n !== out)).filter(x => x.length === half); };
    /** Every six that these two ideas can make: [how hard, the numbers]. */
    const sixes = ([a, b]) => threes(a).flatMap(x => threes(b).map(y => x.concat(y))).filter(x => x.filter(n => list[n].few).length === half).map(x => [hard(x), x]);
    const both = r.shuffle(sixes(ideas.slice(0, 2)).flatMap(x => sixes(ideas.slice(2)).map(y => [Math.abs(x[0] - y[0]), x[1], y[1]]))), best = both.find(x => x[0] < NEAR) || both.sort((x, y) => x[0] - y[0])[0], [, x, y] = best;
    return r.shuffle(x).concat(r.shuffle(y), r.shuffle(all.filter(n => !x.includes(n) && !y.includes(n))));
  };
  /** One first try of a practice puzzle that hides no law, for the choice of the band. A quick answer is left out ("not"), counts like for the level ("part") or as a whole miss ("whole"): params.draw.band_reads_quick. */
  M.tried = (S, step, item, ok, quick) => {
    const s = S.sealed, reads = D().band_reads_quick; if (!s.on || s.band !== null || quick && reads === 'not') return; const t = [+(L.difficulty(item) - L.ability(S.level, step.type) + S.level.G).toFixed(2), ok ? 1 : 0, 0, reads === 'whole' ? 0 : ok ? item.trap ? 4 : 0 : quick ? 3 : 0, step.slot === 'stay' || step.slot === 'rematch' ? 1 : 0];
    while (t.length > 2 && !t[t.length - 1]) t.pop(); s.tries = (s.tries || []).concat([t]).slice(-60);
  };
  /** Chooses the band once, for all six kinds, before and after, as soon as the level can be trusted: the last ten first tries are about as good as it says. Until then no sealed puzzle comes. Whoever nearly always takes help or skips has few first tries: after enough puzzles the band is chosen from what there is. */
  const band = S => {
    const s = S.sealed, d = D(), n = S.puzzles + (S.more || 0), Q = P().start; if (s.band !== null) return true; if (S.round < d.early_from_round || n < d.band_after_puzzles) return false;
    const list = s.tries || [], now = L.read(list), last = list.slice(-10), off = TR.sum(last.map(([b, ok]) => ok - Q.luck - (1 - now.slip - Q.luck) * TR.sig(now.G - b)));
    if (n < d.band_at_the_latest && (last.length < 10 || Math.abs(off) >= d.band_when_surprise_below)) return false;
    const want = now.G - TR.logit(d.right_at_start), r = TR.rng(S.player + ':' + S.draws.seed + ':sealed'); s.level = +now.G.toFixed(2); delete s.tries;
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
  /** The player's own last five tries, true: a miss. A puzzle solved with help and a skipped one are no misses here: whoever takes help all the time would never meet anything new. */
  const own = S => (S.level.log || []).filter(t => t[4] !== 2 && t[4] !== 5).slice(-P().recovery.hard_run[1]).map(t => !t[2] && t[4] !== 1);
  /** Three misses in the last five. */
  M.bad = S => own(S).filter(Boolean).length >= P().recovery.hard_run[0];
  /** A bad run, in which nothing new comes: that, or two misses in a row. late: it has been put off long enough, now only two in a row keep it away. Without that, whoever misses most would wait longest for what helps most. */
  M.rough = (S, late) => { const l = own(S); return !late && M.bad(S) || l.length > 1 && l.slice(-P().recovery.after_misses_in_a_row).every(Boolean); };
  /** The sealed step for the second place of this round, or null: { what: 'sealed', kind, part, list: [{ type, recipe, n }] }, one or two puzzles. In the window every second round, before and after it every third; one that a bad run has put off waits for two misses in a row only. go: its guided puzzles were shown a moment ago, so it comes now. */
  M.pair = (S, day, go) => {
    const d = D(), x = M.next(S), from = [d.late_again_from_round, d.window[0], d.early_from_round].find(r => S.round >= r), every = from === d.window[0] ? d.window_every : d.early_every, since = S.round - Math.max(S.sealed.last || -99, from - every);
    if (!x || !go && (since < every || M.rough(S, since > every) || !M.quiet(S) || waits(S, day)) || !band(S)) return null;
    const k = set(x.kind), here = k.bands[S.sealed.band], done = (S.sealed.done[x.kind] || []).map(z => z.n);
    if (!S.sealed.order[x.kind]) S.sealed.order[x.kind] = M.order(here, TR.rng(S.player + ':' + S.draws.seed + ':sealed' + x.kind));      // a kind that came with a later build
    const list = six(S, x).filter(n => !done.includes(n)).slice(0, Math.min(d.per_round, left(S, x.kind, x.part))).map(n => ({ type: k.type, recipe: here[n].recipe, n }));
    return list.length ? { what: 'sealed', kind: x.kind, part: x.part, list } : null;
  };
  /** The numbers of a six in their order. */
  const six = (S, x) => { const from = x.part === 'before' ? 0 : D().before; return S.sealed.order[x.kind].slice(from, from + D()[x.part]); };
  /** The puzzles of the six that this pair opens, or null if one of them has been played already. */
  M.opening = (S, pair) => met(S, pair.kind, pair.part) ? null : six(S, pair).map(n => set(pair.kind).bands[S.sealed.band][n].part);
  /** The puzzle to show: a copy of the finished item. Null if this version doesn't have it. */
  M.item = (S, step, k) => { if (step.test) return step.list[k] && step.list[k].part ? TR.clone(step.list[k].part) : null; const s = set(step.kind), z = step.list[k], x = s && z && (s.bands[S.sealed.band] || []).concat(s.bands.flat()).find(y => y.recipe === z.recipe); return x ? TR.clone(x.part) : null; };
  /** Which puzzle of the step is open: 0 or 1; the length of the list when all are done. */
  M.at = (S, step) => { const done = step.test ? [] : (S.sealed.done[step.kind] || []).map(z => z.n), k = step.list.findIndex(x => !done.includes(x.n)); return k < 0 ? step.list.length : k; };
  /** One sealed puzzle is answered: save right after it. Called twice for the same puzzle it counts once. */
  M.sealed = (S, step, k, ok, day, passed) => {
    const x = step.list[k]; if (!x || step.test) return; const list = S.sealed.done[step.kind] = S.sealed.done[step.kind] || []; if (list.some(z => z.n === x.n)) return;
    list.push(Object.assign({ n: x.n, ok: ok && !passed ? 1 : 0, part: step.part, round: S.round }, passed ? { passed: 1 } : {})); S.sealed.last = S.round;
  };
  /** A finished set: the twelve puzzles of a kind with their marks, in the order they were met. Null as long as one is missing. */
  M.set = (S, kind) => { const k = set(kind), done = S.sealed.done[kind] || []; return k && done.length && left(S, kind, 'before') <= 0 && left(S, kind, 'after') <= 0 ? done.map(z => ({ item: TR.clone(k.bands[S.sealed.band][z.n].part), ok: z.ok, part: z.part, passed: !!z.passed })) : null; };
  /** For the test tools: puzzles that look like sealed ones and are none. They come from ideas that were held back once and given up (spare), so nobody who tests sees a real one, let alone its solution. [items], the ideas in turn. */
  M.standIns = n => { const t = D().list.map(k => set(k)).filter(Boolean).map(k => TR.type(k.type)).map(t => [t, TR.places[t.place].ideas.filter(i => i.spare)]).sort((a, b) => b[1].length - a[1].length)[0], out = []; if (!t || !t[1].length) return out; for (let k = 0; out.length < n && k < 20 * n; k++) { const i = t[1][k % t[1].length], it = TR.make(t[0].id, i.id, TR.clamp(6, i.lv[0], i.lv[1]), 911 * k + 5); if (it) out.push(it); } return out; };
  /** Two of them as a pair that counts nowhere, only as long as the draw is off. */
  M.testPair = S => { const l = S.sealed.on ? [] : M.standIns(D().per_round); return l.length ? { what: 'sealed', kind: TR.type(l[0].type).kind, part: 'before', test: true, list: l.map((x, i) => ({ type: x.type, recipe: x.recipe, n: i, part: x })) } : null; };

  /* ---------- visitors ---------- */
  /** The visitor whose time has come by the number of rounds, or null. One that isn't in this build is passed over and comes when it is there. */
  const coming = (S, day) => {
    const v = V(), had = Object.values(S.visitors.done).filter(x => !x.test).length, n = v.first_set.length, week = (day - Math.floor(Date.parse(S.created) / 864e5)) / 7;
    const [round, from] = had < n ? [v.first_set[had], 0] : had < 2 * n ? [v.second_set.round, v.second_set.week] : [v.third_set.round, v.third_set.week];
    if (S.round < round || week < from || (S.visitors.last && S.round - S.visitors.last < v.rounds_apart)) return null;
    return S.draws.visitors.find(id => !S.visitors.done[id] && TR.places[id] && TR.places[id].visitor && M.sees(S, id)) || null;
  };
  /** A lesson and a visitor aren't for the same stretch of play: `at`, the round of the other one in this visit, is some rounds back. Most visits are shorter than that; who plays fifteen rounds in a row still gets both. */
  M.apart = (S, at) => !at || S.round - at >= V().rounds_from_a_lesson;
  /** The last five visits had one round each: then a visitor may open a visit. */
  const single = S => { const n = V().unless_the_last_visits_had_one_round, p = S.visit.past || []; return p.length >= n && p.slice(-n).every(x => x <= 1); };
  /** Asked when Continue is tapped on a card, and when a visit begins: the id of the visitor that comes before the planned round, or null. */
  M.visitorDue = (S, day) => {
    M.clock(S, day); const v = S.visit, id = coming(S, day); if (!id || S.visitors.notToday === v.n || !M.apart(S, v.lesson) || (S.plan && S.plan.i > 0) || (S.now && S.now.step)) return null;
    return (v.rounds >= 1 || single(S)) && coldRound(S) < S.round - 1 ? id : null;
  };
  /** A visitor would come right after this round, the first of the visit. A sealed pair now would push it away every time, so the pair waits. */
  const waits = (S, day) => S.visit.rounds < 1 && M.apart(S, S.visit.lesson) && S.visitors.notToday !== S.visit.n && !!coming(S, day);
  /** *Not today*: the next offer comes in the next visit. */
  M.notToday = S => { S.visitors.notToday = S.visit.n; };
  /** One puzzle of a visitor is answered: save right after it. */
  M.visitorItem = (S, id, k, ok) => { const v = S.visitors; if (!v.now || v.now.id !== id) v.now = { id, marks: [] }; if (v.now.marks[k] === undefined) v.now.marks[k] = ok ? 1 : 0; };
  /** The visitor has gone. r: { knew, stopped, test, played? }. Counts the round for the visit and for the goal, except in a test. */
  M.visited = (S, id, r, day) => {
    const v = S.visitors, marks = Array.from(v.now && v.now.id === id ? v.now.marks : [], x => x ? 1 : 0), x = { round: S.round, marks, played: Math.max(marks.length, r.played || 0), of: V().items, knew: !!r.knew, stopped: !!r.stopped };
    if (r.test) x.test = true; if (!v.done[id] || v.done[id].test) v.done[id] = x; v.now = null; if (r.test) return;
    v.last = S.round; S.visit.visitor = S.round; S.visit.rounds++; M.round(S, day);
  };

  /* ---------- visits, weeks and the clock ---------- */
  /** A new visit begins: the first tap after half an hour away. `now` in milliseconds. lesson, visitor: the round of the one that came in this visit. stay: chances for the three questions in *Play here*. */
  M.visit = (S, now) => { const v = S.visit; S.visit = { at: now, rounds: 0, n: v.n + 1, past: (v.past || []).concat(v.rounds ? v.rounds : []).slice(-V().unless_the_last_visits_had_one_round), lesson: false, visitor: false, stay: {} }; };
  /** Whole weeks since Monday 5 January 1970, UTC. */
  M.week = day => Math.floor((day - 4) / 7);
  /** Does the count of S.week go on in this week? In the same one, and when the clock was set back. was: the week it showed before that; if it returns within three visits, the clock was only wrong for a while. */
  const goesOn = (S, id) => { const w = S.week; return w.id !== null && (id <= w.id || id === w.was && S.visit.n - w.visit <= 3); };
  /** The rounds of this week so far. */
  M.rounds = (S, day) => goesOn(S, M.week(day)) ? S.week.rounds : 0;
  /** One round is played. */
  M.round = (S, day) => { const id = M.week(day), w = S.week; S.week = Object.assign({ id, rounds: M.rounds(S, day) + 1 }, !goesOn(S, id) ? {} : id < w.id ? { was: w.id, visit: S.visit.n } : id === w.id && w.was !== undefined ? { was: w.was, visit: w.visit } : {}); };
  /** A clock that ran ahead and was set right: whatever stands in the future becomes today. Otherwise all that waits for days would wait until the date has caught up. */
  M.clock = (S, day) => {
    const cut = (o, ...keys) => { for (const k of keys) if (o && typeof o[k] === 'number' && o[k] > day) o[k] = day; }; for (const m of Object.values(S.moves)) cut(m, 'cue', 'hold', 'own', 'look'); for (const l of Object.values(S.lines)) cut(l.named, 'day'); cut(S.wall, 'since');
    if (Date.parse(S.created) >= (day + 1) * 864e5) S.created = new Date(day * 864e5).toISOString();
  };

  /* ---------- after an update ---------- */
  /** May the open puzzle of a sealed pair, of a visitor or of an idea that is kept back stay? Ask before S.now and the step of the plan are thrown away. True: leave both alone. False: throw both away.
      A sealed puzzle that this version doesn't have any more counts as shown: the spare one of the same idea takes its number. A visitor goes on at the same number, S.visitors.now has its marks. */
  M.renew = S => {
    const now = S.now, step = S.plan && S.plan.step;
    if (now && now.mode === 'visitor') { const it = now.step && TR.remake(now.step.recipe); return !!(it && TR.places[it.place].visitor); }
    if (step && step.pair) {      // a kept-back idea stays as long as its recipe still builds the same puzzle. If not, it has been shown all the same. A partner is dealt anew like any other puzzle. Both times the pair is over, and what hasn't been shown yet can come in another one
      const it = step.look !== undefined && TR.remake(step.recipe); if (it && M.look(it) === step.look) return true; for (const k of ['idea', 'story']) if (S.partner[k] && S.partner[k].key === step.pair) S.partner[k] = null; return false;
    }
    if (!step || step.what !== 'sealed' || step.test) return false; const k = set(step.kind); if (!k || S.sealed.band === null) return false;
    const here = k.bands[S.sealed.band], o = S.sealed.order[step.kind], done = (S.sealed.done[step.kind] || []).map(z => z.n), lost = step.list.filter(x => !done.includes(x.n) && here[x.n].recipe !== x.recipe); if (!lost.length) return true;
    for (const x of lost) { const spare = o.slice(D().before + D().after), n = spare.find(s => here[s].idea === here[x.n].idea), take = n === undefined ? spare[0] : n; if (take === undefined) continue; o.splice(o.indexOf(take), 1); o[o.indexOf(x.n)] = take; }
    return false;
  };
})();
