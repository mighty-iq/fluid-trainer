/* A type that exists only in tests: a row of dots doubles; how many come out? It shows every function of the contract at its smallest. */
(function () {
  'use strict';
  const TR = globalThis.TR;
  TR.registry.push({ id: 'dummy', place: 'dummy', world: '', region: 'next', kind: 99, role: 'solver', laws: [], secs: [5, 9, 15], status: 'live' });
  const dots = (n, x, key) => Array.from({ length: n }, (_, i) => `<circle ${key ? `data-k="${key}${i}"` : ''} cx="${14 + i * 18}" cy="16" r="6" fill="currentColor"/>`).join('');
  const row = (a, b, i) => `<div data-at="r${i}" class="dummy-row"><svg width="${b.w - 40}" height="32" viewBox="0 0 ${b.w - 40} 32">${dots(a[0])}<text x="100" y="21">→</text><g transform="translate(120 0)">${dots(a[1], 0, 'r' + i)}</g></svg></div>`;
  const rule = (k, n) => k === 'double' ? n * 2 : n + 2;
  TR.place({
    id: 'dummy', name: 'Dummy', version: 1, how: 'Tap a number, then tap Check. It is only here for tests.',
    levels: ['a', 'b', 'c', 'd', 'e', 'f'],
    ideas: [{ id: 'double', lv: [1, 12], say: 'twice as many', draw(r) { const x = r.range(3, 4), pairs = [[2, 4], [1, 2]]; return { ask: 'How many dots come out here?', data: { pairs: pairs, x }, answer: x * 2, trap: { move: 'fits', answer: x + 2 } }; } }],
    script: { easy: () => ({ ask: 'How many dots come out here?', data: { pairs: [[2, 4], [1, 2]], x: 3 }, answer: 6 }) },
    controls: () => ({ ask: 'How many dots come out here?', data: { pairs: [[1, 2]], x: 1 }, answer: 2, guide: [{ say: 'Two come out. Tap 2.', at: 'n2' }, { say: 'Now set it.', at: 'main' }] }),
    start: () => ({ n: null }),
    plate: (it, w, b) => it.data.pairs.map((p, i) => row(p, b, i)).join('') + `<div data-at="q"><svg width="${b.w - 40}" height="32" viewBox="0 0 ${b.w - 40} 32">${dots(it.data.x)}<text x="100" y="21">→</text><g transform="translate(120 0)">${w.n ? dots(w.n, 0, 'q') : '<text x="6" y="22">?</text>'}</g></svg></div>`,
    tools: (it, w) => `<div style="display:flex;gap:6px;flex-wrap:wrap">${[1, 2, 3, 4, 5, 6, 7, 8].map(n => `<button class="key${w.n === n ? ' on' : ''}" data-do="n${n}">${n}</button>`).join('')}</div>`,
    toolsHeight: () => 104,
    tap: (it, w, id) => /^n\d$/.test(id) && +id[1] !== w.n ? { n: +id[1] } : w,
    main: (it, w) => ({ label: 'Check', ready: w.n !== null, final: true }),
    value: (it, w) => w.n, fill: (it, a) => ({ n: a }), judge: (it, a) => ({ right: a === it.answer }),
    run(it, a, w) {
      const b = { w: 340 }; if (a === it.answer) return { end: 'right', say: 'Twice as many.', steps: it.data.pairs.map((p, i) => ({ at: 'r' + i, show: row(p, b, i), ok: true })), work: w };
      if (a !== it.data.x + 2) return { end: 'none', say: 'One thing about it doesn’t fit.', steps: [], work: w };
      return { end: 'breaks', say: 'Your rule adds two. Row 2 has only two dots.', steps: it.data.pairs.map((p, i) => ({ at: 'r' + i, show: row([p[0], rule('plus', p[0])], b, i), ok: p[0] + 2 === p[1] })), work: w };
    },
    tell(it) { return { say: this.why(it), steps: it.data.pairs.map((p, i) => ({ at: 'r' + i, show: null, ok: true })), work: { n: it.answer } }; },
    refuted: (it, a) => a === it.answer ? null : { at: 'r1' }, why: () => 'Every dot turns into two dots.', words: (it, w) => 'Rows of dots with an arrow. One dot gives two. Three dots give an unknown number.' + (w.n ? ' You say ' + w.n : ''),
    thumb: (it, b) => `<svg viewBox="0 0 160 72" width="${b.w}" height="${b.h}">${dots(4)}</svg>`
  });
})();
