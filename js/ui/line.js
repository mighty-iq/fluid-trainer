/* Between puzzles: the question about a line, "Where?", the page before the first sealed pair, a finished set, the late kinds. Every screen calls done(...) once. */
(function () {
  'use strict';
  const TR = globalThis.TR, U = TR.ui, esc = TR.esc;
  const itemOf = recipe => { const i = TR.remake(recipe); return i && !i.guide ? i : i && Object.assign(i, { guide: null }); };
  const lawOf = item => TR.lines.law(item) || { holds: [1, 1, 1, 1], breaks: {} };
  const thumb = (item, cls) => `<div class="thumb ${cls || ''}">${TR.places[item.place].thumb(item, { w: 160, h: 72 })}<span>${esc(item.setting && item.title ? item.title : TR.places[item.place].name)}</span></div>`;
  U.thumb = thumb;
  const VOICE = '<svg viewBox="0 0 56 56" width="56" height="56" aria-hidden="true"><path d="M8 26c0-12 9-19 20-19s20 7 20 19-8 20-20 20c-4 0-8-1-11-3l-9 5 3-10c-2-3-3-7-3-12z" fill="var(--ink)"/><path d="M17 22l8 3M39 22l-8 3" stroke="var(--bg)" stroke-width="2.6" stroke-linecap="round"/><path d="M19 34c5 4 13 4 18-1" stroke="var(--bg)" stroke-width="2.6" stroke-linecap="round" fill="none"/></svg>';
  U.voice = VOICE;

  /* ---------- what do the three have in common? told(first) when the sentence is found; now: { first } if it was found before ---------- */
  TR.lineScreen = function (root, S, law, now, told, done) {
    const l = S.lines[law], L = TR.laws[law], items = Object.values(l.found).slice(0, 3).map(f => itemOf(f.recipe)).filter(Boolean), order = TR.rng(S.player + law).shuffle([0, 1, 2, 3]).filter(k => !k || !items.every(i => lawOf(i).holds[k]))      /* a second sentence that is true in all three isn't offered */, gone = new Set(); let first = null, busy = false; if (now) { first = now.first; return naming(); }
    root.innerHTML = `<div class="full"><div class="in"><h1>One thought runs through all three. Which?</h1><div class="thumbs">${items.map(i => thumb(i)).join('')}</div><div class="says">${order.map(k => `<button data-k2="${k}">${esc(L.say[k])}</button>`).join('')}</div></div><div class="foot"><p class="mute sm" aria-live="polite" id="hint">Tap a sentence. The three puzzles show whether it is true for all of them.</p></div></div>`;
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
      b.classList.add('hit'); TR.sound.play('line'); told(first); await U.wait(U.reduced() ? 100 : 650); naming();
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
  TR.shareLine = (S, law) => { const l = S.lines[law]; return `“${l.named.name}”: a thought that runs through ${Object.values(l.found).slice(0, 3).map(f => TR.placeOf(f.recipe.split('~')[0]).name).join(', ')} in ${TR.brand.name}.\n${TR.brand.address ? TR.brand.address + '\n' : ''}${TR.brand.chimera}`; };
  TR.lineSheet = function (S, law) {
    const l = S.lines[law], items = Object.values(l.found).slice(0, 3).map(f => itemOf(f.recipe)).filter(Boolean), stops = Object.keys(l.stops).length;
    U.sheet(l.named ? `<h2 style="color:var(--mark)">${esc(l.named.name)}</h2><p><b>${esc(TR.laws[law].say[0])}</b></p><div class="thumbs">${items.map(i => thumb(i)).join('')}</div><p class="sm mute">${stops ? `You found it again in ${stops === 1 ? 'one more place' : stops + ' more places'}.` : 'It may run through other places. When it does, you’ll be asked where.'}</p><div class="row"><button class="btn" data-act="tell">Copy it to share</button><button class="btn go" data-act="close" data-first>Close</button></div>`
      : `<h2>Something links these ${items.length > 2 ? 'three' : 'two'}</h2><div class="thumbs">${items.map(i => thumb(i)).join('')}</div><p class="sm mute">${items.length > 2 ? 'In one of the next rounds you say what they have in common.' : (TR.composer.hasThird(S, law) ? 'A third place will turn up in one of the next rounds.' : 'A third place is out of reach right now. It comes when you get there.') + ' Then you say what they have in common.'}</p><button class="btn go" data-act="close" data-first>Close</button>`,
      { label: 'Your line', on: a => { if (a === 'tell') U.give(TR.shareLine(S, law), 'Copied. Paste it anywhere.'); } });
  };

  /* ---------- one of your lines ran through this round. Where? told({ right, tapped, shown }) at the tap, done() when the player goes on ---------- */
  TR.whereScreen = function (root, S, plan, w, told, done) {
    const l = S.lines[w.law], items = plan.items.filter(i => !i.skipped).map(i => ({ i, item: itemOf(i.recipe) })).filter(x => x.item);
    root.innerHTML = `<div class="full"><div class="in"><div><p class="mute" style="margin:0 0 4px">Your line <b style="color:var(--mark)">${esc(l.named.name)}</b></p><p style="margin:0">${esc(TR.laws[w.law].say[0])}</p></div><h1>Which of these needed that thought?</h1><div class="thumbs">${items.map((x, k) => `<button class="thumb" data-n="${k}">${thumb(x.item).replace(/^<div class="thumb ">|<\/div>$/g, '')}</button>`).join('')}</div><button class="btn" data-n="none">None of them</button></div><div class="foot"><p class="mute sm">Tap the puzzle that hangs on the same thought.</p></div></div>`;
    root.onclick = e => {
      const b = e.target.closest('[data-n]'); if (!b) return; const n = b.dataset.n, tapped = n === 'none' ? null : items[+n].i.recipe, right = tapped === w.recipe; TR.sound.play(right ? 'line' : 'broke'); told({ right, tapped, shown: items.length });
      const here = w.recipe ? itemOf(w.recipe) : null, before = itemOf(Object.values(l.found)[0].recipe);
      const says = w.recipe ? (right ? 'Yes. A new stop on your line.' : 'It ran through here:') : (right ? 'Right. This time it ran nowhere.' : 'This time it ran nowhere.');
      root.innerHTML = `<div class="full"><div class="in"><h1>${says}</h1>${here ? `<div class="thumbs" style="grid-template-columns:1fr 1fr">${thumb(before)}${thumb(here, right ? 'pick' : 'yes')}</div><p style="text-align:center;font-weight:750;font-size:calc(19px*var(--fs));color:var(--mark)">${esc(l.named.name)}</p><p>${esc(TR.places[here.place].why(here))}</p>` : ''}</div><div class="foot"><button class="btn go" data-ok>Next</button></div></div>`;
      root.onclick = q => { if (q.target.closest('[data-ok]')) { root.onclick = null; done(); } };
    };
  };

  /* ---------- sealed puzzles ---------- */
  const SEALED = `<svg class="loop-sealed" viewBox="0 0 200 116" aria-hidden="true">${[[58, 60, -7], [138, 56, 6]].map(([x, y, a]) => `<g transform="translate(${x} ${y}) rotate(${a})"><rect x="-42" y="-46" width="84" height="92" rx="9" fill="var(--panel)" stroke="var(--ink)" stroke-width="2.4"/><path d="M-42-20 0 8 42-20" fill="none" stroke="var(--ink)" stroke-width="2.4" stroke-linejoin="round"/><circle cy="8" r="13" fill="var(--mark)"/><path d="M-5 8h10M0 3v10" stroke="var(--onmark)" stroke-width="2.6" stroke-linecap="round"/></g>`).join('')}</svg>`;
  /** Once, before the first ones. */
  TR.sealedPage = (root, n, done) => full(root, `${SEALED}<h1>${n > 1 ? 'Two puzzles' : 'A puzzle'} nobody trains.</h1><p>${n > 1 ? 'One try each. You' : 'One try. You'} hear right or wrong; the solutions open when the set is done.</p>`, 'Open', done);
  /** The twelve of a kind, when both sixes are done: small pictures with their marks, and every solution to watch. list: [{ item, ok }] */
  TR.setPage = function (root, name, list, done) {
    let seen = null;
    const page = () => {
      root.innerHTML = `<div class="full"><div class="in"><h1>${/[?]$/.test(name) ? esc(name) + " The solutions" : "The solutions of " + esc(name)}</h1><p>Nobody could train these. Now you can see how they work.</p><div class="loop-set">${list.map((x, k) => `<button class="loop-one" data-n="${k}" aria-label="Puzzle ${k + 1}, ${x.ok ? 'solved' : x.passed ? 'left open' : 'missed'}. Watch the solution.">${TR.places[x.item.place].thumb(x.item, { w: 160, h: 72 })}<span>${k + 1}<i class="${x.ok ? 'yes' : x.passed ? 'open' : 'not'}">${x.passed ? '' : U.icon(x.ok ? 'ok' : 'no')}</i></span></button>`).join('')}</div><p class="sm mute">${[[list.filter(x => x.ok).length, 'solved'], [list.filter(x => !x.ok && !x.passed).length, 'missed'], [list.filter(x => x.passed).length, 'left open']].filter(x => x[0]).map(x => x.join(' ')).join(', ')}.</p></div><div class="foot">${seen === null ? '<div class="two"><button class="btn" data-out>Not now</button><button class="btn go" data-n="0">Watch them</button></div>' : '<button class="btn go" data-out>Continue</button>'}</div></div>`;
      const f = seen === null ? U.$('.go', root) : U.$(`.loop-one[data-n="${seen}"]`, root); f.focus({ preventScroll: true });
      root.onclick = e => { if (e.target.closest('[data-out]')) { root.onclick = null; return done(); } const b = e.target.closest('[data-n]'); if (!b) return; root.onclick = null; TR.solutions(root, list, { at: +b.dataset.n }, k => { seen = k === undefined ? +b.dataset.n : k; page(); }); };
    };
    page();
  };
  /** The first kinds that were kept back: a moment of their own. */
  TR.latePage = function (root, S, kinds, done) {
    const types = kinds.map(k => TR.type(TR.measure.typeOf(k)) || TR.registry.find(t => t.kind === k && !t.case)).filter(Boolean), n = types.length, NUM = ['', 'One kind', 'Two kinds', 'Three kinds'], pic = t => { const p = TR.places[t.place], i = p.controls && TR.scripted(t.id, 'controls'); return i ? `<div class="thumb">${p.thumb(i, { w: 160, h: 72 })}<span>${esc(p.name)}</span></div>` : ''; };
    TR.sound.play('place'); full(root, `<h1 class="come">New ground.</h1><p class="come" style="animation-delay:.15s">${NUM[n] || n + ' kinds'} ${n > 1 ? 'were' : 'was'} kept back for you, drawn by lot. From now on ${n > 1 ? 'they come' : 'it comes'} up in your rounds.</p><div class="thumbs come" style="animation-delay:.3s;grid-template-columns:repeat(${Math.max(2, n)},minmax(0,1fr))">${types.map(pic).join('')}</div>`, 'Go on', done);
  };
  function full(root, html, label, then) { root.innerHTML = `<div class="full"><div class="in">${html}</div><div class="foot"><button class="btn go" data-ok>${label}</button></div></div>`; const b = U.$('[data-ok]', root); b.focus({ preventScroll: true }); root.onclick = e => { if (e.target.closest('[data-ok]')) { root.onclick = null; then(); } }; }
  U.full = full;
})();
