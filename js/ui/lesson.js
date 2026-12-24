/* The three lessons (docs/dev/CONTRACTS-LOOP.md §4, §13.1). Each: the Voice solves one in front of you, fast, sure and wrong; one tap shows where; the question gets its name; then one of the player's own.

   TR.lessonScreen(root, S, move, o, done)
     o.play(step, { cue, state }) → Promise(result)     shows one puzzle; null if it can't be built
     o.save({ at, step, state })                        keeps where we are · o.state: what was kept, or null
     done()                                             once, at the very end
   at: 'voice' · 'name' the page with the question · 'own' */
(function () {
  'use strict';
  const TR = globalThis.TR, U = TR.ui, esc = TR.esc, LES = TR.lessons = {};
  TR.composer.lessonsBuilt = 3;
  const face = mood => TR.cases && TR.cases.voice ? TR.cases.voice(mood) : U.voice;

  /* ---------- what the Voice does ----------
     A scene: { ask, box(v) → { w, h }, draw(box, k) → html of moment k (0: before the Voice has begun; one more than `show` has: now it's the player's turn), show: [[what it says, mood, sound] …] one for each moment,
                things: what can be tapped, id(node), tap(id) → { ok, say }, end(id, x) → { say, ask }, best: the id that is right when the third tap is wrong too } */
  const pieces = { data: { t: [[[0, 2, 1, 1], [0, 2, 1, 2], [0, 2, 1, 3]], [[3, 0, 1, 2], [3, 0, 1, 3], [3, 0, 1, 1]], [[1, 1, 1, 1], [1, 1, 1, 3], null]], gap: [2, 2], dir: 'r', why: 'Every row has one, two and three. Only two is missing.' }, answer: [1, 1, 1, 2] }, four = [1, 1, 1, 4];
  /* a gate with a rule: what goes in is a triangle. Two ideas fit the first three cards; cards 3 and 4 tell them apart, 5 and 6 don't */
  const gate = { rule: ['is', 0, 2], idea: ['is', 2, 2], cards: [[2, 2, 2, 1], [2, 0, 2, 2], [2, 1, 2, 1], [2, 2, 0, 2], [1, 0, 0, 1], [0, 2, 2, 2], [0, 1, 0, 1]], sent: 3 };
  const buses = { set: 'times', form: 'who', q: 'first', rows: [{ name: 'Lake', t: [9, 1, 8], hide: [false, true] }, { name: 'Hill', t: [9, 1, 5], hide: [false, false] }, { name: 'Park', t: [9, 4, 2], hide: [false, true] }], notes: [], more: null, opts: ['Lake', 'Hill', 'Park'], voice: 0, why: '' };
  const at = (h, m) => h * 60 + m, WORLDS = [[at(9, 12), at(9, 15), at(9, 42)], [at(9, 18), at(9, 15), at(9, 42)]];
  const lets = (rule, i) => TR.worlds.figures.yes.fits(rule, gate.cards[i]), tellRule = r => TR.worlds.figures.yes.tell(r);

  LES.scenes = {
    fits: {
      box: v => ({ w: v.wide ? v.w - 380 : Math.min(v.w - 32, 440), h: v.wide ? v.h - 20 : TR.clamp(v.h - 290 * Math.max(1, U.fs), 170, 380) }),
      draw(box, k) { return `<div class="les-table">${TR.places.missing.plate(pieces, { p: four }, box).replace('class="ftable"', `class="ftable${k < 2 ? ' les-blank' : ''}"`)}</div>`; },
      show: [['Oh, I know this one.', 'sure'], ['One, two, three. One more each time!', 'sure', 'step'], ['So: four. Easy. I’m sure.', 'proud', 'set']],
      ask: 'It isn’t four. In which row does “one more each time” break? Tap it.', things: '.les-row', id: n => 'r' + n.dataset.row,
      /* a frame around every row, laid over the table: the whole row is one thing to tap */
      open(stage) {
        const t = U.$('.les-table', stage), b = t.getBoundingClientRect(); for (const n of U.$$('.les-row', t)) n.remove();
        for (let r = 0; r < 3; r++) { const a = U.$(`[data-at="r${r}c0"]`, t), z = U.$(`[data-at="r${r}c2"]`, t); if (!a || !z) continue; const p = a.getBoundingClientRect(), q = z.getBoundingClientRect(); t.append(U.el(`<button class="les-row les-tap" data-row="${r}" aria-label="Row ${r + 1}: ${['one, two, three', 'two, three, one', 'one, three, and four in the gap'][r]}" style="left:${p.left - b.left - 4}px;top:${p.top - b.top - 3}px;width:${q.right - p.left + 8}px;height:${p.height + 6}px"></button>`)); }
      },
      tap: id => id === 'r0' ? { say: 'One, two, three: here it works. Look at another row.' } : { ok: true }, best: 'r1',
      async end(id, x) {
        const p = TR.places.missing, last = id === 'r2', steps = last ? [{ at: 'r2c0', ok: true }, { at: 'r2c1', ok: false }] : p.run(pieces, four, { p: four }).steps.slice(3);
        for (const s of steps) await x.step(s);
        return { say: last ? 'One … three? Oh.' : 'Two, three … one? Oh.', ask: '“One more each time” works in the first row and nowhere else.' };
      }
    },
    settle: {
      head: 'What goes in?', box: v => ({ w: v.wide ? v.w - 380 : Math.min(v.w - 32, 440), h: v.wide ? v.h - 44 : TR.clamp(v.h - 330 * Math.max(1, U.fs), 200, 330), wide: v.wide }),
      draw(box, k, tapped) {
        const F = TR.worlds.figures, over = tapped !== undefined, own = k > 2, h = Math.round(TR.clamp(box.h * 0.2, 44, 62)), w = Math.round(TR.clamp((box.w - 40) / 4, 52, 84)), size = i => F.draw(gate.cards[i], { w: w - 10, h: h - 8 }, { most: 2, max: Math.min(38, h - 12) });
        const card = i => `<span class="les-fig" data-k="c${i}" style="width:${w}px;height:${h}px">${size(i)}</span>`, free = [3, 4, 5, 6].filter(i => i !== tapped), all = [0, 1, 2].slice(0, k > 2 ? 3 : k + 1).concat(over ? tapped : []);
        const idea = (rule, who, cls) => `<div class="les-idea ${cls}"><small>${who}</small><b>${tellRule(rule)}</b></div>`, slot = i => i === tapped ? `<span class="les-gone" style="width:${w}px;height:${h}px"></span>` : `<button class="les-fig${own && !over ? ' les-tap' : ''}" data-card="${i}" data-k="c${i}" ${own && !over ? '' : 'tabindex="-1"'} aria-label="${F.say(gate.cards[i])}" style="width:${w}px;height:${h}px">${size(i)}</button>`;
        return `<div class="les-gate" style="width:${box.w}px;--rows:${2 * h + 5}px"><div class="les-ideas">${idea(gate.idea, 'The Voice', over ? 'out' : '')}${own ? idea(gate.rule, 'Another idea', over ? 'yes' : 'new') : '<div class="les-idea none"></div>'}</div>
          <div class="les-pair"><div class="les-well"><b>IN</b><div>${all.filter(i => lets(gate.rule, i)).map(card).join('')}</div></div><div class="les-well thin"><b>OUT</b><div>${all.filter(i => !lets(gate.rule, i)).map(card).join('')}</div></div></div>
          <div class="les-tray">${[3, 4, 5, 6].map(slot).join('')}</div></div>`;
      },
      show: [['A big triangle went in. So: big ones go in. I’m sure.', 'sure'], ['I’ll send another big triangle. In!', 'sure', 'set'], ['And one more. In again! That settles it.', 'proud', 'set']],
      ask: 'Another idea fits all three, too. Tap a card that only one of the two lets in.', things: '.les-tray .les-tap', id: n => 'c' + n.dataset.card,
      tap: id => { const i = +id[1], a = lets(gate.idea, i), b = lets(gate.rule, i); return a !== b ? { ok: true } : { say: a ? 'Both ideas let this one in. It can’t tell them apart.' : 'Both ideas keep this one out. It can’t tell them apart.' }; }, best: 'c3',
      async end(id, x) {
        const i = +id[1], went = lets(gate.rule, i); await x.wait(120); x.put(3, i); await x.wait(420);
        return { say: went ? 'But they’re small! Oh.' : 'But they’re big! Oh.', ask: `It ${went ? 'went in' : 'stayed out'}, so “big ones” is wrong. One card settled it.` };
      }
    },
    else: {
      head: 'Which bus leaves first?', box: v => ({ w: v.wide ? v.w - 380 : Math.min(v.w - 32, 440), h: 0 }),
      draw(box, k, up) {
        const T = TR.enough.sets.times, two = k < 1 ? '' : WORLDS.map((w, i) => `<div class="les-w${up && !i ? ' out' : ''}${up && i ? ' yes' : ''}">${T.mini(buses, w)}<p>${i ? 'Hill' : 'Lake'} first</p></div>`).join('');
        return `<div class="les-bus${k > 1 && !up ? ' own' : ''}">${T.scene(buses, up ? { more: { row: 0, t: buses.rows[0].t } } : {})}<div class="les-two">${two}</div></div>`;
      },
      show: [['Lake! 9:1-something comes before 9:15. I’m sure.', 'sure'], ['It fits! What else could there be?', 'proud', 'line']],
      ask: 'Both pictures fit. What would tell them apart? Tap it on the board.', things: '.les-bus>.enough-sheet>.enough-line', id: n => 'row' + [...n.parentNode.children].indexOf(n),
      tap: id => id === 'row0' ? { ok: true } : { say: id === 'row1' ? 'No leaf there: you can read that one already.' : 'Under that leaf it’s 9:40 or later. Park isn’t first either way.' }, best: 'row0',
      async end(id, x) {
        const leaf = U.$('.les-bus>.enough-sheet>.enough-line svg', x.stage); if (leaf && !U.reduced()) { leaf.style.overflow = 'visible'; const a = leaf.animate([{ transform: 'none', opacity: 1 }, { transform: 'translate(14px,70px) rotate(130deg)', opacity: 0 }], { duration: 520, easing: 'ease-in', fill: 'forwards' }); await a.finished.catch(() => {}); }
        x.put(2, true); return { say: '9:18? Beaten by a leaf.', ask: 'So Hill leaves first. Under the leaf, nobody could know.' };
      }
    }
  };
  LES.data = { pieces, four, gate, buses, WORLDS };      // for the test: what the scenes say is worked out there by the real places
  LES.names = {
    fits: { last: 'I was right for a whole row.', text: 'Hold your first idea against everything you see before you tap Check.' },
    settle: { last: 'I sent two cards for nothing.', text: 'Choose the test on which two ideas disagree. Only that one can settle it.' },
    else: { last: 'Next time I’ll bring a broom.', text: 'Before you call it settled, look for a second answer that fits, too.' }
  };

  /** The Voice performs, then one tap. Resolves when the player goes on. */
  function scene(root, move) {
    const x = LES.scenes[move], box = x.box(U.view()), calm = U.reduced(), turn = x.show.length; let ready = false, tries = 0, over = false, now = [0], hurry = null, from = 0;
    root.onclick = root.onkeydown = null; document.body.dataset.at = 'page';
    root.innerHTML = `<div class="full les les-${move}"><div class="in"><div class="voice"><span class="vo"></span><p aria-live="polite"></p></div>${x.head ? `<p class="les-head">${x.head}</p>` : ''}<div class="stage" role="group"></div></div><div class="foot"><p class="les-ask mute" aria-live="polite">Just watch.</p><button class="btn go" data-ok>Next</button></div></div>`;
    const page = U.$('.les', root), stage = U.$('.stage', root), ask = U.$('.les-ask', root), ok = U.$('[data-ok]', root), vo = U.$('.vo', root), said = U.$('.voice p', root), alive = () => stage.isConnected;
    const say = (text, mood) => { vo.innerHTML = face(mood); said.textContent = text; }, question = (text, cls) => { ask.className = 'les-ask ' + (cls || ''); ask.textContent = text; };
    const things = () => U.$$(x.things, root), open = () => { if (x.open) x.open(stage); for (const n of things()) { n.classList.add('les-tap'); n.setAttribute('tabindex', '0'); if (n.tagName !== 'BUTTON') n.setAttribute('role', 'button'); } };
    const put = (...a) => { now = a; U.swap(stage, x.draw(box, ...a), 420); if (ready && !over) open(); };
    const step = async s => { const n = U.$('[data-at="' + CSS.escape(s.at) + '"]', stage); if (!n) return; if (s.show) U.swap(n, s.show); n.classList.add('lit'); if (!s.ok) n.classList.add('bad'); TR.sound.play(s.ok ? 'step' : 'broke'); await U.wait(calm ? 40 : 320); };
    const wait = ms => U.wait(calm ? 0 : ms), read = text => Promise.race([U.wait(Math.max(1200, 500 + text.length * 38)), new Promise(go => { hurry = go; })]);      // time to read, whatever the setting for movement; a tap goes on
    ok.style.visibility = 'hidden'; put(0); say(x.show[0][0], x.show[0][1]);
    const again = () => { if (!alive()) return removeEventListener('resize', again); Object.assign(box, { wide: false }, x.box(U.view())); put(...now); }; addEventListener('resize', again);
    return new Promise(done => {
      (async () => {
        for (let k = 1; k < turn; k++) { await read(x.show[k - 1][0]); if (!alive()) return; const [text, mood, sound] = x.show[k]; put(k); say(text, mood); if (sound) TR.sound.play(sound); }
        await read(x.show[turn - 1][0]); if (!alive()) return; hurry = null; ready = true; from = performance.now() + 250; put(turn); question(x.ask); page.dataset.ready = '1'; TR.sound.play('tap');
      })();
      const hit = async n => {
        if (!ready || over || performance.now() < from) return; const id = x.id(n), r = x.tap(id); tries++;
        if (!r.ok && tries < 3) { TR.sound.play('tap'); for (const t of things()) t.classList.remove('les-no'); void n.offsetWidth; n.classList.add('les-no'); question(r.say); return; }
        over = true; if (r.ok) { TR.sound.play('set'); n.classList.add('les-hit'); }
        for (const t of things()) { t.classList.remove('les-tap', 'les-no'); t.setAttribute('tabindex', '-1'); }
        const e = await x.end(r.ok ? id : x.best, { step, put, wait, stage }); if (!alive()) return; page.classList.add('les-over');
        TR.sound.play('right'); say(e.say, 'sunk'); question((r.ok ? 'Right. ' : 'Here it is. ') + e.ask, r.ok ? 'yes' : ''); ok.style.visibility = ''; ok.focus({ preventScroll: true });
      };
      root.onclick = e => {
        if (e.target.closest('[data-ok]')) { if (ok.style.visibility) return; root.onclick = root.onkeydown = null; removeEventListener('resize', again); return done(); }
        if (hurry) { const go = hurry; hurry = null; return go(); }
        const n = e.target.closest(x.things); if (n && root.contains(n)) hit(n);
      };
      root.onkeydown = e => {
        if (e.key !== 'Enter' && e.key !== ' ') return; if (hurry) { e.preventDefault(); const go = hurry; hurry = null; return go(); }
        const n = e.target.closest && e.target.closest(x.things); if (n && n.tagName !== 'BUTTON') { e.preventDefault(); hit(n); }
      };
    });
  }
  const page = (root, html, label) => new Promise(ok => U.full(root, html, label, ok));

  TR.lessonScreen = async function (root, S, move, o, done) {
    const Q = TR.moves, now = Object.assign({ at: 'voice', step: null, state: null }, o.state || {}), keep = x => { Object.assign(now, x); o.save({ at: now.at, step: now.step, state: now.state }); };
    if (!['voice', 'name', 'own'].includes(now.at)) Object.assign(now, { at: 'voice', step: null, state: null });      // a lesson that began in a build with opening puzzles
    if (now.at === 'voice') { keep({}); await scene(root, move); keep({ at: 'name' }); }
    if (now.at === 'name') {
      const n = LES.names[move]; await page(root, `<div class="voice les-last"><span class="vo">${face('sunk')}</span><p>${esc(n.last)}</p></div><h1>${esc(Q.name[move])}</h1><p class="les-why">${esc(n.text)}</p><p class="mute">For the next few puzzles this question stands there with you.</p>`, 'Your turn'); keep({ at: 'own' });
    }
    if (!now.step) keep({ step: Q.puzzle(S, move), state: null });
    if (now.step) await o.play(now.step, { cue: true, state: now.state });
    done();
  };
})();
