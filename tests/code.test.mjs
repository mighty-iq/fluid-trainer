/* Crack the lock. node tests/code.test.mjs [seeds]   prints one row per idea and level, then how often careless players open it within their keys.
   The locks are solved a second time by code of this file (all keys, one after the other), and every sentence is read back and held against the lock. */
import { load, ok, end } from './load.mjs';
const TR = load(['code']), P = TR.places.code, C = P.C, same = TR.same, N = +(process.argv[2] || 150), only = (process.argv[3] || '').replace(/^--.*/, ''), t0 = performance.now();
const rows = (t, n) => { let l = 1, x = 0; for (const w of t.split(' ')) { if (x && x + 1 + w.length > n) { l++; x = 0; } x += (x ? 1 : 0) + w.length; } return l; }, seq = n => Array.from({ length: n }, (_, i) => i);

/* ---------- a second solver ---------- */
const tell = (lock, k, c) => k.map((v, i) => lock === 'fit' ? (v === c[i] ? 1 : 0) : lock === 'high' ? (v > c[i] ? 1 : 0) : Math.abs(v - c[i])).reduce((a, b) => a + b, 0);
const listed = new Map(), all = (n, h) => { const id = n + '/' + h; if (!listed.has(id)) { const l = []; for (let x = 0; x < h ** n; x++) { const k = []; let y = x; for (let i = 0; i < n; i++) { k.unshift(y % h + 1); y = Math.floor(y / h); } l.push(k); } listed.set(id, l); } return listed.get(id); };
const printed = (d, c) => d.fact === 'once' ? c.every((v, i) => c.indexOf(v) === i) : d.fact === 'all' ? seq(d.h).every(v => c.includes(v + 1)) : d.fact === 'mirror' ? c.join() === c.slice().reverse().join() : true;
/** Can c be the key, going by the rack? */
function stands(d, c, own = []) {
  if (!printed(d, c) || d.rows.some(r => same(r.k, c)) || own.some(k => same(k, c) || tell(d.lock, k, c) !== tell(d.lock, k, d.code))) return false;
  if (d.note) return !d.rows.some(r => same(r.k, c)) && d.rows.every((r, j) => d.rows.slice(0, j).every(q => tell(d.lock, q.k, r.k) === tell(d.lock, q.k, c)));      // every key fitted what the ones before had been told
  if (d.heap) return !d.rows.some(r => same(r.k, c)) && d.rows.map(r => tell(d.lock, r.k, c)).sort().join() === d.heap.join();
  const wrong = d.rows.filter(r => tell(d.lock, r.k, c) !== r.a).length; return wrong === (d.liar === null ? 0 : 1);
}
const open = (d, own) => all(d.n, d.h).filter(c => stands(d, c, own));
/** Can L surely be opened with m keys? By brute force, for small L. */
function certain(d, L, m) {
  if (L.length <= 1) return true; if (m < 2 || L.length > (m === 2 ? 40 : 60)) return false;
  for (const k of all(d.n, d.h)) { const by = {}; for (const c of L) if (!same(c, k)) (by[tell(d.lock, k, c)] = by[tell(d.lock, k, c)] || []).push(c); const p = Object.values(by); if (p.some(l => l.length === L.length)) continue; if (m === 2 ? p.every(l => l.length === 1) : p.every(l => l.length < L.length && certain(d, l, m - 1))) return true; } return false;
}

/* ---------- other ways to read the rule: does one of them fit everything on the rack and say something else? ---------- */
const READ = {
  'the height is in it, wherever': (d, k, c) => { const l = c.slice(); let n = 0; for (const v of k) { const i = l.indexOf(v); if (i >= 0) { l.splice(i, 1); n++; } } return n; },
  'too low, not too high': (d, k, c) => k.filter((v, i) => v < c[i]).length, 'too high or right': (d, k, c) => k.filter((v, i) => v >= c[i]).length,
  'the biggest step': (d, k, c) => Math.max(...k.map((v, i) => Math.abs(v - c[i]))), 'steps up only': (d, k, c) => k.reduce((s, v, i) => s + Math.max(0, c[i] - v), 0), 'so many teeth are off': (d, k, c) => k.filter((v, i) => v !== c[i]).length
};
const FOR = { fit: ['the height is in it, wherever'], high: ['too low, not too high', 'too high or right'], steps: ['the biggest step', 'steps up only', 'so many teeth are off'] };
function second(d) {
  const out = [], test = (name, f) => { const l = all(d.n, d.h).filter(c => printed(d, c) && !d.rows.some(r => same(r.k, c)) && f(c)); if (l.length === 1 && !same(l[0], d.code)) out.push(name); };
  if (d.heap) test('the tags hang in the order they lie there', c => d.rows.every((r, i) => tell('fit', r.k, c) === d.heap[i]));
  else if (d.note) test('fitted only the answer just before', c => d.rows.every((r, j) => !j || tell('fit', d.rows[j - 1].k, r.k) === tell('fit', d.rows[j - 1].k, c)));
  else { for (const name of FOR[d.lock]) test(name, c => d.rows.filter(r => READ[name](d, r.k, c) !== r.a).length === (d.liar === null ? 0 : 1)); if (d.liar !== null) test('no answer is a lie', c => d.rows.every(r => tell(d.lock, r.k, c) === r.a)); }
  return out;
}

/* ---------- sentences, read back ---------- */
const NUM = Object.fromEntries(['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen'].map((w, i) => [w, i])), num = w => NUM[w.toLowerCase()], NTH = ['first', 'second', 'third', 'fourth', 'fifth'];
const row = (d, own, i) => i < d.rows.length ? d.rows[i] : { k: own[i - d.rows.length], a: tell(d.lock, own[i - d.rows.length], d.code) };
function trueSay(d, a, own, x) {
  let q; const s = x.say;
  if ((q = /^If this were it, key (\d+) would get (\d+), not (\d+)\.$/.exec(s))) { const i = q[1] - 1, r = row(d, own, i); return tell(d.lock, r.k, a) === +q[2] && r.a === +q[3] && q[2] !== q[3] && seq(i).every(j => tell(d.lock, row(d, own, j).k, a) === row(d, own, j).a || d.liar !== null); }
  if ((q = /^Then keys (\d+) and (\d+) would both be lies\. Only one is\.$/.exec(s))) return [q[1] - 1, q[2] - 1].every(i => tell(d.lock, d.rows[i].k, a) !== d.rows[i].a) && d.liar !== null;
  if (/^Then no answer would be a lie\. But one is\.$/.test(s)) return d.liar !== null && d.rows.every(r => tell(d.lock, r.k, a) === r.a);
  if ((q = /^Key (\d+) would get (\d+)\. But key (\d+) shows that it got (\d+)\.$/.exec(s))) return d.note && tell('fit', d.rows[q[1] - 1].k, a) === +q[2] && tell('fit', d.rows[q[1] - 1].k, d.rows[q[3] - 1].k) === +q[4] && +q[3] > +q[1] && q[2] !== q[4];
  if ((q = /^Key (\d+) has been tried\. It didn’t open\.$/.exec(s))) return same(d.rows[q[1] - 1].k, a);
  if ((q = /^Then (?:no tag|only (\w+) of the tags) would say (\d+)(?:\. But (\w+) do(?:es)?|, not (\w+))\.$/.exec(s))) { const v = +q[2], m = d.rows.filter(r => tell(d.lock, r.k, a) === v).length, h = d.heap.filter(x => x === v).length; return !!d.heap && m === (q[1] ? num(q[1]) : 0) && h === num(q[3] || q[4]) && m < h; }
  if (/^It fits the answers\. But /.test(s)) return !printed(d, a) && stands(Object.assign({}, d, { fact: null }), a, own) && ({ once: /a height comes twice/, all: /a height is missing/, mirror: /isn’t the same from both ends/ })[d.fact].test(s);
  if ((q = /^It fits everything, but so did (?:another key|(\w+) other keys)\.$/.exec(s))) return stands(d, a, own) && open(d, own).length - 1 === (q[1] ? num(q[1]) || +q[1] : 1) && x.end === 'breaks';
  return false;
}
/** The best key made of the lowest and the highest teeth leaves fewer keys possible than the best one from the middle. */
const edges = d => { const L = open(d, []), rate = k => { const by = {}; for (const c of L) { const v = tell(d.lock, k, c); by[v] = (by[v] || 0) + 1; } return Object.values(by).reduce((a, b) => a + b * b, 0); }, best = f => Math.min(...all(d.n, d.h).filter(f).map(rate)); return best(k => k.every(v => v === 1 || v === d.h)) < best(k => k.every(v => v > 1 && v < d.h)); };
const times = (c, v) => c.filter(x => x === v).length;
const CLAIM = {
  flip: d => { let q; if (/^Not one tooth of key (\d+)/.test(d.why)) return d.rows[/key (\d+)/.exec(d.why)[1] - 1].a === 0 && d.h === 2; q = /^Key (\d+) has (only )?(\w+) right, so (?:only )?(\w+) (?:tooth has|teeth have)/.exec(d.why); return !!q && d.rows[q[1] - 1].a === num(q[3]) && num(q[4]) === d.n - num(q[3]) && d.h === 2; },
  zeros: d => { const z = d.rows.filter(r => !r.a); return /^Two keys/.test(d.why) ? z.length === 2 && d.h === 3 && z[0].k.every((v, i) => v !== z[1].k[i]) : z.length === 1 && d.rows.indexOf(z[0]) === /^Key (\d+)/.exec(d.why)[1] - 1; },
  change: d => { const q = /^From key (\d+) to key (\d+) only the (\w+) tooth changed, and the lock said one (more|less)\. So (\d) is right there\.$/.exec(d.why); if (!q) return false; const x = d.rows[q[1] - 1], y = d.rows[q[2] - 1], j = NTH.indexOf(q[3]); return +q[2] === +q[1] + 1 && x.k.every((v, i) => (v === y.k[i]) === (i !== j)) && y.a - x.a === (q[4] === 'more' ? 1 : -1) && d.code[j] === +q[5]; },
  rest: d => { const q = /^(\w+) (\d)s?, (\w+) (\d)s?: (\d) of 4\. So (\w+) (?:tooth has|teeth have) to be (\d): that is what (\d) and (\d) leave open\.$/.exec(d.why), e = /^What the (\d)s and (\d)s leave open has to be (\d)\.$/.exec(d.win); return !!q && !!e && q[8] === q[2] && q[9] === q[4] && e[1] === q[2] && e[2] === q[4] && e[3] === q[7] && times(d.code, +q[2]) === num(q[1]) && times(d.code, +q[4]) === num(q[3]) && +q[5] === num(q[1]) + num(q[3]) && times(d.code, +q[7]) === num(q[6]) && num(q[6]) + +q[5] === 4 && [q[2], q[4]].every(v => d.rows.some(r => r.k.every(x => x === +v))); },
  full: d => { const q = /^Keys (\d) and (\d) share no tooth, and (\d) and (\d) right make all 4\./.exec(d.why); if (!q) return false; const x = d.rows[q[1] - 1], y = d.rows[q[2] - 1]; return x.a === +q[3] && y.a === +q[4] && x.a + y.a === d.n && x.k.every((v, i) => v !== y.k[i]) && d.code.every((v, i) => v === x.k[i] || v === y.k[i]) && d.win === `Every tooth came from key ${q[1]} or key ${q[2]}.`; },
  swap: d => { const x = d.rows[/^Key (\d)/.exec(d.why)[1] - 1], o = seq(4).filter(i => x.k[i] !== d.code[i]); return x.a === 2 && o.length === 2 && x.k[o[0]] === d.code[o[1]] && x.k[o[1]] === d.code[o[0]] && d.fact === 'once'; },
  high: d => { const q = /^Key (\d) is (\d) all along and (?:(\w+) of its teeth (?:are|is) too high: so (\w+) (?:are|is) lower than (\d)|nothing is too high: so no tooth is lower than (\d))/.exec(d.why); if (!q) return false; const x = d.rows[q[1] - 1], low = d.code.filter(v => v < +q[2]).length; return x.k.every(v => v === +q[2]) && x.a === low && (q[3] ? num(q[3]) === low && num(q[4]) === low && +q[5] === +q[2] : low === 0 && +q[6] === +q[2]); },
  steps: d => { const q = /^All (low|high) and (\d+) off: so the heights make (\d+) together/.exec(d.why); return q ? d.rows.some(x => x.a === +q[2] && x.k.every(v => v === (q[1] === 'low' ? 1 : d.h))) && d.code.reduce((a, b) => a + b, 0) === +q[3] && edges(d) : new RegExp(`^Keys made of 1s and ${d.h}s tell more`).test(d.why) && edges(d); },
  mirror: d => d.fact === 'mirror' && d.code[0] === d.code[d.n - 1], uses: d => { const v = +/Here it is the (\d)\.$/.exec(d.why)[1]; return times(d.code, v) === 2 && d.n === 4 && d.h === 3 && d.fact === 'all' && +/the (\d)\.$/.exec(d.win)[1] === v; },
  nowin: d => { const q = /^(\w+) keys were still possible, and none of them was a safe question\. (\d+) can’t be it, but (it tells them all apart|after it two are enough)\.$/.exec(d.why); if (!q) return false; const L = open(d, []), k = [...q[2]].map(Number), by = {}; for (const c of L) (by[tell(d.lock, k, c)] = by[tell(d.lock, k, c)] || []).push(c); return L.length === num(q[1]) && !L.some(c => same(c, k)) && Object.values(by).every(l => certain(d, l, d.keys - 1)) && (q[3][0] === 'i') === (d.keys === 2) && !L.some(g => { const p = {}; for (const c of L) if (!same(c, g)) (p[tell(d.lock, g, c)] = p[tell(d.lock, g, c)] || []).push(c); return Object.values(p).every(l => certain(d, l, d.keys - 1)); }); },
  note: d => { const v = +/the answer to key 1 was (\d)/.exec(d.why)[1]; return tell('fit', d.rows[0].k, d.rows[1].k) === v && tell('fit', d.rows[0].k, d.code) === v; },
  lie: d => { const q = /^Key (\d) said (\d); with the right key it is (\d)\./.exec(d.why), i = q[1] - 1; return i === d.liar && d.rows[i].a === +q[2] && tell('fit', d.rows[i].k, d.code) === +q[3] && q[2] !== q[3] && seq(d.rows.length).filter(j => j !== i).every(j => !all(d.n, d.h).some(c => !d.rows.some(r => same(r.k, c)) && d.rows.every((r, x) => (tell('fit', r.k, c) === r.a) === (x !== j)))) && +/^Key (\d) was the lie/.exec(d.win)[1] === i + 1; },
  heap: d => { const q = /^The (\d) belongs to key (\d) and the (\d) to key (\d)\./.exec(d.why); return !!q && [[1, 2], [3, 4]].every(([v, k]) => tell('fit', d.rows[q[k] - 1].k, d.code) === +q[v]) && all(d.n, d.h).filter(c => printed(d, c) && d.rows.map(r => tell('fit', r.k, c)).sort().join() === d.heap.join() && !d.rows.some(r => same(r.k, c))).length === 1; },
  nothing: (d, it) => { const i = +/key (\d)/i.exec(d.why)[1] - 1; if (d.rows[i].a !== 0) return false; if (!it.law.turned) return d.why.includes(d.code.join('')); const v = /places\. ([\d, and]+) (?:is|are) there/.exec(d.why)[1].match(/\d/g).map(Number); return v.every(x => d.code.includes(x) && d.rows[i].k.includes(x)) && d.rows[i].k.filter(x => d.code.includes(x)).every(x => v.includes(x)); }
};

/* ---------- careless players: how often is it open within the keys? ---------- */
let last = 0;      // how often it was open at all, luck included
/** Plays: next(own, rows) → a key or null. Averages a few rounds where luck is in it. */
function plays(it, r, next, rounds = 6) { const d = it.data; let s = 0, got = 0; for (let g = 0; g < rounds; g++) { const own = []; for (let q = 0; q < d.keys; q++) { const k = next(own, d.rows.concat(own.map(k => ({ k, a: tell(d.lock, k, d.code) }))), r); if (!k) break; if (same(k, d.code)) { got++; if (open(d, own).length === 1) s++; break; } own.push(k); } } last = got / rounds; return s / rounds; }
const fresh = (own, d, l) => l.filter(c => !own.some(k => same(k, c)) && !d.rows.some(r => same(r.k, c)));
const better = (d, x, y) => d.lock === 'fit' ? y.a - x.a : x.a - y.a, known = R => R.filter(r => r.a !== null);
const PLAYERS = {
  'any key': (it, r) => plays(it, r, () => r.pick(all(it.data.n, it.data.h)), 20),
  'the best key, one tooth changed': (it, r) => { const d = it.data; return plays(it, r, (own, R) => { const b = known(R).sort((x, y) => better(d, x, y))[0]; if (!b) return r.pick(all(d.n, d.h)); const k = b.k.slice(), i = r.int(d.n); k[i] = r.pick(seq(d.h).map(v => v + 1).filter(v => v !== k[i])); return k; }, 20); },
  'fits the last answer': (it, r) => { const d = it.data; return plays(it, r, (own, R) => { const l = known(R).slice(-1)[0]; return r.pick(fresh(own, d, all(d.n, d.h).filter(c => !l || tell(d.lock, l.k, c) === l.a))); }, 12); },
  'fits the best answer': (it, r) => { const d = it.data; return plays(it, r, (own, R) => { const l = known(R).sort((x, y) => better(d, x, y))[0]; return r.pick(fresh(own, d, all(d.n, d.h).filter(c => !l || tell(d.lock, l.k, c) === l.a))); }, 12); },
  'skips keys with nothing right': (it, r) => { const d = it.data; if (d.lock !== 'fit' || !d.rows.some(x => x.a === 0)) return null; return plays(it, r, (own, R) => { const l = known(R).filter(x => x.a > 0), f = fresh(own, d, all(d.n, d.h).filter(c => l.every(x => tell(d.lock, x.k, c) === x.a))); return f.length ? r.pick(f) : null; }); },
  'overlooks one answer': (it, r) => { const d = it.data; return plays(it, r, (own, R) => { const x = known(R), i = r.int(x.length || 1), l = x.filter((_, j) => j !== i), f = fresh(own, d, all(d.n, d.h).filter(c => l.every(x => tell(d.lock, x.k, c) === x.a))); return f.length ? r.pick(f) : null; }); },
  'does not read what is printed': (it, r) => { const d = it.data; if (!d.fact && !d.note && !d.heap && d.liar === null) return null; return plays(it, r, (own, R) => { const l = known(R), f = fresh(own, d, all(d.n, d.h).filter(c => l.every(x => tell(d.lock, x.k, c) === x.a))); return f.length ? r.pick(f) : null; }); },
  'heights anywhere': (it, r) => { const d = it.data; return plays(it, r, (own, R) => { const l = known(R), f = fresh(own, d, all(d.n, d.h).filter(c => l.every(x => READ['the height is in it, wherever'](d, x.k, c) === x.a))); return f.length ? r.pick(f) : null; }); },
  'one height all along': (it, r) => { const d = it.data; let v = 0; return plays(it, r, () => { v = v % d.h + 1; return seq(d.n).map(() => v); }, 1); },
  'the height that did best in each place': it => { const d = it.data; return plays(it, null, (own, R) => seq(d.n).map(i => { const s = seq(d.h).map(v => known(R).filter(x => x.k[i] === v + 1).reduce((a, x) => a + (d.lock === 'fit' ? x.a - d.n / 2 : 1 - x.a), 0)); return s.indexOf(Math.max(...s)) + 1; }), 1); },
  'the worst key turned round': it => { const d = it.data; return plays(it, null, (own, R) => { const w = known(R).sort((x, y) => better(d, y, x))[0]; return w && !own.length ? w.k.map(v => d.h + 1 - v) : null; }, 1); },
  'keeps a change if it got better': (it, r) => { const d = it.data; return plays(it, r, (own, R) => { const l = known(R); if (!l.length) return seq(d.n).map(() => 1); const b = l.sort((x, y) => better(d, x, y))[0], i = own.length % d.n, k = b.k.slice(); k[i] = k[i] % d.h + 1; return k; }, 1); }
};
const THINK = { 'any key that may be it': (it, r) => { const d = it.data; return plays(it, r, own => r.pick(open(d, own)), 12); }, 'the first key that may be it': (it, r) => { const d = it.data; return plays(it, r, own => open(d, own)[0], 1); } };
/** Somebody who asks as well as can be. */
const clever = it => { const d = it.data; if (d.keys === 1) return 1; const b = P.book(d); let L = open(d, []).map(k => P.at(d, k)); const c = P.at(d, d.code); for (let m = d.keys; m > 0; m--) { const k = P.sure(b, L, m); if (k < 0) return 0; if (k === c) return 1; const v = b.m[k * b.N + c]; L = L.filter(x => x !== k && b.m[k * b.N + x] === v); } return 0; };

/* ---------- every idea on every level ---------- */
/* Time is only reported: other programs run on the same machine. A fixed piece of work, measured at once, says how slow the machine is just now (1 = as when it was free). */
const slow = [], work = () => { const a = process.cpuUsage(); let x = 1; for (let i = 0; i < 2e6; i++) x = x * 48271 % 2147483647; const b = process.cpuUsage(a); return x ? (b.user + b.system) / 1000 : 0; }; work(); work(); const CAL = () => Math.min(1, 20 / Math.max(1, work()));
const table = {}, byIdea = {}, readings = {}, memory = []; let sentences = 0, untrue = 0, readN = 0, readAll = 0, traps = 0, trapAll = 0;
console.log('idea     level  rack  keys                 possible  turned  asks well  tries what may be it  other reading   ms (middle, worst)');
for (const idea of P.ideas) { if (only && idea.id !== only) continue; for (let lv = idea.lv[0]; lv <= idea.lv[1]; lv++) {
  const bad = new Map(), note = b => bad.set(b, (bad.get(b) || 0) + 1), ms = [], pics = new Set(), codes = {}, keys = {}; let made = 0, rack = 0, left = 0, cl = 0, may = 0, sim = 0, sec = 0, turned = 0;
  for (let s = 1; s <= N; s++) {
    const a = process.cpuUsage(), it = TR.make('code', idea.id, lv, s * 7919), b = process.cpuUsage(a); ms.push((b.user + b.system) / 1000); if (!it) continue; made++; const d = it.data;
    if (s <= 60) for (const b of TR.lint(it)) note(b); if (s <= 40 && !same(TR.remake(it.recipe), it)) note('remake gives something else');
    pics.add(JSON.stringify([d.rows, d.look, d.code])); rack += d.rows.length; keys[d.keys] = (keys[d.keys] || 0) + 1; codes[d.code.join('')] = (codes[d.code.join('')] || 0) + 1; if (it.law && it.law.turned) turned++;
    const L = open(d, []); left += L.length; if (!L.some(c => same(c, d.code))) note('the key does not fit its own rack'); if (d.keys === 1 && L.length !== 1) note('not one key only: ' + L.length); if (d.keys > 1 && s <= 25 && !certain(d, L, d.keys)) note('a good player needs more keys'); if (d.keys > 1 && L.length < 3) note('nothing left to ask');
    if (lv < 5 && d.keys !== 1) note('own keys below level 5'); if (d.rows.some((r, i) => i !== d.liar && !d.note && !d.heap && r.a !== tell(d.lock, r.k, d.code))) note('an answer on the rack is wrong'); if (d.liar !== null && d.rows[d.liar].a === tell(d.lock, d.rows[d.liar].k, d.code)) note('the lie is true');
    if (!same(L.map(c => c.join('')).sort(), C.left(d, []).map(c => c.join('')).sort())) note('the two solvers disagree'); if (d.good.length !== d.keys - 1) note('the good keys are ' + d.good.length); if (d.keys > 1 && open(d, d.good).length !== 1) note('the good keys do not settle it');
    if (s <= 20) for (const w of [256, 336, 366, 560]) if (Math.max(...[...P.plate(it, P.start(it), { w, h: 284 }).matchAll(/class="code-key[^>]* width="([\d.]+)"/g)].map(m => +m[1])) + 58 > w) note('the rack is wider than ' + w);
    if (d.rows.length + d.keys > 8) note('the rack is too long'); if (rows(d.win, 27) > 2) note('win too long at 130 %: ' + d.win); sentences++; if (!CLAIM[idea.id](d, it)) { untrue++; note('not true: ' + d.why); }
    readAll++; const x = second(d); if (x.length) { sec++; readN++; for (const q of x) readings[q] = (readings[q] || 0) + 1; } if (lv > 4) { trapAll++; if (it.trap) traps++; }
    if (it.law && stands(d, it.law.without)) note('the answer without the law stands');
    if (s <= 25) { sim++; const r = TR.rng(s * 31 + lv), q = table[Math.ceil(lv / 2)] = table[Math.ceil(lv / 2)] || { n: {}, r: {} }, k = idea.id + lv, B = byIdea[idea.id] = byIdea[idea.id] || { n: 0 }; B.n++; q.n[k] = sim; for (const [name, f] of Object.entries(Object.assign({}, PLAYERS, THINK))) { const v = f(it, r); if (v === null) continue; const z = (q.r[name] = q.r[name] || {})[k] = q.r[name][k] || [0, 0]; z[0] += v; z[1]++; const y = B[name] = B[name] || [0, 0]; y[0] += v; y[1]++; const o = B['open: ' + name] = B['open: ' + name] || [0, 0]; o[0] += last; o[1]++; if (name === 'any key that may be it') may += v; } cl += clever(it); }
  }
  ok(made === N, `${idea.id} level ${lv}: ${made} of ${N} made`); let k = 0; for (const [b, n] of bad) if (k++ < 5) ok(false, `${idea.id} level ${lv}: ${n}× ${b}`); if (!bad.size) ok(true);
  ms.sort((a, b) => a - b); const mid = ms[ms.length >> 1], worst = ms[Math.min(ms.length - 1, Math.floor(ms.length * 0.995))]; if (mid * CAL() > 4 || worst * CAL() > 200) slow.push(`${idea.id} ${lv}: ${mid.toFixed(1)} / ${worst.toFixed(0)} ms`);
  ok(pics.size >= Math.min(N, 200) * 0.95, `${idea.id} level ${lv}: only ${pics.size} different pictures of ${N}`); ok(cl / sim > 0.999, `${idea.id} level ${lv}: somebody who asks well opens it in ${Math.round(100 * cl / sim)} %`); memory.push([idea.id, lv, Math.max(...Object.values(codes)) / made]);
  console.log(idea.id.padEnd(8), String(lv).padStart(3), (rack / made).toFixed(1).padStart(6), ' ', JSON.stringify(keys).padEnd(20), (left / made).toFixed(1).padStart(5), String(turned).padStart(8), (Math.round(100 * cl / sim) + ' %').padStart(9), (Math.round(100 * may / sim) + ' %').padStart(14), String(sec).padStart(16), `          ${mid.toFixed(1)}  ${worst.toFixed(0)}`);
} }
console.log('\ncareless players, right the first time in per cent (open within the keys, and only one key was still possible), by levels\n' + ' '.repeat(42) + '  1-2  3-4  5-6  7-8 9-10 11-12');
for (const name of [...Object.keys(PLAYERS), ...Object.keys(THINK)]) { if (name === Object.keys(THINK)[0]) console.log('those who think every answer through and only ask badly:'); const v = [1, 2, 3, 4, 5, 6].map(b => { const q = table[b]; if (!q) return null; const l = Object.values(q.r[name] || {}).map(x => x[0] / x[1]); return l.length ? 100 * TR.sum(l) / l.length : null; }); console.log(name.padEnd(42) + v.map(x => x === null ? '    -' : String(Math.round(x)).padStart(5)).join('')); if (!only && PLAYERS[name]) v.forEach((x, i) => { if (i > 1) ok(x === null || x < (N < 40 ? 50 : 40), `${name}: ${Math.round(x)} % at levels ${2 * i + 1}-${2 * i + 2}`); }); }
if (process.argv.includes('--ideas')) { const n = Object.keys(PLAYERS).concat(Object.keys(THINK)); console.log('\nper idea: ' + n.join(' · ') + ' · open at all, luck included: ' + Object.keys(THINK).join(' · ')); n.push(...Object.keys(THINK).map(x => 'open: ' + x)); for (const [id, q] of Object.entries(byIdea)) console.log(id.padEnd(9) + n.map(x => (q[x] ? String(Math.round(100 * q[x][0] / q[x][1])) : '-').padStart(5)).join('')); }
console.log(`other readings of the rule that fit the rack and give one other key: ${readN} of ${readAll} ${JSON.stringify(readings)}`);
memory.sort((a, b) => b[2] - a[2]); console.log('answer from memory: ' + memory.slice(0, 3).map(m => `${m[0]} ${m[1]}: one key in ${Math.round(100 * m[2])} %`).join(', '));
if (!only) { ok(traps / trapAll >= 0.5, 'half of the puzzles from level 5 on have a wrong door'); for (let lv = 1; lv <= 12; lv++) ok(P.ideas.filter(i => !i.law && lv >= i.lv[0] && lv <= i.lv[1]).length >= 2, `level ${lv} has fewer than two ideas without a law`); }

/* ---------- played through as the screen does it, with every kind of wrong key ---------- */
/** An opening while several keys were possible: said, counted right, and sure only if the keys that were left would have done in any case. */
let lucks = 0; function lucky(it, w, x) {
  const d = it.data, L = open(d, w.own), left = C.keysLeft(it, w); if (L.length < 2) return ok(!x.luck && x.say === d.win, it.recipe + ': luck although it was known'); lucks++;
  const by = {}; for (const c of L) if (!same(c, d.code)) (by[tell(d.lock, d.code, c)] = by[tell(d.lock, d.code, c)] || []).push(c); const sure = left > 1 && Object.values(by).every(l => certain(d, l, left - 1)), q = /^Open! (\w+) keys could still have been it\.$/.exec(x.say); sentences++;
  ok(x.luck && x.luck.left === L.length && x.luck.sure === sure && q && (num(q[1]) || +q[1]) === L.length, `${it.recipe}: luck ${JSON.stringify(x.luck)} ${x.say}, ${L.length} were left`);
}
/** What the lock says about a key that has just been spent: only if it could never have opened it, and then with a true reason. */
let spent = 0; function vain(it, w) {
  const d = it.data, own = w.own.slice(0, -1), k = w.own[own.length], html = P.plate(it, w, { w: 336, h: 288 }), q = /Key (\d+) could ask, not open: ([^<]+)\.<\/p>/.exec(html), see = [...html.matchAll(/class="code-row[^"]*code-see"[^>]*data-at="r(\d+)"/g)].map(m => +m[1]); if (stands(d, k, own) || d.keys < 2 || d.note || d.heap || d.liar !== null) return !q && !see.length && (d.lock !== 'fit' || /I count the right teeth/.test(html)); if (!q || +q[1] !== d.rows.length + w.own.length) return false; sentences++; spent++;
  const m = /^see key\u00a0(\d+)$/.exec(q[2]); if (!m) return !see.length && ({ 'a height comes twice': () => d.fact === 'once' && !printed(d, k), 'a height is missing': () => d.fact === 'all' && !printed(d, k), 'its halves don’t match': () => d.fact === 'mirror' && !printed(d, k) })[q[2]]();
  const i = m[1] - 1; if (see.join() !== String(i)) return false; return tell(d.lock, row(d, own, i).k, k) !== row(d, own, i).a;
}
const ends = {}; { const r = TR.rng(5); let n = 0;
  for (const idea of P.ideas) { if (only && idea.id !== only) continue; for (let s = 1; s <= 12; s++) {
    const lv = r.range(idea.lv[0], idea.lv[1]), it = TR.make('code', idea.id, lv, s * 31); if (!it) continue; const d = it.data; let w = P.start(it), tries = 0;
    const cut = (w, k) => k.reduce((q, v, i) => P.tap(it, P.tap(it, q, 't' + i), 'h' + v), w), pick = own => { const x = r(), L = open(d, own).filter(c => !same(c, d.code)), l = fresh(own, d, all(d.n, d.h)).filter(c => !same(c, d.code)); return x < 0.5 && L.length ? r.pick(L) : x < 0.8 && d.fact && l.some(c => !printed(d, c) && stands(Object.assign({}, d, { fact: null }), c, own)) ? r.pick(l.filter(c => !printed(d, c) && stands(Object.assign({}, d, { fact: null }), c, own))) : r.pick(l); };
    for (let g = 0; g < 14 && tries < 2; g++) {
      const k = pick(w.own); ok(!P.main(it, w).ready || g === 0 || !same(w.k, k), it.recipe); const q = cut(w, k), m = P.main(it, q); ok(m.ready && same(P.value(it, q), k), `${it.recipe}: ${k} can't be tried`); n++;
      ok(m.final === (C.keysLeft(it, w) <= 1), it.recipe + ': final at the wrong moment');
      if (!m.final) { const u = P.tap(it, q, 'main'); ok(u.fixed === true && u.own.length === w.own.length + 1 && C.keysLeft(it, u) === C.keysLeft(it, w) - 1 && !P.main(it, u).ready && P.main(it, u).why, it.recipe + ': a key is not kept'); ok(vain(it, u), `${it.recipe}: what the lock says about ${k.join('')}`); w = Object.assign({}, u); delete w.fixed; continue; }
      const keep = JSON.stringify(q), x = P.run(it, k, q), what = `${it.recipe} key ${k.join('')}: `; ends[x.end] = (ends[x.end] || 0) + 1; ok(JSON.stringify(q) === keep, what + 'run changed the work'); sentences++; if (!trueSay(d, k, q.own, x)) { untrue++; ok(false, what + 'not true: ' + x.say); } ok(rows(x.say, 30) <= 2 && x.say.split(/\s+/).length <= 14, what + 'say: ' + x.say);
      ok(x.end === 'breaks' && !x.luck, what + x.end); ok(x.steps[x.steps.length - 1].ok === false && x.steps.filter(z => z.t !== 'x').every(z => z.ok), what + 'only the last step may be wrong'); if (/tags? would say/.test(x.say)) ok(!x.steps.some(z => /code-tick/.test(z.show)), what + 'a tick although the tags are wrong'); tries++;
      const ats = new Set([...P.plate(it, q, { w: 336, h: 288 }).matchAll(/data-at="([^"]+)"/g)].map(m => m[1])); for (const z of x.steps) ok(ats.has(z.at), what + 'no place ' + z.at);
      ok(C.keysLeft(it, x.work) === 1 && same(x.work.own[x.work.own.length - 1], k) && same(x.work.k, k) && !P.main(it, x.work).ready, what + 'not one key more, or the old key is gone'); ok(vain(it, x.work), what + 'what the lock says about it afterwards'); w = x.work;
    }
    const good = cut(w, d.code), x = P.run(it, d.code, good); ok(P.main(it, good).final && x.end === 'right' && x.steps.every(z => z.ok), it.recipe + ': the right key'); lucky(it, w, x); const t = P.tests(it, w); ok(t.length === w.own.length && t.every(v => v >= 0 && v <= 1.001), it.recipe + ': tests ' + JSON.stringify(t));
  } }
  console.log(`\n${n} keys tried in play: ${JSON.stringify(ends)}, ${spent} of them could never have opened it, and the lock says so; ${lucks} times it opened by luck`); }
if (slow.length) console.log('slow (middle, worst), only reported: ' + slow.join(' · '));
console.log(`${sentences} sentences read back, ${untrue} not true`);

/* ---------- script, controls, taps ---------- */
if (!only) for (const name of [...Object.keys(P.script), 'controls']) {
  const it = TR.scripted('code', name), d = it.data; for (const b of TR.lint(it)) ok(false, name + ': ' + b); ok(same(TR.remake(it.recipe), it), name + ' remake'); if (it.sister) ok(P.ideas.some(i => i.id === it.sister), name + ' sister'); ok(certain(d, open(d, []), d.keys) && open(d, d.good).length === 1 && d.rows.every(r => r.a === tell(d.lock, r.k, d.code)), name + ': the rack');
  let w = P.start(it); for (const g of it.guide) { ok(rows(g.say, 40) <= 2, name + ' guide too long: ' + g.say); if (g.at !== 'main') ok(P.tools(it, w, { w: 336 }).includes(`data-do="${g.at}"`), name + ': guide points at ' + g.at); if (g.at === 'main' && P.main(it, w).final) break; w = P.tap(it, w, g.at); } ok(P.judge(it, P.value(it, w)).right, name + ': the guide leads to the answer');
}
{ const it = TR.make('code', 'rest', 4, 1), T = (w, ...ids) => ids.reduce((q, id) => P.tap(it, q, id), w); let w = P.start(it); ok(!P.main(it, w).ready && P.main(it, w).why, 'an empty key can not be tried'); w = T(w, 'h1', 'h2', 'h3'); ok(same(w.k, [1, 2, 3, null]) && w.i === 3, 'it goes on to the next tooth'); w = T(w, 't1', 'h1'); ok(w.i === 3 && same(w.k, [1, 1, 3, null]), 'and then to the empty one'); w = T(w, 'h2'); ok(!w.k.includes(null) && w.i === 0, 'and round to the first'); w = T(w, 'left'); ok(w.i === 3, 'arrows'); ok(T(w, 'h9') === w && T(w, 't3') === w, 'nothing happens where nothing is'); const t = T(P.start(it), ...it.data.rows[0].k.map(v => 'h' + v)); ok(!P.main(it, t).ready && /tried/.test(P.main(it, t).why), 'a key of the rack is not tried again'); }
for (const i of P.ideas.filter(i => i.law)) ok(TR.laws[i.law.id] || ['silence'].includes(i.law.id), i.id + ': no such law');
console.log(`${((performance.now() - t0) / 1000).toFixed(0)} s`);
end('code');
