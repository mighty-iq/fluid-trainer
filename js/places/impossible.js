/* Impossible?: four starts under the same moves. Which can reach the goal? Then one step more: the reason for one marked "can't" or the first move for one marked "can".
   A system is { form: rows | cards | board, key(d, s), moves(d, s) → [[id, next]], done(d, s), near(d, s) → 0..1 (how finished it looks), size(d) → [w, h], draw(d, s, k, lit) → svg inside,
   things: { id: [text, f(d, s), lit?(d, s)] }  something that could stay the same, rule(d), unit, tell(d, s, move) → words for a move, words(d, s), demo(d) → [d, before, after], name(i) }.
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
  /** The states on the shortest way to the goal, or to the state that looks nearest to it. */
  function way(name, d, s) {
    const m = reach(name, d, s), g = S[name]; let best = null;
    for (const e of m.values()) { if (g.done(d, e.s)) { best = e; break; } const v = g.near(d, e.s); if (!best || v > best.v + 1e-9) best = Object.assign({ v }, e); }
    const o = []; for (let e = best; e; e = e.from === null ? null : m.get(e.from)) o.unshift(e.s);
    return o;
  }
  const value = (name, d, id, s) => JSON.stringify(S[name].things[id][1](d, s));
  /** Does this thing stay the same in everything that can be reached from s? Tested on every state and every move. */
  const stays = (name, d, id, s) => { const v = value(name, d, id, s); for (const e of reach(name, d, s).values()) if (value(name, d, id, e.s) !== v) return false; return true; };
  /** Can a finished state have this value? */
  const fits = (name, d, id, s) => (S[name].goals ? S[name].goals(d, s) : [d.goal]).some(t => value(name, d, id, t) === value(name, d, id, s));

  /* ---------- people on seats ---------- */
  const LET = 'ABCDEF', person = (k, x, y, a, sit) => { const i = LET.indexOf(a); return `<g data-k="${k}${a}"><path class="im-body p${i}" d="M${f(x - 16)} ${f(y + 15)}c0-12 5-16 16-16s16 4 16 16z"/><circle class="im-body p${i}" cx="${f(x)}" cy="${f(y - 8)}" r="7.5"/><text class="im-let" x="${f(x)}" y="${f(y + 12)}" text-anchor="middle">${a}</text></g>`; };
  const pairs = d => { const o = []; for (let i = 0; i < d.n; i++) { const j = i + d.gap; if (j < d.n) o.push([i, j]); else if (d.ring) o.push([j % d.n, i]); } return o; };
  const between = d => d.gap === 2 ? 'one person sits' : 'two people sit', col = (d, c) => range(d.n).filter(i => i % d.gap === c);
  const list = l => l.length === 1 ? String(l[0]) : l.slice(0, -1).join(', ') + ' and ' + l[l.length - 1];
  S.seats = {
    form: 'rows', unit: 'swap', key: (d, s) => s.join(''), done: (d, s) => s.join('') === d.goal.join(''),
    near: (d, s) => s.filter((x, i) => x === d.goal[i]).length / d.n, end: d => d.goal,
    moves: (d, s) => pairs(d).map(([i, j]) => [i + '.' + j, swap(s, i, j, s[j], s[i])]),
    tell: (d, s, id) => { const [i, j] = id.split('.').map(Number); return [s[i], s[j]].sort().join(' and ') + ' swap'; },
    rule: d => `Two may swap seats if exactly ${between(d)} between them.`,
    size: d => [d.n * 40, 40],
    draw: (d, s, k, lit) => range(d.n).map(i => `<rect class="im-seat${lit && lit.includes(i) ? ' glow' : ''}" x="${i * 40 + 1.5}" y="1.5" width="37" height="37" rx="8"/>`).join('') + s.map((a, i) => person(k, i * 40 + 20, 21, a)).join(''),
    things: {
      c0: [d => 'who sits on seats ' + list(col(d, 0).map(i => i + 1)), (d, s) => col(d, 0).map(i => s[i]).sort(), d => col(d, 0)],
      c2: [d => 'who sits on seats ' + list(col(d, 2).map(i => i + 1)), (d, s) => col(d, 2).map(i => s[i]).sort(), d => col(d, 2)],
      c1: [d => 'who sits on seats ' + list(col(d, 1).map(i => i + 1)), (d, s) => col(d, 1).map(i => s[i]).sort(), d => col(d, 1)],
      mid: [d => d.n % 2 ? 'who sits in the middle' : 'who sits on the two middle seats', (d, s) => s.slice(Math.floor((d.n - 1) / 2), Math.floor(d.n / 2) + 1).sort(), d => range(d.n).slice(Math.floor((d.n - 1) / 2), Math.floor(d.n / 2) + 1)],
      right: ['how many sit where they should', (d, s) => s.filter((x, i) => x === d.goal[i]).length, (d, s) => range(d.n).filter(i => s[i] === d.goal[i])],
      nextB: ['who sits next to B', (d, s) => { const i = s.indexOf('B'); return [s[i - 1], s[i + 1]].filter(Boolean).sort(); }, (d, s) => { const i = s.indexOf('B'); return [i - 1, i + 1].filter(x => x >= 0 && x < d.n); }],
      ends: ['who sits on the two ends', (d, s) => [s[0], s[d.n - 1]].sort(), d => [0, d.n - 1]],
      nextA: ['how far apart A and B sit', (d, s) => Math.abs(s.indexOf('A') - s.indexOf('B')), (d, s) => [s.indexOf('A'), s.indexOf('B')]]
    },
    words: (d, s) => s.join(' '), demo: () => [{ n: 3, gap: 2 }, ['A', 'B', 'C'], ['C', 'B', 'A']], name: i => 'row ' + (i + 1), heads: d => range(d.n).map(i => i + 1)
  };
  /* The same people round a table. */
  const round = (d, i) => { const a = -Math.PI / 2 + i * 2 * Math.PI / d.n; return [60 + 41 * Math.cos(a), 58 + 41 * Math.sin(a)]; };
  S.table = Object.assign({}, S.seats, {
    form: 'cards', name: i => 'table ' + (i + 1), size: () => [120, 116],
    rule: d => `Two at the table may swap if exactly ${between(d)} between them.`,
    draw: (d, s, k, lit) => `<circle class="im-table" cx="60" cy="58" r="24"/>` + range(d.n).map(i => { const [x, y] = round(d, i); return `<circle class="im-seat${lit && lit.includes(i) ? ' glow' : ''}" cx="${f(x)}" cy="${f(y)}" r="16.5"/>`; }).join('') + s.map((a, i) => { const [x, y] = round(d, i); return `<g data-k="${k}${a}"><circle class="im-body p${LET.indexOf(a)}" cx="${f(x)}" cy="${f(y)}" r="13"/><text class="im-let" x="${f(x)}" y="${f(y + 4.6)}" text-anchor="middle">${a}</text></g>`; }).join(''),
    things: {
      c0: ['who sits on every second seat', (d, s) => col(d, 0).map(i => s[i]).sort(), d => col(d, 0)],
      top: ['who sits at the top', (d, s) => s[0], () => [0]],
      right: S.seats.things.right,
      nextB: ['who sits beside B', (d, s) => { const i = s.indexOf('B'); return [s[(i + d.n - 1) % d.n], s[(i + 1) % d.n]].sort(); }, (d, s) => { const i = s.indexOf('B'); return [(i + d.n - 1) % d.n, (i + 1) % d.n]; }],
      apart: ['how far apart A and B sit', (d, s) => { const x = Math.abs(s.indexOf('A') - s.indexOf('B')); return Math.min(x, d.n - x); }, (d, s) => [s.indexOf('A'), s.indexOf('B')]]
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
      odd: ['odd or even: the cups upside down', (d, s) => (d.n - TR.sum(s)) % 2, (d, s) => range(d.n).filter(i => !s[i])],
      count: ['how many are upside down', (d, s) => d.n - TR.sum(s), (d, s) => range(d.n).filter(i => !s[i])],
      first: ['which way the first cup stands', (d, s) => s[0], () => [0]],
      ends: ['if the first and the last stand alike', (d, s) => s[0] === s[d.n - 1], d => [0, d.n - 1]],
      twins: ['how many neighbours stand alike', (d, s) => s.filter((x, i) => i && x === s[i - 1]).length, d => range(d.n)],
      more: ['if more stand up than upside down', (d, s) => TR.sum(s) * 2 > d.n, (d, s) => range(d.n).filter(i => s[i])]
    },
    words: (d, s) => s.map(x => x ? 'up' : 'down').join(' '), demo: d => { const a = range(d.near || d.k === 2 ? 3 : 4).map(i => i ? i % 2 : 1), n = a.length; return [{ n, k: d.k }, a, a.map((x, i) => i >= n - d.k ? 1 - x : x)]; }, name: i => 'row ' + (i + 1), heads: d => range(d.n).map(i => i + 1)
  };

  /* ---------- a jumper on a board: four of them on one board ---------- */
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
      tint: ['the colour of its field on a chessboard', (d, s) => (s % d.w + Math.floor(s / d.w)) % 2, (d, s) => range(d.w * d.h).filter(i => (i % d.w + Math.floor(i / d.w)) % 2 === (s % d.w + Math.floor(s / d.w)) % 2)],
      odd: ['odd or even: its row and its column', (d, s) => [s % d.w % 2, Math.floor(s / d.w) % 2], (d, s) => range(d.w * d.h).filter(i => i % d.w % 2 === s % d.w % 2 && Math.floor(i / d.w) % 2 === Math.floor(s / d.w) % 2)],
      edge: ['if it stands at the edge', (d, s) => s % d.w === 0 || s % d.w === d.w - 1 || s < d.w || s >= d.w * (d.h - 1), d => range(d.w * d.h).filter(i => i % d.w === 0 || i % d.w === d.w - 1 || i < d.w || i >= d.w * (d.h - 1))],
      row: ['how far down it stands', (d, s) => Math.floor(s / d.w), (d, s) => range(d.w).map(i => Math.floor(s / d.w) * d.w + i)],
      col: ['how far left it stands', (d, s) => s % d.w, (d, s) => range(d.h).map(i => i * d.w + s % d.w)],
      dist: ['how far it is from the star', (d, s) => Math.abs(s % d.w - d.goal % d.w) + Math.abs(Math.floor(s / d.w) - Math.floor(d.goal / d.w)), (d, s) => [s, d.goal]]
    },
    words: (d, s) => `column ${s % d.w + 1}, row ${Math.floor(s / d.w) + 1}`, demo: d => { const [a, b] = d.leap, e = { w: a === b ? 2 : b ? 3 : 3, h: b === 0 ? 1 : a === b ? 2 : Math.max(a, b) + 1, leap: d.leap, goal: -1, demo: true }; if (b > a) e.w = 2; return b > a ? [e, (e.h - 1) * 2, 1] : [e, e.w * (e.h - 1), b === 0 ? a : 1]; }, name: i => (S.board.who || 'crab') + ' ' + LET[i]
  };

  /* ---------- drops that melt together ---------- */
  const drop = (x, y, dark, k, r) => `<g data-k="${k}"><path class="im-drop${dark ? ' dark' : ''}" d="M${f(x)} ${f(y - r * 1.35)}c${f(r * 0.7)} ${f(r * 0.95)} ${f(r)} ${f(r * 1.2)} ${f(r)} ${f(r * 1.65)}a${r} ${r} 0 0 1-${2 * r} 0c0-${f(r * 0.45)} ${f(r * 0.3)}-${f(r * 0.7)} ${r}-${f(r * 1.65)}z"/></g>`;
  S.drops = {
    form: 'rows', unit: 'move', key: (d, s) => TR.sum(s.map(x => x[1])) + '/' + s.length, done: (d, s) => s.length === 1 && !s[0][1], near: (d, s) => s.filter(x => !x[1]).length / s.length - s.length * 0.01,
    moves: (d, s) => { const o = []; for (let i = 0; i < s.length; i++) for (let j = i + 1; j < s.length; j++) o.push([i + '.' + j, s.filter((_, k) => k !== j).map((x, k) => k === i ? [s[j][0], s[i][1] ^ s[j][1]] : x)]); return o; },
    goals: () => [[[0, 0]]], quick: (d, s) => TR.sum(s.map(x => x[1])) % 2 ? -1 : s.length - 1, tell: () => 'two melt', rule: () => 'Two alike melt into a light drop, two different ones into a dark one.',
    size: () => [7 * 32, 38], draw: (d, s, k, lit) => s.map((x, i) => { const X = 112 + (i - (s.length - 1) / 2) * 32; return (lit && lit.includes(i) ? `<rect class="im-ring" x="${f(X - 14.5)}" y="1" width="29" height="36" rx="8"/>` : '') + drop(X, 20, x[1], k + x[0], 10); }).join(''),
    things: {
      odd: ['odd or even: the dark drops', (d, s) => TR.sum(s.map(x => x[1])) % 2, (d, s) => range(s.length).filter(i => s[i][1])],
      dark: ['how many dark drops there are', (d, s) => TR.sum(s.map(x => x[1])), (d, s) => range(s.length).filter(i => s[i][1])],
      all: ['odd or even: all drops', (d, s) => s.length % 2, (d, s) => range(s.length)],
      light: ['odd or even: the light drops', (d, s) => s.filter(x => !x[1]).length % 2, (d, s) => range(s.length).filter(i => !s[i][1])],
      more: ['which colour has more drops', (d, s) => Math.sign(TR.sum(s.map(x => x[1])) * 2 - s.length), (d, s) => range(s.length)]
    },
    words: (d, s) => s.map(x => x[1] ? 'dark' : 'light').join(' '), demo: () => null, name: i => 'row ' + (i + 1), noWay: true
  };

  /* ---------- hands that turn in pairs ---------- */
  const DIR = ['up', 'right', 'down', 'left'];
  S.dials = {
    form: 'rows', unit: 'move', key: (d, s) => s.join(''), done: (d, s) => s.every(x => !x), near: (d, s) => s.filter(x => !x).length / d.n, end: d => range(d.n).map(() => 0), goals: d => [range(d.n).map(() => 0)],
    moves: (d, s) => range(d.n - 1).flatMap(i => [[i + 'r', swap(s, i, i + 1, (s[i] + 1) % 4, (s[i + 1] + 3) % 4)], [i + 'l', swap(s, i, i + 1, (s[i] + 3) % 4, (s[i + 1] + 1) % 4)]]),
    tell: (d, s, id) => { const i = +id[0]; return `hand ${i + 1} right, hand ${i + 2} left`.replace(...(id[1] === 'r' ? ['', ''] : [/right(.*)left/, 'left$1right'])); },
    rule: () => 'Two neighbours turn a quarter at once: one right, one left.',
    size: d => [d.n * 42, 42], draw: (d, s, k, lit) => s.map((x, i) => `<g transform="translate(${i * 42 + 21} 21)"><circle class="im-dial${lit && lit.includes(i) ? ' glow' : ''}" r="18"/><path class="im-tick" d="M0-18v4M18 0h-4M0 18v-4M-18 0h4"/><g transform="rotate(${x * 90})"><path class="im-hand" d="M-2.5 6h5v-12h4.500l-7-8l-7 8h4.500z"/></g></g>`).join(''),
    things: {
      sum: ['all turns added up, no full rounds', (d, s) => TR.sum(s) % 4, d => range(d.n)],
      up: ['how many point up', (d, s) => s.filter(x => !x).length, (d, s) => range(d.n).filter(i => !s[i])],
      ends: ['if the first and the last point alike', (d, s) => s[0] === s[d.n - 1], d => [0, d.n - 1]],
      kinds: ['how many directions there are', (d, s) => new Set(s).size, d => range(d.n)],
      side: ['how many point to the side', (d, s) => s.filter(x => x % 2).length, (d, s) => range(d.n).filter(i => s[i] % 2)]
    },
    words: (d, s) => s.map(x => DIR[x]).join(' '), demo: () => [{ n: 2 }, [0, 0], [1, 3]], name: i => 'row ' + (i + 1), heads: d => range(d.n).map(i => i + 1)
  };

  /* ---------- beads in bowls ---------- */
  S.bowls = {
    form: 'rows', unit: 'move', key: (d, s) => s.map(x => x.length).join(), done: (d, s) => s.every(x => x.length === s[0].length), near: (d, s) => { const l = s.map(x => x.length); return 1 - (Math.max(...l) - Math.min(...l)) / TR.sum(l); },
    moves: (d, s) => range(d.n).flatMap(i => range(d.n).filter(j => j !== i && s[i].length >= d.k && s[j].length + d.k <= 10).map(j => [i + '.' + j, s.map((x, q) => q === i ? x.slice(0, -d.k) : q === j ? x.concat(s[i].slice(-d.k)) : x)])),
    goals: d => range(6).filter(Boolean).map(x => range(d.n).map(() => range(x))),
    end: (d, s) => { const t = TR.sum(s.map(x => x.length)); return t % d.n ? null : range(d.n).map(() => range(t / d.n)); },
    tell: (d, s, id) => { const [i, j] = id.split('.').map(Number); return `from bowl ${i + 1} to bowl ${j + 1}`; },
    rule: d => `One move: take ${d.k === 1 ? 'one bead' : 'two beads'} out of a bowl and put ${d.k === 1 ? 'it' : 'both'} into another.`,
    size: d => [d.n * 64, 42], draw: (d, s, k, lit) => s.map((l, i) => { const x = i * 64 + 32; return `<path class="im-bowl${lit && lit.includes(i) ? ' glow' : ''}" d="M${x - 29} 8h58c0 20-9 32-20 32h-18c-11 0-20-12-20-32z"/>` + l.map((b, j) => `<circle data-k="${k}${b}" class="im-bead" cx="${f(x + ((j % 5) - (Math.min(l.length - Math.floor(j / 5) * 5, 5) - 1) / 2) * 9.6)}" cy="${f(33 - Math.floor(j / 5) * 9.6)}" r="4.4"/>`).join(''); }).join(''),
    things: {
      all: ['how many beads there are in all', (d, s) => TR.sum(s.map(x => x.length)), d => range(d.n)],
      odd: ['which bowls hold an odd number', (d, s) => s.map(x => x.length % 2), (d, s) => range(d.n).filter(i => s[i].length % 2)],
      full: ['the number in the fullest bowl', (d, s) => Math.max(...s.map(x => x.length)), (d, s) => range(d.n).filter(i => s[i].length === Math.max(...s.map(x => x.length)))],
      lead: ['the first bowl minus the last one', (d, s) => s[0].length - s[d.n - 1].length, d => [0, d.n - 1]],
      same: ['how many bowls hold the same', (d, s) => d.n - new Set(s.map(x => x.length)).size, d => range(d.n)],
      spread: ['the fullest minus the emptiest bowl', (d, s) => Math.max(...s.map(x => x.length)) - Math.min(...s.map(x => x.length)), d => range(d.n)]
    },
    words: (d, s) => 'bowls with ' + s.map(x => num(x.length)).join(', '), demo: d => d.k === 1 ? [{ n: 2 }, [[0, 1, 2], [3]], [[0, 1], [3, 2]]] : [{ n: 2 }, [[0, 1, 2], [3]], [[0], [3, 1, 2]]], name: i => 'row ' + (i + 1)
  };

  /* ---------- three shapes that change when two meet ---------- */
  const SHAPE = ['circle', 'square', 'triangle'], shape = (t, x, y) => t === 0 ? `<circle class="im-form t0" cx="${f(x)}" cy="${f(y)}" r="10"/>` : t === 1 ? `<rect class="im-form t1" x="${f(x - 9.5)}" y="${f(y - 9.5)}" width="19" height="19" rx="2"/>` : `<path class="im-form t2" d="M${f(x)} ${f(y - 11)}l11.5 20h-23z"/>`;
  const counts = s => [0, 1, 2].map(t => s.filter(x => x === t).length), mod3 = x => ((x % 3) + 3) % 3;
  S.meet = {
    form: 'rows', unit: 'meeting', key: (d, s) => counts(s).join(), done: (d, s) => new Set(s).size === 1, near: (d, s) => Math.max(...counts(s)) / s.length,
    moves: (d, s) => { const o = [], seen = new Set(); s.forEach((a, i) => s.forEach((b, j) => { if (a < b && !seen.has(a + '' + b)) { seen.add(a + '' + b); o.push([i + '.' + j, swap(s, i, j, 3 - a - b, 3 - a - b)]); } })); return o; },
    goals: (d, s) => [0, 1, 2].map(t => s.map(() => t)), tell: (d, s, id) => { const [i, j] = id.split('.').map(Number); return `a ${SHAPE[s[i]]} meets a ${SHAPE[s[j]]}`; },
    rule: () => 'When two different shapes meet, both turn into the third shape.',
    size: d => [d.n * 28, 32], draw: (d, s, k, lit) => s.map((t, i) => (lit && lit.includes(i) ? `<rect class="im-ring" x="${i * 28 + 1.5}" y="1.5" width="25" height="29" rx="6"/>` : '') + shape(t, i * 28 + 14, 16)).join(''),
    things: {
      three: ['circles minus squares, threes left out', (d, s) => { const c = counts(s); return mod3(c[0] - c[1]); }, (d, s) => range(s.length).filter(i => s[i] < 2)],
      all: ['how many shapes there are in all', (d, s) => s.length, (d, s) => range(s.length)],
      most: ['which shape there is most of', (d, s) => { const c = counts(s); return c.map(x => x === Math.max(...c)); }, (d, s) => { const c = counts(s); return range(s.length).filter(i => c[s[i]] === Math.max(...c)); }],
      kinds: ['how many kinds of shapes there are', (d, s) => new Set(s).size, (d, s) => range(s.length)],
      odd: ['odd or even: the circles', (d, s) => counts(s)[0] % 2, (d, s) => range(s.length).filter(i => s[i] === 0)]
    },
    words: (d, s) => counts(s).map((n, t) => many(n, SHAPE[t])).join(', '), demo: () => [{ n: 2 }, [0, 1], [2, 2]], name: i => 'row ' + (i + 1)
  };

  /* ---------- lamps: a whole row or column switches ---------- */
  const corners = d => [0, d.n - 1, d.n * (d.n - 1), d.n * d.n - 1];
  S.panel = {
    form: 'cards', unit: 'move', key: (d, s) => s.join(''), done: (d, s) => s.every(Boolean), near: (d, s) => TR.sum(s) / s.length, end: d => range(d.n * d.n).map(() => 1), goals: d => [range(d.n * d.n).map(() => 1)],
    moves: (d, s) => range(d.n).flatMap(q => [['r' + q, s.map((x, i) => Math.floor(i / d.n) === q ? 1 - x : x)], ['c' + q, s.map((x, i) => i % d.n === q ? 1 - x : x)]]),
    tell: (d, s, id) => (id[0] === 'r' ? 'row ' : 'column ') + (+id[1] + 1), rule: () => 'One move switches a whole row or column: on goes off, off goes on.',
    size: d => [d.n * 28 + 8, d.n * 28 + 8],
    draw: (d, s, k, lit) => `<rect class="im-plate" x="1" y="1" width="${d.n * 28 + 6}" height="${d.n * 28 + 6}" rx="8"/>` + s.map((x, i) => { const X = 4 + (i % d.n) * 28 + 14, Y = 4 + Math.floor(i / d.n) * 28 + 14; return (lit && lit.includes(i) ? `<rect class="im-ring" x="${X - 13}" y="${Y - 13}" width="26" height="26" rx="7"/>` : '') + `<circle class="im-lamp${x ? ' on' : ''}" cx="${X}" cy="${Y}" r="9.5"/>` + (x ? `<circle class="im-spark" cx="${X}" cy="${Y}" r="3.2"/>` : ''); }).join(''),
    things: {
      four: ['odd or even: the lit corners', (d, s) => TR.sum(corners(d).map(i => s[i])) % 2, d => corners(d)],
      count: ['how many lamps are lit', (d, s) => TR.sum(s), (d, s) => range(s.length).filter(i => s[i])],
      odd: ['odd or even: all lit lamps', (d, s) => TR.sum(s) % 2, (d, s) => range(s.length)],
      mid: ['if the lamp top left is lit', (d, s) => s[0], () => [0]],
      top: ['how many are lit in the top row', (d, s) => TR.sum(s.slice(0, d.n)), d => range(d.n)],
      full: ['how many rows are completely lit', (d, s) => range(d.n).filter(q => range(d.n).every(c => s[q * d.n + c])).length, (d, s) => range(s.length)]
    },
    words: (d, s) => range(d.n).map(q => s.slice(q * d.n, (q + 1) * d.n).map(x => x ? 'on' : 'off').join(' ')).join(', then '), demo: () => [{ n: 3 }, [1, 0, 1, 1, 1, 0, 0, 1, 1], [1, 0, 1, 0, 0, 1, 0, 1, 1]], name: i => 'panel ' + (i + 1)
  };

  /* ---------- four plants round a bed ---------- */
  const PLOT = [[34, 58], [90, 58], [90, 118], [34, 118]];
  S.garden = {
    form: 'cards', unit: 'watering', key: (d, s) => s.join(), done: (d, s) => s.every(x => x === s[0]), near: (d, s) => 1 - TR.sum(s.map(x => Math.max(...s) - x)) / 12,
    moves: (d, s) => range(4).filter(i => s[i] < d.top && s[(i + 1) % 4] < d.top).map(i => [i + '.' + (i + 1) % 4, s.map((x, q) => q === i || q === (i + 1) % 4 ? x + 1 : x)]),
    goals: d => range(d.top + 1).map(x => [x, x, x, x]), tell: (d, s, id) => 'water ' + id.split('.').map(x => LET[x]).sort().join(' and '),
    rule: () => 'Water two plants side by side, never across: both grow one leaf.',
    size: () => [124, 128],
    draw: (d, s, k, lit) => `<path class="im-bed" d="M34 58h56v60h-56z"/>` + s.map((h, i) => { const [x, y] = PLOT[i]; return (lit && lit.includes(i) ? `<rect class="im-ring" x="${x - 20}" y="${y - 50}" width="40" height="58" rx="9"/>` : '') + `<path class="im-stem" d="M${x} ${y}v-${6 + h * 6.5}"/>` + range(h).map(q => `<path class="im-leaf" d="M${x} ${f(y - 5 - q * 6.5)}q${q % 2 ? -13 : 13}-1 ${q % 2 ? -12 : 12}-8q${q % 2 ? 11 : -11} 0 ${q % 2 ? 12 : -12} 8z"/>`).join('') + `<circle class="im-pot" cx="${x}" cy="${y}" r="9"/><text class="im-potno" x="${x}" y="${y + 4}" text-anchor="middle">${LET[i]}</text><text class="im-tall" x="${x + (i === 1 || i === 2 ? 15 : -15)}" y="${y + 4}" text-anchor="middle">${h}</text>`; }).join(''),
    things: {
      cross: ['A and C together, minus B and D', (d, s) => s[0] + s[2] - s[1] - s[3], () => [0, 2]],
      tall: ['how tall the tallest is', (d, s) => Math.max(...s), (d, s) => range(4).filter(i => s[i] === Math.max(...s))],
      same: ['how many are equally tall', (d, s) => 4 - new Set(s).size, () => range(4)],
      left: ['the left side minus the right side', (d, s) => s[0] + s[3] - s[1] - s[2], () => [0, 3]],
      sum: ['how many leaves there are in all', (d, s) => TR.sum(s), () => range(4)],
      odd: ['who has an odd number of leaves', (d, s) => s.map(x => x % 2), (d, s) => range(4).filter(i => s[i] % 2)]
    },
    words: (d, s) => 'leaves round the bed: ' + s.join(', '), demo: () => [{ top: 6 }, [1, 2, 3, 1], [2, 3, 3, 1]], name: i => 'bed ' + (i + 1)
  };

  /* ---------- floors to cover with planks ---------- */
  const free = s => { const u = new Set(s.p.flat()); return s.c.filter(x => !u.has(x)); };
  S.tiles = {
    form: 'cards', unit: 'plank', done: (d, s) => s.p.length * 2 === s.c.length, near: (d, s) => s.p.length * 2 / s.c.length, noWay: true,
    key: (d, s) => free(s).join(), goals: (d, s) => [{ c: s.c, p: [s.c.slice()] }],
    /* The first free field gets its plank first, or is left out: enough to find every way of covering, and quick. */
    moves(d, s) { const F = new Set(free(s)), out = s.out || []; let o = []; for (const c of F) { if (out.includes(c)) continue; for (const [t, dir] of [[c + 1, c % d.w < d.w - 1], [c + d.w, true], [c - 1, c % d.w > 0], [c - d.w, true]]) if (dir && F.has(t) && t > c) o.push([c + '.' + t, { c: s.c, p: s.p.concat([[c, t]]) }]); } return o; },
    tell: () => 'lay a plank', rule: () => 'A plank covers two free fields that lie side by side. Planks don’t overlap.',
    size: d => [d.w * 22 + 4, d.h * 22 + 4],
    draw: (d, s, k, lit) => { const at = c => [2 + (c % d.w) * 22, 2 + Math.floor(c / d.w) * 22]; return s.c.map(c => { const [x, y] = at(c); return `<rect class="im-field${lit && lit.includes(c) ? ' glow' : ''}" x="${x + 0.7}" y="${y + 0.7}" width="20.6" height="20.6" rx="2.5"/>`; }).join('') + s.p.filter(l => l.length === 2).map((l, i) => { const [x, y] = at(l[0]), up = l[1] - l[0] !== 1; return `<rect data-k="${k}p${i}" class="im-plank" x="${x + 2.5}" y="${y + 2.5}" width="${up ? 17 : 39}" height="${up ? 39 : 17}" rx="3"/>`; }).join(''); },
    things: {
      tint: ['light minus dark fields of a chessboard', (d, s) => TR.sum(free(s).map(c => (c % d.w + Math.floor(c / d.w)) % 2 ? 1 : -1)), (d, s) => s.c.filter(c => (c % d.w + Math.floor(c / d.w)) % 2)],
      count: ['how many fields are free', (d, s) => free(s).length, (d, s) => s.c],
      rows: ['how many rows have a free field', (d, s) => new Set(free(s).map(c => Math.floor(c / d.w))).size, (d, s) => s.c],
      lone: ['how many have only one free neighbour', (d, s) => { const F = new Set(free(s)); return [...F].filter(c => [[c + 1, c % d.w < d.w - 1], [c - 1, c % d.w > 0], [c + d.w, true], [c - d.w, true]].filter(([t, q]) => q && F.has(t)).length === 1).length; }, (d, s) => s.c],
      even: ['odd or even: the free fields', (d, s) => free(s).length % 2, (d, s) => s.c]
    },
    words: (d, s) => range(d.h).map(y => range(d.w).map(x => s.c.includes(y * d.w + x) ? 'field' : 'gap').join(' ')).join(', then '), demo: () => [{ w: 3, h: 2 }, { c: [0, 1, 2, 3, 4, 5], p: [[0, 3]] }, { c: [0, 1, 2, 3, 4, 5], p: [[0, 3], [1, 2]] }], name: i => 'floor ' + (i + 1)
  };

  /* ---------- the picture ---------- */
  const sys = item => S[item.data.sys], text = (d, t) => typeof t === 'function' ? t(d) : t, name = (item, i) => item.data.who ? item.data.who + ' ' + LET[i] : sys(item).name(i);
  const svg = (g, d, s, k, lit, cls) => { const [w, h] = g.size(d); return `<svg viewBox="0 0 ${w} ${h}" class="im ${cls || ''}" aria-hidden="true">${g.draw(d, s, k, lit)}</svg>`; };
  const SIGN = { 1: '<path d="M3 7.500l3 3l5.5-7"/>', 0: '<path d="M3.5 3.500l7 7m0-7l-7 7"/>' };
  const tag = (m, set) => `<span class="im-tag${m ? ' yes' : ''}${set ? ' set' : ''}"><svg viewBox="0 0 14 14" aria-hidden="true">${SIGN[m]}</svg>${m ? 'can' : 'can’t'}</span>`;
  const bug = (d, x, y, i, frog) => frog ? `<ellipse class="im-bug b${i}" cx="${x}" cy="${y + 4}" rx="13" ry="10"/><circle class="im-bug b${i}" cx="${x - 7}" cy="${y - 6}" r="4.5"/><circle class="im-bug b${i}" cx="${x + 7}" cy="${y - 6}" r="4.5"/><circle class="im-eye" cx="${x - 7}" cy="${y - 6}" r="1.6"/><circle class="im-eye" cx="${x + 7}" cy="${y - 6}" r="1.6"/>`
    : `<path class="im-leg" d="M${x - 11} ${y + 2}l-6-5M${x - 11} ${y + 7}l-6 1M${x + 11} ${y + 2}l6-5M${x + 11} ${y + 7}l6 1M${x - 8} ${y - 4}l-5-7M${x + 8} ${y - 4}l5-7"/><ellipse class="im-bug b${i}" cx="${x}" cy="${y + 4}" rx="13" ry="9.5"/>`;
  /** The board with all four on it. at: where each one stands now. */
  S.board.draw = (d, s, k, lit) => S.board.all(d, [s], { lit, one: true, k });
  S.board.all = (d, at, o) => {
    const w = d.w * 44, L = o.lit || [], star = (x, y) => `<path class="im-star" d="${range(10).map(i => { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? 6.5 : 14.5; return (i ? 'L' : 'M') + f(x + q * Math.cos(a)) + ' ' + f(y + q * Math.sin(a)); }).join('')}Z"/>`; let h = '';
    for (let c = 0; c < d.w * d.h; c++) { const x = (c % d.w) * 44, y = Math.floor(c / d.w) * 44; const hole = (d.hole || []).includes(c); h += hole ? `<ellipse class="im-hole" cx="${x + 22}" cy="${y + 22}" rx="17" ry="14"/>` : `<rect class="im-cell${L.includes(c) ? ' glow' : ''}" x="${x + 1.5}" y="${y + 1.5}" width="41" height="41" rx="6"/>`; if (c === d.goal) h += star(x + 22, y + 22); }
    at.forEach((c, i) => {
      const x = (c % d.w) * 44 + 22, y = Math.floor(c / d.w) * 44 + 21, m = o.m ? o.m[i] : null;
      const g = `<g data-k="bug${o.k || ''}${i}">${bug(d, x, y, i, d.leap[1] && d.leap[0] !== d.leap[1])}<text class="im-let" x="${x}" y="${y + 9}" text-anchor="middle">${o.one && d.demo ? '' : LET[i]}</text></g>` + (m === null ? '' : `<g class="im-badge${m ? ' yes' : ''}" transform="translate(${x + 7} ${y - 21})"><rect width="14" height="14" rx="4"/>${SIGN[m]}</g>`);
      h += o.live ? `<g data-do="s${i}" aria-label="${o.name(i)}: ${m ? 'can' : 'can’t'}" aria-pressed="${!!m}">${g}<rect class="im-hit" x="${x - 22}" y="${y - 21}" width="44" height="44"/></g>` : g;
    });
    return h;
  };
  /** The goal, with the numbers of the places under it where the texts use them. */
  const target = (item, lit) => { const g = sys(item), d = item.data.d, [w, h] = g.size(d), l = g.heads ? g.heads(d) : []; return `<svg viewBox="0 0 ${w} ${h + (l.length ? 14 : 0)}" class="im" aria-hidden="true">${g.draw(d, item.data.show, 'g', lit)}${l.map((t, i) => `<text class="im-place" x="${f((i + 0.5) * w / l.length)}" y="${h + 12}" text-anchor="middle">${t}</text>`).join('')}</svg>`; };
  /* What stands in the place of start i. */
  const inside = (item, i, s, lit) => svg(sys(item), item.data.d, s, 'r' + i + '-', lit);
  const board = (item, at, w, lit, live) => `<svg viewBox="0 0 ${item.data.d.w * 44} ${item.data.d.h * 44}" class="im">${S.board.all(item.data.d, at, { m: w.m, lit, live, name: i => cap(name(item, i)) })}</svg>`;

  /* ---------- the second question ---------- */
  /** What is asked after these marks: always about something the player has marked that way. */
  function step(item, m) {
    const D = item.data, row = want => D.order.find(i => m[i] === want), why = i => ({ kind: 'why', row: i, o: D.things.map(t => ({ id: 'y' + t, text: text(D.d, sys(item).things[t][0]) })), right: D.can[i] ? null : 'y' + D.right });
    const go = i => ({ kind: 'way', row: i, o: D.ways[i].o.map(x => ({ id: 'w' + x, text: sys(item).tell(D.d, D.starts[i], x) })), right: D.ways[i].right === null ? null : 'w' + D.ways[i].right }), n = row(0), y = row(1);
    if (D.kind === 'why' && D.things && n !== undefined) return why(n);
    if (D.ways && y !== undefined) return go(y);
    if (D.things && n !== undefined) return why(n);
    return null;
  }
  const after = (item, i, id) => sys(item).moves(item.data.d, item.data.starts[i]).find(x => x[0] === id)[1];
  const litOf = (item, id, s) => { const t = sys(item).things[id]; return t && t[2] ? t[2](item.data.d, s) : null; };

  const P = TR.place({
    id: 'impossible', name: 'Impossible?', version: 1,
    how: 'Tap those that can reach the goal with the move shown. Then answer one more question about one of them. Both are judged together.',
    levels: ['Odd or even', 'Odd or even, well hidden', 'Something else stays', 'Only some places count', 'Looks hopeless', 'It stays, and yet …'],
    ideas: [], script: {}, systems: S, reach, far, way, stays, fits, step, value,
    controls: () => ({
      ask: 'Which one can get to the star? Tap it.', answer: { m: [1, 0], s: 'w1,0' },
      data: { sys: 'board', who: 'crab', d: { w: 4, h: 2, leap: [1, 0], goal: 3, hole: [1, 5] }, starts: [2, 0], can: [1, 0], order: [0, 1], kind: 'way', things: null, right: null, ways: [{ o: ['1,0', '0,1'], right: '1,0' }, { o: ['0,1'], right: null }], why: 'Crab A has a way to the star. Crab B is shut in.', good: 'Crab A is there. Crab B is shut in.' },
      guide: [{ say: 'Crab A can walk to the star. Tap it.', at: 's0' }, { say: 'Crab B is shut in, so it stays “can’t”. Next.', at: 'main' }, { say: 'Which first step leads to the star?', at: 'o0' }, { say: 'Set judges both together.', at: 'main' }]
    }),
    start: item => ({ p: 'mark', m: item.data.starts.map(() => 0), set: [], s: null }),
    plate(item, w, b) {
      const D = item.data, g = sys(item), n = D.starts.length, q = w.p === 'step' ? step(item, w.m) : null, picked = q && w.s ? w.s.slice(1) : null, live = w.p === 'mark';
      const lit = i => q && q.kind === 'why' && picked && q.row === i ? litOf(item, picked, D.starts[i]) : null, now = i => q && q.kind === 'way' && picked && q.row === i ? after(item, i, picked) : D.starts[i];
      const rule = `<p class="im-rule">${g.rule(D.d)}</p>`, goalLit = q && q.kind === 'why' && picked && D.show && g.form !== 'board' ? litOf(item, picked, D.show) : null;
      if (g.form === 'board') { const h = Math.min(b.h, 60 + Math.min(b.w, 460) * D.d.h / D.d.w); return `<div class="im-plate-board" style="width:${b.w}px;height:${Math.floor(h)}px">${rule}<div data-at="all">${board(item, D.starts.map((_, i) => now(i)), w, q ? lit(q.row) : null, live)}</div></div>`; }
      const start = i => `<button class="im-start${q && q.row === i ? ' asked' : ''}${q && q.row !== i ? ' quiet' : ''}" data-do="s${i}" aria-pressed="${!!w.m[i]}" aria-label="${cap(name(item, i))}: ${w.m[i] ? 'can' : 'can’t'}"><b class="im-no">${i + 1}</b><span class="im-pic" data-at="s${i}">${inside(item, i, now(i), lit(i))}</span>${tag(w.m[i], w.set.includes(i))}</button>`;
      const goal = `<span class="im-pic" data-at="goal">${D.show ? target(item, goalLit) : ''}</span>`, flag = `<span class="im-flag">goal${D.note ? `: ${D.note}` : ''}</span>`;
      if (g.form === 'rows') { const h = Math.min(b.h, 58 + (n + 1) * Math.min(78, b.w * 0.2)); return `<div class="im-rows" style="width:${b.w}px;height:${Math.floor(h)}px;--n:${n}">${rule}<div class="im-goal">${flag}${goal}</div>${D.starts.map((_, i) => start(i)).join('')}</div>`; }
      const h = Math.min(b.h, 90 + Math.ceil(n / 2) * Math.min(190, b.w * 0.5)); return `<div class="im-cards" style="width:${b.w}px;height:${Math.floor(h)}px"><div class="im-top"><div class="im-goal">${flag}${goal}</div>${rule}</div>${D.starts.map((_, i) => start(i)).join('')}</div>`;
    },
    tools(item, w, b) {
      const g = sys(item), D = item.data;
      if (w.p === 'mark') { const x = D.demo || g.demo(D.d), one = s => `<span class="im-shot">${s}</span>`; return `<div class="im-demo"><p>One ${g.unit}, for example</p><div>${g.form === 'rows' && D.sys === 'drops' ? melts() : one(svg(g, x[0], x[1], 'd', null)) + ARROW + one(svg(g, x[0], x[2], 'e', null))}</div></div>`; }
      const q = step(item, w.m); if (!q) return '<div class="im-demo"><p>All of them can? Then set it.</p></div>';
      return `<div class="im-step"><p>${cap(name(item, q.row))} ${q.kind === 'why' ? 'can’t. What proves it?' : 'can. Start its shortest way:'}</p><div class="im-opts">${q.o.map((o, i) => `<button class="card-btn${w.s === o.id ? ' on' : ''}" data-do="o${i}" aria-pressed="${w.s === o.id}">${o.text}</button>`).join('')}</div></div>`;
    },
    toolsHeight: (item, v) => v.wide ? 148 : v.h < 600 ? 128 : 180,
    tap(item, w, id) {
      if (w.p === 'mark') {
        if (id === 'main') return Object.assign({}, w, { p: 'step', s: null });
        const i = +id.slice(1); if (id[0] !== 's' || w.set.includes(i)) return w;
        return Object.assign({}, w, { m: w.m.map((x, k) => k === i ? 1 - x : x) });
      }
      if (id[0] !== 'o') return w;
      const o = step(item, w.m).o[+id.slice(1)]; return !o || w.s === o.id ? w : Object.assign({}, w, { s: o.id });
    },
    main(item, w) { if (w.p === 'mark') return { label: 'Next', ready: w.m.some(Boolean), final: false }; return { label: 'Check', ready: !!w.s || !step(item, w.m), final: true }; },
    keys(item, w) { const o = {}, q = w.p === 'step' ? step(item, w.m) : null; (q ? q.o : item.data.starts).forEach((_, i) => { o[i + 1] = (q ? 'o' : 's') + i; }); return o; },
    value: (item, w) => ({ m: w.m, s: w.p === 'step' ? w.s : null }),
    fill: (item, a) => ({ p: 'step', m: a.m, set: [], s: a.s }),
    judge(item, a) { const q = step(item, a.m); return { right: TR.same(a.m, item.data.can) && !!q && q.right !== null && a.s === q.right }; },
    same: (item, a, b) => TR.same(a, b) || (TR.same(a.m, b.m) && !TR.same(a.m, item.data.can)),
    refuted(item, a) { if (this.judge(item, a).right) return null; const i = a.m.findIndex((x, k) => x !== item.data.can[k]), q = step(item, a.m); return { at: sys(item).form === 'board' ? 'all' : 's' + (i >= 0 ? i : q ? q.row : 0) }; },
    /* A walk of start i as steps of the run. */
    walk(item, i, states, m, thing, last) {
      const g = sys(item), D = item.data, all = g.form === 'board';
      return states.map((s, k) => { const lit = thing ? litOf(item, thing, s) : null; return { at: all ? 'all' : 's' + i, show: all ? board(item, D.starts.map((x, j) => j === i ? s : x), { m }, lit) : inside(item, i, s, lit), ok: last === false && k === states.length - 1 ? false : true }; });
    },
    run(item, a) {
      const D = item.data, g = sys(item), wrong = a.m.findIndex((x, i) => x !== D.can[i]), unit = g.unit, q = step(item, a.m), next = (m, set, p) => ({ p, m, set, s: null }), all = D.starts.map((_, i) => i);
      if (wrong >= 0) {
        const states = way(D.sys, D.d, D.starts[wrong]), m = a.m.map((x, i) => i === wrong ? D.can[i] : x), who = name(item, wrong);
        const say = D.can[wrong] ? `${cap(who)} can: ${many(states.length - 1, unit)}, and it is done.` : `This is as close as ${who} gets.`;
        return { end: 'breaks', say, steps: this.walk(item, wrong, states, a.m, null, false), work: next(m, [wrong], 'mark') };
      }
      if (!this.judge(item, a).right) {
        const i = q.row, s = D.starts[i], work = next(a.m, all, 'step');
        if (q.kind === 'way') {
          const t = after(item, i, a.s.slice(1)), n = far(D.sys, D.d, t), best = far(D.sys, D.d, s);
          return { end: 'breaks', say: n < 0 ? `After that, ${name(item, i)} can’t any more.` : `That takes ${many(n + 1, unit)}. ${cap(num(best))} ${best === 1 ? 'is' : 'are'} enough.`, steps: this.walk(item, i, [t].concat(way(D.sys, D.d, t).slice(1, 6)), a.m, null, false), work };
        }
        const id = a.s.slice(1);
        if (stays(D.sys, D.d, id, s)) return { end: 'breaks', say: 'That never changes, but the goal has it too.', steps: this.walk(item, i, [s], a.m, id, true).concat([{ at: g.form === 'board' ? 'all' : 'goal', show: g.form === 'board' || !D.show ? null : target(item, litOf(item, id, D.show)), ok: false }]), work };
        const v = value(D.sys, D.d, id, s), m = reach(D.sys, D.d, s); let e = [...m.values()].find(x => value(D.sys, D.d, id, x.s) !== v); const states = []; const n = e.n; for (; e; e = e.from === null ? null : m.get(e.from)) states.unshift(e.s);
        return { end: 'breaks', say: `${n === 1 ? `One ${unit}` : cap(many(n, unit))}, and that has changed.`, steps: this.walk(item, i, states, a.m, id, false), work };
      }
      const i = q.kind === 'way' ? q.row : D.can.indexOf(1), s = D.starts[i]; let states = way(D.sys, D.d, s);
      if (q.kind === 'way') { const t = after(item, i, a.s.slice(1)); states = [s].concat(way(D.sys, D.d, t)); }
      return { end: 'right', say: D.good, steps: this.walk(item, i, states, a.m, D.right), work: this.fill(item, a) };
    },
    tell(item) {
      const D = item.data, i = D.can.indexOf(1), n = D.can.indexOf(0), a = this.walk(item, i, way(D.sys, D.d, D.starts[i]), D.can, D.right), b = n < 0 ? [] : this.walk(item, n, way(D.sys, D.d, D.starts[n]).slice(0, 4), D.can, D.right);
      return { say: this.why(item), steps: a.concat(b), work: this.fill(item, item.answer) };
    },
    why: item => item.data.why,
    words(item, w) { const D = item.data, g = sys(item), q = w.p === 'step' ? step(item, w.m) : null; return g.rule(D.d) + ' Goal: ' + (D.goalWords || (g.form === 'board' ? 'the star, ' : '') + g.words(D.d, D.show)) + '. ' + D.starts.map((s, i) => `${cap(name(item, i))}: ${g.words(D.d, s)}, marked ${w.m[i] ? 'can' : 'can’t'}.`).join(' ') + (q ? ` Now about ${name(item, q.row)}.` : ''); },
    thumb(item, b) {
      const D = item.data, g = sys(item), [w, h] = g.form === 'board' ? [D.d.w * 44, D.d.h * 44] : g.size(D.d), n = D.starts.length, W = 160, H = 72;
      if (g.form === 'board') return `<svg viewBox="0 0 ${w} ${h}" width="${b.w}" height="${b.h}" class="im">${S.board.all(D.d, D.starts, { m: D.can })}</svg>`;
      const cols = g.form === 'rows' ? 1 : n, rows = g.form === 'rows' ? n : 1, cw = W / cols, ch = H / rows, k = Math.min((cw - (cols === 1 ? 20 : 6)) / w, (ch - (cols === 1 ? 2 : 16)) / h);
      return `<svg viewBox="0 0 ${W} ${H}" width="${b.w}" height="${b.h}" class="im">${D.starts.map((s, i) => { const x = cols === 1 ? 2 : i * cw + (cw - w * k) / 2, y = cols === 1 ? i * ch + (ch - h * k) / 2 : 1; return `<g transform="translate(${f(x)} ${f(y)}) scale(${f(k)})">${g.draw(D.d, s, 't' + i, null)}</g><g class="im-badge${D.can[i] ? ' yes' : ''}" transform="translate(${f(cols === 1 ? 145 : i * cw + cw / 2 - 6)} ${f(cols === 1 ? i * ch + ch / 2 - 7 : H - 14)})"><rect width="14" height="14" rx="4"/>${SIGN[D.can[i]]}</g>`; }).join('')}</svg>`;
    }
  });
  const ARROW = '<svg class="im-to" viewBox="0 0 30 20" aria-hidden="true"><path d="M2 10h22M17 3l8 7l-8 7"/></svg>';
  const melts = () => [[0, 0, 0], [1, 1, 0], [0, 1, 1]].map(([a, b, c]) => `<svg viewBox="0 0 96 36" class="im im-melt" aria-hidden="true">${drop(14, 20, a, 'm', 9)}${drop(34, 20, b, 'n', 9)}<path class="im-toline" d="M50 20h16M60 14l7 6l-7 6"/>${drop(82, 20, c, 'o', 9)}</svg>`).join('');
  P.num = num; P.many = many; P.range = range; P.pairsOf = pairs;
})();
