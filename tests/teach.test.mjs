/* Teach the sorter: node tests/teach.test.mjs [seeds]. Every idea on every level against the contract, a second Sorter written here from the sentences on the screen, and how often luck or a dumb habit teaches the rule. */
import { load, ok, end } from './load.mjs';
const TR = load(), type = 'teach.figures', P = TR.places.teach, W = TR.worlds.figures, SEEDS = +process.argv[2] || 150, once = new Set(), say = (c, w) => { if (!c && once.has(w)) return; if (!c) once.add(w); ok(c, w); };

/* ---------- the ladder: a player has met a kind of rule on an earlier level before the Sorter can believe it ---------- */
const LADDER = ['is', 'not', 'and', 'nand', 'or', 'corners', 'must', 'xor'], met = {}; for (const i of P.ideas) { const it = TR.make(type, i.id, i.lv[0], 1), k = it && it.data.rule[0]; if (k) met[k] = Math.min(met[k] || 99, i.lv[0]); }
LADDER.forEach((k, i) => ok(met[k] && (!i || met[k] >= met[LADDER[i - 1]]), k + ' comes before its turn'));
/** Do two cards in a pocket or on the tray cover each other, or does one stick out? */
function covered(html, box) {
  for (const part of html.split(/<div class="(?:well|tray)"/).slice(1)) { const c = [...part.matchAll(/class="fcard[^>]*?left:(-?\d+)px;top:(-?\d+)px;width:(\d+)px;height:(\d+)px/g)].map(m => m.slice(1).map(Number)); for (let i = 0; i < c.length; i++) for (let j = 0; j < i; j++) if (c[i][0] < c[j][0] + c[j][2] && c[j][0] < c[i][0] + c[i][2] && c[i][1] < c[j][1] + c[j][3] && c[j][1] < c[i][1] + c[i][3]) return true; const h = /height:(\d+)px/.exec(part); if (c.some(x => x[0] < 0 || x[1] < 0 || x[1] + x[3] > +h[1] + 1)) return true; }
  const w = [...html.matchAll(/class="pocket[^>]*?width:(\d+)px/g)].reduce((n, m) => n + +m[1], 0); return w > Math.min(box.w, box.wide ? 320 : 460);
}
const BOXES = [{ w: 366, h: 618 }, { w: 336, h: 334 }, { w: 336, h: 401 }, { w: 256, h: 284, wide: true }, { w: 560, h: 540 }];

/* ---------- a second Sorter: rules as functions, built here from words. Shares nothing with js/places/teach.js ---------- */
const V = [[0, 1, 2, 3], [0, 1, 2], [0, 1, 2], [1, 2, 3, 4]], is = (f, v) => a => a[f] === v, L = [];
for (let f = 0; f < 4; f++) for (const v of V[f]) { L.push({ w: 1, t: is(f, v), shape: f === 0 }, { w: 2, t: a => !is(f, v)(a), shape: f === 0, but: true }); for (let g = 0; g < 4; g++) if (g !== f) for (const u of V[g]) { const p = is(f, v), q = is(g, u); L.push({ w: 7, t: a => !p(a) || q(a) }); if (g > f) L.push({ w: 3, t: a => p(a) && q(a) }, { w: 4, t: a => !(p(a) && q(a)) }, { w: 5, t: a => p(a) || q(a) }, { w: 8, t: a => p(a) !== q(a) }); } }
for (const f of [0, 3]) for (const v of V[f]) for (const u of V[f]) if (u > v) L.push({ w: 5, t: a => a[f] === v || a[f] === u });
L.push({ w: 6, t: a => a[3] === [0, 4, 3, 4][a[0]] });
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
    // the fewest cards, found again by the second Sorter; the number on the screen is this, one more on levels 1 to 4 (strangers: 1 and 2)
    if (seed <= 40) { let par = 0; for (let k = 1; k <= d.budget && !par; k++) if (sets(free, k).some(s => learned(d, d.given.concat(s)))) par = k; say(par === d.budget - (level < 3 || (level < 5 && idea.id !== 'strangers') ? 1 : 0), `${name} seed ${seed}: ${d.budget} cards on the screen, the second Sorter needs ${par}`); for (const s of sets(free, d.budget)) say(learned(d, d.given.concat(s)) === taught(s), `${name} seed ${seed}: the two Sorters differ on ${s}`);
      for (const [n, s] of [[par, sets(free, par).find(taught)], [par + 1, par < d.budget && sets(free, par + 1).find(taught)]]) if (s) { P.plate(it, P.fill(it, s), { w: 366, h: 480 }); const m = /^(?:(One|Two|Three|Four|Five|Six) cards? (?:was|were) enough\. It has your rule\.|It has your rule\. (One|Two|Three|Four|Five|Six) cards? would have done\.)$/.exec(P.run(it, s, P.fill(it, s)).say), k = x => ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six'].indexOf(x); say(m && (n === par ? k(m[1]) === n : k(m[2]) === par), `${name} seed ${seed}: with ${n} cards it says ${m && m[0]}`); } }
    if (it.trap) say(P.refuted(it, it.trap.answer), name + ': the trap is not refuted'); traps[name] = (traps[name] || 0) + !!it.trap;
    const all = sets(free, d.budget), lucky = all.filter(taught).length / all.length; luck += lucky; const goes = i => W.yes.fits(d.rule, d.cards[i]), ins = free.filter(goes), outs = free.filter(i => !goes(i));
    b.all++; b.luck += lucky; b.first += taught(free.slice(0, d.budget)); b.ins += taught(ins.slice(0, d.budget)); const mix = []; for (let k = 0; mix.length < d.budget; k++) { if (ins[k] !== undefined) mix.push(ins[k]); if (outs[k] !== undefined && mix.length < d.budget) mix.push(outs[k]); } b.mixed += taught(mix.sort((x, y) => x - y));
    // no card covers another, on any screen, while choosing, during the run and in the explanation
    if (seed <= 12) for (const box of BOXES) { const a = it.answer, w = P.fill(it, a), look = (h, what) => say(!covered(h, box), `${name} seed ${seed} ${box.w}×${box.h}: a card is covered (${what})`); look(P.plate(it, w, box) + P.tools(it, w, box), 'choosing'); for (const [k, x] of [['right', P.run(it, a, w)], ['trap', P.run(it, it.trap.answer, P.fill(it, it.trap.answer))], ['told', P.tell(it)]]) { for (const st of x.steps) look(st.show, k); look(P.plate(it, x.work, box), k + ', afterwards'); } P.plate(it, P.start(it), BOXES[0]); }
    // the sentence afterwards is true on the screen: what it calls the only thing in common is that
    { const c = d.given.concat(it.answer).map(i => d.cards[i]), IN = c.filter(a => W.yes.fits(d.rule, a)); if (/only the \w+ (is the same|with the first)/.test(P.why(it))) say(IN.length === 2 && alike(IN[0], IN[1]) === 1, name + ' seed ' + seed + ': more than one thing is the same'); if (idea.id === 'corners') for (const m of P.why(it).split('. ')[0].toLowerCase().matchAll(/(two|three|four) (circle|square|triangle|diamond)s/g)) say(c.some(a => W.nums(a[3]) === m[1] && W.word(0, a[0]) === m[2]), name + ': names a card that was not shown'); }
    // whatever is shown, the run ends with a card in the wrong place or with everything sorted
    for (const s of seed <= 25 ? all.slice(0, 30) : []) { const r = P.run(it, s, { given: s }), right = taught(s); say(right === (r.end === 'right'), name + ': run and judge differ'); say(TR.same(P.value(it, r.work), s), name + ': the run changes the answer'); const kind = right ? null : P.S.belief(d, P.S.mask(d.given.concat(s))); if (kind) say(met[kind[0]] <= level, name + ': believes a rule nobody has met: ' + kind); say(r.say.split(/\s+/).length <= 14, name + ': long line: ' + r.say); say(right ? r.steps.every(x => x.ok) : r.steps[r.steps.length - 1].ok === false && /wrong/.test(r.steps[r.steps.length - 1].show), name + ': the run does not stop at a wrong card'); }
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
