/* Climb and the weekly goal: the rules of the ladder, the sixty weeks, the mountain, the words. node tests/climb.test.mjs */
import fs from 'node:fs'; import { load, ok, end } from './load.mjs'; import { judge, LEVELS } from '../tools/climb.mjs';
const TR = load(['js/ui/climb.js']), K = TR.climb, G = TR.goal, P = TR.params, same = TR.same, MON = Date.parse(TR.brand.dayOne + 'T00:00:00Z'), WEEK = 7 * 864e5;
const player = kinds => { const S = TR.store.fresh(), seen = new Set(); S.open = TR.registry.filter(t => !t.case && !P.draw.list.includes(t.kind) && !seen.has(t.kind) && seen.add(t.kind)).slice(0, kinds).map(t => t.id); return S; };

/* the sixty weeks: every rule, and the checker finds broken ones */
ok(!judge(TR.climbWeeks).length, 'the sixty weeks keep every rule: ' + judge(TR.climbWeeks).slice(0, 3)); ok(LEVELS.length === P.climb.puzzles && TR.climbWeeks.length === P.climb.weeks, 'sixty weeks of fifteen');
const spoil = (what, f) => { const w = TR.clone(TR.climbWeeks); f(w); ok(judge(w).length > 0, 'the checker notices: ' + what); }, any = (id, f) => { const p = TR.places[id], t = TR.registry.find(x => x.place === id), i = p.ideas.find(f); return TR.make(t.id, i.id, i.lv[0], 5).recipe; };
spoil('a puzzle twice', w => { w[8][0] = w[0][0]; }); spoil('levels that fall', w => { w[0].reverse(); }); spoil('a law', w => { w[2][0] = any('order', i => i.law); }); spoil('a held-back idea', w => { w[2][3] = any('sort', i => i.held); }); spoil('a kind of the draw', w => { w[2][3] = any('sort', i => !i.held); });
spoil('an idea with a guide of its own', w => { w[2][0] = any('enough', () => true); }); spoil('a short week', w => { w[3].pop(); }); spoil('a missing week', w => { w.pop(); }); spoil('a recipe nobody can build', w => { w[1][1] = 'last~1~nothing~3~1'; }); spoil('a type twice in a row', w => { w[5][1] = w[5][0]; });

/* the week */
ok(K.week(MON) === 1 && K.week(MON - 864e5) === 1, 'the first day lies in week 1, and so does its Monday'); ok(K.week(MON + 6 * 864e5) === 2 && K.week(MON - 40 * 864e5) === 1, 'the next Monday is week 2; a wrong clock gives week 1');
ok(same(K.list(61), K.list(1)) && !same(K.list(60), K.list(1)), 'after sixty weeks the list starts again');

/* when it opens */
{ const S = player(6), before = JSON.stringify(S); ok(!K.open(S) && K.now(S, MON) === null && K.tile(S, MON).off && JSON.stringify(S) === before, 'closed with six kinds, and nothing is written'); ok(K.open(player(7)) && !K.tile(player(7), MON).off, 'open with seven'); }

/* a ladder: marks as a list; reload = the save goes through JSON after every step */
function climb(marks, time = MON) {
  let S = player(8); const pages = [], still = JSON.stringify([S.level, S.places, S.rematch, S.lines, S.puzzles, S.log]);
  for (let guard = 0; guard < 60; guard++) {
    S = JSON.parse(JSON.stringify(S)); let n = K.now(S, time); if (n.page) { pages.push([n.i, n.page]); ok(K.page(S).includes('<svg') && n.button, 'a page and its button'); ok(K.now(S, time).page === n.page, 'the page comes again until it was read'); K.turn(S); n = K.now(S, time); ok(!n.page, 'read once'); }
    if (n.over) break; const item = TR.remake(n.recipe); ok(n.type === item.type && n.of === 15, 'the rung names its puzzle'); const m = marks[n.i], i = n.i; K.set(S, !!m, item); K.set(S, !m, item); ok(S.climb.i === i + 1 && S.climb.marks[i] === (m ? 1 : 0), 'told twice it counts once');
  }
  ok(JSON.stringify([S.level, S.places, S.rematch, S.lines, S.puzzles, S.log]) === still, 'nothing else moves'); return [S, pages];
}
const row = s => s.split('').map(Number);
{ const [S, pages] = climb(row('111011111111000')); const c = S.climb; ok(c.over && c.marks.length === 13 && c.misses === 2, 'the second miss ends it'); ok(same(pages, [[0, 'start'], [4, 'slip'], [5, 'camp'], [10, 'camp']]), 'the pages come at the start, after the slip and at the camps: ' + JSON.stringify(pages)); ok(same(S.climbs, [{ week: 1, right: 11 }]), 'the result is kept once');
  const stop = TR.nameOf(TR.placeOf(TR.climbWeeks[0][12].split('~')[0]).id), t = K.text(S); ok(t.includes(`Climb 1 · 11 of 15 · stopped by ${stop}`), 'the words of the card: ' + t); ok([...t.split('\n')[2]].join('') === '▲▲▲✕▲▲▲▲▲▲▲▲✕··', 'fifteen signs'); ok(t.includes(TR.brand.chimera) && t.length < 300, 'the link to Chimera'); TR.brand.address = 'https://example.org/x/'; ok(K.text(S).includes('example.org/x/'), 'and the address of the app'); TR.brand.address = '';
  const h = K.card(S); ok(h.includes('11</b> of 15') && h.includes('data-go="share-climb"') && h.includes(TR.brand.chimera), 'the card has the count, the text to copy and the link'); }
{ const [S] = climb(row('100')); ok(S.climb.over && !/\d+ of 15/.test(K.text(S)) && !/of 15/.test(K.card(S).replace(/aria-label="[^"]*"/g, '')) && !K.card(S).includes('Who got higher'), 'under three the count isn’t the news'); ok(!/of 15/.test(K.tile(S, MON).text), 'nor on the tile'); }
{ const [S, pages] = climb(row('111111111111111')); ok(S.climb.over && S.climb.stop === null && K.text(S).includes('15 of 15 · every single one'), 'all fifteen'); ok(pages.length === 3, 'no slip page without a slip'); const [T] = climb(row('111111111111110')); ok(T.climb.over && T.climb.stop === null && K.text(T).includes('14 of 15 · up to the top'), 'one miss, at the top: nobody was stopped'); }
{ const [S, pages] = climb(row('111100')); ok(S.climb.over && pages.length === 2 && pages[1][1] === 'slip', 'a slip on rung five: one page, not two'); }

/* Monday */
{ let NEXT = Math.floor(MON / 864e5) * 864e5; while (K.week(NEXT) < 2) NEXT += 864e5; const S = player(8); K.now(S, MON); K.turn(S); K.set(S, true, TR.remake(K.list(1)[0])); ok(K.now(S, NEXT + 30 * 6e4).week === 1 && K.now(S, NEXT + 30 * 6e4).i === 1, 'a ladder under way may be finished half an hour after midnight'); ok(K.now(S, NEXT + 61 * 6e4).week === 2, 'an hour later the new one is there'); }
{ const S = player(8); K.now(S, MON); K.turn(S); K.set(S, true, TR.remake(K.list(1)[0])); S.side = { climb: { i: 1 }, wall: { x: 1 } }; ok(K.now(S, MON).i === 1 && S.side.climb, 'the same week goes on'); const n = K.now(S, MON + WEEK); ok(n.week === 2 && n.i === 0 && n.page === 'start' && !S.side.climb && S.side.wall && !S.climbs.length, 'on Monday the open ladder and its puzzle are gone, nothing else'); }
{ const S = player(8); K.now(S, MON); K.set(S, true, TR.remake(K.list(2)[0])); ok(S.climb.i === 0, 'a puzzle that isn’t this rung doesn’t count'); K.set(S, true, null); ok(S.climb.i === 1, 'a rung that can’t be built is passed'); }
{ const S = player(8); S.climbs = Array.from({ length: 12 }, (_, i) => ({ week: 90 + i, right: 4 })); K.now(S, MON); while (!S.climb.over) K.set(S, true, null); ok(S.climbs.length === 12 && S.climbs[11].right === 15 && K.best(S).right === 15, 'twelve are kept, the best is known'); ok(K.card(S).includes('Your highest so far'), 'a new highest is said'); }

/* the test tools leave the real one alone */
{ const S = player(8); K.now(S, MON); K.turn(S); K.set(S, true, null); S.side = { climb: { i: 1, state: 7 } }; const real = JSON.stringify([S.climb, S.climbs, S.side]); K.test(S, 12, true); ok(S.climb.over && S.climb.test && TR.sum(S.climb.marks) === 11 && !S.climbs.length, 'a test card'); K.test(S, 0); K.back(S); K.back(S); ok(JSON.stringify([S.climb, S.climbs, S.side]) === real, 'and the real ladder is back, with its open puzzle'); }

/* the mountain: fifteen lines, none touches the next, the road crosses one per rung, everything on the sheet */
{ let bad = 0, near = 99; const looks = new Set(), dist = (q, line) => Math.min(...line.map((p, i) => { const s = line[(i + 1) % line.length], dx = s[0] - p[0], dy = s[1] - p[1], t = TR.clamp(((q[0] - p[0]) * dx + (q[1] - p[1]) * dy) / (dx * dx + dy * dy), 0, 1); return Math.hypot(q[0] - p[0] - t * dx, q[1] - p[1] - t * dy); }));
  for (let w = 1; w <= 60; w++) { const L = K.land(w); looks.add(JSON.stringify(L.stops)); L.rings.forEach((r, k) => { if (k && r.some(q => dist(q, L.rings[k - 1]) < 3)) bad++; if (r.some(([x, y]) => x < 0 || x > 360 || y < 0 || y > 292)) bad++; if (k < 14 && dist(L.stops[k], r) > 1.2) bad++; }); L.stops.forEach((p, i) => L.stops.slice(0, i).forEach(q => { near = Math.min(near, Math.hypot(p[0] - q[0], p[1] - q[1])); })); }
  ok(!bad, 'every rung lies on its own line, and no two lines touch'); ok(near > 13, 'the rungs keep apart: ' + near.toFixed(1)); ok(looks.size === 60, 'sixty different mountains'); }

/* the goal */
{ const S = player(3), day = 20450; ok(G.line(S, day) === '', 'no goal, no ticks'); S.goal = 6; S.week = { id: TR.measure.week(day), rounds: 2 }; const on = h => (h.match(/class="on/g) || []).length, all = h => (h.match(/<i /g) || []).length; ok(all(G.line(S, day)) === 6 && on(G.line(S, day)) === 2, 'two of six ticks'); ok(on(G.line(S, day + 7)) === 0, 'a new week begins empty'); S.week.rounds = 9; ok(all(G.line(S, day)) === 6 && on(G.line(S, day)) === 6 && G.line(S, day).includes('Goal reached'), 'more than the goal'); ok(!/miss|left|only|still|fail/i.test(G.line(S, day + 7) + G.line(S, day)), 'it never scolds');
  const rows = []; let t = 1e12; for (let r = 1; r <= 5; r++) { t += 864e5; for (let k = 0; k < 4; k++) { t += 70000; rows.push({ round: r, role: 'practice', ms: 60000, t: new Date(t).toISOString() }); } } ok(Math.abs(G.round(rows) - 278) < 1, 'the length of a round by the clock: ' + G.round(rows)); rows[6].t = new Date(Date.parse(rows[6].t) + 36e5).toISOString(); ok(G.round(rows) < 400, 'a pause of an hour doesn’t count'); ok(G.round(rows.slice(0, 8)) === null, 'two rounds are too few');
  { const T = fs.readFileSync(new URL('../docs/dev/receipts/season_check.txt', import.meta.url), 'utf8'); for (const n of TR.params.goal_rounds_per_week) { const h = +new RegExp('^ *' + n + ' \\| ([\\d.]+) \\|', 'm').exec(T)[1]; ok(Math.abs(G.week(n) / 60 - h * 5) < 0.06, `${n} rounds a week: ${G.time(G.week(n))}, the season check has ${h} hours in twelve weeks`); } }
  ok(G.time(1500) === 'about 25 minutes' && G.time(4200) === 'about 70 minutes' && G.time(5400) === 'about 1 hour and 30 minutes' && G.time(7140) === 'about 2 hours' && G.time(8070) === 'about 2 hours and 10 minutes', 'times in words'); }
end('climb');
