/* Six small made-up worlds for the everyday bets. Each is TR.caseWorlds[name](p, seed) → { marks: 100 outcomes, tally: [side 0, side 1], better: 0 | 1 }.
   A mark has `s`, the side that came out ahead this time, and whatever its picture needs. Only + − × ÷ and square roots, so that every device gets the same hundred.
   Chances are dealt out evenly over the hundred (one from each hundredth) instead of being rolled, so a world shows what is typical, not a lucky streak.

     few    a few draws from a mix    { a: [good, of], b: [good, of] }      how good is each really, if most things are liked by about six in ten?
                                      { size: [15, 900], end: 'last' }       a hundred schools, half tiny, half huge: who is at the end of the list?
     drift  extremes drift back       { a: [usual, today, swing], b: [...] } the next day
     cause  a second cause            { n: [[easy, hard], [easy, hard]], ok: [[…], […]] }  two workshops, a hundred jobs each
     start  a common or rare start    { n: [2, 40], sets: [1, 0.2] }         who set it off?
     sum    a sum that stays          { a, b, max }                          two bags repacked by a hundred pairs of travellers
     order  two steps in either order { price, off, part: [1, 4] }           fixed sum first (side 0) or share first (side 1), a hundred prices
     share  so many of a hundred      { win: [4, [5, 21]] } | { of: [[30, 600], [6, 30]] }   won games, first to 5 or to 21 points · stolen bikes: fewer is better
     sure   nothing is dealt          { do: 'pizza', … }                      it is counted out from the numbers of the story, see COUNT; better is worked out, never typed in
              { do: 'sums', v: [E, E], ask, eq }   for bets that compare two amounts, see CALC. E is a number or [sign, E, …]; view 'amounts', with world.bars: what each bar stands for

   TR.caseViews[view](d, world, k, box) → svg: the pictures of `sure` after k of 20 steps, box { w, h, last }. d.sides[i] is the side that stands at place i. */
(function () {
  'use strict';
  const TR = globalThis.TR, W = TR.caseWorlds = {}, N = 100;
  const even = r => r.shuffle(Array.from({ length: N }, (_, i) => (i + r()) / N));
  const tallied = marks => { const t = [0, 0]; for (const m of marks) t[m.s]++; return { marks, tally: t, better: t[0] >= t[1] ? 0 : 1 }; };
  const pow = (x, n) => { let y = 1; for (let i = 0; i < n; i++) y *= x; return y; };

  /** How good is something really that did well `k` times out of `n`? A hundred typical answers, 0 to 1. */
  function real(k, n, u) {
    const G = 240, a = k + 2, b = n - k + 1, top = a / (a + b), w = []; let sum = 0;      // before any try: good about six times in ten, very mixed
    for (let i = 0; i < G; i++) { const x = (i + 0.5) / G; const y = pow(x / top, a) * pow((1 - x) / (1 - top), b); w.push(y); sum += y; }
    return u.map(v => { let s = 0, i = 0; const goal = v * sum; while (i < G - 1 && s + w[i] < goal) s += w[i++]; return (i + (w[i] ? (goal - s) / w[i] : 0.5)) / G; });
  }
  /* A bell curve from evenly dealt numbers: the sum of twelve, which needs no logarithm. */
  const bell = r => { let s = -6; for (let i = 0; i < 12; i++) s += r(); return s; };

  W.few = function (p, seed) {
    const r = TR.rng('few' + seed);
    if (p.size) {
      const marks = r.shuffle(Array.from({ length: N }, (_, i) => i % 2)).map(g => ({ g, x: 0.5 + bell(r) * (0.45 / Math.sqrt(p.size[g]) + 0.012) }));
      const by = marks.map((_, i) => i).sort((a, b) => p.end === 'last' ? marks[a].x - marks[b].x : marks[b].x - marks[a].x);
      const t = [0, 0]; by.slice(0, 10).forEach(i => { t[marks[i].g]++; });
      marks.forEach(m => { m.s = m.g; });
      return { marks, tally: t, better: marks[by[0]].g, ring: by[0] };
    }
    const a = real(p.a[0], p.a[1], even(r)), b = real(p.b[0], p.b[1], even(r));
    return tallied(a.map((x, i) => ({ s: x > b[i] ? 0 : 1, x, y: b[i] })));
  };
  W.drift = function (p, seed) {
    const r = TR.rng('drift' + seed), next = q => Math.round(q[0] + (q[1] - q[0]) * 0.1 + bell(r) * q[2]);
    const marks = []; while (marks.length < N) { const x = next(p.a), y = next(p.b); if (x !== y) marks.push({ s: x > y ? 0 : 1, x, y }); }
    return tallied(marks);
  };
  W.cause = function (p, seed) {
    const r = TR.rng('cause' + seed), marks = [];
    p.n.forEach((n, s) => { const m = []; n.forEach((c, k) => { const good = Math.round(c * p.ok[s][k]); for (let i = 0; i < c; i++) m.push({ g: s, k, ok: i < good }); }); marks.push(...r.shuffle(m)); });
    const rate = [0, 1].map(s => { const m = marks.filter(x => x.g === s && x.k === p.mine); return Math.round(100 * m.filter(x => x.ok).length / m.length); });
    return { marks, tally: rate, better: rate[0] >= rate[1] ? 0 : 1 };
  };
  W.start = function (p, seed) {
    const r = TR.rng('start' + seed), a = p.n[0] * p.sets[0], b = p.n[1] * p.sets[1];
    return tallied(even(r).map(u => ({ s: u < a / (a + b) ? 0 : 1 })));
  };
  W.sum = function (p, seed) {
    const r = TR.rng('sum' + seed), T = (p.a + p.b) * 2, M = p.max * 2, marks = [];         // in half kilos
    for (let i = 0; i < N; i++) {
      const things = []; let left = T; while (left > 0) { const x = Math.min(left, r.range(1, 6)); things.push(x); left -= x; }
      let can = [true]; for (const x of things) { const c = can.slice(); can.forEach((ok, k) => { if (ok) c[k + x] = true; }); can = c; }
      const tries = []; can.forEach((ok, k) => { if (ok) tries.push(k); });
      const good = tries.filter(k => k <= M && T - k <= M), near = tries.filter(k => Math.abs(k - T / 2) <= 9), a = good.length ? r.pick(good) : r.pick(near.length ? near : tries);
      marks.push({ s: good.length ? 0 : 1, a: a / 2, b: (T - a) / 2 });
    }
    return tallied(marks);
  };
  W.order = function (p, seed) {
    const r = TR.rng('order' + seed), [u, v] = p.part, end = x => [(x - p.off) * (v - u) / v, x * (v - u) / v - p.off];
    const prices = r.shuffle(Array.from({ length: N }, (_, i) => p.off * 2 + i * 2)); prices[0] = p.price;
    return tallied(prices.map(x => { const e = end(x); return { s: e[0] < e[1] ? 0 : 1, x, e }; }));
  };

  /* ---------- so many of a hundred, once on each side ---------- */
  /** The chance to be the first with n points, if q of ten points are won. */
  const race = (q, n) => { let row = Array(n + 1).fill(1); for (let a = 1; a <= n; a++) { const next = [0]; for (let b = 1; b <= n; b++) next[b] = (q * row[b] + (10 - q) * next[b - 1]) / 10; row = next; } return row[n]; };      // a, b: points still missing
  W.share = function (p, seed) {
    const r = TR.rng('share' + seed), c = p.win ? p.win[1].map(n => Math.round(100 * race(p.win[0], n))) : p.of.map(x => Math.round(100 * x[0] / x[1])), marks = [];
    c.forEach((n, s) => { r.shuffle(Array.from({ length: N }, (_, i) => i < n)).forEach(ok => marks.push({ s, ok })); });
    const lost = p.of || Math.max(...c) > 60, tally = lost ? (p.of ? [c[1], c[0]] : [100 - c[1], 100 - c[0]]) : c;      // where both win often, the lost games are compared
    return { marks, c, tally, better: tally[0] >= tally[1] ? 0 : 1 };
  };

  /* ---------- nothing is dealt: it is counted out ---------- */
  const step = (x, o) => o[0] === 'less' ? x - o[1] : o[0] === 'cut' ? x * (o[2] - o[1]) / o[2] : x * (o[2] + o[1]) / o[2];      // ['less', 20] · ['cut', 1, 10] · ['up', 1, 10]
  const COUNT = {
    /* one big pizza against two small ones: a dot is 25 square centimetres */
    pizza: p => { const v = [Math.round(p.D * p.D * 0.0314), 2 * Math.round(p.d * p.d * 0.0314)]; return { v, better: v[0] > v[1] ? 0 : 1 }; },
    /* two queues: 3 seconds a thing, 40 to pay */
    queues(p) {
      const lane = (n, x) => { const b = []; let t = 0; for (let i = 0; i < n; i++) { b.push([t, t += x * 3, 'a', String(x)]); b.push([t, t += 40, 'b', 'pay']); } return { rows: [b], end: t, says: t + ' s' }; };
      const lanes = [lane(p.a, p.x), lane(p.b, p.y)]; return { v: lanes.map(l => l.end), lanes, better: lanes[0].end < lanes[1].end ? 0 : 1 };
    },
    /* six pizzas, one oven: with help (side 0) and alone */
    oven(p) {
      const run = hands => { const make = Array.from({ length: hands }, () => []), bake = []; let end = 0; for (let i = 0; i < 6; i++) { const t = Math.floor(i / hands) * p.m, on = Math.max(t + p.m, end); make[i % hands].push([t, t + p.m, 'a', String(i + 1)]); bake.push([on, end = on + p.b, 'b', String(i + 1)]); } return { rows: make.concat([bake]), end, says: end + ' min' }; };
      const lanes = [run(2), run(1)]; lanes[0].name = 'With help'; lanes[1].name = 'Alone'; return { v: lanes.map(l => l.end), lanes, better: lanes[0].end < lanes[1].end ? 0 : 1 };
    },
    /* walk 10 minutes, wait, ride, and the boat leaves at 18:00. Times are minutes after midnight. */
    boat(p) {
      const clock = t => Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0'), lanes = p.leave.map(t => { const there = t + 10, bus = [1020, 1050].find(x => x >= there), end = bus + p.ride, b = [[t, there, 'c', 'walk']]; if (bus > there) b.push([there, bus, 'w', '']); b.push([bus, end, 'a', 'bus ' + clock(bus)]); return { rows: [b], end, says: clock(end), ok: end <= 1080 }; });
      return { v: lanes.map(l => l.end), lanes, from: Math.min(...p.leave), flag: 1080, better: lanes[1].ok ? 1 : 0, fits: lanes[0].ok };
    },
    /* n days or nights in full rounds of `len`; `yes`: the places in a round that mean side 0 */
    laps: p => ({ v: [Math.floor(p.n / p.len), p.n % p.len], better: p.yes.includes(p.n % p.len) ? 0 : 1 }),
    /* the same two steps in either order */
    steps(p) {
      const go = ops => ops.reduce((v, o) => v.concat(step(v[v.length - 1], o)), [p.x]), way = p.ways.map(go), v = way.map(w => w[w.length - 1]);
      return { v, way, better: p.need ? v.indexOf(p.need) : v[0] < v[1] ? 0 : 1 };
    },
    /* everybody plays everybody once; ten minutes a game */
    pairs(p) { const g = []; for (let d = 1; d < p.n; d++) for (let i = 0; i + d < p.n; i++) g.push([i, i + d]); return { v: [p.have, g.length * 10], games: g, better: g.length * 10 <= p.have ? 0 : 1 }; },
    /* from floor 1 to floor a in one minute: is floor b two minutes away, or more? */
    climb: p => ({ v: [2 * (p.a - 1), p.b - 1], better: p.b - 1 === 2 * (p.a - 1) ? 0 : 1 }),
    /* two sweets, one toy, three stickers a bag; six more toys (side 0) or stickers */
    bags(p) { const need = [2, 1, 3], have = [1, 2].map(k => p.have.map((x, i) => x + (i === k ? 6 : 0))), v = have.map(h => Math.min(...h.map((x, i) => Math.floor(x / need[i])))); return { v, have, need, better: v[0] > v[1] ? 0 : 1 }; },
    /* three stops, one door at the back. Side 0 names the parcel of stop 1, side 1 that of stop 3. */
    van(p) { const load = p.end === 'first' ? [[0, 1, 2], [2, 1, 0]] : [[2, 1, 0], [0, 1, 2]]; return { v: [0, 0], load, better: load[0][2] === 0 ? 0 : 1 }; }
  };
  /* A small sum as data: a number, or [sign, sum, …]. It is walked through, never read as code; an unknown sign stops it. `beside` is what several things at the same time take: the longest. */
  const SIGNS = { '+': (...x) => x.reduce((a, b) => a + b, 0), '*': (...x) => x.reduce((a, b) => a * b, 1), '-': (a, b) => a - b, '/': (a, b) => a / b, min: (...x) => Math.min(...x), beside: (...x) => Math.max(...x), max: (...x) => Math.max(...x) };
  const calc = TR.caseCalc = e => { if (typeof e === 'number' && Number.isFinite(e)) return e; if (!Array.isArray(e) || e.length < 2 || !Object.prototype.hasOwnProperty.call(SIGNS, e[0])) throw new Error('not a sum: ' + JSON.stringify(e)); return SIGNS[e[0]](...e.slice(1).map(calc)); };
  Object.assign(COUNT, {
    /* two amounts. ask: 'more' | 'less': the side that has it · 'fits': side 0 if the first is not above the second · 'same': side `eq` if both are the same */
    sums(p) {
      const v = p.v.map(calc), same = Math.abs(v[0] - v[1]) < 1e-9; if (!['more', 'less', 'fits', 'same'].includes(p.ask) || (same && (p.ask === 'more' || p.ask === 'less'))) throw new Error('no side: ' + JSON.stringify(p));
      return { v, better: p.ask === 'same' ? (same ? p.eq : 1 - p.eq) : p.ask === 'more' ? (v[0] > v[1] ? 0 : 1) : v[0] < v[1] || same ? 0 : 1 };
    },
    /* a rule “if A, then B” forbids A without B (`both`: B without A, too). `case`: is it the forbidden box? `know`: [part, value], is the other part sure? */
    rule(p) {
      const boxes = [[1, 1], [0, 1], [1, 0], [0, 0]].map(([a, b]) => ({ a, b, out: !!(a && !b) || !!(p.both && !a && b) })); for (const x of boxes) x.fits = p.case ? x.a === p.case[0] && x.b === p.case[1] : !x.out && [x.a, x.b][p.know[0]] === p.know[1];
      const fit = boxes.filter(x => x.fits); return { v: [fit.length, 4], boxes, better: p.case ? (fit[0].out ? 0 : 1) : new Set(fit.map(x => [x.a, x.b][1 - p.know[0]])).size === 1 ? 0 : 1 };
    },
    /* the way back: the last turn first, and left for right. Side 0: the first turn is left */
    turns(p) { const back = p.there.slice().reverse().map(t => t === 'L' ? 'R' : 'L'); return { v: [0, 0], back, better: back[0] === 'L' ? 0 : 1 }; },
    /* n places: the first falls to the end, so everybody else goes up. Side 0: `up` of them can */
    ladder(p) { const to = Array.from({ length: p.n }, (_, i) => (i + p.n - 1) % p.n), up = to.filter((x, i) => x < i).length; return { v: [p.up, up], to, better: p.up <= up ? 0 : 1 }; },
    /* e blocks east and n north: turning at every corner, or straight across (side 0: that is shorter), against east first and then north */
    blocks(p) {
      const one = [[0, 0]], go = (l, dx, dy) => { const z = l[l.length - 1]; l.push([z[0] + dx, z[1] + dy]); }, two = [[0, 0]]; let e = p.e, n = p.n;
      if (p.across) go(one, e, n); else while (e || n) { if (e) { go(one, 1, 0); e--; } if (n) { go(one, 0, 1); n--; } } go(two, p.e, 0); go(two, 0, p.n);
      const v = [one, two].map(l => TR.sum(l.slice(1).map((z, i) => { const x = z[0] - l[i][0], y = z[1] - l[i][1]; return Math.sqrt(x * x + y * y); }))); return { v, ways: [one, two], better: v[0] < v[1] - 1e-9 ? 0 : 1 };
    },
    /* k things of one price, each bill rounded to the nearest `to` cents: on one bill, or on k */
    bills(p) { const near = x => Math.floor(x / p.to + 0.5) * p.to, v = [near(p.price * p.k), near(p.price) * p.k]; return { v, sum: p.price * p.k, each: near(p.price), better: v[0] < v[1] ? 0 : 1 }; },
    /* every a days, every b days, both today: when again? Side 0: only after a × b days */
    beats(p) { let d = 1; while (d % p.a || d % p.b) d++; return { v: [p.a * p.b, d], better: d === p.a * p.b ? 0 : 1 }; },
    /* from day a to day b: nights (side 0) or days */
    dates: p => ({ v: [p.b - p.a, p.b - p.a + 1], better: p.of === 'night' ? 0 : 1 }),
    /* one or two dice: the ways to throw x and y. Side 1: the same for both */
    dice(p) { const all = p.n === 2 ? Array.from({ length: 36 }, (_, i) => Math.floor(i / 6) + i % 6 + 2) : [1, 2, 3, 4, 5, 6], v = [p.x, p.y].map(z => all.filter(q => q === z).length); return { v, all, better: v[0] === v[1] ? 1 : 0 }; },
    /* the first against the second, the second against the third: what may be between the first and the third? A size keeps everybody in one row, a game can end either way */
    chain(p) {
      const rows = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]].map(o => (a, b) => o.indexOf(a) < o.indexOf(b)), games = [0, 1, 2, 3, 4, 5, 6, 7].map(m => (a, b) => !!(m >> (a + b - 1) & 1));
      const ends = new Set((p.of === 'win' ? games : rows).filter(f => f(0, 1) && f(1, 2)).map(f => f(0, 2))); return { v: [ends.size, 2], open: ends.size > 1, better: ends.size === 1 && ends.has(true) ? 0 : 1 };
    }
  });
  W.sure = p => { const x = COUNT[p.do](p); return Object.assign({ marks: Array.from({ length: N }, () => ({ s: x.better })), tally: x.better ? [0, N] : [N, 0] }, x); };

  /* ---------- the pictures of what is counted out ---------- */
  const V = TR.caseViews = {}, f1 = x => String(Math.round(x * 10) / 10), svg = (b, html) => `<svg class="cw-sc" viewBox="0 0 ${f1(b.w)} ${f1(b.h)}">${html}</svg>`;
  const txt = (x, y, s, cls, at) => `<text x="${f1(x)}" y="${f1(y)}"${cls ? ` class="${cls}"` : ''}${at ? ` text-anchor="${at}"` : ''}>${TR.esc(s)}</text>`, rect = (x, y, w, h, cls, r) => `<rect x="${f1(x)}" y="${f1(y)}" width="${f1(Math.max(0, w))}" height="${f1(h)}" rx="${r || 0}" class="${cls}"/>`;
  const person = (x, y, s, cls, key) => `<g${key ? ` data-k="${key}"` : ''} transform="translate(${f1(x)} ${f1(y)}) scale(${f1(s)})"><path class="${cls}" d="M0-14a3 3 0 0 1 0 6A3 3 0 0 1 0-14ZM-5 0c0-9.500 10-9.500 10 0Z"/></g>`;

  /* Pizzas full of dots, every dot the same amount. The dots are laid like the seeds of a sunflower: equal room for each. */
  V.pizza = function (d, w, k, b) {
    const p = d.world.p, cw = b.w / 2, top = Math.max(...w.v), now = Math.round(Math.min(1, k / 18) * top), s = Math.min((cw - 12) / p.D, (b.h - 24) / p.D, (cw - 14) / (2 * p.d)), dot = 5 * s * 0.36;
    const disc = (x, y, R, n, m, cls) => { let c = 1, q = 0, out = `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(R)}" class="cw-crust"/>`; for (let i = 0; i < m; i++) { const u = Math.sqrt((i + 0.5) / n) * (R - dot * 0.9); out += `<circle cx="${f1(x + u * c)}" cy="${f1(y + u * q)}" r="${f1(dot)}" class="${cls}"/>`; [c, q] = [-0.737368878 * c - 0.675490294 * q, 0.675490294 * c - 0.737368878 * q]; } return out; };
    return svg(b, d.sides.map((side, i) => {
      const x = cw * (i + 0.5), y = (b.h - 20) / 2, n = w.v[side], m = Math.min(now, n), cls = side ? 'cw-on cw-b' : 'cw-on cw-a', R = p.d * s / 2;
      return (side ? disc(x - R - 2, y, R, n / 2, Math.ceil(m / 2), cls) + disc(x + R + 2, y, R, n / 2, Math.floor(m / 2), cls) : disc(x, y, p.D * s / 2, n, m, cls)) + txt(x, b.h - 4, String(m), 'big' + (b.last && side === w.better ? ' ok' : ''), 'middle');
    }).join(''));
  };
  /* Time runs from left to right, block by block. */
  V.lanes = function (d, w, k, b) {
    const L = w.lanes.map((l, s) => Object.assign({ s }, l)), own = !L[0].name, list = own ? d.sides.map(s => L[s]) : L, from = w.from || 0, to = Math.max(...L.map(l => l.end), w.flag || 0), t = from + Math.min(1, k / 18) * (to - from);
    const x0 = own ? 1 : 42, u = (b.w - x0 - 58) / (to - from), top = w.flag ? 15 : 0, rows = TR.sum(L.map(l => l.rows.length)), gap = Math.min(22, Math.max(0, (b.h - top - 40) / rows - 40) * rows / 2), bh = Math.min(38, (b.h - top - 40) / rows - 3), all = rows * (bh + 3) + 38 + gap; let y = top + Math.max(0, (b.h - top - all) / 2), out = '';
    for (const l of list) {
      const done = t >= l.end, good = b.last && l.end === Math.min(...w.v) && w.v[0] !== w.v[1]; out += txt(1, y + 13, l.name || d.opts[d.sides.indexOf(l.s)], 'nm'); y += 18; const y1 = y;
      l.rows.forEach((r, j) => {
        if (!own) out += txt(1, y + bh / 2 + 4, j === l.rows.length - 1 ? 'oven' : 'hands', 'sm');
        for (const [a, e, c, name] of r) if (t > a) { const x = x0 + (a - from) * u, bw = (Math.min(e, t) - a) * u; out += rect(x, y, bw - 1, bh, 'cw-bl ' + c, 3) + (t >= e && name.length * 6.6 + 3 < (e - a) * u ? txt(x + (e - a) * u / 2, y + bh / 2 + 4, name, 'in', 'middle') : ''); }
        y += bh + 3;
      });
      if (done) out += txt(x0 + (l.end - from) * u + 5, y1 + (y - y1) / 2 + 3, l.says, 'end' + (w.flag && b.last ? l.ok ? ' ok' : ' no' : good ? ' ok' : '')); y += 1 + gap;
    }
    if (w.flag) { const x = x0 + (w.flag - from) * u; out += `<path class="cw-flag" d="M${f1(x)} ${top + 1}V${f1(y - gap)}"/>` + txt(x, 11, 'boat 18:00', 'sm', 'middle'); }
    return svg(b, out);
  };
  /* Days or nights, one dot each, one column for a full round. The ring is the one that is asked for. */
  V.laps = function (d, w, k, b) {
    const p = d.world.p, cols = Math.floor(p.n / p.len) + 1, x0 = 46, px = Math.min((b.w - x0 - 8) / cols, 26), py = Math.min((b.h - 26) / p.len, 24), r = Math.min(px, py) * 0.4, now = Math.round(Math.min(1, k / 17) * p.n), ring = k >= 18, y0 = Math.max(0, (b.h - 26 - py * p.len) / 2), at = i => [x0 + (Math.floor(i / p.len) + 0.5) * px, y0 + (i % p.len + 0.5) * py], pos = p.n % p.len, rest = i => i >= (cols - 1) * p.len && ring;
    let out = ''; for (let j = 0; j < p.len; j++) out += txt(1, y0 + (j + 0.5) * py + 4.5, p.names[j], 'nm' + (ring && j === pos ? ' hot' : ''));
    for (let i = 0; i < now; i++) { const [x, y] = at(i), free = p.yes.includes(i % p.len); out += `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(rest(i) ? Math.max(r, 3.4) : r)}" class="${p.week ? 'cw-on cw-a' : free ? 'cw-off cw-b' : 'cw-on cw-a'}${rest(i) ? ' rest' : ''}"/>`; }
    const full = cols - 1, x1 = x0 + full * px, yb = y0 + p.len * py + 4; if (now >= full * p.len) { const say = `${full} full ${p.week ? 'week' : 'round'}${full === 1 ? '' : 's'}`, x2 = x1 + px * 0.5, far = x2 - 10, mid = (x0 + x1) / 2; out += `<path class="cw-br" d="M${x0 + 1} ${f1(yb)}v4H${f1(x1 - 1)}v-4"/>` + (mid + say.length * 3.6 > far ? txt(far, yb + 18, say, 'nm', 'end') : txt(mid, yb + 18, say, 'nm', 'middle')) + txt(x2, yb + 18, '+' + pos, 'nm hot', 'middle'); }      // one column is narrower than its words: they end before the rest
    if (ring) { const [x, y] = at(p.n); out += `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(Math.max(r * 1.25, 5.5))}" class="cw-ring"/>`; }
    return svg(b, out);
  };
  /* What is left after each step, once in each order. */
  V.steps = function (d, w, k, b) {
    const p = d.world.p, top = Math.max(...w.way.flat()), x0 = 1, L = b.w - 46, u = L / top, bh = Math.min(42, (b.h - 58) / 2), gap = Math.max(4, Math.min(22, (b.h - 52 - 2 * bh) / 3)), y00 = Math.max(0, (b.h - 2 * (17 + bh + gap) - 8) / 2); let y = y00, out = '';
    const n1 = v => String(Math.round(v * 10) / 10);
    w.way.forEach((v, i) => {
      const q = k <= 2 ? 0 : k <= 8 ? (k - 2) / 6 : k <= 10 ? 1 : k <= 16 ? 1 + (k - 10) / 6 : 2, a = Math.floor(q), len = v[a] + (v[Math.min(2, a + 1)] - v[a]) * (q - a);
      out += txt(1, y + 12, p.names[i], 'nm') + txt(b.w - 1, y + 12, v.slice(0, a + 1).map(n1).join(' → '), 'nm', 'end'); y += 17;
      out += rect(x0, y, v[0] * u, bh, 'cw-box') + rect(x0, y, len * u, bh, 'cw-len ' + (i ? 'cw-b' : 'cw-a')) + (a > 0 || k > 2 ? txt(8, y + bh / 2 + 4.5, p.says[i][Math.min(1, q >= 1 && k > 10 ? 1 : 0)], 'nm') : '') + txt(x0 + Math.max(len, v[0]) * u + 5, y + bh / 2 + 5, n1(len), 'end' + (b.last && (p.need ? v[2] === p.need : v[2] === Math.min(...w.v)) ? ' ok' : b.last && p.need ? ' no' : ''));
      if (p.need) out += `<path class="cw-flag" d="M${f1(x0 + p.need * u)} ${f1(y - 3)}V${f1(y + bh + 3)}"/>`;
      y += bh + gap;
    });
    if (p.need) { const x = x0 + p.need * u; out += txt(x, y - gap + 15, 'needs ' + p.need, 'sm', 'middle'); }
    return svg(b, out);
  };
  /* A line is a game: it belongs to two people. Below, the hours fill. */
  V.pairs = function (d, w, k, b) {
    const n = d.world.p.n, G = w.games.length, g = Math.min(G, Math.round(k / 18 * G)), have = w.v[0], R = Math.min((b.h - 62) / 2, b.w * 0.24, 74), cx = b.w * 0.33, cy = R + 13, at = i => [cx + R * Math.sin(2 * Math.PI * i / n), cy - R * Math.cos(2 * Math.PI * i / n)];
    let out = w.games.slice(0, g).map(([i, j], q) => { const [x, y] = at(i), [X, Y] = at(j); return `<path class="cw-ln${q === g - 1 && !b.last ? ' new' : ''}" d="M${f1(x)} ${f1(y)}L${f1(X)} ${f1(Y)}"/>`; }).join('');
    for (let i = 0; i < n; i++) { const [x, y] = at(i); out += `<circle cx="${f1(x)}" cy="${f1(y)}" r="10" class="cw-hd"/>` + person(x, y + 7, 1, 'cw-on cw-a'); }
    out += txt(b.w * 0.68, cy - 3, String(g), 'big', 'start') + txt(b.w * 0.68, cy + 15, g === 1 ? 'game' : 'games', 'nm', 'start');
    const max = Math.max(have, G * 10), u = (b.w - 4) / max, y = b.h - 34; for (let i = 0; i < g; i++) out += rect(2 + i * 10 * u, y, 10 * u - 1, 15, 'cw-bl ' + ((i + 1) * 10 > have ? 'over' : 'a'), 2);
    out += `<path class="cw-base" d="M2 ${f1(y + 17)}H${f1(2 + max * u)}"/><path class="cw-flag" d="M${f1(2 + have * u)} ${f1(y - 6)}V${f1(y + 18)}"/>` + (have * u > b.w * 0.86 ? txt(2 + have * u, b.h - 2, `the table is free: ${have / 60} hours`, 'sm', 'end') : txt(2 + have * u, b.h - 2, `${have / 60} hours`, 'sm', 'middle')) + txt(2, b.h - 2, G === g ? `${g * 10} minutes` : '', 'nm');
    return svg(b, out);
  };
  /* One flight of stairs is one step here. The person starts on floor 1. */
  V.climb = function (d, w, k, b) {
    const { a, b: B } = d.world.p, one = a - 1, two = 1 + 2 * one, fl = k <= 8 ? 1 + one * k / 8 : k <= 16 ? a + one * (k - 8) / 8 : Math.min(B, two + (B - two) * (k - 16) / 3), sw = b.w / B, top = 38, sh = (b.h - top - 16) / (B - 1 || 1), Y = f => b.h - 14 - (f - 1) * sh; let out = '', line = `M0 ${f1(Y(1))}`;
    for (let f = 1; f <= B; f++) { if (f > 1) line += `V${f1(Y(f))}`; line += `H${f1(f * sw)}`; if (fl >= f && f > 1) out += rect((f - 1) * sw, Y(f), sw, Y(f - 1) - Y(f), 'cw-up'); }
    out += `<path class="cw-base" d="${line}"/>`; for (let f = 1; f <= B; f++) out += txt((f - 0.5) * sw, Y(f) + 12, String(f), 'sm' + (f === B ? ' hot' : ''), 'middle');
    const flag = (f, s) => `<path class="cw-flag" d="M${f1((f - 0.12) * sw)} ${f1(Y(f))}v-27"/>` + txt((f - 0.12) * sw - 4, Y(f) - 20, s, 'nm', 'end');
    if (k >= 8) out += flag(a, '1 min'); if (k >= 16) out += flag(two, '2 min');
    const q = Math.floor(fl); return svg(b, out + person((fl - 0.55) * sw, Y(q), 1.5, 'cw-on cw-a', 'p') + txt(2, 13, `${q - 1} ${q === 2 ? 'floor' : 'floors'} up`, 'big', 'start'));
  };
  /* Bag after bag, until one thing runs out. */
  V.gifts = function (d, w, k, b) {
    const cw = b.w / 2 - 8, name = ['sweets', 'toys', 'stickers'], max = Math.max(...w.v), top = 48, m = Math.min(1, k / 17) * max, rowH = Math.min(27, (b.h - 46) / 4), cols = 7, bw = Math.min(cw / cols, 24), bagH = Math.min(bw * 1.05, (b.h - 3 * rowH - 32) / 2);
    return svg(b, d.sides.map((s, i) => {
      const x = i * (cw + 16), n = Math.min(w.v[s], Math.floor(m)), end = n === w.v[s] && m >= w.v[s]; let out = '';
      w.have[s].forEach((h, j) => { const left = h - n * w.need[j], y = j * rowH, u = (cw - 58) / top, out0 = end && left < w.need[j]; out += txt(x, y + rowH / 2 + 4, name[j], 'nm' + (out0 ? ' no' : '')) + rect(x + 56, y + 3, h * u, rowH - 7, 'cw-box') + rect(x + 56, y + 3, left * u, rowH - 7, 'cw-len ' + ['cw-a', 'cw-c', 'cw-b'][j]) + txt(x + 56 + h * u + 3, y + rowH / 2 + 4, String(left), 'nm' + (out0 ? ' no' : '')); });
      const y0 = 3 * rowH + 6; for (let q = 0; q < n; q++) { const X = x + (q % cols) * bw, Yb = y0 + Math.floor(q / cols) * (bagH + 1), z = bagH / 20; out += `<g transform="translate(${f1(X)} ${f1(Yb)}) scale(${(Math.round(z * 100) / 100)})"><path class="cw-bag" d="M2 6h14l1.500 12.500H.5ZM5.500 6c0-6 7-6 7 0"/></g>`; }
      return out + txt(x + cw / 2, b.h - 6, `${n} bags`, 'big' + (b.last && s === w.better ? ' ok' : ''), 'middle');
    }).join(''));
  };
  /* Loading, then driving: at every stop only the parcel at the door comes out. */
  V.van = function (d, w, k, b) {
    const names = d.world.names, rh = Math.min(74, (b.h - 6) / 2), L = b.w - 88, bw = L / 3 - 5, bh = Math.min(rh - 36, 32);
    return svg(b, d.sides.map((s, i) => {
      const y = i * (rh + 6) + Math.max(0, (b.h - 2 * rh - 6) / 2), load = w.load[s], good = load[2] === 0, x0 = 28, floor = y + 17 + bh, gone = !good || k < 11 ? 0 : Math.min(3, Math.floor((k - 9) / 2)), stop = k < 10 ? '' : `Stop ${Math.min(3, good ? Math.max(1, gone) : 1)}: ${names[good ? Math.max(0, gone - 1) : 0]} Street`;
      let out = txt(x0 - 4, y + 11, d.opts[i].replace(/^For /, '') + ` in ${d.world.p.end}`, 'nm') + (stop ? txt(b.w - 1, y + 11, stop.replace(/:.*/, ''), 'nm hot', 'end') : '') + `<path class="cw-van" d="M${x0 - 4} ${f1(floor + 3)}V${f1(y + 15)}H${f1(x0 + L)}M${x0 - 4} ${f1(floor + 3)}H${f1(x0 + L)}"/><path class="cw-van cab" d="M${x0 - 4} ${f1(floor + 3)}H4V${f1(floor - bh * 0.35)}L12 ${f1(floor - bh * 0.8)}H${x0 - 4}Z"/><circle class="cw-wh" cx="${x0 + 14}" cy="${f1(floor + 6)}" r="6.500"/><circle class="cw-wh" cx="${f1(x0 + L - 26)}" cy="${f1(floor + 6)}" r="6.500"/>` + (k < 10 ? '' : `<path class="cw-door" d="M${f1(x0 + L)} ${f1(y + 15)}l12 -7"/>`);
      load.forEach((n, j) => { if (k < 1 + j * 3) return; const deep = j, out1 = good && n < gone, x = k === 1 + j * 3 ? x0 + 2 * (bw + 5) + 14 : x0 + deep * (bw + 5) + 1, stuck = !good && k >= 12 && n === 0; if (out1) { if (n === gone - 1) out += `<g data-k="v${i}${n}" transform="translate(${f1(b.w - 40)} ${f1(floor - bh)})">${rect(0, 0, 40, bh, 'cw-pc ok', 3)}<path class="cw-tick" d="m13 ${f1(bh / 2)} 5 5 9-11"/></g>`; return; } out += `<g data-k="v${i}${n}" transform="translate(${f1(x)} ${f1(floor - bh)})">${rect(0, 0, bw, bh, 'cw-pc' + (stuck ? ' no' : ''), 3)}${txt(bw / 2, bh / 2 + 4.5, names[n], 'nm', 'middle')}</g>`; });
      if (!good && k >= 14) out += txt(b.w - 1, floor - bh / 2 + 4, 'can’t', 'nm no', 'end') + txt(b.w - 1, floor - bh / 2 + 18, 'get out', 'nm no', 'end');
      return out;
    }).join(''));
  };

  /* ---------- the pictures of the third build ---------- */
  const line = (pts, cls, w, more) => `<path class="${cls}" style="fill:none;stroke:currentColor;stroke-width:${w};stroke-linecap:round;stroke-linejoin:round${more || ''}" d="M${pts.map(q => f1(q[0]) + ' ' + f1(q[1])).join('L')}"/>`;
  /** The first `t` (0 to 1) of a way along points. */
  const part = (pts, t) => { const len = pts.slice(1).map((q, i) => { const x = q[0] - pts[i][0], y = q[1] - pts[i][1]; return Math.sqrt(x * x + y * y); }); let left = TR.sum(len) * t; const out = [pts[0]]; for (let i = 0; i < len.length && left > 1e-9; i++) { const u = Math.min(1, left / len[i]); out.push([pts[i][0] + (pts[i + 1][0] - pts[i][0]) * u, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * u]); left -= len[i]; } return out; };
  const dot = (x, y, r, cls) => `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(r)}" class="${cls}"/>`;

  /* Two amounts as bars that fill. [+ …] in pieces, [- a b] what is left of a, [min …] against the frame of the bigger one, [beside …] one strip each. */
  V.amounts = function (d, w, k, b) {
    const D = d.world, p = D.p, own = p.ask === 'more' || p.ask === 'less', t = Math.min(1, k / 17), kind = p.v.map(e => Array.isArray(e) ? e[0] : ''), x = p.v.map(e => Array.isArray(e) ? e.slice(1).map(calc) : [e]);
    const out0 = [0, 1].map(i => kind[i] === '-' ? x[i][0] : kind[i] === 'min' ? Math.max(...x[i]) : w.v[i]), unit = D.unit || '', num = n => String(Math.round(n * 100) / 100) + unit, L = b.w - 14 - 8.5 * Math.max(...w.v.map(n => num(n).length)), u = L / Math.max(...out0), bh = Math.min(42, (b.h - 46) / 2), gap = Math.max(4, Math.min(22, (b.h - 36 - 2 * bh) / 3));
    let y = Math.max(0, (b.h - 2 * (17 + bh) - gap) / 2), out = '';
    for (const i of own ? d.sides : [0, 1]) {
      const v = w.v[i], end = out0[i], now = end * t, cls = 'cw-len ' + (i ? 'cw-b' : 'cw-a'), names = D.parts && D.parts[i]; out += txt(1, y + 12, D.bars[i], 'nm'); y += 17; let n = Math.min(now, v), tip = end;
      if (kind[i] === '+') { let a = 0; x[i].forEach((z, j) => { if (now > a) { out += rect(1 + a * u, y, (Math.min(now, a + z) - a) * u - 1.5, bh, cls, 2); if (names && now >= a + z - 1e-9 && names[j].length * 6.2 + 4 < z * u) out += txt(1 + (a + z / 2) * u, y + bh / 2 + 4, names[j], 'in', 'middle'); } a += z; }); }
      else if (kind[i] === '-') { const [, z] = x[i]; out += rect(1, y, end * u, bh, 'cw-box') + rect(1, y, Math.min(now, z) * u, bh, cls).replace('/>', ' style="fill-opacity:.15"/>') + (now > z ? rect(1 + z * u, y, (now - z) * u, bh, cls) : ''); n = Math.max(0, now - z); }
      else if (kind[i] === 'beside') { const h = bh / x[i].length; x[i].forEach((z, j) => { out += rect(1, y + j * h, Math.min(now, z) * u, h - 1.5, cls, 1); }); }
      else { if (kind[i] === 'min') { out += rect(1, y, end * u, bh, 'cw-box'); n = Math.min(v, now); if ((end - v) * u > 32) tip = v; } out += rect(1, y, n * u, bh, cls); if (names && t === 1 && names[0].length * 6.2 + 4 < v * u) out += txt(1 + v * u / 2, y + bh / 2 + 4, names[0], 'in', 'middle'); }
      if (k > 0) out += txt(1 + tip * u + 6, y + bh / 2 + 5, num(t === 1 ? v : Math.round(n)), 'end' + (b.last && own && i === w.better ? ' ok' : '')); y += bh + gap;
    }
    return svg(b, out);
  };
  /* Four boxes: with and without each part. The rule crosses one or two out, the ring stands around what fits the story. */
  V.rule = function (d, w, k, b) {
    const n = d.world.names, bw = Math.min((b.w - 10) / 2, 190), bh = Math.min((b.h - 8) / 2, 78), x0 = (b.w - 2 * bw - 8) / 2, y0 = (b.h - 2 * bh - 6) / 2;
    return svg(b, w.boxes.map((q, i) => {
      const x = x0 + (i % 2) * (bw + 8), y = y0 + Math.floor(i / 2) * (bh + 6), out = q.out && k >= 7, lit = q.fits && k >= 13; if (k < 1 + i) return '';
      return rect(x, y, bw, bh, lit ? 'cw-pc ' + (q.out ? 'no' : 'ok') : 'cw-pc', 7) + (out ? `<path class="cw-b" style="stroke:var(--bad);stroke-width:2;opacity:.55" d="M${f1(x + 6)} ${f1(y + 6)}L${f1(x + bw - 6)} ${f1(y + bh - 6)}M${f1(x + bw - 6)} ${f1(y + 6)}L${f1(x + 6)} ${f1(y + bh - 6)}"/>` : '')
        + txt(x + bw / 2, y + bh / 2 - 4, n[q.a ? 0 : 1], 'nm', 'middle') + txt(x + bw / 2, y + bh / 2 + 14, n[q.b ? 2 : 3], 'nm', 'middle');
    }).join(''));
  };
  /* The same way twice: there, with the bends numbered, and back from the other end. */
  V.turns = function (d, w, k, b) {
    const there = d.world.p.there, go = [[0, 0]], LEN = [1.6, 1, 1, 0.7], word = { L: 'left', R: 'right' }; let dx = 1, dy = 0; LEN.forEach((l, i) => { const z = go[go.length - 1]; go.push([z[0] + dx * l, z[1] + dy * l]); if (there[i]) [dx, dy] = there[i] === 'L' ? [dy, -dx] : [-dy, dx]; });
    const X = go.map(q => q[0]), Y = go.map(q => q[1]), wx = Math.max(...X) - Math.min(...X), wy = Math.max(...Y) - Math.min(...Y), cw = b.w / 2, s = Math.min((cw - 46) / wx, (b.h - 58) / wy), at = i => q => [cw * (i + 0.5) + (q[0] - Math.min(...X) - wx / 2) * s, 26 + (q[1] - Math.min(...Y)) * s + Math.max(0, b.h - 58 - wy * s) / 2];
    return svg(b, [0, 1].map(i => {
      const pts = (i ? go.slice().reverse() : go).map(at(i)), t = Math.max(0, Math.min(1, (k - i * 9) / 8.5)), list = i ? w.back : there, now = part(pts, t), tip = now[now.length - 1], home = pts[i ? 4 : 0], far = pts[i ? 0 : 4]; let out = txt(cw * (i + 0.5), 12, i ? 'back' : 'there', 'nm', 'middle') + line(pts, '', 7, ';stroke:var(--line)') + line(now, i ? 'cw-b' : 'cw-a', 3.4) + rect(home[0] - 6, home[1] - 6, 12, 12, 'cw-hd', 2) + dot(far[0], far[1], 6.5, 'cw-hd');
      list.forEach((z, j) => { if (t < 1 && now.length < j + 3) return; const [x, y] = pts[j + 1]; out += dot(x, y, 8, 'cw-hd') + txt(x, y + 4, String(j + 1), 'in', 'middle'); });
      if (t > 0 && t < 1) out += dot(tip[0], tip[1], 5, i ? 'cw-on cw-b' : 'cw-on cw-a');
      const seen = t === 1 ? 3 : Math.max(0, now.length - 2), W1 = Math.min(56, (cw - 8) / 3); list.forEach((z, j) => { if (j < seen) out += txt(cw * (i + 0.5) + (j - 1) * W1, b.h - 5, `${j + 1} ${word[z]}`, 'nm' + (i && !j ? ' hot' : ''), 'middle'); }); return out;
    }).join(''));
  };
  /* Last year's places and this year's, and who goes where. */
  V.ladder = function (d, w, k, b) {
    const n = d.world.p.n, all = d.world.p.up === n, h = (b.h - 24) / n, xa = b.w * 0.3, xb = b.w * 0.7, y = i => 6 + (i + 0.5) * h, now = k < 5 ? 0 : k >= 17 ? n - 1 : Math.round((k - 4) / 13 * (n - 1)); let out = '';
    for (let i = 0; i < n; i++) { const few = h < 13 && i > 0 && i < n - 1; if (!few) out += txt(xa - 12, y(i) + 4.5, String(i + 1), 'nm' + (all && b.last && !i ? ' no' : ''), 'end') + txt(xb + 12, y(i) + 4.5, String(i + 1), 'nm', 'start'); }
    for (let i = 1; i <= now; i++) out += line([[xa, y(i)], [xb, y(w.to[i])]], 'cw-a', 2.4);
    if (k > 0) out += line(part([[xa, y(0)], [xb, y(w.to[0])]], Math.min(1, k / 4)), 'cw-b', 2.4);
    for (let i = 0; i < n; i++) out += dot(xa, y(i), Math.min(5, h * 0.36), 'cw-hd') + dot(xb, y(i), Math.min(5, h * 0.36), 'cw-hd');
    return svg(b, out + txt(b.w / 2, b.h - 3, `${now} up${k > 3 ? ', 1 down' : ''}`, 'big' + (b.last ? ' ok' : ''), 'middle'));
  };
  /* A map of square blocks. One way is drawn a little beside the other where they share a street. */
  V.blocks = function (d, w, k, b) {
    const p = d.world.p, s = Math.min((b.w - 150) / p.e, (b.h - 22) / p.n), W0 = s * p.e, x0 = Math.max(8, (b.w - 118 - W0) / 2), y0 = (b.h + s * p.n) / 2, at = (q, o) => [x0 + q[0] * s + o, y0 - q[1] * s + o], t = Math.min(1, k / 17); let out = '';
    if (p.across) out += rect(x0, y0 - p.n * s, W0, p.n * s, 'cw-up', 3); else for (let i = 0; i < p.e; i++) for (let j = 0; j < p.n; j++) out += rect(x0 + i * s + 5, y0 - (j + 1) * s + 5, s - 10, s - 10, 'cw-up', 3);
    w.ways.forEach((l, i) => { out += line(part(l.map(q => at(q, i ? 2.4 : -2.4)), t), i ? 'cw-b' : 'cw-a', 3.6); }); out += dot(...at([0, 0], 0), 6, 'cw-hd') + dot(...at([p.e, p.n], 0), 6, 'cw-hd');
    const X = x0 + W0 + 20; [0, 1].forEach(i => { const y = b.h / 2 - 22 + i * 44, n = Math.round(w.v[i] * t * 10) / 10; out += line([[X, y - 5], [X + 14, y - 5]], i ? 'cw-b' : 'cw-a', 3.6) + txt(X + 20, y, d.world.names[i], 'nm') + txt(X + 20, y + 17, `${n % 1 && t < 1 ? Math.floor(n) : n} blocks`, 'end' + (b.last && w.better === 0 && !i ? ' ok' : '')); });
    return svg(b, out);
  };
  /* A running track. The runner goes back from the end: full laps change nothing. */
  V.oval = function (d, w, k, b) {
    const [laps, rest] = w.v, h = Math.min(b.h - 34, 150), W0 = Math.min(b.w - 122, h * 2), hh = Math.min(h, W0 * 0.62), r = hh / 2, s = W0 - 2 * r, P = 2 * s + 2 * Math.PI * r, x1 = Math.max(4, (b.w - W0 - 112) / 2), cx = x1 + W0 / 2, top = (b.h - hh) / 2, len = d.world.p.len, X = x1 + W0 + 16, road = Math.min(16, r * 0.42);
    const at = (f, i) => { let q = ((f % 1) + 1) % 1 * P; const R = r - i, L = cx - s / 2, M = cx + s / 2; if (q < s / 2) return [cx + q, top + hh - i]; q -= s / 2; if (q < Math.PI * r) { const a = q / r; return [M + R * Math.sin(a), top + r + R * Math.cos(a)]; } q -= Math.PI * r; if (q < s) return [M - q, top + i]; q -= s; if (q < Math.PI * r) { const a = q / r; return [L - R * Math.sin(a), top + r - R * Math.cos(a)]; } q -= Math.PI * r; return [L + q, top + hh - i]; };
    const ring = i => rect(cx - W0 / 2 + i, top + i, W0 - 2 * i, hh - 2 * i, 'cw-pc', r - i), n = k >= 16 ? laps : Math.floor(k / 16 * laps), go = k >= 17 ? rest / len : (k % 4) / 4, [x, y] = at(-go, road / 2), lane = Array.from({ length: 25 }, (_, i) => at(-go * i / 24, road / 2));
    return svg(b, ring(0) + ring(road) + (k >= 17 && rest ? line(lane, 'cw-b', 5, ';opacity:.6') : '') + `<path class="cw-base" style="stroke-width:3.4" d="M${f1(cx)} ${f1(top + hh - road - 1)}v${f1(road + 2)}"/>` + txt(cx, top + hh + 14, rest || !b.last ? 'end' : 'start and end', 'nm', 'middle') + (k > 0 ? dot(x, y, 6.5, 'cw-on cw-a') : '') + (b.last && rest ? txt(x, top - 6, 'start', 'nm hot', 'middle') : '')
      + txt(X, b.h / 2 - 2, `${n} full laps`, 'big') + (k >= 17 ? txt(X, b.h / 2 + 17, rest ? `+ ${rest} metres` : 'nothing left', 'nm hot') : ''));
  };
  /* One bill, rounded once; three bills, each rounded. */
  V.bills = function (d, w, k, b) {
    const p = d.world.p, $ = c => (c / 100).toFixed(2), cw = b.w / 2, h = Math.min(b.h - 4, 150), lh = (h - 12) / 5, y0 = (b.h - h) / 2;
    return svg(b, d.sides.map((s, i) => {
      const x = cw * i + 6, bw = cw - 14, X = x + bw - 9; let out = '';
      if (!s) { out += rect(x, y0, bw, h, 'cw-pc', 4); for (let j = 0; j < p.k; j++) if (k > 1 + j * 2) out += txt(X, y0 + 4 + lh * (j + 0.8), $(p.price), 'nm', 'end'); if (k > 8) out += `<path class="cw-base" d="M${f1(X - 48)} ${f1(y0 + 5 + lh * 3)}H${f1(X)}"/>` + txt(X, y0 + 5 + lh * 3.8, $(w.sum), 'nm', 'end'); if (k > 13) out += txt(x + 8, y0 + 6 + lh * 4.8, 'rounded', 'sm') + txt(X, y0 + 6 + lh * 4.8, $(w.v[0]), 'end' + (b.last && !w.better ? ' ok' : ''), 'end'); }
      else { const hh = (h - lh * 1.2 - 8) / p.k; for (let j = 0; j < p.k; j++) { const y = y0 + j * (hh + 2); out += rect(x, y, bw, hh, 'cw-pc', 4); if (k > 1 + j * 2) out += txt(x + 8, y + hh / 2 + 4.5, $(p.price), 'nm'); if (k > 8 + j * 1.5) out += txt(X, y + hh / 2 + 4.5, '→ ' + $(w.each), 'nm', 'end'); } if (k > 13) out += txt(x + 8, y0 + h - 5, 'together', 'sm') + txt(X, y0 + h - 5, $(w.v[1]), 'end' + (b.last && w.better ? ' ok' : ''), 'end'); }
      return out;
    }).join(''));
  };
  /* Two rows of days from today on; the ring is the first day that is free for both. */
  V.beats = function (d, w, k, b) {
    const p = d.world.p, N = w.v[1], x0 = 58, px = Math.min((b.w - x0 - 10) / (N + 1), 24), r = px * 0.36, now = Math.min(N, Math.round(k / 17 * N)), rh = Math.min(46, (b.h - 40) / 2), y0 = (b.h - 2 * rh - 22) / 2, at = i => x0 + (i + 0.5) * px; let out = '';
    [p.a, p.b].forEach((q, j) => { const y = y0 + (j + 0.5) * rh; out += txt(1, y + 4.5, d.world.names[j], 'nm'); for (let i = 0; i <= now; i++) out += dot(at(i), y, i % q ? r * 0.62 : r, i % q ? 'cw-off ' + (j ? 'cw-b' : 'cw-a') : 'cw-on ' + (j ? 'cw-b' : 'cw-a')); });
    out += txt(at(0), y0 + 2 * rh + 14, 'today', 'sm', 'middle'); if (b.last) out += `<rect x="${f1(at(N) - r - 5)}" y="${f1(y0 + rh / 2 - r - 5)}" width="${f1(2 * r + 10)}" height="${f1(rh + 2 * r + 10)}" rx="${f1(r + 5)}" class="cw-ring"/>`; if (now > 2) out += txt(Math.min(at(now), b.w - 24), y0 + 2 * rh + 14 + (b.last ? 6 : 0), 'day ' + now, 'nm' + (b.last ? ' hot' : ''), 'middle');
    return svg(b, out);
  };
  /* Days in a row, and a night between each two of them. */
  V.dates = function (d, w, k, b) {
    const p = d.world.p, n = w.v[1], night = p.of === 'night', px = Math.min((b.w - 24) / n, 66), x0 = b.w / 2 - n * px / 2, y = b.h * 0.44, r = Math.min(13, px * 0.3), D = Math.min(n, Math.ceil(k / 9 * n)), N = Math.max(0, Math.min(n - 1, Math.ceil((k - 9) / 8 * (n - 1)))), at = i => x0 + (i + 0.5) * px; let out = '';
    for (let i = 0; i < N; i++) out += `<path class="cw-b" style="fill:none;stroke:currentColor;stroke-width:${night ? 4 : 2.4}" d="M${f1(at(i) + r * 0.6)} ${f1(y - r - 3)}q${f1(px / 2 - r * 0.6)} -${f1(Math.min(26, y * 0.6))} ${f1(px - r * 1.2)} 0"/>`;
    for (let i = 0; i < D; i++) out += dot(at(i), y, r, 'cw-hd') + dot(at(i), y, r, night ? 'cw-up' : 'cw-on cw-a') + txt(at(i), y + r + 16, String(p.a + i), 'nm', 'middle');
    if (k >= 9) out += txt(b.w * 0.28, b.h - 6, `${D} days`, night ? 'nm' : 'big' + (b.last ? ' ok' : ''), 'middle'); if (k >= 17) out += txt(b.w * 0.72, b.h - 6, `${N} nights`, night ? 'big' + (b.last ? ' ok' : '') : 'nm', 'middle');
    return svg(b, out);
  };
  /* Every way the dice can fall is a box; the ones that make the two numbers are filled. */
  V.dice = function (d, w, k, b) {
    const p = d.world.p, two = p.n === 2, rows = two ? 6 : 1, s = Math.min(two ? (b.h - 4) / 7 : 44, (b.w - 124) / 7, 40), W0 = s * 7, x0 = Math.max(0, (b.w - W0 - 112) / 2), y0 = (b.h - s * (rows + 1)) / 2, now = Math.ceil(k / 16 * w.all.length); let out = '';
    for (let c = 0; c < 6; c++) { out += txt(x0 + (c + 1.5) * s, y0 + s * 0.7, String(c + 1), 'sm', 'middle'); if (two) out += txt(x0 + s * 0.6, y0 + (c + 1.5) * s + 4, String(c + 1), 'sm', 'middle'); }
    w.all.forEach((q, i) => { const x = x0 + (i % 6 + 1) * s, y = y0 + (Math.floor(i / 6) + 1) * s, hit = q === p.x ? 'cw-len cw-a' : q === p.y ? 'cw-len cw-b' : ''; out += rect(x + 1, y + 1, s - 2, s - 2, 'cw-box', 3); if (i < now && hit) out += rect(x + 1, y + 1, s - 2, s - 2, hit, 3) + (s > 17 ? txt(x + s / 2, y + s / 2 + 4, String(q), 'in', 'middle') : ''); });
    const X = x0 + W0 + 14; [p.x, p.y].forEach((q, i) => { const n = w.all.slice(0, now).filter(z => z === q).length, y = b.h / 2 - 20 + i * 42; out += rect(X, y - 11, 12, 12, 'cw-len ' + (i ? 'cw-b' : 'cw-a'), 2) + txt(X + 18, y, 'a ' + q, 'nm') + txt(X + 18, y + 17, `${n} way${n === 1 ? '' : 's'}`, 'end' + (b.last && !i && w.better === 0 ? ' ok' : '')); });
    return svg(b, out);
  };
  /* Three people. A size stands on one ladder for all of them; a game between the first and the third can still end either way. */
  V.chain = function (d, w, k, b) {
    const cw = Math.min(b.w / 3, 130), x0 = b.w / 2 - cw, base = b.h - 22, s = Math.min(2.4, (b.h - 60) / 40), H = 14 * s, at = i => x0 + i * cw, step = Math.min(24, (b.h - 44 - H) / 3), up = i => w.open ? 0 : (2 - i) * step * Math.min(1, k / 8), foot = i => base - up(i); let out = '';
    for (let i = 0; i < 3; i++) out += (up(i) > 0 ? rect(at(i) - 20, foot(i), 40, up(i), 'cw-len cw-a', 2) : '') + person(at(i), foot(i), s, 'cw-on ' + (i === 1 ? 'cw-b' : 'cw-a')) + txt(at(i), b.h - 6, d.world.names[i], 'nm', 'middle');
    const y = i => (w.open ? base - H * 0.5 : foot(i) - H * 0.5), head = (x, z, s1) => `<path class="cw-base" d="M${f1(x - 6 * s1)} ${f1(z - 5)}L${f1(x)} ${f1(z)}L${f1(x - 6 * s1)} ${f1(z + 5)}"/>`;
    [0, 1].forEach(i => { if (k < 3 + i * 4) return; const a = at(i) + 22, z = at(i + 1) - 22, m = (y(i) + y(i + 1)) / 2; out += `<path class="cw-base" d="M${f1(a)} ${f1(m)}H${f1(z)}"/>` + head(z, m, 1); });
    if (k >= 12) { const top = (w.open ? base - H : foot(0) - H) - 8, a = at(0) + 8, z = at(2) - 8, ty = Math.max(16, top - 14); out += `<path class="${w.open ? 'cw-flag' : 'cw-base'}" d="M${f1(a)} ${f1(ty)}H${f1(z)}"/>` + head(z, ty, 1) + (w.open ? head(a, ty, -1) + `<circle class="cw-hd" cx="${f1(at(1))}" cy="${f1(ty)}" r="11"/>` + txt(at(1), ty + 5, '?', 'big hot', 'middle') : `<circle class="cw-hd" cx="${f1(at(1))}" cy="${f1(ty)}" r="10"/><path class="cw-tick" style="stroke-width:2.6" d="m${f1(at(1) - 4.5)} ${f1(ty)} 3.500 3.500 6-7"/>`); }
    return svg(b, out);
  };
})();
