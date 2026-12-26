/* What goes through js/ui/flow.js, without a screen (tests/stage.mjs): "Show it", skipping and its three reasons, "Fewer of these?", what the cards say, what a round looks like.
   node tests/flow.test.mjs */
import { ok, end, stand } from './load.mjs'; import { stage } from './stage.mjs';
const { TR, F, at, begin, answer, tap } = stage(['tests/fake_places.js']), C = TR.composer, R = TR.record, L = TR.level, M = TR.measure, Q = TR.moves, K = TR.stuck, N = TR.lines, P = TR.params;
const live = TR.registry.filter(t => t.status === 'live'), line = x => console.log('  ' + x);
/** A player in the middle of it: some rounds played, the start over, these types met. */
const made = (n, more, types) => {
  const S = TR.store.fresh(); Object.assign(S, { player: 'flow' + n, intro: 4, round: 12, rounds: 12, puzzles: 40, created: new Date(Date.now() - 40 * 864e5).toISOString() }); S.draws.seed = n; stand(S, 0); S.visit = Object.assign(S.visit, { at: Date.now(), rounds: 2, n: 9 }); for (const m of P.moves.order) Q.taught(S, m, 20000), S.moves[m].step = 3;
  for (const t of types || ['teach.figures', 'order.grids', 'probe.machines', 'missing.figures', 'last', 'truth', 'kinds', 'who']) { C.open(S, t); C.place(S, TR.type(t).place).n = 6; S.seen['c:' + t] = 1; } S.born = {}; begin(S); C.start(S, F.day()); return Object.assign(S, more || {});
};

{ /* "Show it. Counts as a miss." before the first try hands over no answer at all. In every type the puzzle counts, and nothing throws */
  let n = 0; const threw = {}, silent = {}; for (const t of live) { const S = made(1, {}, [t.case ? 'last' : t.id]); const all = TR.trained(t.place), few = all.filter((_, k) => k % Math.ceil(all.length / 7) === 0); for (const i of few) for (const lv of new Set(i.lv)) {
    const it = TR.make(t.id, i.id, lv, 5 + lv); if (!it || !it.trap) continue; const before = S.puzzles, step = { what: 'puzzle', type: t.id, recipe: it.recipe, role: t.case ? 'case' : 'practice', slot: 'second', p: 0.75 }; n++;
    try { F.play(step, { mode: 'round', item: it, then: () => {} }); answer({ shown: true }); } catch (e) { threw[t.id] = e.message; continue; } if (!t.case && S.puzzles !== before + 1) silent[t.id] = `${S.puzzles - before} counted`;
  } }
  ok(n > 300, `puzzles with a quick answer were tried: ${n}`); ok(!Object.keys(threw).length, `“Show it” throws in ${Object.keys(threw).length} types: ${Object.entries(threw).slice(0, 3).map(x => x.join(' ')).join(', ')}`); ok(!Object.keys(silent).length, '“Show it” counts as one first try everywhere: ' + JSON.stringify(silent));
}

/* From here on the puzzles are stand-ins with the ideas, heights, laws and quick answers of the real ones: only the drawing is left out, so that hundreds of rounds take seconds. */
TR.fake.quick(); TR.fake.visitors();
const item = (type, more) => { const i = TR.trained(TR.type(type).place).find(i => !i.law), it = TR.make(type, i.id, i.lv[0], 5), step = Object.assign({ what: 'puzzle', type, recipe: it.recipe, role: 'practice', slot: 'second', p: 0.75 }, more); return [step, it]; };
/** Plays one puzzle of the round. how: as for answer(). Returns the options the item screen got. */
const one = (type, how, more, mode) => { const [step, it] = item(type, more); F.play(step, { mode: mode || 'round', item: it, then: () => {} }); const o = at.item.o; answer(how); return o; };

{ /* skipping: the reason, the shelf, and "Fewer of these?" */
  let S = made(2); ok(one('last', { skip: 'later' }).why && one('last', { skip: 'easy' }, { rematch: true }).why && one('last', { right: true }, { role: 'piece' }).why, 'Skip asks for the reason in a round, at a rematch and at a kept-back idea, which must look like any other puzzle');
  ok(!one('bet', { right: true }, { role: 'case' }).why && !one('last', { right: true }, { role: 'sent' }, 'sent').why && !one('last', { right: true }, { role: 'hidden' }, 'hidden').why, 'it asks nothing where the answer would change nothing: an everyday case, a puzzle from a friend');
  S = made(3); for (const why of ['easy', 'hard', 'later']) one('last', { skip: why }); ok(!S.rematch.length, `nothing skipped goes on the Rematch shelf: ${S.rematch.length}`); one('last', {}); ok(S.rematch.length === 1, 'what was missed does'); ok(at.rows.map(r => r.why || '').join() === 'easy,hard,later,', 'the log knows the reason: ' + at.rows.map(r => r.why || '').join());
  S = made(4); const [step] = item('last'); S.rematch = [{ type: 'last', idea: step.recipe.split('~')[2], level: 1, round: 3, day: 1, recipe: step.recipe }]; F.rematch(0); ok(at.item && at.item.o.why, 'a rematch from the shelf opens'); answer({ skip: 'later' }); ok(!S.rematch.length && /Off the shelf/.test(at.page.html) && !/stays on the shelf/.test(at.page.html), 'a skipped rematch leaves the shelf, and the page says so'); ok(!at.sheet && !S.skips.last, 'and it is no “Not now” to the kind: the player came by themselves');
  /* three types of one kind, one "Not now" each: nothing to ask */
  S = made(5, {}, ['probe.machines', 'guess.figures', 'code', 'last']); const kinds = ['probe.machines', 'guess.figures', 'code'].map(t => TR.type(t).kind); ok(new Set(kinds).size === 1, 'the three are of one kind: ' + kinds); for (const t of ['probe.machines', 'guess.figures', 'code']) one(t, { skip: 'later' }); ok(!at.sheet, 'one “Not now” each to three places of a kind: no question');
  one('code', { skip: 'easy' }); one('code', { skip: 'hard' }); ok(!at.sheet && S.skips.code === 1, 'too easy and too hard don’t count'); one('code', { skip: 'later' }); ok(!at.sheet, 'the second'); one('code', { skip: 'later' }); ok(at.sheet && /Three times/.test(at.sheet.html) && at.sheet.html.includes(TR.nameOf('code')) && !at.sheet.html.includes(TR.nameOf('guess')), 'the third “Not now” to one place asks, and what it says is true: ' + (at.sheet || {}).html);
  tap('no'); ok(!at.sheet && !C.fewer(S, 'code'), 'Keep them'); for (let i = 0; i < 2; i++) one('code', { skip: 'later' }); ok(!at.sheet, 'then it is quiet'); one('code', { skip: 'later' }); ok(at.sheet && /Six times/.test(at.sheet.html), 'until three more: six times'); tap('yes'); ok(C.fewer(S, 'code') && !C.fewer(S, 'guess.figures') && !C.fewer(S, 'probe.machines'), 'Fewer holds for this type and for no other of its kind'); for (let i = 0; i < 3; i++) one('code', { skip: 'later' }); ok(!at.sheet, 'who has fewer isn’t asked again');
  /* saves from before */
  const old = TR.clone(S); old.fewer = { [TR.type('code').kind]: true }; old.skips = { 4: 2, code: 1 }; old.met = {}; old.lit = {}; old.next = null; const x = TR.store.migrate(old); ok(C.fewer(x, 'code') && C.fewer(x, 'guess.figures') && !C.fewer(x, 'last'), 'an old save: a kind number still counts for its types'); ok(TR.same(x.skips, { code: 1 }) && x.met === undefined && x.lit === undefined && x.next === undefined, 'counts per kind and fields nobody reads are gone'); const bare = TR.clone(S); delete bare.fewer; ok(!C.fewer(bare, 'code') && TR.same(TR.store.migrate(bare).fewer, {}), 'a save without the field');
}
end('flow');
