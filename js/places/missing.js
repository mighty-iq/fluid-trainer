/* Missing piece. A small table whose rows and columns follow rules; the player builds the piece in the gap.
   data: { t: rows of figures (null: the gap, 0: a covered cell), gap: [row, column], dir: 'r' | 'c' the way in which the main rule is read, why,
           waves: optional lists of cells [[i, j]…] in the order in which the right rule is shown,
           door: optional { f, id, … }: the reading behind the wrong door, tried first when an answer is wrong }
   answer: a figure [shape, fill, size, count]. The rules are in js/worlds/figures.js (table). */
(function () {
  'use strict';
  const TR = globalThis.TR, W = TR.worlds.figures, T = W.table, cap = W.cap;
  let last = { w: 336, h: 340 };                                       // the box the table was last drawn for: the run draws into the same cells
  const NAME = ['shape', 'fill', 'size', 'count'];

  function geometry(d, box) {
    const R = d.t.length, C = d.t[0].length, gap = 5, w = Math.min(box.w, 520), cw = Math.floor(Math.min((w - gap * (C - 1)) / C, 190)), ch0 = Math.floor((box.h - gap * (R - 1)) / R), ch = Math.min(ch0, Math.round(cw * (C > 2 ? 1 : 0.62)), 130);
    return { R, C, gap, cw: Math.min(cw, Math.round(ch * 2.7)), ch };
  }
  const start = d => { const [i, j] = d.gap, near = [[i, j - 1], [i - 1, j], [i, j + 1], [i + 1, j]].map(([a, b]) => d.t[a] && d.t[a][b]).find(Boolean); return (near || d.t.flat().find(Boolean)).slice(); };
  const fig = (a, g, o) => W.draw(a, { w: g.cw - 10, h: g.ch - 10 }, Object.assign({ max: 58 }, o));
  /** What stands in a cell; `other` is what a wrong rule would put there. */
  function cell(d, i, j, piece, g, other) {
    if (other !== undefined) {
      const a = d.t[i][j], up = g.ch > g.cw * 0.9, w = up ? g.cw - 8 : (g.cw - 10) / 2, h = up ? (g.ch - 10) / 2 : g.ch - 8;
      return `<span class="clash${up ? ' up' : ''}"><span class="yours">${other ? W.draw(other, { w, h }, { max: 40 }) : '?'}</span><span>${W.draw(a, { w, h }, { max: 40 })}</span></span>`;
    }
    if (i === d.gap[0] && j === d.gap[1]) return fig(piece, g, { key: 'p' });
    return d.t[i][j] ? fig(d.t[i][j], g) : '';
  }
  const table = (d, piece, box) => {
    const g = geometry(d, box);
    return `<div class="ftable" style="grid-template-columns:repeat(${g.C},${g.cw}px);grid-auto-rows:${g.ch}px;gap:${g.gap}px">${d.t.map((row, i) => row.map((a, j) => { const hole = i === d.gap[0] && j === d.gap[1]; return `<div class="fcell${hole ? ' gap' : a ? '' : ' covered'}" data-at="r${i}c${j}">${cell(d, i, j, piece, g)}</div>`; }).join('')).join('')}</div>`;
  };

  /** Why this answer? The reading behind it, for every feature that is not as intended. */
  function reason(it, a) {
    const d = it.data, wrong = [0, 1, 2, 3].filter(f => a[f] !== it.answer[f]); if (!wrong.length) return { end: 'right' };
    const by = wrong.map(f => T.readings(d.t, d.gap, f, a).filter(r => r.says === a[f] && (r.fits || r.stop)));
    if (by.some(l => !l.length)) return { end: 'none' };
    if (by.every(l => l.some(r => r.fits))) return { end: 'heavier' };
    const door = d.door && by.flat().find(r => !r.fits && r.f === d.door.f && Object.keys(d.door).every(k => r[k] === d.door[k])); if (door) return { end: 'breaks', r: door };
    // the rule that holds for the most cells before it breaks; then the lightest; then the first in the list
    const list = by.filter(l => !l.some(r => r.fits)).map(l => l.slice().sort((x, y) => y.good - x.good || x.w - y.w)[0]).sort((x, y) => y.good - x.good || x.w - y.w);
    return { end: 'breaks', r: list[0] };
  }
  /** The most tempting wrong piece: the wrong reading that holds longest, then the lightest. Null if none gets through a whole line. */
  function tempt(d, answer) {
    let best = null; const n = d.t[0].length;
    for (let f = 0; f < 4; f++) for (const r of T.readings(d.t, d.gap, f, answer)) if (!r.fits && r.stop && r.says !== answer[f] && r.good >= n && (!best || r.good > best.good || (r.good === best.good && r.w < best.w))) best = r;
    if (!best) return null; const a = answer.slice(); a[best.f] = best.says; return a;
  }
  const lines = (d, dir) => dir === 'r' ? d.t.map((row, i) => row.map((_, j) => [i, j])) : d.t[0].map((_, j) => d.t.map((_, i) => [i, j]));
  /** The cells a wrong rule walks through until it stops. */
  function walk(d, r) {
    const res = [];
    for (const l of lines(d, r.dir)) {
      if (l.every(([i, j]) => r.at[i][j] === undefined)) continue;        // it says nothing about this line
      for (const c of l) { res.push(c); if (r.stop && c[0] === r.stop[0] && c[1] === r.stop[1]) return res; }
    }
    return res;
  }

  const builder = [
    { f: 0, v: [0, 1, 2, 3] }, { f: 1, v: [0, 1, 2] },
    { f: 3, v: [1, 2, 3, 4] }, { f: 2, v: [0, 1, 2] }
  ];
  const key = (p, f, v) => f === 0 ? W.icon(v, 2, 22, 30) : f === 1 ? W.icon(p[0], v, 24, 30) : f === 2 ? W.icon(p[0], p[1], [11, 19, 28][v], 32) : `<b class="num">${v}</b>`;

  const P = TR.place({
    id: 'missing', name: 'Missing piece', version: 1, ruleFits: true,
    how: 'The keys below change the piece in the gap: shape, filling, number and size. When it looks right to you, tap Set.',
    levels: ['One thing changes', 'Two things change', 'The first row misleads', 'One thing decides', 'Three rules', 'One behind another'],
    ideas: [], script: {}, controls: () => null, reason, tempt, start0: start,
    verdict: (rule, line) => rule.split(' ').length > 7 ? `“${cap(rule)}”? ${line} says no.` : `Your piece says: ${rule}. ${line} says no.`,

    start: it => ({ p: start(it.data) }),
    plate(it, w, box) { last = box; return table(it.data, w.p, box); },
    tools(it, w) {
      const part = b => `<div>${b.v.map(v => `<button class="key" data-do="${NAME[b.f]}${v}" aria-pressed="${w.p[b.f] === v}" aria-label="${W.word(b.f, v)}">${key(w.p, b.f, v)}</button>`).join('')}</div>`;
      return `<div class="fkeys"><div class="frow">${part(builder[0])}${part(builder[1])}</div><div class="frow">${part(builder[2])}${part(builder[3])}</div></div>`;
    },
    toolsHeight: () => 106,
    tap(it, w, id) {
      const m = /^(shape|fill|size|count)(\d)$/.exec(id); if (!m) return w; const f = NAME.indexOf(m[1]), v = +m[2];
      if (v < W.lo[f] || v > W.hi[f] || w.p[f] === v) return w; const p = w.p.slice(); p[f] = v; return { p };
    },
    main: () => ({ label: 'Set', ready: true, final: true }),
    value: (it, w) => w.p.slice(), fill: (it, a) => ({ p: a.slice() }), judge: (it, a) => ({ right: W.look(a) === W.look(it.answer) }),
    keys: (it, w) => { const k = {}; [1, 2, 3, 4].forEach(n => { k[n] = 'count' + n; }); 'cqtd'.split('').forEach((c, i) => { k[c] = 'shape' + i; }); 'esf'.split('').forEach((c, i) => { k[c] = 'fill' + i; }); k['+'] = 'size' + Math.min(2, w.p[2] + 1); k['-'] = 'size' + Math.max(0, w.p[2] - 1); return k; },

    run(it, a, w) {
      const d = it.data, g = geometry(d, last), q = reason(it, a), all = (f) => d.t.flatMap((row, i) => row.map((_, j) => ({ at: `r${i}c${j}`, show: null, ok: true, t: f(i, j) }))).sort((x, y) => x.t - y.t);
      if (q.end === 'right') return { end: 'right', say: d.right || 'It fits, everywhere.', steps: all((i, j) => d.dir === 'c' ? i : j), work: w };
      if (q.end === 'none') return { end: 'none', say: 'One thing about it doesn’t fit.', steps: [], work: w };
      if (q.end === 'heavier') return { end: 'heavier', say: 'That fits too. A simpler rule gives something else.', steps: all((i, j) => d.dir === 'c' ? i : j), work: w };
      const r = q.r, path = walk(d, r), long = path.length > 9 ? path.slice(-9) : path;
      const steps = long.map(([i, j]) => { const end = r.stop[0] === i && r.stop[1] === j; let show = null; if (end) { const x = r.at[i][j], b = d.t[i][j].slice(); b[r.f] = x; show = cell(d, i, j, a, g, x === undefined || x < W.lo[r.f] || x > W.hi[r.f] ? null : b); } return { at: `r${i}c${j}`, show, ok: !end }; });
      const rule = d.door && r.f === d.door.f && r.id === d.door.id && d.doorSay ? d.doorSay : T.tell(r), line = r.dir === 'c' ? `Column ${r.stop[1] + 1}` : `Row ${r.stop[0] + 1}`;
      return { end: 'breaks', say: P.verdict(rule, line), steps, work: w };
    },
    tell(it) {
      const d = it.data, waves = d.waves || lines(d, d.dir), steps = [];
      waves.forEach((l, t) => { for (const [i, j] of l) steps.push({ at: `r${i}c${j}`, show: null, ok: true, t }); });
      return { say: this.why(it), steps, work: { p: it.answer.slice() } };
    },
    refuted(it, a) { const q = reason(it, a); return q.end === 'breaks' ? { at: `r${q.r.stop[0]}c${q.r.stop[1]}` } : null; },
    why: it => it.data.why,
    words(it, w) { const d = it.data; return d.t.map((row, i) => `Row ${i + 1}: ` + row.map((a, j) => a ? W.say(a) : i === d.gap[0] && j === d.gap[1] ? `the gap, now ${W.say(w.p)}` : 'covered').join(', ') + '.').join(' '); },
    thumb(it, box) {
      const d = it.data, R = d.t.length, C = d.t[0].length, w = 156 / C, h = 68 / R;
      return `<svg viewBox="0 0 160 72" width="${box.w}" height="${box.h}" aria-hidden="true">${d.t.map((row, i) => row.map((a, j) => { const hole = i === d.gap[0] && j === d.gap[1], x = 2 + j * w, y = 2 + i * h; return `<rect x="${(x + 0.8).toFixed(1)}" y="${(y + 0.8).toFixed(1)}" width="${(w - 1.6).toFixed(1)}" height="${(h - 1.6).toFixed(1)}" rx="3" fill="none" stroke="${hole ? 'var(--mark)' : 'currentColor'}" stroke-width="${hole ? 1.6 : 0.6}"/>${a === 0 ? '' : `<g transform="translate(${(x + 3).toFixed(1)} ${(y + 2).toFixed(1)})">${W.marks(hole ? it.answer : a, { w: w - 6, h: h - 4 })}</g>`}`; }).join('')).join('')}</svg>`;
    }
  });
})();
