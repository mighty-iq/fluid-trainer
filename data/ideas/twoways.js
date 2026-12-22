/* The ideas of Two ways: each one is a reason why one picture can be read in two ways. Up to level 6 the player builds the other way, from level 7 on they find the picture on which the ways part.
   P.build and P.pick (js/places/twoways.js) check every puzzle: both ways fit the shown pair and end differently, and what else fits. Who holds which reading, the Voice or the player, is drawn each time. */
(function () {
  'use strict';
  const TR = globalThis.TR, W = TR.worlds.grids, P = TR.places.twoways, SIDES = W.sides, NAME = W.colours, C3 = ['b', 'o', 'g'], Up = s => s[0].toUpperCase() + s.slice(1);
  const ACROSS = { right: ['top', 'bottom'], left: ['top', 'bottom'], top: ['right', 'left'], bottom: ['right', 'left'] }, WALL = { right: 'on the right', left: 'on the left', top: 'at the top', bottom: 'at the bottom' };

  /* ---------- trays: few and always the same ---------- */
  const PLAIN = [['mirror'], ['flip'], ['turn'], ['half']], ROWS = [['toprow'], ['leftcol']], SLIDE = ['slide', SIDES], SLIDE5 = ['slide', SIDES.concat('lamp')], GONE = ['gone', C3], GONE4 = ['gone', C3.concat('most')], TRADE = ['trade', ['bo', 'bg', 'og']], TWIN = ['twin', SIDES];
  const TRAY = {
    ink: [SLIDE, ...PLAIN, ...ROWS, ['invert']], three: [SLIDE, GONE4, ...ROWS, ['mirror'], ['flip'], ['turn'], TRADE], copy: [SLIDE, TWIN, ...PLAIN, ['invert'], ['leftcol']], colour: [SLIDE, GONE, ...PLAIN, ...ROWS], inkLamp: [SLIDE5, ...PLAIN, ...ROWS, ['invert']],
    paint: [SLIDE, GONE, ['dye', C3], TRADE, TWIN, ['mirror'], ['flip'], ['water']], lamp: [SLIDE5, ['away'], ['burn'], GONE, TRADE, ['mirror'], ['flip'], ['turn']], count: [SLIDE, ['crowd'], GONE4, ['dye', C3.concat('most')], TRADE, ['mirror'], ['flip'], ['turn']], both: [SLIDE5, ['away'], ['crowd'], ['burn'], GONE4, TRADE, ['mirror'], ['turn']]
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

  /** New pictures to choose from: any, or even in one way, so that two of the cards end the same there. P.build takes one on which some way that fits the pair ends like the Voice's, if there is one. */
  const some2 = (r, z, n) => { const e = z - 1; return () => { const kind = r.pick(['', '', 'x', 'y', 'half']); if (!kind) return [scatter(r, z, Array(r.range(...n)).fill('#'))]; const c = {}; r.sample(spots(z), Math.ceil(r.range(...n) / 2)).forEach(([x, y]) => { c[x + ',' + y] = c[(kind === 'y' ? x : e - x) + ',' + (kind === 'x' ? y : e - y)] = '#'; }); return [show(z, z, c)]; }; };

  P.ideas = [
    /* ================= build another way, levels 1 to 6 ================= */
    { id: 'fell', lv: [1, 2], say: 'Everything stood in one row: it fell, or it was turned upside down.', draw(r, lv) {
      const s = r.pick(lv === 1 ? ['bottom', 'top'] : SIDES), z = lv === 1 ? 4 : r.pick([4, 5]), up = s === 'bottom' || s === 'top', row1 = r.chance(0.6) ? r.pick(z === 4 ? [[0, 3], [1, 2]] : [[0, 4], [1, 3], [0, 2, 4], [1, 2, 3]]) : r.sample([...Array(z).keys()], r.range(2, z - 2)), line = row1.map(i => up ? [i, s === 'bottom' ? 0 : z - 1] : [s === 'right' ? 0 : z - 1, i]);
      const [his, mine] = swap(r, [['slide', s]], [[up ? 'flip' : 'mirror']]);
      return P.build({ his, mine, tray: TRAY.ink, ex: [show(z, z, put({}, line, '#'))], new: some2(r, z, [4, 6]), d: lv === 1 ? 0.4 : 0.6, why: `${Q(his)} and ${q(mine)} do the same when everything stands in one line at the edge.`, win: up ? 'Fell or flipped? One row can’t tell.' : 'Pushed or swapped? One line can’t tell.' });
    } },
    { id: 'across', lv: [1, 3], say: 'What was on one side is on the other: pushed, swapped, turned, or full and empty changed.', draw(r, lv) {
      const z = 4, s = r.pick(SIDES), flat = s === 'left' || s === 'right', low = s === 'left' || s === 'top', rows = lv === 1 ? [0, 1, 2, 3] : r.chance(0.6) ? r.pick([[0, 3], [1, 2]]) : r.sample([0, 1, 2, 3], 3), cells = rows.flatMap(i => [0, 1].map(k => low ? k + 2 : k).map(k => flat ? [k, i] : [i, k])), ex = [show(z, z, put({}, cells, '#'))];
      const ways = [[['slide', s]], [[flat ? 'mirror' : 'flip']], [['half']], [['invert']]].filter(c => P.res(c, ex) === P.res([['slide', s]], ex)), his = r.pick(ways.slice(0, 2)), mine = r.pick(ways.filter(c => c !== his));
      return P.build({ his, mine, tray: TRAY.copy, ex, new: some2(r, z, [5, 7]), d: lv === 1 ? 0.5 : 0.6, why: `${Q(his)} and ${q(mine)} do the same when one half is ${lv === 1 ? 'full' : 'filled line by line'} and the other one empty.`, win: mine[0][0] === 'invert' ? 'Maybe nothing moved. Full and empty just changed.' : 'The other side: there are many ways to get there.' });
    } },
    { id: 'seat', lv: [2, 5], say: 'Those who went were of one colour, and they sat in one line: was it the colour or the place?', draw(r, lv) {
      const z = lv < 4 ? 4 : 5, c = r.pick(C3), rest = C3.filter(x => x !== c), card = r.pick(['toprow', 'leftcol']), seat = i => card === 'toprow' ? [i, 0] : [0, i], ids = [...Array(z).keys()], far = spots(z).filter(p => p[card === 'toprow' ? 1 : 0]);
      if (lv > 3 && r.chance(0.65)) {      // the colour, the seat and the number: three ways fit, and one of the two that are not the Voice's ends like it on the new picture
        const [d, e] = r.shuffle(rest), l = r.shuffle([['gone', c], [card], ['gone', 'most']]), [his, mine, like] = l, kinds = [his, like].map(k => k[0] === 'gone' ? k[1] === 'most' ? 'most' : 'colour' : 'seat').sort().join(), make = (row, others) => [show(z, z, put(put({}, r.sample(ids, row.length).map(seat), r.shuffle(row)), r.sample(far, others.length), r.shuffle(others)))], fill = (k, n) => Array(n).fill(k);
        const next = { 'colour,most': () => make([c, d, d], [...fill(c, 3), d, e, e]), 'colour,seat': () => make(fill(c, 3), [...fill(d, 4), e, e]), 'most,seat': () => make(fill(d, 4), [...fill(c, 3), e, e]) }[kinds];
        return P.build({ his: [his], mine: [mine], tray: TRAY.three, ex: make(fill(c, 4), [...fill(d, 3), e, e]), new: next(), d: 0.7, why: `All the ${NAME[c]} ones stood in the ${card === 'toprow' ? 'top row' : 'left column'}, and ${NAME[c]} was the most common colour. So three ways fit.`, win: 'For their colour, their seat or their number?' });
      }
      const ex = [show(z, z, put(put({}, r.sample(ids, r.range(3, z - 1)).map(seat), c), r.sample(far, z), hues(r, z, rest)))], nw = [show(z, z, put(put({}, r.sample(ids, 3).map(seat), [c, r.pick(rest), r.pick(rest)]), r.sample(far, z), [c, c].concat(hues(r, z - 2, rest))))], [his, mine] = swap(r, [['gone', c]], [[card]]);
      return P.build({ his, mine, tray: TRAY.colour, ex, new: nw, why: `Either ${NAME[c]} goes away or the ${card === 'toprow' ? 'top row' : 'left column'} does. All the ${NAME[c]} ones stood there, so both fit.`, win: 'For their colour or for their seat?' });
    } },
    { id: 'turns', lv: [2, 4], say: 'A picture that is even in one way can’t tell a swap from a turn.', draw(r, lv) {
      const z = r.pick([4, 5]), kind = r.pick(lv === 2 ? ['flip', 'mirror'] : ['flip', 'mirror', 'turn1', 'turn2']), e = z - 1, twin = { flip: (x, y) => [e - x, y], mirror: (x, y) => [x, e - y], turn1: (x, y) => [y, x], turn2: (x, y) => [e - y, e - x] }[kind], a = { flip: 'flip', mirror: 'mirror', turn1: 'mirror', turn2: 'flip' }[kind], b = kind.startsWith('turn') ? 'turn' : 'half';
      const even = () => { const c = {}; r.sample(spots(z), r.range(3, 4)).forEach(([x, y]) => { c[x + ',' + y] = c[twin(x, y).join()] = '#'; }); return [show(z, z, c)]; }, [his, mine] = swap(r, [[a]], [[b]]), ex = find(even, t => same(his, mine)(t) && P.res(his, t) !== t[0]);
      return P.build({ his, mine, tray: TRAY.ink, ex, new: some2(r, z, [5, 7]), d: lv === 2 ? 0.6 : 0.5, why: `${Q(his)} and ${q(mine)} do the same here: ${{ flip: 'the left half is like the right half', mirror: 'the top half is like the bottom half', turn1: 'both sides of the line from corner to corner are alike', turn2: 'both sides of the line from corner to corner are alike' }[kind]}.`, win: 'An even picture hides how it was turned.' });
    } },
    { id: 'lamp', lv: [3, 5], say: 'It went to one wall, and there the lamp was burning.', draw(r, lv) {
      const s = r.pick(SIDES), away = lv > 3 && r.chance(0.5), at = away ? W.back[s] : s, l2 = r.pick(SIDES.filter(x => x !== at)), z = lv === 3 ? 4 : 5, cols = lv === 3 ? ['#'] : C3, pic = () => scatter(r, z, cols.length > 1 ? hues(r, r.range(6, 8), cols) : Array(r.range(5, 7)).fill('#'));
      const [his, mine] = swap(r, [['slide', s]], [away ? ['away'] : ['slide', 'lamp']]);
      return P.build({ his, mine, tray: lv === 3 ? TRAY.inkLamp : TRAY.lamp, ex: [pic(), at], new: [pic(), l2], why: `Everything went to one wall, and the lamp was ${away ? 'on the other side' : 'there'}. So it may be the wall or the lamp.`, win: away ? 'To the wall, or away from the light?' : 'To the wall, or to the light?' });
    } },
    { id: 'most', lv: [3, 5], say: 'The colour that went was also the one there was most of.', draw(r, lv) {
      const [c, d] = r.sample(C3, 2), z = lv === 3 ? 4 : 5, dye = lv > 3 && r.chance(0.5), k = dye ? 'dye' : 'gone', [his, mine] = swap(r, [[k, c]], [[k, 'most']]), n = () => z === 4 ? r.range(7, 9) : r.range(8, 11);
      return P.build({ his, mine, tray: TRAY.count, ex: [scatter(r, z, lead(r, n(), c))], new: [scatter(r, z, lead(r, n(), d))], why: `${dye ? 'All became ' + NAME[c] : Up(NAME[c]) + ' went away'}, and ${NAME[c]} was the most common colour. So it may be the colour or the number.`, win: `Because it was ${NAME[c]}, or because there were so many?` });
    } },
    { id: 'swapped', lv: [4, 6], say: 'It looks as if two sides changed places, but maybe only two colours did.', draw(r, lv) {
      const [c, d, e] = r.shuffle(C3), p = ['bo', 'bg', 'og'].find(x => x.includes(c) && x.includes(d)), way = r.pick(['mirror', 'flip']), z = lv === 4 ? 4 : r.pick([4, 5]), m = z - 1, twin = (x, y) => way === 'mirror' ? [m - x, y] : [x, m - y], g = {};
      r.sample(spots(z).filter(([x, y]) => (way === 'mirror' ? x : y) < Math.floor(z / 2)), lv === 4 ? 3 : 4).forEach(([x, y], i) => { const [a, b] = i === 3 ? [e, e] : r.shuffle([c, d]); g[x + ',' + y] = a; g[twin(x, y).join()] = b; });
      const [his, mine] = swap(r, [[way]], [['trade', p]]);
      return P.build({ his, mine, tray: TRAY.paint, ex: [show(z, z, g)], new: [scatter(r, z, hues(r, r.range(6, 7), C3))], why: `The two sides look alike but for ${NAME[c]} and ${NAME[d]}. So a swap of the sides and a swap of the colours look the same.`, win: 'Maybe nobody moved at all.' });
    } },
    { id: 'lake', lv: [4, 6], say: 'The bottom ended like the top: by twins, by paint, or because it is water.', draw(r, lv) {
      const z = 4, half = k => spots(z).filter(p => p[1] < 2 === !k), below = l => l.map(([x, y]) => [x, 3 - y]), [c, d, e] = r.shuffle(C3), kind = r.pick(lv === 4 ? ['twin', 'paint'] : ['twin', 'paint', 'extra']), g = {}, n = lv === 4 && kind === 'twin' ? 4 : r.range(3, 4);
      const top = kind === 'twin' ? r.sample([0, 1, 2, 3], n).map(x => [x, 1]) : r.sample(half(0), n), on = kind === 'twin' ? hues(r, n, C3) : kind === 'paint' ? Array(n).fill(c) : hues(r, n, [c, e]);
      put(g, top, on); if (kind === 'paint') put(g, below(top), d); if (kind === 'extra') { put(g, below(top), on); put(g, r.sample(half(1).filter(p => !g[p.join()]), r.range(3, 4)), d); }
      const card = { twin: ['twin', 'bottom'], paint: ['dye', c], extra: ['gone', d] }[kind], [his, mine] = r.chance(0.35) ? [[card], [['water']]] : [[['water']], [card]], nw = r.sample(half(0), 4).concat(lv > 4 || kind !== 'twin' ? r.sample(half(1), 2) : []);
      return P.build({ his, mine, tray: TRAY.paint, ex: [show(z, z, g)], new: [show(z, z, put({}, nw, hues(r, nw.length, C3)))],
        why: { twin: 'The pieces stood right above the middle.', paint: `Below stood the same picture in ${NAME[d]}, upside down.`, extra: `But for the ${NAME[d]} ones, the bottom mirrored the top already.` }[kind] + ` So ${q([card])} and ${q([['water']])} do the same.`,
        win: { twin: 'A twin, or a picture in the water?', paint: 'New paint, or a picture in the water?', extra: 'Taken away, or never seen in the water?' }[kind] });
    } },
    { id: 'dyed', lv: [4, 6], say: 'All took a new colour that nobody wore before.', draw(r, lv) {
      const [c, d, e] = r.shuffle(C3), p = ['bo', 'bg', 'og'].find(x => x.includes(c) && x.includes(d)), z = lv === 4 ? 4 : 5, n = r.range(5, 7), [his, mine] = swap(r, [['dye', c]], [['trade', p]]);
      return P.build({ his, mine, tray: TRAY.count, ex: [scatter(r, z, Array(n).fill(d))], new: [scatter(r, z, lead(r, r.range(7, 9), r.pick([c, d, e])))], why: `There was only ${NAME[d]}. So “all become ${NAME[c]}” and “two colours swap” do the same: no ${NAME[c]} was there to change back.`, win: `Nobody had seen ${NAME[c]} change yet.` });
    } },
    { id: 'whofirst', lv: [5, 6], say: 'Two steps: either nobody can see which came first, or one can, and then one of the steps has another reading.', draw(r, lv) {
      const s = lv === 5 ? 'bottom' : r.pick(SIDES), z = 4, c = r.pick(C3), slide = ['slide', s], pic = () => [scatter(r, z, hues(r, r.range(7, 9), C3))];
      if (r.chance(0.25)) {      // the order can't be seen (it comes out more often, so it is asked for less)
        const x = lv === 5 || r.chance(0.7) ? ['gone', c] : r.pick([['toprow'], ['leftcol']]), A = [x, slide], B = [slide, x], [his, mine] = swap(r, A, B);
        return P.build({ his, mine, tray: TRAY.colour, ex: find(pic, same(A, B), 120), new: find(pic, other(A, B)), d: lv === 5 ? 0.5 : 0.6, why: `${x[0] === 'gone' ? `Nobody was held up by ${NAME[c]}, so it` : 'What went away held nobody up, so it'} left no hole. That is why both orders look the same here.`, win: 'Who went first? Only a hole can tell.' });
      }
      // the order shows, but all of those that went away stood in one line
      const card = r.pick(['toprow', 'leftcol']), at1 = i => card === 'toprow' ? [i, 0] : [0, i], far = spots(z).filter(p => p[card === 'toprow' ? 1 : 0]), rest = C3.filter(x => x !== c), o = r.chance(0.5) ? k => [k, slide] : k => [slide, k], [his, mine] = swap(r, o(['gone', c]), o([card])), seat = (all, some1) => () => [show(z, z, put(put({}, r.sample([0, 1, 2, 3], 3).map(at1), some1), r.sample(far, all().length), all()))];
      return P.build({ his, mine, tray: TRAY.colour, ex: find(seat(() => hues(r, 5, rest), c), e => same(his, mine)(e) && P.res(his, e) !== P.res(his.slice().reverse(), e), 200), new: find(seat(() => [c, c, ...hues(r, 3, rest)], [c, ...hues(r, 2, rest)]), other(his, mine)), d: 0.7,
        why: `Here one sees which step came first. But ${NAME[c]} went away or the ${card === 'toprow' ? 'top row' : 'left column'} did, and here that was the same.`, win: 'The order was clear. The reason wasn’t.' });
    } },
    { id: 'crowd', lv: [5, 6], say: 'The wall, the lamp and the crowd: two of them or all three pointed the same way.', draw(r, lv) {
      const s = r.pick(SIDES), [l2, f2] = r.sample(SIDES.filter(x => x !== s), 2), off = r.pick(['', 'crowd', 'lamp']), ways = [[['slide', s]], ...(off === 'lamp' ? [] : [[['slide', 'lamp']]]), ...(off === 'crowd' ? [] : [[['crowd']]])], [his, mine] = r.sample(ways, 2), n = () => r.range(7, 10), like = off ? '' : ways.find(w => w !== his && w !== mine)[0], h0 = his[0][1] || his[0][0], third1 = like && (like[1] || like[0]);      // all three fit: then the third one ends like the Voice's way
      const at1 = {}; if (like) { const w1 = h0 === s || third1 === s ? s : l2, w2 = w1 === s ? l2 : s; for (const k of [h0, third1]) at1[k] = w1; at1[h0 !== 'lamp' && third1 !== 'lamp' ? 'lamp' : h0 !== 'crowd' && third1 !== 'crowd' ? 'crowd' : s] = w2; }
      return P.build({ his, mine, tray: TRAY.both, ex: [crowded(r, 5, n, off === 'crowd' ? f2 : s), off === 'lamp' ? l2 : s], new: like && at1[s] === s || (like && !(s in at1)) ? [crowded(r, 5, n, at1.crowd || f2), at1.lamp || l2] : [crowded(r, 5, n, f2), l2], d: 0.6, why: `Everything went to the wall ${WALL[s]}. ` + { '': 'There was the lamp, and there stood most pieces already. So three ways fit.', crowd: 'There was the lamp, but most pieces stood at another wall.', lamp: 'There stood most pieces already, but the lamp was at another wall.' }[off], win: 'The wall, the light or the crowd?' });
    } },
    { id: 'hidden', lv: [5, 6], say: 'Of two steps only one can be read in another way.', draw(r, lv) {
      const z = 4, [c, d] = r.sample(C3, 2), kind = r.pick(lv === 5 ? ['seat', 'lamp'] : ['seat', 'lamp', 'most']);
      if (kind === 'lamp') { const s = r.pick(SIDES), then = r.pick([['trade', r.pick(['bo', 'bg', 'og'])], ['mirror'], ['flip'], ['turn']]), [his, mine] = swap(r, [['slide', s], then], [['slide', 'lamp'], then]), pic = () => scatter(r, z, hues(r, r.range(6, 8), C3)); return P.build({ his, mine, tray: TRAY.lamp, ex: [pic(), s], new: [pic(), r.pick(SIDES.filter(x => x !== s))], d: 0.7, why: `The second step is the same. The first one went to the wall ${WALL[s]}, and there the lamp was burning.`, win: 'One step was clear, the other one wasn’t.' }); }
      if (kind === 'most') { const then = r.pick([['mirror'], ['flip'], ['turn'], ['slide', r.pick(SIDES)]]), [his, mine] = swap(r, [['gone', c], then], [['gone', 'most'], then]); return P.build({ his, mine, tray: TRAY.count, ex: [scatter(r, z, lead(r, r.range(7, 9), c))], new: [scatter(r, z, lead(r, r.range(7, 9), d))], d: 0.7, why: `The second step is the same. The first one took ${NAME[c]} away, and ${NAME[c]} was the most common colour.`, win: 'One step was clear, the other one wasn’t.' }); }
      const card = r.pick(['toprow', 'leftcol']), seat = i => card === 'toprow' ? [i, 0] : [0, i], far = spots(z).filter(p => p[card === 'toprow' ? 1 : 0]), rest = C3.filter(x => x !== c), then = r.pick([['mirror'], ['flip'], ['turn'], ['half'], ['slide', r.pick(SIDES)]]), [his, mine] = swap(r, [['gone', c], then], [[card], then]);
      return P.build({ his, mine, tray: TRAY.colour, ex: [show(z, z, put(put({}, r.sample([0, 1, 2, 3], 3).map(seat), c), r.sample(far, 4), hues(r, 4, rest)))], new: [show(z, z, put(put({}, r.sample([0, 1, 2, 3], 3).map(seat), [c, ...hues(r, 2, rest)]), r.sample(far, 4), [c, c, ...hues(r, 2, rest)]))], d: 0.7, why: `The second step is the same. The first one took ${NAME[c]} away or the ${card === 'toprow' ? 'top row' : 'left column'}, and that was the same here.`, win: 'One step was clear, the other one wasn’t.' });
    } },

    /* ================= find the picture on which they part, levels 7 to 12 ================= */
    { id: 'still', lv: [7, 8], say: 'Where nothing can move, nobody can see where it wanted to go.', draw(r, lv) {
      const s = r.pick(SIDES), z = 5, more = lv === 7 ? [] : [['trade', r.pick(['bo', 'bg', 'og'])]], A = [['slide', s], ...more], B = [['slide', 'lamp'], ...more], [his, mine] = swap(r, A, B), pic = () => scatter(r, z, hues(r, r.range(6, 8), C3)), sides = SIDES.filter(x => x !== s);
      const quiet = () => { const l = r.pick(ACROSS[s]), t = packed(pic(), s, l); return t && [t, l]; }, l0 = r.pick(sides), loose = () => { const l = lv === 7 ? l0 : r.pick(ACROSS[s]), t = lv === 7 ? pic() : act([['slide', s]], pic()); return [t, l]; };      // level 8: it lies at the one wall already, only the other one can tell
      return P.pick({ his, mine, ex: [pic(), s], odd: r.chance(0.7), ...four(r, find(loose, other(A, B)), [[pic(), s], find(quiet, same(A, B)), find(quiet, same(A, B))]), why: 'With the lamp at the same wall, or with everything packed in the corner, both ways end the same. Something must be free to move.', win: 'Only what can move can tell.' });
    } },
    { id: 'leader', lv: [7, 9], say: 'The colour, the number or the place: which picture tells two of these reasons apart?', draw(r, lv) {
      const [c, d] = r.sample(C3, 2), z = lv === 7 ? 4 : 5, kind = r.pick(['most', 'seat', 'both']), card = r.pick(['toprow', 'leftcol']), line = card === 'toprow' ? 'top row' : 'left column', k = kind === 'most' ? r.pick(['gone', 'gone', 'dye']) : 'gone', more = lv === 7 ? [] : [r.pick([['mirror'], ['flip'], ['turn'], ['slide', r.pick(SIDES)]])];
      const A = [kind === 'both' ? ['gone', 'most'] : [k, c], ...more], B = [kind === 'most' ? [k, 'most'] : [card], ...more], [his, mine] = swap(r, A, B), n = () => z === 4 ? r.range(7, 10) : r.range(8, 12), by = top => () => [scatter(r, z, lead(r, n(), top, 0))];      // the lead is small, so one has to count
      if (kind === 'most') return P.pick({ his, mine, ex: by(c)(), ...four(r, find(by(d), other(A, B)), [find(by(c), same(A, B)), find(by(c), same(A, B)), find(by(c), same(A, B))]), why: `As long as ${NAME[c]} is the most common colour, both ways end the same. It needs a picture in which another colour leads.`, win: `Here ${NAME[c]} wasn’t the most common one.` });
      // the line holds all of one colour and nobody else; in the right picture it doesn't
      const seat = i => card === 'toprow' ? [i, 0] : [0, i], far = spots(z).filter(p => p[card === 'toprow' ? 1 : 0]), full = (x, top) => () => { const m = r.range(3, z === 4 ? 4 : 5), o = C3.filter(q => q !== x), a = m - 1, l = top ? hues(r, Math.min(2 * a, r.range(3, 5)), o) : Array(m + 1).fill(o[0]).concat(o[1]); return [show(z, z, put(put({}, r.sample([...Array(z).keys()], m).map(seat), x), r.sample(far, l.length), l))]; };
      const mixed = () => { const x = kind === 'seat' ? c : r.pick(C3), o = C3.filter(q => q !== x); return [show(z, z, put(put({}, r.sample([...Array(z).keys()], 3).map(seat), r.shuffle([x, x, r.pick(o)])), r.sample(far, 6), [x, x, o[0], o[0], o[1], r.pick(o)]))]; };
      const same1 = () => find(kind === 'seat' ? full(c, r.chance(0.5)) : full(r.pick(C3), true), same(A, B));
      return P.pick({ his, mine, ex: find(kind === 'seat' ? full(c, true) : full(c, true), same(A, B)), odd: r.chance(0.7), ...four(r, find(mixed, other(A, B)), [same1(), same1(), same1()]), why: kind === 'seat' ? `As long as all the ${NAME[c]} ones fill the ${line} and nobody else stands there, both ways end the same.` : `As long as the most common colour stands only in the ${line}, and alone there, both ways end the same.`, win: 'The place and the colour, for once not the same.' });
    } },
    { id: 'evenly', lv: [7, 9], say: 'An even picture can’t tell a swap from a turn; one odd colour can.', draw(r, lv) {
      const z = r.pick([4, 5]), e = z - 1, kind = r.pick(lv === 7 ? ['flip', 'mirror'] : ['flip', 'mirror', 'turn1', 'turn2']), twin = { flip: (x, y) => [e - x, y], mirror: (x, y) => [x, e - y], turn1: (x, y) => [y, x], turn2: (x, y) => [e - y, e - x] }[kind], a = { flip: 'flip', mirror: 'mirror', turn1: 'mirror', turn2: 'flip' }[kind], b = kind.startsWith('turn') ? 'turn' : 'half', [his, mine] = swap(r, [[a]], [[b]]);
      // the same on both sides, piece by piece; `odd`: one pair in different colours
      const even = odd => () => { const g = {}, l = []; for (const [x, y] of r.shuffle(spots(z))) { const t = twin(x, y); if (l.length < r.range(3, 4) && !g[x + ',' + y] && t.join() !== x + ',' + y) { const c = r.pick(C3); g[x + ',' + y] = c; g[t.join()] = c; l.push([[x, y], t]); } } if (odd) { const [p, t] = r.pick(l); g[t.join()] = r.pick(C3.filter(c => c !== g[p.join()])); } return [show(z, z, g)]; };
      const plain = find(even(false), t => same(his, mine)(t) && P.res(his, t) !== t[0]);
      return P.pick({ his, mine, ex: plain, odd: r.chance(0.7), ...four(r, find(even(true), other(his, mine)), [even(false)(), even(false)(), even(false)()]), d: kind.startsWith('turn') ? 0.7 : 0.5, why: `While ${{ flip: 'left and right look', mirror: 'top and bottom look', turn1: 'both sides of the line from corner to corner look', turn2: 'both sides of the line from corner to corner look' }[kind]} alike, both ways end the same. One odd colour is enough to part them.`, win: 'One colour gave it away.' });
    } },
    { id: 'behind', lv: [8, 10], say: 'Only a hole shows which step came first.', draw(r, lv) {
      const s = r.pick(SIDES), z = lv < 10 ? 4 : 5, c = r.pick(C3), A = [['gone', c], ['slide', s]], B = [['slide', s], ['gone', c]], [his, mine] = swap(r, A, B), pic = () => { const l = hues(r, z === 4 ? r.range(7, 9) : r.range(9, 11), C3); return l.filter(x => x === c).length > 1 ? [scatter(r, z, l)] : null; }, quiet = () => find(pic, same(A, B), 200);
      return P.pick({ his, mine, ex: quiet(), odd: r.chance(0.7), ...four(r, find(pic, other(A, B)), [quiet(), quiet(), quiet()]), why: `Both orders end the same as long as nobody stands behind ${NAME[c]}. Look for a piece that is held up by ${NAME[c]}.`, win: 'Somebody stood behind it.' });
    } },
    { id: 'fullest', lv: [9, 11], say: 'The lamp and the crowd must pull to different walls.', draw(r, lv) {
      const [s, t, u] = r.shuffle(SIDES), z = 5, more = lv === 9 ? [] : [r.pick([['trade', r.pick(['bo', 'bg', 'og'])], ['mirror'], ['turn']])], A = [['slide', 'lamp'], ...more], B = [['crowd'], ...more], [his, mine] = swap(r, A, B), n = () => r.range(7, 10), at = (f, l) => { const e = crowded(r, z, n, f); return e && [e, l]; };
      const corner = () => find(() => { const l = r.pick(ACROSS[t]), e = packed(scatter(r, z, hues(r, n(), C3)), t, l); return e && [e, l]; }, e => { const f = W.fullest(W.parse(e[0])); return f && f !== e[1] && W.fullerHalf(W.parse(e[0])) === f && same(A, B)(e); }, 200);
      return P.pick({ his, mine, ex: at(s, s), odd: r.chance(0.7), ...four(r, find(() => at(t, u), other(A, B), 4), [at(u, u), at(s, s), lv < 11 ? at(t, t) : corner()]), d: 0.6, why: 'Most pieces stand at the lamp, or all are packed already: then both ways end the same. The crowd must stand at another wall.', win: 'The crowd and the light, for once not together.' });
    } },
    { id: 'doubles', lv: [10, 12], say: 'Two things can part them, and in most pictures neither does.', draw(r, lv) {
      const s = r.pick(SIDES), [c, d] = r.sample(C3, 2), z = lv === 12 ? 5 : 4, sides = ACROSS[s], A = [['gone', c], ['slide', s]], B = [['gone', 'most'], ['slide', 'lamp']], [his, mine] = swap(r, A, B), n = () => z === 4 ? r.range(8, 10) : r.range(9, 12), pic = top => scatter(r, z, lead(r, n(), top, 0));
      const lampOnly = () => [pic(c), r.pick(sides)], colourOnly = () => [pic(d), s], plain = () => [pic(c), s];      // the lamp elsewhere, or another colour in the lead; useless ones: neither, or the lamp elsewhere but the rest is packed after all
      const calm1 = find(() => { const l = r.pick(sides), t = packed(scatter(r, z, hues(r, r.range(4, 5), C3.filter(x => x !== c))), s, l); if (!t) return null; const g = {}; t.split('/').forEach((row, y) => [...row].forEach((k, x) => { if (k !== '.') g[x + ',' + y] = k; })); r.sample(spots(z).filter(p => !g[p.join()]), 6 - (z === 4 ? 1 : 0)).forEach(p => { g[p.join()] = c; }); return [show(z, z, g), l]; }, same(A, B), 200);
      return P.pick({ his, mine, ex: plain(), ...four(r, find(r.chance(0.6) ? lampOnly : colourOnly, other(A, B)), [find(plain, same(A, B)), find(plain, same(A, B)), calm1]), d: 0.6, why: `Two things can part them: the lamp at another wall, or another colour in the lead. Everywhere else both of them end the same.`, win: 'Two chances to part, and only here they did.' });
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
