/* The ideas of Last move. Each one is a sentence that says what there is to find; the games stand in js/places/last.js.
   Every position is solved completely. From level 7 on "No move wins" can be said, and in one puzzle of four it is true. */
(function () {
  'use strict';
  const TR = globalThis.TR, P = TR.places.last, G = P.games, num = P.num, all = P.all;
  const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);

  /* Turns a position into a puzzle, or null. o: { none, max: how many first moves may win, few: at least so many moves, at: how long the right game may be, pick(wins) → list, why, good, trap } */
  function part(r, level, d, s, o) {
    const g = G[d.g], m = all(d, s), wins = m.filter(x => x.win); let good = wins;
    if (m.length < (o.few || 4) || m.some(x => x.short > 6)) return null;
    if (o.none ? wins.length : !wins.length || wins.length > (o.max || 1)) return null;
    if (o.at && !o.none && wins.some(x => x.len < o.at[0] || x.len > o.at[1])) return null;
    if (o.pick && !o.none) { good = wins.filter(x => o.pick(x)); if (good.length !== wins.length) return null; }
    const big = (o.trap || g.big(d, s)), bad = big.filter(id => !wins.some(w => w.id === id));
    if (!bad.length || (!o.none && wins.some(w => w.id === big[0]) && r.chance(0.85))) return null;      // the hurried move is mostly wrong
    const a = o.none ? null : good[0], v = x => typeof x === 'function' ? x(a) : x;
    return { ask: level >= 7 ? 'Your move. Which one wins, if there is one?' : 'Your move. Which one wins?', answer: a ? a.id : 'none', trap: { move: 'fits', answer: bad[0] }, d: TR.clamp(0.2 + 0.1 * (a ? a.len : 5) + 0.02 * m.length, 0, 1), law: o.law ? { without: bad[0] } : null, data: { g: d.g, d, s, none: level >= 7, why: a ? v(o.why) : o.whyNone, good: a ? v(o.good) : '' } };
  }
  /* Tries a few positions with the same wish ("a move wins" or "none does"), so that the shares stay as wished. */
  const search = (r, level, n, f) => { const none = level >= 7 && r.chance(0.25); for (let i = 0; i < n; i++) { const p = f(none); if (p) return p; } return null; };

  /* ---------- planks ---------- */
  /** One plank and single fields around it, none of them beside another: that plank ends the game. */
  function star(r, long, more) {
    const w = 6, h = 4, up = r.chance(0.35), x = r.range(up ? 1 : 0, up ? 4 : w - long), y = r.range(up ? 0 : 1, up ? h - long : 2), mid = range(0, long - 1).map(i => up ? (y + i) * w + x : y * w + x + i), beside = c => [c - w, c + w, ...(c % w ? [c - 1] : []), ...(c % w < w - 1 ? [c + 1] : [])].filter(k => k >= 0 && k < w * h), one = [];
    for (const c of r.shuffle([...new Set(mid.flatMap(beside))].filter(k => !mid.includes(k)))) if (one.length < more && !one.some(k => beside(k).includes(c))) one.push(c);
    if (one.length < 3) return null;
    for (const c of r.sample(range(0, w * h - 1), r.range(0, 4))) if (!mid.concat(one).some(k => k === c || beside(k).includes(c))) one.push(c);
    const on = mid.concat(one), X = on.map(c => c % w), Y = on.map(c => Math.floor(c / w)), x0 = Math.min(...X), y0 = Math.min(...Y), W = Math.max(...X) - x0 + 1, H = Math.max(...Y) - y0 + 1, has = new Set(on.map(c => (Math.floor(c / w) - y0) * W + c % w - x0));
    return { g: 'planks', w: W, h: H, hole: range(0, W * H - 1).filter(c => !has.has(c)), n: [2] };
  }
  const joined = d => { const all = range(0, d.w * d.h - 1).filter(c => !d.hole.includes(c)), seen = new Set([all[0]]), go = [all[0]]; while (go.length) { const c = go.pop(); for (const k of [c - d.w, c + d.w, ...(c % d.w ? [c - 1] : []), ...(c % d.w < d.w - 1 ? [c + 1] : [])]) if (all.includes(k) && !seen.has(k)) { seen.add(k); go.push(k); } } return seen.size === all.length; };
  const LAST = 'This plank leaves only gaps that are too small, so the Rival has no place to lay one.';

  /* ---------- maps of arrows ---------- */
  const NAMES = ['S', 'A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'K', 'L'];
  /** Points in rows, arrows only downwards or to a neighbour in the same row; no arrow may cross another or run over a point. */
  function map(r, rows, extra) {
    const p = [], of = [], step = Math.min(62, 214 / (rows.length - 1)); rows.forEach((n, y) => { for (let i = 0; i < n; i++) { p.push([Math.round(n === 1 ? 128 + r.range(-20, 20) : 26 + (204 / (n - 1)) * i + (n < 4 ? r.range(-7, 7) : 0)), Math.round(24 + y * step + (y && n > 1 ? r.range(-5, 5) : 0))]); of.push(y); } });
    const a = p.map(() => []), used = [], side = (A, B, C) => (B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0]);
    const near = (A, B, C) => { const t = TR.clamp(((C[0] - A[0]) * (B[0] - A[0]) + (C[1] - A[1]) * (B[1] - A[1])) / ((B[0] - A[0]) ** 2 + (B[1] - A[1]) ** 2), 0, 1); const x = A[0] + t * (B[0] - A[0]) - C[0], y = A[1] + t * (B[1] - A[1]) - C[1]; return x * x + y * y < 441; };
    const fine = (i, j) => !p.some((c, k) => k !== i && k !== j && near(p[i], p[j], c)) && !used.some(([x, y]) => x !== i && x !== j && y !== i && y !== j && side(p[i], p[j], p[x]) * side(p[i], p[j], p[y]) < 0 && side(p[x], p[y], p[i]) * side(p[x], p[y], p[j]) < 0);
    const put = (i, j) => { if (a[i].includes(j) || a[j].includes(i) || !fine(i, j)) return false; a[i].push(j); used.push([i, j]); return true; };
    const first = of.lastIndexOf(0); for (let j = first + 1; of[j] === 1; j++) if (!put(0, j)) return null;
    for (let j = 1; j < p.length; j++) if (of[j] > 1) { const up = r.shuffle(range(1, p.length - 1).filter(i => of[i] === of[j] - 1)); if (!up.some(i => put(i, j))) return null; }
    for (let k = 0; k < extra; k++) { const i = r.range(1, p.length - 1), l = r.shuffle(range(1, p.length - 1).filter(j => of[j] === of[i] + 1 || of[j] === of[i] + 2 || (of[j] === of[i] && Math.abs(j - i) === 1))); if (l.length) put(i, l[0]); }
    a.forEach(l => l.sort((x, y) => x - y));
    return { g: 'track', p, a, name: NAMES.slice(0, p.length) };
  }
  const START = { at: 0, way: [0] };

  const rowsOf = (q, r, lose) => ({ d: { g: 'rows', r: r.length, x: r.map(n => q.range(0, 7 - n)), ...(lose ? { lose: 1 } : {}) }, s: { r, o: r.map(() => []), t: 0 } });
  const EVEN = 'Leave two equal rows. Whatever the Rival takes from one, you take from the other, and the last stone is yours.';

  P.ideas = [
    { id: 'gap', lv: [1, 2], say: 'Lay the plank so that only gaps are left that are too small.', draw: (r, level) => search(r, level, 40, () => {
      const d = star(r, level === 1 ? 2 : r.range(2, 3), r.range(level === 1 ? 4 : 3, 6)); if (!d) return null; d.n = level === 1 ? [2] : [2, 3];
      return part(r, level, d, { p: [] }, { few: level === 1 ? 5 : 6, max: 1, at: [1, 1], why: LAST, good: 'Nice. No gap is big enough now.' });
    }) },
    { id: 'stuck', lv: [1, 2], say: 'A dead end is bad for whoever stands before it, and good for you to step on.', draw: (r, level) => search(r, level, 40, () => {
      const d = map(r, level === 1 ? [1, 4, 3, 1] : [1, 5, 4, 1], level === 1 ? 2 : 2); if (!d) return null;
      return part(r, level, d, START, { few: 4, max: 1, at: [1, 1], why: 'No arrow leads out of there, so it is the Rival who can’t move.', good: 'A dead end, and the Rival has to move.' });
    }) },
    { id: 'bridge', lv: [3, 6], say: 'Do not step beside a dead end: the Rival takes it.', draw: (r, level) => search(r, level, 60, () => {
      const d = map(r, r.pick(level < 5 ? [[1, 4, 2, 2], [1, 4, 3, 1], [1, 4, 3, 2], [1, 4, 2, 1]] : [[1, 5, 3, 2, 1], [1, 4, 4, 2, 1], [1, 4, 3, 3, 1], [1, 5, 4, 2]]), level < 5 ? r.range(2, 4) : r.range(4, 7)); if (!d || d.a[0].some(i => !d.a[i].length)) return null;
      return part(r, level, d, START, { few: 4, max: 1, at: level < 5 ? [3, 3] : [3, 5], why: x => x.len === 3 ? 'Wherever the Rival goes from there, an arrow leads you to a dead end. Every other first step gives the dead end away.' : 'Look back from the dead ends: from there every step of the Rival opens a good one for you.', good: 'From there, every step of the Rival helps you.' });
    }) },
    { id: 'flag', lv: [3, 6], say: 'Leave one field more than anybody can walk.', draw: (r, level) => search(r, level, 60, () => {
      const max = level < 5 ? r.range(4, 6) : level === 5 ? r.range(4, 5) : r.range(4, 6), far = level === 5 ? 2 : 1, dist = level === 6 ? r.range(max + 2, 13) : far * (max + 1) + r.range(1, max - 1), before = r.range(0, Math.min(6, 17 - dist)), n = before + dist + 1;
      const hole = level === 6 ? r.sample(range(before + 1, n - 2), r.range(2, 3)).sort((a, b) => a - b) : [], d = { g: 'path', n, max, hole, turn: r.int(4) };
      if (hole.length && all(d, { at: before, way: [before] }).some(x => x.win && n - 1 - x.s.at === max + 1)) return null;
      return part(r, level, d, { at: before, way: [before] }, { few: level === 6 ? 3 : 4, max: 1, at: [3, 5], why: x => { const left = n - 1 - x.s.at; return level === 6 ? `Leave ${num(left)}. The holes stop the Rival, and from every field that is left you get to the flag.` : far === 2 ? `Leave ${num(left)}, then ${num(max + 1)}: nobody can walk ${num(max + 1)}, but together you two always can.` : `Leave ${num(left)}. The Rival can walk only ${num(max)}, and after any step the flag is in your reach.`; }, good: x => `${P.many(n - 1 - x.s.at, 'field').replace(/^./, c => c.toUpperCase())} left, and the Rival can’t get there.` });
    }) },
    { id: 'even', lv: [5, 6], say: 'After each of your moves both rows are equal.', law: { id: 'never', holds: [1, 0, 0, 0], breaks: { 1: 'The stones get fewer here.', 2: 'Nothing swaps places here.', 3: 'Nothing is split here. Stones are taken away.' } }, draw: (r, level) => search(r, level, 20, () => {
      const lo = r.range(level === 5 ? 2 : 4, level === 5 ? 5 : 6), hi = r.range(lo + 1, level === 5 ? 6 : 7), four = level === 6 && r.chance(0.6), k = r.range(1, 3), { d, s } = rowsOf(r, four ? r.shuffle([lo, hi, k, k]) : r.chance(0.5) ? [lo, hi] : [hi, lo]); if (four && lo === k) return null;
      return part(r, level, d, s, { few: 6, max: 1, why: four ? 'Leave every row with an equal partner. Whatever the Rival takes from one, you take from its partner, and the last stone is yours.' : EVEN, good: four ? 'Equal pairs. Now you copy the Rival.' : 'Equal rows. Now you copy the Rival.', law: true });
    }) },
    { id: 'lanes', lv: [5, 8], say: 'Where the walkers stand does not matter, only the gaps between them.', draw: (r, level) => search(r, level, 60, none => {
      const n = level < 7 ? 2 : r.range(2, 3), same = r.range(1, 5), shut = r.chance(level < 7 ? 0.35 : 0.2), gaps = none ? [same, same] : n === 2 ? [same, r.range(1, 5)] : [same, same, r.range(1, 5)], g = r.shuffle(shut && gaps.length < 3 ? gaps.concat(0) : gaps), a = g.map(x => r.range(0, 5 - x)), s = { a, b: a.map((x, i) => x + g[i] + 1), t: 0 };
      if (a.every(x => x === a[0]) && gaps.length === 2 && !none) return null;
      return part(r, level, { g: 'walkers', r: g.length }, s, { none, few: 4, max: 1, why: gaps.length === 3 ? 'Close the odd gap. Two equal ones stay, and whatever the Rival walks in one, you walk in the other.' : 'Only the gaps count. Leave two equal ones: whatever the Rival walks in one lane, you walk in the other.', whyNone: 'Both gaps are equal already. Whatever you walk in one lane, the Rival walks in the other.', good: 'Two equal gaps. Now you can always answer.' });
    }) },
    { id: 'burnt', lv: [7, 8], say: 'Leave the burnt square in the middle.', draw: (r, level) => search(r, level, 80, none => {
      const h = level === 7 ? r.pick([1, 2, 3]) : r.range(2, 5), w = h === 1 ? r.range(5, 7) : r.range(3, 6), bx = r.range(0, w - 1), by = r.range(0, h - 1), s = { x: 0, X: w - 1, y: 0, Y: h - 1, bx, by, eat: [], t: 0 }, d = { g: 'bar', w, h };
      const calm = p => p[0] === p[1] && p[2] === p[3]; if (none && !calm(G.bar.parts(s))) return null;
      if (!none && Math.min(bx, w - 1 - bx) === 0 && h === 1) return null;
      return part(r, level, d, s, { none, few: 4, max: 1, pick: x => calm(G.bar.parts(x.s)), why: 'Leave the burnt square in the middle. Whatever the Rival breaks off, you break off the same on the other side.', whyNone: 'The burnt square is in the middle already. Whatever you break off, the Rival breaks off on the other side.', good: 'In the middle. Now you copy the Rival.' });
    }) },
    { id: 'gate', lv: [7, 8], say: 'Close the gate that makes both sides the same.', draw: (r, level) => search(r, level, 120, none => {
      const n = r.range(8, 12), d = { g: 'gates', n, shut: [] }, c = []; let F = range(0, n - 1); for (let k = r.range(1, level === 7 ? 2 : 3); k > 0 && F.length; k--) { c.push([r.pick(F), 0]); F = G.gates.free(d, { c }); } d.shut = c.map(x => x[0]).sort((a, b) => a - b);
      const s = { c, t: 0 }, twin = l => !l.length || (l.length === 2 && l[0] === l[1]); if (none && (!twin(G.gates.runs(d, s)) || F.length < 4)) return null;
      return part(r, level, d, s, { none, few: 4, max: 2, pick: x => twin(G.gates.runs(d, x.s)), why: x => G.gates.runs(d, x.s).length ? 'Make both sides the same. Whatever the Rival closes on one side, you close on the other.' : 'After this one, every open gate stands beside a closed one. The Rival has nothing to close.', whyNone: 'Both sides are the same already. Whatever you close on one side, the Rival closes on the other.', good: x => G.gates.runs(d, x.s).length ? 'Both sides are the same. Now you copy the Rival.' : 'No gate is left for the Rival.' });
    }) },
    { id: 'middle', lv: [8, 10], say: 'Take the middle, then copy the Rival on the other side.', draw: (r, level) => search(r, level, 60, none => {
      const [w, h] = r.pick(none ? [[4, 2], [4, 4], [3, 3], [5, 3], [6, 2]] : [[4, 3], [6, 3], [6, 3], [6, 1], [2, 5], [4, 5], [6, 3]]), size = w * h, half = range(0, Math.floor(size / 2) - 1), mid = none ? [] : w % 2 ? [size / 2 - w / 2] : [size / 2 - 1], cut = r.sample(half.filter(c => !mid.includes(c)), Math.max(0, Math.ceil((size - r.range(8, 12)) / 2)));
      const d = { g: 'planks', w, h, n: [2], hole: cut.concat(cut.map(c => size - 1 - c)).concat(size % 2 ? [(size - 1) / 2] : []).sort((a, b) => a - b) }; if (!joined(d) && r.chance(0.8)) return null;
      const m = [size / 2 - 1, size / 2].join('.');
      return part(r, level, d, { p: [] }, { none, few: 6, max: 1, pick: x => x.id === m || w % 2, why: 'Take the middle. From then on you copy every plank of the Rival on the other side.', whyNone: 'This floor has no middle place for a plank. So the Rival copies every plank of yours on the other side.', good: 'The middle is yours. Now you copy the Rival.' });
    }) },
    { id: 'slant', lv: [9, 10], say: 'Leave the crate as far from one wall as from the other.', draw: (r, level) => search(r, level, 60, none => {
      const w = r.range(5, 6), h = r.range(4, 6), hole = level === 9 ? [] : r.sample(range(1, w * h - 2), r.range(2, 4)).sort((a, b) => a - b), d = { g: 'crate', w, h, hole, turn: r.int(4) }, x = r.range(2, w - 1), y = none && level === 9 ? x : r.range(2, h - 1), s = { x, y, way: [[x, y]] };
      if (y >= h || hole.includes(y * w + x)) return null; const o = { none, few: 4, max: 1 };
      if (level === 9) return part(r, level, d, s, Object.assign(o, { why: 'Leave it as far from one wall of the corner as from the other. Every push of the Rival breaks that, and you mend it.', whyNone: 'It is as far from one wall of the corner as from the other. You must break that, and the Rival mends it.', good: 'Equal ways to both walls. The Rival must break that.' }));
      const p = part(r, level, d, s, Object.assign(o, { why: 'Look back from the corner: from this field, every push of the Rival lets you reach the next good one.', whyNone: 'Look back from the corner: wherever you push it, the Rival has a push that wins.', good: 'From there, every push of the Rival helps you.' }));
      return p && (none ? x !== y : p.answer.split('.')[0] !== p.answer.split('.')[1]) ? p : null;       // the walls must matter
    }) },
    { id: 'bite', lv: [9, 10], say: 'Leave as many bricks above the red one as beside it.', draw: (r, level) => search(r, level, 80, none => {
      const w = r.range(3, 5), h = r.range(3, 5), c = []; let top = r.range(3, h); for (let i = 0; i < w; i++) { c.push(top); top = level === 9 && r.chance(0.6) ? top : r.range(1, top); }
      const arms = l => l[0] - 1 === l.slice(1).filter(Boolean).length && l.slice(1).every(x => x < 2), steps = l => l[0] - 1 === l[1] && !l[2]; if (none) { const k = r.range(3, Math.min(w, h)); c.length = 0; for (let i = 0; i < w; i++) c.push(i ? i < k ? 1 : 0 : k); }
      const d = { g: 'wall', w, h }, s = { c, fall: [], t: 0 };
      return part(r, level, d, s, { none, few: 4, max: 1, pick: x => level === 9 ? arms(x.s.c) : arms(x.s.c) || steps(x.s.c), why: x => arms(x.s.c) ? 'Leave as many above the red one as beside it. What the Rival takes from one arm, you take from the other.' : 'Leave two columns, the first one brick higher. The Rival breaks that, and you mend it every time.', whyNone: 'There are as many above the red one as beside it. Whatever you take, the Rival takes the same from the other arm.', good: x => arms(x.s.c) ? 'As many above as beside. Now you copy the Rival.' : 'One step down. The Rival must break that.' });
    }) },
    { id: 'ones', lv: [11, 12], say: 'Now the last stone is bad: leave an odd number of single ones.', draw: (r, level) => search(r, level, 60, none => {
      const k = r.range(1, 3), l = level === 11 ? Array(k).fill(1).concat(r.range(2, 6)) : r.pick([[r.range(2, 6), r.range(2, 6)], [1, 1, r.range(2, 5), r.range(2, 5)], [1, r.range(2, 5), 1, 1]]), rows = none ? r.pick([[1, 1, 1], [3, 3], [4, 4], [2, 2, 1, 1], [5, 5], [2, 2]].slice(1)) : r.shuffle(l), { d, s } = rowsOf(r, rows, true);
      const plain = none ? [] : all({ g: 'rows', r: rows.length }, s).filter(x => x.win).map(x => x.id), single = x => x.s.r.every(n => n < 2);
      const n = TR.sum(rows), first = plain.filter(id => !all(d, s).some(x => x.win && x.id === id));
      return part(r, level, d, s, { none, few: 4, max: 1, trap: first.length ? first.concat(G.rows.big(d, s)) : undefined, pick: x => single(x) || G.rows.leaves(d, x.s.r) === 'equal rows', why: x => single(x) ? (TR.sum(x.s.r) === 1 ? 'Leave one single stone. The Rival has to take it, and here the last stone loses.' : 'Leave an odd number of single stones. You take turns, and the last one is the Rival’s.') : 'Leave equal rows and keep them equal, until you can leave the Rival one single stone.', whyNone: 'The rows are equal. Whatever you take, the Rival can leave equal rows or an odd number of single stones.', good: x => single(x) ? 'Only single stones, and an odd number of them.' : 'Equal rows. The last stone will be the Rival’s.' });
    }) },
    { id: 'third', lv: [11, 12], say: 'Leave only places that help the other one.', draw: (r, level) => search(r, level, 80, none => {
      const rows = level === 11 ? r.pick([[7], [6, 3], [7, 3], [5, 4], [6, 4], [3, 7], [4, 6]]) : r.pick([[7, 4], [6, 5], [7, 5], [7, 3, 3], [5, 5], [3, 6, 4], [5, 7]]), d = { g: 'shelves', r: rows, set: 0 }, spots = rows.flatMap((n, i) => range(0, n - 1).map(j => [i, j, 0])), c = r.sample(spots, r.range(1, level === 11 ? 2 : 3)), s = { c, t: 0 }; d.set = c.length;
      if (all(d, s).some(x => x.len === 1)) return null;                                           // nobody can win at once
      const a = !none && all(d, s).find(x => x.win), deep = a && a.len > 3;
      return part(r, level, d, s, { none, few: 5, max: 1, at: level === 11 ? [3, 3] : [3, 5], why: deep ? 'Count the places where a cup helps nobody. Leave an even number of them, and the Rival is the first to run out.' : 'Now every free place helps you to complete three. The Rival has to use one of them.', whyNone: 'Count the places where a cup helps nobody: you run out of them first. Then the Rival completes three.', good: deep ? 'The Rival runs out of safe places first.' : 'No safe place is left for the Rival.' });
    }) },
    { id: 'gold', lv: [11, 12], say: 'Whoever uncovers the gold bead gives it away.', draw: (r, level) => search(r, level, 60, none => {
      const max = level === 11 ? 2 : 3, n = r.range(8, 12), gold = r.range(max, n - 1 - max), d = { g: 'chain', n, max, gold, tint: range(0, n - 1).map(() => r.int(2)) }, s = { l: 0, r: n - 1, take: [], t: 0 };
      const free = G.chain.key(d, s).split(',').map(x => x - max);                                 // beads that can go before somebody has to uncover it
      if (TR.sum(free) < (none ? 2 : 1) || TR.sum(free) > 6) return null;
      return part(r, level, d, s, { none, few: 4, max: 1, why: x => { const f = G.chain.key(d, x.s).split(',').map(q => q - max); return TR.sum(f) ? 'Whoever must uncover the gold one loses it. Leave as many spare beads on one side as on the other, then copy.' : 'Whoever must uncover the gold one loses it. After this, the Rival can’t take any without uncovering it.'; }, whyNone: 'Whoever must uncover the gold one loses it. The spare beads are the same on both sides, so the Rival copies you.', good: 'Now the Rival has to uncover the gold one first.' });
    }) }
  ];

  /* The first game against the Rival: a plank laid tidily at the end leaves the Rival a place, in the middle it leaves none. */
  P.script = { win: () => ({ level: 2, sister: 'gap', ask: 'Your move. Which one wins?', answer: '1.2.3', trap: { move: 'fits', answer: '0.1.2' }, data: { g: 'planks', d: { g: 'planks', w: 5, h: 1, hole: [], n: [2, 3] }, s: { p: [] }, none: false, why: LAST, good: 'Nice. No gap is big enough now.' } }) };
})();
