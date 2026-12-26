/* The ideas that are kept back outside the kinds of the draw (params.held_pieces), looked at by program. Two questions:
     SIGN    what is new stands in the puzzle: a kind of line, a wire, what a machine does, a habit, a rule, a card, or something in the answer itself. No puzzle that is practised may show it. sign(TR, item, key) → true if it does
     solves  somebody who knows all that is practised in this place passes over what is new and does what they always do. How often is that right? 1, 0, or k of n where they can only choose among n ways. null: nobody has written that down for this idea
   tests/held.test.mjs asks both, for fresh puzzles of every idea. (For the six kinds of the draw: procedures.mjs.) */
const range = n => Array.from({ length: n }, (_, i) => i), list = d => d.t && Array.isArray(d.t) && d.t[0] && d.t[0].c ? d.t : [d];

/* ---------- what is new ---------- */
const TURN = [[0, -1], [1, 0], [0, 1], [-1, 0]];      // an arrow tile points up, right, down, left after so many quarter turns
/** Does an arrow in this arrangement point at an arrow? */
const arrows = (d, a) => a.p.some(([at, , tiles]) => tiles.some(q => { const k = q[q.length - 1]; if (!d.t[k] || d.t[k][0] !== '^') return false; const [x, y] = TURN[a.r[k] % 4], u = at % d.w + x, v = Math.floor(at / d.w) + y, b = u >= 0 && u < d.w && v >= 0 && v < d.h && a.p.find(z => z[0] === v * d.w + u); return !!b && b[2].some(z => d.t[z[z.length - 1]] && d.t[z[z.length - 1]][0] === '^'); }));
/** Is there a frame on the mat with nothing in it? */
const empty = (d, a) => d.f.some(([w, h], i) => { const at = a.f[i]; return at >= 0 && !a.p.some(([p]) => { const x = p % d.w - at % d.w, y = Math.floor(p / d.w) - Math.floor(at / d.w); return x >= 0 && x < w && y >= 0 && y < h; }); });
const rule = name => (d => !!d.rule && JSON.stringify(d.rule).includes(`"${name}"`)), him = (...who) => d => list(d).some(t => who.includes(t.c));
const SIGN = {
  'roles.networks/thicklines': d => [d.a, d.b].some(g => g.e.some(e => e[2] === 2)), 'roles.networks/looks': d => !!(d.a.look || d.b.look),
  'switch/mirror': d => d.w.some(w => w.k === 'if' && w.v === 0 && w.f.every(f => f[1] === 0)), 'switch/oneof': d => d.w.some(w => w.k === 'one'),
  'unspoken/facing': (d, a) => arrows(d, a), 'unspoken/empty': (d, a) => empty(d, a),
  'hands/opens': d => d.m.some(m => m[1] && m[1].open), 'hands/rest': d => d.m.some(m => m[1] && m[1].rest), 'hands/sharp': d => d.j.some(j => j[5] && j[5].quick),
  'rival/delay': him('postman'), 'rival/turns': him('twinsA', 'twinsB'), 'rival/tally': him('bookkeeper'),
  'teach.strings/facing': rule('face'), 'teach.strings/sandwich': rule('filled'), 'teach.strings/everysecond': rule('seconds'),
  'order.drawing/mirror': d => d.tray.includes('m'), 'order.drawing/ink': d => d.tray.includes('i') || d.lines.some(l => l.endsWith('i')), 'order.drawing/honeycomb': d => !!d.tri
};
/** The types whose puzzles could show it: its own, and for a rule about beads every type that has rules. */
const ANYWHERE = /^teach\.strings\//;
export const KEYS = Object.keys(SIGN);
export const sign = (TR, it, key) => { const [t] = key.split('/'); return it.type === t || ANYWHERE.test(key) && !!it.data.rule ? !!SIGN[key](it.data, it.answer) : false; };

/* ---------- what somebody does who passes over it ---------- */
/** All ways to lay network a on network b, lines without their kind and points without their look: for every point of a where it goes. */
function maps(a, b, most = 5000) {
  const join = g => { const m = range(g.n).map(() => Array(g.n).fill(false)); for (const [x, y] of g.e) m[x][y] = m[y][x] = true; return m; }, A = join(a), B = join(b), deg = m => m.map(r => r.filter(Boolean).length), da = deg(A), db = deg(B), order = range(a.n).sort((x, y) => da[y] - da[x]), out = [];
  const go = (i, to, used) => { if (out.length >= most) return; if (i === a.n) { out.push(to.slice()); return; } const x = order[i]; for (let y = 0; y < b.n; y++) if (!(used >> y & 1) && da[x] === db[y] && order.slice(0, i).every(z => A[x][z] === B[y][to[z]])) { to[x] = y; go(i + 1, to, used | 1 << y); } to[x] = -1; }; go(0, Array(a.n).fill(-1), 0); return out;
}
const on = (m, i) => m >> i & 1;
/** What can be said about the ringed lamps when these wires hold and these lamps are known: 1, 0 or '?'. */
function marks(TR, d, wires, known) { const S = TR.places.switch.S, ways = range(1 << d.n).filter(m => known.every((v, i) => v === null || on(m, i) === v) && wires.every(w => S.holds(w, m))); return ways.length ? range(d.n).map(i => ways.every(m => on(m, i)) ? 1 : ways.every(m => !on(m, i)) ? 0 : '?') : null; }
const best = l => Math.max(0, ...l);
const SOLVE = {
  /* the thick lines, or the looks, are taken for decoration: any point that the bare networks allow */
  'roles.networks/thicklines': (TR, it) => { const d = it.data, to = [...new Set(maps(d.a, d.b).map(m => m[d.s]))]; return to.length ? to.filter(q => TR.places['roles.networks'].judge(it, q).right).length / to.length : 0; },
  /* the wire from dark to dark is passed over; or it is followed along its arrow only; or it is taken for a plain wire. The best of the three */
  'switch/mirror': (TR, it) => {
    const d = it.data, odd = w => w.k === 'if' && w.v === 0 && w.f.every(f => f[1] === 0), rest = d.w.filter(w => !odd(w)), right = m => !!m && TR.places.switch.judge(it, d.ask.map(i => m[i])).right ? 1 : 0;
    const along = () => { const k = d.set.slice(); for (let i = 0; i < d.n + 1; i++) { const m = marks(TR, d, rest, k); if (!m) return null; m.forEach((v, j) => { if (v !== '?') k[j] = v; }); for (const w of d.w.filter(odd)) if (w.f.every(f => k[f[0]] === 0)) k[w.t] = 0; } return marks(TR, d, rest, k); };
    return best([right(marks(TR, d, rest, d.set)), right(along()), right(marks(TR, d, rest.concat(d.w.filter(odd).map(w => Object.assign({}, w, { v: 1, f: w.f.map(f => [f[0], 1]) }))), d.set))]);
  },
  /* "exactly one" is passed over, or read as "not both", which is practised */
  'switch/oneof': (TR, it) => { const d = it.data, rest = d.w.filter(w => w.k !== 'one'), right = m => !!m && TR.places.switch.judge(it, d.ask.map(i => m[i])).right ? 1 : 0, pairs = d.w.filter(w => w.k === 'one').flatMap(w => w.l.flatMap((a, i) => w.l.slice(i + 1).map(b => ({ k: 'if', f: [[a, 1]], t: b, v: 0 })))); return best([right(marks(TR, d, rest, d.set)), right(marks(TR, d, rest.concat(pairs), d.set))]); },
  /* the best order for machines that never shut, never rest, and for jobs that nothing makes quicker: any of them */
  hands: (TR, it) => { const P = TR.places.hands, d = TR.clone(it.data); d.m = d.m.map(m => [m[0]]); d.j = d.j.map(j => { const x = j.slice(); if (x[5]) { x[5] = Object.assign({}, x[5]); delete x[5].quick; } return x; }); const ways = P.solve(d).ways; return ways.length ? ways.filter(o => P.judge(it, o).right).length / ways.length : 0; },
  /* every habit that is practised is held against the record; the one that explains most rounds is believed, and the best two signs against it are played */
  rival: (TR, it) => {
    const P = TR.places.rival, M = P.M, T = list(it.data)[0], known = ['parrot', 'moth', 'general', 'mule', 'fan', 'gentleman', 'cat', 'bear', 'clockmaker', 'elephant', 'banker'], R = { y: T.y, r: T.r, s: it.data.s || [] }, n = T.r.length, hits = h => range(n).filter(t => M.next(h, R, t) === T.r[t]).length;
    const top = Math.max(...known.map(c => hits(M.BOOK[c].h))), play = h => { let b = [-9, null]; for (let a = 0; a < 3; a++) for (let c = 0; c < 3; c++) { const r1 = M.next(h, R, n), Q = { y: T.y.concat(a), r: T.r.concat(r1), s: R.s }, r2 = M.next(h, Q, n + 1), v = M.won(a, r1) + M.won(c, r2); if (v > b[0]) b = [v, [[a, c]]]; } return b[1]; }, l = known.filter(c => hits(M.BOOK[c].h) === top).map(c => P.judge(it, play(M.BOOK[c].h)).right ? 1 : 0); return l.reduce((a, b) => a + b, 0) / l.length;
  }
};
/* counted: one tile that isn't an arrow, and no two arrows may point at the same one · so many frames, every one with a tile and no two alike, would take more tiles than there are */
SOLVE['unspoken/facing'] = (TR, it) => { const t = it.data.t; return t.filter(x => x[0] === '^').length > t.filter(x => x[0] !== '^').length ? 0 : 1; }; SOLVE['unspoken/empty'] = (TR, it) => { const k = it.data.f.length; return k * (k + 1) / 2 > it.data.t.length ? 0 : 1; };
/* the pen without the new card: every row of the others with up to five places */
SOLVE['order.drawing/mirror'] = (TR, it) => { const P = TR.places['order.drawing'], L = [...it.data.tray].filter(c => 'shrlg'.includes(c)).concat('2', '3', '4', '5', '6'), most = Math.min(5, it.data.max); let found = 0; const go = row => { if (found) return; if (row && !/\d$/.test(row) && P.judge(it, row).right) { found = 1; return; } if (row.length < most) for (const c of L) if (!(/\d$/.test(row) && /\d/.test(c)) && !(/r$/.test(row) && c === 'l') && !(/l$/.test(row) && c === 'r')) go(row + c); }; go(''); return found; };
SOLVE['order.drawing/ink'] = (TR, it) => it.data.lines.some(l => l.endsWith('i')) ? 0 : 1;
SOLVE['roles.networks/looks'] = SOLVE['roles.networks/thicklines']; for (const k of ['opens', 'rest', 'sharp']) SOLVE['hands/' + k] = SOLVE.hands; for (const k of ['delay', 'turns', 'tally']) SOLVE['rival/' + k] = SOLVE.rival;
/** Plain habits that see nothing of what is new, but may be right all the same. Hands: the machines first, the longest run before the others, then the hand jobs from the shortest to the longest, or from the longest to the shortest, or as the cards lie. → [name, right?] … */
export const habits = (TR, it, key) => {
  if (!key.startsWith('hands/')) return []; const d = it.data, all = d.j.map((_, i) => i), run = all.filter(i => d.j[i][3] >= 0).sort((a, b) => d.j[b][2] - d.j[a][2]), own = all.filter(i => d.j[i][3] < 0), by = s => own.slice().sort((a, b) => s * (d.j[a][1] - d.j[b][1])), after = o => { const out = [], put = i => { if (out.includes(i)) return; d.j[i][4].forEach(put); out.push(i); }; o.forEach(put); return out; };
  return [['machines, then the shortest hand job', run.concat(by(1))], ['machines, then the longest hand job', run.concat(by(-1))], ['machines, then as the cards lie', run.concat(own)]].map(([n, o]) => [n, TR.places.hands.judge(it, after(o)).right]);
};
/** The sentences of the guided puzzle right before each idea, as somebody has read them last. They explain a sign and never what it is good for: whoever changes one reads all of it again and writes the new mark here. */
export const READ = { 'switch/mirror': '1gqdo16', 'switch/oneof': '18thf9b', 'hands/opens': '1eu0v84', 'hands/rest': '1jitodg', 'hands/sharp': '1fyuq6k', 'order.drawing/mirror': 'fkt6p1', 'order.drawing/ink': 'mqope6', 'order.drawing/honeycomb': 'jn4d4m' };
export const solves = (TR, it, key) => SOLVE[key] ? SOLVE[key](TR, it) : null;
