/* What the second programs of the six places of the draw have in common: which puzzles are looked at, and how a result is reported.
   A checker exports check(TR, item, o) → [complaint, …], empty if its own answer is the app's answer and the judge takes nothing else. It works everything out from what a player sees and shares no code with the app's places.
   run(place, type, check, { spoil, allow }) plays every idea on every level, the fixed puzzles and the sealed ones of this type. allow: so large a share of the open puzzles may have a complaint (In or out: another fair reading); of the sealed ones none.
     node checkers/<place>.mjs [--n 60] [--ideas a,b] [--sealed] [--spoil]      exit 1 on a complaint too many
     --sealed: only the finished puzzles of data/sealed.js · --spoil: changes every puzzle behind the place's back, the program has to complain */
import path from 'node:path'; import { load } from '../tests/load.mjs';
export const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1]; }, flag = k => process.argv.includes('--' + k);
/** Is this file the one that was started? */
export const started = url => !!process.argv[1] && path.basename(process.argv[1]) === path.basename(new URL(url).pathname);
export function run(place, type, check, o = {}) {
  const TR = load([place]), P = TR.places[place], N = +arg('n', 60), only = arg('ideas', '').split(',').filter(Boolean), items = [], t0 = Date.now();
  if (!flag('sealed')) {
    for (const i of P.ideas) if (!only.length || only.includes(i.id)) for (let l = i.lv[0]; l <= i.lv[1]; l++) for (let s = 1; s <= N; s++) { const it = TR.make(type, i.id, l, 7919 * s + l); if (it) items.push(it); else console.log(`no puzzle: ${i.id} level ${l} seed ${7919 * s + l}`); }
    if (!only.length) for (const s of [...Object.keys(P.script), 'controls']) { const it = TR.scripted(type, s); if (it) items.push(it); }
  }
  for (const k of Object.values(TR.sealed ? TR.sealed.kinds : {})) if (k.type === type) for (const x of k.bands.flat()) if (!only.length || only.includes(x.idea)) items.push(Object.assign(TR.clone(x.part), { sealed: true }));
  const sum = {}; let bad = 0, worst = 0; for (const it of items) { const sealed = !!it.sealed; delete it.sealed; if (flag('spoil')) o.spoil(it); const s = sum[it.idea] = sum[it.idea] || [0, 0]; s[0]++; let c; try { c = check(TR, it, { sealed }); } catch (e) { c = ['can’t be read: ' + e.message]; } if (!c.length) continue; s[1]++; if (sealed) worst++; if (bad++ < 25) console.log(it.recipe + ': ' + c.slice(0, 3).join(' · ')); }
  for (const [id, [n, b]] of Object.entries(sum)) console.log(id.padEnd(16) + String(n).padStart(5) + ' puzzles' + (b ? `, ${b} with a complaint` : ''));
  console.log(`${place}: ${items.length} puzzles, ${bad} with a complaint, ${((Date.now() - t0) / 1000).toFixed(0)} s${flag('spoil') ? ' (spoiled on purpose)' : ''}`); process.exit(worst || bad > items.length * (o.allow || 0) ? 1 : 0);
}
