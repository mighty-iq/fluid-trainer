/* Stand-ins for all places: every puzzle is "tap the right one". They let the flow and the composer be tested fast and before the real places exist. Fills only the places that are missing, or all of them with TR_FAKE_ALL.
   TR.fake.visitors()  adds the visitors that aren't built yet: eight puzzles each, "tap the right one"
   TR.fake.sealed()    sets TR.sealed if data/sealed.js isn't there: six kinds, three bands, sixteen finished puzzles each, made from the held-back ideas; four ideas with four puzzles each, two with few steps and two with many
   TR.fake.next(rows)  adds the types that are still being built (tools/rows.mjs: waiting()) as copies of finished places, each with the laws and the kind of its own row: only the choosing is tested
   TR.fake.kept()      adds stand-ins for the everyday stories in settings that are kept back, two for every thought, as long as the real ones aren't written. Before quick()
   TR.fake.quick()     keeps the real places with their ideas, levels, laws and scripts, and leaves out only the drawing of the puzzles: seasons of hundreds of rounds take seconds. Nothing of it can be played on a screen */
(function () {
  'use strict';
  const TR = globalThis.TR, all = !!globalThis.TR_FAKE_ALL;
  const SET = ['money', 'work', 'health', 'home', 'travel', 'food', 'sport', 'school', 'news', 'repairs', 'friends', 'shopping'];
  const spec = {
    missing: { laws: ['key', 'key'], script: { darker: null, full: 'key' } }, teach: { move: 'settle', laws: [], script: { shown: null, alone: null } }, order: { laws: ['key', 'order', 'key', 'order'], script: { shown: null, lamp: 'key', mirror: null, fall: 'order' } },
    probe: { move: 'settle', laws: ['never', 'key', 'order', 'other'], script: { lamp: 'key', plusdouble: 'order' } }, last: { laws: ['never'], script: { win: null } }, impossible: { laws: ['never', 'never', 'never'], script: { home: 'never' } }, truth: { laws: [], script: { other: null } },
    bet: { move: 'else', life: true, n: 8, laws: ['few', 'key', 'never', 'order', 'other', 'few'], script: { recipes: 'few', voucher: 'order' } }, objection: { life: true, n: 8, laws: ['key', 'never', 'other', 'few', 'order', 'other'], script: {} }, settle: { move: 'settle', life: true, n: 4, laws: ['key', 'other'], script: { ticket: 'key-door' } }
  };
  const btn = (id, w, t) => `<button class="key${w.a === id ? ' on' : ''}" data-do="${id}" style="width:100px">${t}</button>`;
  /** The screen of every stand-in: two buttons, one is right. */
  const screen = id => ({
      id, version: 1, how: 'Tap the right one. Then tap Check.', levels: ['one', 'two', 'three', 'four', 'five', 'six'],
      start: () => ({ a: null }), plate: (it, w, b) => `<div style="width:${b.w}px;height:${Math.min(160, b.h)}px;display:grid;gap:8px;grid-template-rows:1fr 1fr"><div data-at="x1" style="border:1.5px solid var(--edge);border-radius:10px;padding:8px">${id} · ${it.idea} · level ${it.level}</div><div data-at="x2" style="border:1.5px solid var(--edge);border-radius:10px;padding:8px">no is wrong</div></div>`,
      tools: (it, w) => `<div style="display:flex;gap:8px">${btn('no', w, 'wrong')}${btn('yes', w, 'right')}</div>`, tap: (it, w, d) => d === w.a ? w : { a: d }, main: (it, w) => ({ label: 'Check', ready: !!w.a, final: true }), value: (it, w) => w.a, fill: (it, a) => ({ a }), judge: (it, a) => ({ right: a === 'yes' }),
      run: (it, a, w) => a === 'yes' ? { end: 'right', say: 'Right.', steps: [{ at: 'x1', show: null, ok: true }], work: w } : { end: 'breaks', say: 'It breaks at the second line.', steps: [{ at: 'x1', show: null, ok: true }, { at: 'x2', show: null, ok: false }], work: w },
      tell: it => ({ say: 'The right one is right.', steps: [{ at: 'x1', show: null, ok: true }], work: { a: 'yes' } }), refuted: (it, a) => a === 'yes' ? null : { at: 'x2' }, why: () => 'The right one is right.', words: () => 'Two buttons, one is right.', thumb: () => `<svg viewBox="0 0 160 72"><rect x="2" y="2" width="156" height="68" rx="8" fill="none" stroke="currentColor"/><text x="80" y="42" text-anchor="middle" font-size="16">${id}</text></svg>`
  });
  for (const id in spec) {
    if (TR.places[id] && !all) continue; const s = spec[id], life = !!s.life, n = s.n || 9;
    if (life && !TR.registry.some(t => t.id === id)) TR.registry.push({ id, place: id, world: '', region: 'life', kind: 0, role: 'case', laws: [...new Set(s.laws)], secs: [32, 55, 92], status: 'live', case: true });
    const part = law => ({ ask: 'Which one is right?', data: {}, answer: 'yes', trap: { move: s.move || 'fits', answer: 'no' }, law: law ? { id: law.split('-')[0], without: 'no', open: !law.includes('door'), turned: false, holds: [1, 1, 0, 0], breaks: {} } : null, setting: life ? 'food' : undefined, retry: id !== 'bet' });
    TR.place(Object.assign(screen(id), {
      name: 'Fake ' + id,
      ideas: Array.from({ length: n }, (_, i) => ({ id: id + i, lv: life ? [1, 12] : [1 + (i % 3) * 3, Math.min(12, 6 + (i % 3) * 3)], say: 'x', setting: life ? SET[(i * 5 + id.length) % 12] : undefined, law: s.laws[i] ? { id: s.laws[i], holds: [1, 0, 1, 0], breaks: { 1: 'Not here.' } } : undefined, draw(r) { const p = part(null); if (s.laws[i]) p.law = { without: 'no' }; p.data.x = r.int(1e6); if (life) p.setting = this.setting; return p; } })),
      script: Object.fromEntries(Object.entries(s.script).map(([k, law]) => [k, () => Object.assign(part(law), { level: 2, sister: id + '0', guide: k === 'shown' ? [{ say: 'Tap the right one.', at: 'yes' }, { say: 'Now set it.', at: 'main' }] : null })])),
      controls: () => Object.assign(part(null), { level: 1, guide: [{ say: 'Tap the right one.', at: 'yes' }, { say: 'Now set it.', at: 'main' }] })
    }));
  }
  TR.dailyDays = TR.dailyDays || [['probe.machines~1~probe0~3~1', 'probe.machines~1~probe1~7~2', 'probe.machines~1~probe2~11~3']];

  /* ---------- what the loop needs and other builders are still making ---------- */
  const fake = TR.fake = {};
  fake.visitors = () => {
    const built = []; for (const id of TR.store.fresh().draws.visitors.slice().sort()) if (!TR.places[id]) { built.push(id); TR.place(Object.assign(screen(id), { name: 'Fake ' + id, visitor: true, ideas: [], script: Object.fromEntries(Array.from({ length: 8 }, (_, k) => ['v' + (k + 1), () => ({ ask: 'Which one is right?', data: { x: k }, answer: 'yes', level: 1 })])) })); }
    return built;
  };
  fake.sealed = () => {
    if (TR.sealed) return false; const D = TR.params.draw, V = TR.params.level, kinds = {};
    for (const kind of D.list) {
      const t = TR.registry.find(x => x.kind === kind && x.status === 'live' && x.place === (x.hill || x.place) && TR.places[x.place] && TR.places[x.place].ideas.some(i => i.held)); if (!t) continue; const held = TR.places[t.place].ideas.filter(i => i.held);
      kinds[kind] = { type: t.id, bands: D.at.map(at => { const lv = Math.round((at - V.zero) / V.logits_per_level + 0.5); return Array.from({ length: D.per_band }, (_, n) => { const four = n % 4, i = held.slice().sort((a, b) => Math.abs(TR.clamp(lv, a.lv[0], a.lv[1]) - lv) - Math.abs(TR.clamp(lv, b.lv[0], b.lv[1]) - lv) || (a.id < b.id ? -1 : 1))[four % held.length], part = TR.make(t.id, i.id, TR.clamp(lv + (n >> 3) % 2 * (lv > 3 && lv < 9 ? 1 : 0), i.lv[0], i.lv[1]), 7919 * n + kind); return { part, recipe: part.recipe, idea: 'abcd'[four], few: (n >> 2) % 2 === 0 }; }); }) };
      kinds[kind].bands.forEach((b, i) => { const off = b.reduce((s, x) => s + TR.level.difficulty(x.part), 0) / b.length - D.at[i]; for (const x of b) x.part.d = (x.part.d || 0) - off / V.logits_per_level; });      // as hard on average as the real ones are written to be
    }
    TR.sealed = { version: 0, kinds }; return true;
  };
  /* Where a type of the next build has no finished world on its hill, a place that is played alike lends its ideas. */
  const LIKE = { switch: 'truth', mix: 'barter', works: 'evidence', setseen: 'spark', unspoken: 'twoways', hands: 'routes', rival: 'last', constraint: 'who', roles: 'carry' };
  /* The shares of the third question, as the idea lists say (docs/dev/CONTRACTS-M3.md §3.4). */
  const ELSE = { switch: [100, 100, 100, 100, 75, 50, 25, 33, 33, 67, 67, 50], setseen: Array(12).fill(33), works: [40, 40, 40, 40, 40, 40, 40, 40, 0, 40, 40, 40] };
  fake.next = rows => {
    const made = []; for (const t of rows) {
      if (!TR.type(t.id)) TR.registry.push(t); if (TR.places[t.place]) continue; const from = TR.places[LIKE[t.hill] || t.hill], own = {}, laws = t.laws.slice(); let k = 0;
      const plain = from.ideas.filter(i => !i.law && !i.held), extra = from.ideas.some(i => i.law) ? [] : plain.filter((_, n) => n % 4 === 2).slice(0, 2 * laws.length);      // the row has laws and the lending place has none: some of its ideas carry them here
      const ideas = from.ideas.map(i => { const law = laws.length && (i.law || extra.includes(i)) ? Object.assign({}, i.law, { id: laws[k++ % laws.length] }) : undefined, id = t.id.slice(0, 2) + i.id; own[i.id] = id; return Object.assign(Object.create(Object.getPrototypeOf(i)), i, { id, law }); });
      const script = {}; for (const s in from.script) script[s.startsWith('first_') && own[s.slice(6)] ? 'first_' + own[s.slice(6)] : s] = from.script[s];
      TR.places[t.place] = Object.assign({}, from, { id: t.place, ideas, script, world: t.place === t.hill ? undefined : t.world, standIn: true }); made.push(t.id);
      const src = TR.registry.find(x => x.place === from.id && !x.case), row = src && TR.traps && TR.traps[src.id], more = ELSE[t.id]; if (row) TR.traps[t.id] = more ? Object.assign(Object.fromEntries(Object.entries(row).map(([m, l]) => [m, l.map((v, i) => Math.min(v, 100 - more[i]))])), { else: more }) : row;
    } return made;
  };
  fake.kept = () => {
    const SET = TR.params.case.held_settings, FORM = ['bet', 'objection', 'bet', 'objection', 'settle'], LAWS = Object.keys(TR.laws), n = TR.params.case.held_settings_cases; if (FORM.some(f => TR.places[f].ideas.some(i => SET.includes(i.setting)))) return;
    for (let k = 0; k < n; k++) { const from = TR.places[FORM[k % 5]].ideas.find(i => i.law && !i.law.open); TR.places[FORM[k % 5]].ideas.push(Object.assign({}, from, { id: 'kept' + k, setting: SET[k % SET.length], law: Object.assign({}, from.law, { id: LAWS[k % LAWS.length] }), say: 'A stand-in for a story that is kept back.' })); }
  };
  fake.quick = () => {
    const T = id => TR.registry.find(t => t.place === id && !t.case) || TR.registry.find(t => t.place === id), CASE = { bet: { else: 65 }, objection: { fits: 100 }, settle: { settle: 100 } };
    for (const p of Object.values(TR.places)) if (!p.visitor) {
      const t = T(p.id), row = t && (CASE[p.id] || TR.traps && TR.traps[t.id]) || {}, share = (m, lv) => typeof row[m] === 'number' ? row[m] : row[m][lv - 1]; p.refuted = () => ({ at: 'x' }); for (const k in p.script) if (p.script[k].when) p.script[k].when = () => true;
      for (const i of p.ideas) i.draw = (r, lv) => { let u = r() * 100, move = null; for (const m in row) if (move === null) { if (u < share(m, lv)) move = m; else u -= share(m, lv); } return { ask: '', data: { x: r.int(1e9) }, answer: 1, retry: p.id !== 'bet', setting: i.setting, law: i.law ? { without: 0 } : null, trap: move ? { move, answer: 0 } : null }; };
    }
  };
})();
