/* Playtest mode: three taps after a round, a lesson, a visitor and a Climb, a note on every screen, the test tools, one report. It is on by itself only in test builds (data/brand.js, test); elsewhere the player switches it on under You, and nothing is stored or sent without a tap. */
(function () {
  'use strict';
  const TR = globalThis.TR, U = TR.ui, esc = TR.esc, T = TR.playtest = { errors: [], frames: null };
  addEventListener('error', e => T.errors.push(String(e.message).slice(0, 200) + ' @' + (e.lineno || '')));
  addEventListener('unhandledrejection', e => T.errors.push('promise: ' + String(e.reason && e.reason.message || e.reason).slice(0, 200)));
  T.state = S => S.pt || (S.pt = { notes: [], rated: [] });
  /** How even the frames are: 90 of them, measured once per visit while nothing else runs. */
  T.measure = () => { const t = []; const f = x => { t.push(x); if (t.length < 91) requestAnimationFrame(f); else { const d = t.slice(1).map((v, i) => v - t[i]).sort((a, b) => a - b); T.frames = { middle: +d[45].toFixed(1), worst: +d[89].toFixed(1) }; } }; requestAnimationFrame(f); };
  const ASK = [['fun', 'Fun'], ['clear', 'Clear'], ['hard', 'Hard']];
  const block = (n, i) => `<div class="taps">${n ? `<b>${esc(n)}</b>` : ''}${ASK.map(q => `<div class="t"><span>${q[1]}</span><span class="seg">${[1, 2, 3, 4, 5].map(n => `<button data-act="r" data-i="${i}" data-q="${q[0]}" data-n="${n}" aria-pressed="false" aria-label="${q[1]} ${n} of 5">${n}</button>`).join('')}</span></div>`).join('')}</div>`;
  const SAY = '<p class="sm mute">1 is not at all, 5 is very much. Asked only while the test tools are on.</p>', FOOT = '<div class="row"><button class="btn" data-act="close">Skip</button><button class="btn go" data-act="ok">Done</button></div>';
  const mark = (got, b) => { got[+b.dataset.i][b.dataset.q] = +b.dataset.n; for (const x of b.parentNode.children) x.setAttribute('aria-pressed', x === b); };
  /** Comes by itself once after every round; one tap closes it. `then` runs when it is gone. Who found it easy is offered Harder. */
  T.rate = function (S, round, types, save, then) {
    const rows = types.map(t => TR.nameOf(TR.placeOf(t).id)), ids = ['round'].concat(types), got = ids.map(() => ({}));
    const keep = close => { const r = Object.fromEntries(ids.map((id, i) => [id, got[i]]).filter(([, g]) => Object.keys(g).length)); if (Object.keys(r).length) { T.state(S).rated.push({ round, r }); save(); T.send(S, true); } close(); };
    U.sheet(`<h2>How was round ${round}?</h2>${SAY}${block('', 0)}<button class="btn" data-act="harder" hidden>Too easy? Make it Harder</button><details class="each"><summary>Puzzle by puzzle</summary>${rows.map((n, i) => block(n, i + 1)).join('')}</details>${FOOT}`, {
      label: 'Rate the round', onClose: then, on: (act, b, close, el) => {
        if (act === 'r') { mark(got, b); U.$('[data-act=harder]', el).hidden = !(got[0].hard <= 2) || S.settings.pace === 'harder'; return; }
        if (act === 'harder') { TR.flow.pace('harder'); b.hidden = true; return; } keep(close);
      }
    });
  };
  /** The same three taps after a lesson, a visitor, a Climb. what: { what: 'lesson', move } · { what: 'visitor', id } · { what: 'climb', week }; test: from the tools. A Climb is asked about once. */
  T.after = function (S, what, save, then) {
    const p = T.state(S), c = S.climb, end = () => { if (what.what === 'climb') { TR.climb.back(S); save(); } then(); }; if (what.what === 'climb') what = Object.assign({}, what, c && c.test ? { test: true } : {});
    const same = x => x.what === 'climb' && x.week === what.week && !!x.test === !!what.test; if (!S.settings.playtest || (what.what === 'climb' && !what.test && (p.asked || []).some(same))) return end(); if (what.what === 'climb') p.asked = (p.asked || []).concat(what).slice(-6);
    const name = { lesson: () => 'the lesson', visitor: () => TR.places[what.id].name, climb: () => 'Climb ' + what.week }[what.what](), got = [{}];
    U.sheet(`<h2>How was ${esc(name)}?</h2>${SAY}${block('', 0)}${FOOT}`, { label: 'Rate it', onClose: end, on: (act, b, close) => { if (act === 'r') return mark(got, b); if (Object.keys(got[0]).length) { p.rated.push(Object.assign({ round: S.round }, what, { r: got[0] })); save(); T.send(S, true); } close(); } });
  };

  /* ---------- the test tools: everything there is, two taps from Play ---------- */
  const skip = (S, app, days, rounds) => {
    if (days) { S.dayShift = (S.dayShift || 0) + days; S.visit.at = 0; }
    if (rounds) { S.skipped = (S.skipped || 0) + rounds; if (S.now || !S.plan || S.plan.i) { S.round += rounds; if (S.plan) S.plan.round = S.round; } else { S.round += rounds - 1; S.plan = null; TR.composer.start(S, TR.flow.day()); } }      // a round that has begun is played to its end
    app.save(); app.go('play'); U.toast(days ? `Now ${S.dayShift} ${S.dayShift === 1 ? 'day' : 'days'} ahead.` : `This is round ${S.round} now.`);
  };
  /** A card with one notice on it, as it would come after a round. */
  const card = (S, notice) => { S.card = { sentence: { kind: 'plain', text: 'A test card.' }, round: S.round, types: [], marks: [2, 1, 2, 2], wrong: 1, n: 4, hard: false, items: [], notice, asked: true }; TR.flow.card(); };
  T.tools = function (S, app) {
    const F = TR.flow, Q = TR.moves, root = U.$('#app'), D = TR.params.draw, b = (id, t) => `<button class="card-btn" data-act="${id}">${esc(t)}</button>`, pair = TR.measure.testPair(S), late = S.draws.kinds.slice(D.early).map(i => D.list[i]), rest = D.late_open_from_round - S.round;
    const drawn = S.sealed.on, goal = S.goal || 6, seen = TR.places[S.card && S.card.place] ? S.card.place : 'order', kind = TR.registry.find(t => t.place === seen).kind;
    const DO = {
      places: () => TR.you.places(S), open: () => TR.you.open(S), pair: () => F.pairTest(), set: () => pair ? F.sealedShow(pair.kind, null, true) : U.toast('No sealed puzzles in this build.'), late: () => TR.latePage(root, S, late, () => app.go('play')),
      climb: () => { TR.climb.test(S, 0); app.save(); F.climb(); }, high: () => { TR.climb.test(S, 10); app.save(); F.climb(); }, end: () => { TR.climb.test(S, 12, true); app.save(); F.climb(); }, low: () => { TR.climb.test(S, 1, true); TR.climb.set(S, false); app.save(); F.climb(); },
      stuck: () => card(S, { what: 'stuck', end: false, kind, place: seen, change: 'lower', move: null, before: [4, 13] }), counted: () => card(S, { what: 'stuck', end: true, kind, place: seen, change: 'lower', move: null, before: [4, 13], after: [6, 8] }), still: () => card(S, { what: 'still', up: false, why: 'none', move: null }), up: () => card(S, { what: 'still', up: true, by: 1 }), yours: () => card(S, { what: 'yours', move: 'fits' }), goal: () => card(S, { what: 'goal', rounds: goal, goal }), harder: () => card(S, { what: 'harder' }), dry: () => card(S, { what: 'dry', place: seen }), decided: () => F.decidedTest(), piece: () => F.pieceTest(), hide: () => TR.hide.open(), world: () => TR.world.open(),
      d1: () => skip(S, app, 1, 0), d7: () => skip(S, app, 7, 0), r1: () => skip(S, app, 0, 1), r10: () => skip(S, app, 0, 10), r120: () => skip(S, app, 0, rest)
    };
    for (const m of TR.params.moves.order) DO['l-' + m] = () => F.lesson(m); for (const id of TR.visitors()) DO['v-' + id] = () => F.visitor(id);
    U.sheet(`<h2>Test tools</h2><p class="sm mute">What you open here counts nowhere, except “Try any place”. Days and rounds can’t be taken back.</p><div class="kit">
      <h3>Puzzles</h3><div>${b('places', 'Try any place')}${b('open', 'Open any puzzle')}${b('decided', 'What decided it?')}${b('piece', 'A kept-back idea')}</div>
      <h3>For friends</h3><div>${b('hide', 'Hide a machine')}${b('world', 'Make a world')}</div>${drawn ? '' : `
      <h3>Lessons</h3><div>${TR.params.moves.order.map(m => b('l-' + m, Q.name[m])).join('')}</div>
      <h3>Visitors</h3><div>${TR.visitors().map(id => b('v-' + id, TR.places[id].name)).join('')}</div>
      <h3>Sealed puzzles</h3><div>${b('pair', 'A pair')}${b('set', 'The solutions of a set')}${b('late', 'The scene of round 120')}</div>`}
      <h3>Climb</h3><div>${b('climb', 'From the start')}${b('high', 'From rung 11')}${b('end', 'A good card')}${b('low', 'A short one')}</div>
      <h3>On the card after a round</h3><div>${b('stuck', 'Tough lately')}${b('counted', 'Counted again')}${b('still', 'Standing still')}${b('up', 'Higher')}${b('yours', 'A question is yours')}${b('goal', 'Goal reached')}${b('harder', 'Harder?')}${b('dry', 'Nothing new here')}</div>
      <h3>Time</h3><div>${b('d1', 'A day on')}${b('d7', 'A week on')}${b('r1', 'A round on')}${b('r10', 'Ten rounds on')}${rest > 0 ? b('r120', 'To round 120') : ''}</div></div><button class="btn" data-act="close">Close</button>`, { label: 'Test tools', on: (a, x, close) => { if (!DO[a]) return; close(); if (F.screen) return; DO[a](); } });
  };

  T.note = function (S, where, save) {
    U.sheet(`<h2>A note about this screen</h2><textarea rows="4" id="nt" data-first placeholder="What did you think just now?"></textarea><div class="row"><button class="btn" data-act="close">Cancel</button><button class="btn go" data-act="ok">Keep the note</button></div>`, { label: 'Note', on: (act, b, close, el) => { const t = U.$('#nt', el).value.trim(); if (t) { T.state(S).notes.push({ at: where, t, time: new Date().toISOString() }); save(); U.toast('Kept. It goes into the playtest report.'); } close(); } });
  };
  /** Everything around the puzzles, short: the lessons and their stages, help, sealed pairs, visitors, Climb, the goal, *stuck* and the whole level, what the player wants fewer of, what was skipped with the tools. */
  T.loop = S => {
    const s = S.sealed, v = S.visitors, k = S.stuck, c = S.climb, name = x => TR.places[(TR.registry.find(t => t.kind === +x && !t.case) || {}).place] ? TR.registry.find(t => t.kind === +x && !t.case).place : x;
    return {
      pace: S.settings.pace, left: !!S.settings.left, unseen: !!S.settings.unseen, calm: !!S.settings.calm, ahead: { days: S.dayShift || 0, rounds: S.skipped || 0 }, visit: S.visit,
      lessons: S.lessons.map(l => [l.move, l.round]), questions: Object.fromEntries(Object.entries(S.moves).map(([m, x]) => [m, { step: ['not shown', 'cued', 'asked after', 'silent'][x.step], n: x.n, silent: x.silent, miss: x.miss.map(y => y[0]).join(''), own: x.own !== null && !x.bad, last: (x.last || []).join('') }])),
      helpInARow: Object.fromEntries(Object.entries(S.helped).map(([x, n]) => [name(x), n])), sealed: { on: s.on, band: s.band, done: Object.fromEntries(Object.entries(s.done).map(([x, l]) => [name(x), l.map(z => z.part[0] + (z.passed ? 'p' : z.ok)).join(' ')])), opened: Object.keys(s.opened).map(name) },
      kept: { met: S.pieces, partner: S.partner }, visitors: { met: Object.fromEntries(Object.entries(v.done).map(([id, x]) => [id, { round: x.round, marks: x.marks.join(''), knew: x.knew, stopped: x.stopped, test: !!x.test }])), now: v.now, notToday: v.notToday },
      climb: c && { week: c.week, marks: c.marks.join(''), over: c.over, stop: c.stop, test: !!c.test }, climbs: S.climbs, goal: S.goal, week: S.week, kinds: TR.climb.kinds(S),
      stuck: { on: k.on && { place: k.on.place, change: k.on.change, from: k.on.from, before: k.on.before, after: k.on.after }, past: k.past.map(x => [x.place, x.change, x.from, x.to, x.before, x.after]) }, still: S.still && { on: S.still.on, was: S.still.was, said: S.still.said, level: S.still.line.map(l => l.slice(0, 2)) }, fewer: S.fewer, notNow: S.skips, card: S.card && S.card.notice ? S.card.notice.what : null, wall: S.wall && { since: S.wall.since, tries: S.wall.tries }, shelf: S.rematch.length
    };
  };
  T.report = async function (S) {
    const rows = await TR.store.rows(), v = U.view(), p = T.state(S), by = {};
    for (const r of rows) { const b = by[r.type] || (by[r.type] = { n: 0, first: 0, second: 0, skipped: 0, helped: 0, secs: [], levels: [] }); b.n++; if (r.first) b.first++; if (r.second) b.second++; if (r.skipped) b.skipped++; if (r.help) b.helped++; b.secs.push(Math.round(r.ms / 1000)); b.levels.push(r.level); }
    for (const k in by) { by[k].secs = TR.med(by[k].secs); by[k].levels = Math.min(...by[k].levels) + '-' + Math.max(...by[k].levels); }
    return {
      format: 'playtest', app: TR.version, made: new Date().toISOString(), rounds: S.rounds, puzzles: S.puzzles, level: S.level && +S.level.G.toFixed(2), intro: S.intro, open: S.now ? [S.now.mode, S.now.step && S.now.step.type].filter(Boolean).join(' ') : null,
      device: { ua: navigator.userAgent, screen: [screen.width, screen.height], view: [v.w, v.h], dpr: devicePixelRatio, touch: navigator.maxTouchPoints, dark: matchMedia('(prefers-color-scheme: dark)').matches, text: S.settings.text, look: S.settings.look, saved: TR.store.persistent, frames: T.frames },
      ratings: p.rated, notes: p.notes, errors: T.errors.slice(-20), types: by, lines: Object.fromEntries(Object.entries(S.lines).map(([k, l]) => [k, { found: Object.keys(l.found), named: l.named && l.named.name, stops: Object.keys(l.stops) }])),
      loop: T.loop(S), log: S.debug || [], last: rows.slice(-60).map(r => [r.round, r.recipe, r.first === true ? 1 : r.passed ? 'pass' : r.skipped ? 'skip' + (r.why ? ' ' + r.why : '') : r.help ? 'help ' + r.help : r.first === null ? '' : 0, r.second === null ? '' : r.second ? 1 : 0, r.end, Math.round(r.ms / 1000), r.first === false ? r.answer : undefined])
    };
  };
  /** Sends the report to the page's own database when this is the private test page, and offers to copy it if it isn't. */
  T.send = async function (S, quiet) {
    if (quiet && !(TR.brand && TR.brand.test)) return false;      // by itself only in a test build
    const rep = await T.report(S); let stored = false;
    try { const c = globalThis.claude, db = c && c.use ? await Promise.race([c.use('db'), U.wait(quiet ? 1500 : 6000)]) : null; if (db) { await db.doc('reports/' + S.fileCode).set(JSON.parse(JSON.stringify(rep))); stored = true; } } catch (e) { /* the copy below still works */ }
    if (quiet) return stored;
    if (stored) U.toast('The report is saved on this page. That’s all.'); else await U.give(JSON.stringify(rep), 'Playtest report copied.');
    return stored;
  };
})();
