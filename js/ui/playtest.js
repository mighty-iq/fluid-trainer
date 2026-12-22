/* Playtest mode: three taps after a round, a note on every screen, one report. It is on in test builds and stays on this device until the player sends the report. */
(function () {
  'use strict';
  const TR = globalThis.TR, U = TR.ui, esc = TR.esc, T = TR.playtest = { errors: [], frames: null };
  addEventListener('error', e => T.errors.push(String(e.message).slice(0, 200) + ' @' + (e.lineno || '')));
  addEventListener('unhandledrejection', e => T.errors.push('promise: ' + String(e.reason && e.reason.message || e.reason).slice(0, 200)));
  T.state = S => S.pt || (S.pt = { notes: [], rated: [] });
  /** How even the frames are: 90 of them, measured once per visit while nothing else runs. */
  T.measure = () => { const t = []; const f = x => { t.push(x); if (t.length < 91) requestAnimationFrame(f); else { const d = t.slice(1).map((v, i) => v - t[i]).sort((a, b) => a - b); T.frames = { middle: +d[45].toFixed(1), worst: +d[89].toFixed(1) }; } }; requestAnimationFrame(f); };
  /** Comes by itself once after every round; one tap closes it. `then` runs when it is gone. */
  T.rate = function (S, round, types, save, then) {
    const rows = ['The round'].concat(types.map(t => TR.places[t.split('.')[0]].name)), ids = ['round'].concat(types), got = ids.map(() => ({}));
    const seg = (i, q) => `<div class="t"><span>${q[1]}</span><span class="seg">${[1, 2, 3, 4, 5].map(n => `<button data-act="r" data-i="${i}" data-q="${q[0]}" data-n="${n}" aria-pressed="false" aria-label="${q[1]} ${n} of 5">${n}</button>`).join('')}</span></div>`;
    const block = (n, i) => `<div class="taps">${n ? `<b>${esc(n)}</b>` : ''}${[['fun', 'Fun'], ['clear', 'Clear'], ['hard', 'Hard']].map(q => seg(i, q)).join('')}</div>`;
    U.sheet(`<h2>How was round ${round}?</h2><p class="sm mute">1 is not at all, 5 is very much. Only in test builds.</p>${block('', 0)}<details class="each"><summary>Puzzle by puzzle</summary>${rows.slice(1).map((n, i) => block(n, i + 1)).join('')}</details><div class="row"><button class="btn" data-act="close">Skip</button><button class="btn go" data-act="ok">Done</button></div>`, {
      label: 'Rate the round', onClose: then, on: (act, b, close) => {
        if (act === 'r') { got[+b.dataset.i][b.dataset.q] = +b.dataset.n; for (const x of b.parentNode.children) x.setAttribute('aria-pressed', x === b); return; }
        const r = Object.fromEntries(ids.map((id, i) => [id, got[i]]).filter(([, g]) => Object.keys(g).length)); if (Object.keys(r).length) { T.state(S).rated.push({ round, r }); save(); T.send(S, true); } close();
      }
    });
  };
  T.note = function (S, where, save) {
    U.sheet(`<h2>A note about this screen</h2><textarea rows="4" id="nt" data-first placeholder="What did you think just now?"></textarea><div class="row"><button class="btn" data-act="close">Cancel</button><button class="btn go" data-act="ok">Keep the note</button></div>`, { label: 'Note', on: (act, b, close, el) => { const t = U.$('#nt', el).value.trim(); if (t) { T.state(S).notes.push({ at: where, t, time: new Date().toISOString() }); save(); U.toast('Kept. It goes into the playtest report.'); } close(); } });
  };
  T.report = async function (S) {
    const rows = await TR.store.rows(), v = U.view(), p = T.state(S), by = {};
    for (const r of rows) { const b = by[r.type] || (by[r.type] = { n: 0, first: 0, second: 0, skipped: 0, secs: [], levels: [] }); b.n++; if (r.first) b.first++; if (r.second) b.second++; if (r.skipped) b.skipped++; b.secs.push(Math.round(r.ms / 1000)); b.levels.push(r.level); }
    for (const k in by) { by[k].secs = TR.med(by[k].secs); by[k].levels = Math.min(...by[k].levels) + '-' + Math.max(...by[k].levels); }
    return {
      format: 'playtest', app: TR.version, made: new Date().toISOString(), rounds: S.rounds, puzzles: S.puzzles, level: S.level && +S.level.G.toFixed(2), intro: S.intro, open: S.now && S.now.step ? S.now.step.type : null,
      device: { ua: navigator.userAgent, screen: [screen.width, screen.height], view: [v.w, v.h], dpr: devicePixelRatio, touch: navigator.maxTouchPoints, dark: matchMedia('(prefers-color-scheme: dark)').matches, text: S.settings.text, look: S.settings.look, saved: TR.store.persistent, frames: T.frames },
      ratings: p.rated, notes: p.notes, errors: T.errors.slice(-20), types: by, lines: Object.fromEntries(Object.entries(S.lines).map(([k, l]) => [k, { found: Object.keys(l.found), named: l.named && l.named.name, stops: Object.keys(l.stops) }])),
      log: S.debug || [], last: rows.slice(-60).map(r => [r.round, r.recipe, r.first === null ? 'skip' : r.first ? 1 : 0, r.second === null ? '' : r.second ? 1 : 0, r.end, Math.round(r.ms / 1000), r.first === false ? r.answer : undefined])
    };
  };
  /** Sends the report to the page's own database when this is the private test page, and always offers to copy it. */
  T.send = async function (S, quiet) {
    const rep = await T.report(S); let stored = false;
    try { const c = globalThis.claude, db = c && c.use ? await Promise.race([c.use('db'), U.wait(quiet ? 1500 : 6000)]) : null; if (db) { await db.doc('reports/' + S.fileCode).set(JSON.parse(JSON.stringify(rep))); stored = true; } } catch (e) { /* the copy below still works */ }
    if (quiet) return stored;
    if (stored) U.toast('The report is saved on this page. You can just say “done”.'); else await U.give(JSON.stringify(rep), 'Playtest report copied.');
    return stored;
  };
})();
