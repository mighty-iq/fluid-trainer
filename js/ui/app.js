/* The shell: loading, tabs, the welcome, settings. */
(function () {
  'use strict';
  const TR = globalThis.TR, U = TR.ui, F = TR.flow, C = TR.composer, B = TR.brand, esc = TR.esc, root = document.getElementById('app');
  let S = null, tab = 'play';
  addEventListener('resize', () => { if (S) U.size(S.settings.text); });
  const A = TR.app = {
    get state() { return S; },
    save: () => TR.store.save(S),
    apply() {
      const s = S.settings, h = document.documentElement; if (s.look === 'auto') delete h.dataset.look; else h.dataset.look = s.look;
      U.size(s.text); U.calm = !!s.calm; if (s.calm) h.dataset.calm = '1'; else delete h.dataset.calm; TR.sound.set(s.sound); note();
    },
    /** A recipe builds the same puzzle only within one build. After an update what was open is dealt anew, except what is met only once (F.renew); nothing that counted changes. */
    renew(core) {
      if (core.stamp === TR.stamp) return core; if (core.stamp !== undefined || core.now) { F.renew(core); for (const n in core.daily) core.daily[n].now = null; if (core.wall && !TR.remake(core.wall.recipe)) core.wall = null; }
      core.stamp = TR.stamp; return core;
    },
    take(core) { S = A.renew(core); F.bind(S, root); A.apply(); A.go('play'); },
    async fresh() { S = A.renew(TR.store.fresh()); F.bind(S, root); A.save(); A.apply(); welcome(); },
    redraw() { if (U.$('.page', root)) A.go(tab, true); },
    /** bye: a line on Play after "Enough for now". */
    go(where, again, bye) {
      if (F.screen && F.screen.destroy) { F.screen.destroy(); F.screen = null; }
      TR.climb.back(S);      // a ladder from the test tools ends when it is left
      tab = where; if (S.here) { S.here = null; A.save(); } document.body.dataset.at = 'page'; const y = again && U.$('.scroll', root) ? U.$('.scroll', root).scrollTop : 0;
      root.innerHTML = `<div class="page"><div class="scroll">${where === 'map' ? map() : where === 'you' ? TR.you.html(S) : play(bye)}</div><nav class="tabs">${[['play', 'Play'], ['map', 'Map'], ['you', 'You']].map(([k, n]) => `<button data-tab="${k}" ${k === where ? 'aria-current="page"' : ''}>${n}</button>`).join('')}</nav></div>`;
      U.$('.scroll', root).scrollTop = again && where === 'you' ? y : 0; root.onclick = click; if (where === 'play') F.fitPeek(U.view().wide ? 112 : 176); if (where === 'you') TR.you.later(S, root);
    }
  };

  /* ---------- the three tabs ---------- */
  function play(bye) {
    const beside = F.beside(), BESIDE = { rematch: 'Your open rematch', stay: 'Your open puzzle from the map', sent: 'The puzzle a friend sent you', hidden: 'The machine a friend hid', world: 'Your open world' };
    const n = TR.dailyDays && TR.dailyDays.length ? TR.daily.number(Date.now() + (S.dayShift || 0) * 864e5) : 0, d = n && S.daily[n], open = S.now && S.now.mode, w = U.view().wide ? Math.min(innerWidth, 560) / 2 - 12 : Math.min(innerWidth, 560) - 66, early = S.rounds < 1, climb = TR.climb.tile(S, F.time()), shelf = S.rematch.length;
    const title = beside ? BESIDE[beside] : !S.intro && !open ? 'Start' : open ? 'Your open puzzle' : 'Next';
    return `<div class="top"><b>${esc(B.name)}</b><a class="chip" href="${B.chimera}" target="_blank" rel="noopener">Chimera on Discord</a></div>
      ${TR.install.notice(S)}
      ${TR.store.persistent ? '' : `<p class="sm" role="status"><b>${TR.store.newer ? 'Your progress was saved by a newer version of the app.' : 'This page can’t save here.'}</b> ${TR.store.newer ? 'Reload to get it.' : 'You can play, but nothing is kept when you close it. Open it in your browser to keep your map.'}</p>`}
      ${bye ? `<p class="bye come" role="status">${esc(bye)}</p>` : ''}
      <div class="card home"><div class="next"><span class="sm mute">${title}</span><div class="peek" aria-hidden="true" inert><div>${F.peek(w - 18, 172, true)}</div></div><div class="home-do"><button class="btn go" data-go="on">Continue</button>${beside ? '<button class="link sm" data-go="round">Leave it, on with the round</button>' : F.paceRow()}</div></div></div>
      ${early ? '' : `<div class="row3"><button class="tile${d && (d.done || d.now || d.stage) ? '' : ' new'}" data-go="daily">Daily Machine<small>${d && d.done ? 'Done. Next one tomorrow' : d && (d.now || d.stage) ? 'Today’s: ' + (d.stage + 1) + ' of 3' : 'New today'}</small></button>
        <button class="tile${climb.fresh ? ' new' : ''}" data-go="climb" ${climb.off ? 'disabled' : ''}>Climb<small>${climb.text}</small></button>
        <button class="tile" data-go="rematch" ${shelf || S.wall ? '' : 'disabled'}>Rematch<small>${shelf ? (shelf === 1 ? 'One is' : shelf + ' are') + ' waiting' : S.wall ? 'The wall stands' : 'Nothing waits'}</small></button></div>`}
      ${S.settings.playtest && !early ? '<button class="btn" data-go="kit">Test tools: see anything</button>' : ''}
      ${S.round >= TR.params.hide.from_round && (TR.hide && TR.hide.open || TR.world && TR.world.open) ? `<div class="row">${TR.hide && TR.hide.open ? '<button class="btn" data-go="hide">Hide a machine</button>' : ''}${TR.world && TR.world.open ? '<button class="btn" data-go="world">Make a world</button>' : ''}</div>` : ''}
      <button class="link sm" data-go="code">Open a code from a friend</button>`;
  }
  function map() {
    const land = more(S), shut = closed(S), lines = Object.entries(S.lines).filter(([, l]) => l.dotted || l.named), on = S.shownLine && S.lines[S.shownLine] && (S.lines[S.shownLine].dotted || S.lines[S.shownLine].named) ? S.shownLine : (lines[lines.length - 1] || [])[0];
    return `<div class="land"><div class="land-top"><div class="top"><b>Your map</b><span class="mute sm">${TR.map.hills(S).length} places</span></div>
      ${lines.length ? `<div style="display:flex;gap:8px;flex-wrap:wrap">${lines.map(([k, l]) => `<button class="chip" data-line="${k}" aria-pressed="${k === on}" style="${k === on ? 'border-color:var(--mark);background:var(--mark2)' : ''}">${l.named ? esc(l.named.name) : 'Something links these two'}</button>`).join('')}</div>` : ''}</div>
      <div class="land-map">${TR.map.svg(S, { line: on, tap: true, fog: land })}</div>
      <div class="land-do">${land || shut.length ? `<div class="map-do">${land ? '<button class="btn" data-fog>New land</button>' : ''}${shut.length ? '<button class="btn" data-later>What opens later</button>' : ''}</div>` : ''}
      <p class="sm mute">${Object.values(S.places).some(p => p.lit) ? 'Tap a hill to see how high you got and to play there. The road at the bottom is real life.' + (land ? ' In the fog lies what you haven’t met: tap it to go there.' : '') : 'The map is empty paper until you crack your first puzzle.'}</p></div></div>`;
  }
  const closed = S => TR.params.draw.list.filter(k => TR.measure.closed(S, k)), kindName = k => TR.nameOf(TR.type(TR.measure.typeOf(k)).place);
  /** Is there a kind left that this player has never met? Asked of a copy: choosing one moves the counter of the draws. */
  const more = S => S.rounds > 0 && !!C.newLand(TR.clone(S));
  /** Into the fog: asks first, then a kind this player has never met. */
  function fog() {
    U.sheet('<h2>Into the fog?</h2><p>There is a kind of puzzle you have never met. An easy one first shows how it works.</p><div class="row"><button class="btn" data-act="close">Not now</button><button class="btn go" data-act="go" data-first>Go there</button></div>', { label: 'New land', on: (a, b, close) => { if (a !== 'go') return; close(); const t = C.newLand(S); if (t) F.stay(t); else A.redraw(); } });
  }
  /** The kinds the draw keeps for later, and the way to open one by hand. */
  function later() {
    U.sheet(`<h2>Opens later</h2><p>Which kinds you get early and which later was drawn by lot. Comparing them helps to find out whether practice reaches puzzles nobody trained.</p><p class="sm">You can open one now. For that comparison it then says less.</p><div class="cards">${closed(S).map(k => `<button class="card-btn" data-act="open" data-k="${k}">Open now: ${esc(kindName(k))}</button>`).join('')}</div><button class="btn go" data-act="close" data-first>Leave them closed</button>`, { label: 'Opens later', on: (a, b, close) => { if (a !== 'open') return; close(); const t = TR.measure.openKind(S, +b.dataset.k); A.save(); if (t) F.stay(t); } });
  }
  /** A hill: how high, and the way to play there. If more than one of its worlds was met, each has its own height and its own Play here; `look` is the one whose heights stand above, first the highest. */
  function hill(id, look) {
    const best = TR.map.hill(S, id), name = TR.nameOf(id, true), met = TR.worldsOf(id).filter(t => TR.places[t.place] && S.places[t.place] && (S.open.includes(t.id) || S.places[t.place].lit) && !TR.measure.closed(S, t.kind)), at = look || best.place, p = S.places[at], P = TR.places[at], top = TR.topOf(at), several = met.length > 1;
    const steps = `<ol class="steps">${P.levels.filter((n, i) => i * 2 < top).map((n, i) => { const f = TR.clamp((p.gauge - i * 2) / Math.min(2, top - i * 2), 0, 1); return `<li class="${f > 0 ? 'on' : ''} ${p.held > i * 2 ? 'held' : ''}"><i style="--f:${f * 100}%"></i><span>${esc(n)}</span></li>`; }).join('')}</ol><p class="sm mute">Height ${p.gauge} of ${top}${several ? ' with ' + esc(TR.worldOf(at)) : ''}. ${p.held ? 'What has a pink edge is yours for good.' : 'The black part goes up and down with how you play. Hold a height on two different days and it stays for good.'}</p>${p.n && C.known(S, (TR.worldsOf(id).find(t => t.place === at) || {}).id || at) ? '<p class="sm">You’ve met every idea near your height here. They come back with new pictures.</p>' : ''}`;
    const world = t => `<li><button class="world" data-act="look" data-at="${t.place}" aria-pressed="${t.place === at}">With ${esc(TR.worldOf(t.place))}<small>${S.places[t.place].lit ? 'height ' + S.places[t.place].gauge : 'not solved yet'}</small></button><button class="btn${t.place === at ? ' go' : ''}" data-act="stay" data-id="${t.id}" aria-label="Play here with ${esc(TR.worldOf(t.place))}"${t.place === at ? ' data-first' : ''}>Play here</button></li>`;
    U.sheet(`<h2>${esc(name)}</h2>${steps}${several ? `<ul class="worlds">${met.map(world).join('')}</ul><button class="btn" data-act="close">Close</button>` : `<div class="row"><button class="btn" data-act="close">Close</button><button class="btn go" data-act="stay" data-id="${(met[0] || TR.worldsOf(id)[0]).id}" data-first>Play here</button></div>`}`, { label: name, on: (a, b, close) => { if (a === 'stay') { close(); F.stay(b.dataset.id); } if (a === 'look') hill(id, b.dataset.at); } });
  }
  function click(e) {
    if (TR.install.click(e, S)) return;
    const t = e.target.closest('[data-tab]'); if (t) { TR.sound.play('tap'); return A.go(t.dataset.tab); }
    const h = e.target.closest('[data-place]'); if (h) return hill(h.dataset.place);
    if (e.target.closest('[data-later]')) return later(); if (e.target.closest('[data-fog]')) return fog();
    const l = e.target.closest('[data-line]'); if (l) { if (tab === 'map') { S.shownLine = l.dataset.line; A.save(); A.go('map'); } return TR.lineSheet(S, l.dataset.line); }
    if (tab === 'you') return TR.you.click(e, S, A);
    const g = e.target.closest('[data-go]'); if (!g) return; const a = g.dataset.go;
    if (a === 'on') return F.on(); if (a === 'round') { F.dropBeside(); return F.on(); } if (a === 'kit') return TR.playtest.tools(S, A); if (a === 'daily') return F.daily(); if (a === 'climb') return F.climb(); if (['easier', 'normal', 'harder'].includes(a)) return F.pace(a);
    if (a === 'rematch') return rematch(); if (a === 'code') return code(); if (a === 'hide') return TR.hide.open(); if (a === 'world') return TR.world.open();
  }
  function rematch() {
    const days = S.wall ? F.day() - S.wall.since : 0, stands = days < 1 ? 'It has stood since today' : days === 1 ? 'It has stood for a day' : `It has stood for ${days} days`;
    U.sheet(`<h2>Rematch</h2>${S.rematch.length ? `<p class="sm">Not the same puzzles, but their sisters. The next rounds bring most of them back by themselves; here you can go now.</p><div class="cards">${S.rematch.map((x, i) => `<button class="card-btn" data-act="r" data-i="${i}">${esc(TR.nameOf((TR.placeOf(x.type) || {}).id))}<small class="mute"> · height ${x.level}</small></button>`).join('')}</div>` : ''}${S.wall ? `<button class="card-btn wall-btn" data-act="wall">The wall<small class="mute"> · ${stands}. It beats almost everybody</small></button>` : ''}<button class="btn" data-act="close">Close</button>`, { label: 'Rematch', on: (a, b, close) => { if (a === 'r') { close(); F.rematch(+b.dataset.i); } if (a === 'wall') { close(); F.wall(); } } });
  }
  /** Opens the first thing somebody sent in a text: a puzzle, a hidden machine or a world. False if there is none. */
  function found(t) {
    if (S.sent) { delete S.sent; A.save(); }
    const m = /(?:^|[^a-z.])([a-z.]{1,40}~\d{1,3}~[A-Za-z0-9_.-]{1,60}~\d{1,3}~[0-9a-z]{1,14})/.exec(t); if (m) { F.sent(m[1]); return true; }
    const h = TR.hide && TR.hide.find(t); if (h) { F.hidden(h); return true; } const w = TR.world && TR.world.find(t); if (w && TR.world.receive) { TR.world.receive(w); return true; } return false;
  }
  function code() { U.sheet('<h2>Open a code</h2><p class="sm">Paste the whole message, or only the code.</p><input type="text" id="cd" data-first autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="missing.figures~1~…"><div class="row"><button class="btn" data-act="close">Cancel</button><button class="btn go" data-act="ok">Open</button></div>', { label: 'Open a code', on: (a, b, close, el) => { const t = U.$('#cd', el).value; close(); if (!found(t)) U.toast('That isn’t a code of this app.'); } }); }

  /* ---------- the welcome ---------- */
  function welcome() {
    document.body.dataset.at = 'page';
    root.innerHTML = `<div class="full hero"><div class="in"><div class="art" aria-hidden="true">${TR.map.svg(TR.map.sample(), { crop: [0, 18, 360, 262], line: 'key', bare: true, grow: true })}</div><div class="come" style="display:grid;gap:12px;animation-delay:.25s"><h1>${esc(B.name)}</h1><p class="lead">${esc(B.line)}</p><p>${esc(B.name)} was built by the Chimera community on Discord. Say hi, share results, suggest puzzles: <a href="${B.chimera}" target="_blank" rel="noopener"><b>discord.gg/chmr</b></a></p><p class="sm mute">You’ll get better at these puzzles. Whether that helps with other thinking is what we’re trying to find out.</p></div></div><div class="foot"><button class="btn go" data-ok>Start</button><button class="${TR.install.standalone() ? 'btn' : 'link sm'}" data-old>I have saved progress</button>${TR.install.standalone() ? '<p class="sm mute">Played in the browser before? The app on the home screen starts empty. Bring your progress over first.</p>' : ''}</div></div>`;
    root.onclick = e => { if (e.target.closest('[data-ok]')) { root.onclick = null; TR.sound.unlock(); TR.sound.play('set'); S.seen.welcome = 1; A.save(); if (!S.sent || !found(S.sent)) F.on(); } else if (e.target.closest('[data-old]')) TR.you.restore(S, A); };
  }
  const hello = () => U.sheet(`<h2>${esc(B.name)}</h2><p>${esc(B.name)} was built by the Chimera community on Discord. Say hi, share results, suggest puzzles.</p><p class="sm">discord.gg/chmr</p><div class="row"><a class="btn" style="text-align:center;text-decoration:none;display:grid;place-items:center" href="${B.chimera}" target="_blank" rel="noopener">Join Chimera</a><button class="btn go" data-act="play" data-first>Play</button></div>`, { label: 'Welcome back', on: (a, b, close) => { if (a === 'play') { close(); F.on(); } } });
  function note() {
    let n = U.$('.noteb'); if (!S.settings.playtest) { if (n) n.remove(); return; } if (n) return;
    n = U.el(`<button class="noteb" aria-label="Leave a note about this screen">${U.icon('note')}</button>`); document.body.append(n);
    n.onclick = () => TR.playtest.note(S, { at: document.body.dataset.at || 'between', tab, recipe: F.screen && F.screen.item ? F.screen.item.recipe : S.now && S.now.step && S.now.step.recipe, phase: F.screen && F.screen.state ? F.screen.state.phase : null, round: S.round }, A.save);
  }
  document.addEventListener('pointerdown', () => TR.sound.unlock(), { capture: true });
  document.addEventListener('keydown', e => { TR.sound.unlock(); if (e.key !== 'Enter' && e.key !== ' ' || !e.target.closest) return; if (e.target.closest('g[data-later]')) { e.preventDefault(); return later(); } if (e.target.closest('[data-place]')) { e.preventDefault(); hill(e.target.closest('[data-place]').dataset.place); } });
  TR.store.onConflict = async () => { const c = await TR.store.reload(); if (!c) return; A.take(c); U.sheet('<h2>Opened in another window</h2><p>You played on in another window. This one shows the newest state now.</p><button class="btn go" data-act="close">Go on here</button>', { label: 'Opened in another window' }); };
  TR.store.onFull = () => U.toast('The storage of this browser is full. Save a backup under You.');

  (async function boot() {
    S = A.renew(await TR.store.boot()); F.bind(S, root); A.apply(); TR.playtest.measure(); TR.install.boot();
    const m = /#([pmw])=([^&]+)/.exec(location.hash || ''); let sent = null; try { sent = m && decodeURIComponent(m[2]); if (m) history.replaceState(null, '', location.pathname + location.search); } catch (e) { /* previews don’t allow it */ }
    if (sent) { S.sent = sent; A.save(); } else sent = S.sent || null;      // saved before anything is shown: a reload on the welcome page loses nothing
    addEventListener('hashchange', () => { const x = /#([pmw])=([^&]+)/.exec(location.hash || ''); if (!x) return; let t; try { t = decodeURIComponent(x[2]); history.replaceState(null, '', location.pathname + location.search); } catch (e) { return; } if (!S.seen.welcome) { S.sent = t; return A.save(); } A.go('play'); if (!found(t)) U.toast('That isn’t a code of this app.'); });      // a link tapped while the app is open in this tab
    if (!S.seen.welcome) return welcome();
    const here = S.here, soon = here !== undefined && Date.now() - S.visit.at < TR.params.round.visit_ends_after_minutes * 6e4;      // closed a moment ago: no welcome, the same screen again
    if (sent) { A.go('play'); if (!found(sent)) U.toast('That isn’t a code of this app.'); return; } if (soon && F.resume()) return; A.go('play'); if (!soon) hello();
  })();
})();
