/* Everyday cases: node tests/cases.test.mjs [seeds] */
import { load, ok, end } from './load.mjs';
const TR = load(), FORMS = ['bet', 'objection', 'settle'], SEEDS = +process.argv[2] || 150, words = s => s.trim().split(/\s+/).length;
for (const [f, n] of [['bet', 8], ['objection', 8], ['settle', 4]]) TR.places[f].ideas.splice(n);      // the twenty of the first build; the others: cases2.test.mjs
const f2 = x => x.toFixed(2);

/* ---------- the six small worlds ---------- */
const SMALL = Object.keys(TR.caseWorlds).filter(x => x !== 'share' && x !== 'sure'); ok(SMALL.length === 6, 'six worlds'); const used = new Set();
const rowsSeen = new Map();
for (const i of TR.places.bet.ideas) for (let s = 1; s <= 400; s++) { const w = TR.make('bet', i.id, 1, s).data.world; rowsSeen.set(i.id + JSON.stringify(w.p), { id: i.id, w, it: TR.make('bet', i.id, 1, s) }); used.add(w.model); }
ok(used.size === 6, 'every world is used by a bet: ' + [...used]);
for (const { id, w, it } of rowsSeen.values()) {
  const better = it.data.sides[it.answer]; let good = 0, lead = [0, 0], low = 1e9;
  for (let s = 0; s < 300; s++) { const x = TR.caseWorlds[w.model](w.p, s * 7 + 1); ok(x.marks.length >= 100, 'a hundred outcomes'); if (x.better === better) good++; lead[0] += x.tally[0]; lead[1] += x.tally[1]; low = Math.min(low, x.tally[better] - x.tally[1 - better]); if (s === 5) ok(TR.same(x, TR.caseWorlds[w.model](w.p, 36)), 'same seed, same world'); }
  ok(good >= 297, `${id} ${JSON.stringify(w.p)}: the better option leads in ${good} of 300 worlds`);
  ok(lead[better] >= lead[1 - better] * 1.15 + 300 * 5, `${id}: clear margin, ${(lead[better] / 300).toFixed(0)} to ${(lead[1 - better] / 300).toFixed(0)}`);
  if (process.argv[3]) console.log(`${id.padEnd(10)} ${w.model.padEnd(6)} ${(lead[better] / 300).toFixed(0).padStart(3)} : ${(lead[1 - better] / 300).toFixed(0).padEnd(3)} smallest lead ${low}, right side ahead in ${good} of 300 worlds`);
}

/* ---------- every case ---------- */
let same = 0; const most = {}, settings = new Set(), times = [], banned = /doctor|disease|cancer|pill|medicine|church|god|pray|vote|election|party|president|war\b/i, shares = {};
const tricks = {   // answers without reading the story
  first: o => 0, last: o => o.length - 1, longest: o => o.reduce((b, x, i) => x.length > o[b].length ? i : b, 0), shortest: o => o.reduce((b, x, i) => x.length < o[b].length ? i : b, 0),
  numbers: o => { const n = o.map(x => (x.match(/\d/g) || []).length), m = Math.max(...n); return n.indexOf(m); }, odd: o => { const w = o.map(x => new Set(x.toLowerCase().match(/\p{L}+/gu))); const s = w.map((a, i) => w.reduce((t, b, j) => i === j ? t : t + [...a].filter(y => b.has(y)).length / a.size, 0)); return s.indexOf(Math.min(...s)); },
  usual: o => { const w = o.map(x => new Set(x.toLowerCase().match(/\p{L}+/gu))); const s = w.map((a, i) => w.reduce((t, b, j) => i === j ? t : t + [...a].filter(y => b.has(y)).length / a.size, 0)); return s.indexOf(Math.max(...s)); },
  no: o => { const i = o.findIndex(x => /\b(no|not|nobody|only|without|never|doesn’t|can’t)\b/i.test(x)); return i < 0 ? 0 : i; }
};
for (const form of FORMS) {
  const P = TR.places[form], T = {}, S = { n: 0, stands: 0, impulse: 0, open: 0 };
  ok(TR.type(form) && TR.type(form).case && TR.type(form).region === 'life', form + ' is in the registry');
  for (const name of [...Object.keys(P.script), 'controls']) {
    const it = TR.scripted(form, name); ok(!TR.lint(it).length, `${form} ${name}: ${TR.lint(it).join('; ')}`); ok(TR.same(TR.remake(it.recipe), it), name + ' rebuilds');
    if (it.guide) { let w = P.start(it); for (const g of it.guide) if (g.at !== 'main') { ok(P.tools(it, w, { w: 336, h: 200 }).includes(`data-do="${g.at}"`), 'guide points at something'); w = P.tap(it, w, g.at); } ok(P.judge(it, P.value(it, w)).right, form + ': the guide leads to the answer'); }
  }
  for (const i of P.ideas) {
    const seen = new Set(), c = { n: 0, right: {} }; ok(i.lv[0] === 1 && i.lv[1] === 12, 'levels'); settings.add(i.setting); ok(TR.cases.settings.includes(i.setting), 'setting ' + i.setting);
    for (let s = 1; s <= SEEDS; s++) {
      const level = 1 + s % 12, t = performance.now(), it = TR.make(form, i.id, level, s); times.push(performance.now() - t); if (!ok(it, `${i.id} ${s}: an item`)) continue;
      const d = it.data, bad = TR.lint(it), n = words(d.text) + (d.claim ? words(d.claim) : 0);
      ok(!bad.length, `${it.recipe}: ${bad.join('; ')}`); ok(TR.same(TR.remake(it.recipe), it), it.recipe + ' rebuilds'); ok(n <= 32, `${i.id}: ${n} words`); most[i.id] = Math.max(most[i.id] || 0, n); ok(it.setting === i.setting && it.caseId === i.id, 'setting and caseId');
      const text = JSON.stringify(d); ok(!banned.test(text), i.id + ': a word to avoid: ' + (banned.exec(text) || '')); ok(!/\{|undefined|NaN/.test(d.text + d.why + d.say + (d.miss || '') + (d.opts || d.facts || d.checks.map(x => x.q + x.r.join(' '))).join(' ')), i.id + ': a hole in the text'); ok(!/["']/.test(d.text + d.why + d.say), i.id + ': straight quotes');
      if (it.law) for (const x of TR.laws[it.law.id].names.concat(TR.laws[it.law.id].say)) ok(!(d.text + it.ask).toLowerCase().includes(x.toLowerCase().replace(/\.$/, '')), i.id + ': names its law');
      if (s <= 40) seen.add(JSON.stringify(d));
      const o = d.opts || d.facts || d.checks.map(x => x.q); S.n++; c.n++; ok(new Set(o).size === o.length, i.id + ': two options are the same');
      if (form === 'bet') { ok(it.retry === false, 'one try'); const name = o[it.answer].replace(/^To /, '').split(',')[0]; ok(d.say.includes(name + (i.id === 'voucher' ? ' is cheaper.' : ' was the better bet.')) || d.say.startsWith(`“${name}”`), i.id + ': the verdict names the better bet: ' + d.say); ok(d.why.split('.')[0] === d.say.split('.')[0], i.id + ': the same verdict in the reason'); if (!it.trap || it.law && it.law.turned && i.id !== 'suitcases' && i.id !== 'x') S.impulse++; }
      if (form === 'objection') { ok(d.facts.length === 4, 'four facts'); ok(d.facts.every(x => x.length <= 63), i.id + ': a long fact'); if (it.answer === 'stand') S.stands++; }
      if (form === 'settle') { ok(d.checks.filter(x => x.r[0] !== x.r[1]).length === 1 && d.checks[it.answer].r[0] !== d.checks[it.answer].r[1], it.recipe + ': exactly one check tells them apart'); ok(d.checks.length === (i.id === 'ticket' ? 4 : 3), 'number of checks'); }
      for (const k in tricks) T[k] = (T[k] || 0) + (tricks[k](o) === it.answer ? 1 : 0);
      const said = typeof it.answer === 'number' ? o[it.answer] : 'stand'; c.right[said] = (c.right[said] || 0) + 1;
      if (s <= 20) for (const a of form === 'objection' ? [0, 1, 2, 3, 'stand'] : o.map((_, j) => j)) { const r = P.run(it, a, P.fill(it, a)), right = a === it.answer; ok(r.end === (right ? 'right' : 'breaks') && r.steps.every((x, j) => x.ok === (right || j < r.steps.length - 1)), i.id + ': the run'); ok(words(r.say) <= 14, i.id + ': say'); }
    }
    ok(seen.size >= Math.min(40, SEEDS) - 1, `${i.id}: ${seen.size} different ones among the first 40`); same += Math.min(40, SEEDS) - seen.size;
  }
  const chance = form === 'bet' ? 0.5 : form === 'settle' ? 0.31 : 0.2, line = Object.entries(T).map(([k, v]) => `${k} ${f2(v / S.n)}`).join(' · ');
  for (const k in T) ok(T[k] / S.n <= chance + 0.12, `${form}: "${k}" alone is right in ${f2(T[k] / S.n)}`);
  console.log(`${form}: options only, chance ${f2(chance)}: ${line}${form === 'objection' ? ' · always "let it stand" ' + f2(S.stands / S.n) : ''}`);
  if (form === 'objection') ok(Math.abs(S.stands / S.n - 1 / 3) < 0.07, 'claims that stand: ' + f2(S.stands / S.n)); shares[form] = S;
}
console.log('most words before the question: ' + Object.entries(most).map(([k, v]) => k + ' ' + v).join(' · ')); console.log(`repeats among the first 40 of the 20 cases: ${same}`); ok(settings.size === 12, 'all twelve settings: ' + settings.size); ok(FORMS.map(f => TR.places[f].ideas.length).join() === '8,8,4', '8 bets, 8 objections, 4 settle it');

/* ---------- in how many bets is the first impulse right? (from the data: the option that tempts) ---------- */
{ const src = await import('node:fs').then(m => m.readFileSync(new URL('../data/cases.js', import.meta.url), 'utf8')); const keep = TR.cases.add; let sum = 0, n = 0; TR.cases.add = (form, list) => { if (form === 'bet') for (const c of list) { const w = c.rows.reduce((t, r) => t + (r.w || 1), 0); sum += c.rows.reduce((t, r) => t + (r.better === r.impulse ? (r.w || 1) : 0), 0) / w; n++; } }; new Function(src)(); TR.cases.add = keep; console.log(`first impulse right in ${f2(sum / n)} of the bets`); ok(Math.abs(sum / n - 1 / 3) < 0.07, 'first impulse right in ' + f2(sum / n)); }

/* ---------- lines: only the first sentence may hold in all three puzzles ---------- */
const lawOf = (form, id) => TR.places[form].ideas.find(i => i.id === id).law, LINES = {
  order: [[1, 1, 1, 0], [1, 0, 0, 1], lawOf('bet', 'voucher').holds], never: [[1, 1, 1, 0], [1, 0, 0, 1], lawOf('objection', 'friday').holds], never2: [[1, 1, 1, 0], [1, 0, 0, 1], lawOf('bet', 'suitcases').holds], key: [[1, 1, 0, 1], [1, 0, 1, 0], lawOf('settle', 'ticket').holds]
};
for (const [k, rows] of Object.entries(LINES)) ok(TR.same([0, 1, 2, 3].map(j => rows.every(r => r[j])), [true, false, false, false]), k + ': only the first sentence holds in all three');
for (const form of FORMS) for (const i of TR.places[form].ideas) if (i.law) { const L = i.law.holds ? i.law : TR.lawlines[form + '.' + i.id], named = TR.laws[i.law.id].say.length === 4; ok(!!(L && L.holds) === named, i.id + ': holds'); if (L && L.holds) L.holds.forEach((h, j) => ok(h ? !(L.breaks || {})[j] : !!(L.breaks || {})[j], `${i.id}: sentence ${j + 1} holds or has a reason`)); }
ok(TR.places.bet.script.recipes && TR.places.bet.script.voucher && TR.places.settle.script.ticket, 'script cases'); { const t = TR.scripted('settle', 'ticket'); ok(!t.law.open && t.law.without !== t.answer, 'the ticket has its wrong door'); ok(TR.scripted('bet', 'recipes').law.open && TR.scripted('bet', 'voucher').law.open, 'recipes and voucher are open'); }

times.sort((a, b) => a - b); console.log(`TR.make ${f2(times[times.length >> 1])} ms, slowest ${times.at(-1).toFixed(0)} ms`); ok(times[times.length >> 1] < 30 && times.at(-1) < 200, 'speed');
end('cases');
