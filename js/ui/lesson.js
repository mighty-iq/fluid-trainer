/* The three lessons (docs/dev/CONTRACTS-LOOP.md §4). Each: two puzzles with a quick answer, without a word why; the Voice solves one in front of you, fast, sure and wrong,
   and one tap shows where; the question gets its name; then one of the player's own. Who gets both opening puzzles right already does it, and the lesson is over.

   TR.lessonScreen(root, S, move, o, done)
     o.play(step, { cue, state }) → Promise(result)     shows one puzzle; null if it can't be built
     o.save({ at, got, step, state })                   keeps where we are · o.state: what was kept, or null
     done(known)                                        once, at the very end
   at: 0, 1 the opening puzzles · 'voice' · 'name' the page with the question · 'own' · 'known' */
(function () {
  'use strict';
  const TR = globalThis.TR, U = TR.ui, esc = TR.esc, LES = TR.lessons = {};
  TR.composer.lessonsBuilt = 3;
  const face = mood => TR.cases && TR.cases.voice ? TR.cases.voice(mood) : U.voice;

  /* ---------- what the Voice does ----------
     A scene: { ask, box(v) → { w, h }, draw(box, k) → html of moment k (0: before the Voice has begun), show: [[what it says, mood, sound] …] one for each moment,
                things: what can be tapped, id(node), tap(id) → { ok, say }, end(id) → { html, say, ask }, tired: said when the third tap is wrong too, best: the id that is right then } */
  const pieces = { data: { t: [[[0, 2, 1, 1], [0, 2, 1, 2], [0, 2, 1, 3]], [[3, 0, 1, 2], [3, 0, 1, 3], [3, 0, 1, 1]], [[1, 1, 1, 1], [1, 1, 1, 3], null]], gap: [2, 2], dir: 'r', why: 'Every row has one, two and three. Only two is missing.' }, answer: [1, 1, 1, 2] }, four = [1, 1, 1, 4];
  const cards = { data: { rule: ['is', 0, 2], cards: [[2, 2, 2, 1], [2, 0, 2, 2], [2, 1, 2, 1], [2, 2, 0, 2], [0, 2, 2, 2], [1, 0, 0, 1], [0, 1, 0, 1]], given: [0], budget: 3, habit: null, most: 2, why: '', talk: true }, answer: [4] };
  const buses = { set: 'times', form: 'who', q: 'first', rows: [{ name: 'Lake', t: [9, 1, 8], hide: [false, true] }, { name: 'Hill', t: [9, 1, 5], hide: [false, false] }, { name: 'Park', t: [9, 4, 2], hide: [false, true] }], notes: [], more: null, opts: ['Lake', 'Hill', 'Park'], voice: 0, why: '' };
  const at = (h, m) => h * 60 + m, WORLDS = [[at(9, 12), at(9, 15), at(9, 42)], [at(9, 18), at(9, 15), at(9, 42)]];

  LES.scenes = {
    fits: {
      item: pieces, box: v => ({ w: v.wide ? v.w - 380 : Math.min(v.w - 32, 440), h: v.wide ? v.h - 20 : TR.clamp(v.h - 280 * Math.max(1, U.fs), 170, 380) }),
      draw(box, k) { return TR.places.missing.plate(pieces, { p: four }, box).replace('class="ftable"', `class="ftable${k < 2 ? ' les-blank' : ''}"`); },
      show: [['Oh, I know this one.', 'sure'], ['One, two, three.', 'sure', 'step'], ['So: four. Easy. I’m sure.', 'proud', 'set']],
      ask: 'It isn’t four. Tap the row that says no.', things: '.fcell', id: n => n.dataset.at,
      tap: id => id[1] === '1' ? { ok: true } : { say: id[1] === '0' ? 'One, two, three: that row agrees. Look at another.' : 'That’s the row with the gap. Look at a full one.' }, best: 'r1c2',
      async end(id, x) {
        const p = TR.places.missing; for (const s of p.run(pieces, four, { p: four }).steps.slice(3)) await x.step(s);
        return { say: 'Two, three … one? Oh.', ask: '“One more each time” works in the first row and nowhere else.' };
      }
    },
    settle: {
      item: cards, box: v => ({ w: v.wide ? v.w - 380 : Math.min(v.w - 32, 460), h: v.wide ? v.h - 16 : TR.clamp(v.h - 262 * Math.max(1, U.fs), 246, 470), wide: v.wide }),
      draw(box, k, extra) { const w = { given: [1, 2].slice(0, k).concat(extra === undefined ? [] : extra) }; return { main: TR.places.teach.plate(cards, w, box), side: box.wide ? /<div class="tray"[\s\S]*<\/div>(?=<\/div>$)/.exec(TR.places.teach.tools(cards, w, { w: 336, h: 146, wide: true }))[0] : '' }; },
      show: [['Watch. I’ll teach it.', 'sure'], ['A big triangle. See? It agrees!', 'sure', 'set'], ['Another one. It agrees again! I’m a great teacher.', 'proud', 'set']],
      ask: 'That told it nothing new. Tap the card that could have proved it wrong.', things: '.fcard', id: n => n.dataset.at,
      tap: id => id === 'c3' || id === 'c4' ? { ok: true } : { say: +id[1] < 3 ? 'It has seen that one, and it still thinks “big”.' : 'It thinks that one stays out, and it does. No surprise.' }, best: 'c4',
      async end(id, x) {
        const i = +id[1]; await x.wait(150); x.put(2, i); TR.sound.play('right');
        return { say: 'One card? I took two, for nothing.', ask: `It was sure that this one ${i === 3 ? 'stays out' : 'goes in'}. A card that can surprise it settles it.` };
      }
    },
    else: {
      head: 'Which bus leaves first?', box: v => ({ w: v.wide ? v.w - 380 : Math.min(v.w - 32, 440), h: 0 }),
      draw(box, k, up) {
        const T = TR.enough.sets.times, two = k < 1 ? '' : WORLDS.map((w, i) => `<div class="les-w${up && !i ? ' out' : ''}${up && i ? ' yes' : ''}">${T.mini(buses, w)}<p>${i ? 'Hill' : 'Lake'} first</p></div>`).join('');
        return `<div class="les-bus">${T.scene(buses, up ? { more: { row: 0, t: buses.rows[0].t } } : {})}<div class="les-two">${two}</div></div>`;
      },
      show: [['Lake! 9:1-something comes before 9:15. I’m sure.', 'sure'], ['It fits! What else could there be?', 'proud', 'line']],
      ask: 'Both are possible. Tap the thing that would tell them apart.', things: '.les-bus>.enough-sheet>.enough-line', id: n => 'row' + [...n.parentNode.children].indexOf(n),
      tap: id => id === 'row0' ? { ok: true } : { say: id === 'row1' ? 'You can read that one already.' : 'Whatever is under that leaf, Park isn’t first.' }, best: 'row0',
      async end(id, x) { await x.wait(150); x.put(1, true); TR.sound.play('broke'); return { say: '9:18? Beaten by a leaf.', ask: 'So Hill leaves first. As long as the leaf was there, nobody could know.' }; }
    }
  };
  LES.data = { pieces, four, cards, buses, WORLDS };      // for the test: what the scenes say is worked out there by the real places
  LES.names = {
    fits: { last: 'I was right for a whole row.', text: 'The first thing you see often suggests an answer. Hold it against everything else before you tap Check.' },
    settle: { last: 'At least it liked me.', text: 'A test that can only agree with you tells you nothing. Choose one that could prove you wrong.' },
    else: { last: 'Next time I’ll bring a broom.', text: 'An answer that fits may not be the only one. Look for a second before you call it settled, then for what tells the two apart.' }
  };

  /** The Voice performs, then one tap. Resolves when the player goes on. */
  function scene(root, move) {
    const x = LES.scenes[move], v = U.view(), box = x.box(v), calm = U.reduced(); let ready = false, tries = 0, over = false, now = [0];
    root.onclick = null; document.body.dataset.at = 'page';
    root.innerHTML = `<div class="full les les-${move}"><div class="in"><div class="voice"><span class="vo"></span><p aria-live="polite"></p></div>${x.head ? `<p class="les-head">${x.head}</p>` : ''}<div class="stage" role="group"></div></div><div class="foot"><div class="les-side"></div><p class="les-ask" aria-live="polite"></p><button class="btn go" data-ok>Next</button></div></div>`;
    const stage = U.$('.stage', root), side = U.$('.les-side', root), ask = U.$('.les-ask', root), ok = U.$('[data-ok]', root), vo = U.$('.vo', root), said = U.$('.voice p', root), alive = () => stage.isConnected;
    const say = (text, mood) => { vo.innerHTML = face(mood); said.textContent = text; }, question = text => { ask.textContent = text; };
    const things = () => U.$$(x.things, root), open = () => { for (const n of things()) { n.setAttribute('tabindex', '0'); if (n.tagName !== 'BUTTON') n.setAttribute('role', 'button'); } };
    const put = (...a) => { now = a; const h = x.draw(box, ...a); U.swap(stage, h.main || h, 380); if (h.side !== undefined) U.swap(side, h.side, 380); if (ready && !over) open(); };
    const step = async s => { const n = U.$('[data-at="' + CSS.escape(s.at) + '"]', stage); if (!n) return; if (s.show) U.swap(n, s.show); n.classList.add('lit'); if (!s.ok) n.classList.add('bad'); TR.sound.play(s.ok ? 'step' : 'broke'); await U.wait(calm ? 40 : 320); };
    const wait = ms => U.wait(calm ? 0 : ms);
    ok.style.visibility = 'hidden'; put(0); say(x.show[0][0], x.show[0][1]);
    const again = () => { if (!alive()) return removeEventListener('resize', again); Object.assign(box, { wide: false }, x.box(U.view())); put(...now); }; addEventListener('resize', again);
    return new Promise(done => {
      (async () => {
        for (let k = 1; k < x.show.length; k++) { await wait(k > 1 ? 1500 : 1250); if (!alive()) return; const [text, mood, sound] = x.show[k]; put(k); say(text, mood); if (sound) TR.sound.play(sound); }
        await wait(1100); if (!alive()) return; ready = true; question(x.ask); open();
      })();
      const hit = async n => {
        if (!ready || over) return; const id = x.id(n), r = x.tap(id); tries++;
        if (!r.ok && tries < 3) { TR.sound.play('tap'); question(r.say); return; }
        over = true; const e = await x.end(r.ok ? id : x.best, { step, put, wait }); if (!alive()) return;
        for (const t of things()) t.setAttribute('tabindex', '-1'); say(e.say, 'sunk'); question((r.ok ? '' : 'It’s this one. ') + e.ask); ok.style.visibility = ''; ok.focus({ preventScroll: true });
      };
      root.onclick = e => {
        if (e.target.closest('[data-ok]')) { if (!over) return; root.onclick = root.onkeydown = null; removeEventListener('resize', again); return done(); }
        const n = e.target.closest(x.things); if (n && root.contains(n)) hit(n);
      };
      root.onkeydown = e => { const n = (e.key === 'Enter' || e.key === ' ') && e.target.closest && e.target.closest(x.things); if (n && n.tagName !== 'BUTTON') { e.preventDefault(); hit(n); } };
    });
  }
  const page = (root, html, label) => new Promise(ok => U.full(root, html, label, ok));

  TR.lessonScreen = async function (root, S, move, o, done) {
    const Q = TR.moves, now = Object.assign({ at: 0, got: [], step: null, state: null }, o.state || {}), keep = x => { Object.assign(now, x); o.save({ at: now.at, got: now.got.slice(), step: now.step, state: now.state }); };
    /** One puzzle of this lesson: the one that was open, or the next. */
    const play = async (k, cue) => {
      if (!now.step) keep({ step: Q.puzzle(S, move, k), state: null }); if (!now.step) return null;
      return o.play(now.step, { cue, state: now.state });
    };
    const STAGE = {
      async test(k) { const r = await play(k); if (!r) return keep({ at: 'voice', step: null, state: null }); const good = r.first === true, got = now.got.concat(good ? 1 : 0); keep({ got, step: null, state: null, at: !good ? 'voice' : got.length < TR.params.moves.test_out ? k + 1 : 'known' }); },
      async voice() { await scene(root, move); keep({ at: 'name' }); },
      async name() { const n = LES.names[move]; await page(root, `<div class="voice les-last"><span class="vo">${face('sunk')}</span><p>${esc(n.last)}</p></div><h1>${esc(Q.name[move])}</h1><p>${esc(n.text)}</p><p class="mute">For the next few puzzles the question stands there with you.</p>`, 'Your turn'); keep({ at: 'own' }); },
      async own() { await play(2, true); return true; },
      async known() { await page(root, `<h1>You already do this.</h1><p>Both puzzles had a quick answer that looks right, and you left it alone.</p><p>The question behind it is <b>${esc(Q.name[move])}</b> You will meet it again.</p>`, 'Next'); return true; }
    };
    for (;;) if (await (typeof now.at === 'number' ? STAGE.test(now.at) : STAGE[now.at]())) break;
    done(now.at === 'known');
  };
})();
