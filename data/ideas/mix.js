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
    glasses: d => by((e, i) => S(e, i))(d),
    plain: d => { const l = range(d.t.length).filter(i => d.t[i].p.length < 2 && !d.t[i].veil && !d.t[i].torn && !d.t[i].note); if (l.length < 2) return null; const o = l.slice().sort((i, j) => M.cmp(M.all(d, j), M.all(d, i))); return [o[0], o[o.length - 1]]; }      // whatever has a word or a line under it is no end
  };
  /* One number, and equal ones settled by the other: the habits that a puzzle should not reward. */
  const rk = (d, f, tie) => range(d.t.length).reduce((b, i) => { const x = f(d, i), y = f(d, b); return x > y || x === y && tie(d, i) > tie(d, b) ? i : b; }, 0), neg = f => (d, i) => -f(d, i), E = (d, i) => sum(d.t[i].p.map(p => Math.max(0, p[1] - p[0]))), TALL = (d, i) => Math.max(...d.t[i].p.map(p => p[1])), LESS = (d, i) => S(d, i) - C(d, i);
  const PILES = [(d, i) => sum(d.t[i].p[0]), S, C, (d, i) => S(d, i) * C(d, i)].map(f => d => [rk(d, f, () => 0), rk(d, neg(f), () => 0)]);
  const LAZY = [d => [rk(d, S, neg(C)), rk(d, neg(S), C)], d => [rk(d, neg(C), S), rk(d, C, neg(S))], d => [rk(d, neg(E), S), rk(d, E, neg(S))], d => [rk(d, S, neg(C)), rk(d, E, neg(S))], d => [rk(d, neg(TALL), S), rk(d, TALL, neg(S))], d => [rk(d, LESS, S), rk(d, neg(LESS), neg(S))], d => { const k = d.t.findIndex(x => x.p.length > 1 || x.veil || x.torn); return k < 0 ? [0, 0] : [k, rk(d, E, neg(S))]; }];

  /** Does a rule that goes by one number tell the ends? Among equal ones it takes any, so the shelf is mixed first: no place on it gains by the filter. */
  const lazy = (r, d, e, free) => { const m = r.shuffle(range(d.t.length)), q = Object.assign({}, d, { t: m.map(i => d.t[i]) }), hit = a => m[a[0]] === e[0] && m[a[1]] === e[1]; return ONE.some(k => hit(Q[k](q))) || !free && LAZY.some(f => hit(f(q))); };

  /* ---------- dealing ---------- */
  /** o: make(r, lv, turned) → { t: things, dress?, line?, need?, base?, by?, ask? } or null · fixed: the order on the shelf tells the story · quick · why(d, e, n) with n(i) the name of a thing · clear: false = the idea itself is the plain step · law, turn, dress: list */
  function deal(o) {
    return (r, lv) => {
      const turned = !!o.turn && r.chance(o.turn), form = o.forms ? r.pick(o.forms) : '', dress = r.pick(o.dress || ['syrup', 'syrup', 'paint']), want = o.want ? o.want(r) : null;
      for (let go = 0; go < (o.tries || 4000); go++) {
        const x = o.make(r, lv, turned, dress, want, form); if (!x) continue; x.form = form; const d = Object.assign({ dress }, x), t = o.fixed ? x.t : r.shuffle(x.t); d.t = t.map(y => Array.isArray(y) ? { p: [y] } : y); delete d.ask; delete d.x; delete d.form;
        if (d.t.some(y => y.p.some(p => p.some(q => q < 1)) || !d.need && y.p.some(p => p[1] > 20 || p[0] > 12 || p[0] > 4 * p[1]))      /* a cup shows four dots at most */
          || new Set(d.t.map(y => JSON.stringify(y.p))).size < d.t.length) continue;
        const e = M.ends(d); if (!e || want && !TR.same(want, e) || !d.need && !near(d, e, o.at(lv), o.any) || lv > 3 && !d.need && lazy(r, d, e, o.free) && r.chance(0.997) || d.need && PILES.some(f => TR.same(f(d), e)) && r.chance(0.985) || (typeof o.clear === 'function' ? o.clear(form) : o.clear !== false) && !clear(d, e) || o.check && !o.check(d, e, turned, x)) continue;
        const bad = q => q && q[0] !== q[1] && !TR.same(q, e), told = o.quick ? typeof o.quick === 'function' ? o.quick(d, turned, x) : o.quick : null, q = Array.isArray(told) && typeof told[0] === 'string' ? told.map(k => Q[k](d)).find(bad) : typeof told === 'string' ? Q[told](d) : told, wrong = bad(q); if (o.quick && !wrong) continue;
        d.why = o.why(d, e, i => M.name(d, i), turned, x);
        const item = { ask: typeof x.ask === 'function' ? x.ask(P.DRESS[d.dress].up.toLowerCase(), P.DRESS[d.dress].down.toLowerCase()) : x.ask || P.DRESS[d.dress].ask, data: d, answer: e, trap: wrong ? { move: 'fits', answer: q } : null, d: d.need ? 0.5 : +TR.clamp(0.5 + (0.15 + 0.07 * (1 - o.at(lv)) - margin(d, e)) * 3, 0.15, 0.85).toFixed(3) }; if (o.law) item.law = Object.assign({ without: q.slice() }, turned ? { turned: true } : {}); return item;
      }
      return null;
    };
  }
  const add = (id, lv, say, o) => P.ideas.push(Object.assign({ id, lv, say, draw: deal(Object.assign(o, { at: l => lv[1] > lv[0] ? (l - lv[0]) / (lv[1] - lv[0]) : 0 })) }, o.law ? { law: o.law } : {}, o.held ? { held: true } : {}, o.most ? { most: o.most } : {}));
  const ALL = ['syrup', 'syrup', 'paint', 'juice', 'laps'], pick = (r, lo, hi, n) => r.sample(range(hi - lo + 1).map(i => lo + i), n).sort((a, b) => a - b), jug = (r, s, c) => [r.range(...s), r.range(...c)], D = d => P.DRESS[d.dress], two = p => p[0] * 2 === p[1], ratio = p => { const g = M.gcd(...p); return `${p[0] / g} ${''}in ${p[1] / g}`; };
  const N = p => p.join(' in '), UP = d => D(d).up.toLowerCase(), DOWN = d => D(d).down.toLowerCase(), potOf = d => d.t.findIndex(x => x.p.length > 1), end = (d, e, i) => e[0] === i ? UP(d) : DOWN(d);

  /* ---------- one jug against another ---------- */
  /* Dots against squares: one thought. Each of these comes twice at most; “the same scoops in less water” and “more scoops in less water” were taken out, because the first puzzles show them. */
  add('double', [3, 4], 'The same recipe made twice, or half drunk, is no stronger and no weaker.', {
    most: 2, forms: ['both', 'left', 'left'], dress: ['syrup'], make: (r, lv, t, dress, w, form) => {
      const p = jug(r, [1, 4], [2, 6]), q = [p[0] * 2, p[1] * 2], drunk = r.chance(0.6), o = () => jug(r, [1, 7], [2, 10]); if (M.gcd(...p) > 1) return null; if (form === 'left') return { x: p, line: 'Somebody drank half of one jug.', t: [{ p: [p], note: 'half drunk' }, o(), o(), o()] };
      return Object.assign({ x: p, t: [{ p: [q], note: drunk ? 'full' : 'made twice' }, { p: [p], note: drunk ? 'half drunk' : 'made once' }, o(), o()] }, drunk ? { line: 'Two jugs of the same mix. Somebody drank half of one.' } : {});
    },
    quick: ['scoops', 'plain', 'full'], check: (d, e, t, x) => x.form === 'left' ? e.some(i => d.t[i].note) : e.every(i => !d.t[i].note),
    why: (d, e, n, t, x) => x.form === 'left' ? `What is left in the jug is as strong as before. ${n(e[0])} is the ${UP(d)}, ${n(e[1])} the ${DOWN(d)}.` : `${N(x.x)} is ${N(x.x.map(q => q * 2))} again, only less of it. ${n(e[0])} is stronger than both, ${n(e[1])} weaker.`
  });
  const MANY = { id: 'many', holds: [1, 0, 0, 0], breaks: { 1: 'Nobody looks for trouble here, only for two ends.', 2: 'Nothing is rare here. Somebody poured all of it.', 3: 'Nothing is dangerous here. It is about mixing.' } };
  add('many', [3, 5], 'More scoops in far more water is weaker.', {
    most: 2, law: MANY, turn: 0.33, make: (r, lv, t) => { const l = r.chance(0.9) ? t ? [jug(r, [7, 9], [4, 9]), jug(r, [1, 2], [5, 8]), jug(r, [4, 7], [10, 16]), jug(r, [2, 6], [3, 9])] : [jug(r, [7, 9], [14, 18]), jug(r, [3, 6], [2, 4]), jug(r, [5, 8], [4, 7]), jug(r, [1, 3], [1, 4])] : range(4).map(() => jug(r, [1, 9], [1, 18])), s = l.map(v), k = Q.scoops({ t: l.map(p => ({ p: [p] })) })[0]; return s[k] === Math[t ? 'max' : 'min'](...s) ? { t: l } : null; }, quick: (d, t) => { const q = Q.scoops(d); return t ? [range(4).filter(i => i !== q[0]).sort((a, b) => v(d.t[b].p[0]) - v(d.t[a].p[0]))[0], q[0]] : q; },
    check: (d, e, t) => { const q = Q.scoops(d), top = d.t[q[0]].p[0]; return (t ? q[0] === e[0] : q[0] === e[1]) && d.t.filter(x => x.p[0][0] === top[0]).length === 1; }, why: (d, e, n, t) => { const [a, b] = D(d).sign, next = range(4).filter(i => i !== e[0]).sort((i, j) => M.cmp(M.all(d, j), M.all(d, i)))[0]; return t ? `${n(e[0])} has the most ${a}, and for its ${b} it has the most, too. Next comes ${n(next)}.` : `${n(e[1])} has the most ${a}, but in far more ${b}. ${n(e[0])} has less ${a} in much less ${b}.`; }
  });
  add('half', [3, 5], 'Hold every jug against one scoop to two cups: twice the scoops against the cups.', {
    most: 2, dress: ALL, make: r => { const h = pick(r, 3, 8, 2).map(k => [k, 2 * k]), a = r.range(2, 6), b = r.range(2, 7); return { t: [...h, [a, 2 * a - r.pick([1, 1, 2])], [b, 2 * b + r.pick([1, 1, 2])]] }; }, quick: 'scoops', check: (d, e) => d.t.every(x => x.p[0][1] > 1), why: (d, e, n) => `Twice the ${D(d).dot[1]} against the ${D(d).cell[1]}: ${n(e[0])} is above one to two, ${n(e[1])} below. The others are exactly on it.`
  });
  add('gap', [4, 6], 'The same gap weighs less in a big jug.', {
    most: 2, forms: ['all', 'off', 'off'], clear: false, make: (r, lv, t, dress, w, form) => {
      const g = r.pick(lv === 4 ? [2, 3] : [1, 2, 3]) * (r.chance(0.55) ? 1 : -1), c = pick(r, g > 0 ? 1 : 1 - g, g > 0 ? 9 : 12, form === 'off' ? 3 : 4), l = c.map(k => [k + g, k]); if (form === 'off') { const o = jug(r, [1, 10], [1, 12]); if (o[0] - o[1] === g) return null; l.push(o); } return { x: [g, form === 'off' ? l[3] : null], t: l };
    },
    quick: (d, t, x) => x.form === 'off' ? ['scoops', 'dry', 'lots'] : [x.x[0] > 0 ? 'scoops' : 'dry'], check: (d, e, t, x) => { if (x.form !== 'off') return true; const k = d.t.findIndex(y => TR.same(y.p[0], x.x[1])), z = e.find(i => i !== k); return e.includes(k) && range(4).every(j => j === k || plain(M.all(d, k), M.all(d, j))) && z !== undefined; },
    why: (d, e, n, t, x) => { const g = Math.abs(x.x[0]), [a, b] = x.x[0] > 0 ? [D(d).dot, D(d).cell] : [D(d).cell, D(d).dot]; if (x.form !== 'off') return `Every jug has ${M.count(g, a)} more than ${b[1]}. In a small jug that is a lot, in a big one it is little.`; const k = d.t.findIndex(y => TR.same(y.p[0], x.x[1])); return `Three have ${M.count(g, a)} more than ${b[1]}: the smaller, the ${x.x[0] > 0 ? D(d).more : D(d).less}. ${n(k)} is the ${end(d, e, k)} of all.`; }
  });

  /* ---------- what goes in ---------- */
  add('oneMore', [5, 7], 'One scoop and one cup more pull a mix towards one to one: a weak one gets stronger, a strong one weaker.', {
    forms: ['all', 'gone', 'gone'], make: (r, lv, t, dress, w, form) => {
      const a = jug(r, [1, 7], [3, 11]), b = jug(r, [3, 9], [1, 8]), more = x => ({ p: [[x[0] + 1, x[1] + 1]], note: '+1 each' }), D = P.DRESS[dress], one = `one ${D.dot[0]} and one ${D.cell[0]}`; if (a[0] >= a[1] || b[0] <= b[1]) return null;
      if (form === 'all') return { line: `Two jugs come again with ${one} more.`, t: [a, more(a), b, more(b)], x: [a, b] }; const low = r.chance(0.5), o = jug(r, [1, 8], [2, 10]); return { line: `Two of these jugs got ${one} more.`, t: [more(a), more(b), low ? b : a, o], x: [low ? a : b, low] };
    },
    quick: ['scoops', 'plain', 'full'], check: (d, e, t, x) => x.form === 'all' ? e.every(i => !d.t[i].note) : TR.same(d.t[e[x.x[1] ? 1 : 0]].p[0], x.x[0].map(q => q + 1)), clear: form => form === 'gone',
    why: (d, e, n, t, x) => x.form === 'all' ? `One more of each pulls a mix towards one to one. The ${D(d).lo} ${n(e[1])} gains by it, the ${D(d).hi} ${n(e[0])} loses.` : `${N(x.x[0].map(q => q + 1))} was ${N(x.x[0])}. One more of each pulls it towards one to one, but it stays the ${x.x[1] ? DOWN(d) : UP(d)}.`
  });
  const sumOf = x => add2(...x.p);
  add('pour', [5, 8], 'Two jugs poured together lie nearer to the bigger one.', {
    law: MANY, turn: 0.33, forms: ['mid', 'low', 'low', 'low'], make: (r, lv, t, dress, w, form) => { const a = jug(r, [1, 5], [1, 4]), b = jug(r, [1, 5], [5, 14]), c = jug(r, [2, 8], [3, 9]), z = jug(r, [1, 5], [3, 9]), o = () => jug(r, [1, 9], [2, 14]); if (t) { z[1] = c[1]; if (c[0] - z[0] < 3) return null; return { t: [{ p: [c, z] }, o(), o(), o()], x: [c, z] }; } if (v(a) <= 1.4 * v(b)) return null; const pot = v(add2(a, b)), top = (v(a) + v(b)) / 2, l = []; for (let n = 0; n < 60 && l.length < 3; n++) { const q = o(); if (v(q) < top && (form !== 'low' || v(q) > 1.1 * pot)) l.push(q); } return l.length < 3 ? null : { t: [{ p: [a, b] }, ...l], x: [a, b] }; },
    quick: (d, t) => { const q = Q.mean(d); if (!t) return q; const l = range(4).filter(i => d.t[i].p.length < 2).sort((a, b) => v(sumOf(d.t[b])) - v(sumOf(d.t[a]))); return [l[0], q[1]]; }, check: (d, e, t, x) => { const p = potOf(d); return t ? e[0] === p : Q.mean(d)[0] === p && e[0] !== p && (e[1] === p) === (x.form === 'low'); },
    why: (d, e, n, t, x) => { const p = N(add2(...x.x)), { hi, lo } = D(d); return t ? `Both jugs of the pot are the same size, so it lies half-way between them: ${p}. That is the ${UP(d)} here.` : `Together the pot is ${p}. The big ${lo} jug counts for more than the small ${hi} one.`; }
  });
  add('between', [6, 8], 'A pot lies between its two jugs. That needs no numbers at all.', {
    forms: ['mid', 'top', 'top', 'low', 'low'], make: (r, lv, t, dress, w, form) => {
      const a = jug(r, [3, 6], [3, 7]), b = jug(r, [1, 4], [5, 10]), z = r.chance(0.6) ? jug(r, [1, 4], [5, 12]) : jug(r, [2, 6], [2, 7]), pot = { p: r.shuffle([a, b]) }; if (v(a) <= 1.5 * v(b)) return null; if (form === 'mid') return { t: [a, b, pot, z], x: [a, b, z] };
      const o = jug(r, [1, 7], [2, 11]); return { t: [form === 'top' ? b : a, pot, z, o], x: form === 'top' ? [a, b] : [b, a] };
    },
    quick: (d, t, x) => x.form === 'mid' ? 'scoops' : ['plain', 'scoops'], check: (d, e, t, x) => { const p = potOf(d); return x.form === 'mid' ? !e.includes(p) && Q.scoops(d)[0] === p : e[x.form === 'top' ? 0 : 1] === p; },
    why: (d, e, n, t, x) => { const [a, b, z] = x.x, m = D(d); if (x.form !== 'mid') { const up = x.form === 'top'; return `The pot holds more than ${N(b)}: ${N(a)} makes it ${up ? m.more : m.less}. Together ${N(add2(a, b))} is the ${up ? UP(d) : DOWN(d)} here.`; } const up = M.cmp(z, a) > 0, down = M.cmp(z, b) < 0; return `The pot holds ${N(a)} and ${N(b)}, so it lies between them. ${N(z)} is ${up ? `${m.more} than ${N(a)}` : down ? `${m.less} than ${N(b)}` : 'no end either'}.`; }
  });
  add('narrow', [6, 8], 'What runs out first decides how many glasses a store fills. More of the rest changes nothing.', {
    law: { id: 'narrow', holds: [1, 0, 0, 0], breaks: { 1: 'The smaller number isn’t always the one that is short.', 2: 'More of what is left over fills no glass.', 3: 'Nothing goes through here. Glasses are filled.' } }, turn: 0.33, dress: ['store'], clear: false,
    make: (r, lv, t) => { const need = r.pick(lv < 7 ? [[1, 2], [2, 1], [1, 3]] : lv < 8 ? [[2, 3], [3, 2], [1, 3], [1, 2]] : [[2, 3], [3, 2], [1, 2, 1], [2, 1, 1], [1, 2, 2]]), top = 5, short = r.int(need.length), full = r.sample(range(top).map(i => i + 1), 4).map(g => { const k = t ? short : r.int(need.length); return need.map((n, j) => j === k ? n * g + (n > 1 && r.chance(0.5) ? 1 : 0) : n * (g + r.range(1, 3)) + r.int(n)); }); return full.some(p => p.some(n => n > 12)) ? null : { need, t: full }; },
    quick: (d, t) => { const f = t ? x => Math.min(...x.p[0]) : x => sum(x.p[0]), l = d.t.map(f); return [l.indexOf(Math.max(...l)), l.indexOf(Math.min(...l))]; },
    check: (d, e, t) => { const lack = x => { const g = d.need.map((n, k) => Math.floor(x.p[0][k] / n)); return g.indexOf(Math.min(...g)); }, l = d.t.map(lack); return d.t.every(x => x.p[0].every(n => n > 0) && Math.max(...x.p[0].map((n, k) => Math.ceil(n / d.need[k]))) <= 11) && d.t.some((x, i) => x.p[0][l[i]] > Math.min(...x.p[0])) && (t ? new Set(l).size === 1 : new Set(l).size > 1); },
    why: (d, e, n) => { const w = ['scoops', 'cups', 'slices'], one = i => { const p = d.t[i].p[0], g = p.map((q, k) => Math.floor(q / d.need[k])), k = g.indexOf(Math.min(...g)); return `not enough ${w[k]} for glass number ${g[k] + 1}`; }; return `${n(e[0])}: ${one(e[0])}. ${n(e[1])}: ${one(e[1])}.`; }
  });
  add('twice', [7, 9], 'Two jugs of the same strength poured together are no stronger.', {
    forms: ['mid', 'top', 'top', 'low', 'low'], make: (r, lv) => { const p = jug(r, [1, 4], [2, 6]), k = lv > 8 ? r.pick([1, 2, 3]) : r.pick([1, 2]); return M.gcd(...p) > 1 ? null : { t: [{ p: r.shuffle([p.map(x => x * (lv > 7 ? 2 : 1)), p.map(x => x * k)]) }, ...range(3).map(() => jug(r, [1, 9], [1, 14]))], x: p }; }, quick: (d, t, x) => x.form === 'mid' ? 'scoops' : ['plain', 'scoops', 'full'],
    check: (d, e, t, x) => { const p = potOf(d), [a, b] = d.t[p].p; return !TR.same(a, b) && (x.form === 'mid' ? !e.includes(p) && Q.scoops(d)[0] === p : e[x.form === 'top' ? 0 : 1] === p); },
    why: (d, e, n, t, x) => { const m = D(d), h = `Both jugs of the pot are ${N(x.x)}, so it is ${N(x.x)}`; return x.form === 'mid' ? `${h}. ${n(e[0])} is ${m.more}, ${n(e[1])} ${m.less}.` : x.form === 'top' ? `${h}: the ${UP(d)} here. ${n(e[1])} is ${DOWN(d)}.` : `${h}: the ${DOWN(d)} here. ${n(e[0])} is ${UP(d)}.`; }
  });
  add('portion', [8, 10], 'What you add is a mix, too: stronger than the jug lifts it, weaker pulls it down. And a little of it does little.', {
    /* free of the filter: all four begin with the same jug, so most dots and most empty squares nearly always tell the ends. No filter helps; only another shelf would. */
    free: true, dress: ['syrup', 'paint'], forms: ['mix', 'much', 'much'], clear: false, make: (r, lv, t, dress, w, form) => {
      const g = jug(r, [1, 3], [1, 4]); if (M.gcd(...g) > 1) return null; const k = r.range(1, 3), a = g.map(x => x * k), up = lv < 9 ? [r.range(1, 2), r.range(1, 3)] : jug(r, [1, 4], [1, 4]), down = lv < 9 ? [1, r.range(1, 6)] : jug(r, [1, 3], [2, 7]), line = 'The same jug four times. Into three of them something goes.', small = l => l.every(p => Math.max(...p) <= 9), things = l => [{ p: [a], note: 'nothing' }, ...l.map(q => ({ p: [a, q] }))];
      if (form === 'mix') { const twin = lv < 9 ? 1 : r.pick([1, 2]), same = g.map(x => x * twin); return v(up) < 1.2 * v(a) || v(down) > 0.85 * v(a) || TR.same(a, same) || !small([a, up, down, same]) ? null : { line, x: [a, up, down], t: things([up, down, same]) }; }
      const lift = r.chance(0.5), S = lift ? 1 : -1; let little, much, o, fits = false;      // the stronger jug is the smaller one, and the bigger one moves the pot further
      for (let n = 0; n < 60 && !fits; n++) { little = lift ? jug(r, [1, 4], [1, 3]) : jug(r, [1, 2], [2, 7]); much = lift ? jug(r, [2, 9], [2, 9]) : jug(r, [1, 6], [4, 9]); o = jug(r, [1, 9], [1, 9]); fits = small([a, little, much, o]) && S * M.cmp(little, much) > 0 && S * M.cmp(much, a) > 0 && S * M.cmp(o, a) < 0 && little[1] < much[1] && S * M.cmp(add2(a, much), add2(a, little)) > 0 && !!plain(add2(a, little), add2(a, much)); }
      if (!fits) return null;
      return { line, x: [a, little, much, lift], t: things([little, much, o]) };
    },
    quick: (d, t, x) => { if (x.form === 'mix') return [M.ends(d)[0], d.t.findIndex(y => y.p.length < 2)]; const f = by((e, i) => v(e.t[i].p[e.t[i].p.length - 1])); return f(d); },
    check: (d, e, t, x) => x.form === 'mix' ? e.every(i => d.t[i].p.length > 1) : TR.same(d.t[e[x.x[3] ? 0 : 1]].p[1], x.x[2]) && plain(add2(x.x[0], x.x[1]), add2(x.x[0], x.x[2])),
    why: (d, e, n, t, x) => { const m = D(d); if (x.form === 'mix') { const [a, u, w] = x.x.map(N); return `${a} is in all four. ${u} is ${m.more} and lifts it, ${w} is ${m.less} and pulls it down.`; } const [a, l, b, up] = x.x; return `${N(l)} is ${up ? m.more : m.less}, but little: the jug becomes ${N(add2(a, l))}. With ${N(b)} it becomes ${N(add2(a, b))}.`; }
  });
  add('times', [9, 12], 'The strongest jug doesn’t make the strongest pot. Every pour moves the pot towards what goes in, from where it is by then.', {
    fixed: true, clear: false, dress: ['syrup', 'paint'], want: r => { const i = r.pick([0, 1, 2, 2, 3, 3]); let j = i > 2 ? r.pick([0, 0, 0, 1]) : i > 1 ? r.pick([0, 1, 1, 3]) : r.int(4); while (j === i) j = r.int(4); return [i, j]; },
    make: (r, lv, t, dress, w) => { const l = [jug(r, [2, 5], [2, 6]), ...range(3).map(() => jug(r, [1, lv > 10 ? 5 : 4], [1, lv > 10 ? 8 : 6]))], q = [l[0]]; for (let i = 1; i < 4; i++) q.push([q[i - 1][0] + l[i][0], q[i - 1][1] + l[i][1]]); const s = q.map(v), up = [1, 2, 3].filter(i => s[i] > s[i - 1]).length; return lv > 9 && (!up || up > 2) || q[3][1] > 18 || q[3][0] > 14 || q.some(p => p[0] > 4 * p[1]) || s[w[0]] !== Math.max(...s) || s[w[1]] !== Math.min(...s) ? null : { flow: 1, line: 'From left to right the jugs go into the pot, one after the other.', ask: (a, b) => `When is the pot ${a}, when is it ${b}?`, x: [l, q], t: l.map((y, i) => ({ p: [y], note: ['the pot', 'jug 1', 'jug 2', 'jug 3'][i] })) }; },
    quick: 'jug', check: (d, e, t, x) => { const [l, q] = x.x, go = [1, 2, 3].map(i => M.cmp(l[i], q[i - 1])), one = (i, j) => { const [a, b] = i < j ? [i, j] : [j, i], g = go.slice(a, b); return g.every(s => s > 0) || g.every(s => s < 0) || plain(q[i], q[j]); }; return go.every(s => s) && e.every(i => range(4).every(j => j === i || one(i, j))); },
    why: (d, e, n, t, x) => { const [l, q] = x.x; return `Every pour moves the pot: ${[1, 2, 3].map(i => `${l[i].join(' in ')} makes it ${M.cmp(l[i], q[i - 1]) > 0 ? D(d).more : D(d).less}`).join(', ')}.`; }
  });
  add('dose', [8, 12], 'How much you pour in counts as well as how strong it is.', {
    dress: ['syrup', 'paint'], forms: ['little', 'little', 'water', 'water', 'water'], make: (r, lv, t, dress, w, form) => {
      const g = r.pick([[1, 2], [1, 1], [1, 3], [2, 3]]), k = r.range(2, 4), base = g.map(x => x * k), b = v(base), l = form === 'little' ? [jug(r, [1, 3], [1, 3]), jug(r, [3, 8], [3, 9]), jug(r, [1, 2], [2, 7]), jug(r, [1, 4], [6, 15])] : [jug(r, [2, 8], [1, 9]), jug(r, [4, 10], [5, 14]), jug(r, [1, 8], [1, 14]), jug(r, [1, 6], [1, 12])];
      return l.some(p => v(p) === b) || form === 'little' && l.filter(p => v(p) > b).length !== 2 || form === 'water' && !(M.cmp(l[0], l[1]) > 0 && l[1][0] > Math.max(l[0][0], l[2][0], l[3][0])) ? null : { base, line: 'One of these jugs goes into the pot.', ask: (a, b) => `Which jug makes the pot ${a}, which ${b}?`, t: l, x: [base, l] };
    },
    quick: (d, t, x) => x.form === 'little' ? 'jug' : ['scoops', 'lots'], check: (d, e, t, x) => { const own = d.t.map(y => v(y.p[0])); if (!base(d)) return false; const [l0, l1] = x.x[1], at = p => d.t.findIndex(y => TR.same(y.p[0], p)); return x.form === 'little' ? Q.jug(d)[0] !== e[0] && own[Q.jug(d)[0]] > 1.1 * own[e[0]] : e[0] === at(l0) && e[1] !== at(l1); },
    why: (d, e, n, t, x) => { const q = x.form === 'little' ? Q.jug(d)[0] : Q.scoops(d)[0], s = i => N(M.all(d, i)); return x.form === 'little' ? `With ${n(e[0])} the pot becomes ${s(e[0])}. ${n(q)} is ${D(d).more}, but it is little: only ${s(q)}.` : `${n(q)} brings the most ${D(d).sign[0]}, but much ${D(d).sign[1]}: the pot becomes ${s(q)}. With ${n(e[0])} it becomes ${s(e[0])}.`; }
  });
  const base = d => d.t.every(x => x.p[0][1] + d.base[1] <= 20 && x.p[0][0] + d.base[0] <= 14);
  add('turn', [9, 12], 'Jug by jug one pot wins, and poured together it loses, because its strong jug is small.', {
    law: MANY, turn: 0.33, forms: ['pots', 'pots', 'high', 'low'], make: (r, lv, t, dress, w, form) => {
      const [a, b, c, z] = r.pick(fours()[t ? 1 : 0]), S1 = add2(a, b), S2 = add2(c, z), P1 = v(S1), P2 = v(S2), lo = Math.min(P1, P2), hi = Math.max(P1, P2), o = [jug(r, [1, 7], [2, 12]), jug(r, [1, 7], [2, 12])], [win, lose] = P1 > P2 ? [S1, S2] : [S2, S1], much = r.chance(0.5);
      if (form === 'pots' && much && lose[0] <= win[0]) return null; const out = o.filter(p => form === 'high' ? v(p) > 1.08 * hi : v(p) < 0.92 * lo), mid = o.filter(p => v(p) > 1.08 * lo && v(p) < 0.92 * hi); return form === 'pots' ? mid.length === 2 ? { t: [{ p: [a, b] }, { p: [c, z] }, ...o], x: [a, b, c, z] } : null : out.length && out.length + mid.length === 2 ? { t: [{ p: [a, b] }, { p: [c, z] }, ...o], x: [a, b, c, z] } : null;
    },
    quick: (d, t, x) => { const [p, q] = pots(d, x), e = M.ends(d), [first, second] = t ? [q, p] : [p, q]; return x.form === 'pots' ? [first, second] : x.form === 'high' ? [e[0], second] : [first, e[1]]; },
    check: (d, e, t, x) => { const [p, q] = pots(d, x), [up, down] = t ? [p, q] : [q, p]; return x.form === 'pots' ? e[0] === up && e[1] === down : x.form === 'high' ? e[1] === down && e[0] !== up : e[0] === up && e[1] !== down; },
    why: (d, e, n, t, x) => { const [p, q] = pots(d, x), s = i => N(M.all(d, i)), z = x.form === 'pots' ? '' : ` ${n(e[x.form === 'high' ? 0 : 1])} is ${x.form === 'high' ? UP(d) : DOWN(d)}.`; return t ? `Jug by jug ${n(p)} wins, and together, too: ${s(p)} against ${s(q)}.${z}` : `Jug by jug ${n(p)} wins, but its ${D(d).hi} jug is small: ${s(p)} against ${s(q)}.${z}`; }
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
    clear: false, dress: ['syrup', 'paint'], forms: ['end', 'past', 'past'], make: (r, lv) => { const a = jug(r, [2, 5], [3, 8]), u = jug(r, [1, 5], [1, 6]), b = add2(a, u), o = jug(r, [1, 9], [1, 11]); return { line: 'A jug went into the pot. Nobody saw what was in it.', x: [a, u, b, o], t: [{ p: [a], note: 'pot before' }, { p: [b], note: 'pot after' }, { p: [u], veil: 1, note: 'that jug' }, o] }; },
    quick: (d, t, x) => { const k = d.t.findIndex(y => y.veil), l = range(4).filter(i => i !== k).sort((i, j) => M.cmp(M.all(d, j), M.all(d, i))), up = M.cmp(x.x[1], x.x[0]) > 0; return x.form === 'end' ? [l[0], l[2]] : up ? [k, l[2]] : [l[0], k]; },
    check: (d, e, t, x) => { const [a, u, b, o] = x.x, up = M.cmp(u, a) > 0, s = up ? 1 : -1, k = d.t.findIndex(y => y.veil), mine = up ? 0 : 1; return b[1] <= 14 && Math.abs(v(a) - v(b)) / v(a) > 0.1 && plain(o, a) && plain(o, b) && (x.form === 'end' ? e[mine] === k && s * M.cmp(o, b) <= 0 : e[mine] !== k && s * M.cmp(o, u) > 0 && plain(o, u)); },
    why: (d, e, n, t, x) => { const [a, u, b, o] = x.x, up = M.cmp(u, a) > 0, m = up ? D(d).more : D(d).less; return x.form === 'end' ? `The pot got ${m}, so what went in was ${m} than the pot ever was. Nobody saw it, and it is the ${up ? UP(d) : DOWN(d)}.` : `From ${N(a)} to ${N(b)}: ${N(u)} went in. That is ${m}, but ${N(o)} is ${m} still.`; }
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
    held: true, forms: ['mid', 'top', 'low'], dress: ['syrup', 'paint'], make: (r, lv) => { const k = r.pick([1, 2, 2, 3]); return { x: k, t: [{ p: [jug(r, [1, 7], [2, 10])], torn: k }, ...range(3).map(() => jug(r, [1, 6], [2, 11]))] }; }, quick: (d, t, x) => x.form === 'mid' ? 'scoops' : ['plain', 'scoops', 'full'],
    check: (d, e, t, x) => { const i = d.t.findIndex(y => y.torn), p = d.t[i].p[0], w = [p[0], p[1] + d.t[i].torn], rest = range(4).filter(j => j !== i); if (x.form === 'mid') return !e.includes(i) && Q.scoops(d)[0] === i && rest.every(j => e.every(q => q === j || plain(M.all(d, q), M.all(d, j)))) && plain(M.all(d, e[0]), p) && plain(M.all(d, e[1]), w); const top = x.form === 'top'; return e[top ? 0 : 1] === i && rest.every(j => plain(M.all(d, j), top ? w : p)); },
    why: (d, e, n, t, x) => { const y = d.t.find(y => y.torn), [s, c] = y.p[0], m = D(d), o = range(4).filter(i => !d.t[i].torn).sort((i, j) => M.cmp(M.all(d, j), M.all(d, i))); return x.form === 'top' ? `Even at worst it is ${s} in ${c + y.torn}, and that is ${m.more} than ${n(o[0])}, the next one.` : x.form === 'low' ? `Even at best it is ${s} in ${c}, and that is ${m.less} than ${n(o[2])}, the next one.` : `At best it is ${s} in ${c}, ${m.less} than ${n(e[0])}. At worst ${s} in ${c + y.torn}, ${m.more} than ${n(e[1])}.`; }
  });
  P.ideas.sort((a, b) => a.lv[0] - b.lv[0] || a.lv[1] - b.lv[1]);

  /* ---------- guided puzzles: the screen first, then one new thing each ---------- */
  const guided = (d, why, steps, ask) => () => { const e = Object.assign({ dress: 'syrup' }, d, { t: d.t.map(x => Array.isArray(x) ? { p: [x] } : x), why }), a = M.ends(e); return { ask: ask || P.DRESS[e.dress].ask, data: e, answer: a, guide: [...steps.map((say, k) => ({ say, at: 't' + a[k] })), { say: 'Check pours all of them and puts the glasses in a row.', at: 'main' }] }; }, once = (name, f) => Object.assign(f, { once: name });
  P.controls = guided({ t: [[2, 4], [4, 4], [1, 4]] }, 'All have 4 cups of water. 4 scoops are the most, 1 scoop is the least.', ['A dot is a scoop of syrup, a square a cup of water. Tap the strongest first: 4 in 4.', 'Now the weakest: 1 in 4.']);
  const POT = once('pot', guided({ t: [[5, 2], { p: [[1, 3], [1, 3]] }, [1, 8]] }, 'The pot comes to 2 in 6. 5 in 2 has more syrup in less water, 1 in 8 less in more.', ['Two jugs over one line are poured together. The strongest is 5 in 2. Tap it.', 'The weakest is 1 in 8. Tap it.']));
  for (const id of ['pour', 'between', 'twice', 'turn']) P.script['first_' + id] = POT;
  P.script.first_dose = guided({ line: 'One of these jugs goes into the pot.', base: [2, 4], t: [[1, 6], [4, 1], [2, 4]] }, '4 in 1 brings most syrup and least water into the pot, 1 in 6 least syrup and most water.', ['Left is the pot. One of the jugs goes into it. 4 in 1 makes it strongest. Tap it.', '1 in 6 makes it weakest. Tap it.'], 'Which jug makes the pot strongest, which weakest?');
  P.script.first_narrow = guided({ dress: 'store', need: [1, 2], t: [[2, 4], [4, 8], [1, 2]] }, 'Every row is one glass: 4 and 8 have four of them, 1 and 2 have one.', ['A glass takes one dot and two squares: one row. Tap the store that fills most.', 'Now the one that fills fewest.']);
  P.script.first_spoons = guided({ line: 'A big scoop holds two small ones.', t: [{ p: [[3, 3]], big: 1 }, [2, 3], [1, 3]] }, '3 big scoops are 6 small ones. That is the most for 3 cups, 1 small scoop the least.', ['A big dot is a big scoop. It holds two small ones. Tap the strongest: 3 big ones in 3.', 'The weakest is 1 small scoop in 3. Tap it.']);
  P.script.first_asked = guided({ by: 'coins', t: [{ p: [[2, 4]], coins: 2 }, { p: [[6, 4]], coins: 2 }, { p: [[4, 4]], coins: 2 }] }, 'All cost 2 coins. 6 scoops are the most for that, 2 the least.', ['Every jug has a price. Most syrup for the coins: 6 scoops for 2 coins. Tap it.', 'Least syrup for the coins: 2 scoops for 2. Tap it.'], 'Where do you get most syrup for a coin, where least?');
  P.script.first_torn = guided({ t: [[3, 2], { p: [[2, 4]], torn: 2 }, [1, 8]] }, 'The torn one has 2 scoops in 4 to 6 cups. 3 in 2 is stronger, 1 in 8 weaker, whatever the number is.', ['A torn label: 4 to 6 cups. The strongest is 3 in 2, whatever it says. Tap it.', 'The weakest is 1 in 8. Tap it.']);

  /* ---------- Show me ---------- */
  const fit = (at, ...l) => { const say = l.find(x => x && x.split(/\s+/).length <= 16); return say ? { at, say } : null; }, cells = d => D(d).cell[1], dots = d => D(d).dot[1];
  TR.helps.mix = {
    ask: 'fits', kind: 'Hold its two amounts together. Never mind how much there is in all.', kinds: {},
    /** One finger on what the quick player takes for the strongest (or the weakest), and what is there to be seen. */
    where(it) {
      const d = it.data, a = it.trap ? it.trap.answer : [it.answer[1], it.answer[0]], i = a[0] !== it.answer[0] ? a[0] : a[1], x = d.t[i], [s, c] = x.veil ? [0, 0] : x.p[0], at = 't' + i, k = d.t.findIndex(y => y.veil);
      if (d.need) { const g = d.need.map((n, j) => Math.floor(x.p[0][j] / n)); return fit(at, `Every full row here is enough for one glass. Which pile gives out first?`); }
      if (k >= 0) { const j = d.t.findIndex(y => y.note === 'pot after'); return fit('t' + j, `Look at the pot before and after. Did it get ${D(d).more} or ${D(d).less}?`); }
      if (d.flow) return fit('t' + Math.max(1, i), `Is this jug ${D(d).more} or ${D(d).less} than the pot is by then?`);
      if (d.by) return fit(at, `The question is about ${dots(d)} and coins. How much does one coin buy here?`); if (x.big) return fit(at, `${M.count(s, ['big scoop', 'big scoops'])} here. How many small ones is that?`); if (x.torn) return fit(at, `The number is torn. What if it is ${c}? And what if it is ${c + x.torn}?`);
      if (d.base) return fit(at, `Pour this one in: ${s} and ${d.base[0]} ${dots(d)}, ${c} and ${d.base[1]} ${cells(d)}. What does that make?`);
      if (x.p.length > 1) return fit(at, M.cmp(...x.p) === 0 ? 'These two are poured together. Is that stronger than each of them alone?'.replace('stronger', D(d).more) : 'These two are poured together. What do they make?');
      return fit(at, `${M.count(s, D(d).dot)} ${D(d).in} ${M.count(c, D(d).cell)}. Is that more than one ${D(d).in} two?`);
    },
    decided(it) { if (!it.trap) return null; const a = it.trap.answer, k = a[0] !== it.answer[0] ? 0 : 1; return fit('t' + it.answer[k], P.run(it, a, P.fill(it, a)).say); }
  };
})();
