/* Give the order: two examples "before -> after", one new picture (three at the deepest levels), a tray of eight order cards.
   item.data  { ex: [{ before, after, lamp }], news: [{ before, lamp }], tray: [[card] or [card, [values]]], deep, max, why, win }
   answer     [[card], [card, value], …], the first card first. Any order that gives the right result on every picture counts.
   work       { cards, open }: the cards placed so far and the card whose blank is open; shown: true draws the new pictures finished (after two misses)
   build(r, spec) makes and checks a puzzle for the ideas in data/ideas/order.js; see there. */
(function () {
  'use strict';
  const TR = globalThis.TR, W = TR.worlds.grids, esc = TR.esc;
  const before = e => W.parse(e.before, e.lamp), after = e => W.parse(e.after, e.lamp);
  const newId = i => 'n' + (i ? i + 1 : '');

  /* ---------- the plate ---------- */
  let seen = null;      // which cards the new picture showed last: only to know whether one was added, so that this one card can be played
  const newPic = (it, i, cards, step) => {
    const s = before(it.data.news[i]), play = W.play(cards, s), last = play[play.length - 1];
    return W.draw(last ? last.state : s, null, { id: newId(i), step: step && last ? { prev: last.prev, card: last.card } : null });
  };
  /** One example. n: how many cards have acted on it; o: { mark, tick, step }. */
  const exPic = (it, i, cards, n, o) => {
    o = o || {};
    const e = it.data.ex[i], play = W.play(cards.slice(0, n), before(e)), last = play[play.length - 1], id = i + 1;
    const mid = o.mark ? '<span class="gr-mid no"><svg class="gi" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 9.500H19M5 15H19M15.500 4 8.500 20.500"/></svg></span>' : o.all ? `<span class="gr-mid all">${cards.map(W.icon).join('')}</span>` : o.tick ? '<span class="gr-mid ok"><svg class="gi" viewBox="0 0 24 24" aria-hidden="true"><path d="m4.500 12.500 5 5L20 6.500"/></svg></span>' : o.step && last ? `<span class="gr-mid on">${W.icon(last.card)}</span>` : `<span class="gr-mid">${W.arrow()}</span>`;
    return W.draw(last ? last.state : before(e), null, { id: 'e' + id, step: o.step && last ? { prev: last.prev, card: last.card } : null, mark: o.mark }) + mid + W.draw(after(e), null, { id: 'a' + id, mark: o.mark });
  };
  const MID = 28, GAP = 12;
  /** Cell sizes for this box: examples above each other on the left and the new one on the right, or everything in one column. */
  function layout(it, box) {
    const E = it.data.ex.map(e => W.size(before(e))), N = it.data.news.map(e => W.size(before(e))), most = (l, k) => Math.max(...l.map(z => z[k])), ew = most(E, 'w'), eh = TR.sum(E.map(z => z.h)), nw = most(N, 'w'), nh = most(N, 'h');
    let best = null;
    const see = (kind, cols, c, C) => { C = Math.floor(Math.min(C, (kind === 'side' ? 2 : 1.35) * c, 58) * 4) / 4; if (C < c) return; const s = Math.min(c, 34) + 0.6 * C; if (!best || s > best.s + 0.01) best = { s, kind, cols, c, C }; };
    for (let c = 8; c <= 40; c += 0.25) {
      const w = c * ew * 2 + MID, h = c * eh + GAP * (E.length - 1);
      if (w > box.w || h > box.h) break;
      for (let cols = 1; cols <= N.length; cols++) {
        const rows = Math.ceil(N.length / cols);
        see('side', cols, c, Math.min((box.w - w - 18 - GAP * (cols - 1)) / (cols * nw), (box.h - GAP * (rows - 1)) / (rows * nh)));
        see('stack', cols, c, Math.min((box.w - GAP * (cols - 1)) / (cols * nw), (box.h - h - 16 - GAP * (rows - 1)) / (rows * nh)));
      }
    }
    return best || { kind: 'side', cols: 1, c: 8, C: 8 };
  }

  /* ---------- the run ---------- */
  const fits = (it, cards) => it.data.ex.every(e => W.text(W.run(cards, before(e))) === e.after);
  const results = (it, cards) => it.data.news.map(e => W.text(W.run(cards, before(e))));
  const verdict = (made, stands) => {
    const ink = c => c === 'n';
    if (made === '') return `Your cards leave this cell empty. The example has ${ink(stands) ? 'a piece' : W.word(stands)} here.`;
    if (stands === '') return `Your cards put ${ink(made) ? 'a piece' : W.word(made)} here. The example has nothing here.`;
    return `Your cards put ${W.word(made)} here. The example has ${W.word(stands)} here.`;
  };
  const one = (text, cards) => cards.length === 1 ? text.replace('Your cards leave', 'Your card leaves').replace('Your cards put', 'Your card puts') : text;
  const news = (it, f) => it.data.news.map((e, i) => f(i));
  /** The cards on the examples, one after the other; ends at the first cell that differs. */
  function playExamples(it, cards) {
    const steps = [];
    for (let i = 0; i < it.data.ex.length; i++) {
      for (let n = 1; n <= cards.length; n++) steps.push({ at: 'e' + (i + 1), show: exPic(it, i, cards, n, { step: true }), ok: true });
      const e = it.data.ex[i], got = W.run(cards, before(e)), want = after(e), d = W.differ(got, want);
      steps.push({ at: 'e' + (i + 1), show: exPic(it, i, cards, cards.length, d ? { mark: d } : { tick: true }), ok: !d });
      if (d) return { steps, at: 'e' + (i + 1), cell: d, say: one(verdict(W.at(got, d[0], d[1]), W.at(want, d[0], d[1])), cards) };
    }
    return { steps, at: null };
  }
  /** Everything at once: every picture goes back to its start, then card by card. */
  function playTogether(it, cards) {
    const steps = news(it, i => ({ at: newId(i), show: newPic(it, i, []), ok: true, t: 0 }));
    for (let n = 1; n <= cards.length; n++) {
      it.data.ex.forEach((e, i) => steps.push({ at: 'e' + (i + 1), show: exPic(it, i, cards, n, { step: true }), ok: true, t: n }));
      news(it, i => steps.push({ at: newId(i), show: newPic(it, i, cards.slice(0, n), true), ok: true, t: n }));
    }
    it.data.ex.forEach((e, i) => steps.push({ at: 'e' + (i + 1), show: exPic(it, i, cards, cards.length, { tick: true }), ok: true, t: 'end' }));
    return steps;
  }
  /** The examples together, then the new pictures together. all: at the end the whole order stands between before and after. */
  function playInTurn(it, cards, all) {
    const steps = news(it, i => ({ at: newId(i), show: newPic(it, i, []), ok: true, t: 0 }));
    for (let n = 1; n <= cards.length; n++) it.data.ex.forEach((e, i) => steps.push({ at: 'e' + (i + 1), show: exPic(it, i, cards, n, { step: true }), ok: true, t: n }));
    it.data.ex.forEach((e, i) => steps.push({ at: 'e' + (i + 1), show: exPic(it, i, cards, cards.length, all ? { all } : { tick: true }), ok: true, t: 'half' }));
    for (let n = 1; n <= cards.length; n++) news(it, i => steps.push({ at: newId(i), show: newPic(it, i, cards.slice(0, n), true), ok: true, t: 'n' + n }));
    return steps;
  }

  /* ---------- the tray ---------- */
  const blank = text => esc(text).replace('▢', '<i class="gr-blank"></i>');
  const cell = (id, card, label, o) => `<button class="card-btn gr-card${o && o.on ? ' on' : ''}" data-do="${id}"${o && o.off ? ' disabled' : ''}${o && o.on ? ' aria-expanded="true"' : ''}>${W.icon(card)}<span>${label}</span></button>`;
  const cells = (it, w) => {
    const full = w.cards.length >= it.data.max;
    if (w.open) { const [id, vals] = it.data.tray.find(t => t[0] === w.open); return [['c-' + id, cell('c-' + id, [id], blank(W.cards[id].tray), { on: true })]].concat(vals.map(v => ['v-' + v, cell('v-' + v, [id, v], esc(W.cards[id].val(v)))])); }
    return it.data.tray.map(([id]) => ['c-' + id, cell('c-' + id, [id], blank(W.cards[id].tray), { off: full })]);
  };

  const P = TR.place({
    id: 'order', name: 'Give the order', version: 1, ruleFits: true,
    how: 'Tap cards to place them, one after the other; tap a placed card to take it out. Run it plays your cards on the examples.',
    levels: ['One card', 'One card with a blank', 'Two cards', 'Two cards, look twice', 'Cards that look around', 'The whole order first'],
    ideas: [], script: {}, controls: () => null,

    start: () => ({ cards: [], open: null }),
    plate(it, w, box) {
      const L = layout(it, box), D = it.data, add = seen && seen.recipe === it.recipe && w.cards.length === seen.cards.length + 1 && TR.same(w.cards.slice(0, -1), seen.cards);
      seen = { recipe: it.recipe, cards: w.cards };
      return `<div class="gr gr-${L.kind}${D.deep ? ' gr-deep' : ''}" style="--c:${L.c}px;--n:${L.C}px"><div class="gr-exs">${D.ex.map((e, i) => `<div class="gr-ex" data-at="e${i + 1}">${exPic(it, i, [], 0)}</div>`).join('')}</div>` +
        `<div class="gr-news" style="grid-template-columns:repeat(${L.cols},auto)">${news(it, i => `<div class="gr-new" data-at="${newId(i)}">${newPic(it, i, D.deep && !w.shown ? [] : w.cards, add && !D.deep)}</div>`).join('')}</div></div>`;
    },
    tools(it, w, box) {
      const n = w.cards.length, flat = box.h < 192, count = {}, rows = flat ? 2 : box.h < 240 ? 3 : 4, one = Math.floor((box.h - 6 - 6 - 5 * (rows - 1)) / (rows + 1));
      const chips = w.cards.map((c, i) => { const k = c.join('.'), nth = count[k] = (count[k] || 0) + 1; return `<button class="gr-chip" data-do="cut-${i}" data-k="c-${k}-${nth}" aria-label="Take out: ${esc(W.name(c))}">${n < 4 ? W.icon(c) : ''}<span>${esc(n < 3 ? W.name(c) : W.short(c))}</span></button>`; }).join('');
      return `<div class="gr-tools${flat ? ' flat' : ''}" style="--row:${one}px;--rows:${rows};--cols:${Math.ceil(8 / rows)}"><div class="gr-row">${chips}${n < it.data.max ? `<span class="gr-next${n ? '' : ' first'}">${n ? '' : 'Your cards stand here'}</span>` : ''}</div><div class="gr-tray">${cells(it, w).map(c => c[1]).join('')}</div></div>`;
    },
    toolsHeight: (it, v) => v.wide ? (v.h < 350 ? 148 : 198) : v.h < 600 ? 247 : v.h < 700 ? 274 : 282,
    tap(it, w, id) {
      const [what, x] = [id.slice(0, id.indexOf('-')), id.slice(id.indexOf('-') + 1)], put = card => ({ cards: w.cards.concat([card]), open: null });
      if (what === 'cut' && w.cards[+x]) return { cards: w.cards.filter((c, i) => i !== +x), open: null };
      if (what === 'c') {
        if (w.open === x) return { cards: w.cards, open: null };
        const t = it.data.tray.find(c => c[0] === x);
        if (!t || w.cards.length >= it.data.max) return w;
        return t[1] ? { cards: w.cards, open: x } : put([x]);
      }
      if (what === 'v' && w.open && it.data.tray.find(c => c[0] === w.open)[1].includes(x)) return put([w.open, x]);
      return w;
    },
    main: (it, w) => ({ label: 'Run it', ready: w.cards.length > 0, final: true }),
    value: (it, w) => w.cards,
    fill: (it, a) => ({ cards: a, open: null }),
    judge: (it, a) => ({ right: a.length > 0 && fits(it, a) && TR.same(results(it, a), results(it, it.answer)) }),
    same: (it, a, b) => { const all = c => it.data.ex.map(e => W.text(W.run(c, before(e)))).concat(results(it, c)); return TR.same(all(a), all(b)); },
    keys: (it, w) => Object.fromEntries(cells(it, w).map((c, i) => [String(i + 1), c[0]])),
    run(it, a, w) {
      const work = { cards: a, open: null };
      if (this.judge(it, a).right) return { end: 'right', say: TR.same(a, it.answer) ? it.data.win : 'That does it too. Every picture comes out right.', steps: (it.data.deep ? playInTurn : playTogether)(it, a), work };
      const p = playExamples(it, a);
      return p.at ? { end: 'breaks', say: p.say, steps: p.steps, work } : { end: 'heavier', say: 'That fits too. A simpler rule gives something else.', steps: p.steps, work };
    },
    tell(it) { return { say: it.data.why, steps: playInTurn(it, it.answer, true), work: { cards: it.answer, open: null, shown: true } }; },
    refuted(it, a) { const p = playExamples(it, a); return p.at ? { at: p.at, cell: p.cell } : null; },
    why: it => it.data.why,
    words(it, w) {
      return it.data.ex.map((e, i) => `Example ${i + 1}, before. ${W.say(before(e))} After. ${W.say(after(e))}`).join(' ') + ' ' +
        news(it, i => `New picture${it.data.news.length > 1 ? ' ' + (i + 1) : ''}${!it.data.deep && w.cards.length ? ' after your cards' : ''}. ${W.say(W.run(it.data.deep ? [] : w.cards, before(it.data.news[i])))}`).join(' ') +
        (w.cards.length ? ' Your cards: ' + W.tell(w.cards) + '.' : ' No cards placed yet.');
    },
    thumb(it, box) {
      const e = it.data.news[0], a = before(e), b = W.run(it.answer, a), z = W.size(a), k = Math.min(56 / z.h, 62 / z.w);
      const at = (s, x) => `<g transform="translate(${x} ${(72 - z.h * k) / 2})">${W.draw(s, { w: z.w * k, h: z.h * k }, { id: 't' + x })}</g>`;
      return `<svg viewBox="0 0 160 72" width="${box.w}" height="${box.h}" role="img" aria-label="${esc(W.tell(it.answer))}">${at(a, 4 + (62 - z.w * k) / 2)}<path class="gr-to" d="M72 36H87M82 31 87.500 36 82 41"/>${at(b, 94 + (62 - z.w * k) / 2)}</svg>`;
    }
  });

  /* ---------- making a puzzle ---------- */
  /** All single cards a tray offers. */
  P.singles = tray => tray.flatMap(([id, vals]) => vals ? vals.map(v => [id, v]) : [[id]]);
  /** Every order of at most `most` cards that turns the first picture into its after. `f(cards)` is called for each; it may return false to stop. */
  P.search = function (tray, from, to, most, f) {
    const all = P.singles(tray); let go = true;
    const down = (s, cards, look) => { for (const c of all) { if (!go) return; const t = W.act(c, s), l = W.text(t), list = cards.concat([c]); if (l === look) continue; if (l === to && f(list) === false) { go = false; return; } if (list.length < most) down(t, list, l); } };
    down(from, [], W.text(from));
  };
})();
