/* Impossible?: four starts under the same moves. Which can reach the goal? Then one step more: the reason for one marked "can't" or the first move for one marked "can".
   A system is { form: rows | cards | board, key(d, s), moves(d, s) → [[id, next]], done(d, s), near(d, s) → 0..1 (how finished it looks), size(d) → [w, h], draw(d, s, k, lit) → svg inside,
   things: { id: { t: text | (d, x) → text, f(d, s, x) → value, lit?(d, s, x) → what it talks about, as?(d, s, x) → the value in words, g: things with the same g never stand side by side, tags?(d, s) → small numbers } }
     something that could stay the same; in the id "on:B" the x is "B"; rule(d), unit, all (the plural), tell(d, s, move) → words for a move, words(d, s), demo(d) → [d, before, after], name(i), goal?(d, lit) → svg of the goal }.
   Everything that is claimed about "can", "can't" and "stays the same" comes from a full search of all states that can be reached. */
(function () {
  'use strict';
  const TR = globalThis.TR, S = {}, NUM = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
  const num = n => NUM[n] || String(n), many = (n, w) => num(n) + ' ' + w + (n === 1 ? '' : 's'), f = x => Math.round(x * 100) / 100, range = n => Array.from({ length: n }, (_, i) => i), cap = s => s[0].toUpperCase() + s.slice(1);
  const swap = (s, i, j, a, b) => { const x = s.slice(); x[i] = a; x[j] = b; return x; };

  /* ---------- full search from one start ---------- */
  const kept = new Map();
  /** Everything that can be reached from s, in rings: Map key → { s, n, from, id }. */
  function reach(name, d, s) {
    const g = S[name], k = name + JSON.stringify(d) + '|' + JSON.stringify(s); let m = kept.get(k); if (m) return m;
    m = new Map([[g.key(d, s), { s, n: 0, from: null, id: null }]]);
    for (const [key, e] of m) for (const [id, t] of g.moves(d, e.s)) { const q = g.key(d, t); if (!m.has(q)) m.set(q, { s: t, n: e.n + 1, from: key, id }); }
    kept.set(k, m); if (kept.size > 400) kept.delete(kept.keys().next().value);
    return m;
  }
  /** Steps to the goal, or -1. Where every move can be taken back, one search from the goal answers for all. */
  const far = (name, d, s) => { const g = S[name]; if (g.end) { const t = g.end(d, s); if (!t) return -1; const e = reach(name, d, t).get(g.key(d, s)); return e ? e.n : -1; } if (g.quick) return g.quick(d, s); for (const e of reach(name, d, s).values()) if (S[name].done(d, e.s)) return e.n; return -1; };
  const back = (m, e) => { const o = []; for (; e; e = e.from === null ? null : m.get(e.from)) o.unshift(e.s); return o; };
  /** The states on the shortest way to the goal, or to the state that looks nearest to it. */
  function way(name, d, s) {
    const m = reach(name, d, s), g = S[name]; let best = null;
    for (const e of m.values()) { if (g.done(d, e.s)) { best = e; break; } const v = g.near(d, e.s); if (!best || v > best.v + 1e-9) best = Object.assign({ v }, e); }
    return back(m, best);
  }
  /** An honest attempt of a start that can't: at least two moves if it can move at all, and it ends where nothing is nearer to the goal. */
  function attempt(name, d, s) {
    const g = S[name], w = way(name, d, s); if (w.length > 2) return w.slice(0, 8);
    const m = reach(name, d, s), end = g.key(d, w[w.length - 1]); let far = null;
    for (const least of [2, 1]) if (!far) for (const [k, e] of m) if (e.n >= least && e.n <= 3 && k !== end) { const x = g.near(d, e.s); if (!far || x > far.v + 1e-9) far = Object.assign({ v: x }, e); }
    if (!far) return w; const out = back(m, far);
    return g.end ? out.concat(way(name, d, far.s).slice(1)).slice(0, 8) : out;                // moves that can be taken back: there, and home to the nearest one
  }
  /* A thing by its id, "on:B" → things.on with x = "B". */
  const thing = (name, id) => { const [k, x] = id.split(':'), t = S[name].things[k]; return { k, x, t, g: t.g || k, text: d => typeof t.t === 'function' ? t.t(d, x) : t.t, f: (d, s) => t.f(d, s, x), lit: (d, s) => t.lit ? t.lit(d, s, x) : null, as: (d, s) => { const v = t.f(d, s, x); return t.as ? t.as(d, s, x) : v === true ? 'yes' : v === false ? 'no' : typeof v === 'number' ? num(v) : String(v); }, tags: (d, s) => t.tags ? t.tags(d, s) : null }; };
  const value = (name, d, id, s) => JSON.stringify(thing(name, id).f(d, s));
  /** Does this thing stay the same in everything that can be reached from s? Tested on every state and every move. */
  const stays = (name, d, id, s) => { const v = value(name, d, id, s); for (const e of reach(name, d, s).values()) if (value(name, d, id, e.s) !== v) return false; return true; };
  /** Can a finished state have this value? */
  const fits = (name, d, id, s) => (S[name].goals ? S[name].goals(d, s) : [d.goal]).some(t => value(name, d, id, t) === value(name, d, id, s));
  /** A number that changes and is a proof all the same: it only goes in steps of two (or three), and the goal's lies between them. Seven free fields never become none with planks of two. */
  const steps = (name, d, id, s) => { const v = t => thing(name, id).f(d, t), a = v(s); if (typeof a !== 'number') return false; const goals = (S[name].goals ? S[name].goals(d, s) : [d.goal]).map(v), on = [...reach(name, d, s).values()].map(e => v(e.s)); return [2, 3].some(m => on.every(x => (x - a) % m === 0) && goals.every(x => (x - a) % m !== 0)); };
  const parity = n => ((n % 2) + 2) % 2, oe = n => parity(n) ? 'odd' : 'even', and = l => l.length ? list(l) : 'nobody';

  /* ---------- people on seats ---------- */
  const LET = 'ABCDEF', person = (k, x, y, a, sit) => { const i = LET.indexOf(a); return `<g data-k="${k}${a}"><path class="im-body p${i}" d="M${f(x - 16)} ${f(y + 15)}c0-12 5-16 16-16s16 4 16 16z"/><circle class="im-body p${i}" cx="${f(x)}" cy="${f(y - 8)}" r="7.5"/><text class="im-let" x="${f(x)}" y="${f(y + 12)}" text-anchor="middle">${a}</text></g>`; };
  const pairs = d => { const o = []; for (let i = 0; i < d.n; i++) { const j = i + d.gap; if (j < d.n) o.push([i, j]); else if (d.ring) o.push([j % d.n, i]); } return o; };
  const between = d => d.gap === 2 ? 'one sits' : 'two sit', mids = d => range(d.n).slice(Math.floor((d.n - 1) / 2), Math.floor(d.n / 2) + 1), beside = (d, s, x) => { const i = s.indexOf(x); return d.ring ? [(i + d.n - 1) % d.n, (i + 1) % d.n] : [i - 1, i + 1].filter(k => k >= 0 && k < d.n); }, col = (d, c) => range(d.n).filter(i => i % d.gap === c);
  const list = l => l.length === 1 ? String(l[0]) : l.slice(0, -1).join(', ') + ' and ' + l[l.length - 1];
  S.seats = {
    form: 'rows', unit: 'swap', key: (d, s) => s.join(''), done: (d, s) => s.join('') === d.goal.join(''),
    near: (d, s) => s.filter((x, i) => x === d.goal[i]).length / d.n, end: d => d.goal,
    moves: (d, s) => pairs(d).map(([i, j]) => [i + '.' + j, swap(s, i, j, s[j], s[i])]),
    tell: (d, s, id) => { const [i, j] = id.split('.').map(Number); return [s[i], s[j]].sort().join(' and ') + ' swap'; },
    rule: d => `Two may swap if exactly ${between(d)} between them.`,
    size: d => [d.n * 40, 40 + (d.arc ? 13 : 0)],
    draw: (d, s, k, lit) => (d.arc ? `<path class="im-arc" d="M${d.arc[0] * 40 + 20} 51v-6m0 6q${(d.arc[1] - d.arc[0]) * 20} 5 ${(d.arc[1] - d.arc[0]) * 40} 0v-6"/>` : '') + range(d.n).map(i => `<rect class="im-seat${lit && lit.includes(i) ? ' glow' : ''}" x="${i * 40 + 1.5}" y="1.5" width="37" height="37" rx="8"/>`).join('') + s.map((a, i) => person(k, i * 40 + 20, 21, a)).join(''),
    things: {
      set: { t: (d, c) => 'who sits on seats ' + list(col(d, +c).map(i => i + 1)), f: (d, s, c) => col(d, +c).map(i => s[i]).sort(), lit: (d, s, c) => col(d, +c), as: (d, s, c) => and(col(d, +c).map(i => s[i]).sort()), g: 'set' },
      on: { t: (d, x) => `if ${x} sits on seat ${col(d, d.goal.indexOf(x) % d.gap).map(i => i + 1).join(', ').replace(/, (\d)$/, ' or $1')}`, f: (d, s, x) => s.indexOf(x) % d.gap === d.goal.indexOf(x) % d.gap, lit: (d, s, x) => col(d, d.goal.indexOf(x) % d.gap), g: 'set' },
      mid: { t: d => d.n % 2 ? 'who sits in the middle' : 'who sits on the two middle seats', f: (d, s) => mids(d).map(i => s[i]).sort(), lit: d => mids(d), as: (d, s) => and(mids(d).map(i => s[i]).sort()) },
      right: { t: 'how many sit where they should', f: (d, s) => s.filter((x, i) => x === d.goal[i]).length, lit: (d, s) => range(d.n).filter(i => s[i] === d.goal[i]) },
      next: { t: (d, x) => 'who sits next to ' + x, f: (d, s, x) => beside(d, s, x).map(i => s[i]).sort(), lit: (d, s, x) => beside(d, s, x), as: (d, s, x) => and(beside(d, s, x).map(i => s[i]).sort()) },
      ends: { t: 'who sits on the two ends', f: (d, s) => [s[0], s[d.n - 1]].sort(), lit: d => [0, d.n - 1], as: (d, s) => and([s[0], s[d.n - 1]].sort()) },
      apart: { t: (d, x) => `how many sit between ${x[0]} and ${x[1]}`, f: (d, s, x) => Math.abs(s.indexOf(x[0]) - s.indexOf(x[1])) - 1, lit: (d, s, x) => [s.indexOf(x[0]), s.indexOf(x[1])] }
    },
    words: (d, s) => s.join(' '), demo: d => { const a = LET.slice(0, d.gap + 1).split(''); return [{ n: d.gap + 1, gap: d.gap, arc: [0, d.gap] }, a, swap(a, 0, d.gap, a[d.gap], a[0])]; }, name: i => 'row ' + (i + 1), plural: 'rows', heads: d => range(d.n).map(i => i + 1)
  };
  /* The same people round a table. */
  const twoOff = (d, s, x) => { const i = s.indexOf(x); return [(i + 2) % d.n, (i + d.n - 2) % d.n]; };
  const round = (d, i) => { const a = -Math.PI / 2 + i * 2 * Math.PI / d.n; return [60 + 41 * Math.cos(a), 58 + 41 * Math.sin(a)]; };
  S.table = Object.assign({}, S.seats, {
    form: 'cards', name: i => 'table ' + (i + 1), plural: 'tables', size: () => [120, 116],
    rule: d => `Two at a table may swap if exactly ${between(d)} between them.`,
    draw: (d, s, k, lit) => `<circle class="im-table" cx="60" cy="58" r="24"/>` + range(d.n).map(i => { const [x, y] = round(d, i); return `<circle class="im-seat${lit && lit.includes(i) ? ' glow' : ''}" cx="${f(x)}" cy="${f(y)}" r="16.5"/>`; }).join('') + s.map((a, i) => { const [x, y] = round(d, i); return `<g data-k="${k}${a}"><circle class="im-body p${LET.indexOf(a)}" cx="${f(x)}" cy="${f(y)}" r="13"/><text class="im-let" x="${f(x)}" y="${f(y + 4.6)}" text-anchor="middle">${a}</text></g>`; }).join(''),
    things: {
      set: { t: 'who sits on every second seat', f: (d, s) => col(d, 0).map(i => s[i]).sort(), lit: d => col(d, 0), as: (d, s) => and(col(d, 0).map(i => s[i]).sort()), g: 'set' },
      two: { t: (d, x) => 'who sits two seats away from ' + x, f: (d, s, x) => twoOff(d, s, x).map(i => s[i]).sort(), lit: (d, s, x) => twoOff(d, s, x), as: (d, s, x) => and(twoOff(d, s, x).map(i => s[i]).sort()), g: 'set' },
      top: { t: 'who sits at the top', f: (d, s) => s[0], lit: () => [0] },
      right: S.seats.things.right,
      next: { t: (d, x) => 'who sits beside ' + x, f: S.seats.things.next.f, lit: S.seats.things.next.lit, as: S.seats.things.next.as },
      across: { t: (d, x) => 'who sits across from ' + x, f: (d, s, x) => s[(s.indexOf(x) + 3) % d.n], lit: (d, s, x) => [(s.indexOf(x) + 3) % d.n] }
    },
    words: (d, s) => 'round the table ' + s.join(' '), demo: d => [d, d.goal, swap(d.goal, 0, d.gap, d.goal[d.gap], d.goal[0])], heads: null
  });

  /* ---------- cups that are turned over ---------- */
  const picks = (n, k) => { const o = [], go = (from, l) => { if (l.length === k) return o.push(l); for (let i = from; i < n; i++) go(i + 1, l.concat(i)); }; go(0, []); return o; };
  const cup = (x, y, up, k) => `<g data-k="${k}"><g transform="translate(${f(x)} ${f(y)})${up ? '' : ' rotate(180)'}"><path class="im-cup${up ? ' up' : ''}" d="M-11-11h22l-3 22h-16z"/><path class="im-cupline" d="M-11-11h22M-9-5h18"/></g></g>`;
  S.cups = {
    form: 'rows', unit: 'move', key: (d, s) => s.join(''), done: (d, s) => s.every(Boolean), near: (d, s) => TR.sum(s) / d.n, end: d => range(d.n).map(() => 1), goals: d => [range(d.n).map(() => 1)],
    moves: (d, s) => (d.near ? range(d.n - 1).map(i => [i, i + 1]) : picks(d.n, d.k)).map(l => [l.join('.'), s.map((x, i) => l.includes(i) ? 1 - x : x)]),
    tell: (d, s, id) => 'turn ' + (id.split('.').length > 2 ? '' : 'cups ') + list(id.split('.').map(x => +x + 1)),
    rule: d => `One move: turn over ${d.near ? 'two cups that stand side by side' : 'exactly ' + num(d.k) + ' cups, any ' + num(d.k)}.`,
    size: d => [d.n * 36, 38],
    draw: (d, s, k, lit) => s.map((x, i) => (lit && lit.includes(i) ? `<rect class="im-ring" x="${i * 36 + 2}" y="1.5" width="32" height="35" rx="8"/>` : '') + cup(i * 36 + 18, 19, x, k + i)).join(''),
    things: {
      odd: { t: 'odd or even: the cups upside down', f: (d, s) => parity(d.n - TR.sum(s)), lit: (d, s) => range(d.n).filter(i => !s[i]), as: (d, s) => oe(d.n - TR.sum(s)), g: 'odd' },
      pairs: { t: 'if the cups upside down come in pairs', f: (d, s) => (d.n - TR.sum(s)) % 2 === 0, lit: (d, s) => range(d.n).filter(i => !s[i]), g: 'odd' },
      up: { t: 'odd or even: the cups that stand', f: (d, s) => parity(TR.sum(s)), lit: (d, s) => range(d.n).filter(i => s[i]), as: (d, s) => oe(TR.sum(s)), g: 'odd' },
      twinodd: { t: 'odd or even: neighbours that stand alike', f: (d, s) => parity(s.filter((x, i) => i && x === s[i - 1]).length), lit: d => range(d.n), as: (d, s) => oe(s.filter((x, i) => i && x === s[i - 1]).length), g: 'twins' },
      first: { t: 'which way the first cup stands', f: (d, s) => s[0], lit: () => [0], as: (d, s) => s[0] ? 'up' : 'down' },
      ends: { t: 'if the first and the last stand alike', f: (d, s) => s[0] === s[d.n - 1], lit: d => [0, d.n - 1] },
      twins: { t: 'how often two neighbours stand alike', f: (d, s) => s.filter((x, i) => i && x === s[i - 1]).length, lit: d => range(d.n), g: 'twins' },
      more: { t: 'if more stand up than upside down', f: (d, s) => TR.sum(s) * 2 > d.n, lit: (d, s) => range(d.n).filter(i => s[i]) },
      left: { t: 'where the first cup upside down is', f: (d, s) => s.indexOf(0) + 1, lit: (d, s) => [s.indexOf(0)], as: (d, s) => s.indexOf(0) < 0 ? 'nowhere' : 'place ' + (s.indexOf(0) + 1) }
    },
    words: (d, s) => s.map(x => x ? 'up' : 'down').join(' '), demo: d => { const a = range(d.near || d.k === 2 ? 3 : 4).map(i => i ? i % 2 : 1), n = a.length; return [{ n, k: d.k }, a, a.map((x, i) => i >= n - d.k ? 1 - x : x)]; }, name: i => 'row ' + (i + 1), plural: 'rows', heads: d => range(d.n).map(i => i + 1)
  };

  /* ---------- a jumper on a board: four of them on one board ---------- */
  const X = (d, i) => i % d.w, Y = (d, i) => Math.floor(i / d.w), off = (d, s) => Math.abs(X(d, s) - X(d, d.goal)) + Math.abs(Y(d, s) - Y(d, d.goal)), rim = (d, s) => X(d, s) === 0 || X(d, s) === d.w - 1 || Y(d, s) === 0 || Y(d, s) === d.h - 1;
  const leaps = ([a, b]) => { const o = []; for (const [x, y] of a === b ? [[a, a]] : [[a, b], [b, a]]) for (const sx of x ? [1, -1] : [1]) for (const sy of y ? [1, -1] : [1]) o.push([x * sx, y * sy]); return o; };
  const side = (n, a, b) => n ? `${num(Math.abs(n))} ${n < 0 ? a : b}` : '';
  S.board = {
    form: 'board', unit: 'step', key: (d, s) => String(s), done: (d, s) => s === d.goal, end: d => d.goal,
    near: (d, s) => { const w = d.w, x = Math.abs(s % w - d.goal % w), y = Math.abs(Math.floor(s / w) - Math.floor(d.goal / w)); return 1 - (x + y) / (w + d.h - 2); },
    moves: (d, s) => leaps(d.leap).flatMap(([dx, dy]) => { const x = s % d.w + dx, y = Math.floor(s / d.w) + dy, t = y * d.w + x; return x >= 0 && y >= 0 && x < d.w && y < d.h && !(d.hole || []).includes(t) ? [[dx + ',' + dy, t]] : []; }),
    tell: (d, s, id) => { const [x, y] = id.split(',').map(Number); return [side(y, 'up', 'down'), side(x, 'left', 'right')].filter(Boolean).join(', '); },
    rule: d => { const [a, b] = d.leap; return a === b ? 'A crab moves one field diagonally, in any direction.' : b === 0 ? a === 1 ? 'A crab moves one field to the side, up or down, never into a hole.' : `A crab jumps ${num(a)} fields to the side, up or down.` : `A frog jumps ${num(b)} fields straight and one to the side${(d.hole || []).length ? ', not into holes' : ''}.`; },
    size: d => [d.w * 44, d.h * 44], 
    things: {
      tint: { t: 'the colour of its field on a chessboard', f: (d, s) => parity(X(d, s) + Y(d, s)), lit: (d, s) => range(d.w * d.h).filter(i => parity(X(d, i) + Y(d, i)) === parity(X(d, s) + Y(d, s))), as: (d, s) => parity(X(d, s) + Y(d, s)) ? 'dark' : 'light', g: 'odd' },
      par: { t: 'odd or even: straight steps to the star', f: (d, s) => parity(off(d, s)), lit: (d, s) => [s, d.goal], as: (d, s) => oe(off(d, s)), g: 'odd' },
      rows: { t: 'odd or even: the row it is in', f: (d, s) => parity(Y(d, s)), lit: (d, s) => range(d.w * d.h).filter(i => parity(Y(d, i)) === parity(Y(d, s))), as: (d, s) => oe(Y(d, s) + 1), g: 'row' },
      cols: { t: 'odd or even: the column it is in', f: (d, s) => parity(X(d, s)), lit: (d, s) => range(d.w * d.h).filter(i => parity(X(d, i)) === parity(X(d, s))), as: (d, s) => oe(X(d, s) + 1), g: 'col' },
      edge: { t: 'if it stands at the edge of the board', f: (d, s) => rim(d, s), lit: d => range(d.w * d.h).filter(i => rim(d, i)), g: 'rim' },
      down: { t: 'how far down it stands', f: (d, s) => Y(d, s), lit: (d, s) => range(d.w).map(i => Y(d, s) * d.w + i), as: (d, s) => 'row ' + (Y(d, s) + 1), g: 'row' },
      left: { t: 'how far left it stands', f: (d, s) => X(d, s), lit: (d, s) => range(d.h).map(i => i * d.w + X(d, s)), as: (d, s) => 'column ' + (X(d, s) + 1), g: 'col' },
      dist: { t: 'how far away the star is', f: (d, s) => off(d, s), lit: (d, s) => [s, d.goal], as: (d, s) => many(off(d, s), 'field'), g: 'odd' },
      side: { t: 'on which side of the star it stands', f: (d, s) => Math.sign(X(d, s) - X(d, d.goal)), lit: (d, s) => [s, d.goal], as: (d, s) => ['left', 'in line', 'right'][Math.sign(X(d, s) - X(d, d.goal)) + 1] },
      corner: { t: 'how many fields it is from the nearest corner', f: (d, s) => Math.min(X(d, s), d.w - 1 - X(d, s)) + Math.min(Y(d, s), d.h - 1 - Y(d, s)), lit: d => [0, d.w - 1, d.w * (d.h - 1), d.w * d.h - 1], g: 'rim' },
      rim: { t: 'odd or even: fields to the nearest edge', f: (d, s) => parity(Math.min(X(d, s), d.w - 1 - X(d, s), Y(d, s), d.h - 1 - Y(d, s))), lit: d => range(d.w * d.h).filter(i => rim(d, i)), as: (d, s) => oe(Math.min(X(d, s), d.w - 1 - X(d, s), Y(d, s), d.h - 1 - Y(d, s))), g: 'rim' },
      above: { t: 'if it stands above the star', f: (d, s) => Y(d, s) < Y(d, d.goal), lit: (d, s) => [s, d.goal] }
    },
    words: (d, s) => `column ${s % d.w + 1}, row ${Math.floor(s / d.w) + 1}`, demo: d => { const [a, b] = d.leap, e = { w: a === b ? 2 : b ? 3 : 3, h: b === 0 ? 1 : a === b ? 2 : Math.max(a, b) + 1, leap: d.leap, goal: -1, demo: true }; if (b > a) e.w = 2; return b > a ? [e, (e.h - 1) * 2, 1] : [e, e.w * (e.h - 1), b === 0 ? a : 1]; }, name: i => (S.board.who || 'crab') + ' ' + LET[i]
  };

  /* ---------- drops that melt together ---------- */
  const darks = s => TR.sum(s.map(x => x[1]));
  const drop = (x, y, dark, k, r) => `<g data-k="${k}"><path class="im-drop${dark ? ' dark' : ''}" d="M${f(x)} ${f(y - r * 1.35)}c${f(r * 0.7)} ${f(r * 0.95)} ${f(r)} ${f(r * 1.2)} ${f(r)} ${f(r * 1.65)}a${r} ${r} 0 0 1-${2 * r} 0c0-${f(r * 0.45)} ${f(r * 0.3)}-${f(r * 0.7)} ${r}-${f(r * 1.65)}z"/></g>`;
  S.drops = {
    form: 'rows', unit: 'move', key: (d, s) => TR.sum(s.map(x => x[1])) + '/' + s.length, done: (d, s) => s.length === 1 && !s[0][1], near: (d, s) => s.filter(x => !x[1]).length / s.length - s.length * 0.01,
    moves: (d, s) => { const o = []; for (let i = 0; i < s.length; i++) for (let j = i + 1; j < s.length; j++) o.push([i + '.' + j, s.filter((_, k) => k !== j).map((x, k) => k === i ? [s[j][0], s[i][1] ^ s[j][1]] : x)]); return o; },
    goals: () => [[[0, 0]]], quick: (d, s) => TR.sum(s.map(x => x[1])) % 2 ? -1 : s.length - 1, tell: () => 'two melt', rule: () => 'Two alike melt into a light drop, two different ones into a dark one.',
    size: () => [7 * 32, 38], draw: (d, s, k, lit) => s.map((x, i) => { const X = 112 + (i - (s.length - 1) / 2) * 32; return (lit && lit.includes(i) ? `<rect class="im-ring" x="${f(X - 14.5)}" y="1" width="29" height="36" rx="8"/>` : '') + drop(X, 20, x[1], k + x[0], 10); }).join(''),
    things: {
      odd: { t: 'odd or even: the dark drops', f: (d, s) => parity(darks(s)), lit: (d, s) => range(s.length).filter(i => s[i][1]), as: (d, s) => oe(darks(s)), g: 'odd' },
      pairs: { t: 'if the dark drops come in pairs', f: (d, s) => darks(s) % 2 === 0, lit: (d, s) => range(s.length).filter(i => s[i][1]), g: 'odd' },
      lone: { t: 'if a dark drop has no partner', f: (d, s) => darks(s) % 2 === 1, lit: (d, s) => range(s.length).filter(i => s[i][1]), g: 'odd' },
      all: { t: 'odd or even: all drops together', f: (d, s) => parity(s.length), lit: (d, s) => range(s.length), as: (d, s) => oe(s.length) },
      light: { t: 'odd or even: the light drops', f: (d, s) => parity(s.length - darks(s)), lit: (d, s) => range(s.length).filter(i => !s[i][1]), as: (d, s) => oe(s.length - darks(s)) },
      more: { t: 'which colour has more drops than the other', f: (d, s) => Math.sign(darks(s) * 2 - s.length), lit: (d, s) => range(s.length), as: (d, s) => ['light', 'neither', 'dark'][Math.sign(darks(s) * 2 - s.length) + 1] },
      n: { t: 'how many drops there are', f: (d, s) => s.length, lit: (d, s) => range(s.length), g: 'all' }
    },
    words: (d, s) => s.map(x => x[1] ? 'dark' : 'light').join(' '), demo: () => null, name: i => 'row ' + (i + 1), plural: 'rows', noWay: true
  };

  /* ---------- hands that turn in pairs ---------- */
  const DIR = ['up', 'right', 'down', 'left'];
  S.dials = {
    form: 'rows', unit: 'move', key: (d, s) => s.join(''), done: (d, s) => s.every(x => !x), near: (d, s) => s.filter(x => !x).length / d.n, end: d => range(d.n).map(() => 0), goals: d => [range(d.n).map(() => 0)],
    moves: (d, s) => range(d.n - 1).flatMap(i => [[i + 'r', swap(s, i, i + 1, (s[i] + 1) % 4, (s[i + 1] + 3) % 4)], [i + 'l', swap(s, i, i + 1, (s[i] + 3) % 4, (s[i + 1] + 1) % 4)]]),
    tell: (d, s, id) => { const i = +id[0]; return `hand ${i + 1} right, hand ${i + 2} left`.replace(...(id[1] === 'r' ? ['', ''] : [/right(.*)left/, 'left$1right'])); },
    rule: () => 'Two neighbours turn a quarter at once: one to the right, one to the left.',
    size: d => [d.n * 42, 42], draw: (d, s, k, lit, tags) => s.map((x, i) => `<g transform="translate(${i * 42 + 21} 21)"><circle class="im-dial${lit && lit.includes(i) ? ' glow' : ''}" r="18"/><path class="im-tick" d="M0-18v4M18 0h-4M0 18v-4M-18 0h4"/><g transform="rotate(${x * 90})"><path class="im-hand" d="M-2.5 6h5v-12h4.5l-7-8l-7 8h4.5z"/></g>${tags ? `<circle class="im-tagdot" cx="13" cy="13" r="8"/><text class="im-tagno" x="13" y="17" text-anchor="middle">${tags[i]}</text>` : ''}</g>`).join(''),
    things: {
      sum: { t: 'if the quarter turns from up make full rounds', f: (d, s) => TR.sum(s) % 4 === 0, lit: d => range(d.n), tags: (d, s) => s, g: 'odd' },
      flat: { t: 'odd or even: the hands that point sideways', f: (d, s) => parity(TR.sum(s)), lit: (d, s) => range(d.n).filter(i => s[i] % 2), as: (d, s) => oe(TR.sum(s)), g: 'odd' },
      up: { t: 'how many point up', f: (d, s) => s.filter(x => !x).length, lit: (d, s) => range(d.n).filter(i => !s[i]) },
      down: { t: 'how many point down', f: (d, s) => s.filter(x => x === 2).length, lit: (d, s) => range(d.n).filter(i => s[i] === 2) },
      ends: { t: 'if the first and the last hand point the same way', f: (d, s) => s[0] === s[d.n - 1], lit: d => [0, d.n - 1] },
      kinds: { t: 'how many different directions there are', f: (d, s) => new Set(s).size, lit: d => range(d.n) },
      first: { t: 'where the first hand points', f: (d, s) => s[0], lit: () => [0], as: (d, s) => DIR[s[0]] }
    },
    words: (d, s) => s.map(x => DIR[x]).join(' '), demo: () => [{ n: 2 }, [0, 0], [1, 3]], name: i => 'row ' + (i + 1), plural: 'rows', heads: d => range(d.n).map(i => i + 1)
  };

  /* ---------- beads in bowls ---------- */
  const size = s => s.map(x => x.length), bowl = (x, glow) => `<path class="im-bowl${glow ? ' glow' : ''}" d="M${x - 29} 8h58c0 20-9 32-20 32h-18c-11 0-20-12-20-32z"/>`;
  S.bowls = {
    goal: d => range(d.n).map(i => bowl(i * 64 + 32) + `<path class="im-level" d="M${i * 64 + 7} 21h50c-2 12-8 17-16 17h-18c-8 0-14-5-16-17z"/>` + (i ? `<path class="im-equal" d="M${i * 64 - 4} 1h8m-8 4h8"/>` : '')).join(''),
    form: 'rows', unit: 'move', key: (d, s) => s.map(x => x.length).join(), done: (d, s) => s.every(x => x.length === s[0].length), near: (d, s) => { const l = s.map(x => x.length); return 1 - (Math.max(...l) - Math.min(...l)) / TR.sum(l); },
    moves: (d, s) => range(d.n).flatMap(i => range(d.n).filter(j => j !== i && s[i].length >= d.k && s[j].length + d.k <= 10).map(j => [i + '.' + j, s.map((x, q) => q === i ? x.slice(0, -d.k) : q === j ? x.concat(s[i].slice(-d.k)) : x)])),
    goals: (d, s) => { const t = s ? TR.sum(s.map(x => x.length)) : 0; return (t && t % d.n === 0 ? [t / d.n] : range(6).filter(Boolean)).map(x => range(d.n).map(() => range(x))); },
    end: (d, s) => { const t = TR.sum(s.map(x => x.length)); return t % d.n ? null : range(d.n).map(() => range(t / d.n)); },
    tell: (d, s, id) => { const [i, j] = id.split('.').map(Number); return `from bowl ${i + 1} to bowl ${j + 1}`; },
    rule: d => `One move: take ${d.k === 1 ? 'one bead' : 'two beads'} out of a bowl and put ${d.k === 1 ? 'it' : 'both'} into another.`,
    size: d => [d.n * 64, 42], draw: (d, s, k, lit) => s.map((l, i) => { const x = i * 64 + 32; return bowl(x, lit && lit.includes(i)) + l.map((b, j) => `<circle data-k="${k}${b}" class="im-bead" cx="${f(x + ((j % 5) - (Math.min(l.length - Math.floor(j / 5) * 5, 5) - 1) / 2) * 9.6)}" cy="${f(33 - Math.floor(j / 5) * 9.6)}" r="4.4"/>`).join(''); }).join(''),
    things: {
      all: { t: 'how many beads there are in all', f: (d, s) => TR.sum(size(s)), lit: d => range(d.n), g: 'all' },
      share: { t: 'if the beads can be shared out evenly', f: (d, s) => TR.sum(size(s)) % d.n === 0, lit: d => range(d.n), g: 'all' },
      which: { t: 'which bowls hold an odd number', f: (d, s) => size(s).map(parity), lit: (d, s) => range(d.n).filter(i => s[i].length % 2), as: (d, s) => { const l = range(d.n).filter(i => s[i].length % 2).map(i => i + 1); return l.length ? list(l) : 'none'; }, g: 'odd' },
      mixed: { t: 'if some bowls are odd and some even', f: (d, s) => new Set(size(s).map(parity)).size > 1, lit: (d, s) => range(d.n).filter(i => s[i].length % 2), g: 'odd' },
      full: { t: 'the number in the fullest bowl', f: (d, s) => Math.max(...size(s)), lit: (d, s) => range(d.n).filter(i => s[i].length === Math.max(...size(s))), g: 'full' },
      lead: { t: 'how many more the first bowl has than the last', f: (d, s) => s[0].length - s[d.n - 1].length, lit: d => [0, d.n - 1], as: (d, s) => { const x = s[0].length - s[d.n - 1].length; return x < 0 ? num(-x) + ' fewer' : num(x) + ' more'; }, g: 'gap' },
      same: { t: 'how many bowls hold the same number', f: (d, s) => Math.max(...size(s).map(x => size(s).filter(y => y === x).length)), lit: d => range(d.n) },
      gap: { t: 'the fullest bowl minus the emptiest one', f: (d, s) => Math.max(...size(s)) - Math.min(...size(s)), lit: d => range(d.n), g: 'gap' },
      fullodd: { t: 'odd or even: the number in the fullest bowl', f: (d, s) => parity(Math.max(...size(s))), lit: (d, s) => range(d.n).filter(i => s[i].length === Math.max(...size(s))), as: (d, s) => oe(Math.max(...size(s))), g: 'full' },
      empty: { t: 'if one of the bowls is empty', f: (d, s) => size(s).some(x => !x), lit: (d, s) => range(d.n).filter(i => !s[i].length) }
    },
    words: (d, s) => 'bowls with ' + s.map(x => num(x.length)).join(', '), demo: d => d.k === 1 ? [{ n: 2 }, [[0, 1, 2], [3]], [[0, 1], [3, 2]]] : [{ n: 2 }, [[0, 1, 2], [3]], [[0], [3, 1, 2]]], name: i => 'row ' + (i + 1), plural: 'rows'
  };

  /* ---------- three shapes that change when two meet ---------- */
  const SHAPE = ['circle', 'square', 'triangle'], shape = (t, x, y) => t === 0 ? `<circle class="im-form t0" cx="${f(x)}" cy="${f(y)}" r="10"/>` : t === 1 ? `<rect class="im-form t1" x="${f(x - 9.5)}" y="${f(y - 9.5)}" width="19" height="19" rx="2"/>` : `<path class="im-form t2" d="M${f(x)} ${f(y - 11)}l11.5 20h-23z"/>`;
  const counts = s => [0, 1, 2].map(t => s.filter(x => x === t).length), mod3 = x => ((x % 3) + 3) % 3;
  S.meet = {
    form: 'rows', unit: 'meeting', key: (d, s) => counts(s).join(), done: (d, s) => new Set(s).size === 1, near: (d, s) => Math.max(...counts(s)) / s.length,
    moves: (d, s) => { const o = [], seen = new Set(); s.forEach((a, i) => s.forEach((b, j) => { if (a < b && !seen.has(a + '' + b)) { seen.add(a + '' + b); o.push([i + '.' + j, swap(s, i, j, 3 - a - b, 3 - a - b)]); } })); return o; },
    goals: (d, s) => [0, 1, 2].map(t => s.map(() => t)), tell: (d, s, id) => { const [i, j] = id.split('.').map(Number); return `a ${SHAPE[s[i]]} meets a ${SHAPE[s[j]]}`; },
    rule: () => 'When two different shapes meet, both turn into the third shape.',
    size: d => [d.n * 28, 32], goal: d => { const w = d.n * 28, k = d.n > 7 ? 3 : 2; const u = d.n > 7 ? 23 : 20, z = k * u + (d.n > 7 ? 20 : 15); return [0, 1, 2].map(t => `<g transform="translate(${f(w / 2 + (t - 1) * z)} 16) scale(${d.n > 7 ? 1 : 0.86})">${range(k).map(i => shape(t, (i - (k - 1) / 2) * 23, 0)).join('')}</g>`).join('') + [-1, 1].map(q => `<text class="im-or" x="${w / 2 + q * z / 2}" y="20" text-anchor="middle">or</text>`).join(''); }, draw: (d, s, k, lit) => s.map((t, i) => (lit && lit.includes(i) ? `<rect class="im-ring" x="${i * 28 + 1.5}" y="1.5" width="25" height="29" rx="6"/>` : '') + shape(t, i * 28 + 14, 16)).join(''),
    things: {
      div: { t: (d, x) => `if ${SHAPE[x[0]]}s minus ${SHAPE[x[1]]}s divides by 3`, f: (d, s, x) => mod3(counts(s)[x[0]] - counts(s)[x[1]]) === 0, lit: (d, s, x) => range(s.length).filter(i => s[i] === +x[0] || s[i] === +x[1]), g: 'div' },
      all: { t: 'how many shapes there are in all', f: (d, s) => s.length, lit: (d, s) => range(s.length) },
      most: { t: 'which shape there is most of', f: (d, s) => { const c = counts(s); return c.map(x => x === Math.max(...c)); }, lit: (d, s) => { const c = counts(s); return range(s.length).filter(i => c[s[i]] === Math.max(...c)); }, as: (d, s) => { const c = counts(s); return list(SHAPE.filter((_, i) => c[i] === Math.max(...c)).map(x => x + 's')); } },
      kinds: { t: 'how many different kinds of shapes there are', f: (d, s) => new Set(s).size, lit: (d, s) => range(s.length) },
      odd: { t: (d, x) => `odd or even: the number of ${SHAPE[x]}s`, f: (d, s, x) => parity(counts(s)[x]), lit: (d, s, x) => range(s.length).filter(i => s[i] === +x), as: (d, s, x) => oe(counts(s)[x]) },
      first: { t: 'which shape comes first in the row', f: (d, s) => s[0], lit: () => [0], as: (d, s) => SHAPE[s[0]] }
    },
    words: (d, s) => counts(s).map((n, t) => many(n, SHAPE[t])).join(', '), demo: () => [{ n: 2 }, [0, 1], [2, 2]], name: i => 'row ' + (i + 1), plural: 'rows'
  };

  /* ---------- lamps: a whole row or column switches ---------- */
  /* Four lamps on two rows and two columns: "0202" = rows 0 and 2, columns 0 and 2. A move switches two of them or none. */
  const square = (d, x) => { const [a, b, c, e] = [...x].map(Number); return [a * d.n + c, a * d.n + e, b * d.n + c, b * d.n + e]; };
  const squares = d => { const m = d.n - 1, k = d.n - 2, z = '0' + m; return [z + z, '01' + '01', '01' + k + m, '' + k + m + '01', '' + k + m + k + m].concat(d.n === 4 ? ['1212'] : []); };
  const squareName = (d, x) => { const i = squares(d).indexOf(x); return ['the lit corners', 'lit of the four top left', 'lit of the four top right', 'lit of the four bottom left', 'lit of the four bottom right', 'lit of the four in the middle'][i]; };
  S.panel = {
    form: 'cards', unit: 'move', key: (d, s) => s.join(''), done: (d, s) => s.every(Boolean), near: (d, s) => TR.sum(s) / s.length, end: d => range(d.n * d.n).map(() => 1), goals: d => [range(d.n * d.n).map(() => 1)],
    moves: (d, s) => range(d.n).flatMap(q => [['r' + q, s.map((x, i) => Math.floor(i / d.n) === q ? 1 - x : x)], ['c' + q, s.map((x, i) => i % d.n === q ? 1 - x : x)]]),
    tell: (d, s, id) => (id[0] === 'r' ? 'row ' : 'column ') + (+id[1] + 1), rule: () => 'One move switches a whole row or column: on goes off, off goes on.',
    size: d => [d.n * 28 + 8, d.n * 28 + 8],
    draw: (d, s, k, lit) => `<rect class="im-plate" x="1" y="1" width="${d.n * 28 + 6}" height="${d.n * 28 + 6}" rx="8"/>` + s.map((x, i) => { const X = 4 + (i % d.n) * 28 + 14, Y = 4 + Math.floor(i / d.n) * 28 + 14; return (lit && lit.includes(i) ? `<rect class="im-ring" x="${X - 13}" y="${Y - 13}" width="26" height="26" rx="7"/>` : '') + `<circle class="im-lamp${x ? ' on' : ''}" cx="${X}" cy="${Y}" r="9.5"/>` + (x ? `<circle class="im-spark" cx="${X}" cy="${Y}" r="3.2"/>` : ''); }).join(''),
    things: {
      sq: { t: (d, x) => 'odd or even: ' + squareName(d, x), f: (d, s, x) => parity(TR.sum(square(d, x).map(i => s[i]))), lit: (d, s, x) => square(d, x), as: (d, s, x) => oe(TR.sum(square(d, x).map(i => s[i]))), g: 'sq' },
      count: { t: 'how many lamps are lit', f: (d, s) => TR.sum(s), lit: (d, s) => range(s.length).filter(i => s[i]), g: 'all' },
      odd: { t: 'odd or even: all lit lamps together', f: (d, s) => parity(TR.sum(s)), lit: (d, s) => range(s.length).filter(i => s[i]), as: (d, s) => oe(TR.sum(s)), g: 'all' },
      one: { t: 'if the lamp top left is lit', f: (d, s) => !!s[0], lit: () => [0] },
      top: { t: 'how many are lit in the top row', f: (d, s) => TR.sum(s.slice(0, d.n)), lit: d => range(d.n) },
      full: { t: 'how many rows are completely lit', f: (d, s) => range(d.n).filter(q => range(d.n).every(c => s[q * d.n + c])).length, lit: (d, s) => range(s.length).filter(i => range(d.n).every(c => s[Math.floor(i / d.n) * d.n + c])) },
      slant: { t: 'odd or even: the lit lamps from corner to corner', f: (d, s) => parity(TR.sum(range(d.n).map(i => s[i * d.n + i]))), lit: d => range(d.n).map(i => i * d.n + i), as: (d, s) => oe(TR.sum(range(d.n).map(i => s[i * d.n + i]))) }
    },
    words: (d, s) => range(d.n).map(q => s.slice(q * d.n, (q + 1) * d.n).map(x => x ? 'on' : 'off').join(' ')).join(', then '), demo: () => [{ n: 3 }, [1, 0, 1, 1, 1, 0, 0, 1, 1], [1, 0, 1, 0, 0, 1, 0, 1, 1]], name: i => 'panel ' + (i + 1), plural: 'panels', squares
  };

  /* ---------- four plants round a bed ---------- */
  const PLOT = [[34, 58], [90, 58], [90, 118], [34, 118]];
  S.garden = {
    form: 'cards', unit: 'watering', key: (d, s) => s.join(), like: (d, s) => s.map(x => x - Math.min(...s)).join(), done: (d, s) => s.every(x => x === s[0]), near: (d, s) => 1 - TR.sum(s.map(x => Math.max(...s) - x)) / 12,
    moves: (d, s) => range(4).filter(i => s[i] < d.top && s[(i + 1) % 4] < d.top).map(i => [i + '.' + (i + 1) % 4, s.map((x, q) => q === i || q === (i + 1) % 4 ? x + 1 : x)]),
    goals: d => range(d.top + 1).map(x => [x, x, x, x]), tell: (d, s, id) => 'water ' + id.split('.').map(x => LET[x]).sort().join(' and '),
    rule: () => 'Water two plants side by side, never across: both grow one leaf.',
    size: () => [124, 128],
    draw: (d, s, k, lit) => `<path class="im-bed" d="M34 58h56v60h-56z"/>` + s.map((h, i) => { const [x, y] = PLOT[i]; return (lit && lit.includes(i) ? `<rect class="im-ring" x="${x - 20}" y="${y - 50}" width="40" height="58" rx="9"/>` : '') + `<path class="im-stem" d="M${x} ${y}v-${6 + h * 6.5}"/>` + range(h).map(q => `<path class="im-leaf" d="M${x} ${f(y - 5 - q * 6.5)}q${q % 2 ? -13 : 13}-1 ${q % 2 ? -12 : 12}-8q${q % 2 ? 11 : -11} 0 ${q % 2 ? 12 : -12} 8z"/>`).join('') + `<circle class="im-pot" cx="${x}" cy="${y}" r="9"/><text class="im-potno" x="${x}" y="${y + 4}" text-anchor="middle">${LET[i]}</text><text class="im-tall" x="${x + (i === 1 || i === 2 ? 15 : -15)}" y="${y + 4}" text-anchor="middle">${h}</text>`; }).join(''),
    things: {
      cross: { t: 'the leaves of A and C minus those of B and D', f: (d, s) => s[0] + s[2] - s[1] - s[3], lit: () => [0, 2], g: 'cross' },
      even: { t: 'if A and C have as many leaves as B and D', f: (d, s) => s[0] + s[2] === s[1] + s[3], lit: () => [0, 2], g: 'cross' },
      odd: { t: 'odd or even: all leaves together', f: (d, s) => parity(TR.sum(s)), lit: () => range(4), as: (d, s) => oe(TR.sum(s)), g: 'cross' },
      tall: { t: 'how tall the tallest plant is', f: (d, s) => Math.max(...s), lit: (d, s) => range(4).filter(i => s[i] === Math.max(...s)), as: (d, s) => many(Math.max(...s), 'leaf').replace('leafs', 'leaves') },
      same: { t: 'how many plants are equally tall', f: (d, s) => Math.max(...s.map(x => s.filter(y => y === x).length)), lit: () => range(4) },
      left: { t: 'the left side minus the right side', f: (d, s) => s[0] + s[3] - s[1] - s[2], lit: () => [0, 3], as: (d, s) => { const x = s[0] + s[3] - s[1] - s[2]; return x < 0 ? 'minus ' + num(-x) : x ? num(x) : 'zero'; } },
      who: { t: 'which plants have an odd number of leaves', f: (d, s) => s.map(parity), lit: (d, s) => range(4).filter(i => s[i] % 2), as: (d, s) => { const l = range(4).filter(i => s[i] % 2).map(i => LET[i]); return l.length ? list(l) : 'none'; } },
      gap: { t: 'how much taller the tallest is than the smallest', f: (d, s) => Math.max(...s) - Math.min(...s), lit: () => range(4) }
    },
    words: (d, s) => 'leaves round the bed: ' + s.join(', '), demo: () => [{ top: 6 }, [1, 2, 3, 1], [2, 3, 3, 1]], name: i => 'bed ' + (i + 1), plural: 'beds'
  };

  /* ---------- floors to cover with planks ---------- */
  const free = s => { const u = new Set(s.p.flat()); return s.c.filter(x => !u.has(x)); };
  const around = (d, c) => [X(d, c) < d.w - 1 ? c + 1 : -1, X(d, c) ? c - 1 : -1, c + d.w, c - d.w];
  S.tiles = {
    form: 'cards', unit: 'plank', done: (d, s) => s.p.length * 2 === s.c.length, near: (d, s) => s.p.length * 2 / s.c.length, noWay: true,
    key: (d, s) => free(s).join(), goals: (d, s) => [{ c: s.c, p: [s.c.slice()] }],
    /* The first free field gets its plank first, or is left out: enough to find every way of covering, and quick. */
    moves(d, s) { const F = new Set(free(s)), out = s.out || []; let o = []; for (const c of F) { if (out.includes(c)) continue; for (const [t, dir] of [[c + 1, c % d.w < d.w - 1], [c + d.w, true], [c - 1, c % d.w > 0], [c - d.w, true]]) if (dir && F.has(t) && t > c) o.push([c + '.' + t, { c: s.c, p: s.p.concat([[c, t]]) }]); } return o; },
    tell: () => 'lay a plank', rule: () => 'A plank covers two free fields that lie side by side. Planks don’t overlap.',
    size: d => [d.w * 22 + 4, d.h * 22 + 4],
    draw: (d, s, k, lit) => { const at = c => [2 + (c % d.w) * 22, 2 + Math.floor(c / d.w) * 22]; return s.c.map(c => { const [x, y] = at(c); return `<rect class="im-field${lit && lit.includes(c) ? ' glow' : ''}" x="${x + 0.7}" y="${y + 0.7}" width="20.6" height="20.6" rx="2.5"/>`; }).join('') + s.p.filter(l => l.length === 2).map((l, i) => { const [x, y] = at(l[0]), up = l[1] - l[0] !== 1; return `<rect data-k="${k}p${i}" class="im-plank" x="${x + 2.5}" y="${y + 2.5}" width="${up ? 17 : 39}" height="${up ? 39 : 17}" rx="3"/>`; }).join(''); },
    things: {
      lead: { t: 'light minus dark fields, as on a chessboard', f: (d, s) => TR.sum(free(s).map(c => parity(X(d, c) + Y(d, c)) ? 1 : -1)), lit: (d, s) => s.c.filter(c => parity(X(d, c) + Y(d, c))), g: 'odd' },
      equal: { t: 'if light equals dark, as on a chessboard', f: (d, s) => TR.sum(free(s).map(c => parity(X(d, c) + Y(d, c)) ? 1 : -1)) === 0, lit: (d, s) => s.c.filter(c => parity(X(d, c) + Y(d, c))), g: 'odd' },
      odd: { t: 'odd or even: the free fields', f: (d, s) => parity(free(s).length), lit: (d, s) => s.c, as: (d, s) => oe(free(s).length), g: 'odd' },
      count: { t: 'how many fields are free', f: (d, s) => free(s).length, lit: (d, s) => s.c, g: 'n' },
      rows: { t: 'how many rows still have a free field', f: (d, s) => new Set(free(s).map(c => Y(d, c))).size, lit: (d, s) => s.c },
      cols: { t: 'how many columns still have a free field', f: (d, s) => new Set(free(s).map(c => X(d, c))).size, lit: (d, s) => s.c },
      lone: { t: 'how many fields have just one neighbour', f: (d, s) => { const F = new Set(free(s)); return [...F].filter(c => around(d, c).filter(t => F.has(t)).length === 1).length; }, lit: (d, s) => s.c.filter(c => around(d, c).filter(t => s.c.includes(t)).length === 1) }
    },
    words: (d, s) => range(d.h).map(y => range(d.w).map(x => s.c.includes(y * d.w + x) ? 'field' : 'gap').join(' ')).join(', then '), demo: () => [{ w: 3, h: 2 }, { c: [0, 1, 2, 3, 4, 5], p: [[0, 3]] }, { c: [0, 1, 2, 3, 4, 5], p: [[0, 3], [1, 2]] }], name: i => 'floor ' + (i + 1), plural: 'floors'
  };

  /* ---------- the picture ---------- */
  const sys = item => S[item.data.sys], name = (item, i) => item.data.who ? item.data.who + ' ' + LET[i] : sys(item).name(i);
  const svg = (g, d, s, k, lit, tags) => { const [w, h] = g.size(d); return `<svg viewBox="0 0 ${w} ${h}" class="im" aria-hidden="true">${g.draw(d, s, k, lit, tags)}</svg>`; };
  const SIGN = { 1: '<path d="M3 7.5l3 3l5.5-7"/>', 0: '<path d="M3.5 3.5l7 7m0-7l-7 7"/>' }, sign = m => `<svg viewBox="0 0 14 14" aria-hidden="true">${SIGN[m]}</svg>`;
  /* A mark: an empty box until it is tapped or the marks are set, then can or can't. */
  const known = w => w.p === 'step' || !!w.again;
  const tag = (m, sure) => `<span class="im-tag${m ? ' im-yes' : ''}">${m || sure ? sign(m) + (m ? 'can' : 'can’t') : '<i class="im-box"></i>'}</span>`;
  const mark = (w, i) => w.m[i] ? 'can' : known(w) ? 'can’t' : 'not marked';
  const bug = (d, x, y, i, frog) => frog ? `<ellipse class="im-bug b${i}" cx="${x}" cy="${y + 4}" rx="13" ry="10"/><circle class="im-bug b${i}" cx="${x - 7}" cy="${y - 6}" r="4.5"/><circle class="im-bug b${i}" cx="${x + 7}" cy="${y - 6}" r="4.5"/><circle class="im-eye" cx="${x - 7}" cy="${y - 6}" r="1.6"/><circle class="im-eye" cx="${x + 7}" cy="${y - 6}" r="1.6"/>`
    : `<path class="im-leg" d="M${x - 11} ${y + 2}l-6-5M${x - 11} ${y + 7}l-6 1M${x + 11} ${y + 2}l6-5M${x + 11} ${y + 7}l6 1M${x - 8} ${y - 4}l-5-7M${x + 8} ${y - 4}l5-7"/><ellipse class="im-bug b${i}" cx="${x}" cy="${y + 4}" rx="13" ry="9.5"/>`;
  S.board.draw = (d, s, k, lit) => S.board.all(d, [s], { lit, one: true, k });
  /** The board with all four on it. at: where each one stands now. */
  S.board.all = (d, at, o) => {
    const L = o.lit || [], star = (x, y) => `<path class="im-star" d="${range(10).map(i => { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? 6.5 : 14.5; return (i ? 'L' : 'M') + f(x + q * Math.cos(a)) + ' ' + f(y + q * Math.sin(a)); }).join('')}Z"/>`; let h = '';
    for (let c = 0; c < d.w * d.h; c++) { const x = (c % d.w) * 44, y = Math.floor(c / d.w) * 44, hole = (d.hole || []).includes(c); h += hole ? `<ellipse class="im-hole" cx="${x + 22}" cy="${y + 23}" rx="18" ry="14"/><path class="im-rim" d="M${x + 5} ${y + 20}a18 14 0 0 1 34 0"/>` : `<rect class="im-cell${L.includes(c) ? ' glow' : ''}" x="${x + 1.5}" y="${y + 1.5}" width="41" height="41" rx="6"/>`; if (c === d.goal) h += star(x + 22, y + 22); }
    at.forEach((c, i) => {
      const x = (c % d.w) * 44 + 22, y = Math.floor(c / d.w) * 44 + 21, m = o.m ? o.m[i] : null, frog = d.leap[1] && d.leap[0] !== d.leap[1];
      const g = `<g data-k="bug${o.k || ''}${i}">${bug(d, x, y, i, frog)}<text class="im-let" x="${x}" y="${y + 9}" text-anchor="middle">${o.one && d.demo ? '' : LET[i]}</text></g>` + (m === null ? '' : `<g class="im-badge${m ? ' im-yes' : ''}" transform="translate(${x + 7} ${y - 21})"><rect width="14" height="14" rx="4"/>${m || o.sure ? SIGN[m] : ''}</g>`);
      h += o.live ? `<g data-do="s${i}" aria-label="${o.name(i)}" aria-pressed="${!!m}">${g}<rect class="im-hit" x="${x - 22}" y="${y - 21}" width="44" height="44"/></g>` : g;
    });
    return h;
  };
  /** The goal, with the numbers of the places under it where the texts use them. */
  const target = (item, lit) => { const g = sys(item), d = item.data.d, [w, h] = g.size(d), l = g.heads ? g.heads(d) : []; return `<svg viewBox="0 0 ${w} ${h + (l.length ? 14 : 0)}" class="im" aria-hidden="true">${g.goal ? g.goal(d, lit) : g.draw(d, item.data.show, 'g', lit)}${l.map((t, i) => `<text class="im-place" x="${f((i + 0.5) * w / l.length)}" y="${h + 12}" text-anchor="middle">${t}</text>`).join('')}</svg>`; };
  /* What stands in the place of start i. id: the thing that is being talked about. */
  const inside = (item, i, s, id) => { const t = id ? thing(item.data.sys, id) : null; return svg(sys(item), item.data.d, s, 'r' + i + '-', t ? t.lit(item.data.d, s) : null, t ? t.tags(item.data.d, s) : null); };
  const board = (item, at, w, lit, live) => `<svg viewBox="0 0 ${item.data.d.w * 44} ${item.data.d.h * 44}" class="im">${S.board.all(item.data.d, at, { m: w.m, sure: known(w), lit, live, name: i => cap(name(item, i)) + ': ' + mark(w, i) })}</svg>`;

  /* ---------- the second question ---------- */
  /** What is asked after these marks: always about something the player has marked that way. */
  function step(item, m) {
    const D = item.data, row = want => D.order.find(i => m[i] === want), n = row(0), y = row(1);
    const why = i => ({ kind: 'why', row: i, o: D.reasons[i].o.map(t => ({ id: 'y' + t, text: thing(D.sys, t).text(D.d) })), right: D.reasons[i].right === null ? null : 'y' + D.reasons[i].right });
    const go = i => ({ kind: 'way', row: i, o: D.ways[i].o.map(x => ({ id: 'w' + x, text: sys(item).tell(D.d, D.starts[i], x) })), right: D.ways[i].right === null ? null : 'w' + D.ways[i].right });
    if (D.kind === 'why' && D.reasons && n !== undefined) return why(n);
    if (D.ways && y !== undefined) return go(y);
    if (D.reasons && n !== undefined) return why(n);
    return null;
  }
  const after = (item, i, id) => sys(item).moves(item.data.d, item.data.starts[i]).find(x => x[0] === id)[1];

  /* ---------- one move, shown ---------- */
  const shot = (s, n, word, no) => `<span class="im-shot" style="flex:${n} 1 0"><span class="im-pic">${s}</span>${word ? `<em class="${no ? 'im-not' : 'im-may'}">${sign(no ? 0 : 1)}${word}</em>` : ''}</span>`;
  const arrow = unit => `<span class="im-to"><em>one ${unit}</em><svg viewBox="0 0 30 20" aria-hidden="true"><path d="M2 10h22M17 3l8 7l-8 7"/></svg></span>`;
  function example(item) {
    const D = item.data, g = sys(item); if (D.sys === 'drops') return melts();
    const [d, a, b] = g.demo(D.d), n = d.n || 3, one = shot(svg(g, d, a, 'd', null), n, D.sys === 'seats' ? 'may swap' : ''), two = shot(svg(g, Object.assign({}, d, { arc: null }), b, 'e', null), n, D.sys === 'seats' ? ' ' : '');
    if (D.sys !== 'seats') return one + arrow(g.unit) + two;
    const k = D.d.gap, no = LET.slice(0, k).split('');                                       // and a pair that may not
    return one + arrow(g.unit) + two.replace(/<em[^]*<\/em>/, '<em>&nbsp;</em>').replace(/viewBox="0 0 (\d+) 40"/, 'viewBox="0 0 $1 53"') + shot(svg(g, { n: k, gap: k, arc: [0, k - 1] }, no, 'n', null), k, 'may not', true);
  }

  const P = TR.place({
    id: 'impossible', name: 'Impossible?', version: 2,
    how: 'Tap those that can reach the goal with the move shown, then “Next”. One more question follows. Both answers are checked together.',
    levels: ['Easy to try', 'Well hidden', 'Something else', 'Only some places', 'Looks hopeless', 'It stays, and yet …'],
    ideas: [], script: {}, systems: S, reach, far, way, attempt, stays, fits, steps, step, value, thing,
    controls: () => ({
      ask: 'Goal: a crab on the star.', answer: { m: [1, 0], s: 'w1,0' },
      data: { sys: 'board', who: 'crab', d: { w: 4, h: 2, leap: [1, 0], goal: 3, hole: [1, 5] }, starts: [2, 0], can: [1, 0], order: [0, 1], kind: 'way', one: 1, reasons: null, ways: [{ o: ['1,0', '0,1'], right: '1,0' }, { o: ['0,1'], right: null }], why: 'Crab A has a way to the star. Crab B is shut in by holes.', good: 'Crab A is there. Crab B is shut in by holes.' },
      guide: [{ say: 'Crab A has a way to the star. Tap crab A.', at: 's0' }, { say: 'Holes shut crab B in, so B gets no mark. Tap Next.', at: 'main' }, { say: 'Which first step brings crab A to the star?', at: 'o0' }, { say: 'Check looks at both answers together.', at: 'main' }]
    }),
    start: item => ({ p: 'mark', m: item.data.starts.map(() => 0), set: [], s: null }),
    plate(item, w, b) {
      const D = item.data, g = sys(item), n = D.starts.length, q = w.p === 'step' ? step(item, w.m) : null, picked = q && w.s ? w.s.slice(1) : null, live = w.p === 'mark';
      const id = i => q && q.kind === 'why' && picked && q.row === i ? picked : null, now = i => q && q.kind === 'way' && picked && q.row === i ? after(item, i, picked) : D.starts[i];
      const rule = `<p class="im-rule">${g.rule(D.d)}</p>`, lit = (i, s) => id(i) ? thing(D.sys, id(i)).lit(D.d, s) : null, roomy = (need, most) => Math.floor(b.h < need ? need + 24 : Math.min(b.h, most));      // too small a box: keep the size, whoever asked scales it
      if (g.form === 'board') return `<div class="im-plate-board" style="width:${b.w}px;height:${roomy(46 + D.d.h * 36, 60 + Math.min(b.w, 460) * D.d.h / D.d.w)}px">${rule}<div data-at="all">${board(item, D.starts.map((_, i) => now(i)), w, q ? lit(q.row, D.starts[q.row]) : null, live)}</div></div>`;
      const start = i => `<button class="im-start${q && q.row === i ? ' im-asked' : ''}${q && q.row !== i ? ' im-rest' : ''}" data-do="s${i}" aria-pressed="${!!w.m[i]}" aria-label="${cap(name(item, i))}: ${mark(w, i)}"><b class="im-no">${i + 1}</b><span class="im-pic" data-at="s${i}">${inside(item, i, now(i), id(i))}</span>${tag(w.m[i], known(w))}</button>`;
      const goal = `<span class="im-pic" data-at="goal">${D.show ? target(item, q && id(q.row) && !g.goal ? lit(q.row, D.show) : null) : ''}</span>`, flag = `<span class="im-flag">goal${D.note ? `: ${D.note}` : ''}</span>`;
      if (g.form === 'rows') return `<div class="im-rows" style="width:${b.w}px;height:${roomy(62 + n * 50, 58 + (n + 1) * Math.min(78, b.w * 0.2))}px;--n:${n}">${rule}<div class="im-goal">${flag}${goal}</div>${D.starts.map((_, i) => start(i)).join('')}</div>`;
      return `<div class="im-cards" style="width:${b.w}px;height:${roomy(70 + Math.ceil(n / 2) * 92, 90 + Math.ceil(n / 2) * Math.min(190, b.w * 0.5))}px"><div class="im-top"><div class="im-goal">${flag}${goal}</div>${rule}</div>${D.starts.map((_, i) => start(i)).join('')}</div>`;
    },
    /* The lower part always holds the question that is open now; the line above it says what the goal is. */
    tools(item, w) {
      const g = sys(item), D = item.data, all = D.who ? D.who + 's' : g.plural;
      if (w.p === 'mark') return `<div data-at="q" class="im-low"><p>${D.one ? `Which ${all.slice(0, -1)} can get there? Tap it.` : `Which ${all} can get there? Tap them.`}</p><div class="im-demo">${example(item)}</div></div>`;
      const q = step(item, w.m); if (!q) return '<div data-at="q" class="im-low"><p>You say that all of them can. Tap Check.</p></div>';
      return `<div data-at="q" class="im-low"><p>You say ${name(item, q.row)} ${q.kind === 'why' ? 'can’t. What proves it?' : 'can. Start its shortest way:'}</p><div class="im-opts">${q.o.map((o, i) => (w.no || []).includes(o.id) ? `<button class="card-btn" disabled>${o.text}</button>` : `<button class="card-btn${w.s === o.id ? ' on' : ''}" data-do="o${i}" aria-pressed="${w.s === o.id}">${o.text}</button>`).join('')}</div></div>`;
    },
    toolsHeight: (item, v) => v.wide ? 148 : v.h < 600 ? 132 : 180,
    tap(item, w, id) {
      if (w.p === 'mark') {
        if (id === 'main') return Object.assign({}, w, { p: 'step', s: null, fixed: true });   // the answers on offer may help to find the marks, so there is no way back
        const i = +id.slice(1); if (id[0] !== 's' || w.set.includes(i)) return w;
        return Object.assign({}, w, { m: w.m.map((x, k) => k === i ? 1 - x : x) });
      }
      if (id[0] !== 'o') return w;
      const o = step(item, w.m).o[+id.slice(1)]; return !o || w.s === o.id || (w.no || []).includes(o.id) ? w : Object.assign({}, w, { s: o.id });
    },
    main(item, w) { return w.p === 'mark' ? { label: 'Next', ready: w.m.some(Boolean), final: false, why: 'Tap at least one that can get there.' } : { label: 'Check', ready: !!w.s || !step(item, w.m), final: true, why: 'Tap one of the answers first.' }; },
    keys(item, w) { const o = {}, q = w.p === 'step' ? step(item, w.m) : null; (q ? q.o : item.data.starts).forEach((_, i) => { o[i + 1] = (q ? 'o' : 's') + i; }); return o; },
    value: (item, w) => ({ m: w.m, s: w.p === 'step' ? w.s : null }),
    fill: (item, a) => ({ p: 'step', m: a.m, set: [], s: a.s, fixed: true }),
    judge(item, a) { const q = step(item, a.m); return { right: TR.same(a.m, item.data.can) && !!q && q.right !== null && a.s === q.right }; },
    same: (item, a, b) => TR.same(a, b) || (TR.same(a.m, b.m) && !TR.same(a.m, item.data.can)),
    refuted(item, a) { if (this.judge(item, a).right) return null; const i = a.m.findIndex((x, k) => x !== item.data.can[k]), q = step(item, a.m); return { at: sys(item).form === 'board' ? 'all' : 's' + (i >= 0 ? i : q ? q.row : 0) }; },
    /* A walk of start i as steps of the run. id: the thing that glows on the way. */
    walk(item, i, states, m, id, last) {
      const D = item.data, all = sys(item).form === 'board';
      return states.map((s, k) => ({ at: all ? 'all' : 's' + i, show: all ? board(item, D.starts.map((x, j) => j === i ? s : x), { m, p: 'step' }, id ? thing(D.sys, id).lit(D.d, s) : null) : inside(item, i, s, id), ok: !(last === false && k === states.length - 1), t: 'w' + i + '.' + k }));
    },
    run(item, a) {
      const D = item.data, g = sys(item), wrong = a.m.findIndex((x, i) => x !== D.can[i]), unit = g.unit, q = step(item, a.m), all = D.starts.map((_, i) => i);
      if (wrong >= 0) {
        const can = D.can[wrong], states = can ? way(D.sys, D.d, D.starts[wrong]) : attempt(D.sys, D.d, D.starts[wrong]), m = a.m.map((x, i) => i === wrong ? can : x), who = cap(name(item, wrong)), steps = this.walk(item, wrong, can ? states : [D.starts[wrong]].concat(states.slice(1)), a.m, null, false);
        steps.push({ at: 'q', show: `<p>First the marks. The second question comes after them.</p>`, second: true, ok: false, t: steps[steps.length - 1].t });
        return { end: 'breaks', say: can ? `${who} can: ${many(states.length - 1, unit)}, and it is done.` : states.length < 2 ? `${who} can’t move at all.` : g.near(D.d, states[states.length - 1]) >= g.near(D.d, way(D.sys, D.d, D.starts[wrong]).pop()) - 1e-9 ? `${who} can’t. This is as near as it gets.` : `${who} can’t. It never gets nearer than it was.`, steps, work: { p: 'mark', m, set: [wrong], s: null, again: 1 } };
      }
      if (!this.judge(item, a).right) {
        const i = q.row, s = D.starts[i], work = { p: 'step', m: a.m, set: all, s: null, no: [a.s], fixed: true }, id = a.s.slice(1);
        if (q.kind === 'way') {
          const t = after(item, i, id), n = far(D.sys, D.d, t), best = far(D.sys, D.d, s);
          return { end: 'breaks', say: n < 0 ? `After that, ${name(item, i)} can’t any more.` : `That takes ${many(n + 1, unit)}. ${cap(num(best))} ${best === 1 ? 'is' : 'are'} enough.`, steps: this.walk(item, i, [t].concat(way(D.sys, D.d, t).slice(1, 6)), a.m, null, false), work };
        }
        const x = thing(D.sys, id);
        if (stays(D.sys, D.d, id, s)) return { end: 'breaks', say: 'That never changes, but the goal has it too.', steps: this.walk(item, i, [s], a.m, id, true).concat([{ at: g.form === 'board' ? 'all' : 'goal', show: g.form === 'board' || !D.show || g.goal ? null : target(item, x.lit(D.d, D.show)), ok: false }]), work };
        const v = value(D.sys, D.d, id, s), m = reach(D.sys, D.d, s), e = [...m.values()].find(k => value(D.sys, D.d, id, k.s) !== v), was = x.as(D.d, s), is = x.as(D.d, e.s);
        const long = `${e.n === 1 ? 'One' : cap(num(e.n))} ${unit}${e.n === 1 ? ' changes' : 's change'} it: first ${was}, then ${is}.`;
        return { end: 'breaks', say: was !== is && long.length <= 56 ? long : `${e.n === 1 ? `One ${unit}` : cap(many(e.n, unit))}, and it is not the same any more.`, steps: this.walk(item, i, back(m, e), a.m, id, false), work };
      }
      const i = q.kind === 'way' ? q.row : D.can.indexOf(1), s = D.starts[i]; let states = way(D.sys, D.d, s);
      if (q.kind === 'way') { const t = after(item, i, a.s.slice(1)); states = [s].concat(way(D.sys, D.d, t)); }
      return { end: 'right', say: D.good, steps: this.walk(item, i, states, a.m, this.key(item)), work: this.fill(item, a) };
    },
    /** What proves it, for the first one that can't. */
    key(item) { const D = item.data, i = D.order.find(k => !D.can[k]); return i === undefined || !D.reasons ? null : D.reasons[i].right; },
    tell(item) {
      const D = item.data, i = D.can.indexOf(1), n = D.can.indexOf(0), id = this.key(item), a = this.walk(item, i, way(D.sys, D.d, D.starts[i]), D.can, id), b = n < 0 ? [] : this.walk(item, n, attempt(D.sys, D.d, D.starts[n]).slice(0, 4), D.can, id);
      return { say: this.why(item), steps: a.concat(b), work: this.fill(item, item.answer) };
    },
    why: item => item.data.why,
    words(item, w) { const D = item.data, g = sys(item), q = w.p === 'step' ? step(item, w.m) : null; return g.rule(D.d) + ' ' + item.ask + ' ' + D.starts.map((s, i) => `${cap(name(item, i))}: ${g.words(D.d, s)}, ${mark(w, i)}.`).join(' ') + (D.show && !g.goal && g.form !== 'board' ? ` On top: ${g.words(D.d, D.show)}.` : g.form === 'board' ? ` The star: ${g.words(D.d, D.d.goal)}.` : '') + (q ? ` Now about ${name(item, q.row)}.` : ''); },
    thumb(item, b) {
      const D = item.data, g = sys(item), [w, h] = g.form === 'board' ? [D.d.w * 44, D.d.h * 44] : g.size(D.d), n = D.starts.length, W = 160, H = 72;
      if (g.form === 'board') return `<svg viewBox="0 0 ${w} ${h}" width="${b.w}" height="${b.h}" class="im">${S.board.all(D.d, D.starts, { m: D.can, sure: true })}</svg>`;
      const cols = g.form === 'rows' ? 1 : n, rows = g.form === 'rows' ? n : 1, cw = W / cols, ch = H / rows, k = Math.min((cw - (cols === 1 ? 20 : 6)) / w, (ch - (cols === 1 ? 2 : 16)) / h);
      return `<svg viewBox="0 0 ${W} ${H}" width="${b.w}" height="${b.h}" class="im">${D.starts.map((s, i) => { const x = cols === 1 ? 2 : i * cw + (cw - w * k) / 2, y = cols === 1 ? i * ch + (ch - h * k) / 2 : 1; return `<g transform="translate(${f(x)} ${f(y)}) scale(${f(k)})">${g.draw(D.d, s, 't' + i, null)}</g><g class="im-badge${D.can[i] ? ' im-yes' : ''}" transform="translate(${f(cols === 1 ? 145 : i * cw + cw / 2 - 6)} ${f(cols === 1 ? i * ch + ch / 2 - 7 : H - 14)})"><rect width="14" height="14" rx="4"/>${SIGN[D.can[i]]}</g>`; }).join('')}</svg>`;
    }
  });
  const melts = () => [[0, 0, 0], [1, 1, 0], [0, 1, 1]].map(([a, b, c]) => `<svg viewBox="0 0 96 36" class="im im-melt" aria-hidden="true">${drop(14, 20, a, 'm', 9)}${drop(34, 20, b, 'n', 9)}<path class="im-toline" d="M50 20h16M60 14l7 6l-7 6"/>${drop(82, 20, c, 'o', 9)}</svg>`).join('');
  P.num = num; P.many = many; P.range = range; P.pairsOf = pairs;
})();
