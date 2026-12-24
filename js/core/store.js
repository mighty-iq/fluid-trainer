/* The save: a small core that is rewritten, and rows and events that are only added. IndexedDB; without it everything stays in memory and the app says so. */
(function () {
  'use strict';
  const TR = globalThis.TR, VERSION = 1, DB = 'tr-save';
  let db = null, mem = { core: null, rows: new Map(), events: new Map() }, queue = Promise.resolve();
  const S = TR.store = { persistent: false, onConflict: null, onFull: null };

  const id = () => {
    const a = new Uint8Array(9);
    (globalThis.crypto || { getRandomValues: x => { for (let i = 0; i < x.length; i++) x[i] = Math.floor(Math.random() * 256); } }).getRandomValues(a);
    return [...a].map(x => 'abcdefghijkmnpqrstuvwxyz23456789'[x % 32]).join('');
  };
  S.newId = id;
  /* The nine kinds that are met once, in a fixed list: also the ones a build doesn't have yet. */
  const VISITORS = ['vbang', 'vcases', 'vcontrol', 'vcopy', 'vgames', 'vgrain', 'vkin', 'vpuppet', 'vtongues'];
  const move = () => ({ step: 0, n: 0, cue: null, miss: [], silent: 0, own: null, look: null, gap: 0 });      // step: 0 not shown, 1 cued, 2 asked after, 3 silent (js/engine/moves.js)

  /** A new player. Every one-time draw is made here, never on installing. */
  S.fresh = function () {
    const r = TR.rng(id());
    return {
      v: VERSION, rev: 0, player: id(), fileCode: id(), created: new Date().toISOString(), app: TR.version,
      settings: { look: 'auto', text: 100, sound: true, pace: 'normal', playtest: true, left: false, unseen: false },
      draws: { kinds: r.shuffle([0, 1, 2, 3, 4, 5]), seed: r.int(2 ** 31), visitors: r.shuffle(VISITORS) },      // kinds: places in params.draw.list, the first three are the early ones
      intro: 0, round: 0, rounds: 0, puzzles: 0, level: TR.level ? TR.level.start() : null,
      open: [], places: {}, sinceNew: 0, lines: {}, rematch: [], wall: null, met: {}, skips: {}, log: [], moves: { fits: move(), settle: move(), else: move() }, lessons: [], helped: {},
      goal: null, week: { id: null, rounds: 0 }, sealed: { on: !!(TR.brand && TR.brand.draw), band: null, level: null, order: {}, done: {}, last: 0, seenPage: false, opened: {} },
      visitors: { done: {}, now: null, last: 0, notToday: null }, climb: null, climbs: [], stuck: { on: null, past: [], quiet: {}, tries: {} }, poolCode: id(),
      plan: null, now: null, next: null, seen: {}, told: {}, daily: {}, visit: { at: 0, rounds: 0, n: 0, past: [], lesson: false, visitor: false }, caseDay: { day: null, n: 0 }, casesMet: {}, lit: {}
    };
  };
  /** Old saves are brought up to date here. A save from a newer version is left alone. */
  S.migrate = function (core) {
    if (!core || typeof core !== 'object' || typeof core.v !== 'number' || !core.player) return null;
    if (core.v > VERSION) return { newer: true };
    const f = S.fresh(), old = core.sealed === undefined;
    for (const k in f) if (core[k] === undefined) core[k] = f[k];
    for (const k of ['draws', 'visit', 'sealed', 'visitors', 'stuck', 'moves']) for (const x in f[k]) if (core[k][x] === undefined) core[k][x] = f[k][x];
    for (const k in core.moves) { const m = core.moves[k] = Object.assign(move(), core.moves[k]); if (old && m.step === 4) m.step = 3; delete m.last; }
    if (old && core.open.some(t => { const x = TR.type(t); return x && TR.params.draw.list.includes(x.kind); })) core.sealed.on = false;      // who has practised one of the six kinds can't be in the draw
    core.settings = Object.assign(f.settings, core.settings);
    core.v = VERSION;
    return core;
  };

  const req = r => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
  const open = () => new Promise((ok, no) => {
    let q; try { q = globalThis.indexedDB.open(DB, 1); } catch (e) { return no(e); }
    q.onupgradeneeded = () => { const d = q.result; d.createObjectStore('kv'); d.createObjectStore('rows', { keyPath: 'id' }); d.createObjectStore('events', { keyPath: 'id' }); };
    q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); q.onblocked = () => no(new Error('blocked'));
    setTimeout(() => no(new Error('storage does not answer')), 4000);
  });
  const later = job => (queue = queue.then(job, job).catch(e => { if (e && /quota/i.test(e.name + e.message) && S.onFull) S.onFull(); }));

  S.boot = async function () {
    try { db = await open(); S.persistent = true; db.onversionchange = () => { db.close(); db = null; S.persistent = false; }; } catch (e) { db = null; S.persistent = false; }
    let core = null;
    if (db) { try { core = await req(db.transaction('kv').objectStore('kv').get('core')); } catch (e) { db = null; S.persistent = false; } }
    const m = core ? S.migrate(core) : null;
    if (m && m.newer) { S.persistent = false; db = null; S.newer = true; return S.fresh(); }
    if (db && globalThis.navigator && navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
    return m || S.fresh();
  };
  /** Writes the core. If another window has written in between, nothing is written and onConflict is told. */
  S.save = function (core) {
    core.app = TR.version;
    const from = core.rev, copy = TR.clone(core); core.rev++; copy.rev = core.rev;
    mem.core = copy;
    if (!db) return Promise.resolve();
    return later(async () => {
      const t = db.transaction('kv', 'readwrite'), k = t.objectStore('kv'), old = await req(k.get('core'));
      if (old && old.player === copy.player && old.rev > from) { if (S.onConflict) S.onConflict(old); return; }
      await req(k.put(copy, 'core'));
    });
  };
  S.reload = async () => db ? S.migrate(await req(db.transaction('kv').objectStore('kv').get('core'))) : mem.core;
  const add = store => function (x) {
    x.id = x.id || id(); x.t = x.t || new Date().toISOString(); x.app = TR.version;
    if (!db) { mem[store].set(x.id, x); return Promise.resolve(); }
    return later(async () => { await req(db.transaction(store, 'readwrite').objectStore(store).put(x)); });
  };
  S.addRow = add('rows'); S.addEvent = add('events');
  const all = store => async () => { await queue; return db ? req(db.transaction(store).objectStore(store).getAll()) : [...mem[store].values()]; };
  S.rows = all('rows'); S.events = all('events');
  S.idle = () => queue;

  /* ---------- backup ---------- */
  S.backup = async core => JSON.stringify({ format: 'tr-backup', v: VERSION, app: TR.version, made: new Date().toISOString().slice(0, 10), core: TR.clone(core), rows: await S.rows(), events: await S.events() });
  /** Reads a backup without changing anything. Returns { ok, core, rows, events, what } or { ok: false, why }. */
  S.readBackup = function (text) {
    let b; try { b = JSON.parse(text); } catch (e) { return { ok: false, why: 'This text is cut off or not a backup.' }; }
    if (!b || b.format !== 'tr-backup' || !b.core) return { ok: false, why: 'This is not a backup of this app.' };
    if (b.v > VERSION) return { ok: false, why: 'This backup comes from a newer version of the app.' };
    const core = S.migrate(b.core); if (!core || core.newer) return { ok: false, why: 'This backup is damaged.' };
    const clean = list => (Array.isArray(list) ? list : []).filter(x => x && typeof x.id === 'string');
    return { ok: true, core, rows: clean(b.rows), events: clean(b.events) };
  };
  /** Restores a backup. Rows and events are joined by id; the state before is kept for one undo. */
  S.restore = async function (b, now) {
    await queue;
    const core = TR.clone(b.core); core.rev = Math.max(core.rev || 0, now.rev || 0) + 1;
    if (db) {
      await req(db.transaction('kv', 'readwrite').objectStore('kv').put(TR.clone(now), 'before-restore'));
      for (const st of ['rows', 'events']) { const o = db.transaction(st, 'readwrite').objectStore(st); for (const x of b[st]) o.put(x); await new Promise(ok => { o.transaction.oncomplete = ok; o.transaction.onerror = ok; }); }
      await req(db.transaction('kv', 'readwrite').objectStore('kv').put(core, 'core'));
    } else { mem.before = TR.clone(now); for (const st of ['rows', 'events']) for (const x of b[st]) mem[st].set(x.id, x); mem.core = core; }
    return core;
  };
  S.beforeRestore = async () => db ? req(db.transaction('kv').objectStore('kv').get('before-restore')) : mem.before;
  S.wipe = async function () {
    await queue;
    if (db) for (const st of ['kv', 'rows', 'events']) await req(db.transaction(st, 'readwrite').objectStore(st).clear());
    mem = { core: null, rows: new Map(), events: new Map() };
  };
})();
