/* Two ways, with numbers. Two rules fit what is shown, and the player finds where they part.
   item.data  pick   { ex: [a, b] one step, his: rule, mine: rule, opts: four starts, why, win }                 answer: the number of the start on which the two rules part
              build  { row: [numbers], his: [{ id, p }] the rules that are named already (one, or two on the top heights), why, win }      answer: another next number
   work       pick { at: number or null } · build { v: number or null, old: it stands there from the last try }
   A rule about a row counts if it fits all of it and one of the numbers could have proved it wrong (`checks`): “two rows take turns” says nothing about four numbers, because nothing in them could have said no.
   READINGS is the library of such rules: every next number that one of them gives is right. A step has rules of its own: STEPS. Ideas: data/ideas/twoways-numbers.js */
(function () {
  'use strict';
  const TR = globalThis.TR, NU = TR.worlds.numbers, ID = 'twoways-numbers', span = n => Array.from({ length: n }, (_, i) => i), uniq = l => [...new Set(l)], cap = s => s[0].toUpperCase() + s.slice(1), WORD = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'], num = n => WORD[n] || String(n), dsum = n => Math.floor(n / 10) + n % 10, rev = n => n % 10 * 10 + Math.floor(n / 10), last = l => l[l.length - 1], sum = l => l.reduce((a, b) => a + b, 0), f1 = x => String(Math.round(x * 10) / 10), sgn = d => (d < 0 ? '−' : d ? '+' : '') + Math.abs(d), ab = d => `${Math.abs(d)} ${d < 0 ? 'less' : 'more'}`, pick = it => !!it.data.opts;

  /* ---------- rules about a row ----------
     { id, w: how soon somebody thinks of it, free: how many constraints go into finding its numbers, params(t), cons(p, n): [[cells, test(t)] …] for a row of n, next(t, p), tell(p), tag(t, i, p): what is written on a number once the rule is known } */
  const chain = (n, k, f) => span(Math.max(0, n - k)).map(i => { const c = span(k + 1).map(j => i + j); return [c, t => f(...c.map(j => t[j]), i + k)]; }), steps = t => t.slice(1).map((x, i) => x - t[i]), plus = (t, i) => i ? sgn(t[i] - t[i - 1]) : '', one = () => [1];
  /** Which place of the first round (or of the whole count) stands at i: 1 2 3, 1 2, 1 · 1, 1 2, 1 2 3 */
  const shorter = (h, i) => { let k = h; while (k && i >= k) { i -= k; k--; } return k ? i : -1; }, longer = i => { let k = 1; while (i >= k) { i -= k; k++; } return i; };
  const same = (n, at) => { const o = []; for (let i = 1; i < n; i++) { const j = span(i).find(j => at(j) === at(i)); if (j !== undefined) o.push([[j, i], t => t[i] === t[j]]); } return o; };
  const READINGS = [
    { id: 'step', w: 1, free: 1, params: t => uniq(steps(t)).filter(Boolean), cons: (p, n) => chain(n, 1, (a, b) => b - a === p), next: (t, p) => last(t) + p, tell: p => `always ${ab(p)}`, tag: plus },
    { id: 'times', w: 1.5, free: 0, params: () => [2, 3], cons: (p, n) => chain(n, 1, (a, b) => b === p * a), next: (t, p) => last(t) * p, tell: p => p === 2 ? 'always double' : 'always three times as much', tag: (t, i, p) => i ? '×' + p : '' },
    { id: 'again', w: 1.5, free: 0, params: () => [2, 3, 4], cons: (p, n) => span(Math.max(0, n - p)).map(i => [[i, i + p], x => x[i] === x[i + p]]), next: (t, p) => t[t.length - p], tell: p => `the same ${num(p)} again and again`, tag: () => '' },
    { id: 'grow', w: 2, free: 1, params: t => uniq(span(t.length - 2).map(i => t[i + 2] - 2 * t[i + 1] + t[i])).filter(Boolean), cons: (p, n) => chain(n, 2, (a, b, c) => c - 2 * b + a === p), next: (t, p) => 2 * last(t) - t[t.length - 2] + p, tell: p => `each step is ${ab(p)} than the last`, tag: plus },
    { id: 'turns', w: 2, free: 0, params: one, cons: (p, n) => span(Math.max(0, n - 3)).map(i => [[i, i + 1, i + 2, i + 3], x => x[i + 1] - x[i] === x[i + 3] - x[i + 2]]), next: t => last(t) + t[t.length - 2] - t[t.length - 3], tell: () => 'two steps take turns', tag: plus },
    { id: 'turns3', w: 2.5, free: 0, params: one, cons: (p, n) => span(Math.max(0, n - 4)).map(i => [[i, i + 1, i + 3, i + 4], x => x[i + 1] - x[i] === x[i + 4] - x[i + 3]]), next: t => last(t) + t[t.length - 3] - t[t.length - 4], tell: () => 'three steps take turns', tag: plus },
    { id: 'fib', w: 2.2, free: 0, params: one, cons: (p, n) => chain(n, 2, (a, b, c) => c === a + b), next: t => last(t) + t[t.length - 2], tell: () => 'the last two together', tag: (t, i) => i > 1 ? `${t[i - 2]}+${t[i - 1]}` : '' },
    { id: 'fib1', w: 3, free: 1, params: () => [1, -1, 2, -2], cons: (p, n) => chain(n, 2, (a, b, c) => c === a + b + p), next: (t, p) => last(t) + t[t.length - 2] + p, tell: p => `the last two together, and ${ab(p)}`, tag: (t, i, p) => i > 1 ? `${t[i - 2]}+${t[i - 1]}${sgn(p)}` : '' },
    { id: 'three', w: 2.6, free: 0, params: one, cons: (p, n) => chain(n, 3, (a, b, c, d) => d === a + b + c), next: t => sum(t.slice(-3)), tell: () => 'the last three together', tag: (t, i) => i > 2 ? 'Σ3' : '' },
    { id: 'all', w: 2.6, free: 0, params: one, cons: (p, n) => span(Math.max(0, n - 2)).map(i => [span(i + 3), x => x[i + 2] === sum(x.slice(0, i + 2))]), next: t => sum(t), tell: () => 'all before it together', tag: (t, i) => i > 1 ? '=' + sum(t.slice(0, i)) : '' },
    { id: 'prod', w: 3, free: 0, params: one, cons: (p, n) => chain(n, 2, (a, b, c) => c === a * b), next: t => last(t) * t[t.length - 2], tell: () => 'the last two times each other', tag: (t, i) => i > 1 ? `${t[i - 2]}×${t[i - 1]}` : '' },
    { id: 'line', w: 3, free: 1, params: () => [2, 3].flatMap(q => [1, -1, 2, -2, 3, -3].map(m => [q, m])), cons: (p, n) => chain(n, 1, (a, b) => b === p[0] * a + p[1]), next: (t, p) => p[0] * last(t) + p[1], tell: p => `${p[0] === 2 ? 'double' : 'three times as much'}, and ${ab(p[1])}`, tag: (t, i, p) => i ? `×${p[0]}${sgn(p[1])}` : '' },
    { id: 'dsteps', w: 2.4, free: 0, params: one, cons: (p, n) => chain(n, 2, (a, b, c) => b !== a && c - b === 2 * (b - a)), next: t => 3 * last(t) - 2 * t[t.length - 2], tell: () => 'each step is double the last', tag: plus },
    { id: 'stepfib', w: 3, free: 0, params: one, cons: (p, n) => chain(n, 3, (a, b, c, d) => d - c === c - a), next: t => 2 * last(t) - t[t.length - 3], tell: () => 'each step is the last two steps together', tag: plus },
    { id: 'dbl', w: 3, free: 1, params: () => [0, 1, 2, 3, 4, 5, 6, -1, -2].flatMap(c => [0, 1].map(o => [c, o])), cons: (p, n) => chain(n, 1, (a, b, i) => b === ((i + p[1]) % 2 ? 2 * a : a + p[0])), next: (t, p) => (t.length + p[1]) % 2 ? 2 * last(t) : last(t) + p[0], tell: p => `${p[0] ? ab(p[0]) : 'the same'} and double take turns`, tag: (t, i, p) => i ? (i + p[1]) % 2 ? '×2' : p[0] ? sgn(p[0]) : '=' : '' },
    { id: 'woven', w: 2.6, free: 0, params: one, cons: (p, n) => chain(n, 4, (a, b, c, d, e) => e - c === c - a), next: t => 2 * t[t.length - 2] - t[t.length - 4], tell: () => 'two rows take turns', tag: (t, i) => i % 2 ? '▾' : '▴' },
    { id: 'fro', w: 2.3, free: 0, params: t => { const a = Math.min(...t), b = Math.max(...t), s = Math.abs(t[1] - t[0]); return s && (b - a) % s === 0 && b - a > s ? [[a, b, s]] : []; }, cons: (p, n) => chain(n, 2, (a, b, c) => Math.abs(b - a) === p[2] && c === (b === p[0] ? b + p[2] : b === p[1] ? b - p[2] : 2 * b - a)), next: (t, [a, b, s]) => last(t) === a ? a + s : last(t) === b ? b - s : 2 * last(t) - t[t.length - 2], need: (t, [a, b]) => t.slice(1, -1).includes(a) && t.slice(1, -1).includes(b), tell: p => `to and fro between ${p[0]} and ${p[1]}`, tag: plus },
    { id: 'shorter', w: 2.8, free: 0, params: () => [3, 4], cons: (p, n) => same(n, i => shorter(p, i)), next: (t, p) => t[shorter(p, t.length)], need: (t, p) => t.length > p && t.length < p * (p + 1) / 2 && new Set(t.slice(0, p)).size === p, tell: () => 'each round is one shorter', tag: () => '' },
    { id: 'longer', w: 2.8, free: 0, params: one, cons: (p, n) => same(n, longer), next: t => t[span(t.length).find(j => longer(j) === longer(t.length))], need: t => span(t.length).some(j => longer(j) === longer(t.length)) && new Set(span(t.length).map(longer).filter((x, i, l) => l.indexOf(x) === i).map(x => t[span(t.length).find(j => longer(j) === x)])).size > 2, tell: () => 'each round is one longer', tag: () => '' },
    { id: 'clock', w: 2.4, free: 1, params: () => span(11).map(i => i + 1), cons: (p, n) => chain(n, 1, (a, b) => a > 0 && a < 13 && b === (a + p - 1) % 12 + 1), next: (t, p) => (last(t) + p - 1) % 12 + 1, tell: p => `${num(p > 6 ? 12 - p : p)} ${p === 1 || p === 11 ? 'hour' : 'hours'} ${p > 6 ? 'back' : 'on'}, on a clock`, tag: (t, i, p) => i ? p > 6 ? '−' + (12 - p) : '+' + p : '' },
    { id: 'digits', w: 3.2, free: 0, params: one, cons: (p, n) => chain(n, 1, (a, b) => a > 9 && b === a + dsum(a)), next: t => last(t) + dsum(last(t)), tell: () => 'each one takes its own digits along', tag: (t, i) => i ? `+${Math.floor(t[i - 1] / 10)}+${t[i - 1] % 10}` : '' },
    { id: 'lastdigit', w: 3.2, free: 0, params: one, cons: (p, n) => chain(n, 1, (a, b) => a > 9 && a % 10 && b === a + a % 10), next: t => last(t) + last(t) % 10, tell: () => 'each one takes its last digit along', tag: (t, i) => i ? `+${t[i - 1] % 10}` : '' },
    { id: 'firstdigit', w: 3.2, free: 0, params: one, cons: (p, n) => chain(n, 1, (a, b) => a > 9 && b === a + Math.floor(a / 10)), next: t => last(t) + Math.floor(last(t) / 10), tell: () => 'each one takes its first digit along', tag: (t, i) => i ? `+${Math.floor(t[i - 1] / 10)}` : '' },
    { id: 'back2', w: 3, free: 0, params: one, cons: (p, n) => chain(n, 2, (a, b, c) => a > 0 && c === 2 * a), next: t => 2 * t[t.length - 2], tell: () => 'each one is double the one two before', tag: (t, i) => i > 1 ? '2×' + t[i - 2] : '' },
    { id: 'fib2', w: 3.5, free: 0, params: one, cons: (p, n) => chain(n, 2, (a, b, c) => a > 0 && c === b + 2 * a), next: t => last(t) + 2 * t[t.length - 2], tell: () => 'the last one, and twice the one before it', tag: (t, i) => i > 1 ? `${t[i - 1]}+2×${t[i - 2]}` : '' },
    { id: 'count', w: 3.2, free: 0, params: () => [0, 1], cons: (p, n) => chain(n, 1, (a, b, i) => a > 0 && b === a * (i + p)), next: (t, p) => last(t) * (t.length + p), tell: p => p ? 'times two, times three, times four …' : 'times one, times two, times three …', tag: (t, i, p) => i ? '×' + (i + p) : '' },
    { id: 'apart', w: 3.4, free: 0, params: one, cons: (p, n) => chain(n, 2, (a, b, c) => c === Math.abs(b - a)), next: t => Math.abs(last(t) - t[t.length - 2]), tell: () => 'how far the last two are apart', tag: (t, i) => i > 1 ? `${Math.max(t[i - 2], t[i - 1])}−${Math.min(t[i - 2], t[i - 1])}` : '' }
  ];
  const R = Object.fromEntries(READINGS.map(r => [r.id, r]));
  /** Every rule of the library that explains this row: { id, p, w, checks, next, tell }, light ones first. checks: how many of the numbers could have proved it wrong. */
  function explain(t) { const out = []; for (const r of READINGS) for (const p of r.params(t)) { const cons = r.cons(p, t.length); if (!cons.length && !['woven', 'turns3', 'again'].includes(r.id) || cons.some(([, ok]) => !ok(t)) || r.need && !r.need(t, p)) continue; const next = r.next(t, p); if (!Number.isInteger(next) || next < 0 || next > 99) continue; out.push({ id: r.id, p, w: r.w, checks: cons.length - r.free, next, tell: r.tell(p) }); } return out.sort((a, b) => a.w - b.w); }
  /** Every next number that a rule gives which counts: Map number → its lightest rule. */
  const nexts = t => { const m = new Map(); for (const r of explain(t)) if (r.checks > 0 && !m.has(r.next)) m.set(r.next, r); return m; };
  const nextOf = (t, h) => R[h.id].next(t, h.p), tellOf = h => R[h.id].tell(h.p);
  /** Which plain rule stands behind a number that none of them gives: one that joins it to the last numbers and is broken earlier. { r, stop } or null. */
  function behind(t, v) {
    const x = t.concat(v), n = t.length; let best = null; for (const r of READINGS) { if (r.w > 3 || ['shorter', 'longer', 'fro', 'dbl', 'woven'].includes(r.id)) continue; for (const p of r.params(x)) { const cons = r.cons(p, n + 1), end = cons[cons.length - 1]; if (cons.length < 2 || !end[1](x)) continue; const bad = cons.filter(([, ok]) => !ok(x)); if (!bad.length || cons.length - bad.length <= r.free) continue; const s = bad.length + r.w * 0.5, stop = last(last(bad)[0]); if (!best || s < best.s) best = { s, tell: r.tell(p), stop, tag: i => r.tag(x, i, p) }; } }
    return best;
  }

  /* ---------- rules about one step ----------
     [f(n, k), words(k)] */
  const STEPS = {
    more: [(n, k) => n + k, k => `${num(k)} more`], less: [(n, k) => n - k, k => `${num(k)} less`], double: [n => 2 * n, () => 'double'], next: [(n, k) => (Math.floor(n / k) + 1) * k, k => k === 2 ? 'on to the next even number' : `on to the next number in the row ${k}, ${2 * k}, ${3 * k}`], ten: [n => (Math.floor(n / 10) + 1) * 10, () => 'on to the next ten'],
    clock: [(n, k) => (n + k - 1) % 12 + 1, k => `${num(k)} ${k === 1 ? 'hour' : 'hours'} later on a clock`], turn: [n => rev(n), () => 'the digits change places'], each: [(n, k) => (Math.floor(n / 10) + k + 10) % 10 * 10 + (n % 10 + k + 10) % 10, k => k > 0 ? `every digit ${num(k)} on, and after 9 comes 0` : `every digit ${num(-k)} back, and before 0 comes 9`], digits: [n => n + dsum(n), () => 'its own digits come on top'], ones: [n => n + n % 10, () => 'its last digit comes on top'], tens: [n => n + Math.floor(n / 10), () => 'its first digit comes on top']
  };
  const doStep = (r, n) => STEPS[r[0]][0](n, ...r.slice(1)), sayStep = r => STEPS[r[0]][1](...r.slice(1));

  /* ---------- drawing ---------- */
  let view = { w: 336, h: 300 }; const voice = mood => TR.cases && TR.cases.voice ? TR.cases.voice(mood) : '', c = (...l) => l.filter(Boolean).map(x => `${ID}-${x}`).join(' '), SURE = 'I’m sure.';
  const bubble = (mood, text) => `<div class="${c('say')}">${voice(mood)}<p>${text}</p></div>`, named = d => d.his.map(h => `${cap(tellOf(h))}: <b class="num">${nextOf(d.row, h)}</b>.`).join(' ');
  const hisBubble = (it, mood) => mood === 'sunk' ? bubble('sunk', 'Oh. That fits, too.') : bubble('sure', pick(it) ? `${cap(sayStep(it.data.his))}. ${SURE}` : it.data.his.length > 1 ? `${named(it.data)} And that’s all there is.` : `${named(it.data)} ${SURE}`);
  function layout(d, box) { const n = d.row.length + 1, w = Math.min(box.w, 440), gap = 8, cw = Math.min(56, Math.floor((w - gap * n) / n)); return { cw, ch: Math.round(TR.clamp(cw * 0.95, 34, 50)), gap, w: n * cw + (n - 1) * gap }; }
  const TICK = `<i class="${ID}-tick"><svg viewBox="0 0 24 24"><path d="m5 13 5 5L19 7"/></svg></i>`, CROSS = `<i class="${ID}-cross"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg></i>`;
  /** What stands in a cell of the row. o: { tag, tick, cross } */
  const inner = (v, o) => `<b class="num">${v === null ? '?' : v}</b>${o && o.tag ? `<span class="${ID}-tag">${o.tag}</span>` : ''}${o && o.tick ? TICK : ''}${o && o.cross ? CROSS : ''}`;
  const arrow = `<svg class="${ID}-arrow" viewBox="0 0 26 16" width="26" height="16" aria-hidden="true"><path d="M2 8h20m-6-6 6 6-6 6"/></svg>`;
  function boardRow(it, w) { const d = it.data, g = layout(d, view), e = w.show || null; return `<div class="${ID}-row" style="--cw:${g.cw}px;--ch:${g.ch}px;gap:${g.gap}px">${d.row.map((v, i) => `<span class="${ID}-cell" data-at="n${i}">${inner(v, { tag: e ? R[e.id].tag(d.row.concat(w.v), i, e.p) : '' })}</span>`).join('')}<span class="${c('cell', 'mine', w.full && 'full' + w.full)}" data-at="mine">${inner(w.v, { tag: e ? R[e.id].tag(d.row.concat(w.v), d.row.length, e.p) : '' })}</span></div>`; }
  /** One way of the pick form: whose rule, and what it makes of this start. */
  const way = (it, who, n, o) => { const d = it.data, r = who ? d.mine : d.his; return `<small>${who ? 'The other rule' : 'The Voice'}</small><p>${cap(sayStep(r))}.</p><div class="${ID}-out">${n === null ? '<b class="num">?</b>' : `<b class="num">${n}</b>${arrow}<b class="num${o && o.res ? ` ${ID}-res` : ''}">${o && o.res ? doStep(r, n) : '?'}</b>`}</div>`; };

  const P = TR.place({
    id: 'twoways.numbers', name: 'Two ways', world: 'numbers', version: 1, ruleFits: true, READINGS, STEPS, explain, nexts, behind, nextOf, tellOf, doStep, sayStep,
    how: 'More than one rule fits what is shown. At first you see two rules and find the start on which they part. Later you find a rule yourself: type a next number that another rule gives. A rule counts if it fits the whole row and one of the numbers could have proved it wrong.',
    levels: ['Which start decides?', 'Digits have rules, too', 'A row with two ends', 'Steps or sums?', 'To and fro', 'A third way'],
    ideas: [], script: {}, controls: () => null,

    start: it => pick(it) ? { at: null } : { v: null },
    plate(it, w, box) {
      view = box; const d = it.data;
      if (pick(it)) { const n = w.at === null ? null : d.opts[w.at]; return `<div class="${ID} ${ID}-pick"><div class="${ID}-top" data-at="ex">${voice('sure')}<div class="${ID}-ex"><b class="num">${d.ex[0]}</b>${arrow}<b class="num">${d.ex[1]}</b></div></div><div class="${ID}-ways"><div class="${ID}-way" data-at="his">${way(it, 0, n)}</div><div class="${c('way', 'other')}" data-at="mine">${way(it, 1, n)}</div></div></div>`; }
      return `<div class="${ID}"><div data-at="voice">${hisBubble(it, w.done ? 'sunk' : 'sure')}</div>${boardRow(it, w)}<p class="${ID}-note" data-at="note">${w.told || w.done ? '' : d.his.length > 1 ? 'You look for a third rule.' : 'You look for another rule.'}</p></div>`;
    },
    tools(it, w) {
      const d = it.data; if (pick(it)) return `<div class="${ID}-opts">${d.opts.map((n, i) => `<button class="key num${w.at === i ? ' on' : ''}" data-do="o${i}" aria-pressed="${w.at === i}" aria-label="Start with ${n}">${n}</button>`).join('')}</div>`;
      return `<div class="${ID}-build"><p class="${ID}-law">A rule counts if one of these numbers could have proved it wrong.</p>${NU.pad(w.v).replace('class="key" data-do="del"', `class="key ${ID}-erase" data-do="del"`).replace('</svg></button>', '</svg><small>Erase</small></button>')}</div>`;
    },
    toolsHeight: (it, v) => pick(it) ? 64 : v.wide ? 148 : 150,
    tap(it, w, id) {
      if (w.done || w.told) return w; if (pick(it)) { const m = /^o([0-3])$/.exec(id); return !m || +m[1] === w.at ? w : { at: +m[1] }; }
      if (/^d\d$/.test(id) && !w.old && w.v > 9) return { v: w.v, full: w.full === 1 ? 2 : 1 };      // no room for a third digit: the box shakes
      const v = NU.padTap(w.v, !!w.old, id); return v === undefined || v === w.v && !w.old ? w : { v };
    },
    main: (it, w) => pick(it) ? { label: 'Check', ready: w.at !== null, final: true, why: 'Tap one of the four starts first.' } : { label: 'Check', ready: w.v !== null, final: true, why: 'Type the next number first.' },
    value: (it, w) => pick(it) ? w.at : w.v, fill: (it, a) => pick(it) ? { at: a } : { v: a, old: true },
    judge(it, a) { const d = it.data; if (a === null || a === undefined) return { right: false }; if (pick(it)) return { right: d.opts[a] !== undefined && doStep(d.his, d.opts[a]) !== doStep(d.mine, d.opts[a]) }; return { right: nexts(d.row).has(a) && !d.his.some(h => nextOf(d.row, h) === a) }; },
    keys: it => pick(it) ? { 1: 'o0', 2: 'o1', 3: 'o2', 4: 'o3' } : NU.padKeys(),

    run(it, a) {
      const d = it.data, right = this.judge(it, a).right, st = [];
      if (pick(it)) {
        const [x, y] = d.ex, n = d.opts[a], ex = (r, s) => `<small>${r === d.his ? 'The Voice' : 'The other rule'}</small><p>${cap(sayStep(r))}.</p><div class="${ID}-out"><b class="num">${x}</b>${arrow}<b class="num ${ID}-res">${y}</b>${s}</div>`;
        st.push({ at: 'his', show: ex(d.his, TICK), ok: true, t: 0 }, { at: 'mine', show: ex(d.mine, TICK), ok: true, t: 0 }, { at: 'his', show: way(it, 0, n), ok: true, t: 1 }, { at: 'mine', show: way(it, 1, n), ok: true, t: 1 }, { at: 'his', show: way(it, 0, n, { res: true }), ok: true, t: 2 }, { at: 'mine', show: way(it, 1, n, { res: true }), ok: right, t: 3 });
        return right ? { end: 'right', say: d.win, steps: st } : { end: 'breaks', say: `Both make ${doStep(d.his, n)} from ${n}. This start can’t decide.`, steps: st };
      }
      const t = d.row, x = t.concat(a), show = (r, tail) => x.forEach((v, i) => st.push({ at: i < t.length ? 'n' + i : 'mine', show: inner(v, { tag: r.tag(i), tick: tail !== i, cross: tail === i }), ok: tail !== i, t: 'n' + i }));
      if (right) { const r = nexts(t).get(a); show({ tag: i => R[r.id].tag(x, i, r.p) }); st.push({ at: 'voice', show: hisBubble(it, 'sunk'), ok: true, t: 'end' }, { at: 'note', show: '&nbsp;', ok: true, t: 'end' }); return { end: 'right', say: `${cap(r.tell)}. That fits as well.`, steps: st, work: { v: a, done: true, show: { id: r.id, p: r.p } } }; }
      const own = d.his.find(h => nextOf(t, h) === a); if (own) return { end: 'breaks', say: 'That is the Voice’s own number. Find another one.', steps: [{ at: 'mine', show: inner(a, { cross: true }), ok: false }] };
      const thin = explain(t).find(r => r.checks < 1 && r.next === a), q = thin ? null : behind(t, a);
      if (thin) return { end: 'breaks', say: `“${cap(thin.tell)}”? No number here could have said no.`, steps: [{ at: 'mine', show: inner(a, { cross: true }), ok: false }] };
      if (q) { for (let i = t.length; i >= q.stop; i--) st.push({ at: i < t.length ? 'n' + i : 'mine', show: inner(x[i], { tag: q.tag(i), tick: i !== q.stop, cross: i === q.stop }), ok: i !== q.stop, t: 'n' + i }); return { end: 'breaks', say: `“${cap(q.tell)}”? The ${x[q.stop]} says no.`, steps: st }; }
      return { end: 'breaks', say: `I know no rule that goes on with ${a}.`, steps: [{ at: 'mine', show: inner(a, { cross: true }), ok: false }] };
    },
    tell(it) { const r = this.run(it, it.answer, null); return { say: it.data.why, steps: r.steps, work: pick(it) ? { at: it.answer } : { v: it.answer, told: true, show: r.work.show } }; },
    refuted(it, a) { if (this.judge(it, a).right) return null; if (pick(it)) return { at: 'mine' }; const s = this.run(it, a).steps; return { at: last(s).at }; },
    why: it => it.data.why,
    words(it, w) { const d = it.data; if (pick(it)) return `One step is shown: ${d.ex[0]} becomes ${d.ex[1]}. The Voice says: ${sayStep(d.his)}. The other rule: ${sayStep(d.mine)}. Four starts: ${d.opts.join(', ')}. ${w.at === null ? 'None chosen yet.' : `Chosen: ${d.opts[w.at]}.`}`; return `A row of numbers: ${d.row.join(', ')}. The Voice says: ${d.his.map(h => `${tellOf(h)}, next comes ${nextOf(d.row, h)}`).join('; ')}. Your next number: ${w.v === null ? 'none yet' : w.v}.`; },
    looks: it => pick(it) ? [{ at: 0 }] : [{ v: 7 }, Object.assign(P.fill(it, it.answer), { done: true })],
    thumb(it, box) { const d = it.data, l = pick(it) ? [d.opts[it.answer]] : d.row.slice(-3), a = pick(it) ? doStep(d.his, l[0]) : nextOf(d.row, d.his[0]), b = pick(it) ? doStep(d.mine, l[0]) : it.answer, x0 = 86; return `<svg viewBox="0 0 160 72" width="${box.w}" height="${box.h}" aria-hidden="true">${l.map((v, i) => `<text x="${f1(x0 - 14 - (l.length - 1 - i) * 27)}" y="42" text-anchor="middle" font-size="17" font-weight="700">${v}</text>`).join('')}<path d="M${x0} 36l24-16M${x0} 36l24 16" fill="none" stroke="currentColor" stroke-width="2"/><text x="118" y="25" font-size="17" font-weight="700">${a}</text><text x="118" y="60" font-size="17" font-weight="700" style="fill:var(--mark)">${b}</text></svg>`; }
  });
})();
