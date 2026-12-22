/* Between puzzles: the question about a line, "Where?", and the lesson of the first move. Every screen calls done(...) once. */
(function () {
  'use strict';
  const TR = globalThis.TR, U = TR.ui, esc = TR.esc;
  const itemOf = recipe => { const i = TR.remake(recipe); return i && !i.guide ? i : i && Object.assign(i, { guide: null }); };
  const lawOf = item => TR.lines.law(item) || { holds: [1, 1, 1, 1], breaks: {} };
  const thumb = (item, cls) => `<div class="thumb ${cls || ''}">${TR.places[item.place].thumb(item, { w: 160, h: 72 })}<span>${esc(item.setting && item.title ? item.title : TR.places[item.place].name)}</span></div>`;
  U.thumb = thumb;
  const VOICE = '<svg viewBox="0 0 56 56" width="56" height="56" aria-hidden="true"><path d="M8 26c0-12 9-19 20-19s20 7 20 19-8 20-20 20c-4 0-8-1-11-3l-9 5 3-10c-2-3-3-7-3-12z" fill="var(--ink)"/><path d="M17 22l8 3M39 22l-8 3" stroke="var(--bg)" stroke-width="2.6" stroke-linecap="round"/><path d="M19 34c5 4 13 4 18-1" stroke="var(--bg)" stroke-width="2.6" stroke-linecap="round" fill="none"/></svg>';
  U.voice = VOICE;

  /* ---------- what do the three have in common? ---------- */
  TR.lineScreen = function (root, S, law, done) {
    const l = S.lines[law], L = TR.laws[law], items = Object.values(l.found).slice(0, 3).map(f => itemOf(f.recipe)).filter(Boolean), order = TR.rng(S.player + law).shuffle([0, 1, 2, 3]).filter(k => !k || !items.every(i => lawOf(i).holds[k]))      /* a second sentence that is true in all three isn't offered */, gone = new Set(); let first = null, busy = false;
    root.innerHTML = `<div class="full"><div class="in"><h1>One thought solved all three. Which?</h1><div class="thumbs">${items.map(i => thumb(i)).join('')}</div><div class="says">${order.map(k => `<button data-k2="${k}">${esc(L.say[k])}</button>`).join('')}</div></div><div class="foot"><p class="mute sm" aria-live="polite" id="hint">Tap a sentence. The three puzzles show whether it is true for all of them.</p></div></div>`;
    const T = U.$$('.thumb', root), hint = U.$('#hint', root);
    root.onclick = async e => {
      const b = e.target.closest('[data-k2]'); if (!b || busy || gone.has(+b.dataset.k2)) return; const k = +b.dataset.k2; if (first === null) first = k; busy = true; TR.sound.play('set');
      for (const t of T) { t.classList.remove('yes', 'nope'); const s = U.$('small', t); if (s) s.remove(); }
      let ok = true;
      for (let i = 0; i < items.length && ok; i++) {
        await U.wait(U.reduced() ? 60 : 420); const W = lawOf(items[i]); ok = !!W.holds[k]; T[i].classList.add(ok ? 'yes' : 'nope'); TR.sound.play(ok ? 'step' : 'broke', i);
        if (!ok) { T[i].insertAdjacentHTML('beforeend', `<small>${esc((W.breaks && W.breaks[k]) || 'Not here.')}</small>`); hint.textContent = 'It breaks at ' + TR.places[items[i].place].name + '. Try another one.'; }
      }
      busy = false; if (!ok) { gone.add(k); b.classList.add('gone'); return; }
      b.classList.add('hit'); TR.sound.play('line'); await U.wait(U.reduced() ? 100 : 650); naming();
    };
    function naming() {
      root.onclick = null;
      root.innerHTML = `<div class="full"><div class="in"><h1>Give this line a name</h1><p><b>${esc(L.say[0])}</b></p><div class="thumbs">${items.map(i => thumb(i, 'yes')).join('')}</div><div class="says">${L.names.map(n => `<button data-name="${esc(n)}">${esc(n)}</button>`).join('')}</div><label class="sm" for="own">Or your own words, in any language</label><input id="own" type="text" maxlength="40" autocomplete="off" enterkeyhint="done"></div><div class="foot"><button class="btn go" data-ok disabled>That’s its name</button></div></div>`;
      const own = U.$('#own', root), go = U.$('[data-ok]', root); let name = '';
      const pick = (n, b) => { name = n.trim(); go.disabled = !name; for (const x of U.$$('[data-name]', root)) x.classList.toggle('hit', x === b); };
      own.oninput = () => pick(own.value, null); own.onkeydown = e => { if (e.key === 'Enter' && name) go.click(); };
      root.onclick = e => { const b = e.target.closest('[data-name]'); if (b) { own.value = ''; return pick(b.dataset.name, b); } if (e.target.closest('[data-ok]') && name) { root.onclick = null; TR.sound.play('place'); done({ name, first }); } };
    }
  };

  /* ---------- a line, looked at again ---------- */
  TR.shareLine = (S, law) => { const l = S.lines[law]; return `“${l.named.name}”: a thought that runs through ${Object.values(l.found).slice(0, 3).map(f => TR.places[f.recipe.split('~')[0].split('.')[0]].name).join(', ')} in ${TR.brand.name}.\n${TR.brand.chimera}`; };
  TR.lineSheet = function (S, law) {
    const l = S.lines[law], items = Object.values(l.found).slice(0, 3).map(f => itemOf(f.recipe)).filter(Boolean), stops = Object.keys(l.stops).length;
    U.sheet(l.named ? `<h2 style="color:var(--mark)">${esc(l.named.name)}</h2><p><b>${esc(TR.laws[law].say[0])}</b></p><div class="thumbs">${items.map(i => thumb(i)).join('')}</div><p class="sm mute">${stops ? `You found it again in ${stops === 1 ? 'one more place' : stops + ' more places'}.` : 'It may run through other places. When it did, you are asked where.'}</p><div class="row"><button class="btn" data-act="tell">Copy it to share</button><button class="btn go" data-act="close" data-first>Close</button></div>`
      : `<h2>Something links these two</h2><div class="thumbs">${items.map(i => thumb(i)).join('')}</div><p class="sm mute">A third place will turn up in one of the next rounds. Then you say what they have in common.</p><button class="btn go" data-act="close" data-first>Close</button>`,
      { label: 'Your line', on: a => { if (a === 'tell') U.give(TR.shareLine(S, law), 'Copied. Paste it anywhere.'); } });
  };

  /* ---------- one of your lines ran through this round. Where? ---------- */
  TR.whereScreen = function (root, S, plan, w, done) {
    const l = S.lines[w.law], items = plan.items.filter(i => !i.skipped).map(i => ({ i, item: itemOf(i.recipe) })).filter(x => x.item);
    root.innerHTML = `<div class="full"><div class="in"><div><p class="mute" style="margin:0 0 4px">Your line <b style="color:var(--mark)">${esc(l.named.name)}</b></p><p style="margin:0">${esc(TR.laws[w.law].say[0])}</p></div><h1>Which of these needed that thought?</h1><div class="thumbs">${items.map((x, k) => `<button class="thumb" data-n="${k}">${thumb(x.item).replace(/^<div class="thumb ">|<\/div>$/g, '')}</button>`).join('')}</div><button class="btn" data-n="none">None of them</button></div><div class="foot"><p class="mute sm">Tap the puzzle that hangs on the same thought.</p></div></div>`;
    root.onclick = e => {
      const b = e.target.closest('[data-n]'); if (!b) return; const n = b.dataset.n, tapped = n === 'none' ? null : items[+n].i.recipe, right = tapped === w.recipe; TR.sound.play(right ? 'line' : 'broke');
      const here = w.recipe ? itemOf(w.recipe) : null, before = itemOf(Object.values(l.found)[0].recipe);
      const says = w.recipe ? (right ? 'Yes. A new stop on your line.' : 'It ran through here:') : (right ? 'Right. This time it ran nowhere.' : 'This time it ran nowhere.');
      root.innerHTML = `<div class="full"><div class="in"><h1>${says}</h1>${here ? `<div class="thumbs" style="grid-template-columns:1fr 1fr">${thumb(before)}${thumb(here, right ? 'pick' : 'yes')}</div><p style="text-align:center;font-weight:750;font-size:calc(19px*var(--fs));color:var(--mark)">${esc(l.named.name)}</p><p>${esc(TR.places[here.place].why(here))}</p>` : ''}</div><div class="foot"><button class="btn go" data-ok>Next</button></div></div>`;
      root.onclick = q => { if (q.target.closest('[data-ok]')) { root.onclick = null; done({ right, tapped, shown: items.length }); } };
    };
  };

  /* ---------- the first move: does it fit everything? ---------- */
  const trapItem = (S, type, k) => {
    const p = TR.places[type.split('.')[0]], r = TR.rng(S.player + 'lesson' + k + type), pool = r.shuffle(p.ideas.filter(i => i.lv[0] <= 5 && i.lv[1] >= 3));
    for (const i of pool) for (let s = 0; s < 6; s++) { const it = TR.make(type, i.id, TR.clamp(4, i.lv[0], i.lv[1]), r.int(2 ** 31)); if (it && it.trap && it.trap.move === 'fits' && !it.law && p.refuted(it, it.trap.answer)) return it; }
    return null;
  };
  /** play(item, o) shows a puzzle and resolves with its result. done(alreadyKnown). */
  TR.lessonScreen = async function (root, S, play, done) {
    const types = ['missing.figures', 'order.grids'], own = types.map((t, k) => trapItem(S, t, k)).filter(Boolean); let clean = true;
    for (const it of own) { const r = await play(it); if (!r) return; if (r.skipped || r.first !== true) { clean = false; break; } }
    if (own.length === 2 && clean) return full(root, `<h1>You already do this.</h1><p>Both puzzles had a first example that points the wrong way. You didn’t fall for it.</p><p>The question behind it is <b>Does it fit everything?</b> You will meet it again.</p>`, 'Next', () => done(true));
    const it = trapItem(S, 'missing.figures', 7) || own[0]; if (!it) return done(false);
    const p = TR.places[it.place], bad = it.trap.answer, w = p.fill(it, bad), at = p.refuted(it, bad).at;
    const v = U.view(), box = { w: Math.min(v.w - 32, 440), h: Math.max(150, Math.min(v.h - 330, 380)) }; let tries = 0;
    root.innerHTML = `<div class="full"><div class="in"><div class="voice"><span class="vo">${TR.cases && TR.cases.voice ? TR.cases.voice('sure') : VOICE}</span><p aria-live="polite">Easy. I looked at the first line and it’s this one. I’m sure.</p></div><div class="stage guided-look" style="pointer-events:auto">${p.plate(it, w, box)}</div><h2 id="q">This answer is wrong. Tap the line that shows it.</h2></div><div class="foot"><button class="btn go" data-ok hidden>Next</button></div></div>`;
    const stage = U.$('.stage', root), q = U.$('#q', root), say = U.$('.voice p', root), ok = U.$('[data-ok]', root); let running = false;
    root.onclick = async e => {
      if (e.target.closest('[data-ok]')) return rule();
      const n = e.target.closest('[data-at]'); if (!n || !stage.contains(n) || !ok.hidden || running) return;
      const goal = U.$('[data-at="' + CSS.escape(at) + '"]', stage), hit = n === goal || (goal && (goal.contains(n) || n.contains(goal))); tries++;
      if (!hit && tries < 3) { TR.sound.play('step'); q.textContent = 'That one agrees. Look at another.'; return; }
      running = true; const r = p.run(it, bad, w); for (const s of r.steps) { const m = U.$('[data-at="' + CSS.escape(s.at) + '"]', stage); if (m) { if (s.show) U.swap(m, s.show); m.classList.add('lit'); if (!s.ok) m.classList.add('bad'); } TR.sound.play(s.ok ? 'step' : 'broke'); await U.wait(U.reduced() ? 60 : 300); }
      if (!ok.isConnected) return;
      say.textContent = 'Oh. ' + r.say; if (TR.cases && TR.cases.voice) U.$('.vo', root).innerHTML = TR.cases.voice('sunk'); q.textContent = hit ? 'Yes, that’s where it breaks.' : 'Here is where it breaks.'; ok.hidden = false; ok.focus({ preventScroll: true });
    };
    function rule() { full(root, `<h1>Does it fit everything?</h1><p>The first example often suggests an answer. Hold it against every other thing on the screen before you tap Check.</p><p class="mute">For the next few puzzles the question stands there as a reminder. After that it’s yours.</p>`, 'Try it', () => done(false)); }
  };
  function full(root, html, label, then) { root.innerHTML = `<div class="full"><div class="in">${html}</div><div class="foot"><button class="btn go" data-ok>${label}</button></div></div>`; const b = U.$('[data-ok]', root); b.focus({ preventScroll: true }); root.onclick = e => { if (e.target.closest('[data-ok]')) { root.onclick = null; then(); } }; }
  U.full = full;
})();
