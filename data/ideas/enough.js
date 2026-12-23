/* Ideas for Enough? An idea lays out a picture; the place lists every world that fits it. First it is decided what kind of puzzle is wanted (open or settled,
   the Voice right or wrong, which form), then pictures are dealt until exactly that comes out, so that no fixed answer wins. */
(function () {
  'use strict';
  const TR = globalThis.TR, E = TR.enough, P = E.P, X = E.sets, list = E.list, cap = E.cap, LET = E.letters, NUM = E.num, range = n => Array.from({ length: n }, (_, i) => i), keys = d => Object.keys(E.can(d)).map(Number), or = l => list(l).replace(/ and ([^ ]*)$/, ' or $1');
  const BUSES = ['Lake', 'Hill', 'Town', 'Port', 'Park', 'Mill', 'Zoo', 'Beach', 'Forest', 'Bridge', 'Castle', 'Market'], SHIPS = ['Swan', 'Gull', 'Star', 'Wave', 'Pearl', 'Crab', 'Whale'], NAMES = ['Ada', 'Ari', 'Bo', 'Cem', 'Dao', 'Eli', 'Eun', 'Fay', 'Gio', 'Ida', 'Ivo', 'Jin', 'Kai', 'Lea', 'Lin', 'Mio', 'Nia', 'Oto', 'Pia', 'Raj', 'Rui', 'Sol', 'Tam', 'Uma', 'Zoe'];
  const names = (r, l, n) => { const o = []; for (const x of r.shuffle(l)) if (o.length < n && !o.some(y => y[0] === x[0])) o.push(x); return o; };
  function people(r, n) { const hairs = r.sample(TR.truth.hairs, n), cols = r.shuffle([0, 1, 2, 3]); return names(r, NAMES, n).map((x, i) => ({ name: x, hair: hairs[i], col: cols[i % 4], has: [] })); }

  /** Which puzzle it shall be, drawn before any picture is dealt, so that the shares hold whatever the pictures are like. who: open in one of four, the Voice right in one of three of the others.
      clue: settled already in one of four. wild: the Voice says something that can't be although it is open, so that a wrong Voice doesn't mean "settled". kinds: the kinds of the three facts on offer, the right one first. */
  const wish = (r, o, level) => {
    const form = o.form ? o.form(r, level) : 'who', m = { form, open: r.chance(o.open === undefined ? 0.24 : o.open), done: r.chance(0.25), right: r.chance(form === 'who' ? 0.33 : 0.5), wild: r.chance(0.6), spot: r.int(3), size: r.pick([3, 4]), rank: r() };
    return o.plan ? Object.assign(m, o.plan(r, level, m)) : m;
  };
  /** Three facts of the kinds that were drawn: one that settles it and two that don't; or three that are true and not needed. No kind is right more often than the others. */
  function trio(m, all, good, bad, kind) {
    const l = []; for (let i = 0; i < 3; i++) { const x = (m.done ? all : i ? bad : good).find(f => kind(f) === m.kinds[i] && !l.includes(f)); if (!x) return null; l.push(x); }
    l.splice(m.spot, 0, l.shift()); return l;
  }
  /* o: { form(r, level) → 'who' | 'clue' | 'leaf', open: share, plan(r, level, m) → more wishes, make(r, level, m) → data or null, tempt(d, l, r, y) → the tempting one among the options l, offers(r, d, level, m) → facts that are true, kind(fact) → its kind (its t),
          why(d, a, m), law(d, a, m) → a law, null (none in this puzzle) or false (deal again), check, tries } */
  function deal(o) {
    return function (r, level) {
      const m = wish(r, o, level);
      for (let t = 0; t < (o.tries || 1500); t++) {
        const d = o.make(r, level, m); if (!d) continue; d.notes = d.notes || []; d.form = m.form; d.more = null; const y = E.settled(d); if ((m.form === 'who' ? m.open : !m.done) !== (y === null)) continue;
        if (o.check && !o.check(d, y, m, level)) continue;
        if (d.quick) { delete d.quick; if (E.settled(d) !== y) continue; }
        const fit = y === null ? keys(d).filter(x => x >= 0) : [y], rest = range(d.opts.length).filter(i => !fit.includes(i)); if (y === null && fit.length < 2) continue;
        const among = y === null ? fit : rest, lure = o.tempt ? o.tempt(d, among, r, y) : r.pick(among); d.voice = y !== null ? m.right ? y : lure : m.wild && rest.length ? r.pick(rest) : lure;
        if (m.form === 'clue') {
          const all = o.offers(r, d, level, m), good = [], bad = []; for (const f of all) (E.settled(d, f) !== null ? good : bad).push(f); if (m.done ? all.length < 3 : !good.length || bad.length < 2) continue;
          if (m.kinds) { d.more = trio(m, all, good, bad, o.kind || (f => f.t)); if (!d.more) continue; } else { d.more = m.done ? r.sample(all, 3) : r.sample(bad, 2); if (!m.done) d.more.splice(m.spot, 0, good[0]); }
          if (o.fair && !o.fair(d, m)) continue;
        }
        const a = E.solve(d); if (d.set === 'scale' && d.facts.concat(d.more || []).every(f => f.s || f.l.length + f.r.length > 2) && E.solve(Object.assign({}, d, { apart: true })) !== a) continue;      // the same for somebody who thinks that no two weigh the same
        if (!a || (m.form === 'who' ? (a === 'x') !== m.open : (a === 's') !== m.done)) continue;
        d.why = o.why(d, a, m); if (!d.why || d.why.split(/\s+/).length > 25) continue;
        const wrong = m.form !== 'who' ? a !== 's' ? 's' : null : a === 'x' ? 't' + lure : a !== 't' + d.voice ? 't' + d.voice : null, law = o.law ? o.law(d, a, m) : null; if (law === false) continue;
        delete d.w; delete d.p; return Object.assign({ ask: ask(d), data: d, answer: a, retry: false, trap: wrong ? { move: 'else', answer: wrong } : null, d: TR.clamp((o.d || 0.4) + (a === 'x' || a[0] === 'k' ? 0.1 : 0), 0.05, 0.95) }, o.law ? { law } : {});
      }
      return null;
    };
  }
  const ask = d => { const q = X[d.set].ask(d); return d.form === 'who' ? q : d.form === 'leaf' ? `${q} One leaf may go: which one settles it for sure?` : d.set === 'scale' ? `${q} Tap the scale that settles it.` : `${q} Tap what would settle it.`; };
  const add = (id, lv, saying, o) => P.ideas.push(Object.assign({ id, lv, say: saying, draw: deal(o) }, o.lawId ? { law: { id: o.lawId } } : {}));

  /* ---------- parcels ---------- */
  const single = (a, b, w) => ({ l: [a], r: [b], s: Math.sign(w[a] - w[b]) }), flip = (r, f) => r.chance(0.5) ? f : { l: f.r, r: f.l, s: -f.s }, pair = f => f.l.concat(f.r).sort().join('');
  /** n parcels, k scales with one parcel on each side, each pair at most once. w: their weights, never shown. */
  function scales(r, n, k, w) { const all = range(n).flatMap(a => range(a).map(b => [b, a])); return r.sample(all, k).map(([a, b]) => flip(r, single(a, b, w))); }
  const parcels = (n, facts, q) => ({ set: 'scale', n, q, facts, opts: LET.slice(0, n) }), beaten = (d, i) => d.facts.some(f => f.s && (f.s > 0 === (d.q === 'most') ? f.r : f.l).includes(i));
  const wins = (d, i) => d.facts.filter(f => f.s && (f.s > 0 === (d.q === 'most') ? f.l : f.r).includes(i)).length, WORD = d => d.q === 'most' ? ['up', 'heavier', 'heaviest'] : ['down', 'lighter', 'lightest'], q = r => r.pick(['most', 'least']);
  /** How often this one goes to the wanted side, less how often to the other. */
  const score = (d, i) => TR.sum(d.facts.map(f => (f.l.includes(i) ? f.s : f.r.includes(i) ? -f.s : 0) * (d.q === 'most' ? 1 : -1)));
  const loud = (d, l, r) => { const top = Math.max(...l.map(i => wins(d, i))); return r.pick(l.filter(i => wins(d, i) === top)); };      // the one that wins most often
  const open = d => { const l = keys(d).filter(i => i >= 0).map(i => LET[i]); return `Nothing here shows which is ${WORD(d)[1]}: ${or(l)}. Each of them can be the ${WORD(d)[2]}.`; };
  add('top', [1, 2], 'You only need what the question asks. Whoever never met can’t be compared.', {
    make(r, level) { const n = level < 2 ? 3 : 4, w = r.shuffle(range(n).map(i => i + 1)), d = parcels(n, scales(r, n, n - 1, w), q(r)); return level < 2 || new Set(d.facts.flatMap(f => f.l.concat(f.r))).size === n ? d : null; },
    tempt: loud, why: (d, a) => a === 'x' ? open(d) : `Every other parcel goes ${WORD(d)[0]} somewhere. Only ${LET[+a[1]]} never does, and that is all you need.`
  });
  add('chain', [3, 5], 'If two weigh the same, what holds for one holds for the other.', {
    make(r, level) { const n = 4, w = range(n).map(() => r.range(1, 3)), d = parcels(n, scales(r, n, level < 4 ? 3 : r.pick([3, 4]), w), q(r)); return d.facts.some(f => !f.s) && d.facts.some(f => f.s) ? d : null; },
    plan: (r, level) => ({ quiet: level > 3 && r.chance(0.5) }),
    check(d, y, m) { const e = d.facts.findIndex(f => !f.s); return y === null || E.settled(d, null, range(d.facts.length).filter(i => i !== e)) === null && (!m.quiet || range(d.n).some(i => i !== y && score(d, i) >= score(d, y))); },      // without the level one it would be open. quiet: another one wins as often, but it doesn't matter
    tempt: loud,
    why(d, a) { if (a === 'x') return open(d); const y = +a[1], e = d.facts.filter(f => !f.s).find(f => [f.l[0], f.r[0]].some(i => !beaten(d, i) && i !== y)), [x, z] = [e.l[0], e.r[0]].sort((i, j) => beaten(d, j) - beaten(d, i)); return beaten(d, x) ? `${LET[x]} and ${LET[z]} weigh the same, so what is ${WORD(d)[1]} than ${LET[x]} is ${WORD(d)[1]} than ${LET[z]} too. Only ${LET[y]} is left.` : null; }
  });
  add('pairs', [7, 10], 'Two together on one side also tell something about each of them.', {
    make(r, level, m) {
      const n = 4, w = range(n).map(() => r.range(1, 6)), facts = [], k = level < 9 ? r.pick([2, 3]) : 3; for (let i = 0; i < k; i++) { const s = r.shuffle(range(n)), z = i < (level < 9 ? 1 : 2) ? r.pick([[2, 1], [2, 1], [2, 2]]) : [1, 1], l = s.slice(0, z[0]).sort(), rr = s.slice(z[0], z[0] + z[1]).sort(), sum = x => TR.sum(x.map(j => w[j])); facts.push(flip(r, { l, r: rr, s: Math.sign(sum(l) - sum(rr)) })); }
      return facts.filter(f => !f.s).length === m.level && new Set(facts.map(pair)).size === k && facts.some(f => f.l.length + f.r.length > 2) && new Set(facts.flatMap(f => f.l.concat(f.r))).size === n ? Object.assign(parcels(n, facts, q(r)), { quick: true }) : null;
    },
    tries: 6000, plan: (r, level, m) => ({ level: m.open ? r.pick([0, 0, 1, 1, 2]) : r.pick([0, 1, 1, 1, 2, 2]), quiet: r.chance(0.6) }),
    /** Settled: every scale with two on one side is needed, and it isn't enough to cross out whatever goes up. Without a level scale it always is: there it may be, so that a level scale doesn't tell that it is settled. */
    check: (d, y, m) => (y === null || range(d.facts.length).filter(i => d.facts[i].l.length + d.facts[i].r.length > 2).every(e => E.settled(d, null, range(d.facts.length).filter(i => i !== e)) === null) && (!m.level || !d.facts.some(f => f.l.concat(f.r).length < 3 && range(d.n).filter(i => i !== y).every(i => beaten(d, i)))) && (!m.level || !m.quiet || range(d.n).some(i => i !== y && score(d, i) >= score(d, y)))),
    tempt: loud,
    why(d, a) {
      if (a === 'x') return open(d); const y = +a[1], use = range(d.n).filter(i => i !== y).map(x => { const u = E.blame(d, x); return [u.length * 3 + TR.sum(u.map(i => d.facts[i].l.length + d.facts[i].r.length)), x, X.scale.reason(d, x, u)]; }).sort((p, q) => q[0] - p[0]), hard = use.find(u => u[2]);
      if (!use[0][2]) return `Put the scales together: with ${or(use.map(u => LET[u[1]]))} as the ${WORD(d)[2]}, they can’t all be right. So it is ${LET[y]}.`; const rest = use.filter(u => u !== hard && !hard[2].includes(' ' + LET[u[1]]) && hard[2][0] !== LET[u[1]]); return `${hard[2]} ${rest.length ? 'The scales rule out the others too, so' : 'So'} only ${LET[y]} is left.`;
    }
  });
  add('weigh', [5, 8], 'Only the ones that are still in the race have to meet.', {
    form: () => 'clue', make(r, level, m) { const n = 4, w = level < 7 ? r.shuffle([1, 2, 3, 4]) : range(n).map(() => r.range(1, 4)), d = parcels(n, scales(r, n, m.done ? 3 : r.pick([2, 3]), w), q(r)); d.w = w; return new Set(d.facts.flatMap(f => f.l.concat(f.r))).size === n ? d : null; },
    offers(r, d) { const used = d.facts.map(pair), l = r.shuffle(range(d.n).flatMap(a => range(a).map(b => flip(r, single(b, a, d.w)))).filter(f => !used.includes(pair(f)))); return l; },
    why(d, a) { const l = keys(d).filter(i => i >= 0); return a === 's' ? `Every other parcel is out already. Only ${LET[E.settled(d)]} can be the ${WORD(d)[2]}, so nothing is missing.` : `So far ${list(l.map(i => LET[i]))} can be the ${WORD(d)[2]}. With this scale only ${LET[E.settled(d, d.more[+a[1]])]} is left.`; }
  });

  /* ---------- leaves on a timetable. Every time is one number: minutes since midnight ---------- */
  const at = E.clock, D = d => D_(d.rows), D_ = rows => rows.map(E.digits), hid = x => x.hide[0] || x.hide[1], span = (d, i) => { const l = E.digits(d.rows[i]); return l.length > 1 ? `from ${at(l[0])} to ${at(l[l.length - 1])}` : `at ${at(l[0])}`; }, ten = m => Math.floor(m / 10);
  const ONES = [false, true], TENS = [true, false];
  /** mins: a time for each row, counted from a full hour h. */
  const sheet = (r, mins, hides, h) => { h = (h || r.range(7, 20)) * 60; const n = names(r, BUSES, mins.length); return { set: 'times', rows: mins.map((m, i) => ({ name: n[i], t: E.time(h + m), hide: hides[i] || [false, false] })), opts: n }; };
  const early = (d, l, r) => { const s = i => (d.q === 'first' ? 1 : -1) * E.digits(d.rows[i])[d.q === 'first' ? 0 : E.digits(d.rows[i]).length - 1], v = Math.min(...l.map(s)); return r.pick(l.filter(i => s(i) === v)); };
  add('leaf', [1, 3], 'A leaf only matters if what is under it can change the answer.', {
    plan: r => ({ tens: r.chance(0.4) }),
    make(r, level, m) {
      const n = level < 3 ? 3 : 4, wide = r.pick([30, 60, 90]), k = level < 2 ? 1 : level < 3 ? 2 : 3, on = r.sample(range(n), k), hides = {}, mins = r.sample(range(wide), n), odd = m.tens ? r.pick(on) : -1; for (const i of on) hides[i] = i === odd || m.tens && r.chance(0.3) ? TENS : ONES;
      return Object.assign(sheet(r, mins, hides), { q: r.pick(['first', 'last']) });
    },
    check: (d, y) => y === null || d.rows.some((x, i) => hid(x) && (i === y || Math.abs(ten(E.min(x.t)) - ten(E.min(d.rows[y].t))) < 3)),
    tempt: early,
    why(d, a) { const L = D(d), f = d.q === 'first'; if (a !== 'x') { const y = +a[1], rest = L.filter((_, i) => i !== y).flat(), m = f ? Math.max(...L[y]) : Math.min(...L[y]), h = hid(d.rows[y]); return f ? `${d.rows[y].name} leaves at ${at(m)}${h ? ' at the latest' : ''}. No other bus can leave before ${at(Math.min(...rest))}.` : `${d.rows[y].name} leaves at ${at(m)}${h ? ' at the earliest' : ''}. All other buses have left by ${at(Math.max(...rest))}.`; } const [x, z] = E.pair(d).map(p => p[0]); return `${d.rows[x].name} leaves ${span(d, x)}, ${d.rows[z].name} ${span(d, z)}. Either of them can be ${d.q}.`; }
  });
  /** The same list for somebody who thinks that two buses in it may leave in the same minute: which ones can have the time asked for? */
  const loose = d => { const L = D(d); return range(L.length).filter(i => { if (!L[i].includes(d.v)) return false; let last = -1; return L.every((l, j) => { const m = j === i ? d.v : l.find(q => q >= last && q !== d.v); if (m === undefined || m < last) return false; last = m; return true; }); }); };
  add('list', [3, 5], 'The neighbours in the list say what can be under a leaf.', {
    make(r, level) {
      const n = 4, base = r.range(3, 44), gaps = range(n).map(() => r.range(1, 6)), mins = gaps.map((_, i) => base + TR.sum(gaps.slice(0, i + 1)) - gaps[0]); if (mins[n - 1] > 59) return null;
      const hides = {}; for (const i of range(n)) if (r.chance(level < 4 ? 0.65 : 0.8)) hides[i] = r.pick([ONES, ONES, TENS, [true, true]]);
      const d = Object.assign(sheet(r, mins, hides), { q: 'at', sorted: true, lines: ['The list runs from early to late.'] }); d.v = E.min(r.pick(d.rows).t); return d.rows.filter(hid).length > 1 ? d : null;
    },
    check: (d, y) => { const can = D(d).filter(l => l.includes(d.v)).length; return can > 1 && !d.rows.some(x => !hid(x) && E.min(x.t) === d.v) && TR.same(loose(d), keys(d)); },
    tempt: (d, l, r) => { const f = l.filter(i => E.digits(d.rows[i]).includes(d.v)); return r.pick(f.length ? f : l); },
    why(d, a) { const fit = D(d).map((l, i) => l.includes(d.v) ? d.rows[i].name : '').filter(Boolean); if (a !== 'x') return `By the digits, ${list(fit)} could leave at ${at(d.v)}. But the list runs from early to late, and that leaves only ${d.rows[+a[1]].name}.`; const l = keys(d).filter(i => i >= 0).map(i => d.rows[i].name); return `${list(l)} can${l.length > 2 ? ' all' : ' both'} be the one at ${at(d.v)}, and the list still runs from early to late.`; }
  });
  add('lift', [6, 8], 'Most leaves cover something nobody needs. One of them decides.', {
    form: () => 'leaf', tries: 3000,
    /** ones: the leaf that decides covers the last digit. near: how many leaves in the hour that counts cover nothing that matters. far: how many buses of the wrong hour have a leaf that looks as if anything could be under it. */
    plan(r) { const near = r.pick([1, 1, 2]); return { ones: r.chance(0.6), near, far: near < 2 && r.chance(0.85) ? 1 : 0 }; },
    make(r, level, m) {
      const n = level < 8 ? 4 : 5, q = r.pick(['first', 'last']), up = q === 'first' ? 1 : -1, T = r.range(12, 47), mins = [], hides = []; let far = m.far, near = m.near;      // T: the time of the one that is first if the leaf that decides doesn't say something else. Built for "first" in the hours 0 and 1, turned round for "last"
      if (m.done) { const leaf = r.chance(0.6); mins.push(T); hides.push(leaf ? ONES : null); if (leaf) { const z = r.range(ten(T) + 1, 11) * 10; mins.push(z + r.int(10), z + r.int(10)); hides.push(null, ONES); } } else { mins.push(T, m.ones ? ten(T) * 10 + r.int(10) : r.int(6) * 10 + r.int(10)); hides.push(null, m.ones ? ONES : TENS); }
      while (mins.length < n) { const open = hides.filter(Boolean).length < 3; if (open && near > 0) { near--; mins.push(r.range(ten(T) * 10 + 10, 59)); hides.push(ONES); } else if (open && far > 0) { far--; mins.push(60 + r.int(60)); hides.push(TENS); } else { mins.push(r.range(ten(T) * 10 + 10, 119)); hides.push(open ? ONES : null); } }
      if (hides.filter(Boolean).length !== 3) return null; const flip = x => up > 0 ? x : 119 - x, order = r.shuffle(range(n)), h = r.range(7, 20);
      const d = Object.assign(sheet(r, order.map(i => flip(mins[i])), order.map(i => hides[i]), h), { q, apart: true, lines: ['No two buses leave in the same minute.'] }); d.leaves = range(n).filter(i => hid(d.rows[i])); return new Set(mins).size === n ? d : null;
    },
    tempt: early,
    why(d, a) { const L = D(d), f = d.q === 'first'; if (a === 's') { const y = E.settled(d), m = f ? Math.max(...L[y]) : Math.min(...L[y]); return `${d.rows[y].name} leaves at ${at(m)}${hid(d.rows[y]) ? f ? ' at the latest' : ' at the earliest' : ''}, ${f ? 'before' : 'after'} all others. No leaf can change that.`; } const k = d.leaves[+a[1]], rest = Object.assign({}, d, { rows: d.rows.filter((_, i) => i !== k) }), y = E.settled(rest); return y === null ? null : `Without ${d.rows[k].name}, ${rest.rows[y].name} would be ${d.q}. ${d.rows[k].name} can leave as early as ${at(L[k][0])} or as late as ${at(L[k][L[k].length - 1])}. Only that leaf matters.`; }
  });
  add('both', [4, 6], 'You don’t have to know which way it was if all ways end the same.', {
    /** note: what a note says about the time under the leaf. Without it the ship would be open; it leaves the early or the late part, so that no digit is always a good guess. For an open one it is a note that doesn't settle it.
        both: a note on either side. low, high: how many ships leave before and after the ones that make the difference. */
    plan(r, level, m) {
      const n = 4, note = m.open ? r.pick([null, 'after', 'before', 'after', 'before']) : r.chance(0.12) ? null : level > 4 && r.chance(0.35) ? 'both' : r.pick(['before', 'after']), low = r.int(note === null && !m.open ? n + 1 : n - 1);
      return { note, low, high: n - low - (note === null && !m.open ? 0 : note === 'both' ? 2 : 1), mid: r.chance(0.35) };      // mid: whoever puts the middle digit under the leaf is right, although the note says otherwise or doesn't matter
    },
    make(r, level, m) {
      const h = r.range(7, 18), hide = level < 5 || r.chance(0.5) ? ONES : TENS, bus = { name: 'Bus', t: E.time(h * 60 + r.int(60)), hide }, ride = r.pick([15, 20, 25, 30, 35, 40, 50]), all = E.digits(bus), wide = hide === TENS, step = wide ? 10 : 1, base = wide ? h * 60 : all[0], M = all[wide ? 3 : 5] + ride, notes = [], cuts = [], A = all[0] + ride, B = all[all.length - 1] + ride;      // there between A and B, at M with the middle digit
      if (m.open || m.note === 'after' || m.note === 'before') { if (m.note) notes.push({ t: m.note, v: base + step * (m.open ? wide ? 3 : 5 : m.note === 'after' ? m.mid ? r.pick(wide ? [3, 4] : [4, 5, 6, 7]) : wide ? 4 : r.pick([6, 7]) : m.mid ? r.pick(wide ? [3, 4] : [4, 5, 6]) : r.pick(wide ? [2, 3] : [3, 4])) }); }
      else if (m.note === 'both') { const [v, w] = r.pick(wide ? m.mid ? [[1, 4], [2, 5]] : [[1, 3], [3, 5], [3, 5]] : m.mid ? [[2, 7], [3, 7], [3, 8]] : [[1, 5], [1, 4], [5, 9], [5, 8], [5, 9], [5, 8]]); notes.push({ t: 'after', v: base + step * v }, { t: 'before', v: base + step * w }); }
      const d = { set: 'ship', bus, ride, lines: [`The ride takes ${ride} minutes.`], notes, rows: [] }, left = X.ship.minutes(d); if (left.length < 2) return null; const a = left[0] + ride, b = left[left.length - 1] + ride, cut = (x, y) => { if (x > y) return false; cuts.push(r.range(x, y)); return true; };
      /* the ships that make the difference: with an early time under the leaf one would catch the first of them, with a late one miss the second */
      if (m.open) { if (!cut(a + 1, b - 1)) return null; } else if (m.note) { const early = m.note !== 'before', late = m.note !== 'after', out = M < a || M > b; if (m.note === 'both' && out === m.mid) return null; if (early && !(m.mid ? cut(A + 2 * step + 1, Math.min(M, a) - 1) : M < a ? cut(M + 1, a - 1) : cut(A + 1, a - 1)) || late && !(m.mid ? cut(Math.max(M, b) + 1, Math.max(Math.max(M, b) + 1, A + 7 * step - 1)) : M > b ? cut(b + 1, M - 1) : cut(b + 1, B - 1))) return null; }
      const ts = cuts.slice(), gap = () => r.range(wide ? 14 : 7, wide ? 40 : 28);
      for (let i = 0, t = B + r.range(1, 12); i < m.high; i++, t += gap()) ts.push(t); for (let i = 0, t = A - r.range(1, 14); i < m.low; i++, t -= gap()) ts.unshift(t); if (ts[0] < h * 60 || cuts.some(c => [a, b, A, B].includes(c))) return null;      // never in the very minute of the first or the last arrival
      const nm = names(r, SHIPS, ts.length); d.rows = ts.map((t, i) => ({ name: nm[i], t: E.time(t), hide: [false, false] })); d.opts = nm; return d;
    },
    check(d, y, m) { if (m.note && y !== null && d.notes.some((_, i) => E.settled(Object.assign({}, d, { notes: d.notes.filter((_, j) => j !== i) })) !== null)) return false; const l = X.ship.minutes(d).map(q => q + d.ride), t = d.rows.map(X.ship.at); return y === null || t.some(x => Math.abs(x - l[0]) < 9 || Math.abs(x - l[l.length - 1]) < 9); },      // every note is needed, and there is a near miss
    why(d, a) { const l = X.ship.minutes(d).map(m => m + d.ride), i = d.rows.map(X.ship.at), x = d.rows[i.findIndex(t => t > l[0])], by = d.notes.length ? `With the note${d.notes.length > 1 ? 's' : ''}, you` : 'You'; return a === 'x' ? `${by} are there at ${at(l[0])} at the earliest and at ${at(l[l.length - 1])} at the latest. The ${x.name} leaves in between.` : `${by} are there between ${at(l[0])} and ${at(l[l.length - 1])}. No ship leaves in that time, so it is the ${d.rows[+a[1]].name} either way.`; }
  });
  const FACTS = { before: 2, right: 2, first: 1, last: 1, notfirst: 1, notlast: 1, mid: 3 };
  /** Every true sentence about this order. p: the place of each bus. */
  const said = (p, kinds) => { const n = p.length, o = []; for (const t of kinds) for (const a of range(n)) if (FACTS[t] < 2) o.push({ t, a }); else for (const b of range(n)) if (b !== a) { if (FACTS[t] < 3) o.push({ t, a, b }); else for (const c of range(b)) if (c !== a) o.push({ t, a, b, c }); } return o; };
  const HOLD = (x, p) => { const n = p.length; return { before: () => p[x.a] < p[x.b], right: () => p[x.a] === p[x.b] + 1, first: () => !p[x.a], last: () => p[x.a] === n - 1, notfirst: () => !!p[x.a], notlast: () => p[x.a] !== n - 1, mid: () => (p[x.a] - p[x.b]) * (p[x.a] - p[x.c]) < 0 }[x.t](); };
  add('dull', [9, 12], 'The fact that settles most is often the one that sounds least.', {
    form: () => 'clue', tries: 4000, kind: x => x.t === 'first' || x.t === 'last' ? 'end' : x.t === 'notfirst' || x.t === 'notlast' ? 'not' : x.t,
    plan(r) { const k = r.shuffle(['before', 'right', 'end', 'not', 'mid']), p = r.pick(['before', 'before', 'right', 'end', 'not', 'not', 'mid']); return { kinds: [p].concat(k.filter(x => x !== p)).slice(0, 3) }; },
    make(r, level, m) {
      const n = level < 11 ? 4 : 5, p = r.shuffle(range(n)), nm = names(r, BUSES, n), end = r.pick(['first', 'last']), l = said(p, ['before', 'right', 'notfirst', 'notlast', 'mid']).filter(x => HOLD(x, p));
      return { set: 'order', q: end, rows: nm.map(x => ({ name: x })), notes: r.sample(l, n - (m.done ? 1 : r.pick([1, 1, 2]))), opts: nm, p };
    },
    check(d, y) { const all = range(d.notes.length); return d.notes.filter(x => x.t === 'mid').length < 2 && new Set(d.notes.flatMap(x => [x.a, x.b, x.c]).filter(x => x !== undefined)).size >= 3 && (y === null || all.every(i => E.settled(d, null, all.filter(j => j !== i)) === null)); },      // settled: every note is needed
    offers(r, d) { const p = d.p, l = said(p, ['before', 'right', 'first', 'last', 'notfirst', 'notlast', 'mid']).filter(x => HOLD(x, p) && !(x.t === d.q) && !d.notes.some(y => TR.same(x, y))); return r.shuffle(l); },
    fair(d) { return d.more.concat(d.notes).filter(x => x.t === 'mid').length < 3 && E.solve(Object.assign({}, d, { oneway: true })) === E.solve(d); },      // the same for somebody who hears "between A and B" as "first A, then B"
    why(d, a) { const n = i => d.rows[i].name, l = keys(d); return a === 's' ? `The notes are enough. Whoever tries to put another bus ${d.q} breaks one of them. Only ${n(E.settled(d))} fits.` : `So far ${list(l.map(n))} can be ${d.q}. With “${E.told(d, +a[1]).replace(/\.$/, '')}” only ${n(E.settled(d, d.more[+a[1]]))} is left.`; }
  });

  /* ---------- the dog in the snow ---------- */
  /** A walk of k steps over n houses, no trail twice. shut: it ends where it began. */
  function walk(r, n, k, shut) { const s = r.int(n), t = []; let at = s; for (let i = 0; i < k; i++) { const to = r.pick(range(n).filter(x => x !== at && !t.some(q => q[0] === at && q[1] === x) && (i < k - 1 || !shut || x === s))); if (to === undefined) return null; t.push([at, to]); at = to; } return (at === s) === shut ? { t: r.shuffle(t), way: t, s, end: at } : null; }
  const inOut = (d, i) => X.snow.count(d, i), town = (n, t) => ({ set: 'snow', n, trails: t, lines: ['Fresh snow. All prints are from one dog.'], opts: range(n).map(i => String(i + 1)) });
  const homeWhy = (d, y) => `The dog went into house ${y + 1} once more than out of it. So it is still there.`;
  add('dog', [2, 5], 'Count in and out: where the dog went in once more than out, it still is.', {
    /** note, from level 4 on: a round trip can be settled by a note, and one that doesn't help leaves it open. */
    plan: (r, level, m) => ({ round: m.open || level > 3 && r.chance(0.15), note: level > 3 && (m.open ? r.chance(0.4) : r.chance(0.5)), slept: r.chance(0.6) }),      // slept: where it slept is said about walks that end somewhere else, too
    make(r, level, m) {
      const n = level < 4 ? r.pick([3, 4]) : 4, w = walk(r, n, level < 3 ? r.pick([2, 3]) : level < 4 ? r.pick([3, 4]) : level < 5 ? r.pick([4, 5]) : r.pick([5, 6]), m.round); if (!w) return null; const d = town(n, w.t);
      if (m.round && !m.open) d.notes = [{ t: 'slept', a: w.s }];
      else if (m.note) { const l = range(n).filter(a => a !== w.s && inOut(d, a)[0]).map(a => ({ t: 'notslept', a })).concat(m.round ? [] : [{ t: 'slept', a: w.s }]), f = l.filter(x => m.round || (x.t === 'slept') === m.slept); if (!f.length) return null; d.notes = [r.pick(f)]; }
      return d;
    },
    tempt(d, l, r) { const c = l.filter(i => inOut(d, i)[0] > 0).concat(l.filter(i => inOut(d, i)[0] > 1)); return r.pick(c.length ? c : l); },
    why: (d, a, m) => a === 'x' ? 'The dog went into every house as often as out. So it is back where it began, and nobody knows where that was.' : m.round ? `The dog went into every house as often as out, so it is back where it began: in house ${+a[1] + 1}.` : homeWhy(d, +a[1])
  });
  add('trail', [7, 10], 'A round trip ends where it began. So ask about the beginning.', {
    form: () => 'clue', tries: 1500, kind: x => x.t === 'notslept' || x.t === 'notnow' ? 'not' : x.t,
    /** round: only a round trip leaves it open, but a note can settle that too. note: 'idle' takes one house out and settles nothing alone. */
    plan(r, level, m) {
      const round = !m.done || r.chance(0.4), say = r.pick(level < 9 ? ['first', 'last', 'before', 'slept'] : ['first', 'last', 'slept']), k = r.shuffle(['first', 'last', 'before', 'not'].filter(x => !m.done || !round || x !== say || x === 'before')), p = m.done ? null : r.pick(['first', 'first', 'last', 'last', 'before', 'before', 'before', 'not', 'not', 'slept']);
      const kinds = m.done ? (!round && r.chance(0.35) ? ['slept'] : []).concat(k).slice(0, 3) : [p].concat(k.filter(x => x !== p)).slice(0, 3), idle = r.pick(['first', 'last', 'before', 'not'].filter(x => !kinds.includes(x) || x === 'before' || x === 'not'));      // there is only one true "first" and one true "last"
      return { round, say, idle, kinds, note: round && m.done ? 'good' : p === 'not' || r.chance(0.35) ? 'idle' : null };
    },
    make(r, level, m) {
      const n = 4, w = walk(r, n, level < 9 ? r.pick([4, 5]) : r.pick([5, 6]), m.round); if (!w || new Set(w.t.flat()).size < (level < 9 || m.kinds[0] === 'not' && !m.done ? 3 : 4)) return null; const d = town(n, w.t);
      d.w = { way: w.way.map(t => w.t.findIndex(x => x[0] === t[0] && x[1] === t[1])), from: w.s, to: w.end }; if (!m.note) return d; const left = x => Object.keys(E.can(d, x)).length, x = snow(r, d).find(x => !m.round ? x.t !== 'slept' : m.note === 'good' ? x.t === m.say && left(x) === 1 : m.kinds[0] === 'not' ? left(x) === 2 : left(x) > 1 && (x.t === m.idle || m.idle === 'not' && /not/.test(x.t))); if (!x) return null; d.notes = [x]; return d;
    },
    offers: (r, d) => snow(r, d).filter(x => !d.notes.some(y => TR.same(x, y) || x.a === y.a && /not/.test(x.t) && /not/.test(y.t))),      // in a round trip "didn't sleep there" and "isn't there now" say the same
    fair(d) { const l = d.more.concat(d.notes); return !(l.some(x => x.t === 'slept') && l.some(x => x.t === 'notslept')); },
    why(d, a, m) {
      const y = E.settled(d), note = d.notes.length ? E.words(d, 0).replace(/\.$/, '') : ''; if (a === 's') return m.round ? `A round trip ends where it began. With “${note}” that is house ${y + 1}, and nothing is missing.` : `The dog went into house ${y + 1} once more than out of it. So it is there, and nothing is missing.`;
      return `A round trip ends where it began. With “${E.told(d, +a[1]).replace(/\.$/, '')}” that can only be house ${E.settled(d, d.more[+a[1]]) + 1}.`;
    }
  });
  /** Everything that is true about this walk. */
  const snow = (r, d) => { const o = [], T = d.trails; for (const a of range(d.n)) if (inOut(d, a)[0] + inOut(d, a)[1] > 0) for (const t of ['slept', 'notslept', 'first', 'last', 'notnow']) o.push({ t, a }); for (const i of range(T.length)) for (const j of range(T.length)) if (i !== j) o.push({ t: 'before', i, j, p: T[i], q: T[j] }); return r.shuffle(o.filter(x => X.snow.holds(d, d.w, x))); };

  /* ---------- coats: “if” runs one way ---------- */
  /** What somebody finds who also reads the rule the other way round: a coat on the hook is the same as being at home. */
  const both = d => { const n = d.people.length, h = d.coat.reduce((m, c, i) => c ? m | 1 << i : m, 0), o = range(n).filter(i => !!(h >> i & 1) === (d.q === 'sing') && d.notes.every(x => X.hooks.holds(d, { h, who: i }, x))); return o.length === 1 ? o[0] : null; };
  E.bothWays = both;
  /** Everything that is true in this world, as facts. */
  const coats = (r, d) => {
    const o = [], w = d.w, side = home => range(4).filter(i => !!(w.h >> i & 1) === home);
    for (const home of [true, false]) { const l = side(home), n = l.length; if (n && n < 4) o.push({ t: 'only', home, k: n }); for (let k = home === (d.q === 'sing') ? 2 : 1; k <= Math.min(3, n); k++) o.push({ t: 'least', home, k }); for (const a of l) { o.push({ t: 'is', a, home }); for (const b of l) if (b < a) { o.push({ t: 'all', l: [b, a], home }); for (const c of l) if (c < b) o.push({ t: 'all', l: [c, b, a], home }); } } }
    const l = r.shuffle(o.concat({ t: 'coat', on: d.coat[w.who] }).filter(x => !d.notes.some(z => TR.same(x, z)))), high = l.filter(x => x.t === 'least').sort((x, y) => y.k - x.k), two = l.filter(x => x.t === 'all'); return r.chance(0.7) ? high.concat(two, l.filter(x => x.t !== 'least' && x.t !== 'all')) : l;      // "at least three" and two names stand there often when they settle nothing, too: the longest one must not be a good guess
  };
  const COAT = x => x.t === 'is' || x.t === 'all' ? x.t === 'all' && x.l.length > 2 ? 'three' : 'who' : x.t;      // the kinds of facts here: a count, at least so many, one or two names, three names, the coat of the one in question
  add('coat', [5, 8], 'The rule runs one way: one kind of hook tells something, the other kind tells nothing.', {
    lawId: 'if', form: r => r.chance(0.22) ? 'who' : 'clue', open: 0.26, tries: 4000, kind: COAT,
    /** blind: the hooks that count here tell nothing (the law). Otherwise they tell something, and left people are left by them. note: 'good' settles it, 'idle' doesn't, 'others' takes out all that are left but one, 'one' takes out one of three; say: its kind.
        crowd: how many are really on the side that is asked about. kinds: the facts on offer, the right one first. The strong ones ("at least three", three names) and the coat are drawn so that none of them is a good guess. */
    plan(r, level, m) {
      const late = level > 6, idle = late && r.chance(0.5) ? 'idle' : null, left = r.chance(late ? 0.6 : 0.4) ? r.pick([2, 3]) : 1, good = r.pick(['only', 'least', 'three', 'coat']), plain = r.shuffle(['only', 'least', 'three']), two = l => r.sample(l, 2);
      const clear = { blind: false, left, note: left > 1 ? 'others' : null }, blind = more => Object.assign({ blind: true, left: 1, note: idle }, more);
      if (m.form === 'who') return m.open ? r.chance(0.7) ? blind({ say: r.pick(['least', 'who']) }) : { blind: false, left: r.pick([2, 3]), note: idle, say: r.pick(['only', 'least', 'who', 'coat']) } : r.chance(0.6) ? clear : blind({ note: 'good', say: good });
      if (m.done) return r.chance(0.6) ? Object.assign(clear, { kinds: left > 1 ? ['coat', left > 2 ? 'three' : 'who', r.pick(['only', 'least'])] : ['coat'].concat(two(plain)) }) : blind({ note: 'good', say: good, kinds: good === 'coat' ? plain : ['coat'].concat(two(plain.filter(x => x !== good))) });
      if (late && r.chance(0.12)) return blind({ note: 'others', kinds: ['coat', 'only', r.pick(['least', 'who'])] });      // the coat tells that it is somebody else
      if (r.chance(0.18)) { const three = late && r.chance(0.4); return { blind: false, left: three ? 3 : 2, note: three ? 'one' : null, kinds: ['who', 'coat', r.pick(['only', 'least'])] }; }
      const right = r.pick(['only', 'least', 'names', 'coat']), others = r.chance(0.8) ? two(plain) : ['least', 'who'];      // where three have to be on the other side, every true "exactly" settles it: there it can't be one of the others
      return blind({ kinds: right === 'coat' ? ['coat'].concat(others) : right === 'only' ? ['only', 'least', 'who'] : right === 'least' ? ['least'].concat(r.pick([['least', 'who'], ['who', 'who']])) : [idle ? 'who' : 'three'].concat(r.pick([['who', 'least'], ['least', 'least']])), crowd: right === 'coat' ? others.includes('three') ? 3 : r.pick([2, 3, 3]) : 1 });
    },
    make(r, level, m) {
      const ps = people(r, 4), q = r.pick(['sing', 'ring']), sing = q === 'sing', odd = r.sample(range(4), m.left), d = { set: 'hooks', people: ps, coat: range(4).map(i => odd.includes(i) === sing), rule: sing === m.blind ? 'out' : 'in', q, lines: [], opts: ps.map(x => x.name), notes: [] };
      const all = [[], [], []]; X.hooks.each(d, null, null, w => { const k = range(4).filter(i => !!(w.h >> i & 1) === sing).length; if (k < 4) all[k - 1].push(w); }); d.w = r.pick(m.crowd ? all[m.crowd - 1] : r.pick(all.filter(l => l.length))); if (!d.w) return null;      // what is really so: one, two or three people on the side that is asked about
      if (m.note === 'others' || m.note === 'one') {      // people who are on the other side, against what one would think from the hooks or not
        const l = (m.blind ? range(4).filter(i => i !== odd[0]) : odd).filter(i => i !== d.w.who), take = m.note === 'one' ? l.slice(0, 1) : l, x = take.length > 1 ? { t: 'all', l: take.sort(), home: !sing } : { t: 'is', a: take[0], home: !sing }; if (take.length > 2 || !X.hooks.holds(d, d.w, x)) return null; d.notes = [x];
      } else if (m.note) { const x = coats(r, d).find(f => (m.say === undefined || COAT(f) === m.say) && (E.settled(d, f) !== null) === (m.note === 'good')); if (!x) return null; d.notes = [x]; }
      d.lines = [X.hooks.rule(d)].concat(d.notes.some(x => x.t === 'only' && x.home === sing) ? [] : X.hooks.some(d)); return d;
    },
    check: (d, y, m) => m.left > 1 || both(d) !== null, tempt: (d, l, r) => l.includes(both(d)) ? both(d) : r.pick(l),
    offers: coats, fair(d, m) { if (!m.done) return true; const other = Object.assign({}, d, d.notes.length ? { notes: [] } : { rule: d.rule === 'in' ? 'out' : 'in' }); m.over = d.more.findIndex(x => E.settled(other, x) !== null); return m.over >= 0; },      // over: a fact for whoever overlooks the note, or takes the rule for the other one
    law(d, a, m) { const y = both(d); if (m.left > 1 && a !== 's' && (m.form !== 'who' || a === 'x')) return null; return m.form === 'who' ? a === 'x' ? { without: 't' + y } : { without: 'x', turned: true } : a === 's' ? { without: 'k' + m.over, turned: true } : { without: 's' }; },
    why(d, a, m) {
      const n = i => d.people[i].name, sing = d.q === 'sing', fact = a[0] === 'k' ? d.more[+a[1]] : d.notes[0] || null, y = E.settled(d, a[0] === 'k' ? fact : null), fit = keys(d), sure = range(4).find(i => d.coat[i] === sing), told = fact ? X.hooks.say(fact, d).replace(/\.$/, '') : '', end = a === 's' ? ', and nothing is missing' : '', rule = sing ? 'Whoever is at home has hung up their coat.' : 'Nobody goes out without their coat.';
      if (!m.blind) return a === 'x' ? `${rule} That leaves ${list(fit.map(n))}, and nothing shows which of them it is.` : a[0] === 'k' ? `${sing ? 'An empty hook means: out.' : 'A coat on the hook means: at home.'} That leaves ${list(fit.map(n))}. “${told}” leaves only ${n(y)}.` : `${rule}${told ? ` ${told}.` : ''} So only ${n(y)} can be the one ${sing ? 'inside' : 'outside'}${end}.`;
      if (a === 'x' || a[0] === 'k') {
        const other = n(fit.find(i => i !== sure)), blank = sing ? 'An empty hook means nothing' : 'A coat on the hook means nothing'; if (a === 'x') return sing ? `A coat on the hook means: at home. An empty hook means nothing. ${other} can be inside with the coat on.` : `An empty hook means: out. A coat on the hook means nothing. ${other} can be out without it.`;
        if (fact.t !== 'coat') return `${blank}: ${other} can be ${sing ? 'inside' : 'outside'} too. “${told}” leaves only ${n(y)}.`;
        return y !== sure ? `${blank} here. ${n(sure)}’s ${sing ? 'coat is on the hook' : 'hook is empty'}, so it isn’t ${n(sure)}. That leaves only ${n(y)}.` : sing ? `${blank} here. But the one who sings has hung up their coat, and only ${n(y)}’s is on a hook.` : `${blank} here. But a coat that is worn isn’t on a hook, and only ${n(y)}’s hook is empty.`;
      }
      return fact.t === 'coat' ? sing ? `The one who sings has hung up their coat. Only ${n(y)}’s coat is on a hook${end}.` : `The one who rings is wearing their coat, so it isn’t on a hook. Only ${n(y)}’s hook is empty${end}.` : `${n(sure)}’s ${sing ? `coat is here, so ${n(sure)} is at home` : `hook is empty, so ${n(sure)} is out`}. With “${told}” nobody else can be${end}.`;
    }
  });

  /** The numbers on offer, m.size of them in any case: how many there are must not tell whether it is open. fit: the ones that can be, others: some that can't. With one that fits, its place among the numbers is drawn, too. */
  const numbers = (r, fit, others, m) => {
    let l = null; if (fit.length > 1) l = fit.length > m.size || others.length < m.size - fit.length ? null : fit.concat(r.sample(others, m.size - fit.length));
    else { const rank = Math.floor(m.rank * m.size), lo = others.filter(x => x < fit[0]), hi = others.filter(x => x > fit[0]); if (lo.length >= rank && hi.length >= m.size - 1 - rank) l = fit.concat(r.sample(lo, rank), r.sample(hi, m.size - 1 - rank)); }
    return l && l.sort((x, y) => x - y);
  };

  /* ---------- bills ---------- */
  const THINGS = [['cup', 'cups', 'plate', 'plates'], ['pen', 'pens', 'book', 'books'], ['apple', 'apples', 'melon', 'melons'], ['sock', 'socks', 'hat', 'hats'], ['stamp', 'stamps', 'card', 'cards'], ['egg', 'eggs', 'cake', 'cakes'], ['bun', 'buns', 'pie', 'pies'], ['nail', 'nails', 'brush', 'brushes']];
  add('bill', [6, 9], 'It looks like too little, but nobody buys half a cup. Try them one by one.', {
    make(r, level, m) {
      const [a1, a2, b1, b2] = r.pick(THINGS), p = r.range(2, level < 8 ? 4 : 6), pb = r.range(p + 1, level < 8 ? 7 : 9), a = r.range(1, 7), b = r.range(1, level < 8 ? 3 : 5), total = a * p + b * pb; if (pb % p === 0 || total > (level < 8 ? 32 : 48)) return null;
      const d = { set: 'bill', things: [{ one: a1, many: a2, p }, { one: b1, many: b2, p: pb }], total, values: [], opts: [] }; const sols = []; for (let x = 1; x * p < total; x++) if ((total - x * p) % pb === 0 && total > x * p) sols.push(x); if (sols.length > 3 || sols.length === 1 && (total % p === 0 || total % pb === 0)) return null;      // settled even for somebody who thinks "none" is a number too
      d.values = numbers(r, sols, range(12).map(i => i + 1).filter(x => !sols.includes(x) && x * p < total && Math.abs(x - sols[0]) < 5), m); if (!d.values) return null; d.opts = d.values.map(String); return d;
    },
    why(d, a) { const [x, y] = d.things, two = a === 'x' ? E.pair(d).map(p => p[1]) : Object.values(E.can(d)); if (a === 'x') return `${two[0][0]} ${two[0][0] > 1 ? x.many : x.one} and ${two[0][1]} ${two[0][1] > 1 ? y.many : y.one} make ${d.total}. So do ${two[1][0]} and ${two[1][1]}.`; return `Take away one ${y.one}, then two, and so on. Only ${d.total} − ${two[0][1] * y.p} leaves a number that ${x.many} at ${x.p} can make.`; }
  });

  add('torn', [10, 12], 'Even half a number can be enough, when the rest comes in whole pieces.', {
    make(r, level, m) {
      const [a1, a2, b1, b2] = r.pick(THINGS), p = r.range(2, 6), pb = p + r.range(3, 7), n = r.range(level < 12 ? 5 : 6, level < 12 ? 7 : 9), sum = x => x * p + (n - x) * pb, x = r.range(1, n - 1), tens = Math.floor(sum(x) / 10); if (pb > 12 || tens < 1 || sum(1) > 99) return null;
      const sols = range(n - 1).map(i => i + 1).filter(i => Math.floor(sum(i) / 10) === tens), near = range(n - 1).map(i => i + 1).filter(i => !sols.includes(i)); if (sols.length > 3 || [0, n].some(i => Math.floor(sum(i) / 10) === tens)) return null;      // … also for somebody who thinks "none" is a number
      const values = numbers(r, sols, near, m); if (!values) return null;
      return { set: 'bill', things: [{ one: a1, many: a2, p }, { one: b1, many: b2, p: pb }], pieces: n, tens, values, opts: values.map(String) };
    },
    why(d, a) { const [x, y] = d.things, n = d.pieces, all = range(n - 1).map(i => (n - i - 1) * x.p + (i + 1) * y.p), two = a === 'x' ? E.pair(d).map(p => p[1]) : Object.values(E.can(d)); if (a === 'x') { const t = ([u, v]) => `${u} ${u > 1 ? x.many : x.one} and ${v} ${v > 1 ? y.many : y.one} make ${u * x.p + v * y.p}`; return `${t(two[0])}, ${t(two[1])}. Both begin with ${E.an(d.tens)}.`; } return `Each ${y.one} instead of ${E.an(x.one)} adds ${y.p - x.p}: ${all.join(', ')}. Only ${two[0][0] * x.p + two[0][1] * y.p} begins with ${E.an(d.tens)}.`; }
  });

  /* ---------- somebody else could solve it ---------- */
  let sums = null;
  /** Every note of this kind that gives a puzzle: three or four parcels, a sum, sometimes a highest weight, which number is covered, which one is asked for. open: several answers fit · done: one · odd: one, although the friend doesn't know them all. */
  function sumDeals() {
    if (sums) return sums; sums = { open: [], done: [], odd: [] };
    for (const n of [3, 4]) for (let total = n < 4 ? 8 : 12; total < 31; total++) for (const most of [0, 6, 7, 8, 9, 10, 11, 12]) {
      const l = E.packs({ n, total, most }), size = l.length; if (size < 3 || size > 12 || most && size === E.packs({ n, total }).length) continue;
      for (const hide of n < 4 ? [0, 1, 2] : [0, 3]) for (const friend of [true, false]) for (const q of n < 4 ? [0, 1, 2] : [0, 3]) if (q !== hide) {
        const s = { n, total, most, hide, friend, ask: q }, v = l => [...new Set(l.map(w => w[q]))].sort((a, b) => a - b), fit = v(X.sum.fits(s)), all = v(l), to = fit.length > 1 ? 'open' : friend ? 'done' : 'odd'; if (!fit.length || fit.length > 4 || all.length < (to === 'odd' ? 2 : 3)) continue;
        sums[to].push(Object.assign(s, { size, fit, all }));
      }
    }
    return sums;
  }
  E.sumDeals = sumDeals;
  add('friend', [10, 12], 'That somebody else could solve it is a fact, too.', {
    /** four: four parcels instead of three. odd: the friend doesn't know them all, and one number is settled all the same. */
    plan: (r, level, m) => { const odd = level > 10 && !m.open && r.chance(0.15); return { odd, four: odd || level > 10 && r.chance(0.4), knows: r.chance(0.6) }; },
    make(r, level, m) {
      const s = r.pick(sumDeals()[m.open ? 'open' : m.odd ? 'odd' : 'done'].filter(x => x.size <= [8, 10, 12][level - 10] && (x.n > 3) === m.four && (!m.open || m.four || x.friend === m.knows))), rest = s.all.filter(x => !s.fit.includes(x));
      if (m.odd || m.four) for (const x of [s.fit[0] + 1, s.fit[0] - 1, s.fit[0] + 2, s.fit[0] + 3]) if (x > 0 && !s.all.includes(x) && rest.length < 4) rest.push(x);      // few numbers come up with four parcels: some that never do stand beside them
      const v = numbers(r, s.fit, rest, m.four && s.fit.length < 2 ? Object.assign({}, m, { rank: r() }) : m); if (!v) return null;
      return { set: 'sum', n: s.n, total: s.total, most: s.most, hide: s.hide, friend: s.friend, ask: s.ask, values: v, opts: v.map(x => x + ' kg'), people: people(r, 1), lines: s.most ? [`No parcel weighs more than ${s.most} kilos.`] : [] };
    },
    why(d, a) {
      const all = E.packs(d), who = d.people[0].name, n = v => all.filter(w => w[d.hide] === v).length, fit = X.sum.fits(d), of = E.some(d); if (a === 'x') { const [u, v] = E.pair(d).map(p => list(p[1].map(String))); return `${u} fit what ${who} says. So do ${v}.`; }
      const h = [...new Set(all.map(w => w[d.hide]))].sort((x, y) => x - y), rank = E.RANK(d.n)[d.hide]; if (!d.friend) return `${fit.map(w => w.join(' + ')).join(' and ')} fit what ${who} says. In ${fit.length > 2 ? 'all' : 'both'}, the ${E.RANK(d.n)[d.ask]} weighs ${d.values[+a[1]]}.`;
      const many = h.filter(x => n(x) > 1); return fit.length === 1 && many.length ? `With ${or(many.map(String))} as the ${rank}, several sets of ${of} fit. Only ${fit[0][d.hide]} leaves just one: ${list(fit[0].map(String))}.` : null;
    }
  });

  /* ---------- the Voice can be right. One guided puzzle after the first one, in which it was wrong ---------- */
  const heard = () => ({ ask: 'Which parcel is the heaviest?', level: 1, retry: false, d: 0.1, answer: 't1', data: { set: 'scale', form: 'who', n: 3, q: 'most', facts: [{ l: [0], r: [1], s: -1 }, { l: [1], r: [2], s: 1 }], notes: [], more: null, opts: ['A', 'B', 'C'], voice: 1, why: 'A and C both go up against B. So B is the heaviest, and the Voice is right this time.' },
    guide: [{ say: 'A and C both go up against B. So this time the Voice is right. Tap B.', at: 't1' }, { say: 'The Voice always sounds sure. Look for yourself every time. Check it.', at: 'main' }] });
  heard.once = 'voice'; for (const i of P.ideas) P.script['first_' + i.id] = heard;
})();
