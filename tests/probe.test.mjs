/* Probe the box. node tests/probe.test.mjs [seeds]   prints one row per idea and level: how often dumb and clever players get it. */
import { load, ok, end } from './load.mjs';
const TR = load(), P = TR.places.probe, W = TR.worlds.machines, TYPE = 'probe.machines', N = +(process.argv[2] || 150), SIM = Math.min(N, 8), same = TR.same;
const rows = (t, n) => { let l = 1, x = 0; for (const w of t.split(' ')) { if (x && x + 1 + w.length > n) { l++; x = 0; } x += (x ? 1 : 0) + w.length; } return l; };
const lint = (it, deep) => {
  const bad = TR.lint(it), d = it.data;
  if (rows(it.ask, 30) > 2) bad.push('ask too long at 130 %: ' + it.ask);
  if (rows(d.win, 27) > 2) bad.push('win too long at 130 %: ' + d.win);
  if (d.holes.some(h => d.pad.includes(h))) bad.push('the asked number is on the pad');
  if (d.good.some(f => f !== 'r' && d.kind === 'num' && d.holes.includes(f[0]))) bad.push('a good test uses the asked number');
  if (d.tests < d.good.filter(q => q !== 'r').length) bad.push('fewer tests than needed');
  if (d.holes.length && d.shut && d.shut.some(x => d.pad.includes(x))) bad.push('a shut number is on the pad');
  if (d.kind === 'num' && d.y !== 'die' && !d.cards && P.pool(it).some(f => W.below(d.rule, [f]) && !d.reset)) bad.push('a number can be fed that would go below nothing');
  if (it.idea[0] !== '_' && !d.reset && d.rule.c && d.kind === 'num' && d.shown.length > 2) { const f = when(d.rule.c, d.shown); if (f.every((v, i) => v === f[i % 2]) && f[0] !== f[1]) bad.push('the shown runs take turns'); }
  if (d.rule.min || d.rule.max) { const [a, b] = d.rule.min || d.rule.max, o = d.pad.map(x => [W.play(a, [[x]])[0], W.play(b, [[x]])[0]]), low = o.filter(([p, q]) => p < q).length, high = o.filter(([p, q]) => q < p).length; if (low < 2 || high < 2) bad.push('one of the two machines shows in fewer than two numbers'); }
  if (!deep) return bad;
  const o = W.play(d.rule, d.shown.concat(d.good)), [mine, other] = W.rivals(d, d.shown.concat(d.good), o, d.ask, it.answer); if (other < mine + (d.cards ? 0 : 0.25)) bad.push('a rule as light says something else after the good tests');
  return bad;
};
const when = (c, seq) => W.play({ l: c }, seq);

/* ---------- players ---------- */
const said = (it, e) => { const o = W.run(e, it.data.ask.seq); return it.data.ask.want.map(i => o[i]); };
const lightest = (it, fed) => { const s = P.seqOf(it, { fed }), a = W.track(it.data.lib, s, W.play(it.data.rule, s)); let lo = 99; for (const m of a) lo = Math.min(lo, m.e.w); const l = a.filter(m => m.e.w <= lo + 1e-9).map(m => said(it, m.e)), u = []; for (const x of l) if (!u.some(q => same(q, x))) u.push(x); return u; };
const share = (it, fed) => { const u = lightest(it, fed); return u.some(a => same(a, it.answer)) ? 1 / u.length : 0; };
const chance = (it, r) => { const fed = []; for (let i = 0; i < it.data.tests; i++) { const l = P.pool(it).filter(f => it.data.reset || it.data.kind === 'beat' || !P.seqOf(it, { fed }).some(q => same(q, f))); if (l.length) fed.push(r.pick(l)); } return share(it, fed); };
const clever = it => {                      // always the test that splits what is still possible best
  const fed = []; for (let i = 0; i < it.data.tests; i++) {
    const s = P.seqOf(it, { fed }); let a = W.track(it.data.lib, s, W.play(it.data.rule, s)); const lo = a.reduce((m, x) => Math.min(m, x.e.w), 99); a = a.filter(m => m.e.w <= lo + 2.8);
    let best = null; for (const f of P.pool(it)) { if (!it.data.reset && it.data.kind !== 'beat' && s.some(q => same(q, f))) continue; const by = new Map(); for (const m of a) { const v = W.peek(m, f); by.set(v, (by.get(v) || 0) + Math.pow(3, -m.e.w)); } const t = TR.sum([...by.values()]), left = TR.sum([...by.values()].map(v => v * v)) / t; if (!best || left < best[0] - 1e-12) best = [left, f]; }
    if (best) fed.push(best[1]);
  }
  return share(it, fed);
};
const lastOut = it => { const o = W.play(it.data.rule, it.data.shown); return it.answer.map(() => o[o.length - 1]); };
const firstChange = it => { const d = it.data; if (d.kind !== 'num' || d.y === 'die') return null; const o = W.play(d.rule, d.shown)[0], x = d.shown[0][0]; return d.ask.want.map(i => d.ask.seq[i][0] + o - x); };

/* ---------- every idea on every level ---------- */
const sums = {}, all = []; let trapN = 0, trapAll = 0; const t0 = performance.now();
console.log('idea       level  tests lazy 0,1,2,10  no test  chance  clever  last out  first change   ms (middle, worst)');
for (const idea of P.ideas) for (let lv = idea.lv[0]; lv <= idea.lv[1]; lv++) {
  const seen = new Set(), ms = [], c = { lazy: 0, none: 0, chance: 0, clever: 0, last: 0, first: 0, n: 0, sim: 0, tests: 0 }, bad = new Map(); let made = 0;
  for (let s = 1; s <= N; s++) {
    const a = process.cpuUsage(), it = TR.make(TYPE, idea.id, lv, s * 7919), b = process.cpuUsage(a); ms.push((b.user + b.system) / 1000); if (!it) continue; made++;
    for (const b of lint(it, s <= 10)) bad.set(b, (bad.get(b) || 0) + 1);
    if (s <= 40) { const again = TR.remake(it.recipe); if (!same(again, it)) bad.set('remake gives something else', 1); const k = JSON.stringify([it.data.rule, it.data.shown, it.data.ask, it.data.look, it.data.cards]); if (seen.has(k)) bad.set('two of the first 40 are the same', 1); seen.add(k); }
    if (lv >= 5) { trapAll++; if (it.trap) trapN++; }
    if (['lamp', 'abc', 'beat'].includes(it.data.kind)) { const k = it.answer.join(); c.a = c.a || {}; c.a[k] = (c.a[k] || 0) + 1; }
    if (s > 40) continue;
    c.n++; c.tests += it.data.tests; c.lazy += P.lazy(it, it.data.tests).right; c.none += share(it, []); c.last += same(lastOut(it), it.answer) ? 1 : 0; c.first += same(firstChange(it), it.answer) ? 1 : 0;
    if (s <= SIM) { c.sim++; c.chance += chance(it, TR.rng(s)); c.clever += clever(it); }
  }
  if (c.a) { const top = Math.max(...Object.values(c.a)) / made; ok(top <= 0.36, `${idea.id} level ${lv}: one answer in ${Math.round(100 * top)} %`); }
  ok(made === N, `${idea.id} level ${lv}: ${made} of ${N} made`); let k = 0; for (const [b, n] of bad) if (k++ < 4) ok(false, `${idea.id} level ${lv}: ${n}× ${b}`); if (!bad.size) ok(true);
  ms.sort((a, b) => a - b); const mid = ms[ms.length >> 1], worst = ms[Math.min(ms.length - 1, Math.floor(ms.length * 0.995))];
  ok(mid < 30 && worst < 200, `${idea.id} level ${lv} takes ${mid.toFixed(0)} / ${worst.toFixed(0)} ms`);
  const pc = (x, n) => String(Math.round(100 * x / (n || 1))).padStart(4) + ' %';
  console.log(idea.id.padEnd(11) + String(lv).padEnd(6) + (c.tests / c.n).toFixed(1) + [pc(c.lazy, c.n), pc(c.none, c.n), pc(c.chance, c.sim), pc(c.clever, c.sim), pc(c.last, c.n), pc(c.first, c.n)].join('    ') + `    ${mid.toFixed(1)}  ${worst.toFixed(0)}`);
  const listed = ['num', 'lamp', 'abc'].includes(TR.make(TYPE, idea.id, lv, 1).data.kind), S = sums[lv] = sums[lv] || { lazy: 0, kl: 0, last: 0, first: 0, clever: 0, chance: 0, none: 0, k: 0 }; S.k++; if (listed) { S.kl++; S.lazy += c.lazy / c.n; if (c.none / c.n < 0.95) { S.ko = (S.ko || 0) + 1; S.open = (S.open || 0) + c.lazy / c.n; } } S.last += c.last / c.n; S.first += c.first / c.n; S.clever += c.clever / c.sim; S.chance += c.chance / c.sim; S.none += c.none / c.n;
}
console.log('\nlazy: of the boxes that can be fed 0, 1, 2, 10. (open): only those that the shown runs do not settle by thought alone\nlevel  ideas  lazy  (open)  no test  chance  clever  last out  first change');
for (const [lv, S] of Object.entries(sums)) {
  const f = x => String(Math.round(100 * x / S.k)).padStart(5) + ' %'; console.log(lv.padEnd(7) + String(S.k).padEnd(5) + [f(S.lazy * S.k / S.kl), f(S.open / S.ko * S.k), f(S.none), f(S.chance), f(S.clever), f(S.last), f(S.first)].join('  '));
  if (lv >= 5) ok(S.lazy / S.kl < 0.5 && S.open / S.ko < 0.45, `level ${lv}: the fixed list 0, 1, 2, 10 solves ${Math.round(100 * S.lazy / S.kl)} %`);
  ok(S.last / S.k < 0.1 && S.first / S.k < (lv > 1 ? 0.4 : 0.7), `level ${lv}: copying solves too much`); ok(S.k >= 2, `level ${lv} has ${S.k} ideas`);
}
ok(trapN / trapAll >= 0.5, 'half of the puzzles from level 5 on have a wrong reading');

/* ---------- the same amount every time: half of the boxes on level 2 take away, and there the first run looks like half ---------- */
{ let away = 0; const n = 200, both = new Set(); for (let s = 1; s <= n; s++) { const it = TR.make(TYPE, 'same', 2, s), d = it.data, [op, k] = d.rule.s[0], x = d.shown[0][0], out = r => W.play(r, d.shown).join(), what = it.recipe + ': ' + d.why; both.add(op); if (op !== '-') continue; away++;
    ok(d.shown.length === 1 && x === 2 * k && same(d.door, { s: [['/', 2]] }) && out(d.door) === out(d.rule), what + ' the run shown fits half and take away'); ok(it.trap.answer[0] * 2 === d.ask.seq[0][0] && it.trap.answer[0] !== it.answer[0] && it.answer[0] === d.ask.seq[0][0] - k, what + ' half gives something else');
    ok(d.good.length > 0 && d.tests > d.good.length && d.good.some(f => W.play(d.door, [f])[0] !== W.play(d.rule, [f])[0]) && d.pad.filter(f => f !== x && f !== x - 1).every(f => W.play(d.door, [[f]])[0] !== f - k), what + ' every test but one shows that it isn’t half'); }      // 7 → 3 is also half of 7, rounded down
  ok(away >= n * 0.35 && away <= n * 0.65 && both.has('+'), `same, level 2: ${away} of ${n} boxes take away`); console.log(`same, level 2: ${away} of ${n} boxes take away`); }

/* ---------- the run: any wrong answer ends well ---------- */
const ends = {}; { const r = TR.rng(5); let n = 0;
  for (const idea of P.ideas) for (let s = 1; s <= 6; s++) {
    const lv = r.range(idea.lv[0], idea.lv[1]), it = TR.make(TYPE, idea.id, lv, s * 31); if (!it) continue; const d = it.data; let w = P.start(it); it.daily = s % 3 === 0;
    for (let i = r.int(d.tests + 1); i > 0; i--) { const f = r.pick(P.pool(it)); w = P.tap(it, d.kind === 'beat' ? w : Object.assign({}, w, { x: d.kind === 'tray' ? d.pad.findIndex(t => same(t, f[0])) : f[0], y: d.y ? f[1] : w.y }), d.kind === 'beat' ? (f[0] ? 'press' : 'wait') : 'feed'); }
    w = P.tap(it, w, 'main'); const alive = W.track(d.lib, P.seqOf(it, w), W.play(d.rule, P.seqOf(it, w))).map(m => said(it, m.e)).filter(a => !same(a, it.answer) && a.every(v => v >= 0 && v < 100));
    const wrong = [it.trap && it.trap.answer, alive.length ? r.pick(alive) : null, it.answer.map(v => d.kind === 'num' || d.kind === 'tray' ? v + 1 : 1 - Math.min(1, v)), it.answer.map(() => d.kind === 'num' ? 97 : 1)].filter(a => a && !same(a, it.answer));
    for (const a of wrong) {
      const f = Object.assign({}, w, { a }), x = P.run(it, a, f), keep = JSON.stringify(f); n++;
      if (alive.some(b => same(a, b))) ok(x.end === 'heavier' || (x.end === 'breaks' && x.steps[x.steps.length - 1].at === 'more'), `${it.recipe} answer ${a}: a rule that fits every run is told that it doesn't: ${x.say}`); ends[x.end] = (ends[x.end] || 0) + 1;
      const what = `${it.recipe} answer ${a}: `; ok(['breaks', 'none', 'heavier'].includes(x.end), what + x.end); ok(rows(x.say, 27) <= 2 && x.say.split(/\s+/).length <= 14, what + 'say: ' + x.say);
      const ats = new Set([...P.plate(it, f, { w: 336, h: 246 }).matchAll(/data-at="([^"]+)"/g)].map(m => m[1])); for (const q of x.steps) ok(ats.has(q.at), what + 'no place ' + q.at);
      if (x.end === 'breaks') ok(x.steps[x.steps.length - 1].ok === false, what + 'last step');
      ok(x.work.mode === 'test' && P.left(it, x.work) >= 1, what + 'nothing left to test'); ok(!x.work.fed.some(q => q !== 'r' && d.kind !== 'tray' && d.kind !== 'beat' && !P.pool(it).some(z => same(z, q))), what + 'the asked one was fed');
      ok(JSON.stringify(f) === keep, 'run changed the work');
    }
  }
  console.log('\nrun of ' + n + ' wrong answers: ' + JSON.stringify(ends)); }

/* ---------- an answer from before is replaced, never made longer ---------- */
/* after a solve with more tests than `good`: how many can settle it, and only then */
let pars = 0; for (const i of P.ideas) for (let l = i.lv[0]; l <= i.lv[1]; l++) for (let s = 1; s <= 6; s++) {
  const it = TR.make(TYPE, i.id, l, s); if (!it) continue; const d = it.data, few = d.good.filter(f => f !== 'r').length, w = P.fill(it, it.answer), more = d.pad.map(x => d.kind === 'tray' || !d.y ? [x] : null).filter(f => f && !d.good.concat(d.shown).some(g => TR.same(g, f)));
  P.plate(it, w, { w: 366, h: 480 }); ok(P.run(it, it.answer, w).say === d.win, `${i.id} ${l}: with the fewest tests it says only its sentence`); if (!more.length || d.reset || d.kind === 'beat' || few >= d.tests) continue;
  const w2 = Object.assign({}, w, { fed: w.fed.concat([more[0]]) }), x = P.run(it, it.answer, w2).say, m = /^(.*?)(?: (One|Two|Three|Four|Five) tests? can settle it\.)?$/.exec(x); ok(m[1] === d.win && (!m[2] || ['', 'One', 'Two', 'Three', 'Four', 'Five'].indexOf(m[2]) === few) && x.length <= 90, `${i.id} ${l}: ${x}`); if (m[2]) pars++;
}
ok(pars > 20, `the par is said (${pars} times)`);
{ const T = (it, w, ...ids) => ids.reduce((q, id) => P.tap(it, q, id), w); let it = TR.scripted(TYPE, 'lamp'), w = T(it, P.start(it), 'main', 'd2');
  w = P.run(it, P.value(it, w), w).work; ok(w.mode === 'test' && w.a[0] === 2 && w.old[0] === 1, 'the old answer stands there pale'); w = T(it, w, 'main', 'd8'); ok(same(P.value(it, w), [8]), 'after a miss 8 replaces 2, it is ' + P.value(it, w)); w = T(it, w, 'd1'); ok(P.value(it, w)[0] === 81, 'the second digit is added'); w = T(it, w, 'back', 'main', 'd5'); ok(P.value(it, w)[0] === 5, 'after more tests, too');
  it = TR.make(TYPE, 'tempers', 7, 1); w = T(it, P.start(it), 'main', 'd1', 'd2', 'main', 'd7'); ok(same(P.value(it, w), [12, 7]) && P.main(it, w).final, 'two numbers'); w = T(it, w, 'q0', 'd3'); ok(P.value(it, w)[0] === 3, 'coming back to a field replaces it'); w = P.run(it, [3, 7], w).work; w = T(it, w, 'main', 'q1', 'd4'); ok(same(P.value(it, w), [3, 4]) && same(w.old, [1, 0]), 'only the changed one is new');
  w = T(it, w, 'q0', 'del'); ok(P.value(it, w)[0] === null && !P.main(it, w).ready && P.main(it, w).why, 'delete empties an old answer');
  it = TR.make(TYPE, 'thirds', 5, 1); w = P.run(it, [0, 0, 0], P.fill(it, [0, 0, 0])).work; w = T(it, w, 'main', 'v1'); ok(w.i === 1 && same(w.a, [1, 0, 0]), 'lamps go on to the next old answer'); }

/* ---------- script, controls, taps ---------- */
for (const name of [...Object.keys(P.script), 'controls']) { const it = TR.scripted(TYPE, name); for (const b of lint(it)) ok(false, name + ': ' + b); ok(same(TR.remake(it.recipe), it), name + ' remake'); if (it.sister) ok(P.ideas.some(i => i.id === it.sister), name + ' sister'); }
{ const it = TR.scripted(TYPE, 'lamp'), x = lightest(it, []); ok(x.length === 1 && x[0][0] === 8, 'lamp: the shown runs alone say 8, they say ' + JSON.stringify(x)); ok(same(TR.scripted(TYPE, 'plusdouble').answer, lightest(TR.scripted(TYPE, 'plusdouble'), [])[0]), 'plusdouble'); }
{ const it = TR.scripted(TYPE, 'controls'); let w = P.start(it); for (const g of it.guide) { if (g.at !== 'main') ok((P.tools(it, w, { w: 336 }).match(new RegExp(`data-do="${g.at}"(?! disabled)`))), 'guide points at ' + g.at); if (g.at === 'main' && P.main(it, w).final) break; w = P.tap(it, w, g.at); } ok(P.judge(it, P.value(it, w)).right, 'the guide leads to the answer'); }
for (const i of P.ideas.filter(i => i.law)) { const L = TR.laws[i.law.id], W = i.law.holds.length ? i.law : TR.lawlines['probe.' + i.id]; ok(L && W && L.say.length === W.holds.length, i.id + ': one entry per sentence'); if (L && W) { ok(W.holds[0] === 1, i.id + ': the law holds'); W.holds.forEach((h, j) => ok(h || W.breaks[j], `${i.id}: no reason for sentence ${j}`)); } }

/* ---------- the Daily Machine ---------- */
if (TR.dailyDays) {
  const days = TR.dailyDays; ok(days.length >= 500, 'five hundred days: ' + days.length); ok(TR.hash(JSON.stringify(days.slice(0, 60))) === 2044769796, 'the first sixty days were given out: they stay as they are'); const used = new Set(); let before = null;
  days.forEach((day, n) => { const its = day.map(q => TR.remake(q)); ok(its.every(Boolean) && same(its.map(i => i && i.level), [3, 8, 12]), `day ${n + 1} can be rebuilt`); if (!its.every(Boolean)) return;
    day.forEach(q => { ok(!used.has(q), 'twice: ' + q); used.add(q); }); if (before) its.forEach((it, j) => ok(it.idea !== before[j].idea && !same(it.data.look, before[j].data.look), `day ${n + 1}: same idea or looks as the day before`)); before = its; });
}
console.log(`\n${((performance.now() - t0) / 1000).toFixed(0)} s`);
end('probe');
