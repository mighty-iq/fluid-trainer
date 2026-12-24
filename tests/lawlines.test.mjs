/* The question about a line: node tests/lawlines.test.mjs [seeds] [show]; with NEXT=1 the types that are being built as well
   Checks: every law has four sentences and three names · no sentence over 60 characters · every idea with a law has its row (its own holds or data/lawlines.js) ·
   a reason for every false sentence, none for a true one, at most 55 characters · whichever three puzzles from three places make a line (all cases of real life
   are one place), only the first sentence holds in all three (key, order, never: at most one other) · no text of a puzzle with a law contains a name or a sentence of that law.
   Rows are read from the data; a few puzzles per idea are made as well, because a puzzle may carry its own holds and its own `turned`. `show` prints the table. */
import { load, ok, end } from './load.mjs';
const TR = load(process.env.NEXT ? ['next'] : []), SEEDS = +process.argv[2] || 4, SHOW = process.argv[3], LAWS = TR.laws, AT = TR.lawlines || {}, SAY = 60, WHY = 55;
const full = x => x && x.holds && x.holds.length ? x : null, bare = s => s.toLowerCase().replace(/\.$/, ''), t0 = Date.now();

/* ---------- the sentences ---------- */
for (const [id, L] of Object.entries(LAWS)) {
  ok(L.say.length === 4, `${id}: four sentences, not ${L.say.length}`); ok(L.names.length === 3, `${id}: three names, not ${L.names.length}`);
  for (const s of L.say) { ok(s.length <= SAY, `${id}: ${s.length} characters: ${s}`); ok(/^[\p{Lu}“]/u.test(s) && /[.?!]$/.test(s) && !/[–—]|\s\s|["']/.test(s), `${id}: how it is written: ${s}`); }
  for (const n of L.names) ok(n.length <= 40 && !/[–—]|\s\s|["']/.test(n), `${id}: the name ${n}`);      // 40: what the field for a name of one's own takes
  ok(new Set(L.say.concat(L.names).map(bare)).size === 7, id + ': the same words twice');
}

/* ---------- the rows: [law, where, place key, turned, { holds, breaks }] ---------- */
const rows = [], seen = new Set(), used = new Set(), where = t => t.case ? 'life' : TR.hillOf(t.id);
const add = (law, name, place, turned, row) => { const k = [law, name, turned, JSON.stringify(row.holds), JSON.stringify(row.breaks || {})].join('|'); if (!seen.has(k)) { seen.add(k); rows.push({ law, name, place, turned, row }); } };
const ideas = []; for (const t of TR.registry) { const p = TR.places[t.place]; if (!p) continue; for (const i of p.ideas) if (i.law && !ideas.some(x => x.i === i)) ideas.push({ t, p, i, key: t.place + '.' + i.id }); }
for (const { t, i, key } of ideas) {
  const law = i.law.id; if (!ok(LAWS[law], `${key}: no such law: ${law}`)) continue;
  const plain = full(AT[key]) || full(i.law), turned = full(AT[key + ' turned']);      // without one, every puzzle of the idea has to bring its own (checked below)
  ok(!(full(i.law) && (AT[key] || AT[key + ' turned'])), key + ': a row of its own and one in lawlines');
  for (const k of [key, key + ' turned']) if (AT[k]) used.add(k);
  if (plain) add(law, key, where(t), !!i.law.turned, plain); if (turned) add(law, key + ' turned', where(t), true, turned);
}
for (const k of Object.keys(AT)) ok(used.has(k), k + ': a row in lawlines for an idea without a law');

/* ---------- a few puzzles of every idea: the row the screen would use, and every text a player reads ---------- */
const texts = (p, it) => {
  const d = it.data || {}, out = [it.ask, it.title]; for (const f of [() => p.why(it), () => p.words(it, p.start(it)), () => p.tell(it).say, () => p.run(it, it.answer, p.fill(it, it.answer)).say, () => p.ask && p.ask(it, p.start(it))]) { try { out.push(f()); } catch (e) { ok(false, it.recipe + ': ' + e.message); } }
  for (const k of ['text', 'claim', 'say', 'why', 'miss', 'note', 'rule', 'voice']) if (typeof d[k] === 'string') out.push(d[k]);
  for (const k of ['opts', 'facts']) if (Array.isArray(d[k])) out.push(...d[k].filter(x => typeof x === 'string')); if (Array.isArray(d.checks)) for (const c of d.checks) out.push(c.q, ...(c.r || []));
  return out.filter(x => typeof x === 'string' && x);
};
let made = 0, read = 0, turnedSeen = 0; const secs = {};
for (const { t, p, i, key } of ideas) {
  const law = i.law.id, L = LAWS[law]; if (!L) continue; const forbidden = L.names.concat(L.say).map(bare), span = i.lv[1] - i.lv[0] + 1, t1 = Date.now(); let none = 0, n = 0; const gave = new Set();
  for (let s = 1; s <= SEEDS; s++) {
    const it = TR.make(t.id, i.id, i.lv[0] + (s * 5) % span, s); if (!it) continue; made++; n++;
    if (!it.law) continue;      // this puzzle of the idea doesn't carry the law
    ok(it.law.id === law, key + ': the puzzle carries another law'); const row = TR.lines.law(it); if (it.law.turned) turnedSeen++;
    if (full(row)) add(law, key + (it.law.turned ? ' turned' : ''), where(t), !!it.law.turned, { holds: row.holds, breaks: row.breaks || {} }); else none++;
    for (const x of texts(p, it)) { read++; const low = x.toLowerCase(), hit = forbidden.find(f => low.includes(f)); if (hit) gave.add(`“${hit}” in: ${x.slice(0, 90)}`); }
  }
  ok(n > 0, key + ': no puzzle could be made'); ok(!none, `${key}: no row for the sentences of ${law} (${none} of ${n} puzzles)`); ok(!gave.size, `${key}: a text gives the law away: ${[...gave][0]}`);
  secs[t.place] = (secs[t.place] || 0) + (Date.now() - t1) / 1000;
}

/* ---------- every row: four entries, a reason exactly where a sentence is false ---------- */
for (const { law, name, row } of rows) {
  if (!ok(row.holds.length === 4 && row.holds.every(h => h === 0 || h === 1), `${name}: holds has four entries of 0 or 1`)) continue; const B = row.breaks || {};
  ok(Object.keys(B).every(k => /^[0-3]$/.test(k)), name + ': a reason for a sentence that isn’t there');
  row.holds.forEach((h, j) => {
    const why = B[j]; if (h) return ok(!why, `${name}: sentence ${j + 1} holds and has a reason`);
    if (!ok(typeof why === 'string' && why, `${name}: sentence ${j + 1} is false and has no reason`)) return;
    ok(why.length <= WHY, `${name}: ${why.length} characters: ${why}`); ok(/^[\p{Lu}\d]/u.test(why) && /[.?!]$/.test(why) && !/[–—]|\s\s|["']|undefined|NaN/.test(why), `${name}: how it is written: ${why}`);
    ok(!LAWS[law].names.concat(LAWS[law].say).some(x => bare(why) === bare(x)), `${name}: the reason is a sentence of the law`);
  });
}

/* ---------- a line: three places, only the first sentence may hold in all three ---------- */
const byLaw = {}; for (const r of rows) if (r.row.holds.length === 4 && r.row.holds[0]) ((byLaw[r.law] = byLaw[r.law] || {})[r.place] = byLaw[r.law][r.place] || []).push(r);
let triples = 0;
for (const law of Object.keys(LAWS)) {
  const P = byLaw[law] || {}, places = Object.keys(P).sort(), bad = [0, 0, 0, 0], first = []; let few = null;
  for (let a = 0; a < places.length; a++) for (let b = a + 1; b < places.length; b++) for (let c = b + 1; c < places.length; c++)
    for (const x of P[places[a]]) for (const y of P[places[b]]) for (const z of P[places[c]]) { triples++; if ([1, 2, 3].filter(k => x.row.holds[k] && y.row.holds[k] && z.row.holds[k]).length > 1) few = [x.name, y.name, z.name].join(' + '); for (const k of [1, 2, 3]) if (x.row.holds[k] && y.row.holds[k] && z.row.holds[k]) { bad[k]++; first[k] = first[k] || [x.name, y.name, z.name].join(' + '); } }
  /* The screen leaves out a wrong sentence that is true in all three (key, order and never have some), so at least two wrong ones have to stay. */
  ok(!few, `${law}: fewer than two wrong sentences are left for ${few}`); if (!['key', 'order', 'never'].includes(law)) for (const k of [1, 2, 3]) ok(!bad[k], `${law}: “${LAWS[law].say[k]}” holds in all three puzzles of ${bad[k]} possible lines (places: ${places.filter(q => P[q].some(r => r.row.holds[k])).join(', ')}), for one ${first[k]}`);
  if (SHOW) { console.log(`\n${law}: ${LAWS[law].say[0]}`); for (const k of [1, 2, 3]) console.log(`  ${k + 1} ${LAWS[law].say[k]}  → holds in ${places.filter(q => P[q].some(r => r.row.holds[k])).join(', ') || 'no place'}`); for (const q of places) for (const r of P[q]) console.log(`    ${r.row.holds.join('')} ${r.name}`); }
}
/* What a line can't be built from yet is said, not hidden. */
const thin = Object.keys(LAWS).filter(x => Object.keys(byLaw[x] || {}).length < 3);
console.log(`rows ${rows.length} · ideas with a law ${ideas.length} · puzzles made ${made} (turned ${turnedSeen}) · texts read ${read} · triples ${triples} · ${((Date.now() - t0) / 1000).toFixed(1)} s`);
console.log('laws in fewer than three places, no line yet: ' + (thin.map(x => `${x} (${Object.keys(byLaw[x] || {}).sort().join(', ') || 'none'})`).join(' · ') || 'none'));
if (SHOW) console.log('seconds by place: ' + Object.entries(secs).sort((a, b) => b[1] - a[1]).map(([k, v]) => k + ' ' + v.toFixed(1)).join(' · '));
end('lawlines');
