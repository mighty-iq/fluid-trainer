/* Do the same, with a pen that draws. A picture lies on dot paper in pale lines; the player lays a row of cards, and the pen does what the row says.
   A row is a text, one letter for each card:   s step (draws a line)   h hop (a step without a line)   r right, l left (turn on the spot)   2 … 6 so many times   ) end of the innermost repeat
                                                g grow (as many steps as the lap of its repeat has its number)   m mirror (from here on right means left)   i ink (from here on the other ink)
   A repeat that is still open at the end of the row ends there.
   item.data  { w, h: the paper in steps, tri: true for paper of triangles, pen: [x, y, d], lines: ['x,y,d' …] with an i behind it for the second ink, tray: the letters of the cards, max: places in the row, along: true if the pen draws along while the row is being built (heights 1 to 3), waits: true at height 4, where the free corner of the keys says that the pen no longer draws along, still: true if the paper is never turned (its guide or its idea says “down”), why, win, look: { lap: the lines of the first lap, for the hints } }
   answer     a row as text. Every row that draws exactly the picture counts
   work       { cards: one letter for each place, null where it is free, open: true while a number is being chosen, pick: the number of the place whose card was tapped and is changed next, or null }
   P.build(spec) makes and checks a puzzle for the ideas in data/ideas/order-drawing.js: see there */
(function () {
  'use strict';
  const TR = globalThis.TR, esc = TR.esc, ID = 'order-drawing', SQ = [[1, 0], [0, 1], [-1, 0], [0, -1]], TRI = [[1, 0], [0, 1], [-1, 1], [-1, 0], [0, -1], [1, -1]], S3 = Math.sqrt(3) / 2;
  const dirs = D => D.tri ? TRI : SQ, at = (D, x, y) => D.tri ? [x + y / 2, y * S3] : [x, y], onPaper = (D, x, y) => { const p = at(D, x, y); return p[0] >= -0.01 && p[0] <= D.w + 0.01 && y >= 0 && y <= D.h; };
  /** The name of the line that leaves this dot in this direction: the same from both ends. */
  const line = (D, x, y, d) => { const n = dirs(D).length / 2, v = dirs(D)[d]; return d < n ? `${x},${y},${d}` : `${x + v[0]},${y + v[1]},${d - n}`; };
  const close = (row, i) => { let n = 0; for (let k = i; k < row.length; k++) { if (/\d/.test(row[k])) n++; else if (row[k] === ')') { if (!n) return k; n--; } } return row.length; };

  /** What the pen does: moves [{ c: number of the card, k: 's' | 'h' | 't' | 'i' | 'm', x, y, d, line?, laps: { card: lap }, out? }]; x, y, d after the move. It stops at the edge of the paper, and after a thousand moves. */
  function walk(D, row) {
    const V = dirs(D), n = V.length, o = []; let [x, y, d] = D.pen, flip = 1, ink = 0, stop = false, spins = 0; const laps = {};
    const put = m => { o.push(Object.assign({ x, y, d, flip, ink, laps: Object.assign({}, laps) }, m)); if (o.length >= 1000) stop = true; };
    const go = (c, draws) => { const nx = x + V[d][0], ny = y + V[d][1]; if (!onPaper(D, nx, ny)) { put({ c, k: draws ? 's' : 'h', out: true }); stop = true; return; } const l = line(D, x, y, d) + (ink ? 'i' : ''); x = nx; y = ny; put(draws ? { c, k: 's', line: l } : { c, k: 'h' }); };
    const run = (a, b, lap) => { for (let i = a; i < b && !stop; i++) {
      const c = row[i];
      if (c === 's') go(i, true); else if (c === 'h') go(i, false); else if (c === 'g') for (let k = 0; k < lap && !stop; k++) go(i, true);
      else if (c === 'r' || c === 'l') { d = (d + (c === 'r' ? flip : -flip) + n) % n; put({ c: i, k: 't' }); } else if (c === 'm') { flip = -flip; put({ c: i, k: 'm' }); } else if (c === 'i') { ink = 1 - ink; put({ c: i, k: 'i' }); }
      else if (c !== ')') { const e = Math.min(b, close(row, i + 1)), empty = !/[^\d)]/.test(row.slice(i + 1, e)); if (!empty) for (let k = 1; k <= +c && !stop; k++) { if (++spins > 3000) stop = true; laps[i] = k; run(i + 1, e, k); } delete laps[i]; i = e; }
    } };
    run(0, row.length, 1); return o;
  }
  const drawn = moves => new Set(moves.filter(m => m.line).map(m => m.line));
  /** The first thing that is wrong: { why: 'line' | 'off', i: number of the move } or { why: 'less', left: [lines] }, or null. */
  function miss(it, row, moves) {
    const D = it.data, l = moves || walk(D, row), want = new Set(D.lines), i = l.findIndex(m => m.out || m.line && !want.has(m.line)); if (i >= 0) return { why: l[i].out ? 'off' : 'line', i };
    const got = drawn(l), left = D.lines.filter(x => !got.has(x)); return left.length ? { why: 'less', left } : null;
  }

  const other = k => k.endsWith('i') ? k.slice(0, -1) : k + 'i';
  /** How many lines somebody sees who doesn't count steps: steps in a row, straight on and in one ink, are one line. */
  const strokes = (D, l) => { const all = new Set(l); return l.filter(k => { const t = k.endsWith('i') ? 'i' : '', [x, y, d] = k.replace('i', '').split(',').map(Number), v = dirs(D)[d]; return !all.has(`${x - v[0]},${y - v[1]},${d}${t}`); }).length; };

  /* ---------- words and small pictures ---------- */
  const NAME = { s: 'step', h: 'hop', r: 'right', l: 'left', x: 'times', ')': 'end', g: 'grow', m: 'mirror', i: 'other ink' }, name = c => /\d/.test(c) ? c + ' times' : NAME[c];
  const PIC = {
    s: '<path d="M3 12h13" class="order-drawing-w"/><path d="m14.500 6.500 6 5.500-6 5.500"/>', h: '<path d="M3 15.500c1.500-9 11.500-9 14-1.500" stroke-dasharray="2.600 3"/><path d="m12.500 14 5.500 1.500 2-5.500"/>',
    r: '<path d="M5 20v-6.500a5 5 0 0 1 5-5h9"/><path d="m14.500 3.500 5 5-5 5"/>', l: '<path d="M19 20v-6.500a5 5 0 0 0-5-5H5"/><path d="m9.500 3.500-5 5 5 5"/>', ')': '<path d="M7 4h9v16H7" class="order-drawing-w"/>',
    x: '<path d="M19.500 12a7.500 7.500 0 1 1-2.500-5.600"/><path d="M20 2.500v5h-5"/><path d="m9.300 9.300 5.400 5.400M14.700 9.300l-5.400 5.400" class="order-drawing-w"/>',
    g: '<path d="M3 6h4M3 12h9M3 18h14" class="order-drawing-w"/><path d="m18 14.500 3.500 3.500-3.500 3.500"/>', m: '<path d="M12 3v18" stroke-dasharray="2.500 3"/><path d="M8.500 7 3 12l5.500 5zM15.500 7l5.500 5-5.500 5z"/>', i: '<path d="M12 3.500c4 5 6 7.500 6 10.500a6 6 0 0 1-12 0c0-3 2-5.500 6-10.500z"/><path d="M12 9.500v10" />'
  };
  const pic = c => /\d/.test(c) ? `<b class="${ID}-n">${c}×</b>` : `<svg class="${ID}-i" viewBox="0 0 24 24" aria-hidden="true">${PIC[c]}</svg>`;
  /** The row in words: "4 times (step, right)". */
  const tell = row => { const part = (a, b) => { const o = []; for (let i = a; i < b; i++) { const c = row[i]; if (/\d/.test(c)) { const e = Math.min(b, close(row, i + 1)); o.push(`${c} times (${part(i + 1, e)})`); i = e; } else if (c !== ')') o.push(NAME[c]); } return o.join(', '); }; return part(0, row.length); };

  /* ---------- the plate ---------- */
  let last = { w: 336, h: 260 };
  const row = w => w.cards.filter(Boolean).join(''), chosen = w => Number.isInteger(w.pick) ? w.pick : -1;
  /** What the pen draws along: the whole row once it is full. While places are free, a repeat isn't finished yet, so only its first lap is drawn: a row that is right so far never shows red. */
  const sofar = w => w.cards.includes(null) ? row(w).replace(/[2-6)]/g, '') : row(w);
  function layout(it, box) {
    const D = it.data, low = box.h < 230, strip = low ? 37 : 46, room = low ? 16 : 14, unit = (w, h) => Math.min(box.w / (w + 0.7), (box.h - strip - room) / (h + 0.7)), H0 = D.tri ? D.h * S3 : D.h, turned = !D.tri && !D.still && unit(H0, D.w) > unit(D.w, H0) * 1.12, [cols, high] = turned ? [H0, D.w] : [D.w, H0];
    const u = Math.floor(TR.clamp(unit(cols, high), 18, 72)), wide = Math.min(box.w, 420) - (box.w < 300 ? 3 : 6), g = D.max > 1 ? TR.clamp(Math.floor((wide - 38 * D.max) / (D.max - 1)), 0, 5) : 5, s = Math.min(strip + 4, Math.floor((wide - g * (D.max - 1)) / D.max));
    return { u, strip, s, g, m: u * 0.35, turned, pw: Math.round((cols + 0.7) * u), ph: Math.round((high + 0.7) * u) };
  }
  const EAST = ['right', 'down', 'left', 'up'], HEX = ['right', 'down and right', 'down and left', 'left', 'up and left', 'up and right'];
  /** s: null while the player thinks, or { moves, k: so many are done, end: the miss, or 'right' }. Where the pen draws along, it shows what the row so far does: thin lines, and red ones beside the picture */
  function board(it, w, L, s) {
    const D = it.data, along = !s && !!D.along && w.cards.some(Boolean); if (along) { const l = walk(D, sofar(w)); s = { moves: l, k: l.length }; }
    const { u, m } = L, P = (x, y) => { const p = at(D, x, y); return L.turned ? [(D.h - p[1]) * u + m, p[0] * u + m] : [p[0] * u + m, p[1] * u + m]; }, f = v => v.toFixed(1), ends = k => { const [x, y, d] = k.replace('i', '').split(',').map(Number), v = dirs(D)[d]; return [P(x, y), P(x + v[0], y + v[1])]; };
    const path = l => l.map(k => { const [a, b] = ends(k); return `M${f(a[0])} ${f(a[1])}L${f(b[0])} ${f(b[1])}`; }).join(''), one = i => k => k.endsWith('i') === i, moves = s ? s.moves.slice(0, s.k) : [], now = moves[moves.length - 1], got = [...drawn(moves)], bad = s && s.end && s.end.why === 'line' && now && now.line ? [now.line] : along ? got.filter(k => !D.lines.includes(k)) : [], left = s && s.end && s.end.why === 'less' ? s.end.left : [];
    let dots = ''; for (let y = 0; y <= D.h; y++) for (let x = -D.h; x <= D.w; x++) if (onPaper(D, x, y)) { const p = P(x, y); dots += `<circle cx="${f(p[0])}" cy="${f(p[1])}" r="1.900"/>`; }
    const wide = { pale: TR.clamp(u * 0.15, 6, 11), ink: TR.clamp(u * 0.09, 4, 6.5), thin: TR.clamp(u * 0.05, 2.4, 3.6) }, ink = (l, cls) => { const a = l.filter(one(false)), b = l.filter(one(true)), v = wide[cls]; return (a.length ? `<path class="${ID}-${cls}" style="stroke-width:${f(v)}" d="${path(a)}"/>` : '') + (b.length ? `<path class="${ID}-${cls} ${ID}-two" style="stroke-width:${f(v * 1.3)}" d="${path(b)}"/><path class="${ID}-core" style="stroke-width:${f(v * 0.45)}" d="${path(b)}"/>` : ''); };
    const [px, py, pd] = now ? [now.x, now.y, now.d] : D.pen, c = P(px, py), r = TR.clamp(u * 0.32, 13, 22), turn = pd * 360 / dirs(D).length + (L.turned ? 90 : 0), to = [px + dirs(D)[pd][0], py + dirs(D)[pd][1]], sees = (!s || along) && to[1] >= 0 && to[1] <= D.h && onPaper(D, ...to), from = P(D.pen[0], D.pen[1]), away = px !== D.pen[0] || py !== D.pen[1];
    const box = D.look && D.look.lap ? D.look.lap.flatMap(ends) : null, lap = box ? [Math.min(...box.map(p => p[0])), Math.min(...box.map(p => p[1])), Math.max(...box.map(p => p[0])), Math.max(...box.map(p => p[1]))] : null;
    const paper = `<div class="${ID}-paper${s && s.end === 'right' ? ` ${ID}-done` : ''}" style="width:${L.pw}px;height:${L.ph}px"><svg width="${L.pw}" height="${L.ph}" viewBox="0 0 ${L.pw} ${L.ph}" aria-hidden="true"><g class="${ID}-dots">${dots}</g>${ink(D.lines, 'pale')}${ink(got.filter(k => !bad.includes(k)), along ? 'thin' : 'ink')}${bad.length ? `<path class="${ID}-wrong" style="stroke-width:${f(along ? wide.thin : wide.ink)}" d="${path(bad)}"/>` : ''}${away ? `<circle class="${ID}-from" cx="${f(from[0])}" cy="${f(from[1])}" r="${f(TR.clamp(u * 0.1, 4, 7))}"/>` : ''}${left.length ? `<path class="${ID}-left" d="${path(left)}"/>` : ''}</svg>` +
      (lap ? `<i class="${ID}-lap" data-at="lap" style="left:${f(lap[0] - 7)}px;top:${f(lap[1] - 7)}px;width:${f(lap[2] - lap[0] + 14)}px;height:${f(lap[3] - lap[1] + 14)}px"><svg viewBox="${f(lap[0] - 7)} ${f(lap[1] - 7)} ${f(lap[2] - lap[0] + 14)} ${f(lap[3] - lap[1] + 14)}" aria-hidden="true"><path style="stroke-width:${f(wide.pale)}" d="${path(D.look.lap)}"/></svg></i>` : '') +
      `<i class="${ID}-pen${now && now.flip < 0 ? ` ${ID}-flip` : ''}${now && now.out ? ` ${ID}-out` : ''}" data-k="pen" data-at="pen" style="left:${f(c[0] - r)}px;top:${f(c[1] - r)}px;width:${f(2 * r)}px;height:${f(2 * r)}px"><svg viewBox="-12 -12 24 24" aria-hidden="true" style="transform:rotate(${turn}deg)">${!sees ? '' : `<path class="${ID}-gaze" d="M15 0H${f(12 + 0.42 * u * 12 / r)}"/>`}<path d="M12 0 1.500-9.500V-4.500H-10a1.500 1.500 0 0 0-1.500 1.500V3A1.500 1.500 0 0 0-10 4.500H1.500V9.500z"/></svg></i></div>`;
    return paper + strip(it, w, L, now && !along && s.end !== 'right' ? now : null);
  }
  /** The row of cards. A repeat holds what it repeats in a frame. */
  function strip(it, w, L, now) {
    const D = it.data, s = L.s, g = L.g, X = i => i * (s + g), full = w.cards.map((c, i) => [c, i]).filter(q => q[0]), text = full.map(q => q[0]).join(''), frames = []; let deep = 0;
    full.forEach(([c, i], k) => { if (!/\d/.test(c)) return; let e = close(text, k + 1), inside = 0; for (let q = 0; q < k; q++) if (/\d/.test(text[q]) && close(text, q + 1) > k) { inside++; e = Math.min(e, close(text, q + 1)); } const to = e < full.length && text[e] === ')' && close(text, k + 1) === e ? full[e][1] : full[Math.min(e, full.length) - 1][1]; frames.push([i, Math.max(i, to), inside, k]); deep = Math.max(deep, inside); });
    const low = L.strip < 42, act = now ? now.c : -1, lap = k => now && now.laps[k] ? now.laps[k] : 0, free = w.cards.indexOf(null);
    return `<div class="${ID}-strip" style="width:${X(w.cards.length) - g}px;height:${L.strip}px">${frames.map(([a, b, n]) => `<i class="${ID}-frame ${ID}-f${n % 3}" style="left:${X(a) - 3 + n * 2}px;width:${X(b) + s - X(a) + 6 - n * 4}px;top:${n * 3 - (low ? 6 : 3)}px;bottom:${n * 3 - (low ? 6 : 3)}px"></i>`).join('')}${w.cards.map((c, i) => {
      const k = full.findIndex(q => q[1] === i), n = /\d/.test(c || '') ? frames.findIndex(q => q[0] === i) : -1, inset = low ? 0 : deep > 1 ? 3 : 2 + deep;
      return c ? `<button class="${ID}-card${n >= 0 ? ` ${ID}-f${frames[n][2] % 3}` : ''}${k === act ? ` ${ID}-now` : ''}${w.pick === i ? ` ${ID}-pick` : ''}" data-do="s-${i}" data-k="c${i}${c}" aria-label="${w.pick === i ? 'Take out' : 'Change'}: ${name(c)}" style="left:${X(i)}px;width:${s}px;top:${inset}px;bottom:${inset}px">${pic(c)}${n >= 0 && lap(k) ? `<small>${lap(k)}</small>` : ''}</button>` : `<span class="${ID}-free${i === free && chosen(w) < 0 ? ` ${ID}-next` : ''}" style="left:${X(i)}px;width:${s}px;top:${inset}px;bottom:${inset}px"></span>`;
    }).join('')}</div>`;
  }

  /* ---------- the run ---------- */
  const show = (it, w, s, ok) => ({ at: 'board', show: board(it, w, layout(it, last), s), ok: ok !== false });
  /** The moves one by one; a turn is shown together with what comes next. Long walks are shown in threes and fours. */
  const frames = (moves, to) => { const l = []; for (let k = 1; k <= to; k++) if (moves[k - 1].k !== 't' || k === to) l.push(k); const n = Math.ceil(l.length / 34); return l.filter((_, i) => i % n === n - 1 || i === l.length - 1); };

  /** For screen readers: what the pen has drawn along. */
  const so = (it, w) => { const D = it.data; if (!D.along || !w.cards.some(Boolean)) return ''; const got = [...drawn(walk(D, sofar(w)))], off = got.filter(k => !D.lines.includes(k)).length; return ` So far the pen draws ${got.length - off} of the ${D.lines.length} lines${off ? ` and ${off} beside the picture, in red` : ''}.`; };
  const cells = (it, w) => {
    const D = it.data, full = !w.cards.includes(null) && chosen(w) < 0, key = (id, html, label, o) => [id, `<button class="card-btn ${ID}-key${o.on ? ' on' : ''}" data-do="${id}"${o.off ? ' disabled' : ''}${o.on ? ' aria-expanded="true"' : ''} aria-label="${esc(label)}">${html}</button>`];
    if (w.open) return [key('c-x', `${pic('x')}<b>how often?</b>`, 'times: how often?', { on: true })].concat([2, 3, 4, 5, 6].map(n => key('v-' + n, `<b class="${ID}-n">${n}×</b>`, n + ' times', {})));
    return [...D.tray].map(c => key('c-' + c, c === 'x' ? `${pic('x')}<b>times</b>` : `${pic(c)}<b>${NAME[c]}</b>`, c === 'x' ? 'times: choose how often' : NAME[c], { off: full }));
  };
  /** What a new card or paper does, as long as the row is empty. */
  const NEW = { g: ['Grow: one step in lap one, two in lap two …'], m: ['Mirror: after it, right means left. The next one turns it back.'], i: ['Other ink: after it the pen draws in the second ink. The next one changes back.'] };
  /** What a tap does now, said in the free corner of the keys: why they are grey, and what a chosen card waits for. A guided puzzle says everything itself. */
  const note = (it, w, short) => {
    if (it.guide || w.open) return ''; if (chosen(w) >= 0) return short ? 'Now a key. Or the card again: out.' : 'Tap a key: it takes this place. Tap the card again to take it out.';
    if (!w.cards.includes(null)) return short ? 'Full. Tap a card to change it.' : 'The row is full. Tap a card in it to change it.'; if (w.cards.some(Boolean)) return it.data.along && w.cards.some(c => /\d/.test(c || '')) ? 'This is lap one. Fill the row, and you see them all.' : '';
    const c = [...it.data.tray].find(c => NEW[c]); return c ? NEW[c][0] : it.data.tri ? 'On this paper a turn is a sixth of the way round.' : it.data.waits ? 'The pen waits for “Draw” now.' : '';
  };
  const P = TR.place({
    id: 'order.drawing', name: 'Do the same', version: 2, world: 'a pen that draws', plateAgain: true, again: 'Your row is still there. Tap a card in it to change it.',
    how: 'The arrow is the pen. Tap cards: the pen does them one after the other. “Right” and “Left” turn it on the spot, seen from the pen. “Hop” goes on without a line. “Times” repeats 2 to 6 times what is in its frame, up to the end of the row or an “end” card. “Grow” draws more in every lap. Any other card is explained when it comes. To change a card, tap it and then a key. A line may be drawn twice.',
    levels: ['A piece, so many times', 'Turn and go on', 'There and back', 'Squares from squares', 'Laps that overlap', 'One lap looks odd'],
    ideas: [], script: {}, controls: () => null,

    start: it => ({ cards: Array(it.data.max).fill(null), open: false, pick: null }),
    plate(it, w, box) { last = box; return `<div class="${ID}" data-at="board">${board(it, w, layout(it, box), null)}</div>`; },
    tools(it, w) { const c = cells(it, w), n = c.length < 5 ? 4 : 8 - c.length, t = note(it, w, n < 2); return `<div class="${ID}-tray">${c.map(x => x[1]).join('')}${t ? `<p class="${ID}-note${n < 2 ? ` ${ID}-short` : ''}" style="grid-column:span ${n}">${esc(t)}</p>` : ''}</div>`; },
    toolsHeight: (it, v) => v.wide ? 146 : v.h < 600 ? 134 : v.h < 700 ? 150 : 156,
    tap(it, w, id) {
      const what = id[0], x = id.slice(2), spot = chosen(w) >= 0 ? w.pick : w.cards.indexOf(null), put = c => ({ cards: w.cards.map((q, i) => i === spot ? c : q), open: false, pick: null });
      if (what === 's') return !w.cards[+x] ? w : w.pick === +x ? { cards: w.cards.map((q, i) => i === +x ? null : q), open: false, pick: null } : { cards: w.cards, open: false, pick: +x };      // chosen, and with a second tap out
      if (spot < 0) return w; if (what === 'c') return x === 'x' ? { cards: w.cards, open: !w.open, pick: chosen(w) < 0 ? null : w.pick } : it.data.tray.includes(x) ? put(x) : w;
      return what === 'v' && w.open && /^[2-6]$/.test(x) ? put(x) : w;
    },
    main: (it, w) => { const free = !!it.data.along && w.cards.includes(null); return { label: 'Draw', ready: w.cards.some(Boolean) && !w.open && !free, final: true, why: w.open ? 'First say how often.' : free ? /x/.test(it.data.tray) ? 'Fill the row: then the pen draws every lap.' : 'Fill the row first: every place gets a card.' : 'Put a card into the row first.' }; },      // no row with a free place is ever right, and where the pen draws along it can say so
    value: (it, w) => row(w),
    fill: (it, a) => ({ cards: [...a].concat(Array(Math.max(0, it.data.max - a.length)).fill(null)), open: false, pick: null }),
    judge: (it, a) => ({ right: a.length > 0 && a.length <= it.data.max && !miss(it, a) }),
    same: (it, a, b) => { const t = r => walk(it.data, r).filter(m => m.k !== 't').map(m => [m.x, m.y, m.line || 0, m.out ? 1 : 0]); return a.length > 0 && b.length > 0 && TR.same(t(a), t(b)); },
    keys: (it, w) => Object.fromEntries(cells(it, w).map((c, i) => [String(i + 1), c[0]])),
    looks: it => [{ cards: Array(it.data.max).fill('4').map((c, i) => i < 3 ? c : 'r'), open: false, pick: null }, { cards: Array(it.data.max).fill(null), open: true, pick: null }, { cards: Array(it.data.max).fill('s'), open: false, pick: it.data.max - 1 }],
    run(it, a, w0) {
      const D = it.data, w = w0 && row(w0) === a ? { cards: w0.cards, open: false, pick: null } : P.fill(it, a), moves = walk(D, a), m = miss(it, a, moves), to = m && m.i !== undefined ? m.i + 1 : moves.length, steps = frames(moves, to).map(k => show(it, w, { moves, k }));
      if (!m) { steps.push(show(it, w, { moves, k: to, end: 'right' })); return { end: 'right', say: a === it.answer ? D.win : a.length < it.answer.length ? 'It draws the same picture, and with fewer cards.' : 'It draws the same picture in another way.', steps }; }      // no work comes back: Undo has to know the row as it was built, after a miss, too
      steps.splice(m.i !== undefined ? -1 : steps.length, 1, show(it, w, { moves, k: to, end: m }, false));
      return { end: 'breaks', say: m.why === 'off' ? 'The pen would leave the paper.' : m.why === 'line' ? D.lines.includes(other(moves[m.i].line)) ? 'This line has the other ink.' : 'This line isn’t in the picture.' : strokes(D, m.left) === 1 ? 'This line was never drawn.' : 'These lines were never drawn.', steps };
    },
    /** Lap by lap. */
    tell(it) {
      const D = it.data, w = P.fill(it, it.answer), moves = walk(D, it.answer), first = [...it.answer].findIndex(c => /\d/.test(c)), ends = moves.map((m, k) => k + 1).filter(k => k === moves.length || (moves[k].laps[first] || 0) !== (moves[k - 1].laps[first] || 0)), a = ends[0], half = a > 3 ? [Math.ceil(a / 3), Math.ceil(2 * a / 3)] : [];
      return { say: D.why, steps: [show(it, w, { moves, k: 0 }), ...half.concat(ends).map(k => show(it, w, { moves, k })), show(it, w, { moves, k: moves.length, end: 'right' })], work: w };
    },
    demo(it) { const w = P.start(it), moves = walk(it.data, it.answer), L = layout(it, last); return [0, 0.34, 0.67, 1].map(q => ({ at: 'board', show: board(it, w, L, { moves, k: Math.round(q * moves.length) }), ok: true })); },
    refuted: (it, a) => miss(it, a) ? { at: 'pen' } : null,
    why: it => it.data.why,
    words(it, w) {
      const D = it.data, way = D.tri ? HEX : EAST, l = new Set(D.lines), long = []; for (const k of D.lines) { const t = k.endsWith('i') ? 'i' : '', [x, y, d] = k.replace('i', '').split(',').map(Number), v = dirs(D)[d]; if (l.has(`${x - v[0]},${y - v[1]},${d}${t}`)) continue; let n = 1; while (l.has(`${x + n * v[0]},${y + n * v[1]},${d}${t}`)) n++; long.push(`from ${x + 1}/${y + 1} ${way[d]}, ${n} ${n > 1 ? 'steps' : 'step'}${t ? ', second ink' : ''}`); }
      return `Dot paper${D.tri ? ' of triangles' : ''}, ${D.w} by ${D.h} steps. The pen stands at ${D.pen[0] + 1}/${D.pen[1] + 1} and looks ${way[D.pen[2]]}. The picture: ${long.join('; ')}. The row has ${D.max} places: ${w.cards.map((c, i) => (c ? name(c) : 'free') + (w.pick === i ? ', chosen' : '')).join(', ')}.${so(it, w)}`;
    },
    thumb(it, box) {
      const D = it.data, H = D.tri ? D.h * S3 : D.h, u = Math.min(148 / D.w, 62 / H), ox = (160 - D.w * u) / 2, oy = (72 - H * u) / 2, f = v => v.toFixed(1), path = t => D.lines.filter(k => k.endsWith('i') === t).map(k => { const [x, y, d] = k.replace('i', '').split(',').map(Number), v = dirs(D)[d], a = at(D, x, y), b = at(D, x + v[0], y + v[1]); return `M${f(ox + a[0] * u)} ${f(oy + a[1] * u)}L${f(ox + b[0] * u)} ${f(oy + b[1] * u)}`; }).join('');
      return `<svg viewBox="0 0 160 72" width="${box.w}" height="${box.h}" role="img" aria-label="${esc(tell(it.answer))}"><path class="${ID}-ink" style="stroke-width:3.500" d="${path(false)}"/>${path(true) ? `<path class="${ID}-ink ${ID}-two" style="stroke-width:4" d="${path(true)}"/><path class="${ID}-core" d="${path(true)}"/>` : ''}</svg>`;
    }
  });

  /* ---------- making and checking a puzzle ---------- */
  const flip = t => t.replace(/[rl]/g, c => c === 'r' ? 'l' : 'r');
  /** spec: { answer: a row that is as short as can be (tests/order-drawing.test.mjs searches all shorter ones), quick: the wrong rows somebody might lay first, the first one that is really wrong is taken · tray, tri, why: a sentence or a function that gets the row as it is dealt (mirrored or not), win, law: true if the quick row is the way without the law, along: the pen draws along, lap: true if the hint points at the first lap, dirs: the ways the pen may look at the start (all), the paper is then never turned, d, ask }
      The picture is mirrored, turned and moved by chance. → item part, or null if it doesn't fit on the paper or no quick row is wrong. */
  P.build = function (r, sp) {
    const swap = r.int(2) > 0, t = q => swap ? flip(q) : q, answer = t(sp.answer), n = sp.tri ? 6 : 4, most = sp.tri ? [8, 5] : [9, 5];
    for (const d of r.shuffle(sp.dirs || [...Array(n).keys()])) {
      const free = { w: 60, h: 60, tri: !!sp.tri, pen: [sp.tri ? 15 : 30, 30, d] }, moves = walk(free, answer); if (moves.some(m => m.out)) return null; const lines = [...drawn(moves)], dots = [free.pen].concat(moves.map(m => [m.x, m.y])).map(([x, y]) => at(free, x, y).concat(y)), x0 = Math.floor(Math.min(...dots.map(p => p[0])) + 0.01), x1 = Math.ceil(Math.max(...dots.map(p => p[0])) - 0.01), y0 = Math.min(...dots.map(p => p[2])), y1 = Math.max(...dots.map(p => p[2])), W = x1 - x0, H = y1 - y0;
      if (W > most[0] || H > most[1]) continue; const w = Math.max(sp.tri ? 5 : 4, W), h = Math.max(4, H); let dx = r.int(w - W + 1) - x0; const dy = r.int(h - H + 1) - y0; if (sp.tri) dx -= Math.floor(dy / 2);
      const it = {}, put = (dx, w) => { const D = it.data = { w, h, tri: !!sp.tri, pen: [free.pen[0] + dx, free.pen[1] + dy, d], lines: lines.map(k => { const i = k.endsWith('i') ? 'i' : '', [x, y, e] = k.replace('i', '').split(',').map(Number); return `${x + dx},${y + dy},${e}${i}`; }).sort(), tray: sp.tray, max: answer.length, why: typeof sp.why === 'function' ? sp.why(answer) : sp.why, win: sp.win }; if (sp.along) D.along = true; if (sp.waits) D.waits = true; if (sp.dirs) D.still = true; }; put(dx, w);
      if (sp.tri && (miss(it, answer) || it.data.lines.length !== lines.length)) continue; if (miss(it, answer)) return null;
      if (!onPaper(it.data, ...it.data.pen)) { const left = Math.min(...dots.map(p => p[0])) + dx + dy / 2; if (left > 0.99) put(dx - 1, w); else put(dx, w + 1); }      // moved by an odd number of rows a picture stands half a step further right, and the pen began beside the paper: one step to the left, or a paper that is one step wider
      const D = it.data;
      const own = walk(D, answer), first = [...answer].findIndex(c => /\d/.test(c)), one = own.filter(m => m.line && (first < 0 || m.laps[first] === 1)).map(m => m.line); if (sp.lap) D.look = { lap: [...new Set(one)] };      // the lines of the first lap, and no others
      const quick = sp.quick.map(t).find(q => q && (sp.along ? q.length === D.max : q.length <= D.max) && [...q].every(c => /[2-6]/.test(c) || sp.tray.includes(c)) && miss(it, q)); if (!quick) return null;      // where the pen draws along, only a full row can be drawn
      return { ask: sp.ask || 'Make the pen draw this picture.', answer, trap: { move: sp.move || 'fits', answer: quick }, law: sp.law ? { without: quick } : null, d: sp.d === undefined ? 0.5 : sp.d, data: D };
    }
    return null;
  };
  Object.assign(P, { walk, miss, spell: tell });
})();
