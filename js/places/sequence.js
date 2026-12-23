/* Keep it going. A thing runs along a strip of pillars. Every pillar is one step, the number in its foot says how high it is. The player types the next one to three numbers.
   item.data { th: the thing of every row of numbers, v: rows of numbers over all columns (null: asked for, -1: nothing there, or not shown), n: columns that are shown,
               ask: [[row, column], …] in the order in which they are filled, lamp: [0, 1, …] a light over every column, cut: the column with which a second run begins, names: captions of the two runs,
               far: the one asked column is this step, max: digits (2), rule: [family, settings], door: the reading behind the wrong door, why, win }
   answer     [numbers, in the order of ask]     work { a: [number or null], i: the gap that is being filled, old: [1 = from the last try: the first digit replaces it], again }
   P.rules    families of readings { name: (settings, data) → [{ id, w, need, say, next(h, i, column), miss?, tag? }] }. The first one is the rule, the others are what else one may think.
              h are the columns of this run that stand before place i, every column a list with one number per row; next gives such a list (undefined: it says nothing about this row).
              say: at most seven words · shy: true: it has to come out right once before it can be somebody’s reason · long: true: longer to say than the rule: no puzzle is thrown away for it, but if it fits everything, the player reads “That fits too”; it is never quoted as broken, because with another number in it it may hold · miss(real, mine) → a sentence of its own · tag(h, i, column) → what is written on a pillar when the rule is played
   P.build    makes a puzzle; throws it away if any reading that fits everything shown says something else, or something that can’t be typed; and mostly if somebody gets it who only goes on
              from the last numbers (P.habits). What is longer to say and fits as well (W.longer, or every row by itself) ends with “That fits too”. Ideas: data/ideas/sequence.js */
(function () {
  'use strict';
  const TR = globalThis.TR, W = TR.worlds.numbers, cap = s => s[0].toUpperCase() + s.slice(1), GAP = 3;
  let last = { w: 336, h: 300 };                                         // the box the strip was last drawn for: the run draws into the same places

  /* ---------- reading: what a rule expects, where it breaks, what it says for the gaps ---------- */
  const real = (D, c) => D.v.map(l => l[c]), good = x => Number.isInteger(x) && x >= 0 && x <= 99;
  /** Follows one reading over everything shown: { good: columns that came out right, stop: { c, l, p } | null, says: [answers] | null, over: it says a whole number that can’t be typed }. */
  function follow(D, r) {
    let h = [], s = 0, n = 0, stop = null;
    for (let c = 0; c < D.n; c++) {
      if (c === D.cut) { h = []; s = c; }
      const now = real(D, c);
      if (!stop) { const p = r.next(h, c - s, c); if (p) { let told = 0; for (let l = 0; l < now.length && !stop; l++) if (p[l] !== undefined && now[l] !== -1) { if (p[l] === now[l]) told++; else stop = { c, l, p: p[l] }; } if (!stop && told) n++; } }
      h.push(now);
    }
    const end = D.far ? D.far - 1 : D.v[0].length - 1; let says = [];
    for (let c = D.n; c <= end; c++) {
      const p = r.next(h, c - s, c); if (!p) return { good: n, stop, says: null };
      h.push(D.v.map((l, k) => { const given = D.far ? null : l[c]; return given === null || given === undefined || given < 0 ? p[k] : given; }));
    }
    for (const [l, c] of D.ask) says.push(h[(D.far ? end : c) - s][l]);
    const over = !says.every(good) && says.every(Number.isInteger); if (!says.every(good)) says = null;
    if (says && !stop && r.sum) { const t = TR.sum(real(D, 0)), k = h.findIndex((q, i) => i + s >= D.n && TR.sum(q) !== t); if (k >= 0) stop = { c: k + s, l: D.v.length - 1, p: TR.sum(h[k]), sum: t }; }      // water that comes from nowhere
    return { good: n, stop, says, over };
  }
  const kept = new WeakMap();
  /** Everything one may read here: the family of the rule, then what one may read in one row of numbers alone (row: which one). */
  function readings(D) {
    let list = kept.get(D); if (list) return list; list = [];
    P.rules[D.rule[0]](D.rule[1], D).forEach((r, k) => list.push(Object.assign({ r, own: k }, follow(D, r))));
    if (D.v.length === 1 || !D.lone) list.push(...rowwise(D, W.readings));
    kept.set(D, list); return list;
  }
  /** What one may read in every asked row alone. */
  function rowwise(D, all) {
    const list = []; D.v.forEach((v, l) => {
      if (!D.ask.some(q => q[0] === l) || v.slice(0, D.n).includes(-1)) return;
      const seen = v.slice(0, D.n), at = D.cut ? D.cut : 0;
      for (const r of all(D.cut ? seen.slice(at) : seen)) { const next = (h, i) => { const x = r.next(h.map(q => q[l]), i); if (x === undefined) return null; const o = D.v.map(() => undefined); o[l] = x; return o; }; list.push(Object.assign({ r: Object.assign({}, r, { next }), row: l }, alone(D, l, next, r))); }
    }); return list;
  }
  /** The same for a reading that looks at one row only: it says something about the gaps of this row. */
  function alone(D, l, next, r) {
    let h = [], s = 0, n = 0, stop = null;
    for (let c = 0; c < D.n; c++) { if (c === D.cut) { h = []; s = c; } const now = real(D, c); if (!stop) { const p = next(h, c - s); if (p) { if (p[l] === now[l]) n++; else stop = { c, l, p: p[l] }; } } h.push(now); }
    const says = [], end = D.far ? D.far - 1 : D.v[0].length - 1;
    for (let c = D.n; c <= end; c++) { const p = next(h, c - s), given = D.far ? null : D.v[l][c], o = D.v.map(() => 0); o[l] = given === null || given === undefined || given < 0 ? (p ? p[l] : NaN) : given; h.push(o); }
    for (const [k, c] of D.ask) if (k === l) says.push(h[(D.far ? end : c) - s][l]);
    return { good: n, stop, says: says.every(good) ? says : null, over: !says.every(good) && says.every(Number.isInteger) };
  }
  /** People who only go on from the last numbers of every row: the last number again, the last step again, one back, what came after this number, after this step or after these two steps the last time, the last two to five steps in turn, two or three rows woven into one, the first step again, the step it took before this one from now on, back the way it came, from the beginning.
      With each habit: how many of the puzzles in which it is right are thrown away. Where a machine goes round and round by nature (waiting, heater, flash) some habit is nearly always right: there a puzzle names the few that may be (P.few). */
  const steps = a => a.slice(1).map((x, i) => x - a[i]), end = a => a[a.length - 1], woven = q => a => 2 * a[a.length - q] - a[a.length - 2 * q], round = p => a => end(a) + a[a.length - p] - a[a.length - p - 1], called = k => a => { const s = steps(a), n = s.length; for (let j = n - k - 1; j >= 0; j--) if (s.slice(j, j + k).every((x, c) => x === s[n - k + c])) return end(a) + s[j + k]; return end(a) + s[n - 1]; };
  const HABITS = [[0.9, end], [0.9, a => 2 * end(a) - a[a.length - 2]], [0.9, a => a[a.length - 2]], [0.9, a => { const j = a.lastIndexOf(end(a), a.length - 2); return j < 0 ? 2 * end(a) - a[a.length - 2] : a[j + 1]; }], [0.95, called(1)], [0.95, called(2)], [0.95, round(2)], [0.96, round(3)], [0.95, round(4)], [0.98, round(5)], [0.9, woven(2)], [0.9, woven(3)],
    [0.9, a => end(a) + a[1] - a[0]], [0.8, (a, n) => { const s = steps(a.slice(0, n)), x = s.filter(y => y !== end(s)); return end(a) + (x.length ? end(x) : end(s)); }], [0.9, (a, n) => a[2 * n - 2 - a.length]], [0.9, (a, n) => a[a.length - n]]];      // n: so many numbers are shown
  /** Which habits may be right in one puzzle: n of those that go on as some time before, drawn by chance, and all that only depend on the pattern of the steps, which the idea draws itself. */
  const STEADY = [0, 1, 2, 12, 13, 14], few = (r, n, seen) => { const l = [4, 5, 6, 7, 8, 9, 10, 11, 15].concat(seen ? [] : 3); return STEADY.concat(r.sample(l, Math.min(n, l.length))); };      // seen: “what came after this number” must be wrong
  const habits = D => HABITS.map(([, f]) => { const rows = D.v.map(v => v.slice(D.cut || 0, D.n).filter(x => x !== -1)), long = rows.map(a => a.length), last = D.far ? D.far - 1 : 0; return D.ask.map(([l, c]) => { const a = rows[l], k = D.far ? last : c - (D.cut || 0); while (a.length <= k && a.length < 200) a.push(f(a, long[l])); return a[k]; }); });
  const truth = D => readings(D)[0], mine = (D, a, l) => l === undefined ? a : a.filter((_, j) => D.ask[j][0] === l), same = TR.same;
  /** Why this answer? right · breaks (q: the reading, it stops at q.stop) · heavier: a reading that fits everything shown · none (off: how many numbers no reading gives) */
  function reason(it, a) {
    const D = it.data; if (same(a, it.answer)) return { end: 'right' };
    const L = readings(D).filter(q => !q.r.shy || q.good > 0 || q.r.id === D.door), score = q => Math.min(q.good, 5) - q.r.w + (q.own !== undefined ? 1.5 : 0) + (D.door === q.r.id ? 9 : 0), best = l => l.slice().sort((x, y) => score(y) - score(x))[0];
    const full = L.filter(q => (q.row === undefined || D.v.length === 1) && q.says && same(q.says, a)), stops = full.filter(q => q.stop && !q.r.long), live = q => !q.stop && q.good > 0 && q.says, one = D.v.length === 1, fits = full.filter(live), door = stops.find(q => q.r.id === D.door);
    if (fits.length) return { end: 'heavier', q: best(fits) };                                                             // it fits everything shown
    if (door || (!one && stops.length)) return { end: 'breaks', q: door || best(stops) };
    /* something longer, or one reading for every row that is asked for */
    const long = L.concat(rowwise(D, W.longer)).filter(q => q.row !== undefined && live(q)), by = [...new Set(D.ask.map(q => q[0]))].map(l => long.find(q => q.row === l && same(q.says, mine(D, a, l)))); if (by.every(Boolean)) return { end: 'heavier', q: by[0], by };
    if (stops.length) return { end: 'breaks', q: best(stops) };
    if (D.v.length > 1) {                                                // every row for itself: each wrong one needs a reading of its own
      const rows = [...new Set(D.ask.map(q => q[0]))].filter(l => !same(mine(D, a, l), mine(D, it.answer, l))), by = rows.map(l => L.filter(q => q.row === l && q.says && same(q.says, mine(D, a, l)) && q.stop && !q.r.long));
      if (by.every(l => l.length)) return { end: 'breaks', q: best(by.map(best)) };
    }
    return { end: 'none', off: a.filter((x, j) => x !== it.answer[j]).length };
  }

  /* ---------- where everything stands ---------- */
  const single = D => D.v.length === 1;
  /** note: room for what is written on a pillar when the rule is played; without that room the thing covers the last note, so it isn’t written. */
  function layout(D, box) {
    const rows = D.v.length, K = D.v[0].length, w = Math.floor(Math.min(box.w, 620)), room = box.h - (D.far ? 18 : 0), asked = c => c >= D.n, capH = D.names ? 16 : 0, lampH = D.lamp ? 22 : 0, MOST = 1.1;      // MOST: a typed number may be a bit higher than all shown ones
    const cut = R => { if (D.cut) return [[0, D.cut], [D.cut, K]]; const per = Math.ceil(K / R); return Array.from({ length: R }, (_, r) => [r * per, Math.min(K, (r + 1) * per)]).filter(b => b[0] < b[1]); };
    const width = B => { let cw = 58; for (const [a, b] of B) { const n = b - a, q = Math.max(0, b - Math.max(a, D.n)), free = w - (n - 1) * GAP - (D.far && b === K ? 26 : 0); cw = Math.min(cw, free / n < 41 && q ? (free - q * 41) / (n - q) : free / n); } return cw; };
    const see = R => { const B = cut(R), cw = width(B), laneH = (room - B.length * (capH + lampH) - (B.length - 1) * 12 - (rows - 1) * 5 * B.length) / (rows * B.length); return { B, cw, laneH }; };
    let S = see(1); if (!D.cut) for (let R = 2; R < 4 && S.cw < (single(D) ? 39 : 25); R++) { const t = see(R); if (t.laneH < (S.cw < 20 ? 56 : 74)) break; S = t; }      // numbers one can't read are worse than low pillars
    const cw = Math.floor(S.cw), wide = Math.max(41, cw), foot = Math.round(TR.clamp(Math.min(18 + cw / 4, S.laneH * 0.48), 24, 34)), note = truth(D).r.tag && S.laneH - foot > 48 ? 13 : 0, T = Math.round(TR.clamp(Math.min(cw * 1.2, S.laneH - foot - note - 12), 21, rows > 2 ? 40 : 54)), rise = Math.floor(TR.clamp((S.laneH - foot - T - note) / MOST, 6, single(D) ? (S.B.length > 1 ? 74 : 110) : 64)), laneH = T + Math.floor(rise * MOST) + foot + note;
    const seen = D.v.flat().filter((x, i) => x !== null && x >= 0), lo = Math.min(...seen), hi = Math.max(...seen), X = [], Y = []; let y = 0;
    S.B.forEach(([a, b], r) => {
      const q = Math.max(0, b - Math.max(a, D.n)), far = D.far && b === K ? 26 : 0, all = (b - a - q) * cw + q * wide + (b - a - 1) * GAP + far; let x = Math.round((w - all) / 2); if (S.B.length > 1) x = Math.min(...S.B.map(([c, d]) => { const p = Math.max(0, d - Math.max(c, D.n)); return Math.round((w - ((d - c - p) * cw + p * wide + (d - c - 1) * GAP + (D.far && d === K ? 26 : 0))) / 2); }));
      Y.push(y); for (let c = a; c < b; c++) { if (D.far && c === K - 1) x += far; const cwc = asked(c) ? wide : cw; X[c] = { x, w: cwc, b: r }; x += cwc + GAP; }
      y += capH + lampH + rows * laneH + (rows - 1) * 5 + (r < S.B.length - 1 ? 12 : 0);
    });
    const font = Math.floor(Math.min(21, (cw - 3) / 1.24) * 10) / 10;
    return { w, h: y + (D.far ? 18 : 0), X, Y, B: S.B, T, foot, note, rise, laneH, lo, hi, font, wide, capH, lampH, ground: (l, c) => Y[X[c].b] + capH + lampH + (l + 1) * laneH + l * 5, high: v => foot + (v === null || v < 0 ? 0 : Math.round(TR.clamp(hi > lo ? (v - lo) / (hi - lo) * 0.88 : 0.5, 0, MOST) * rise)) };
  }

  /* ---------- drawing ---------- */
  const TICK = '<svg class="sequence-ok" viewBox="0 0 24 24" aria-hidden="true"><path d="m5 13 5 5L19 7"/></svg>';
  /** What is written over an empty gap where several steps are asked for: which one comes first. */
  const when = (D, c) => new Set(D.ask.map(q => q[1])).size > 1 ? c === D.n ? 'next' : 'then' : null;
  /** What stands in one column of one row. o: { v: the number, ask, old, ok, tag, when: next or then, ghost: the height that a wrong rule wanted, clash } */
  function pillar(D, g, l, c, o) {
    const v = o.v, blank = v === null || v === undefined, h = g.high(blank ? null : v), quiet = v === -1;
    const cls = `sequence-p row${l}${o.ask ? ' ask' : ''}${o.old ? ' old' : ''}${o.now ? ' now' : ''}${o.ok ? ' ok' : ''}${quiet ? c < D.n ? ' sequence-none' : ' sequence-veil' : ''}${D.given && D.given.includes(l) ? ' given' : ''}`;
    const ghost = o.ghost === undefined ? '' : `<i class="sequence-ghost${o.clash ? ' sequence-hit' : ''}" style="height:${g.high(TR.clamp(Math.round(o.ghost), 0, 99))}px"></i><s class="sequence-no" style="bottom:${Math.max(h + (o.clash && o.ghost > v ? Math.round(g.T * 0.74) : 0), g.high(TR.clamp(Math.round(o.ghost), 0, 99))) + 1}px">${shown(o.ghost)}</s>`;
    return `<i class="${cls}" style="height:${h}px"></i>${ghost}<b class="num${o.ask ? ' mine' : ''}${o.old ? ' old' : ''}" style="height:${g.foot}px">${quiet ? c < D.n ? '–' : '' : blank ? '?' : v}</b>${o.tag || (o.when && blank) ? `<em${o.tag ? '' : ' class="sequence-when"'} style="bottom:${h + 2}px">${o.tag || o.when}</em>` : ''}`;
  }
  /** The things, each on its row. at: [column per row], v(l, c): the number there; o: { hop, fall: row, back: it fell backwards, high: { row: height }, over: { row: true } it stands above what is written there } */
  function things(D, g, at, val, o) {
    o = o || {};
    return D.th.map((name, l) => {
      if (!name || at[l] === null || at[l] < 0) return '';
      let c = at[l]; if (c >= D.n) while (val(l, c) === -1) c--; const X = g.X[c], v = val(l, c), up = o.high && o.high[l] !== undefined ? g.high(TR.clamp(o.high[l], 0, 99)) : g.high(v), y = g.ground(l, c) - up - g.T - (o.over && o.over[l] ? g.note : 0), x = X.x + X.w / 2 - g.T / 2, back = D.face && c > 0 && c !== D.cut && val(l, c) !== null && val(l, c - 1) !== null && val(l, c) < val(l, c - 1);
      const mid = x + g.T / 2, lies = 0.88 * g.T - 4, dx = o.fall !== l ? 0 : Math.round(o.back ? Math.max(0, lies - mid) : Math.min(0, g.w - mid - lies));      // whoever falls stays on the plate
      return `<div class="sequence-t${o.hop ? ' hop' : ''}${o.fall === l ? (o.back ? ' fall over' : ' fall') + (/^beetle/.test(name) ? ' sequence-back' : '') : ''}" data-k="me${l}" style="left:${x.toFixed(1)}px;top:${y.toFixed(1)}px${dx ? `;--dx:${dx}px` : ''}"><div${back ? ' class="back"' : ''}>${W.thing(name, g.T)}</div></div>`;
    }).join('');
  }
  const value = (D, a) => (l, c) => { const j = D.ask.findIndex(q => q[0] === l && q[1] === c); return j < 0 ? D.v[l][c] : a ? a[j] : null; };
  /** Where the things stand while one types: on the last pillar of their row that has a number; one whose numbers are given goes ahead to the gap. */
  function stand(D, a) {
    const val = value(D, a), K = D.v[0].length, on = l => { let c = D.n - 1; while (c + 1 < K && val(l, c + 1) !== null) c++; while (c >= D.n && val(l, c) === -1) c--; return c; }, own = D.v.map((_, l) => D.given && D.given.includes(l) ? null : on(l)), first = Math.min(...own.filter(x => x !== null));
    return own.map(c => c === null ? Math.min(K - 1, first + 1) : c);
  }
  function plate(it, w, box, o) {
    const D = it.data, g = layout(D, box), K = D.v[0].length, val = value(D, w.a), parts = []; last = box;
    if (g.B.length > 1 && !D.cut) { let d = ''; for (let r = 0; r + 1 < g.B.length; r++) { const a = g.X[g.B[r][1] - 1], b = g.X[g.B[r + 1][0]], y = g.Y[r + 1] - 7; d += `M${a.x + a.w / 2} ${y - 5}v5H${b.x + b.w / 2}v6`; } parts.push(`<svg class="sequence-way" width="${g.w}" height="${g.h}" aria-hidden="true"><path d="${d}"/></svg>`); }
    if (D.names) D.names.forEach((n, r) => parts.push(`<small style="top:${g.Y[r]}px;left:${g.X[g.B[r][0]].x}px;height:${g.capH}px">${n}</small>`));
    if (D.lamp) for (let c = 0; c < K; c++) parts.push(`<span class="sequence-l" data-at="b${c}" style="left:${g.X[c].x}px;top:${g.Y[g.X[c].b] + g.capH}px;width:${g.X[c].w}px" aria-label="${D.lamp[c] ? 'flash' : 'dark'}">${W.light(D.lamp[c], D.lamp[c] ? 21 : 15)}</span>`);
    if (D.far) parts.push(`<span class="sequence-dots" style="left:${g.X[K - 1].x - 26 - GAP}px;top:${g.ground(0, K - 1) - g.foot}px;height:${g.foot}px">…</span>`);
    for (let l = 0; l < D.v.length; l++) for (let c = 0; c < K; c++) {
      const j = D.ask.findIndex(q => q[0] === l && q[1] === c), X = g.X[c], pos = `left:${X.x}px;top:${g.ground(l, c) - g.laneH}px;width:${X.w}px;height:${g.laneH}px`, at = `c${l}_${c}`;
      if (j < 0) parts.push(`<div class="sequence-c" data-at="${at}" style="${pos}">${pillar(D, g, l, c, { v: D.v[l][c] })}</div>`);
      else parts.push(`<button class="sequence-c sequence-gap" data-do="s${j}" data-at="${at}" style="${pos}" aria-label="gap ${j + 1}${D.far ? ', step ' + D.far : when(D, c) ? ', ' + when(D, c) : ''}: ${w.a[j] === null ? 'empty' : w.a[j]}">${pillar(D, g, l, c, { v: w.a[j], ask: true, old: w.old && w.old[j], now: w.i === j && D.ask.length > 1, when: when(D, c) })}</button>`);
    }
    if (D.far) parts.push(`<small class="sequence-far" style="left:${g.X[K - 1].x - 12}px;width:${g.X[K - 1].w + 24}px;top:${g.ground(0, K - 1) + 2}px">${ord(D.far)}</small>`);
    parts.push(`<div class="sequence-me" data-at="me">${things(D, g, o && o.at || stand(D, w.a), val)}</div>`);
    return `<div class="sequence rows${D.v.length}" style="width:${g.w}px;height:${g.h}px;--f:${g.font}px;--T:${g.T}px">${parts.join('')}</div>`;
  }
  const shown = x => { const v = Math.abs(x), w = Math.floor(v); return (x < 0 ? '−' : '') + (v === w ? w : (w || '') + '½'); };
  const ord = n => n + (n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');

  /* ---------- the run ---------- */
  const signed = d => d > 0 ? '+' + d : d < 0 ? '−' + -d : '0';
  /** The thing goes along the strip by a reading, until the end or until the pillar it wants isn't there. */
  function walk(it, q, a, slow) {
    const D = it.data, g = layout(D, last), val = value(D, a), K = D.v[0].length, stop = q ? q.stop : null, steps = [], own = q && q.own === 0, r = q && q.r; let h = [], s = 0;
    const cols = stop ? Math.min(stop.c, K - 1) : K - 1, pack = slow ? Math.ceil((cols + 1) / 8) : 1;
    for (let c = 0; c <= cols; c++) {
      if (c === D.cut) { h = []; s = c; }
      const now = D.v.map((_, l) => val(l, c)), t = 'c' + (c < D.n ? Math.floor(c / pack) : c), bad = stop && c === stop.c && !stop.sum, tags = own && r.tag && c > s ? r.tag(h, c - s, D.far && c === K - 1 ? D.far - 1 : c, now) : null;
      if (bad) {
        const high = { [stop.l]: stop.p };
        steps.push({ at: 'me', show: things(D, g, D.v.map(() => c), val, { hop: true, high }), ok: true, t: 'x' }, { at: `c${stop.l}_${c}`, show: pillar(D, g, stop.l, c, { v: now[stop.l], ghost: stop.p }), ok: true, t: 'x' });
        const wall = stop.p < now[stop.l] && c > s;                          // the pillar is higher than the rule wants: it runs into it
        steps.push({ at: 'me', show: things(D, g, D.v.map((_, l) => wall && l === stop.l ? c - 1 : c), val, { fall: stop.l, back: wall }), ok: true, t: 'y' }, { at: `c${stop.l}_${c}`, show: pillar(D, g, stop.l, c, { v: now[stop.l], ghost: stop.p, clash: true }), ok: false, t: 'y' });
        break;
      }
      steps.push({ at: 'me', show: things(D, g, D.v.map(() => c), val, { hop: true, over: tags && tags.map(Boolean) }), ok: true, t });
      now.forEach((v, l) => { const ask = D.ask.some(p => p[0] === l && p[1] === c), end = stop && stop.sum && c === stop.c; steps.push({ at: `c${l}_${c}`, show: pillar(D, g, l, c, { v, ask, ok: !stop || !ask, tag: tags && v !== -1 && (g.note || c < cols) ? tags[l] : null }), ok: true, t }); });
      const hid = r && now.includes(-1) && c >= D.n ? r.next(h, c - s, c) : null; h.push(hid ? now.map((v, l) => v === -1 ? hid[l] : v) : now);      // a striped pillar has a number, too
    }
    if (stop && stop.sum) { const c = Math.min(stop.c, K - 1), l = stop.l; steps.push({ at: `c${l}_${c}`, show: pillar(D, g, l, c, { v: val(l, c), ask: true }), ok: false, t: 'y' }); }
    return steps;
  }
  /** What is said when a reading breaks. All of it is worked out from the numbers shown. */
  function broken(it, q) {
    const D = it.data, { c, l, p } = q.stop; if (q.stop.sum) return `That makes ${p} in all. There are always ${q.stop.sum}.`;
    const was = D.v[l][c], none = shown(p); if (q.r.miss) return q.r.miss(was, none, l);
    const say = `“${cap(q.r.say)}”?`; return single(D) && c > 0 && c !== D.cut ? `${say} After ${D.v[l][c - 1]} came ${was}, not ${none}.` : `${say} Here it was ${was}, not ${none}.`;
  }
  const NONE = [null, ['I know no rule that gives this number.'], ['One of your two numbers doesn’t fit.', 'Neither number fits a rule I know.'], ['One of your three numbers doesn’t fit.', 'Two of your three numbers don’t fit.', 'None of the three fits a rule I know.']];

  const P = TR.place({
    id: 'sequence', name: 'Keep it going', version: 1, ruleFits: true,
    how: 'Every pillar is one step, and its number says how high it is. Everything you see is true. Type what comes next. With more than one gap, tap the gap you want to fill, or tap Next. A striped pillar isn’t asked for.',
    levels: ['Two steps take turns', 'A longer round', 'Something turns it round', 'It breaks late', 'It remembers', 'Each waits for the other'],
    ideas: [], script: {}, controls: () => null, rules: {},

    start: it => ({ a: it.data.ask.map(() => null), i: 0 }),
    plate: (it, w, box) => plate(it, w, box),
    tools: (it, w) => W.pad(w.a[w.i]),
    toolsHeight: () => 106,
    tap(it, w, id) {
      const n = w.a.length, open = w.a.findIndex((x, j) => x === null && j > w.i), other = open >= 0 ? open : w.a.indexOf(null);
      if (id === 'main') return other < 0 || other === w.i ? w : { a: w.a, i: other, old: w.old };
      if (/^s\d$/.test(id)) { const j = +id[1]; return j >= n || (j === w.i && (w.again || w.a[j] === null || (w.old && w.old[j]))) ? w : { a: w.a, i: j, old: w.old, again: w.a[j] !== null }; }
      const v = w.a[w.i], over = !!(w.old && w.old[w.i]) || !!w.again, put = (j, x) => ({ a: w.a.map((y, k) => k === j ? x : y), i: j, old: w.old ? w.old.map((y, k) => k === j ? 0 : y) : undefined });
      if (/^d\d$/.test(id) && v !== null && v > 9 && !over && open >= 0) return put(open, +id[1]);      // a third digit belongs to the next gap
      const x = W.padTap(v, over, id, 2); return x === undefined || (x === v && !over) ? w : put(w.i, x);
    },
    main(it, w) {
      if (!w.a.includes(null)) return { label: 'Check', ready: true, final: true };
      if (w.a[w.i] !== null) return { label: 'Next', ready: true, final: false };
      return { label: 'Check', ready: false, final: true, why: w.a.some(x => x !== null) ? 'Type the other number too.' : 'Type a number first.' };
    },
    value: (it, w) => w.a.slice(),
    fill: (it, a) => ({ a: a.slice(), i: a.length - 1 }),
    judge: (it, a) => ({ right: same(a, it.answer) }),
    keys(it, w) { const k = W.padKeys(), n = w.a.length; if (n > 1) { k.ArrowRight = 's' + Math.min(n - 1, w.i + 1); k.ArrowLeft = 's' + Math.max(0, w.i - 1); } return k; },
    run(it, a, w) {
      const D = it.data, q = reason(it, a), next = { a: a.slice(), i: 0, old: a.map(() => 1) };
      if (q.end === 'right') return { end: 'right', say: D.win, steps: walk(it, truth(D), a), work: w };
      if (q.end === 'heavier') return { end: 'heavier', say: 'That fits too. A simpler rule gives something else.', steps: walk(it, q.q, a), work: next };
      if (q.end === 'breaks') return { end: 'breaks', say: broken(it, q.q), steps: walk(it, q.q, a), work: next };
      return { end: 'none', say: NONE[a.length][q.off - 1], steps: [], work: next };
    },
    tell(it) { return { say: it.data.why, steps: walk(it, truth(it.data), it.answer, true), work: this.fill(it, it.answer) }; },
    refuted(it, a) { const q = reason(it, a); return q.end === 'breaks' ? { at: `c${q.q.stop.l}_${Math.min(q.q.stop.c, it.data.v[0].length - 1)}` } : null; },
    why: it => it.data.why,
    words(it, w) {
      const D = it.data, val = value(D, w.a), K = D.v[0].length, names = D.rows || ['Numbers'], say = (l, c) => { const v = val(l, c); return D.ask.some(q => q[0] === l && q[1] === c) ? (v === null ? 'gap' : 'gap, now ' + v) : v === -1 ? c < D.n ? 'nothing' : 'not asked' : v; };
      const run = (l, a, b) => { const x = []; for (let c = a; c < b; c++) x.push((D.far && c === K - 1 ? 'number ' + D.far + ': ' : '') + say(l, c) + (D.lamp && D.lamp[c] ? ' with a flash' : '')); return x.join(', '); };
      return D.v.map((_, l) => (D.cut ? D.names.map((n, r) => `${n}, ${names[l]}: ${run(l, r ? D.cut : 0, r ? K : D.cut)}.`).join(' ') : `${cap(names[l])}: ${run(l, 0, K)}.`)).join(' ');
    },
    demo(it) { const D = it.data, w = this.start(it), g = layout(D, last), val = value(D, w.a), ahead = D.v.map((_, l) => D.given && D.given.includes(l)); return Array.from({ length: D.n }, (_, c) => ({ at: 'me', show: things(D, g, ahead.map(() => c), val, { hop: true }), ok: true, t: c })); },
    looks: it => [{ a: it.answer.map(() => 88), i: 0 }],
    thumb(it, box) {
      const D = it.data, val = value(D, it.answer), K = D.v[0].length, R = D.v.length, all = D.v.map((_, l) => Array.from({ length: K }, (_, c) => val(l, c))), hi = Math.max(...all.flat()), lo = Math.min(...all.flat().filter(x => x >= 0)), w = 156 / K, h = 68 / R; let s = '';
      all.forEach((row, l) => row.forEach((v, c) => { if (v < 0) return; const k = Math.max(3, (0.25 + 0.7 * (hi > lo ? (v - lo) / (hi - lo) : 0.5)) * (h - 3)), x = 2 + c * w, y = 2 + (l + 1) * h - k - 1, ask = D.ask.some(q => q[0] === l && q[1] === c); s += `<rect x="${(x + 0.8).toFixed(1)}" y="${y.toFixed(1)}" width="${(w - 1.6).toFixed(1)}" height="${k.toFixed(1)}" rx="1.500" fill="${ask ? 'var(--mark)' : 'currentColor'}" fill-opacity="${ask ? 1 : 0.62}"/>`; }));
      return `<svg viewBox="0 0 160 72" width="${box.w}" height="${box.h}" aria-hidden="true">${s}</svg>`;
    }
  });

  /* ---------- making a puzzle ---------- */
  /** o: { level, th, v: every number of every row, n, ask: how many columns, or [[row, column]…], habit: true if going on from the last numbers is the rule itself, or a number under 1 for fewer thrown away, may: the habits that may be right in this puzzle (P.few), all others must not be, veil: cells at the end that are neither shown nor asked for, rule, trap: the reading behind the wrong door, its name or the numbers it gives ('auto': the most tempting one), needs: a wrong door must exist, law, … } */
  P.build = function (r, o) {
    const K = o.v[0].length, ask = o.ask || Array.from({ length: K - o.n }, (_, i) => [0, o.n + i]), D = { th: [].concat(o.th), v: o.v.map(l => l.slice()), n: o.n, ask, rule: o.rule };
    if (!o.v.every(l => l.every(x => x === -1 || good(x)))) return null;
    const answer = ask.map(([l, c]) => D.v[l][c]); for (const [l, c] of ask) D.v[l][c] = null; for (const [l, c] of o.veil || []) D.v[l][c] = -1; if (answer.includes(-1)) return null;
    for (const k of ['lamp', 'cut', 'names', 'far', 'given', 'rows', 'face', 'lone', 'why', 'win']) if (o[k] !== undefined) D[k] = o[k];
    if (o.may) { if (habits(D).some((a, k) => !o.may.includes(k) && same(a, answer))) return null; }      // of the habits only these may be right here; they are drawn anew for every puzzle, so none is right often
    else if (o.level > 4 && o.habit !== true) { const easy = Math.max(0, ...habits(D).map((a, k) => same(a, answer) ? HABITS[k][0] : 0)); if (easy && r.chance(o.habit > 0 ? easy * o.habit : easy)) return null; }      // too easy to get without a look at the rule
    const L = readings(D), t = L[0]; if (t.stop || !t.says || !same(t.says, answer)) return null;
    for (const q of L) {                                                 // one rule behind it
      if (q.stop || q.r.long || q.good < (q.r.need || 2)) continue; if (q.over && (q.row === undefined || D.v.length === 1)) return null;
      if (q.says && !same(q.says, q.row === undefined ? answer : mine(D, answer, q.row))) return null;
    }
    if (D.v.length === 1 && !D.cut && !D.far) for (const q of [4, 5]) { const h = D.v[0].slice(0, D.n), n = D.n, next = i => 2 * h[i - q] - h[i - 2 * q]; if (h.includes(-1) || n <= 2 * q || !h.every((x, i) => i < 2 * q || x === next(i))) continue; if (answer.some((_, j) => { h.push(next(n + j)); return !good(h[n + j]); })) return null; }      // woven rows whose number can’t be typed
    const item = { ask: o.say, data: D, answer, trap: null };
    if (o.trap) {
      const open = q => q.stop && q.says && !same(q.says, answer) && (q.row === undefined || D.v.length === 1);
      const door = o.trap === 'auto' ? L.filter(open).sort((x, y) => (y.good - y.r.w) - (x.good - x.r.w))[0] : L.filter(q => open(q) && (Array.isArray(o.trap) ? same(q.says, o.trap) : q.r.id === o.trap)).sort((x, y) => y.good - x.good)[0];
      if (door) { D.door = door.r.id; kept.delete(D); if (reason(item, door.says).end !== 'breaks') return null; item.trap = { move: 'fits', answer: door.says }; } else if (o.needs) return null;
    }
    if (o.law) { if (!item.trap) return null; item.law = Object.assign({ without: item.trap.answer }, o.law); }
    if (o.d !== undefined) item.d = o.d;
    return item;
  };
  Object.assign(P, { readings, reason, follow, layout, truth, habits, few, signed, ord, cap });
})();
