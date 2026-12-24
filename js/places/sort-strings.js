/* In or out, with beads. Some rows of beads are in, some are out; one rule about where the beads stand decides. The board, the two ways to answer, the run and the second try are those of the hill's first world (js/places/sort.js).
   Two ways to answer. Up to height 6 four new rows get a side. From height 7 on the player builds a row that goes in (its length is given, and two or three different beads on it are fixed, `lock`:
   with one fixed bead, “all like that one, then change one” would do for many rules), then changes one bead on a copy of it so that this one stays out. One judgement at the end.

   data: { rule: a yes-or-no rule of the world Strings (W.yes), ins, outs: the rows on the board, n: beads on the longest row, keys: the kinds in this puzzle, door: the lazy rule behind the wrong door,
           news: the new rows · or · lock: the fixed places, card: what stands on the player's row at the start,
           right: what is said after the right answer, why }
   answer: [1, 0, 0, 1], a side for each new row (1 = in) · or · [the row that goes in, the row that stays out]
   work:   { side: [null | 0 | 1 …], at: the row whose turn it is } · or · { a: my row, b: null | { i, k } the one change, step: 1 | 2, at: the bead being changed }; done, told: the plate shows the rule */
(function () {
  'use strict';
  const TR = globalThis.TR, S = TR.worlds.strings, Y = S.yes, cap = S.cap, ID = 'sort-strings', f1 = x => String(Math.round(x * 10) / 10);

  /* ---------- the player's rows ---------- */
  const made = d => d.lock !== undefined, open = d => [...d.card].map((_, i) => i).filter(i => !d.lock.includes(i)), goes = (d, c) => Y.fits(d.rule, c), set = (c, i, k) => c.slice(0, i) + k + c.slice(i + 1), change = (c, b) => b ? set(c, b.i, b.k) : c;
  /** The one bead in which two rows differ, or null if it is none or more than one. */
  const between = (a, b) => { if (!a || !b || a.length !== b.length) return null; const l = []; for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) l.push({ i, k: b[i] }); return l.length === 1 ? l[0] : null; };
  const inOrder = d => { const l = []; for (let k = 0; k < Math.max(d.ins.length, d.outs.length); k++) { if (d.ins[k]) l.push({ id: 'i' + k, c: d.ins[k], t: true }); if (d.outs[k]) l.push({ id: 'o' + k, c: d.outs[k], t: false }); } return l; };
  const lib = d => Y.library([...d.keys], d.ins.concat(d.outs, d.news || [d.card]).map(c => c.length));
  /** Would somebody with this rule give this answer? */
  const says = (d, t, a) => made(d) ? !!a[1] && !!t(a[0]) && !t(a[1]) : a.every((s, i) => !!t(d.news[i]) === !!s);
  /** Rules that may be said: not those that only weed, not those kept back, and none too long for a phone with big letters. */
  const speaks = q => !q.odd && !Y.held(q.r) && Y.tell(q.r).length < 48;
  const rule = r => ({ r, w: Y.weight(r), t: c => Y.fits(r, c) });
  /** Why this answer? right · heavier: a rule fits every row and gives this answer, but the true one is simpler · breaks: a light rule gives this answer and is wrong about one or two rows
      (r: the rule, stop: the first row it gets wrong) · none: nothing simple does. Nobody knows what the player had in mind: the app says that a rule gives this answer, never that it was theirs. */
  function reason(it, a) {
    const d = it.data, L = inOrder(d); if (P.judge(it, a).right) return { end: 'right' };
    const own = Y.weight(d.rule), test = q => { let n = 0, stop = -1; L.forEach((x, i) => { if (!!q.t(x.c) === x.t) n++; else if (stop < 0) stop = i; }); return { r: q.r, n, stop, w: q.w }; };
    let fit = null, best = null; for (const q of lib(d)) {
      if (fit && q.w > 3.5) break; if (!says(d, q.t, a)) continue; const x = test(q);
      const talk = speaks(q);                                                      // rules kept back for measuring count, but nobody says them aloud
      if (x.stop < 0) { if (q.w > own && (!fit || !fit.talk && talk)) fit = Object.assign(x, { talk }); }
      else if (q.w <= 3.5 && talk && x.n >= L.length - 2 && (!best || x.n - 1.3 * x.w > best.n - 1.3 * best.w)) best = x;
    }
    if (fit) return Object.assign({ end: 'heavier' }, fit);
    if (d.door) { const q = rule(d.door); if (says(d, q.t, a)) return Object.assign({ end: 'breaks' }, test(q)); }
    if (!made(d) && a.filter((x, i) => !!x !== goes(d, d.news[i])).length === 1) return { end: 'none' };      // most likely a slip: the row itself is shown, not a rule
    return best ? Object.assign({ end: 'breaks' }, best) : { end: 'none' };
  }

  /* ---------- drawing ----------
     Two grounds side by side: IN has a fence around it, OUT is open. New rows wait on the fence and glide to one side. All beads of a board have one size, and every row stands in the middle of its card. */
  let last = { w: 336, h: 330 };                                       // the box the plate was last drawn for: a run draws into the same cards
  function geometry(d, box) {
    const wide = !!box.wide, w = Math.min(box.w, 500), rows = Math.max(d.ins.length, d.outs.length), big = box.h > 430, lane = wide ? 8 : 12, pad = 5, cw = Math.floor((w - lane) / 2) - 2 * pad, build = made(d);
    const gap = big ? 7 : box.h < 290 ? 2 : 3, head = big ? 24 : 16, between = big ? 16 : 6, low = build ? (big ? 20 : 14) : 0, more = build ? 2 : d.news.length, least = build ? 42 : 36, space = box.h - head - pad - between - more * low - gap * (rows + more - 2) - 1;
    // the rows of the board and the player's rows share the height; what the player taps never gets lower than `least`
    const hn = Math.max(least, Math.min(build ? 58 : 50, Math.floor(space / (rows / (build ? 1.3 : 1.06) + more)))), h = Math.max(24, Math.min(46, Math.floor((space - more * hn) / rows))), mw = build ? Math.min(w - 2 * pad, 64 * d.card.length + 12) : cw;
    const y0 = head, y1 = y0 + rows * (h + gap) - gap + between, H = y1 + more * (hn + low + gap) - gap + pad, p = Math.floor(Math.min(34, (cw - 8) / d.n)), size = Math.floor(Math.min(p - 3, h - 11, 28)), mp = build ? Math.floor((mw - 8) / d.card.length) : p, ms = build ? Math.min(mp - 6, hn - 14, 36) : size;
    return { w, H, cw, h, hn, mw, gap, lane, pad, y0, y1, low, p, size, mp, ms, big, wide, mx: Math.round((w - mw) / 2), x: side => side ? pad : w - pad - cw, mid: Math.round((w - cw) / 2) };
  }
  const OK = `<i class="${ID}-ok"><svg viewBox="0 0 24 24"><path d="m5 13 5 5L19 7"/></svg></i>`;
  /** What the rule does with a row, once it is known: arcs between beads that belong together, a line under every run, a mark under the places that count. x(i): the middle of bead i, y: under the beads, s: size of a bead, yes: the row goes in */
  function trace(r, c, x, y, s, yes, own) {
    const k = r[0], n = c.length, bar = (i, j) => `M${f1(x(i) - s * 0.36)} ${f1(y)}H${f1(x(j) + s * 0.36)}`, arc = (i, j) => `M${f1(x(i))} ${f1(y - 1.5)}Q${f1((x(i) + x(j)) / 2)} ${f1(y + 1 + 2.4 * (j - i))} ${f1(x(j))} ${f1(y - 1.5)}`, line = (d, no) => d ? `<path class="${ID}-bar${no ? ' ' + ID + '-dim' : ''}" d="${d}"/>` : '', all = [...c].map((_, i) => i);
    if (!own) {
      if (k === 'vanish' || k === 'nest') { const st = [], out = []; for (const i of all) { const b = c[i], t = st[st.length - 1]; if (k === 'nest') { if (b === '(') st.push(i); else if (b === ')') { if (st.length) out.push([st.pop(), i]); else out.push([i]); } } else if (t !== undefined && c[t] === b) { st.pop(); out.push([t, i]); } else st.push(i); } return line(out.filter(q => q.length > 1).map(([i, j]) => arc(i, j)).join('')) + line(st.concat(out.filter(q => q.length < 2).flat()).map(i => bar(i, i)).join(''), true); }
      if (k === 'mirror' || k === 'slip') { const h = all.slice(0, n >> 1), good = h.filter(i => c[i] === c[n - 1 - i]), bad = h.filter(i => c[i] !== c[n - 1 - i]); return line(good.map(i => arc(i, n - 1 - i)).join('')) + line(bad.map(i => arc(i, n - 1 - i)).join(''), true); }
      if (k === 'sans') { const l = all.filter(i => c[i] !== r[1]), h = l.slice(0, l.length >> 1), to = i => l[l.length - 1 - l.indexOf(i)], good = h.filter(i => c[i] === c[to(i)]), bad = h.filter(i => c[i] !== c[to(i)]); return line(good.map(i => arc(i, to(i))).join('')) + line(bad.map(i => arc(i, to(i))).join(''), true); }
      if (k === 'nearer') { const next = (i, q) => { for (let d = 1; d < n; d++) { if (c[i - d] === q) return i - d; if (c[i + d] === q) return i + d; } return -1; }, l = S.places(c, r[1]), to = q => l.map(i => [i, next(i, q)]).filter(x => x[1] >= 0).map(([i, j]) => arc(Math.min(i, j), Math.max(i, j))).join(''); return line(to(r[2]), !yes) + line(to(r[3]), true); }
      if (k === 'seesaw') { const l = S.places(c, r[1]), z = l[l.length - 1], out = l.length ? (l[0] ? bar(0, l[0] - 1) : '') + (z < n - 1 ? bar(z + 1, n - 1) : '') : ''; return out ? line(out, !yes) : line(l.map(i => bar(i, i)).join(''), !yes); }
      if (k === 'orends' || k === 'ifends') { const first = c[0] === r[1], end = c[n - 1] === r[2], both = k === 'orends' || first; return line((first ? bar(0, 0) : '') + (both && end ? bar(n - 1, n - 1) : '')) + line((first ? '' : bar(0, 0)) + (both && !end ? bar(n - 1, n - 1) : ''), true); }
      if (k === 'level' || k === 'echo') { const l = S.runs(c), z = l[l.length - 1], G = k === 'echo' ? [l[0], z] : l, good = q => k === 'echo' ? yes : q.n === l[0].n; return line(G.filter(good).map(q => bar(q.at, q.at + q.n - 1)).join('')) + line(G.filter(q => !good(q)).map(q => bar(q.at, q.at + q.n - 1)).join(''), true); }
      if (k === 'grow' || k === 'shrink' || k === 'blocks' || k === 'longest') { const l = S.runs(c), seen = {}, up = (q, i) => !i || (k === 'grow' ? q.n > l[i - 1].n : q.n < l[i - 1].n), top = S.longest(c), good = (q, i) => k === 'blocks' ? !(q.v in seen) && (seen[q.v] = 1) : k === 'longest' ? q === top || top && q.at === top.at : up(q, i), G = l.map((q, i) => [q, good(q, i)]); return line(G.filter(q => q[1]).map(([q]) => bar(q.at, q.at + q.n - 1)).join(''), k === 'longest' && !yes) + line(k === 'longest' ? '' : G.filter(q => !q[1]).map(([q]) => bar(q.at, q.at + q.n - 1)).join(''), true); }
      if (k === 'gap') { const l = S.places(c, r[1]); return l.length < 2 ? line(l.map(i => bar(i, i)).join(''), true) : line(`M${f1(x(l[0]))} ${f1(y - 2)}v3H${f1(x(l[1]))}v-3`, !yes); }
      if (k === 'after' || k === 'guard') { const at = S.places(c, r[1]), good = i => c[i + 1] === r[2] && (k === 'after' || c[i - 1] === r[2]), to = (i, j) => bar(Math.max(0, i), Math.min(n - 1, j)); return line(at.filter(good).map(i => to(k === 'after' ? i : i - 1, i + 1)).join('')) + line(at.filter(i => !good(i)).map(i => bar(i, i)).join(''), true); }
      if (k === 'oddplace' || k === 'evenplace') { const at = S.places(c, r[1]), good = i => i % 2 === (k === 'oddplace' ? 0 : 1); return line(at.filter(good).map(i => bar(i, i)).join('')) + line(at.filter(i => !good(i)).map(i => bar(i, i)).join(''), true); }
    }
    return line(Y.on(r, c).map(i => bar(i, i)).join(''), !yes);
  }
  /** The inside of a card. o: { rule: what is drawn under the beads, yes: this rule lets it in, mine: it is a rule that somebody may hold, not the true one, ok: a tick, big: a row of the player } */
  function face(d, g, c, w, h, o) {
    o = o || {}; const p = o.big ? g.mp : g.p, s = o.big ? g.ms : g.size, x0 = (w - p * c.length) / 2, y = h / 2 - (h > s + 12 ? 2 : 2.5), x = i => x0 + (i + 0.5) * p;
    return S.svg(w, h, S.beads(c, { p, d: s, x: x0, y }) + (o.rule ? trace(o.rule, c, x, Math.min(h - 3.5, y + s / 2 + 4.5), s, o.yes, o.mine) : '')) + (o.ok ? OK : '');
  }
  const put = (x, y, w, h) => `left:${Math.round(x)}px;top:${Math.round(y)}px;width:${Math.round(w)}px;height:${Math.round(h)}px`;
  const known = (d, w, c) => w.done || w.told ? { rule: d.rule, yes: goes(d, c) } : null;
  const shown = (d, g, w) => [[d.ins, 1, 'i'], [d.outs, 0, 'o']].map(([l, side, id]) => l.map((c, k) => `<div class="${ID}-card" data-at="${id}${k}" style="${put(g.x(side), g.y0 + k * (g.h + g.gap), g.cw, g.h)}">${face(d, g, c, g.cw - 3, g.h - 3, known(d, w, c))}</div>`).join('')).join('');
  function newcomers(d, g, w) {
    const open = !w.done && !w.told;
    return d.news.map((c, k) => { const s = w.side[k], y = g.y1 + k * (g.hn + g.gap), x = s === null ? g.mid : g.x(s), spot = side => `<button class="${ID}-spot ${ID}-${side ? 'in' : 'out'}" data-do="${side ? 'i' : 'o'}${k}" aria-label="New row ${k + 1}: ${side ? 'in' : 'out'}" style="${put(g.x(side), y, g.cw, g.hn)}">${side ? 'in' : 'out'}</button>`;
      return (open ? spot(1) + spot(0) : '') + `<button class="${ID}-card ${ID}-new${s === null ? '' : ` ${ID}-set`}${w.at === k ? ` ${ID}-now` : ''}" data-do="n${k}" data-at="n${k}" data-k="n${k}" aria-label="New row ${k + 1}: ${S.say(c)}" style="${put(x, y, g.cw, g.hn)}">${face(d, g, c, g.cw - 3, g.hn - 3, open ? null : Object.assign(known(d, w, c), { ok: true }))}</button>`; }).join('');
  }
  /** The player's own row: every bead can be tapped, the fixed one has a lock. */
  function mine(d, g, w, two) {
    const c = two ? change(w.a, w.b) : w.a, live = !w.done && !w.told && w.step === (two ? 2 : 1), W0 = g.mw - 3, H0 = g.hn - 3, x0 = (W0 - g.mp * c.length) / 2, y = g.y1 + g.low + (two ? g.hn + g.low + g.gap : 0), end = w.done || w.told, spot = i => `left:${f1(x0 + i * g.mp)}px;width:${f1(g.mp)}px`;
    const spots = [...c].map((k, i) => d.lock.includes(i) ? `<span class="${ID}-lock" style="${spot(i)}"><svg viewBox="0 0 12 14"><path d="M3.200 6.500V4.200a2.800 2.800 0 0 1 5.600 0v2.300"/><rect x="1.300" y="6.300" width="9.400" height="7" rx="1.600"/></svg></span>` : live ? `<button class="${ID}-bead${w.at === i ? ` ${ID}-on` : ''}" data-do="p${i}" aria-pressed="${w.at === i}" aria-label="Bead ${i + 1}: ${S.name(k)}" style="${spot(i)}"></button>` : '').join('');
    const ring = two && w.b ? `<span class="${ID}-ring" style="${spot(w.b.i)}"></span>` : '';
    return `<div class="${ID}-card ${ID}-mine${live ? ` ${ID}-live` : ''}" data-at="${two ? 'b' : 'a'}" data-k="${two ? 'b' : 'a'}" style="${put(g.mx, y, g.mw, g.hn)}">${spots}${face(d, g, c, W0, H0, Object.assign({ big: true }, end ? Object.assign(known(d, w, c), { ok: true }) : null))}${ring}</div>`;
  }
  function builder(d, g, w) {
    const y1 = g.y1, y2 = g.y1 + g.hn + g.low + g.gap, two = w.step === 2 || w.done || w.told, lab = (n, t, y, on) => `<span class="${ID}-lab${on ? ` ${ID}-on` : ''}" style="left:${g.mx}px;top:${y}px;width:${g.mw}px;height:${g.low}px"><b>${n}</b>${t}</span>`;
    return lab(1, 'goes in', y1, w.step === 1) + lab(2, 'stays out', y2, w.step === 2) +
      (two ? '' : `<div class="${ID}-wait" style="${put(g.mx, y2 + g.low, g.mw, g.hn)}"></div><div class="${ID}-card ${ID}-hidden" data-k="b" style="${put(g.mx, y1 + g.low, g.mw, g.hn)}"></div>`) + mine(d, g, w, false) + (two ? mine(d, g, w, true) : '');
  }
  const board = (d, w, box) => { const g = geometry(d, box), ph = made(d) ? g.y1 - 4 : g.H; return `<div class="${ID}-board${g.big ? ` ${ID}-big` : ''}${w.done ? ` ${ID}-won` : ''}" style="width:${g.w}px;height:${g.H}px"><div class="${ID}-pen" style="${put(0, 0, g.cw + 2 * g.pad, ph)}"></div><b class="${ID}-head ${ID}-hin" style="width:${g.cw + 2 * g.pad}px;height:${g.y0}px">IN</b><b class="${ID}-head ${ID}-hout" style="width:${g.cw + 2 * g.pad}px;height:${g.y0}px">OUT</b>${shown(d, g, w)}${made(d) ? builder(d, g, w) : newcomers(d, g, w)}</div>`; };

  /* ---------- the lower part ---------- */
  const caption = (t, cls) => `<p class="${ID}-cap${cls ? ` ${ID}-${cls}` : ''}">${t}</p>`;
  function tools(it, w) {
    const d = it.data;
    if (w.done || w.told) return `<div class="${ID}-tools" data-at="cap">${caption(cap(Y.tell(d.rule)) + '.', 'real')}</div>`;
    if (!made(d)) return `<div class="${ID}-tools" data-at="cap">${w.at === null ? `<p class="${ID}-hint">Tap a row to send it to the other side.</p>` : `<button class="key ${ID}-go" data-do="in"><svg viewBox="0 0 24 24"><path d="M20 12H5M11 6l-6 6 6 6"/></svg>In</button><button class="key ${ID}-go" data-do="out">Out<svg viewBox="0 0 24 24"><path d="M4 12h15M13 6l6 6-6 6"/></svg></button>`}</div>`;
    const c = w.step === 2 ? change(w.a, w.b) : w.a;
    return `<div class="${ID}-tools ${ID}-keys" data-at="cap"><p class="${ID}-hint">${w.step === 2 ? 'Change one bead on the copy.' : 'Tap a bead on your row, then a key.'}</p><div class="strings-keys">${[...d.keys].map(k => `<button class="key" data-do="${S.key(k)}" aria-label="${S.name(k)}" aria-pressed="${c[w.at] === k}">${S.icon(k, 28)}</button>`).join('')}</div></div>`;
  }

  const Num = ['', 'One', 'Two', 'Three', 'Four'], isare = n => n === 1 ? 'is' : 'are';
  const P = TR.place({
    id: 'sort.strings', name: 'In or out', world: 'beads', version: 1, ruleFits: true, reason, speaks, between, change, inOrder, lib, made, geometry,
    how: 'One rule about the beads decides which rows go in and which stay out. Send each new row to its side. Higher up you build the rows: tap a bead on yours and change it with the keys. The ones with a lock stay as they are.',
    levels: ['Where it begins', 'Who stands together', 'From both ends', 'Runs and distances', 'Balance and places', 'Promises and leftovers'],
    ideas: [], script: {}, controls: () => null,

    start: it => made(it.data) ? { a: it.data.card, b: null, step: 1, at: open(it.data)[0] } : { side: it.data.news.map(() => null), at: 0 },
    plate(it, w, box) { last = box; return board(it.data, w, box); },
    tools,
    toolsHeight: it => made(it.data) ? 82 : 62,
    tap(it, w, id) {
      const d = it.data, m = /^([a-z]+)(\d?)$/.exec(id), k = m && m[2] !== '' ? +m[2] : -1; if (!m || w.done || w.told) return w;
      if (!made(d)) {
        const next = side => { for (let i = 1; i <= side.length; i++) { const j = ((w.at || 0) + i) % side.length; if (side[j] === null) return j; } return null; };
        const send = (j, s) => { if (w.side[j] === s && w.at !== j) return w; const side = w.side.slice(); side[j] = s; return { side, at: j === w.at || w.at === null ? next(side) : w.at }; };
        if (id === 'in' || id === 'out') return w.at === null ? w : send(w.at, id === 'in' ? 1 : 0);
        if (k < 0 || k >= d.news.length) return w;
        if (m[1] === 'i' || m[1] === 'o') return send(k, m[1] === 'i' ? 1 : 0);
        if (m[1] === 'pick') return w.at === k ? w : { side: w.side, at: k };
        return m[1] !== 'n' ? w : w.side[k] === null ? (w.at === k ? w : { side: w.side, at: k }) : send(k, 1 - w.side[k]);
      }
      if (id === 'main') { if (w.step === 2) return w; const b = w.b && w.a[w.b.i] !== w.b.k ? w.b : null; return { a: w.a, b, step: 2, at: b ? b.i : w.at, fixed: true }; }
      const free = open(d), turn = s => free[(free.indexOf(w.at) + s + free.length) % free.length], go = i => i === w.at ? w : Object.assign({}, w, { at: i });
      if (id === 'left' || id === 'right') return go(turn(id === 'left' ? -1 : 1)); if (m[1] === 'p') return free.includes(k) ? go(k) : w;
      const v = S.sign[id]; if (!v || !d.keys.includes(v)) return w;
      if (w.step === 1) return w.a[w.at] === v ? w : Object.assign({}, w, { a: set(w.a, w.at, v) });
      if (change(w.a, w.b)[w.at] === v) return w; return Object.assign({}, w, { b: w.a[w.at] === v ? null : { i: w.at, k: v } });      // only one bead can differ from the first row: the next change takes the last one back
    },
    main(it, w) {
      const d = it.data; if (!made(d)) { const n = w.side.filter(s => s === null).length; return { label: 'Check', ready: !n, final: true, why: `${Num[n]} ${n === 1 ? 'row has' : 'rows have'} no side yet.` }; }
      return w.step === 1 ? { label: 'Next', ready: w.a !== d.card, final: false, why: 'Change your row first.' } : { label: 'Check', ready: !!w.b, final: true, why: 'Change one bead on the second row.' };
    },
    value: (it, w) => made(it.data) ? [w.a, w.b ? change(w.a, w.b) : null] : w.side.slice(),
    fill(it, a) { const d = it.data; if (!made(d)) return { side: a.slice(), at: null }; const b = a[1] ? between(a[0], a[1]) : null; return { a: a[0], b, step: 2, at: b ? b.i : open(d)[0] }; },
    judge(it, a) {
      const d = it.data; if (!made(d)) return { right: a.length === d.news.length && a.every((s, i) => s !== null && !!s === goes(d, d.news[i])) };
      const b = a[1] && between(a[0], a[1]); return { right: !!b && !d.lock.includes(b.i) && a[0].length === d.card.length && d.lock.every(i => a[0][i] === d.card[i]) && goes(d, a[0]) && !goes(d, a[1]) };
    },
    /** Two pairs of rows count as the same if both are right, or if both come from the rule behind the wrong door. */
    same(it, a, b) { if (!made(it.data)) return TR.same(a, b); const x = P.judge(it, a).right, y = P.judge(it, b).right; if (x || y) return x && y; const q = it.data.door && rule(it.data.door); return TR.same(a, b) || (!!q && says(it.data, q.t, a) && says(it.data, q.t, b)); },
    keys(it, w) {
      if (!made(it.data)) { const k = { ArrowLeft: 'in', ArrowRight: 'out' }; it.data.news.forEach((_, i) => { k[i + 1] = 'pick' + i; }); return k; }
      const k = { ArrowLeft: 'left', ArrowRight: 'right' }; [...it.data.keys].forEach((s, i) => { k[i + 1] = S.key(s); k[s] = S.key(s); }); return k;
    },

    run(it, a, w) {
      const d = it.data, g = geometry(d, last), L = inOrder(d), q = reason(it, a), build = made(d), steps = [], show = (x, o) => face(d, g, x.c, g.cw - 3, g.h - 3, o), own = x => ({ mine: true, rule: q.r, yes: Y.fits(q.r, x.c) }), true_ = c => ({ rule: d.rule, yes: goes(d, c) });
      if (q.end === 'right') {
        steps.push({ at: 'cap', show: caption(cap(Y.tell(d.rule)) + '.', 'real'), ok: true, t: 0 });
        L.forEach(x => steps.push({ at: x.id, show: show(x, true_(x.c)), ok: true, t: +x.id[1] }));
        if (build) [0, 1].forEach(k => steps.push({ at: k ? 'b' : 'a', show: face(d, g, a[k], g.mw - 3, g.hn - 3, Object.assign(true_(a[k]), { ok: true, big: true })), ok: true, t: 'm' + k }));
        else d.news.forEach((c, k) => steps.push({ at: 'n' + k, show: face(d, g, c, g.cw - 3, g.hn - 3, Object.assign(true_(c), { ok: true })), ok: true, t: 'n' + k }));
        return { end: 'right', say: d.right, steps, work: Object.assign(P.fill(it, a), { done: true }) };
      }
      // a first row that doesn't go in is the first thing to change; if it does, only the copy is open
      const off = build ? !goes(d, a[0]) ? 0 : 1 : -1, back = build && off === 0 ? { work: { a: a[0], b: w && w.b || between(a[0], a[1]), step: 1, at: w && w.at !== undefined ? w.at : P.start(it).at } } : {};
      const wrong = build ? [] : a.map((x, i) => !!x !== goes(d, d.news[i]) ? i : -1).filter(i => i >= 0), part = off ? 'The second one still goes in.' : 'The first one stays out.';
      if (q.end === 'none') {
        if (build) return Object.assign({ end: 'none', say: `${part} No simple rule that fits says otherwise.`, steps: [{ at: 'cap', show: caption(part, 'real'), ok: false }, { at: off ? 'b' : 'a', show: null, ok: false }] }, back);
        const n = wrong.length; return { end: 'none', say: `No simple rule that fits the rows above says that. ${Num[n]} ${isare(n)} off.`, steps: [{ at: 'cap', show: caption(n > 1 ? `${Num[n]} new rows are on the wrong side.` : 'This one is on the wrong side.', 'real'), ok: false }].concat(n > 1 ? [] : [{ at: 'n' + wrong[0], show: null, ok: false }]) };
      }
      const name = q.end === 'heavier' && !q.talk ? '' : Y.tell(q.r), upto = q.end === 'heavier' ? L.length : q.stop, from = Math.max(0, upto - 6);
      if (name) { steps.push({ at: 'cap', show: caption(`${q.end === 'heavier' ? 'This fits, too' : 'One rule that says so'}: <b>${name}</b>.`, 'own'), ok: true, t: 'cap' }); L.slice(from, upto).forEach((x, i) => steps.push({ at: x.id, show: show(x, Object.assign(own(x), { ok: true })), ok: true, t: 's' + i })); }
      if (q.end === 'heavier') return Object.assign({ end: 'heavier', say: 'That fits too. A simpler rule gives something else.', steps }, back);
      const x = L[q.stop];
      if (build) steps.push({ at: 'cap', show: caption(part, 'real'), ok: false, t: 'end' }, { at: off ? 'b' : 'a', show: null, ok: false, t: 'end' });
      steps.push({ at: x.id, show: show(x, own(x)), ok: false, t: 'end' });
      return Object.assign({ end: 'breaks', say: `“${cap(name)}”? But this one ${x.t ? 'is in' : 'stays out'}.`, steps }, back);
    },
    tell(it) {
      const d = it.data, g = geometry(d, last), steps = [], o = c => ({ rule: d.rule, yes: goes(d, c) }), w = Object.assign(P.fill(it, it.answer), { told: true });
      inOrder(d).forEach(x => steps.push({ at: x.id, show: face(d, g, x.c, g.cw - 3, g.h - 3, o(x.c)), ok: true, t: +x.id[1] }));
      if (made(d)) ['a', 'b'].forEach((id, k) => steps.push({ at: id, show: face(d, g, it.answer[k], g.mw - 3, g.hn - 3, Object.assign(o(it.answer[k]), { ok: true, big: true })), ok: true, t: id }));
      else d.news.forEach((c, k) => steps.push({ at: 'n' + k, show: face(d, g, c, g.cw - 3, g.hn - 3, Object.assign(o(c), { ok: true })), ok: true, t: 'n' + k }));
      return { say: d.why, steps, work: w };
    },
    refuted(it, a) { const q = reason(it, a); return q.end === 'breaks' ? { at: inOrder(it.data)[q.stop].id } : null; },
    why: it => it.data.why,
    words(it, w) {
      const d = it.data, list = l => l.map(c => `[${S.say(c)}]`).join(' '), base = `In: ${list(d.ins)}. Out: ${list(d.outs)}. `;
      if (!made(d)) return base + 'New: ' + d.news.map((c, i) => `${i + 1} [${S.say(c)}] ${w.side[i] === null ? 'no side yet' : w.side[i] ? 'in' : 'out'}`).join(', ') + '.';
      return base + `Your row: [${S.say(w.a)}], fixed: bead ${d.lock.map(i => i + 1).join(' and bead ')}. ` + (w.step === 2 ? `The copy: [${S.say(change(w.a, w.b))}], ${w.b ? 'one bead changed' : 'nothing changed yet'}.` : '');
    },
    /** States in the middle of a puzzle: half of the rows sent · the copy with one change · after the right answer. */
    looks(it) { const a = it.answer; if (!made(it.data)) return [{ side: a.map((s, i) => i < 2 ? s : null), at: 2 }, Object.assign(P.fill(it, a), { done: true })]; const w = P.fill(it, a); return [{ a: w.a, b: null, step: 1, at: w.at }, { a: w.a, b: null, step: 2, at: w.at }, Object.assign(P.fill(it, a), { done: true })]; },
    thumb(it, box) {
      const d = it.data, more = made(d) ? [[it.answer[0]], [it.answer[1]]] : [d.news.filter((_, i) => it.answer[i]), d.news.filter((_, i) => !it.answer[i])], p = Math.min(14, 72 / d.n), side = (l, own, x) => own.slice(0, 1).concat(l).slice(0, 3).map((c, k) => S.beads(c, { p, d: p - 1.5, x: x + 39 - p * c.length / 2, y: 21 + k * 20 })).join('');
      return `<svg viewBox="0 0 160 72" width="${box.w}" height="${box.h}" aria-hidden="true"><rect x="1" y="1" width="77" height="70" rx="8" fill="none" stroke="currentColor" stroke-width="1.8"/><text x="39" y="10" font-size="7.500" font-weight="700" text-anchor="middle">IN</text><text x="121" y="10" font-size="7.500" font-weight="700" text-anchor="middle">OUT</text>${side(d.ins, more[0], 1)}${side(d.outs, more[1], 82)}</svg>`;
    }
  });
})();
