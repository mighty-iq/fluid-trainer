/* Draw the after: pairs "before -> after" and a new before. The player draws, cell by cell, what stands in a marked frame of the new after.
   item.data  { ex: [{ a, z, geo }], new: { a, z, geo }, f: [x, y, w, h], back, veil, fog, rule: [family, settings], door, inks, why, win }
              a: the picture before, z: after, as text ("b.~/…", signs in SIGNS) · geo: what belongs to the place and never changes: { lines: [[x1, y1, x2, y2]], … }
              f: the frame · back: it lies in the before, the after is given · veil: the new after shows only that something stands there, not what · fog: the cells beside the frame are covered until the end, or they would tell which way it goes and nobody had to read the pairs · door: the rival behind the wrong door of a law
   answer     the rows of the frame as text: "b.o/~~~/..."      work  { cells: the same, ink: the sign the next tap draws }
   P.rules    families of rules { needs, all() → [settings], of(settings) → [{ if, run(state) → [state, …] }], as?(other settings, own settings) → words }. The first of a family is the rule, the others are what else one may read
              in the pictures; `if` goes on after the word If and says all that sets it apart from the other rules of the family (mute: it has no such words; it only counts when a puzzle is checked). A state is one of world Grids, with more signs. The ideas (data/ideas/transform.js) fill it
   P.build    makes a puzzle out of pictures: works out the afters, throws the puzzle away if another reading fits and says something else, and chooses the frame */
(function () {
  'use strict';
  const TR = globalThis.TR, W = TR.worlds.grids, esc = TR.esc, U = 20, PAD = 2;

  /* ---------- signs: how they look, how they are called, how a sentence says that one stands in a cell ---------- */
  const SIGNS = {
    b: ['blue', 'be blue'], o: ['orange', 'be orange'], g: ['green', 'be green'], p: ['purple', 'be purple'], x: ['grey', 'be grey'], y: ['flag', 'have the flag'], l: ['leaf', 'have a leaf'],
    t: ['tree', 'have a tree'], h: ['fire', 'be on fire'], a: ['ash', 'be ash'], v: ['seed', 'have a seed'], i: ['plant', 'have a plant'], f: ['flower', 'have a flower'], s: ['snow', 'have snow'], z: ['ice', 'be ice'], '~': ['water', 'be water'], w: ['wall', 'be a wall'], u: ['something', 'have something'], '?': ['covered', 'be covered'], '.': ['empty', 'be empty']
  };
  const FULL = 'M-10-10h20v20h-20z', LOOK = {
    p: '<rect x="-8.2" y="-8.2" width="16.4" height="16.4" rx="4"/><path class="q" d="M-3.6-3.6h7.2v7.2h-7.200z"/>', x: '<rect x="-8.2" y="-8.2" width="16.4" height="16.4" rx="4"/>',
    w: `<path d="${FULL}"/><path class="q" d="M-10-3.3h20M-10 3.300h20M0-10v6.700M-5-3.300v6.600M5-3.300v6.600M0 3.300V10"/>`, '~': `<path d="${FULL}"/><path class="q" d="M-10-3.500q2.500-3 5 0t5 0 5 0 5 0M-10 4q2.500-3 5 0t5 0 5 0 5 0"/>`,
    s: `<path d="${FULL}"/><path class="q" d="M0-6.500v13M-5.600-3.250 5.600 3.250M-5.600 3.250 5.600-3.250"/>`, u: `<path d="${FULL}"/><path class="q" d="M-10-2-2-10M-10 6 6-10M-6 10 10-6M2 10 10 2"/>`,
    '?': `<path d="${FULL}"/>`, z: '<rect x="-8.600" y="-8.600" width="17.200" height="17.200" rx="2.500"/><path class="q" d="M-5 .5.5-5M-4 5.500 5.500-4"/>',
    t: '<path class="r" d="M-1.500 3h3v5.500h-3z"/><path d="M0-9 3.800-3.500H2L6.500 4h-13L-2-3.500h-1.800z"/>', h: '<path d="M.5-9C1.500-5 7-3 7 3A7 6.200 0 0 1-7 3C-7-.5-4.500-2-3.800-5.500-2.500-4.500-1.800-3.500-1.600-2.500-.2-4 .6-6.200.5-9z"/><path class="q" d="M.3-.5C1.200 1.500 3.200 2.300 3.200 4.800a3.200 3 0 0 1-6.400 0C-3.200 3-1 2.200.3-.5z"/>',
    a: '<path d="M-8 6.500C-6 2-3.200 1.500-2 .2-.5-1.500 1-1.200 2 .8 3 2.500 6 2.500 8 6.500z"/><path class="q" d="M-3.500-3.200q1.500-1.500 0-3M2-4q1.500-1.500 0-3"/>', v: '<path d="M0-5.500C4-2 4.500 1 3.200 3.600A3.700 3.700 0 0 1-3.200 3.600C-4.500 1-4-2 0-5.500z"/><path class="q" d="M-.5 3.500Q-2 2-1.500-.5"/>',
    i: '<path class="q" d="M0 8.500V-2"/><path d="M0 2.500C-1-1.500-4-3-8-2.800-7.500 1-4 3 0 2.500zM0-1.500C.5-5.500 3.500-7.500 7.500-7.500 7.500-3.500 4.500-1 0-1.500z"/>', f: '<path class="r" d="M0 8.800V0M0 6Q3.500 6 4.500 3"/><path d="M0-9a3 3 0 0 1 2.700 4.400 3 3 0 0 1 2 5A3 3 0 0 1 0 1.500a3 3 0 0 1-4.700-1.100 3 3 0 0 1 2-5A3 3 0 0 1 0-9z"/><circle class="q" cy="-3" r="2.100"/>',
    l: '<path d="M-7.500 6.500C-9-2.500-2.500-8 8-7.500 8.500 2.500 3.500 8-4.500 5.500z"/><path class="q" d="M-8 7.500 3.500-3"/>', y: '<path class="r" d="M-5-8.500v17"/><path d="M-4-8.300 8-4-4 .5z"/>'
  };
  const tile = c => c === 'b' || c === 'o' || c === 'g' ? W.tile(c) : `<g class="transform-m transform-${{ '~': 'sea', '?': 'fog' }[c] || c}">${LOOK[c]}</g>`;
  const isGround = c => c === '~' || c === 's' || c === 'w' || c === 'u' || c === '?';      // fills its cell
  const icon = c => c === '.' ? '<svg class="transform-icon" viewBox="-10 -10 20 20" aria-hidden="true"><rect class="transform-none" x="-7.500" y="-7.500" width="15" height="15" rx="3"/></svg>' : `<svg class="transform-icon" viewBox="-10 -10 20 20" aria-hidden="true">${tile(c)}</svg>`;
  const name = c => SIGNS[c][0];

  /* ---------- states and texts ---------- */
  const state = e => Object.assign(W.parse(e.a), { geo: e.geo || null }), after = e => Object.assign(W.parse(e.z), { geo: e.geo || null });
  const next = (s, p) => ({ w: s.w, h: s.h, lamp: null, p, geo: s.geo }), end = (r, s) => { const l = r.run(s); return l[l.length - 1]; }, text = W.text;
  /** The cells of a picture in one list, row by row: the piece, or undefined. */
  const cells = s => { const l = new Array(s.w * s.h); for (const q of s.p) l[q.y * s.w + q.x] = q; return l; };
  /** A new piece. Its key is made of the place, so that it is the same everywhere. */
  const born = (x, y, c, tag) => ({ k: (tag || 'n') + (y * 6 + x), x, y, c });
  const quarter = s => ({ w: s.h, h: s.w, lamp: null, geo: s.geo, p: s.p.map(q => ({ k: q.k, x: s.h - 1 - q.y, y: q.x, c: q.c })) });
  const DOWN = { bottom: 0, right: 1, top: 2, left: 3 };
  /** A rule written for "down", used for any side: the picture is turned until that side is below, and back. */
  const facing = (side, f) => DOWN[side] ? s => { let t = s; for (let i = 0; i < DOWN[side]; i++) t = quarter(t); return f(t).map(u => { for (let i = DOWN[side]; i < 4; i++) u = quarter(u); return u; }); } : f;
  /** A rule written for rows, used for columns as well (the picture is mirrored along its diagonal). */
  const flat = s => ({ w: s.h, h: s.w, lamp: null, geo: s.geo, p: s.p.map(q => ({ k: q.k, x: q.y, y: q.x, c: q.c })) }), along = (axis, f) => axis === 'column' ? s => f(flat(s)).map(flat) : f;
  const cut = (t, f) => t.split('/').slice(f[1], f[1] + f[3]).map(r => r.slice(f[0], f[0] + f[2])).join('/');
  const paste = (t, f, part) => { const rows = t.split('/'), p = part.split('/'); return rows.map((r, y) => y >= f[1] && y < f[1] + f[3] ? r.slice(0, f[0]) + p[y - f[1]] + r.slice(f[0] + f[2]) : r).join('/'); };
  const hollow = t => t.replace(/[^/w]/g, '.');
  const gap = (a, b) => { let n = 0; for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) n++; return n; };
  const veiled = t => t.replace(/[^/.]/g, 'u'), fogged = (t, f) => paste(t.replace(/[^/]/g, '?'), f, cut(t, f));

  /* ---------- pictures ---------- */
  /** o: { id, prev: the state before this step, f: the frame, mark: [x, y], still, box }. Without box the size of a cell is the css variable --g. */
  function draw(s, o) {
    o = o || {};
    const w = s.w * U, h = s.h * U, old = o.prev ? new Map(o.prev.p.map(q => [q.k, q])) : null, now = new Set(s.p.map(q => q.k)), low = [], top = [], id = o.id || 'g';
    const at = q => `translate(${q.x * U + U / 2} ${q.y * U + U / 2})`, add = (c, svg) => (isGround(c) ? low : top).push(svg);
    if (old) for (const q of o.prev.p) if (!now.has(q.k)) add(q.c, `<g transform="${at(q)}"><g class="gr-bye">${tile(q.c)}</g></g>`);
    for (const q of s.p) {
      const was = old && old.get(q.k), cls = !old ? '' : !was ? 'gr-pop' : was.c !== q.c ? 'gr-dyed' : '';
      if (cls === 'gr-dyed') add(was.c, `<g transform="${at(q)}"><g class="gr-was">${tile(was.c)}</g></g>`);
      add(q.c, `<g${o.still ? '' : ` data-k="${id}-${q.k}"`} transform="${at(q)}">${cls ? `<g class="${cls}">${tile(q.c)}</g>` : tile(q.c)}</g>`);
    }
    let grid = ''; for (let x = 1; x < s.w; x++) grid += `M${x * U} 0V${h}`; for (let y = 1; y < s.h; y++) grid += `M0 ${y * U}H${w}`;
    const f = o.f, box = f ? `x="${f[0] * U}" y="${f[1] * U}" width="${f[2] * U}" height="${f[3] * U}"` : '', geo = s.geo || {}, lines = (geo.lines || []).map(l => `M${l[0] * U} ${l[1] * U}L${l[2] * U} ${l[3] * U}`).join('');
    const size = o.box ? (() => { const k = Math.min(o.box.w / (w + 2 * PAD), o.box.h / (h + 2 * PAD)); return `width="${((w + 2 * PAD) * k).toFixed(1)}" height="${((h + 2 * PAD) * k).toFixed(1)}"`; })() : `style="width:calc(var(--g)*${s.w + 2 * PAD / U});height:calc(var(--g)*${s.h + 2 * PAD / U})"`;
    return `<svg class="gr-pic" viewBox="${-PAD} ${-PAD} ${w + 2 * PAD} ${h + 2 * PAD}" ${size} aria-hidden="true"><rect class="gr-sheet" x="-1" y="-1" width="${w + 2}" height="${h + 2}" rx="3"/>${f ? `<rect class="transform-tint" ${box}/>` : ''}${low.join('')}<path class="gr-lines" d="${grid}"/>${top.join('')}${lines ? `<path class="transform-line" d="${lines}"/>` : ''}${f ? `<rect class="transform-frame" ${box} rx="2"/>` : ''}${o.mark ? `<rect class="gr-mark" x="${o.mark[0] * U + 0.5}" y="${o.mark[1] * U + 0.5}" width="${U - 1}" height="${U - 1}" rx="4"/>` : ''}</svg>`;
  }
  const MIDS = { go: ['', W.arrow()], on: [' on', W.arrow()], ok: [' ok', '<svg class="gi" viewBox="0 0 24 24" aria-hidden="true"><path d="m4.500 12.500 5 5L20 6.500"/></svg>'], no: [' no', '<svg class="gi" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 9.500H19M5 15H19M15.500 4 8.500 20.500"/></svg>'] };
  /** A pair: i is the number of the example, or -1 for the new one with the player's cells. o: { now: what stands on the left meanwhile, prev, mid, mark, blank, clear: without fog } */
  const pair = (it, i, part, o) => {
    o = o || {};
    const D = it.data, e = i < 0 ? D.new : D.ex[i], id = i < 0 ? 'n' : 'e' + (i + 1), mine = i < 0, m = MIDS[o.mid || 'go'];
    const fog = t => D.fog && !o.clear ? fogged(t, D.f) : t, left = o.now || state(mine && D.back ? { a: fog(paste(e.a, D.f, part)), geo: e.geo } : e), right = after(mine && !D.back ? { z: fog(paste(D.veil ? veiled(e.z) : e.z, D.f, part)), geo: e.geo } : e);
    return draw(left, { id: id + 'a', prev: o.prev, mark: o.mark, f: mine && D.back ? D.f : null }) + `<span class="gr-mid${m[0]}">${m[1]}</span>` + draw(o.blank ? next(right, []) : right, { id: id + 'z', mark: o.mark, f: mine && !D.back ? D.f : null });
  };
  const MID = 28, GAP = 12;
  /** Sizes of a cell for this box: the examples below each other or in pairs, the new one under them or beside them. */
  function layout(it, box) {
    const size = t => { const l = t.split('/'); return [l[0].length + 0.2, l.length + 0.2]; }, E = it.data.ex.map(e => size(e.a)), [nw, nh] = size(it.data.new.a), ew = Math.max(...E.map(z => z[0])), eh = Math.max(...E.map(z => z[1]));
    let best = null;
    const see = (kind, cols, c, C) => { C = Math.floor(Math.min(C, 1.6 * c, 46) * 4) / 4; if (C < c - 0.01) return; const v = Math.min(c, 32) + 0.6 * C; if (!best || v > best.v + 0.01) best = { v, kind, cols, c, C }; };
    for (let c = 9; c <= 36; c += 0.25) for (let cols = 1; cols <= Math.min(2, E.length); cols++) {
      const rows = Math.ceil(E.length / cols), w = cols * (2 * ew * c + MID) + (cols - 1) * 16, h = rows * eh * c + (rows - 1) * GAP; if (w > box.w || h > box.h) continue;
      see('stack', cols, c, Math.min((box.w - MID) / (2 * nw), (box.h - h - GAP - 2) / nh)); if (cols === 1) see('side', cols, c, Math.min((box.w - w - 24 - MID) / (2 * nw), box.h / nh));
    }
    return best || { kind: 'stack', cols: 1, c: 9, C: 9 };
  }

  /* ---------- the search for other readings ---------- */
  const P = TR.place({
    id: 'transform', name: 'Draw the after', version: 1, ruleFits: true,
    how: 'The same thing happened in every pair. Pick a sign, then tap cells in the frame to draw it; a second tap empties the cell. The cells beside the frame are covered until the end. Sometimes the frame stands in the picture before: then draw what was there.',
    levels: ['One thing happens', 'Something in the way', 'Not all of them', 'Before and behind', 'Follow it to the end', 'All at the same moment'],
    ideas: [], script: {}, controls: () => null, rules: {},

    start(it) { const D = it.data; return { cells: hollow(cut(D.back ? D.new.a : D.new.z, D.f)), ink: D.inks[0] }; },
    plate(it, w, box) {
      const L = layout(it, box), D = it.data;
      return `<div class="transform transform-${L.kind}" style="--c:${L.c}px;--n:${L.C}px"><div class="transform-exs" style="grid-template-columns:repeat(${L.cols},auto)">${D.ex.map((e, i) => `<div class="transform-pair" data-at="e${i + 1}">${pair(it, i)}</div>`).join('')}</div><div class="transform-pair transform-new" data-at="new">${pair(it, -1, w.cells)}</div></div>`;
    },
    tools(it, w, box) {
      const D = it.data, [, , fw, fh] = D.f, rows = w.cells.split('/'), shape = D.veil && cut(D.new.z, D.f).split('/'), n = D.inks.length + 1, cols = n < 4 && box.h < 170 ? Math.min(n, 3) : Math.ceil(n / 2), t = Math.floor(Math.min((box.h - 6 - 3 - 2 * (fh - 1)) / fh, (box.w - 14 - 52 * cols - 3 - 2 * (fw - 1)) / fw, 58));
      const cell = (x, y) => { const c = rows[y][x], say = `Row ${y + 1}, cell ${x + 1}: ${name(c)}`; return c === 'w' || shape && shape[y][x] === '.' ? `<span class="transform-cell shut">${c === 'w' ? icon(c) : ''}</span>` : `<button class="transform-cell${shape ? ' some' : ''}" data-do="c${y * fw + x}" aria-label="${say}">${c === '.' ? '' : icon(c)}</button>`; };
      return `<div class="transform-tools" style="--t:${t}px"><div class="transform-field" style="grid-template-columns:repeat(${fw},var(--t))">${Array.from({ length: fw * fh }, (_, i) => cell(i % fw, Math.floor(i / fw))).join('')}</div>` +
        `<div class="transform-inks" style="grid-template-columns:repeat(${cols},minmax(44px,54px))">${D.inks.concat('.').map(c => `<button class="key transform-ink" data-do="i${c}" aria-pressed="${w.ink === c}" aria-label="Draw: ${name(c)}">${icon(c)}</button>`).join('')}</div></div>`;
    },
    toolsHeight: (it, v) => v.wide || v.h < 600 ? 146 : v.h < 700 ? 152 : 176,
    tap(it, w, id) {
      const D = it.data, fw = D.f[2], x = id.slice(1);
      if (id[0] === 'i') return D.inks.concat('.').includes(x) && x !== w.ink ? { cells: w.cells, ink: x } : w;
      if (!/^c\d$/.test(id)) return w;
      const rows = w.cells.split('/').map(r => [...r]), i = +x % fw, j = Math.floor(+x / fw), was = rows[j] && rows[j][i];
      if (was === undefined || was === 'w' || (D.veil && cut(D.new.z, D.f).split('/')[j][i] === '.')) return w;
      rows[j][i] = was === w.ink ? '.' : w.ink; if (rows[j][i] === was) return w;
      return { cells: rows.map(r => r.join('')).join('/'), ink: w.ink };
    },
    main: (it, w) => ({ label: 'Check', ready: /[^/w.]/.test(w.cells), final: true, why: 'Tap a cell in the frame first.' }),
    value: (it, w) => w.cells,
    fill: (it, a) => ({ cells: a, ink: it.data.inks[0] }),
    judge(it, a) { const D = it.data; return { right: a === it.answer || (!!D.back && text(end(ruleOf(it), state({ a: paste(D.new.a, D.f, a), geo: D.new.geo }))) === D.new.z) }; },
    keys(it, w) { const l = it.data.inks.concat('.'), i = l.indexOf(w.ink), n = it.data.f[2] * it.data.f[3], k = { ArrowRight: 'i' + l[(i + 1) % l.length], ArrowLeft: 'i' + l[(i + l.length - 1) % l.length] }; for (let j = 0; j < n; j++) k[j + 1] = 'c' + j; return k; },
    run(it, a) {
      if (this.judge(it, a).right) return { end: 'right', say: it.data.win, steps: together(it, ruleOf(it), a) };
      const r = reading(it, a);
      if (r) return { end: 'breaks', say: r.say, steps: r.steps, at: r.at, cell: r.cell, rule: r.rule && r.rule.if };
      const n = gap(a, it.answer), few = ['', 'One cell doesn’t', 'Two cells don’t', 'Three cells don’t', 'Four cells don’t', 'Five cells don’t', 'Six cells don’t', 'Seven cells don’t', 'Eight cells don’t', 'Nine cells don’t'][n];
      return { end: 'none', say: n < 4 ? `${few} fit. The rest does.` : `${few} fit.`, steps: [] };
    },
    tell(it) { return { say: it.data.why, steps: inTurn(it, ruleOf(it), it.answer), work: this.fill(it, it.answer) }; },
    /** The examples show themselves once before the puzzle opens: the after comes as a whole, so nothing tells how it came about. */
    demo: it => it.data.ex.map((e, i) => ({ at: 'e' + (i + 1), show: pair(it, i, null, { blank: true }), ok: true, t: 0 })).concat(it.data.ex.map((e, i) => ({ at: 'e' + (i + 1), show: pair(it, i, null, { mid: 'on' }), ok: true }))),
    refuted(it, a) { const r = reading(it, a); return r ? { at: r.at, cell: r.cell } : null; },
    why: it => it.data.why,
    words(it, w) {
      const D = it.data, say = t => t.split('/').map((r, y) => `row ${y + 1}: ` + [...r].map(name).join(' ')).join(', '), f = D.f, fog = t => D.fog ? fogged(t, f) : t, shown = D.veil ? veiled(D.new.z) : D.new.z;
      return D.ex.map((e, i) => `Example ${i + 1}. Before, ${say(e.a)}. After, ${say(e.z)}.`).join(' ') + ` New picture. Before, ${say(D.back ? fog(paste(D.new.a, f, w.cells)) : D.new.a)}. After, ${say(D.back ? D.new.z : fog(paste(shown, f, w.cells)))}. The frame is in the ${D.back ? 'before' : 'after'}, rows ${f[1] + 1} to ${f[1] + f[3]}, cells ${f[0] + 1} to ${f[0] + f[2]}.`;
    },
    thumb(it, box) {
      const e = it.data.new, a = state(e), z = after(e), k = Math.min(62 / (a.w + 0.2), 62 / (a.h + 0.2)), w = (a.w + 0.2) * k, h = (a.h + 0.2) * k, at = (s, x) => `<g transform="translate(${x.toFixed(1)} ${((72 - h) / 2).toFixed(1)})">${draw(s, { still: true, box: { w, h } })}</g>`;
      return `<svg viewBox="0 0 160 72" width="${box.w}" height="${box.h}" role="img" aria-label="${esc(it.data.why)}">${at(a, 4 + (62 - w) / 2)}<path class="gr-to" d="M72 36H87M82 31 87.500 36 82 41"/>${at(z, 94 + (62 - w) / 2)}</svg>`;
    }
  });
  Object.assign(P, { SIGNS, names: Object.fromEntries(Object.keys(SIGNS).map(c => [c, SIGNS[c][0]])), draw, kit: { state, next, end, text, cells, born, quarter, facing, along, cut, paste, gap, veiled, sides: W.sides, turns: DOWN } });
  const ruleOf = it => P.rules[it.data.rule[0]].of(it.data.rule[1])[0];

  /** Everything that somebody could think of besides the families: one order card, a step to one side, every colour into another one. */
  const COL = ['b', 'o', 'g', 'x'], CAN = { gone: 'gone', toprow: 'gone', leftcol: 'gone', dye: 'dye', trade: 'dye', twin: 'add', water: 'mix add gone dye', invert: 'mix add gone' }, SAID = { slide: v => 'everything slid ' + W.cards.slide.name(v).slice(6), mirror: () => 'left and right changed places', flip: () => 'top and bottom changed places', turn: () => 'the picture made a quarter turn', half: () => 'the picture made a half turn', gone: v => (v === 'most' ? 'the most common colour' : W.colours[v]) + ' went away', dye: v => v === 'most' ? 'all took the most common colour' : 'everything turned ' + W.colours[v], trade: v => `${W.colours[v[0]]} and ${W.colours[v[1]]} swapped`, twin: v => 'every piece got a twin ' + W.cards.twin.val(v), water: () => 'the bottom mirrored the top', toprow: () => 'the top row went away', leftcol: () => 'the left column went away', invert: () => 'full and empty swapped' };
  const card = c => ({ if: SAID[c[0]](c[1]), does: CAN[c[0]] || 'mix dye', run: s => [Object.assign(W.act(c, s), { geo: s.geo })] });
  const step = (dx, dy) => ({ if: `everything moved ${dx ? Math.abs(dx) === 1 ? 'one cell' : 'two cells' : Math.abs(dy) === 1 ? 'one cell' : 'two cells'} ${dx > 0 ? 'right' : dx < 0 ? 'left' : dy > 0 ? 'down' : 'up'}`, does: 'mix gone dye', run: s => [next(s, s.p.map(q => q.c === 'w' ? q : { k: q.k, x: q.x + dx, y: q.y + dy, c: q.c }).filter(q => q.x >= 0 && q.y >= 0 && q.x < s.w && q.y < s.h))] });
  const change = m => ({ if: 'every colour always changed in the same way', does: 'dye', run: s => [next(s, s.p.map(q => ({ k: q.k, x: q.x, y: q.y, c: m[q.c] || q.c })))] });
  let lib = null; const NOTHING = { if: 'nothing changed at all', run: s => [s] };
  const plainOnes = () => [['slide', W.sides], ['mirror'], ['flip'], ['turn'], ['half'], ['gone', ['b', 'o', 'g', 'most']], ['dye', ['b', 'o', 'g', 'most']], ['trade', ['bo', 'bg', 'og']], ['twin', W.sides], ['water'], ['toprow'], ['leftcol'], ['invert']].flatMap(([id, v]) => v ? v.map(x => card([id, x])) : [card([id])])
    .concat([1, 2, -1, -2].flatMap(n => [step(n, 0), step(0, n)]), NOTHING, COL.flatMap(a => COL.filter(b => b !== a).map(b => change({ [a]: b }))), COL.flatMap(a => COL.flatMap(b => COL.flatMap(c => COL.filter(() => new Set([a, b, c]).size === 3).map(d => ({ b: a, o: b, g: c, x: d }))))).filter(m => new Set(Object.values(m)).size > 2).map(change));
  /** Every rule there is whose signs stand on this picture. With the after as well: only those that can do such a thing at all. A family says what its rules can do (`does`: add, gone, dye, or mix for several
      at once), which sign they bring (`gives`), whether every piece stays in its row or column (`line`) and on which pictures they mean anything (`on`). A test compares the short list with the long one. */
  const rivals = (s, z) => {
    lib = lib || Object.keys(P.rules).flatMap(id => { const F = P.rules[id]; return F.all().flatMap(o => F.of(o).map(r => Object.assign({ needs: F.needs || '', geo: F.geo, does: F.does, gives: F.gives, on: F.on, line: F.line && F.line(o) }, r))); }).concat(plainOnes());
    const signs = new Set(s.p.map(q => q.c)), list = lib.filter(r => (!r.needs || [...r.needs].every(c => signs.has(c))) && (!r.geo || (s.geo && s.geo[r.geo]))); if (!z) return list;
    const a = text(s), k = kind(a, z), rows = inside(a.split('/'), z.split('/')), cols = inside(...[a, z].map(t => { const g = t.split('/'); return [...g[0]].map((_, x) => g.map(l => l[x]).join('')); })), on = new Map();
    const has = r => { if (!on.has(r.on)) on.set(r.on, r.on(s)); return on.get(r.on); };
    return list.filter(r => (!r.does || r.does.includes(k)) && (!r.gives || z.includes(r.gives)) && (!r.line || (r.line === 'row' ? rows : cols)) && (!r.on || has(r)));
  };
  const kind = (a, z) => { let add = 0, gone = 0, dye = 0; for (let i = 0; i < a.length; i++) if (a[i] !== z[i]) { if (a[i] === '.') add = 1; else if (z[i] === '.') gone = 1; else dye = 1; } return add + gone + dye > 1 ? 'mix' : add ? 'add' : gone ? 'gone' : 'dye'; };
  /** Does every line of the after hold only pieces that this line had before? */
  const inside = (a, z) => a.every((l, i) => { const left = [...l]; return [...z[i]].every(c => { if (c === '.') return true; const k = left.indexOf(c); if (k < 0) return false; left.splice(k, 1); return true; }); });
  P.rivals = rivals;
  /** The right rule of a family in each of its settings. */
  const first1 = {}, firsts = id => first1[id] = first1[id] || P.rules[id].all().map(o => P.rules[id].of(o)[0]);
  /** The right rule in every other setting, the nearest settings first (`near`: only one thing is different), in words that name what is different from this puzzle: `as(o, own)` of the family, or the words of the rule itself where they tell the whole setting. Without such words `if` is missing, and it is never told. */
  const elsewhere = (id, own) => { const F = P.rules[id]; return F.all().map((o, i) => ({ o, i, n: Object.keys(o).filter(k => !TR.same(o[k], own[k])).length })).filter(x => x.n).sort((a, b) => a.n - b.n || a.i - b.i).map(({ o, n }) => { const r = F.of(o)[0]; return { if: F.as ? F.as(o, own) : r.mute ? null : r.if, run: r.run, near: n === 1 }; }); };

  const HUE = { blue: 'b', orange: 'o', green: 'g', purple: 'p', grey: 'x' };
  /** Does a sentence name only colours that stand in some picture of the puzzle? */
  const named = (r, all) => (r.if.match(/\b(blue|orange|green|purple|grey)\b/g) || []).every(c => all.includes(HUE[c]));
  /** The rule that makes what the player drew, and the first thing on the screen it can't explain. Own family first; the more pictures a rule explains before it breaks, the better. */
  function reading(it, a) {
    const D = it.data, S = D.ex.map(state), full = state(D.back ? { a: paste(D.new.a, D.f, a), geo: D.new.geo } : D.new), own = P.rules[D.rule[0]].of(D.rule[1]), shown = D.back ? D.new.z : D.veil || D.fog ? null : paste(D.new.z, D.f, a);
    const gives = r => { const t = text(end(r, full)); return D.back ? t === D.new.z : cut(t, D.f) === a; }, away = elsewhere(D.rule[0], D.rule[1]);
    // one cell off is a slip: nobody held a rule that makes just that, unless it is the reading the puzzle leads to or the rule in the setting next to this one
    if (gap(a, it.answer) === 1 && !(it.trap && it.trap.answer === a) && !(it.law && it.law.without === a) && !away.some(r => r.near && gives(r))) return null;
    if (D.back && a === cut(text(end(own[0], after(D.new))), D.f)) {      // the picture after the after
      const f = own[0].run(full), z = f[f.length - 1], cell = W.differ(z, after(D.new)); if (cell) return { at: 'new', cell, say: 'That comes after this picture. Draw what came before it.', steps: play(it, -1, a, own[0], full).concat({ at: 'new', show: pair(it, -1, a, { now: z, mid: 'no', mark: cell }), ok: false }) };
    }
    // what is said comes from this story or is something anybody may think; the stories of the other families stay out. The other settings of the story come in with their right rule only, whose words tell the setting;
    // the other readings always run in the setting of this puzzle, so that their words are true here. Where two explain the same, the setting next to this one is what somebody most likely meant
    const words = new Set(own.map(r => r.if)), others = away.filter(r => r.if && !words.has(r.if) && words.add(r.if)), all = D.ex.map(e => e.a + e.z).join() + D.new.a + D.new.z; let best = null;
    const same = !D.veil && a === cut(D.back ? D.new.z : D.new.a, D.f);      // left as it was
    for (const r of (D.door && gives(own[D.door]) ? [own[D.door]] : (same ? [NOTHING] : []).concat(others.filter(r => r.near), own.slice(1), others.filter(r => !r.near), plainOnes()))) {
      if (r.mute || !named(r, all) || !gives(r)) continue;
      let k = 0; while (k < S.length && text(end(r, S[k])) === D.ex[k].z) k++;
      if (k === S.length && (shown === null || text(end(r, full)) === shown)) continue;
      if (!best || k > best.k) best = { r, k }; if (best.k === S.length || r === NOTHING) break;
    }
    if (!best) return null;
    const { r, k } = best, steps = []; let last = null;
    for (let i = 0; i <= k; i++) {
      const me = i === S.length, s = me ? full : S[i], z = end(r, s), want = me ? after({ z: shown, geo: D.new.geo }) : after(D.ex[i]), cell = W.differ(z, want), at = me ? 'new' : 'e' + (i + 1);
      steps.push(...play(it, me ? -1 : i, a, r, s), { at, show: pair(it, me ? -1 : i, a, { now: z, mid: cell ? 'no' : 'ok', mark: cell }), ok: !cell });
      if (cell) last = { at, cell, say: `If ${r.if}, this cell would ${SIGNS[letter(W.at(z, cell[0], cell[1]))][1]}.` };
    }
    return Object.assign(last, { steps, rule: r });
  }
  const letter = c => c === '' ? '.' : c === 'n' ? 'x' : c;
  /** The rule on one pair, picture by picture. */
  const play = (it, i, a, r, s) => { const f = r.run(s); return f.map((now, n) => ({ at: i < 0 ? 'new' : 'e' + (i + 1), show: pair(it, i, a, { now, prev: n ? f[n - 1] : s, mid: 'on' }), ok: true })); };
  const mine = (it, a) => state(it.data.back ? { a: paste(it.data.new.a, it.data.f, a), geo: it.data.new.geo } : it.data.new);
  /** At the end every before stands there again as it was: the player looks at both pictures and at the sentence below. The fog is gone. */
  const tick = (it, i, a, r, s, t) => ({ at: i < 0 ? 'new' : 'e' + (i + 1), show: pair(it, i, a, { mid: 'ok', clear: true }), ok: true, t });
  /** The right rule everywhere at once. */
  function together(it, r, a) {
    const all = it.data.ex.map((e, i) => [i, state(e)]).concat([[-1, mine(it, a)]]);
    return all.flatMap(([i, s]) => play(it, i, a, r, s).map((x, n) => Object.assign(x, { t: n }))).sort((x, y) => x.t - y.t).concat(all.map(([i, s]) => tick(it, i, a, r, s, 'end')));
  }
  /** The right rule on the examples, then on the new picture. */
  const inTurn = (it, r, a) => it.data.ex.flatMap((e, i) => play(it, i, a, r, state(e)).concat(tick(it, i, a, r, state(e), 'ok' + i))).concat(play(it, -1, a, r, mine(it, a)), tick(it, -1, a, r, mine(it, a), 'end'));

  /* ---------- making and checking a puzzle ---------- */
  const fact = n => n < 2 ? 1 : n * fact(n - 1);
  /** In how many ways the right pieces can lie in the frame. */
  const ways = (a, shape) => { const n = {}; let all = 0; for (const c of a) if (c !== '/' && c !== 'w' && !(shape && c === '.')) { n[c] = (n[c] || 0) + 1; all++; } return Object.values(n).reduce((x, k) => x / fact(k), fact(all)); };
  P.ways = ways;
  /** spec: { rule: [family, settings], ex: [text or { a, geo }], new, back, fog (true, unless the before is drawn or there is a veil), avoid: words of a reading that may not fit the examples even if it says the same, free: the settings of the family need not matter here,
        trap: number of a rival or a list, scent: the (first) trap fits one of the examples, and all of them say something else in the frame, move, law: number of the rival behind the wrong door, lawMore: what the law says differently here, high: rows of the frame (3),
        most: signs to draw at most, least (2), veil, why, win, d, ask, r: for the choice between frames, wild: how much chance has a say there, at: [x, y] of the frame if it is given } → item part, or null if the puzzle is not good:
      a picture in which less than two cells change, two pictures alike; another reading that fits the examples and all that is shown of the new after, and says something else in the frame; a trap that is right or that nothing refutes;
      a frame that needs less than two signs, that can be copied from the other picture but for one cell, or in which the right signs can lie in less than twenty ways; a frame that comes out right in many settings of the family although the pairs speak against them, so that whoever knows the story could guess */
  P.build = function (sp) {
    const list = sp.ex.concat([sp.new]).map(e => typeof e === 'string' ? { a: e, geo: null } : e); if (list.some(e => !e)) return null;
    const fam = P.rules[sp.rule[0]], R = fam.of(sp.rule[1]), n = sp.ex.length, fog = !sp.veil && (sp.fog === undefined ? !sp.back : sp.fog), S = list.map(state), A = list.map(e => e.a), T = S.map(s => text(end(R[0], s))), fits = r => T.every((t, i) => i === n || text(end(r, S[i])) === t);
    if (new Set(A).size < A.length || A.some((a, i) => gap(a, T[i]) < 2)) return null;
    const other = r => text(end(r, S[n])) !== T[n], traps = [].concat(sp.trap === undefined ? [] : sp.trap).map(i => R[i]).filter(r => (sp.scent || sp.back || other(r)) && named(r, A.concat(T).join())).concat(sp.law === undefined ? [] : R[sp.law]);      // the reading behind the wrong door is the last one
    if (sp.scent && !(traps.length && T.some((t, i) => i < n && text(end(traps[0], S[i])) === t))) return null;
    const sets = sp.free || sp.back ? null : firsts(sp.rule[0]).map(r => ({ t: text(end(r, S[n])), no: !fits(r) })), few = sets && Math.max(0, Math.floor(sets.length / 4) - 1);      // what each setting would make of the new picture. Of those that the pairs speak against (no), hardly any may make the right thing of the frame, or a guess would be good enough
    const lies = sp.back ? A[n] : T[n], beside = sp.back ? T[n] : A[n], later = sp.back && text(end(R[0], after({ z: T[n], geo: list[n].geo }))), made = traps.map(r => text(end(r, S[n]))), wrong = sp.back ? [later] : made, all = R.slice(1).map(r => text(end(r, S[n])));
    const w = S[n].w, h = S[n].h, high = sp.high || 3, drawn = (t, a) => t !== a && /[^/w.]/.test(t), frames = [];      // drawn: a wrong picture that can be drawn at all
    for (let y = 0; y + high <= h; y++) for (let x = 0; x + 3 <= w; x++) {
      if (sp.at && (sp.at[0] !== x || sp.at[1] !== y)) continue;
      const f = [x, y, 3, high], a = cut(lies, f), k = a.replace(/[/.w]/g, '').length; if (k < (sp.least || 2) || k > (sp.most || 6) || gap(a, cut(beside, f)) < 2 || ways(a, sp.veil) < 20) continue;
      if (sp.ok && !sp.ok(f, a)) continue;
      const cuts = sets && sets.map(x => cut(x.t, f)), other1 = sets && new Set(cuts.filter((t, i) => sets[i].t !== A[n] && drawn(t, a))).size; if (sets && (!other1 || cuts.filter((t, i) => sets[i].no && t === a).length > few)) continue; if (sp.scent && !sp.back && made.some(t => cut(t, f) === a)) continue;
      if (wrong.length && (sp.scent || sp.back) && !drawn(cut(wrong[0], f), a)) continue; if (sp.law !== undefined && !drawn(cut(made[made.length - 1], f), a)) continue;
      const inside = wrong.length ? gap(cut(wrong[0], f), a) : 0, seen = wrong.length && !sp.back && !fog ? gap(wrong[0], T[n]) - inside : 0, v = 3 * inside - 2 * seen + (other1 || 0) + new Set(all.map(t => cut(t, f))).size + gap(a, cut(beside, f)) + (sp.r ? sp.r() * (sp.wild || 1.5) : 0);
      frames.push({ v, f, a });
    }
    if (!frames.length) return null;
    // the long look at every other reading comes last: most pictures have no good frame anyway
    const others = new Set(); for (const r of rivals(S[0], T[0])) if (fits(r)) { if (sp.avoid && sp.avoid.test(r.if)) return null; const t = text(end(r, S[n])); if (t !== T[n]) { if (sp.back) return null; others.add(t); } }
    const best = frames.sort((a, b) => b.v - a.v).find(({ f, a }) => ![...others].some(t => cut(t, f) !== a && (sp.veil || fog || paste(t, f, a) === T[n])));
    if (!best) return null;
    const { f, a } = best, data = { ex: list.slice(0, n).map((e, i) => ({ a: e.a, z: T[i], geo: e.geo || null })), new: { a: A[n], z: T[n], geo: list[n].geo || null }, f, back: !!sp.back, veil: !!sp.veil, fog, rule: sp.rule, door: sp.law || 0, inks: Object.keys(SIGNS).filter(c => c !== 'w' && c !== 'u' && c !== '.' && A.concat(T).some(t => t.includes(c))), why: sp.why, win: sp.win };
    const bad = i => { const t = cut(wrong[i], f); return drawn(t, a) && (sp.back || !fits(traps[i])) ? t : null; };
    let trap = null; for (let i = 0; i < wrong.length && !trap; i++) { const t = bad(i); if (t) trap = { move: sp.move || 'fits', answer: t }; }
    if (sp.scent && (!trap || trap.answer !== cut(wrong[0], f))) return null;
    const law = sp.law === undefined ? null : bad(wrong.length - 1); if (sp.law !== undefined && !law) return null;
    return { ask: sp.ask || (sp.back ? 'This time you see the after. Draw what was there before.' : 'The same thing happens here. Draw what will be in the frame.'), answer: a, trap, law: law ? Object.assign({ without: law }, sp.lawMore) : null, d: sp.d === undefined ? 0.5 : sp.d, data };
  };
})();
