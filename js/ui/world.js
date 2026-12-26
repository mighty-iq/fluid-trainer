/* Make a world, the screens (docs/dev/CONTRACTS-M4.md §2). A maker sets rules for cards, one at a time or with the answer of any chatbot, and sends them as a code; a friend plays them in sets of six. js/engine/world.js decides what holds up, makes the puzzles and writes every sentence about a rule.
     TR.world.open()           where the maker was. Everything stands in S.made.world and is saved after every tap; S.here is 'worldmake' meanwhile, so a reload comes back here.
         { page: 'make' one rule · 'kinds' the list · 'world' all rules · 'ask' the wish and the request · 'paste' the answer · 'came' what came back · 'send' names and message · 'shelf',
           title, rules: [entry, with hid: 1 while it came from a chatbot and nobody has looked at it], cur: the rule on the table, at: its number in rules or null, fix: which refused line it repairs or null, gap: the open word or null, guide: 0 to 2 in the first go or null,
           wish, answer, says, came, refused, code: this world on the shelf, back: where the shelf was opened }
     TR.world.receive(code)    a world from outside: its first page. S.made.play = { page: 'cover' | 'end', code }, S.here 'worldplay'
     TR.world.play(code)       the next puzzle, or the last screen. The puzzle itself lies in S.side.world, everything else on the shelf: { code, own, log: what became of each puzzle, set, turn, t, open: a puzzle that was left for another world }
     TR.world.resume()         after a reload: the same screen again if it was closed a moment ago; else false */
(function () {
  'use strict';
  const TR = globalThis.TR, U = TR.ui, F = TR.flow, W = TR.world, C = TR.worlds.figures, esc = TR.esc, P = () => TR.params.world, S = () => TR.app.state, save = () => TR.app.save();
  const STARTS = ['09bs', '08bf', '143t', '07cf', '18c3', '13bcf', '16d', '12fcb', '06cf', '11bcf', '21sf2', '03bc'], HARD = ['Easy', 'Fair', 'A bit tricky', 'Tricky', 'Very tricky'], WISHES = ['nasty ones, for my brother', 'with trains', 'easy, for kids'], NUM = ['no', 'one', 'two', 'three', 'four', 'five', 'six'], TRIES = 6;
  W.starts = STARTS;
  const ICON = {
    back: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>', shelf: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 20.500h20M4 20v-9h7v9M14 20V6h6v14M6 11V8h3v3"/></svg>',
    deal: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 8a8 8 0 1 0 1 6M20 4v5h-5"/></svg>', list: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01"/></svg>', dice: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="3.500"/><path d="M9 9h.01M15 9h.01M12 12h.01M9 15h.01M15 15h.01"/></svg>'
  };
  let m = null, root = null, E = null, undo = [], gone = null, first = null, sets = null, timer = 0;
  const many = (n, one, more) => `${NUM[n] || n} ${n === 1 ? one : more || one + 's'}`, cap = s => s[0].toUpperCase() + s.slice(1), clean = name => W.entry('19', name).name, world = () => ({ title: m.title, rules: m.rules }), others = () => m.rules.filter((_, i) => i !== m.at), pattern = r => +r.slice(0, 2) - 1, strip = e => ({ r: e.r, deal: e.deal, name: clean(e.name) });
  const bars = n => `<span class="wm-bars" role="img" aria-label="${HARD[n - 1]}">${HARD.map((_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</span>`;

  /* ---------- a rule on the table ---------- */
  /** Cards that mislead at first, if a few deals bring some. */
  function decoy(e) { let x = e; for (let i = 0; i < TRIES; i++) { const f = W.first(x); if (f && !f.right) return x; x = W.again(x); } return e; }
  const good = e => !!e && typeof e.r === 'string' && W.check(e.r, []).ok && Number.isInteger(e.deal);
  function start(r, name) { const list = STARTS.concat(W.patterns().map(p => p.r)), own = r || list.slice(m.starts++ % STARTS.length).concat(list).find(q => W.check(q, m.rules).ok); m.cur = decoy(W.entry(own, name || '')); m.gap = W.parts(own).some(p => p.gap !== undefined) ? 0 : null; undo = []; }
  function fresh() { const old = S().made.world, w = S().made.world = { page: 'make', title: '', rules: [], cur: null, at: null, fix: null, gap: 0, guide: null, wish: '', answer: '', says: '', came: 0, refused: [], code: null, back: null, starts: old && old.starts || 0 }; return w; }
  function begin() { m = fresh(); start(); }

  /* ---------- in and out ---------- */
  function enter(here) { if (F.screen && F.screen.destroy) F.screen.destroy(); F.screen = null; F.touch(); U.closeSheet(); root = document.getElementById('app'); S().here = here; E = null; document.body.dataset.at = 'world'; root.onclick = click; root.onkeydown = key; root.oninput = type; root.onchange = named; }
  const off = () => { clearTimeout(timer); E = null; root = document.getElementById('app'); root.onclick = root.onkeydown = root.oninput = root.onchange = null; document.body.dataset.at = ''; };
  const leave = () => { off(); gone = null; TR.app.go('play'); };
  W.open = function () {
    const s = S(); m = s.made.world; undo = []; gone = null; if (!m || !Array.isArray(m.rules)) { m = fresh(); start(); if (!s.seen.world) { m.guide = 0; m.gap = null; } }
    m.rules = m.rules.filter(good); if (m.at !== null && !m.rules[m.at]) m.at = null; if (m.cur && !good(m.cur)) m.cur = null; if (m.page === 'make' && !m.cur) { if (m.rules.length) m.page = 'world'; else start(); } if (m.page === 'send' && !m.rules.length) m.page = 'world'; if (m.page === 'world' && !m.rules.length && !m.refused.length) { m.page = 'make'; if (!m.cur) start(); }      // another version may know other rules
    delete s.made.play; enter('worldmake'); page();
  };
  const PAGES = { make, kinds, world: all, ask, paste, came, send, shelf };
  function page(to) { if (to) m.page = to; m.t = Date.now(); if (S().here !== 'worldmake') enter('worldmake'); save(); E = null; (PAGES[m.page] || all)(); }
  W.resume = function () {
    const s = S(); if (Date.now() - s.visit.at > TR.params.round.visit_ends_after_minutes * 6e4) return false; if (s.here === 'worldmake' && s.made.world) { W.open(); return true; }
    if (s.here === 'worldplay' && s.made.play && W.decode(s.made.play.code).rules) { stage(s.made.play.page, s.made.play.code); return true; } if (s.here === 'try' && F.beside() === 'world') { W.play(s.side.world.world); return true; } return false;      // 'try': closed while the first puzzle still showed how it works
  };
  const resume = F.resume; F.resume = () => W.resume() || resume();

  const head = (mid, icon) => `<header class="wm-head"><button class="icon" data-do="back" aria-label="Back">${ICON.back}</button>${mid}${icon || '<span></span>'}</header>`, title = t => `<h1 class="wm-h" tabindex="-1">${t}</h1>`;
  const field = (id, value, hint) => `<input type="text" class="wm-name" data-in="${id}" maxlength="${P().name_most}" placeholder="${hint}" aria-label="${hint}" autocomplete="off" autocapitalize="sentences" spellcheck="false" enterkeyhint="done" value="${esc(value)}">`;
  const shelfKey = () => { const n = W.kept(S()).length; return n ? `<button class="icon" data-do="shelf" aria-label="Your worlds, ${n}">${ICON.shelf}</button>` : ''; };
  /** A page that is no table: header, what scrolls, what stays at the foot. */
  function sheet(top, body, foot, cls) { root.innerHTML = `<div class="wm-page${cls ? ' ' + cls : ''}">${top}<div class="wm-in">${body}</div><div class="wm-foot">${foot}</div></div>`; const h = U.$('h1', root); if (h) h.focus({ preventScroll: true }); }

  /* ---------- one rule ---------- */
  function make() {
    root.innerHTML = `<div class="wm"><h1 class="vh">${m.at === null ? 'A new rule' : 'Rule ' + (m.at + 1)}</h1>${head(field('rule', m.cur.name, 'Name this rule'), '<button class="icon" data-do="help" aria-label="How this works">?</button>')}
      <section class="wm-rule"><p class="wm-says" role="group" aria-label="The rule"></p><p class="wm-note" hidden></p></section><div class="wm-kinds"><button class="btn" data-do="kinds">${ICON.list}Another kind</button><button class="btn" data-do="any">${ICON.dice}Surprise me</button></div>
      <main class="wm-show"></main><section class="wm-line"><div class="wm-say"></div></section><div class="wm-tray" role="group" aria-label="Words"></div><footer class="bar wm-bar"></footer><div class="vh" aria-live="polite" data-live></div></div>`;
    const q = c => U.$(c, root); E = { wm: q('.wm'), says: q('.wm-says'), note: q('.wm-note'), show: q('.wm-show'), line: q('.wm-line'), say: q('.wm-say'), tray: q('.wm-tray'), bar: q('.wm-bar'), live: q('[data-live]') }; E.wm.classList.toggle('left', !!S().settings.left); draw();
  }
  function draw() {
    const c = m.cur, k = W.check(c.r, others()), bad = m.refused[m.fix], wrote = bad ? bad.line : c.note; first = W.first(c);
    U.swap(E.says, W.parts(c.r).map((p, i, l) => p.gap === undefined ? esc(i ? p.t.replace(/^[.,]/, '') : p.t) : `<span class="wm-nb"><button class="wm-gap${p.gap === m.gap ? ' on' : ''}${m.guide === 0 ? ' point' : ''}" data-do="g${p.gap}" aria-pressed="${p.gap === m.gap}"><span>${esc(p.t)}</span></button>${(l[i + 1] && /^[.,]/.exec(l[i + 1].t) || [''])[0]}</span>`).join(''), 0);
    E.note.hidden = !wrote; E.note.textContent = wrote ? `The chatbot wrote: ${wrote}` : ''; tray(); line(k); bar(k); cards();
  }
  /** The biggest cards that fit: ten in one row or in two. */
  function cards() {
    const box = E.show, w = box.clientWidth - 24, h = box.clientHeight, s = W.show(m.cur.r), lab = Math.round(18 * Math.min(1.2, U.fs)), gap = 4, n = first ? first.cards.length : 0, room = h - 3 * lab - 35 - 26; let best = null;
    for (const rows of [1, 2]) { const per = 10 / rows, cw = Math.min(84, Math.floor((w - gap * (per - 1)) / per)), ch = Math.floor(Math.min(cw, 62, (room - 2 * gap * (rows - 1)) / (2 * rows + 1))), unit = Math.max(Math.min((cw - 6) / 4, ch - 6), Math.min((cw - 6) / 2, (ch - 6) / 2)); if (!best || unit > best.unit + 0.5) best = { rows, per, cw, ch: Math.max(24, ch), unit }; }
    const g = best, th = Math.min(56, Math.max(26, g.ch)), tw = Math.min(58, Math.max(44, th + 4)), one = a => `<span class="wm-card" data-k="c${a.join('')}">${C.draw(a, { w: g.cw - 6, h: g.ch - 6 }, { most: 4, max: 40 })}</span>`;
    const side = (list, tag, t, all) => `<section class="wm-side"><h2><b class="guess-tag guess-${tag}">${tag}</b>${t}<small>${all} of ${C.all.length} cards</small></h2><div class="wm-cards" role="img" aria-label="${t}: ${list.map(C.say).join(', ')}" style="grid-template-columns:repeat(${g.per},${g.cw}px);grid-auto-rows:${g.ch}px">${list.map(one).join('')}</div></section>`;
    U.swap(box, side(s.ins, 'in', 'These go in', s.goes) + side(s.outs, 'out', 'These stay out', s.stays) + `<section class="wm-side wm-first"><h2>Your friend sees these first</h2><div class="wm-deal"><div class="guess-tape" role="img" aria-label="${first.cards.map(x => `${C.say(x.card)}: ${x.y ? 'in' : 'out'}`).join(', ')}" style="grid-template-columns:repeat(${n},${tw}px)">${first.cards.map(x => `<div class="guess-cell" style="width:${tw}px;--ch:${th}px"><span class="guess-pic">${C.draw(x.card, { w: tw - 6, h: th - 4 }, { most: 4, max: 40 })}</span><b class="guess-tag guess-${x.y ? 'in' : 'out'}">${x.y ? 'in' : 'out'}</b><i class="guess-says"></i></div>`).join('')}</div><button class="btn" data-do="deal">${ICON.deal}Deal again</button></div></section>`, 240);
  }
  const NAME = ['shape', 'filling', 'size', 'number'];
  function tray() {
    if (m.gap === null) return U.swap(E.tray, `<p class="wm-none">${m.guide === 0 ? 'The cards show what the rule does.' : W.parts(m.cur.r).some(p => p.gap !== undefined) ? 'Tap a word in the rule. Then you can change it.' : 'This rule has no words to change.'}</p>`, 0); const l = W.words(m.cur.r, m.gap), shape = W.parts(m.cur.r).map(p => p.gap === undefined ? null : W.words(m.cur.r, p.gap).find(x => x.on)).find(x => x && x.look[0] === 0), s = shape ? shape.look[1] : 0;
    const pic = ([f, v]) => f === 0 ? C.icon(v, 2, 19, 22) : f === 1 ? C.icon(s, v, 20, 22) : f === 2 ? C.icon(s, 2, v ? 21 : 9, 22) : `<b class="num">${v}</b>`, part = f => { const k = l.map((x, i) => x.look[0] === f ? `<button class="key wm-key" data-do="w${i}" aria-pressed="${x.on}">${pic(x.look)}<span>${x.word}</span></button>` : '').join(''); return k && `<div role="group" aria-label="${NAME[f]}">${k}</div>`; }, row = a => a.some(Boolean) ? `<div class="wm-row">${a.join('')}</div>` : '';
    U.swap(E.tray, row([part(0), part(1)]) + row([part(2), part(3)]), 0);
  }
  const GUIDE = ['Your friend has to find this rule. Tap a word to change it.', 'Pick another word. The cards change with it.'];
  function line(k) {
    const g = m.guide !== null && GUIDE[m.guide], t = !k.ok ? `${k.why} Change a word.` : g || first.says; E.say.innerHTML = `${k.ok ? '' : `<i class="sign">${U.icon('eq')}</i>`}<span>${esc(t)}</span>`; E.say.style.fontSize = ''; for (let z = 0.95; z > 0.7 && E.say.scrollHeight > E.line.clientHeight; z -= 0.05) E.say.style.fontSize = z.toFixed(2) + 'em';
    const s = W.show(m.cur.r), said = `${W.say(m.cur.r)} ${s.goes} of ${C.all.length} cards go in. ${t}`; if (E.live.textContent !== said) E.live.textContent = said;
  }
  function bar(k) {
    E.bar.innerHTML = `<button class="icon" data-do="undo" aria-label="Undo"${undo.length ? '' : ' disabled'}>${U.icon('undo')}</button>${m.at !== null || m.fix !== null ? '<button class="quiet" data-do="out">Throw out</button>' : m.guide !== null ? '' : '<button class="quiet" data-do="ask">Ask a chatbot</button>'}${m.rules.length || m.guide !== null ? '' : shelfKey()}<span class="sp"></span><button class="go${m.guide === 2 ? ' point' : ''}" data-do="keep" aria-disabled="${!k.ok}">Keep it</button>`;
  }
  const nudge = n => { if (!n) return; n.classList.remove('nudge'); void n.offsetWidth; n.classList.add('nudge'); };
  /** Another rule or other cards on the table; the old one can come back. */
  function put(e, gap) { undo.push({ cur: m.cur, gap: m.gap }); if (undo.length > 50) undo.shift(); m.cur = Object.assign({}, m.cur, { r: e.r, deal: e.deal }); if (gap !== undefined) m.gap = gap; if (E) draw(); save(); }
  function other() {      // other cards that suggest something else than these
    let x = m.cur; for (let i = 0; i < TRIES; i++) { x = W.again(x); const f = W.first(x); if (f && f.says !== first.says) break; } put(x);
  }
  /** Any kind of rule with any words, and cards that mislead. */
  function any() {
    const pick = l => l[Math.floor(Math.random() * l.length)]; let r = null; for (let i = 0; i < 40 && !r; i++) { let q = pick(W.patterns()).r; if (pattern(q) === pattern(m.cur.r)) continue; for (const p of W.parts(q)) if (p.gap !== undefined) q = pick(W.words(q, p.gap)).r; if (W.check(q, others()).ok) r = q; } if (!r) return;
    put(decoy({ r, deal: Math.floor(Math.random() * 31), name: '' }), W.parts(r).some(p => p.gap !== undefined) ? 0 : null);
  }
  /** The rule on the table goes into the world. False if it doesn't hold up. */
  function keep() {
    if (!W.check(m.cur.r, others()).ok) return false; const e = Object.assign({}, m.cur, { name: clean(m.cur.name) }); delete e.hid; if (m.at !== null) m.rules[m.at] = e; else m.rules.push(e); if (m.fix !== null) m.refused.splice(m.fix, 1); const next = m.fix !== null && m.refused.length ? 'came' : 'world'; S().seen.world = 1; m.cur = m.at = m.fix = m.guide = null; undo = []; return next;
  }

  /* ---------- the kinds of rules ---------- */
  function kinds() {
    const l = W.patterns(), part = (t, from, to) => `<h2>${t}</h2><div class="cards">${l.filter(p => p.hard >= from && p.hard <= to).map(p => `<button class="card-btn wm-kind" data-do="p${p.n}"${pattern(m.cur.r) + 1 === p.n ? ' aria-pressed="true"' : ''}>${p.parts.map(x => x.gap === undefined ? esc(x.t) : `<u>${esc(x.t)}</u>`).join('')}</button>`).join('')}</div>`;
    sheet(head(title('Pick a kind of rule')), `<p>You can change every <u class="wm-u">marked</u> word afterwards.</p>${part('Easy to find', 1, 2)}${part('Harder', 3, 3)}${part('Nasty', 4, 5)}`, '<button class="btn" data-do="back">Keep the one I have</button>'); const on = U.$('[aria-pressed=true]', root); if (on) on.scrollIntoView({ block: 'center' });
  }
  function take(n) {
    const p = W.patterns()[n - 1]; let r = p.r; for (const x of p.parts) if (x.gap !== undefined && !W.check(r, others()).ok) { const w = W.words(r, x.gap).find(q => W.check(q.r, others()).ok); if (w) r = w.r; }
    m.page = 'make'; put(decoy({ r, deal: Math.floor(Math.random() * 31), name: '' }), p.parts.some(x => x.gap !== undefined) ? 0 : null); page();
  }

  /* ---------- the whole world ---------- */
  const full = () => m.rules.length >= P().rules_most;
  function all() {
    const hid = m.rules.filter(e => e.hid).length, n = m.rules.length;
    const row = (e, i) => e.hid ? '' : `<li><button class="wm-row1" data-do="e${i}" aria-label="Rule ${i + 1}: ${esc(W.say(e.r))} ${e.name ? `“${esc(e.name)}”.` : ''} Change it"><i>${i + 1}</i><span><b>${esc(W.say(e.r))}</b><small>${e.name ? `“${esc(e.name)}”` : 'No name'}</small>${e.note ? `<small class="wm-wrote">The chatbot wrote: ${esc(e.note)}</small>` : ''}</span>${bars(W.check(e.r, []).hard)}</button><button class="icon" data-do="x${i}" aria-label="Throw out rule ${i + 1}">${U.icon('no')}</button></li>`;
    sheet(head(field('title', m.title, 'Name your world'), shelfKey()), `<h1 class="vh" tabindex="-1">Your world, ${many(n, 'rule')}</h1>${gone ? '<p class="wm-gone" role="status">Thrown out. <button class="link" data-do="undrop">Bring it back</button></p>' : ''}
      ${m.refused.length ? `<div class="wm-box"><p>${m.refused.length === 1 ? 'One line of the chatbot doesn’t' : cap(many(m.refused.length, 'line')) + ' of the chatbot don’t'} hold up.</p><button class="btn" data-do="came">Look at ${m.refused.length === 1 ? 'it' : 'them'}</button></div>` : ''}
      ${hid ? `<div class="wm-box wm-hid"><p><b>${cap(many(hid, 'rule'))} from the chatbot</b></p><p>You haven’t seen ${hid === 1 ? 'it' : 'them'} yet. So you can play ${hid === 1 ? 'it' : 'them'} yourself.</p><button class="btn" data-do="uncover">Show me the rule${hid === 1 ? '' : 's'}</button></div>` : ''}
      ${n > hid ? `<ol class="wm-list">${m.rules.map(row).join('')}</ol>` : ''}<div class="wm-two"><button class="btn" data-do="add"${full() ? ' disabled' : ''}>${n ? 'Add a rule' : 'Make a rule'}</button><button class="btn" data-do="ask"${full() ? ' disabled' : ''}>Ask a chatbot</button></div><p class="sm mute">${full() ? `A world holds ${P().rules_most} rules.` : n ? `${n === 1 ? 'One rule is enough to send. ' : ''}Up to ${P().rules_most} fit in.` : ''}</p>`,
    `<button class="btn go" data-do="send"${n ? '' : ' disabled'}>Send it to a friend</button><button class="btn" data-do="play"${n ? '' : ' disabled'}>Play it myself</button>`);
  }

  /* ---------- a chatbot ---------- */
  function ask() {
    sheet(head(title('Ask a chatbot')), `<p>Any chatbot can write rules for you. Use the one you know. You carry the text there and back. This app sends nothing.</p><label class="wm-lab" for="wm-wish">Your wish</label><input type="text" id="wm-wish" data-in="wish" maxlength="${P().line_most}" autocomplete="off" enterkeyhint="done" placeholder="${WISHES[0]}" value="${esc(m.wish)}"><div class="wm-chips">${WISHES.map((w, i) => `<button class="chip" data-do="i${i}">${w}</button>`).join('')}</div><h2 class="wm-lab" id="wm-req">This is what the chatbot gets</h2><pre class="wm-req" tabindex="0" role="region" aria-labelledby="wm-req"></pre>`, '<button class="btn go" data-do="copyreq">Copy the request</button><button class="link" data-do="paste">I have the answer already</button>', 'wm-fill'); U.$('.wm-req', root).textContent = W.request(m.wish);
  }
  function paste() {
    sheet(head(title('The answer')), `<ol class="wm-steps"><li>Paste the request into your chatbot.</li><li>Copy its whole answer.</li><li>Paste it here.</li></ol>${m.says ? `<p class="wm-err" role="status"><i class="sign">${U.icon('eq')}</i><span>${esc(m.says)}</span></p>` : ''}<textarea class="wm-area" data-in="answer" aria-label="The answer of the chatbot" placeholder="Paste the answer here" spellcheck="false" autocomplete="off" autocapitalize="off"></textarea>`, '<button class="btn go" data-do="read">Read the answer</button><button class="link" data-do="ask">Back to the request</button>', 'wm-fill'); const t = U.$('textarea', root); t.value = m.answer; ready();
  }
  const ready = () => { const b = U.$('[data-do=read]', root); if (b) b.setAttribute('aria-disabled', !m.answer.trim()); };
  function read() {
    if (!m.answer.trim()) return nudge(U.$('textarea', root)); const q = W.read(m.answer, m.rules); if (!q.came) { m.says = q.says; TR.sound.play('shake'); return page('paste'); }
    m.rules = m.rules.concat(q.kept.map(e => Object.assign({}, e, { hid: 1 }))); if (!m.title && q.title) m.title = q.title; m.refused = q.refused.map(x => ({ line: x.line, why: x.why, name: x.name, n: x.n, r: x.r })); m.came = q.kept.length; m.says = q.says; m.answer = ''; m.at = m.fix = m.guide = null; S().seen.world = 1; TR.sound.play(q.kept.length ? 'place' : 'set'); page('came');
  }
  function came() {
    const n = m.refused.length, row = (x, i) => `<li><p><b>${esc(x.line || 'An empty line')}</b></p><p class="wm-why"><i class="sign">${U.icon('no')}</i><span>${esc(x.why)}</span></p><div class="wm-two"><button class="btn" data-do="f${i}"${full() ? ' disabled' : ''} aria-label="Repair ${esc(x.name || 'this line')}">Repair it</button><button class="btn" data-do="t${i}" aria-label="Throw out ${esc(x.name || 'this line')}">Throw it out</button></div></li>`;
    sheet(head('<b>What came back</b>'), `<h1 class="wm-big" tabindex="-1">${esc(m.says)}</h1>${m.came ? `<p>${m.came === 1 ? 'It is' : 'They are'} in your world now. ${m.came === 1 ? 'It stays' : 'They stay'} covered, so you can play ${m.came === 1 ? 'it' : 'them'} yourself.</p>` : '<p>You can repair a line by hand, or ask the chatbot again.</p>'}${n ? `<ul class="wm-bad">${m.refused.map(row).join('')}</ul>${n > 1 ? '<button class="link" data-do="tall">Throw them all out</button>' : ''}` : ''}`, m.rules.length ? '<button class="btn go" data-do="world">On to my world</button>' : '<button class="btn go" data-do="paste">Try another answer</button>');
  }
  /** A line that didn't hold up, as near as possible to what was meant. */
  function repair(i) {
    const x = m.refused[i]; let r = x.r && W.check(x.r, m.rules).ok ? x.r : null; if (!r && x.r) for (let g = 2; g >= 0 && !r; g--) { const w = W.words(x.r, g).find(q => W.check(q.r, m.rules).ok); if (w) r = w.r; }
    if (!r && x.n) { const p = W.patterns()[x.n - 1]; r = [p.r].concat(p.parts.flatMap(q => q.gap === undefined ? [] : W.words(p.r, q.gap).map(w => w.r))).find(q => W.check(q, m.rules).ok) || null; } m.at = null; m.fix = i; start(r, x.name); page('make');
  }

  /* ---------- sending ---------- */
  /** The gate as it stands there at first. It gives nothing away. */
  const picture = w => { const q = (W.set(w, 0, 0) || []).find(x => x.kind === 'gate'); if (!q) return ''; const p = TR.places.guess, b = { w: Math.min(330, innerWidth - 40), h: U.view().wide ? 150 : 190 }; return `<div class="wm-pic" aria-hidden="true">${p.plate(q.item, p.start(q.item), b).replace(/data-(do|k|at)="[^"]*"/g, '')}</div>`; }, count = w => W.sets(w).flat().length;
  const bubble = t => `<p class="wm-bubble">${t.split('\n').map((l, i) => `<span${i ? ' class="sm"' : ''}>${esc(l)}</span>`).join('')}</p>`;
  function send() {
    const w = world(), l = W.names(w).filter(x => x.name || x.at === 'title'), some = l.some(x => x.name);
    sheet(head(title('Send it')), `<h2 class="wm-lab">${some ? 'These names go with it' : 'No names go with it'}</h2><div class="wm-chips wm-names">${l.map(x => `<button class="chip${x.name ? '' : ' wm-empty'}" data-do="n${x.at}" aria-label="${x.at === 'title' ? 'World' : 'Rule ' + (x.at + 1)}: ${x.name ? esc(x.name) : 'no name'}. Change it"><i>${x.at === 'title' ? 'World' : x.at + 1}</i>${x.name ? esc(x.name) : 'Name your world'}</button>`).join('')}</div>${some ? '<p class="sm">Is one of them the name of a real person? Tap it to change it.</p>' : ''}<h2 class="wm-lab">Your friend gets this</h2>${bubble(W.share(w))}<p class="sm mute">${cap(many(count(w), 'puzzle'))} in it. Your friend needs this app and no chatbot. The name of a rule shows only after it is cracked.</p>`,
      '<button class="btn go" data-do="copy">Copy the world</button><div class="wm-two"><button class="btn" data-do="play">Play it myself</button><button class="btn" data-do="new">Make another</button></div>');
  }
  function name(at) {
    const x = W.names(world()).find(q => String(q.at) === at); if (!x) return; const what = x.at === 'title' ? 'The name of your world' : `The name of rule ${x.at + 1}`, put = t => { const w = W.rename(world(), x.at, t); m.title = w.title; m.rules = w.rules; page('send'); const b = U.$(`[data-do="n${at}"]`, root); if (b) b.focus({ preventScroll: true }); };
    U.sheet(`<h2>${what}</h2><input type="text" id="wm-one" data-first maxlength="${P().name_most}" autocomplete="off" spellcheck="false" enterkeyhint="done" aria-label="${what}" value="${esc(x.name)}"><div class="row"><button class="btn" data-act="none">Use no name</button><button class="btn go" data-act="ok">Use this one</button></div>`, { label: what, on: (a, b, close, el) => { const t = U.$('#wm-one', el).value; close(); if (a === 'ok' && t.trim() && !clean(t)) return U.toast('This name doesn’t work. Try another one.'); put(a === 'ok' ? t : ''); } });
    const i = U.$('#wm-one'); i.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); U.$('.sheet [data-act=ok]').click(); } };
  }
  const entry = code => W.kept(S()).find(x => x.code === code) || null;
  /** This world as it is now, on the shelf. A changed one takes the place of the old one. */
  function shelve() {
    const code = W.code(world()), old = m.code && entry(m.code), was = old && W.decode(old.code).rules; if (!code) return null; if (entry(code)) { m.code = code; return code; }
    const same = was && TR.same(was.map(e => [e.r, e.deal]), m.rules.map(e => [e.r, e.deal])); if (old && old.own) { W.drop(S(), old.code); const x = S().side && S().side.world; if (x && x.world === old.code) { if (same) x.world = code; else delete S().side.world; } } W.keep(S(), Object.assign({ log: {}, set: 0, turn: 0 }, same ? old : {}, { code, own: 1, t: Date.now() })); m.code = code; return code;
  }

  /* ---------- the shelf ---------- */
  const result = (w, x) => {      // a rule that was only skipped keeps its name to itself
    const seen = new Set(W.sets(w).flat().filter(q => x.log[q.i] && !x.log[q.i].skipped).map(q => q.rule)); return Object.assign({}, w, { rules: w.rules.map((e, i) => seen.has(i) ? e : Object.assign({}, e, { name: '' })) });
  };
  function shelf() {
    const row = x => { const w = W.decode(x.code), n = w.rules ? w.rules.length : 0, r = w.rules && Object.keys(x.log || {}).length ? W.result(w, x.log) : null, b = (id, t) => `<button class="btn" data-do="${id}" data-code="${esc(x.code)}">${t}</button>`; return `<li><b>${w.title ? `“${esc(w.title)}”` : 'No name'}</b><small>${w.rules ? `${cap(many(n, 'rule'))}, ${x.own ? 'made by you' : 'from a friend'}${r ? `. ${r.first} of ${r.of} first try${r.over ? '' : ' so far'}` : ''}` : esc(w.why)}</small><div class="wm-acts">${w.rules ? b('open', 'Play') + (x.own || r && r.over ? b('change', 'Change') : '') + b('again', 'Copy') : ''}${b('drop', 'Throw away')}</div></li>`; }, l = W.kept(S());
    sheet(head(title('Your worlds')), `${gone ? '<p class="wm-gone" role="status">Thrown away. <button class="link" data-do="undrop">Bring it back</button></p>' : ''}${l.length ? `<ul class="wm-shelf">${l.map(row).join('')}</ul>` : '<p class="wm-none">Nothing here yet. Worlds you send or play stand here.</p>'}<p class="sm mute">Your last ${P().kept} stay here. Anyone with the code can still open them when they’re gone from here.</p>`, '<button class="btn go" data-do="new">Make a new world</button>');
  }
  function change(code) { const x = entry(code), w = W.decode(code); if (!w.rules) return; if (m.rules.length) shelve(); m = fresh(); m.title = w.title; m.rules = w.rules; m.code = x && x.own ? code : null; page('world'); }

  /* ---------- taps ---------- */
  function click(e) { const b = e.target.closest('[data-do]'); if (!b || b.disabled || !root.contains(b)) return; act(b.dataset.do, b); }
  function act(id, b) {
    const s = S(), n = +id.slice(1), code = b && b.dataset.code, tap = () => TR.sound.play('tap'); if (S().here === 'worldplay') return played(id);
    if (id === 'back') { tap(); return back(); } if (id === 'help') return help(); if (id !== 'undrop' && id !== 'copy' && id !== 'again') gone = null;
    if (m.page === 'make' && !['keep', 'kinds', 'ask', 'shelf', 'out'].includes(id)) {
      if (id === 'undo') { const o = undo.pop(); if (!o) return; m.cur = Object.assign({}, m.cur, { r: o.cur.r, deal: o.cur.deal }); m.gap = o.gap; tap(); draw(); return save(); } if (id === 'deal') { tap(); return other(); } if (id === 'any') { TR.sound.play('set'); if (m.guide !== null) m.guide = 2; return any(); }
      if (/^g\d$/.test(id)) { m.gap = n; if (m.guide === 0) m.guide = 1; tap(); draw(); return save(); }
      if (/^w\d+$/.test(id)) { const x = W.words(m.cur.r, m.gap)[n]; if (!x || x.on) return; TR.sound.play('set'); if (m.guide !== null) m.guide = 2; return put(decoy(Object.assign({}, m.cur, { r: x.r }))); } return;
    }
    if (id === 'keep') { const to = keep(); if (!to) { TR.sound.play('shake'); return nudge(E.line); } TR.sound.play('place'); return page(to); }
    if (id === 'out') { if (m.fix !== null) { m.refused.splice(m.fix, 1); m.cur = m.fix = null; tap(); return page(m.refused.length ? 'came' : m.rules.length ? 'world' : 'paste'); } const i = m.at; m.cur = m.at = null; return out(i); }
    tap(); if (id === 'kinds') return page('kinds'); if (/^p\d+$/.test(id)) return take(n); if (id === 'ask') { if (m.page === 'make' || m.page === 'world') m.from = m.page; return page('ask'); } if (id === 'paste') { m.says = ''; return page('paste'); }
    if (/^i\d$/.test(id)) { m.wish = WISHES[n]; U.$('#wm-wish', root).value = m.wish; U.$('.wm-req', root).textContent = W.request(m.wish); return save(); }
    if (id === 'copyreq') { U.give(W.request(m.wish), 'Copied. Now paste it into your chatbot.'); m.says = ''; return page('paste'); } if (id === 'read') return read(); if (id === 'came' || id === 'world') return page(id); if (/^f\d+$/.test(id)) return repair(n);
    if (/^t\d+$/.test(id) || id === 'tall') { if (id === 'tall') m.refused = []; else m.refused.splice(n, 1); return page(m.refused.length ? 'came' : m.rules.length ? 'world' : 'paste'); }
    if (id === 'uncover') { m.rules = m.rules.map(e => { const x = Object.assign({}, e); delete x.hid; return x; }); return page('world'); } if (id === 'add') { if (!m.cur) start(); m.at = m.fix = null; return page('make'); } if (/^e\d+$/.test(id)) { m.at = n; m.fix = null; m.cur = m.rules[n]; m.gap = W.parts(m.cur.r).some(p => p.gap !== undefined) ? 0 : null; undo = []; return page('make'); } if (/^x\d+$/.test(id)) return out(n);
    if (id === 'send') return page('send'); if (/^n(title|\d+)$/.test(id)) return name(id.slice(1)); if (id === 'copy') { shelve(); save(); return U.give(W.share(world()), 'Copied. Now paste it to a friend.'); } if (id === 'play') { const c = shelve(); save(); if (c) { off(); W.play(c); } return; }
    if (id === 'new') { if (m.rules.length) shelve(); begin(); return page('make'); } if (id === 'shelf') { m.back = m.page; return page('shelf'); } if (id === 'open') { off(); return W.play(code); } if (id === 'change') return change(code); if (id === 'again') return U.give(W.share(W.decode(code)), 'Copied. Now paste it to a friend.');
    if (id === 'drop') { const side = s.side && s.side.world; gone = { all: W.kept(s), side: side && side.world === code ? side : null }; W.drop(s, code); if (gone.side) delete s.side.world; return page('shelf'); } if (id === 'undrop' && gone) { if (gone.rules) m.rules = gone.rules; if (gone.all) { s.made.worlds = gone.all; if (gone.side) s.side.world = gone.side; } gone = null; return page(); }
  }
  function out(i) { gone = { rules: m.rules }; m.rules = m.rules.filter((_, j) => j !== i); page('world'); }
  /** One step back. A rule that was changed stays changed; a new one stays on the table. */
  function back() {
    gone = null; const p = m.page; if (p === 'kinds') return page('make'); if (p === 'make') { if (m.fix !== null) { m.cur = m.fix = null; return page('came'); } if (m.at !== null) { if (!keep()) m.cur = m.at = null; return page('world'); } return m.rules.length || m.refused.length ? page('world') : leave(); }
    if (p === 'ask') return m.from === 'make' && !m.rules.length ? (m.cur || start(), page('make')) : page('world'); if (p === 'paste') return page('ask'); if (p === 'came') return m.rules.length ? page('world') : page('paste'); if (p === 'send') return page('world'); if (p === 'shelf') return m.back && m.back !== 'shelf' ? (m.page = m.back, W.open()) : leave(); leave();
  }
  const help = () => U.sheet('<h2>Make a world</h2><ol class="help-steps"><li><b>Set a rule</b>Tap a word to change it. You see at once which cards go in.</li><li><b>Mislead your friend</b>The first cards should look like another rule. Deal again until they do.</li><li><b>Keep it and send it</b>One rule is enough. Your friend sends cards to a gate and has to find the rule. The name shows after that, so it can be a joke about it.</li></ol><button class="btn go" data-act="close" data-first>Got it</button>', { label: 'How this works' });

  /* ---------- typing ---------- */
  const TOLD = 'This name doesn’t work. Try another one.';
  function type(e) {
    const id = e.target.dataset.in, v = e.target.value; if (!id || !m) return; if (id === 'rule' && m.cur) m.cur = Object.assign({}, m.cur, { name: v }); if (id === 'title') m.title = v; if (id === 'wish') { m.wish = v; U.$('.wm-req', root).textContent = W.request(v); } if (id === 'answer') { m.answer = v.slice(0, P().reply_most + 1); ready(); }      // one sign more than allowed, so that it is still too long after a reload
    clearTimeout(timer); timer = setTimeout(save, 300);
  }
  function named(e) { const id = e.target.dataset.in; if (id !== 'rule' && id !== 'title') return; const raw = e.target.value.trim(), n = clean(raw); e.target.value = n; if (id === 'rule') { if (m.cur) m.cur = Object.assign({}, m.cur, { name: n }); } else m.title = n; if (raw && !n) U.toast(TOLD); save(); }
  function key(e) {
    const t = e.target.matches('input,textarea'); if (e.key === 'Enter' && e.target.matches('input')) { e.preventDefault(); e.target.blur(); } else if (e.key === 'Escape' && !U.sheetOpen()) { if (t) e.target.blur(); else act('back'); } else if (e.key === 'z' && (e.ctrlKey || e.metaKey) && !t && E) { e.preventDefault(); act('undo'); }
  }

  /* ---------- playing ---------- */
  const lost = why => { off(); const s = S(); s.here = null; if (s.side) delete s.side.world; delete s.made.play; TR.app.go('play'); U.toast(why); };
  /** The place of this world on the shelf; a new one if it isn't there. */
  function place(code) { const s = S(); let x = entry(code); if (!x) { W.keep(s, { code, log: {}, set: 0, turn: 0, t: Date.now() }); x = entry(code); } x.log = x.log || {}; x.set = x.set || 0; x.turn = x.turn || 0; return x; }
  W.receive = function (code) { const w = W.decode(code); if (!w.rules) return lost(w.why); place(code); stage('cover', code); };
  function stage(what, code) { S().made.play = { page: what, code }; enter('worldplay'); save(); (what === 'cover' ? cover : end)(code); }
  function cover(code) {
    const w = W.decode(code), x = place(code), n = w.rules.length, done = Object.keys(x.log).length, all = count(w);
    sheet('<span></span>', `<p class="wm-from">${x.own ? 'You made this one yourself.' : W.from}</p>${picture(w)}<h1 tabindex="-1">${w.title ? `“${esc(w.title)}”` : n === 1 ? 'A rule from a friend' : 'A world from a friend'}</h1><p>${n === 1 ? 'One rule. Can you find it?' : `${cap(many(n, 'rule'))}. Can you crack them all?`}</p>${done ? `<p class="mute">You have played ${done} of ${all} puzzles.</p>` : all > P().set ? `<p class="mute">${all} puzzles, up to ${NUM[P().set]} at a time.</p>` : ''}`, `<button class="btn go" data-do="start">${done ? 'Go on' : 'Start'}</button><button class="link" data-do="home">Not now</button>`, 'wm-mid');
  }
  W.play = function (code) {
    const w = W.decode(code), s = S(); if (!w.rules) return lost(w.why); F.touch(); const side = s.side = s.side || {}, was = side.world; if (was && was.world !== code && was.state) { const o = entry(was.world); if (o) o.open = { i: was.i, turn: o.turn, state: was.state, before: was.before }; }      // half played: it waits on the shelf
    const x = place(code), key = `${code} ${x.set} ${x.turn}`; if (!sets || sets.key !== key) sets = { key, list: W.set(w, x.set, x.turn) }; const q = sets.list.find(y => !x.log[y.i]); if (!q) { delete side.world; return stage('end', code); }
    const own = was && was.world === code && was.i === q.i ? was : x.open && x.open.i === q.i && x.open.turn === x.turn ? x.open : null, extra = { world: code, i: q.i }, step = { what: 'puzzle', type: q.type, recipe: q.item.recipe, role: 'world', slot: 'world' }; delete x.open; delete s.made.play; x.t = Date.now(); off();
    side.world = Object.assign({ mode: 'world', step, state: own ? own.state : null, before: own ? own.before : null, t: Date.now() }, extra); s.here = null; save();
    const go = () => F.play(step, { mode: 'world', item: q.item, extra, title: q.title, note: q.note, state: own && own.state, before: own && own.before, then: r => { const y = place(code); y.log[q.i] = r ? { first: r.first, solved: r.solved } : { first: null, solved: true }; if (r && r.skipped && !r.solved) y.log[q.i].skipped = 1; save(); W.play(code); } }); if (own && own.state) go(); else F.beforeOwn(q.type, go);
  };
  /** The last screen of a set, and of a world. */
  function end(code) {
    const w = W.decode(code), x = place(code), r = W.result(result(w, x), x.log), list = W.sets(w), next = list[x.set + 1], l = r.lines, dot = q => { const o = x.log[q.i]; return `<i class="${!o ? '' : o.first === true ? 'm2' : o.solved ? 'm1' : 'm0'}"></i>`; };
    const b = (id, t, go) => `<button class="btn${go ? ' go' : ''}" data-do="${id}">${t}</button>`, more = next && `Next ${NUM[next.length] || next.length}`, again = b('anew', 'Again with new cards'), on = `<button class="link" data-do="on">${S().intro ? 'Enough for now' : 'Start my own rounds'}</button>`;
    sheet('<span></span>', `<div class="tries wm-tries" role="img" aria-label="${r.first} of ${r.of} first try">${list.map(s => `<span>${s.map(dot).join('')}</span>`).join('')}</div><h1 class="wm-big" tabindex="-1">${w.title ? `<span>${esc(w.title)}:</span> ` : ''}<span>${esc(w.title ? l[0].slice(w.title.length + 2) : l[0])}</span></h1><p class="wm-beat">${esc(l[1])}</p>${l[2] ? `<p class="mute">${esc(l[2])}</p>` : ''}${x.own ? r.over ? '<p>Your friend meets it the same way.</p>' : '' : `<h2 class="wm-lab">Your reply</h2>${bubble(reply(w, x).split('\n')[0])}`}<p class="sm">People to tell: <a href="${esc(TR.brand.chimera)}" target="_blank" rel="noopener">Chimera on Discord</a></p>`,
      next ? `${b('next', more, true)}${x.own ? b('mine', 'Back to my world') : b('reply', 'Send back')}${on}` : x.own ? `${b('mine', 'Back to my world', true)}${again}${on}` : `${b('reply', 'Send back', true)}<div class="wm-two">${again}${b('make', 'Make one yourself')}</div>${on}`, 'wm-mid'); if (r.over && r.first === r.of) TR.sound.play('place');
  }
  /** What goes back: the first line without the names of rules that were only skipped, then the code as it came. */
  const reply = (w, x) => [W.back(result(w, x), x.log).split('\n')[0]].concat(W.back(w, x.log).split('\n').slice(1)).join('\n');
  function played(id) {
    const p = S().made.play, code = p.code, x = place(code), w = W.decode(code), done = () => { delete S().made.play; off(); }; if (id === 'back' || id === 'home') { done(); return leave(); } TR.sound.play('tap');
    if (id === 'start') return W.play(code); if (id === 'reply') return U.give(reply(w, x), 'Copied. Now send it back.'); if (id === 'next') { x.set++; save(); return W.play(code); } if (id === 'anew') { x.turn++; x.set = 0; x.log = {}; save(); return W.play(code); }
    if (id === 'on') { const s = S(); done(); s.here = null; save(); return s.intro ? TR.app.go('play') : F.on(); } if (id === 'make') { m = S().made.world; if (m && m.page === 'shelf') m.page = m.rules.length ? 'world' : 'make'; return W.open(); }
    if (id === 'mine') { m = S().made.world; if (!m || m.code !== code) { if (!m) m = fresh(); return change(code); } m.page = 'world'; return W.open(); }
  }
  document.addEventListener('keydown', e => { if (e.target === document.body && root && root.onkeydown === key) key(e); });      // the focus is nowhere: after a field was left
  addEventListener('resize', () => { if (E && E.wm && E.wm.isConnected) draw(); });
})();
