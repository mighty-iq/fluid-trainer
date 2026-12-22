/* The ideas of Give the order. An idea is one sentence that says what there is to find; draw(r, level) makes one puzzle of it or returns null, P.build checks it.
   law.holds / law.breaks answer the four sentences of the law in data/laws.js, in their order. */
(function () {
  'use strict';
  const TR = globalThis.TR, W = TR.worlds.grids, P = TR.places.order, SIDES = W.sides, NAME = W.colours, C3 = ['b', 'o', 'g'];
  const TO = { right: 'to the right', left: 'to the left', top: 'to the top', bottom: 'to the bottom' }, ACROSS = { right: ['top', 'bottom'], left: ['top', 'bottom'], top: ['right', 'left'], bottom: ['right', 'left'] };
  const Up = s => s[0].toUpperCase() + s.slice(1);

  /* ---------- trays: few and always the same, so that the tray gives nothing away ---------- */
  const PLAIN = [['mirror'], ['flip'], ['turn'], ['half']], ROWS = [['toprow'], ['leftcol']], SLIDE = ['slide', SIDES], SLIDE5 = ['slide', SIDES.concat('lamp')], GONE = ['gone', C3], TRADE = ['trade', ['bo', 'bg', 'og']];
  const TRAY = {
    ink: [SLIDE, ...PLAIN, ...ROWS, ['invert']],
    inkLamp: [SLIDE5, ...PLAIN, ...ROWS, ['invert']],
    colour: [SLIDE, GONE, ...PLAIN, ...ROWS],
    paint: [SLIDE, GONE, TRADE, ['twin', SIDES], ['mirror'], ['flip'], ['turn'], ['water']],
    lamp: [SLIDE5, ['away'], ['burn'], GONE, TRADE, ['mirror'], ['flip'], ['turn']],
    count: [SLIDE, ['crowd'], ['gone', C3.concat('most')], ['dye', C3.concat('most')], TRADE, ['mirror'], ['flip'], ['turn']],
    both: [SLIDE5, ['away'], ['crowd'], ['burn'], ['gone', C3.concat('most')], TRADE, ['mirror'], ['turn']]
  };

  /* ---------- pictures ---------- */
  const show = (w, h, cells) => Array.from({ length: h }, (_, y) => Array.from({ length: w }, (_, x) => cells[x + ',' + y] || '.').join('')).join('/');
  const spots = (w, h) => Array.from({ length: w * h }, (_, i) => [i % w, Math.floor(i / w)]);
  /** Pieces anywhere. colours: a list with one entry per piece, or '#'. */
  const scatter = (r, w, h, colours) => { const c = {}; r.sample(spots(w, h), colours.length).forEach((p, i) => { c[p.join(',')] = colours[i]; }); return show(w, h, c); };
  /** One connected shape: easier to see as a whole. */
  const blob = (r, w, h, n, c) => {
    const p = [[r.int(w), r.int(h)]], has = (x, y) => p.some(q => q[0] === x && q[1] === y);
    while (p.length < n) { const [x, y] = r.pick(p), [dx, dy] = r.pick([[1, 0], [-1, 0], [0, 1], [0, -1]]), a = x + dx, b = y + dy; if (a >= 0 && b >= 0 && a < w && b < h && !has(a, b)) p.push([a, b]); }
    const o = {}; p.forEach(q => { o[q.join(',')] = c || '#'; }); return show(w, h, o);
  };
  /** n pieces in these colours, every colour at least twice if there is room. */
  const hues = (r, n, cols) => { const l = []; for (let i = 0; i < n; i++) l.push(i < cols.length * 2 && i < n - (n % 1) ? cols[i % cols.length] : r.pick(cols)); return r.shuffle(l); };
  /** Colours in which `top` leads clearly. */
  const lead = (r, n, top) => { const rest = r.shuffle(C3.filter(c => c !== top)), a = Math.ceil((n + 1) / 2) - (n > 6 ? r.int(2) : 0), l = Array(a).fill(top); for (let i = a; i < n; i++) l.push(rest[i % 2]); return l; };
  /** A first example on which two orders do the same: the second one has to tell them apart. */
  const alike = (make, a, b) => { for (let i = 0; i < 80; i++) { const e = make(), s = W.parse(e[0], e[1]); if (W.text(W.run(a, s)) === W.text(W.run(b, s))) return e; } return null; };
  /** The examples for an order puzzle: `blur` says whether the first one leaves the order open. */
  const both = (make, right, wrong, blur) => { const one = blur ? alike(make, right, wrong) : make(); return one && [one, make()]; };
  const pair = r => r.pick(['bo', 'bg', 'og']);
  const ORDER = { 1: 'Both steps touch everything here.', 2: 'Nothing goes away here.', 3: 'No numbers here.' };

  P.ideas = [
    { id: 'turned', lv: [1, 2], say: 'The whole picture turns.', draw(r, lv) {
      const c = r.chance(0.6) ? 'turn' : 'half', z = lv === 1 ? 4 : r.pick([4, 5]), b = () => [blob(r, z, z, r.range(4, 6))];
      return P.build({ order: [[c]], tray: TRAY.ink, ex: [b(), b()], news: [b()], d: z === 4 ? 0.4 : 0.7, why: c === 'turn' ? 'The whole picture makes a quarter turn to the right.' : 'The whole picture makes a half turn.', win: 'The whole picture turned.' });
    } },
    { id: 'across', lv: [1, 2], say: 'Two sides of the picture change places.', draw(r, lv) {
      const c = r.pick(['mirror', 'flip']), z = lv === 1 ? 4 : r.pick([4, 5]), b = () => [lv === 1 ? blob(r, z, z, r.range(4, 6)) : scatter(r, z, z, Array(r.range(5, 7)).fill('#'))];
      return P.build({ order: [[c]], tray: TRAY.ink, ex: [b(), b()], news: [b()], d: lv === 1 ? 0.5 : 0.6, why: c === 'mirror' ? 'Left and right change places, as in a mirror.' : 'Top and bottom change places.', win: c === 'mirror' ? 'As in a mirror.' : 'Upside down.' });
    } },
    { id: 'negative', lv: [2, 3], say: 'Full cells become empty and empty cells become full.', draw(r, lv) {
      const b = () => [blob(r, 4, 4, r.range(5, 10))];
      return P.build({ order: [['invert']], tray: TRAY.ink, ex: [b(), b()], news: [b()], d: 0.4, why: 'Every full cell becomes empty, and every empty cell becomes full.', win: 'Full is empty now, and empty is full.' });
    } },
    { id: 'wall', lv: [3, 4], say: 'Everything slides to one wall.', draw(r, lv) {
      const s = r.pick(SIDES), z = lv === 3 ? 4 : 5, b = () => [scatter(r, z, z, hues(r, r.range(5, 7), lv === 3 ? ['b', 'o'] : C3))];
      return P.build({ order: [['slide', s]], tray: TRAY.colour, ex: [b(), b()], news: [b()], d: 0.4, why: `Everything slides ${TO[s]} until something stops it.`, win: 'Everything slid as far as it could.' });
    } },
    { id: 'twins', lv: [3, 5], say: 'Every piece gets a twin beside it.', draw(r, lv) {
      const s = r.pick(SIDES), z = lv < 5 ? 4 : 5, b = () => [scatter(r, z, z, hues(r, r.range(4, z), lv === 3 ? ['b', 'o'] : C3))];
      return P.build({ order: [['twin', s]], tray: TRAY.paint, ex: [b(), b()], news: [b()], d: 0.5, why: `Every piece gets a twin ${W.cards.twin.val(s)}, if there is room.`, win: 'Every piece got a twin.' });
    } },
    { id: 'standstill', lv: [4, 6], say: 'It looks mirrored, but nothing moves: two colours only change places.', draw(r, lv) {
      const p = pair(r), third = C3.find(c => !p.includes(c)), way = r.pick(['mirror', 'flip']), cells = {}, z = 4, twin = (x, y) => way === 'mirror' ? [z - 1 - x, y] : [x, z - 1 - y];
      const halfOf = r.sample(spots(z, z).filter(([x, y]) => way === 'mirror' ? x < z / 2 : y < z / 2), lv === 4 ? 3 : 4);
      halfOf.forEach(([x, y], i) => { const [a, b] = i === 3 ? [third, third] : r.shuffle([p[0], p[1]]); cells[x + ',' + y] = a; cells[twin(x, y).join(',')] = b; });
      const b = () => [scatter(r, z, z, hues(r, r.range(6, 7), lv === 4 ? [p[0], p[1]] : C3))];
      return P.build({ order: [['trade', p]], tray: TRAY.paint, ex: [[show(z, z, cells)], b()], news: [b()], trap: { move: 'fits', answer: [[way]] }, scent: true, d: 0.6, why: `Nothing moves at all: ${NAME[p[0]]} pieces become ${NAME[p[1]]}, and ${NAME[p[1]]} ones ${NAME[p[0]]}.`, win: 'Nothing moved. Two colours changed places.' });
    } },
    { id: 'lake', lv: [4, 6], say: 'The bottom half shows the top half upside down, like a lake.', draw(r, lv) {
      const b = () => [scatter(r, 4, 4, hues(r, r.range(6, 8), C3))], c = r.pick(C3), p = pair(r), more = lv === 4 ? [] : [r.pick([['mirror'], ['trade', p], ['gone', c]])], k = more.length && more[0][0];
      return P.build({ order: [['water'], ...more], tray: TRAY.paint, ex: [b(), b()], news: [b()], d: 0.5, why: 'The bottom half shows the top half upside down, like a lake' + (k === 'mirror' ? ', and left and right swap.' : k === 'trade' ? `, and ${NAME[p[0]]} and ${NAME[p[1]]} swap.` : k ? `, and ${NAME[c]} goes away.` : '.'), win: 'Like a hill over a lake.' });
    } },
    { id: 'idle', lv: [4, 6], say: 'The lamp moves about, but everything always slides to the same wall.', draw(r, lv) {
      const s = r.pick(SIDES), [l2, l3] = r.sample(SIDES.filter(x => x !== s), 2), p = pair(r), more = lv === 4 ? [] : [['trade', p]];
      const b = l => [lv === 4 ? scatter(r, 5, 5, Array(r.range(6, 8)).fill('#')) : scatter(r, 5, 5, hues(r, r.range(6, 8), C3)), l];
      return P.build({ order: [['slide', s], ...more], tray: lv === 4 ? TRAY.inkLamp : TRAY.lamp, ex: [b(s), b(l2)], news: [b(l3)], trap: { move: 'fits', answer: [['slide', 'lamp'], ...more] }, d: 0.6, why: `Everything slides ${TO[s]}, wherever the lamp is.` + (lv === 4 ? '' : ` And ${NAME[p[0]]} and ${NAME[p[1]]} swap.`), win: 'The lamp was only a lamp.' });
    } },
    { id: 'lampwall', lv: [4, 10], say: 'The lamp decides to which wall everything slides.', law: { id: 'key', holds: [1, 1, 0, 1], breaks: { 2: 'Nothing gets more or fewer here.' } }, draw(r, lv) {
      const [l1, l2, l3] = r.sample(SIDES, 3), p = pair(r), t = r.pick(['mirror', 'flip', 'turn']), said = { mirror: 'left and right swap', flip: 'top and bottom swap', turn: 'the picture turns right' }[t];
      const how = lv === 4 ? 'alone' : lv < 7 ? 'trade' : lv < 9 ? 'first' : r.pick(['first', 'last']), wrap = c => how === 'alone' ? [c] : how === 'trade' ? [c, ['trade', p]] : how === 'first' ? [[t], c] : [c, [t]];
      const b = l => [scatter(r, 5, 5, hues(r, r.range(6, 8), lv === 4 ? ['b', 'o'] : C3)), l], wrong = wrap(['slide', l2]);
      const why = { alone: 'The lamp decides: everything slides to its wall.', trade: `The lamp decides: everything slides to its wall. And ${NAME[p[0]]} and ${NAME[p[1]]} swap.`, first: `First ${said}. Then everything slides to the lamp, wherever it is.`, last: `First everything slides to the lamp, wherever it is. Then ${said}.` }[how];
      return P.build({ order: wrap(['slide', 'lamp']), tray: TRAY.lamp, ex: [b(l1), b(l2)], news: [b(l3)], trap: { move: 'fits', answer: wrong }, law: { without: wrong }, d: how === 'last' ? 0.8 : 0.5, why, win: 'Everything goes to the light.' });
    } },
    { id: 'leftturn', lv: [5, 7], say: 'The picture turns left, and there is only a card for right.', draw(r, lv) {
      const z = lv < 7 ? 4 : 5, half = {}, n = r.range(2, 3);
      for (const [x, y] of r.sample(spots(z, z).filter(([x, y]) => y * z + x < (z * z - 1) / 2), n)) { half[x + ',' + y] = '#'; half[(z - 1 - x) + ',' + (z - 1 - y)] = '#'; }
      const b = () => [blob(r, z, z, r.range(4, 6))];
      return P.build({ order: [['turn'], ['half']], tray: TRAY.ink, ex: [[show(z, z, half)], b()], news: [b()], trap: { move: 'fits', answer: [['turn']] }, scent: true, loose: true, d: 0.5, why: 'The pictures turn left. No card does that, but a quarter turn right and a half turn come to the same.', win: 'A quarter and a half to the right make left.' });
    } },
    { id: 'sweep', lv: [5, 8], say: 'One colour goes first, then the rest closes up.', law: { id: 'order', holds: [1, 0, 1, 0], breaks: { 1: 'Here the card for one colour comes first.', 3: 'No numbers here.' } }, draw(r, lv) {
      const s = lv < 7 ? 'bottom' : r.pick(SIDES), c = r.pick(C3), z = lv < 7 ? 4 : 5, b = () => [scatter(r, z, z, hues(r, z === 4 ? r.range(7, 9) : r.range(9, 12), C3))], order = [['gone', c], ['slide', s]], wrong = [['slide', s], ['gone', c]], ex = both(b, order, wrong, r.chance(lv < 7 ? 0.4 : 0.7));
      return ex && P.build({ order, tray: TRAY.colour, ex, news: [b()], trap: { move: 'fits', answer: wrong }, law: { without: wrong }, d: 0.5, why: `${Up(NAME[c])} leaves first, then everything slides ${TO[s]}. That is why no holes are left.`, win: 'First they leave, then the rest closes up.' });
    } },
    { id: 'clear', lv: [6, 8], say: 'Everything slides, then one colour goes: the holes show what came first.', law: { id: 'order', holds: [1, 1, 1, 0], breaks: { 3: 'No numbers here.' } }, draw(r, lv) {
      const s = lv < 7 ? 'bottom' : r.pick(SIDES), c = r.pick(C3), z = lv < 7 ? 4 : 5, b = () => [scatter(r, z, z, hues(r, z === 4 ? r.range(7, 9) : r.range(9, 12), C3))], order = [['slide', s], ['gone', c]], wrong = [['gone', c], ['slide', s]], ex = both(b, order, wrong, r.chance(lv < 7 ? 0.4 : 0.7));
      return ex && P.build({ order, tray: TRAY.colour, ex, news: [b()], trap: { move: 'fits', answer: wrong }, law: { without: wrong }, d: 0.5, why: `Everything slid while ${NAME[c]} was still there. ${Up(NAME[c])} left later, so its places stayed empty.`, win: 'The holes show who left last.' });
    } },
    { id: 'corner', lv: [6, 9], say: 'Everything slides to one wall and then to another.', law: { id: 'order', holds: [1, 0, 0, 0], breaks: ORDER }, draw(r, lv) {
      const s = r.pick(SIDES), t = r.pick(ACROSS[s]), z = lv < 8 ? 4 : 5, b = () => [scatter(r, z, z, lv < 8 ? Array(r.range(6, 8)).fill('#') : hues(r, r.range(7, 9), ['b', 'o']))], order = [['slide', s], ['slide', t]], wrong = [['slide', t], ['slide', s]], ex = both(b, order, wrong, r.chance(lv < 8 ? 0.5 : 0.7));
      return ex && P.build({ order, tray: lv < 8 ? TRAY.ink : TRAY.colour, ex, news: [b()], trap: { move: 'fits', answer: wrong }, law: { without: wrong }, d: 0.5, why: `Everything slides ${TO[s]} first, then ${TO[t]}. The other way round the stairs look different.`, win: 'Into the corner, one wall after the other.' });
    } },
    { id: 'turnfall', lv: [7, 9], say: 'The picture turns, and only then everything slides.', law: { id: 'order', holds: [1, 0, 0, 0], breaks: ORDER }, draw(r, lv) {
      const s = lv === 7 ? 'bottom' : r.pick(SIDES), z = lv < 9 ? 4 : 5, b = () => [scatter(r, z, z, hues(r, z === 4 ? r.range(6, 8) : r.range(8, 10), lv === 7 ? ['b', 'o'] : C3))], order = [['turn'], ['slide', s]], wrong = [['slide', s], ['turn']];
      return P.build({ order, tray: TRAY.colour, ex: [b(), b()], news: [b()], trap: { move: 'fits', answer: wrong }, law: { without: wrong }, d: 0.6, why: `First the picture turns, then everything slides ${TO[s]}. The other way round, the pile would turn too.`, win: 'First the turn, then the slide.' });
    } },
    { id: 'toomany', lv: [6, 10], say: 'The colour there is most of goes away, whichever it is.', law: { id: 'key', holds: [1, 1, 0, 0], breaks: { 2: 'Only one colour gets fewer. The others stay.', 3: 'There is no lamp here.' } }, draw(r, lv) {
      const cs = r.shuffle(C3), z = lv < 8 ? 4 : 5, n = () => z === 4 ? r.range(7, 9) : r.range(9, 12), b = c => [scatter(r, z, z, lead(r, n(), c))], s = r.pick(SIDES), t = r.pick(['mirror', 'flip', 'turn']);
      const second = lv < 8 ? [t] : ['slide', s], last = lv === 10 && r.chance(0.5), wrap = v => last ? [second, ['gone', v]] : [['gone', v], second], wrong = wrap(cs[1]);
      const said = lv < 8 ? { mirror: 'left and right swap', flip: 'top and bottom swap', turn: 'the picture turns right' }[t] : `everything slides ${TO[s]}`;
      return P.build({ order: wrap('most'), tray: TRAY.count, ex: [b(cs[0]), b(cs[1])], news: [b(cs[2])], trap: { move: 'fits', answer: wrong }, law: { without: wrong }, d: lv < 8 ? 0.5 : 0.6, why: last ? `First ${said}. Then the colour there is most of goes away, whichever it is.` : `The colour there is most of goes away, whichever it is. Then ${said}.`, win: 'Too many of them: out they go.' });
    } },
    { id: 'election', lv: [6, 10], say: 'The colour there is most of wins: all pieces take it.', law: { id: 'key', holds: [1, 1, 0, 0], breaks: { 2: 'No piece comes and no piece goes here.', 3: 'There is no lamp here.' } }, draw(r, lv) {
      const cs = r.shuffle(C3), z = lv < 9 ? 4 : 5, b = c => [scatter(r, z, z, lead(r, z === 4 ? r.range(6, 8) : r.range(8, 11), c))], s = r.pick(SIDES), t = r.pick(['mirror', 'flip', 'turn']), second = lv < 8 ? [t] : ['slide', s], wrong = [['dye', cs[1]], second];
      const said = lv < 8 ? { mirror: 'left and right swap', flip: 'top and bottom swap', turn: 'the picture turns right' }[t] : `everything slides ${TO[s]}`;
      return P.build({ order: [['dye', 'most'], second], tray: TRAY.count, ex: [b(cs[0]), b(cs[1])], news: [b(cs[2])], trap: { move: 'fits', answer: wrong }, law: { without: wrong }, d: 0.5, why: `The colour there is most of wins: all pieces take it. And ${said}.`, win: 'An election: the most win, and all take their colour.' });
    } },
    { id: 'flee', lv: [8, 12], say: 'Everything runs away from the lamp.', law: { id: 'key', holds: [1, 1, 0, 1], breaks: { 2: 'Nothing gets more or fewer here.' } }, draw(r, lv) {
      const [l1, l2, l3, l4] = r.shuffle(SIDES), deep = lv > 10, z = deep ? 4 : 5, p = pair(r), t = r.pick(['mirror', 'flip', 'turn']), said = { mirror: 'left and right swap', flip: 'top and bottom swap', turn: 'the picture turns right' }[t];
      const how = lv === 8 ? 'trade' : r.pick(['first', 'last']), wrap = c => how === 'trade' ? [c, ['trade', p]] : how === 'first' ? [[t], c] : [c, [t]], b = l => [scatter(r, z, z, hues(r, z === 4 ? r.range(5, 7) : r.range(6, 9), C3)), l], wrong = wrap(['slide', W.back[l2]]);
      const why = { trade: `Everything runs to the wall across from the lamp. And ${NAME[p[0]]} and ${NAME[p[1]]} swap.`, first: `First ${said}. Then everything runs to the wall across from the lamp.`, last: `Everything runs to the wall across from the lamp. Then ${said}.` }[how];
      return P.build({ order: wrap(['away']), tray: TRAY.lamp, ex: [b(l1), b(l2)], news: deep ? [b(l3), b(l4), b(l1)] : [b(l3)], deep, trap: { move: 'fits', answer: wrong }, law: { without: wrong }, d: 0.6, why, win: 'They can’t stand the light.' });
    } },
    { id: 'crowd', lv: [9, 12], say: 'A lamp burns, but the fullest side decides.', law: { id: 'key', turned: true, holds: [1, 1, 0, 1], breaks: { 2: 'Nothing gets more or fewer here.' } }, draw(r, lv) {
      const deep = lv > 10, z = deep ? 4 : 5, p = pair(r), more = lv === 9 ? [] : [['trade', p]], want = r.shuffle(SIDES), full = side => { for (let i = 0; i < 12; i++) { const t = scatter(r, z, z, hues(r, z === 4 ? r.range(5, 7) : r.range(7, 10), C3)); if (W.fullest(W.parse(t)) === side) return t; } return null; };
      const b = (side, lamp) => { const t = full(side); return t && [t, lamp]; }, off = side => r.pick(SIDES.filter(s => s !== side));
      const ex = [b(want[0], want[0]), b(want[1], off(want[1]))], news = deep ? [b(want[2], off(want[2])), b(want[3], off(want[3])), b(want[0], off(want[0]))] : [b(want[2], off(want[2]))];
      if (ex.concat(news).some(x => !x)) return null;
      const wrong = [['slide', 'lamp'], ...more];
      return P.build({ order: [['crowd'], ...more], tray: TRAY.both, ex, news, deep, trap: { move: 'fits', answer: wrong }, law: { without: wrong }, d: 0.6, why: 'The lamp decides nothing. Everything slides to the side where most pieces stand already.' + (more.length ? ` And ${NAME[p[0]]} and ${NAME[p[1]]} swap.` : ''), win: 'They go where the crowd is.' });
    } },
    { id: 'moths', lv: [10, 12], say: 'Everything flies to the lamp, and the first ones there burn.', law: { id: 'order', holds: [1, 1, 1, 0], breaks: { 3: 'No numbers here.' } }, draw(r, lv) {
      const l = r.shuffle(SIDES), deep = lv > 10, z = deep ? 4 : 5, b = s => [scatter(r, z, z, hues(r, z === 4 ? r.range(7, 9) : r.range(9, 12), C3)), s], wrong = [['burn'], ['slide', 'lamp']];
      return P.build({ order: [['slide', 'lamp'], ['burn']], tray: TRAY.both, ex: [b(l[0]), b(l[1])], news: deep ? [b(l[2]), b(l[3]), b(l[0])] : [b(l[2])], deep, trap: { move: 'fits', answer: wrong }, law: { without: wrong }, d: 0.5, why: 'Everything flies to the lamp, and then the lamp’s side goes away. So a gap stays at the lamp.', win: 'Like moths: the first at the light are gone.' });
    } },
    { id: 'relay', lv: [11, 12], say: 'Slide, one colour goes, slide another way: the holes close sideways.', draw(r, lv) {
      const s = r.pick(SIDES), t = r.pick(ACROSS[s]), c = r.pick(C3), b = () => [scatter(r, 4, 4, hues(r, r.range(8, 10), C3))];
      return P.build({ order: [['slide', s], ['gone', c], ['slide', t]], tray: TRAY.colour, ex: [b(), b()], news: [b(), b(), b()], deep: true, trap: { move: 'fits', answer: [['gone', c], ['slide', s], ['slide', t]] }, d: lv === 12 ? 0.5 : 0.8, why: `Everything slides ${TO[s]}. Then ${NAME[c]} goes and leaves holes, and they close when everything slides ${TO[t]}.`, win: 'Slide, clear, slide the other way.' });
    } },
    { id: 'twokeys', lv: [11, 12], say: 'Two things decide: the colour there is most of leaves, the rest goes to the lamp.', law: { id: 'key', holds: [1, 1, 0, 1], breaks: { 2: 'Only one colour gets fewer. The others stay.' } }, draw(r, lv) {
      const cs = r.shuffle(C3), l = r.shuffle(SIDES), b = (c, s) => [scatter(r, 4, 4, lead(r, r.range(9, 10), c)), s], last = lv === 12 && r.chance(0.5), wrap = (v, w) => last ? [['slide', w], ['gone', v]] : [['gone', v], ['slide', w]], wrong = wrap(cs[1], 'lamp');
      return P.build({ order: wrap('most', 'lamp'), tray: TRAY.both, ex: [b(cs[0], l[0]), b(cs[1], l[1])], news: [b(cs[2], l[2]), b(cs[0], l[3]), b(cs[1], l[0])], deep: true, trap: { move: 'fits', answer: wrong }, law: { without: wrong }, d: 0.6, why: last ? 'Everything slides to the lamp. Then the colour there is most of goes away, whichever it is.' : 'The colour there is most of goes away, whichever it is. Then the rest slides to the lamp.', win: 'The most must go. The rest get the light.' });
    } }
  ];

  /* ---------- the fixed puzzles of the opening ---------- */
  const fixed = o => { const part = P.build(Object.assign({ tray: TRAY.ink }, o)); if (!part) throw new Error('a fixed puzzle of Give the order is broken'); const m = Object.assign({}, o.more); if (m.intro) part.data.intro = true; delete m.intro; return Object.assign(part, m); };
  const shown = () => fixed({
    order: [['slide', 'bottom']], ex: [['.#../#.#./...#/.#..'], ['##../..#./..../#..#']], news: [['#..#/.#../...#/..#.']], why: 'Everything falls to the bottom.', win: 'Everything falls.',
    more: { level: 1, sister: 'wall', d: 0.2, trap: null, intro: true, guide: [{ say: 'Two pictures, before and after: everything fell. Tap “slide to”.', at: 'c-slide' }, { say: 'Where to? Tap “the bottom”.', at: 'v-bottom' }, { say: 'The new picture fell too. Now run your card on the examples.', at: 'main' }] }
  });
  P.script = {
    shown,
    lamp: () => fixed({
      order: [['slide', 'lamp']], tray: TRAY.inkLamp, ex: [['.#.../#..#./...../.#.#./#....', 'right'], ['...#./#.#../.#.../...../..#.#', 'bottom']], news: [['..#.#/.#.../...#./#...#/..#..', 'left']],
      why: 'The lamp decides: everything slides to its wall, right, down or left.', win: 'Everything goes to the light.', trap: { move: 'fits', answer: [['slide', 'bottom']] },
      more: { level: 3, sister: 'lampwall', law: { id: 'key', open: true, holds: [1, 1, 0, 1], breaks: { 2: 'Nothing gets more or fewer here.' } } }
    }),
    mirror: () => fixed({ order: [['mirror']], ex: [['#.../##../.#../...#'], ['..#./...#/##../#...']], news: [['#.#./.#../##../...#']], why: 'Left and right change places, as in a mirror.', win: 'As in a mirror.', more: { level: 2, sister: 'across' } }),
    fall: () => fixed({
      order: [['slide', 'bottom'], ['gone', 'o']], tray: TRAY.colour, ex: [['b..o/o.b./.bo./go.b']], news: [['.b.g/o.o./.o.b/b.go']],
      why: 'Things fell while orange was still there. Orange left later, so its places stayed empty.', win: 'Fall first, then clear: that makes the holes.', trap: { move: 'fits', answer: [['gone', 'o'], ['slide', 'bottom']] },
      more: { level: 4, sister: 'clear', law: { id: 'order', open: true, holds: [1, 1, 1, 0], breaks: { 3: 'No numbers here.' } } }
    })
  };
  P.controls = shown;
})();
