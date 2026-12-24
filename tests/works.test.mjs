/* Does it work?. node tests/works.test.mjs [seeds] [idea,idea] [--table] [--from=76]
   Every idea on every height: the contract of a place, one right answer (checkers/works.mjs, which reads the picture), the quick answer is wrong and something on the board says so,
   every sentence is true, every verdict is right often enough, careless players fail, no two puzzles look alike, and a puzzle is made in no time. */
import { load, ok, end } from './load.mjs'; import { check } from '../checkers/works.mjs';
const TR = load(['works']), P = TR.places.works, W = P.W, same = TR.same, N = +(process.argv[2] || 40), FROM = +((process.argv.find(x => x.startsWith('--from=')) || '--from=1').slice(7)), only = (process.argv[3] || '').replace(/^--.*/, '').split(',').filter(Boolean), t0 = Date.now();
const sum = l => l.reduce((a, b) => a + b, 0), cap = s => s[0].toUpperCase() + s.slice(1), gcd = (a, b) => b ? gcd(b, a % b) : a, words = s => s.split(/\s+/).length;

/* ---------- the numbers, added up here once more ---------- */
/** The people of a row: { n, on, off, mid, gone, k: how many of kind 0 and 1, m: the same for the second cut }. */
function row(d, id, cells) {
  const g = c => { const m = new RegExp(c + '(\\d)').exec(id); return m ? +m[1] : null; }, a = g('a'), k = g('k'), m = g('m'), e = g('e'), o = { n: 0, e: [0, 0, 0, 0], k: [0, 0, 0, 0, 0, 0], m: [0, 0], a: [0, 0, 0, 0] };
  for (const [A, K, M, c] of cells || d.cells) if ((a === null || a === A) && (k === null || k === K) && (m === null || m === M)) c.forEach((x, i) => { if (e !== null && e !== i) return; o.n += x; o.e[i] += x; o.k[K] += x; o.m[M] += x; o.a[A] += x; });
  o.on = sum(d.cnt.map(i => o.e[i])); return o;
}
const withX = (d, a) => d.arms[a].includes(d.x), arm = id => +/a(\d)/.exec(id)[1], order = (d, p) => withX(d, arm(p[0])) ? p : [p[1], p[0]];
/** "3 in 4", "half", "all", "none", "22 of 50", "5 to 10 of 25" as a part of the row. */
const share = t => { let m; t = t.toLowerCase().trim(); if (t === 'all') return [1, 1]; if (t === 'none') return [0, 0]; if (t === 'half') return [0.5, 0.5]; if ((m = /^(\d+) to (\d+) of (\d+)$/.exec(t))) return [m[1] / m[3], m[2] / m[3]]; if ((m = /^(\d+) (?:in|of) (\d+)$/.exec(t))) return [m[1] / m[2], m[1] / m[2]]; return null; };
const close = (a, b) => Math.abs(a - b) < 1e-9;
/** Is this what the two rows say? "3 in 4 stayed dry with it, 1 in 4 without." */
function told(d, t, p, cells) {
  const [w, o] = order(d, p).map(id => row(d, id, cells)), did = d.mid ? W.THREE[d.s][d.cnt.length > 1 ? 3 : 0] : d.up > 0 ? W.STORY[d.s].yes : W.STORY[d.s].no, is = (r, x) => x && close(x[0], r.on / r.n) && close(x[1], (r.on + r.e[3]) / r.n); let m;
  if ((m = new RegExp(`^(.+?) ${did}, with it and without\\.$`).exec(t))) { const q = /^(\d+) of (\d+)$/.exec(m[1]); return is(w, share(m[1])) && is(o, share(m[1])) && (!q || w.n === +q[2] && o.n === +q[2]); }
  if ((m = new RegExp(`^(\\d+ of \\d+) ${did} with it, (\\d+ of \\d+) without: equal shares\\.$`).exec(t))) { const own = (x, z) => x === `${z.on} of ${z.n}`; return own(m[1], w) && own(m[2], o) && w.n !== o.n && close(w.on * o.n, o.on * w.n); }      // the numbers of each row, never those of the other one
  m = new RegExp(`^(.+?) ${did} with it, (.+?) without\\.$`).exec(t); return !!m && is(w, share(m[1])) && is(o, share(m[2])) && !close(w.on * o.n, o.on * w.n);
}
const kindOf = (d, i, t, key) => W.DIM[d.dims[i].id][key].indexOf(t), VERB = { helps: 'it helps', harms: 'it harms', same: 'it makes no difference' };
function mixed(d, t, p) {      // "30 of these 40 are small, 10 of those 40.": these are the upper row
  const q0 = p[0][0] === 'e' ? ['a0', 'a1'] : p, on = ['all', 'by', 'by2'].map(v => d.order[v] ? W.rowsOf(d, v) : []).find(l => l.includes(q0[0])) || q0, q = q0.slice().sort((x, y) => on.indexOf(x) - on.indexOf(y)), R = q.map(id => row(d, id)); t = t.replace(/^All (\d+) of these (.+), (\d+ of those \d+\.)$/, '$1 of these $1 $2, $3'); let m = /^(\d+) of these (\d+) (.+), (\d+) of those (\d+)\.$/.exec(t), some = 0; const any = (f) => { for (const [i, c] of ['k', 'm'].entries()) if (d.dims[i]) for (const z of [0, 1]) some += f(i, c, z) ? 1 : 0; return some > 0; };
  if (m) return any((i, c, z) => W.DIM[d.dims[i].id].were[z] === m[3] && R[0][c][z] === +m[1] && R[0].n === +m[2] && R[1][c][z] === +m[4] && R[1].n === +m[5]) && !close(m[1] / m[2], m[4] / m[5]);
  m = /^All of these (.+), none of those\.$/.exec(t); return !!m && any((i, c, z) => W.DIM[d.dims[i].id].were[z] === m[1] && R[0][c][z] === R[0].n && R[1][c][z] === 0);
}
const names = Object.entries(W.THING), thing = (d, t) => (names.filter(([, n]) => t.includes(n)).sort((a, b) => b[1].length - a[1].length)[0] || [])[0], whom = d => W.STORY[d.s].of ? `${d.who.n}’s ${W.STORY[d.s].of}` : d.who.n;
/** The card: "Ben is old." or "Ada’s kite has a long tail already." */
function card(d, t) { const n = whom(d); if (!t.startsWith(n + ' ')) return false; const r = t.slice(n.length + 1); if (d.who.has) return d.who.has.length ? r === W.HAS[d.who.has[0]] + ' already.' : r === 'has nothing yet.'; return r === W.DIM[d.dims[0].id].who[d.who.k] + '.'; }
const verdict = (d, p, cells) => { const [w, o] = order(d, p).map(id => row(d, id, cells)), z = (w.on * o.n - o.on * w.n) * d.up; return z === 0 ? 'same' : z > 0 ? 'helps' : 'harms'; };
/** Is what the run says about this answer true? */
function trueSay(it, a, t) {
  const d = it.data, p = a.p, q = p && p[0][0] === 'e' ? ['a0', 'a1'] : p; let m;
  if (t === d.say && t) return SAY(it, t); if ((m = /^It could be like this, and then it (helps|harms|makes no difference)\.$/.exec(t))) { const v = m[1] === 'makes no difference' ? 'same' : m[1]; return !!d.alt && v !== a.say && d.alt.some(c => verdict(d, ['a0', 'a1'], c) === v); }
  if ((m = /^(Both rows had every town\. They|(.+) came after it\. These rows|These two rows) can tell: chance is left out here\.$/.exec(t))) return a.say === '?' && it.answer.say !== '?' && (/^Both/.test(t) ? d.dims[0].id === 'town' && [0, 1].every(z => new Set(d.cells.filter(c => c[0] === z).map(c => c[1])).size === 6) : m[2] ? !!d.dims[0].after && m[2].toLowerCase() === W.DIM[d.dims[0].id].it : !(d.dims[0] && (d.dims[0].after || d.dims[0].id === 'town')));
  if (p && told(d, t, q)) return true; if (p && mixed(d, t, p)) return true; if (!p) return false; if ((m = /^These rows differ in how it ended, not in (.+)\.$/.exec(t))) return p[0][0] === 'e' && m[1] === W.THING[d.x];
  const A = q.map(arm);
  if ((m = /^(Both|Neither) of these rows had (.+)\.$/.exec(t))) return m[2] === W.THING[d.x] && A.every(i => withX(d, i) === (m[1] === 'Both'));
  if ((m = /^These rows differ in (.+), too\.$/.exec(t))) { const z = thing(d, m[1]); return z !== d.x && d.arms[A[0]].includes(z) !== d.arms[A[1]].includes(z) && withX(d, A[0]) !== withX(d, A[1]); }
  if (t === 'One of these rows had a little. The question is about a lot.') return d.x === 'lots' && A.some(i => d.arms[i].includes('few'));
  if ((m = /^One row is from town ([A-F]), the other from town ([A-F])\.$/.exec(t))) return p.map(id => 'ABCDEF'[+/k(\d)/.exec(id)[1]]).join() === m[1] + ',' + m[2] && m[1] !== m[2];
  if ((m = /^One row (.+), the other (.+)\.$/.exec(t))) { const c = p[0].includes('k') ? 0 : 1, l = p.map(id => W.DIM[d.dims[c].id].who[+/[km](\d)/.exec(id)[1]]); return l[0] === m[1] && l[1] === m[2] && l[0] !== l[1]; }
  if ((m = /^These rows are without (.+)\. (.+) has (it|them) already\.$/.exec(t))) { const z = thing(d, m[1]); return (m[3] === 'them') === /^the (?!cat\b).*[^s]s$/.test(m[1]) && d.who.has.includes(z) && A.every(i => !d.arms[i].includes(z)) && m[2] === whom(d); }
  if ((m = /^These rows had (.+), and (.+) has nothing yet\.$/.exec(t))) { const z = thing(d, m[1]); return !d.who.has.length && A.every(i => d.arms[i].includes(z)) && m[2] === whom(d); }
  if ((m = /^(.+\.) These rows mix (\S+) and (\S+)\.$/.exec(t))) { const n = W.DIM[d.dims[0].id].n; return card(d, m[1]) && m[2] === n[0] && m[3] === n[1] && p.every(id => { const r = row(d, id); return !/k/.test(id) && r.k[0] + r.k[1] === r.n; }) && p.some(id => { const r = row(d, id); return r.k[0] && r.k[1]; }); }
  if ((m = /^(.+?\.) These rows (.+)\.$/.exec(t))) { const z = +/k(\d)/.exec(p[0])[1]; return card(d, m[1]) && W.DIM[d.dims[0].id].were[z] === m[2] && z !== d.who.k && p.every(id => id.includes('k' + z)); }
  if ((m = /^(.+) came after it\. It may be part of what it did\.$/.exec(t))) return d.dims[0].after && m[1].toLowerCase() === W.DIM[d.dims[0].id].it && p[0].includes('k');
  if (t === 'Other towns say something else. All of them together count.') return d.dims[0].id === 'town' && !d.who && new Set([0, 1, 2, 3, 4, 5].map(k => verdict(d, [`a0k${k}`, `a1k${k}`]))).size > 1;
  return false;
}
/** What is said when nothing can be known. */
function SAY(it, t) {
  const d = it.data, two = d.alt && new Set(d.alt.map(c => verdict(d, ['a0', 'a1'], c))).size > 1; let m;
  if (t === 'Nobody looked at any without it. It could be either.') return d.cells.every(c => withX(d, c[0])) && two; if (t === 'Nobody asked the others. It could be either.') return d.cells.every(c => c[3][1] === 0) && two;
  if (t === 'It could be either, and both look like this.') return two && d.alt.every(c => c.every(([a, k, z, n]) => d.cells.find(q => q[0] === a)[3][0] === n[0])); if (t === 'The ones that left could turn it either way.') return two && d.left;
  if ((m = /^It could just as well be (.+)\.$/.exec(t))) { if (d.arms.some(a => a.length > 1)) return d.arms.length === 2 && d.arms[0].length === 2 && d.arms[1].length === 0 && d.arms[0].includes(thing(d, m[1])) && thing(d, m[1]) !== d.x; const r = [row(d, 'a0'), row(d, 'a1')]; return m[1] === W.DIM[d.dims[0].id].it && [0, 1].every(z => r[0].k[z] === 0 || r[1].k[z] === 0); }
  if ((m = /^No row shows that kind (with|without) it\.$/.exec(t))) return !d.cells.some(c => c[1] === d.who.k && withX(d, c[0]) === (m[1] === 'with')) && d.cells.some(c => c[1] === d.who.k);
  if (t === 'No row had both. Nobody knows how they go together.') return d.who.has.length === 1 && !d.cells.some(c => d.arms[c[0]].length > 1); return false;
}
/** The sentence that explains it, piece by piece. */
function trueWhy(it) {
  const d = it.data, t = d.why, p = it.answer.p, q = p && p[0][0] === 'e' ? ['a0', 'a1'] : p, w = (e, x) => (d.up > 0) === (e === 0) ? W.STORY[d.s].yes : W.STORY[d.s].no, r0 = row(d, 'a0'), r1 = row(d, 'a1'), end_ = x => told(d, cap(x), q); let m;
  if ((m = /^Both rows are equally long, and (\d+) (.+) in both\.$/.exec(t))) return r0.n === r1.n && r0.on === +m[1] && r1.on === +m[1] && m[2] === w(0);
  if ((m = /^Both rows are equally long\. (\d+) (.+) with it and (\d+) without it\.$/.exec(t))) return r0.n === r1.n && r0.on === +m[1] && r1.on === +m[3] && m[2] === w(0);
  if ((m = /^The full ones are those that (.+): (\d+) with it, (\d+) without it\.$/.exec(t))) return d.up < 0 && m[1] === W.STORY[d.s].no && r0.on === +m[2] && r1.on === +m[3] && r0.n === r1.n;
  if ((m = /^Nobody looked at any without (.+)\. They could have done just as (well|badly)\.$/.exec(t))) return m[1] === W.THING[d.x] && d.cells.every(c => c[0] === 0) && (m[2] === 'well' ? r0.on === r0.n : r0.on === 0) && d.alt.some(c => verdict(d, ['a0', 'a1'], c) === 'same');
  if ((m = /^(All|None) (.+) with it\. But (all|none) (.+) without it, (too|either)\.$/.exec(t))) return m[1].toLowerCase() === m[3] && m[5] === (m[3] === 'all' ? 'too' : 'either') && m[2] === w(0) && [r0, r1].every(r => r.on === (m[1] === 'All' ? r.n : 0)); if ((m = /^With it (all|none) (.+), without it (.+)\.$/.exec(t))) return close(share(m[1])[0], r0.on / r0.n) && close(share(m[3])[0], r1.on / r1.n) && m[2] === w(0);
  if ((m = /^Only the ones that (.+) were asked\. Perhaps (nearly everybody|hardly anybody) had it, the others, too\.$/.exec(t))) return m[1] === w(0) && d.cells.every(c => c[3][1] === 0) && (m[2] === 'nearly everybody' ? r0.n > r1.n : r0.n < r1.n) && d.alt.some(c => verdict(d, ['a0', 'a1'], c) === 'same');
  if ((m = /^Of the ones that (.+), (\d+) of (\d+) had it(, too)?\. (.+)$/.exec(t))) return m[1] === w(1) && r0.e[1] === +m[2] && r0.e[1] + r1.e[1] === +m[3] && (!m[4] || m[2] / m[3] >= r0.e[0] / (r0.e[0] + r1.e[0]) - 1e-9 && m[2] / m[3] > 0.5) && end_(m[5]);
  if (it.idea === 'winners' && told(d, t, ['a0', 'a1'])) return true;
  if ((m = /^The longer row has the bigger share as well: (.+)$/.exec(t))) { const [a, b] = r0.n > r1.n ? [r0, r1] : [r1, r0]; return a.n > b.n && a.on / a.n > b.on / b.n && end_(m[1]); }
  if ((m = /^(\d+) in a row of (\d+) are (.+)\. (\d+) in a row of (\d+) are (.+)\.$/.exec(t))) return r0.on === +m[1] && r0.n === +m[2] && close(share(m[3])[0], m[1] / m[2]) && r1.on === +m[4] && r1.n === +m[5] && close(share(m[6])[0], m[4] / m[5]);
  if ((m = /^The numbers say how long the rows are\. (\d+) of (\d+) are (.+), (\d+) of (\d+) are (.+)\.$/.exec(t))) return d.told && r0.on === +m[1] && r0.n === +m[2] && close(share(m[3])[0], m[1] / m[2]) && r1.on === +m[4] && r1.n === +m[5] && close(share(m[6])[0], m[4] / m[5]);
  if ((m = /^Nobody can see how long the rows are\. (\d+) can be a lot of a short row or little of a long one\.$/.exec(t))) return d.veil === 'curtain' && !d.told && [r0.on, r1.on].includes(+m[1]);
  if ((m = /^Cut them by what they got, and look at each row: (.+)$/.exec(t))) return d.v0 === 'end' && end_(m[1]);
  if (/^The one row got two things, the other none\. Nobody got only one, so nobody knows which of the two did it\.$/.test(t)) return d.arms.length === 2 && d.arms[0].length === 2 && !d.arms[1].length;
  if ((m = /^Two rows had (.+), one of them (.+) as well\. (.+)$/.exec(t))) { const y = thing(d, m[1]), h = d.arms.filter(a => a.includes(y)); return y !== d.x && thing(d, m[2]) === d.x && h.length === 2 && h.filter(a => a.includes(d.x)).length === 1 && end_(m[3]); }
  if ((m = /^(?:The (sleep|mood) came first\. )?(.+\.) Like against like, (it .+)\.$/.exec(t))) return m.splice(1, 1)[0] === (/^(sleep|mood) before$/.exec(W.DIM[d.dims[0].id].by.slice(3)) || [])[1] && mixed(d, m[1], d.order.all) && m[2] === VERB[it.answer.say] && !!p && !p[0].startsWith('a0\0') && /[km]/.test(p[0]);
  if ((m = /^Both rows have the same mix of kinds\. (.+)$/.exec(t))) return close(r0.k[0] / r0.n, r1.k[0] / r1.n) && told(d, m[1], ['a0', 'a1']); if ((m = /^Same mix in both rows, only the lengths differ\. (.+)$/.exec(t))) return close(r0.k[0] / r0.n, r1.k[0] / r1.n) && r0.n !== r1.n && told(d, m[1], ['a0', 'a1']);
  if ((m = /^(.+\.) So (.+) alone could have done it\.$/.exec(t))) return mixed(d, m[1], ['a0', 'a1']) && /^All/.test(t) && m[2] === W.DIM[d.dims[0].id].it; if ((m = /^All with it (.+)\. Of that kind, (.+)$/.exec(t))) { const z = W.DIM[d.dims[0].id].were.indexOf(m[1]); return z >= 0 && withX(d, 0) && r0.k[z] === r0.n && r1.k[z] > 0 && r1.k[1 - z] > 0 && told(d, cap(m[2]), [`a0k${z}`, `a1k${z}`]); }
  if (d.who) {
    const c = [...t.matchAll(/\. /g)].map(x => t.slice(0, x.index + 1)).find(x => card(d, x)), r = c ? t.slice(c.length + 1) : '';
    if (c) { if ((m = /^For that kind: (.+)$/.exec(r))) return told(d, cap(m[1]), [`a0k${d.who.k}`, `a1k${d.who.k}`]); if ((m = /^There is no row of that kind (with|without) it, so nothing to compare\.$/.exec(r))) return !d.cells.some(x => x[1] === d.who.k && withX(d, x[0]) === (m[1] === 'with')); if (/^No row had both, and what each does alone doesn’t say what they do together\.$/.test(r)) return !d.cells.some(x => d.arms[x[0]].length > 1); if ((m = /^(?:Only r|R)ows (with|without) (.+) count: (.+)$/.exec(r))) return (m[1] === 'with') === d.who.has.length > 0 && (['it', 'that'].includes(m[2]) || m[2] === W.THING[[...new Set(d.arms.flat())].find(z => z !== d.x)]) && end_(m[3]); return false; }
    if ((m = /^Take the (\S+) ones out of all: (\d+) of (\d+) are left with it, (\d+) of (\d+) without it\.$/.exec(t))) { const a = row(d, 'a0k' + d.who.k), b = row(d, 'a1k' + d.who.k), z = 1 - d.who.k; return W.DIM[d.dims[0].id].n[z] === m[1] && a.on === +m[2] && a.n === +m[3] && b.on === +m[4] && b.n === +m[5] && r0.on - row(d, 'a0k' + z).on === a.on; }
  }
  if ((m = /^The question counts all that (.+): (.+)$/.exec(t))) return m[1] === W.THREE[d.s][d.cnt.length > 1 ? 3 : 0] && end_(m[2]); if ((m = /^The towns disagree, so all of them together count: (.+)$/.exec(t))) return new Set([0, 1, 2, 3, 4, 5].map(k => verdict(d, [`a0k${k}`, `a1k${k}`]))).size > 1 && told(d, cap(m[1]), ['a0', 'a1']);
  if ((m = /^A lot against nothing: (.+) What a little does is another question\.$/.exec(t))) return d.x === 'lots' && end_(m[1]); if ((m = /^(.+) came after, as a part of what it did\. (.+)$/.exec(t))) return d.dims[0].after && m[1].toLowerCase() === W.DIM[d.dims[0].id].it && told(d, m[2], ['a0', 'a1']);
  if ((m = /^Counted with the (\d+) that left, it is (\d+) to (\d+) of (\d+)\. (\d+) of (\d+) lies in between\.$/.exec(t))) return r0.e[3] === +m[1] && r0.on === +m[2] && r0.on + r0.e[3] === +m[3] && r0.n === +m[4] && r1.on === +m[5] && r1.n === +m[6] && m[5] / m[6] > m[2] / m[4] && m[5] / m[6] < m[3] / m[4];
  if ((m = /^Even with the (\d+) that left it is (\d+) to (\d+) of (\d+)\. Without it, (\d+) of (\d+)\.$/.exec(t))) return r0.e[3] === +m[1] && r0.on === +m[2] && r0.on + r0.e[3] === +m[3] && r0.n === +m[4] && r1.on === +m[5] && r1.n === +m[6];
  return false;
}
/** The line below the rows while the run plays. */
function trueCap(it, s) {
  const d = it.data, t = s.cap; let m; if (!t) return true; const all = (s.alt === undefined || s.alt === null ? d.cells : d.alt[s.alt]), n = sum(all.flatMap(c => c[3]));
  if (['Both rows, made equally long.', 'Who is in these two rows?', 'Perhaps like this …', 'Perhaps like this instead …', 'But it could be another way.', 'It could be like this.', 'And without it?', 'What is behind the curtain?', 'And all the others?', 'And the ones that left early?', 'The same crowd, by what they got.'].includes(t)) return true;
  if (t === 'Up goes the curtain.') return !!d.veil; if (t === 'The ones that left, counted both ways.') return !!d.left; if (t === 'Only one row is of that kind.') return it.answer.say === '?' && new Set(d.cells.filter(c => c[1] === d.who.k).map(c => c[0])).size === 1; if (t === 'Only one row has that already.') return d.cells.filter(c => d.arms[c[0]].filter(x => x !== d.x).join() === d.who.has.join()).length === 1;
  if (t === 'One row got two things, the other none.') return d.arms.length === 2 && d.arms[0].length === 2; if (t === 'The two borders meet.') { const [a, b] = s.bars.map(id => row(d, id, all)); return a.on * b.n === b.on * a.n; } if ((m = /^With it, the border lies further (right|left)\.$/.exec(t))) { const [w, o] = order(d, s.bars).map(id => row(d, id, all)); return (w.on / w.n > o.on / o.n) === (m[1] === 'right') && w.on * o.n !== o.on * w.n; }
  if ((m = /^Only (.+) (is|are) different here\.$/.exec(t))) return m[1] === W.THING[d.x]; if ((m = /^All (\d+), by what they got\.$/.exec(t)) || (m = /^The same (\d+), by .+\.$/.exec(t))) return +m[1] === n; return mixed(d, t, s.mark && s.mark.length ? s.mark : d.order.all);
}

/* ---------- careless players: each gives an answer ---------- */
const ALL = ['a0', 'a1'], first2 = (d, v) => W.rowsOf(d, v).slice(0, 2), withRow = (d, ids) => ids.find(id => withX(d, arm(id))), base = (d, x) => row(d, x);
const pairOfAll = d => { const l = W.rowsOf(d, 'all'), a = l.find(id => withX(d, arm(id))), b = l.find(id => !withX(d, arm(id))); return a && b ? [a, b] : null; }, shown = (d, id) => d.veil === 'curtain' && !d.told ? { on: row(d, id).on, n: null } : row(d, id);
const byShare = (d, p) => { if (!p) return null; const [w, o] = order(d, p).map(id => shown(d, id)); if (w.n === null) return byCount(d, p); const z = (w.on * o.n - o.on * w.n) * d.up; return z === 0 ? 'same' : z > 0 ? 'helps' : 'harms'; };
const byCount = (d, p) => { if (!p) return null; const [w, o] = order(d, p).map(id => shown(d, id)), z = (w.on - o.on) * d.up; return z === 0 ? 'same' : z > 0 ? 'helps' : 'harms'; };
const seenAll = d => d.v0 === 'end' && d.views.length < 2 ? null : pairOfAll(d), sayOr = (d, p, s, or) => ({ p, say: p ? s : or || 'helps' }), topRow = d => { const f = row(d, 'e0'), a = sum(f.a.filter((_, i) => d.arms[i] && withX(d, i))); return a * 2 > f.n ? d.up > 0 ? 'helps' : 'harms' : d.up > 0 ? 'harms' : 'helps'; };
const like = d => { for (const v of ['by', 'by2']) if (d.order[v] && d.views.includes(v)) { const l = d.order[v]; for (const a of l) for (const b of l) if (withX(d, arm(a)) && !withX(d, arm(b)) && a.slice(2) === b.slice(2)) return [a, b]; } return seenAll(d); };
const PLAYERS = {
  'always Helps, all together': d => sayOr(d, seenAll(d), 'helps'), 'always Harms, all together': d => sayOr(d, seenAll(d), 'harms', 'harms'), 'always No difference': d => sayOr(d, seenAll(d), 'same', 'same'), 'always Can’t be known': () => ({ p: null, say: '?' }),
  'more full ones win': d => sayOr(d, seenAll(d), byCount(d, seenAll(d)), 'helps'), 'fewer hollow ones win': d => { const p = seenAll(d); if (!p) return { p: null, say: 'helps' }; const [w, o] = order(d, p).map(id => row(d, id)), z = ((o.n - o.on) - (w.n - w.on)) * d.up; return { p, say: z === 0 ? 'same' : z > 0 ? 'helps' : 'harms' }; },
  'all together, by share, full ones only': d => { const e = Object.assign({}, d, { cnt: [0] }); return sayOr(d, seenAll(d), byShare(e, seenAll(d))); }, 'all together, by share, reads the question': d => sayOr(d, seenAll(d), byShare(d, seenAll(d))), 'top two rows, by share': d => { const p = first2(d, d.v0); if (p.length < 2) return { p: null, say: 'helps' }; if (p[0][0] === 'e') return { p, say: topRow(d) }; return { p, say: withX(d, arm(p[0])) === withX(d, arm(p[1])) ? 'same' : byShare(d, p) }; },
  'look only at the full row of the endings': d => d.views.includes('end') && !d.mid ? { p: ['e0', 'e1'], say: topRow(d) } : sayOr(d, seenAll(d), byCount(d, seenAll(d))), 'a curtain or a missing row: can’t be known, else by share': d => d.veil ? { p: null, say: '?' } : sayOr(d, seenAll(d), byShare(Object.assign({}, d, { cnt: [0] }), seenAll(d))),
  'longest row against shortest row': d => { const l = W.rowsOf(d, d.v0).filter(id => id[0] !== 'e').sort((a, b) => row(d, b).n - row(d, a).n); if (l.length < 2) return { p: null, say: 'helps' }; const p = [l[0], l[l.length - 1]]; return { p, say: withX(d, arm(p[0])) === withX(d, arm(p[1])) ? 'same' : byShare(d, p) }; },
  'the row that got most against the one that got nothing': d => { const l = W.rowsOf(d, 'all').slice().sort((a, b) => d.arms[arm(b)].length - d.arms[arm(a)].length), p = seenAll(d) && l.length > 1 ? [l[0], l[l.length - 1]] : null; return sayOr(d, p, byShare(Object.assign({}, d, { cnt: [0] }), p)); }, 'the first like pair, whoever is asked about': d => { const p = like(d); return sayOr(d, p, p && !W.hidden(d, p[0]) ? byShare(d, p) : 'helps'); }
};

/* ---------- go ---------- */
const stat = {}, pairOf = l => Math.ceil(l / 2), tally = {}, seen = {}, times = [], says = { n: 0, bad: 0 }, luck = {}, rows = []; let worst = 0;
const tell = (ok_, t) => { says.n++; if (!ok_) says.bad++; return ok(ok_, t); };
for (const i of P.ideas) {
  if (only.length && !only.includes(i.id)) continue; seen[i.id] = new Set();
  for (let l = i.lv[0]; l <= i.lv[1]; l++) {
    const v = { helps: 0, harms: 0, same: 0, '?': 0 }; let none = 0, traps = 0, elses = 0;
    for (let s = FROM; s <= N; s++) {
      const t = performance.now(), cpu = process.cpuUsage(), it = TR.make('works', i.id, l, s * 101 + l * 7), u = process.cpuUsage(cpu), ms = Math.min(performance.now() - t, (u.user + u.system) / 1000); times.push(ms); worst = Math.max(worst, ms); if (!it) { none++; continue; } const d = it.data, R = it.recipe; v[it.answer.say]++; seen[i.id].add(JSON.stringify([d.cells, d.s, d.x, d.order, d.who && d.who.k]));
      const bad = TR.lint(it); ok(!bad.length, `${R}: ${bad.slice(0, 3).join(' · ')}`); ok(same(TR.remake(R), it), R + ': made again it is another puzzle'); const c = check(TR, it); ok(!c.length, `${R}: ${c.slice(0, 2).join(' · ')}`);
      if (it.trap) { traps++; if (it.trap.move === 'else') elses++; ok(['fits', 'else'].includes(it.trap.move), R + ': move'); }
      /* sentences */
      tell(trueWhy(it), `${R}: not true: ${d.why}`); const cuts = d.views.flatMap(z => W.rowsOf(d, z)), tried = [it.answer, it.trap && it.trap.answer, it.law && it.law.without, { p: null, say: '?' }].filter(Boolean); for (const z of d.views) { const q = W.rowsOf(d, z); for (let a = 0; a < q.length; a++) for (let b = a + 1; b < q.length; b++) if (s <= 12 || (a + b + s) % 5 === 0) for (const say of ['helps', 'same']) tried.push({ p: [q[a], q[b]].sort(), say }); } void cuts;
      tried.forEach((a, k) => {
        const r = W.film(it, a); tell(trueSay(it, a, r.say), `${R} ${JSON.stringify(a)}: not true: ${r.say}`); ok(words(r.say) <= 14, `${R}: ${words(r.say)} words: ${r.say}`); ok(r.l[r.l.length - 1].ok === (r.end === 'right') && r.l.slice(0, -1).every(q => q.ok), R + ': the step that fails isn’t the last one'); for (const f of r.l) tell(trueCap(it, f) || trueSay(it, a, f.cap), `${R}: not true under the rows: ${f.cap}`); if (r.end !== 'right') { const f = P.refuted(it, a); ok(!!f && !!f.at, R + ': nothing says no to ' + JSON.stringify(a)); }
        if (k < 2 || k === s % 40) { const q = P.run(it, a, P.fill(it, a)); ok(q.say === r.say && q.steps.length === 2 * r.l.length && q.steps[q.steps.length - 1].ok === (q.end === 'right') && !/undefined|NaN/.test(JSON.stringify(q.steps)), R + ': the steps on the screen aren’t those of the film'); }
      });
      for (const w of [P.start(it), P.fill(it, it.answer)].concat(P.looks(it))) ok(!/undefined|NaN|null/.test(P.plate(it, w, { w: 336, h: 288 }) + P.tools(it, w) + P.words(it, w) + d.why + it.ask), R + ': undefined on the plate');
      /* helps */
      const H = TR.helps.works; for (const w0 of [P.start(it)].concat(P.looks(it))) { const h = H.where(it, w0), html = P.plate(it, w0, { w: 366, h: 480 }) + P.tools(it, w0); if (tell(!!h && words(h.say) <= 16 && (html.includes(`data-at="${h.at}"`) || html.includes(`data-do="${h.at}"`)) && trueHelp(it, h, w0), `${R}: help in ${w0.v}: ${h && h.at + ' ' + h.say}`)) luck.help = (luck.help || 0) + 1; }
      const y = H.decided(it, P.fill(it, it.answer)); if (y) tell(d.who && y.at === 'who' && card(d, y.say.replace(/ That says which rows count\.$/, '')), `${R}: decided: ${y.say}`);
      /* careless players */
      if (!i.held) { const S = stat[pairOf(l)] = stat[pairOf(l)] || {}; for (const [n, f] of Object.entries(PLAYERS)) { const a = f(d), q = S[n] = S[n] || [0, 0]; q[0]++; if (P.judge(it, { p: a.p && a.p.every(Boolean) ? a.p.slice().sort() : null, say: a.say }).right) q[1]++; } if (it.trap) { const q = S['the habit'] = S['the habit'] || [0, 0]; q[0]++; q[1] += P.judge(it, it.trap.answer).right ? 1 : 0; }
        const ids = d.views.flatMap(z => { const q = W.rowsOf(d, z); return q.flatMap((a, x) => q.slice(x + 1).map(b => [a, b])); }), n = Math.max(1, ids.length) * 3 + 1, right = (it.answer.say === '?' ? 1 : ids.length ? ids.filter(q => P.judge(it, { p: q.slice().sort(), say: it.answer.say }).right).length : 1); const q = luck[l] = luck[l] || []; q.push(right / n); const T = tally[l] = tally[l] || { helps: 0, harms: 0, same: 0, '?': 0, n: 0, else: 0 }; T.n++; T[it.answer.say]++; if (it.trap && it.trap.move === 'else') T.else++; }
    }
    ok(none === 0, `${i.id} height ${l}: ${none} of ${N} seeds make no puzzle`); rows.push(`${i.id.padEnd(9)} ${String(l).padStart(2)}  helps ${String(v.helps).padStart(3)}  harms ${String(v.harms).padStart(3)}  no difference ${String(v.same).padStart(3)}  can’t be known ${String(v['?']).padStart(3)}  habit ${String(Math.round(100 * traps / N)).padStart(3)} %  else ${String(Math.round(100 * elses / N)).padStart(3)} %${i.held ? '  held back' : ''}`);
  }
  ok(seen[i.id].size >= 0.9 * (N - FROM + 1) * (i.lv[1] - i.lv[0] + 1), `${i.id}: only ${seen[i.id].size} different puzzles`);
}
function trueHelp(it, h, w) {
  const d = it.data, t = h.say, r = /^a\d/.test(h.at) ? row(d, h.at) : null; let m;
  if ((m = /^(\d+) in this row, all with (.+)\. How did the others do\?$/.exec(t))) return r.n === +m[1] && m[2] === W.THING[d.x] && withX(d, arm(h.at)); if ((m = /^(\d+) of (\d+) here\. How much of the row is that\?$/.exec(t))) return r.on === +m[1] && r.n === +m[2]; if ((m = /^(\d+) full ones here\. How many could stand behind the curtain\?$/.exec(t))) return r.on === +m[1] && d.veil === 'curtain';
  if ((m = /^Everybody in this row (.+)\. Who is not in the picture\?$/.exec(t))) return h.at === 'e0' && m[1] === (d.up > 0 ? W.STORY[d.s].yes : W.STORY[d.s].no); if ((m = /^(\d+) left early here\. Where would they belong\?$/.exec(t))) return r.e[3] === +m[1];
  if ((m = /^(.+\.) (Which rows have that, too|Which rows are like that|Which rows are about that kind)\?$/.exec(t))) return h.at === 'who' && card(d, m[1]); if (t === 'Read this button to the end. Did that come before it, or after it?') return h.at === 'vby' && (d.dims[0].after ? / after$/ : / before$/).test(W.DIM[d.dims[0].id].by); if (t === 'This is one town of six. What do the others say?' || t === 'Six towns. Do they all say the same?') return d.dims[0].id === 'town' && new Set(d.cells.map(x => x[1])).size === 6; if (/^Three endings here\./.test(t)) return !!d.mid && h.at === 'key';
  if ((m = /^Here are the ones that (.+)\. How many of them had (.+)\?$/.exec(t))) return h.at === 'e1' && m[1] === (d.up > 0 ? W.STORY[d.s].no : W.STORY[d.s].yes) && m[2] === W.THING[d.x]; if (/^The question is about a lot\./.test(t)) return d.x === 'lots' && d.arms[arm(h.at)].includes('lots'); if ((m = /^Sort them by what they got\. (Which row had a lot|Did anybody get only one of the two)\?$/.exec(t))) return w.v !== 'all' && h.at === 'vall' && (/a lot/.test(m[1]) ? d.x === 'lots' : d.arms.some(x => x.length > 1));
  if ((m = /^This row got two things\. What if it was only (.+)\?$/.exec(t))) return d.arms[arm(h.at)].length === 2 && d.arms[arm(h.at)].includes(thing(d, m[1])) && thing(d, m[1]) !== d.x; if (/^Two ways to cut it\./.test(t)) return d.dims.length === 2; if ((m = /^Cut them (by .+)\. Is one kind mostly in one of the rows\?$/.exec(t))) return cap(m[1]) === W.DIM[d.dims[0].id].by && h.at === 'vby';
  if ((m = /^(\d+) full ones here, in a row of (\d+)\. How much of it is that\?$/.exec(t))) return r.on === +m[1] && r.n === +m[2] && W.rowsOf(d, w.v).every(id => row(d, id).n <= r.n); return false;
}
for (const s of ['controls', ...Object.keys(P.script)]) { const it = TR.scripted('works', s), b = TR.lint(it); ok(!b.length, `${s}: ${b.join(' · ')}`); ok(!check(TR, it).length, s + ': ' + check(TR, it)[0]); }

/* ---------- what it adds up to ---------- */
if (process.argv.includes('--table')) console.log(rows.join('\n'));
if (!only.length) {
  for (const [l, T] of Object.entries(tally)) { if (N >= 20) { for (const k of ['helps', 'harms', 'same']) ok(T[k] / T.n >= 0.14, `height ${l}: "${k}" is right in only ${Math.round(100 * T[k] / T.n)} %`); ok(T['?'] / T.n <= 0.4, `height ${l}: can’t be known in ${Math.round(100 * T['?'] / T.n)} %`); } const L = luck[l]; ok(sum(L) / L.length <= 0.26, `height ${l}: by luck ${(100 * sum(L) / L.length).toFixed(0)} %`); }
  console.log('height          ' + Object.keys(tally).map(l => l.padStart(4)).join('')); for (const k of ['helps', 'harms', 'same', '?', 'else']) console.log(k.padEnd(16) + Object.values(tally).map(T => String(Math.round(100 * T[k] / T.n)).padStart(4)).join('')); console.log('by luck         ' + Object.keys(tally).map(l => String(Math.round(100 * sum(luck[l]) / luck[l].length)).padStart(4)).join(''));
  console.log('\nright the first time, %, by pair of heights'.padEnd(68) + ['1-2', '3-4', '5-6', '7-8', '9-10', '11-12'].map(x => x.padStart(6)).join('')); for (const n of [...Object.keys(PLAYERS), 'the habit']) console.log(n.padEnd(67) + [1, 2, 3, 4, 5, 6].map(q => stat[q] && stat[q][n] ? String(Math.round(100 * stat[q][n][1] / stat[q][n][0])).padStart(6) : '     -').join(''));
  /* to compare all with all by share is what heights 2 to 5 teach: it may carry somebody as far as height 6. Nobody who reads the question and compares like with like is careless */
  for (const n of Object.keys(PLAYERS)) if (!/like pair|reads the question/.test(n)) for (const q of [3, 4, 5, 6]) { const x = stat[q][n], beginner = /share|shortest|nothing/.test(n); if (q > 3 || !beginner) ok(N < 20 || x[1] / x[0] < 0.42, `heights ${2 * q - 1}-${2 * q}: "${n}" is right in ${Math.round(100 * x[1] / x[0])} %`); }
}
times.sort((a, b) => a - b); console.log(`\npuzzles ${times.length} · sentences ${says.n}, ${says.bad} false · ms in the middle ${times[times.length >> 1].toFixed(1)}, at worst ${worst.toFixed(0)} · fewest different puzzles of an idea ${Math.min(...Object.values(seen).map(s => s.size))} · ${((Date.now() - t0) / 1000).toFixed(0)} s`);
if (!only.length) ok(times[times.length >> 1] <= 3, 'slow in the middle'); ok(worst <= 200, 'slow at worst'); end('works');
