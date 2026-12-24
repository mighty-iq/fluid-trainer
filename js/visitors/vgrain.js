/* One grain, a visitor: met once, never trained. Shelves on a slope, each with three cups; a full shelf tips over, and one grain rolls down each of its three lines. Where must the one grain fall so that the flag comes down with its shelf?
   item.data   { grid: grains on every shelf (0 to 2, -1 rock), flag: [row, column], why }      row 0 is the top
   work        { at: null | [r, c], done, no }   done: the grain has fallen, the slope is at rest again, and the try is over · no: the flag's own shelf was tapped */
(function () {
  'use strict';
  const TR = globalThis.TR, ASK = 'Put your grain on one shelf so that the flag’s shelf tips over.', name = t => 'ABCDE'[t[1]] + (t[0] + 1), eq = (a, b) => !!a && !!b && a[0] === b[0] && a[1] === b[1];
  const list = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];

  /* ---------- the rule: a shelf with three grains tips, and the three shelves below it get one each; what misses a shelf is gone. All full shelves tip together, wave after wave ---------- */
  const REST = [[], [1], [0, 2], [0, 1, 2], [0, 1, 2, 3], [0, 1, 2, 3, 4]];      // the cups that so many grains take: always even, so that nothing looks as if it leans. 3 and 4 lie on top
  /** Every grain with its way. → { waves: [[shelf …] …], grains: [{ own, legs: [[shelf, cup, wave] …], gone: wave or 0 }], left: grains on every shelf at the end }. Wave -1 is the start, 0 the fall of the own grain */
  function drop(d, at) {
    const R = d.grid.length, C = d.grid[0].length, on = d.grid.map(row => row.map(() => [])), grains = [], waves = [], last = g => g.legs[g.legs.length - 1], add = (t, own) => { const g = { own, legs: [], gone: 0 }; grains.push(g); on[t[0]][t[1]].push(g); };
    /** Everybody on a shelf finds a cup; who can stay stays. */
    const settle = (t, wave) => { const h = on[t[0]][t[1]], free = REST[h.length].slice(), stay = h.filter(g => { const i = last(g) && eq(last(g)[0], t) ? free.indexOf(last(g)[1]) : -1; if (i >= 0) free.splice(i, 1); return i >= 0; }); for (const g of h) if (!stay.includes(g)) g.legs.push([t, free.shift(), wave]); };
    d.grid.forEach((row, r) => row.forEach((n, c) => { for (let i = 0; i < n; i++) add([r, c], false); settle([r, c], -1); })); if (at) { add(at, true); settle(at, 0); }
    for (let wave = 1; ; wave++) {
      const full = []; on.forEach((row, r) => row.forEach((h, c) => { if (h.length > 2) full.push([r, c]); })); if (!full.length) break; waves.push(full);
      const roll = full.flatMap(([r, c]) => { const h = on[r][c]; on[r][c] = h.filter(g => last(g)[1] > 2); return h.filter(g => last(g)[1] < 3).map(g => [g, r + 1, c + last(g)[1] - 1]); }), met = full.slice();
      for (const [g, y, x] of roll) if (y < R && x >= 0 && x < C && d.grid[y][x] >= 0) { on[y][x].push(g); met.push([y, x]); } else { g.legs.push([[y, x], 1, wave]); g.gone = wave; }
      for (const t of met) settle(t, wave);
    }
    return { waves, grains, left: on.map(row => row.map(h => h.length)) };
  }
  const falls = (d, at) => !!at && drop(d, at).waves.some(w => w.some(t => eq(t, d.flag))), can = (d, t) => !!d.grid[t[0]] && d.grid[t[0]][t[1]] >= 0 && !eq(t, d.flag);

  /* ---------- the eight slopes, the same for everybody ---------- */
  const task = (map, flag, answer, why) => () => ({ ask: ASK, retry: false, data: { grid: map.split(' ').map(r => [...r].map(x => x === '#' ? -1 : +x)), flag, why }, answer });
  const TASKS = {
    v1: task('20101 00210 10201', [2, 2], [1, 2], 'A third grain tips a shelf, and one grain rolls down each of its lines. So the shelf above gives the flag’s shelf its third.'),
    v2: task('10200 02020 10101', [2, 2], [0, 2], 'The flag’s shelf needs two more grains, so two shelves above it must tip. One grain at the top tips both.'),
    v3: task('02000 22202 00022 10010', [3, 3], [1, 4], 'The flag needs two grains, but the longest slide sends only one. The short slide down the right edge sends two.'),
    v4: task('01120 02222 2#200 01000', [3, 1], [1, 1], 'The rock shuts the way straight down. But the shelf above it tips one shelf on each side, and the flag needs just two grains.'),
    v5: task('02020 22202 00010 02002', [3, 4], [0, 3], 'On the left more shelves tip, but they miss the flag. On the right two streams meet where one grain is waiting.'),
    v6: task('20201 22201 12220 00010', [3, 1], [0, 0], 'The flag’s shelf is empty, so all three shelves above it must tip. The longer slide from the middle tips only two of them.'),
    v7: task('02101 22220 10202 02#11 10101', [4, 2], [1, 3], 'The flag needs one grain from each side of the rock. The longest slide tips only the left side. This one splits and tips both.'),
    v8: task('00102 02010 12200 00100', [3, 2], [1, 1], 'The flag needs two grains, so both shelves with two grains above it must tip. One shelf higher up does that.')
  };

  /* ---------- the picture, in units ---------- */
  const PX = 64, PY = 60, TOP = 54, CUP = 15, x = c => 32 + PX * c, y = r => TOP + PY * r, H = d => y(d.grid.length - 1) + 45, W = d => PX * d.grid[0].length;
  const spot = (t, cup) => cup < 3 ? [x(t[1]) + (cup - 1) * CUP, y(t[0])] : [x(t[1]) + (cup - 3.5) * CUP, y(t[0]) - 12.5], f1 = n => +n.toFixed(1);
  const T0 = 0.42, STEP = 0.46;      // seconds: the fall of the own grain, then one wave after another
  const TRAY = 'M-25-1h2.500a7.500 7 0 0 0 15 0a7.500 7 0 0 0 15 0a7.500 7 0 0 0 15 0h2.500v5q0 8-8 8h-34q-8 0-8-8z', ROCK = 'M-26 13l-3-19 9-14 14-7 17 3 14 9 5 15-4 13z';
  const tiles = d => d.grid.flatMap((row, r) => row.map((n, c) => [r, c])), rock = (d, t) => d.grid[t[0]][t[1]] < 0;
  /** A line from cup i of a shelf down to the next row: to a shelf, to the rock, or off the slope. */
  function chute(d, t, i) {
    const c = t[1] + i - 1, r = t[0] + 1, last = r >= d.grid.length, x0 = x(t[1]) + (i - 1) * CUP, y0 = y(t[0]) + 13; if (last) return `M${x0} ${y0}l${(i - 1) * 9} 14`;
    if (c < 0 || c >= d.grid[0].length) return `M${x0} ${y0}l${(i - 1) * 16} 17`; const down = d.grid[r][c] < 0 ? 26 : 14; return `M${x0} ${y0}L${x(c) - (i - 1) * CUP} ${y(r) - down}`;
  }
  /** When wave w begins to move, if the waves up to `from` are over. from -1: the fall of the own grain is seen as well. */
  const css = (w, from) => `--t:${f1(!w ? T0 - 0.15 : from < 0 ? T0 + (w - 1) * STEP : (w - from - 1) * STEP)}s`;
  function grain(g, from, upto) {
    const legs = g.legs.filter(l => l[2] <= upto), [a, b] = spot(legs[0][0], legs[0][1]), gone = g.gone && g.gone <= upto; let inner = `<circle class="vgrain-ball${g.own ? ' own' : ''}" r="7.2"/>`;
    for (let k = legs.length - 1; k > 0; k--) { const p = spot(legs[k][0], legs[k][1]), q = spot(legs[k - 1][0], legs[k - 1][1]); inner = `<g class="vgrain-leg${legs[k][2] > from ? ' live' : ''}${k === legs.length - 1 && gone ? ' gone' : ''}" style="--x:${f1(p[0] - q[0])}px;--y:${f1(p[1] - q[1])}px;${css(legs[k][2], from)}">${inner}</g>`; }
    return `<g transform="translate(${f1(a)} ${f1(b)})">${g.own && from < 0 ? `<g class="vgrain-fall" style="--h:${x(legs[0][0][1]) - a}px">${inner}</g>` : inner}</g>`;
  }
  const FLAG = '<path class="vgrain-pole" d="M0 4V-37"/><path class="vgrain-flag" d="M1-36.500l25 8-25 8.500z"/>';
  const side = d => d.flag[1] === d.grid[0].length - 1 ? -1 : 1;      // in the last column the flag stands on the other end of its shelf, or it would stick out
  /** The slope: shelves, lines, rock and flag. at: where the own grain hangs · sim: it has fallen · from, upto: the waves that are seen moving · still: the start and the whole way in one picture */
  function slope(d, { at, sim, from = -1, upto = 99, still }) {
    const slid = sim ? sim.waves.slice(0, upto).flatMap((w, i) => w.map(t => [t, i + 1])) : [], when = t => (slid.find(q => eq(q[0], t)) || [])[1], down = when(d.flag), live = w => !still && w > from ? ' live' : '';
    const feeds = (t, i) => { const q = [t[0] + 1, t[1] + i - 1]; return !still || !!when(q); }, way = slid.flatMap(([t, w]) => [0, 1, 2].filter(i => feeds(t, i)).map(i => `<path class="vgrain-way${live(w)}" style="${css(w, from)}" d="${chute(d, t, i)}"/>`)).join('');
    /* one picture for the whole way: on every shelf that tips, what was there and, hollow, what came */
    const all = t => { const n = Math.max(0, d.grid[t[0]][t[1]]), came = when(t) ? sim.grains.filter(g => g.legs.some(([q], k) => eq(q, t) && (k ? !eq(g.legs[k - 1][0], t) : g.own))).sort((p, q) => q.own - p.own) : [], free = REST[n + came.length].filter(c => !REST[n].includes(c)), ball = (cup, cls, r) => { const [a, b] = spot(t, cup); return `<circle class="vgrain-ball${cls}" cx="${f1(a)}" cy="${f1(b)}" r="${r}"/>`; }; return REST[n].map(c => ball(c, '', 7.2)).concat(came.map((g, i) => g.own && eq(g.legs[0][0], t) ? ball(free[i], ' own', 7.2) : ball(free[i], ' came', 6))).join(''); };
    const grains = still ? tiles(d).map(all).join('') : (sim || drop(d, null)).grains.map(g => grain(g, from, upto)).join('');
    return `<svg viewBox="0 0 ${W(d)} ${H(d)}" aria-hidden="true"><path class="vgrain-ground" d="M4 ${H(d) - 4}H${W(d) - 4}"/><path class="vgrain-line" d="${tiles(d).filter(t => !rock(d, t)).flatMap(t => [0, 1, 2].map(i => chute(d, t, i))).join('')}"/>${way}<g transform="translate(${x(d.flag[1]) + 21 * side(d)} ${y(d.flag[0])}) scale(${side(d)} 1)"><g class="vgrain-stand${down ? ' down' + live(down) : ''}" style="${down ? css(down, from) : ''}">${FLAG}</g></g>`
      + tiles(d).map(t => { const w = when(t); return `<g transform="translate(${x(t[1])} ${y(t[0])})">${rock(d, t) ? `<path class="vgrain-rock" d="${ROCK}"/><path class="vgrain-hatch" d="M-24-3l16-18M-26 11L3-23M-14 12L17-20M-1 12L25-10M13 12L28 0"/>` : `<path class="vgrain-tray${w ? ' slid' + live(w) : ''}${eq(at, t) && !sim ? ' on' : ''}" style="${w ? css(w, from) : ''}" d="${TRAY}"/>`}</g>`; }).join('')
      + grains
      + (sim ? '' : `<g data-k="grain" transform="translate(${at ? x(at[1]) : W(d) / 2} ${at ? y(at[0]) - 34 : 13})"><g class="vgrain-hover">${at ? '<path class="vgrain-aim" d="M0 10v10m-4-4l4 4 4-4"/>' : ''}<circle class="vgrain-ball own" r="7.8"/></g></g>`) + '</svg>';
  }
  function plate(item, w, box) {
    const d = item.data, k = Math.min(box.w / W(d), Math.max(box.h, 200) / H(d), 1.75);
    return `<div class="vgrain${w.done ? ' run n' + drop(d, w.at).waves.length : ''}" style="width:${Math.floor(W(d) * k)}px;height:${Math.floor(H(d) * k)}px"><div data-at="slope">${slope(d, w.done ? { at: w.at, sim: drop(d, w.at) } : { at: w.at })}</div>${tiles(d).map(t => `<button class="vgrain-btn" data-do="c${t[0]}_${t[1]}" tabindex="${eq(w.at || [0, 0], t) ? 0 : -1}" aria-pressed="${eq(w.at, t)}" aria-label="${name(t)}, ${here(d, t)}" style="left:${(100 * (x(t[1]) - 32) / W(d)).toFixed(2)}%;top:${(100 * (y(t[0]) - 38) / H(d)).toFixed(2)}%;width:${(6400 / W(d)).toFixed(2)}%;height:${(6000 / H(d)).toFixed(2)}%"></button>`).join('')}</div>`;
  }
  const grainsOf = n => n === 1 ? '1 grain' : n + ' grains', here = (d, t) => rock(d, t) ? 'rock' : grainsOf(d.grid[t[0]][t[1]]) + (eq(t, d.flag) ? ' and the flag' : '');

  /** The grain falls, then one step for every wave. */
  function steps(d, at) { const sim = drop(d, at); return [-1].concat(sim.waves.map((_, i) => i)).map(i => ({ at: 'slope', show: slope(d, { at, sim, from: i, upto: i + 1 }), ok: true })); }
  TR.place({
    id: 'vgrain', name: 'One grain', version: 1, visitor: true, ideas: [], script: TASKS,
    how: 'Tap any shelf to put your one grain there, then tap Drop. It can’t go on the flag’s own shelf, and the striped blocks are rock.',
    levels: ['one', 'two', 'three', 'four', 'five', 'six'],
    start: () => ({ at: null, done: false }), plate, tools: () => '', toolsHeight: () => 44,
    /* Drop is the player's own move: the slope answers, and the try is over */
    tap(item, w, id) {
      const m = /^c(\d)_(\d)$/.exec(id), t = m && [+m[1], +m[2]], d = item.data; if (w.done) return w;
      if (id === 'main') return w.at ? { at: w.at, done: true, fixed: 'move' } : w; if (!t || !d.grid[t[0]]) return w;
      if (eq(t, d.flag)) return w.no ? w : { at: w.at, done: false, no: true }; return !can(d, t) || eq(w.at, t) && !w.no ? w : { at: t, done: false };
    },
    main: (item, w) => ({ label: 'Drop', ready: !!w.at, final: w.done, now: w.done, wait: w.done ? Math.round(1000 * (T0 + STEP * drop(item.data, w.at).waves.length)) : 0, why: 'Tap a shelf first. That is where your grain goes.' }),
    ask: (item, w) => w.no ? 'Not there: your grain can’t go on the flag’s own shelf.' : ASK,
    value: (item, w) => w.at, fill: (item, a) => ({ at: a, done: false }), judge: (item, a) => ({ right: falls(item.data, a) }),
    /* one shelf is in the order of the Tab key, the arrows walk from there: from every shelf it is one step to Drop */
    keys(item, w, now) {
      const g = item.data.grid, m = /^c(\d)_(\d)$/.exec(now || ''), out = {}; for (const [k, r, c] of [['ArrowUp', -1, 0], ['ArrowDown', 1, 0], ['ArrowLeft', 0, -1], ['ArrowRight', 0, 1]]) out[k] = m ? '>c' + TR.clamp(+m[1] + r, 0, g.length - 1) + '_' + TR.clamp(+m[2] + c, 0, g[0].length - 1) : '>c' + (w.at || [0, 0]).join('_');
      if (w.at && !w.no && now === 'c' + w.at.join('_')) out.Enter = out[' '] = 'main';      // a second Enter on the chosen shelf is Drop
      return out;
    },
    run(item, a) { const d = item.data, right = falls(d, a), s = steps(d, a); if (!right) s.push({ at: 'slope', ok: false }); return { end: right ? 'right' : 'breaks', say: right ? 'The flag comes down.' : s.length > 2 ? 'The flag still stands.' : 'Nothing tips. The flag still stands.', steps: s, work: { at: a, done: right } }; },
    tell(item) { const d = item.data; return { say: d.why, steps: steps(d, item.answer).concat({ at: 'slope', show: slope(d, { at: item.answer, sim: drop(d, item.answer), still: true }), ok: true }), work: { at: item.answer, done: false } }; },
    refuted: (item, a) => falls(item.data, a) ? null : { at: 'slope' }, why: item => item.data.why,
    words(item, w) {
      const d = item.data, sim = w.done ? drop(d, w.at) : null, n = sim ? sim.left : d.grid, tipped = sim ? sim.waves.flat() : [];
      return `A slope of ${d.grid.length} rows with ${d.grid[0].length} shelves each, A1 is top left. Every shelf has three cups, and three lines run down from it: down left, straight down, down right. Grains, from the top: ${n.map((row, r) => `row ${r + 1}: ${row.map((k, c) => rock(d, [r, c]) ? 'rock' : k).join(', ')}`).join('; ')}. ` + (tipped.some(t => eq(t, d.flag)) ? 'The flag is down.' : `The flag stands on ${name(d.flag)}.`) + (sim ? ` Your grain fell on ${name(w.at)}. ${tipped.length ? 'Tipped: ' + list(tipped.map(name)) + '.' : 'Nothing tipped.'}` : w.at ? ` Your grain hangs over ${name(w.at)}.` : '');
    },
    looks: item => [{ at: item.answer, done: true }, { at: [0, 0], done: false }, { at: null, done: false, no: true }],
    /* the streams alone: every shelf that tips, and the flag */
    thumb(item, box) {
      const d = item.data, sim = drop(d, item.answer), tip = sim.waves.flat(), R = d.grid.length, X = c => 16 + 27 * c, Y = r => 12 + 24 * r, has = q => tip.some(t => eq(t, q));
      return `<svg viewBox="0 0 140 ${Y(R - 1) + 12}" width="${box.w}" height="${box.h}" aria-hidden="true">${tip.map(([r, c]) => [-1, 0, 1].filter(k => has([r + 1, c + k])).map(k => `<path class="vgrain-way" d="M${X(c)} ${Y(r)}L${X(c + k)} ${Y(r + 1)}"/>`).join('')).join('')}${tiles(d).map(q => rock(d, q) ? `<path class="vgrain-rock" d="M${X(q[1]) - 9} ${Y(q[0]) + 6}l1-9 7-4 8 2 3 11z"/>` : `<path class="vgrain-thin${has(q) ? ' slid' : ''}" d="M${X(q[1]) - 9} ${Y(q[0])}h18"/>`).join('')}<circle class="vgrain-ball own" cx="${X(item.answer[1])}" cy="${Y(item.answer[0]) - 6}" r="4.6"/><path class="vgrain-pole" d="M${X(d.flag[1])} ${Y(R - 1)}v-13"/><path class="vgrain-flag" d="M${X(d.flag[1])} ${Y(R - 1) - 13}l12 4-12 4z"/></svg>`;
    },
    /* the picture on the first page: one grain over a slope that is none of the eight */
    cover() {
      const led = (a, b, n, k) => `<g transform="translate(${a} ${b}) scale(${k})"><path class="vgrain-tray" d="${TRAY}"/>${REST[n].map(i => `<circle class="vgrain-ball" cx="${(i - 1) * CUP}" r="7.2"/>`).join('')}</g>`;
      return `<svg viewBox="0 0 300 196" aria-hidden="true"><path class="vgrain-hill" d="M0 190V84q40-4 74 14t70 34q40 14 78 34t78 24z"/><path class="vgrain-ground" d="M3 190H297"/>${led(48, 74, 1, 1.35)}${led(134, 112, 2, 1.35)}${led(220, 150, 1, 1.35)}<g transform="translate(251 152) scale(1.35)">${FLAG}</g><g transform="translate(64 20)"><g class="vgrain-hover"><circle class="vgrain-ball own" r="10.500"/></g></g></svg>`;
    },
    rule: { drop, falls, can }
  });
})();
