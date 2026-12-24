/* Ideas for Mixtures. Every idea is one thing to see; the numbers are drawn until each comparison that decides an end works by one plain step: the same water, the same scoops, more of one and less of the other,
   the jug made twice or three times, or held against one to one or one to two. No end is decided by less than one part in ten. Nothing needs a sum beyond that. */
(function () {
  'use strict';
  const TR = globalThis.TR, P = TR.places.mix, M = P.M, range = n => Array.from({ length: n }, (_, i) => i), sum = l => l.reduce((a, b) => a + b, 0), add2 = (...l) => [sum(l.map(p => p[0])), sum(l.map(p => p[1]))], v = p => p[0] / p[1];

  /* ---------- one plain step from a to b ---------- */
  const sure = (a, b) => a[0] >= b[0] && a[1] <= b[1] || a[0] <= b[0] && a[1] >= b[1];
  /** How two jugs can be told apart without a sum. Null if it takes more. */
  function plain(a, b) {
    if (a[1] === b[1]) return 'cells'; if (a[0] === b[0]) return 'dots'; if (sure(a, b)) return 'sure';
    for (const [p, q] of [[1, 1], [1, 2]]) { const x = a[0] * q - a[1] * p, y = b[0] * q - b[1] * p; if (x > 0 && y <= 0 || x <= 0 && y > 0 || x < 0 && y >= 0 || x >= 0 && y < 0) return p === q ? 'even' : 'half'; }
    for (const k of [2, 3]) for (const [x, y] of [[a, b], [b, a]]) if (sure([x[0] * k, x[1] * k], y)) return 'times'; return null;
  }
  const margin = (d, e) => { const s = range(d.t.length).map(i => v(M.all(d, i))).sort((a, b) => a - b), n = s.length; return Math.min((s[n - 1] - s[n - 2]) / s[n - 1], (s[1] - s[0]) / s[1]); };
  /** How far the ends stand out: far at the lowest height of an idea, one part in ten at the highest. */
  const near = (d, e, t, any) => { const m = margin(d, e); return m > 0.1 + 0.07 * (1 - t) - 1e-9 && (t < 1 || any || m < 0.27); }, ONE = ['scoops', 'few', 'dry', 'wet', 'full', 'small', 'gap', 'wide', 'lots', 'little'];
  /** Both ends can be told from everything else on the shelf in one plain step. A pot always lies between its own jugs. */
  const clear = (d, e) => e.every(i => range(d.t.length).every(j => j === i || plain(M.all(d, i), M.all(d, j)) || (d.t[j].p.length > 1 && inside(d, j, i)) || (d.t[i].p.length > 1 && inside(d, i, j))));
  const inside = (d, pot, i) => { const l = d.t[pot].p, x = d.t[i].p; return x.length === 1 && l.some(p => M.cmp(p, x[0]) === 0); };

  /* ---------- quick players: they go by one number ---------- */
  const by = (key, turn) => d => { const l = range(d.t.length).map(i => key(d, i)), a = l.indexOf(Math.max(...l)), b = l.indexOf(Math.min(...l)); return turn ? [b, a] : [a, b]; }, S = (d, i) => sum(d.t[i].p.map(p => p[0])), C = (d, i) => sum(d.t[i].p.map(p => p[1]));
  const Q = {
    scoops: by(S), few: by(S, true), dry: by((d, i) => -C(d, i)), wet: by(C), full: by((d, i) => S(d, i) + C(d, i)), small: by((d, i) => S(d, i) + C(d, i), true), gap: by((d, i) => S(d, i) - C(d, i)), wide: by((d, i) => C(d, i) - S(d, i)),
    lots: d => [Q.scoops(d)[0], Q.wet(d)[0]], little: d => [Q.dry(d)[0], Q.scoops(d)[1]],
    mean: by((d, i) => sum(d.t[i].p.map(v)) / d.t[i].p.length),      // a pot is half-way between its jugs
    jug: by((d, i) => v(d.t[i].p[0])),                                 // only the jug itself, not what it is poured into
    glasses: d => by((e, i) => S(e, i))(d)
  };

  /* ---------- dealing ---------- */
  /** o: make(r, lv, turned) → { t: things, dress?, line?, need?, base?, by?, ask? } or null · fixed: the order on the shelf tells the story · quick · why(d, e, n) with n(i) the name of a thing · clear: false = the idea itself is the plain step · law, turn, dress: list */
  function deal(o) {
    return (r, lv) => {
      const turned = !!o.turn && r.chance(o.turn), dress = r.pick(o.dress || ['syrup', 'syrup', 'paint']), want = o.want ? o.want(r) : null;
      for (let go = 0; go < (o.tries || 600); go++) {
        const x = o.make(r, lv, turned, dress, want); if (!x) continue; const d = Object.assign({ dress }, x), t = o.fixed ? x.t : r.shuffle(x.t); d.t = t.map(y => Array.isArray(y) ? { p: [y] } : y); delete d.ask; delete d.x;
        if (d.t.some(y => y.p.some(p => p.some(q => q < 1)) || !d.need && y.p.some(p => p[1] > 20 || p[0] > 12 || p[0] > 4 * p[1]))      /* a cup shows four dots at most */
          || new Set(d.t.map(y => JSON.stringify(y.p))).size < d.t.length) continue;
        const e = M.ends(d); if (!e || want && !TR.same(want, e) || !d.need && !near(d, e, o.at(lv), o.any) || lv > 3 && ONE.some(k => TR.same(Q[k](d), e)) && r.chance(0.9) || o.clear !== false && !clear(d, e) || o.check && !o.check(d, e, turned, x)) continue;
        const q = o.quick ? typeof o.quick === 'function' ? o.quick(d, turned, x) : Q[o.quick](d) : null, wrong = q && q[0] !== q[1] && !TR.same(q, e); if (o.quick && !wrong) continue;
        d.why = o.why(d, e, i => M.name(d, i), turned, x);
        const item = { ask: typeof x.ask === 'function' ? x.ask(P.DRESS[d.dress].up.toLowerCase(), P.DRESS[d.dress].down.toLowerCase()) : x.ask || P.DRESS[d.dress].ask, data: d, answer: e, trap: wrong ? { move: 'fits', answer: q } : null, d: d.need ? 0.5 : +TR.clamp(0.5 + (0.15 + 0.07 * (1 - o.at(lv)) - margin(d, e)) * 3, 0.15, 0.85).toFixed(3) }; if (o.law) item.law = Object.assign({ without: q.slice() }, turned ? { turned: true } : {}); return item;
      }
      return null;
    };
  }
  const add = (id, lv, say, o) => P.ideas.push(Object.assign({ id, lv, say, draw: deal(Object.assign(o, { at: l => lv[1] > lv[0] ? (l - lv[0]) / (lv[1] - lv[0]) : 0 })) }, o.law ? { law: o.law } : {}, o.held ? { held: true } : {}));
  const ALL = ['syrup', 'syrup', 'paint', 'juice', 'laps'], pick = (r, lo, hi, n) => r.sample(range(hi - lo + 1).map(i => lo + i), n).sort((a, b) => a - b), jug = (r, s, c) => [r.range(...s), r.range(...c)], D = d => P.DRESS[d.dress], two = p => p[0] * 2 === p[1], ratio = p => { const g = M.gcd(...p); return `${p[0] / g} ${''}in ${p[1] / g}`; };
  /** “3 in 5 is more than one scoop to two cups” */
  const half = (d, p, n) => `${n} is ${p[0] * 2 > p[1] ? 'above' : p[0] * 2 < p[1] ? 'below' : 'exactly'} one to two`;

  /* ---------- one jug against another ---------- */
  add('sameScoops', [3, 3], 'With the same scoops, less water is stronger. The fullest jug is the weakest.', {
    dress: ALL, make: (r, lv, t, dress) => { const s = r.range(2, 5), l = pick(r, 2, 13, 4), wet = dress === 'syrup' && r.chance(0.5); return Object.assign({ t: l.map((c, i) => ({ p: [[s, c]], note: wet ? ['as it was', 'water added', 'more water', 'even more'][i] : undefined })).map(x => x.note ? x : { p: x.p }) }, wet ? { line: 'The seller stretches the juice. Every time, water goes in.' } : {}); },
    quick: 'full', why: (d, e, n) => `All have ${d.t[0].p[0][0]} ${D(d).dot[1]}. The more ${D(d).cell[1]} they are spread over, the ${D(d).less}.`
  });
  add('sure', [3, 3], 'More scoops in less water is sure without any sum. A jug that only has more of everything is not.', {
    any: true, dress: ALL, make: r => { const s = pick(r, 2, 8, 4), c = pick(r, 3, 11, 4); return { t: [[s[3], c[0]], [s[0], c[3]], [s[1], c[1]], [s[2], c[2]]].map((p, i) => i < 2 || r.chance(0.5) ? p : [p[0], p[1]]) }; }, quick: 'full', check: (d, e) => e.every(i => range(4).every(j => sure(d.t[i].p[0], d.t[j].p[0]))),
    why: (d, e, n) => `${n(e[0])} has the most ${D(d).dot[1]} for the fewest ${D(d).cell[1]}, ${n(e[1])} the fewest for the most.`
  });
  add('double', [3, 4], 'The same recipe made twice, or half drunk, is no stronger and no weaker.', {
    dress: ['syrup'], make: (r, lv) => { const p = jug(r, [1, 4], [2, 6]), q = [p[0] * 2, p[1] * 2], drunk = r.chance(0.6); return Object.assign({ x: p, t: [{ p: [q], note: drunk ? 'full' : 'made twice' }, { p: [p], note: drunk ? 'half drunk' : 'made once' }, jug(r, [2, 6], [2, 9]), jug(r, [2, 6], [2, 9])] }, drunk ? { line: 'Two jugs of the same mix. Somebody drank half of one.' } : {}); },
    quick: 'scoops', check: (d, e, t, x) => !d.t[e[0]].note && !d.t[e[1]].note && M.gcd(...x.x) === 1, why: (d, e, n, t, x) => `${x.x[0]} in ${x.x[1]} is ${x.x[0] * 2} in ${x.x[1] * 2} again, only less of it. ${n(e[0])} is stronger than both, ${n(e[1])} weaker.`
  });
  const MANY = { id: 'many', holds: [1, 0, 0, 0], breaks: { 1: 'Nobody looks for trouble here, only for two ends.', 2: 'Nothing is rare here. Somebody poured all of it.', 3: 'Nothing is dangerous here. It is about mixing.' } };
  add('many', [3, 5], 'More scoops in far more water is weaker.', {
    law: MANY, turn: 0.33, make: (r, lv, t) => { const l = range(4).map(() => jug(r, [2, 8], [4, 18])), s = l.map(v), k = Q.scoops({ t: l.map(p => ({ p: [p] })) })[0]; return s[k] === Math[t ? 'max' : 'min'](...s) ? { t: l } : null; }, quick: (d, t) => { const q = Q.scoops(d); return t ? [range(4).filter(i => i !== q[0]).sort((a, b) => v(d.t[b].p[0]) - v(d.t[a].p[0]))[0], q[0]] : q; },
    check: (d, e, t) => { const q = Q.scoops(d), top = d.t[q[0]].p[0]; return (t ? q[0] === e[0] : q[0] === e[1]) && d.t.filter(x => x.p[0][0] === top[0]).length === 1; }, why: (d, e, n, t) => { const [a, b] = D(d).sign; return t ? `${n(e[0])} has the most ${a}, and for its ${b} it really is the most: ${half(d, d.t[e[0]].p[0], 'it')}.` : `${n(e[1])} has the most ${a}, but in far more ${b}. ${n(e[0])} has less ${a} in much less ${b}.`; }
  });
  add('half', [3, 5], 'Hold every jug against one scoop to two cups: twice the scoops against the cups.', {
    dress: ALL, make: r => { const h = pick(r, 3, 8, 2).map(k => [k, 2 * k]), a = r.range(2, 6), b = r.range(2, 7); return { t: [...h, [a, 2 * a - r.pick([1, 1, 2])], [b, 2 * b + r.pick([1, 1, 2])]] }; }, quick: 'scoops', check: (d, e) => d.t.every(x => x.p[0][1] > 1), why: (d, e, n) => `Twice the ${D(d).dot[1]} against the ${D(d).cell[1]}: ${n(e[0])} is above one to two, ${n(e[1])} below. The others are exactly on it.`
  });
  add('gap', [4, 6], 'The same gap weighs less in a big jug.', {
    clear: false, make: (r, lv) => { const g = r.pick(lv === 4 ? [2, 3] : [1, 2, 3]) * (r.chance(0.55) ? 1 : -1), c = pick(r, g > 0 ? 1 : 1 - g, g > 0 ? 9 : 12, 4); return { x: g, t: c.map(k => [k + g, k]) }; }, quick: (d, t, x) => Q[x.x > 0 ? 'scoops' : 'dry'](d),
    why: (d, e, n, t, x) => { const g = Math.abs(x.x), [a, b] = x.x > 0 ? [D(d).dot, D(d).cell] : [D(d).cell, D(d).dot]; return `Every jug has ${M.count(g, a)} more than ${b[1]}. In a small jug that is a lot, in a big one it is little.`; }
  });

  /* ---------- what goes in ---------- */
  add('oneMore', [5, 7], 'One scoop and one cup more pull a mix towards one to one: a weak one gets stronger, a strong one weaker.', {
    make: (r, lv, t, dress) => { const a = jug(r, [1, 4], [3, 9]), b = jug(r, [3, 9], [1, 5]), w = x => ({ p: [[x[0] + 1, x[1] + 1]], note: '+1 each' }), D = P.DRESS[dress]; return a[0] < a[1] && b[0] > b[1] ? { line: `Two jugs come again with one ${D.dot[0]} and one ${D.cell[0]} more.`, t: [a, w(a), b, w(b)], x: [a, b] } : null; },
    quick: 'scoops', check: (d, e) => !d.t[e[0]].note && !d.t[e[1]].note, clear: false, why: (d, e, n) => `One more of each pulls a mix towards one to one. The weak ${n(e[1])} gains by it, the strong ${n(e[0])} loses.`
  });
  const sumOf = x => add2(...x.p);
  add('pour', [5, 8], 'Two jugs poured together lie nearer to the bigger one.', {
    law: MANY, turn: 0.33, make: (r, lv, t) => { const a = jug(r, [1, 4], [1, 3]), b = jug(r, [1, 4], [6, 14]), c = jug(r, [2, 7], [4, 9]), z = jug(r, [1, 4], [4, 9]); if (t) { z[1] = c[1]; if (c[0] - z[0] < 3) return null; return { t: [{ p: [c, z] }, ...range(3).map(() => jug(r, [1, 6], [3, 12]))], x: [c, z] }; } return v(a) > 1.4 * v(b) ? { t: [{ p: [a, b] }, ...range(3).map(() => jug(r, [1, 6], [3, 12]))], x: [a, b] } : null; },
    quick: (d, t) => { const q = Q.mean(d); if (!t) return q; const l = range(4).filter(i => d.t[i].p.length < 2).sort((a, b) => v(sumOf(d.t[b])) - v(sumOf(d.t[a]))); return [l[0], q[1]]; }, check: (d, e, t) => { const p = d.t.findIndex(x => x.p.length > 1); return t ? e[0] === p : Q.mean(d)[0] === p && e[0] !== p; },
    why: (d, e, n, t, x) => { const p = add2(...x.x).join(' in '); return t ? `Both jugs of the pot are the same size, so it lies half-way between them: ${p}. That is the strongest here.` : `Together the pot is ${p}. The big weak jug counts for more than the small strong one.`; }
  });
  add('between', [6, 8], 'A pot lies between its two jugs. That needs no numbers at all.', {
    make: (r, lv) => { const a = jug(r, [3, 6], [3, 7]), b = jug(r, [1, 4], [5, 10]), z = r.chance(0.6) ? jug(r, [1, 4], [5, 12]) : jug(r, [2, 6], [2, 7]); return v(a) > 1.5 * v(b) ? { t: [a, b, { p: r.shuffle([a, b]) }, z], x: [a, b, z] } : null; }, quick: 'scoops', check: (d, e) => { const p = d.t.findIndex(x => x.p.length > 1); return !e.includes(p) && Q.scoops(d)[0] === p; },
    why: (d, e, n, t, x) => { const [a, b, z] = x.x, N = p => p.join(' in '), up = M.cmp(z, a) > 0, down = M.cmp(z, b) < 0; return `The pot holds ${N(a)} and ${N(b)}, so it lies between them. ${N(z)} is ${up ? `stronger than ${N(a)}` : down ? `weaker than ${N(b)}` : 'no end either'}.`; }
  });
  add('narrow', [6, 10], 'What runs out first decides how many glasses a store fills. More of the rest changes nothing.', {
    law: { id: 'narrow', holds: [1, 0, 0, 0], breaks: { 1: 'The smaller number isn’t always the one that is short.', 2: 'More of what is left over fills no glass.', 3: 'Nothing goes through here. Glasses are filled.' } }, turn: 0.33, dress: ['store'], clear: false,
    make: (r, lv, t) => { const need = r.pick(lv < 7 ? [[1, 2], [2, 1], [1, 3]] : lv < 9 ? [[2, 3], [3, 2], [1, 3], [1, 2]] : [[1, 2, 1], [2, 1, 1], [1, 2, 2], [2, 3, 1], [1, 3, 2]]), top = 5, short = r.int(need.length), full = r.sample(range(top).map(i => i + 1), 4).map(g => { const k = t ? short : r.int(need.length); return need.map((n, j) => j === k ? n * g + (n > 1 && r.chance(0.5) ? 1 : 0) : n * (g + r.range(1, 3)) + r.int(n)); }); return full.some(p => p.some(n => n > 12)) ? null : { need, t: full }; },
    quick: (d, t) => { const f = t ? x => Math.min(...x.p[0]) : x => sum(x.p[0]), l = d.t.map(f); return [l.indexOf(Math.max(...l)), l.indexOf(Math.min(...l))]; },
    check: (d, e, t) => { const lack = x => { const g = d.need.map((n, k) => Math.floor(x.p[0][k] / n)); return g.indexOf(Math.min(...g)); }, l = d.t.map(lack); return d.t.every(x => x.p[0].every(n => n > 0) && Math.max(...x.p[0].map((n, k) => Math.ceil(n / d.need[k]))) <= 11) && d.t.some((x, i) => x.p[0][l[i]] > Math.min(...x.p[0])) && (t ? new Set(l).size === 1 : new Set(l).size > 1); },
    why: (d, e, n) => { const w = ['scoops', 'cups', 'slices'], one = i => { const p = d.t[i].p[0], g = p.map((q, k) => Math.floor(q / d.need[k])), k = g.indexOf(Math.min(...g)); return `no more ${w[k]} after ${M.count(g[k], ['glass', 'glasses'])}`; }; return `${n(e[0])}: ${one(e[0])}. ${n(e[1])}: ${one(e[1])}.`; }
  });
  add('twice', [7, 9], 'Two jugs of the same strength poured together are no stronger.', {
    make: (r, lv) => { const p = jug(r, [1, 4], [2, 6]), k = lv > 8 ? r.pick([1, 2, 3]) : r.pick([1, 2]); return M.gcd(...p) > 1 ? null : { t: [{ p: r.shuffle([p.map(x => x * (lv > 7 ? 2 : 1)), p.map(x => x * k)]) }, ...range(3).map(() => jug(r, [1, 7], [2, 11]))], x: p }; }, quick: 'scoops',
    check: (d, e) => { const p = d.t.findIndex(x => x.p.length > 1), [a, b] = d.t[p].p; return !e.includes(p) && !TR.same(a, b) && Q.scoops(d)[0] === p; }, why: (d, e, n, t, x) => `Both jugs of the pot are ${x.x[0]} in ${x.x[1]}, so the pot is ${x.x[0]} in ${x.x[1]}. ${n(e[0])} is ${D(d).more}, ${n(e[1])} ${D(d).less}.`
  });
  add('portion', [8, 10], 'What you add is a mix, too. Stronger than the jug, and the jug gains. Weaker, and it loses. The same, and nothing happens.', {
    dress: ['syrup', 'paint'], clear: false, make: (r, lv) => {
      const g = jug(r, [1, 3], [1, 4]); if (M.gcd(...g) > 1) return null; const k = r.range(1, 3), a = g.map(x => x * k), up = lv < 9 ? [r.range(1, 2), r.range(1, 3)] : jug(r, [1, 4], [1, 4]), down = lv < 9 ? [1, r.range(1, 6)] : jug(r, [1, 3], [2, 7]), twin = lv < 9 ? 1 : r.pick([1, 2]), same = g.map(x => x * twin); if (v(up) < 1.2 * v(a) || v(down) > 0.85 * v(a) || TR.same(a, same) || [a, up, down, same].some(p => Math.max(...p) > 9)) return null;
      return { line: 'The same jug four times. Into three of them something goes.', x: [a, up, down], t: [{ p: [a], note: 'nothing' }, ...[up, down, same].map(q => ({ p: [a, q] }))] };
    },
    quick: (d, t, x) => [M.ends(d)[0], d.t.findIndex(y => y.p.length < 2)], check: (d, e) => e.every(i => d.t[i].p.length > 1), why: (d, e, n, t, x) => { const [a, u, w] = x.x.map(p => p.join(' in ')); return `${a} is in all four. ${u} is ${D(d).more} and lifts it, ${w} is ${D(d).less} and pulls it down.`; }
  });
  add('times', [9, 12], 'The strongest jug doesn’t make the strongest pot. Every pour moves the pot towards what goes in, from where it is by then.', {
    fixed: true, clear: false, tries: 3000, dress: ['syrup', 'paint'], want: r => { const i = r.pick([0, 1, 2, 2, 3, 3]); let j = i > 2 ? r.pick([0, 0, 0, 1]) : i > 1 ? r.pick([0, 1, 1, 3]) : r.int(4); while (j === i) j = r.int(4); return [i, j]; },
    make: (r, lv, t, dress, w) => { const l = [jug(r, [2, 5], [2, 6]), ...range(3).map(() => jug(r, [1, lv > 10 ? 5 : 4], [1, lv > 10 ? 8 : 6]))], q = [l[0]]; for (let i = 1; i < 4; i++) q.push([q[i - 1][0] + l[i][0], q[i - 1][1] + l[i][1]]); const s = q.map(v), up = [1, 2, 3].filter(i => s[i] > s[i - 1]).length; return lv > 9 && (!up || up > 2) || q[3][1] > 18 || q[3][0] > 14 || q.some(p => p[0] > 4 * p[1]) || s[w[0]] !== Math.max(...s) || s[w[1]] !== Math.min(...s) ? null : { flow: 1, line: 'From left to right the jugs go into the pot, one after the other.', ask: (a, b) => `When is the pot ${a}, when is it ${b}?`, x: [l, q], t: l.map((y, i) => ({ p: [y], note: ['the pot', 'then', 'then', 'at last'][i] })) }; },
    quick: 'jug', check: (d, e, t, x) => { const [l, q] = x.x, go = [1, 2, 3].map(i => M.cmp(l[i], q[i - 1])), one = (i, j) => { const [a, b] = i < j ? [i, j] : [j, i], g = go.slice(a, b); return g.every(s => s > 0) || g.every(s => s < 0) || plain(q[i], q[j]); }; return go.every(s => s) && e.every(i => range(4).every(j => j === i || one(i, j))); },
    why: (d, e, n, t, x) => { const [l, q] = x.x; return `Every pour moves the pot: ${[1, 2, 3].map(i => `${l[i].join(' in ')} makes it ${M.cmp(l[i], q[i - 1]) > 0 ? D(d).more : D(d).less}`).join(', ')}.`; }
  });
  add('dose', [8, 12], 'How much you pour in counts as well as how strong it is.', {
    dress: ['syrup', 'paint'], make: (r, lv) => { const g = r.pick([[1, 2], [1, 1], [1, 3], [2, 3]]), k = r.range(2, 4), base = g.map(x => x * k); const l = [jug(r, [1, 3], [1, 3]), jug(r, [3, 8], [3, 9]), jug(r, [1, 2], [2, 7]), jug(r, [1, 4], [6, 15])], b = v(base); return l.filter(p => v(p) > b).length !== 2 || l.some(p => v(p) === b) ? null : { base, ask: (a, b) => `Which jug makes the pot ${a}, which ${b}?`, t: l, x: base }; }, quick: 'jug',
    check: (d, e) => { const own = d.t.map(x => v(x.p[0])), b = v(d.base); return own.filter(x => x > b).length === 2 && own.filter(x => x < b).length === 2 && base(d) && Q.jug(d)[0] !== e[0] && own[Q.jug(d)[0]] > 1.1 * own[e[0]]; }, why: (d, e, n) => { const q = Q.jug(d), s = i => M.all(d, i).join(' in '); return `With ${n(e[0])} the pot becomes ${s(e[0])}. ${n(q[0])} is ${D(d).more}, but it is little: only ${s(q[0])}.`; }
  });
  const base = d => d.t.every(x => x.p[0][1] + d.base[1] <= 20 && x.p[0][0] + d.base[0] <= 14);
  add('turn', [9, 12], 'Jug by jug one pot wins, and poured together it loses, because its strong jug is small.', {
    law: MANY, turn: 0.33, tries: 1500, make: (r, lv, t) => { const [a, b, c, z] = r.pick(fours()[t ? 1 : 0]), P1 = v(add2(a, b)), P2 = v(add2(c, z)), lo = Math.min(P1, P2), hi = Math.max(P1, P2), mid = [jug(r, [1, 6], [3, 12]), jug(r, [1, 6], [3, 12])]; return mid.every(p => v(p) > 1.08 * lo && v(p) < 0.92 * hi) ? { t: [{ p: [a, b] }, { p: [c, z] }, ...mid], x: [a, b, c, z] } : null; },
    quick: (d, t, x) => { const [p, q] = pots(d, x); return t ? [q, p] : [p, q]; }, check: (d, e, t, x) => { const [p, q] = pots(d, x); return t ? e[0] === p && e[1] === q : e[0] === q && e[1] === p; },
    why: (d, e, n, t, x) => { const [p, q] = pots(d, x), s = i => M.all(d, i).join(' in '); return t ? `Jug by jug ${n(p)} wins, and together, too: it is ${s(p)}, the other one ${s(q)}.` : `Jug by jug ${n(p)} wins, but its strong jug is small. Together it is ${s(p)}, the other one ${s(q)}.`; }
  });
  /** Four jugs, two pots: a is stronger than c and b stronger than z, and a is the strong one of its pot. [the second pot is stronger all the same, the first one is]. Listed once. */
  let four = null; const fours = () => {
    if (four) return four; four = [[], []]; const all = (s, c) => s.flatMap(x => c.map(y => [x, y])), up = (n, m) => range(m - n + 1).map(i => n + i), cs = all(up(4, 10), up(6, 14)), zs = all([1, 2], up(4, 10));
    const strong = all(up(2, 6), up(2, 6)).flatMap(a => cs.filter(c => v(a) > 1.1 * v(c) && c[1] > 1.6 * a[1]).map(c => [a, c])), weak = all(up(1, 3), up(6, 16)).flatMap(b => zs.filter(z => v(b) >= 1.1 * v(z)).map(z => [b, z]));
    for (const [a, c] of strong) for (const [b, z] of weak) { if (v(a) <= 1.5 * v(b) || v(c) < 1.5 * v(z)) continue; const p = (a[0] + b[0]) * (c[1] + z[1]), q = (c[0] + z[0]) * (a[1] + b[1]); if (10 * q > 13 * p && z[1] < b[1]) four[0].push([a, b, c, z]); else if (10 * p > 13 * q) four[1].push([a, b, c, z]); }
    return four;
  };
  const pots = (d, x) => [0, 2].map(k => d.t.findIndex(y => y.p.length > 1 && TR.same(y.p[0], x.x[k])));
  add('added', [10, 12], 'A pot got stronger, so what went in was stronger than the pot. Nobody has to see that jug.', {
    clear: false, dress: ['syrup', 'paint'], make: (r, lv) => { const a = jug(r, [2, 5], [3, 8]), u = jug(r, [1, 5], [1, 6]), b = add2(a, u), o = jug(r, [1, 7], [2, 11]); return { line: 'A jug went into the pot. Nobody saw what was in it.', x: [a, u, b, o], t: [{ p: [a], note: 'pot before' }, { p: [b], note: 'pot after' }, { p: [u], veil: 1, note: 'that jug' }, o] }; },
    quick: (d, t, x) => { const l = range(4).filter(i => !d.t[i].veil).sort((i, j) => M.cmp(M.all(d, j), M.all(d, i))); return [l[0], l[2]]; },
    check: (d, e, t, x) => { const [a, u, b, o] = x.x, up = M.cmp(u, a) > 0, k = d.t.findIndex(y => y.veil), other = e[up ? 1 : 0]; return b[1] <= 14 && (up ? e[0] === k && M.cmp(o, b) <= 0 : e[1] === k && M.cmp(o, b) >= 0) && Math.abs(v(a) - v(b)) / v(a) > 0.1 && plain(o, a) && plain(o, b) && other !== k; },
    why: (d, e, n, t, x) => { const up = M.cmp(x.x[1], x.x[0]) > 0; const m = up ? D(d).more : D(d).less, w = P.DRESS[d.dress]; return `The pot got ${m}, so what went in was ${m} than the pot ever was. Nobody saw it, and it is the ${(up ? w.up : w.down).toLowerCase()}.`; }
  });

  /* ---------- held back for the measurement: three ways to be misled that no idea above uses ---------- */
  add('spoons', [5, 8], 'Count what a spoon holds, not how many spoons there are.', {
    held: true, dress: ['syrup'], make: (r, lv) => ({ line: 'A big scoop holds two small ones.', t: r.shuffle([1, 1, 0, 0]).map(b => Object.assign({ p: [jug(r, b ? [1, 5] : [2, 8], [2, 10])] }, b ? { big: 1 } : {})) }), quick: by((d, i) => v(d.t[i].p[0])), why: (d, e, n) => { const s = i => { const x = d.t[i]; return x.big ? `${n(i)} is ${x.p[0][0] * 2} small ones in ${x.p[0][1]}` : `${n(i)} stays as it is`; }; return `A big scoop counts double: ${s(e[0])}, ${s(e[1])}.`; }
  });
  add('asked', [5, 8], 'Three numbers on each jug, and the question is about two of them.', {
    held: true, dress: ['syrup'], clear: false, make: r => ({ by: 'coins', ask: 'Where do you get most syrup for a coin, where least?', t: range(4).map(() => ({ p: [jug(r, [2, 9], [2, 10])], coins: r.range(1, 5) })) }), quick: d => by((e, i) => v(e.t[i].p[0]))(d),
    check: (d, e) => e.every(i => range(4).every(j => j === i || plain(M.all(d, i), M.all(d, j)))) && new Set(d.t.map(x => x.coins)).size > 2, why: (d, e, n) => { const s = i => `${M.count(d.t[i].p[0][0], ['scoop', 'scoops'])} for ${M.count(d.t[i].coins, ['coin', 'coins'])}`; return `The water was never asked about. ${n(e[0])} gives ${s(e[0])}, ${n(e[1])} gives ${s(e[1])}.`; }
  });
  add('torn', [6, 9], 'A torn label hides a number. Take the best it could be and the worst: often both give the same answer.', {
    held: true, dress: ['syrup', 'paint'], make: (r, lv) => { const k = r.pick([1, 2, 2, 3]); return { x: k, t: [{ p: [jug(r, [3, 7], [4, 10])], torn: k }, ...range(3).map(() => jug(r, [1, 6], [2, 11]))] }; }, quick: d => { const q = Q.scoops(d); return q; },
    check: (d, e) => { const i = d.t.findIndex(x => x.torn), p = d.t[i].p[0], k = d.t[i].torn; return !e.includes(i) && Q.scoops(d)[0] === i && range(4).every(j => j === i || e.every(q => q === j || plain(M.all(d, q), M.all(d, j)))) && plain(M.all(d, e[0]), p) && plain(M.all(d, e[1]), [p[0], p[1] + k]); },
    why: (d, e, n) => { const x = d.t.find(y => y.torn), [s, c] = x.p[0]; return `At best it is ${s} in ${c}, ${D(d).less} than ${n(e[0])}. At worst ${s} in ${c + x.torn}, ${D(d).more} than ${n(e[1])}.`; }
  });
  P.ideas.sort((a, b) => a.lv[0] - b.lv[0] || a.lv[1] - b.lv[1]);

  /* ---------- guided puzzles: the screen first, then one new thing each ---------- */
  const guided = (d, why, steps, ask) => () => { const e = Object.assign({ dress: 'syrup' }, d, { t: d.t.map(x => Array.isArray(x) ? { p: [x] } : x), why }), a = M.ends(e); return { ask: ask || P.DRESS[e.dress].ask, data: e, answer: a, guide: [...steps.map((say, k) => ({ say, at: 't' + a[k] })), { say: 'Check pours all of them and puts the glasses in a row.', at: 'main' }] }; }, once = (name, f) => Object.assign(f, { once: name });
  P.controls = guided({ t: [[2, 4], [4, 4], [1, 4]] }, 'All have 4 cups of water. 4 scoops are the most, 1 scoop is the least.', ['A dot is a scoop of syrup, a square a cup of water. Tap the strongest first: 4 in 4.', 'Now the weakest: 1 in 4.']);
  const POT = once('pot', guided({ t: [[5, 2], { p: [[1, 3], [1, 3]] }, [1, 8]] }, 'The pot comes to 2 in 6. 5 in 2 has more syrup in less water, 1 in 8 less in more.', ['Two jugs over one line are poured together. The strongest is 5 in 2. Tap it.', 'The weakest is 1 in 8. Tap it.']));
  for (const id of ['pour', 'between', 'twice', 'turn']) P.script['first_' + id] = POT;
  P.script.first_dose = guided({ base: [2, 4], t: [[1, 6], [4, 1], [2, 4]] }, '4 in 1 brings most syrup and least water into the pot, 1 in 6 least syrup and most water.', ['Left is the pot. Each jug would go into it. 4 in 1 makes it strongest. Tap it.', '1 in 6 makes it weakest. Tap it.'], 'Which jug makes the pot strongest, which weakest?');
  P.script.first_narrow = guided({ dress: 'store', need: [1, 2], t: [[2, 4], [4, 8], [1, 2]] }, 'Every row is one glass: 4 and 8 have four of them, 1 and 2 have one.', ['A glass takes one dot and two squares: one row. Tap the store that fills most.', 'Now the one that fills fewest.']);
  P.script.first_spoons = guided({ line: 'A big scoop holds two small ones.', t: [{ p: [[3, 3]], big: 1 }, [2, 3], [1, 3]] }, '3 big scoops are 6 small ones. That is the most for 3 cups, 1 small scoop the least.', ['A big dot is a big scoop. It holds two small ones. Tap the strongest: 3 big ones in 3.', 'The weakest is 1 small scoop in 3. Tap it.']);
  P.script.first_asked = guided({ by: 'coins', t: [{ p: [[2, 4]], coins: 2 }, { p: [[6, 4]], coins: 2 }, { p: [[4, 4]], coins: 2 }] }, 'All cost 2 coins. 6 scoops are the most for that, 2 the least.', ['Every jug has a price. Most syrup for the coins: 6 scoops for 2 coins. Tap it.', 'Least syrup for the coins: 2 scoops for 2. Tap it.'], 'Where do you get most syrup for a coin, where least?');
  P.script.first_torn = guided({ t: [[3, 2], { p: [[2, 4]], torn: 2 }, [1, 8]] }, 'The torn one has 2 scoops in 4 to 6 cups. 3 in 2 is stronger, 1 in 8 weaker, whatever the number is.', ['A torn label: 4 to 6 cups. The strongest is 3 in 2, whatever it says. Tap it.', 'The weakest is 1 in 8. Tap it.']);

  /* ---------- Show me ---------- */
  const fit = (at, ...l) => { const say = l.find(x => x && x.split(/\s+/).length <= 16); return say ? { at, say } : null; }, cells = d => D(d).cell[1], dots = d => D(d).dot[1];
  TR.helps.mix = {
    ask: 'fits', kind: 'How much is it for one cup? Not how much there is in all.', kinds: {},
    /** One finger on what the quick player takes for the strongest (or the weakest), and what is there to be seen. */
    where(it) {
      const d = it.data, a = it.trap ? it.trap.answer : [it.answer[1], it.answer[0]], i = a[0] !== it.answer[0] ? a[0] : a[1], x = d.t[i], [s, c] = x.veil ? [0, 0] : x.p[0], at = 't' + i, k = d.t.findIndex(y => y.veil);
      if (d.need) { const g = d.need.map((n, j) => Math.floor(x.p[0][j] / n)); return fit(at, `Every full row here is enough for one glass. Which pile gives out first?`); }
      if (k >= 0) { const j = d.t.findIndex(y => y.note === 'pot after'); return fit('t' + j, `Look at the pot before and after. Did it get ${D(d).more} or ${D(d).less}?`); }
      if (d.flow) return fit('t' + Math.max(1, i), `Is this jug ${D(d).more} or ${D(d).less} than the pot is by then?`);
      if (d.by) return fit(at, `The question is about ${dots(d)} and coins. How much does one coin buy here?`); if (x.big) return fit(at, `${M.count(s, ['big scoop', 'big scoops'])} here. How many small ones is that?`); if (x.torn) return fit(at, `The number is torn. What if it is ${c}? And what if it is ${c + x.torn}?`);
      if (d.base) return fit(at, `Pour this one in: ${s} and ${d.base[0]} ${dots(d)}, ${c} and ${d.base[1]} ${cells(d)}. What does that make?`);
      if (x.p.length > 1) return fit(at, `These two are poured together. Which of them counts for more?`);
      return s <= c ? fit(at, `${s} of ${c} ${cells(d)} have a dot here. Is that more than half of them?`) : fit(at, `Every square has a dot here, and ${s - c} ${s - c === 1 ? 'is' : 'are'} left over. Is that much for ${c}?`);
    },
    decided(it) { if (!it.trap) return null; const a = it.trap.answer, k = a[0] !== it.answer[0] ? 0 : 1; return fit('t' + it.answer[k], P.run(it, a, P.fill(it, a)).say); }
  };
})();
