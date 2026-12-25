/* The doors for puzzles from outside (CONTRACTS-M4 §0): a machine that a player laid becomes a box with the place's own checks; no recipe rebuilds it; an update keeps the code and drops the half-played state. */
import { load } from './load.mjs';
const TR = load(), P = TR.places.probe, W = TR.worlds.machines; let ok = 0, bad = 0;
const is = (x, what) => { if (x) ok++; else { bad++; console.log('  ' + what); } };
const say = { why: 'Inside: +2, then triples.', win: '15 it is.', short: '+2, then triples' };
let made = 0; for (const s of [[['+', 2], ['*', 3]], [['*', 2], ['+', 1]], [['*', 3]], [['cap', 6]]]) for (const asked of [4, 7, 9, 11]) {
  const part = P.fromRule({ s }, asked, null, 'x' + asked, say); if (!part) continue; made++;
  const it = TR.custom('probe.machines', part, 'hid'), l = TR.lint(it);
  is(!l.length, `${JSON.stringify(s)} asked ${asked}: ${l.join(' · ')}`); is(part.answer[0] === W.play({ s }, [[asked]])[0], 'wrong answer'); is(TR.remake(it.recipe) === null, 'a recipe rebuilds a machine from outside: ' + it.recipe);
  is(part.data.good.length <= TR.params.hide.good_most && part.data.tests >= part.data.good.length, 'fewer tests than needed');
  is(JSON.stringify(P.fromRule({ s }, asked, null, 'x' + asked, say)) === JSON.stringify(part), 'the same code gives another box');
}
is(made >= 8, `only ${made} of 16 can be made`);
is(P.fromRule({ s: [['+', 3], ['-', 3]] }, 7, null, 1, say) === null, 'a machine that does nothing becomes a puzzle');
let decoy = 0; for (let x = 0; x <= 12; x++) { const p = P.fromRule({ s: [['+', 2], ['*', 3]] }, 7, x, 1, say); if (p) { decoy++; is(p.trap && p.trap.answer[0] !== p.answer[0] && W.play(p.data.door, [[x]])[0] === W.play(p.data.rule, [[x]])[0], 'the decoy doesn’t fit what it shows'); } }
is(decoy > 0, 'no decoy works'); is(!P.fromRule({ s: [['+', 2], ['*', 3]] }, 7, 7, 1, say), 'the asked number can be shown');
console.log(`outside: ${ok} ok, ${bad} failed`); process.exit(bad ? 1 : 0);
