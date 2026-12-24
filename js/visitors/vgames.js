/* Unknown games, a visitor: met once, never trained. Eight tiny games on one board, and nobody says what to do. Every tap that does something is a move.
   item.data   { rule, board: rows of '.' free and '#' rock, budget, and the squares of the pieces }; a square is [row, column], its name is column letter and row number
   work        { state, used, taps, no, sure }   taps: those that did something · no: the square of a tap that did nothing (it shakes and costs no move) · dead: how many of these in a row · sure: "Give up" was tapped once */
(function () {
  'use strict';
  const TR = globalThis.TR, ASK = 'Nobody says what to do here. Light every lamp before the moves run out.';
  const eq = (a, b) => a[0] === b[0] && a[1] === b[1], has = (list, t) => list.some(x => eq(x, t)), beside = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) === 1, far = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]);
  const name = t => 'ABCDE'[t[1]] + (t[0] + 1), free = (g, t) => t[0] >= 0 && t[0] < g.board.length && t[1] >= 0 && t[1] < g.board[0].length && g.board[t[0]][t[1]] !== '#';
  /** One step from a towards t, if they share a row or a column. */
  const step = (a, t) => eq(a, t) || (a[0] !== t[0] && a[1] !== t[1]) ? null : [Math.sign(t[0] - a[0]), Math.sign(t[1] - a[1])];
  const add = (a, d) => [a[0] + d[0], a[1] + d[1]], squares = g => g.board.flatMap((row, r) => [...row].map((_, c) => [r, c]));

  /* ---------- the eight rules: start(g) → state · tap(g, state, square) → new state, or null if nothing happens · lamps(g, state) → one true or false per lamp · pieces(g, state) → [kind, square, key, more: what its picture needs to know] ---------- */
  const walk = (g, s, t) => beside(s.at, t) && free(g, t), STAGE = ['shut', 'opening', 'open', 'closing', 'stalk'];
  const RULES = {
    walk: { start: g => ({ at: g.dot }), tap: (g, s, t) => walk(g, s, t) ? { at: t } : null, lamps: (g, s) => [eq(s.at, g.star)], pieces: (g, s) => [['star', g.star], ['dot', s.at, 'p']] },
    worm: {
      start: g => ({ body: g.worm }), lamps: (g, s) => g.marks.map(m => has(s.body, m)), tap: (g, s, t) => beside(s.body[0], t) && free(g, t) && !has(s.body, t) ? { body: [t].concat(s.body.slice(0, -1)) } : null,
      pieces: (g, s) => g.marks.map(m => ['mark', m]).concat(s.body.map((b, i) => [i ? 'part' : 'head', b, 'w' + i, i ? [s.body[i - 1][0] - b[0], s.body[i - 1][1] - b[1]] : [b[0] - s.body[1][0], b[1] - s.body[1][1]]]).reverse())
    },
    crab: {       // it walks to its left and right only; a tap on it turns it a quarter. side 0: that is left and right on the board, 1: up and down
      start: g => ({ at: g.crab, side: 0 }), lamps: (g, s) => [eq(s.at, g.star)], pieces: (g, s) => [['star', g.star], ['crab', s.at, 'p', s.side]],
      tap: (g, s, t) => eq(s.at, t) ? { at: t, side: 1 - s.side } : walk(g, s, t) && (s.at[0] === t[0]) === !s.side ? { at: t, side: s.side } : null
    },
    bloom: {      // every tap that does something lets all flowers go one stage on: 0 shut, 1 opening, 2 open, 3 closing, then shut again. An open one is picked by a tap (4), the others can't be tapped
      start: g => ({ stage: g.flowers.map(f => f[1]) }), lamps: (g, s) => s.stage.map(x => x === 4), pieces: (g, s) => g.flowers.map((f, i) => [STAGE[s.stage[i]], f[0]]),
      tap(g, s, t) { const i = g.flowers.findIndex(f => eq(f[0], t)), x = i < 0 ? 4 : s.stage[i]; return !free(g, t) || x !== 2 && x !== 4 ? null : { stage: s.stage.map((y, k) => y === 4 || k === i ? 4 : (y + 1) % 4) }; }
    },
    twins: {      // the square twin takes the same step with left and right swapped, if that square is free and the round twin isn't going there; else it stays, and if the round twin would step onto it, nothing moves
      start: g => ({ a: g.round, b: g.square }), lamps: (g, s) => [eq(s.a, g.ringstar), eq(s.b, g.boxstar)], pieces: (g, s) => [['ringstar', g.ringstar], ['boxstar', g.boxstar], ['round', s.a, 'a'], ['square', s.b, 'b']],
      tap(g, s, t) { if (!beside(s.a, t) || !free(g, t)) return null; const to = [s.b[0] + t[0] - s.a[0], s.b[1] - t[1] + s.a[1]], b = free(g, to) && !eq(to, t) ? to : s.b; return eq(b, t) ? null : { a: t, b }; }
    },
    paint: {      // no painted square is crossed. Back is allowed, and takes the paint off again: so nothing is ever lost for good
      start: g => ({ at: g.roller, done: [g.roller] }), tap: (g, s, t) => !walk(g, s, t) ? null : !has(s.done, t) ? { at: t, done: s.done.concat([t]) } : eq(s.done[s.done.length - 2], t) ? { at: t, done: s.done.slice(0, -1) } : null,
      lamps: (g, s) => g.board.map((row, r) => [...row].every((x, c) => x === '#' || has(s.done, [r, c]))), pieces: (g, s) => s.done.map(d => ['paint', d]).concat([['roller', s.at, 'p']])
    },
    magnet: {     // the nearest bead moves first; equally near: the upper one, then the left one
      start: g => ({ beads: g.beads }), lamps: (g, s) => s.beads.map(b => s.beads.some(o => beside(b, o))), pieces: (g, s) => s.beads.map((b, i) => ['bead', b, 'b' + i]),
      tap(g, s, t) {
        if (!free(g, t) || has(s.beads, t)) return null; const beads = s.beads.slice(); let moved = false;
        const order = beads.map((b, i) => i).filter(i => step(beads[i], t)).sort((i, j) => far(beads[i], t) - far(beads[j], t) || beads[i][0] - beads[j][0] || beads[i][1] - beads[j][1]);
        for (const i of order) { const to = add(beads[i], step(beads[i], t)); if (free(g, to) && !has(beads, to)) { beads[i] = to; moved = true; } }
        return moved ? { beads } : null;
      }
    },
    lanterns: {
      start: g => ({ at: g.dot, lit: [] }), lamps: (g, s) => g.lanterns.map((l, i) => s.lit.includes(i)), pieces: (g, s) => g.lanterns.map((l, i) => [s.lit.includes(i) ? 'lit' : 'lantern', l]).concat([['dot', s.at, 'p']]),
      tap(g, s, t) { if (!walk(g, s, t)) return null; const i = g.lanterns.findIndex(l => eq(l, t)); return { at: t, lit: i >= 0 && !s.lit.includes(i) ? s.lit.concat(i).sort() : s.lit }; }
    }
  };
  const lamps = (g, s) => RULES[g.rule].lamps(g, s), won = (g, s) => lamps(g, s).every(Boolean), stuck = (g, s) => !squares(g).some(t => RULES[g.rule].tap(g, s, t));
  const begin = g => ({ state: RULES[g.rule].start(g), used: 0, taps: [], no: null, sure: false });
  /** What has happened to this game: 'won', 'moves' (none left), 'stuck' (no tap does anything; none of the eight can get there), or null: it goes on. */
  const over = (g, w) => won(g, w.state) ? 'won' : w.used >= g.budget ? 'moves' : stuck(g, w.state) ? 'stuck' : null;
  const move = (g, w, t) => { const state = RULES[g.rule].tap(g, w.state, t); return state && !over(g, w) ? { state, used: w.used + 1, taps: w.taps.concat([t]), no: null, sure: false } : null; };
  const play = (g, taps) => (taps || []).reduce((w, t) => move(g, w, t) || w, begin(g));

  /* ---------- the eight games, the same for everybody ---------- */
  const SQ = s => ['ABCDE'.indexOf(s[0]), +s[1] - 1].reverse(), list = s => s.split(' ').map(SQ);
  const game = (rule, board, budget, way, why, pieces) => () => ({ ask: ASK, retry: false, data: Object.assign({ rule, board: board.split('/'), budget, why }, pieces), answer: list(way) });
  const GAMES = {
    v1: game('walk', '..../..#./..../....', 10, 'A3 A2 A1 B1 C1', 'The dot steps onto the neighbouring square you tap. Five steps take it to the star.', { dot: SQ('A4'), star: SQ('C1') }),
    v2: game('worm', '..../..../..../....', 11, 'B4 B3 B2 B1 C1 C2 D2', 'The worm follows its head. All three lamps need its whole length on the dotted squares at once.', { worm: list('A4 A3 A2'), marks: list('C1 C2 D2') }),
    v3: game('crab', '..../..#./..../....', 13, 'B2 B2 B1 B1 C1 D1 D1 D2', 'The crab walks only sideways. A tap on the crab turns it, so three turns bring it round the rock.', { crab: SQ('A2'), star: SQ('D2') }),
    v4: game('bloom', '..../..../....', 11, 'B2 A2 C1 B2 B2 D3', 'Every tap opens or closes all flowers a little. Each can be picked only when wide open, so some taps are just waiting.', { flowers: [[SQ('A2'), 1], [SQ('C1'), 0], [SQ('D3'), 1]] }),
    v5: game('paint', '..../#.../....', 16, 'B1 C1 D1 D2 D3 C3 C2 B2 B3 A3', 'Every free square gets painted once, and only a step back takes paint off. The corner behind the rock has to come last.', { roller: SQ('A1') }),
    v6: game('magnet', '..../..../..#./.#..', 9, 'A1 D3 D1 B2', 'Rings in the row and column of your tap move one square towards it. Four taps bring all three together.', { beads: list('A4 D4 B1') }),
    v7: game('twins', '...../....#/.....', 11, 'D1 E1 D1 D2 D3', 'The square twin copies every step, left and right swapped. Where it is blocked it waits, and the round one gets ahead.', { round: SQ('D2'), square: SQ('A1'), ringstar: SQ('D3'), boxstar: SQ('B3') }),
    v8: game('lanterns', '..../..../....', 10, 'B1 C1 B1 B2 C2 D2', 'A lantern lights when the dot stands on it and stays lit. Six steps pass all three.', { dot: SQ('A1'), lanterns: list('C1 D2 B2') })
  };

  /* ---------- the pieces, drawn for a square of 48 × 48 around its middle; every one has a shape of its own ---------- */
  const star = (R, r) => Array.from({ length: 10 }, (_, i) => { const a = Math.PI / 5 * i, q = i % 2 ? r : R; return (i ? 'L' : 'M') + (q * Math.sin(a)).toFixed(1) + ' ' + (-q * Math.cos(a)).toFixed(1); }).join('') + 'Z';
  const eyes = (x, y, d, r) => [-1, 1].map(k => `<circle class="vgames-white" cx="${x * k}" cy="${y}" r="${r || 3.4}"/><circle class="vgames-pupil" cx="${x * k + (d ? d[1] * 1.5 : 0)}" cy="${y + (d ? d[0] * 1.5 : 0)}" r="1.9"/>`).join('');
  const rays = (n, a, b, turn) => Array.from({ length: n }, (_, i) => { const q = 2 * Math.PI * (i + (turn || 0)) / n; return `M${(a * Math.cos(q)).toFixed(1)} ${(a * Math.sin(q)).toFixed(1)}L${(b * Math.cos(q)).toFixed(1)} ${(b * Math.sin(q)).toFixed(1)}`; }).join('');
  const lantern = on => `<g class="vgames-lan${on ? ' on' : ''}"><path class="open" d="M-6.5-11.5a6.5 6.5 0 0 1 13 0"/><rect class="glass" x="-8" y="-7" width="16" height="16"/><path class="full" d="M-7.5-12.5h15l3.5 5.5h-22zM-11 9h22v4.5h-22z"/>${on ? '<path class="flame" d="M0-4q6 5.5 0 10.5q-6-5 0-10.5z"/>' : '<path d="M0 5.5v3"/>'}</g>`;
  const plant = (inner, cut) => `<g transform="translate(0 -1) scale(1.18)"><path class="vgames-stem" d="M0 19V${cut ? 7 : 0}"/><path class="vgames-leaf" d="M0 16q9-1 11-9q-10 0-11 9z"/>${inner}</g>`;
  const ART = {
    dot: () => '<circle class="vgames-a" r="10.5"/>',
    star: () => `<path class="vgames-t" d="${star(18, 8.2)}"/>`,
    crab: side => `<g transform="rotate(${side ? 90 : 0})"><path class="vgames-legs" d="M-11-1l-9-5M-12 3.500h-9M-10 7.500l-8 5M11-1l9-5M12 3.500h9M10 7.500l8 5M-9-6l-4-6M9-6l4-6"/><path class="vgames-a" d="M-13.500-10.500q-7-3-4-10q5 0 5.500 5l3-5q4 7-4.500 10zM13.500-10.500q7-3 4-10q-5 0-5.500 5l-3-5q-4 7 4.500 10z"/><path class="vgames-a" d="M-14 2q0-9 14-9t14 9q0 9-14 9t-14-9z"/>${eyes(4.5, -5.5, null, 3.2)}<path class="vgames-smile" d="M-5 4.500q5 3.500 10 0"/></g>`,
    shut: () => plant('<path class="vgames-petal" d="M0-10q6.500 7 4.500 12.500q-4.500 3.500-9 0q-2-5.500 4.500-12.500z"/>'),
    opening: () => plant('<path class="vgames-petal" d="M-9.500-13q5.500 1.500 9.500-4q4 5.500 9.500 4q3 12-3.500 16q-6 3.500-12 0q-6.500-4-3.500-16z"/><path class="vgames-vein" d="M-4-9q0 8 3 12M4-9q0 8-3 12"/>'),
    open: () => plant(Array.from({ length: 8 }, (_, i) => `<ellipse class="vgames-petal" cx="0" cy="-8.800" rx="3.900" ry="6.600" transform="translate(0 -3.500) rotate(${i * 45})"/>`).join('') + '<circle class="vgames-heart" cy="-3.500" r="4.700"/>'),
    closing: () => plant('<path class="vgames-petal" d="M0-11q-13 0-14 14.500q6 0 8-5q1.500 5.500 6 5.500t6-5.500q2 5 8 5q-1-14.500-14-14.500z"/><path class="vgames-vein" d="M-6-1.500q0-5 2.500-7M6-1.500q0-5-2.500-7"/>'),
    stalk: () => plant('', true),
    head: d => `<circle class="vgames-a" r="13.5"/><g transform="rotate(${Math.round(Math.atan2(d[0], d[1]) * 180 / Math.PI) + 90})">${eyes(5.2, -4, [-1, 0], 3.6)}</g>`,
    part: d => `<path class="vgames-link" d="M0 0L${d[1] * 52} ${d[0] * 52}"/><circle class="vgames-a" r="10.5"/>`,
    mark: () => '<rect class="vgames-t dots" x="-19" y="-19" width="38" height="38" rx="7"/>',
    round: () => `<circle class="vgames-a" r="13"/>${eyes(4.6, -2.5, null)}<path class="vgames-smile" d="M-5 5q5 4.5 10 0"/>`,
    square: () => `<rect class="vgames-b" x="-12.5" y="-12.5" width="25" height="25" rx="3"/>${eyes(4.6, -2.5, null)}<path class="vgames-smile" d="M-5 6h10"/>`,
    ringstar: () => `<circle class="vgames-t of-a" r="19.5"/><path class="vgames-t of-a fill" d="${star(10.5, 4.6)}"/>`,
    boxstar: () => `<rect class="vgames-t of-b" x="-19" y="-19" width="38" height="38" rx="4"/><path class="vgames-t of-b fill" d="${star(10.5, 4.6)}"/>`,
    paint: () => '<path class="vgames-paint" d="M-17-14H16M-16-4.5H17M-17 5H15M-15 14.5H17"/>',
    roller: () => '<rect class="vgames-roll" x="-15" y="-15" width="27" height="12" rx="3"/><path class="vgames-arm" d="M12-9h5v10h-17v5"/><rect class="vgames-roll" x="-3.5" y="6" width="7" height="12" rx="3"/>',
    bead: () => '<circle class="vgames-bead" r="11"/>',
    lantern: () => lantern(false),
    lit: () => `<path class="vgames-ray" d="M-16-13l-5-4M16-13l5-4M-15 1h-6.5M15 1h6.5M-15 15l-4 4M15 15l4 4"/>${lantern(true)}`
  };
  const WORDS = { dot: 'a dot', star: 'a star', crab: 'a crab', shut: 'a flower that is shut', opening: 'a flower that is opening', open: 'a flower that is wide open', closing: 'a flower that is closing', stalk: 'a cut stalk', head: 'the head of a worm', part: 'a part of the worm', mark: 'a dotted square', round: 'a round face', square: 'a square face', ringstar: 'a star in a ring', boxstar: 'a star in a square', paint: 'paint', roller: 'a paint roller', bead: 'a ring', lantern: 'a dark lantern', lit: 'a lit lantern' };
  const pieces = (g, w) => RULES[g.rule].pieces(g, w.state);

  /* ---------- the plate: squares are buttons, the pieces one picture over them, drawn in units of 48 per square and 4 between two ---------- */
  const FRAME = 7, at = t => [t[1] * 52 + 24, t[0] * 52 + 24];
  function size(g, box) {
    const rows = g.board.length, cols = g.board[0].length, top = Math.round(TR.clamp(box.h * 0.09, 26, 40)), s = TR.clamp(Math.min((box.w - 2 * FRAME) / (cols * 52 - 4), (box.h - top - 8 - 2 * FRAME) / (rows * 52 - 4)) * 48, 36, 88);
    return { s: Math.floor(s * 4) / 4, cols, top, w: (cols * 52 - 4) * s / 48 };
  }
  const lamp = (on, fresh) => `<svg class="vgames-lamp${on ? ' on' : ''}${fresh ? ' new' : ''}" viewBox="-13 -13 26 26" aria-hidden="true">${on ? `<path class="vgames-ray" d="${rays(8, 9, 12.2)}"/>` : ''}<circle r="6.3"/></svg>`;
  /** The lamps are filled from the left: how many are lit, not which. */
  function lampRow(g, w) {
    const n = lamps(g, w.state), lit = n.filter(Boolean).length, before = w.taps.length ? lamps(g, play(g, w.taps.slice(0, -1)).state).filter(Boolean).length : 0;
    return n.map((_, i) => lamp(i < lit, i < lit && i >= before && !w.no)).join('');
  }
  const moveRow = (g, w) => Array.from({ length: g.budget }, (_, i) => `<i${i < g.budget - w.used ? '' : ' class="gone"'}></i>`).join('');
  /** The pieces. On a lantern the dot stands small in the corner, so that both can be seen. trail: the squares tapped so far get their numbers, the last one a ring (only in the solution). */
  function layer(g, w, trail) {
    const all = pieces(g, w), wake = !trail && w.no && w.dead % 3 === 0, moves = p => g.rule === 'bloom' ? p[0] !== 'stalk' : p[2] && !/^w[1-9]/.test(p[2]), stir = (p, art) => wake && moves(p) ? `<g class="vgames-stir">${art}</g><circle class="vgames-here" r="22"/>` : art;      // after three taps for nothing the pieces that can do something stir once
    const put = p => { const [kind, t, key, more] = p; return `<g${key ? ` data-k="${key}"` : ''} transform="translate(${at(t).join(' ')})">${kind === 'dot' && all.some(p => /^l/.test(p[0]) && eq(p[1], t)) ? '<circle class="vgames-a" cx="13" cy="13" r="8.5"/>' : stir(p, ART[kind](more))}</g>`; };
    return `<svg viewBox="0 0 ${g.board[0].length * 52 - 4} ${g.board.length * 52 - 4}" aria-hidden="true">${trail ? ways(g, w.taps) : ''}${all.map(put).join('')}${trail ? numbers(w.taps) : ''}</svg>`;
  }
  /** The way every moving piece has gone (of the worm only its head). */
  function ways(g, taps) {
    const spots = w => pieces(g, w).filter(p => p[2] && !/^w[1-9]/.test(p[2])), out = {}; let w = begin(g), old = spots(w);
    for (const t of taps) { w = move(g, w, t); const now = spots(w); now.forEach((p, i) => { if (!eq(p[1], old[i][1])) (out[p[2]] = out[p[2]] || [old[i][1]]).push(p[1]); }); old = now; }
    return Object.entries(out).map(([k, sq]) => `<path class="vgames-way${g.rule === 'twins' && k === 'b' ? ' of-b' : ''}" d="M${sq.map(t => at(t).join(' ')).join('L')}"/>`).join('');
  }
  function numbers(taps) {
    const by = new Map(), last = taps[taps.length - 1]; taps.forEach((t, i) => { const k = name(t), e = by.get(k) || { t, n: [] }; e.n.push(i + 1); by.set(k, e); });
    return (last ? `<rect class="vgames-ring" x="${at(last)[0] - 22}" y="${at(last)[1] - 22}" width="44" height="44" rx="7"/>` : '') + [...by.values()].map(({ t, n }) => { const txt = n.join('·'), wd = Math.max(16, txt.length * 6.5 + 8); return `<g class="vgames-num" transform="translate(${at(t)[0] - 25 + wd / 2} ${at(t)[1] - 17})"><rect x="${-wd / 2}" y="-8" width="${wd}" height="16" rx="8"/><text text-anchor="middle" y="4">${txt}</text></g>`; }).join('');
  }
  function here(g, w, t) { const p = pieces(g, w).filter(x => eq(x[1], t)).map(x => WORDS[x[0]].replace(/^(a|an|the) /, '')); return g.board[t[0]][t[1]] === '#' ? 'rock' : p.length ? p.reverse().join(' on ') : 'empty'; }
  function plate(item, w, box) {
    const g = item.data, z = size(g, box);
    return `<div class="vgames" style="--s:${z.s}px;--n:${z.cols};--top:${z.top}px"><div class="vgames-top" style="min-width:${Math.round(Math.min(box.w, Math.max(z.w + 2 * FRAME, 250)))}px"><span class="vgames-lamps" data-at="lamps">${lampRow(g, w)}</span><span class="vgames-moves" style="--k:${g.budget > 10 ? Math.ceil(g.budget / 2) : g.budget}" data-at="moves">${moveRow(g, w)}</span></div><div class="vgames-board">${squares(g).map(t => `<button class="vgames-sq${free(g, t) ? '' : ' rock'}${w.no && eq(w.no, t) ? ' no' : ''}" data-do="c${t[0]}_${t[1]}" aria-label="${name(t)}, ${here(g, w, t)}"></button>`).join('')}<div class="vgames-over" data-at="board">${layer(g, w)}</div></div></div>`;
  }

  const cell = (t, rock) => { const [x, y] = at(t); return `<g class="vgames-cell${rock ? ' rock' : ''}"><rect x="${x - 24}" y="${y - 24}" width="48" height="48" rx="8"/>${rock ? `<path d="M${x - 19} ${y - 3}l16-16M${x - 19} ${y + 19}l38-38M${x + 3} ${y + 19}l16-16"/>` : ''}</g>`; };

  /* ---------- the place ---------- */
  const cap = s => s[0].toUpperCase() + s.slice(1);
  TR.place({
    id: 'vgames', name: 'Unknown games', version: 1, visitor: true, ideas: [], script: GAMES,
    how: 'Tap squares on the board and watch what happens; a tap that does nothing costs no move. The lamps show how close you are, the small squares how many moves are left.',
    levels: ['one', 'two', 'three', 'four', 'five', 'six'],
    start: item => begin(item.data),
    plate,
    tools: () => '', toolsHeight: () => 44,
    tap(item, w, id) {
      const g = item.data, m = /^c(\d)_(\d)$/.exec(id); if (over(g, w)) return w;
      if (id === 'main') return Object.assign({}, w, { sure: true, no: null, fixed: 'move' });
      if (!m || !g.board[+m[1]] || !g.board[+m[1]][+m[2]]) return w; const t = [+m[1], +m[2]];
      return Object.assign(move(g, w, t) || Object.assign({}, w, { no: t, dead: (w.dead || 0) + 1, sure: false }), { fixed: 'move' });
    },
    /* a game ends by itself. "Give up" asks once more before it does */
    main(item, w) { const end = !!over(item.data, w); return { label: end ? 'Done' : w.sure ? 'Yes, stop' : 'Give up', ready: true, final: end || w.sure, now: end, quit: true }; },
    ask: (item, w) => w.sure && !over(item.data, w) ? 'Stop this game? Tap a square to play on.' : w.no ? 'Nothing happens there.' : ASK,
    value: (item, w) => w.taps, fill: (item, answer) => play(item.data, answer), judge: (item, answer) => ({ right: won(item.data, play(item.data, answer).state) }),
    /* arrow keys walk from square to square ('>' moves the focus and taps nothing); Enter and Space tap */
    keys(item, w, now) {
      const g = item.data, m = /^c(\d)_(\d)$/.exec(now || ''), out = {}; if (!m) { for (const k of ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']) out[k] = '>c0_0'; return out; }
      for (const [k, r, c] of [['ArrowUp', -1, 0], ['ArrowDown', 1, 0], ['ArrowLeft', 0, -1], ['ArrowRight', 0, 1]]) out[k] = '>c' + TR.clamp(+m[1] + r, 0, g.board.length - 1) + '_' + TR.clamp(+m[2] + c, 0, g.board[0].length - 1);
      return out;
    },
    run(item, answer, w) {
      const g = item.data, x = play(g, answer), end = over(g, x);
      return end === 'won' ? { end: 'right', say: x.taps.length + ' of ' + g.budget + ' moves, and every lamp is lit.', steps: [{ at: 'lamps', show: lampRow(g, x), ok: true }], work: x }
        : { end: 'breaks', say: { moves: 'The moves are used up.', stuck: 'No tap does anything any more.' }[end] || 'You stopped here.', steps: [{ at: end === 'moves' ? 'moves' : 'board', ok: false }], work: begin(g) };
    },
    /* the shortest way, tap by tap; every tapped square gets its number */
    tell(item) {
      const g = item.data, steps = [];
      item.answer.forEach((_, i) => { const w = play(g, item.answer.slice(0, i + 1)); steps.push({ at: 'board', show: layer(g, w, true), ok: true, t: i }, { at: 'lamps', show: lampRow(g, w), ok: true, t: i }, { at: 'moves', show: moveRow(g, w), ok: true, t: i }); });
      return { say: g.why, steps, work: begin(g) };
    },
    refuted: (item, answer) => won(item.data, play(item.data, answer).state) ? null : { at: 'lamps' },
    why: item => item.data.why,
    words(item, w) {
      const g = item.data, n = lamps(g, w.state), lit = n.filter(Boolean).length, rock = squares(g).filter(t => !free(g, t)).map(name), left = g.budget - w.used;
      return `A board of ${g.board[0].length} columns and ${g.board.length} rows, A1 is top left. ` + pieces(g, w).map(([k, t]) => cap(WORDS[k]) + ' on ' + name(t) + '.').join(' ') + (rock.length ? ' Rock on ' + rock.join(', ') + '.' : '') + ` ${n.length === 1 ? 'One lamp' : n.length + ' lamps'}, ${lit ? lit + ' lit' : n.length === 1 ? 'dark' : 'all dark'}. ${left} of ${g.budget} moves left.` + (w.no ? ' Your tap on ' + name(w.no) + ' did nothing.' : '');
    },
    looks: item => [play(item.data, item.answer.slice(0, 2)), Object.assign(play(item.data, item.answer.slice(0, 1)), { no: [0, 1] }), Object.assign(begin(item.data), { sure: true })],
    thumb(item, box) {
      const g = item.data, w = g.rule === 'bloom' ? { state: { stage: g.flowers.map(() => 2) }, taps: [] } : play(g, item.answer), W = g.board[0].length * 52 - 4, H = g.board.length * 52 - 4;      // the flowers are shown wide open, not cut
      return `<svg viewBox="-9 -9 ${W + 18} ${H + 18}" width="${box.w}" height="${box.h}" aria-hidden="true"><rect class="vgames-edge" x="-6.5" y="-6.5" width="${W + 13}" height="${H + 13}" rx="11"/>${squares(g).map(t => cell(t, !free(g, t))).join('')}${layer(g, w).replace(/^<svg[^>]*>|<\/svg>$/g, '')}</svg>`;
    },
    /* the picture on the first page: a board that is none of the eight games */
    cover() {
      const on = [['crab', [1, 0], 0], ['opening', [0, 1]], ['lantern', [0, 4]], ['round', [1, 2]], ['bead', [2, 1]], ['star', [2, 3]], ['roller', [2, 4]]], rock = [[1, 3], [2, 0]];
      return `<svg viewBox="-12 -42 280 208" aria-hidden="true">${[0, 1, 2].map(i => `<g class="vgames-lamp" transform="translate(${8 + i * 27} -24)"><circle r="6.3"/></g>`).join('')}<rect class="vgames-edge" x="-6.5" y="-6.5" width="269" height="165" rx="11"/>${squares({ board: ['.....', '.....', '.....'] }).map(t => cell(t, has(rock, t))).join('')}${on.map(([k, t, d]) => `<g transform="translate(${at(t).join(' ')})">${ART[k](d)}</g>`).join('')}</svg>`;
    },
    game: { RULES, begin, move, over, play, name }
  });
})();
