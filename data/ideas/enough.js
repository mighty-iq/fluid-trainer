/* Ideas for Enough? An idea lays out a picture; the place lists every world that fits it. First it is decided what kind of puzzle is wanted (open or settled,
   the Voice right or wrong, which form), then pictures are dealt until exactly that comes out, so that no fixed answer wins. */
(function () {
  'use strict';
  const TR = globalThis.TR, E = TR.enough, P = E.P, X = E.sets, list = E.list, cap = E.cap, LET = E.letters, NUM = E.num, range = n => Array.from({ length: n }, (_, i) => i), keys = d => Object.keys(E.can(d)).map(Number), or = l => list(l).replace(/ and ([^ ]*)$/, ' or $1');
  const BUSES = ['Lake', 'Hill', 'Town', 'Port', 'Park', 'Mill', 'Zoo', 'Beach', 'Forest', 'Bridge', 'Castle', 'Market'], SHIPS = ['Swan', 'Gull', 'Star', 'Wave', 'Pearl', 'Crab', 'Whale'], NAMES = ['Ada', 'Ari', 'Bo', 'Cem', 'Dao', 'Eli', 'Eun', 'Fay', 'Gio', 'Ida', 'Ivo', 'Jin', 'Kai', 'Lea', 'Lin', 'Mio', 'Nia', 'Oto', 'Pia', 'Raj', 'Rui', 'Sol', 'Tam', 'Uma', 'Zoe'];
  const names = (r, l, n) => { const o = []; for (const x of r.shuffle(l)) if (o.length < n && !o.some(y => y[0] === x[0])) o.push(x); return o; };
  function people(r, n) { const hairs = r.sample(TR.truth.hairs, n), cols = r.shuffle([0, 1, 2, 3]); return names(r, NAMES, n).map((x, i) => ({ name: x, hair: hairs[i], col: cols[i % 4], has: [] })); }

  /** Which puzzle it shall be. who: open in one of three, the Voice right in half of the others. clue: settled already in one of four. */
  const wish = (r, o, level) => { const form = o.form ? o.form(r, level) : 'who'; return { form, open: r.chance(o.open === undefined ? 1 / 3 : o.open), done: r.chance(o.done === undefined ? 0.25 : o.done), right: r.chance(0.5), spot: r.int(3), rank: r.int(3) }; };
  /* o: { form(r, level) → 'who' | 'clue' | 'leaf', open, done: shares, make(r, level, m) → data or null, tempt(d, l, r, y) → what the Voice says among the options l, offers(r, d, level, m) → facts that are true, why(d, a, m), law, check, tries } */
  function deal(o) {
    return function (r, level) {
      const m = wish(r, o, level);
      for (let t = 0; t < (o.tries || 1500); t++) {
        const d = o.make(r, level, m); if (!d) continue; d.notes = d.notes || []; d.form = m.form; d.more = null; const y = E.settled(d); if ((m.form === 'who' ? m.open : !m.done) !== (y === null)) continue;
        const fit = keys(d).filter(x => x >= 0); if (y === null && fit.length < 2) continue;
        if (o.check && !o.check(d, y, m, level)) continue;
        if (d.quick) { delete d.quick; if (E.settled(d) !== y) continue; }
        const others = range(d.opts.length).filter(i => i !== y); d.voice = y === null ? o.tempt ? o.tempt(d, fit, r, y) : r.pick(fit) : m.form === 'who' && !m.right ? o.tempt ? o.tempt(d, others, r, y) : r.pick(others) : y;
        if (m.form === 'clue') {
          const all = o.offers(r, d, level, m), good = [], bad = []; for (const f of all) (E.settled(d, f) !== null ? good : bad).push(f); if (m.done ? all.length < 3 : !good.length || bad.length < 2) continue;
          const l = m.done ? r.sample(all, 3) : r.sample(bad, 2); if (!m.done) l.splice(m.spot, 0, good[0]); d.more = l; if (o.fair && !o.fair(d, m)) continue;
        }
        const a = E.solve(d); if (d.set === 'scale' && d.facts.concat(d.more || []).every(f => f.s || f.l.length + f.r.length > 2) && E.solve(Object.assign({}, d, { apart: true })) !== a) continue;      // the same for somebody who thinks that no two weigh the same
        if (!a || (m.form === 'who' ? (a === 'x') !== m.open : (a === 's') !== m.done)) continue;
        d.why = o.why(d, a, m); if (!d.why || d.why.split(/\s+/).length > 25) continue;
        const wrong = m.form === 'who' ? a !== 't' + d.voice ? 't' + d.voice : null : a !== 's' ? 's' : null, law = o.law ? o.law(d, a, m) : null; if (o.law && !law) continue;
        return Object.assign({ ask: ask(d), data: d, answer: a, retry: false, trap: wrong ? { move: 'else', answer: wrong } : null, d: TR.clamp((o.d || 0.4) + (a === 'x' || a[0] === 'k' ? 0.1 : 0), 0.05, 0.95) }, o.law ? { law } : {});
      }
      return null;
    };
  }
  const ask = d => { const q = X[d.set].ask(d); return d.form === 'who' ? q : d.form === 'leaf' ? `${q} One leaf may go: which one settles it for sure?` : `${q} Tap what would settle it.`; };
  const add = (id, lv, saying, o) => P.ideas.push(Object.assign({ id, lv, say: saying, draw: deal(o) }, o.lawId ? { law: { id: o.lawId } } : {}));

  /* ---------- parcels ---------- */
  const single = (a, b, w) => ({ l: [a], r: [b], s: Math.sign(w[a] - w[b]) }), flip = (r, f) => r.chance(0.5) ? f : { l: f.r, r: f.l, s: -f.s }, pair = f => f.l.concat(f.r).sort().join('');
  /** n parcels, k scales with one parcel on each side, each pair at most once. w: their weights, never shown. */
  function scales(r, n, k, w) { const all = range(n).flatMap(a => range(a).map(b => [b, a])); return r.sample(all, k).map(([a, b]) => flip(r, single(a, b, w))); }
  const parcels = (n, facts, q) => ({ set: 'scale', n, q, facts, opts: LET.slice(0, n) }), beaten = (d, i) => d.facts.some(f => f.s && (f.s > 0 === (d.q === 'most') ? f.r : f.l).includes(i));
  const wins = (d, i) => d.facts.filter(f => f.s && (f.s > 0 === (d.q === 'most') ? f.l : f.r).includes(i)).length, WORD = d => d.q === 'most' ? ['up', 'heavier', 'heaviest'] : ['down', 'lighter', 'lightest'], q = r => r.pick(['most', 'least']);
  const loud = (d, l, r) => { const top = Math.max(...l.map(i => wins(d, i))); return r.pick(l.filter(i => wins(d, i) === top)); };      // the one that wins most often
  const open = d => { const l = keys(d).filter(i => i >= 0).map(i => LET[i]); return `Nothing here shows which is ${WORD(d)[1]}: ${or(l)}. Each of them can be the ${WORD(d)[2]}.`; };
  add('top', [1, 2], 'You only need what the question asks. Whoever never met can’t be compared.', {
    make(r, level) { const n = level < 2 ? 3 : 4, w = r.shuffle(range(n).map(i => i + 1)), d = parcels(n, scales(r, n, n - 1, w), q(r)); return level < 2 || new Set(d.facts.flatMap(f => f.l.concat(f.r))).size === n ? d : null; },
    tempt: loud, why: (d, a) => a === 'x' ? open(d) : `Every other parcel goes ${WORD(d)[0]} somewhere. Only ${LET[+a[1]]} never does, and that is all you need.`
  });
  add('chain', [3, 5], 'If two weigh the same, what holds for one holds for the other.', {
    make(r, level) { const n = 4, w = range(n).map(() => r.range(1, 3)), d = parcels(n, scales(r, n, level < 4 ? 3 : r.pick([3, 4]), w), q(r)); return d.facts.some(f => !f.s) && d.facts.some(f => f.s) ? d : null; },
    check: (d, y) => { const e = d.facts.findIndex(f => !f.s); return y === null || E.settled(d, null, range(d.facts.length).filter(i => i !== e)) === null; },      // without the level one it would be open
    tempt: loud,
    why(d, a) { if (a === 'x') return open(d); const y = +a[1], e = d.facts.filter(f => !f.s).find(f => [f.l[0], f.r[0]].some(i => !beaten(d, i) && i !== y)), [x, z] = [e.l[0], e.r[0]].sort((i, j) => beaten(d, j) - beaten(d, i)); return beaten(d, x) ? `${LET[x]} and ${LET[z]} weigh the same, so what is ${WORD(d)[1]} than ${LET[x]} is ${WORD(d)[1]} than ${LET[z]} too. Only ${LET[y]} is left.` : null; }
  });
  add('pairs', [7, 10], 'Two together on one side also tell something about each of them.', {
    make(r, level) {
      const n = 4, w = range(n).map(() => r.range(1, 6)), facts = [], k = level < 9 ? r.pick([2, 3]) : 3; for (let i = 0; i < k; i++) { const s = r.shuffle(range(n)), z = i < (level < 9 ? 1 : 2) ? r.pick([[2, 1], [2, 1], [2, 2]]) : [1, 1], l = s.slice(0, z[0]).sort(), rr = s.slice(z[0], z[0] + z[1]).sort(), sum = x => TR.sum(x.map(j => w[j])); facts.push(flip(r, { l, r: rr, s: Math.sign(sum(l) - sum(rr)) })); }
      return new Set(facts.map(pair)).size === k && facts.some(f => f.l.length + f.r.length > 2) && new Set(facts.flatMap(f => f.l.concat(f.r))).size === n ? Object.assign(parcels(n, facts, q(r)), { quick: true }) : null;
    },
    tries: 4000,
    check: (d, y) => y === null || range(d.facts.length).filter(i => d.facts[i].l.length + d.facts[i].r.length > 2).every(e => E.settled(d, null, range(d.facts.length).filter(i => i !== e)) === null) && !d.facts.some(f => f.l.concat(f.r).length < 3 && range(d.n).filter(i => i !== y).every(i => beaten(d, i))),
    tempt: loud,
    why(d, a) {
      if (a === 'x') return open(d); const y = +a[1], use = range(d.n).filter(i => i !== y).map(x => { const u = E.blame(d, x); return [u.length * 3 + TR.sum(u.map(i => d.facts[i].l.length + d.facts[i].r.length)), x, X.scale.reason(d, x, u)]; }).sort((p, q) => q[0] - p[0]), hard = use.find(u => u[2]);
      if (!use[0][2]) return `Put the scales together: with ${or(use.map(u => LET[u[1]]))} as the ${WORD(d)[2]}, they can’t all be right. So it is ${LET[y]}.`; const rest = use.filter(u => u !== hard && !hard[2].includes(' ' + LET[u[1]]) && hard[2][0] !== LET[u[1]]); return `${hard[2]} ${rest.length ? 'The scales rule out the others too, so' : 'So'} only ${LET[y]} is left.`;
    }
  });
  add('weigh', [5, 8], 'Only the ones that are still in the race have to meet.', {
    form: () => 'clue', make(r, level, m) { const n = 4, w = level < 7 ? r.shuffle([1, 2, 3, 4]) : range(n).map(() => r.range(1, 4)), d = parcels(n, scales(r, n, m.done ? 3 : r.pick([2, 3]), w), q(r)); d.w = w; return new Set(d.facts.flatMap(f => f.l.concat(f.r))).size === n ? d : null; },
    offers(r, d) { const used = d.facts.map(pair), l = r.shuffle(range(d.n).flatMap(a => range(a).map(b => flip(r, single(b, a, d.w)))).filter(f => !used.includes(pair(f)))); return l; },
    fair: d => { delete d.w; return true; },
    why(d, a) { const l = keys(d).filter(i => i >= 0); return a === 's' ? `Every other parcel is out already. Only ${LET[E.settled(d)]} can be the ${WORD(d)[2]}, so nothing is missing.` : `So far ${list(l.map(i => LET[i]))} can be the ${WORD(d)[2]}. With this scale only ${LET[E.settled(d, d.more[+a[1]])]} is left.`; }
  });

  /* ---------- leaves on a timetable ---------- */
  const time = (h, m) => [h, Math.floor(m / 10), m % 10], at = (d, m) => `${d.rows[0].t[0]}:${String(m).padStart(2, '0')}`, D = d => d.rows.map(E.digits), hid = x => x.hide[0] || x.hide[1], span = (d, i) => { const l = E.digits(d.rows[i]); return l.length > 1 ? `from ${at(d, l[0])} to ${at(d, l[l.length - 1])}` : `at ${at(d, l[0])}`; };
  const sheet = (r, mins, hides) => { const h = r.range(7, 20), n = names(r, BUSES, mins.length); return { set: 'times', rows: mins.map((m, i) => ({ name: n[i], t: time(h, m), hide: hides[i] || [false, false] })), opts: n }; };
  const early = (d, l, r) => { const s = i => (d.q === 'first' ? 1 : -1) * E.digits(d.rows[i])[d.q === 'first' ? 0 : E.digits(d.rows[i]).length - 1], v = Math.min(...l.map(s)); return r.pick(l.filter(i => s(i) === v)); };
  add('leaf', [1, 3], 'A leaf only matters if what is under it can change the answer.', {
    make(r, level) {
      const n = level < 3 ? 3 : 4, mins = r.sample(range(60), n), k = level < 2 ? 1 : level < 3 ? 2 : 3, at_ = r.sample(range(n), k), hides = {}; for (const i of at_) hides[i] = r.pick([[false, true], [false, true], [true, false]]);
      return Object.assign(sheet(r, mins, hides), { q: r.pick(['first', 'last']) });
    },
    check: (d, y) => y === null || d.rows.some((x, i) => hid(x) && (i === y || Math.abs(x.t[1] - d.rows[y].t[1]) < 3)),
    tempt: early,
    why(d, a) { const L = D(d), f = d.q === 'first'; if (a !== 'x') { const y = +a[1], rest = L.filter((_, i) => i !== y).flat(), m = f ? Math.max(...L[y]) : Math.min(...L[y]), h = hid(d.rows[y]); return f ? `${d.rows[y].name} leaves at ${at(d, m)}${h ? ' at the latest' : ''}. No other bus can leave before ${at(d, Math.min(...rest))}.` : `${d.rows[y].name} leaves at ${at(d, m)}${h ? ' at the earliest' : ''}. All other buses have left by ${at(d, Math.max(...rest))}.`; } const [x, z] = E.pair(d).map(p => p[0]); return `${d.rows[x].name} leaves ${span(d, x)}, ${d.rows[z].name} ${span(d, z)}. Either of them can be ${d.q}.`; }
  });
  /** The same list for somebody who thinks that two buses in it may leave in the same minute: which ones can have the time asked for? */
  const loose = d => { const L = D(d); return range(L.length).filter(i => { if (!L[i].includes(d.v)) return false; let last = -1; return L.every((l, j) => { const m = j === i ? d.v : l.find(q => q >= last && q !== d.v); if (m === undefined || m < last) return false; last = m; return true; }); }); };
  add('list', [3, 5], 'The neighbours in the list say what can be under a leaf.', {
    make(r, level) {
      const n = 4, base = r.range(3, 44), gaps = range(n).map(() => r.range(1, 6)), mins = gaps.map((_, i) => base + TR.sum(gaps.slice(0, i + 1)) - gaps[0]); if (mins[n - 1] > 59) return null;
      const hides = {}; for (const i of range(n)) if (r.chance(level < 4 ? 0.65 : 0.8)) hides[i] = r.pick([[false, true], [false, true], [true, false], [true, true]]);
      const d = Object.assign(sheet(r, mins, hides), { q: 'at', sorted: true, lines: ['The list runs from early to late.'] }); d.v = r.pick(mins); return d.rows.filter(hid).length > 1 ? d : null;
    },
    check: (d, y) => { const can = D(d).filter(l => l.includes(d.v)).length; return can > 1 && !d.rows.some(x => !hid(x) && x.t[1] * 10 + x.t[2] === d.v) && TR.same(loose(d), keys(d)); },
    tempt: (d, l, r) => { const f = l.filter(i => E.digits(d.rows[i]).includes(d.v)); return r.pick(f.length ? f : l); },
    why(d, a) { const fit = D(d).map((l, i) => l.includes(d.v) ? d.rows[i].name : '').filter(Boolean); if (a !== 'x') return `By the digits, ${list(fit)} could leave at ${at(d, d.v)}. But the list runs from early to late, and that leaves only ${d.rows[+a[1]].name}.`; const l = keys(d).filter(i => i >= 0).map(i => d.rows[i].name); return `${list(l)} can${l.length > 2 ? ' all' : ' both'} be the one at ${at(d, d.v)}, and the list still runs from early to late.`; }
  });
  add('lift', [6, 8], 'Most leaves cover something nobody needs. One of them decides.', {
    form: () => 'leaf', make(r, level) {
      const n = 4, mins = r.sample(range(60), n), hides = {}, bare = r.int(n); for (const i of range(n)) if (i !== bare) hides[i] = r.pick([[false, true], [true, false]]);
      return Object.assign(sheet(r, mins, hides), { q: r.pick(['first', 'last']), leaves: range(n).filter(i => i !== bare) });
    },
    check: (d, y, m) => { const s = d.leaves.map((_, k) => X.times.sure(d, k)); return m.done || s.filter(Boolean).length === 1; }, tempt: early,
    why(d, a) { const L = D(d), f = d.q === 'first'; if (a === 's') { const y = E.settled(d), m = f ? Math.max(...L[y]) : Math.min(...L[y]); return `${d.rows[y].name} leaves at ${at(d, m)}${hid(d.rows[y]) ? f ? ' at the latest' : ' at the earliest' : ''}, ${f ? 'before' : 'after'} all others. No leaf can change that.`; } const k = d.leaves[+a[1]], rest = Object.assign({}, d, { rows: d.rows.filter((_, i) => i !== k) }), y = E.settled(rest); return y === null ? null : `Without ${d.rows[k].name}, ${rest.rows[y].name} would be ${d.q}. ${d.rows[k].name} can leave as early as ${at(d, L[k][0])} or as late as ${at(d, L[k][L[k].length - 1])}. Only that leaf matters.`; }
  });
  add('both', [4, 6], 'You don’t have to know which way it was if both ways end the same.', {
    make(r, level, m_) {
      const h = r.range(7, 18), m = r.int(60), hide = level < 5 ? [false, true] : r.pick([[false, true], [true, false]]), ride = r.pick([15, 20, 25, 30, 35, 40, 50]), d = { set: 'ship', bus: { name: 'Bus', t: time(h, m), hide }, ride, lines: [`The ride takes ${ride} minutes.`] }, mins = X.ship.minutes(d), a = mins[0] + ride, b = mins[mins.length - 1] + ride, n = level < 6 ? 3 : 4;
      const k = r.int(n), step = () => r.range(hide[0] ? 14 : 7, hide[0] ? 40 : 28), ts = [level && r.chance(0.5) || !m_.open ? b + r.range(1, 12) : a + r.range(1, b - a - 1)]; for (let i = 0; i < k; i++) ts.unshift(i ? ts[0] - step() : a - r.range(1, 14)); while (ts.length < n) ts.push(ts[ts.length - 1] + step()); if (ts[n - 1] <= b || ts[0] < h * 60 || ts.includes(a) || ts.includes(b)) return null;      // never in the very minute of the first or the last arrival
      const nm = names(r, SHIPS, n); d.rows = ts.map((t, i) => ({ name: nm[i], t: time(Math.floor(t / 60), t % 60) })); d.opts = nm; return d;
    },
    check: (d, y) => { const l = X.ship.minutes(d).map(m => m + d.ride), t = d.rows.map(X.ship.at); return y === null || t.some(x => Math.abs(x - l[0]) < 9 || Math.abs(x - l[l.length - 1]) < 9); },      // a near miss
    why(d, a) { const l = X.ship.minutes(d).map(m => m + d.ride), c = E.clock, i = d.rows.map(X.ship.at), x = d.rows[i.findIndex(t => t > l[0])]; return a === 'x' ? `You are there at ${c(l[0])} at the earliest and at ${c(l[l.length - 1])} at the latest. The ${x.name} leaves in between.` : `You are there between ${c(l[0])} and ${c(l[l.length - 1])}. No ship leaves in that time, so it is the ${d.rows[+a[1]].name} either way.`; }
  });
  const FACTS = { before: 2, right: 2, first: 1, last: 1, notfirst: 1, notlast: 1, mid: 3 };
  /** Every true sentence about this order. p: the place of each bus. */
  const said = (p, kinds) => { const n = p.length, o = []; for (const t of kinds) for (const a of range(n)) if (FACTS[t] < 2) o.push({ t, a }); else for (const b of range(n)) if (b !== a) { if (FACTS[t] < 3) o.push({ t, a, b }); else for (const c of range(b)) if (c !== a) o.push({ t, a, b, c }); } return o; };
  const HOLD = (x, p) => { const n = p.length; return { before: () => p[x.a] < p[x.b], right: () => p[x.a] === p[x.b] + 1, first: () => !p[x.a], last: () => p[x.a] === n - 1, notfirst: () => !!p[x.a], notlast: () => p[x.a] !== n - 1, mid: () => (p[x.a] - p[x.b]) * (p[x.a] - p[x.c]) < 0 }[x.t](); };
  add('dull', [9, 12], 'The fact that settles most is often the one that sounds least.', {
    form: () => 'clue', make(r, level, m) {
      const n = level < 11 ? 4 : 5, p = r.shuffle(range(n)), nm = names(r, BUSES, n), end = r.pick(['first', 'last']), l = said(p, ['before', 'right', 'notfirst', 'notlast', 'mid']).filter(x => HOLD(x, p));
      return { set: 'order', q: end, rows: nm.map(x => ({ name: x })), notes: r.sample(l, n - (m.done ? 1 : r.pick([1, 1, 2]))), opts: nm, p };
    },
    check(d, y) { const all = range(d.notes.length); return d.notes.filter(x => x.t === 'mid').length < 2 && new Set(d.notes.flatMap(x => [x.a, x.b, x.c]).filter(x => x !== undefined)).size >= 3 && (y === null || all.every(i => E.settled(d, null, all.filter(j => j !== i)) === null)); },      // settled: every note is needed
    offers(r, d) { const p = d.p, l = said(p, ['before', 'right', 'first', 'last', 'notfirst', 'notlast', 'mid']).filter(x => HOLD(x, p) && !(x.t === d.q) && !d.notes.some(y => TR.same(x, y))); return r.shuffle(Object.keys(FACTS)).flatMap(t => r.shuffle(l.filter(x => x.t === t))); },      // kind by kind: otherwise the longest sentence settles it too often
    fair(d) { delete d.p; return d.more.concat(d.notes).filter(x => x.t === 'mid').length < 3 && d.more.every((x, i) => d.more.every((y, j) => i === j || !TR.same(x, y))) && new Set(d.more.map(x => x.t)).size > 1; },
    why(d, a) { const n = i => d.rows[i].name, l = keys(d); return a === 's' ? `The notes are enough. Whoever tries to put another bus ${d.q} breaks one of them. Only ${n(E.settled(d))} fits.` : `So far ${list(l.map(n))} can be ${d.q}. With “${E.told(d, +a[1]).replace(/\.$/, '')}” only ${n(E.settled(d, d.more[+a[1]]))} is left.`; }
  });

  /* ---------- the dog in the snow ---------- */
  /** A walk of k steps over n houses, no trail twice. shut: it ends where it began. */
  function walk(r, n, k, shut) { const s = r.int(n), t = []; let at = s; for (let i = 0; i < k; i++) { const to = r.pick(range(n).filter(x => x !== at && !t.some(q => q[0] === at && q[1] === x) && (i < k - 1 || !shut || x === s))); if (to === undefined) return null; t.push([at, to]); at = to; } return (at === s) === shut ? { t: r.shuffle(t), way: t, s, end: at } : null; }
  const inOut = (d, i) => X.snow.count(d, i), town = (n, t) => ({ set: 'snow', n, trails: t, lines: ['Fresh snow. All prints are from one dog.'], opts: range(n).map(i => String(i + 1)) });
  const homeWhy = (d, y) => `The dog went into house ${y + 1} once more than out of it. So it is still there.`;
  add('dog', [2, 5], 'Count in and out: where the dog went in once more than out, it still is.', {
    make(r, level, m) { const n = level < 4 ? 3 : 4, w = walk(r, n, level < 3 ? r.pick([2, 3]) : level < 4 ? r.pick([3, 4]) : level < 5 ? r.pick([4, 5]) : r.pick([5, 6]), m.open); return w ? town(n, w.t) : null; },
    tempt: (d, l, r, y) => r.pick(l.filter(i => inOut(d, i)[0] > 0).concat(l.filter(i => inOut(d, i)[0] > 1))) ,
    why: (d, a) => a === 'x' ? 'The dog went into every house as often as out. So it is back where it began, and nobody knows where that was.' : homeWhy(d, +a[1])
  });
  add('trail', [7, 10], 'A round trip ends where it began. So ask about the beginning.', {
    form: () => 'clue', make(r, level, m) { const n = 4, w = walk(r, n, level < 9 ? r.pick([4, 5]) : r.pick([5, 6]), !m.done); if (!w || new Set(w.t.flat()).size < (level < 9 ? 3 : 4)) return null; const d = town(n, w.t); d.w = { way: w.way.map(t => w.t.findIndex(x => x[0] === t[0] && x[1] === t[1])), from: w.s, to: w.end }; return d; },
    offers(r, d) { const o = []; for (const a of range(d.n)) { for (const t of ['slept', 'notslept', 'first', 'last', 'notnow']) o.push({ t, a }); } const T = d.trails; for (const i of range(T.length)) for (const j of range(T.length)) if (i !== j) o.push({ t: 'before', i, j, p: T[i], q: T[j] }); return r.shuffle(o.filter(x => X.snow.holds(d, d.w, x) && (x.t !== 'slept' || r.chance(0.4)) && (x.t !== 'before' || r.chance(0.5)) && (x.a === undefined || inOut(d, x.a)[0] + inOut(d, x.a)[1] > 0))); },
    fair(d) { delete d.w; const l = d.more; return !(l.some(x => x.t === 'slept' && l.some(y => y !== x && (y.t === 'notslept' || y.t === 'slept'))) || new Set(l.map(x => x.t)).size < 2); },
    why: (d, a) => a === 's' ? `The dog went into house ${E.settled(d) + 1} once more than out of it. So it is there, and nothing is missing.` : `A round trip ends where it began. With “${E.told(d, +a[1]).replace(/\.$/, '')}” that can only be house ${E.settled(d, d.more[+a[1]]) + 1}.`
  });

  /* ---------- coats: “if” runs one way ---------- */
  /** What somebody finds who also reads the rule the other way round: a coat on the hook is the same as being at home. */
  const both = d => { const o = {}, n = d.people.length, h = d.coat.reduce((m, c, i) => c ? m | 1 << i : m, 0); if (d.notes.every(x => X.hooks.holds(d, h, x))) for (let i = 0; i < n; i++) if (!!(h >> i & 1) === (d.q === 'sing')) o[i] = 1; const k = Object.keys(o); return k.length === 1 ? +k[0] : null; };
  E.bothWays = both;
  add('coat', [5, 8], 'The rule runs one way: one kind of hook tells something, the other kind tells nothing.', {
    lawId: 'if', form: (r, level) => r.chance(0.45) ? 'who' : 'clue', open: 0.42, done: 0.25,
    make(r, level, m) {
      const n = 4, ps = people(r, n), q = r.pick(['sing', 'ring']), true_ = (m.form === 'who' ? !m.open : m.done), rule = (q === 'sing') === true_ ? 'in' : 'out', extra = level > 6 && r.chance(0.6), odd = r.sample(range(n), extra ? 2 : 1), coat = range(n).map(i => odd.includes(i) === (q === 'sing')), d = { set: 'hooks', people: ps, coat, rule, q, lines: [], opts: ps.map(x => x.name), notes: [] };
      d.lines = [X.hooks.rule(d)]; if (extra) d.notes = [{ t: 'is', a: odd[1], home: q !== 'sing' }];      // one more hook of the kind that counts, but that one is known
      return keys(d).length ? d : null;
    },
    check: d => both(d) !== null, tempt: (d, l, r) => l.includes(both(d)) ? both(d) : r.pick(l),
    offers(r, d) { const n = d.people.length, sing = d.q === 'sing', y = both(d), o = [{ t: 'only', home: sing, k: 1 }, { t: 'only', home: !sing, k: n - 1 }]; for (const a of range(n)) o.push({ t: 'is', a, home: sing }, { t: 'is', a, home: !sing }); for (const k of [1, 2]) o.push({ t: 'least', home: !sing, k }, { t: 'least', home: sing, k: 1 }); for (const a of range(n)) for (const b of range(a)) o.push({ t: 'both', l: [b, a], home: !sing }); return r.shuffle(o.filter(x => !d.notes.some(z => TR.same(x, z)) && E.can(d, x)[y] !== undefined)); },
    fair(d) { const l = d.more; return new Set(l.map(x => x.t)).size > 1 && l.every((x, i) => l.every((z, j) => i >= j || E.can(Object.assign({}, d, { notes: d.notes.concat(x) }), z)[both(d)] !== undefined)); },
    law(d, a) { const y = both(d); if (d.form === 'who') return a === 'x' ? { without: 't' + y } : { without: 'x', turned: true }; if (a !== 's') return { without: 's' }; const z = Object.assign({}, d, { rule: d.rule === 'in' ? 'out' : 'in' }), k = d.more.findIndex(x => E.settled(z, x) !== null); return { without: 'k' + Math.max(0, k), turned: true }; },
    why(d, a) {
      const n = i => d.people[i].name, sing = d.q === 'sing', y = both(d), other = n(range(4).find(i => i !== y && d.coat[i] !== d.coat[y] && !d.notes.some(x => x.a === i))), note = d.notes.length ? ` ${n(d.notes[0].a)} is ${sing ? 'out' : 'at home'}.` : '';
      if (d.form === 'who') return a === 'x' ? sing ? `A coat on the hook means: at home. An empty hook means nothing. ${other} can be inside with the coat on.` : `An empty hook means: out. A coat on the hook means nothing. ${other} can be out without it.` : sing ? `Whoever is at home has a coat on the hook.${note} So only ${n(y)} can be the one inside.` : `Nobody goes out without their coat.${note} So only ${n(y)} can be the one outside.`;
      if (a === 's') return sing ? `Whoever is at home has a coat on the hook.${note} Only ${n(y)} is left, and nothing is missing.` : `Nobody goes out without their coat.${note} Only ${n(y)} is left, and nothing is missing.`;
      return `${sing ? 'An empty hook means nothing here' : 'A coat on the hook means nothing here'}, so ${other} can be ${sing ? 'inside' : 'outside'} too. With “${E.told(d, +a[1]).replace(/\.$/, '')}” only ${n(y)} is left.`;
    }
  });

  /** The right number v and two others: rank of them are lower. */
  const around = (r, v, others, rank) => { const lo = others.filter(x => x < v), hi = others.filter(x => x > v); return lo.length < rank || hi.length < 2 - rank ? null : [v].concat(r.sample(lo, rank), r.sample(hi, 2 - rank)); };

  /* ---------- bills ---------- */
  const THINGS = [['cup', 'cups', 'plate', 'plates'], ['pen', 'pens', 'book', 'books'], ['apple', 'apples', 'melon', 'melons'], ['sock', 'socks', 'hat', 'hats'], ['stamp', 'stamps', 'card', 'cards'], ['egg', 'eggs', 'cake', 'cakes'], ['bun', 'buns', 'pie', 'pies'], ['nail', 'nails', 'brush', 'brushes']];
  add('bill', [6, 9], 'It looks like too little, but nobody buys half a cup. Try them one by one.', {
    make(r, level, m) {
      const [a1, a2, b1, b2] = r.pick(THINGS), p = r.range(2, level < 8 ? 4 : 6), pb = r.range(p + 1, level < 8 ? 7 : 9), a = r.range(1, 7), b = r.range(1, level < 8 ? 3 : 5), total = a * p + b * pb; if (pb % p === 0 || total > (level < 8 ? 32 : 48)) return null;
      const d = { set: 'bill', things: [{ one: a1, many: a2, p }, { one: b1, many: b2, p: pb }], total, values: [], opts: [] }; const sols = []; for (let x = 1; x * p < total; x++) if ((total - x * p) % pb === 0 && total > x * p) sols.push(x); if (sols.length > 3 || sols.length === 1 && (total % p === 0 || total % pb === 0)) return null;      // settled even for somebody who thinks "none" is a number too
      const near = range(12).map(i => i + 1).filter(x => !sols.includes(x) && x * p < total && Math.abs(x - sols[0]) < 5); d.values = sols.length > 1 ? sols.concat(r.sample(near, 4 - sols.length)) : around(r, sols[0], near, m.rank); if (!d.values || d.values.length < 3) return null; d.values.sort((x, y) => x - y); d.opts = d.values.map(String); return d;
    },
    why(d, a) { const [x, y] = d.things, two = a === 'x' ? E.pair(d).map(p => p[1]) : Object.values(E.can(d)); if (a === 'x') return `${two[0][0]} ${two[0][0] > 1 ? x.many : x.one} and ${two[0][1]} ${two[0][1] > 1 ? y.many : y.one} make ${d.total}. So do ${two[1][0]} and ${two[1][1]}.`; return `Take away one ${y.one}, then two, and so on. Only ${d.total} − ${two[0][1] * y.p} leaves a number that ${x.many} at ${x.p} can make.`; }
  });

  add('torn', [10, 12], 'Even half a number can be enough, when the rest comes in whole pieces.', {
    make(r, level, m) {
      const [a1, a2, b1, b2] = r.pick(THINGS), p = r.range(2, 6), pb = p + r.range(3, 7), n = r.range(level < 12 ? 5 : 6, level < 12 ? 7 : 9), sum = x => x * p + (n - x) * pb, x = r.range(1, n - 1), tens = Math.floor(sum(x) / 10); if (pb > 12 || tens < 1 || sum(1) > 99) return null;
      const sols = range(n - 1).map(i => i + 1).filter(i => Math.floor(sum(i) / 10) === tens), near = range(n - 1).map(i => i + 1).filter(i => !sols.includes(i)); if (sols.length > 3 || [0, n].some(i => Math.floor(sum(i) / 10) === tens)) return null;      // … also for somebody who thinks "none" is a number
      const values = sols.length > 1 ? sols.concat(r.sample(near, 4 - sols.length)) : around(r, sols[0], near, m.rank); if (!values || values.length < 3) return null; values.sort((u, v) => u - v);
      return { set: 'bill', things: [{ one: a1, many: a2, p }, { one: b1, many: b2, p: pb }], pieces: n, tens, values, opts: values.map(String) };
    },
    why(d, a) { const [x, y] = d.things, n = d.pieces, all = range(n - 1).map(i => (n - i - 1) * x.p + (i + 1) * y.p), two = a === 'x' ? E.pair(d).map(p => p[1]) : Object.values(E.can(d)); if (a === 'x') { const t = ([u, v]) => `${u} ${u > 1 ? x.many : x.one} and ${v} ${v > 1 ? y.many : y.one} make ${u * x.p + v * y.p}`; return `${t(two[0])}, ${t(two[1])}. Both begin with a ${d.tens}.`; } return `Each ${y.one} instead of a ${x.one} adds ${y.p - x.p}: ${all.join(', ')}. Only ${two[0][0] * x.p + two[0][1] * y.p} begins with a ${d.tens}.`; }
  });

  /* ---------- somebody else could solve it ---------- */
  let sums = null;
  function sumDeals() {
    if (sums) return sums; sums = { open: [], done: [] };
    for (let total = 8; total <= 20; total++) for (const hide of [0, 1, 2]) for (const friend of [true, false]) for (const q of [0, 1, 2]) if (q !== hide) { const l = E.triples(total), n = v => l.filter(w => w[hide] === v).length, fit = l.filter(w => (n(w[hide]) === 1) === friend), v = [...new Set(fit.map(w => w[q]))].sort((a, b) => a - b), all = [...new Set(l.map(w => w[q]))].sort((a, b) => a - b); if (v.length === 1 && all.length > 2 && friend) sums.done.push({ total, hide, friend, ask: q, fit: v, all }); else if (v.length > 1 && v.length < 5 && all.length > 2) sums.open.push({ total, hide, friend, ask: q, fit: v, all }); }
    return sums;
  }
  E.sumDeals = sumDeals;
  add('friend', [10, 12], 'That somebody else could solve it is a fact, too.', {
    make(r, level, m) {
      const s = r.pick(sumDeals()[m.open ? 'open' : 'done'].filter(x => level > 11 || x.total < 17)), rest = s.all.filter(x => !s.fit.includes(x)), v = m.open ? r.sample(s.fit, 4).concat(r.sample(rest, Math.max(0, 3 - s.fit.length))) : around(r, s.fit[0], rest, m.rank); if (!v || v.length < 3) return null; v.sort((a, b) => a - b);
      return { set: 'sum', total: s.total, hide: s.hide, friend: s.friend, ask: s.ask, values: v, opts: v.map(x => x + ' kg'), people: people(r, 1) };
    },
    why(d, a) { const all = E.triples(d.total), who = d.people[0].name, n = v => all.filter(w => w[d.hide] === v).length, fit = all.filter(w => (n(w[d.hide]) === 1) === d.friend); if (a === 'x') { const [u, v] = E.pair(d).map(p => list(p[1].map(String))); return `${u} fit what ${who} says. So do ${v}.`; } return fit.length === 1 ? `Most numbers fit several sets of three. Only a ${fit[0][d.hide]} as the ${E.RANK[d.hide]} leaves just one: ${list(fit[0].map(String))}.` : null; }
  });
})();
