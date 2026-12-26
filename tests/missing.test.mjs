/* Missing piece: node tests/missing.test.mjs [seeds]. Every idea on every level against the contract, a second solver written here from plain sentences, and the share of puzzles that a quick player gets without looking for a rule. */
import { load, ok, end } from './load.mjs';
const TR = load(), type = 'missing.figures', P = TR.places.missing, W = TR.worlds.figures, SEEDS = +process.argv[2] || 150, once = new Set(), say = (c, w) => { if (!c && once.has(w)) return; if (!c) once.add(w); ok(c, w); };

const STRICT = { likes: 1, shared: 1 };        // here every question about the first two must agree; elsewhere the plain sentences
/* ---------- the second solver: simple sentences about rows and columns. Shares nothing with js/worlds/figures.js ---------- */
const flip = t => t[0].map((_, j) => t.map(r => r[j]));
/** Every value a simple sentence gives for the gap if the sentence is true for all whole lines. */
function rivals(t, gap, f) {
  const out = [], look = (tab, i, j, name) => {
    const v = tab.map(r => r.map(a => a ? a[f] : null)), me = v[i], n = me.length, whole = v.filter((r, k) => k !== i && r.every(x => x !== null)), add = (id, all, x) => { if (all && x !== null && x !== undefined && !Number.isNaN(x)) out.push([name + ' ' + id, x]); };
    const seen = me.map((x, k) => [x, k]).filter(x => x[0] !== null); if (!seen.length || whole.length < 2) return;
    add('same', whole.every(r => r.every(x => x === r[0])) && seen.every(x => x[0] === seen[0][0]), seen[0][0]);
    if (f) for (const d of [1, -1]) add('step ' + d, whole.every(r => r.every((x, k) => x === r[0] + k * d)) && seen.every(x => x[0] - x[1] * d === seen[0][0] - seen[0][1] * d), seen[0][0] + (j - seen[0][1]) * d);
    const set = [...new Set(whole.flat())]; if (n > 2 && set.length === n && seen.length === n - 1) add('once', whole.every(r => new Set(r).size === n) && new Set(seen.map(x => x[0])).size === n - 1 && seen.every(x => set.includes(x[0])), set.find(x => !me.includes(x)));
    if (n === 3 && j === 2) { add('like the first', whole.every(r => r[2] === r[0]), me[0]); add('like the second', whole.every(r => r[2] === r[1]), me[1]); if (f === 3) { add('together', whole.every(r => r[2] === r[0] + r[1]), me[0] + me[1]); add('take away', whole.every(r => r[2] === r[0] - r[1]), me[0] - me[1]); } if (f) for (const d of [1, -1]) add('second and ' + d, whole.every(r => r[2] === r[1] + d), me[1] + d); }
    if (f === 3 && seen.length === n - 1) { const s = r => r.reduce((a, b) => a + b, 0); add('same total', whole.every(r => s(r) === s(whole[0])), s(whole[0]) - s(me.map(x => x || 0))); }
    if (n > 2) { const M = r => JSON.stringify(r.slice().sort()); if (seen.length === n - 1 && new Set(whole[0]).size > 1 && whole.every(r => M(r) === M(whole[0]))) { const left = whole[0].slice(); let fits = true; for (const [x] of seen) { const k = left.indexOf(x); if (k < 0) fits = false; else left.splice(k, 1); } add('same mix', fits, left[0]); } }
    if (n === 3 && f && seen.length === 2) { const e = j === 1 ? (me[0] + me[2]) / 2 : j ? 2 * me[1] - me[0] : 2 * me[1] - me[2]; add('even steps', whole.every(r => r[2] - r[1] === r[1] - r[0]) && Number.isInteger(e), e); }
    if (n === 3 && f === 3 && seen.length === 2 && whole.every(r => r[2] === Math.abs(r[0] - r[1]))) for (const x of [1, 2, 3, 4]) { const r = me.map(y => y === null ? x : y); add('difference', r[2] === Math.abs(r[0] - r[1]), x); }
    // questions about the first two of three that decide the third
    if (name === 'row' && n === 3 && j === 2 && whole.length > 2 && me[0] !== null && me[1] !== null) for (let g = 0; g < 4; g++) {
      const two = tab.map(r => r[0] && r[1] ? [r[0][g], r[1][g]] : null), others = tab.map((_, k) => k).filter(k => k !== i && two[k] && v[k][2] !== null), ask = (id, q, need) => { const by = {}; let fits = true, again = 0; for (const k of others) { const a = q(two[k]); if (by[a] === undefined) by[a] = v[k][2]; else if (by[a] === v[k][2]) again++; else fits = false; } add(id + ' ' + W.names[g], fits && again >= need && new Set(Object.values(by)).size > 1, by[q(two[i])]); };
      ask('two alike in', x => x[0] === x[1], 1); ask('second has', x => x[1], 1); ask('both together', x => x.slice().sort().join(), 1); for (let x = W.lo[g]; x <= W.hi[g]; x++) ask('one of them has ' + x, y => y.includes(x), 1);
    }
    // two kinds of rows: what one kind has in common decides which way they go
    if (f && n === 2) for (let g = 0; g < 4; g++) { const kind = tab.map(r => { const s = r.filter(Boolean).map(a => a[g]); return g === f ? s[0] : s.every(x => x === s[0]) ? s[0] : null; }), d = v.map(r => r[1] === null || r[0] === null ? null : r[1] - r[0]), by = {}; let fits = true; kind.forEach((k, r) => { if (k === null) fits = false; else if (d[r] !== null) { if (by[k] !== undefined && by[k] !== d[r]) fits = false; by[k] = d[r]; } }); if (fits && by[kind[i]] !== undefined) add('kind ' + g, true, me[0] + by[kind[i]]); }
  };
  look(t, gap[0], gap[1], 'row'); look(flip(t), gap[1], gap[0], 'column');
  return out.filter(x => x[1] >= W.lo[f] && x[1] <= W.hi[f]);
}

const share = {}, traps = {}; let times = [], free = 0, slips = 0;
for (const idea of P.ideas) for (let level = idea.lv[0]; level <= idea.lv[1]; level++) {
  const name = idea.id + ' ' + level, looks = new Set(), n = { start: 0, above: 0, quick: 0, down: 0, rare: 0, change: 0, again: 0, solved: 0, all: 0 }; let twice = 0, trap = 0;
  for (let seed = 1; seed <= SEEDS; seed++) {
    const t0 = performance.now(), it = TR.make(type, idea.id, level, seed); times.push(performance.now() - t0); if (!it) { say(false, name + ': nothing for seed ' + seed); continue; }
    for (const b of TR.lint(it)) say(false, name + ' seed ' + seed + ': ' + b);
    say(TR.same(TR.remake(it.recipe), it), name + ': does not come back from its recipe'); if (seed <= 40) { const k = JSON.stringify(it.data.t); if (looks.has(k)) twice++; looks.add(k); }
    const { t, gap } = it.data, a = it.answer, same = x => !!x && W.look(x) === W.look(a); n.all++;
    for (let f = 0; f < 4; f++) { const r = rivals(t, gap, f), other = r.filter(x => x[1] !== a[f] && (STRICT[idea.id] || !/ (two alike|second has|both together|one of them|even|difference)/.test(x[0]))); say(!other.length, `${name} seed ${seed}: “${other[0] && other[0][0]}” fits the ${W.names[f]} and says ${other[0] && other[0][1]}`); if (r.length && f === 0) n.solved++; }
    if (it.trap) { trap++; say(P.refuted(it, it.trap.answer), name + ': the trap is not refuted'); }
    if (idea.law) { say(it.law && it.law.id === idea.law.id && it.law.without, name + ': no wrong door'); say(TR.same(it.trap.answer, it.law.without), name + ': trap and wrong door differ'); }
    // every wrong piece one touch away gets a run whose line fits
    for (let f = 0; f < 4; f++) for (let v = W.lo[f]; v <= W.hi[f]; v++) { if (seed > 40 || v === a[f]) continue; const x = a.slice(); x[f] = v; const r = P.run(it, x, { p: x }); say(r.say.split(/\s+/).length <= 14, name + ': long line: ' + r.say); say(r.end !== 'right' && (r.end === 'none' || r.steps.length > 0), name + ': empty run'); say(r.end !== 'breaks' || r.steps[r.steps.length - 1].ok === false, name + ': the run does not stop'); say(r.end !== 'heavier' || r.steps.every(s => s.ok), name + ': heavier with a bad step'); if (r.end === 'heavier') { free++; say(rivals(t, gap, f).some(y => y[1] === v) || idea.law, `${name} seed ${seed}: “That fits too” for ${W.say(x)}, and no plain sentence says so`); } slips++; if (r.end === 'none') say(r.say.includes(['shape', 'filling', 'size', 'number'][f]), name + ': names another look than the wrong one'); }
    { const q = P.start(it).p; say(P.run(it, q, { p: q }).end !== 'heavier', `${name} seed ${seed}: “That fits too” for the untouched start`); }
    n.start += same(P.start(it).p); n.above += same(t[gap[0] - 1] && t[gap[0] - 1][gap[1]]); n.quick += same(P.quick(it.data)); n.rare += same(P.rarest(it.data)); n.change += same(P.above(it.data)); n.again += same(P.repeat(it.data)); n.down += same(P.quick({ t: flip(t), gap: [gap[1], gap[0]] }));
  }
  say(!twice, name + ': ' + twice + ' of the first 40 look alike'); share[name] = n; traps[name] = trap / n.all;
}
times.sort((a, b) => a - b); ok(times[times.length >> 1] < 30 && times[times.length - 1] < 200, 'too slow');
for (let level = 1; level <= 12; level++) { const l = TR.ideasFor('missing', level); ok(l.length >= 2, 'level ' + level + ' has ' + l.length + ' ideas'); if (level > 4) { const s = l.map(i => traps[i.id + ' ' + level]); ok(TR.sum(s) / s.length >= 0.5, `level ${level}: only ${Math.round(100 * TR.sum(s) / s.length)} % with a false scent`); } }
const pc = (x, n) => Math.round(100 * x / n) + ' %', by = {}; for (const [k, n] of Object.entries(share)) { const l = +k.split(' ')[1], b = by[l] = by[l] || { start: 0, above: 0, quick: 0, down: 0, rare: 0, change: 0, again: 0, all: 0 }; for (const q in b) b[q] += n[q]; }
console.log('level: untouched · copy the one above · do what the first whole row does · … the first whole column · rarest value of every look · change of the row above · last change once more'); for (const l in by) { const b = by[l]; console.log(`  ${l}: ${pc(b.start, b.all)} · ${pc(b.above, b.all)} · ${pc(b.quick, b.all)} · ${pc(b.down, b.all)} · ${pc(b.rare, b.all)} · ${pc(b.change, b.all)} · ${pc(b.again, b.all)}`); ok(b.start / b.all <= 0.05, 'untouched start on level ' + l); ok(Object.values(b).every(Number.isFinite), 'a share was not measured on level ' + l); if (l > 3) { for (const q of ['rare', 'change', 'again']) ok(b[q] / b.all <= 0.4, q + ' on level ' + l); ok(b.above / b.all <= 0.4, 'the piece above on level ' + l); ok(b.quick / b.all <= 0.4, 'first row’s change on level ' + l); ok(b.down / b.all <= 0.4, 'first column’s change on level ' + l); } }
for (const s of ['darker', 'full', 'controls']) { const it = TR.scripted(type, s); ok(it && !TR.lint(it).length, s + ': ' + (it && TR.lint(it))); ok(it && TR.same(TR.remake(it.recipe), it), s + ' comes back'); if (it) for (let f = 0; f < 4; f++) ok(rivals(it.data.t, it.data.gap, f).every(x => x[1] === it.answer[f]), s + ': a second reading'); }
{ const f = TR.scripted(type, 'full'), row = r => r.map(a => a ? a[3] : a); ok(TR.same(f.data.t.map(row), [[2, 3, 4], [4, 3, 2], [3, 2, 1], [1, 0, null]]) && f.answer[3] === 3 && f.law.open && TR.same(f.law.holds, [1, 0, 1, 0]), 'full is the table of round 2'); }
{ const c = TR.scripted(type, 'controls'); let w = P.start(c); for (const g of c.guide) if (g.at !== 'main') w = P.tap(c, w, g.at); ok(P.judge(c, P.value(c, w)).right, 'the guide of controls leads to the answer'); }
/* after the last look, 26 December 2026: six rows of two, each goes one of two ways. Who doesn't ask what decides is right about half the time, whatever he goes by (it was 85 of 100 against the row above, and 100 of 100 with what most rows do) */
{ const THUMB = { 'against the row above': d => -d[4], 'against the first row': d => -d[0], 'as the row above': d => d[4], 'as the first row': d => d[0], 'as most rows': d => Math.sign(TR.sum(d)), 'against most rows': d => -Math.sign(TR.sum(d)), 'one more': () => 1, 'one fewer': () => -1 }; for (const id of ['sameStart', 'loud']) { const hit = {}; let n = 0; for (const level of [7, 8]) for (let s = 1; s <= 300; s++) { const it = TR.make(type, id, level, 5000 + s); if (!it) continue; const t = it.data.t, d = t.slice(0, 5).map(r => r[1][3] - r[0][3]), w = it.answer[3] - t[5][0][3]; n++; for (const k in THUMB) hit[k] = (hit[k] || 0) + (THUMB[k](d) === w); } for (const k in THUMB) ok(hit[k] / n <= 0.6, `${id}: “${k}” is right in ${Math.round(100 * hit[k] / n)} of 100`); } }
for (const l of [11, 12]) { const it = TR.make(type, 'nextSays', l, 5), t = it.data.t, g = it.data.gap; ok(/one is filled like the first\.$/.test(it.data.why) && it.answer[1] === t[g[0]][0][1], 'nextSays: the filling of the last piece is explained'); }
const keys = P.ideas.filter(i => i.law && i.law.id === 'key'); ok(keys.length >= 2 && keys.some(i => i.law.turned), 'two ideas with the law key, one turned');
console.log(`“That fits too” for ${free} of ${slips} pieces with one wrong look`);
console.log(`${P.ideas.length} ideas · ${times.length} puzzles · median ${times[times.length >> 1].toFixed(1)} ms · slowest ${times[times.length - 1].toFixed(0)} ms`); end('missing');
