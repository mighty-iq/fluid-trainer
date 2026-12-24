/* Strange languages: the eight of them against the contract, against every row of up to five words, and against other grammars.
   node tests/vtongues.test.mjs      Every check also runs on a spoiled copy and has to notice it.
   A grammar here: a sentence is a row of slots in a fixed order; every slot names one topic of the picture, or nothing if the picture has none of it; every meaning has one word (or none) and no word has two.
   Topics that join two features cost 2, all others 1. No grammar as cheap as the intended one, or cheaper, may build another sentence for the last picture. */
import { load, ok, end } from './load.mjs';
const T = load(['js/visitors/vtongues.js']), P = T.places.vtongues, KEYS = [1, 2, 3, 4, 5, 6, 7, 8].map(i => 'v' + i), items = KEYS.map(k => T.scripted('vtongues', k)), DIGEST = 3806490533;
const words = s => s.trim().split(/\s+/).length, box = { w: 336, h: 246 };
const PRICE = { v1: 2, v2: 3, v4: 4, v5: 3, v6: 3, v7: 5, v8: 2 }, MARGIN = { v1: 2, v2: 2, v4: 1, v5: 2, v6: 2, v7: 1, v8: 1 };      // what the intended grammar costs; how much dearer the cheapest rival has to be at least (looked at up to intended + margin − 1)

const one = { thing: [1, p => 'thing:' + p[0].thing], number: [1, p => 'n:' + p[0].n], more: [1, p => p[0].n > 1 ? 'more' : null], one: [1, p => p[0].n === 1 ? 'one' : null], size: [1, p => p[0].size && 'size:' + p[0].size], big: [1, p => p[0].size === 'big' ? 'BIG' : null], small: [1, p => p[0].size === 'small' ? 'SMALL' : null], ending: [1, p => 'echo:' + p[0].thing], always: [1, () => 'K'],
  'more by thing': [2, p => p[0].n > 1 ? 'more of:' + p[0].thing : null], 'one by thing': [2, p => p[0].n === 1 ? 'one of:' + p[0].thing : null], 'number by thing': [2, p => p[0].n + ' of:' + p[0].thing], 'size by thing': [2, p => p[0].size && p[0].size + ' of:' + p[0].thing], 'more by size': [2, p => p[0].n > 1 && p[0].size ? 'more:' + p[0].size : null] };
const two = { top: [1, p => 'thing:' + p[0].thing], bottom: [1, p => 'thing:' + p[1].thing], 'top, own word': [1, p => 'top:' + p[0].thing], 'bottom, own word': [1, p => 'bottom:' + p[1].thing], 'two on top': [1, p => p[0].n > 1 ? 'two' : null], 'two below': [1, p => p[1].n > 1 ? 'two' : null], 'two somewhere': [1, p => p[0].n > 1 || p[1].n > 1 ? 'two' : null], 'one on top': [1, p => p[0].n === 1 ? 'one' : null], always: [1, () => 'K'], all: [1, p => 'all:' + (p[0].n + p[1].n)], pair: [2, p => p[0].thing + '/' + p[1].thing], 'two on top by thing': [2, p => p[0].n > 1 ? 'two of:' + p[0].thing : null], 'two below by thing': [2, p => p[1].n > 1 ? 'two of:' + p[1].thing : null] };
function grammars(it, most) {
  const pics = it.data.shown.map(s => s.pic), say = it.data.shown.map(s => s.say), ask = it.data.ask, topics = ask.length > 1 ? two : one, best = new Map(), use = Object.keys(topics).filter(k => [...pics, ask].some(p => topics[k][1](p)));
  const test = (list, price) => {
    const rows = pics.map(p => list.map(k => topics[k][1](p)).filter(Boolean)); if (rows.some((r, i) => r.length < say[i].length)) return; const need = list.map(k => topics[k][1](ask)).filter(Boolean);
    const go = (i, lex, inv) => {
      if (i === rows.length) { if (need.some(a => !(a in lex))) return; const w = need.map(a => lex[a]).filter(Boolean).join(' '); if (!best.has(w) || best.get(w) > price) best.set(w, price); return; }
      const A = rows[i], S = say[i], fit = (a, s, lx, iv) => { if (A.length - a < S.length - s) return; if (a === A.length) return go(i + 1, lx, iv); const x = A[a]; if (x in lx) { if (lx[x] === '') fit(a + 1, s, lx, iv); else if (S[s] === lx[x]) fit(a + 1, s + 1, lx, iv); return; } if (s < S.length && !(S[s] in iv)) fit(a + 1, s + 1, { ...lx, [x]: S[s] }, { ...iv, [S[s]]: 1 }); fit(a + 1, s, { ...lx, [x]: '' }, iv); };
      fit(0, 0, lex, inv);
    }; go(0, {}, {});
  };
  const seq = (list, price) => { if (list.length) test(list, price); if (list.length < 5) for (const k of use) if (price + topics[k][0] <= most) seq([...list, k], price + topics[k][0]); }; seq([], 0); return best;
}
/** Ways of counting: some numbers have a word of their own, all others are built from smaller ones. Price: words to know by heart, and one for the rule. */
function counting(it) {
  const shown = it.data.shown.map(s => [s.pic[0].n, s.say.join(' ')]), ask = it.data.ask[0].n, own = [[1, 'su'], [2, 'ne'], ...shown.filter(x => x[0] > 2)], out = new Map();
  for (let m = 1; m < 1 << own.length; m++) {
    const base = Object.fromEntries(own.filter((_, i) => m >> i & 1)), rules = [];
    for (const a of [1, 2, 3, 4]) for (const w of ['ne', 'su', 'ne su', 'su ne', 'ne ne']) rules.push((f, n) => n > a && f(n - a) ? w + ' ' + f(n - a) : null, (f, n) => n > a && f(n - a) ? f(n - a) + ' ' + w : null);
    rules.push((f, n) => { const a = Math.ceil(n / 2); return a < n && f(a) && f(n - a) ? f(a) + ' ' + f(n - a) : null; }, (f, n) => { const a = Math.floor(n / 2); return a && a < n && f(a) && f(n - a) ? f(a) + ' ' + f(n - a) : null; });
    for (const up of [1, 0]) rules.push((f, n) => { for (const k of Object.keys(base).map(Number).filter(k => k < n).sort((x, y) => y - x)) if (f(n - k)) return up ? base[k] + ' ' + f(n - k) : f(n - k) + ' ' + base[k]; return null; });
    for (const r of rules) { const memo = {}, f = n => { if (n < 1) return null; if (base[n]) return base[n]; if (n in memo) return memo[n]; memo[n] = null; return memo[n] = r(f, n); }, price = 1 + Object.values(base).join(' ').split(' ').length; if (shown.every(([n, s]) => f(n) === s) && f(ask) && (out.get(f(ask)) || 99) > price) out.set(f(ask), price); }
  } return out;
}
const rows = it => { const t = it.data.tiles, out = []; let level = [[]]; for (let n = 0; n < 5; n++) { level = level.flatMap(r => t.map(x => [...r, x])); out.push(...level); } return out; };
/* what a meaning says about a picture: written down once more, from the words of the sentences */
const HAS = { fish: p => p.some(x => x.thing === 'fish'), birds: p => p.some(x => x.thing === 'bird'), leaves: p => p.some(x => x.thing === 'leaf'), stones: p => p.some(x => x.thing === 'stone'), hats: p => p.some(x => x.thing === 'hat'), stars: p => p.some(x => x.thing === 'star'), 'the stone': p => p.some(x => x.thing === 'stone'), 'the cup': p => p.some(x => x.thing === 'cup'), 'the snake': p => p.some(x => x.thing === 'snake'),
  one: p => p.length === 1 && p[0].n === 1, two: p => p.some(x => x.n === 2), three: p => p[0].n === 3, 'more than one': p => p.some(x => x.n > 1), big: p => p[0].size === 'big', small: p => p[0].size === 'small', 'one thing on another': p => p.length === 2 };
const NUM = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'], times = w => w === 'once' ? 1 : w === 'twice' ? 2 : NUM.indexOf(w.split(' ')[0]);
function truth(it, row, say) {
  const n = t => row.filter(x => x === t).length, A = it.answer, a = t => A.filter(x => x === t).length; let m;
  if (m = /^“(.+)” goes with (.+), and that isn’t in the last picture\.$/.exec(say)) return row.includes(m[1]) && it.data.shown.every(s => !s.say.includes(m[1]) || HAS[m[2]](s.pic)) && !HAS[m[2]](it.data.ask);
  if (m = /^“(.+)” is missing\. It goes with (.+)\.$/.exec(say)) return !row.includes(m[1]) && A.includes(m[1]) && it.data.shown.every(s => !s.say.includes(m[1]) || HAS[m[2]](s.pic)) && HAS[m[2]](it.data.ask);
  if (m = /^“(.+)” is there (.+)\. They would say it (.+)\.$/.exec(say)) return n(m[1]) === times(m[2]) && a(m[1]) === times(m[3]);
  if (/^The right pieces/.test(say)) return T.same([...row].sort(), [...A].sort()) && !T.same(row, A);
  if (m = /^That makes (.+), and there are (.+) stars\.$/.exec(say)) return NUM[2 * n('ne') + n('su')] === m[1] && NUM[it.data.ask[0].n] === m[2] && m[1] !== m[2];
  if (m = /^That makes (.+), but they take twos first/.exec(say)) return NUM[2 * n('ne') + n('su')] === m[1] && !T.same(row, A); return false;
}
const near = it => { const same = (p, q) => T.same(p, q) ? 1 : 0, like = s => s.pic.reduce((t, g, i) => t + (it.data.ask[i] ? same(g.thing, it.data.ask[i].thing) + same(g.n, it.data.ask[i].n) + same(g.size, it.data.ask[i].size) : 0), 0); return [...it.data.shown].sort((x, y) => like(y) - like(x))[0].say; };

const CHECKS = {
  'the contract': L => L.every(it => { const b = T.lint(it); if (b.length) console.log('   ', it.recipe, b.join(' · ')); return !b.length; }),
  'the recipe gives the same puzzle again': L => L.every(it => T.same(T.remake(it.recipe), it)),
  'the intended row is the only one of all rows': L => L.every(it => { const good = rows(it).filter(r => P.judge(it, r).right); return good.length === 1 && T.same(good[0], it.answer); }),
  'every tile stands in a shown sentence, every word of the answer too': L => L.every(it => { const s = it.data.shown.flatMap(x => x.say); return it.data.tiles.every(t => s.includes(t)) && it.answer.every(t => s.includes(t)) && s.every(t => it.data.tiles.includes(t)) && new Set(it.data.tiles).size === it.data.tiles.length; }),
  'the last picture is not shown with words': L => L.every(it => it.data.shown.every(s => !T.same(s.pic, it.data.ask) && !T.same(s.say, it.answer))),
  'no grammar of the same price builds another sentence': L => L.every((it, i) => { const k = KEYS[i]; if (k === 'v3') { const r = [...counting(it)].sort((a, b) => a[1] - b[1]); if (L === items) console.log('    v3: ' + r.slice(0, 2).map(x => x.join(' at ')).join(', next ')); return r[0][0] === it.answer.join(' ') && (!r[1] || r[1][1] >= r[0][1] + 3); } const g = [...grammars(it, PRICE[k] + MARGIN[k] - 1)]; return g.length === 1 && g[0][0] === it.answer.join(' ') && g[0][1] === PRICE[k]; }),
  'every sentence about every wrong row is true and short': L => L.every(it => rows(it).filter((r, i) => (r.length < 5 || i % 7 === 0) && !T.same(r, it.answer)).every(r => { const x = P.run(it, r, P.fill(it, r)), good = x.end === 'breaks' && words(x.say) <= 14 && truth(it, r, x.say) && x.steps.at(-1).ok === false && x.steps.at(-1).at === P.refuted(it, r).at; if (!good && L === items) console.log('   ', it.recipe, r.join(' '), x.say); return good; })),
  'what the tiles stand for holds in all four pictures': L => L.every(it => it.data.shown.every(s => it.data.tiles.every(t => it.data.ask[0].thing === 'star' ? true : !s.say.includes(t) || HAS[it.data.mean[t][1]](s.pic)))),
  'the solution plays on the plate alone and its last picture is the plate': L => L.every(it => { const t = P.tell(it), p = P.plate(it, t.work, box), last = {}; t.steps.forEach(s => { last[s.at] = s.show; }); return t.steps.every(s => p.includes(`data-at="${s.at}"`)) && ['c0', 'c1', 'c2', 'c3', 'ask'].every(k => p.includes(last[k])); }),
  'pieces are joined as they are said': L => T.same(L.map(it => /they say: ([^.]+)\. The last/.exec(P.words(it, P.start(it)))[1]), ['tili do', 'hali-k ti', 'ne ne ne su', 'pi-t mako-t', 'sisa ruko wa', 'noka pika', 'noka mako ka', 'ru dova']),
  'the smallest thing is at least 20 px wide on a phone of 360 × 560': L => L.every(it => { const h = 560 - 44 - 56 - 52 - 14 - P.toolsHeight(it, { w: 336, h: 560, wide: false }), html = P.plate(it, P.start(it), { w: 336, h }), ph = +/--ph:([\d.]+)px/.exec(html)[1]; let least = 99;
    for (const [, vb, inner] of html.matchAll(/<svg class="vtongues-pic" viewBox="([^"]+)"[^>]*>([\s\S]*?)<\/svg>/g)) { const v = vb.split(' ').map(Number), scale = Math.min(ph / v[3], (336 - 6) / 2 / v[2]); for (const [, s, d] of inner.matchAll(/scale\(([\d.]+),[\d.]+\)">([\s\S]*?)<\/g>/g)) { const x = [...d.matchAll(/ d="M(-?[\d.]+)|cx="([\d.]+)"/g)].length, wide = { fish: 35, bird: 37, stone: 35, cup: 31, snake: 36, leaf: 30, star: 34, hat: 36 }; const thing = Object.keys(wide).find(t => d.includes({ fish: 'M29 20.500', bird: 'M19 29v8', stone: 'M3 36C', cup: 'M29 15h', snake: 'M4 31c1', leaf: 'M8 32C2', star: 'M20 3l5', hat: 'M11 29V' }[t])); if (!thing || !x) return false; least = Math.min(least, +s * wide[thing] * scale); } } if (L === items) console.log(`    ${it.recipe.split('~')[2]}: ${least.toFixed(0)} px`); return least >= 20; }),
  'copying a shown sentence never works': L => L.every(it => !P.judge(it, near(it)).right && it.data.shown.every(s => !P.judge(it, s.say).right))
};
const SPOIL = {
  'the contract': L => { L[0].data.why = 'x '.repeat(40); }, 'the recipe gives the same puzzle again': L => { L[0].data.who = 5; }, 'the intended row is the only one of all rows': L => { L[7].answer = ['x']; }, 'every tile stands in a shown sentence, every word of the answer too': L => { L[1].data.tiles.push('dosa'); }, 'the last picture is not shown with words': L => { L[4].data.shown[0].pic = L[4].data.ask; },
  'no grammar of the same price builds another sentence': L => { L[1].data.shown = [L[1].data.shown[0], L[1].data.shown[1], L[1].data.shown[3], { pic: [{ thing: 'star', n: 1, size: null }], say: ['dosa'] }]; }, 'every sentence about every wrong row is true and short': L => { L[0].data.mean.do = ['two', 'two']; }, 'what the tiles stand for holds in all four pictures': L => { L[6].data.mean['-ne'] = ['three', 'three']; },
  'the solution plays on the plate alone and its last picture is the plate': (L, undo) => { const f = P.tell; P.tell = it => { const t = f(it); t.steps.pop(); return t; }; undo(() => { P.tell = f; }); }, 'pieces are joined as they are said': L => { L[5].data.shown[3].say = ['noka', 'pi', '-ka']; }, 'copying a shown sentence never works': L => { L[2].answer = ['ne', 'su']; }, 'the smallest thing is at least 20 px wide on a phone of 360 × 560': (L, undo) => { const f = P.plate; P.plate = (...a) => f(...a).replace(/--ph:[\d.]+px/, '--ph:20px'); undo(() => { P.plate = f; }); }
};
for (const [name, f] of Object.entries(CHECKS)) { ok(f(items), name); const copy = T.clone(items); let back = () => {}; SPOIL[name](copy, g => { back = g; }); let noticed; const log = console.log; console.log = () => {}; try { noticed = !f(copy); } catch (e) { noticed = true; } console.log = log; back(); ok(noticed, 'notices a spoiled copy: ' + name); }
{ const it = items[0]; let w = P.start(it); for (let i = 0; i < 7; i++) w = P.tap(it, w, 'tile1'); ok(w.row.length === 5, 'a row holds five'); w = P.tap(it, w, 'row2'); ok(w.row.length === 4 && P.tap(it, w, 'row4') === w && P.keys(it, w).Delete === 'row3', 'a word can be taken out'); }
ok(/viewBox="0 0 300 200"/.test(P.cover()) && !/ width=/.test(P.cover().slice(0, 60)) && /width="200"/.test(P.picture({ w: 200, h: 130 })), 'the first page has a picture');
const dg = T.hash(JSON.stringify(items)); ok(dg === DIGEST, 'the eight puzzles are frozen: ' + dg);
end('Strange languages');
