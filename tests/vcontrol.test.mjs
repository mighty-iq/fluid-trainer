/* Control room: the eight tasks against the contract, against a second program that moves the needle place by place, and against every row of levers there is.
   node tests/vcontrol.test.mjs      Every check is also run on a spoiled copy and has to notice it. */
import { createHash } from 'node:crypto'; import { load, ok, end } from './load.mjs';
const T = load(), P = T.places.vcontrol, KEYS = Array.from({ length: 8 }, (_, i) => 'v' + (i + 1)), items = () => KEYS.map(k => T.scripted('vcontrol', k)), words = s => s.trim().split(/\s+/).length;
const DIGEST = '8b1d45a85a98adde2bc0e328';

/* ---------- the second program: the needle goes place by place and turns round at the ends ---------- */
function second(d, row) {
  let at = d.p, dir = d.v < 0 ? 'left' : 'right', fast = Math.abs(d.v); const seen = [];
  for (const l of row) {
    let signed = dir === 'left' ? -fast : fast; if (l === 'L') signed--; if (l === 'R') signed++; if (d.slope && d.slope.from <= at && at <= d.slope.to) signed += d.slope.push;
    dir = signed < 0 ? 'left' : 'right'; fast = Math.abs(signed); let turned = false;
    for (let i = 0; i < fast; i++) { if (at === 0 && dir === 'left') { dir = 'right'; turned = true; } else if (at === 10 && dir === 'right') { dir = 'left'; turned = true; } at += dir === 'left' ? -1 : 1; }
    seen.push({ at, fast, dir: fast ? dir : 'none', turned }); if (at === d.mark && fast === 0) return { seen, end: 'caught' }; if (seen.length === d.ticks) return { seen, end: 'ticks' };
  }
  return { seen, end: null };
}
const rows = n => n ? rows(n - 1).flatMap(r => ['L', 'M', 'R'].map(l => r + l)) : [''];
const study = d => { const all = rows(d.ticks), win = all.filter(r => second(d, r).end === 'caught'), used = r => second(d, r).seen.length, min = Math.min(...win.map(used)); return { all: all.length, win: win.length, min, share: win.length / all.length, best: [...new Set(win.filter(r => used(r) === min).map(r => r.slice(0, min)))] }; };

const CHECK = {
  'the contract'(all) { return all.flatMap((it, i) => T.lint(it).map(b => KEYS[i] + ': ' + b).concat(T.same(T.remake(it.recipe), it) ? [] : [KEYS[i] + ' does not come back from its recipe'], it.retry ? [KEYS[i] + ' has a second try'] : [], words(P.why(it)) > 25 ? [KEYS[i] + ': long sentence'] : [])); },
  'both programs agree on every row of levers'(all) {
    return all.flatMap((it, i) => { for (const r of rows(it.data.ticks)) { const a = second(it.data, r), b = P.rule.play(it.data, r), m = b.path.slice(2).map(s => ({ at: s.p, fast: Math.abs(s.v), dir: s.v < 0 ? 'left' : s.v > 0 ? 'right' : 'none', turned: s.turn !== null })); if (a.end !== b.end || !T.same(a.seen, m)) return [`${KEYS[i]}: ${r}`]; if (P.judge(it, r).right !== (a.end === 'caught') || P.main(it, P.fill(it, r)).now !== !!a.end) return [`${KEYS[i]}: judge at ${r}`]; } return []; });
  },
  'the answer is a shortest row'(all) { return all.flatMap((it, i) => { const s = study(it.data); return s.best.includes(it.answer) ? [] : [`${KEYS[i]}: ${it.answer} is not among ${s.best}`]; }); },
  'blind play wins at most 15 % of the time'(all) { return all.flatMap((it, i) => { const s = study(it.data).share; return s > 0.15 ? [`${KEYS[i]}: ${(100 * s).toFixed(1)} %`] : []; }); },
  'letting it run never wins, nor does one lever alone'(all) { return all.flatMap((it, i) => ['M', 'L', 'R'].filter(l => second(it.data, l.repeat(it.data.ticks)).end === 'caught').map(l => KEYS[i] + ': ' + l)); },
  'after any first lever the box can still be reached'(all) { return all.flatMap((it, i) => ['L', 'M', 'R'].filter(l => !rows(it.data.ticks - 1).some(r => second(it.data, l + r).end === 'caught')).map(l => `${KEYS[i]}: ${l} loses at once`)); },
  'every sentence is true'(all) {
    return all.flatMap((it, i) => { const C = claims(it.data, it.answer, second(it.data, it.answer).seen), bad = Object.entries(C).filter(([, v]) => v !== true).map(([k]) => `${KEYS[i]}: not true: ${k}`); if (Object.keys(C).join(' ') !== it.data.why) bad.push(`${KEYS[i]}: sentences without a check: ${it.data.why}`);
      const a = P.run(it, it.answer).say, b = P.run(it, 'M'.repeat(it.data.ticks)).say, c = P.run(it, 'M').say; if (a !== `It stands still in the box after ${it.answer.length} moves.` || b !== 'The moves are used up.' || c !== 'You stopped here.') bad.push(KEYS[i] + ': what the end says'); return bad; });
  },
  'the solution ends in the catch, with the right speeds beside the line'(all) {
    return all.flatMap((it, i) => { const t = P.tell(it), strip = t.steps.filter(s => s.at === 'strip').pop().show, said = [...strip.matchAll(/vcontrol-speed[^>]*>(\d+)</g)].map(m => +m[1]), push = [...strip.matchAll(/vcontrol-push[^>]*scale\((-?1) 1\)/g)].map(m => +m[1]), seen = second(it.data, it.answer).seen; return [!/vcontrol-mark shut/.test(t.steps.filter(s => s.at === 'scale').pop().show) && 'no catch', !T.same(said, seen.map(s => s.fast)) && 'speeds ' + said, !T.same(push, [...it.answer].filter(l => l !== 'M').map(l => l === 'L' ? -1 : 1)) && 'arrows ' + push, new Set(t.steps.map(s => s.t)).size !== it.answer.length && 'not one step per tick'].filter(Boolean).map(x => KEYS[i] + ': ' + x); });
  },
  'nothing on the screen names a lever or a speed'(all) { return all.flatMap((it, i) => { const w = P.fill(it, it.answer.slice(0, 2)), h = P.tools(it, w) + P.plate(it, w, { w: 336, h: 298 }) + P.words(it, w); return /speed|push(?!ed)|faster|slower/i.test(h.replace(/class="[^"]*"/g, '')) ? [KEYS[i]] : []; }); },
  'the picture on the first page is none of the eight'(all) { const c = P.cover(); return [/^<svg[^>]*viewBox/.test(c) ? '' : 'no picture', /vcontrol-mark|vcontrol-num/.test(c) ? 'it shows a task' : ''].filter(Boolean); },
  'the eight puzzles are the ones that were given out'(all) { const h = createHash('sha256').update(JSON.stringify(all)).digest('hex').slice(0, 24); return h === DIGEST ? [] : [`the digest is ${h}`]; }
};
/** What the sentences say. seen[i]: where the needle is after lever i and how fast it goes. */
function claims(d, row, seen) {
  const n = row.length, start = { at: d.p, fast: Math.abs(d.v), dir: d.v < 0 ? 'left' : d.v > 0 ? 'right' : 'none' }, before = [start, ...seen], push = [...row].map((l, i) => l === 'M' ? null : { i, to: l === 'L' ? 'left' : 'right', on: before[i] }).filter(Boolean), other = { left: 'right', right: 'left' }, turn = seen.findIndex(s => s.turned), last = push[push.length - 1];
  const law = [0, 3, 7, 10].every(p => [-2, -1, 0, 1, 2].every(v => { const x = second({ p, v, mark: 99, ticks: 9 }, 'M').seen[0], y = 'LR'.split('').map(l => second({ p, v, mark: 99, ticks: 9 }, l).seen[0]), sg = (s, w) => s.turned ? null : s.dir === 'left' ? -s.fast : s.fast; return sg(x) === null || (sg(x) === v && y.every((s, i) => sg(s) === null || sg(s) === v + (i ? 1 : -1))); }));
  const stops = last && last.i === n - 1 && last.on.at === d.mark && last.on.fast === 1 && last.to === other[last.on.dir], one = () => push.length === 2 && push[0].i === 0 && d.v === 0 && push[1].to === other[push[0].to] && stops, after = push.filter(p => p.i > turn);
  const three = k => turn >= 0 && k.length === 3 && new Set(k.map(p => p.to)).size === 1 && k.every(p => p.to === other[p.on.dir]) && stops;
  /** Does going slowly get there in time as well? Never faster than one place a move, or slower by one every move as long as it's faster. */
  const slowly = () => { let l = [['', start]]; for (let i = 0; i < d.ticks; i++) { const nx = new Map(); for (const [r, st] of l) for (const k of 'LMR') { const x = second(Object.assign({}, d, { p: st.at, v: st.dir === 'left' ? -st.fast : st.fast, ticks: 99 }), k), q = x.seen[0]; if (q.fast > Math.max(1, st.fast - 1)) continue; if (x.end === 'caught') return true; nx.set([q.at, q.fast, q.dir].join(), [r + k, q]); } l = [...nx.values()]; } return false; };
  const say = {
    v1: () => ({ 'The outer levers change the speed, the middle one lets it run.': law, 'One push starts it, the opposite push stops it in the box.': one() }),
    v2: () => ({ 'It already runs at speed 2: push against it at once, and again in the box.': d.v === 2 && push.length === 2 && push[0].i === 0 && push[0].to === 'left' && stops }),
    v3: () => ({ 'The box is far and the moves are few, so push twice: speed 2.': Math.abs(d.p - d.mark) === 8 && !slowly() && row.slice(0, 2) === 'LL' && seen[1].fast === 2, 'Slow down just before the box, then stop in it.': push.length === 4 && Math.abs(push[2].on.at - d.mark) === 1 && push[2].on.fast === 2 && push[2].to === other[push[2].on.dir] && stops }),
    v4: () => ({ 'Let it run: the spring turns it round, and three pushes stop it in the box.': turn > 0 && !push.some(p => p.i <= turn) && three(after) }),
    v5: () => ({ 'The spring sends it back at speed 3.': seen[turn].fast === 3, 'Three pushes stop it in the box.': three(after) && push.length === 3 }),
    v6: () => ({ 'Push towards the spring: it comes back faster, and three pushes stop it in the box.': push[0].i <= turn && push[0].to === 'right' && push[0].on.dir === 'right' && seen[turn].fast > start.fast && three(after) }),
    v7: () => ({ 'The small arrows add a push to the right on every move that starts on them.': d.slope.push === 1 && [d.slope.from, d.slope.to].every(p => ['L', 'M', 'R'].every((l, i) => { const x = second({ p, v: 0, mark: 99, ticks: 9, slope: d.slope }, l).seen[0], y = second({ p, v: 0, mark: 99, ticks: 9 }, l).seen[0], sg = s => s.dir === 'left' ? -s.fast : s.fast; return sg(x) === sg(y) + 1; })), 'Get through at speed 2, then stop.': before.some((b, i) => i < n && b.at >= d.slope.from && b.at <= d.slope.to && b.fast === 2 && b.dir === 'left') && before.every(b => b.fast <= 2) && stops }),
    v8: () => ({ 'It starts in the box but runs away.': d.p === d.mark && d.v === 2, 'Two pushes stop it, the third sends it back, and one more stops it at home.': row === 'LLLR' && seen[1].fast === 0 && seen[1].at !== d.mark && seen[2].at === d.mark && seen[2].dir === 'left' && stops })
  };
  const k = KEYS.find(k => { const t = T.scripted('vcontrol', k).data; return t.p === d.p && t.v === d.v && t.mark === d.mark; }); return k ? say[k]() : {};
}

/* ---------- run them, then spoil something and see whether each one notices ---------- */
const all = items(); for (const [name, f] of Object.entries(CHECK)) { const bad = f(all); ok(!bad.length, name + ': ' + bad.slice(0, 3).join(' | ')); }
for (const [i, it] of all.entries()) { const s = study(it.data); console.log(`  ${KEYS[i]} shortest ${s.min} of ${it.data.ticks} ticks (${s.best.slice(0, 3).join(', ')}), ${s.win} of ${s.all} rows win: ${(100 * s.share).toFixed(1)} %`); }
const spoil = (k, f) => { const c = items(); f(c[k - 1]); return c; }, swap = (name, g) => { const f = P[name]; P[name] = g(f); return [items(), () => { P[name] = f; }]; }, SPOILED = {
  'the contract': () => spoil(1, it => { it.ask = 'x'.repeat(90); }),
  'both programs agree on every row of levers': () => { const f = P.rule.play; P.rule.play = (d, r) => { const x = f(d, r); x.path = x.path.map(s => s.p === 9 ? Object.assign({}, s, { v: 1 }) : s); return x; }; return [items(), () => { P.rule.play = f; }]; },
  'the answer is a shortest row': () => spoil(1, it => { it.answer = 'RMMML'; }),
  'blind play wins at most 15 % of the time': () => spoil(3, it => { it.data.p = 3; it.data.mark = 3; it.data.v = 0; it.data.ticks = 2; }),
  'letting it run never wins, nor does one lever alone': () => spoil(3, it => { it.data.v = 1; it.data.p = 4; it.data.mark = 4; }),
  'every sentence is true': () => spoil(4, it => { it.data.why = it.data.why.replace('three', 'two'); }),
  'after any first lever the box can still be reached': () => spoil(2, it => { it.data.ticks = 6; }),
  'the solution ends in the catch, with the right speeds beside the line': () => spoil(2, it => { it.answer = 'LLRM'; }),
  'nothing on the screen names a lever or a speed': () => swap('words', f => (it, w) => f(it, w) + ' Speed 2.'),
  'the picture on the first page is none of the eight': () => swap('cover', () => () => P.plate(items()[0], { row: '' }, { w: 300, h: 200 })),
  'the eight puzzles are the ones that were given out': () => spoil(7, it => { it.data.ticks++; })
};
for (const name of Object.keys(CHECK)) { const s = SPOILED[name](), undo = typeof s[1] === 'function' ? s[1] : null; let n; try { n = CHECK[name](undo ? s[0] : s).length; } catch (e) { n = 1; } if (undo) undo(); ok(n > 0, 'spoiled on purpose, and this check did not notice: ' + name); }
/* the line after the first two moves says what can be seen on the strip, and nothing else */
for (const it of [1, 2, 3, 4, 5, 6, 7, 8].map(i => TR.scripted('vcontrol', 'v' + i))) for (const row of ['L', 'M', 'R', 'LL', 'LM', 'LR', 'ML', 'MM', 'MR', 'RL', 'RM', 'RR', 'MMM']) {
  const V = TR.places.vcontrol, say = V.ask(it, { row, sure: false }), x = V.rule.play(it.data, row); if (x.row.length < row.length || x.end) continue; if (row.length > 2) { ok(say === it.ask, 'after the third move the task stands there again'); continue; }
  const [a, b] = x.path.slice(-2).map(s => s.p), m = /^It moved (\d+) to the (left|right)\.$/.exec(say), gone = b - a, straight = Math.abs(gone) === Math.abs(x.path[x.path.length - 1].v);
  ok(m ? +m[1] === Math.abs(gone) && (m[2] === 'right') === gone > 0 && straight : say === 'It stayed where it was.' ? gone === 0 && straight : say === 'It hit the spring and came back.' && x.path[x.path.length - 1].turn !== null, `${it.recipe} ${row}: ${say}`);
}
end('vcontrol');
