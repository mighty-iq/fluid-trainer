/* Makes data/daily.js: sixty days of the Daily Machine, three boxes a day (levels 3, 8 and 12 of Probe the box).
     node tools/daily.mjs          writes the file and prints how well the days hold
     node tools/daily.mjs --check  only looks at the file that is there; exit 1 if something doesn't hold
   A day must differ from the day before in every idea and every look, no box comes twice, and four ways of testing should give four different cards. */
import fs from 'node:fs'; import path from 'node:path'; import { load, root } from '../tests/load.mjs';
const TR = load(), P = TR.places.probe, W = TR.worlds.machines, TYPE = 'probe.machines', DAYS = 60, same = TR.same, file = path.join(root, 'data/daily.js');
const IDEAS = { 3: ['full', 'lid', 'rest', 'lampbox', 'packs', 'price'], 8: ['tempers', 'edge', 'missing', 'idle', 'near', 'dial'], 12: ['swap', 'tank', 'pairs', 'neck', 'clock', 'dicesum'] };

/* ---------- four ways of testing ---------- */
const said = (it, e) => { const o = W.run(e, it.data.ask.seq); return it.data.ask.want.map(i => o[i]); };
const best = (it, fed) => { const s = P.seqOf(it, { fed }), a = W.track(it.data.lib, s, W.play(it.data.rule, s)); let lo = a[0]; for (const m of a) if (m.e.w < lo.e.w) lo = m; return said(it, lo.e); };
const fresh = (it, fed) => P.pool(it).filter(f => it.data.reset || !P.seqOf(it, { fed }).some(q => same(q, f)));
const WAYS = {
  up: (it, fed) => fresh(it, fed)[0],
  down: (it, fed) => fresh(it, fed).slice(-1)[0],
  clever(it, fed) {
    const s = P.seqOf(it, { fed }); let a = W.track(it.data.lib, s, W.play(it.data.rule, s)), b = null; const lo = a.reduce((m, x) => Math.min(m, x.e.w), 99); a = a.filter(m => m.e.w <= lo + 2.8);
    for (const f of fresh(it, fed)) { const by = new Map(); for (const m of a) { const v = W.peek(m, f); by.set(v, (by.get(v) || 0) + Math.pow(3, -m.e.w)); } const left = TR.sum([...by.values()].map(v => v * v)); if (!b || left < b[0] - 1e-12) b = [left, f]; } return b && b[1];
  },
  any: (it, fed, r) => { const l = fresh(it, fed); return l.length ? r.pick(l) : null; }
};
/** Plays a box until the call is right. `calm` = how many tests in a row must leave the best guess as it is before the player calls. */
function strip(it, way, calm) {
  const r = TR.rng(it.recipe + way); it = Object.assign({}, it, { daily: true }); let fed = [], cross = 0, still = 0, was = best(it, fed);
  for (let i = 0; i < 14; i++) {
    const f = P.left(it, { fed }) > 0 && WAYS[way](it, fed, r); if (!f) break; fed.push(f); const now = best(it, fed); still = same(now, was) ? still + 1 : 0; was = now;
    if (still >= calm) { if (same(now, it.answer)) break; cross++; still = 0; }
  }
  return { text: P.signs(it, { fed }).map(x => ({ tall: '▇', mid: '▅', flat: '▁' })[x]).join('') + '✕'.repeat(cross), tests: fed.length, cross };
}
const CALM = { up: 1, down: 1, clever: 1, any: 2 };
const cardsOf = its => Object.keys(WAYS).map(w => its.map(it => strip(it, w, CALM[w]).text));

function judge(days) {
  let four = 0, bad = 0, list = 0; const len = { 3: [], 8: [], 12: [] }, used = new Set(); let before = null; const fail = t => { bad++; console.log('  FAIL ' + t); };
  days.forEach((d, n) => {
    const its = d.map(q => TR.remake(q)); if (!its.every(Boolean)) return fail(`day ${n + 1} can't be rebuilt`);
    if (!same(its.map(i => i.level), [3, 8, 12])) fail(`day ${n + 1}: levels`); d.forEach(q => { if (used.has(q)) fail('twice: ' + q); used.add(q); });
    if (before) its.forEach((it, j) => { if (it.idea === before[j].idea || same(it.data.look, before[j].data.look)) fail(`day ${n + 1}: like the day before`); }); before = its;
    const c = cardsOf(its), k = new Set(c.map(x => x.join('/'))).size; if (k === 4) four++; its.forEach((it, j) => len[it.level].push(...c.map(x => x[j].length)));
    if (its.every(it => P.lazy(it, 4).right === 1)) list++;
    if (n < 5) console.log(`day ${n + 1}: ${its.map(i => i.idea).join(', ')}\n` + c.map((x, i) => '   ' + Object.keys(WAYS)[i].padEnd(8) + x.join('  ')).join('\n'));
  });
  const med = l => l.sort((a, b) => a - b)[l.length >> 1]; console.log(`${days.length} days; four different cards on ${four}; days on which 0, 1, 2, 10 settles all three: ${list}; signs in a row (middle): ${Object.values(len).map(med).join(', ')}`);
  if (days.length < DAYS) fail('fewer than ' + DAYS + ' days'); if (four < 0.8 * days.length) fail('too many days with the same card'); if (list > 0.1 * days.length) fail('a fixed list settles too many days');
  return bad;
}
if (!process.argv.includes('--check')) {
  const days = [], used = new Set(); let prev = null;
  for (let n = 0; n < DAYS; n++) {
    let day = null, its = null;
    for (let t = 0; t < 40; t++) {
      const x = [3, 8, 12].map((lv, j) => { const l = IDEAS[lv], idea = l[(n + j * Math.floor(n / l.length)) % l.length]; for (let k = 0; k < 60; k++) { const it = TR.make(TYPE, idea, lv, TR.hash(`daily:${n}:${lv}:${t}:${k}`)); if (it && !used.has(it.recipe) && (lv < 12 || P.lazy(it, 4).right < 1) && !(prev && same(prev[j].data.look, it.data.look))) return it; } return null; });
      if (!x.every(Boolean) || x[0].data.look[0] === x[1].data.look[0] || x[1].data.look[0] === x[2].data.look[0]) continue;
      if (prev && x.some((it, j) => it.idea === prev[j].idea)) throw new Error('same idea on two days');
      const k = new Set(cardsOf(x).map(c => c.join('/'))).size; if (!day || k > day.k) { day = { k, r: x.map(i => i.recipe) }; its = x; } if (k === 4 && !x.every(it => P.lazy(it, 4).right === 1)) break;
    }
    day.r.forEach(q => used.add(q)); days.push(day.r); prev = its;
  }
  fs.writeFileSync(file, '/* Made by tools/daily.mjs. Do not edit. Sixty days, three boxes each: levels 3, 8 and 12. */\nglobalThis.TR.dailyDays = ' + JSON.stringify(days).replace(/\],\[/g, '],\n [') + ';\n');
  process.exit(judge(days) ? 1 : 0);
} else process.exit(judge(TR.dailyDays || []) ? 1 : 0);
