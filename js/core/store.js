/* The save: a small core that is rewritten, and rows and events that are only added. IndexedDB; without it everything stays in memory and the app says so. */
(function () {
  'use strict';
  const TR = globalThis.TR, VERSION = 2, DB = 'tr-save';      // 2: the draw, the sealed puzzles and the visitors. An older build must not open such a save: it knows no closed kinds and would deal them
  /* What is owed: a core, rows and events stay in `mem` until the transaction that writes them has COMPLETED. due: the core has to be written · clear: everything else goes first (Delete everything) · force: this one counts, whatever lies there (that, and a backup) · before: kept for one undo */
  const owed = core => ({ core, due: false, clear: false, force: false, before: undefined, rows: new Map(), events: new Map() });
  let db = null, joining = null, mem = owed(null), queue = Promise.resolve(), worked = false, stale = false, base = null, sent = [], failed = 0, timer = 0;      // base: whose core this window last read or wrote, and its rev · sent: cores whose writing failed; one of them may have arrived all the same
  /* persistent: what is played now is kept · lost: it was, and writing has stopped working · out: this window writes nothing any more: 'newer' (a newer version has saved), 'changed' (another window has started anew or brought back a backup), 'damaged' (the save can't be opened) */
  const S = TR.store = { persistent: false, lost: false, out: null, onConflict: null, onOut: null, onLost: null };

  const id = () => {
    const a = new Uint8Array(9);
    (globalThis.crypto || { getRandomValues: x => { for (let i = 0; i < x.length; i++) x[i] = Math.floor(Math.random() * 256); } }).getRandomValues(a);
    return [...a].map(x => 'abcdefghijkmnpqrstuvwxyz23456789'[x % 32]).join('');
  };
  S.newId = id;
  /* The nine kinds that are met once, in a fixed list: also the ones a build doesn't have yet. */
  const VISITORS = ['vbang', 'vcases', 'vcontrol', 'vcopy', 'vgames', 'vgrain', 'vkin', 'vpuppet', 'vtongues'];
  const move = () => ({ step: 0, n: 0, cue: null, last: [], miss: [], silent: 0, since: 0, own: null, look: null, gap: 0 });      // step: 0 not shown, 1 cued, 2 asked after, 3 silent (js/engine/moves.js)

  /** A new player. Every one-time draw is made here, never on installing. */
  S.fresh = function () {
    const r = TR.rng(id());
    return {
      v: VERSION, rev: 0, player: id(), fileCode: id(), created: new Date().toISOString(), app: TR.version,
      settings: { look: 'auto', text: 100, sound: true, pace: 'normal', playtest: !!(TR.brand && TR.brand.test), left: false, unseen: false },
      draws: { kinds: r.shuffle([0, 1, 2, 3, 4, 5]), seed: r.int(2 ** 31), visitors: r.shuffle(VISITORS) },      // kinds: places in params.draw.list, the first three are the early ones
      intro: 0, round: 0, rounds: 0, puzzles: 0, more: 0, restored: 0, level: TR.level ? TR.level.start() : null,
      open: [], places: {}, sinceNew: 0, born: {}, lines: {}, rematch: [], wall: null, skips: {}, fewer: {}, often: { later: [], fits: [] }, log: [], moves: { fits: move(), settle: move(), else: move() }, lessons: [], helped: {},
      goal: null, week: { id: null, rounds: 0 }, sealed: { on: !!(TR.brand && TR.brand.draw), band: null, level: null, order: {}, done: {}, last: 0, seenPage: false, opened: {}, shown: {} },
      visitors: { done: {}, now: null, last: 0, notToday: null }, pieces: {}, partner: { idea: null, story: null, start: 0, last: 0, at: 0, told: 0 }, climb: null, climbs: [], stuck: { on: null, past: [], quiet: {}, tries: {} }, still: { line: [], now: [0, 0, 0, 0, 0, 0], seq: [], on: null, was: null, said: null }, poolCode: id(),
      plan: null, now: null, seen: {}, told: {}, daily: {}, visit: { at: 0, rounds: 0, n: 0, past: [], lesson: false, visitor: false, stay: {} }, caseDay: { day: null, n: 0 }, casesMet: {}, made: { machines: [], worlds: [] }
    };
  };
  const kind = x => x === null || x === undefined ? 'none' : Array.isArray(x) ? 'list' : typeof x;
  /** A field of the wrong sort (a text where a list belongs, null where a number belongs) gets the value of a new save. What isn't there stays that way: the lines below fill it. */
  const mend = (x, f) => {
    const k = kind(f); if (x === undefined || k === 'none') return x; if (kind(x) !== k || k === 'number' && !Number.isFinite(x)) return TR.clone(f);
    if (k === 'object') for (const n in f) if (x[n] !== undefined) x[n] = mend(x[n], f[n]); return x;
  };
  /** Field by field. A healthy save comes out as it went in (tests/saves.test.mjs). */
  function repair(core, f) {
    if (typeof core.v !== 'number') core.v = core.sealed === undefined ? 1 : VERSION; if (typeof core.player !== 'string' || !core.player) core.player = f.player;
    if (kind(core.places) === 'object') for (const p of Object.values(core.places)) if (kind(p) === 'object' && p.held > p.gauge) p.gauge = p.held;      // older versions let a hill sink below what is kept for good
    if (core.seen !== undefined && kind(core.seen) !== 'object') core.seen = { welcome: 1 };      // this player has been here before
    const cut = core.sealed !== undefined && (kind(core.sealed) !== 'object' || core.sealed.on !== undefined && typeof core.sealed.on !== 'boolean');      // whether this player is in the draw is no longer known
    if (kind(core.level) === 'object' && core.level.tries !== undefined && !Number.isFinite(core.level.tries)) core.level.tries = 0;      // the start is not played twice
    for (const k in f) if (k !== 'v' && k !== 'player') core[k] = mend(core[k], f[k]);
    for (const [k, t] of [['active', 'list'], ['quick', 'list'], ['debug', 'list'], ['recent', 'list'], ['later', 'list'], ['woke', 'object']]) if (core[k] !== undefined && kind(core[k]) !== t) delete core[k];      // made when they are needed
    for (const l of Object.values(core.sealed && core.sealed.order || {})) if (Array.isArray(l)) { const gone = l.map((_, i) => i).filter(i => !l.includes(i)); l.forEach((x, i) => { if (!Number.isInteger(x)) l[i] = gone.shift(); }); }      // an order holds every number once: the one that is gone is known
    if (core.rounds > 0 && core.seen && !core.seen.welcome) core.seen.welcome = 1;
    if (core.draws && core.draws.kinds && core.draws.kinds.slice().sort().join() !== '0,1,2,3,4,5') core.draws.kinds = f.draws.kinds;
    const each = (o, t) => { for (const k in o || {}) if (kind(o[k]) !== 'object') delete o[k]; else mend(o[k], t); };
    each(core.places, { n: 0, hist: [], held: 0, gauge: 0, met: {} }); each(core.lines, { found: {}, stops: {}, chances: [] });
    for (const [k, t] of [['open', 'string'], ['rematch', 'object'], ['lessons', 'object']]) if (core[k]) core[k] = core[k].filter(x => kind(x) === t);
    for (const k of ['plan', 'now', 'side', 'card', 'tally', 'wall', 'climb']) if (core[k] !== undefined && core[k] !== null && kind(core[k]) !== 'object') core[k] = null;
    const L = core.level, sound = x => Array.isArray(x) && x.every(Number.isFinite); if (L) { if (L.guess && !L.guess.every(sound)) delete L.guess; for (const o of [L.K, L.W]) for (const k in o || {}) if (!sound(o[k])) delete o[k]; }      // js/engine/level.js makes the guesses anew from G
    const p = core.plan; if (p && !(['slots', 'items', 'types', 'kinds'].every(k => Array.isArray(p[k])) && Number.isFinite(p.i))) core.plan = null;
    if (!core.plan && core.now && !['intro', 'visitor'].includes(core.now.mode)) core.now = null;      // what lay open in a round can't go on without its plan
    return cut;
  }
  /** Old saves are brought up to date here, and what is damaged in one is put right as far as it goes. { newer: true } for a save of a newer version, null for something that is no save: both are left alone. */
  S.migrate = function (core) {
    if (kind(core) !== 'object' || kind(core.places) !== 'object' && typeof core.player !== 'string' && kind(core.level) !== 'object') return null;
    if (core.v > VERSION) return { newer: true };
    const f = S.fresh(), cut = repair(core, f), old = core.v < 2, before = core.sealed === undefined;
    if (core.often === undefined && core.still) core.still.line = [];      // older saves kept another number in these lines: the look at the whole level begins anew
    for (const k in f) if (core[k] === undefined) core[k] = f[k];
    for (const k of ['draws', 'visit', 'sealed', 'visitors', 'partner', 'stuck', 'still', 'week', 'caseDay', 'moves', 'made']) for (const x in f[k]) if (core[k][x] === undefined) core[k][x] = f[k][x];
    for (const k in core.moves) { const m = core.moves[k] = Object.assign(move(), core.moves[k]); if (before && m.step === 4) m.step = 3; if (!Array.isArray(m.last) || before) m.last = []; }
    if (old) {      // somebody who passed the two puzzles that used to open a lesson has never seen it: they get it, like everybody
      const order = TR.params.moves.order; core.lessons = core.lessons.filter((l, i) => { const m = l.move || order[i]; if (!l.known) return true; if (core.moves[m]) core.moves[m] = move(); return false; });
      if (core.stuck.on && core.stuck.on.said === false) core.stuck.on = null;
    }
    if ((before || cut) && (core.round >= TR.params.draw.early_from_round || core.open.some(t => { const x = TR.type(t); return x && TR.params.draw.list.includes(x.kind); }))) core.sealed.on = false;      // the draw is for players from the start on: not for somebody who has practised one of the six kinds, or is past the rounds in which the first of them come
    for (const k in core.skips) if (/^\d+$/.test(k)) delete core.skips[k];      // skips used to be counted per kind; "Not now" is counted per type
    for (const k of ['met', 'lit', 'next', 'hardSaid']) delete core[k]; for (const p of Object.values(core.places)) delete p.skips;      // nobody reads them
    core.settings = Object.assign(f.settings, core.settings); if (!(TR.brand && TR.brand.test) && !core.settings.playtestChosen) core.settings.playtest = false;      // a save from a test build: there the playtest was on by itself. Outside of test builds it is on only for who has switched it on
    core.v = VERSION;
    return core;
  };

  /** The save without what lay open: for the app, if it can't show the whole. Nothing that counted goes. */
  S.bare = core => { for (const k of ['plan', 'now', 'side', 'card', 'tally', 'here']) core[k] = null; return core; };

  /* ---------- the database ---------- */
  const req = r => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
  const open = () => new Promise((ok, no) => {
    let q, late = false; try { q = globalThis.indexedDB.open(DB, 1); } catch (e) { return no(e); } const give = e => { late = true; no(e); };
    q.onupgradeneeded = () => { const d = q.result; d.createObjectStore('kv'); d.createObjectStore('rows', { keyPath: 'id' }); d.createObjectStore('events', { keyPath: 'id' }); };
    q.onsuccess = () => { if (late) q.result.close(); else ok(q.result); }; q.onerror = () => no(q.error); q.onblocked = () => give(new Error('blocked'));
    setTimeout(() => give(new Error('storage does not answer')), 4000);
  });
  const drop = () => { const d = db; db = null; if (d) try { d.close(); } catch (e) { /* it was gone already */ } };
  /** A connection. The browser may take it away at any time (a phone does it to a page in the background): then the next write opens a new one. */
  const connect = () => joining = joining || open().then(d => { db = d; d.onversionchange = () => { if (db === d) drop(); else d.close(); }; d.onclose = () => { if (db === d) db = null; }; joining = null; }, e => { joining = null; throw e; });
  const newer = e => !!e && e.name === 'VersionError';      // the database itself is of a newer version
  const later = job => (queue = queue.then(job, job).catch(() => {}));

  /** This window stops writing, for good or until a backup is brought back or everything is deleted in it. */
  S.halt = why => { S.out = why; S.persistent = false; S.lost = false; clearTimeout(timer); };
  const stop = why => { if (S.out) return; S.halt(why); drop(); if (S.onOut) S.onOut(why); };
  /** One transaction for all that is owed. It looks first at what lies there: a newer version's save and another player's are never written over. → null, or why this window's core was not written */
  const write = () => new Promise((ok, no) => {
    const m = mem, core = m.due ? m.core : null, rows = [...m.rows.values()], events = [...m.events.values()], t = db.transaction(['kv', 'rows', 'events'], 'readwrite'), kv = t.objectStore('kv'); let told = null;
    const halt = e => { clearTimeout(end); try { t.abort(); } catch (x) { /* it is over already */ } no(e || new Error('not written')); }, end = setTimeout(() => halt(new Error('storage does not answer')), 6000 + 5 * (rows.length + events.length));
    t.onabort = t.onerror = () => halt(t.error);
    t.oncomplete = () => {
      clearTimeout(end); if (told === 'newer' || told === 'changed') return ok(told);
      for (const [l, o] of [[rows, m.rows], [events, m.events]]) for (const x of l) if (o.get(x.id) === x) o.delete(x.id);
      if (told) m.due = false; else if (core) { base = { player: core.player, rev: core.rev }; if (m.core === core) m.due = false; } m.clear = m.force = false; m.before = undefined; sent = []; ok(told);
    };
    kv.get('core').onsuccess = e => {
      try {
        const old = e.target.result; if (old && old.v > VERSION) { told = 'newer'; return; } if (old && !m.force && !TR.same(old.player, (base || m.core).player)) { told = 'changed'; return; }
        if (m.clear) for (const x of ['kv', 'rows', 'events']) t.objectStore(x).clear(); if (m.before !== undefined) kv.put(m.before, 'before-restore');
        for (const x of rows) t.objectStore('rows').put(x); for (const x of events) t.objectStore('events').put(x); if (!core) return;
        if (old && !m.force && old.rev > (base ? base.rev : -1) && !sent.some(x => x.rev === old.rev && TR.same(x, old))) { told = 'conflict'; return; }
        if (old && old.rev >= core.rev) core.rev = old.rev + 1;      // only with force: every other window has to see that something newer lies here
        sent = sent.slice(-4).concat(core); kv.put(core, 'core');
      } catch (x) { halt(x); }
    };
  });
  /** Writes what is owed; if that fails, once more over a new connection. Then the player is told, and it is tried again with every save and every five seconds. */
  async function flush() {
    if (!worked || S.out || !(mem.due || mem.rows.size || mem.events.size) || S.lost && Date.now() - failed < 1500) return; let told = null;
    for (let go = 0; ; go++) {
      try { if (!db) await connect(); told = await write(); break; } catch (e) {
        drop(); if (newer(e)) return stop('newer'); if (!go) continue;
        failed = Date.now(); clearTimeout(timer); timer = setTimeout(() => later(flush), 5000); S.persistent = false; if (!S.lost) { S.lost = true; if (S.onLost) S.onLost(); } return;
      }
    }
    if (told === 'newer' || told === 'changed') return stop(told); clearTimeout(timer); S.persistent = true; if (S.lost) { S.lost = false; if (S.onLost) S.onLost(); }
    if (told) { stale = true; if (S.onConflict) S.onConflict(); }
  }
  /** Reads, over a new connection if the old one is gone. */
  const read = async f => { for (let go = 0; ; go++) try { if (!db) await connect(); return await req(f(db)); } catch (e) { drop(); if (go || newer(e)) throw e; } };
  const theCore = () => read(d => d.transaction('kv').objectStore('kv').get('core'));

  S.boot = async function () {
    let raw = null; try { raw = await theCore(); worked = S.persistent = true; } catch (e) { drop(); if (newer(e)) S.halt('newer'); }
    const m = raw === null || raw === undefined ? null : S.migrate(raw); if (m && m.newer) S.halt('newer'); else if (!m && raw !== null && raw !== undefined) S.halt('damaged');      // something lies there and it is no save: the app asks before anything goes
    if (worked) base = raw && typeof raw === 'object' ? { player: raw.player, rev: raw.rev } : null;
    if (db && !S.out && globalThis.navigator && navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
    const core = m && !m.newer ? m : S.fresh(); mem.core = TR.clone(core); return core;
  };
  /** What lies on the disk, as it is: for a player whose save can't be opened. */
  S.raw = () => theCore();
  /** Writes the core. If another window has written in between, nothing is written and onConflict is told; from then on nothing at all, until the newest state has been read. */
  S.save = function (core) {
    if (!core || !core.player) return queue;
    core.app = TR.version; core.rev = Math.max(core.rev || 0, base && base.rev || 0) + 1; if (stale || S.out) return queue;
    mem.core = TR.clone(core); mem.due = true; return worked ? later(flush) : Promise.resolve();
  };
  /** The newest state, after another window has written. Null if it can't be read, or isn't for this version. */
  S.reload = async () => {
    await queue; if (!worked) return mem.core; let raw = null; try { raw = await theCore(); } catch (e) { stale = false; return null; }
    const core = S.migrate(raw); if (core && core.newer) { stop('newer'); return null; } stale = false; if (core) { base = { player: raw.player, rev: raw.rev }; mem.core = TR.clone(core); } return core;
  };
  const add = store => function (x) {
    x.id = x.id || id(); x.t = x.t || new Date().toISOString(); x.app = TR.version;
    mem[store].set(x.id, x); return worked ? later(flush) : Promise.resolve();
  };
  S.addRow = add('rows'); S.addEvent = add('events');
  /** What lies on the disk and what is still owed. While writing doesn't work, nobody waits for it. */
  const all = store => async () => {
    if (!S.lost) await queue; const l = new Map(); if (worked && S.out !== 'newer' && !mem.clear) try { for (const x of await read(d => d.transaction(store).objectStore(store).getAll())) l.set(x.id, x); } catch (e) { /* the core and what is owed are still there */ }
    for (const x of mem[store].values()) l.set(x.id, x); return [...l.values()];
  };
  S.rows = all('rows'); S.events = all('events');
  S.idle = () => queue;

  /* ---------- backup ---------- */
  S.backup = async core => JSON.stringify({ format: 'tr-backup', v: VERSION, app: TR.version, made: new Date().toISOString().slice(0, 10), core: TR.clone(core), rows: await S.rows(), events: await S.events() });
  /** Reads a backup without changing anything. Returns { ok, core, rows, events, what } or { ok: false, why }. */
  S.readBackup = function (text) {
    let b; try { b = JSON.parse(text); } catch (e) { return { ok: false, why: 'This text is cut off or not a backup.' }; }
    if (!b || b.format !== 'tr-backup' || !b.core) return { ok: false, why: 'This is not a backup of this app.' };
    if (b.v > VERSION) return { ok: false, why: 'This backup comes from a newer version of the app.' };
    let core = null; try { core = S.migrate(b.core); } catch (e) { /* beyond repair */ } if (!core || core.newer) return { ok: false, why: 'This backup is damaged.' };
    const clean = list => (Array.isArray(list) ? list : []).filter(x => x && typeof x.id === 'string');
    return { ok: true, core, rows: clean(b.rows), events: clean(b.events) };
  };
  /** What is met only once stays met, whichever of the two saves knows it: sealed puzzles, each with the earlier answer, the band with its orders, visitors, solutions that were shown, ideas and stories that are kept back. The rest is the backup's. */
  function once(core, now) {
    const s = core.sealed, t = now.sealed, v = core.visitors, w = now.visitors, n = core.now, step = n && n.step, size = x => Object.values(x.done).reduce((k, l) => k + l.length, 0), first = (a, b) => !b || a && a.round <= b.round ? a : b;
    s.on = s.on && t.on; if (t.band !== null && (s.band === null || t.band !== s.band && size(t) > size(s))) Object.assign(s, { band: t.band, level: t.level, order: TR.clone(t.order) }, s.band === null ? {} : { done: {} });      // two bands: each device had chosen one by itself, and the one with more puzzles stays
    if (t.band === s.band) for (const k in t.done) {
      const a = s.done[k] || [], b = t.done[k], o = s.order[k] = s.order[k] || TR.clone(t.order[k]), of = (l, z) => l.find(x => x.n === z);
      s.done[k] = o.filter(z => of(a, z) || of(b, z)).map(z => TR.clone(first(of(a, z), of(b, z)))).sort((x, y) => x.round - y.round);
    }
    for (const k in t.opened) s.opened[k] = Math.min(t.opened[k], s.opened[k] === undefined ? t.opened[k] : s.opened[k]); s.seenPage = s.seenPage || t.seenPage; if (s.band !== null) delete s.tries;
    for (const id in w.done) { const a = v.done[id], b = w.done[id]; v.done[id] = TR.clone(!a || a.test && !b.test ? b : b.test && !a.test ? a : first(a, b)); } if (!v.now && w.now) v.now = TR.clone(w.now); if (v.now && v.done[v.now.id]) v.now = null;
    for (const k in now.told) if (/^solutions:/.test(k) && core.told[k] === undefined) core.told[k] = now.told[k];
    { const p = core.plan && core.plan.step, was = now.plan && now.plan.step, key = p && p.look !== undefined && p.pair; if (key && now.pieces[key] !== undefined && !(was && was.pair === key && was.look !== undefined)) { core.plan.step = null; if (n && n.step && n.step.pair === key) core.now = null; } }      // a kept-back idea that lay open in the backup and has been played since is dealt with
    for (const k in now.pieces) core.pieces[k] = Math.min(now.pieces[k], core.pieces[k] === undefined ? now.pieces[k] : core.pieces[k]); for (const k of ['idea', 'story']) { const o = core.partner[k]; if (o && o.next === 'new' && core.pieces[o.key] !== undefined) core.partner[k] = null; }
    if (n && (n.mode === 'visitor' && v.done[n.id] || n.mode === 'sealed' && step && step.list && (s.done[step.kind] || []).some(z => step.list[n.at] && z.n === step.list[n.at].n))) core.now = null;      // what lay open in the backup has been answered since
  }
  /** Restores a backup. Rows and events are joined by id; the state before is kept for one undo. restored: how often that has happened, for the file with the results. */
  S.restore = async function (b, now) {
    await queue;
    const core = TR.clone(b.core); core.rev = Math.max(core.rev || 0, now.rev || 0, base && base.rev || 0) + 1; core.restored = Math.max(core.restored || 0, core.player === now.player ? now.restored || 0 : 0) + 1; if (core.player === now.player) once(core, now);
    mem = Object.assign(owed(TR.clone(core)), { due: true, force: true, clear: mem.clear, before: TR.clone(now), rows: mem.rows, events: mem.events }); for (const st of ['rows', 'events']) for (const x of b[st]) mem[st].set(x.id, x);
    await now1(); return core;
  };
  /** What the player has just decided counts from here on, whatever this window had to wait for. A newer version's save is never touched. */
  const now1 = () => { if (S.out && S.out !== 'newer') { S.out = null; S.persistent = worked; } stale = false; failed = 0; return later(flush); };
  S.beforeRestore = async () => worked ? read(d => d.transaction('kv').objectStore('kv').get('before-restore')) : mem.before;
  /** Deletes everything and hands back the new player, who is written in the same moment: no other window ever finds the place empty. */
  S.wipe = async function () {
    await queue; const next = S.fresh(); if (S.out === 'newer') return next;
    mem = Object.assign(owed(TR.clone(next)), { due: true, force: true, clear: true }); await now1(); return next;
  };
})();
