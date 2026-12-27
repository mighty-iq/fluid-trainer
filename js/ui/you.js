/* The tab "You": what is there so far, settings, backup, about, and the tools of the test build. */
(function () {
  'use strict';
  const TR = globalThis.TR, U = TR.ui, esc = TR.esc, Y = TR.you = {};
  const seg = (name, now, list) => `<span class="seg">${list.map(([v, t]) => `<button data-set="${name}" data-v="${v}" aria-pressed="${String(now) === String(v)}">${t}</button>`).join('')}</span>`;
  Y.html = function (S) {
    const lit = TR.map.hills(S).length, mine = TR.pool.mine(S) || [], best = TR.climb.best(S), guests = Object.keys(S.visitors.done).filter(id => TR.places[id] && !S.visitors.done[id].test).sort((a, b) => S.visitors.done[a].round - S.visitors.done[b].round), named = Object.entries(S.lines).filter(([, l]) => l.named), s = S.settings;
    return `<h1>You</h1>
      <div class="facts"><div><b>${S.rounds}</b>rounds</div><div><b>${lit}</b>${lit === 1 ? 'place' : 'places'}</div><div><b>${named.length}</b>${named.length === 1 ? 'line' : 'lines'}</div></div>
      ${mine.length ? `<div><h3>So far</h3><ul class="mine">${mine.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>` : ''}
      <div><h3>This week</h3><div class="set"><div class="goal-box"><span class="seg" role="group" aria-label="Rounds a week">${[[null, 'No goal'], [6, '6'], [12, '12'], [24, '24']].map(([v, t]) => `<button data-goal="${v || 0}" aria-pressed="${S.goal === v}"${v ? ` aria-label="${v} rounds a week"` : ''}>${t}</button>`).join('')}</span>${S.goal ? `<div>${TR.goal.line(S)}</div>` : ''}<p class="sm mute">${S.goal ? `${S.goal} rounds a week: <span data-len="${S.goal}">${TR.goal.time(TR.goal.week(S.goal))}</span>. It starts afresh every Monday.` : 'Rounds a week, if you like to have a number.'}</p></div></div></div>
      ${guests.length ? `<div><h3>Your visitors</h3><div class="guests">${guests.map(id => { const v = S.visitors.done[id], p = TR.places[id]; return `<button class="guest" data-guest="${id}">${p.cover ? p.cover() : ''}${esc(p.name)}<small>${TR.sum(v.marks)} of ${v.of}</small></button>`; }).join('')}</div></div>` : ''}
      ${best && best.right > 2 ? `<div><h3>Climb</h3><p>Your highest: <b>${best.right} of ${TR.params.climb.puzzles}</b>, on Climb ${best.week}.</p></div>` : ''}
      ${named.length ? `<div><h3>Your lines</h3><div class="set">${named.map(([k, l]) => `<button class="act" data-line="${k}">${esc(l.named.name)}<small>${Object.keys(l.found).length + Object.keys(l.stops).length} places${l.yours ? ' · yours' : ''}</small></button>`).join('')}</div></div>` : ''}
      ${less(S)}<div><h3>Settings</h3><div class="set">
        <div class="opt"><span>Look</span>${seg('look', s.look, [['auto', 'Auto'], ['light', 'Paper'], ['dark', 'Night']])}</div>
        <div class="opt"><span>Text size</span>${seg('text', s.text, [[100, 'A'], [115, 'A+'], [130, 'A++']])}</div>
        <div class="opt"><span>Sound</span>${seg('sound', s.sound, [[true, 'On'], [false, 'Off']])}</div>
        <div class="opt"><span>Movement</span>${seg('calm', !!s.calm, [[false, 'Full'], [true, 'Calm']])}</div>
        <div class="opt"><span>Main button</span>${seg('left', !!s.left, [[true, 'Left'], [false, 'Right']])}</div>
        <div class="opt"><span>Without sight<small>Only puzzles a screen reader can read out in full</small></span>${seg('unseen', !!s.unseen, [[true, 'On'], [false, 'Off']])}</div></div></div>
      <div><h3>Your progress</h3><div class="set">
        <button class="act" data-you="copy">Copy a backup<small>Everything is on this device only. Keep the text somewhere safe.</small></button>
        <button class="act" data-you="file">Save a backup file</button>
        <button class="act" data-you="restore">Bring back a backup</button>
        <button class="act" data-you="pool">Share your results<small>A file without a name. You see all of it first.</small></button>
        <button class="act" data-you="wipe">Delete everything</button></div></div>
      <div><h3>${esc(TR.brand.name)} as an app</h3><div class="set"><button class="act" data-in="page">On the home screen<small>${TR.install.line()}</small></button></div></div>
      <div><h3>Playtest</h3><div class="set">
        <div class="opt"><span>Test tools<small>Notes, ratings, any puzzle at any level</small></span>${seg('playtest', s.playtest, [[true, 'On'], [false, 'Off']])}</div>
        ${s.playtest ? `<button class="act" data-you="report"><b>Send the playtest report</b><small>Your ratings and notes, how you played, this device. Saved to this page if it can, otherwise copied.</small></button><button class="act" data-you="copyreport">Copy the playtest report</button><button class="act" data-you="kit">Test tools<small>Any puzzle, lesson, visitor or scene; days and rounds ahead. Now ${S.dayShift || 0} days ahead</small></button>` : ''}</div></div>
      <div><h3>About</h3><div class="set"><button class="act" data-you="about">About ${esc(TR.brand.name)}<small>What it is, how to train with it, how it was made</small></button></div><p>Built by the Chimera community on Discord: <a href="${TR.brand.chimera}" target="_blank" rel="noopener">discord.gg/chmr</a></p></div>`;
  };
  /** What the player asked to have fewer of, each with the way back. A number is a kind, from an older save: it stands for the types of it that were met. */
  const less = S => {
    const list = Object.keys(S.fewer || {}).map(k => [k, S.open.map(TR.type).filter(t => t && TR.places[t.place] && (t.id === k || String(t.kind) === k)).map(t => TR.nameOf(t.place))]).filter(x => x[1].length), and = l => l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' and ' + l[l.length - 1];
    return list.length ? `<div><h3>Fewer of these</h3><div class="set">${list.map(([k, names]) => `<div class="opt less"><span>You asked for fewer of ${esc(and(names))}</span><button class="btn" data-more="${esc(k)}" aria-label="As usual again: ${esc(and(names))}">As usual again</button></div>`).join('')}</div></div>` : '';
  };
  Y.click = async function (e, S, app) {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.more) { TR.composer.asUsual(S, d.more); app.save(); app.go('you', true); return U.toast('They come as usual again.'); }
    if (d.set) { const v = d.v === 'true' ? true : d.v === 'false' ? false : /^\d+$/.test(d.v) ? +d.v : d.v; S.settings[d.set] = v; if (d.set === 'playtest') S.settings.playtestChosen = true; app.save(); app.apply(); return app.go('you', true); }
    if (d.line) { S.shownLine = d.line; app.save(); return app.go('map'); }
    if (d.you === 'copy') return U.give(await TR.store.backup(S), 'Backup copied.');
    if (d.you === 'file') { if (!(await U.file(TR.brand.file + '-backup.json', await TR.store.backup(S)))) U.give(await TR.store.backup(S), 'This page can’t save files. Backup copied instead.'); return; }
    if (d.you === 'restore') return Y.restore(S, app);
    if (d.you === 'report') return TR.playtest.send(S);
    if (d.you === 'copyreport') return U.give(JSON.stringify(await TR.playtest.report(S)), 'Playtest report copied.');
    if (d.goal !== undefined) { S.goal = +d.goal || null; app.save(); return app.go('you', true); }
    if (d.guest) { const root = U.$('#app'); return TR.visitorShow(root, S, d.guest, () => app.go('you')); }
    if (d.you === 'about') return TR.showAbout(U.$('#app'), () => app.go('you')); if (d.you === 'pool') return Y.pool(S); if (d.you === 'kit') return TR.playtest.tools(S, app);
    if (d.you === 'wipe') return U.sheet('<h2>Delete everything?</h2><p>Your map, your lines and every answer on this device. This can’t be undone. Save a backup first if you may want it back.</p><div class="row"><button class="btn" data-act="close" data-first>Keep it</button><button class="btn" data-act="yes" style="border-color:var(--bad);color:var(--bad)">Delete</button></div>', { label: 'Delete everything', on: async (a, x, close) => { if (a === 'yes') { const next = await TR.store.wipe(); close(); app.fresh(next); } } });
  };
  /** What needs the log: how long this player's rounds take. */
  Y.later = async function (S, root) { if (!S.goal) return; const len = TR.goal.round(await TR.store.rows()), n = U.$('[data-len]', root); if (n && len) n.textContent = TR.goal.time(+n.dataset.len * len); };
  /** The pool file: what is in it, one question, then the whole text to read before it is copied or saved. */
  Y.pool = function (S) {
    let text = '';
    U.sheet(`<h2>Share your results</h2><p>One file with how many puzzles you solved, of which kind. No name, no dates. Many of them together say more than one.</p><p class="sm"><b>Only if you’re 18 or older.</b></p><div class="opt"><span>Did an AI or somebody else help you?</span><span class="seg"><button data-act="ai" data-v="0" aria-pressed="false" data-first>No</button><button data-act="ai" data-v="1" aria-pressed="false">Yes</button></span></div><div class="pool-text" hidden><label class="sm" for="pt">This is all of it</label><textarea id="pt" rows="6" readonly></textarea></div><p class="sm" id="pn" role="status"></p><div class="row"><button class="btn" data-act="copy" disabled>Copy it</button><button class="btn go" data-act="file" disabled>Save the file</button></div><p class="sm">Post it here: <a href="${TR.brand.chimera}" target="_blank" rel="noopener">Chimera on Discord</a></p><button class="btn" data-act="close">Close</button>`, {
      label: 'Share your results', on: async (a, b, close, el) => {
        if (a === 'ai') {
          for (const x of U.$$('[data-act=ai]', el)) x.setAttribute('aria-pressed', x === b); text = await TR.pool.make(S, await TR.store.rows(), await TR.store.events(), { ai: b.dataset.v === '1' }) || '';
          U.$('.pool-text', el).hidden = !text; U.$('#pt', el).value = text; U.$('#pn', el).textContent = text ? '' : 'Nothing to share yet. Play some rounds first.'; for (const x of U.$$('[data-act=copy],[data-act=file]', el)) x.disabled = !text; return;
        }
        if (a === 'copy') return U.give(text, 'Copied. Paste it in Discord.'); if (a === 'file' && !(await U.file(TR.brand.file + '-results.json', text))) U.give(text, 'This page can’t save files. Copied instead.');
      }
    });
  };
  Y.restore = function (S, app) {
    let got = null;
    U.sheet('<h2>Bring back a backup</h2><p class="sm">Paste the text, or choose the file.</p><textarea id="bk" rows="5" data-first></textarea><input type="file" id="bf" accept=".json,application/json,text/plain"><p id="bw" class="sm" role="status"></p><div class="row"><button class="btn" data-act="close">Cancel</button><button class="btn go" data-act="yes" disabled>Bring it back</button></div>', {
      label: 'Bring back a backup', on: async (a, x, close) => { if (a === 'yes' && got) { const core = await TR.store.restore(got, S); close(); app.take(core); U.toast('Your progress is back.'); } }
    });
    const box = U.$('#bk'), say = U.$('#bw'), yes = U.$('.sheet [data-act=yes]'), look = t => { got = TR.store.readBackup(t); yes.disabled = !got.ok; say.textContent = got.ok ? `This backup has ${got.core.rounds} rounds and ${got.rows.length} puzzles.${TR.store.out ? '' : ` On this device: ${S.rounds} rounds.`} The map will be the one from the backup; puzzles are joined, and what is met only once stays met.` : got.why; if (!got.ok) got = null; };
    box.oninput = () => look(box.value); U.$('#bf').onchange = async e => { const f = e.target.files[0]; if (f) look(await f.text()); };
  };
  /** Test tool: every type that is open in this build, the ones not met first. */
  Y.places = function (S) {
    const list = TR.registry.filter(t => !t.case && t.status === 'live' && TR.places[t.place] && !TR.measure.closed(S, t.kind)).map(t => ({ t, n: S.places[t.place] ? S.places[t.place].n : 0 })).sort((a, b) => (a.n > 0) - (b.n > 0));
    U.sheet(`<h2>Try any place</h2><p class="sm mute">New ones first. A new place starts with one easy puzzle that shows how it works.</p><div class="cards">${list.map(x => `<button class="card-btn" data-act="p" data-id="${x.t.id}">${esc(TR.nameOf(x.t.place))}<small class="mute"> · ${x.n ? 'height ' + S.places[x.t.place].gauge : 'new'}</small></button>`).join('')}</div><button class="btn" data-act="close">Close</button>`, { label: 'Try any place', on: (a, b, close) => { if (a === 'p') { close(); TR.flow.stay(b.dataset.id); } } });
  };
  /** Test tool: any puzzle at any level. */
  Y.open = function (S) {
    const live = TR.registry.filter(t => TR.places[t.place] && (t.case || !TR.measure.closed(S, t.kind))), name = t => TR.nameOf(t.place);
    U.sheet(`<h2>Open any puzzle</h2><p class="sm mute">It moves nothing.</p><div class="cards">${live.map(t => `<button class="card-btn" data-act="t" data-id="${t.id}">${esc(name(t))}</button>`).join('')}</div><button class="btn" data-act="close">Close</button>`, {
      label: 'Open any puzzle', on: (a, b, close, el) => {
        if (a === 't') { const p = TR.places[TR.type(b.dataset.id).place]; U.$('.cards', el).innerHTML = TR.trained(p.id).map(i => `<button class="card-btn" data-act="i" data-id="${b.dataset.id}" data-idea="${esc(i.id)}">${esc(i.id)}<small class="mute"> · ${i.lv.join('–')}</small></button>`).join('') + Object.keys(p.script).filter(k => TR.measure.free({ place: p.id, idea: '_' + k })).concat('controls').map(k => `<button class="card-btn" data-act="s" data-id="${b.dataset.id}" data-idea="${k}">script: ${k}</button>`).join(''); }
        if (a === 'i') { const i = TR.places[TR.type(b.dataset.id).place].ideas.find(x => x.id === b.dataset.idea); U.$('.cards', el).innerHTML = Array.from({ length: i.lv[1] - i.lv[0] + 1 }, (_, k) => i.lv[0] + k).map(l => `<button class="card-btn" data-act="l" data-id="${b.dataset.id}" data-idea="${esc(i.id)}" data-l="${l}">Level ${l}</button>`).join(''); }
        if (a === 'l') { const it = TR.make(b.dataset.id, b.dataset.idea, +b.dataset.l, Math.floor(Math.random() * 2 ** 31)); close(); if (it) TR.flow.sent(it.recipe); else U.toast('No puzzle came out. Try another level.'); }
        if (a === 's') { close(); TR.flow.sent(TR.scripted(b.dataset.id, b.dataset.idea).recipe); }
      }
    });
  };
})();
