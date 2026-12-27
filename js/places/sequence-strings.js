/* Keep it going, with beads. Every step is a row of beads, the oldest on top; the player builds the next row, or a row some steps later, or the next two, with the keys, right where it belongs.
   item.data { v: the rows (strings of the world Strings; null: asked for), ask: [the places in v, in the order in which they are built], cut: the row with which a second run begins, names: captions of the two runs,
               far: the one asked row has this number in its run (the rows before it are not shown), and all rows show their numbers, full: [the length, if it is no secret, one per asked row], cols: how many beads have room side by side,
               keys: the kinds on the keys, rule: [family, settings], door: the reading behind the wrong door, why, win }
   answer     [rows, in the order of ask]     work { f: [one typed row for each: { r, at, old }], i: the one that is being built, won: the plate shows that it was right }
   P.rules    families of readings { name: (settings, data) → [{ id, w, say, next(h, i) }] }. The first one is the rule, the others are what else one may think in this story. h: the rows of this run that stand before place i;
              next gives the way of every bead from the last row to the new one, [[kind, place it came from, or -1], …], or null: it says nothing here. say: small first letter, at most ten words
              shy: true: it has to come out right once before it can be somebody’s reason · mute: true: it only guards against a second meaning, nobody is told that they thought so
              long: true: longer to say than the rule: no puzzle is thrown away for it, but if it fits everything, the player reads “That fits too”
   everybody  what one may read in any rows: all rules of the world Strings that change a row, the same rows again, one bead that walks, two rows put together. two(): two rules that take turns, or one that is called by a bead: longer to say
   P.build    makes a puzzle; throws it away if any reading that fits everything shown gives another row, and mostly if somebody gets it who only goes on without a thought (P.habits). Ideas: data/ideas/sequence-strings.js
   What it shares with the hill's first world (js/places/sequence.js): one or two gaps, Next and Check, the second run, the question about a row further on, the run that goes along by the reading behind the answer and stops where it is wrong. */
(function () {
  'use strict';
  const TR = globalThis.TR, S = TR.worlds.strings, A = S.act, same = TR.same, cap = S.cap, ID = 'sequence-strings', f1 = x => String(Math.round(x * 10) / 10);
  let last = { w: 336, h: 320 };                                         // the box the rows were last drawn for: the run draws into the same places

  /* ---------- reading: what a rule expects, where it breaks, what it says for the asked rows ---------- */
  const text = m => m.map(t => t[0]).join(''), runs = D => D.cut ? [[0, D.cut], [D.cut, D.v.length]] : [[0, D.v.length]];
  /** Beads that stand where the same kind stood keep their place, all others are new: for readings that only know the whole row. */
  const still = (row, old) => [...row].map((k, i) => [k, old[i] === k ? i : -1]);
  /** Follows one reading over everything shown: { good: rows that came out right, stop: { c, p } | null, says: [rows] | null }. */
  function follow(D, r) {
    let good = 0, stop = null, says = [];
    for (const [a, b] of runs(D)) {
      const h = [];
      for (let c = a; c < b; c++) {
        const now = D.v[c]; if (c === a) { h.push(now); continue; }
        if (now !== null) { const m = r.next(h, c - a); if (m) { const s = text(m); if (s === now) good++; else if (!stop) stop = { c, p: s }; } h.push(now); continue; }
        const to = D.far ? D.far - 1 : c - a; while (h.length <= to) { const m = r.next(h, h.length); if (!m || !m.length || m.length > 14) return { good, stop, says: null }; h.push(text(m)); } says.push(h[to]);      // nothing is left, or it grows and grows
      }
    }
    return { good, stop, says };
  }
  /** Only whether it fits: the number of rows that came out right, or -1. */
  function fits(D, r) {
    let good = 0; for (const [a, b] of runs(D)) { const h = [D.v[a]]; for (let c = a + 1; c < b && D.v[c] !== null; c++) { const m = r.next(h, c - a); if (m) { if (m.length !== D.v[c].length || text(m) !== D.v[c]) return -1; good++; } h.push(D.v[c]); } } return good;
  }
  const NEED = D => Math.min(2, D.v.filter((x, c) => x !== null && c && c !== D.cut).length);
  const rule = r => ({ id: r.join('_'), w: A.weight(r), say: A.tell(r), next: h => A.move(r, h[h.length - 1]) }), lone = (h, k) => h.every(r => S.count(r, k) === 1), at = (r, k) => r.indexOf(k);
  const jump = (r, i, j) => { const l = [...r].map((k, q) => [k, q]), [b] = l.splice(i, 1); l.splice(j, 0, b); return l; };
  const seen = D => D.v.filter(x => x !== null), kindsIn = D => [...new Set(seen(D).join(''))].filter(k => S.kinds.includes(k)).sort(), LIB = {}, library = ks => LIB[ks.join('')] = LIB[ks.join('')] || A.library(ks).map(q => rule(q.r));
  /** What anybody may read in rows of beads, whatever the story is. */
  function everybody(D) {
    const kinds = kindsIn(D), list = library(kinds).slice(), name = S.name;
    for (let p = 2; p < 7; p++) list.push({ id: 'again' + p, w: p, say: p === 2 ? 'two rows take turns' : `the same ${S.num(p)} rows again and again`, next: (h, i) => i >= p ? still(h[i - p], h[i - 1]) : null });
    list.push({ id: 'joined', w: 3.5, say: 'the last two rows, one after the other', next: (h, i) => i > 1 ? still(h[i - 2] + h[i - 1], h[i - 1]) : null }, { id: 'joinedback', w: 3.5, say: 'the last row, then the one before it', next: (h, i) => i > 1 ? [...h[i - 1]].map((k, j) => [k, j]).concat([...h[i - 2]].map(k => [k, -1])) : null });
    /* one bead alone goes along the row */
    for (const k of new Set(seen(D)[0])) { if (k === '.' || !lone(seen(D), k)) continue;
      for (const d of [1, -1]) for (const n of [1, 2]) { const side = d > 0 ? 'right' : 'left';
        list.push({ id: `walk${k}${d * n}`, w: 1.5 + n / 2, say: n > 1 ? `the ${name(k)} moves two places to the ${side}` : `only the ${name(k)} moves, one place to the ${side}`, next: h => { const r = h[h.length - 1], i = at(r, k), j = i + d * n; return j < 0 || j >= r.length ? null : jump(r, i, j); } },
          { id: `ring${k}${d * n}`, w: 2 + n / 2, say: `the ${name(k)} moves ${n > 1 ? 'two ' : ''}to the ${side}, and comes round`, next: h => { const r = h[h.length - 1], i = at(r, k); return jump(r, i, (i + d * n + r.length * 2) % r.length); } });
      }
      list.push({ id: 'bounce' + k, w: 2.5, say: `the ${name(k)} moves on and turns at the ends`, next: (h, i) => { if (i < 2) return null; const r = h[i - 1], a = at(r, k), b = at(h[i - 2], k), d = Math.sign(a - b); if (!d || r.length < 2) return null; const j = a + d < 0 || a + d >= r.length ? a - d : a + d; return jump(r, a, j); } });
    }
    return list;
  }
  /** Longer to say: two rules in turn, or a bead at one end that calls one of two rules. Only those are given that fit everything shown. */
  function two(D) {
    const st = []; for (const [a, b] of runs(D)) for (let c = a + 1; c < b; c++) if (D.v[c] !== null) st.push({ i: c - a, run: a, x: D.v[c - 1], y: D.v[c] });
    const kinds = kindsIn(D), lib = A.library(kinds).filter(q => q.w <= 3), fit = s => lib.filter(q => q.f(s.x) === s.y), out = [], call = [['turns', 2, 'two rules take turns', (r, i) => i % 2]];
    for (const k of kinds) call.push(['first' + k, 2.5, `${S.an(k)} in front calls another rule`, r => +(r[0] === k)], ['last' + k, 2.8, `${S.an(k)} at the end calls another rule`, r => +(r[r.length - 1] === k)], ['second' + k, 3.2, `${S.an(k)} in second place calls another rule`, r => +(r[1] === k)]);
    call.push(['ends', 3, 'alike ends call another rule', r => +(r[0] === r[r.length - 1])], ['twinfront', 3, 'twins in front call another rule', r => +(r[0] === r[1])], ['long', 3.2, 'the length calls another rule', r => r.length % 2]); if (D.cut) call.push(['run', 2.5, 'each of the two has a rule of its own', (r, i, s) => +(s > 0)]);
    const fits = st.map(fit); if (fits.some(l => !l.length)) return out;
    for (const [id, w, say, by] of call) { const side = [0, 1].map(v => st.map((s, j) => by(s.x, s.i, s.run) === v ? j : -1).filter(j => j >= 0)); if (!side[0].length || !side[1].length || id !== 'turns' && Math.min(side[0].length, side[1].length) < (D.few || 2)) continue;      // nobody thinks of such a call that was heard only once
      const pick = side.map(l => fits[l[0]].filter(q => l.every(j => fits[j].includes(q))).slice(0, 5)); if (!pick[0].length || !pick[1].length) continue; if (pick[0].some(q => pick[1].includes(q))) continue;
      for (const p of pick[0]) for (const q of pick[1]) out.push({ id: `${id}:${p.r}:${q.r}`, w: w + p.w + q.w, long: true, say, next: (h, i) => { const r = h[h.length - 1]; return A.move(by(r, i, D.ask && h.length && D.cut && h[0] === D.v[D.cut] ? D.cut : 0) ? q.r : p.r, r); } }); }
    return out;
  }
  const kept = new WeakMap();
  /** Everything one may read here: the family of the rule, then what anybody may read, then what is longer to say. */
  function readings(D) {
    let list = kept.get(D); if (list) return list; list = P.rules[D.rule[0]](D.rule[1], D).map((r, k) => Object.assign({ r, own: k }, follow(D, r)));
    for (const r of everybody(D)) list.push(Object.assign({ r }, follow(D, r))); for (const r of two(D)) list.push(Object.assign({ r }, follow(D, r)));
    kept.set(D, list); return list;
  }
  /** People who don't look for a rule: the last row again, the one before it, the first one, everything one place on or back, turned round, the last step once more, all one kind. Gives the rows each of them would build. */
  const HABITS = [r => r, (r, h) => h[h.length - 2] || r, (r, h) => h[0], r => A.run(['back'], r), r => A.run(['round'], r), r => A.run(['turn'], r), (r, h, step) => step ? step.f(r) || r : r, r => S.most(r) ? S.most(r).repeat(r.length) : r];
  function habits(D) {
    const c0 = D.ask[0], a = D.cut && c0 >= D.cut ? D.cut : 0, rows = D.v.slice(a, c0), long = rows.length > 1 ? rows : D.v.slice(0, D.cut || c0), kinds = kindsIn(D), step = A.library(kinds).find(q => q.r[0] !== 'stay' && q.f(long[long.length - 2]) === long[long.length - 1]), n = D.far ? D.far - rows.length : D.ask.length;
    return HABITS.map(f => { const h = rows.slice(); for (let i = 0; i < n; i++) h.push(f(h[h.length - 1], h, step)); return D.far ? [h[h.length - 1]] : h.slice(rows.length); });
  }
  const truth = D => readings(D)[0];
  /** Why this answer? right · breaks (q: the reading, it stops at q.stop) · heavier: a reading that fits everything shown · none (off: how many of the rows are wrong, beads: how many beads, if only their kinds are wrong) */
  function reason(it, a) {
    const D = it.data; if (same(a, it.answer)) return { end: 'right' };
    const L = readings(D).filter(q => q.says && !q.r.mute && (!q.r.shy || q.good > 0 || q.r.id === D.door)), score = q => Math.min(q.good, 4) - q.r.w + (q.own !== undefined ? 1.5 : 0) + (D.door === q.r.id ? 9 : 0), best = l => l.slice().sort((x, y) => score(y) - score(x))[0], full = L.filter(q => same(q.says, a)), fits = full.filter(q => !q.stop && q.good >= NEED(D)), stops = full.filter(q => q.stop && !q.r.long);
    if (fits.length) return { end: 'heavier', q: best(fits) }; if (stops.length) return { end: 'breaks', q: best(stops) };
    if (a.length > 1 && a[0] !== it.answer[0]) { const l = L.filter(q => q.stop && !q.r.long && q.says[0] === a[0]); if (l.length) return { end: 'breaks', q: best(l) }; }      // the first row says which way somebody went, the second one has a slip
    if (D.far) { const [f, to] = runs(D).pop(), h = D.v.slice(f, to - 1), t = truth(D).r; while (h.length < D.far + 2) { const m = t.next(h, h.length); if (!m) break; h.push(text(m)); } const k = h.map((x, i) => x === a[0] ? i + 1 : 0).filter(Boolean).sort((x, y) => Math.abs(x - D.far) - Math.abs(y - D.far))[0]; if (k) return { end: 'none', off: 1, row: k }; }      // the right rule, and a step too few or too many
    const bad = a.map((r, j) => r === it.answer[j] ? 0 : r.length !== it.answer[j].length ? -1 : [...r].filter((k, i) => k !== it.answer[j][i]).length); return { end: 'none', off: bad.filter(Boolean).length, beads: bad.includes(-1) ? 0 : TR.sum(bad) };
  }

  /* ---------- where everything stands ---------- */
  function layout(D, box) {
    const K = D.v.length, C = D.cols, w = Math.floor(Math.min(box.w, 520)), lab = D.far ? 30 : 0, p = Math.floor(Math.min(54, (w - lab - 12) / C)), Q = D.ask.length, two = D.cut ? 1 : 0, dots = D.far ? 18 : 0, tight = box.h < 300;
    let d = Math.min(38, p - 5), hs, ha, gap, capH, cut, all; for (; ; d--) { hs = d + 4; ha = Math.max(tight ? 38 : 42, d + 14); gap = d < 24 ? 3 : 6; capH = D.names ? tight ? 15 : 19 : 0; cut = two * (tight ? 7 : 12); all = (K - Q) * hs + Q * ha + (K - 1 - two) * gap + (two + 1) * capH + cut + dots; if (all <= box.h || d <= 15) break; }
    const more = Math.max(0, Math.min(Math.round(d * 0.75), Math.floor((box.h - all) / Math.max(1, K - 1)))), W = C * p + 12 + lab, x0 = Math.floor((w - W) / 2) + lab + 6, Y = [], H = []; gap += more; cut += two * more; let y = 0;
    for (let c = 0; c < K; c++) { if (D.names && (c === 0 || c === D.cut)) { if (c) y += cut - gap; y += capH; } if (D.far && c === K - 1) y += dots; H[c] = D.ask.includes(c) ? ha : hs; Y[c] = y + H[c] / 2; y += H[c] + (c < K - 1 ? gap : 0); }
    return { w, h: Math.ceil(y), p, d, x0, Y, H, lab, capH, gap, hs, ha };
  }
  /** The number of a row in its run. */
  const number = (D, c) => D.far && c === D.v.length - 1 ? D.far : c - (D.cut && c >= D.cut ? D.cut : 0) + 1;
  const place = (g, c) => `left:${g.x0 - 6}px;top:${f1(g.Y[c] - g.H[c] / 2)}px;height:${g.H[c]}px`;
  /** The inside of one shown row. o: { ok: it came out right, no: beads that somebody expected } */
  const shown = (D, g, c, o) => S.svg(D.cols * g.p + 12, g.H[c], S.beads(D.v[c], { p: g.p, d: g.d, x: 6, y: g.H[c] / 2, no: o && o.no }), o && o.ok ? ID + '-ok' : '');
  const size = (D, j, g) => { const full = D.full[j], n = full || D.cols; return { full: !!full, max: n, p: g.p, d: g.d, w: n * g.p + 12, h: g.ha }; }, typing = (D, j) => ({ full: !!D.full[j], max: D.full[j] || D.cols });
  /** The row that travels over the others, a little bigger, its middle at height y. */
  const travel = (g, y, row, keys) => S.svg(g.w, g.h, S.beads(row, { p: g.p, d: g.d * 1.08, x: g.x0, y, k: keys.map(k => 'm' + k), thread: false }), ID + '-go');
  const ways = (g, c, move) => S.svg(g.w, g.h, S.paths(move, { p: g.p, d: g.d, x: g.x0, y0: g.Y[c - 1] + (g.H[c - 1] - g.hs) / 2, y1: g.Y[c] - (g.H[c] - g.hs) / 2 }));
  function plate(it, w, box) {
    const D = it.data, g = layout(D, box), K = D.v.length, parts = [], two = D.ask.length > 1; last = box;
    if (D.names) D.names.forEach((n, r) => { const c = r ? D.cut : 0; parts.push(`<small style="left:${g.x0 - 4}px;top:${f1(g.Y[c] - g.H[c] / 2 - g.capH)}px;height:${g.capH}px">${n}</small>`); });
    for (let c = 1; c < K; c++) parts.push(`<div class="${ID}-lay" data-at="p${c}"></div>`);
    for (let c = 0; c < K; c++) {
      const j = D.ask.indexOf(c), no = D.far ? `<b class="${ID}-no num${j >= 0 ? ' ' + ID + '-far' : ''}" style="top:${f1(g.Y[c] - 11)}px;left:${g.x0 - 6 - g.lab}px;width:${g.lab - 4}px">${number(D, c)}</b>` : '';
      if (j < 0) parts.push(no + `<div class="${ID}-row" data-at="r${c}" style="${place(g, c)}">${shown(D, g, c)}</div>`);
      else { if (D.far) parts.push(`<span class="${ID}-dots" style="left:${g.x0}px;top:${f1((g.Y[c - 1] + g.H[c - 1] / 2 + g.Y[c] - g.H[c] / 2) / 2 - 10)}px;width:${D.cols * g.p}px">⋮</span>`); parts.push(no + `<div class="${ID}-row" data-at="r${c}" style="${place(g, c)}">${S.field(w.f[j], Object.assign(size(D, j, g), { do: 'a' + j, now: w.i === j, ok: w.won, label: two ? j ? 'the row after that' : 'the next row' : D.far ? 'row ' + D.far : 'the next row' }))}</div>`); }
    }
    parts.push(`<div class="${ID}-lay ${ID}-me" data-at="me"></div>`);
    return `<div class="${ID}" style="width:${g.w}px;height:${g.h}px">${parts.join('')}</div>`;
  }

  /* ---------- the run ---------- */
  /** A row goes down over the others by a reading, every bead on its way, until the end or until it meets a row that is different. */
  function walk(it, q, a) {
    const D = it.data, g = layout(D, last), stop = q ? q.stop : null, steps = [], row = c => D.v[c] === null ? a[D.ask.indexOf(c)] : D.v[c], fine = !stop, right = q && q.own === 0 && fine; let id = 0; const fresh = () => id++;
    for (const [from, to] of runs(D)) {
      let h = [], keys = [];
      for (let c = from; c < to; c++) {
        const now = row(c), t = 'c' + c, j = D.ask.indexOf(c); if (!h.length) { keys = [...now].map(fresh); h.push(now); steps.push({ at: 'me', show: travel(g, g.Y[c], now, keys), ok: true, t }); continue; }
        const far = !!D.far && j >= 0; let m = null;
        if (far) { const hid = D.far - 1 - h.length; let k = [...h[h.length - 1]].map((x, i) => [x, i]); for (let i = 0; h.length < D.far; i++) { const z = q.r.next(h, h.length); if (!z) break; h.push(text(z)); if (hid < 4 && i < hid) { keys = A.glide(keys, z, fresh); k = z.map(([x], u) => [x, u]); steps.push({ at: 'me', show: travel(g, g.Y[c - 1] + (g.Y[c] - g.Y[c - 1]) * (i + 1) / (hid + 1), text(z), keys), ok: true, t: t + '.' + i }); } else k = z.map(([x, u]) => [x, u < 0 ? -1 : k[u][1]]); } m = k; }      // up to three rows that aren’t shown are passed one by one
        else m = q.r.next(h, h.length) || still(now, h[h.length - 1]);
        keys = A.glide(keys, m, fresh); const got = text(m); steps.push({ at: 'me', show: travel(g, g.Y[c], got, keys), ok: true, t }); if (!far) steps.push({ at: 'p' + c, show: ways(g, c, m), ok: true, t });
        if (stop && stop.c === c) { const no = {}; for (let i = 0; i < Math.max(got.length, now.length); i++) if (got[i] !== now[i]) no[i] = got[i] || ''; steps.push({ at: 'me', show: '', ok: true, t: 'x' }, { at: 'r' + c, show: shown(D, g, c, { no }), ok: false, t: 'x' }); return steps; }
        steps.push({ at: 'r' + c, show: j < 0 ? shown(D, g, c, { ok: right }) : S.field({ r: now, at: null }, Object.assign(size(D, j, g), { do: 'a' + j, ok: fine })), ok: true, t }); if (!far) h.push(now);
      }
      steps.push({ at: 'me', show: '', ok: true, t: 'e' + from });
    }
    return steps;
  }
  /** What is said when a reading breaks. */
  const broken = (D, q) => `“${cap(q.r.say)}”? ${D.cut && q.stop.c >= D.cut ? 'Below, row' : 'Row'} ${number(D, q.stop.c)} says no.`;
  const NONE = (D, q) => q.row ? `That is row ${q.row}, not row ${D.far}.` : q.beads ? `I know no rule that gives this. ${cap(S.num(q.beads))} ${q.beads > 1 ? 'beads don’t' : 'bead doesn’t'} fit.` : 'I know no rule that gives this. The length doesn’t fit.';

  const P = TR.place({
    id: 'sequence.strings', name: 'Keep it going', world: 'beads', version: 1, ruleFits: true,
    how: 'Every row is one step, the oldest on top. Everything you see is true. Build the row that is asked for with the keys. Tap a bead to change only that one. Where rows have numbers, some of them are not shown. With two rows to build, tap “Next”.',
    levels: ['Every row one step on', 'It turns at the ends', 'All at the same moment', 'A bead calls the rule', 'What it meets counts', 'Each looks to both sides'],
    ideas: [], script: {}, controls: () => null, rules: {},

    start: it => ({ f: it.data.ask.map((_, j) => S.blank(typing(it.data, j))), i: 0 }),
    plate, tools: (it, w) => S.keys(it.data.keys, w.f[w.i]),
    toolsHeight: () => 54,
    tap(it, w, id) {
      const D = it.data, n = w.f.length, put = (j, f) => f === w.f[j] && j === w.i ? w : { f: w.f.map((x, k) => k === j ? f : x), i: j }, m = /^a(\d)(p\d+)?$/.exec(id);
      if (id === 'main') { const j = w.f.findIndex((f, k) => k !== w.i && !S.filled(f, typing(D, k))); return j < 0 ? w : { f: w.f, i: j }; }
      if (m) { const j = +m[1]; return j >= n ? w : put(j, m[2] ? S.type(w.f[j], m[2], typing(D, j)) : w.f[j]); }
      return put(w.i, S.type(w.f[w.i], id, typing(D, w.i)));
    },
    main(it, w) {
      const D = it.data, open = w.f.map((f, j) => S.filled(f, typing(D, j)) ? -1 : j).filter(j => j >= 0), now = w.f[w.i]; if (!open.length) return { label: 'Check', ready: true, final: true };
      if (!open.includes(w.i)) return { label: 'Next', ready: true, final: false };
      return { label: 'Check', ready: false, final: true, why: /[^_]/.test(now.r) ? 'The row isn’t full yet.' : open.length < w.f.length ? 'Build the other row, too.' : 'Build a row first.' };
    },
    value: (it, w) => w.f.map(f => f.r.replace(/_/g, '')),
    fill: (it, a) => ({ f: a.map(r => ({ r, at: null })), i: a.length - 1 }),
    judge: (it, a) => ({ right: same(a, it.answer) }),
    keys(it, w) { const k = S.typeKeys(it.data.keys, w.f[w.i], { do: 'a' + w.i, full: !!it.data.full[w.i] }), n = w.f.length; if (n > 1) { k.ArrowDown = 'a' + Math.min(n - 1, w.i + 1); k.ArrowUp = 'a' + Math.max(0, w.i - 1); } return k; },
    run(it, a, w) {
      const D = it.data, q = reason(it, a), next = { f: a.map(r => ({ r, at: null, old: 1 })), i: 0 };
      if (q.end === 'right') return { end: 'right', say: D.win, steps: walk(it, truth(D), a), work: Object.assign(P.fill(it, a), { won: 1 }) };
      if (q.end === 'heavier') return { end: 'heavier', say: 'That fits too. A simpler rule gives something else.', steps: walk(it, q.q, a), work: next };
      if (q.end === 'breaks') return { end: 'breaks', say: broken(D, q.q), steps: walk(it, q.q, a), work: next };
      return { end: 'none', say: a.length > 1 && q.off < a.length ? 'One of your two rows doesn’t fit.' : a.length > 1 ? 'Neither row fits a rule I know.' : NONE(D, q), steps: [], work: next };
    },
    tell(it) { return { say: it.data.why, steps: walk(it, truth(it.data), it.answer), work: Object.assign(P.fill(it, it.answer), { won: 1 }) }; },
    refuted(it, a) { const q = reason(it, a); return q.end === 'breaks' ? { at: 'r' + q.q.stop.c } : null; },
    why: it => it.data.why,
    words(it, w) {
      const D = it.data, row = c => { const j = D.ask.indexOf(c); return j < 0 ? S.say(D.v[c]) : `to build, now ${S.say(w.f[j].r)}`; };
      return D.v.map((_, c) => `${D.names && (c === 0 || c === D.cut) ? D.names[c ? 1 : 0] + '. ' : ''}Row ${number(D, c)}: ${row(c)}.`).join(' ');
    },
    demo(it) { const D = it.data, g = layout(D, last), steps = []; let id = 0; for (const [a, b] of runs(D)) { let h = [], keys = []; for (let c = a; c < b && D.v[c] !== null; c++) { const m = h.length ? truth(D).r.next(h, h.length) || still(D.v[c], D.v[c - 1]) : null; keys = m ? A.glide(keys, m, () => id++) : [...D.v[c]].map(() => id++); h.push(D.v[c]); steps.push({ at: 'me', show: travel(g, g.Y[c], D.v[c], keys), ok: true, t: c }); } } return steps.concat({ at: 'me', show: '', ok: true, t: 'e' }); },
    looks(it) { const D = it.data, k = D.keys[0]; return [{ f: D.ask.map((_, j) => D.full[j] ? { r: (k + '_'.repeat(D.full[j])).slice(0, D.full[j]), at: 1 } : { r: k, at: null }), i: 0 }, { f: D.ask.map((_, j) => ({ r: D.keys[D.keys.length - 1].repeat(D.full[j] || D.cols), at: null, old: 1 })), i: D.ask.length - 1 }, Object.assign(P.fill(it, it.answer), { won: 1 })]; },
    thumb(it, box) {
      const D = it.data, K = D.v.length, s = 70 / K, d = Math.min(s * 0.92, 150 / D.cols - 1, 13), p = d + 1.6, x = 80 - D.cols * p / 2; let o = '';
      D.v.forEach((r, c) => { const j = D.ask.indexOf(c), y = 1 + (c + 0.5) * s; if (j >= 0) o += `<rect x="${f1(x - 2)}" y="${f1(y - s / 2)}" width="${f1(D.cols * p + 4)}" height="${f1(s - 0.6)}" rx="3" fill="var(--mark)" fill-opacity=".22"/>`; o += S.beads(r === null ? it.answer[j] : r, { p, d, x, y }); });
      return `<svg viewBox="0 0 160 72" width="${box.w}" height="${box.h}" aria-hidden="true">${o}</svg>`;
    }
  });

  /* ---------- making a puzzle ---------- */
  /** o: { level, runs: [[every row, also those that are asked for or not shown], …], ask: how many rows at the end of the last run are asked for (1), hide: how many rows before the asked one are not shown, names, rule, say, why, win,
          keys: other kinds on the keys than those one sees, habit: true if going on without a thought is the rule itself, trap: the readings behind the wrong door: ids, the one that comes out right most often is taken; 'auto': if none of them is open, the most tempting one of all,
          needs: false if there may be none, law, d } */
  P.build = function (r, o) {
    const runs_ = o.runs.slice(), tail = runs_.pop(), n = o.ask || 1, hide = o.hide || 0, open = tail.length - n - hide, v = runs_.flat().concat(tail.slice(0, open), tail.slice(-n)), first = v.length - n, answer = v.slice(first), ask = answer.map((_, i) => first + i), shown = v.slice(0, first), lens = runs_.concat([tail.slice(0, open)]).map(l => new Set(l.map(x => x.length))), even = lens.every(s => s.size === 1), big = Math.max(...shown.map(x => x.length));
    if (open < 1 || v.some(x => !x || x.length > 7)) return null; const D = { v: v.slice(), ask, full: ask.map(() => even ? [...lens[lens.length - 1]][0] : 0), cols: Math.min(7, even ? big : big + 2), rule: o.rule }; if (answer.some((a, j) => a.length > (D.full[j] || D.cols) || D.full[j] && a.length !== D.full[j])) return null;
    for (const c of ask) D.v[c] = null; if (runs_.length) { D.cut = runs_[0].length; D.names = o.names; } if (hide) D.far = tail.length; D.keys = o.keys || S.kinds.concat('.', 'c', 'b', 't', 'w', '>', '<').filter(k => shown.some(x => x.includes(k))).join(''); if (![...answer.join('')].every(k => D.keys.includes(k))) return null; D.why = o.why; D.win = o.win;
    if (o.level > 3 && o.habit !== true && habits(D).some(h => same(h, answer)) && r.chance(0.92)) return null;      // too easy to get without a look at the rule
    const fam = P.rules[D.rule[0]](D.rule[1], D), t = follow(D, fam[0]), need = NEED(D); if (t.stop || !t.says || !same(t.says, answer)) return null; const list = fam.concat(everybody(D));
    const alive = []; for (const q of list) { const n = q.long ? 0 : fits(D, q); if (n < 1) continue; const x = follow(D, q); if (!x.says) continue; alive.push(x.says); if (n >= need && !same(x.says, answer)) return null; }      // one rule behind it
    const item = { ask: o.say, data: D, answer, trap: null };
    if (o.trap) {
      const ok = q => { const x = q && !q.long && !q.mute ? follow(D, q) : null; return x && x.stop && x.says && (!q.shy || x.good) && !same(x.says, answer) ? { id: q.id, w: q.w, good: x.good, says: x.says } : null; }, auto = () => list.map(ok).filter(x => x && x.good).sort((x, y) => (y.good - y.w * 0.7) - (x.good - x.w * 0.7))[0];
      const door = [].concat(o.trap).filter(id => id !== 'auto').map(id => ok(list.find(q => q.id === id))).filter(Boolean).sort((x, y) => y.good - x.good)[0] || (o.trap.includes('auto') ? auto() : null);
      if (door && o.level > 3 && !door.good && r.chance(0.7)) return null;      // a false scent is better when it holds for a while
      if (door) { D.door = door.id; if (alive.some(x => same(x, door.says)) || fam.filter(q => q.long).concat(two(D)).some(q => fits(D, q) > 0 && same(follow(D, q).says, door.says))) return null; item.trap = { move: 'fits', answer: door.says }; } else if (o.needs !== false) return null;      // something else fits everything and goes through the wrong door: then it isn’t wrong enough
    }
    if (o.law) { if (!item.trap) return null; item.law = Object.assign({ without: item.trap.answer }, o.law); }
    if (o.d !== undefined) item.d = o.d; return item;
  };
  Object.assign(P, { readings, reason, follow, fits, layout, truth, habits, HABITS, still, jump, rule, lone, cap, two });
})();
