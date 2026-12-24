/* The flow: opening, rounds, the card, staying in one place, the wall. One step at a time; everything is saved before it is shown. */
(function () {
  'use strict';
  const TR = globalThis.TR, U = TR.ui, C = TR.composer, R = TR.record, L = TR.level, N = TR.lines, esc = TR.esc;
  const F = TR.flow = { screen: null }; let S, root;
  const VISIT = () => TR.params.round.visit_ends_after_minutes * 6e4;
  F.day = () => Math.floor(Date.now() / 864e5) + (S.dayShift || 0);
  F.bind = (state, el) => { S = state; root = el; };
  const save = () => TR.store.save(S);
  const show = () => { if (F.screen && F.screen.destroy) F.screen.destroy(); F.screen = null; root.onclick = null; };

  /** A visit begins with the first tap after half an hour away. */
  F.touch = function () {
    const now = Date.now(), v = S.visit;
    if (now - v.at > VISIT()) { S.visit = { at: now, rounds: 0, n: v.n + 1 }; L.rest(S.level, F.day()); } else v.at = now;
  };

  /* ---------- one puzzle ---------- */
  const SIDE = ['stay', 'wall', 'sent', 'try'];      // puzzles beside the round: they never touch the open one
  const tally = () => S.tally || (S.tally = { lit: [], marks: [], rose: [], second: 0, rematch: false, named: null, joined: [], wrong: 0, n: 0 });
  /** Shows the puzzle of a step. o: { title, dots, then(result), unlimited, state, before } */
  function puzzle(step, o) {
    const item = TR.remake(step.recipe); if (!item) { TR.playtest.errors.push('cannot rebuild ' + step.recipe); return o.then(null); }
    if (!step.shown) item.guide = /^_(controls|first_)/.test(item.idea) ? item.guide : null;
    const day = F.day(), m = S.moves.fits; let info = o.before || null;
    show(); document.body.dataset.at = 'item';
    const cue = step.role === 'practice' && m.step === 1 && item.trap && item.trap.move === 'fits' ? 'Does it fit everything?' : null;
    F.screen = TR.itemScreen(root, item, {
      dots: o.dots, title: o.title, role: step.role, state: o.state, unlimited: o.unlimited, count: step.role === 'practice' && !step.shown, cue, onLabel: o.onLabel,
      onState: st => { const x = { step: o.keep || step, state: st, before: info, mode: o.mode || 'round', name: o.name, seen: o.seen }; if (SIDE.includes(o.mode)) (S.side = S.side || {})[o.mode] = x; else S.now = x; F.touch(); save(); },
      onFirst: (ok, answer) => {
        if (step.role !== 'practice' || step.shown || o.mode === 'lesson') return { expected: null };
        const a = R.first(S, step, item, ok, day); info = { before: a.before, expected: a.expected, marks: a.marks, rose: a.rose };
        const t = tally(); t.n++; if (!ok) t.wrong++; for (const x of a.marks) t.marks.push({ place: item.place, level: x }); if (a.rose && !t.rose.includes(item.place)) t.rose.push(item.place);
        if (m.step === 1 && item.trap && item.trap.move === 'fits') { if (++m.n >= TR.params.moves.cued) { m.step = 3; m.cue = day; } }
        return { expected: a.expected };
      },
      onFitsNote: t => { if (S.settings.playtest) { TR.playtest.state(S).notes.push({ at: 'my rule fits: ' + item.recipe, t: t || '(no words)', time: new Date().toISOString() }); save(); } },
      onUndoFirst: () => { if (info && info.before) { R.undo(S, item, info.before); const t = tally(); t.marks = t.marks.filter(x => x.place !== item.place); info = null; } save(); },
      onPause: () => pause(step, item, o),
      onDone: r => {
        F.screen = null; document.body.dataset.at = ''; if (SIDE.includes(o.mode)) { if (S.side) delete S.side[o.mode]; } else S.now = null;
        row(step, item, r, info, o); const out = o.mode === 'lesson' || step.shown ? { lit: false } : R.left(S, step, item, r, day);
        if (r.solved && r.first === false) tally().second++; if (step.rematch && r.solved) tally().rematch = true;
        if (out.lit) { tally().lit.push(item.place); TR.sound.play('place'); }
        if (step.role === 'case' && !r.skipped) { S.seenSettings = S.seenSettings || {}; S.seenSettings[item.setting] = (S.seenSettings[item.setting] || 0) + 1; }
        if (step.role === 'practice' && r.first !== null) R.pace(S, step, r.ms); save();
        if (out.askFewer) return fewer(TR.type(step.type), () => o.then(r, item));
        o.then(r, item);
      }
    });
  }
  function row(step, item, r, info, o) {
    TR.store.addRow({ round: S.round, place: S.plan ? S.plan.i : S.intro, type: step.type, recipe: item.recipe, level: item.level, difficulty: +L.difficulty(item).toFixed(2), expected: info && info.expected !== null && info.expected !== undefined ? +info.expected.toFixed(3) : null,
      role: o.mode === 'stay' || o.mode === 'round' || !o.mode ? step.shown ? 'lesson' : step.role : o.mode, view: innerWidth + 'x' + innerHeight, first: r.first, answer: r.firstAnswer, end: r.end, second: r.second, solved: r.solved, tapMs: r.tapMs, ms: r.ms, refuted: r.refuted, trap: r.trap, tests: r.tests, law: item.law ? { id: item.law.id, without: r.without, turned: item.law.turned, open: item.law.open } : null, skipped: r.skipped, fits: r.fits, setting: item.setting });
  }
  const fewer = (t, then) => U.sheet(`<h2>Fewer of these?</h2><p>You skipped ${esc(TR.places[t.place].name)} three times.</p><div class="row"><button class="btn" data-act="no">Keep them</button><button class="btn go" data-act="yes">Fewer</button></div>`, { label: 'Fewer of these', on: (a, b, close) => { if (a === 'yes') (S.fewer = S.fewer || {})[t.kind] = true; close(); }, onClose: () => { save(); then(); } });

  function pause(step, item, o) {
    const p = S.settings.pace;
    U.sheet(`<h2>Paused</h2><p class="sm mute">${esc(TR.places[item.place].name)}. Everything stays as it is.</p><button class="btn go" data-act="close" data-first>Go on</button><div class="row"><button class="btn" data-act="easier" aria-pressed="${p === 'easier'}">Easier</button><button class="btn" data-act="harder" aria-pressed="${p === 'harder'}">Harder</button></div>${step.role === 'practice' ? '<button class="btn" data-act="send">Send this puzzle</button>' : ''}<button class="btn" data-act="home">Leave for now</button>`, {
      label: 'Paused', on: (a, b, close) => {
        if (a === 'home') { close(); show(); document.body.dataset.at = ''; save(); TR.app.go('play'); }
        else if (a === 'send') F.send(item.recipe);
        else { F.pace(a); close(); }
      }
    });
  }
  F.pace = a => { S.settings.pace = S.settings.pace === a ? 'normal' : a; const card = document.body.dataset.at === 'card'; if ((card || document.body.dataset.at === 'page') && !S.now && C.again && C.again(S)) { save(); if (card) F.card(); else TR.app.redraw(); } else save(); U.toast(S.settings.pace === 'normal' ? 'Back to the usual.' : a === 'easier' ? 'Easier from the next puzzle on.' : 'Harder from the next puzzle on.'); };
  F.send = recipe => { const b = TR.brand; U.give(`Can you crack this one?\n${b.address ? b.address + '#p=' + recipe : 'Code: ' + recipe}\nMade by the Chimera community: <${b.chimera}>`, 'Copied. Send it to a friend.'); };

  /* ---------- on ---------- */
  /** Goes to whatever is due: the open puzzle, the opening, the round. */
  F.on = function () {
    F.touch();
    if (S.now && S.now.mode !== 'lesson') { const n = S.now; if (n.mode === 'controls') return controls(n.step, () => step(), n.state, n.name, n.seen); if (n.mode === 'intro') return intro(n.state); return step(n); }
    if (R.intro(S)) return intro();
    if (!S.plan) { C.start(S, F.day()); save(); }
    step();
  };
  function intro(state) {
    const s = R.intro(S); if (!s) return found();
    puzzle(s, { mode: 'intro', title: '', state, noSkip: true, then: (r, item) => { if (r && item.law && (r.solved || r.tries > 1)) N.met(S, item, item.place, 0, true, r.first); S.intro++; save(); intro(); } });
  }
  /** After the opening: the map appears with the first two lights. */
  function found() {
    for (const p of ['teach', 'order']) { const x = C.place(S, p); if (!x.lit) x.lit = F.day(); if (!x.gauge) x.gauge = 1; }
    S.tally = null; if (!S.plan) C.start(S, F.day()); save(); TR.sound.play('place');
    U.full(root, `<h1 class="come">This is your map.</h1><p class="come" style="animation-delay:.15s">Two places so far. Every place you crack rises out of the paper, and the more lines around it, the higher you got.</p><div class="come" style="animation-delay:.3s">${TR.map.svg(S, { crop: [0, 0, 360, 350], grow: true })}</div><p class="mute sm come" style="animation-delay:.5s">You play in rounds of about five minutes. Stop whenever you like. Nothing is lost if you stay away.</p>`, 'Start the first round', () => step());
  }
  const dots = () => [S.plan.slots.length, S.plan.i];
  /** The first puzzle of a new type is preceded by an easy one that shows how the screen works. */
  function controls(s, then, state, name, seen) {
    const it = TR.scripted(s.type, name || 'controls'); if (!it) return then(s);
    puzzle({ what: 'puzzle', type: s.type, recipe: it.recipe, role: 'lesson', slot: 'controls' }, { mode: 'controls', keep: s, name, seen, state, title: 'New: ' + TR.places[it.place].name, then: () => { S.seen[seen || 'c:' + s.type] = 1; save(); then(s); } });
  }
  /** The guided puzzles this player has to see before this step: [script name, key in S.seen]. */
  function guides(s) {
    const [type, , idea] = s.recipe.split('~'), id = type.split('.')[0], out = []; if (!S.seen['c:' + type] && !(S.places[id] && S.places[id].n)) out.push(['controls', 'c:' + type]);
    const f = TR.places[id].script['first_' + idea], seen = 'f:' + id + (f && f.once || idea); if (f && !S.seen[seen] && (!f.when || f.when(TR.remake(s.recipe)))) out.push(['first_' + idea, seen]);
    return out;
  }
  /** The step the plan is at. */
  function step(now) {
    const p = S.plan, s = now ? now.step : p.step; if (!s) return next();
    if (s.what === 'line') return line(s); if (s.what === 'lesson') return lesson(s);
    if (!now && s.controls && !S.seen['c:' + s.type]) return controls(s, () => step());
    if (!now && s.recipe) { const [type, , idea] = s.recipe.split('~'), id = type.split('.')[0], f = TR.places[id].script['first_' + idea], seen = 'f:' + id + (f && f.once || idea); if (f && !S.seen[seen] && (!f.when || f.when(TR.remake(s.recipe)))) return controls(s, () => step(), null, 'first_' + idea, seen); }
    puzzle(s, { mode: 'round', dots: dots(), state: now && now.state, before: now && now.before, then: (r, item) => { if (!r) { p.i++; p.step = null; } else C.left(S, s, item, r, F.day()); next(); } });
  }
  function next() {
    const wasHard = S.hardSaid, hard = L.hard(S.level); if (hard && !wasHard) { S.hardSaid = true; if (S.settings.pace !== 'harder') U.toast('The next ones are a little easier. You can tap Harder any time.'); } if (!hard) S.hardSaid = false;
    const s = S.plan.i < S.plan.slots.length ? C.fill(S, F.day()) : null; save();
    if (s) return step(); finish();
  }
  function line(s) {
    show(); TR.lineScreen(root, S, s.law, x => { N.name(S, s.law, x.name, S.round, F.day()); tally().named = s.law; S.shownLine = s.law; TR.store.addEvent({ what: 'line', law: s.law, name: x.name, firstTap: x.first, round: S.round }); C.left(S, s, null, null, F.day()); save(); next(); });
  }
  function lesson(s) {
    show(); const play = it => new Promise(ok => puzzle({ what: 'puzzle', type: it.type, recipe: it.recipe, role: 'lesson', slot: 'lesson' }, { mode: 'lesson', dots: dots(), then: r => { show(); ok(r); } }));
    TR.lessonScreen(root, S, play, known => { S.lessons.push({ move: s.move, round: S.round, day: F.day(), known }); S.moves[s.move] = Object.assign(S.moves[s.move], { step: known ? 3 : 1, n: 0 }); S.now = null; C.left(S, s, null, null, F.day()); save(); next(); });
  }

  /* ---------- the end of a round ---------- */
  function finish() {
    const plan = S.plan, fin = C.finish(S), t = tally(); t.joined = fin.joined; if (fin.joined.length) { S.shownLine = fin.joined[0]; TR.sound.play('line'); }
    S.visit.rounds++; if (S.visit.rounds === 1) S.visits = (S.visits || 0) + 1;
    const go = () => {
      S.card = { sentence: R.sentence(S, t), round: S.round, types: [...new Set(plan.types)], marks: plan.items.filter(i => !i.skipped).map(i => i.one ? 2 : i.solved ? 1 : 0), wrong: t.wrong, n: t.n, hard: L.hard(S.level), items: plan.items.map(i => i.recipe) };
      S.tally = null; C.start(S, F.day()); save(); F.card();
    };
    if (!fin.where) return go();
    show(); TR.whereScreen(root, S, plan, fin.where, x => {
      const it = plan.items.find(i => i.recipe === fin.where.recipe), k = fin.where.key;
      if (k) { const w = N.where(S, fin.where.law, k, x.right, it && it.first, F.day()); if (w === 'yours') { TR.sound.play('place'); U.toast('This line is yours now.'); } }
      TR.store.addEvent({ what: 'where', law: fin.where.law, key: k, right: x.right, shown: x.shown, round: S.round }); S.shownLine = fin.where.law; save(); go();
    });
  }
  /** The next puzzle, small, with an empty answer. */
  F.peek = function (w, h) {
    const s = S.now && S.now.step ? S.now.step : S.plan && S.plan.step; if (!s) return '';
    if (s.what === 'line') return '<p style="font-weight:750;text-align:center">Three puzzles, one thought.<br>Which one?</p>'; if (s.what === 'lesson') return `<div class="voice" style="max-width:300px">${U.voice}<p>I’ll show you how it’s done. I’m sure.</p></div>`;
    try { const it = TR.remake(s.recipe), p = TR.places[it.place], work = S.now && S.now.state && S.now.state.work && S.now.mode !== 'controls' ? S.now.state.work : p.start(it); return p.plate(it, work, { w, h }).replace(/data-(do|k)="[^"]*"/g, ''); } catch (e) { return ''; }
  };
  F.card = function () {
    show(); document.body.dataset.at = 'card'; const c = S.card, s = c.sentence, w = Math.min(innerWidth, 560) - 66, crop = cropFor(s), stop = S.visit.rounds >= TR.params.round.suggest_stop_after;
    const invite = !c.hard && (s.kind === 'named' || s.kind === 'mark') ? `<div class="invite"><button class="link sm" data-go="tell">Copy it to share</button><a class="link sm" href="${TR.brand.chimera}" target="_blank" rel="noopener">Chimera on Discord</a></div>` : '';
    const row = (c.marks || []).map(m => `<i class="m${m}"></i>`).join(''), got = (c.marks || []).filter(m => m > 0).length;
    root.innerHTML = `<div class="full"><div class="in" style="align-content:safe center"><div class="card come"><div class="see">${TR.map.svg(S, { crop, line: S.shownLine, grow: ['lit', 'gauge', 'mark'].includes(s.kind) })}</div><div class="txt"><p class="done"><span>Round ${c.round} is done</span>${row ? `<span class="tries" role="img" aria-label="${got} of ${c.marks.length} solved">${row}</span>` : ''}</p><p class="big">${esc(s.text)}</p>${stop ? `<p class="mute sm">${['', '', '', '', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten'][S.visit.rounds] || S.visit.rounds} rounds in a row. This is a good place to stop.</p>` : ''}${invite}</div>
      <div class="next"><span class="sm mute">Next</span><div class="peek" aria-hidden="true"><div>${F.peek(w - 18, 168)}</div></div></div></div></div>
      <div class="foot"><div class="two"><button class="btn" data-go="stop">Enough for now</button><button class="btn go" data-go="on">Continue</button></div><div class="pace"><button class="link sm" data-go="easier">Easier</button><button class="link sm" data-go="harder">Harder</button></div></div></div>`;
    F.fitPeek(168); F.demo(); const on = U.$('[data-go=on]', root); on.focus({ preventScroll: true });
    if (S.settings.playtest) TR.playtest.send(S, true);
    root.onclick = e => {
      const b = e.target.closest('[data-go]'); if (!b) return; const a = b.dataset.go;
      if (S.settings.playtest && (a === 'on' || a === 'stop') && !c.asked) { c.asked = true; save(); return TR.playtest.rate(S, c.round, c.types, save, () => b.click()); }
      if (a === 'on') { S.card = null; document.body.dataset.at = ''; F.touch(); return step(); }
      if (a === 'stop') { S.card = null; document.body.dataset.at = ''; if (!S.wall) makeWall(); save(); return TR.app.go('play', true); }
      if (a === 'tell') return U.give(s.kind === 'named' ? TR.shareLine(S, s.law) : `${s.text.replace(/\.$/, '')} in ${TR.brand.name}, height ${S.places[s.place].gauge} of 12.\n${TR.brand.chimera}`, 'Copied. Paste it anywhere.');
      F.pace(a);
    };
  };
  /** The examples of the next puzzle move once on the card. */
  F.demo = async function () {
    const s = S.now && S.now.step ? null : S.plan && S.plan.step, it = s && s.recipe ? TR.remake(s.recipe) : null, p = it && TR.places[it.place], box = U.$('.peek', root); if (!it || !p.demo || !box || U.reduced()) return;
    const put = (x, ms) => { const n = U.$('[data-at="' + CSS.escape(x.at) + '"]', box); if (n) U.swap(n, x.show, ms); }, steps = p.demo(it);
    for (const x of steps) if (x.t === 0) put(x, 0);
    await U.wait(900); for (const x of steps) if (x.t !== 0 && box.isConnected) { put(x, 380); await U.wait(620); }
  };
  F.fitPeek = max => { const d = U.$('.peek>div', root); if (!d) return; const k = Math.min(1, max / Math.max(1, d.scrollHeight), (d.parentNode.clientWidth - 12) / Math.max(1, d.scrollWidth)); if (k < 1) d.style.transform = `scale(${k})`; };
  /** The part of the map for the card: moved a little if it would cut through the name of a hill. */
  function cropFor(s) {
    TR.map.fit(S); const c = cropAt(s), ys = Object.keys(S.places).filter(k => S.places[k].lit).map(TR.map.point).filter(Boolean).map(q => q[1]), cuts = y => [y, y + c[3]].some(e => ys.some(p => e > p - 14 && e < p + 38));
    for (let d = 0; d <= 44; d += 4) for (const y of [c[1] - d, c[1] + d]) if (y >= 0 && y + c[3] <= TR.map.H && !cuts(y)) return [c[0], y, c[2], c[3]];
    return c;
  }
  function cropAt(s) {
    const H = TR.map.H, half = 96; if (s.law && S.lines[s.law]) { const p = TR.map.lineOf(S, s.law).map(TR.map.point).filter(Boolean), y = p.map(q => q[1]), a = Math.max(0, Math.min(...y) - 50), b = Math.min(H, Math.max(...y) + (S.lines[s.law].named ? 60 : 110)); const h = Math.max(170, b - a), w = Math.max(360, h * 1.15); return [(360 - w) / 2, a, w, h]; }
    const at = s.place && TR.map.point(s.place), y = at ? TR.clamp(at[1] - half, 0, H - 2 * half) : 20; return [0, y, 360, 2 * half];
  }

  /* ---------- one place for as long as you like ---------- */
  F.stay = function (type) {
    F.touch(); const p = TR.type(type).place, go = () => { if (!S.open.includes(type)) C.open(S, type); const s = C.puzzle(S, type, 'stay', TR.params.round.targets.second); if (!s) return TR.app.go('map'); save(); show1(s, guides(s)); };
    /* the guided puzzles this one needs, beside the round: they never touch its open puzzle */
    const show1 = (s, list) => { if (!list.length) return run(s); const [name, seen] = list[0], it = TR.scripted(type, name); if (!it) return show1(s, list.slice(1)); puzzle({ what: 'puzzle', type, recipe: it.recipe, role: 'lesson', slot: 'controls' }, { mode: 'stay', title: 'New: ' + TR.places[p].name, then: r => { if (!r) return TR.app.go('map'); S.seen[seen] = 1; save(); show1(s, list.slice(1)); } }); };
    const run = (s, n) => puzzle(s, { mode: 'stay', title: TR.places[p].name, state: n && n.state, before: n && n.before, then: r => { S.tally = null; U.full(root, `<h1>${r && r.solved ? 'Another one?' : 'One more?'}</h1><p>${esc(TR.places[p].name)}, height ${S.places[p].gauge}: ${esc(TR.places[p].levels[(Math.max(1, S.places[p].gauge) - 1) >> 1])}.</p>${s.dry ? '<p class="mute">You know every idea in here by now. They come back with new pictures. Other places have fresh ones.</p>' : ''}<button class="btn" data-back>Back to the map</button>`, 'One more', go); const old = root.onclick; root.onclick = e => { if (e.target.closest('[data-back]')) { root.onclick = null; return TR.app.go('map'); } old(e); }; } });
    const now = S.side && S.side.stay; if (now && now.step.type === type) return run(now.step, now); if (!S.plan) C.start(S, F.day()); go();
  };

  /** A sister from the shelf, now. It counts like any other puzzle. */
  F.rematch = function (i) {
    F.touch(); const x = S.rematch[i]; if (!x) return; if (!S.plan) C.start(S, F.day());
    const it = TR.make(x.type, x.idea, x.level, TR.hash(S.player + S.puzzles + Date.now())); if (!it) return; S.rematch.splice(i, 1);
    puzzle({ what: 'puzzle', type: x.type, recipe: it.recipe, role: 'practice', slot: 'rematch', p: null, law: null, expected: null, rematch: true }, { mode: 'stay', title: 'Rematch', then: r => { S.tally = null; U.full(root, r && r.solved ? '<h1>Got it this time.</h1>' : '<h1>It stays on the shelf.</h1><p>Another sister comes back in a later round.</p>', 'Next', () => TR.app.go('play')); } });
  };

  /* ---------- the wall: one very hard puzzle that never shows its solution ---------- */
  function tellWall(recipe) { const old = root.onclick; root.onclick = e => { if (e.target.closest('[data-tell]')) return F.send(recipe); old(e); }; }
  function makeWall() {
    const types = ['order.grids', 'probe.machines', 'missing.figures', 'impossible'].filter(t => S.open.includes(t)), r = TR.rng(S.player + 'wall' + S.rounds), old = (S.walls || []).slice(-5).map(w => w.recipe.split('~')), last = old.length ? old[old.length - 1][0] : null;
    let it = null, t = null;
    for (let k = 0; k < 24 && !it; k++) { t = r.pick(types.length ? types : ['order.grids']); const x = C.idea(S, t, 12, null, r); if (k < 16 && (t === last || old.some(o => o[0] === t && o[2] === x.idea))) continue; it = TR.make(t, x.idea, x.level, r.int(2 ** 31)); }      // never the trick of the last walls
    if (it) S.wall = { recipe: it.recipe, type: t, since: F.day(), tries: 0, solved: null };
  }
  F.wall = function () {
    F.touch(); const w = S.wall; if (!w) return; const s = { what: 'puzzle', type: w.type, recipe: w.recipe, role: 'wall', slot: 'wall' };
    puzzle(s, { mode: 'wall', title: 'The wall', unlimited: true, state: S.side && S.side.wall && S.side.wall.step.recipe === w.recipe ? S.side.wall.state : null, onLabel: 'Next', then: r => { w.tries += r ? r.tries : 0; if (r && r.solved) { w.solved = F.day(); S.walls = (S.walls || []).concat({ recipe: w.recipe, since: w.since, solved: w.solved }); S.wall = null; TR.sound.play('place'); save(); return U.full(root, `<h1>The wall is down.</h1><p>It had stood for ${w.solved - w.since === 0 ? 'less than a day' : w.solved - w.since === 1 ? 'one day' : w.solved - w.since + ' days'}. The next one waits after your next round.</p><div class="thumbs one">${U.thumb(TR.remake(w.recipe), 'pick')}</div><button class="btn" data-tell>Send it to a friend</button><p class="sm">People to tell: <a href="${TR.brand.chimera}" target="_blank" rel="noopener">Chimera on Discord</a></p>`, 'Next', () => TR.app.go('play')), tellWall(w.recipe); } save(); TR.app.go('play'); } });
  };

  /* ---------- the daily machine and sent puzzles ---------- */
  F.daily = function () {
    F.touch(); const n = TR.daily.number(Date.now() + (S.dayShift || 0) * 864e5), st = TR.daily.state(S, n); show(); if (st.done) return dailyCard(n, st); document.body.dataset.at = 'item';
    const run = () => { F.screen = TR.daily.play(root, S, n, { save, onPause: () => { show(); document.body.dataset.at = ''; TR.app.go('play'); }, row: (item, r, stage) => row({ type: item.type, role: 'daily' }, item, r, null, { mode: 'daily' }), onDone: end => { F.screen = null; if (end) { document.body.dataset.at = ''; return dailyCard(n, st); } run(); } }); }; run();
  };
  function dailyCard(n, st) { U.full(root, TR.daily.card(n, st) + `<p class="sm">Compare cards with others: <a href="${TR.brand.chimera}" target="_blank" rel="noopener">Chimera on Discord</a></p>`, 'Done', () => TR.app.go('play')); const old = root.onclick; root.onclick = e => { if (e.target.closest('[data-go=share-daily]')) return U.give(TR.daily.text(n, st), 'Card copied.'); old(e); }; }
  F.sent = function (recipe) {
    const it = TR.remake(recipe); if (!it || TR.type(it.type).case) return U.toast('This puzzle needs another version of the app.');
    F.touch(); puzzle({ what: 'puzzle', type: it.type, recipe, role: 'sent', slot: 'sent' }, { mode: 'sent', title: 'Sent to you', then: r => U.full(root, `<h1>${!r.solved ? 'That one kept its secret.' : r.first ? 'Solved, first try.' : 'Solved, second try.'}</h1><button class="btn" data-back>Send it back with your result</button>`, S.intro ? 'Continue' : 'Start', () => { root.onclick = null; if (S.intro) TR.app.go('play'); else F.on(); }) || (() => { const old = root.onclick; root.onclick = e => { if (e.target.closest('[data-back]')) return U.give(`${!r.solved ? 'It beat me' : r.first ? 'Solved, first try' : 'Solved, second try'}. Your turn.\n${TR.brand.address ? TR.brand.address + '#p=' + recipe : 'Code: ' + recipe}\nMade by the Chimera community: <${TR.brand.chimera}>`, 'Copied.'); old(e); }; })() });
  };

  /* ---------- doors for the other parts (CONTRACTS-LOOP §3); step 0: not there yet ---------- */
  F.play = puzzle; for (const door of ['climb', 'lesson', 'visitor', 'sealedShow', 'pairTest']) F[door] = F[door] || (() => U.toast('Not in this build yet.'));
})();
