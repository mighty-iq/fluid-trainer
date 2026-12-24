/* One grain: the eight slopes against the contract, against a second program that lets one grain after another roll, and with a grain on every shelf there is.
   node tests/vgrain.test.mjs      Every check is also run on a spoiled copy and has to notice it. */
import { createHash } from 'node:crypto'; import { load, ok, end } from './load.mjs';
const T = load(), P = T.places.vgrain, KEYS = Array.from({ length: 8 }, (_, i) => 'v' + (i + 1)), items = () => KEYS.map(k => T.scripted('vgrain', k)), words = s => s.trim().split(/\s+/).length, name = t => 'ABCDE'[t[1]] + (t[0] + 1), key = t => t.join('_');
const DIGEST = '5cf4a540b57f8724e18ebefc', shelves = d => d.grid.flatMap((row, r) => row.map((n, c) => [r, c])).filter(([r, c]) => d.grid[r][c] >= 0), free = d => shelves(d).filter(t => !T.same(t, d.flag)), G = (d, r, c) => d.grid[r][c];

/* ---------- the second program: no waves; as soon as a third grain lies on a shelf it tips, and its grains roll on one by one ---------- */
function roll(d, at) {
  const n = d.grid.map(r => r.slice()), tipped = {}, came = {}; let gone = 0;
  const land = (r, c) => { if (!n[r] || !(n[r][c] >= 0)) { gone++; return; } came[key([r, c])] = (came[key([r, c])] || 0) + 1; if (++n[r][c] < 3) return; n[r][c] = 0; tipped[key([r, c])] = (tipped[key([r, c])] || 0) + 1; for (const k of [1, -1, 0]) land(r + 1, c + k); };
  land(...at); return { n, tipped, came, gone };
}
const wins = d => free(d).filter(t => roll(d, t).tipped[key(d.flag)]);
/* other fair ways to see it, wave by wave. empty: a shelf that tips leaves nothing on it · stay: a grain without a shelf below it stays where it is ('rock' or everywhere) · hit: the flag falls as soon as a grain reaches it */
function other(d, at, o) {
  const n = d.grid.map(r => r.slice()), R = n.length, C = n[0].length, slid = new Set(); let hit = false; n[at[0]][at[1]]++;
  for (let w = 0; w < 60; w++) { const full = shelves(d).filter(([r, c]) => n[r][c] > 2 && n[r][c] < 90); if (!full.length) break;
    for (const [r, c] of full) { slid.add(key([r, c])); let left = o.empty ? 0 : n[r][c] - 3, back = 0; for (const k of [-1, 0, 1]) { const y = r + 1, x = c + k, off = y >= R || x < 0 || x >= C; if (!off && n[y][x] >= 0) { n[y][x]++; hit = hit || T.same([y, x], d.flag); } else if (o.stay === 'all' || o.stay === 'rock' && !off) back++; } n[r][c] = back === 3 ? 99 : left + back; } }
  return { slid, hit };
}
const top = d => d.grid[0].map((n, c) => [0, c]).filter(t => G(d, ...t) === 2), under = ([r, c]) => [-1, 0, 1].map(k => [r + 1, c + k]), tips = (d, at) => Object.keys(roll(d, at).tipped).map(k => k.split('_').map(Number)), feeders = d => shelves(d).filter(([r, c]) => r === d.flag[0] - 1 && Math.abs(c - d.flag[1]) < 2);

const CHECK = {
  'the contract'(all) { return all.flatMap((it, i) => T.lint(it).map(b => KEYS[i] + ': ' + b).concat(T.same(T.remake(it.recipe), it) ? [] : [KEYS[i] + ' does not come back from its recipe'], it.retry ? [KEYS[i] + ' has a second try'] : [], P.how.split(/(?<=\.)\s/).length === 2 ? [] : ['how'])); },
  'of all shelves one is right, and it is the answer'(all) { return all.flatMap((it, i) => { const d = it.data, fit = wins(d), said = d.grid.flatMap((row, r) => row.map((n, c) => [r, c])).filter(t => P.rule.can(d, t) && P.judge(it, t).right); return [!T.same(fit, [it.answer]) && 'the flag falls from ' + fit.map(name), !T.same(said, fit) && 'judge says ' + said.map(name), !T.same(free(d), d.grid.flatMap((row, r) => row.map((n, c) => [r, c])).filter(t => P.rule.can(d, t))) && 'other shelves can be tapped', 1 / free(d).length > 0.25 && 'luck'].filter(Boolean).map(x => KEYS[i] + ': ' + x); }); },
  'nothing is full at the start, and the flag stands in the lowest row'(all) { return all.flatMap((it, i) => { const d = it.data; return d.grid.flat().every(n => [-1, 0, 1, 2].includes(n)) && d.flag[0] === d.grid.length - 1 && G(d, ...d.flag) >= 0 && d.grid.length <= 5 && d.grid.every(r => r.length === 5) ? [] : [KEYS[i]]; }); },
  'other fair ways to see the slide lead to the same shelf'(all) { return all.flatMap((it, i) => Object.entries({ 'a shelf that tips leaves nothing': { empty: true }, 'grains stay at the rock': { stay: 'rock' }, 'grains stay at the rock and at the edge': { stay: 'all' } }).filter(([, o]) => !T.same(free(it.data).filter(t => other(it.data, t, o).slid.has(key(it.data.flag))), [it.answer])).map(([k]) => KEYS[i] + ': ' + k)); },
  'every grain on the screen goes where the second program sends it'(all) {
    return all.flatMap((it, i) => { const d = it.data, bad = []; for (const t of free(d)) { const a = P.rule.drop(d, t), b = roll(d, t), say = x => bad.push(`${KEYS[i]} ${name(t)}: ${x}`), put = {}; if (!T.same([...new Set(a.waves.flat().map(key))].sort(), Object.keys(b.tipped).sort())) say('other shelves tip'); if (!T.same(a.left.map((r, y) => r.map((n, x) => d.grid[y][x] < 0 ? -1 : n)), b.n)) say('other heaps at the end'); if (a.grains.filter(g => g.gone).length !== b.gone || a.grains.length !== d.grid.flat().filter(n => n > 0).reduce((s, n) => s + n, 1)) say('a grain is lost or invented');
        for (const g of a.grains) { g.legs.forEach(([q, cup, w], k) => { const p = k && g.legs[k - 1]; if (k && !(T.same(p[0], q) ? cup < 3 && cup !== p[1] : q[0] === p[0][0] + 1 && q[1] === p[0][1] + p[1] - 1 && w > p[2])) say('a grain jumps'); }); const [q, cup] = g.legs[g.legs.length - 1]; if (!g.gone) { if (cup > 2 || put[key(q) + cup]) say('two grains in one cup'); put[key(q) + cup] = 1; } } }
      return bad; });
  },
  'the last picture of the solution shows every full shelf and the fallen flag'(all) {
    return all.flatMap((it, i) => { const d = it.data, t = P.tell(it), svg = t.steps[t.steps.length - 1].show, b = roll(d, it.answer), bad = [], at = {}, balls = [...svg.matchAll(/vgrain-ball( came| own)?" cx="([\d.]+)" cy="([\d.]+)"/g)];
      for (const [, cls, x, y] of balls) { const c = Math.floor(x / 64), r = Math.round((+y + 4 - 54) / 60), k = key([r, c]); (at[k] = at[k] || []).push([cls || '', x, y].join()); }
      for (const q of shelves(d)) { const k = key(q), l = at[k] || [], came = l.filter(s => /came|own/.test(s)).length; if (new Set(l).size !== l.length) bad.push('two grains on one spot on ' + name(q)); if (b.tipped[k] ? l.length < 3 || came !== b.came[k] : l.length !== G(d, ...q)) bad.push(`${name(q)} shows ${l.length}`); }
      if (!/vgrain-stand down/.test(svg)) bad.push('the flag stands'); if (t.steps.length !== P.rule.drop(d, it.answer).waves.length + 2 || !t.steps.every(s => s.ok)) bad.push('steps'); if ((svg.match(/vgrain-tray slid/g) || []).length !== Object.keys(b.tipped).length) bad.push('tipped shelves'); return bad.map(x => KEYS[i] + ': ' + x); });
  },
  'every sentence is true'(all) {
    return all.flatMap((it, i) => { const d = it.data, C = claims(KEYS[i], d, it.answer), bad = Object.entries(C).filter(([, v]) => v !== true).map(([k]) => `${KEYS[i]}: not true: ${k}`); if (Object.keys(C).join(' ') !== d.why) bad.push(`${KEYS[i]}: sentences without a check: ${d.why}`);
      for (const t of free(d)) { const r = P.run(it, t), b = roll(d, t), want = b.tipped[key(d.flag)] ? 'The flag comes down.' : Object.keys(b.tipped).length ? 'The flag still stands.' : 'Nothing tips. The flag still stands.'; if (r.say !== want || (r.end === 'right') !== (want === 'The flag comes down.')) bad.push(`${KEYS[i]} ${name(t)}: ${r.say}`); const w = P.words(it, { at: t, done: true }), said = /Tipped: ([^.]*)\./.exec(w); if ((said ? said[1].split(/, | and /).sort().join() : '') !== Object.keys(b.tipped).map(k => name(k.split('_').map(Number))).sort().join() || /The flag is down/.test(w) !== !!b.tipped[key(d.flag)]) bad.push(`${KEYS[i]} ${name(t)}: ${w.slice(-60)}`); }
      return bad; });
  },
  'who follows no grain gets at most half of them'(all) {
    const near = (d, l) => { const m = Math.min(...l.map(t => Math.abs(t[1] - d.flag[1]))); return l.filter(t => Math.abs(t[1] - d.flag[1]) === m); }, pairs = d => free(d).filter(t => G(d, ...t) === 2 && t[0] < d.flag[0]);
    const LAZY = { 'the highest pair straight above the flag': d => pairs(d).filter(t => t[1] === d.flag[1]).slice(0, 1), 'the nearest pair straight above the flag': d => pairs(d).filter(t => t[1] === d.flag[1]).slice(-1), 'the pair in the top row nearest to the flag': d => near(d, top(d)), 'the highest pair that can reach the flag, nearest to it': d => { const l = pairs(d).filter(t => Math.abs(t[1] - d.flag[1]) <= d.flag[0] - t[0]); return near(d, l.filter(t => t[0] === l[0][0])); }, 'any pair that touches the flag': d => pairs(d).filter(t => under(t).some(q => T.same(q, d.flag))), 'the middle of the top row': () => [[0, 2]], 'any pair': pairs };
    return Object.entries(LAZY).map(([k, f]) => [k, all.reduce((s, it) => { const a = f(it.data); return s + (a.some(t => T.same(t, it.answer)) ? 1 / a.length : 0); }, 0)]).filter(([, s]) => s > 4).map(([k, s]) => `${k}: ${s.toFixed(1)} of 8`);
  },
  'the picture on the first page is none of the eight'(all) { const c = P.cover(), of = s => [...s.matchAll(/translate\(([^)]*)\)/g)].map(m => m[1]).join(); return (/^<svg[^>]*viewBox/.test(c) && !/data-do/.test(c) ? [] : ['no picture']).concat(all.flatMap((it, i) => [P.start(it), P.fill(it, it.answer)].some(w => of(P.plate(it, w, { w: 336, h: 300 })) === of(c)) ? [KEYS[i]] : [])); },
  'the eight puzzles are the ones that were given out'(all) { const h = createHash('sha256').update(JSON.stringify(all)).digest('hex').slice(0, 24); return h === DIGEST ? [] : [`the digest is ${h}`]; }
};
/** What the sentences say, one by one. */
function claims(k, d, a) {
  const f = d.flag, need = t => 3 - G(d, ...t), row = (l, r) => l.filter(t => t[0] === r), tipped = tips(d, a), inTop = T.same(top(d).filter(t => T.same(t, a)), [a]), above = [f[0] - 1, f[1]], got = (at, t) => roll(d, at).came[key(t)] || 0, feeds = row(tipped, f[0] - 1);
  /** Shelves next above the flag that some grain could ever tip: the others would need more shelves above them than there are. */
  const all3 = (at, t) => [-1, 0, 1].every(c => tips(d, at).some(q => T.same(q, [t[0] - 1, t[1] + c])));
  return {
    v1: () => ({ 'A third grain tips a shelf, and one grain rolls down each of its lines.': (() => { const g = P.rule.drop(d, a); return G(d, ...a) === 2 && T.same(g.grains.filter(x => T.same(x.legs[0][0], a)).map(x => x.legs[1][0]).sort(), under(a).sort()); })(), 'So the shelf above gives the flag’s shelf its third.': T.same(a, above) && G(d, ...f) === 2 && got(a, f) === 1 }),
    v2: () => ({ 'The flag’s shelf needs two more grains, so two shelves above it must tip.': need(f) === 2, 'One grain at the top tips both.': inTop && feeds.length === 2 && feeds.every(t => under(t).some(q => T.same(q, f))) }),
    v3: () => ({ 'Either pair at the top tips two more shelves.': top(d).length === 2 && top(d).every(t => row(tips(d, t), 1).length === 2), 'But only on the left the two streams meet where one grain is waiting.': T.same(a, top(d)[0]) && top(d).map(t => { const m = shelves(d).filter(q => q[0] === 2 && got(t, q) === 2); return m.length === 1 && G(d, ...m[0]); }).join() === '1,0' }),
    v4: () => ({ 'Back from the flag: the shelf that feeds it has one grain and needs two more.': feeds.length === 1 && G(d, ...feeds[0]) === 1, 'Only the right pair at the top sends both.': top(d).length === 2 && T.same(a, top(d)[1]) && top(d).filter(t => got(t, feeds[0]) >= 2).length === 1 }),
    v5: () => ({ 'The shelf that feeds the flag is empty: it needs three grains.': feeders(d).every(t => G(d, ...t) === 0) && feeds.length === 1, 'Only the middle pair at the top tips all three above it.': top(d).length === 3 && T.same(a, top(d)[1]) && T.same(top(d).filter(t => all3(t, feeds[0])), [a]) }),
    v6: () => ({ 'Nothing comes from straight above: there is the rock.': G(d, ...above) === -1, 'But the left pair at the top starts two streams that meet again beside it.': T.same(a, top(d)[0]) && [1, 2].every(r => row(tipped, r).length === 2) && Math.abs(row(tipped, 1)[0][1] - row(tipped, 1)[1][1]) === 2 && feeds.length === 1 && Math.abs(feeds[0][1] - above[1]) === 1 && got(a, feeds[0]) === 2 }),
    v7: () => ({ 'One shelf on the way is empty and needs three grains.': tipped.filter(t => G(d, ...t) === 0).length === 1, 'Only the last pair in the top row tips all three above it.': T.same(a, top(d)[top(d).length - 1]) && T.same(top(d).filter(t => all3(t, tipped.find(q => G(d, ...q) === 0))), [a]) }),
    v8: () => ({ 'The flag needs two grains, and the two pairs above it give one each.': need(f) === 2 && T.same(feeders(d).filter(t => G(d, ...t) === 2), feeds.slice().sort()) && feeds.length === 2 && got(a, f) === 2, 'The pair one row higher tips them both.': G(d, ...a) === 2 && a[0] === f[0] - 2 })
  }[k]();
}

/* ---------- run them, then spoil something and see whether each one notices ---------- */
const all = items(); for (const [k, f] of Object.entries(CHECK)) { const bad = f(all); ok(!bad.length, k + ': ' + bad.slice(0, 3).join(' | ')); }
for (const [i, it] of all.entries()) { const d = it.data, miss = free(d).filter(t => !T.same(t, it.answer)).map(t => [name(t), tips(d, t).length]).sort((a, b) => b[1] - a[1])[0]; console.log(`  ${KEYS[i]} ${name(it.answer)}: ${tips(d, it.answer).length} shelves tip in ${P.rule.drop(d, it.answer).waves.length} waves; ${free(d).length} shelves, luck 1 in ${free(d).length}; longest false trail ${miss.join(' ')}; who thinks a touch is enough finds ${free(d).filter(t => other(d, t, {}).hit).map(name)}`); }
const spoil = (k, f) => { const c = items(); f(c[k - 1]); return c; }, swap = (o, k, g) => { const f = o[k]; o[k] = g(f); return [items(), () => { o[k] = f; }]; }, SPOILED = {
  'the contract': () => spoil(1, it => { it.ask = 'x'.repeat(90); }),
  'of all shelves one is right, and it is the answer': () => spoil(3, it => { it.data.grid[2][3] = 1; }),
  'nothing is full at the start, and the flag stands in the lowest row': () => spoil(2, it => { it.data.grid[0][0] = 3; }),
  'other fair ways to see the slide lead to the same shelf': () => spoil(1, it => { it.data.grid = [[0, 0, 2, 0, 0], [0, -1, 2, 0, 0], [0, 0, 2, 0, 0]]; it.data.flag = [2, 2]; it.answer = [0, 2]; }),
  'every grain on the screen goes where the second program sends it': () => swap(P.rule, 'drop', f => (d, t) => { const x = f(d, t), g = x.grains.find(q => q.gone); if (g) { g.gone = 0; g.legs.pop(); } return x; }),
  'the last picture of the solution shows every full shelf and the fallen flag': () => swap(P, 'tell', f => it => { const t = f(it), l = t.steps[t.steps.length - 1]; l.show = l.show.replace(/<circle class="vgrain-ball came"[^>]*>/, ''); return t; }),
  'every sentence is true': () => spoil(5, it => { it.data.why = it.data.why.replace('the middle pair', 'the left pair'); }),
  'who follows no grain gets at most half of them': () => { const c = items(); for (const [k, g, f] of [[2, '00202 02020 10100 00201', [3, 2]], [4, '02201 02220 00000 00201', [3, 2]], [5, '02020 20221 20202 01000 02101', [4, 1]]]) { c[k].data.grid = g.split(' ').map(r => [...r].map(Number)); c[k].data.flag = f; c[k].answer = [0, k === 5 ? 1 : 2]; } return c; },
  'the picture on the first page is none of the eight': () => swap(P, 'cover', () => () => P.plate(items()[0], { at: null, done: false }, { w: 336, h: 300 }).replace(/^[\s\S]*?(<svg[\s\S]*<\/svg>)[\s\S]*$/, '$1')),
  'the eight puzzles are the ones that were given out': () => spoil(7, it => { it.data.grid[4][4] = 0; })
};
for (const k of Object.keys(CHECK)) { const s = SPOILED[k](), undo = typeof s[1] === 'function' ? s[1] : null; let n; try { n = CHECK[k](undo ? s[0] : s).length; } catch (e) { n = 1; } if (undo) undo(); ok(n > 0, 'spoiled on purpose, and this check did not notice: ' + k); }
end('vgrain');
