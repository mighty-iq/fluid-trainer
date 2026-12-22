/* Teach the sorter: node tests/teach.test.mjs [seeds]. Every idea on every level against the contract, a second Sorter written here from the sentences on the screen, and how often luck or a dumb habit teaches the rule. */
import { load, ok, end } from './load.mjs';
const TR = load(), type = 'teach.figures', P = TR.places.teach, W = TR.worlds.figures, SEEDS = +process.argv[2] || 150, once = new Set(), say = (c, w) => { if (!c && once.has(w)) return; if (!c) once.add(w); ok(c, w); };

/* ---------- a second Sorter: rules as functions, built here from words. Shares nothing with js/places/teach.js ---------- */
const V = [[0, 1, 2, 3], [0, 1, 2], [0, 1, 2], [1, 2, 3, 4]], is = (f, v) => a => a[f] === v, L = [];
for (let f = 0; f < 4; f++) for (const v of V[f]) { L.push({ w: 1, t: is(f, v), shape: f === 0 }, { w: 2, t: a => !is(f, v)(a), shape: f === 0, but: true }); for (let g = 0; g < 4; g++) if (g !== f) for (const u of V[g]) { const p = is(f, v), q = is(g, u); L.push({ w: 5, t: a => !p(a) || q(a) }); if (g > f) L.push({ w: 3, t: a => p(a) && q(a) }, { w: 4, t: a => !(p(a) && q(a)) }, { w: 4, t: a => p(a) || q(a) }, { w: 5, t: a => p(a) !== q(a) }); } }
for (const v of V[0]) for (const u of V[0]) if (u > v) L.push({ w: 3, t: a => a[0] === v || a[0] === u, shape: true });
L.push({ w: 5, t: a => a[3] === [0, 4, 3, 4][a[0]] });
/** What the Sorter can still believe that is as light as the true rule or lighter, as answers for all cards; `true` only if nothing but the true rule is left. */
const heads = new Map();
function learned(d, shown) {
  const id = JSON.stringify([d.rule, d.cards, d.habit]); let h = heads.get(id); if (!h) { if (heads.size > 50) heads.clear(); heads.set(id, h = open(d)); }
  const count = d.habit === 'deaf' ? shown.filter(i => h.truth[i]) : shown; if (!count.length) return false;
  return !h.rivals.some(says => count.filter(i => says[i] !== h.truth[i]).length <= (d.habit === 'accident' ? 1 : 0));
}
function open(d) {
  const truth = d.cards.map(a => W.yes.fits(d.rule, a)), key = l => l.map(Number).join(''), weight = r => d.habit === 'shape' && r.shape ? r.w / 100 : d.habit === 'but' && r.but ? 0.5 : r.w;
  const rules = L.map(r => ({ w: weight(r), says: d.cards.map(r.t) })).filter(r => new Set(r.says).size === 2), own = Math.min(...rules.filter(r => key(r.says) === key(truth)).map(r => r.w));
  return { truth, rivals: [...new Map(rules.filter(r => r.w <= own && key(r.says) !== key(truth)).map(r => [key(r.says), r.says])).values()] };
}
const sets = (list, k) => k ? list.flatMap((x, i) => sets(list.slice(i + 1), k - 1).map(s => [x].concat(s))) : [[]];
const alike = (a, b) => a.filter((x, f) => x === b[f]).length;

let times = []; const by = {}, traps = {};
for (const idea of P.ideas) for (let level = idea.lv[0]; level <= idea.lv[1]; level++) {
  const name = idea.id + ' ' + level, looks = new Set(); let twice = 0, n = 0, luck = 0; const b = by[level] = by[level] || { all: 0, luck: 0, ins: 0, first: 0, mixed: 0 };
  for (let seed = 1; seed <= SEEDS; seed++) {
    const t0 = performance.now(), it = TR.make(type, idea.id, level, seed); times.push(performance.now() - t0); if (!it) { say(false, name + ': nothing for seed ' + seed); continue; }
    for (const x of TR.lint(it)) say(false, name + ' seed ' + seed + ': ' + x);
    say(TR.same(TR.remake(it.recipe), it), name + ': does not come back from its recipe'); if (seed <= 40) { const k = JSON.stringify(it.data); if (looks.has(k)) twice++; looks.add(k); }
    const d = it.data, free = d.cards.map((_, i) => i).filter(i => !d.given.includes(i)), taught = s => P.judge(it, s).right; n++;
    // the fewest cards, found again by the second Sorter; the number on the screen is this, one more on levels 1 to 4
    if (seed <= 40) { let par = 0; for (let k = 1; k <= d.budget && !par; k++) if (sets(free, k).some(s => learned(d, d.given.concat(s)))) par = k; say(par === d.budget - (level < 5 ? 1 : 0), `${name} seed ${seed}: ${d.budget} cards on the screen, the second Sorter needs ${par}`); for (const s of sets(free, d.budget)) say(learned(d, d.given.concat(s)) === taught(s), `${name} seed ${seed}: the two Sorters differ on ${s}`); }
    if (it.trap) say(P.refuted(it, it.trap.answer), name + ': the trap is not refuted'); traps[name] = (traps[name] || 0) + !!it.trap;
    const all = sets(free, d.budget), lucky = all.filter(taught).length / all.length; luck += lucky; const goes = i => W.yes.fits(d.rule, d.cards[i]), ins = free.filter(goes), outs = free.filter(i => !goes(i));
    b.all++; b.luck += lucky; b.first += taught(free.slice(0, d.budget)); b.ins += taught(ins.slice(0, d.budget)); const mix = []; for (let k = 0; mix.length < d.budget; k++) { if (ins[k] !== undefined) mix.push(ins[k]); if (outs[k] !== undefined && mix.length < d.budget) mix.push(outs[k]); } b.mixed += taught(mix.sort((x, y) => x - y));
    // whatever is shown, the run ends with a card in the wrong place or with everything sorted
    for (const s of seed <= 25 ? all.slice(0, 30) : []) { const r = P.run(it, s, { given: s }), right = taught(s); say(right === (r.end === 'right'), name + ': run and judge differ'); say(r.say.split(/\s+/).length <= 14, name + ': long line: ' + r.say); say(right ? r.steps.every(x => x.ok) : r.steps[r.steps.length - 1].ok === false && /wrong/.test(r.steps[r.steps.length - 1].show), name + ': the run does not stop at a wrong card'); }
  }
  say(!twice, name + ': ' + twice + ' of the first 40 look alike'); say(luck / n <= (level < 5 ? 0.5 : 0.15), name + ': luck ' + (luck / n).toFixed(2));
}
times.sort((a, b) => a - b); ok(times[times.length >> 1] < 30 && times[times.length - 1] < 200, 'too slow: ' + times[times.length - 1]);
for (let level = 1; level <= 12; level++) ok(TR.ideasFor('teach', level).length >= 2, 'level ' + level + ' has fewer than two ideas');
const pc = (x, n) => Math.round(100 * x / n) + ' %'; console.log('level: any cards (luck) · the first ones · only cards that go in · one in, one out, …');
for (const l in by) { const b = by[l]; console.log(`  ${l}: ${pc(b.luck, b.all)} · ${pc(b.first, b.all)} · ${pc(b.ins, b.all)} · ${pc(b.mixed, b.all)}`); if (l > 4) for (const q of ['luck', 'first', 'mixed', 'ins']) ok(b[q] / b.all <= 0.4, `level ${l}: “${q}” teaches ${pc(b[q], b.all)}`); }
for (const s of ['shown', 'alone', 'controls']) { const it = TR.scripted(type, s); ok(it && !TR.lint(it).length, s + ': ' + (it && TR.lint(it))); ok(it && TR.same(TR.remake(it.recipe), it), s + ' comes back'); ok(learned(it.data, it.data.given.concat(it.answer)), s + ': the second Sorter learns it too'); if (it.guide) { let w = P.start(it); for (const g of it.guide) if (g.at !== 'main') w = P.tap(it, w, g.at); ok(P.judge(it, P.value(it, w)).right, s + ': the guide leads to the answer'); } }
{ const it = TR.scripted(type, 'shown'), box = { w: 366, h: 600 }; ok(/Small ones go in\.<\/b> <span>I’m sure/.test(P.plate(it, P.start(it), box)), 'at first it is sure about small ones'); ok(/Full ones go in\.<\/b> <span>I’m sure/.test(P.plate(it, P.tap(it, P.start(it), 'c2'), box)), 'after the big one it has the rule'); }
{ const it = TR.scripted(type, 'alone'), w = [0, 1, 2, 3].reduce((w, i) => P.tap(it, w, 'c' + i), P.start(it)); ok(w.given.length === 3 && w.note === 'full', 'no more cards than the deal'); ok(P.tap(it, w, 'c1').given.length === 2, 'a card can be taken back'); ok(!P.main(it, P.start(it)).ready, 'nothing to set at the start'); }
console.log(`${P.ideas.length} ideas · ${times.length} puzzles · median ${times[times.length >> 1].toFixed(1)} ms · slowest ${times[times.length - 1].toFixed(0)} ms`); end('teach');
