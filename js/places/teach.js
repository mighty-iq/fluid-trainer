/* Teach the sorter. The player knows a rule, the Sorter doesn't, and only a few cards may be shown to it.
   data: { rule, cards: [figure…], given: [index…] cards it has seen already, budget: how many the player may add, habit: null | 'shape' | 'accident' | 'but' | 'deaf',
           most: the highest count on a card, why, talk: true if it says what it believes while the player is still choosing }
   answer: the numbers of the shown cards, sorted, without the given ones.

   What the Sorter believes (`belief`): the lightest rule that fits the cards it has seen. It climbs the ladder in which a player meets the rules: one look, anything but,
   two looks together, anything but two together, "and so do", corners, must be, never both. Rules that would send all cards on the screen the same way don't come up.
   If a rule as light as the true one fits as well, it believes the other one: a tie is not taught. Among equals it thinks of size first, then shape, number, filling. */
(function () {
  'use strict';
  const TR = globalThis.TR, W = TR.worlds.figures, Y = W.yes, cap = W.cap;
  const bits = n => { let c = 0; while (n) { n &= n - 1; c++; } return c; }, mask = list => list.reduce((m, i) => m | 1 << i, 0), clean = list => list.slice().sort((a, b) => a - b);
  const HABITS = {
    shape: { say: 'It tries shapes first, always.', w: r => (r[1] === 0 && (r[0] === 'is' || r[0] === 'not')) ? Y.weight(r) / 100 : Y.weight(r) },
    but: { say: 'It thinks of “anything but” first.', w: r => r[0] === 'not' ? 0.5 : Y.weight(r) },
    accident: { say: 'It takes two cards to change its mind.', quip: 'One says no? An accident.', w: Y.weight },
    deaf: { say: 'It only looks at cards that go in.', quip: 'What stays out? Not my problem.', w: Y.weight }
  };

  /* ---------- the Sorter's head ---------- */
  const S = {};
  const memo = new Map();
  /** Every rule that could come before the true one or stand beside it, with the cards on which the two differ. Null if one of them can't be told from the true rule here. */
  S.rivals = function (d) {
    const key = JSON.stringify([d.rule, d.cards, d.habit]); if (memo.has(key)) return memo.get(key);
    const n = d.cards.length, all = (1 << n) - 1, ext = r => { let m = 0; for (let i = 0; i < n; i++) if (Y.fits(r, d.cards[i])) m |= 1 << i; return m; };
    const wt = d.habit ? HABITS[d.habit].w : Y.weight, truth = ext(d.rule), own = wt(d.rule), list = []; let res = null, same = false;
    if (truth !== 0 && truth !== all) {
      for (const r of Y.list()) { const w = wt(r); if (w > own || TR.same(r, d.rule)) continue; const e = ext(r); if (e === 0 || e === all) continue; if (e === truth) { same = true; break; } list.push({ r, w, diff: e ^ truth }); }
      if (!same) res = { truth, list: d.habit ? list.sort((a, b) => a.w - b.w) : list };
    }
    if (memo.size > 60) memo.clear();
    memo.set(key, res); return res;
  };
  const seen = (d, R, m) => d.habit === 'deaf' ? m & R.truth : m, slack = d => d.habit === 'accident' ? 1 : 0;
  /** What it believes after these cards (a mask). Null before the first one that counts. */
  S.belief = function (d, m) {
    const R = S.rivals(d), s = seen(d, R, m); if (!s) return null;
    const x = R.list.find(q => bits(q.diff & s) <= slack(d)); return x ? x.r : d.rule;
  };
  /** Tries every set of cards. { par, wins: masks of the smallest sets that teach the rule } or null. */
  S.par = function (d, skip) {                                          // skip: kinds of rules to leave out, for the question whether they matter
    const R0 = S.rivals(d); if (!R0) return null; const R = skip ? { truth: R0.truth, list: R0.list.filter(x => !skip.includes(x.r[0])) } : R0;
    const g = mask(d.given || []), free = d.cards.map((_, i) => i).filter(i => !(g >> i & 1)), k = slack(d), diffs = [...new Set(R.list.map(x => seen(d, R, x.diff)))].sort((a, b) => bits(a) - bits(b));
    if (diffs.some(x => bits(x) <= k)) return null;
    let par = 99, wins = [];
    for (let q = 1; q < 1 << free.length; q++) { const n = bits(q); if (n > par) continue; let m = 0; for (let i = 0; i < free.length; i++) if (q >> i & 1) m |= 1 << free[i]; if (!seen(d, R, m | g)) continue; let good = true; for (const x of diffs) if (bits(x & (m | g)) <= k) { good = false; break; } if (!good) continue; if (n < par) { par = n; wins = []; } wins.push(m); }
    return par < 99 ? { par, wins, free, truth: R.truth, given: g } : null;
  };
  /** Does this set of cards (a mask, without the given ones) teach it the rule? */
  S.taught = (d, m) => { const R = S.rivals(d), g = mask(d.given), s = seen(d, R, m | g); return !!s && R.list.every(x => bits(x.diff & s) > slack(d)); };
  S.list = m => { const l = []; for (let i = 0; m >> i; i++) if (m >> i & 1) l.push(i); return l; };
  S.mask = mask; S.bits = bits;

  /* ---------- drawing ---------- */
  let last = { w: 336, h: 350 };                                       // the box the plate was last drawn for: the run draws into the same one
  const FACE = {
    wait: ['<circle cx="35" cy="34" r="8.5"/><circle cx="61" cy="34" r="8.5"/>', '<circle cx="36" cy="38" r="3.6"/><circle cx="62" cy="38" r="3.6"/>', 'M41 54h14M25 21q8-5 16-1M55 22q8-3 16 1'],
    think: ['<circle cx="35" cy="35" r="8.5"/><circle cx="61" cy="35" r="8.5"/>', '<circle cx="38" cy="30" r="3.6"/><circle cx="64" cy="30" r="3.6"/>', 'M42 55q6-4 13 0M25 22q8-6 17-2M55 19q9-4 16 2'],
    sure: ['<path d="M26 32h18a9 9 0 0 1-18 0zM52 32h18a9 9 0 0 1-18 0z"/>', '<circle cx="35" cy="35.5" r="3.4"/><circle cx="61" cy="35.5" r="3.4"/>', 'M36 51q12 9 25-3M24 24l19 3M72 24l-19 3'],
    oops: ['<circle cx="35" cy="35" r="10"/><circle cx="61" cy="35" r="10"/>', '<circle cx="35" cy="35" r="2.2"/><circle cx="61" cy="35" r="2.2"/>', 'M42 56a6 5 0 0 1 12 0a6 5 0 0 1-12 0zM24 19q7-6 15-4M72 19q-7-6-15-4'],
    glad: ['', '', 'M26 37q9-12 18 0M52 37q9-12 18 0M33 48q15 15 30 0z']
  };
  const head = mood => `<svg class="head ${mood}" viewBox="0 0 96 70" aria-hidden="true"><path class="ant" d="M48 12V6"/><circle class="bulb" cx="48" cy="5" r="4"/><path class="skull" d="M12 70V26q0-14 14-14h44q14 0 14 14v44z"/><path class="ear" d="M12 34H6v14h6M84 34h6v14h-6"/><g class="white">${FACE[mood][0]}</g><g class="pupil">${FACE[mood][1]}</g><path class="lines" d="${FACE[mood][2]}"/></svg>`;
  /* Upright: the tray lies under the Sorter, two rows of five places in the pockets. On its side: the tray lies in the tools, three rows of four places. Every card always lies free. */
  function geometry(d, box) {
    const wide = !!box.wide, w = Math.min(box.w, wide ? 320 : 460), tray = d.cards.length - d.given.length, cols = Math.max(3, Math.ceil(tray / 2)), rows = Math.ceil(tray / cols), gap = 6, tw = wide ? 336 : w;
    const ch = wide ? 47 : Math.round(TR.clamp(box.h * (box.h < 430 ? 0.118 : 0.137), 44, 86)), cw = Math.floor(Math.min((tw - gap * (cols - 1)) / cols, ch * 1.45)), deep = wide ? 3 : 2, all = wide ? 4 : 5, pg = 4;
    const pw = Math.floor((w - 4 - 18 - pg * (all - 2)) / all), ph = wide ? Math.floor(TR.clamp((box.h - (d.habit ? 146 : 132)) / 3, 40, 52)) : Math.round(TR.clamp(box.h * 0.112, 44, 64));
    const slot = (a, b) => Math.max(Math.min(a / d.most, b), d.most > 2 ? Math.min(a / 2, b / 2) : 0);
    return { wide, w, tw, cols, rows, gap, ch, cw, deep, all, pg, pw, ph, unit: Math.min(54, slot(cw - 8, ch - 8), slot(pw - 6, ph - 6)), th: rows * (ch + gap) - gap, x0: (tw - cols * (cw + gap) + gap) / 2 };      // unit: one scale for all figures, because size is something one looks at
  }
  const card = (d, i, x, y, w, h, o) => `<${o.tap ? 'button' : 'div'} class="fcard${o.cls ? ' ' + o.cls : ''}" ${o.tap ? `data-do="c${i}" aria-label="${W.say(d.cards[i])}"` : ''} data-at="c${i}" data-k="c${i}" style="left:${Math.round(x)}px;top:${Math.round(y)}px;width:${Math.round(w)}px;height:${Math.round(h)}px">${W.draw(d.cards[i], { w: w - 6, h: h - 6 }, { most: d.most, max: o.unit })}</${o.tap ? 'button' : 'div'}>`;
  /** v: { ins, outs: card numbers in the order in which they came · mood, says · wrong: a card in the wrong pocket · key: cards with a strong frame · tap: cards can be tapped } */
  function tray(d, v, box) {
    const g = geometry(d, box), away = new Set(v.ins.concat(v.outs)); let n = 0;
    return d.cards.map((_, i) => { if (d.given.includes(i)) return ''; const x = Math.round(g.x0 + (n % g.cols) * (g.cw + g.gap)), y = Math.floor(n / g.cols) * (g.ch + g.gap); n++;
      return away.has(i) ? `<${v.tap ? `button data-do="c${i}" aria-label="Take back: ${W.say(d.cards[i])}"` : 'div'} class="hole" style="left:${x}px;top:${y}px;width:${g.cw}px;height:${g.ch}px"></${v.tap ? 'button' : 'div'}>` : card(d, i, x, y, g.cw, g.ch, { unit: g.unit, tap: v.tap }); }).join('');
  }
  function inner(d, v, box) {
    const g = geometry(d, box), need = list => Math.max(1, Math.ceil(list.length / g.deep)), half = d.cards.filter(a => Y.fits(d.rule, a)).length * 2 >= d.cards.length ? Math.ceil(g.all / 2) : Math.floor(g.all / 2), inCols = Math.max(need(v.ins), Math.min(half, g.all - need(v.outs)));
    const pocket = (list, side, cols) => `<div class="pocket ${side}" style="width:${cols * (g.pw + g.pg) - g.pg + 9}px"><b>${side === 'in' ? 'IN' : 'OUT'}</b><div class="well" style="height:${g.deep * (g.ph + g.pg) - g.pg}px">${list.map((i, n) => card(d, i, (n % cols) * (g.pw + g.pg), Math.floor(n / cols) * (g.ph + g.pg), g.pw, g.ph, { unit: g.unit, tap: v.tap && !d.given.includes(i), cls: v.wrong === i ? 'wrong' : v.key && v.key.includes(i) ? 'keycard' : d.given.includes(i) ? 'given' : '' })).join('')}</div></div>`;
    return `<div class="rule"><small>Teach it:</small> <b>${Y.tell(d.rule)}</b>${d.habit ? `<div class="habit"><small>Its habit:</small> ${HABITS[d.habit].say}</div>` : ''}</div>
      <div class="who">${head(v.mood)}<p class="bubble">${v.says}</p></div>
      <div class="belly">${pocket(v.ins, 'in', inCols)}${pocket(v.outs, 'out', g.all - inCols)}</div>${g.wide ? '' : `
      <div class="tray" style="height:${g.th}px">${tray(d, v, box)}</div>`}`;
  }
  const board = (d, v, box) => `<div class="sorter${box.h > 480 ? ' tall' : box.wide || box.h < 430 ? ' short' : ''}" data-at="board" style="width:${geometry(d, box).w}px">${inner(d, v, box)}</div>`;
  /** One moment of a run: the board, and on a phone on its side the tray in the tools as well. */
  const scene = (d, v, box, t, ok) => [{ at: 'board', show: inner(d, v, box), ok, t }].concat(box.wide ? [{ at: 'tray', show: tray(d, v, box), ok: true, t }] : []).reverse();
  const goes = (d, i) => Y.fits(d.rule, d.cards[i]), side = (d, list) => ({ ins: list.filter(i => goes(d, i)), outs: list.filter(i => !goes(d, i)) });
  const SEEN = n => n === 0 ? 'I know nothing yet. Show me!' : n === 1 ? 'I’ve seen one card.' : `I’ve seen ${W.nums(n)} cards.`;
  /** After a miss: why it believed that. */
  function because(d, q) {
    const R = S.rivals(d), own = Y.weight(d.rule), w = Y.weight(q.b), kind = q.b[0], said = `“${Y.tell(q.b)}”`;
    if (d.habit === 'shape' && q.b[1] === 0 && w < 3) return `${said} Shapes come first, remember?`;
    if (d.habit === 'but' && kind === 'not') return `${said} That comes first, remember?`;
    if (d.habit === 'accident' && q.shown.some(i => Y.fits(q.b, d.cards[i]) !== goes(d, i))) return `${said} One card said no. An accident!`;
    if (d.habit === 'deaf') return `${said} It fits all that went in.`;
    return w < own ? `${said} That fits your cards, and it’s simpler than yours.` : `${said} That fits your cards, too.`;
  }
  /** After a solve: how many cards it took, and whether fewer would have done. */
  function enough(d, n) { const p = S.par(d), few = p ? p.par : n, cards = k => k === 1 ? 'One card' : cap(W.nums(k)) + ' cards'; return n > few ? `It has your rule. ${cards(few)} would have done.` : `${cards(n)} ${n === 1 ? 'was' : 'were'} enough. It has your rule.`; }
  const add = t => `<span>${t}</span>`, talk = r => `<b>${Y.tell(r)}</b> ${add('I’m sure.')}`;

  const P = TR.place({
    id: 'teach', name: 'Teach the sorter', version: 1, again: 'Swap a card, so that its idea breaks. Tap one to take it back.',
    how: 'Tap a card to show it, tap it again to take it back. The Sorter tries simple rules first, in the order you meet them here: one look, “anything but”, two looks together, and so on. If two are as simple, it picks the wrong one.',
    levels: ['One look decides', 'Look-alikes', 'Anything but', 'A Sorter with a habit', 'Two looks together', 'One look against another'],
    ideas: [], script: {}, controls: () => null, S, HABITS,

    start: () => ({ given: [] }),
    plate(it, w, box) {
      last = box; const d = it.data, all = d.given.concat(w.given), n = all.length;
      if (w.done || w.told) { const v = side(d, w.done ? all.concat(d.cards.map((_, i) => i).filter(i => !all.includes(i))) : all); return board(d, Object.assign({ mood: 'glad', says: `<b>${Y.tell(d.rule)}</b> ${add('I knew it.')}`, key: all }, v), box); }
      let says = w.note === 'full' ? `${cap(W.nums(d.budget))} ${d.budget > 1 ? 'cards' : 'card'}. That was the deal.` : w.said && !w.note ? w.said : SEEN(n), mood = w.note === 'full' ? 'think' : 'wait';
      if (d.talk) { const b = S.belief(d, mask(all)); says = (w.given.length ? 'Oh. ' : '') + talk(b); mood = 'sure'; }
      return board(d, Object.assign({ mood, says, tap: true }, side(d, all)), box);
    },
    tools(it, w, box) {
      const d = it.data, left = d.budget - w.given.length, deal = `<div class="deal" aria-label="${left} more">${Array.from({ length: d.budget }, (_, i) => `<i class="${i < w.given.length ? 'used' : ''}"></i>`).join('')}<span>${left === 0 ? 'No cards left' : `${left} ${left === 1 ? 'card' : 'cards'}${w.given.length ? ' left' : ''}`}</span></div>`;
      if (!box || !box.wide) return deal;
      const g = geometry(d, last), v = side(d, w.done ? d.cards.map((_, i) => i) : d.given.concat(w.given)); return `<div class="aside">${deal}<div class="tray" data-at="tray" style="width:${g.tw}px;height:${g.th}px">${tray(d, Object.assign(v, { tap: true }), last)}</div></div>`;
    },
    toolsHeight: (it, v) => v.wide ? 146 : 60,
    tap(it, w, id) {
      const m = /^c(\d+)$/.exec(id), i = m ? +m[1] : -1, d = it.data; if (i < 0 || i >= d.cards.length || d.given.includes(i)) return w;
      if (w.given.includes(i)) return { given: w.given.filter(x => x !== i) };
      if (w.given.length >= d.budget) return w.note === 'full' ? w : { given: w.given, note: 'full' };
      return { given: w.given.concat(i) };
    },
    main: (it, w) => ({ label: 'Check', ready: w.given.length > 0, final: true, why: 'Show it at least one card first.' }),
    value: (it, w) => clean(w.given),
    fill: (it, a) => ({ given: a.slice() }),
    judge: (it, a) => ({ right: a.length <= it.data.budget && S.taught(it.data, mask(a)) }),
    same: (it, a, b) => TR.same(clean(a), clean(b)),
    keys(it) { const k = {}; let n = 0; it.data.cards.forEach((_, i) => { if (!it.data.given.includes(i)) k[++n] = 'c' + i; }); return k; },

    /** Which cards it sorts after Check, and where it goes wrong. */
    sorting(it, a) {
      const d = it.data, shown = d.given.concat(a), b = S.belief(d, mask(shown)) || S.rivals(d).list[0].r, rest = d.cards.map((_, i) => i).filter(i => !shown.includes(i));
      const wrong = rest.filter(i => Y.fits(b, d.cards[i]) !== goes(d, i)), good = rest.filter(i => !wrong.includes(i));
      return { shown, b, rest, wrong: wrong.length ? wrong[0] : null, order: wrong.length ? good.slice(0, 2).concat(wrong[0]) : rest };
    },
    run(it, a, w) {
      const d = it.data, q = this.sorting(it, a), box = last, right = this.judge(it, a).right, v = side(d, q.shown), steps = [];
      // a habit that decided something is said aloud once
      const passed = (d.habit === 'accident' && q.shown.some(i => Y.fits(q.b, d.cards[i]) !== goes(d, i))) || (d.habit === 'deaf' && v.outs.length > 0), sure = passed ? `<b>${Y.tell(q.b)}</b> ${add(HABITS[d.habit].quip)}` : talk(q.b);
      let t = 0; const show = (o, ok) => steps.push(...scene(d, Object.assign({ ins: v.ins.slice(), outs: v.outs.slice() }, o), box, t++, ok));
      show({ mood: 'think', says: 'Hmm …' }, true); show({ mood: 'sure', says: sure }, true); show({ mood: 'sure', says: sure }, true);
      for (const i of q.order) { (Y.fits(q.b, d.cards[i]) ? v.ins : v.outs).push(i); show({ mood: 'sure', says: sure }, true); }
      const rule = Y.tell(q.b), long = rule.split(' ').length > 5;
      if (right) { show({ mood: 'glad', says: `<b>${rule}</b> ${add('I knew it.')}` }, true); return { end: 'right', say: enough(d, a.length), steps, work: { given: a.slice(), done: true } }; }
      show({ mood: 'oops', says: `<b>${rule}</b> ${add('I’m … oh.')}`, wrong: q.wrong }, false);
      return { end: 'breaks', say: `“${rule}” ${goes(d, q.wrong) ? long ? 'But this one belongs in.' : 'So it left this one out. It belongs in.' : long ? 'But this one belongs out.' : 'So it took this one in. It belongs out.'}`, steps, work: { given: w && w.given ? w.given.slice() : a.slice(), said: because(d, q) } };
    },
    tell(it) {
      let t = 0; const d = it.data, box = last, steps = [], a = it.answer.slice().sort((x, y) => goes(d, y) - goes(d, x)), show = (o, list) => steps.push(...scene(d, Object.assign(side(d, list), { key: d.given.concat(a) }, o), box, t++, true));
      for (let k = 1; k <= a.length; k++) { const list = d.given.concat(a.slice(0, k)), b = S.belief(d, mask(list)); show({ mood: k === a.length ? 'sure' : 'think', says: b ? k === a.length ? `<b>${Y.tell(b)}</b>` : `${Y.tell(b).replace(/\.$/, '')}?` : 'So far, nothing.' }, list); }
      show({ mood: 'glad', says: `<b>${Y.tell(d.rule)}</b> ${add('I knew it.')}` }, d.given.concat(a, d.cards.map((_, i) => i).filter(i => !d.given.includes(i) && !a.includes(i))));
      return { say: this.why(it), steps, work: { given: a, told: true } };
    },
    refuted(it, a) { if (this.judge(it, a).right) return null; const q = this.sorting(it, a); return q.wrong === null ? null : { at: 'c' + q.wrong }; },
    why: it => it.data.why,
    words(it, w) {
      const d = it.data, v = side(d, d.given.concat(w.given)), say = l => l.length ? l.map(i => W.say(d.cards[i])).join(', ') : 'nothing';
      return `Your rule: ${Y.tell(d.rule)} ${d.habit ? 'Its habit: ' + HABITS[d.habit].say + ' ' : ''}In: ${say(v.ins)}. Out: ${say(v.outs)}. On the tray: ${say(d.cards.map((_, i) => i).filter(i => !d.given.includes(i) && !w.given.includes(i)))}. You may show ${W.nums(d.budget - w.given.length)} more.`;
    },
    thumb(it, box) {
      const d = it.data, v = side(d, d.given.concat(it.answer)), half = (list, x, t) => { const n = Math.max(1, list.length), s = Math.min(34, 72 / n - 3); return `<rect x="${x + 1}" y="14" width="76" height="56" rx="7" fill="none" stroke="currentColor" stroke-width="1.5"/><text x="${x + 39}" y="10" font-size="10" font-weight="700" text-anchor="middle">${t}</text>` + list.map((i, k) => `<g transform="translate(${(x + 39 + (k - (n - 1) / 2) * (s + 3) - s / 2).toFixed(1)} ${(42 - s / 2).toFixed(1)})">${W.marks(d.cards[i], { w: s, h: s }, { most: d.most })}</g>`).join(''); };
      return `<svg viewBox="0 0 160 72" width="${box.w}" height="${box.h}" aria-hidden="true">${half(v.ins, 0, 'IN')}${half(v.outs, 82, 'OUT')}</svg>`;
    }
  });
})();
