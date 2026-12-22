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
  /** A floor that looks the same upside down, grown from its middle: a place for one plank, or (none) a middle that no plank can take. */
  function twin(r, none, pairs) {
    const w = 6, h = 5, up = r.chance(0.4), kind = none ? r.pick(['hole', 'square']) : 'plank', X = kind === 'hole' ? 4 : 5, Y = kind === 'square' ? 3 : 4, on = new Set(), id = (x, y) => y * w + x;      // X, Y: a field and its partner add up to this
    const put = (x, y) => { if (x < 0 || y < 0 || x >= w || y >= h || X - x < 0 || Y - y < 0 || X - x >= w || Y - y >= h) return false; on.add(id(x, y)); on.add(id(X - x, Y - y)); return true; };
    if (kind === 'plank') put(2, 2); else if (kind === 'square') { put(2, 1); put(3, 1); } else { put(2, 1); if (r.chance(0.5)) put(1, 2); }
    for (let k = 0, t = 0; k < pairs && t < 60; t++) { const c = r.pick([...on]), [a, b] = r.pick([[1, 0], [-1, 0], [0, 1], [0, -1]]), x = c % w + a, y = Math.floor(c / w) + b; if (on.has(id(x, y)) || (kind === 'hole' && x === 2 && y === 2)) continue; if (put(x, y)) k++; }
    let f = [...on].map(c => [c % w, Math.floor(c / w)]); if (up) f = f.map(([x, y]) => [y, x]);
    const x0 = Math.min(...f.map(p => p[0])), y0 = Math.min(...f.map(p => p[1])), W = Math.max(...f.map(p => p[0])) - x0 + 1, H = Math.max(...f.map(p => p[1])) - y0 + 1, has = new Set(f.map(([x, y]) => (y - y0) * W + x - x0));
    return H > 5 ? null : { g: 'planks', w: W, h: H, n: [2], hole: range(0, W * H - 1).filter(c => !has.has(c)) };
  }
  /* Pieces of floor, as [across, down] of their fields: ONE takes exactly one plank, TWO exactly two however they are laid, OPEN one or two. */
  const ONE = [[[0, 0], [1, 0]], [[0, 0], [1, 0], [2, 0]], [[0, 0], [1, 0], [0, 1]], [[0, 0], [1, 0], [2, 0], [1, 1]], [[1, 0], [0, 1], [1, 1], [2, 1], [1, 2]]], TWO = [[[0, 0], [1, 0], [0, 1], [1, 1]], [[0, 0], [1, 0], [2, 0], [3, 0], [4, 0]]], OPEN = [[[0, 0], [1, 0], [2, 0], [3, 0]], [[0, 0], [1, 0], [2, 0], [2, 1]], [[0, 0], [1, 0], [1, 1], [2, 1]], [[0, 0], [0, 1], [1, 0], [2, 0]]];
  /** Puts these pieces on 7 × 5 fields so that no two touch. Null if there is no room. */
  function rooms(r, list) {
    const w = 7, h = 5, used = new Set(), room = [];
    for (const kind of list) {
      let c = r.pick(kind); if (r.chance(0.5)) c = c.map(([x, y]) => [y, x]); if (r.chance(0.5)) c = c.map(([x, y]) => [-x, y]); if (r.chance(0.5)) c = c.map(([x, y]) => [x, -y]);
      const X = Math.min(...c.map(p => p[0])), Y = Math.min(...c.map(p => p[1])), at = r.shuffle(range(0, w * h - 1)).map(k => c.map(([x, y]) => [x - X + k % w, y - Y + Math.floor(k / w)])).find(l => l.every(([x, y]) => x < w && y < h && ![[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => used.has((x + a) + '.' + (y + b)))));
      if (!at) return null; at.forEach(([x, y]) => used.add(x + '.' + y)); room.push(at);
    }
    const all = room.flat(), y0 = Math.min(...all.map(p => p[1])), x0 = Math.min(...all.map(p => p[0])), W = Math.max(...all.map(p => p[0])) - x0 + 1, H = Math.max(...all.map(p => p[1])) - y0 + 1, id = ([x, y]) => (y - y0) * W + x - x0, on = new Set(all.map(id));
    return { d: { g: 'planks', w: W, h: H, n: [2], rooms: 1, hole: range(0, W * H - 1).filter(c => !on.has(c)) }, room: room.map(l => l.map(id)) };
  }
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
  const START = { at: 0, way: [0] }, BACK = 'Look back from the dead ends: from there every step of the Rival opens a good one for you.';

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
      return part(r, level, d, START, { few: 4, max: 1, at: level < 5 ? [3, 3] : level === 5 ? [3, 5] : [5, 5], why: x => x.len === 3 ? 'Wherever the Rival goes from there, an arrow takes you to a dead end. Every other first step lets the Rival win.' : BACK, good: 'From there, every step of the Rival helps you.' });
    }) },
    { id: 'maze', lv: [7, 10], say: 'Look back from the dead ends, two rounds deep, and perhaps every first step is bad.', draw: (r, level) => search(r, level, 60, none => {
      const d = map(r, r.pick([[1, 5, 3, 2, 1], [1, 4, 4, 2, 1], [1, 4, 3, 3, 1], [1, 5, 4, 2]]), r.range(4, level < 9 ? 7 : 9)); if (!d || d.a[0].some(i => !d.a[i].length)) return null;
      return part(r, level, d, START, { none, few: 4, max: 1, at: [5, 6], why: BACK, whyNone: 'Look back from the dead ends: whichever step you take first, one of the arrows from there is a good one for the Rival.', good: 'From there, every step of the Rival helps you.' });
    }) },
    { id: 'flag', lv: [3, 6], say: 'Leave one field more than anybody can walk.', draw: (r, level) => search(r, level, 60, () => {
      const max = level === 5 ? r.range(3, 5) : r.range(3, 6), far = level === 5 ? 2 : 1, dist = level === 6 ? r.range(max + 2, 13) : far * (max + 1) + r.range(1, max - 1), before = r.range(0, Math.min(6, 17 - dist)), n = before + dist + 1, lost = n - 2 - max;
      const hole = level === 3 ? [] : r.sample(range(before + 1, n - 2), level === 6 ? r.range(2, 3) : r.range(1, 2)).sort((a, b) => a - b), d = { g: 'path', n, max, hole, turn: r.int(4) }, s = { at: before, way: [before] };
      if (hole.length > 1 && hole.some((h, i) => i && h - hole[i - 1] === 1 && max < 4)) return null;
      const m = all(d, s), plain = m.some(x => x.win && x.s.at === lost); if (level === 6 ? plain : level !== 5 && !plain) return null;                  // on level 6 the holes must matter
      if (level === 5 && !m.some(x => x.win && n - 1 - x.s.at === 2 * (max + 1) && !hole.includes(lost))) return null;
      const once = x => G.path.moves(d, x.s).every(y => n - 1 - y[1].at <= max);
      return part(r, level, d, s, { few: 3, max: 1, at: [3, 5], why: x => { const left = n - 1 - x.s.at; return level === 6 ? once(x) ? `Leave ${num(left)}. Because of the holes, wherever the Rival stops now, the flag is in your reach.` : `Leave ${num(left)}. Because of the holes, wherever the Rival stops, you reach the next good field, and then the flag.` : far === 2 ? `Leave ${num(left)}, then ${num(max + 1)}: nobody can walk ${num(max + 1)}, but together you two always can.` : `Leave ${num(left)}. The Rival can walk only ${num(max)}, and after any step the flag is in your reach.`; }, good: x => `${P.many(n - 1 - x.s.at, 'field').replace(/^./, c => c.toUpperCase())} left, and the Rival can’t get there.` });
    }) },
    { id: 'wait', lv: [7, 9], say: 'While the token lies there, the good field is one step further away.', draw: (r, level) => search(r, level, 80, none => {
      const max = r.range(3, 6), good = max + 2, dist = none ? good : r.chance(0.3) ? max + 1 : r.range(max + 3, Math.min(2 * max + 1, 13)), before = r.range(0, Math.min(6, 17 - dist)), n = before + dist + 1, d = { g: 'path', n, max, wait: 1, hole: [], turn: r.int(4) }, s = { at: before, way: [before], token: 1 };
      d.hole = level === 7 ? [] : r.sample(range(before + 1, n - 2).filter(c => n - 1 - c !== good && n - 1 - c !== max + 1), r.range(0, 2)).sort((a, b) => a - b);
      return part(r, level, d, s, { none, few: 4, max: 1, at: [3, 6], pick: x => n - 1 - x.s.at === (x.s.token ? good : max + 1), why: x => x.s.token ? `Leave ${num(good)}. If the Rival takes the token, you leave ${num(max + 1)}. If it walks, you take the token or reach the flag.` : `Take the token. Now ${num(max + 1)} fields are left, nobody can walk that far, and nobody can wait any more.`, whyNone: `${num(good).replace(/^./, c => c.toUpperCase())} fields and a token: if you walk, the Rival takes the token or the flag. If you take it, the Rival leaves ${num(max + 1)}.`, good: x => x.s.token ? `${num(good).replace(/^./, c => c.toUpperCase())} left, and the token helps the Rival no more.` : `${num(max + 1).replace(/^./, c => c.toUpperCase())} left, and no token to hide behind.` });
    }) },
    { id: 'even', lv: [5, 6], say: 'After each of your moves both rows are equal.', law: { id: 'never', holds: [1, 0, 0, 0], breaks: { 1: 'The stones get fewer here.', 2: 'Nothing swaps places here.', 3: 'Nothing is split here. Stones are taken away.' } }, draw: (r, level) => search(r, level, 20, () => {
      const a = r.range(1, 7), b = r.range(1, 7), k = r.range(1, 5), kind = r.pick(level === 5 ? [2, 3, 3] : [3, 4, 4]); if (a === b || (kind === 4 && (a === k || b === k)) || (kind === 2 && Math.min(a, b) < 2)) return null;
      const { d, s } = rowsOf(r, r.shuffle(kind === 2 ? [a, b] : kind === 3 ? [a, a, b] : [a, b, k, k]));
      return part(r, level, d, s, { few: 5, max: 1, why: kind === 4 ? 'Leave every row with an equal partner. Whatever the Rival takes from one, you take from its partner, and the last stone is yours.' : kind === 3 ? 'Take the odd row away. Two equal ones stay, and whatever the Rival takes from one, you take from the other.' : EVEN, good: kind === 4 ? 'Equal pairs. Now you copy the Rival.' : 'Equal rows. Now you copy the Rival.', law: true });
    }) },
    { id: 'lanes', lv: [5, 8], say: 'Where the walkers stand does not matter, only the gaps between them.', draw: (r, level) => search(r, level, 60, none => {
      const n = level < 7 ? 2 : r.range(2, 3), same = r.range(1, 5), shut = r.chance(level < 7 ? 0.35 : 0.2), gaps = none ? [same, same] : n === 2 ? [same, r.range(1, 5)] : [same, same, r.range(1, 5)], g = r.shuffle(shut && gaps.length < 3 ? gaps.concat(0) : gaps), a = g.map(x => r.range(0, 5 - x)), s = { a, b: a.map((x, i) => x + g[i] + 1), t: 0 };
      if (a.every(x => x === a[0]) && gaps.length === 2 && !none) return null;
      return part(r, level, { g: 'walkers', r: g.length }, s, { none, few: 4, max: 1, why: gaps.length === 3 ? 'Close the odd gap. Two equal ones stay, and whatever the Rival walks in one, you walk in the other.' : 'Only the gaps count. Leave two equal ones: whatever the Rival walks in one lane, you walk in the other.', whyNone: 'Both gaps are equal already. Whatever you walk in one lane, the Rival walks in the other.', good: 'Two equal gaps. Now you can always answer.' });
    }) },
    { id: 'both', lv: [7, 9], say: 'Where you may take from both rows, equal rows are the worst you can leave.', draw: (r, level) => search(r, level, 40, none => {
      const [a, b] = none ? r.pick(level === 7 ? [[1, 2], [3, 5]] : [[3, 5], [4, 7], [1, 2]]) : [r.range(1, 7), r.range(1, 7)]; if (a === b) return null;
      const { d, s } = rowsOf(r, r.chance(0.5) ? [a, b] : [b, a]); d.both = 1; const low = x => Math.min(...x.s.r), pair = [Math.min(a, b), Math.max(a, b)].map(num).join(' and ');
      return part(r, level, d, s, { none, few: 4, max: 2, at: [3, 6], pick: x => low(x) === 1 || (low(x) === 3 && level > 7), why: x => low(x) === 1 ? 'Leave one and two. Whatever the Rival takes then, you can take all the rest.' : 'Leave three and five. From there, whatever the Rival takes, you can leave one and two, or take all the rest.', whyNone: a === 1 ? 'One and two: whatever you take, the Rival can take all the rest.' : `${pair.replace(/^./, c => c.toUpperCase())}: whatever you take, the Rival can leave one of the bad pairs for you, or take all the rest.`, good: x => low(x) === 1 ? 'One and two. The rest will be yours.' : 'Three and five. The Rival can’t win from there.' });
    }) },
    { id: 'rooms', lv: [7, 9], say: 'Count the planks that still fit. One room takes one or two, and it decides.', draw: (r, level) => search(r, level, 60, none => {
      const kinds = level === 7 ? r.pick([[OPEN, ONE, ONE], [OPEN, ONE], [OPEN, ONE, ONE, ONE], [OPEN, TWO]]) : r.pick([[OPEN, ONE, ONE, ONE], [OPEN, TWO, ONE], [OPEN, ONE, ONE], [OPEN, TWO, TWO], [OPEN, ONE, ONE, TWO]]), list = none ? r.pick([[ONE, ONE, ONE, ONE], [TWO, ONE, ONE], [TWO, TWO], [ONE, ONE, ONE, ONE]]) : kinds, x = rooms(r, r.shuffle(list)); if (!x) return null;
      const rest = TR.sum(list.map(k => k === ONE ? 1 : k === TWO ? 2 : 0)), four = x.room.find(l => l.length === 4 && list.includes(OPEN) && G.planks.spots(x.d).filter(p => p.every(c => l.includes(c))).length === 3), full = c => G.planks.moves(x.d, c.s).every(m => !m[0].split('.').some(k => four.includes(+k)));
      if (!none && !four) return null;
      return part(r, level, x.d, { p: [] }, { none, few: 4, max: 2, at: [1, 6], pick: c => c.id.split('.').every(k => four.includes(+k)) && (rest % 2 ? !full(c) : full(c)), why: c => full(c) ? `${num(rest).replace(/^./, k => k.toUpperCase())} planks fit in the other rooms. Leave no space for another one here: ${num(rest)} is even, so the last one is yours.` : `${num(rest).replace(/^./, k => k.toUpperCase())} ${rest === 1 ? 'plank fits' : 'planks fit'} in the other rooms. Leave space for one more here: that makes ${num(rest + 1)}, so the last one is yours.`, whyNone: `However they are laid, exactly ${num(rest)} planks fit in these rooms. That is an even number, so the last one is the Rival’s.`, good: 'An even number still fits. The last one is yours.' });
    }) },
    { id: 'middle', lv: [8, 10], say: 'Take the middle, then copy the Rival on the other side.', draw: (r, level) => search(r, level, 80, none => {
      const d = twin(r, none, r.range(4, 5)); if (!d) return null;
      const size = d.w * d.h, m = [[size / 2 - 1, size / 2], [(size - d.w) / 2, (size + d.w) / 2]].map(l => l.map(Math.floor).join('.'));
      return part(r, level, d, { p: [] }, { none, few: 6, max: 1, pick: x => m.includes(x.id), why: 'Take the middle. From then on you copy every plank of the Rival on the other side.', whyNone: 'This floor has no middle place for a plank. So the Rival copies every plank of yours on the other side.', good: 'The middle is yours. Now you copy the Rival.' });
    }) },
    { id: 'slant', lv: [10, 10], say: 'Look back from the corner, round the walls.', draw: (r, level) => search(r, level, 200, none => {
      const w = r.range(5, 6), h = r.range(4, 6), hole = r.sample(range(1, w * h - 2), r.range(2, 4)).sort((a, b) => a - b), d = { g: 'crate', w, h, hole, turn: r.int(4) }, x = r.range(2, w - 1), y = r.range(2, h - 1), s = { x, y, way: [[x, y]] };
      if (hole.includes(y * w + x)) return null;
      const p = part(r, level, d, s, { none, few: 4, max: 1, why: q => G.crate.moves(d, q.s).length ? 'Look back from the corner: from this field, every push of the Rival lets you reach the next good one.' : 'From this field the Rival can’t push at all, because of the walls. And who can’t push loses.', whyNone: 'Look back from the corner: wherever you push it, the Rival has a push that wins.', good: 'From there, every push of the Rival helps you.' });
      return p && (none ? x !== y : p.answer.split('.')[0] !== p.answer.split('.')[1]) ? p : null;       // the walls must matter
    }) },
    { id: 'bite', lv: [10, 10], say: 'Leave two columns, the first one brick higher.', draw: (r, level) => search(r, level, 160, none => {
      const kind = r.chance(0.3), w = r.range(3, 5), h = r.range(3, 5), c = []; let top = r.range(3, h); for (let i = 0; i < w; i++) { c.push(top); top = r.range(kind || i ? 1 : 2, top); if (!kind && i > 0 && r.chance(0.15)) top = 0; }
      const arms = l => l[0] - 1 === l.slice(1).filter(Boolean).length && l.slice(1).every(x => x < 2), steps = l => l[0] - 1 === l[1] && !l[2]; if (none) { const k = r.range(3, h); c.fill(0); if (kind) for (let i = 0; i < Math.min(k, w); i++) c[i] = i ? 1 : Math.min(k, w); else { c[0] = k; c[1] = k - 1; } }
      const d = { g: 'wall', w, h }, s = { c, fall: [], t: 0 };
      return part(r, level, d, s, { none, few: 4, max: 1, pick: x => kind ? arms(x.s.c) : steps(x.s.c), why: x => steps(x.s.c) ? 'Leave two columns, the first one brick higher. The Rival breaks that, and you mend it every time.' : 'Leave as many above the red one as beside it. What the Rival takes from one arm, you take from the other.', whyNone: kind ? 'There are as many above the red one as beside it. Whatever you take, the Rival takes the same from the other arm.' : 'Two columns, the first one brick higher. Whatever you take breaks that, and the Rival mends it.', good: x => steps(x.s.c) ? 'One step down. The Rival must break that.' : 'As many above as beside. Now you copy the Rival.' });
    }) },
    { id: 'ones', lv: [11, 12], say: 'Now the last stone is bad: leave an odd number of single ones.', draw: (r, level) => search(r, level, 60, none => {
      const k = r.range(1, 4), a = r.range(2, 6), b = r.range(2, 6), l = level === 11 ? r.pick([Array(k).fill(1).concat(r.range(3, 7)), [a, b]]) : r.pick([[a, b], [1, 1, a, b], [a, a, b], [1, a, a, r.range(2, 5)], [1, 1, 1, r.range(3, 7)]]), rows = none ? r.pick([[a, a], [a, a, 1, 1], [a, a]].concat(level === 12 ? [[a, a, b, b]] : [])) : r.shuffle(l), { d, s } = rowsOf(r, rows, true);
      const plain = none ? [] : all({ g: 'rows', r: rows.length }, s).filter(x => x.win).map(x => x.id), single = x => x.s.r.every(n => n < 2);
      const n = TR.sum(rows), first = plain.filter(id => !all(d, s).some(x => x.win && x.id === id));
      return part(r, level, d, s, { none, few: 4, max: 1, trap: first.length ? first.concat(G.rows.big(d, s)) : undefined, pick: x => single(x) || G.rows.leaves(d, x.s.r) === 'equal rows', why: x => single(x) ? (TR.sum(x.s.r) === 1 ? 'Leave one single stone. The Rival has to take it, and here the last stone loses.' : 'Leave an odd number of single stones. You take turns, and the last one is the Rival’s.') : 'Leave equal rows and keep them equal, until you can leave the Rival one single stone.', whyNone: 'Every row has an equal partner. Whatever you take, the Rival can leave equal rows again, or an odd number of single stones.', good: x => single(x) ? 'Only single stones, and an odd number of them.' : 'Equal rows. The last stone will be the Rival’s.' });
    }) },
    { id: 'third', lv: [11, 12], say: 'Leave only places that help the other one.', draw: (r, level) => search(r, level, 120, none => {
      const rows = level === 11 ? r.pick([[7], [6, 3], [7, 3], [5, 4], [6, 4], [3, 7], [4, 6], [5, 5], [7, 4]]) : r.pick([[7, 4], [6, 5], [7, 5], [7, 3, 3], [5, 5], [3, 6, 4], [5, 7], [4, 4, 5]]), d = { g: 'shelves', r: rows, set: 0 }, spots = rows.flatMap((n, i) => range(0, n - 1).map(j => [i, j, 0])), c = r.sample(spots, r.range(1, 3)), s = { c, t: 0 }; d.set = c.length;
      const next = x => G.shelves.moves(d, x).map(m => m[1]), over = x => G.shelves.over(d, x) === false, now = x => next(x).some(over), safe = x => next(x).filter(y => !over(y) && !now(y)); if (now(s)) return null;     // nobody can win at once
      const dry = x => !safe(x).length, turn = x => safe(x).every(y => safe(y).some(dry));                         // after every safe cup of the other one there is a last one
      if (none && !turn(s)) return null;
      return part(r, level, d, s, { none, few: 5, max: 1, at: level === 11 ? [3, 3] : [3, 5], pick: x => dry(x.s) || turn(x.s), why: x => dry(x.s) ? 'Now every free place helps you to complete three. The Rival has to use one of them.' : 'The Rival has a safe place left, but after it you take the last one. Then it has to help you.', whyNone: 'Wherever you put a cup, the Rival completes three or takes the last safe place.', good: x => dry(x.s) ? 'No safe place is left for the Rival.' : 'The Rival runs out of safe places first.' });
    }) },
    { id: 'gold', lv: [11, 12], say: 'Nobody wants to open the way to the gold bead, so count the beads that can still go.', draw: (r, level) => search(r, level, 80, none => {
      const max = r.range(2, level === 11 ? 3 : 4), n = r.range(max === 2 ? 7 : 9, 14), gold = r.range(max, n - 1 - max), d = { g: 'chain', n, max, gold }, s = { l: 0, r: n - 1, take: [], t: 0 };
      const ends = x => [gold - x.l, x.r - gold].sort((a, b) => a - b), kind = x => { const [a, b] = ends(x); return a === max && b === max ? 'near' : a === max && (b - max) % (max + 1) === 0 ? 'count' : a === b ? 'same' : null; };
      if (none ? !kind(s) : false) return null; if (none && kind(s) !== 'count' && r.chance(0.6)) return null;
      const three = num(max + 1);
      const p = part(r, level, d, s, { none, few: 4, max: 1, pick: x => !!kind(x.s), why: x => ({ near: 'Nothing is left to spare. Every bead the Rival takes now brings the gold one within your reach.', count: `Nobody wants to touch the short side. On the long one you two can always take ${three} together, until nothing is left to spare.`, same: 'Both sides are the same. Whatever the Rival takes on one, you take on the other, until the gold one is in reach.' })[kind(x.s)], whyNone: ({ near: 'Nothing is left to spare. Every bead you take brings the gold one within the Rival’s reach.', count: `Nobody wants to touch the short side. On the long one, the Rival can always make it ${three} together with you.`, same: 'Both sides are the same. Whatever you take on one, the Rival takes on the other.' })[kind(s)], good: x => kind(x.s) === 'near' ? 'Now every bead brings the gold one closer to you.' : kind(x.s) === 'count' ? `Now you always make it ${three} together.` : 'Both sides are the same. Now you copy the Rival.' });
      return p && !none && ((/^Both sides/.test(p.data.why) && r.chance(0.7)) || (/^Nothing/.test(p.data.why) && r.chance(level === 11 ? 0.3 : 0.7))) ? null : p;
    }) }
  ];

  /* The first game against the Rival: a plank laid tidily at the end leaves the Rival a place, in the middle it leaves none. */
  P.script = { win: () => ({ level: 2, sister: 'gap', ask: 'Your move. Which one wins?', answer: '1.2.3', trap: { move: 'fits', answer: '0.1.2' }, data: { g: 'planks', d: { g: 'planks', w: 5, h: 1, hole: [], n: [2, 3] }, s: { p: [] }, none: false, why: LAST, good: 'Nice. No gap is big enough now.' } }) };
})();
