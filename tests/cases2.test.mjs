/* The fifty-five cases of the second build: node tests/cases2.test.mjs [seeds] [show]
   Checks: the twenty old cases still build the same puzzles · every bet worked out a second time from the numbers in its text · every number in a sentence · one answer ·
   the better side clearly better · tricks that read only the options · pictures of the counted-out worlds have no holes.
   After the two reviews of December 2026 also: a claim that stands has a row of its own for the line question · one near miss beside the fact that matters, with an answer of its own ·
   a wrong “None of these” doesn't show which fact it was · rules of thumb in the bets · colours that agree with the words. */
import { load, ok, end } from './load.mjs';
const TR = load(), FORMS = ['bet', 'objection', 'settle'], SEEDS = +process.argv[2] || 150, SHOW = process.argv[3], words = s => s.trim().split(/\s+/).length, f2 = x => x.toFixed(2);
const OLD = { bet: 8, objection: 8, settle: 4 }, NEW = { bet: 21, objection: 22, settle: 12 }, WAS = { bet: '1136526868', objection: '4024893604', settle: '928870310' };      // the digests of the twenty old cases (22 December 2026; bet: 27 December, one word in one of them, then what the bars measure, and the shoes as a sum instead of a bet)
for (const f of FORMS) {
  let h = ''; for (const i of TR.places[f].ideas.slice(0, OLD[f])) for (let l = i.lv[0]; l <= i.lv[1]; l++) for (const s of [11, 222, 3333]) h = String(TR.hash(h + JSON.stringify(TR.make(f, i.id, l, s))));
  ok(h === WAS[f], f + ': the old cases still build the same puzzles'); ok(TR.places[f].ideas.length >= OLD[f] + NEW[f], f + ': number of cases ' + TR.places[f].ideas.length);
}
for (const i of TR.places.bet.ideas.slice(0, OLD.bet)) { const it = TR.make('bet', i.id, 1, 5); ok(!TR.lint(it).length && !TR.caseViews[it.data.world.view], i.id + ': an old bet keeps its own picture'); }
const fresh = f => TR.places[f].ideas.slice(OLD[f], OLD[f] + NEW[f]), ids = FORMS.flatMap(f => fresh(f).map(i => i.id)); ok(new Set(FORMS.flatMap(f => TR.places[f].ideas.slice(0, OLD[f] + NEW[f]).map(i => i.id))).size === 75, 'every id once');
for (const x of ['glasses', 'headstart', 'knockout', 'twins', 'watchdog']) ok(!ids.includes(x), x + ' is left out');

/* ---------- every bet once more, from its text alone: [the better side, the numbers its sentences may use] ---------- */
const choose = (n, k) => { let x = 1; for (let i = 1; i <= k; i++) x = x * (n - k + i) / i; return x; }, first = (p, n) => { let s = 0; for (let k = 0; k < n; k++) s += choose(n - 1 + k, k) * p ** n * (1 - p) ** k; return s; };
const nums = s => (String(s).match(/\d+(?:[.,:]\d+)*/g) || []).map(x => /^\d+,\d{3}$/.test(x) ? +x.replace(',', '') : x.includes(':') ? x : +x), WORD = { two: 2, three: 3, four: 4, five: 5, six: 6 }, said = (s, re) => WORD[re.exec(s)[1].toLowerCase()];
const min = x => { const [h, m] = x.split(':'); return +h * 60 + +m; };
const AGAIN = {
  twobuses: ([g, G]) => [g > G ? 0 : 1, [Math.max(g, G)]],      // the wait before the blue bus, the wait before the red one
  shortgame: ([k]) => { const a = first(k / 10, 5), b = first(k / 10, 21); return [a > b ? (k < 5 ? 0 : 1) : 1, [Math.round(a * 100), Math.round(b * 100)]]; },
  pizza: ([D, d]) => [D * D > 2 * d * d ? 0 : 1, [D, d]],
  queues([a, x, b, y, t, pay]) { const l = a * (x * t + pay), r = b * (y * t + pay); return [l < r ? 0 : 1, [l, r, a, b, x, pay]]; },
  light(n, s) { const N = said(s, /^(\w+) people/), one = n[0] / n[1], rest = (N - 1) * n[2] / n[3]; return [one > rest ? 0 : 1, []]; },
  birthday: ([n]) => [n % 7 ? 1 : 0, [n, Math.floor(n / 7)]],
  oven([m, b]) { const go = h => { let e = 0; for (let i = 0; i < 6; i++) e = Math.max(e, (Math.floor(i / h) + 1) * m) + b; return e; }; return [go(2) < go(1) ? 0 : 1, [go(2), go(1), b]]; },
  van: (n, s, d) => [/first\?$/.test(d.ask) ? 1 : 0, []],
  updown(n, s) { const x = n[0], c = n.length > 1 ? v => v - n[1] : v => v * 0.9, u = v => v * 1.1, a = Math.round(u(c(x)) * 10) / 10, b = Math.round(c(u(x)) * 10) / 10; return [a < b ? 0 : 1, [a, b, x]]; },
  trainapp([a, b, k, of]) { const on = 1 - a / b, late = a / b * (1 - k / of); return [on > late ? 0 : 1, [of - k, of]]; },
  stairs: ([one, a], s, d) => { const b = +/to floor (\d+)\?/.exec(d.ask)[1]; return [b - 1 > 2 * (a - 1) ? 1 : 0, [a, b, a - 1, b - 1, 1]]; },
  taxi: ([t, c, one, d]) => [t > c / d ? 0 : 1, [t, c / d]],
  league(n, s) { const N = said(s, /^(\w+) friends/), h = said(s, /for (\w+) hours/), g = N * (N - 1) / 2; return [g * n[0] <= h * 60 ? 0 : 1, [g, g * n[0]]]; },
  giftbags([a, b, c, s, t, k, more]) { const f = (s, t, k) => Math.min(Math.floor(s / a), Math.floor(t / b), Math.floor(k / c)), x = f(s, t + more, k), y = f(s, t, k + more); return [x > y ? 0 : 1, [x, y, f(s, t, k), t, k, c, Math.floor(k / c)]]; },
  bikes: ([s, q, S, P]) => [s / S < q / P ? 0 : 1, [100 * s / S, 100 * q / P, 100]],
  driving: ([a, A, b, B]) => [a / A > b / B ? 0 : 1, []],
  lastboat: (n, s, d) => { const [boat, ride, b1, b2, walk] = n, late = min(d.opts.map(x => x.slice(3)).find(x => x !== '16:50')), fits = t => { const at = [b1, b2].map(min).find(x => x >= t + walk); return at !== undefined && at + ride <= min(boat); }, arr = min(b2) + ride; ok(fits(min('16:50')), 'the early one is in time'); return [fits(late) ? 1 : 0, [b1, b2, Math.floor(arr / 60) + ':' + String(arr % 60).padStart(2, '0')]]; },
  nights([n], s) { const on = said(s, /works (\w+) nights/), off = said(s, /has (\w+) nights/), len = on + off; return [n % len >= on ? 0 : 1, [Math.floor(n / len), len, n % len]]; },
  grey: ([r, g]) => [r > g ? 0 : 1, [r, g]],
  repairshops: ([k, n, K, N]) => [(k + 2) / (n + 3) > K / N ? 0 : 1, [K, N, n]],
  trousers([x, y], s, d) { const left = Math.round(x * 9) / 10, c = +/^Wash, then cut (\d+) cm off$/.exec(d.opts.find(o => /cut/.test(o)))[1]; ok((left - c === y) !== (left === y), 'trousers: exactly one of the two makes them right: ' + s); return [left === y ? 1 : 0, [x, y, left, c, left - c]]; }
};
const LABEL = { twobuses: /blue/, shortgame: /short/, pizza: /big/, queues: /left/, birthday: /again/, oven: /^Yes/, updown: /shop one/, trainapp: /On time/, stairs: /^Two/, taxi: /^A taxi/, league: /^Yes/, giftbags: /toys/, bikes: /school/, nights: /^Yes/, grey: /^Rain/, repairshops: /new/, trousers: /then cut \d+ cm off$/, lastboat: /16:50/, light: null, van: null, driving: null };
let checked = 0;
function again(id, d, answer) {
  const [better, may] = AGAIN[id](nums(d.text), d.text, d), l = LABEL[id], zero = l ? d.opts.findIndex(o => l.test(o)) : d.sides.indexOf(0); ok(zero >= 0 && d.sides[zero] === 0, id + ': the options are where they should be'); ok(answer === d.sides.indexOf(better), `${id}: worked out again, the better side is ${better}: ${d.text}`);
  const w = TR.caseWorlds[d.world.model](d.world.p, d.world.seed), few = 100 - w.tally[better], own = new Set([...may, few, w.tally[1 - better], 100, 10].map(String));
  for (const [k, s] of [['say', d.say], ['why', d.why], ['miss', d.miss]]) for (const x of nums(s.replace(/^.* was the better bet\. /, ''))) { checked++; ok(own.has(String(x)) || (id === 'stairs' && x === 2) || (id === 'nights' && x === 0) || (id === 'light') || (id === 'birthday' && x === 52), `${id}: the number ${x} in ${k}: ${s}`); }
}

/* ---------- the worlds: right side ahead, by a clear margin, whatever the seed ---------- */
const rows = new Map(); for (const i of fresh('bet')) for (let s = 1; s <= 200; s++) { const it = TR.make('bet', i.id, 1, s); rows.set(i.id + JSON.stringify(it.data.world.p), { id: i.id, it }); }
const sides = {}; for (const { id, it } of rows.values()) {
  const w = it.data.world, better = it.data.sides[it.answer]; let good = 0, low = 1e9; for (let s = 0; s < 200; s++) { const x = TR.caseWorlds[w.model](w.p, s * 7 + 1); if (x.better === better) good++; low = Math.min(low, x.tally[better] / Math.max(1, x.tally[1 - better])); } ok(good >= 198, `${id}: right side ahead in ${good} of 200 worlds`); ok(low >= 1.2, `${id}: clear margin, ${f2(low)}`); (sides[id] = sides[id] || new Set()).add(better);
  if (TR.caseViews[w.view]) for (const last of [false, true]) for (let k = 0; k <= 20; k++) for (const box of [{ w: 336, h: 130 }, { w: 256, h: 150 }, { w: 470, h: 290 }]) { const s = TR.caseViews[w.view](it.data, TR.caseWorlds.sure(w.p), k, Object.assign({ last }, box)); if (!/^<svg[\s\S]*<\/svg>$/.test(s) || /NaN|undefined|Infinity/.test(s)) { ok(false, `${id}: picture ${k}`); break; } }
}
console.log('always the same side is right: ' + (Object.keys(sides).filter(k => sides[k].size < 2).join(', ') || 'none'));

/* ---------- every case ---------- */
const SRC = { bet: {}, objection: {}, settle: {} }; { const src = (await import('node:fs')).readFileSync(new URL('../data/cases2.js', import.meta.url), 'utf8'), keep = TR.cases.add; TR.cases.add = (form, list) => { for (const c of list) SRC[form][c.id] = c; }; new Function(src)(); TR.cases.add = keep; }
const most = {}, times = [], banned = /doctor|disease|cancer|pill|medicine|church|god|pray|vote|election|party president|war\b|attribute|relation|invariant|hypothesis/i, settings = {};
const overlap = o => { const w = o.map(x => new Set(x.toLowerCase().match(/\p{L}+/gu))); return w.map((a, i) => w.reduce((t, b, j) => i === j ? t : t + [...a].filter(y => b.has(y)).length / a.size, 0)); };
const tricks = {
  first: () => 0, last: o => o.length - 1, longest: o => o.reduce((b, x, i) => x.length > o[b].length ? i : b, 0), shortest: o => o.reduce((b, x, i) => x.length < o[b].length ? i : b, 0), numbers: o => { const n = o.map(x => (x.match(/\d/g) || []).length); return n.indexOf(Math.max(...n)); },
  odd: o => { const s = overlap(o); return s.indexOf(Math.min(...s)); }, usual: o => { const s = overlap(o); return s.indexOf(Math.max(...s)); }, no: o => { const i = o.findIndex(x => /\b(no|not|nobody|only|without|never|doesn’t|can’t)\b/i.test(x)); return i < 0 ? 0 : i; },
  story: (o, d) => { const w = new Set((d.text + ' ' + (d.claim || '')).toLowerCase().match(/\p{L}+/gu)); const s = o.map(x => { const a = x.toLowerCase().match(/\p{L}+/gu) || ['']; return a.filter(y => w.has(y)).length / a.length; }); return s.indexOf(Math.max(...s)); }
};
let sentences = 0;
for (const form of FORMS) {
  const P = TR.places[form], T = {}, S = { n: 0, stands: 0, topic: 0, like: 0 };
  for (const i of fresh(form)) {
    const seen = new Set(); settings[i.setting] = (settings[i.setting] || 0) + 1; ok(TR.cases.settings.includes(i.setting), 'setting ' + i.setting);
    for (let s = 1; s <= SEEDS; s++) {
      const level = 1 + s % 12, t = performance.now(), it = TR.make(form, i.id, level, s); times.push(performance.now() - t); if (!ok(it, `${i.id} ${s}: an item`)) continue;
      const d = it.data, bad = TR.lint(it), n = words(d.text) + (d.claim ? words(d.claim) : 0), all = [d.text, d.claim, d.say, d.why, d.miss, ...(d.opts || d.facts || d.checks.flatMap(x => [x.q, ...x.r])), ...(d.sides || []).filter(x => typeof x === 'string')].filter(Boolean); sentences += all.length;
      ok(!bad.length, `${it.recipe}: ${bad.join('; ')}`); ok(TR.same(TR.remake(it.recipe), it), it.recipe + ' rebuilds'); ok(n <= 32, `${i.id}: ${n} words`); most[i.id] = Math.max(most[i.id] || 0, n); ok(it.setting === i.setting && it.caseId === i.id, 'setting and caseId');
      for (const x of all) { ok(!banned.test(x), i.id + ': a word to avoid: ' + x); ok(!/[{}"']|undefined|NaN|\s\s/.test(x), i.id + ': a hole or a straight quote: ' + x); ok(/^[\p{Lu}\d“−]/u.test(x) || /^\d/.test(x), i.id + ': starts small: ' + x); }
      if (it.law && TR.laws[it.law.id]) for (const x of TR.laws[it.law.id].names.concat(TR.laws[it.law.id].say)) ok(!(d.text + it.ask).toLowerCase().includes(x.toLowerCase().replace(/\.$/, '')), i.id + ': names its law');
      seen.add(JSON.stringify(d)); const o = d.opts || d.facts || d.checks.map(x => x.q); S.n++; ok(new Set(o).size === o.length, i.id + ': two options are the same');
      if (form === 'bet') { ok(it.retry === false, 'one try'); ok(/ was the better bet\. /.test(d.say) && d.why.split(' was the better bet')[0] === d.say.split(' was the better bet')[0], i.id + ': the verdict: ' + d.say); again(i.id, Object.assign({ ask: it.ask }, d), it.answer); }
      if (form === 'objection') {
        ok(d.facts.length === 4 && d.facts.every(x => x.length <= 63), i.id + ': a long fact: ' + d.facts.find(x => x.length > 63)); if (it.answer === 'stand') S.stands++; ok(!d.facts.some(x => /^(And|But|So|Only this)\b/.test(x)), i.id + ': a fact that sounds like an answer: ' + d.facts);
        const near = d.replies.findIndex(Boolean), key = it.answer === 'stand' ? it.trap.answer : it.answer; ok(d.replies.filter(Boolean).length === 1 && near !== key, i.id + ': one near miss beside the fact that matters'); ok(words(d.replies[near]) <= 14, i.id + ': the answer to the near miss: ' + d.replies[near]);
        const hear = a => P.run(it, a, P.fill(it, a)).say; ok(hear(near) === d.replies[near] && (it.answer !== 'stand' || /speaks for the Voice/.test(hear(key))) && [0, 1, 2, 3].filter(a => a !== near && a !== key).every(a => hear(a) === 'True. But that doesn’t show it.'), i.id + ': what is said after a wrong fact');
        if (it.answer !== 'stand') { const r = P.run(it, 'stand', P.fill(it, 'stand')), key2 = TR.esc(d.facts[it.answer]); ok(!r.steps.some(x => (x.show || '').includes(key2)) && r.steps.filter(x => /^f\d$/.test(x.at)).length === 4, i.id + ': after a wrong “None of these” all four are lit, and none is named'); }
        S.topic += it.answer === 'stand' ? 0 : 0.5;      // whoever taps what belongs to the matter, for or against
        const W = new Set((d.claim + ' ' + d.text).toLowerCase().match(/\p{L}{4,}/gu)), like = d.facts.map(x => (x.toLowerCase().match(/\p{L}{4,}/gu) || []).filter(y => W.has(y)).length); S.like += like.indexOf(Math.max(...like)) === it.answer ? 1 : 0;
        ok(it.law ? !!TR.lines.law(it) : !i.law, i.id + ': the law of the puzzle'); if (it.law && it.answer === 'stand') ok(TR.lawlines['objection.' + i.id + ' turned'] === TR.lines.law(it), i.id + ': a claim that stands reads its own row');
      }
      if (form === 'settle') { ok(d.checks.filter(x => x.r[0] !== x.r[1]).length === 1 && d.checks[it.answer].r[0] !== d.checks[it.answer].r[1], it.recipe + ': exactly one check tells them apart'); ok(d.checks.length === (['groupchat', 'shoes'].includes(i.id) ? 4 : 3), 'number of checks'); ok(d.checks.every(x => x.r.every(y => words(y) <= 5)), i.id + ': a long result'); }
      for (const k in tricks) T[k] = (T[k] || 0) + (tricks[k](o, d) === it.answer ? 1 : 0);
      if (s <= 20) for (const a of form === 'objection' ? [0, 1, 2, 3, 'stand'] : o.map((_, j) => j)) { const r = P.run(it, a, P.fill(it, a)), right = a === it.answer; ok(r.end === (right ? 'right' : 'breaks') && r.steps.every((x, j) => x.ok === (right || j < r.steps.length - 1)), i.id + ': the run'); ok(words(r.say) <= 14, i.id + ': say: ' + r.say); ok(!r.steps.some(x => /NaN|undefined/.test(x.show || '')), i.id + ': a hole in the run'); }
      if (SHOW && s <= 3) console.log(`\n${i.id} ${d.text}${d.claim ? ' — ' + d.claim : ''}\n  ${it.ask}\n  ${o.map((x, j) => (j === it.answer ? '* ' : '- ') + x).join('\n  ')}${it.answer === 'stand' ? '\n  * none' : ''}\n  > ${d.say}\n  > ${d.why}${d.miss ? '\n  x ' + d.miss : ''}`);
    }
    ok(seen.size >= SEEDS * 0.85, `${i.id}: ${seen.size} different ones among ${SEEDS}`);
  }
  const chance = form === 'bet' ? 0.5 : form === 'settle' ? 0.32 : 0.2; for (const k in T) ok(T[k] / S.n <= chance + 0.12, `${form}: "${k}" alone is right in ${f2(T[k] / S.n)}`);
  console.log(`${form}: options only, chance ${f2(chance)}: ` + Object.entries(T).map(([k, v]) => `${k} ${f2(v / S.n)}`).join(' · ') + (form === 'objection' ? ' · always none ' + f2(S.stands / S.n) : '')); if (form === 'objection') ok(Math.abs(S.stands / S.n - 0.28) < 0.05, 'claims that stand: ' + f2(S.stands / S.n));
  if (form === 'objection') { console.log(`objection: taps a fact that belongs to the matter ${f2(S.topic / S.n)} · the fact most like the claim ${f2(S.like / S.n)}`); ok(S.topic / S.n < 0.4 && S.like / S.n < 0.4, 'belonging to the matter is not enough');
    const len = {}; for (const i of fresh(form)) for (let s = 1; s <= 120; s++) { const it = TR.make(form, i.id, 1, s), d = it.data, k = it.answer === 'stand' ? it.trap.answer : it.answer, n = d.replies.findIndex(Boolean), L = len[i.id] = len[i.id] || [0, 0, 0]; L[0]++; L[1] += d.facts[k].length > d.facts[n].length ? 1 : 0; L[2] += it.answer !== 'stand' && d.facts[k].length > d.facts[n].length ? 1 : 0; }
    const all = Object.values(len), share = j => TR.sum(all.map(l => l[j])) / TR.sum(all.map(l => l[0])); console.log(`objection: the fact that matters is longer than the near one in ${f2(share(1))}; taps the longer of the two ${f2(share(2))}`); for (const id in len) ok(Math.abs(len[id][1] / len[id][0] - 0.5) < 0.2, `${id}: the fact that matters is longer than the near one in ${f2(len[id][1] / len[id][0])}`); }
  if (form === 'settle') { let hit = 0, n = 0, plain = 0; const by = {}, WORD = /\b(without|other|off|away|not|no|can’t|but|nothing|hardly)\b/i; for (const i of fresh(form)) for (let s = 1; s <= 200; s++) { const it = TR.make(form, i.id, 1, s), l = it.data.checks.map((c, j) => WORD.test(c.q) ? j : -1).filter(j => j >= 0), z = it.data.checks.map((c, j) => WORD.test(c.q) ? -1 : j).filter(j => j >= 0), v = l.length ? l.includes(it.answer) ? 1 / l.length : 0 : 1 / it.data.checks.length; hit += v; plain += z.length ? z.includes(it.answer) ? 1 / z.length : 0 : 1 / it.data.checks.length; n++; by[i.id] = (by[i.id] || 0) + v / 200; } console.log(`settle: a check with “without, other, off, not, but” is right in ${f2(hit / n)}, one without such a word in ${f2(plain / n)}: ` + Object.entries(by).map(([k, v]) => k + ' ' + f2(v)).join(' · ')); ok(hit / n < 0.38 && plain / n < 0.42 && Object.values(by).every(v => v < 0.5), 'settle: small words give the check away'); }
}
console.log('most words before the question: ' + Object.entries(most).sort((a, b) => b[1] - a[1]).slice(0, 14).map(([k, v]) => k + ' ' + v).join(' · ')); console.log(`numbers in sentences checked: ${checked}; sentences looked at: ${sentences}; settings: ` + JSON.stringify(settings));

/* ---------- the first impulse and the rules of thumb, from the data ---------- */
{ let sum = 0, n = 0; for (const c of Object.values(SRC.bet)) { const w = c.rows.reduce((t, r) => t + (r.w || 1), 0); sum += c.rows.reduce((t, r) => t + (r.better === r.impulse ? (r.w || 1) : 0), 0) / w; n++; } console.log(`first impulse right in ${f2(sum / n)} of the bets`); ok(Math.abs(sum / n - 1 / 3) < 0.07, 'first impulse right in ' + f2(sum / n)); }
const THUMB = {      // what somebody taps who follows one rule and doesn't work it out: [case, rule, side]
  'queues: fewer people': ['queues', n => n[0] < n[2] ? 0 : 1], 'queues: fewer things in all': ['queues', n => n[0] * n[1] < n[2] * n[3] ? 0 : 1], 'queues: fewer things each': ['queues', n => n[1] < n[3] ? 0 : 1],
  'repairshops: the higher share': ['repairshops', n => n[0] / n[1] > n[2] / n[3] ? 0 : 1], 'repairshops: more people': ['repairshops', n => n[1] > n[3] ? 0 : 1], 'bikes: fewer stolen': ['bikes', n => n[0] < n[1] ? 0 : 1], 'bikes: more bikes there': ['bikes', n => n[2] > n[3] ? 0 : 1],
  'light: who forgets most': ['light', () => 0], 'taxi: all taxis are yellow': ['taxi', () => 0], 'grey: rain starts grey': ['grey', () => 0], 'driving: more of all': ['driving', () => 0], 'giftbags: what there is least of': ['giftbags', () => 0], 'pizza: two are more': ['pizza', () => 1], 'twobuses: the one named first': ['twobuses', () => 1], 'trainapp: no message, no trouble': ['trainapp', () => 0], 'stairs: twice as high': ['stairs', () => 0], 'shortgame: more time to catch up': ['shortgame', () => 1], 'lastboat: as late as it goes': ['lastboat', () => 1]
};
{ const worst = []; for (const [name, [id, f]] of Object.entries(THUMB)) { let hit = 0; const N = 400; for (let s = 1; s <= N; s++) { const it = TR.make('bet', id, 1, 5000 + s); if (it.data.sides[it.answer] === f(nums(it.data.text))) hit++; } worst.push([hit / N, name]); ok(hit / N < 0.6, `rule of thumb “${name}” is right in ${f2(hit / N)}`); } console.log('rules of thumb: ' + worst.sort((a, b) => b[0] - a[0]).slice(0, 6).map(([v, k]) => k + ' ' + f2(v)).join(' · ')); }

/* ---------- single findings that must not come back ---------- */
{ const at = (f, id, n = 60) => Array.from({ length: n }, (_, s) => TR.make(f, id, 1, s + 1)), shown = (it, a) => TR.places.bet.run(it, a, TR.places.bet.fill(it, a)).steps.at(-1).show;
  for (const it of at('bet', 'twobuses', 12)) { TR.places.bet.plate(it, { pick: null }, { w: 366, h: 500 }); const cols = shown(it, 0).split('<div class="cw-col').slice(1); ok(cols.length === 2 && cols.every(c => c.includes('blue bus') ? /cw-a/.test(c) && !/cw-b"/.test(c) : /cw-b/.test(c) && !/cw-a"/.test(c)), 'twobuses: the people of the blue bus are drawn in the blue'); }
  for (const it of at('objection', 'speed', 40)) { const km = +/(\d+) km long/.exec(it.data.facts.join(' '))[1], [v] = nums(it.data.text), [w] = nums(it.data.claim), saves = 60 * km / v - 60 * km / w; ok(saves === (it.answer === 'stand' ? 10 : 3), 'speed: exactly ten or three minutes, not ' + saves); }
  for (const it of at('objection', 'payday', 40)) ok(it.answer === 'stand' ? 52 / 4 - 1 === 12 && /one of the pay days is left out/.test(it.data.facts.join(' ')) : 52 / 4 === 13, 'payday: thirteen, or one of them left out');
  for (const it of at('settle', 'catfed', 20)) ok(/its bowl is empty/.test(it.data.text) && (/food box/.test(it.data.checks[it.answer].q) ? /in the box/ : /Only \w+ knows/).test(it.data.why), 'catfed: the bowl is known, and the reason speaks of what was looked at');
  { const T = at('bet', 'trousers', 60), only = T.filter(it => /^Only/.test(it.data.opts[it.answer])).length; ok(only > 15 && only < 45, 'trousers: washing is enough in some puzzles and not in others: ' + only + ' of 60');
    for (const it of T) { const cut = /cut (\d+) cm off/.exec(it.data.opts.join(' '))[1]; ok(shown(it, 0).includes(`>cut ${cut}<`), 'trousers: the picture cuts what the option says: ' + cut); } }
  for (const it of at('bet', 'taxi', 10)) ok(/^On the road now: /.test(it.data.text), 'taxi: all cars are on the road'); for (const it of at('bet', 'nights', 10)) ok(/ nights after tonight\./.test(it.data.text), 'nights: counted from tonight'); for (const it of at('bet', 'updown', 10)) ok(!/by \d+,/.test(it.data.text), 'updown: a number has its unit');
  for (const id of ['stars', 'eight', 'oldchairs']) for (const it of at('objection', id, 80)) ok(!/for free|small pieces|flat box/.test(it.data.facts.join(' ')), id + ': a second good answer');
  ok(!TR.places.objection.ideas.find(i => i.id === 'track').law && !TR.places.bet.ideas.find(i => i.id === 'trousers').law, 'track and trousers carry no law'); }

/* ---------- the sentences of a law ---------- */
const rowsOf = (f, i) => { const at = TR.lawlines, own = f === 'bet' ? [1, 2, 3, 4, 5, 6].map(s => TR.make(f, i.id, 1, s).law).filter(l => l.holds) : []; return [i.law.holds ? i.law : at[f + '.' + i.id], at[f + '.' + i.id + ' turned'], ...own].filter(Boolean); };
for (const f of FORMS) for (const i of fresh(f)) if (i.law) { const R = rowsOf(f, i); ok(R.length > 0, i.id + ': holds'); for (const L of R) L.holds.forEach((h, j) => ok(h ? !(L.breaks || {})[j] : !!(L.breaks || {})[j], `${i.id}: sentence ${j + 1} holds or has a reason`)); }
/* When a claim stands, its thought may fail: then the first sentence must not hold, and the puzzle gets no place on a line. */
const FAILS = ['groups', 'payday', 'playground', 'ceiling', 'boot', 'cat', 'meter', 'eight', 'bikebus'];
for (const i of fresh('objection')) if (i.law) { const t = TR.lawlines['objection.' + i.id + ' turned']; if (!SRC.objection[i.id].stands) continue; ok(!!t, i.id + ': a claim that can stand needs a row “turned”'); if (t) ok(!!t.holds[0] === !FAILS.includes(i.id), `${i.id}: does the thought hold when the claim stands?`);
  for (let s = 1; s <= 40; s++) { const it = TR.make('objection', i.id, 1, s); if (it.answer === 'stand' && FAILS.includes(i.id)) ok(TR.lines.met({ lines: {} }, it, 'life:' + i.setting, 1, true, true) === null, i.id + ': no place on a line when the thought fails'); } }
/* A line is three puzzles; only the first sentence may hold in all of them, whichever two places come before the case. */
for (const law of ['key', 'order', 'never']) {
  const rest = TR.registry.filter(t => !t.case).flatMap(t => TR.places[t.place].ideas.filter(i => i.law && i.law.id === law && i.law.holds && i.law.holds[0]).map(i => ({ at: TR.hillOf(t.id), h: i.law.holds })));
  for (const f of FORMS) for (const i of fresh(f)) if (i.law && i.law.id === law) for (const { holds: h } of rowsOf(f, i)) if (h[0]) ok(!rest.some((a, x) => rest.some((b, y) => y > x && a.at !== b.at && [1, 2, 3].filter(k => h[k] && a.h[k] && b.h[k]).length > 1)), `${i.id}: another sentence could hold in all three puzzles of a line`);
}
times.sort((a, b) => a - b); console.log(`TR.make ${f2(times[times.length >> 1])} ms, slowest ${times.at(-1).toFixed(0)} ms`); ok(times[times.length >> 1] < 3 && times.at(-1) < 200, 'speed');
end('cases2');
