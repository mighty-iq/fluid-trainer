/* Hide a machine, the screens (docs/dev/CONTRACTS-M4.md §1). The maker lays step cards into a box, sees five runs at once, gives it a name and sends it. js/engine/hide.js decides what works and writes every sentence about the box.
     TR.hide.open()   where the player left: the maker, the hidden machine or the shelf. Everything stands in S.made.draft and is saved after every tap; S.here is 'hide' meanwhile, so a reload comes back here.
     draft: { page: 'make' | 'done' | 'shelf', steps, slot: the open one, pick: null | 'kinds' | the kind that waits for its number, xs: the five numbers, cur: which run the box shows, shown: the run the friend sees first, name, look, guide: step of the guided first go or null, code, out: what was hidden, back: where the shelf was opened }
     TR.hide.resume()                 the maker again after a reload, if it was closed there a moment ago; else false
     TR.hide.wait(code, then)         the closed box while a phone works out its first machine · peek(code, w, h) that box as a picture (the end of this file) */
(function () {
  'use strict';
  const TR = globalThis.TR, U = TR.ui, F = TR.flow, H = TR.hide, W = TR.worlds.machines, esc = TR.esc, P = () => TR.params.hide, S = () => TR.app.state, save = () => TR.app.save();
  /** What lies in the box when a new one begins. Each works as it is (tests/e2e/hide_test.py) and most mislead at first. */
  const STARTS = [[['+', 2], ['*', 3]], [['*', 2], ['cap', 12]], [['least', 4], ['*', 2]], [['*', 3], ['-', 5]], [['left', 5], ['*', 2]], [['/', 2], ['+', 4]], [['only', 4], ['+', 1]], [['*', 2], ['left', 7]]];
  H.starts = STARTS;
  const GUIDE = [{ at: 'k0', say: 'The box is empty. Tap “adds” to lay a card into it.' }, { at: 'n3', say: 'Now tap 3.' }, { at: 'main', say: 'Look: 5 goes in, 8 comes out. Now tap Hide it.' }];
  const PAD = Array.from({ length: 13 }, (_, i) => i), TRICKY = ['Easy', 'Fair', 'A bit tricky', 'Tricky', 'Very tricky'], FEW = { left: 'left after packs', only: 'only full packs', to: 'what is missing' };      // the short names in the tray; the whole ones stand in the line
  const ICON = {
    back: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>', eye: '<svg viewBox="0 0 24 24" class="hm-eye" aria-hidden="true"><path d="M2.500 12C5 7.500 8.300 5.500 12 5.500S19 7.500 21.500 12C19 16.500 15.700 18.500 12 18.500S5 16.500 2.500 12Z"/><circle cx="12" cy="12" r="3"/></svg>',
    play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.500v13l10-6.500Z"/></svg>', more: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 8a8 8 0 1 0 1 6M20 4v5h-5"/></svg>', shelf: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 20.500h20M4 20v-9h7v9M14 20V6h6v14M6 11V8h3v3"/></svg>'
  };
  let d = null, root = null, E = null, runs = [], ans = null, note = '', undo = [], stop = null, wait = false, show = 0, gone = null, timer = 0;
  const kinds = () => H.tray(), kind = op => kinds().find(k => k.op === op), card = s => kind(s[0]).cards.find(c => c.k === s[1]), box = o => W.draw(Object.assign({ look: d.look, kind: 'num', y: null }, o)), at = () => d.guide === null ? null : GUIDE[d.guide];
  const good = s => Array.isArray(s) && s.length <= P().cards_most && s.every(c => Array.isArray(c) && kind(c[0]) && card(c)), plain = () => TR.plainName(d.name, P().name_most);
  function fresh(guide) {
    const m = S().made, n = m.starts = (m.starts || 0) + (guide ? 0 : 1), i = Math.max(0, n - 1);
    return { page: 'make', steps: guide ? [] : TR.clone(STARTS[i % STARTS.length]), slot: 0, pick: null, xs: null, cur: 2, shown: null, name: '', look: [i % W.bodies, (i * 3 + 1) % W.faces, i % 4, (i + 1) % W.roofs], guide: guide ? 0 : null, code: null, out: null };
  }

  /* ---------- in and out ---------- */
  H.open = function () {
    if (F.screen && F.screen.destroy) F.screen.destroy(); F.screen = null; F.touch(); U.closeSheet(); const s = S(), m = s.made; d = m.draft; root = document.getElementById('app');
    if (!d || !good(d.steps) || !Array.isArray(d.look)) d = m.draft = fresh(!s.seen.hide); undo = []; note = ''; gone = null; s.here = 'hide'; save(); H.warm(); page();
  };
  const leave = () => { halt(); if (stop) stop(); stop = null; H.warm(); root.onclick = root.onkeydown = root.oninput = root.onchange = null; document.body.dataset.at = ''; TR.app.go('play'); };
  /** Closed in the middle of making one: the same screen again. */
  H.resume = () => S().here === 'hide' && !!S().made.draft && Date.now() - S().visit.at < TR.params.round.visit_ends_after_minutes * 6e4 && (H.open(), true);
  function page(to) {
    if (to) { d.page = to; save(); } halt(); document.body.dataset.at = 'hide'; root.onclick = click; root.onkeydown = key; root.oninput = type; root.onchange = named;
    if (d.page === 'done' && d.out) done(); else if (d.page === 'shelf') shelf(); else { d.page = 'make'; make(); }
  }
  const head = (mid, icon) => `<header class="hm-head"><button class="icon" data-do="back" aria-label="Back">${ICON.back}</button>${mid}${icon || '<span></span>'}</header>`;
  const field = () => `<input type="text" class="hm-name" data-name maxlength="${P().name_most}" placeholder="Name your machine" aria-label="Name of the machine" autocomplete="off" autocapitalize="sentences" spellcheck="false" enterkeyhint="done" value="${esc(d.name)}">`;

  /* ---------- the maker ---------- */
  function make() {
    root.innerHTML = `<div class="hm"><h1 class="vh">Hide a machine</h1>${head(d.guide === null ? field() : '<b>Hide a machine</b>', '<button class="icon" data-do="help" aria-label="How this works">?</button>')}
      <main class="hm-plate"><div class="hm-top"><div class="mx-m hm-box" data-do="box"></div><button class="key hm-run" data-do="box" aria-label="Let it run">${ICON.play}</button></div><div class="hm-slots" role="group" aria-label="Cards in the box"></div><div class="hm-cap"></div><div class="hm-tape" role="group" aria-label="What goes in and what comes out"></div></main>
      <section class="hm-line"><div class="hm-say"></div><div class="hm-meter" role="img" hidden></div></section><div class="hm-tray" role="group"></div>
      <footer class="bar hm-bar"></footer><div class="vh" aria-live="polite" data-live></div></div>`;
    const q = c => U.$(c, root); E = { hm: q('.hm'), box: q('.hm-box'), slots: q('.hm-slots'), cap: q('.hm-cap'), tape: q('.hm-tape'), line: q('.hm-line'), say: q('.hm-say'), meter: q('.hm-meter'), tray: q('.hm-tray'), bar: q('.hm-bar'), live: q('[data-live]') };
    E.hm.classList.toggle('left', !!S().settings.left); look(); draw(false);
  }
  /** The runs at once, the sentence when the engine has it. */
  function look(keep) {
    runs = H.runs(d.steps, d.xs || undefined); if (d.xs && runs.some(r => r.y === null)) runs = H.runs(d.steps); d.xs = runs.map(r => r.x); d.cur = TR.clamp(d.cur, 0, runs.length - 1);
    if (d.shown !== null && !(H.runs(d.steps, [d.shown])[0] || {}).looks) d.shown = null; if (ans && TR.same(ans.of, d.steps)) for (const r of runs) { const o = ans.runs.find(q => q.x === r.x); if (o) r.show = o.show; } if (!keep) note = ''; const of = TR.clone(d.steps); ans = null; E.hm.classList.add('asks'); if (stop) stop();
    stop = H.later(d.steps, d.shown, d.xs, a => { stop = null; if (!E || !E.hm.isConnected) return; if (a.what === 'run') { note = a.why; d.shown = null; save(); draw(false); return look(true); } ans = Object.assign(a, { of }); E.hm.classList.remove('asks'); runs = a.runs; tape(); cap(); line(); bar(); if (wait) { wait = false; hide(); } });
  }
  const run = (r, move) => box(d.steps.length && r.y !== null ? { feed: [r.x], out: r.y, move } : { feed: r.y === null ? null : [r.x], out: null });
  function draw(move) {
    const r = runs[d.cur], empty = !d.steps.length; U.swap(E.box, run(r, move), 0); E.box.classList.toggle('big', r.y > 99);
    const list = d.steps.map((s, i) => slot(i, card(s).sign, card(s).words)); if (d.steps.length < P().cards_most && (d.guide === null || empty)) list.push(slot(d.steps.length, 'empty', 'Empty. Lay a card into the box', true));
    U.swap(E.slots, `<span class="hm-end" aria-hidden="true">in</span>${list.join('<i class="hm-to" aria-hidden="true"></i>')}<span class="hm-end" aria-hidden="true">out</span>`, 0);
    tape(); cap(); tray(); line(); bar();
  }
  /** The five runs. The eyes come with the answer: only a run with a fair question behind it can be shown. */
  function tape() {
    const w = E.tape.clientWidth || 340, empty = !d.steps.length; U.swap(E.tape, `<div class="mx-tape" style="--cw:${Math.floor(Math.min(76, (w - 47) / runs.length))}px"><div class="mx-row"><button class="hm-lab" data-do="more" aria-label="Other numbers"${d.guide === null && !empty ? '' : ' disabled'}><i>in</i><i>out</i><i>${ICON.more}</i></button>${runs.map(col).join('')}</div></div>`, 0);
  }
  function slot(i, sign, words, empty) {
    const open = i === d.slot, half = open && d.pick && d.pick !== 'kinds'; return `<button class="hm-slot${empty && !half ? ' none' : ''}${open ? ' on' : ''}" data-do="s${i}" aria-pressed="${open}" aria-label="${half ? kind(d.pick).words + ', choose a number' : `${empty ? '' : `Card ${i + 1}: `}${esc(words)}`}">${half ? `${kind(d.pick).sign} <u>?</u>` : sign}</button>`;
  }
  function col(r, i) {
    const on = d.shown === r.x, empty = !d.steps.length, out = empty ? '·' : r.y === null ? '–' : r.y;
    return `<button class="mx-col hm-col${on ? ' first' : ''}${i === d.cur && !empty ? ' lit' : ''}${r.y > 99 ? ' big' : ''}" data-do="r${i}" aria-pressed="${on}" aria-label="${empty ? r.x : r.y === null ? `${r.x} can’t go in` : `${r.x} gives ${r.y}${r.show ? `. Looks like ${r.looks}. Show it to your friend` : ''}`}"${empty ? ' disabled' : ''}><b class="in">${r.x}</b><b class="out">${out}</b><i class="ys">${!empty && r.show ? ICON.eye : ''}</i></button>`;
  }
  function cap() {
    const s = d.shown === null ? null : H.runs(d.steps, [d.shown])[0]; E.cap.innerHTML = d.guide !== null || !d.steps.length ? '' : s ? `<span class="on">${ICON.eye}<b>Your friend sees ${s.x} → ${s.y} first.</b></span>` : runs.some(r => r.show) ? `<span>${ICON.eye}Tap a run to show it to your friend.</span>` : ans ? '<span>What goes in and what comes out.</span>' : '';
  }
  function tray() {
    const c = d.steps[d.slot], op = d.pick === 'kinds' || !d.pick && !c ? null : d.pick || c[0], keys = kinds(); let html;
    if (!op) html = `<div class="hm-kinds">${keys.map((k, i) => `<button class="key hm-kind${c && c[0] === k.op ? ' on' : ''}" data-do="k${i}" aria-label="${k.words}"${c && c[0] === k.op ? ' aria-pressed="true"' : ''}><b>${k.sign}</b><span>${FEW[k.op] || k.words}</span></button>`).join('')}</div>`;
    else { const k = kind(op), n = k.cards.length + 1; html = `<div class="hm-nums" style="--n:${n < 7 ? n : 7}"><button class="key hm-kinds-key" data-do="kinds" aria-label="Another kind of card"${d.guide === null ? '' : ' disabled'}>${ICON.back}<b>${k.sign}</b></button>${k.cards.map(q => `<button class="key num${c && !d.pick && c[1] === q.k ? ' on' : ''}" data-do="n${q.k}" aria-label="${esc(q.words)}"${c && !d.pick && c[1] === q.k ? ' aria-pressed="true"' : ''}>${q.k}</button>`).join('')}</div>`; }
    U.swap(E.tray, html, 0); E.tray.setAttribute('aria-label', op ? 'Number: ' + kind(op).words : 'Kinds of cards');
  }
  /** What most runs look like at first: said if several agree and the box is not an easy one, else one of the five. */
  function first() {
    const l = H.runs(d.steps, PAD).filter(r => r.looks), n = {}; for (const r of l) n[r.looks] = (n[r.looks] || 0) + 1; const top = Object.keys(n).sort((a, b) => n[b] - n[a])[0]; if (n[top] > 2 && ans.tricky >= 0.2) return `At first it looks like “${top}”.`;
    const good = runs.filter(r => r.show), one = good.find(r => /^(doubles|triples|halves)$/.test(r.looks)) || good[0]; return one ? `${one.x} → ${one.y} looks like “${one.looks}”.` : 'No single run misleads here.';
  }
  const FIX = { nothing: 'Change a card.', always: 'Change a card.', big: 'Take smaller numbers.', easy: 'Change a card.', thin: 'Change a card.', unfair: 'Change a card.' };
  function says() {
    const g = at(); if (g) return { text: g.say }; if (d.pick && d.pick !== 'kinds') return { text: `${d.pick === '/' ? 'One for every' : kind(d.pick).words[0].toUpperCase() + kind(d.pick).words.slice(1)} … which number?` }; if (!d.steps.length) return { text: 'Lay a card into the box first.' };
    if (note) return { text: note, kind: 'eq' }; if (!ans) return null; if (!ans.ok) return { text: ans.why + (FIX[ans.what] ? ' ' + FIX[ans.what] : ''), kind: 'eq', take: ans.take };
    return { text: ans.from || ans.looks || first(), tricky: Math.min(4, Math.floor(ans.tricky * 5)) };
  }
  function line() {
    const s = says(); E.line.classList.toggle('wait', !s); for (const n of U.$$('.want', E.slots)) n.classList.remove('want'); if (!s) return;
    const take = s.take !== undefined && s.take !== null && d.steps[s.take]; if (take) { const n = U.$(`[data-do=s${s.take}]`, E.slots); if (n) n.classList.add('want'); }
    E.say.innerHTML = `${s.kind ? `<i class="sign">${U.icon('eq')}</i>` : ''}<span>${esc(s.text)}</span>`; const m = s.tricky; E.meter.hidden = m === undefined && !take; E.meter.innerHTML = m !== undefined ? `<span class="hm-bars">${TRICKY.map((_, i) => `<i class="${i <= m ? 'on' : ''}"></i>`).join('')}</span><small>${TRICKY[m]}</small>` : take ? `<button class="key" data-do="take">Take out ${card(take).sign}</button>` : '';
    if (m !== undefined) { E.meter.setAttribute('role', 'img'); E.meter.setAttribute('aria-label', `${TRICKY[m]}: ${m + 1} of 5`); } else { E.meter.removeAttribute('role'); E.meter.removeAttribute('aria-label'); }
    E.say.style.fontSize = ''; for (let k = 0.95; k > 0.7 && E.say.scrollHeight > E.line.clientHeight; k -= 0.05) E.say.style.fontSize = k.toFixed(2) + 'em';
    const r = d.steps.length ? runs.filter(q => q.y !== null).map(q => `${q.x} gives ${q.y}`).join(', ') + '. ' : '', t = r + s.text + (m === undefined ? '' : ` ${TRICKY[m]}.`); if (E.live.textContent !== t) E.live.textContent = t;
  }
  function bar() {
    const ok = d.guide !== null ? d.guide === 2 : d.steps.length && !d.pick && ans && ans.ok, n = H.kept(S()).length, full = d.slot < d.steps.length;
    E.bar.innerHTML = `<button class="icon" data-do="undo" aria-label="Undo"${undo.length && d.guide === null ? '' : ' disabled'}>${U.icon('undo')}</button>${d.guide !== null ? '<button class="quiet" data-do="skip">Skip</button>' : `<button class="quiet" data-do="out"${full ? '' : ' disabled'}>Take out</button>${n ? `<button class="icon" data-do="shelf" aria-label="Your machines, ${n}">${ICON.shelf}</button>` : ''}`}<span class="sp"></span><button class="go" data-do="main" aria-disabled="${!ok}">Hide it</button>`;
    for (const x of U.$$('.point', root)) x.classList.remove('point'); const g = at(), t = g && U.$(`[data-do="${g.at}"]`, root); E.hm.classList.toggle('guided', !!g); if (t) t.classList.add('point');
  }

  /* ---------- the box runs ---------- */
  /** Its own tune: the more comes out, the higher the note. */
  const tone = r => { const top = Math.max(1, ...runs.map(q => q.y || 0)); return Math.round(7 * (r.y || 0) / top); };
  const halt = () => { show++; clearTimeout(timer); }, sing = r => { clearTimeout(timer); timer = setTimeout(() => TR.sound.play('step', tone(r)), U.reduced() ? 0 : 460); };
  const lit = i => U.$$('.hm-col', E.tape).forEach((n, j) => n.classList.toggle('lit', i === j));
  async function all() {
    if (!d.steps.length) return; halt(); const me = show, el = E.box; for (let i = 0; i < runs.length; i++) { if (runs[i].y === null) continue; d.cur = i; U.swap(el, run(runs[i], true), 0); el.classList.toggle('big', runs[i].y > 99); lit(i); sing(runs[i]); await U.wait(U.reduced() ? 420 : 760); if (me !== show || !el.isConnected) return; } save();
  }

  /* ---------- taps ---------- */
  function click(e) {
    const b = e.target.closest('[data-do]'); if (!b || b.disabled) return; const id = b.dataset.do, tab = e.detail === 0 && E && E.tray && E.tray.contains(b); if (d.page !== 'make') return other(id, b); act(id);
    if (tab && document.activeElement === document.body) { const n = U.$('.key.on,.key.point', E.tray) || U.$('.key:not([disabled]):not(.hm-kinds-key)', E.tray); if (n) n.focus({ preventScroll: true }); }
  }
  const nudge = n => { if (!n) return; n.classList.remove('nudge'); void n.offsetWidth; n.classList.add('nudge'); };
  function act(id) {
    const g = at(); if (id === 'back') return leave(); if (id === 'help') return help(); if (id === 'skip') return begin(); if (id === 'box') return all();
    if (g && g.at !== id) return nudge(U.$('.point', root)); if (id === 'main') return ready(); halt(); wait = false;
    if (id === 'shelf') { d.back = 'make'; return page('shelf'); }
    if (id === 'undo') { const o = undo.pop(); if (!o) return; Object.assign(d, o); TR.sound.play('tap'); return change(false); }
    const n = +id.slice(1), was = TR.clone({ steps: d.steps, slot: d.slot, pick: null, xs: d.xs, cur: d.cur, shown: d.shown }), keep = () => { undo.push(was); if (undo.length > 50) undo.shift(); };
    if (/^s\d$/.test(id)) { d.pick = n === d.slot && d.steps[n] && !d.pick ? 'kinds' : null; d.slot = n; TR.sound.play('tap'); draw(false); return save(); }
    if (id === 'kinds') { d.pick = 'kinds'; TR.sound.play('tap'); draw(false); return save(); }
    if (/^k\d$/.test(id)) { const op = kinds()[n].op, c = d.steps[d.slot]; d.pick = c && c[0] === op ? null : op; if (g) d.guide++; TR.sound.play('tap'); draw(false); return save(); }
    if (/^n\d+$/.test(id)) {
      const c = d.steps[d.slot], op = d.pick && d.pick !== 'kinds' ? d.pick : c[0]; if (c && c[0] === op && c[1] === n) { d.pick = null; draw(true); sing(runs[d.cur]); return save(); }
      keep(); d.steps = d.steps.slice(); d.steps[Math.min(d.slot, d.steps.length)] = [op, n]; d.pick = null; if (g) d.guide++; TR.sound.play('set'); return change(true);
    }
    if (id === 'out' || id === 'take') { const i = id === 'take' ? ans && ans.take : d.slot; if (i === null || !d.steps[i]) return; keep(); d.steps = d.steps.filter((_, j) => j !== i); d.slot = TR.clamp(d.slot, 0, Math.max(0, d.steps.length - 1)); d.pick = null; TR.sound.play('set'); return change(d.steps.length > 0); }
    if (id === 'more') { keep(); more(); TR.sound.play('tap'); return change(false); }
    if (/^r\d$/.test(id)) { const r = runs[n]; if (!r || r.y === null) return; keep(); d.cur = n; d.shown = d.shown === r.x ? null : r.x; note = ''; if (d.shown !== null && (!r.looks || ans && !r.show)) { const x = d.shown; d.shown = null; TR.sound.play('tap'); change(true); return why(x); } TR.sound.play('tap'); change(true); }
  }
  /** After every change: the numbers are there with the tap, the box shows one of them, the sentence follows. */
  function change(move) { look(); draw(move); if (move && d.steps.length) sing(runs[d.cur]); save(); }
  /** A run nobody would be misled by was tapped: it runs, and the line says why it stays hidden. */
  function why(x) { if (stop) stop(); stop = H.later(d.steps, x, d.xs, a => { stop = null; if (a.what === 'run') note = a.why; look(true); draw(false); if (note) line(); }); }
  /** Five other numbers, so that every one from 0 to 12 can be seen. */
  function more() {
    const all = H.runs(d.steps, PAD).filter(r => r.y !== null).map(r => r.x), own = H.runs(d.steps).map(r => r.x), rest = all.filter(x => !own.includes(x)), sets = [own];
    for (let i = 0; i < rest.length; i += 5) { const a = Math.max(0, Math.min(i, rest.length - 5)); sets.push(rest.slice(a, a + 5)); }
    d.xs = sets[(sets.findIndex(l => TR.same(l, d.xs)) + 1) % sets.length]; d.cur = 0;
  }
  function ready() {
    if (d.guide !== null) return hide(); if (d.pick && d.pick !== 'kinds' || !d.steps.length) return nudge(E.line); if (!ans) { wait = true; return; } if (ans.ok) return hide(); TR.sound.play('shake'); nudge(E.line);
  }
  const help = () => U.sheet(`<h2>Hide a machine</h2><ol class="help-steps"><li><b>Lay cards into the box</b>One to three. The first card works first. The tape shows what comes out.</li><li><b>Mislead your friend, if you like</b>Tap a run with an eye. Your friend sees it before anything else.</li><li><b>Hide it and send it</b>Your friend feeds the closed box and has to say what it does.</li></ol><button class="btn go" data-act="close" data-first>Got it</button>`, { label: 'How this works' });
  function begin() { S().seen.hide = 1; const name = d.name; d = S().made.draft = fresh(false); d.name = name; undo = []; E = null; page('make'); }

  /* ---------- the name ---------- */
  function type(e) { if (!e.target.matches('[data-name]')) return; d.name = e.target.value; clearTimeout(type.t); type.t = setTimeout(save, 300); if (d.page === 'done') rename(); }
  function named(e) { if (!e.target.matches('[data-name]')) return; const raw = e.target.value.trim(), n = plain(); d.name = e.target.value = n; if (raw && !n) U.toast('This name doesn’t work. Try another one.'); if (d.page === 'done') rename(); save(); }
  function key(e) { if (e.key === 'Enter' && e.target.matches('[data-name]')) { e.preventDefault(); e.target.blur(); } else if (e.key === 'Escape' && !U.sheetOpen()) { if (e.target.matches('[data-name]')) e.target.blur(); else act2('back'); } else if ((e.key === 'Backspace' || e.key === 'Delete') && d.page === 'make' && !e.target.matches('input')) act('out'); else if (e.key === 'z' && (e.ctrlKey || e.metaKey) && d.page === 'make' && !e.target.matches('input')) { e.preventDefault(); act('undo'); } }
  const act2 = id => d.page === 'make' ? act(id) : other(id);

  /* ---------- hidden ---------- */
  function hide() {
    const a = ans || H.check(d.steps, d.shown, d.xs); if (!a.ok) return; const name = d.name = plain(), was = d.steps, sees = a.shown === null ? null : { x: a.shown, y: H.runs(was, [a.shown])[0].y };
    d.out = { asked: a.asked, answer: a.part.answer[0], sees, look: a.part.data.look, first: d.guide !== null, signs: was.map(s => card(s).sign) }; d.code = H.code(was, a.asked, a.shown, name); if (d.guide === null) H.keep(S(), { code: d.code, name }); TR.sound.play('place'); page('done');
  }
  /** The name changed after it was hidden: the same machine, its code with the new name. */
  function rename() { const q = H.read(d.code), c = H.code(q.steps, q.asked, q.shown, plain()); if (c === d.code) return; const l = H.kept(S()).some(x => x.code === d.code); H.drop(S(), d.code); d.code = c; if (l) H.keep(S(), { code: c, name: plain() }); const b = U.$('.hm-bubble', root); if (b) b.innerHTML = bubble(H.share(d.code, plain())); save(); }
  const bubble = t => t.split('\n').map((l, i) => `<span${i ? ' class="sm"' : ''}>${esc(l)}</span>`).join('');
  const closed = o => `<div class="hm-pic mx-m" role="img" aria-label="The closed box">${W.draw({ look: o.look, kind: 'num', y: null, feed: [o.asked], out: '?' })}</div>`;
  function done() {
    const o = d.out; E = null;
    root.innerHTML = o.first ? `<div class="hm-page"><div class="hm-in">${head('<b>Hide a machine</b>')}${closed(o)}<div class="hm-txt"><h1 tabindex="-1">Hidden.</h1><p>Now nobody can see the card. A friend feeds the box, watches, and says what it does with ${o.asked}.</p><p>One card is easy to find. Two or three are harder, and they can look like something else at first.</p></div></div><div class="hm-foot"><button class="btn go" data-do="own">Make your own</button></div></div>`
      : `<div class="hm-page"><div class="hm-in">${head(field())}${closed(o)}<div class="hm-txt"><h1 tabindex="-1">Hidden.</h1><p>Your friend sees this box${o.sees ? `, <b class="nb">${o.sees.x} → ${o.sees.y}</b>` : ''} and the question: <b>what comes out for ${o.asked}?</b></p><p class="hm-key"><span class="mute">Only you know:</span> ${o.signs.map(s => `<i>${s}</i>`).join('')}<b class="nb">${o.asked} → ${o.answer}</b></p><p class="hm-bubble" aria-label="The message for your friend">${bubble(H.share(d.code, plain()))}</p></div></div>
        <div class="hm-foot"><button class="btn go" data-do="copy">Copy for a friend</button><div class="row"><button class="btn" data-do="try">Try it yourself</button><button class="btn" data-do="new">Hide another</button></div><div class="hm-links"><button class="link sm" data-do="edit">Change this one</button><button class="link sm" data-do="shelf">Your machines</button></div></div></div>`;
    const h = U.$('h1', root); h.focus({ preventScroll: true });
  }
  const give = (code, name) => U.give(H.share(code, name), 'Copied. Now paste it to a friend.');

  /* ---------- the shelf ---------- */
  function shelf() {
    E = null; const l = H.kept(S()), row = x => { const q = H.read(x.code); return `<li><b>${q.name ? `“${esc(q.name)}”` : 'No name'}</b><span class="hm-key">${(q.steps || []).filter(s => kind(s[0]) && card(s)).map(s => `<i>${card(s).sign}</i>`).join('')}</span><div class="row"><button class="btn" data-do="again" data-code="${esc(x.code)}">Copy again</button><button class="btn" data-do="open" data-code="${esc(x.code)}">Open</button><button class="btn" data-do="drop" data-code="${esc(x.code)}">Throw away</button></div></li>`; };
    root.innerHTML = `<div class="hm-page"><div class="hm-in">${head('<b>Your machines</b>')}<h1 class="vh" tabindex="-1">Your machines</h1>${gone ? `<p class="hm-gone" role="status">Thrown away. <button class="link" data-do="undrop">Bring it back</button></p>` : ''}${l.length ? `<ul class="hm-shelf">${l.map(row).join('')}</ul>` : '<p class="hm-none">Nothing here yet. The machines you hide stand here.</p>'}<p class="sm mute">Your last ${TR.params.world.kept} stay here. Anyone with the code can open them, even when they’re gone from here.</p></div><div class="hm-foot"><button class="btn go" data-do="new">Hide another</button></div></div>`;
    U.$('h1', root).focus({ preventScroll: true });
  }
  function other(id, b) {
    const s = S(), code = b && b.dataset.code; TR.sound.play('tap');
    if (id === 'back') { if (d.page === 'shelf') { gone = null; return page(d.back || 'make'); } return leave(); } if (id === 'shelf') { d.back = d.page; return page('shelf'); } if (id === 'copy') return give(d.code, plain()); if (id === 'own') return begin(); if (id === 'new') { gone = null; d = s.made.draft = fresh(false); undo = []; return page('make'); }
    if (id === 'edit') { note = ''; return page('make'); } if (id === 'try') return play(d.code); if (id === 'open') return play(code); if (id === 'again') return give(code, H.read(code).name);
    if (id === 'drop') { gone = { x: H.kept(s).find(x => x.code === code), all: H.kept(s) }; H.drop(s, code); save(); return shelf(); } if (id === 'undrop' && gone) { s.made.machines = gone.all; gone = null; save(); return shelf(); }
  }
  /** The maker plays the machine just as a friend does. */
  function play(code) { gone = null; root.onclick = root.onkeydown = root.oninput = root.onchange = null; F.hidden(code); }
  addEventListener('resize', () => { if (E && E.hm && E.hm.isConnected) draw(false); });

  /* ---------- a friend's first machine ---------- */
  /** The closed box of a code, as Play and the waiting page show it. */
  H.peek = (code, w, h) => { const f = H.face(code); return f ? `<div class="mx" style="width:${w}px;height:${h}px"><div class="mx-m">${W.draw({ look: f.look, kind: 'num', y: null, feed: [f.asked], out: '?' })}</div></div>` : ''; };
  /** The finder's list takes a slow phone a second or two. The box stands there meanwhile, and the list is made in bites. False if there is nothing to wait for. The code is kept in S.sent, so that a reload loses nothing. */
  H.wait = function (code, then) {
    const f = !H.ready() && H.face(code); if (!f) return false; if (F.screen && F.screen.destroy) F.screen.destroy(); F.screen = null; F.touch(); U.closeSheet(); root = document.getElementById('app'); root.onclick = root.onkeydown = root.oninput = root.onchange = null; S().sent = code; save();
    root.innerHTML = `<div class="hm-page hm-wait"><div class="hm-in"><div class="hm-head"><span></span><b>A machine from a friend</b><span></span></div>${closed(f)}<div class="hm-txt" role="status">${f.name ? `<h1>“${esc(f.name)}”</h1>` : ''}<p>What comes out for ${f.asked}?</p><p class="mute">One moment. The box gets ready.</p></div></div></div>`;
    const me = root.firstElementChild; H.fetch(code, () => { delete S().sent; if (!me.isConnected) return save(); save(); then(); }); return true;
  };
})();
