/* Held back means: a thought that nobody has practised. Three looks at that.
   1. By program, inside the six kinds of the draw: for every idea there is a small procedure (tools/workshop/procedures.mjs); each one is run over fresh puzzles of every held-back idea that the draw uses, from each of its three stages.
      More than 40 in 100 solved by what another idea teaches is a failure. The ideas marked spare were held back once and are practised thoughts in other clothes: three of them are the proof that this look finds such a thing.
   2. By hand, over ALL types, everyday cases and laws: tests/held_twins.json says for every held-back thought which practised ones come nearest and why they are not the same. A program can't compare thoughts, but it can see that something is there which nobody has compared:
      an idea, a case, a law or a visitor that is new, renamed or gone is a failure until somebody has looked, and so is a new sentence of a held-back idea or of one of its neighbours. A new sentence anywhere else is only noted.
   3. By program, for the ideas outside the kinds of the draw, which come one by one (params.held_pieces; tools/workshop/passed_over.mjs): what is new in them stands in no puzzle that is practised; who passes over it and does what they always do is surely right in at most 40 of 100;
      and a guided puzzle that comes right before one explains the new sign and no more: it can be solved without the thought.
   WHEN IT FAILS BECAUSE SOMETHING IS NEW: read its sentence and play two of its puzzles. Go through the thoughts under `held` in the list. Is it close to one of them? Write it there under `near` with the difference. Does it teach the same? Then one of the two has to go (`gone`), or, for an
   everyday case, it has to wait (`waits` in the list and TWINS in tools/workshop/sealed.mjs). Only then:  node tests/held.test.mjs --seen
   node tests/held.test.mjs [puzzles a level]     --list: only the second look, a few seconds     --seen: marks everything as looked at */
import fs from 'node:fs'; import path from 'node:path'; import { load, ok, end, root } from './load.mjs'; import { solves } from '../tools/workshop/procedures.mjs'; import * as Over from '../tools/workshop/passed_over.mjs';
const args = process.argv.slice(2), TR = load(['next']), N = +args.find(a => /^\d+$/.test(a)) || 8, MOST = 0.4, HABIT = 0.7, KINDS = { sort: 'sort.figures', lineup: 'lineup', who: 'who', barter: 'barter', evidence: 'evidence', fault: 'fault' }, STAGES = [[3, 4], [5, 6], [8, 9]], TWICE = { kitchen: 'shared', hole: 'floors', paid: 'shells' };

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

/* ---------- outside the draw: what is new, and what comes of it for somebody who passes over it ---------- */
{
  const D = TR.params.draw.list, home = TR.registry.filter(t => !t.case && TR.places[t.place] && !D.includes(t.kind)), kept = home.flatMap(t => TR.places[t.place].ideas.filter(i => i.held && !i.spare).map(i => [t, i, `${t.id}/${i.id}`])), range = ([a, b]) => Array.from({ length: b - a + 1 }, (_, k) => a + k), item = (t, i, lv, s) => TR.make(t.id, i.id, lv, 101 * s + 7);
  ok(kept.length === TR.params.held_pieces.count && kept.every(x => Over.KEYS.includes(x[2])) && Over.KEYS.length === kept.length, `the ideas outside the draw are those of passed_over.mjs: ${kept.map(x => x[2]).filter(k => !Over.KEYS.includes(k)).concat(Over.KEYS.filter(k => !kept.some(x => x[2] === k)))}`); let top = [0, ''], looked = 0, none = [];
  for (const [t, i, key] of kept) {
    const items = range(i.lv).flatMap(lv => Array.from({ length: N }, (_, s) => item(t, i, lv, s + 1))).filter(Boolean), blind = items.map(it => Over.solves(TR, it, key)); looked += items.length; ok(items.every(it => Over.sign(TR, it, key)), `${key}: a puzzle without what is new in it`);
    if (blind[0] === null) none.push(key); else { const v = blind.filter(x => x === 1).length / blind.length; if (v > top[0]) top = [v, key]; ok(v <= (key === 'switch/mirror' ? 0.05 : MOST), `${key}: who passes over what is new is right all the same in ${(100 * v).toFixed(0)} of 100`); }
    for (const [h, name] of (Over.habits(TR, items[0], key)).map((x, h) => [h, x[0]])) { const v = items.filter(it => Over.habits(TR, it, key)[h][1]).length / items.length; ok(v <= HABIT, `${key}: “${name}” is right in ${(100 * v).toFixed(0)} of 100`); }
    const g = TR.places[t.place].script['first_' + i.id] && TR.scripted(t.id, 'first_' + i.id); if (g) { const v = Over.solves(TR, g, key); ok(Over.sign(TR, g, key), `${key}: its guided puzzle doesn’t show what is new`); ok(v === null || v === 1 || key === 'order.drawing/ink', `${key}: its guided puzzle needs the thought that is kept back`); }      // the second ink can only be drawn with its card; what it does lap by lap isn't shown there
  }
  /* nothing says a thought aloud: the guided puzzle right before it, the “?” of its place, or a run of a practised puzzle */
  for (const [t, i, key] of kept) { const g = TR.places[t.place].script['first_' + i.id] && TR.scripted(t.id, 'first_' + i.id), mark = g ? TR.hash([g.data.why, ...g.guide.map(x => x.say)].join('|')).toString(36) : null; ok(mark === (Over.READ[key] || null), `${key}: the words of its guided puzzle are other ones than those that were read (${mark}): ${g && g.guide.map(x => x.say).join(' ')}`); }
  { const g = TR.scripted('hands', 'first_sharp'), d = g.data, bars = TR.places.hands.play(d, g.answer).bars; ok(d.j.every((x, j) => !x[5] || !x[5].quick || bars.find(b => b.j === j).h - bars.find(b => b.j === j).s === x[1]), 'the guided puzzle of hands/sharp shows what the sign is good for'); }
  for (const [place, re] of [['order.drawing', /mirror|ink|triang/i], ['rival', /one habit|two rounds|before last|count/i], ['hands', /rest|open|quicker/i], ['switch', /exactly one|dark to dark/i], ['roles.networks', /thick|look alike/i], ['teach.strings', /every second|between two/i], ['unspoken', /arrow|empty/i]]) ok(!re.test(TR.places[place].how), `the “?” of ${place} names what is kept back: ${(re.exec(TR.places[place].how) || [])[0]}`);
  { const P = TR.places.rival, pairs = P.M.PAIRS; let n = 0; const bad = []; for (const i of P.ideas.filter(i => !i.held)) for (const lv of range(i.lv)) for (let s = 1; s <= 4; s++) { const it = TR.make('rival', i.id, lv, 311 * s + lv); if (!it) continue; const l = pairs.map(p => P.run(it, [it.data.t ? p.concat(it.answer[0][2]) : p]).say).concat(TR.helps.rival.where(it, P.start(it)).say, (TR.helps.rival.decided(it) || { say: '' }).say, P.tell(it).say); for (const x of l) { n++; if (/two rounds (late|ago)|before last|played most/i.test(x)) bad.push(it.recipe + ' ' + x); } } ok(!bad.length, `a practised rival says a habit that is kept back: ${bad.length} of ${n} sentences, first ${bad[0]}`); }
  let seen = 0; const strings = t => t.world === 'strings'; for (const t of TR.registry.filter(t => !t.case && TR.places[t.place] && (kept.some(x => x[0] === t) || strings(t)))) {
    const P = TR.places[t.place], own = kept.filter(x => x[0] === t).map(x => 'first_' + x[1].id), show = (it, what) => { if (!it) return; seen++; for (const key of Over.KEYS) ok(!Over.sign(TR, it, key), `${what} shows what is kept back as ${key}`); };
    for (const i of P.ideas.filter(i => !i.held)) for (const lv of range(i.lv)) for (let s = 1; s <= Math.max(2, N >> 1); s++) { const it = item(t, i, lv, s); show(it, it && it.recipe); } for (const name of ['controls', ...Object.keys(P.script)]) if (!own.includes(name)) show(TR.scripted(t.id, name), `${t.id}, ${name}`);
  }
  console.log(`  outside the draw: ${kept.length} ideas, ${looked} puzzles; at most ${(100 * top[0]).toFixed(0)} in 100 surely solved by who passes over what is new (${top[1]}); nobody wrote that down for ${none.join(', ')}; ${seen} practised puzzles show none of it`);
}
end('held');
