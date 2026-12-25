/* Ideas for Who has what. An idea starts from a finished table and says true things about it; `deal` keeps trying until exactly one table fits
   (from level 5 on, one puzzle in six has fields that can’t be known), every sentence is needed (or exactly one can be spared, in one puzzle out of three), and the habit goes wrong. */
(function () {
  'use strict';
  const TR = globalThis.TR, P = TR.places.who, W = TR.who, L = TR.lineup, range = L.range, list = L.list, NUM = L.num;
  const name = (d, p) => d.people[p].name, names = (d, l) => list(l.map(p => name(d, p))), the = (d, k, x) => (['left', 'shells', 'platform', 'door'].includes(d.kinds[k].id) ? '' : 'the ') + W.word(d, k, x);
  const ORD = ['', 'first', 'second', 'third', 'fourth', 'fifth'];
  /** A row that says who gets what. */
  const row = (r, n, m) => r.sample(range(m || n), n);
  const inv = (T, k, x) => T[k].indexOf(x);
  const other = (r, n, ...not) => r.pick(range(n).filter(p => !not.includes(p)));

  /* ---------- what is settled by crossing out alone: somebody with one thing left, or a thing with one person left ---------- */
  function single(d, rule) {
    const n = d.people.length, m = d.kinds[0].things.length, out = range(n).map(() => range(m).map(() => null));      // why this person can't have this thing
    for (const c of d.clues) { if (c.k) continue; if (c.t === 'has') range(m).forEach(x => { if (x !== c.x) out[c.p][x] = 'has'; }), range(n).forEach(p => { if (p !== c.p) out[p][c.x] = 'taken'; }); if (c.t === 'not') out[c.p][c.x] = 'not'; if (c.t === 'loves' || c.t === 'nor') c.xs.forEach(x => { out[c.p][x] = c.t; }); if (c.t === 'fans') c.ps.forEach(p => { out[p][c.x] = 'loves'; }); if (c.t === 'noown' && rule) range(n).forEach(p => { out[p][p] = 'own'; }); if (c.t === 'do' && !c.k) out[c.p][c.x] = 'do'; }
    const given = p => d.clues.some(c => c.t === 'has' && c.p === p && !c.k), found = [];
    range(n).forEach(p => { if (given(p)) return; const l = range(m).filter(x => !out[p][x]); if (l.length === 1) found.push({ p, x: l[0], by: 'person', out: out[p] }); });
    range(m).forEach(x => { if (d.clues.some(c => c.t === 'has' && c.x === x && !c.k)) return; const l = range(n).filter(p => !out[p][x]); if (l.length === 1) found.push({ p: l[0], x, by: 'thing', out: range(n).map(p => out[p][x]) }); });
    return found[0] || null;
  }

  /** One more true sentence that isn't needed. */
  const extra = (r, b) => { const k = r.int(b.d.kinds.length), p = r.int(b.n); return { t: 'not', k, p, x: r.pick(range(b.d.kinds[k].things.length).filter(x => x !== b.T[k][p])) }; };

  /** How many tables are left for somebody who skips every sentence with a “not” in it? (9 if there is none, or nothing else) */
  const nay = d => { const says = range(d.clues.length).filter(i => !d.clues[i].rule), nots = says.filter(i => ['not', 'nor', 'untie', 'notat', 'uncross', 'wasnot', 'nownot'].includes(d.clues[i].t) || d.clues[i].t === 'line' && d.clues[i].c.t === 'apart' || d.clues[i].t === 'crosses' && !d.clues[i].n); return nots.length && nots.length < says.length ? nots : null; };
  const bare = d => { const l = nay(d); return l ? W.count(d, l) : 9; };

  /** Adds true sentences until one table is left, then takes out what isn't needed. At most `most` stay; open: one of them is dropped again. best: of so many sentences the one that says most is taken. */
  function grow(r, d, base, make, most, open, tries = 16, best = 1) {
    const e = Object.assign({}, d, { clues: base.slice() }), without = c => Object.assign({}, e, { clues: e.clues.filter(x => x !== c) }); let left = W.count(e);
    for (let i = 0; i < tries && left > 1; i++) { let c = make(i, e.clues); for (let j = 1, k = 0; j < best; j++) { const o = make(i, e.clues), q = W.count(Object.assign({}, e, { clues: e.clues.concat(o) })); if (!k) k = W.count(Object.assign({}, e, { clues: e.clues.concat(c) })); if (q < k) { c = o; k = q; } } if (!c || e.clues.some(x => TR.same(x, c))) continue; e.clues.push(c); const k = W.count(e); if (k === left) e.clues.pop(); left = k; }
    if (left !== 1) return null; for (const c of r.shuffle(e.clues.filter(x => !base.includes(x)))) if (W.count(without(c)) === 1) e.clues = without(c).clues;
    if (open) e.clues = without(r.pick(e.clues.filter(x => !x.rule))).clues; return e.clues.filter(x => !x.rule).length <= most ? e.clues : null;
  }

  /** The three stages of a held-back idea: levels 3 and 4, 5 to 7, 8 and 9. From one to the next there is more on the table and more to put together. */
  const stage = l => l < 5 ? 1 : l < 8 ? 2 : 3, at = (l, ...x) => x[stage(l) - 1];
  /** How hard a held-back puzzle is among those of its stage: 0.5 is the middle, [tables left after the two sentences that say most, how many sentences there are]. */
  const middle = (two, many, open, [left, some]) => 0.5 + 0.07 * Math.log2(Math.max(1, two) / left) + 0.08 * (many - some) + (open ? 0.12 : 0);

  /* o: { n, kinds(r, level) → [{ id, things }], many, make(r, b) → { clues (first the rules), r: roles, … goes into the data } , trap(d, answer, roles, r) → table | null, why(d, answer, roles), key, ask, open: how often a field can’t be known (0 … 1, or level → that), least: so many tables are left at least when one sentence is left out, spare: false = never one more sentence than needed, skip: how likely the right table is at most, when one sentence is left out and the rest is guessed, extra(r, b) → such a sentence, check, mid: held back: the middle of each stage, see above } */
  function deal(o) {
    return function (r, level) {
      const n = typeof o.n === 'function' ? o.n(level) : o.n, open = level >= 5 && r.chance(o.open === undefined ? 0.19 : typeof o.open === 'function' ? o.open(level) : o.open), spare = level >= 5 && o.spare !== false && r.chance(1 / 3), folk = L.people(r, n);
      for (let t = 0; t < 400; t++) {
        const kinds = o.kinds(r, level, folk), T = kinds.map(k => row(r, n, k.things.length)), d = { people: folk.map(x => Object.assign({}, x, { has: [] })), kinds, clues: [] }, m = o.make(r, { d, T, n, level, open });
        if (!m || m.clues.some(c => !c)) continue;
        const { clues, r: roles } = m, more = Object.assign({}, m); delete more.clues; delete more.r; Object.assign(d, more);
        d.clues = clues.filter(c => c.rule).concat(r.shuffle(clues.filter(c => !c.rule))); if (new Set(d.clues.map(c => JSON.stringify(c))).size < d.clues.length) continue;
        const sols = W.solve(d), some = sols.length ? W.marks(sols) : null; if (!sols.length) continue;
        if (open ? sols.length < 2 || sols.length > 4 || !some.some(q => q.some(x => x !== '?')) || some.flat().filter(x => x !== '?').length < 2 && d.kinds.length === 1 && n > 3 && !o.lone : sols.length !== 1) continue;
        const answer = some, needed = range(d.clues.length).filter(i => !d.clues[i].rule).map(i => W.count(d, i)); if (o.spare !== false && needed.includes(sols.length)) continue;
        if (level > 3 && t < 250 && !open && TR.sum(needed.map(k => 1 / k)) / needed.length > (o.skip || 0.4)) continue;      // whoever leaves out a sentence has too many tables left to guess
        if (o.least && !open && Math.min(...needed) < o.least) continue;
        if (d.clues.some(c => c.t === 'if')) { const l = W.space(d).filter(T => d.clues.every(c => c.t === 'if' ? W.val(d, c.a, T) === W.val(d, c.b, T) : W.val(d, c, T))); if (l.length && !TR.same(W.marks(l), some)) continue; }      // whoever reads “if” as “exactly if” must not find something else
        if (level > 4 && t < 250 && !open && (bare(d) < 3 || nay(d) && TR.same(W.solve(d, nay(d))[0], some) && r.chance(0.75))) continue;      // and whoever skips every “not”, too
        if (!W.fits(d)) continue;
        for (let i = 0; spare && i < 4; i++) { const c = (o.extra || extra)(r, { d, T: r.pick(sols), n, level }), e = Object.assign({}, d, { clues: d.clues.concat(c) }); if (d.clues.some(x => TR.same(x, c) || W.implies(d, x, c)) || W.count(e) !== sols.length || !open && bare(e) < 3 || !W.fits(e)) continue; d.clues.splice(r.range(d.clues.filter(x => x.rule).length, d.clues.length), 0, c); break; }
        if (o.rule && d.clues.some((c, i) => c.rule && W.count(d, i) === sols.length)) continue;                      // the rule has to be needed
        if (o.check && !o.check(d, answer, roles, level, r)) continue;
        const trap = o.trap ? o.trap(d, answer, roles, r) : null, wrong = trap && !W.solve(d).some(q => TR.same(q, trap)); if (trap === undefined || o.need && t < 300 && !wrong && r.chance(o.need)) continue;
        const why = open ? unknown(d, answer) : o.why(d, answer, roles); if (!why) continue;
        const ps = range(d.clues.length).filter(i => !d.clues[i].rule), rules = range(d.clues.length).filter(i => d.clues[i].rule), two = ps.length < 2 ? sols.length : Math.min(...ps.flatMap((i, x) => ps.slice(x + 1).map(j => W.count(d, ps.filter(k => k !== i && k !== j)))));
        d.key = o.key ? o.key(d, roles) : rules; d.why = why;
        return { ask: typeof o.ask === 'function' ? o.ask(d) : o.ask || 'Who has what?', data: d, answer, trap: wrong ? { move: 'fits', answer: trap } : null, d: TR.clamp(o.mid ? middle(two, ps.length, open, o.mid[stage(level) - 1]) : 0.12 + 0.13 * Math.log2(Math.max(1, two)) + (open ? 0.2 : 0) + ps.length * 0.04, 0.05, 0.95) };
      }
      return null;
    };
  }
  /** What is the same in every table that fits. */
  function unknown(d, a) {
    const sure = a.flatMap((q, k) => q.map((x, p) => x === '?' ? null : d.kinds[k].id === 'parcel' ? `${name(d, p)}’s parcel is at ${name(d, x)}’s` : W.plain(d, { t: 'has', k, p, x }).replace(/\.$/, '')).filter(Boolean));
    return sure.join(' and ').split(' ').length > 10 ? 'More than one table fits everything. Where they differ, nothing can be known. The rest is the same in all of them.' : `More than one table fits everything. Only this is the same in all of them: ${list(sure)}.`;
  }
  const add = (id, lv, saying, o) => P.ideas.push(Object.assign({ id, lv, say: saying, draw: deal(o) }, o.held ? o.spare ? { held: true, spare: true } : { held: true } : {}));
  const pick = (r, id, n) => ({ id, things: r.sample(W.kinds[id].things, n) }), first = (id, n) => ({ id, things: W.kinds[id].things.slice(0, n) });
  /** A full row in which some places are already set (null: free). The rest is filled from the left. */
  const fill = (q, m) => { const out = q.slice(), left = range(m || q.length).filter(x => !out.includes(x)); return out.map(x => x === null ? left.shift() : x); };

  /* ---------- traces ---------- */
  add('cups', [1, 3], 'A used cup tells two things about whoever drank from it. Two things name one person.', {
    n: l => l === 1 ? 3 : 4, kinds: (r, l) => [{ id: r.pick(['cup', 'plate', 'glass', 'boots']), things: null }].map(k => ({ id: k.id, things: r.sample(['00', '01', '10', '11'], l === 1 ? 3 : 4).map(v => k.id + ':' + v) })),
    ask: d => ({ cup: 'They have left. Whose cup is which?', plate: 'They have left. Whose plate is which?', glass: 'They have left. Whose glass is which?', boots: 'Boots at the door. Whose are which?' })[d.kinds[0].id],
    make(r, b) {
      const { d, T, n, level } = b, mark = (p, f) => +d.kinds[0].things[T[0][p]].split(':')[1][f], feat = (p, f) => ({ t: 'feat', p, f, on: mark(p, f) }), only = f => ({ t: 'only', f, ps: r.shuffle(range(n).filter(p => mark(p, f))) }), all = r.shuffle(range(n).flatMap(p => [feat(p, 0), feat(p, 1)]));
      if (level === 1) return { clues: all.slice(0, r.pick([2, 3])), r: {} };
      if (level === 2) { const f = r.int(2); return { clues: r.chance(0.5) ? [only(0), only(1)] : [only(f)].concat(all.filter(c => c.f !== f).slice(0, 2)), r: {} }; }
      return { clues: r.chance(0.4) ? [only(r.int(2))].concat(all.slice(0, 3)) : all.slice(0, r.pick([4, 5])), r: {} };
    },
    /* Somebody whose thing follows from what the sentences say about them, and nothing else. */
    check(d, a, m) {
      const codes = d.kinds[0].things.map(x => x.split(':')[1]), l = range(d.people.length).map(p => { const f = [null, null]; for (const c of d.clues) { if (c.t === 'feat' && c.p === p) f[c.f] = c.on; if (c.t === 'only') f[c.f] = c.ps.includes(p) ? 1 : 0; } return { p, f, n: f.filter(x => x !== null).length, fit: codes.filter(x => f.every((v, i) => v === null || +x[i] === v)).length }; }).filter(x => x.n && x.fit === 1).sort((x, y) => y.n - x.n);
      m.who = l[0]; return !!m.who;
    },
    trap: d => [range(d.people.length)],
    why(d, a, m) { const K = W.kinds[d.kinds[0].id], { p, f, n } = m.who, [i, j] = f, g = i === null ? 1 : 0; if (n < 2) return `${name(d, p)} ${K.says[g][f[g]]}. Only one ${K.label === 'boots' ? 'pair' : K.label} ${K.show(g, f[g]).replace(/^are/, 'is')}. So it is ${name(d, p)}’s.`; return `${name(d, p)} ${K.says[0][+i]} and ${K.says[1][+j]}. So ${name(d, p)}’s ${K.label} ${K.both(+i, +j)}. There is only one like that.`; }
  });
  add('left', [1, 4], 'What is left on a plate is what somebody doesn’t like. Who loves it can’t have left it.', {
    n: l => l === 1 ? 3 : 4, rule: false, kinds: (r, l) => [pick(r, 'left', l === 1 ? 3 : 4)], ask: d => `${d.people.length > 3 ? 'Four' : 'Three'} plates after lunch. Who left what?`,
    make(r, b) {
      const { T, n, level } = b, who = r.shuffle(range(n)).slice(0, level === 1 ? 2 : r.pick([2, 3]));
      if (level > 2) {      // nobody alone says three things: put together what two sentences say about one plate
        const clues = [{ t: 'leftover', rule: true }]; for (let i = 0, k = r.pick([3, 4]); i < k; i++) { const p = r.int(n), x = r.int(n); clues.push(r.chance(0.5) ? { t: 'loves', p, xs: r.sample(range(n).filter(y => y !== T[0][p]), 2) } : { t: 'fans', x, ps: r.sample(range(n).filter(q => q !== inv(T, 0, x)), 2) }); }
        return { clues, r: {} };
      }
      return { clues: [{ t: 'leftover', rule: true }].concat(who.map((p, i) => ({ t: 'loves', p, xs: r.sample(range(n).filter(x => x !== T[0][p]), level === 2 && !i ? 3 : r.range(1, 2)) }))), r: {} };
    },
    check: d => !!single(d),
    trap(d) { const q = range(d.people.length).map(() => null); for (const c of d.clues) if (c.t === 'loves' || c.t === 'fans') { const l = c.t === 'loves' ? c.xs.map(x => [c.p, x]) : c.ps.map(p => [p, c.x]), g = l.find(([p, x]) => q[p] === null && !q.includes(x)); if (g) q[g[0]] = g[1]; } return [fill(q)]; },
    why(d) { const s = single(d); return s.by === 'person' ? `${name(d, s.p)} loves ${list(range(d.people.length).filter(x => x !== s.x).map(x => the(d, 0, x)))}. So what is left on ${name(d, s.p)}’s plate can only be ${the(d, 0, s.x)}.` : `${names(d, range(d.people.length).filter(p => p !== s.p))} all love ${the(d, 0, s.x)}. So only ${name(d, s.p)} can have left them.`; }
  });
  add('own', [2, 4], 'If nobody has their own, there is less to choose from than it looks.', {
    n: 4, rule: true, kinds: (r, l, folk) => [{ id: 'umbrella', things: folk.map(x => 'umbrella:' + x.col) }], ask: 'After the party. Who has whose umbrella?',
    make(r, b) {
      const { T, n, level } = b; if (T[0].some((x, p) => x === p)) return null; const p = r.int(n), clues = [{ t: 'noown', rule: true }];
      if (level < 4 || r.chance(0.5)) clues.push({ t: 'has', k: 0, p, x: T[0][p] }); const more = r.shuffle(range(n).filter(q => q !== p || clues.length < 2).flatMap(q => range(n).filter(x => x !== q && x !== T[0][q]).map(x => ({ t: 'not', k: 0, p: q, x })))).slice(0, clues.length > 1 ? r.pick([1, 2]) : r.pick([3, 4])); return { clues: clues.concat(more), r: {} };
    },
    check: d => !!single(d, true) && !single(d),
    trap(d, a, m, r) { const c = d.clues.find(x => x.t === 'has'), n = 4; if (c) { const q = range(n); q[c.p] = c.x; q[c.x] = c.p; return [q]; } return r.pick(W.solve(d, 0).filter(q => !TR.same(q, a))); },
    why(d) {
      const s = single(d, true), n = 4, by = k => range(n).filter(i => s.out[i] === k), has = d.clues.find(c => c.t === 'has');
      if (s.by === 'person') { const no = by('not').map(x => name(d, x) + '’s'); return `${name(d, s.p)} can’t have ${name(d, s.p)}’s own${no.length ? ' or ' + no.join(' or ') : ''}${by('taken').length ? `, and ${name(d, has.p)} has ${name(d, has.x)}’s` : ''}. So ${name(d, s.p)} has ${name(d, s.x)}’s.`; }
      const no = by('not').map(p => name(d, p)); return `Who has ${name(d, s.x)}’s umbrella? Not ${name(d, s.x)}${no.length ? ', not ' + no.join(', not ') : ''}${by('has').length ? `, and ${name(d, has.p)} has ${name(d, has.x)}’s` : ''}. So it is ${name(d, s.p)}.`;
    }
  });
  add('breakfast', [8, 11], 'What you end up with tells what was already gone.', {
    n: 4, kinds: r => [first(r.pick(['food', 'fruit']), 4)].map(k => ({ id: k.id, things: r.shuffle(k.things) })), rule: true, ask: 'Who got what?', need: 0.8, open: 0.25,
    make(r, b) {
      const { n } = b, likes = range(n).map(() => r.shuffle(range(n))), order = r.shuffle(range(n)), q = range(n).map(() => null), there = new Set(range(n)); for (const p of order) { q[p] = likes[p].find(x => there.has(x)); there.delete(q[p]); }
      const p = order[r.pick([3, 3, 2])], clues = [{ t: 'best', rule: true }, { t: 'has', k: 0, p, x: q[p] }]; if (likes[p].indexOf(q[p]) < 2) return null;
      if (r.chance(0.6)) { const s = other(r, n, p); clues.push({ t: 'not', k: 0, p: s, x: r.pick(range(n).filter(x => x !== q[s] && x !== q[p])) }); } return { clues, likes, r: { p } };
    },
    trap(d) { const q = d.people.map(() => null), there = new Set(range(4)); d.people.forEach((x, p) => { q[p] = d.likes[p].find(y => there.has(y)); there.delete(q[p]); }); return [q]; },
    why(d, a, m) { const x = a[0][m.p], i = d.likes[m.p].indexOf(x), better = d.likes[m.p].slice(0, i).map(y => the(d, 0, y)); return `${name(d, m.p)} got only ${the(d, 0, x)}. So ${list(better)} ${better.length > 1 ? 'were' : 'was'} already gone when ${name(d, m.p)} came${i === 3 ? ', and ' + name(d, m.p) + ' came last' : ''}.`; }
  });
  add('parcel', [9, 12], 'Whoever keeps a parcel for you was at home. Whoever’s parcel is elsewhere was not.', {
    n: 4, rule: true, open: 0, kinds: () => [{ id: 'parcel', things: range(4).map(p => 'parcel:' + p) }], ask: 'Everybody gets one parcel. Where are they now?', need: 0.9,
    make(r, b) {
      const { n, level } = b, home = r.sample(range(n), r.pick([1, 2, 2, 2, 3])), q = range(n).map(p => home.includes(p) ? p : r.pick(home)), away = range(n).filter(p => !home.includes(p)); if (!away.length) return null; b.T[0] = q;
      const p = r.pick(away), clues = [{ t: 'post', rule: true }, { t: 'at', p, q: q[p] }], more = r.shuffle(range(n).filter(x => x !== p).flatMap(x => range(n).filter(y => y !== q[x]).map(y => ({ t: 'notat', p: x, q: y })))).slice(0, r.pick([1, 2, 2]));
      if (level > 10 && r.chance(0.6)) { const s = r.pick(home); more[0] = { t: 'piled', q: s, n: q.filter(x => x === s).length }; if (more[0].n < 2) return null; } return { clues: clues.concat(more), r: { p, q: q[p] } };
    },
    extra: (r, b) => { const p = r.int(4), q = b.T[0][p], n = b.T[0].filter(x => x === q).length; return n > 1 && r.chance(0.5) ? r.pick([{ t: 'piled', q, n }, { t: 'at', p, q }]) : { t: 'notat', p, q: r.pick(range(4).filter(x => x !== q)) }; },
    trap(d, a, m, r) { const l = W.space(d).filter(T => d.clues.every(c => c.t === 'post' || W.val(d, c, T)) && !W.val(d, d.clues[0], T) && T[0].some((q, p) => q === m.p && p !== m.p)); return l.length ? r.pick(l) : null; },
    why: (d, a, m) => `${name(d, m.p)}’s parcel is at ${name(d, m.q)}’s. So ${name(d, m.p)} was out and can’t keep one, and ${name(d, m.q)} was home, with ${name(d, m.q)}’s own parcel too.`
  });

  /* Shown once before the first of them: here a field says where the parcel is, and one person can have several. */
  P.script.first_parcel = () => ({
    ask: 'Everybody gets one parcel. Where are they now?', level: 1, answer: [[1, 1, 2]],
    data: { people: [{ name: 'Ada', hair: 'bob', col: 0, has: [] }, { name: 'Bo', hair: 'crop', col: 1, has: [] }, { name: 'Cem', hair: 'curls', col: 2, has: [] }], kinds: [{ id: 'parcel', things: ['parcel:0', 'parcel:1', 'parcel:2'] }], clues: [{ t: 'post', rule: true }, { t: 'at', p: 0, q: 1 }, { t: 'notat', p: 2, q: 1 }], key: [0, 1], why: 'Ada’s parcel is at Bo’s. So Ada was out and can’t keep one, and Bo was home, with Bo’s own parcel too.' },
    guide: [{ say: 'A field says who has this parcel now. Tap the one below Ada’s.', at: 'f0.0' }, { say: 'That is Ada. But Ada’s is at Bo’s: tap again.', at: 'f0.0' }, { say: 'Bo was home, so Bo’s own parcel is there too. Tap the next field.', at: 'f0.1' }, { say: 'Ada was out, and Cem’s isn’t at Bo’s. So Cem was home. Tap.', at: 'f0.2' }, { say: 'One person can have several. Check it.', at: 'main' }]
  });
  /* Shown once before the first puzzle in which something can't be known (`when`: a wish to flow.js; without it, before the first of these ideas). */
  const maybe = () => ({
    ask: 'Who has which pet?', level: 5, answer: [[0, '?', '?']],
    data: { people: [{ name: 'Ada', hair: 'bob', col: 0, has: [] }, { name: 'Bo', hair: 'crop', col: 1, has: [] }, { name: 'Cem', hair: 'curls', col: 2, has: [] }], kinds: [{ id: 'pet', things: ['dog', 'cat', 'fish'] }], clues: [{ t: 'has', k: 0, p: 0, x: 0 }, { t: 'do', k: 0, p: 2, x: 0, v: 'phones' }], key: [0], why: 'Ada has the dog. The cat and the fish are left for Bo and Cem, but nothing says which way round.' },
    guide: [{ say: 'Ada has the dog. Tap the field below Ada.', at: 'f0.0' }, { say: 'Bo can have the cat. Tap the field below Bo.', at: 'f0.1' }, { say: 'But the fish works just as well. Tap again.', at: 'f0.1' }, { say: 'Nobody can know which. Once more, for “?”: can’t be known.', at: 'f0.1' }, { say: 'Then Cem is “?” too. Check it.', at: 'main' }]
  });
  maybe.once = 'maybe'; maybe.when = it => it.answer.some(r => r.includes('?'));
  for (const id of ['breakfast', 'row', 'pair', 'strings', 'shells', 'half', 'ifs']) P.script['first_' + id] = maybe;
  const always = () => maybe(); always.once = 'maybe'; for (const id of ['twocolours', 'across', 'paid', 'passed', 'relay']) P.script['first_' + id] = always;      // held back: “?” is explained whether or not one is needed, or the guide would give it away

  /* ---------- people and things ---------- */
  const VERBS = ['is waiting for', 'phones', 'is older than', 'waves at', 'is talking to', 'is looking for'], SMALL = ['pet', 'luggage', 'toy', 'fruit', 'wear'];
  add('beside', [3, 5], 'Two people in one sentence are two people. Nobody phones themselves.', {
    n: 3, kinds: (r, l) => l === 3 ? [pick(r, r.pick(SMALL), 3)] : r.sample(['pet', 'drink', 'wear', 'food'], 2).map(id => pick(r, id, 3)), open: 0,
    make(r, b) {
      const { T, n, d } = b, v = r.shuffle(VERBS), k = r.int(d.kinds.length), x = r.int(3), o = inv(T, k, x), two = range(n).filter(p => p !== o), clues = two.map((p, i) => ({ t: 'do', p, k, x, v: v[i] }));
      if (d.kinds.length === 1) { const p = r.pick(two), y = r.pick(range(3).filter(z => z !== x && z !== T[0][p])); clues.push(r.chance(0.6) ? { t: 'do', p, k: 0, x: y, v: v[2] } : { t: 'not', k: 0, p, x: y }); return { clues, r: { o, x, k, two } }; }
      const k2 = 1 - k, extra = r.shuffle([{ t: 'tie', k, x: r.int(3), k2 }, { t: 'has', k: k2, p: r.int(3) }, { t: 'not', k: k2, p: r.int(3) }, { t: 'not', k, p: r.pick(two) }, { t: 'do2', k, x: r.int(3), k2, v: v[3] }]).slice(0, r.pick([2, 3])).map(c => { if (c.t === 'tie') c.x2 = T[k2][inv(T, k, c.x)]; if (c.t === 'has') c.x = T[k2][c.p]; if (c.t === 'not') c.x = r.pick(range(3).filter(y => y !== T[c.k][c.p])); if (c.t === 'do2') c.x2 = r.pick(range(3).filter(y => y !== T[k2][inv(T, k, c.x)])); return c; });
      return { clues: clues.concat(extra), r: { o, x, k, two } };
    },
    check: (d, a, m) => !d.clues.some(c => c.t === 'has' && c.p === m.o && c.k === m.k),
    trap(d, a, m, r) { const p = d.clues.find(c => c.t === 'do' && c.k === m.k && c.x === m.x).p, l = W.space(d).filter(T => T[m.k][p] === m.x), score = T => d.clues.filter(c => W.val(d, c, T)).length, best = Math.max(...l.map(score)); return r.pick(l.filter(T => score(T) === best)); },
    why: (d, a, m) => `${names(d, m.two)} both have to do with the one who has ${the(d, m.k, m.x)}. That is somebody else, so ${the(d, m.k, m.x)} ${/s$/.test(W.word(d, m.k, m.x)) ? 'are' : 'is'} ${name(d, m.o)}’s.`
  });
  add('row', [3, 6], 'The picture is a clue too: whoever stands at the end has only one neighbour.', {
    n: 4, kinds: r => [pick(r, r.pick(['pet', 'luggage', 'toy', 'food']), 4)], ask: 'They stand as in the picture. Who has what?', open: 0.25,
    make(r, b) {
      const { T, n, level } = b, clues = [], X = p => ({ k: 0, x: T[0][p] }), far = (p, q) => Math.abs(p - q);
      for (let i = 0; i < 40 && clues.length < (level < 5 ? 3 : r.pick([3, 4])); i++) { const [p, q] = r.sample(range(n), 2), g = far(p, q), two = r.chance(0.5), a = X(p), c = two ? X(q) : { p: q }, t = g === 1 ? 'next' : g === 2 ? r.pick(['gap', 'apart']) : 'apart'; if (t === 'apart' && (level < 5 || !two)) continue;      // “not next to Pia” would also be true of Pia, so it is only said about two things
         if (level > 4 && r.chance(0.2)) { clues.push({ t: 'not', k: 0, p, x: r.pick(range(n).filter(x => x !== T[0][p])) }); continue; } const e = { t: 'line', c: t === 'gap' ? { t, a, b: c, k: 1 } : { t, a, b: c } }; if (!clues.some(x => x.c && TR.same([x.c.a, x.c.b].map(z => JSON.stringify(z)).sort(), [a, c].map(z => JSON.stringify(z)).sort()))) clues.push(e); }
      return { clues, r: {} };
    },
    check(d, a, m) { m.c = d.clues.map(c => c.c).find(c => c && c.b.p !== undefined && (c.t === 'gap' || c.t === 'next' && (c.b.p === 0 || c.b.p === 3))); return !!m.c || a[0].includes('?'); },
    trap(d, a, m, r) { const c = (d.clues.find(x => x.c && x.c.b.p !== undefined && x.c.t !== 'apart') || {}).c; if (!c) return null; const l = W.space(d).filter(T => T[0][c.b.p] === c.a.x), score = T => d.clues.filter(x => W.val(d, x, T)).length, best = Math.max(...l.map(score)); return r.pick(l.filter(T => score(T) === best)); },
    why(d, a, m) { const c = m.c, o = name(d, a[0].indexOf(c.a.x)), q = name(d, c.b.p); return c.t === 'next' ? `Look at the picture: ${q} stands at the end, so only ${o} is next to ${q}. ${L.cap(the(d, 0, c.a.x))} ${/s$/.test(W.word(d, 0, c.a.x)) ? 'are' : 'is'} ${o}’s.` : `Look at the picture: with exactly one person between, only ${o} is right for ${q}. So ${o} has ${the(d, 0, c.a.x)}.`; }
  });
  /** What crossing out finds: a person with one thing left, a thing with one person left, and so on until nothing moves. */
  function cross(d) {
    const n = d.people.length, m = d.kinds[0].things.length, can = range(n).map(() => new Set(range(m))), not = (p, x) => can[p].delete(x), one = p => can[p].size === 1 ? [...can[p]][0] : null; let size, now = n * m + 1;
    do {
      size = now;
      for (const c of d.clues) { if (c.t === 'has') range(m).forEach(x => x !== c.x && not(c.p, x)); if (c.t === 'not') not(c.p, c.x); if (c.t === 'nor') c.xs.forEach(x => not(c.p, x)); if (c.t === 'or') range(m).forEach(x => !c.xs.includes(x) && not(c.p, x)); if (c.t === 'if') { if (one(c.a.p) === c.a.x) range(m).forEach(x => x !== c.b.x && not(c.b.p, x)); if (!can[c.b.p].has(c.b.x)) not(c.a.p, c.a.x); } }
      range(n).forEach(p => { const x = one(p); if (x !== null) range(n).forEach(q => q !== p && not(q, x)); });
      if (m === n) range(m).forEach(x => { const l = range(n).filter(p => can[p].has(x)); if (l.length === 1) range(m).forEach(y => y !== x && not(l[0], y)); }); now = TR.sum(can.map(s => s.size));
    } while (now < size);
    return [range(n).map(p => one(p) === null ? '?' : one(p))];
  }
  /* Five things for four people: a thing with one person left proves nothing here, so it takes the thought about the two. */
  add('pair', [5, 7], 'If two people can only have the same two things, nobody else can have these.', {
    n: 4, kinds: r => [pick(r, r.pick(['drink', 'stuff']), 5)], open: l => [0.18, 0.25, 0.3][l - 5], spare: false, ask: 'Five things, four people. Who has what?',
    make(r, b) {
      const { T } = b, [p, q, s, u] = r.shuffle(range(4)), [x, y, z, w] = [p, q, s, u].map(i => T[0][i]), or = (i, ...xs) => ({ t: 'or', k: 0, p: i, xs: r.shuffle(xs) }), t = r.pick([x, y]), clues = [or(p, x, y), or(q, x, y), or(s, z, t), or(u, w, r.pick([x, y, z]))];
      /* Always one “if”. It settles the two if it begins with something certain, or if it ends with something impossible; else it says nothing new. */
      const h = (i, j) => ({ t: 'has', k: 0, p: i, x: j }), [f, g] = r.shuffle([p, q]), wrong = T[0][g], v = clues[3].xs.find(j => j !== w), [i, j] = r.pick([[s, z], [u, w]]), [i2, j2] = r.pick([[s, t], [u, v]]);
      clues.push(Object.assign({ t: 'if' }, b.open ? r.pick([{ a: h(s, t), b: h(u, v) }, { a: h(u, v), b: h(s, t) }, { a: h(s, z), b: h(u, w) }, ...range(6).map(() => ({ a: h(f, wrong), b: h(g, T[0][f]) }))]) : r.chance(0.3) ? { a: h(i, j), b: h(f, T[0][f]) } : { a: h(f, wrong), b: h(i2, j2) })); if (clues[4].a.x === clues[4].b.x) return null; return { clues, r: { two: [p, q], xs: [x, y], s, t } };
    },
    check: (d, a) => !TR.same(cross(d), a),
    trap(d, a, m, r) { const l = W.space(d).filter(T => T[0][m.s] === m.t), score = T => d.clues.filter(x => W.val(d, x, T)).length, best = Math.max(...l.map(score)); return r.pick(l.filter(T => score(T) === best)); },
    why: (d, a, m) => `${names(d, m.two)} can only have ${list(m.xs.map(x => the(d, 0, x)))}, whichever way round. So nobody else can have these two.`
  });
  add('doors', [4, 7], 'The number of tries counts only the doors that are still closed.', {
    n: 4, kinds: (r, l) => [first('door', l > 4 && r.chance(0.5) ? 5 : 4)], ask: d => (d.kinds[0].things.length > 4 ? 'Four keys, five doors. ' : '') + 'Whose key opens which door?', open: 0, need: 0.9,
    make(r, b) {
      const { T, n, level, d } = b, five = d.kinds[0].things.length > 4, who = five ? r.sample(range(n), level < 6 ? 4 : r.pick([3, 4])) : r.sample([0, 1, 2], level < 6 && r.chance(0.5) ? 3 : 2), clues = [{ t: 'doors', rule: true }].concat(who.map(p => ({ t: 'try', p, n: W.tries(T, p) })));
      if (who.length < (five ? 4 : 3)) { const p = r.int(n); clues.push(r.chance(level < 6 ? 0.4 : 0.8) ? { t: 'not', k: 0, p, x: r.pick(range(d.kinds[0].things.length).filter(y => y !== T[0][p])) } : { t: 'has', k: 0, p, x: T[0][p] }); } return { clues, r: {} };
    },
    extra: (r, b) => { const m = b.d.kinds[0].things.length, p = r.int(m - 1 > 3 ? 4 : 3); return r.chance(0.6) ? { t: 'try', p, n: W.tries(b.T, p) } : { t: 'not', k: 0, p, x: r.pick(range(m).filter(y => y !== b.T[0][p])) }; },
    check: (d, a) => d.clues.some(c => c.t === 'try' && c.n < a[0][c.p] + 1),
    trap(d) { const m = d.kinds[0].things.length, q = range(4).map(() => null); for (const c of d.clues) if (c.t === 'try') { let x = c.n - 1; while (q.includes(x)) x = (x + 1) % m; q[c.p] = x; } return [fill(q, m)]; },
    why(d, a) { const c = d.clues.filter(x => x.t === 'try' && x.n < a[0][x.p] + 1).sort((x, y) => (a[0][y.p] - y.n) - (a[0][x.p] - x.n))[0], x = a[0][c.p], shut = range(x).filter(y => a[0].indexOf(y) >= 0 && a[0].indexOf(y) < c.p).map(y => y + 1); return `When ${name(d, c.p)} came, ${shut.length > 1 ? 'doors' : 'door'} ${list(shut)} ${shut.length > 1 ? 'were' : 'was'} open already. So the ${ORD[c.n]} try was door ${x + 1}, not door ${c.n}.`; }
  });
  /* Levels 5 and 6: four people. 7 and 8: five, so a number of crossings leaves more ways. A number said by somebody at an end names the kite at once: two of these at level 5 at most, one at 6 and 7, none at 8. */
  add('strings', [5, 8], 'Straight strings cross only if left and right change places.', {
    n: l => l < 7 ? 4 : 5, kinds: (r, l) => [first('string', l < 7 ? 4 : 5)], ask: 'The cloud hides the strings. They are all straight. Who holds which kite?', need: 0.9, open: 0.2,
    make(r, b) {
      const { T, n, level } = b, end = p => p === 0 || p === n - 1, two = p => { const q = other(r, n, p); return { t: W.crossed(T, p, q) ? 'cross' : 'uncross', p, q }; };
      for (let go = 0; go < 60; go++) {      // few sentences leave one table, so strings and sentences are drawn together until they do
        T[0] = row(r, n); const clues = r.shuffle(range(n)).slice(0, 3).map(p => r.chance(level < 7 ? 0.5 : 0.75) && !(level > 7 && end(p)) ? { t: 'crosses', p, n: W.crossings(T, p) } : r.chance(0.8) ? two(p) : { t: 'not', k: 0, p, x: r.pick(range(n).filter(x => x !== T[0][p])) });
        const k = clues.filter(c => c.t === 'crosses' && end(c.p)).length > [2, 1, 1, 0][level - 5] ? 0 : W.count(Object.assign({}, b.d, { clues })); if (b.open ? k > 1 && k < 5 : k === 1) return { clues, r: {} };
      }
      return null;
    },
    extra: (r, b) => { const p = r.int(b.n), q = other(r, b.n, p); return { t: W.crossed(b.T, p, q) ? 'cross' : 'uncross', p, q }; },
    /* What the explanation starts from: somebody at an end whose number of crossings names the kite, somebody who crosses all or nobody, two who cross, or somebody with one crossing. */
    check(d, a, m, level, r) {
      const n = d.people.length, l = d.clues.filter(x => x.t === 'crosses'), s = nay(d); if (s && TR.same(W.solve(d, s).reduce((x, y) => y[0].join() < x[0].join() ? y : x), a) && r.chance(0.75)) return false;      // skips every “not” and tries the kites from the left
      m.c = l.find(x => x.p === 0 || x.p === n - 1) || l.find(x => x.n === 0 || x.n === n - 1) || d.clues.find(x => x.t === 'cross') || l.find(x => x.n === 1); return !!m.c;
    },
    trap(d, a) { const n = d.people.length, flip = { cross: 'uncross', uncross: 'cross' }, l = W.solve(Object.assign({}, d, { clues: d.clues.map(c => flip[c.t] ? Object.assign({}, c, { t: flip[c.t] }) : c.t === 'crosses' ? Object.assign({}, c, { n: n - 1 - c.n }) : c) })); return l[0] || [range(n)]; },
    why(d, a, m) {
      const c = m.c, n = d.people.length, p = name(d, c.p), many = NUM[c.n], s = c.n === 1 ? '' : 's';
      if (c.t === 'cross') { const [l, r] = c.p < c.q ? [c.p, c.q] : [c.q, c.p]; return `${p}’s and ${name(d, c.q)}’s strings cross. So ${name(d, l)}, who stands further left, holds the kite further right.`; }
      if (c.p === 0 || c.p === n - 1) { const left = c.p === 0; return `${p} stands at the ${left ? 'left' : 'right'} end. So every crossing means a kite further ${left ? 'left' : 'right'}: ${c.n ? many : 'no'} crossing${s}, kite ${left ? c.n + 1 : n - c.n}.`; }
      if (c.n === 0) return `${p}’s string crosses nobody’s. So nobody changes sides: ${p} holds kite ${c.p + 1}.`;
      return c.n === n - 1 ? `${p}’s string crosses everybody’s. So left and right change places completely: ${p} holds kite ${n - c.p}.` : `Every crossing moves a kite by one place, to the left or to the right. ${p} has one crossing: kite ${c.p} or ${c.p + 2}.`;
    }
  });
  add('shells', [7, 10], 'A total cuts deeper than any “not”: few pairs of numbers make it.', {
    n: 4, kinds: (r, l) => [first('shells', l < 9 ? 4 : 5)], ask: d => d.kinds[0].things.length > 4 ? 'One to five shells, no two have the same number. Who has how many?' : 'One, two, three and four shells. Who has how many?', need: 0.8, open: 0.25,
    make(r, b) {
      const { T, n } = b, c = range(n).map(p => T[0][p] + 1), pool = []; for (const [p, q] of range(n).flatMap(p => range(n).filter(q => q !== p).map(q => [p, q]))) { if (c[p] > c[q]) pool.push({ t: 'more', p, q }); if (c[p] === 2 * c[q]) pool.push({ t: 'twice', p, q }); if (p < q) { pool.push({ t: 'sum', ps: r.shuffle([p, q]), n: c[p] + c[q] }); const o = range(n).filter(z => z !== p && z !== q); if (!p && c[p] + c[q] === c[o[0]] + c[o[1]]) for (let i = 0; i < 4; i++) pool.push({ t: 'level', ps: r.shuffle([p, q]), qs: r.shuffle(o) }); } }
      return { clues: r.sample(pool, n === 4 && b.level < 9 ? r.pick([2, 3]) : r.pick([3, 4])), r: {} };
    },
    check: d => d.clues.some(c => c.t !== 'more') && d.clues.filter(c => c.t === 'sum').length < 3,
    extra: (r, b) => { const c = b.T[0], [p, q] = r.sample(range(4), 2); return c[p] > c[q] ? { t: 'more', p, q } : { t: 'more', p: q, q: p }; },
    trap(d) { const out = []; for (const c of d.clues) for (const p of [c.p, c.q].concat(c.ps || [], c.qs || [])) if (p !== undefined && !out.includes(p)) out.push(p); range(4).forEach(p => { if (!out.includes(p)) out.push(p); }); const m = d.kinds[0].things.length, q = []; out.forEach((p, i) => { q[p] = m - 1 - i; }); return [q]; },
    why(d) {
      const m = d.kinds[0].things.length, pairs = n => range(m).flatMap(i => range(m).slice(i + 1).map(j => [i + 1, j + 1])).filter(([i, j]) => i + j === n), say = l => l.map(([i, j]) => `${NUM[i]} and ${NUM[j]}`).join(' or '), c = d.clues.find(x => x.t === 'level'), s = d.clues.filter(x => x.t === 'sum').sort((x, y) => pairs(x.n).length - pairs(y.n).length)[0];
      if (c) return m === 4 ? 'One to four make ten. So each pair has five: one and four, or two and three. Nothing else works.' : 'Two pairs with the same total: their numbers can only make five, six or seven. For each there are just two pairs.';
      if (s) return `${names(d, s.ps)} have ${W.many(s.n)} together. That is only possible with ${say(pairs(s.n))}.`;
      return 'Twice as many: that only works with one and two or with two and four. Start there.';
    }
  });
  /* ---------- sentences about sentences ---------- */
  add('half', [10, 12], 'If one half of a sentence is wrong, the other half is right. One guess runs through all of them.', {
    n: 4, kinds: r => [pick(r, 'stuff', 5)], ask: 'Five things, four people. In every sentence one half is wrong. Who has what?', need: 0.9, open: 1 / 9, spare: false, least: 3,
    make(r, b) {
      const { T, n } = b, yes = p => ({ t: 'has', k: 0, p, x: T[0][p] }), no = (p, y) => ({ t: 'has', k: 0, p, x: r.pick(range(5).filter(x => x !== T[0][p] && x !== y)) }), draw = () => r.sample(range(n), 4).map(p => { const q = other(r, n, p), l = [yes(p), no(q, T[0][p])]; return r.chance(0.5) ? { t: 'half', a: l[0], b: l[1] } : { t: 'half', a: l[1], b: l[0] }; });
      let clues; for (let go = 0; go < 16; go++) {      // several sets of sentences for one table
        clues = draw(); if (b.open) break; const e = Object.assign({}, b.d, { clues }); if (W.count(e) === 1 && range(4).every(i => W.count(e, i) > 2)) break; if (go === 15) return null;
      }
      if (clues.some(c => c.a.x === c.b.x)) return null; return { clues: [{ t: 'halves', rule: true }].concat(clues), r: {} };
    },
    check(d, a, m) { m.end = follow(d); return !!m.end || a[0].includes('?'); },
    trap(d) { const q = range(4).map(() => null); for (const c of d.clues) if (c.a && q[c.a.p] === null && !q.includes(c.a.x)) q[c.a.p] = c.a.x; return [fill(q, 5)]; },
    why: (d, a, m) => `Suppose ${name(d, m.end.from.p)} has ${the(d, 0, m.end.from.x)}. Then, sentence by sentence, ${m.end.say}. So that half is wrong and the other right.`
  });
  /** Takes one half as right and follows the other sentences until something goes wrong. */
  function follow(d) {
    const s = d.clues.filter(c => c.t === 'half');
    for (const c of s) for (const from of [c.a, c.b]) {
      const has = {}, no = [], set = h => { if (has[h.p] !== undefined && has[h.p] !== h.x) return `${name(d, h.p)} would have two things`; const q = Object.keys(has).find(p => has[p] === h.x && +p !== h.p); if (q !== undefined) return `${the(d, 0, h.x)} would be in two places`; has[h.p] = h.x; return null; };
      const right = h => has[h.p] === h.x, wrong = h => has[h.p] !== undefined && has[h.p] !== h.x || Object.keys(has).some(p => has[p] === h.x && +p !== h.p) || no.some(n => n.p === h.p && n.x === h.x), used = new Set([c]); let bad = set(from); no.push(from === c.a ? c.b : c.a);
      for (let go = true, k = 0; go && !bad && k < 9; k++) { go = false; for (const e of s) { if (used.has(e)) continue; const [i, j] = [e.a, e.b]; if (wrong(i) && wrong(j)) { bad = 'one sentence gets two wrong halves'; break; } if (right(i) && right(j)) { bad = 'one sentence gets two right halves'; break; } const h = wrong(i) ? j : wrong(j) ? i : null, f = right(i) ? j : right(j) ? i : null; if (h) { used.add(e); bad = set(h); go = true; if (bad) break; } else if (f) { used.add(e); no.push(f); go = true; } } }
      if (bad && used.size > 1) return { from, say: bad };
    }
    return null;
  }
  add('ifs', [11, 12], 'An “if” that can’t end well is a “no”.', {
    n: 4, kinds: r => [pick(r, r.pick(['pet', 'luggage', 'toy', 'wear', 'food']), 4)], open: 0.25, need: 0.9,
    make(r, b) {
      const { T, n } = b, [p, q, s] = r.shuffle(range(n)), x = r.pick(range(n).filter(y => y !== T[0][p])), can = r.shuffle([T[0][q], r.pick(range(n).filter(y => y !== T[0][q]))]), y = r.pick(range(n).filter(z => !can.includes(z))), clues = [{ t: 'if', a: { t: 'has', k: 0, p, x }, b: { t: 'has', k: 0, p: q, x: y } }, { t: 'or', k: 0, p: q, xs: can }];
      const u = r.sample(range(n), 2), z = r.pick(range(n)); clues.push(z === T[0][u[0]] ? { t: 'if', a: { t: 'has', k: 0, p: u[0], x: z }, b: { t: 'has', k: 0, p: u[1], x: T[0][u[1]] } } : { t: 'if', a: { t: 'has', k: 0, p: u[0], x: z }, b: { t: 'has', k: 0, p: u[1], x: r.pick(range(n).filter(v => v !== z)) } });
      if (r.chance(0.7)) clues.push(r.chance(0.5) ? { t: 'or', k: 0, p: s, xs: r.shuffle([T[0][s], r.pick(range(n).filter(v => v !== T[0][s]))]) } : { t: 'not', k: 0, p: s, x: r.pick(range(n).filter(v => v !== T[0][s])) }); if (clues.some(c => c.t === 'if' && (c.a.p === c.b.p || c.a.x === c.b.x))) return null; return { clues, r: { p, x, q, y, can } };
    },
    trap(d, a, m, r) { const l = W.space(d).filter(T => T[0][m.p] === m.x && T[0][m.q] === m.y), score = T => d.clues.filter(c => W.val(d, c, T)).length, best = Math.max(...l.map(score)); return r.pick(l.filter(T => score(T) === best)); },
    why: (d, a, m) => `${name(d, m.q)} can’t have ${the(d, 0, m.y)}, so that “if” can’t end well. Then it can’t begin either: ${name(d, m.p)} doesn’t have ${the(d, 0, m.x)}.`
  });

  /* ---------- held back for the measurement: four kinds of clue that no idea above uses. Three people with two things each, then four, then five; at the table four with one thing, six with one, four with two ---------- */
  const many = l => at(l, 3, 4, 5), wrong = (r, n, ...x) => r.pick(range(n).filter(y => !x.includes(y))), own = (T, k, p) => ({ k, x: T[k][p] }), count = (d, ...t) => d.clues.filter(c => t.includes(c.t)).length, close = l => ({ dense: at(l, 1, 2, 2) });      // short sentences, and from the second stage on close together
  add('twocolours', [3, 9], 'Nobody has two things of the same colour: each hat rules out a cup.', {
    n: many, held: true, rule: true, mid: [[2, 3], [16, 5], [220, 5.7]], kinds: (r, l) => { const c = r.sample(range(many(l) < 5 ? 4 : 5), many(l)); return [{ id: 'hat', things: r.shuffle(c).map(x => 'hat:' + x) }, { id: 'cup2', things: r.shuffle(c).map(x => 'cup2:' + x) }]; }, ask: 'Who has which hat and which cup?',
    make(r, b) {
      const { d, T, n, level } = b, col = (k, x) => d.kinds[k].things[x].split(':')[1], same = (x, y) => col(0, x) === col(1, y); for (let i = 0; i < 60 && T[0].some((x, p) => same(x, T[1][p])); i++) T[1] = r.shuffle(range(n)); if (T[0].some((x, p) => same(x, T[1][p]))) return null;
      const clues = grow(r, d, [{ t: 'twocolours', rule: true }], (i, l) => {
        const k = r.int(2), p = r.int(n), x = T[k][p], t = r.pick(at(level, ['has', 'not', 'not', 'tie'], ['has', 'not', 'not', 'tie', 'untie'], l.filter(c => c.t === 'has').length > 1 ? ['or', 'nor', 'tie', 'tie'] : ['has', 'or', 'tie', 'tie']));
        return t === 'has' ? { t, k, p, x } : t === 'not' ? { t, k, p, x: wrong(r, n, x) } : t === 'nor' ? { t, k, p, xs: r.sample(range(n).filter(y => y !== x), 2) } : t === 'or' ? { t, k, p, xs: r.shuffle([x, wrong(r, n, x)]) } : t === 'tie' ? { t, k: 0, x: T[0][p], k2: 1, x2: T[1][p] } : { t, k: 0, x: T[0][p], k2: 1, x2: r.pick(range(n).filter(y => y !== T[1][p] && !same(T[0][p], y))) };
      }, at(level, 3, 5, 6), b.open, 40, at(level, 1, 1, 3));
      return clues && Object.assign({ clues, r: {} }, close(level));
    },
    check: (d, a, m, level) => count(d, 'has') <= at(level, 1, 2, 2),
    trap(d, a, m, r) { const l = W.solve(d, 0).filter(T => !W.val(d, d.clues[0], T)); return l.length ? r.pick(l) : null; },
    why(d, a) { const c = d.clues.find(x => x.t === 'has'), x = c && a[c.k][c.p]; if (!c) { const h = W.word(d, 0, 0); return `The ${h} hat and the ${h} cup must be with two different people. Every colour works like that.`; } return `${name(d, c.p)} has the ${W.word(d, c.k, x)} ${c.k ? 'cup' : 'hat'}. So ${name(d, c.p)}’s ${c.k ? 'hat' : 'cup'} can’t be ${W.word(d, c.k, x)}. Every colour works like that, from both sides.`; }
  });
  add('across', [3, 9], 'At a table everybody has exactly one person opposite them.', {
    n: l => at(l, 4, 6, 4), held: true, seats: true, mid: [[2, 3.5], [26, 5.3], [36, 5.5]], kinds: (r, l) => at(l, 1, 1, 2) > 1 ? [pick(r, 'drink', 4), pick(r, 'food', 4)] : [at(l, 1, 2, 2) > 1 ? pick(r, 'stuff', 6) : pick(r, r.pick(['drink', 'food', 'fruit', 'toy']), 4)], ask: 'They sit as in the picture. Who has what?',
    make(r, b) {
      const { d, T, n, level } = b, K = d.kinds.length, weak = r.chance(0.5);      // weak, on the first stage: sentences that say less, so one more is needed
      const clues = grow(r, d, [], (i, l) => {
        const full = level > 4 && l.filter(c => c.t === 'across' || c.t === 'tie').length > 2, k = r.int(K), p = r.int(n), q = W.across(d, p), x = T[k][p], u = r(), nor = () => ({ t: 'nor', k, p, xs: r.sample(range(n).filter(y => y !== x), 2) }), or = () => ({ t: 'or', k, p, xs: r.shuffle([x, wrong(r, n, x)]) }), not = () => ({ t: 'not', k, p, x: wrong(r, n, x) });
        if (!i || !full && r.chance(at(level, 0.45, 0.4, 0.45))) return { t: 'across', a: own(T, k, p), b: r.chance(at(level, weak ? 0 : 0.5, 0.15, 0.1)) ? { p: q } : own(T, r.int(K), q) };
        if (stage(level) === 1) return u < (weak ? 0 : 0.3) ? { t: 'has', k, p, x } : not();
        if (stage(level) === 2) return u < 0.55 ? nor() : u < 0.8 ? or() : not();
        return u < 0.12 && !full ? { t: 'tie', k: 0, x: T[0][p], k2: 1, x2: T[1][p] } : u < 0.3 ? { t: 'untie', k: 0, x: T[0][p], k2: 1, x2: wrong(r, n, T[1][p]) } : u < 0.6 ? nor() : u < 0.85 ? or() : not();
      }, at(level, 5, 6, 7), b.open, 60);
      return clues && Object.assign({ clues, seats: true, r: {} }, close(level));
    },
    check: (d, a, m, level) => count(d, 'across') >= at(level, 1, 2, 2) && count(d, 'has') < 2,
    trap(d, a, m, r) { const h = d.people.length / 2, side = p => p < h, l = W.space(d).filter(T => d.clues.every(c => { if (c.t !== 'across') return W.val(d, c, T); const o = z => z.p === undefined ? T[z.k].indexOf(z.x) : z.p; return h < 3 ? o(c.b) === (o(c.a) ^ 1) : side(o(c.a)) !== side(o(c.b)); })); return l.length ? r.pick(l) : null; },      // next to each other, or anywhere on the other side
    why(d, a) { const c = d.clues.find(x => x.t === 'across' && x.b.p !== undefined) || d.clues.find(x => x.t === 'across'), o = a[c.a.k].indexOf(c.a.x), q = W.across(d, o); return c.b.p !== undefined ? `Look at the picture: only ${name(d, o)} sits opposite ${name(d, q)}. So ${name(d, o)} has ${the(d, c.a.k, c.a.x)}.` : d.people.length > 4 ? `Three pairs face each other. The other sentences say which of them has ${the(d, c.a.k, c.a.x)} and ${the(d, c.b.k, c.b.x)}.` : `Two of them face each other: ${names(d, [0, 2])}, or ${names(d, [1, 3])}. The other sentences say which two have ${the(d, c.a.k, c.a.x)} and ${the(d, c.b.k, c.b.x)}.`; }
  });
  /** In how many ways can everybody have bought something for these totals (null: not said)? Stops at two. */
  function totals([a, b], pay) {
    const n = pay.length, x = Array(n).fill(false), y = Array(n).fill(false); let k = 0; const said = range(n).sort((p, q) => (pay[p] === null) - (pay[q] === null));
    const go = i => { if (k > 1) return; if (i === n) return void k++; const m = pay[said[i]]; for (let u = 0; u < n; u++) if (!x[u]) for (let v = 0; v < n; v++) if (!y[v] && (m === null || a[u] + b[v] === m)) { x[u] = y[v] = true; go(i + 1); x[u] = y[v] = false; } }; go(0); return k;
  }
  const ways = (d, c) => range(d.people.length).flatMap(x => range(d.people.length).filter(y => d.prices[0][x] + d.prices[1][y] === c.n).map(y => [x, y]));
  add('paid', [3, 9], 'A total names two things at once.', {
    n: many, held: true, spare: true, mid: [[1.4, 2.4], [5, 3.2], [56, 4.2]], kinds: (r, l) => [pick(r, 'drink', many(l)), pick(r, 'snack', many(l))], ask: 'Everybody bought one drink and one thing to eat. Who has what?',
    make(r, b) {
      const { T, n, level } = b, says = r.sample(range(n), n - r.int(2)), k = r.int(2), p = r.int(n), more = r.chance(0.5); let prices, pay;
      for (let i = 0; i < 60; i++) { prices = [r.sample([1, 2, 3, 4, 5, 6].slice(0, Math.max(5, n + 1)), n), r.sample([2, 3, 4, 5, 6, 7], n)]; pay = range(n).map(q => says.includes(q) ? prices[0][T[0][q]] + prices[1][T[1][q]] : null); if (n < 5 || b.open || more || totals(prices, pay) === 1) break; }
      const clues = says.map(q => ({ t: 'paid', p: q, n: pay[q] })); if (more) clues.push({ t: 'not', k, p, x: wrong(r, n, T[k][p]) }); return Object.assign({ clues, prices, r: {} }, close(level));
    },
    check: (d, a, m, level) => d.clues.filter(c => c.t === 'paid' && ways(d, c).length < 2).length <= at(level, 2, 1, 0),
    trap(d) { const n = d.people.length, pay = p => { const c = d.clues.find(x => x.t === 'paid' && x.p === p); return c ? c.n : 0; }, rank = range(n).sort((p, q) => pay(q) - pay(p) || p - q); return d.kinds.map((_, k) => { const x = range(n).sort((i, j) => d.prices[k][j] - d.prices[k][i]), q = []; rank.forEach((p, i) => { q[p] = x[i]; }); return q; }); },
    why(d, a) { const c = d.clues.filter(x => x.t === 'paid').sort((x, y) => ways(d, x).length - ways(d, y).length)[0], [x, y] = [a[0][c.p], a[1][c.p]], w = ways(d, c).length; return w === 1 ? `${name(d, c.p)} paid ${c.n}. Only one pair costs that much: ${the(d, 0, x)} for ${d.prices[0][x]} and ${the(d, 1, y)} for ${d.prices[1][y]}.` : `${name(d, c.p)} paid ${c.n}, and there are ${NUM[w]} ways to do that. What the others paid leaves one of them.`; }
  });
  /* Presents: everybody brought one and got one. A sentence can lead from hand to hand: Ada has the present of whoever has Bo's. */
  add('relay', [3, 9], 'Go from hand to hand: where one sentence ends, the next one begins.', {
    n: l => at(l, 5, 6, 7), held: true, rule: true, need: 1, open: l => l > 5 ? 0.25 : 0, mid: [[5, 2.7], [18, 3.4], [60, 4.5]], kinds: (r, l, folk) => [{ id: 'present', things: folk.map((x, p) => 'present:' + p) }], ask: 'Everybody brought a present and got one. Who has whose?',
    make(r, b) {
      const { d, T, n, level } = b; if (T[0].some((x, p) => x === p)) return null; const all = r.shuffle(range(n).map(q => ({ t: 'via', p: T[0].indexOf(T[0].indexOf(q)), q })).filter(c => c.p !== c.q)), vias = c => c.filter(x => x.t === 'via').length;
      const clues = grow(r, d, [{ t: 'noown', rule: true }], (i, l) => {
        const p = r.int(n), x = T[0][p], u = r(); if (all.length && (!i || vias(l) < at(level, level - 2, 2, 3) && u < 0.6)) return all.pop();
        return u < at(level, 0.3, 0.12, 0.08) ? { t: 'has', k: 0, p, x } : u < at(level, 0.6, 0.45, 0.35) ? { t: 'not', k: 0, p, x: wrong(r, n, x, p) } : u < 0.75 ? { t: 'or', k: 0, p, xs: r.shuffle([x, wrong(r, n, x, p)]) } : { t: 'nor', k: 0, p, xs: r.sample(range(n).filter(y => y !== x && y !== p), 2) };
      }, at(level, 4, 6, 7), b.open, 40);
      return clues && Object.assign({ clues, r: {} }, close(level));
    },
    check: (d, a, m, level) => count(d, 'via') >= at(level, level - 2, 2, 3) && count(d, 'has') < at(level, 3, 2, 2) && a[0].filter(x => x === '?').length < 5,
    extra: (r, b) => { const p = r.int(b.n); return { t: 'not', k: 0, p, x: wrong(r, b.n, b.T[0][p], p) }; },
    trap(d, a, m, r) { const l = W.space(d).filter(T => d.clues.every(c => c.t === 'via' ? T[0][c.p] === c.q : W.val(d, c, T))); return l.length ? r.pick(l) : r.pick(W.space(d).filter(T => T[0].every((x, p) => x !== p)).filter(T => d.clues.filter(c => c.t !== 'via').every(c => W.val(d, c, T)) && !d.clues.every(c => W.val(d, c, T)))) || null; },      // as if whoever is in the middle weren't there
    why(d, a) { const c = d.clues.find(x => x.t === 'via'), o = a[0].indexOf(c.q); return `${name(d, o)} has ${name(d, c.q)}’s present, and ${name(d, c.p)} has ${name(d, o)}’s. Every sentence leads to the next pair of hands.`; }
  });
  /* What was said about now, taken as if it had been so at first: the habit of the idea below. */
  const early = c => { const t = { now: 'was', nownot: 'wasnot', nowtie: 'wastie' }[c.t]; return t ? Object.assign({}, c, { t }) : c; };
  add('passed', [3, 9], 'What somebody has now, their neighbour had at first.', {
    n: 4, held: true, open: 0, need: 1, mid: [[2.5, 3.2], [32, 5], [32, 5.2]], kinds: (r, l) => at(l, 1, 2, 2) > 1 ? [pick(r, 'drink', 4), pick(r, 'snack', 4)] : [pick(r, r.pick(['drink', 'fruit']), 4)], ask: 'Who had what at first?',
    make(r, b) {
      const { d, T, n, level } = b, K = d.kinds.length, now = (k, p) => T[k][W.before(d, k, p)]; d.go = at(level, [1], [1, 0], [1, -1]);
      const clues = grow(r, d, [{ t: 'move', rule: true }], () => {
        const k = r.int(K), p = r.int(n), t = r.pick(at(level, ['was', 'now', 'wasnot', 'wasnot', 'nownot', 'nownot'], ['was', 'now', 'wasnot', 'nownot', 'wastie', 'nowtie', 'nowtie'], ['was', 'now', 'wasnot', 'nownot', 'wastie', 'wastie', 'nowtie', 'nowtie']));
        return t === 'was' ? { t, k, p, x: T[k][p] } : t === 'now' ? { t, k, p, x: now(k, p) } : t === 'wasnot' ? { t, k, p, x: wrong(r, n, T[k][p]) } : t === 'nownot' ? { t, k, p, x: wrong(r, n, now(k, p)) } : t === 'wastie' ? { t, k: 0, x: T[0][p], k2: 1, x2: T[1][p] } : { t, k: 0, x: now(0, p), k2: 1, x2: now(1, p) };
      }, at(level, 4, 6, 6), false, 40);
      return clues && Object.assign({ clues, r: {} }, close(level));
    },
    check: (d, a, m, level) => count(d, 'was', 'now') <= at(level, 2, 2, 1) && d.clues.some(c => !c.k && /^now/.test(c.t)) && d.clues.some(c => !c.k && /^was/.test(c.t)) && (stage(level) < 3 || count(d, 'nowtie') > 0),
    extra: (r, b) => { const k = r.int(b.d.kinds.length), p = r.int(b.n); return { t: 'wasnot', k, p, x: wrong(r, b.n, b.T[k][p]) }; },
    trap(d, a, m, r) { const e = d.clues.map(early), l = W.space(d).filter(T => e.every(c => W.val(d, c, T))); return l.length ? r.pick(l) : null; },
    why(d, a) {
      const c = d.clues.find(x => x.t === 'nowtie') || d.clues.find(x => x.t === 'now' && !x.k) || d.clues.find(x => x.t === 'nownot' && !x.k), g = (k, p) => name(d, W.before(d, k, p)), t = the(d, 0, c.x), f = c.t === 'nowtie' && the(d, 1, c.x2);
      if (f) { const p = range(d.people.length).find(q => a[1][W.before(d, 1, q)] === c.x2); return d.go[1] ? `Now ${name(d, p)} has ${t} and ${f}. They came from two sides: at first ${g(0, p)} had ${t} and ${g(1, p)} had ${f}.` : `${name(d, p)} has ${f}, now and at first. Now ${t} is there too, so at first ${g(0, p)} had it.`; }
      return c.t === 'now' ? `Now ${name(d, c.p)} has ${t}. It came from ${c.p ? 'the left' : 'the other end'}, so at first ${g(0, c.p)} had it.` : `Now ${name(d, c.p)} doesn’t have ${t}. It would have come from ${g(0, c.p)}, so ${g(0, c.p)} didn’t have it at first.`;
    }
  });
})();
