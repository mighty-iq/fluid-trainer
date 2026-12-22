/* Truth-tellers: node tests/truth.test.mjs [seeds] */
import { load, ok, end } from './load.mjs';
const TR = load(), P = TR.places.truth, SEEDS = +process.argv[2] || 150;

/* A second solver that shares nothing with the place: it works on the sentences as they are written, in English. */
function truthOf(text, people, liars, sign) {
  const names = people.map(p => p.name), N = { one: 1, two: 2, three: 3, four: 4 }, L = x => liars.has(x), n = liars.size; let m;
  const has = (x, f) => people.find(p => p.name === x).has.includes(f);
  if ((m = /^(\w+) would say: “(.*)”$/.exec(text))) return truthOf(m[2], people, liars) !== L(m[1]);
  if ((m = /^(\w+) lies\.$/.exec(text))) return L(m[1]);
  if ((m = /^(\w+) never lies\.$/.exec(text))) return !L(m[1]);
  if ((m = /^(\w+) has (no|a)? ?(hat|glasses|bag|scarf)\.$/.exec(text))) return has(m[1], m[3]) === (m[2] !== 'no');
  if ((m = /^(\w+) and (\w+) both lie, or neither does\.$/.exec(text))) return L(m[1]) === L(m[2] === 'I' ? sign : m[2]);
  if ((m = /^Either (\w+) lies or (\w+) (?:does|do), not both\.$/.exec(text))) return L(m[1]) !== L(m[2] === 'I' ? sign : m[2]);
  if ((m = /^(\w+) and (\w+) both lie\.$/.exec(text))) return L(m[1]) && L(m[2] === 'I' ? sign : m[2]);
  if ((m = /^Neither (\w+) nor (\w+) lies\.$/.exec(text))) return !L(m[1]) && !L(m[2] === 'I' ? sign : m[2]);
  if ((m = /^At least one of (\w+) and (\w+) lies\.$/.exec(text))) return L(m[1]) || L(m[2] === 'me' ? sign : m[2]);
  if ((m = /^Exactly (\w+) of (?:us|these) \w+ lies?\.$/.exec(text))) return n === N[m[1]];
  if ((m = /^At least (\w+) of us \w+ lie\.$/.exec(text))) return n >= N[m[1]];
  if (/^Exactly one or exactly three of us four lie\.$/.test(text)) return n === 1 || n === 3;
  if (/^Exactly two or all four of us lie\.$/.test(text)) return n === 2 || n === 4;
  if ((m = /^(\w+) has (no|a)? ?(hat|glasses|bag|scarf) and (never lies|lies)\.$/.exec(text))) return has(m[1], m[3]) === (m[2] !== 'no') && L(m[1]) === (m[4] === 'lies');
  if ((m = /^Every liar here (?:wears|has) (?:a )?(\w+)\.$/.exec(text))) return names.every(x => !L(x) || has(x, m[1]));
  if ((m = /^Everyone here with (?:a )?(\w+) lies\.$/.exec(text))) return names.every(x => !has(x, m[1]) || L(x));
  throw new Error('cannot read: ' + text);
}
function solve(item) {
  const d = item.data, names = d.people.map(p => p.name), out = [], says = d.says.map((s, i) => TR.truth.plain(d, s, i)), sign = d.sign && TR.truth.plain(d, d.sign, null);
  for (let m = 0; m < 1 << names.length; m++) {
    const liars = new Set(names.filter((_, i) => m >> i & 1));
    if (sign && !truthOf(sign, d.people, liars)) continue;
    if (says.every((t, i) => t === '…' || truthOf(t, d.people, liars, names[i]) !== liars.has(names[i]))) out.push(names.map(x => liars.has(x) ? 'L' : 'T'));
  }
  return out;
}
/* "The first one lies", and then only the short sentences. */
function goOn(it) { const says = it.data.says, m = says.map(() => null); m[0] = 'L'; for (let k = 0; k < 4; k++) says.forEach((s, i) => { if (s.t !== 'lies' && s.t !== 'never') return; const f = x => s.t === 'lies' ? x === 'T' ? 'L' : 'T' : x; if (m[i] && !m[s.p]) m[s.p] = f(m[i]); else if (m[s.p] && !m[i]) m[i] = f(m[s.p]); }); return m.map(x => x || 'T'); }
const marks = sols => sols[0].map((_, i) => sols.every(s => s[i] === sols[0][i]) ? sols[0][i] : '?');

for (const name of [...Object.keys(P.script), 'controls']) {
  const it = TR.scripted('truth', name); ok(TR.lint(it).length === 0, name + ': ' + TR.lint(it).join('; ')); ok(TR.same(TR.remake(it.recipe), it), name + ' rebuilds'); ok(TR.same(marks(solve(it)), it.answer), name + ': second solver');
}
const it0 = TR.scripted('truth', 'controls'); { let w = P.start(it0); for (const g of it0.guide) if (g.at !== 'main') { ok(P.tools(it0, w, { w: 336, h: 148 }).includes(`data-do="${g.at}"`), 'guide points at something'); w = P.tap(it0, w, g.at); } ok(P.judge(it0, P.value(it0, w)).right, 'the guide leads to the answer'); }
ok(P.levels.length === 6 && P.levels.every(x => x.length <= 24), 'level names');
for (let l = 1; l <= 12; l++) ok(TR.ideasFor('truth', l).length >= 2, 'two ideas on level ' + l);

const all = { n: 0, spare: 0, open: 0, late: 0 }, times = [], dumb = {};
for (const i of P.ideas) for (let l = i.lv[0]; l <= i.lv[1]; l++) {
  const seen = new Set(), S = { n: 0, trap: 0, open: 0, spare: 0, believe: 0, firstLies: 0, goOn: 0, pat: {} }; let first = 0;
  for (let s = 1; s <= SEEDS; s++) {
    const t = performance.now(), it = TR.make('truth', i.id, l, s); times.push(performance.now() - t);
    if (!ok(it, `${i.id} ${l} ${s}: an item`)) continue;
    const bad = TR.lint(it); ok(!bad.length, `${it.recipe}: ${bad.join('; ')}`); ok(TR.same(TR.remake(it.recipe), it), it.recipe + ' rebuilds');
    const sols = solve(it), q = it.answer.includes('?');
    ok(TR.same(marks(sols), it.answer), it.recipe + ': the second solver says ' + marks(sols));
    ok(q ? sols.length > 1 && l >= 5 : sols.length === 1, it.recipe + ': number of ways');
    ok(sols.every(x => x.includes('T') && x.includes('L')), it.recipe + ': needs "some lie, some don’t"');
    if (it.trap) { ok(P.refuted(it, it.trap.answer) && !sols.some(x => TR.same(x, it.trap.answer)), it.recipe + ': trap is refuted'); S.trap++; }
    // every wrong answer gets a run that ends properly
    if (s <= 12) { const n = it.answer.length; for (let x = 0; x < 3 ** n; x++) { const a = Array.from({ length: n }, (_, j) => 'TL?'[Math.floor(x / 3 ** j) % 3]), r = P.run(it, a, P.fill(it, a)), right = TR.same(a, it.answer); ok(right ? r.end === 'right' : ['breaks', 'none', 'heavier'].includes(r.end), 'run end'); ok((r.end === 'breaks') === (r.steps.length > 0 && r.steps.at(-1).ok === false), it.recipe + ' ' + a + ': last step'); ok(r.say.split(/\s+/).length <= 14, 'say'); const some = sols.some(v => a.every((m, j) => m === '?' || m === v[j])); ok(right || (r.end === 'breaks') === !some, it.recipe + ' ' + a + ': breaks exactly when nothing fits'); } }
    const spare = it.data.says.some((_, j) => { if (it.data.says[j].t === 'quiet') return false; const d2 = TR.clone(it); d2.data.says[j] = { t: 'quiet' }; const m = solve(d2); return m.length === sols.length; });
    S.n++; if (q) S.open++; if (spare) S.spare++;
    const b = TR.truth.believe(it.data); if (TR.same(b, it.answer)) S.believe++;
    if (it.answer[0] === 'L') S.firstLies++; if (TR.same(goOn(it), it.answer)) S.goOn++;
    const p = it.answer.join(''); S.pat[p] = (S.pat[p] || 0) + 1;
    if (s <= 40) { seen.add(JSON.stringify(it.data)); first++; }
  }
  ok(seen.size === first, `${i.id} ${l}: the first 40 are different`);
  const top = Math.max(...Object.values(S.pat)) / S.n, f = x => (x / S.n).toFixed(2);
  ok(top <= 0.4, `${i.id} ${l}: one answer pattern in ${top.toFixed(2)}`); if (l < 5) ok(Math.abs(S.firstLies / S.n - 0.5) < 0.12, `${i.id} ${l}: the first one lies in ${f(S.firstLies)}`); ok(S.goOn / S.n <= (l < 5 ? 0.6 : l < 7 ? 0.33 : 0.45), `${i.id} ${l}: "the first one lies, go on" solves ${f(S.goOn)}`); ok(S.trap / S.n >= 0.35, `${i.id} ${l}: a first sentence that misleads in ${f(S.trap)}`); ok(S.believe / S.n <= (l < 5 ? 0.66 : 0.5), `${i.id} ${l}: believing everybody solves ${f(S.believe)}`);
  if (l >= 5) { all.late += S.n; all.spare += S.spare; all.open += S.open; }
  console.log(`${i.id.padEnd(8)} level ${String(l).padStart(2)}  misleads ${f(S.trap)}  spare ${f(S.spare)}  can't be known ${f(S.open)}  believing solves ${f(S.believe)}  first one lies ${f(S.firstLies)}  "and go on" ${f(S.goOn)}  best fixed answer ${top.toFixed(2)}`);
}
ok(Math.abs(all.spare / all.late - 1 / 3) < 0.09, 'spare sentence from level 5 on: ' + (all.spare / all.late).toFixed(2)); ok(Math.abs(all.open / all.late - 1 / 6) < 0.05, 'can’t be known from level 5 on: ' + (all.open / all.late).toFixed(2));
times.sort((a, b) => a - b); const med = times[times.length >> 1], max = times.at(-1);
console.log(`from level 5 on: spare sentence ${(all.spare / all.late).toFixed(2)}, can't be known ${(all.open / all.late).toFixed(2)} · TR.make ${med.toFixed(2)} ms, slowest ${max.toFixed(0)} ms`);
ok(med < 30 && times[Math.floor(times.length * 0.999)] < 200, 'speed');
end('truth');
