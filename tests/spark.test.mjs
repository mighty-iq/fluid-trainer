/* What lights it?. node tests/spark.test.mjs [seeds]   prints one row per idea and level, then how often careless players get it right the first time.
   The machine is played a second time by code of this file, rival readings are a list of this file, and every sentence is read back and held against the machine. */
import { load, ok, end } from './load.mjs';
const TR = load(['spark']), P = TR.places.spark, S = P.S, same = TR.same, N = +(process.argv[2] || 150), only = (process.argv[3] || '').replace(/^--.*/, ''), { bits, count, set } = S, t0 = performance.now();
const rows = (t, n) => { let l = 1, x = 0; for (const w of t.split(' ')) { if (x && x + 1 + w.length > n) { l++; x = 0; } x += (x ? 1 : 0) + w.length; } return l; };

/* ---------- the machine once more, from the words of the header ---------- */
function plays(r, things, on) {
  const has = i => on.includes(i), every = l => l.every(has), any = l => l.some(has), kg = on.reduce((s, i) => s + (things[i].w || 0), 0), calm = q => (!q.not || !any(q.not) || (q.but && any(q.but)) || (q.duo && every(q.duo))) && !(q.both && every(q.both));
  if (r.or) return r.or.some(q => plays(q, things, on)); if (r.all) return every(r.all) && !!calm(r); if (r.any) return any(r.any) && !!calm(r);
  if (r.odd) return on.filter(i => r.odd.includes(i)).length % 2 === 1; if (r.sum) return kg >= r.sum; if (r.just) return kg === r.just;
  if (r.like) return on.some((i, a) => on.some((j, b) => b > a && things[i][r.like] === things[j][r.like]));
  throw new Error('unknown rule');
}
const lit = (d, T) => plays(d.rule, d.things, bits(T));
const sets = d => { const l = []; for (let m = 0; m < 1 << d.things.length; m++) if (!(m & (d.stuck | d.gone))) l.push(m); return l; };
/** All smallest sets, by trying every one. */
const smallest = d => { const l = sets(d).filter(m => lit(d, m | d.stuck)), k = Math.min(...l.map(count)); return l.filter(m => count(m) === k); };

/* ---------- rival readings, written down without looking at the library of the place: [weight, what it says about a set] ---------- */
const MEANS = { animal: ['duck', 'fish'], clothes: ['sock', 'boot', 'hat'], food: ['egg', 'fish', 'banana', 'apple'], plant: ['cactus', 'leaf', 'apple', 'banana'], round: ['egg', 'ball', 'apple'], 'grows': ['cactus', 'leaf', 'apple', 'banana', 'egg'] };
function rivals(d) {
  const t = d.things, n = t.length, I = t.map((_, i) => i), o = [], add = (w, f) => o.push([w, f]), kg = T => bits(T).reduce((s, i) => s + (t[i].w || 0), 0);
  for (const a of I) { add(1, T => T >> a & 1); add(2.4, T => T === 1 << a); add(2.6, T => T >> a & 1 && count(T) === 2); for (const b of I) { if (b > a) { add(2, T => T >> a & 1 && T >> b & 1); add(2.2, T => T >> a & 1 || T >> b & 1); add(2.6, T => (T >> a & 1) !== (T >> b & 1)); } if (b !== a) add(2.2, T => T >> a & 1 && !(T >> b & 1)); for (const c of I) { if (b > a && c > b) { add(3, T => T >> a & 1 && T >> b & 1 && T >> c & 1); add(2.8, T => T >> a & 1 || T >> b & 1 || T >> c & 1); } if (b > a && c !== a && c !== b) { add(3.2, T => T >> c & 1 || (T >> a & 1 && T >> b & 1)); add(3.2, T => T >> a & 1 && T >> b & 1 && !(T >> c & 1)); } } } add(2, T => !(T >> a & 1)); }
  for (const a of I) { add(2.2, T => T && !(T >> a & 1)); for (const b of I) for (const c of I) if (b < c && a !== b && a !== c) { add(3.2, T => T >> a & 1 && !(T >> b & 1) && !(T >> c & 1)); add(3.2, T => T >> a & 1 && !(T >> b & 1 && T >> c & 1)); add(3.2, T => (T >> b & 1 || T >> c & 1) && !(T >> a & 1)); add(3.4, T => T >> b & 1 || (T >> c & 1 && !(T >> a & 1))); } }
  for (const a of I) for (const b of I) if (a !== b) { add(3.1, T => !(T >> a & 1) || T >> b & 1); for (const c of I) if (c !== a && c !== b) add(3.4, T => T >> a & 1 && (!(T >> b & 1) || T >> c & 1)); }
  add(2.3, T => count(T) === n); add(1.2, () => 1);
  for (let k = 2; k <= n; k++) { add(1.8, T => count(T) >= k); add(2.4, T => count(T) === k - 1); add(2.4, T => count(T) < k); }
  add(2.6, T => count(T) % 2 === 1); add(2.6, T => count(T) % 2 === 0);
  for (const c of [1, 2, 3, 4]) { const h = set(I.filter(i => t[i].c === c)); if (h) { add(1.5, T => T & h); add(2.2, T => count(T & h) > 1); add(2.3, T => !(T & h)); } }
  for (const k of new Set(t.map(x => x.k))) { const h = set(I.filter(i => t[i].k === k)); if (count(h) > 1) add(1.5, T => T & h); }
  for (const l of Object.values(MEANS)) { const h = set(I.filter(i => l.includes(t[i].k))); if (h) { add(1.8, T => T & h); add(2.4, T => count(T & h) > 1); add(2.4, T => !(T & h)); } }
  add(2.2, T => bits(T).some(i => bits(T).some(j => j > i && t[i].c === t[j].c))); add(2.6, T => count(T) > 1 && !bits(T).some(i => bits(T).some(j => j > i && t[i].c === t[j].c)));
  if (t[0].w) for (let k = 2; k < 30; k++) { add(1.6, T => kg(T) >= k); add(2.2, T => kg(T) === k); add(2.2, T => kg(T) <= k && T); add(1.7, T => bits(T).some(i => t[i].w >= k)); add(2.2, T => T && bits(T).every(i => t[i].w <= k)); }
  if (d.hue) add(2, T => new Set(bits(T).map(i => t[i].c)).size < count(T)), add(2, T => new Set(bits(T).map(i => t[i].k)).size < count(T));
  return o;
}
const weightOf = d => { const h = S.lib(d).filter(h => h.o.every((v, T) => v === (lit(d, T) ? 1 : 0))).map(h => h.w); return h.length ? Math.min(...h) : null; };
/** Does a reading as light as the right one survive all this and say something else? */
function second(d, tape) {
  const w = weightOf(d), right = smallest(d), left = sets(d); if (w === null) return 'the machine is not in the library';
  for (const [x, f] of rivals(d)) { if (x > w + 1e-9 || tape.some(T => !!f(T) !== lit(d, T))) continue; const l = left.filter(m => f(m | d.stuck)); if (!l.length) continue; const k = Math.min(...l.map(count)), its = l.filter(m => count(m) === k); if (d.fact && (its.length > 1 || k !== (d.fact === 'one' ? 1 : 2))) continue;      // the question says how many it takes
     if (!its.some(m => right.includes(m))) return `weight ${x} says ${its.map(m => S.say(d, m)).slice(0, 2).join(' / ')}`; }
  return null;
}

/* ---------- sentences, read back ---------- */
const WORD = new Map(Object.keys(S.THING).map(k => [k, k])), HUE = ['', 'blue', 'orange', 'green', 'purple'];
/** The things named in a piece of text, as a set. */
function named(d, text, all) { const q = /^these (three|four|five|six|seven|eight)$/i.exec(text.trim()); if (q) return all !== undefined && count(all) === ['three', 'four', 'five', 'six', 'seven', 'eight'].indexOf(q[1].toLowerCase()) + 3 ? all : 0; let m = 0; const t = text.toLowerCase(); d.things.forEach((x, i) => { const n = (d.hue ? HUE[x.c] + ' ' : '') + x.k; if (new RegExp(`\\b${n}\\b`).test(t)) m |= 1 << i; }); return m; }
/** Checks what the run says about a wrong answer. */
function trueSay(d, a, say) {
  let q; const S0 = a.on | d.stuck;
  if (/^As it is, it stays dark\.$/.test(say)) return a.on === 0 && d.stuck && !lit(d, d.stuck);
  if (/^Nothing on it: it stays dark\.$/.test(say)) return a.on === 0 && !d.stuck && !lit(d, 0);
  if ((q = /^(.+): it stays dark\.$/.exec(say))) return named(d, q[1], a.on) === a.on && !lit(d, S0);
  if (/^It lights\. But fewer things do it, too\.$/.test(say)) return lit(d, S0) && count(smallest(d)[0]) < count(a.on);
  if (/^It lights\. But something else puts it out, too\.$/.test(say)) return d.stop && lit(d, S0) && !!(d.away & ~a.off) && !(a.off & ~d.away);
  if ((q = /^It lights\. Add the (.+), and it (still lights|goes dark)\.$/.exec(say))) { const m = named(d, q[1]); return count(m) === 1 && lit(d, S0) && lit(d, S0 | m) === (q[2] === 'still lights') && q[2] === 'still lights' && !!(a.off & m); }
  return false;
}
/** What the last words claim, idea by idea. */
const seen = d => d.shown.map(T => [T, lit(d, T)]), always = (d, m) => d.shown.every(T => (T & m) === m), W0 = d => d.wins[0];
const CLAIM = {
  cross: d => seen(d).every(([T, l]) => !!(T & W0(d)) === l) && d.things.every((_, i) => 1 << i === W0(d) || seen(d).some(([T, l]) => !!(T >> i & 1) !== l)),
  half: d => count(W0(d)) === 1, twins: (d, it) => { const G = named(d, it.data.why); return (G & W0(d)) === W0(d) && count(G) > 1 && d.shown.every(T => !(T & G) || (T & G) === G); },
  leave: d => count(W0(d)) === 2 && bits(W0(d)).every(i => !lit(d, 1 << i)),
  always: (d, it) => { const m = named(d, /^(.+?) (?:was|were) (?:always )?on it/.exec(d.why)[1]); return always(d, m) && (it.answer.on & m ? !lit(d, W0(d) & ~m) : lit(d, W0(d) & ~m)); },
  stop: d => !lit(d, S.all(d)) && d.shown.includes(S.all(d)) && lit(d, W0(d)) && !lit(d, W0(d) | d.away) && count(d.away) === 1,
  self: d => W0(d) === 0 ? lit(d, 0) : !lit(d, 0) && d.wins.every(m => lit(d, m)),
  amount: d => { const m = /(\d+) or more light it, (\d+) or less don’t/.exec(d.why), kg = T => bits(T).reduce((s, i) => s + d.things[i].w, 0); if (!m) return count(W0(d)) === 1 && seen(d).every(([T, l]) => !l || T & W0(d)); return +m[1] === +m[2] + 1 && sets(d).every(T => lit(d, T) === kg(T) >= +m[1]) && /: ([\d+ ]+)\.$/.exec(d.why)[1].split(' + ').reduce((a, b) => a + +b, 0) === kg(W0(d)); },
  exact: d => { const k = +/^Only exactly (\d+)/.exec(d.why)[1], kg = T => bits(T).reduce((s, i) => s + d.things[i].w, 0); return sets(d).every(T => lit(d, T) === (kg(T) === k)) && new RegExp(`makes ${k}\\.$`).test(d.why) && /\. ([\d+ ]+) makes/.exec(d.why)[1].split(' + ').reduce((a, b) => a + +b, 0) === k; },
  match: d => { const [i, j] = bits(W0(d)), a = d.things[i], b = d.things[j]; return /colour are/.test(d.why) ? a.c === b.c && a.k !== b.k && d.why.includes(HUE[a.c]) && d.why.includes(a.k) && d.why.includes(b.k) : a.k === b.k && a.c !== b.c && named(d, d.why) === W0(d); },
  cover: d => { const q = /^(.+) puts out each of them alone\. But (.+) together/.exec(d.why), W = W0(d), L = d.rule.or[0].any; if (q) return named(d, q[1]) === d.stuck && named(d, q[2]) === W && count(W) === 2 && L.every(i => lit(d, 1 << i) && !lit(d, 1 << i | d.stuck)); const [x, y] = d.why.split(', but not '), off = named(d, x) & ~d.stuck; return bits(off).every(i => lit(d, 1 << i) && !lit(d, 1 << i | d.stuck)) && lit(d, W | d.stuck) && named(d, y.split('.')[0]) === W; },
  duo: d => { const W = W0(d), a = bits(W).find(i => lit(d, 1 << i)), two = W & ~(1 << a); return count(W) === 3 && named(d, d.why.split('both')[1].split('to stop')[0]) === two && !lit(d, 1 << a | d.stuck) && bits(two).every(i => !lit(d, 1 << a | d.stuck | 1 << i)); },
  late: d => lit(d, d.gone) && d.shown.every(T => !!(T & d.gone) === lit(d, T)) && count(W0(d)) === 2 && bits(W0(d)).every(i => !lit(d, 1 << i)) && count(d.away) === 1 && named(d, d.why.split('other way: ')[1].split(', as long')[0]) === W0(d) && named(d, d.why.split('as long as')[1]) === d.away,
  second: d => lit(d, d.gone) && d.shown.filter(T => T & d.gone).every(T => lit(d, T)) && d.shown.every(T => !!(T & d.gone) === lit(d, T)) && count(W0(d)) === 2 && bits(W0(d)).every(i => !lit(d, 1 << i)),
  rescue: d => { const [a, b] = bits(W0(d)), one = lit(d, 1 << a) ? a : b, two = one === a ? b : a; return lit(d, 1 << one) && !lit(d, 1 << one | d.stuck) && !lit(d, 1 << two | d.stuck) && lit(d, W0(d) | d.stuck); },
  gang: d => { const m = named(d, d.why.split(' are harmless')[0]), a = W0(d); return count(m) === 2 && (m & d.stuck) === d.stuck && (m & ~d.stuck) === d.away && bits(m).every(i => lit(d, a | 1 << i)) && !lit(d, a | m) && bits(m).every(i => d.shown.some(T => T >> i & 1 && lit(d, T))); },
  odd: d => { const live = set(d.rule.odd), n = count(d.stuck & live), q = /([^.]+) does nothing\./.exec(d.why), idle = d.stuck & ~live; return d.rule.odd.length >= 3 && (q ? named(d, q[1]) : 0) === idle && count(idle) < 2 && (W0(d) ? n % 2 === 0 && named(d, /So add (.+)\.$/.exec(d.why)[1]) === W0(d) && !!(W0(d) & live) : n % 2 === 1 && /lit now\.$/.test(d.why)); },
  suspect: (d, it) => { const a = it.law.without.on; return d.shown.filter(T => lit(d, T)).every(T => T & a) && d.shown.some(T => T & a && !lit(d, T)) && (it.law.turned ? count(W0(d)) === 2 && !!(W0(d) & a) : lit(d, W0(d)) && !(W0(d) & a)); },
  quiet: d => { const k = count(W0(d)), dark = d.shown.filter(T => !lit(d, T)); return sets(d).filter(m => count(m) === k && !dark.some(T => (T & m) === m)).length === 1 && !dark.some(T => (T & W0(d)) === W0(d)) && (k === 1 || new RegExp(['', '', 'both', 'all three', 'all four', 'all five'][dark.length]).test(d.why)); }
};

/* ---------- careless players: each gives a share of right first tries, 0 to 1 ---------- */
const right = (it, on) => on === null || on === undefined ? 0 : it.data.wins.includes(on) ? 1 : 0;
const possible = (d, tape) => S.track(d, tape).filter(h => S.least(d, T => h.o[T]).length);
/** The simplest story that fits this tape: its answer; where several are as simple, the share of them that is right. */
function story(it, tape) {
  const d = it.data, l = possible(d, tape); if (!l.length) return 0; const lo = Math.min(...l.map(h => h.w)), light = l.filter(h => h.w <= lo + 0.01); let s = 0;
  for (const h of light) { const a = S.least(d, T => h.o[T]); s += a.reduce((q, m) => q + (P.judge(it, { on: m, off: d.stop ? S.spoil(d, m, T => h.o[T]) : 0 }).right ? 1 : 0), 0) / a.length; } return s / light.length;
}
const testing = (it, pick) => { const d = it.data, tape = d.shown.slice(); for (let i = 0; i < d.tests; i++) { const T = pick(tape, i, S.pool(d, tape)); if (T === undefined || T === null) break; tape.push(T | d.stuck); } return tape; };
const litOn = (d, tape) => tape.filter(T => lit(d, T) && (T & d.stuck) === d.stuck && !(T & d.gone)).map(T => T & ~d.stuck);
const free = d => bits(S.free(d)), stopOf = (it, on) => it.data.stop ? S.count(it.data.away) / free(it.data).length : 1;      // the second row by luck
const PLAYERS = {
  'no test, first ideas': it => simple(it, it.data.shown),
  'one by one, first ideas': it => simple(it, testing(it, (_, i) => 1 << free(it.data)[i])),
  'any tests, first ideas': (it, r) => { let s = 0; for (let k = 0; k < 4; k++) s += simple(it, testing(it, (_, i, pool) => r.pick(pool))); return s / 4; },
  'all on, then one less each time': it => { const f = free(it.data); return simple(it, testing(it, (_, i) => i ? S.free(it.data) & ~(1 << f[i - 1]) : S.free(it.data))); },
  'first lit test': it => right(it, litOn(it.data, it.data.shown)[0]) * stopOf(it),
  'smallest lit test': it => right(it, litOn(it.data, it.data.shown).sort((a, b) => count(a) - count(b))[0]) * stopOf(it),
  'most often on when lit': it => { const d = it.data, l = d.shown.filter(T => lit(d, T)), f = free(d).map(i => [l.filter(T => T >> i & 1).length, i]), m = Math.max(...f.map(x => x[0])), top = f.filter(x => x[0] === m); return top.reduce((s, x) => s + right(it, 1 << x[1]), 0) / top.length * stopOf(it); },
  'the first thing': it => right(it, 1 << free(it.data)[0]) * stopOf(it), 'nothing': it => right(it, 0) * stopOf(it),
  'one by one, take what lights': it => { const d = it.data, tape = testing(it, (_, i) => 1 << free(d)[i]), hit = litOn(d, tape.slice(d.shown.length))[0]; return right(it, hit === undefined ? litOn(d, d.shown)[0] : hit) * stopOf(it); },
  'one by one': it => { const d = it.data, tape = testing(it, (_, i) => 1 << free(d)[i]), hit = litOn(d, tape.slice(d.shown.length))[0]; return hit !== undefined && d.tests ? right(it, hit) * (d.stop ? story(it, tape) ? 1 : 0 : 1) : story(it, tape); },
  'all on, then what lit': it => { const d = it.data, tape = testing(it, (_, i) => i ? null : S.free(d)); return right(it, litOn(d, tape).sort((a, b) => count(b) - count(a))[0]) * stopOf(it); },
  'no test, simplest story': it => story(it, it.data.shown),
  'any tests, simplest story': (it, r) => { let s = 0; for (let k = 0; k < 6; k++) s += story(it, testing(it, (_, i, pool) => r.pick(pool))); return s / 6; },
  'try your story, stop when it lights': it => { const d = it.data, tape = d.shown.slice(); for (let i = 0; i < d.tests; i++) { const l = possible(d, tape).sort((a, b) => a.w - b.w)[0]; if (!l) break; const m = S.least(d, T => l.o[T])[0]; if (tape.includes(m | d.stuck)) break; tape.push(m | d.stuck); if (lit(d, m | d.stuck)) return right(it, m) * (d.stop ? story(it, tape) : 1); } return story(it, tape); },
  'any set of one or two': (it, r) => { const f = free(it.data); let s = 0; for (let k = 0; k < 20; k++) s += right(it, set(r.sample(f, r.range(1, 2)))); return s / 20 * stopOf(it); },
  'the biggest dark test turned round': it => { const d = it.data, dark = d.shown.filter(T => !lit(d, T)).sort((a, b) => count(b) - count(a))[0]; return dark === undefined ? 0 : right(it, S.free(d) & ~dark) * stopOf(it); }
};
/** What somebody says who knows all these machines: what most of the simplest ones left would need. How often it is right. */
function verdict(it, tape) {
  const d = it.data;
  const l = possible(d, tape), lo = Math.min(...l.map(h => h.w)), votes = new Map(); for (const h of l) if (h.w <= lo + 0.25) for (const m of S.least(d, T => h.o[T])) { const k = m + '/' + (d.stop ? S.spoil(d, m, T => h.o[T]) : 0); votes.set(k, (votes.get(k) || 0) + h.m); }
  const top = Math.max(...votes.values()), best = [...votes].filter(([, v]) => v > top - 1e-9).map(([k]) => k.split('/').map(Number)); return best.filter(([on, off]) => P.judge(it, { on, off }).right).length / best.length;
}
/** Somebody who always makes one of the best tests, and then says what the simplest stories left have in common. */
function clever(it, r) {
  const d = it.data, tape = testing(it, (tape, _, pool) => { const w = S.rate(d, possible(d, tape), tape), b = Math.max(...w.map(x => x[0])); return b < 1e-9 ? null : r.pick(w.filter(x => x[0] >= b * 0.95))[1]; });
  return verdict(it, tape);
}
/* Somebody who has not met a single idea of this place: one thing, two, three, one of several, so many of them. */
const PLAIN = ['one', 'two', 'three', 'either', 'many'];
function simple(it, tape) {
  const d = Object.assign({}, it.data, { lib: PLAIN }), v = tape.map(T => lit(it.data, T) ? 1 : 0); let best = [], top = -1;
  for (const h of S.lib(d)) { const n = tape.filter((T, i) => h.o[T] === v[i]).length - h.w * 0.3; if (n > top + 1e-9) { top = n; best = [h]; } else if (n > top - 1e-9) best.push(h); }
  let s = 0; for (const h of best) { const a = S.least(d, T => h.o[T]); if (a.length) s += a.reduce((q, m) => q + right(it, m), 0) / a.length; } return s / best.length * stopOf(it);
}

/** Somebody whose tests are all useful, but not the best ones: any test worth at least two fifths of the best. Says what the simplest stories left have in common. */
function careful(it, r) {
  const d = it.data, tape = testing(it, (tape, _, pool) => { const w = S.rate(d, possible(d, tape), tape), b = Math.max(...w.map(x => x[0])); return b < 1e-9 ? null : r.pick(w.filter(x => x[0] >= b * 0.4))[1]; }); return verdict(it, tape);
}
/* Ideas with two sides: both have to turn up, or the answer can be learnt. */
const MIX = { cover: ['1', '2'], always: ['1', '2'], self: ['1', 'nothing'], odd: ['1', 'nothing'], suspect: ['1', '2'], amount: ['1', '2'] };

/* ---------- every idea on every level ---------- */
/* Time is only reported: other programs run on the same machine. A fixed piece of work, measured at once, says how slow the machine is just now (1 = as when it was free). */
const slow = [], work = () => { const a = process.cpuUsage(); let x = 1; for (let i = 0; i < 2e6; i++) x = x * 48271 % 2147483647; const b = process.cpuUsage(a); return x ? (b.user + b.system) / 1000 : 0; }; work(); work(); const CAL = () => Math.min(1, 20 / Math.max(1, work()));
const weak = [], table = {}, memory = [], byIdea = {}; let sentences = 0, untrue = 0, secondN = 0, secondAll = 0, traps = 0, trapAll = 0; const readings = {};
console.log('idea      level tests  answers of one, two, three things  turned  clever careful  no test  second reading   ms (middle, worst)');
for (const idea of P.ideas) { if (only && idea.id !== only) continue; for (let lv = idea.lv[0]; lv <= idea.lv[1]; lv++) {
  const bad = new Map(), note = b => bad.set(b, (bad.get(b) || 0) + 1), ms = [], pics = new Set(), pos = {}, size = {}; let made = 0, tests = 0, cl = 0, no = 0, ca = 0, sec = 0, sim = 0, turned = 0;
  for (let s = 1; s <= N; s++) {
    const a = process.cpuUsage(), it = TR.make('spark', idea.id, lv, s * 7919), b = process.cpuUsage(a); ms.push((b.user + b.system) / 1000); if (!it) continue; made++; const d = it.data;
    if (s <= 60) for (const b of TR.lint(it)) note(b);
    if (s <= 40 && !same(TR.remake(it.recipe), it)) note('remake gives something else');
    pics.add(JSON.stringify([d.things, d.shown, d.look, it.answer])); tests += d.tests; if (it.law && it.law.turned) turned++;
    const wins = smallest(d); if (!same(wins.slice().sort(), d.wins.slice().sort())) note('trying every set gives other smallest sets'); if (d.shown.concat(d.good).some(T => !!S.lights(d, T) !== lit(d, T))) note('the second machine lights elsewhere');
    if (d.stop) { const off = set(bits(S.free(d) & ~wins[0]).filter(i => !lit(d, wins[0] | d.stuck | 1 << i))); if (off !== d.away || !off) note('something else must stay away'); }
    if (d.stuck && bits(d.stuck).some(i => !d.shown.some(T => T >> i & 1))) note('a stuck thing was never on the machine in a shown test');
    if (idea.id === 'odd') {      // every set of things that could turn the lamp over and fits all shown tests: the same for all that isn’t lost, so the tape alone says what a stuck thing does, and what lights it now
      const L = []; for (let m = 0; m < 1 << d.things.length; m++) if (d.shown.every(T => (count(T & m) % 2 === 1) === lit(d, T))) L.push(m & ~d.gone); if (new Set(L).size !== 1 || L[0] !== (set(d.rule.odd) & ~d.gone)) note('the tape does not settle which things turn the lamp over');
    }
    if (d.good.length > d.tests) note('fewer tests than a good player needs'); if (new Set(d.shown.concat(d.good)).size < d.shown.length + d.good.length) note('a test stands there twice'); if (rows(it.ask, 33) > 2) note('ask too long: ' + it.ask); if (rows(d.win, 27) > 2) note('win too long at 130 %: ' + d.win);
    if (d.things.length > 8 || (d.stop && d.things.length > 6)) note('too many things');
    sentences += 2; const claim = CLAIM[idea.id]; if (!claim(d, it)) { untrue++; note('not true: ' + d.why); } if (named(d, d.win) & ~(it.answer.on | d.away | d.stuck | d.gone | (it.law ? it.law.without.on : 0) | named(d, d.why))) { untrue++; note('the last words name something else: ' + d.win); }
    if (s <= 60) { secondAll++; const x = second(d, d.shown.concat(d.good)); if (x) { sec++; secondN++; readings[idea.id] = x + ' | ' + it.recipe; } }
    if (lv > 4) { trapAll++; if (it.trap || it.law) traps++; }
    const key = S.say(d, it.answer.on) === 'Nothing on it' ? 'nothing' : count(it.answer.on) + ''; size[key] = (size[key] || 0) + 1; if (count(it.answer.on) === 1) { const f = free(d), i = f.indexOf(bits(it.answer.on)[0]); pos[i] = (pos[i] || 0) + 1 / N; }
    if (s <= 40) { sim++; const r = TR.rng(s * 31 + lv), q = table[Math.ceil(lv / 2)] = table[Math.ceil(lv / 2)] || { n: {}, r: {} }; for (const [name, f] of Object.entries(PLAYERS)) { const v = f(it, r); const k = idea.id + lv; (q.r[name] = q.r[name] || {})[k] = (q.r[name][k] || 0) + v; q.n[k] = sim; (byIdea[idea.id] = byIdea[idea.id] || {})[name] = (byIdea[idea.id][name] || 0) + v; byIdea[idea.id].n = byIdea[idea.id].n || 0; if (name === 'nothing') byIdea[idea.id].n++; } cl += clever(it, r); for (let q = 0; q < 3; q++) ca += careful(it, r) / 3; no += PLAYERS['no test, simplest story'](it); }
  }
  ok(made === N, `${idea.id} level ${lv}: ${made} of ${N} made`); let k = 0; for (const [b, n] of bad) if (k++ < 5) ok(false, `${idea.id} level ${lv}: ${n}× ${b}`); if (!bad.size) ok(true);
  ms.sort((a, b) => a - b); const mid = ms[ms.length >> 1], worst = ms[Math.min(ms.length - 1, Math.floor(ms.length * 0.995))]; if (mid * CAL() > 4 || worst * CAL() > 200) slow.push(`${idea.id} ${lv}: ${mid.toFixed(1)} / ${worst.toFixed(0)} ms`);
  ok(pics.size >= Math.min(N, 200) * 0.98, `${idea.id} level ${lv}: only ${pics.size} different pictures of ${N}`); const top = Math.max(...Object.values(size)) / made, one = Object.values(pos).length ? Math.max(...Object.values(pos)) : 0; memory.push([idea.id, lv, top, one]);
  for (const [id, kinds] of Object.entries(MIX)) if (id === idea.id && N >= 40) for (const k of kinds) ok((size[k] || 0) / made >= 0.12, `${id} level ${lv}: an answer of the kind "${k}" in only ${Math.round(100 * (size[k] || 0) / made)} %`);      // the other half of an idea must not die out
  ok(cl / sim >= (N < 40 ? 0.8 : 0.9), `${idea.id} level ${lv}: somebody who tests well gets it right only in ${Math.round(100 * cl / sim)} %`);
  ok(ca / sim >= (N < 40 ? 0.72 : 0.85), `${idea.id} level ${lv}: somebody whose tests are all useful gets it right only in ${Math.round(100 * ca / sim)} %`); weak.push([ca / sim, idea.id + ' ' + lv]);
  console.log(idea.id.padEnd(9), String(lv).padStart(3), (tests / made).toFixed(1).padStart(6), JSON.stringify(size).padEnd(34), String(turned).padStart(6), (Math.round(100 * cl / sim) + ' %').padStart(7), (Math.round(100 * ca / sim) + ' %').padStart(7), (Math.round(100 * no / sim) + ' %').padStart(8), String(sec).padStart(8), `          ${mid.toFixed(1)}  ${worst.toFixed(0)}`);
} }
const FIRST = ['no test, first ideas', 'one by one, first ideas', 'any tests, first ideas', 'all on, then one less each time'];      // they test without a plan, but draw the right conclusion from what they saw
const THINK = ['no test, simplest story', 'one by one', 'any tests, simplest story', 'try your story, stop when it lights'];      // they know every idea of the place and only test badly
console.log('\ncareless players, right the first time in per cent, by levels\n' + ' '.repeat(38) + '  1-2  3-4  5-6  7-8 9-10 11-12');
for (const name of Object.keys(PLAYERS).sort((a, b) => THINK.includes(a) - THINK.includes(b))) { if (name === THINK[0]) console.log('those who know every idea of the place and only test badly:'); const v = [1, 2, 3, 4, 5, 6].map(b => { const q = table[b]; if (!q) return null; const l = Object.entries(q.r[name] || {}).map(([k, x]) => x / q.n[k]); return l.length ? 100 * TR.sum(l) / l.length : null; }); console.log(name.padEnd(38) + v.map(x => x === null ? '    -' : String(Math.round(x)).padStart(5)).join('')); if (!only) v.forEach((x, i) => { if (i > 1) ok(x === null || x < (THINK.includes(name) ? 97 : FIRST.includes(name) ? 60 : N < 40 ? 50 : 40), `${name}: ${Math.round(x)} % right at levels ${2 * i + 1}-${2 * i + 2}`); }); }
if (process.argv.includes('--ideas')) { const names = ['no test, first ideas', 'one by one, first ideas', 'any tests, first ideas', 'all on, then one less each time'].concat(THINK); console.log('\nper idea: ' + names.join(' · ')); for (const [id, q] of Object.entries(byIdea)) console.log(id.padEnd(10) + names.map(n => String(Math.round(100 * q[n] / q.n)).padStart(6)).join('')); }
console.log('\nworst player per idea: ' + Object.entries(byIdea).map(([id, q]) => { const [n, v] = Object.entries(q).filter(([k]) => k !== 'n').sort((a, b) => b[1] - a[1])[0]; return `${id} ${Math.round(100 * v / q.n)} % (${n})`; }).join(' · '));
console.log(`second readings that survive the good tests: ${secondN} of ${secondAll}` + (secondN ? ' ' + JSON.stringify(readings, null, 1) : ''));
if (!only) { ok(secondN / secondAll < (N < 40 ? 0.03 : 0.02), 'too many second readings'); ok(traps / trapAll >= 0.5, 'half of the puzzles from level 5 on have a wrong reading'); for (let lv = 1; lv <= 12; lv++) ok(P.ideas.filter(i => !i.law && lv >= i.lv[0] && lv <= i.lv[1]).length >= 2, `level ${lv} has fewer than two ideas without a law`); }

/* ---------- the run: every wrong answer, and every sentence about it ---------- */
const ends = {}; { const r = TR.rng(5); let n = 0;
  for (const idea of P.ideas) { if (only && idea.id !== only) continue; for (let s = 1; s <= 6; s++) {
    const lv = r.range(idea.lv[0], idea.lv[1]), it = TR.make('spark', idea.id, lv, s * 31); if (!it) continue; const d = it.data; let w = P.start(it);
    for (let i = r.int(d.tests + 1); i > 0; i--) { const T = r.pick(S.pool(d, S.tapeOf(it, w))) & ~d.stuck; w = P.tap(it, w, 'clear'); for (const j of bits(T)) w = P.tap(it, w, 'x' + j); const q = P.tap(it, w, 'try'); ok(q.fixed === true && q.fed.length === w.fed.length + 1, it.recipe + ': a test is not kept'); w = q; }
    if (w.mode === 'test') w = P.tap(it, w, 'main');
    for (const on of sets(d)) for (const off of d.stop ? [d.away, 1 << r.pick(free(d)), S.free(d) & ~on].map(m => m & ~on).filter(Boolean) : [0]) {
      const a = { on, off }, f = Object.assign({}, w, { a: on, b: off }), keep = JSON.stringify(f), x = P.run(it, a, f), good = P.judge(it, a).right, what = `${it.recipe} answer ${JSON.stringify(a)}: `; n++; ends[x.end] = (ends[x.end] || 0) + 1;
      ok(JSON.stringify(f) === keep, what + 'run changed the work'); ok(x.end === (good ? 'right' : 'breaks'), what + x.end); ok(rows(x.say, 30) <= 2 && x.say.split(/\s+/).length <= 14, what + 'say: ' + x.say);
      const ats = new Set([...P.plate(it, f, { w: 336, h: 246 }).matchAll(/data-at="([^"]+)"/g)].map(m => m[1])); for (const q of x.steps) ok(ats.has(q.at), what + 'no place ' + q.at);
      if (good) { ok(x.steps.every(q => q.ok), what + 'a step of the right run is not ok'); continue; }
      sentences++; if (!trueSay(d, a, x.say)) { untrue++; ok(false, what + 'not true: ' + x.say); }
      ok(x.steps[x.steps.length - 1].ok === false && x.steps.filter(q => q.t !== x.steps[x.steps.length - 1].t).every(q => q.ok), what + 'only the last step may be wrong');
      ok(x.work.mode === 'test' && S.left(it, x.work) >= 1 && S.left(it, x.work) === Math.max(0, S.left(it, f)) + 1, what + 'not one test more'); ok(x.work.a === on && x.work.b === off, what + 'the old answer is gone'); ok(new Set(S.tapeOf(it, x.work)).size === S.tapeOf(it, x.work).length, what + 'a test stands there twice');
      const c = P.refuted(it, a, f); if (c) { const T = S.tapeOf(it, f)[+c.at.slice(1)]; ok(T !== undefined, what + 'refuted by nothing'); }
    }
    const t = P.tests(it, w); ok(t.length === w.fed.length && t.every(v => v >= 0 && v <= 1.001), it.recipe + ': tests ' + JSON.stringify(t));
  } }
  console.log(`run of ${n} answers: ${JSON.stringify(ends)}`); }
console.log('careful testers, weakest: ' + weak.sort((a, b) => a[0] - b[0]).slice(0, 5).map(x => `${x[1]} ${Math.round(100 * x[0])} %`).join(', '));
if (slow.length) console.log('slow (middle, worst), only reported: ' + slow.join(' · '));
console.log(`${sentences} sentences read back, ${untrue} not true`);

/* ---------- script, controls, taps ---------- */
if (!only) for (const name of [...Object.keys(P.script), 'controls']) {
  const it = TR.scripted('spark', name); for (const b of TR.lint(it)) ok(false, name + ': ' + b); ok(same(TR.remake(it.recipe), it), name + ' remake'); if (it.sister) ok(P.ideas.some(i => i.id === it.sister), name + ' sister'); ok(same(smallest(it.data), it.data.wins), name + ': smallest sets');
  let w = P.start(it); for (const g of it.guide) { ok(rows(g.say, 33) <= 3, name + ' guide too long: ' + g.say); if (g.at !== 'main') ok(new RegExp(`data-do="${g.at}"(?! disabled)`).test(P.tools(it, w, { w: 336 })), name + ': guide points at ' + g.at); if (g.at === 'main' && P.main(it, w).final) break; w = P.tap(it, w, g.at); } ok(P.judge(it, P.value(it, w)).right, name + ': the guide leads to the answer');
}
{ const it = TR.make('spark', 'stop', 5, 1), T = (w, ...ids) => ids.reduce((q, id) => P.tap(it, q, id), w), f = free(it.data), [x, y] = f; let w = T(P.start(it), 'x' + x, 'x' + y, 'x' + x); ok(w.x === 1 << y, 'a second tap takes it off again'); w = T(w, 'clear', 'main'); ok(w.mode === 'ask' && w.a === null && !P.main(it, w).ready && P.main(it, w).why, 'nothing said yet');
  w = T(w, 'x' + x); ok(!P.main(it, w).ready, 'the second row is missing'); w = T(w, 'o' + y); ok(P.main(it, w).ready && same(P.value(it, w), { on: 1 << x, off: 1 << y }), 'both rows'); w = T(w, 'o' + x); ok(w.a === null && w.b === (1 << x | 1 << y), 'a thing stands in one row only'); w = T(w, 'x' + y); ok(w.a === 1 << y && w.b === 1 << x, 'and moves over'); w = T(w, 'none'); ok(w.a === 0 && P.value(it, w).on === 0, 'nothing is an answer'); ok(T(w, 'none').a === null, 'and can be taken back');
  const all = P.start(it); let q = all; for (let i = 0; i < 9; i++) q = P.tap(it, P.tap(it, P.tap(it, q, 'clear'), 'x' + f[i % f.length]), 'try'); ok(S.left(it, q) >= 0 && q.fed.length <= it.data.tests, 'never more tests than there are'); const k = P.keys(it, all); ok(k['1'] === 'x0' && k['+'] === 'try', 'keys'); }
for (const i of P.ideas.filter(i => i.law)) ok(TR.laws[i.law.id] || ['silence'].includes(i.law.id), i.id + ': no such law');
const worst = memory.sort((a, b) => b[3] - a[3])[0]; console.log('answer from memory: position of a single thing at most ' + Math.round(100 * worst[3]) + ' % (' + worst[0] + ' ' + worst[1] + '); most common number of things: ' + memory.sort((a, b) => b[2] - a[2]).filter(m => m[2] < 0.995).slice(0, 3).map(m => `${m[0]} ${m[1]} ${Math.round(100 * m[2])} %`).join(', '));
console.log(`${((performance.now() - t0) / 1000).toFixed(0)} s`);
end('spark');
