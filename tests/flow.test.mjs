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
  tap('no'); ok(!at.sheet && !C.fewer(S, 'code'), 'Keep them'); let asked = 0; for (let i = 0; i < 27; i++) { S.round++; one('code', { skip: 'later' }); if (at.sheet) { asked++; tap('no'); } } ok(!asked, `then it is quiet, however often they say it: asked ${asked} times in 27 rounds`); one('last', { skip: 'later' }); one('last', { skip: 'later' }); one('last', { skip: 'later' }); ok(at.sheet && at.sheet.html.includes(TR.nameOf('last')), 'another type is asked about once, too'); tap('no'); S.round += P.recovery.asks_again_after_rounds; for (let i = 0; i < 3 && !at.sheet; i++) one('code', { skip: 'later' }); ok(at.sheet && at.sheet.html.includes(`>${S.skips.code} times`), `after ${P.recovery.asks_again_after_rounds} rounds it may be asked again, and the number is true: ${S.skips.code}`); tap('yes'); ok(C.fewer(S, 'code') && !C.fewer(S, 'guess.figures') && !C.fewer(S, 'probe.machines'), 'Fewer holds for this type and for no other of its kind'); for (let i = 0; i < 3; i++) one('code', { skip: 'later' }); ok(!at.sheet, 'who has fewer isn’t asked again');
  /* saves from before */
  const old = TR.clone(S); old.fewer = { [TR.type('code').kind]: true }; old.skips = { 4: 2, code: 1 }; old.met = {}; old.lit = {}; old.next = null; const x = TR.store.migrate(old); ok(C.fewer(x, 'code') && C.fewer(x, 'guess.figures') && !C.fewer(x, 'last'), 'an old save: a kind number still counts for its types'); ok(TR.same(x.skips, { code: 1 }) && x.met === undefined && x.lit === undefined && x.next === undefined, 'counts per kind and fields nobody reads are gone'); const bare = TR.clone(S); delete bare.fewer; ok(!C.fewer(bare, 'code') && TR.same(TR.store.migrate(bare).fewer, {}), 'a save without the field');
}
R.quick = (it, a) => !!it.trap && TR.same(it.trap.answer, a);      // the stand-ins have answers no place could compare
/* ---------- whole seasons through the flow: every sentence on a card is held against the save at that moment ---------- */
/** Plays rounds. o: { able: the ability, wild: how far kinds lie from it, more: fields of the save, card(c, S), easier(S): the word about easier ones was said, first(S): right before a first try }. Answers come from ability alone. */
const season = (n, rounds, o) => {
  const r = TR.rng('season' + n), S = begin(Object.assign(TR.store.fresh(), { player: 'season' + n })); S.draws.seed = n; S.sealed.on = false; Object.assign(S.settings, o.settings || {}); const off = {}, at0 = Date.now, day0 = at0(); let shift = 0, guard = 0; Date.now = () => day0 + shift; F.touch(); F.on();
  try { while (S.rounds < rounds && guard++ < rounds * 30) {
    const said = at.toasts.length; if (at.sheet) { tap('no'); at.sheet = null; }
    if (at.item) { const { item, o: q } = at.item, t = TR.type(item.type), k = t ? t.kind : 0; off[k] = off[k] === undefined ? (r() + r() - 1) * (o.wild || 0.8) : off[k]; const guided = item.guide && q.role === 'lesson', right = guided || r() < TR.sig(o.able + off[k] - L.difficulty(item)) * 0.95; if (o.first && !guided) o.first(S, item, q); shift += 40000; answer(right ? { right: true } : { second: r() < 0.5, quick: r() < 0.2 }); }
    else if (at.page) { const f = at.page.then; at.page = null; f(); } else if (at.lesson) { const d = at.lesson.done; at.lesson = null; d(); } else if (at.line) { const x = at.line; at.line = null; if (!x.now) x.told(0); x.done({ name: 'n', first: 0 }); } else if (at.where) { const x = at.where; at.where = null; x.told({ right: false, tapped: null, shown: 3 }); x.done(); } else if (at.visitor) { const d = at.visitor.done; at.visitor = null; d({ later: true }); }
    else if (at.card) { const c = at.card; at.card = null; if (o.card) o.card(c, S); if (S.rounds % 3 === 0) shift += 9 * 36e5; S.card = null; F.on(true); } else { F.on(true); }
    if (o.easier) for (const t of at.toasts.slice(said)) if (/a little easier/.test(t)) o.easier(S);
  } } finally { Date.now = at0; } return S;
};
{
  const hill = (S, id) => Math.max(0, ...TR.worldsOf(TR.hillOf(id)).map(t => S.places[t.place]).filter(p => p && p.lit).map(p => p.gauge)), bad = { fell: 0, dry: 0, up: 0, third: 0, easier: 0, often: 0 }, n = { cards: 0, fell: 0, dry: 0, up: 0, third: 0, easier: 0 }, ex = {};
  for (let k = 0; k < 10; k++) {
    let was = {}, visit = null; const named = {}, S = season(k, 70, { able: [-3.2, -2, -1, 0, 1, 2, 3.4][k % 7],
      card: (c, S) => {
        const x = c.sentence, now = {}; for (const id of Object.keys(S.places)) now[TR.hillOf(id)] = hill(S, id); n.cards++; const fell = Object.keys(was).some(h => now[h] < was[h]); was = now;
        if (fell) n.fell++; if (x.kind === 'plain') { if (/Every hill waits/.test(x.text) && fell) { bad.fell++; ex.fell = x.text; } if (/went down/.test(x.text) && !fell) { bad.fell++; ex.fell = 'said without a fall'; } }
        if (x.kind === 'gauge') { n.up++; const g = S.places[x.place].gauge; if (named[x.place] >= g) { bad.up++; ex.up = `${x.text} ${g}, named before: ${named[x.place]}`; } named[x.place] = g; }
        if (x.kind === 'dotted') { n.third++; const l = S.lines[x.law]; if (Object.keys(l.found).length < 3 && !C.hasThird(S, x.law)) { bad.third++; ex.third = x.law; } }
        if (c.notice && c.notice.what === 'dry') { n.dry++; const t = TR.registry.find(q => q.place === c.notice.place && !q.case); if (!C.known(S, t.id)) { bad.dry++; ex.dry = t.id; } }
      },
      easier: S => { n.easier++; if (visit === S.visit.n) bad.often++; visit = S.visit.n; const s = S.plan.step, it = s && s.recipe && TR.remake(s.recipe), last = S.level.log.filter(t => t[4] !== 2 && t[4] !== 5).slice(-5); if (!it || !(L.difficulty(it) < TR.sum(last.map(t => t[1])) / last.length)) bad.easier++; } });
  }
  line(`ten seasons of 70 rounds: ${JSON.stringify(n)}`);
  ok(n.fell > 20 && !bad.fell, `a hill fell in ${n.fell} rounds: “Every hill waits where you left it” is said on ${bad.fell} of their cards ${ex.fell || ''}`); ok(n.up > 40 && !bad.up, `“You got higher in X” ${n.up} times, at a height that was named before ${bad.up} times ${ex.up || ''}`); ok(n.dry > 5 && !bad.dry, `“You’ve met every idea near your height” ${n.dry} times, the sheet of the hill disagrees ${bad.dry} times ${ex.dry || ''}`); ok(n.third > 10 && !bad.third, `“A third place will turn up soon” ${n.third} times, none can come ${bad.third} times ${ex.third || ''}`); ok(n.easier > 5 && !bad.easier && !bad.often, `“The next ones are a little easier” ${n.easier} times, the next one wasn’t ${bad.easier} times, twice in a visit ${bad.often} times`);
}
{ /* the hills that rose stand on the card with their numbers, and what is kept for good is said */
  const bad = { rise: 0, kept: 0, back: 0 }, n = { cards: 0, rise: 0, kept: 0, back: 0 }, ex = {}, top = (S, h, k) => Math.max(0, ...TR.worldsOf(h).map(t => S.places[t.place]).filter(p => p && p.lit).map(p => p[k] || 0));
  for (let k = 0; k < 6; k++) { let was = {}, held = {}; season(40 + k, 50, { able: [-2, -1, 0, 1, 2, 3.2][k], card: (c, S) => {
    n.cards++; const now = {}, keep = {}; for (const h of new Set(Object.keys(S.places).map(TR.hillOf))) { now[h] = top(S, h, 'gauge'); keep[h] = top(S, h, 'held'); }
    if (n.first !== k) { n.first = k; was = now; held = keep; return; }      // the opening before the first card has its own page
    for (const h in now) { const x = (c.rose || []).find(r => r[0] === h), up = now[h] > (was[h] || 0); if (up) { n.rise++; if (!x || x[1] !== (was[h] || 0) || x[2] !== now[h]) { bad.rise++; ex.rise = `${h} ${was[h] || 0} → ${now[h]}: ${JSON.stringify(x)}`; } } else if (x && !x[3]) { bad.rise++; ex.rise = `${h} stands at ${now[h]} as before and is named: ${JSON.stringify(x)}`; }
      if (keep[h] > (held[h] || 0)) { n.kept++; if (!x || x[3] !== keep[h]) { bad.kept++; ex.kept = `${h} kept ${keep[h]}: ${JSON.stringify(x)}`; } } else if (x && x[3]) { bad.kept++; ex.kept = `${h} keeps no more than before: ${JSON.stringify(x)}`; } }
    if (c.sentence.kind === 'mark' && c.sentence.text !== `In ${TR.nameOf(c.sentence.place)}, height ${S.places[c.sentence.place].held} is yours for good.`) { bad.kept++; ex.kept = c.sentence.text; }
    if (c.sentence.kind === 'back') { n.back++; if (!(c.rose || []).some(r => r[0] === c.sentence.place && r[2] > r[1])) { bad.back++; ex.back = c.sentence.text; } } was = now; held = keep;
  } }); }
  line('the hills on the cards: ' + JSON.stringify(n)); ok(n.rise > 100 && !bad.rise, `every hill that rose stands on the card with its two numbers: ${bad.rise} of ${n.rise} wrong ${ex.rise || ''}`); ok(n.kept > 20 && !bad.kept, `what is kept for good is on the card when it grows: ${bad.kept} of ${n.kept} wrong ${ex.kept || ''}`); ok(!bad.back, `“You’re back up in X” only where a hill rose: ${bad.back} of ${n.back} ${ex.back || ''}`);
}
{ /* a height that was named before is not news, but the hill did rise */
  const S = made(8), p = S.places.last, blank = { joined: [], lit: [], marks: [], rose: ['last'], named: null }; Object.assign(p, { lit: 1, gauge: 6, said: 7 }); const a = R.sentence(S, Object.assign({}, blank, { from: { last: 5 } })), b = R.sentence(S, Object.assign({}, blank, { from: { last: 6 } }));
  ok(a.kind === 'back' && a.text === 'You’re back up in Last move.' && b.kind === 'plain' && TR.same(R.rises(S, Object.assign({}, blank, { from: { last: 5 } })), [['last', 5, 6, 0]]), `back up: ${a.text} · ${b.text}`);
}
{ /* a line that is drawn when three places are found already doesn't promise a third; what is kept for good is never above the hill */
  const says = n => { const S = made(8), law = Object.keys(TR.laws)[0]; S.lines[law] = { found: Object.fromEntries(['last', 'truth', 'impossible'].slice(0, n).map(x => [x, { recipe: x }])), stops: {} }; return R.sentence(S, { joined: [law], lit: [], marks: [], rose: [], named: null }).text; };
  ok(/these two\. A third/.test(says(2)) && /these three/.test(says(3)) && !/third place/.test(says(3)), `the card of a new line: ${says(3)}`);
  const o = TR.store.fresh(); o.places.last = { lit: 1, n: 9, gauge: 2, held: 5, hist: [], met: {} }; ok(TR.store.migrate(TR.clone(o)).places.last.gauge === 5, 'an older save: the hill stands at least as high as what is kept');
}
{ /* back on another day: one line, what is new and what waits, never a word about the days between */
  TR.daily = TR.daily || {}; TR.daily.next = TR.daily.next || (() => 'in 5 hours'); const S = made(9), tile = TR.climb.tile, days = TR.dailyDays, seen = new Set(); let odd = null; TR.dailyDays = TR.dailyDays && TR.dailyDays.length ? TR.dailyDays : [1];
  for (const daily of [null, { stage: 1 }, { done: true }]) for (const fresh of [true, false]) for (const wall of [null, { recipe: 'x', since: 3 }]) for (const now of [null, { step: {} }]) for (const k of [0, 1, 3]) {
    TR.climb.tile = () => ({ fresh }); S.daily = daily ? { 1: daily } : {}; S.wall = wall; S.now = now; S.rematch = Array(k).fill({}); const t = F.back(); seen.add(t);
    if ((/Daily Machine is new/.test(t)) !== !daily || /week’s Climb is open/.test(t) !== fresh || /wall still stands/.test(t) !== !!wall || /day|week|missed|away|long|since|back/i.test(t.replace('Daily Machine', '').replace('week’s Climb', '')) || t.split(/[.] /).length > 2) odd = t;
  }
  ok(!odd && seen.size > 8, `the line for coming back: ${seen.size} kinds, ${odd || 'all true'}`); S.daily = { 1: { done: true } }; S.now = null; S.rematch = []; S.walls = []; S.wall = { recipe: 'x', since: F.day() }; delete S.seen.wall; const a = F.bye(), b = F.bye(); ok(/New under Rematch: the wall/.test(a) && !/New under/.test(b) && /The wall stands/.test(b), `the first wall is introduced once: ${a} · ${b}`); S.wall = null; TR.climb.tile = tile; TR.dailyDays = days;
}
end('flow');
