/* The composer: what comes next. The same code runs in the app and in the season test (tests/season.test.mjs).
   A round is a plan { round, slots, i, kinds, types, secs, lawDone, asked, items }. A slot is planned at the start and filled when it is reached,
   because the level may have moved. A filled slot is a step:
     { what: 'puzzle', type, recipe, role, slot, p, law, controls } · { what: 'line', law } · { what: 'lesson', move } */
(function () {
  'use strict';
  const TR = globalThis.TR, P = () => TR.params, L = TR.level, N = TR.lines, C = TR.composer = {};
  const live = () => TR.registry.filter(t => t.status === 'live' && !t.case);
  const forms = () => TR.registry.filter(t => t.case);
  const GROUP = {
    tests_teaches_orders_objects: t => ['tester', 'teacher', 'programmer', 'critic'].includes(t.role),
    plans_or_plays_the_rival: t => t.role === 'rival' || t.role === 'planner',
    second_reading_or_not_enough: t => ['truth', 'impossible', 'twoways', 'enough'].includes(t.place)
  };
  C.note = (S, text) => { S.debug = (S.debug || []).concat('r' + S.round + ' ' + text).slice(-120); };
  const rnd = (S, tag) => TR.rng(S.player + ':' + S.draws.seed + ':' + S.round + ':' + (S.count = (S.count || 0) + 1) + ':' + tag);
  const place = (S, id) => S.places[id] || (S.places[id] = { n: 0, hist: [], held: 0, gauge: 0, met: {}, lit: null, skips: 0 });
  C.place = place;
  const targets = S => P().round[S.settings.pace === 'harder' ? 'harder' : S.settings.pace === 'easier' ? 'easier' : 'targets'];
  const secs = (S, t) => t.secs[1] * (S.speed || 1);

  /* ---------- which idea, which seed ---------- */
  /** The idea of this place that fits the level and was met least. With a law: one that carries it, at the nearest level that has one. */
  C.idea = function (S, type, level, law, r, up) {
    const id = type.split('.')[0], m = place(S, id).met, retire = P().ideas.retire_after_first_time, top = P().level.levels;
    const fits = (i, lv) => lv >= i.lv[0] && lv <= i.lv[1], pool = TR.places[id].ideas.filter(i => !i.held);
    let c = [], at = level;
    if (law) for (let d = 0; d <= 3 && !c.length; d++) for (const lv of [level - d, level + d]) if (!c.length && lv >= 1 && lv <= top) { c = pool.filter(i => i.law && i.law.id === law && !i.law.open && fits(i, lv)); at = lv; }
    if (!c.length) { law = null; for (const plain of [true, false]) for (let d = 0; d < (plain ? 3 : top) && !c.length; d++) for (const lv of up ? [level + d, level - d] : [level - d, level + d]) if (!c.length && lv >= 1 && lv <= top) { c = pool.filter(i => !(plain && i.law) && fits(i, lv)); at = lv; } }
    const seen = i => m[i.id] || { n: 0, won: 0, at: -99 }, fresh = c.filter(i => seen(i).won < retire); if (fresh.length) c = fresh;
    const least = c.map(i => [seen(i).won * 1.5 + seen(i).n + (S.puzzles - seen(i).at < 12 ? 3 : 0) + r() * 0.9, i]).sort((a, b) => a[0] - b[0])[0][1];
    return { idea: least.id, level: at, law: least.law && !least.law.open ? least.law.id : null, dry: !fresh.length };
  };
  /** What the player sees, as a short key: two recipes can build the same picture. */
  const lookOf = item => TR.hash(item.place + JSON.stringify(item.data));
  const make = (S, type, idea, level, r) => {
    let spare = null;
    for (let i = 0; i < 6; i++) for (const lv of [level, level - 1, level + 1, level - 2, level + 2]) {
      const d = TR.places[type.split('.')[0]].ideas.find(x => x.id === idea); if (lv < d.lv[0] || lv > d.lv[1]) continue;
      const item = TR.make(type, idea, lv, r.int(2 ** 31)); if (!item) continue; if (!(S.recent || []).includes(lookOf(item))) return item; spare = spare || item;
    }
    return spare;
  };
  /** One puzzle of this type, aimed at a chance p of being right first time. */
  C.puzzle = function (S, type, slot, p, law, role) {
    L.renew(S); const r = rnd(S, slot + type), pace = S.settings.pace, target = L.target(S.level, p, targets(S), pace), level = L.levelFor(S.level, type, target, pace === 'harder');
    for (let k = 0; k < 6; k++) {
      const x = C.idea(S, type, level, law, r, slot === 'peak'), item = make(S, type, x.idea, x.level, r);
      if (!item) continue;
      S.recent = (S.recent || []).concat(lookOf(item)).slice(-400);
      const door = !!(item.law && !item.law.open), E = P().lines.right_first_time_expected; if (door && slot !== 'stay') S.plan.lawDone++;
      C.note(S, `${slot} ${type} ${x.idea} level ${item.level} p ${target.toFixed(2)}${door ? ' law ' + item.law.id : ''}`);
      return { what: 'puzzle', type, recipe: item.recipe, role: role || 'practice', slot, p: +target.toFixed(3), law: door ? item.law.id : null, expected: door ? Math.min(E[S.lines[item.law.id] && S.lines[item.law.id].named ? 'after' : 'before_the_name'], L.expected(S.level, type, L.difficulty(item))) : null, dry: x.dry, controls: slot !== 'stay' && !place(S, item.place).n && !S.seen['c:' + type] };
    }
    return null;
  };
  const scripted = (S, e) => {
    const NAME = { 'missing.figures': { new: 'darker', again: 'full' }, 'order.grids': { again: S.round === 1 ? 'mirror' : 'fall' }, 'probe.machines': { new: 'lamp', again: 'plusdouble' }, last: { new: 'win' }, impossible: { new: 'home' }, truth: { new: 'other' } };
    const item = TR.scripted(e[0], NAME[e[0]][e[1]]); if (!item) return null;
    if (S.settings.pace === 'harder' && !(item.law && item.law.open)) { const T = targets(S), own = C.puzzle(S, e[0], e[1] === 'new' ? 'new' : 'second', e[1] === 'new' ? T.last : T.second); if (own) return own; }      // who asks for harder ones gets them here too, except where the script prepares a line
    C.note(S, 'script ' + item.recipe); if (item.law) S.plan.lawDone++;
    return { what: 'puzzle', type: e[0], recipe: item.recipe, role: 'practice', slot: 'script', p: null, law: item.law ? item.law.id : null, expected: null, controls: e[1] === 'new' };
  };

  /* ---------- which types are in play ---------- */
  /* S.open: every type this player has met. S.active: the ones that come by themselves now (PLAN §7: at most 12, 7 of them plain solving, 2 of one kind; at least 2 each of planning and of second readings).
     After 25 first tries a type rests and another one that was met before comes back. */
  const NEW = () => P().novelty, tries = (S, id) => place(S, id.split('.')[0]).n, KEEP = [['plans_or_plays_the_rival', 'active_planning_min'], ['second_reading_or_not_enough', 'active_second_reading_min']];
  const active = S => { const known = id => TR.type(id) && TR.type(id).status === 'live'; if (!S.active) S.active = S.open.slice(); if (!S.active.every(known)) S.active = S.active.filter(known); if (!S.active.length) S.active = S.open.filter(known); return S.active; };
  C.active = active;
  const scarce = (S, id) => KEEP.some(([g, m]) => GROUP[g](TR.type(id)) && active(S).filter(x => GROUP[g](TR.type(x))).length <= NEW()[m]);
  const solver = id => TR.type(id).role === 'solver';
  /** A type is met for the first time (or comes back): it joins the ones in play, and the one played most makes room. */
  C.open = function (S, id) {
    const A = active(S), N = NEW(); if (!S.open.includes(id)) S.open.push(id); if (A.includes(id)) return; A.push(id);
    const drop = list => { const c = list.filter(x => x !== id), free = c.filter(x => !scarce(S, x)), x = (free.length ? free : c).sort((a, b) => tries(S, b) - tries(S, a))[0]; A.splice(A.indexOf(x), 1); };
    for (let same; (same = A.filter(x => TR.type(x).kind === TR.type(id).kind)).length > N.active_of_one_kind_max;) drop(same);
    for (const s of [true, false]) for (let g; (g = A.filter(x => solver(x) === s)).length > (s ? N.active_solver_max : N.active_max - N.active_solver_max);) drop(g);
  };
  /** At the end of a round: a type with many tries changes places with one that was met before and played least. */
  C.rest = function (S) {
    const A = active(S), N = NEW(); S.woke = S.woke || {};
    for (const id of A.slice()) if (tries(S, id) >= N.rest_after_unaided * (1 + (S.woke[id] || 0))) {
      const full = k => A.filter(x => x !== id && TR.type(x).kind === k).length; let c = S.open.filter(x => TR.type(x) && TR.type(x).status === 'live' && !A.includes(x) && solver(x) === solver(id) && full(TR.type(x).kind) < N.active_of_one_kind_max);
      if (scarce(S, id)) c = c.filter(x => KEEP.some(([g]) => GROUP[g](TR.type(id)) && GROUP[g](TR.type(x))));
      if (!c.length) { S.woke[id] = (S.woke[id] || 0) + 1; continue; }
      const x = c.sort((a, b) => tries(S, a) - tries(S, b))[0]; A.splice(A.indexOf(id), 1); A.push(x); if (tries(S, x) >= N.rest_after_unaided) S.woke[x] = (S.woke[x] || 0) + 1; C.note(S, id + ' rests, ' + x + ' is back');
    }
  };
  /** The next new type if one is due: a kind this player hasn't met comes first, then the one met least. */
  C.newType = function (S) {
    if (S.round <= Math.max(...Object.keys(P().first_session.rounds)) || L.hard(S.level) || S.level.miss >= 2) return null;
    const c = live().filter(t => !S.open.includes(t.id)); if (!c.length) return null;
    const met = new Set(S.open.map(TR.type).filter(Boolean).map(t => t.kind)), unmet = c.filter(t => !met.has(t.kind));
    if (S.sinceNew < (unmet.length ? NEW().new_type_every_puzzles_until_all_kinds_met : NEW().then_every)) return null;
    const per = k => TR.sum(S.open.map(TR.type).filter(t => t && t.kind === k).map(t => tries(S, t.id))), pool = (unmet.length ? unmet : c).filter(t => !S.plan.kinds.includes(t.kind)); if (!pool.length) return null;
    const least = Math.min(...pool.map(t => per(t.kind))); return rnd(S, 'new').pick(pool.filter(t => per(t.kind) <= least + 6));
  };
  const firstLook = (S, T, day) => { const t = C.newType(S), step = t && C.puzzle(S, t.id, 'new', T.last, null); if (step) C.note(S, 'new type ' + t.id); return step; };

  /* ---------- which type ---------- */
  const windowOf = (S, n) => S.log.slice(-n);
  function need(S) {
    const w = windowOf(S, 11).flatMap(z => z.types).concat(S.plan.types).map(TR.type).filter(Boolean), n = Math.min(12, S.round); let best = null;
    for (const g in GROUP) {
      const fl = P().floors_per_12_rounds[g] * 1.4 * n / 12, have = w.filter(GROUP[g]).length;
      if (have < fl && live().some(t => active(S).includes(t.id) && GROUP[g](t))) { const d = (fl - have) / fl; if (!best || d > best[0]) best = [d, g]; }
    }
    return best && best[1];
  }
  /** A place in which every idea carries a law (Impossible?) is itself the law puzzle of a round. */
  const allLaw = t => TR.places[t.place].ideas.every(i => i.law && !i.law.open);
  C.pickType = function (S, slot, r) {
    const all = live().filter(t => active(S).includes(t.id)), count = {}; for (const k of windowOf(S, 3).flatMap(z => z.kinds).concat(S.plan.kinds)) count[k] = (count[k] || 0) + 1;
    const last = S.plan.types.length ? null : (windowOf(S, 1)[0] || { types: [] }).types.slice(-1)[0];
    let c = all.filter(t => (count[t.kind] || 0) < P().mix.same_kind_max_in_4_rounds && !S.plan.kinds.includes(t.kind) && t.id !== last);
    if (!c.length) c = all.filter(t => !S.plan.kinds.includes(t.kind)); if (!c.length) c = all;
    if (S.plan.lawDone || L.protectedNow(S.level, S.settings.pace)) { const x = c.filter(t => !allLaw(t)); if (x.length) c = x; }
    const g = need(S), narrowed = g ? c.filter(GROUP[g]) : []; if (narrowed.length) c = narrowed;
    const asked = (S.fewer || {}), w = c.map(t => 1 / Math.pow(1 + place(S, t.place).n, 0.7) / (asked[t.kind] ? 3 : 1)); let x = r() * TR.sum(w);
    for (let i = 0; i < c.length; i++) { x -= w[i]; if (x <= 0) return c[i]; } return c[c.length - 1];
  };
  /** An ordinary puzzle for a slot. In the second place and the peak it may carry a law. */
  C.practice = function (S, slot, p, day, type, law) {
    const r = rnd(S, slot), t = type ? TR.type(type) : C.pickType(S, slot, r);
    if (law === undefined && (slot === 'second' || slot === 'peak') && !S.plan.lawDone && !L.protectedNow(S.level, S.settings.pace) && S.level.miss < 2 && !L.hard(S.level)) {
      const has = t.laws.filter(x => TR.places[t.place].ideas.some(i => i.law && i.law.id === x && !i.law.open)); law = N.pick(S, has, t.place, day, r);
    }
    return C.puzzle(S, t.id, slot, p, law || null);
  };

  /* ---------- everyday cases ---------- */
  C.pickCase = function (S, day, law) {
    if (S.caseDay.day !== day) S.caseDay = { day, n: 0 };
    const all = forms().flatMap(t => TR.places[t.place].ideas.map(i => ({ t, i }))); if (!all.length) return null;
    const r = rnd(S, 'case'), seen = x => S.casesMet[x.i.id] || { n: 0, at: -99 }, share = P().case ? { bet: 0.4, objection: 0.4, settle: 0.2 } : {};
    const wait = N.waiting(S).find(x => N.needsCase(S, x)), named = Object.keys(S.lines).filter(x => S.lines[x].named && S.lines[x].named.day !== day);
    law = law || wait || (named.length && r.chance(P().lines.cases_for_named_lines) ? N.pick(S, named.filter(x => all.some(c => c.i.law && c.i.law.id === x && !S.lines[x].stops['life:' + c.i.setting] && !S.lines[x].found['life:' + c.i.setting])), 'life:', day, r) : null);
    let c = law ? all.filter(x => x.i.law && x.i.law.id === law && !x.i.law.open && !(S.lines[law] && (S.lines[law].stops['life:' + x.i.setting] || S.lines[law].found['life:' + x.i.setting]))) : []; if (!c.length) c = all.filter(x => !(x.i.law && x.i.law.open));
    const recent = windowOf(S, 4).flatMap(z => z.types), low = Math.min(...c.map(x => seen(x).n)); c = c.filter(x => seen(x).n === low);
    const pick = c.map(x => [(recent.includes(x.t.id) ? 1 : 0) - share[x.t.id] + r() * 0.8 + seen(x).at / 1e6, x]).sort((a, b) => a[0] - b[0])[0][1];
    const item = TR.make(pick.t.id, pick.i.id, 1, r.int(2 ** 31)); if (!item) return null;
    S.caseDay.n++; C.note(S, 'case ' + pick.i.id); return { what: 'puzzle', type: pick.t.id, recipe: item.recipe, role: 'case', slot: 'case', p: null, law: item.law ? item.law.id : null, expected: null };
  };
  const scriptCase = (S, name) => {
    const [form, id] = { few: ['bet', 'recipes'], key: [null, 'ticket'], order: ['bet', 'voucher'] }[name], f = form || ['settle', 'objection', 'bet'].find(x => TR.places[x] && TR.places[x].script[id]);
    const item = f && TR.places[f] ? TR.scripted(f, id) : null; return item ? { what: 'puzzle', type: f, recipe: item.recipe, role: 'case', slot: 'script', p: null, law: item.law ? item.law.id : null, expected: null } : null;
  };

  /* ---------- a round ---------- */
  /** Plans the next round and fills its first slot. */
  C.start = function (S, day) {
    S.round++; const A = P(), script = A.first_session.rounds[S.round];
    S.plan = { round: S.round, slots: [], i: 0, kinds: [], types: [], secs: 0, lawDone: 0, asked: 0, items: [], step: null };
    const slots = S.plan.slots;
    if (script) for (const e of script) slots.push(e[0] === 'case' ? { what: 'script-case', law: e[1] } : e[0] === 'line' ? { what: 'line', law: e[1] } : { what: 'script', e });
    else { slots.push({ what: 'first' }, { what: 'second' }); if (S.round >= A.first_session.own_cases_from_round && !(S.caseDay.day === day && S.caseDay.n >= A.case.per_day)) slots.push({ what: 'case' }); }
    if (S.round > 2 && slots.length < 2) slots.push({ what: 'more' });
    const n = slots.filter(s => ['script', 'first', 'second', 'more'].includes(s.what)).length;
    if (S.round > 2 && n < A.round.puzzles_max - 1) slots.push({ what: 'peak' });
    if (S.round > 2 && n < A.round.puzzles_max - 2) slots.push({ what: 'peak' });
    if (S.round !== 1 && !(S.round === 2 && n >= 3)) slots.push({ what: 'last' });
    C.fill(S, day); return S.plan;
  };
  /** Fills the slot that is due. A slot with nothing to give, or no time left, is dropped with its dot. */
  C.fill = function (S, day) {
    L.renew(S); const A = P(), plan = S.plan, T = targets(S);
    while (plan.i < plan.slots.length) {
      const s = plan.slots[plan.i]; let step = null; plan.laws = plan.lawDone;
      if (s.what === 'script') step = scripted(S, s.e);
      else if (s.what === 'script-case') step = scriptCase(S, s.law);
      else if (s.what === 'line') { const l = S.lines[s.law]; if (l && !l.named && Object.keys(l.found).length >= A.lines.places_to_find) step = { what: 'line', law: s.law }; }
      else if (s.what === 'first') step = C.first(S, T, day);
      else if (s.what === 'second') step = C.second(S, T, day);
      else if (s.what === 'case') step = C.pickCase(S, day);
      else if (s.what === 'more') step = C.practice(S, 'second', L.hard(S.level) ? T.last : T.second, day);
      else if (s.what === 'peak') { const hard = L.hard(S.level); if (!hard && plan.secs + 105 * (S.speed || 1) < A.round.seconds) step = C.practice(S, 'peak', T.peak, day); }
      else if (s.what === 'last') step = C.practice(S, 'last', T.last, day);
      if (step) { if (step.type && step.role !== 'case') { const t = TR.type(step.type); if (!S.open.includes(t.id)) { C.open(S, t.id); S.sinceNew = 0; } } plan.step = step; return step; }
      plan.slots.splice(plan.i, 1);
    }
    plan.step = null; return null;
  };
  /** Harder or Easier was tapped while the next puzzle waits on the card: the same place gives another one for the new pace. What has been begun, a rematch and a case stay as they are. Returns true if the puzzle is another one now. */
  C.again = function (S) {
    const plan = S.plan, s = plan && plan.step, T = targets(S); if (!s || S.now || s.what !== 'puzzle' || s.role !== 'practice' || s.rematch) return false;
    const slot = plan.slots[plan.i], laws = plan.lawDone; plan.lawDone = plan.laws || 0; const step = slot.what === 'script' ? scripted(S, slot.e) : C.puzzle(S, s.type, s.slot, s.slot === 'new' ? T.last : T[s.slot], s.law, s.role);
    if (!step) { plan.lawDone = laws; return false; } plan.step = step; return step.recipe !== s.recipe;
  };
  C.first = function (S, T, day) {
    if (taken(S)) { const step = firstLook(S, T, day); if (step) return step; }
    const i = S.rematch.findIndex(x => S.round - x.round >= 2 && !S.plan.kinds.includes(TR.type(x.type).kind) && L.expected(S.level, x.type, L.difficulty({ level: x.level })) >= 0.8);
    if (i >= 0 && !(windowOf(S, 1)[0] || {}).rematch) {
      const x = S.rematch[i], item = make(S, x.type, x.idea, x.level, rnd(S, 'rematch'));
      if (item) { S.rematch.splice(i, 1); C.note(S, 'rematch ' + x.type + ' ' + x.idea); if (item.law && !item.law.open) S.plan.lawDone++; return { what: 'puzzle', type: x.type, recipe: item.recipe, role: 'practice', slot: 'first', p: 0.8, law: item.law && !item.law.open ? item.law.id : null, expected: null, rematch: true }; }
    }
    return C.practice(S, 'first', T.first, day);
  };
  C.second = function (S, T, day) {
    const M = P().moves, due = S.lessons.length < C.lessonsBuilt && S.round > M.lesson_after_round[S.lessons.length];
    if (due) return { what: 'lesson', move: M.order[S.lessons.length] };
    const ready = N.ready(S, S.round); if (ready.length) return { what: 'line', law: ready[0] };
    if (!S.plan.lawDone && !L.protectedNow(S.level, S.settings.pace) && !L.hard(S.level) && S.level.miss < 2) for (const law of N.waiting(S)) {
      const c = live().filter(t => S.open.includes(t.id) && t.laws.includes(law) && !S.lines[law].found[t.place] && !S.plan.kinds.includes(t.kind) && TR.places[t.place].ideas.some(i => i.law && i.law.id === law && !i.law.open));
      if (c.length) { const t = c.sort((a, b) => place(S, a.place).n - place(S, b.place).n)[0], step = C.practice(S, 'second', T.second, day, t.id, law); if (step) { C.note(S, 'third place of ' + law); return step; } }
    }
    return firstLook(S, T, day) || C.practice(S, 'second', T.second, day);
  };
  /** Something else has the second place of this round: then a new type opens the round. */
  const taken = S => (S.lessons.length < C.lessonsBuilt && S.round > P().moves.lesson_after_round[S.lessons.length]) || N.ready(S, S.round).length > 0;
  C.lessonsBuilt = 1;

  /** Tells the composer that the step is over. `r` is the result of the item screen (null for a line or a lesson). Returns what the first try moved. */
  C.left = function (S, step, item, r, day) {
    const plan = S.plan, out = { found: null };
    if (r) {
      const t = TR.type(step.type), key = t.case ? 'life:' + item.setting : t.place;
      plan.types.push(step.type); if (!t.case) plan.kinds.push(t.kind); plan.secs += secs(S, t) + 12;
      plan.items.push({ recipe: item.recipe, type: step.type, key, solved: r.solved, first: r.first, one: r.first, skipped: r.skipped, law: item.law && item.law.id, ask: null });
      if (t.case) { const c = S.casesMet[item.idea.replace(/^_/, '')] || { n: 0 }; S.casesMet[item.idea.replace(/^_/, '')] = { n: c.n + 1, at: S.round }; }
      out.found = r.fits ? null : N.met(S, item, key, S.round, r.solved || r.tries > 1, !!r.first);
      if (step.type === 'bet') plan.items[plan.items.length - 1].first = false;      // one of two is right by luck: a bet can be a stop, but never a filled one
      if (out.found === 'stop?' && !r.solved) out.found = null;
      if (out.found === 'stop?') plan.items[plan.items.length - 1].ask = item.law.id;
    } else plan.secs += step.what === 'line' ? P().lines.question_seconds : P().moves.lesson_seconds;
    plan.i++; plan.step = null; return out;
  };
  /** The end of a round: the log, dotted lines. Returns { joined, where } for the card. */
  C.finish = function (S) {
    const plan = S.plan, joined = N.join(S, S.round), Q = P().questions; S.rounds++; C.rest(S);
    S.log = S.log.concat({ round: S.round, kinds: plan.kinds, types: plan.types, rematch: plan.items.some(i => i.rematch) }).slice(-14);
    let where = null; const it = plan.items.find(i => i.ask), named = Object.keys(S.lines).filter(x => S.lines[x].named && S.lines[x].named.round < S.round), r = rnd(S, 'where');
    if (!L.hard(S.level) && plan.asked < Q.per_round && plan.items.length > 1) {
      if (it) where = { law: it.ask, key: it.key, recipe: it.recipe };
      else if (named.length && S.round > 9 && !plan.items.some(i => i.law) && r.chance(0.12)) where = { law: r.pick(named), key: null, recipe: null };
    }
    return { joined, where };
  };
})();
