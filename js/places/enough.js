/* Enough?: a picture, sometimes a note or two, and a question. Is it settled yet? The place lists every world that fits what is shown:
   one answer in all of them = settled, two different answers = "Can't be known yet".

   item.data = { set, form: 'who' (which one is it, or can't be known yet) | 'clue' (which fact would settle it, or is it settled already) | 'leaf' (which leaf has to go),
                 opts: [what can be the answer, in words], notes: [facts in words under the picture], more: [the facts on offer], voice: the option the Voice is sure of, why, … }
     set 'scale'   n parcels, facts: [{ l: [parcels], r: [parcels], s: 1 left goes down · 0 level · -1 right goes down }], q: 'most' | 'least'
     set 'times'   rows: [{ name, t: [hour, tens, ones], hide: [tens?, ones?] }], q: 'first' | 'last' | 'at' (v: the time asked for), sorted: the list runs from early to late, apart: no two buses in the same minute,
                   leaves: [the rows whose leaf is on offer]. Everywhere a time is one number: minutes since midnight
     set 'order'   rows: [{ name }] with leaves over whole times, q: 'first' | 'last'
     set 'ship'    bus: { t, hide }, ride: minutes, rows: [ships, all to be read], notes: { t: 'after' | 'before', v: a time }
     set 'snow'    n houses, trails: [[from, to], …]: the walks of one dog, in no order
     set 'hooks'   people, coat: [is it on the hook?], rule: 'out' (nobody goes out without it) | 'in' (whoever is at home has hung it up), q: 'sing' (somebody inside) | 'ring' (somebody outside)
     set 'bill'    things: [{ one, many, p }], total, counts under leaves, the question: how many of the first; or pieces: how many things in all, tens: only the first digit of the total can be read
     set 'sum'     n different whole numbers with a sum, most: none is higher, hide: which is under the leaf (0 the lowest …), friend: did somebody who saw it know all of them?, ask: which one is asked for
   answer    = 't0' … an option · 'x' can't be known yet · 'k0' … a fact on offer · 's' it is settled already
   work      { pick } */
(function () {
  'use strict';
  const TR = globalThis.TR, K = TR.truth, E = TR.enough = {}, esc = TR.esc, range = n => Array.from({ length: n }, (_, i) => i), cap = E.cap = s => s[0].toUpperCase() + s.slice(1);
  const NUM = E.num = ['no', 'one', 'two', 'three', 'four', 'five', 'six'], list = E.list = x => x.length < 2 ? x.join('') : x.slice(0, -1).join(', ') + ' and ' + x[x.length - 1];
  /** With its article: a cup, an egg, an 8. */
  const an = E.an = x => (/^([aeiou]|8|11$|18$)/i.test(String(x)) ? 'an ' : 'a ') + x;
  const S = E.sets = {}, set = d => S[d.set];

  /* ---------- the engine ---------- */
  /** Which options are the answer in some world? → { option: a world }. more: a fact that is added, use: only these facts (scale, order). -1: no single answer in that world.
      each(d, more, use, f) calls f(world, answer) for every world until f gives back true. */
  const can = E.can = (d, more, use) => { const o = {}; set(d).each(d, more, use, (w, a) => { if (!(a in o)) o[a] = w; }); return o; };
  const keys = o => Object.keys(o).map(Number);
  /** Settled: one answer in all worlds, and never two at once. */
  const settled = E.settled = (d, more, use) => { let y = null, two = false; set(d).each(d, more, use, (w, a) => { if (y === null) y = a; return two = a !== y; }); return y === null || two || y < 0 ? null : y; };
  /** The right answer, worked out. */
  E.solve = function (d) {
    const y = settled(d); if (d.form === 'who') return y === null ? 'x' : 't' + y; if (y !== null) return 's';
    const good = range(3).filter(k => d.form === 'leaf' ? S.times.sure(d, k) : settled(d, d.more[k]) !== null); return good.length === 1 ? 'k' + good[0] : null;
  };
  /** The smallest set of facts that rules this option out. null: even all of them don't. */
  const blame = E.blame = function (d, x) {
    const f = range(set(d).facts(d)), sets = range((1 << f.length) - 1).map(m => f.filter(i => m + 1 >> i & 1)).sort((a, b) => a.length - b.length || a[0] - b[0]);
    return sets.find(s => { let some = false; set(d).each(d, undefined, s, (w, a) => some = set(d).at ? set(d).at(d, w, x) : a === x); return !some; }) || null;
  };

  /* ---------- small drawings ---------- */
  const LEAF = '<svg class="enough-leaf" viewBox="3.500 0 21 28" aria-hidden="true"><path d="M14 27C5 24 1 15 6 8c2 1 3 1 4 0 0-3 1-5 4-7 3 2 4 4 4 7 1 1 2 1 4 0 5 7 1 16-8 19Z" fill="var(--c3)" stroke="currentColor" stroke-width="1.800" stroke-linejoin="round"/><path d="M14 27V9M14 21l5-4M14 21l-5-4" stroke="currentColor" stroke-width="1.500" fill="none" stroke-linecap="round"/></svg>';
  const COL = ['var(--c1)', 'var(--c2)', 'var(--c3)', 'var(--c4)'], LET = E.letters = ['A', 'B', 'C', 'D'];
  const g = (w, s) => `<g stroke="currentColor" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round" fill="none">${s}</g>`, f1 = x => String(Math.round(x * 10) / 10);
  /** A parcel with its letter, bottom left corner at x, y. */
  const box = (i, x, y, w, h) => `<path d="M${f1(x + w / 2 - 5)} ${f1(y - h - 4)}l5 4 5-4" stroke="currentColor" stroke-width="1.700" fill="none" stroke-linejoin="round" stroke-linecap="round"/><rect x="${f1(x)}" y="${f1(y - h)}" width="${w}" height="${h}" rx="2.500" fill="${COL[i]}" stroke="currentColor" stroke-width="1.900"/><text x="${f1(x + w / 2)}" y="${f1(y - h / 2 + w * 0.24)}" text-anchor="middle" font-size="${f1(w * 0.68)}" font-weight="800" style="fill:var(--bg)">${LET[i]}</text>`;
  const parcel = E.parcel = i => `<svg class="enough-ic" viewBox="0 0 30 32" aria-hidden="true">${box(i, 2, 30, 26, 23)}</svg>`;
  /** A scale. Whatever is heavier goes down. */
  function balance(f) {
    const dy = 8 * f.s, ends = [[27, 20 + dy, f.l], [101, 20 - dy, f.r]];
    return `<svg class="enough-bal" viewBox="0 0 128 84" aria-hidden="true">${g(2.4, `<path d="M64 20v56M46 80h36M51 80c2-5 7-5 13-5s11 0 13 5"/><path d="M${ends[0][0]} ${ends[0][1]}L${ends[1][0]} ${ends[1][1]}" stroke-width="3.600"/><circle cx="64" cy="20" r="3.600" fill="var(--panel)"/>`)}`
      + ends.map(([x, y, l]) => g(1.6, `<path d="M${x} ${y}l-20 36M${x} ${y}l20 36"/>`) + `<path d="M${x - 24} ${y + 36}h48c-4 8-44 8-48 0Z" fill="var(--panel)" stroke="currentColor" stroke-width="2.200" stroke-linejoin="round"/>` + (l.length > 1 ? box(l[0], x - 22, y + 36, 21, 21) + box(l[1], x + 1, y + 36, 21, 21) : box(l[0], x - 14, y + 36, 28, 25))).join('') + '</svg>';
  }
  const COAT = c => `<path d="M24 14c-7 2-13 5-15 10L4 50l8 2 4-15v29h24V37l4 15 8-2-5-26c-2-5-8-8-15-10-2 4-6 4-8 0Z" fill="${c}" stroke="currentColor" stroke-width="2.200" stroke-linejoin="round"/><path d="M28 18v48M32 28v.1M32 38v.1M32 48v.1" stroke="currentColor" stroke-width="2" stroke-linecap="round" fill="none"/>`;
  const hook = (c, on) => `<svg class="enough-hook" viewBox="0 0 56 70" aria-hidden="true">${g(2.4, '<path d="M2 5h52"/><path d="M28 5v6c0 5 7 5 7 0"/>')}${on ? COAT(c) : ''}</svg>`;
  const DOG = '<path d="M-13 5c0-7 3-9 8-9h7c1-5 4-8 8-7l2-3 2 4c2 2 1 6-2 6-3 1-4 2-4 5v6h-4V3h-7v4h-4V2c-2 0-3 1-3 3Z" fill="currentColor"/>';
  const HOUSE = '<path d="M-20 0 0-17 20 0v23h-40Z" fill="var(--panel)" stroke="currentColor" stroke-width="2.400" stroke-linejoin="round"/>';
  const NOTE = '<svg class="enough-song" viewBox="0 0 16 18" aria-hidden="true"><path d="M5 14.500V3l9-2v11.500" fill="none" stroke="currentColor" stroke-width="2"/><ellipse cx="3.500" cy="14.500" rx="3" ry="2.300" fill="currentColor"/><ellipse cx="12.500" cy="12.500" rx="3" ry="2.300" fill="currentColor"/></svg>', BELL = '<svg class="enough-song" viewBox="0 0 18 18" aria-hidden="true"><path d="M3 13c2-2 1-9 6-9s4 7 6 9ZM9 4V2M7.500 15.500c1 1.500 2 1.500 3 0" fill="var(--panel)" stroke="currentColor" stroke-width="1.900" stroke-linejoin="round" stroke-linecap="round"/></svg>';
  const head = x => `<span class="enough-head">${K.person(x, null, true)}</span>`;

  /* ---------- parcels on scales ---------- */
  const W4 = {}, weights = (n, m) => W4[n + ':' + m] = W4[n + ':' + m] || (() => { let l = [[]]; for (let i = 0; i < n; i++) l = l.flatMap(x => range(m).map(k => x.concat(k + 1))); return l; })();
  const tilt = (f, w) => { let s = 0; for (let i = 0; i < f.l.length; i++) s += w[f.l[i]]; for (let i = 0; i < f.r.length; i++) s -= w[f.r[i]]; return s > 0 ? 1 : s < 0 ? -1 : 0; };
  /** Which one is the most or the least? -1: two of them. */
  const top = (w, q) => { const up = q === 'most'; let k = 0, two = false; for (let i = 1; i < w.length; i++) if (w[i] === w[k]) two = true; else if (w[i] > w[k] === up) { k = i; two = false; } return two ? -1 : k; };
  /** Parcels that nobody has weighed. */
  const idle = d => range(d.n).filter(i => !d.facts.some(f => f.l.concat(f.r).includes(i)));
  S.scale = {
    facts: d => d.facts.length, range: d => d.facts.concat(d.more || []).some(f => f.l.length + f.r.length > 2) ? d.quick ? 4 : 7 : 5,      // quick: a first look while pictures are dealt
    each(d, more, use, f) { const l = (use ? use.map(i => d.facts[i]) : d.facts).concat(more || []); const all = weights(d.n, S.scale.range(d)); next: for (let j = 0; j < all.length; j++) { const w = all[j]; for (let i = 0; i < l.length; i++) if (tilt(l[i], w) !== l[i].s) continue next; if (d.apart && new Set(w).size < w.length) continue; if (f(w, top(w, d.q))) return; } },
    at: (d, w, x) => w.every(v => d.q === 'most' ? v <= w[x] : v >= w[x]),      // is x at the top, alone or not?
    icon: (d, i) => parcel(i), name: (d, i) => 'parcel ' + LET[i], ask: d => `Which parcel is the ${d.q === 'most' ? 'heaviest' : 'lightest'}?`, voice: (d, i) => `It’s ${LET[i]}. I’m sure.`,
    scene(d, o) {
      const rest = idle(d); return `<div class="enough-bals">${d.facts.map((x, i) => `<span class="${o.lit && o.lit.includes(i) ? 'enough-lit' : ''}">${balance(x)}</span>`).join('')}${o.more ? `<span class="enough-new">${balance(o.more)}</span>` : d.form === 'clue' ? '<span class="enough-free"></span>' : ''}${rest.length ? `<span class="enough-idle">${rest.map(parcel).join('')}</span>` : ''}</div>`;
    },
    mini: (d, w) => `<div class="enough-kgs">${w.map((v, i) => `<span class="${top(w, d.q) === i ? 'enough-top' : ''}">${parcel(i)}<b>${v}<i> kg</i></b></span>`).join('')}</div>`, then: (d, a) => LET[a],
    card: f => balance(f), say: f => `${list(f.l.map(i => LET[i]))} ${f.s ? f.s > 0 ? (f.l.length > 1 ? 'are' : 'is') + ' heavier than' : (f.l.length > 1 ? 'are' : 'is') + ' lighter than' : f.l.length > 1 ? 'weigh as much as' : 'weighs as much as'} ${list(f.r.map(i => LET[i]))}.`,
    /** Why this one is out: a sentence about the fewest scales that show it, or null if it takes too many words. */
    reason(d, x, use) {
      const f = use.map(i => d.facts[i]), up = d.q === 'most', n = i => LET[i], heavy = up ? 'heavier' : 'lighter', side = (y, i) => y.l.includes(i) ? [y.l, y.r, y.s] : y.r.includes(i) ? [y.r, y.l, -y.s] : null;      // [this side, the other side, 1 = this side goes down]
      if (f.length === 1) { const [me, other, s] = side(f[0], x); if (me.length + other.length === 2) return s ? `${n(x)} goes ${s > 0 ? 'down' : 'up'} against ${n(other[0])}.` : null; if (me.length === 2 && other.length === 1 && up) return `${n(other[0])} alone ${s ? 'is heavier than' : 'weighs as much as'} ${list(me.map(n))}.`; if (me.length === 1 && other.length === 2 && !up) return `${n(x)} alone ${s ? 'is heavier than' : 'weighs as much as'} ${list(other.map(n))}.`; return null; }
      if (f.length === 2) {
        const e = f.find(y => !y.s && y.l.length + y.r.length === 2 && side(y, x)), o = f.find(y => y !== e); if (e) { const z = side(e, x)[1][0], t = side(o, z); if (t && t[1].length === 1 && t[0].length === 1) return `${n(x)} weighs as much as ${n(z)}, and ${n(t[1][0])} is ${heavy}.`; }
        const two = f.find(y => y.l.length + y.r.length === 4), s1 = f.find(y => y !== two); if (two && s1.l.length + s1.r.length === 2 && side(two, x)) { const [me, other, down] = side(two, x), z = me.find(i => i !== x), t = side(s1, z); if (t && other.includes(t[1][0]) && t[2] === (up ? 1 : -1) && down * t[2] <= 0) { const w = other.find(i => i !== t[1][0]); return `${n(z)} is ${heavy} than ${n(t[1][0])}, so ${n(x)} must be ${up ? 'lighter' : 'heavier'} than ${n(w)}.`; } }
      }
      return null;
    },
    out(d, x, more) { const all = more ? Object.assign({}, d, { facts: d.facts.concat(more) }) : d, use = blame(all, x), word = d.q === 'most' ? 'heaviest' : 'lightest', i = use ? -1 : all.facts.findIndex(f => !f.s && f.l.length + f.r.length === 2 && f.l.concat(f.r).includes(x)); if (!use) { const f = all.facts[i], z = f.l[0] === x ? f.r[0] : f.l[0]; return { lit: [i], say: `${LET[x]} weighs as much as ${LET[z]}. So ${LET[x]} isn’t the ${word} alone.` }; }
      const r = S.scale.reason(all, x, use); return { lit: use, say: !r ? `Together these scales show it: ${LET[x]} isn’t the ${word}.` : r.split(' ').length > 9 ? r : `${r} So ${LET[x]} isn’t the ${word}.` }; }
  };

  /* ---------- a timetable with leaves on it. A time is one number: minutes since midnight ---------- */
  const min = E.min = t => t[0] * 60 + t[1] * 10 + t[2], time = E.time = m => [Math.floor(m / 60), Math.floor(m % 60 / 10), m % 10], clock = E.clock = m => `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`;
  /** Every time that can be under the leaves of this row. */
  const digits = r => range(60).filter(m => (r.hide[0] || Math.floor(m / 10) === r.t[1]) && (r.hide[1] || m % 10 === r.t[2])).map(m => r.t[0] * 60 + m);
  const shown = (r, html) => { const L = html ? LEAF : '▓'; return `${r.t[0]}:${r.hide[0] ? L : r.t[1]}${r.hide[1] ? L : r.t[2]}`; };
  const sheet = (rows, o) => `<div class="enough-sheet"${o.cls ? ` data-kind="${o.cls}"` : ''}>${rows.map((x, i) => `<div class="enough-line${o.lit && o.lit.includes(i) ? ' enough-lit' : ''}${o.top === i ? ' enough-top' : ''}"><b>${x[0]}</b><span class="enough-t">${x[1]}</span></div>`).join('')}</div>`;
  /** A time in a world: the digits that were under a leaf stand out. */
  const filled = (r, m) => { const [h, a, b] = time(m); return `${h}:${r.hide[0] ? `<u>${a}</u>` : a}${r.hide[1] ? `<u>${b}</u>` : b}`; };
  const pickRow = (d, w) => { if (d.q === 'at') { const l = w.map((m, i) => m === d.v ? i : -1).filter(i => i >= 0); return l.length === 1 ? l[0] : l.length ? -1 : null; } return top(w, d.q === 'first' ? 'least' : 'most'); };
  /** A list from early to late, row x at the minute asked for: is there a time left for row i, when only x and the rows that can be read stand around it? */
  const room = (d, x, i) => { const D = d.rows.map((r, j) => j === x ? [d.v] : digits(r)), sure = range(D.length).filter(j => j !== i && D[j].length === 1), lo = Math.max(-1, ...sure.filter(j => j < i).map(j => D[j][0])), hi = Math.min(1440, ...sure.filter(j => j > i).map(j => D[j][0])); return D[i].some(m => m > lo && m < hi); };
  S.times = {
    facts: d => d.rows.length,
    each(d, more, use, f) {
      const D = d.rows.map((r, i) => more && more.row === i ? [min(more.t || r.t)] : digits(r)), w = [];
      if (d.sorted) {      // one world for every bus that can have this time: before it the earliest times, after it the next ones
        for (let i = 0; i < D.length; i++) if (D[i].includes(d.v)) { let last = -1, ok = true; const z = D.map((l, j) => { const m = j === i ? d.v > last ? d.v : undefined : l.find(q => q > last && (j > i || q < d.v)); if (m === undefined) ok = false; else last = m; return m; }); if (ok && f(z, i)) return; }
        return;
      }
      const go = i => { if (i === D.length) { const a = pickRow(d, w); return a !== null && f(w.slice(), a); } for (const m of D[i]) { w.length = i; if (d.apart && w.includes(m)) continue; w[i] = m; if (go(i + 1)) return true; } w.length = i; return false; }; go(0);
    },
    /** Lift leaf k: is it settled then, whatever is under it? (A digit that can't be there doesn't count.) */
    sure: (d, k) => digits(d.rows[d.leaves[k]]).every(m => { const x = { row: d.leaves[k], t: time(m) }; if (settled(d, x) !== null) return true; let any = false; if (d.apart) S.times.each(d, x, null, () => any = true); return !!d.apart && !any; }),
    icon: () => '', name: (d, i) => 'the ' + d.rows[i].name + ' bus', ask: d => d.q === 'at' ? `Only one bus leaves at ${clock(d.v)}. Which one?` : `Which bus leaves ${d.q}?`, voice: (d, i) => `It’s the ${d.rows[i].name} bus. I’m sure.`,
    scene: (d, o) => sheet(d.rows.map((r, i) => [esc(r.name), o.more && o.more.row === i ? filled(r, min(r.t)) : shown(r, true)]), { lit: o.lit }), then: (d, a) => d.rows[a].name,
    mini: (d, w) => sheet(d.rows.map((r, i) => [esc(r.name), filled(r, w[i])]), { top: pickRow(d, w) }),
    out(d, x) {
      const r = d.rows[x], D = d.rows.map(digits), n = i => d.rows[i].name, at = clock, hid = i => d.rows[i].hide[0] || d.rows[i].hide[1];
      if (d.q === 'at') {
        if (!D[x].includes(d.v)) return { lit: [x], say: hid(x) ? `Look at what you can read: ${n(x)} can’t leave at ${at(d.v)}.` : `${n(x)} leaves at ${at(min(r.t))}, not at ${at(d.v)}.` };
        const L = Math.max(...range(x).map(i => Math.min(...D[i])), -1), up = x > 0 && L >= d.v; const j = up ? range(x).find(i => Math.min(...D[i]) >= d.v) : range(D.length).find(i => i > x && Math.max(...D[i]) <= d.v);
        const stuck = range(D.length).find(i => i !== x && !room(d, x, i));
        return j === undefined ? { lit: range(D.length), say: stuck === undefined ? `With ${n(x)} at ${at(d.v)}, the others don’t fit into the list.` : `With ${n(x)} at ${at(d.v)}, no time is left for ${n(stuck)}.` } : { lit: [Math.min(x, j), Math.max(x, j)], say: `${n(j)} comes ${j < x ? 'before' : 'after'} ${n(x)} and leaves at ${at(j < x ? Math.min(...D[j]) : Math.max(...D[j]))} ${hid(j) ? j < x ? 'or later' : 'or earlier' : ''}`.trim() + '.' };
      }
      const early = d.q === 'first', j = range(D.length).filter(i => i !== x).sort((a, b) => early ? Math.max(...D[a]) - Math.max(...D[b]) : Math.min(...D[b]) - Math.min(...D[a]))[0], m = early ? Math.max(...D[j]) : Math.min(...D[j]);
      const same = (early ? Math.min(...D[x]) : Math.max(...D[x])) === m;      // they could leave in the same minute
      return { lit: [x, j].sort(), say: `${n(j)} leaves at ${at(m)}${hid(j) ? early ? ' at the latest' : ' at the earliest' : ''}. ${same ? `${n(x)} can’t leave ${early ? 'before' : 'after'} that` : `That is ${early ? 'before' : 'after'} ${n(x)}`}.` };
    }
  };

  /* ---------- whole times under leaves, and what somebody remembers about them ---------- */
  const PERM = {}, perms = n => PERM[n] = PERM[n] || (() => { const o = [], go = (l, r) => { if (!r.length) o.push(l); r.forEach((x, i) => go(l.concat(x), r.filter((_, j) => j !== i))); }; go([], range(n)); return o; })();      // place of each bus
  const RULE = {
    before: (x, p) => p[x.a] < p[x.b], right: (x, p) => p[x.a] === p[x.b] + 1, first: (x, p) => p[x.a] === 0, last: (x, p) => p[x.a] === p.length - 1, notfirst: (x, p) => p[x.a] !== 0, notlast: (x, p) => p[x.a] !== p.length - 1, mid: (x, p) => (p[x.a] - p[x.b]) * (p[x.a] - p[x.c]) < 0
  };
  /** The same for somebody who hears "between A and B" as "first A, then B": the puzzles are dealt so that it makes no difference. */
  const ONEWAY = Object.assign({}, RULE, { mid: (x, p) => p[x.b] < p[x.a] && p[x.a] < p[x.c] });
  S.order = {
    facts: d => d.notes.length,
    each(d, more, use, f) { const l = (use ? use.map(i => d.notes[i]) : d.notes).concat(more || []), rule = d.oneway ? ONEWAY : RULE; for (const p of perms(d.rows.length)) if (l.every(x => rule[x.t](x, p)) && f(p, d.q === 'first' ? p.indexOf(0) : p.indexOf(p.length - 1))) return; },
    icon: () => '', name: S.times.name, ask: d => `Which bus leaves ${d.q}?`, voice: S.times.voice, then: S.times.then,
    scene: (d, o) => sheet(d.rows.map(r => [esc(r.name), `${LEAF}${LEAF}`]), { cls: 'whole' }),
    mini: (d, p) => `<ol class="enough-order">${range(p.length).map(k => { const i = p.indexOf(k); return `<li class="${k === (d.q === 'first' ? 0 : p.length - 1) ? 'enough-top' : ''}">${esc(d.rows[i].name)}</li>`; }).join('')}</ol>`,
    say(x, d) { const n = i => d.rows[i].name; return { before: () => `${n(x.a)} leaves before ${n(x.b)}.`, right: () => `${n(x.a)} leaves right after ${n(x.b)}.`, first: () => `${n(x.a)} leaves first.`, last: () => `${n(x.a)} leaves last.`, notfirst: () => `${n(x.a)} doesn’t leave first.`, notlast: () => `${n(x.a)} doesn’t leave last.`, mid: () => `${n(x.a)} leaves somewhere between ${n(x.b)} and ${n(x.c)}.` }[x.t](); },
    out(d, x, more) { const all = more ? Object.assign({}, d, { notes: d.notes.concat(more) }) : d, use = blame(all, x) || range(all.notes.length); return { lit: use, say: use.length === 1 ? `${S.order.say(all.notes[use[0]], d)} So ${d.rows[x].name} isn’t ${d.q}.` : `With ${d.rows[x].name} ${d.q}, these notes can’t all be true.` }; }
  };

  /* ---------- a bus and the ships: which one do you catch? ---------- */
  S.ship = {
    facts: () => 1, minutes: d => digits(d.bus).filter(m => (d.notes || []).every(x => x.t === 'after' ? m > x.v : m < x.v)), at: r => min(r.t),
    each(d, more, use, f) { for (const m of S.ship.minutes(d)) { const there = m + d.ride, i = d.rows.findIndex(r => S.ship.at(r) >= there); if (f(m, i < 0 || S.ship.at(d.rows[i]) === there ? -1 : i)) return; } },
    icon: () => '', name: (d, i) => 'the ' + d.rows[i].name, ask: () => 'You take this bus and then the next ship. Which ship is it?', voice: (d, i) => `It’s the ${d.rows[i].name}. I’m sure.`, then: (d, a) => 'the ' + d.rows[a].name,
    say: x => `The bus leaves ${x.t} ${clock(x.v)}.`,
    scene: (d, o) => `<div class="enough-pair">${sheet([['Bus', shown(d.bus, true)]], { lit: o.lit && o.lit.includes(9) ? [0] : null, cls: 'bus' })}${sheet(d.rows.map(r => [esc(r.name), clock(S.ship.at(r))]), { lit: o.lit })}</div>`,
    mini: (d, m) => { const i = d.rows.findIndex(r => S.ship.at(r) > m + d.ride); return `<ol class="enough-trip"><li>bus <b>${filled(d.bus, m)}</b></li><li>there <b>${clock(m + d.ride)}</b></li><li class="enough-top">${esc(d.rows[i].name)} <b>${clock(S.ship.at(d.rows[i]))}</b></li></ol>`; },
    out(d, x) { const l = S.ship.minutes(d).map(m => m + d.ride), early = l[0], late = l[l.length - 1], t = S.ship.at(d.rows[x]), prev = d.rows[x - 1]; return t < early ? { lit: [9, x], say: `You are there at ${clock(early)} at the earliest. The ${d.rows[x].name} has left.` } : { lit: [9, x - 1], say: `You are there by ${clock(late)}, in time for the ${prev.name}.` }; }
  };

  /* ---------- a dog's prints in the snow ---------- */
  const AT = { 3: [[62, 44], [258, 44], [160, 134]], 4: [[56, 42], [264, 42], [56, 134], [264, 134]] };
  const WALKS = new WeakMap();
  S.snow = {
    facts: d => d.n,
    /** Every walk that uses each trail exactly once, worked out once for each picture. */
    walks(d) { let l = WALKS.get(d.trails); if (l) return l; l = []; const T = d.trails, go = (at, left, way) => { if (!left.length) l.push({ way, from: T[way[0]][0], to: at }); for (const i of left) if (T[i][0] === at) go(T[i][1], left.filter(x => x !== i), way.concat(i)); }; for (let h = 0; h < d.n; h++) go(h, range(T.length), []); WALKS.set(T, l); return l; },
    each(d, more, use, f) { const all = (d.notes || []).concat(more || []); for (const w of S.snow.walks(d)) if (all.every(x => S.snow.holds(d, w, x)) && f(w, w.to)) return; },
    holds(d, w, x) { const seq = w.way.map(i => d.trails[i][1]); return x.t === 'slept' ? w.from === x.a : x.t === 'notslept' ? w.from !== x.a : x.t === 'first' ? seq[0] === x.a : x.t === 'before' ? w.way.indexOf(x.i) < w.way.indexOf(x.j) : x.t === 'last' ? d.trails[w.way[w.way.length - 1]][0] === x.a : w.to !== x.a; },
    icon: (d, i) => `<svg class="enough-ic" viewBox="-23 -20 46 46" aria-hidden="true">${HOUSE}<text y="17" text-anchor="middle" font-size="20" font-weight="800">${i + 1}</text></svg>`, name: (d, i) => 'house ' + (i + 1), ask: () => 'In which house is the dog now?', voice: (d, i) => `It’s in house ${i + 1}. I’m sure.`, then: (d, a) => 'house ' + (a + 1),
    /** o.lit: this house, o.way: the walk in its order, with the dog at the end. */
    scene(d, o) {
      const P = AT[d.n], way = o.way;
      const door = (h, to) => { const [x, y] = P[h], up = y < 90; return d.n < 4 || P[to][0] === x ? [x, y] : [x, y + (P[to][1] === y ? up ? -5 : 5 : up ? 9 : -9)]; };      // across and along start at different corners, so that prints don't run over each other
      const paths = d.trails.map(([a, b], i) => {
        const A = door(a, b), B = door(b, a), dx = B[0] - A[0], dy = B[1] - A[1], L = Math.hypot(dx, dy), nx = -dy / L, ny = dx / L, two = d.trails.some(([p, q]) => p === b && q === a), bend = two ? 13 : 6, off = two ? 7 : 0, F = [A[0] + nx * off, A[1] + ny * off], T = [B[0] + nx * off, B[1] + ny * off];
        const M = [(F[0] + T[0]) / 2 + nx * bend, (F[1] + T[1]) / 2 + ny * bend], q = t => [(1 - t) ** 2 * F[0] + 2 * t * (1 - t) * M[0] + t * t * T[0], (1 - t) ** 2 * F[1] + 2 * t * (1 - t) * M[1] + t * t * T[1]], t0 = 32 / L, t1 = 1 - 33 / L, dim = o.lit !== undefined && a !== o.lit && b !== o.lit;
        let s = ''; const n = Math.round((t1 - t0) * L / 13); for (let z = 0; z < n; z++) { const t = t0 + (t1 - t0) * z / n, [x, y] = q(t), [x2, y2] = q(t + 0.01), r = Math.atan2(y2 - y, x2 - x) * 180 / Math.PI + 90; s += `<g transform="translate(${f1(x + nx * (z % 2 ? 2.600 : -2.600))} ${f1(y + ny * (z % 2 ? 2.600 : -2.600))}) rotate(${Math.round(r)})"><ellipse cy="1.500" rx="2.300" ry="1.900"/><circle cx="-2.300" cy="-1.400" r=".9"/><circle cy="-2.300" r=".9"/><circle cx="2.300" cy="-1.400" r=".9"/></g>`; }
        const [ex, ey] = q(t1 + 0.012), [ex0, ey0] = q(t1 - 0.03), r = Math.atan2(ey - ey0, ex - ex0) * 180 / Math.PI, num = way ? way.indexOf(i) + 1 : 0, [mx, my] = q(0.5);
        return `<g class="enough-trail${dim ? ' enough-dim' : ''}" fill="currentColor">${s}<path d="M-6-5 4 0l-10 5Z" transform="translate(${f1(ex)} ${f1(ey)}) rotate(${Math.round(r)})"/>${num ? `<circle cx="${f1(mx)}" cy="${f1(my)}" r="9" fill="var(--mark)"/><text x="${f1(mx)}" y="${f1(my + 4.500)}" text-anchor="middle" font-size="13" font-weight="800" style="fill:var(--onmark)">${num}</text>` : ''}</g>`;
      });
      const end = way ? d.trails[way[way.length - 1]][1] : -1;
      return `<svg class="enough-map" viewBox="14 6 292 158" aria-hidden="true">${paths.join('')}${P.map((p, i) => `<g transform="translate(${p[0]} ${p[1]})"${end === i ? ' class="enough-here"' : ''}>${HOUSE}${end === i ? `<g transform="translate(0 12) scale(1.050)">${DOG}</g><text x="-26" y="-6" font-size="15" font-weight="800">${i + 1}</text>` : `<text y="17" text-anchor="middle" font-size="19" font-weight="800">${i + 1}</text>`}</g>`).join('')}</svg>`;
    },
    /** The walk in its order, small: houses are numbers, the dog stands where it ends. */
    mini(d, w) {
      const P = d.n < 4 ? [[26, 17], [134, 17], [80, 85]] : [[26, 17], [134, 17], [26, 85], [134, 85]];
      const lines = w.way.map((i, k) => { const [a, b] = d.trails[i], A = P[a], B = P[b], L = Math.hypot(B[0] - A[0], B[1] - A[1]), ux = (B[0] - A[0]) / L, uy = (B[1] - A[1]) / L, two = d.trails.some(([p, q]) => p === b && q === a), o = two ? 9 : 0, x = A[0] + ux * 17 - uy * o, y = A[1] + uy * 17 + ux * o, X = B[0] - ux * 19 - uy * o, Y = B[1] - uy * 19 + ux * o, r = Math.atan2(uy, ux) * 180 / Math.PI, t = d.n > 3 && a + b === 3 ? 0.16 : 0.42, mx = x + (X - x) * t, my = y + (Y - y) * t;
        return `<path d="M${f1(x)} ${f1(y)}L${f1(X)} ${f1(Y)}" stroke="currentColor" stroke-width="1.700"/><path d="M-5-4.500 4 0l-9 4.500Z" transform="translate(${f1(X)} ${f1(Y)}) rotate(${Math.round(r)})" fill="currentColor"/><circle cx="${f1(mx)}" cy="${f1(my)}" r="7.500" fill="var(--mark)"/><text x="${f1(mx)}" y="${f1(my + 4)}" text-anchor="middle" font-size="11.500" font-weight="800" style="fill:var(--onmark)">${k + 1}</text>`; }).join('');
      return `<svg class="enough-map" viewBox="0 0 160 102" data-way="${w.way.join()}" aria-hidden="true">${lines}${P.map((p, i) => `<g transform="translate(${p[0]} ${p[1]})"><circle r="13.500" fill="var(--panel)" stroke="${w.to === i ? 'var(--mark)' : 'currentColor'}" stroke-width="${w.to === i ? 3 : 1.900}"/>${w.to === i ? `<g transform="translate(1 1) scale(.7)">${DOG}</g><text x="${p[0] < 80 ? -20 : 20}" y="5" text-anchor="middle" font-size="13" font-weight="800">${i + 1}</text>` : `<text y="5" text-anchor="middle" font-size="14" font-weight="800">${i + 1}</text>`}</g>`).join('')}</svg>`;
    },
    say: x => x.t === 'before' ? `It went ${x.p[0] + 1} → ${x.p[1] + 1} before it went ${x.q[0] + 1} → ${x.q[1] + 1}.` : ({ slept: `The dog slept in house ${x.a + 1}.`, notslept: `The dog didn’t sleep in house ${x.a + 1}.`, first: `Its first walk ended at house ${x.a + 1}.`, last: `Its last walk began at house ${x.a + 1}.`, notnow: `It isn’t in house ${x.a + 1} now.` }[x.t]),
    count: (d, x) => [d.trails.filter(t => t[1] === x).length, d.trails.filter(t => t[0] === x).length],
    out(d, x, more) { const [i, o] = S.snow.count(d, x), n = k => ['never', 'once', 'twice', 'three times'][k], round = range(d.n).every(q => { const [a, b] = S.snow.count(d, q); return a === b; }), slept = round && d.notes.find(z => z.t === 'slept'), not = round && d.notes.find(z => z.t === 'notslept' && z.a === x); return { lit: x, say: slept && i ? `A round trip: the dog is back where it slept, in house ${slept.a + 1}.` : not ? `The dog didn’t sleep in house ${x + 1}, so its round trip doesn’t end there.` : !i && !o ? `No prints at house ${x + 1}. The dog wasn’t there.` : i === o ? more ? `${S.snow.say(more)} Then it can’t be in house ${x + 1}.` : `House ${x + 1}: in ${n(i)}, out ${n(o)}. The dog went on.` : `House ${x + 1}: in ${n(i)}, out ${n(o)}. The dog has left.` }; }
  };

  /* ---------- coats on hooks ---------- */
  /** Who is at home, one bit per person. First come the ones with the fewest people on the side the question is about: so nobody stands outside in the picture for no reason. */
  const CROWD = {}, crowd = (n, side) => CROWD[n + ':' + side] = CROWD[n + ':' + side] || range(1 << n).map(h => [range(n).filter(i => !!(h >> i & 1) === side).length, h]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(x => x[1]);
  S.hooks = {
    facts: () => 1,
    each(d, more, use, f) {
      const n = d.people.length, side = d.q === 'sing', all = d.notes.concat(more || []);
      for (const h of crowd(n, side)) {      // bit i: at home
        const at = i => h >> i & 1; if (!d.coat.every((c, i) => d.rule === 'out' ? at(i) || !c : !at(i) || c)) continue;
        for (let i = 0; i < n; i++) if (!!at(i) === side && all.every(x => S.hooks.holds(d, { h, who: i }, x)) && f({ h, who: i }, i)) return;
      }
    },
    /** Is this fact true in this world? 'coat' is about the one who rings or sings: is that one's coat on the hook? */
    holds(d, w, x) { const n = d.people.length, at = i => !!(w.h >> i & 1), home = range(n).filter(at).length; return x.t === 'is' ? at(x.a) === x.home : x.t === 'only' ? (x.home ? home : n - home) === x.k : x.t === 'least' ? (x.home ? home : n - home) >= x.k : x.t === 'coat' ? d.coat[w.who] === x.on : x.l.every(i => at(i) === x.home); },
    icon: (d, i) => head(d.people[i]), name: (d, i) => d.people[i].name, ask: d => d.q === 'sing' ? 'Somebody at home is singing. Who?' : 'Somebody who is out rings the bell. Who?', voice: (d, i) => `It’s ${d.people[i].name}. I’m sure.`, then: (d, a) => d.people[a].name,
    rule: d => d.rule === 'out' ? 'Nobody here goes out without their coat.' : 'Whoever is at home has hung up their coat.', some: d => `One or more of them are ${d.q === 'sing' ? 'at home' : 'out'}.`,
    scene: (d, o) => `<div class="enough-hooks" style="--n:${d.people.length}">${d.people.map((x, i) => `<span class="${o.lit === i ? 'enough-lit' : ''}">${hook(COL[x.col], d.coat[i])}<i class="enough-bust">${K.person(x, null)}</i><b>${esc(x.name)}</b></span>`).join('')}</div>`,
    mini(d, w) { const one = i => `<span class="enough-in${w.who === i ? ' enough-top' : ''}" data-p="${i}">${head(d.people[i])}${w.who === i ? d.q === 'sing' ? NOTE : BELL : ''}</span>`, in_ = range(d.people.length).filter(i => w.h >> i & 1), out_ = range(d.people.length).filter(i => !(w.h >> i & 1)); return `<div class="enough-home"><span class="enough-roof"><svg viewBox="0 0 100 16" preserveAspectRatio="none" aria-hidden="true"><path d="M2 15 50 2l48 13" fill="none" stroke="currentColor" stroke-width="2.200" vector-effect="non-scaling-stroke"/></svg></span><span class="enough-inside">${in_.map(one).join('')}</span><span class="enough-outside">${out_.map(one).join('')}</span></div>`; },
    say(x, d) { const n = i => d.people[i].name, where = x.home ? 'at home' : 'out'; return x.t === 'is' ? `${n(x.a)} is ${where}.` : x.t === 'only' ? `Exactly ${NUM[x.k]} ${x.k > 1 ? 'are' : 'is'} ${where}.` : x.t === 'least' ? `At least ${NUM[x.k]} ${x.k > 1 ? 'are' : 'is'} ${where}.` : x.t === 'coat' ? `The one who ${d.q}s ${x.on ? d.q === 'sing' ? 'has hung up their coat' : 'left their coat on the hook' : 'is wearing their coat'}.` : `${list(x.l.map(n))} are ${x.l.length > 2 ? 'all' : 'both'} ${where}.`; },
    out(d, x, more) { const n = d.people[x].name, note = more || d.notes.find(z => { let some = false; S.hooks.each(Object.assign({}, d, { notes: [z] }), null, null, (w, a) => some = a === x); return !some; }); return d.q === 'sing' && d.rule === 'in' && !d.coat[x] ? { lit: x, say: `No coat on ${n}’s hook. So ${n} isn’t at home.` } : d.q === 'ring' && d.rule === 'out' && d.coat[x] ? { lit: x, say: `${n}’s coat is here. So ${n} isn’t out.` } : { lit: x, say: note ? `${S.hooks.say(note, d)} So it isn’t ${n}.` : `The notes say more. So it isn’t ${n}.` }; }
  };

  /* ---------- a bill with leaves on it ---------- */
  S.bill = {
    facts: () => 1,
    each(d, more, use, f) { const [a, b] = d.things; if (d.pieces) { for (let x = 1; x < d.pieces; x++) { const y = d.pieces - x; if (Math.floor((x * a.p + y * b.p) / 10) === d.tens && f([x, y], d.values.indexOf(x))) return; } return; } for (let x = 1; x * a.p < d.total; x++) { const rest = d.total - x * a.p; if (rest % b.p === 0 && f([x, rest / b.p], d.values.indexOf(x))) return; } },
    icon: () => '', name: (d, i) => `${d.values[i]} ${d.values[i] > 1 ? d.things[0].many : d.things[0].one}`, ask: d => `How many ${d.things[0].many} are on the bill?`, voice: (d, i) => `${cap(NUM[d.values[i]] || String(d.values[i]))}. I’m sure.`, then: (d, a) => String(d.values[a]),
    paper: (d, rows, total) => `<div class="enough-sheet" data-kind="bill">${rows.map(([l, r]) => `<div class="enough-line"><b>${l}</b><span class="enough-t">${r}</span></div>`).join('')}<div class="enough-line enough-total"><b>${d.pieces ? d.pieces + ' things' : 'together'}</b><span class="enough-t">${total}</span></div></div>`,
    scene: d => S.bill.paper(d, d.things.map(x => [`${LEAF} ${x.many}`, `<i>${x.p} each</i>`]), d.pieces ? `${d.tens}${LEAF}` : d.total),
    mini: (d, w) => S.bill.paper(d, d.things.map((x, i) => [`<u>${w[i]}</u> ${w[i] > 1 ? x.many : x.one}`, String(w[i] * x.p)]), d.pieces ? `${d.tens}<u>${(w[0] * d.things[0].p + w[1] * d.things[1].p) % 10}</u>` : d.total),
    out(d, x) {
      const [a, b] = d.things, k = d.values[x], w = k > 1 ? a.many : a.one; if (d.pieces) { const y = d.pieces - k; return { lit: 0, say: y < 1 ? `${k} ${w} would leave no ${b.one} at all.` : `${k} ${w} and ${y} ${y > 1 ? b.many : b.one} make ${k * a.p + y * b.p}, not ${d.tens}0 to ${d.tens}9.` }; }
      const rest = d.total - k * a.p, cost = `${k} ${w} ${k > 1 ? 'cost' : 'costs'} ${k * a.p}`; return { lit: 0, say: rest < 0 ? `${cost}. That is more than ${d.total}.` : rest === 0 ? `${cost}. Nothing is left for ${an(b.one)}.` : `${cost}. That leaves ${rest}, and ${an(b.one)} costs ${b.p}.` };
    }
  };

  /* ---------- a few parcels, one number under a leaf, and a friend who saw it ---------- */
  const RANK = n => n > 3 ? ['lightest', 'second lightest', 'second heaviest', 'heaviest'] : ['lightest', 'middle one', 'heaviest'], SETS = {};
  /** All sets of n different whole numbers with this sum, none above most. */
  const packs = E.packs = d => { const n = d.n || 3, most = d.most || d.total, k = n + ':' + d.total + ':' + most; if (SETS[k]) return SETS[k]; const o = [], go = (l, low, left) => { const rest = n - l.length; if (!rest) { if (!left) o.push(l); return; } for (let v = low; v <= most && v * rest <= left; v++) go(l.concat(v), v + 1, left - v); }; go([], 1, d.total); return SETS[k] = o; };
  const kilos = E.kilos = v => `${v} ${v > 1 ? 'kilos' : 'kilo'}`, some = E.some = d => NUM[d.n || 3];
  S.sum = {
    facts: () => 1, fits: d => { const all = packs(d), n = v => all.filter(w => w[d.hide] === v).length; return all.filter(w => (n(w[d.hide]) === 1) === d.friend); },
    each(d, more, use, f) { for (const w of S.sum.fits(d)) if (f(w, d.values.indexOf(w[d.ask]))) return; },
    icon: () => '', name: (d, i) => kilos(d.values[i]), ask: d => `How much does the ${RANK(d.n)[d.ask]} weigh?`, voice: (d, i) => `${cap(kilos(d.values[i]))}. I’m sure.`, then: (d, a) => String(d.values[a]),
    scene: d => `<div class="enough-pair" data-kind="sum"><div class="enough-sheet" data-kind="bill"><div class="enough-line"><b>${d.n || 3} parcels, whole kilos, all different</b></div><div class="enough-line"><b>together</b><span class="enough-t">${d.total}<i> kg</i></span></div><div class="enough-line"><b>the ${RANK(d.n)[d.hide]}</b><span class="enough-t">${LEAF}<i> kg</i></span></div></div>`
      + `<div class="enough-friend">${head(d.people[0])}<p>I saw the number. ${d.friend ? `So I know all ${some(d)}.` : `I still don’t know all ${some(d)}.`}</p></div></div>`,
    mini: (d, w) => `<div class="enough-kgs" data-n="${w.length}">${w.map((v, i) => { const s = i * 6 / w.length; return `<span class="${i === d.ask ? 'enough-top' : ''}"><svg class="enough-ic" viewBox="0 0 30 32" aria-hidden="true"><path d="M10 5l5 4 5-4" stroke="currentColor" stroke-width="1.700" fill="none"/><rect x="${f1(5 - s)}" y="${f1(15.5 - s * 2)}" width="${f1(20 + s * 2)}" height="${f1(14.5 + s * 2)}" rx="2.500" fill="var(--panel)" stroke="currentColor" stroke-width="1.900"/></svg><b>${i === d.hide ? `<u>${v}</u>` : v}<i> kg</i></b></span>`; }).join('')}</div>`,
    out(d, x) { const v = d.values[x], l = packs(d).filter(w => w[d.ask] === v), who = d.people[0].name; if (!l.length) return { lit: 0, say: `With ${v}, no ${some(d)} different numbers make ${d.total}.` }; const h = l[0][d.hide], n = packs(d).filter(w => w[d.hide] === h).length; return { lit: 0, say: d.friend ? `Then ${who} saw ${an(h)}. But ${n} sets of ${some(d)} fit that.` : `Then ${who} saw ${an(h)}, and would have known all ${some(d)}.` }; }
  };

  /* ---------- the picture ---------- */
  const scene = (d, o) => set(d).scene(d, o || {});
  const words = (d, i) => typeof d.notes[i] === 'string' ? d.notes[i] : set(d).say(d.notes[i], d);
  const notes = (d, lit) => (d.lines || []).map(t => `<p>${esc(t)}</p>`).join('') + d.notes.map((x, i) => `<p class="${lit && lit.includes(i) ? 'enough-lit' : ''}">${esc(words(d, i))}</p>`).join('');
  const voice = (d, mood) => `<div class="enough-voice" data-mood="${mood || 'sure'}"><span>${TR.cases ? TR.cases.voice(mood || 'sure') : ''}</span><p>${esc(set(d).voice(d, d.voice))}</p></div>`;
  /** The candidates, some of them crossed out. st: { i: 'no' | 'yes' } */
  const X = '<svg class="enough-x" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5 5 19"/></svg>', V = '<svg class="enough-x" viewBox="0 0 24 24" aria-hidden="true"><path d="m4 13 5 5L20 6"/></svg>';
  const row = (d, st, plus) => `${plus ? `<p class="enough-plus">${plus}</p>` : ''}<div class="enough-who" style="--n:${d.opts.length}">${d.opts.map((t, i) => `<span class="${st[i] ? 'enough-' + st[i] : ''}">${set(d).icon(d, i)}<b>${esc(t)}</b>${st[i] === 'no' ? X : st[i] === 'yes' ? V : ''}</span>`).join('')}</div>`;
  /** Two worlds side by side. two: [[option, world] …], bad: the second one is what the answer can't explain. */
  const worlds = (d, two, plus) => `${plus ? `<p class="enough-plus">${plus}</p>` : ''}<div class="enough-two">${two.map(([a, w], i) => w === null ? '<div class="enough-w enough-empty"></div>' : `<div class="enough-w enough-w${i}">${set(d).mini(d, w)}<p>→ ${esc(set(d).then(d, a))}</p></div>`).join('')}</div>`;
  function sizes(d, b) {
    const fs = TR.ui && TR.ui.fs || 1, tight = b.wide || b.h < 420 * fs, W = Math.min(b.w, 560), n = (d.lines || []).length + d.notes.length, rows_ = d.rows ? d.rows.length : 3, least = Math.max(tight ? 84 : 120, { times: 10 + 19 * fs * rows_, order: 10 + 15.5 * fs * rows_, ship: 24 + 19 * fs * (rows_ + 1), bill: 10 + 21 * fs * rows_, sum: 62 + 22 * fs * rows_ }[d.set] || 0), said = (d.lines || []).concat(d.notes.map((_, i) => words(d, i))); let f, low, sh, wh;
    for (f of tight ? [13, 12.5, 12, 11.5, 11] : [15.5]) {      // smaller words only where there is no other way
      const line = f * fs * 1.2, room = (W - (tight ? 18 : 28)) / (f * fs * 0.54), rows = l => Math.ceil(l / room) * line;
      const plus = tight || d.form === 'who' || d.set === 'scale' ? 0 : rows(Math.max(...range(3).map(k => d.form === 'leaf' ? 36 : told(d, k).length + 2))) + 16;      // the chosen fact above the worlds; where there is little room only its key shows it
      low = tight ? { snow: 104, times: 30 + d.opts.length * 15 * fs, order: 28 + 42 * fs, ship: 28 + 46 * fs, bill: 28 + 48 * fs, hooks: 78 + 16 * fs }[d.set] || 48 + 32 * fs : 168 + plus; wh = tight ? Math.floor(low) - 4 : 154;
      sh = b.h - TR.sum(said.map(t => rows(t.length) + (tight ? 5 : 8))) - low - (tight ? 14 : 30); if (sh >= least) break;
    }
    sh = Math.max(least, Math.min(sh, tight ? 190 : 290));
    const slots = d.set === 'scale' ? d.facts.length + (d.form === 'clue' ? 1 : 0) + (idle(d).length ? 1 : 0) : 1, big = c => Math.min((W / c - 10) / 128, (sh / Math.ceil(slots / c) - 10) / 84), cols = [1, 2, 3, 4].reduce((a, c) => big(c) > big(a) + 0.02 ? c : a, 1);
    return { W, tight, f, sh: Math.floor(sh), low: Math.floor(low), wh, n, cols, rows: Math.ceil(slots / cols) };
  }
  E.sizes = sizes;
  function plate(d, w, b) {
    const z = sizes(d, b);
    return `<div class="enough-box enough-${d.set}${z.tight ? ' enough-tight' : ''}" style="width:${z.W}px;min-height:${Math.min(b.h, 660)}px;--sh:${z.sh}px;--low:${z.low}px;--wh:${z.wh}px;--f:${z.f}px;--cols:${z.cols};--rows:${z.rows}"><div class="enough-scene" data-at="scene">${scene(d)}</div>${z.n ? `<div class="enough-notes" data-at="notes">${notes(d)}</div>` : ''}<div class="enough-low" data-at="low">${voice(d)}</div></div>`;
  }
  /** The fact on offer, as a card. */
  const offer = (d, k) => d.form === 'leaf' ? `the leaf on ${esc(d.rows[d.leaves[k]].name)}` : d.set === 'scale' ? balance(d.more[k]) : esc(set(d).say(d.more[k], d));
  const told = (d, k) => d.form === 'leaf' ? `the leaf on ${d.rows[d.leaves[k]].name}` : set(d).say(d.more[k], d);
  function tools(d, w) {
    const b = (id, html, cls, label) => `<button class="key enough-key${cls ? ' ' + cls : ''}" data-do="${id}" aria-pressed="${w.pick === id}"${label ? ` aria-label="${esc(label)}"` : ''}>${html}</button>`;
    if (d.form === 'who') return `<div class="enough-opts"><div class="enough-row" style="--n:${d.opts.length}">${d.opts.map((t, i) => b('t' + i, `${set(d).icon(d, i)}<b>${esc(t)}</b>`, '', set(d).name(d, i))).join('')}</div>${b('x', '<b>Can’t be known yet</b>', 'enough-wide')}</div>`;
    const pics = d.set === 'scale' && d.form === 'clue'; return `<div class="enough-opts"><div class="enough-row${pics ? ' enough-pics' : d.form === 'leaf' ? '' : ' enough-facts'}" style="--n:${pics || d.form === 'leaf' ? 3 : 2}">${range(3).map(k => b('k' + k, pics ? offer(d, k) : `<b>${d.form === 'leaf' ? `${LEAF}${esc(d.rows[d.leaves[k]].name)}` : offer(d, k)}</b>`, '', told(d, k))).join('')}${pics || d.form === 'leaf' ? '' : b('s', '<b>It is settled already</b>')}</div>${pics || d.form === 'leaf' ? b('s', '<b>It is settled already</b>', 'enough-wide') : ''}</div>`;
  }

  /* ---------- the run ---------- */
  const more = (d, k) => k === undefined ? undefined : d.form === 'leaf' ? { row: d.leaves[k], t: d.rows[d.leaves[k]].t } : d.more[k];
  const plusOf = (d, k) => k === undefined || d.set === 'scale' ? '' : d.form === 'leaf' ? (x => `Under the leaf: ${esc(x.name)} leaves at ${x.t[0]}:${x.t[1]}${x.t[2]}.`)(d.rows[d.leaves[k]]) : '+ ' + esc(told(d, k));
  const pic = (d, o, k) => ({ at: 'scene', show: scene(d, Object.assign({}, o, d.set === 'scale' || d.form === 'leaf' ? { more: more(d, k) } : {})), ok: true });
  /** Everything but y is crossed out, one after the other, each with the facts that rule it out. */
  function cross(d, y, k, only) {
    const st = {}, steps = [], note = lit => d.set === 'order' || d.notes.length ? [{ at: 'notes', show: notes(d, lit), ok: true }] : [], plus = plusOf(d, k), l = only === undefined ? d.opts.map((_, i) => i).filter(i => i !== y) : [only]; let t = 0;
    if (k !== undefined) steps.push(Object.assign(pic(d, {}, k), { t: 'plus' }), { at: 'low', show: row(d, st, plus), ok: true, t: 'plus' });
    for (const x of l) { const o = set(d).out(d, x, more(d, k)), lit = Array.isArray(o.lit) ? o.lit.filter(i => d.set !== 'order' || i < d.notes.length) : o.lit; st[x] = 'no'; steps.push(...(d.set === 'order' ? [] : [Object.assign(pic(d, { lit }, k), { t: 'c' + t })]), ...note(d.set === 'order' ? lit : null).map(s => Object.assign(s, { t: 'c' + t })), { at: 'low', show: row(d, Object.assign({}, st), plus), ok: true, t: 'c' + t }); t++; }
    if (only === undefined) { st[y] = 'yes'; steps.push(Object.assign(pic(d, {}, k), { t: 'end' }), { at: 'low', show: row(d, Object.assign({}, st), plus), ok: true, t: 'end' }); }
    return steps;
  }
  /** Two worlds that both fit, the first with option a where that is possible. */
  function both(d, a, k) {
    const o = can(d, more(d, k)), l = keys(o).filter(x => x >= 0).sort((x, y) => (y === a) - (x === a) || x - y), two = [[l[0], o[l[0]]], [l[1] === undefined ? -1 : l[1], o[l[1] === undefined ? -1 : l[1]]]], plus = plusOf(d, k);
    return { two, steps: (k === undefined ? [] : [Object.assign(pic(d, {}, k), { t: 'plus' })]).concat({ at: 'low', show: worlds(d, [two[0], [0, null]], plus), ok: true, t: 'w0' }, { at: 'low', show: worlds(d, two, plus), ok: true, t: 'w1' }) };
  }
  /** The two worlds that are shown when it can't be known yet: [[option, world], [option, world]]. The sentences name the same two. */
  E.pair = d => both(d, d.voice).two;
  const fail = steps => steps.map((s, i) => i < steps.length - 1 ? s : Object.assign({}, s, { ok: false }));

  const P = TR.place({
    id: 'enough', name: 'Enough?', version: 1,
    how: 'Is it settled yet? If only one answer fits what you see, tap it. If two different answers fit, tap “Can’t be known yet”. Sometimes you choose the fact that would settle it. Everything in the picture and on the notes is true. The Voice is always sure and only sometimes right.',
    levels: ['Only what is asked', 'What is under the leaf?', 'Two ways, one end', 'What is missing?', 'One fact decides', 'Somebody else knew it'],
    ideas: [], script: {},
    controls: () => ({ ask: 'Which parcel is the heaviest?', level: 1, retry: false, data: { set: 'scale', form: 'who', n: 3, q: 'most', facts: [{ l: [0], r: [1], s: 1 }], notes: [], more: null, opts: ['A', 'B', 'C'], voice: 0, why: 'C was never on a scale. C can be the heaviest or the lightest.' }, answer: 'x',
      guide: [{ say: 'A is heavier than B, but nobody has weighed C. So tap the last answer.', at: 'x' }, { say: 'Check it, and see what could be.', at: 'main' }] }),
    start: () => ({ pick: null }),
    plate: (it, w, b) => plate(it.data, w, b),
    tools: (it, w) => tools(it.data, w),
    toolsHeight: (it, v) => it.data.form === 'clue' && it.data.set === 'scale' ? v.wide ? 130 : 128 : it.data.form === 'clue' ? 116 : 112,
    tap: (it, w, id) => (it.data.form === 'who' ? /^t\d$/.test(id) && +id[1] < it.data.opts.length || id === 'x' : /^k[012]$/.test(id) || id === 's') && id !== w.pick ? { pick: id } : w,
    main: (it, w) => ({ label: 'Check', ready: w.pick !== null, final: true, why: 'Tap an answer first.' }),
    value: (it, w) => w.pick, fill: (it, a) => ({ pick: a }), judge: (it, a) => ({ right: a === it.answer }),
    keys: it => it.data.form === 'who' ? Object.assign(Object.fromEntries(it.data.opts.map((_, i) => [String(i + 1), 't' + i])), { '?': 'x', [it.data.opts.length + 1]: 'x' }) : { 1: 'k0', 2: 'k1', 3: 'k2', 4: 's' },
    run(it, a) {
      const d = it.data, right = a === it.answer, y = settled(d), k = a[0] === 'k' ? +a[1] : undefined, end = right ? 'right' : 'breaks', V1 = mood => ({ at: 'low', show: voice(d, mood), ok: true, t: 'v' });
      if (a === 'x' || a === 's') {
        const open = y === null, m = open ? both(d, d.voice) : null; if (open) return { end, say: right ? 'Both of these fit, with two different answers.' : 'It isn’t settled: both of these fit.', steps: right ? m.steps : fail(m.steps) };
        const c = cross(d, y); return { end, say: right ? `Everything else is out. It was settled already.` : `It can be known: only ${short(d, y)} is left.`, steps: right ? c : fail(c) };
      }
      if (k === undefined) {
        const x = +a[1]; if (right) return { end, say: `Everything else is out. Only ${short(d, y)} fits.`, steps: cross(d, y) };
        const o = can(d); if (!(x in o)) return { end, say: set(d).out(d, x).say, steps: fail(cross(d, y, undefined, x)) };
        return { end, say: 'That fits. But another answer fits as well.', steps: fail(both(d, x).steps) };
      }
      if (y !== null) return { end, say: `It was settled before that: only ${short(d, y)} fits.`, steps: fail(cross(d, y)) };
      if (right) return { end, say: `With that, only ${short(d, settled(d, more(d, k)))} is left.`, steps: cross(d, settled(d, more(d, k)), k) };
      return { end, say: 'Even with that, more than one answer is left.', steps: fail(both(d, d.voice, k).steps) };
    },
    tell(it) { const d = it.data, a = it.answer, y = settled(d), k = a[0] === 'k' ? +a[1] : undefined, steps = a === 'x' ? both(d, d.voice).steps : cross(d, k === undefined ? y : settled(d, more(d, k)), k); return { say: this.why(it), steps, work: { pick: a } }; },
    refuted(it, a) { return a === null || a === it.answer ? null : { at: it.data.set === 'order' ? 'notes' : 'scene' }; },
    why: it => it.data.why,
    words(it, w) {
      const d = it.data, s = { scale: () => d.facts.map((f, i) => `Scale ${i + 1}: ${list(f.l.map(j => LET[j]))} on the left, ${list(f.r.map(j => LET[j]))} on the right. ${f.s ? `The ${f.s > 0 ? 'left' : 'right'} side goes down.` : 'Both sides are level.'}`).join(' ') + (idle(d).length ? ` On no scale: ${list(idle(d).map(j => LET[j]))}.` : ''), times: () => 'Timetable: ' + d.rows.map(r => `${r.name} ${shown(r).replace(/▓/g, ' leaf ')}`).join('; ') + '.', order: () => `Timetable: ${list(d.rows.map(r => r.name))}. All times are under leaves.`, ship: () => `Bus ${shown(d.bus).replace(/▓/g, ' leaf ')}. Ships: ${d.rows.map(r => r.name + ' ' + clock(S.ship.at(r))).join(', ')}.`,
        snow: () => `${cap(NUM[d.n])} houses. Prints lead ${list(d.trails.map(t => `from ${t[0] + 1} to ${t[1] + 1}`))}.`, hooks: () => `Hooks: ${d.people.map((x, i) => `${x.name}, ${d.coat[i] ? 'coat' : 'empty'}`).join('; ')}.`, bill: () => `A bill: some ${list(d.things.map(x => `${x.many} at ${x.p} each`))}, ${d.pieces ? `${d.pieces} things, together ${d.tens} and a digit under a leaf` : `together ${d.total}`}. The numbers of things are under leaves.`, sum: () => `A note: ${d.n || 3} parcels, whole kilos, all different, together ${d.total} kilos. The number for the ${RANK(d.n)[d.hide]} is under a leaf. ${d.people[0].name}: I saw the number. ${d.friend ? `So I know all ${some(d)}.` : `I still don’t know all ${some(d)}.`}` }[d.set]();
      return `${s} ${(d.lines || []).concat(d.notes.map((_, i) => words(d, i))).join(' ')} The Voice: ${set(d).voice(d, d.voice)}`.replace(/\s+/g, ' ') + (d.form !== 'who' ? ` On offer: ${range(3).map(k => told(d, k)).join(' ')}` : '') + (w.pick === null ? '' : ` You say: ${w.pick === 'x' ? 'can’t be known yet' : w.pick === 's' ? 'it is settled already' : w.pick[0] === 'k' ? told(d, +w.pick[1]) : d.opts[+w.pick[1]]}.`);
    },
    looks: it => it.data.form === 'who' ? [{ pick: 'x' }] : [{ pick: 's' }, { pick: 'k1' }],
    thumb(it, b) { const d = it.data, a = it.answer, t = a === 'x' ? '?' : a === 's' ? '✓' : a[0] === 'k' ? '+' : d.opts[+a[1]]; return `<svg viewBox="0 0 160 72" width="${b.w}" height="${b.h}"><g fill="var(--panel)" stroke="currentColor" stroke-width="2.200">${a === 'x' ? '<rect x="24" y="10" width="50" height="52" rx="7"/><rect x="86" y="10" width="50" height="52" rx="7"/>' : '<rect x="44" y="10" width="72" height="52" rx="7"/>'}</g>${(a === 'x' ? [[49, '?'], [111, '?']] : [[80, t]]).map(([x, s]) => `<text x="${x}" y="${String(s).length > 2 ? 43 : 47}" text-anchor="middle" font-size="${String(s).length > 2 ? 17 : 30}" font-weight="800">${esc(s)}</text>`).join('')}</svg>`; }
  });
  const short = (d, i) => d.set === 'scale' ? LET[i] : d.set === 'snow' ? 'house ' + (i + 1) : d.set === 'sum' || d.set === 'bill' ? String(d.values[i]) : d.set === 'ship' ? 'the ' + d.rows[i].name : d.set === 'hooks' ? d.people[i].name : d.rows[i].name;
  E.P = P; E.more = more; E.shown = shown; E.digits = digits; E.words = words; E.told = told; E.RANK = RANK; E.short = short;
})();
