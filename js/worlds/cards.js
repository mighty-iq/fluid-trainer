/* World Cards: a machine that stands open. It is a tower: a number falls in at the top, goes through one card after the other and lies below.
   Used by Do the same, with machines (order.machines) and Two ways, with machines (twoways.machines).

   A card is a string:
     '+1' '+2' '+3' '-1' 'double' 'halve' 'turn' (turn the digits: 30 becomes 3) 'most' (at most 20) 'least' (at least 10) 'ten' (up to a full ten: 17 becomes 20, 20 stays) 'odd' (if odd: +1) 'even' (if even: halve)
     'again'   under 20: back to the top and through all cards once more
     'keep'    a copy goes into the pocket; an older copy is gone            'pocket'   adds what is in the pocket, which is empty then
     'on double' 'off +1'   a card that works only while the lamp is on, or only while it is off
   A feed is [number] or [number, lamp] with lamp 1 (on) or 0 (off). Numbers go from 0 to 999.
   It jams at an odd number that should be halved, at 0 with less than nothing to give, above 999, and when a number would go round for ever.

   path(cards, feed)              { stops, out, jam, laps }. stops: [{ at: 'in' | number of the card | 'pipe' | 'out', x, p: the pocket or null, pi: the card that filled it, used: what the pocket gave here, idle: this card didn't work, lap, jam }]; cards may hold gaps (null)
   out(cards, feed)               the number below, or null if it jams
   book(tray, most, pre, post)    every row of at most `most` cards from this tray, between the cards that are fixed above and below: { rows, fit(runs) → numbers of the rows, agree(list, feed) → what they all make of it, or null }
   name(card) tell(cards) icon(card) say(card)     words and small pictures
   size(n, box, o)                sizes of a tower with n places for this box: { w, h, s, g, b, hop, end, m, pad, cx }
   made(cards, top)               what these cards make of 0 to 60 as a list: -1 where they jam or a number on the way reaches top (100)
   tower(o)                       html of a tower: { z: size, cards, pre, post: fixed cards, they carry a lock, path, k: how far along the path (all of it if it is left out), tap: true if cards can be taken out, id: a word in front of its keys, hue: 'mine' | 'his' | 'new', lamp, look, hint, roof: html that stands on the roof instead of the little ornament, name: a word below, up: true puts it on the roof, wrong, apart: true colours the ball below }. A narrow tower leaves the icons out (slim), a very narrow one the numbers in the windows, too (bare); the ball still shows them as it falls
   ball(x, b, o)                  html of a ball: { cls: words out of new, ask, gone, home, out, copy, drop, jam, k, style }
   tray(list, w, box) tap(list, w, id) keys(list, w)     the lower part and its hand. list: [[card] or ['on' | 'off', [cards]]]; w: { cards: one entry per place, null where it is free, open: null | 'on' | 'off' }
   row(w)                         the cards of a work without the gaps            fill(cards, places) → work
   Every class starts with cards-, also the ones that only say a state (cards-mine, cards-free): in the whole app a bare word like .mine belongs to somebody else's sheet */
(function () {
  'use strict';
  const TR = globalThis.TR, W = TR.worlds.cards = {}, esc = TR.esc, TOP = 999, LAPS = 25, ROUND = 20;

  /* ---------- the cards ---------- */
  const back = x => +[...String(x)].reverse().join('');
  const C = W.cards = {
    '+1': { name: '+1', f: x => x + 1 }, '+2': { name: '+2', f: x => x + 2 }, '+3': { name: '+3', f: x => x + 3 }, '-1': { name: '−1', f: x => x > 0 ? x - 1 : null },
    double: { name: 'double', f: x => 2 * x }, halve: { name: 'halve', f: x => x % 2 ? null : x / 2 }, turn: { name: 'turn the digits', f: back },
    most: { name: 'at most 20', f: x => Math.min(x, 20) }, least: { name: 'at least 10', f: x => Math.max(x, 10) }, ten: { name: 'up to a full ten', f: x => Math.ceil(x / 10) * 10 },
    odd: { name: 'if odd: +1', f: x => x % 2 ? x + 1 : x }, even: { name: 'if even: halve', f: x => x % 2 ? x : x / 2 },
    again: { name: 'under 20: again' }, keep: { name: 'pocket a copy' }, pocket: { name: '+ pocket' }
  };
  const LAMP = { on: ['lamp on', 1], off: ['lamp off', 0] }, parts = c => { const m = /^(on|off) (.+)$/.exec(c); return m ? [m[2], LAMP[m[1]][1], m[1]] : [c, null, null]; };
  W.name = c => { const [id, , when] = parts(c); return when ? `${LAMP[when][0]}: ${C[id].name}` : C[id] ? C[id].name : LAMP[c][0]; };
  W.tell = cards => cards.map(W.name).join(', then ');
  const Up = s => s[0].toUpperCase() + s.slice(1);
  W.quote = cards => `“${Up(W.tell(cards))}”`;

  /* ---------- a number on its way ---------- */
  W.path = function (cards, feed) {
    const [x0, lamp] = feed, stops = [{ at: 'in', x: x0, p: null, lap: 0 }]; let x = x0, p = null, pi = null, laps = 0;
    const jam = (at, why) => { stops.push({ at, x, p, pi, lap: laps, jam: why }); return { stops, out: null, jam: { at, x, why }, laps }; };
    for (let i = 0; i < cards.length; i++) {
      if (!cards[i]) continue; const [id, when] = parts(cards[i]), stop = { at: i, x, p, pi, lap: laps };
      if (when !== null && when !== lamp) { stop.idle = true; stops.push(stop); continue; }
      if (id === 'again') {
        if (x < ROUND) { if (++laps > LAPS || (stops.some(s => s.at === 'pipe' && s.x === x && s.p === p))) return jam(i, 'round'); stops.push({ at: 'pipe', x, p, pi, lap: laps }); i = -1; continue; }
      } else if (id === 'keep') { p = x; pi = i; } else if (id === 'pocket') { if (p !== null) { if (x + p > TOP) return jam(i, 'big'); stop.used = p; x += p; p = null; } } else {
        const y = C[id].f(x); if (y === null) return jam(i, id === 'halve' ? 'odd' : 'none'); if (y > TOP) return jam(i, 'big'); x = y;
      }
      stops.push(Object.assign(stop, { x, p, pi }));
    }
    stops.push({ at: 'out', x, p, pi, lap: laps }); return { stops, out: x, jam: null, laps };
  };
  W.out = (cards, feed) => W.path(cards, feed).out;
  const lists = new Map();
  W.made = function (cards, top) {
    top = top || 100; const key = cards.join() + '|' + top; let l = lists.get(key); if (l) return l; l = new Int16Array(61); const f = cards.map(c => C[c] && C[c].f), plain = f.every(Boolean);      // plain cards need no path, and that is a lot faster
    for (let x = 0; x < 61; x++) { let v = x; if (plain) for (let i = 0; i < f.length && v >= 0; i++) { v = f[i](v); if (v === null || v >= top) v = -1; } else { const p = W.path(cards, [x]); v = p.jam || p.stops.some(s => s.x >= top) ? -1 : p.out; } l[x] = v; }
    if (lists.size > 6000) lists.clear(); lists.set(key, l); return l;
  };

  /* ---------- every row of cards there is ---------- */
  const CODE = Object.keys(C), ON = 32, OFF = 64, books = new Map();
  /** All single cards a tray offers. */
  W.singles = tray => tray.flatMap(([id, vals]) => vals ? vals.map(v => id + ' ' + v) : [id]);
  /** One number through one row, as fast as it goes: -1 if it jams. */
  const quick = (ops, x, lamp) => {
    let p = -1, laps = 0; const n = ops.length;
    for (let i = 0; i < n; i++) {
      let c = ops[i]; if (c >= OFF) { if (lamp) continue; c -= OFF; } else if (c >= ON) { if (!lamp) continue; c -= ON; }
      switch (c) {
        case 0: x++; break; case 1: x += 2; break; case 2: x += 3; break; case 3: if (!x) return -1; x--; break; case 4: x *= 2; break; case 5: if (x & 1) return -1; x >>= 1; break;
        case 6: x = x < 10 ? x : x < 100 ? x % 10 * 10 + (x / 10 | 0) : x % 10 * 100 + (x / 10 | 0) % 10 * 10 + (x / 100 | 0); break;
        case 7: if (x > 20) x = 20; break; case 8: if (x < 10) x = 10; break; case 9: x = Math.ceil(x / 10) * 10; break; case 10: x += x & 1; break; case 11: if (!(x & 1)) x >>= 1; break;
        case 12: if (x < ROUND) { if (++laps > LAPS) return -1; i = -1; } break; case 13: p = x; break; case 14: if (p >= 0) { x += p; p = -1; } break;
      }
      if (x > TOP) return -1;
    }
    return x;
  };
  W.book = function (tray, most, pre, post) {
    pre = pre || []; post = post || []; const key = JSON.stringify([tray, most, pre, post]); let b = books.get(key); if (b) return b;
    const one = W.singles(tray), code = c => { const [id, when] = parts(c); return CODE.indexOf(id) + (when === null ? 0 : when ? ON : OFF); }, a = pre.map(code), z = post.map(code); let last = [[]]; const rows = [];
    for (let n = 1; n <= most; n++) { last = last.flatMap(r => one.map(c => r.concat([c]))); rows.push(...last); }
    const ops = rows.map(r => Uint8Array.from([...a, ...r.map(code), ...z])), cols = new Map();
    const col = (x, lamp) => { const k = x + (lamp ? 1000 : 0); let c = cols.get(k); if (!c) { cols.set(k, c = new Int16Array(rows.length)); for (let i = 0; i < c.length; i++) c[i] = quick(ops[i], x, lamp || 0); } return c; };
    b = {
      rows, col,
      fit(runs) { const cs = runs.map(r => col(r[0], r[2])), out = []; for (let i = 0; i < rows.length; i++) { let ok = true; for (let k = 0; k < cs.length && ok; k++) ok = cs[k][i] === runs[k][1]; if (ok) out.push(i); } return out; },
      agree(list, feed) { const c = col(feed[0], feed[1]); let v = null; for (const i of list) { if (c[i] < 0 || (v !== null && c[i] !== v)) return null; v = c[i]; } return v; }
    };
    if (books.size > 12) books.clear(); books.set(key, b); return b;
  };

  /* ---------- small pictures for the cards ---------- */
  const big = (t, f) => `<text x="12" y="18" text-anchor="middle" font-size="${f || 17}" font-weight="750" class="cards-t">${t}</text>`, dots = (n, x, y) => Array.from({ length: n }, (_, i) => `<circle class="cards-f" cx="${x + (i >> 1) * 6.500}" cy="${y + (i % 2) * 7}" r="2.300"/>`).join('');
  const POUCH = '<path d="M7 9.500h10l2.500 7.500a3.500 3.500 0 0 1-3.300 4.500H7.800A3.500 3.500 0 0 1 4.500 17zM7.500 9.500 6 6h12l-1.500 3.500"/>', BULB = on => `<path class="${on ? 'cards-lit' : ''}" d="M8.500 14.200a5.500 5.500 0 1 1 7 0v2.300h-7z"/><path d="M9.500 20h5"/>${on ? '<path class="cards-rays" d="M3.500 9.500h-2M22.500 9.500h-2M5.800 3.800 4.300 2.300M18.200 3.800l1.500-1.500"/>' : ''}`;
  const ICON = {
    double: () => '<circle cx="5" cy="12" r="2.800" class="cards-f"/><path d="M9.500 12h3M12.500 12c1.500 0 1.500-5 3.500-5M12.500 12c1.500 0 1.500 5 3.500 5"/><circle cx="19" cy="7" r="2.800" class="cards-f"/><circle cx="19" cy="17" r="2.800" class="cards-f"/>',
    halve: () => '<path class="cards-f" d="M11 5.500a6.500 6.500 0 0 0 0 13z"/><path d="M13.500 5.500a6.500 6.500 0 0 1 0 13" stroke-dasharray="2.500 2.500"/><path d="M12.200 2.500v19"/>',
    turn: () => '<path d="M5.500 9.500C7 5 17 5 18.500 9.500M18.500 14.500C17 19 7 19 5.500 14.500"/><path d="M19 5.200v4.500h-4.500M5 18.800v-4.500h4.500"/>',
    most: () => '<path d="M3.500 5.500h17" class="cards-w"/><path d="M12 20.500V9.500M8 13.200l4-4 4 4"/>', least: () => '<path d="M3.500 18.500h17" class="cards-w"/><path d="M12 3.500v11M8 10.800l4 4 4-4"/>',
    ten: () => '<path d="M3 4.500h18" class="cards-w"/><path d="M3.500 20.500h4.500v-4h4.500v-4H17v-4"/>',
    odd: () => dots(3, 6, 8.500) + '<path d="M12.500 16.500v0" />', even: () => dots(4, 8, 8.500),
    again: () => '<path d="M18.500 20.500V8a4.500 4.500 0 0 0-4.500-4.500H9A3.500 3.500 0 0 0 5.500 7v5.500M2.500 9.500l3 3.500 3-3.500"/>',
    keep: () => POUCH + '<path d="M12 11.500v5.500M9.800 15l2.200 2.200 2.200-2.200"/>', pocket: () => POUCH + '<path d="M12 12v6M9 15h6"/>',
    on: () => BULB(true), off: () => BULB(false),
    lock: () => '<path d="M8 10.500V7.500a4 4 0 0 1 8 0v3"/><rect class="cards-f" x="5" y="10.500" width="14" height="10" rx="2.200"/>'
  };
  const svg = (t, cls) => `<svg class="cards-i ${cls || ''}" viewBox="0 0 24 24" aria-hidden="true">${t}</svg>`;
  /** The picture of a card; '' for the plus cards, whose name is picture enough. */
  W.icon = c => { const [id, , when] = parts(c); return when ? svg(ICON[when]()) : ICON[c] ? svg(ICON[c]()) : C[id] && C[id].name.length < 3 ? '' : svg(big(C[id].name)); };
  /** On the tower the bulb says which lamp card it is, so its name is short there. */
  const label = c => { const [id, , when] = parts(c); return when ? `${svg(ICON[when](), 'cards-stay')}<b>${esc(C[id].name)}</b>` : face(c); };
  const face = c => { const t = W.name(c), i = W.icon(c); return `${i}<b${i ? '' : ' class="cards-big"'}>${esc(t)}</b>`; };

  /* ---------- the tower ---------- */
  /** n places. o: { side: room at the side for a pipe or a pocket, most: the widest it may be } */
  W.size = function (n, box, o) {
    o = o || {}; const g = box.h < 280 ? 3 : 5, pad = 5, m = o.side ? 24 : 4, w = Math.min(box.w, o.most || 210);
    const s = Math.floor(TR.clamp((box.h - 2 * pad - (n - 1) * g + 2) / (n + 2) - 1, 34, o.high || 76)), b = Math.floor(TR.clamp(Math.min(s - 8, w * 0.205), 26, 46)), hop = b + 5, end = b + 9, h = hop + 2 * pad + n * s + (n - 1) * g + end;
    return { n, w, h, s, g, b, hop, end, m, pad, cx: w - m - pad - 6 - b / 2 };
  };
  const ROOF = [
    '<path d="M22 0V-9"/><circle cx="22" cy="-12" r="3"/>', '<path d="M18 0v-18l13 5-13 5"/>', '<path d="M14 0v-9h12v9M11-9h18"/>', '<path d="M22 0v-7M12-13h20M15-9.500l7 2.500 7-2.500"/>', '<path d="M12 0c0-13 20-13 20 0M22-10v-5"/>'
  ];
  const px = v => (Math.round(v * 10) / 10) + 'px';
  /** o: { cls, k: its key, size: smaller than b, t: other text, d: delay of its little jump } */
  W.ball = (x, b, o) => { o = o || {}; const t = o.t !== undefined ? o.t : String(x), f = t.length > 2 ? 0.4 : 0.5; return `<span class="cards-ball${(o.cls || '').split(' ').map(c => c && ' cards-' + c).join('')}"${o.k ? ` data-k="${o.k}"` : ''} style="width:${px(b)};height:${px(b)};font-size:${px(b * f)};${o.style || ''}">${esc(t)}</span>`; };
  W.tower = function (o) {
    const z = o.z, slim = z.w - z.m - z.b < 128, thin = z.w - z.m < 122, bare = z.w - z.m < 100, flare = bare ? 3 : 9, all = [...(o.pre || []), ...o.cards, ...(o.post || [])], n = all.length, first = (o.pre || []).length, last = n - (o.post || []).length, r = z.b / 2, id = o.id || 'm', body = 2 * z.pad + n * z.s + (n - 1) * z.g, y = i => z.hop + z.pad + i * (z.s + z.g), mid = i => y(i) + z.s / 2, right = z.w - z.m, P = o.path || null, k = P ? o.k === undefined ? P.stops.length - 1 : o.k : -1, now = P && k >= 0 ? P.stops[k] : null, live = o.k === undefined;
    const spot = at => at === 'in' ? [z.cx, r + 2] : at === 'out' ? [z.cx, z.h - 5 - r] : at === 'pipe' ? [z.w - z.m / 2 - 1, z.hop + 2] : [z.cx, mid(at)];
    /* what stands in the windows: the last number that came by */
    const seen = Array(n).fill(null); if (P) for (let i = 0; i <= k; i++) { const s = P.stops[i]; if (typeof s.at === 'number') seen[s.at] = s; }
    const tube = r * 0.62, loop = all.indexOf('again');
    const pipe = loop < 0 ? '' : `<path class="cards-pipe" d="M${px1(right - z.pad)} ${px1(mid(loop))}H${px1(z.w - z.m / 2 - 6)}q5 0 5-5V${px1(z.hop * 0.62)}q0-7-7-7H${px1(z.cx + r + 6)}"/><path class="cards-pipe cards-tip" d="M${px1(z.cx + r + 12)} ${px1(z.hop * 0.62 - 12)}l-6.500 5 6.500 5"/>`;
    const bulb = o.roof || o.up ? '' : o.lamp === undefined || o.lamp === null ? `<g transform="translate(0 ${z.hop})">${ROOF[(o.look || 0) % ROOF.length]}</g>` : `<g class="cards-bulb${o.lamp ? ' cards-lamp' : ''}" transform="translate(24 ${z.hop - 11})"><path d="M-6 3.500a8 8 0 1 1 12 0V8H-6z"/>${o.lamp ? '<path class="cards-rays" d="M-13-3h-5M13-3h5M-9.500-12l-3.500-3.500M9.500-12l3.500-3.500"/>' : ''}</g>`;
    const back = `<svg class="cards-frame" width="${z.w}" height="${z.h}" viewBox="0 0 ${z.w} ${z.h}" aria-hidden="true">${pipe}<path class="cards-skin" d="M${z.cx - r - flare} 2H${z.cx + r + flare}L${z.cx + tube + 3} ${z.hop}H${z.cx - tube - 3}Z"/><path d="M${z.cx - r - flare - 3} 2H${z.cx + r + flare + 3}"/><rect class="cards-body" x="1" y="${z.hop}" width="${right - 2}" height="${body}" rx="9"/>${bulb}<path class="cards-tube" d="M${z.cx - tube} ${z.hop}V${z.hop + body}M${z.cx + tube} ${z.hop}V${z.hop + body}"/><path d="M${z.cx - r - 9} ${z.h - 12}q0 10 9 10H${z.cx + r}q9 0 9-10"/><path d="${bare ? `M8 ${z.hop + body}V${z.h - 2}M19 ${z.hop + body}V${z.h - 2}M4 ${z.h - 2}H23` : `M14 ${z.hop + body}V${z.h - 2}M36 ${z.hop + body}V${z.h - 2}M8 ${z.h - 2}H42`}"/></svg>`;
    let step = 0; const delay = () => live ? `animation-delay:${step++ * 90}ms` : '';
    const slots = all.map((c, i) => {
      const box = `left:${z.pad + 1}px;top:${y(i)}px;width:${right - 2 - 2 * z.pad}px;height:${z.s}px;padding-right:${bare ? 3 : z.b + 12}px`, fixed = i < first || i >= last, at = i - first, s = seen[i];
      if (!c) return `<span class="cards-slot cards-free${o.hint && at === o.cards.indexOf(null) ? ' cards-next' : ''}" data-at="${id}${i}" style="${box}">${o.hint && at === o.cards.indexOf(null) ? `<small>${esc(slim ? o.hint.replace(/\..*/, '.') : o.hint)}</small>` : ''}</span>`;
      const win = bare ? '' : `<i class="cards-win${s && now && now.at === i ? ' cards-now' : ''}" style="width:${z.b + 4}px;height:${z.b + 4}px;font-size:${px(z.b * (s && s.x > 99 ? 0.36 : 0.44))}">${s && !s.jam ? `<u style="${delay()}">${s.x}</u>` : ''}</i>`, cls = `cards-slot cards-${fixed ? 'stuck' : o.hue || 'mine'}${s && now && now.at === i && !live ? ' cards-now' : ''}${s && s.idle ? ' cards-idle' : ''}`;
      return fixed || !o.tap ? `<span class="${cls}" data-at="${id}${i}" style="${box}">${fixed ? svg(ICON.lock(), 'cards-lock') : ''}${label(c)}${win}</span>` : `<button class="${cls}" data-do="s-${at}" data-k="${id}-${i}-${c}" style="${box}" aria-label="Take out: ${esc(W.name(c))}">${label(c)}${win}</button>`;
    }).join('');
    let balls = '';
    if (now) {
      const place = ([x, yy], b) => `left:${px(x - b / 2)};top:${px(yy - b / 2)};`, copy = z.b * 0.74, cls = `${o.hue === 'new' || o.fresh ? 'new' : ''}${now.jam ? ' jam' : ''}`;
      if (now.used !== undefined) balls += W.ball(now.used, copy, { k: id + 'copy', cls: 'copy', style: place(spot(now.at), copy) }); else if (now.p !== null) balls += W.ball(now.p, copy, { k: id + 'copy', cls: 'copy', style: place([z.w - z.m / 2, mid(now.pi)], copy) });
      const small = now.at === 'pipe' ? z.b * 0.78 : z.b; balls += W.ball(now.x, small, { k: o.ball || id + 'ball', cls: cls + (live ? ' drop' : ''), style: place(spot(now.at), small) + (live ? `animation-delay:${step * 90}ms` : '') });
      if (now.lap > 0) balls += `<small class="cards-laps" style="left:${px(right + 1)};top:${px(z.hop + body + 2)}">${now.lap + (now.at === 'pipe' ? 0 : 1)}×</small>`;
    }
    const roof = (o.roof ? `<span class="cards-roof" style="height:${z.hop - 3}px">${o.roof}</span>` : '') + (o.name ? o.up ? `<small class="cards-name cards-up" style="left:5px;top:0;height:${z.hop - 3}px;width:${px(z.cx - r - flare - 9)}">${esc(o.name)}</small>` : `<small class="cards-name" style="left:46px;top:${px(z.h - z.end)};height:${z.end}px">${esc(o.name)}</small>` : '');
    return `<div class="cards-tower${o.wrong ? ' cards-wrong' : ''}${o.apart ? ' cards-apart' : ''}${slim ? ' cards-slim' : ''}${thin ? ' cards-thin' : ''}${bare ? ' cards-bare' : ''}${z.s < 50 ? ' cards-low' : ''}" style="width:${z.w}px;height:${z.h}px">${back}${roof}${slots}${balls}</div>`;
  };
  const px1 = v => Math.round(v * 10) / 10;

  /* ---------- the hand ---------- */
  W.row = w => w.cards.filter(Boolean);
  W.fill = (cards, places) => ({ cards: Array.from({ length: Math.max(places, cards.length) }, (_, i) => cards[i] || null), open: null });
  const blank = id => `${svg(ICON[id]())}<b>${LAMP[id][0]}: <i class="cards-blank"></i></b>`;
  const cells = (list, w) => {
    const full = !w.cards.includes(null), key = (id, html, label, o) => [id, `<button class="card-btn cards-key${o && o.on ? ' on' : ''}" data-do="${id}"${o && o.off ? ' disabled' : ''}${o && o.on ? ' aria-expanded="true"' : ''} aria-label="${esc(label)}">${html}</button>`];
    if (w.open) return [key('c-' + w.open, blank(w.open), LAMP[w.open][0] + ': choose what it does', { on: true })].concat(list.find(t => t[0] === w.open)[1].map(v => key('v-' + v, face(v), W.name(w.open + ' ' + v))));
    return list.map(([id, vals]) => key('c-' + id, vals ? blank(id) : face(id), vals ? LAMP[id][0] + ': choose what it does' : W.name(id), { off: full }));
  };
  W.tray = (list, w, box) => { const c = cells(list, w), cols = 4, rows = Math.ceil(Math.max(c.length, 8) / cols); return `<div class="cards-tray" style="grid-template:repeat(${rows},minmax(0,1fr))/repeat(${cols},minmax(0,1fr))">${c.map(x => x[1]).join('')}</div>`; };
  /** A new work, or the same one if nothing happened. */
  W.tap = function (list, w, id) {
    const what = id.slice(0, id.indexOf('-')), x = id.slice(id.indexOf('-') + 1), free = w.cards.indexOf(null), put = c => ({ cards: w.cards.map((q, i) => i === free ? c : q), open: null });
    if (what === 's') return w.cards[+x] ? { cards: w.cards.map((q, i) => i === +x ? null : q), open: null } : w;
    if (what === 'c') { if (w.open === x) return { cards: w.cards, open: null }; const t = list.find(c => c[0] === x); return !t || free < 0 ? w : t[1] ? { cards: w.cards, open: x } : put(x); }
    if (what === 'v' && w.open && free >= 0 && list.find(c => c[0] === w.open)[1].includes(x)) return put(w.open + ' ' + x);
    return w;
  };
  W.keys = (list, w) => Object.fromEntries(cells(list, w).map((c, i) => [String(i + 1), c[0]]));
})();
