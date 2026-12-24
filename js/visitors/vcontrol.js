/* Control room, a visitor: met once, never trained. An arrow has a speed and goes on by itself; three levers without a name do something to it. Every tap on a lever is one move.
   Players read: arrow, box, move. In the code: needle, mark, tick.
   item.data   { p, v, mark, ticks, slope: { from, to, push } | null, why }   places 0 to 10 · speed in places per tick, minus is to the left
   work        { row: 'LMR…', sure }   the levers pulled so far, left, middle, right · sure: "Give up" was tapped once */
(function () {
  'use strict';
  const TR = globalThis.TR, ASK = 'Three levers. Make the arrow stop in the box before the moves run out.', PUSH = { L: -1, M: 0, R: 1 }, LEVER = { L: 'left', M: 'middle', R: 'right' };

  /* ---------- the rule: the lever changes the speed, a slope under the needle too, then it moves; the springs at both ends throw it back as fast as it came ---------- */
  function tick(d, s, lever) {
    let v = s.v + PUSH[lever] + (d.slope && s.p >= d.slope.from && s.p <= d.slope.to ? d.slope.push : 0), p = s.p + v, turn = null;
    while (p < 0 || p > 10) { turn = p < 0 ? 0 : 10; p = 2 * turn - p; v = -v; }
    return { p, v, turn };
  }
  const caught = (d, s) => s.p === d.mark && s.v === 0;
  /** Everything that happened: path[0] is a tick before the start, path[1] the start, then one entry per lever. It ends with the catch or the last tick. */
  function play(d, row) {
    const path = [{ p: d.p - d.v, v: d.v, turn: null }, { p: d.p, v: d.v, turn: null }]; let end = null, used = '';
    for (const l of String(row || '')) { if (end || !(l in PUSH)) break; const s = tick(d, path[path.length - 1], l); path.push(s); used += l; end = caught(d, s) ? 'caught' : used.length >= d.ticks ? 'ticks' : null; }
    return { path, end, row: used };
  }

  /* ---------- the eight tasks, the same for everybody ---------- */
  const task = (p, v, mark, ticks, answer, why, slope) => () => ({ ask: ASK, retry: false, data: { p, v, mark, ticks, slope: slope || null, why }, answer });
  const TASKS = {
    v1: task(2, 0, 5, 8, 'RMML', 'The outer levers change the speed, the middle one lets it run. One push starts it, the opposite push stops it in the box.'),
    v2: task(2, 2, 4, 7, 'LML', 'It already runs at speed 2: push against it at once, and again in the box.'),
    v3: task(10, 0, 2, 8, 'LLMMRR', 'The box is far and the moves are few, so push twice: speed 2. Slow down just before the box, then stop in it.'),
    v4: task(5, 3, 6, 8, 'MMRRR', 'Let it run: the spring turns it round, and three pushes stop it in the box.'),
    v5: task(3, -3, 6, 7, 'MMLLL', 'The spring sends it back at speed 3. Three pushes stop it in the box.'),
    v6: task(8, 2, 1, 8, 'MRMRRR', 'Push towards the spring: it comes back faster, and three pushes stop it in the box.'),
    v7: task(9, 0, 2, 8, 'LLLMMR', 'The small arrows add a push to the right on every move that starts on them. Get through at speed 2, then stop.', { from: 4, to: 6, push: 1 }),
    v8: task(5, 2, 5, 8, 'LLLR', 'It starts in the box but runs away. Two pushes stop it, the third sends it back, and one more stops it at home.')
  };

  /* ---------- the plate, drawn in units: 336 wide, 28 for a place, 18 for a line of the paper strip ---------- */
  const W = 336, X = i => 28 + 28 * i, STRIP = 134, L = 18, Y = r => STRIP + 13 + r * L, high = d => STRIP + (d.ticks + 2) * L + 10, MOST = STRIP + 10 * L + 10;
  const needle = (cls, x, extra) => `<g class="vcontrol-needle ${cls}" style="--b:${x}px;${extra || ''}"><path d="M-3.5 30a3.5 3.5 0 0 1 7 0v48h5.5l-9 18l-9-18h5.5z"/></g>`;
  const spring = (side, hit) => `<g transform="${side ? `translate(${W} 0) scale(-1 1)` : ''}"><path class="vcontrol-wall" d="M2.5 38v62"/><path class="vcontrol-spring${hit !== null ? ' hit' : ''}" style="--f:${hit}" d="M3 60l1.5-6l3 12l3-12l3 12l3-12l3 12l1-6M20.5 52v16"/></g>`;
  const cradle = (x, shut) => `<path class="vcontrol-mark${shut ? ' shut' : ''}" transform="translate(${x} 0)" d="${shut ? 'M-8 77l-6 5v24h28v-24l-6-5' : 'M-18 77l4 5v24h28v-24l4-5'}"/>`;
  /** The needle on its scale. It runs from its old place to the new one, by way of the spring if it was thrown back. */
  function scale(d, x) {
    const n = x.path.length, s = x.path[n - 1], old = x.path[n - 2], way = Math.abs(s.v) || 1, f = s.turn === null ? 1 : Math.abs(old.p - s.turn) / way, moved = n > 2, wall = s.turn === null ? 0 : X(s.turn) + (s.turn ? 7 : -7);
    return `<path class="vcontrol-rail" d="M6 100H330"/>${spring(0, moved && s.turn === 0 ? f : null)}${spring(1, moved && s.turn === 10 ? f : null)}
      ${Array.from({ length: 11 }, (_, i) => `<path class="vcontrol-tick" d="M${X(i)} 100v6"/><text class="vcontrol-num" x="${X(i)}" y="126" text-anchor="middle">${i}</text>`).join('')}
      ${d.slope ? Array.from({ length: d.slope.to - d.slope.from + 1 }, (_, i) => `<path class="vcontrol-slope" transform="translate(${X(d.slope.from + i)} 107) scale(${d.slope.push} 1)" d="M-8-4l4 4l-4 4M0-4l4 4l-4 4"/>`).join('') : ''}
      ${cradle(X(d.mark), x.end === 'caught')}${needle('pale', X(old.p))}${needle('now' + (moved ? s.turn === null ? ' go' : ' back' : ''), X(s.p), moved ? `--a:${X(old.p)}px;--w:${wall}px;--f:${f.toFixed(3)}` : '')}`;
  }
  /** The paper strip: one line per tick, a dot where the needle stood. told: with an arrow for every push (only in the solution). */
  function strip(d, x, told) {
    const rows = d.ticks + 2, col = (a, b, cls) => `<rect class="vcontrol-col ${cls}" x="${X(a) - 14}" y="${STRIP + 1}" width="${28 * (b - a + 1)}" height="${rows * L + 8}"/>`;
    const seg = (i, cls) => { const a = x.path[i - 1], b = x.path[i], f = b.turn === null ? 0 : Math.abs(a.p - b.turn) / Math.abs(b.v); return `<path class="vcontrol-path${cls}" pathLength="1" d="M${X(a.p)} ${Y(i - 1)}${b.turn === null ? '' : `L${X(b.turn)} ${(Y(i - 1) + f * L).toFixed(1)}`}L${X(b.p)} ${Y(i)}"/>`; };
    const last = x.path.length - 1;
    return `<rect class="vcontrol-paper" x="3" y="${STRIP}" width="330" height="${rows * L + 10}" rx="5"/>${d.slope ? col(d.slope.from, d.slope.to, 'slope') : ''}${col(d.mark, d.mark, 'mark')}
      <path class="vcontrol-rule" d="${Array.from({ length: rows }, (_, r) => `M20 ${Y(r)}H316`).join('')}"/><path class="vcontrol-grid" d="${Array.from({ length: 11 }, (_, i) => `M${X(i)} ${STRIP + 4}V${STRIP + rows * L + 6}`).join('')}"/>
      ${Array.from({ length: rows }, (_, r) => `<circle class="vcontrol-hole" cx="11" cy="${Y(r)}" r="2.6"/><circle class="vcontrol-hole" cx="325" cy="${Y(r)}" r="2.6"/>`).join('')}
      ${seg(1, ' old')}<circle class="vcontrol-dot old" cx="${X(x.path[0].p)}" cy="${Y(0)}" r="4"/>${x.path.slice(2).map((_, i) => seg(i + 2, i + 2 === last ? ' new' : '')).join('')}
      ${x.path.slice(1).map((s, i) => `<circle class="vcontrol-dot${i + 1 === last ? ' last' : ''}" cx="${X(s.p)}" cy="${Y(i + 1)}" r="${i + 1 === last ? 6 : 4.6}"/>`).join('')}
      ${told ? [...x.row].map((l, i) => pushed(x, i, PUSH[l])).join('') : ''}`;
  }
  /** In the solution: the arrow of a push, on the side it comes from, and on every stretch, like a height on a map, how many places the needle went in that tick. */
  function pushed(x, i, k) {
    const a = x.path[i + 1], b = x.path[i + 2], v = Math.abs(b.v), one = b.turn === null ? 0 : Math.abs(a.p - b.turn), first = one * 2 >= v, y = Y(i + 1), h = one / v * L;
    const [mx, my] = b.turn === null ? [(X(a.p) + X(b.p)) / 2 + (v ? 0 : 11), y + L / 2] : first ? [(X(a.p) + X(b.turn)) / 2, y + h / 2] : [(X(b.turn) + X(b.p)) / 2, y + (h + L) / 2];
    return (k ? `<path class="vcontrol-push" transform="translate(${X(a.p) - 13 * k} ${y - 2}) scale(${k} 1)" d="M-5-5.5l10 5.5l-10 5.5z"/>` : '') + `<text class="vcontrol-speed" x="${mx}" y="${(my + 4.2).toFixed(1)}" text-anchor="middle">${v}</text>`;
  }
  const pips = (d, x) => Array.from({ length: d.ticks }, (_, i) => `<rect class="vcontrol-pip${i < d.ticks - x.row.length ? '' : ' gone'}" x="${W - 13 - (d.ticks - 1 - i) * 16}" y="4" width="10" height="10" rx="2.5"/>`).join('');
  const small = l => [...'LMR'].map((k, i) => `<g transform="translate(${16 + i * 22} 10)"><path class="vcontrol-slot" d="M0-6v12"/><circle class="vcontrol-knob${k === l ? ' down' : ''}" cy="${k === l ? 5 : -5}" r="5"/></g>`).join('');
  function plate(item, w, box) {
    const d = item.data, x = play(d, w.row), k = Math.min(box.w / W, Math.max(box.h, 190) / MOST, 1.7), H = high(d);
    return `<svg class="vcontrol" viewBox="0 0 ${W} ${H}" width="${Math.floor(W * k)}" height="${Math.floor(H * k)}" aria-hidden="true"><g data-at="levers"></g><g data-at="ticks">${pips(d, x)}</g><g data-at="strip">${strip(d, x)}</g><g data-at="scale">${scale(d, x)}</g></svg>`;
  }

  /* ---------- the place ---------- */
  const over = (d, w) => play(d, w.row).end;
  /** What could be seen after the last move: never why. */
  const went = (d, w) => { const l = play(d, w.row).path, [a, b] = l.slice(-2), n = b.p - a.p; return b.turn !== null ? 'It hit the spring and came back.' : n ? `It moved ${Math.abs(n)} to the ${n > 0 ? 'right' : 'left'}.` : 'It stayed where it was.'; };
  TR.place({
    id: 'vcontrol', name: 'Control room', version: 1, visitor: true, ideas: [], script: TASKS,
    how: 'Each tap on a lever is one move, and between two moves nothing happens. The pale arrow shows where it was one move ago, the small squares how many moves are left.',
    levels: ['one', 'two', 'three', 'four', 'five', 'six'],
    start: () => ({ row: '', sure: false }), plate,
    toolsHeight: (item, v) => v.wide ? 100 : v.h < 600 ? 94 : 108,
    tools: (item, w, box) => `<div class="vcontrol-levers">${[...'LMR'].map((l, i) => `<button class="vcontrol-lever${w.row.slice(-1) === l ? ' last' : ''}" data-do="lever${l}" aria-label="${LEVER[l][0].toUpperCase() + LEVER[l].slice(1)} lever"><svg viewBox="-30 -36 60 72" aria-hidden="true"><path class="vcontrol-slot" d="M0-20V20"/><g class="vcontrol-arm"><path d="M0 0V-18"/><circle cy="-19" r="12"/></g></svg></button>`).join('')}</div>`,
    tap(item, w, id) {
      if (over(item.data, w)) return w; if (id === 'main') return { row: w.row, sure: true, fixed: 'move' };
      const m = /^lever([LMR])$/.exec(id); return m ? { row: w.row + m[1], sure: false, fixed: 'move' } : w;
    },
    /* a try ends by itself. "Give up" asks once more before it does */
    main(item, w) { const end = !!over(item.data, w); return { label: end ? 'Done' : w.sure ? 'Yes, stop' : 'Give up', ready: true, final: end || w.sure, now: end, quit: true }; },
    ask: (item, w) => w.sure && !over(item.data, w) ? 'Stop this one? Tap a lever to go on.' : w.row && w.row.length < 3 && !over(item.data, w) ? went(item.data, w) : ASK,
    value: (item, w) => w.row, fill: (item, row) => ({ row: play(item.data, row).row, sure: false }), judge: (item, row) => ({ right: play(item.data, row).end === 'caught' }),
    keys: () => ({ 1: 'leverL', 2: 'leverM', 3: 'leverR' }),
    run(item, row, w) {
      const x = play(item.data, row);
      return x.end === 'caught' ? { end: 'right', say: `It stands still in the box after ${x.row.length} moves.`, steps: [{ at: 'scale', show: scale(item.data, x), ok: true }], work: { row: x.row, sure: false } }
        : { end: 'breaks', say: x.end ? 'The moves are used up.' : 'You stopped here.', steps: [{ at: x.end ? 'ticks' : 'scale', ok: false }], work: { row: '', sure: false } };
    },
    /* the shortest row of levers, tick by tick: the lever that is pulled, the needle, and the strip with an arrow for every push */
    tell(item) {
      const d = item.data, steps = []; [...item.answer].forEach((l, i) => { const x = play(d, item.answer.slice(0, i + 1)); for (const [at, show] of [['levers', small(l)], ['scale', scale(d, x)], ['strip', strip(d, x, true)], ['ticks', pips(d, x)]]) steps.push({ at, show, ok: true, t: i }); });
      return { say: d.why, steps, work: { row: '', sure: false } };
    },
    refuted: (item, row) => play(item.data, row).end === 'caught' ? null : { at: 'scale' },
    why: item => item.data.why,
    words(item, w) {
      const d = item.data, x = play(d, w.row), n = x.path.length;
      return `A scale from 0 to 10 with a spring at each end. The arrow stands on ${x.path[n - 1].p}, one move ago it stood on ${x.path[n - 2].p}. The box is on ${d.mark}.` + (d.slope ? ` Small arrows under ${d.slope.from} to ${d.slope.to} point ${d.slope.push > 0 ? 'right' : 'left'}.` : '') + ` ${d.ticks - x.row.length} of ${d.ticks} moves left.` + (x.row ? ` The strip: ${x.path.slice(1).map(s => s.p).join(', ')}. Last lever: ${LEVER[x.row.slice(-1)]}.` : '');
    },
    looks: item => [{ row: item.answer.slice(0, 2), sure: false }, { row: 'LMRLMRLM'.slice(0, item.data.ticks - 1), sure: false }, { row: '', sure: true }],
    thumb(item, box) {      // the way of the needle, bold, and the column of the mark
      const d = item.data, x = play(d, item.answer), y = r => 14 + r * 22, H = x.path.length * 22 + 6, way = x.path.slice(1).map((s, i) => { const a = x.path[i]; return `${s.turn === null ? '' : `L${X(s.turn)} ${(y(i) + Math.abs(a.p - s.turn) / Math.abs(s.v) * 22).toFixed(1)}`}L${X(s.p)} ${y(i + 1)}`; }).join('');
      return `<svg viewBox="0 0 ${W} ${H}" width="${box.w}" height="${box.h}" aria-hidden="true"><rect class="vcontrol-col mark" x="${X(d.mark) - 16}" y="0" width="32" height="${H}"/>${d.slope ? `<rect class="vcontrol-col slope" x="${X(d.slope.from) - 14}" y="0" width="${28 * (d.slope.to - d.slope.from + 1)}" height="${H}"/>` : ''}<path class="vcontrol-path fat" d="M${X(x.path[0].p)} ${y(0)}${way}"/><circle class="vcontrol-dot" cx="${X(d.mark)}" cy="${y(x.path.length - 1)}" r="13"/></svg>`;
    },
    /* the picture on the first page: a needle on the move above three levers, no mark, no numbers */
    cover() {
      return `<svg viewBox="0 18 ${W} 200" aria-hidden="true"><path class="vcontrol-rail" d="M6 100H330"/>${spring(0, null)}${spring(1, null)}${Array.from({ length: 11 }, (_, i) => `<path class="vcontrol-tick" d="M${X(i)} 100v7"/>`).join('')}${[1, 3.4, 5.4].map((i, k) => `<g opacity="${0.35 + 0.25 * k}">${needle('pale', X(i))}</g>`).join('')}${needle('now', X(7))}
        ${[0, 1, 2].map(i => `<g transform="translate(${84 + i * 84} 168)"><rect class="vcontrol-paper" x="-32" y="-38" width="64" height="76" rx="12"/><path class="vcontrol-slot" d="M0-20V20"/><g class="vcontrol-arm"><path d="M0 0V${i === 1 ? 18 : -18}"/><circle cy="${i === 1 ? 19 : -19}" r="12"/></g></g>`).join('')}</svg>`;
    },
    rule: { play }
  });
})();
