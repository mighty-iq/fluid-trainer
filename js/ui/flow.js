/* The flow: opening, rounds, the card, staying in one place, the wall, and the doors for everybody else (CONTRACTS-LOOP §3). One step at a time; everything is saved before it is shown.

   F.play(step, o)   the one way to play a puzzle. step: { type, recipe, role, slot }. o:
       mode      'round' 'intro' 'controls' 'lesson' 'sealed' 'visitor': kept in S.now · 'stay' 'rematch' 'wall' 'sent' 'climb' 'hidden' 'world': beside the round, kept in S.side[mode]
       then(result, item)   once, when the puzzle is left; result null: it couldn't be built
       item      the finished puzzle, if it isn't the one the recipe builds (sealed)
       state, before        where it was left: the values of S.now or S.side[mode]
       keep, extra          the step that is saved instead of this one, and more for the save
       save(state)          keeps the state somewhere else · test: nothing is kept and nothing is counted
       report(ok, passed)   told once, at Check or at Skip, and saved at once
       leaving()            right before the record hears of it
       screen    options for TR.itemScreen as they are; title, dots, note, cue, sealed, single, unlimited, noSkip, onLabel too
   S.here: where the player is: 'now' (S.now), a mode of S.side, 'daily', or null between puzzles. F.resume() goes back there, F.beside() is the puzzle beside the round that *Continue* opens.
   The doors: F.climb() · F.lesson(move, test) · F.visitor(id, test) · F.sealedShow(kind, back, test) · F.pairTest() · F.renew(core): what stays open after an update */
(function () {
  'use strict';
  const TR = globalThis.TR, U = TR.ui, C = TR.composer, R = TR.record, L = TR.level, N = TR.lines, M = TR.measure, Q = TR.moves, esc = TR.esc;
  const F = TR.flow = { screen: null }; let S, root;
  const P = () => TR.params, VISIT = () => P().round.visit_ends_after_minutes * 6e4, nameOf = TR.nameOf, home = () => TR.app.go('play');
  F.time = () => Date.now() + (S.dayShift || 0) * 864e5;
  F.day = () => Math.floor(F.time() / 864e5);
  F.bind = (state, el) => { S = state; root = el; };
  const save = () => TR.store.save(S);
  const show = () => { if (F.screen && F.screen.destroy) F.screen.destroy(); F.screen = null; root.onclick = root.onkeydown = null; };

  /** A visit begins with the first tap after half an hour away. */
  F.touch = function () { const now = Date.now(); if (now - S.visit.at > VISIT()) { M.visit(S, now); L.rest(S.level, F.day()); } else S.visit.at = now; };

  /* ---------- one puzzle ---------- */
  const SIDE = ['stay', 'rematch', 'wall', 'sent', 'try', 'climb', 'hidden', 'world'];      // puzzles beside the round: they never touch the open one
  const LEARN = ['round', 'stay', 'rematch'], HELP = LEARN.concat('sent', 'hidden', 'world');
  const fresh = () => ({ lit: [], marks: [], rose: [], second: 0, rematch: false, named: null, joined: [], wrong: 0, n: 0, ms: 0, pace: 0, seq: [], dry: null, from: {} })      /* from: how high each hill stood before this round's first try there */, tally = () => S.tally = Object.assign(fresh(), S.tally);
  function puzzle(step, o) {
    const mode = o.mode || 'round', side = SIDE.includes(mode), item = o.item || TR.remake(step.recipe); if (!item) { TR.playtest.errors.push('cannot rebuild ' + step.recipe); return o.then(null); }
    if (!step.shown) item.guide = /^_(controls|first_)/.test(item.idea) ? item.guide : null;
    const day = F.day(), counts = step.role === 'practice' && !step.shown, asks = LEARN.includes(mode) ? Q.mode(S, step, item) : null, sum = side || o.test ? fresh() : tally(); let info = o.before || null;
    const report = (ok, passed) => { if (!o.report || (info && info.told)) return; info = Object.assign({}, info, { told: true }); o.report(ok, passed); };
    show(); document.body.dataset.at = 'item'; if (!o.test) S.here = side ? mode : 'now';
    F.screen = TR.itemScreen(root, item, Object.assign({
      dots: o.dots, title: o.title, note: o.note, role: step.role, state: o.state, unlimited: o.unlimited, sealed: o.sealed, single: o.single, noSkip: o.noSkip, onLabel: o.onLabel, count: counts || step.role === 'piece', why: LEARN.includes(mode) && (counts || step.role === 'piece'), left: !!S.settings.left,
      cue: asks && asks.stage === 'cued' ? Q.name[asks.move] : o.cue ? Q.name[o.cue] : null, after: !!(asks && asks.ask), help: HELP.includes(mode) && !step.shown && step.role !== 'lesson', helpKnown: !!S.seen.help, onHelpKnown: () => { S.seen.help = 1; save(); }, quick: HELP.includes(mode) && !step.shown && step.role !== 'lesson',
      onState: st => {
        F.touch(); if (o.save) o.save(st); else if (!o.test) { const x = Object.assign({ mode, step: mode === 'controls' ? S.plan.step : o.keep || step, state: st, before: info }, o.extra); x.t = Date.now(); if (side) (S.side = S.side || {})[mode] = x; else S.now = x; }
        save();
      },
      onFirst: (ok, answer) => {
        if (o.report) { report(TR.places[item.place].judge(item, answer).right, false); return { expected: null }; }
        if (step.look !== undefined) { info = { expected: step.exp === undefined ? null : step.exp }; return { expected: info.expected }; }      // kept back: only the log hears of it
        if (!counts || !LEARN.concat('intro').includes(mode)) return { expected: null };
        const a = R.first(S, step, item, ok, day, !ok && R.quick(item, answer)); info = { before: a.before, expected: a.expected, marks: a.marks, rose: a.rose };
        sum.n++; if (!ok) sum.wrong++; for (const x of a.marks) sum.marks.push({ place: item.place, level: x }); if (a.rose && !sum.rose.includes(item.place)) sum.rose.push(item.place); const h = TR.hillOf(item.place); if (a.before && sum.from[h] === undefined) sum.from[h] = a.stood;
        return { expected: a.expected };
      },
      onFitsNote: t => { if (S.settings.playtest) { TR.playtest.state(S).notes.push({ at: 'my rule fits: ' + item.recipe, t: t || '(no words)', time: new Date().toISOString() }); save(); } },
      objects: () => counts && R.objects(S),
      onUndoFirst: () => { if (info && info.before) { R.undo(S, item, info.before); sum.marks = sum.marks.filter(x => x.place !== item.place); info = null; } save(); },
      onPause: () => pause(step, item, o),
      onDone: r => {
        F.screen = null; document.body.dataset.at = ''; if (!o.test) S.here = null; if (side) { if (S.side) delete S.side[mode]; } else if (!o.save && !o.test) S.now = null;
        if (o.report) report(r.solved && !r.passed, r.passed); if (!o.test) row(step, item, r, info, o, asks); if (o.leaving) o.leaving();
        const learn = LEARN.concat('intro').includes(mode) && !step.shown && (counts || step.role === 'case'), out = learn || mode === 'wall' ? R.left(S, step, item, r, day) : { lit: false };
        if (learn && mode !== 'intro') { Q.first(S, step, item, r, day); helped(step, r); }
        if (learn && counts) { sisters(step, item, r); if (r.first !== null && !r.fits) { const t = TR.type(step.type); sum.ms += r.ms; sum.pace += t.secs[1] * (S.speed || 1) * 1000; R.pace(S, step, r.ms); } }
        if (mode === 'round') sum.seq.push(r.skipped ? 'skip' : r.first ? 2 : r.solved ? 1 : 0); if (counts && S.seen['dry:' + item.place] !== TR.trained(item.place).length && C.known(S, step.type)) sum.dry = step.type; if (r.solved && r.first === false) sum.second++; if (step.rematch && r.solved && !r.helped) sum.rematch = true;
        if (out.lit) { sum.lit.push(item.place); TR.sound.play('place'); }
        if (step.role === 'case' && !r.skipped) { S.seenSettings = S.seenSettings || {}; S.seenSettings[item.setting] = (S.seenSettings[item.setting] || 0) + 1; }
        o.then(r, item); save(); if (out.askFewer) fewer(TR.type(step.type));
      }
    }, o.screen));
  }
  /** After five in a row with help, once. */
  function helped(step, r) { if (!r.helped || S.seen.alone || !(S.helped[TR.type(step.type).kind] >= P().loop.helped_in_a_row_before_a_word)) return; S.seen.alone = 1; U.toast('Only the ones you do alone lift a hill.'); }
  function row(step, item, r, info, o, asks) {
    const role = ['round', 'stay', 'rematch'].includes(o.mode || 'round') ? step.shown ? 'lesson' : step.role : o.mode;
    TR.store.addRow(Object.assign({ round: S.round, place: S.plan ? S.plan.i : S.intro, type: step.type, recipe: item.recipe, level: item.level, difficulty: +L.difficulty(item).toFixed(2), expected: info && info.expected !== null && info.expected !== undefined ? +info.expected.toFixed(3) : step.pair && step.exp !== undefined ? step.exp : null,
      role, view: innerWidth + 'x' + innerHeight, first: r.first, answer: r.firstAnswer, end: r.end, second: r.second, solved: r.solved, tapMs: r.tapMs, ms: r.ms, refuted: r.refuted, trap: r.trap, tests: r.tests, law: item.law ? { id: item.law.id, without: r.without, turned: item.law.turned, open: item.law.open } : null, skipped: r.skipped, fits: r.fits, setting: item.setting,
      help: r.help || 0, move: asks ? asks.move : item.trap ? item.trap.move : null, stage: asks ? asks.stage : null, asked: r.asked || null, passed: !!r.passed }, r.why ? { why: r.why } : {}, step.part ? { part: step.part } : {}, step.rematch ? { rematch: true } : {}, step.pair ? { pair: step.pair, met: step.met || 0 } : {}, step.guided ? { guided: true } : {}));
  }
  /** Asked at every third "Not now" to the same type. What it says is true of this type alone, and so is the wish; the way back stands under You. */
  const fewer = t => U.sheet(`<h2>Fewer of these?</h2><p>${Up(NUM[S.skips[t.id]] || String(S.skips[t.id]))} times you said “Not now” to <b>${esc(nameOf(t.place))}</b>.</p><div class="row"><button class="btn" data-act="no">Keep them</button><button class="btn go" data-act="yes">Fewer</button></div><p class="sm mute">You can take it back under You.</p>`, { label: 'Fewer of these', on: (a, b, close) => { if (a === 'yes') C.askFewer(S, t.id); close(); }, onClose: save });

  function pause(step, item, o) {
    const pace = ['round', 'intro', 'controls', 'stay'].includes(o.mode || 'round'), send = step.role === 'practice' && M.free(item);
    U.sheet(`<h2>Paused</h2><p class="sm mute">${esc(nameOf(item.place))}. Everything stays as it is.</p><button class="btn go" data-act="close" data-first>Go on</button>${pace ? `<div class="row paces" role="group" aria-label="How hard">${paces('btn', 'data-act')}</div>` : ''}${send ? '<button class="btn" data-act="send">Send this puzzle</button>' : ''}<button class="btn" data-act="home">Leave for now</button>`, {
      label: 'Paused', onClose: () => { if (F.screen && F.screen.wake) F.screen.wake(); }, on: (a, b, close) => {
        if (a === 'home') { close(); leave(); }
        else if (a === 'send') F.send(item.recipe);
        else { close(); F.pace(a); }
      }
    });
  }
  const leave = () => { show(); document.body.dataset.at = ''; save(); home(); };
  /* ---------- back again ---------- */
  const OPEN = ['rematch', 'stay', 'sent', 'hidden', 'world'];
  /** The puzzle beside the round that was open last, if it is younger than the open one of the round: its mode, or null. The Climb, the wall and the Daily Machine have a tile of their own. */
  F.beside = () => { const s = S.side || {}, t = x => x && x.t || 0, m = OPEN.filter(k => s[k] && s[k].t).sort((a, b) => t(s[b]) - t(s[a]))[0]; return m && t(s[m]) > t(S.now) ? m : null; };
  F.dropBeside = () => { const m = F.beside(); if (m) { delete S.side[m]; save(); } };
  /** Opens what lies beside the round. */
  F.side = m => {
    const x = S.side && S.side[m]; if (!x) return home(); if (m === 'stay') return F.stay(x.step.type); if (m === 'sent') return F.sent(x.step.recipe); if (m === 'hidden') return F.hidden(x.code); if (m === 'world') return F.world(x.world); if (m === 'climb') return F.climb(); if (m === 'wall') return F.wall();
    const i = S.rematch.findIndex(q => q.type === x.step.type && q.idea === x.step.recipe.split('~')[2]); if (i >= 0) return F.rematch(i); delete S.side[m]; home();
  };
  /** The app was closed a moment ago, in the middle of something: the same screen again, paused. False if there is nothing to go back to. */
  F.resume = () => {
    if (TR.hide && TR.hide.resume && TR.hide.resume()) return true;
    const h = S.here; if (!h || Date.now() - S.visit.at > VISIT() || !(h === 'now' ? S.now : h === 'daily' ? S.daily[TR.daily.number(F.time())] && S.daily[TR.daily.number(F.time())].now : S.side && S.side[h])) return false;
    if (h === 'now') F.on(true); else if (h === 'daily') F.daily(); else F.side(h);
    const f = F.screen; if (f && f.pause && ['answer', 'second'].includes(f.state.phase)) f.pause(); return true;
  };
  /** One line on Play for who comes back on another day: what is new, and what waits. Never a word about the days between. */
  F.back = () => {
    const n = TR.daily.number(F.time()), d = S.daily[n], daily = !!(TR.dailyDays && TR.dailyDays.length) && !(d && (d.done || d.now || d.stage)), climb = TR.climb.tile(S, F.time()).fresh, k = S.rematch.length;
    const fresh = daily && climb ? 'The Daily Machine is new, and this week’s Climb is open.' : daily ? 'The Daily Machine is new.' : climb ? 'This week’s Climb is open.' : '';
    const waits = S.wall ? 'Your wall still stands.' : S.now && S.now.step ? 'Your open puzzle is still there.' : k ? `${k > 1 ? `${Up(NUM[k] || String(k))} rematches wait` : 'A rematch waits'} for you.` : 'Everything is where you left it.';
    return [fresh, waits].filter(Boolean).join(' ');
  };
  /** One line on Play after "Enough for now": what waits, and that it waits. The first wall is introduced here. */
  F.bye = () => {
    const n = TR.daily.number(F.time()), d = S.daily[n], day = F.day(), w = S.wall && day - S.wall.since, c = S.climb && S.climb.over && !S.climb.test, l = [];
    if (TR.dailyDays && TR.dailyDays.length && S.rounds) l.push(d && d.done ? `The next Daily Machine comes ${TR.daily.next(F.time())}.` : 'Today’s Daily Machine is still there.');
    if (S.wall && !S.seen.wall && !(S.walls || []).length) { S.seen.wall = 1; l.splice(0, 9, 'New under Rematch: the wall, one of the hardest puzzles here. It stands until you crack it.'); save(); }
    else if (S.wall && w >= 1) l.push(`The wall has stood for ${w === 1 ? 'a day' : w + ' days'}.`); else if (c) l.push('On Monday: a new Climb.'); else if (S.wall) l.push('The wall stands.');
    return l.length ? 'See you. ' + l.join(' ') : 'See you. Everything stays where it is.';
  };
  /* ---------- easier, usual, harder ---------- */
  const PACE = { easier: 'Easier', normal: 'Usual', harder: 'Harder' };
  /** The choices, with the one that is on; "Usual" is there while one of the others is on. For the card and for Play: a tap on [data-go] calls F.pace. */
  F.paceRow = () => `<div class="pace" role="group" aria-label="How hard">${paces('link sm', 'data-go')}</div>`;
  const paces = (cls, attr) => Object.keys(PACE).filter(a => a !== 'normal' || S.settings.pace !== 'normal').map(a => `<button class="${cls}" ${attr}="${a}"${a === 'normal' ? '' : ` aria-pressed="${S.settings.pace === a}"`}>${S.settings.pace === a && a !== 'normal' ? U.icon('ok') : ''}${PACE[a]}</button>`).join('');
  /** Sets what was tapped: 'easier', 'normal' or 'harder'. The puzzle that waits (on the card, on Play, behind a guided one) is dealt anew for it, unless it prepares a line. */
  F.pace = a => {
    if (!PACE[a] || S.settings.pace === a) return; if (S.settings.pace === 'harder') S.askedHarder = S.round; S.settings.pace = a; const at = document.body.dataset.at, n = S.now, waits = n ? n.mode === 'controls' && !!(n.step && n.step.recipe) : !!S.plan && (at === 'card' || at === 'page'); let dealt = true;
    if (waits) { S.now = null; dealt = !!(C.again && C.again(S)); S.now = n ? Object.assign(n, { step: S.plan.step }) : null; } save();
    if (at === 'card') F.card(); else if (at === 'page') TR.app.redraw();
    U.toast((a === 'normal' ? 'Back to the usual' : PACE[a]) + (S.intro < P().first_session.before_the_map.length ? ' from the first round on.' : dealt ? ' from the next puzzle on.' : ' from the puzzle after this one.'));
  };
  F.send = recipe => { const b = TR.brand; U.give(`Can you crack this one?\n${b.address ? b.address + '#p=' + recipe : 'Code: ' + recipe}\nMade by the Chimera community: <${b.chimera}>`, 'Copied. Send it to a friend.'); };

  /* ---------- on ---------- */
  /** Goes to whatever is due: what is open, a card that wasn't read to its end, the opening, a visitor, the round. */
  F.on = function (round) {
    F.touch(); const n = S.now, b = round ? null : F.beside(); if (b) return F.side(b);
    if (n && n.mode === 'intro') return intro(n); if (n && n.mode === 'lesson' && n.move) return lesson({ what: 'lesson', move: n.move }, n); if (n && n.mode === 'visitor') return visitor(n.id, n); if (n && n.mode === 'where') return where(n); if (n && n.mode === 'line' && S.plan.step) return step(n);
    if (n && n.step && n.mode !== 'lesson') return step(n); S.now = null;
    if (S.card && S.card.notice && ['opens', 'solutions'].includes(S.card.notice.what)) return F.card();
    if (R.intro(S)) return intro();
    if (!S.plan) { C.start(S, F.day()); save(); } go();
  };
  /** The planned round, or a visitor before it. */
  function go() { S.card = null; const id = M.visitorDue(S, F.day()); if (id) return visitor(id); step(); }
  function intro(n) {
    const s = R.intro(S); if (!s) return found();
    puzzle(s, { mode: 'intro', title: '', state: n && n.state, before: n && n.before, noSkip: true, then: (r, item) => { if (r && item.law && (r.solved || r.tries > 1)) N.met(S, item, TR.hillOf(item.place), 0, true, r.first); S.intro++; save(); intro(); } });
  }
  /** After the opening: the map appears with the first two lights. */
  function found() {
    for (const p of ['teach', 'order']) { const x = C.place(S, p); if (!x.lit) x.lit = F.day(); if (!x.gauge) x.gauge = 1; }
    S.tally = null; if (!S.plan) C.start(S, F.day()); save(); TR.sound.play('place');
    U.full(root, `<h1 class="come">This is your map.</h1><p class="come" style="animation-delay:.15s">Two places so far. Every place you crack rises out of the paper, and the more lines around it, the higher you stand there.</p><div class="come first-map" style="animation-delay:.3s">${TR.map.svg(S, { crop: [0, 0, 360, 350], grow: true })}</div><p class="mute sm come" style="animation-delay:.5s">A round takes most people five to eight minutes. Stop whenever you like. Nothing is lost if you stay away.</p><p class="sm come" style="animation-delay:.5s">${TR.brand.chimeraLine} Say hi: <a href="${TR.brand.chimera}" target="_blank" rel="noopener"><b>discord.gg/chmr</b></a></p>`, 'Start the first round', () => step());
  }
  const dots = () => S.plan ? [S.plan.slots.length, S.plan.i] : null;
  /** The step is over and nothing was tried in it: a line, a lesson, the controls, a sealed pair. */
  const over = s => { S.now = null; tally().seq.push('other'); C.left(S, s, null, null, F.day()); save(); };
  /** The step the plan is at. n: what S.now holds of it. */
  function step(n) {
    const p = S.plan, s = p.step; if (!s) return next();
    if (s.what === 'line') return line(s, n); if (s.what === 'lesson') return lesson(s); if (s.what === 'sealed') return sealed(s, n);
    if (s.what === 'controls') return guided(s, s.guides.map(name => [name, C.seenKey(s.type, name)]), n, () => { over(s); next(); });
    if (n && n.mode === 'round') return round(s, n);
    const item = TR.remake(s.recipe), list = item && !TR.type(s.type).case ? C.guides(S, s.type, item.idea, item) : []; if (!list.length) return round(s); guided(s, list, n, () => step());      // the puzzle behind the guided one may be another one by then (Harder)
  }
  const round = (s, n) => puzzle(s, { mode: 'round', dots: dots(), state: n && n.state, before: n && n.before, then: (r, item) => { if (!r) { S.plan.i++; S.plan.step = null; } else C.left(S, s, item, r, F.day()); next(); } });
  /** Easy puzzles that show how a screen works, each once: list = [[script name, its key in S.seen]]. They come before the step s, which is kept. */
  function guided(s, list, n, then) {
    const g = list.find(x => !S.seen[x[1]]), it = g && TR.scripted(s.type, g[0]); if (g && !it) { S.seen[g[1]] = 1; return guided(s, list, null, then); } if (!g) return then();
    puzzle({ what: 'puzzle', type: s.type, recipe: it.recipe, role: 'lesson', slot: 'controls' }, { mode: 'controls', keep: s, extra: { name: g[0] }, state: n && n.name === g[0] ? n.state : null, title: (S.places[it.place] && S.places[it.place].n ? '' : 'New: ') + nameOf(it.place), then: () => { S.seen[g[1]] = 1; save(); guided(s, list, null, then); } });
  }
  const next = () => deal() ? step() : finish();
  /** The next puzzle of the round, or null at its end. It is saved before anything else is shown, so that Play always has a picture of what comes. */
  function deal() {
    const s = S.plan.i < S.plan.slots.length ? C.fill(S, F.day()) : null; if (s && !S.visit.easier && S.settings.pace !== 'harder' && L.hard(S.level) && R.easier(S, s)) { S.visit.easier = true; U.toast('The next ones are a little easier. You can tap Harder any time.'); }      // once a visit, and only when it is so
    save(); return s;
  }
  function line(s, n) {
    show(); TR.lineScreen(root, S, s.law, n && n.mode === 'line' ? n : null, first => { S.now = { mode: 'line', first, t: Date.now() }; S.here = 'now'; F.touch(); save(); }, x => { N.name(S, s.law, x.name, S.round, F.day()); tally().named = s.law; S.shownLine = s.law; TR.store.addEvent({ what: 'line', law: s.law, name: x.name, firstTap: x.first, round: S.round }); over(s); next(); });
  }
  /** Three taps after a lesson, a visitor or a ladder while playtest mode is on (js/ui/playtest.js). */
  const rate = (what, then) => S.settings.playtest && TR.playtest.after ? TR.playtest.after(S, what, save, then) : then();
  function lesson(s, n, test) {
    show(); let now = n || null; const keep = x => { now = Object.assign({ mode: 'lesson', move: s.move }, now, x, { t: Date.now() }); if (!test) { S.now = now; S.here = 'now'; F.touch(); save(); } };
    const play = (p, o) => new Promise(ok => puzzle(p, { mode: 'lesson', dots: test ? null : dots(), title: 'Lesson', cue: o.cue ? s.move : null, state: o.state, save: st => keep({ step: p, state: st }), test, then: (r, item) => { if (item && !test) C.saw(S, item); show(); ok(r); } }));      // its idea has been met, though nothing counts it
    TR.lessonScreen(root, S, s.move, { play, save: keep, state: n }, () => {
      show(); if (!test) S.here = null; if (test) return rate({ what: 'lesson', move: s.move, test }, home);
      Q.taught(S, s.move, F.day()); over(s); const more = deal(); rate({ what: 'lesson', move: s.move }, () => more ? step() : finish());
    });
  }

  /* ---------- what is only measured ---------- */
  /** One or two sealed puzzles behind one dot. n: what S.now holds. k: which one, in a test. */
  function sealed(s, n, k) {
    show(); if (n && n.mode === 'sealed') k = n.at; else if (!s.test) k = M.at(S, s); const st = n && n.mode === 'sealed' ? n : null;
    if (k >= s.list.length) { if (s.test) return leave(); over(s); return next(); }
    if (!st && !k && (s.test || !S.sealed.seenPage)) return TR.sealedPage(root, s.list.length, () => { if (!s.test) { S.sealed.seenPage = true; save(); } sealed2(s, null, k); });
    sealed2(s, st, k);
  }
  function sealed2(s, st, k) {
    const x = s.list[k], item = M.item(S, s, k); if (!item) { if (s.test) return leave(); over(s); return next(); }
    puzzle({ what: 'puzzle', type: x.type, recipe: x.recipe, role: 'sealed', slot: 'sealed', part: s.part }, {
      mode: 'sealed', item, keep: s, extra: { at: k }, test: s.test, sealed: true, dots: s.test ? null : dots(), note: s.list.length > 1 ? `${k + 1} of ${s.list.length}` : '', state: st && st.state, before: st && st.before,
      report: (ok, passed) => M.sealed(S, s, k, ok, F.day(), passed), then: r => { if (r && r.passed) U.toast('Noted.'); sealed(s, null, k + 1); }
    });
  }
  F.pairTest = function () { if (S.sealed.on) return; F.touch(); const s = M.testPair(S); if (!s) return U.toast('No sealed puzzles in this build.'); sealed(s, null, 0); };
  /** The twelve solutions of a finished kind. back(): where to go afterwards. test: also when the set isn't done. */
  F.sealedShow = function (kind, back, test) {
    if (test && S.sealed.on) return;
    let list = M.set(S, kind); if (!list && test) { const l = M.standIns(TR.params.draw.before + TR.params.draw.after); list = l.length ? l.map(item => ({ item, ok: 0 })) : null; }      // the test tools never show a real sealed puzzle: these come from ideas that were given up
    if (!list) return U.toast('They open when the set is done.'); show(); document.body.dataset.at = 'page'; TR.setPage(root, nameOf(list[0].item.place), list, () => { show(); (back || home)(); });
  };
  /** A visitor: before the planned round, which stays as it is. test: from the tools, it counts nowhere. */
  function visitor(id, n, test) {
    show(); const real = S.visitors.now; if (test) S.visitors.now = null; const back = () => { show(); if (test) S.visitors.now = real; document.body.dataset.at = ''; save(); };
    const recipe = x => { const it = TR.scripted(id, 'v' + Math.min(P().visitors.items, (x.got || []).length + 1)); return it && it.recipe; };
    TR.visitorScreen(root, S, id, {
      test, state: n || null, pause: () => { back(); home(); },
      save: x => { if (!test) S.here = x ? 'now' : null; if (!test) S.now = x ? Object.assign({ mode: 'visitor', id, step: { what: 'visitor', type: id, recipe: recipe(x) } }, x, { t: Date.now() }) : null; F.touch(); save(); },
      play: (rec, screen) => new Promise(ok => puzzle({ what: 'puzzle', type: id, recipe: rec, role: 'visitor', slot: 'visitor' }, { mode: 'visitor', sealed: true, state: screen.state, save: screen.onState, test, screen: Object.assign({}, screen, { onState: st => { F.touch(); screen.onState(st); } }), then: ok }))
    }, x => {
      back(); if (!test) S.here = null; if (test) return rate({ what: 'visitor', id, test }, home);
      if (x.later) { M.notToday(S); save(); return step(); }
      S.now = null; const goal = C.notice(S, F.day());
      S.card = { round: S.round, visitor: id, sentence: { kind: 'visitor', text: 'A visitor came by: ' + nameOf(id) + '.' }, types: [], marks: [], wrong: 0, n: 0, hard: false, items: [], notice: goal && goal.what === 'goal' ? goal : null, many: stopHere() }; if (S.card.notice) C.told(S, S.card.notice);
      save(); rate({ what: 'visitor', id }, F.card);
    });
  }

  /* ---------- the end of a round ---------- */
  function finish() {
    const plan = S.plan, fin = C.finish(S, F.day()), t = tally(); t.joined = fin.joined; if (fin.joined.length) { S.shownLine = fin.joined[0]; TR.sound.play('line'); }
    S.visit.rounds++; if (S.visit.rounds === 1) S.visits = (S.visits || 0) + 1; S.now = { mode: 'where', where: fin.where, told: !fin.where, t: Date.now() }; S.here = 'now'; save(); where(S.now);
  }
  /** "Where?", if it is asked. What was told is told; closing the app here ends the round once. */
  function where(n) {
    const w = n.where, plan = S.plan; if (n.told || !w) return close(); show();
    TR.whereScreen(root, S, plan, w, x => {
      const it = plan.items.find(i => i.recipe === w.recipe), k = w.key; if (k && N.where(S, w.law, k, x.right, it && it.first, F.day()) === 'yours') { TR.sound.play('place'); U.toast('This line is yours now.'); }
      TR.store.addEvent({ what: 'where', law: w.law, key: k, right: x.right, shown: x.shown, round: S.round }); S.shownLine = w.law; n.told = true; save();
    }, close);
  }
  function close() {
    const plan = S.plan, t = tally(), hard = L.hard(S.level), day = F.day(), notice = C.notice(S, day) || (hard ? null : wallDates(day) || quick() || dry(t)); if (notice) C.told(S, notice);
    S.here = null; S.card = { many: stopHere(), sentence: R.sentence(S, t), round: S.round, types: [...new Set(plan.types)], marks: t.seq.length ? t.seq : plan.items.map(i => i.skipped ? 'skip' : i.one ? 2 : i.solved ? 1 : 0), wrong: t.wrong, n: t.n, hard, items: plan.items.map(i => i.recipe), notice, rose: R.rises(S, t) };
    S.now = null; S.tally = null; C.start(S, day); save(); if (notice && notice.what === 'yours') TR.sound.play('place'); F.card();
  }

  /** After four rounds in a row, once a visit: how many it were. */
  function stopHere() { if (S.visit.said || S.visit.rounds < P().round.suggest_stop_after) return 0; S.visit.said = true; return S.visit.rounds; }

  /* ---------- the one notice of a card ---------- */
  /** The player has met every idea a place of this round has around their height, exactly when the sheet of its hill says so (TR.composer.known): said once, and again only when new ideas have come and gone. */
  const dry = t => { const id = TR.type(t.dry) && TR.type(t.dry).place, n = id && TR.trained(id).length; if (!n || !S.places[id].n || S.seen['dry:' + id] === n || !C.known(S, t.dry)) return null; S.seen['dry:' + id] = n; return { what: 'dry', place: id }; };
  /** Most of the last first tries were right and took next to no time (TR.record.tooEasy), also during the start. Who doesn't take it isn't asked again for thirty rounds, and neither is who has just come back from Harder. */
  function quick() {
    if (!R.tooEasy(S) || S.round - (S.askedHarder === undefined ? -99 : S.askedHarder) < P().loop.quick_round.every_rounds) return null;
    S.askedHarder = S.round; return { what: 'harder' };
  }
  const WALL = P().wall.cracked_sisters, walls = () => (S.walls || []).concat(S.wall || []);
  /** The puzzles with the idea of a wall, first tries only. */
  function sisters(step, item, r) { for (const w of walls()) if (!w.told && w.type === step.type && w.recipe.split('~')[2] === item.idea && (r.first !== null || r.helped)) w.sisters = (w.sisters || []).concat(r.first ? 1 : 0).slice(-WALL[1]); }
  const date = d => new Date(d * 864e5).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC' });
  /** Three of the last four sisters of a wall were solved first time: both dates, once. */
  function wallDates(day) { const w = walls().find(x => !x.told && x.sisters && x.sisters.length === WALL[1] && TR.sum(x.sisters) >= WALL[0]); if (!w || w.since === day) return null; w.told = day; return { what: 'wall', since: w.since, day, right: TR.sum(w.sisters), fell: w.solved !== null && w.solved !== undefined }; }
  const list = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1], kindName = k => { const t = TR.type(M.typeOf(k)) || TR.registry.find(x => x.kind === k && !x.case); return t ? nameOf(t.place, true) : ''; }, stop = x => /[?!.]$/.test(x) ? x : x + '.';
  /** Its words, a button and whether it brings an invitation. */
  const WORDS = {
    opens: n => ({ text: n.kinds.length > 1 ? `New in your rounds from now on: ${stop(list(n.kinds.map(kindName)))}` : `New in your rounds from now on: ${stop(kindName(n.kinds[0]))}` }),
    solutions: n => ({ text: `${kindName(n.kind)}: the twelve that nobody can practise are done. Their solutions are open.`, go: ['set', 'Look at them'] }),
    yours: n => { const m = Q.mine(S).find(x => x.move === n.move); return { text: `“${Q.name[n.move]}” is yours now. ${m ? TR.pool.misses(m.misses) : ''}`, invite: true }; },
    goal: n => ({ text: n.goal && n.rounds > n.goal ? `${n.rounds} rounds this week. Your goal was ${n.goal}.` : `${n.rounds} rounds this week. That was your goal.` }),
    stuck: n => {      // every count is of the whole kind, so the words are about the kind too, as soon as the player knows two places of it
      const name = n.place ? nameOf(n.place) : kindName(n.kind), many = S.open.filter(t => TR.type(t) && !TR.type(t).case && TR.type(t).kind === n.kind).length > 1, who = many ? `Puzzles like “${name}”` : name;
      return { text: n.end ? `${who}, counted again: ${n.after[0]} of ${n.after[1]} right first time. Before: ${n.before[0]} of ${n.before[1]}.${n.change === 'lower' ? n.stays ? many ? ' They stay one step lower.' : ' It stays one step lower.' : many ? ' They go up a step again.' : ' It goes up a step again.' : ''}` : `${who} ${many ? 'have' : 'has'} been tough lately. ${n.change === 'cue' ? `“${Q.name[n.move]}” stands there with you again.` : `For ${P().stuck.change_for_rounds} rounds ${many ? 'they come' : 'it comes'} one step lower.`}`, invite: !n.end, lead: 'Ask how others see it:' };
    },
    still: n => { const W = P().stuck.whole, long = `for ${P().stuck.change_for_rounds} rounds`; return n.up ? { text: `Your puzzles are about ${n.by > 1 ? (NUM[n.by] || n.by) + ' heights' : 'one height'} harder than ${W.after_puzzles} puzzles ago.`, invite: true } : { text: `Your puzzles are about as hard as ${W.after_puzzles} puzzles ago. ${{ quick: () => `Many misses were the quick answer, so “${Q.name[n.move]}” stands there with you again.`, easy: () => `Hardly any puzzle was hard for you, so ${long} every round has a hard one.`, same: () => `Half of the last ${W.look_back} came from ${NUM[W.same_places]} places, so ${long} others come first.`, none: () => `So ${long} the mix changes: kinds you haven’t seen for long come first.` }[n.why]()}`, invite: true, lead: 'Ask what helped others:' }; },
    dry: n => ({ text: `You’ve met every idea near your height in ${stop(nameOf(n.place))} Now they come back with new pictures.` }),
    wall: n => ({ text: `The wall of ${date(n.since)}: by ${date(n.day)} you had solved ${NUM[n.right]} of the last four with the same idea, first try.${n.fell ? '' : ' It still stands.'}` }),
    harder: () => ({ text: 'That was quick. Harder?', go: ['harder', 'Harder'] })
  }, NUM = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
  const Up = x => x[0].toUpperCase() + x.slice(1), chimera = `<a class="link sm" href="${TR.brand.chimera}" target="_blank" rel="noopener">Chimera on Discord</a>`;
  /** The next puzzle, small, with an empty answer. Whatever is open shows the player's own work and never a solution. */
  F.peek = function (w, h, home) {
    const m = home && F.beside(), n = m ? S.side[m] : S.now && S.now.step ? S.now : null, s = n ? n.step : S.now && S.now.mode ? S.now : S.plan && S.plan.step, words = x => `<p class="loop-say">${x}</p>`; if (!s) return '';
    if (s.mode === 'where') return words('One of your lines may run through this round. Where?');
    if (s.what === 'line' || s.mode === 'line') return words('Three puzzles, one thought.<br>Which one?'); if (s.what === 'lesson' || s.mode === 'lesson') return `<div class="voice" style="max-width:300px">${U.voice}<p>I’ll show you how it’s done. I’m sure.</p></div>`;
    if (s.what === 'visitor') { const p = TR.places[n.id]; return `<div class="loop-cover">${p.cover ? p.cover() : ''}${words(esc(p.name))}</div>`; }
    try {
      if (n && n.mode === 'world') return words('A world of puzzles.'); if (n && n.mode === 'hidden') return TR.hide.peek(n.code, w, h); const it = s.what === 'sealed' ? M.item(S, s, n && n.at !== undefined ? n.at : Math.min(M.at(S, s), s.list.length - 1)) : s.what === 'controls' ? TR.scripted(s.type, s.guides.find(g => !S.seen[C.seenKey(s.type, g)]) || s.guides[0]) : TR.remake(s.recipe);
      const p = TR.places[it.place], st = n && n.state && n.state.work && n.mode !== 'controls' ? n.state : null, work = st ? st.work : p.start(it); return p.plate(it, work, { w, h }).replace(/data-(do|k)="[^"]*"/g, '');
    } catch (e) { return ''; }
  };
  /** The hills that rose in this round, from where to where: four of them, and how many more. */
  const rose = l => !l || !l.length ? '' : `<ul class="rose" aria-label="Higher after this round">${l.slice(0, 4).map(([h, a, b, kept]) => `<li><b>${esc(TR.nameOf(h, true))}</b> ${b > a ? `${a} <i aria-label="to">→</i> ${b}` : ''}${kept ? `<span>${b > a ? ', ' : ''}kept ${kept}</span>` : ''}</li>`).join('')}${l.length > 4 ? `<li>+${l.length - 4}</li>` : ''}</ul>`;
  F.card = function () {
    show(); const c = S.card, s = c.sentence, no = c.notice;
    if (no && no.what === 'opens' && no.first && !no.seen) return TR.latePage(root, S, no.kinds, () => { no.seen = true; c.notice = null; save(); F.card(); });
    document.body.dataset.at = 'card'; const w = U.view().wide ? Math.min(innerWidth, 620) / 2 - 44 : Math.min(innerWidth, 560) - 66, crop = cropFor(s), many = c.many, say = no && WORDS[no.what] ? WORDS[no.what](no) : null, share = !c.hard && (s.kind === 'named' || s.kind === 'mark');
    const invite = share ? `<div class="invite"><button class="link sm" data-go="tell">Copy it to share</button>${say && say.invite ? '' : chimera}</div>` : '';
    const word = say ? `<div class="word" role="status"><span>${esc(say.text)}</span>${say.go || say.invite ? `<div class="row">${say.go ? `<button class="link sm" data-go="${say.go[0]}">${say.go[1]}</button>` : ''}${say.invite ? (say.lead ? `<span class="ask-them">${say.lead} ${chimera}</span>` : chimera) : ''}</div>` : ''}</div>` : '', goal = TR.goal ? TR.goal.line(S) : '';
    const marks = c.marks || [], row = marks.map(m => `<i class="m${m}"></i>`).join(''), of = marks.filter(m => m !== 'other').length, got = marks.filter(m => m > 0).length;
    root.innerHTML = `<div class="full"><div class="in" style="align-content:safe center"><div class="card come"><div class="see">${TR.map.svg(S, { crop, line: S.shownLine, label: s.kind === 'named', grow: s.kind === 'named' || s.kind === 'dotted' || ['lit', 'gauge', 'mark', 'back'].includes(s.kind) })}</div><div class="txt"><p class="done"><span>${c.visitor ? 'It counts as a round' : `Round ${c.round} is done`}</span>${row ? `<span class="tries" role="img" aria-label="${got} of ${of} puzzles solved">${row}</span>` : ''}</p><p class="big">${esc(s.text)}</p>${rose(c.rose)}${many ? `<p class="mute sm">${Up(NUM[many] || String(many))} rounds in a row. A good place to stop.</p>` : ''}${word}${goal ? `<div class="goal">${goal}</div>` : ''}${invite}</div>
      <div class="next"><span class="sm mute">Next</span><div class="peek" aria-hidden="true" inert><div>${F.peek(w - 18, 168)}</div></div></div></div></div>
      <div class="foot"><div class="two"><button class="btn" data-go="stop">Enough for now</button><button class="btn go" data-go="on">Continue</button></div>${F.paceRow()}</div></div>`;
    fit(); F.demo(); const on = U.$('[data-go=on]', root); on.focus({ preventScroll: true });
    if (S.settings.playtest) TR.playtest.send(S, true); if (s.kind === 'named' && !c.heard) { c.heard = true; TR.sound.play('line'); }
    root.onclick = e => { const b = e.target.closest('[data-go]'); if (b) act(b.dataset.go); };
    const act = a => {
      if (S.settings.playtest && !c.visitor && (a === 'on' || a === 'stop') && !c.asked) { c.asked = true; save(); return TR.playtest.rate(S, c.round, c.types, save, () => { if (S.card === c) act(a); }); }
      if (a === 'on') { document.body.dataset.at = ''; F.touch(); return go(); }
      if (a === 'stop') { S.card = null; document.body.dataset.at = ''; if (!S.wall) makeWall(); save(); return TR.app.go('play', true, F.bye()); }
      if (a === 'set') { const k = no.kind; c.notice = null; save(); return F.sealedShow(k, F.card); }
      if (a === 'tell') return U.give(s.kind === 'named' ? TR.shareLine(S, s.law) : `${nameOf(s.place)} in ${TR.brand.name}: height ${S.places[s.place].held} of ${TR.topOf(s.place)} is mine for good.\n${TR.brand.address ? TR.brand.address + '\n' : ''}${TR.brand.chimera}`, 'Copied. Paste it anywhere.');
      if (no && no.what === 'harder') c.notice = null; F.pace(a);
    };
  };
  /** Everything on the card fits the screen: first the map gets smaller, then it goes, then the next puzzle gets smaller; the link to share (it stands on the map too) and the week's goal (under You) go last. */
  function fit() {
    const box = U.$('.full .in', root), card = U.$('.card', root), map = U.$('.see svg', card), peek = U.$('.peek', card), tight = () => box.scrollHeight > box.clientHeight + 1; F.fitPeek(168); let k = 0;
    if (map && tight()) { const h = map.clientHeight - (box.scrollHeight - box.clientHeight), line = !!U.$('.line', map); if (h >= (line ? 150 : 124)) { map.style.height = Math.floor(h) + 'px'; map.style.width = '100%'; } if (!line) map.setAttribute('preserveAspectRatio', 'xMidYMid slice'); if (tight()) map.style.height = map.style.width = ''; }
    while (k < 5 && tight()) { card.classList.add('t' + ++k); F.fitPeek([126, 126, 88, 68, 50][k - 1]); } if (k < 2) return;
    const h = Math.min(188, U.view().wide ? card.clientHeight - 48 : peek.offsetHeight + box.clientHeight - card.offsetHeight - 16); if (h > peek.offsetHeight) { peek.style.height = h + 'px'; F.fitPeek(h - 16); }      // what is left over goes to the next puzzle
  }
  /** The examples of the next puzzle move once on the card. */
  F.demo = async function () {
    const s = S.now && S.now.mode ? null : S.plan && S.plan.step, it = s && s.recipe ? TR.remake(s.recipe) : null, p = it && TR.places[it.place], box = U.$('.peek', root); if (!it || !p.demo || !box || U.reduced()) return;
    const put = (x, ms) => { const n = U.$('[data-at="' + CSS.escape(x.at) + '"]', box); if (n) U.swap(n, x.show, ms); }, steps = p.demo(it);
    for (const x of steps) if (x.t === 0) put(x, 0);
    await U.wait(900); for (const x of steps) if (x.t !== 0 && box.isConnected) { put(x, 380); await U.wait(620); }
  };
  F.fitPeek = max => {
    const d = U.$('.peek>div', root); if (!d) return; d.style.transform = ''; const r = d.getBoundingClientRect(); let top = r.top, low = r.bottom;      // some plates hang over their own box
    for (const n of d.querySelectorAll('*')) if (!n.ownerSVGElement) { const q = n.getBoundingClientRect(); if (q.width && q.height) { top = Math.min(top, q.top); low = Math.max(low, q.bottom); } }
    const k = Math.min(1, max / Math.max(1, low - top), (d.parentNode.clientWidth - 12) / Math.max(1, d.scrollWidth)), y = Math.round((r.top + r.bottom - top - low) / 2 * k); if (k < 1 || y) d.style.transform = `translateY(${y}px) scale(${k})`;
  };
  /** The part of the map for the card: moved a little if it would cut through the name of a hill. */
  function cropFor(s) {
    TR.map.fit(S); const c = cropAt(s), ys = Object.keys(S.places).filter(k => S.places[k].lit).map(TR.map.point).filter(Boolean).map(q => q[1]), cuts = y => [y, y + c[3]].some(e => ys.some(p => e > p - 14 && e < p + 38));
    for (let d = 0; d <= 44; d += 4) for (const y of [c[1] - d, c[1] + d]) if (y >= 0 && y + c[3] <= TR.map.H && !cuts(y)) return [c[0], y, c[2], c[3]];
    return c;
  }
  function cropAt(s) {
    const H = TR.map.H, half = 96; if (s.law && S.lines[s.law]) { const p = TR.map.lineOf(S, s.law).map(TR.map.point).filter(Boolean), y = p.map(q => q[1]), a = Math.max(0, Math.min(...y) - 50), b = Math.min(H, Math.max(...y) + (S.lines[s.law].named ? 60 : 110)); if (b - a > 330) { const m = TR.clamp((p[0][1] + p[1][1]) / 2 - 165, 0, Math.max(0, H - 330)); return [0, m, 360, 330]; } const h = Math.max(170, b - a), w = Math.max(360, h * 1.15), top = TR.clamp((a + b - h) / 2, 0, Math.max(0, H - h)); return [(360 - w) / 2, top, w, h]; }
    const at = s.place && TR.map.point(s.place), y = at ? TR.clamp(at[1] - half, 0, H - 2 * half) : 20; return [0, y, 360, 2 * half];
  }

  /* ---------- one place for as long as you like ---------- */
  F.stay = function (type) {
    F.touch(); const t = TR.type(type), p = t.place, back = () => TR.app.go('map'); if (M.closed(S, t.kind)) return U.toast(`${nameOf(p)} opens later for you.`);
    const again = () => { if (!S.open.includes(type)) C.open(S, type); const s = C.puzzle(S, type, 'stay', P().round.targets.second); if (!s) return back(); save(); const item = TR.remake(s.recipe); show1(s, C.guides(S, type, item.idea, item)); };
    /* the guided puzzles this one needs, beside the round: they never touch its open puzzle */
    const show1 = (s, list) => { if (!list.length) return run(s); const [name, seen] = list[0], it = TR.scripted(type, name); if (!it) return show1(s, list.slice(1)); puzzle({ what: 'puzzle', type, recipe: it.recipe, role: 'lesson', slot: 'controls' }, { mode: 'stay', title: 'New: ' + nameOf(p), then: r => { if (!r) return back(); S.seen[seen] = 1; save(); show1(s, list.slice(1)); } }); };
    const run = (s, n) => puzzle(s, { mode: 'stay', title: nameOf(p), state: n && n.state, before: n && n.before, then: r => { U.full(root, `<h1>${r && r.solved ? 'Another one?' : 'One more?'}</h1><p>${esc(stop(nameOf(p)))} Height ${S.places[p].gauge}: ${esc(TR.places[p].levels[(Math.max(1, S.places[p].gauge) - 1) >> 1])}.</p>${s.dry && S.seen['dryp:' + p] !== TR.trained(p).length ? `<p>${S.seen['dryp:' + p] = TR.trained(p).length, esc(WORDS.dry({ place: p }).text)}</p>` : ''}<button class="btn" data-back>Back to the map</button>`, 'One more', again); also('[data-back]', () => { root.onclick = null; back(); }); } });
    const now = S.side && S.side.stay; if (now && now.step.type === type && now.step.role === 'practice') return run(now.step, now); if (!S.plan) C.start(S, F.day()); again();
  };
  /** One more thing to tap on a page of U.full. */
  const also = (what, f) => { const old = root.onclick; root.onclick = e => e.target.closest(what) ? f(e) : old(e); };

  /** A sister from the shelf, now. It counts like any other puzzle, and it leaves the shelf when it is played. */
  F.rematch = function (i) {
    F.touch(); const x = S.rematch[i]; if (!x) return; if (!S.plan) C.start(S, F.day()); const t = TR.type(x.type), idea = t && !M.closed(S, t.kind) && TR.trained(t.place).find(q => q.id === x.idea), now = S.side && S.side.rematch, open = now && now.step.type === x.type && now.step.recipe.split('~')[2] === x.idea ? now : null;
    const it = idea && (open ? TR.remake(open.step.recipe) : TR.make(x.type, x.idea, x.level, TR.hash(S.player + S.puzzles + Date.now()))); if (!it) return U.toast('This one can’t come back right now.');
    puzzle({ what: 'puzzle', type: x.type, recipe: it.recipe, role: 'practice', slot: 'rematch', p: null, law: null, expected: null, rematch: true }, { mode: 'rematch', title: 'Rematch', state: open && open.state, before: open && open.before, leaving: () => { S.rematch = S.rematch.filter(q => q !== x); }, then: r => { save(); const id = t.place, won = r && r.solved && !r.helped, h = S.places[id]; TR.map.fit(S); const y = TR.clamp((TR.map.point(id) || [0, 0])[1] - 92, 0, TR.map.H - 184);
      if (won) TR.sound.play('place'); U.full(root, `<h1>${won ? 'Got it this time.' : r && r.solved ? 'Solved, with help.' : r && r.skipped ? 'Off the shelf.' : 'It stays on the shelf.'}</h1><div class="hill-view come">${TR.map.svg(S, { crop: [0, y, 360, 184], glow: won ? id : null, grow: won })}</div><p>${won ? `${stop(nameOf(id))} Height ${h.gauge}: ${esc(TR.places[id].levels[(Math.max(1, h.gauge) - 1) >> 1])}.` : r && r.skipped ? 'This one doesn’t wait for you any more.' : 'Another sister comes back in a later round.'}</p>`, 'Next', home); } });
  };

  /* ---------- Climb: the ladder of the week (js/ui/climb.js) ---------- */
  /** TR.climb.now(S, time) → { week, type, recipe, i: rung from 0, of: 15, over, page: a picture of the road comes first, button: its label } or null. */
  F.climb = function () {
    F.touch(); const n = TR.climb.now(S, F.time()); if (!n) return U.toast('There is no Climb yet.'); const open = S.side && S.side.climb;
    if (n.page && !open) { show(); document.body.dataset.at = 'page'; return U.full(root, TR.climb.page(S), n.button, () => { TR.climb.turn(S); save(); F.climb(); }); }      // the road up: at the start, after a slip, at a camp
    if (n.over && !open) { show(); document.body.dataset.at = 'page'; U.full(root, TR.climb.card(S), 'Done', () => rate({ what: 'climb', week: n.week }, home)); return also('[data-go=share-climb]', () => U.give(TR.climb.text(S), 'Card copied.')); }
    const rung = (s, i, st) => puzzle(s, { mode: 'climb', extra: { i }, single: true, title: 'Climb', note: `${i + 1} of ${n.of || 15}`, state: st && st.state, before: st && st.before, report: ok => TR.climb.set(S, ok, TR.remake(s.recipe)), then: () => { save(); F.climb(); } });
    const show1 = (it, key, i, st) => { if (!S.climb.said) { S.climb.said = true; U.toast('A new kind. It is shown first and doesn’t count.'); } puzzle({ what: 'puzzle', type: it.type, recipe: it.recipe, role: 'lesson', slot: 'controls' }, { mode: 'climb', extra: { i, key }, title: 'New: ' + nameOf(it.place), note: 'not counted', state: st && st.state, then: () => { S.seen[key] = 1; save(); F.climb(); } }); };
    if (open && open.step.role === 'climb') return rung(open.step, open.i, open); if (open && open.key && !S.seen[open.key] && TR.remake(open.step.recipe)) return show1(TR.remake(open.step.recipe), open.key, open.i, open);
    const s = { what: 'puzzle', type: n.type, recipe: n.recipe, role: 'climb', slot: 'climb' }, item = TR.remake(n.recipe); if (!item || !M.free(item)) { TR.climb.set(S, true, item); save(); return F.climb(); }
    const g = n.controls === false ? [] : C.guides(S, n.type, item.idea, item).filter(x => x[0] === 'controls'), it = g.length && TR.scripted(n.type, 'controls'); if (!it) return rung(s, n.i);
    show1(it, g[0][1], n.i);
  };
  /* the doors of the test tools: shut for everybody who is in the draw */
  F.lesson = (move, test) => { if (S.sealed.on && test !== false) return; F.touch(); lesson({ what: 'lesson', move }, null, test !== false); };
  /** "What decided it?" on an easy puzzle whose quick answer hangs on one thing. */
  F.decidedTest = function () {
    let it = null; for (const type of ['moving', 'probe.machines']) for (let lv = 2; lv < 9 && !it; lv++) for (const i of TR.trained(TR.type(type).place).filter(i => lv >= i.lv[0] && lv <= i.lv[1])) { const x = !it && TR.make(type, i.id, lv, 7 + S.puzzles), P = x && TR.places[x.place], w = x && P.fill(x, x.answer); if (x && TR.helps.named(TR.helps[x.place].decided(x, w))) it = x; }
    if (!it) return U.toast('No such puzzle came out.'); F.touch(); puzzle({ what: 'puzzle', type: it.type, recipe: it.recipe, role: 'lesson', slot: 'test' }, { mode: 'lesson', title: 'What decided it?', test: true, screen: { after: true }, then: () => { document.body.dataset.at = ''; home(); } });
  };
  /** A kept-back idea again, one that this player has met: nobody sees one here that is still to come. */
  F.pieceTest = function () {
    const it = M.pieceAgain(S, Math.random()); if (!it) return U.toast(`You haven’t met one yet. They come from round ${P().held_pieces.from_round} on.`);
    F.touch(); puzzle({ what: 'puzzle', type: it.type, recipe: it.recipe, role: 'lesson', slot: 'test' }, { mode: 'lesson', title: nameOf(it.place), test: true, then: () => { document.body.dataset.at = ''; home(); } });
  };
  F.visitor = (id, test) => { if (S.sealed.on && test !== false) return; F.touch(); visitor(id, null, test !== false); };
  /** After an update. A recipe builds the same puzzle only within one build: what was open is dealt anew, except what is met only once. js/ui/app.js calls it with the save before anything is shown. */
  F.renew = function (core) {
    const n = core.now, stay = M.renew(core), can = x => !!(x && x.step && TR.remake(x.step.recipe)); let now = null;
    if (n && n.mode === 'visitor') now = stay ? n : TR.places[n.id] ? Object.assign(n, { state: null }) : null; else if (n && (n.mode === 'sealed' || n.mode === 'round' && n.step && n.step.look !== undefined)) now = stay ? n : null; else if (n && n.mode === 'where') now = n; else if (n && n.mode === 'line' && core.plan && core.plan.step && core.plan.step.what === 'line') now = n; else if (n && n.mode === 'lesson' && n.move) now = can(n) ? n : Object.assign(n, { step: null, state: null });
    core.now = now; if (core.plan && !(stay && core.plan.step && (core.plan.step.what === 'sealed' || core.plan.step.look !== undefined)) && !(now && now.mode === 'line')) core.plan.step = null;
    const keep = {}, was = core.side || {}; if (was.climb && can(was.climb)) keep.climb = was.climb; for (const k of ['hidden', 'world']) if (was[k] && (was[k].code || was[k].world)) keep[k] = Object.assign(was[k], { state: null });      // a friend's machine and a world are built from their own code, so only the half-played state goes
    core.side = Object.keys(keep).length ? keep : null; return core;
  };

  /* ---------- the wall: one very hard puzzle that never shows its solution ---------- */
  const tellWall = recipe => also('[data-tell]', () => F.send(recipe));
  /** What is true about how hard this wall is: it was picked at the greatest height, which is very hard for nearly every player, but not for all. */
  F.wallSays = () => { const w = S.wall, it = TR.remake(w.recipe); if (!it || (w.p === undefined ? L.chance(S.level, w.type, L.difficulty(it)) : w.p) <= P().wall.very_hard) return 'It was picked to be very hard for you'; return it.level >= TR.topOf(it.place) ? 'Nothing here is harder' : 'Few here are harder'; };
  function makeWall() {
    const types = ['order.grids', 'probe.machines', 'missing.figures', 'impossible'].filter(t => S.open.includes(t)), r = TR.rng(S.player + 'wall' + S.rounds), old = (S.walls || []).slice(-5).map(w => w.recipe.split('~')), last = old.length ? old[old.length - 1][0] : null;
    let it = null, t = null;
    for (let k = 0; k < 24 && !it; k++) { t = r.pick(types.length ? types : ['order.grids']); const x = C.idea(S, t, 12, null, r); if (k < 16 && (t === last || old.some(o => o[0] === t && o[2] === x.idea))) continue; it = TR.make(t, x.idea, x.level, r.int(2 ** 31)); }      // never the trick of the last walls
    if (it) S.wall = { recipe: it.recipe, type: t, since: F.day(), tries: 0, solved: null, p: +L.chance(S.level, t, L.difficulty(it)).toFixed(2) };      // p: the chance this player had when it was picked
  }
  F.wall = function () {
    F.touch(); const w = S.wall; if (!w) return; const s = { what: 'puzzle', type: w.type, recipe: w.recipe, role: 'wall', slot: 'wall' }, open = S.side && S.side.wall && S.side.wall.step.recipe === w.recipe ? S.side.wall : null;
    puzzle(s, { mode: 'wall', title: 'The wall', unlimited: true, state: open && open.state, onLabel: 'Next', then: r => { w.tries += r ? r.tries : 0; if (r && r.solved) { w.solved = F.day(); S.walls = (S.walls || []).concat(w); S.wall = null; TR.sound.play('place'); save(); return U.full(root, `<h1>The wall is down.</h1><p>It had stood for ${w.solved - w.since === 0 ? 'less than a day' : w.solved - w.since === 1 ? 'one day' : w.solved - w.since + ' days'}. The next one waits after your next round.</p><div class="thumbs one">${U.thumb(TR.remake(w.recipe), 'pick')}</div><button class="btn" data-tell>Send it to a friend</button><p class="sm">People to tell: <a href="${TR.brand.chimera}" target="_blank" rel="noopener">Chimera on Discord</a></p>`, 'Next', () => TR.app.go('play')), tellWall(w.recipe); } save(); TR.app.go('play'); } });
  };

  /* ---------- the daily machine and sent puzzles ---------- */
  F.daily = function () {
    F.touch(); const n = TR.daily.number(F.time()), st = TR.daily.state(S, n); show(); if (st.done) return dailyCard(n, st); document.body.dataset.at = 'item';
    const run = () => { S.here = 'daily'; F.screen = TR.daily.play(root, S, n, { save, onPause: () => { show(); document.body.dataset.at = ''; TR.app.go('play'); }, row: (item, r, stage) => row({ type: item.type, role: 'daily' }, item, r, null, { mode: 'daily' }), onDone: end => { F.screen = null; S.here = null; if (end) { document.body.dataset.at = ''; return dailyCard(n, st); } run(); } }); }; run();
  };
  function dailyCard(n, st) { U.full(root, TR.daily.card(n, st) + `<p class="sm">Compare cards with others: <a href="${TR.brand.chimera}" target="_blank" rel="noopener">Chimera on Discord</a></p>${TR.hide && TR.hide.open ? '<button class="btn" data-hide>Hide one yourself</button>' : ''}`, 'Done', () => TR.app.go('play')); also('[data-hide]', () => TR.hide.open()); also('[data-go=share-daily]', () => U.give(TR.daily.text(n, st), 'Card copied.')); }
  F.sent = function (recipe) {
    const it = TR.remake(recipe), t = it && TR.type(it.type); if (!it || t && t.case) return U.toast('This puzzle needs another version of the app.'); if (!t || !M.free(it)) return U.toast('This one is kept for later.'); if (M.closed(S, t.kind)) return U.toast(`${nameOf(t.place)} opens later for you.`);
    const open = S.side && S.side.sent && S.side.sent.step.recipe === recipe ? S.side.sent : null, how = r => r.helped ? 'Solved, with help' : r.first ? 'Solved, first try' : 'Solved, second try';
    F.touch(); puzzle({ what: 'puzzle', type: it.type, recipe, role: 'sent', slot: 'sent' }, { mode: 'sent', title: 'Sent to you', state: open && open.state, then: r => {
      U.full(root, `<h1>${r.solved ? how(r) + '.' : 'Not solved this time.'}</h1><button class="btn" data-back>Send it back with your result</button>`, S.intro ? 'Continue' : 'Start', () => { root.onclick = null; if (S.intro) home(); else F.on(); });
      also('[data-back]', () => U.give(`${r.solved ? how(r) : 'It beat me'}. Your turn.\n${TR.brand.address ? TR.brand.address + '#p=' + recipe : 'Code: ' + recipe}\nMade by the Chimera community: <${TR.brand.chimera}>`, 'Copied.'));
    } });
  };
  /** A machine that a friend hid (js/engine/hide.js builds it from its code). Counts for nothing. */
  F.hidden = function (code, sure) {
    const no = why => { if (S.side && S.side.hidden && S.side.hidden.code === code) delete S.side.hidden; return nothing(why); }, bad = TR.hide ? TR.hide.read(code).why : 'This machine needs another version of the app.'; if (bad) return no(bad);      // a broken code never closes the machine that is open
    const was = S.side && S.side.hidden, open = was && was.code === code && was.state ? was : null, half = was && was.code !== code && was.state && was.state.work;
    if (half && !sure) return U.sheet('<h2>Another machine is open</h2><p>You are in the middle of one. The new machine takes its place.</p><div class="row"><button class="btn" data-act="old">Go on with mine</button><button class="btn go" data-act="new" data-first>Open the new one</button></div>', { label: 'Another machine is open', on: (a, b, close) => { close(); if (a === 'old') F.side('hidden'); if (a === 'new') F.hidden(code, true); } });
    if (TR.hide.wait && TR.hide.wait(code, () => F.hidden(code, true))) return;
    const h = TR.hide.item(code); if (!h.item) return no(h.why);
    F.touch(); if (open) go(); else { (S.side = S.side || {}).hidden = { mode: 'hidden', step: { type: h.item.type, recipe: h.item.recipe, role: 'hidden' }, state: null, code, t: Date.now() }; save(); beforeOwn(h.item.type, () => go()); }      // saved before anything is shown: who closes the app during the controls finds it again
    function go() {
      puzzle({ what: 'puzzle', type: h.item.type, recipe: h.item.recipe, role: 'hidden', slot: 'hidden' }, { mode: 'hidden', item: h.item, extra: { code }, title: h.title, state: open && open.state, then: r => {
        U.full(root, TR.hide.end(h, r), S.intro ? 'Continue' : 'Start', () => { root.onclick = null; if (S.intro) home(); else F.on(); }); also('[data-back]', () => U.give(TR.hide.back(h, r), 'Copied.')); also('[data-hide]', () => TR.hide.open());
      } });
    }
  };
  /** A world: six puzzles beside the round (js/ui/world.js). */
  F.world = id => { F.touch(); if (TR.world && TR.world.play) TR.world.play(id); else nothing('This world needs another version of the app.'); };
  const nothing = t => { S.here = null; home(); U.toast(t); };
  /** Who has never met this type plays its controls puzzle first, uncounted: for puzzles that come from outside the round. */
  function beforeOwn(type, then) {
    const key = C.seenKey(type, 'controls'), it = S.seen[key] || S.places[TR.placeOf(type).id] && S.places[TR.placeOf(type).id].n ? null : TR.scripted(type, 'controls'); if (!it) return then();
    puzzle({ type, recipe: it.recipe, role: 'hidden', shown: true }, { mode: 'try', test: false, item: it, title: 'First, how it works', single: true, onLabel: 'Next', then: r => { if (r && r.solved) S.seen[key] = 1; save(); then(); } });
  }
  F.beforeOwn = beforeOwn;
  F.play = puzzle;
})();
