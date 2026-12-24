/* Held back means: a thought that nobody has practised. For every idea of the six kinds of the draw there is a small procedure (tools/workshop/procedures.mjs); here each one is run over fresh puzzles of every held-back idea that the draw uses, from each of its three stages.
   More than 40 in 100 solved by what another idea teaches is a failure. The ideas marked spare were held back once and are practised thoughts in other clothes: they are the proof that this test finds such a thing.
   node tests/held.test.mjs [puzzles a level] */
import { load, ok, end } from './load.mjs'; import { solves } from '../tools/workshop/procedures.mjs';
const TR = load(), N = +process.argv[2] || 8, MOST = 0.4, KINDS = { sort: 'sort.figures', lineup: 'lineup', who: 'who', barter: 'barter', evidence: 'evidence', fault: 'fault' }, STAGES = [[3, 4], [5, 6], [8, 9]], TWICE = { kitchen: 'shared', hole: 'floors', paid: 'shells' };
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
