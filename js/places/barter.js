/* Swap your way: a street of stalls. Every stall swaps some things for others and never back. The player lays a row of visits; then somebody walks it with a cart.
   item.data = {
     kinds  ['egg', 'cup' …]   the things of this puzzle (THING); every list of amounts below is in this order
     have   [6, 0, 0]          what lies in the cart at the start
     stalls [{ i, o, p }]      takes i, gives o (amounts); p: the looks of the keeper
              all: 4           takes everything there is, one `o` for every four things (the junk man) · half: 1   the bridge: half of every pile stays there
              far: 1           stands behind the bridge · more: 1   wants one more after every visit · w: [1, 2]   in a circle: wants any one of these
              hot: 0           gives one more to somebody who comes straight from stall 0 (only in puzzles that are held back)
     goal   'most': as many `wish` as possible · 'get': `need` of it are enough · 'bag': exactly what is in one of `bags` · 'ring': as many people as possible in one circle
     after  { ice: k }: one of these melts after every swap · { goat: k, food: q }: while the goat is there it eats one of the food after every swap
     close  5                  so many swaps, then the market closes
     best   the best value there is; rule, why: sentences
   }
   An answer is the list of visits: [0, 0, 3]. Right is every way with the best value.
   What the run changes is drawn in per cent and in sizes that plate() has set, because run() gets no box. */
(function () {
  'use strict';
  const TR = globalThis.TR, LONG = 14, MANY = 15, range = n => Array.from({ length: n }, (_, i) => i), sum = c => { let s = 0; for (const x of c) s += x; return s; };
  const NUM = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'], num = n => NUM[n] || String(n), cap = s => s[0].toUpperCase() + s.slice(1), NTH = ['', 'first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth', 'eleventh', 'twelfth', 'thirteenth', 'fourteenth'];
  const list = l => l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' and ' + l[l.length - 1], LET = i => 'ABCDEFGHIJ'[i];

  /* ---------- the things: around (0, 0), 40 units across. [one, more, colour group, drawing] ---------- */
  const THING = {
    egg: ['egg', 'eggs', 'w', '<path class="barter-white" d="M0-16.500C8.500-16.500 13.500-3 13.500 3.500A13.500 13 0 0 1-13.500 3.500C-13.500-3-8.500-16.500 0-16.500Z"/><path class="barter-line" d="M-6.500 0C-6-5-4-9-1.500-11"/>'],
    ball: ['ball', 'balls', 'w', '<circle class="barter-white" r="15"/><path class="barter-4" d="M-13.500-6.500A15 15 0 0 1 13.500-6.500C5-2-5-2-13.500-6.500Z"/><path class="barter-line" d="M-13.500 6.500C-5 2 5 2 13.500 6.500"/>'],
    goat: ['goat', 'goats', 'w', '<path class="barter-line" d="M-6-11C-6-17-10-19-14-18M6-11C6-17 10-19 14-18"/><path class="barter-white" d="M-8-7-18-4C-17 1-12 1-9-1ZM8-7 18-4C17 1 12 1 9-1Z"/><path class="barter-white" d="M-9-9C-6-13 6-13 9-9 9 0 6 8 4 11H-4C-6 8-9 0-9-9Z"/><path class="barter-line" d="M-3 11C-3 16 0 19 0 19 0 19 3 16 3 11"/><circle class="barter-eye" cx="-4.500" cy="-3.500" r="1.900"/><circle class="barter-eye" cx="4.500" cy="-3.500" r="1.900"/><path class="barter-line" d="M-2 6.500 0 8 2 6.500"/>'],
    cup: ['cup', 'cups', 'b', '<path class="barter-line" d="M8-6C18-8 18 8 6 7"/><path class="barter-1" d="M-14-11H10L7 13H-11Z"/><path class="barter-pale" d="M-12.500-3H8.500"/>'],
    fish: ['fish', 'fish', 'b', '<path class="barter-1" d="M5 0 14.500-9.500V9.500Z"/><path class="barter-1" d="M-15 0C-9-13 4-13 9 0 4 13-9 13-15 0Z"/><circle class="barter-eye" cx="-7.500" cy="-2.500" r="2.200"/><path class="barter-pale" d="M-1.500-6q3.500 6 0 12"/>'],
    book: ['book', 'books', 'b', '<path class="barter-1" d="M-13 14V-13C-13-16-11-17-9-17H13V11H-9C-12 11-13 12-13 14Z"/><path class="barter-white" d="M-9 11H13V17H-9C-14 17-14 11-9 11Z"/><path class="barter-pale" d="M-6-10H7M-6-4H3"/>'],
    brolly: ['umbrella', 'umbrellas', 'b', '<path class="barter-line" d="M0-2V12C0 19 9 18 8 12"/><path class="barter-1" d="M-18 0C-18-20 18-20 18 0 14-4 9-4 6 0 3-4-3-4-6 0-9-4-14-4-18 0Z"/><path class="barter-line" d="M0-15V-19"/>'],
    ice: ['ice cube', 'ice cubes', 'b', '<path class="barter-iced" d="M-14-8 2-14 15-7V9L-1 16-14 9Z"/><path class="barter-line" d="M-14-8-1-2 15-7M-1-2V16"/><path class="barter-pale" d="M-9 0V5"/>'],
    cake: ['cake', 'cakes', 'o', '<path class="barter-2" d="M-15-1H15V14H-15Z"/><path class="barter-white" d="M-16-1C-16-9 16-9 16-1 16 4 11 4 10.500 1 10 6 4 6 3.500 1.500 3 7-3 7-3.500 1.500-4 5-9 5-9.500 1-10 4-16 4-16-1Z"/><circle class="barter-4" cx="0" cy="-11" r="4.500"/>'],
    drum: ['drum', 'drums', 'o', '<path class="barter-2" d="M-15-7V9C-15 16 15 16 15 9V-7Z"/><path class="barter-pale" d="M-13 10-7-1-1 12 5 0 13 10"/><ellipse class="barter-white" cx="0" cy="-7" rx="15" ry="5.500"/><path class="barter-line" d="M4-9 15-18M-2-8-10-18"/>'],
    nut: ['nut', 'nuts', 'o', '<path class="barter-2" d="M-11-2C-11 9-3 13 0 17 3 13 11 9 11-2Z"/><path class="barter-dark" d="M-14-2C-14-14 14-14 14-2Z"/><path class="barter-line" d="M0-11V-17"/>'],
    sock: ['sock', 'socks', 'o', '<path class="barter-2" d="M-5-17H9V2C9 6 5 9 1 13-4 18-15 14-12 7-10 3-5 3-5-2Z"/><path class="barter-white" d="M-5-17H9V-11H-5Z"/><path class="barter-pale" d="M-5-5H9"/>'],
    apple: ['apple', 'apples', 'g', '<path class="barter-3" d="M0-8C7-14 16-9 15 1 14 11 7 17 0 13-7 17-14 11-15 1-16-9-7-14 0-8Z"/><path class="barter-line" d="M0-8C0-13 2-16 5-18"/><path class="barter-pale" d="M-10-1C-10-4-8-6-6-6.500"/>'],
    pear: ['pear', 'pears', 'g', '<path class="barter-3" d="M0-14C6-14 6-6 9-1 15 9 8 17 0 17-8 17-15 9-9-1-6-6-6-14 0-14Z"/><path class="barter-line" d="M0-14C0-17 2-19 4-19"/><path class="barter-pale" d="M-7 6C-7 3-6 1-5 0"/>'],
    kite: ['kite', 'kites', 'p', '<path class="barter-line" d="M-2 8C-10 11-2 14-10 18"/><path class="barter-4" d="M4-19 17-6 0 10-9-10Z"/><path class="barter-pale" d="M4-19 0 10M-9-10 17-6"/>'],
    flower: ['flower', 'flowers', 'p', '<path class="barter-line" d="M0 0V19"/><path class="barter-3" d="M0 14C-3 8-9 7-13 9-11 14-6 17 0 14Z"/><circle class="barter-4" cx="0" cy="-13" r="5.800"/><circle class="barter-4" cx="8" cy="-6" r="5.800"/><circle class="barter-4" cx="5" cy="3" r="5.800"/><circle class="barter-4" cx="-5" cy="3" r="5.800"/><circle class="barter-4" cx="-8" cy="-6" r="5.800"/><circle class="barter-lamp" cx="0" cy="-4.500" r="4.500"/>'],
    shell: ['shell', 'shells', 'p', '<path class="barter-4" d="M-6 14H6L16-5C13-17-13-17-16-5Z"/><path class="barter-pale" d="M0 14V-13M-4 14-10-10M4 14 10-10"/>'],
    lamp: ['lamp', 'lamps', 'y', '<path class="barter-line" d="M-6-14C-6-20 6-20 6-14"/><path class="barter-dark" d="M-9-14H9V-9H-9ZM-11 11H11V16H-11Z"/><path class="barter-lamp" d="M-8-9H8L10 11H-10Z"/><path class="barter-line" d="M0 7C-4 3-1 0 0-4 1 0 4 3 0 7Z"/>'],
    bell: ['bell', 'bells', 'y', '<path class="barter-lamp" d="M-14 9C-9 5-10-14 0-14S9 5 14 9Z"/><path class="barter-line" d="M0-14V-18"/><circle class="barter-dark" cx="0" cy="12.500" r="3.500"/><path class="barter-line" d="M-5 0C-5-5-4-8-2-9.500"/>'],
    duck: ['duck', 'ducks', 'y', '<path class="barter-lamp" d="M-16-2C-12 4-6 1-2-2-6-9-3-17 5-17 13-17 15-9 11-4 18 2 14 14 2 14-10 14-17 8-16-2Z"/><path class="barter-2" d="M12.500-11 20-8.500 12.500-6Z"/><circle class="barter-eye" cx="6.500" cy="-10.500" r="2"/><path class="barter-line" d="M-5 5C-1 9 5 8 7 4"/>'],
    cheese: ['cheese', 'cheeses', 'y', '<path class="barter-lamp" d="M-17 1 10-12C15-8 17-4 17 1V12H-17Z"/><path class="barter-line" d="M-17 1H17"/><circle class="barter-white" cx="-7" cy="7" r="2.700"/><circle class="barter-white" cx="6" cy="6" r="3"/><circle class="barter-white" cx="7" cy="-4.500" r="2.200"/>'],
    hat: ['hat', 'hats', 'k', '<path class="barter-dark" d="M-10-14H10L9 8H-9Z"/><path class="barter-4" d="M-9.500 1H9.500L9 8H-9Z"/><path class="barter-dark" d="M-18 8C-10 13 10 13 18 8 15 16-15 16-18 8Z"/>'],
    boot: ['boot', 'boots', 'k', '<path class="barter-dark" d="M-9-16H4V1C10 3 17 4 17 13H-9Z"/><path class="barter-pale" d="M-9-10H4M-9 9H16.500"/>'],
    pot: ['pot', 'pots', 'k', '<path class="barter-line" d="M-12-3H-18M12-3H18"/><path class="barter-dark" d="M-13-7H13V9C13 15-13 15-13 9Z"/><path class="barter-white" d="M-14-7C-12-14 12-14 14-7Z"/><circle class="barter-dark" cx="0" cy="-14.500" r="2.300"/>']
  };
  const svg = (inner, cls, box) => `<svg class="${cls || ''}" viewBox="${box || '-20 -20 40 40'}" aria-hidden="true">${inner}</svg>`;
  const one = k => THING[k][0], more = k => THING[k][1], some = (n, k) => num(n) + ' ' + (n === 1 ? one(k) : more(k)), an = k => (/^[aeiou]/.test(one(k)) ? 'an ' : 'a ') + one(k);
  const amounts = (d, c) => list(c.map((n, i) => n ? some(n, d.kinds[i]) : null).filter(Boolean));

  /* ---------- swapping. A state is { c: how many of each kind, n: swaps so far, u: visits of each stall, far: over the bridge, last: the stall one comes from } ---------- */
  const first = d => ({ c: d.have.slice(), n: 0, u: d.stalls.map(() => 0), far: 0, last: -1 });
  /** What stall a gives to somebody who comes from the stall `last`. */
  const gift = (a, last) => a.hot === undefined || a.hot !== last ? a.o : a.o.map(x => x && x + 1);
  /** What stall k wants now. */
  const price = (d, s, k) => { const a = d.stalls[k]; return a.all ? s.c.slice() : a.half ? s.c.map(x => x >> 1) : a.more ? a.i.map(x => x && x + a.more * s.u[k]) : a.i; };
  /** Why the swap at stall k can't be made now; null if it can. */
  function stop(d, s, k) {
    const a = d.stalls[k]; if (d.close && s.n >= d.close) return { why: 'shut' }; if (a.half ? s.far : (a.far || 0) !== s.far) return { why: 'over' };
    if (a.all) return sum(s.c) < a.all ? { why: 'few', want: a.all, have: sum(s.c) } : null; if (a.half) return null;
    const w = price(d, s, k), i = w.findIndex((x, j) => x > s.c[j]); return i < 0 ? null : { why: 'short', kind: i, want: w[i], have: s.c[i] };
  }
  /** The swap at stall k: the state after it, what was paid, what was got, what was lost by itself afterwards. */
  function swap(d, s, k) {
    const a = d.stalls[k], paid = price(d, s, k), got = a.all ? a.o.map(x => x * Math.floor(sum(s.c) / a.all)) : a.half ? s.c.map(() => 0) : gift(a, s.last), c = s.c.map((x, i) => x - paid[i] + got[i]), lost = c.map(() => 0), A = d.after;
    if (A && A.ice !== undefined && c[A.ice]) lost[A.ice] = 1; if (A && A.goat !== undefined && c[A.goat] && c[A.food]) lost[A.food] = 1;
    return { s: { c: c.map((x, i) => x - lost[i]), n: s.n + 1, u: s.u.map((x, i) => i === k ? x + 1 : x), far: a.half ? 1 : s.far, last: k }, paid, got, lost };
  }
  const worth = (d, c) => d.goal === 'most' ? c[d.wish] : d.goal === 'get' ? c[d.wish] >= (d.need || 1) ? 1 : 0 : d.bags.some(b => b.every((x, i) => x === c[i])) ? 1 : 0;
  /** Everything that can be reached from a state: { best, n: swaps to it, way: the shortest one, size, state(q), to(q): the amounts and the way of number q }. Null if it never ends. The state is one number, the amounts lie flat in one list. */
  function reach(d, from, cap) {
    const K = d.have.length, S = d.stalls, N = S.length, A = d.after || {}, lim = d.close || 0, dear = S.map((a, i) => a.more ? i : -1).filter(i => i >= 0), C = from.c.slice(), T = [from.n], F = [from.far], hot = S.findIndex(a => a.hot !== undefined), whence = hot < 0 ? -1 : S[hot].hot, U = [hot < 0 ? dear.reduce((m, i, j) => m | from.u[i] << 4 * j, 0) : from.last === whence ? 1 : 0], back = [-1], by = [-1], seen = new Set();
    let best = worth(d, from.c), at = 0; const top = d.goal === 'most' ? 99 : 1, key = b => { let x = 0; for (let i = 0; i < K; i++) x = x * 16 + C[b + i]; return x; }; seen.add(((key(0) * 2 + F[0]) * 16 + (lim ? T[0] : 0)) * 4096 + U[0]);
    for (let q = 0; q < T.length && best < top; q++) {
      const b = q * K, t = T[q], far = F[q]; if (lim && t >= lim) continue; let all = -1;
      for (let k = 0; k < N; k++) {
        const a = S[k], z = C.length; let u = U[q], f = far;
        if (a.half) { if (far) continue; f = 1; for (let i = 0; i < K; i++) C.push(C[b + i] - (C[b + i] >> 1)); }
        else {
          if ((a.far || 0) !== far) continue;
          if (a.all) { if (all < 0) { all = 0; for (let i = 0; i < K; i++) all += C[b + i]; } if (all < a.all) continue; const m = Math.floor(all / a.all); for (let i = 0; i < K; i++) C.push(a.o[i] * m); }
          else {
            const p = a.i, o = hot === k ? gift(a, u ? whence : -1) : a.o; let extra = 0; if (hot >= 0) u = k === whence ? 1 : 0; if (a.more) { const j = 4 * dear.indexOf(k); extra = a.more * (u >> j & 15); if ((u >> j & 15) > 12) continue; u += 1 << j; }
            let ok = true; for (let i = 0; i < K; i++) if (p[i] && p[i] + extra > C[b + i]) { ok = false; break; } if (!ok) continue; for (let i = 0; i < K; i++) C.push(C[b + i] - (p[i] ? p[i] + extra : 0) + o[i]);
          }
        }
        if (A.ice !== undefined && C[z + A.ice]) C[z + A.ice]--; if (A.goat !== undefined && C[z + A.goat] && C[z + A.food]) C[z + A.food]--;
        for (let i = 0; i < K; i++) if (C[z + i] > MANY) { if (d.goal === 'most') return null; C[z + i] = MANY; }
        const id = ((key(z) * 2 + f) * 16 + (lim ? t + 1 : 0)) * 4096 + u; if (seen.has(id)) { C.length = z; continue; } seen.add(id);
        const n = T.length; T.push(t + 1); F.push(f); U.push(u); back.push(q); by.push(k); if (n > (cap || 5000)) return null; const v = worth(d, C.slice(z, z + K)); if (v > best) { best = v; at = n; if (best >= top) break; }
      }
    }
    const to = q => { const way = []; for (; q > 0; q = back[q]) way.unshift(by[q]); return way; }, way = to(at); return { best, n: way.length, way, size: T.length, state: q => C.slice(q * K, q * K + K), to };
  }

  /* ---------- a circle of people: everybody gives one thing and must get one they want ---------- */
  const gives = (d, k) => d.stalls[k].o.findIndex(Boolean), likes = (d, k, thing) => d.stalls[k].w.includes(thing);
  /** The largest circle: [who, who …], the smallest letter first. */
  function circle(d) { let best = []; const N = d.stalls.length, go = way => { const l = way[way.length - 1]; if (way.length > best.length && way.length > 1 && likes(d, way[0], gives(d, l))) best = way.slice(); for (let k = way[0] + 1; k < N; k++) if (!way.includes(k) && likes(d, k, gives(d, l))) go(way.concat(k)); }; for (let k = 0; k < N; k++) go([k]); return best; }

  /** The amounts at the end of a way, or null if a swap can't be made. */
  function end(d, way) { let s = first(d); for (const k of way) { if (stop(d, s, k)) return null; s = swap(d, s, k).s; } return s.c; }
  const solve = (d, cap) => d.goal === 'ring' ? (w => ({ best: w.length, way: w, n: w.length }))(circle(d)) : reach(d, first(d), cap);

  /* ---------- a way, swap by swap, with every piece by name, so that it can glide ---------- */
  /** { all: [{ s, cart: [[names] of each kind], paid: [[kind, name]], lost: [[kind, name]], k }], stop }. The first one is the start. */
  function ledger(d, way) {
    let s = first(d), cart = d.have.map((n, i) => range(n).map(j => `h${i}.${j}`)); const all = [{ s, cart, paid: [], lost: [], k: -1 }];
    if (d.goal === 'ring') {
      if (!way.length) return { all, stop: null };
      for (let v = 0; v < way.length; v++) { const k = way[v], hold = v ? gives(d, way[v - 1]) : -1; if (v && !likes(d, k, hold)) return { all, stop: { k, v, why: 'other', kind: hold } }; cart = d.have.map((_, i) => i === gives(d, k) ? [`v${v + 1}.${i}.0`] : []); all.push({ s, cart, paid: v ? [[hold, `v${v}.${hold}.0`]] : [], lost: [], k }); }
      const hold = gives(d, way[way.length - 1]); if (!likes(d, way[0], hold)) return { all, stop: { k: way[0], v: way.length, why: 'other', kind: hold } };
      all.push({ s, cart: d.have.map(() => []), paid: [[hold, `v${way.length}.${hold}.0`]], lost: [], k: way[0] }); return { all, stop: null };
    }
    for (let v = 0; v < way.length; v++) {
      const k = way[v], no = stop(d, s, k); if (no) return { all, stop: Object.assign({ k, v }, no) }; const g = swap(d, s, k), paid = [], lost = [];
      cart = cart.map((l, i) => { const n = l.length - g.paid[i]; for (const x of l.slice(n)) paid.push([i, x]); l = l.slice(0, n).concat(range(g.got[i]).map(j => `v${v + 1}.${i}.${j}`)); if (g.lost[i]) lost.push([i, l.pop()]); return l; }); s = g.s; all.push({ s, cart, paid, lost, k });
    }
    return { all, stop: null };
  }
  /** What a way is worth, and where a better one goes elsewhere. kind: right · stop (can't be paid) · short (it goes on from there) · lost (after swap number v the best was out of reach). */
  function verdict(d, way) {
    /* a circle may be tapped from the one who has or from the one who wants: it is walked in the direction that goes further */
    if (d.goal === 'ring' && Array.isArray(way) && way.length > 1) { const far = w => { const L = ledger(d, w); return L.stop ? L.stop.v : 99; }, back = way.slice().reverse(); if (far(back) > far(way)) return Object.assign(verdict(d, back), { way: back }); }
    if (!Array.isArray(way) || !way.length) return { kind: 'short', v: 0, value: 0, left: { best: d.best, n: 1 } };
    const L = ledger(d, way), s = L.all[L.all.length - 1].s; if (L.stop) return { kind: 'stop', stop: L.stop, L, value: 0 };
    if (d.goal === 'ring') return { kind: way.length === d.best ? 'right' : 'lost', value: way.length, v: way.length, L };
    const value = worth(d, s.c); if (value === d.best) return { kind: 'right', value, L }; const left = reach(d, s); if (left && left.best === d.best) return { kind: 'short', value, left, v: way.length, L };
    let lo = 0; for (let i = way.length - 1; i > 0; i--) { const x = reach(d, L.all[i].s); if (x && x.best === d.best) { lo = i; break; } } return { kind: 'lost', value, v: lo + 1, L };
  }

  /* ---------- the street ---------- */
  /** Where every stall stands: { row, col } or { row, wide: true }. Those behind the bridge come first, then the bridge, then the rest: letters in reading order. */
  const plan = d => { const o = []; let row = 0, col = 0; d.stalls.forEach(a => { if (a.half) { if (col) { row++; col = 0; } o.push({ row: row++, wide: true }); } else { o.push({ row, col }); if (col) { row++; col = 0; } else col = 1; } }); return { at: o, rows: row + (col ? 1 : 0) }; };
  const icon = (k, cls, key, extra) => `<i class="barter-p ${cls || ''}"${key ? ` data-k="${key}"` : ''}>${svg(THING[k][3])}${extra || ''}</i>`;
  /** Up to four things in two columns, more in three. In a low window four stand side by side. */
  const wide = (n, flat) => flat && n < 5 ? n : n < 3 ? n : n < 5 ? 2 : 3, heap = (inner, n) => `<span class="barter-heap" style="--m:${wide(n)};--l:${wide(n, true)}">${inner}</span>`, each = (c, f) => c.flatMap((n, i) => range(n).map(j => f(i, j))).join('');
  const face = (p, mood) => TR.truth.person(p, mood || null, true), ME = { hair: 'curls', col: 2, has: [] };
  const TROLL = '<path class="barter-3" d="M-15 14C-19-2-15-16 0-16S19-2 15 14Z"/><path class="barter-line" d="M-13-12-18-19M13-12 18-19"/><circle class="barter-white" cx="-6" cy="-5" r="4"/><circle class="barter-white" cx="6" cy="-5" r="4"/><circle class="barter-eye" cx="-5" cy="-4.500" r="1.800"/><circle class="barter-eye" cx="5" cy="-4.500" r="1.800"/><path class="barter-white" d="M-8 4H8V8H-8Z"/><path class="barter-line" d="M-4 4V8M0 4V8M4 4V8"/>';
  const SACK = '<path class="barter-2" d="M-8-10C-20 2-17 16 0 16S20 2 8-10Z"/><path class="barter-line" d="M-9-10H9M-7-10-11-17M7-10 11-17M0-10V-17"/>';
  const person = mood => face(ME, mood).replace('<svg class="tt-p"', '<svg x="3" y="0" width="46" height="48"'), walker = mood => `<svg class="barter-fig" viewBox="0 0 52 74" aria-hidden="true"><path class="barter-coat" d="M12 66C11 50 17 44 26 44S41 50 40 66Z"/><path class="barter-line" d="M20 66V73M32 66V73"/>${person(mood)}</svg>`;
  /** What stands in the bubble of a stall. paid: pieces that have just been handed over; miss: what is lacking is drawn as a gap. */
  function bubble(d, k, s, now) {
    const a = d.stalls[k], P = d.kinds;
    if (d.goal === 'ring') { const paid = now && now.paid[0]; return `<span class="barter-or">${a.w.map(q => icon(P[q], paid && paid[0] === q ? 'barter-in' : '', paid && paid[0] === q ? paid[1] : null)).join('<em>or</em>')}</span>`; }
    if (a.all) return now && now.paid.length ? heap(now.paid.slice(0, 6).map(([i, x]) => icon(P[i], 'barter-in', x)).join(''), Math.min(6, now.paid.length)) : heap(range(a.all).map(() => '<i class="barter-p barter-any"></i>').join(''), a.all) + '<b class="barter-all">all</b>';
    const u = now && now.paid.length && s.u[k] ? Object.assign({}, s, { u: s.u.map((x, i) => i === k ? x - 1 : x) }) : s, w = price(d, u, k), paid = now ? now.paid.slice() : [], have = now && now.miss ? s.c : null;
    return heap(each(w, (i, j) => { const x = paid.findIndex(q => q[0] === i), key = x < 0 ? null : paid.splice(x, 1)[0][1]; return icon(P[i], have ? j < have[i] ? 'barter-in' : 'barter-gap' : key ? 'barter-in' : '', key); }), sum(w)) + (a.more ? `<b class="barter-more">+${a.more}</b>` : '');
  }
  /** The next time this stall is visited after swap v: the things on its table are the ones that will be carried away then. */
  const nextVisit = (d, L, k, v) => { for (let x = v + 1; x < L.all.length; x++) if (L.all[x].k === k && !(d.goal === 'ring' && x > d.stalls.length)) return x; return 0; };
  function stall(d, way, k, at, rows, L, v, now) {
    const a = d.stalls[k], s = L.all[v].s, x = nextVisit(d, L, k, v), here = L.all[v].k === k && v > 0, mood = now && now.miss ? '?' : here ? 'T' : null, box = at.wide ? `left:0;width:100%` : `${at.col ? 'right' : 'left'}:0;width:calc(50% - var(--st)/2)`, on = way.includes(k), pay = now && (here || now.miss === k + 1);
    const pos = `style="top:${(at.row / rows * 100).toFixed(2)}%;height:calc(${(100 / rows).toFixed(2)}% - var(--gap));${box}"`, tag = `<b class="barter-name">${LET(k)}</b>`;
    if (a.half) return `<button class="barter-stall barter-bridge${on ? ' barter-on' : ''}" data-do="a${k}" data-at="s${k}" aria-label="${label(d, k)}" ${pos}><span class="barter-water"></span><span class="barter-planks"></span><span class="barter-toll">${svg(TROLL, 'barter-troll')}<em>half of every pile</em></span>${pay && now.paid && now.paid.length ? `<span class="barter-took">${now.paid.slice(0, 8).map(([i, q]) => icon(d.kinds[i], 'barter-in', q)).join('')}</span>` : ''}${tag}</button>`;
    const table = a.hot !== undefined && x ? gift(a, L.all[x - 1].k) : a.o, n = a.all ? 1 : sum(table), goods = heap(each(table, (i, j) => icon(d.kinds[i], '', x ? `v${x}.${i}.${j}` : null)), n), gone = d.goal === 'ring' && now && L.all.slice(1, v + 1).some(q => q.k === k);
    return `<button class="barter-stall barter-c${a.p.col}${on ? ' barter-on' : ''}${here || (now && now.miss === k + 1) ? ' barter-here' : ''}" data-do="a${k}" data-at="s${k}" aria-label="${label(d, k)}" ${pos}><svg class="barter-roof" viewBox="0 0 96 10" preserveAspectRatio="none" aria-hidden="true">${range(8).map(i => `<path class="${i % 2 ? 'barter-white' : 'barter-dye'}" d="M${i * 12} 0H${i * 12 + 12}V5C${i * 12 + 12} 11 ${i * 12} 11 ${i * 12} 5Z"/>`).join('')}</svg><span class="barter-want">${bubble(d, k, s, pay ? now : null)}</span><span class="barter-face">${face(a.p, mood)}</span><span class="barter-give">${gone ? '' : goods}</span>${a.hot === undefined ? '' : `<b class="barter-hot"><i>${LET(a.hot)}</i>+1</b>`}${tag}</button>`;
  }
  const label = (d, k) => { const a = d.stalls[k]; if (a.half) return `${LET(k)}, the bridge: the troll keeps half of every pile`; if (d.goal === 'ring') return `Stall ${LET(k)}: has ${an(d.kinds[gives(d, k)])}, wants ${a.w.map(q => an(d.kinds[q])).join(' or ')}`; return `Stall ${LET(k)}${a.far ? ', behind the water' : ''}: wants ${a.all ? 'everything, one for every ' + num(a.all) + ' things' : amounts(d, a.i) + (a.more ? ', one more each time' : '')}, gives ${amounts(d, a.o)}${a.hot === undefined ? '' : `, one more to whoever comes straight from stall ${LET(a.hot)}`}`; };
  /** The cart: a pile for each kind. lost: pieces that melt or are eaten just now. */
  function cart(d, c, now, cheer) {
    const parts = c.map((l, i) => { const gone = now && now.lost ? now.lost.filter(x => x[0] === i) : []; return l.length + gone.length ? [i, l, gone] : null; }).filter(Boolean), w = parts.reduce((n, [, l, g]) => n + Math.ceil((l.length + g.length) / 2) * 0.82 + 0.5, 0);
    const piles = parts.map(([i, l, g]) => `<span class="barter-pile" style="--m:${Math.ceil((l.length + g.length) / 2)}">${l.map(x => icon(d.kinds[i], cheer && i === d.wish ? 'barter-joy' : '', x)).join('')}${g.map(() => icon(d.kinds[i], 'barter-bye')).join('')}</span>`).join('');
    return `<div class="barter-load" style="--n:${Math.max(4, w).toFixed(2)}">${piles || (d.goal === 'ring' ? '' : '<em class="barter-empty">empty</em>')}</div><i class="barter-wagon"></i><i class="barter-wheel"></i><i class="barter-wheel barter-second"></i>`;
  }
  const wishes = d => d.goal === 'most' || d.goal === 'get' ? `<div class="barter-wish"><i>${svg(THING[d.kinds[d.wish]][3])}</i><b>${d.goal === 'most' ? '× ?' : d.need > 1 ? '× ' + d.need : ''}</b></div>` : '';
  const bags = (d, win) => d.goal === 'bag' ? `<div class="barter-bags" style="--b:${d.bags.length}">${d.bags.map((b, i) => `<span class="barter-bag${win === i ? ' barter-ok' : ''}" data-at="g${i}"><b>${i + 1}</b>${heap(each(b, q => icon(d.kinds[q])), sum(b))}</span>`).join('')}</div>` : '';
  /** The whole street after swap number v of this way. now: { paid, lost, miss: number of the stall + 1 } while something happens; cheer: it worked. */
  function town(d, way, L, v, now, cheer) {
    const S = plan(d), x = L.all[v], k = now && now.miss ? now.miss - 1 : x.k, row = k < 0 ? S.rows - 0.35 : S.at[k].row + 0.5;
    return `<div class="barter-street"><i class="barter-road"></i>${d.stalls.map((_, i) => stall(d, way, i, S.at[i], S.rows, L, v, now)).join('')}<div class="barter-me" data-k="me" style="top:${(row / S.rows * 100).toFixed(2)}%">${walker(cheer ? 'T' : now && now.miss ? '?' : null)}</div></div>${bags(d, cheer ? d.bags && d.bags.findIndex(b => b.every((q, i) => q === x.s.c[i])) : -1)}<div class="barter-cart" data-at="cart">${cart(d, x.cart, now, cheer)}${wishes(d)}</div>`;
  }
  /** How far a growing price can grow with what is there: one more than can be paid. */
  const grow = (d, a) => { let left = d.have[a.i.findIndex(Boolean)], t = 0; while (left >= sum(a.i) + t && t < 6) left -= sum(a.i) + t++; return t; };
  /** The largest heap of this street: [columns, rows]. */
  const largest = (d, flat) => d.stalls.flatMap(a => a.half ? [1] : [a.all || sum(a.i) + (a.more ? grow(d, a) : 0), sum(a.o) + (a.hot === undefined ? 0 : 1)]).reduce(([c, r], n) => n ? [Math.max(c, wide(n, flat)), Math.max(r, Math.ceil(n / wide(n, flat)))] : [c, r], [1, 1]);
  /** Held sideways a stall gives its two heaps the room they need, not half of it each. Size of a thing that fits every stall. */
  const shared = (d, flat, room) => Math.min(...d.stalls.filter(a => !a.half).map(a => { const w = n => 1 + 0.8 * (wide(n, flat) - 1); return room / (w(a.all ? Math.min(6, a.all) : sum(a.i) + (a.more ? grow(d, a) : 0)) + w(sum(a.o) + (a.hot === undefined ? 0 : 1))); }));
  /* In a low window the rows of a heap overlap, or everything stands in one row: whatever makes the things larger. */
  function plate(item, w, box) {
    const d = item.data, S = plan(d), side = box.w < 300, ring = d.goal === 'ring', W = Math.round(Math.min(box.w, 480)), low = box.h < 360, cartH = ring ? low ? 46 : 60 : low ? 58 : 86, bagH = d.bags ? low ? 50 : 68 : 0, gap = low ? 5 : 10, st = side ? 24 : W < 350 ? 32 : Math.round(W * 0.12), H = TR.clamp((box.h - cartH - bagH - 5) / S.rows, S.rows > 4 || d.bags && S.rows > 3 ? 42 : 48, 112), roof = low ? 8 : 12, cw = (W - st) / 2, fw = low && S.rows > 3 ? 21 : side ? 23 : TR.clamp(cw * 0.2, 26, 42), tall = H - gap - roof - 9;
    const size = flat => { const [m, rows] = largest(d, flat); return Math.min(ring ? (cw - fw - 52) / 3 : side ? shared(d, flat, cw - fw - 27) : (cw - fw - 22) / 2 / (1 + 0.8 * (m - 1)), rows > 1 ? tall / (low ? 1.66 : 1.84) : tall, 34); }, flat = low && size(true) > size(false), g = Math.floor(TR.clamp(size(flat), 11, 34)), c = Math.floor((cartH - 23) / (ring ? 1 : 1.78));
    return `<div class="barter-town${low ? ' barter-low' : ''}${flat ? ' barter-flat' : ''}${ring ? ' barter-ring' : side ? ' barter-side' : ''}" style="--w:${W}px;--sh:${Math.round(H * S.rows)}px;--ch:${cartH}px;--bh:${bagH}px;--gap:${gap}px;--st:${st}px;--rf:${roof}px;--g:${g}px;--f:${Math.round(fw)}px;--cm:${c}px;--me:${Math.round(TR.clamp(H * 0.86, 40, 66))}px" data-at="town">${town(d, w.way, { all: [ledger(d, []).all[0]] }, 0)}</div>`;
  }

  /* ---------- the row of visits, and what is said beside it ---------- */
  /** upto: how many swaps have been made in the run; bad: the one that stopped it (from 1). */
  function strip(d, way, upto, bad) {
    const g = []; way.forEach((k, i) => { const l = g[g.length - 1]; if (l && l.k === k) l.n++; else g.push({ k, n: 1, from: i }); });
    const chips = g.map((x, i) => { const a = d.stalls[x.k], end = i === g.length - 1, run = upto !== undefined, now = run && upto > x.from && upto <= x.from + x.n, done = run && upto > x.from + x.n, no = bad && bad > x.from && bad <= x.from + x.n, body = `<b>${LET(x.k)}${x.n > 1 ? `<small>×${x.n}</small>` : ''}</b>${a.half ? svg(TROLL) : svg(THING[d.kinds[a.o.findIndex(Boolean)]][3])}`; return end && !run ? `<button class="barter-chip barter-last" data-do="back" aria-label="Take back the last visit, stall ${LET(x.k)}">${body}<em>×</em></button>` : `<span class="barter-chip${now ? ' barter-now' : ''}${done ? ' barter-done' : ''}${no ? ' barter-no' : ''}">${body}</span>`; }).join('');
    const free = d.close ? range(d.close - way.length).map(() => '<i class="barter-slot"></i>').join('') : '';
    return (g.length > 7 ? `<span class="barter-tight" style="--q:${g.length}">${chips}</span>` : chips) + free || '<span class="barter-tap">Tap a stall.</span>';
  }
  const talk = (words, mood) => `<span class="barter-head">${face(ME, mood)}</span><p>${words}</p>`;
  const tools = (item, w) => `<div class="barter-tools"><div class="barter-rule" data-at="talk">${talk(item.data.rule)}</div><div class="barter-row"><div class="barter-mine"><small>Your<br>way</small><div class="barter-way" data-at="way">${strip(item.data, w.way)}</div></div><button class="key barter-anew" data-do="anew" aria-label="Start again"${w.way.length ? '' : ' disabled'}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12a7.500 7.500 0 1 0 2.500-5.600M7.500 2v4.600h4.600"/></svg></button></div></div>`;
  /* What the walker says at the end: about the way, never about the player. */
  const QUIP = {
    right: ['“My cart is happy.”', '“Everybody got what they wanted.”', '“I should open a stall.”', '“Home, before somebody wants it back.”', '“That was a good walk.”', '“I will take the long way home.”'],
    over: ['“The water is far too cold.”', '“And how do I get there?”'], other: ['“Nice, but no.”', '“Maybe the next one likes it.”'], stop: ['“Only a shake of the head.”', '“I looked in both pockets.”', '“I thought I had more.”', '“Can I pay with a smile? No.”'],
    lost: ['“That one looked so friendly.”', '“I was sure it was a good swap.”', '“Something went the wrong way.”', '“My cart was fuller before.”'], short: ['“And now?”', '“I’m not done yet.”', '“Shall I go home like this?”'],
    ice: ['“My cart drips.”', '“I left a small lake.”'], goat: ['“Burp,” says the goat.', '“She even ate the paper.”', '“Meeeh.”'], ring: ['“And nobody went home empty-handed.”', '“One, two, three, and all at once.”'], junk: ['“He never even looked.”', '“He counts very well.”'], troll: ['“He wanted to saw one in half.”', '“He counts to two. That is all.”']
  };
  const quip = (item, kind) => { const d = item.data, l = kind !== 'right' ? QUIP[kind] || QUIP.lost : d.goal === 'ring' ? QUIP.ring : d.after ? d.after.goat !== undefined ? QUIP.goat : QUIP.ice : d.stalls.some(a => a.all) ? QUIP.junk : d.stalls.some(a => a.half) ? QUIP.troll : QUIP.right; return l[TR.hash(item.idea + item.seed) % l.length]; };

  /* ---------- the run: the walker goes the player's way ---------- */
  const stallText = (d, k) => (d.stalls[k].half ? 'the bridge' : 'stall ' + LET(k));
  /** The number v swap of this way, as somebody would say it: “the swap at D”, “the second swap at D”. */
  const which = (d, way, v) => { const k = way[v - 1], n = way.slice(0, v).filter(x => x === k).length, all = way.filter(x => x === k).length; return d.stalls[k].half ? 'the bridge' : `the ${all > 1 ? (NTH[n] || n + 'th') + ' ' : ''}swap at ${LET(k)}`; };
  function sayStop(d, x, L) {
    if (x.why === 'shut') return 'The market is closed.';
    const s = L.all[L.all.length - 1].s, a = d.stalls[x.k], who = 'Stall ' + LET(x.k);
    if (x.why === 'other') return `${who} wants ${a.w.map(q => an(d.kinds[q])).join(' or ')}, not ${an(d.kinds[x.kind])}.`;
    if (x.why === 'over') return a.half ? 'You cross only once. There is no way back.' : a.far ? `${who} is behind the water. First comes the bridge.` : `${who} is on the other side of the water now.`;
    if (x.why === 'few') return `${who} wants at least ${num(x.want)} things. You have ${num(x.have)}.`;
    return `${a.more && s.u[x.k] ? `Now stall ${LET(x.k)}` : who} wants ${amounts(d, price(d, s, x.k))}. You have ${some(x.have, d.kinds[x.kind])}.`;
  }
  function sayEnd(d, way, V) {
    const k = d.kinds[d.wish], got = d.goal === 'most' ? cap(some(V.value, k)) + '.' : '';
    if (d.goal === 'ring') return V.kind === 'right' ? `${cap(num(V.value))} people, and everybody is happy. No circle is bigger.` : `${cap(num(V.value))} people can swap. A circle of ${num(d.best)} is possible.`;
    if (V.kind === 'right') return d.goal === 'most' ? `${got} More is not possible.` : d.goal === 'get' ? d.need > 1 ? `${cap(num(d.need))} ${more(k)}. Done.` : `There is the ${one(k)}.` : `Exactly what is in bag ${d.bags.findIndex(b => b.every((q, i) => q === V.L.all[V.L.all.length - 1].s.c[i])) + 1}.`;
    if (d.goal === 'bag') {
      /* the bag that looks most like it: can it be filled at all? */
      const c = V.L.all[V.L.all.length - 1].s.c, off = d.bags.map(b => b.reduce((s, x, i) => s + Math.abs(x - c[i]), 0)), j = off.indexOf(Math.min(...off)), x = reach(Object.assign({}, d, { bags: [d.bags[j]] }), V.L.all[V.L.all.length - 1].s), i = d.bags[j].findIndex((y, q) => y !== c[q]), can = V.kind === 'lost' && reach(Object.assign({}, d, { bags: [d.bags[j]] }), first(d));
      if (x && !x.best && can && can.best) return `Bag ${j + 1} was in reach, but not after ${which(d, way, V.v)}.`;
      if (x && !x.best) return off[j] === 1 ? `One ${one(d.kinds[i])} too ${d.bags[j][i] > c[i] ? 'few' : 'many'} for bag ${j + 1}, and no swap can mend that.` : `That comes close to bag ${j + 1}, but bag ${j + 1} can’t be filled.`;
      return x ? `Bag ${j + 1} is ${x.n === 1 ? 'only one swap' : `still ${num(x.n)} swaps`} away.` : 'Not one of the bags yet.';
    }
    if (V.kind === 'short') { const n = V.left.n; return d.goal === 'most' ? `${got} With what is left you can still get ${num(d.best - V.value)}${V.value ? ' more' : ''}.` : n + way.length > LONG ? `No ${one(k)} yet, and from here the way is longer than your list.` : V.L.all[V.L.all.length - 1].s.c[d.wish] ? `One ${one(k)} so far. The other is ${n === 1 ? 'only one swap' : `still ${num(n)} swaps`} away.` : `No ${one(k)} yet. It is ${n === 1 ? 'only one swap' : `still ${num(n)} swaps`} away.`; }
    const at = which(d, way, V.v); return d.goal === 'most' ? `${got} ${cap(num(d.best))} can be had, but not after ${at}.` : V.L.all[V.L.all.length - 1].s.c[d.wish] ? `One ${one(k)}. After ${at} two were out of reach.` : `No ${one(k)}. After ${at} it was out of reach.`;
  }
  function go(item, way, V) {
    const d = item.data, L = V.L, o = [], n = L.all.length;
    for (let v = 1; v < n; v++) {
      const x = L.all[v], t = 'v' + v, shut = Object.assign({}, x, { cart: x.cart.map((l, i) => l.concat(x.lost.filter(q => q[0] === i).map(q => q[1]))) });
      o.push({ at: 'town', show: town(d, way, { all: L.all.map((q, i) => i === v ? shut : q) }, v, { paid: x.paid }), ok: true, t }, { at: 'way', show: strip(d, way, Math.min(v, way.length)), ok: true, t }, { at: 's' + x.k, ok: true, t });
      if (x.lost.length) o.push({ at: 'town', show: town(d, way, L, v, { paid: [], lost: x.lost }), ok: true, t: t + 'b' }, { at: 'cart', ok: true, t: t + 'b' });
    }
    return o;
  }
  function run(item, a) {
    const d = item.data, V = verdict(d, a); if (V.way) a = V.way; if (!V.L) return { end: 'breaks', say: 'Nobody went anywhere.', steps: [{ at: 'cart', ok: false }] }; const steps = go(item, a, V), n = V.L.all.length - 1, mood = V.kind === 'right' ? 'T' : '?';
    if (V.kind === 'stop') { const x = V.stop; steps.push({ at: 'town', show: town(d, a, V.L, n, { paid: [], miss: x.k + 1 }), ok: true, t: 'x' }, { at: 'way', show: strip(d, a, undefined === x.v ? n : Math.min(x.v, a.length), Math.min(x.v + 1, a.length)), ok: true, t: 'x' }, { at: 'talk', show: talk(quip(item, x.why === 'over' || x.why === 'other' ? x.why : 'stop'), '?'), ok: true, t: 'x' }, { at: 's' + x.k, ok: false, t: 'x' }); return { end: 'breaks', say: sayStop(d, x, V.L), steps }; }
    steps.push({ at: 'town', show: town(d, a, V.L, n, V.kind === 'right' ? null : { paid: [] }, V.kind === 'right'), ok: true, t: 'end' }, { at: 'talk', show: talk(quip(item, V.kind), mood), ok: true, t: 'end' });
    if (V.kind === 'right') return { end: 'right', say: sayEnd(d, a, V), steps };
    if (V.kind === 'lost') steps.push({ at: 'way', show: strip(d, a, a.length + 1, V.v), ok: true, t: 'end' });
    steps.push({ at: at(d, a, V), ok: false, t: 'end' }); return { end: 'breaks', say: sayEnd(d, a, V), steps };
  }
  const at = (d, a, V) => V.way && V.way !== a ? at(d, V.way, V) : V.kind === 'stop' ? 's' + V.stop.k : V.kind === 'short' || d.goal === 'ring' ? 'cart' : 's' + a[V.v - 1];
  const tell = item => { const V = verdict(item.data, item.answer); return { say: item.data.why, steps: go(item, item.answer, V).concat([{ at: 'town', show: town(item.data, item.answer, V.L, V.L.all.length - 1, null, true), ok: true, t: 'end' }]), work: { way: item.answer.slice() } }; };
  function words(item, w) {
    const d = item.data; return `${d.rule} ${d.stalls.map((_, k) => label(d, k) + '.').join(' ')}${d.goal === 'ring' ? '' : ` In your cart: ${amounts(d, d.have)}.`}${d.bags ? ' ' + d.bags.map((b, i) => `Bag ${i + 1}: ${amounts(d, b)}.`).join(' ') : ''} Your way: ${w.way.length ? w.way.map(LET).join(', ') : 'no stall yet'}.`;
  }
  function thumb(item, b) {
    const d = item.data, a = item.answer, put = (k, x, y, s) => `<svg x="${(x - s / 2).toFixed(1)}" y="${(y - s / 2).toFixed(1)}" width="${s}" height="${s}" viewBox="-20 -20 40 40">${THING[k][3]}</svg>`, ring = d.goal === 'ring', end = ring ? null : verdict(d, a).L.all.slice(-1)[0].s.c, left = d.have.flatMap((n, i) => range(n).map(() => d.kinds[i])), right = ring ? a.map(k => d.kinds[gives(d, k)]) : end.flatMap((n, i) => range(n).map(() => d.kinds[i])), row = (l, x0, x1) => { const s = Math.min(26, (b.h - 12) / (l.length > 4 ? 2 : 1)), m = l.length > 4 ? Math.ceil(l.length / 2) : l.length, q = Math.min(s * 0.9, (x1 - x0 - s) / Math.max(1, m - 1)); return l.map((k, i) => put(k, (x0 + x1) / 2 + (i % m - (Math.min(m, l.length) - 1) / 2) * q, b.h / 2 + (l.length > 4 ? (i < m ? -s / 2 : s / 2) : 0), s)).join(''); };
    return `<svg viewBox="0 0 ${b.w} ${b.h}" width="${b.w}" height="${b.h}" class="barter-thumb">${ring ? row(right, 4, b.w - 4) : row(left.slice(0, 10), 4, b.w * 0.44) + `<path class="barter-line" d="M${(b.w * 0.47).toFixed(1)} ${b.h / 2}h${(b.w * 0.06).toFixed(1)}m-5-4 5 4-5 4"/>` + row(right.slice(0, 10), b.w * 0.56, b.w - 4)}</svg>`;
  }

  TR.place({
    id: 'barter', name: 'Swap your way', version: 1,
    how: 'The bubble of a stall says what is wanted there, the table what you get for it. Tap the stalls in the order in which you want to go, the same one again if you like. Tap the last one in the row to take it back. “Swap” walks your way with the things in your cart. Nothing is added up before that.',
    levels: ['Who wants what?', 'Don’t swap it all', 'Nothing left over', 'It melts on the way', 'Take it to sell it', 'Once round the market'],
    ideas: [], script: {}, controls: () => null, THING, first, price, stop, swap, reach, solve, end, circle, gives, likes, ledger, verdict, worth, some, an, one, more, num, cap, list, LET, amounts, sum,
    start: () => ({ way: [] }), plate, tools,
    toolsHeight(item, v) { const n = item.data.rule.length, low = v.wide || v.h < 600; return Math.max(low ? 50 : 54, Math.ceil(n / (low ? 31 : 22)) * (low ? 18.6 : 24.2) + 14) + 52 + (item.guide ? 6 : 0); },
    tap(item, w, id) {
      const d = item.data; if (id === 'anew') return w.way.length ? { way: [] } : w; if (id === 'back') return w.way.length ? { way: w.way.slice(0, -1) } : w; const k = /^a\d$/.test(id) ? +id[1] : -1; if (k < 0 || k >= d.stalls.length) return w;
      if (d.goal === 'ring' && w.way.includes(k)) return w.way[w.way.length - 1] === k ? { way: w.way.slice(0, -1) } : w;
      return w.way.length >= (d.close || LONG) ? w : { way: w.way.concat(k) };
    },
    main: (item, w) => ({ label: 'Swap', ready: w.way.length > (item.data.goal === 'ring' ? 1 : 0), final: true, why: item.data.goal === 'ring' ? 'Tap at least two people.' : 'Tap the stall where you go first.' }),
    value: (item, w) => w.way.slice(), fill: (item, a) => ({ way: a.slice() }),
    judge: (item, a) => ({ right: verdict(item.data, a).kind === 'right' }),
    /* Two ways mean the same if they bring home the same, or end at the same stall with the same cart. */
    same(item, a, b) { if (TR.same(a, b)) return true; const A = verdict(item.data, a), B = verdict(item.data, b); if (A.kind === 'right' || B.kind === 'right') return A.kind === B.kind; return A.kind === B.kind && !!A.L && !!B.L && (A.stop ? A.stop.k : -1) === (B.stop ? B.stop.k : -1) && TR.same(A.L.all[A.L.all.length - 1].s.c, B.L.all[B.L.all.length - 1].s.c); },
    run, tell, refuted(item, a) { const V = verdict(item.data, a); return V.kind === 'right' ? null : { at: at(item.data, a, V) }; }, why: item => item.data.why, words, thumb,
    keys(item) { const o = { 0: 'anew' }; item.data.stalls.forEach((_, k) => { o[k + 1] = 'a' + k; o[LET(k).toLowerCase()] = 'a' + k; }); return o; },
    looks: item => [{ way: item.data.close ? range(item.data.close).map(i => i % item.data.stalls.length) : item.data.goal === 'ring' ? range(item.data.stalls.length) : range(9).map(i => i % item.data.stalls.length) }]
  });
})();
