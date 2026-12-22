/* Second program for "Teach the sorter" (teach). Written from the words on the screen; shares no code with the engine.

   A card is one to four equal figures: shape, filling, size, number. The Sorter's language, taken from the sentences it says:
     one look      "Squares go in." | "Anything but squares goes in."
     two looks     "Full circles go in." | "Anything but big pairs goes in." | "Big ones go in, and so do full ones." | "Squares must be medium. Others go in." | "Single ones or striped ones go in, never both."
     a comparison  "As many figures as corners: it goes in."
   "It believes the simplest rule that fits; if two are as simple, it picks the wrong one": the hand-in succeeds if no rule as simple as the simplest that fits sorts the cards of the pocket differently.
   The "?" text says: simple rules first, in the order you meet them: one look, "anything but", two looks together, and so on. Read as a player reads it that is ORDER.stated: the order in which the levels bring the
   sentences. Three of them come in the same last level (as many as corners, must be, never both), so the text does not say which of those is simpler: a hand-in where that decides is counted as "left open", not as agreement.
   Other ideas of "simple" are a switch (`--order`): looks = only the number of looks counts, and so on.
   Habits: shape = a rule about shapes that fits comes before everything; but = "anything but" that fits comes before everything; deaf = only cards that go in are looked at;
           accident = one card against a rule does not count, two do.

   node checkers/teach.mjs [--n 100] [--ideas a,b] [--levels 1,2] [--part solve|orders|players|planted|run] [--order stated]    exit 1 if solve, planted or run finds a mistake; `--spoil` shows that */
import { load } from '../tests/load.mjs';
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1]; };
const N = +arg('n', 100), PART = arg('part', 'solve'), ONLY = arg('ideas', ''), LV = arg('levels', '');
const TR = load(), P = TR.places.teach, TYPE = 'teach.figures';
const NAME = c => 'CSTD'[c[0]] + 'o=#'[c[1]] + 'smL'[c[2]] + c[3], CORNERS = [0, 4, 3, 4], VAL = [[0, 1, 2, 3], [0, 1, 2], [0, 1, 2]];

/* ---------- the rules the Sorter can say ---------- */
const TEST = {
  is: (c, r) => c[r[1]] === r[2], not: (c, r) => c[r[1]] !== r[2],
  and: (c, r) => c[r[1]] === r[2] && c[r[3]] === r[4], nand: (c, r) => !(c[r[1]] === r[2] && c[r[3]] === r[4]),
  or: (c, r) => c[r[1]] === r[2] || c[r[3]] === r[4], xor: (c, r) => (c[r[1]] === r[2]) !== (c[r[3]] === r[4]),
  must: (c, r) => c[r[1]] !== r[2] || c[r[3]] === r[4], corners: c => c[3] === CORNERS[c[0]],
};
const goes = (rule, c) => TEST[rule[0]](c, rule);
const ORDER = {
  stated: { is: 1, not: 2, and: 3, nand: 4, or: 5, must: 6, xor: 6, corners: 6 },
  steps: { is: 1, not: 2, and: 3, nand: 4, or: 5, must: 6, xor: 7, corners: 8 },
  before: { is: 1, not: 2, and: 3, nand: 4, or: 4, must: 5, xor: 5, corners: 5 },
  looks: { is: 1, not: 1, and: 2, nand: 2, or: 2, must: 2, xor: 2, corners: 2 },
  words: { is: 1, not: 2, and: 2, nand: 3, or: 2, must: 3, xor: 4, corners: 2 },
  pairs: { is: 1, not: 2, and: 3, nand: 4, or: 3, must: 4, xor: 5, corners: 4 },
  all2: { is: 1, not: 2, and: 3, nand: 3, or: 3, must: 3, xor: 3, corners: 3 },
};
/* Only looks and values that the pocket shows: nobody guesses "triangles" where there is no triangle, or "single ones" where all are single. */
const RULES = new Map(); function rules(cards) { const key = cards.map(c => c.join('')).join(); if (RULES.has(key)) return RULES.get(key); const looks = [0, 1, 2, 3].map(f => [...new Set(cards.map(c => c[f]))]).map(v => v.length > 1 ? v : []), out = [], one = looks.flatMap((v, f) => v.map(x => [f, x])), most = Math.max(...cards.map(c => c[3]));
  for (const [f, x] of one) out.push(['is', f, x], ['not', f, x]);
  for (const [f, x] of one) for (const [g, y] of one) { if (f === g) { if (x < y && looks[f].length > 2) out.push(['or', f, x, g, y]); continue; } if (f < g) out.push(['and', f, x, g, y], ['nand', f, x, g, y], ['or', f, x, g, y], ['xor', f, x, g, y]); out.push(['must', f, x, g, y]); }
  if (most > 2) out.push(['corners']); if (RULES.size > 50) RULES.clear(); RULES.set(key, out); return out; }
/** What the Sorter may believe after these cards: all rules that are as simple as the simplest one that fits. */
function beliefs(item, shown, order) {
  const { rule, cards, habit } = item.data, seen = shown.map(k => [cards[k], goes(rule, cards[k])]).filter(x => habit !== 'deaf' || x[1]);
  const slack = habit === 'accident' ? 1 : 0, fit = rules(cards).filter(r => { let no = 0; for (const [c, y] of seen) if (goes(r, c) !== y && ++no > slack) return false; return true; });
  if (habit === 'shape') { const s = fit.filter(r => (r[0] === 'is' || r[0] === 'not') && r[1] === 0); if (s.length) return simplest(s, order); }
  if (habit === 'but') { const s = fit.filter(r => r[0] === 'not'); if (s.length) return s; }
  return simplest(fit, order);
}
const simplest = (fit, order) => { let low = 99; for (const r of fit) low = Math.min(low, order[r[0]]); return fit.filter(r => order[r[0]] === low); };
const shownAll = (item, a) => [...new Set([...item.data.given, ...a])];
/** Does the hand-in teach the rule? where = 'tray': the rule must be right on every card of the pocket; 'world': on every card there could be. */
const WORLD = {}; const world = m => WORLD[m] || (WORLD[m] = VAL[0].flatMap(a => VAL[1].flatMap(b => VAL[2].flatMap(c => Array.from({ length: m }, (_, d) => [a, b, c, d + 1])))));
function teaches(item, a, order, where = 'tray') { const { rule, cards, most } = item.data, B = beliefs(item, shownAll(item, a), order), on = where === 'tray' ? cards : world(most); return B.length > 0 && B.every(r => on.every(c => goes(r, c) === goes(rule, c))); }
function* handins(item) { const free = item.data.cards.map((_, k) => k).filter(k => !item.data.given.includes(k)), n = free.length; for (let m = 1; m < 1 << n; m++) { const a = free.filter((_, i) => m >> i & 1); if (a.length <= item.data.budget) yield a; } }

/* ---------- the puzzles ---------- */
function* puzzles(n) { for (const i of P.ideas) { if (ONLY && !ONLY.split(',').includes(i.id)) continue; for (let l = i.lv[0]; l <= i.lv[1]; l++) { if (LV && !LV.split(',').includes('' + l)) continue; for (let s = 1; s <= n; s++) { const it = TR.make(TYPE, i.id, l, s); if (it) yield it; else console.log('no puzzle', i.id, l, s); } } } }
const scripts = () => ONLY || LV ? [] : [...Object.keys(P.script), 'controls'].map(n => TR.scripted(TYPE, n));
const pair = l => Math.ceil(l / 2) * 2 - 1 + '-' + Math.ceil(l / 2) * 2, add = (o, k, n = 1) => { o[k] = (o[k] || 0) + n; };
const tray = it => it.data.cards.map((c, k) => k + NAME(c) + (goes(it.data.rule, c) ? '+' : '-') + (it.data.given.includes(k) ? '!' : '')).join(' ');
export { TR, P, goes, rules, beliefs, teaches, handins, ORDER, puzzles, scripts, NAME, tray, add, pair };
if (!(process.argv[1] || "").endsWith('teach.mjs')) { /* used as a library */ } else {
const list = arg('recipe') ? [TR.remake(arg('recipe'))] : [...scripts(), ...puzzles(N)];
const order = ORDER[arg('order', 'stated')];
/* the three sentences of the last level in every order: [verdicts] of this hand-in */
const PERMS = [[6, 7, 8], [6, 8, 7], [7, 6, 8], [7, 8, 6], [8, 6, 7], [8, 7, 6]].map(([must, xor, corners]) => ({ ...order, must, xor, corners }));
const leftOpen = (it, a) => order === ORDER.stated && ['must', 'xor', 'corners'].includes(it.data.rule[0]) && new Set([teaches(it, a, order), ...PERMS.map(o => teaches(it, a, o))]).size > 1;
if (process.argv.includes('--spoil')) list[list.length - 1].answer.pop();
if (PART === 'solve') {
  const by = {}, eg = {}, open = {}, openIn = {}; let bad = 0, n = 0;
  for (const it of list) { const k = it.idea + ' L' + it.level, b = by[k] = by[k] || { n: 0, hands: 0, diff: 0, right: 0, one: 0, minBelow: 0, least: {} }; b.n++; const mine = []; let r = 0;
    for (const a of handins(it)) { n++; b.hands++; const j = P.judge(it, a).right, m = teaches(it, a, order); if (m) { mine.push(a.length); r++; } if (leftOpen(it, a)) { add(open, it.idea + (j ? ', app says right' : ', app says wrong')); (openIn[it.idea] = openIn[it.idea] || new Set()).add(it.recipe); } else if (j !== m) { b.diff++; bad++; (eg[k] = eg[k] || []).push(`${it.recipe} ${JSON.stringify(a)} app ${j} | ${tray(it)}`); } }
    if (!teaches(it, it.answer, order) && !leftOpen(it, it.answer)) { bad++; console.log('the app\'s own answer does not teach', it.recipe); }
    b.right += r; const low = Math.min(...mine); add(b.least, low); if (low < it.data.budget) b.minBelow++; }
  console.log('idea | puzzles | hand-ins | judged differently | share of all hand-ins that teach | fewest cards needed'); for (const k in by) { const b = by[k]; console.log(k.padEnd(14), b.n, b.hands, b.diff, (100 * b.right / b.hands).toFixed(0) + ' %', JSON.stringify(b.least)); }
  for (const k in eg) console.log(k + '\n  ' + eg[k].slice(0, +arg('show', 3)).join('\n  ')); console.log('left open by the text (hand-ins; puzzles):', open, Object.fromEntries(Object.entries(openIn).map(([i, x]) => [i, x.size]))); console.log(`${list.length} puzzles, ${n} hand-ins, ${bad} disagreements`); if (bad) process.exitCode = 1;
}
if (PART === 'orders') {
  console.log('order | where | puzzles | hand-ins | judged differently | puzzles touched | share of the app\'s right ones that this Sorter would not learn | the reverse');
  for (const [name, order] of Object.entries(ORDER)) for (const where of ['tray', 'world']) { let n = 0, d = 0, A = 0, no = 0, B = 0, yes = 0; const touched = new Set(), by = {}; for (const it of list) for (const a of handins(it)) { n++; const j = P.judge(it, a).right, m = teaches(it, a, order, where); if (j) { A++; if (!m) no++; } else { B++; if (m) yes++; } if (j !== m) { d++; if (!touched.has(it.recipe)) add(by, it.idea); touched.add(it.recipe); } } console.log(`${name} | ${where} | ${list.length} | ${n} | ${d} | ${touched.size} | ${(100 * no / A).toFixed(1)} % | ${(100 * yes / B).toFixed(1)} % | ${JSON.stringify(by)}`); }
}
/* Players. Each returns the cards it hands in. None may look at item.answer; the last two get part of it as a gift. */
if (PART === 'players') {
  const rnd = seed => { let x = (seed * 2654435761) >>> 0 || 1; return n => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x % n; }; };
  const mix = (a, r) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = r(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const alike = (a, b) => a.filter((x, i) => x === b[i]).length;
  const parts = it => { const free = it.data.cards.map((_, k) => k).filter(k => !it.data.given.includes(k)), y = k => goes(it.data.rule, it.data.cards[k]); return { free, ins: free.filter(y), outs: free.filter(k => !y(k)), y, c: k => it.data.cards[k], b: it.data.budget }; };
  const sets = (l, m) => m === 0 ? [[]] : l.flatMap((x, i) => sets(l.slice(i + 1), m - 1).map(s => [x, ...s]));
  const best = (l, score, r) => { let top = -1e9, w = []; for (const s of l) { const v = score(s); if (v > top) { top = v; w = [s]; } else if (v === top) w.push(s); } return w[r(w.length)]; };
  const pairsOf = s => sets(s, 2), sum = l => l.reduce((a, b) => a + b, 0);
  const PL = {
    'the first cards of the pocket': (it, r, p) => p.free.slice(0, p.b),
    'cards at random, all that are allowed': (it, r, p) => mix(p.free, r).slice(0, p.b),
    'only cards that go in': (it, r, p) => mix(p.ins, r).slice(0, p.b),
    'only cards that stay out': (it, r, p) => mix(p.outs, r).slice(0, p.b),
    'half in, half out, at random': (it, r, p) => { const h = Math.ceil(p.b / 2); return [...mix(p.ins, r).slice(0, h), ...mix(p.outs, r).slice(0, p.b - h)]; },
    'one that goes in, the rest stays out': (it, r, p) => [mix(p.ins, r)[0], ...mix(p.outs, r).slice(0, p.b - 1)],
    'one that stays out, the rest goes in': (it, r, p) => [...mix(p.ins, r).slice(0, p.b - 1), mix(p.outs, r)[0]],
    'the most typical ones: cards that are most alike': (it, r, p) => best(sets(p.free, Math.min(p.b, p.free.length)), s => sum(pairsOf(s).map(([a, b]) => alike(p.c(a), p.c(b)))), r),
    'the most different cards, whatever they are': (it, r, p) => best(sets(p.free, Math.min(p.b, p.free.length)), s => -sum(pairsOf(s).map(([a, b]) => alike(p.c(a), p.c(b)))), r),
    'clever: the most different cards that go in': (it, r, p) => best(sets(p.ins, Math.min(p.b, p.ins.length)), s => -sum(pairsOf([...it.data.given, ...s]).map(([a, b]) => alike(p.c(a), p.c(b)))), r),
    'clever: two very different ones that go in, then the ones that stay out most like them': (it, r, p) => { const two = p.ins.length > 1 ? best(sets(p.ins, 2), ([a, b]) => -alike(p.c(a), p.c(b)), r) : p.ins; return [...two, ...mix(p.outs, r).sort((a, b) => Math.max(...two.map(t => alike(p.c(t), p.c(b)))) - Math.max(...two.map(t => alike(p.c(t), p.c(a))))).slice(0, p.b - 2)].slice(0, p.b); },
    'clever: near pairs (one in, one out, as alike as possible)': (it, r, p) => { const o = [], pr = p.ins.flatMap(a => p.outs.map(b => [a, b])); for (const [a, b] of mix(pr, r).sort((x, y) => alike(p.c(y[0]), p.c(y[1])) - alike(p.c(x[0]), p.c(x[1])))) { for (const k of [a, b]) if (!o.includes(k) && o.length < p.b) o.push(k); } return o; },
    'clever: near pairs, no look twice': (it, r, p) => best(sets(p.free, Math.min(p.b, p.free.length)).filter(s => s.some(p.y) && s.some(k => !p.y(k))), s => { const I = s.filter(p.y), O = s.filter(k => !p.y(k)); return sum(O.map(o => Math.max(...I.map(i => alike(p.c(i), p.c(o)))))) - 0.6 * sum(pairsOf(I).map(([a, b]) => alike(p.c(a), p.c(b)))) - 0.6 * sum(pairsOf(O).map(([a, b]) => alike(p.c(a), p.c(b)))); }, r),
    'thinks only of rules with one look and beats them all': (it, r, p) => { const one = { is: 1, not: 1, and: 9, nand: 9, or: 9, must: 9, xor: 9, corners: 9 }, S = rules(it.data.cards).filter(q => q[0] === 'is' || q[0] === 'not'); return best(sets(p.free, Math.min(p.b, p.free.length)), s => -S.filter(q => !(q[0] === it.data.rule[0] && q.join() === it.data.rule.join()) && shownAll(it, s).every(k => goes(q, p.c(k)) === p.y(k))).length, r); },
    'does not know the habit, else thinks it through': (it, r, p) => { const x = { ...it, data: { ...it.data, habit: null } }; const l = [...handins(x)].filter(a => teaches(x, a, order)); return l.length ? l[r(l.length)] : mix(p.free, r).slice(0, p.b); },
    'thinks it through, but takes every two-look rule for as simple': (it, r, p) => { const l = [...handins(it)]; return best(l, a => -beliefs(it, shownAll(it, a), ORDER.all2).filter(q => it.data.cards.some(c => goes(q, c) !== goes(it.data.rule, c))).length, r); },
    'gift: the right number of ins and outs': (it, r, p) => { const i = it.answer.filter(p.y).length; return [...mix(p.ins, r).slice(0, i), ...mix(p.outs, r).slice(0, it.answer.length - i)]; },
    'gift: the right answer, one card changed': (it, r, p) => { const a = mix(it.answer, r), o = p.free.filter(k => !a.includes(k)); a[0] = o[r(o.length)]; return a; },
  };
  const pairs = ['1-2', '3-4', '5-6', '7-8', '9-10', '11-12'], S = {}, T = {}, I = {};
  for (const it of list) { if (it.idea[0] === '_') continue; const k = pair(it.level), p = parts(it); add(T, k); add(I, it.idea); for (const n in PL) { const r = rnd(it.seed + it.level * 7919 + n.length); let w = 0; for (let j = 0; j < 4; j++) if (P.judge(it, PL[n](it, r, p).filter(x => x !== undefined)).right) w++; add(S, n + '|' + k, w / 4); add(S, n + '/' + it.idea, w / 4); } }
  console.log('| player | ' + pairs.join(' | ') + ' | by idea |'); for (const n in PL) console.log('| ' + n + ' | ' + pairs.map(k => Math.round(100 * (S[n + '|' + k] || 0) / T[k])).join(' | ') + ' | ' + Object.keys(I).map(i => i + ' ' + Math.round(100 * (S[n + '/' + i] || 0) / I[i])).join(', ') + ' |');
}
/* Planted mistakes: one card of the answer goes or is swapped, or the rule is another one; the solver must see that the answer no longer teaches it (or, if this program says it still does, the app must agree). */
if (PART === 'planted') {
  let made = 0, found = 0; const miss = [];
  for (const it of list) { const x = TR.clone(it), k = (it.seed + it.level) % 3, d = x.data;
    if (k === 0) x.answer.splice(it.seed % x.answer.length, 1);
    else if (k === 1) { const other = d.cards.map((_, i) => i).filter(i => !x.answer.includes(i) && !d.given.includes(i)); x.answer[it.seed % x.answer.length] = other[it.level % other.length]; }
    else { const R = rules(d.cards).filter(r => r[0] === d.rule[0] && r.join() !== d.rule.join()); if (!R.length) continue; d.rule = R[it.seed % R.length]; }
    if (k < 2 && P.judge(it, x.answer).right) continue;                    // no mistake after all
    if (k === 2 && it.data.cards.every(c => goes(d.rule, c) === goes(it.data.rule, c))) continue;
    if (k === 2 && teaches(x, x.answer, order)) continue;                    // the same cards teach the other rule as well
    made++; if (!x.answer.length || !teaches(x, x.answer, order)) found++; else miss.push(it.recipe); }
  console.log(`planted ${made}, found ${found}`, miss.slice(0, 5)); if (found < 0.99 * made) process.exitCode = 1;
}
/* The run: is what the Sorter says one of the simplest rules that fit the cards it saw, is the card it stumbles over really sorted wrongly by that rule, and does it stop there? */
if (PART === 'run') {
  const SAY = [['circles', 0, 0], ['squares', 0, 1], ['triangles', 0, 2], ['diamonds', 0, 3], ['empty', 1, 0], ['striped', 1, 1], ['full', 1, 2], ['small', 2, 0], ['medium', 2, 1], ['big', 2, 2], ['single', 3, 1], ['pairs', 3, 2], ['threes', 3, 3], ['fours', 3, 4]];
  const words = t => SAY.filter(([w]) => new RegExp('\\b' + w + '\\b', 'i').test(t)).map(([, f, v]) => [f, v]);
  /* a sentence of the Sorter, read as a player reads it */
  const parse = t => { let m; if (/figures as corners/.test(t)) return ['corners']; if ((m = /^Anything but (.+) goes in/.exec(t))) { const w = words(m[1]); return w.length > 1 ? ['nand', ...w[0], ...w[1]] : ['not', ...w[0]]; }
    if ((m = /^(.+) go in, and so do (.+)\./.exec(t))) return ['or', ...words(m[1])[0], ...words(m[2])[0]]; if ((m = /^(.+) must be (.+)\. Others/.exec(t))) return ['must', ...words(m[1])[0], ...words(m[2])[0]];
    if ((m = /^(.+) or (.+) go in, never both/.exec(t))) return ['xor', ...words(m[1])[0], ...words(m[2])[0]]; if ((m = /^(.+) and (.+) go in/.exec(t))) return ['or', ...words(m[1])[0], ...words(m[2])[0]];
    if ((m = /^(.+) go in/.exec(t))) { const w = words(m[1]); return w.length > 1 ? ['and', ...w[0], ...w[1]] : ['is', ...w[0]]; } return null; };
  const wrong = {}, eg = {}, ends = {}, heard = {}, first = {}; let n = 0; const w = (k, t) => { add(wrong, k); (eg[k] = eg[k] || []).push(t); };
  for (const it of list) { const d = it.data; let j = 0; for (const a of handins(it)) { if (j++ % 7 !== it.seed % 7) continue; n++; const v = P.run(it, a, P.fill(it, a)), right = P.judge(it, a).right, tag = `${it.recipe} ${JSON.stringify(a)} ${v.say} | ${tray(it)}`; add(ends, v.end);
    if ((v.end === 'right') !== right) w('end', tag); if (v.say.split(/\s+/).length > 14) w('longer than 14 words', tag); if (right) continue;
    const m = /^“(.+)” But this one (goes in|goes in too|stays out)\.$/.exec(v.say), r = m && parse(m[1]); if (!r) { w('sentence not understood', tag); continue; }
    const seen = shownAll(it, a), no = seen.filter(k => goes(r, d.cards[k]) !== goes(d.rule, d.cards[k])), q = P.refuted(it, a), k = q && +q.at.slice(1); add(heard, it.idea + ' hears ' + r[0]);
    if (d.habit === 'accident' ? no.length > 1 : d.habit === 'deaf' ? no.some(x => goes(d.rule, d.cards[x])) : no.length) w('what it says does not fit the cards it saw', tag);
    if (!beliefs(it, seen, order).some(b => d.cards.every(c => goes(b, c) === goes(r, c)))) w('a simpler rule would fit', tag + ' | mine ' + beliefs(it, seen, order).slice(0, 3).map(b => b.join(' ')).join(' ; '));
    if (k === null || k === undefined || seen.includes(k)) { w('no card to stumble over', tag); continue; } if (goes(r, d.cards[k]) === goes(d.rule, d.cards[k])) w('the card is no counterexample', tag); if (goes(d.rule, d.cards[k]) !== /goes in/.test(m[2])) w('the sentence says the wrong side', tag);
    const L = v.steps; if (L[L.length - 1].ok || L.slice(0, -1).some(s => !s.ok)) w('does not stop at the first mistake', tag); } }
  console.log(`${n} runs`, ends); console.log('mistakes', wrong); for (const k in eg) console.log(k + ': ' + eg[k].length + '\n  ' + eg[k].slice(0, 4).join('\n  ')); console.log('kinds of sentences a player hears after a miss'); const by = {}; for (const k in heard) { const [i, , r] = k.split(' '); (by[i] = by[i] || {})[r] = heard[k]; } for (const i in by) console.log(i.padEnd(11), JSON.stringify(by[i])); if (Object.keys(wrong).length) process.exitCode = 1;
}
}
