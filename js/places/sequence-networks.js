/* Keep it going, Networks. Something goes on in a network from day to day, and the player says what comes next by tapping the points themselves. No keys: the drawing is the answer field.
   item.data { k: the kind of story (P.kinds), g, d: the network and its drawing, past: [{ g, d, cap, … }] small drawings of what was before, cap: words over the big one,
               story, th: the line under the question and the thing beside it, how: set · row · two · one, want: how many taps a row takes, … what the kind needs, door: the reading behind the quick answer, why, win }
   answer      a list of points: sorted for set and two, in order for a row (a point may come twice), one point for one
   work        { a: the points tapped so far, old: they come from the last try }
   A kind of story { readings(D) → [{ id, w, say, says: points or null, stop: where it breaks or null, … }]: what one may think here, the first one is the rule
                     faces(D) → [face, …] what stands in every point before an answer · mine(D, i, face, w) → the face of a tapped one, i: its place in the answer
                     film(D, q, f, a) → [{ pts: { point: face }, line: k → class, go: things on their way, strip, more: [[data-at, html]], bad: data-at }] the story played again by reading q until it breaks (without q: by the rule, to the end)
                     miss(D, q) → a sentence · any?(D, a, answer) → a reading made for this answer, where the rule is told and one can always show where it stops · strip?(D, w) → what stands under the story · go?(D, f, w) → things that stand on points · can?(D, w, p) → may this point be tapped now · words(D) → for screen readers · names? }
   A face { t: text, c: classes, sq: a square point, b: [text, class] in the corner, hat: it wears one }
   P.reason    why this answer? right · breaks (q: the reading, it stops at q.stop) · heavier (it fits everything shown) · none (off: [missing, too many]) */
(function () {
  'use strict';
  const TR = globalThis.TR, W = TR.worlds.networks, all = n => Array.from({ length: n }, (_, i) => i), same = TR.same, cap = s => s[0].toUpperCase() + s.slice(1), uniq = l => [...new Set(l)], f1 = x => Math.round(x * 10) / 10;
  const NUM = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'], letter = p => 'ABCDEFGHIJ'[p], sorted = l => l.slice().sort((x, y) => x - y);
  const K = {}; let last = { w: 336, h: 320 };                            // the box the plate was last drawn for: the run draws into the same places

  /* ---------- why this answer? ---------- */
  const kept = new WeakMap(), readings = D => { let l = kept.get(D); if (!l) kept.set(D, l = K[D.k].readings(D)); return l; };
  function reason(it, a) {
    const D = it.data; if (same(a, it.answer)) return { end: 'right' }; const L = readings(D).slice(1).filter(q => q.says && same(q.says, a)), top = l => l.slice().sort((x, y) => (y.id === D.door) - (x.id === D.door) || x.w - y.w)[0], stops = L.filter(q => q.stop), fits = L.filter(q => !q.stop);
    if (fits.length) return { end: 'heavier', q: top(fits) }; if (stops.length) return { end: 'breaks', q: top(stops) };
    const one = K[D.k].any && K[D.k].any(D, a, it.answer); if (one) return { end: 'breaks', q: one };
    if (D.how === 'row') return { end: 'none', off: [a.filter((p, i) => p !== it.answer[i]).length, 0] }; return { end: 'none', off: [it.answer.filter(p => !a.includes(p)).length, a.filter(p => !it.answer.includes(p)).length] };
  }

  /* ---------- where everything stands ---------- */
  const GAP = 12;
  function layout(D, box) {
    const w = Math.floor(Math.min(box.w, 640)), h = Math.max(170, Math.floor(box.h)), past = D.past || [], big = { most: 46, small: 22 }, cap_ = D.cap ? 17 : K[D.k].go ? 20 : 0;      // whoever stands on the topmost point needs room, too
    if (!past.length) return { w, h, main: { x: 0, y: cap_, w, h: h - cap_, f: W.fit(D.d, w, h - cap_, big) }, past: [] };
    /* small ones above the big one, or beside it: whatever gives the big one more room */
    const n = past.length, faces_ = D.k === 'hats', make = over => {      // days with hats on have to be read as well as the drawing below
      const pw = over ? Math.floor((w - GAP * (n - 1)) / n) : Math.floor(w * (faces_ ? 0.44 : 0.36)), ph = over ? Math.floor(Math.min(h * (faces_ ? 0.4 : 0.38), 190)) : Math.floor((h - GAP * (n - 1)) / n), mw = over ? w : w - pw - GAP, mh = over ? h - ph - GAP : h, main = { x: w - mw, y: h - mh + cap_, w: mw, h: mh - cap_ }; main.f = W.fit(D.d, mw, mh - cap_, big); const list = past.map((p, i) => { const q = { x: over ? i * (pw + GAP) : 0, y: (over ? 0 : i * (ph + GAP)) + 17, w: pw, h: ph - 17 }; q.f = W.fit(p.d, q.w, q.h, { small: 14, most: 28, turn: same(p.d, D.d) ? main.f.turn : undefined }); return q; }); return { w, h, main, past: list, room: Math.min(main.f.f, (faces_ ? 1.4 : 2.1) * Math.min(...list.map(q => q.f.f))) }; };
    const a = make(true), b = make(false); return a.room >= b.room ? a : b;
  }

  /* ---------- drawing ---------- */
  const face = (o, f) => `<i class="net-d${o.sq ? ' sequence-networks-sq' : ''}${o.c ? ' ' + o.c : ''}">${o.t === undefined || o.t === null ? '' : o.t}</i>${o.hat ? hat(f) : ''}${o.b ? `<b class="sequence-networks-b${o.b[1] ? ' ' + o.b[1] : ''}" style="left:${f1(f.t / 2 + f.u * 0.3)}px;top:${f1(f.t / 2 - f.u * 0.3 - 13)}px">${o.b[0]}</b>` : ''}`;
  /** The faces with the player's taps on them. */
  function dressed(D, w) {
    const F = K[D.k].faces(D, w), o = F.slice(), M = K[D.k].mine; w.a.forEach((p, i) => { if (w.a.indexOf(p) !== i) return; const x = M ? M(D, i, F[p], w) : Object.assign({}, F[p], { c: 'mine' }); o[p] = w.old ? Object.assign({}, x, { c: (x.c || '').replace(/\bmine\b/, 'old'), b: x.b && [x.b[0], 'old'] }) : x; }); return o;
  }
  const label = (D, p, o) => { const k = K[D.k]; return `${k.names ? k.names(D, p) : 'point ' + letter(p)}${k.tells ? ', ' + k.tells(D, p) : ''}${o ? ', tapped' : ''}`; };
  function plate(it, w, b) {
    const D = it.data, L = layout(D, b), k = K[D.k], F = dressed(D, w), f = L.main.f; last = b; const at = q => `left:${q.x}px;top:${q.y}px;width:${q.w}px;height:${q.h}px;--u:${q.f.u}px`;
    const small = L.past.map((q, i) => { const p = D.past[i], A = k.was(D, i); return `<small class="sequence-networks-cap" style="left:${q.x}px;top:${q.y - 17}px;width:${q.w}px;height:16px">${p.cap || ''}</small><div class="net sequence-networks-past" style="${at(q)}"><div class="net-l" data-at="M${i}">${W.lines(p.g, q.f, x => k.wasLine ? k.wasLine(D, i, x) : '')}</div>${A.map((o, j) => W.point(q.f, j, { id: `h${i}_${j}`, in: face(o, q.f) })).join('')}</div>`; }).join('');
    const pts = F.map((o, p) => { const can = !k.can || k.can(D, w, p); return W.point(f, p, { id: 'p' + p, do: can, label: label(D, p, w.a.includes(p)), on: can ? w.a.includes(p) : undefined, in: face(o, f) }); }).join('');
    return `<div class="sequence-networks" style="width:${L.w}px;height:${L.h}px">${small}${D.cap ? `<small class="sequence-networks-cap" style="left:${L.main.x}px;top:${L.main.y - 17}px;width:${L.main.w}px;height:16px">${D.cap}</small>` : ''}<div class="net sequence-networks-main" style="${at(L.main)}"><div class="net-l" data-at="L">${W.lines(D.g, f, x => k.line ? k.line(D, x) : '')}</div>${pts}<div class="net-o" data-at="G">${k.go ? k.go(D, f, w) : ''}</div></div></div>`;
  }
  const tools = (it, w) => { const D = it.data, k = K[D.k]; return `<div class="sequence-networks-tools"><div class="sequence-networks-story"><i class="sequence-networks-th">${W.thing(D.th, 38)}</i><p>${D.story}</p></div>${k.strip ? `<div class="sequence-networks-strip" data-at="S">${k.strip(D, w)}</div>` : ''}</div>`; };
  /** Cells of a strip: [text, class]. */
  const cells = l => l.map(([t, c]) => `<b class="${c || ''}">${t === null ? '' : t}</b>`).join('');

  /* ---------- the run ---------- */
  function steps(D, film) {
    const f = layout(D, last).main.f, o = []; film.forEach((x, i) => {
      const t = 'f' + i; if (x.line) o.push({ at: 'L', show: W.lines(D.g, f, x.line), ok: true, t }); if (x.go !== undefined) o.push({ at: 'G', show: x.go, ok: true, t }); if (x.strip !== undefined) o.push({ at: 'S', show: x.strip, ok: true, t });
      for (const p in x.pts || {}) o.push({ at: 'p' + p, show: face(x.pts[p], f), ok: true, t }); for (const [at, show] of x.more || []) o.push({ at, show, ok: true, t }); if (x.bad) o.push({ at: x.bad, ok: false, t });
    }); return o;
  }
  const play = (D, q, a) => { const L = layout(D, last); return steps(D, K[D.k].film(D, q, L.main.f, a, L)); };
  const NONE = ['', 'One', 'Two', 'Three', 'Four'], off = (D, [m, x]) => D.how === 'row' ? m > 1 ? `${NONE[m]} of them don’t fit any rule I know.` : D.want === 1 ? 'I know no rule that leads there.' : 'One of them doesn’t fit any rule I know.' : D.how === 'one' || D.how === 'two' ? 'I know no rule that leads there.' : m && x ? `${NONE[m] || m} ${m > 1 ? 'are' : 'is'} missing, and ${(NONE[x] || String(x)).toLowerCase()} ${x > 1 ? 'are' : 'is'} too many.` : m ? `${NONE[m] || m} ${m > 1 ? 'are' : 'is'} missing.` : `${NONE[x] || x} ${x > 1 ? 'are' : 'is'} too many.`;

  const P = TR.place({
    id: 'sequence.networks', name: 'Keep it going', world: 'a network', version: 1, ruleFits: true,
    how: 'Only the lines count: who is joined to whom. Where a point is drawn means nothing, and where two lines cross there is no point. Everything you see is true. Find out how it goes on and tap the points themselves. Undo takes back a tap.',
    levels: ['Along the lines', 'Some don’t pass it on', 'Back the way it came', 'Two at the same time', 'It remembers', 'All look at each other'],
    ideas: [], script: {}, controls: () => null, kinds: K, readings, reason, layout, face, cells, letter, NUM, cap, uniq, sorted, all, same,

    start: () => ({ a: [] }),
    plate, tools,
    toolsHeight(it, v) { const fs = TR.ui && TR.ui.fs || 1, D = it.data, per = Math.floor(((v.w || 336) - 52) / (7.700 * fs)), n = D.story.split(' ').reduce(([k, x], z) => x + z.length + 1 > per ? [k + 1, z.length] : [k, x + z.length + 1], [1, -1])[0]; return Math.round(Math.max(44, n * 19.500 * fs + 8)) + (K[D.k].strip ? 36 : 0); },
    tap(it, w, id) {
      const D = it.data, p = +id.slice(1), k = K[D.k]; if (id[0] !== 'p' || !(p >= 0 && p < D.g.n) || (k.can && !k.can(D, w, p))) return w; const a = w.a, has = a.includes(p);
      if (D.how === 'one') return has && !w.old ? w : { a: [p] };
      if (D.how === 'set') return { a: has ? a.filter(x => x !== p) : sorted(a.concat(p)) };
      if (D.how === 'two') return w.old ? { a: [p] } : { a: has ? a.filter(x => x !== p) : a.slice(-1).concat(p) };
      if (k.step) return k.step(D, w, p); return { a: w.old || a.length >= D.want ? [p] : a.concat(p) };
    },
    main(it, w) { const D = it.data, n = D.how === 'row' ? D.want : D.how === 'two' ? 2 : 1, left = n - w.a.length; return { label: 'Check', ready: left <= 0, final: true, why: left === n ? D.how === 'set' ? 'Tap a point first.' : n > 1 ? `Tap ${NUM[n]} points${D.how === 'row' ? ', one after the other' : ''}.` : 'Tap a point first.' : left === 1 ? 'One more tap is missing.' : `${cap(NUM[Math.max(0, left)])} more taps are missing.` }; },
    value: (it, w) => it.data.how === 'two' ? sorted(w.a) : w.a.slice(),
    fill: (it, a) => ({ a: a.slice() }),
    judge: (it, a) => ({ right: Array.isArray(a) && same(a, it.answer) }),
    keys(it, w, on) { const D = it.data, k = K[D.k], o = W.keys(layout(D, last).main.f, 'p', on, p => !k.can || k.can(D, w, p)); if (k.names === K.names) for (let p = 0; p < D.g.n; p++) o[letter(p).toLowerCase()] = 'p' + p; return o; },
    run(it, a, w) {
      const D = it.data, q = reason(it, a), next = { a: a.slice(), old: 1 };
      if (q.end === 'right') return { end: 'right', say: D.win, steps: play(D, null, a) };
      if (q.end === 'heavier') return { end: 'heavier', say: 'That fits too. A simpler rule gives something else.', steps: play(D, q.q, a), work: next };
      if (q.end === 'breaks') return { end: 'breaks', say: K[D.k].miss(D, q.q), steps: play(D, q.q, a), work: next };
      return { end: 'none', say: off(D, q.off), steps: [], work: next };
    },
    tell(it) { return { say: it.data.why, steps: play(it.data, null, it.answer), work: { a: it.answer.slice() } }; },
    refuted(it, a) { const q = reason(it, a); return q.end === 'breaks' ? { at: K[it.data.k].stopAt ? K[it.data.k].stopAt(it.data, q.q) : 'p' + q.q.stop.p } : null; },
    why: it => it.data.why,
    words(it, w) { const D = it.data, k = K[D.k], n = p => k.names ? k.names(D, p) : letter(p); return `${D.story} ${(D.past || []).map((p, i) => k.wasWords(D, i) + ' ').join('')}Points ${all(D.g.n).map(p => n(p) + (k.tells ? ' (' + k.tells(D, p) + ')' : '')).join(', ')}. Lines: ${W.words(D.g, n)}.${k.words ? ' ' + k.words(D) : ''} ${w.a.length ? 'You tapped ' + W.list(w.a.map(n)) + '.' : 'Nothing is tapped.'}`; },
    looks: it => [{ a: it.answer.slice() }],
    thumb(it, b) { const D = it.data, f = W.fit(D.d, 154, 66, { small: 8, most: 11 }); return `<svg viewBox="0 0 160 72" width="${b.w}" height="${b.h}" aria-hidden="true"><g transform="translate(3 3)">${W.thumb(D.g, f, p => it.answer.includes(p) ? 'var(--mark)' : '')}</g></svg>`; }
  });

  /* ================================================================== the stories ================================================================== */
  const quote = s => `“${cap(s)}”?`, FRESH = 'sequence-networks-on', FIRST = 'sequence-networks-first', deg = (g, p) => W.map(g).near[p].length;
  /** A small thing on its way from one point to another; without motion it is simply there. */
  const flying = (f, from, to, html, s, cls) => `<div class="net-go sequence-networks-fly${cls ? ' ' + cls : ''}" style="left:${f1(f.x[to] - s / 2)}px;top:${f1(f.y[to] - s / 2)}px;width:${s}px;height:${s}px;--dx:${f1(f.x[from] - f.x[to])}px;--dy:${f1(f.y[from] - f.y[to])}px">${html}</div>`;

  const FACE = '<svg viewBox="-10 -10 20 20" aria-hidden="true"><circle class="sequence-networks-eye" cx="-3.400" cy="-1.200" r="1.500"/><circle class="sequence-networks-eye" cx="3.400" cy="-1.200" r="1.500"/><path class="sequence-networks-mouth" d="M-3.600 3.200Q0 6 3.600 3.200"/></svg>', HAT = '<svg viewBox="-20 -26 40 26" aria-hidden="true"><path class="sequence-networks-brim" d="M-18-5H18V-0.500H-18Z"/><path class="sequence-networks-top" d="M-10-5V-21C-10-25 10-25 10-21V-5Z"/><path class="sequence-networks-band" d="M-10-9.500H10"/></svg>';
  /* ---------- a secret goes round. D.t: the day on which a point heard it (0: not yet), D.now: today, D.ask: the day that is asked for, D.rule: { wavy: days a wavy line takes (0 never), square: what a square point adds (-1: it keeps it) } ---------- */
  const DOT = '<svg viewBox="0 0 12 12" aria-hidden="true"><circle cx="6" cy="6" r="5"/></svg>';
  const drawn = (D, p, q) => { const A = W.anchors(D.d.s), a = A[D.d.at[p]], b = A[D.d.at[q]]; return Math.hypot(a[0] - b[0], a[1] - b[1]); };
  /** Who hears it on day d if everybody keeps to these habits, and from whom: [[point, teller], …]. */
  function told(D, r, t, d) {
    const g = D.g, M = W.map(g), o = []; for (let p = 0; p < g.n; p++) {
      if (t[p] && t[p] < d) continue; let by = -1; const ask = r.near ? all(g.n).filter(q => q !== p && drawn(D, p, q) <= r.near) : M.near[p];
      for (const q of ask) { if (!t[q] || t[q] >= d) continue; let w = 1; if (!r.near) { const k = M.kind(q, p); if (k === 3) w = r.wavy === undefined ? 1 : r.wavy; if (r.long && drawn(D, p, q) > r.long) w = r.slow || 2; if (r.short && drawn(D, p, q) > r.short) w = 0; if (!w) continue; if (g.look && g.look[q] && r.square) { if (r.square < 0) continue; w += r.square; } if (r.deaf && g.look && g.look[p]) { if (r.deaf < 0) continue; w += r.deaf; } if (r.hub && deg(g, q) === r.hub) continue; if (r.end && deg(g, q) === 1) continue; if (r.first && t[q] > 1) continue; } if (t[q] + w <= d) { by = q; break; } }
      if (by >= 0) o.push([p, by]);
    } if (r.twice) { const t2 = t.slice(); for (const [p] of o) if (!t2[p]) t2[p] = d - 1; const more = told(D, Object.assign({}, r, { twice: false }), t2, d).filter(([p]) => !o.some(x => x[0] === p)); return o.concat(more); } return o;
  }
  /** Follows habits over the days that are shown: where they break, and what they give for the day that is asked for. */
  function follow(D, r) {
    let stop = null; for (let d = 2; d <= D.now && !stop; d++) { const t = D.t.map(x => x < d ? x : 0), says = told(D, r, t, d), late = all(D.g.n).filter(p => D.t[p] === d && !says.some(x => x[0] === p)), early = says.filter(([p]) => D.t[p] !== d); if (early.length) stop = { d, p: early[0][0], early: true, by: early[0][1] }; else if (late.length) stop = { d, p: late[0] }; }
    const t = D.t.slice(); let l = []; for (let d = D.now + 1; d <= D.ask; d++) { l = told(D, r, t, d).map(x => x[0]); if (d < D.ask) l.forEach(p => { t[p] = d; }); } return { stop, says: l.length ? sorted(l) : null };
  }
  /** All lengths between two points. A reading by length only counts where one sees the next one is longer. */
  const dists = D => uniq(all(D.g.n).flatMap(p => all(D.g.n).filter(q => q > p).map(q => Math.round(drawn(D, p, q) * 100) / 100))).sort((x, y) => x - y);
  K.spread = {
    readings(D) {
      const L = [], add = (id, w, say, r) => L.push(Object.assign({ id, w, say, r }, follow(D, r))), g = D.g, wavy = g.e.some(e => e[2] === 3), square = !!g.look, R = D.rule; add('rule', 1, 'the rule', R);
      add('all', 1, square && wavy ? 'everybody tells everybody' : square ? 'everybody passes it on' : wavy ? 'every line takes one day' : 'along every line', {});
      if (wavy) for (const w of [2, 3, 0]) for (const s of square ? [0, -1, 1] : [0]) if (w !== R.wavy || s !== (R.square || 0)) add(`w${w}s${s}`, 2 + (s ? 1 : 0), s ? w === 2 && !R.square ? 'the square ones are different' : 'waves and squares differ' : w === 0 ? 'nothing goes along the waves' : `the waves take ${NUM[w]} days`, { wavy: w, square: s });
      if (square) for (const s of [-1, 1]) if (s !== R.square || R.wavy) add('s' + s, 2, s < 0 ? 'the square ones keep it' : 'the square ones wait a day', { square: s });
      if (R.square < 0) for (const s of [2, 3]) L.push(Object.assign({ id: 'late' + s, w: 3, heavy: true, say: `square ones wait ${NUM[s]} days`, r: Object.assign({}, R, { square: s }) }, follow(D, Object.assign({}, R, { square: s }))));      // silence for days can always end tomorrow: it fits, and it is not the simplest
      if (square) for (const s of [-1, 1]) for (const v of wavy ? [1, R.wavy || 1] : [1]) add('deaf', 2, s < 0 ? 'nobody tells the square ones' : 'square ones hear it later', { deaf: s, wavy: v });
      const far = dists(D).filter((x, i, l) => x > 1.2 && (i === l.length - 1 || l[i + 1] - x > 0.1)); for (const x of far) if (x < 2.6) add('near', 2, 'only to whoever is near', Object.assign({ near: x + 0.01 }));
      for (const x of far) { add('short', 2, 'only along short lines', Object.assign({}, R, { short: x + 0.01 })); add('long', 3, 'long lines take longer', { long: x + 0.01 }); }
      for (const k of uniq(all(g.n).map(p => deg(g, p)))) add('hub', 3, k === 1 ? 'the last ones keep it' : `whoever has ${NUM[k]} lines keeps it`, { hub: k }); add('first', 2, 'only the first one tells', { first: true }); add('twice', 2, 'it runs two lines a day', Object.assign({}, R, { twice: true }));
      if (D.ask > D.now + 1) { const l = told(D, R, D.t, D.now + 1).map(x => x[0]); L.push({ id: 'soon', w: 1, say: '', r: R, says: sorted(l), stop: { d: D.now + 1, p: l[0], soon: true } }); } return L;
    },
    faces: D => D.t.map((t, p) => ({ t: t || '', c: t === 1 ? FIRST : t ? FRESH : '', sq: D.g.look && D.g.look[p] })),
    mine: (D, i, o) => Object.assign({}, o, { t: D.ask, c: 'mine' }),
    can: (D, w, p) => !D.t[p],
    tells: (D, p) => (D.g.look ? D.g.look[p] ? 'square, ' : 'round, ' : '') + (D.t[p] ? 'heard it on day ' + D.t[p] : 'hasn’t heard it yet'),
    miss(D, q) { const s = q.stop, t = D.t[s.p]; if (s.soon) return `That is day ${s.d}. The question is about day ${D.ask}.`; return `${quote(q.say)} ${!s.early ? `But this one heard it on day ${s.d}.` : t ? `This one heard it on day ${t}, not ${s.d}.` : `On day ${D.now} this one didn’t know it.`}`; },
    film(D, q, f, a) {
      const r = q ? q.r : D.rule, F = this.faces(D), o = [], t = D.t.map(x => x === 1 ? 1 : 0), end = q ? q.stop ? q.stop.d : D.ask : 99, dim = F.map((x, p) => D.t[p] > 1 ? Object.assign({}, x, { c: 'dim' }) : x), ink = {}; o.push({ pts: Object.fromEntries(dim.map((x, p) => [p, a && a.includes(p) && !q ? Object.assign({}, x, { t: '', c: '' }) : a && a.includes(p) ? this.mine(D, 0, x) : x])), go: '' });
      for (let d = 2; d <= end; d++) {
        const real = d <= D.now, got = q && !real && q.stop && q.stop.soon ? told(D, r, t, d) : told(D, r, real ? D.t.map(x => x < d ? x : 0) : t, d), pts = {}, bad = q && q.stop && q.stop.d === d ? q.stop : null; if (!got.length && !bad && (d > D.ask + 2 || !real && ![1, 2].some(x => told(D, r, t, d + x).length))) break; if (!got.length && !bad && d > D.ask) continue;
        const fly = got.map(([p, by]) => flying(f, by, p, DOT, 13)).join(''); got.forEach(([p, by]) => { const k = W.line(D.g, by, p); if (k >= 0) ink[k] = 'ink'; t[p] = d; pts[p] = Object.assign({}, F[p], { t: d, c: (!q && !real ? d === D.ask ? 'ok' : FRESH : FRESH) + ' sequence-networks-pop' }); });
        if (bad) { pts[bad.p] = Object.assign({}, F[bad.p], { t: bad.soon ? d : D.t[bad.p] || d, c: 'bad' }); if (bad.early) ink[W.line(D.g, bad.by, bad.p)] = 'bad'; }
        o.push({ pts, go: fly, line: (I => k => I[k] || '')(Object.assign({}, ink)), bad: bad ? 'p' + bad.p : undefined }); }
      return o;
    }
  };

  /* ---------- a phone chain. Point p is number p + 1 in the order of the calls. D.host: who called whom (null: the first one), D.n: how many are shown, D.g: arrows from the one who calls, D.rule: a reading by name ---------- */
  /** Who calls number k (counted from 0) if hosts[1 … k − 1] is what happened so far. */
  const CALL = {
    two: { w: 1, say: 'two calls each, the oldest first', f: (h, k) => first(h, k, 2) }, three: { w: 1, say: 'three calls each, the oldest first', f: (h, k) => first(h, k, 3) }, one: { w: 1, say: 'the newest one calls', f: (h, k) => k - 1 }, start: { w: 1, say: 'the first one calls everybody', f: () => 0 },
    again: { w: 2, say: 'the same one calls again', f: (h, k) => k > 1 ? h[k - 1] : 0 }, next: { w: 2, say: 'always the next one calls', f: (h, k) => k > 1 ? Math.min(k - 1, h[k - 1] + 1) : 0 }, round: { w: 2, say: 'every round everybody calls once', f: (h, k) => { let n = 1; while (2 * n <= k) n *= 2; return k - n; } },
    stairs: { w: 2, say: 'every round one more calls', f: (h, k) => { let s = 1, n = 1; while (k >= s + n) { s += n; n++; } return k - s; } },
    mix: { w: 3, say: 'one call, then two calls', f: (h, k) => { let p = 0, c = 0; for (let i = 1; i < k; i++) { c++; if (c >= (p % 2 ? 2 : 1)) { p++; c = 0; } } return Math.min(p, k - 1); } }, grow: { w: 3, say: 'everybody calls one more', f: (h, k) => { let p = 0, c = 0; for (let i = 1; i < k; i++) { c++; if (c > p) { p++; c = 0; } } return Math.min(p, k - 1); } }
  };
  function first(h, k, c) { for (let p = 0; p < k; p++) { let n = 0; for (let i = 1; i < k; i++) if (h[i] === p) n++; if (n < c) return p; } return k - 1; }
  const PHONE = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 3 6 2 7.500 5.500 5.800 7C6.500 8.700 7.500 9.700 9 10.300L10.600 8.600 14 10 13 13C8 14.500 1.800 8 3 3Z"/></svg>';
  K.calls = {
    readings(D) { const ids = [D.rule].concat(Object.keys(CALL).filter(k => k !== D.rule)); return ids.map((id, i) => { const c = CALL[id], h = D.host.slice(0, D.n); let stop = null; for (let k = 1; k < D.n && !stop; k++) if (c.f(h, k) !== h[k]) stop = { p: k, was: h[k], by: c.f(h, k) }; for (let k = D.n; k < D.n + D.want; k++) h.push(c.f(h, k)); const says = h.slice(D.n); return { id: i ? id : 'rule', w: c.w, say: c.say, says: says.every(p => p < D.n) ? says : null, stop }; }); },      // somebody who isn't in the drawing yet can't be tapped
    faces: D => all(D.g.n).map(p => ({ t: p + 1 })), names: (D, p) => 'number ' + (p + 1),
    mine: (D, i, o, w) => Object.assign({}, o, { c: 'mine', b: [w.a.map((p, j) => p === w.a[i] ? D.n + 1 + j : 0).filter(Boolean).join(' '), ''] }),
    miss: (D, q) => `${quote(q.say)} Number ${q.stop.p + 1} was called by ${q.stop.was + 1}, not ${q.stop.by + 1}.`,
    words: D => `The lines go from the one who calls.`,
    film(D, q, f, a) {
      const F = this.faces(D), o = [{ pts: Object.fromEntries(F.map((x, p) => [p, Object.assign({}, x, { c: p ? 'dim' : FRESH })])), go: '' }], ink = {}, last_ = q && q.stop ? q.stop.p : D.n - 1, tap = q ? a : D.host.slice(D.n);
      for (let k = 1; k <= last_; k++) { const by = D.host[k], bad = q && q.stop && k === last_; ink[W.line(D.g, by, k)] = bad ? 'bad' : 'ink'; o.push({ pts: { [k]: Object.assign({}, F[k], { c: bad ? 'bad' : FRESH + ' sequence-networks-pop' }) }, go: bad ? flying(f, q.stop.by, k, PHONE, 18) : flying(f, by, k, PHONE, 18), line: (I => x => I[x] || '')(Object.assign({}, ink)), bad: bad ? 'p' + k : undefined }); }
      if (!q || !q.stop) o.push({ pts: Object.fromEntries(uniq(tap).map(p => [p, Object.assign({}, F[p], { c: q ? 'mine' : 'ok', b: [tap.map((x, j) => x === p ? D.n + 1 + j : 0).filter(Boolean).join(' '), q ? '' : 'ok'] })])), go: '' }); return o;
    }
  };

  /* ---------- a plant that grows. D.past[0]: another plant of the same kind after it grew, new: its new points, D.g: the plant that is asked about, D.rule: a reading by name ---------- */
  const most = g => Math.max(...all(g.n).map(p => deg(g, p))), beside = g => all(g.n).filter(p => deg(g, p) === 1).flatMap(p => W.map(g).near[p]), rim = (g, d) => { const A = W.anchors(d.s), y = all(g.n).map(p => A[d.at[p]]), mid = [0, 1].map(i => TR.sum(y.map(q => q[i])) / g.n), far = y.map(q => Math.hypot(q[0] - mid[0], q[1] - mid[1])), cut = sorted(far)[Math.floor(g.n / 2)]; return all(g.n).filter(p => far[p] >= cut); };
  const GROW = {
    ends: { w: 1, say: 'only at the tips', f: g => W.rules.end.f(g) }, knots: { w: 1, say: 'where three or more lines meet', f: g => all(g.n).filter(p => deg(g, p) > 2) }, twos: { w: 1, say: 'where just two lines meet', f: g => all(g.n).filter(p => deg(g, p) === 2) }, inner: { w: 1, say: 'everywhere but at the tips', f: g => all(g.n).filter(p => deg(g, p) > 1) },
    top: { w: 1, say: 'where the most lines meet', f: g => all(g.n).filter(p => deg(g, p) === most(g)) }, least: { w: 1, say: 'where the fewest lines meet', f: g => { const m = Math.min(...all(g.n).map(p => deg(g, p))); return all(g.n).filter(p => deg(g, p) === m); } }, next: { w: 2, say: 'right behind the tips', f: g => uniq(beside(g)) }, all: { w: 1, say: 'at every point', f: g => all(g.n) }, rim: { w: 2, say: 'at the outside of the drawing', f: (g, d) => rim(g, d) }, three: { w: 2, say: 'where just three lines meet', f: g => all(g.n).filter(p => deg(g, p) === 3) }, few: { w: 2, say: 'where one or three lines end', f: g => all(g.n).filter(p => deg(g, p) % 2) }, ring: { w: 2, say: 'only on the ring', f: g => all(g.n).filter(p => W.rules.parts.f({ n: g.n, e: g.e.filter(e => e[0] !== p && e[1] !== p) }, p).length < deg(g, p)) }
  };
  const LEAF = '<svg viewBox="-12 -24 24 24" aria-hidden="true"><path class="sequence-networks-stem" d="M0 0V-10"/><path class="sequence-networks-leaf" d="M0-8C-11-9-11-19-9-22-1-22 1-14 0-8ZM0-8C10-8 11-15 10-19 3-20 0-14 0-8Z"/></svg>';
  K.grow = {
    /** The plant before it grew: without the new points. */
    old(D) { const p = D.past[0]; return { n: p.g.n - p.new.length, e: p.g.e.filter(e => !p.new.includes(e[0]) && !p.new.includes(e[1])) }; },
    readings(D) { const g = this.old(D), d = D.past[0].d, grew = sorted(D.past[0].g.e.filter(e => D.past[0].new.includes(e[1])).map(e => e[0])), ids = [D.rule].concat(Object.keys(GROW).filter(k => k !== D.rule)); return ids.map((id, i) => { const G = GROW[id], x = sorted(G.f(g, d)), p = all(g.n).find(q => x.includes(q) !== grew.includes(q)), y = sorted(G.f(D.g, D.d)); return { id: i ? id : 'rule', w: G.w, say: G.say, says: y.length ? y : null, stop: p === undefined ? null : { p, grew: grew.includes(p) } }; }); },
    faces: D => all(D.g.n).map(() => ({})), was: D => { const p = D.past[0]; return all(p.g.n).map(q => p.new.includes(q) ? { c: 'sequence-networks-new' } : {}); }, wasLine: (D, i, k) => D.past[0].new.includes(D.past[0].g.e[k][1]) ? 'sequence-networks-shoot' : '',
    mine: (D, i, o) => Object.assign({}, o, { c: 'mine', t: '+' }), stopAt: (D, q) => 'h0_' + q.stop.p,
    miss: (D, q) => `${quote(q.say)} ${q.stop.grew ? 'But here it grew, too.' : 'Here nothing grew.'}`,
    wasWords: (D) => { const p = D.past[0], n = q => 'KLMNOPQRSTUV'[q]; return `Another plant after it grew: points ${all(p.g.n).map(n).join(', ')}; lines ${W.words(p.g, n)}; new: ${p.new.map(n).join(', ')}.`; },
    film(D, q, f, a, L) {
      if (q) { const g = this.old(D), x = GROW[q.id].f(g, D.past[0].d), p = q.stop && q.stop.p, F = this.was(D), h = L.past[0].f, put = (j, o) => ['h0_' + j, face(o, h)]; return [{ more: x.filter(j => j !== p).map(j => put(j, { c: FRESH })), go: '' }].concat(q.stop ? { more: [put(p, { c: 'bad' })], bad: 'h0_' + p } : []); }
      const F = this.faces(D), A = this.was(D), hosts = uniq(D.past[0].g.e.filter(e => D.past[0].new.includes(e[1])).map(e => e[0])), leaf = l => l.map(p => { const x = f.x[p], y = f.y[p], s = f.u * 0.95; let best = -90, room = -1; for (let t = -180; t < 180; t += 15) { const c = Math.cos(t / 57.3), z = Math.sin(t / 57.3), r = Math.min(...W.map(D.g).near[p].map(q => { const v = Math.atan2(f.y[q] - y, f.x[q] - x) * 57.3; return Math.abs((v - t + 540) % 360 - 180); })) + (t === -90 ? 12 : 0) - (x + c * f.u * 1.5 < 4 || x + c * f.u * 1.5 > f.w - 4 || y + z * f.u * 1.5 < 4 ? 200 : 0); if (r > room) { room = r; best = t; } } return `<div class="net-go sequence-networks-grow" style="left:${f1(x - s / 2)}px;top:${f1(y - f.u * 0.4 - s)}px;width:${f1(s)}px;height:${f1(s)}px;transform-origin:50% ${f1(s + f.u * 0.4)}px;rotate:${best + 90}deg">${LEAF}</div>`; }).join('');
      return [{ more: hosts.map(j => ['h0_' + j, face({ c: 'ok' }, L.past[0].f)]), go: '' }, { pts: Object.fromEntries(a.map(p => [p, { c: 'ok' }])), go: '' }, { go: leaf(a), pts: Object.fromEntries(a.map(p => [p, { c: 'ok' }])) }];
    }
  };

  /* ---------- somebody walks from point to point. D.way: the points so far, D.who: what walks, D.want: so many more, D.rule: a reading by name ---------- */
  const count = (h, p) => h.filter(x => x === p).length;
  /** next(g, h) → where it may go from the end of h: a list, one point if the reading says so exactly. */
  const WALK = {
    new: { w: 1, say: 'a new room first, else back', f: (g, h) => { const p = h[h.length - 1], l = W.map(g).out[p].filter(q => !h.includes(q)); if (l.length) return l; const from = h[h.indexOf(p) - 1]; return from === undefined ? [] : [from]; } },
    home: { w: 1, say: 'from a dead end straight home', f: (g, h) => { const p = h[h.length - 1], turned = h.slice(1, -1).some((x, i) => W.map(g).out[x].every(q => h.slice(0, i + 2).includes(q))) || W.map(g).out[p].every(q => h.includes(q)); return turned ? [h[h.indexOf(p) - 1]].filter(x => x !== undefined) : WALK.new.f(g, h); } },
    back: { w: 2, say: 'always the way it came last', f: (g, h) => { const p = h[h.length - 1], l = W.map(g).out[p].filter(q => !h.includes(q)); return l.length ? l : [h[h.length - 2]].filter(x => x !== undefined); } },
    long: { w: 2, say: 'where it hasn’t been for longest', f: (g, h) => { const l = W.map(g).out[h[h.length - 1]], t = l.map(q => h.lastIndexOf(q)), m = Math.min(...t); return l.filter((_, i) => t[i] === m); } },
    seldom: { w: 2, say: 'where it has been least often', f: (g, h) => { const l = W.map(g).out[h[h.length - 1]], t = l.map(q => count(h, q)), m = Math.min(...t); return l.filter((_, i) => t[i] === m); } },
    turn: { w: 1, say: 'every fork sends it the other way', f: (g, h) => { const p = h[h.length - 1], l = W.map(g).out[p]; if (l.length < 2) return l; let i = h.length - 2; while (i >= 0 && h[i] !== p) i--; return i < 0 ? l : l.filter(q => q !== h[i + 1]); } },
    same: { w: 1, say: 'the same way as last time', f: (g, h) => { const p = h[h.length - 1], l = W.map(g).out[p]; if (l.length < 2) return l; let i = h.length - 2; while (i >= 0 && h[i] !== p) i--; return i < 0 ? l : [h[i + 1]]; } },
    abc: { w: 1, say: 'always the first letter', f: (g, h) => [W.map(g).out[h[h.length - 1]][0]] }, zyx: { w: 1, say: 'always the last letter', f: (g, h) => W.map(g).out[h[h.length - 1]].slice(-1) },
    shared: { w: 3, say: 'left and right in turn', f: (g, h) => { let n = 0; for (let i = 0; i + 1 < h.length; i++) if (W.map(g).out[h[i]].length > 1) n++; const l = W.map(g).out[h[h.length - 1]]; if (l.length < 2) return l; const k = h.slice(0, -1).findIndex(x => W.map(g).out[x].length > 1), odd = k < 0 ? 0 : W.map(g).out[h[k]].indexOf(h[k + 1]); return [l[(n + odd) % l.length]]; } },
    twice: { w: 3, say: 'every way twice, then the other', f: (g, h) => { const p = h[h.length - 1], l = W.map(g).out[p]; if (l.length < 2) return l; const was = h.map((x, i) => x === p && i + 1 < h.length ? h[i + 1] : -1).filter(x => x >= 0), n = was.length; if (!n) return l; return n % 2 ? [was[n - 1]] : l.filter(q => q !== was[n - 1]); } },
    first: { w: 3, say: 'one way once, then always the other', f: (g, h) => { const p = h[h.length - 1], l = W.map(g).out[p]; if (l.length < 2) return l; const was = h.map((x, i) => x === p && i + 1 < h.length ? h[i + 1] : -1).filter(x => x >= 0); return !was.length ? l : l.filter(q => q !== was[0]); } }
  };
  /** Along one wall: always the next line round the corner, seen from the one it came by. The order of the lines around a point is the same on every screen. */
  const wall = way => (g, h, D) => { const p = h[h.length - 1], q = h[h.length - 2], l = W.map(g).out[p]; if (q === undefined || l.length < 2) return l; const A = W.anchors(D.d.s), a = z => Math.atan2(A[D.d.at[z]][1] - A[D.d.at[p]][1], A[D.d.at[z]][0] - A[D.d.at[p]][0]), turn = z => ((a(z) - a(q)) * way + 4 * Math.PI) % (2 * Math.PI); return [l.filter(z => z !== q).sort((x, y) => turn(x) - turn(y))[0]]; };
  WALK.wallA = { w: 1, say: 'along one wall all the time', f: wall(1) }; WALK.wallB = { w: 1, say: 'along one wall all the time', f: wall(-1) };
  const walker = (D, f, p, o) => W.mover(f, p, 'me', W.thing(D.who, 34), Object.assign({ s: f.u * 1.22 }, W.perch(D.g, f, p, f.u * 1.22), o));
  K.walk = {
    names: (D, p) => letter(p), tells: (D, p) => D.way.includes(p) ? p === D.way[D.way.length - 1] ? 'it is here' : 'it was here' : 'not seen yet',
    readings(D) { const ids = [D.rule].concat((D.who === 'cat' ? ['new', 'home', 'back', 'long', 'seldom', 'abc', 'zyx', 'wallA', 'wallB'] : ['turn', 'same', 'abc', 'zyx', 'shared', 'twice', 'first', 'seldom', 'long']).filter(k => k !== D.rule)); return ids.map((id, i) => { const R = WALK[id]; let stop = null; for (let k = 1; k < D.way.length && !stop; k++) { const l = R.f(D.g, D.way.slice(0, k), D); if (!l.includes(D.way[k])) stop = { k, p: D.way[k], not: l[0] }; } const h = D.way.slice(); let says = []; for (let k = 0; k < D.want && says; k++) { const l = R.f(D.g, h, D); if (l.length !== 1) says = null; else { h.push(l[0]); says.push(l[0]); } } return { id: i ? id : 'rule', w: R.w, say: R.say, says, stop }; }); },
    faces: D => all(D.g.n).map(p => ({ t: letter(p), c: D.who === 'cat' && D.way.includes(p) ? FRESH : '', sq: D.who === 'cat' })), end: (D, w) => { const l = D.way.concat(w.old ? [] : w.a); return l[l.length - 1]; },
    mine: (D, i, o, w) => Object.assign({}, o, { c: 'mine' }), can(D, w, p) { const e = this.end(D, w); return w.old ? W.map(D.g).out[e].includes(p) : p === e && w.a.length > 0 || (w.a.length < D.want && W.map(D.g).out[e].includes(p)); },
    step: (D, w, p) => w.old ? { a: [p] } : p === K.walk.end(D, w) ? { a: w.a.slice(0, -1) } : { a: w.a.concat(p) },
    go: (D, f, w) => walker(D, f, w.a.length ? w.a[w.a.length - 1] : D.way[D.way.length - 1]),
    strip: (D, w) => cells(D.way.map(p => [letter(p), '']).concat(all(D.want).map(i => [w.a[i] === undefined ? '?' : letter(w.a[i]), w.a[i] === undefined ? 'gap' : w.old ? 'old' : 'mine']))),
    miss: (D, q) => { const s = q.stop, a = D.way[s.k - 1]; return `${quote(q.say)} After ${letter(a)} came ${letter(s.p)}${s.not === undefined ? '' : ', not ' + letter(s.not)}.`; }, stopAt: (D, q) => 'p' + q.stop.p,
    words: D => `The way so far: ${D.way.map(letter).join(', ')}.`,
    film(D, q, f, a) {
      const F = all(D.g.n).map(p => ({ t: letter(p), sq: D.who === 'cat' })), h = D.way.concat(q && q.stop ? [] : a), end = q && q.stop ? q.stop.k : h.length - 1, seen = new Set(), o = [], strip = (k, bad) => cells(h.concat(q && q.stop ? a : []).map((p, i) => [letter(p), i >= D.way.length ? q ? 'mine' : i <= k ? 'ok' : 'gap' : i === bad ? 'bad' : i <= k ? 'now' : '']));
      for (let k = 0; k <= end; k++) { const p = h[k], bad = q && q.stop && k === end, ink = k ? W.line(D.g, h[k - 1], p) : -1, pts = {}; if (!k) F.forEach((x, j) => { pts[j] = D.who === 'cat' ? x : x; }); seen.add(p); pts[p] = Object.assign({}, F[p], { c: bad ? 'bad' : !q && k >= D.way.length ? 'ok' : D.who === 'cat' ? FRESH : '' }); if (!q && k > D.way.length) pts[h[k - 1]] = Object.assign({}, F[h[k - 1]], { c: 'ok' }); if (bad && q.stop.not !== undefined) pts[q.stop.not] = Object.assign({}, F[q.stop.not], { c: 'dim' });
        o.push({ pts, go: walker(D, f, bad && q.stop.not !== undefined ? q.stop.not : p), strip: strip(k, bad ? k : -1), line: x => x === ink ? bad ? 'bad' : 'ink' : '', bad: bad ? 'p' + p : undefined }); } return o;
    }
  };

  /* ---------- a light on arrows. Every point has one way out. D.start, D.steps: how many ---------- */
  const SPARK = '<svg viewBox="-14 -14 28 28" aria-hidden="true"><path class="sequence-networks-rays" d="M0-13V-9M0 13V9M-13 0H-9M13 0H9M-9.200-9.200-6.500-6.500M9.200-9.200 6.500-6.500M-9.200 9.200-6.500 6.500M9.200 9.200 6.500 6.500"/><circle class="sequence-networks-glow" r="6.500"/></svg>', path = (g, p) => W.rules.ring.f(g, p), at = (R, n) => n < R.tail.length ? R.tail[n] : R.ring[(n - R.tail.length) % R.ring.length];
  const light = (f, p, n) => W.mover(f, p, 'light', SPARK + (n === undefined ? '' : `<b class="sequence-networks-b day" style="left:${f1(f.u * 0.72)}px;top:${f1(-f.u * 0.1)}px">${n}</b>`), { s: f.u * 0.98 });
  K.far = {
    names: (D, p) => letter(p), tells: (D, p) => p === D.start ? 'the light starts here' : '',
    readings(D) {
      const R = path(D.g, D.start), t = R.tail.length, c = R.ring.length, l = R.tail.concat(R.ring), N = D.steps, last_ = R.ring[c - 1], L = [{ id: 'rule', w: 1, say: '', says: [at(R, N)], stop: null }], add = (id, x, p, how) => { if (x !== undefined) L.push({ id, w: 1, say: how, says: [x], stop: { p, id } }); };
      add('whole', l[N % (t + c)], last_, `${cap(NUM[t + c])} points, one round`); if (D.g.n > t + c) add('every', l[N % D.g.n], last_, `${cap(NUM[D.g.n])} points, one round`); add('lap', l[N % c], D.start, `${cap(NUM[c])} from the start`); add('ring', R.ring[N % c], D.start, 'the ring from the first second'); add('near', at(R, N - 1), at(R, N - 1), ''); add('near', at(R, N + 1), at(R, N + 1), ''); return L;
    },
    any(D, a) { return { id: 'point', w: 9, says: a, stop: { p: a[0], id: 'point' } }; },
    faces: D => all(D.g.n).map(() => ({})), mine: (D, i, o) => Object.assign({}, o, { c: 'mine' }), go: (D, f) => light(f, D.start),
    miss(D, q) { const R = path(D.g, D.start), s = q.stop, l = R.tail.concat(R.ring); return s.id === 'near' ? 'Close: just one second off.' : s.id === 'whole' || s.id === 'every' ? `“${q.say}”? From here no arrow goes to the start.` : s.id === 'lap' ? `“${q.say}”? The light never comes back to the start.` : s.id === 'ring' ? `First it needs ${many(R.tail.length, 'second')} to get to the ring.` : l.includes(s.p) ? `After ${D.steps} seconds it is somewhere else on its way.` : 'The light never comes here.'; },
    film(D, q, f) {
      const R = path(D.g, D.start), t = R.tail.length, c = R.ring.length, o = [{ pts: Object.fromEntries(all(D.g.n).map(p => [p, q && q.says[0] === p ? { c: 'mine' } : {}])), go: light(f, D.start, 0) }], hop = (n, x) => { const p = at(R, n), k = n ? W.line(D.g, at(R, n - 1), p) : -1; o.push(Object.assign({ go: light(f, p, n), line: i => i === k ? 'ink' : '' }, x)); };
      if (q) { const s = q.stop, l = R.tail.concat(R.ring), z = l.indexOf(s.p); if (/whole|every/.test(s.id)) { for (let n = 1; n < t + c; n++) hop(n); o.push({ pts: { [s.p]: { c: 'bad' } }, line: i => i === W.line(D.g, s.p, R.ring[0]) ? 'bad' : '', bad: 'p' + s.p }); return o; } if (z < 0) return o.concat({ pts: { [s.p]: { c: 'bad' } }, bad: 'p' + s.p }); if (/lap|ring/.test(s.id)) { const rest = at(R, t + c) === at(R, D.steps) ? t + c - 1 : t + c; for (let n = 1; n <= rest; n++) hop(n); return o.concat({ pts: { [s.p]: { c: 'bad' } }, bad: 'p' + s.p }); } for (let n = 1; n <= z; n++) hop(n); return o.concat({ pts: { [s.p]: { c: 'bad' } }, bad: 'p' + s.p }); }      // only as far as the point that was tapped: the light never rests on the answer
      for (let n = 1; n <= Math.min(t + c, D.steps); n++) hop(n); const more = Math.floor((D.steps - t) / c), from = t + more * c; if (D.steps > t + c) { if (more > 1) o.push({ go: light(f, R.ring[0], from), pts: Object.fromEntries(R.ring.map(p => [p, q && q.says[0] === p ? { c: 'mine' } : { c: FRESH }])), line: i => R.ring.some((p, j) => W.line(D.g, p, R.ring[(j + 1) % c]) === i) ? 'ink' : '' }); for (let n = from + 1; n <= D.steps; n++) hop(n); }
      const e = at(R, D.steps); return o.concat(q ? { pts: { [q.stop.p]: { c: 'bad' } }, bad: 'p' + q.stop.p } : { pts: Object.fromEntries(R.ring.map(p => [p, p === e ? { c: 'ok' } : {}]).concat([[e, { c: 'ok' }]])), go: light(f, e, D.steps) });
    }
  };
  const many = (n, x) => `${NUM[n]} ${x}${n === 1 ? '' : 's'}`;

  /* A wrong answer behind the meeting: both go straight to that day, so that nobody sees them meet. */
  /* ---------- a snail and a hare on arrows. D.snail, D.hare: where they start; a day is one point for the snail and two for the hare ---------- */
  const race = D => { const S = path(D.g, D.snail), H = path(D.g, D.hare); let n = 1; while (n < 40 && at(S, n) !== at(H, 2 * n)) n++; return { S, H, n }; }, pair = (D, f, s, h) => { const z = f.u * 1.12, a = W.perch(D.g, f, s, z), b = W.perch(D.g, f, h, z, s === h ? [a] : []); return W.mover(f, s, 'snail', W.thing('snail', 34), { s: z, dx: a.dx, dy: a.dy }) + W.mover(f, h, 'hare', W.thing('hare', 34), { s: z, dx: b.dx, dy: b.dy }); };
  K.race = {
    names: (D, p) => letter(p), tells: (D, p) => [p === D.snail ? 'the snail starts here' : '', p === D.hare ? 'the hare starts here' : ''].filter(Boolean).join(', '),
    readings(D) { const { S, H, n } = race(D), ans = at(S, n), L = [{ id: 'rule', w: 1, say: '', says: [ans], stop: null }], add = (id, p) => { if (p !== ans && p !== undefined) L.push(Object.assign(this.any(D, [p]), { id })); }; add('door', S.ring[0]); add('start', D.snail); add('last', S.ring[S.ring.length - 1]); return L; },
    /** n: the day on which the snail is there for the first time (after the start), 0: never again, -1: never; both: the hare is there, too, but later than the first time */
    any(D, a) { const { S, H } = race(D), p = a[0], l = S.tail.concat(S.ring); let n = l.indexOf(p); if (n === 0) n = S.tail.length ? 0 : S.ring.length; return { id: 'point', w: 5, says: a, stop: { p, n, both: n > 0 && at(H, 2 * n) === p } }; },
    faces: D => all(D.g.n).map(() => ({})), mine: (D, i, o) => Object.assign({}, o, { c: 'mine' }), go: (D, f) => pair(D, f, D.snail, D.hare),
    miss(D, q) { const n = q.stop.n; return n < 0 ? 'The snail never comes here.' : n === 0 ? 'The snail never comes back here.' : q.stop.both ? `Here they meet, too, but only on day ${n}.` : `After ${many(n, 'day')} the snail is here, but not the hare.`; },
    film(D, q, f, a) { const { S, H, n } = race(D), end = q ? Math.max(0, q.stop.n) || (q.stop.n === 0 ? S.tail.length + S.ring.length : 2) : n, o = [{ pts: Object.fromEntries(all(D.g.n).map(p => [p, a.includes(p) && q ? { c: 'mine' } : {}])), go: pair(D, f, D.snail, D.hare) }]; if (q && end >= n) { if (q.stop.n) o.push({ go: pair(D, f, at(S, end), at(H, 2 * end)) }); } else for (let d = 1; d <= end; d++) { o.push({ go: pair(D, f, at(S, d - 1), at(H, 2 * d - 1)) }, { go: pair(D, f, at(S, d), at(H, 2 * d)) }); } o.push(q ? { pts: { [q.stop.p]: { c: 'bad' } }, bad: 'p' + q.stop.p } : { pts: { [a[0]]: { c: 'ok' } } }); return o; }
  };

  /* ---------- a party: every round all friends of friends become friends. The answer is the pair that comes last ---------- */
  const wires = (f, l) => `<svg class="net-s" width="${f.w}" height="${f.h}" viewBox="0 0 ${f.w} ${f.h}" aria-hidden="true">${l.map(([a, b, c]) => `<path class="sequence-networks-wire${c ? ' ' + c : ''}" d="M${f.x[a]} ${f.y[a]}L${f.x[b]} ${f.y[b]}"/>`).join('')}</svg>`, turn = d => Math.ceil(Math.log2(d));
  K.friends = {
    names: (D, p) => letter(p),
    readings(D) { const g = D.g, L = [], F = all(g.n).map(p => W.far(g, p)); let top = 0, ans = null, wide = null, far = -1; for (let a = 0; a < g.n; a++) for (let b = a + 1; b < g.n; b++) { if (F[a][b] > top) { top = F[a][b]; ans = [a, b]; } const z = drawn(D, a, b); if (z > far) { far = z; wide = [a, b]; } } L.push({ id: 'rule', w: 1, says: ans, stop: null }); if (!same(wide, ans)) L.push(Object.assign(this.any(D, wide), { id: 'wide' })); return L; },
    any(D, a) { const d = W.far(D.g, a[0])[a[1]]; return { id: 'pair', w: 2, says: a, stop: { p: a[0], q: a[1], n: turn(d) } }; },
    faces: D => all(D.g.n).map(() => ({ t: FACE })), mine: (D, i, o) => Object.assign({}, o, { c: 'mine' }),
    miss: (D, q) => q.stop.n === 0 ? 'These two are friends already.' : `They are friends after ${many(q.stop.n, 'round')}. Two others still aren’t.`,
    film(D, q, f, a) {
      const g = D.g, F = all(g.n).map(p => W.far(g, p)), end = q ? q.stop.n : turn(F[a[0]][a[1]]), base = W.lines(g, f), o = [{ pts: Object.fromEntries(a.map(p => [p, { t: FACE, c: 'mine' }])), more: [['L', base]] }];
      for (let n = 1; n <= end; n++) { const l = []; for (let x = 0; x < g.n; x++) for (let y = x + 1; y < g.n; y++) if (F[x][y] > 1 && turn(F[x][y]) <= n) l.push([x, y, x === a[0] && y === a[1] ? q ? 'bad' : 'ok' : turn(F[x][y]) === n ? 'now' : '']); o.push({ more: [['L', wires(f, l) + base]] }); }
      return o.concat(q ? { pts: { [a[0]]: { t: FACE, c: 'bad' }, [a[1]]: { t: FACE, c: 'bad' } }, bad: 'p' + a[0] } : { pts: Object.fromEntries(a.map(p => [p, { t: FACE, c: 'ok' }])) });
    }
  };

  /* ---------- one phone call a day, in ABC order. D.start; D.now: the days that are shown ---------- */
  /** On which day everybody hears it, and from whom. In a network without a ring nobody is called twice. */
  const calls = D => { const t = Array(D.g.n).fill(0), by = Array(D.g.n).fill(-1); t[D.start] = 1; for (let d = 2; d < 30 && t.includes(0); d++) all(D.g.n).filter(p => t[p] && t[p] < d).forEach(p => { const q = W.map(D.g).near[p].find(x => !t[x]); if (q !== undefined) { t[q] = d; by[q] = p; } }); return { t, by }; };
  K.abc = {
    names: (D, p) => letter(p), tells: (D, p) => { const t = calls(D).t[p]; return t <= D.now ? 'heard it on day ' + t : 'hasn’t heard it yet'; },
    readings(D) { const { t } = calls(D), top = Math.max(...t), F = W.far(D.g, D.start), m = Math.max(...F), L = [{ id: 'rule', w: 1, says: [t.indexOf(top)], stop: null }]; all(D.g.n).filter(p => F[p] === m && t[p] !== top).forEach(p => L.push(Object.assign(this.any(D, [p]), { id: 'far' }))); return L; },
    any(D, a) { return { id: 'point', w: 3, says: a, stop: { p: a[0], t: calls(D).t[a[0]] } }; },
    faces: D => calls(D).t.map((t, p) => ({ t: letter(p), c: t === 1 ? FIRST : t <= D.now ? FRESH : '', b: t <= D.now ? [t, 'day'] : null })), mine: (D, i, o) => Object.assign({}, o, { c: 'mine' }), can: (D, w, p) => calls(D).t[p] > D.now,
    miss: (D, q) => `${letter(q.stop.p)} hears it on day ${q.stop.t}. Somebody hears it later.`,
    film(D, q, f, a) { const { t, by } = calls(D), top = Math.max(...t), end = q ? q.stop.t : top, o = [{ pts: Object.fromEntries(t.map((d, p) => [p, { t: letter(p), c: d === 1 ? FIRST : q && a.includes(p) ? 'mine' : '', b: d === 1 ? [1, 'day'] : null }])), go: '' }], ink = {}, on = new Set(); if (q) for (let p = q.stop.p; p >= 0; p = by[p]) on.add(p); for (let d = 2; d <= end; d++) { const l = all(D.g.n).filter(p => t[p] === d && (!q || on.has(p))); if (!l.length) continue; l.forEach(p => { ink[W.line(D.g, by[p], p)] = 'ink'; }); o.push({ pts: Object.fromEntries(l.map(p => [p, { t: letter(p), c: q && p === q.stop.p ? 'bad' : !q && d === top ? 'ok' : FRESH, b: [d, 'day'] }])), go: l.map(p => flying(f, by[p], p, PHONE, 18)).join(''), line: (I => k => I[k] || '')(Object.assign({}, ink)), bad: q && d === end ? 'p' + q.stop.p : undefined }); } return o; }
  };

  /* ---------- two rumours. D.from: where they start; D.now: the days that are shown ---------- */
  /** c: 0 nothing heard, 1 and 2 the two rumours, 3 both on one day; t: the day; by: who told it. */
  const rumours = D => { const g = D.g, c = Array(g.n).fill(0), t = Array(g.n).fill(0), by = Array(g.n).fill(null); D.from.forEach((p, i) => { c[p] = i + 1; t[p] = 1; }); for (let d = 2; d < 20; d++) { const new_ = []; for (let p = 0; p < g.n; p++) if (!c[p]) { const l = [1, 2].map(k => W.map(g).near[p].filter(q => c[q] === k && t[q] < d)); if (l[0].length && l[1].length) new_.push([p, 3, [l[0][0], l[1][0]]]); else if (l[0].length || l[1].length) new_.push([p, l[0].length ? 1 : 2, [l[0].concat(l[1])[0]]]); } if (!new_.length) break; new_.forEach(([p, k, b]) => { c[p] = k; t[p] = d; by[p] = b; }); } return { c, t, by }; };
  const TINT = ['', 'sequence-networks-r1', 'sequence-networks-r2', 'sequence-networks-r3'], SAID = ['', '!', '?', '×'], RED = '<svg viewBox="0 0 12 12" aria-hidden="true"><circle class="sequence-networks-d1" cx="6" cy="6" r="5"/></svg>', BLUE = RED.replace('d1', 'd2');
  K.two = {
    names: (D, p) => letter(p), tells: (D, p) => { const { c, t } = rumours(D); return t[p] && t[p] <= D.now ? c[p] === 3 ? 'heard both' : `believes rumour ${c[p]}` : 'has heard nothing yet'; },
    readings(D) {
      const { c } = rumours(D), n = D.g.n, F = D.from.map(p => W.far(D.g, p)), L = [{ id: 'rule', w: 1, says: all(n).filter(p => c[p] === 3 || !c[p]), stop: null }], t = rumours(D).t, add = (id, x) => { const l = x.filter(p => !t[p] || t[p] > D.now), q = l.length && this.any(D, l, L[0].says); if (q) L.push(Object.assign(q, { id })); };
      add('half', all(n).filter(p => F[0][p] === F[1][p])); add('drawn', (l => { const m = Math.min(...l.map(x => x[1])); return l.filter(x => x[1] < m + 0.35).map(x => x[0]); })(all(n).filter(p => !D.from.includes(p)).map(p => [p, Math.abs(drawn(D, p, D.from[0]) - drawn(D, p, D.from[1]))]))); add('touch', all(n).filter(p => { const l = W.map(D.g).near[p].map(q => c[q]); return l.includes(1) && l.includes(2); })); return L;
    },
    any(D, a, right) { const { c, t } = rumours(D), p = a.filter(x => c[x] === 1 || c[x] === 2).sort((x, y) => t[x] - t[y])[0]; if (p !== undefined) return { id: 'one', w: 4, says: a, stop: { p, t: t[p], c: c[p] } }; const q = right.filter(x => !a.includes(x)).sort((x, y) => (t[x] || 99) - (t[y] || 99))[0]; return q === undefined ? null : { id: 'gap', w: 4, says: a, stop: { p: q, t: t[q] || 0, gap: true } }; },
    faces: D => { const { c, t } = rumours(D); return c.map((k, p) => t[p] && t[p] <= D.now ? { t: SAID[k], c: TINT[k] } : {}); }, mine: (D, i, o) => Object.assign({}, o, { c: 'mine', t: '×' }), can: (D, w, p) => { const t = rumours(D).t[p]; return !t || t > D.now; },
    miss: (D, q) => q.stop.gap ? q.stop.t ? `On day ${q.stop.t} this one hears both, too.` : 'This one never hears a word, so it believes none, too.' : `On day ${q.stop.t} this one hears only one of them, and believes it.`,
    film(D, q, f, a) { const { c, t, by } = rumours(D), end = q ? q.stop.t || 1 : Math.max(...t), on = new Set(), back = p => { on.add(p); (by[p] || []).forEach(back); }; if (q) back(q.stop.p); const o = [{ pts: Object.fromEntries(c.map((k, p) => [p, t[p] === 1 ? { t: SAID[k], c: TINT[k] } : q && a.includes(p) ? { t: '×', c: 'mine' } : {}])), go: '' }], ink = {}; for (let d = 2; d <= end; d++) { const l = all(D.g.n).filter(p => t[p] === d && (!q || on.has(p))); l.forEach(p => by[p].forEach(b => { ink[W.line(D.g, b, p)] = 'ink'; })); o.push({ pts: Object.fromEntries(l.map(p => [p, { t: SAID[c[p]], c: q && p === q.stop.p ? 'bad' : c[p] === 3 ? q ? TINT[3] : 'ok' : TINT[c[p]] }])), go: l.map(p => by[p].map(b => flying(f, b, p, c[b] === 1 ? RED : BLUE, 14)).join('')).join(''), line: (I => k => I[k] || '')(Object.assign({}, ink)), bad: q && d === q.stop.t ? 'p' + q.stop.p : undefined }); } if (q && !q.stop.t) o.push({ pts: { [q.stop.p]: { c: 'bad' } }, bad: 'p' + q.stop.p }); if (!q) o.push({ pts: Object.fromEntries(a.filter(p => !c[p]).map(p => [p, { t: '×', c: 'ok' }])), go: '' }); return o; }
  };

  /* ---------- phone calls in a certain order: line k of D.g is call number k + 1, and both tell everything they know. D.who: the one with the hat; D.back: false: who knows its secret in the end, true: whose secrets it knows ---------- */
  /** In which call a point gets it (0: the one with the hat, -1: never), and from whom. Backwards: in which call the last chance was to pass it on. */
  const gossip = D => { const E = D.g.e.map((e, i) => [e[0], e[1], i + 1]), at = Array(D.g.n).fill(-1), by = Array(D.g.n).fill(-1); at[D.who] = 0; for (const [a, b, k] of D.back ? E.reverse() : E) { if (at[a] >= 0 && at[b] < 0) { at[b] = k; by[b] = a; } else if (at[b] >= 0 && at[a] < 0) { at[a] = k; by[a] = b; } } return { at, by }; };
  const callsOf = (D, p) => D.g.e.map((e, i) => e[0] === p || e[1] === p ? i + 1 : 0).filter(Boolean);
  K.gossip = {
    names: (D, p) => letter(p), tells: (D, p) => p === D.who ? 'with the hat' : '',
    readings(D) { const { at } = gossip(D), n = D.g.n, L = [{ id: 'rule', w: 1, says: all(n).filter(p => at[p] > 0), stop: null }], add = (id, l) => { const q = l.length && !same(l, L[0].says) && this.any(D, l, L[0].says); if (q) L.push(Object.assign(q, { id })); }, other = at.map((_, p) => p); add('all', other.filter(p => p !== D.who)); add('near', W.map(D.g).near[D.who].slice()); const t = gossip(Object.assign({}, D, { back: !D.back })).at; add('turned', other.filter(p => t[p] > 0)); return L; },
    any(D, a, right) { const { at } = gossip(D), p = a.find(x => at[x] < 0); if (p !== undefined) { const c = callsOf(D, p); return { id: 'one', w: 4, says: a, stop: { p, k: D.back ? c[0] : c[c.length - 1] } }; } const q = right.filter(x => !a.includes(x)).sort((x, y) => D.back ? at[y] - at[x] : at[x] - at[y])[0]; return q === undefined ? null : { id: 'gap', w: 4, says: a, stop: { p: q, k: at[q], gap: true } }; },
    faces: D => all(D.g.n).map(p => ({ t: FACE, hat: p === D.who, c: p === D.who ? FIRST : '' })), mine: (D, i, o) => Object.assign({}, o, { c: 'mine' }), can: (D, w, p) => p !== D.who, go: (D, f) => W.tags(D.g, f, k => k + 1),
    miss(D, q) { const s = q.stop; return s.gap ? D.back ? `This one’s secret gets on its way in call ${s.k}.` : `This one hears it, too, in call ${s.k}.` : D.back ? `Its first call was number ${s.k}, and from there it never got through.` : `Its last call was number ${s.k}, and the other one didn’t know it yet.`; },
    words: D => `The calls in order: ${D.g.e.map(e => letter(e[0]) + ' with ' + letter(e[1])).join(', ')}.`,
    film(D, q, f, a) {
      const { at, by } = gossip(D), m = D.g.e.length, o = [], F = this.faces(D), seen = {}, tags = (k, x) => W.tags(D.g, f, i => i + 1, i => i === k ? x || 'on' : ''), ink = {}; o.push({ pts: Object.fromEntries(F.map((x, p) => [p, q && a.includes(p) ? Object.assign({}, x, { c: 'mine' }) : x])), go: tags(-1) });
      const run = D.back ? all(m).reverse() : all(m), stop = q ? q.stop.k - 1 : -1; for (const k of run) { const [x, y] = D.g.e[k], got = [x, y].find(p => at[p] === k + 1), pts = {}; if (got !== undefined) { pts[got] = Object.assign({}, F[got], { c: q && got === q.stop.p ? 'bad' : q ? FRESH : 'ok' }); ink[k] = 'ink'; } const bad = q && k === stop; if (bad) pts[q.stop.p] = Object.assign({}, F[q.stop.p], { c: 'bad' }); o.push({ pts, go: tags(k, bad ? 'bad' : ''), line: (I => i => I[i] || (i === k ? bad ? 'bad' : 'on' : ''))(Object.assign({}, ink)), bad: bad ? 'p' + q.stop.p : undefined }); if (bad) break; }
      return o;
    }
  };

  /* ---------- two colours in turn. D.start: the first house; D.now: the days that are shown ---------- */
  const COLOUR = ['orange', 'blue'], HOUSE = ['sequence-networks-r2', 'sequence-networks-r1'], paint = p => D => W.far(D.g, D.start)[p], house = (d, x) => Object.assign({ t: d < 0 ? '' : 'OB'[d % 2], c: d < 0 ? '' : HOUSE[d % 2], sq: true }, x);
  K.paint = {
    names: (D, p) => 'house ' + letter(p), tells: (D, p) => { const d = paint(p)(D); return d < D.now ? COLOUR[d % 2] : 'not painted yet'; },
    readings(D) { const F = W.far(D.g, D.start), clash = D.g.e.find(([a, b]) => F[a] === F[b]), L = [{ id: 'rule', w: 1, says: sorted(clash.slice(0, 2)), stop: null }], add = (id, l) => { if (l && !same(sorted(l), L[0].says)) L.push(Object.assign(this.any(D, sorted(l)), { id })); }, by = f => D.g.e.filter(e => e !== clash).map(e => [e[0], e[1], f(e[0]) + f(e[1])]).sort((x, y) => y[2] - x[2])[0].slice(0, 2); add('last', by(p => F[p])); add('knot', by(p => deg(D.g, p))); return L; },
    any(D, a) { const F = W.far(D.g, D.start), j = W.line(D.g, a[0], a[1]) >= 0; return { id: 'pair', w: 3, says: a, stop: { p: a[0], q: a[1], joined: j, a: F[a[0]] % 2, b: F[a[1]] % 2 } }; },
    faces: D => W.far(D.g, D.start).map(d => house(d < D.now ? d : -1)), mine: (D, i, o) => Object.assign({}, o, { c: 'mine' }),
    miss: (D, q) => !q.stop.joined ? 'These two are not neighbours. No line joins them.' : `One gets ${COLOUR[q.stop.a]}, the other ${COLOUR[q.stop.b]}. That is fine.`,
    film(D, q, f, a) { const F = W.far(D.g, D.start), end = Math.max(...F), o = [{ pts: Object.fromEntries(F.map((d, p) => [p, house(d ? -1 : 0, q && a.includes(p) && d ? { c: 'mine' } : {})])), go: '' }], k = W.line(D.g, a[0], a[1]), pair = D.g.e.find(([x, y]) => F[x] === F[y]).slice(0, 2), ways_ = a.map(p => W.way(D.g, D.start, p)), on = new Set(q ? [ways_.flat(), ways_[0].concat(a[1]), ways_[1].concat(a[0]), a].find(l => !pair.every(p => l.includes(p))) || a : all(D.g.n)); for (let d = 1; d <= end; d++) { const l = all(D.g.n).filter(p => F[p] === d && on.has(p)); o.push({ pts: Object.fromEntries(l.map(p => [p, house(d, { c: HOUSE[d % 2] + ' sequence-networks-pop' })])) }); if (!q && d === F[a[0]]) o.push({ line: i => i === k ? 'ok' : '' }); if (q && d >= Math.max(F[a[0]], F[a[1]])) break; } return o.concat(q ? { line: i => i === k ? 'ink' : '', pts: Object.fromEntries(a.map(p => [p, house(F[p], { c: 'bad' })])), bad: 'p' + a[0] } : { line: i => i === k ? 'ok' : '', pts: Object.fromEntries(a.map(p => [p, house(F[p], { c: 'ok' })])) }); }
  };

  /* ---------- hats. D.days: who wore one on the days before (all on the same drawing), D.rule: a reading by name ---------- */
  /** What one may think: own: a hat today, k: neighbours with a hat, n: neighbours → a hat tomorrow. */
  const HATS = {
    most: { w: 1, say: 'what most of the neighbours do', f: (o, k, n) => 2 * k > n || (2 * k === n && o) }, less: { w: 1, say: 'the opposite of most neighbours', f: (o, k, n) => 2 * k < n || (2 * k === n && o) }, one: { w: 1, say: 'if just one neighbour has one', f: (o, k) => k === 1 }, two: { w: 1, say: 'if two or more have one', f: (o, k) => k > 1 },
    any: { w: 1, say: 'if a neighbour has one', f: (o, k) => k > 0 }, none: { w: 1, say: 'if no neighbour has one', f: (o, k) => k === 0 }, every: { w: 1, say: 'if all the neighbours have one', f: (o, k, n) => k === n }, odd: { w: 2, say: 'if one or three have one', f: (o, k) => k % 2 === 1 }, even: { w: 2, say: 'if none or two have one', f: (o, k) => k % 2 === 0 }, just2: { w: 2, say: 'if just two neighbours have one', f: (o, k) => k === 2 }, few: { w: 2, say: 'if no more than one has one', f: (o, k) => k < 2 }, upto2: { w: 2, say: 'if no more than two have one', f: (o, k) => k < 3 }, notall: { w: 2, say: 'if not all the neighbours have one', f: (o, k, n) => k < n }, three: { w: 2, say: 'if three or more have one', f: (o, k) => k > 2 },
    keep: { w: 1, say: 'everybody stays the same', f: o => o }, swap: { w: 1, say: 'everybody changes', f: o => !o }, plus: { w: 2, say: 'once a hat, always a hat', f: (o, k) => o || k > 0 }, plus2: { w: 3, say: 'keeps it, or two neighbours have one', f: (o, k) => o || k > 1 }, tie: { w: 2, say: 'if at least half have one', f: (o, k, n) => 2 * k >= n }, more: { w: 2, say: 'if more than half have one', f: (o, k, n) => 2 * k > n }, under: { w: 2, say: 'if less than half have one', f: (o, k, n) => 2 * k < n }, half: { w: 2, say: 'if not more than half have one', f: (o, k, n) => 2 * k <= n },
    flip1: { w: 3, say: 'changes if one neighbour has one', f: (o, k) => k === 1 ? !o : o }, flipm: { w: 3, say: 'changes if most neighbours have one', f: (o, k, n) => 2 * k > n ? !o : o }, flipa: { w: 3, say: 'changes if any neighbour has one', f: (o, k) => k ? !o : o }, flip2: { w: 3, say: 'changes if two neighbours have one', f: (o, k) => k > 1 ? !o : o }, self1: { w: 3, say: 'just one, counting itself', f: (o, k) => k + (o ? 1 : 0) === 1 }, self2: { w: 3, say: 'two or more, counting itself', f: (o, k) => k + (o ? 1 : 0) > 1 }, selfm: { w: 3, say: 'most, counting itself', f: (o, k, n) => 2 * (k + (o ? 1 : 0)) > n + 1 }, sole: { w: 3, say: 'no hat yet, and one neighbour has one', f: (o, k) => !o && k === 1 }, fresh: { w: 3, say: 'no hat yet, and a neighbour has one', f: (o, k) => !o && k > 0 }
  };
  const wear = (g, look, id) => look.map((o, p) => { const l = W.map(g).near[p]; return HATS[id].f(!!o, l.filter(q => look[q]).length, l.length) ? 1 : 0; });
  const hat = f => `<span class="sequence-networks-hat" style="left:${f1(f.t / 2 - f.u * 0.58)}px;top:${f1(f.t / 2 - f.u * 0.98)}px;width:${f1(f.u * 1.16)}px;height:${f1(f.u * 0.76)}px">${HAT}</span>`;
  K.hats = {
    readings(D) { const ids = [D.rule].concat(Object.keys(HATS).filter(k => k !== D.rule)), y = D.days; return ids.map((id, i) => { let stop = null; for (let d = 1; d < y.length && !stop; d++) { const x = wear(D.g, y[d - 1], id), p = x.findIndex((v, j) => v !== y[d][j]); if (p >= 0) stop = { d, p, had: y[d][p], k: W.map(D.g).near[p].filter(q => y[d - 1][q]).length, n: deg(D.g, p) }; } const l = wear(D.g, y[y.length - 1], id).map((v, p) => v ? p : -1).filter(p => p >= 0); return { id: i ? id : 'rule', w: HATS[id].w, say: HATS[id].say, says: l.length ? l : null, stop, r: id }; }); },
    names: (D, p) => letter(p), faces: D => all(D.g.n).map(() => ({ t: FACE })), was: (D, i) => D.days[i].map(v => ({ t: FACE, hat: v })), mine: (D, i, o) => Object.assign({}, o, { hat: 1, c: 'sequence-networks-pick' }), stopAt: (D, q) => `h${q.stop.d}_${q.stop.p}`,
    miss: (D, q) => { const s = q.stop, own = D.days[s.d - 1][s.p]; return `${quote(q.say)} ${q.r === 'keep' || q.r === 'swap' ? `This one ${own === s.had ? 'didn’t change' : 'did change'}.` : q.r === 'plus' && own ? 'This one took it off.' : `Here ${s.k ? NUM[s.k] : 'none'} of ${NUM[s.n]} did: ${s.had ? 'a' : 'no'} hat.`}`; },
    wasWords: (D, i) => `Day ${i + 1}, with a hat: ${W.list(D.days[i].map((v, p) => v ? letter(p) : '').filter(Boolean)) || 'nobody'}.`,
    film(D, q, f, a, L) {
      const o = []; for (let d = 1; d < D.days.length; d++) { const h = L.past[d].f, x = q ? wear(D.g, D.days[d - 1], q.r) : D.days[d], s = q && q.stop && q.stop.d === d ? q.stop : null; o.push({ more: x.map((v, p) => [`h${d}_${p}`, face({ t: FACE, hat: s && p === s.p ? s.had : v, c: s && p === s.p ? 'bad' : v ? FRESH : '' }, h)]) }); if (s) { const l = W.map(D.g).near[s.p], b = L.past[d - 1].f; o.push({ more: [['M' + (d - 1), W.lines(D.g, b, (k, u, v) => u === s.p || v === s.p ? 'on' : '')]].concat(l.map(p => [`h${d - 1}_${p}`, face({ t: FACE, hat: D.days[d - 1][p], c: D.days[d - 1][p] ? 'sequence-networks-pick' : '' }, b)])), bad: `h${d}_${s.p}` }); return o; } }
      const y = q ? wear(D.g, D.days[D.days.length - 1], q.r) : all(D.g.n).map(p => +a.includes(p)); return o.concat({ pts: Object.fromEntries(y.map((v, p) => [p, { t: FACE, hat: v, c: v ? 'ok' : '' }])) });
    }
  };

  Object.assign(P, { told, follow, drawn, quote, flying, deg, FRESH, FIRST, DOT, CALL, GROW, WALK, HATS, wear, path, at, race, calls, rumours, gossip });
})();
