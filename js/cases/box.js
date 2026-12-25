/* Claims about cards: the form of the everyday objections (js/cases/cases.js), but the claim is about figure cards on the table. Its own place, id and type `box`, beside `objection`.
   data: { claim, note?, table?, opts: [four], says: [what each option has to do with the claim], say, why, missed?, fine? }
     opts   { k: 'card', c } a card · { k: 'turn', up, back } a card with a figure on one side and a number on the other; up and back are ['f', shape] or ['n', number] · { k: 'pair', c: [a, b] } · { k: 'set', c: [a, b, …] } a small table, or a row
     table  { cards: [figure or null] }: a row of cards; null is the gap
     missed what is said after a wrong “None of these”; which one it was is still to be found      fine   the card had to be turned, but what is behind it is nothing against the claim
   answer: 0 … 3, the one that shows that the claim is wrong, or 'stand'. The ideas are in data/ideas/box.js, the words for figures in TR.boxWords. */
(function () {
  'use strict';
  const TR = globalThis.TR, W = TR.worlds.figures, C = TR.cases, f1 = x => String(Math.round(x * 10) / 10);
  if (!TR.type('box')) TR.registry.push({ id: 'box', place: 'box', world: 'figures', region: 'assume', kind: 22, role: 'critic', laws: ['if'], secs: [20, 36, 60], status: 'live' });

  /* ---------- words ---------- */
  const SHAPE = ['circle', 'square', 'triangle', 'diamond'], FILL = ['empty', 'striped', 'full'], SIZE = ['small', 'middle', 'big'], COME = ['', 'alone', 'in pairs', 'in threes'];
  const B = TR.boxWords = {
    ORD: ['first', 'second', 'third', 'fourth'],
    /** The figures a claim is about: [[feature, value], …] → "big striped circles", "full ones" */
    noun(ps) { const by = Object.fromEntries(ps); return [by[2] === undefined ? '' : SIZE[by[2]], by[1] === undefined ? '' : FILL[by[1]], by[0] === undefined ? 'ones' : SHAPE[by[0]] + 's'].filter(Boolean).join(' '); },
    one(ps) { return B.noun(ps).replace(/s$/, ''); },
    a: ps => { const s = B.one(ps); return (/^[aeio]/.test(s) ? 'an ' : 'a ') + s; },
    /** What a claim says about them, for many: "are full", "aren’t circles", "come in pairs". n: of so many of them; of 1 it is "is full", "isn’t a circle" */
    are: ([f, v], not, n) => n === 1 ? TR.boxWords.is([0, 0, 0, 1], [f, v], not, true) : f === 3 ? (not ? 'don’t come ' : 'come ') + COME[v] : (not ? 'aren’t ' : 'are ') + (f === 0 ? SHAPE[v] + 's' : f === 1 ? FILL[v] : SIZE[v]),
    /** The same about one card: "It is full", "They aren’t circles" */
    is(c, [f, v], not, bare) { const many = c[3] > 1, who = bare ? '' : many ? 'They ' : 'It '; return who + (f === 3 ? not ? `${many ? 'don’t' : 'doesn’t'} come ${COME[v]}` : `${many ? 'come' : 'comes'} ${COME[v]}` : `${many ? 'are' : 'is'}${not ? 'n’t' : ''} ` + (f === 0 ? many ? SHAPE[v] + 's' : 'a ' + SHAPE[v] : f === 1 ? FILL[v] : SIZE[v])); }
  };

  /* ---------- drawing ---------- */
  const paper = (x, y, w, h, cls) => `<rect class="box-p ${cls || ''}" x="${f1(x + 1)}" y="${f1(y + 1)}" width="${f1(w - 2)}" height="${f1(h - 2)}" rx="${f1(Math.min(9, w * 0.13))}"/>`;
  const at = (x, y, html) => `<g transform="translate(${f1(x)} ${f1(y)})">${html}</g>`;
  const face = (c, x, y, w, h, cls, most) => paper(x, y, w, h, cls) + at(x + w * 0.06, y + h * 0.06, W.marks(c, { w: w * 0.88, h: h * 0.88 }, { most: most || 3, max: 46 }));
  const side = (s, x, y, w, h, cls) => paper(x, y, w, h, 'two ' + (cls || '')) + (s[0] === 'f' ? at(x + w * 0.1, y + h * 0.1, W.marks([s[1], 0, 2, 1], { w: w * 0.8, h: h * 0.8 }, { most: 1, max: 42 })) : `<text class="box-n" x="${f1(x + w / 2)}" y="${f1(y + h / 2 + Math.min(w, h) * 0.2)}" font-size="${f1(Math.min(w, h) * 0.56)}" text-anchor="middle">${s[1]}</text>`) + `<path class="box-fold" d="M${f1(x + w - 14)} ${f1(y + h - 1.5)}L${f1(x + w - 1.500)} ${f1(y + h - 14)}"/>`;
  /** An option for a room of w × h. turned: the other side is up. */
  function inner(o, w, h, turned, most) {
    if (o.k === 'card') return face(o.c, 0, 0, w, h, 'solo', most);
    if (o.k === 'turn') { const cw = Math.min(w, h * 0.8); return side(turned ? o.back : o.up, (w - cw) / 2, 0, cw, h, turned ? 'back' : ''); }
    const n = o.c.length, gap = w > 240 ? 6 : 3, cw = Math.min((w - (n - 1) * gap) / n, h * (o.k === 'pair' ? 0.95 : 1.1)), x0 = (w - n * cw - (n - 1) * gap) / 2, ch = o.k === 'pair' ? h : Math.min(h, cw * 1.45);
    return o.c.map((c, i) => face(c, x0 + i * (cw + gap), (h - ch) / 2, cw, ch, 'in', most)).join('');
  }
  /** How many figures the fullest card of a puzzle shows: all its cards are drawn for as many, so that small and big stay comparable. */
  const figs = o => o.k === 'turn' ? 1 : o.k === 'card' ? o.c[3] : Math.max(...o.c.map(c => c[3])), fullest = d => Math.max(...d.opts.map(figs), ...(d.table ? d.table.cards.map(c => c ? c[3] : 1) : [1]));
  const pic = (o, w, h, turned, most) => `<svg class="box-o" width="${f1(w)}" height="${f1(h)}" viewBox="0 0 ${f1(w)} ${f1(h)}" aria-hidden="true">${inner(o, w, h, turned, most)}</svg>`;
  const sayOf = o => o.k === 'card' ? W.say(o.c) : o.k === 'turn' ? (o.up[0] === 'f' ? 'a ' + SHAPE[o.up[1]] : 'the number ' + o.up[1]) + ' on top, the other side can not be seen' : o.c.map(c => W.say(c)).join(', ');
  /** The row with its gap, or with the new card in it. */
  function table(d, w, add) {
    const list = d.table.cards, most = fullest(d), n = list.length, cw = Math.min(58, (w - (n - 1) * 5) / n), h = cw * 1.12, x0 = (w - n * cw - (n - 1) * 5) / 2; let out = '';
    list.forEach((c, i) => { const x = x0 + i * (cw + 5); out += c ? face(c, x, 0, cw, h, '', most) : add ? `<g class="box-new">${face(add.c, x, 0, cw, h, 'add', most)}</g>` : `<rect class="box-gap" x="${f1(x + 1.5)}" y="1.500" width="${f1(cw - 3)}" height="${f1(h - 3)}" rx="7"/><text class="box-q" x="${f1(x + cw / 2)}" y="${f1(h / 2 + 7)}" text-anchor="middle">?</text>`; });
    return `<svg class="box-t" width="${f1(w)}" height="${f1(h)}" viewBox="0 0 ${f1(w)} ${f1(h)}" aria-hidden="true">${out}</svg>`;
  }
  const whole = d => d.opts[0].k === 'set';
  /** For tables no small picture comes under the bubble: the table itself lights up, and the room goes to the tables. */
  const claim = (d, st, i) => { const o = d.opts[i]; return `<div class="vo box-vo ${st || ''}${whole(d) ? ' bare' : ''}">${C.voice(st === 'sinks' ? 'sunk' : st === 'stands' ? 'proud' : 'sure')}<div class="vo-b"><p>${TR.esc(d.claim)}</p></div>${i === undefined || whole(d) ? '' : `<div class="vo-f">${pic(o, o.k === 'pair' ? 76 : 40, 38, true, figs(o))}</div>`}</div>`; };
  const button = (d, w, i, bw, bh, turned) => `<button class="card-btn box-b" data-do="f${i}" aria-pressed="${w.pick === i}" aria-label="${TR.esc(sayOf(d.opts[i]))}"${w.tried.includes(i) ? ' disabled' : ''}>${pic(d.opts[i], bw - 14, bh - (whole(d) ? 7 : 12), turned, fullest(d))}</button>`;
  const four = d => d.opts[0].k === 'card' || d.opts[0].k === 'turn';
  let last = { w: 336, h: 150 };      // run() gets no box: the tools drawn just before tell the size of a button
  /* Four cards stand side by side, on a tall screen two by two and much bigger; four tables lie one below the other, only on a phone on its side two by two. */
  const size = (d, box) => { const w = Math.min(box.w, 460), n = four(d) ? box.h > 220 ? 2 : 4 : whole(d) && box.h > 180 ? 1 : 2, rows = 4 / n, gap = box.h < 150 || whole(d) && box.h < 250 ? 4 : 6; return { w, n, gap, bw: (w - 2 - (n - 1) * gap) / n, bh: (box.h - 6 - 44 - rows * gap) / rows }; };

  const P = TR.place({
    id: 'box', name: 'Sink the claim', version: 1,
    how: 'The Voice is always sure and sometimes right. Tap the card that shows that it is wrong, or “None of these”. A cut corner means that the card has another side.',
    levels: ['All, and at least', 'None, only, side by side', 'Most, and rules one way', 'Before, after, two cards', 'On average, and unless', 'Same, and at least once'], ideas: [], script: {},
    controls: () => ({ ask: 'Which card shows that this is wrong?', level: 1, data: { claim: 'All circles are full!', opts: [[1, 0, 2, 1], [0, 2, 0, 1], [0, 0, 2, 1], [2, 2, 2, 1]].map(c => ({ k: 'card', c })), says: ['It isn’t a circle. The claim is only about circles.', 'It is a circle, and it is full. That fits.', '', 'It isn’t a circle. The claim is only about circles.'], say: 'It is a circle, but it isn’t full.', why: 'The third card: it is a circle, but it isn’t full. One such card is enough.' }, answer: 2, guide: [{ say: 'The Voice is always sure, but not always right. One circle isn’t full: tap it.', at: 'f2' }, { say: 'Now tap Check.', at: 'main' }] }),
    start: () => ({ pick: null, tried: [] }),
    plate: (item, w, box) => { const d = item.data, W0 = Math.min(box.w, 460); return `<div class="box-w${box.h > 400 ? ' roomy' : box.h < 300 ? ' tight' : ''}" style="width:${W0}px">${d.note ? `<p class="box-note">${TR.esc(d.note)}</p>` : ''}${d.table ? `<div data-at="table">${table(d, W0)}</div>` : ''}<div data-at="claim">${claim(d)}</div></div>`; },
    tools(item, w, box) { const d = item.data, s = last = size(d, box); return `<div class="box-f" style="width:100%;max-width:${s.w}px;gap:${s.gap}px;grid-template-columns:repeat(${s.n},1fr);grid-auto-rows:${f1(s.bh)}px">${d.opts.map((_, i) => `<div data-at="f${i}">${button(d, w, i, s.bw, s.bh)}</div>`).join('')}</div><div class="box-s" style="width:100%;max-width:${s.w}px;margin-top:${s.gap}px" data-at="fs"><button class="card-btn box-none" data-do="fs" aria-pressed="${w.pick === 'stand'}"${w.tried.includes('stand') ? ' disabled' : ''}>None of these</button></div>`; },
    toolsHeight: (item, v) => { const k = item.data.opts[0].k; return v.wide ? 148 : k === 'set' ? v.h < 700 ? 242 : 300 : k === 'pair' ? v.h < 700 ? 172 : 232 : v.h < 600 ? 136 : v.h < 700 ? 152 : 248; },
    tap(item, w, id) { const x = id === 'fs' ? 'stand' : /^f[0-3]$/.test(id) ? +id[1] : null; return x === null || x === w.pick || w.tried.includes(x) ? w : { pick: x, tried: w.tried }; },
    main: (item, w) => ({ label: 'Check', ready: w.pick !== null, final: true, why: 'Tap a card first, or “None of these”.' }),
    value: (item, w) => w.pick, fill: (item, a) => ({ pick: a, tried: [] }), judge: (item, a) => ({ right: a === item.answer }),
    keys: () => ({ 1: 'f0', 2: 'f1', 3: 'f2', 4: 'f3', 5: 'fs' }),
    run(item, a, w) {
      const d = item.data, right = a === item.answer, bad = item.answer, out = [], turn = d.opts[0].k === 'turn', joins = !!d.table, W0 = last.w, my = { pick: a, tried: w && w.tried || [] };
      const show = (i, ok) => { if (turn) out.push({ at: 'f' + i, show: button(d, my, i, last.bw, last.bh, true), ok: true }); if (joins) out.push({ at: 'table', show: table(d, W0, d.opts[i]), ok: true }); if (whole(d) && a === 'stand') out.push({ at: 'f' + i, show: null, ok: true }); out.push({ at: 'claim', show: claim(d, i === bad && !d.fine ? 'sinks' : 'bounce', i), ok }); };
      if (a === 'stand' && right) { for (const i of [0, 1, 2, 3]) show(i, true); out.push({ at: 'claim', show: claim(d, 'stands'), ok: true }); }
      else if (a === 'stand') { for (const i of [0, 1, 2, 3]) out.push({ at: 'f' + i, show: null, ok: true }); out.push({ at: 'claim', show: claim(d, d.fine ? '' : 'sinks'), ok: false }); }      // one of the four it is, but which one is still to be found
      else { out.push({ at: 'f' + a, show: null, ok: true }); show(a, right); if (right) out.push({ at: 'claim', show: d.fine ? claim(d, 'stands') : null, ok: true }); }
      return { end: right ? 'right' : 'breaks', say: right ? d.say : a === 'stand' ? d.missed || 'One of these cards does show it.' : d.says[a], steps: out, work: { pick: a, tried: my.tried.concat(right ? [] : [a]) } };
    },
    tell(item) {
      const d = item.data, a = item.answer, s = [];
      for (const i of a === 'stand' ? [0, 1, 2, 3] : [a]) { if (d.table) s.push({ at: 'table', show: table(d, last.w, d.opts[i]), ok: true }); if (whole(d)) s.push({ at: 'f' + i, show: null, ok: true }); s.push({ at: 'claim', show: claim(d, a === 'stand' ? 'bounce' : 'comes', i), ok: true }); }
      s.push({ at: 'claim', show: a === 'stand' ? claim(d, 'stands') : claim(d, d.fine ? 'bounce' : 'sinks', a), ok: true }); return { say: (a === 'stand' ? 'None of these. ' : '') + d.why, steps: s, work: { pick: a, tried: [] } };
    },
    refuted: (item, a) => a === item.answer ? null : a === 'stand' ? { at: 'f' + item.answer } : { at: 'claim' },
    why: item => item.data.why,
    words: (item, w) => { const d = item.data; return `${d.note ? d.note + ' ' : ''}${d.table ? 'On the table: ' + d.table.cards.map(c => c ? W.say(c) : 'a gap').join(', ') + '. ' : ''}The Voice says: ${d.claim} To tap: ${d.opts.map((o, i) => `${i + 1}. ${sayOf(o)}`).join('. ')}. Or none of these.${w.pick === null ? '' : ' You chose ' + (w.pick === 'stand' ? 'none of these.' : 'number ' + (w.pick + 1) + '.')}`; },
    thumb(item, b) {
      const d = item.data, a = item.answer, most = fullest(d), one = (o, x, y, w, h, on) => at(x, y, inner(o, w, h, false, most)) + (on ? `<rect class="box-hit" x="${f1(x - 2)}" y="${f1(y - 2)}" width="${f1(w + 4)}" height="${f1(h + 4)}" rx="7"/>` : '');
      return `<svg viewBox="0 0 160 72" width="${b.w}" height="${b.h}">${four(d) ? d.opts.map((o, i) => one(o, 6 + i * 38, 17, 34, 38, i === a)).join('') : a === 'stand' ? d.opts.map((o, i) => one(o, 6 + (i % 2) * 76, 6 + (i >> 1) * 32, 70, 27)).join('') : one(d.opts[a], 16, 12, 128, 48, true)}</svg>`;
    }
  });
  /** Shuffles the four options. Used by the ideas to build, never by the screen. */
  P.put = function (r, list, hit) {      // list: [option, sentence][], hit: index of the one that sinks it or -1 → shuffled options and the answer
    const order = r.shuffle(list.map((_, i) => i)); return { opts: order.map(i => list[i][0]), says: order.map(i => i === hit ? '' : list[i][1]), answer: hit < 0 ? 'stand' : order.indexOf(hit), at: i => order.indexOf(i) };
  };
})();
