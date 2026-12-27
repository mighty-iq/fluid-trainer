/* Two ways, with machines. A run is shown that more than one machine could have made. Up to height 6 the Voice has built one, and the player builds another that makes the shown run too and ends differently with the new number.
   From height 7 on two machines (or three) stand there, and the player finds the one number of four with which they end differently.
   item.data  { runs: [[in, out, lamp?], …], his: the Voice's cards, look, why, win } and either
                build  { next: [a new number, lamp?], tray, max: free places }      answer: the cards from the top, any row that makes the shown runs and something else of the new number
                pick   { mine: cards, third: cards or null, opts: four numbers }     answer: the place of the number in opts
   work       build { cards: one entry per free place, open } as in Do the same, with machines · pick { at: 0 … 3 or null }
   P.build and P.pick make and check the puzzles of data/ideas/twoways-machines.js: see there. World: js/worlds/cards.js */
(function () {
  'use strict';
  const TR = globalThis.TR, W = TR.worlds.cards, esc = TR.esc, ID = 'twoways-machines', pick = it => !!it.data.opts, feed = r => r.length > 2 ? [r[0], r[2]] : [r[0]], voice = mood => TR.cases && TR.cases.voice ? TR.cases.voice(mood) : '';
  /** The machines on the plate: [name, cards]. */
  const teams = (it, w) => { const D = it.data; return pick(it) ? [['the Voice', D.his], ['you', D.mine]].concat(D.third ? [['a friend', D.third]] : []) : [['the Voice', D.his], ['you', w.cards]]; };
  const ends = (it, a, f) => teams(it, { cards: a }).map(t => W.out(t[1], f)), AT = ['his', 'mine', 'third'];
  const missRun = (it, a) => it.data.runs.findIndex(r => W.out(a, feed(r)) !== r[1]);

  /* ---------- the plate ---------- */
  let last = { w: 336, h: 260 };
  const ARROW = `<svg class="${ID}-to" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h15M13.500 6.500 19 12l-5.500 5.500"/></svg>`, bulb = on => `<svg class="${ID}-bulb${on ? ` ${ID}-lit` : ''}" viewBox="0 0 24 24" aria-hidden="true"><path d="M8.500 14.200a5.500 5.500 0 1 1 7 0v2.300h-7z"/><path d="M9.500 20h5"/></svg>`;
  function layout(it, box) {
    const D = it.data, n = D.third ? 3 : 2, places = pick(it) ? Math.max(D.his.length, D.mine.length, (D.third || []).length) : Math.max(D.max, D.his.length), gap = box.w < 300 ? 6 : box.w > 420 ? 26 : 10, r = box.h < 270 ? 30 : 38, z = W.size(places, { w: Math.min(210, Math.floor((box.w - gap * (n - 1)) / n)), h: box.h - r - 8 }, { high: 70 });
    return { z, gap, r };
  }
  /** s: null while the player thinks. While it runs { f: what falls [number, lamp?], k: how far, run: number of the shown run, or null, end: true when all lie below, bad: [numbers of machines], good, mood } */
  function board(it, w, L, s) {
    const D = it.data, { z, r } = L, me = pick(it), lamp = D.runs[0].length > 2, T = teams(it, w), now = s ? s.f : me ? w.at === null ? null : [D.opts[w.at]] : D.next, fresh = !s || s.run === null;
    const runs = D.runs.map((q, i) => `<span class="${ID}-run${s && s.run === i ? ` ${ID}-now` : ''}" data-at="r${i}">${lamp ? bulb(q[2]) : ''}${W.ball(q[0], r)}${ARROW}${W.ball(q[1], r, { cls: 'out' })}</span>`).join('') + (me ? '' : `<span class="${ID}-run ${ID}-new" data-at="new"><small>new</small>${lamp ? bulb(D.next[1]) : ''}${W.ball(D.next[0], r, { cls: 'new' })}</span>`);
    const tower = ([name, cards], i) => {
      const P = now && W.path(cards, now), busy = cards.some(Boolean), t = { z, cards, id: AT[i], ball: AT[i] + 'ball', path: P, tap: i === 1 && !me, hue: i === 1 ? 'mine' : 'his', look: (D.look + i * 2) % 5, name: i || z.w > 189 ? name : '', up: !!D.third && i > 0, fresh: fresh && i === 1, lamp: lamp ? now ? now[1] : D.next[1] : null, roof: i ? null : voice(s && s.mood || 'sure'), hint: i === 1 && !me && !busy && !s ? 'Tap a card. It comes here.' : null, wrong: !!(s && s.end && (s.bad || []).includes(i)), apart: !!(s && s.end && s.good) };
      if (P && s) t.k = Math.min(s.end ? 99 : s.k, P.stops.length - 1); else if (P && (me || !busy)) t.k = 0;
      return `<div class="${ID}-col" data-at="${AT[i]}">${W.tower(t)}</div>`;
    };
    return `<div class="${ID}-top" style="height:${r}px">${runs}</div><div class="${ID}-low" style="gap:${L.gap}px">${T.map(tower).join('')}</div>`;
  }
  const show = (it, w, s, x) => Object.assign({ at: 'board', show: board(it, w, layout(it, last), s), ok: true }, x || {});
  /** One number falls through all machines at once. */
  const fall = (it, w, f, run) => { const most = Math.max(...teams(it, w).map(t => W.path(t[1].filter(Boolean), f).stops.length)); return Array.from({ length: most }, (_, k) => show(it, w, { f, k, run })); };
  const list = l => l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' and ' + l[l.length - 1], out = v => v === null ? 'nothing' : String(v);

  const P = TR.place({
    id: 'twoways.machines', name: 'Two ways', version: 1, world: 'machines', plateAgain: true, again: 'Your answer is still there. Change something.',
    how: 'More than one machine can make the shown numbers. Tap cards to build a machine that is not the Voice’s; a tap on a card in your machine takes it out. The pink number falls through both and has to end differently. Higher up all machines stand there, and you find the number with which they end differently.',
    levels: ['Another machine', 'Asleep or awake?', 'It fits, but …', 'Which number tells?', 'Nearly the same', 'Two or three machines'],
    ideas: [], script: {}, controls: () => null,

    start: it => pick(it) ? { at: null } : W.fill([], it.data.max),
    plate(it, w, box) { last = box; return `<div class="${ID}" data-at="board">${board(it, w, layout(it, box), null)}</div>`; },
    tools(it, w, box) {
      if (!pick(it)) return W.tray(it.data.tray, w, box);
      return `<div class="${ID}-opts">${it.data.opts.map((x, i) => `<button class="card-btn ${ID}-opt${w.at === i ? ' on' : ''}" data-do="o${i}" aria-pressed="${w.at === i}" aria-label="Number ${x}">${x}</button>`).join('')}</div>`;
    },
    toolsHeight: (it, v) => pick(it) ? (v.h < 600 ? 70 : 84) : v.wide ? 146 : v.h < 600 ? 134 : v.h < 700 ? 150 : 156,
    tap(it, w, id) { if (!pick(it)) return W.tap(it.data.tray, w, id); const i = /^o[0-3]$/.test(id) ? +id[1] : -1; return i < 0 || i === w.at ? w : { at: i }; },
    main: (it, w) => ({ label: 'Check', ready: pick(it) ? w.at !== null : w.cards.some(Boolean), final: true, why: pick(it) ? 'Tap one of the four numbers first.' : 'Put a card into your machine first.' }),
    value: (it, w) => pick(it) ? w.at : W.row(w),
    fill: (it, a) => pick(it) ? { at: a } : W.fill(a, it.data.max),
    judge(it, a) {
      const D = it.data; if (pick(it)) { if (!(a in D.opts)) return { right: false }; const l = ends(it, null, [D.opts[a]]); return { right: new Set(l).size === l.length }; }
      return { right: a.length > 0 && a.length <= D.max && missRun(it, a) < 0 && W.out(a, D.next) !== W.out(D.his, D.next) };
    },
    same(it, a, b) { if (pick(it)) return a === b; const all = c => it.data.runs.map(r => W.out(c, feed(r))).concat(W.out(c, it.data.next)); return a.length > 0 && b.length > 0 && TR.same(all(a), all(b)); },
    keys: (it, w) => pick(it) ? { 1: 'o0', 2: 'o1', 3: 'o2', 4: 'o3' } : W.keys(it.data.tray, w),
    looks: it => pick(it) ? [{ at: 0 }] : [W.fill(Array(it.data.max).fill(it.data.tray.some(t => t[0] === 'turn') ? 'turn' : 'ten'), it.data.max)].concat(it.data.tray.some(t => t[1]) ? [{ cards: W.fill([], it.data.max).cards, open: it.data.tray.find(t => t[1])[0] }] : []),
    run(it, a, w0) {
      const D = it.data, me = pick(it), w = me ? { at: a } : w0 && TR.same(W.row(w0), a) ? { cards: w0.cards, open: null } : W.fill(a, D.max), steps = [];
      if (!me) for (let i = 0; i < D.runs.length; i++) {
        const r = D.runs[i], f = feed(r), p = W.path(a, f); steps.push(...fall(it, w, f, i)); if (p.out === r[1]) { steps.push(show(it, w, { f, run: i, end: true, good: true })); continue; }
        steps.push(show(it, w, { f, run: i, end: true, bad: [1] }, { t: 'x' }), { at: 'mine', show: null, ok: false, t: 'x' });
        return { end: 'breaks', say: p.jam ? `${p.jam.x} gets stuck. It should come out as ${r[1]}.` : `${r[0]} comes out as ${p.out}. It should be ${r[1]}.`, steps, work: w };
      }
      const f = me ? [D.opts[a]] : D.next, l = ends(it, a, f), right = new Set(l).size === l.length; steps.push(...fall(it, w, f, null));
      if (right) { steps.push(show(it, w, { f, run: null, end: true, good: true, mood: me ? 'sure' : 'sunk' })); return { end: 'right', say: me || TR.same(a, it.answer) ? D.win : `It fits, and ${f[0]} ${l[1] === null ? 'gets stuck' : 'comes out as ' + l[1]}. That is another machine.`, steps, work: w }; }
      const [i, j] = l[0] === l[1] ? [0, 1] : l[0] === l[2] ? [0, 2] : [1, 2], T = teams(it, w);
      steps.push(show(it, w, { f, run: null, end: true, bad: [i, j] }, { t: 'x' }), { at: AT[j], show: null, ok: false, t: 'x' });
      return { end: 'breaks', say: me ? D.third ? `${f[0]} can’t part ${T[i][0]} and ${T[j][0]}: ${out(l[i])} and ${out(l[j])}.` : `Both make ${out(l[0])} of ${f[0]}. This number can’t part them.` : TR.same(a, D.his) ? 'That is the Voice’s own machine. Build another one.' : `It fits, but ${f[0]} comes out as ${out(l[0])} again, like the Voice’s.`, steps, work: w };
    },
    tell(it) { const D = it.data, w = this.fill(it, it.answer), r = D.runs[0], f = pick(it) ? [D.opts[it.answer]] : D.next; return { say: D.why, steps: [show(it, w, { f: feed(r), run: 0, end: true, good: true }), ...fall(it, w, f, null), show(it, w, { f, run: null, end: true, good: true, mood: pick(it) ? 'sure' : 'sunk' })], work: w }; },
    refuted(it, a) { if (this.judge(it, a).right) return null; if (!pick(it)) return { at: 'mine' }; const l = ends(it, null, [it.data.opts[a]]); return { at: AT[l[0] === l[1] ? 1 : 2] }; },
    why: it => it.data.why,
    words(it, w) {
      const D = it.data, lamp = q => q === undefined ? '' : q ? 'With the lamp on, ' : 'With the lamp off, ', end = (c, f) => { const v = W.out(c, f); return v === null ? 'gets stuck' : `comes out as ${v}`; };
      const head = D.runs.map(r => `Shown: ${lamp(r[2])}${r[0]} comes out as ${r[1]}.`).join(' ') + ` The Voice’s machine from top to bottom: ${W.tell(D.his)}.`;
      if (pick(it)) return `${head} Yours: ${W.tell(D.mine)}.${D.third ? ` A friend’s: ${W.tell(D.third)}.` : ''} ${w.at === null ? 'No number chosen yet.' : `Chosen: ${D.opts[w.at]}.`}`;
      const c = W.row(w); return `${head} New number: ${lamp(D.next[1])}${D.next[0]}. In the Voice’s machine it ${end(D.his, D.next)}. ${c.length ? `Your machine: ${W.tell(c)}. There it ${end(c, D.next)}.` : `Your machine is empty. It has ${D.max === 1 ? 'one place' : D.max + ' places'}.`}`;
    },
    thumb(it, box) {
      const D = it.data, f = pick(it) ? [D.opts[it.answer]] : D.next, l = ends(it, it.answer, f), xs = l.length < 3 ? [40, 120] : [24, 80, 136], ball = (x, y, v, r) => `<circle cx="${x}" cy="${y}" r="${r}"/><text x="${x}" y="${y + r * 0.36}" text-anchor="middle" font-size="${(String(v).length > 2 ? 0.75 : 1) * r * 1.05}" font-weight="750">${v}</text>`;
      return `<svg viewBox="0 0 160 72" width="${box.w}" height="${box.h}" role="img" aria-label="${esc(D.why)}"><g class="cards-mini">${xs.map(x => `<path d="M80 18 ${x} 52"/>`).join('')}${ball(80, 18, f[0], 15)}${l.map((v, i) => ball(xs[i], 52, v === null ? '–' : v, 17)).join('')}</g></svg>`;
    }
  });

  /* ---------- making and checking ---------- */
  const plus = c => c.every(x => /^[+-]\d$/.test(x)), nearest = (tray, most, r) => { const c = [], far = l => { const v = W.out(l, feed(r)); return v === null ? 1e6 : Math.abs(v - r[1]); }; while (c.length < most) { let b = null; for (const x of W.singles(tray)) { const k = far([...c, x]); if (!b || k < b.k) b = { x, k }; } c.push(b.x); if (!b.k) break; } return c; };
  /** Is this the Voice's machine with something put in? A card that sleeps would then always do. Its cards count, and what they do: “+2, then −1” with a lid is “+1” with a lid. */
  const alike = (a, b) => { const p = W.made(a, 1000), q = W.made(b, 1000); return p.every((v, x) => v === q[x]); }, lamps = c => c.some(x => / /.test(x)), within = (a, c) => { if (lamps(a) || lamps(c)) { let i = 0; for (const x of c) if (x === a[i]) i++; return c.length > a.length && i === a.length; } return c.length > 1 && c.some((_, k) => alike(c.filter((_, i) => i !== k), a)); };
  /** spec: { his, tray, max, run: [number, lamp?] or more of them, next: numbers that may be the new one, must: a card without which nothing is right, near: the first other row that fits has to end like the Voice's, other(answer): false where the lightest right row isn’t what the idea means, one: only one row may be right, why(answer, facts) → sentence or null, win, d, strict: 1 = neither a plain sum nor the nearest card step by step nor the Voice's cards turned round may be right (round: they may), look }
      → item part, or null: another row has to fit all runs and end differently; the lightest of them is the answer. No row may be right that is the Voice's with a card put in, or with “halve” and “double” put in, which do nothing but jam.
      The wrong door is the lightest row that fits and ends like the Voice's, or else the lightest that misses by one */
  P.build = function (sp) {
    const runs = [].concat(Array.isArray(sp.run[0]) ? sp.run : [sp.run]).map(f => [f[0], W.out(sp.his, f)].concat(f.length > 1 ? [f[1]] : [])); if (runs.some(r => r[1] === null || r[1] > 99)) return null;
    const book = W.book(sp.tray, sp.max), mine = W.made(sp.his, 1000), idle = c => c.some((x, i) => (x === 'halve' && c[i + 1] === 'double' || x === 'double' && c[i + 1] === 'halve') && (rest => TR.same(rest, sp.his) || !lamps(c) && !lamps(sp.his) && W.made(rest, 1000).every((v, x) => x < 3 || v === mine[x]))(c.filter((_, k) => k !== i && k !== i + 1))), fit = book.fit(runs).map(i => book.rows[i]), other = fit.filter(c => !TR.same(c, sp.his)), clean = r => r.stops.every(s => s.x < 100);
    for (const n of sp.next) {
      const f = [].concat(n), v = W.out(sp.his, f); if (v === null || v > 99 || runs.some(r => r[0] === f[0] && r[2] === f[1])) continue; const ok = c => W.out(c, f) !== v, good = other.filter(ok); if (!good.length || sp.one && good.length > 1 || (sp.must && !good.every(c => c.some(x => x === sp.must)))) continue;
      const answer = good[0], like = other.find(c => !ok(c)), end = W.out(answer, f); if (sp.other && !sp.other(answer) || end === null || !clean(W.path(answer, f)) || (sp.near && (!like || !TR.same(other[0], like)))) continue;
      const right = c => c && c.length && runs.every(r => W.out(c, feed(r)) === r[1]) && ok(c); if (good.some(c => within(sp.his, c) || idle(c))) continue; if (sp.strict && (right(fit.find(plus)) || right(nearest(sp.tray, sp.max, runs[0])) || !sp.round && right(sp.his.slice().reverse()))) continue;
      const trap = like || book.rows.filter(c => !right(c) && ok(c) && W.out(c, feed(runs[0])) !== null).map((c, i) => [Math.abs(W.out(c, feed(runs[0])) - runs[0][1]), i, c]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(l => l[2])[0]; if (!trap) continue;
      const why = sp.why(answer, { a: runs[0][0], b: runs[0][1], n: f[0], v, end }); if (!why) continue;
      return { ask: `Build another machine: ${runs[0][1]} out of ${runs[0][0]}, too, but not ${v} out of ${f[0]}.`, answer, trap: { move: 'fits', answer: trap }, d: sp.d === undefined ? 0.5 : sp.d, data: { runs, his: sp.his, next: f, tray: sp.tray, max: sp.max, look: sp.look || 0, why, win: sp.win } };
    }
    return null;
  };
  /** spec: { his, mine, third, runs: [[number]…], opts: four numbers, right: which of them, why, win, d, look } → item part, or null: all machines make the same of the shown runs, and exactly one of the four numbers parts them all */
  P.pick = function (sp) {
    const T = [sp.his, sp.mine].concat(sp.third ? [sp.third] : []), shown = sp.runs.map(r => Array.isArray(r) ? r[0] : r), end = x => T.map(c => W.out(c, [x])), runs = shown.map(x => [x, W.out(sp.his, [x])]); if (runs.some(r => r[1] === null || end(r[0]).some(v => v !== r[1])) || new Set(sp.opts.concat(shown)).size < 4 + shown.length) return null;
    const parts = sp.opts.map(x => new Set(end(x)).size), all = sp.opts.map(end); if (all.some(l => l.some(v => v === null || v >= (sp.top || 100))) || parts.some((n, i) => (n === T.length) !== (i === sp.right))) return null;
    const wrong = sp.opts.map((x, i) => i).filter(i => i !== sp.right).sort((a, b) => parts[b] - parts[a] || Math.abs(sp.opts[b] - shown[0]) - Math.abs(sp.opts[a] - shown[0]));
    const made = 'make the shown number' + (shown.length > 1 ? 's' : '');
    return { ask: sp.third ? `All three ${made}. With which one do they all end differently?` : `Both ${made}. With which one do they end differently?`, answer: sp.right, trap: { move: 'settle', answer: wrong[0] }, d: sp.d === undefined ? 0.5 : sp.d, data: { runs, his: sp.his, mine: sp.mine, third: sp.third || null, opts: sp.opts, look: sp.look || 0, why: sp.why, win: sp.win } };
  };
  /* ---------- four numbers that give nothing away ---------- */
  /* If the machines were drawn first, their numbers would tell: three that a card leaves alone look alike (18, 28, 38), and the right one is the odd one out. So the numbers are drawn first, four that stand for four puzzles:
     with some machines of the pool the first of them is the right one, with others the second … Which one it is, and then with which machines, is drawn after that, evenly. */
  const has = (v, x) => x > 30 ? v[1] >> x - 30 & 1 : v[0] >> x & 1, put = (v, x) => { if (x > 30) v[1] |= 1 << x - 30; else v[0] |= 1 << x; }, numbers = v => { const l = []; for (let x = 2; x < 61; x++) if (has(v, x)) l.push(x); return l; };
  /** What each set of machines does to 2 … 60, as bits: part (all end differently), some (some of them do), same (all end alike), run (alike, and something happened on the way: good for showing).
      o: { top: numbers stay below it (100), alike(machines) → x → false where they end alike for another reason than the idea’s, such a number isn’t used } */
  P.pool = (list, o) => list.map(ms => {
    const [A, B, C] = ms.map(c => W.made(c, o && o.top)), alike = o && o.alike && o.alike(ms), p = { ms, part: [0, 0], some: [0, 0], same: [0, 0], run: [0, 0] };
    for (let x = 2; x < 61; x++) { const a = A[x], b = B[x], c = C ? C[x] : -2; if (a < 0 || b < 0 || c === -1) continue; if (a !== b && a !== c && b !== c) put(p.part, x); else if (a !== b || C && a !== c) put(p.some, x); else if (!alike || alike(x)) { put(p.same, x); if (a !== x) put(p.run, x); } } return p;
  }).filter(p => numbers(p.part).length > 2 && numbers(p.run).length > 1 && numbers(p.same).concat(numbers(p.some)).length > 4);
  /** → { opts: four numbers, right: the place of the right one, runs: the shown numbers, ms: the machines } or null */
  P.even = function (r, pool, shown) {
    const all = 0x7fffffff, fits = (p, O, i, s) => has(p.part, O[i]) && s.every(x => has(p.run, x)) && O.every((x, j) => j === i || has(p.same, x) || has(p.some, x)) && (p.ms.length < 3 || O.filter((x, j) => j !== i && has(p.some, x)).length > 1);
    for (let t = 0; t < 20000; t++) {
      const k = [r.int(pool.length), r.int(pool.length), r.int(pool.length), r.int(pool.length)]; if (k.some((a, i) => k.indexOf(a) !== i)) continue; const e = k.map(i => pool[i]), O = [];
      for (let i = 0; i < 4; i++) { let a = all, b = all; for (let j = 0; j < 4; j++) { const p = e[j]; a &= j === i ? p.part[0] : p.same[0] | p.some[0]; b &= j === i ? p.part[1] : p.same[1] | p.some[1]; } if (!(a | b)) break; O.push(r.pick(numbers([a, b]))); }
      if (O.length < 4) continue; const S = numbers([0, 1].map(w => e.reduce((q, p) => q & p.run[w], all))).filter(x => !O.includes(x)); if (S.length < shown) continue; const s = r.sample(S, shown).sort((a, b) => a - b);
      const by = O.map((_, i) => pool.filter(p => fits(p, O, i, s))); if (by.some(l => !l.length)) continue; const i = r.int(4), p = r.pick(by[i]), order = r.shuffle([0, 1, 2, 3]); return { opts: order.map(j => O[j]), right: order.indexOf(i), runs: s, ms: p.ms };
    }
    return null;
  };
  Object.assign(P, { ends, teams, missRun });
})();
