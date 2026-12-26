/* Do the same: node tests/order.test.mjs [seeds per idea and level, 150]. A second set of card functions, written on plain text, checks the world's own. */
import { load, ok, end } from './load.mjs';
const TR = load(), P = TR.places.order, W = TR.worlds.grids, T = 'order.grids', N = +process.argv[2] || 150, t0 = performance.now();

/* ---------- the same cards once more, on rows of text ---------- */
const G = s => s.split('/').map(r => [...r]), S = g => g.map(r => r.join('')).join('/'), clock = g => g[0].map((_, x) => g.map(r => r[x]).reverse());
const rowsLeft = g => g.map(r => { const k = r.filter(c => c !== '.'); return k.concat(Array(r.length - k.length).fill('.')); });
const quarter = (g, n) => { for (let i = 0; i < n; i++) g = clock(g); return g; };
const TURNS = { left: 0, bottom: 1, right: 2, top: 3 }, OPP = { left: 'right', right: 'left', top: 'bottom', bottom: 'top' };          // turns that bring this side to the left
const toLeft = (g, side, f) => quarter(f(quarter(g, TURNS[side])), (4 - TURNS[side]) % 4);
const tally = g => { const n = {}; g.flat().forEach(c => { if (c !== '.') n[c] = (n[c] || 0) + 1; }); return n; };
const top1 = n => { const m = Math.max(...Object.values(n)), l = Object.keys(n).filter(k => n[k] === m); return l.length === 1 ? l[0] : null; };
const wallCount = (g, side) => quarter(g, TURNS[side]).filter(r => r[0] !== '.').length, map = (g, f) => g.map((r, y) => r.map((c, x) => f(c, x, y)));
const CARD = {
  slide: (g, v, lamp) => { const s = v === 'lamp' ? lamp : v; return s ? toLeft(g, s, rowsLeft) : g; }, away: (g, v, lamp) => lamp ? toLeft(g, OPP[lamp], rowsLeft) : g,
  crowd: g => { const s = top1(Object.fromEntries(Object.keys(OPP).map(k => [k, wallCount(g, k)]))); return s ? toLeft(g, s, rowsLeft) : g; },
  mirror: g => g.map(r => r.slice().reverse()), flip: g => g.slice().reverse(), turn: g => clock(g), half: g => quarter(g, 2),
  gone: (g, v) => { const c = v === 'most' ? top1(tally(g)) : v; return map(g, x => x === c ? '.' : x); }, dye: (g, v) => { const c = v === 'most' ? top1(tally(g)) : v; return c ? map(g, x => x === '.' ? x : c) : g; },
  trade: (g, v) => map(g, x => x === v[0] ? v[1] : x === v[1] ? v[0] : x), twin: (g, v) => toLeft(g, v, h => h.map(r => r.map((c, x) => c !== '.' ? c : x + 1 < r.length ? r[x + 1] : '.'))),
  water: g => g.map((r, y) => y < g.length / 2 ? r : g[g.length - 1 - y]), toprow: g => map(g, (c, x, y) => y ? c : '.'), leftcol: g => map(g, (c, x) => x ? c : '.'),
  burn: (g, v, lamp) => lamp ? toLeft(g, lamp, h => map(h, (c, x) => x ? c : '.')) : g, invert: g => map(g, c => c === '.' ? '#' : '.')
};
const memo = new Map(), one1 = (c, text, lamp) => { const k = c + '|' + text + '|' + lamp; let t = memo.get(k); if (t === undefined) { if (memo.size > 3e5) memo.clear(); memo.set(k, t = S(CARD[c[0]](G(text), c[1], lamp))); } return t; };
const play = (cards, text, lamp) => cards.reduce((t, c) => one1(c, t, lamp), text);
const halfOf = text => { const g = G(text); return top1(Object.fromEntries(Object.keys(OPP).map(k => [k, quarter(g, TURNS[k]).reduce((n, r) => n + r.slice(0, r.length >> 1).filter(c => c !== '.').length, 0)]))); };
const level = (text, id) => id === 'crowd' ? !top1(Object.fromEntries(Object.keys(OPP).map(k => [k, wallCount(G(text), k)]))) : !top1(tally(G(text)));
const orders = (tray, n) => { const one = P.singles(tray); let all = [[]], out = []; for (let i = 0; i < n; i++) { all = all.flatMap(a => one.map(c => a.concat([c]))); out = out.concat(all); } return out; };

const r = TR.rng('cards'), every = Object.keys(W.cards).flatMap(id => (W.cards[id].vals || [undefined]).map(v => v === undefined ? [id] : [id, v]));
ok(Object.keys(CARD).sort().join() === Object.keys(W.cards).sort().join(), 'the test knows every card');
for (const card of every) for (let i = 0; i < 150; i++) {
  const z = r.range(4, 6), ink = card[0] === 'invert', text = S(Array.from({ length: z }, () => Array.from({ length: z }, () => r.chance(0.4) ? ink ? '#' : r.pick(['b', 'o', 'g']) : '.'))), lamp = r.pick([...W.sides, null]), a = W.parse(text, lamp), was = JSON.stringify(a), b = W.act(card, a);
  if (!ok(W.text(b) === play([card], text, lamp), `${card} on ${text} ${lamp}: ${W.text(b)} or ${play([card], text, lamp)}`)) break;
  if (!ok(JSON.stringify(a) === was && new Set(b.p.map(q => q.k)).size === b.p.length, card + ' changes its input or doubles a key')) break;
  const svg = W.draw(b, { w: 80, h: 80 }, { id: 'n', step: { prev: a, card } }), ks = [...svg.matchAll(/data-k="([^"]+)"/g)].map(m => m[1]);
  if (!ok(new Set(ks).size === ks.length && ks.length === b.p.length, card + ': pieces with the same data-k')) break;
}
for (const card of every) ok(W.name(card).length <= 40 && W.name(card).split(' ').length <= 8 && W.icon(card).startsWith('<svg') && W.short(card).length <= 20, 'name or picture of ' + card);

/* ---------- the fixed puzzles ---------- */
const fits = (it, n) => orders(it.data.tray, n).filter(c => it.data.ex.every(e => play(c, e.before, e.lamp) === e.after)), res = (it, c) => it.data.news.map(e => play(c, e.before, e.lamp)).join(' ');
for (const name of [...Object.keys(P.script), 'controls']) { const it = TR.scripted(T, name); ok(it, 'no ' + name); const bad = TR.lint(it); ok(!bad.length, name + ': ' + bad.join('; ')); ok(TR.same(TR.remake(it.recipe), it), name + ' can not be remade'); ok(name === 'controls' || P.ideas.some(i => i.id === it.sister), name + ' has no sister'); if (it.guide) { let w = P.start(it); for (const g of it.guide) if (g.at !== 'main') { ok(P.plate(it, w, { w: 336, h: 200 }).includes(`data-do="${g.at}"`) || P.tools(it, w, { w: 336, h: 247 }).includes(`data-do="${g.at}"`), 'the guide points at nothing: ' + g.at); w = P.tap(it, w, g.at); } ok(P.judge(it, P.value(it, w)).right, name + ': the guide does not lead to the answer'); } }
/* every card changes every example */
const D2 = (it, c) => it.data.ex.every(e => c.every((_, k) => play(c.slice(0, k), e.before, e.lamp) !== play(c.slice(0, k + 1), e.before, e.lamp)));
const lamp = TR.scripted(T, 'lamp'), fall = TR.scripted(T, 'fall'), key = c => JSON.stringify(c);
ok(lamp.level === 3 && lamp.data.ex[0].after === '...##/...##/...../...##/....#' && lamp.data.ex[1].after === '...../...../...../..#../#####' && res(lamp, lamp.answer) === '##.../#..../#..../##.../#....' && fits(lamp, 1).length === 1, 'the wall with the lamp is not the reviewed one');
{ const f = fits(fall, 3), two = f.filter(c => c.length === 2), three = f.filter(c => c.length === 3); ok(!f.some(c => c.length === 1) && two.length === 1 && key(two[0]) === key(fall.answer) && three.length < 7 && three.filter(c => res(fall, c) !== res(fall, fall.answer)).length === 1, 'fall first, or clear first: other counts than the reviewed one');
  const odd = three.find(c => res(fall, c) !== res(fall, fall.answer)); { const h = P.run(fall, odd, P.fill(fall, odd)); ok(h.end === 'heavier' && h.say.split(' ').length <= 14 && h.steps.every(x => x.ok), 'the odd three-card order does not end heavier'); } const even = three.find(c => c !== odd); ok(P.run(fall, even, P.fill(fall, even)).end === 'right', 'another order with the right results does not count'); }

{ const g = fits(lamp, 2).filter(c => res(lamp, c) !== res(lamp, lamp.answer) && D2(lamp, c)); ok(!g.length, 'the wall with the lamp: two busy cards fit and give another picture: ' + key(g)); }

/* ---------- a tie is seen, and the search leaves nothing out ---------- */
{ const it = TR.make(T, 'crowd', 9, 1), calmTray = P.tools(it, P.fill(it, [['crowd']]), { w: 336, h: 247 }); let i = 0, x = it; while (i++ < 400) { x = TR.make(T, 'crowd', 9, i); const e = x.data.news[0]; if (level(play([['mirror'], ['slide', 'top']], e.before, e.lamp), 'crowd')) break; }
  const c = [['mirror'], ['slide', 'top'], ['crowd']], html = P.tools(x, P.fill(x, c), { w: 336, h: 247 }); ok(html.includes('a tie') && !calmTray.includes('a tie'), 'a tie does not show on the card');
  ok(P.run(x, c, P.fill(x, c)).steps.length > 0, 'a run with a tie'); }
for (const [i, l] of [['corner', 7], ['lake', 5], ['twokeys', 11], ['toomany', 8], ['leftturn', 5]]) for (let s = 1; s <= 3; s++) {
  const it = TR.make(T, i, l, s), e = it.data.ex[0], mine = orders(it.data.tray, 3).filter(c => play(c, e.before, e.lamp) === e.after).map(key).sort(), its = P.search(it.data.tray, W.parse(e.before, e.lamp), W.parse(e.after, e.lamp), 3).map(key).sort();
  ok(TR.same(mine, its), `${i} ${l} ${s}: the quick search finds ${its.length} orders, trying all finds ${mine.length}`);
}

/* ---------- taps ---------- */
{ const it = lamp, w0 = P.start(it), w1 = P.tap(it, w0, 'c-slide'); ok(w1.open === 'slide' && !w1.cards.length && P.tap(it, w1, 'c-slide').open === null, 'the blank opens and closes');
  const w2 = P.tap(it, w1, 'v-lamp'); ok(key(w2.cards) === '[["slide","lamp"]]' && w2.open === null, 'a value places the card'); ok(P.tap(it, w0, 'v-lamp') === w0 && P.tap(it, w0, 'c-nothing') === w0 && P.tap(it, w0, 'cut-0') === w0, 'a tap on nothing gives the same work');
  let w = w2; for (let i = 0; i < 6; i++) w = P.tap(it, w, 'c-half'); ok(w.cards.length === it.data.max && P.tap(it, w, 'c-half') === w, 'no more than ' + it.data.max + ' cards'); ok(key(P.tap(it, w, 'cut-0').cards) === '[["half"],["half"],["half"]]', 'a placed card comes out');
  ok(P.keys(it, w0)['1'] === 'c-slide' && P.keys(it, w1)['6'] === 'v-lamp', 'keys 1 to 9'); }

/* ---------- every idea on every level ---------- */
const used = new Set(), share = {}, times = []; let items = 0;
for (let l = 1; l <= 12; l++) ok(TR.ideasFor('order', l).length >= 2, 'level ' + l + ' has fewer than two ideas');
{ const it = TR.make('order.grids', P.ideas.find(i => !i.law).id, 3, 2), card = it.data.tray.find(t => t[1]), one = it.data.tray.find(t => !t[1]) || card, w0 = P.start(it), w1 = P.tap(it, w0, 'c-' + card[0]), w2 = P.tap(it, w1, 'v-' + card[1][0]), w3 = P.tap(it, w2, 'c-' + card[0]); ok(!P.main(it, w0).ready && !P.main(it, w1).ready && P.main(it, w2).ready, 'Run it waits for a card'); ok(w3.open && w3.cards.length === 1 && !P.main(it, w3).ready && /gap/.test(P.main(it, w3).why) && P.main(it, P.tap(it, w3, 'c-' + card[0])).ready, 'and stays off while the next card still waits for its colour'); }
for (const law of ['key', 'order']) ok(P.ideas.filter(i => i.law && i.law.id === law).length >= 2, 'fewer than two ideas for ' + law);
ok(P.ideas.some(i => i.law && i.law.turned), 'no turned law puzzle');
for (const i of P.ideas) { ok(!used.has(i.id), 'idea twice: ' + i.id); used.add(i.id); if (i.law) { const L = TR.laws[i.law.id]; ok(L && i.law.holds.length === 4 && i.law.holds[0] === 1 && i.law.holds.every((h, k) => h || i.law.breaks[k]) && Object.keys(i.law.breaks).every(k => !i.law.holds[k]), i.id + ': holds and breaks'); } }
for (const i of P.ideas) for (let l = i.lv[0]; l <= i.lv[1]; l++) {
  const looks = new Set(), answers = new Set(), s = share[i.id + ' ' + l] = { n: 0, scent: 0, first: 0, last: 0, one: 0, door: 0 };
  for (let seed = 1; seed <= N; seed++) {
    const t = performance.now(), it = TR.make(T, i.id, l, seed); times.push(performance.now() - t); items++;
    if (!ok(it, `${i.id} ${l} ${seed}: nothing`)) break;
    const at = `${i.id} ${l} ${seed}: `, bad = TR.lint(it); if (!ok(!bad.length, at + bad.join('; '))) break;
    ok(TR.same(TR.remake(it.recipe), it), at + 'can not be remade'); if (seed <= 40) looks.add(JSON.stringify(it.data)); answers.add(key(it.answer));
    const D = it.data, n = it.answer.length, right = res(it, it.answer);
    ok(D.tray.length >= 8 && D.tray.every(c => !c[1] || c[1].length <= 5), at + 'tray'); ok(D.news.length === (l > 10 ? 3 : 1) && D.deep === l > 10, at + 'new pictures'); ok(D.ex.concat(D.news).every(e => G(e.before).length <= 6 && G(e.before)[0].length <= 6), at + 'too big');
    ok(D.ex.every(e => play(it.answer, e.before, e.lamp) === e.after), at + 'the answer does not make the afters');
    ok(it.answer.every((_, k) => D.ex.some(e => play(it.answer.slice(0, k), e.before, e.lamp) !== play(it.answer.slice(0, k + 1), e.before, e.lamp))), at + 'a step that does nothing');
    for (const c of P.singles(D.tray)) if (c[0] === 'crowd' || c[1] === 'most') ok(D.ex.concat(D.news).every(e => !level(e.before, c[0])), at + 'a tie for ' + c + ' in a picture on screen');
    if (it.answer[0][0] === 'crowd') ok(D.ex.concat(D.news).every(e => halfOf(e.before) && play([['slide', halfOf(e.before)]], e.before) === play([['crowd']], e.before)), at + 'the fullest wall and the fuller half differ');
    if (seed <= 20) { const d = P.demo(it), html = P.plate(it, P.start(it), { w: 336, h: 200 }); ok(d.length === 2 * D.ex.length && d.every(s => s.ok && html.includes(`data-at="${s.at}"`) && !/gr-(turn|half|bye|was|dyed|from-|come|flare|full|tie)|gr-mid on"><svg class="gi" viewBox="0 0 24 24" aria-hidden="true"><(?!path d="M5 12H17)/.test(s.show)), at + 'the demo gives something away'); D.ex.forEach((e, k) => ok(d.filter(s => s.at === 'e' + (k + 1)).pop().show.replace(/ class="gr-arrive"/, '').includes(W.draw(W.parse(e.after, e.lamp), null, { id: 'a' + (k + 1), arrive: true }).replace(/ class="gr-arrive"/, '')), at + 'the demo does not end on the after')); }
    if (it.trap) ok(P.refuted(it, it.trap.answer), at + 'the trap is not refuted'); if (l >= 5) s.door += it.trap ? 1 : 0;
    if (it.law) ok(it.law.without && it.law.id === i.law.id, at + 'law without a wrong door');
    /* the second program: every order up to this length, with the test's own cards */
    if (n < 2 || seed <= (n < 3 ? 40 : 3)) {
      const all = orders(D.tray, n).map(c => ({ c, ok: D.ex.map(e => play(c, e.before, e.lamp) === e.after) })), fit = all.filter(x => x.ok.every(Boolean));
      ok(fit.length && fit.every(x => x.c.length === n && res(it, x.c) === right), at + 'a shorter or another order fits: ' + key(fit.filter(x => x.c.length < n || res(it, x.c) !== right).slice(0, 2)));
      if (n === 2 && seed === 1) { const h = orders(D.tray, 3).filter(c => c.length === 3 && D.ex.every(e => play(c, e.before, e.lamp) === e.after) && D2(it, c) && res(it, c) !== right); ok(!h.length, at + 'three busy cards fit and give another new picture: ' + key(h[0] || '')); }
      const easy = k => { const f = all.filter(x => x.ok[k]), m = Math.min(...f.map(x => x.c.length)); return f.find(x => x.c.length === m).c; }, good = c => P.judge(it, c).right ? 1 : 0;
      s.n++; s.scent += all.some(x => x.ok[0] && !x.ok[1]) ? 1 : 0; s.first += good(easy(0)); s.last += good(easy(1)); s.one += all.filter(x => x.c.length === 1).filter(x => good(x.c)).length / all.filter(x => x.c.length === 1).length;
    }
  }
  if (l >= 5) ok(answers.size >= 3 || i.id === 'crowd', `${i.id} ${l}: only ${answers.size} different answers`);
  ok(looks.size === Math.min(40, N), `${i.id} ${l}: two of the first 40 are the same`);
}
times.sort((a, b) => a - b); const med = times[times.length >> 1], worst = times[times.length - 1];
ok(med < 30 && worst < 200, `making takes ${med.toFixed(1)} ms, at worst ${worst.toFixed(1)}`);

/* ---------- what a dumb strategy solves ---------- */
const sum = (from, to, k) => { const l = Object.entries(share).filter(([id]) => { const v = +id.split(' ')[1]; return v >= from && v <= to; }).map(x => x[1]); return TR.sum(l.map(x => x[k])) / TR.sum(l.map(x => x.n)); }, pc = x => (100 * x).toFixed(0) + ' %';
if (process.argv.includes('--table')) for (const [k, v] of Object.entries(share)) console.log(k.padEnd(14), 'first example leaves it open', pc(v.scent / v.n), '| solved with the first example only', pc(v.first / v.n), '| with the last only', pc(v.last / v.n));
for (const [a, b] of [[1, 2], [3, 4], [5, 6], [7, 8], [9, 10], [11, 12]]) console.log(`level ${a}-${b}: a wrong order survives the first example ${pc(sum(a, b, 'scent'))}; solved by looking at the first example only ${pc(sum(a, b, 'first'))}, the last only ${pc(sum(a, b, 'last'))}, any one card ${pc(sum(a, b, 'one'))}`);
ok(sum(5, 12, 'scent') >= 0.5, 'too few puzzles with a false scent'); ok(sum(5, 12, 'one') < 0.05, 'one card solves too much');
console.log(`${items} puzzles, making: median ${med.toFixed(2)} ms, worst ${worst.toFixed(1)} ms; ${((performance.now() - t0) / 1000).toFixed(0)} s`);
/* after the last look, 26 December 2026: no card lies on a tray that no answer needs at this height or higher up (two lay on 1,094 trays and were in no key) */
{ const top = {}, on = {}; for (const i of TR.places.order.ideas) for (let l = i.lv[0]; l <= i.lv[1]; l++) for (let s = 1; s <= 12; s++) { const it = TR.make('order.grids', i.id, l, 6000 + s); if (!it) continue; for (const c of it.answer) top[c[0]] = Math.max(top[c[0]] || 0, l); for (const c of it.data.tray) (on[c[0]] = on[c[0]] || new Set()).add(l); } for (const c in on) ok([...on[c]].every(l => l <= (top[c] || 0) + 2), `“${c}” lies on trays at heights ${[...on[c]].sort((a, b) => a - b)} and is needed up to ${top[c] || 0}`); }
end('order');
