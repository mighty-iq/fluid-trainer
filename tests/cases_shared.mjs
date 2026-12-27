/* What the third and the fourth build of the everyday cases and the ones that are kept back ask of every case (tests/cases3.test.mjs, tests/cases4.test.mjs, tests/cases5.test.mjs): one answer, near misses, lengths, words, tricks that read only the options,
   sentences of the laws, pictures without holes. What belongs to single cases stands in the three tests. */
import fs from 'node:fs'; import { ok } from './load.mjs';
export const FORMS = ['bet', 'objection', 'settle'], words = s => s.trim().split(/\s+/).length, f2 = x => x.toFixed(2), eq = (a, b) => Math.abs(a - b) < 1e-9, strip = s => s.replace(/^.*? (?:was the better bet|is cheaper)\. /, '');
export const nums = s => (String(s).match(/\d+(?:[.,:]\d+)*/g) || []).map(x => /^\d{1,3}(,\d{3})+$/.test(x) ? +x.replace(/,/g, '') : x.includes(':') ? x : +x);
const banned = /doctor|disease|cancer|pill|medicine|church|god|pray|vote|election|party|president|war\b|beer|wine|drunk|\bkill|gun\b|\bsick\b|\bill\b|hospital|attribute|relation|invariant|hypothesis/i;
/* The words of the four settings that are kept free of practice (params.case.held_settings): no practised story may name them, and only the stories of data/cases5.js play there. */
export const KEPT = /garden|plant|flower|choir|orchestra|librar|museum|volunteer/i;
const overlap = o => { const w = o.map(x => new Set(x.toLowerCase().match(/\p{L}+/gu))); return w.map((a, i) => w.reduce((t, b, j) => i === j ? t : t + [...a].filter(y => b.has(y)).length / a.size, 0)); };
const tricks = {
  first: () => 0, last: o => o.length - 1, longest: o => o.reduce((b, x, i) => x.length > o[b].length ? i : b, 0), shortest: o => o.reduce((b, x, i) => x.length < o[b].length ? i : b, 0), numbers: o => { const n = o.map(x => (x.match(/\d/g) || []).length); return n.indexOf(Math.max(...n)); },
  odd: o => { const s = overlap(o); return s.indexOf(Math.min(...s)); }, usual: o => { const s = overlap(o); return s.indexOf(Math.max(...s)); }, no: o => { const i = o.findIndex(x => /\b(no|not|nobody|only|without|never|doesn’t|can’t)\b/i.test(x)); return i < 0 ? 0 : i; },
  same: o => Math.max(0, o.findIndex(x => /same|difference/i.test(x))),
  story: (o, d) => { const w = new Set((d.text + ' ' + (d.claim || '')).toLowerCase().match(/\p{L}+/gu)); const s = o.map(x => { const a = x.toLowerCase().match(/\p{L}+/gu) || ['']; return a.filter(y => w.has(y)).length / a.length; }); return s.indexOf(Math.max(...s)); }
};
const box = s => { const m = /viewBox="0 0 ([\d.]+) ([\d.]+)"/.exec(s), [w, h] = [+m[1], +m[2]]; let out = null; for (const t of s.matchAll(/<text x="(-?[\d.]+)" y="(-?[\d.]+)"(?: class="([^"]*)")?(?: text-anchor="(\w+)")?>([^<]*)</g)) { const x = +t[1], y = +t[2], big = /big/.test(t[3] || ''), sm = /sm|in\b/.test(t[3] || ''), L = t[5].replace(/&\w+;/g, 'x').length * (big ? 8.6 : sm ? 6 : 7.1), a = t[4] === 'middle' ? x - L / 2 : t[4] === 'end' ? x - L : x; if (a < -5 || a + L > w + 5 || y < 7 || y > h + 3) out = `${t[5]} at ${x},${y} in ${w}×${h}`; } for (const t of s.matchAll(/<(?:rect x|circle cx)="(-?[\d.]+)"/g)) if (+t[1] < -2 || +t[1] > w + 2) out = 'a mark at ' + t[1]; return out; };

/** One build of cases: file: its data, before and count: how many cases of each form stand in front of it and how many it has. → { TR, src: the data by form and id, fresh(form): its ideas } */
export function bank(TR, file, before, count) {
  const src = {}, keep = TR.cases.add; TR.cases.add = (form, list) => { src[form] = Object.fromEntries(list.map(c => [c.id, c])); }; new Function(fs.readFileSync(new URL('../data/' + file, import.meta.url), 'utf8'))(); TR.cases.add = keep;
  const all = FORMS.flatMap(f => TR.places[f].ideas.map(i => i.id)), fresh = f => TR.places[f].ideas.slice(before[f], before[f] + count[f]); ok(new Set(all).size === all.length, 'every id once');
  for (const f of FORMS) ok(fresh(f).length === count[f] && fresh(f).every(i => src[f][i.id]) && Object.keys(src[f]).length === count[f], f + ': number of cases');
  const held = TR.params.case.held_settings, back = FORMS.every(f => fresh(f).every(i => held.includes(i.setting))); return { TR, src, fresh, all, settings: back ? held : TR.cases.settings, avoid: back ? /(?!)/ : KEPT };
}
export const draws = (TR, f, id, n = 80) => Array.from({ length: n }, (_, s) => TR.make(f, id, 1, s + 1));

/** The bets worked out a second time and the numbers in all sentences. again: { id: (numbers, text, data) → [the better side, the numbers its sentences may use] }, zero(id, data): at which place the side 0 stands,
    fact: { id: (data, the fact that matters, does the claim stand) → more numbers }. → { again, said, count }: the first two are for stories() */
export function numbers(TR, again, zero, fact) {
  const count = { bets: 0, facts: 0 };
  return { count,
    again(id, d, answer) {
      const [better, may] = again[id](nums(d.text), d.text, d), at = zero(id, d); ok(at >= 0 && d.sides[at] === 0, id + ': the options are where they should be'); ok(answer === d.sides.indexOf(better), `${id}: worked out again, the better side is ${better}: ${d.text}`);
      const w = TR.caseWorlds[d.world.model](d.world.p, d.world.seed), own = new Set([...may, ...nums(d.text), ...(d.world.model === 'start' ? [100 - w.tally[better]] : [])].map(x => String(typeof x === 'number' ? Math.round(x * 100) / 100 : x)));
      for (const [k, s] of [['say', d.say], ['why', d.why], ['miss', d.miss]]) for (const x of nums(strip(s))) { count.bets++; ok(own.has(String(x)), `${id}: the number ${x} in ${k}: ${s}`); }
    },
    said(id, d, it) {
      const stands = it.answer === 'stand', key = d.facts[stands ? it.trap.answer : it.answer], may = new Set([...(fact[id] ? fact[id](d, key, stands) : []), ...nums(d.text), ...nums(d.claim), ...nums(key)].map(String));
      for (const s of [d.say, d.why]) for (const x of nums(s)) { count.facts++; ok(may.has(String(x)), `${id}: the number ${x}: ${s}`); }
    } };
}

/** The solution of a bet calls the better option by words that stand on that option: all bets of all builds. */
export function named(TR) {
  const low = s => s.toLowerCase().replace(/[“”.!?]/g, '').trim(); let n = 0;
  for (const i of TR.places.bet.ideas) for (let s = 1; s <= 40; s++) { const it = TR.make('bet', i.id, 1 + s % 12, s); if (!it) continue; const d = it.data, better = low(d.opts[it.answer]); for (const k of ['say', 'why']) { const m = /^(?:“([^”]+)”|(.+?)) (?:was the better bet|is cheaper)\. /.exec(d[k]), name = m && low(m[1] || m[2]).replace(/^the /, ''); n++; ok(!!name && better.includes(name), `${i.id}: the solution says “${m && (m[1] || m[2])}”, and the option says “${d.opts[it.answer]}”`); } }
  return n;
}

/** Every row of every bet: it is dealt, the world says what the case says, and its picture has no holes and stays in its frame. */
export function pictures({ TR, src, fresh }) {
  const V = TR.caseViews;
  for (const i of fresh('bet')) { const c = src.bet[i.id], sides = new Set(c.rows.map(r => r.better)); ok(sides.size === 2, i.id + ': each side is right in some row'); ok(c.rows.some(r => r.better !== r.impulse), i.id + ': the first impulse is wrong somewhere');
    c.rows.forEach((r, n) => { let it = null; for (let s = 1; s < 400 && !it; s++) { const x = TR.make('bet', i.id, 1, s); if (TR.same(x.data.world.p, r.p) && x.data.sides[x.answer] === r.better) it = x; } if (!ok(it, `${i.id}, row ${n + 1}: is dealt`)) return; const w = it.data.world;
      if (w.model === 'start') { let good = 0, low = 1e9; for (let s = 0; s < 300; s++) { const x = TR.caseWorlds.start(w.p, s * 7 + 1); if (x.better === r.better) good++; low = Math.min(low, x.tally[r.better] / Math.max(1, x.tally[1 - r.better])); } ok(good === 300 && low >= 1.25, `${i.id}: right side ahead in ${good} of 300 worlds, at least ${f2(low)} times`); return; }
      if (!ok(V[w.view], `${i.id}: a view ${w.view}`)) return; ok(TR.caseWorlds.sure(w.p).better === r.better, `${i.id}: counted out`);
      for (const flip of [[0, 1], [1, 0]]) for (const b of [{ w: 336, h: 96 }, { w: 336, h: 130 }, { w: 256, h: 150 }, { w: 300, h: 215 }, { w: 470, h: 290 }]) for (let k = 0; k <= 20; k++) { const d = Object.assign({}, it.data, { sides: flip }), s = V[w.view](d, TR.caseWorlds.sure(w.p), k, Object.assign({ last: k === 20 }, b)); if (!ok(/^<svg[\s\S]*<\/svg>$/.test(s) && !/NaN|undefined|Infinity|\{/.test(s), `${i.id}: a hole in picture ${k} at ${b.w}×${b.h}`)) return; const o = box(s); if (!ok(!o, `${i.id}, row ${n + 1}, picture ${k}: ${o}`)) return; } }); }
}

/** Every case, many draws. again(id, data, answer): the bet worked out from its words; said(id, data, item): the numbers of an objection; stands: how often a claim should stand. */
export function stories({ TR, src, fresh, settings: SETTINGS, avoid }, { SEEDS, SHOW, again, said, stands }) {
  const most = {}, times = [], settings = {};
  for (const form of FORMS) {
    const P = TR.places[form], T = {}, S = { n: 0, stands: 0, like: 0 };
    for (const i of fresh(form)) {
      const seen = new Set(), heard = new Set(); settings[i.setting] = (settings[i.setting] || 0) + 1; ok(SETTINGS.includes(i.setting), 'setting ' + i.setting); ok(i.lv[0] === 1 && i.lv[1] === 12 && i.say, i.id + ': levels and the thought');
      for (let s = 1; s <= SEEDS; s++) {
        const level = 1 + s % 12, t = performance.now(), it = TR.make(form, i.id, level, s); times.push(performance.now() - t); if (!ok(it, `${i.id} ${s}: an item`)) continue;
        const d = it.data, bad = TR.lint(it), n = words(d.text) + (d.claim ? words(d.claim) : 0), texts = [it.ask, d.text, d.claim, d.say, d.why, d.miss, d.world && d.world.cap, ...(d.replies || []), ...(d.opts || d.facts || d.checks.flatMap(x => [x.q, ...x.r])), ...(d.sides || []).filter(x => typeof x === 'string')].filter(Boolean);
        ok(!bad.length, `${it.recipe}: ${bad.join('; ')}`); ok(TR.same(TR.remake(it.recipe), it), it.recipe + ' rebuilds'); ok(n <= 32, `${i.id}: ${n} words: ${d.text}`); most[i.id] = Math.max(most[i.id] || 0, n); ok(it.setting === i.setting && it.caseId === i.id, 'setting and caseId'); ok(!/undefined/.test(TR.cases.picture(d.pic)), i.id + ': a picture');
        for (const x of texts) { if (heard.has(x)) continue; heard.add(x); ok(!banned.test(x) && !avoid.test(x), i.id + ': a word to avoid: ' + x); ok(!/[{}"']|undefined|NaN|\s\s|[–—]/.test(x), i.id + ': a hole, a dash or a straight quote: ' + x); ok(/^[\p{Lu}\d“−]/u.test(x), i.id + ': starts small: ' + x); }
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
    const chance = form === 'bet' ? 0.5 : form === 'settle' ? 0.32 : 0.2; for (const k in T) ok(T[k] / S.n <= chance + 0.12 + Math.max(0, 2 * Math.sqrt(0.22 / S.n) - 0.03), `${form}: "${k}" alone is right in ${f2(T[k] / S.n)}`);
    console.log(`${form}: options only, chance ${f2(chance)}: ` + Object.entries(T).map(([k, v]) => `${k} ${f2(v / S.n)}`).join(' · ') + (form === 'objection' ? ' · always none ' + f2(S.stands / S.n) + ' · the fact most like the claim ' + f2(S.like / S.n) : ''));
    if (form === 'objection') { ok(Math.abs(S.stands / S.n - stands) < 0.05, 'claims that stand: ' + f2(S.stands / S.n)); ok(S.like / S.n < 0.4, 'the fact most like the claim');
      const len = {}; for (const i of fresh(form)) for (let s = 1; s <= 200; s++) { const it = TR.make(form, i.id, 1, s), d = it.data, k = it.answer === 'stand' ? it.trap.answer : it.answer, n = d.replies.findIndex(Boolean), L = len[i.id] = len[i.id] || [0, 0]; L[0]++; L[1] += d.facts[k].length > d.facts[n].length ? 1 : 0; }
      console.log(`objection: the fact that matters is longer than the near one in ${f2(TR.sum(Object.values(len).map(l => l[1])) / TR.sum(Object.values(len).map(l => l[0])))}`); for (const id in len) ok(Math.abs(len[id][1] / len[id][0] - 0.5) < 0.2, `${id}: the fact that matters is longer than the near one in ${f2(len[id][1] / len[id][0])}`); }
    if (form === 'settle') { let hit = 0, n = 0, plain = 0; const by = {}, WORD = /\b(without|other|another|off|away|not|no|can’t|but|nothing|hardly)\b/i; for (const i of fresh(form)) for (let s = 1; s <= 200; s++) { const it = TR.make(form, i.id, 1, s), l = it.data.checks.map((c, j) => WORD.test(c.q) ? j : -1).filter(j => j >= 0), z = it.data.checks.map((c, j) => WORD.test(c.q) ? -1 : j).filter(j => j >= 0), v = l.length ? l.includes(it.answer) ? 1 / l.length : 0 : 1 / it.data.checks.length; hit += v; plain += z.length ? z.includes(it.answer) ? 1 / z.length : 0 : 1 / it.data.checks.length; n++; by[i.id] = (by[i.id] || 0) + v / 200; } console.log(`settle: a check with a small word like “without, other, off” is right in ${f2(hit / n)}, one without in ${f2(plain / n)}`); ok(hit / n < 0.42 && plain / n < 0.42 && Object.values(by).every(v => v < 0.55), 'settle: small words give the check away: ' + JSON.stringify(by)); }
  }
  console.log('most words before the question: ' + Object.entries(most).sort((a, b) => b[1] - a[1]).slice(0, 12).map(([k, v]) => k + ' ' + v).join(' · ')); console.log('settings: ' + JSON.stringify(settings));
  { let sum = 0, n = 0; for (const c of Object.values(src.bet)) { const w = c.rows.reduce((t, r) => t + (r.w || 1), 0); sum += c.rows.reduce((t, r) => t + (r.better === r.impulse ? (r.w || 1) : 0), 0) / w; n++; } console.log(`first impulse right in ${f2(sum / n)} of the bets`); ok(Math.abs(sum / n - 1 / 3) < 0.07, 'first impulse right in ' + f2(sum / n)); }
  times.sort((a, b) => a - b); console.log(`TR.make ${f2(times[times.length >> 1])} ms, slowest ${times.at(-1).toFixed(0)} ms`); ok(times[times.length >> 1] < 3 && times.at(-1) < 200, 'speed');
}

/** Show me: one sentence for every case. */
export function shown({ TR, fresh }) {
  const H = TR.cases.hints, mine = FORMS.flatMap(f => fresh(f).map(i => H[i.id])); ok(mine.every(Boolean) && new Set(Object.values(H)).size === Object.keys(H).length, 'a sentence of its own for each case');
  for (const f of FORMS) for (const i of fresh(f)) { const h = H[i.id] || ''; ok(words(h) <= 16 && /^[“\p{Lu}]/u.test(h) && /[.?]$/.test(h) && !/[{}"']|\s\s|[–—]/.test(h), i.id + ': show me: ' + h);
  for (let s = 1; s <= 12; s++) { const d = TR.make(f, i.id, 1, s).data; for (const x of [d.say, d.why, ...(f === 'settle' ? d.checks.map(c => c.q) : d.facts || [])]) ok(!strip(x).includes(h.replace(/[.?]$/, '')), i.id + ': the sentence hands over the answer'); } }
}

/** Who doesn't think: the fact with most words of the story, and the check without ask, again, same. asking: in how many cases a check with such a word is the right one. */
export function habits({ TR, src, fresh }, asking = 5) {
  const S = src.settle, take = (f, id, n) => draws(TR, f, id, n);
  const W = s => new Set(s.toLowerCase().replace(/[^\p{L}\d ]/gu, ' ').split(/\s+/).filter(w => w.length > 3)), ov = (a, b) => [...a].filter(x => b.has(x)).length, share = (a, xs) => { const m = Math.max(...xs), l = xs.map((x, i) => x === m ? i : -1).filter(i => i >= 0); return l.includes(a) ? 1 / l.length : 0; };
  for (const i of fresh('objection')) { const l = take('objection', i.id, 400), v = TR.sum(l.map(it => it.answer === 'stand' ? 0 : share(it.answer, it.data.facts.map(f => ov(W(f), W(it.data.text + ' ' + it.data.claim)))))) / l.length; ok(v < 0.6, `${i.id}: the words of the story give the fact away in ${f2(v)}`); }
  const M = /\b(ask|again|once more|same|closely)\b/i, l = fresh('settle').flatMap(i => take('settle', i.id, 200)), v = TR.sum(l.map(it => share(it.answer, it.data.checks.map(c => M.test(c.q) ? 0 : 1)))) / l.length; ok(v < 0.4, 'settle: never ask, never again: ' + f2(v)); ok(fresh('settle').filter(i => S[i.id].split.some(x => M.test(x.q))).length >= asking, 'settle: asking can be right'); console.log('settle: never ask, never again ' + f2(v));
}

/** The sentences of the laws, also when a claim stands or a row is turned. never: the claims that can't be true in any version. */
export function sentences({ TR, src, fresh }, never) {
  for (const c of Object.values(src.objection)) ok(never.includes(c.id) ? !c.stands && !c.help : c.stands > 0 && c.help && c.whyStands, c.id + ': can stand, or never');
  for (const f of FORMS) for (const i of fresh(f)) if (i.law) { const c = src[f][i.id]; ok(!TR.lawlines[f + '.' + i.id], i.id + ': its sentences stand in the case'); ok(i.law.holds[0] === 1, i.id + ': the thought holds'); if (c.stands || (c.rows || []).some(r => r.turned)) ok(!!i.law.turned, i.id + ': needs a row turned'); if (f === 'bet') ok(!!i.law.turned === c.rows.some(r => r.turned), i.id + ': a row is marked turned where the law has sentences for it');
    for (const L of [i.law, i.law.turned].filter(Boolean)) { ok(!L.holds.every(Boolean), i.id + ': not all four'); L.holds.forEach((h, j) => { const b = (L.breaks || {})[j]; ok(h ? !b : typeof b === 'string' && b.length <= 55 && !/\{/.test(b), `${i.id}: sentence ${j + 1} holds or has a reason: ${b}`); }); } }
  for (const law of ['key', 'order', 'never']) {
    const rest = TR.registry.filter(t => !t.case).flatMap(t => TR.places[t.place].ideas.filter(i => i.law && i.law.id === law && i.law.holds && i.law.holds[0]).map(i => ({ at: TR.hillOf(t.id), h: i.law.holds })));
    for (const f of FORMS) for (const i of fresh(f)) if (i.law && i.law.id === law) for (const { holds: h } of [i.law, i.law.turned].filter(Boolean)) if (h[0]) ok(!rest.some((a, x) => rest.some((b, y) => y > x && a.at !== b.at && [1, 2, 3].filter(k => h[k] && a.h[k] && b.h[k]).length > 1)), `${i.id}: another sentence could hold in all three puzzles of a line`);
  }
}
