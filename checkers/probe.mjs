/* Second check of Probe the box (probe.machines). Shares no code with the app: it reads what is on screen (the words for screen readers and the
   question), feeds the box by tapping, and explains the runs in a language of its own.

   THE LANGUAGE. A rule is one sentence about one run: what is x (the number that goes in), what is its partner y (lamp, dial, second die), and in boxes with a
   "start again" button also: which run is it (i), the number before (p), all so far (S), the biggest and the smallest so far (M, m), what came out before (q).
   Price of a sentence = its words: a number 1, an operation 1, "if … else …" 1, a condition 1 (with a number in it 2). So "adds 6" 2, "triples, then adds 3" 4,
   "even: +3, odd: -2" 6. An "if" is allowed only when both sides were seen at least once: nobody believes in a half that never showed.
   The answer of the simplest sentence that fits everything is the answer. "tie": a sentence of the same price says something else. "beaten": a cheaper one does.

   node checkers/probe.mjs --part best|open|people|readings|blind|below|run|daily [--n 100] [--ideas a,b] [--show 10] [--more 1] */
import { load } from '../tests/load.mjs';
const TR = load(), P = TR.places.probe, TYPE = 'probe.machines';
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1]; };

/* ---------- the screen ---------- */
const parseRun = t => {
  t = t.trim();
  if (t === 'it starts again') return 'r';
  let m;
  if ((m = /^(\d+) squares and (\d+) dots in, (\d+) squares and (\d+) dots$/.exec(t))) return { tray: [+m[1], +m[2]], sq: +m[3], out: +m[4] };
  const [a, b] = t.includes(' in, ') ? t.split(' in, ') : t.split(', ');
  const o = { out: b === 'the lamp lights' ? 1 : b === 'it stays dark' ? 0 : (m = /^lamp ([ABC])$/.exec(b)) ? 'ABC'.indexOf(m[1]) : (m = /^out (-?\d+)$/.exec(b.replace(/^minus /, 'out -'))) ? +m[1] : NaN };
  if (a === 'pressed') o.x = 1; else if (a === 'not pressed') o.x = 0;
  else if ((m = /^(\d+), lamp (on|off)$/.exec(a))) { o.x = +m[1]; o.y = m[2] === 'on' ? 1 : 0; }
  else if ((m = /^(\d+), dial (\d+)$/.exec(a))) { o.x = +m[1]; o.y = +m[2]; }
  else if ((m = /^(\d+) and (\d+)$/.exec(a))) { o.x = +m[1]; o.y = +m[2]; }
  else o.x = +a;
  if (Number.isNaN(o.out) || Number.isNaN(o.x)) throw new Error('can not read: ' + t);
  return o;
};
/** Runs on screen, cut into stretches at every "start again". */
export const seen = (item, w) => {
  const m = /So far: (.*?)\. (?:(\d+) tests? left|[A-Z])/.exec(P.words(item, w)), segs = [[]];
  for (const t of m[1].split('; ')) { const r = parseRun(t); if (r === 'r') segs.push([]); else segs[segs.length - 1].push(r); }
  return { segs, left: m[2] === undefined ? P.left(item, w) : +m[2] }; // the daily shows no number: only there the place is asked
};
const feed = (item, w, t) => {
  let n = w; const tap = id => { n = P.tap(item, n, id); };
  if (t.fresh) tap('again');
  if (item.data.kind === 'beat') { tap(t.x ? 'press' : 'wait'); return n; }
  if (item.data.kind === 'tray') { tap('x' + t.tray); tap('feed'); return n; }
  tap('x' + t.x);
  if (item.data.y === 'lamp') { if (n.y !== t.y) tap('y'); } else if (item.data.y) tap('y' + t.y);
  tap('feed'); return n;
};
const tests = (item, w) => {
  const d = item.data, fedAny = seen(item, w).segs, out = [];
  if (d.kind === 'beat') return [{ x: 0 }, { x: 1 }];
  if (d.kind === 'tray') return d.pad.map((p, i) => ({ tray: i, a: [p[0], p[1]], sq: p[2] })).filter(t => !fedAny[0].some(r => r.tray[0] === t.a[0] && r.tray[1] === t.a[1]));
  const ys = d.y === 'lamp' ? [0, 1] : d.y === 'dial' ? [1, 2, 3] : d.y === 'die' ? [1, 2, 3, 4, 5, 6] : [undefined];
  const asked = (x, y) => d.y === 'die' && d.ask.seq.some(s => (s[0] === x && s[1] === y) || (s[0] === y && s[1] === x)); // the turned pair is refused too
  for (const x of d.pad) for (const y of ys) {
    if (asked(x, y)) continue;
    if (!d.reset && fedAny[0].some(r => r.x === x && r.y === y)) continue;
    out.push({ x, y }); if (d.reset && fedAny[fedAny.length - 1].length) out.push({ x, y, fresh: true });
  }
  return out;
};

/* ---------- sentences ---------- */
const mod = (a, n) => ((a % n) + n) % n, int = v => Number.isInteger(v);
const S1 = (say, c, f) => ({ say, c, f });
const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
/* A box can't give less than nothing: 1 with 3 taken away is 0. The screen never says so; see part `below`. */
const less = (a, b) => Math.max(0, a - b);
const ONE = [S1('the same', 1, r => r.x), S1('doubles', 2, r => 2 * r.x)];
for (const k of range(1, 30)) ONE.push(S1('+' + k, 2, r => r.x + k), S1('-' + k, 2, r => less(r.x, k)));
for (const k of range(3, 12)) ONE.push(S1('x' + k, 2, r => r.x * k));
for (const k of [2, 3, 4]) ONE.push(S1('/' + k, 2, r => r.x / k), S1('/' + k + ' down', 3, r => Math.floor(r.x / k)), S1('/' + k + ' up', 3, r => Math.ceil(r.x / k)));
for (const k of range(4, 40)) ONE.push(S1(`fills up to ${k}`, 2, r => less(k, r.x)));
for (const k of range(0, 40)) ONE.push(S1('always ' + k, 2, () => k));
const MORE = [S1('times itself', 2, r => r.x * r.x), S1('1+2+…', 3, r => r.x * (r.x + 1) / 2)];
for (const k of range(1, 14)) MORE.push(S1('gap to ' + k, 3, r => Math.abs(r.x - k)), S1('never more than ' + k, 3, r => Math.min(r.x, k)), S1('never less than ' + k, 3, r => Math.max(r.x, k)), S1('itself +' + k, 4, r => r.x * r.x + k), S1('itself -' + k, 4, r => less(r.x * r.x, k)));
for (const k of range(2, 10)) MORE.push(S1('left over from ' + k, 3, r => mod(r.x, k)), S1('packs of ' + k, 3, r => r.x - mod(r.x, k)), S1('up to full ' + k, 3, r => Math.ceil(r.x / k) * k), S1(k + '-hour clock', 3.5, r => mod(r.x - 1, k) + 1));
const TWO = [];
for (const a of range(2, 8)) for (const b of range(1, 20)) TWO.push(S1(`x${a} +${b}`, 4, r => a * r.x + b), S1(`x${a} -${b}`, 4, r => less(a * r.x, b)));
for (const a of [2, 3]) for (const b of range(5, 45)) TWO.push(S1(`${b} - ${a}x`, 4, r => less(b, a * r.x)));
for (const b of range(1, 12)) TWO.push(S1(`half +${b}`, 4, r => r.x / 2 + b));
for (const a of [2, 3]) for (const k of range(3, 24)) TWO.push(S1(`x${a}, never more than ${k}`, 5, r => Math.min(a * r.x, k)), S1(`x${a}, gap to ${k}`, 5, r => Math.abs(a * r.x - k)));
for (const j of range(1, 9)) for (const k of range(4, 24)) TWO.push(S1(`+${j}, never more than ${k}`, 5, r => Math.min(r.x + j, k)));
for (const j of range(1, 6)) for (const k of range(2, 7)) TWO.push(S1(`packs of ${k}, +${j}`, 5, r => r.x - mod(r.x, k) + j), S1(`left over from ${k}, +${j}`, 5, r => mod(r.x, k) + j), S1(`left over from ${k}, x${j + 1}`, 5, r => mod(r.x, k) * (j + 1)));
for (const k of range(2, 14)) TWO.push(S1(`gap to ${k}, doubled`, 5, r => 2 * Math.abs(r.x - k)));
for (const a of range(2, 8)) for (const b of range(a + 2, 16)) { TWO.push(S1(`never less than ${a}, never more than ${b}`, 5, r => Math.min(Math.max(r.x, a), b))); for (const j of range(1, 4)) TWO.push(S1(`+${j}, never less than ${a}, never more than ${b}`, 6, r => Math.min(Math.max(r.x + j, a), b))); }
for (const j of range(1, 6)) for (const k of range(3, 14)) TWO.push(S1(`+${j}, never less than ${k}`, 5, r => Math.max(r.x + j, k)));
const NUM = [...ONE, ...MORE, ...TWO];

const CX = [S1('even', 1, r => r.x % 2 === 0)];
for (const k of range(2, 12)) CX.push(S1(`from ${k} on`, 2, r => r.x >= k));
for (const k of [3, 4, 5]) CX.push(S1(`every ${k}th number`, 2.5, r => r.x % k === 0));
const CMID = []; for (const a of range(1, 11)) for (const b of range(a, 11)) CMID.push(S1(a === b ? `is ${a}` : `${a} to ${b}`, a === b ? 2.5 : 3, r => r.x >= a && r.x <= b));
const LAMP = S1('lamp', 1, r => r.y === 1);
const both = (A, B, op, w) => S1(`${A.say} ${w} ${B.say}`, A.c + B.c + 1, op);
const CLAMP = [LAMP]; for (const C of CX) CLAMP.push(both(LAMP, C, r => (r.y === 1) !== !!C.f(r), 'xor'), both(LAMP, C, r => r.y === 1 && C.f(r), 'and'), both(LAMP, C, r => r.y === 1 || C.f(r), 'or'));
const CDICE = [S1('twins', 1, r => r.x === r.y), S1('first bigger', 1, r => r.x > r.y), S1('second bigger', 1, r => r.x < r.y), S1('neighbours', 1.5, r => Math.abs(r.x - r.y) === 1), S1('neighbours or twins', 2.5, r => Math.abs(r.x - r.y) <= 1), S1('both even or both odd', 1.5, r => (r.x + r.y) % 2 === 0), S1('both even', 1.5, r => r.x % 2 === 0 && r.y % 2 === 0), S1('both odd', 1.5, r => r.x % 2 === 1 && r.y % 2 === 1), S1('first even', 1.5, r => r.x % 2 === 0), S1('second even', 1.5, r => r.y % 2 === 0)];
for (const k of range(3, 11)) CDICE.push(S1('together from ' + k, 2, r => r.x + r.y >= k), S1('together ' + k, 2.5, r => r.x + r.y === k));
for (const k of range(2, 4)) CDICE.push(S1(`gap ${k} or more`, 2, r => Math.abs(r.x - r.y) >= k), S1('gap ' + k, 2, r => Math.abs(r.x - r.y) === k));
for (const k of range(1, 6)) CDICE.push(S1('a ' + k + ' on one', 2, r => r.x === k || r.y === k), S1('biggest from ' + k, 2.5, r => Math.max(r.x, r.y) >= k), S1('smallest from ' + k, 2.5, r => Math.min(r.x, r.y) >= k), S1('first from ' + k, 2, r => r.x >= k), S1('second from ' + k, 2, r => r.y >= k));
const XY = [S1('add', 1.5, r => r.x + r.y), S1('multiply', 1.5, r => r.x * r.y), S1('gap', 1.5, r => Math.abs(r.x - r.y)), S1('bigger one', 1.5, r => Math.max(r.x, r.y)), S1('smaller one', 1.5, r => Math.min(r.x, r.y)), S1('first', 1.5, r => r.x), S1('second', 1.5, r => r.y), S1('side by side', 2, r => 10 * r.x + r.y), S1('first minus second', 1.5, r => less(r.x, r.y)), S1('double of both', 3, r => 2 * (r.x + r.y))];
for (const k of range(1, 12)) for (const [n, f] of [['add', r => r.x + r.y], ['multiply', r => r.x * r.y], ['gap', r => Math.abs(r.x - r.y)]]) XY.push(S1(`${n}, +${k}`, 3.5, r => f(r) + k), S1(`${n}, -${k}`, 3.5, r => less(f(r), k)));
const DIAL = [S1('times dial', 1.5, r => r.x * r.y), S1('plus dial', 1.5, r => r.x + r.y), S1('minus dial', 1.5, r => less(r.x, r.y)), S1('doubled dial times', 2.5, r => r.x * 2 ** r.y), S1('halved dial times', 2.5, r => r.x / 2 ** r.y), S1('times dial+1', 2.5, r => r.x * (r.y + 1)), S1('times twice the dial', 2.5, r => r.x * 2 * r.y), S1('itself dial times', 2.5, r => r.x ** r.y), S1('times dial, plus dial', 3, r => r.x * r.y + r.y), S1('times 2dial-1', 3.5, r => r.x * (2 * r.y - 1)), S1('times 1+2+…dial', 3, r => r.x * r.y * (r.y + 1) / 2), S1('dial minus', 2, r => less(r.y, r.x)), S1('gap to dial', 1.5, r => Math.abs(r.x - r.y))];
for (const k of range(2, 12)) DIAL.push(S1(`plus ${k} dial times`, 2.5, r => r.x + k * r.y), S1(`minus ${k} dial times`, 2.5, r => less(r.x, k * r.y)), S1(`times ${k}, plus dial`, 3, r => r.x * k + r.y), S1(`times dial, +${k}`, 3.5, r => r.x * r.y + k), S1(`times dial, -${k}`, 3.5, r => less(r.x * r.y, k)), S1(`x${k} dial times`, 3, r => r.x * k ** r.y), S1(`+${k}, times dial`, 3.5, r => (r.x + k) * r.y), S1(`times dial times ${k}`, 3, r => r.x * r.y * k));
for (const k of range(1, 9)) DIAL.push(S1(`plus ${k}, doubled at every mark`, 3, r => r.x + k * 2 ** (r.y - 1)));
DIAL.push(S1('doubled once more at every mark', 2, r => r.x * 2 ** (r.y - 1)));
const MEM = [S1('the one before', 1.5, r => r.p), S1('adds the one before', 1.5, r => r.x + r.p), S1('takes the one before away', 1.5, r => less(r.x, r.p)), S1('gap to the one before', 1.5, r => Math.abs(r.x - r.p)), S1('bigger of the last two', 2, r => Math.max(r.x, r.p)), S1('smaller of the last two', 2, r => r.i === 1 ? r.x : Math.min(r.x, r.p)), S1('times the one before', 2, r => r.i === 1 ? r.x : r.x * r.p), S1('all so far', 1.5, r => r.S), S1('all before', 2, r => r.S - r.x), S1('biggest so far', 1.5, r => r.M), S1('smallest so far', 1.5, r => r.m), S1('how many so far', 1.5, r => r.i), S1('plus which run', 2, r => r.x + r.i), S1('plus runs before', 2.5, r => r.x + r.i - 1), S1('times which run', 2, r => r.x * r.i), S1('minus which run', 2, r => less(r.x, r.i)), S1('minus runs before', 2.5, r => less(r.x, r.i - 1)), S1('gap to what came out', 2, r => Math.abs(r.x - r.q)), S1('what came out before', 1.5, r => r.q), S1('the one two before', 2, r => r.pp), S1('last three together', 2.5, r => r.x + r.p + r.pp), S1('biggest minus smallest', 3, r => r.M - r.m), S1('gap to the biggest', 2.5, r => r.M - r.x), S1('the first one', 1.5, r => r.first), S1('adds the first', 2, r => r.i === 1 ? r.x : r.x + r.first), S1('takes the first away', 2, r => less(r.x, r.first)), S1('biggest before', 2, r => r.i === 1 ? 0 : r.Mb), S1('adds the biggest before', 2.5, r => r.i === 1 ? r.x : r.x + r.Mb), S1('double plus one before', 3, r => 2 * r.x + r.p), S1('plus double of the one before', 3, r => r.x + 2 * r.p)];
for (const k of range(1, 12)) MEM.push(S1(`one before +${k}`, 3, r => r.p + k), S1(`one before -${k}`, 3, r => less(r.p, k)), S1(`out before +${k}`, 3, r => r.q + k), S1(`all so far +${k}`, 3, r => r.S + k), S1(`all so far -${k}`, 3, r => less(r.S, k)), S1(`plus one before, +${k}`, 3.5, r => r.x + r.p + k), S1(`plus one before, -${k}`, 3.5, r => less(r.x + r.p, k)), S1(`biggest +${k}`, 3, r => r.M + k), S1(`+${k} per run`, 3, r => r.x + k * r.i), S1(`+${k} per run before`, 3.5, r => r.x + k * (r.i - 1)));
for (const k of range(2, 4)) MEM.push(S1(`one before x${k}`, 3, r => r.p * k), S1(`all so far x${k}`, 3, r => r.S * k), S1(`biggest x${k}`, 3, r => r.M * k));
for (const k of range(5, 24)) MEM.push(S1(`all so far, after ${k} comes 1`, 3, r => mod(r.S - 1, k) + 1), S1(`all so far, ${k} is 0`, 3, r => mod(r.S, k)), S1(`all so far, never more than ${k}`, 3, r => Math.min(r.S, k)));
MEM.push(S1('gap to the first', 2, r => r.i === 1 ? r.x : Math.abs(r.x - r.first)), S1('double plus the first', 3, r => 2 * r.x + (r.i === 1 ? 0 : r.first)));
const CMEM = [S1('every second run', 1, r => r.i % 2 === 0), S1('not first', 1, r => r.i > 1), S1('up', 1, r => r.i === 1 || r.x > r.p), S1('up (first is not)', 1, r => r.i > 1 && r.x > r.p), S1('the same again', 1, r => r.i > 1 && r.x === r.p), S1('seen before', 1.5, r => r.old), S1('new record', 1.5, r => r.x === r.M && !(r.i > 1 && r.Mb === r.x)), S1('last was even', 1.5, r => r.i > 1 && r.p % 2 === 0), S1('all so far even', 2, r => r.S % 2 === 0), S1('out before was even', 2, r => r.i > 1 && r.q % 2 === 0), S1('both even or both odd', 2, r => (r.x + r.p) % 2 === 0)];
for (const k of [3, 4]) for (const j of range(1, k)) CMEM.push(S1(`run ${j} of every ${k}`, 2, r => mod(r.i, k) === j % k));
for (const k of range(4, 12)) CMEM.push(S1(`last from ${k} on`, 2.5, r => r.p >= k));
for (const k of range(5, 25)) CMEM.push(S1(`all so far from ${k} on`, 2.5, r => r.S >= k));
/** Rules with a store of their own: they answer a whole stretch at once. */
const STORE = [];
{ const keep = (say, f) => STORE.push({ say: `keeps ${say}; the next other one brings them all out`, c: 3, run: xs => { let s = 0; return xs.map(x => { s += x; if (f(x)) return 0; const o = s; s = 0; return o; }); } }); keep('even ones', x => x % 2 === 0); keep('odd ones', x => x % 2 === 1); for (const k of range(3, 10)) { keep('ones from ' + k, x => x >= k); keep('ones below ' + k, x => x < k); } }
for (const k of range(4, 24)) {
  STORE.push({ say: `keeps all until ${k} are there, then lets go`, c: 3, run: xs => { let s = 0; return xs.map(x => { s += x; if (s >= k) { const o = s; s = 0; return o; } return 0; }); } });
  STORE.push({ say: `keeps all until more than ${k}, then lets go`, c: 3.2, run: xs => { let s = 0; return xs.map(x => { s += x; if (s > k) { const o = s; s = 0; return o; } return 0; }); } });
  STORE.push({ say: `adds up; from ${k} on it starts anew`, c: 3.5, run: xs => { let s = 0; return xs.map(x => { s += x; const o = s; if (s >= k) s = 0; return o; }); } });
  STORE.push({ say: `lets go ${k} whenever they are there`, c: 3.5, run: xs => { let s = 0; return xs.map(x => { s += x; if (s >= k) { s -= k; return k; } return 0; }); } });
}

/* lamps: which numbers light */
const PRED = [S1('even', 1, r => r.x % 2 === 0), S1('odd', 1, r => r.x % 2 === 1), S1('prime', 2.5, r => [2, 3, 5, 7, 11, 13].includes(r.x)), S1('squares', 2.5, r => [0, 1, 4, 9, 16].includes(r.x)), S1('always', 1, () => true), S1('never', 1, () => false)];
for (const k of range(1, 12)) PRED.push(S1('from ' + k, 2, r => r.x >= k), S1('up to ' + k, 2, r => r.x <= k), S1('only ' + k, 2, r => r.x === k), S1('all but ' + k, 2.5, r => r.x !== k));
for (const k of [3, 4, 5, 6]) { PRED.push(S1(`every ${k}th`, 2, r => r.x % k === 0), S1(`not every ${k}th`, 2.5, r => r.x % k !== 0)); for (const j of range(1, k - 1)) PRED.push(S1(`${j}, ${j + k}, …`, 3, r => r.x % k === j)); }
const PRED2 = [...PRED];
for (const a of range(1, 11)) for (const b of range(a + 1, 11)) PRED2.push(S1(`${a} to ${b}`, 3, r => r.x >= a && r.x <= b), S1(`not ${a} to ${b}`, 3.5, r => r.x < a || r.x > b));
{ const base = PRED.filter(p => p.c <= 2.5 && !/always|never|only|but/.test(p.say));
  for (let i = 0; i < base.length; i++) for (let j = i + 1; j < base.length; j++) { const A = base[i], B = base[j], c = A.c + B.c + 1; if (c > 5.5) continue;
    PRED2.push(S1(`${A.say} and ${B.say}`, c, r => A.f(r) && B.f(r)), S1(`${A.say} or ${B.say}`, c, r => A.f(r) || B.f(r))); if (!/up to/.test(A.say + B.say)) PRED2.push(S1(`${A.say} or ${B.say}, not both`, c, r => !!A.f(r) !== !!B.f(r))); } }
const DPRED = []; for (const C of CDICE) DPRED.push(C, S1('not: ' + C.say, C.c + (/even|bigger|twins/.test(C.say) ? 0.2 : 0.5), r => !C.f(r)));
{ const n = DPRED.length; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { const A = DPRED[i], B = DPRED[j], c = A.c + B.c + 1; if (c > 4.5) continue; DPRED.push(S1(`${A.say} and ${B.say}`, c, r => A.f(r) && B.f(r)), S1(`${A.say} or ${B.say}`, c, r => A.f(r) || B.f(r))); } }
const ABC = [];
for (const perm of [[0, 1, 2], [1, 2, 0], [2, 0, 1]]) ABC.push(S1('take turns ' + perm.map(i => 'ABC'[i]).join(''), 2, r => perm[mod(r.x - 1, 3)]));
for (const perm of [[0, 2, 1], [2, 1, 0], [1, 0, 2]]) ABC.push(S1('take turns ' + perm.map(i => 'ABC'[i]).join(''), 2.5, r => perm[mod(r.x - 1, 3)]));
for (const a of range(1, 11)) for (const b of range(a + 1, 12)) for (const perm of [[0, 1, 2], [2, 1, 0], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1]]) ABC.push(S1(`up to ${a} ${'ABC'[perm[0]]}, up to ${b} ${'ABC'[perm[1]]}, else ${'ABC'[perm[2]]}`, perm.join('') === '012' ? 4 : perm.join('') === '210' ? 4.5 : 6, r => perm[r.x <= a ? 0 : r.x <= b ? 1 : 2]));
for (const w of [2, 3, 4]) for (const sh of range(0, 3 * w - 1)) ABC.push(S1(`turns, ${w} each`, 3.5, r => mod(Math.floor((r.x + sh) / w), 3)));
for (const A of PRED.filter(p => p.c <= 2)) for (const B of PRED.filter(p => p.c <= 2)) if (A !== B) for (const perm of [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]]) ABC.push(S1(`${A.say}: ${'ABC'[perm[0]]}, else ${B.say}: ${'ABC'[perm[1]]}, else ${'ABC'[perm[2]]}`, A.c + B.c + 2, r => perm[A.f(r) ? 0 : B.f(r) ? 1 : 2]));

/* a button and a lamp: rules read all ticks from the first */
const BEAT = [{ say: 'press', c: 1, run: xs => xs.map(x => x) }, { say: 'not press', c: 1.5, run: xs => xs.map(x => 1 - x) }, { say: 'one tick after a press', c: 2, run: xs => xs.map((x, i) => i ? xs[i - 1] : 0) }, { say: 'a press switches it', c: 2, run: xs => { let s = 0; return xs.map(x => (s ^= x)); } }, { say: 'press after a pause', c: 2.5, run: xs => xs.map((x, i) => x && !(i && xs[i - 1]) ? 1 : 0) }];
for (const n of [2, 3, 4, 5]) for (const r of range(0, n - 1)) { const b = i => mod(i + 1, n) === r ? 1 : 0;
  BEAT.push({ say: `every ${n}th tick`, c: 2, run: xs => xs.map((x, i) => b(i)) }, { say: `press on every ${n}th tick`, c: 4, run: xs => xs.map((x, i) => x & b(i)) }, { say: `press or every ${n}th tick`, c: 4, run: xs => xs.map((x, i) => x | b(i)) }, { say: `press or every ${n}th tick, not both`, c: 4.5, run: xs => xs.map((x, i) => x ^ b(i)) }); }
for (const n of [2, 3, 4]) { BEAT.push({ say: `press when ${n} ticks are over since the last light`, c: 3.5, run: xs => { let l = -99; return xs.map((x, i) => x && i - l >= n ? (l = i, 1) : 0); } }, { say: `press after ${n - 1} quiet ticks`, c: 3.5, run: xs => { let l = -99; return xs.map((x, i) => { const o = x && i - l >= n ? 1 : 0; if (x) l = i; return o; }); } }, { say: `${n} ticks after the last light or press`, c: 4, run: xs => { let l = null; return xs.map((x, i) => { if (x || (l !== null && i - l === n)) { l = i; return 1; } return 0; }); } }); if (n < 4) for (const r of range(0, n - 1)) BEAT.push({ say: `every ${n}th press`, c: 3, run: xs => { let c = 0; return xs.map(x => x ? (mod(++c, n) === r ? 1 : 0) : 0); } }); }

/* trays: how many dots come with the squares */
const TRAY = [];
for (const [r, t] of [[1, 'as many pieces'], [2, 'a square is 2 dots'], [3, 'a square is 3 dots'], [4, 'a square is 4 dots'], [5, 'a square is 5 dots'], [1.5, 'two squares are 3 dots'], [2.5, 'two squares are 5 dots'], [3.5, 'two squares are 7 dots'], [0.5, 'two squares are 1 dot'], [1 / 3, '3 squares are 1 dot'], [4 / 3, '3 squares are 4 dots'], [5 / 3, '3 squares are 5 dots'], [2 / 3, '3 squares are 2 dots']]) for (const e of range(-3, 3)) TRAY.push(S1(t + (e ? `, ${e} dots on top` : ''), (int(r) ? 2 : 3) + (e ? 2 : 0), r0 => { const v = r * r0.s + r0.d - r * r0.t + e; return Math.abs(v - Math.round(v)) < 1e-9 ? Math.round(v) : NaN; }));
for (const [a, b, g] of [[0, 1, 0], [1, 0, 0], [0, 1, 1], [0, 1, -1], [0, 2, 0], [2, 0, 0], [1, 1, 0], [0, 1, 2], [0, 1, -2], [2, 1, 0], [1, 2, 0], [0, 0, 1], [0, 0, 2], [0, 0, 0], [1, 1, 1], [1, 0, 1], [0, 2, -1], [2, 0, 1]]) for (const e of range(-6, 14)) TRAY.push(S1(`dots = ${a}s+${b}d+${g}t+${e}`, 1.5 + (a ? 1 : 0) + (b ? 1 : 0) + (g ? 1 : 0) + (Math.abs(a) > 1 ? 1 : 0) + (Math.abs(g) > 1 ? 1 : 0) + (b > 1 ? 1 : 0) + (e ? 1 : 0), r => a * r.s + b * r.d + g * r.t + e));

/* ---------- fitting ---------- */
const lookAt = (xs, outs) => { let S = 0, M = -1, m = 99; const old = new Set(); return xs.map((r, i) => { const Mb = M; S += r.x; M = Math.max(M, r.x); m = Math.min(m, r.x); const c = { x: r.x, y: r.y, i: i + 1, p: i ? xs[i - 1].x : 0, pp: i > 1 ? xs[i - 2].x : 0, S, M, m, Mb, old: old.has(r.x), first: xs[0].x, q: i && outs ? outs[i - 1] : 0 }; old.add(r.x); return c; }); };
const usesQ = o => /came out|out before/.test(o.say);
export const libs = (d, wide) => {
  if (d.cards) return cardLib(d);
  if (d.kind === 'beat') return { hist: BEAT };
  if (d.kind === 'tray') return { val: TRAY };
  if (d.kind === 'abc') return { val: ABC };
  if (d.kind === 'lamp') return { val: d.y === 'die' ? DPRED : PRED2, bool: true };
  if (d.reset) return { val: [...NUM, ...MEM], branch: [...ONE, ...MEM.filter(o => o.c <= 2)], cond: [...CX, ...CMEM], hist: STORE };
  const q = wide ? { cond: [S1('every second run', 1, r => r.i % 2 === 0), S1('run 3, 6, …', 2, r => r.i % 3 === 0), ...CMID] } : { cond: [] };
  if (d.y === 'lamp') return { val: NUM, branch: ONE.concat(TWO.filter(t => t.c <= 4)), cond: [...CLAMP, ...CX, ...q.cond] };
  if (d.y === 'dial') return { val: [...DIAL, ...NUM], branch: ONE, cond: [], table: true };
  if (d.y === 'die') return { val: [...XY, ...NUM], branch: XY.filter(o => o.c <= 3.5).concat(ONE), cond: CDICE };
  return { val: NUM, branch: ONE, cond: [...CX, ...q.cond], pick: [...ONE, ...TWO.filter(t => t.c <= 4)] };
};
const CARD = t => ({ double: x => 2 * x, triple: x => 3 * x, halve: x => x / 2 }[t] || ((m => m[1] === '+' ? x => x + +m[2] : /[×x]/.test(m[1]) ? x => x * +m[2] : x => less(x, +m[2]))(/^([+×x−-])(\d+)$/.exec(t))));
const cardLib = d => { const ts = d.cards.map(c => c.t), n = /two of the/i.test(d.askText) ? 2 : ts.length, val = []; const go = (l, rest) => { if (l.length === n) val.push(S1(l.join(' '), 1, r => l.reduce((x, t) => CARD(t)(x), r.x))); else rest.forEach((t, i) => go([...l, t], rest.filter((_, j) => j !== i))); }; go([], ts); return { val }; };

/** Every sentence that fits the runs, cheapest first; at most `slack` dearer than the cheapest. */
export const fits = (d, segs, slack = 2.5, wide = false) => {
  const L = libs(d, wide), out = [], cut = l => { l.sort((a, b) => a.c - b.c); return l.filter(o => o.c <= l[0].c + slack); };
  if (d.kind === 'beat') { const xs = segs[0].map(r => r.x), ys = segs[0].map(r => r.out).join(); return cut(BEAT.filter(h => h.run(xs).join() === ys)); }
  if (d.kind === 'tray') return cut(TRAY.filter(h => segs[0].every(r => h.f({ s: r.tray[0], d: r.tray[1], t: r.sq }) === r.out)));
  const rows = segs.flatMap(s => { const c = lookAt(s, s.map(r => r.out)); return c.map((v, i) => ({ v, o: s[i].out })); });
  const hit = (o, rs) => { for (const r of rs) { const v = o.f(r.v); if ((L.bool ? +!!v : v) !== r.o) return false; } return true; };
  for (const o of L.val) if (hit(o, rows)) out.push(o);
  for (const h of L.hist || []) if (segs.every(s => h.run(s.map(r => r.x)).join() === s.map(r => r.out).join())) out.push(h);
  if (L.branch) {
    const memo = new Map(), side = rs => { const k = rs.map(r => rows.indexOf(r)).join(); if (!memo.has(k)) memo.set(k, L.branch.filter(o => hit(o, rs)).sort((a, b) => a.c - b.c)); return memo.get(k); };
    for (const C of L.cond) { const A = [], B = []; for (const r of rows) (C.f(r.v) ? A : B).push(r); if (!A.length || !B.length) continue; const a = side(A), b = side(B); if (!a.length || !b.length) continue; const best = a[0].c + b[0].c; for (const x of a) for (const y of b) { if (x === y || x.c + y.c > best + slack) continue; out.push({ say: `if ${C.say}: ${x.say}, else ${y.say}`, c: 1 + C.c + x.c + y.c, C, a: x, b: y, f: r => C.f(r) ? x.f(r) : y.f(r) }); } }
    if (L.table) { const by = [1, 2, 3].map(k => rows.filter(r => r.v.y === k)); if (by.every(b => b.length)) { const l = by.map(side); if (l.every(x => x.length)) for (const x of l[0]) for (const y of l[1]) for (const z of l[2]) if (x.c + y.c + z.c < 8) out.push({ say: `dial 1: ${x.say}, 2: ${y.say}, 3: ${z.say}`, c: 2 + x.c + y.c + z.c, f: r => [x, y, z][r.y - 1].f(r) }); } }
    if (L.pick) { // two machines at once: the smaller or the bigger comes out
      const up = L.pick.filter(o => rows.every(r => o.f(r.v) >= r.o)), dn = L.pick.filter(o => rows.every(r => o.f(r.v) <= r.o));
      for (const [l, w, g] of [[up, 'smaller', Math.min], [dn, 'bigger', Math.max]]) { const eq = l.map(o => rows.map(r => o.f(r.v) === r.o)); const live = l.map((o, i) => i).filter(i => eq[i].some(Boolean)); for (let p = 0; p < live.length; p++) for (let q = p + 1; q < live.length; q++) { const i = live[p], j = live[q]; if (!eq[i].every((v, k) => v || eq[j][k])) continue; if (eq[i].every(Boolean) || eq[j].every(Boolean)) continue; out.push({ say: `the ${w} one of: ${l[i].say} / ${l[j].say}`, c: 1.5 + l[i].c + l[j].c, f: r => g(l[i].f(r), l[j].f(r)) }); } }
    }
  }
  return cut(out);
};
/** A rule with a half nobody has seen yet: "adds 2, but who knows from 9 on". Used to choose tests, never to answer. */
export const ghosts = (d, segs, low) => {
  const L = libs(d); if (!L.cond || !low) return [];
  const rows = segs.flatMap(s => lookAt(s, s.map(r => r.out))), v = low.f ? low : null; if (!v) return [];
  return L.cond.flatMap(C => { const on = rows.map(r => !!C.f(r)); return on.every(x => x === on[0]) ? [{ say: `${v.say}, unknown for ${on[0] ? 'not ' : ''}${C.say}`, c: v.c + C.c + 2, f: r => !!C.f(r) === on[0] ? v.f(r) : 'new' }] : []; });
};
const runOf = (h, seq, d) => { if (h.run) return h.run(seq.map(r => r.x)); const o = []; const c = lookAt(seq, o); for (let i = 0; i < c.length; i++) { c[i].q = i ? o[i - 1] : 0; const v = h.f(c[i]); o.push(d.kind === 'lamp' ? +!!v : v); } return o; };
/** What a sentence says about the pink columns. */
export const says = (d, h, segs) => {
  if (d.kind === 'tray') { const [s, dd, t] = d.ask.seq[0][0]; return [h.f({ s, d: dd, t })]; }
  if (d.kind === 'beat') { const xs = segs[0].map(r => r.x); while (xs.length < d.ask.from - 1) xs.push(0); d.ask.seq.slice(d.ask.from - 1).forEach(s => xs.push(s[0])); return h.run(xs).slice(d.ask.from - 1); }
  const seq = d.ask.seq.map(s => ({ x: s[0], y: s[1] }));
  if (d.reset) { const o = runOf(h, seq, d); return d.ask.want.map(i => o[i]); }
  if (h.wideTurns || /run/.test(h.say)) { const o = runOf(h, [...segs[0], ...seq], d); return o.slice(segs[0].length); }
  return seq.map(s => runOf(h, [s], d)[0]);
};
const guessTest = (d, h, segs, t) => {
  if (d.kind === 'tray') return h.f({ s: t.a[0], d: t.a[1], t: t.sq });
  if (d.kind === 'beat') return h.run([...segs[0].map(r => r.x), t.x]).pop();
  const before = t.fresh ? [] : segs[segs.length - 1], all = [...before.map(r => ({ x: r.x, y: r.y })), { x: t.x, y: t.y }];
  if (h.run) return h.run(all.map(r => r.x)).pop();
  const c = lookAt(all, [...before.map(r => r.out)]), v = h.f(c[c.length - 1]); return d.kind === 'lamp' ? +!!v : v;
};
const D = item => Object.assign({ askText: item.ask }, item.data);
const key = a => a.map(v => Number.isFinite(v) || v === 'new' ? v : '?').join(',');
/** The test that splits the sentences still alive best (a sentence counts 1/2 for every word it is dearer). */
export const bestTest = (item, w, hs) => {
  const d = D(item), { segs } = seen(item, w), H = hs.slice(0, 700).concat(ghosts(d, segs, hs[0])), W = H.map(h => 2 ** -(h.c - H[0].c)), A = H.map(h => key(says(d, h, segs))); let best = null;
  if (new Set(A).size < 2 && H.length < 2) return null;
  for (const t of tests(item, w)) { const by = new Map(); H.forEach((h, i) => { const o = String(guessTest(d, h, segs, t)); if (!by.has(o)) by.set(o, new Map()); const m = by.get(o); m.set(A[i], (m.get(A[i]) || 0) + W[i]); });
    let left = 0; for (const m of by.values()) { let s = 0, q = 0; for (const v of m.values()) { s += v; q += v * v; } left += s - q / s; } left += by.size > 1 ? 0 : 1e-6; if (!best || left < best.left - 1e-9) best = { t, left }; }
  return best;
};
/** Is there any line of tests after which the app's answer is the cheapest and alone? Random lines, `tries` of them; gives the share. */
export const lines = (item, tries, wide = false) => { const r = TR.rng('lines' + item.recipe); let ok = 0, first = null; for (let i = 0; i < tries; i++) { let w = P.start(item); for (;;) { const s = seen(item, w); if (!s.left) break; const t = tests(item, w); if (!t.length) break; w = feed(item, w, t[Math.floor(r() * t.length)]); } const g = seen(item, w).segs, v = verdict(item, g, wide).v; if (v === 'clear' || v === 'close') { ok++; first = first || g; } } return { share: ok / tries, first }; };
const verdict = (item, segs, wide = false, slack = 2.5) => {
  const d = D(item), hs = fits(d, segs, slack, wide), by = new Map();
  for (const h of hs) { const a = key(says(d, h, segs)); if (!by.has(a)) by.set(a, h); }
  const list = [...by].map(([a, h]) => ({ a, h, right: !a.includes('?') && P.judge(item, a.split(',').map(Number)).right })), app = list.find(l => l.right), low = hs.length ? hs[0].c : null;
  const riv = list.filter(l => !l.right);
  const v = !hs.length ? 'none' : !app ? (riv.length ? 'beaten' : 'none') : riv.some(r => r.h.c < app.h.c - 0.01) ? 'beaten' : riv.some(r => r.h.c < app.h.c + 0.3) ? 'tie' : riv.some(r => r.h.c < app.h.c + 1.3) ? 'close' : 'clear';
  return { v, app, riv: riv.sort((a, b) => a.h.c - b.h.c), hs };
};
const show = (item, segs, V) => `${item.recipe} | ${segs.map(s => s.map(r => r.tray ? `${r.tray}>${r.sq},${r.out}` : (r.y === undefined ? r.x : r.x + '/' + r.y) + '>' + r.out).join(' ')).join(' ↺ ')} | app ${JSON.stringify(item.answer)} (${item.data.short}) | mine: ${V.app ? V.app.h.say + ' [' + V.app.h.c + ']' : '-'} | rivals: ${V.riv.slice(0, 3).map(r => `${r.h.say} [${r.h.c}] = ${r.a}`).join(' ; ')}`;

/* ---------- parts ---------- */
const jobs = () => { const only = arg('ideas', ''), n = +arg('n', 100), out = []; for (const i of P.ideas) if (!only || only.split(',').includes(i.id)) for (let l = i.lv[0]; l <= i.lv[1]; l++) out.push([i.id, l, n]); return out; };
const items = function* (id, l, n) { for (let s = 1; s <= n; s++) { const it = TR.make(TYPE, id, l, 7000 + s * 13); if (it) yield it; } };
const table = (head, rows) => { console.log(head.map((h, i) => i ? String(h).padStart(8) : String(h).padEnd(14)).join('')); for (const r of rows) console.log(r.map((h, i) => i ? String(h).padStart(8) : String(h).padEnd(14)).join('')); };
export const playBest = (item, extra = 0, wide = false) => { let w = P.start(item); for (;;) { const s = seen(item, w); if (!s.left) return s.segs; const hs = fits(D(item), s.segs, 5, wide), b = hs.length ? bestTest(item, w, hs) : { t: tests(item, w)[0] }; if (!b) return s.segs; const n = feed(item, w, b.t); if (JSON.stringify(n.fed) === JSON.stringify(w.fed)) throw new Error('test refused ' + JSON.stringify(b.t) + item.recipe); w = n; } };

const part = arg('part', process.argv[1] && process.argv[1].endsWith('probe.mjs') ? 'best' : '');
if (part === 'best' || part === 'readings') {
  const wide = part === 'readings', rows = [], shown = +arg('show', 0), bad = {};
  for (const [id, l, n] of jobs()) { const c = { clear: 0, close: 0, tie: 0, beaten: 0, none: 0 }; let g = 0, k = 0, distinct = new Set();
    for (const it of items(id, l, n)) { k++; distinct.add(it.recipe); const segs = playBest(it, 0, wide), V = verdict(it, segs, wide); c[V.v]++; if (['beaten', 'tie', 'none'].includes(V.v)) { const L = lines(it, 60, wide); if (!L.first) c.never = (c.never || 0) + 1; (bad[id] = bad[id] || []).push(`${V.v}, ${Math.round(100 * L.share)} % of 60 random lines settle it: ` + show(it, segs, V)); }
      let w = P.start(it); for (const t of it.data.good) { if (it.data.kind === 'tray') continue; w = t === 'r' ? P.tap(it, w, 'again') : feed(it, w, { x: t[0], y: t[1] }); } if (!['beaten', 'none', 'tie'].includes(verdict(it, seen(it, w).segs, wide).v)) g++; }
    rows.push([id + ' ' + l, k, c.clear, c.close, c.tie, c.beaten, c.none, c.never || 0, g]); }
  table(['idea level', 'n', 'clear', 'close', 'tie', 'beaten', 'none', 'no line', 'own ok'], rows);
  for (const id in bad) { console.log(`\n${id}: ${bad[id].length}`); bad[id].slice(0, shown).forEach(s => console.log('  ' + s)); }
}

/* People: they choose tests in their own way, then hold the cheapest sentence that fits (among equals, any). They are as good as I am at finding sentences and
   have no plan for the tests: this measures the number of tests, not the player. */
const near = (t, a) => Math.abs((t.x ?? t.tray) - a);
const CHOOSE = {
  'no test': null,
  'one test': (it, w, r, k) => k ? null : pickAny(it, w, r),
  'any': (it, w, r) => pickAny(it, w, r),
  'counts up': (it, w, r, k) => { const t = tests(it, w).filter(t => !t.fresh); const u = t.filter(t => !used(it, w, t)); return (u.length ? u : t).sort((a, b) => a.x - b.x || r() - 0.5)[0]; },
  'low, high, middle': (it, w, r, k) => { const p = it.data.pad, goal = [p[0], p[p.length - 1], p[p.length >> 1], p[p.length >> 2], p[3 * p.length >> 2]][k % 5], t = tests(it, w).filter(t => !t.fresh); return t.sort((a, b) => near(a, goal) - near(b, goal) || r() - 0.5)[0]; },
  'like the question': (it, w, r, k) => { const q = it.data.ask.seq[k % it.data.ask.seq.length], fr = it.data.reset && k === 0, t = tests(it, w).filter(t => !!t.fresh === fr); return (t.length ? t : tests(it, w)).sort((a, b) => near(a, q[0]) - near(b, q[0]) || (a.y === q[1] ? 0 : 1) - (b.y === q[1] ? 0 : 1) || r() - 0.5)[0]; },
  'same pattern': (it, w, r, k) => { const d = it.data; if (!d.reset) return CHOOSE['like the question'](it, w, r, k); const n = d.ask.seq.length, ok = [...Array(23).keys()].map(i => i - 11).filter(s => s && d.ask.seq.every(q => d.pad.includes(q[0] + s))).sort((a, b) => Math.abs(a) - Math.abs(b)); const s = ok[Math.floor(k / n) % ok.length]; return ok.length ? { x: d.ask.seq[k % n][0] + s, fresh: k % n === 0 && seen(it, w).segs.at(-1).length > 0 } : CHOOSE['like the question'](it, w, r, k); },
  'like the runs': (it, w, r, k) => { const s = it.data.shown[(k + 1) % it.data.shown.length], t = tests(it, w).filter(t => !t.fresh); return t.sort((a, b) => near(a, s[0]) - near(b, s[0]) || (a.y === s[1] ? 0 : 1) - (b.y === s[1] ? 0 : 1) || r() - 0.5)[0]; },
  'planned': (it, w) => { const s = seen(it, w), hs = fits(D(it), s.segs, 5), b = hs.length ? bestTest(it, w, hs) : null; return b ? b.t : tests(it, w)[0]; },
};
const pickAny = (it, w, r) => { let t = tests(it, w); if (it.data.reset && r() > 0.2) t = t.filter(t => !t.fresh); return t[Math.floor(r() * t.length)]; };
const used = (it, w, t) => seen(it, w).segs.some(s => s.some(r => r.x === t.x && r.y === t.y));
const guess = (item, w, r) => { const d = D(item), { segs } = seen(item, w), hs = fits(d, segs, 0.05); if (!hs.length) return null; const by = new Map(); for (const h of hs) { const a = key(says(d, h, segs)); by.set(a, 1); } const l = [...by.keys()], a = l[Math.floor(r() * l.length)]; return a.includes('?') ? null : a.split(',').map(Number); };
export const person = (item, name, r) => { let w = P.start(item), k = 0; const f = CHOOSE[name]; while (f && seen(item, w).left) { const t = f(item, w, r, k++); if (!t) break; const n = feed(item, w, t); if (JSON.stringify(n.fed) === JSON.stringify(w.fed)) break; w = n; } const a = guess(item, w, r); return a ? P.judge(item, a).right : false; };
if (part === 'people') {
  const names = Object.keys(CHOOSE).filter(n => n !== 'planned'), rows = [], more = +arg('more', 0);
  for (const i of P.ideas) { if (arg('ideas', '') && !arg('ideas').split(',').includes(i.id)) continue; const s = names.map(() => 0); let n = 0;
    for (let l = i.lv[0]; l <= i.lv[1]; l++) for (const it0 of items(i.id, l, +arg('n', 40))) { const it = more ? Object.assign({}, it0, { data: Object.assign({}, it0.data, { tests: it0.data.tests + more }) }) : it0; if (more && seen(it, P.start(it)).left !== it0.data.tests + more) throw new Error('no more tests possible'); n++; const r = TR.rng('p' + it.recipe); names.forEach((nm, j) => { s[j] += person(it, nm, r); }); }
    rows.push([i.id + ' ' + i.lv.join('-'), n, ...s.map(v => Math.round(100 * v / n))]); }
  table(['idea', 'n', ...names.map(n => n.slice(0, 7))], rows); console.log(names.join(' | '));
}

/* Players who do not think. No test is used, but for the last three. */
const flat = it => seen(it, P.start(it)).segs[0], wantN = it => it.answer.length;
const qs = it => it.data.ask.want.map(i => it.data.kind === 'beat' ? it.data.ask.seq[i] : it.data.ask.seq[i]);
const nearest = (rs, q, y) => rs.slice().sort((a, b) => Math.abs(a.x - q[0]) - Math.abs(b.x - q[0]) || (a.y === q[1] ? 0 : 1) - (b.y === q[1] ? 0 : 1))[0];
const after = (it, name) => { let w = P.start(it), k = 0; const r = TR.rng('b' + it.recipe); while (seen(it, w).left) { const t = CHOOSE[name](it, w, r, k++); if (!t) break; const n = feed(it, w, t); if (n.fed.length === w.fed.length) break; w = n; } return seen(it, w).segs.flat(); };
const line2 = (rs, q) => { const s = rs.filter(r => r.y === q[1] || r.y === undefined || !rs.some(z => z.y === q[1])).sort((a, b) => Math.abs(a.x - q[0]) - Math.abs(b.x - q[0])), a = s[0], b = s.find(z => z.x !== a.x); return b ? Math.max(0, Math.round(a.out + (b.out - a.out) * (q[0] - a.x) / (b.x - a.x))) : a.out; };
const DULL = {
  'last out': (it, rs) => qs(it).map(() => rs[rs.length - 1].out),
  'most common': (it, rs) => { const c = {}; rs.forEach(r => c[r.out] = (c[r.out] || 0) + 1); const v = +Object.keys(c).sort((a, b) => c[b] - c[a])[0]; return qs(it).map(() => v); },
  'gives it back': (it, rs) => qs(it).map(q => q[0]),
  'first run, plus': (it, rs) => qs(it).map(q => Math.max(0, q[0] + rs[0].out - rs[0].x)),
  'first run, times': (it, rs) => qs(it).map(q => Math.round(q[0] * rs[0].out / (rs[0].x || 1))),
  'like the nearest': (it, rs) => qs(it).map(q => nearest(rs, q).out),
  'line through two': (it, rs) => qs(it).map(q => line2(rs, q)),
  '0 1 0': it => qs(it).map((q, i) => i % 2), '1 0 1': it => qs(it).map((q, i) => 1 - i % 2), 'all 1': it => qs(it).map(() => 1), 'all 0': it => qs(it).map(() => 0),
  'tests, nearest': it => { const rs = after(it, 'like the question'); return qs(it).map(q => nearest(rs, q).out); },
  'tests, line': it => { const rs = after(it, 'like the question'); return qs(it).map(q => line2(rs, q)); },
  'tests +, x or line': it => { const rs = after(it, 'like the question'); return qs(it).map(q => { const n = rs.slice().sort((a, b) => Math.abs(a.x - q[0]) - Math.abs(b.x - q[0])).filter(r => r.y === q[1] || r.y === undefined).slice(0, 2); if (n.length < 2) return line2(rs, q); const [a, b] = n; if (a.out - a.x === b.out - b.x) return Math.max(0, q[0] + a.out - a.x); if (a.out * b.x === b.out * a.x && a.x) return Math.round(q[0] * a.out / a.x); return line2(rs, q); }); },
};
if (part === 'blind') {
  const pairs = [1, 3, 5, 7, 9, 11], names = Object.keys(DULL), S = names.map(() => pairs.map(() => 0)), N = pairs.map(() => 0), byIdea = {};
  for (const [id, l, n] of jobs()) for (const it of items(id, l, n)) { if (it.data.kind === 'tray') continue; const p = (l - 1) >> 1, rs = flat(it); N[p]++; const I = byIdea[id] = byIdea[id] || { n: 0, s: names.map(() => 0), a: {} }; I.n++; const k = it.answer.join(); I.a[k] = (I.a[k] || 0) + 1; names.forEach((nm, j) => { const a = DULL[nm](it, rs).slice(0, wantN(it)); if (a.every(Number.isFinite) && P.judge(it, a).right) { S[j][p]++; I.s[j]++; } }); }
  table(['player', ...pairs.map(p => `${p}-${p + 1}`)], names.map((nm, j) => [nm, ...pairs.map((_, p) => Math.round(100 * S[j][p] / N[p]))]));
  console.log('\nper idea: best such player, most frequent answer'); for (const id in byIdea) { const I = byIdea[id], j = I.s.indexOf(Math.max(...I.s)), a = Object.entries(I.a).sort((x, y) => y[1] - x[1]); console.log(id.padEnd(11), names[j].padEnd(20), String(Math.round(100 * I.s[j] / I.n)).padStart(3) + ' %   ', a.slice(0, 3).map(([k, v]) => `${k}: ${Math.round(100 * v / I.n)} %`).join('  ')); }
}
/* "Takes 4 away" from 1: the box gives 0 and never says that nothing goes below. How often does a player meet it? */
if (part === 'below') {
  const rows = []; for (const i of P.ideas) { let n = 0, canTest = 0, shown = 0, asked = 0; for (let l = i.lv[0]; l <= i.lv[1]; l++) for (const it of items(i.id, l, +arg('n', 100))) { const d = it.data, ks = [...d.short.matchAll(/takes (\d+) away|[−-](\d+)/g)].map(m => +(m[1] || m[2])); n++; if (!ks.length) continue; const k = Math.max(...ks);
    const zero = (x) => x < k; if (d.pad.some(zero)) canTest++; if (flat(it).some(r => r.out === 0 && r.x < k)) shown++; if (qs(it).some((q, j) => it.answer[j] === 0 && q[0] < k)) asked++; } if (canTest) rows.push([i.id, n, canTest, shown, asked]); }
  table(['idea', 'n', 'testable', 'shown', 'asked'], rows);
}

/* Is there a puzzle that no tests can settle? For every puzzle that my planned tests leave open: copied patterns, then many random lines. */
if (part === 'open') {
  const T = {}, L = []; for (const [id, l, n] of jobs()) for (const it of items(id, l, n)) { const t = T[id] = T[id] || { n: 0, open: 0 }; t.n++; const good = v => v === 'clear' || v === 'close'; if (good(verdict(it, playBest(it)).v)) continue;
    let w = P.start(it), k = 0; const r = TR.rng('o'); while (seen(it, w).left) { const c = CHOOSE['same pattern'](it, w, r, k++); const nw = feed(it, w, c); if (nw.fed.length === w.fed.length) break; w = nw; } if (good(verdict(it, seen(it, w).segs).v)) continue;
    if (lines(it, +arg('tries', 300)).first) continue; t.open++; const g = playBest(it); L.push(show(it, g, verdict(it, g))); }
  for (const id in T) console.log(id.padEnd(11), T[id].open, 'of', T[id].n); L.slice(0, +arg('show', 12)).forEach(x => console.log('  ' + x.slice(0, 520)));
}
/* The Daily Machine: as many tests as fit, a wrong call costs a cross. Four testers call as soon as their guess survived `calm` tests in a row. */
if (part === 'daily') {
  const ways = ['counts up', 'low, high, middle', 'any', 'like the question', 'planned'], out = {}, hard = [];
  TR.dailyDays.forEach((day, n) => day.forEach((q, j) => { const it = Object.assign(TR.remake(q), { daily: true }), k = (j + 1) + ' ' + it.idea, o = out[k] = out[k] || { n: 0, full: 0, ways: ways.map(() => ({ first: 0, tests: 0, cross: 0, never: 0 })) }; o.n++;
    ways.forEach((nm, i) => { const r = TR.rng('d' + q + nm); let w = P.start(it), cross = 0, still = 0, was = null, t = 0, ok = false, dead = 0; const wrong = new Set();
      while (seen(it, w).left > 0 && t < 20) { let f = CHOOSE[nm](it, w, r, t); if (!f) break; let nw = feed(it, w, f); if (nw.fed.filter(x => x !== 'r').length === w.fed.filter(x => x !== 'r').length) { f = pickAny(it, w, r); if (!f) break; nw = feed(it, w, f); if (nw.fed.length === w.fed.length && ++dead > 5) break; } w = nw; t++;
        const g = guess(it, w, r), s = JSON.stringify(g); still = s === was ? still + 1 : 0; was = s; if (g && still >= 1 && !wrong.has(s)) { if (P.judge(it, g).right) { ok = true; break; } cross++; wrong.add(s); still = 0; } }
      if (!ok) { const g = guess(it, w, r); if (g && P.judge(it, g).right) ok = true; }
      const c = o.ways[i]; if (ok) { c.tests += t; c.cross += cross; if (!cross) c.first++; } else { c.never++; if (hard.length < 12) hard.push(`day ${n + 1} box ${j + 1} ${nm}: ` + show(it, seen(it, w).segs, verdict(it, seen(it, w).segs))); } });
  }));
  console.log('box, idea     n   per tester: solved without a cross % / tests / crosses / not solved'); console.log(' '.repeat(18) + ways.map(w => w.padEnd(22)).join('')); for (const k of Object.keys(out).sort()) { const o = out[k]; console.log(k.padEnd(12), String(o.n).padStart(3), '  ' + o.ways.map(c => { const s = o.n - c.never || 1; return `${Math.round(100 * c.first / o.n)} / ${(c.tests / s).toFixed(1)} / ${(c.cross / s).toFixed(1)} / ${c.never}`.padEnd(22); }).join('')); }
  hard.forEach(h => console.log('  ' + h.slice(0, 600)));
}
/* The run: wrong answers of people who tested in their own way. What the box "gave" must stand on the tape, the run must stop at the first run that differs. */
if (part === 'run') {
  let k = 0, bad = 0, odd = 0, mine = 0, lost = 0; const lostEx = [], ends = {}, plain = s => s.replace(/<svg.*?<\/svg>/gs, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim(), r = TR.rng('run'), oddest = {};
  for (const [id, l, n] of jobs()) for (const it of items(id, l, Math.min(n, +arg('n', 20)))) { let w = P.start(it); for (let i = 0; i < 2 && seen(it, w).left; i++) w = feed(it, w, pickAny(it, w, r)); const tape = seen(it, w).segs.flat(); const A = [guess(it, w, r), it.trap && it.trap.answer, it.answer.map((v, j) => j ? v : it.data.kind === 'lamp' || it.data.kind === 'beat' ? 1 - v : it.data.kind === 'abc' ? (v + 1) % 3 : v + 1)];
    for (const [j, a] of A.entries()) { if (!a || P.judge(it, a).right) continue; const full = Object.assign({}, w, { mode: 'ask', a }), q = P.run(it, a, full); k++; ends[q.end] = (ends[q.end] || 0) + 1; if (!j) { mine++; if (q.end === 'none' || (q.end === 'breaks' && q.steps.at(-1).at !== 'more')) { lost++; if (lostEx.length < 8) lostEx.push(`${it.recipe} ${q.end}: "${q.say}" ` + show(it, seen(it, w).segs, verdict(it, seen(it, w).segs)).slice(0, 330)); } } const cols = q.steps.filter(s => /^t\d+$/.test(s.at) || s.at === 'more'); let why = null;
      if (q.end === 'breaks') { if (cols.at(-1).ok || cols.slice(0, -1).some(s => !s.ok)) why = 'stops at the wrong place'; const m = /gives (\d+).*gave (\d+)/.exec(q.say); if (m && +m[2] !== tape[cols.length - 1].out) why = 'the box did not give that'; if (q.steps.filter(s => s.at === 'more').length > 1) why = 'two more tests'; }
      if (q.end !== 'none') { const c = q.steps.find(s => s.at === 'cap'); if (j === 2 && c) { odd++; const t = plain(c.show); oddest[id] = oddest[id] || `${a.join()} for ${it.answer.join()}: ${t}`; } }
      if (why && bad++ < 8) console.log(why, it.recipe, a, q.end, q.say); } }
  console.log(`answers from a rule that fits every run on the tape: ${mine}; the app says it breaks an old run, or knows no such machine: ${lost}`); lostEx.forEach(e => console.log('   ' + e)); console.log(`${k} wrong answers played, ${bad} complaints`, JSON.stringify(ends), `\na slip (one number off) got a machine ${odd} times, for example:`); Object.entries(oddest).slice(0, 14).forEach(e => console.log('   ' + e.join(' | ')));
}
