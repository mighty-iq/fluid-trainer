/* Guess my rule. A gate lets some cards in and keeps others out. The player builds cards with the figure keys and sends them; then four rules in plain words.
   Up to height 3 there is no way back from the rules to the gate; from height 4 on there is, as long as cards are left.
   A card is one entry of the world Figures: [shape, fill, size, count].

   data: { given: cards that were sent before the player came, list: four rules, k: which of them is the gate's, tests: how many cards the player may send, good: tests that leave only the right rule,
           narrow: the rule that the cards at the start suggest (its number in the list), mem: true if the gate remembers what it saw, win, tip, why }
   All four rules fit the cards at the start, and each of them is the gate's rule equally often: nothing but tests can tell them apart.
           open: from height 4 on the four rules can be looked at while cards are left, and the player can go back to the gate
   answer: the number of a rule in the list, 0 to 3
   work:   { p: the card on the keys, sent: [cards], mode: 'test' | 'ask', pick: null | 0..3, more: extra tests after a miss, plus: [numbers of the sent cards that the app sent], miss: the wrong rule that was chosen last (in the state told), out: [rules that were tried], fresh, fixed } */
(function () {
  'use strict';
  const TR = globalThis.TR, W = TR.worlds.figures, Y = W.yes, cap = W.cap, same = TR.same;

  /* ---------- the gate's rules ----------
     ['cross', op, b, B, f, A, g, C]  inside a common look (b = B, or b = -1: everywhere) two looks A and C are crossed; op says which of the four mixtures go in
     ['count', b, B, lo, hi]          so many of them
     ['group', b, B, s, n]            n figures of shape s · s null: of any shape · n null: any number of shape s
     ['corner', b, B]                 as many figures as corners
     ['yes', …]                       a rule of the world Figures
     ['least', k, [[f, v] × 3]]       at least k of three looks are right, whichever they are (k 3: all of them)
     ['even', b, B] · ['odd', b, B]   an even or an odd number of them
     ['skip', b, B, n]                any number of them but n
     ['any']                          every card
     ['mem', want, when, looks]       compared with the card sent before (when 'last') or with all cards sent before ('ever'), in or not: want 0: never alike in these looks, 1: always alike
     ['on', n, looks]                 cards with these looks stay out: 1 always, 2 on every second card, 3 on every third */
  const CROSS = { and: [1, 0, 0, 0], a: [1, 1, 0, 0], c: [1, 0, 1, 0], or: [1, 1, 1, 0], all: [1, 1, 1, 1], iff: [1, 0, 0, 1], must: [1, 0, 1, 1], turn: [1, 1, 0, 1], anot: [0, 1, 0, 0], xor: [0, 1, 1, 0], nand: [0, 1, 1, 1], nor: [0, 0, 0, 1], nota: [0, 0, 1, 1], notc: [0, 1, 0, 1] };
  const G = { CROSS }, inBase = (b, B, a) => b < 0 || a[b] === B, alike = (a, b, l) => l.every(f => a[f] === b[f]);
  /** Does this card go in? before: the cards that were sent earlier, in or not. */
  G.fits = function (r, a, before) {
    switch (r[0]) {
      case 'cross': return inBase(r[2], r[3], a) && !!CROSS[r[1]][a[r[4]] === r[5] ? (a[r[6]] === r[7] ? 0 : 1) : a[r[6]] === r[7] ? 2 : 3];
      case 'count': return inBase(r[1], r[2], a) && a[3] >= r[3] && a[3] <= r[4];
      case 'group': return inBase(r[1], r[2], a) && (r[3] === null || a[0] === r[3]) && (r[4] === null || a[3] === r[4]);
      case 'corner': return inBase(r[1], r[2], a) && a[3] === W.corners[a[0]];
      case 'yes': return Y.fits(r.slice(1), a);
      case 'least': return r[2].filter(([f, v]) => a[f] === v).length >= r[1];
      case 'even': return inBase(r[1], r[2], a) && a[3] % 2 === 0;
      case 'odd': return inBase(r[1], r[2], a) && a[3] % 2 === 1;
      case 'skip': return inBase(r[1], r[2], a) && a[3] !== r[3];
      case 'any': return true;
      case 'on': return ((before || []).length + 1) % r[1] !== 0 || !r[2].every(([f, v]) => a[f] === v);
      default: { const l = before || []; if (!l.length) return true; const hit = r[2] === 'last' ? alike(a, l[l.length - 1], r[3]) : l.some(b => alike(a, b, r[3])); return r[1] ? hit : !hit; }
    }
  };
  /** What the gate does with these cards, one after the other. */
  G.play = (r, cards) => cards.map((a, i) => G.fits(r, a, cards.slice(0, i)));
  /** A crowd of figures by their looks: big full circles, small ones. */
  const crowd = l => { const by = {}; for (const [f, v] of l) if (f >= 0) by[f] = v; return [by[2] === undefined ? '' : W.word(2, by[2]), by[1] === undefined ? '' : W.word(1, by[1]), by[0] === undefined ? 'ones' : W.word(0, by[0]) + 's'].filter(Boolean).join(' '); };
  const are = (f, v) => f === 0 ? W.word(0, v) + 's' : W.word(f, v), CARD = [0, 1, 2, 3], LOOK = W.table.thing;
  const many = (lo, hi) => lo === hi ? ['', 'single', 'two', 'three', 'four'][lo] : lo === 1 ? ['', '', 'one or two', 'up to three', 'any number of'][hi] : hi === 4 ? (lo === 3 ? 'three or four' : 'two or more') : `${W.num[lo]} or ${W.num[hi]}`;
  G.tell = function (r) {
    const go = s => cap(s) + ' go in.';
    switch (r[0]) {
      case 'cross': { const [, op, b, B, f, A, g, C] = r, base = [b, B], all = cap(b < 0 ? 'cards' : crowd([base])), a = crowd([[f, A]]), c = crowd([[g, C]]), ac = crowd([[f, A], [g, C]]), if2 = f === 0 ? `${are(f, A)} or ${are(g, C)}` : `${are(g, C)} or ${are(f, A)}`;
        return { and: go(crowd([base, [f, A], [g, C]])), a: go(crowd([base, [f, A]])), c: go(crowd([base, [g, C]])), or: b < 0 ? `${cap(a)} go in, and so do ${c}.` : `${all} go in if they are ${if2}.`, all: `${all} go in.`,
          iff: `${cap(crowd([base, [f, A], [g, C]]))} go in, and ${crowd([base])} that are neither ${f === 0 ? `${are(g, C)} nor ${are(f, A)}` : `${are(f, A)} nor ${are(g, C)}`}.`, must: `${all} go in, but ${a} only if ${are(g, C)}.`, turn: `${all} go in, but ${c} only if ${are(f, A)}.`, anot: `${cap(crowd([base, [f, A]]))} go in, but no ${c}.`,
          xor: `${all} go in if they are ${if2}, never both.`, nand: `${all} go in, but no ${ac}.`, nor: `${all} go in, but no ${a} and no ${c}.`, nota: `${all} go in, but no ${a}.`, notc: `${all} go in, but no ${c}.` }[op]; }
      case 'count': return `${cap(many(r[3], r[4]))} ${crowd([[r[1], r[2]]])} ${r[3] === 1 && r[4] === 4 ? 'goes' : 'go'} in.`;
      case 'group': { const n = r[4] === null ? 'any number of' : W.num[r[4]], who = crowd(r[3] === null ? [[r[1], r[2]]] : [[r[1], r[2]], [0, r[3]]]); return r[3] === null ? `${cap(n)} ${who} go in, whatever the shape.` : `${cap(n)} ${who} ${r[4] === null ? 'goes' : 'go'} in.`; }
      case 'corner': return `${cap(crowd([[r[1], r[2]]]))} go in if there are as many as the shape has corners.`;
      case 'yes': return Y.tell(r.slice(1));
      case 'least': return `${r[1] > 2 ? 'All three' : `At least ${W.num[r[1]]} of three`} must be right: ${r[2].map(([f, v]) => f === 3 ? `${W.num[v]} figure${v > 1 ? 's' : ''}` : W.word(f, v)).join(', ')}.`;
      case 'even': case 'odd': return `An ${r[0]} number of ${crowd([[r[1], r[2]]])} goes in.`;
      case 'skip': return `Any number of ${crowd([[r[1], r[2]]])} goes in, but not ${W.num[r[3]]}.`;
      case 'any': return 'All cards go in.';
      case 'on': { const c = crowd(r[2]); return r[1] === 1 ? `${cap(c)} never go in.` : `On every ${['second', 'third'][r[1] - 2]} card, ${c} stay out.`; }
      default: { const all = r[3].length === 4, l = r[3].map(f => LOOK[f]), what = l.length > 1 ? `${l.slice(0, -1).join(', ')} and ${l[l.length - 1]}` : l[0]; return r[1] ? `It needs the same ${what} as the card sent before.` : r[2] === 'ever' ? all ? 'Each card goes in only once.' : `Cards with the same ${what} go in only once.` : `Never the same ${all ? 'card' : what} as the card sent before.`; }
    }
  };
  /** The rules of a list that are true of these cards. told: what the gate did with each. */
  G.live = (list, cards, told) => list.map((_, i) => i).filter(i => G.play(list[i], cards).every((y, j) => y === told[j]));
  const D = it => it.data, seqOf = (it, w) => D(it).given.concat(w ? w.sent : []), rule = it => D(it).list[D(it).k], told = (it, w) => G.play(rule(it), seqOf(it, w)), left = (it, w) => D(it).tests + (w.more || 0) - w.sent.length;
  const done = (it, w, a) => !D(it).mem && seqOf(it, w).some(b => same(a, b));      // it was sent already, and this gate doesn't remember
  /* The cards that the app sends are small or big. On the tape nobody can tell a medium one from a big one, so it comes only where nothing else will do. */
  const CLEAR = W.all.filter(a => a[2] !== 1), BETWEEN = W.all.filter(a => a[2] === 1);
  /** One more card with which rule i and the gate do different things: the one that is most like the cards at the start. */
  G.apart = function (it, i, cards) {
    const d = D(it), mine = d.list[i], real = rule(it), near = a => cards.reduce((m, b) => Math.max(m, CARD.filter(f => a[f] === b[f]).length), 0), one = all => { let best = null, top = -1; for (const a of all) if ((d.mem || !cards.some(b => same(a, b))) && G.fits(mine, a, cards) !== G.fits(real, a, cards)) { const n = near(a) - a[3] * 0.01; if (n > top) { top = n; best = a; } } return best; };
    return one(CLEAR) || one(BETWEEN);
  };
  /** The way to such a card where none does it at once: { pass: cards that go in with both rules, card }. Null only if nothing tells the two apart. */
  G.way = function (it, i, cards) {
    const d = D(it), mine = d.list[i], real = rule(it), pass = [], both = (a, l) => G.fits(mine, a, l) && G.fits(real, a, l); let card = G.apart(it, i, cards); if (card) return { pass, card };
    for (let n = 0; n < 4 && both(d.given[0], cards.concat(pass)); n++) { pass.push(d.given[0]); if ((card = G.apart(it, i, cards.concat(pass)))) return { pass, card }; }      // a gate that counts: plain cards until the turn comes that tells
    for (const a of CLEAR) if (both(a, cards) && (card = G.apart(it, i, cards.concat([a])))) return { pass: [a], card };      // a gate that remembers, and always the same card so far: another one in between, then the old one again
    return null;
  };
  /** Tests after which only the gate's rule is left, as few as possible, the plain ones first. */
  G.good = function (d, from) {
    const l = greedy(d, from); if (d.mem || !l || l.length < 3) return l;
    // the greedy way took three: is there a card that halves the rules, so that a second one settles it?
    const start = from || d.given, real = d.list[d.k], open = G.live(d.list, start, G.play(real, start)), says = a => open.filter(i => G.fits(d.list[i], a, []) === G.fits(real, a, []));
    for (const all of [CLEAR, W.all]) for (const a of all) if (!start.some(c => same(a, c)) && says(a).length === 2) { const [i, j] = says(a), b = all.find(b => !start.concat([a]).some(c => same(b, c)) && G.fits(d.list[i], b, []) !== G.fits(d.list[j], b, [])); if (b) return [a, b]; }
    return l;
  };
  const greedy = function (d, from) {
    const real = d.list[d.k], cards = (from || d.given).slice(), res = [];
    for (let n = 0; n < 6; n++) {
      const l = G.live(d.list, cards, G.play(real, cards)); if (l.length < 2) return res; let best = null, top = -1;
      for (const all of [CLEAR, BETWEEN]) { if (best) break; for (const a of all) { if (!d.mem && cards.some(b => same(a, b))) continue; const y = G.fits(real, a, cards), gone = l.filter(i => G.fits(d.list[i], a, cards) !== y).length, near = Math.max(...cards.map(b => CARD.filter(f => a[f] === b[f]).length)), s = gone * 10 + near - a[3] * 0.01; if (gone && s > top) { top = s; best = a; } } }
      if (!best && !d.mem) return null; if (!best) best = d.given[0]; res.push(best); cards.push(best);      // a gate that counts: this turn tells nothing, so a plain card passes it
    }
    return null;
  };

  /* ---------- how good was a test? ----------
     A test is worth as much as it splits the rules that are still possible, against the best card there was. */
  let book = null; const PRIOR = { is: 1, not: 0.5, and: 0.5, nand: 0.1, or: 0.15, corners: 0.4, must: 0.07, xor: 0.05 }, no = (a) => a[0] * 36 + a[1] * 12 + a[2] * 4 + a[3] - 1;
  function library() {
    if (book) return book; const L = [], put = (m, fn) => L.push({ m, says: W.all.map(fn) }), V = [[0, 1, 2, 3], [0, 1, 2], [0, 1, 2]], spans = [[1, 2], [1, 3], [2, 3], [2, 4], [3, 4]];
    for (const r of Y.list()) put(PRIOR[r[0]], a => Y.fits(r, a)); for (const [x, y] of spans) put(0.35, a => a[3] >= x && a[3] <= y);
    V.forEach((vs, b) => vs.forEach(B => { for (const [x, y] of spans) put(0.12, a => a[b] === B && a[3] >= x && a[3] <= y); put(0.05, a => a[b] === B && a[3] === W.corners[a[0]]); for (const r of Y.list()) if (r[0] !== 'is' && r[0] !== 'corners' && r[1] !== b && r[3] !== b) put(PRIOR[r[0]] * 0.3, a => a[b] === B && Y.fits(r, a)); }));
    return book = L;
  }
  /** Where the four rules can be looked at (data.open), a card is worth what it splits of those four, each of them as likely as the others. Before that nobody knows them: then the library stands for what one might think of. */
  function worth(it, w) {
    const d = D(it), res = [], cards = d.given.slice(), y = told(it, w), split = (m, all) => all ? 2 * m / all * (1 - m / all) : 0, says = d.open ? (q, c) => G.fits(q, c, cards) : (q, c) => q.says[no(c)], mass = q => d.open ? 1 : q.m; let alive = d.open ? d.list : library().filter(q => d.given.every((a, i) => q.says[no(a)] === y[i]));
    w.sent.forEach((a, i) => {
      const all = alive.reduce((s, q) => s + mass(q), 0), of = c => split(alive.reduce((s, q) => s + (says(q, c) ? mass(q) : 0), 0), all), best = Math.max(...W.all.map(of)); if (!(w.plus || []).includes(i)) res.push(best > 0 ? Math.round(100 * of(a) / best) / 100 : d.open && alive.length > 1 ? 1 : 0);      // a gate that counts: on some turns no card tells anything, so none was better
      const real = y[d.given.length + i]; alive = alive.filter(q => says(q, a) === real); cards.push(a);
    });
    return res;
  }

  /* ---------- drawing ---------- */
  let last = { w: 336, h: 240 };
  const EYES = {
    wait: '<circle class="guess-white" cx="58" cy="17" r="8"/><circle class="guess-white" cx="92" cy="17" r="8"/><circle class="guess-pupil" cx="54.500" cy="19" r="3.600"/><circle class="guess-pupil" cx="88.500" cy="19" r="3.600"/>',
    yes: '<path d="M50 19q8-10 16 0M84 19q8-10 16 0"/>',
    no: '<path class="guess-white" d="M49 16h18a9 8 0 0 1-18 0zM83 16h18a9 8 0 0 1-18 0z"/><circle class="guess-pupil" cx="55" cy="19" r="3.200"/><circle class="guess-pupil" cx="89" cy="19" r="3.200"/>'
  };
  const LEAF = x => `<rect class="guess-door" x="${x}" y="30" width="47" height="92" rx="2"/><path class="guess-plank" d="M${x + 16} 31v90M${x + 31} 31v90M${x + 2} 50h43M${x + 2} 102h43"/>`;
  /** The gate. It opens for a card that goes in and stays shut otherwise. */
  const gate = (mood, h) => `<svg class="guess-gate" width="${Math.round(h * 150 / 130)}" height="${Math.round(h)}" viewBox="0 0 150 130" aria-hidden="true"><path class="guess-fence" d="M0 58h14M0 96h14M136 58h14M136 96h14"/>${mood === 'yes' ? '<rect class="guess-light" x="27" y="30" width="96" height="93"/><path class="guess-door" d="M27 30l15 9v88l-15-5zM123 30l-15 9v88l15-5z"/>' : LEAF(27) + LEAF(76) + '<path class="guess-lock" d="M66 72h18"/>'}<rect class="guess-post" x="14" y="28" width="13" height="96" rx="2"/><rect class="guess-post" x="123" y="28" width="13" height="96" rx="2"/><rect class="guess-beam" x="7" y="3" width="136" height="27" rx="9"/><g class="guess-eyes">${EYES[mood]}</g></svg>`;
  const tag = y => `<b class="guess-tag guess-${y ? 'in' : 'out'}">${y ? 'in' : 'out'}</b>`, TICK = '<svg class="guess-tick" viewBox="0 0 24 24"><path d="m5 13 5 5L19 7"/></svg>';
  /** One place on the tape. says: what a rule says about it: undefined, or true / false. */
  const cell = (a, y, g, says) => `<span class="guess-pic">${W.draw(a, { w: g.cw - 6, h: g.ch - 4 }, { most: 4, max: 40 })}</span>${tag(y)}<i class="guess-says">${says === undefined ? '' : says === y ? TICK : `<em>${says ? 'in' : 'out'}</em>`}</i>`;
  function geometry(it, w, box) {
    const n = D(it).given.length + w.sent.length + Math.max(1, left(it, w)), big = box.h > 430, rows = big ? n > 5 ? 2 : 1 : box.w / n < 39 ? 2 : 1, per = Math.ceil(n / rows), W0 = Math.min(box.w, 480), cw = Math.floor(Math.min(big ? 68 : 56, (W0 - 4) / per)), ch = Math.round(TR.clamp(Math.min(cw, (box.h * (rows > 1 ? 0.5 : 0.34)) / rows - 28), 32, big ? 58 : 52));
    const tape = rows * (ch + 35) + 6, gh = Math.round(TR.clamp(box.h - tape - 40, 60, 220)); return { rows, per, cw, ch, W0, gh, card: Math.round(TR.clamp(gh * 0.62, 56, 104)) };
  }
  /** v: { mood, card, inside, cap, cls } */
  function scene(it, w, box, v) {
    const d = D(it), g = geometry(it, w, box), seq = seqOf(it, w), y = told(it, w), n = d.given.length, blanks = Math.max(1, left(it, w)), wide = Math.min(g.W0, 400);
    const cells = seq.map((a, i) => `<div class="guess-cell${i < n ? '' : ' guess-own'}${w.plus && w.plus.includes(i - n) ? ' guess-plus' : ''}${v.wrong === i ? ' guess-wrong' : ''}${w.fresh && i === seq.length - 1 ? ' guess-print' : ''}" data-at="t${i}" style="width:${g.cw}px;--ch:${g.ch}px">${cell(a, y[i], g, v.says ? v.says[i] : undefined)}</div>`).concat(Array.from({ length: blanks }, (_, i) => `<div class="guess-cell guess-blank${left(it, w) > i && w.mode === 'test' ? '' : ' guess-dim'}" ${i ? '' : 'data-at="more"'} style="width:${g.cw}px;--ch:${g.ch}px"></div>`));
    return `<div class="guess-board" style="width:${g.W0}px"><div class="guess-scene" data-at="gate" style="width:${wide}px;height:${g.gh}px">${front(v, g)}</div><p class="guess-cap${v.cls ? ' guess-' + v.cls : ''}" data-at="cap"><span>${v.cap}</span></p><div class="guess-tape${d.mem ? ' guess-order' : ''}" style="grid-template-columns:repeat(${g.per},${g.cw}px)">${cells.join('')}</div></div>`;
  }
  /** The gate and the card. The card stands on the left, or in the open gate. */
  function front(v, g) {
    const wide = Math.min(g.W0, 400), gw = Math.round(g.gh * 150 / 130), c = Math.round(g.card * (v.inside ? 0.72 : 1)), gx = Math.round(v.card ? wide - gw - (wide - gw - g.card) * 0.22 : (wide - gw) / 2), x = v.inside ? gx + (gw - c) / 2 : (wide - gw - c) * 0.3, y = g.gh - c - (v.inside ? 8 : 5);
    return `<div class="guess-ground" style="top:${g.gh - 6}px"></div><div class="guess-stand" data-k="gate" style="left:${gx}px">${gate(v.mood, g.gh)}</div>${v.card ? `<div class="guess-card${v.inside ? ' guess-inside' : ''}${v.mood === 'no' ? ' guess-back' : ''}" data-k="card" style="left:${Math.round(x)}px;top:${Math.round(y)}px;width:${c}px;height:${c}px">${W.draw(v.card, { w: c - 10, h: c - 10 }, { most: 4, max: 46 })}</div>` : ''}`;
  }
  /** The same alone, for the run. */
  const moment = (it, w, v) => front(v, geometry(it, w, last));
  const quote = r => `“${G.tell(r)}”`;

  /** From the rules back to the gate: from height 4 on while cards are left, and everywhere after a miss. */
  const again = (it, w) => left(it, w) > 0 && !!(w.out || D(it).open);
  /** After two misses: the card with which the rule that was chosen last is wrong. */
  function failed(it, w) {
    if (w.miss === undefined || w.miss === D(it).k) return null; const y = told(it, w), at = G.play(D(it).list[w.miss], seqOf(it, w)).findIndex((s, i) => s !== y[i]);
    return at < 0 ? null : { at, cap: `The chosen rule ${y[at] ? 'keeps the marked card out' : 'lets the marked card in'}.` };
  }
  let round = { id: null, work: null };                                  // the player's last cards, for the explanation after two misses
  function plate(it, w, box) {
    last = box; const d = D(it), l = left(it, w), y = told(it, w);
    if (w.done || w.told) { const f = w.told ? failed(it, w) : null; return scene(it, w, box, { mood: 'yes', card: null, cap: f ? f.cap : d.win, cls: 'real', wrong: f ? f.at : -1, says: G.play(rule(it), seqOf(it, w)) }); }
    if (w.mode === 'ask') return scene(it, w, box, { mood: 'wait', card: null, cap: again(it, w) ? `<button class="guess-again" data-do="back">${w.out || l < 2 ? 'Send one more card' : `Send a card (${l} left)`}</button>` : w.out && w.out.length ? 'One of the others.' : 'No cards left.' });
    const seen = w.fresh ? y[y.length - 1] : null;
    return scene(it, w, box, { mood: seen === null ? 'wait' : seen ? 'yes' : 'no', card: w.p, inside: seen === true, cap: l < 1 ? 'No cards left. Tap Answer.' : `You can send <b>${l}</b>${w.sent.length ? ' more' : ''} ${l === 1 ? 'card' : 'cards'}.` });
  }

  /* ---------- the lower part ---------- */
  const keysOf = () => TR.places.missing;
  function tools(it, w) {
    const d = D(it);
    if (w.mode === 'ask') return `<div class="guess-list">${d.list.map((r, i) => `<button class="card-btn guess-rule${G.tell(r).length > 60 ? ' guess-xl' : G.tell(r).length > 40 ? ' guess-long' : ''}${w.out && w.out.includes(i) ? ' guess-was' : ''}" data-do="r${i}" aria-pressed="${w.pick === i}">${G.tell(r)}</button>`).join('')}</div>`;
    const l = left(it, w), twice = done(it, w, w.p);
    return `<div class="guess-build">${keysOf().tools(null, { p: w.p })}<div class="guess-foot"><span class="guess-hint">${l < 1 ? '' : d.mem ? 'You can repeat a card.' : !twice ? '' : w.fresh || !w.sent.length ? 'Change the card, then send it.' : 'This card was there already.'}</span><button class="key guess-send" data-do="send"${l < 1 || twice ? ' disabled' : ''}>Send</button></div></div>`;
  }

  const put = (w, o) => { const n = Object.assign({}, w, o); for (const k of ['fresh', 'fixed']) if (!(k in o)) delete n[k]; return n; };
  /** What lies there at the start is what the gate saw first: “every second one” is counted from there. */
  const mems = it => `This gate remembers. The ${D(it).given.length > 1 ? 'cards' : 'card'} here ${D(it).given.length > 1 ? 'count' : 'counts'} as sent.`;
  const P = TR.place({
    id: 'guess', name: 'Guess my rule', version: 1, ruleFits: true, G, left, seqOf, told, done, library,
    how: 'The gate has a rule. Build a card with the keys, send it, and see whether it goes in. “Answer” shows four rules. Choose the one that says exactly what goes in. From height 4 on you can look at them at any time and go back to send the cards that are left.',
    /** The question changes: testing first, then choosing. */
    ask: (it, w) => w.mode === 'ask' ? 'Which one says exactly what goes in?' : D(it).open && !w.sent.length ? `${D(it).mem ? mems(it) : 'What is its rule?'} ${D(it).mem ? 'Answer shows four rules.' : 'Tap Answer to see four rules, then come back.'}` : D(it).mem ? it.ask.replace('This gate remembers.', mems(it)) : it.ask,
    levels: ['One look counts', 'What keeps them out', 'Each look alone', 'How far does it go?', 'Nobody tried that yet', 'It remembers'],
    ideas: [], script: {}, controls: () => null,

    start: it => ({ p: D(it).given.find((a, i) => told(it, { sent: [] })[i]).slice(), sent: [], mode: 'test', pick: null }),
    plate, tools,
    toolsHeight: (it, v) => v.wide ? 148 : 158,
    tap(it, w, id) {
      const d = D(it), m = /^r(\d)$/.exec(id); if (w.done || w.told) return w;
      if (w.mode === 'ask') {
        if (id === 'back') return again(it, w) ? put(w, { mode: 'test' }) : w;
        if (!m || +m[1] >= d.list.length || w.pick === +m[1]) return w; return put(w, { pick: +m[1] });
      }
      if (id === 'main') return put(w, D(it).open ? { mode: 'ask' } : { mode: 'ask', fixed: true });
      if (id === 'send') { if (left(it, w) < 1 || done(it, w, w.p)) return w; return put(w, { sent: w.sent.concat([w.p.slice()]), fresh: true, fixed: true, mode: w.out ? 'ask' : 'test' }); }
      const q = keysOf().tap(null, { p: w.p }, id); return q.p === w.p || same(q.p, w.p) ? w : put(w, { p: q.p });
    },
    main(it, w) {
      if (w.mode === 'test') return { label: 'Answer', ready: w.sent.length > 0 || !!D(it).open, final: false, why: 'Send a card first.' };
      return { label: 'Check', ready: w.pick !== null, final: true, why: 'Choose a rule first.' };
    },
    value: (it, w) => w.pick,
    fill: (it, a) => ({ p: P.start(it).p, sent: D(it).good.map(c => c.slice()), mode: 'ask', pick: a }),
    judge: (it, a) => ({ right: a === D(it).k }),
    keys(it, w) {
      if (w.mode === 'ask') return { 1: 'r0', 2: 'r1', 3: 'r2', 4: 'r3', t: 'back' };
      const k = keysOf().keys(null, { p: w.p }); k['='] = k['+']; k['+'] = 'send'; return k;
    },

    run(it, a, w) {
      round = { id: it.recipe, work: w };
      const d = D(it), cards = seqOf(it, w), y = told(it, w), mine = d.list[a], says = G.play(mine, cards), g = geometry(it, w, last), steps = [], own = quote(mine), at = (i, ok) => ({ at: 't' + i, show: cell(cards[i], y[i], g, says[i]), ok, t: 'c' + i });
      steps.push({ at: 'cap', show: `<span class="guess-mine">${own}</span>`, ok: true, t: 'cap' });
      const stop = says.findIndex((s, i) => s !== y[i]);
      if (a === d.k) {
        cards.forEach((_, i) => steps.push(at(i, true))); const others = G.live(d.list, cards, y).length - 1;
        steps.push({ at: 'gate', show: moment(it, w, { mood: 'yes', card: null }), ok: true, t: 'end' }, { at: 'cap', show: `<span class="guess-real">${d.win}</span>`, ok: true, t: 'end' });
        return { end: 'right', say: others ? `That’s the rule. But ${W.nums(others)} ${others === 1 ? 'other fits' : 'others fit'} your cards, too.` : w.sent.length ? 'That’s the rule, and your cards leave no other.' : 'That’s the rule.', steps, work: put(w, { done: true }) };
      }
      const next = sent => round.work = put(w, { mode: 'ask', pick: a, out: (w.out || []).concat([a]), sent, more: sent.length - d.tests + 1 });      // exactly one more card, whatever was left
      if (stop >= 0) {
        for (let i = 0; i < stop; i++) steps.push(at(i, true)); steps.push(at(stop, false)); const long = G.tell(mine).split(/\s+/).length > 9 || G.tell(mine).length > 42;      // with the whole rule in it the line would get too long for large text
        return { end: 'breaks', say: y[stop] ? 'That rule keeps this one out. But it went in.' : long ? 'That rule lets this one in. But it stayed out.' : `${own} But this one stayed out.`, steps, work: next(w.sent) };
      }
      // it fits every card: one more card shows the difference
      cards.forEach((_, i) => steps.push(at(i, true))); const { pass, card: c } = G.way(it, a, cards), real = G.fits(rule(it), c, cards.concat(pass));
      pass.forEach((p, i) => steps.push({ at: 'gate', show: moment(it, w, { mood: 'yes', card: p, inside: true }), ok: true, t: 'p' + i }, { at: 'cap', show: '<span>This one goes in with both rules.</span>', ok: true, t: 'p' + i }));
      steps.push({ at: 'gate', show: moment(it, w, { mood: 'wait', card: c }), ok: true, t: 'try' }, { at: 'cap', show: '<span>One more card.</span>', ok: true, t: 'try' });
      steps.push({ at: 'gate', show: moment(it, w, { mood: real ? 'yes' : 'no', card: c, inside: real }), ok: true, t: 'end' }, { at: 'cap', show: `<span class="guess-mine">${own}</span>`, ok: true, t: 'end' }, { at: 'more', show: cell(c, real, g, !real), ok: false, t: 'end' });
      return { end: 'breaks', say: `${w.sent.length ? 'Your cards' : 'The cards'} fit that rule. But this one ${real ? 'goes in as well' : 'stays out'}.`, steps, work: Object.assign(next(w.sent.concat(pass, [c])), { plus: (w.plus || []).concat(pass.concat([c]).map((_, i) => w.sent.length + i)) }) };      // round.work is the same object
    },
    /** The player's own cards stay. What they left open is settled by cards of the app; then the right rule goes over all of them, and the card with which the chosen rule was wrong is marked. */
    tell(it, now) {
      const d = D(it), own = now && now.sent ? now : it.recipe && round.id === it.recipe ? round.work : null, sent = own ? own.sent : [], more = G.good(d, d.given.concat(sent)) || [], w = { p: P.start(it).p, sent: sent.concat(more), mode: 'ask', pick: d.k, told: true, plus: (own && own.plus || []).concat(own ? more.map((_, i) => sent.length + i) : []) };
      const miss = own ? own.told ? own.miss : own.pick : undefined; if (miss !== undefined && miss !== null && miss !== d.k) w.miss = miss;
      const cards = seqOf(it, w), y = told(it, w), g = geometry(it, w, last), n = d.given.length, f = failed(it, w);
      const steps = cards.map((c, i) => ({ at: 't' + i, show: cell(c, y[i], g, y[i]), ok: true, t: i < n ? 'given' : 'g' + i })); steps.push({ at: 'cap', show: `<span class="guess-real">${f ? f.cap : quote(rule(it))}</span>`, ok: true, t: 'end' });
      return { say: d.why, steps, work: w };
    },
    /** The first card this rule gets wrong. Without the player's work: once the good tests are made. */
    refuted(it, a, w) { if (a === D(it).k) return null; const work = w && w.sent ? w : P.fill(it, a), says = G.play(D(it).list[a], seqOf(it, work)), y = told(it, work), i = says.findIndex((s, j) => s !== y[j]); return i < 0 ? null : { at: 't' + i }; },
    why: it => D(it).why,
    tests: worth,
    words(it, w) {
      const y = told(it, w), l = seqOf(it, w).map((c, i) => `${W.say(c)}: ${y[i] ? 'in' : 'out'}`).join(', '), d = D(it);
      return `Sent so far, in this order: ${l}. ` + (w.mode === 'ask' ? `The rules: ${d.list.map((r, i) => `${i + 1} ${G.tell(r)}`).join(' ')}${w.pick === null ? '' : ` Chosen: ${w.pick + 1}.`}` : `Your next card: ${W.say(w.p)}. You can send ${W.nums(Math.max(0, left(it, w)))} more.`);
    },
    /** A tape in the middle, a full one, the list without a choice, the list after a miss. */
    looks(it) {
      const d = D(it), s = P.start(it), all = Array.from({ length: d.tests }, (_, i) => d.good[i] || W.all[(i * 37 + 5) % 144]); const full = { p: all[all.length - 1], sent: all, mode: 'test', pick: null, fresh: true };
      return [Object.assign({}, s, { sent: all.slice(0, 1), p: all[0], fresh: true }), full, { p: s.p, sent: all, mode: 'ask', pick: null }, { p: s.p, sent: all.concat([W.all[77]]), plus: [all.length], mode: 'ask', pick: (d.k + 1) % 4, out: [(d.k + 1) % 4], more: 2 }];
    },
    thumb(it, box) {
      const d = it.data, cards = seqOf(it, P.fill(it, d.k)), y = G.play(rule(it), cards), most = Math.max(...cards.map(c => c[3])), side = v => cards.filter((_, i) => y[i] === v).slice(-3), row = (l, x) => l.map((c, i) => `<g transform="translate(${x + 4} ${12 + i * 20})">${W.marks(c, { w: 38, h: 19 }, { most, max: 17 })}</g>`).join('');
      return `<svg viewBox="0 0 160 72" width="${box.w}" height="${box.h}" aria-hidden="true">${row(side(false), 0)}<path d="M58 70V14q0-9 9-9h26q9 0 9 9v56" fill="none" stroke="currentColor" stroke-width="3"/><path d="M50 70h60" stroke="currentColor" stroke-width="2"/><path d="M69 42h20m-7-7 7 7-7 7" fill="none" stroke="currentColor" stroke-width="2.500" stroke-linecap="round" stroke-linejoin="round"/>${row(side(true), 114)}</svg>`;
    }
  });
})();
