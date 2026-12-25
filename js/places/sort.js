/* In or out. Some cards are in, some are out; one rule about what is on a card, and how the figures on it stand to each other, decides.
   A card is a row of figures of the world Figures: [[shape, fill, size, count] …], two to five of them.
   Two ways to answer. Up to height 6 four new cards get a side. From height 7 on the player builds a card that goes in (one figure on it is fixed, `lock`),
   then changes one thing on a copy of it so that this one stays out. One judgement at the end.

   data: { rule, ins, outs: the cards on the board, n: figures on the longest card, most: the highest count of a figure, door: the lazy rule behind the wrong door,
           two: true if every card is two couples side by side (four figures, with a gap in the middle)
           news: the new cards · or · lock: the fixed place, card: what stands on the player's card at the start,
           right: what is said after the right answer, why }
   answer: [1, 0, 0, 1], a side for each new card (1 = in) · or · [the card that goes in, the card that stays out]
   work:   { side: [null | 0 | 1 …], at: the card whose turn it is } · or · { a: my card, b: null | { i, f, v } the one change, step: 1 | 2, at: the figure being changed }; done, told: the plate shows the rule */
(function () {
  'use strict';
  const TR = globalThis.TR, W = TR.worlds.figures, T = W.table, cap = W.cap;

  /* ---------- rules over a row ----------
     A rule is a list [kind, …]. f, g: 0 shape, 1 fill, 2 size, 3 count; v, u: values; k, l: 'first' | 'last' | 'mid'; d: 1 or -1.
     w: how soon somebody thinks of it (light ones first) · fits · tell(n): small first letter, n = figures on the longest card · on: the figures it looks at (all, if left out)
     odd: true for rules nobody holds by accident; they weed out puzzles but never speak for a player */
  const NUM = W.num, SPOT = { first: () => 0, last: c => c.length - 1, mid: c => c.length > 2 && c.length % 2 ? c.length >> 1 : -1 };
  const col = (c, f) => c.map(p => p[f]), kindsIn = l => new Set(l).size, num = (c, f, v) => { let n = 0; for (const p of c) if (p[f] === v) n++; return n; };
  const shares = (a, b) => (a[0] === b[0]) + (a[1] === b[1]) + (a[2] === b[2]), at = (c, k) => c[SPOT[k](c)];
  const where = (c, fn) => { const l = []; c.forEach((p, i) => { if (fn(p, i)) l.push(i); }); return l; };
  /** The place of the one biggest (d = 1) or smallest (d = -1), -1 if there are two of them. */
  const top = (c, f, d) => { let k = 0; for (let i = 1; i < c.length; i++) if ((c[i][f] - c[k][f]) * d > 0) k = i; for (let i = 0; i < c.length; i++) if (i !== k && c[i][f] === c[k][f]) return -1; return k; };
  /** Something bigger (d = 1) stands on both sides of it, however far away. */
  const hole = (c, f, d) => c.findIndex((p, i) => c.some((q, j) => j < i && (q[f] - p[f]) * d > 0) && c.some((q, j) => j > i && (q[f] - p[f]) * d > 0));

  const LOOK = T.thing, an = s => (/^[aeiou]/.test(s) ? 'an ' : 'a ') + s;
  const thing = (f, v) => f === 0 ? W.word(0, v) : f === 3 ? ['', 'single one', 'pair', 'group of three', 'group of four'][v] : W.word(f, v) + ' one';
  const A = (f, v) => an(thing(f, v)), IS = (f, v) => f === 0 || f === 3 ? A(f, v) : W.word(f, v), ARE = (f, v) => f === 0 || f === 3 ? thing(f, v).replace(/^group/, 'groups').replace(/(circle|square|triangle|diamond|one|pair)$/, '$1s') : W.word(f, v), THEM = (f, v) => W.yes.noun(['is', f, v]);
  const BOTH = (f, v, g, u) => { const by = { [f]: v, [g]: u }; return an([by[2] === undefined ? '' : W.word(2, by[2]), by[1] === undefined ? '' : W.word(1, by[1]), by[0] === undefined ? 'one' : W.word(0, by[0])].filter(Boolean).join(' ')); };
  const ALL = n => n > 2 ? 'all' : 'both', THE = (n, k) => k === 'mid' ? 'the middle one' : k === 'first' ? 'the left one' : 'the right one', SIDE = k => k === 'mid' ? 'in the middle' : k === 'first' ? 'on the left' : 'on the right', END = (f, d) => f === 3 ? (d > 0 ? 'biggest group' : 'smallest group') : (f === 2 ? (d > 0 ? 'biggest' : 'smallest') : d > 0 ? 'fullest' : 'emptiest') + ' one';
  const MORE = (f, d) => f === 1 ? (d > 0 ? 'fuller' : 'emptier') : f === 2 ? (d > 0 ? 'bigger' : 'smaller') : d > 0 ? 'more' : 'fewer';
  const K = {
    any: { w: 1, fits: (c, f, v) => num(c, f, v) > 0, tell: (n, f, v) => `there is ${A(f, v)}`, on: (c, f, v) => where(c, p => p[f] === v) },
    all: { w: 1.2, fits: (c, f, v) => num(c, f, v) === c.length, tell: (n, f, v) => `${ALL(n)} are ${ARE(f, v)}` },
    none: { w: 2, fits: (c, f, v) => !num(c, f, v), tell: (n, f, v) => `there is no ${thing(f, v)}`, on: (c, f, v) => where(c, p => p[f] === v) },
    at: { w: 1.5, fits: (c, k, f, v) => { const p = at(c, k); return !!p && p[f] === v; }, tell: (n, k, f, v) => n > 2 && k !== 'mid' ? `it ${k === 'first' ? 'starts' : 'ends'} with ${A(f, v)}` : `${THE(n, k)} is ${IS(f, v)}`, on: (c, k) => [SPOT[k](c)] },
    notat: { w: 2.5, fits: (c, k, f, v) => { const p = at(c, k); return !!p && p[f] !== v; }, tell: (n, k, f, v) => n > 2 && k !== 'mid' ? `it never ${k === 'first' ? 'starts' : 'ends'} with ${A(f, v)}` : `${THE(n, k)} is not ${IS(f, v)}`, on: (c, k) => [SPOT[k](c)] },
    len: { w: 1.5, fits: (c, k) => c.length === k, tell: (n, k) => `there are ${W.nums(k)} figures` },
    long: { w: 2, fits: (c, k) => c.length >= k, tell: (n, k) => `there are at least ${W.nums(k)} figures` },
    same: { w: 2, fits: (c, f) => kindsIn(col(c, f)) === 1, tell: (n, f) => `${ALL(n)} have the same ${LOOK[f]}` },
    diff: { w: 2.5, fits: (c, f) => kindsIn(col(c, f)) === c.length, tell: (n, f) => n > 2 ? `all have different ${LOOK[f]}s` : `the two ${LOOK[f]}s are different` },
    notsame: { w: 3, fits: (c, f) => kindsIn(col(c, f)) > 1, tell: (n, f) => `not all have the same ${LOOK[f]}` },
    notdiff: { w: 3, fits: (c, f) => kindsIn(col(c, f)) < c.length, tell: (n, f) => `at least two have the same ${LOOK[f]}` },
    ends: { w: 3, fits: (c, f) => c[0][f] === c[c.length - 1][f], tell: (n, f) => `both ends have the same ${LOOK[f]}`, on: c => [0, c.length - 1] },
    endsdiff: { w: 3.5, fits: (c, f) => c[0][f] !== c[c.length - 1][f], tell: (n, f) => `the two ends have different ${LOOK[f]}s`, on: c => [0, c.length - 1] },
    pair: { w: 3.5, fits: (c, k, f) => k ? c[c.length - 1][f] === c[c.length - 2][f] : c[0][f] === c[1][f], tell: (n, k, f) => `the two on the ${k ? 'right' : 'left'} have the same ${LOOK[f]}`, on: (c, k) => k ? [c.length - 2, c.length - 1] : [0, 1] },
    nopair: { w: 4, fits: (c, k, f) => k ? c[c.length - 1][f] !== c[c.length - 2][f] : c[0][f] !== c[1][f], tell: (n, k, f) => `the two on the ${k ? 'right' : 'left'} have different ${LOOK[f]}s`, on: (c, k) => k ? [c.length - 2, c.length - 1] : [0, 1] },
    adj: { w: 4, fits: (c, f) => c.some((p, i) => i && p[f] === c[i - 1][f]), tell: (n, f) => `two neighbours have the same ${LOOK[f]}` },
    noadj: { w: 4, fits: (c, f) => c.every((p, i) => !i || p[f] !== c[i - 1][f]), tell: (n, f) => `no neighbours have the same ${LOOK[f]}` },
    up: { w: 2.5, fits: (c, f, d) => c.every((p, i) => !i || (p[f] - c[i - 1][f]) * d > 0), tell: (n, f, d) => n > 2 ? f === 3 ? `there are ${MORE(3, d)} each time` : `they get ${MORE(f, d)}` : f === 3 ? `there are more on the ${d > 0 ? 'right' : 'left'}` : `the ${d > 0 ? 'right' : 'left'} one is ${MORE(f, 1)}` },
    slope: { w: 3.5, fits: (c, f, d) => c.every((p, i) => !i || (p[f] - c[i - 1][f]) * d >= 0), tell: (n, f, d) => `they never get ${MORE(f, -d)}` },
    rise: { w: 3, fits: (c, f, d) => (c[c.length - 1][f] - c[0][f]) * d > 0, tell: (n, f, d) => f === 3 ? `there are ${MORE(3, d)} on the right than on the left` : `the last one is ${MORE(f, d)} than the first`, on: c => [0, c.length - 1] },
    peak: { w: 3, fits: (c, f, d, k) => { const t = top(c, f, d); return t >= 0 && t === SPOT[k](c); }, tell: (n, f, d, k) => `the ${END(f, d)} stands ${SIDE(k)}`, on: (c, f, d) => { const t = top(c, f, d); return t < 0 ? c.map((_, i) => i) : [t]; } },
    boss: { w: 4, fits: (c, f, d, g, u) => { const t = top(c, f, d); return t >= 0 && c[t][g] === u; }, tell: (n, f, d, g, u) => `the ${END(f, d)} is ${IS(g, u)}`, on: (c, f, d) => { const t = top(c, f, d); return t < 0 ? c.map((_, i) => i) : [t]; } },
    odd: { w: 4, fits: (c, f) => { const u = [...new Set(col(c, f))]; return u.length === 2 && c.length > 2 && u.some(x => num(c, f, x) === 1); }, tell: (n, f) => `exactly one has another ${LOOK[f]}`, on: (c, f) => { const l = where(c, p => num(c, f, p[f]) === 1); return l.length === 1 ? l : []; } },
    oddat: { w: 4.5, fits: (c, f, k) => { const i = SPOT[k](c); if (i < 0) return false; const r = c.filter((_, j) => j !== i); return kindsIn(col(r, f)) === 1 && r[0][f] !== c[i][f]; }, tell: (n, f, k) => `only ${THE(n, k)} has another ${LOOK[f]}`, on: (c, f, k) => [SPOT[k](c)] },
    exact: { w: 3, fits: (c, f, v, k) => num(c, f, v) === k, tell: (n, f, v, k) => k === 1 ? `there is exactly one ${thing(f, v)}` : `there are exactly ${NUM[k]} ${THEM(f, v)}`, on: (c, f, v) => where(c, p => p[f] === v) },
    two: { w: 3, fits: (c, f, v) => num(c, f, v) > 1, tell: (n, f, v) => `there are at least two ${THEM(f, v)}`, on: (c, f, v) => where(c, p => p[f] === v) },
    most: { w: 4, fits: (c, f, v) => num(c, f, v) * 2 > c.length, tell: (n, f, v) => `most are ${ARE(f, v)}`, on: (c, f, v) => where(c, p => p[f] === v) },
    tie: { w: 4.5, fits: (c, f, v, u) => num(c, f, v) === num(c, f, u), tell: (n, f, v, u) => `there are as many ${THEM(f, v)} as ${THEM(f, u)}`, on: (c, f, v, u) => where(c, p => p[f] === v || p[f] === u) },
    twins: { w: 3, fits: c => c.some((p, i) => c.some((q, j) => j < i && TR.same(p, q))), tell: () => 'two look exactly the same', on: c => where(c, (p, i) => c.some((q, j) => j !== i && TR.same(p, q))) },
    notwins: { w: 3.5, fits: c => !c.some((p, i) => c.some((q, j) => j < i && TR.same(p, q))), tell: () => 'no two look exactly the same' },
    clones: { w: 2, fits: c => c.every(p => TR.same(p, c[0])), tell: n => `${ALL(n)} look exactly the same` },
    partner: { w: 4.5, fits: (c, f) => c.every(p => num(c, f, p[f]) > 1), tell: (n, f) => `no ${LOOK[f]} is there only once` },
    twice: { w: 4.5, fits: (c, f) => c.every(p => num(c, f, p[f]) === 2), tell: (n, f) => `every ${LOOK[f]} is there exactly twice` },
    mirror: { w: 4, fits: (c, f) => c.every((p, i) => p[f] === c[c.length - 1 - i][f]), tell: (n, f) => `the ${LOOK[f]}s are the same from both ends` },
    beat: { w: 4.5, fits: (c, f) => c.length % 2 === 0 && c.every((p, i) => p[f] === c[(i + c.length / 2) % c.length][f]), tell: (n, f) => `the second half repeats the ${LOOK[f]}s` },
    sum: { w: 3, fits: (c, k) => TR.sum(col(c, 3)) === k, tell: (n, k) => `there are ${W.nums(k)} in all` },
    many: { w: 3, fits: (c, k) => TR.sum(col(c, 3)) >= k, tell: (n, k) => `there are at least ${W.nums(k)} in all` },
    even: { w: 3.5, odd: true, fits: (c, k) => TR.sum(col(c, 3)) % 2 === k },
    step: { w: 3, fits: (c, d) => c.every((p, i) => !i || p[3] - c[i - 1][3] === d), tell: (n, d) => n > 2 ? `there ${Math.abs(d) > 1 ? 'are two' : 'is one'} ${d > 0 ? 'more' : 'fewer'} each time` : `there ${Math.abs(d) > 1 ? 'are two' : 'is one'} more on the ${d > 0 ? 'right' : 'left'}` },
    apart: { w: 4, fits: (c, d) => Math.abs(c[0][3] - c[c.length - 1][3]) === d, tell: (n, d) => `one side has ${NUM[d]} more`, on: c => [0, c.length - 1] },
    double: { w: 4, odd: true, fits: (c, d) => d > 0 ? c[c.length - 1][3] === 2 * c[0][3] : c[0][3] === 2 * c[c.length - 1][3] },
    corner: { w: 5, fits: (c, k) => c[k ? 0 : c.length - 1][3] === W.corners[c[k ? c.length - 1 : 0][0]], tell: (n, k) => k ? 'as many on the left as the right has corners' : 'as many on the right as the left has corners' },
    sized: { w: 5, fits: (c, k, d) => { const z = c[k ? c.length - 1 : 0][2]; return c[k ? 0 : c.length - 1][3] === (d > 0 ? z + 1 : 3 - z); }, tell: (n, k, d) => `the ${d > 0 ? 'bigger' : 'smaller'} the ${k ? 'right' : 'left'} one, the more on the ${k ? 'left' : 'right'}` },
    corners: { w: 5, odd: true, fits: c => c.every(p => p[3] === W.corners[p[0]]) },
    valley: { w: 4, fits: (c, f, d) => hole(c, f, d) >= 0, tell: (n, f, d) => `${an(MORE(f, -d))} one stands between two ${MORE(f, d)} ones`, on: (c, f, d) => { const i = hole(c, f, d); if (i < 0) return c.map((_, j) => j); return [c.findIndex((q, j) => j < i && (q[f] - c[i][f]) * d > 0), i, i + 1 + c.slice(i + 1).findIndex(q => (q[f] - c[i][f]) * d > 0)]; } },
    flat: { w: 4.5, fits: (c, f, d) => hole(c, f, d) < 0, tell: (n, f, d) => `no ${MORE(f, -d)} one stands between two ${MORE(f, d)} ones`, on: (c, f, d) => K.valley.on(c, f, d) },
    both: { w: 2.5, fits: (c, f, v, g, u) => c.some(p => p[f] === v && p[g] === u), tell: (n, f, v, g, u) => `there is ${BOTH(f, v, g, u)}`, on: (c, f, v, g, u) => where(c, p => p[f] === v && p[g] === u) },
    noboth: { w: 3.5, fits: (c, f, v, g, u) => !c.some(p => p[f] === v && p[g] === u), tell: (n, f, v, g, u) => `there is no ${BOTH(f, v, g, u).replace(/^an? /, '')}`, on: (c, f, v, g, u) => where(c, p => p[f] === v && p[g] === u) },
    allboth: { w: 3, fits: (c, f, v, g, u) => c.every(p => p[f] === v && p[g] === u), tell: (n, f, v, g, u) => `${ALL(n)} are ${BOTH(f, v, g, u).replace(/^an? /, '')}s` },
    and: { w: 3, odd: true, fits: (c, f, v, g, u) => num(c, f, v) > 0 && num(c, g, u) > 0 },
    or: { w: 4, odd: true, fits: (c, f, v, g, u) => num(c, f, v) > 0 || num(c, g, u) > 0 },
    never: { w: 4, fits: (c, f, v, g, u) => !(num(c, f, v) > 0 && num(c, g, u) > 0), tell: (n, f, v, g, u) => `${A(f, v)} and ${A(g, u)} are never together`, on: (c, f, v, g, u) => where(c, p => p[f] === v || p[g] === u) },
    xor: { w: 5, fits: (c, f, v, g, u) => (num(c, f, v) > 0) !== (num(c, g, u) > 0), tell: (n, f, v, g, u) => `${A(f, v)} or ${A(g, u)}, never both`, on: (c, f, v, g, u) => where(c, p => p[f] === v || p[g] === u) },
    must: { w: 5, fits: (c, f, v, g, u) => c.every(p => p[f] !== v || p[g] === u), tell: (n, f, v, g, u) => `every ${thing(f, v)} is ${IS(g, u)}`, on: (c, f, v) => where(c, p => p[f] === v) },
    atat: { w: 2.5, odd: true, fits: (c, k, f, v, l, g, u) => { const p = at(c, k), q = at(c, l); return !!p && !!q && p[f] === v && q[g] === u; } },
    ifat: { w: 5.5, fits: (c, k, f, v, l, g, u) => { const p = at(c, k), q = at(c, l); return !!p && !!q && (p[f] !== v || q[g] === u); }, tell: (n, k, f, v, l, g, u) => k === 'first' ? `after ${A(f, v)} comes ${A(g, u)}` : `before ${A(f, v)} stands ${A(g, u)}`, on: (c, k, f, v, l) => [SPOT[k](c), SPOT[l](c)] },
    iff: { w: 6, odd: true, fits: (c, k, f, v, l, g, u) => { const p = at(c, k), q = at(c, l); return !!p && !!q && (p[f] === v) === (q[g] === u); }, tell: (n, k, f, v, l, g, u) => `after ${A(f, v)} comes ${A(g, u)}, after others never` },
    orders: { w: 7, odd: true, fits: (c, f, v, g, a, b) => c.every((p, i) => !i || p[g] === (c[0][f] === v ? a : b)), tell: (n, f, v, g, a, b) => n > 2 ? `after ${A(f, v)} all are ${ARE(g, a)}, after others ${ARE(g, b)}` : `after ${A(f, v)} comes ${A(g, a)}, after others ${A(g, b)}` },
    map: { w: 6, odd: true, fits: (c, f, g) => c.every(p => c.every(q => (p[f] === q[f]) === (p[g] === q[g]))), tell: (n, f, g) => `same ${LOOK[f]}, same ${LOOK[g]}; other ${LOOK[f]}, other ${LOOK[g]}` },
    next: { w: 4.5, fits: (c, f, v, g, u) => c.some((p, i) => i && ((p[f] === v && c[i - 1][g] === u) || (p[g] === u && c[i - 1][f] === v))), tell: (n, f, v, g, u) => `${A(f, v)} stands next to ${A(g, u)}`, on: (c, f, v, g, u) => { const i = c.findIndex((p, j) => j && ((p[f] === v && c[j - 1][g] === u) || (p[g] === u && c[j - 1][f] === v))); return i < 0 ? where(c, p => p[f] === v || p[g] === u) : [i - 1, i]; } },
    before: { w: 4.5, odd: true, fits: (c, f, v, g, u) => c.some((p, i) => p[f] === v && c.some((q, j) => j > i && q[g] === u)) },
    kinds: { w: 4, fits: (c, f, k) => kindsIn(col(c, f)) === k, tell: (n, f, k) => `there are exactly ${NUM[k]} different ${LOOK[f]}s` },
    common: { w: 4.5, fits: (c, k) => c.length === 2 && shares(c[0], c[1]) === k, tell: (n, k) => `they have exactly ${NUM[k]} thing${k > 1 ? 's' : ''} in common` },
    share: { w: 3.5, fits: c => c.length === 2 && shares(c[0], c[1]) > 0, tell: () => 'they have something in common' },
    noshare: { w: 3.5, fits: c => c.length === 2 && !shares(c[0], c[1]), tell: () => 'they have nothing in common' },
    only1: { w: 4, fits: (c, f) => c.length === 2 && [0, 1, 2].every(g => (c[0][g] === c[1][g]) === (g === f)), tell: (n, f) => `only the ${LOOK[f]} is the same` },
    but1: { w: 4, fits: (c, f) => c.length === 2 && [0, 1, 2].every(g => (c[0][g] === c[1][g]) === (g !== f)), tell: (n, f) => `only the ${LOOK[f]} is different` },
    ladder: { w: 5.5, fits: (c, k) => c.every((p, i) => !i || shares(p, c[i - 1]) === k), tell: (n, k) => ['everything changes each time', 'exactly two things change each time', 'only one thing changes each time'][k] },
    // readings that only weed: people hold them, the app never says them
    mono: { w: 3, odd: true, fits: (c, f) => [1, -1].some(d => c.every((p, i) => !i || (p[f] - c[i - 1][f]) * d > 0)) },
    inorder: { w: 3, odd: true, fits: (c, f) => [1, -1].some(d => c.every((p, i) => !i || (p[f] - c[i - 1][f]) * d >= 0)) },      // one way or the other, and two alike may stand side by side
    disorder: { w: 3.5, odd: true, fits: (c, f) => !K.inorder.fits(c, f) },
    link: { w: 4.5, odd: true, fits: c => c.every((p, i) => !i || shares(p, c[i - 1]) > 0) },
    zig: { w: 4.5, odd: true, fits: (c, f) => c.length === 3 && (c[1][f] - c[0][f]) * (c[1][f] - c[2][f]) > 0 },
    low: { w: 4, odd: true, fits: (c, f, d, i) => i < c.length && c.every(p => (p[f] - c[i][f]) * d >= 0) },
    plur: { w: 4, odd: true, fits: (c, f, v) => { const n = num(c, f, v); return n > 0 && c.every(p => p[f] === v || num(c, f, p[f]) < n); } },
    inner: { w: 3, odd: true, fits: (c, f, v) => c.length > 2 && c.slice(1, -1).every(p => p[f] === v) },
    ifhas: { w: 6, odd: true, fits: (c, f, v, g, u) => !num(c, f, v) || num(c, g, u) > 0 },
    ifnext: { w: 6, odd: true, fits: (c, f, v, g, u) => c.every((p, i) => p[f] !== v || (c[i - 1] && c[i - 1][g] === u) || (c[i + 1] && c[i + 1][g] === u)) },
    ifend: { w: 6, odd: true, fits: (c, f, v, g, u) => (c[0][f] !== v || c[c.length - 1][g] === u) && c[c.length - 1][f] !== v },
    orderx: { w: 7.5, odd: true, fits: (c, f, v, g, a, na, b, nb) => { const y = c[0][f] === v, w = y ? a : b, no = y ? na : nb; return c.every((p, i) => !i || (p[g] === w) !== !!no); } },
    sames: { w: 3, fits: (c, f, g) => kindsIn(col(c, f)) === 1 && kindsIn(col(c, g)) === 1, tell: (n, f, g) => `same ${LOOK[f]} and same ${LOOK[g]}` },
    samebut: { w: 4, fits: (c, f, g) => kindsIn(col(c, f)) === 1 && kindsIn(col(c, g)) > 1, tell: (n, f, g) => `same ${LOOK[f]}, but not the same ${LOOK[g]}` },
    eitherSame: { w: 4.5, odd: true, fits: (c, f, g) => kindsIn(col(c, f)) === 1 || kindsIn(col(c, g)) === 1 }
  };
  /* ---------- held back for the measurement: rules that no idea above uses, and what somebody could hold instead of them ----------
     They stand only in the library of the held-back puzzles (`late`), so every other puzzle is made, judged and answered as it was. HELD: held back as well, but known to all. */
  const seats = (c, f, v) => where(c, p => p[f] === v), borders = (c, f) => where(c, (p, i) => i > 0 && p[f] !== c[i - 1][f]), beside = l => l.filter((x, i) => l[i - 1] === x - 1 || l[i + 1] === x + 1), HELD = ['most', 'tie', 'kinds'], alike = (c, i, f) => c[i][f] === c[i + 1][f];
  const RING = { 1: ['empty, striped, full', 'small, medium, big'], '-1': ['full, striped, empty', 'big, medium, small'] };
  const late = (o, odd) => { for (const k in o) { o[k].late = true; if (odd) o[k].odd = true; } return o; };      // odd: readings that only weed
  Object.assign(K, late({
    left: { w: 4, looks: [1, 3], fits: (c, f, v, g, u) => K.before.fits(c, f, v, g, u), tell: (n, f, v, g, u) => `${A(f, v)} stands somewhere left of ${A(g, u)}`, on: (c, f, v, g, u) => where(c, p => p[f] === v || p[g] === u) },
    feud: { w: 4, looks: [1], fits: (c, f, v) => !beside(seats(c, f, v)).length, tell: (n, f, v) => `two ${THEM(f, v)} never stand side by side`, on: (c, f, v) => { const l = seats(c, f, v), b = beside(l); return b.length ? b : l; } },
    alt: { w: 4.5, fits: (c, f) => c.length > 2 && c[0][f] !== c[1][f] && c.every((p, i) => i < 2 || p[f] === c[i - 2][f]), tell: (n, f) => `two ${LOOK[f]}s take turns` },
    twos: { w: 4.5, looks: [1], fits: (c, f, v) => num(c, f, v) % 2 === 0, tell: (n, f, v) => `there is an even number of ${THEM(f, v)}`, on: (c, f, v) => seats(c, f, v) },
    wheel: { w: 4.5, fits: (c, f, d) => !K.wheel.off(c, f, d), tell: (n, f, d) => `they go ${RING[d][f - 1]}, and round again`, on: (c, f, d) => { const i = K.wheel.off(c, f, d); return i ? [i - 1, i] : c.map((_, j) => j); }, off: (c, f, d) => Math.max(0, c.findIndex((p, i) => i && (p[f] - c[i - 1][f] + 3) % 3 !== (d + 3) % 3)) },
    turn: { w: 4.5, fits: (c, f) => borders(c, f).length === 1, tell: (n, f) => `the ${LOOK[f]} changes exactly once`, on: (c, f) => borders(c, f).flatMap(i => [i - 1, i]) },
    couples: { w: 4.5, fits: (c, f, d) => c.length === 4 && (alike(c, 0, f) === alike(c, 2, f)) === d > 0, tell: (n, f, d) => d > 0 ? `the two couples do the same: both alike in ${LOOK[f]}, or both different` : `one couple is alike in ${LOOK[f]}, the other one isn’t` },      // d: 1 the same, -1 one of them each
    points: { w: 6, odd: true, looks: [1], fits: (c, f, v) => { const p = c[c[0][3]]; return !!p && p[f] === v; }, tell: (n, f, v) => `the left number counts the steps to ${A(f, v)}`, on: c => c[c[0][3]] ? [0, c[0][3]] : [0] }
  }), late({
    half: { w: 4, looks: [1], fits: (c, f, v) => num(c, f, v) * 2 >= c.length },
    major: { w: 4.5, fits: (c, f) => c.some(p => num(c, f, p[f]) * 2 > c.length) },      // one kind has more than half, no matter which
    evens: { w: 5, fits: (c, f) => c.every(p => num(c, f, p[f]) % 2 === 0) },
    wheels: { w: 5, fits: (c, f) => K.wheel.fits(c, f, 1) || K.wheel.fits(c, f, -1) },
    wheelin: { w: 5, fits: (c, f, d, k) => K.wheel.fits(k ? c.slice(1) : c.slice(0, -1), f, d) },      // all but the last one, all but the first one
    once: { w: 5, fits: (c, f) => borders(c, f).length < 2 },
    climb: { w: 4.5, fits: (c, f, d) => K.slope.fits(c, f, d) && borders(c, f).length > 0 },      // one way only, and not all alike
    climbs: { w: 5, fits: (c, f) => K.climb.fits(c, f, 1) || K.climb.fits(c, f, -1) },      // the same, whichever way it goes
    kindsmost: { w: 4.5, fits: (c, f, k) => kindsIn(col(c, f)) <= k },      // not more than so many kinds
    kindsleast: { w: 4.5, fits: (c, f, k) => kindsIn(col(c, f)) >= k },
    paired: { w: 4.5, fits: (c, f) => c.some(p => num(c, f, p[f]) === 2) },      // two of a kind, no more of it
    pointrun: { w: 6, looks: [1], fits: (c, f, v) => { const k = c[0][3]; return k < c.length && c.slice(1, k + 1).every(p => p[f] === v); } },      // so many of them stand at the front
    pointnot: { w: 6, looks: [1], fits: (c, f, v) => { const p = c[c[0][3]]; return !!p && p[f] !== v; } },      // there stands none of those
    pointleast: { w: 6, looks: [1], fits: (c, f, v) => num(c.slice(1), f, v) >= c[0][3] },      // there are at least so many of them
    pointback: { w: 6, looks: [1], fits: (c, f, v) => { const i = c.length - c[0][3]; return i > 0 && c[i][f] === v; } },      // counted from the right
    pointlike: { w: 6, fits: (c, f) => { const p = c[c[0][3]]; return !!p && p[f] === c[0][f]; } },      // the one it leads to looks like the first one
    pointone: { w: 6.5, looks: [1], fits: (c, f, v) => K.points.fits(c, f, v) && num(c.slice(1), f, v) === 1 },      // the number leads to the only one, to the first one, to the last one, to one unlike itself
    pointfirst: { w: 6.5, looks: [1], fits: (c, f, v) => K.points.fits(c, f, v) && !num(c.slice(1, c[0][3]), f, v) },
    pointlast: { w: 6.5, looks: [1], fits: (c, f, v) => K.points.fits(c, f, v) && !num(c.slice(c[0][3] + 1), f, v) },
    pointelse: { w: 6.5, fits: (c, f) => !!c[c[0][3]] && c[c[0][3]][f] !== c[0][f] },
    pointodd: { w: 6.5, fits: (c, f) => { const l = c.slice(1), one = where(l, p => num(l, f, p[f]) === 1); return one.length === 1 && kindsIn(col(l, f)) === 2 && one[0] + 1 === c[0][3]; } },      // the number leads to the one that is different
    bump: { w: 4, fits: (c, f, d) => c.some((p, i) => i && c[i + 1] && (p[f] - c[i - 1][f]) * d > 0 && (p[f] - c[i + 1][f]) * d > 0) },
    unlike: { w: 3.5, fits: (c, k, f) => c.every((p, i) => i === (k ? c.length - 1 : 0) || p[f] !== at(c, k ? 'last' : 'first')[f]) },
    more: { w: 3.5, looks: [1], fits: (c, f, v, u) => num(c, f, v) > num(c, f, u) },
    but: { w: 3.5, looks: [1], fits: (c, f, v, k) => c.length - num(c, f, v) === k },
    edge: { w: 3, looks: [1], fits: (c, f, v) => c[0][f] === v || c[c.length - 1][f] === v },
    notboss: { w: 4.5, looks: [3], fits: (c, f, d, g, u) => { const m = Math.max(...c.map(p => p[f] * d)); return c.every(p => p[f] * d < m || p[g] !== u); } },
    bosses: { w: 4.5, looks: [3], fits: (c, f, d, g, u) => { const m = Math.max(...c.map(p => p[f] * d)); return c.every(p => p[f] * d < m || p[g] === u); } },
    few: { w: 3, looks: [1], fits: (c, f, v, k) => num(c, f, v) <= k },
    notk: { w: 3.5, looks: [1], fits: (c, f, v, k) => num(c, f, v) !== k },
    kth: { w: 2.5, looks: [2], fits: (c, i, f, v) => i < c.length && c[i][f] === v },
    notkth: { w: 3, looks: [2], fits: (c, i, f, v) => i >= c.length || c[i][f] !== v },
    gap: { w: 4.5, looks: [1], fits: (c, f, v, k) => { const l = seats(c, f, v); return l.length === 2 && l[1] - l[0] - 1 === k; } },
    block: { w: 4, looks: [1], fits: (c, f, v) => { const l = seats(c, f, v); return l.length > 0 && l[l.length - 1] - l[0] === l.length - 1; } },      // they all stand together
    blocks: { w: 4.5, fits: (c, f) => borders(c, f).length === kindsIn(col(c, f)) - 1 },      // of every kind
    duos: { w: 5, looks: [1], fits: (c, f, v) => { let run = 0; for (const p of c.concat([[]])) { if (p[f] === v) run++; else { if (run % 2) return false; run = 0; } } return true; } },      // two and two of them, side by side
    turns: { w: 5, fits: (c, f, k) => borders(c, f).length === k },
    pairor: { w: 5, fits: (c, f) => c[0][f] === c[1][f] || c[c.length - 1][f] === c[c.length - 2][f] },
    near: { w: 4, fits: (c, f) => c.every((p, i) => !i || Math.abs(p[f] - c[i - 1][f]) === 1) },
    meets: { w: 4, looks: [1, 3], fits: (c, f, v, g, u) => c.some((p, i) => i && c[i - 1][f] === v && p[g] === u) },      // right after one of these comes one of those
    follow: { w: 4.5, looks: [1, 3], fits: (c, f, v, g, u) => c.every((p, i) => !i || c[i - 1][f] !== v || p[g] === u) },
    ahead: { w: 4.5, looks: [1, 3], fits: (c, f, v, g, u) => c.every((p, i) => !i || p[f] !== v || c[i - 1][g] === u) },
    nextto: { w: 5, looks: [1, 3], fits: (c, f, v, g, u) => K.ifnext.fits(c, f, v, g, u) },      // these two weigh more in the library of the others
    along: { w: 5, looks: [1, 3], fits: (c, f, v, g, u) => c.every((p, i) => p[f] !== v || c.some((q, j) => j !== i && q[g] === u)) },
    shuns: { w: 4.5, looks: [1, 3], fits: (c, f, v, g, u) => c.every((p, i) => !i || !((p[f] === v && c[i - 1][g] === u) || (p[g] === u && c[i - 1][f] === v))) },
    counts: { w: 5.5, looks: [1], fits: (c, f, v) => c[0][3] === num(c.slice(1), f, v) }      // the number on the left counts them
  }, true));
  /* The last sieve for the held-back puzzles: readings that somebody found on finished ones. They are asked at the very end (P.second), and not while a board is laid: so every board on which none of them fits stays as it was, and so does its recipe. */
  const longest = (c, f) => { const l = []; for (const p of c) { const z = l[l.length - 1]; if (z && z[0] === p[f]) z[1]++; else l.push([p[f], 1]); } const m = Math.max(...l.map(z => z[1])); return l.filter(z => z[1] === m).map(z => z[0]); };
  Object.assign(K, late({
    uniform: { w: 4, after: true, fits: (c, f) => new Set(c.map(p => num(c, f, p[f]))).size === 1 },      // every kind that is there comes as often as the others
    onebut: { w: 4.5, after: true, looks: [1], fits: (c, f, v, u) => num(c, f, v) === 1 && !num(c, f, u) },      // exactly one of these, and none of those
    runmost: { w: 4, after: true, looks: [1], fits: (c, f, v) => { const l = longest(c, f); return l.length === 1 && l[0] === v; } },      // the longest run is made of them, and no other is as long
    runsome: { w: 4, after: true, looks: [1], fits: (c, f, v) => longest(c, f).includes(v) },
    pointtwin: { w: 7, after: true, looks: [1], fits: (c, f, v, g) => { const p = c[c[0][3]]; return !!p && p[f] === v && p[g] === c[0][g]; } },      // it leads to one of these, and to one like itself in another look
    couplex: { w: 6, after: true, fits: (c, f, g) => c.length === 4 && alike(c, 0, f) === alike(c, 2, g) },      // one couple by this look, the other by that
    coupleall: { w: 5, after: true, fits: c => c.length === 4 && [0, 1, 2].every(f => alike(c, 0, f) === alike(c, 2, f)) },      // both couples differ in just the same looks
    couplenum: { w: 5, after: true, fits: c => c.length === 4 && shares(c[0], c[1]) === shares(c[2], c[3]) },      // … or in as many
    onemoreof: { w: 5, after: true, fits: (c, k, f) => num(c, f, at(c, k ? 'last' : 'first')[f]) === 2 },      // just one more is like the one at this end
    couplesame: { w: 5, after: true, fits: (c, f) => c.length === 4 && new Set([c[0][f], c[1][f]]).size === new Set([c[2][f], c[3][f]]).size && [c[0][f], c[1][f]].sort().join() === [c[2][f], c[3][f]].sort().join() }      // the same two stand on both sides
  }, true));
  for (const [ks, i] of [['any all none exact two most', [1]], ['at notat', [2]], ['boss', [3]], ['tie', [1]], ['both noboth allboth and or never xor must next before', [1, 3]], ['atat ifat iff', [2, 5]], ['orders', [1]]]) for (const k of ks.split(' ')) K[k].looks = i;      // where a rule names a look and its value
  const R = { K, shares, top, hole, look: LOOK, A, IS, ARE, thing, THEM };
  R.fits = (r, c) => K[r[0]].fits(c, ...r.slice(1));
  /** The middle size is a look nobody thinks of soon. */
  const dim = r => { for (let i = 1; i < r.length - 1; i++) if (r[i] === 2 && r[i + 1] === 1 && K[r[0]].looks && K[r[0]].looks.includes(i)) return 1; return 0; };
  R.weight = r => K[r[0]].w + dim(r);
  R.tell = (r, n) => K[r[0]].tell(n, ...r.slice(1));
  R.on = (r, c) => { const l = K[r[0]].on ? K[r[0]].on(c, ...r.slice(1)).filter(i => i >= 0) : null; return l && l.length ? l : c.map((_, i) => i); };
  const test = r => { const fn = K[r[0]].fits, [, a, b, c, d, e, f] = r; switch (r.length) { case 8: return x => fn(x, a, b, c, d, e, f, r[7]); case 1: return x => fn(x); case 2: return x => fn(x, a); case 3: return x => fn(x, a, b); case 4: return x => fn(x, a, b, c); case 5: return x => fn(x, a, b, c, d); default: return x => fn(x, a, b, c, d, e, f); } };
  /** Words between two neighbours, for rules about what they share (common, noshare and the like) or what changes (ladder): [[left neighbour, text] …] or null. */
  R.notes = (r, c) => ['common', 'share', 'noshare', 'only1', 'but1', 'ladder'].includes(r[0]) ? c.slice(1).map((p, i) => { const l = [0, 1, 2].filter(f => (p[f] === c[i][f]) === (r[0] !== 'ladder')).map(f => LOOK[f]); return [i, l.length > 2 ? 'all three' : !l.length ? 'nothing' : c.length > 2 && l.length > 1 ? 'two' : l.join(', ')]; }) : null;
  /** Is this the rule of a held-back puzzle? */
  R.late = r => !!K[r[0]].late || HELD.includes(r[0]);
  const kept = {}, vals = f => { const x = []; for (let v = W.lo[f]; v <= W.hi[f]; v++) x.push(v); return x; };
  /** Every rule of the table above for cards with this many figures, light ones first: [{ r, w, t(card), odd }]. counts: the numbers differ, too. late: for a held-back puzzle, with the rules that are held back. */
  R.library = function (ns, counts, late) {
    const key = ns.join() + counts + !!late; if (kept[key]) return kept[key];
    const L = [], put = (...r) => L.push(r), F = counts ? [0, 1, 2, 3] : [0, 1, 2], V = F.flatMap(f => vals(f).map(v => [f, v])), lo = Math.min(...ns), hi = Math.max(...ns), many = hi > 2, spots = ['first', 'last'].concat(ns.some(n => n > 2 && n % 2) ? ['mid'] : []);
    for (const [f, v] of V) { for (const k of ['any', 'all', 'none', 'two']) put(k, f, v); if (many) for (const k of ['most', 'plur', 'inner']) put(k, f, v); for (const k of spots) { put('at', k, f, v); put('notat', k, f, v); } for (let k = 1; k < hi; k++) put('exact', f, v, k); }
    if (lo < hi) for (let k = lo; k <= hi; k++) { put('len', k); if (k > lo) put('long', k); }
    for (const f of F) {
      put('same', f); put('diff', f); for (const g of F) if (g !== f) { put('samebut', f, g); if (g > f) { put('sames', f, g); put('eitherSame', f, g); put('map', f, g); } }
      if (many) { for (const k of ['notsame', 'notdiff', 'ends', 'endsdiff', 'adj', 'noadj', 'odd', 'partner', 'twice', 'mirror', 'beat']) put(k, f); for (const k of spots) put('oddat', f, k); for (const k of [0, 1]) { put('pair', k, f); put('nopair', k, f); } for (let k = 2; k < hi; k++) put('kinds', f, k); }
      if (many && f) for (const k of ['mono', 'zig', 'inorder', 'disorder']) put(k, f);
      if (f) for (const d of [1, -1]) { put('up', f, d); if (many) { put('slope', f, d); put('rise', f, d); put('valley', f, d); put('flat', f, d); for (const i of ns[0] === hi ? Array.from({ length: hi - 2 }, (_, j) => j + 1) : []) put('low', f, d, i); for (const k of spots) put('peak', f, d, k); } if (f < 3) for (const [g, u] of V) if (g !== f) put('boss', f, d, g, u); }
    }
    for (const k of ['twins', 'notwins', 'clones']) put(k); for (const k of [2, 1, 0]) put('ladder', k); if (many) put('link'); if (lo < 3) { put('share'); put('noshare'); put('common', 1); put('common', 2); for (const f of [0, 1, 2]) { put('only1', f); put('but1', f); } }
    if (counts) { for (let k = 2; k <= 4 * hi; k++) { put('sum', k); put('many', k); } put('even', 0); put('even', 1); for (const d of [1, -1, 2, -2]) put('step', d); put('apart', 1); put('apart', 2); put('double', 1); put('double', -1); for (const k of [0, 1]) { put('corner', k); for (const d of [1, -1]) put('sized', k, d); } put('corners'); }
    V.forEach(([f, v], i) => V.forEach(([g, u], j) => {
      if (f !== g) { put('must', f, v, g, u); if (j > i) for (const k of ['both', 'noboth', 'allboth']) if (g < 3) put(k, f, v, g, u); for (const a of f === 3 ? [] : vals(f)) if (a !== v) put('orders', g, u, f, v, a); }
      if (f !== g && f < 3 && g < 3) { put('ifhas', f, v, g, u); put('ifnext', f, v, g, u); put('ifend', f, v, g, u); if (hi < 4) for (const b of vals(g)) for (const [x, y] of [[0, 1], [1, 0], [1, 1]]) put('orderx', f, v, g, u, x, b, y); }
      if (j > i) { for (const k of ['and', 'or', 'never', 'xor', 'next']) put(k, f, v, g, u); if (f === g) put('tie', f, v, u); }
      put('before', f, v, g, u); for (const k of spots) for (const l of spots) if (k !== l) { put('ifat', k, f, v, l, g, u); if (k < l) { put('atat', k, f, v, l, g, u); put('iff', k, f, v, l, g, u); } }
    }));
    if (late && many) {
      const X = V.filter(([f]) => f < 3); for (const [f, v] of X) { put('feud', f, v); put('twos', f, v); put('block', f, v); put('duos', f, v); put('half', f, v); put('edge', f, v); for (const u of vals(f)) if (u !== v) put('more', f, v, u); for (const z of [1, 2]) if (z !== f) for (const d of [1, -1]) { put('notboss', z, d, f, v); put('bosses', z, d, f, v); } if (lo < hi) for (let k = 1; k < lo; k++) put('but', f, v, k); if (counts) for (const k of ['points', 'counts', 'pointone', 'pointfirst', 'pointlast', 'pointrun', 'pointnot', 'pointleast', 'pointback']) put(k, f, v); for (let k = 1; k < hi; k++) { put('notk', f, v, k); if (k < hi - 1) { put('few', f, v, k); put('gap', f, v, k); } } for (let i = 1; i < lo - 1; i++) { put('kth', i, f, v); put('notkth', i, f, v); } }
      for (const f of [0, 1, 2]) { put('major', f); put('evens', f); put('once', f); put('paired', f); for (let k = 2; k < hi; k++) { put('kindsmost', f, k); put('kindsleast', f, k); } if (counts) { put('pointodd', f); put('pointelse', f); put('pointlike', f); } if (f) { if (lo > 2) for (const d of [1, -1]) for (const k of [0, 1]) put('wheelin', f, d, k); if (lo === hi) for (const d of [1, -1]) for (const i of [0, hi - 1]) put('low', f, d, i); put('wheels', f); put('climb', f, 1); put('climb', f, -1); put('climbs', f); put('bump', f, 1); put('bump', f, -1); } put('unlike', 0, f); put('unlike', 1, f); put('alt', f); put('turn', f); put('blocks', f); put('pairor', f); for (let k = 2; k < hi; k++) put('turns', f, k); if (f) { put('wheel', f, 1); put('wheel', f, -1); put('near', f); } }
      X.forEach(([f, v], i) => X.forEach(([g, u], j) => { if (i === j) return; if (!f || !g) put('left', f, v, g, u); put('meets', f, v, g, u); for (const k of ['follow', 'ahead', 'nextto', 'along']) put(k, f, v, g, u); if (i < j) put('shuns', f, v, g, u); }));
    }
    return kept[key] = L.map((r, i) => ({ r, w: R.weight(r), t: test(r), odd: !!K[r[0]].odd || (many && r[0] === 'ifat') || (r.length > 4 && r.includes(3) && R.tell(r, hi).split(' ').length > 10), i })).sort((a, b) => a.w - b.w || a.i - b.i);
  };
  const lib = d => R.library([...new Set(d.ins.concat(d.outs, d.news || []).map(c => c.length))].sort(), d.most > 1, R.late(d.rule));

  const sieve = {}, sieved = (two, counts, looks) => {
    const key = `${two}.${counts}.${looks}`, L = two ? [['coupleall'], ['couplenum']] : []; if (sieve[key]) return sieve[key];
    for (const f of looks) { L.push(['uniform', f]); if (two) { L.push(['couples', f, 1], ['couples', f, -1], ['couplesame', f], ['onemoreof', 0, f], ['onemoreof', 1, f]); for (const g of looks) if (g !== f) L.push(['couplex', f, g]); } for (const v of vals(f)) { L.push(['runmost', f, v], ['runsome', f, v]); for (const u of vals(f)) if (u !== v) L.push(['onebut', f, v, u]); if (counts) for (const g of looks) if (g !== f) L.push(['pointtwin', f, v, g]); } }
    return sieve[key] = L.map(r => ({ r, w: R.weight(r), t: test(r), odd: true }));
  };
  /** The readings of the last sieve for this board, without its own rule. A look that is the same on all its cards tells nobody anything. */
  const after = d => { const all = d.ins.concat(d.outs).flat(); return sieved(!!d.two, d.most > 1, [0, 1, 2].filter(f => all.some(p => p[f] !== all[0][f]))).filter(q => !TR.same(q.r, d.rule)); };
  /** One of them that fits every card on the board and says something else about the new ones, or, where a card is built, about some card one step away from those that are there. */
  function second(it) {
    const d = it.data, l = after(d).filter(q => d.ins.every(c => q.t(c)) && d.outs.every(c => !q.t(c))); if (!l.length) return null;
    const step = c => c.flatMap((p, i) => [0, 1, 2].flatMap(f => vals(f).filter(v => v !== p[f]).map(v => c.map((x, j) => j === i ? x.map((y, g) => g === f ? v : y) : x)))), all = d.news || d.ins.concat(d.outs, [d.card], step(d.card), d.ins.flatMap(step));
    return l.find(q => all.some(c => !!q.t(c) !== R.fits(d.rule, c))) || null;
  }

  /* ---------- the player's cards ---------- */
  const made = d => d.lock !== undefined, goes = (d, c) => R.fits(d.rule, c), copy = c => c.map(p => p.slice());
  const change = (c, b) => { const x = copy(c); if (b) x[b.i][b.f] = b.v; return x; };
  /** The one thing in which two cards differ, or null if it is none or more than one. */
  const between = (a, b) => { const l = []; a.forEach((p, i) => p.forEach((v, f) => { if (b[i][f] !== v) l.push({ i, f, v: b[i][f] }); })); return l.length === 1 ? l[0] : null; };
  const inOrder = d => { const l = []; for (let k = 0; k < Math.max(d.ins.length, d.outs.length); k++) { if (d.ins[k]) l.push({ id: 'i' + k, c: d.ins[k], t: true }); if (d.outs[k]) l.push({ id: 'o' + k, c: d.outs[k], t: false }); } return l; };
  /** Would somebody with this rule give this answer? */
  const says = (d, q, a) => made(d) ? !!a[1] && q.t(a[0]) && !q.t(a[1]) : a.every((s, i) => q.t(d.news[i]) === !!s);
  const rule = r => ({ r, w: R.weight(r), t: test(r) });
  /** May this rule be quoted? In a puzzle with groups "exactly one circle" could mean one group or one figure. */
  const speaks = (d, q) => !q.odd && !(d.most > 1 && ['exact', 'two', 'most', 'tie', 'none', 'twins', 'notwins', 'len', 'long', 'twos'].includes(q.r[0]));
  /** Why this answer? right · heavier: a rule fits every card and gives this answer, but the true one is simpler · breaks: a light rule gives this answer and is wrong about one or two cards
      (r: the rule, stop: the first card it gets wrong) · none: nothing simple does. Nobody knows what the player had in mind: the app says that a rule gives this answer, never that it was theirs. */
  function reason(it, a) {
    const d = it.data, L = inOrder(d); if (P.judge(it, a).right) return { end: 'right' };
    const own = R.weight(d.rule), test = q => { let n = 0, stop = -1; L.forEach((x, i) => { if (q.t(x.c) === x.t) n++; else if (stop < 0) stop = i; }); return { r: q.r, n, stop, w: q.w }; };
    let fit = null, best = null; for (const q of lib(d)) {
      if (q.w > 7 || (fit && q.w > 3.5)) break; if (!says(d, q, a)) continue; const x = test(q);
      if (x.stop < 0) { if (q.w > own && (!fit || !fit.talk && speaks(d, q))) fit = Object.assign(x, { talk: speaks(d, q) }); }
      else if (q.w <= 3.5 && speaks(d, q) && x.n >= L.length - 2 && (!best || x.n - 1.3 * x.w > best.n - 1.3 * best.w)) best = x;
    }
    if (fit) return Object.assign({ end: 'heavier' }, fit);
    if (d.door) { const q = rule(d.door); if (says(d, q, a)) return Object.assign({ end: 'breaks' }, test(q)); }
    if (!made(d) && a.filter((x, i) => !!x !== goes(d, d.news[i])).length === 1) return { end: 'none' };      // most likely a slip: the card itself is shown, not a rule
    return best ? Object.assign({ end: 'breaks' }, best) : { end: 'none' };
  }

  /* ---------- drawing ----------
     Two grounds side by side: IN has a fence around it, OUT is open. New cards wait on the fence and glide to one side. All figures of a board have one scale, because size is something one looks at. */
  let last = { w: 336, h: 330 };                                       // the box the plate was last drawn for: a run draws into the same cards
  const GAP = 0.45, STEP = [0.42, 0.69, 1];                                         // small, medium, big, as in the world: single figures stand on one line
  /** On a small board the steps of a group are closer together, so that a small one still shows its stripes. */
  const steps = u => u < 22 ? [0.62, 0.81, 1] : STEP;
  /** How many can stand at this place at most: at the locked place nobody changes the number, and where only single ones ever stand they are drawn bigger. (Held back: single ones on the board are drawn big everywhere; a group that the player puts there gets smaller.) */
  const crowdAt = (d, i) => i === d.lock || R.late(d.rule) ? Math.max(...d.ins.concat(d.outs, [d.card]).map(c => c[i][3])) : d.most;
  function geometry(d, box) {
    const wide = !!box.wide, w = Math.min(box.w, 500), rows = Math.max(d.ins.length, d.outs.length), big = box.h > 430, lane = wide ? 8 : 12, pad = 5, cw = Math.floor((w - lane) / 2) - 2 * pad, build = made(d), stack = build && (cw - 9) / d.n < 36;
    const gap = big ? 7 : box.h < 290 ? 2 : 3, head = big ? 24 : 16, between = big ? 16 : 6, low = build ? (big ? 20 : 14) : 0, more = build ? (stack ? 2 : 1) : d.news.length, least = build ? 42 : 36, space = box.h - head - pad - between - more * low - gap * (rows + more - 2) - 1;
    // the rows of the board and the player's rows share the height; what the player taps never gets lower than `least`
    const hn = Math.max(least, Math.min(build ? 92 : 64, Math.floor(space / (rows / (build ? 1.45 : 1.06) + more)))); const h = Math.max(24, Math.min(build ? 62 : 60, Math.floor((space - more * hn) / rows))), mw = stack ? w - 2 * pad : cw;
    const y0 = head, y1 = y0 + rows * (h + gap) - gap + between, H = y1 + more * (hn + low + gap) - gap + pad;
    const slot = (a, b, m) => m > 2 ? Math.max(Math.min(a / m, b), Math.min(a / 2, b / 2)) : Math.min(a / m, b), room = m => Math.floor(Math.min(50, slot((cw - 6) / (d.n + (d.two ? GAP : 0)), h - 9, m) * (d.most > 1 ? 0.9 : 0.96))), unit = room(d.most), many = d.most > 1 ? Array.from({ length: d.n }, (_, i) => crowdAt(d, i)) : null;
    return { w, H, cw, h, hn, mw, gap, lane, pad, y0, y1, low, stack, unit, many, units: many && many.map(m => Math.min(room(m), unit * 2)), big, wide, x: side => side ? pad : w - pad - cw, mid: Math.round((w - cw) / 2) };
  }
  const f1 = x => String(Math.round(x * 10) / 10), OK = '<i class="sort-ok"><svg viewBox="0 0 24 24"><path d="m5 13 5 5L19 7"/></svg></i>';
  /** Where the figures of a card stand: [x, width] each. */
  const stand = (d, g, c, w, own) => { const e = d.two ? GAP : 0, pw = Math.min((w - 6) / (d.n + e), d.most > 1 ? 120 : Math.max(g.unit * 1.5, own ? 44 : 0)), x = (w - pw * (c.length + e)) / 2; return c.map((_, i) => [x + (i + (i > 1 ? e : 0)) * pw, pw]); };
  /** What a card does once the rule is known: water stands in the hole, the scales tip, the little one holds two hands. { back, front, turn, dry: the walls, water doesn't get into them } or null. */
  function act(d, g, c, s, w, h, hh, yes) {
    const [k, f, dir] = d.rule, x = i => s[i][0] + s[i][1] / 2; if (K[k].late) return trace(d.rule, c, s, x, h, yes); const size = i => g.unit * STEP[c[i][2]], ground = 2 + hh / 2 + g.unit / 2, y = i => ground - size(i) / 2;
    if ((k === 'same' || k === 'up') && f === 3 && c.length === 2) return { turn: Math.sign(c[1][3] - c[0][3]) * 4, front: `<path class="sort-beam" d="M${f1(x(0) - s[0][1] * 0.42)} ${f1(h - 7)}H${f1(x(1) + s[1][1] * 0.42)}"/>`, foot: true, back: `<path class="sort-foot" d="M${f1(w / 2)} ${f1(h - 6.5)}l5 6h-10z"/>` };
    if (f !== 2 || dir < 0 || !(k === 'valley' ? yes : k === 'flat' && !yes)) return null; const [a, i, b] = R.on(d.rule, c);
    if (d.n === 3) return { front: `<path class="sort-hand" d="M${f1(x(a) + size(a) * 0.4)} ${f1(y(a))}L${f1(x(i) - size(i) * 0.4)} ${f1(y(i))}M${f1(x(i) + size(i) * 0.4)} ${f1(y(i))}L${f1(x(b) - size(b) * 0.4)} ${f1(y(b))}"/>` };
    const foot = i => { const k = [0, 0.46, 0.5, 0][c[i][0]] * size(i); return k ? `<path class="sort-dry" fill="currentColor" d="M${f1(x(i) - k)} ${f1(ground - size(i) * 0.12)}h${f1(2 * k)}V${f1(ground + 1)}h${f1(-2 * k)}z"/>` : ''; };      // squares and triangles don't reach the ground line
    return { dry: [a, b], back: `<path class="sort-water" d="M${f1(x(a))} ${f1(ground - Math.min(size(a), size(b)) * 0.8)}H${f1(x(b))}V${f1(ground)}H${f1(x(a))}z"/>${foot(a)}${foot(b)}` };
  }
  /** The same for the rules that are held back, along the lower edge: an arrow from the one that goes first · two and two joined, the one left over dotted · a post where it changes · a dot for every step. */
  function trace(r, c, s, x, h, yes) {
    const k = r[0], y = f1(h - 4.5), bar = i => `M${f1(s[i][0] + s[i][1] * 0.2)} ${y}h${f1(s[i][1] * 0.6)}`, draw = (p, no) => p ? `<path class="sort-bar${no ? ' sort-no' : ''}" d="${p}"/>` : '', l = R.on(r, c);
    if (k === 'turn' && l.length < c.length) return { foot: true, front: draw(borders(c, r[1]).map(i => `M${f1(s[i][0])} 4V${f1(h - 6)}`).join(''), !yes) };
    if (k === 'twos') return !num(c, r[1], r[2]) ? { foot: true } : { foot: true, front: draw(l.filter((_, i) => i % 2).map((b, i) => `M${f1(x(l[2 * i]))} ${y}H${f1(x(b))}`).join('')) + (yes ? '' : draw(bar(l[l.length - 1]), true)) };
    if (k === 'couples') return { foot: true, front: [0, 2].map(i => draw(`M${f1(x(i))} ${y}H${f1(x(i + 1))}`, !alike(c, i, r[1]))).join('') };
    if (k === 'left' && yes) return { foot: true, front: draw(`M${f1(x(l[0]))} ${y}H${f1(x(l[1]))}m-4-3 4 3-4 3`) };
    if (k === 'points' && l.length > 1) return { foot: true, front: draw(l.map(bar).join('') + c.map((_, i) => i && i < l[1] ? `M${f1(x(i))} ${y}h.1` : '').join(''), !yes) };
    return null;
  }
  /** The inside of a card. o: { bar: figures with a line under them, yes: the line is whole, else broken, ok: a tick, mine: the bars belong to a player's rule, not to the true one } */
  function face(d, g, c, w, h, o) {
    o = o || {}; const words = o.bar && !o.mine && h > 40 ? R.notes(d.rule, c) : null, s = stand(d, g, c, w, o.own), hh = h - (words ? 15 : 7);
    const fig = (p, i, cls) => `<g${cls || ''} transform="translate(${f1(s[i][0])} ${f1(2 + (d.most > 1 ? 0 : g.unit * (1 - STEP[p[2]]) / 2))})">${g.many ? W.marks([p[0], p[1], 2, p[3]], { w: s[i][1], h: hh }, { most: g.many[i], max: g.units[i] * steps(g.units[i])[p[2]] }) : W.marks(p, { w: s[i][1], h: hh }, { most: 1, max: g.unit })}</g>`; let m = c.map((p, i) => fig(p, i)).join('');
    const a = o.bar && !o.mine ? act(d, g, c, s, w, h, hh, o.yes) : null;
    if (d.two) m += `<path class="sort-mid" d="M${f1(w / 2)} ${f1(h * 0.2)}V${f1(h * 0.8)}"/>`;
    if (d.most > 1) m += s.slice(1).map(q => `<path class="sort-mid" d="M${f1(q[0])} ${f1(h * 0.24)}V${f1(h * 0.76)}"/>`).join('');
    if (a) m = `${a.back || ''}${(a.dry || []).map(i => fig([c[i][0], 2, c[i][2], c[i][3]], i, ' class="sort-dry"')).join('')}<g${a.turn ? ` transform="rotate(${a.turn} ${f1(w / 2)} ${f1(h - 7)})"` : ''}>${m}${a.front || ''}</g>`;
    if (words) m += words.map(([i, t]) => `<text class="sort-word${o.yes ? '' : ' sort-no'}" x="${f1((s[i][0] + s[i + 1][0] + s[i + 1][1]) / 2)}" y="${f1(h - 2.5)}" text-anchor="middle">${t}</text>`).join('');
    else if (o.bar && !(a && a.foot)) m += `<path class="sort-bar${o.yes ? '' : ' sort-no'}" d="${o.bar.map(i => `M${f1(s[i][0] + s[i][1] * 0.2)} ${f1(h - 4.5)}h${f1(s[i][1] * 0.6)}`).join('')}"/>`;
    return `<svg class="fig" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-hidden="true">${m}</svg>${o.ok ? OK : ''}`;
  }
  const put = (x, y, w, h) => `left:${Math.round(x)}px;top:${Math.round(y)}px;width:${Math.round(w)}px;height:${Math.round(h)}px`;
  const sayCard = c => c.map(p => W.say(p)).join(', ');
  function shown(d, g, w) {                                             // the cards on the board, in and out
    const o = c => w.done || w.told ? { bar: R.on(d.rule, c), yes: goes(d, c) } : null;
    return [[d.ins, 1, 'i'], [d.outs, 0, 'o']].map(([l, side, id]) => l.map((c, k) => `<div class="sort-card" data-at="${id}${k}" style="${put(g.x(side), g.y0 + k * (g.h + g.gap), g.cw, g.h)}">${face(d, g, c, g.cw - 3, g.h - 3, o(c))}</div>`).join('')).join('');
  }
  function newcomers(d, g, w) {
    const open = !w.done && !w.told;
    return d.news.map((c, k) => { const s = w.side[k], y = g.y1 + k * (g.hn + g.gap), x = s === null ? g.mid : g.x(s), spot = side => `<button class="sort-spot sort-${side ? 'in' : 'out'}" data-do="${side ? 'i' : 'o'}${k}" aria-label="New card ${k + 1}: ${side ? 'in' : 'out'}" style="${put(g.x(side), y, g.cw, g.hn)}">${side ? 'in' : 'out'}</button>`;
      return (open ? spot(1) + spot(0) : '') + `<button class="sort-card sort-new${s === null ? '' : ' sort-set'}${w.at === k ? ' sort-now' : ''}" data-do="n${k}" data-at="n${k}" data-k="n${k}" aria-label="New card ${k + 1}: ${sayCard(c)}" style="${put(x, y, g.cw, g.hn)}">${face(d, g, c, g.cw - 3, g.hn - 3, w.done || w.told ? { bar: R.on(d.rule, c), yes: goes(d, c), ok: true } : null)}</button>`; }).join('');
  }
  /** The player's own card: every figure can be tapped, the fixed one has a lock. */
  function mine(d, g, w, two) {
    const c = two ? change(w.a, w.b) : w.a, live = !w.done && !w.told && w.step === (two ? 2 : 1), W0 = g.mw - 3, H0 = g.hn - 3, s = stand(d, g, c, W0, true), x = g.stack ? g.pad : g.x(two ? 0 : 1), y = g.y1 + g.low + (g.stack && two ? g.hn + g.low + g.gap : 0), end = w.done || w.told;
    const spots = c.map((p, i) => i === d.lock ? `<span class="sort-lock" style="left:${f1(s[i][0])}px;width:${f1(s[i][1])}px"><svg viewBox="0 0 12 14"><path d="M3.200 6.500V4.200a2.800 2.800 0 0 1 5.600 0v2.300"/><rect x="1.300" y="6.300" width="9.400" height="7" rx="1.600"/></svg></span>` : live ? `<button class="sort-fig${w.at === i ? ' sort-on' : ''}" data-do="p${i}" aria-pressed="${w.at === i}" aria-label="Figure ${i + 1}: ${W.say(p)}" style="left:${f1(s[i][0])}px;width:${f1(s[i][1])}px"></button>` : '').join('');
    const ring = two && w.b ? `<span class="sort-ring" style="left:${f1(s[w.b.i][0])}px;width:${f1(s[w.b.i][1])}px"></span>` : '';
    return `<div class="sort-card sort-mine${live ? ' sort-live' : ''}" data-at="${two ? 'b' : 'a'}" data-k="${two ? 'b' : 'a'}" style="${put(x, y, g.mw, g.hn)}">${face(d, g, c, W0, H0, Object.assign({ own: true }, end ? { bar: R.on(d.rule, c), yes: goes(d, c), ok: true } : null))}${spots + ring}</div>`;
  }
  function builder(d, g, w) {
    const x2 = g.stack ? g.pad : g.x(0), y1 = g.y1, y2 = g.stack ? g.y1 + g.hn + g.low + g.gap : g.y1, two = w.step === 2 || w.done || w.told, lab = (n, t, x, y, on) => `<span class="sort-lab${on ? ' sort-on' : ''}" style="left:${x}px;top:${y}px;width:${g.mw}px;height:${g.low}px"><b>${n}</b>${t}</span>`;
    return lab(1, 'goes in', g.pad, y1, w.step === 1) + lab(2, 'stays out', x2, y2, w.step === 2) +
      (two ? '' : `<div class="sort-wait" style="${put(x2, y2 + g.low, g.mw, g.hn)}"></div><div class="sort-card sort-hidden" data-k="b" style="${put(g.pad, y1 + g.low, g.mw, g.hn)}"></div>`) + mine(d, g, w, false) + (two ? mine(d, g, w, true) : '');
  }
  const board = (d, w, box) => { const g = geometry(d, box), ph = (g.stack ? g.y1 - 4 : g.H); return `<div class="sort-board${g.big ? ' sort-big' : ''}${w.done ? ' sort-won' : ''}" style="width:${g.w}px;height:${g.H}px"><div class="sort-pen" style="${put(0, 0, g.cw + 2 * g.pad, ph)}"></div><b class="sort-head sort-in" style="width:${g.cw + 2 * g.pad}px;height:${g.y0}px">IN</b><b class="sort-head sort-out" style="width:${g.cw + 2 * g.pad}px;height:${g.y0}px">OUT</b>${shown(d, g, w)}${made(d) ? builder(d, g, w) : newcomers(d, g, w)}</div>`; };

  /* ---------- the lower part ---------- */
  const keysOf = () => TR.places.missing;                               // the figure keys are those of Missing piece
  const caption = (t, cls) => `<p class="sort-cap${cls ? ' sort-' + cls : ''}">${t}</p>`;
  function tools(it, w) {
    const d = it.data;
    if (w.done || w.told) return `<div class="sort-tools${made(d) ? ' sort-keys' : ''}" data-at="cap">${caption(cap(R.tell(d.rule, d.n)) + '.', 'real')}</div>`;
    if (!made(d)) return `<div class="sort-tools" data-at="cap">${w.at === null ? '<p class="sort-hint">Tap a card to send it to the other side.</p>' : `<button class="key sort-go" data-do="in"><svg viewBox="0 0 24 24"><path d="M20 12H5M11 6l-6 6 6 6"/></svg>In</button><button class="key sort-go" data-do="out">Out<svg viewBox="0 0 24 24"><path d="M4 12h15M13 6l6 6-6 6"/></svg></button>`}</div>`;
    const c = w.step === 2 ? change(w.a, w.b) : w.a, html = keysOf().tools(null, { p: c[w.at] });
    return `<div class="sort-tools sort-keys" data-at="cap">${d.most > 1 ? html : html.replace(/<button class="key" data-do="count\d"[^]*?<\/button>/g, '').replace('<div></div>', `<div class="sort-hint">${w.step === 2 ? 'Change one thing on the copy.' : 'Tap a figure on your card, then change it.'}</div>`)}</div>`;
  }

  const Num = ['', 'One', 'Two', 'Three', 'Four'], isare = n => n === 1 ? 'is' : 'are';
  const P = TR.place({
    id: 'sort', name: 'In or out', version: 1, ruleFits: true, R, reason, between, change, inOrder, lib, after, second, made,
    how: 'One rule decides what goes in and what stays out. Send each new card to its side. Higher up you build the cards: tap a figure on yours and change it with the keys. The one with the lock stays as it is.',
    levels: ['Two that fit together', 'Who stands where', 'One is different', 'Build your own', 'Never both, never none', 'The first one decides'],
    ideas: [], script: {}, controls: () => null,

    start: it => made(it.data) ? { a: copy(it.data.card), b: null, step: 1, at: it.data.card.findIndex((_, i) => i !== it.data.lock) } : { side: it.data.news.map(() => null), at: 0 },
    plate(it, w, box) { last = box; return board(it.data, w, box); },
    tools,
    toolsHeight: (it, v) => made(it.data) ? v.wide ? 106 : 112 : 62,
    tap(it, w, id) {
      const d = it.data, m = /^([a-z]+)(\d?)$/.exec(id), k = m && m[2] !== '' ? +m[2] : -1; if (!m || w.done || w.told) return w;
      if (!made(d)) {
        const next = side => { for (let i = 1; i <= side.length; i++) { const j = ((w.at || 0) + i) % side.length; if (side[j] === null) return j; } return null; };
        const send = (j, s) => { if (w.side[j] === s && w.at !== j) return w; const side = w.side.slice(); side[j] = s; return { side, at: j === w.at || w.at === null ? next(side) : w.at }; };
        if (id === 'in' || id === 'out') return w.at === null ? w : send(w.at, id === 'in' ? 1 : 0);
        if (k < 0 || k >= d.news.length) return w;
        if (m[1] === 'i' || m[1] === 'o') return send(k, m[1] === 'i' ? 1 : 0);
        if (m[1] === 'pick') return w.at === k ? w : { side: w.side, at: k };
        return m[1] !== 'n' ? w : w.side[k] === null ? (w.at === k ? w : { side: w.side, at: k }) : send(k, 1 - w.side[k]);
      }
      if (id === 'main') { if (w.step === 2) return w; const b = w.b && w.a[w.b.i][w.b.f] !== w.b.v ? w.b : null; return { a: w.a, b, step: 2, at: b ? b.i : w.at, fixed: true }; }
      const free = d.card.map((_, i) => i).filter(i => i !== d.lock), turn = s => free[(free.indexOf(w.at) + s + free.length) % free.length], go = i => i === w.at ? w : Object.assign({}, w, { at: i });
      if (id === 'left' || id === 'right') return go(turn(id === 'left' ? -1 : 1)); if (m[1] === 'p') return free.includes(k) ? go(k) : w;
      const f = W.names.indexOf(m[1]), v = k; if (f < 0 || v < W.lo[f] || v > W.hi[f] || (f === 3 && v > (d.most > 1 ? 4 : 1))) return w;
      if (w.step === 1) { if (w.a[w.at][f] === v) return w; const a = copy(w.a); a[w.at][f] = v; return Object.assign({}, w, { a }); }
      const now = change(w.a, w.b)[w.at][f]; if (now === v) return w; return Object.assign({}, w, { b: w.a[w.at][f] === v ? null : { i: w.at, f, v } });      // only one thing can differ from the first card: the next change takes the last one back
    },
    main(it, w) {
      const d = it.data; if (!made(d)) return { label: 'Check', ready: !w.side.includes(null), final: true, why: `${Num[w.side.filter(s => s === null).length]} ${w.side.filter(s => s === null).length === 1 ? 'card has' : 'cards have'} no side yet.` };
      return w.step === 1 ? { label: 'Next', ready: !TR.same(w.a, d.card), final: false, why: 'Change your card first.' } : { label: 'Check', ready: !!w.b, final: true, why: 'Change one thing on the second card.' };
    },
    value: (it, w) => made(it.data) ? [copy(w.a), w.b ? change(w.a, w.b) : null] : w.side.slice(),
    fill(it, a) { const d = it.data; if (!made(d)) return { side: a.slice(), at: null }; const b = a[1] ? between(a[0], a[1]) : null; return { a: copy(a[0]), b, step: 2, at: b ? b.i : d.card.findIndex((_, i) => i !== d.lock) }; },
    judge(it, a) {
      const d = it.data; if (!made(d)) return { right: a.length === d.news.length && a.every((s, i) => s !== null && !!s === goes(d, d.news[i])) };
      const b = a[1] && between(a[0], a[1]); return { right: !!b && b.i !== d.lock && TR.same(a[0][d.lock], d.card[d.lock]) && goes(d, a[0]) && !goes(d, a[1]) };
    },
    /** Two pairs of cards count as the same if both are right, or if both come from the rule behind the wrong door. */
    same(it, a, b) { if (!made(it.data)) return TR.same(a, b); const x = P.judge(it, a).right, y = P.judge(it, b).right; if (x || y) return x && y; const q = it.data.door && rule(it.data.door); return TR.same(a, b) || (!!q && says(it.data, q, a) && says(it.data, q, b)); },
    keys(it, w) {
      if (!made(it.data)) { const k = { ArrowLeft: 'in', ArrowRight: 'out' }; it.data.news.forEach((_, i) => { k[i + 1] = 'pick' + i; }); return k; }
      return Object.assign({}, keysOf().keys(null, { p: (w.step === 2 ? change(w.a, w.b) : w.a)[w.at] }), { ArrowLeft: 'left', ArrowRight: 'right' });
    },

    run(it, a, w) {
      const d = it.data, g = geometry(d, last), L = inOrder(d), q = reason(it, a), build = made(d), steps = [], show = (x, o) => face(d, g, x.c, g.cw - 3, g.h - 3, o), tick = (x, t) => steps.push({ at: x.id, show: show(x, { ok: true, mine: true, bar: R.on(q.r, x.c), yes: R.fits(q.r, x.c) }), ok: true, t });
      if (q.end === 'right') {
        const o = c => ({ bar: R.on(d.rule, c), yes: goes(d, c) }); steps.push({ at: 'cap', show: caption(cap(R.tell(d.rule, d.n)) + '.', 'real'), ok: true, t: 0 });
        L.forEach(x => steps.push({ at: x.id, show: show(x, o(x.c)), ok: true, t: +x.id[1] }));
        if (build) [0, 1].forEach(k => steps.push({ at: k ? 'b' : 'a', show: face(d, g, a[k], g.mw - 3, g.hn - 3, Object.assign(o(a[k]), { ok: true, own: true })), ok: true, t: 'm' + k }));
        else d.news.forEach((c, k) => steps.push({ at: 'n' + k, show: face(d, g, c, g.cw - 3, g.hn - 3, Object.assign(o(c), { ok: true })), ok: true, t: 'n' + k }));
        return { end: 'right', say: d.right, steps, work: Object.assign(P.fill(it, a), { done: true }) };
      }
      // a first card that doesn't go in is the first thing to change; if it does, only the copy is open
      const off = build ? !goes(d, a[0]) ? 0 : 1 : -1, back = build && off === 0 ? { work: { a: copy(a[0]), b: w && w.b || between(a[0], a[1]), step: 1, at: w && w.at !== undefined ? w.at : P.start(it).at } } : {};
      const off_ = build ? 0 : a.filter((x, i) => !!x !== goes(d, d.news[i])).length, part = off ? 'The second one still goes in.' : 'The first one stays out.';
      if (q.end === 'none') {
        if (build) return Object.assign({ end: 'none', say: `${part} No simple rule that fits says otherwise.`, steps: [{ at: 'cap', show: caption(part, 'real'), ok: false }, { at: off ? 'b' : 'a', show: null, ok: false }] }, back);
        const one = off_ === 1 ? a.findIndex((x, i) => !!x !== goes(d, d.news[i])) : -1, text = `${Num[off_]} ${isare(off_)} off.`;      // a slip on one card: that card lights up
        return { end: 'none', say: `No simple rule that fits the cards above says that. ${text}`, steps: [{ at: 'cap', show: caption(one < 0 ? `${Num[off_]} new cards are on the wrong side.` : 'This one is on the wrong side.', 'real'), ok: false }].concat(one < 0 ? [] : [{ at: 'n' + one, show: null, ok: false }]) };
      }
      const name = q.end === 'heavier' && !q.talk ? '' : R.tell(q.r, d.n), upto = q.end === 'heavier' ? L.length : q.stop, from = Math.max(0, upto - 6);
      if (name) { steps.push({ at: 'cap', show: caption(`${q.end === 'heavier' ? 'This fits, too' : 'Your answers say'}: <b>${name}</b>.`, 'own'), ok: true, t: 'cap' }); L.slice(from, upto).forEach((x, i) => tick(x, 's' + i)); }
      if (q.end === 'heavier') return Object.assign({ end: 'heavier', say: 'That fits too. A simpler rule gives something else.', steps }, back);
      const x = L[q.stop];
      if (build) steps.push({ at: 'cap', show: caption(part, 'real'), ok: false, t: 'end' }, { at: off ? 'b' : 'a', show: null, ok: false, t: 'end' });
      steps.push({ at: x.id, show: show(x, { mine: true, bar: R.on(q.r, x.c), yes: R.fits(q.r, x.c) }), ok: false, t: 'end' });
      return Object.assign({ end: 'breaks', say: `“${cap(name)}”? But this one ${x.t ? 'is in' : 'stays out'}.`, steps }, back);
    },
    tell(it) {
      const d = it.data, g = geometry(d, last), steps = [], o = c => ({ bar: R.on(d.rule, c), yes: goes(d, c) }), w = Object.assign(P.fill(it, it.answer), { told: true });
      inOrder(d).forEach(x => steps.push({ at: x.id, show: face(d, g, x.c, g.cw - 3, g.h - 3, o(x.c)), ok: true, t: +x.id[1] }));
      if (made(d)) ['a', 'b'].forEach((id, k) => steps.push({ at: id, show: face(d, g, it.answer[k], g.mw - 3, g.hn - 3, Object.assign(o(it.answer[k]), { ok: true, own: true })), ok: true, t: id }));
      else d.news.forEach((c, k) => steps.push({ at: 'n' + k, show: face(d, g, c, g.cw - 3, g.hn - 3, Object.assign(o(c), { ok: true })), ok: true, t: 'n' + k }));
      return { say: d.why, steps, work: w };
    },
    refuted(it, a) { const q = reason(it, a); return q.end === 'breaks' ? { at: inOrder(it.data)[q.stop].id } : null; },
    why: it => it.data.why,
    words(it, w) {
      const d = it.data, one = c => d.two ? `${sayCard(c.slice(0, 2))}; ${sayCard(c.slice(2))}` : sayCard(c), list = l => l.map(c => `[${one(c)}]`).join(' '), base = `${d.two ? 'Two couples on every card. ' : ''}In: ${list(d.ins)}. Out: ${list(d.outs)}. `;
      if (!made(d)) return base + 'New: ' + d.news.map((c, i) => `${i + 1} [${one(c)}] ${w.side[i] === null ? 'no side yet' : w.side[i] ? 'in' : 'out'}`).join(', ') + '.';
      return base + `Your card: [${sayCard(w.a)}], figure ${d.lock + 1} is fixed. ` + (w.step === 2 ? `The copy: [${sayCard(change(w.a, w.b))}], ${w.b ? 'one thing changed' : 'nothing changed yet'}.` : '');
    },
    /** States in the middle of a puzzle: half of the cards sent · the copy with one change · after the right answer. */
    looks(it) { const a = it.answer; if (!made(it.data)) return [{ side: a.map((s, i) => i < 2 ? s : null), at: 2 }, Object.assign(P.fill(it, a), { done: true })]; const w = P.fill(it, a); return [{ a: w.a, b: null, step: 1, at: w.at }, { a: w.a, b: null, step: 2, at: w.at }, Object.assign(P.fill(it, a), { done: true })]; },
    thumb(it, box) {
      const d = it.data, more = made(d) ? [[it.answer[0]], [it.answer[1]]] : [d.news.filter((_, i) => it.answer[i]), d.news.filter((_, i) => !it.answer[i])], side = (l, own, x) => { const all = own.slice(0, 1).concat(l).slice(0, 3); return all.map((c, k) => { const pw = Math.min(70 / d.n, 24), h = 19; return `<g transform="translate(${f1(x + 39 - pw * c.length / 2)} ${11 + k * 20})">${c.map((p, i) => `<g transform="translate(${f1(i * pw)} 0)">${W.marks(p, { w: pw, h }, { most: d.most, max: 17 })}</g>`).join('')}</g>`; }).join(''); };
      return `<svg viewBox="0 0 160 72" width="${box.w}" height="${box.h}" aria-hidden="true"><rect x="1" y="1" width="77" height="70" rx="8" fill="none" stroke="currentColor" stroke-width="1.8"/><text x="39" y="9" font-size="7.500" font-weight="700" text-anchor="middle">IN</text><text x="121" y="9" font-size="7.500" font-weight="700" text-anchor="middle">OUT</text>${side(d.ins, more[0], 1)}${side(d.outs, more[1], 82)}</svg>`;
    }
  });
})();
