/* A visitor: a kind of puzzle that is never trained and met once. First page, eight puzzles, "Did you know this kind?", the result, all eight solutions. (CONTRACTS-LOOP §8)

   TR.visitorScreen(root, S, id, o, done)
     o.play(recipe, options) → Promise(result)   shows one puzzle; `options` go to TR.itemScreen as they are: { role, sealed, count, marks, of, title, state, onState, onPause }. The puzzle on the screen is TR.flow.screen, as everywhere
     o.save(now)     keeps `now` = { at, got, state, … } as S.now and writes the save; null: the visitor is over
     o.state         what o.save was given last, or null: the screen goes on from there
     o.pause()       leave for now: take the puzzle away and show Play
     o.test          a visit from the test tools
     done({ later: true }) after "Not today" · done({ knew, stopped, marks }) after the last page
   It reports to TR.measure itself: visitorItem after every puzzle, visited when the question is answered.

   TR.visitorShow(root, S, id, done)   the count and the solutions of a visitor that was here, for the guest list
   TR.solutions(root, list, o, done)   the solutions of a finished set, one after another. list: [{ item, ok: 1 | 0 | null }], o: { at } the one to begin with. done() after "All eight" or the last one.
   A place gives `cover()` → svg with a viewBox: the picture on the first page. It is none of the eight puzzles and gives nothing away. Its `tell` plays on the plate alone. */
(function () {
  'use strict';
  const TR = globalThis.TR, U = TR.ui, esc = TR.esc, OF = 8, NUM = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight'];
  const sum = a => a.reduce((s, x) => s + (x ? 1 : 0), 0), clear = () => { const F = TR.flow; if (F && F.screen && F.screen.destroy) F.screen.destroy(); if (F) F.screen = null; };
  const itemOf = (id, k) => TR.scripted(id, 'v' + (k + 1));
  /* the visitor, with a hat and a suitcase; and the same in a door, for a kind without a picture of its own */
  const WHO = '<path class="visitor-dark" d="M24 20q0-16 15-16t15 16v5H24zM15 25h48v5.5H15zM17 98V64q0-26 22-26t22 26v34z"/><path class="visitor-pink" d="M65 70h23v26H65zM71 70v-6h11v6"/>', STRANGER = `<svg viewBox="0 0 300 200" aria-hidden="true"><path class="visitor-line" d="M88 182V44q0-14 14-14h96q14 0 14 14v138M62 182h176"/><g transform="translate(108 78) scale(1.06)">${WHO}</g></svg>`;

  /** A page over the whole screen. The first 350 ms take no tap: the finger may still be on the button of the page before. */
  function page(root, html, foot, on, focus, hold) {
    const from = performance.now() + (hold || (U.reduced() ? 0 : 350));
    root.innerHTML = `<div class="full visitor"><div class="in">${html}</div>${foot ? `<div class="foot">${foot}</div>` : ''}</div>`; document.body.dataset.at = 'page';
    root.onclick = e => { const b = e.target.closest('[data-v]'); if (b && !b.disabled && performance.now() >= from) on(b.dataset.v, b); };
    const f = U.$(focus || '.go', root) || U.$('h1', root); if (f) { if (f.tagName !== 'BUTTON') f.setAttribute('tabindex', '-1'); f.focus({ preventScroll: true }); }
  }
  const ask = (root, html, foot, focus, hold) => new Promise(ok => page(root, html, foot, v => { root.onclick = null; ok(v); }, focus, hold));
  const signs = (marks, of) => `<span class="visitor-marks" role="img" aria-label="${sum(marks)} of ${of} solved">${Array.from({ length: of }, (_, i) => i < marks.length ? `<i class="${marks[i] ? 'yes' : 'nope'}">${U.icon(marks[i] ? 'ok' : 'no')}</i>` : '<i></i>').join('')}</span>`;

  TR.visitorScreen = async function (root, S, id, o, done) {
    const p = TR.places[id], M = TR.measure, old = S.visitors.now && S.visitors.now.id === id ? S.visitors.now.marks : [], was = o.state && o.state.got ? o.state : { at: old.length || 'door', got: old };
    const now = { at: was.at, got: was.got.slice(), state: was.state || null, knew: was.knew === undefined ? null : was.knew, stopped: !!was.stopped }, keep = x => { Object.assign(now, x); o.save(TR.clone(now)); };
    const art = cls => `<div class="visitor-art ${cls}">${p.cover ? p.cover() : STRANGER}</div>`, two = (a, x, b, y, plain) => `<div class="two"><button class="btn" data-v="${a}">${x}</button><button class="btn${plain ? '' : ' go'}" data-v="${b}">${y}</button></div>`;

    /** One puzzle in the item screen. Resolves with its result, or with { over: true } after "Finish here". */
    function play(k) {
      const recipe = itemOf(id, k).recipe; let finish; const stop = new Promise(ok => { finish = ok; });
      const onPause = () => U.sheet(`<h2>Paused</h2><p class="sm mute">${esc(p.name)}. Everything stays as it is.</p><button class="btn go" data-act="close" data-first>Go on</button><button class="btn visitor-two" data-act="finish">Finish here<small>The visitor leaves and doesn’t come back.</small></button><button class="btn" data-act="home">Leave for now</button>`, {
        label: 'Paused', on: (a, b, close) => { close(); if (a === 'home') return o.pause(); clear(); finish({ over: true }); }
      });
      root.onclick = null;
      return Promise.race([o.play(recipe, { role: 'visitor', sealed: true, count: false, marks: now.got.slice(), of: OF, title: p.name, state: now.state && now.state.recipe === recipe ? now.state : null, onState: state => keep({ state }), onPause }), stop]);
    }

    const STAGE = {
      async door() {
        const v = await ask(root, `<div class="visitor-door"><h1 class="come">A visitor<svg class="visitor-who" viewBox="0 0 92 98" aria-hidden="true">${WHO}</svg></h1>${art('come')}<div class="visitor-text come"><h2>${esc(p.name)}</h2><p>You’ll meet it once. Nobody has shown you how it works.</p><p class="mute sm">Eight short puzzles, one try each.</p></div></div>`, two('later', 'Not today', 'start', 'Start'));
        if (v === 'later') return true; TR.sound.play('set'); keep({ at: 0 });
      },
      async puzzle(k) {
        const r = await play(k); if (r && r.over) return void keep({ at: 'ask', state: null, stopped: true });
        const got = now.got.concat(r && r.solved && r.first !== false ? 1 : 0); let miss = 0; while (miss < got.length && !got[got.length - 1 - miss]) miss++;
        M.visitorItem(S, id, k, got[k] === 1); keep({ got, state: null, at: got.length === OF ? 'ask' : miss === TR.params.visitors.offer_to_stop_after_misses ? 'offer' : got.length });
      },
      async offer() {
        const left = OF - now.got.length, v = await ask(root, `<h1>Go on, or finish here?</h1>${signs(now.got, OF)}<p>What you have done counts either way. ${NUM[left]} ${left === 1 ? 'is' : 'are'} left.</p>`, two('finish', 'Finish here', 'on', 'Go on'));
        keep(v === 'on' ? { at: now.got.length } : { at: 'ask', stopped: true });
      },
      /* before the result can colour the answer. The two buttons stand in the middle: where Next was, a second tap would answer */
      async ask() {
        const v = await ask(root, `<div class="visitor-door"><h1>Did you know this kind of puzzle?</h1>${art('small')}<p class="visitor-text">From before today, from anywhere.</p></div>${two('no', 'No', 'yes', 'Yes', true)}`, '', 'h1', 400);
        M.visited(S, id, { knew: v === 'yes', stopped: now.stopped, test: !!o.test }, TR.flow && TR.flow.day ? TR.flow.day() : Math.floor(Date.now() / 864e5)); keep({ at: 'result', knew: v === 'yes' }); TR.sound.play('place');
      },
      async result() { await result(root, S, id, now.got, now.knew, !Object.keys(S.visitors.done).some(x => x !== id && !S.visitors.done[x].test)); return true; }
    };
    for (;;) if (await (typeof now.at === 'number' ? STAGE.puzzle(now.at) : STAGE[now.at]())) break;
    root.onclick = null; if (now.at === 'door') return done({ later: true });
    o.save(null); done({ knew: now.knew, stopped: now.stopped, marks: now.got });
  };

  /** The count and the eight solutions. first: this was the first visitor of all; count: say the count whatever it is. */
  async function result(root, S, id, got, knew, first, count) {
    const p = TR.places[id], n = sum(got), items = Array.from({ length: OF }, (_, k) => ({ item: itemOf(id, k), ok: k < got.length ? got[k] : null })); let seen = null;
    for (;;) {
      const v = await ask(root, `<div>${count || n >= TR.params.loop.visitor_count_shown_from ? `<h1 class="visitor-count">${n} of ${OF}</h1>${knew ? '' : '<p class="visitor-lead">on a kind you had never seen.</p>'}${got.length < OF ? `<p class="mute sm">You played ${got.length} of the eight.</p>` : ''}` : '<h1>A strange one.</h1><p class="visitor-lead">The count is under You.</p>'}</div>
        ${first ? '<p>Visitors help us find out together whether practice reaches puzzles nobody practised. That takes many players.</p>' : ''}
        <div><h3>How they work</h3><div class="visitor-thumbs">${items.map((x, k) => `<button class="visitor-thumb" data-v="${k}" aria-label="Puzzle ${k + 1}${x.ok === null ? '' : x.ok ? ', solved' : ', missed'}. Watch the solution.">${p.thumb(x.item, { w: 160, h: 112 })}<span>${k + 1}${x.ok === null ? '' : `<i class="${x.ok ? 'yes' : 'nope'}">${U.icon(x.ok ? 'ok' : 'no')}</i>`}</span></button>`).join('')}</div></div>
        <p class="mute sm">Everybody meets the same eight. Please keep to yourself how they work.</p>`, seen === null ? '<div class="two"><button class="btn" data-v="out">Not now</button><button class="btn go" data-v="0">Watch them</button></div>' : '<button class="btn go" data-v="out">Continue</button>', seen === null ? '.go' : `[data-v="${seen}"]`);
      root.onclick = null; if (v === 'out') return; seen = await new Promise(ok => TR.solutions(root, items, { at: +v }, ok));
    }
  }
  /** The page of a visitor that was here (for the guest list under You): its count and its solutions again. */
  TR.visitorShow = async function (root, S, id, done) { const d = S.visitors.done[id] || { marks: [], knew: true }; await result(root, S, id, d.marks || [], d.knew, false, true); done(); };

  /* ---------- solutions, one after another: the plate plays `tell`, the sentence stands under it ---------- */
  TR.solutions = function (root, list, o, done) {
    let k = o && o.at || 0, turn = 0; const last = list.length - 1, from = performance.now() + (U.reduced() ? 0 : 350);      // the finger may still be on the button of the page before
    const off = () => { turn++; document.removeEventListener('keydown', key); removeEventListener('resize', size); }, here = () => U.$('.visitor-show', root) || off();      // another page took the place: this one is over
    const leave = () => { off(); root.onclick = null; done(k); }, size = () => { if (here()) draw(false); };
    const go = to => { if (to < 0) return; if (to > last) return leave(); k = to; draw(true); };
    const key = e => { if (!here() || U.sheetOpen() || e.ctrlKey || e.metaKey || e.altKey) return; if (e.key === 'ArrowRight') go(k + 1); else if (e.key === 'ArrowLeft') go(k - 1); else if (e.key === 'Escape') leave(); else return; e.preventDefault(); };
    async function draw(fresh) {
      const me = ++turn, { item, ok } = list[k]; let t = TR.places[item.place].tell(item); const p = TR.places[item.place], at = document.activeElement && root.contains(document.activeElement) ? document.activeElement.dataset.v : null;
      root.innerHTML = `<div class="full visitor-show"><div class="visitor-head"><b>${k + 1} of ${list.length}</b>${ok === null || ok === undefined ? '' : `<span class="visitor-was"><i class="${ok ? 'yes' : 'nope'}">${U.icon(ok ? 'ok' : 'no')}</i>${ok ? 'You had it' : 'Missed'}</span>`}</div><div class="visitor-stage"><div class="stage" role="group" aria-label="${esc(p.words(item, p.fill(item, item.answer)))}"></div></div><p class="visitor-why" aria-live="polite">${esc(t.say)}</p><div class="foot"><div class="visitor-nav"><button class="btn" data-v="all">All ${list.length === 8 ? 'eight' : list.length}</button><button class="btn" data-v="again">Again</button><button class="btn go" data-v="next">${k === last ? 'Done' : 'Next'}</button></div></div></div>`;
      const room = U.$('.visitor-stage', root); U.$('.stage', root).innerHTML = p.plate(item, t.work || p.fill(item, item.answer), { w: Math.min(room.clientWidth - 24, U.view().large ? 760 : 560), h: room.clientHeight - (U.view().wide ? 16 : 4) });      // the room that the sentence and the buttons leave
      t = p.tell(item);      // some places draw the solution in the size of the last plate, so it is told anew once this one lies there
      const stage = U.$('.stage', root); stage.inert = true; (U.$(`[data-v="${at || 'next'}"]`, root) || U.$('.go', root)).focus({ preventScroll: true });
      root.onclick = e => { const b = e.target.closest('[data-v]'); if (!b || performance.now() < from) return; if (b.dataset.v === 'all') return leave(); if (b.dataset.v === 'again') return draw(true); go(k + 1); };
      const gap = U.reduced() ? 0 : 780, groups = []; for (const s of t.steps) { const g = groups[groups.length - 1]; if (g && s.t !== undefined && g[0].t === s.t) g.push(s); else groups.push([s]); }
      if (fresh && gap) await U.wait(700);
      for (let i = 0; i < groups.length; i++) {
        if (me !== turn || !stage.isConnected) return;
        for (const n of U.$$('.lit', stage)) n.classList.remove('lit');
        for (const s of groups[i]) { const n = U.$('[data-at="' + CSS.escape(s.at) + '"]', stage); if (!n) continue; if (s.show !== undefined && s.show !== null) U.swap(n, s.show, 420); n.classList.add('lit'); }
        if (gap && fresh) { TR.sound.play('step', i); await U.wait(gap); }
      }
      if (me === turn && fresh) TR.sound.play('right');
    }
    document.addEventListener('keydown', key); addEventListener('resize', size); draw(true);
  };
})();
