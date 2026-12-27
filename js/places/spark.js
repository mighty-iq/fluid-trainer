/* What lights it?: things go on a machine, alone or together; it lights or it stays dark. What is the least that lights it?

   A set of things is a number: bit i is on when thing i is on the machine.
   item.data = { look: [head, back, feet, tint], things: [{ k: kind, c: colour 1 to 4, w: weight, where numbers are shown }], hue: true if a thing is named with its colour,
                 rule, fact: null | 'one' | 'two' (what the question says about it), lib: names of the kinds of machine somebody could think of here,
                 shown: sets on the tape at the start, tests: how many the player may add (0: only look), good: tests that settle it,
                 stuck: set that can't be taken off any more, gone: set that is lost, stop: true if the answer also says what must stay away,
                 wins: the smallest sets that light it (without the stuck ones), away: what must stay away from the first of them, why, win }
   answer = { on: set, off: set }   on: 0 = "nothing", off: only where stop is asked
   work   = { mode: 'test' | 'ask', x: set on the machine, fed: [tests of the player], plus: [positions in fed the app added], more: extra tests, a: set | null, b: set, won: true = the answer has been run and was right, fresh, fixed }

   Rules:  { all: [i, …], not: [i, …], but: [i, …] }    all these are on, and none of `not`, unless one of `but` is on, too; all: [] = by itself
           { all, both: [i, j] }                        these two together stop it, each alone does not
           { all, not, duo: [i, j] }                    it takes these two together to keep `not` from stopping it
           { any: [i, …], not, but }                    one of these is enough
           { or: [rule, …] }                            one of the rules is enough
           { odd: [i, …] }                              each of these turns the lamp over
           { sum: k } { just: k } { big: k }            the weights together make k or more · exactly k · one of them has k or more
           { many: k, not? } { few: k } { most: k } { even: true | false }    k things or more · exactly k · k or less · an even or odd number of them
           { only: i } { apart: [i, j] }                this one and nothing else · one of the two, but not both
           { like: 'c' | 'k' } { hue: c } { sort: k }   two of one colour, two of one kind · one of this colour · one of this kind */
(function () {
  'use strict';
  const TR = globalThis.TR, W = TR.worlds.machines, D = it => it.data, f1 = n => +n.toFixed(1);
  const bits = m => { const o = []; for (let i = 0; m >> i; i++) if (m >> i & 1) o.push(i); return o; };
  const count = m => { let n = 0; while (m) { m &= m - 1; n++; } return n; };
  const set = l => (l || []).reduce((m, i) => m | 1 << i, 0);
  const all = d => (1 << d.things.length) - 1, free = d => all(d) & ~d.stuck & ~d.gone;

  /* ---------- what a machine does ---------- */
  const compile = (r, t) => {
    const no = set(r.not), but = set(r.but), two = set(r.both), duo = set(r.duo), open = T => (!(T & no) || !!(T & but) || !!(duo && (T & duo) === duo)) && !(two && (T & two) === two);
    if (r.all) { const a = set(r.all); return T => (T & a) === a && open(T); }
    if (r.any) { const a = set(r.any); return T => !!(T & a) && open(T); }
    if (r.or) { const f = r.or.map(x => compile(x, t)); return T => f.some(g => g(T)); }
    if (r.odd) { const a = set(r.odd); return T => count(T & a) % 2 === 1; }
    if (r.sum) return T => weigh(t, T) >= r.sum;
    if (r.just) return T => weigh(t, T) === r.just;
    if (r.big) { const a = set(t.map((x, i) => x.w >= r.big ? i : -1).filter(i => i >= 0)); return T => !!(T & a); }
    if (r.many) return T => count(T) >= r.many && !(T & no);
    if (r.few) return T => count(T) === r.few;
    if (r.most) return T => count(T) <= r.most;
    if (r.even !== undefined) return T => count(T) % 2 === (r.even ? 0 : 1);
    if (r.only !== undefined) return T => T === 1 << r.only;
    if (r.apart) { const a = set(r.apart); return T => count(T & a) === 1; }
    if (r.like) return T => { const l = bits(T).map(i => t[i][r.like]); return new Set(l).size < l.length; };
    if (r.hue) { const a = set(t.map((x, i) => x.c === r.hue ? i : -1).filter(i => i >= 0)); return T => !!(T & a); }
    if (r.sort) { const a = set(t.map((x, i) => x.k === r.sort ? i : -1).filter(i => i >= 0)); return T => !!(T & a); }
    throw new Error('no rule ' + JSON.stringify(r));
  };
  const weigh = (t, T) => TR.sum(bits(T).map(i => t[i].w || 0));
  const known = new WeakMap();
  /** Does this set light it? 1 or 0. */
  const lights = (d, T) => { let f = known.get(d); if (!f) known.set(d, f = compile(d.rule, d.things)); return f(T) ? 1 : 0; };

  /* ---------- the machines somebody could think of, each with a weight ---------- */
  const pairs = n => { const o = []; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) o.push([i, j]); return o; };
  const more = (n, k) => { const o = []; for (let m = 1; m < 1 << n; m++) if (count(m) === k) o.push(bits(m)); return o; };
  const seq = n => Array.from({ length: n }, (_, i) => i);
  const KIND = {
    one: n => seq(n).map(i => [{ all: [i] }, 1]),
    two: n => pairs(n).map(p => [{ all: p }, 2]),
    three: n => more(n, 3).map(p => [{ all: p }, 3]).concat(n > 3 ? [[{ all: seq(n) }, 2.3]] : []),
    self: () => [[{ all: [] }, 1.2]],
    not: n => seq(n).flatMap(a => seq(n).filter(c => c !== a).map(c => [{ all: [a], not: [c] }, 2.2])),
    twonot: n => pairs(n).flatMap(p => seq(n).filter(c => !p.includes(c)).map(c => [{ all: p, not: [c] }, 3.3])),
    nottwo: n => seq(n).flatMap(a => pairs(n).filter(p => !p.includes(a)).map(p => [{ all: [a], not: p }, 3.2])),
    without: n => seq(n).map(c => [{ many: 1, not: [c] }, 2.1]),
    selfnot: n => seq(n).map(c => [{ all: [], not: [c] }, 2]).concat(pairs(n).map(p => [{ all: [], not: p }, 3])),
    either: n => pairs(n).map(p => [{ any: p }, 2.2]).concat(more(n, 3).map(p => [{ any: p }, 2.8]), n > 4 ? more(n, 4).map(p => [{ any: p }, 3.2]) : []),
    eithernot: n => [2, 3, 4].flatMap(k => k < n ? more(n, k).flatMap(p => seq(n).filter(c => !p.includes(c)).map(c => [{ any: p, not: [c] }, 2.8 + 0.4 * (k - 1)])) : []),
    other: n => seq(n).flatMap(a => pairs(n).filter(p => !p.includes(a)).map(p => [{ or: [{ all: [a] }, { all: p }] }, 3.3])),
    with: n => seq(n).flatMap(a => pairs(n).filter(p => !p.includes(a)).map(p => [{ or: p.map(q => ({ all: [a, q] })) }, 3.3])),
    cover: n => { const o = []; for (const c of seq(n)) for (let m = 1; m < 1 << n; m++) if (!(m >> c & 1) && count(m) > 1 && count(m) < 6) for (let u = (m - 1) & m; u; u = (u - 1) & m) o.push([{ or: [{ any: bits(m & ~u), not: [c] }, { any: bits(u) }] }, 2.6 + 0.3 * count(m)]); return o; },
    beat: n => { const o = []; for (const c of seq(n)) for (let m = 1; m < 1 << n; m++) if (!(m >> c & 1) && count(m) > 1 && count(m) < 6) for (const p of pairs(n)) if (p.every(i => m >> i & 1)) o.push([{ or: [{ any: bits(m), not: [c] }, { all: p }] }, 2.8 + 0.3 * count(m)]); return o; },
    late: n => seq(n).flatMap(a => pairs(n).filter(p => !p.includes(a)).flatMap(p => seq(n).filter(c => c !== a && !p.includes(c)).map(c => [{ or: [{ all: [a] }, { all: p, not: [c] }] }, 4.3]))),
    latenot: n => seq(n).flatMap(a => seq(n).filter(b => b !== a).flatMap(b => seq(n).filter(c => c !== a && c !== b).map(c => [{ or: [{ all: [a] }, { all: [b], not: [c] }] }, 3.4]))),
    duo: n => seq(n).flatMap(a => seq(n).filter(c => c !== a).flatMap(c => pairs(n).filter(p => !p.includes(a) && !p.includes(c)).map(p => [{ all: [a], not: [c], duo: p }, 4.2]))),
    selfrescue: n => seq(n).flatMap(c => seq(n).filter(b => b !== c).map(b => [{ all: [], not: [c], but: [b] }, 3.1])),
    rescue: n => seq(n).flatMap(a => seq(n).filter(c => c !== a).flatMap(c => seq(n).filter(b => b !== a && b !== c).map(b => [{ all: [a], not: [c], but: [b] }, 3.4]))),
    gang: n => seq(n).flatMap(a => pairs(n).filter(p => !p.includes(a)).map(p => [{ all: [a], both: p }, 3.2])),
    many: n => seq(n - 1).map(k => [{ many: k + 2 }, 1.8]),
    few: n => seq(n - 1).map(k => [{ few: k + 1 }, 2.4]).concat(seq(n - 1).map(k => [{ most: k + 1 }, 2.4]), [[{ even: false }, 2.6], [{ even: true }, 2.6]]),
    alone: n => seq(n).map(i => [{ only: i }, 2.4]).concat(pairs(n).map(p => [{ apart: p }, 2.6])),
    odd: n => { const o = []; for (let m = 1; m < 1 << n; m++) if (count(m) > 1) o.push([{ odd: bits(m) }, 2.2 + 0.3 * count(m)]); return o; },
    sum: (n, t) => seq(TR.sum(t.map(x => x.w))).filter(k => k > 1).map(k => [{ sum: k }, 1.6]).concat(seq(Math.max(...t.map(x => x.w)) + 1).filter(k => k > 1).map(k => [{ big: k }, 1.7])),
    just: (n, t) => seq(TR.sum(t.map(x => x.w))).filter(k => k > 0).map(k => [{ just: k }, 2.2]),
    like: () => [[{ like: 'c' }, 1.7], [{ like: 'k' }, 1.7]],
    twins: () => [[{ like: 'c' }, 2.2]],
    hue: (n, t) => [1, 2, 3, 4].filter(c => t.some(x => x.c === c)).map(c => [{ hue: c }, 1.5]),
    sort: (n, t) => [...new Set(t.map(x => x.k))].filter(k => t.filter(x => x.k === k).length > 1).map(k => [{ sort: k }, 1.5])
  };
  const OWN = ['sum', 'just', 'like', 'twins', 'hue', 'sort'], books = new Map();
  const table = (list, n, t) => list.map(([r, w]) => { const f = compile(r, t), o = new Uint8Array(1 << n); for (let T = 0; T < o.length; T++) o[T] = f(T) ? 1 : 0; return { r, w, o, m: Math.round(1e6 * Math.pow(3, -w)) }; });      // whole numbers, so that every device adds up the same
  /** All machines of these kinds for these things: [{ r, w, o: what it does for every set }]. Those that don't depend on the things are kept. */
  const lib = d => {
    const n = d.things.length, own = d.lib.filter(k => OWN.includes(k)), key = d.lib.join() + n;
    let l = books.get(key); if (!l) { l = table(d.lib.filter(k => !OWN.includes(k)).flatMap(k => KIND[k](n)), n, d.things); if (books.size > 60) books.clear(); books.set(key, l); }
    return own.length ? l.concat(table(own.flatMap(k => KIND[k](n, d.things)), n, d.things)) : l;
  };
  const sorted = new Map();
  /** All sets made of these things, small ones first. */
  const subsets = m => { let l = sorted.get(m); if (!l) { l = [m]; for (let u = m; u;) { u = (u - 1) & m; l.push(u); } l.sort((a, b) => count(a) - count(b) || a - b); sorted.set(m, l); } return l; };
  /** The smallest sets that light a machine that does `o`, without the stuck things. */
  const least = (d, o) => { const out = [], l = subsets(free(d)); let c = -1; for (let i = 0; i < l.length; i++) { if (c >= 0 && count(l[i]) > c) break; if (o(l[i] | d.stuck)) { out.push(l[i]); c = count(l[i]); } } return out; };
  /** What has to stay away when this set is on. */
  const spoil = (d, on, o) => set(bits(free(d) & ~on).filter(i => !o(on | 1 << i | d.stuck)));

  /* ---------- the tape ---------- */
  const tapeOf = (it, w) => D(it).shown.concat(w ? w.fed : []);
  const own = w => w.fed.length - (w.plus || []).length;
  const left = (it, w) => D(it).tests + (w.more || 0) - own(w);
  const track = (d, tape) => { const v = tape.map(T => lights(d, T)); return lib(d).filter(h => { for (let i = 0; i < tape.length; i++) if (h.o[tape[i]] !== v[i]) return false; return true; }); };
  /** How much of what is still possible this test is expected to remove: 0 to 0.5. */
  const worth = (alive, T) => { let a = 0, b = 0; for (let i = 0; i < alive.length; i++) { const h = alive[i]; if (h.o[T]) a += h.m; else b += h.m; } return a && b ? 2 * a * b / ((a + b) * (a + b)) : 0; };
  /** The machines somebody has in mind: the simplest that still fit, and those a little heavier. */
  const near = l => { let lo = 99; for (const h of l) if (h.w < lo) lo = h.w; return l.filter(h => h.w <= lo + 1.3); };
  /** Everything that can be tested and does not stand there yet. */
  const pool = (d, tape) => subsets(free(d)).map(m => m | d.stuck).filter(T => !tape.includes(T));
  /** Every test that can still be made with what it is worth: [[worth, set], …]. If the simplest machines all say the same, the heavier ones count, too. */
  const rate = (d, alive, tape) => { const p = pool(d, tape), c = near(alive), w = p.map(T => [worth(c, T), T]); return c.length === alive.length || w.some(x => x[0] > 1e-9) ? w : p.map(T => [worth(alive, T), T]); };
  /** The first test on the tape that this answer can't explain, or -1. */
  function against(d, a, tape) {
    if (a.on === null || a.on === undefined) return -1;
    const S = a.on | d.stuck, now = free(d) | d.stuck, stops = d.stop ? a.off || 0 : 0, seen = tape.includes(S) && lights(d, S);
    return tape.findIndex(T => {
      const r = lights(d, T); if (d.fact) return ((T & S) === S ? 1 : 0) !== r;          // the question says how many it takes: every test has to agree
      if ((T & d.stuck) !== d.stuck || T & ~now) return false;                          // from before something was stuck or lost
      if (r && count(T) < count(S)) return true;                                        // something smaller lights it, too
      if ((T & S) !== S) return false;
      if (d.stop) return T & stops ? !!r : !r;                                          // lit although something that should stop it is on it, or dark although nothing is
      return !r && !seen;                                                               // it was on it, and it stayed dark
    });
  }

  /* ---------- names ---------- */
  const HUE = ['', 'blue', 'orange', 'green', 'purple'];
  const nm = (d, i) => (d.hue ? HUE[d.things[i].c] + ' ' : '') + d.things[i].k;
  const and = l => l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' and ' + l[l.length - 1];
  const the = (d, m) => and(bits(m).map(i => 'the ' + nm(d, i)));
  const big = s => s ? s[0].toUpperCase() + s.slice(1) : s, small = s => s ? s[0].toLowerCase() + s.slice(1) : s;
  /** A set in a sentence: "The duck and the sock", from three on "Duck, sock and egg", where that gets long "These four", for nothing "Nothing on it". */
  const say = (d, m) => { if (!m) return 'Nothing on it'; const n = count(m), s = big(n < 2 || (n < 3 && !d.hue) ? the(d, m) : and(bits(m).map(i => nm(d, i)))); return s.length > 30 && n > 2 ? 'These ' + ['three', 'four', 'five', 'six', 'seven', 'eight'][n - 3] : s; };

  /* ---------- pictures ---------- */
  const F = 'class="spark-f"', P = 'class="spark-p"', K = 'class="spark-k"', N = 'class="spark-n"';
  const THING = {
    duck: `<path ${F} d="M2.800 12c2.300 1.700 4.400 1.300 6.200.6 1.700-.7 3-.9 4.600-.5 4 1 6.900 2.500 6.900 5 0 2.900-3.400 4.400-8.700 4.400C6 21.500 2.300 18 2.800 12Z"/><circle ${F} cx="14.600" cy="7.600" r="4.700"/><path ${P} d="M18.700 6.300l4.300 1.500-4.400 2Z"/><circle ${K} cx="15.700" cy="6.500" r=".8"/><path ${N} d="M7.500 16.300c2 1.500 4.700 1.500 6.500 0"/>`,
    sock: `<path ${F} d="M7.500 2.500h8.500V12c0 1 .5 1.700 1.300 2.300l2 1.500c2.900 2.200.8 6-2.700 5.500-2.600-.4-6.400-2.700-8-4.800-.8-1-1.100-2-1.100-3.200Z"/><path ${P} d="M7.500 2.500H16v3.700H7.500Z"/><path ${N} d="M7.500 9.800H16"/>`,
    cactus: `<path class="spark-o" d="M12 17V6.500M12 13.500H9.500a3 3 0 0 1-3-3V8.500M12 11.500h2.500a3 3 0 0 0 3-3V7"/><path class="spark-w" d="M12 17V6.500M12 13.500H9.500a3 3 0 0 1-3-3V8.500M12 11.500h2.500a3 3 0 0 0 3-3V7"/><path ${P} d="M6.500 16.500h11l-1.300 5.500H7.800Z"/>`,
    egg: `<path ${F} d="M12 2.500c4 0 7.200 6.300 7.200 11.400a7.200 7.600 0 0 1-14.400 0C4.800 8.800 8 2.500 12 2.500Z"/><path ${N} d="M5 12.200l3.300 2.300 3.700-2.500 3.700 2.500 3.300-2.300"/>`,
    bell: `<circle ${K} cx="12" cy="19.700" r="2.300"/><path ${F} d="M12 3.500c4.300 0 6.300 3 6.300 7 0 4 .9 5.600 2.900 7.300H2.800c2-1.700 2.900-3.300 2.900-7.300 0-4 2-7 6.300-7Z"/><path ${N} d="M12 1.500v2M5 14.500h14"/>`,
    cup: `<path ${N} d="M16 9h2.200a3.200 3.200 0 0 1 0 6.600H16"/><path ${F} d="M3.500 6.500h13v10a4.500 4.500 0 0 1-4.500 4.500H8a4.500 4.500 0 0 1-4.500-4.500Z"/><path ${P} d="M3.500 6.500h13v3h-13Z"/>`,
    fish: `<path ${F} d="M2 13.200c3-5.700 9.600-7 13.800-2l6-4v12.300l-6-4c-4.200 5-10.800 3.500-13.800-2.300Z"/><circle ${K} cx="6.700" cy="12" r="1"/><path ${N} d="M10.500 10c1.300 2 1.300 4.500 0 6.500"/>`,
    boot: `<path ${F} d="M6.500 2.500h7.500v9.300l5.600 2.400c1.700.8 2.400 2.300 2.400 4.300v2.800H6.500Z"/><path ${P} d="M6.500 18.300h15.400v3H6.500Z"/><path ${N} d="M6.500 6h7.500"/>`,
    banana: `<path ${F} d="M4 3.500l2.700-.8c.3 8 5 12.500 14 13l.8 2.700C10.500 23.500 2 15 4 3.500Z"/><path ${N} d="M7.500 13c2.300 3.500 5.700 5 9.500 5.300"/>`,
    hat: `<path ${F} d="M6.500 5h11v12h-11Z"/><path ${P} d="M6.500 12.500h11V17h-11Z"/><path ${F} d="M2 17h20v3.500H2Z"/>`,
    ball: `<circle ${F} cx="12" cy="12" r="9.300"/><path ${P} d="M12 2.700c4.700 5 4.700 13.600 0 18.600-4.700-5-4.700-13.600 0-18.600Z"/>`,
    star: `<path ${F} d="M12 1.800l3 6.800 7.300.7-5.500 4.900 1.600 7.300L12 17.700l-6.400 3.800 1.600-7.300L1.700 9.300 9 8.600Z"/>`,
    apple: `<path ${F} d="M12 8.200c2.700-2.300 8-1.300 8 5 0 5-3.300 8.500-5.700 8.500-1 0-1.300-.5-2.300-.5s-1.300.5-2.300.5C7.300 21.700 4 18.200 4 13.200c0-6.300 5.300-7.300 8-5Z"/><path ${N} d="M12 8.200c0-2.400.5-4.200 2.300-5.700"/><path ${P} d="M14 5.500c1.500-2 3.500-2.500 5.500-2-1 2-3 3-5.500 2Z"/>`,
    leaf: `<path ${F} d="M4.500 19.500C2.500 9.500 9.500 3 21 3c0 11.500-6.500 18.500-16.500 16.500Z"/><path ${N} d="M2.500 21.500 14.500 9.500M9.300 14.700V9.500M9.300 14.700h5.200"/>`
  };
  /* Where the colour counts it has a sign as well: dot, cross, diamond, bar, in the paper of the page. */
  const SIGN = ['', '<circle r="2.300"/>', '<path d="M-3.100-1h2.100v-2.100h2V-1h2.100v2H1v2.100h-2V1h-2.100Z"/>', '<path d="M0-3.300 3.300 0 0 3.300-3.300 0Z"/>', '<path d="M-3.200-1.200h6.400v2.400h-6.400Z"/>'];
  const SPOT = { duck: [9, 17], sock: [12, 12.500], egg: [12, 16.500], cup: [10, 14.500], fish: [13.500, 13.200], boot: [11, 13], hat: [12, 9], ball: [5.500, 12], star: [12, 12], apple: [11.500, 14], bell: [12, 10], leaf: [15, 9] };
  const inner = (d, t) => THING[t.k] + (d.hue ? `<g class="spark-sign" transform="translate(${SPOT[t.k] || [12, 12]})">${SIGN[t.c]}</g>` : '');
  const icon = (d, i, cls) => { const t = d.things[i]; return `<svg viewBox="0 0 24 24" class="spark-i spark-c${t.c} ${cls || ''}" aria-hidden="true">${inner(d, t)}</svg>`; };
  const tag = (w, x, y, r) => `<g class="spark-tag" transform="translate(${f1(x)} ${f1(y)})"><circle r="${r}"/><text y="${f1(r * 0.42)}" text-anchor="middle" font-size="${f1(r * 1.35)}" font-weight="800">${w}</text></g>`;

  const EYES = (x, y, r) => `<circle class="spark-eye" cx="${x}" cy="${y}" r="${r}"/>`;
  /* Several faces for each answer; the set on its back decides which, so the same test always gets the same face. */
  const FACE = {
    wait: [EYES(-6, -2, 2.8) + EYES(13, -2, 2.8) + '<path d="M-1 10h9"/>'],
    dark: ['<path d="M-15-2q5 5 10 0M5-2q5 5 10 0M-4 11h8"/>', '<path d="M-15-1h10M5-1h10M-5 12q5-4 10 0"/>', '<path d="M-15-2q5 5 10 0M5-4h10M-3 11h7"/>' + EYES(10, -1, 2.2)],
    lit: [EYES(-10, -3, 3.4) + EYES(10, -3, 3.4) + '<path class="spark-grin" d="M-10 7q10 13 20 0Z"/>', '<path d="M-15-1q5-8 10 0M5-1q5-8 10 0"/><path class="spark-grin" d="M-11 6q11 15 22 0Z"/>', EYES(-10, -5, 3.8) + EYES(10, -5, 3.8) + '<path class="spark-grin" d="M-5 11a5 6 0 0 1 10 0a5 6 0 0 1-10 0Z"/>']
  };
  const HEAD = [
    '<circle class="spark-glass" r="30"/><path class="spark-thin" d="M-21-9a23 23 0 0 1 11-11"/>',
    '<path class="spark-wire" d="M-14-24q14-16 28 0"/><rect class="spark-glass" x="-29" y="-24" width="58" height="54" rx="9"/><path class="spark-wire" d="M-29-14h58M-29 22h58"/>',
    '<path class="spark-wire" d="M0-30v-5"/><circle class="spark-full" cy="-36" r="2.600"/><path class="spark-glass" d="M-29 30V0a29 30 0 0 1 58 0v30Z"/>',
    '<path class="spark-glass" d="M-13 30v-4c0-6-17-10-17-27a30 30 0 0 1 60 0c0 17-17 21-17 27v4Z"/><path class="spark-wire" d="M-13 25h26"/>'
  ];
  /** The machine: a lamp with a face and a long back, on which the things stand. o: { on: set, mood: 'wait' | 'dark' | 'lit', go: true = it has just been tried, past: true = nothing was stuck then, H } */
  function draw(d, o) {
    const H = o.H || 120, w = 336, [hd, bk, ft, tint] = d.look, n = d.things.length, feet = 9, bh = TR.clamp(H * 0.23, 15, 28), py = H - feet - bh, base = py + bh;
    const R = TR.clamp((H - feet - 13) / 2, 20, 43), cx = R + 13, cy = base - R + 1, s = [], lit = o.mood === 'lit', fx = [cx + R * 0.7, 158, 236, 312];
    s.push('<g class="spark-ink">' + fx.map(x => ft === 0 ? `<path d="M${f1(x)} ${f1(base)}v${feet - 2}h7"/>` : ft === 1 ? `<circle cx="${f1(x)}" cy="${f1(base + 2)}" r="6.300" class="spark-paper"/>` : ft === 2 ? `<path class="spark-paper" d="M${f1(x - 4)} ${f1(base)}v4c0 1 0 3.500 2 3.500h9c0-3-3-3.500-5-4v-3.500Z"/>` : `<path d="M${f1(x)} ${f1(base)}l-3 ${feet - 2}M${f1(x + 5)} ${f1(base)}l3 ${feet - 2}"/>`).join('') + '</g>');
    const line = `M${f1(cx)} ${f1(py)}H${w - 14}q8 0 8 ${f1(bh / 2)}t-8 ${f1(bh / 2)}H${f1(cx)}Z`, bx = cx + R + 12;
    s.push(`<g class="spark-ink"><path class="spark-paper" d="${line}"/><path class="spark-skin" d="${line}"/>`
      + (bk === 0 ? `<path class="spark-thin" d="M${f1(bx - 4)} ${f1(py + bh * 0.6)}H${w - 16}"/>` : bk === 1 ? seq(9).map(i => `<path class="spark-thin" d="M${f1(bx + 4 + i * (w - 30 - bx) / 8.500)} ${f1(py + bh * 0.25)}v${f1(bh * 0.5)}"/>`).join('') : bk === 2 ? seq(7).map(i => `<circle class="spark-full" cx="${f1(bx + 4 + i * (w - 30 - bx) / 6.500)}" cy="${f1(py + bh / 2)}" r="1.700"/>`).join('') : `<path class="spark-thin" d="M${f1(bx)} ${f1(py + bh * 0.55)}q8-6 16 0${'t16 0'.repeat(Math.floor((w - 24 - bx) / 16) - 1)}"/>`)
      + `<path class="spark-tail" d="M${w - 7} ${f1(py + bh * 0.5)}q9-2 5-${f1(bh * 0.6)}"/></g>`);
    const x0 = cx + R + 8, xw = (w - 14 - x0) / n, size = Math.min(xw * 1.02, py - 4, 42);
    d.things.forEach((t, i) => {
      const x = x0 + xw * (i + 0.5), on = o.on >> i & 1, y = py - size * (t.k === 'hat' || t.k === 'fish' ? 0.86 : 0.93);
      if (!on) { if (!(d.gone >> i & 1)) s.push(`<path class="spark-slot" d="M${f1(x - 4)} ${f1(py - 2.500)}h8"/>`); return; }
      const stuck = d.stuck >> i & 1 && !o.past;
      s.push(`<g data-k="on${i}" class="spark-on"><g class="spark-hop" style="--i:${i}"><svg x="${f1(x - size / 2)}" y="${f1(y)}" width="${f1(size)}" height="${f1(size)}" viewBox="0 0 24 24" class="spark-i spark-c${t.c}">${inner(d, t)}</svg>${t.w ? tag(t.w, x + size * 0.36, py - size * 0.24, Math.max(6.500, size * 0.24)) : ''}</g>`
        + (stuck ? `<path class="spark-clamp" d="M${f1(x - size * 0.5)} ${f1(py - 1)}h${f1(size)}"/><circle class="spark-screw" cx="${f1(x - size * 0.38)}" cy="${f1(py - 1)}" r="1.500"/><circle class="spark-screw" cx="${f1(x + size * 0.38)}" cy="${f1(py - 1)}" r="1.500"/>` : '') + '</g>');
    });
    if (lit) s.push(`<g class="spark-rays">${[-165, -137, -109, -81, -53, -25, 165].map(a => { const c = Math.cos(a * Math.PI / 180), q = Math.sin(a * Math.PI / 180), k = d.look[0] === 1 ? 1.12 : 1; return `<path d="M${f1(cx + c * (R + 5) * k)} ${f1(cy + q * (R + 5) * k)}L${f1(cx + c * (R + 11) * k)} ${f1(cy + q * (R + 11) * k)}"/>`; }).join('')}</g>`);
    s.push(`<g transform="translate(${f1(cx)} ${f1(cy)}) scale(${(R / 30).toFixed(2)})"><g class="spark-head${lit ? ' spark-lit' : ''}">${HEAD[hd]}<g class="spark-face">${FACE[o.mood][(count(o.on) * 2 + hd) % FACE[o.mood].length]}</g></g></g>`);
    return `<svg class="spark-m spark-${o.mood}${o.go ? ' spark-go' : ''}" viewBox="0 0 ${w} ${f1(H)}" preserveAspectRatio="xMidYMax meet" style="--mc:var(--c${tint})" aria-hidden="true">${s.join('')}</svg>`;
  }
  const bulb = (on, cls) => `<svg viewBox="0 0 34 30" class="spark-bulb ${cls || ''}">${W.bulb(17, 18, 8.5, on)}</svg>`;

  /* ---------- the plate ---------- */
  const TICK = '<svg viewBox="0 0 24 24" class="spark-tick" aria-hidden="true"><path d="m5 13 5 5L19 7"/></svg>', CROSS = '<svg viewBox="0 0 24 24" class="spark-cross" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';
  /** One test on the tape. hit: things to point at, mark: 'ok' | 'no' | null */
  const column = (d, T, hit, mark) => d.things.map((t, i) => `<i class="spark-cell${hit >> i & 1 ? ' spark-hit' : ''}">${T >> i & 1 ? t.w ? `<b class="spark-w1 spark-c${t.c}">${t.w}</b>` : icon(d, i) : '<u></u>'}</i>`).join('') + `<i class="spark-out">${bulb(lights(d, T))}${mark === 'ok' ? TICK : mark === 'no' ? CROSS : ''}</i>`;
  const blank = d => d.things.map(() => '<i class="spark-cell"></i>').join('') + '<i class="spark-out"></i>';
  const labels = (d, long) => d.things.map((t, i) => `<i class="spark-cell${d.gone >> i & 1 ? ' spark-gone' : ''}${d.stuck >> i & 1 ? ' spark-held' : ''}">${icon(d, i)}${t.w ? `<b>${t.w}</b>` : long ? `<em>${t.k}</em>` : ''}</i>`).join('') + `<i class="spark-out">${long ? '<em>lamp</em>' : ''}</i>`;
  const caps = { test: (d, l, any) => l < 1 ? 'No tests left. Tap Answer.' : any ? `<b>${l}</b> ${l === 1 ? 'test' : 'tests'} left.` : `You have <b>${l}</b> ${l === 1 ? 'test' : 'tests'}.`, ask: d => d.tests ? 'Now your answer. As few as possible.' : d.stuck ? 'Not switched on yet. All you need is here.' : 'No tests this time. All you need is here.' };      // the waiting face isn’t the dark one: nobody has tried what is stuck on it now
  const cap = (html, cls) => `<span class="${cls || ''}">${html}</span>`;
  /** How big everything is: the tape first, the machine gets the rest. */
  function layout(d, cols, box) {
    const n = d.things.length, w = Math.min(box.w, 500), name = 34 + 7.4 * Math.max(...d.things.map(t => t.k.length)), long = w - name - 4 >= cols * 28, lab = d.things[0].w ? 46 : long ? Math.ceil(name) : 28, tall = box.h > 330, cw = TR.clamp((w - lab - 4) / cols, 20, tall ? 48 : 40), least = tall ? 112 : 78;
    const ch = TR.clamp((box.h - 24 - least) / (n + 1.25), 14, tall ? 30 : 24), lamp = Math.max(22, ch * 1.2), tape = n * ch + lamp + 6, room = box.h - 24 - tape, H = TR.clamp(room / (w / 336), 76, 128);
    return { long, w: Math.floor(w), cw: Math.floor(cw), ch: f1(ch), lamp: f1(lamp), lab, H, h: Math.floor(Math.max(tape + 24 + 66, Math.min(box.h, tape + 24 + H * w / 336 + 2))) };      // in a box that is too small it gets taller, the preview scales it down
  }
  function plate(it, w, box) {
    const d = D(it), tape = tapeOf(it, w), n = d.shown.length, l = left(it, w), cols = tape.length + Math.max(1, l), L = layout(d, cols, box), ask = w.mode === 'ask', last = w.fresh ? tape[tape.length - 1] : null;
    const pic = ask ? draw(d, { on: (w.a || 0) | d.stuck, mood: w.won ? 'lit' : 'wait', H: L.H }) : draw(d, { on: w.x | d.stuck, mood: last === null ? 'wait' : lights(d, last) ? 'lit' : 'dark', go: last !== null, H: L.H });
    const col = (k, cls, html) => `<div class="spark-col ${cls}" data-at="${k}" data-k="${k}">${html}</div>`;
    return `<div class="spark" style="width:${L.w}px;height:${L.h}px;--cw:${L.cw}px;--ch:${L.ch}px;--lamp-h:${L.lamp}px;--lab:${L.lab}px"><div class="spark-top" data-at="m">${pic}</div><div class="spark-cap" data-at="cap">${cap(w.won ? 'It lights.' : ask ? w.a === null && !w.b ? caps.ask(d) : 'Check runs it.' : caps.test(d, l, own(w)))}</div>`
      + `<div class="spark-tape"><div class="spark-lab">${labels(d, L.long)}</div>${tape.map((T, i) => col('t' + i, (i >= n ? 'spark-own' : '') + ((w.plus || []).includes(i - n) ? ' spark-plus' : '') + (last !== null && i === tape.length - 1 ? ' spark-new' : ''), column(d, T, w.won ? w.a | d.away : 0, null))).join('')}${seq(Math.max(1, l)).map(i => col(i ? 'b' + i : 'more', 'spark-blank' + (i < l && !ask ? '' : ' spark-dim'), blank(d))).join('')}</div></div>`;
  }

  /* ---------- the lower part ---------- */
  const key = (id, html, on, off, cls, label) => `<button class="key ${cls || ''}${on ? ' on' : ''}" data-do="${id}"${off ? ' disabled' : ''}${label ? ` aria-label="${TR.esc(label)}"` : ''}${on === undefined ? '' : ` aria-pressed="${on ? 'true' : 'false'}"`}>${html}</button>`;
  const rowsOf = d => d.things.length > 6 ? 2 : 1;
  function keysFor(d, id, on, off, dead, names) {
    return d.things.map((t, i) => {
      const stuck = d.stuck >> i & 1, gone = d.gone >> i & 1, face = icon(d, i) + (names ? `<span>${t.w ? '<b>' + t.w + '</b>' : t.k}</span>` : t.w ? `<b class="spark-wt">${t.w}</b>` : '');
      if (stuck || gone) return `<span class="spark-hole${stuck ? ' spark-tied' : ''}" aria-label="${TR.esc(nm(d, i))}, ${stuck ? 'stuck on it' : 'lost'}">${icon(d, i)}${names ? `<span>${stuck ? 'stuck' : 'lost'}</span>` : ''}</span>`;
      return key(id + i, face, !!(on >> i & 1), dead, 'spark-key' + (off ? ' spark-away' : ''), nm(d, i) + (t.w ? ', weight ' + t.w : ''));
    }).join('');
  }
  function tools(it, w) {
    const d = D(it), l = left(it, w), n = d.things.length, two = rowsOf(d) > 1;
    if (w.mode === 'test') {
      const T = w.x | d.stuck, there = tapeOf(it, w).includes(T), can = l > 0 && !there;
      const hint = l < 1 ? '' : there ? 'That stands on the tape already.' : !w.x ? d.stuck ? 'Tap things to add them.' : 'Tap things to put them on.' : '';
      return `<div class="spark-pad${two ? ' spark-two' : ''}${d.stop ? ' spark-high' : ''}" style="--n:${two ? 4 : n}">${keysFor(d, 'x', w.x, false, l < 1, true)}</div>`
        + `<div class="spark-foot">${key('clear', 'Clear', undefined, !w.x || l < 1, 'spark-quiet', 'take everything off')}<span class="spark-hint">${hint}</span><button class="key spark-try${w.x ? '' : ' spark-bare'}" data-do="try"${can ? '' : ' disabled'}>${w.x ? 'Try' : d.stuck ? 'Try as it is' : 'Try empty'}</button></div>`;
    }
    const back = `<button class="key spark-quiet spark-back" data-do="back"${l > 0 ? '' : ' disabled'}>${l > 0 ? 'Test more' : 'No tests left'}</button>`, none = key('none', d.stuck ? 'Nothing more needed' : 'Nothing needed', w.a === 0, false, 'spark-none', d.stuck ? 'nothing more is needed' : 'nothing is needed');
    const rows = d.stop ? `<div class="spark-pad spark-rows" style="--n:${n}"><span class="spark-side">lights it</span>${keysFor(d, 'x', w.a || 0, false, false, false)}<span class="spark-side">stays away</span>${keysFor(d, 'o', w.b, true, false, false)}</div>` : `<div class="spark-pad${two ? ' spark-two' : ''}" style="--n:${two ? 4 : n}">${keysFor(d, 'x', w.a || 0, false, false, true)}</div>`;
    return rows + `<div class="spark-foot">${none}<span class="spark-hint"></span>${d.tests || w.more ? back : ''}</div>`;
  }

  /* ---------- taps ---------- */
  const put = (w, o) => { const n = Object.assign({}, w, o); delete n.fresh; delete n.fixed; return n; };
  const start = it => ({ mode: D(it).tests ? 'test' : 'ask', x: 0, fed: [], a: null, b: 0 });
  function tap(it, w, id) {
    const d = D(it), i = +id.slice(1), bit = 1 << i, thing = /^[xo]\d$/.test(id) && free(d) & bit;
    if (w.mode === 'test') {
      if (id === 'main') return put(w, { mode: 'ask', x: 0 });
      if (left(it, w) < 1) return w;
      if (thing && id[0] === 'x') return put(w, { x: w.x ^ bit });
      if (id === 'clear') return w.x ? put(w, { x: 0 }) : w;
      if (id === 'try' && !tapeOf(it, w).includes(w.x | d.stuck)) return Object.assign(put(w, { fed: w.fed.concat([w.x | d.stuck]) }), { fresh: true, fixed: true });
      return w;
    }
    if (id === 'back') return left(it, w) > 0 ? put(w, { mode: 'test', x: 0 }) : w;
    if (id === 'none') return w.a === 0 ? put(w, { a: null }) : put(w, { a: 0 });
    if (thing && id[0] === 'x') { const a = (w.a || 0) ^ bit; return put(w, { a: a || null, b: w.b & ~bit }); }
    if (thing && d.stop) { const a = (w.a || 0) & ~bit; return put(w, { b: w.b ^ bit, a: w.a === 0 ? 0 : a || null }); }
    return w;
  }
  function main(it, w) {
    const d = D(it);
    if (w.mode === 'test') return { label: 'Answer', ready: tapeOf(it, w).length > 0, final: false, why: 'Try something first.' };
    return { label: 'Check', ready: w.a !== null && (!d.stop || w.b > 0), final: true, why: w.a !== null && (!d.stop || w.b > 0) ? undefined : w.a === null ? d.stuck ? 'Say what lights it, or “Nothing more needed”.' : 'Say what lights it, or “Nothing needed”.' : 'Say what must stay away, too.' };
  }
  function keys(it, w) {
    const d = D(it), m = {}; d.things.forEach((_, i) => { m[i + 1] = 'x' + i; });
    if (w.mode === 'test') { m['+'] = 'try'; m['0'] = 'clear'; return m; }
    m['0'] = 'none'; m.t = 'back'; if (d.stop) 'asdfgh'.split('').forEach((k, i) => { m[k] = 'o' + i; }); return m;
  }
  const value = (it, w) => ({ on: w.a, off: w.b });
  const fill = (it, a) => ({ mode: 'ask', x: 0, fed: D(it).good.slice(), a: a.on, b: a.off || 0 });
  const judge = (it, a) => ({ right: a.on !== null && D(it).wins.includes(a.on) && (!D(it).stop || a.off === D(it).away) });

  /* ---------- the run ---------- */
  const shot = (d, T, o) => draw(d, Object.assign({ on: T, mood: lights(d, T) ? 'lit' : 'dark', go: true, H: 112 }, o));
  /** Puts this set on the machine: the picture, the line below it, and its place on the tape. */
  function play(it, w, T, text, ok, t, hit) {
    const d = D(it), i = tapeOf(it, w).indexOf(T), s = [{ at: 'm', show: shot(d, T), ok, t }, { at: 'cap', show: cap(text, 'spark-real'), ok, t }];
    if (i >= 0 || !ok) s.push({ at: i >= 0 ? 't' + i : 'more', show: column(d, T, hit || 0, ok ? 'ok' : 'no'), ok, t });
    return s;
  }
  /** What is wrong with an answer: S the set that runs, T the test that shows it, few: it lights, but that is not all (no test is named), say. Null if it is right. */
  function wrong(d, a) {
    const S = a.on | d.stuck, o = m => lights(d, m);
    if (!o(S)) return { S, T: S, say: !a.on && d.stuck ? 'As it is, it stays dark.' : `${say(d, a.on)}: it stays dark.` };
    if (!d.wins.includes(a.on)) {
return { S, few: true, say: 'It lights. But fewer things do it, too.' };                 // which ones it does not say: there is one more test
    }
    if (!d.stop) return null;
    const off = a.off || 0, idle = bits(off & ~d.away), miss = bits(d.away & ~off);
    if (idle.length) return { S, T: S | 1 << idle[0], say: `It lights. Add the ${nm(d, idle[0])}, and it still lights.` };
    if (miss.length) return { S, few: true, say: 'It lights. But something else puts it out, too.' };
    return null;
  }
  /** The proof: this set lights it, without any one of its things it stays dark, and only what must stay away puts it out. */
  function proof(it, w, on, end) {
    const d = D(it), S = on | d.stuck, hit = on | d.away, tape = tapeOf(it, w), s = tape.map((T, i) => ({ at: 't' + i, show: column(d, T, hit, null), ok: true, t: 'p' })).concat(play(it, w, S, on ? say(d, on) + '.' : d.stuck ? 'Nothing more.' : 'Nothing on it.', true, 'p', hit));
    for (const i of bits(on)) s.push(...play(it, w, S & ~(1 << i), `Without the ${nm(d, i)}.`, true, 'w' + i, hit));
    if (d.stop) { const rest = (free(d) | d.stuck) & ~d.away; if (rest !== S && lights(d, rest)) s.push(...play(it, w, rest, 'All this may be on it.', true, 'r', hit)); s.push(...play(it, w, S | d.away, `With ${the(d, d.away)}.`, true, 'o', hit)); }
    if (on || d.stop) s.push({ at: 'm', show: shot(d, S), ok: true, t: 'z' });
    s.push({ at: 'cap', show: cap(end, 'spark-real'), ok: true, t: 'z' });
    return s;
  }
  function run(it, a, w) {
    const d = D(it), bad = wrong(d, a);
    if (!bad) return { end: 'right', say: d.win, steps: proof(it, w, a.on, 'It lights.'), work: put(w, { won: true }) };
    const tape = tapeOf(it, w), text = T => T & ~d.stuck ? say(d, T & ~d.stuck) + '.' : d.stuck ? 'As it is.' : 'Nothing on it.', first = play(it, w, bad.S, text(bad.S), bad.few || bad.S !== bad.T, 'a');
    const steps = bad.few ? first.concat([{ at: 'cap', show: cap(bad.say.replace('It lights. ', ''), 'spark-real'), ok: false, t: 'b' }]) : bad.S === bad.T ? first : first.concat(play(it, w, bad.T, text(bad.T), false, 'b'));
    const add = [bad.few ? bad.S : bad.T].filter(T => !tape.includes(T)), fed = w.fed.concat(add);
    return { end: 'breaks', say: bad.say, steps, work: put(w, { mode: 'test', x: 0, fed, plus: (w.plus || []).concat(add.map((_, i) => w.fed.length + i)), more: (w.more || 0) + 1 }) };
  }
  function tell(it) {
    const d = D(it), w = fill(it, it.answer), on = it.answer.on, tape = tapeOf(it, w), hit = on | d.away, steps = [];
    tape.forEach((T, i) => steps.push({ at: 'm', show: shot(d, T, { past: true }), ok: true, t: 't' + i }, { at: 'cap', show: cap((T ? say(d, T) : 'Nothing on it') + '.'), ok: true, t: 't' + i }, { at: 't' + i, show: column(d, T, hit, null), ok: true, t: 't' + i }));
    return { say: d.why, steps: steps.concat(proof(it, w, on, 'It lights.')), work: put(w, { won: true }) };
  }
  /** The first test this answer can't explain: with work the player's own tape, without it the given tests and those that settle it. */
  function refuted(it, a, w) { if (judge(it, a).right) return null; const i = against(D(it), a, tapeOf(it, w || fill(it, a))); return i < 0 ? null : { at: 't' + i }; }
  /** For the log: how good each test of the player was, against the best one there was. */
  function tests(it, w) {
    const d = D(it); let tape = d.shown.slice(), alive = track(d, tape); const out = [];
    w.fed.forEach((T, i) => {
      if (!(w.plus || []).includes(i)) { const w = rate(d, alive, tape), best = Math.max(0, ...w.map(x => x[0])), mine = w.find(x => x[1] === T); out.push(best > 1e-9 && mine ? +(mine[0] / best).toFixed(2) : 0); }
      const r = lights(d, T); tape = tape.concat([T]); alive = alive.filter(h => h.o[T] === r);
    });
    return out;
  }

  /* ---------- words, small picture ---------- */
  function words(it, w) {
    const d = D(it), one = T => (T ? the(d, T) : 'nothing on it') + ': ' + (lights(d, T) ? 'it lights' : 'it stays dark');
    return `A machine with a lamp. ${d.things.length} things: ${and(d.things.map((t, i) => nm(d, i) + (t.w ? ' with a ' + t.w : '')))}.${d.stuck ? ` Stuck on it: ${the(d, d.stuck)}.` : ''}${d.gone ? ` Lost: ${the(d, d.gone)}.` : ''} So far: ${tapeOf(it, w).map(one).join('; ') || 'nothing tried'}. `
      + (w.mode === 'test' ? `${left(it, w)} ${left(it, w) === 1 ? 'test' : 'tests'} left. On it now: ${w.x ? the(d, w.x) : 'nothing'}.` : `Your answer: ${w.a === null ? 'nothing said yet' : w.a ? the(d, w.a) : 'nothing is needed'}${w.b ? '; must stay away: ' + the(d, w.b) : ''}.`);
  }
  /** On the card at the end of a round: the given tests go over the machine once. */
  const demo = it => { const d = D(it); return d.shown.length ? [{ at: 'm', show: draw(d, { on: 0, mood: 'wait', past: true }), ok: true, t: 0 }].concat(d.shown.slice(0, 4).map((T, i) => ({ at: 'm', show: draw(d, { on: T, mood: lights(d, T) ? 'lit' : 'dark', go: true, past: true }), ok: true, t: i + 1 }))) : []; };
  function thumb(it, box) { const d = D(it); return draw(d, { on: it.answer.on | d.stuck, mood: 'lit', H: 150 }).replace('<svg ', `<svg width="${box.w}" height="${box.h}" `); }
  /** States the fit test should look at: a full tape with everything on, the answer with every key pressed, the longest tape after a miss. */
  function looks(it) {
    const d = D(it), rest = pool(d, d.shown), fed = d.tests ? rest.slice(0, d.tests) : [], m = { mode: 'test', x: free(d), fed: fed.slice(0, -1), a: null, b: 0 }, l = [];
    if (d.tests) l.push(m, Object.assign({}, m, { x: 0, fed }), Object.assign({}, m, { fed, x: 0, fresh: true }));
    l.push({ mode: 'ask', x: 0, fed, a: free(d) & ~d.away, b: d.stop ? d.away : 0 }, { mode: 'test', x: free(d), fed: rest.slice(0, d.tests + 1), plus: [d.tests], more: 1, a: null, b: 0 });
    return l;
  }

  TR.place({
    id: 'spark', name: 'What lights it?', version: 1,
    how: 'Tap things to put them on the machine, then tap “Try”. The same things always give the same answer. When you know the fewest things that light it, tap “Answer”, tap those things, then “Check”.',
    levels: ['One thing lights it', 'It takes two', 'Something stops it', 'Which, or how much?', 'The usual one is lost', 'Out, and on again'],
    ideas: [], script: {}, controls: () => null,
    start, plate, tools, tap, main, value, fill, judge, keys, run, tell, refuted, tests, looks, words, demo, thumb,
    toolsHeight: it => rowsOf(D(it)) > 1 || D(it).stop ? 148 : 118,
    why: it => D(it).why,
    same: (it, a, b) => TR.same(a, b) || (!D(it).stop && D(it).wins.includes(a.on) && D(it).wins.includes(b.on)),
    /* for the ideas and the tests */
    S: { bits, count, set, all, free, lights, compile, lib, KIND, track, near, worth, rate, pool, least, spoil, against, tapeOf, left, nm, the, and, big, say, THING, wrong, subsets, weigh }
  });
})();
