/* Ideas for Keep it going. `say` is what there is to find. Every idea has a family of readings in P.rules: the first one is the rule, the others are what else one may think. */
(function () {
  'use strict';
  const TR = globalThis.TR, W = TR.worlds.numbers, P = TR.places.sequence, R = P.rules, word = W.word, nth = W.nth, signed = P.signed, cap = P.cap;
  const names = l => l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' and ' + l[l.length - 1], abs = Math.abs;
  /** A reading for one row of numbers: f(numbers before, place, column) → number. */
  const one = f => (h, i, c) => { const x = f(h.map(q => q[0]), i, c); return x === undefined ? null : [x]; };
  /** Plays a rule from its first column on: K columns as rows. */
  const play = (rule, first, K, from) => { const h = [first.slice()]; for (let i = 1; i < K; i++) { const x = rule.next(h, i, (from || 0) + i); if (!x) return null; h.push(x); } return first.map((_, l) => h.map(q => q[l])); };
  const stepsOf = a => a.slice(1).map((x, i) => x - a[i]);
  const inside = (rows, hi) => rows && rows.every(l => l.every(x => Number.isInteger(x) && x >= 0 && x <= (hi || 60)));

  /* ---------- the same steps again and again ---------- */
  /** s: the steps of one lap, tag: what stands on a pillar instead of the step */
  R.steps = p => [{ id: 'steps', w: p.s.length, say: 'the steps come again', next: one((h, i) => i ? h[i - 1] + p.s[(i - 1) % p.s.length] : undefined), tag: (h, i) => { const d = p.s[(i - 1) % p.s.length]; return [p.zz !== undefined && d === p.zz ? 'zz' : signed(d)]; } }];

  /* ---------- a parrot answers after one or two numbers ---------- */
  const SAID = {
    more: c => [x => x + c, `${word(abs(c))} ${c > 0 ? 'higher' : 'lower'} than the last`, 1], double: () => [x => 2 * x, 'the last one doubled', 2], half: () => [x => x / 2, 'half of the last', 2], make: t => [x => t - x, `with the last it makes ${t}`, 3],
    sum: () => [(x, y) => x + y, 'the last two together', 3], gap: () => [(x, y) => abs(x - y), 'how far apart the two are', 3], first: c => [(x, y) => y + c, c ? `${word(abs(c))} ${c > 0 ? 'higher' : 'lower'} than the first` : 'the first one again', 2], low: () => [(x, y) => Math.min(x, y), 'the lower of the two', 2], high: () => [(x, y) => Math.max(x, y), 'the higher of the two', 2]
  };
  R.parrot = p => {
    const at = (h, i) => i % p.q === p.q - 1, make = ([k, c], own) => { const [f, say, w] = SAID[k](c); return { id: own ? 'parrot' : k + (c || ''), w: w + 1, need: 2, shy: !own && k !== 'more' && k !== 'double', say, next: one((h, i) => at(h, i) ? f(h[i - 1], h[i - 2]) : undefined), tag: (h, i) => [at(h, i) ? k === 'more' ? signed(c) : k === 'double' ? '×2' : k === 'make' ? '=' + c : k === 'gap' ? 'gap' : k : null] }; };
    const all = [['double'], ['half']]; for (let c = -6; c <= 6; c++) if (c) all.push(['more', c]); for (let t = 5; t <= 40; t++) all.push(['make', t]); if (p.q > 2) { all.push(['sum'], ['gap'], ['low'], ['high']); for (let c = -3; c <= 3; c++) all.push(['first', c]); }
    return [make(p.f, true)].concat(all.filter(f => !TR.same(f, p.f)).map(f => make(f)));
  };

  /* ---------- a jar: some come in, half go out ---------- */
  R.jar = p => {
    const bake = i => (i + p.ph) % 2 === 1, f = (id, w, say, night) => ({ id, w, need: 3, say, next: one((h, i) => i ? bake(i) ? h[i - 1] + p.k : night(h, i) : undefined), tag: (h, i) => [bake(i) ? '+' + p.k : 'half'] }), drop = (h, i) => h[i - 3] - h[i - 2];
    return [f('jar', 3, 'half of them go', h => Math.floor(h[h.length - 1] / 2)), f('up', 4, 'half go, the odd one stays', h => Math.ceil(h[h.length - 1] / 2)), f('drop', 2, 'every night the same number goes', (h, i) => i > 2 ? h[i - 1] - drop(h, i) : undefined), { id: 'parity', w: 3, need: 3, say: `even ones are halved, odd ones get ${p.k}`, next: one((h, i) => i ? h[i - 1] % 2 ? h[i - 1] + p.k : h[i - 1] / 2 : undefined) }, f('fewer', 4, 'every night a few less go', (h, i) => i > 4 ? h[i - 1] - 2 * drop(h, i) + drop(h, i - 2) : undefined)];
  };

  /* ---------- a flash turns it round ---------- */
  R.flash = (p, D) => {
    const lit = c => D.lamp[c] === 1, step = up => up ? p.a : -p.b, start = p.up, count = (c, s) => { let n = 0; for (let k = s; k < c; k++) if (lit(k)) n++; return n; };
    const f = (id, w, say, up) => ({ id, w, need: 3, say, next: one((h, i, c) => i ? h[i - 1] + step(up(c, i)) : undefined), tag: (h, i, c) => [signed(step(up(c, i)))] });
    return [f('flash', 3, 'every flash turns it round', c => count(c, 0) % 2 ? !start : start), f('once', 2, 'a flash turns it for one step', c => lit(c - 1) ? !start : start), f('here', 3, 'it turns as it flashes', c => count(c + 1, 0) % 2 ? !start : start), f('blind', 1, 'the light changes nothing', () => start)];
  };

  /* ---------- a call that arrives late ---------- */
  R.moon = (p, D) => {
    const f = (q, d, own) => ({ id: own ? 'moon' : `late${q}_${d}`, shy: !own && !!d, w: 1 + (q ? 1 : 0) + (d ? 1.5 : 0) + q / 4, need: 3, say: (q ? `${word(q)} ${q > 1 ? 'steps' : 'step'} late` : 'at once') + (d ? `, and ${word(abs(d))} ${d > 0 ? 'higher' : 'lower'}` : ''), next: (h, i, c) => { const x = q ? i >= q ? h[i - q][0] : undefined : D.v[0][c]; return x === undefined ? null : [undefined, x + d]; } }), l = [f(p.q, p.d, true)];
    for (let q = 0; q < 7; q++) { const at = D.v[1].findIndex((x, i) => i >= q && x !== null && x !== -1), own = at < 0 ? 0 : D.v[1][at] - D.v[0][at - q]; for (const d of new Set([-3, -2, -1, 0, 1, 2, 3, own])) if (abs(d) < 10 && (q !== p.q || d !== p.d)) l.push(Object.assign(f(q, d), { need: 2 })); } return l;
  };

  /* ---------- too many: some leave ---------- */
  R.waiting = p => {
    const f = (T, own) => ({ id: own ? 'waiting' : 'over' + T, shy: true, w: 3, need: 4, say: `over ${T} some leave`, next: one((h, i) => i ? h[i - 1] > T ? h[i - 1] - p.b : h[i - 1] + p.a : undefined), tag: h => [h[h.length - 1][0] > T ? '>' + T : '+' + p.a] }), l = [f(p.T, true)];
    for (let T = Math.max(1, p.T - 12); T <= p.T + 12; T++) if (T !== p.T) l.push(f(T)); return l;
  };

  /* ---------- to and fro, each swing shorter, then a push ---------- */
  R.swing = p => [{ id: 'swing', w: 4, need: 3, say: 'shorter and shorter, then a push', next: one((h, i) => i ? h[i - 1] + ((i % 2 === 1) === p.up ? 1 : -1) * (p.m - p.c * ((i - 1) % p.r)) : undefined), tag: (h, i) => [(i - 1) % p.r ? signed(((i % 2 === 1) === p.up ? 1 : -1) * (p.m - p.c * ((i - 1) % p.r))) : 'push'] },
    { id: 'fade', w: 3, need: 3, say: 'each swing shorter than the last', next: one((h, i) => { if (i < 2) return undefined; const d = h[i - 1] - h[i - 2]; return h[i - 1] - Math.sign(d) * Math.max(0, abs(d) - p.c); }) }, { id: 'even', w: 2, need: 3, say: 'to and fro, always as far', next: one((h, i) => i > 1 ? h[i - 2] : undefined) }];

  /* ---------- the richer one gives ---------- */
  const TWO = (id, w, say, next, more) => Object.assign({ id, w, need: 3, say, next }, more), gift = (h, i) => { const [x, y] = h[i - 1]; return x > y; };
  const on = TWO('on', 2, 'the same one keeps giving', (h, i) => i > 1 ? h[i - 1].map((x, l) => 2 * x - h[i - 2][l]) : null);
  const taking = TWO('turns', 2, 'they take turns', (h, i) => i > 1 ? h[i - 2].slice() : null);
  R.purses = p => [TWO('purses', 3, 'the richer one gives', (h, i) => i ? gift(h, i) ? [h[i - 1][0] - p.k, h[i - 1][1] + p.k] : [h[i - 1][0] + p.k, h[i - 1][1] - p.k] : null, { tag: (h, i) => gift(h, i) ? ['−' + p.k, '+' + p.k] : ['+' + p.k, '−' + p.k] }), on, taking,
    TWO('back', 3, 'then it goes all the way back', (h, i) => { if (i < 2) return null; const d = h.map((q, j) => j ? Math.sign(q[0] - h[j - 1][0]) : 0); let turned = false; for (let j = 2; j < i; j++) if (d[j] !== d[j - 1]) turned = true; if (!turned) return gift(h, i) === d[i - 1] < 0 ? h[i - 1].map((x, l) => 2 * x - h[i - 2][l]) : h[i - 2].slice(); return h[i - 1].map((x, l) => 2 * x - h[i - 2][l]); })].concat(Array.from({ length: 30 }, (_, F) => TWO('floor' + F, 4, `each gives until under ${F}`, (h, i) => { if (i < 2) return null; const q = h[i - 1], g = q[0] < h[i - 2][0] ? 0 : 1, by = q[g] - p.k < F ? 1 - g : g; return q.map((x, l) => l === by ? x - p.k : x + p.k); }, { shy: true }))).concat([0, 1].flatMap(l => Array.from({ length: 60 }, (_, F) => TWO(`line${l}_${F}`, 5, 'one of them gives while over a line', (h, i) => { if (!i) return null; const q = h[i - 1], g = q[l] > F ? l : 1 - l; return q.map((x, k) => k === g ? x - p.k : x + p.k); }, { long: true }))));      // one purse alone and a number: longer to say, but it often fits
  R.doubled = () => [TWO('doubled', 3, 'the richer one doubles the other', (h, i) => { if (!i) return null; const [x, y] = h[i - 1]; return x > y ? [x - y, 2 * y] : [2 * x, y - x]; }, { tag: (h, i) => gift(h, i) ? [null, '×2'] : ['×2', null] }), on,
    TWO('swap', 2, 'they swap purses', (h, i) => i ? h[i - 1].slice().reverse() : null), TWO('undo', 2, 'the last gift goes back', (h, i) => i > 1 ? h[i - 2].slice() : null)];

  /* ---------- a house without one digit ---------- */
  const lacks = (v, x) => !String(v).includes(String(x)), go = (v, d, bad) => { do v += d; while (v >= 0 && v <= 99 && bad(v)); return v < 0 || v > 99 ? undefined : v; };
  R.scared = p => {
    const f = (id, w, say, bad, tag) => ({ id, w, need: 4, shy: true, say, next: one((h, i) => i ? go(h[i - 1], p.d, bad) : undefined), tag: tag || undefined }), l = [f('scared', 3, `never a ${p.x}`, v => !lacks(v, p.x), (h, i) => { const v = h[i - 1][0], u = go(v, p.d, q => !lacks(q, p.x)); return [u - v === p.d ? signed(p.d) : 'no ' + p.x]; })];
    for (let x = 0; x < 10; x++) if (x !== p.x) l.push(f('no' + x, 3, `never a ${x}`, v => !lacks(v, x))); for (let m = 3; m < 13; m++) l.push(f('table' + m, 4, `nothing from the ${m} times table`, v => v % m === 0)); return l;
  };

  /* ---------- a song: a start, then the same round again and again; or every round higher ---------- */
  R.tune = p => [{ id: 'tune', w: 3, need: 3, say: `after the start always the same ${word(p.p)}`, next: one((h, i) => i >= p.q + p.p ? h[i - p.p] : undefined), tag: (h, i) => [i >= p.q && (i - p.q) % p.p === 0 ? 'round' : null] },
    { id: 'whole', w: 2, need: 2, say: 'all of it starts again', next: one((h, i) => i >= p.q + p.p ? h[i - p.q - p.p] : undefined) }];
  R.climb = p => [{ id: 'climb', w: 3, need: 3, say: `each round ${p.g} higher`, next: one((h, i) => i >= p.p ? h[i - p.p] + p.g : undefined), tag: (h, i) => [i % p.p === 0 ? '+' + p.g : null] }];

  /* ---------- a dog on a leash ---------- */
  R.leash = (p, D) => {
    const f = (id, w, say, dog, miss) => ({ id, w, need: 4, say, miss, next: (h, i, c) => { if (!i) return null; const x = dog(h[i - 1][1], D.v[0][c], h[i - 1][0]); return x === undefined ? null : [undefined, x]; } }), pull = q => (d, m) => m - d > q ? m - q : d - m > q ? m + q : d, was = (r, x) => `The dog was at ${r}, not at ${x}.`;
    const l = [f('leash', 3, 'only when the leash pulls', pull(p.q))]; l[0].tag = (h, i, c) => { const d = h[i - 1][1]; return [null, pull(p.q)(d, D.v[0][c]) === d ? 'zz' : 'go']; };
    l.push(f('behind', 2, `always ${p.q} behind`, (d, m) => m - p.q, (r, x) => `“Always ${p.q} behind”? ` + was(r, x)), f('ahead', 2, `always ${p.q} ahead`, (d, m) => m + p.q, (r, x) => `“Always ${p.q} ahead”? ` + was(r, x)), f('along', 2, 'it takes every step along', (d, m, b) => d + m - b), f('stay', 1, 'it just stays there', d => d), f('heel', 3, 'it follows to where they were', (d, m, b) => b));
    for (let q = 0; q < 12; q++) if (q !== p.q) l.push(Object.assign(f('leash' + q, 3, `a leash of ${q}`, pull(q)), { shy: true }));
    /* it runs after them: half the way, or at most so many steps; to where they are, or to where they were */
    const after = (d, to, k) => d + Math.sign(to - d) * Math.min(k, abs(to - d)); l.push(f('halfway', 3, 'it goes half the way', (d, m) => d + Math.trunc((m - d) / 2)), f('halfup', 3, 'it goes half the way', (d, m) => d + Math.sign(m - d) * Math.ceil(abs(m - d) / 2)));
    for (let k = 1; k < 12; k++) l.push(Object.assign(f('steps' + k, 3, `at most ${k} ${k > 1 ? 'steps' : 'step'} after them`, (d, m) => after(d, m, k)), { shy: true }), Object.assign(f('was' + k, 4, `at most ${k} to where they were`, (d, m, b) => after(d, b, k)), { shy: true }), Object.assign(f('old' + k, 4, `a leash of ${k}, one step late`, (d, m, b) => pull(k)(d, b)), { shy: true })); return l;
  };

  /* ---------- every third number back to front ---------- */
  const turn = v => +[...String(v)].reverse().join('');
  R.acrobat = p => { const flip = i => i % p.e === p.o; return [{ id: 'acrobat', w: 4, need: 4, say: 'some are back to front', next: one((h, i) => i ? flip(i) ? turn(p.s + p.d * i) : p.s + p.d * i : undefined), tag: (h, i) => [flip(i) ? 'flip' : null] }, { id: 'plain', w: 1, need: 3, say: `always ${abs(p.d)} ${p.d > 0 ? 'more' : 'less'}`, next: one((h, i) => i ? p.s + p.d * i : undefined) }]; };

  /* ---------- a heater: on until too warm, off until too cold ---------- */
  R.heater = p => {
    const f = (H, L, own) => ({ id: own ? 'heater' : `heat${H}_${L}`, shy: true, w: 5, need: 5, say: `up to over ${H}, down to under ${L}`, next: one((h, i) => { if (!i) return undefined; const v = h[i - 1], up = i > 1 ? h[i - 1] > h[i - 2] : p.up; return (up ? v <= H : v < L) ? v + p.a : v - p.b; }), tag: h => { const i = h.length, v = h[i - 1][0], up = i > 1 ? v > h[i - 2][0] : p.up; return [up && v > H ? '>' + H : !up && v < L ? '<' + L : (up ? '+' + p.a : '−' + p.b)]; } }), l = [f(p.H, p.L, true)];
    for (let H = p.H - 6; H <= p.H + 6; H++) for (let L = p.L - 6; L <= p.L + 6; L++) if ((H !== p.H || L !== p.L) && H > L) l.push(f(H, L));
    for (let m = p.L - 2; m <= p.H + 2; m++) l.push({ id: 'mid' + m, shy: true, w: 3, need: 4, say: `over ${m} down, else up`, next: one((h, i) => i ? h[i - 1] > m ? h[i - 1] - p.b : h[i - 1] + p.a : undefined) }); return l;
  };

  /* ---------- all grow, the tallest is cut ---------- */
  const top = q => q.indexOf(Math.max(...q));
  R.flowers = (p, D) => {
    const f = (id, w, say, cut, shy) => ({ id, w, need: 3, shy, say, next: (h, i) => { if (!i) return null; const q = h[i - 1], k = cut(q, h, i); return k === undefined ? null : q.map((x, l) => (typeof k === 'number' ? l === k : k(x)) ? 1 : x + p.g[l]); } }), l = [f('flowers', 3, 'all grow, the tallest is cut', q => top(q)), f('grow', 1, 'all of them grow', () => -1)];
    l[0].tag = h => { const q = h[h.length - 1], k = top(q); return q.map((_, l) => l === k ? 'cut' : '+' + p.g[l]); };
    for (let X = 3; X < 16; X++) l.push(f('at' + X, 2, `whoever has reached ${X} is cut`, () => x => x >= X, true)); l.push(f('low', 3, 'the smallest is cut', q => q.indexOf(Math.min(...q))));
    /* each flower has a height of its own: the lowest one at which it was cut. The numbers have to show one that has been taller */
    const own = D && D.v.map(v => v.slice(0, D.n).reduce((m, x, c) => c + 1 < D.n && v[c + 1] <= x ? Math.min(m, x) : m, 99)); if (D) l.push({ id: 'own', w: 3, need: 3, say: 'each is cut at its own height', next: (h, i) => i ? h[i - 1].map((x, l) => x >= own[l] ? 1 : x + p.g[l]) : null });
    l.push(f('next', 3, 'the next one is cut', (q, h, i) => { if (i < 2) return undefined; const was = h[i - 1].findIndex((x, l) => x <= h[i - 2][l]); return was < 0 ? undefined : (was + 1) % q.length; })); return l;
  };

  /* ---------- water runs from pot to pot ---------- */
  /** Each step a measure runs from the first pot to the second and another one to the third. What if there is less in it? Everything runs out (the rule), or nothing does. */
  R.pots = p => {
    const left = Math.min, full = (q, x) => x >= q ? q : 0, flow = (id, w, say, one, two, more) => TWO(id, w, say, (h, i) => { if (!i) return null; const [x, y, z] = h[i - 1], g = one(p.q1, x), k = two(p.q2, y); return [x - g, y + g - k, z + k]; }, more);
    return [flow('pots', 4, 'each gives what it has', left, left, { tag: h => { const [x, y] = h[h.length - 1], g = Math.min(p.q1, x), k = Math.min(p.q2, y); return [g ? '−' + g : null, (g ? '+' + g : '') + (k ? '−' + k : '') || null, k ? '+' + k : null]; } }), flow('whole', 4, 'each gives its measure or nothing', full, full), flow('whole1', 5, `the first gives ${p.q1} or nothing`, full, left), flow('whole2', 5, `the second gives ${p.q2} or nothing`, left, full),
      TWO('alone', 4, 'each pot goes on by itself', (h, i) => { if (i < 2) return null; const a = h[i - 1], b = h[i - 2]; return [Math.max(0, a[0] - p.q1), Math.max(0, 2 * a[1] - b[1]), a[2] + p.q2]; }, { sum: true, need: 9 }), TWO('full', 4, 'the first one always gives as much', (h, i) => { if (!i) return null; const [x, y, z] = h[i - 1], k = Math.min(p.q2, y); return [Math.max(0, x - p.q1), y + p.q1 - k, z + k]; }, { sum: true, need: 9 }), TWO('through', 4, 'it runs through at once', (h, i) => { if (!i) return null; const [x, y, z] = h[i - 1], g = Math.min(p.q1, x), k = Math.min(p.q2, y + g); return [x - g, y + g - k, z + k]; }), TWO('turns', 4, 'first one pot, then the other', (h, i) => { if (!i) return null; const [x, y, z] = h[i - 1], g = Math.min(p.q1, x), k = g ? 0 : Math.min(p.q2, y); return [x - g, y + g - k, z + k]; })];
  };

  /* ---------- two or three beetles on a stick ---------- */
  R.beetles = p => {
    const f = (id, w, say, meet) => ({ id, w, need: 5, say, next: (h, i) => {
      if (i < 2) return null; const x = h[i - 1], d = x.map((v, l) => Math.sign(v - h[i - 2][l])), e = d.slice(), stay = x.map(() => false);
      for (let l = 0; l + 1 < x.length; l++) if (x[l + 1] - x[l] === 1 && d[l] > 0 && d[l + 1] < 0) { const m = meet(l); if (m === 'wait') stay[l] = stay[l + 1] = true; else { e[l] *= m[0]; e[l + 1] *= m[1]; } }
      return x.map((v, l) => stay[l] ? v : v + e[l] < 1 || v + e[l] > p.M ? v - e[l] : v + e[l]);
    } }), l = [f('beetles', 4, 'they turn when they meet', () => [-1, -1]), f('through', 3, 'they walk through each other', () => [1, 1]), f('wait', 4, 'they stand still when they meet', () => 'wait'), f('left', 5, 'only the left one turns', () => [-1, 1]), f('right', 5, 'only the right one turns', () => [1, -1])];
    l.push({ id: 'same', w: 3, need: 5, say: 'each turns where it turned before', next: (h, i) => i < 2 ? null : h[i - 1].map((v, k) => { const d = Math.sign(v - h[i - 2][k]); let was = false; for (let j = 1; j < i - 1; j++) if (h[j][k] === v && Math.sign(v - h[j - 1][k]) === d && Math.sign(h[j + 1][k] - v) === -d) was = true; return was || v + d < 1 || v + d > p.M ? v - d : v + d; }) });
    l[0].tag = (h, i) => { if (i < 2) return h[0].map(() => null); const x = h[i - 1], d = x.map((v, k) => v - h[i - 2][k]); return x.map((v, k) => x[k + 1] - v === 1 && d[k] > 0 && d[k + 1] < 0 || v - x[k - 1] === 1 && d[k] < 0 && d[k - 1] > 0 ? 'met' : v === 1 && d[k] < 0 || v === p.M && d[k] > 0 ? 'end' : null); }; return l;
  };

  /* ---------- shy guests ---------- */
  /** The free seat with the highest score; a score is a list: the second number counts only when the first ones are equal. */
  const sit = (taken, S, score) => { let best; for (let k = 1; k <= S; k++) if (!taken.includes(k)) { const s = score(taken, k), j = best ? s.findIndex((x, c) => x !== best.s[c]) : 0; if (!best || (j >= 0 && s[j] > best.s[j])) best = { k, s }; } return best && best.k; };
  const nearest = (t, k) => Math.min(...t.map(x => abs(x - k))), farthest = (taken, S) => sit(taken, S, (t, k) => [nearest(t, k), -k]);
  /** All free seats that are as far from everybody as possible. */
  const ties = (taken, S) => { const l = []; let m = 0; for (let k = 1; k <= S; k++) if (!taken.includes(k)) { const d = nearest(taken, k); if (d > m) { m = d; l.length = 0; } if (d === m) l.push(k); } return l; };
  R.guests = (p, D) => {
    const f = (id, w, say, seat) => ({ id, w, need: 3, say, next: one((h, i, c) => i ? seat(h, i, c) : undefined) }), by = (id, w, say, score) => f(id, w, say, h => sit(h, p.S, score)), l = [f('guests', 4, 'as far from everybody as possible', h => farthest(h, p.S)), by('high', 4, 'as far away, the higher number first', (t, k) => [nearest(t, k), k])];
    /* two seats are as good: then somebody else may decide, and after that the lower or the higher number */
    for (const [id, say, score] of [['second', 'as far away, then the second nearest', (t, k) => t.map(x => abs(x - k)).sort((a, b) => a - b)[1] || 0], ['sum', 'as far away, then far from everybody', (t, k) => t.reduce((a, x) => a + abs(x - k), 0)], ['away', 'as far away, then far from the last', (t, k) => abs(k - t[t.length - 1])], ['close', 'as far away, then near the last', (t, k) => -abs(k - t[t.length - 1])], ['first', 'as far away, then far from the first', (t, k) => abs(k - t[0])], ['ends', 'as far away, the end seats first', (t, k) => +(k === 1 || k === p.S)], ['wall', 'as far away, the end seats last', (t, k) => -(k === 1 || k === p.S)]]) for (const d of [-1, 1]) l.push(by(id + d, 4, say, (t, k) => [nearest(t, k), score(t, k), d * k]));
    const mid = (p.S + 1) / 2, space = (t, k) => { let a = k, b = k; while (a > 1 && !t.includes(a - 1)) a--; while (b < p.S && !t.includes(b + 1)) b++; return b - a; }, side = (t, k) => t.filter(x => x < mid === k < mid).length, amid = (t, k) => +(t.some(x => x < k) && t.some(x => x > k)), last = t => t[t.length - 1];
    for (const [id, say, score] of [['tofirst', 'as far away, then near the first', (t, k) => -abs(k - t[0])], ['middle', 'as far away, then near the middle', (t, k) => -abs(k - mid)], ['edge', 'as far away, then near the ends', (t, k) => abs(k - mid)], ['wide', 'as far away, then the wider space', space], ['narrow', 'as far away, then the narrower space', (t, k) => -space(t, k)], ['odd', 'as far away, odd numbers first', (t, k) => k % 2], ['even', 'as far away, even numbers first', (t, k) => -(k % 2)], ['empty', 'as far away, then the emptier half', (t, k) => -side(t, k)], ['crowd', 'as far away, then the fuller half', side],
      ['amid', 'as far away, between two if possible', amid], ['outside', 'as far away, outside if possible', (t, k) => -amid(t, k)], ['below', 'as far away, left of the last', (t, k) => +(k < last(t))], ['above', 'as far away, right of the last', (t, k) => +(k > last(t))], ['free', 'as far away, both neighbours free', (t, k) => +(k > 1 && !t.includes(k - 1)) + +(k < p.S && !t.includes(k + 1))]]) for (const d of [-1, 1]) l.push(by(id + d, 4, say, (t, k) => [nearest(t, k), score(t, k), d * k]));
    /* once the lower number, once the higher one */
    for (const d of [-1, 1]) for (const on of [false, true]) l.push(f('swaps' + d + on, 4, 'as far away, lower and higher in turn', (h, i, c) => { const up = q => { let n = 0; for (let j = 1; j < q.length; j++) if (ties(q.slice(0, j), p.S).length > 1) n++; return n; }, n = up(h) + (on && D.cut && c >= D.cut ? up(D.v[0].slice(0, D.cut)) : 0), best = ties(h, p.S); return best[(d > 0) === (n % 2 === 0) ? best.length - 1 : 0]; }));
    for (const d of [-1, 1]) l.push(by('room' + d, 4, 'as much room as possible in all', (t, k) => [t.reduce((a, x) => a + abs(x - k), 0), d * k]), by('walls' + d, 4, 'far from everybody and from the walls', (t, k) => [Math.min(nearest(t, k), k, p.S + 1 - k), d * k]));
    /* first the two ends, then the middle of the widest gap */
    for (const up of [0, 1]) l.push(f('gap' + up, 4, 'the ends, then the widest gap', h => { const t = h.slice().sort((a, b) => a - b), n = t.length - 1; if (t[0] > 1 && (t[0] - 1 >= p.S - t[n] || t[n] === p.S)) return 1; if (t[n] < p.S) return p.S; let w = 1, at; for (let j = 0; j < n; j++) if (t[j + 1] - t[j] > w) { w = t[j + 1] - t[j]; at = t[j] + (up ? Math.ceil(w / 2) : Math.floor(w / 2)); } return at; }));
    return l.concat([f('between', 3, 'halfway between the last two', (h, i) => i < 2 ? undefined : Math.floor((h[i - 1] + h[i - 2]) / 2)), f('before', 1, 'the same order as before', (h, i, c) => c >= D.cut ? D.v[0][i] : undefined),
      f('last', 3, 'as far from the last as possible', h => sit(h, p.S, (t, k) => [abs(k - t[t.length - 1]), -k])), f('near', 3, 'the lowest free seat', h => sit(h, p.S, (t, k) => [-k]))]);
  };

  /** The steps that are asked for: does each go the same way as the one before it (s) or the other (o)? Machines with two kinds of steps draw this pattern first: so nobody is right often who always goes on in the same manner. */
  const way = (st, n) => st.slice(n - 1).map((d, i) => Math.sign(d) === Math.sign(st[n - 2 + i]) ? 's' : 'o').join('');
  /** So many of the habits that go on as some time before may be right, and so many tries for it; more only if nothing comes out, so that every pattern turns up equally often. */
  const FEW = [[2, 700], [3, 500], [4, 500], [5, 400], [6, 400], [8, 400], [10, 400]];
  /** Draws until something comes out: many of these machines need a certain moment to show what they do. */
  const until = (n, f) => (r, level) => { for (let i = 0; i < n; i++) { const x = f(r, level); if (x) return x; } return null; };

  /* ================================================================== the ideas ================================================================== */
  P.ideas.push(...[
    { id: 'snail', lv: [1, 2], say: 'Up by day, down by night: two steps take turns.',
      draw(r, level) {
        const a = r.range(2, 6), b = r.range(1, a - 1), day = r.chance(0.6), s = day ? [a, -b] : [-b, a], n = day ? 7 : 8, v = play(R.steps({ s })[0], [r.range(day ? 0 : b, 14)], n + level, 0); if (!inside(v)) return null; const x = v[0][n - 1], d = x - v[0][n - 2];
        return P.build(r, { level, th: 'snail', v, n, rule: ['steps', { s }], say: level === 1 ? 'A snail climbs a wall. How high is it next?' : 'A snail climbs a wall. How high is it the next two times?', trap: level === 1 ? [x + d] : [x + d, x + 2 * d], why: `By day it climbs ${a}, by night it slips back ${b}.`, win: `Up ${a} by day, down ${b} by night.` });
      } },
    { id: 'sheep', lv: [1, 3], say: 'It counts on evenly, but every third number comes twice, or not at all.',
      draw(r, level) {
        const twice = level === 1 || r.chance(0.5), e = level === 1 ? r.pick([2, 3]) : level === 2 ? 3 : r.pick([3, 4]), d = r.range(level === 3 ? 2 : 1, level === 3 ? 5 : 3), lap = twice ? Array(e).fill(d).concat(0) : Array(e - 2).fill(d).concat(2 * d), L = lap.length, ph = level === 1 ? 1 : r.int(L), s = lap.map((_, i) => lap[(i + ph) % L]), q = level === 1 ? 1 : level === 2 ? 2 : r.pick([2, 3]), n = 2 * L + 1 + r.int(L);
        const v = play(R.steps({ s })[0], [r.range(1, 40)], n + q); if (!inside(v, 90) || n > 12) return null; const st = stepsOf(v[0]).slice(n - 1), x = v[0][n - 1]; if (level > 1 ? st.every(y => y === d) || (st[0] === d && r.chance(0.5)) : st[0] === d && (v[0][n - 1] !== v[0][n - 2] || r.chance(0.4))) return null;
        return P.build(r, { level, th: 'sheep', v, n, rule: ['steps', { s, zz: twice ? 0 : 2 * d }], say: `Somebody counts sheep, half asleep. ${q > 1 ? `What are the next ${word(q)} numbers` : 'What comes next'}?`, trap: st.every(y => y === d) ? [x] : Array.from({ length: q }, (_, i) => x + d * (i + 1)), needs: true, why: twice ? `It counts up by ${d}, but every ${nth(e)} number comes twice.` : `It counts up by ${d}, but every ${nth(e)} number is slept through.`, win: twice ? `Every ${nth(e)} number twice. Good night.` : `Every ${nth(e)} number slept through. Good night.` });
      } },
    { id: 'parrot', lv: [2, 4], say: 'Nobody can know what the person says next. But every answer of the parrot is made from what it has just heard.',
      draw(r, level) {
        const q = level === 4 ? 3 : 2, f = level === 2 ? ['more', r.pick([-3, -2, -1, 1, 2, 3])] : level === 3 ? r.pick([['double'], ['make', r.pick([10, 12, 15, 20])]]) : r.pick([['sum'], ['sum'], ['gap']]), hi = f[0] === 'make' ? f[1] - 1 : f[0] === 'double' ? 14 : level === 4 ? 12 : 19, n = q === 2 ? r.pick([7, 9]) : 11, g = SAID[f[0]](f[1])[0], a = []; let old = -9;
        for (let i = 0; i <= n; i++) { if (i % q === q - 1) { const x = g(a[i - 1], a[i - 2]); if (x < 1) return null; a.push(x); } else { let x = r.range(1, hi); if (abs(x - old) < 2 || a[i - 1] === x) x = r.range(1, hi); if (abs(x - old) < 2 || a[i - 1] === x) return null; a.push(x); old = x; } }
        const calls = a.map((x, i) => i % q === q - 2 ? a.slice(i - q + 2, i + 1).join() : null).filter(Boolean); if (calls.slice(0, -1).includes(calls[calls.length - 1])) return null; if (f[0] === 'gap' && new Set(a.slice(0, n - 2).map((x, i) => i % 3 === 1 ? Math.sign(x - a[i - 1]) : 0)).size < 3) return null;      // nothing that was answered before; once the first one is higher, once the second
        const c = f[1], how = { more: `The parrot says every number again, but ${word(abs(c))} ${c > 0 ? 'higher' : 'lower'}.`, double: 'The parrot says the double of what it hears.', make: `Every number and the parrot’s answer make ${c} together.`, sum: 'The parrot adds up the two numbers that it hears.', gap: 'The parrot says how far apart the two numbers are.' }[f[0]];
        return P.build(r, { level, th: 'parrot', v: [a], n, rule: ['parrot', { q, f }], say: q === 2 ? 'Somebody talks, a parrot answers. What does the parrot say next?' : 'Two friends talk, then the parrot joins in. What does it say next?', why: how, win: q === 3 ? 'Clever bird.' : 'That is what the parrot says.' });
      } },
    { id: 'mouse', lv: [3, 4], say: 'Each step is shorter than the last, until the mouse is wound up again.',
      draw(r, level) {
        const [n0, c] = r.pick(level === 3 ? [[3, 1], [3, 1], [3, 2]] : [[4, 1], [3, 2], [3, 3]]), m = (n0 - 1) * c + r.range(1, 3), s = Array.from({ length: n0 }, (_, k) => m - c * k), n = 2 * n0 + r.pick([1, n0]), dir = r.chance(0.75) ? 1 : -1, sd = s.map(x => x * dir), v = play(R.steps({ s: sd })[0], [dir > 0 ? r.range(0, 40) : r.range(45, 90)], n + 2); if (!inside(v, 90)) return null;
        const x = v[0][n - 1], d = x - v[0][n - 2]; if (abs(d) !== s[n0 - 1]) return null; const f = abs(d) - c, f2 = Math.max(0, f - c); if (f < 0) return null;
        return P.build(r, { level, th: 'mouse', v, n, rule: ['steps', { s: sd }], say: 'A wind-up mouse runs along a line. Where are its next two stops?', trap: f > 0 && f2 === f - c ? [x + dir * f, x + dir * (f + f2)] : 'auto', why: `Its steps are ${names(s)} long. Then somebody winds it up again.`, win: 'Wound up again, and off it goes.' });
      } },
    { id: 'jar', lv: [3, 5], say: 'Some come in by day; by night half of all go, not always the same number.',
      draw: until(30, (r, level) => {
        const k = r.range(3, 30), odd = level === 5, ph = r.int(2), n = ph ? 7 : 8, first = r.range(4, 90), p = { k, ph }, v = play(R.jar(p)[0], [first], n + 2); if (!v || !inside(v, 99)) return null;
        const a = v[0], nights = a.map((x, i) => i).filter(i => i && (i + ph) % 2 === 0), drops = nights.map(i => a[i - 1] - a[i]), was = nights.filter(i => i < n).length, asked = nights.filter(i => i >= n), odds = nights.map(i => a[i - 1] % 2);
        if (was < 3 || !asked.length || new Set(drops.slice(0, was + 1)).size < was + 1 || a.slice(1).some((x, i) => x === a[i])) return null; if (!odd && odds.some(Boolean)) return null; if (odd && (!odds[was] || !odds.slice(0, was).some(Boolean) || odds.slice(0, was).every(Boolean))) return null;
        return P.build(r, { level, th: 'jar', v, n, rule: ['jar', p], say: 'Cookies in a jar, by day and by night. How many are there the next two times?', trap: 'drop', needs: true, why: `By day ${k} are baked. By night half of all are eaten${odd ? ', and the dog gets the odd one' : ''}.`, win: odd ? 'Half of them, and the odd one for the dog.' : 'Half of them, every night. Who was it?' });
      }) },
    { id: 'flash', lv: [4, 6], say: 'A flash doesn’t send it back for a moment: it goes the other way until the next flash.',
      draw(r, level) {
        const q = 3, kind = r.pick(level < 6 ? ['oso', 'sso', 'oss', 'sos', 'sss'] : ['oso', 'oos', 'soo', 'sso', 'oss', 'sos']), n = level === 4 ? 9 : 10, K = n + q;
        for (const [most, times] of FEW) for (let i = 0, may = P.few(r, most); i < times; i++) {
          const a = r.range(2, 5), b = level === 4 ? a : r.range(1, 5), up = r.chance(0.6), lamp = Array(K).fill(0); if (level > 4 && a === b) continue; let c = r.range(1, 3); while (c < K) { lamp[c] = 1; c += r.pick(level === 6 ? [1, 2, 3, 4] : [2, 3, 4]); } const shown = lamp.slice(0, n - 1).reduce((x, y) => x + y, 0); if (shown < 3 || (level === 6 && !lamp.slice(n - 1, K - 1).includes(1))) continue;
          const x = [r.range(4, 24)]; for (let k = 0, on = up; x.length < K; k++) { if (lamp[k]) on = !on; x.push(x[k] + (on ? a : -b)); } const st = stepsOf(x); if (way(st, n) !== kind || !x.every(v => v >= 0 && v <= 50)) continue;
          const at = (y, z) => x.filter((_, j) => j && j < n - 1 && Math.sign(st[j - 1]) === y && Math.sign(st[j]) === z), clash = (turned, passed, d) => turned.length && passed.length && turned.some(t => passed.some(u => d * u >= d * t)); if (!clash(at(1, -1), at(1, 1), 1) && !clash(at(-1, 1), at(-1, -1), -1)) continue;      // it once flew on where it turned another time
          const it = P.build(r, { level, th: 'moth', v: [x], n, lamp, rule: ['flash', { a, b, up }], say: `A moth and a flashing light. Where does it fly the next three times?`, trap: 'once', needs: true, may, why: 'Every flash turns it round: up becomes down, and down becomes up.', win: 'It turned round at every flash.' }); if (it) return it;
        } return null;
      } },
    { id: 'moon', lv: [4, 6], say: 'What is heard has nothing to do with the number above it: it was said some steps earlier.',
      draw(r, level) {
        const q = level === 4 ? 2 : r.pick([2, 3]), d = level === 6 ? r.pick([-2, -1, 1, 2]) : 0, n = level === 4 ? 7 : 8, K = n + 2, say = [], before = r.sample([3, 5, 8, 11, 14, 17, 20], q); while (say.length < K) { const x = r.range(3, 25); if (abs(x - (say[say.length - 1] || -9)) > 2 && x !== say[say.length - 2]) say.push(x); }
        const v = [say, say.map((_, c) => c >= q ? say[c - q] + d : level === 4 ? -1 : before[c])];
        return P.build(r, { level, th: ['phone', 'moon'], v, n, ask: [[1, n], [1, n + 1]], given: [0], rows: ['said on Earth', 'heard on the Moon'], rule: ['moon', { q, d }], say: 'A phone call to the Moon. What is heard there the next two times?', trap: `late${q - 1}_${d}`, needs: true, why: `Every number reaches the Moon ${word(q)} steps late${d ? `, and ${word(abs(d))} ${d > 0 ? 'higher' : 'lower'} than it was said` : ''}.`, win: 'The Moon is far away.' });
      } },
    { id: 'waiting', lv: [5, 7], say: 'The row of steps never repeats evenly: how many are there now decides whether some leave.',
      draw(r, level) {
        const q = 3, kind = r.pick(['oso', 'oos', 'ooo', 'soo', 'sso', 'oss']), n = level === 5 ? 10 : 11, small = level === 5;      // of two numbers somebody who goes on as before nearly always knows both: the round has to break among the three
        for (const [most, times] of FEW) for (let i = 0, may = P.few(r, most, true); i < times; i++) {      // here the number alone decides what comes next: so it must be one that hasn’t been there yet
          const a = small ? r.range(2, 7) : r.range(3, 9), b = r.range(3, small ? 11 : 13), T = small ? r.range(8, 24) : r.range(12, 32), x = [r.range(1, 14)]; if (a === b) continue; while (x.length < n + q) { const v = x[x.length - 1]; x.push(v > T ? v - b : v + a); } const st = stepsOf(x); if (way(st, n) !== kind || !x.every(v => v >= 0 && v <= 60)) continue;
          const was = st.map((d, i) => d < 0 && i < n - 1 ? i : -1).filter(i => i >= 0), gaps = was.slice(1).map((d, i) => d - was[i]); if (was.length < 3 || new Set(gaps).size < 2) continue;
          const U = Math.max(...x.slice(0, n - 1).filter((_, i) => st[i] > 0)), O = Math.min(...x.slice(0, n - 1).filter((_, i) => st[i] < 0)), low = Math.max(...x.slice(1, n - 1).filter((_, i) => st[i] < 0 && st[i + 1] > 0)); if (x.slice(n - 1, n + q - 1).some((y, i) => (y > U && y < O) || (st[n - 2 + i] < 0 && y <= U && y > low))) continue;      // the line has been seen on both sides of every number that counts
          const it = P.build(r, { level, th: 'bench', v: [x], n, rule: ['waiting', { a, b, T }], say: 'A waiting room, every ten minutes. How many are there the next three times?', trap: 'turns', may, needs: true, why: `When more than ${T} are waiting, ${b} leave. Otherwise ${a} more come in.`, win: `More than ${T} is too many.` }); if (it) return it;
        } return null;
      } },
    { id: 'swing', lv: [5, 6], say: 'Two things at once: to and fro, and each swing shorter until the next push.',
      draw: until(30, (r, level) => {
        const n0 = level === 5 ? 4 : r.pick([4, 5]), c = r.pick([1, 2]), m = (n0 - 1) * c + r.range(2, 5), up = r.chance(0.6), n = 2 * n0 + r.pick([1, 2]), p = { m, c, r: n0, up }, v = play(R.swing(p)[0], [up ? r.range(0, 30) : r.range(9, 45)], n + 2); if (!inside(v, 60)) return null; const at = i => (i - 1) % n0; if (at(n) && at(n + 1)) return null;
        return P.build(r, { level, th: 'swing', v, n, rule: ['swing', p], say: 'A child on a swing. Where does it turn the next two times?', trap: 'fade', needs: true, why: `It swings ${names(Array.from({ length: n0 }, (_, k) => m - k * c))} wide, to and fro. Then it gets a push and starts at ${m} again.`, win: 'Another push, and up it goes.' });
      }) },
    { id: 'purses', lv: [5, 6], say: 'The richer one gives, so it never comes to rest.', draw(r, level) { const kind = r.int(4); return until(60, (r, level) => pair(r, level, 'purses', { k: level === 5 ? r.range(2, 4) : r.range(3, 7) }, kind))(r, level); } },
    { id: 'doubled', lv: [7, 9], say: 'The richer one doubles what the other has, and soon the other is the rich one.', draw(r, level) { const kind = r.pick(['now', 'later']); return until(20, (r, level) => pair(r, level, 'doubled', {}, kind))(r, level); } },
    { id: 'scared', lv: [6, 8], say: 'The jumps are odd because no number may have one certain digit in it.', draw: scared },
    { id: 'tune', lv: [5, 8], say: 'Full rounds change nothing; but the start is not part of the round.', law: { id: 'round' },
      draw(r, level) {
        const q = level < 7 ? 1 : 2, p = level === 5 ? 4 : r.pick([4, 5]), tones = r.sample(Array.from({ length: 19 }, (_, i) => i + 1), q + p), n = q + 2 * p + 1, N = level === 5 ? r.range(22, 40) : r.range(45, 100), far = N, v = [Array.from({ length: n }, (_, i) => i < q ? tones[i] : tones[q + (i - q) % p]).concat([0])], rest = (N - q) % p, ans = tones[q + (rest || p) - 1], whole = tones[(N - 1) % (q + p)]; if (whole === ans || tones[q + (N - 1) % p] === ans) return null; v[0][n] = ans;
        return P.build(r, { level, habit: true, th: 'bird', v, n, far, rule: ['tune', { q, p }], say: `A bird sings on and on. What is its ${P.ord(N)} tone?`, trap: 'whole', needs: true, law: {}, why: `Leave out the start, then all full rounds of ${word(p)}. ${rest ? `${cap(word(rest))} ${rest > 1 ? 'are' : 'is'} left: it is number ${word(rest)} of the round.` : 'Nothing is left: it is the last of the round.'}`, win: `It is the ${rest ? nth(rest) : 'last'} tone of a round.` });
      } },
    { id: 'climb', lv: [9, 11], say: 'It looks like the same round again and again, but every round is a little higher, so here the rounds do count.', law: { id: 'round', turned: true },
      draw(r, level) {
        const p = level === 9 ? 3 : 4, g = level === 9 ? 1 : r.range(1, 3), tones = r.sample([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], p), n = 2 * p + r.range(1, p - 1), most = Math.floor((98 - Math.max(...tones)) / g) * p, N = r.range(18, Math.min(60, most)), k = Math.floor((N - 1) / p), base = tones[(N - 1) % p], v = [Array.from({ length: n }, (_, i) => tones[i % p] + g * Math.floor(i / p)).concat([base + g * k])]; if (new Set(tones.map((x, i) => tones[(i + 1) % p] + (i === p - 1 ? g : 0) - x)).size < p) return null;
        return P.build(r, { level, habit: true, th: 'bird', v, n, far: N, rule: ['climb', { p, g }], say: `A bird sings on and on. What is its ${P.ord(N)} tone?`, trap: [base], needs: true, law: {}, why: `Every round of ${word(p)} is ${g} higher. ${N} is in round ${k + 1}, so it is ${base} and ${k * g} more.`, win: 'Every round is a little higher.' });
      } },
    { id: 'leash', lv: [7, 9], say: 'The dog doesn’t follow: it lies still until the leash pulls, from whichever side.',
      draw: until(30, (r, level) => {
        const q = r.range(2, level === 7 ? 4 : 6), n = level === 7 ? 8 : 9, ask = level === 9 ? 3 : 2, K = n + ask, m = [r.range(6, 14)]; let dir = r.chance(0.7) ? 1 : -1, left = r.range(2, 4); while (m.length < K) { if (!left) { dir = -dir; left = r.range(2, 4); } left--; const x = m[m.length - 1] + dir * r.range(1, level === 7 ? 3 : 5); if (x < 1 || x > 30) return null; m.push(x); }
        const p = { q }, d = [m[0] - dir * 0 + r.range(-q, q)]; if (d[0] < 0) return null; for (let c = 1; c < K; c++) d.push(m[c] - d[c - 1] > q ? m[c] - q : d[c - 1] - m[c] > q ? m[c] + q : d[c - 1]); if (d.some(x => x < 0)) return null;
        const kind = d.map((x, c) => c ? x === d[c - 1] ? 'z' : x > d[c - 1] ? 'u' : 'd' : ''), was = kind.slice(1, n), now = kind.slice(n); if (!was.includes('u') || !was.includes('d') || was.filter(x => x === 'z').length < 2 || !now.includes('z') || now.every(x => x === 'z')) return null;
        return P.build(r, { level, th: ['walker', 'dog'], v: [m, d], n, ask: now.map((_, i) => [1, n + i]), given: [0], rows: ['person', 'dog'], rule: ['leash', p], say: `A walk with a lazy dog. Where is the dog the next ${word(ask)} times?`, trap: 'behind', needs: true, why: `The leash is ${q} long. The dog lies still until it is tight. Then it is pulled along.`, win: 'It only moves when the leash pulls.' });
      }) },
    { id: 'acrobat', lv: [7, 9], say: 'It counts on evenly, but every third number is said back to front.',
      draw: until(30, (r, level) => {
        const e = level === 7 ? r.pick([2, 3]) : level === 8 ? 3 : r.pick([3, 4]), o = r.int(e), d = r.pick([2, 3, 4, 5, 6, 7, -3, -4, -5]), s = d > 0 ? r.range(11, 70) : r.range(40, 97), n = e === 4 ? 10 : e === 3 ? r.pick([8, 9]) : 7, all = Array.from({ length: n + 2 }, (_, i) => s + d * i); if (all.some(x => x < 11 || x > 98)) return null;
        const flip = all.map((_, i) => i % e === o); if (o === 0 || all.some((x, i) => flip[i] && (x % 10 === 0 || x % 11 === 0 || turn(x) === x)) || !flip.slice(n).includes(true) || flip.slice(0, n).filter(Boolean).length < 2) return null; if (all.filter((x, i) => flip[i] && abs(turn(x) - x) < 12).length > 1) return null;
        const p = { s, d, e, o }; return P.build(r, { level, th: 'acrobat', v: [all.map((x, i) => flip[i] ? turn(x) : x)], n, rule: ['acrobat', p], say: 'An acrobat counts aloud. What are the next two numbers?', trap: 'plain', needs: true, why: `It goes ${d > 0 ? 'up' : 'down'} by ${abs(d)}, but every ${nth(e)} number is said back to front.`, win: 'One of them was said back to front.' });
      }) },
    { id: 'heater', lv: [8, 10], say: 'The same number once goes up and once goes down: it matters where it comes from.',
      draw(r, level) {
        const q = 3, kind = r.pick(['sos', 'oss', 'sso', 'oso', 'sss', 'soo']), n = level === 8 ? 12 : 13;
        for (const [most, times] of FEW) for (let i = 0, may = P.few(r, most, true); i < times; i++) {
          const a = r.range(2, 6), b = r.range(2, 6), L = r.range(8, 24), H = L + r.range(4, 10), up = r.chance(0.6), x = [up ? r.range(L - 3, L + 2) : r.range(H - 2, H + 3)]; if (a === b) continue; let on = up; while (x.length < n + q) { const v = x[x.length - 1]; if (x.length > 1) on = v > x[x.length - 2]; x.push((on ? v <= H : v < L) ? v + a : v - b); }
          const st = stepsOf(x).map(Math.sign); if (way(st, n) !== kind || !x.every(v => v >= 0 && v <= 50)) continue; const was = st.map((d, i) => i && d !== st[i - 1] ? i : 0).filter(i => i && i < n - 1), lens = was.slice(1).map((t, i) => t - was[i]); if (was.length < 3 || new Set(lens).size < 2 || new Set(was.map(i => x[i])).size < 3) continue;
          const it = P.build(r, { level, th: 'heater', v: [x], n, rule: ['heater', { a, b, H, L, up }], say: 'A room with a heater. How warm is it the next three times?', trap: 'auto', may, needs: true, why: `It heats by ${a} until it is over ${H}, then cools by ${b} until it is under ${L}.`, win: `Over ${H} it goes off, under ${L} it goes on.` }); if (it) return it;
        } return null;
      } },
    { id: 'flowers', lv: [9, 11], say: 'Each day another one is cut: always the tallest, however tall it is.',
      draw: until(30, (r, level) => {
        const N = level === 11 ? 4 : 3, n = level === 9 ? r.pick([5, 6, 7]) : r.pick([6, 7]), g = N === 4 ? Array.from({ length: N }, () => r.range(1, 3)) : r.shuffle(r.pick(level === 9 ? [[1, 1, 1], [1, 1, 3], [2, 2, 3], [2, 3, 3]] : [[1, 2, 3], [1, 2, 4], [1, 3, 4], [2, 3, 4]])), even = g.every(x => x === 1); if (N === 4 && new Set(g).size < 2) return null; /* other paces go round after a few days, or two are the tallest */ const first = r.sample([1, 2, 3, 4, 5, 6, 7, 8, 9], N), v = play(R.flowers({ g })[0], first, n + 1); if (!v) return null; const col = c => v.map(l => l[c]), high = c => Math.max(...col(c)); for (let c = 0; c < n; c++) if (col(c).filter(x => x === high(c)).length > 1) return null;
        const k = top(col(n - 1)); if (new Set(Array.from({ length: n - 1 }, (_, c) => high(c))).size < 2) return null;
        const ask = N === 3 ? [0, 1, 2] : [k, ...r.sample([0, 1, 2, 3].filter(l => l !== k), 2)].sort(), th = ['flower3', 'flower1', 'flower2', 'flower4'].slice(0, N);
        return P.build(r, { level, th, v, n, ask: ask.map(l => [l, n]), rows: ['blue flower', 'orange flower', 'purple flower', 'yellow flower'].slice(0, N), rule: ['flowers', { g }], say: `${cap(word(N))} flowers, measured every day. How tall are they next?`, trap: 'auto', needs: true, why: even ? 'All of them grow by one every day, and the tallest one is cut down to one.' : 'Each grows at its own pace, and every day the tallest one is cut down to one.', win: 'The tallest is cut, every day.' });
      }) },
    /* what a pot does that has less than its measure has to be seen before it is asked for. The first pot runs short only once: so it is empty when the question comes. The second one may start with some water. How much it gives at most is seen as well */
    { id: 'pots', lv: [10, 12], say: 'Nothing gets lost: what one pot gives, the next one gets, and no pot gives more than it has.',
      draw(r, level) {
        const short = r.chance(0.35); return until(300, (r, level) => {
        const q1 = r.range(3, 7), q2 = r.range(2, q1 + 1), A = r.range(10, level === 10 ? 24 : 38), B = r.chance(0.35) ? 0 : r.range(1, q2 + 5), p = { q1, q2 }; if (q1 === q2) return null; const n = r.range(4, level === 10 ? 6 : 7), v = play(R.pots(p)[0], [A, B, 0], n + 1); if (!v) return null; const [x, y] = v;
        if (!y.slice(0, n - 1).some(u => u >= q2) || x[n - 1] || y[n - 1] < 2 || y[n - 1] < q2 !== short || x.slice(0, n).filter(u => u > 0).length < 3) return null;
        return P.build(r, { level, th: ['pot1', 'pot2', 'pot3'], v, n, ask: [[0, n], [1, n], [2, n]], rows: ['first pot', 'second pot', 'third pot'], rule: ['pots', p], say: 'Three pots. Water runs from one to the next. How much is in them next?', trap: 'alone', needs: true, why: `Each step ${q1} run from the first pot to the second and ${q2} to the third, or what is left.`, win: 'Not a drop was lost.' });
        })(r, level);
      } },
    { id: 'beetles', lv: [11, 12], say: 'Each of them turns the other round, so none of them can be understood alone.',
      draw(r, level) {
        const N = level === 11 && r.chance(0.6) ? 2 : 3, kind = N === 2 ? r.pick(['now', 'later', 'free']) : 'now', t = r.int(2); return until(60, (r, level) => {
        const M = N === 2 ? r.range(6, 11) : level === 11 ? r.range(7, 9) : r.range(8, 15), rule = R.beetles({ M })[0], n = N === 2 ? r.range(Math.max(8, M), 12) : r.range(7, 9), x = r.sample(Array.from({ length: M }, (_, i) => i + 1), N).sort((a, b) => a - b); if (x.some((v, i) => i && (v - x[i - 1]) % 2 === 0)) return null;
        const d = x.map((v, i) => { const y = r.pick([1, -1]); return v + y < 1 || v + y > M ? -y : y; }), h = [x, x.map((v, i) => v + d[i])]; const apart = q => q.every((v, i) => !i || v > q[i - 1]); while (h.length < 60 && apart(h[h.length - 1])) h.push(rule.next(h, h.length)); if (!apart(h[h.length - 1])) h.pop();      // one that turns and meets the third at once: two of them would sit on one place, so it ends before that
        const pairs = i => { const l = []; for (let k = 0; k + 1 < N; k++) if (h[i][k + 1] - h[i][k] === 1 && h[i][k] > h[i - 1][k] && h[i][k + 1] < h[i - 1][k + 1]) l.push(k); return l; }, starts = [], free = kind === 'free', came = (j, k) => h[j][k] - h[j - 1][k];
        for (let i = 1; i + n + (N === 2 ? 1 : 0) < h.length; i++) { let was = 0; const e = i + n - 1; for (let k = i + 1; k < e; k++) was += pairs(k).length; if (was < N - 1) continue; if (kind === 'now' ? pairs(e).length : kind === 'later' ? !pairs(e).length && pairs(e + 1).length : !pairs(e).length && !pairs(e + 1).length && [0, 1].some(k => h[e][k] !== 1 && h[e][k] !== M && Array.from({ length: n - 2 }, (_, j) => i + 1 + j).some(j => h[j][k] === h[e][k] && came(j, k) === came(e, k) && pairs(j).length))) starts.push(i); } if (!starts.length) return null;
        const s = r.pick(starts), cut = h.slice(s, s + n + (N === 2 ? 2 : 1)), v = x.map((_, l) => cut.map(q => q[l])), one = N === 2 ? 'Two beetles' : 'Three beetles walk';
        return P.build(r, { level, th: ['beetle2', 'beetle1', 'beetle3'].slice(0, N), face: true, v, n, ask: x.map((_, l) => [l, n]).concat(N === 2 ? [[t, n + 1]] : []), veil: N === 2 ? [[1 - t, n + 1]] : undefined, habit: N === 2, rows: ['blue beetle', 'orange beetle', 'purple beetle'].slice(0, N), rule: ['beetles', { M }], say: `${one} on a stick with ${M} places. Where are they ${N === 2 ? 'the next two times' : 'next'}?`, trap: free ? 'same' : 'through', needs: true, why: 'They walk one place a step. They turn round at the ends of the stick, and when two of them meet.', win: free ? 'Nobody was there to turn it round.' : 'Two of them met and turned round.' });
        })(r, level);
      } },
    /* which of two equally good seats somebody takes is learned from the numbers alone: so it is asked for only if it has been seen twice, and mostly not at all */
    { id: 'guests', lv: [11, 12], say: 'The next seat depends on everybody who sits there already, not on the last one.',
      draw(r, level) {
        const clear = r.chance(0.65); return until(120, (r, level) => {
        const S = r.range(8, level === 11 ? 11 : 14), p = { S }, seat = (first, k) => { const h = [first]; while (h.length < k) h.push(farthest(h, S)); return h; }, one = r.pick([5, 6]), a = seat(r.range(1, S), one), m = level === 11 ? r.pick([1, 2, 2, 3]) : r.pick([2, 2, 3]), b = seat(r.range(1, S), m + 2); if (a[0] === b[0] || TR.same(a.slice(1, 4), b.slice(1, 4))) return null;
        const tied = (h, from, to) => h.filter((_, i) => i >= from && i < to && i && ties(h.slice(0, i), S).length > 1).length, asked = tied(b, m, m + 2); if (clear ? asked : !asked || tied(a, 1, one) + tied(b, 1, m) < 2) return null;
        return P.build(r, { level, th: 'guest', v: [a.concat(b)], n: one + m, cut: one, names: ['First evening', 'Second evening'], rule: ['guests', p], say: `Shy guests, and ${S} seats in a row. Where do the next two sit?`, trap: m < 2 ? 'last' : r.pick(['between', 'before']), needs: true, why: 'Everybody sits as far from all others as possible. If two seats are as good, it is the lower number.', win: 'As far from everybody as possible.' });
        })(r, level);
      } }
  ]);

  /** Two purses on two days. The first day shows how it ends. On the second one of doubled the turn comes at the first number that is asked for, or one step later. In purses three steps are asked for, one purse at a time, and the first turn
      comes at the first, the second or the third of them, or not yet (kind 0 to 3): so neither “back again” nor “on and on” is right more than one time in four. */
  function pair(r, level, id, p, kind) {
    const plain = id === 'purses', rule = R[id](p)[0], tie = v => v[0].some((x, c) => x === v[1][c] || x === 0 || v[1][c] === 0), rich = v => v[0].map((x, c) => x > v[1][c]), flips = l => l.slice(1).filter((x, i) => x !== l[i]).length, m = plain ? kind > 1 ? r.range(2, 3) : r.range(kind ? 2 : 3, 4) : kind === 'later' ? r.range(2, 4) : r.range(3, 4), more = plain ? 3 : 2;
    const run = (n, turn) => { if (!plain) { const T = r.range(9, 40), x = r.range(1, T - 1); return play(rule, [x, T - x], n); } const lead = 2 * p.k * (turn - 1) + r.range(1, 2 * p.k - 1), poor = r.range(1, 16), s = [poor + lead, poor]; return play(rule, r.chance(0.5) ? s : s.reverse(), n); };      // turn: the column in which the other one is the richer one for the first time
    const early = r.range(2, 3), a = run(plain ? r.range(Math.max(5, early + 2), 6) : 6, early), b = run(m + more, m - 1 + kind + (kind > 2 ? r.int(2) : 0)); if (!inside(a, 60) || !inside(b, 60) || tie(a) || tie(b) || a[0][0] + a[1][0] === b[0][0] + b[1][0]) return null; const A = rich(a), B = rich(b), now = B[m - 1] !== B[m - 2], next = B[m] !== B[m - 1]; if (flips(A) < 2 || (!plain && (now !== (kind === 'now') || (!now && next !== (kind === 'later')) || new Set(a[0]).size < 4))) return null;
    const cut = a[0].length, v = [0, 1].map(l => a[l].concat(b[l])), n = cut + m, w = plain ? r.int(2) : 0; if (plain && v[w][n] === v[1 - w][n + 1] && v[w][n] === v[w][n + 2]) return null;      // three times the same number
    return P.build(r, { level, th: ['purse', 'bag'], v, n, cut, names: ['Monday', 'Tuesday'], ask: plain ? [[w, n], [1 - w, n + 1], [w, n + 2]] : [[0, n], [1, n], [0, n + 1]], veil: plain ? [[1 - w, n], [w, n + 1], [1 - w, n + 2]] : [[1, n + 1]], rows: ['blue purse', 'orange purse'], rule: [id, p], say: `Two friends and their purses. How much is in them the next ${word(more)} times?`, trap: plain ? [r.pick(['back', 'on']), 'on', r.pick(['on', 'turns']), 'turns'][kind] : 'auto', habit: plain, needs: true,
      why: plain ? `The richer one always gives ${p.k} to the poorer one.` : 'The richer one always doubles what the poorer one has.', win: plain ? 'Kind, but it never comes to rest.' : 'And soon the other one is rich.' });
  }

  /** Every stretch of numbers without a certain digit in which the gap shows twice before it is asked for. In half of them the last four or five steps simply come again: those are dealt less often. */
  let windows = null;
  function scared(r, level) {
    if (!windows) { windows = { 6: [], 7: [], 8: [] }; for (let x = 0; x < 10; x++) for (let s = 1; s < 10; s++) for (const dir of [1, -1]) for (let o = 0; o < s; o++) { const base = []; for (let v = o; v < 100; v += s) if (lacks(v, x)) base.push(v); if (dir < 0) base.reverse(); for (const n of [7, 8, 9, 10]) for (let i = 0; i + n + 2 <= base.length; i++) { const w = base.slice(i, i + n + 2), st = stepsOf(w).map(abs), odd = st.map(d => d !== s), was = st.slice(0, n - 1).filter((d, k) => odd[k]), asked = odd.slice(n - 1); if (was.length < 2 || new Set(was).size < 2 || !st.includes(s) || !asked.includes(true) || Math.max(...w) < 20 || !odd.slice(n - 6, n - 1).includes(true)) continue; const again = [2, 3, 4, 5].some(p => st[n - 1] === st[n - 1 - p] && st[n] === st[n - p]); for (const l of dir < 0 ? s < 6 ? [7, 8] : [8] : s < 4 ? [6] : s < 6 ? [6, 7] : [7]) windows[l].push({ x, d: s * dir, w, n, again }); } } for (const l in windows) windows[l].fresh = windows[l].filter(q => !q.again); }
    const { x, d, w, n } = r.pick(r.chance(0.4) ? windows[level].fresh : windows[level]), v = w[n - 1];
    return P.build(r, { level, th: 'lift', v: [w], n, rule: ['scared', { x, d }], say: 'An old lift in a strange house. Where are its next two stops?', trap: [v + d, v + 2 * d], habit: 0.6, needs: true, why: `No floor has a ${x} in it. Somebody must be afraid of that number.`, win: `No ${x} in this house. Somebody is afraid of it.` });
  }

  /* ---------- fixed puzzles ---------- */
  P.controls = () => ({ ask: 'Every step is one higher. What are the next two numbers?', data: { th: ['walker'], v: [[1, 2, 3, 4, 5, null, null]], n: 5, ask: [[0, 5], [0, 6]], rule: ['steps', { s: [1] }], why: 'Every step is one higher than the last.', win: 'Up the stairs, one by one.' }, answer: [6, 7],
    guide: [{ say: 'Each step is one higher. Type the next number.', at: 'd6' }, { say: 'There is a second gap. Tap Next.', at: 'main' }, { say: 'What comes after 6?', at: 'd7' }, { say: 'Now tap Check.', at: 'main' }] });
  P.script.first_tune = () => ({ ask: 'A bird sings on and on. What is its 12th tone?', level: 4, data: { th: ['bird'], v: [[4, 7, 2, 4, 7, 2, 4, 7, null]], n: 8, ask: [[0, 8]], far: 12, rule: ['tune', { q: 0, p: 3 }], why: 'The same three again and again. Twelve tones are four rounds, so it is the last of a round.', win: 'Four rounds, and it is the last one.' }, answer: [2],
    guide: [{ say: 'Three tones go round: 4, 7, 2. Which one is the 12th? Type it.', at: 'd2' }, { say: 'Now tap Check.', at: 'main' }] });
  P.script.first_climb = P.script.first_tune; P.script.first_tune.once = 'far';
})();
