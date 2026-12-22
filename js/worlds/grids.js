/* World Grids: small pictures of at most 6 x 6 cells with pieces in up to three colours, and perhaps a lamp on one wall.
   A state is plain JSON: { w, h, lamp: null | 'right' | 'left' | 'top' | 'bottom', p: [{ k, x, y, c }] }. c: n (ink), b (blue), o (orange), g (green).
   A piece keeps its k through every card, so the screen can glide it. A card is ['mirror'] or ['slide', 'lamp']: a name and, if it has a blank, the value.

   parse(text, lamp)      '.b./o.g' -> state           text(state)   the way back           look(state)   equal exactly when two pictures look equal
   draw(state, box, o)    svg. box { w, h } in px, or null: then the size comes from the css variable --g (one cell). o: { id, step: { prev, card }, mark: [x, y], from, still, arrive }: from = a state whose pieces come here once, still = pieces without data-k,
                         arrive = the whole picture comes over from the left once
   act(card, state)       the state after one card     run(cards, state)   after all        play(cards, state)   [{ card, prev, state }], one per card
   say(state)             neutral words                tell(cards)   the order in words     size(state)   { w, h } in cells, lamp included
   cards[id]              { vals, tray, name(val), short(val), act(state, val) }            icon(card)   small svg for the card */
(function () {
  'use strict';
  const TR = globalThis.TR, W = TR.worlds.grids = {}, U = 20, PAD = 2, LAMP = 16;
  const STEP = { right: [1, 0], left: [-1, 0], top: [0, -1], bottom: [0, 1] }, BACK = { right: 'left', left: 'right', top: 'bottom', bottom: 'top' };
  const COLOUR = { b: 'blue', o: 'orange', g: 'green' }, SIDES = ['right', 'left', 'top', 'bottom'];
  W.colours = COLOUR; W.sides = SIDES; W.back = BACK;

  /* ---------- states ---------- */
  W.parse = function (text, lamp) {
    const rows = text.split('/'), p = []; let k = 0;
    rows.forEach((row, y) => [...row].forEach((c, x) => { if (c !== '.') p.push({ k: String(k++), x, y, c: c === '#' ? 'n' : c }); }));
    return { w: rows[0].length, h: rows.length, lamp: lamp || null, p };
  };
  W.text = function (s) {
    const w = s.w + 1, g = Array(w * s.h - 1).fill('.');
    for (let y = 1; y < s.h; y++) g[y * w - 1] = '/';
    for (const q of s.p) g[q.y * w + q.x] = q.c === 'n' ? '#' : q.c;
    return g.join('');
  };
  W.look = s => (s.lamp || '') + ':' + W.text(s);
  W.at = (s, x, y) => { const q = s.p.find(a => a.x === x && a.y === y); return q ? q.c : ''; };
  /** The first cell, read like a text, in which two pictures differ. */
  W.differ = function (a, b) {
    for (let y = 0; y < a.h; y++) for (let x = 0; x < a.w; x++) if (W.at(a, x, y) !== W.at(b, x, y)) return [x, y];
    return null;
  };
  W.word = c => c === '' ? 'empty' : COLOUR[c] || 'full';

  /* ---------- what cards look at ---------- */
  /** The colour there is most of, or null if two are level. */
  W.most = function (s) {
    const n = {}; for (const q of s.p) n[q.c] = (n[q.c] || 0) + 1;
    const l = Object.keys(n).sort((a, b) => n[b] - n[a]);
    return l.length && (l.length === 1 || n[l[0]] > n[l[1]]) ? l[0] : null;
  };
  const atWall = (q, s, side) => side === 'right' ? q.x === s.w - 1 : side === 'left' ? q.x === 0 : side === 'top' ? q.y === 0 : q.y === s.h - 1;
  const lead = (s, f) => { const n = SIDES.map(d => s.p.filter(q => f(q, d)).length), m = Math.max(...n); return n.filter(x => x === m).length === 1 ? SIDES[n.indexOf(m)] : null; };
  /** The wall with most pieces at it, or null if two are level. */
  W.fullest = s => lead(s, (q, d) => atWall(q, s, d));
  /** The half of the picture with most pieces (a middle line counts for none), or null: what somebody else may call the fullest side. */
  W.fullerHalf = s => { const a = s.w >> 1, b = s.h >> 1; return lead(s, (q, d) => d === 'left' ? q.x < a : d === 'right' ? q.x >= s.w - a : d === 'top' ? q.y < b : q.y >= s.h - b); };
  /** A card that looks for the most and finds two level: then it does nothing. */
  W.tie = (card, s) => s.p.length > 0 && (card[0] === 'crowd' ? !W.fullest(s) : card[1] === 'most' && !W.most(s));

  /* ---------- the cards ---------- */
  const make = (s, p) => ({ w: s.w, h: s.h, lamp: s.lamp, p });
  const move = (s, f) => make(s, s.p.map(q => { const [x, y] = f(q.x, q.y); return { k: q.k, x, y, c: q.c }; }));
  const keep = (s, f) => make(s, s.p.filter(f));
  const slide = function (s, side) {
    if (!side) return s;
    const flat = side === 'right' || side === 'left', far = side === 'right' || side === 'bottom', end = (flat ? s.w : s.h) - 1;
    return make(s, s.p.map(q => {
      let n = 0; for (const a of s.p) if (flat ? a.y === q.y && (far ? a.x > q.x : a.x < q.x) : a.x === q.x && (far ? a.y > q.y : a.y < q.y)) n++;      // pieces between this one and the wall
      return flat ? { k: q.k, x: far ? end - n : n, y: q.y, c: q.c } : { k: q.k, x: q.x, y: far ? end - n : n, c: q.c };
    }));
  };
  const fresh = (used, k, mark) => { let n = k + mark; while (used.has(n)) n += mark; used.add(n); return n; };
  const TO = { right: 'to the right', left: 'to the left', top: 'to the top', bottom: 'to the bottom', lamp: 'to the lamp' };
    const BY = { right: 'on the right', left: 'on the left', top: 'above', bottom: 'below' };
  const MOST = 'the most common', PAIR = { bo: 'blue and orange', bg: 'blue and green', og: 'green and orange' };
  const colour = v => v === 'most' ? MOST : COLOUR[v];
  const pick = (s, v) => v === 'most' ? W.most(s) : v;
  W.cards = {
    slide: { vals: ['right', 'left', 'top', 'bottom', 'lamp'], tray: 'slide to ▢', val: v => TO[v].slice(3), name: v => 'slide ' + TO[v], short: v => TO[v], act: (s, v) => slide(s, v === 'lamp' ? s.lamp : v) },
    away: { tray: 'slide away from the lamp', short: () => 'from lamp', act: s => slide(s, s.lamp && BACK[s.lamp]) },
    crowd: { tray: 'slide to the fullest wall', short: () => 'fullest wall', act: s => slide(s, W.fullest(s)) },
    mirror: { tray: 'left and right swap', short: () => 'left ↔ right', act: s => move(s, (x, y) => [s.w - 1 - x, y]) },
    flip: { tray: 'top and bottom swap', short: () => 'top ↔ bottom', act: s => move(s, (x, y) => [x, s.h - 1 - y]) },
    turn: { tray: 'quarter turn right', short: () => 'quarter turn', act: s => move(s, (x, y) => [s.h - 1 - y, x]) },
    half: { tray: 'half turn', short: () => 'half turn', act: s => move(s, (x, y) => [s.w - 1 - x, s.h - 1 - y]) },
    gone: { vals: ['b', 'o', 'g', 'most'], tray: '▢ goes away', val: colour, name: v => colour(v) + ' goes away', short: v => (v === 'most' ? 'most common' : COLOUR[v]) + ' gone', act: (s, v) => { const c = pick(s, v); return c ? keep(s, q => q.c !== c) : s; } },
    dye: { vals: ['b', 'o', 'g', 'most'], tray: 'all become ▢', val: colour, name: v => 'all become ' + colour(v), short: v => 'all ' + (v === 'most' ? 'most common' : COLOUR[v]), act: (s, v) => { const c = pick(s, v); return c ? make(s, s.p.map(q => ({ k: q.k, x: q.x, y: q.y, c }))) : s; } },
    trade: { vals: ['bo', 'bg', 'og'], tray: 'two colours swap: ▢', val: v => PAIR[v], name: v => PAIR[v] + ' swap', short: v => PAIR[v].replace(' and ', ' ↔ '), act: (s, v) => make(s, s.p.map(q => ({ k: q.k, x: q.x, y: q.y, c: q.c === v[0] ? v[1] : q.c === v[1] ? v[0] : q.c }))) },
    twin: {
      vals: SIDES, tray: 'each gets a twin ▢', val: v => BY[v], name: v => 'each gets a twin ' + BY[v], short: v => 'twin ' + v.replace('top', 'above').replace('bottom', 'below'),
      act: (s, v) => { const [dx, dy] = STEP[v], full = new Set(s.p.map(q => q.x + ',' + q.y)), used = new Set(s.p.map(q => q.k)), p = s.p.slice(); for (const q of s.p) { const x = q.x + dx, y = q.y + dy; if (x >= 0 && y >= 0 && x < s.w && y < s.h && !full.has(x + ',' + y)) p.push({ k: fresh(used, q.k, 't'), x, y, c: q.c }); } return make(s, p); }
    },
    water: { tray: 'bottom mirrors top', short: () => 'mirror below', act: s => { const top = s.p.filter(q => q.y < s.h >> 1), used = new Set(s.p.map(q => q.k)); return make(s, s.p.filter(q => q.y < Math.ceil(s.h / 2)).concat(top.map(q => ({ k: fresh(used, q.k, 'w'), x: q.x, y: s.h - 1 - q.y, c: q.c })))); } },
    toprow: { tray: 'the top row goes away', short: () => 'no top row', act: s => keep(s, q => q.y !== 0) },
    leftcol: { tray: 'the left column goes away', short: () => 'no left column', act: s => keep(s, q => q.x !== 0) },
    burn: { tray: 'the lamp’s side goes away', short: () => 'no lamp side', act: s => s.lamp ? keep(s, q => !atWall(q, s, s.lamp)) : s },
    invert: { tray: 'full and empty swap', short: () => 'full ↔ empty', act: s => { const full = new Set(s.p.map(q => q.x + ',' + q.y)), used = new Set(s.p.map(q => q.k)), p = []; for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) if (!full.has(x + ',' + y)) p.push({ k: fresh(used, 'i' + (y * s.w + x), 'i'), x, y, c: 'n' }); return make(s, p); } }
  };
  W.name = card => { const c = W.cards[card[0]]; return card.length > 1 ? c.name(card[1]) : c.tray; };
  W.short = card => W.cards[card[0]].short(card[1]);
  W.act = (card, s) => W.cards[card[0]].act(s, card[1]);
  W.run = (cards, s) => cards.reduce((t, c) => W.act(c, t), s);
  W.play = (cards, s) => { let t = s; return cards.map(card => { const prev = t; t = W.act(card, t); return { card, prev, state: t }; }); };
  W.tell = cards => cards.map(W.name).join(', then ');
  W.say = function (s) {
    const row = y => Array.from({ length: s.w }, (_, x) => W.word(W.at(s, x, y))).join(' ');
    return (s.lamp ? 'Lamp ' + (s.lamp === 'top' ? 'above' : s.lamp === 'bottom' ? 'below' : 'on the ' + s.lamp) + '. ' : '') + Array.from({ length: s.h }, (_, y) => 'Row ' + (y + 1) + ': ' + row(y)).join('. ') + '.';
  };

  /* ---------- pictures ---------- */
  const frame = s => ({ l: PAD + (s.lamp === 'left' ? LAMP : 0), t: PAD + (s.lamp === 'top' ? LAMP : 0), r: PAD + (s.lamp === 'right' ? LAMP : 0), b: PAD + (s.lamp === 'bottom' ? LAMP : 0) });
  W.size = s => { const f = frame(s); return { w: s.w + (f.l + f.r) / U, h: s.h + (f.t + f.b) / U }; };
  /* every colour has its sign, and every sign looks the same after a turn or in a mirror */
  const SIGN = { b: '<circle r="3.5"/>', o: '<path d="M-5.2-1.6h3.6v-3.6h3.2v3.6h3.6v3.2h-3.6v3.6h-3.2v-3.6h-3.6z"/>', g: '<path d="M0-6.2 6.2 0 0 6.2-6.2 0z"/>', n: '' };
  const body = c => `<rect x="-8.2" y="-8.2" width="16.4" height="16.4" rx="4"/>${SIGN[c]}`;
  W.tile = c => `<g class="gr-p gr-${c}">${body(c)}</g>`;
  const lampAt = (s, flare) => {
    const w = s.w * U, h = s.h * U, turn = { bottom: 0, left: 90, top: 180, right: 270 }[s.lamp], x = s.lamp === 'left' ? 0 : s.lamp === 'right' ? w : w / 2, y = s.lamp === 'top' ? 0 : s.lamp === 'bottom' ? h : h / 2, half = (s.lamp === 'left' || s.lamp === 'right' ? h : w) / 2;
    return `<g class="gr-lamp${flare ? ' gr-flare' : ''}" transform="translate(${x} ${y}) rotate(${turn})"><path class="gr-glow" d="M${-half} 0H${half}"/><g class="gr-bulb"><path class="gr-rays" d="M-11.5 4-15.5 2.800M11.5 4 15.5 2.800M-9 10-12.2 12.600M9 10 12.2 12.6"/><path d="M-4 1.500H4V3.200A6 6 0 1 1-4 3.200z"/></g></g>`;
  };
  W.draw = function (s, box, o) {
    o = o || {};
    const f = frame(s), w = s.w * U, h = s.h * U, vw = w + f.l + f.r, vh = h + f.t + f.b, z = W.size(s), st = o.step, id = o.id || 'g', out = [];
    const size = box ? (() => { const k = Math.min(box.w / vw, box.h / vh); return `width="${(vw * k).toFixed(1)}" height="${(vh * k).toFixed(1)}"`; })() : `style="width:calc(var(--g)*${z.w});height:calc(var(--g)*${z.h})"`;
    let lines = ''; for (let x = 1; x < s.w; x++) lines += `M${x * U} 0V${h}`; for (let y = 1; y < s.h; y++) lines += `M0 ${y * U}H${w}`;
    const old = st ? new Map(st.prev.p.map(q => [q.k, q])) : null, now = new Set(s.p.map(q => q.k)), spin = o.arrive ? 'gr-arrive' : st && W.tie(st.card, st.prev) ? 'gr-tie' : st && (st.card[0] === 'turn' ? 'gr-turn' : st.card[0] === 'half' ? 'gr-half' : '') || '';
    if (old) for (const q of st.prev.p) if (!now.has(q.k)) out.push(`<g transform="translate(${q.x * U + U / 2} ${q.y * U + U / 2})"><g class="gr-p gr-${q.c} gr-bye">${body(q.c)}</g></g>`);
    for (const q of s.p) {
      const was = old && old.get(q.k); let cls = '';
      if (old && !was) cls = st.card[0] === 'twin' ? ' gr-from-' + st.card[1] : ' gr-pop'; else if (was && was.c !== q.c) { cls = ' gr-dyed'; out.push(`<g transform="translate(${q.x * U + U / 2} ${q.y * U + U / 2})"><g class="gr-p gr-${was.c} gr-was">${body(was.c)}</g></g>`); }
      const f0 = o.from && o.from.p.find(a => a.k === q.k), far = f0 ? ` style="--dx:${(f0.x - q.x) * U}px;--dy:${(f0.y - q.y) * U}px"` : ''; if (f0) cls += ' gr-come';
      out.push(`<g${o.still ? '' : ` data-k="${id}-${q.k}"`} transform="translate(${q.x * U + U / 2} ${q.y * U + U / 2})"><g class="gr-p gr-${q.c}${cls}"${far}>${body(q.c)}</g></g>`);
    }
    const look = st && (st.card[1] === 'lamp' || st.card[0] === 'away' || st.card[0] === 'burn');
    return `<svg class="gr-pic" viewBox="${-f.l} ${-f.t} ${vw} ${vh}" ${size} aria-hidden="true"><rect class="gr-sheet" x="-1" y="-1" width="${w + 2}" height="${h + 2}" rx="3"/><path class="gr-lines" d="${lines}"/>${s.lamp ? lampAt(s, look) : ''}${st && st.card[0] === 'crowd' && W.fullest(st.prev) ? `<path class="gr-full" d="${{ right: `M${w} 0V${h}`, left: `M0 0V${h}`, top: `M0 0H${w}`, bottom: `M0 ${h}H${w}` }[W.fullest(st.prev)]}"/>` : ''}${spin ? `<g transform="translate(${w / 2} ${h / 2})"><g class="${spin}"><g transform="translate(${-w / 2} ${-h / 2})">${out.join('')}</g></g></g>` : out.join('')}${o.mark ? `<rect class="gr-mark" x="${o.mark[0] * U + 0.5}" y="${o.mark[1] * U + 0.5}" width="${U - 1}" height="${U - 1}" rx="4"/>` : ''}</svg>`;
  };

  /* ---------- small pictures for the cards ---------- */
  const ARROW = 'M5 12H17M12.5 7.5 17 12 12.5 16.5', TURN = { right: 0, bottom: 90, left: 180, top: 270 };
  const mini = (c, x, y, z) => `<g transform="translate(${x} ${y}) scale(${z || 0.5})">${W.tile(c)}</g>`, hole = (x, y, r) => `<rect class="gi-hole" x="${x - r}" y="${y - r}" width="${2 * r}" height="${2 * r}" rx="2"/>`;
  const bulb = (x, y, a) => `<g transform="translate(${x} ${y}) rotate(${a})"><path class="gi-lamp" d="M-8-2H8V0H3V.6A4.3 4.3 0 1 1-3 .6V0H-8z"/></g>`;
  const crowd3 = '<path class="gi-fill" d="M18.5 3.5h4v4h-4zM18.5 10h4v4h-4zM18.5 16.5h4v4h-4z"/>';
  const ICON = {
    slide: v => v === undefined ? '<path d="M12 9V3M9.5 5.5 12 3l2.5 2.5M12 15v6M9.5 18.5 12 21l2.5-2.5M9 12H3M5.5 9.5 3 12l2.5 2.500M15 12h6M18.5 9.5 21 12l-2.5 2.5"/>' : v === 'lamp' ? `<path d="M2 12H12.500M8 7.5 12.5 12 8 16.5"/>${bulb(17, 12, 270)}` : `<g transform="rotate(${TURN[v]} 12 12)"><path d="M3 12H15.500M11 7.5 15.5 12 11 16.5"/><path class="gi-wall" d="M20 4V20"/></g>`,
    away: () => `<path d="M12.5 12H2M6.5 7.5 2 12 6.5 16.5"/>${bulb(17, 12, 270)}`,
    crowd: () => `<path d="M3 12H14M9.5 7.5 14 12 9.5 16.5"/>${crowd3}`,
    mirror: () => '<path class="gi-axis" d="M12 3V21"/><path d="M9 12H3M5.5 9.5 3 12l2.5 2.500M15 12h6M18.5 9.5 21 12l-2.5 2.5"/>',
    flip: () => '<path class="gi-axis" d="M3 12H21"/><path d="M12 9V3M9.5 5.5 12 3l2.5 2.500M12 15v6M9.5 18.5 12 21l2.5-2.5"/>',
    turn: () => '<path d="M5 18A10 10 0 0 1 17 8M13 4.5 17.2 8 13.7 12"/>',
    half: () => '<path d="M4 15a8 8 0 0 1 16 0M16 11.5 20 15.5 23 11"/>',
    gone: v => (v && v !== 'most' ? mini(v, 12, 12, 0.85) : v === 'most' ? mini('b', 6, 7, 0.4) + mini('b', 6, 16, 0.4) + mini('o', 16, 7, 0.4) : hole(12, 12, 6.5)) + '<path class="gi-cut" d="M4 20 20 4"/>',
    dye: v => v === 'most' ? mini('b', 6, 7, 0.4) + mini('b', 6, 16, 0.4) + '<path d="M11 12H16M14 9.5 16.5 12 14 14.5"/>' + mini('b', 20.5, 12, 0.4) : hole(6, 12, 3.5) + '<path d="M11.5 12H15M13 9.5 15.5 12 13 14.5"/>' + (v ? mini(v, 19.5, 12, 0.5) : hole(19.5, 12, 3.5)),
    trade: v => (v ? mini(v[0], 7, 7, 0.5) + mini(v[1], 17, 17, 0.5) : hole(7, 7, 3.5) + hole(17, 17, 3.5)) + '<path d="M13 5.500h3.500a2 2 0 0 1 2 2V10M11 18.500H7.500a2 2 0 0 1-2-2V14"/>',
    twin: v => { const [x, y] = v ? STEP[v] : [1, 0]; return `<path class="gi-fill" d="M${12 - x * 5 - 4} ${12 - y * 5 - 4}h8v8h-8z"/>` + (v ? `<rect x="${12 + x * 5 - 4}" y="${12 + y * 5 - 4}" width="8" height="8"/>` : hole(17, 12, 4)); },
    water: () => '<path class="gi-axis" d="M2 12H22"/><path class="gi-fill" d="M5 10 9 4l4 6zM15 6h4v4h-4z"/><path d="M5 14 9 20l4-6zM15 14h4v4h-4z"/>',
    toprow: () => '<path class="gi-soft" d="M4 10h16v10H4zM9.3 10v10M14.7 10v10M4 15h16"/><path class="gi-dash" d="M4 10V4H20V10"/>',
    leftcol: () => '<path class="gi-soft" d="M10 4h10v16H10zM10 9.300h10M10 14.700h10M15 4v16"/><path class="gi-dash" d="M10 4H4V20H10"/>',
    burn: () => `<path class="gi-soft" d="M1 4h8v16H1zM1 9.300h8M1 14.700h8M5 4v16"/><path class="gi-dash" d="M9 4h5V20H9"/>${bulb(17.5, 12, 270)}`,
    invert: () => '<rect x="4" y="4" width="16" height="16" rx="2"/><path class="gi-fill" d="M12 4H18a2 2 0 0 1 2 2V18a2 2 0 0 1-2 2H12z"/>'
  };
  W.icon = card => `<svg class="gi" viewBox="0 0 24 24" aria-hidden="true">${ICON[card[0]](card[1])}</svg>`;
  W.arrow = () => `<svg class="gi" viewBox="0 0 24 24" aria-hidden="true"><path d="${ARROW}"/></svg>`;
})();
