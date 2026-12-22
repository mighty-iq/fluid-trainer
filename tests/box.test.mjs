/* Claims about cards: node tests/box.test.mjs [seeds]
   The claim is read from its words here, by a parser that knows nothing of data/ideas/box.js, and held against every option. */
import { load, ok, end } from './load.mjs';
const TR = load(['js/cases/box.js', 'data/ideas/box.js']), P = TR.places.box, SEEDS = +process.argv[2] || 60, f2 = x => x.toFixed(2);

/* ---------- a second reading of the words ---------- */
const WORDS = { circle: [0, 0], square: [0, 1], triangle: [0, 2], diamond: [0, 3], empty: [1, 0], striped: [1, 1], full: [1, 2], small: [2, 0], big: [2, 2], alone: [3, 1], pairs: [3, 2], threes: [3, 3] };
const props = s => s.replace(/[.,!]/g, '').split(' ').filter(w => !/^(ones|one|figures|a|an|in|card|cards|the)$/.test(w)).map(w => { const p = WORDS[w] || WORDS[w.replace(/s$/, '')]; if (!p) throw new Error('unknown word ' + w + ' in ' + s); return p; });
const is = s => { const ps = props(s); return c => ps.every(([f, v]) => c[f] === v); }, NUM = { one: 1, two: 2, three: 3 }, SH = ['circle', 'square', 'triangle', 'diamond'], more = (l, t) => l.filter(t).length * 2 > l.length;
/** Does this option show that the claim is wrong? */
function sinks(o, d) {
  const s = d.claim, c = o.c, T = d.table; let m;
  if ((m = /^All (.+) are full, and all full ones are (\w+)\. So all \1 are \2!$/.exec(s)) || (m = /^Most (.+) are full, and most full ones are (\w+)\. So most \1 are \2!$/.exec(s))) { const N = is(m[1]), Z = is(m[2]), all = s[0] === 'A', q = (l, t) => l.length > 0 && (all ? l.every(t) : more(l, t)), x = c.filter(N), full = c.filter(k => k[1] === 2); return q(x, k => k[1] === 2) && q(full, Z) && !q(x, Z); }
  if ((m = /^On average, a card here has (\w+) figures\. So one of them has \1!$/.exec(s))) { const n = NUM[m[1]]; return c.reduce((t, k) => t + k[3], 0) === n * c.length && !c.some(k => k[3] === n); }
  if ((m = /^Of two cards, the one with more figures never has the (bigger|smaller|fuller) ones!$/.exec(s))) { const [x, y] = c[0][3] > c[1][3] ? c : [c[1], c[0]]; if (x[3] === y[3]) return false; return m[1] === 'bigger' ? x[2] > y[2] : m[1] === 'smaller' ? x[2] < y[2] : x[1] > y[1]; }
  if ((m = /^Behind (every|a) (\w+) there is (?:a|never a) (\d)!$/.exec(s))) { const f = SH.indexOf(m[2]), n = +m[3], ever = m[1] === 'every', bad = (a, b) => a === f && (ever ? b !== n : b === n), [k, v] = o.up; return k === 'f' ? [1, 2, 3, 4].some(b => bad(v, b)) : [0, 1, 2, 3].some(a => bad(a, v)); }
  if ((m = /^I see one that is (.+)\. So it is (.+), too!$/.exec(s))) { const Q = is(m[1]), Z = is(m[2]), n = /^The rule of the box: (all|only) (.+?) (are|come) (.+)\.$/.exec(d.note), X = is(n[2]), Y = is(n[4]), allowed = n[1] === 'all' ? !X(c) || Y(c) : !Y(c) || X(c); return allowed && Q(c) && !Z(c); }
  if ((m = /^Right (after|before) an? (\w+) one there is (never|always) an? (\w+) one!$/.exec(s))) { const row = T.cards.concat([c]), A = is(m[2]), B = is(m[4]); const good = r => r.every((x, i) => m[1] === 'after' ? !A(x) || i === r.length - 1 || (m[3] === 'never' ? !B(r[i + 1]) : B(r[i + 1])) : !A(x) || i > 0 && B(r[i - 1])); if (!good(T.cards)) throw new Error('the row itself is against the claim'); return !good(row); }
  if (s === 'The same shape never lies next to itself!' || (m = /^Cards with (.+) never lie side by side!$/.exec(s))) { const two = m ? (a, b) => is(m[1])(a) && is(m[1])(b) : (a, b) => a[0] === b[0], bad = r => r.some((x, i) => i && x && r[i - 1] && two(x, r[i - 1])); if (bad(T.cards)) throw new Error('the row itself is against the claim'); return bad(T.cards.map(x => x || c)); }
  if ((m = /^Most (.+) on the table (?:are|come) (.+)!$/.exec(s))) { const N = is(m[1]), Q = is(m[2]); if (!more(T.cards.filter(N), Q)) throw new Error('the table itself is against the claim'); return !more(T.cards.concat([c]).filter(N), Q); }
  if (s === 'No card has more than two figures!') return c[3] > 2;
  if (s === 'Every card has at least two figures!') return c[3] < 2;
  if ((m = /^Every card shows (.+) or (.+), (or both|but never both)!$/.exec(s))) { const a = is(m[1])(c), b = is(m[2])(c); return m[3] === 'or both' ? !a && !b : a === b; }
  if ((m = /^Every card is (.+), or it isn’t!$/.exec(s))) return false;
  if ((m = /^Every card is (.+), or it isn’t (.+)!$/.exec(s))) return !is(m[1])(c) && is(m[2])(c);
  if ((m = /^No card is both (.+) and (.+)!$/.exec(s))) return is(m[1])(c) && is(m[2])(c);
  if ((m = /^None of the (.+?) (?:are|come) (.+)!$/.exec(s))) return is(m[1])(c) && is(m[2])(c);
  if ((m = /^Only (.+?) (?:are|come) (.+)!$/.exec(s))) return is(m[2])(c) && !is(m[1])(c);
  if ((m = /^All (.+?) (?:are|come) (.+)!$/.exec(s))) return is(m[1])(c) && !is(m[2])(c);
  throw new Error('no such claim: ' + s);
}
/* A sentence about one card says what is on it. */
const short = /^(It|They) (is|are|isn’t|aren’t|comes|come|doesn’t come|don’t come) (.+?)(?:, (?:and|but) (it|they) (is|are|isn’t|aren’t|comes|come|doesn’t come|don’t come) (.+?)(?:, too)?)?(?:, as the Voice says)?\./;
let told = 0; function truth(s, c, id) { const m = short.exec(s); if (!m) return; const no = v => /n’t/.test(v), one = (v, x) => is(x)(c) !== no(v); told++; ok((m[1] === 'They') === (c[3] > 1), id + ': it or they: ' + s); ok(one(m[2], m[3]) && (!m[5] || one(m[5], m[6])), `${id}: not true of ${c}: ${s}`); }
function counts(s, d, i, id) {      // sentences with numbers, worked out again
  let m; const o = d.opts[i];
  if ((m = /(?:only |Then (?:only )?|, )(\d) of (\d) /.exec(s)) && d.table && d.table.pile) { const q = /^Most (.+) on the table are (.+)!$/.exec(d.claim), all = d.table.cards.concat(o ? [o.c] : []).filter(is(q[1])); told++; if (o) ok(all.length === +m[2] && all.filter(is(q[2])).length === +m[1], `${id}: counted wrong: ${s}`); }
  if (o && (m = /^(\d+) figures on (\d) cards: the average isn’t (\w+)\.$/.exec(s))) { told++; ok(o.c.length === +m[2] && o.c.reduce((t, k) => t + k[3], 0) === +m[1] && +m[1] !== m[2] * NUM[m[3]], id + ': ' + s); }
  if (o && (m = /^The \w+ table: (\d) of (\d) (\w+) are full, (\d) of (\d) full ones are (\w+), but only (\d) of (\d) \3\.$/.exec(s))) { const x = o.c.filter(is(m[3])), f = o.c.filter(k => k[1] === 2), Z = is(m[6]); told++; ok(TR.same([x.filter(k => k[1] === 2).length, x.length, f.filter(Z).length, f.length, x.filter(Z).length, x.length], [m[1], m[2], m[4], m[5], m[7], m[8]].map(Number)), id + ': ' + s); }
}

/* ---------- every puzzle ---------- */
const it0 = TR.scripted('box', 'controls'); ok(!TR.lint(it0).length, 'controls: ' + TR.lint(it0).join('; ')); { let w = P.start(it0); for (const g of it0.guide) if (g.at !== 'main') w = P.tap(it0, w, g.at); ok(P.judge(it0, P.value(it0, w)).right && sinks(it0.data.opts[2], it0.data) && ![0, 1, 3].some(i => sinks(it0.data.opts[i], it0.data)), 'the guide leads to the answer'); }
const times = [], LV = Array.from({ length: 6 }, () => ({ n: 0 })), look = o => JSON.stringify([o.c, o.up]), feats = o => o.k === 'card' ? o.c : o.k === 'turn' ? [o.up[0] === 'f' ? 0 : 1, o.up[1]] : o.c.flat(), total = { n: 0, st: 0 }, worst = [];
const named = d => { const w = d.claim.match(/\p{L}+/gu).map(x => WORDS[x] || WORDS[x.replace(/s$/, '')]).filter(Boolean); return c => w.filter(([f, v]) => c[f] === v).length; }, most = l => l.indexOf(Math.max(...l)), least = l => l.indexOf(Math.min(...l));
const alike = d => { const F = d.opts.map(feats); return F.map((a, i) => F.reduce((t, b, j) => t + (i === j || a.length !== b.length ? 0 : a.filter((x, k) => x === b[k]).length), 0)); }, one = o => Array.isArray(o.c && o.c[0]) ? null : o.c;
const DUMB = {      // players that don't think
  'first option': () => 0, 'last option': () => 3, 'always none': () => 'stand', 'the odd one out': (d) => least(alike(d)), 'the commonest look': d => most(alike(d)),
  'most words of the claim on it': d => one(d.opts[0]) ? most(d.opts.map(o => named(d)(o.c))) : 0, 'fewest words of the claim on it': d => one(d.opts[0]) ? least(d.opts.map(o => named(d)(o.c))) : 1,
  'half of the claim fits': d => { if (!one(d.opts[0])) return 2; const n = d.opts.map(o => named(d)(o.c)), i = n.indexOf(1); return i < 0 ? 'stand' : i; }, 'most figures': d => most(d.opts.map(o => o.c ? (one(o) ? o.c[3] : TR.sum(o.c.map(c => c[3]))) : o.up[1])), 'fewest figures': d => least(d.opts.map(o => o.c ? (one(o) ? o.c[3] : TR.sum(o.c.map(c => c[3]))) : o.up[1])),
  'reads every claim as “all”': d => { const m = /^(?:All|None of the|Only|Most) (.+?) (?:on the table )?(?:are|come) (.+)!$/.exec(d.claim); if (!m || !one(d.opts[0])) return 'stand'; const i = d.opts.findIndex(o => is(m[1])(o.c) && !is(m[2])(o.c)); return i < 0 ? 'stand' : i; }
};
for (const i of P.ideas) {
  const seen = new Set(), per = { n: 0, st: 0, pos: [0, 0, 0, 0] };
  for (let level = i.lv[0]; level <= i.lv[1]; level++) for (let s = 1; s <= SEEDS; s++) {
    const t = performance.now(), it = TR.make('box', i.id, level, s); times.push(performance.now() - t); if (!ok(it, `${i.id} ${level} ${s}: an item`)) continue;
    const d = it.data, id = it.recipe, bad = TR.lint(it); ok(!bad.length, `${id}: ${bad.join('; ')}`); ok(TR.same(TR.remake(id), it), id + ' rebuilds'); let hits; try { hits = d.opts.map(o => sinks(o, d)); } catch (e) { ok(false, id + ': ' + e.message); continue; }
    const want = hits.filter(Boolean).length === 0 ? 'stand' : hits.indexOf(true); ok(hits.filter(Boolean).length < 2, `${id}: more than one card sinks it: ${d.claim}`); ok(want === it.answer, `${id}: ${want} and not ${it.answer}: ${d.claim}`); ok(new Set(d.opts.map(look)).size === 4, id + ': two look the same');
    for (const x of [d.claim, d.say, d.why, d.note || 'A.', ...d.says.filter(Boolean)]) { ok(/^[\p{Lu}\d“].*[.!”]$/u.test(x) && !/undefined|NaN|\s\s|["'{}]/.test(x), `${id}: ${x}`); ok(!/\ba [aeio]|\ban [^aeio]/.test(x.replace(/a one/g, '')), `${id}: a or an: ${x}`); } ok(d.says.every((x, j) => (x === '') === (j === it.answer)), id + ': a sentence for every wrong card');
    ok(!it.trap || !P.judge(it, it.trap.answer).right, id + ': trap'); if (it.law) ok(it.law.id === 'if' && it.law.turned === (it.answer === 'stand') && it.law.without !== it.answer, id + ': the law puzzle has its wrong door');
    d.opts.forEach((o, j) => { if (o.k === 'card' && d.says[j]) truth(d.says[j], o.c, id); if (d.says[j]) counts(d.says[j], d, j, id); if (o.k === 'turn' && it.answer !== j) { const [f, n] = o.up[0] === 'f' ? [o.up[1], o.back[1]] : [o.back[1], o.up[1]], m = /^Behind (every|a) (\w+) .* (\d)!$/.exec(d.claim), x = SH[f] === m[2]; ok(!x || (m[1] === 'every' ? n === +m[3] : n !== +m[3]), id + ': what is behind a wrong card must not sink the claim'); } });
    if (it.answer !== 'stand') { const o = d.opts[it.answer]; if (o.k === 'card') { truth(d.say, o.c, id); const w = /card: (it|they)( .*)/.exec(d.why); if (w) truth((w[1] === 'it' ? 'It' : 'They') + w[2], o.c, id); } counts(d.say, d, it.answer, id); counts(d.why, d, it.answer, id); ok(!/\b(first|second|third|fourth)\b/.test(d.why) || d.why.includes(TR.boxWords.ORD[it.answer]), id + ': points at the right one: ' + d.why);
      if (o.k === 'turn') { const [f, n] = o.up[0] === 'f' ? [o.up[1], o.back[1]] : [o.back[1], o.up[1]]; ok(sinks({ up: ['f', f] }, d) && d.say.includes(SH[f]) && d.say.includes(String(n)), id + ': the turned card says what is on it'); } }
    if (s <= 12) for (const a of [0, 1, 2, 3, 'stand']) { const r = P.run(it, a, P.fill(it, a)), right = a === it.answer; ok(r.end === (right ? 'right' : 'breaks') && r.steps.every((x, j) => x.ok === (right || j < r.steps.length - 1)), id + ': the run'); ok(r.say && r.say.split(/\s+/).length <= 14, id + ': say: ' + r.say); ok(!r.steps.some(x => /NaN|undefined/.test(x.show || '')), id + ': a hole in the run'); }
    seen.add(JSON.stringify(d)); per.n++; total.n++; if (it.answer === 'stand') { per.st++; total.st++; } else per.pos[it.answer]++; const L = LV[(level - 1) >> 1], fair = ['all', 'both', 'nobody'].includes(i.id); L.n++; if (!fair) L.m = (L.m || 0) + 1; for (const k in DUMB) { if (fair && /every claim/.test(k)) continue; const a = DUMB[k](d); if (a === it.answer) { L[k] = (L[k] || 0) + 1; per[k] = (per[k] || 0) + 1; } }
  }
  const all = SEEDS * (i.lv[1] - i.lv[0] + 1), top = Object.keys(DUMB).map(k => [per[k] || 0, k]).sort((a, b) => b[0] - a[0])[0]; worst.push([top[0] / per.n, i.id, top[1]]); console.log(`${i.id.padEnd(9)} ${i.lv.join('-').padEnd(5)} stands ${f2(per.st / per.n)} · different ${f2(seen.size / all)} · best player who doesn’t think: ${top[1]} ${f2(top[0] / per.n)}`); ok(seen.size / all > 0.9, i.id + ': different ones'); ok(Math.max(...per.pos) < per.n * 0.3, i.id + ': the right card has no favourite place'); ok(per.st / per.n > 0.15 && per.st / per.n < 0.6, i.id + ': stands ' + f2(per.st / per.n));
}
for (let l = 1; l <= 12; l++) ok(P.ideas.filter(i => !i.law && l >= i.lv[0] && l <= i.lv[1]).length >= 2, 'two ideas without a law at level ' + l);
console.log('stands ' + f2(total.st / total.n)); ok(Math.abs(total.st / total.n - 1 / 3) < 0.05, 'one claim in three stands: ' + f2(total.st / total.n));
for (const k in DUMB) { const v = LV.map(L => (L[k] || 0) / (/every claim/.test(k) ? L.m : L.n));      // reading it as “all” is no mistake where the claim is about all
  console.log(k.padEnd(34) + v.map(f2).join('  ')); v.forEach((x, j) => ok(x < (j < 2 ? 0.55 : 0.42), `${k} is right in ${f2(x)} at levels ${2 * j + 1}-${2 * j + 2}`)); }
times.sort((a, b) => a - b); console.log(`sentences checked: ${told}; TR.make ${f2(times[times.length >> 1])} ms, slowest ${times.at(-1).toFixed(0)} ms`); ok(times[times.length >> 1] < 3 && times.at(-1) < 200, 'speed');
end('box');
