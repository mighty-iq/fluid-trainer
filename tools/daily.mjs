/* Makes data/daily.js: five hundred days of the Daily Machine, three boxes a day (levels 3, 8 and 12 of Probe the box).
     node tools/daily.mjs          keeps every day that is in the file (they were given out), adds what is missing up to DAYS, and prints how well the days hold
     node tools/daily.mjs --check  only looks at the file that is there; exit 1 if something doesn't hold
   A day must differ from the day before in every idea and every look, an idea rests at least six days, no box comes twice and the same rule not within two weeks, a box must stay settled
   with everything fed that can be fed, and four ways of testing should give four different cards. */
import fs from 'node:fs'; import path from 'node:path'; import { load, root } from '../tests/load.mjs';
const TR = load(), P = TR.places.probe, W = TR.worlds.machines, TYPE = 'probe.machines', DAYS = 500, same = TR.same, file = path.join(root, 'data/daily.js');
const IDEAS = { 3: ['full', 'lid', 'rest', 'lampbox', 'packs', 'price', 'floor', 'trade', 'fillup', 'pair'], 8: ['tempers', 'edge', 'missing', 'idle', 'near', 'dial', 'corridor', 'third', 'change'], 12: ['swap', 'tank', 'pairs', 'neck', 'clock', 'dicesum', 'top', 'push', 'anchor'] }, REST = 6, RULE = 14;      // an idea rests at least six days, one and the same rule two weeks

/** With everything fed that can be fed nothing as light may say something else. Boxes with a memory: three long rows of feeds. */
const fair = it => {
  const d = it.data, pool = P.pool(it), test = seq => { const [mine, other] = W.rivals(d, seq, W.play(d.rule, seq), d.ask, it.answer); return other >= mine + (d.cards ? 0 : 0.25); };
  if (!d.reset) return test(d.shown.concat(pool.filter(f => !d.shown.some(q => same(q, f))).slice(0, 26)));
  return [1, 2, 3].every(k => { const r = TR.rng(it.recipe + k), l = r.shuffle(pool); return test(d.shown.concat(d.good, l.slice(0, 7), ['r'], l.slice(5, 12))); });
};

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
  let four = 0, bad = 0, list = 0; const len = { 3: [], 8: [], 12: [] }, used = new Set(), rules = new Map(), last = {}, count = {}; let before = null; const fail = t => { bad++; console.log('  FAIL ' + t); };
  days.forEach((d, n) => {
    const its = d.map(q => TR.remake(q)); if (!its.every(Boolean)) return fail(`day ${n + 1} can't be rebuilt`);
    if (!same(its.map(i => i.level), [3, 8, 12])) fail(`day ${n + 1}: levels`); d.forEach(q => { if (used.has(q)) fail('twice: ' + q); used.add(q); });
    if (before) its.forEach((it, j) => { if (it.idea === before[j].idea || same(it.data.look, before[j].data.look)) fail(`day ${n + 1}: like the day before`); }); before = its;
    its.forEach(it => { const k = it.idea + JSON.stringify(it.data.rule); if (rules.has(k) && n + 1 - rules.get(k) <= RULE) fail(`day ${n + 1}: ${it.idea} has the rule of day ${rules.get(k)}`); rules.set(k, n + 1); if (last[it.idea] !== undefined && n - last[it.idea] <= REST) fail(`day ${n + 1}: ${it.idea} is back after ${n - last[it.idea]} days`); last[it.idea] = n; count[it.idea] = (count[it.idea] || 0) + 1; if (!fair(it)) fail(`day ${n + 1}: ${it.recipe} is not settled with everything fed`); });
    const c = cardsOf(its), k = new Set(c.map(x => x.join('/'))).size; if (k === 4) four++; its.forEach((it, j) => len[it.level].push(...c.map(x => x[j].length)));
    if (its.every(it => P.lazy(it, 4).right === 1)) list++;
    if (n < 5) console.log(`day ${n + 1}: ${its.map(i => i.idea).join(', ')}\n` + c.map((x, i) => '   ' + Object.keys(WAYS)[i].padEnd(8) + x.join('  ')).join('\n'));
  });
  const med = l => l.sort((a, b) => a - b)[l.length >> 1]; console.log(`${days.length} days; four different cards on ${four}; days on which 0, 1, 2, 10 settles all three: ${list}; signs in a row (middle): ${Object.values(len).map(med).join(', ')}`);
  console.log(Object.entries(count).map(([k, v]) => k + ' ' + v).join(', '));
  if (days.length < DAYS) fail('fewer than ' + DAYS + ' days'); if (four < 0.8 * days.length) fail('too many days with the same card'); if (list > 0.1 * days.length) fail('a fixed list settles too many days');
  return bad;
}
if (!process.argv.includes('--check')) {
  const days = [], used = new Set(), rules = new Map(), last = {}; let prev = null; const old = TR.dailyDays || [], r = TR.rng('daily ideas' + (old.length || ''));
  const ruleKey = it => it.idea + JSON.stringify(it.data.rule);
  const take = (day, its, n) => { day.forEach(q => used.add(q)); its.forEach(it => { rules.set(ruleKey(it), n); last[it.idea] = n; }); days.push(day); prev = its; };
  old.forEach((day, n) => take(day, day.map(q => TR.remake(q)), n));
  for (let n = old.length; n < DAYS; n++) {
    let day = null, its = null;
    const ideas = [3, 8, 12].map(lv => { const free = IDEAS[lv].filter(i => last[i] === undefined || n - last[i] > REST), old = r.shuffle(free).sort((a, b) => (last[a] === undefined ? -99 : last[a]) - (last[b] === undefined ? -99 : last[b])); return old[r.int(Math.min(2, old.length))]; });      // one of the two that rested longest
    for (let t = 0; t < 40; t++) {
      const x = [3, 8, 12].map((lv, j) => { for (let k = 0; k < 90; k++) { const it = TR.make(TYPE, ideas[j], lv, TR.hash(`daily:${n}:${lv}:${t}:${k}`)); if (it && !used.has(it.recipe) && !(rules.has(ruleKey(it)) && n - rules.get(ruleKey(it)) <= RULE) && (lv < 12 || k > 40 || P.lazy(it, 4).right < 1) && !(prev && same(prev[j].data.look, it.data.look)) && fair(it)) return it; } return null; });
      if (!x.every(Boolean)) { if (t > 30) throw new Error(`day ${n + 1}: nothing for ${ideas}`); continue; } if (x[0].data.look[0] === x[1].data.look[0] || x[1].data.look[0] === x[2].data.look[0]) continue;
      const k = new Set(cardsOf(x).map(c => c.join('/'))).size; if (!day || k > day.k) { day = { k, r: x.map(i => i.recipe) }; its = x; } if (k === 4 && !x.every(it => P.lazy(it, 4).right === 1)) break;
    }
    take(day.r, its, n); if (n % 50 === 49) console.log('  ' + (n + 1) + ' days');
  }
  fs.writeFileSync(file, '/* Made by tools/daily.mjs. Do not edit. ' + days.length + ' days, three boxes each: levels 3, 8 and 12. */\nglobalThis.TR.dailyDays = ' + JSON.stringify(days).replace(/\],\[/g, '],\n [') + ';\n');
  process.exit(judge(days) ? 1 : 0);
} else process.exit(judge(TR.dailyDays || []) ? 1 : 0);
