/* The cheapest way: a map with stops and prices on the lines. The player taps from stop to stop; the walker then goes that way and pays.
   item.data = {
     n      [[x, y]]            stops, in per cent of the map. 0 is where the walker stands; the others are A, B, C … in reading order, the goal has a flag
     e      [[a, b, price, o]]  lines, at most one between two stops. o: one: only from a to b · lock: 1 or 2, needs that key · blue: costs 1 with the ticket · mud: so much dearer after every use · tram: 1 or 2, its colour
     goal   the stop with the flag, or −1: it ends as soon as every letter is delivered
     things [[stop, what]]      key1 · key2 · ticket · parcel · piano · letter. Whoever comes by takes it. need: a mask of those that must be there at the end
     heavy  with the piano every line costs so many times its price · free: every so-manieth line costs nothing · weak: a number is how much a bridge can carry, and the weakest one counts
     gift   the dearest line of the way costs nothing · change: so much more for every change of colour
     best   the price of the cheapest way (or the most tons). rule, why: sentences
   }
   An answer is the list of stops, the start included: [0, 3, 5]. Right is every way that costs `best`.
   What the run changes is drawn in per cent of the map, because run() gets no box; lines, tags and arrows are drawn once in plate(). */
(function () {
  'use strict';
  const TR = globalThis.TR, f1 = x => Math.round(x * 10) / 10, f2 = x => Math.round(x * 100) / 100, LONG = 14;
  const list = l => l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' and ' + l[l.length - 1];

  /* ---------- walking. A state is { at, got: things taken (a mask), n: lines walked, use: how often each brown line was used, four bits each (at most five brown lines), top: the dearest line so far, last: the colour of the last one } ---------- */
  const maps = new WeakMap();
  function map(d) {
    let M = maps.get(d); if (M) return M;
    const near = d.n.map(() => []); d.e.forEach(([a, b, , o], k) => { near[a].push([b, k]); if (!o || !o.one) near[b].push([a, k]); });
    const bit = what => d.things.reduce((m, t, i) => t[1] === what ? m | 1 << i : m, 0), mud = {}; let j = 0; d.e.forEach((e, k) => { if (e[3] && e[3].mud) mud[k] = 4 * j++; });
    M = { near, mud, here: d.n.map((_, i) => d.things.reduce((m, t, q) => t[0] === i ? m | 1 << q : m, 0)), key: [0, bit('key1'), bit('key2')], ticket: bit('ticket'), piano: bit('piano') }; maps.set(d, M); return M;
  }
  const first = d => ({ at: 0, got: map(d).here[0], n: 0, use: 0, top: 0, last: 0 });
  /** One line further: what the line costs (`show`) and what the bill grows by (`pay`; with a gift the dearest line so far is taken off). Null if this line can't be walked now. */
  function step(d, s, to, k) {
    const M = map(d), e = d.e[k], o = e[3]; let pay = e[2], use = s.use, last = s.last;
    if (o) { if (o.tram) { if (last && last !== o.tram) pay += d.change; last = o.tram; } if (o.lock && !(s.got & M.key[o.lock])) return null; if (o.mud) { pay += o.mud * (use >> M.mud[k] & 15); use += 1 << M.mud[k]; } if (o.blue && s.got & M.ticket) pay = 1; }
    if (s.got & M.piano) pay *= d.heavy; if (d.free && (s.n + 1) % d.free === 0) pay = 0;
    return { show: pay, pay: d.gift ? Math.min(pay, s.top) : pay, s: { at: to, got: s.got | M.here[to], n: s.n + 1, use, top: d.gift ? Math.max(s.top, pay) : 0, last } };
  }
  const done = (d, s) => (s.got & d.need) === d.need && (d.goal < 0 || s.at === d.goal);
  /** Where the walker can go from here: [[stop, line]]. Nowhere once the task is done. */
  const next = (d, s) => done(d, s) ? [] : map(d).near[s.at].filter(([to, k]) => step(d, s, to, k));
  /** The way, line by line: { legs: [{ k, from, to, pay: what it costs, add: what the bill grows by }], s, total, done } or null if a line is missing. */
  function walk(d, way) {
    let s = first(d), total = d.weak ? 99 : 0; const legs = [], states = [s]; if (!Array.isArray(way) || way[0] !== 0) return null;
    for (let i = 1; i < way.length; i++) { const x = next(d, s).find(q => q[0] === way[i]); if (!x) return null; const g = step(d, s, x[0], x[1]); legs.push({ k: x[1], from: s.at, to: x[0], pay: g.show, add: g.pay }); total = d.weak ? Math.min(total, g.pay) : total + g.pay; s = g.s; states.push(s); }
    return { legs, s, states, total, done: done(d, s) };
  }
  /** The way on the screen. A way of another map (an old save) is not one: then the walker stands at the house. */
  const here = (d, w) => walk(d, w.way) || walk(d, [0]);
  /* A state as one number, for the search: stop 4 bits, things 5, lines walked (modulo free) or the last colour 2, brown lines or the dearest line the rest. */
  const pack = (d, s) => s.at | s.got << 4 | (d.free ? s.n % d.free : s.last) << 9 | (d.gift ? s.top : s.use) << 11;
  /** What is still to pay from here at best (or the most tons that get through), and one way that does it. goal and need: other wishes than those of the puzzle. */
  function rest(d, from, goal = d.goal, need = d.need) {
    const M = map(d), start = pack(d, from), back = new Map(), way = k => { const w = []; for (; k !== start; k = back.get(k)) w.push(k & 15); return w.reverse(); }, home = k => (k >> 4 & need) === need && (goal < 0 || (k & 15) === goal);
    if (d.weak) { const best = new Map([[start, 99]]), shut = new Set(); for (;;) { let k = -1, w = -1; for (const [q, v] of best) if (v > w && !shut.has(q)) { k = q; w = v; } if (k < 0) return { cost: -1, way: null }; if (home(k)) return { cost: w, way: way(k) }; shut.add(k); for (const [to, e] of M.near[k & 15]) { const v = Math.min(w, d.e[e][2]), q = to; if (!best.has(q) || best.get(q) < v) { best.set(q, v); back.set(q, k); } } } }
    const best = new Map([[start, 0]]), q = [[start]], free = d.free || 0;
    for (let v = 0; v < q.length && v < 160; v++) if (q[v]) for (let i = 0; i < q[v].length; i++) {
      const k = q[v][i]; if (best.get(k) !== v) continue; if (home(k)) return { cost: v, way: way(k) }; const got = k >> 4 & 31, n = k >> 9 & 3, use = k >>> 11, near = M.near[k & 15];
      for (let j = 0; j < near.length; j++) {
        const to = near[j][0], e = d.e[near[j][1]], o = e[3]; let pay = e[2], u = use, m = free ? (n + 1) % free : 0;
        if (o) { if (o.tram) { if (n && n !== o.tram) pay += d.change; m = o.tram; } if (o.lock && !(got & M.key[o.lock])) continue; if (o.mud) { const b = M.mud[near[j][1]], t = use >> b & 15; if (t > 5) continue; pay += o.mud * t; u += 1 << b; } if (o.blue && got & M.ticket) pay = 1; }
        if (got & M.piano) pay *= d.heavy; if (free && n === free - 1) pay = 0; if (d.gift) { const t = pay; pay = Math.min(t, use); u = Math.max(t, use); } const z = to | (got | M.here[to]) << 4 | m << 9 | u << 11, c = v + pay, was = best.get(z);
        if (was === undefined || was > c) { best.set(z, c); back.set(z, k); (q[c] = q[c] || []).push(z); }
      }
    }
    return { cost: 999, way: null };
  }
  const solve = d => { const x = rest(d, first(d)); return { best: x.cost, way: x.way && [0].concat(x.way) }; };
  /** How many lines of this way a best way can share: the number of the stop where the better one goes elsewhere. */
  function fork(d, way) {
    const W = walk(d, way); let paid = d.weak ? 99 : 0, at = 0;
    for (let i = 0; i < W.states.length; i++) { if (i) paid = d.weak ? Math.min(paid, W.legs[i - 1].pay) : paid + W.legs[i - 1].add; const x = rest(d, W.states[i]), all = d.weak ? Math.min(paid, x.cost) : paid + x.cost; if (all === d.best) at = i; else break; }
    return at;
  }

  /* ---------- pictures: around (0, 0), 40 units across ---------- */
  const svg = (inner, cls, box) => `<svg class="${cls || ''}" viewBox="${box || '-20 -20 40 40'}" aria-hidden="true">${inner}</svg>`;
  const THING = {
    house: '<path class="in" d="M-11 11V-2L0-12 11-2v13Z"/><path class="ink" d="M-14 0 0-13 14 0"/><path class="ink" d="M-3 11V3h6v8"/>',
    flag: '<path class="flag" d="M-7-13 12-7-7-1Z"/><path class="ink" d="M-7-14v28M-12 14h11"/>',
    key1: '<circle class="ink fat" cx="-6" r="5.500"/><path class="ink fat" d="M-.500 0H13M8 0v5M13 0v5"/>',
    key2: '<path class="ink fat two" d="M-12-5.500h11v11h-11ZM-1 0H13M8 0v5M13 0v5"/>',
    ticket: '<path class="in blue" d="M-14-8h28v5a3 3 0 0 0 0 6v5h-28V3a3 3 0 0 0 0-6Z"/><path class="pale" d="M-6-3H6M-6 2H3"/>',
    parcel: '<path class="in box" d="M-11-9h22v19h-22Z"/><path class="ink" d="M-11-3h22M0-9v19"/><path class="ink" d="M0-9c-7-7-8 0 0 0 8 0 7-7 0 0"/>',
    letter: '<path class="in" d="M-13-8h26V9h-26Z"/><path class="ink" d="M-13-8 0 2 13-8"/>',
    piano: '<path class="ink" d="M-13 6v8M13 6v8"/><path class="in dark" d="M-14-13h28V1h-28Z"/><path class="in" d="M-17 0h34v7h-34Z"/><path class="black" d="M-11 .800v3.400M-5 .800v3.400M1 .800v3.400M11 .800v3.400"/><path class="note" d="M-3-4v-6l7-1.500v6"/><circle class="head" cx="-4.500" cy="-3.800" r="1.900"/><circle class="head" cx="2.500" cy="-5.300" r="1.900"/>'
  };
  const LOCK = c => `<path class="ink" d="M-4-1v-4c0-6 8-6 8 0v4"/>${c === 2 ? '<path class="in two" d="M-7-1H7V9H-7Z"/>' : '<circle class="in one" cy="3.500" r="7"/>'}<path class="ink" d="M0 2v4"/>`;
  /** The walker. In front of a cart when there is something heavy, on two wheels' worth of lorry for the bridges. */
  function walker(d, s) {
    if (d.weak) return svg('<path class="in lorry" d="M-19-12H5V7h-24Z"/><path class="in" d="M5-6h7l6 7v6H5Z"/><circle class="tyre" cx="-11" cy="8" r="4"/><circle class="tyre" cx="10" cy="8" r="4"/>', 'routes-fig wide');
    const has = map(d).piano & s.got;
    return svg(`${has ? `<g transform="translate(15 3) scale(.72)">${THING.piano}</g>` : ''}<path class="in coat" d="M-8 10c0-12 3-15 8-15s8 3 8 15Z"/><path class="ink" d="M-3.500 10v7M3.500 10v7"/><circle class="in" cy="-10" r="6"/><path class="hat" d="M-9-12.500c5-2 13-2 18 0M-5-13.500c0-6 10-6 10 0Z"/>`, 'routes-fig');
  }
  const SIGN = { ok: 'M-4.500 .5-1.200 4 5-4', turn: 'M-1-5c5-2 7 5 1.500 5.500V3M.5 5.500v.1' };
  const sign = (k, left) => `<i class="routes-sign ${k}${left ? ' left' : ''}"><svg viewBox="-8 -8 16 16" aria-hidden="true"><path d="${SIGN[k]}"/></svg></i>`;

  /* ---------- the map ---------- */
  /** The side of a stop where the walker stands and the thing lies: where no line leaves, no price is hidden and the map doesn't end. A direction [across, down]. */
  const sides = new WeakMap(), AROUND = [[0, -1, 0], [0.71, -0.71, 4], [-0.71, -0.71, 4], [1, 0, 8], [-1, 0, 8], [0.71, 0.71, 14], [-0.71, 0.71, 14], [0, 1, 20]], DRAWN = [[296, 272, 36], [366, 483, 48]];
  /** How much of the prices and of the other stops the walker would hide, and how much of the walker the edge of the screen would, on the smallest map and on a phone. */
  function hides(d, k, a, b) {
    let v = 0; const [w, h] = d.weak ? [0.47, 0.3] : [0.22, 0.42], over = (p, r, q, t) => Math.max(0, Math.min(p + r, q + t) - Math.max(p - r, q - t));
    for (const [W, H, u] of DRAWN) {
      const x = d.n[k][0] * W / 100 + u * a * 0.84, y = d.n[k][1] * H / 100 + u * b * 0.84, on = (X, Y, r, t) => over(x, u * w, X, r) * over(y, u * h, Y, t) / (4 * r * t);
      for (const [p, q, , o] of d.e) v += on((d.n[p][0] + d.n[q][0]) * W / 200, (d.n[p][1] + d.n[q][1]) * H / 200, 11 + (o && (o.lock || o.one) ? 8 : 0) + (o && o.mud ? 9 : 0), 10.5);
      v += (Math.max(0, u * w - x - 8, x + u * w - W - 8) / w + Math.max(0, u * h - y - 8, y + u * h - H - 8) / h) / u;
      d.n.forEach((p, i) => { if (i !== k) v += on(p[0] * W / 100, p[1] * H / 100, u * 0.45, u * 0.45); });
    }
    return v;
  }
  function side(d, i) {
    let l = sides.get(d); if (!l) {
      l = d.n.map(([x, y], k) => {
        const away = d.e.filter(e => e[0] === k || e[1] === k).map(e => d.n[e[0] === k ? e[1] : e[0]]).map(q => Math.atan2((q[1] - y) * 1.1, q[0] - x));
        return AROUND.map(([a, b, less]) => {
          const t = Math.atan2(b, a), gap = Math.min(90, ...away.map(v => { const z = Math.abs(v - t) % (2 * Math.PI); return Math.min(z, 2 * Math.PI - z) * 57.3; }));
          return [gap - less - 300 * hides(d, k, a, b), a, b];
        }).sort((p, q) => q[0] - p[0])[0].slice(1);
      }); sides.set(d, l);
    }
    return l[i];
  }
  const LETTER = i => 'ABCDEFGHI'[i - 1];
  const letters = d => { const o = {}; let k = 0; d.n.forEach((p, i) => { if (i && i !== d.goal) o[i] = LETTER(++k); }); return o; };
  const name = (d, i) => i === 0 ? 'the house' : i === d.goal ? 'the flag' : letters(d)[i];
  const pos = (d, i, w) => `left:calc(${d.n[i][0]}% - var(--${w || 'u'})/2);top:calc(${d.n[i][1]}% - var(--${w || 'u'})/2)`;
  /** What stands in a stop. s: the walker's state (things that were taken are gone), mark: a sign after the run. */
  function stop(d, i, s, mark) {
    const t = d.things.findIndex(q => q[0] === i), there = t >= 0 && !(s && s.got >> t & 1), what = t >= 0 ? d.things[t][1] : null;
    return (i === d.goal ? svg(THING.flag, 'routes-ico') : i === 0 ? svg(THING.house, 'routes-ico') : `<b>${letters(d)[i]}</b>`) + (what ? `<span class="routes-thing${there ? '' : ' gone'}" style="left:calc(50% + var(--u)*${f2(side(d, i)[0] * 0.56)} - var(--u)*.37);top:calc(50% + var(--u)*${f2(side(d, i)[1] * 0.56)} - var(--u)*.37)">${svg(THING[what])}</span>` : '') + (mark ? sign(mark, side(d, i)[0] > 0) : '');
  }
  const trail = (d, way) => { const n = {}; for (let i = 1; i < way.length; i++) { const k = [way[i - 1], way[i]].sort((a, b) => a - b).join('-'); n[k] = (n[k] || 0) + 1; } return `<svg class="routes-lines" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${Object.entries(n).map(([k, c]) => { const [a, b] = k.split('-').map(i => d.n[i]); return `<path class="trail${c > 1 ? ' twice' : ''}" d="M${a[0]} ${a[1]}L${b[0]} ${b[1]}"/>${c > 1 ? `<path class="split" d="M${a[0]} ${a[1]}L${b[0]} ${b[1]}"/>` : ''}`; }).join('')}</svg>`; };
  const me = (d, s) => `<div class="routes-me" data-k="me" style="left:calc(${d.n[s.at][0]}% + var(--u)*${f2(side(d, s.at)[0] * 0.84)} - var(--m)/2);top:calc(${d.n[s.at][1]}% + var(--u)*${f2(side(d, s.at)[1] * 0.84)} - var(--m)/2)">${walker(d, s)}</div>`;
  /* The direction of a one-way line stands in its price: beside it there is no room on a short line. */
  const DIR = '<svg class="routes-dir" viewBox="-9 -9 18 18" aria-hidden="true"><path d="M-8-7 8 0-8 7-4 0Z"/></svg>';
  const tag = (d, k, pay) => { const [a, b, p, o] = d.e[k], left = d.n[b][0] < d.n[a][0]; return `${o && o.one && left ? DIR : ''}${o && o.lock ? svg(LOCK(o.lock), 'routes-lock', '-9 -11 18 22') : ''}<b>${pay === undefined ? p : pay}</b>${o && o.mud ? `<small>+${o.mud}</small>` : ''}${o && o.one && !left ? DIR : ''}`; };
  function plate(item, w, box) {
    const d = item.data, W = here(d, w), way = W.done || W.legs.length ? w.way : [0], s = W.s, bw = Math.min(box.w, 470), bh = Math.max(272, Math.min(box.h, bw * 1.32, 560)), u = Math.round(TR.clamp(Math.min(bw / 3, bh / 4) * 0.42, 36, 48)), P = i => [d.n[i][0] * bw / 100, d.n[i][1] * bh / 100], can = next(d, s).map(x => x[0]);
    const kind = o => o ? [o.blue ? 'blue' : '', o.mud ? 'mud' : '', o.tram ? 'tram' + o.tram : '', o.lock ? 'lock' + o.lock : ''].join(' ') : '', line = (k, c) => { const [a, b, , o] = d.e[k], A = d.n[a], B = d.n[b]; return `<path class="${c} ${kind(o)}" d="M${A[0]} ${A[1]}L${B[0]} ${B[1]}"/>`; };
    const angle = (a, b) => { const [x, y] = P(a), [X, Y] = P(b); return f1(Math.atan2(Y - y, X - x) * 180 / Math.PI); };
    const all = d.e.map((e, k) => k), arrows = d.e.map(([a, b, , o]) => { if (!o || !o.one) return ''; const [x, y] = P(a), [X, Y] = P(b), t = angle(a, b), n = Math.hypot(X - x, Y - y); if (n < u + 92) return ''; const q = [(u / 2 + 12) / n, 1 - (u / 2 + 12) / n]; return q.map(v => `<path class="arrow" transform="translate(${f1(x + (X - x) * v)} ${f1(y + (Y - y) * v)}) rotate(${t})" d="M-8-6.500 8 0-8 6.500-4 0Z"/>`).join(''); }).join('');
    const tags = d.e.map(([a, b, , o], k) => { const A = d.n[a], B = d.n[b]; return `<span class="routes-tag ${kind(o)}" data-at="t${k}" style="${o && o.one ? `--a:${angle(a, b)}deg;` : ''}left:${f1((A[0] + B[0]) / 2)}%;top:${f1((A[1] + B[1]) / 2)}%">${tag(d, k)}</span>`; }).join('');
    const stops = d.n.map((p, i) => { const on = way.includes(i), here = s.at === i, ok = can.includes(i) || (here && way.length > 1), t = d.things.find(q => q[0] === i), lab = `${i === 0 ? 'House' : i === d.goal ? 'Flag' : letters(d)[i]}${t ? ', ' + WORD[t[1]] : ''}${here ? way.length > 1 ? ', you are here, tap to go back one' : ', you are here' : ''}`; return `<button class="routes-s${i === 0 ? ' home' : ''}${i === d.goal ? ' goal' : ''}${on ? ' on' : ''}${here ? ' here' : ''}${t && t[1] === 'letter' ? ' post' : ''}" data-do="s${i}" data-at="s${i}"${ok ? '' : ' disabled'} aria-label="${lab}" style="${pos(d, i)}">${stop(d, i, s)}</button>`; }).join('');
    return `<div class="routes-map" style="--u:${u}px;--m:${Math.round(u * 0.98)}px;width:${Math.round(bw)}px;height:${Math.round(bh)}px">${hills(d)}<svg class="routes-lines" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${all.map(k => line(k, 'rim')).join('')}${all.map(k => line(k, 'road')).join('')}</svg><div class="routes-l" data-at="trail">${trail(d, way)}</div><svg class="routes-lines" viewBox="0 0 ${Math.round(bw)} ${Math.round(bh)}" aria-hidden="true">${arrows}</svg>${tags}${stops}<div class="routes-l" data-at="me">${me(d, s)}</div></div>`;
  }
  /** Contour lines behind the map. They mean nothing and say so by being faint. */
  function hills(d) {
    const r = TR.rng('hills' + d.n.join()), o = []; for (let i = 0; i < 2; i++) { const x = r.range(15, 85), y = r.range(12, 88), k = 7; const ring = Array.from({ length: k }, () => 0.75 + r() * 0.5); for (const q of [9, 16, 24]) { const p = ring.map((v, j) => { const a = j / k * 2 * Math.PI; return [x + Math.cos(a) * q * v, y + Math.sin(a) * q * v * 0.9]; }), m = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2].map(f1).join(' '); o.push(`<path d="M${m(p[k - 1], p[0])}${p.map((c, j) => `Q${c.map(f1).join(' ')} ${m(c, p[(j + 1) % k])}`).join('')}Z"/>`); } }
    return `<svg class="routes-hills" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${o.join('')}</svg>`;
  }
  const WORD = { key1: 'the round key', key2: 'the square key', ticket: 'the ticket', parcel: 'a parcel', letter: 'waits for a letter', piano: 'the piano' };
  const purse = (d, text, size = text.length) => `${svg(d.weak ? '<path class="in" d="M-13 10-9-7H9l4 17Z"/><path class="ink" d="M-4-7c0-7 8-7 8 0"/>' : '<path class="in box" d="M-12-4c-3 16 27 16 24 0l-7-5H-5Z"/><path class="ink" d="M-7-14c4 3 10 3 14 0l-3 5h-8Z"/>', 'routes-purse')}<b${size > 15 ? ` style="font-size:${Math.max(0.68, 15.5 / size).toFixed(2)}em"` : ''}>${text}</b>`;
  /* What the walker says at the end of the way: about the way, never about the player. */
  const QUIP = {
    right: ['“Enough left for an ice cream.”', '“My feet say thank you.”', '“I will tell nobody about this way.”', '“Cheap, and a nice view.”', '“I could do that every day.”', '“My purse is still heavy. Lovely.”'],
    dear: ['“My purse feels light.”', '“There goes the ice cream.”', '“Nice view. Bad price.”', '“I know a shoe shop that is cheaper.”', '“That was an expensive walk.”'],
    piano: ['“It rolls. It even plays a little.”', '“Never again up a hill.”', '“I should have learnt the flute.”'],
    strong: ['“Not one crack. I listened.”', '“The bridges did not even cough.”', '“That was the quiet way.”'], crack: ['“I heard a crack.”', '“The last one looked thin.”', '“We had to leave the sofa behind.”'],
    letters: ['“Everybody waved. Even the dog.”', '“All gone. The bag is so light.”']
  };
  const quip = (item, right) => { const d = item.data, l = d.weak ? right ? QUIP.strong : QUIP.crack : !right ? QUIP.dear : d.heavy ? QUIP.piano : d.goal < 0 ? QUIP.letters : QUIP.right; return l[TR.hash(item.idea + item.seed) % l.length]; };
  const talk = (words, mood) => `<span class="routes-face">${TR.truth.person({ hair: 'bob', col: 3, has: ['hat'] }, mood || null, true)}</span><p>${words}</p>`;
  const tools = (item, w) => { const d = item.data; return `<div class="routes-tools"><div class="routes-rule${w.way.length < 2 ? ' now' : ''}" data-at="talk">${talk(d.rule)}</div><div class="routes-row"><div class="routes-sum" data-at="sum">${purse(d, d.weak ? 'Tons: ?' : 'You pay: ?')}</div><button class="key routes-anew" data-do="anew"${w.way.length > 1 ? '' : ' disabled'}>Start again</button></div></div>`; };

  /* ---------- the run: the walker goes the player's way and pays ---------- */
  function go(d, way, right) {
    const W = walk(d, way), o = [], paid = []; let total = d.weak ? 99 : 0; const gift = () => { const i = paid.indexOf(Math.max(...paid)); return purse(d, `${paid.map((p, j) => j === i ? `<s>${p}</s><i>free</i>` : p).join('+')} = ${total}`, paid.join('+').length + 9); };      // the dearest line so far is struck out
    W.legs.forEach((g, i) => {
      const s = W.states[i + 1], t = 'l' + i, before = W.states[i]; paid.push(g.pay); total = d.weak ? Math.min(total, g.pay) : total + g.add;
      o.push({ at: 'trail', show: trail(d, way.slice(0, i + 2)), ok: true, t }, { at: 'me', show: me(d, s), ok: true, t }, { at: 'sum', show: d.gift ? gift() : purse(d, d.weak ? `Tons: ${total}` : !i ? String(total) : `${paid.length > 8 ? '…+' + paid.slice(-3).join('+') : paid.join('+')} = ${total}`), ok: true, t });
      o.push(g.pay !== d.e[g.k][2] ? { at: 't' + g.k, show: tag(d, g.k, g.pay), ok: true, t } : { at: 't' + g.k, ok: true, t });      // the price that is paid now lights up
      if (s.got !== before.got) o.push({ at: 's' + g.to, show: stop(d, g.to, s), ok: true, t });
    });
    if (d.gift) { const k = W.legs.reduce((m, g) => g.pay > m.pay ? g : m).k; o.push({ at: 't' + k, show: tag(d, k, 0), ok: true, t: 'end' }); }      // the free line costs 0 on the map, too
    const z = way[way.length - 1]; if (right) o.push({ at: 's' + z, show: stop(d, z, W.s, 'ok'), ok: true, t: 'end' });
    return { W, steps: o };
  }
  const judge = (item, a) => { const W = walk(item.data, a); return { right: !!W && W.done && W.total === item.data.best }; };
  function run(item, a) {
    const d = item.data, right = judge(item, a).right, { W, steps } = go(d, a, right);
    steps.push({ at: 'talk', show: talk(quip(item, right), right ? 'T' : '?'), ok: true, t: 'end' });
    if (right) return { end: 'right', say: d.weak ? `${W.total} tons get through. No other way takes more.` : `${W.total}. No way is cheaper.`, steps };
    const k = fork(d, a), i = a[k]; steps.push({ at: 's' + i, show: stop(d, i, W.states[k], 'turn'), ok: false, t: 'end' });
    const again = k > 0 && a.filter(x => x === i).length > 1, nth = ['first', 'second', 'third', 'fourth', 'fifth'][a.slice(0, k + 1).filter(x => x === i).length - 1], at = name(d, i);      // a stop that the way passes twice
    return { end: 'breaks', say: again ? `${d.weak ? `${W.total} tons, not ${d.best}. Better: turn off` : `${W.total}. A way for ${d.best} turns off`} the ${nth} time at ${at}.` : (d.weak ? `${W.total} tons get through. Another way takes ${d.best}.` : `${W.total}. There is a way for ${d.best}.`) + ` It turns off ${k ? 'at ' + at : 'at the start'}.`, steps };
  }
  const tell = item => ({ say: item.data.why, steps: go(item.data, item.answer, true).steps, work: { way: item.answer.slice() } });
  function refuted(item, a) { const W = walk(item.data, a); return !W || !W.done || judge(item, a).right ? null : { at: 's' + a[fork(item.data, a)] }; }
  function words(item, w) {
    const d = item.data, W = here(d, w), lines = d.e.map(([a, b, p, o]) => `${name(d, a)} ${o && o.one ? 'to' : 'and'} ${name(d, b)}: ${p}${o ? (o.one ? ', only this way' : '') + (o.lock ? `, a gate for the ${o.lock === 2 ? 'square' : 'round'} key` : '') + (o.blue ? ', blue' : '') + (o.tram ? o.tram === 1 ? ', blue' : ', green' : '') + (o.mud ? `, ${o.mud} more after every use` : '') : ''}`).join('; ');
    return `${d.rule} Lines: ${lines}.${d.things.length ? ' ' + d.things.map(t => `${name(d, t[0]).replace(/^t/, 'T')}: ${WORD[t[1]]}.`).join(' ') : ''} Your way: ${(W.legs.length ? w.way : [0]).map(i => name(d, i)).join(', ')}. You can go to ${list(next(d, W.s).map(x => name(d, x[0]))) || 'nowhere, you have arrived'}.`;
  }
  function thumb(item, b) {
    const d = item.data, h = b.h - 10, w = Math.min(b.w - 10, h * 1.5), X = i => f1((b.w - w) / 2 + d.n[i][0] * w / 100), Y = i => f1(5 + d.n[i][1] * h / 100), on = new Set(item.answer.slice(1).map((q, i) => [item.answer[i], q].sort((x, y) => x - y).join()));
    return `<svg viewBox="0 0 ${b.w} ${b.h}" width="${b.w}" height="${b.h}" class="routes-thumb">${d.e.map(([p, q]) => `<path class="${on.has([p, q].sort((x, y) => x - y).join()) ? 'on' : ''}" d="M${X(p)} ${Y(p)}L${X(q)} ${Y(q)}"/>`).join('')}${d.n.map((p, i) => `<circle class="${i === 0 || i === d.goal ? 'end' : ''}" cx="${X(i)}" cy="${Y(i)}" r="${i === 0 || i === d.goal ? 5 : 3.500}"/>`).join('')}</svg>`;
  }

  TR.place({
    id: 'routes', name: 'The cheapest way', version: 1,
    how: 'Tap the next stop, again and again, until the way is complete. Tap the stop you stand on to go back one. You may use a line more than once and pay each time. “Walk it” shows what your way costs.',
    levels: ['Add up the prices', 'A gift and a gate', 'Something to fetch', 'Is it worth fetching?', 'One-way lines', 'Prices that change'],
    ideas: [], script: {}, controls: () => null, map, walk, next, solve, rest, fork, step, first, done, list, letters, nameOf: name, side, pack,
    start: () => ({ way: [0] }), plate, tools,
    toolsHeight(item, v) { const n = item.data.rule.length, low = v.wide || v.h < 600; return Math.max(low ? 50 : 54, Math.ceil(n / (low ? 31 : 22)) * (low ? 18.6 : 24.2) + 14) + 52 + (item.guide ? 6 : 0); },
    tap(item, w, id) {
      if (id === 'anew') return w.way.length > 1 ? { way: [0] } : w; const i = +id.slice(1), d = item.data, s = here(d, w).s; if (id[0] !== 's' || !(i >= 0)) return w;
      if (i === s.at) return w.way.length > 1 ? { way: w.way.slice(0, -1) } : w;
      return w.way.length <= LONG && next(d, s).some(x => x[0] === i) ? { way: w.way.concat(i) } : w;
    },
    main(item, w) { const d = item.data, s = here(d, w).s, open = d.things.filter((t, i) => d.need >> i & 1 && !(s.got >> i & 1)).map(t => t[1]); return { label: 'Walk it', ready: done(d, s), final: true, why: w.way.length > LONG ? 'That is a long way. Go back or start again.' : open.length && w.way.length > 1 ? open[0] === 'letter' ? 'Some letters are still in your bag.' : open[0] === 'piano' ? 'The piano has to come along.' : 'A parcel is still waiting.' : d.goal < 0 ? 'Tap the next stop.' : 'Tap from stop to stop until you are at the flag.' }; },
    value: (item, w) => w.way.slice(), fill: (item, a) => ({ way: a.slice() }),
    judge, same: (item, a, b) => TR.same(a, b) || (judge(item, a).right && judge(item, b).right), run, tell, refuted, why: item => item.data.why, words, thumb,
    keys(item, w) {
      const d = item.data, s = here(d, w).s, o = {}, [x, y] = d.n[s.at], L = letters(d); for (const i in L) o[L[i].toLowerCase()] = 's' + i;
      for (const [k, dx, dy] of [['ArrowUp', 0, -1], ['ArrowDown', 0, 1], ['ArrowLeft', -1, 0], ['ArrowRight', 1, 0]]) { const c = next(d, s).map(([i]) => { const X = d.n[i][0] - x, Y = (d.n[i][1] - y) * 1.2; return [(X * dx + Y * dy) / Math.hypot(X, Y), i]; }).filter(q => q[0] > 0.6).sort((a, b) => b[0] - a[0])[0]; if (c) o[k] = 's' + c[1]; }
      o['0'] = 'anew'; return o;
    }
  });
})();
