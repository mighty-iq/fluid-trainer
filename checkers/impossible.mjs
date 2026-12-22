/* Second program for "Impossible?" (impossible). Written from the sentence over the picture, the goal and the words on the buttons; shares no code with the app.

   The language. A move system is a list of legal moves in a state and a test for the goal. Read from the screen:
     seats, table  "Two may swap if exactly one sits (two sit) between them." / "Two at a table may swap ..."  row: the two are 2 (3) seats apart; table: a ring
     cups          "One move: turn over exactly k cups, any k." / "two cups that stand side by side"           goal: every cup standing up
     board         "A crab moves one field diagonally" / "jumps two fields to the side, up or down" / "a frog jumps a fields straight and b to the side"; may jump over anything, stays on the board, never into a hole
     drops         "Two alike melt into a light drop, two different ones into a dark one."            any two; goal: one light drop
     bowls         "Take k beads out of a bowl and put them into another."                          goal: the same number in every bowl, whatever number
     dials         "Two neighbours turn a quarter at once: one right, one left."                    goal: every hand up
     tiles         "A plank covers two free fields that lie side by side." across or down           goal: every field covered
     panel         "One move switches a whole row or column."                                       goal: every lamp lit
     garden        "Water two plants side by side, never across: both grow one leaf."               goal: four equal plants, as tall as they like
     meet          "When two different shapes meet, both turn into the third shape."                any two; goal: one shape only, whichever
   The reasons on the buttons were read again by the builder of the place on the same day, when their words changed: "on:B" is a button about B, "div:01" one about circles and squares; each is a function of the state written from the button's words.
   "Can" = the goal is in the reachable set (whole state space). "Start its shortest way" = a first move that lies on a shortest way.
   "What proves it" = something that no move can ever change, and that is different in this start and in every goal.

   node checkers/impossible.mjs [--n 100] [--ideas a,b] [--part solve|readings|players|repeat|run|planted]   solve and planted end with exit code 1 on a mistake; --spoil breaks one answer. */
import { load } from '../tests/load.mjs';
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1]; };
const N = +arg('n', 100), PART = arg('part', 'solve'), ONLY = arg('ideas', ''), SPOIL = process.argv.includes('--spoil');
const TR = load(), P = TR.places.impossible;
const range = (a, b) => { const o = []; for (let i = a; i < b; i++) o.push(i); return o; };
const combos = (n, k) => { const o = [], go = (s, c) => { if (c.length === k) { o.push(c); return; } for (let i = s; i < n; i++) go(i + 1, [...c, i]); }; go(0, []); return o; };
const sw = (a, i, j) => { const n = a.slice(); [n[i], n[j]] = [n[j], n[i]]; return n; };
const seatMoves = ring => (d, q, o = {}) => { const a = [...q], out = [], g = o.example ? 2 : d.gap; for (let i = 0; i < d.n; i++) { const j = ring ? (i + g) % d.n : i + g; if (j < d.n && (!ring || i !== j)) out.push([[i, j].sort((x, y) => x - y).join('.'), sw(a, i, j).join('')]); } return out; };
const set = a => a.slice().sort().join('');
/* norm(start) → state text; moves(d, state) → [[code, next]]; goal(d, state); say: my reading of the words on the reason buttons, as functions of the state */
const at = (q, x) => q.indexOf(x), odd = n => ((n % 2) + 2) % 2, cnt = (q, x) => [...q].filter(c => c === x).length;
export const M = {
  seats: { norm: s => s.join(''), moves: seatMoves(false), goal: (d, q) => q === d.goal.join(''), goals: d => [d.goal.join('')], say: {
    ends: (d, q) => set([q[0], q[d.n - 1]]), next: (d, q, x) => { const i = at(q, x); return set([q[i - 1] || '-', q[i + 1] || '-']); }, right: (d, q) => [...q].filter((x, i) => x === d.goal[i]).length, set: (d, q, x) => set([...q].filter((_, i) => i % d.gap === +x)),
    on: (d, q, x) => at(q, x) % d.gap === at(d.goal.join(''), x) % d.gap, mid: (d, q) => d.n % 2 ? q[d.n >> 1] : set([q[d.n / 2 - 1], q[d.n / 2]]), apart: (d, q, x) => Math.abs(at(q, x[0]) - at(q, x[1])) } },
  cups: { norm: s => s.join(''), moves: (d, q, o = {}) => (d.near ? range(0, d.n - 1).map(i => [i, i + 1]) : combos(d.n, d.k)).map(c => { const a = [...q]; c.forEach(i => a[i] = a[i] === '1' ? '0' : '1'); return [c.join('.'), a.join('')]; }), goal: (d, q) => !q.includes('0'), goals: d => ['1'.repeat(d.n)], say: {
    odd: (d, q) => cnt(q, '0') % 2, up: (d, q) => cnt(q, '1') % 2, pairs: (d, q) => cnt(q, '0') % 2 === 0, left: (d, q) => at(q, '0'), twinodd: (d, q) => [...q].filter((x, i) => i && x === q[i - 1]).length % 2, twins: (d, q) => [...q].filter((x, i) => i && x === q[i - 1]).length, first: (d, q) => q[0], ends: (d, q) => q[0] === q[d.n - 1], more: (d, q) => Math.sign([...q].filter(x => x === '1').length * 2 - d.n) } },
  board: { norm: s => String(s), moves: (d, q) => { const x = q % d.w, y = q / d.w | 0, [a, b] = d.leap, out = {}; for (const [p, r] of [[a, b], [b, a]]) for (const i of [1, -1]) for (const j of [1, -1]) { const X = x + i * p, Y = y + j * r; if (X >= 0 && Y >= 0 && X < d.w && Y < d.h && !(d.hole || []).includes(Y * d.w + X)) out[(i * p || 0) + ',' + (j * r || 0)] = String(Y * d.w + X); } return Object.entries(out); }, goal: (d, q) => +q === d.goal, goals: d => [String(d.goal)], say: {
    down: (d, q) => q / d.w | 0, left: (d, q) => q % d.w, tint: (d, q) => (q % d.w + (q / d.w | 0)) % 2, dist: (d, q) => M.board.far(d, q), par: (d, q) => M.board.far(d, q) % 2, edge: (d, q) => q % d.w === 0 || q % d.w === d.w - 1 || q < d.w || q >= d.w * (d.h - 1),
    rows: (d, q) => (q / d.w | 0) % 2, cols: (d, q) => q % d.w % 2, side: (d, q) => Math.sign(q % d.w - d.goal % d.w), corner: (d, q) => Math.min(...[0, d.w - 1].flatMap(x => [0, d.h - 1].map(y => Math.abs(q % d.w - x) + Math.abs((q / d.w | 0) - y)))), rim: (d, q) => Math.min(q % d.w, d.w - 1 - q % d.w, q / d.w | 0, d.h - 1 - (q / d.w | 0)) % 2, above: (d, q) => (q / d.w | 0) < (d.goal / d.w | 0) }, far: (d, q) => Math.abs(q % d.w - d.goal % d.w) + Math.abs((q / d.w | 0) - (d.goal / d.w | 0)) },
  drops: { norm: (s, o = {}) => o.near ? s.map(x => x[1]).join('') : s.map(x => x[1]).sort().join(''), moves: (d, q, o = {}) => { const out = []; for (let i = 0; i < q.length; i++) for (let j = i + 1; j < (o.near ? Math.min(i + 2, q.length) : q.length); j++) { const a = [...q], r = a[i] === a[j] ? '0' : '1'; a.splice(j, 1); a[i] = r; out.push([i + '.' + j, o.near ? a.join('') : a.sort().join('')]); } return out; }, goal: (d, q) => q === '0', goals: () => ['0'], say: {
    odd: (d, q) => cnt(q, '1') % 2, pairs: (d, q) => cnt(q, '1') % 2 === 0, lone: (d, q) => cnt(q, '1') % 2 === 1, n: (d, q) => q.length, light: (d, q) => [...q].filter(x => x === '0').length % 2, all: (d, q) => q.length % 2, more: (d, q) => Math.sign([...q].filter(x => x === '1').length * 2 - q.length) } },
  bowls: { norm: s => s.map(b => b.length).join(), moves: (d, q) => { const a = q.split(',').map(Number), out = []; for (let i = 0; i < d.n; i++) for (let j = 0; j < d.n; j++) if (i !== j && a[i] >= d.k) { const n = a.slice(); n[i] -= d.k; n[j] += d.k; out.push([i + '.' + j, n.join()]); } return out; }, goal: (d, q, o = {}, show) => { const a = q.split(','); return o.picture ? q === show.map(b => b.length).join() : a.every(x => x === a[0]); }, goals: (d, q) => { const s = q.split(',').reduce((a, b) => a + +b, 0); return s % d.n ? range(0, 7).map(k => Array(d.n).fill(k).join()) : [Array(d.n).fill(s / d.n).join()]; }, say: {
    which: (d, q) => q.split(',').map(x => x % 2).join(''), mixed: (d, q) => new Set(q.split(',').map(x => x % 2)).size > 1, share: (d, q) => q.split(',').reduce((a, b) => a + +b, 0) % d.n === 0, empty: (d, q) => q.split(',').includes('0'), fullodd: (d, q) => Math.max(...q.split(',')) % 2, gap: (d, q) => Math.max(...q.split(',')) - Math.min(...q.split(',')), lead: (d, q) => q.split(',')[0] - q.split(',')[d.n - 1], same: (d, q) => { const c = {}; q.split(',').forEach(x => c[x] = (c[x] || 0) + 1); return Math.max(...Object.values(c)); }, all: (d, q) => q.split(',').reduce((a, b) => a + +b, 0), odd: (d, q) => q.split(',').map(x => x % 2).join(''), full: (d, q) => Math.max(...q.split(',')), spread: (d, q) => Math.max(...q.split(',')) - Math.min(...q.split(',')) } },
  dials: { norm: s => s.join(''), moves: (d, q) => { const out = []; for (let i = 0; i + 1 < d.n; i++) for (const [c, x] of [['r', 1], ['l', 3]]) { const a = [...q].map(Number); a[i] = (a[i] + x) % 4; a[i + 1] = (a[i + 1] + 4 - x) % 4; out.push([i + c, a.join('')]); } return out; }, goal: (d, q) => !/[123]/.test(q), goals: d => ['0'.repeat(d.n)], say: {
    up: (d, q) => cnt(q, '0'), down: (d, q) => cnt(q, '2'), first: (d, q) => q[0], flat: (d, q) => [...q].filter(x => x % 2).length % 2, sum: (d, q) => [...q].reduce((a, b) => a + +b, 0) % 4 === 0, ends: (d, q) => q[0] === q[d.n - 1], kinds: (d, q) => new Set(q).size } },
  tiles: { norm: s => { const f = {}; s.c.forEach(c => f[c] = 1); return s.c.slice().sort((a, b) => a - b).join(); }, moves: (d, q) => { const c = q ? q.split(',').map(Number) : [], S = new Set(c), out = []; for (const x of c) for (const y of [(x + 1) % d.w ? x + 1 : -1, x + d.w]) if (S.has(y)) out.push([x + '.' + y, c.filter(z => z !== x && z !== y).join()]); return out; }, goal: (d, q) => q === '', goals: () => [''], cover: (d, q) => { const mem = {}; const go = t => { if (!t) return true; if (mem[t] !== undefined) return mem[t]; const c = t.split(',').map(Number), x = c[0], S = new Set(c); let ok = false; for (const y of [(x + 1) % d.w ? x + 1 : -1, x + d.w]) if (!ok && S.has(y)) ok = go(c.filter(z => z !== x && z !== y).join()); return mem[t] = ok; }; return go(q); }, say: {
    lead: (d, q) => q ? q.split(',').reduce((a, x) => a + ((x % d.w + (x / d.w | 0)) % 2 ? 1 : -1), 0) : 0, equal: (d, q) => M.tiles.say.lead(d, q) === 0, odd: (d, q) => (q ? q.split(',').length : 0) % 2, cols: (d, q) => q ? new Set(q.split(',').map(x => x % d.w)).size : 0, count: (d, q) => q ? q.split(',').length : 0, lone: (d, q) => { const c = q ? q.split(',').map(Number) : [], S = new Set(c); return c.filter(x => [(x + 1) % d.w ? x + 1 : -1, x % d.w ? x - 1 : -1, x + d.w, x - d.w].filter(y => S.has(y)).length === 1).length; }, rows: (d, q) => q ? new Set(q.split(',').map(x => x / d.w | 0)).size : 0 } },
  panel: { norm: s => s.join(''), moves: (d, q) => { const out = []; for (let k = 0; k < d.n; k++) { const a = [...q], b = [...q]; for (let i = 0; i < d.n; i++) { a[k * d.n + i] = a[k * d.n + i] === '1' ? '0' : '1'; b[i * d.n + k] = b[i * d.n + k] === '1' ? '0' : '1'; } out.push(['r' + k, a.join('')], ['c' + k, b.join('')]); } return out; }, goal: (d, q) => !q.includes('0'), goals: d => ['1'.repeat(d.n * d.n)], say: {
    count: (d, q) => [...q].filter(x => x === '1').length, odd: (d, q) => [...q].filter(x => x === '1').length % 2, sq: (d, q, x) => { const [a, b, c, e] = [...x].map(Number); return (+q[a * d.n + c] + +q[a * d.n + e] + +q[b * d.n + c] + +q[b * d.n + e]) % 2; }, slant: (d, q) => range(0, d.n).filter(i => q[i * d.n + i] === '1').length % 2, top: (d, q) => [...q.slice(0, d.n)].filter(x => x === '1').length, full: (d, q) => range(0, d.n).filter(r => !q.slice(r * d.n, r * d.n + d.n).includes('0')).length, one: (d, q) => q[0] } },
  garden: { norm: s => { const m = Math.min(...s); return s.map(x => x - m).join(); }, moves: (d, q) => range(0, 4).map(i => { const a = q.split(',').map(Number); a[i]++; a[(i + 1) % 4]++; return [i + '.' + (i + 1) % 4, M.garden.norm(a), Math.max(...a) > 12]; }).filter(m => !m[2]), goal: (d, q) => q === '0,0,0,0', goals: () => ['0,0,0,0'], say: {
    left: (d, q) => { const [a, b, c, e] = q.split(',').map(Number); return a + e - b - c; }, cross: (d, q) => { const [a, b, c, e] = q.split(',').map(Number); return a + c - b - e; }, even: (d, q) => M.garden.say.cross(d, q) === 0, odd: (d, q) => odd(q.split(',').reduce((a, b) => a + +b, 0)), gap: (d, q) => Math.max(...q.split(',')) - Math.min(...q.split(',')), same: (d, q) => M.bowls.say.same(d, q) } , grow: { tall: s => Math.max(...s), who: s => s.map(x => x % 2).join('') } },
  table: { norm: s => s.join(''), moves: seatMoves(true), goal: (d, q, o = {}) => { const g = d.goal.join(''), rot = t => range(0, d.n).map(k => t.slice(k) + t.slice(0, k)); return o.rot ? rot(g).includes(q) || (o.mirror && rot([...g].reverse().join('')).includes(q)) : q === g; }, goals: d => [d.goal.join('')], say: {
    right: (d, q) => [...q].filter((x, i) => x === d.goal[i]).length, next: (d, q, x) => { const i = at(q, x); return set([q[(i + 1) % d.n], q[(i + d.n - 1) % d.n]]); }, two: (d, q, x) => { const i = at(q, x); return set([q[(i + 2) % d.n], q[(i + d.n - 2) % d.n]]); }, set: (d, q) => set([...q].filter((x, i) => i % 2 === 0)), top: (d, q) => q[0], across: (d, q, x) => q[(at(q, x) + 3) % d.n] } },
  meet: { norm: (s, o = {}) => o.near ? s.join('') : s.slice().sort().join(''), moves: (d, q, o = {}) => { const out = {}; for (let i = 0; i < q.length; i++) for (let j = i + 1; j < (o.near ? Math.min(i + 2, q.length) : q.length); j++) if (q[i] !== q[j]) { const t = String(3 - q[i] - q[j]), a = [...q]; a[i] = a[j] = t; const r = o.near ? a.join('') : a.sort().join(''); out[r] = [i + '.' + j, r]; } return Object.values(out); }, goal: (d, q, o = {}) => o.circles ? !/[12]/.test(q) : new Set(q).size === 1, goals: d => ['0', '1', '2'].map(x => x.repeat(d.n)), say: {
    odd: (d, q, x) => cnt(q, x) % 2, div: (d, q, x) => (cnt(q, x[0]) - cnt(q, x[1])) % 3 === 0, first: () => null, all: (d, q) => q.length, kinds: (d, q) => new Set(q).size, most: (d, q) => { const c = ['0', '1', '2'].map(k => [...q].filter(x => x === k).length), m = Math.max(...c); return c.map(x => +(x === m)).join(''); } } }
};
/** The whole reachable set of a start with the distance to the goal; far = -1 if there is no way. */
const memo = new Map();
export function reach(data, k, o = {}) {
  const m = M[data.sys], d = data.d, s = m.norm(data.starts[k], o), key = JSON.stringify([data.sys, d, s, o, o.picture && data.show]); if (memo.has(key)) return memo.get(key);
  if (memo.size > 4000) memo.clear();
  const dist = new Map([[s, 0]]), G = q => m.goal(d, q, o, data.show); let q = [s], far = G(s) ? 0 : -1, step = 0;
  while (q.length) { step++; const n = []; for (const x of q) for (const [, y] of m.moves(d, x, o)) if (!dist.has(y)) { dist.set(y, step); n.push(y); if (far < 0 && G(y)) far = step; } q = n; if (data.sys === 'garden' && far >= 0) break; }
  const r = { s, far, dist }; memo.set(key, r); return r;
}
const farFrom = (data, q, o = {}) => { const m = M[data.sys], d = data.d, G = x => m.goal(d, x, o, data.show), seen = new Set([q]); let l = [q], n = 0; while (l.length) { if (l.some(G)) return n; const t = []; for (const x of l) for (const [, y] of m.moves(d, x, o)) if (!seen.has(y)) { seen.add(y); t.push(y); } l = t; n++; } return Infinity; };
/** Does this thing prove that start k can't? 'yes', 'moves' (a move can change it), 'same' (it is as in the goal). */
export function proof(data, k, t) {
  const m = M[data.sys], d = data.d, R = reach(data, k);
  const [id, x] = t.split(':'); if (data.sys === 'garden' && m.grow[id]) return 'moves';
  if (!m.say[id]) return 'unknown ' + t; const f = (d, q) => m.say[id](d, q, x);
  if (data.sys === 'meet' && id === 'first') return data.starts[k].some(c => c !== data.starts[k][0]) ? 'moves' : 'same';   // the first shape can meet another one
  const v = JSON.stringify(f(d, R.s)); for (const q of R.dist.keys()) if (JSON.stringify(f(d, q)) !== v) return 'moves';
  return m.goals(d, R.s).some(g => JSON.stringify(f(d, g)) === v) ? 'same' : 'yes';
}
const ideas = P.ideas.filter(i => !ONLY || ONLY.split(',').includes(i.id));
function* all(n = N) { for (const i of ideas) for (let l = i.lv[0]; l <= i.lv[1]; l++) for (let s = 1; s <= n; s++) { const it = TR.make('impossible', i.id, l, s); if (it) yield it; else console.log('no item', i.id, l, s); } }
const scripts = () => [...Object.keys(P.script), 'controls'].map(n => TR.scripted('impossible', n));
/** Plays the taps of a player: the marks, Next, then an option. Returns the value and what stands on the buttons. */
export function hand(it, m, pick) {
  let w = P.start(it); m.forEach((v, k) => { if (v) w = P.tap(it, w, 's' + k); }); w = P.tap(it, w, 'main');
  const h = P.tools(it, w, { w: 350, h: 200 }), head = ((h.match(/<p>(.*?)<\/p>/) || [])[1] || '').replace(/<[^>]+>/g, ''), opts = [...h.matchAll(/<button[^>]*data-do="(o\d)"[^>]*>([\s\S]*?)<\/button>/g)].map(x => [x[1], x[2].replace(/<[^>]+>/g, '')]);
  if (opts.length && pick !== undefined) w = P.tap(it, w, opts[Math.min(pick, opts.length - 1)][0]);
  return { w, v: P.value(it, w), head, opts, ready: P.main(it, w).ready };
}
const pct = (a, b) => b ? Math.round(100 * a / b) : '-', pair = l => Math.ceil(l / 2);

if (PART === 'solve') {
  let n = 0, bad = 0, first = true; const st = {};
  const check = it => { n++; const d = it.data, say = t => { bad++; if (bad <= 40) console.log('MISTAKE', it.recipe, t); };
    const can = d.starts.map((_, k) => +(d.sys === 'tiles' ? M.tiles.cover(d.d, M.tiles.norm(d.starts[k])) : reach(d, k).far >= 0)); let ans = it.answer; if (SPOIL && first) { ans = { m: ans.m.map((x, i) => i ? x : 1 - x), s: ans.s }; first = false; }
    if (can.join() !== ans.m.join()) say('can: ' + ans.m + ', I find ' + can);
    d.starts.forEach((_, k) => { if (reach(d, k).far === 0) say('start ' + k + ' is at the goal already'); });
    if (new Set(d.starts.map(s => M[d.sys].norm(s))).size < d.starts.length) (st[it.idea] = st[it.idea] || {}).twin = ((st[it.idea] || {}).twin || 0) + 1;
    const H = hand(it, can), S = st[it.idea] = Object.assign({ n: 0, twin: 0, all: 0, why: 0, two: 0 }, st[it.idea]); S.n++; if (can.every(x => x)) S.all++;
    const sub = H.head.match(/(?:row|crab|frog|floor|panel|bed|table) (\w)/i), k = sub ? (/[A-Z]/.test(sub[1]) ? sub[1].charCodeAt(0) - 65 : sub[1] - 1) : -1, good = [];
    if (/can’t/.test(H.head)) { S.why++; if (can[k]) say('asks why ' + k + ' can not, but it can'); d.reasons[k].o.forEach((t, i) => { if (proof(d, k, t) === 'yes') good.push(i); else if (/unknown/.test(proof(d, k, t))) say(proof(d, k, t)); }); }
    else if (/ can\./.test(H.head)) { const far = reach(d, k).far; d.ways[k].o.forEach((c, i) => { const mv = M[d.sys].moves(d.d, reach(d, k).s).find(m => m[0] === c); if (!mv) say('option ' + c + ' is no move of mine'); else if (farFrom(d, mv[1]) === far - 1) good.push(i); }); }
    if (H.opts.length) { if (good.length !== 1) { S.two++; say('second question ' + H.head + ': right by my count: ' + good.map(i => H.opts[i][1]).join(' + ')); }
      H.opts.forEach((o, i) => { const r = P.judge(it, hand(it, can, i).v).right; if (r !== good.includes(i)) say('judge ' + H.head + ' ' + o[1] + ' = ' + r); }); }
    if (it.trap && P.judge(it, it.trap.answer).right) say('trap'); };
  for (const it of all()) check(it); for (const it of scripts()) check(it);
  console.log(`solve: ${n} puzzles, ${bad} mistakes`); console.log('idea       n   all four can   asks why   two starts alike   second question not clear'); for (const k in st) console.log(k.padEnd(10), String(st[k].n).padStart(4), String(st[k].all).padStart(8), String(st[k].why).padStart(12), String(st[k].twin).padStart(12), String(st[k].two).padStart(16));
  process.exit(bad ? 1 : 0);
}
if (PART === 'planted') { let n = 0, f = 0; for (const it of all(10)) { for (let b = 0; b < 1 << it.data.starts.length; b++) { const m = it.data.starts.map((_, i) => b >> i & 1); if (m.join() === it.answer.m.join()) continue; for (const o of [0, 1, 2, 3]) { const h = hand(it, m, o); if (!h.ready) continue; n++; if (!P.judge(it, h.v).right) f++; } } } console.log(`planted: ${n} answers with wrong marks, ${f} refused`); process.exit(n === f ? 0 : 1); }
/* ---------- other honest readings of the sentence or the picture ---------- */
if (PART === 'readings') {
  const R = [['meet', 'only neighbours can meet', { near: 1 }], ['meet', 'the goal is circles, as in the picture', { circles: 1 }], ['drops', 'only neighbours can melt', { near: 1 }], ['table', 'the same order turned round the table is fine', { rot: 1 }], ['table', 'turned or mirrored is fine', { rot: 1, mirror: 1 }], ['far', 'swap with one between (habit from the first rows)', { example: 1 }]];
  console.log('idea     reading                                          the marks stay the same   share of single starts that change');
  for (const [id, name, o] of R) { let n = 0, ok = 0, c = 0, k = 0; const ex = []; for (const it of all()) if (it.idea === id) { n++; const m = it.data.starts.map((_, i) => +(reach(it.data, i, o).far >= 0)); const df = m.filter((x, i) => x !== it.answer.m[i]).length; if (!df) ok++; else ex.push(it.recipe); c += df; k += m.length; } if (n) console.log(id.padEnd(8), name.padEnd(50), String(ok + '/' + n).padStart(10), String(pct(c, k)).padStart(8) + '%', ex.slice(0, 3).join(' ')); }
}
/* ---------- players: first the marks, then the second question ---------- */
if (PART === 'players') {
  const h = t => { let x = 7; for (const c of t) x = (x * 31 + c.charCodeAt(0)) >>> 0; return x; };
  const near = it => { const d = it.data, m = M[d.sys]; return d.starts.map((_, k) => { const s = m.norm(d.starts[k]), g = m.goals(d.d, s); return Math.min(...g.map(x => [...x].filter((c, i) => c !== s[i]).length + Math.abs(x.length - s.length))); }); };
  const MARK = {
    'marks: chance (never none)': null, 'marks: all can': it => it.data.starts.map(() => 1), 'marks: the two that look nearest': it => { const v = near(it), o = v.map((x, i) => [x, i]).sort((a, b) => a[0] - b[0]); return v.map((_, i) => +(o.findIndex(p => p[1] === i) < 2)); },
    'marks: what is one or two moves away': it => it.data.starts.map((_, k) => { const f = it.data.sys === 'tiles' ? (M.tiles.cover(it.data.d, M.tiles.norm(it.data.starts[k])) ? 1 : -1) : reach(it.data, k).far; return +(f >= 0 && f <= 2); }),
    'marks: what is up to three moves away': it => it.data.starts.map((_, k) => { const f = it.data.sys === 'tiles' ? (M.tiles.cover(it.data.d, M.tiles.norm(it.data.starts[k])) ? 1 : -1) : reach(it.data, k).far; return +(f >= 0 && f <= 3); }),
    'marks: odd one out in odd or even': it => { const d = it.data, m = M[d.sys], [t, x] = { seats: ['set', '0'], table: ['set'], cups: ['odd'], board: ['tint'], drops: ['odd'], bowls: ['which'], dials: ['flat'], tiles: ['odd'], panel: ['sq', '0' + (d.d.n - 1) + '0' + (d.d.n - 1)], garden: ['odd'], meet: ['div', '01'] }[d.sys], g = m.goals(d.d, m.norm(d.starts[0]))[0]; return d.starts.map(s => +(JSON.stringify(m.say[t](d.d, m.norm(s), x)) === JSON.stringify(m.say[t](d.d, g, x)))); } };
  const SECOND = { // the marks are right, only the second question is guessed
    'second: chance': null, 'second: first button': () => 0, 'second: last button': (o) => o.length - 1, 'second: the longest text': o => o.map((x, i) => [x[1].length, i]).sort((a, b) => b[0] - a[0])[0][1], 'second: the shortest text': o => o.map((x, i) => [x[1].length, i]).sort((a, b) => a[0] - b[0])[0][1],
    'second: "odd or even" if there is one': o => Math.max(0, o.findIndex(x => /odd/.test(x[1]))), 'second: the answer of the last time I saw this idea': null };
  const last = {}, w = {}, by = {}, mode = {}; const put = (o, k, v) => { const e = o[k] = o[k] || [0, 0]; e[0] += v; e[1]++; };
  const its = [...all()].sort((a, b) => h(a.recipe) - h(b.recipe));
  for (const it of its) { const c = pair(it.level), n = it.data.starts.length;
    for (const k in MARK) { const v = MARK[k] ? +(MARK[k](it).join() === it.answer.m.join()) : 1 / (2 ** n - 1); put(w, k + c, v); put(by, k + it.idea, v); }
    const H = hand(it, it.answer.m); if (!H.opts.length) continue; const right = H.opts.map((_, i) => P.judge(it, hand(it, it.answer.m, i).v).right).indexOf(true), why = /can’t/.test(H.head) ? 'why ' : 'way ';
    for (const k in SECOND) { let v; if (k === 'second: chance') v = 1 / H.opts.length; else if (/last time/.test(k)) { const i = H.opts.findIndex(o => o[1] === last[it.idea + why]); v = last[it.idea + why] === undefined ? 0 : +(i === right); last[it.idea + why] = H.opts[right][1]; } else v = +(SECOND[k](H.opts) === right); put(w, k + c, v); put(by, k + it.idea, v); put(mode, k + why + it.idea, v); } }
  const table = (rows, cols, get) => { console.log(''.padEnd(52) + cols.map(c => String(c).padStart(7)).join('')); for (const r of rows) console.log(r.padEnd(52) + cols.map(c => String(get(r, c)).padStart(7)).join('')); };
  const rows = [...Object.keys(MARK), ...Object.keys(SECOND)], g = o => (r, c) => { const e = o[r + c]; return e ? pct(e[0], e[1]) : '-'; };
  console.log('per cent right by pair of levels'); table(rows, [1, 2, 3, 4, 5, 6], g(w)); console.log('\nby idea'); table(rows, ideas.map(i => i.id), g(by)); console.log('\nsecond question, only "What proves it?"'); table(Object.keys(SECOND), ideas.map(i => 'why ' + i.id).map(x => x), g(mode));
  const fixed = {}; for (const it of its) if (it.data.kind === 'why' && it.data.can.includes(0)) { const k = it.idea; fixed[k] = fixed[k] || {}; const w = it.data.reasons[it.data.order.find(i => !it.data.can[i])].right.split(':')[0]; fixed[k][w] = (fixed[k][w] || 0) + 1; } console.log('\nthe right reason, by idea:', JSON.stringify(fixed));
  const dist = {}; for (const it of its) if (it.data.sys !== 'tiles') it.data.starts.forEach((_, k) => { const f = reach(it.data, k).far; const e = dist[it.idea] = dist[it.idea] || {}; e[f] = (e[f] || 0) + 1; }); console.log('\nshortest ways (-1 = none):'); for (const k in dist) console.log(' ', k.padEnd(8), JSON.stringify(dist[k]));
}
if (PART === 'repeat') { const K = 1000, med = a => a.sort((x, y) => x - y)[a.length >> 1]; console.log('idea level | the same four starts (any order): different in ' + K + ', first repeat after (median) | one start seen before after (median) puzzles'); for (const i of ideas) for (let l = i.lv[0]; l <= i.lv[1]; l++) { const q = [], one = []; for (let s = 1; s <= K; s++) { const it = TR.make('impossible', i.id, l, s * 7919), v = it.data.starts.map(x => M[it.data.sys].norm(x)), g = JSON.stringify(it.data.d); q.push(g + v.slice().sort().join('|')); one.push(v.map(x => g + x)); }
  const f = [], f1 = []; for (let a = 0; a + 1 < K; a += 25) { let seen = new Set(), k = a; while (k < K && !seen.has(q[k])) seen.add(q[k++]); f.push(k < K ? k - a + 1 : 9999); seen = new Set(); k = a; while (k < K && !one[k].some(x => seen.has(x))) one[k++].forEach(x => seen.add(x)); f1.push(k < K ? k - a + 1 : 9999); } console.log(i.id.padEnd(8), String(l).padStart(3), '|', String(new Set(q).size).padStart(5), String(med(f)).padStart(5), '|', String(med(f1)).padStart(4)); } }
/* ---------- the run after a wrong "can": is anything played, and is "as close as it gets" true? ---------- */
if (PART === 'run') {
  const c = {}, box = { w: 350, h: 480 }; let bad = 0;
  for (const it of all()) { const d = it.data, m = M[d.sys]; d.starts.forEach((_, k) => { const marks = it.answer.m.map((x, i) => i === k ? 1 - x : x), H = hand(it, marks, 0), r = P.run(it, H.v, H.w), e = c[it.idea] = c[it.idea] || { cant: 0, still: 0, can: 0, wrongNumber: 0, ex: [] };
      if (r.end !== 'breaks' || r.steps[r.steps.length - 1].ok !== false) { bad++; console.log('MISTAKE', it.recipe, r.end); }
      if (it.answer.m[k]) { e.can++; const W = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight'], n = W.findIndex(w => new RegExp(': ' + w + ' ').test(r.say)); if (d.sys !== 'tiles' && n !== reach(d, k).far) { e.wrongNumber++; e.ex.push(it.recipe + ' ' + r.say + ' ' + reach(d, k).far); } }
      else { e.cant++; if (r.steps.length < 2) { e.still++; if (e.ex.length < 2) e.ex.push(it.recipe); } } }); }
  console.log(`run: ${bad} mistakes`); console.log('idea      wrongly marked "can": runs, of these nothing is played | wrongly "can\'t": runs, wrong number of moves said'); for (const k in c) console.log(k.padEnd(8), c[k].cant, c[k].still, pct(c[k].still, c[k].cant) + '%', '|', c[k].can, c[k].wrongNumber, c[k].ex.slice(0, 2).join(' '));
  process.exit(bad ? 1 : 0);
}
export { P, TR, ideas, all, scripts, pct, pair, arg, N, PART };
