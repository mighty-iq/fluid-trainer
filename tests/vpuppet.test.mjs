/* Puppet: the eight tasks against the contract, against a second program that pulls string by string, and with every set of handles there is.
   node tests/vpuppet.test.mjs      Every check is also run on a spoiled copy and has to notice it. */
import { createHash } from 'node:crypto'; import { load, ok, end } from './load.mjs';
const T = load(), P = T.places.vpuppet, KEYS = Array.from({ length: 8 }, (_, i) => 'v' + (i + 1)), items = () => KEYS.map(k => T.scripted('vpuppet', k)), words = s => s.trim().split(/\s+/).length;
const DIGEST = '4dddcf15c602c5deb1bfb5e1', PART = ['head', 'armL', 'armR', 'legL', 'legR'], NAME = { head: 'head', armL: 'left arm', armR: 'right arm', legL: 'left leg', legR: 'right leg' };

/* ---------- the second program: how far each part goes, counted string by string ---------- */
const part = (d, set, p) => { let up = 0, down = 0; for (const h of set) for (const s of d.handles[h]) if (s[0] === p) s[1] === 1 ? up++ : down++; return d.start[PART.indexOf(p)] + up - down; };
const stands = (d, set) => PART.map(p => part(d, set, p)), jammed = a => a.some(x => x !== 0 && x !== 1 && x !== 2), like = (a, b) => a.every((x, i) => x === b[i]);
const sets = n => { let out = [[]]; for (let h = 0; h < n; h++) out = out.concat(out.map(s => s.concat(h))); return out.filter(s => s.length); }, short = a => a.map(h => h + 1).join('+');
/** Another way to see it: a part that is at its end just stays there. */
const soft = (d, set) => stands(d, set).map(x => x < 0 ? 0 : x > 2 ? 2 : x);

const CHECK = {
  'the contract'(all) { return all.flatMap((it, i) => T.lint(it).map(b => KEYS[i] + ': ' + b).concat(T.same(T.remake(it.recipe), it) ? [] : [KEYS[i] + ' does not come back from its recipe'], it.retry ? [KEYS[i] + ' has a second try'] : [], words(P.why(it)) > 25 ? [KEYS[i] + ': long sentence'] : [])); },
  'of all sets of handles one is right, and it is the answer'(all) { return all.flatMap((it, i) => { const d = it.data, S = sets(d.handles.length), fit = S.filter(s => like(stands(d, s), d.target)), said = S.filter(s => P.judge(it, s).right); return [fit.length !== 1 && fit.length + ' sets fit', !T.same(fit[0], it.answer) && 'the answer is not ' + short(fit[0] || []), !T.same(fit, said) && 'judge says ' + said.map(short), 1 / S.length > 0.25 && 'luck'].filter(Boolean).map(x => KEYS[i] + ': ' + x); }); },
  'who thinks that a part just stays at its end finds the same answer'(all) { return all.flatMap((it, i) => { const d = it.data, fit = sets(d.handles.length).filter(s => like(soft(d, s), d.target)), least = fit.filter(s => !fit.some(q => q.length < s.length && q.every(h => s.includes(h)))); return least.length === 1 && T.same(least[0], it.answer) ? [] : [`${KEYS[i]}: ${least.map(short)}`]; }); },
  'a wrong set never leaves the puppet standing like its shadow'(all) { return all.flatMap((it, i) => sets(it.data.handles.length).filter(s => !T.same(s, it.answer) && like(P.rule.pose(it.data, s), it.data.target)).map(s => `${KEYS[i]}: ${short(s)}`)); },
  'the solution never jams on the way'(all) { return all.flatMap((it, i) => { const o = P.rule.order(it.data, it.answer), t = P.tell(it); return o.some((_, k) => jammed(stands(it.data, o.slice(0, k + 1)))) || o.length !== it.answer.length ? [KEYS[i] + ': ' + short(o)] : t.steps.length === o.length + 1 && /vpuppet-shadow ok/.test(t.steps[o.length].show) && t.steps.every(s => s.ok) ? [] : [KEYS[i] + ': the steps']; }); },
  'every sentence is true'(all) {
    return all.flatMap((it, i) => { const d = it.data, C = claims(KEYS[i], d, it.answer), bad = Object.entries(C).filter(([, v]) => v !== true).map(([k]) => `${KEYS[i]}: not true: ${k}`); if (Object.keys(C).join(' ') !== d.why) bad.push(`${KEYS[i]}: sentences without a check: ${d.why}`);
      for (const s of sets(d.handles.length)) { const say = P.run(it, s).say, a = stands(d, s), m = /^The strings jam at the (.+)\.$/.exec(say), n = /^The (.+) is (one step|two steps) too (high|low)\.$/.exec(say), at = x => PART.findIndex(p => NAME[p] === x), good = like(a, d.target) ? say === 'It stands like its shadow.' : jammed(a) ? m && (a[at(m[1])] < 0 || a[at(m[1])] > 2) : n && a[at(n[1])] - d.target[at(n[1])] === (n[2] === 'one step' ? 1 : 2) * (n[3] === 'high' ? 1 : -1) && a.findIndex((x, k) => x !== d.target[k]) === at(n[1]); if (!good) bad.push(`${KEYS[i]} ${short(s)}: ${say}`); if (words(say) > 14) bad.push('long: ' + say); }
      return bad; });
  },
  'every handle does something, and no two do the same'(all) { return all.flatMap((it, i) => { const h = it.data.handles.map(x => JSON.stringify(x.slice().sort())); return h.some(x => x === '[]') || new Set(h).size !== h.length || it.data.handles.some(x => new Set(x.map(s => s[0])).size !== x.length) ? [KEYS[i]] : []; }); },
  'no two arrows lie on each other at the start'(all) { return all.flatMap((it, i) => { const p = P.rule.tags(it.data, it.data.start), bad = []; p.forEach((a, j) => p.slice(j + 1).forEach(b => { if (Math.abs(a[0] - b[0]) < 17 && Math.abs(a[1] - b[1]) < 20) bad.push(`${KEYS[i]}: ${a.map(Math.round)} and ${b.map(Math.round)}`); })); return bad; }); },
  'the picture on the first page is none of the eight'(all) { const c = P.cover(), deg = s => [...s.matchAll(/--b:(-?\d+)deg/g)].map(m => m[1]).join(); return (/^<svg[^>]*viewBox/.test(c) ? [] : ['no picture']).concat(all.flatMap((it, i) => [it.data.start, it.data.target].some((_, k) => deg(c) === deg(k ? P.thumb(it, { w: 1, h: 1 }) : P.thumb(Object.assign({}, it, { data: Object.assign({}, it.data, { target: it.data.start }) }), { w: 1, h: 1 }))) ? [KEYS[i]] : [])); },
  'the eight puzzles are the ones that were given out'(all) { const h = createHash('sha256').update(JSON.stringify(all)).digest('hex').slice(0, 24); return h === DIGEST ? [] : [`the digest is ${h}`]; }
};
/** What the sentences say, handle by handle: does(h) is what handle h does. */
function claims(k, d, answer) {
  const does = h => Object.fromEntries(d.handles[h - 1]), is = (h, want) => T.same(Object.entries(does(h)).sort(), Object.entries(want).sort()), need = p => d.target[PART.indexOf(p)] - d.start[PART.indexOf(p)], pulled = (...h) => h.every(x => answer.includes(x - 1)), out = (...h) => h.every(x => !answer.includes(x - 1)), holds = p => d.handles.map((h, i) => i + 1).filter(h => p in does(h)), ups = (h, p) => does(h)[p] === 1;
  return {
    v1: () => ({ 'A pull moves everything on its strings one step.': d.handles.every((h, i) => { const a = stands(d, [i]); return PART.every((p, j) => a[j] - d.start[j] === (does(i + 1)[p] || 0) && Math.abs(does(i + 1)[p] || 1) === 1); }), 'The shadow lifts its head and its left arm: handles 1 and 2.': PART.every(p => need(p) === (p === 'head' || p === 'armL' ? 1 : 0)) && is(1, { armL: 1 }) && is(2, { head: 1 }) && pulled(1, 2) && answer.length === 2 }),
    v2: () => ({ 'The right leg stays down, so handles 1 and 3 are out.': need('legR') === 0 && d.start[4] === 0 && T.same(holds('legR'), [1, 3]) && ups(1, 'legR') && ups(3, 'legR') && out(1, 3), 'Handle 4 lifts the left arm and leg, handle 2 the head.': is(4, { armL: 1, legL: 1 }) && is(2, { head: 1 }) && pulled(2, 4) && answer.length === 2 }),
    v3: () => ({ 'The right arm goes up two steps, so both its handles are pulled.': need('armR') === 2 && holds('armR').length === 2 && holds('armR').every(h => ups(h, 'armR') && pulled(h)), 'That lifts the left arm too, so handle 3 stays.': need('armL') === 1 && holds('armR').filter(h => ups(h, 'armL')).length === 1 && is(3, { armL: 1 }) && out(3) }),
    v4: () => ({ 'Handle 4 lifts the head and the left arm, but lets the right arm down.': is(4, { head: 1, armL: 1, armR: -1 }) && pulled(4), 'Handle 1 brings that arm back up.': is(1, { armR: 1 }) && need('armR') === 0 && pulled(1) && answer.length === 2 }),
    v5: () => ({ 'Handles 3 and 4 lift one arm each, and both lift the left leg: one step too many.': is(3, { armL: 1, legL: 1 }) && is(4, { armR: 1, legL: 1 }) && need('legL') === 1 && pulled(3, 4), 'Handle 5 takes it back.': is(5, { legL: -1 }) && pulled(5) && answer.length === 3 }),
    v6: () => ({ 'Handle 1 lifts the left arm but lets the right one down.': is(1, { armL: 1, armR: -1 }) && pulled(1), 'Handles 2 and 5 lift it twice, and 2 the right leg.': is(2, { armR: 1, legR: 1 }) && is(5, { armR: 1 }) && need('armR') === 1 && need('legR') === 1 && pulled(2, 5) && answer.length === 3 }),
    v7: () => ({ 'Handles 1 and 4 undo each other at head and right arm, but lift the left leg twice.': is(1, { head: 1, armR: -1, legL: 1 }) && is(4, { head: -1, armR: 1, legL: 1 }) && need('legL') === 2 && need('armR') === 0 && pulled(1, 4), 'Handles 2 and 5 do the rest.': is(2, { head: 1 }) && is(5, { armL: 1 }) && need('head') === 1 && need('armL') === 1 && pulled(2, 5) && answer.length === 4 }),
    v8: () => ({ 'The left arm stays down, so handles 3 and 4 are out.': need('armL') === 0 && d.start[1] === 0 && T.same(holds('armL'), [3, 4]) && ups(3, 'armL') && ups(4, 'armL') && out(3, 4), 'Handles 1 and 2 lift the head, the right arm and leg.': is(1, { armR: 1 }) && is(2, { head: 1, legR: 1 }) && pulled(1, 2) && answer.length === 2 })
  }[k]();
}

/* ---------- run them, then spoil something and see whether each one notices ---------- */
const all = items(); for (const [name, f] of Object.entries(CHECK)) { const bad = f(all); ok(!bad.length, name + ': ' + bad.slice(0, 3).join(' | ')); }
for (const [i, it] of all.entries()) { const S = sets(it.data.handles.length), near = S.filter(s => !T.same(s, it.answer) && stands(it.data, s).filter((x, k) => x !== it.data.target[k]).length === 1); console.log(`  ${KEYS[i]} pull ${short(it.answer)}; ${S.length} sets, luck 1 in ${S.length}, ${near.length} miss by one part, ${S.filter(s => jammed(stands(it.data, s))).length} jam, ${it.data.handles.flat().length} strings`); }
const spoil = (k, f) => { const c = items(); f(c[k - 1]); return c; }, swap = (o, name, g) => { const f = o[name]; o[name] = g(f); return [items(), () => { o[name] = f; }]; }, SPOILED = {
  'the contract': () => spoil(1, it => { it.ask = 'x'.repeat(90); }),
  'of all sets of handles one is right, and it is the answer': () => spoil(2, it => { it.data.handles[2] = [['armL', 1], ['legL', 1]]; }),
  'who thinks that a part just stays at its end finds the same answer': () => spoil(5, it => { it.data.start[3] = 1; it.data.target[3] = 2; }),
  'a wrong set never leaves the puppet standing like its shadow': () => swap(P.rule, 'pose', f => (d, s) => soft(d, s)),
  'the solution never jams on the way': () => { const x = swap(P.rule, 'order', f => (d, s) => s.slice()); x[0][4].data.start[3] = 1; return x; },
  'every sentence is true': () => spoil(6, it => { it.data.why = it.data.why.replace('Handles 2 and 5', 'Handles 2 and 3'); }),
  'every handle does something, and no two do the same': () => spoil(3, it => { it.data.handles[2] = it.data.handles[1].slice(); }),
  'no two arrows lie on each other at the start': () => swap(P.rule, 'tags', f => (d, s) => f(d, s).map(([x, y]) => [x / 2, y / 2])),
  'the picture on the first page is none of the eight': () => swap(P, 'cover', f => () => P.thumb(items()[6], { w: 1, h: 1 })),
  'the eight puzzles are the ones that were given out': () => spoil(7, it => { it.data.target[0] = 2; })
};
for (const name of Object.keys(CHECK)) { const s = SPOILED[name](), undo = typeof s[1] === 'function' ? s[1] : null; let n; try { n = CHECK[name](undo ? s[0] : s).length; } catch (e) { n = 1; } if (undo) undo(); ok(n > 0, 'spoiled on purpose, and this check did not notice: ' + name); }
end('vpuppet');
