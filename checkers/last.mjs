/* Second program for "Last move" (last). Written from the Rival's sentence and the picture alone; shares no code with the app.

   The language. A game is a list of legal moves in a position, a player to move, and a rule for the end. Read from the screen:
     planks    "Lay a plank on two (or three) free fields in a line. Who can't lay one loses."      fields side by side, across or up and down
     track     "Take turns to move the stone along an arrow. Who can't move loses."
     path      "Move one to N fields toward the flag(, or take the token and stay where you are). (Holes count as fields, but nobody can stop on one.) Who reaches the flag wins."  one token for both, gone when it is taken
     rows      "Take as many stones as you like from one row. Who takes the last stone wins / loses."  at least one
               "Take stones from one row, or the same number from both: tap a stone in each. Who takes the last stone wins."
     walkers   "Move one of your walkers forward, as far as you like. No jumping. Who can't move loses."  blue is mine and goes right, the hat goes left
     crate     "Push the crate any distance A or B. (Walls stop it.) Who gets it into the corner wins, who can't push loses."
     wall      "Take a brick: the whole block above and to the right of it goes too. Who must take the red one loses."   everything above, right, and above right
     shelves   "Put a cup on a free place. Who completes three side by side wins."
     chain     "Take one, two (or three) beads from one end of the chain. Who gets the gold one wins."
   Extended by the builder of the place on the same day for the new ideas (wait, both, rooms, maze) and the new sentences; the games were written from the new sentences again, not from the app's code.
   Nobody may pass. A position is won if one move ends the game well or leaves the other a lost one. Whole state space, with memory.

   node checkers/last.mjs [--n 100] [--ideas a,b] [--part solve|readings|players|repeat|why|run|planted]
   solve, run and planted end with exit code 1 if they find a mistake; --spoil breaks one answer on purpose to show that. */
import { load } from '../tests/load.mjs';
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1]; };
const N = +arg('n', 100), PART = arg('part', 'solve'), ONLY = arg('ideas', ''), SPOIL = process.argv.includes('--spoil');
const TR = load(), P = TR.places.last;

/* ---------- the games. norm(d,s) → position; moves(d,q,who) → [[code, next, end]]; end 'w' = the mover wins at once, 'l' = the mover loses at once ---------- */
const range = (a, b) => { const o = []; for (let i = a; i < b; i++) o.push(i); return o; };
export const G = {
  planks: {
    norm: (d, s) => { const f = Array(d.w * d.h).fill(1); d.hole.forEach(h => f[h] = 0); s.p.forEach(p => p.c ? p.c.forEach(c => f[c] = 0) : p.forEach(c => f[c] = 0)); return f.join(''); },
    moves: (d, q, who, o = {}) => { const out = [];
      for (const L of d.n) for (let r = 0; r < d.h; r++) for (let c = 0; c < d.w; c++) for (const [dr, dc] of o.diag ? [[0, 1], [1, 0], [1, 1], [1, -1]] : [[0, 1], [1, 0]]) {
        const cs = range(0, L).map(i => [r + dr * i, c + dc * i]); if (cs.some(([y, x]) => y >= d.h || x >= d.w || x < 0)) continue;
        const ids = cs.map(([y, x]) => y * d.w + x); if (ids.some(i => q[i] !== '1')) continue;
        const a = [...q]; ids.forEach(i => a[i] = '0'); out.push([ids.slice().sort((x, y) => x - y).join('.'), a.join('')]);
      } return out; }
  },
  track: { norm: (d, s) => s.at, moves: (d, q) => d.a[q].map(j => ['n' + j, j]) },
  path: { norm: (d, s) => s.at + (d.wait ? (s.token ? ',1' : ',0') : ',0'), moves: (d, q, who, o = {}) => { const [at, tok] = q.split(',').map(Number), out = []; let k = 0; for (let i = at + 1; i < d.n && k < d.max; i++) { const h = d.hole.includes(i); if (o.skip && h) continue; if (o.block && h) break; k++; if (!h) out.push(['f' + i, i + ',' + tok, i === d.n - 1 ? 'w' : 0]); } if (tok || (o.each && d.wait && at !== d.n - 1)) if (tok) out.push(['wait', at + ',0']); return out; } },
  rows: { norm: (d, s) => s.r.join(), moves: (d, q, who, o = {}) => { const r = q.split(',').map(Number), out = [], put = (code, n) => { const last = n.every(x => !x); out.push([code, n.join(), last ? (d.lose && !o.last ? 'l' : 'w') : 0]); }; r.forEach((v, i) => { for (let k = 1; k <= v; k++) { const n = r.slice(); n[i] -= k; put(i + ':' + k, n); } }); if (d.both && !o.single) for (let k = 1; k <= Math.min(...r); k++) put('b:' + k, r.map(x => x - k)); return out; } },
  walkers: { norm: (d, s) => s.a.join() + '|' + s.b.join(), moves: (d, q, who, o = {}) => { const [a, b] = q.split('|').map(t => t.split(',').map(Number)), out = []; a.forEach((x, i) => { const y = b[i];
      if (!who) { for (let t = x + 1; t < y; t++) { const n = a.slice(); n[i] = t; out.push([i + ':' + t, n.join() + '|' + b.join()]); } }
      else for (let t = y - 1; t > x; t--) { const n = b.slice(); n[i] = t; out.push([i + ':' + t, a.join() + '|' + n.join()]); } }); return out; } },
  crate: { norm: (d, s) => s.x + ',' + s.y, moves: (d, q, who, o = {}) => { const [x, y] = q.split(',').map(Number), out = [], hole = (a, b) => d.hole.includes(b * d.w + a), end = (a, b) => !a && !b ? 'w' : 0;
      for (let a = x - 1; a >= 0; a--) { if (hole(a, y)) { if (o.over) continue; break; } out.push([a + '.' + y, a + ',' + y, end(a, y)]); }
      for (let b = y - 1; b >= 0; b--) { if (hole(x, b)) { if (o.over) continue; break; } out.push([x + '.' + b, x + ',' + b, end(x, b)]); }
      if (o.slide) return out.filter((m, i, l) => { const [a, b] = m[1].split(',').map(Number); return a < x ? !l.some(n => +n[1].split(',')[0] < a && +n[1].split(',')[1] === y) : !l.some(n => +n[1].split(',')[1] < b && +n[1].split(',')[0] === x); });
      return out; } },
  wall: { norm: (d, s) => s.c.join(), moves: (d, q, who, o = {}) => { const h = q.split(',').map(Number), out = []; h.forEach((v, c) => { for (let r = 0; r < v; r++) { let n;
      if (o.cross) { n = h.map((k, i) => i < c ? k : i === c ? Math.min(k, r) : k > r ? k - 1 : k); if (r === 0 && c === 0 && 0) n = n; }   // only the column above and the row to the right go, the rest drops down
      else n = h.map((k, i) => i < c ? k : Math.min(k, r));
      out.push([c + '.' + r, n.join(), c === 0 && r === 0 ? 'l' : 0]); } }); return out; } },
  shelves: { norm: (d, s) => { const f = d.r.map(k => Array(k).fill(0)); s.c.forEach(c => f[c[0]][c[1]] = 1); return f.map(x => x.join('')).join('/'); }, moves: (d, q) => { const f = q.split('/'), out = []; f.forEach((t, i) => { for (let j = 0; j < t.length; j++) if (t[j] === '0') { const u = t.slice(0, j) + '1' + t.slice(j + 1), n = f.slice(); n[i] = u; out.push([i + '.' + j, n.join('/'), u.includes('111') ? 'w' : 0]); } }); return out; } },
  chain: { norm: (d, s) => s.l + ',' + s.r, moves: (d, q, who, o = {}) => { const [l, r] = q.split(',').map(Number), out = []; for (let k = 1; k <= Math.min(d.max, r - l + 1); k++) { out.push(['L' + k, (l + k) + ',' + r, d.gold < l + k ? 'w' : 0]); out.push(['R' + k, l + ',' + (r - k), d.gold > r - k ? 'w' : 0]); } return o.both && r - l >= 1 ? [...out, ['B', (l + 1) + ',' + (r - 1), d.gold === l || d.gold === r ? 'w' : 0]] : out; } }
};
export function solver(data, opt) {
  const g = G[data.g], d = data.d, e = g.extra ? g.extra(d, data.s) : 0, mem = new Map(), stuck = [];
  const win = (q, who) => { const k = who + ':' + q; if (mem.has(k)) return mem.get(k); const ms = g.moves(d, q, who, opt, e); let w = false; if (!ms.length && opt && opt.stuckWins) w = true;
    if (!ms.length) stuck.push(q); for (const m of ms) if (m[2] === 'w' || (m[2] !== 'l' && !win(m[1], 1 - who))) { w = true; break; } mem.set(k, w); return w; };
  const start = g.norm(d, data.s), ms = g.moves(d, start, 0, opt, e);
  return { start, ms, stuck, win, e, g, d, good: ms.filter(m => m[2] === 'w' || (m[2] !== 'l' && !win(m[1], 1))).map(m => m[0]) };
}
/* ---------- the puzzles ---------- */
const ideas = P.ideas.filter(i => !ONLY || ONLY.split(',').includes(i.id));
function* all(n = N) { for (const i of ideas) for (let l = i.lv[0]; l <= i.lv[1]; l++) for (let s = 1; s <= n; s++) { const it = TR.make('last', i.id, l, s); if (it) yield it; else console.log('no item', i.id, l, s); } }
const scripts = () => [...Object.keys(P.script), 'controls'].map(n => TR.scripted('last', n));
/** Every value a player can reach by tapping, from the start, up to three taps. */
function tappable(it) { const w0 = P.start(it), vals = new Set(), seen = new Set([JSON.stringify(w0)]); let q = [w0]; const box = { w: 350, h: 440 };
  for (let k = 0; k < 3 && q.length; k++) { const nq = []; for (const w of q) { const html = P.plate(it, w, box) + P.tools(it, w, box); for (const m of new Set([...html.matchAll(/data-do="([^"]+)"/g)].map(x => x[1]))) { const v = P.tap(it, w, m); if (v === w) continue; const j = JSON.stringify(v); if (seen.has(j)) continue; seen.add(j); if (P.main(it, v).ready) vals.add(P.value(it, v)); if (seen.size < 400) nq.push(v); } } q = nq; } return vals; }
const pair = l => Math.ceil(l / 2);
const pct = (a, b) => b ? Math.round(100 * a / b) : '-';
const table = (rows, cols, get) => { console.log(''.padEnd(34) + cols.map(c => String(c).padStart(7)).join('')); for (const r of rows) console.log(r.padEnd(34) + cols.map(c => String(get(r, c)).padStart(7)).join('')); };

if (PART === 'solve') {
  let n = 0, bad = 0, first = true; const uniq = {}, stat = {};
  const check = it => { n++; const S = solver(it.data), say = t => { bad++; if (bad <= 40) console.log('MISTAKE', it.recipe, t); };
    let ans = it.answer; if (SPOIL && first) { ans = S.ms.map(m => m[0]).find(m => !S.good.includes(m)) || 'none'; first = false; }
    const none = !S.good.length;
    if (none ? ans !== 'none' : !S.good.includes(ans)) say('answer ' + ans + ', I find ' + (S.good.join(' ') || 'none'));
    if (none && !it.data.none) say('no move wins, but there is no button for that');
    for (const m of S.ms) if (P.judge(it, m[0]).right !== S.good.includes(m[0])) say('judge(' + m[0] + ') = ' + P.judge(it, m[0]).right);
    if (it.data.none && P.judge(it, 'none').right !== none) say('judge(none)');
    const T = tappable(it), M = new Set(S.ms.map(m => m[0])); if (it.data.none) M.add('none');
    const more = [...T].filter(x => !M.has(x)), less = [...M].filter(x => !T.has(x) && !(it.data.g === 'wall' && x === '0.0'));   // the red brick can not be tapped: known, see the notes
    if (more.length || less.length) say('can be tapped but is no move of mine: ' + more.join(' ') + ' | a move, but can not be tapped: ' + less.join(' '));
    if (it.trap && (S.good.includes(it.trap.answer) || !T.has(it.trap.answer))) say('trap ' + it.trap.answer);
    const k = it.idea; const u = uniq[k] = uniq[k] || { n: 0, none: 0, one: 0, more: 0, moves: 0, now: 0, stuck: 0 }; u.n++; u.moves += S.ms.length; if (none) u.none++; else if (S.good.length === 1) u.one++; else u.more++;
    if (S.stuck.length && (it.data.g === 'path' || it.data.g === 'crate')) u.stuck++; if (S.ms.some(m => m[2] === 'w')) u.now++; };
  for (const it of all()) check(it); for (const it of scripts()) check(it);
  console.log(`solve: ${n} puzzles, ${bad} mistakes`);
  console.log('idea        n   none%  one%  more%  moves  winsNow%  a dead position the sentence does not speak of%');
  for (const k in uniq) { const u = uniq[k]; console.log(k.padEnd(10), String(u.n).padStart(4), String(pct(u.none, u.n)).padStart(5), String(pct(u.one, u.n)).padStart(6), String(pct(u.more, u.n)).padStart(6), (u.moves / u.n).toFixed(1).padStart(7), String(pct(u.now, u.n)).padStart(7), String(pct(u.stuck, u.n)).padStart(7)); }
  process.exit(bad ? 1 : 0);
}

/* ---------- 2. other honest readings of the sentence: does the app's answer still win? ---------- */
if (PART === 'readings') {
  const R = [['gap', 'planks may lie diagonally', { diag: 1 }], ['middle', 'planks may lie diagonally', { diag: 1 }],
    ['flag', 'a hole is no field: it is not counted', { skip: 1 }], ['flag', 'the pawn can not pass a hole', { block: 1 }],
    ['wait', 'a hole is no field: it is not counted', { skip: 1 }], ['ones', 'the last stone wins (habit)', { last: 1 }], ['both', 'only one row at a time (habit)', { single: 1 }], ['rooms', 'planks may lie diagonally', { diag: 1 }], ['slant', 'who can not push WINS', { stuckWins: 1 }], ['slant', 'walls: the crate goes past them', { over: 1 }], ['slant', 'a push goes on to the wall', { slide: 1 }],
    ['bite', 'only straight above and straight right fall', { cross: 1 }], ['gold', 'one bead from each end is allowed', { both: 1 }]];
  console.log('idea     reading                                          app answer still wins   another move wins too   levels where it fails');
  for (const [id, name, o] of R) { if (!ideas.some(i => i.id === id)) continue; let n = 0, still = 0, extra = 0; const lv = {}; const ex = [];
    for (const it of all()) if (it.idea === id) { n++; const S = solver(it.data, o), good = S.good.length ? S.good : ['none']; const fine = good.includes(it.answer); if (fine) still++; else { lv[it.level] = (lv[it.level] || 0) + 1; ex.push(it.recipe); } if (fine && good.length > 1 && solver(it.data).good.length === 1) extra++; }
    console.log(id.padEnd(8), name.padEnd(50), String(still + '/' + n).padStart(10), String(extra).padStart(12), JSON.stringify(lv), ex.slice(0, 3).join(' ')); }
}
/* ---------- 3. players ---------- */
if (PART === 'players') {
  const h = t => { let x = 7; for (const c of t) x = (x * 31 + c.charCodeAt(0)) >>> 0; return x; };
  const legal = it => solver(it.data).ms;
  const size = { planks: q => [...q].filter(x => x === '1').length, rows: q => q.split(',').reduce((a, b) => a + +b, 0), walkers: q => { const [a, b] = q.split('|').map(t => t.split(',').map(Number)); return b.reduce((s, x, i) => s + x - a[i], 0); }, crate: q => q.split(',').reduce((a, b) => a + +b, 0), wall: q => q.split(',').reduce((a, b) => a + +b, 0), shelves: q => [...q].filter(x => x === '0').length, chain: q => { const [l, r] = q.split(',').map(Number); return r - l; }, path: q => -q.split(',')[0], track: q => 0 };
  const left = (it, m, S) => S.g.moves(S.d, m[1], 1, {}, S.e).length;
  const by = (it, f, none) => { const S = solver(it.data), ms = S.ms; let b = null, bv = Infinity; for (const m of ms) { const v = f(m, S); if (v < bv) { bv = v; b = m; } } return b ? b[0] : 'none'; };
  const symm = { // "make both sides equal": the copy thought, blind to whether it works
    rows: m => { const r = m[1].split(',').map(Number).filter(x => x); return r.length % 2 ? 9 : r.length && r.sort((a, b) => a - b).every((x, i) => i % 2 || x === r[i + 1]) ? 0 : r.length ? 5 : 0; }, walkers: m => { const [a, b] = m[1].split('|').map(t => t.split(',').map(Number)), g = b.map((x, i) => x - a[i] - 1).filter(x => x).sort((x, y) => x - y); return g.length % 2 ? 9 : g.every((x, i) => i % 2 || x === g[i + 1]) ? 0 : 5; },
    planks: (m, S) => { const q = m[1], w = S.d.w, seen = new Set(), sizes = []; [...q].forEach((x, i) => { if (x !== '1' || seen.has(i)) return; let n = 0; const go = [i]; seen.add(i); while (go.length) { const c = go.pop(); n++; for (const k of [c - w, c + w, c % w ? c - 1 : -1, c % w < w - 1 ? c + 1 : -1]) if (q[k] === '1' && !seen.has(k)) { seen.add(k); go.push(k); } } if (n > 1) sizes.push(n); }); sizes.sort((a, b) => a - b); return q === [...q].reverse().join('') || (S.d.rooms && sizes.length % 2 === 0 && sizes.every((x, i) => i % 2 || x === sizes[i + 1])) ? 0 : 9; }, crate: m => { const [x, y] = m[1].split(',').map(Number); return Math.abs(x - y); }, wall: m => { if (m[2] === 'l') return 99; const c = m[1].split(',').map(Number).filter(x => x); return (c.slice(1).every(x => x === 1) ? 0 : 10) + Math.abs((c[0] || 0) - c.length); },
    chain: (m, S) => { const [l, r] = m[1].split(',').map(Number); return Math.abs((S.d.gold - l) - (r - S.d.gold)); }, shelves: (m) => { const f = m[1].split('/'); return f.every(t => t === [...t].reverse().join('')) || f.length === 2 && (f[0] === f[1] || f[0] === [...f[1]].reverse().join('')) ? 0 : 9; }, path: (m, S) => 9, track: m => 9 };
  const PL = {
    'any move (chance)': null,
    'first move in the list': it => legal(it)[0][0], 'last move in the list': it => legal(it).slice(-1)[0][0], 'middle move': it => { const m = legal(it); return m[m.length >> 1][0]; },
    'always "No move wins", if offered': it => it.data.none ? 'none' : legal(it)[h(it.recipe) % legal(it).length][0],
    'the biggest move': it => by(it, (m, S) => size[it.data.g](m[1])), 'the smallest move': it => by(it, (m, S) => -size[it.data.g](m[1])),
    'leaves the Rival fewest moves': it => by(it, (m, S) => m[2] === 'w' ? -1 : left(it, m, S)), 'leaves the Rival most moves': it => by(it, (m, S) => -left(it, m, S)),
    'looks one move ahead, then first': it => by(it, (m, S) => m[2] === 'w' ? -9 : m[2] === 'l' ? 9 : S.g.moves(S.d, m[1], 1, {}, S.e).some(k => k[2] === 'w') ? 5 : S.g.moves(S.d, m[1], 1, {}, S.e).some(k => k[2] !== 'l' && !S.g.moves(S.d, k[1], 0, {}, S.e).length) ? 5 : 0),
    'two ahead, else "No move wins"': it => { const S = solver(it.data); const g = S.ms.filter(m => m[2] === 'w' || (m[2] !== 'l' && !S.g.moves(S.d, m[1], 1, {}, S.e).some(k => k[2] === 'w' || (k[2] !== 'l' && !S.g.moves(S.d, k[1], 0, {}, S.e).length)))); return !g.length && it.data.none ? 'none' : (g[h(it.recipe) % (g.length || 1)] || S.ms[0])[0]; },
    'leaves an even number of moves': it => by(it, (m, S) => left(it, m, S) % 2), 'leaves two equal sides, else first': it => by(it, (m, S) => symm[it.data.g](m, S)),
    'leaves two equal sides, else none': it => { const S = solver(it.data), g = S.ms.map(m => [symm[it.data.g](m, S), m[0]]).sort((a, b) => a[0] - b[0])[0]; return g[0] > 0 && it.data.none ? 'none' : g[1]; }
  };
  const w = {}, cols = [1, 2, 3, 4, 5, 6], byIdea = {}, lvl = {};
  for (const it of all()) { const S = solver(it.data), good = S.good.length ? S.good : ['none'], c = pair(it.level); for (const k in PL) { const v = PL[k] ? (good.includes(PL[k](it)) ? 1 : 0) : S.good.length / (S.ms.length + (it.data.none ? 1 : 0)) + (S.good.length ? 0 : 1 / (S.ms.length + 1)); for (const [o, key] of [[w, k + c], [byIdea, k + it.idea]]) { const e = o[key] = o[key] || [0, 0]; e[0] += v; e[1]++; } if (k === 'leaves two equal sides, else none') { const e = lvl[it.idea + it.level] = lvl[it.idea + it.level] || [0, 0]; e[0] += v; e[1]++; } } }
  console.log('right on the first try, per cent, by pair of levels'); table(Object.keys(PL), cols.map(c => (2 * c - 1) + '-' + 2 * c), (r, c) => { const e = w[r + (+c.split('-')[1] / 2)]; return e ? pct(e[0], e[1]) : '-'; });
  console.log('\nleaves two equal sides, else none: by idea and level'); for (const i of ideas) console.log(i.id.padEnd(8), range(i.lv[0], i.lv[1] + 1).map(l => { const e = lvl[i.id + l]; return l + ': ' + pct(e[0], e[1]); }).join('   '));
  console.log('\nby idea'); table(Object.keys(PL), ideas.map(i => i.id), (r, c) => { const e = byIdea[r + c]; return e ? pct(e[0], e[1]) : '-'; });
}
/* ---------- repeats: how soon does a player meet the same position again? ---------- */
const canon = (it, turned) => { const d = it.data.d, s = it.data.s, g = it.data.g, S = solver(it.data);
  if (g === 'planks') { let f = []; for (let r = 0; r < d.h; r++) f.push(S.start.slice(r * d.w, r * d.w + d.w)); const trim = a => { while (a.length && !a[0].includes('1')) a = a.slice(1); while (a.length && !a[a.length - 1].includes('1')) a = a.slice(0, -1); return a; }, rot = a => [...a[0]].map((_, i) => a.map(r => r[i]).reverse().join('')); f = trim(f); f = rot(trim(rot(f))); if (!turned) return d.n + f.join('/'); const o = []; let a = f; for (let k = 0; k < 4; k++) { a = rot(a); o.push(a.join('/')); o.push(a.map(r => [...r].reverse().join('')).join('/')); } return d.n + o.sort()[0]; }
  if (g === 'track') { if (!turned) return JSON.stringify([d.a, d.p]); const f = i => '(' + d.a[i].map(f).sort().join('') + ')'; return f(s.at); }
  if (g === 'path') return turned ? [d.n - s.at, d.max, d.wait || 0, d.hole.filter(x => x > s.at).map(x => d.n - x)].join() : JSON.stringify([d, s.at]);
  if (g === 'rows') return (d.lose || 0) + (turned ? s.r.slice().sort().join() : s.r.join() + '/' + (d.x || []).join());      // where the stones of a row begin is part of the picture
  if (g === 'walkers') { const v = s.a.map((x, i) => s.b[i] - x - 1); return turned ? v.sort().join() : S.start; }
  if (g === 'crate') return turned ? [[s.x, s.y, d.hole.filter(x => x % d.w <= s.x && (x / d.w | 0) <= s.y).map(x => x % d.w + '.' + (x / d.w | 0))].join(), [s.y, s.x, d.hole.filter(x => x % d.w <= s.x && (x / d.w | 0) <= s.y).map(x => (x / d.w | 0) + '.' + x % d.w)].join()].sort()[0] : JSON.stringify([d.w, d.h, d.hole, d.turn, S.start]);
  if (g === 'wall') { const c = s.c; if (!turned) return c.join(); const t = []; for (let r = 0; r < c[0]; r++) t.push(c.filter(x => x > r).length); return [c.join(), t.join()].sort()[0]; }
  if (g === 'shelves') return turned ? S.start.split('/').map(t => [t, [...t].reverse().join('')].sort()[0]).sort().join('/') : S.start;
  if (g === 'chain') return d.max + ':' + (turned ? [d.gold - s.l, s.r - d.gold].sort().join() : [d.gold - s.l, s.r - d.gold].join()); };
if (PART === 'repeat') {
  const M = 2000; console.log('idea   level | the very same picture: different in ' + M + ', first repeat after (median) | turned, mirrored, recoloured or shifted counts as the same: different, first repeat (median), the commonest one %');
  const med = a => a.sort((x, y) => x - y)[a.length >> 1];
  for (const i of ideas) for (let l = i.lv[0]; l <= i.lv[1]; l++) { const seq = [[], []]; for (let s = 1; s <= M; s++) { const it = TR.make('last', i.id, l, s * 7919); seq[0].push(canon(it, false)); seq[1].push(canon(it, true)); }
    const out = seq.map(q => { const c = {}; q.forEach(x => c[x] = (c[x] || 0) + 1); const firsts = []; for (let a = 0; a + 1 < M; a += 40) { const seen = new Set(); let k = a; while (k < M && !seen.has(q[k])) seen.add(q[k++]); firsts.push(k < M ? k - a + 1 : 9999); } return [Object.keys(c).length, med(firsts), pct(Math.max(...Object.values(c)), M)]; });
    console.log(i.id.padEnd(8), String(l).padStart(3), '|', String(out[0][0]).padStart(5), String(out[0][1]).padStart(5), '|', String(out[1][0]).padStart(5), String(out[1][1]).padStart(5), String(out[1][2]).padStart(4)); }
}
/* ---------- are the reasons true? each spoken sentence as a test on the position after the answer (or on the start, if no move wins) ---------- */
if (PART === 'why') {
  const nz = q => q.split(',').map(Number).filter(x => x), paired = v => { v = v.slice().sort((a, b) => a - b); return v.length % 2 === 0 && v.every((x, i) => i % 2 || x === v[i + 1]); };
  const wins = (S, q) => S.g.moves(S.d, q, 0, {}, S.e).some(m => m[2] === 'w' || (m[2] !== 'l' && !S.g.moves(S.d, m[1], 1, {}, S.e).length));
  const mirror = q => q === [...q].reverse().join('');
  const T = { // idea → [words in the sentence, test(S, position, item, code)]
    gap: [['only gaps', (S, q) => !S.g.moves(S.d, q, 1).length]], stuck: [['No arrow', (S, q) => !S.g.moves(S.d, q).length]],
    bridge: [['an arrow takes you to a dead end', (S, q, it, c) => S.g.moves(S.d, q).every(m => wins(S, m[1])) && S.ms.filter(m => m[0] !== c).every(m => S.win(m[1], 1))], ['Look back from the dead ends: from there', (S, q) => S.g.moves(S.d, q).every(m => S.win(m[1], 0))]],
    maze: [['Look back from the dead ends: from there', (S, q) => S.g.moves(S.d, q).every(m => S.win(m[1], 0))], ['whichever step you take first', (S, q) => S.ms.every(m => S.g.moves(S.d, m[1]).some(k => !S.win(k[1], 0)))]],
    flag: [['after any step the flag is in your reach', (S, q) => left(S, q) === S.d.max + 1 && S.g.moves(S.d, q).every(m => wins(S, m[1]))], ['together you', (S, q) => left(S, q) === 2 * (S.d.max + 1) && !S.d.hole.includes(S.d.n - 2 - S.d.max)], ['the flag is in your reach', (S, q) => S.g.moves(S.d, q).every(m => wins(S, m[1]))], ['next good field, and then', (S, q) => S.g.moves(S.d, q).every(m => S.win(m[1], 0))]],
    wait: [['you take the token or reach the flag', (S, q) => tok(q) && left(S, q) === S.d.max + 2 && !S.win(back(S, q, S.d.max + 1, 0), 1) && S.g.moves(S.d, q).filter(m => m[0] !== 'wait').every(m => wins(S, m[1]) || !S.win(m[1].split(',')[0] + ',0', 1))], ['nobody can wait any more', (S, q) => !tok(q) && left(S, q) === S.d.max + 1], ['fields and a token: if you walk', (S, q) => tok(q) && left(S, q) === S.d.max + 2 && S.ms.filter(m => m[0] !== 'wait').every(m => wins(S, m[1]) || !S.win(m[1].split(',')[0] + ',0', 0)) && !S.win(back(S, q, S.d.max + 1, 0), 0)]],
    both: [['Leave one and two.', (S, q) => nz(q).sort().join() === '1,2' && S.g.moves(S.d, q).every(m => wins(S, m[1]))], ['Leave three and five', (S, q) => nz(q).sort().join() === '3,5' && S.g.moves(S.d, q).every(m => S.g.moves(S.d, m[1]).some(k => k[2] === 'w' || nz(k[1]).sort().join() === '1,2'))], ['One and two: whatever', (S, q) => nz(q).sort().join() === '1,2' && S.ms.every(m => wins(S, m[1]))], ['one of the bad pairs', (S, q) => S.ms.every(m => S.g.moves(S.d, m[1]).some(k => k[2] === 'w' || ['1,2', '3,5', '4,7'].includes(nz(k[1]).sort().join())))]],
    rooms: [['no space for another one here', (S, q, it, c) => other(S, q, c)[0] === 0 && other(S, q, c)[1] === word(P.why(it)) && total(S, q).size === 1], ['space for one more here', (S, q, it, c) => other(S, q, c)[0] === 1 && other(S, q, c)[1] === word(P.why(it)) && [...total(S, q)].every(x => x % 2 === 0)], ['However they are laid', (S, q, it) => total(S, q).size === 1 && [...total(S, q)][0] % 2 === 0 && num([...total(S, q)][0]) === P.why(it).match(/exactly (\w+)/)[1]]],
    even: [['two equal rows', (S, q) => nz(q).length === 2 && paired(nz(q))], ['Take the odd row away', (S, q, it) => nz(q).length === 2 && paired(nz(q)) && it.data.s.r.length === 3], ['equal partner', (S, q) => paired(nz(q))]],
    lanes: [['Leave two equal', (S, q) => gaps(q).length === 2 && paired(gaps(q))], ['Close the odd gap', (S, q) => gaps(q).length === 2 && paired(gaps(q))], ['equal already', (S, q) => gaps(q).length === 2 && paired(gaps(q))]],
    middle: [['Take the middle', (S, q) => mirror(q)], ['no middle place', (S, q) => mirror(q) && S.ms.every(m => m[0] !== m[0].split('.').map(c => q.length - 1 - c).reverse().join('.'))]],
    slant: [['can’t push at all', (S, q) => !S.g.moves(S.d, q).length], ['lets you reach the next good one', (S, q) => S.g.moves(S.d, q).every(m => S.win(m[1], 0))], ['the Rival has a push that wins', (S, q) => S.ms.every(m => S.win(m[1], 1))]],
    bite: [['above the red one as beside it', (S, q) => { const h = nz(q); return h.slice(1).every(x => x === 1) && h[0] === h.length; }], ['first one brick higher', (S, q) => { const h = nz(q); return h.length === 2 && h[0] === h[1] + 1; }]],
    ones: [['odd number of single stones. You', (S, q) => nz(q).every(x => x === 1) && nz(q).length % 2 === 1], ['one single stone. The', (S, q) => nz(q).join() === '1'], ['Every row has an equal partner', (S, q) => paired(nz(q)) && Math.max(...nz(q)) > 1], ['equal rows and keep', (S, q) => paired(nz(q)) && Math.max(...nz(q)) > 1]],
    third: [['every free place helps you', (S, q) => S.g.moves(S.d, q).every(m => wins(S, m[1]))], ['after it you take the last one', (S, q) => safeOnes(S, q).length > 0 && safeOnes(S, q).every(m => safeOnes(S, m[1]).some(k => !safeOnes(S, k[1]).length))], ['completes three or takes the last safe place', (S, q) => S.ms.every(m => wins(S, m[1]) || safeOnes(S, m[1]).some(k => !safeOnes(S, k[1]).length))]],
    gold: [['Every bead the Rival takes now brings', (S, q) => S.g.moves(S.d, q).every(m => wins(S, m[1]))], ['Every bead you take brings', (S, q) => S.ms.every(m => wins(S, m[1]))], ['the short side', (S, q) => { const [a, b] = ends(S, q).sort((x, y) => x - y); return a === S.d.max && (b - a) % (S.d.max + 1) === 0 && b > a; }], ['Both sides are the same', (S, q) => ends(S, q)[0] === ends(S, q)[1]]] };
  const gaps = q => { const [a, b] = q.split('|').map(t => t.split(',').map(Number)); return b.map((x, i) => x - a[i] - 1).filter(x => x); };
  const safeOnes = (S, q) => S.g.moves(S.d, q).filter(m => m[2] !== 'w' && !wins(S, m[1])), left = (S, q) => S.d.n - 1 - q.split(',')[0], tok = q => q.split(',')[1] === '1', back = (S, q, n, t) => (S.d.n - 1 - n) + ',' + t;
  const num = n => ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight'][n], word = t => ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight'].indexOf(t.split(' ')[0].toLowerCase());
  const total = (S, q) => { const o = new Set(), go = (x, n) => { const m = S.g.moves(S.d, x); if (!m.length) return o.add(n); for (const k of m) go(k[1], n + 1); }; go(q, 0); return o; };      // how many planks can still come, over all ways of laying them
  /* [what still fits in the room where the plank lies, what fits in all others together] */
  const other = (S, q, code) => { const w = S.d.w, on = S.start, room = new Set([+code.split('.')[0]]), go = [...room]; while (go.length) { const c = go.pop(); for (const k of [c - w, c + w, c % w ? c - 1 : -1, c % w < w - 1 ? c + 1 : -1]) if (on[k] === '1' && !room.has(k)) { room.add(k); go.push(k); } } const cut = f => [...q].map((x, i) => f(room.has(i)) ? x : '0').join(''); return [Math.max(...total(S, cut(x => x))), Math.max(...total(S, cut(x => !x)))]; };
  const safe = (S, q) => S.g.moves(S.d, q).filter(m => m[2] !== 'w' && !wins(S, m[1])).length;
  const ends = (S, q) => { const [l, r] = q.split(',').map(Number); return [S.d.gold - l, r - S.d.gold]; };
  const c = {};
  for (const it of all()) { const S = solver(it.data), y = P.why(it), t = (T[it.idea] || []).find(t => y.includes(t[0])), q = it.answer === 'none' ? S.start : S.ms.find(m => m[0] === it.answer)[1], k = it.idea + (it.answer === 'none' ? ' (none)' : '') + ': ' + (t ? t[0] : 'NO TEST ' + y); const e = c[k] = c[k] || { n: 0, bad: [] }; e.n++; if (!t || !t[1](S, q, it, it.answer)) e.bad.push(it.recipe); }
  for (const k in c) console.log(k.padEnd(62), 'true ' + (c[k].n - c[k].bad.length) + ' of ' + c[k].n, c[k].bad.slice(0, 4).join(' '));
}
/* ---------- the run: does it end as my own solution says, and is the number in the sentence true? ---------- */
if (PART === 'run') { let n = 0, bad = 0; const said = {};
  for (const it of all(40)) { const S = solver(it.data), good = S.good.length ? S.good : ['none']; for (const a of [...S.ms.map(m => m[0]).filter(m => !(it.data.g === 'wall' && m === '0.0')), ...(it.data.none ? ['none'] : [])]) { n++; const r = P.run(it, a, P.fill(it, a)), ok = good.includes(a), last = r.steps[r.steps.length - 1];
      if ((r.end === 'right') !== ok || (ok ? r.steps.some(s => s.ok === false) : last.ok !== false) || (r.say || '').split(/\s+/).length > 14) { bad++; if (bad < 10) console.log('MISTAKE', it.recipe, a, r.end, r.say); } if (!ok) { const k = it.data.g + ': ' + r.say.replace(/\b(one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)\b/gi, '#'); said[k] = (said[k] || 0) + 1; } } }
  console.log(`run: ${n} answers played, ${bad} mistakes`); Object.entries(said).sort((a, b) => b[1] - a[1]).forEach(e => console.log(String(e[1]).padStart(5), e[0])); process.exit(bad ? 1 : 0); }
if (PART === 'planted') { let n = 0, f = 0; for (const it of all(20)) { const S = solver(it.data), all_ = [...S.ms.map(m => m[0]), ...(it.data.none ? ['none'] : [])].filter(m => !(S.good.length ? S.good : ['none']).includes(m)); for (const m of all_) { n++; if (!P.judge(it, m).right) f++; } } console.log(`planted: ${n} losing moves handed in, ${f} refused`); process.exit(n === f ? 0 : 1); }
export { all, scripts, tappable, pair, pct, table, TR, P, arg, PART, N, ideas };
