/* Held back means: a thought that nobody has practised. Two looks at that.
   1. By program, inside the six kinds of the draw: for every idea there is a small procedure (tools/workshop/procedures.mjs); each one is run over fresh puzzles of every held-back idea that the draw uses, from each of its three stages.
      More than 40 in 100 solved by what another idea teaches is a failure. The ideas marked spare were held back once and are practised thoughts in other clothes: three of them are the proof that this look finds such a thing.
   2. By hand, over ALL types, everyday cases and laws: tests/held_twins.json says for every held-back thought which practised ones come nearest and why they are not the same. A program can't compare thoughts, but it can see that something is there which nobody has compared:
      an idea, a case, a law or a visitor that is new, renamed or gone is a failure until somebody has looked, and so is a new sentence of a held-back idea or of one of its neighbours. A new sentence anywhere else is only noted.
   WHEN IT FAILS BECAUSE SOMETHING IS NEW: read its sentence and play two of its puzzles. Go through the thoughts under `held` in the list. Is it close to one of them? Write it there under `near` with the difference. Does it teach the same? Then one of the two has to go (`gone`), or, for an
   everyday case, it has to wait (`waits` in the list and TWINS in tools/workshop/sealed.mjs). Only then:  node tests/held.test.mjs --seen
   node tests/held.test.mjs [puzzles a level]     --list: only the second look, a few seconds     --seen: marks everything as looked at */
import fs from 'node:fs'; import path from 'node:path'; import { load, ok, end, root } from './load.mjs'; import { solves } from '../tools/workshop/procedures.mjs';
const args = process.argv.slice(2), TR = load(['next']), N = +args.find(a => /^\d+$/.test(a)) || 8, MOST = 0.4, KINDS = { sort: 'sort.figures', lineup: 'lineup', who: 'who', barter: 'barter', evidence: 'evidence', fault: 'fault' }, STAGES = [[3, 4], [5, 6], [8, 9]], TWICE = { kitchen: 'shared', hole: 'floors', paid: 'shells' };

/* ---------- the list: every type, every case ---------- */
const FILE = path.join(root, 'tests/held_twins.json'), LIST = JSON.parse(fs.readFileSync(FILE, 'utf8')), short = s => String(s).length > 90 ? String(s).slice(0, 88) + ' …' : s;
/** Everything that can be practised or is held back: { 'type/idea': { say, held, spare, kind } }, the cases too (their types are bet, objection and settle), the laws as 'law/key' and the visitors as 'visitor/id'. */
const ALL = () => Object.fromEntries(TR.registry.filter((t, i, l) => TR.places[t.place] && TR.places[t.place].ideas && l.findIndex(q => q.place === t.place) === i).flatMap(t => TR.places[t.place].ideas.map(i => [`${t.id}/${i.id}`, { say: i.say, held: !!i.held, spare: !!i.spare, kind: t.kind, real: !!t.case }])).concat(Object.entries(TR.laws).map(([k, l]) => ['law/' + k, { say: l.say[0] }]), Object.values(TR.places).filter(p => p.visitor).map(p => ['visitor/' + p.id, { say: told(p) }])));
/** All that a visitor says after its eight puzzles. */
function told(p) { let s = ''; for (let i = 1; i <= TR.params.visitors.items; i++) { const it = TR.scripted(p.id, 'v' + i); s += it ? (p.tell(it) || {}).say + ' ' : '? '; } return s; }
const words = s => typeof s === 'string' ? s.trim().split(/\s+/).length : 0;
/** What is missing or wrong in the list. all: ALL(), twins: TR.sealedTwins, used: { type: [ideas in the sealed puzzles] } */
function gaps(list, all, twins, used) {
  const old = id => { if (!id) return false; const [t, i] = id.split('/'), m = (list.seen[t] || {})[i]; return m !== undefined && all[id] && m !== String(TR.hash(all[id].say)); };
  const bad = [], seen = new Set(Object.entries(list.seen).flatMap(([t, l]) => Object.keys(l).map(i => `${t}/${i}`))), trained = id => all[id] && !all[id].held;
  for (const id in all) if (!seen.has(id)) bad.push(`new, or renamed: ${id} (“${short(all[id].say)}”). Nobody has compared it with the thoughts that are held back`);
  for (const id of new Set([...Object.keys(list.held), ...Object.values(list.held).flatMap(e => Object.keys(e.near || {}).concat((e.waits || []).map(c => Object.keys(all).find(k => all[k].real && k.split('/')[1] === c)))), ...Object.values(list.gone).flatMap(e => e.practised || [])])) if (old(id)) bad.push(`${id} says something else now (“${short(all[id].say)}”), and a held-back thought was compared with the old sentence. Is the reason in the list still true?`);
  for (const id of seen) if (!all[id]) bad.push(`gone, or renamed: ${id}`);
  for (const id in all) if (all[id].held && !(all[id].spare ? list.gone : list.held)[id]) bad.push(`${id} is ${all[id].spare ? 'a spare' : 'held back'}, but the list says nothing about it under “${all[id].spare ? 'gone' : 'held'}”`);
  for (const [id, e] of Object.entries(list.held)) {
    if (!all[id] || !all[id].held || all[id].spare) bad.push(`${id} stands in the list, but is not held back`); if (words(e.thought) < 6 || words(e.thought) > 40) bad.push(`${id}: the thought in one plain sentence, please`);
    if (Object.keys(e.near || {}).length < 2) bad.push(`${id}: fewer than two neighbours`); for (const [n, why] of Object.entries(e.near || {})) { if (!trained(n)) bad.push(`${id}: its neighbour ${n} is ${all[n] ? 'held back itself' : 'not there'}`); if (words(why) < 6) bad.push(`${id}: why is ${n} not the same?`); }
    for (const c of e.waits || []) { const x = Object.keys(all).find(k => all[k].real && k.split('/')[1] === c); if (!x) bad.push(`${id}: there is no everyday case ${c}`); else if (twins[c] !== all[id].kind) bad.push(`${id}: the case ${c} teaches this thought, but TR.sealedTwins doesn’t keep it back for kind ${all[id].kind}`); if (e.near && e.near[x]) bad.push(`${id}: ${c} can’t be the same and not the same`); }
  }
  for (const c in twins) if (!Object.values(list.held).some(e => (e.waits || []).includes(c))) bad.push(`TR.sealedTwins keeps back the case ${c}, but no thought in the list says why`);
  for (const [id, e] of Object.entries(list.gone)) { if (!all[id] || !all[id].spare) bad.push(`${id} was given up, so it has to be a spare`); if (!e.practised || !e.practised.length || e.practised.some(n => !trained(n))) bad.push(`${id}: where is it practised?`); if (words(e.why) < 6) bad.push(`${id}: why was it given up?`); }
  for (const t in used) for (const i of used[t]) if (!list.held[`${t}/${i}`]) bad.push(`the sealed puzzles use ${t}/${i}, and nobody has compared that thought`);
  return bad;
}
{
  const all = ALL(), mark = id => String(TR.hash(all[id].say)), used = Object.fromEntries(Object.values(TR.sealed.kinds).map(k => [k.type, [...new Set(k.bands.flat().map(x => x.idea))]]));
  if (args.includes('--seen')) {
    const was = new Set(Object.entries(LIST.seen).flatMap(([t, l]) => Object.keys(l).map(i => `${t}/${i}`))), fresh = Object.keys(all).filter(id => !was.has(id)); LIST.seen = {}; for (const id in all) { const [t, i] = id.split('/'); (LIST.seen[t] = LIST.seen[t] || {})[i] = mark(id); }
    const text = fs.readFileSync(FILE, 'utf8'), at = text.indexOf('\n "seen": '); fs.writeFileSync(FILE, text.slice(0, at) + '\n "seen": {\n' + Object.entries(LIST.seen).map(([t, l]) => `  ${JSON.stringify(t)}: ${JSON.stringify(l)}`).join(',\n') + '\n }\n}\n'); console.log(`  marked as looked at: ${Object.keys(all).length} ideas, cases and laws${was.size ? `, new among them: ${fresh.join(', ') || 'none'}` : ''}`);
  }
  const bad = gaps(LIST, all, TR.sealedTwins || {}, used); bad.forEach(b => ok(false, b)); ok(!bad.length, `${bad.length} things in tests/held_twins.json. What to do: the head of this file`);
  const held = Object.keys(LIST.held).length, near = Object.values(LIST.held).reduce((n, e) => n + Object.keys(e.near).length, 0); console.log(`  list: ${held} held-back thoughts against ${Object.values(all).filter(x => !x.held).length} practised ideas, cases and laws; ${near} neighbours, ${Object.keys(TR.sealedTwins || {}).length} cases that wait, ${Object.keys(LIST.gone).length} thoughts given up`);
  const other = Object.keys(all).filter(id => { const [t, i] = id.split('/'); return LIST.seen[t] && LIST.seen[t][i] && LIST.seen[t][i] !== mark(id); }); if (other.length) console.log(`  only a note, no failure: ${other.length} sentences have new words since somebody compared them. Is the thought still the same? ${other.slice(0, 12).join(', ')}${other.length > 12 ? ' …' : ''}`);
  /* the look itself, on lists that are spoilt on purpose */
  const spoil = f => { const l = TR.clone(LIST), a = TR.clone(all), t = TR.clone(TR.sealedTwins || {}); f(l, a, t); return gaps(l, a, t, used).length > bad.length; }, one = Object.keys(LIST.held)[0], shy = Object.keys(LIST.held).find(k => LIST.held[k].waits);
  ok(spoil((l, a) => { a['fault/brandnew'] = { say: 'A new thought.', held: false }; }), 'an idea that nobody has looked at is found'); ok(spoil((l, a) => { a['bet/brandnew'] = { say: 'A new case.', held: false, real: true }; }), 'a new everyday case is found');
  ok(spoil((l, a) => { a['bet/renamed'] = a['bet/twobuses']; delete a['bet/twobuses']; }), 'a case with a new name is found'); ok(spoil((l, a) => { delete a['fault/shared']; }), 'an idea that is gone is found'); ok(spoil((l, a) => { a['fault/shared'].say = 'Another thought under the old name.'; }), 'a neighbour with another sentence is found'); ok(spoil((l, a) => { a['visitor/vbang'].say += ' And more.'; }), 'a visitor that says something else is found'); ok(!spoil((l, a) => { const id = Object.keys(a).find(k => !a[k].held && k.startsWith('kinds/') && !JSON.stringify(l).includes(`"${k}"`)); a[id].say = 'Other words.'; }), 'other words far from every held thought are only noted'); ok(spoil(l => { l.held[one].near = {}; }), 'a thought without neighbours is found');
  ok(spoil((l, a, t) => { delete t[LIST.held[shy].waits[0]]; }), 'a case that teaches a held thought and does not wait is found'); ok(spoil((l, a) => { a[Object.keys(l.held[one].near)[0]].held = true; }), 'a neighbour that nobody practises is found'); ok(spoil(l => { delete l.held['fault/' + used.fault[0]]; }), 'a sealed thought that nobody has compared is found');
}
if (args.includes('--list') || args.includes('--seen')) end('held, the list');

/* ---------- what the ideas of the same place teach ---------- */
for (const [place, type] of Object.entries(KINDS)) {
  const P = TR.places[place], held = P.ideas.filter(i => i.held); ok(held.filter(i => !i.spare).length >= 4, place + ': four held-back ideas'); let top = [0, ''], n = 0;
  for (const h of held) for (const st of STAGES) {
    const items = st.filter(l => l >= h.lv[0] && l <= h.lv[1]).flatMap(l => Array.from({ length: N }, (_, s) => TR.make(type, h.id, l, 101 * s + 7))).filter(Boolean); if (!items.length) continue; n += items.length;
    const share = id => items.filter(it => solves(TR, place, id, it)).length / items.length;
    if (h.spare) { if (TWICE[h.id]) ok(share(TWICE[h.id]) > 0.9, `${place}: ${h.id} should be found out, ${TWICE[h.id]} solves only ${(100 * share(TWICE[h.id])).toFixed(0)} in 100`); continue; }
    ok(share(h.id) > 0.9, `${place}: its own procedure solves ${(100 * share(h.id)).toFixed(0)} in 100 of ${h.id}`);
    for (const i of P.ideas) if (i.id !== h.id && !i.spare) { const v = share(i.id); if (v > top[0]) top = [v, `${i.id} on ${h.id}, levels ${st.join(' and ')}`]; ok(v <= MOST, `${place}: what ${i.id} teaches solves ${(100 * v).toFixed(0)} in 100 of ${h.id}, levels ${st.join(' and ')}`); }
  }
  console.log(`  ${place}: ${n} puzzles, at most ${(100 * top[0]).toFixed(0)} in 100 solved by another idea${top[1] ? ` (${top[1]})` : ''}`);
}
end('held');
