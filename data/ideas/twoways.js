/* The ideas of Two ways: each one is a reason why one picture can be read in two ways. Up to level 6 the player builds the other way, from level 7 on they find the picture on which the ways part.
   P.build and P.pick (js/places/twoways.js) check every puzzle: both ways fit the shown pair and end differently, and what else fits. Who holds which reading, the Voice or the player, is drawn each time. */
(function () {
  'use strict';
  const TR = globalThis.TR, W = TR.worlds.grids, P = TR.places.twoways, SIDES = W.sides, NAME = W.colours, C3 = ['b', 'o', 'g'], third = (a, b) => C3.find(c => c !== a && c !== b), Up = s => s[0].toUpperCase() + s.slice(1);
  const ACROSS = { right: ['top', 'bottom'], left: ['top', 'bottom'], top: ['right', 'left'], bottom: ['right', 'left'] }, WALL = { right: 'on the right', left: 'on the left', top: 'at the top', bottom: 'at the bottom' };

  /* ---------- trays: few and always the same ---------- */
  const PLAIN = [['mirror'], ['flip'], ['turn'], ['half']], ROWS = [['toprow'], ['leftcol']], SLIDE = ['slide', SIDES], SLIDE5 = ['slide', SIDES.concat('lamp')], GONE = ['gone', C3], GONE4 = ['gone', C3.concat('most')], TRADE = ['trade', ['bo', 'bg', 'og']], TWIN = ['twin', SIDES];
  const TRAY = {
    ink: [SLIDE, ...PLAIN, ...ROWS, ['invert']], three: [SLIDE, GONE4, ...ROWS, ['mirror'], ['flip'], ['turn'], TRADE], copy: [SLIDE, TWIN, ...PLAIN, ['invert'], ['leftcol']], colour: [SLIDE, GONE, ...PLAIN, ...ROWS], inkLamp: [SLIDE5, ...PLAIN, ...ROWS, ['invert']],
    paint: [SLIDE, GONE, ['dye', C3], TRADE, TWIN, ['mirror'], ['flip'], ['water']], lamp: [SLIDE5, ['away'], ['burn'], GONE, TRADE, ['mirror'], ['flip'], ['turn']], count: [SLIDE, ['crowd'], GONE4, ['dye', C3.concat('most')], TRADE, ['mirror'], ['flip'], ['turn']], both: [SLIDE5, ['away'], ['crowd'], ['burn'], GONE4, TRADE, ['mirror'], ['turn']],
    light: [SLIDE5, ['burn'], ['away'], GONE4, TRADE, ['mirror'], ['flip'], ['turn']], swap: [SLIDE, GONE, ['dye', C3], TRADE, ['mirror'], ['flip'], ['half'], ['turn']], dyes: [SLIDE, GONE, ['dye', C3.concat('most')], TRADE, TWIN, ['mirror'], ['flip'], ['water']], gone: [SLIDE, GONE4, ['dye', C3], TRADE, TWIN, ['mirror'], ['flip'], ['water']]
  };

  /* ---------- pictures ---------- */
  const show = (w, h, c) => Array.from({ length: h }, (_, y) => Array.from({ length: w }, (_, x) => c[x + ',' + y] || '.').join('')).join('/'), spots = z => Array.from({ length: z * z }, (_, i) => [i % z, Math.floor(i / z)]);
  const put = (c, l, signs) => { l.forEach((p, i) => { c[p.join()] = typeof signs === 'string' ? signs : signs[i]; }); return c; }, scatter = (r, z, signs) => show(z, z, put({}, r.sample(spots(z), signs.length), signs));
  const hues = (r, n, cols) => r.shuffle(Array.from({ length: n }, (_, i) => i < cols.length * 2 ? cols[i % cols.length] : r.pick(cols)));
  /** Colours in which `top` leads. by: how clearly */
  const lead = (r, n, top, by) => { const rest = r.shuffle(C3.filter(c => c !== top)); let a = Math.ceil(n / 3) + (by || 1); while (a <= Math.ceil((n - a) / 2)) a++; const l = Array(a).fill(top); for (let i = a; i < n; i++) l.push(rest[i % 2]); return l; };
  const find = (make, good, n) => { for (let i = 0; i < (n || 60); i++) { const e = make(i); if (e && good(e)) return e; } return null; }, same = (a, b) => e => P.res(a, e) === P.res(b, e), other = (a, b) => e => P.res(a, e) !== P.res(b, e);
  const text = W.text, act = (cards, t, l) => text(W.run(cards, W.parse(t, l)));
  /** Pieces packed into the corner between two walls: nothing can move to either of them. */
  const packed = (t, a, b) => { let s = t; for (let i = 0; i < 6; i++) { const n = act([['slide', a], ['slide', b]], s); if (n === s && act([['slide', a]], s) === s) return s; s = n; } return null; };
  const swap = (r, a, b) => r.chance(0.5) ? [a, b] : [b, a], q = cards => `“${W.tell(cards)}”`, Q = cards => `“${Up(W.tell(cards))}”`;
  /** The fullest wall and the fuller half are the same, so that nobody can read "fullest" in two ways. */
  const crowded = (r, z, n, side) => find(() => scatter(r, z, hues(r, n(), C3)), t => { const s = W.parse(t); return W.fullest(s) === side && W.fullerHalf(s) === side && W.most(s); }, 400);
  /** Four pictures in any order; the first one given is the right one. */
  const four = (r, right, others) => { const l = r.shuffle([[right, 1], ...others.map(e => [e, 0])]); return { opts: l.map(x => x[0]), right: l.findIndex(x => x[1]) }; };

  /* ---------- three readings of one pair ----------
     Where three ways fit the pair, the new picture is made so that one of them ends like the Voice's there (`like`), and only the third one (`mine`) ends differently: whoever has found a way that fits still has to look below. */
  const back = side => W.back[side], swapTo = side => [side === 'left' || side === 'right' ? 'mirror' : 'flip'], ink = n => Array(n).fill('#');
  /** Everything lies packed at one wall. mono: every line in one colour, so that a push and a swap look the same. even: the lines at both ends are equally long. */
  const heap = (r, z, side, o) => {
    const c = {}, up = side === 'top' || side === 'bottom', n = Array.from({ length: z }, () => r.int(o.deep || 4)); if (o.even) for (let i = 0; i < z >> 1; i++) n[z - 1 - i] = n[i]; const all = TR.sum(n); if (all < o.n[0] || all > o.n[1] || n.every(k => k === n[0]) || (!o.even && n.every((k, i) => k === n[z - 1 - i]))) return null;
    n.forEach((k, i) => { const col = o.ink ? '#' : r.pick(C3); for (let d = 0; d < k; d++) { const e = side === 'top' || side === 'left' ? d : z - 1 - d; c[(up ? i : e) + ',' + (up ? e : i)] = col; } }); return show(z, z, c);
  };
  /** Even in one way: like a mirror ('x' left and right, 'y' top and bottom, 'd' and 'a' the two lines from corner to corner). */
  const mirrored = (r, z, way, n) => { const e = z - 1, twin = { x: (x, y) => [e - x, y], y: (x, y) => [x, e - y], d: (x, y) => [y, x], a: (x, y) => [e - y, e - x] }[way], c = {}; r.sample(spots(z), Math.ceil(r.range(...n) / 2)).forEach(([x, y]) => { c[x + ',' + y] = c[twin(x, y).join()] = '#'; }); return show(z, z, c); };
  /** The explanation where several ways fit. reason: why, without a full stop. x: what is different about the right one. With two cards there can be more ways that nobody thought of, so there it isn't said that x is the only one */
  const short = t => t.split(' ').length > 25 ? t.replace(' ends differently.', ' differs.') : t, only = (reason, n, x) => short(`${reason}: ${n > 3 ? 'four' : 'three'} ways fit. Below, only ${q(x)} ends differently.`), below = (reason, x) => short(`${reason} Below, ${q(x)} ends differently.`);
  /** Slide, swap and turn: three ways to the other side. S goes to side s, X turns; the new picture is `even` (the swap and the turn end the same) or `heap` (the push and the swap do). → [the Voice's, the one that ends like it, the right one, kind of the new picture] */
  const threeWays = (S, F, X) => [[S, F, X, 'heap'], [F, X, S, 'even'], [F, S, X, 'heap'], [X, F, S, 'even']];
  /** Colour, number and place: the ones that went were all of colour c, c was the most common one, and they stood on one side. seat(i): the places there. → pictures for the pair and for each kind of new one */
  const reasons = (r, z, seat, far, two) => {
    const [c, d, e] = r.shuffle(C3), ids = [...Array(z).keys()], fill = (k, n) => Array(n).fill(k), make = (row, others) => show(z, z, put(put({}, r.sample(ids, row.length).map(seat), r.shuffle(row)), r.sample(far, others.length), r.shuffle(others)));
    if (two) return { c, pair: () => make(fill(c, 4), [d, d, e]), next: { 'colour,most': () => make([c, d], [c, c, c, d, e]), 'colour,seat': () => make([c, c], [...fill(d, 4), e]), 'most,seat': () => make(fill(d, 4), [c, c, e]) } };      // for ways of two cards: whatever goes first, one colour still leads
    return { c, pair: () => make(fill(c, 4), [...fill(d, 3), e, e]), next: { 'colour,most': () => make([c, d, d], [...fill(c, 3), d, e, e]), 'colour,seat': () => make(fill(c, 3), [...fill(d, 4), e, e]), 'most,seat': () => make(fill(d, 4), [...fill(c, 3), e, e]) } };
  };
  const SIX = [['colour', 'most', 'seat'], ['most', 'colour', 'seat'], ['colour', 'seat', 'most'], ['seat', 'colour', 'most'], ['most', 'seat', 'colour'], ['seat', 'most', 'colour']], kindOf = (a, b) => [a, b].sort().join();      // the Voice's reading, the one that ends like it, the right one

  P.ideas = [
    /* ================= build another way, levels 1 to 6 ================= */
    { id: 'fell', lv: [1, 2], say: 'Everything stood in one row: it fell, or it was turned upside down, or round.', set: (r, lv) => ({ s: r.pick(lv === 1 ? ['bottom', 'top'] : SIDES), z: lv === 1 ? 4 : r.pick([4, 5]), k: r.chance(lv === 1 ? 0.5 : 0.8) ? r.int(4) : -1, first: r.int(2) }), draw(r, lv, { s, z, k, first }) {
      const up = s === 'bottom' || s === 'top', put1 = l => [show(z, z, put({}, l.map(i => up ? [i, s === 'bottom' ? 0 : z - 1] : [s === 'right' ? 0 : z - 1, i]), '#'))], S = [['slide', s]], F = [swapTo(s)];
      if (k < 0) {      // two ways: the row is not even
        const row1 = find(() => r.sample([...Array(z).keys()], r.range(2, z - 2)), l => l.some(i => !l.includes(z - 1 - i))), [his, mine] = first ? [S, F] : [F, S];
        return P.build({ his, mine, tray: TRAY.ink, ex: put1(row1), new: () => [scatter(r, z, ink(r.range(4, 6)))], d: lv === 1 ? 0.4 : 0.5, why: `${Q(his)} and ${q(mine)} do the same when everything stands in one line at the edge.`, win: up ? 'Fell or flipped? One row can’t tell.' : 'Pushed or swapped? One line can’t tell.' });
      }
      const [his, like, mine, kind] = threeWays(S, F, [['half']])[k];
      return P.build({ his, like, mine, ways: 3, tray: TRAY.ink, ex: put1(r.pick(z === 4 ? [[0, 3], [1, 2]] : [[0, 4], [1, 3], [0, 2, 4], [1, 2, 3]])), new: () => [kind === 'even' ? mirrored(r, z, up ? 'x' : 'y', [4, 6]) : heap(r, z, back(s), { n: [4, 6], ink: true })], d: lv === 1 ? 0.5 : 0.6, why: only('Everything stood in one even line at the edge', 3, mine), win: up ? 'Fell, flipped or turned? One row can’t tell.' : 'Pushed, swapped or turned? One line can’t tell.' });
    } },
    { id: 'across', lv: [1, 3], say: 'What was on one side is on the other: pushed, swapped, turned, or full and empty changed.', set: (r, lv) => ({ s: r.pick(SIDES), k: r.chance(0.15) ? -1 : r.chance(lv === 1 ? 0.35 : 0.2) ? 4 + r.int(3) : r.int(4), first: r.int(2) }), draw(r, lv, { s, k, first }) {
      const z = 4, flat = s === 'left' || s === 'right', low = s === 'left' || s === 'top', S = [['slide', s]], F = [swapTo(s)], H = [['half']], I = [['invert']], block = rows => [show(z, z, put({}, rows.flatMap(i => [0, 1].map(d => low ? d + 2 : d).map(d => flat ? [d, i] : [i, d])), '#'))], loose = kind => () => [kind === 'even' ? mirrored(r, z, flat ? 'y' : 'x', [5, 8]) : heap(r, z, back(s), { n: [4, 8], ink: true, even: kind === 'both' })];
      if (k < 0) { const [his, mine] = first ? [S, F] : [F, S]; return P.build({ his, mine, tray: TRAY.copy, ex: block(r.pick([[0, 1, 2], [1, 2, 3], [0, 1, 3], [0, 2, 3]])), new: () => [scatter(r, z, ink(r.range(5, 7)))], d: 0.5, why: `${Q(his)} and ${q(mine)} do the same when one half is filled line by line and the other one empty.`, win: 'The other side: there are many ways to get there.' }); }
      if (k > 3) { const [his, like] = r.sample([S, F, H], 2); return P.build({ his, like, mine: I, ways: 4, tray: TRAY.copy, ex: block([0, 1, 2, 3]), new: loose('both'), d: 0.5, why: only('One half was full and the other one empty', 4, I), win: 'Maybe nothing moved. Full and empty just changed.' }); }
      const [his, like, mine, kind] = threeWays(S, F, H)[k];
      return P.build({ his, like, mine, ways: 3, tray: TRAY.copy, ex: block(r.pick([[0, 3], [1, 2]])), new: loose(kind), d: 0.6, why: only('One half was filled evenly, and the other one was empty', 3, mine), win: 'The other side: there are many ways to get there.' });
    } },
    { id: 'seat', lv: [2, 5], say: 'Those who went were of one colour, they sat in one line, and there were most of them: was it the colour, the place or the number?', set: (r, lv) => ({ card: r.pick(['toprow', 'leftcol']), k: r.chance(lv === 2 ? 0.5 : 0.9) ? r.int(6) : -1, first: r.int(2) }), draw(r, lv, { card, k, first }) {
      const z = lv < 4 ? 4 : 5, seat = i => card === 'toprow' ? [i, 0] : [0, i], far = spots(z).filter(p => p[card === 'toprow' ? 1 : 0]), line = card === 'toprow' ? 'top row' : 'left column';
      if (k >= 0) {
        const x = reasons(r, z, seat, far), way = { colour: [['gone', x.c]], most: [['gone', 'most']], seat: [[card]] }, [his, like, mine] = SIX[k].map(w => way[w]);
        return P.build({ his, like, mine, ways: 3, tray: TRAY.three, ex: [x.pair()], new: [x.next[kindOf(...SIX[k])]()], d: 0.7, why: only(`The ${line} held all the ${NAME[x.c]} ones, the most common colour`, 3, mine), win: 'For their colour, their seat or their number?' });
      }
      const c = r.pick(C3), rest = C3.filter(x => x !== c), ids = [...Array(z).keys()], ex = [show(z, z, put(put({}, r.sample(ids, r.range(3, z - 1)).map(seat), c), r.sample(far, z), hues(r, z, rest)))], nw = [show(z, z, put(put({}, r.sample(ids, 3).map(seat), [c, r.pick(rest), r.pick(rest)]), r.sample(far, z), [c, c].concat(hues(r, z - 2, rest))))], [his, mine] = first ? [[['gone', c]], [[card]]] : [[[card]], [['gone', c]]];
      return P.build({ his, mine, tray: TRAY.colour, ex, new: nw, why: `Either ${NAME[c]} goes away or the ${line} does. All the ${NAME[c]} ones stood there, so both fit.`, win: 'For their colour or for their seat?' });
    } },
    { id: 'turns', lv: [2, 4], say: 'A picture that is even in one way can’t tell a swap from a turn. Packed at a wall, it can’t tell a push either.', set: (r, lv) => ({ s: r.pick(SIDES), z: r.pick([4, 5]), quarter: lv > 2 && r.chance(0.5), k: r.chance(lv === 2 ? 0.75 : 0.85) ? r.int(4) : -1, first: r.int(2) }), draw(r, lv, { s, z, quarter, k, first }) {
      const flat = s === 'left' || s === 'right', S = [['slide', s]], F = [swapTo(s)], X = [[quarter ? 'turn' : 'half']], way = quarter ? flat ? 'd' : 'a' : flat ? 'y' : 'x';
      if (k < 0) { const ex = find(() => [mirrored(r, z, way, [5, 8])], e => same(F, X)(e) && P.res(F, e) !== e[0] && other(F, S)(e)), [his, mine] = first ? [F, X] : [X, F]; return P.build({ his, mine, ways: 2, tray: TRAY.ink, ex, new: () => [scatter(r, z, ink(r.range(5, 7)))], d: 0.5, why: `${Q(his)} and ${q(mine)} do the same here: ${{ x: 'the left half is like the right half', y: 'the top half is like the bottom half', d: 'both sides of the line from corner to corner are alike', a: 'both sides of the line from corner to corner are alike' }[way]}.`, win: 'An even picture hides how it was turned.' }); }
      // even, and packed at the wall that the push comes from. For the quarter turn: a stair that is the same from both sides of its corner
      const stairs = () => { const n = r.pick([[2, 2], [3, 1, 1], [3, 2, 1], [4, 1, 1, 1], [4, 2, 1, 1], [3, 3, 2]]), g = {}; n.forEach((m, y) => { for (let x = 0; x < m; x++) g[x + ',' + y] = '#'; }); const t = show(z, z, g); return { right: t, bottom: act([['mirror']], t), left: act([['half']], t), top: act([['flip']], t) }[s]; };
      const [his, like, mine, kind] = threeWays(S, F, X)[k];
      return P.build({ his, like, mine, ways: 3, tray: TRAY.ink, ex: [quarter ? stairs() : find(() => heap(r, z, back(s), { n: [4, 8], ink: true, even: true }), t => true)], new: () => [kind === 'even' ? mirrored(r, z, way, [5, 8]) : heap(r, z, back(s), { n: [4, 8], ink: true })], d: lv === 2 ? 0.6 : 0.5, why: only('The picture was even and lay packed at one wall', 3, mine), win: 'An even picture hides how it was turned.' });
    } },
    { id: 'lamp', lv: [3, 5], say: 'It went to one wall, and there the lamp was burning. Or the two sides just swapped.', set: (r, lv) => ({ s: r.pick(SIDES), away: lv > 3 && r.chance(0.5), k: r.chance(0.9) ? r.int(4) : -1, first: r.int(2) }), draw(r, lv, { s, away, k, first }) {
      const at = away ? back(s) : s, z = lv === 3 ? 4 : 5, plain = lv === 3, S = [['slide', s]], L = [away ? ['away'] : ['slide', 'lamp']], M = [swapTo(s)], tray = plain ? TRAY.inkLamp : TRAY.lamp, loose = () => scatter(r, z, plain ? ink(r.range(5, 7)) : hues(r, r.range(6, 8), C3)), packed1 = () => heap(r, z, back(s), { n: plain ? [4, 7] : [5, 8], ink: plain }), l2 = r.pick(ACROSS[s]);
      if (k < 0) { const [his, mine] = first ? [S, L] : [L, S]; return P.build({ his, mine, tray, ex: [loose(), at], new: [loose(), l2], why: `Everything went to one wall, and the lamp was ${away ? 'on the other side' : 'there'}. So it may be the wall or the lamp.`, win: away ? 'To the wall, or away from the light?' : 'To the wall, or to the light?' }); }
      const [his, like, mine, kind] = [[S, M, L, 'lamp'], [M, S, L, 'lamp'], [S, L, M, 'loose'], [L, S, M, 'loose']][k];      // the new picture: the lamp elsewhere and all packed again, or the lamp where it was and all over the place
      return P.build({ his, like, mine, ways: 3, tray, ex: [find(packed1, t => t), at], new: () => kind === 'lamp' ? [packed1(), l2] : [loose(), at], d: 0.6, why: only(away ? 'All lay packed at the wall with the lamp' : 'All lay packed at one wall, and the lamp was opposite', 3, mine), win: away ? 'Pushed, swapped, or away from the light?' : 'Pushed, swapped, or to the light?' });
    } },
    { id: 'most', lv: [3, 5], say: 'Those who went were of one colour, there were most of them, and they stood in the light.', set: r => ({ side: r.pick(SIDES), l2: r.pick(SIDES), k: r.int(6) }), draw(r, lv, { side, l2, k }) {
      const z = lv === 3 ? 4 : 5, e = z - 1, at = l => i => ({ top: [i, 0], bottom: [i, e], left: [0, i], right: [e, i] }[l]), far = l => spots(z).filter(([x, y]) => ({ top: y, bottom: e - y, left: x, right: e - x }[l])), a = reasons(r, z, at(side), far(side)), way = { colour: [['gone', a.c]], most: [['gone', 'most']], seat: [['burn']] }, [his, like, mine] = SIX[k].map(w => way[w]);
      const turned = t => { const n = { top: 0, right: 1, bottom: 2, left: 3 }; let u = t; for (let i = 0; i < (n[l2] - n[side] + 4) % 4; i++) u = act([['turn']], u); return u; };      // the new picture with the lamp at another wall
      return P.build({ his, like, mine, ways: 3, tray: TRAY.light, ex: [a.pair(), side], new: [turned(a.next[kindOf(...SIX[k])]()), l2], d: 0.7, why: only(`The lamp’s side held all the ${NAME[a.c]} ones, the most common colour`, 3, mine), win: 'For their colour, their number or the light?' });
    } },
    { id: 'swapped', lv: [4, 6], say: 'It looks as if two sides changed places, but maybe only two colours did. Or it was a half turn.', set: (r, lv) => { const [c, d] = r.sample(C3, 2); return { c, d, way: r.pick(['mirror', 'flip']), k: r.chance(lv === 4 ? 0.65 : 0.9) ? r.int(4) : -1, first: r.int(2) }; }, draw(r, lv, { c, d, way, k, first }) {
      const e = third(c, d), p = ['bo', 'bg', 'og'].find(x => x.includes(c) && x.includes(d)), z = 4, m = z - 1, lay = t => way === 'mirror' ? t : act([['turn']], t), M = [[way]], T = [['trade', p]], H = [['half']];
      // the left side and the right side: every piece faces one of the other colour. level: top and bottom are alike as well
      const facing = (n, level) => { const g = {}, l = r.sample(spots(z).filter(([x, y]) => x < 2 && (!level || y < 2)), n); l.forEach(([x, y], i) => { const [a, b] = i === 3 || (level && i === 2) ? [e, e] : r.shuffle([c, d]); for (const v of level ? [y, m - y] : [y]) { g[x + ',' + v] = a; g[(m - x) + ',' + v] = b; } }); return lay(show(z, z, g)); };
      const level = () => { const g = {}, l = r.sample(spots(z).filter(p => p[1] < 2), 4), cols = r.shuffle([c, d, e, r.pick([c, d])]); l.forEach(([x, y], i) => { g[x + ',' + y] = g[x + ',' + (m - y)] = cols[i]; }); return lay(show(z, z, g)); };      // only top and bottom are alike
      if (k < 0) { const [his, mine] = first ? [M, T] : [T, M]; return P.build({ his, mine, tray: TRAY.swap, ex: [facing(lv === 4 ? 3 : 4, false)], new: [scatter(r, z, hues(r, r.range(6, 7), C3))], why: `The two sides look alike but for ${NAME[c]} and ${NAME[d]}. So a swap of the sides and a swap of the colours look the same.`, win: 'Maybe nobody moved at all.' }); }
      const [his, like, mine, kind] = [[M, H, T, 'level'], [H, M, T, 'level'], [M, T, H, 'faces'], [T, M, H, 'faces']][k];
      return P.build({ his, like, mine, ways: 3, tray: TRAY.swap, ex: [facing(lv === 4 ? 2 : r.range(2, 3), true)], new: () => [kind === 'level' ? level() : facing(4, false)], d: 0.6, why: only(`Each ${NAME[c]} one faces one in ${NAME[d]}, and the picture is even`, 3, mine), win: 'Maybe nobody moved at all.' });
    } },
    { id: 'lake', lv: [4, 6], say: 'The bottom ended like the top: by twins, by paint, or because it is water.', set: (r, lv) => { const kind = r.pick(lv === 4 ? ['twin', 'paint', 'paint'] : ['twin', 'paint', 'paint', 'extra', 'extra']); return { kind, k: r.int(kind === 'extra' ? 6 : 4), first: r.int(2) }; }, draw(r, lv, { kind, k, first }) {
      const z = 4, half = low => spots(z).filter(p => p[1] < 2 === !low), below = l => l.map(([x, y]) => [x, 3 - y]), [c, d, e] = r.shuffle(C3), g = {}, W1 = [['water']], pic = l => { const o = {}; for (const [ps, cs] of l) put(o, ps, cs); return show(z, z, o); }, fill = (x, n) => Array(n).fill(x);
      if (kind === 'twin') {
        const n = lv === 4 ? 4 : r.range(3, 4), nw = r.sample(half(0), 4).concat(lv > 4 ? r.sample(half(1), 2) : []), D = [['twin', 'bottom']], [his, mine] = first ? [D, W1] : [W1, D]; put(g, r.sample([0, 1, 2, 3], n).map(x => [x, 1]), hues(r, n, C3));
        return P.build({ his, mine, tray: TRAY.paint, ex: [show(z, z, g)], new: [show(z, z, put({}, nw, hues(r, nw.length, C3)))], why: `The pieces stood right above the middle. So ${q(D)} and ${q(W1)} do the same.`, win: 'A twin, or a picture in the water?' });
      }
      if (kind === 'paint') {      // below stands the same picture in other paint, but for one piece; so the colour of the top leads
        const n = r.range(4, 5), top = r.sample(half(0), n), D = [['dye', c]], M = [['dye', 'most']], [his, like, mine, next] = [[D, M, W1, 'lead'], [M, D, W1, 'lead'], [M, W1, D, 'water'], [W1, M, D, 'water']][k];
        const nw = () => { if (next === 'lead') { const l = r.sample(spots(z), 8); return [pic([[l, r.shuffle([...fill(c, 4), d, d, e, r.pick([d, e])])]])]; } const t = r.sample(half(0), 4), x = r.pick([d, e]); return [pic([[t, x], [below(t), r.shuffle([x, c, c, r.pick([c, x])])]])]; };
        return P.build({ his, like, mine, ways: 3, tray: TRAY.dyes, ex: [pic([[top, c], [below(top), r.shuffle([c, ...fill(d, n - 1)])]])], new: nw, d: 0.7, why: only(`The bottom mirrored the top in other paint, and ${NAME[c]} was the most common`, 3, mine), win: 'New paint, or a picture in the water?' });
      }
      const top = r.sample(half(0), r.range(2, 3)), on = top.length > 2 ? r.shuffle([c, c, e]) : r.shuffle([c, e]), rest = t => half(1).filter(p => !below(t).some(b => b.join() === p.join())), G = [['gone', d]], M = [['gone', 'most']], way = { colour: G, most: M, seat: W1 }, [his, like, mine] = SIX[k].map(w => way[w]);
      const nw = () => {
        if (kindOf(...SIX[k]) === 'colour,most') { const l = r.sample(spots(z), 9); return [pic([[l, r.shuffle([...fill(d, 4), c, c, c, e, e])]])]; }
        if (kindOf(...SIX[k]) === 'colour,seat') { const t = r.sample(half(0), 3), o = r.shuffle([c, c, e]); return [pic([[t, o], [below(t), o], [r.sample(rest(t), 3), d]])]; }
        const t = r.sample(half(0), 2), [x, y] = r.shuffle([c, e]), o = r.shuffle([d, y]); return [pic([[t, o], [below(t), o], [r.sample(rest(t), 4), x]])];
      };
      return P.build({ his, like, mine, ways: 3, tray: TRAY.gone, ex: [pic([[top, on], [below(top), on], [r.sample(rest(top), top.length > 2 ? 5 : r.range(3, 5)), d]])], new: nw, d: 0.7, why: only(`Without ${NAME[d]} the bottom mirrored the top, and ${NAME[d]} was the most common`, 3, mine), win: 'Taken away, or never seen in the water?' });
    } },
    { id: 'dyed', lv: [3, 4], say: 'All took a new colour that nobody wore before.', set: r => { const [c, d] = r.sample(C3, 2); return { c, d, first: r.int(2) }; }, draw(r, lv, { c, d, first }) {
      const e = third(c, d), p = ['bo', 'bg', 'og'].find(x => x.includes(c) && x.includes(d)), z = 4, n = r.range(5, 7), D = [['dye', c]], T = [['trade', p]], [his, mine] = first ? [D, T] : [T, D];
      return P.build({ his, mine, tray: TRAY.count, ex: [scatter(r, z, Array(n).fill(d))], new: [scatter(r, z, lead(r, r.range(7, 9), r.pick([c, d, e])))], why: `There was only ${NAME[d]}. So “all become ${NAME[c]}” and “two colours swap” do the same: no ${NAME[c]} was there to change back.`, win: `Nobody had seen ${NAME[c]} change yet.` });
    } },
    { id: 'whofirst', lv: [5, 6], say: 'Two steps: either nobody can see which came first, or one can, and then one of the steps has other readings.', set: r => { const card = r.pick(['toprow', 'leftcol']), hides = r.chance(0.3); return { hides, card, s: !hides ? card === 'toprow' ? 'top' : 'left' : r.pick(['top', 'left'].concat(SIDES)), late: r.int(2), k: r.int(6), first: r.int(2) }; }, draw(r, lv, { s, hides, card, late, k, first }) {
      const z = 4, slide = ['slide', s];      // the order shows where those who go stand between the others and the wall
      if (hides) {      // the order can't be seen
        const c = r.pick(C3), pic = () => [scatter(r, z, hues(r, r.range(7, 9), C3))], x = ['gone', c], A = [x, slide], B = [slide, x], [his, mine] = first ? [A, B] : [B, A];
        return P.build({ his, mine, tray: TRAY.colour, ex: find(pic, same(A, B), 120), new: find(pic, other(A, B)), d: lv === 5 ? 0.5 : 0.6, why: `Nobody was held up by ${NAME[c]}, so it left no hole. That is why both orders look the same here.`, win: 'Who went first? Only a hole can tell.' });
      }
      // the order shows, but the step that took some away can be read in three ways
      const seat = i => card === 'toprow' ? [i, 0] : [0, i], far = spots(z).filter(p => p[card === 'toprow' ? 1 : 0]), a = reasons(r, z, seat, far, true), step = { colour: ['gone', a.c], most: ['gone', 'most'], seat: [card] }, o = x => late ? [slide, step[x]] : [step[x], slide], [his, like, mine] = SIX[k].map(o);
      const ex = find(() => [a.pair()], e => same(his, mine)(e) && same(his, like)(e) && P.res(his, e) !== P.res(his.slice().reverse(), e), 60), nw = ex && find(() => [a.next[kindOf(...SIX[k])]()], e => same(his, like)(e) && other(his, mine)(e), 60);
      return P.build({ his, like, mine, tray: TRAY.three, ex, new: nw, d: 0.7, why: below(`The ${card === 'toprow' ? 'top row' : 'left column'} held all the ${NAME[a.c]} ones, the most common colour: three readings of one step.`, [step[SIX[k][2]]]), win: 'The order was clear. The reason wasn’t.' });
    } },
    { id: 'crowd', lv: [5, 6], say: 'The wall, the lamp and the crowd: all three pointed the same way.', set: r => { const [s, l2, f2] = r.sample(SIDES, 3); return { s, l2, f2, k: r.int(6) }; }, draw(r, lv, { s, l2, f2, k }) {
      const way = { wall: [['slide', s]], lamp: [['slide', 'lamp']], crowd: [['crowd']] }, names = [['wall', 'lamp', 'crowd'], ['lamp', 'wall', 'crowd'], ['wall', 'crowd', 'lamp'], ['crowd', 'wall', 'lamp'], ['lamp', 'crowd', 'wall'], ['crowd', 'lamp', 'wall']][k], [his, like, mine] = names.map(x => way[x]), n = () => r.range(7, 10), right = names[2], lamp = right === 'lamp' ? l2 : right === 'crowd' ? s : f2, full = right === 'crowd' ? l2 : right === 'lamp' ? s : f2;      // two of the three point to one wall again, the third one elsewhere
      return P.build({ his, like, mine, ways: 3, tray: TRAY.both, ex: [crowded(r, 5, n, s), s], new: [crowded(r, 5, n, full), lamp], d: 0.6, why: only(`The wall ${WALL[s]} had the lamp and most pieces already`, 3, mine), win: 'The wall, the light or the crowd?' });
    } },
    { id: 'hidden', lv: [5, 6], say: 'Of two steps one is clear, and the other one can be read in three ways.', set: (r, lv) => ({ light: r.chance(0.4), card: r.pick(['toprow', 'leftcol']), side: r.sample(SIDES, 3), k: r.int(6), then: r.int(4) }), draw(r, lv, { light, card, side, k, then }) {
      if (light) {
        const s = side[0], step2 = [['turn'], ['trade', r.pick(['bo', 'bg', 'og'])]][then % 2], S = ['slide', s], L = ['slide', 'lamp'], M = swapTo(s), packed1 = () => heap(r, 5, back(s), { n: [5, 8] }), l2 = r.pick(ACROSS[s]), [a, b, c, kind] = [[S, M, L, 'lamp'], [M, S, L, 'lamp'], [S, L, M, 'loose'], [L, S, M, 'loose']][k % 4];
        return P.build({ his: [a, step2], like: [b, step2], mine: [c, step2], clear: step2, tray: TRAY.lamp, ex: [find(packed1, t => t), s], new: () => kind === 'lamp' ? [packed1(), l2] : [scatter(r, 5, hues(r, r.range(6, 8), C3)), s], d: 0.7, why: below('The second step is clear. All lay packed at one wall, and the lamp was opposite.', [c]), win: 'One step was clear, the other one wasn’t.' });
      }
      const z = 4, seat = i => card === 'toprow' ? [i, 0] : [0, i], far = spots(z).filter(p => p[card === 'toprow' ? 1 : 0]), step2 = [['mirror'], ['flip'], ['turn'], ['slide', side[0]]][then], a = reasons(r, z, seat, far, true), step = { colour: ['gone', a.c], most: ['gone', 'most'], seat: [card] }, [his, like, mine] = SIX[k].map(x => [step[x], step2]);
      return P.build({ his, like, mine, clear: step2, tray: TRAY.three, ex: [a.pair()], new: [a.next[kindOf(...SIX[k])]()], d: 0.7, why: below(`The second step is clear. The first took ${NAME[a.c]}, the most common colour, or the ${card === 'toprow' ? 'top row' : 'left column'}.`, [step[SIX[k][2]]]), win: 'One step was clear, the other one wasn’t.' });
    } },

    /* ================= find the picture on which they part, levels 7 to 12 ================= */
    { id: 'still', lv: [7, 8], say: 'Where nothing can move, nobody can see where it wanted to go.', draw(r, lv) {
      const s = r.pick(SIDES), z = 5, more = lv === 7 ? [] : [['trade', r.pick(['bo', 'bg', 'og'])]], A = [['slide', s], ...more], B = [['slide', 'lamp'], ...more], [his, mine] = swap(r, A, B), pic = () => scatter(r, z, hues(r, r.range(6, 8), C3)), sides = SIDES.filter(x => x !== s);
      const quiet = () => { const l = r.pick(ACROSS[s]), t = packed(pic(), s, l); return t && [t, l]; }, l0 = r.pick(sides), loose = () => { const l = lv === 7 ? l0 : r.pick(ACROSS[s]), t = lv === 7 ? pic() : act([['slide', s]], pic()); return [t, l]; };      // level 8: it lies at the one wall already, only the other one can tell
      return P.pick({ his, mine, ex: [pic(), s], odd: true, ...four(r, find(loose, other(A, B)), [[pic(), s], find(quiet, same(A, B)), find(quiet, same(A, B))]), why: 'With the lamp at the same wall, or with everything packed in the corner, both ways end the same. Something must be free to move.', win: 'Only what can move can tell.' });
    } },
    { id: 'leader', lv: [7, 9], say: 'The colour, the number or the place: which picture tells two of these reasons apart?', set: (r, lv) => ({ kind: r.pick(lv === 7 ? ['seat', 'both'] : ['most', 'seat', 'both']), card: r.pick(['toprow', 'leftcol']), first: r.int(2), second: r.int(4), side: r.pick(SIDES) }), draw(r, lv, { kind, card, first, second, side }) {
      const [c, d, e1] = r.shuffle(C3), z = lv === 7 ? 4 : 5, line = card === 'toprow' ? 'top row' : 'left column', seat = i => card === 'toprow' ? [i, 0] : [0, i], far = spots(z).filter(p => p[card === 'toprow' ? 1 : 0]), order2 = (A, B) => first ? [A, B] : [B, A], rows = (l, o) => [show(z, z, put(put({}, r.sample([...Array(z).keys()], l.length).map(seat), r.shuffle(l)), r.sample(far, o.length), r.shuffle(o)))], fill = (x, n) => Array(n).fill(x);
      if (kind === 'most') {      // the second step can hide the difference: it takes away the other colour as well, or the line in which both of them stand. So another colour in the lead is not enough
        const X = second % 2 ? ['gone', d] : [card], A = [['gone', c], X], B = [['gone', 'most'], X], [his, mine] = order2(A, B), by = top => () => [scatter(r, z, lead(r, r.range(8, 12), top, 0))], idle = () => second % 2 ? [scatter(r, z, r.shuffle([...fill(d, r.range(4, 5)), ...fill(e1, r.range(2, 3))]))] : rows([d, d, d, c, c], [e1, e1]);
        return P.pick({ his, mine, ex: by(c)(), odd: true, ...four(r, find(by(d), other(A, B)), [find(by(c), same(A, B)), find(idle, same(A, B)), find(r.chance(0.5) ? idle : by(c), same(A, B))]), d: 0.7, why: `Both ways end the same while ${NAME[c]} is the most common colour, or where the second step takes away what they differ in.`, win: `Here ${NAME[c]} wasn’t the most common one.` });
      }
      // the line holds all of one colour and nobody else; in the right picture it doesn't. Which colour leads tells nothing
      const more = lv === 7 ? [] : [[['mirror'], ['flip'], ['turn'], ['slide', side]][second]], A = [kind === 'both' ? ['gone', 'most'] : ['gone', c], ...more], B = [[card], ...more], [his, mine] = order2(A, B);
      const full = (x, top) => () => { const m = r.range(3, z === 4 ? 4 : 5), o = r.shuffle(C3.filter(q => q !== x)); return rows(fill(x, m), top ? hues(r, Math.min(2 * (m - 1), r.range(3, 5)), o) : [...fill(o[0], m + 1), o[1]]); };
      const mixed = () => { const x = kind === 'seat' ? c : r.pick(C3), o = r.shuffle(C3.filter(q => q !== x)); return kind === 'seat' && r.chance(0.5) ? rows([x, x, o[0]], [x, ...r.sample([o[0], o[0], o[0], o[1], o[1]], r.range(2, 5))]) : rows([x, x, o[1]], [x, o[0], ...[[], [x, o[0]], [x, o[1]], [x, o[0], o[1], x]][r.int(4)]]); };      // as many pieces as in the others, more or less
      const same1 = (x, top) => find(full(x, top), same(A, B)), wrong = kind === 'seat' ? [same1(c, false), same1(c, r.chance(0.5)), same1(c, true)] : [same1(d, true), same1(r.pick(C3), true), same1(r.pick(C3), true)];
      return P.pick({ his, mine, ex: find(full(c, true), same(A, B)), odd: true, ...four(r, find(mixed, other(A, B)), wrong), why: kind === 'seat' ? `As long as all the ${NAME[c]} ones fill the ${line} and nobody else stands there, both ways end the same.` : `As long as the most common colour stands only in the ${line}, and alone there, both ways end the same.`, win: 'The place and the colour, for once not the same.' });
    } },
    { id: 'evenly', lv: [7, 9], say: 'An even picture can’t tell a swap from a turn; one odd colour can.', draw(r, lv) {
      const z = r.pick([4, 5]), e = z - 1, kind = r.pick(lv === 7 ? ['flip', 'mirror'] : ['flip', 'mirror', 'turn1', 'turn2']), twin = { flip: (x, y) => [e - x, y], mirror: (x, y) => [x, e - y], turn1: (x, y) => [y, x], turn2: (x, y) => [e - y, e - x] }[kind], a = { flip: 'flip', mirror: 'mirror', turn1: 'mirror', turn2: 'flip' }[kind], b = kind.startsWith('turn') ? 'turn' : 'half', [his, mine] = swap(r, [[a]], [[b]]);
      // the same on both sides, piece by piece; `odd`: one pair in different colours
      const even = odd => () => { const g = {}, l = []; for (const [x, y] of r.shuffle(spots(z))) { const t = twin(x, y); if (l.length < r.range(3, 4) && !g[x + ',' + y] && t.join() !== x + ',' + y) { const c = r.pick(C3); g[x + ',' + y] = c; g[t.join()] = c; l.push([[x, y], t]); } } if (odd) { const [p, t] = r.pick(l); g[t.join()] = r.pick(C3.filter(c => c !== g[p.join()])); } return [show(z, z, g)]; };
      const plain = find(even(false), t => same(his, mine)(t) && P.res(his, t) !== t[0]);
      return P.pick({ his, mine, ex: plain, odd: true, ...four(r, find(even(true), other(his, mine)), [even(false)(), even(false)(), even(false)()]), d: kind.startsWith('turn') ? 0.7 : 0.5, why: `While ${{ flip: 'left and right look', mirror: 'top and bottom look', turn1: 'both sides of the line from corner to corner look', turn2: 'both sides of the line from corner to corner look' }[kind]} alike, both ways end the same. One odd colour is enough to part them.`, win: 'One colour gave it away.' });
    } },
    { id: 'behind', lv: [8, 10], say: 'Only a hole shows which step came first.', draw(r, lv) {
      const s = r.pick(SIDES), z = lv < 10 ? 4 : 5, c = r.pick(C3), A = [['gone', c], ['slide', s]], B = [['slide', s], ['gone', c]], [his, mine] = swap(r, A, B), pic = () => { const l = hues(r, z === 4 ? r.range(7, 9) : r.range(9, 11), C3); return l.filter(x => x === c).length > 1 ? [scatter(r, z, l)] : null; }, quiet = () => find(pic, same(A, B), 200);
      return P.pick({ his, mine, ex: quiet(), odd: true, ...four(r, find(pic, other(A, B)), [quiet(), quiet(), quiet()]), why: `Both orders end the same as long as nobody stands behind ${NAME[c]}. Look for a piece that is held up by ${NAME[c]}.`, win: 'Somebody stood behind it.' });
    } },
    { id: 'fullest', lv: [9, 11], say: 'The lamp and the crowd must pull to different walls.', draw(r, lv) {
      const [s, t, u] = r.shuffle(SIDES), z = 5, more = lv === 9 ? [] : [r.pick([['trade', r.pick(['bo', 'bg', 'og'])], ['mirror'], ['turn']])], A = [['slide', 'lamp'], ...more], B = [['crowd'], ...more], [his, mine] = swap(r, A, B), n = () => r.range(7, 10), at = (f, l) => { const e = crowded(r, z, n, f); return e && [e, l]; };
      const corner = () => find(() => { const l = r.pick(ACROSS[t]), e = packed(scatter(r, z, hues(r, n(), C3)), t, l); return e && [e, l]; }, e => { const f = W.fullest(W.parse(e[0])); return f && f !== e[1] && W.fullerHalf(W.parse(e[0])) === f && same(A, B)(e); }, 200);
      return P.pick({ his, mine, ex: at(s, s), odd: true, ...four(r, find(() => at(t, u), other(A, B), 4), [at(u, u), at(s, s), lv < 11 ? at(t, t) : corner()]), d: 0.6, why: 'Most pieces stand at the lamp, or all are packed already: then both ways end the same. The crowd must stand at another wall.', win: 'The crowd and the light, for once not together.' });
    } },
    { id: 'doubles', lv: [10, 12], say: 'Two things can part them, and in most pictures neither does.', set: r => { const card = r.pick(['toprow', 'leftcol']), own = card === 'toprow' ? 'top' : 'left', s = r.pick(SIDES.filter(x => x !== own)); return { card, s, l: r.pick(ACROSS[s].filter(x => x !== own)), number: r.int(2), cross: r.int(2), lamp: r.int(2), first: r.int(2) }; }, draw(r, lv, { card, s, l, number, cross, lamp, first }) {
      // the place against the colour or the number, and the wall against the lamp: which colour leads tells nothing
      const c = r.pick(C3), z = lv === 12 ? 5 : 4, line = card === 'toprow' ? 'top row' : 'left column', seat = i => card === 'toprow' ? [i, 0] : [0, i], far = spots(z).filter(p => p[card === 'toprow' ? 1 : 0]), S = ['slide', s], L = ['slide', 'lamp'], A = [[card], cross ? L : S], B = [['gone', number ? 'most' : c], cross ? S : L], [his, mine] = first ? [A, B] : [B, A];
      const who = () => number ? r.pick(C3) : c, crew = (x, m, top) => { const o = r.shuffle(C3.filter(q => q !== x)); return top ? [o[0], o[0], o[1], o[1], ...(m > 3 ? [o[0]] : [])] : [...Array(m + 1).fill(o[0]), o[1]]; };      // top: the colour in the line leads
      const pic = (row, others) => show(z, z, put(put({}, r.sample([...Array(z).keys()], row.length).map(seat), r.shuffle(row)), r.sample(far, others.length), r.shuffle(others))), clean = top => { const x = who(), m = r.range(3, z); return pic(Array(m).fill(x), crew(x, m, top || !!number)); };
      const calm1 = () => { const x = who(), m = r.range(3, z), t = packed(show(z, z, put({}, r.sample(far, 4), crew(x, 3, true))), s, l); if (!t) return null; const g = {}; t.split('/').forEach((row, y) => [...row].forEach((k, u) => { if (k !== '.') g[u + ',' + y] = k; })); return [show(z, z, put(g, r.sample([...Array(z).keys()], m).map(seat), x)), l]; };      // the lamp elsewhere, but what is left is packed there already
      const mixed = () => { const x = who(), o = r.shuffle(C3.filter(q => q !== x)); return [r.chance(0.5) ? pic([x, x, o[0]], [x, o[0], o[0], o[0], o[1], o[1]]) : pic([x, x, o[0]], [x, x, o[0], o[1], o[1]]), s]; };
      return P.pick({ his, mine, ex: [clean(true), s], odd: true, ...four(r, find(lamp ? () => [clean(r.chance(0.5)), r.pick(ACROSS[s])] : mixed, other(A, B)), [find(() => [clean(false), s], same(A, B)), find(() => [clean(r.chance(0.5)), s], same(A, B)), find(calm1, same(A, B), 200)]), d: 0.6, why: `Two things can part them: the lamp at another wall, or a mixed ${line}. Everywhere else both of them end the same.`, win: 'Two chances to part, and only here they did.' });
    } },
    { id: 'three', lv: [11, 12], say: 'Three ways are open, and one picture has to part them all.', draw(r, lv) {
      if (lv === 11 || r.chance(0.5)) {
        const [s, t, u, v] = r.shuffle(SIDES), z = 5, n = () => r.range(7, 10), at = (f, l) => { const e = crowded(r, z, n, f); return e && [e, l]; }, ways = r.shuffle([[['slide', s]], [['slide', 'lamp']], [['crowd']]]), ok = k => e => new Set(ways.map(w => P.res(w, e))).size === k;
        return P.pick({ his: ways[0], mine: ways[1], third: ways[2], ex: at(s, s), ...four(r, find(() => at(t, u), ok(3), 4), [find(() => at(s, r.pick([t, u, v])), ok(2), 4), find(() => at(r.pick([t, u, v]), s), ok(2), 4), find(() => { const f = r.pick([t, u, v]); return at(f, f); }, ok(2), 4)]), d: 0.7, why: `The wall ${WALL[s]}, the lamp and the crowd: only when all three are at different walls do all three ways end differently.`, win: 'Three walls, three ends.' });
      }
      const z = 4, [c, d] = r.sample(C3, 2), e1 = C3.find(x => x !== c && x !== d), top = [[0, 0], [1, 0], [2, 0], [3, 0]], low = spots(z).filter(p => p[1]), ways = r.shuffle([[['gone', c]], [['gone', 'most']], [['toprow']]]), ok = k => e => new Set(ways.map(w => P.res(w, e))).size === k;
      // k in the top row, nobody else there; m of the leading colour, and so on
      const pic = (row, rest) => () => [show(z, z, put(put({}, r.sample(top, row.length), row), r.sample(low, rest.length), rest))], fill = (x, k) => Array(k).fill(x);
      return P.pick({ his: ways[0], mine: ways[1], third: ways[2], ex: pic(fill(c, 4), [d, d, e1, e1, r.pick([d, e1])])(), ...four(r, find(pic([c, d, e1], [d, d, d, c, c, e1]), ok(3)), [find(pic(fill(c, 3), [d, d, d, d, e1, e1]), ok(2)), find(pic([d, e1, c], [c, c, c, d, e1]), ok(2)), find(pic(fill(d, 4), [c, c, c, e1, e1]), ok(2))]), d: 0.8, why: `${Up(NAME[c])}, the most common colour and the top row: only when these are three different things do all three ways end differently.`, win: 'Three reasons, three ends.' });
    } }
  ];
  /* What kind of puzzle it is, is drawn first (`set`), and it stays while pictures are tried: drawn again with every try, the kinds that work more often would come more often. */
  for (const i of P.ideas) if (i.set) { const one = i.draw; i.draw = (r, lv) => { const o = i.set(r, lv); for (let k = 0; k < 60; k++) { const x = one(r, lv, o); if (x) return x; } return null; }; }

  /* ---------- how the screen works, and the first puzzle in which a picture is chosen ---------- */
  const fixed = (part, m) => { if (!part) throw new Error('a fixed puzzle of Two ways is broken'); return Object.assign(part, m); };
  P.controls = () => fixed(P.build({ his: [['slide', 'bottom']], mine: [['flip']], tray: TRAY.ink, ex: ['##../..../..../....'], new: ['..#./#.../.#../...#'], why: 'Falling and turning upside down do the same when everything stands in one row at the edge.', win: 'Fell or flipped? One row can’t tell.', d: 0.2 }), {
    level: 1, sister: 'fell', trap: null, guide: [{ say: 'The Voice says: it fell. But maybe top and bottom swapped. Tap that card.', at: 'c-flip' }, { say: 'Below, your way ends differently from the Voice’s. Does it fit the pair? Check.', at: 'main' }]
  });
  const first = () => fixed(P.pick({ his: [['slide', 'right']], mine: [['slide', 'lamp']], ex: ['b..o./.g.../..b../o..../.g.b.', 'right'], opts: [['..b../g..../.o..b/..g../b....', 'right'], ['..bog/...ob/....g/...../.....', 'top'], ['.g.../...b./o..../..b.g/.o...', 'bottom'], ['..o.b/.b.../g..../...o./.g...', 'right']], right: 2, why: 'With the lamp on the right, both ways end the same. With the lamp below, they part.', win: 'Only what can move can tell.', d: 0.2 }), {
    level: 6, sister: 'still', guide: [{ say: 'To the right, or to the lamp: both fit the pair. Here the lamp is below. Tap it.', at: 'o2' }, { say: 'One way goes right, the other one down. So here they part. Check it.', at: 'main' }]
  });
  first.once = 'pick';                                         // one guided puzzle for all ideas in which a picture is chosen: shown once, not once per idea
  P.script = {}; for (const i of P.ideas) if (i.lv[0] > 6) P.script['first_' + i.id] = first;
})();
