/* What the review and a new player found in Does it work? (24 December 2026): one check for each finding; every one of them failed on the version before.
   node tests/works-round1.test.mjs [seeds]
   It reads the board with checkers/works.mjs, so it shares no reasoning with the app. The exact test is worked out here once more. */
import { load, ok, end } from './load.mjs'; import { solve } from '../checkers/works.mjs';
const TR = load(['works']), P = TR.places.works, W = P.W, N = +process.argv[2] || 40, sum = l => l.reduce((a, b) => a + b, 0), share = (n, z) => z ? Math.round(100 * n / z) : 0;

/* ---------- the exact test, by counting: how many ways are there to deal the good ones out over the two rows, for all like rows at once ---------- */
const row_ = n => { const l = [1n]; for (let k = 1; k <= n; k++) l.push(l[k - 1] * BigInt(n - k + 1) / BigInt(k)); return l; }, C = []; const choose = (n, k) => k < 0 || k > n ? 0n : (C[n] = C[n] || row_(n))[k];
function odds(tables) {
  let ways = { 0: 1n }, seen = 0; for (const [a, n, b, m] of tables) { seen += a; const next = {}; for (const x in ways) for (let y = Math.max(0, a + b - m); y <= Math.min(n, a + b); y++) next[+x + y] = (next[+x + y] || 0n) + ways[x] * choose(n, y) * choose(m, a + b - y); ways = next; }
  const all = Object.values(ways).reduce((x, y) => x + y, 0n), rare = Object.values(ways).filter(w => w <= ways[seen]).reduce((x, y) => x + y, 0n); return Number(rare * 1000000n / all) / 1e6;
}
/** The like pairs of a board as tables, view by view: { all: [[good with it, all with it, good without, all without], …], by: … }. */
function tables(it, S) {
  const rows = Object.values(S.B.views).flatMap(v => v.rows), out = {}; if (S.pairs.every(p => p[0] === 'e')) { const e = [0, 1].map(k => [0, 1].map(a => sum(it.data.cells.filter(c => c[0] === a).map(c => c[3][k])))); return { all: [[e[0][0], e[0][0] + e[1][0], e[0][1], e[0][1] + e[1][1]]] }; }
  for (const p of S.pairs) { if (p[0] === 'e') continue; const l = p.split('-').map(id => rows.find(r => r.id === id)), [w, o] = l[0].things.includes(S.B.x) ? l : [l[1], l[0]], n = r => r.n.on + r.n.mid + r.n.off + r.n.gone, c = r => S.B.counts(r.n), more = c(w) * n(o) > c(o) * n(w), v = /k/.test(p) ? 'by' : /m/.test(p) ? 'by2' : 'all'; (out[v] = out[v] || []).push([c(w) + (more ? 0 : w.n.gone), n(w), c(o) + (more ? o.n.gone : 0), n(o)]); }
  return out;
}
/** What the rows of "All" say, all with it against all without it. */
const allSays = it => { const d = it.data; if (d.alt) return null; const g = a => { const l = d.cells.filter(c => d.arms[c[0]].includes(d.x) === a); return { n: sum(l.map(c => sum(c[3]))), on: sum(l.map(c => sum(d.cnt.map(k => c[3][k])))) }; }, w = g(true), o = g(false); if (!w.n || !o.n) return null; const z = (w.on * o.n - o.on * w.n) * d.up; return z === 0 ? 'same' : z > 0 ? 'helps' : 'harms'; };
const flip = { helps: 'harms', harms: 'helps', same: 'same' };

/* ---------- puzzle by puzzle ---------- */
const by = {}, form = {}, hint = {}, few = { n: 0, chance: 0, small: 0 }, miss = { n: 0, known: 0 }, seen = {};
for (const i of P.ideas) for (let l = i.lv[0]; l <= i.lv[1]; l++) for (let s = 1; s <= N; s++) {
  const it = TR.make('works', i.id, l, s * 389 + l); if (!it) continue; const d = it.data, S = solve(TR, P, it), a = it.answer.say, all = allSays(it);
  if (a !== '?') { const T = tables(it, S); few.n++; if (Object.values(T).flat().some(t => t[1] < 10 || t[3] < 10)) few.small++; if (a !== 'same' && Object.values(T).some(t => odds(t) > 0.05)) few.chance++; }
  if (!i.held) { const k = Math.ceil(l / 2), o = by[k] = by[k] || { n: 0, all: 0, turned: 0 }, w = 1 / P.ideas.filter(x => !x.held && x.lv[0] <= l && x.lv[1] >= l).length; o.n += w; if (all === a) o.all += w; /* the opposite of all together, "can't be known" where a row is missing */ const cells = new Set(d.cells.map(c => c[0] + '' + c[1])).size, whole = d.dims[0] && d.dims[0].id !== 'town' ? d.arms.length * new Set(d.cells.map(c => c[1])).size : d.who && d.who.has ? 4 : cells, gap = cells < whole || !!d.alt; if ((gap ? '?' : flip[all]) === a) o.turned += w; if (d.who && gap) { miss.n++; if (a !== '?') miss.known++; } }
  const f = form[i.id] = form[i.id] || { n: 0 }; f.n++; f[a] = (f[a] || 0) + 1; const q = TR.helps.read(it).kind, h = hint[q] = hint[q] || { n: 0, open: 0 }; h.n++; if (a === '?') h.open++;
  if (P.W.given(d) && !d.veil && !d.left) seen.alike = (seen.alike || 0) + (/Apart from that they were all alike\./.test(P.plate(it, P.start(it), { w: 366, h: 480 })) ? 0 : 1);
}
/* S1 */
ok(few.small === 0, `${few.small} of ${few.n} puzzles have fewer than ten figures in a row that counts`); ok(few.chance === 0, `${share(few.chance, few.n)} % of the puzzles say "helps" or "harms" where chance does that easily`);
ok(/Chance is left out/.test(P.plate(TR.scripted('works', 'controls'), P.start(TR.scripted('works', 'controls')), { w: 336, h: 288 })), 'the first board doesn’t say that chance is left out');
{ let n = 0; for (const id of ['plain', 'split', 'forwhom']) for (let s = 1; s < 20; s++) { const i = P.ideas.find(x => x.id === id), it = TR.make('works', id, i.lv[0], s); if (it.answer.say === '?') continue; if (!/chance is left out/.test(P.run(it, { p: null, say: '?' }, P.fill(it, { p: null, say: '?' })).say)) n++; } ok(!n, `${n} runs after "can’t be known" don’t name chance`); }
/* S3 */
console.log('right by pair of heights: ' + Object.entries(by).map(([k, o]) => `${2 * k - 1}-${2 * k} all together ${share(o.all, o.n)}, its opposite ${share(o.turned, o.n)}`).join(' · '));
for (const [k, o] of Object.entries(by)) { if (k < 3) continue; const name = `heights ${2 * k - 1} and ${2 * k}`; ok(o.turned / o.n <= 0.4, `${name}: the opposite of all together is right in ${share(o.turned, o.n)} %`); ok(o.all / o.n >= 0.25, `${name}: what all together says is right in only ${share(o.all, o.n)} %`); }
ok(miss.known / miss.n >= 0.25, `where a row is missing, it can be known all the same in only ${share(miss.known, miss.n)} %`);
/* k1: the same dice on two heights */
for (const i of P.ideas) for (let l = i.lv[0]; l < i.lv[1]; l++) { let n = 0, twice = 0; for (let s = 1; s <= 60; s++) { const [x, y] = [l, l + 1].map(h => i.draw(TR.rng('dice' + s), h)); if (!x || !y) continue; n++; if (TR.same(x.data, y.data)) twice++; } ok(twice <= n / 4, `${i.id}: the same dice give the same puzzle at ${l} and ${l + 1} (${twice} of ${n})`); }
/* k3: every reason in the question about a line, held against the numbers of the puzzle */
const REASON = {
  'It doesn’t come by itself. One of the two does it.': (it, r) => r[0].on !== r[r.length - 1].on, 'It doesn’t come by itself. One row shows what did it.': it => it.answer.say !== '?', 'Both things are new here. That doesn’t say which.': it => it.data.arms[0].length === 2, 'Both things are new here, and only one counts.': it => it.answer.say === 'same' || it.answer.say === 'harms' || it.law.turned,
  'It doesn’t come and go. One kind does better all along.': it => [0, 1].every(a => { const s = [0, 1].map(k => { const l = it.data.cells.filter(c => c[0] === a && c[1] === k); return sum(l.map(c => c[3][0])) / sum(l.map(c => sum(c[3]))); }); return (s[0] > s[1]) === (it.data.cells[0][1] >= 0 && KIND(it) === 0); }), 'Not all of it. Some do well without it, too.': (it, r) => it.data.up > 0 && r[1].on > 0,
  'The new thing is just what misleads here.': it => !it.law.turned, 'The count is of those that ended well. No trouble.': it => it.data.up > 0, 'Not by itself. It takes the length of the rows, too.': (it, r) => r[0].n !== r[1].n, 'The longer row has more of everything.': (it, r) => { const [a, b] = r[0].n > r[1].n ? r : [r[1], r[0]]; return a.on > b.on && a.n - a.on > b.n - b.on && !it.law.turned; },
  'Nothing is rare here. Each row has ten or more.': (it, r) => r.every(x => x.n >= 10), 'Nothing is rare here. There are dozens in each row.': (it, r) => r.every(x => x.n >= 24), 'Nobody is in danger here.': () => true, 'There is no lamp, only rows.': () => true
};
const KIND = it => { const s = [0, 1].map(k => { const l = it.data.cells.filter(c => c[1] === k && c[0] === 0); return sum(l.map(c => c[3][0])) / sum(l.map(c => sum(c[3]))); }); return s[0] > s[1] ? 0 : 1; };
{ const wrong = {}; for (const i of P.ideas.filter(x => x.law)) for (let l = i.lv[0]; l <= i.lv[1]; l++) for (let s = 1; s <= 25; s++) { const it = TR.make('works', i.id, l, s * 61 + l); if (!it) continue; const L = TR.lines.law(it), rows = it.data.arms.map((_, a) => W.count(it.data, 'a' + a)); for (const [k, t] of Object.entries(L.breaks)) if (!REASON[t] || !REASON[t](it, rows)) { const x = wrong[i.id + ': ' + t] = wrong[i.id + ': ' + t] || [0, it.recipe]; x[0]++; } } for (const [t, [n, e]] of Object.entries(wrong)) ok(false, `${n} times false in the question about a line, ${t} (${e})`); ok(true); }
/* k4 */
for (const [q, h] of Object.entries(hint)) ok(h.n < 30 || h.open / h.n > 0.05 && h.open / h.n < 0.7, `the hint "${q}" gives it away: can’t be known in ${share(h.open, h.n)} %`);
/* k5, k8, k11 */
ok(!seen.alike, `${seen.alike} boards don’t say that they were alike in everything else`); ok(/one button for everything else that could matter/.test(P.how), 'nothing says that whatever else could matter has a button'); ok(form.before.same / form.before.n <= 0.6, `before is "no difference" in ${share(form.before.same, form.before.n)} %`);
for (const i of P.ideas.filter(x => x.held)) { let n = 0, right = 0; for (let l = i.lv[0]; l <= i.lv[1]; l++) for (let s = 1; s <= 40; s++) { const it = TR.make('works', i.id, l, s * 17 + l); if (!it) continue; n++; if (allSays(it) === it.answer.say) right++; } ok(right / n < 0.7, `${i.id} is held back, and all together says it in ${share(right, n)} %`); }
/* the new player: a second tap takes nothing back, a miss shows which half was wrong, and rows are practised once before they are needed */
{ const it = TR.make('works', 'cut', 4, 3); let w = P.start(it); w = P.tap(it, P.tap(it, w, 'e0'), 'e1'); ok(w.p.length === 2, 'a second tap on two marked rows takes them back'); w = P.tap(it, P.tap(it, w, 'helps'), 'helps'); ok(w.say === 'helps', 'a second tap on a verdict takes it back'); }
{ let n = 0; for (let s = 1; s <= 30; s++) { const it = TR.make('works', 'split', 8, s); if (!it.trap) continue; const a = it.trap.answer, r = P.run(it, a, P.fill(it, a)), html = r.work ? P.plate(it, r.work, { w: 366, h: 470 }) + P.tools(it, r.work) : ''; if ((html.match(/works-row[^"]*works-off/g) || []).length !== 2 || /key on works-off/.test(html) !== (a.say !== it.answer.say)) n++; } ok(!n, `${n} misses don’t show which half was wrong`); }
for (const id of ['bundle', 'already', 'cut', 'risk', 'before', 'forwhom', 'after']) ok(!!P.script['first_' + id], `${id}: nobody shows how to mark the two rows`);
/* found by the long run: where the rows can tell, nobody may be missing from By ending (a board on which only the winners were asked is meant to be empty there) */
{ let n = 0; for (const i of P.ideas) for (let l = i.lv[0]; l <= i.lv[1]; l++) for (let s = 1; s <= 150; s++) { const it = TR.make('works', i.id, l, s * 103 + l * 11); if (it && it.answer.say !== '?' && it.data.views.includes('end') && it.data.cells[0][3].some((_, k) => !it.data.cells.some(c => c[3][k]))) n++; } ok(!n, `${n} boards have an ending that nobody had`); }
end('works-round1');
