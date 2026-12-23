/* The item screen: one pattern for every place. Plate above, slot with a line of text and the tools, bar with the main button.
   States: answer -> (set) -> right | broke -> second -> right | told -> on. */
(function () {
  'use strict';
  const TR = globalThis.TR, U = TR.ui, LINE = 22, HEAD = 44, BAR = 56, IDLE = 60000;

  /* o: { role, dots: [n, i], state, count, onState(st), onFirst(ok, answer) → { expected }, onUndoFirst(), onDone(result), onPause(), onHelp(), cue, unlimited } */
  TR.itemScreen = function (root, item, o) {
    const p = TR.places[item.place];
    const st = o.state || { recipe: item.recipe, work: p.start(item), phase: 'answer', tries: 0, first: null, firstAnswer: null, end: null, ms: 0, tapMs: null, guide: item.guide ? 0 : null, verdict: null, fits: false, refuted: null };
    let undo = [], busy = false, stopRun = null, last = performance.now(), dead = false;
    root.innerHTML = `<div class="item">
      <header class="ihead"><button class="icon" data-ui="pause" aria-label="Pause">${U.icon('pause')}</button><div class="dots" aria-label="${o.dots ? 'Puzzle ' + (o.dots[1] + 1) : ''}">${o.dots ? Array.from({ length: o.dots[0] }, (_, i) => `<i class="${i < o.dots[1] ? 'on' : i === o.dots[1] ? 'now' : ''}"></i>`).join('') : `<b>${TR.esc(o.title || '')}</b>`}</div><button class="icon" data-ui="help" aria-label="How this screen works">?</button></header>
      <main class="plate"><div class="stage" role="group"></div></main>
      <section class="slot"><div class="line"><div class="say" aria-live="polite"></div></div><div class="tools"></div></section>
      <footer class="bar"><button class="icon" data-ui="undo" aria-label="Undo">${U.icon('undo')}</button><button class="quiet" data-ui="skip">Skip</button><button class="quiet" data-ui="fits" hidden></button><span class="sp"></span><button class="go" data-ui="main"></button></footer></div>`;
    const E = { item: U.$('.item', root), stage: U.$('.stage', root), plate: U.$('.plate', root), slot: U.$('.slot', root), line: U.$('.line', root), say: U.$('.say', root), tools: U.$('.tools', root), undo: U.$('[data-ui=undo]', root), skip: U.$('[data-ui=skip]', root), fits: U.$('[data-ui=fits]', root), main: U.$('[data-ui=main]', root) };
    let box = null;

    const clock = () => { const t = performance.now(); if (!document.hidden && !busy && (st.phase === 'answer' || st.phase === 'second')) st.ms += Math.min(t - last, IDLE); last = t; };
    const save = () => { clock(); if (o.onState) o.onState(st); };
    const value = () => p.value(item, st.work);
    const alike = (a, b) => p.same ? p.same(item, a, b) : TR.same(a, b);
    const answering = () => st.phase === 'answer' || st.phase === 'second';

    function measure() {
      const v = U.view(), wide = v.wide, line = Math.round(LINE * U.fs * 2) + 8, w = wide ? 360 : v.w;
      const most = Math.floor(v.h * (wide ? 1 : 0.6)) - line - (wide ? HEAD + BAR : 0);
      const toolsH = Math.min(most, Math.max(44, Math.round(p.toolsHeight(item, { w: Math.min(w, 560) - 24, h: v.h, wide }))));
      E.item.classList.toggle('wide', wide);
      E.item.style.setProperty('--line-h', line + 'px'); E.item.style.setProperty('--tools-h', toolsH + 'px');
      box = { plate: wide ? { w: v.w - 360 - 24, h: v.h - 16, wide } : { w: Math.min(v.w - 24, v.large ? 760 : 560), h: v.h - HEAD - BAR - line - toolsH - 14, wide }, tools: { w: Math.min(w, 560) - 24, h: toolsH, wide } };
    }
    function draw(ms) {
      U.swap(E.stage, p.plate(item, st.work, box.plate), ms);
      U.swap(E.tools, p.tools(item, st.work, box.tools), ms);
      E.stage.setAttribute('aria-label', p.words(item, st.work));
      bar();
    }
    function bar() {
      const m = p.main(item, st.work), g = st.guide !== null ? item.guide[st.guide] : null;
      let label = m.label, on = m.ready;
      if (stuck()) on = false;
      if (st.phase === 'broke') { label = 'Try again'; on = true; }
      if (st.phase === 'right' || st.phase === 'told') { label = o.onLabel || 'Next'; on = true; }
      if (g && g.at !== 'main' && answering()) on = false;
      E.main.textContent = label; E.main.setAttribute('aria-disabled', busy ? false : !on);      // it can still be tapped: then it says what is missing
      E.undo.disabled = !undo.length || !answering() || busy; E.undo.style.visibility = answering() ? '' : 'hidden';
      E.skip.hidden = !answering() || st.guide !== null || o.noSkip;
      const canFit = o.count !== false && !st.fits && st.tries > 0 && (st.phase === 'broke' || st.phase === 'told') && st.guide === null;
      E.fits.hidden = !canFit; E.fits.textContent = p.ruleFits ? 'My rule fits too' : 'Something is wrong here';
      E.item.classList.toggle('off', !answering()); E.item.classList.toggle('told', st.phase === 'told');
      E.item.classList.toggle('guided', !!g && answering());
      for (const n of U.$$('.point', root)) n.classList.remove('point');
      if (g && answering()) { const n = g.at === 'main' ? E.main : U.$('[data-do="' + CSS.escape(g.at) + '"]', root); if (n) n.classList.add('point'); }
    }
    /** After a miss the old answer is still there: it has to change first. */
    const stuck = () => st.phase === 'second' && p.main(item, st.work).final && TR.same(value(), st.lastAnswer);
    function hint() { const m = p.main(item, st.work); E.line.className = 'line'; E.say.innerHTML = `<span>${TR.esc(stuck() ? 'That is the same answer. Change it first.' : m.why || 'Give an answer first.')}</span>`; E.main.classList.remove('nudge'); void E.main.offsetWidth; E.main.classList.add('nudge'); }
    function talk() {
      const g = st.guide !== null ? item.guide[st.guide] : null; let kind = '', text = p.ask ? p.ask(item, st.work) : item.ask;
      if (answering() && g) text = g.say;
      else if (st.phase === 'answer' && o.cue) text += ' ' + o.cue;
      else if (stuck()) text = 'Your answer is still there. Change it.';
      else if (!answering()) { kind = st.phase === 'right' ? 'ok' : st.phase === 'broke' ? st.free ? 'eq' : 'no' : st.phase === 'told' && !item.retry ? 'no' : ''; text = st.verdict; }
      E.line.className = 'line ' + kind;
      E.say.innerHTML = (kind ? `<i class="sign">${U.icon(kind)}</i>` : '') + `<span>${TR.esc(text)}</span>`;
      E.say.style.fontSize = ''; for (let k = 0.95; k > 0.74 && E.say.scrollHeight > E.line.clientHeight - (st.phase === 'told' ? 12 : 0); k -= 0.05) E.say.style.fontSize = k.toFixed(2) + 'em';      // a long verdict in large text
    }

    /* ---------- the run ---------- */
    async function play(steps, slow) {
      const groups = []; for (const s of steps) { const g = groups[groups.length - 1]; if (g && s.t !== undefined && g[0].t === s.t) g.push(s); else groups.push([s]); }
      const gap = U.reduced() ? 60 : slow ? 620 : Math.min(320, 3000 / Math.max(1, groups.length)); let stopped = false;
      busy = true; E.item.classList.add('running'); bar(); stopRun = () => { stopped = true; };
      for (let i = 0; i < groups.length && !dead; i++) {
        const quick = stopped;
        for (const s of groups[i]) {
          const n = s.at && U.$('[data-at="' + CSS.escape(s.at) + '"]', root); if (!n) continue;
          if (s.show !== undefined && s.show !== null) U.swap(n, s.show, Math.min(300, gap * 0.9));
          for (const x of U.$$('.lit', root)) if (!groups[i].some(q => U.$('[data-at="' + CSS.escape(q.at || '') + '"]', root) === x)) x.classList.remove('lit');
          n.classList.add('lit'); if (s.ok === false) n.classList.add('bad');
        }
        if (!quick) { TR.sound.play(groups[i].some(s => s.ok === false) ? 'broke' : groups.length > 10 ? 'tick' : 'step', i); for (let t = 0; t < gap && !stopped && !dead; t += 40) await U.wait(40); }
      }
      if (!stopped && !dead) await U.wait(U.reduced() ? 0 : 160);
      busy = false; stopRun = null; E.item.classList.remove('running');
      return !stopped;
    }

    async function set() {
      clock();
      const answer = value(), right = p.judge(item, answer).right, run = p.run(item, answer, st.work), free = run.end === 'heavier' && st.tries === 0 && !st.heavier, first = st.tries === 0;      // a heavier rule that fits everything: the first time it costs nothing
      if (free) st.heavier = true; else st.tries++; st.lastAnswer = answer; TR.sound.play('set'); if (run.work) undo = [];
      if (first && !free) {
        const known = right && (!run.luck || run.luck.sure); if (run.luck) st.luck = run.luck;      // opened while several answers could still have been the right one: solved, but not known
        st.first = known; st.firstAnswer = answer; st.end = run.end;
        if (!right) { const f = p.refuted(item, answer, st.work); st.refuted = !!f; }
        if (o.onFirst && st.guide === null) st.count = o.onFirst(known, answer, st);
      }
      st.verdict = run.say; const work = st.work;
      if (run.end === 'none') { E.plate.classList.add('shake'); TR.sound.play('shake'); setTimeout(() => E.plate.classList.remove('shake'), 420); }
      const g = st.guide; if (g !== null) st.guide = null;
      st.phase = 'run'; busy = true; E.say.innerHTML = ''; E.line.className = 'line'; bar(); if (o.onState) o.onState(Object.assign({}, st, { phase: right ? 'right' : free || (first && item.retry && g === null) ? 'broke' : 'told', work: run.work || work }));
      await play(run.steps); if (dead) return;
      if (right) { st.work = run.work || work; st.phase = 'right'; TR.sound.play('right'); talk(); bar(); E.item.classList.add('won'); return save(); }
      if (o.unlimited) { if (o.onWrong) o.onWrong(); st.phase = 'broke'; st.next = run.work || work; talk(); bar(); return save(); }
      if (free || (first && item.retry)) { st.phase = 'broke'; st.free = free; st.next = run.work || work; talk(); bar(); return save(); }
      // the second miss: the right rule plays slowly
      st.phase = 'broke'; talk(); st.phase = 'told'; busy = true; bar(); stopRun = null;
      let go = false; stopRun = () => { go = true; }; for (let t = 0; t < 1300 && !go && !dead; t += 40) await U.wait(40); if (dead) return;
      const t = p.tell(item, st.work); st.work = t.work || p.fill(item, item.answer); st.verdict = t.say; talk(); draw(300);
      await play(t.steps, true); if (dead) return;
      talk(); bar(); save();
    }

    let held = 0;      // a test that can't be taken back was just made: a second tap right behind it is a slip
    function act(id) {
      if (performance.now() < held && st.guide === null && !(p.main(item, st.work) && id === 'main')) return;
      if (busy) { if (stopRun) stopRun(); return; }
      if (st.phase === 'right' || st.phase === 'told') return done(false);
      if (st.phase === 'broke') { st.free = false; st.phase = 'second'; st.work = st.next || st.work; E.item.classList.remove('won'); last = performance.now(); draw(); talk(); return save(); }
      const g = st.guide !== null ? item.guide[st.guide] : null;
      if (g && g.at !== id) { const n = U.$('.point', root); if (n) { n.classList.remove('nudge'); void n.offsetWidth; n.classList.add('nudge'); } if (!st.ring) { st.ring = 1; U.toast('Tap the one with the pink ring.'); } return; }
      if (st.tapMs === null) { clock(); st.tapMs = Math.round(st.ms); }
      if (id === 'main') {
        const m = p.main(item, st.work); if (!m.ready || stuck()) return hint();
        if (m.final) return set();
      }
      let w = p.tap(item, st.work, id);
      if (w === st.work) { if (g) step(); return; }
      if (w.fixed) { held = performance.now() + 400; undo = []; w = Object.assign({}, w); delete w.fixed; } else { undo.push([st.work, st.guide]); if (undo.length > 50) undo.shift(); }      // a test was made: no way back before it
      st.work = w; TR.sound.play('tap'); draw(); if (g) step(); else talk(); save();
      if (p.main(item, w).now && !busy) set();
    }
    function step() { st.guide++; if (st.guide >= item.guide.length) st.guide = null; talk(); bar(); }
    function done(skipped) {
      clock(); dead = true;
      const r = { recipe: item.recipe, first: st.first, end: st.end, second: st.tries > 1 ? st.phase === 'right' : null, solved: st.phase === 'right', skipped, ms: Math.round(st.ms), tapMs: st.tapMs, firstAnswer: st.firstAnswer, refuted: st.refuted, fits: st.fits, count: st.count, tries: st.tries, luck: st.luck, work: st.work, tests: p.tests ? p.tests(item, st.work) : undefined,
        trap: item.trap && st.firstAnswer !== null ? { move: item.trap.move, fell: alike(item.trap.answer, st.firstAnswer) } : null,
        without: item.law && item.law.without !== undefined && item.law.without !== null && st.firstAnswer !== null ? alike(item.law.without, st.firstAnswer) : null };
      destroy(); o.onDone(r);
    }
    function onClick(e) {
      const ui = e.target.closest('[data-ui]'), d = e.target.closest('[data-do]');
      if (busy && !(ui && (ui.dataset.ui === 'pause' || ui.dataset.ui === 'help'))) { if (stopRun) stopRun(); return; }
      if (ui) {
        const a = ui.dataset.ui;
        if (a === 'main') return act('main');
        if (a === 'undo') { if (undo.length) { [st.work, st.guide] = undo.pop(); draw(); talk(); save(); } return; }      // a guided puzzle goes back one step too
        if (a === 'skip') { if (st.first === null) st.end = 'skip'; return done(true); }
        if (a === 'pause') { save(); return o.onPause && o.onPause(); }
        if (a === 'help') return U.sheet(`<h2>${TR.esc(p.name)}</h2><p>${TR.esc(p.how)}</p><button class="btn go" data-act="close">Got it</button>`, { label: 'How this screen works' });
        if (a === 'fits') return U.sheet(p.ruleFits ? `<h2>My rule fits too</h2><p>Hold it against everything you were shown. Does it fit all of it? Then this puzzle doesn’t count for or against you.</p><label class="sm" for="fr">Your rule in a few words, if you like</label><input id="fr" type="text" maxlength="160" autocomplete="off"><div class="row"><button class="btn" data-act="close">Not quite</button><button class="btn go" data-act="yes">It fits all of it</button></div>`
          : `<h2>Something is wrong here</h2><p>If the puzzle itself is wrong or can’t be read, it doesn’t count for or against you.</p><label class="sm" for="fr">What is wrong, if you like</label><input id="fr" type="text" maxlength="160" autocomplete="off"><div class="row"><button class="btn" data-act="close">It’s fine</button><button class="btn go" data-act="yes">Don’t count it</button></div>`,
          { label: 'About this puzzle', on: (x, b, close, el) => { if (x !== 'yes') return; const t = U.$('#fr', el).value.trim(); st.fits = true; if (o.onUndoFirst) o.onUndoFirst(st); if (o.onFitsNote) o.onFitsNote(t); close(); U.toast('Noted. This one doesn’t count.'); bar(); save(); } });
      }
      if (d && !d.disabled && answering()) act(d.dataset.do);
    }
    function onKey(e) {
      if (U.sheetOpen() || e.ctrlKey || e.metaKey || e.altKey) return;
      const d = e.target.closest && e.target.closest('[data-do]'), b = e.target.tagName === 'BUTTON';
      if ((e.key === 'Enter' || e.key === ' ') && d && !b) { e.preventDefault(); return act(d.dataset.do); }
      if (e.key === 'Enter' && !d && !(b && e.target.dataset.ui && e.target.dataset.ui !== 'main')) { e.preventDefault(); if (busy) return stopRun && stopRun(); act('main'); return; }
      if (e.key === 'Escape') { e.preventDefault(); save(); return o.onPause && o.onPause(); }
      if ((e.key === 'Backspace' || e.key === 'u') && !busy && undo.length && answering()) { e.preventDefault(); return E.undo.click(); }
      const map = p.keys && answering() && !busy ? p.keys(item, st.work) : null; if (map && map[e.key]) { e.preventDefault(); act(map[e.key]); }
    }
    const onSize = () => { if (busy) return; measure(); draw(0); talk(); }, onHide = () => { if (document.hidden) save(); else last = performance.now(); };
    function destroy() { dead = true; root.removeEventListener('click', onClick); document.removeEventListener('keydown', onKey); removeEventListener('resize', onSize); document.removeEventListener('visibilitychange', onHide); }
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (!dead && !busy) talk(); });      // the line is fitted again when the typeface is there
    root.addEventListener('click', onClick); document.addEventListener('keydown', onKey); addEventListener('resize', onSize); document.addEventListener('visibilitychange', onHide);
    if (st.phase === 'run') st.phase = 'answer';
    if (st.phase === 'broke' && !st.next) st.next = st.work;
    if (st.phase === 'told') { const t = p.tell(item, st.work); st.work = t.work || p.fill(item, item.answer); st.verdict = t.say; }
    measure(); draw(0); talk(); save();
    return { destroy, state: st, item, act, refresh: onSize, get busy() { return busy; } };
  };
})();
