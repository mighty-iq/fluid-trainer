/* The seventy-seven cases of the third build: node tests/cases3.test.mjs [seeds] [show]
   Checks: every bet worked out a second time from the words on the screen alone (AGAIN: nothing of js/cases/worlds.js is used there) · every number in a sentence of a bet, an objection, a check ·
   what the tests of the second build ask for (one answer, near misses, lengths, words, tricks that read only the options, small words, the longer fact) · the sentences of the laws, also when a claim stands ·
   the new pictures have no holes and stay inside their frame · the small sums stop at anything that isn't one · single findings that must not come back. */
import fs from 'node:fs'; import { load, ok, end } from './load.mjs'; import { FORMS, bank, draws as many, eq, f2, habits, numbers, nums, pictures, sentences, shown, stories } from './cases_shared.mjs';
const TR = load(), SEEDS = +process.argv[2] || 150, SHOW = process.argv[3], K = bank(TR, 'cases3.js', { bet: 29, objection: 30, settle: 16 }, { bet: 32, objection: 30, settle: 15 }), { src, fresh, all } = K;
for (const x of ['tuning', 'toplist', 'bottle']) ok(!all.includes(x), x + ' is left out: the same thought as an old case'); for (const x of ['threelegs', 'leftout', 'handedon', 'doortodoor']) ok(!all.includes(x), x + ' is left out after the review');

/* ---------- every bet once more, from its text alone: [the better side, the numbers its sentences may use] ---------- */
const COUNT = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, twice: 2 }, word = (s, re) => { const m = re.exec(s); if (!m) throw new Error('not found: ' + re + ' in ' + s); return COUNT[m[1].toLowerCase()] || +m[1]; };
/* all lists of 20 throws: how many have a run of heads of at least n; how many have no run of either side above n */
const lists = (n, both) => { const go = (left, side, run) => { const key = left + '|' + side + '|' + run; if (key in memo) return memo[key]; if (!left) return memo[key] = both ? 1 : 0; let s = 0; for (const x of [0, 1]) { const r = x === side ? run + 1 : 1; if (both) s += r > n ? 0 : go(left - 1, x, r); else s += x && r >= n ? 2 ** (left - 1) : go(left - 1, x, r); } return memo[key] = s; }, memo = {}; return go(20, -1, 0); };
const third = s => /a half/.test(s) ? 1 / 2 : /a third/.test(s) ? 1 / 3 : /twice/.test(s) ? 1 : NaN, side = x => x ? 0 : 1;
const AGAIN = {
  coinlists(n, s) { const a = word(s, /has (\w+) heads/), b = word(s, /more than (\w+)/), A = lists(a), B = lists(b, 1); return [side(A > B), [a, 20, Math.round(10000 * A / 2 ** 20), Math.round(10000 * B / 2 ** 20)]]; },
  thirstycar([km, a, a2, b, b2]) { const u = [km / a, km / a2, km / b, km / b2]; return [side(u[0] - u[1] > u[2] - u[3]), [...u, u[0] - u[1], u[2] - u[3]]]; },
  places(n, s, d) { const k = word(d.ask, /^Can (?:all )?(\w+)/); return [side(k <= 9), [1]]; },      // whoever was first can't go up; one from the top to the end lets all others up
  farstart: ([round, d]) => [side(d % round === 0), [d, Math.floor(d / round), d % round]],
  keys(n, s) { const bag = n[0] / n[1], find = n[2] / n[3], still = bag * (1 - find); ok(still * 10 < 1 || eq(still * 10, 6), 'keys: six times, or less than once'); return [side(still > 1 - bag), still * 10 < 1 ? [10, 2] : [10, 6, 2]]; },
  hill([km, up, down, v]) { const a = 60 * km / up, b = 60 * km / down, c = 2 * 60 * km / v; return [side(a + b < c), [a, b, a + b, c]]; },
  mirror(n, s) {      // rays: from the eye to the edges of the mirror and back to the body, or through the window to the street
    const seen = (d, h, far) => h * (d + far) / d; if (/mirror/.test(s)) { const a = seen(1, 40, 1), b = seen(2.5, 40, 2.5); return [side(b > a + 1e-9), [a]]; }
    const a = seen(3, 1, 9), b = seen(1, 1, 9); ok(Number.isInteger(a) && Number.isInteger(b), 'mirror: the bar and the sentence say the same metres'); return [side(b > a), [3, 1, Math.round(a), b]];
  },
  zigzag([e, n], s) { const a = e + n, b = /straight across/.test(s) ? Math.hypot(e, n) : a; return [side(b < a), [a, b, e, n]]; },
  wayback(n, s) { const t = /first (\w+), then (\w+), then (\w+)\./.exec(s).slice(1); return [side(t[2] === 'right'), []]; },
  sticker(n, s) { const all10 = /had all ten right/.test(s), got = / got a sticker/.test(s); return [side(all10 && !got), []]; },
  halfmore([price], s) { const a = price / (1 + third(/gives (.*?) for/.exec(s)[1])), b = price * (1 - third(/takes (.*?) off/.exec(s)[1])); return [side(eq(a, b)), [a, b, price, 1 + third(/gives (.*?) for/.exec(s)[1])]]; },
  dryweek(n, s, d) { const k = word(s, /lasts (\w+) days/), dry = (1 - n[0] / n[1]) ** k, f = nums(/only (.*?)\.$|on about (.*?)\.$/.exec(d.why)[0]); ok(Math.abs(f[0] / f[1] - dry) < 0.03, `dryweek: ${f} is about ${f2(dry)}`); return [side(dry < 0.5), f]; },
  due(n, s) { if (/coin/.test(s)) return [1, [1, 2]]; const blue = n[1], red = n[0] - word(s, /first (\w+) were red/); return [side(blue !== red), [blue, red]]; },
  dryiron([t, N], s) { const same = /side by side/.test(s); return [side(same), [t, N, N * t]]; },
  shortfirst([a, b], s, d) { return [side(/wait as little/.test(d.ask)), /wait as little/.test(d.ask) ? [a, b] : [a + b]]; },
  withmusic: ([a, A, b, B]) => { ok(b > a && b / B >= a / A, 'withmusic: the bigger count is without music'); return [side(!eq(a / A, b / B)), [10 * a / A, 10 * b / B, 10, a, A, b, B]]; },
  snowbus(n, s) { const late = /the bus came late/.test(s), both = /and only then/.test(s); return [side(!late || both), []]; },
  thirdcook([one, t, now]) { ok(now === 2 * one && now <= t, 'thirdcook: two cooks sell what they make'); return [side(3 * one <= t), [3 * one, t]]; },
  ringdebts(n, s) { const back = n[2] || 0; ok(n[2] || /owes \w+ nothing/.test(s), 'ringdebts: the third debt'); return [side(back === 0), [n[0], back, n[0] - back].filter(Boolean)]; },
  fishtank([old, have], s) { const f = 2 ** (s.match(/twice/g) || []).length; return [side(old * f <= have), [old, f, old * f]]; },
  threefortwo([k, , hi, lo]) { const T = [hi, hi, hi, lo, lo, lo], bill = g => T.reduce((a, b) => a + b, 0) - Math.min(...g.map(i => T[i])) - Math.min(...[0, 1, 2, 3, 4, 5].filter(i => !g.includes(i)).map(i => T[i])), bills = []; for (let a = 0; a < 6; a++) for (let b = a + 1; b < 6; b++) for (let c = b + 1; c < 6; c++) bills.push(bill([a, b, c])); const own = bill([0, 1, 2]); ok(k === 3 && own === Math.min(...bills), 'threefortwo: shirts together is the cheapest of all twenty ways'); return [side(Math.max(...bills) > own), [own, Math.max(...bills), hi]]; },
  delivery([b, send, line, socks]) { const x = b + (b < line ? send : 0), y = b + socks + (b + socks < line ? send : 0); return [side(x < y), [x, y, line]]; },
  rounding([to, k, c]) { const near = z => Math.round(z / to) * to, C = Math.round(c * 100), a = near(k * C) / 100, b = k * near(C) / 100; return [side(a < b), [a, b, near(C) / 100, k * C / 100]]; },
  kettle([a, b], s) { const alone = /by itself/.test(s); return [side(alone), alone ? [Math.max(a, b), a + b] : [a + b]]; },
  bothfree([a, b]) { let d = 1; while (d % a || d % b) d++; return [side(d === a * b), [d, a, b, d / a, d / b].concat(d === a * b ? Array.from({ length: d }, (_, i) => i).filter(i => i && i % a === 0) : [])]; },
  twodoors: ([a, b], s) => [side(/one after the other/.test(s)), [a, b, /side by side/.test(s) ? a + b : b]],
  fournights: ([a, b], s) => [side(/each night/.test(s)), [a, b, b - a, b - a + 1]],
  hotroom: ([i, o]) => [side(o < i), [i, o]],
  twodice(n, s, d) { const [x, y] = nums(d.ask), T = /one die/.test(s) ? [1, 2, 3, 4, 5, 6] : [1, 2, 3, 4, 5, 6].flatMap(i => [1, 2, 3, 4, 5, 6].map(j => i + j)), c = z => T.filter(q => q === z).length; if (!/one die/.test(s)) { ok(c(x) === 6 && COUNT[/only (\w+)\./.exec(d.why)[1]] === c(y), 'twodice: the ways'); } return [side(c(x) !== c(y)), [x, y, 1, 6, 2, 5]]; },
  stairlight([u, d]) { let on = false; for (let i = 0; i < u + d; i++) on = !on; return [side(on), [u + d]]; },
  cutchoose: (n, s) => [side(/Then the one who cut may/.test(s)), []],
  risehalf([b0, b1, r0, r1]) { ok(eq(b1 / b0, 1.5) && eq(r1 / r0, 1.1), 'risehalf: a half and a tenth'); return [side(b1 - b0 > r1 - r0), [b1 - b0, r1 - r0]]; }
};
const ZERO = { coinlists: /one$/, thirstycar: /one$/, places: /^Yes/, farstart: /same line/, keys: /bag/, hill: 'A', mirror: /^Yes/, zigzag: 'B', wayback: /^Left/, sticker: /^Yes/, halfmore: /same/, dryweek: /^Rain on/, due: /^(Tails|A blue)/, dryiron: 'low', shortfirst: / first$/, withmusic: /^Without/, snowbus: /sure/, thirdcook: /^60/, ringdebts: /^10/, fishtank: /^Yes/, threefortwo: /^Shirts/, delivery: /^Without/, rounding: /^One/, kettle: /first$/, bothfree: /^After/, twodoors: /^Only/, fournights: 'low', hotroom: /^Open/, twodice: /^A /, stairlight: /^Yes/, cutchoose: /^One/, risehalf: /pass/ };
const zero = (id, d) => { const z = ZERO[id]; return z === 'low' ? (nums(d.opts[0])[0] < nums(d.opts[1])[0] ? 0 : 1) : z === 'A' ? d.opts.indexOf(/away\. (\p{L}+) rides/u.exec(d.text)[1]) : z === 'B' ? d.opts.findIndex(o => o !== 'Both the same') : d.opts.findIndex(o => z.test(o)); };

/* ---------- objections and checks with numbers: what may be said ---------- */
const FACT = {
  shuffle: d => { ok(eq((10 - 1) / (100 - 1), 1 / 11), 'one song in eleven'); return []; },
  twotests(d, f) { const [p, , q] = nums(d.text), [a, b] = nums(f); return b ? [p * a / 10, q * b / 10, p * a / 10 + q * b / 10, a + b] : [p * 10, q * 10]; }, walkers(d, f) { const [a, b] = nums(f); return b ? [a / 2, b / 3] : []; }, counter(d) { const [a, b] = nums(d.text); return [1000 - a + b, 1000 - a]; }, twicewarm(d, f) { const own = nums(d.text).map(c => c * 9 / 5 + 32); ok(TR.same(own, nums(f)), 'twicewarm: the other scale'); return own; },
  bars: (d, f) => { const [z, a, b] = nums(f); if (z === 90000) ok(eq((b - z) / (a - z), 2), 'bars: twice as high'); else ok(eq(nums(f)[1] / nums(f)[0], 2), 'bars: from zero twice as high'); return []; },
  fivefridays() { let n = 0, julys = []; for (let y = 2000; y < 2400; y++) for (const m of [0, 2, 4, 6, 7, 9, 11]) { const c = {}; for (let q = 1; q <= 31; q++) { const x = new Date(Date.UTC(y, m, q)).getUTCDay(); c[x] = (c[x] || 0) + 1; } const has = c[5] === 5 && c[6] === 5 && c[0] === 5; ok(has === (new Date(Date.UTC(y, m, 1)).getUTCDay() === 5), 'fivefridays: exactly the long months that start on a Friday'); if (has) { n++; if (m === 6) julys.push(y); } } ok(n / 400 > 0.9 && n / 400 < 1.1, 'about one such month a year: ' + n / 400); ok(Math.max(...julys.slice(1).map((y, i) => y - julys[i])) <= 12, 'such a July every few years'); return [31]; },
  otherqueue: () => [1, 3]
};
{ const f = FACT.fivefridays; let once = null; FACT.fivefridays = () => once = once || f(); }      // four hundred years of months, once
const N = numbers(TR, AGAIN, zero, FACT);
for (let s = 1; s <= 60; s++) { const d = TR.make('settle', 'busevery', 1, s).data; for (const c of d.checks) { const [h, m] = /(\d+):(\d+)/.exec(c.q).slice(1).map(Number); d.sides.forEach((x, i) => ok((c.r[i] === 'A bus comes.') === ((h * 60 + m) % nums(x)[0] === 0), `busevery: ${c.q} ${x} ${c.r[i]}`)); } }

/* ---------- the worlds ---------- */
const V = TR.caseViews;
const fails = f => { try { f(); return false; } catch (e) { return true; } };
{ const c = TR.caseCalc; ok(c(['+', 1, ['*', 2, 3], ['-', 9, 4]]) === 12 && c(['/', 3, ['/', 3, 2]]) === 2 && c(['min', 20, 5]) === 5 && c(['beside', 4, 4]) === 4, 'small sums'); for (const x of ['1+1', ['alert', 1], ['constructor', 1], ['__proto__', 1], ['toString', 1], [], ['+'], null, undefined, { v: 1 }, NaN, ['+', 1, '2']]) ok(fails(() => c(x)), 'not a sum, and it stops: ' + JSON.stringify(x));
  for (const p of [{ v: [1, 1], ask: 'more' }, { v: [2, 2], ask: 'less' }, { v: [1, 2], ask: 'x' }]) ok(fails(() => TR.caseWorlds.sure(Object.assign({ do: 'sums' }, p))), 'no clear side, and it stops'); const go = (v, ask, e) => TR.caseWorlds.sure({ do: 'sums', v, ask, eq: e }).better; ok(go([2, 1], 'more') === 0 && go([2, 1], 'less') === 1 && go([1, 1], 'fits') === 0 && go([2, 1], 'fits') === 1 && go([1, 1], 'same', 1) === 1 && go([1, 2], 'same', 1) === 0, 'the four questions');
  const code = fs.readFileSync(new URL('../js/cases/worlds.js', import.meta.url), 'utf8'); ok(!/\beval\b|new Function|Function\(/.test(code), 'no string is run as code'); }
for (const f of ['bet']) for (const i of TR.places[f].ideas.slice(0, 8)) ok(!V[TR.make(f, i.id, 1, 5).data.world.view], i.id + ': an old picture keeps its name');
pictures(K);

/* ---------- every case ---------- */
stories(K, { SEEDS, SHOW, ...N, stands: 0.28 });
console.log(`numbers in sentences checked: ${N.count.bets + N.count.facts}`); ok(N.count.bets > SEEDS * 90 && N.count.facts > SEEDS * 10, 'numbers were checked: ' + JSON.stringify(N.count));

/* ---------- Show me: one sentence for every case ---------- */
shown(K);

/* ---------- the findings of the first review (25 December 2026): none of them may come back ---------- */
{ const draws = (f, id, n) => many(TR, f, id, n), text = d => JSON.stringify(d), S = src.settle, O = src.objection, B = src.bet;
  const SECOND = { letterbox: /their car/, sureway: /how long have/, newnumbers: /how fast/, askalone: /alone to tell/, softtyre: /from both sides/, onekilo: /Count the apples/, catsill: /next rainy day/ };      // a check that could tell the two stories apart as well
  for (const id in SECOND) ok(!draws('settle', id).some(it => it.data.checks.some(c => SECOND[id].test(c.q))), id + ': a second good check');
  ok(!S.letterbox.law, 'letterbox: a full box is no silence'); ok(/^Tight at once/.test(O.screws.claim), 'screws: the claim is about tightening, not about which screw comes first');
  for (const it of draws('objection', 'shuffle')) { const per = +/(\d+) by each/.exec(it.data.text)[1], all = /all (\d+) songs/.exec(it.data.facts.join(' ')); ok(!all || +all[1] <= per, 'shuffle: more songs by one singer than there are'); }
  for (const it of draws('bet', 'keys')) ok(/In the jacket: 2\./.test(it.data.why) && /in the bag (6 times|less than once)/.test(it.data.why), 'keys: the reason weighs both places'); ok(/there \{f\}/.test(B.keys.text), 'keys: found there');
  for (const it of draws('bet', 'twodoors')) ok((it.data.pic === 'doors') === /side by side/.test(it.data.text), 'twodoors: the picture shows how the doors stand'); for (const it of draws('bet', 'fishtank')) ok((it.data.pic === 'tanklow') === /no higher/.test(it.data.text), 'fishtank: the picture is as high as the text says');
  for (const it of draws('bet', 'twodice')) ok((it.data.pic === 'dice') === /two dice/.test(it.data.text), 'twodice: one die or two');
  for (const [f, id, no] of [['objection', 'screws', 'repairs'], ['objection', 'allabove', 'food'], ['objection', 'standup', 'film'], ['objection', 'record', 'die'], ['settle', 'westsky', 'weather'], ['bet', 'bothfree', 'calendar'], ['bet', 'fournights', 'calendar']]) ok(src[f][id].pic && src[f][id].pic !== no, id + ': a picture of something else');
  ok(/Not because there are two ways/.test(O.oneintwo.whyStands), 'oneintwo: a right number for a wrong reason'); for (const it of draws('settle', 'lunchqueue')) ok(/wait at times/.test(it.data.checks[it.answer].q) ? /has to wait/.test(it.data.say) : /queue/.test(it.data.say), 'lunchqueue: the words belong to the check');
  for (const id of ['hamster', 'westsky']) ok(/^What tells/.test(S[id].ask), id + ': the question fits every check'); ok(B.withmusic.law.id === 'many', 'withmusic: out of how many'); ok(!text(O.standup).includes('tallest'), 'standup: a tall one does see more');
  for (const [id, no] of [['bars', /another thing/], ['reports', /nearly as old/], ['onethrow', /Once\./]]) ok(!O[id].near.some(x => no.test(x[1])), id + ': a reply that is false when the claim stands');
  for (const [id, old] of Object.entries({ catsill: 'called', snowbus: 'grey', readmail: 'timetable', withmusic: 'bikes' })) ok((TR.cases.twins || {})[id]?.includes(old) && TR.cases.twins[old].includes(id), id + ': kept apart from ' + old);
  habits(K); }

/* ---------- the check after the fixes, and the third new player (25 December 2026) ---------- */
{ const O = src.objection, S = src.settle, B = src.bet, says = (c, re) => re.test(JSON.stringify(c)); ok(/nearly every time/.test(O.onethrow.claim), 'onethrow: nine of ten is not “any time”'); ok(!says(B.places.law, /Nine teams would/), 'places: only one team has to stay or fall'); ok(!says(O.sixgreen.law, /Street lights/), 'sixgreen: traffic lights do change'); ok(!says(S.sureway.same, /once more, a bit later/), 'sureway: who makes it up may say something else later');
  ok(/lose in the end/.test(B.ringdebts.ask), 'ringdebts: what is lost, not what is paid'); ok(!says(O.fivefridays.near, /July has 31 days, with/), 'fivefridays: no rule for every July'); ok(!says(S.letterbox.same, /lives below/), 'letterbox: who lives below hears steps'); ok(!says(S.whowrote.split, /number of the message/), 'whowrote: a number from the own book'); ok(!B.bothfree.opts.includes('Sooner'), 'bothfree: sooner than what');
  for (const f of ['objection', 'box']) ok(/^The Voice is always sure/.test(TR.scripted(f, 'controls').guide[0].say), f + ': the guided puzzle says who the Voice is'); }

/* ---------- the sentences of a law ---------- */
sentences(K, ['fivefridays', 'twicewarm', 'lightning', 'farsun', 'dogyears']);      // claims that can't be true in any version
for (const id of ['threefortwo', 'due']) ok(!TR.places.bet.ideas.find(i => i.id === id).law, id + ' carries no law'); ok(!TR.places.bet.ideas.find(i => i.id === 'ringdebts').law, 'ringdebts carries no law');
end('cases3');
