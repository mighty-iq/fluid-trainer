/* The world Machines: boxes with a hidden rule. A rule is plain JSON, a box plays it over everything that was fed, in order.

   A feed is [x] or [x, y]; y is the second thing on the box: a lamp (0 or 1), a dial (1 to 3) or the second die. 'r' = start again: the box forgets.
   What comes out is a number, or for lamps 1/0, or for three lamps 0, 1, 2.

   Rules:  { s: [[step, k], …] }                steps one after the other; k is a number, or 'p' the one before, 'm' the biggest so far, 't' all before together, 'a' the first one, 'y' the second thing
           { c: when, a: rule, b: rule }        a if it is so, else b
           { min: [rule, rule] } { max: … }     two machines, the smaller (the bigger) result comes out
           { tank: k }                          keeps everything until k are there, then lets it all go
           { hold: when }                       such a number stays inside; the next other one pushes everything out
           { until: k }                         adds everything up, and once k are reached it starts anew
           { lap: k }                           adds everything up, and k counts as 0
           { clock: k }                         adds everything up, and after k it starts at 1 again
           { l: when }                          a lamp
           { abc: ['round', d] | ['size', a, b] | ['tree', when, i, when, j, n] }    three lamps
   Trays:  { worth: w }                         a square is worth w dots, the worth stays; { pieces: 1 }, { dots: k } and so on: what else people try
   Ticks:  { press: d } { beat: [p, f] } …      when a lamp lights on a strip of ticks

   The finder: lib(name) is the list of machines people could think of, each with a weight. track() keeps those that fit what was seen. */
(function () {
  'use strict';
  const TR = globalThis.TR, W = TR.worlds.machines = {};
  const fresh = () => ({ p: 0, m: 0, t: 0, n: 0, h: 0, a: 0, v: 0 });

  /* ---------- one step, one condition, one rule: from JSON to a function (x, y, S) → out ---------- */
  const arg = k => typeof k === 'number' ? () => k : k === 'y' ? (y, S) => y : (y, S) => S[k];
  let low = 0;                                                                       // a box never gives less than nothing
  const STEP = {
    '+': (v, k) => v + k, '-': (v, k) => Math.max(low, v - k), '*': (v, k) => v * k, '/': (v, k) => Math.floor(v / k),
    to: (v, k) => Math.max(low, k - v), gap: (v, k) => Math.abs(v - k), cap: (v, k) => Math.min(v, k), least: (v, k) => Math.max(v, k),
    left: (v, k) => v % k, only: (v, k) => v - v % k, fill: (v, k) => Math.ceil(v / k) * k, hours: (v, k) => (v + k - 1) % k + 1, half: v => Math.ceil(v / 2), stairs: v => v * (v + 1) / 2, packs: (v, k) => Math.floor(v / k), '=': (v, k) => k, rate: (v, k) => Math.round(v * k[0] / k[1]), sq: v => v * v, id: v => v, up: (v, k) => v * Math.pow(2, k)
  };
  const DIAL = { 'y+': k => (v, y) => v + k * y, 'y-': k => (v, y) => Math.max(low, v - k * y), 'y^': k => (v, y) => v + k * Math.pow(2, y - 1) };      // as often as the dial says; twice as much at every mark
  const chain = s => {
    const f = s.map(([op, k]) => { if (DIAL[op]) return DIAL[op](k); const g = STEP[op], a = arg(k === undefined ? 0 : k); return typeof k === 'number' || Array.isArray(k) ? v => g(v, k) : (v, y, S) => g(v, a(y, S)); });
    return f.length === 1 ? f[0] : f.length === 2 ? (x, y, S) => f[1](f[0](x, y, S), y, S) : (x, y, S) => f.reduce((v, g) => g(v, y, S), x);
  };
  const when = c => {
    const [n, a, b] = c;
    switch (n) {
      case 'even': return x => x % 2 === 0;
      case 'prime': return x => [2, 3, 5, 7, 11, 13].includes(x);
      case 'square': return x => [0, 1, 4, 9, 16].includes(x);
      case 'over': return x => x >= a;
      case 'in': return x => x >= a && x <= b;
      case 'mult': return x => x % a === 0;
      case 'left': return x => x % a === b;
      case 'is': return x => x === a;
      case 'digit': return x => String(x).includes(String(a));
      case 'on': return (x, y) => y > 0;
      case 'dial': return (x, y) => y >= a;
      case 'turn': return (x, y, S) => S.n % a === b;                 // S.n counts from 1
      case 'up': return (x, y, S) => x > S.p;
      case 'rec': return (x, y, S) => x > S.m;
      case 'start': return (x, y, S) => S.n === 1;
      case 'old': return (x, y, S) => (S.v >> x) & 1;
      case 'last': return (x, y, S) => S.p >= a;
      case 'total': return (x, y, S) => S.t + x >= a;
      case 'again': return (x, y, S) => S.n > 1 && x === S.p;
      case 'kin': return (x, y, S) => S.n > 1 && x % 2 === S.p % 2;
      case 'near': return (x, y) => Math.abs(x - y) === 1;
      case 'twins': return (x, y) => x === y;
      case 'sum': return (x, y) => x + y >= a;
      case 'sumis': return (x, y) => x + y === a;
      case 'first': return (x, y) => x > y;
      case 'alike': return (x, y) => (x + y) % 2 === 0;
      case 'has': return (x, y) => x === a || y === a;
      case 'far': return (x, y) => Math.abs(x - y) >= a;
      case 'not': { const f = when(a); return (x, y, S) => !f(x, y, S); }
      case 'xor': { const f = when(a), g = when(b); return (x, y, S) => f(x, y, S) !== g(x, y, S); }
      case 'and': { const f = when(a), g = when(b); return (x, y, S) => f(x, y, S) && g(x, y, S); }
      case 'or': { const f = when(a), g = when(b); return (x, y, S) => f(x, y, S) || g(x, y, S); }
    }
    throw new Error('no condition ' + n);
  };
  const compile = r => {
    if (r.s) return chain(r.s);
    if (r.c) { const f = when(r.c), a = compile(r.a), b = compile(r.b); return (x, y, S) => f(x, y, S) ? a(x, y, S) : b(x, y, S); }
    if (r.min) { const a = compile(r.min[0]), b = compile(r.min[1]); return (x, y, S) => Math.min(a(x, y, S), b(x, y, S)); }
    if (r.max) { const a = compile(r.max[0]), b = compile(r.max[1]); return (x, y, S) => Math.max(a(x, y, S), b(x, y, S)); }
    if (r.hold) { const g = when(r.hold), f = (x, y, S) => g(x, y, S) ? 0 : S.h + x; f.hold = g; return f; }
    if (r.until) { const f = (x, y, S) => S.h + x; f.tank = r.until; return f; }
    if (r.tank) { const f = (x, y, S) => S.h + x >= r.tank ? S.h + x : 0; f.tank = r.tank; return f; }
    if (r.lap) return (x, y, S) => (S.t + x) % r.lap;
    if (r.clock) return (x, y, S) => (S.t + x + r.clock - 1) % r.clock + 1;
    if (r.l) { const f = when(r.l); return (x, y, S) => f(x, y, S) ? 1 : 0; }
    if (r.abc) {
      const [n, a, b, c, d, e] = r.abc;
      if (n === 'round') return x => (x + a) % 3;
      if (n === 'size') return x => x < a ? 0 : x < b ? 1 : 2;
      const f = when(a), g = when(c); return (x, y, S) => f(x, y, S) ? b : g(x, y, S) ? d : e;
    }
    // trays: x is a tray [squares in, dots in, squares out, dots out]; the machine says how many dots come with these squares
    if (r.worth) return t => r.worth * (t[0] - t[2]) + t[1];
    if (r.tray) { const [a, b, c, d] = r.tray; return t => a * t[0] + b * t[1] + c * t[2] + d; }
    // ticks: x is 1 if somebody presses, S.n the number of the tick, S.k the tick of the last press
    if (r.beat) { const [p, f] = r.beat; return (x, y, S) => S.n % p === f % p ? 1 : 0; }
    if (r.press !== undefined) return r.press === 0 ? x => x ? 1 : 0 : (x, y, S) => (S.q >> (r.press - 1)) & 1;
    if (r.either) { const a = compile(r.either[0]), b = compile(r.either[1]); return (x, y, S) => a(x, y, S) || b(x, y, S) ? 1 : 0; }
    if (r.both) { const a = compile(r.both[0]), b = compile(r.both[1]); return (x, y, S) => a(x, y, S) && b(x, y, S) ? 1 : 0; }
    if (r.flip) return (x, y, S) => (S.t + x) % 2;
    if (r.every) return (x, y, S) => x && (S.t + 1) % r.every === 0 ? 1 : 0;
    throw new Error('no rule ' + JSON.stringify(r));
  };
  const known = new Map();
  const fn = r => { const k = JSON.stringify(r); let f = known.get(k); if (!f) { f = compile(r); if (known.size > 4000) known.clear(); known.set(k, f); } return f; };
  const step = (f, S, feed) => {           // plays one feed: [out, the state after it]
    const x = feed[0], y = feed[1] === undefined ? 0 : feed[1], T = { p: S.p, m: S.m, t: S.t, n: S.n + 1, h: S.h, a: S.a, v: S.v, q: S.q || 0 }, out = f(x, y, T);
    if (typeof x === 'number') { T.p = x; if (x > T.m) T.m = x; T.t += x; if (f.hold) T.h = f.hold(x, y, T) ? T.h + x : 0; if (T.n === 1) T.a = x; T.v |= 1 << x; if (f.tank) { T.h += x; if (T.h >= f.tank) T.h = 0; } T.q = (T.q << 1 | (x ? 1 : 0)) & 255; }
    return [out, T];
  };
  /** Everything that comes out, one entry per feed; null for 'r'. */
  W.play = (rule, seq) => { const f = fn(rule); let S = fresh(); return seq.map(q => { if (q === 'r') { S = fresh(); return null; } const [o, T] = step(f, S, q); S = T; return o; }); };

  /** True if the box would have to go below nothing somewhere in this row. */
  W.below = (rule, seq) => { const a = W.play(rule, seq); low = -999; const b = W.play(rule, seq); low = 0; return !TR.same(a, b); };

  /* ---------- the machines people could think of ---------- */
  const s1 = (op, k, w) => ({ r: { s: [k === undefined ? [op] : [op, k]] }, w });
  const nums = (lo, hi) => Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);
  const ONE = () => [s1('id', undefined, 0.8)].concat(nums(1, 12).map(k => s1('+', k, 1)), nums(1, 10).map(k => s1('-', k, 1)), [s1('*', 2, 1), s1('*', 3, 1.1), s1('*', 4, 1.3), s1('*', 5, 1.4), s1('*', 10, 1.4), s1('/', 2, 1.2), s1('/', 3, 1.4), s1('/', 4, 1.6), s1('sq', undefined, 1.5)],
    nums(5, 24).map(k => s1('to', k, 1.4)), nums(2, 11).map(k => s1('gap', k, 1.8)), nums(2, 16).map(k => s1('cap', k, 1.4)), nums(2, 12).map(k => s1('least', k, 1.4)), nums(2, 7).map(k => s1('left', k, 1.6)), nums(2, 6).map(k => s1('only', k, 1.7)), nums(2, 6).map(k => s1('fill', k, 1.8)), nums(4, 10).map(k => s1('hours', k, 1.9)), nums(2, 5).map(k => s1('packs', k, 1.7)), [s1('half', undefined, 1.6), s1('stairs', undefined, 1.9)], nums(0, 20).map(k => s1('=', k, 1.2)));
  const TWO = () => {
    const a = [['*', 2, 1], ['*', 3, 1.1], ['*', 4, 1.4], ['*', 5, 1.5], ['/', 2, 1.2], ['sq', 0, 1.6]].concat(nums(1, 9).map(k => ['+', k, 1]), nums(1, 6).map(k => ['-', k, 1]), nums(8, 13).map(k => ['to', k, 1.4]), nums(3, 9).map(k => ['gap', k, 1.8]), nums(3, 6).map(k => ['left', k, 1.6]), nums(2, 5).map(k => ['only', k, 1.7]), nums(2, 4).map(k => ['packs', k, 1.7]), nums(2, 9).map(k => ['least', k, 1.5]));
    const b = [['*', 2, 1], ['*', 3, 1.1], ['/', 2, 1.3]].concat(nums(1, 9).map(k => ['+', k, 1]), nums(1, 9).map(k => ['-', k, 1]), nums(4, 26).map(k => ['cap', k, 1.4]), nums(3, 14).map(k => ['least', k, 1.5]), nums(5, 36).map(k => ['to', k, 1.5]), nums(3, 24).map(k => ['gap', k, 1.9]));
    const out = [];
    for (const [p, i, v] of a) for (const [q, j, w] of b) { if ((p === '+' || p === '-') && (q === '+' || q === '-')) continue; out.push({ r: { s: [p === 'sq' ? [p] : [p, i], [q, j]] }, w: v + w + 0.2 }); }
    return out;
  };
  const PART = () => [s1('id', undefined, 0.9)].concat(nums(1, 9).map(k => s1('+', k, 1)), nums(1, 6).map(k => s1('-', k, 1)), [s1('*', 2, 1), s1('*', 3, 1.1), s1('/', 2, 1.1)], nums(10, 13).map(k => s1('to', k, 1.4)), nums(0, 3).map(k => s1('=', k, 1.3)));
  const IF = (conds, part) => { const p = part || PART(), out = []; for (const [c, w] of conds) for (const a of p) for (const b of p) if (a !== b) out.push({ r: { c, a: a.r, b: b.r }, w: 1 + w + a.w + b.w }); return out; };
  const NUMC = [[['even'], 0.3]].concat(nums(3, 11).map(k => [['over', k], 0.3]), [[['mult', 3], 0.7], [['mult', 4], 0.9]]);
  const LAMPC = () => {
    const one = [[['even'], 1], [['not', ['even']], 1]].concat(nums(1, 12).map(k => [['over', k], 1]), nums(1, 12).map(k => [['not', ['over', k]], 1]), nums(3, 5).map(k => [['mult', k], 1.4]), [[['digit', 1], 2], [['not', ['digit', 1]], 2.2]]);
    for (let a = 0; a <= 11; a++) for (let b = a; b <= 11; b++) { one.push([['in', a, b], a === b ? 1.8 : 1.5]); one.push([['not', ['in', a, b]], 1.8]); }
    for (const k of [3, 4]) for (let j = 1; j < k; j++) one.push([['left', k, j], 1.8]);
    for (const k of [3, 4]) one.push([['not', ['mult', k]], 1.7]);
    const two = [], par = [['even'], ['not', ['even']], ['mult', 3], ['not', ['mult', 3]]];
    for (const p of par) for (const q of nums(2, 11)) for (const o of ['over', 'under']) { const s = o === 'over' ? ['over', q] : ['not', ['over', q]]; two.push([['and', p, s], 2.3], [['or', p, s], 2.4], [['xor', p, s], 2.8]); }
    return one.concat(two).concat([[['over', 0], 1.2], [['not', ['over', 0]], 1.2]]);
  };
  const LIBS = {
    num: () => ONE().concat(TWO(), IF(NUMC)),
    lamp: () => LAMPC().map(([c, w]) => ({ r: { l: c }, w })),
    abc() {
      const out = [0, 1, 2].map(d => ({ r: { abc: ['round', d] }, w: 1.5 }));
      for (let a = 1; a <= 11; a++) for (let b = a + 1; b <= 12; b++) out.push({ r: { abc: ['size', a, b] }, w: 1.5 });
      const c = [['even'], ['mult', 3]].concat(nums(3, 10).map(k => ['over', k])), t = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]];
      for (const p of c) for (const q of c) if (p !== q && !(p[0] === 'over' && q[0] === 'over')) for (const [i, j, n] of t) out.push({ r: { abc: ['tree', p, i, q, j, n] }, w: 2.4 });
      return out;
    },
    sw() {                                                                      // a box with a lamp that can be switched
      const out = ONE().concat(TWO(), IF(NUMC)), p = PART(), few = p.filter(x => !(x.r.s[0][0] === '=' || x.r.s[0][0] === 'to')).filter(x => x.r.s[0][1] === undefined || x.r.s[0][1] <= 6);
      out.push(...IF([[['on'], 0]], ONE().filter(x => x.w <= 1.4 && !(x.r.s[0][0] === 'to' && x.r.s[0][1] > 13))));
      out.push(...IF([[['xor', ['on'], ['even']], 0.9]].concat([4, 5, 6, 7, 8].map(k => [['xor', ['on'], ['over', k]], 1])), few));
      for (const c of [['and', ['on'], ['even']], ['or', ['on'], ['even']], ['and', ['on'], ['not', ['even']]], ['or', ['on'], ['not', ['even']]]]) out.push(...IF([[c, 0.9]], few));
      for (const x of p) { out.push({ r: { s: x.r.s.concat([['+', 'y']]) }, w: x.w + 1.1 }); out.push({ r: { s: x.r.s.concat([['up', 'y']]) }, w: x.w + 1.1 }); }
      return out;
    },
    dial() {                                                                    // a dial from 1 to 3
      const out = ONE().concat(IF(NUMC, PART().filter(x => x.w <= 1.1))), p = PART().filter(x => x.w <= 1.4 && x.r.s[0][0] !== '=');
      const Y = [[['+', 'y'], 1], [['-', 'y'], 1], [['*', 'y'], 1], [['up', 'y'], 2.2], [['least', 'y'], 1.6]];
      for (const [y, w] of Y) { out.push({ r: { s: [y] }, w }); for (const x of p) { if (x.r.s[0][0] === 'id') continue; out.push({ r: { s: [y, x.r.s[0]] }, w: w + x.w + 0.2 }, { r: { s: [x.r.s[0], y] }, w: w + x.w + 0.2 }); } }
      for (const k of nums(1, 9)) out.push({ r: { s: [['y+', k]] }, w: 1.8 }, { r: { s: [['y-', k]] }, w: 1.8 }, { r: { s: [['y^', k]] }, w: 1.9 });
      for (const k of nums(1, 6)) out.push({ r: { s: [['up', 'y'], ['-', k]] }, w: 2.6 });
      return out;
    },
    mem() {                                                                     // a box that remembers
      const one = ONE(), out = one.concat(TWO().filter(x => x.w <= 2.6)), P = PART().filter(x => x.w <= 1.1);
      const M = [[['+', 'p'], 1.4], [['=', 'p'], 1.4], [['gap', 'p'], 1.6], [['-', 'p'], 1.6], [['least', 'p'], 1.7], [['cap', 'p'], 1.8], [['least', 'm'], 1.6], [['+', 't'], 1.4], [['+', 'a'], 1.6], [['gap', 'a'], 1.8], [['=', 'a'], 1.8], [['-', 'a'], 1.8], [['=', 't'], 1.8], [['=', 'm'], 1.9], [['+', 'm'], 2], [['*', 'p'], 1.8], [['gap', 'm'], 2]];
      for (const [m, w] of M) { out.push({ r: { s: [m] }, w }); for (const k of nums(1, 6)) out.push({ r: { s: [m, ['+', k]] }, w: w + 1.1 }, { r: { s: [m, ['-', k]] }, w: w + 1.1 }); out.push({ r: { s: [m, ['*', 2]] }, w: w + 1.1 }, { r: { s: [['*', 2], m] }, w: w + 1.1 }); for (const k of [8, 10, 12, 15, 20]) out.push({ r: { s: [m, ['cap', k]] }, w: w + 1.5 }); }
      out.push(...IF([[['turn', 2, 1], 0.5], [['up'], 0.6], [['kin'], 0.9], [['again'], 0.7], [['old'], 1], [['rec'], 0.8], [['start'], 0.8], [['turn', 3, 0], 0.9], [['even'], 0.3]].concat([4, 5, 6, 7, 8].map(k => [['over', k], 0.4])), P));
      const mm = [s1('+', 'p', 1.4), s1('-', 'p', 1.6), s1('gap', 'p', 1.6), s1('=', 'p', 1.4), s1('id', undefined, 0.9), s1('*', 2, 1), s1('=', 0, 1.3)];
      out.push(...IF([[['turn', 2, 1], 0.5], [['up'], 0.6], [['kin'], 0.9], [['even'], 0.3]].concat([5, 6, 7, 8].map(k => [['over', k], 0.4])), mm));
      for (const k of nums(6, 20)) out.push({ r: { tank: k }, w: 2.6 }, { r: { until: k }, w: 2.7 }, { r: { clock: k }, w: 2.6 }, { r: { lap: k }, w: 2.7 });
      for (const [c, w] of [[['even'], 2.4], [['not', ['even']], 2.4]].concat(nums(3, 11).map(k => [['over', k], 2.5]), nums(3, 11).map(k => [['not', ['over', k]], 2.5]))) out.push({ r: { hold: c }, w });
      return out;
    },
    dice() {                                                                    // two dice, one lamp
      const c = [[['near'], 1.3], [['twins'], 1.2], [['first'], 1.2], [['alike'], 1.3], [['far', 2], 1.6], [['far', 3], 1.6]].concat(nums(3, 11).map(k => [['sum', k], 1.2]), nums(4, 10).map(k => [['sumis', k], 1.6]), nums(1, 6).map(k => [['has', k], 1.4]), nums(2, 6).map(k => [['over', k], 1.4]), nums(2, 6).map(k => [['dial', k], 1.4]), [[['even'], 1.5]]);
      const out = []; for (const [q, w] of c) out.push({ r: { l: q }, w }, { r: { l: ['not', q] }, w: w + 0.1 });
      for (let i = 0; i < c.length; i++) for (let j = i + 1; j < c.length; j++) out.push({ r: { l: ['and', c[i][0], c[j][0]] }, w: c[i][1] + c[j][1] + 0.6 }, { r: { l: ['or', c[i][0], c[j][0]] }, w: c[i][1] + c[j][1] + 0.6 });
      return out;
    },
    dice2() {                                                                   // two dice, a number
      const p = [s1('+', 'y', 1), s1('*', 'y', 1.1), s1('gap', 'y', 1.2), s1('least', 'y', 1.2), s1('cap', 'y', 1.2), s1('id', undefined, 1.2), s1('=', 'y', 1.2), s1('=', 0, 1.4), s1('*', 2, 1.6), s1('+', 6, 1.8)], out = p.slice();
      for (const a of p) for (const k of [1, 2, 3, 4, 5, 10]) out.push({ r: { s: a.r.s.concat([['+', k]]) }, w: a.w + 1.2 }, { r: { s: a.r.s.concat([['-', k]]) }, w: a.w + 1.2 });
      for (const a of p) out.push({ r: { s: a.r.s.concat([['*', 2]]) }, w: a.w + 1.2 });
      out.push({ r: { s: [['*', 10], ['+', 'y']] }, w: 1.6 }, { r: { s: [['*', 2], ['+', 'y']] }, w: 2.2 });
      out.push(...IF([[['alike'], 0.4], [['twins'], 0.5], [['near'], 0.6], [['first'], 0.5], [['even'], 0.6], [['has', 6], 0.8], [['has', 1], 0.8]].concat(nums(5, 9).map(k => [['sum', k], 0.6])), p));
      return out;
    },
    cards(list) {                                                               // these cards are inside, the order is open
      const perm = l => l.length < 2 ? [l] : l.flatMap((x, i) => perm(l.slice(0, i).concat(l.slice(i + 1))).map(q => [x].concat(q)));
      return perm(list).map((s, i) => ({ r: { s }, w: 1 + i * 0.01 }));
    },
    some(list, n) {                                                             // n of these cards are inside
      const pick = (l, k) => k === 0 ? [[]] : l.flatMap((x, i) => pick(l.slice(0, i).concat(l.slice(i + 1)), k - 1).map(q => [x].concat(q)));
      return pick(list, n).map(s => ({ r: { s }, w: 1 }));
    },
    hall() { const out = LIBS.num(); for (const a of nums(2, 7)) for (const b of nums(a + 2, 14)) for (const k of nums(0, 3)) out.push({ r: { s: [['least', a], k ? ['+', k] : ['id'], ['cap', b + k]] }, w: k ? 3.3 : 2.4 }); return out; },
    neck() { return LIBS.num().concat((() => { const l = PARTS2(), out = []; for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) out.push({ r: { min: [l[i].r, l[j].r] }, w: 0.9 + l[i].w + l[j].w }, { r: { max: [l[i].r, l[j].r] }, w: 0.9 + l[i].w + l[j].w }); return out; })()); },
    tray() {
      const out = [2, 3, 4, 5].map(k => ({ r: { worth: k }, w: 1 + k / 20 })).concat([1.5, 2.5, 3.5].map(k => ({ r: { worth: k }, w: 1.35 })));
      out.push({ r: { tray: [1, 1, -1, 0] }, w: 1 }, { r: { tray: [0, 1, 0, 0] }, w: 1.05 }, { r: { tray: [1, 0, 0, 0] }, w: 1.1 }, { r: { tray: [1, 1, 0, 0] }, w: 1.2 });
      const c = nums(-6, 6); for (const a of c) for (const b of c) for (const d of c) if (Math.abs(a) + Math.abs(b) + Math.abs(d) > 0) out.push({ r: { tray: [a, b, d, 0] }, w: 2 + (Math.abs(a) + Math.abs(b) + Math.abs(d)) / 8 });
      return out;
    },
    beat() {
      const own = []; for (let p = 2; p <= 7; p++) for (let f = 0; f < p; f++) own.push({ r: { beat: [p, f] }, w: 1.6 });
      const pr = [0, 1, 2, 3].map(d => ({ r: { press: d }, w: d ? 1.7 : 1 })), out = own.concat(pr, [{ r: { flip: 1 }, w: 1.8 }, { r: { every: 2 }, w: 2 }, { r: { every: 3 }, w: 2 }, { r: { beat: [1, 0] }, w: 1.4 }]);
      for (const a of pr) for (const b of own) { out.push({ r: { either: [a.r, b.r] }, w: a.w + b.w + 0.6 }); out.push({ r: { both: [a.r, b.r] }, w: a.w + b.w + 0.6 }); }
      return out;
    }
  };
  const PARTS2 = () => [s1('id', undefined, 0.9)].concat(nums(1, 9).map(k => s1('+', k, 1)), [s1('*', 2, 1), s1('*', 3, 1.1)], nums(8, 20).map(k => s1('to', k, 1.4)), nums(5, 16).map(k => s1('=', k, 1.2)));
  /** A list of machines from outside this world (js/engine/hide.js: every machine of two cards a player can lay). */
  W.add = (name, make) => { LIBS[name] = make; };
  const libs = new Map();
  /** name is a word or [word, …what it needs]. Every entry: { r: rule, w: weight, f }. */
  W.lib = name => {
    const key = JSON.stringify(name); let l = libs.get(key);
    if (!l) { const [n, ...rest] = [].concat(name); l = LIBS[n](...rest); const plain = n !== 'mem' && n !== 'beat'; for (const e of l) { e.f = compile(e.r); e.plain = plain; } if (libs.size > 40) libs.clear(); libs.set(key, l); }
    return l;
  };
  /** The weight the finder gives a rule: that of the lightest machine in the library that does the same on these feeds. */
  W.weight = (lib, rule, seqs) => { const f = fn(rule); let best = 9; for (const e of W.lib(lib)) if (e.w < best && seqs.every(q => TR.same(run(e.f, q), run(f, q)))) best = e.w; return best; };
  const run = (f, seq) => { let S = fresh(); return seq.map(q => { if (q === 'r') { S = fresh(); return null; } const [o, T] = step(f, S, q); S = T; return o; }); };
  const NONE = fresh(), quick = (f, q) => f(q[0], q[1] === undefined ? 0 : q[1], NONE);       // boxes without a memory need no state
  W.run = (e, seq) => e.plain ? seq.map(q => q === 'r' ? null : quick(e.f, q)) : run(e.f || fn(e.r || e), seq);

  /** The machines that fit what was seen: [{ e, S }], S = what the machine remembers now. */
  /** The library sorted by what each machine says to a first feed: made once for each feed, so that most machines are never looked at again. */
  const shelves = new WeakMap();
  const shelf = (lib, q) => {
    const l = W.lib(lib); let by = shelves.get(l); if (!by) shelves.set(l, by = new Map()); const k = q.join(); let m = by.get(k); if (m) return m;
    by.set(k, m = new Map()); const S = fresh(); for (const e of l) { const o = e.plain ? quick(e.f, q) : step(e.f, S, q)[0], b = m.get(o); if (b) b.push(e); else m.set(o, [e]); } return m;
  };
  const kept = [];                                                                    // the last few answers: the run, the signs and the second test ask the same thing
  W.track = (lib, seq, outs) => {
    const key = JSON.stringify([lib, seq, outs]), old = kept.find(k => k.key === key); if (old) return old.out;
    const out = [], first = seq.findIndex(q => q !== 'r'), some = first < 0 || typeof seq[first][0] !== 'number' ? W.lib(lib) : shelf(lib, seq[first]).get(outs[first]) || [];
    for (const e of some) {
      let S = NONE, good = true;
      if (e.plain) { for (let i = 0; i < seq.length && good; i++) if (seq[i] !== 'r' && quick(e.f, seq[i]) !== outs[i]) good = false; if (good) out.push({ e, S }); continue; }
      S = fresh();
      for (let i = 0; i < seq.length; i++) { if (seq[i] === 'r') { S = fresh(); continue; } const q = step(e.f, S, seq[i]); if (q[0] !== outs[i]) { good = false; break; } S = q[1]; }
      if (good) out.push({ e, S });
    }
    kept.push({ key, out }); if (kept.length > 4) kept.shift();
    return out;
  };
  /** What this machine would say to the next feed; the machine itself stays as it is. */
  W.peek = (m, feed) => m.e.plain ? quick(m.e.f, feed) : step(m.e.f, m.S, feed)[0];
  W.next = (m, feed) => m.e.plain ? m : ({ e: m.e, S: feed === 'r' ? fresh() : step(m.e.f, m.S, feed)[1] });
  /** Light machines count more: one step more makes a machine three times less likely. */
  W.mass = list => list.reduce((s, m) => s + Math.pow(3, -m.e.w), 0);

  /* ---------- the wide finder: more rules than the libraries hold, found by splitting the runs ---------- */
  const wideSteps = new Map(), wideConds = new Map();
  const stepsOf = d => {
    const k = d.reset ? 'mem' : d.y || 'num'; if (wideSteps.has(k)) return wideSteps.get(k);
    const l = ONE().concat(nums(13, 30).map(k => s1('+', k, 1.1)), nums(11, 20).map(k => s1('-', k, 1.1)), nums(6, 9).map(k => s1('*', k, 1.4)), nums(25, 40).map(k => s1('to', k, 1.5)), nums(21, 40).map(k => s1('=', k, 1.3)), nums(17, 24).map(k => s1('cap', k, 1.5)));
    const y = [['+', 1], ['*', 1.1], ['gap', 1.2], ['least', 1.2], ['cap', 1.2], ['=', 1.2], ['-', 1.2]].map(([o, w]) => s1(o, 'y', w)), m = [['+', 'p', 1.4], ['=', 'p', 1.4], ['gap', 'p', 1.6], ['-', 'p', 1.6], ['least', 'p', 1.7], ['cap', 'p', 1.8], ['least', 'm', 1.6], ['=', 'm', 1.9], ['+', 't', 1.4], ['=', 't', 1.8], ['+', 'a', 1.6], ['gap', 'a', 1.8], ['=', 'a', 1.8], ['=', 'n', 1.8], ['+', 'n', 1.9], ['*', 'n', 1.9], ['*', 'p', 1.8], ['+', 'm', 2]].map(([o, k, w]) => s1(o, k, w));
    if (k === 'die') { for (const e of y.slice(0, 3)) for (const j of nums(1, 9)) for (const o of ['+', '-']) l.push({ r: { s: e.r.s.concat([[o, j]]) }, w: e.w + 1.2 }); l.push(...y); } else if (k === 'dial') l.push(...y); else if (k === 'mem') l.push(...m);
    for (const e of l) e.f = compile(e.r); l.sort((a, b) => a.w - b.w); wideSteps.set(k, l); return l;
  };
  const condsOf = d => {
    const k = d.reset ? 'mem' : d.y || 'num'; if (wideConds.has(k)) return wideConds.get(k);
    const x = [[['even'], 0.3]].concat(nums(2, 14).map(k => [['over', k], 0.3]), [[['mult', 3], 0.7], [['mult', 4], 0.9], [['mult', 5], 1.1]]), out = k === 'die' ? [] : x.slice();
    if (k === 'num') for (let a = 1; a <= 12; a++) for (let b = a; b <= 13; b++) out.push([['in', a, b], a === b ? 1.4 : 1.6]);
    if (k === 'lamp') for (const [c, w] of x) out.push([['xor', ['on'], c], w + 0.6], [['and', ['on'], c], w + 0.6], [['or', ['on'], c], w + 0.6], [['and', ['on'], ['not', c]], w + 0.7], [['or', ['on'], ['not', c]], w + 0.7]);
    if (k === 'lamp') out.push([['on'], 0]);
    if (k === 'dial') out.push([['dial', 2], 0.4], [['dial', 3], 0.4]);
    if (k === 'die') { out.push([['alike'], 0.4], [['twins'], 0.5], [['near'], 0.6], [['first'], 0.5], [['even'], 0.6]); for (const j of nums(3, 11)) out.push([['sum', j], 0.6]); for (const j of nums(1, 6)) out.push([['has', j], 0.8], [['over', j], 0.7], [['dial', j], 0.7]); for (const j of [2, 3, 4]) out.push([['far', j], 0.8]); }
    if (k === 'mem') { out.push([['turn', 2, 1], 0.5], [['up'], 0.6], [['and', ['up'], ['not', ['start']]], 0.7], [['kin'], 0.9], [['again'], 0.7], [['old'], 1], [['rec'], 0.8], [['start'], 0.8]); for (const j of [0, 1, 2]) out.push([['turn', 3, j], 0.9]); for (const j of nums(4, 12)) out.push([['last', j], 1]); for (const j of nums(5, 25)) out.push([['total', j], 1.1]); }
    const l = out.map(([c, w]) => ({ c, w, f: when(c) })); wideConds.set(k, l); return l;
  };
  /** The feeds of a row with what the box remembers at each of them. */
  const points = (seq, outs) => { let S = fresh(); const l = []; seq.forEach((q, i) => { if (q === 'r') { S = fresh(); return; } l.push({ x: q[0], y: q[1] === undefined ? 0 : q[1], T: Object.assign({}, S, { n: S.n + 1 }), o: outs[i], i }); S = step(() => 0, S, q)[1]; }); return l; };
  const asked = (ask, v) => points(ask.seq, ask.seq.map((q, i) => { const j = ask.want.indexOf(i); return j < 0 ? null : v[j]; })).filter(p => p.o !== null);
  /* lamps: two conditions together */
  let pairs = null;
  const lampPairs = () => {
    if (pairs) return pairs; const b = [[['even'], 1], [['prime'], 1.8], [['square'], 1.8]].concat([3, 4, 5, 6].map(k => [['mult', k], 1.4]), nums(1, 13).map(k => [['over', k], 1]), nums(0, 13).map(k => [['is', k], 1.4])); for (const k of [3, 4, 5, 6]) for (let j = 1; j < k; j++) b.push([['left', k, j], 1.8]);
    for (let i = 1; i < 12; i++) for (let j = i + 1; j < 13; j++) b.push([['in', i, j], 1.5]);
    return pairs = b.concat(b.map(([c, w]) => [['not', c], w + 0.2])).map(([c, w]) => ({ c, w, f: when(c) }));
  };
  const lampFit = pts => {
    const l = lampPairs(), want = mask(p => p.o === 1, pts), full = (1 << pts.length) - 1, M = l.map(e => mask(p => e.f(p.x, p.y, p.T), pts)); let best = null; const take = (c, w) => { if (!best || w < best.w - 1e-9) best = { r: { l: c }, w }; };
    for (let i = 0; i < l.length; i++) { if (M[i] === want) take(l[i].c, l[i].w); for (let j = i + 1; j < l.length; j++) { const w = l[i].w + l[j].w + 0.4; if (best && w >= best.w) continue; if ((M[i] & M[j]) === want) take(['and', l[i].c, l[j].c], w); else if ((M[i] | M[j]) === want) take(['or', l[i].c, l[j].c], w); else if (((M[i] ^ M[j]) & full) === want) take(['xor', l[i].c, l[j].c], w + 0.4); } }
    return best;
  };
  const splits = d => d.kind === 'num' && !d.cards;
  const mask = (f, pts) => { let m = 0; for (let i = 0; i < pts.length; i++) if (f(pts[i])) m |= 1 << i; return m; };      // which of the points a step or a condition holds for
  /** The lightest machine that fits these runs and also gives this answer. Null if I know none. `alive`: the library machines that fit the runs, if they are at hand. */
  W.explain = (d, seq, outs, ask, answer, alive) => {
    let best = null; const take = (r, w) => { if (!best || w < best.w - 1e-9) best = { r, w }; };
    for (const m of alive || W.track(d.lib, seq, outs)) { if (best && m.e.w >= best.w) continue; const a = W.run(m.e, ask.seq); if (ask.want.every((q, j) => a[q] === answer[j])) take(m.e.r, m.e.w); }
    if (d.kind === 'lamp' && d.y !== 'die' && !best) return lampFit(asked(ask, answer).concat(points(seq, outs)));
    if (!splits(d)) return best;
    const all = asked(ask, answer).concat(points(seq, outs)), steps = stepsOf(d), M = steps.map(e => mask(p => e.f(p.x, p.y, p.T) === p.o, all)), full = (1 << all.length) - 1, light = A => { for (let i = 0; i < M.length; i++) if ((M[i] & A) === A) return steps[i]; return null; };
    const one = light(full); if (one) take(one.r, one.w);
    for (const c of condsOf(d)) { const A = mask(p => c.f(p.x, p.y, p.T), all); if (!A || A === full) continue; const a = light(A), b = a && light(full & ~A); if (b) take({ c: c.c, a: a.r, b: b.r }, 1 + c.w + a.w + b.w); }
    if (d.y === 'dial' && !best) { const [a, b, c] = [1, 2, 3].map(k => light(mask(p => p.y === k, all))); if (a && b && c) take({ c: ['dial', 3], a: c.r, b: { c: ['dial', 2], a: b.r, b: a.r } }, 2.8 + a.w + b.w + c.w); }      // every mark its own rule
    return best;
  };
  /** After these runs: the weight of the lightest machine that says `right`, and of the lightest that says something else. A half that never showed doesn't count. */
  W.rivals = (d, seq, outs, ask, right, alive) => {
    let good = 99, bad = 99; for (const m of alive || W.track(d.lib, seq, outs)) { const a = W.run(m.e, ask.seq); if (ask.want.every((q, j) => a[q] === right[j])) good = Math.min(good, m.e.w); else bad = Math.min(bad, m.e.w); }
    if (!splits(d)) return [good, bad];
    const pts = points(seq, outs), qs = asked(ask, right), steps = stepsOf(d), P = steps.map(e => mask(p => e.f(p.x, p.y, p.T) === p.o, pts)), Q = steps.map(e => mask(p => e.f(p.x, p.y, p.T) === p.o, qs)), fp = (1 << pts.length) - 1, fq = (1 << qs.length) - 1;
    const side = (A, B) => { let g = 99, b = 99; for (let i = 0; i < P.length && (g > 90 || (b > 90 && B)); i++) if ((P[i] & A) === A) { if ((Q[i] & B) === B) { if (g > 90) g = steps[i].w; } else if (b > 90) b = steps[i].w; } return [g, b]; };
    for (const c of condsOf(d)) { const f = p => c.f(p.x, p.y, p.T), A = mask(f, pts), B = mask(f, qs); if (!A || A === fp) continue; const [g1, b1] = side(A, B), [g2, b2] = side(fp & ~A, fq & ~B), w = 1 + c.w; good = Math.min(good, w + g1 + g2); bad = Math.min(bad, w + b1 + Math.min(g2, b2), w + g1 + b2); }
    return [good, bad];
  };
  /** The smallest number that no part of this rule takes below nothing. */
  W.lowest = r => { let lo = 0; const go = q => { if (!q || typeof q !== 'object') return; if (q.s && !q.s.some(t => t[1] !== undefined && typeof t[1] !== 'number')) while (lo < 6 && [1, 2, 3].some(y => W.below(q, [[lo, y]]))) lo++; [q.a, q.b].concat(q.min || [], q.max || []).forEach(go); }; go(r); return lo; };

  /* ---------- words: the rule in at most eight words or so ---------- */
  let second = null;
  const stepSay = ([op, k]) => {
    if (k === 'p') return { '+': 'adds the one before', '=': 'gives the one before', gap: 'the gap to the one before', '-': 'takes the one before away', least: 'the bigger of this and the one before', cap: 'the smaller of this and the one before', '*': 'times the one before' }[op];
    if (k === 'm') return { least: 'the biggest so far', '=': 'the biggest one before', '+': 'adds the biggest one before', gap: 'the gap to the biggest before' }[op];
    if (k === 'n') return { '=': 'counts how many went in', '+': 'adds how many went in', '*': 'times how many went in' }[op];
    if (k === 'a') return { '+': 'adds the first one', gap: 'the gap to the first one', '=': 'always gives the first one', '-': 'takes the first one away' }[op];
    if (k === 't') return { '+': 'adds up everything so far', '=': 'everything before, added up' }[op];
    if (k === 'y') { const y = second === 'dial' ? 'the dial' : second === 'lamp' ? 'one with the lamp on' : 'the other die'; return { '+': `adds ${y}`, '*': `times ${y}`, gap: `the gap to ${y}`, least: `the bigger of this and ${y}`, cap: `the smaller of this and ${y}`, '=': 'gives the second one', '-': `takes ${y} away`, up: second === 'lamp' ? 'doubles with the lamp on' : `doubles as often as ${y} says` }[op]; }
    return { '+': `adds ${k}`, '-': `takes ${k} away`, '*': k === 2 ? 'doubles' : k === 3 ? 'triples' : `times ${k}`, '/': k === 2 ? 'halves' : `one for every ${k}`, to: `gives what is missing to ${k}`, gap: `how far it is from ${k}`, cap: `never more than ${k}`, least: `never less than ${k}`, left: `what is left after packs of ${k}`, only: `only full packs of ${k}`, packs: `counts packs of ${k}`, '=': `always gives ${k}`, sq: 'times itself', fill: `fills up to full packs of ${k}`, hours: `like a clock with ${k} hours`, half: 'gives half, rounded up', stairs: 'adds up all numbers to this one', 'y+': `adds ${k} as often as the dial says`, 'y-': `takes ${k} away as often as the dial says`, 'y^': `adds ${k}, twice as much at every mark`, rate: 'twice as many in, twice as many out', id: 'gives the same back', up: 'doubles again and again' }[op];
  };
  const whenSay = c => {
    const [n, a, b] = c;
    switch (n) {
      case 'even': return ['even', 'odd']; case 'over': return [`from ${a} on`, `below ${a}`]; case 'in': return [`from ${a} to ${b}`, 'other']; case 'mult': return [Array.from({ length: 3 }, (_, i) => a * (i + 1)).join(', ') + ' …', 'other'];
      case 'on': return ['lamp on', 'lamp off']; case 'turn': return a === 2 ? ['1st, 3rd, 5th', '2nd, 4th, 6th'] : ['every third', 'other']; case 'up': return ['bigger than before', 'not bigger']; case 'kin': return ['same sort as before', 'other sort']; case 'again': return ['the same number again', 'a new one']; case 'old': return ['seen before', 'new']; case 'rec': return ['a new biggest', 'other']; case 'start': return ['the first', 'all others']; case 'last': return [`after ${a} or more`, 'after less']; case 'total': return [`${a} or more so far`, 'less so far'];
      case 'far': return [`${a} or more apart`, 'closer']; case 'sumis': return [`${a} together`, 'other']; case 'is': return [`only ${a}`, 'other'];
      case 'alike': return ['both even or both odd', 'mixed']; case 'twins': return ['twins', 'different']; case 'near': return ['neighbours', 'other']; case 'first': return ['first one bigger', 'other']; case 'sum': return [`${a} or more together`, 'less']; case 'has': return [`with a ${a}`, 'without'];
      case 'dial': return [`dial ${a} or more`, 'below']; case 'xor': return a[0] === 'on' ? (b[0] === 'even' ? ['lamp on and odd, or off and even', 'other'] : [`lamp on and small, or off and big`, 'other']) : ['one of the two', 'both or none'];
      case 'and': return a[0] === 'up' ? ['bigger than before', 'not bigger, or the first'] : a[0] === 'on' ? [`lamp on and ${whenSay(b)[0]}`, 'other'] : [whenSay(a)[0] + ' and ' + whenSay(b)[0], 'other']; case 'or': return [whenSay(a)[0] + ' or ' + whenSay(b)[0], 'other']; case 'not': { const q = whenSay(a); return [q[1], q[0]]; }
    }
    return ['some', 'other'];
  };
  const lampSay = c => {
    const [n, a, b] = c;
    if (n === 'not') { const m = a[0]; return m === 'even' ? 'odd numbers' : m === 'over' ? `numbers below ${a[1]}` : m === 'in' ? `all but ${a[1]} to ${a[2]}` : m === 'mult' ? `all but ${a[1]}, ${2 * a[1]}, ${3 * a[1]} …` : m === 'digit' ? 'numbers without a 1' : m === 'alike' ? 'one even and one odd' : m === 'twins' ? 'two different ones' : m === 'near' ? 'all but neighbours' : m === 'sum' ? `less than ${a[1]} together` : m === 'first' ? 'a first one that isn’t bigger' : m === 'has' ? `throws without a ${a[1]}` : m === 'far' ? `less than ${a[1]} apart` : m === 'dial' ? `a second one below ${a[1]}` : 'all the others'; }
    if (n === 'prime') return 'prime numbers'; if (n === 'square') return '0, 1, 4 and 9';
    if (n === 'and' || n === 'or' || n === 'xor') return lampSay(a) + (n === 'and' ? ', if ' : n === 'or' ? ', or ' : ', or else ') + lampSay(b);
    return { even: 'even numbers', over: `numbers from ${a} on`, in: a === b ? `only ${a}` : `numbers from ${a} to ${b}`, mult: `${a}, ${2 * a}, ${3 * a} …`, left: `every ${a}th, from ${b} on`, digit: `numbers with a ${a} in them`, is: `only ${a}`, near: 'neighbours', twins: 'twins', sum: `${a} or more together`, sumis: `${a} together`, first: 'a first one that is bigger', alike: 'both even or both odd', has: `throws with a ${a}`, far: `${a} or more apart`, dial: `a second one from ${a} on` }[n];
  };
  /** y: what the second thing on the box is, for the words. */
  W.tell = (r, y) => { second = y || null; return tell(r); };
  const tell = r => {
    if (r.s) return r.s.map(stepSay).join(', then ');
    if (r.c) { const q = whenSay(r.c); return `${q[0]}: ${tell(r.a)}. ${q[1][0].toUpperCase() + q[1].slice(1)}: ${tell(r.b)}`; }
    if (r.max) return `${tell(r.max[0])} or ${tell(r.max[1])}, the bigger`;
    if (r.hold) return `keeps ${lampSay(r.hold)}, the next one pushes all out`;
    if (r.min) return `${tell(r.min[0])} or ${tell(r.min[1])}, the smaller`;
    if (r.tank) return `keeps all until ${r.tank}, then lets go`;
    if (r.l) return 'lights for ' + lampSay(r.l);
    if (r.abc) return r.abc[0] === 'round' ? 'A, B, C, A, B, C, round and round' : r.abc[0] === 'size' ? `A below ${r.abc[1]}, C from ${r.abc[2]} on` : `${whenSay(r.abc[1])[0]}: ${'ABC'[r.abc[2]]}. Then ${whenSay(r.abc[3])[0]}: ${'ABC'[r.abc[4]]}. Else ${'ABC'[r.abc[5]]}`;
    if (r.until) return `adds up; from ${r.until} on it starts anew`;
    if (r.lap) return `adds up; ${r.lap} counts as 0`;
    if (r.clock) return `adds up, and starts again after ${r.clock}`;
    if (r.worth) return r.worth % 1 ? `two squares are worth ${2 * r.worth} dots` : `one square is worth ${r.worth} dots`;
    if (r.tray) return TR.same(r.tray, [1, 1, -1, 0]) ? 'as many pieces as before' : TR.same(r.tray, [0, 1, 0, 0]) ? 'the dots stay' : TR.same(r.tray, [1, 0, 0, 0]) ? 'as many dots as squares' : TR.same(r.tray, [1, 1, 0, 0]) ? 'as many dots as pieces before' : 'another sum';
    if (r.beat) return r.beat[0] === 1 ? 'always lit' : `lights every ${r.beat[0]}${r.beat[0] === 2 ? 'nd' : r.beat[0] === 3 ? 'rd' : 'th'} tick`;
    if (r.press !== undefined) return r.press ? `lights ${r.press} after a press` : 'pressing lights it';
    if (r.either) return `${tell(r.either[0])}, and ${tell(r.either[1])}`;
    if (r.both) return `${tell(r.both[0])}, but only every ${r.both[1].beat[0]}th`;
    if (r.flip) return 'a press turns it on, or off';
    return r.every ? `every ${r.every === 2 ? 'second' : 'third'} press lights it` : '';
  };

  /* ---------- the drawing: an instrument in ink, 300 × 164 ---------- */
  const f1 = n => Math.round(n * 10) / 10;
  const BODY = [
    { d: 'M54 62H212a14 14 0 0 1 14 14V150H40V76A14 14 0 0 1 54 62Z', feet: '<path d="M58 150v9M208 150v9"/>', more: '<path d="M40 138H226" class="thin"/>' },
    { d: 'M66 64H200C240 82 240 134 208 151H58C26 134 26 82 66 64Z', feet: '<path d="M70 151l-6 8M196 151l6 8"/>', more: '<path d="M47 90C44 108 47 126 58 140M55 94C52 108 55 122 63 133" class="thin"/>' },
    { d: 'M52 62H214C230 90 230 122 214 150H52C36 122 36 90 52 62Z', feet: '<path d="M66 150v9M200 150v9"/>', more: '<path d="M64 62C50 90 50 122 64 150M202 62C216 90 216 122 202 150" class="thin"/>' },
    { d: 'M42 150V80C42 69 50 62 61 62H203L226 88V150Z', feet: '<path d="M52 150v5h20v-5M194 150v5h20v-5"/>', more: '<path d="M203 62V88H226M52 140H216M52 135H216" class="thin"/>' },
    { d: 'M42 150V122C42 86 70 62 104 62H162C198 62 224 86 224 122V150Z', feet: '<path d="M36 150H230v8H36Z"/>', more: '<path d="M50 122C50 92 74 70 104 70M58 122C58 98 78 78 104 78" class="thin"/>' },
    { d: 'M52 62H214a10 10 0 0 1 10 10V132a10 10 0 0 1-10 10H52a10 10 0 0 1-10-10V72a10 10 0 0 1 10-10Z', feet: '<path d="M60 142l-7 17M206 142l7 17M53 151H213" />', more: '<path d="M50 72V132M216 72V132" class="thin"/>' }
  ];
  const FACE = [
    (cx, cy) => `<circle cx="${cx}" cy="${cy}" r="24"/><path d="M${cx - 15} ${cy + 8}A17 17 0 1 1 ${cx + 15} ${cy + 8}" class="thin"/><path d="M${cx} ${cy + 3}L${cx + 9} ${cy - 11}" class="needle"/><circle cx="${cx}" cy="${cy + 3}" r="2.6" class="full"/>`,
    (cx, cy) => [0, 1, 2, 3, 4].map(i => `<path d="M${cx - 25} ${cy - 16 + i * 8}H${cx + 25}"/>`).join(''),
    (cx, cy) => `<circle cx="${cx - 15}" cy="${cy - 5}" r="11"/><circle cx="${cx + 15}" cy="${cy - 5}" r="11"/><path d="M${cx - 15} ${cy - 5}l4 -6M${cx + 15} ${cy - 5}l4 -6" class="needle"/><path d="M${cx - 13} ${cy + 17}H${cx + 13}"/>`,
    (cx, cy) => [24, 18, 12, 6].map(r => `<circle cx="${cx}" cy="${cy}" r="${r}" ${r < 20 ? 'class="thin"' : ''}/>`).join(''),
    (cx, cy) => `<rect x="${cx - 26}" y="${cy - 17}" width="52" height="34" rx="4"/><path d="M${cx - 20} ${cy + 7}l8 -11 7 6 9 -13 8 12 8 -6" class="thin"/>`,
    (cx, cy) => { let d = ''; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, c = Math.cos(a), s = Math.sin(a); d += `M${f1(cx + 15 * c)} ${f1(cy + 15 * s)}L${f1(cx + 23 * c)} ${f1(cy + 23 * s)}`; } return `<circle cx="${cx}" cy="${cy}" r="15"/><circle cx="${cx}" cy="${cy}" r="5"/><path d="${d}" stroke-width="5"/>`; }
  ];
  /* what stands on the roof when there is no lamp: nothing, a handle, a flag, a chimney */
  const ROOF = [x => '', x => `<path d="M${x - 22} 63V54a7 7 0 0 1 7 -7H${x + 15}a7 7 0 0 1 7 7V63"/>`, x => `<path d="M${x} 63V30"/><path d="M${x} 30l19 7 -19 7Z" fill="var(--mc)" class="tint"/>`, x => `<path d="M${x - 9} 63V44H${x + 9}V63M${x - 13} 44H${x + 13}"/><path d="M${x} 37q-7 -4 0 -9t0 -9" class="thin"/>`];
  const bulb = (x, y, r, on, letter) => `<g class="bulb ${on ? 'lit-on' : ''}">${on ? `<path class="rays" d="${[-150, -120, -90, -60, -30].map(a => { const c = Math.cos(a * Math.PI / 180), s = Math.sin(a * Math.PI / 180); return `M${f1(x + (r + 2.5 + r * 0.1) * c)} ${f1(y + (r + 2.5 + r * 0.1) * s)}L${f1(x + r * 1.75 * c)} ${f1(y + r * 1.75 * s)}`; }).join('')}"/>` : ''}<path d="M${x - r * 0.5} ${y + r * 0.85}v${r * 0.45}h${r}v-${r * 0.45}"/><circle cx="${x}" cy="${y}" r="${r}"/>${letter ? `<text x="${x}" y="${y + r * 0.36}" text-anchor="middle" font-size="${r * 1.05}" font-weight="700">${letter}</text>` : on ? '' : `<path class="thin" d="M${x - r * 0.45} ${y}q${r * 0.22} -${r * 0.5} ${r * 0.45} 0t${r * 0.45} 0"/>`}</g>`;
  const PIPS = [[], [[0, 0]], [[-1, -1], [1, 1]], [[-1, -1], [0, 0], [1, 1]], [[-1, -1], [1, -1], [-1, 1], [1, 1]], [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]]];
  const die = (x, y, s, n) => `<g class="die"><rect x="${f1(x - s / 2)}" y="${f1(y - s / 2)}" width="${s}" height="${s}" rx="${f1(s * 0.2)}"/>${PIPS[n].map(([a, b]) => `<circle cx="${f1(x + a * s * 0.27)}" cy="${f1(y + b * s * 0.27)}" r="${f1(s * 0.105)}" class="full"/>`).join('')}</g>`;
  const ball = (x, y, t, cls) => `<g class="ball ${cls || ''}"><circle cx="${x}" cy="${y}" r="17.5"/><text x="${x}" y="${y + 6.8}" text-anchor="middle" font-size="19.5" font-weight="700" class="num">${t}</text></g>`;
  /** Squares and dots: how a tray is drawn. Returns svg inside w × h. */
  W.pieces = (sq, dots, w, h, side) => {
    const n = sq + dots, a = side || 11, per = Math.max(1, Math.min(n > 4 ? Math.ceil(n / (h >= a * 3 + 4 && n > 8 ? 3 : 2)) : n, Math.floor(w / (a + 2)))), rows = Math.ceil(n / per), gap = Math.min(a + 4, w / per);
    return Array.from({ length: n }, (_, i) => { const r = Math.floor(i / per), c = i % per, m = r === rows - 1 ? n - r * per : per, x = w / 2 + (c - (m - 1) / 2) * gap, y = h / 2 + (r - (rows - 1) / 2) * (a + 3); return i < sq ? `<rect class="sq" x="${f1(x - a / 2)}" y="${f1(y - a / 2)}" width="${a}" height="${a}" rx="1.5"/>` : `<circle class="dot" cx="${f1(x)}" cy="${f1(y)}" r="${f1(a * 0.42)}"/>`; }).join('');
  };
  W.die = die; W.bulb = bulb;
  /** o: { look: [body, face, colour, roof], kind: 'num' | 'lamp' | 'abc' | 'tray' | 'beat', y: null | 'lamp' | 'dial' | 'die', yv, cards, reset, feed, out, ghost, move, open } */
  W.draw = (o, cls) => {
    const [b, face, col, roof] = o.look, B = BODY[b % BODY.length], x = o.feed, move = o.move ? ' move' : '';
    const inTok = v => !v ? '' : o.y === 'die' ? die(68, 21, 29, v[0]) + (v[1] ? die(101, 21, 29, v[1]) : '') : o.kind === 'tray' ? `<g transform="translate(48 2)">${W.pieces(v[0][0], v[0][1], 72, 36, 13)}</g>` : o.kind === 'beat' ? '' : ball(84, 20, v[0]);
    let front = '', top = '';
    if (o.cards) { const n = o.cards.length, w = n > 3 ? 42 : 50, g = n > 3 ? 4 : 5, x0 = 133 - (n * w + (n - 1) * g) / 2; front = o.cards.map((c, i) => `<g class="plate-card"><rect x="${x0 + i * (w + g)}" y="${n > 3 ? 90 : 88}" width="${w}" height="32" rx="4"/><text x="${x0 + i * (w + g) + w / 2}" y="${n > 3 ? 111 : 109}" text-anchor="middle" font-size="${c.length > 5 ? (n > 3 ? 11 : 12.5) : 16}" font-weight="700">${c}</text></g>`).join(''); }
    else {
      const both = o.y === 'dial' || o.reset || o.kind === 'beat' || o.y === 'lamp';
      front = FACE[face % FACE.length](both ? 172 : 133, 106);
      if (o.y === 'dial') front += `<circle cx="84" cy="108" r="25"/>${[1, 2, 3].map(i => { const a = (i - 2) * 0.95 - Math.PI / 2, c = Math.cos(a), s = Math.sin(a); return `<text x="${f1(84 + 16.5 * c)}" y="${f1(108 + 16.5 * s + 4.5)}" text-anchor="middle" font-size="12.5" font-weight="${o.yv === i ? 800 : 500}">${i}</text>`; }).join('')}<path class="needle" stroke-width="4" d="M84 112L${f1(84 + 10 * Math.cos((o.yv - 2) * 0.95 - Math.PI / 2))} ${f1(112 + 10 * Math.sin((o.yv - 2) * 0.95 - Math.PI / 2))}"/>`;
      if (o.y === 'lamp') front += `<rect x="70" y="86" width="28" height="42" rx="7"/><path d="M84 107V${o.yv ? 93 : 121}" stroke-width="7" class="lever"/>`;
      if (o.reset) front += `<circle cx="84" cy="107" r="17"/><path d="M76 103a9 9 0 1 1 -1 7M75 97v7h7" class="mid"/>`;
      if (o.kind === 'beat') front += `<rect x="64" y="${o.feed && o.feed[0] ? 101 : 94}" width="40" height="${o.feed && o.feed[0] ? 11 : 18}" rx="6" class="push"/><path d="M58 112H110"/>`;
    }
    if (o.y === 'lamp') top = bulb(172, 40, 14, o.yv);
    if (o.kind === 'lamp') top = bulb(o.y === 'lamp' ? 210 : 178, 38, 17, o.out === 1);
    if (o.kind === 'beat') top = bulb(172, 38, 17, o.out === 1);
    if (o.kind === 'abc') top = [0, 1, 2].map(i => bulb(140 + i * 36, 41, 13.5, o.out === i, 'ABC'[i])).join('');
    if (!top) top = ROOF[(roof || 0) % ROOF.length](b % BODY.length === 4 ? 142 : b % BODY.length === 1 ? 172 : 182);
    const chute = o.kind === 'num' || o.kind === 'tray' ? '<path d="M221 108L243 121V143H294V136M223 128L232 133V143" />' : '';
    const outV = o.out === undefined || o.out === null ? '' : o.kind === 'num' ? `<g class="pop">${ball(264, 124, o.out, o.out === '?' ? 'ask' : '')}</g>` : o.kind === 'tray' ? `<g class="pop" transform="translate(236 ${o.out[1] === '?' ? 96 : 100})">${o.out[1] === '?' ? W.pieces(o.out[0], 0, 30, 44, 12) + '<text x="44" y="30" text-anchor="middle" font-size="20" font-weight="700">?</text>' : W.pieces(o.out[0], o.out[1], 60, 42, 11)}</g>` : '';
    const funnel = o.kind === 'beat' ? '' : '<path d="M58 42H110L96 62H72Z" class="base"/><path d="M58 42H110L96 62H72Z" class="skin"/><path d="M54 42H114"/>';
    return `<svg class="mx-svg${o.ghost ? ' ghost' : ''}${move} ${cls || ''}" viewBox="30 0 268 162" preserveAspectRatio="xMidYMax meet" style="--mc:var(--c${1 + col % 4})" aria-hidden="true"><g class="ink">${B.feet}<g class="hum">${funnel}<path d="${B.d}" class="base"/><path d="${B.d}" class="skin"/>${B.more}${front}${top}</g>${chute}</g>${o.kind === 'beat' ? '' : o.move ? `<g class="drop">${inTok(x)}</g>` : inTok(x)}${outV}</svg>`;
  };
  W.bodies = BODY.length; W.faces = FACE.length; W.roofs = ROOF.length;
})();
