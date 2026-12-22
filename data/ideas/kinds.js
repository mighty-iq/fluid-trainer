/* Ideas for Every jar its rule. `say` is what there is to find: the kind of rule. An idea gives the question (kind), the answers that four jars can give to it, and cards for each answer;
   build() fills three jars and the new one and keeps the puzzle only if no kind of rule as light as the true one, or up to 1 heavier, fits all three jars and puts other cards into the new one. */
(function () {
  'use strict';
  const TR = globalThis.TR, W = TR.worlds.figures, cap = W.cap, P = TR.places.kinds, Q = P.Q, figs = Q.figs, LOOK = W.table.thing, span = n => Array.from({ length: n }, (_, i) => i), uniq = l => [...new Set(l)];
  const V = [[0, 1, 2, 3], [0, 1, 2], [0, 1, 2], [1, 2, 3, 4]], id = c => c.map(p => Array.isArray(p) ? p.join('') : '=' + p).join('.'), same = (a, b) => a.every((x, i) => !!x === !!b[i]), other = (r, l, ...no) => r.pick(l.filter(x => !no.includes(x)));

  /* ---------- players without the kind: which cards would they put in? ---------- */
  const like = (a, b) => { const x = figs(a), y = figs(b); let s = 0; x.forEach((p, i) => { if (y[i]) for (let f = 0; f < 4; f++) s += p[f] === y[i][f]; }); return s; }, bag = (a, b) => { const y = figs(b).slice(); let s = 0; for (const p of figs(a)) { let t = -1, k = -1; y.forEach((q, i) => { const m = p.filter((v, f) => v === q[f]).length; if (m > t) { t = m; k = i; } }); if (k >= 0) { s += t; y.splice(k, 1); } } return s; };
  const best = (d, n, fn) => { const o = d.six.map((c, i) => [fn(c), i]).sort((a, b) => b[0] - a[0] || a[1] - b[1]).slice(0, n).map(x => x[1]); return d.six.map((_, i) => +o.includes(i)); }, first = f => d => d.six.map(c => +(figs(c)[0][f] === figs(d.one)[0][f])), jar = (d, l) => { const q = Q.library(d).find(x => l.every(j => Q.common(d, x.k, d.jars[j]).length === 1) && Q.pick(d, x.k, []) && Q.pick(d, x.k, []).six.some(Boolean)); return q ? Q.pick(d, q.k, []).six : d.six.map(() => 0); };
  P.guess = {
    'the same shape in front': first(0), 'the same filling in front': first(1), 'the same size in front': first(2), 'the same number in front': first(3),
    'the two most like it': d => best(d, 2, c => like(c, d.one)), 'the three most like it': d => best(d, 3, c => like(c, d.one)), 'the two most like it, any order': d => best(d, 2, c => bag(c, d.one)), 'the three most like it, any order': d => best(d, 3, c => bag(c, d.one)), 'the two least like it': d => best(d, 2, c => -bag(c, d.one)),
    'the three least like it': d => best(d, 3, c => -bag(c, d.one)), 'the two unlike the other jars': d => best(d, 2, c => -Math.max(...d.jars.flat().map(x => bag(c, x)))), 'the two most alike': d => { let t = -1, a = null; d.six.forEach((c, i) => d.six.forEach((x, j) => { if (j > i && bag(c, x) > t) { t = bag(c, x); a = [i, j]; } })); return d.six.map((_, i) => +a.includes(i)); },
    'the rule of jar 1 alone': d => jar(d, [0]), 'the rule of jar 3 alone': d => jar(d, [2]), 'the rule of jars 1 and 2': d => jar(d, [0, 1]), 'the first two': d => d.six.map((_, i) => +(i < 2)), 'the last two': d => d.six.map((_, i) => +(i > 3))
  };
  const lucky = (d, a) => Object.keys(P.guess).some(g => g !== 'the rule of jars 1 and 2' && same(P.guess[g](d), a));

  /** o: { kind, n, looks, most, arrow, price, values: the answers that four jars can give, card(v): a card with this answer (or one that may have it), pure: every card allows only this answer (else the three of a jar together do),
          ok(jar): a jar that may be shown, veil: a look that can lay a false scent, label(v), brief(v): the answer on the label and in the sentence at the end, lure(card): another card that looks like it, two: how many belong, right, lead: the kind as a sentence } */
  function build(r, level, o) {
    const d = { n: o.n, looks: o.looks, most: o.most || 1 }; if (o.arrow) d.arrow = true; if (o.price) d.price = true; const allow = c => Q.keys(d, o.kind, c), v = r.shuffle(o.values).slice(0, 4); if (v.length < 4) return null;
    const draw = (x, taken, only) => { for (let i = 0; i < 60; i++) { const c = o.card(x); if (!c || taken.has(id(c))) continue; const a = allow(c); if (a.includes(x) && (!only || a.length === 1)) { taken.add(id(c)); return c; } } return null; };
    // a false scent: the first jar or the first two, and the card in the new one, are all of one filling as well; the third jar says no
    const f = o.veil, veil = f !== undefined && level > 2 && r.chance(level === 3 ? 0.35 : level === 4 ? 0.8 : 0.65) ? { v: r.shuffle(V[f]), n: r.pick([1, 2, 2]) } : null, cover = (c, k) => veil ? c.map(p => Array.isArray(p) ? p.map((y, g) => g === f ? veil.v[k] : y) : p) : c;
    const jars = []; for (let q = 0; q < 3; q++) { const x = v[q]; let j = null; for (let i = 0; i < 12 && !j; i++) { const t = new Set(); let l = span(3).map(() => draw(x, t, o.pure !== false)); if (l.includes(null)) return null; if (veil && q < veil.n) l = l.map(c => cover(c, q)); const c = Q.common(d, o.kind, l); if (c.length === 1 && uniq(l.map(id)).length === 3 && (!o.ok || o.ok(l))) j = l; } if (!j) return null; jars.push(j); }
    const x = v[3], taken = new Set(); let one = draw(x, taken, true); if (!one) return null; one = cover(one, 2); taken.add(id(one)); const t = o.two || r.pick([2, 2, 3]), yes = span(t).map(() => draw(x, taken, o.pure !== false)); if (yes.includes(null)) return null;
    // the others have another answer: most of them look much like the card in the jar, one looks less like it than those that belong, so that likeness says nothing either way
    const near = c => bag(c, one) + like(c, one) * 0.5, no = []; for (let i = 0; i < 150 && no.length < 26; i++) { let c = o.lure && r.chance(0.6) ? o.lure(one) : o.card(r.pick(o.values)); if (c && veil && r.chance(0.35)) c = cover(c, 2); if (!c || taken.has(id(c)) || !allow(c).length || allow(c).includes(x)) continue; taken.add(id(c)); no.push([c, bag(c, one), near(c) + r() * 2.5]); }
    if (no.length < 6 - t) return null; no.sort((a, b) => b[2] - a[2]); const low = Math.min(...yes.map(c => bag(c, one))), far = r.shuffle(no.slice(4 - t + 1)).find(a => a[1] < low) || no[no.length - 1], all = r.shuffle(yes.map(c => [c, 1]).concat(no.filter(a => a !== far).slice(0, 5 - t).concat([far]).map(a => [a[0], 0]))), answer = all.map(a => a[1]);
    Object.assign(d, { jars, one, six: all.map(a => a[0]), kind: o.kind }); d.looks = [0, 1, 2, 3].filter(f => uniq(jars.flat().concat([one], d.six).flatMap(c => figs(c).map(p => p[f]))).length > 1); if (o.looks.some(f => !d.looks.includes(f))) return null;
    const own = Q.weight(d, o.kind), list = Q.views(d, 0, own + 1), mine = list.find(q => TR.same(q.k, o.kind)); if (!mine || mine.stop < 3 || !same(mine.six, answer)) return null;
    if (list.some(q => q.stop === 3 && !same(q.six, answer))) return null; if (lucky(d, answer) && !r.chance(level < 3 ? 0.5 : level < 5 ? 0.3 : 0.12)) return null; if (level > 4 && same(P.guess['the rule of jars 1 and 2'](d), answer) && !r.chance(0.5)) return null;
    // the wrong door: a kind that says something else about the new jar and gets past the first one
    const some = q => { const n = q.six.filter(Boolean).length; return n > 0 && n < 5; }, doors = list.filter(q => q.stop < 3 && q.w <= Math.max(own, 2.5) + 0.5 && some(q) && !same(q.six, answer)).sort((a, b) => (b.stop - a.stop) * 0.9 + a.w - b.w); if (level > 4 && !doors.some(q => q.stop > 0) && !r.chance(0.4)) return null;
    d.labels = v.map(y => o.label ? o.label(y) : Q.label(d, o.kind, y)); const item = { ask: 'Every jar has its own rule. What else belongs in the new jar?', data: d, answer, trap: null }; d.right = typeof o.right === 'function' ? o.right(d.labels[3], x) : o.right; const brief = v.map((y, i) => o.brief ? o.brief(y) : d.labels[i]); d.why = `${o.lead}: ${brief.slice(0, 3).join(', ')}. In the new one: ${brief[3]}.`;
    for (const q of doors) { d.door = q.k; const a = Q.reason(item, q.six); if (a.end === 'breaks' && TR.same(a.q.k, q.k)) { item.trap = { move: 'fits', answer: q.six }; break; } delete d.door; } return item;
  }
  P.build = build;

  /* ---------- cards ---------- */
  /** A figure: the looks in `vary` differ, the others are fixed for the puzzle. */
  const maker = (r, vary, sets) => { const S = sets || V, fix = [r.int(4), r.pick([0, 2]), 2, 1]; return (f, v) => { const p = fix.map((x, g) => vary.includes(g) ? r.pick(S[g]) : x); if (f !== undefined) p[f] = v; return p; }; };
  const turn = (r, c, sets) => { const x = c.map(p => Array.isArray(p) ? p.slice() : p), k = r.int(figs(x).length), f = r.pick(sets[1]); x[k][f] = r.pick(sets[0][f]); return x; }, mono = l => l.every((v, i) => !i || v > l[i - 1]) || l.every((v, i) => !i || v < l[i - 1]);

  const TIMES = ['', 'once', 'twice', 'three times', 'four times'], PLACE = ['first', 'second', 'third', 'fourth'];

  P.ideas.push(
    { id: 'one', lv: [1, 2], say: 'Every jar has one shape (or one number), so one card names the jar.',
      draw(r, level) {
        const f = r.pick([0, 0, 3]), g = r.pick([1, 2]), looks = f === 3 ? level === 1 ? [0, 3] : [0, 1, 3] : level === 1 ? [0, g] : [0, 1, 2], fig = maker(r, looks);
        return build(r, level, { kind: ['all', f], n: 1, looks, most: f === 3 ? 4 : 1, values: V[f], card: v => [fig(f, v)], two: 2, right: 'Sorted. Every jar gets its label.', lead: f ? 'Every jar has one number' : 'Every jar has one shape' });
      } },
    { id: 'caves', lv: [1, 2], say: 'Every cave answers a fixed number of times, whatever is called.',
      draw(r, level) {
        const looks = level === 1 ? [0, 3] : [0, 1, 3], fig = maker(r, looks), card = v => { const p = fig(3, 1), q = p.slice(); q[3] = v; return [p, q]; };
        return build(r, level, { kind: ['at', -1, 3], n: 2, looks, most: 4, arrow: true, values: V[3], card, two: 2, lure: c => { const x = c.map(p => p.slice()); x[1][3] = r.range(1, 4); return x; }, label: v => ['', 'once', 'twice', '3 times', '4 times'][v], brief: v => TIMES[v], right: (l, v) => `Call what you like: this cave answers ${TIMES[v]}.`, lead: 'Every jar is a cave that answers a fixed number of times' });
      } },
    { id: 'couple', lv: [1, 3], say: 'In every jar it is always the same two shapes, in any order.',
      draw(r, level) {
        const looks = level < 3 ? [0, 1] : [0, 1, 2], fig = maker(r, looks, level === 1 ? [V[0], [0, 2], V[2], V[3]] : V), pairs = []; for (let a = 0; a < 4; a++) for (let b = a + 1; b < 4; b++) pairs.push('' + a + b);
        return build(r, level, { veil: 1, kind: ['set', 0], n: 2, looks, values: pairs, card: v => r.shuffle(v.split('').map(x => fig(0, +x))), ok: j => uniq(j.map(c => c[0][0])).length > 1, brief: v => v.split('').map(x => W.word(0, +x)).join(' and '), right: 'Some couples are never seen apart.', lead: 'Every jar has its own couple' });
      } },
    { id: 'first', lv: [2, 4], say: 'Only the first one (or the last one) counts: it names the jar.',
      draw(r, level) {
        const looks = level === 2 ? [0, 1] : [0, 1, 2], fig = maker(r, looks), k = level === 2 ? 0 : r.pick([0, -1]), n = 3;
        return build(r, level, { veil: 1, kind: ['at', k, 0], n, looks, values: V[0], card: v => { const c = span(n).map(() => fig()); c[k ? n - 1 : 0][0] = v; return c; }, lure: c => { const x = c.map(p => p.slice()); return r.chance(0.5) ? r.shuffle(x) : turn(r, x, [V, [0]]); }, brief: v => W.word(0, v), right: `The ${k ? 'last' : 'first'} one gives the jar its name.`, lead: `Every jar ${k ? 'ends' : 'starts'} with one shape` });
      } },
    { id: 'seat', lv: [3, 5], say: 'The one that stands out has a fixed place in every jar, whoever it is.',
      draw(r, level) {
        const f = r.pick([1, 2]), v = 2, looks = level === 3 ? [0, f] : [0, 1, 2], fig = maker(r, looks), n = 4;
        return build(r, level, { veil: f === 2 && level > 3 ? 1 : undefined, kind: ['seat', f, v], n, looks, values: [0, 1, 2, 3], card: k => span(n).map(i => fig(f, i === k ? v : f === 1 && level > 3 ? r.pick([0, 1]) : f === 2 && level > 3 ? r.pick([0, 1]) : 0)), lure: c => { const x = c.map(p => p.slice()), a = x.findIndex(p => p[f] === v), b = other(r, span(n), a); [x[a], x[b]] = [x[b], x[a]]; return x; }, brief: k => PLACE[k], right: 'The seat stays, whoever sits on it.', lead: `The ${f === 1 ? 'full' : 'big'} one has a fixed place in every jar` });
      } },
    { id: 'howmany', lv: [3, 6], say: 'Every jar has its own number of full ones (or of circles). Where they stand does not matter.',
      draw(r, level) {
        const f = level < 5 ? 1 : 0, v = f ? 2 : r.int(4), n = level === 3 ? 3 : 4, looks = level < 5 ? [0, 1] : [0, 1], fig = maker(r, looks), rest = V[f].filter(x => x !== v && (f === 0 || level > 3 || x === 0));
        return build(r, level, { veil: f ? undefined : 1, kind: ['num', f, v], n, looks, values: span(4), card: k => r.shuffle(span(n)).map(i => fig(f, i < k ? v : r.pick(rest))), lure: c => turn(r, c, [level === 3 ? [V[0], [0, 2]] : V, [f]]), brief: k => k ? W.nums(k) : 'none', right: l => `${cap(l)}, every time.`, lead: `Every jar has its own number of ${f ? 'full ones' : W.word(0, v) + 's'}` });
      } },
    { id: 'sum', lv: [5, 6], say: 'Both numbers move, and together they are always the same.',
      draw(r, level) {
        const looks = level === 5 ? [0, 3] : [0, 1, 3], fig = maker(r, looks);
        return build(r, level, { veil: level > 5 ? 1 : 0, kind: ['sum'], n: 2, looks, most: 4, values: [3, 4, 5, 6, 7], card: v => { const a = r.pick(V[3].filter(x => v - x > 0 && v - x < 5)); return [fig(3, a), fig(3, v - a)]; }, ok: j => uniq(j.map(c => c[0][3])).length > 1, lure: c => { const x = c.map(p => p.slice()); x[r.int(2)][3] = r.range(1, 4); return x; }, brief: k => W.nums(k), right: l => `${cap(l)}. The seller can count.`, lead: 'Every jar has its own number in all' });
      } },
    { id: 'gap', lv: [5, 7], say: 'Not how many there are, but how many more there are on one side.',
      draw(r, level) {
        const looks = level === 5 ? [0, 3] : [0, 1, 3], fig = maker(r, looks);
        return build(r, level, { veil: level > 5 ? 1 : 0, kind: ['gap'], n: 2, looks, most: 4, values: [-2, -1, 0, 1, 2], card: v => { const a = r.pick(V[3].filter(x => x + v > 0 && x + v < 5)); return [fig(3, a), fig(3, a + v)]; }, ok: j => uniq(j.map(c => c[0][3])).length > 1, lure: c => { const x = c.map(p => p.slice()); if (r.chance(0.4)) return [x[1], x[0]]; x[r.int(2)][3] = r.range(1, 4); return x; }, right: 'The step stays the same, wherever it starts.', lead: 'From left to right every jar makes its own step' });
      } },
    { id: 'missing', lv: [6, 8], say: 'What is never there tells the jar.',
      draw(r, level) {
        const looks = [0, 1], fig = maker(r, looks), n = 4;
        return build(r, level, { veil: 1, kind: ['miss', 0], n, looks, values: V[0], pure: level < 7, card: v => { const l = V[0].filter(x => x !== v), c = level < 7 || r.chance(0.5) ? r.shuffle(l.concat(r.pick(l))) : span(n).map(() => r.pick(l)); return c.map(x => fig(0, x)); }, lure: c => turn(r, c, [V, [0]]), brief: v => 'no ' + W.word(0, v), right: 'What is not there gave it away.', lead: 'In every jar one shape is never there' });
      } },
    { id: 'copier', lv: [7, 8], say: 'Every copier has one fault: always the same thing comes out different.',
      draw(r, level) {
        const looks = [0, 1, 2, 3], S = [V[0], level === 7 ? [0, 2] : V[1], [0, 2], [1, 2]], fig = maker(r, looks, S);
        return build(r, level, { kind: ['change'], n: 2, looks, most: 2, arrow: true, values: ['0', '1', '2', '3'], card: v => { const p = fig(), q = p.slice(), k = r.chance(0.12) ? r.sample([0, 1, 2, 3], 2) : [+v]; for (const f of k) q[f] = other(r, S[f], p[f]); return [p, q]; }, lure: c => { const p = c[0].slice(), q = p.slice(), f = r.int(4); q[f] = other(r, S[f], p[f]); return [p, q]; }, right: 'Every copier has its own fault.', lead: 'In every jar only one thing changes' });
      } },
    { id: 'boss', lv: [8, 9], say: 'Only the biggest one (or the smallest) counts, wherever it stands.',
      draw(r, level) {
        const looks = level === 8 ? [0, 2] : [0, 1, 2], fig = maker(r, looks), s = r.pick([1, 1, -1]), g = 0;
        return build(r, level, { veil: looks.includes(1) ? 1 : undefined, kind: ['boss', s, g], n: 3, looks, values: V[g], card: v => { const z = r.shuffle(r.pick(s > 0 ? [[2, 1, 0], [2, 1, 1], [2, 0, 0], [2, 1, 0]] : [[0, 1, 2], [0, 1, 1], [0, 2, 2], [0, 1, 2]])); return z.map(x => { const p = fig(2, x); if (x === (s > 0 ? 2 : 0)) p[g] = v; return p; }); }, lure: c => { const x = c.map(p => p.slice()), z = x.map(p => p[2]), y = r.shuffle(z); x.forEach((p, i) => { p[2] = y[i]; }); return x; }, brief: v => W.word(0, v), right: s > 0 ? 'The boss gives the jar its name.' : 'The little one gives the jar its name.', lead: `In every jar the ${s > 0 ? 'biggest' : 'smallest'} one has one shape` });
      } },
    { id: 'variety', lv: [8, 9], say: 'Every jar has its own number of different shapes. Which shapes they are does not matter.',
      draw(r, level) {
        const looks = level === 8 ? [0] : [0, 1], fig = maker(r, looks), n = 4, of = k => { const s = r.sample(V[0], k), l = s.concat(span(n - k).map(() => r.pick(s))); return r.shuffle(l); };
        return build(r, level, { veil: looks.includes(1) ? 1 : undefined, kind: ['many', 0], n, looks, values: [1, 2, 3, 4], card: k => of(k).map(x => fig(0, x)), lure: c => turn(r, c, [V, [0]]), right: 'Count the kinds, not the heads.', lead: 'Every jar has its own number of different shapes' });
      } },
    { id: 'common', lv: [9, 10], say: 'The two on a card have exactly one thing in common, and in every jar it is another one.',
      draw(r, level) {
        const looks = [0, 1, 2, 3], S = [V[0], level === 9 ? [0, 2] : V[1], [0, 2], [1, 2]], fig = maker(r, looks, S);
        return build(r, level, { kind: ['share'], n: 2, looks, most: 2, values: [0, 1, 2, 3], card: v => { const p = fig(), q = p.map((x, f) => f === v ? x : other(r, S[f], x)); return [p, q]; }, right: 'One thing in common is enough.', lead: 'In every jar the two have one thing in common' });
      } },
    { id: 'way', lv: [9, 10], say: 'From left to right one look takes steps, and every jar has its own direction.',
      draw(r, level) {
        const looks = [0, 1, 2], fig = maker(r, looks), values = [10, 11, 20, 21];
        return build(r, level, { kind: ['way'], n: 3, looks, values, card: v => { const f = Math.floor(v / 10), g = 3 - f, run = v % 10 ? [0, 1, 2] : [2, 1, 0]; let l; do l = span(3).map(() => r.int(3)); while (mono(l)); return run.map((x, i) => { const p = fig(f, x); p[g] = l[i]; return p; }); }, lure: c => c.map(p => p.slice()).reverse(), right: 'Every jar has a direction of its own.', lead: 'From left to right they always change in one way' });
      } },
    { id: 'price', lv: [10, 11], say: 'The price counts something, and in every shop it is something else.',
      draw(r, level) {
        const looks = [0, 1, 2], S = [V[0], level === 10 ? [0, 2] : V[1], [0, 2], [1]], fig = maker(r, looks, S), n = 3, values = [0, 1, 2, 3].concat(S[1].map(x => 10 + x), [20, 22]), v4 = r.shuffle(values), kinds = uniq(v4.slice(0, 4).map(v => Math.floor(v / 10))).length; if (kinds < 2) return null;
        return build(r, level, { kind: ['price'], n, looks, price: true, values, pure: false, card: v => { const f = Math.floor(v / 10), c = span(n).map(() => fig()), k = c.filter(p => p[f] === v % 10).length; return k ? c.concat(k) : null; }, lure: c => figs(c).map(p => p.slice()).map((p, i, l) => { if (!i) l[r.int(n)][0] = r.int(4); return p; }).concat(r.range(1, 3)), right: l => `Here only the ${l} cost money.`, lead: 'In every shop the price counts something else' });
      } },
    { id: 'odd', lv: [11, 12], say: 'Two are the same and one is not. In every jar it is another thing that makes it stand out.',
      draw(r, level) {
        const looks = [0, 1, 2, 3], S = [V[0], V[1], [1, 2], [1, 2]], fig = maker(r, looks, S), n = 3;
        return build(r, level, { kind: ['stands'], n, looks, most: 2, values: [0, 1, 2, 3], card: f => { const p = fig(), q = p.slice(); q[f] = other(r, S[f], p[f]); return r.shuffle([p, p.slice(), q]); }, right: 'There is always one who has to be different.', lead: 'In every jar one stands out, always by the same thing' });
      } },
    { id: 'trays', lv: [11, 12], say: 'On every card one look is the same for all and another one is different for all. Which looks these are names the jar.',
      draw(r, level) {
        const looks = [0, 1, 2], fig = maker(r, looks), values = [1, 2, 10, 12, 20, 21];
        return build(r, level, { kind: ['trays'], n: 3, looks, values, card: v => { const f = Math.floor(v / 10), g = v % 10, h = 3 - f - g, a = r.pick(V[f]), l = r.sample(V[g], 3), [x, y] = r.sample(V[h], 2), z = r.shuffle([x, x, y]); return l.map((b, i) => { const p = fig(f, a); p[g] = b; p[h] = z[i]; return p; }); }, brief: v => `${LOOK[Math.floor(v / 10)]} and ${LOOK[v % 10]}`, right: 'Alike in one thing, all different in another.', lead: 'One look alike, another all different' });
      } },
    { id: 'swap', lv: [11, 12], say: 'An old television swaps two shapes and leaves the others alone. You see one half of the swap, the rest follows.',
      draw(r, level) {
        const looks = level === 11 ? [0, 1] : [0, 1, 2], fig = maker(r, looks), values = []; for (let a = 0; a < 4; a++) for (let b = a + 1; b < 4; b++) values.push(a * 10 + b);
        const card = v => { const x = Math.floor(v / 10), y = v % 10, a = r.chance(0.6) ? r.pick([x, y]) : r.int(4), p = fig(0, a), q = p.slice(); q[0] = a === x ? y : a === y ? x : a; return [p, q]; };
        return build(r, level, { veil: looks.includes(1) ? 1 : undefined, kind: ['swap'], n: 2, looks, arrow: true, values, pure: false, card, two: 3, ok: j => j.some(c => c[0][0] === c[1][0]) && j.some(c => c[0][0] !== c[1][0]), lure: c => { const p = fig(), q = p.slice(); q[0] = r.int(4); return [p, q]; }, brief: v => `${W.word(0, Math.floor(v / 10))} and ${W.word(0, v % 10)}`, right: 'The old television swaps two and leaves the rest alone.', lead: 'In every jar two shapes swap, the others stay' });
      } }
  );
})();
