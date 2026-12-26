/* The save: a small core that is rewritten, and rows and events that are only added. IndexedDB; without it everything stays in memory and the app says so. */
(function () {
  'use strict';
  const TR = globalThis.TR, VERSION = 2, DB = 'tr-save';      // 2: the draw, the sealed puzzles and the visitors. An older build must not open such a save: it knows no closed kinds and would deal them
  let db = null, stale = false, mem = { core: null, rows: new Map(), events: new Map() }, queue = Promise.resolve();
  const S = TR.store = { persistent: false, onConflict: null, onFull: null };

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
      settings: { look: 'auto', text: 100, sound: true, pace: 'normal', playtest: true, left: false, unseen: false },
      draws: { kinds: r.shuffle([0, 1, 2, 3, 4, 5]), seed: r.int(2 ** 31), visitors: r.shuffle(VISITORS) },      // kinds: places in params.draw.list, the first three are the early ones
      intro: 0, round: 0, rounds: 0, puzzles: 0, more: 0, restored: 0, level: TR.level ? TR.level.start() : null,
      open: [], places: {}, sinceNew: 0, born: {}, lines: {}, rematch: [], wall: null, skips: {}, fewer: {}, log: [], moves: { fits: move(), settle: move(), else: move() }, lessons: [], helped: {},
      goal: null, week: { id: null, rounds: 0 }, sealed: { on: !!(TR.brand && TR.brand.draw), band: null, level: null, order: {}, done: {}, last: 0, seenPage: false, opened: {}, shown: {} },
      visitors: { done: {}, now: null, last: 0, notToday: null }, pieces: {}, partner: { idea: null, story: null, start: 0, last: 0, at: 0, told: 0 }, climb: null, climbs: [], stuck: { on: null, past: [], quiet: {}, tries: {} }, still: { line: [], now: [0, 0, 0, 0, 0, 0], seq: [], on: null, was: null, said: null }, poolCode: id(),
      plan: null, now: null, seen: {}, told: {}, daily: {}, visit: { at: 0, rounds: 0, n: 0, past: [], lesson: false, visitor: false, stay: {} }, caseDay: { day: null, n: 0 }, casesMet: {}, made: { machines: [], worlds: [] }
    };
  };
  /** Old saves are brought up to date here. A save from a newer version is left alone. */
  S.migrate = function (core) {
    if (!core || typeof core !== 'object' || typeof core.v !== 'number' || !core.player) return null;
    if (core.v > VERSION) return { newer: true };
    const f = S.fresh(), old = core.v < 2, before = core.sealed === undefined;
    for (const k in f) if (core[k] === undefined) core[k] = f[k];
    for (const k of ['draws', 'visit', 'sealed', 'visitors', 'partner', 'stuck', 'moves', 'made']) for (const x in f[k]) if (core[k][x] === undefined) core[k][x] = f[k][x];
    for (const k in core.moves) { const m = core.moves[k] = Object.assign(move(), core.moves[k]); if (before && m.step === 4) m.step = 3; if (!Array.isArray(m.last) || before) m.last = []; }
    if (old) {      // somebody who passed the two puzzles that used to open a lesson has never seen it: they get it, like everybody
      const order = TR.params.moves.order; core.lessons = core.lessons.filter((l, i) => { const m = l.move || order[i]; if (!l.known) return true; if (core.moves[m]) core.moves[m] = move(); return false; });
      if (core.stuck.on && core.stuck.on.said === false) core.stuck.on = null;
    }
    if (before && (core.round >= TR.params.draw.early_from_round || core.open.some(t => { const x = TR.type(t); return x && TR.params.draw.list.includes(x.kind); }))) core.sealed.on = false;      // the draw is for players from the start on: not for somebody who has practised one of the six kinds, or is past the rounds in which the first of them come
    for (const k in core.skips) if (/^\d+$/.test(k)) delete core.skips[k];      // skips used to be counted per kind; "Not now" is counted per type
    for (const k of ['met', 'lit', 'next']) delete core[k]; for (const p of Object.values(core.places)) delete p.skips;      // nobody reads them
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
  /** Writes the core. If another window has written in between, nothing is written and onConflict is told; from then on nothing at all, until the newest state has been read. */
  S.save = function (core) {
    core.app = TR.version;
    const from = core.rev, copy = TR.clone(core); core.rev++; copy.rev = core.rev;
    mem.core = copy;
    if (!db) return Promise.resolve();
    return later(async () => {
      if (stale) return; const t = db.transaction('kv', 'readwrite'), k = t.objectStore('kv'), old = await req(k.get('core'));
      if (old && old.player === copy.player && old.rev > from) { stale = true; if (S.onConflict) S.onConflict(old); return; }
      await req(k.put(copy, 'core'));
    });
  };
  S.reload = async () => { if (!db) return mem.core; await queue; const core = S.migrate(await req(db.transaction('kv').objectStore('kv').get('core'))); stale = false; return core; };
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
    const core = TR.clone(b.core); core.rev = Math.max(core.rev || 0, now.rev || 0) + 1; core.restored = Math.max(core.restored || 0, core.player === now.player ? now.restored || 0 : 0) + 1; if (core.player === now.player) once(core, now);
    if (db) {
      await req(db.transaction('kv', 'readwrite').objectStore('kv').put(TR.clone(now), 'before-restore'));
      for (const st of ['rows', 'events']) { const o = db.transaction(st, 'readwrite').objectStore(st); for (const x of b[st]) o.put(x); await new Promise(ok => { o.transaction.oncomplete = ok; o.transaction.onerror = ok; }); }
      await req(db.transaction('kv', 'readwrite').objectStore('kv').put(core, 'core')); stale = false;
    } else { mem.before = TR.clone(now); for (const st of ['rows', 'events']) for (const x of b[st]) mem[st].set(x.id, x); mem.core = core; }
    return core;
  };
  S.beforeRestore = async () => db ? req(db.transaction('kv').objectStore('kv').get('before-restore')) : mem.before;
  S.wipe = async function () {
    await queue;
    if (db) for (const st of ['kv', 'rows', 'events']) await req(db.transaction(st, 'readwrite').objectStore(st).clear());
    mem = { core: null, rows: new Map(), events: new Map() }; stale = false;
  };
})();
