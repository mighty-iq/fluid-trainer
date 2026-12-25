/* The eighty-one cases of the third build: node tests/cases3.test.mjs [seeds] [show]
   Checks: every bet worked out a second time from the words on the screen alone (AGAIN: nothing of js/cases/worlds.js is used there) · every number in a sentence of a bet, an objection, a check ·
   what the tests of the second build ask for (one answer, near misses, lengths, words, tricks that read only the options, small words, the longer fact) · the sentences of the laws, also when a claim stands ·
   the new pictures have no holes and stay inside their frame · the small sums stop at anything that isn't one · single findings that must not come back. */
import { load, ok, end } from './load.mjs';
const TR = load(), FORMS = ['bet', 'objection', 'settle'], SEEDS = +process.argv[2] || 150, SHOW = process.argv[3], words = s => s.trim().split(/\s+/).length, f2 = x => x.toFixed(2);
const BEFORE = { bet: 29, objection: 30, settle: 16 }, NEW = { bet: 34, objection: 32, settle: 15 }, fresh = f => TR.places[f].ideas.slice(BEFORE[f], BEFORE[f] + NEW[f]);
const all = FORMS.flatMap(f => TR.places[f].ideas.map(i => i.id)); ok(new Set(all).size === all.length, 'every id once'); for (const f of FORMS) ok(fresh(f).length === NEW[f], f + ': number of cases');
for (const x of ['tuning', 'toplist', 'bottle']) ok(!all.includes(x), x + ' is left out: the same thought as an old case');

/* ---------- every bet once more, from its text alone: [the better side, the numbers its sentences may use] ---------- */
const COUNT = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, twice: 2 }, nums = s => (String(s).match(/\d+(?:[.,:]\d+)*/g) || []).map(x => /^\d{1,3}(,\d{3})+$/.test(x) ? +x.replace(/,/g, '') : x.includes(':') ? x : +x), word = (s, re) => { const m = re.exec(s); if (!m) throw new Error('not found: ' + re + ' in ' + s); return COUNT[m[1].toLowerCase()] || +m[1]; };
/* all lists of 20 throws: how many have a run of heads of at least n; how many have no run of either side above n */
const lists = (n, both) => { const go = (left, side, run) => { const key = left + '|' + side + '|' + run; if (key in memo) return memo[key]; if (!left) return memo[key] = both ? 1 : 0; let s = 0; for (const x of [0, 1]) { const r = x === side ? run + 1 : 1; if (both) s += r > n ? 0 : go(left - 1, x, r); else s += x && r >= n ? 2 ** (left - 1) : go(left - 1, x, r); } return memo[key] = s; }, memo = {}; return go(20, -1, 0); };
const third = s => /a half/.test(s) ? 1 / 2 : /a third/.test(s) ? 1 / 3 : /twice/.test(s) ? 1 : NaN, eq = (a, b) => Math.abs(a - b) < 1e-9, side = x => x ? 0 : 1;
const AGAIN = {
  coinlists(n, s) { const a = word(s, /has (\w+) heads/), b = word(s, /more than (\w+)/), A = lists(a), B = lists(b, 1); return [side(A > B), [a, 20, Math.round(10000 * A / 2 ** 20), Math.round(10000 * B / 2 ** 20)]]; },
  thirstycar([km, a, a2, b, b2]) { const u = [km / a, km / a2, km / b, km / b2]; return [side(u[0] - u[1] > u[2] - u[3]), [...u, u[0] - u[1], u[2] - u[3]]]; },
  places(n, s, d) { const k = word(d.ask, /^Can (?:all )?(\w+)/); return [side(k <= 9), [1]]; },      // whoever was first can't go up; one from the top to the end lets all others up
  farstart: ([round, d]) => [side(d % round === 0), [d, Math.floor(d / round), d % round]],
  keys(n, s) { const bag = n[0] / n[1], find = n[2] / n[3], still = bag * (1 - find); return [side(still > 1 - bag), [n[3] - n[2], n[3], n[2]]]; },
  hill([km, up, down, v]) { const a = 60 * km / up, b = 60 * km / down, c = 2 * 60 * km / v; return [side(a + b < c), [a, b, a + b, c]]; },
  mirror(n, s) {      // rays: from the eye to the edges of the mirror and back to the body, or through the window to the street
    const seen = (d, h, far) => h * (d + far) / d; if (/mirror/.test(s)) { const a = seen(1, 40, 1), b = seen(2.5, 40, 2.5); return [side(b > a + 1e-9), [a]]; }
    const a = seen(3, 1, 10), b = seen(1, 1, 10); return [side(b > a), [3, 1, Math.round(a), b]];
  },
  zigzag([e, n], s) { const a = e + n, b = /straight across/.test(s) ? Math.hypot(e, n) : a; return [side(b < a), [a, b, e, n]]; },
  wayback(n, s) { const t = /first (\w+), then (\w+), then (\w+)\./.exec(s).slice(1); return [side(t[2] === 'right'), []]; },
  sticker(n, s) { const all10 = /had all ten right/.test(s), got = / got a sticker/.test(s); return [side(all10 && !got), []]; },
  halfmore([price], s) { const a = price / (1 + third(/gives (.*?) for/.exec(s)[1])), b = price * (1 - third(/takes (.*?) off/.exec(s)[1])); return [side(eq(a, b)), [a, b, price, 1 + third(/gives (.*?) for/.exec(s)[1])]]; },
  dryweek(n, s, d) { const k = word(s, /lasts (\w+) days/), dry = (1 - n[0] / n[1]) ** k, f = nums(/only (.*?)\.$|on about (.*?)\.$/.exec(d.why)[0]); ok(Math.abs(f[0] / f[1] - dry) < 0.03, `dryweek: ${f} is about ${f2(dry)}`); return [side(dry < 0.5), f]; },
  due(n, s) { if (/coin/.test(s)) return [1, [1, 2]]; const blue = n[1], red = n[0] - word(s, /first (\w+) were red/); return [side(blue !== red), [blue, red]]; },
  dryiron([t, N], s) { const same = /side by side/.test(s); return [side(same), [t, N, N * t]]; },
  shortfirst([a, b], s, d) { return [side(/wait as little/.test(d.ask)), /wait as little/.test(d.ask) ? [a, b] : [a + b]]; },
  withmusic: ([a, A, b, B]) => [side(!eq(a / A, b / B)), [10 * a / A, 10 * b / B, 10, a, A]],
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
  handedon: (n, s) => [side(/taller|older/.test(s)), []],
  stairlight([u, d]) { let on = false; for (let i = 0; i < u + d; i++) on = !on; return [side(on), [u + d]]; },
  cutchoose: (n, s) => [side(/Then the one who cut may/.test(s)), []],
  doortodoor(n, s) { const a = word(s, /plane: (\w+) hour/) + n[0] + word(s, /and (\w+) hour from/); return [side(a < n[1]), [a, n[1]]]; },
  risehalf([b0, b1, r0, r1]) { ok(eq(b1 / b0, 1.5) && eq(r1 / r0, 1.1), 'risehalf: a half and a tenth'); return [side(b1 - b0 > r1 - r0), [b1 - b0, r1 - r0]]; }
};
const ZERO = { coinlists: /one$/, thirstycar: /one$/, places: /^Yes/, farstart: /same line/, keys: /bag/, hill: 'A', mirror: /^Yes/, zigzag: 'B', wayback: /^Left/, sticker: /^Yes/, halfmore: /same/, dryweek: /^Rain on/, due: /^(Tails|A blue)/, dryiron: 'low', shortfirst: / first$/, withmusic: /^Yes/, snowbus: /sure/, thirdcook: /^60/, ringdebts: /^10/, fishtank: /^Yes/, threefortwo: /^Shirts/, delivery: /^Without/, rounding: /^One/, kettle: /first$/, bothfree: /^After/, twodoors: /^Only/, fournights: 'low', hotroom: /^Open/, twodice: /^A /, handedon: /^Yes/, stairlight: /^Yes/, cutchoose: /^One/, doortodoor: /plane/, risehalf: /pass/ };
let checked = 0; const strip = s => s.replace(/^.*? was the better bet\. /, '');
function again(id, d, answer) {
  const [better, may] = AGAIN[id](nums(d.text), d.text, d), z = ZERO[id], who = /^(\p{L}+) (?:rides|walks)|\. (\p{L}+) rides/u.exec(d.text);
  const zero = z === 'low' ? (nums(d.opts[0])[0] < nums(d.opts[1])[0] ? 0 : 1) : z === 'A' ? d.opts.indexOf(/away\. (\p{L}+) rides/u.exec(d.text)[1]) : z === 'B' ? d.opts.findIndex(o => o !== 'Both the same') : d.opts.findIndex(o => z.test(o));
  ok(zero >= 0 && d.sides[zero] === 0, id + ': the options are where they should be'); ok(answer === d.sides.indexOf(better), `${id}: worked out again, the better side is ${better}: ${d.text}`);
  const w = TR.caseWorlds[d.world.model](d.world.p, d.world.seed), own = new Set([...may, ...nums(d.text), ...(d.world.model === 'start' ? [100 - w.tally[better]] : [])].map(x => String(Math.round(x * 100) / 100)));
  for (const [k, s] of [['say', d.say], ['why', d.why], ['miss', d.miss]]) for (const x of nums(strip(s))) { checked++; ok(own.has(String(x)), `${id}: the number ${x} in ${k}: ${s}`); }
}

/* ---------- objections and checks with numbers: what may be said ---------- */
const FACT = {
  shuffle: d => { ok(eq((10 - 1) / (100 - 1), 1 / 11), 'one song in eleven'); return []; },
  twotests(d, f) { const [p, , q] = nums(d.text), [a, b] = nums(f); return b ? [p * a / 10, q * b / 10, p * a / 10 + q * b / 10, a + b] : [p * 10, q * 10]; }, walkers(d, f) { const [a, b] = nums(f); return b ? [a / 2, b / 3] : []; }, counter(d) { const [a, b] = nums(d.text); return [1000 - a + b, 1000 - a]; }, twicewarm(d, f) { const own = nums(d.text).map(c => c * 9 / 5 + 32); ok(TR.same(own, nums(f)), 'twicewarm: the other scale'); return own; },
  bars: (d, f) => { const [z, a, b] = nums(f); if (z === 90000) ok(eq((b - z) / (a - z), 2), 'bars: twice as high'); else ok(eq(nums(f)[1] / nums(f)[0], 2), 'bars: from zero twice as high'); return []; },
  fivefridays() { let n = 0, julys = []; for (let y = 2000; y < 2400; y++) for (const m of [0, 2, 4, 6, 7, 9, 11]) { const c = {}; for (let q = 1; q <= 31; q++) { const x = new Date(Date.UTC(y, m, q)).getUTCDay(); c[x] = (c[x] || 0) + 1; } const has = c[5] === 5 && c[6] === 5 && c[0] === 5; ok(has === (new Date(Date.UTC(y, m, 1)).getUTCDay() === 5), 'fivefridays: exactly the long months that start on a Friday'); if (has) { n++; if (m === 6) julys.push(y); } } ok(n / 400 > 0.9 && n / 400 < 1.1, 'about one such month a year: ' + n / 400); ok(Math.max(...julys.slice(1).map((y, i) => y - julys[i])) <= 12, 'such a July every few years'); return [31]; },
  otherqueue: () => [1, 3]
};
let told = 0; const said = (id, d, it) => { const key = it.answer === 'stand' ? it.trap.answer : it.answer, may = new Set([...(FACT[id] ? (id === 'fivefridays' ? (FACT.once = FACT.once || FACT[id]()) : FACT[id](d, d.facts[key])) : []), ...nums(d.text), ...nums(d.claim), ...nums(d.facts[key])].map(String)); for (const s of [d.say, d.why]) for (const x of nums(s)) { told++; ok(may.has(String(x)), `${id}: the number ${x}: ${s}`); } };
for (let s = 1; s <= 60; s++) { const d = TR.make('settle', 'busevery', 1, s).data; for (const c of d.checks) { const [h, m] = /(\d+):(\d+)/.exec(c.q).slice(1).map(Number); d.sides.forEach((x, i) => ok((c.r[i] === 'A bus comes.') === ((h * 60 + m) % nums(x)[0] === 0), `busevery: ${c.q} ${x} ${c.r[i]}`)); } }

/* ---------- the worlds ---------- */
const V = TR.caseViews, src = {}; { const text = (await import('node:fs')).readFileSync(new URL('../data/cases3.js', import.meta.url), 'utf8'), keep = TR.cases.add; TR.cases.add = (form, list) => { src[form] = Object.fromEntries(list.map(c => [c.id, c])); }; new Function(text)(); TR.cases.add = keep; }
const fails = f => { try { f(); return false; } catch (e) { return true; } };
{ const c = TR.caseCalc; ok(c(['+', 1, ['*', 2, 3], ['-', 9, 4]]) === 12 && c(['/', 3, ['/', 3, 2]]) === 2 && c(['min', 20, 5]) === 5 && c(['beside', 4, 4]) === 4, 'small sums'); for (const x of ['1+1', ['alert', 1], ['constructor', 1], ['__proto__', 1], ['toString', 1], [], ['+'], null, undefined, { v: 1 }, NaN, ['+', 1, '2']]) ok(fails(() => c(x)), 'not a sum, and it stops: ' + JSON.stringify(x));
  for (const p of [{ v: [1, 1], ask: 'more' }, { v: [2, 2], ask: 'less' }, { v: [1, 2], ask: 'x' }]) ok(fails(() => TR.caseWorlds.sure(Object.assign({ do: 'sums' }, p))), 'no clear side, and it stops'); const go = (v, ask, e) => TR.caseWorlds.sure({ do: 'sums', v, ask, eq: e }).better; ok(go([2, 1], 'more') === 0 && go([2, 1], 'less') === 1 && go([1, 1], 'fits') === 0 && go([2, 1], 'fits') === 1 && go([1, 1], 'same', 1) === 1 && go([1, 2], 'same', 1) === 0, 'the four questions');
  const code = (await import('node:fs')).readFileSync(new URL('../js/cases/worlds.js', import.meta.url), 'utf8'); ok(!/\beval\b|new Function|Function\(/.test(code), 'no string is run as code'); }
for (const f of ['bet']) for (const i of TR.places[f].ideas.slice(0, 8)) ok(!V[TR.make(f, i.id, 1, 5).data.world.view], i.id + ': an old picture keeps its name');
const box = s => { const m = /viewBox="0 0 ([\d.]+) ([\d.]+)"/.exec(s), [w, h] = [+m[1], +m[2]]; let out = null; for (const t of s.matchAll(/<text x="(-?[\d.]+)" y="(-?[\d.]+)"(?: class="([^"]*)")?(?: text-anchor="(\w+)")?>([^<]*)</g)) { const x = +t[1], y = +t[2], big = /big/.test(t[3] || ''), sm = /sm|in\b/.test(t[3] || ''), L = t[5].replace(/&\w+;/g, 'x').length * (big ? 8.6 : sm ? 6 : 7.1), a = t[4] === 'middle' ? x - L / 2 : t[4] === 'end' ? x - L : x; if (a < -5 || a + L > w + 5 || y < 7 || y > h + 3) out = `${t[5]} at ${x},${y} in ${w}×${h}`; } for (const t of s.matchAll(/<(?:rect x|circle cx)="(-?[\d.]+)"/g)) if (+t[1] < -2 || +t[1] > w + 2) out = 'a mark at ' + t[1]; return out; };
for (const i of fresh('bet')) { const c = src.bet[i.id], sides = new Set(c.rows.map(r => r.better)); ok(sides.size === 2, i.id + ': each side is right in some row'); ok(c.rows.some(r => r.better !== r.impulse), i.id + ': the first impulse is wrong somewhere');
  c.rows.forEach((r, n) => { let it = null; for (let s = 1; s < 400 && !it; s++) { const x = TR.make('bet', i.id, 1, s); if (TR.same(x.data.world.p, r.p) && x.data.sides[x.answer] === r.better) it = x; } if (!ok(it, `${i.id}, row ${n + 1}: is dealt`)) return; const w = it.data.world;
    if (w.model === 'start') { let good = 0, low = 1e9; for (let s = 0; s < 300; s++) { const x = TR.caseWorlds.start(w.p, s * 7 + 1); if (x.better === r.better) good++; low = Math.min(low, x.tally[r.better] / Math.max(1, x.tally[1 - r.better])); } ok(good === 300 && low >= 1.25, `${i.id}: right side ahead in ${good} of 300 worlds, at least ${f2(low)} times`); return; }
    if (!ok(V[w.view], `${i.id}: a view ${w.view}`)) return; ok(TR.caseWorlds.sure(w.p).better === r.better, `${i.id}: counted out`);
    for (const flip of [[0, 1], [1, 0]]) for (const b of [{ w: 336, h: 96 }, { w: 336, h: 130 }, { w: 256, h: 150 }, { w: 300, h: 215 }, { w: 470, h: 290 }]) for (let k = 0; k <= 20; k++) { const d = Object.assign({}, it.data, { sides: flip }), s = V[w.view](d, TR.caseWorlds.sure(w.p), k, Object.assign({ last: k === 20 }, b)); if (!ok(/^<svg[\s\S]*<\/svg>$/.test(s) && !/NaN|undefined|Infinity|\{/.test(s), `${i.id}: a hole in picture ${k} at ${b.w}×${b.h}`)) return; const o = box(s); if (!ok(!o, `${i.id}, row ${n + 1}, picture ${k}: ${o}`)) return; } }); }

/* ---------- every case ---------- */
const most = {}, times = [], banned = /doctor|disease|cancer|pill|medicine|church|god|pray|vote|election|party|president|war\b|beer|wine|drunk|\bkill|gun\b|\bsick\b|\bill\b|hospital|garden|plant|flower|choir|orchestra|librar|museum|volunteer|attribute|relation|invariant|hypothesis/i, settings = {};
const overlap = o => { const w = o.map(x => new Set(x.toLowerCase().match(/\p{L}+/gu))); return w.map((a, i) => w.reduce((t, b, j) => i === j ? t : t + [...a].filter(y => b.has(y)).length / a.size, 0)); };
const tricks = {
  first: () => 0, last: o => o.length - 1, longest: o => o.reduce((b, x, i) => x.length > o[b].length ? i : b, 0), shortest: o => o.reduce((b, x, i) => x.length < o[b].length ? i : b, 0), numbers: o => { const n = o.map(x => (x.match(/\d/g) || []).length); return n.indexOf(Math.max(...n)); },
  odd: o => { const s = overlap(o); return s.indexOf(Math.min(...s)); }, usual: o => { const s = overlap(o); return s.indexOf(Math.max(...s)); }, no: o => { const i = o.findIndex(x => /\b(no|not|nobody|only|without|never|doesn’t|can’t)\b/i.test(x)); return i < 0 ? 0 : i; },
  same: o => Math.max(0, o.findIndex(x => /same|difference/i.test(x))),
  story: (o, d) => { const w = new Set((d.text + ' ' + (d.claim || '')).toLowerCase().match(/\p{L}+/gu)); const s = o.map(x => { const a = x.toLowerCase().match(/\p{L}+/gu) || ['']; return a.filter(y => w.has(y)).length / a.length; }); return s.indexOf(Math.max(...s)); }
};
for (const form of FORMS) {
  const P = TR.places[form], T = {}, S = { n: 0, stands: 0, like: 0 };
  for (const i of fresh(form)) {
    const seen = new Set(), heard = new Set(); settings[i.setting] = (settings[i.setting] || 0) + 1; ok(TR.cases.settings.includes(i.setting), 'setting ' + i.setting); ok(i.lv[0] === 1 && i.lv[1] === 12 && i.say, i.id + ': levels and the thought');
    for (let s = 1; s <= SEEDS; s++) {
      const level = 1 + s % 12, t = performance.now(), it = TR.make(form, i.id, level, s); times.push(performance.now() - t); if (!ok(it, `${i.id} ${s}: an item`)) continue;
      const d = it.data, bad = TR.lint(it), n = words(d.text) + (d.claim ? words(d.claim) : 0), texts = [it.ask, d.text, d.claim, d.say, d.why, d.miss, d.world && d.world.cap, ...(d.replies || []), ...(d.opts || d.facts || d.checks.flatMap(x => [x.q, ...x.r])), ...(d.sides || []).filter(x => typeof x === 'string')].filter(Boolean);
      ok(!bad.length, `${it.recipe}: ${bad.join('; ')}`); ok(TR.same(TR.remake(it.recipe), it), it.recipe + ' rebuilds'); ok(n <= 32, `${i.id}: ${n} words: ${d.text}`); most[i.id] = Math.max(most[i.id] || 0, n); ok(it.setting === i.setting && it.caseId === i.id, 'setting and caseId'); ok(!/undefined/.test(TR.cases.picture(d.pic)), i.id + ': a picture');
      for (const x of texts) { if (heard.has(x)) continue; heard.add(x); ok(!banned.test(x), i.id + ': a word to avoid: ' + x); ok(!/[{}"']|undefined|NaN|\s\s|[–—]/.test(x), i.id + ': a hole, a dash or a straight quote: ' + x); ok(/^[\p{Lu}\d“−]/u.test(x), i.id + ': starts small: ' + x); }
      if (it.law) for (const x of TR.laws[it.law.id].names.concat(TR.laws[it.law.id].say)) ok(!(d.text + it.ask).toLowerCase().includes(x.toLowerCase().replace(/\.$/, '')), i.id + ': names its law');
      seen.add(JSON.stringify(d)); const o = d.opts || d.facts || d.checks.map(x => x.q); S.n++; ok(new Set(o).size === o.length, i.id + ': two options are the same'); ok(words(strip(d.why)) <= 25, i.id + ': a long reason: ' + d.why);
      if (form === 'bet') { ok(it.retry === false, 'one try'); ok(/ was the better bet\. /.test(d.say) && d.why.split(' was the better bet')[0] === d.say.split(' was the better bet')[0], i.id + ': the verdict: ' + d.say); ok(!/\b0 of\b|\b0 times|only 0\b/.test(d.miss), i.id + ': none of a hundred: ' + d.miss); again(i.id, Object.assign({ ask: it.ask }, d), it.answer); }
      if (form === 'objection') {
        ok(d.facts.length === 4 && d.facts.every(x => x.length <= 63), i.id + ': a long fact: ' + d.facts.find(x => x.length > 63)); if (it.answer === 'stand') S.stands++; ok(!d.facts.some(x => /^(And|But|So|Only this)\b/.test(x)), i.id + ': a fact that sounds like an answer: ' + d.facts); said(i.id, d, it);
        const near = d.replies.findIndex(Boolean), key = it.answer === 'stand' ? it.trap.answer : it.answer; ok(d.replies.filter(Boolean).length === 1 && near !== key, i.id + ': one near miss beside the fact that matters'); ok(words(d.replies[near]) <= 14, i.id + ': the answer to the near miss: ' + d.replies[near]);
        const hear = a => P.run(it, a, P.fill(it, a)).say; ok(hear(near) === d.replies[near] && (it.answer !== 'stand' || /speaks for the Voice/.test(hear(key))) && [0, 1, 2, 3].filter(a => a !== near && a !== key).every(a => hear(a) === 'True. But that doesn’t show it.'), i.id + ': what is said after a wrong fact');
        const W = new Set((d.claim + ' ' + d.text).toLowerCase().match(/\p{L}{4,}/gu)), like = d.facts.map(x => (x.toLowerCase().match(/\p{L}{4,}/gu) || []).filter(y => W.has(y)).length); S.like += like.indexOf(Math.max(...like)) === it.answer ? 1 : 0;
      }
      if (i.law) { const L = TR.lines.law(it), own = src[form][i.id].law; ok(it.law && L && L.holds.length === 4, i.id + ': the law of the puzzle'); if (it.law.turned && own.turned) ok(TR.same(L.holds, own.turned.holds) && TR.same(L.breaks, own.turned.breaks), i.id + ': turned, it reads its own row'); if (!it.law.turned) ok(TR.same(L.holds, own.holds), i.id + ': the plain row'); ok(!it.law.turned || own.turned, i.id + ': a turned puzzle needs sentences of its own'); if (!L.holds[0]) ok(TR.lines.met({ lines: {} }, it, 'life:' + i.setting, 1, true, true) === null, i.id + ': no place on a line when the thought fails'); } else ok(!it.law, i.id + ': no law');
      if (form === 'settle') { ok(d.checks.filter(x => x.r[0] !== x.r[1]).length === 1 && d.checks[it.answer].r[0] !== d.checks[it.answer].r[1], it.recipe + ': exactly one check tells them apart'); ok(d.checks.length === 3, 'three checks'); ok(d.checks.every(x => x.q.length <= 63 && x.r.every(y => words(y) <= 5)), i.id + ': a long check or result: ' + JSON.stringify(d.checks)); }
      for (const k in tricks) T[k] = (T[k] || 0) + (tricks[k](o, d) === it.answer ? 1 : 0);
      if (s <= 20) for (const a of form === 'objection' ? [0, 1, 2, 3, 'stand'] : o.map((_, j) => j)) { const r = P.run(it, a, P.fill(it, a)), right = a === it.answer; ok(r.end === (right ? 'right' : 'breaks') && r.steps.every((x, j) => x.ok === (right || j < r.steps.length - 1)), i.id + ': the run'); ok(words(r.say) <= 14, `${i.id}: say, ${words(r.say)} words: ${r.say}`); ok(!r.steps.some(x => /NaN|undefined/.test(x.show || '')), i.id + ': a hole in the run'); }
      if (SHOW && (SHOW === 'show' || SHOW === i.id) && s <= 4) console.log(`\n${i.id} ${d.text}${d.claim ? ' >> ' + d.claim : ''}\n  ${it.ask}\n  ${o.map((x, j) => (j === it.answer ? '* ' : '- ') + x).join('\n  ')}${it.answer === 'stand' ? '\n  * none' : ''}\n  > ${d.say}\n  > ${d.why}${d.miss ? '\n  x ' + d.miss : ''}`);
    }
    ok(seen.size >= Math.min(SEEDS, 40) * 0.85 && (seen.size >= SEEDS * 0.6 || form === 'bet'), `${i.id}: ${seen.size} different ones among ${SEEDS}`);
  }
  const chance = form === 'bet' ? 0.5 : form === 'settle' ? 0.32 : 0.2; for (const k in T) ok(T[k] / S.n <= chance + 0.12, `${form}: "${k}" alone is right in ${f2(T[k] / S.n)}`);
  console.log(`${form}: options only, chance ${f2(chance)}: ` + Object.entries(T).map(([k, v]) => `${k} ${f2(v / S.n)}`).join(' · ') + (form === 'objection' ? ' · always none ' + f2(S.stands / S.n) + ' · the fact most like the claim ' + f2(S.like / S.n) : ''));
  if (form === 'objection') { ok(Math.abs(S.stands / S.n - 0.28) < 0.05, 'claims that stand: ' + f2(S.stands / S.n)); ok(S.like / S.n < 0.4, 'the fact most like the claim');
    const len = {}; for (const i of fresh(form)) for (let s = 1; s <= 200; s++) { const it = TR.make(form, i.id, 1, s), d = it.data, k = it.answer === 'stand' ? it.trap.answer : it.answer, n = d.replies.findIndex(Boolean), L = len[i.id] = len[i.id] || [0, 0]; L[0]++; L[1] += d.facts[k].length > d.facts[n].length ? 1 : 0; }
    console.log(`objection: the fact that matters is longer than the near one in ${f2(TR.sum(Object.values(len).map(l => l[1])) / TR.sum(Object.values(len).map(l => l[0])))}`); for (const id in len) ok(Math.abs(len[id][1] / len[id][0] - 0.5) < 0.2, `${id}: the fact that matters is longer than the near one in ${f2(len[id][1] / len[id][0])}`); }
  if (form === 'settle') { let hit = 0, n = 0, plain = 0; const by = {}, WORD = /\b(without|other|another|off|away|not|no|can’t|but|nothing|hardly)\b/i; for (const i of fresh(form)) for (let s = 1; s <= 200; s++) { const it = TR.make(form, i.id, 1, s), l = it.data.checks.map((c, j) => WORD.test(c.q) ? j : -1).filter(j => j >= 0), z = it.data.checks.map((c, j) => WORD.test(c.q) ? -1 : j).filter(j => j >= 0), v = l.length ? l.includes(it.answer) ? 1 / l.length : 0 : 1 / it.data.checks.length; hit += v; plain += z.length ? z.includes(it.answer) ? 1 / z.length : 0 : 1 / it.data.checks.length; n++; by[i.id] = (by[i.id] || 0) + v / 200; } console.log(`settle: a check with a small word like “without, other, off” is right in ${f2(hit / n)}, one without in ${f2(plain / n)}`); ok(hit / n < 0.42 && plain / n < 0.42 && Object.values(by).every(v => v < 0.55), 'settle: small words give the check away: ' + JSON.stringify(by)); }
}
console.log('most words before the question: ' + Object.entries(most).sort((a, b) => b[1] - a[1]).slice(0, 12).map(([k, v]) => k + ' ' + v).join(' · ')); console.log(`numbers in sentences checked: ${checked + told}; settings: ` + JSON.stringify(settings)); ok(checked > 1000 && told > 100, 'numbers were checked');
{ let sum = 0, n = 0; for (const c of Object.values(src.bet)) { const w = c.rows.reduce((t, r) => t + (r.w || 1), 0); sum += c.rows.reduce((t, r) => t + (r.better === r.impulse ? (r.w || 1) : 0), 0) / w; n++; } console.log(`first impulse right in ${f2(sum / n)} of the bets`); ok(Math.abs(sum / n - 1 / 3) < 0.07, 'first impulse right in ' + f2(sum / n)); }

/* ---------- Show me: one sentence for every case ---------- */
{ const H = TR.cases.hints; ok(Object.keys(H).length === 81 && new Set(Object.values(H)).size === 81, 'a sentence of its own for each case'); for (const f of FORMS) for (const i of fresh(f)) { const h = H[i.id] || ''; ok(words(h) <= 16 && /^[“\p{Lu}]/u.test(h) && /[.?]$/.test(h) && !/[{}"']|\s\s|[–—]/.test(h), i.id + ': show me: ' + h);
  for (let s = 1; s <= 12; s++) { const d = TR.make(f, i.id, 1, s).data; for (const x of [d.say, d.why, ...(f === 'settle' ? d.checks.map(c => c.q) : d.facts || [])]) ok(!strip(x).includes(h.replace(/[.?]$/, '')), i.id + ': the sentence hands over the answer'); } } }

/* ---------- the sentences of a law ---------- */
const NEVER = ['fivefridays', 'twicewarm', 'lightning', 'farsun', 'dogyears', 'threelegs'];      // claims that can't be true in any version
for (const c of Object.values(src.objection)) ok(NEVER.includes(c.id) ? !c.stands && !c.help : c.stands > 0 && c.help && c.whyStands, c.id + ': can stand, or never');
for (const f of FORMS) for (const i of fresh(f)) if (i.law) { const c = src[f][i.id]; ok(!TR.lawlines[f + '.' + i.id], i.id + ': its sentences stand in the case'); ok(i.law.holds[0] === 1, i.id + ': the thought holds'); if (c.stands || (c.rows || []).some(r => r.turned)) ok(!!i.law.turned, i.id + ': needs a row turned'); if (f === 'bet') ok(!!i.law.turned === c.rows.some(r => r.turned), i.id + ': a row is marked turned where the law has sentences for it');
  for (const L of [i.law, i.law.turned].filter(Boolean)) { ok(!L.holds.every(Boolean), i.id + ': not all four'); L.holds.forEach((h, j) => { const b = (L.breaks || {})[j]; ok(h ? !b : typeof b === 'string' && b.length <= 55 && !/\{/.test(b), `${i.id}: sentence ${j + 1} holds or has a reason: ${b}`); }); } }
for (const id of ['threefortwo', 'due']) ok(!TR.places.bet.ideas.find(i => i.id === id).law, id + ' carries no law'); ok(!TR.places.bet.ideas.find(i => i.id === 'ringdebts').law, 'ringdebts carries no law');
for (const law of ['key', 'order', 'never']) {
  const rest = TR.registry.filter(t => !t.case).flatMap(t => TR.places[t.place].ideas.filter(i => i.law && i.law.id === law && i.law.holds && i.law.holds[0]).map(i => ({ at: TR.hillOf(t.id), h: i.law.holds })));
  for (const f of FORMS) for (const i of fresh(f)) if (i.law && i.law.id === law) for (const { holds: h } of [i.law, i.law.turned].filter(Boolean)) if (h[0]) ok(!rest.some((a, x) => rest.some((b, y) => y > x && a.at !== b.at && [1, 2, 3].filter(k => h[k] && a.h[k] && b.h[k]).length > 1)), `${i.id}: another sentence could hold in all three puzzles of a line`);
}
times.sort((a, b) => a - b); console.log(`TR.make ${f2(times[times.length >> 1])} ms, slowest ${times.at(-1).toFixed(0)} ms`); ok(times[times.length >> 1] < 3 && times.at(-1) < 200, 'speed');
end('cases3');
