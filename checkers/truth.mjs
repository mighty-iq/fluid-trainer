/* Second check of Truth-tellers (truth). Shares no code with the app: it reads the English sentences that are on screen and tries every case.

   THE LANGUAGE. Every person is a liar or not. A person who never lies says only true sentences, a liar only false ones; a sign is true. "A would say: s" is true if
   A, asked about s, would say s: s is true and A never lies, or s is false and A lies. A case stands if every sentence fits its speaker.
   Someone is T or L if the same in all cases that stand, else "can't be known".

   node checkers/truth.mjs --part solve|readings|blind|taste|run [--n 100] [--show 5] */
import { load } from '../tests/load.mjs';
const TR = load(), P = TR.places.truth, arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1]; };
const NUM = { one: 1, two: 2, three: 3, four: 4, all: 4 }, THING = '(hat|glasses|scarf|bag)';

/** One sentence → a test of a case. c.lies(name), c.has(name, thing), c.n() = how many lie. `R` = the reading. */
export const parse = (t, me, R = {}) => {
  let m; const N = '([A-Z][a-z]+)', M = '([A-Z][a-z]+|I|me)', who = s => s === 'I' || s === 'me' ? me : s;
  t = t.trim();
  if ((m = new RegExp(`^${N} would say: “(.*)”$`).exec(t))) { const a = m[1], s = parse(m[2], a, R); return R.wouldPlain ? s : R.wouldOnce ? c => s(c) !== c.lies(a) : c => c.lies(a) ? !s(c) : s(c); }
  t = t.replace(/\.$/, '');
  if ((m = new RegExp(`^${N} lies$`).exec(t))) return c => c.lies(m[1]);
  if ((m = new RegExp(`^${N} never lies$`).exec(t))) return c => !c.lies(m[1]);
  if ((m = new RegExp(`^${N} has (?:a )?${THING}$`).exec(t))) return c => c.has(m[1], m[2]);
  if ((m = new RegExp(`^${N} has no ${THING}$`).exec(t))) return c => !c.has(m[1], m[2]);
  if ((m = new RegExp(`^${M} and ${M} both lie, or neither does$`).exec(t))) return c => c.lies(who(m[1])) === c.lies(who(m[2]));
  if ((m = new RegExp(`^${M} and ${M} both lie$`).exec(t))) return c => c.lies(who(m[1])) && c.lies(who(m[2]));
  if ((m = new RegExp(`^Either ${M} lies or ${M} (?:does|do), not both$`).exec(t))) return c => c.lies(who(m[1])) !== c.lies(who(m[2]));
  if ((m = new RegExp(`^Neither ${M} nor ${M} lies$`).exec(t))) return c => !c.lies(who(m[1])) && !c.lies(who(m[2]));
  if ((m = new RegExp(`^At least one of ${M} and ${M} lies$`).exec(t))) return c => c.lies(who(m[1])) || c.lies(who(m[2]));
  if ((m = /^(Exactly|At least) (\w+) of (?:us|these) (three|four) lies?$/.exec(t))) { const k = NUM[m[2]]; return m[1] === 'Exactly' ? c => c.n() === k : c => c.n() >= k; }
  if (/^One of us four lies, or three do$/.test(t)) return R.loose ? c => c.n() >= 1 : c => c.n() === 1 || c.n() === 3;
  if (/^Two of us four lie, or all four do$/.test(t)) return R.loose ? c => c.n() >= 2 : c => c.n() === 2 || c.n() === 4;
  if ((m = new RegExp(`^Every liar here (?:wears|has) (?:a )?${THING}$`).exec(t))) return c => c.all.every(p => (!c.lies(p) || c.has(p, m[1])) && (!R.signTurned || c.lies(p) || !c.has(p, m[1])));
  if ((m = new RegExp(`^Everyone here with (?:a )?${THING} lies$`).exec(t))) return c => c.all.every(p => (c.lies(p) || !c.has(p, m[1])) && (!R.signTurned || !c.lies(p) || c.has(p, m[1])));
  if (/^Exactly one or exactly three of us four lie$/.test(t)) return c => c.n() === 1 || c.n() === 3;
  if (/^Exactly two or all four of us lie$/.test(t)) return c => c.n() === 2 || c.n() === 4;
  if ((m = new RegExp(`^${N} has (no |a )?${THING} and (never lies|lies)$`).exec(t))) return c => c.has(m[1], m[3]) === (m[2] !== 'no ') && c.lies(m[1]) === (m[4] === 'lies');
  throw new Error('no such sentence: ' + t);
};
/** Reads the whole screen. */
export const read = item => {
  const w = P.words(item, P.start(item)), sign = (/^A sign, always true: (.*?\.) /.exec(w) || [])[1] || null, rest = sign ? w.slice(w.indexOf(sign) + sign.length + 1) : w, people = [];
  const re = /([A-Z][a-z]+)((?:, with (?:a )?(?:hat|glasses|scarf|bag)(?:(?:,| and) (?:a )?(?:hat|glasses|scarf|bag))*)?), says(?: (nothing)\.|: (.*?))(?= [A-Z][a-z]+(?:, with [a-z ,]*?)?, says|$)/g; let m;
  while ((m = re.exec(rest))) people.push({ name: m[1], has: [...m[2].matchAll(/hat|glasses|scarf|bag/g)].map(x => x[0]), says: m[3] ? null : m[4] });
  return { sign, people };
};
export const cases = (S, R = {}) => {
  const n = S.people.length, all = S.people.map(p => p.name), f = S.people.map(p => p.says && parse(p.says, p.name, R)), g = S.sign && !R.noSign && parse(S.sign, null, R), out = [];
  for (let b = 0; b < 1 << n; b++) { const L = i => !!(b >> i & 1), c = { all, lies: p => L(all.indexOf(p)), has: (p, t) => S.people[all.indexOf(p)].has.includes(t), n: () => { let k = 0; for (let i = 0; i < n; i++) k += L(i); return k; } };
    if (g && !g(c)) continue; if (R.someLie && !c.n()) continue; if (R.someTrue && c.n() === n) continue; if (R.twoLie && c.n() < 2) continue; if (R.twoTrue && n - c.n() < 2) continue;
    if (f.every((s, i) => !s || s(c) !== L(i))) out.push(all.map((_, i) => L(i) ? 'L' : 'T')); }
  return out; };
export const answer = cs => cs.length ? cs[0].map((v, i) => cs.every(c => c[i] === v) ? v : '?') : null;
const items = function* (n, ids) { for (const i of P.ideas) for (let l = i.lv[0]; l <= i.lv[1]; l++) for (let s = 1; s <= n; s++) { if (ids && !ids.split(',').includes(i.id)) continue; const it = TR.make('truth', i.id, l, 5000 + 17 * s); if (it) yield it; } };
const text = S => (S.sign ? `[${S.sign}] ` : '') + S.people.map(p => `${p.name}${p.has.length ? ' (' + p.has + ')' : ''}: ${p.says || '…'}`).join('  ');
const part = arg('part', process.argv[1] && process.argv[1].endsWith('truth.mjs') ? 'solve' : ''), n = +arg('n', 100);
const Q = a => a.map(v => v === '?' ? 'U' : v).join('');
export const norm = a => a && a.map(v => v === 'T' || v === 'L' ? v : '?');

if (part === 'solve') {
  let k = 0, bad = 0, none = 0, wrongJudge = 0; const row = {}, seen = {};
  for (const it of [...items(n, arg('ideas')), ...['other', 'controls'].map(x => TR.scripted('truth', x))]) { const S = read(it), cs = cases(S), a = answer(cs); k++; if (S.people.length !== it.data.people.length) throw new Error('can not read ' + it.recipe);
    const r = row[it.idea] = row[it.idea] || { n: 0, one: 0, some: 0, allU: 0, mix: {} }; r.n++; if (cs.length === 1) r.one++; if (a && a.includes('?')) r.some++; if (a && a.every(v => v === '?')) r.allU++;
    if (!a) { none++; console.log('no case stands: ' + it.recipe + ' ' + text(S)); continue; }
    if (JSON.stringify(a) !== JSON.stringify(norm(it.answer))) { bad++; if (bad < 10) console.log('other answer: ' + it.recipe, a.join(''), JSON.stringify(it.answer), text(S)); }
    const alt = it.answer.find(v => v !== 'T' && v !== 'L'), letters = ['T', 'L', alt || P.value(it, P.fill(it, it.answer)).find(v => v !== 'T' && v !== 'L') || 'U'];
    for (let q = 0; q < 3 ** a.length; q++) { const g = a.map((_, i) => letters[Math.floor(q / 3 ** i) % 3]); if (P.judge(it, g).right !== (JSON.stringify(norm(g)) === JSON.stringify(a))) wrongJudge++; }
    const key = text(S); seen[key] = (seen[key] || 0) + 1; }
  console.log(`${k} puzzles, other answer ${bad}, no case ${none}, judge wrong ${wrongJudge}, the same puzzle twice ${Object.values(seen).filter(v => v > 1).length}`);
  for (const id in row) { const r = row[id]; console.log(id.padEnd(9), String(r.n).padStart(4), `one case ${Math.round(100 * r.one / r.n)} %  somebody can't be known ${Math.round(100 * r.some / r.n)} %  nobody can ${r.allU}`); }
}
if (part === 'readings') {
  const READ = { 'at least one lies ("some … lie")': { someLie: 1 }, 'at least one never lies ("the others")': { someTrue: 1 }, 'both kinds are here': { someLie: 1, someTrue: 1 }, '"some" is two or more': { twoLie: 1 }, 'the sign read backwards too': { signTurned: 1 }, 'the sign overlooked': { noSign: 1 }, '"one of us lies" = at least one': { loose: 1 }, '"A would say s" taken as s': { wouldPlain: 1 } };
  for (const nm in READ) { let k = 0, other = 0, none = 0; const by = {}, ex = []; for (const it of items(n)) { const S = read(it), a = Q(answer(cases(S))), b = answer(cases(S, READ[nm])); k++; if (!b) { none++; continue; } if (Q(b) !== a) { other++; by[it.idea] = (by[it.idea] || 0) + 1; if (ex.length < +arg('show', 3)) ex.push(`${it.recipe} app ${a}, so read ${Q(b)}: ${text(S)}`); } }
    console.log(`${nm}: ${other} of ${k} another answer, ${none} no case left`, JSON.stringify(by)); ex.forEach(e => console.log('    ' + e)); }
}
if (part === 'blind') {
  const rnd = TR.rng('truth');
  const accused = S => S.people.map(p => S.people.some(q => q.says === p.name + ' lies.') ? 'L' : 'T');
  const first = (S, v) => { const o = S.people.map(() => null); o[0] = v; const idx = nm => S.people.findIndex(p => p.name === nm); for (let r = 0; r < 4; r++) S.people.forEach((p, i) => { if (!p.says) return; let m; if ((m = /^([A-Z][a-z]+) lies\.$/.exec(p.says))) { const j = idx(m[1]); if (o[i] && !o[j]) o[j] = o[i] === 'T' ? 'L' : 'T'; else if (o[j] && !o[i]) o[i] = o[j] === 'L' ? 'T' : 'L'; } if ((m = /^([A-Z][a-z]+) never lies\.$/.exec(p.says))) { const j = idx(m[1]); if (o[i] && !o[j]) o[j] = o[i]; else if (o[j] && !o[i]) o[i] = o[j]; } }); return o.map(x => x || 'T'); };
  const B = { 'all T': S => S.people.map(() => 'T'), 'all L': S => S.people.map(() => 'L'), 'any two ways': S => S.people.map(() => rnd() < 0.5 ? 'T' : 'L'), 'accused lie': accused, 'accused never lie': S => accused(S).map(v => v === 'T' ? 'L' : 'T'), 'who accuses lies': S => S.people.map(p => p.says && / lies\.$/.test(p.says) ? 'L' : 'T'), 'the long sentence lies': S => { const l = S.people.map(p => (p.says || '').length), m = Math.max(...l); return l.map(x => x === m ? 'L' : 'T'); }, 'the long sentence is true': S => { const l = S.people.map(p => (p.says || '').length), m = Math.max(...l); return l.map(x => x === m ? 'T' : 'L'); }, 'first is honest, go on': S => first(S, 'T'), 'first lies, go on': S => first(S, 'L'), 'first case that stands': S => cases(S)[0], 'last case that stands': S => cases(S).at(-1), 'silent: not known, else a case': S => { const c = cases(S)[0]; return S.people.map((p, i) => p.says ? c[i] : '?'); }, 'nobody knows': S => S.people.map(() => '?') };
  const names = Object.keys(B), sc = names.map(() => [0, 0, 0, 0, 0, 0]), N = [0, 0, 0, 0, 0, 0], ans = {};
  for (const it of items(n)) { const S = read(it), a = Q(answer(cases(S))), p = (it.level - 1) >> 1; N[p]++; const I = ans[it.idea] = ans[it.idea] || {}; I[a] = (I[a] || 0) + 1; names.forEach((nm, j) => { if (Q(B[nm](S)) === a) sc[j][p]++; }); }
  console.log('player'.padEnd(34) + ['1-2', '3-4', '5-6', '7-8', '9-10', '11-12'].map(x => x.padStart(7)).join('')); names.forEach((nm, j) => console.log(nm.padEnd(34) + sc[j].map((v, p) => String(Math.round(100 * v / N[p])).padStart(7)).join('')));
  for (const id in ans) { const t = Object.values(ans[id]).reduce((x, y) => x + y); console.log(id.padEnd(9), Object.entries(ans[id]).sort((x, y) => y[1] - x[1]).slice(0, 5).map(([k, v]) => `${k} ${Math.round(100 * v / t)} %`).join('  ')); }
}
/* The run: for every wrong set of marks, does it stop at the first sentence that can't have been said, does it say so rightly, does it play a second way only if the marks fit? */
if (part === 'run') {
  let k = 0, bad = 0; const ends = {}; const tell = (it, g, r, why) => { if (bad++ < 5) console.log(why, it.recipe, g.join(''), r.end, r.say); };
  for (const it of items(+arg('n', 20))) { const S = read(it), cs = cases(S), a = answer(cs), U = P.value(it, P.fill(it, a.map(v => v))).length ? (it.answer.find(v => v !== 'T' && v !== 'L') || '?') : '?', all = S.people.map(p => p.name);
    for (let q = 0; q < 3 ** a.length; q++) { const g = a.map((_, j) => ['T', 'L', '?'][Math.floor(q / 3 ** j) % 3]); if (g.join() === a.join()) continue; const m = g.map(v => v === '?' ? U : v), r = P.run(it, m, P.fill(it, m)); k++; ends[r.end] = (ends[r.end] || 0) + 1;
      if (r.end === 'right') tell(it, g, r, 'called right:'); if (g.includes('?')) { if (r.end === 'breaks' && cs.some(c => c.every((v, j) => g[j] === '?' || g[j] === v))) tell(it, g, r, 'breaks, but it could be:'); continue; }
      const c = { all, lies: p => g[all.indexOf(p)] === 'L', has: (p, t) => S.people[all.indexOf(p)].has.includes(t), n: () => g.filter(v => v === 'L').length }, sign = !S.sign || parse(S.sign, null)(c), at = !sign ? 'sign' : 'p' + S.people.findIndex((p, i) => p.says && parse(p.says, p.name)(c) !== (g[i] === 'T')), fit = at === 'p-1', last = r.steps.at(-1);
      if (fit !== (r.end === 'heavier')) tell(it, g, r, 'wrong end:'); if (!fit && (last.at !== at || last.ok)) tell(it, g, r, `stops at ${last.at}, not at ${at}:`);
      if (!fit && at !== 'sign' && !new RegExp(`^${S.people[+at.slice(1)].name} ${g[+at.slice(1)] === 'T' ? 'never lies, you say. But this sentence is false' : 'lies, you say. But this sentence is true'}\\.$`).test(r.say)) tell(it, g, r, 'says something else:'); } }
  console.log(`${k} wrong marks played, ${bad} complaints`, JSON.stringify(ends));
}
