/* Second check of Read the rival. Shares no code with the app: it reads the record as a screen reader says it and holds libraries of habits against it that other people wrote.
   ONE: the 550 habits of whoever wrote the list of ideas (scratch/build/idea-check-fill/rival_lib1.py), TWO: the 684 habits of the reviewer of the contract (rival_lib2.py), both carried over line by line.
   MORE: habits written for this check that neither has: they look further back, or at what he says. A record passes if every habit that fits it loses both rounds to the app's answer and no other pair of signs does that.
   Then every sentence of a run is checked: who believes what, in which round that breaks, and what he played there.
     node checkers/rival.mjs [--n 60] [--ideas a,b] [--sealed] [--spoil]     --spoil changes one of his signs behind the place's back */
import { run, started } from './cli.mjs';
const SIG = ['R', 'P', 'S'], WORD = { rock: 'R', paper: 'P', scissors: 'S' }, beat = { R: 'P', P: 'S', S: 'R' }, lose = { P: 'R', S: 'P', R: 'S' }, turn = (s, k) => SIG[(SIG.indexOf(s) + k) % 3], range = n => Array.from({ length: n }, (_, i) => i), same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const res = (me, it) => beat[it] === me ? 'y' : beat[me] === it ? 'r' : '=';      // y: you won, r: the rival won
const NUM = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen'], product = (l, n) => n ? product(l, n - 1).flatMap(x => l.map(y => x.concat([y]))) : [[]];

/* ---------- library ONE: h(t, me, it) → sign or null ---------- */
const ACT = ['own', 'you'].flatMap(w => [0, 1, 2].map(k => [w, k])), act = (a, me, it, t) => turn(a[0] === 'own' ? it[t - 1] : me[t - 1], a[1]);
const most = l => { const c = SIG.map(s => l.filter(x => x === s).length), m = Math.max(...c); return l.slice().reverse().find(x => c[SIG.indexOf(x)] === m); };
export const ONE = [], put1 = (name, h) => ONE.push([name, h]);
for (const p of [1, 2, 3, 4]) for (const pat of product(SIG, p)) if (!range(p - 1).map(i => i + 1).some(d => p % d === 0 && pat.every((x, i) => x === pat[i % d]))) put1('the row ' + pat.join(''), t => pat[t % p]);
for (const k of [0, 1, 2]) { put1('you+' + k, (t, me) => t ? turn(me[t - 1], k) : null); put1('you2+' + k, (t, me) => t > 1 ? turn(me[t - 2], k) : null); put1('tally+' + k, (t, me) => t ? turn(most(me.slice(0, t)), k) : null); put1('owntally+' + k, (t, me, it) => t ? turn(most(it.slice(0, t)), k) : null); }
for (const [aw, ad, al] of product(ACT, 3)) if (ad[0] !== 'own') put1(`after a win ${aw.join('+')}, draw ${ad.join('+')}, loss ${al.join('+')}`, (t, me, it) => { if (!t) return null; const r = res(me[t - 1], it[t - 1]); return act(r === 'r' ? aw : r === '=' ? ad : al, me, it, t); });
for (const [a, l, b] of product(ACT, 3)) if (!(same(a, l) && same(l, b))) put1(`ahead ${a.join('+')}, level ${l.join('+')}, behind ${b.join('+')}`, (t, me, it) => { if (!t) return null; const d = range(t).reduce((s, i) => s + { r: 1, y: -1, '=': 0 }[res(me[i], it[i])], 0); return act(d > 0 ? a : d ? b : l, me, it, t); });
for (const [a, b] of product(ACT, 2)) if (!same(a, b)) put1(`you repeated ${a.join('+')}, you changed ${b.join('+')}`, (t, me, it) => t < 2 ? null : act(me[t - 1] === me[t - 2] ? a : b, me, it, t));
{ const base = SIG.map(s => ['fix', s]).concat([['wheel', 1], ['wheel', 2]], [0, 1, 2].map(k => ['you', k])), one = (b, t, me, it) => b[0] === 'fix' ? b[1] : b[0] === 'wheel' ? t > 1 ? turn(it[t - 2], b[1]) : null : t ? turn(me[t - 1], b[1]) : null; for (const [a, b] of product(base, 2)) if (!same(a, b) || a[0] === 'wheel') put1(`turns: ${a.join('')} / ${b.join('')}`, (t, me, it) => one(t % 2 ? b : a, t, me, it)); }
for (const c of [0, 1, 2]) for (const x of SIG) for (const k of [0, 1, 2]) put1(`every third round (${c}) ${x}, else you+${k}`, (t, me) => t % 3 === c ? x : t ? turn(me[t - 1], k) : null);

/* ---------- library TWO: f(y, r, i) → sign or null ---------- */
const PR = { 'keeps its sign': (y, r, i) => i ? r[i - 1] : null, 'takes what beats its own last sign': (y, r, i) => i ? beat[r[i - 1]] : null, 'takes what loses to its own last sign': (y, r, i) => i ? lose[r[i - 1]] : null, 'copies your last sign': (y, r, i) => i ? y[i - 1] : null, 'takes what beats your last sign': (y, r, i) => i ? beat[y[i - 1]] : null, 'takes what loses to your last sign': (y, r, i) => i ? lose[y[i - 1]] : null }, prs = Object.entries(PR);
export const TWO = [], put2 = (name, f) => TWO.push([name, f]);
for (const s of SIG) put2('always ' + s, () => s); for (const n of [2, 3, 4]) for (const row of product(SIG, n)) if (new Set(row).size > 1 && !(n === 4 && row[0] === row[2] && row[1] === row[3])) put2(`the row ${row.join('')} again and again`, (y, r, i) => row[i % n]);
for (const [k, f] of prs) put2('it ' + k, f); put2('it copies your sign of two rounds ago', (y, r, i) => i > 1 ? y[i - 2] : null); put2('it beats your sign of two rounds ago', (y, r, i) => i > 1 ? beat[y[i - 2]] : null); put2('it loses to your sign of two rounds ago', (y, r, i) => i > 1 ? lose[y[i - 2]] : null);
for (const [[a, fa], [b, fb], [c, fc]] of product(prs, 3)) if (!(a === b && b === c)) put2(`after a win it ${a}, after a draw it ${b}, after a loss it ${c}`, (y, r, i) => { if (!i) return null; const o = res(y[i - 1], r[i - 1]); return (o === 'r' ? fa : o === '=' ? fb : fc)(y, r, i); });
for (const [[a, fa], [b, fb]] of product(prs, 2)) if (a !== b) {
  put2(`if you repeated it ${a}, if you changed it ${b}`, (y, r, i) => i < 2 ? null : (y[i - 1] === y[i - 2] ? fa : fb)(y, r, i));
  for (const lvl of ['ahead', 'ahead or level']) put2(`while it is ${lvl} it ${a}, otherwise it ${b}`, (y, r, i) => { if (!i) return null; const sc = range(i).reduce((s, j) => s + { r: 1, y: -1, '=': 0 }[res(y[j], r[j])], 0); return (sc > 0 || (!sc && lvl === 'ahead or level') ? fa : fb)(y, r, i); });
  put2(`two take turns: one ${a}, the other ${b}`, (y, r, i) => (i % 2 ? fb : fa)(y, r, i));
}
for (const k of [2, 3, 4]) for (const off of range(k)) for (const s of SIG) for (const [a, fa] of prs) put2(`every ${k}th round from ${off + 1} on ${s}, in between it ${a}`, (y, r, i) => i % k === off ? s : fa(y, r, i));
for (const [d, dn] of [[beat, 'forwards'], [lose, 'backwards']]) for (const s0 of SIG) for (const par of [0, 1]) for (const [b, fb] of prs) put2(`two take turns: one goes round the wheel ${dn} from ${s0} (${par}), the other ${b}`, (y, r, i) => { if (i % 2 !== par) return fb(y, r, i); let x = s0; for (let k = 0; k < i >> 1; k++) x = d[x]; return x; });
for (const [nm, g] of [['beats', s => beat[s]], ['copies', s => s], ['loses to', s => lose[s]]]) for (const tie of ['later', 'earlier']) put2(`it ${nm} the sign you played most (level: the ${tie} one)`, (y, r, i) => { if (!i) return null; const c = Object.fromEntries(SIG.map(s => [s, y.slice(0, i).filter(x => x === s).length])), m = Math.max(...Object.values(c)), top = SIG.filter(s => c[s] === m), at = s => y.slice(0, i).lastIndexOf(s); top.sort((p, q) => tie === 'later' ? at(q) - at(p) : at(p) - at(q)); return g(top[0]); });

/* ---------- MORE: written for this check. m: the words, one for every round, or nothing ---------- */
export const MORE = [], put3 = (name, f) => MORE.push([name, f]);
const before = (l, i) => l.slice(0, i), gone = (ls, i) => { const l = SIG.map(s => [Math.max(...ls.map(x => before(x, i).lastIndexOf(s))), s]).sort((a, b) => a[0] - b[0]); return l[0][0] < 0 ? null : l[0][1]; };
for (const k of [0, 1, 2]) {
  put3(`what you played last time after this sign, +${k}`, (y, r, i) => { if (i < 2) return null; for (let j = i - 2; j >= 0; j--) if (y[j] === y[i - 1]) return turn(y[j + 1], k); return null; });
  put3(`what you played last time after this sign of his, +${k}`, (y, r, i) => { if (i < 2) return null; for (let j = i - 2; j >= 0; j--) if (r[j] === r[i - 1]) return turn(y[j + 1], k); return null; });
  put3(`your last step once more, +${k}`, (y, r, i) => i < 2 ? null : turn(y[i - 1], SIG.indexOf(y[i - 1]) - SIG.indexOf(y[i - 2]) + 3 + k)); put3(`the sign you haven’t shown for longest, +${k}`, (y, r, i) => { const s = gone([y], i); return s && turn(s, k); });
  put3(`his sign of two rounds ago, +${k}`, (y, r, i) => i < 2 ? null : turn(r[i - 2], k)); put3(`the sign you last won with, +${k}`, (y, r, i) => { for (let j = i - 1; j >= 0; j--) if (res(y[j], r[j]) === 'y') return turn(y[j], k); return null; }); put3(`the sign he last won with, +${k}`, (y, r, i) => { for (let j = i - 1; j >= 0; j--) if (res(y[j], r[j]) === 'r') return turn(r[j], k); return null; });
}
put3('the sign nobody has shown for longest', (y, r, i) => gone([y, r], i)); put3('the sign he hasn’t shown for longest', (y, r, i) => gone([r], i)); put3('what he played last time after this sign of yours', (y, r, i) => { if (i < 2) return null; for (let j = i - 2; j >= 0; j--) if (y[j] === y[i - 1]) return r[j + 1]; return null; });
for (const k of [1, 2]) { put3(`stays, and after two losses in a row +${k}`, (y, r, i) => !i ? null : i > 1 && r[i - 1] === r[i - 2] && res(y[i - 1], r[i - 1]) === 'y' && res(y[i - 2], r[i - 2]) === 'y' ? turn(r[i - 1], k) : r[i - 1]); put3(`stays, and after two rounds without a win +${k}`, (y, r, i) => !i ? null : i > 1 && r[i - 1] === r[i - 2] && res(y[i - 1], r[i - 1]) !== 'r' && res(y[i - 2], r[i - 2]) !== 'r' ? turn(r[i - 1], k) : r[i - 1]); put3(`changes after every second round, +${k}`, (y, r, i) => !i ? null : i % 2 ? r[i - 1] : turn(r[i - 1], k)); }
/** Habits that listen to what he says: always, by how the last round went, by whether you repeated, by the score, every second round (these three are `heavy`: too much for the lower heights). */
export const TALK = [], word = k => (y, r, i, m) => turn(m[i], k), tell = (name, f, heavy) => TALK.push([name, f, heavy]); for (const k of [0, 1, 2]) tell('his word +' + k, word(k));
{ const all = [0, 1, 2].map(k => [`his word +${k}`, word(k)]).concat(prs), pick = (l, f) => l.filter(x => x.some(y => /word/.test(y[0])) && new Set(x.map(y => y[0])).size > 1).forEach(f); pick(product(all, 3), ([a, b, c]) => tell(`after a win ${a[0]}, a draw ${b[0]}, a loss ${c[0]}`, (y, r, i, m) => { if (!i) return null; const o = res(y[i - 1], r[i - 1]); return (o === 'r' ? a : o === '=' ? b : c)[1](y, r, i, m); }));
  pick(product(all, 2), ([a, b]) => { tell(`you repeated: ${a[0]}, you changed: ${b[0]}`, (y, r, i, m) => i < 2 ? null : (y[i - 1] === y[i - 2] ? a : b)[1](y, r, i, m), true); tell(`every second round ${a[0]}, in between ${b[0]}`, (y, r, i, m) => (i % 2 ? b : a)[1](y, r, i, m), true); tell(`ahead ${a[0]}, otherwise ${b[0]}`, (y, r, i, m) => { if (!i) return null; return (range(i).reduce((s, j) => s + { r: 1, y: -1, '=': 0 }[res(y[j], r[j])], 0) > 0 ? a : b)[1](y, r, i, m); }, true); }); }
/** For each sign (his word, your last, his last) one fixed answer, all three of them seen. */
const table = (key, name) => R => { const T = {}; for (let i = 0; i < R.y.length; i++) { const k = key(R, i); if (!k) continue; if (T[k] && T[k] !== R.r[i]) return []; T[k] = R.r[i]; } return SIG.some(s => !T[s]) ? [] : [[name, (y, r, i, m) => T[key({ y, r, m }, i)] || null]]; }, TABLES = [table((R, i) => i ? R.y[i - 1] : null, 'one answer for each of your signs'), table((R, i) => i ? R.r[i - 1] : null, 'one answer for each of his signs')], TABLE = table((R, i) => R.m[i], 'one answer for each of his words');

/* ---------- habits held against a record { y, r, m } ---------- */
const says = (f, R, i) => f(R.y, R.r, i, R.m), said = (f, R) => range(R.y.length).filter(i => says(f, R, i)).length, holds = (f, R) => range(R.y.length).every(i => { const x = says(f, R, i); return !x || x === R.r[i]; });
/** The two signs he would play against this pair, if this is his habit. */
export const against = (f, R, pair) => { const y = R.y.slice(), r = R.r.slice(); return pair.map(p => { const x = f(y, r, y.length, R.m); y.push(p); r.push(x || 'R'); return x; }); };
const turned = l => l.map(([n, h]) => [n, (y, r, i) => h(i, y, r)]), LIB1 = turned(ONE), PAIRS = product(SIG, 2);
export function fitting(R) { const n = R.y.length, few = (l, k) => l.filter(([, f]) => holds(f, R) && said(f, R) >= k); return { one: few(LIB1, Math.min(3, n - 1)), two: few(TWO, Math.max(2, n - 2)), more: few(MORE, Math.min(4, n - 2)).concat(TABLES.flatMap(t => t(R))), talk: R.m.length ? few(TALK, Math.max(2, n - 2)).concat(TABLE(R)) : [] }; }
const wins = (f, R, p) => against(f, R, p).every((x, k) => x && res(p[k], x) === 'y');

/* ---------- the screen ---------- */
export function screen(P, it, w) {
  const t = P.words(it, w || P.start(it)), read = s => { const l = [...s.matchAll(/Round (\d+): (?:he said (\w+), )?you (\w+), he (\w+), (you won|he won|a draw)\./g)]; l.forEach((m, i) => { if (+m[1] !== i + 1 || { y: 'you won', r: 'he won', '=': 'a draw' }[res(WORD[m[3]], WORD[m[4]])] !== m[5]) throw new Error('the words are wrong in round ' + m[1]); }); return { y: l.map(m => WORD[m[3]]), r: l.map(m => WORD[m[4]]), m: l.filter(m => m[2]).map(m => WORD[m[2]]) }; };
  if (/After your/.test(t)) return { odds: Object.fromEntries([...t.matchAll(/After your (\w+) he played ([^.]+)\./g)].map(m => [WORD[m[1]], m[2].split(', ').map(x => /^(\w+) (once|twice|(\w+) times)$/.exec(x)).map(x => [WORD[x[1]], x[2] === 'once' ? 1 : x[2] === 'twice' ? 2 : NUM.indexOf(x[3])])])), last: WORD[/Your last sign was (\w+)/.exec(t)[1]] };
  const parts = /Table B\./.test(t) ? t.split('Table B.') : [t], tables = parts.map(read), next = /For the next two rounds he says (\w+), then (\w+)\./.exec(t), no = /You have no (\w+) left\./.exec(t); if (next) tables[0].m.push(WORD[next[1]], WORD[next[2]]); return { tables, no: no && WORD[no[1]] };
}

/* ---------- a habit as the run words it ---------- */
const CLAIM = [[/^He loves (\w+)$/, m => () => WORD[m[1]]], [/^He always plays the same again$/, () => PR['keeps its sign']], [/^He goes round: rock, paper, scissors$/, () => PR['takes what beats its own last sign']], [/^He goes round: rock, scissors, paper$/, () => PR['takes what loses to its own last sign']], [/^He copies you$/, () => PR['copies your last sign']], [/^He beats your last sign$/, () => PR['takes what beats your last sign']], [/^He plays what your last sign beats$/, () => PR['takes what loses to your last sign']],
  [/^He copies you two rounds late$/, () => (y, r, i) => i > 1 ? y[i - 2] : null], [/^He beats your sign from two rounds ago$/, () => (y, r, i) => i > 1 ? beat[y[i - 2]] : null], [/^He plays what he says$/, () => word(0)], [/^He plays what beats his word$/, () => word(1)], [/^He beats whoever believes him$/, () => word(2)],
  [/^He keeps his sign until it loses$/, () => (y, r, i) => !i ? null : res(y[i - 1], r[i - 1]) === 'y' ? beat[y[i - 1]] : r[i - 1]], [/^While he leads, he changes nothing$/, () => (y, r, i) => !i ? null : range(i).reduce((s, j) => s + { r: 1, y: -1, '=': 0 }[res(y[j], r[j])], 0) > 0 ? r[i - 1] : beat[y[i - 1]]]];
export const claim = s => { for (const [re, f] of CLAIM) { const m = re.exec(s); if (m) return f(m); } return null; };
const letters = p => p.slice(0, 2).map(x => SIG[x]);

/* ---------- the check ---------- */
/** One puzzle: what is wrong with it. count: what survived, for the tables of the test. */
export function check(TR, it, o = {}) {
  const P = TR.places.rival, out = [], S = screen(P, it), a = it.answer[0], own = letters(a), trap = it.trap && it.trap.answer[0], right = p => P.judge(it, [p]).right, idx = p => p.map(x => SIG.indexOf(x));
  if (S.odds) {
    const share = (row, s) => { const n = Object.fromEntries(S.odds[row]), all = Object.values(n).reduce((x, y) => x + y, 0); return [(n[lose[s]] || 0), all]; }, val = p => { const [a1, n1] = share(S.last, p[0]), [a2, n2] = share(p[0], p[1]); return a1 / n1 + a2 / n2; }, l = PAIRS.map(p => [val(p), p]).sort((x, y) => y[0] - x[0]);
    if (l[0][1].join() !== own.join()) out.push(`the best pair is ${l[0][1].join(' ')}, the place says ${own.join(' ')}`); if (l[0][0] - l[1][0] < 0.2) out.push('the best pair is hardly better than the next'); for (const p of PAIRS) if (right(idx(p)) !== (p.join() === own.join())) out.push('the judge is wrong about ' + p.join(' ')); if (new Set(SIG.map(s => share(S.last, s)[0])).size > 1) out.push('the first round isn’t level');
    for (const p of PAIRS) { const r = P.run(it, [idx(p)]), s = r.say, m = /^(?:After your (\w+) (?:he played|it was) (\w+) (\w+) times in (\w+)|(\w+) in (\w+)\. After your (\w+) it was (\w+) in (\w+))\.$/.exec(s), n = x => NUM.indexOf(x.toLowerCase()), ok = m && (m[1] ? same(share(WORD[m[1]], beat[WORD[m[2]]]), [n(m[3]), n(m[4])]) : same(share(p[0], p[1]), [n(m[5]), n(m[6])]) && same(share(WORD[m[7]], beat[SIG.find(z => share(WORD[m[7]], beat[z])[0] === n(m[8]))]), [n(m[8]), n(m[9])])); if (!ok) out.push('not true: ' + s); if ((r.end === 'right') !== (p.join() === own.join())) out.push('the run ends as ' + r.end); }
    return out;
  }
  const table = a[2] || 0, R = S.tables[table], F = fitting(R); if (it.idea === 'says') F.talk = F.talk.filter(x => !x[2]);      // his word in one case and something else in the other is heavier than his habit
  const all = [...F.one, ...F.two, ...F.more, ...F.talk], lib = [...F.one, ...F.two]; if (o.count) o.count(F, R);
  if (S.no) {
    const two = PAIRS.filter(p => !p.includes(S.no)), score = (f, p) => against(f, R, p).map((x, k) => x ? res(p[k], x) : '?'), worth = v => v.reduce((s, x) => s + { y: 10, r: -1, '=': 0, '?': NaN }[x], 0); if (!all.length) out.push('no habit fits'); if (!it.ask.startsWith(`Your ${Object.keys(WORD).find(w => WORD[w] === S.no)} `)) out.push('the question names another sign');
    for (const [name, f] of all) { const v = two.map(p => worth(score(f, p))), win = two.filter((p, i) => v[i] >= 9); if (win.length !== 1 || win[0].join() !== own.join() || v.some(x => x > 11 || x !== x)) { out.push(`by “${name}” ${win.map(p => p.join('')).join(' and ') || 'nothing'} wins a round`); break; } }
    for (const p of PAIRS) if (right(idx(p)) !== (p.join() === own.join())) out.push('the judge is wrong about ' + p.join(' '));
    for (const p of two) if (all.length) { const v = score(all[0][1], p), r = P.run(it, [idx(p)]), W = { y: 'win', r: 'loss', '=': 'draw' }; if (p.join() === own.join()) { if (r.end !== 'right' || r.say !== (v[0] === 'r' ? 'The first round given away, the second one won.' : 'A draw first, and the second round is yours.')) out.push('not true: ' + r.say); } else { if (r.say !== `${v[0] === v[1] ? { r: 'Two losses', '=': 'Two draws' }[v[0]] : `A ${W[v[0]]}, then a ${W[v[1]]}`}. Not one round won.`) out.push(`not true: ${r.say} (${v.join('')})`); const n = PAIRS.filter(x => P.judge(it, [idx(p), idx(x)]).right).length; if (n !== 1) out.push(`after ${p.join(' ')} ${n} pairs are best in the second game`); } }
    return out.concat(why(it, all, R, own));
  }
  if (it.idea === '_controls') return out;      // four rounds of rock and a guide: it only shows how the screen works
  const sure = l => PAIRS.filter(p => l.every(([, f]) => wins(f, R, p))); if (!all.length) out.push('no habit fits');
  for (const [n, l] of [['ONE', F.one], ['TWO', F.two], ['MORE', F.more], ['TALK', F.talk]]) if (l.length) { const s = sure(l); if (s.length !== 1 || s[0].join() !== own.join()) { const x = l.find(([, f]) => !wins(f, R, own)); out.push(`library ${n}: ${s.length} sure pairs${x ? `, “${x[0]}” fits and says ${against(x[1], R, own).join('')}` : ''}`); } }
  if (S.tables.length > 1) { const X = S.tables[1 - table], G = fitting(X), l = [...G.one, ...G.two]; if (l.length < 20 || PAIRS.some(p => l.every(([, f]) => wins(f, X, p)))) out.push('the other table is sure as well'); if (trap && trap[2] === table) out.push('the quick answer sits at the right table'); }
  else { const lead = range(R.y.length).reduce((s, i) => s + { y: 1, r: -1, '=': 0 }[res(R.y[i], R.r[i])], 0), m = /(He is|You are) (?:(\w+) ahead|level)/.exec(it.ask); if (it.idea[0] !== '_' && (!m || (m[2] ? NUM.indexOf(m[2]) * (m[1] === 'He is' ? -1 : 1) : 0) !== lead)) out.push(`the question names another score: ${it.ask} (${lead})`); }
  /* every answer, its run and the game after it */
  for (const p of PAIRS) {
    const g = idx(p).concat(S.tables.length > 1 ? table : []), ok = p.join() === own.join(); if (right(g) !== ok) { out.push('the judge is wrong about ' + p.join(' ')); continue; } const r = P.run(it, [g]); if (ok) { if (r.end !== 'right') out.push('the right run ends as ' + r.end); continue; }
    if (r.end !== 'breaks') { out.push('a wrong run ends as ' + r.end); continue; } const m = /^“(.+)”\? In round (\d+) he played (\w+)\.$/.exec(r.say), n = /^He played (\w+)\. Nothing in the record says (\w+)\.$/.exec(r.say), Z = screen(P, it, r.work).tables[table]; Z.m = R.m.concat(Z.m.slice(R.m.length)); const t = Z.y.length - 2, q = res(Z.y[t], Z.r[t]) === 'y' ? 1 : 0;
    if (all.length && all[0][1] && !all.some(([, f]) => same(against(f, R, p).slice(0, q + 1), Z.r.slice(t, t + q + 1)))) out.push(`after ${p.join(' ')} he plays ${Z.r.slice(t).join(' ')}, and no habit that fits says that`);
    if (m) { const f = claim(m[1]), i = +m[2] - 1; if (!f) out.push('I don’t know this habit: ' + m[1]); else if (range(i).some(j => { const x = says(f, Z, j); return x && x !== Z.r[j]; }) || says(f, Z, i) === Z.r[i] || !says(f, Z, i) || WORD[m[3]] !== Z.r[i] || i >= t + q) out.push('not true: ' + r.say); else if (says(f, Z, t + q) !== lose[p[q]]) out.push(`${p.join(' ')} wasn’t laid for that habit: ${r.say}`); }
    else if (n) { if (WORD[n[1]] !== Z.r[t + q] || WORD[n[2]] !== lose[p[q]]) out.push('not true: ' + r.say); } else out.push('I don’t know this sentence: ' + r.say);
    const again = PAIRS.filter(x => P.judge(it, [g, idx(x).concat(S.tables.length > 1 ? table : [])]).right).length; if (again !== 1) out.push(`after ${p.join(' ')} ${again} pairs win the second game`);
  }
  return out.concat(S.tables.length > 1 ? [] : why(it, all, R, own));
}
/** "So paper comes, then rock." */
function why(it, all, R, own) { const m = /So (\w+) comes?, then (\w+)\.$/.exec(it.data.why) || /but then (\w+) comes?, and (\w+) wins?\.$/.exec(it.data.why); if (it.idea[0] === '_') return []; if (!m) return ['I don’t know this explanation: ' + it.data.why]; const x = /^So/.test(m[0]) ? [WORD[m[1]], WORD[m[2]]] : null; return all.every(([, f]) => { const z = against(f, R, own); return x ? same(z, x) : z[1] === WORD[m[1]] && own[1] === WORD[m[2]]; }) ? [] : ['the explanation isn’t true: ' + it.data.why]; }
if (started(import.meta.url)) run('rival', 'rival', check, { spoil: it => { const T = it.data.t ? it.data.t[it.answer[0][2]] : it.data; if (T.r) T.r[2] = (T.r[2] + 1) % 3; else { it.data.odds.rows.reverse(); } } });
