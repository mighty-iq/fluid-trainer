/* Copycats: the eight puzzles against the contract, against a second program that reads the signs alone, and with every row that can be tapped.
   node tests/vcopy.test.mjs      Every check is also run on a spoiled copy and has to notice it. */
import { createHash } from 'node:crypto'; import { load, ok, end } from './load.mjs';
const T = load(), P = T.places.vcopy, KEYS = Array.from({ length: 8 }, (_, i) => 'v' + (i + 1)), items = () => KEYS.map(k => T.scripted('vcopy', k)), words = s => s.trim().split(/\s+/).length;
const DIGEST = 'f7d1244c5653030b1f6a8f1b', NAMES = ['Ada', 'Ben', 'Cal', 'Dot', 'Eli', 'Fay'], SIGN = { o: 'circle', t: 'triangle', s: 'square', d: 'diamond', x: 'cross' }, PLACE = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth'], NUM = { one: 1, two: 2, three: 3, four: 4, five: 5 };

/* ---------- the second program: a mistake is a place with a wrong sign, '2s'; a row grew from another one if it has all of its mistakes and one more ---------- */
const M = (d, n) => { const out = []; for (let i = 0; i < 6; i++) if (d.rows[n].charAt(i) !== d.key.charAt(i)) out.push(i + 1 + d.rows[n].charAt(i)); return out; };
const inside = (a, b) => a.every(m => b.includes(m)), grew = (d, from, to) => from !== to && inside(M(d, from), M(d, to)) && M(d, to).length - M(d, from).length === 1, from = (d, n) => NAMES.filter(m => grew(d, m, n));
/** The ends of every way back from n. */
const starts = (d, n, step = from) => { const s = step(d, n); return s.length ? [...new Set(s.flatMap(m => starts(d, m, step)))] : [n]; }, right = (d, step = from) => (d.chain ? starts(d, d.who, step) : step(d, d.who));
/** Another way to read "one more mistake": the copier wrote one sign wrong, even where the sign was wrong already. */
const slip = (d, n) => NAMES.filter(m => m !== n && [0, 1, 2, 3, 4, 5].filter(i => d.rows[m][i] !== d.rows[n][i]).length === 1 && [0, 1, 2, 3, 4, 5].some(i => d.rows[m][i] !== d.rows[n][i] && d.rows[n][i] !== d.key[i]));
/** The rows of the solution, first row on top. */
const line = d => { const out = [d.who]; while (from(d, out[0]).length) out.unshift(from(d, out[0])[0]); for (let n; (n = NAMES.find(m => grew(d, out[out.length - 1], m)));) out.push(n); return out; };
const few = (list, f) => { const m = Math.min(...list.map(f)); return list.filter(x => f(x) === m); }, others = d => NAMES.filter(n => n !== d.who), alike = (d, n) => [...d.rows[n]].filter((s, i) => s !== d.rows[d.who][i]).length, spots = (d, n) => M(d, n).map(m => m[0]);

const CHECK = {
  'the contract'(all) { return all.flatMap((it, i) => T.lint(it).map(b => KEYS[i] + ': ' + b).concat(T.same(T.remake(it.recipe), it) ? [] : [KEYS[i] + ' does not come back from its recipe'], it.retry ? [KEYS[i] + ' has a second try'] : [], P.how.split(/(?<=\.)\s/).length === 2 ? [] : ['how'])); },
  'of the five rows one is right, and it is the answer'(all) { return all.flatMap((it, i) => { const d = it.data, fit = right(d), said = others(d).filter(n => P.judge(it, n).right); return [!T.same(fit, [it.answer]) && 'right by the signs: ' + fit, !T.same(said, [it.answer]) && 'judge says ' + said, (P.judge(it, d.who).right || P.judge(it, null).right) && 'nobody or the asked one is right'].filter(Boolean).map(x => KEYS[i] + ': ' + x); }); },
  'who takes a wrong sign written wrong in another way for one more mistake finds the same row'(all) { return all.flatMap((it, i) => { const d = it.data, loop = (n, seen) => { const s = slip(d, n).filter(m => !seen.includes(m)); return s.length ? s.flatMap(m => loop(m, seen.concat(m))) : [n]; }, fit = d.chain ? [...new Set(loop(d.who, [d.who]))] : slip(d, d.who), good = d.chain ? fit.filter(n => !slip(d, n).length) : fit; return T.same(good, [it.answer]) ? [] : [`${KEYS[i]}: ${fit}`]; }); },
  'nobody can have copied two rows, and no mistake is made twice'(all) { return all.flatMap((it, i) => { const d = it.data, bad = NAMES.filter(n => from(d, n).length > 1).map(n => n + ' copied ' + from(d, n)); for (const m of new Set(NAMES.flatMap(n => M(d, n)))) { const first = NAMES.filter(n => M(d, n).includes(m) && !from(d, n).some(q => M(d, q).includes(m))); if (first.length !== 1) bad.push(m + ' was first made by ' + first); } if (NAMES.some(n => !M(d, n).length)) bad.push('a row without a mistake'); if (new Set(NAMES.map(n => d.rows[n])).size < 6) bad.push('two equal rows'); return bad.map(b => KEYS[i] + ': ' + b); }); },
  'a chain has three rows at least, ends with the asked one, and does not begin with the fewest mistakes'(all) { return all.flatMap((it, i) => { const d = it.data; if (!d.chain) return []; const L = line(d); return L.length > 2 && L[L.length - 1] === d.who && Math.min(...NAMES.map(n => M(d, n).length)) < M(d, it.answer).length ? [] : [KEYS[i] + ': ' + L]; }); },
  'the solution joins every mistake from the row where it was first made to the last one'(all) {
    return all.flatMap((it, i) => { const d = it.data, L = line(d), t = P.tell(it), svg = t.steps[t.steps.length - 1].show, rows = [...svg.matchAll(/class="vcopy-row ([^"]*)" transform="translate\(0 (\d+)\)"/g)].map(m => [m[1], +m[2]]), names = [...svg.matchAll(/<g data-k="([A-Z][a-z]+)vcopy-row"/g)].map(m => m[1]), top = +rows[0][1], pitch = rows[1][1] - top;
      const bands = [...svg.matchAll(/vcopy-band" x="([\d.]+)" y="([\d.]+)" width="30" height="([\d.]+)"/g)].map(m => [(+m[1] + 15 - 68) / 40 + 0.5, Math.round((+m[2] - top) / pitch), Math.round((+m[3] - 31) / pitch)].join()).sort(), want = M(d, L[L.length - 1]).map(m => { const k = L.findIndex(n => M(d, n).includes(m)); return [+m[0], k, L.length - 1 - k].join(); }).sort();
      return [!T.same(names.slice(0, L.length), L) && 'order ' + names, !T.same(bands, want) && `bands ${bands.join(' ')} for ${want.join(' ')}`, !/ok/.test(rows[L.indexOf(it.answer)][0]) && 'the answer is not marked', rows.filter(r => /pale/.test(r[0])).length !== 6 - L.length && 'pale rows'].filter(Boolean).map(x => KEYS[i] + ': ' + x); });
  },
  'every sentence is true'(all) {
    return all.flatMap((it, i) => { const d = it.data, C = claims(KEYS[i], d), bad = Object.entries(C).filter(([, v]) => v !== true).map(([k]) => `${KEYS[i]}: not true: ${k}`); if (Object.keys(C).join(' ') !== d.why) bad.push(`${KEYS[i]}: sentences without a check: ${d.why}`);
      if (d.chain ? it.ask !== `Each copy added one mistake. Who began the chain that ends with ${d.who}?` || NAMES.some(n => grew(d, d.who, n)) : it.ask !== `Whose row did ${d.who} copy before adding one more mistake?`) bad.push(KEYS[i] + ': the question');
      for (const n of others(d)) { const say = P.run(it, n).say, a = /^(\w+)’s wrong (\w+) in the (\w+) place isn’t in (\w+)’s row\.$/.exec(say), b = /^(\w+) has all of (\w+)’s mistakes and one more: the other way round\.$/.exec(say), c = /^(\w+) copied (\w+), so the chain began earlier\.$/.exec(say), e = /^(\w+) has only (\w+) of (\w+)’s (\w+) mistakes\.$/.exec(say), k = a && PLACE.indexOf(a[3]);
        const good = n === it.answer ? say === (d.chain ? `Yes: the chain goes back to ${n}.` : `Yes: ${d.who}’s row is ${n}’s plus one mistake.`) : a ? a[1] === n && a[4] === d.who && SIGN[d.rows[n][k]] === a[2] && d.rows[n][k] !== d.key[k] && d.rows[n][k] !== d.rows[d.who][k] : b ? b[1] === n && b[2] === d.who && grew(d, d.who, n) : c ? d.chain && c[1] === n && T.same(from(d, n), [c[2]]) && line(d).includes(n) : e ? !d.chain && e[1] === n && e[3] === d.who && inside(M(d, n), M(d, d.who)) && NUM[e[2]] === M(d, n).length && NUM[e[4]] === M(d, d.who).length && NUM[e[4]] - NUM[e[2]] > 1 : false;
        if (!good) bad.push(`${KEYS[i]} ${n}: ${say}`); if (words(say) > 14) bad.push('long: ' + say); }
      return bad; });
  },
  'a quick look gets at most half of them'(all) {
    const LAZY = { 'the row most alike': d => few(others(d), n => alike(d, n)), 'the fewest mistakes': d => few(others(d), n => M(d, n).length), 'one mistake fewer': d => others(d).filter(n => M(d, n).length === M(d, d.who).length - 1), 'wrong in the same places, one fewer': d => others(d).filter(n => spots(d, n).length === spots(d, d.who).length - 1 && inside(spots(d, n), spots(d, d.who))), 'the row above': d => NAMES.slice(Math.max(0, NAMES.indexOf(d.who) - 1), NAMES.indexOf(d.who)), 'the row below': d => NAMES.slice(NAMES.indexOf(d.who) + 1, NAMES.indexOf(d.who) + 2) };
    return Object.entries(LAZY).map(([k, f]) => [k, all.reduce((s, it) => { const a = f(it.data); return s + (a.includes(it.answer) ? 1 / a.length : 0); }, 0)]).filter(([, s]) => s > 4).map(([k, s]) => `${k}: ${s.toFixed(1)} of 8`);
  },
  'the picture on the first page is none of the eight'(all) { const c = P.cover(), of = s => [...s.matchAll(/ d="([^"]+)"/g)].map(m => m[1]).join(); return (/^<svg[^>]*viewBox/.test(c) && !/data-do/.test(c) ? [] : ['no picture']).concat(all.flatMap((it, i) => [P.thumb(it, { w: 1, h: 1 }), P.plate(it, P.start(it), { w: 336, h: 300 })].some(s => of(s) === of(c)) ? [KEYS[i]] : [])); },
  'the eight puzzles are the ones that were given out'(all) { const h = createHash('sha256').update(JSON.stringify(all)).digest('hex').slice(0, 24); return h === DIGEST ? [] : [`the digest is ${h}`]; }
};
/** What the sentences say, one by one. */
function claims(k, d) {
  const has = (n, ...m) => T.same(M(d, n), m), n = x => M(d, x).length, both = (a, b) => M(d, a).filter(m => M(d, b).includes(m)), part = x => NAMES.filter(q => { const c = both(q, x).length; return c > 0 && c < n(x); });
  return {
    v1: () => ({ 'A copy keeps the mistakes of the row it came from.': NAMES.every(a => from(d, a).every(b => inside(M(d, b), M(d, a)))), 'Cal has Ada’s one mistake, and one more.': n('Ada') === 1 && grew(d, 'Ada', 'Cal') }),
    v2: () => ({ 'Ben has both of Dot’s mistakes and one more, so Ben copied Dot.': n('Dot') === 2 && grew(d, 'Dot', 'Ben') && T.same(from(d, 'Ben'), ['Dot']), 'Dot has Fay’s one mistake and one more.': n('Fay') === 1 && grew(d, 'Fay', 'Dot') }),
    v3: () => ({ 'Ada and Eli are wrong in the same two places.': T.same(spots(d, 'Ada'), spots(d, 'Eli')) && n('Ada') === 2, 'But only Eli wrote the same wrong signs there as Ben.': both('Eli', 'Ben').length === 2 && both('Ada', 'Ben').length < 2 }),
    v4: () => ({ 'Everybody has the first mistake, so it tells nothing.': NAMES.every(q => M(d, q)[0] === M(d, 'Fay')[0]), 'The wrong circle does: Cal and Eli have it, but Eli has more than Fay.': (() => { const o = M(d, 'Fay').filter(m => m[1] === 'o'); return o.length === 1 && T.same(NAMES.filter(q => q !== 'Fay' && M(d, q).includes(o[0])), ['Cal', 'Eli']) && n('Eli') > n('Fay') && n('Cal') < n('Fay'); })() }),
    v5: () => ({ 'Eli copied Ben, and Ben copied Dot.': T.same(from(d, 'Eli'), ['Ben']) && T.same(from(d, 'Ben'), ['Dot']), 'Nobody has just one of Dot’s two mistakes, so Dot made both alone.': n('Dot') === 2 && !part('Dot').length }),
    v6: () => ({ 'Ben, Cal, Ada, Fay: five mistakes, four, three, two, and always the same ones.': T.same(['Ben', 'Cal', 'Ada', 'Fay'].map(n), [5, 4, 3, 2]) && grew(d, 'Cal', 'Ben') && grew(d, 'Ada', 'Cal') && grew(d, 'Fay', 'Ada'), 'Nobody has just one of Fay’s two.': !part('Fay').length }),
    v7: () => ({ 'Dot and Fay are wrong in the same four places, but only Dot has Ada’s signs there.': n('Dot') === 4 && T.same(spots(d, 'Dot'), spots(d, 'Fay')) && both('Dot', 'Ada').length === 4 && both('Fay', 'Ada').length < 4, 'Before Dot came Eli, before Eli Cal.': T.same(from(d, 'Dot'), ['Eli']) && T.same(from(d, 'Eli'), ['Cal']) }),
    v8: () => ({ 'Ada is wrong in the fifth place too, but with another sign.': spots(d, 'Ada').includes('5') && spots(d, 'Fay').includes('5') && d.rows.Ada[4] !== d.rows.Fay[4], 'Ben’s one mistake is in Fay’s row with the same sign.': n('Ben') === 1 && inside(M(d, 'Ben'), M(d, 'Fay')) })
  }[k]();
}

/* ---------- run them, then spoil something and see whether each one notices ---------- */
const all = items(); for (const [name, f] of Object.entries(CHECK)) { const bad = f(all); ok(!bad.length, name + ': ' + bad.slice(0, 3).join(' | ')); }
for (const [i, it] of all.entries()) console.log(`  ${KEYS[i]} ${it.data.chain ? 'who began the chain that ends with' : 'whose row did'} ${it.data.who}${it.data.chain ? '' : ' copy'}: ${it.answer}; ${line(it.data).join(' > ')}; luck 1 in 5`);
const spoil = (k, f) => { const c = items(); f(c[k - 1]); return c; }, swap = (o, name, g) => { const f = o[name]; o[name] = g(f); return [items(), () => { o[name] = f; }]; }, SPOILED = {
  'the contract': () => spoil(1, it => { it.ask = 'x'.repeat(90); }),
  'of the five rows one is right, and it is the answer': () => spoil(1, it => { it.data.rows.Eli = 'otsdoo'; }),
  'who takes a wrong sign written wrong in another way for one more mistake finds the same row': () => spoil(4, it => { it.data.rows.Ada = 'dxtooo'; }),
  'nobody can have copied two rows, and no mistake is made twice': () => spoil(8, it => { it.data.rows.Eli = 'ddsxtd'; }),
  'a chain has three rows at least, ends with the asked one, and does not begin with the fewest mistakes': () => spoil(5, it => { it.data.who = 'Ben'; }),
  'the solution joins every mistake from the row where it was first made to the last one': () => swap(P, 'tell', f => it => { const t = f(it); t.steps[t.steps.length - 1] = t.steps[0]; return t; }),
  'every sentence is true': () => spoil(3, it => { it.data.why = it.data.why.replace('only Eli', 'only Ada'); }),
  'a quick look gets at most half of them': () => items().map(() => T.scripted('vcopy', 'v1')),
  'the picture on the first page is none of the eight': () => swap(P, 'cover', () => () => P.thumb(items()[6], { w: 1, h: 1 })),
  'the eight puzzles are the ones that were given out': () => spoil(7, it => { it.data.rows.Ben = 'osdoxo'; })
};
for (const name of Object.keys(CHECK)) { const s = SPOILED[name](), undo = typeof s[1] === 'function' ? s[1] : null; let n; try { n = CHECK[name](undo ? s[0] : s).length; } catch (e) { n = 1; } if (undo) undo(); ok(n > 0, 'spoiled on purpose, and this check did not notice: ' + name); }
end('vcopy');
