/* The ideas of What lights it?. Every idea is one thing to understand; draw() makes a machine from it, and build() keeps it only if it holds:
   after good tests the lightest machine that fits everything gives the right answer, nothing as light says something else, the wrong reading is refuted by a test,
   and the tests on the screen are enough for everybody who always makes one of the best tests (the worst of several such players counts), and one more where the best tests are hard to find.
   The given tests are drawn anew every time: an idea is a condition on them, never a fixed list. */
(function () {
  'use strict';
  const TR = globalThis.TR, P = TR.places.spark, S = P.S, { bits, count, set, least, spoil, track, rate, against, the, nm, big } = S;
  /* Ideas from level 5 on that get one test more than the best tester needs: where somebody whose tests are all useful, but not the best, would run out of them. Measured in the test. */
  const SPARE = { stop: true, self: true, amount: false, exact: false, match: false, cover: false, rescue: true, gang: true, duo: true, late: true };
  const seq = n => Array.from({ length: n }, (_, i) => i), MARGIN = 0.25, RUNS = 10;
  const COLOUR = { duck: 2, sock: 4, cactus: 3, egg: 4, bell: 2, cup: 1, fish: 1, boot: 4, banana: 2, hat: 4, ball: 1, star: 2, apple: 3, leaf: 3 }, KINDS = Object.keys(COLOUR);
  /** n different things. Their colours are mixed: at most two of one colour, as far as that goes. */
  function kit(r, n) { const out = [], used = {}; for (const cap of [2, 3, 9]) for (const k of r.shuffle(KINDS)) if (out.length < n && !out.some(t => t.k === k) && (used[COLOUR[k]] || 0) < cap) { out.push({ k, c: COLOUR[k] }); used[COLOUR[k]] = (used[COLOUR[k]] || 0) + 1; } return out; }
  const OPEN = ['one', 'two', 'three', 'self', 'not', 'twonot', 'selfnot', 'either', 'eithernot', 'other', 'with', 'many', 'few', 'alone', 'hue', 'twins'];
  const ASK = {
    one: () => 'One thing lights it. Which one?', two: () => 'It takes two things to light it. Which two?', open: () => 'What lights it? As few things as possible.',
    stop: () => 'What lights it? What must stay away? As few as possible.', stuck: d => `${tied(d, d.stuck)} stuck${count(d.stuck) < 2 ? ' on it' : ''} now. What lights it? As few as possible.`,
    both: d => `${tied(d, d.stuck)} stuck on it now. What lights it? What must stay away?`,
    gone: d => `${tied(d, d.gone)} lost. What lights it? As few as possible.`,
    late: d => `${tied(d, d.gone)} lost. What lights it? What must stay away?`
  };
  const tied = (d, m) => count(m) < 2 ? `${big(the(d, m))} is` : count(m) > 2 ? 'These three are' : `${big(S.and(bits(m).map(i => nm(d, i))))} are`;

  /** o: { things, rule, shown: [sets], lib, fact, stuck, gone, stop, wins: how many smallest sets there may be (1), trap: set | {on, off} | 'auto', without, turned, need: [least, most] tests, look: true = no tests at all,
           seen: true = the answer may stand on the tape, hard: how often the simplest story of the tape has to be wrong, ask, why(d), win(d), d } */
  function build(r, level, o) {
    const d = { look: [r.int(4), r.int(4), r.int(4), r.range(1, 4)], things: o.things, hue: !!o.hue, rule: o.rule, fact: o.fact || null, lib: o.lib || OPEN, shown: o.shown, tests: 0, good: [], stuck: o.stuck || 0, gone: o.gone || 0, stop: !!o.stop, wins: [], away: 0, why: '', win: '' };
    if (new Set(o.shown).size < o.shown.length) return null;
    const real = T => S.lights(d, T), it = { data: d };
    d.wins = least(d, real); if (!d.wins.length || d.wins.length > (o.wins || 1)) return null;
    if (d.stop) { d.away = spoil(d, d.wins[0], real); if (!d.away) return null; }
    if (!o.seen && d.shown.some(T => d.wins.includes(T & ~d.stuck) && (T & d.stuck) === d.stuck)) return null;       // it stands there already
    let alive = track(d, d.shown); const me = alive.reduce((w, h) => h.w < w && h.o.every((v, T) => v === real(T)) ? h.w : w, 9); alive = alive.filter(h => h.w <= me + 1.3);      // nobody thinks of much heavier machines
    if (d.stuck || d.gone) alive = alive.filter(h => least(d, T => h.o[T]).length);                      // the question says that something still lights it
    /* a player answers with something that is right in every one of the lightest machines still possible */
    const memo = new Map(), says = h => { let l = memo.get(h); if (!l) memo.set(h, l = least(d, T => h.o[T])); return l; }, away = (h, m) => spoil(d, m, T => h.o[T]), good = h => says(h).some(m => d.wins.includes(m) && (!d.stop || away(h, m) === d.away));
    const settled = l => { let lo = 99, both = null; for (const h of l) if (h.w < lo) lo = h.w; for (const h of l) if (h.w <= lo + MARGIN) { const a = says(h); both = both ? both.filter(m => a.includes(m)) : a; if (!both.length) return false; } return !!both && both.every(m => d.wins.includes(m)) && (!d.stop || l.every(h => h.w > lo + MARGIN || away(h, both[0]) === d.away)); };
    if (o.hard && r.chance(o.hard)) { let lo = 99; for (const h of alive) if (h.w < lo) lo = h.w; const l = alive.filter(h => h.w <= lo + 0.01); if (l.filter(good).length > l.length / 2) return null; }      // the simplest story of what is shown should not be right too often
    let trap = null;
    if (o.trap === 'auto') { const l = alive.filter(h => !good(h)).sort((a, b) => a.w - b.w); if (l.length) { const same = l.filter(h => h.w < l[0].w + 0.01), h = r.pick(same), on = says(h)[0]; trap = { on, off: d.stop ? away(h, on) : 0 }; if (d.stop && !trap.off) trap.off = d.away; } }
    else if (o.trap !== undefined && o.trap !== null) trap = typeof o.trap === 'number' ? { on: o.trap, off: 0 } : o.trap;
    if (trap && P.judge(it, trap).right) return null;
    const without = o.without === undefined ? null : { on: o.without, off: 0 }; if (without && P.judge(it, without).right) return null;
    const dead = tape => [trap, without].every(a => !a || against(d, a, tape) >= 0);

    /* the tests a good player needs: several players who always take one of the best tests, the slowest of them counts */
    let most = null, top = (o.need || [0, 5])[1];
    for (let k = 0; k < (o.runs || RUNS); k++) {
      let tape = d.shown.slice(), l = alive; const mine = [];
      while (!(settled(l) && dead(tape))) {
        if (mine.length >= top) return null;
        const p = rate(d, l, tape); let best = 0; for (const [w] of p) if (w > best) best = w;
        let T; if (best < 1e-9) { const q = p.filter(([, T]) => !dead(tape) && dead(tape.concat([T]))); if (!q.length) return null; T = r.pick(q)[1]; } else T = r.pick(p.filter(([w]) => w >= best * 0.93))[1];
        mine.push(T); tape = tape.concat([T]); const v = real(T); l = l.filter(h => h.o[T] === v);
      }
      if (!most || mine.length > most.length) most = mine;
      if (!most.length) break;
    }
    if (most.length < (o.need || [0])[0]) return null;
    const worst = d.fact ? deep(d, alive) : 0; if (worst > top) return null;               // where the question says how many it takes: the true worst case
    d.good = most; d.tests = o.look ? 0 : Math.max(1, Math.max(most.length, worst) + ((level < 5 && o.spare !== false) || o.spare ? 1 : 0)); if (o.look && most.length) return null;
    d.why = o.why(d); d.win = o.win(d);
    const ask = o.ask ? o.ask(d) : ASK[d.fact || (d.stop ? d.stuck ? 'both' : d.gone ? 'late' : 'stop' : d.stuck ? 'stuck' : d.gone ? 'gone' : 'open')](d); if (ask.length > 80 || lines(ask, 33) > 2) return null;
    return { ask, data: d, answer: { on: d.wins[0], off: d.away }, trap: trap ? { move: 'settle', answer: trap } : null, law: o.without === undefined ? null : { without, turned: !!o.turned }, d: TR.clamp(0.15 + 0.14 * most.length + 0.03 * d.things.length + (o.d || 0), 0, 0.95) };
  }
  const depths = new Map();
  /** Fewest tests that surely tell which of the machines that are left it is, if every one of them needs exactly one set. */
  function deep(d, alive) {
    const sets = alive.map(h => set(h.r.all)); if (d.fact === 'one') return Math.ceil(Math.log2(Math.max(1, sets.length)));
    const all = S.subsets(sets.reduce((m, x) => m | x, 0)), go = l => {
      if (l.length < 2) return 0; const id = l.join(); let v = depths.get(id); if (v !== undefined) return v; const lo = Math.ceil(Math.log2(l.length)), seen = new Set(); v = 99;
      for (const T of all) { const a = l.filter(m => (m & T) === m); if (!a.length || a.length === l.length || seen.has(a.join())) continue; seen.add(a.join()); const b = l.filter(m => (m & T) !== m); if (1 + Math.ceil(Math.log2(Math.max(a.length, b.length))) >= v) continue; v = Math.min(v, 1 + Math.max(go(a), go(b))); if (v === lo) break; }
      if (depths.size > 20000) depths.clear(); depths.set(id, v); return v;
    };
    return go(sets.sort((a, b) => a - b));
  }
  /** How many lines a text takes at n letters a line. */
  const lines = (t, n) => { let l = 1, x = 0; for (const w of t.split(' ')) { if (x && x + 1 + w.length > n) { l++; x = 0; } x += (x ? 1 : 0) + w.length; } return l; };
  const tries = (n, f) => { for (let i = 0; i < n; i++) { const x = f(i); if (x) return x; } return null; };
  /** A random set of k of these. */
  const some = (r, m, k) => set(r.sample(bits(m), k));
  const upto = (r, m, lo, hi) => { const n = count(m); return some(r, m, r.range(Math.min(lo, n), Math.min(hi, n))); };
  /** Nothing twice, and a dark test with as many things on it as some lit one: how many there are explains nothing. */
  const fair = (shown, f) => { if (new Set(shown).size < shown.length) return false; const l = shown.filter(f).map(count), k = shown.filter(T => !f(T)).map(count); return l.length > 0 && k.length > 0 && Math.max(...k) >= Math.min(...l); };
  /** How often somebody finds the pair p who takes the two that were on it least often when it stayed dark. */
  const rarest = (full, p, darks) => { const c = bits(full).map(i => [darks.filter(T => T >> i & 1).length, i]).sort((x, y) => x[0] - y[0]), cut = c[1][0], sure = c.filter(x => x[0] < cut), tie = c.filter(x => x[0] === cut), k = 2 - sure.length, mine = tie.filter(x => p >> x[1] & 1).length; return sure.every(x => p >> x[1] & 1) && mine === k ? k === 1 ? 1 / tie.length : 2 / (tie.length * (tie.length - 1)) : 0; };
  const one = (d, m) => nm(d, bits(m)[0]);
  /** The one smallest set made of these for which f holds, or 0 if there are several or none. */
  const fewest = (m, f) => { let out = 0, c = 0; for (const T of S.subsets(m)) { if (c && count(T) > c) break; if (T && f(T)) { if (c) return 0; out = T; c = count(T); } } return out; };

  P.ideas = [
    /* ---------- one thing lights it ---------- */
    { id: 'cross', lv: [1, 3], say: 'It has to be there every time it lights, and never when it stays dark.', draw(r, level) {
      const n = level + 3, a = 1 << r.int(n), full = (1 << n) - 1;
      return tries(40, () => {
        const shown = seq(level < 2 ? 2 : 3).map(() => some(r, full, r.range(2, n - 1))), lit = shown.filter(T => T & a); if (!lit.length || lit.length === shown.length) return null;
        const left = l => seq(n).filter(i => l.every(T => (T >> i & 1) === (T & a ? 1 : 0))).length;
        if (left(shown) !== 1 || shown.some((_, i) => left(shown.filter((_, j) => j !== i)) === 1)) return null;                          // every test is needed
        const other = r.shuffle(seq(n).filter(i => 1 << i !== a)).sort((p, q) => shown.filter(T => T >> q & 1).length - shown.filter(T => T >> p & 1).length)[0];
        return build(r, level, { things: kit(r, n), rule: { all: bits(a) }, fact: 'one', lib: ['one'], shown, trap: 1 << other,
          why: d => `${big(the(d, a))} was on it every time it lit, and never when it stayed dark. Nothing else was.`, win: d => `${big(the(d, a))}: there whenever it lit, and only then.` });
      });
    } },
    { id: 'half', lv: [1, 2], say: 'One test can ask about many things at once, and dark tells as much as lit.', draw(r, level) {
      const open = level < 2 ? r.pick([4, 6]) : r.range(7, 8), n = open + r.int(Math.min(4, 9 - open)), full = (1 << n) - 1, O = some(r, full, n - open), a = some(r, full & ~O, 1);      // so many can still be it; the others are out from the start
      const cut = count(O) > 1 && r.chance(0.5) ? some(r, O, r.range(1, count(O) - 1)) : 0, shown = !O ? [] : r.chance(0.35) ? [full & ~O] : cut ? [cut, O & ~cut] : [O];
      return build(r, level, { things: kit(r, n), rule: { all: bits(a) }, fact: 'one', lib: ['one'], shown: r.shuffle(shown), seen: true, spare: false,       // no test to spare: one by one it does not work out
        why: () => 'Put about half of them on at once. Lit or dark, half are out. One by one, a dark test takes out only one.', win: d => `${big(the(d, a))}. Half of them at a time is fastest.` });
    } },
    { id: 'twins', lv: [2, 4], say: 'Things that always come together can only be told apart by a test that splits them.', draw(r, level) {
      const g = level < 4 ? 2 : r.range(3, 4), n = level < 3 ? 5 : level < 4 ? 6 : 7, full = (1 << n) - 1, G = some(r, full, g), a = some(r, G, 1), rest = full & ~G;
      return tries(40, () => {
        const shown = r.shuffle([G | some(r, rest, r.range(1, 2)), G | some(r, rest, r.range(0, 1)), some(r, rest, r.range(1, count(rest)))].concat(level > 2 && r.chance(0.5) ? [some(r, rest, r.range(1, count(rest)))] : []));
        const open = seq(n).filter(i => shown.every(T => (T >> i & 1) === (T & a ? 1 : 0))); if (set(open) !== G) return null;
        return build(r, level, { things: kit(r, n), rule: { all: bits(a) }, fact: 'one', lib: ['one'], shown, trap: some(r, G & ~a, 1), need: [1, 3],
          why: d => `At first ${g < 3 ? the(d, G) : S.and(bits(G).map(i => nm(d, i)))} always came together. Only a test that splits them tells them apart.`, win: d => `${big(the(d, a))}. ${g < 3 ? `The ${one(d, G & ~a)} only came along.` : 'The others only came along.'}` });
      });
    } },
    /* ---------- it takes two ---------- */
    { id: 'leave', lv: [3, 6], say: 'If it takes two, take things away one at a time instead of trying them alone.', draw(r, level) {
      const n = level < 4 ? r.range(4, 5) : level < 5 ? 5 : level < 6 ? r.range(5, 6) : 6, full = (1 << n) - 1, p = some(r, full, 2), rest = full & ~p, goal = level < 4 ? [3, 7] : level < 6 ? [6, 10] : [9, 15];
      return tries(60, () => {
        const lit = full & ~(n > 4 && r.chance(0.4) ? some(r, rest, 1) : 0), darks = seq(r.int(3)).map(() => upto(r, full, 2, n - 1)), shown = [lit].concat(darks); if (darks.some(T => (T & p) === p) || new Set(shown).size < shown.length) return null;
        const left = S.subsets(lit).filter(m => count(m) === 2 && !darks.some(T => (T & m) === m)).length; if (left < goal[0] || left > goal[1]) return null;      // so many pairs can still be it
        return build(r, level, { things: kit(r, n), rule: { all: bits(p) }, fact: 'two', lib: ['two'], shown: r.shuffle(shown), need: [2, 5], spare: true,
          why: () => 'One alone never lights it, so that tells you little. Start with many and take one away: if it goes dark, that one is needed.', win: d => `${big(the(d, p))}. Neither does it alone.` });
      });
    } },
    { id: 'always', lv: [4, 7], say: 'What was there every time is easily forgotten; take it away once.', draw(r, level) {
      const n = level < 5 ? 5 : r.range(5, 6), full = (1 << n) - 1, idx = r.shuffle(seq(n)), k = level < 6 ? 1 : level < 7 ? 2 : r.range(2, 3), was = set(idx.slice(0, k)), b = 1 << idx[k], rest = full & ~(was | b);
      const turned = r.chance(0.3), on = turned ? b : b | upto(r, was, 1, level < 6 ? 1 : 2), other = on & ~b;
      return tries(80, () => {                                                       // some things are on it in every single test; the eye sees only what changes
        const lits = seq(r.range(1, 2)).map(() => was | b | upto(r, rest, 0, 9)), darks = seq(r.range(2, 3)).map(() => was | upto(r, rest, 0, 9)), shown = r.shuffle(lits.concat(darks)); if (!fair(shown, T => T & b)) return null;
        if (bits(rest).some(i => shown.every(T => (T >> i & 1) === (T & b ? 1 : 0)))) return null;
        return build(r, level, { things: kit(r, n), rule: { all: bits(on) }, shown, seen: true, trap: turned ? b | some(r, was, 1) : b, need: [1, 4], spare: true,
          why: d => turned ? `At first ${the(d, was)} ${k > 1 ? 'were' : 'was'} on it every time, so ${k > 1 ? 'they' : 'it'} might count. But ${the(d, b)} lights it all alone.` : `At first ${the(d, was)} ${k > 1 ? 'were' : 'was'} on it every time, so nobody asked. Without ${the(d, other)}, ${the(d, b)} does nothing.`,
          win: d => turned ? `${big(the(d, b))} alone. The rest was just there.` : `${big(the(d, other))} ${count(other) > 1 ? 'count' : 'counts'}, too!` });
      });
    } },
    /* ---------- something stops it ---------- */
    { id: 'stop', lv: [5, 8], say: 'With everything on it, it stays dark: something is in the way.', draw(r, level) {
      const n = level < 7 ? r.range(4, 5) : r.range(5, 6), full = (1 << n) - 1, idx = r.shuffle(seq(n)), c = 1 << idx[0], pair = level > 6 && r.chance(0.5), on = set(pair ? [idx[1], idx[2]] : [idx[1]]), rest = full & ~on & ~c;
      return tries(80, () => {
        const lits = seq(level < 7 ? 1 : r.range(1, 2)).map(() => on | upto(r, rest, 1, 9)), darks = seq(r.int(3)).map(() => (pair && r.chance(0.6) ? some(r, on, 1) : 0) | upto(r, rest, 1, 9) | (r.chance(0.4) ? c : 0)), shown = r.shuffle([full].concat(lits, darks)); if (new Set(shown).size < shown.length) return null;
        return build(r, level, { things: kit(r, n), rule: { all: bits(on), not: bits(c) }, lib: level > 6 ? OPEN.concat('nottwo', 'gang') : OPEN, shown, stop: true, trap: 'auto', need: [2, 5], spare: SPARE.stop,
          why: d => `With everything on it, it stays dark, so something is in the way: ${the(d, c)}. ${big(the(d, on))} ${pair ? 'light' : 'lights'} it.`, win: d => pair ? `Those two light it. ${big(the(d, c))} puts it out.` : `${big(the(d, on))} lights it. ${big(the(d, c))} puts it out.` });
      });
    } },
    { id: 'self', lv: [5, 8], say: 'It may be on all the time: also test it with nothing on it.', draw(r, level) {
      const n = level < 7 ? 5 : r.range(5, 6), full = (1 << n) - 1, idx = r.shuffle(seq(n)), [c, a, b] = idx.map(i => 1 << i), any = a | b, need = r.pick([0, 1, 2]), lost = need < 2 ? b : 1 << idx[3];
      return tries(120, () => {                                                       // "lit unless the stopper is on it" always fits; what else it takes is nothing, one thing (or another, which is lost), or two together
        const lits = seq(r.range(2, 3)).map(() => need > 1 ? any | upto(r, full & ~c & ~any, 0, 2) : upto(r, full & ~c, 1, 3)), darks = seq(r.range(1, 2)).map(() => c | upto(r, full & ~c, 1, n - 2)), shown = r.shuffle(lits.concat(darks)); if (new Set(shown).size < shown.length || !darks.some(T => need > 1 ? (T & any) === any : T & any) || !lits.some(T => T & lost)) return null;
        if (need < 2 && (lits.some(T => !(T & any)) || !lits.some(T => T & a))) return null;
        return build(r, level, { things: kit(r, n), rule: need > 1 ? { all: bits(any), not: bits(c) } : need ? { any: bits(any), not: bits(c) } : { all: [], not: bits(c) }, lib: OPEN.concat('nottwo', 'gang', 'cover'), shown, gone: lost, seen: true, trap: need ? 0 : a, need: [1, 4], spare: SPARE.self,
          why: d => need > 1 ? `With nothing on it, it stays dark. It takes ${the(d, any)} together, and ${the(d, c)} must stay away.` : need ? `With nothing on it, it stays dark. So ${the(d, any)} do count: either one will do without ${the(d, c)}.` : `It is on all the time, even with nothing on it. ${big(the(d, c))} turns it off, and that is all there is.`,
          win: d => need > 1 ? 'Those two light it. Empty, it stays dark.' : need ? `${big(the(d, a))} lights it. Empty, it stays dark.` : 'Nothing at all! It was on the whole time.' });
      });
    } },
    /* ---------- which one, or how much? ---------- */
    { id: 'amount', lv: [6, 9], say: 'Not which things, but how much they weigh together.', draw(r, level) {
      const n = level < 8 ? 5 : 6, full = (1 << n) - 1, plain = r.chance(0.25), kinds = kit(r, n);
      return tries(400, () => {
        const w = seq(n).map(() => r.range(1, 6)), kg = T => TR.sum(bits(T).map(i => w[i])), k = r.range(5, 9), gone = some(r, full, level < 8 ? 1 : 2), rest = full & ~gone, x = plain ? r.pick(bits(rest).filter(i => w[i] < 4)) : 0; if (x === undefined) return null;
        const f = plain ? T => T >> x & 1 : T => kg(T) >= k, win = fewest(rest, f); if (!win || (!plain && (count(win) < 2 || count(win) > 3))) return null;
        const shown = seq(4).map(() => some(r, full, r.range(1, 3))), lit = shown.filter(f).length; if (lit < 2 || lit > 3 || shown.includes(win) || !shown.some(T => T & gone) || (level > 7 && new Set(shown.filter(f).map(kg)).size < 2)) return null;      // from 8 on two lit tests weigh differently: "exactly so much" is out
        const o = build(r, level, { things: kinds.map((t, i) => Object.assign({ w: w[i] }, t)), rule: plain ? { all: [x] } : { sum: k }, lib: ['one', 'two', 'three', 'not', 'either', 'many', 'few', 'alone', 'hue', 'twins', 'sum', 'just', 'self', 'selfnot', 'without'], shown, gone, trap: 'auto', hard: 0.7, need: [1, 3], spare: SPARE.amount,
          why: d => plain ? `The numbers don’t matter: ${the(d, 1 << x)} lights it alone, with a ${d.things[x].w}. It was on it every time it lit.` : `The weights count: ${k} or more light it, ${k - 1} or less don’t. Fewest things for that: ${sum(d, d.wins[0])}.`,
          win: d => plain ? `${big(the(d, 1 << x))} alone. The numbers don’t matter.` : `${sum(d, d.wins[0])}. ${k} or more light it.` });
        return o && o.trap ? o : null;
      });
    } },
    { id: 'exact', lv: [8, 10], say: 'Exactly the right weight: more is as dark as less.', draw(r, level) {
      const n = level < 9 ? 5 : 6, full = (1 << n) - 1, kinds = kit(r, n);
      return tries(400, () => {
        const w = seq(n).map(() => r.range(1, 6)), kg = T => TR.sum(bits(T).map(i => w[i])), k = r.range(5, 9), gone = some(r, full, level < 9 ? 1 : 2), win = fewest(full & ~gone, T => kg(T) === k); if (!win || count(win) < 2 || count(win) > 3) return null;
        const shown = seq(4).map(() => some(r, full, r.range(1, 3))), lit = shown.filter(T => kg(T) === k).length, over = shown.filter(T => kg(T) > k).length; if (lit < 1 || lit > 2 || !over || over + lit > 3 || shown.includes(win) || !shown.some(T => T & gone)) return null;
        const o = build(r, level, { things: kinds.map((t, i) => Object.assign({ w: w[i] }, t)), rule: { just: k }, lib: ['one', 'two', 'three', 'not', 'twonot', 'either', 'many', 'few', 'alone', 'hue', 'twins', 'sum', 'just', 'self', 'selfnot', 'without'], shown, gone, trap: 'auto', hard: 0.7, need: [1, 3], spare: SPARE.exact,
          why: d => `Only exactly ${k} lights it. Less stays dark, and more stays dark, too. ${sum(d, d.wins[0])} makes ${k}.`, win: d => `${sum(d, d.wins[0])}: exactly ${k}. More is as dark as less.` });
        return o && o.trap ? o : null;
      });
    } },
    { id: 'match', lv: [6, 10], say: 'Not the things themselves count, but that two of them go together.', draw(r, level) {
      const by = r.pick(['c', 'k']), n = level < 9 ? 5 : 6, full = (1 << n) - 1, kinds = r.sample(['duck', 'sock', 'egg', 'cup', 'fish', 'boot', 'hat', 'ball', 'star', 'apple', 'bell'], 4), cols = r.shuffle([1, 2, 3, 4]);
      return tries(200, () => {
        const things = seq(n).map(() => ({ k: r.pick(kinds), c: r.pick(cols) })); if (new Set(things.map(t => t.k + t.c)).size < n) return null;
        const alike = x => { const o = []; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) if (things[i][x] === things[j][x]) o.push(1 << i | 1 << j); return o; }, yes = alike(by), no = alike(by === 'c' ? 'k' : 'c');
        const gone = some(r, full, 1), left = yes.filter(T => !(T & gone)), door = no.filter(T => !(T & gone)); if (left.length !== 1 || door.length !== 1 || left[0] === door[0]) return null;
        const has = (l, T) => l.some(p => (T & p) === p), both = S.subsets(full).filter(T => count(T) === 3 && T & gone && has(yes, T) && has(no, T)), none = S.subsets(full).filter(T => count(T) > 1 && !has(yes, T) && !has(no, T)); if (!both.length || none.length < 2) return null;
        const shown = r.shuffle([r.pick(both)].concat(r.sample(none.filter(T => count(T) < 4), level < 9 ? 3 : 2), level < 7 && r.chance(0.35) ? r.sample(yes.filter(T => T & gone), 1) : []));      // three things light it: two of them have the same colour, two are of one kind
        return build(r, level, { things, hue: true, rule: { like: by }, lib: ['one', 'two', 'three', 'not', 'either', 'with', 'many', 'few', 'alone', 'hue', 'sort', 'like', 'self', 'selfnot', 'without'], shown, gone, trap: door[0], need: [1, 3], d: 0.1, spare: SPARE.match,
          why: d => { const l = bits(d.wins[0]).map(i => d.things[i]); return by === 'c' ? `It lights when two of the same colour are on it, whatever they are. The ${l[0].k} and the ${l[1].k} are both ${['', 'blue', 'orange', 'green', 'purple'][l[0].c]}.` : `It lights when two of the same kind are on it, in any colour. Here that is ${the(d, d.wins[0])}.`; },
          win: () => by === 'c' ? 'Two of one colour. What they are doesn’t matter.' : 'Two of a kind. Their colours don’t matter.' });
      });
    } },
    /* ---------- something is stuck, something is lost ---------- */
    { id: 'cover', lv: [7, 10], say: 'What stops each of them may not stop another one, or two of them together.', draw(r, level) {
      const k = level < 8 ? 3 : level < 9 ? r.range(3, 4) : 4, n = 1 + k + r.range(1, level < 9 ? 2 : 1) + (level > 9 ? r.int(2) : 0), idx = r.shuffle(seq(n)), c = 1 << idx[0], L = set(idx.slice(1, k + 1)), duds = ((1 << n) - 1) & ~L & ~c, two = r.chance(0.55), p = some(r, L, two ? 2 : 1);
      return tries(60, () => {
        const lits = [], l = r.shuffle(bits(L)); while (l.length) { const g = l.splice(0, l.length > 1 && r.chance(level < 9 ? 0.15 : 0.35) ? 2 : 1); lits.push(set(g) | (r.chance(0.25) ? some(r, duds, 1) : 0)); }      // every one of them has lit it, alone or with others
        const x = some(r, two ? L : L & ~p, 1), darks = [x | c | (r.chance(0.3) ? some(r, duds, 1) : 0)].concat(r.chance(0.8) ? [some(r, duds, 1) | (r.chance(0.4) ? c : 0)] : []), shown = r.shuffle(lits.concat(darks)); if (new Set(shown).size < shown.length) return null;
        return build(r, level, { things: kit(r, n), rule: { or: [{ any: bits(two ? L : L & ~p), not: bits(c) }, { all: bits(p) }] }, lib: ['one', 'two', 'self', 'not', 'selfnot', 'either', 'eithernot', 'many', 'few', 'alone', 'hue', 'cover', 'beat'], shown, stuck: c, trap: x, need: [2, 5], spare: SPARE.cover,
          why: d => two ? `${big(the(d, c))} puts out each of them alone. But ${the(d, p)} together are too much for it.` : `${big(the(d, c))} puts out ${S.and(bits(L & ~p).map(i => 'the ' + nm(d, i)))}, but not ${the(d, p)}. What stops one need not stop another.`, win: d => two ? `${big(S.and(bits(p).map(i => nm(d, i))))}! Together they beat ${the(d, c)}.` : `${big(the(d, p))}! ${big(the(d, c))} can’t put it out.` });
      });
    } },
    { id: 'second', lv: [8, 12], say: 'The usual cause hides another way: look at what happens without it.', draw(r, level) {
      const n = level < 10 ? 5 : 6, full = (1 << n) - 1, idx = r.shuffle(seq(n)), s = 1 << idx[0], p = 1 << idx[1] | 1 << idx[2], rest = full & ~s, goal = level < 10 ? [3, 5] : [4, 6];
      return tries(80, () => {
        const darks = seq(level < 10 ? r.range(1, 2) : r.range(2, 3)).map(() => some(r, rest, r.range(level < 10 ? 1 : 2, count(rest) - 1))), dark = darks.reduce((x, y) => x | y, 0), pairs = S.subsets(rest).filter(m => count(m) === 2 && !darks.some(T => (T & m) === m)).length;
        if (darks.some(T => (T & p) === p) || pairs < goal[0] || pairs > goal[1] || (level > 9 && dark !== rest)) return null;      // so many pairs are still possible
        return build(r, level, { things: kit(r, n), rule: { or: [{ all: bits(s) }, { all: bits(p) }] }, lib: OPEN.concat('rescue', 'cover'), spare: true, shown: r.shuffle([s, s | some(r, rest, r.range(1, 4))].concat(darks)), gone: s, trap: 'auto', need: [2, 5],
          why: d => `${big(the(d, s))} lit it every time, so nobody saw the other way: ${the(d, p)} together. Each of them alone stays dark.`, win: d => `Those two, together. ${big(the(d, s))} only hid them.` });
      });
    } },
    { id: 'rescue', lv: [9, 12], say: 'What stops it can be stopped, too.', draw(r, level) {
      const n = level < 11 ? 5 : 6, full = (1 << n) - 1, idx = r.shuffle(seq(n)), [a, c, b] = idx.map(i => 1 << i), rest = full & ~(a | c), duds = rest & ~b;
      return tries(80, () => {
        const lits = [a | (r.chance(0.4) ? some(r, rest, 1) : 0), a | c | b | upto(r, duds, n - 4, 9)], darks = [a | c | (r.chance(0.4) ? some(r, duds, 1) : 0)].concat(r.chance(0.6) ? [upto(r, rest, 1, 9) | (r.chance(0.4) ? c : 0)] : []), shown = r.shuffle(lits.concat(darks)); if (new Set(shown).size < shown.length) return null;
        return build(r, level, { things: kit(r, n), rule: { all: bits(a), not: bits(c), but: bits(b) }, lib: OPEN.concat('rescue', 'cover', 'odd', 'gang', 'selfrescue'), shown, stuck: c, trap: r.pick([a, 'auto']), need: [2, 5], spare: SPARE.rescue,
          why: d => `${big(the(d, c))} puts out ${the(d, a)}. But with ${the(d, b)} on it as well, ${the(d, c)} can’t: what stops it can be stopped, too.`, win: d => `${big(the(d, b))} keeps ${the(d, c)} quiet. So it lights.` });
      });
    } },
    { id: 'gang', lv: [9, 12], say: 'Two things that are harmless alone can stop it together.', draw(r, level) {
      const n = level < 11 ? 5 : 6, full = (1 << n) - 1, idx = r.shuffle(seq(n)), [a, c, e] = idx.map(i => 1 << i), rest = full & ~(a | c | e);
      return tries(60, () => {                                                       // each of the two has been on it when it lit
        const lits = [a | c | upto(r, rest, 0, 2), a | e | upto(r, rest, 0, 2)], darks = [full & ~(r.chance(0.4) ? some(r, rest, 1) : 0)].concat(r.chance(level < 11 ? 0.9 : 0.6) ? [upto(r, rest, 1, 9) | r.pick([c, e, 0])] : []), shown = r.shuffle(lits.concat(darks)); if (new Set(shown).size < shown.length) return null;
        return build(r, level, { things: kit(r, n), rule: { all: bits(a), both: bits(c | e) }, lib: OPEN.concat('gang'), shown, seen: true, stuck: c, stop: true, trap: 'auto', need: [2, 5], spare: SPARE.gang,
          why: d => `${big(the(d, c))} and ${the(d, e)} are harmless alone, but together they put it out. ${big(the(d, c))} is stuck, so ${the(d, e)} must stay away.`, win: () => 'Each is harmless. Together they put it out.' });
      });
    } },
    { id: 'duo', lv: [11, 12], say: 'What stops it can be stopped, but it may take two for that.', draw(r, level) {
      const n = 6, full = (1 << n) - 1, idx = r.shuffle(seq(n)), [a, c, b, e] = idx.map(i => 1 << i), rest = full & ~(a | c), duds = rest & ~b & ~e;
      return tries(80, () => {
        const lits = [a | (r.chance(0.5) ? some(r, rest, 1) : 0), full & ~(r.chance(0.6) ? some(r, duds, 1) : 0)], darks = [a | c | (r.chance(0.5) ? some(r, rest, 1) : 0)].concat(r.chance(0.5) ? [upto(r, rest, 2, 9)] : []), shown = r.shuffle(lits.concat(darks)); if (new Set(shown).size < shown.length) return null;
        return build(r, level, { things: kit(r, n), rule: { all: bits(a), not: bits(c), duo: bits(b | e) }, lib: OPEN.concat('rescue', 'duo', 'cover', 'odd'), shown, stuck: c, trap: 'auto', need: [3, 5], spare: SPARE.duo, runs: 5, d: 0.15,
          why: d => `${big(the(d, c))} puts out ${the(d, a)}. It takes both ${the(d, b)} and ${the(d, e)} to stop that. One of them isn’t enough.`, win: d => `Only both together keep ${the(d, c)} quiet.` });
      });
    } },
    { id: 'late', lv: [11, 12], say: 'Behind the usual cause there is another way, and something in its way.', draw(r, level) {
      const n = level < 12 ? 5 : 6, full = (1 << n) - 1, idx = r.shuffle(seq(n)), s = 1 << idx[0], p = 1 << idx[1] | 1 << idx[2], c = 1 << idx[3], rest = full & ~s;
      return tries(80, () => {                                                       // all the others together stay dark: as if there were no other way
        const lits = [s | upto(r, rest, 0, 1), s | upto(r, rest, 1, 3)], darks = [rest].concat([upto(r, rest, 2, n - 3)], level > 11 ? [upto(r, rest, 2, 3), upto(r, rest, 2, 3)] : []), shown = r.shuffle(lits.concat(darks)); if (new Set(shown).size < shown.length || darks.some(T => (T & p) === p && !(T & c))) return null;
        return build(r, level, { things: kit(r, n), rule: { or: [{ all: bits(s) }, { all: bits(p), not: bits(c) }] }, lib: ['one', 'two', 'not', 'twonot', 'either', 'other', 'many', 'hue', 'late', 'latenot'], shown, gone: s, stop: true, trap: 'auto', need: [3, 6], spare: SPARE.late, d: 0.2,
          why: d => `${big(the(d, s))} lit it every time, so nobody saw the other way: ${the(d, p)}, as long as ${the(d, c)} stays away.`, win: d => `Those two light it, too. ${big(the(d, c))} was in the way.` });
      });
    } },
    { id: 'odd', lv: [10, 12], say: 'Each of them turns the lamp over: what put it out can light it again.', draw(r, level) {
      const n = r.range(6, 7), idx = r.shuffle(seq(n)), [a, b, h, g, x] = idx.map(i => 1 << i), duds = ((1 << n) - 1) & ~(a | b | h | g), live = a | b | h | (r.chance(0.5) ? g : 0);
      const [stuck, need] = r.pick([[a | b, 1], [a | b, 1], [a | b | x, 1], [a | b | x, 1], [a | x, 0], [a | b | h, 0]]);      // two or three things are stuck, and one of them may do nothing at all
      const lives = bits(live & ~stuck), f = 1 << lives[0], z = lives.length > 1 ? 1 << lives[1] : 0; if (!lives.length) return null;      // f: the one that turns it over and is still free; another one is lost
      return tries(80, () => {                                                       // two things light it alone and leave it dark together: only turning over explains that
        const alone = r.chance(need ? 0.4 : 0.7), show = (need ? alone ? [a, f, a | f, b] : [a, b, a | b, r.pick([a, b]) | f] : alone ? [a, f, a | f] : [a, b, a | b].filter(T => stuck !== T)).concat(r.chance(0.5) ? [r.pick([a, b]) | (z || some(r, duds, 1))] : []);      // the free one lights it alone on some tapes, whatever the answer is
        const pool = S.subsets((1 << n) - 1).filter(T => T && count(T) < 5 && T !== f && T !== (stuck | f) && T !== stuck), shown = [...new Set(show.concat(some(r, duds, 1)))], size = r.range(7, level < 12 ? 9 : 8), asked = ((1 << n) - 1) & ~z;
        // the tape settles what everything does that isn’t lost, one thing after the other: nothing is stuck on the machine that nobody has tried
        for (let u; (u = asked & ~settles(shown, live)) && shown.length < 9;) { const known = settles(shown, live), l = pool.filter(T => !shown.includes(T) && count(T & ~known) === 1 && (T & u)); if (!l.length) return null; shown.push(r.pick(l)); }
        if (asked & ~settles(shown, live)) return null; for (const T of r.shuffle(pool)) if (shown.length < size && !shown.includes(T)) shown.push(T);
        const tape = r.shuffle(shown), lost = z, S0 = stuck, dark = T => count(T & live) % 2 === 0, doors = need ? [0, ...bits(((1 << n) - 1) & ~stuck & ~lost & ~f).map(i => 1 << i)].filter(m => tape.some(T => (T & (m | S0)) === (m | S0) && dark(T))) : [f].filter(m => tape.some(T => (T & (m | S0)) === (m | S0) && dark(T)));
        return build(r, level, { things: kit(r, n), rule: { odd: bits(live) }, lib: OPEN.concat('rescue', 'odd', 'nottwo', 'cover', 'gang', 'selfrescue'), shown: tape, stuck, gone: lost, look: true, trap: doors.length ? r.pick(doors) : null, need: [0, 0], d: 0.4,
          why: d => { const i = stuck & ~live; return `Some turn the lamp over: one lights it, two put it out, three light it again. ${i ? `${big(the(d, i))} does nothing. ` : ''}${need ? `So add ${the(d, f)}.` : 'It is lit now.'}`; },
          win: d => need ? `${big(the(d, f))}! One more turns it over once more.` : count(stuck & live) > 1 ? 'Nothing more! One on, two off, three on again.' : `Nothing more! ${big(the(d, x))} does nothing at all.` });
      });
    } },
    /* ---------- with a law ---------- */
    { id: 'suspect', lv: [3, 8], law: { id: 'other' }, say: 'It was there every time, but look at what happens without it.', draw(r, level) {
      const two = level > 4, n = two ? r.range(5, 6) : r.range(4, 5), full = (1 << n) - 1, idx = r.shuffle(seq(n)), a = 1 << idx[0], b = 1 << idx[1], z = two ? 1 << idx[2] : 0, rest = full & ~(a | b | z), turned = r.chance(1 / 3);
      return tries(80, () => {                                                       // a is on it whenever it lights, but in a dark test as well; from level 5 on there are two others who might have done it
        const lits = seq(2).map(() => a | b | z | upto(r, rest, 0, 9)), darks = [a | upto(r, rest, 1, 9), upto(r, rest, 1, 9)].concat(r.chance(0.5) ? [(r.chance(0.5) ? a : 0) | upto(r, rest, 1, 9)] : []), shown = r.shuffle(lits.concat(darks)); if (!fair(shown, T => T & b)) return null;
        return build(r, level, { things: kit(r, n), rule: { all: turned ? bits(a | b) : bits(b) }, shown, seen: true, without: a, turned, trap: turned ? b : null, need: [turned || two ? 1 : 0, 4], spare: true,
          ask: d => `“It’s ${the(d, a)}! Every time!” What really lights it?`,
          why: d => turned ? `${big(the(d, a))} was there every time, but with others alone it stayed dark. It does count: it needs ${the(d, b)}.` : `${big(the(d, a))} was there when it stayed dark, too. Take it away, and ${the(d, b)} still lights it.`,
          win: d => turned ? `Together! This time ${the(d, a)} does count.` : `${big(the(d, b))}. ${big(the(d, a))} was only there.` });
      });
    } },
    { id: 'quiet', lv: [4, 9], law: { id: 'silence' }, say: 'Every time it stays dark, whatever would have lit it is out.', draw(r, level) {
      const two = level > 5, n = two ? (level < 8 ? r.range(5, 6) : 6) : level < 5 ? r.range(5, 6) : r.range(6, 7), full = (1 << n) - 1, p = some(r, full, two ? 2 : 1), look = level > 4;
      return tries(80, () => {
        const lit = two ? full : p | upto(r, full & ~p, n - 3, 9), darks = two ? seq(level < 8 ? r.range(3, 4) : r.range(4, 5)).map(() => r.chance(0.5) ? some(r, p, 1) | upto(r, full & ~p, 1, n - 3) : some(r, full, r.range(2, n - 1))).filter(T => (T & p) !== p) : seq(r.range(2, 3)).map(() => upto(r, full & ~p, 2, n - 2));      // where one thing does it, every other thing has been on it when it stayed dark
        if (darks.length < 2 || new Set(darks).size < darks.length || (!two && darks.reduce((x, y) => x | y) !== (full & ~p)) || (two && rarest(full, p, darks) > (n < 6 ? 0.34 : 0.2))) return null;      // the two are not simply the ones that were on it least often when it stayed dark
        const list = l => S.subsets(full).filter(m => count(m) === (two ? 2 : 1) && l.every(T => ((T & m) === m) === ((T & p) === p))), tape = [lit].concat(darks); if (list(tape).length !== 1) return null;
        const doors = darks.map((T, i) => [list(tape.filter((_, j) => j !== i + 1)).filter(m => m !== p), T]).filter(x => x[0].length); if (doors.length < darks.length) return null;      // every dark one is needed
        return build(r, level, { things: kit(r, n), rule: { all: bits(p) }, fact: two ? 'two' : 'one', lib: [two ? 'two' : 'one'], shown: r.shuffle(tape), look, without: r.pick(r.pick(doors)[0]), need: [0, 0], d: 0.2,
          why: d => two ? `Every dark test takes out all the pairs that were on it. After ${['', '', 'both', 'all three', 'all four', 'all five'][darks.length]}, only ${the(d, p)} are left.` : `If one of the others did it, it would have lit in a test that stayed dark. Only ${the(d, p)} never was in one.`,
          win: d => two ? `Those two. The dark tests give it away.` : `${big(the(d, p))}. The dark tests give it away.` });
      });
    } }
  ];
  /** If each of `live` turns the lamp over: the things of which these tests prove whether they do. A test with one unknown thing on it settles that one, and so on. */
  function settles(tape, live) { let known = 0; for (let go = true; go;) { go = false; for (const T of tape) if (count(T & ~known) === 1) { known |= T; go = true; } } return known; }
  const sum = (d, m) => S.and(bits(m).map(i => String(d.things[i].w))).replace(/, | and /g, ' + ');

  /* ---------- the first puzzle, and the one that shows the second row ---------- */
  const T4 = [{ k: 'duck', c: 2 }, { k: 'sock', c: 4 }, { k: 'cactus', c: 3 }, { k: 'cup', c: 1 }];
  P.controls = () => ({
    ask: 'One thing lights it. Which one?', answer: { on: 4, off: 0 },
    data: { look: [0, 1, 2, 1], things: T4, hue: false, rule: { all: [2] }, fact: 'one', lib: ['one'], shown: [3, 12], tests: 2, good: [4], stuck: 0, gone: 0, stop: false, wins: [4], away: 0, why: 'The cactus and the cup lit it together. The cactus does it alone, so the cup only stood there.', win: 'The cactus. The cup only stood there.' },
    guide: [{ say: 'Duck and sock: dark. Cactus and cup: lit. Tap the cactus to put it on.', at: 'x2' }, { say: 'Now tap Try and watch the lamp.', at: 'try' }, { say: 'It lights alone! Now tap Answer.', at: 'main' }, { say: 'Tap what lights it: the cactus.', at: 'x2' }, { say: 'Check runs your answer.', at: 'main' }]
  });
  const row2 = (level, sister) => ({
      ask: 'What lights it? What must stay away? As few as possible.', answer: { on: 1, off: 4 }, level, sister,
      data: { look: [2, 0, 1, 3], things: [{ k: 'bell', c: 2 }, { k: 'fish', c: 1 }, { k: 'boot', c: 4 }], hue: false, rule: { all: [0], not: [2] }, fact: null, lib: OPEN, shown: [1, 2, 3], tests: 1, good: [7], stuck: 0, gone: 0, stop: true, wins: [1], away: 4, why: 'The bell lights it. The boot puts it out again, so it must stay away.', win: 'The bell lights it. The boot puts it out.' },
      guide: [{ say: 'The bell lights it. But something can put it out. Tap the bell …', at: 'x0' }, { say: '… and the boot.', at: 'x2' }, { say: 'Try them together.', at: 'try' }, { say: 'Dark! The boot puts it out. Tap Answer.', at: 'main' }, { say: 'Upper row: what lights it. Tap the bell.', at: 'x0' }, { say: 'Lower row: what must stay away. Tap the boot.', at: 'o2' }, { say: 'Now Check runs both.', at: 'main' }]
    });
  P.script = {};
  for (const [id, level] of [['stop', 5], ['gang', 9], ['late', 11]]) P.script['first_' + id] = Object.assign(() => row2(level, id), { once: 'away' });      // the second row, shown once, whichever of them comes first
  P.build = build; P.kit = kit;
})();
