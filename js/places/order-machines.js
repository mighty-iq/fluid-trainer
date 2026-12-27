/* Do the same, with machines. Numbers went in and came out; the player builds the machine that does it, card by card, as a tower through which a number falls.
   item.data  { runs: [[in, out, lamp?], …], next: [a new number, lamp?], tray, max: free places, pre, post: cards that are fixed above and below, back: the machine that is to be taken back, or null, par: how few cards do it, look, why, win }
   answer     the player's cards from the top, without gaps: ['double', '+1']. Every row that brings out all shown numbers counts
   work       { cards: one entry per free place, null where nothing lies, open: null | 'on' | 'off' }
   The new number falls through whatever lies there already, so one sees what a card does. It is chosen so that all rows that fit the runs make the same of it: it never says anything about right or wrong.
   P.build(spec) makes and checks a puzzle for the ideas in data/ideas/order-machines.js: see there. World: js/worlds/cards.js */
(function () {
  'use strict';
  const TR = globalThis.TR, W = TR.worlds.cards, esc = TR.esc, ID = 'order-machines';
  const whole = (it, cards) => [...it.data.pre, ...cards, ...it.data.post], feed = r => r.length > 2 ? [r[0], r[2]] : [r[0]], path = (it, cards, f) => W.path(whole(it, cards), f);
  /** The first run that these cards don't bring out: { i, path }, or null. */
  const miss = (it, cards) => { for (let i = 0; i < it.data.runs.length; i++) { const r = it.data.runs[i], p = path(it, cards, feed(r)); if (p.out !== r[1]) return { i, path: p }; } return null; };

  /* ---------- the plate ---------- */
  let last = { w: 336, h: 260 };
  const ARROW = `<svg class="${ID}-to" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h15M13.500 6.500 19 12l-5.500 5.500"/></svg>`, OK = `<svg class="${ID}-sign" viewBox="0 0 24 24" aria-hidden="true"><path d="m4.500 12.500 5 5L20 6.500"/></svg>`;
  const bulb = on => `<svg class="${ID}-bulb${on ? ` ${ID}-lit` : ''}" viewBox="0 0 24 24" aria-hidden="true"><path d="M8.500 14.200a5.500 5.500 0 1 1 7 0v2.300h-7z"/><path class="${ID}-ray" d="M9.500 20h5${on ? 'M3.500 9.500h-2M22.500 9.500h-2M5.800 3.800 4.300 2.300M18.200 3.800l1.500-1.500' : ''}"/></svg>`;
  function layout(it, box) {
    const D = it.data, fs = TR.ui ? TR.ui.fs : 1, n = D.runs.length + 1, places = D.pre.length + D.max + D.post.length, lamp = D.next.length > 1, side = D.tray.some(t => t[0] === 'again' || t[0] === 'keep'), gap = box.w < 300 ? 8 : box.w > 420 ? 40 : 14;
    const thin = box.w < 300, more = (thin ? 30 : 40) + (lamp ? 22 : 0), chip = D.back ? Math.max(...D.back.map(c => W.name(c).length)) * 6.7 * fs + 18 : 0, most = Math.floor(TR.clamp(box.w - gap - Math.max(2 * (thin ? lamp ? 27 : 31 : 40) + more, chip), 132, 250)), z = W.size(places, { w: most, h: box.h }, { side, most }), room = box.w - gap - z.w, head = D.back ? Math.round((16 + 19 * D.back.length) * fs) + 8 : 0, r = Math.floor(Math.min(42, (room - more) / 2, (z.h - head - 6 * (n - 1)) / n));
    return { z, gap, r, head, fs, thin, chip: Math.min(1, room / Math.max(1, chip)) };      // chip: how much smaller the names of the other machine’s cards have to be, so that none of them runs under the wall
  }
  /** s: null while the player builds, and the new number falls through what lies there. While it runs { i: the number that is falling (runs.length: the new one, null: none yet), k: how far (all the way if it is left out), done: how many are through, wrong } */
  function board(it, cards, L, s) {
    const D = it.data, { z, r } = L, R = D.runs.length, lamp = D.next.length > 1, any = cards.some(Boolean) || D.pre.length + D.post.length > 0, now = !s ? R : s.i, mine = now === R, live = path(it, cards, D.next), gone = i => s && (i < s.done || i === s.i), home = i => s && i < s.done;
    const rows = D.runs.map((q, i) => `<div class="${ID}-run${now === i ? ` ${ID}-now` : ''}" data-at="r${i}">${lamp ? bulb(q[2]) : ''}${W.ball(q[0], r, { cls: gone(i) ? 'gone' : '', k: gone(i) ? null : 'b' + i })}${ARROW}${W.ball(q[1], r, { cls: home(i) ? 'home' : 'out', k: home(i) ? 'b' + i : null })}<i class="${ID}-mark">${home(i) ? OK : ''}</i></div>`).join('');
    const fresh = !s || mine, seen = fresh && (!s || s.k === undefined) && any && live.out !== null, news = `<div class="${ID}-run ${ID}-new${s && mine ? ` ${ID}-now` : ''}" data-at="new">${lamp ? bulb(D.next[1]) : ''}${W.ball(D.next[0], r, { cls: 'new', k: fresh ? null : 'bn' })}${ARROW}${W.ball(0, r, { cls: 'new ask', t: seen ? String(live.out) : '?' })}<i class="${ID}-mark"></i></div>`;
    const back = D.back ? `<div class="${ID}-back" data-at="back" style="height:${L.head - 8}px;--chip:${L.chip.toFixed(2)}"><small>${esc(D.backSays || 'It went through')}</small>${D.back.map(c => `<span>${esc(W.name(c))}</span>`).join('')}</div>` : '';
    const t = { z, pre: D.pre, post: D.post, cards, look: D.look, tap: true, hue: 'mine', path: now === null ? null : mine ? live : path(it, cards, feed(D.runs[now])), ball: mine ? 'bn' : 'b' + now, fresh, lamp: !lamp ? null : now === null || mine ? D.next[1] : D.runs[now][2], hint: any || s ? null : 'Tap a card. It comes here.', wrong: !!(s && s.wrong) };
    if (s && s.k !== undefined) t.k = s.k; else if (!s && !any) t.k = 0;      // nothing lies there yet: the new number waits at the top
    return `<div class="${ID}-side">${back}${rows}${news}</div>${W.tower(t)}`;
  }
  const say = { odd: j => `${j.x} gets stuck. It is odd, and “halve” needs an even number.`, none: () => '0 gets stuck. There is nothing to take away.', big: j => 'It gets stuck. The number is too big for the machine.', round: j => `It never comes out. ${j.x} goes round for ever.` };

  /* ---------- the run ---------- */
  const show = (it, w, s, ok) => ({ at: 'board', show: board(it, w.cards, layout(it, last), s), ok: ok !== false });
  /** One number falls through. */
  const fall = (it, w, i, done) => path(it, w.cards, i < it.data.runs.length ? feed(it.data.runs[i]) : it.data.next).stops.map((_, k) => k).filter((k, _, l) => l.length < 28 || k < 16 || k > l.length - 5).map(k => show(it, w, { i, k, done }));      // who goes round for ever is shown at the start and at the end

  const P = TR.place({
    id: 'order.machines', name: 'Do the same', version: 1, world: 'machines', plateAgain: true, again: 'Your cards are still there. Change something.',
    how: 'Tap a card: it goes into the machine, the first one at the top. Tap a card in the machine to take it out. Numbers fall through all cards from top to bottom. A number that can’t be halved evenly gets stuck. The pink number is only there for you to try. “Run it” sends the shown numbers through your machine.',
    levels: ['One card', 'Two cards', 'Which one first?', 'Without a jam', 'Round and back', 'A card for a card'],
    ideas: [], script: {}, controls: () => null,

    start: it => W.fill([], it.data.max),
    plate(it, w, box) { last = box; const L = layout(it, box); return `<div class="${ID}${L.thin ? ` ${ID}-thin` : ''}" data-at="board" style="gap:${L.gap}px;--r:${L.r}px">${board(it, w.cards, L, null)}</div>`; },
    tools: (it, w, box) => W.tray(it.data.tray, w, box),
    toolsHeight: (it, v) => v.wide ? 146 : v.h < 600 ? 134 : v.h < 700 ? 150 : 156,
    tap: (it, w, id) => W.tap(it.data.tray, w, id),
    main: (it, w) => ({ label: 'Run it', ready: w.cards.some(Boolean), final: true, why: 'Put a card into the machine first.' }),
    value: (it, w) => W.row(w),
    fill: (it, a) => W.fill(a, it.data.max),
    judge: (it, a) => ({ right: a.length > 0 && a.length <= it.data.max && !miss(it, a) }),
    same: (it, a, b) => { const all = c => it.data.runs.map(r => path(it, c, feed(r)).out).concat(path(it, c, it.data.next.slice()).out); return a.length > 0 && b.length > 0 && TR.same(all(a), all(b)); },
    keys: (it, w) => W.keys(it.data.tray, w),
    looks: it => { const l = [W.fill(Array(it.data.max).fill(it.data.tray.some(t => t[0] === 'turn') ? 'turn' : 'halve'), it.data.max)], t = it.data.tray.find(x => x[1]); if (t) l.push({ cards: W.fill([], it.data.max).cards, open: t[0] }); return l; },
    run(it, a, w0) {
      const D = it.data, w = w0 && TR.same(W.row(w0), a) ? { cards: w0.cards, open: null } : W.fill(a, D.max), m = miss(it, a), steps = [show(it, w, { i: null, done: 0 })]; let n = 0;
      if (!m) {
        D.runs.forEach((_, i) => steps.push(...fall(it, w, i, i))); steps.push(...fall(it, w, D.runs.length, D.runs.length), show(it, w, { i: D.runs.length, done: D.runs.length }));
        return { end: 'right', say: a.length > D.par ? `It works. ${['', 'One card', 'Two cards', 'Three cards'][D.par]} would have done, too.` : TR.same(a, it.answer) ? D.win : 'It works. That row does it, too.', steps, work: w };
      }
      for (; n < m.i; n++) steps.push(...fall(it, w, n, n));
      const f = fall(it, w, m.i, m.i), r = D.runs[m.i], end = m.path.stops.length - 1; steps.push(...f.slice(0, -1), Object.assign(show(it, w, { i: m.i, k: end, done: m.i, wrong: true }), { t: 'end' }), { at: 'r' + m.i, show: null, ok: false, t: 'end' });
      return { end: 'breaks', say: m.path.jam ? say[m.path.jam.why](m.path.jam) : `${r[0]} comes out as ${m.path.out}. It should be ${r[1]}.`, steps, work: w };
    },
    /** The run that the quick answer couldn't make, slowly; then all the others. */
    tell(it) {
      const D = it.data, w = W.fill(it.answer, D.max), R = D.runs.length, q = it.trap ? miss(it, it.trap.answer) : null, i = q ? q.i : R - 1;
      return { say: D.why, steps: [show(it, w, { i: null, done: 0 }), ...fall(it, w, i, 0).map(s => s), show(it, w, { i: R, done: R })], work: w };
    },
    demo(it) { const L = layout(it, last), w = W.fill([], it.data.max); return [{ at: 'board', show: board(it, w.cards, L, null), ok: true }].concat(it.data.runs.map((_, i) => ({ at: 'r' + i, show: null, ok: true }))); },
    refuted(it, a) { const m = miss(it, a); return m ? { at: 'r' + m.i } : null; },
    why: it => it.data.why,
    words(it, w) {
      const D = it.data, lamp = q => q === undefined ? '' : q ? 'With the lamp on, ' : 'With the lamp off, ', live = path(it, w.cards, D.next.slice()), all = whole(it, w.cards);
      return (D.back ? `${(D.backSays || 'It went through').replace(/:$/, '')}: ${W.tell(D.back)}. ` : '') + D.runs.map((r, i) => `Run ${i + 1}: ${lamp(r[2])}${r[0]} comes out as ${r[1]}.`).join(' ') + ` The machine from top to bottom: ${all.map((c, i) => c ? W.name(c) + (i < D.pre.length || i >= all.length - D.post.length ? ', fixed' : '') : 'free place').join('; ')}. ` +
        `The new number: ${lamp(D.next[1])}${D.next[0]}${all.some(Boolean) ? live.out === null ? ' gets stuck.' : ` comes out as ${live.out}.` : '.'}`;
    },
    thumb(it, box) {
      const D = it.data, r = D.runs[D.runs.length - 1], cards = whole(it, it.answer), n = cards.length, w = Math.min(34, (160 - 72 - 4 * n) / n), x0 = 80 - (n * (w + 4) - 4) / 2, ball = (x, v) => `<g class="cards-mini"><circle cx="${x}" cy="36" r="15"/><text x="${x}" y="41.500" text-anchor="middle" font-size="${String(v).length > 2 ? 12.5 : 15.5}" font-weight="750">${v}</text></g>`;
      return `<svg viewBox="0 0 160 72" width="${box.w}" height="${box.h}" role="img" aria-label="${esc(W.tell(cards))}"><path class="cards-mini" d="M31 36H129"/>${cards.map((c, i) => { const x = x0 + i * (w + 4), pic = W.icon(c); return `<g class="cards-mini"><rect x="${x.toFixed(1)}" y="18" width="${w.toFixed(1)}" height="36" rx="5"/>${pic ? `<svg x="${(x + (w - 20) / 2).toFixed(1)}" y="26" width="20" height="20" viewBox="0 0 24 24" class="cards-i">${pic.replace(/^<svg[^>]*>|<\/svg>$/g, '')}</svg>` : `<text x="${(x + w / 2).toFixed(1)}" y="41.500" text-anchor="middle" font-size="15" font-weight="750">${esc(W.name(c))}</text>`}</g>`; }).join('')}${ball(16, r[0])}${ball(144, r[1])}</svg>`;
    }
  });

  /* ---------- making and checking a puzzle ---------- */
  /** spec: { answer: a row, or want: a row that does the job, and the shortest one becomes the answer · tray, runs: [[in] or [in, lamp] …], next: the numbers that may be the new one, max (4), pre, post, back, backSays, law: 'gap': the wrong door is a row that forgets a fixed card · trap: the quick answer (if it is left out: the lightest row that does the first run, without the odder cards), law, foes: rows that must break,
              why: a sentence, or a function that gets the answer (null: no puzzle) · strict: 2 = no run alone may lead to the answer, 1 = neither the first run nor the nearest card step by step may, 0 = all may · win, ask, d, look, high: the biggest number that may stand anywhere (99), laps: rounds at most (6), loose: a shorter row may do it, idle: a card may do nothing, still: all numbers may come out as they went in, first: strict only as far as the wrong door goes, plain: the quick answer has to do without the odder cards, alone: how often somebody may be right who takes any of the shortest rows that make one run, on average over the runs (with all cards, and without the odder ones), easiest: the same for the one run that helps him most, needs: a card without which nothing works }
      → item part, or null if the puzzle is not good: a run jams or gets too big · a card of the answer never does anything · a shorter row does it · the wrong door is right · nobody knows what the new number does, because rows that fit make different things of it */
  const greedy = (tray, most, around, r) => { const c = [], all = W.singles(tray), far = l => { const v = W.out(around(l), feed(r)); return v === null ? 1e6 : Math.abs(v - r[1]); }; while (c.length < most) { let b = null; for (const x of all) { const k = far([...c, x]); if (!b || k < b.k) b = { x, k }; } c.push(b.x); if (!b.k) break; } return c; };
  const ODDER = /^(turn|most|ten|odd|even)$/;
  /** Somebody looks at one run only and takes any of the shortest rows that make it: how often is that right, on average over the runs? */
  P.alone = function (book, runs, right, plainly) {
    let sum = 0; for (const r of runs) { const l = book.fit([r]).map(i => book.rows[i]).filter(c => !plainly || !c.some(x => ODDER.test(x))), s = l.filter(c => c.length === l[0].length); if (s.length) sum += s.filter(right).length / s.length; } return sum / runs.length;
  };
  P.build = function (sp) {
    const max = sp.max || 4, pre = sp.pre || [], post = sp.post || [], tray = sp.tray, high = sp.high || 99, around = c => [...pre, ...c, ...post], lamp = sp.runs[0].length > 1; if (new Set(sp.runs.map(r => r.join())).size < sp.runs.length) return null;
    const runs = sp.runs.map(f => [f[0], W.out(around(sp.want || sp.answer), f)].concat(lamp ? [f[1]] : [])); if (runs.some(r => r[1] === null) || (!sp.still && runs.every(r => r[0] === r[1]))) return null;
    const book = W.book(tray, max, pre, post), fit = book.fit(runs); if (!fit.length) return null; const par = book.rows[fit[0]].length, answer = sp.answer || (sp.want.length === par ? sp.want : book.rows[fit[0]]), all = around(answer), paths = sp.runs.map(f => W.path(all, f)); if (par !== answer.length && !sp.loose) return null;
    if (paths.some(p => p.stops.some(s => s.x > high) || p.laps > (sp.laps || 6))) return null;
    if (!sp.idle) for (let i = 0; i < all.length; i++) { const c = all[i]; if (!paths.some(p => p.stops.some((s, k) => s.at === i && (s.x !== p.stops[k - 1].x || c === 'keep') || c === 'again' && s.at === 'pipe'))) return null; }
    const breaks = row => runs.some(r => W.out(around(row), feed(r)) !== r[1]), one = book.fit([runs[0]]).map(i => book.rows[i]), quick = one[0], odd = c => c.some(x => x === 'turn' || x === 'most'); if (sp.needs && !fit.every(i => book.rows[i].includes(sp.needs))) return null; if (sp.alone && [false, true].some(plainly => P.alone(book, runs, c => !breaks(c), plainly) > sp.alone)) return null; if (sp.easiest && runs.some(r => P.alone(book, [r], c => !breaks(c)) > sp.easiest)) return null;
    const trap = { move: 'fits', answer: sp.trap || one.find(c => !odd(c) && breaks(c)) || !sp.plain && one.find(breaks) || null }; if (sp.trap ? !breaks(sp.trap) : !trap.answer && sp.law !== 'gap') return null; if ((sp.foes || []).some(f => !breaks(f))) return null;
    if (sp.strict && !sp.first && !breaks(quick)) return null; if (sp.strict > 1 && runs.some(r => !breaks(book.rows[book.fit([r])[0]]))) return null; if (sp.strict && !breaks(greedy(tray, max, around, runs[0]))) return null; const why = typeof sp.why === 'function' ? sp.why(answer) : sp.why; if (why === null) return null;
    const next = (sp.next || []).find(f => { const g = [].concat(f); return !sp.runs.some(r => r[0] === g[0] && r[1] === g[1]) && book.agree(fit, g) !== null && W.path(all, g).stops.every(s => s.x <= high) && W.path(all, g).laps <= (sp.laps || 6); }); if (next === undefined) return null;
    let law = sp.law || null;
    if (law === 'gap') {      // a fixed card is forgotten: the one below, or the one above, or both
      let row = null; for (const [p, z] of [[pre, []], [[], post], [[], []]]) { const free = W.book(tray, max, p, z), i = free.fit([runs[0]]).find(i => breaks(free.rows[i]) && !free.rows[i].includes('most')); if (i !== undefined) { row = free.rows[i]; break; } }
      if (!row) return null; law = { without: row }; trap.answer = row;
    }
    if (law && !breaks(law.without)) return null;
    return { ask: sp.ask || 'One machine did all of this. Build it.', answer, trap, law, d: sp.d === undefined ? 0.5 : sp.d, data: Object.assign({ runs, next: [].concat(next), tray, max, pre, post, back: sp.back || null, par, look: sp.look || 0, why, win: sp.win }, sp.backSays ? { backSays: sp.backSays } : {}) };
  };
  Object.assign(P, { miss, whole, feed });
})();
