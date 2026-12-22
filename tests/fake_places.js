/* Stand-ins for all places: every puzzle is "tap the right one". They let the flow and the composer be tested fast and before the real places exist. Fills only the places that are missing, or all of them with TR_FAKE_ALL. */
(function () {
  'use strict';
  const TR = globalThis.TR, all = !!globalThis.TR_FAKE_ALL;
  const SET = ['money', 'work', 'health', 'home', 'travel', 'food', 'sport', 'school', 'news', 'repairs', 'friends', 'shopping'];
  const spec = {
    missing: { laws: ['key', 'key'], script: { darker: null, full: 'key' } }, teach: { laws: [], script: { shown: null, alone: null } }, order: { laws: ['key', 'order', 'key', 'order'], script: { shown: null, lamp: 'key', mirror: null, fall: 'order' } },
    probe: { laws: ['never', 'key', 'order', 'other'], script: { lamp: 'key', plusdouble: 'order' } }, last: { laws: ['never'], script: { win: null } }, impossible: { laws: ['never', 'never', 'never'], script: { home: 'never' } }, truth: { laws: [], script: { other: null } },
    bet: { life: true, n: 8, laws: ['few', 'key', 'never', 'order', 'other', 'few'], script: { recipes: 'few', voucher: 'order' } }, objection: { life: true, n: 8, laws: ['key', 'never', 'other', 'few', 'order', 'other'], script: {} }, settle: { life: true, n: 4, laws: ['key', 'other'], script: { ticket: 'key-door' } }
  };
  const btn = (id, w, t) => `<button class="key${w.a === id ? ' on' : ''}" data-do="${id}" style="width:100px">${t}</button>`;
  for (const id in spec) {
    if (TR.places[id] && !all) continue; const s = spec[id], life = !!s.life, n = s.n || 9;
    if (life && !TR.registry.some(t => t.id === id)) TR.registry.push({ id, place: id, world: '', region: 'life', kind: 0, role: 'case', laws: [...new Set(s.laws)], secs: [32, 55, 92], status: 'live', case: true });
    const part = law => ({ ask: 'Which one is right?', data: {}, answer: 'yes', trap: { move: 'fits', answer: 'no' }, law: law ? { id: law.split('-')[0], without: 'no', open: !law.includes('door'), turned: false, holds: [1, 1, 0, 0], breaks: {} } : null, setting: life ? 'food' : undefined, retry: id !== 'bet' });
    TR.place({
      id, name: 'Fake ' + id, version: 1, how: 'Tap the right one. Then tap Check.', levels: ['one', 'two', 'three', 'four', 'five', 'six'],
      ideas: Array.from({ length: n }, (_, i) => ({ id: id + i, lv: life ? [1, 12] : [1 + (i % 3) * 3, Math.min(12, 6 + (i % 3) * 3)], say: 'x', setting: life ? SET[(i * 5 + id.length) % 12] : undefined, law: s.laws[i] ? { id: s.laws[i], holds: [1, 0, 1, 0], breaks: { 1: 'Not here.' } } : undefined, draw(r) { const p = part(null); if (s.laws[i]) p.law = { without: 'no' }; p.data.x = r.int(1e6); if (life) p.setting = this.setting; return p; } })),
      script: Object.fromEntries(Object.entries(s.script).map(([k, law]) => [k, () => Object.assign(part(law), { level: 2, sister: id + '0', guide: k === 'shown' ? [{ say: 'Tap the right one.', at: 'yes' }, { say: 'Now set it.', at: 'main' }] : null })])),
      controls: () => Object.assign(part(null), { level: 1, guide: [{ say: 'Tap the right one.', at: 'yes' }, { say: 'Now set it.', at: 'main' }] }),
      start: () => ({ a: null }), plate: (it, w, b) => `<div style="width:${b.w}px;height:${Math.min(160, b.h)}px;display:grid;gap:8px;grid-template-rows:1fr 1fr"><div data-at="x1" style="border:1.5px solid var(--edge);border-radius:10px;padding:8px">${id} · ${it.idea} · level ${it.level}</div><div data-at="x2" style="border:1.5px solid var(--edge);border-radius:10px;padding:8px">no is wrong</div></div>`,
      tools: (it, w) => `<div style="display:flex;gap:8px">${btn('no', w, 'wrong')}${btn('yes', w, 'right')}</div>`, tap: (it, w, d) => d === w.a ? w : { a: d }, main: (it, w) => ({ label: 'Check', ready: !!w.a, final: true }), value: (it, w) => w.a, fill: (it, a) => ({ a }), judge: (it, a) => ({ right: a === 'yes' }),
      run: (it, a, w) => a === 'yes' ? { end: 'right', say: 'Right.', steps: [{ at: 'x1', show: null, ok: true }], work: w } : { end: 'breaks', say: 'It breaks at the second line.', steps: [{ at: 'x1', show: null, ok: true }, { at: 'x2', show: null, ok: false }], work: w },
      tell: it => ({ say: 'The right one is right.', steps: [{ at: 'x1', show: null, ok: true }], work: { a: 'yes' } }), refuted: (it, a) => a === 'yes' ? null : { at: 'x2' }, why: () => 'The right one is right.', words: () => 'Two buttons, one is right.', thumb: () => `<svg viewBox="0 0 160 72"><rect x="2" y="2" width="156" height="68" rx="8" fill="none" stroke="currentColor"/><text x="80" y="42" text-anchor="middle" font-size="16">${id}</text></svg>`
    });
  }
  TR.dailyDays = TR.dailyDays || [['probe.machines~1~probe0~3~1', 'probe.machines~1~probe1~7~2', 'probe.machines~1~probe2~11~3']];
})();
