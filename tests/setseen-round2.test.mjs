/* What the second review found in Set or seen (24 December 2026): one check for each finding; every one of them failed on the version before.
   node tests/setseen-round2.test.mjs [seeds]      The tape and the marks are read by checkers/setseen.mjs, which shares no code with the app. */
import { load, ok, end } from './load.mjs'; import { look, question } from '../checkers/setseen.mjs';
const TR = load(['setseen']), P = TR.places.setseen, S = P.S, N = +process.argv[2] || 40, same = TR.same, share = (n, z) => z ? Math.round(100 * n / z) : 0;
const copy = {}, hints = {}, bad = { hand: 0, lucky: 0, goes: 0, chain: 0, chains: 0, open: 0 }, names = Object.fromEntries(P.ideas.map(i => [i.id, 0]));
for (const i of P.ideas) for (let l = i.lv[0]; l <= i.lv[1]; l++) for (let s = 1; s <= N; s++) {
  const it = TR.make('setseen', i.id, l, s * 577 + l); if (!it) continue; names[i.id]++; const d = it.data, w = P.start(it), A = look(P, it, w), Q = question(A.names, it.ask), known = Object.entries({ ...Q.held, ...Q.seen }), open = it.answer.includes('?');
  /* S2: a line with a hand of the next run in which everybody who is held or seen there stands as asked, as it is or all turned round, and copying it is right */
  if (!open && l > 4) { const c = copy[i.id] = copy[i.id] || { n: 0, right: 0 }; c.n++; if (A.tape.some(q => { const t = new Set(known.map(([k, x]) => q.up[k] === x)); return q.held.some(h => h in Q.held) && t.size === 1 && d.ask.every((k, j) => (q.up[k] === it.answer[j]) === [...t][0]); })) c.right++; }
  /* 3: in the words of a line everybody who is held stands as the words say */
  for (const m of P.words(it, w).matchAll(/Run \d+, ([^:]*held[^:]*): ([^.]*)\./g)) { const st = Object.fromEntries(m[2].split(', ').map(x => x.split(' '))), H = [...m[1].matchAll(/the (\w+)(?= held| and the)/g)].map(x => x[1]), says = [...m[1].matchAll(/((?:the \w+(?:, | and )?)+) held (up|down)/g)].flatMap(x => [...x[1].matchAll(/the (\w+)/g)].map(y => [y[1], x[2]])); if (says.length < 1 || H.some(h => !says.some(x => x[0] === h)) || says.some(([k, p]) => st[k] !== p)) bad.hand++; }
  /* 2: right, though other answers were still open: then the others don't all say the same */
  if (d.tests) { const x = Object.assign({}, P.fill(it, it.answer), { fed: [] }), f = S.film(it, it.answer, x); if (/still open/.test(f.say) && f.l.some(y => /all say the same/.test(y.cap))) bad.lucky++; }
  if (l > 4 && /\b(go(es)?|went) with\b/.test(d.why)) bad.goes++;
  /* k4: no pointing sentence that stands only where something can't be known */
  const h = TR.helps.setseen.where(it, w); if (h) { const t = h.say.replace(/the (\w+)(, the \w+)*( and the \w+)?/g, 'X').replace(/\b(was|were)\b/g, 'was'), c = hints[t] = hints[t] || { n: 0, open: 0 }; c.n++; if (open) c.open++; }
  /* 10: two opposite steps one after the other below the hand */
  if (i.id === 'oppositechain') { bad.chains++; const H = d.hold[0][0]; if (!d.ask.some(a => { let k = a, n = 0; while (d.w[k]) { n += d.w[k][1]; k = d.w[k][0]; if (k === H) return n > 1; } return false; })) bad.chain++; }
  /* 5: whoever meets "or always the opposite" here has a guided puzzle before it that shows it */
  if (/Some always do the opposite/.test(S.RULE(d))) { const g = P.script['first_' + i.id]; if (!g || g.when && !g.when(it) || !/opposite/.test(TR.scripted('setseen', 'first_' + i.id).guide.map(x => x.say).join(' '))) bad.open++; }
}
for (const [id, n] of Object.entries(names)) ok(n > 0, id + ' makes no puzzles');
for (const [id, c] of Object.entries(copy)) ok(c.right === 0, `${id}: in ${share(c.right, c.n)} % a line of the tape shows the next run, and copying it is right`);
ok(!bad.hand, `${bad.hand} lines are told with the wrong hand`); ok(!bad.lucky, `${bad.lucky} lucky answers: "They all say the same", and then others were open`); ok(!bad.goes, `${bad.goes} reasons say "goes with", also of two that do the opposite`);
/* the short check of 25 December 2026: two trees are named only where they are two */
{ let n = 0, bad2 = 0; for (const i of P.ideas) for (let l = i.lv[0]; l <= i.lv[1]; l++) for (let s = 1; s <= 25; s++) { const it = TR.make('setseen', i.id, l, s * 31 + l); if (!it.answer.includes('?')) continue; for (const a of [it.answer].concat(it.answer.flatMap((x, k) => x === '?' ? [0, 1].map(v => it.answer.map((y, q) => q === k ? v : y)) : []))) { const f = S.film(it, a, P.fill(it, a)), p = f.l[f.l.length - 1].pair; n++; if (!p || same(p[0].wires, p[1].wires) !== /one on top may be up or down/.test(f.say) || same(p[0].wires, p[1].wires) !== /^Twice the same tree/.test(f.l[f.l.length - 1].cap)) bad2++; } } ok(n > 200 && !bad2, `${bad2} of ${n} verdicts call one tree two, or two trees one`); }
for (const [t, c] of Object.entries(hints)) ok(c.n < 20 || c.open < c.n, `the hint "${t}" stands only where something can’t be known (${c.n})`);
ok(!bad.chain, `oppositechain: ${share(bad.chain, bad.chains)} % without an opposite of an opposite`); ok(!bad.open, `${bad.open} puzzles with "or always the opposite" have no guided puzzle that shows it`);
end('setseen-round2');
