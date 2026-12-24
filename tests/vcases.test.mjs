/* Cases you can't prepare for: the eight puzzles against the contract, against a ledger written down from the stories alone, and against players who don't think.
   node tests/vcases.test.mjs      Every check also runs on a spoiled copy and has to notice it. */
import { load, ok, end } from './load.mjs';
const T = load(['js/visitors/vcases.js']), P = T.places.vcases, KEYS = [1, 2, 3, 4, 5, 6, 7, 8].map(i => 'v' + i), items = KEYS.map(k => T.scripted('vcases', k)), DIGEST = 442430434;
const sum = a => a.reduce((s, x) => s + x, 0), nums = s => (s.match(/\d+/g) || []).map(Number), count = s => s.trim().split(/\s+/).length;

/* The ledger: what each way brings from now on, unit by unit, read from the story. For every reason: is it true in the story, and is it enough by itself? (true: every amount from now on is in it) */
const LEDGER = {
  v1: { ways: { 'Keep digging': [-4], 'Plastic pond': [-1] }, spent: 5, true: [1, 1, 0, 0], enough: [0, 1, 0, 0] },
  v2: { ways: { 'Pay the guard': Array(4).fill(-1), 'No guard': [0, 0, 0, -8] }, spent: 0, true: [1, 1, 1, 0], enough: [0, 0, 1, 0] },
  v3: { ways: { 'Offer A': Array(4).fill(3), 'Offer B': [0, 1, 2, 3].map(i => 2 ** i) }, spent: 0, true: [1, 1, 0, 1], enough: [0, 0, 0, 1] },
  v4: { ways: { 'Leave the boxes': [0, 0], 'Rent a garage': [-2, 5] }, spent: 0, true: [1, 1, 0, 0], enough: [1, 0, 0, 0] },
  v5: { ways: { 'Go home': [0, 0], 'Stay longer': [-4, 3] }, spent: 6, true: [1, 0, 0, 1], enough: [0, 0, 0, 1] },
  v6: { ways: { 'Pay the shop': [-3, 2, 2, 2, 2], 'Copy by hand': [0, 0, 0, 0, 0] }, spent: 0, true: [1, 1, 1, 0], enough: [0, 1, 0, 0] },
  v7: { ways: { 'Rent the box': Array(4).fill(-2), 'No box': [0, 0, 0, -3] }, spent: 0, true: [0, 0, 1, 1], enough: [0, 0, 1, 0] },
  v8: { ways: { 'Offer A': Array(3).fill(3), 'Offer B': [1, 2, 4] }, spent: 0, true: [1, 0, 1, 0], enough: [1, 0, 0, 0] }
};
const pairs = it => [0, 1, null].flatMap(choice => [0, 1, 2, 3, null].map(reason => ({ choice, reason })));
const longest = it => { const l = it.data.reasons.map(r => r.text.length); return l.indexOf(Math.max(...l)); }, sup = (it, c, n) => it.data.reasons.map((r, i) => [r.side, i]).filter(x => x[0] === c)[n][1];
const by = (it, f) => { const l = it.data.reasons.map(f), i = l.indexOf(Math.max(...l)); return { choice: it.data.reasons[i].side, reason: i }; };
const DUMB = { 'first choice, first reason for it': it => ({ choice: 0, reason: sup(it, 0, 0) }), 'second choice, first reason for it': it => ({ choice: 1, reason: sup(it, 1, 0) }), 'first choice, last reason for it': it => ({ choice: 0, reason: sup(it, 0, 1) }), 'second choice, last reason for it': it => ({ choice: 1, reason: sup(it, 1, 1) }),
  'longest reason': it => by(it, r => r.text.length), 'shortest reason': it => by(it, r => -r.text.length), 'largest number': it => by(it, r => Math.max(-1, ...nums(r.text))), 'most numbers': it => by(it, r => nums(r.text).length), 'no numbers': it => by(it, r => -nums(r.text).length), 'reason with a word of comparing': it => by(it, r => /less|more|always|only/.test(r.text) ? 1 : 0),
  'first reason': it => ({ choice: it.data.reasons[0].side, reason: 0 }), 'last reason': it => ({ choice: it.data.reasons[3].side, reason: 3 }), 'what looks best on day one': it => { const f = it.data.rows.map(r => r[0]), c = f[1] > f[0] ? 1 : 0; return { choice: c, reason: sup(it, c, 0) }; }, 'spent money counts': it => { const c = it.data.gone ? it.data.rows.findIndex(r => r.some(x => x < 0)) : 0; return { choice: c, reason: sup(it, c, 0) }; } };

const CHECKS = {
  'the contract': L => L.every(it => { const b = T.lint(it); if (b.length) console.log('   ', it.recipe, b.join(' · ')); return !b.length; }),
  'the recipe gives the same puzzle again': L => L.every(it => T.same(T.remake(it.recipe), it)),
  'the lanes are the ledger': L => L.every((it, i) => { const w = LEDGER[KEYS[i]]; return it.data.gone === w.spent && it.data.names.every((n, r) => w.ways[n = n.replace(/\u00a0/g, ' ')] && T.same(w.ways[n], it.data.rows[r])); }),
  'the story holds every amount': L => L.every((it, i) => { const n = nums(it.data.story).concat(/\bone\b/.test(it.data.story) ? 1 : []), w = LEDGER[KEYS[i]]; const day = 'Offer B' in w.ways ? [3, 1, it.data.rows[0].length] : [...new Set(it.data.rows.flat().map(Math.abs).filter(Boolean))].concat(w.spent || []); return day.every(x => n.includes(x)); }),
  'the better way comes to more': L => L.every(it => sum(it.data.rows[it.answer.choice]) > sum(it.data.rows[1 - it.answer.choice])),
  'one reason is true and enough, and it is the answer': L => L.every((it, i) => { const w = LEDGER[KEYS[i]], good = [0, 1, 2, 3].filter(r => w.true[r] && w.enough[r]); return good.length === 1 && good[0] === it.answer.reason && it.data.reasons[good[0]].side === it.answer.choice; }),
  'the other reason for the better way is against the story or looks at a part': L => L.every((it, i) => { const w = LEDGER[KEYS[i]]; return it.data.reasons.every((r, k) => k === it.answer.reason ? r.no === null : !!r.no && (r.side !== it.answer.choice || !w.true[k])); }),
  'two reasons speak for each way': L => L.every(it => sum(it.data.reasons.map(r => r.side)) === 2),
  'one of all pairs is right': L => L.every(it => pairs(it).filter(a => P.judge(it, a).right).length === 1),
  'every wrong pair ends breaks with one short sentence, and something visible contradicts it': L => L.every(it => pairs(it).filter(a => a.choice !== null && a.reason !== null && !P.judge(it, a).right).every(a => { const r = P.run(it, a, P.fill(it, a)), all = P.plate(it, P.fill(it, a), { w: 336, h: 246 }) + P.tools(it, P.fill(it, a), { w: 336, h: 148 }); return r.end === 'breaks' && r.steps.at(-1).ok === false && count(r.say) <= 14 && r.steps.every(s => all.includes(`data-at="${s.at}"`)) && all.includes(`data-at="${P.refuted(it, a).at}"`); })),
  'the sums that are said are the sums': L => L.every((it, i) => { const w = LEDGER[KEYS[i]], a = { choice: 1 - it.answer.choice, reason: 0 }, s = P.run(it, a, P.fill(it, a)).say.replace(/−/g, '-').match(/[-+]?\d+/g).map(Number), want = [1 - it.answer.choice, it.answer.choice].map(r => sum(w.ways[it.data.names[r].replace(/\u00a0/g, ' ')])); return s.every((x, k) => Math.abs(x) === Math.abs(want[k])); }),
  'the solution plays on the plate alone and its last picture is the plate': L => L.every(it => { const t = P.tell(it), p = P.plate(it, t.work, { w: 336, h: 300 }), last = {}; t.steps.forEach(s => { last[s.at] = s.show; }); return t.steps.every(s => p.includes(`data-at="${s.at}"`)) && Object.values(last).every(h => h && p.includes(h)); }),
  'left and right, and the four places of the reason, come equally often': L => sum(L.map(it => it.answer.choice)) === 4 && [0, 1, 2, 3].every(r => L.filter(it => it.answer.reason === r).length === 2),
  'nobody gets more than three of eight without thinking': L => { const n = Object.entries(DUMB).map(([k, f]) => [k, L.filter(it => P.judge(it, f(it)).right).length]); if (L === items) console.log('    without thinking: ' + n.map(x => x.join(' ')).join(' · ')); return n.every(x => x[1] <= 3); },
  'short enough to read': L => L.every(it => count(it.data.story) <= 30 && it.data.reasons.every(r => count(r.text) <= 9) && count([it.data.story, ...it.data.names, ...it.data.reasons.map(r => r.text)].join(' ')) <= 64),
  'the solutions say true sums': L => L.every((it, i) => { const w = LEDGER[KEYS[i]], n = nums(it.data.tell), ways = Object.values(w.ways), may = new Set([w.spent, ...ways.flat().map(Math.abs), ...ways.map(a => Math.abs(sum(a))), 1, 8].concat(KEYS[i] === 'v8' ? [15, 12] : [], KEYS[i] === 'v6' ? [4, 8] : [], [ways[0].length])); return n.every(x => may.has(x)); })
};
const SPOIL = {
  'the contract': L => { L[0].ask = 'x'.repeat(90); }, 'the recipe gives the same puzzle again': L => { L[0].data.gone = 4; }, 'the lanes are the ledger': L => { L[3].data.rows[1][1] = 4; }, 'the story holds every amount': L => { L[1].data.story = L[1].data.story.replace('8', '7'); }, 'the better way comes to more': L => { L[2].answer.choice = 0; },
  'one reason is true and enough, and it is the answer': L => { L[4].answer.reason = 0; }, 'the other reason for the better way is against the story or looks at a part': L => { L[0].data.reasons[3].no = null; }, 'two reasons speak for each way': L => { L[5].data.reasons[0].side = 0; }, 'one of all pairs is right': L => { L[6].answer.reason = 7; },
  'every wrong pair ends breaks with one short sentence, and something visible contradicts it': L => { L[0].data.reasons[0].no = 'word '.repeat(20); }, 'the sums that are said are the sums': L => { L[0].data.rows[0][0] = -3; }, 'the solution plays on the plate alone and its last picture is the plate': (L, undo) => { const f = P.tell; P.tell = it => { const t = f(it); t.steps.pop(); return t; }; undo(() => { P.tell = f; }); },
  'left and right, and the four places of the reason, come equally often': L => { L[0].answer.choice = 0; }, 'nobody gets more than three of eight without thinking': L => { for (const it of L) { it.answer.choice = it.data.reasons[0].side; it.answer.reason = 0; } }, 'short enough to read': L => { L[7].data.story += ' and'.repeat(9); }, 'the solutions say true sums': L => { L[2].data.tell = L[2].data.tell.replace('15', '16'); }
};
for (const [name, f] of Object.entries(CHECKS)) { ok(f(items), name); const copy = T.clone(items); let back = () => {}; SPOIL[name](copy, g => { back = g; }); let noticed; const log = console.log; console.log = () => {}; try { noticed = !f(copy); } catch (e) { noticed = true; } console.log = log; back(); ok(noticed, 'notices a spoiled copy: ' + name); }
ok(T.same(items.map(it => P.keys(it, P.start(it))), items.map(() => ({ 1: 'choice0', 2: 'choice1', 3: 'reason0', 4: 'reason1', 5: 'reason2', 6: 'reason3' }))), 'keys');
ok(/viewBox="0 0 300 200"/.test(P.cover()) && !/ width=/.test(P.cover().slice(0, 60)) && /width="200"/.test(P.picture({ w: 200, h: 130 })), 'the first page has a picture');
const dg = T.hash(JSON.stringify(items)); ok(dg === DIGEST, 'the eight puzzles are frozen: ' + dg);
end('Cases you can’t prepare for');
