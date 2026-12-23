/* Ideas for Every jar its rule. `say` is what there is to find: the kind of rule. An idea gives the question (kind), the answers that four jars can give to it, and cards for each answer;
   build() fills three jars and the new one and keeps the puzzle only if no kind of rule as light as the true one, or up to 1 heavier, gives every jar a label of its own and puts other cards into the new one.
   From level 7 on the card in the new jar often allows two or three labels of the right kind; all but one are the rule of another jar. Who only looks at the new card can't know which. */
(function () {
  'use strict';
  const TR = globalThis.TR, W = TR.worlds.figures, cap = W.cap, P = TR.places.kinds, Q = P.Q, figs = Q.figs, LOOK = W.table.thing, span = n => Array.from({ length: n }, (_, i) => i), uniq = l => [...new Set(l)];
  const V = [[0, 1, 2, 3], [0, 1, 2], [0, 1, 2], [1, 2, 3, 4]], id = c => c.map(p => Array.isArray(p) ? p.join('') : '=' + p).join('.'), same = (a, b) => a.every((x, i) => !!x === !!b[i]), other = (r, l, ...no) => r.pick(l.filter(x => !no.includes(x))), copy = c => c.map(p => Array.isArray(p) ? p.slice() : p);
  const col = (c, f) => figs(c).map(p => p[f]), and = l => l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' and ' + l[l.length - 1];

  /* ---------- players without the kind: which cards would they put in? ---------- */
  const like = (a, b) => { const x = figs(a), y = figs(b); let s = 0; x.forEach((p, i) => { if (y[i]) for (let f = 0; f < 4; f++) s += p[f] === y[i][f]; }); return s; }, bag = (a, b) => { const y = figs(b).slice(); let s = 0; for (const p of figs(a)) { let t = -1, k = -1; y.forEach((q, i) => { const m = p.filter((v, f) => v === q[f]).length; if (m > t) { t = m; k = i; } }); if (k >= 0) { s += t; y.splice(k, 1); } } return s; };
  const best = (d, n, fn) => { const o = d.six.map((c, i) => [fn(c), i]).sort((a, b) => b[0] - a[0] || a[1] - b[1]).slice(0, n).map(x => x[1]); return d.six.map((_, i) => +o.includes(i)); }, first = f => d => d.six.map(c => +(figs(c)[0][f] === figs(d.one)[0][f])), jar = (d, l) => { const q = Q.library(d).find(x => l.every(j => Q.common(d, x.k, d.jars[j]).length === 1) && Q.pick(d, x.k)); return q ? Q.pick(d, q.k).six : d.six.map(() => 0); };
  /** What somebody could say about one card alone: which looks are alike, which are all different, which go up or down. */
  const alike = (d, c) => d.looks.filter(f => uniq(col(c, f)).length === 1).join(''), differ = (d, c) => d.looks.filter(f => uniq(col(c, f)).length === d.n).join(''), goes = (d, c) => d.looks.filter(f => f && d.n > 1).map(f => { const v = col(c, f); return v.every((x, i) => !i || x > v[i - 1]) ? f + '+' : v.every((x, i) => !i || x < v[i - 1]) ? f + '-' : ''; }).join(''), described = (...by) => d => d.six.map(c => +by.every(fn => fn(d, d.one) && fn(d, c) === fn(d, d.one)));
  P.guess = {
    'the same shape in front': first(0), 'the same filling in front': first(1), 'the same size in front': first(2), 'the same number in front': first(3),
    'the two most like it': d => best(d, 2, c => like(c, d.one)), 'the three most like it': d => best(d, 3, c => like(c, d.one)), 'the two most like it, any order': d => best(d, 2, c => bag(c, d.one)), 'the three most like it, any order': d => best(d, 3, c => bag(c, d.one)), 'the two least like it': d => best(d, 2, c => -bag(c, d.one)),
    'the three least like it': d => best(d, 3, c => -bag(c, d.one)), 'the two unlike the other jars': d => best(d, 2, c => -Math.max(...d.jars.flat().map(x => bag(c, x)))), 'the two most alike': d => { let t = -1, a = null; d.six.forEach((c, i) => d.six.forEach((x, j) => { if (j > i && bag(c, x) > t) { t = bag(c, x); a = [i, j]; } })); return d.six.map((_, i) => +a.includes(i)); },
    'new card alone: the same things alike': described(alike), 'new card alone: the same things all different': described(differ), 'new card alone: alike and different': described(alike, differ), 'new card alone: up and down': described(goes),
    'the rule of jar 1 alone': d => jar(d, [0]), 'the rule of jar 3 alone': d => jar(d, [2]), 'the rule of jars 1 and 2': d => jar(d, [0, 1]), 'the first two': d => d.six.map((_, i) => +(i < 2)), 'the last two': d => d.six.map((_, i) => +(i > 3))
  };
  const lucky = (d, a) => Object.keys(P.guess).some(g => g !== 'the rule of jars 1 and 2' && same(P.guess[g](d), a));

  /** o: { kind, n, looks, most, arrow, price, values: the answers that four jars can give (or a function that draws four, the new jar's last),
          card(v, at, q, must): a card with this answer; at: its place in jar q (undefined for a card on offer or in the new jar), must: a shape that has to be on it, elsewhere,
          pure: every card on offer allows only this answer (default true), loose: the cards of a jar may allow more, the three together don't · ok(jars): jars that may be shown,
          more: how many other jars' rules the new card allows as well, both(x, ys): such a card, taken(X, Y, jars, x, ys): the sentence that rules them out · link: one jar always has the shape of the new one, too, and the other way round,
          veil: a look that can lay a false scent, label(v), brief(v): the answer on the label and in the sentence at the end, lure(card, x, ys): another card that looks like it, two: how many belong, right, lead: the kind as a sentence, why(brief): if the sentence is built another way } */
  function build(r, level, o) {
    const d = { n: o.n, looks: o.looks, most: o.most || 1 }; if (o.arrow) d.arrow = true; if (o.price) d.price = true; const allow = c => Q.keys(d, o.kind, c), v = typeof o.values === 'function' ? o.values(r) : r.shuffle(o.values).slice(0, 4); if (!v || v.length < 4) return null; const x = v[3], own = c => allow(c).filter(y => v.includes(y)).length === 1;
    const draw = (val, taken, only, ...at) => { for (let i = 0; i < 40; i++) { const c = o.card(val, ...at); if (!c || taken.has(id(c))) continue; const a = allow(c); if (a.includes(val) && (!only || only(c, a))) { taken.add(id(c)); return c; } } return null; }, sole = (c, a) => a.length === 1;
    // a false scent: the first jar or the first two, and the card in the new one, are all of one filling as well; the others have cards of one filling and mixed ones, so neither “one filling” nor “one filling, or a mix” holds
    const f = o.veil, veil = f !== undefined && level > 2 && r.chance(level === 3 ? 0.35 : level === 4 ? 0.8 : 0.65) ? { v: r.shuffle(V[f]), n: r.pick([1, 2, 2]) } : null, paint = (c, y) => c.map(p => Array.isArray(p) ? p.map((z, g) => g === f ? y : z) : p), j0 = o.link ? r.int(3) : -1, mixed = c => uniq(col(c, f)).length > 1;
    // the card in the new jar. Two or three of the labels it allows: the others are the rules of other jars
    const taken = new Set(); let one = null, ys = []; if (o.more) { for (const l of r.shuffle(o.more > 1 ? [[0, 1], [0, 2], [1, 2]] : [[0], [1], [2]])) { ys = l.map(q => v[q]); for (let i = 0; i < 25 && !one; i++) { const c = o.both(x, ys), a = c ? allow(c) : []; if (c && a.length === ys.length + 1 && a.includes(x) && ys.every(y => a.includes(y))) one = c; } if (one) break; } if (!one) return null; } else { one = draw(x, taken, sole, undefined, 3, o.link ? v[j0] : undefined); if (!one) return null; }
    if (veil) one = paint(one, veil.v[2]); taken.add(id(one));
    const jars = [], old = new Set(); for (let q = 0; q < 3; q++) {
      let j = null; for (let i = 0; i < 10 && !j; i++) {
        const t = new Set(); let l = span(3).map(at => draw(v[q], t, o.loose || o.more ? null : sole, at, q, q === j0 ? x : undefined)); if (l.includes(null)) return null; if (veil && q < veil.n) l = l.map(c => paint(c, veil.v[q])); else if (veil) { l[0] = paint(l[0], r.pick(V[f])); if (!mixed(l[1]) && !mixed(l[2])) continue; }
        const c = Q.common(d, o.kind, l); if (c.length === 1 && c[0] === v[q] && uniq(l.map(id)).length === 3 && (!o.ok || o.ok(l, q))) j = r.shuffle(l);
      } if (!j) return null; jars.push(j); j.forEach(c => old.add(id(c))); }
    const t = o.two || r.pick([2, 2, 3]), yes = o.belong ? o.belong(x, one) : span(t).map(() => draw(x, taken, o.pure === false ? null : own)); if (yes.includes(null) || uniq(yes.map(id).concat(id(one))).length <= t || yes.some(c => !allow(c).includes(x))) return null; yes.forEach(c => taken.add(id(c)));
    // the others have another answer: some follow the rules that the new card allows as well, most of them look much like the card in the jar, one looks less like it than those that belong, so that likeness says nothing either way
    const near = c => bag(c, one) + like(c, one) * 0.5, no = []; for (let i = 0; i < 150 && no.length < 26; i++) { let c = o.lure && r.chance(0.6) ? o.lure(one, x, ys) : o.card(r.pick(v)); if (c && veil && r.chance(0.35)) c = paint(c, veil.v[2]); if (i === 110 && no.length > 7) break; if (!c || taken.has(id(c)) || (i < 110 && old.has(id(c)))) continue; const a = allow(c); if (!a.length || a.includes(x)) continue; taken.add(id(c)); no.push([c, bag(c, one), near(c) + r() * 2.5, a.some(y => ys.includes(y))]); }
    if (no.length < 6 - t) return null; no.sort((a, b) => b[2] - a[2]); const low = Math.min(...yes.map(c => bag(c, one))), scent = ys.length ? no.filter(a => a[3]).slice(0, 2) : [], rest = no.filter(a => !scent.includes(a)); if (ys.length && !scent.length) return null;
    const need = 6 - t - scent.length, far = need > 0 ? r.shuffle(rest.slice(need)).find(a => a[1] < low) || rest[rest.length - 1] : null, out = scent.concat(need > 0 ? rest.filter(a => a !== far).slice(0, need - 1).concat([far]) : []); if (out.length !== 6 - t || out.includes(undefined)) return null;
    const all = r.shuffle(yes.map(c => [c, 1]).concat(out.map(a => [a[0], 0]))), answer = all.map(a => a[1]);
    Object.assign(d, { jars, one, six: all.map(a => a[0]), kind: o.kind }); d.looks = [0, 1, 2, 3].filter(g => uniq(jars.flat().concat([one], d.six).flatMap(c => col(c, g))).length > 1); if (o.looks.some(g => !d.looks.includes(g))) return null;
    const mine = Q.says(d, o.kind); if (!mine || !same(mine, answer) || Q.rival(d, o.kind, answer)) return null;
    if (lucky(d, answer) && !r.chance(level < 3 ? 0.5 : level < 5 ? 0.3 : 0.12)) return null; if (level > 4 && same(P.guess['the rule of jars 1 and 2'](d), answer) && !r.chance(0.5)) return null;
    // the wrong door: the right kind with a rule that another jar has already, or a kind that says something else about the new jar and gets past the first one
    const weight = Q.weight(d, o.kind), size = q => q.six.filter(Boolean).length, doors = Q.views(d, 0, Math.max(weight, 2.5) + 0.5).filter(q => q.stop < 3 && size(q) < 4 && q.six.some((y, i) => y && !answer[i])).sort((a, b) => TR.same(b.k, o.kind) - TR.same(a.k, o.kind) || (b.stop - a.stop) * 0.9 + a.w - b.w); if (level > 4 && !doors.some(q => q.stop > 0 || TR.same(q.k, o.kind)) && !r.chance(0.4)) return null;
    const brief = v.map(y => o.brief ? o.brief(y) : Q.label(d, o.kind, y)), at = ys.map(y => v.indexOf(y) + 1).sort(), Y = at.map(i => brief[i - 1]); d.labels = v.map(y => o.label ? o.label(y) : Q.label(d, o.kind, y)); const item = { ask: P.ASK, data: d, answer, trap: null };
    d.right = ys.length ? o.taken(brief[3], Y, at, x, at.map(i => v[i - 1])) : typeof o.right === 'function' ? o.right(d.labels[3], x) : o.right; d.why = o.why ? o.why(brief) : `${o.lead}: ${brief.slice(0, 3).join(', ')}. ${ys.length ? `The new one can’t be jar ${at.join(' or ')} again, so` : 'In the new one'}: ${brief[3]}.`;
    for (const q of doors) { d.door = [q.k, q.v]; const a = Q.reason(item, q.six); if (a.end === 'breaks' && TR.same([a.q.k, a.q.v], d.door)) { item.trap = { move: 'fits', answer: q.six }; break; } delete d.door; } return item;
  }
  P.build = build;
  /** The jars that have the other rules: "Jar 2 has" or "Jars 1 and 2 have". */
  const jarsHave = (at, verb, verbs) => at.length > 1 ? `Jars ${at.join(' and ')} ${verbs}` : `Jar ${at[0]} already ${verb}`;

  /* ---------- cards ---------- */
  /** A figure: the looks in `vary` differ, the others are fixed for the puzzle. */
  const maker = (r, vary, sets) => { const S = sets || V, fix = [r.int(4), r.pick([0, 2]), 2, 1]; return (f, v) => { const p = fix.map((x, g) => vary.includes(g) ? r.pick(S[g]) : x); if (f !== undefined) p[f] = v; return p; }; };
  const turn = (r, c, sets) => { const x = copy(c), k = r.int(figs(x).length), f = r.pick(sets[1]); x[k][f] = r.pick(sets[0][f]); return x; };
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
        return build(r, level, { kind: ['at', -1, 3], n: 2, looks, most: 4, arrow: true, values: V[3], card, two: 2, lure: c => { const x = copy(c); x[1][3] = r.range(1, 4); return x; }, label: v => ['', 'once', 'twice', '3 times', '4 times'][v], brief: v => TIMES[v], right: (l, v) => `Call what you like: this cave answers ${TIMES[v]}.`, lead: 'Every jar is a cave that answers a fixed number of times' });
      } },
    { id: 'couple', lv: [1, 3], say: 'In every jar it is always the same two shapes, in any order.',
      draw(r, level) {
        const looks = level < 3 ? [0, 1] : [0, 1, 2], fig = maker(r, looks, level === 1 ? [V[0], [0, 2], V[2], V[3]] : V), pairs = []; for (let a = 0; a < 4; a++) for (let b = a + 1; b < 4; b++) pairs.push('' + a + b);
        return build(r, level, { veil: 1, kind: ['set', 0], n: 2, looks, values: pairs, card: v => r.shuffle(v.split('').map(x => fig(0, +x))), ok: j => uniq(j.map(c => c[0][0])).length > 1, brief: v => v.split('').map(x => W.word(0, +x)).join(' and '), right: 'Some couples are never seen apart.', lead: 'Every jar has its own couple' });
      } },
    { id: 'first', lv: [2, 4], say: 'Only the first one (or the last one) counts: it names the jar. That a shape is always there is not enough.',
      draw(r, level) {
        const looks = level === 2 ? [0, 1] : [0, 1, 2], fig = maker(r, looks), k = level === 2 ? 0 : r.pick([0, -1]), n = 3, at = k ? n - 1 : 0;
        return build(r, level, { veil: 1, kind: ['at', k, 0], n, looks, values: V[0], link: true, card: (v, i, q, must) => { const c = span(n).map(() => fig()); c[at][0] = v; if (must !== undefined) c[other(r, span(n), at)][0] = must; return c; }, lure: c => { const x = copy(c); return r.chance(0.5) ? r.shuffle(x) : turn(r, x, [V, [0]]); }, brief: v => W.word(0, v), right: `The ${k ? 'last' : 'first'} one gives the jar its name.`, lead: `Every jar ${k ? 'ends' : 'starts'} with one shape` });
      } },
    { id: 'seat', lv: [3, 5], say: 'The one that stands out has a fixed place in every jar, whoever it is.',
      draw(r, level) {
        const f = r.pick([1, 2]), v = 2, looks = level === 3 ? [0, f] : [0, 1, 2], fig = maker(r, looks), n = 4;
        return build(r, level, { veil: f === 2 && level > 3 ? 1 : undefined, kind: ['seat', f, v], n, looks, values: [0, 1, 2, 3], card: k => span(n).map(i => fig(f, i === k ? v : level > 3 ? r.pick([0, 1]) : 0)), lure: c => { const x = copy(c), a = x.findIndex(p => p[f] === v), b = other(r, span(n), a); [x[a], x[b]] = [x[b], x[a]]; return x; }, brief: k => PLACE[k], right: 'The seat stays, whoever sits on it.', lead: `The ${f === 1 ? 'full' : 'big'} one has a fixed place in every jar` });
      } },
    { id: 'howmany', lv: [3, 6], say: 'Every jar has its own number of full ones (or of circles). Where they stand does not matter.',
      draw(r, level) {
        const f = level < 5 ? 1 : 0, v = f ? 2 : r.int(4), n = level === 3 ? 3 : 4, looks = [0, 1], fig = maker(r, looks), rest = V[f].filter(x => x !== v && (f === 0 || level > 3 || x === 0));
        return build(r, level, { veil: f ? undefined : 1, kind: ['num', f, v], n, looks, values: span(4), card: k => r.shuffle(span(n)).map(i => fig(f, i < k ? v : r.pick(rest))), lure: c => turn(r, c, [level === 3 ? [V[0], [0, 2]] : V, [f]]), brief: k => k ? W.nums(k) : 'none', right: l => `${cap(l)}, every time.`, lead: `Every jar has its own number of ${f ? 'full ones' : W.word(0, v) + 's'}` });
      } },
    { id: 'sum', lv: [5, 6], say: 'Both numbers move, and together they are always the same.',
      draw(r, level) {
        const looks = level === 5 ? [0, 3] : [0, 1, 3], fig = maker(r, looks);
        return build(r, level, { veil: level > 5 ? 1 : 0, kind: ['sum'], n: 2, looks, most: 4, values: [3, 4, 5, 6, 7], card: v => { const a = r.pick(V[3].filter(x => v - x > 0 && v - x < 5)); return [fig(3, a), fig(3, v - a)]; }, ok: j => uniq(j.map(c => c[0][3])).length > 1, lure: c => { const x = copy(c); x[r.int(2)][3] = r.range(1, 4); return x; }, brief: k => W.nums(k), right: l => `${cap(l)}. The seller can count.`, lead: 'Every jar has its own number in all' });
      } },
    { id: 'gap', lv: [5, 7], say: 'Not how many there are, but how many more there are on one side.',
      draw(r, level) {
        const looks = level === 5 ? [0, 3] : [0, 1, 3], fig = maker(r, looks);
        return build(r, level, { veil: level > 5 ? 1 : 0, kind: ['gap'], n: 2, looks, most: 4, values: [-2, -1, 0, 1, 2], card: v => { const a = r.pick(V[3].filter(x => x + v > 0 && x + v < 5)); return [fig(3, a), fig(3, a + v)]; }, ok: j => uniq(j.map(c => c[0][3])).length > 1, lure: c => { const x = copy(c); if (r.chance(0.4)) return [x[1], x[0]]; x[r.int(2)][3] = r.range(1, 4); return x; }, right: 'The step stays the same, wherever it starts.', lead: 'From left to right every jar makes its own step' });
      } },
    { id: 'missing', lv: [6, 8], say: 'What is never there tells the jar. One card can miss two shapes; only one is missing on all of them.',
      draw(r, level) {
        const looks = [0, 1], fig = maker(r, looks), n = 4, thin = level === 6 ? 1 : 2, of = (v, k) => { const l = r.sample(V[0].filter(x => x !== v), k); return r.shuffle(l.concat(span(n - k).map(() => r.pick(l)))).map(x => fig(0, x)); };
        return build(r, level, { veil: 1, kind: ['miss', 0], n, looks, values: V[0], loose: true, pure: true, more: level > 7 ? 1 : 0, both: (x, ys) => { const l = V[0].filter(s => s !== x && !ys.includes(s)); return r.shuffle(l.concat(r.pick(l), r.pick(l))).map(s => fig(0, s)); }, card: (v, at) => of(v, at === undefined ? 3 : at < thin ? 2 : 3), lure: c => turn(r, c, [V, [0]]), brief: v => 'no ' + W.word(0, v), right: 'What is not there gave it away.', taken: (X, Y, at) => `“${cap(Y[0])}” is jar ${at[0]} already. So here it is “${X}”.`, lead: 'In every jar one shape is never there' });
      } },
    { id: 'copier', lv: [7, 8], say: 'Every copier has one fault: the same thing always comes out different. Other things go wrong now and then.',
      draw(r, level) {
        const looks = [0, 1, 2, 3], S = level === 7 ? [V[0], [0, 2], [0, 2], [1, 2]] : [V[0], V[1], [1, 2], [1, 2]], fig = maker(r, looks, S), thick = level === 7 ? 1 : 2, print = l => { const p = fig(), q = p.slice(); for (const f of l) q[f] = other(r, S[f], p[f]); return [p, q]; };
        return build(r, level, { kind: ['change'], n: 2, looks, most: 2, arrow: true, values: looks, more: level === 7 ? 1 : r.pick([1, 2]), both: (x, ys) => print([x, ...ys]), card: (v, at) => print(at !== undefined && at < thick ? [v, other(r, looks, v)] : [v]), lure: (c, x, ys) => print([r.chance(0.6) ? r.pick(ys) : other(r, looks, x)]), brief: f => LOOK[f],
          taken: (X, Y, at) => `${jarsHave(at, `gets the ${Y[0]} wrong`, `have ${and(Y)}`)}. This one gets the ${X} wrong.`, lead: 'Every copier always gets one thing wrong' });
      } },
    { id: 'boss', lv: [8, 9], say: 'Only the biggest one (or the smallest) counts, wherever it stands. That a shape is always there is not enough.',
      draw(r, level) {
        const looks = level === 8 ? [0, 2] : [0, 1, 2], fig = maker(r, looks), s = r.pick([1, 1, -1]), g = 0, top = s > 0 ? 2 : 0;
        return build(r, level, { veil: looks.includes(1) ? 1 : undefined, kind: ['boss', s, g], n: 3, looks, values: V[g], link: true, card: (v, at, q, must) => { const z = r.shuffle(r.pick(s > 0 ? [[2, 1, 0], [2, 1, 1], [2, 0, 0], [2, 1, 0]] : [[0, 1, 2], [0, 1, 1], [0, 2, 2], [0, 1, 2]])), k = z.indexOf(top), c = z.map(x => fig(2, x)); c[k][g] = v; if (must !== undefined) c[other(r, span(3), k)][g] = must; return c; },
          lure: c => { const x = copy(c), z = x.map(p => p[2]), y = r.shuffle(z); x.forEach((p, i) => { p[2] = y[i]; }); return x; }, brief: v => W.word(0, v), right: s > 0 ? 'The boss gives the jar its name.' : 'The little one gives the jar its name.', lead: `In every jar the ${s > 0 ? 'biggest' : 'smallest'} one has one shape` });
      } },
    { id: 'variety', lv: [8, 9], say: 'Every jar has its own number of different shapes. Which shapes they are does not matter.',
      draw(r, level) {
        const looks = level === 8 ? [0] : [0, 1], fig = maker(r, looks), n = 4, of = k => { const s = r.sample(V[0], k), l = s.concat(span(n - k).map(() => r.pick(s))); return r.shuffle(l); };
        return build(r, level, { veil: looks.includes(1) ? 1 : undefined, kind: ['many', 0], n, looks, values: [1, 2, 3, 4], card: k => of(k).map(x => fig(0, x)), lure: c => turn(r, c, [V, [0]]), right: 'Count the kinds, not the heads.', lead: 'Every jar has its own number of different shapes' });
      } },
    { id: 'common', lv: [9, 10], say: 'The two on a card always have the same thing in common, and in every jar it is another one.',
      draw(r, level) {
        const looks = [0, 1, 2, 3], S = level === 9 ? [V[0], [0, 2], [0, 2], [1, 2]] : [V[0], V[1], [1, 2], [1, 2]], fig = maker(r, looks, S), thick = level === 9 ? 1 : 2, two = l => { const p = fig(); return [p, p.map((x, f) => l.includes(f) ? x : other(r, S[f], x))]; };
        return build(r, level, { kind: ['share'], n: 2, looks, most: 2, values: looks, more: level === 9 ? 1 : r.pick([1, 2]), both: (x, ys) => two([x, ...ys]), card: (v, at) => two(at !== undefined && at < thick ? [v, other(r, looks, v)] : [v]), lure: (c, x, ys) => two([r.chance(0.6) ? r.pick(ys) : other(r, looks, x)]), brief: f => LOOK[f],
          taken: (X, Y, at) => `${jarsHave(at, `has the ${Y[0]}`, `have ${and(Y)}`)}. So here it is the ${X}.`, lead: 'In every jar the two always share one thing' });
      } },
    { id: 'way', lv: [9, 10], say: 'From left to right one look always goes the same way, and every jar has its own direction.',
      draw(r, level) {
        const looks = [0, 1, 2, 3], S = [V[0], [0, 2], V[2], [1, 2, 3]], fig = maker(r, looks, S), go = l => { const p = fig(), q = fig(); if (level === 9) q[0] = p[0]; for (const z of l) { const f = Math.floor(z / 10), [a, b] = r.sample(S[f], 2).sort(); p[f] = z % 10 ? a : b; q[f] = z % 10 ? b : a; } return [p, q]; };
        return build(r, level, { kind: ['way'], n: 2, looks, most: 3, values: q => { const [a, b, c] = q.shuffle([1, 2, 3]), up = f => f * 10 + q.int(2), x = up(a), y = up(b), z = up(c), rest = [10, 11, 20, 21, 30, 31].filter(k => ![x, y, z].includes(k)); return q.shuffle([y, z, q.pick(rest)]).concat(x); }, more: level === 9 ? 1 : 2, both: (x, ys) => { const c = go([x, ...ys]); for (const f of [1, 2, 3]) if (![x, ...ys].some(z => Math.floor(z / 10) === f)) c[1][f] = c[0][f]; return c; },
          card: v => go([v]), loose: true, ok: j => uniq(j.map(c => c.map(p => p.slice(1).join('')).join('>'))).length > 2, lure: (c, x, ys) => go([r.chance(0.6) ? r.pick(ys) : x % 10 ? x - 1 : x + 1]), brief: v => Q.label({}, ['way'], v),
          taken: (X, Y, at) => at.length > 1 ? `“${cap(Y[0])}” and “${Y[1]}” are jars ${at.join(' and ')}. So here: “${X}”.` : `“${cap(Y[0])}” is jar ${at[0]} already. So here it is “${X}”.`, lead: 'From left to right every jar goes its own way' });
      } },
    { id: 'price', lv: [10, 11], say: 'The price counts something, and in every shop it is something else.',
      draw(r, level) {
        const looks = [0, 1, 2], S = [V[0], level === 10 ? [0, 2] : V[1], [0, 2], [1]], fig = maker(r, looks, S), n = 3, values = [0, 1, 2, 3].concat(S[1].map(x => 10 + x), [20, 22]), tag = (c, v) => { const f = Math.floor(v / 10), k = c.filter(p => p[f] === v % 10).length; return k ? c.concat(k) : null; };
        return build(r, level, { kind: ['price'], n, looks, price: true, values: q => { const l = q.shuffle(values).slice(0, 4); return uniq(l.map(v => Math.floor(v / 10))).length < 2 ? null : l; }, loose: true, more: level === 10 ? 1 : r.pick([1, 2]), both: x => tag(span(n).map(() => fig()), x), card: v => tag(span(n).map(() => fig()), v), lure: (c, x, ys) => tag(span(n).map(() => fig()), r.pick(ys)), brief: v => Q.label({}, ['price'], v),
          taken: (X, Y, at) => `${jarsHave(at, `counts the ${Y[0]}`, `count ${and(Y)}`)}. Here ${X} cost money.`, lead: 'Every shop counts something else' });
      } },
    { id: 'odd', lv: [11, 12], say: 'One always stands out by the same thing, and in every jar it is another thing. Others may stand out as well, now and then.',
      draw(r, level) {
        const looks = [0, 1, 2, 3], S = [V[0], V[1], [1, 2], [1, 2]], fig = maker(r, looks, S), n = 3, thick = level === 11 ? 1 : 2, row = l => { const p = fig(), c = span(n).map(() => p.slice()), at = r.shuffle(span(n)); l.forEach((f, i) => { c[at[i]][f] = other(r, S[f], p[f]); }); return c; };
        return build(r, level, { kind: ['stands'], n, looks, most: 2, values: looks, more: level === 11 ? 1 : r.pick([1, 2]), both: (x, ys) => row([x, ...ys]), card: (f, at) => row(at !== undefined && at < thick ? [f, other(r, looks, f)] : [f]), lure: (c, x, ys) => row([r.chance(0.6) ? r.pick(ys) : other(r, looks, x)]), brief: f => LOOK[f],
          taken: (X, Y, at) => `${jarsHave(at, `has the ${Y[0]}`, `have ${and(Y)}`)}. So here it is the ${X}.`, lead: 'In every jar one stands out by the same thing' });
      } },
    { id: 'trays', lv: [11, 12], say: 'On every card one look is the same for all and another one is different for all. Which looks these are names the jar.',
      draw(r, level) {
        const looks = [0, 1, 2], fig = maker(r, looks), values = [1, 2, 10, 12, 20, 21], lay = (al, di) => { const l = span(3).map(() => fig()); for (const f of looks) { const a = r.sample(V[f], al.includes(f) ? 1 : di.includes(f) ? 3 : 2), z = al.includes(f) ? [a[0], a[0], a[0]] : di.includes(f) ? a : r.shuffle([a[0], a[0], a[1]]); l.forEach((p, i) => { p[f] = z[i]; }); } return l; }, thick = level === 11 ? 1 : 2;
        return build(r, level, { kind: ['trays'], n: 3, looks, values, more: 1, both: (x, ys) => { const s = [x, ...ys], al = uniq(s.map(v => Math.floor(v / 10))), di = uniq(s.map(v => v % 10)); return al.some(f => di.includes(f)) ? null : lay(al, di); }, card: (v, at) => { const f = Math.floor(v / 10), g = v % 10, h = 3 - f - g; return at !== undefined && at < thick ? r.chance(0.5) ? lay([f, h], [g]) : lay([f], [g, h]) : lay([f], [g]); },
          lure: (c, x, ys) => { const v = r.chance(0.6) ? r.pick(ys) : other(r, values, x); return lay([Math.floor(v / 10)], [v % 10]); }, taken: (X, Y, at, x, ys) => x % 10 === ys[0] % 10 ? `Jar ${at[0]} already has the same ${LOOK[Math.floor(ys[0] / 10)]}. So here it is the same ${LOOK[Math.floor(x / 10)]}.` : `In jar ${at[0]} the ${LOOK[ys[0] % 10]}s all differ already. So here the ${LOOK[x % 10]}s do.`,
          brief: v => `same ${LOOK[Math.floor(v / 10)]}, all ${LOOK[v % 10]}s different`, why: b => `In every jar one look is always the same, another always all different. In the new one: ${b[3]}.` });
      } },
    { id: 'swap', lv: [11, 12], say: 'An old television swaps two shapes and leaves the others alone. You see one half of the swap, the rest follows.',
      draw(r, level) {
        const looks = level === 11 ? [0, 1] : [0, 1, 2], fig = maker(r, looks), values = [], half = r.int(3); for (let a = 0; a < 4; a++) for (let b = a + 1; b < 4; b++) values.push(a * 10 + b);
        const show = (v, a) => { const x = Math.floor(v / 10), y = v % 10, p = fig(0, a), q = p.slice(); q[0] = a === x ? y : a === y ? x : a; return [p, q]; }, ends = v => [Math.floor(v / 10), v % 10], rest = v => V[0].filter(s => !ends(v).includes(s)), calm = v => r.pick(rest(v));      // two of the three jars show both ways, the third one only one
        return build(r, level, { veil: looks.includes(1) ? 1 : undefined, kind: ['swap'], n: 2, looks, arrow: true, values, loose: true, pure: false, card: (v, at, q) => show(v, at === undefined ? r.pick(ends(v)) : at === 0 ? ends(v)[q % 2] : at === 1 && q !== half ? ends(v)[1 - q % 2] : at === 1 ? rest(v)[0] : q === half ? rest(v)[1] : calm(v)), two: 3, belong: (v, one) => { const a = one[0][0], b = one[1][0]; return [show(v, b), show(v, calm(v)), show(v, r.pick([a, b, calm(v)]))]; },
          lure: c => { const p = fig(), q = p.slice(); q[0] = r.int(4); return [p, q]; }, brief: v => `${W.word(0, Math.floor(v / 10))} and ${W.word(0, v % 10)}`, right: 'The old television swaps two and leaves the rest alone.', lead: 'In every jar two shapes swap, the others stay' });
      } }
  );
})();
