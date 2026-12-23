/* The tab "You": what is there so far, settings, backup, about, and the tools of the test build. */
(function () {
  'use strict';
  const TR = globalThis.TR, U = TR.ui, esc = TR.esc, Y = TR.you = {};
  const seg = (name, now, list) => `<span class="seg">${list.map(([v, t]) => `<button data-set="${name}" data-v="${v}" aria-pressed="${String(now) === String(v)}">${t}</button>`).join('')}</span>`;
  Y.html = function (S) {
    const lit = Object.values(S.places).filter(p => p.lit).length, named = Object.entries(S.lines).filter(([, l]) => l.named), s = S.settings;
    return `<h1>You</h1>
      <div class="facts"><div><b>${S.rounds}</b>rounds</div><div><b>${lit}</b>${lit === 1 ? 'place' : 'places'}</div><div><b>${named.length}</b>${named.length === 1 ? 'line' : 'lines'}</div></div>
      ${named.length ? `<div><h3>Your lines</h3><div class="set">${named.map(([k, l]) => `<button class="act" data-line="${k}">${esc(l.named.name)}<small>${Object.keys(l.found).length + Object.keys(l.stops).length} places${l.yours ? ' · yours' : ''}</small></button>`).join('')}</div></div>` : ''}
      <div><h3>Settings</h3><div class="set">
        <div class="opt"><span>Look</span>${seg('look', s.look, [['auto', 'Auto'], ['light', 'Paper'], ['dark', 'Night']])}</div>
        <div class="opt"><span>Text size</span>${seg('text', s.text, [[100, 'A'], [115, 'A+'], [130, 'A++']])}</div>
        <div class="opt"><span>Sound</span>${seg('sound', s.sound, [[true, 'On'], [false, 'Off']])}</div>
        <div class="opt"><span>Movement</span>${seg('calm', !!s.calm, [[false, 'Full'], [true, 'Calm']])}</div></div></div>
      <div><h3>Your progress</h3><div class="set">
        <button class="act" data-you="copy">Copy a backup<small>Everything is on this device only. Keep the text somewhere safe.</small></button>
        <button class="act" data-you="file">Save a backup file</button>
        <button class="act" data-you="restore">Bring back a backup</button>
        <button class="act" data-you="wipe">Delete everything</button></div></div>
      <div><h3>${esc(TR.brand.name)} as an app</h3><div class="set"><button class="act" data-in="page">On the home screen<small>${TR.install.line()}</small></button></div></div>
      <div><h3>Playtest</h3><div class="set">
        <div class="opt"><span>Test tools<small>Notes, ratings, any puzzle at any level</small></span>${seg('playtest', s.playtest, [[true, 'On'], [false, 'Off']])}</div>
        ${s.playtest ? `<button class="act" data-you="report"><b>Send the playtest report</b><small>Your ratings and notes, how you played, this device. Saved to this page if it can, otherwise copied.</small></button><button class="act" data-you="copyreport">Copy the playtest report</button><button class="act" data-you="places">Try any place<small>All puzzle types, also the ones you haven’t met. It counts.</small></button><button class="act" data-you="open">Open any puzzle<small>Any idea at any height. It moves nothing.</small></button><button class="act" data-you="day">Jump to tomorrow<small>Now ${S.dayShift || 0} days ahead</small></button>` : ''}</div></div>
      <div><h3>About</h3><p>${esc(TR.brand.name)} was built by the Chimera community on Discord. Say hi, share results, suggest puzzles: <a href="${TR.brand.chimera}" target="_blank" rel="noopener">discord.gg/chmr</a></p><p>Free, no account. Nothing leaves this device unless you copy it.</p>
        <p class="sm mute">Most people get better at the puzzles they practise. Whether that helps with other thinking isn’t known; trainers like this have mostly not shown it. We’re trying to find out, and what we find will stand here, whatever it is.</p>
        <p class="sm mute">If you’ll soon take a test with a psychologist, tell them that you practise puzzles like these.</p>
        <p class="sm mute">An AI model wrote the code, the rules and most of the texts. Every puzzle is checked by a program. Version ${TR.version}. Code MIT, texts CC BY-SA 4.0, typeface Recursive (SIL Open Font License).</p></div>`;
  };
  Y.click = async function (e, S, app) {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.set) { const v = d.v === 'true' ? true : d.v === 'false' ? false : /^\d+$/.test(d.v) ? +d.v : d.v; S.settings[d.set] = v; app.save(); app.apply(); return app.go('you', true); }
    if (d.line) { S.shownLine = d.line; app.save(); return app.go('map'); }
    if (d.you === 'copy') return U.give(await TR.store.backup(S), 'Backup copied.');
    if (d.you === 'file') { if (!(await U.file(TR.brand.file + '-backup.json', await TR.store.backup(S)))) U.give(await TR.store.backup(S), 'This page can’t save files. Backup copied instead.'); return; }
    if (d.you === 'restore') return Y.restore(S, app);
    if (d.you === 'report') return TR.playtest.send(S);
    if (d.you === 'copyreport') return U.give(JSON.stringify(await TR.playtest.report(S)), 'Playtest report copied.');
    if (d.you === 'day') { S.dayShift = (S.dayShift || 0) + 1; S.visit.at = 0; app.save(); U.toast('It’s tomorrow now.'); return app.go('you', true); }
    if (d.you === 'places') return Y.places(S); if (d.you === 'open') return Y.open(S);
    if (d.you === 'wipe') return U.sheet('<h2>Delete everything?</h2><p>Your map, your lines and every answer on this device. This can’t be undone. Save a backup first if you may want it back.</p><div class="row"><button class="btn" data-act="close" data-first>Keep it</button><button class="btn" data-act="yes" style="border-color:var(--bad);color:var(--bad)">Delete</button></div>', { label: 'Delete everything', on: async (a, x, close) => { if (a === 'yes') { await TR.store.wipe(); close(); app.fresh(); } } });
  };
  Y.restore = function (S, app) {
    let got = null;
    U.sheet('<h2>Bring back a backup</h2><p class="sm">Paste the text, or choose the file.</p><textarea id="bk" rows="5" data-first></textarea><input type="file" id="bf" accept=".json,application/json,text/plain"><p id="bw" class="sm" role="status"></p><div class="row"><button class="btn" data-act="close">Cancel</button><button class="btn go" data-act="yes" disabled>Bring it back</button></div>', {
      label: 'Bring back a backup', on: async (a, x, close) => { if (a === 'yes' && got) { const core = await TR.store.restore(got, S); close(); app.take(core); U.toast('Your progress is back.'); } }
    });
    const box = U.$('#bk'), say = U.$('#bw'), yes = U.$('.sheet [data-act=yes]'), look = t => { got = TR.store.readBackup(t); yes.disabled = !got.ok; say.textContent = got.ok ? `This backup has ${got.core.rounds} rounds and ${got.rows.length} puzzles. On this device: ${S.rounds} rounds. The map will be the one from the backup; puzzles are joined.` : got.why; if (!got.ok) got = null; };
    box.oninput = () => look(box.value); U.$('#bf').onchange = async e => { const f = e.target.files[0]; if (f) look(await f.text()); };
  };
  /** Test tool: any puzzle at any level. */
  /** Test tool: every type that is open in this build, the ones not met first. */
  Y.places = function (S) {
    const list = TR.registry.filter(t => !t.case && t.status === 'live').map(t => ({ t, n: S.places[t.place] ? S.places[t.place].n : 0 })).sort((a, b) => (a.n > 0) - (b.n > 0));
    U.sheet(`<h2>Try any place</h2><p class="sm mute">New ones first. A new place starts with one easy puzzle that shows how it works.</p><div class="cards">${list.map(x => `<button class="card-btn" data-act="p" data-id="${x.t.id}">${esc(TR.places[x.t.place].name)}<small class="mute"> · ${x.n ? 'height ' + S.places[x.t.place].gauge : 'new'}</small></button>`).join('')}</div><button class="btn" data-act="close">Close</button>`, { label: 'Try any place', on: (a, b, close) => { if (a === 'p') { close(); TR.flow.stay(b.dataset.id); } } });
  };
  Y.open = function () {
    const live = TR.registry, name = t => TR.places[t.place].name;
    U.sheet(`<h2>Open any puzzle</h2><p class="sm mute">It moves nothing.</p><div class="cards">${live.map(t => `<button class="card-btn" data-act="t" data-id="${t.id}">${esc(name(t))}</button>`).join('')}</div><button class="btn" data-act="close">Close</button>`, {
      label: 'Open any puzzle', on: (a, b, close, el) => {
        if (a === 't') { const p = TR.places[TR.type(b.dataset.id).place]; U.$('.cards', el).innerHTML = p.ideas.map(i => `<button class="card-btn" data-act="i" data-id="${b.dataset.id}" data-idea="${esc(i.id)}">${esc(i.id)}<small class="mute"> · ${i.lv.join('–')}</small></button>`).join('') + Object.keys(p.script).concat('controls').map(k => `<button class="card-btn" data-act="s" data-id="${b.dataset.id}" data-idea="${k}">script: ${k}</button>`).join(''); }
        if (a === 'i') { const i = TR.places[TR.type(b.dataset.id).place].ideas.find(x => x.id === b.dataset.idea); U.$('.cards', el).innerHTML = Array.from({ length: i.lv[1] - i.lv[0] + 1 }, (_, k) => i.lv[0] + k).map(l => `<button class="card-btn" data-act="l" data-id="${b.dataset.id}" data-idea="${esc(i.id)}" data-l="${l}">Level ${l}</button>`).join(''); }
        if (a === 'l') { const it = TR.make(b.dataset.id, b.dataset.idea, +b.dataset.l, Math.floor(Math.random() * 2 ** 31)); close(); if (it) TR.flow.sent(it.recipe); else U.toast('No puzzle came out. Try another level.'); }
        if (a === 's') { close(); TR.flow.sent(TR.scripted(b.dataset.id, b.dataset.idea).recipe); }
      }
    });
  };
})();
