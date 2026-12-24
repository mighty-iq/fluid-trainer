/* Copycats, a visitor: met once, never trained. Six pupils wrote a row of six signs each, the right row stands on top. A copy keeps every mistake of the row it came from and adds one: who copied whom?
   item.data   { key, rows: { name: six signs }, who, chain, why }      signs: o circle, t triangle, s square, d diamond, x cross. chain false: whose row did `who` copy? true: who began the chain that ends with `who`?
   work        { pick: null | name, told }   told: the solution plays, nothing can be tapped */
(function () {
  'use strict';
  const TR = globalThis.TR, N = ['Ada', 'Ben', 'Cal', 'Dot', 'Eli', 'Fay'], SIGN = { o: 'circle', t: 'triangle', s: 'square', d: 'diamond', x: 'cross' }, PLACE = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth'], NUM = ['no', 'one', 'two', 'three', 'four', 'five', 'six'];

  /* ---------- the rule: a source has every mistake of the copy but one (the same wrong sign in the same place), and no other ---------- */
  const wrong = (d, n) => [...d.rows[n]].map((s, i) => s === d.key[i] ? -1 : i).filter(i => i >= 0), same = (d, a, b, i) => d.rows[a][i] === d.rows[b][i];
  const source = (d, n) => N.find(m => m !== n && wrong(d, m).length === wrong(d, n).length - 1 && wrong(d, m).every(i => same(d, m, n, i))) || null;
  /** From one pupil back to the one who began: [n, whose row n copied, …]. */
  const back = (d, n) => { const out = [n]; for (let s; (s = source(d, out[out.length - 1]));) out.push(s); return out; };
  /** The whole line of copies through `who`, the first row on top. */
  const line = d => { const out = back(d, d.who).reverse(); for (let s; (s = N.find(m => source(d, m) === out[out.length - 1]));) out.push(s); return out; };
  const answerOf = d => { const b = back(d, d.who); return d.chain ? b[b.length - 1] : b[1]; };

  /* ---------- the eight puzzles, the same for everybody ---------- */
  const task = (key, rows, who, chain, answer, why) => () => ({ ask: chain ? `Each copy added one mistake. Who began the chain that ends with ${who}?` : `Whose row did ${who} copy before adding one more mistake?`, retry: false, data: { key, rows: Object.fromEntries(rows.split(' ').map((r, i) => [N[i], r])), who, chain, why }, answer });
  const TASKS = {
    v1: task('otsdxo', 'ossdxo otsoxx ossdoo ttsdxo otxdxo dtodxo', 'Cal', false, 'Ada', 'A copy keeps the mistakes of the row it came from. Cal has Ada’s one mistake, and one more.'),
    v2: task('xdotss', 'dootss sdoxsd xdotts sdoxss xddoss xdoxss', 'Dot', false, 'Fay', 'Ben has both of Dot’s mistakes and one more, so Ben copied Dot. Dot has Fay’s one mistake and one more.'),
    v3: task('toxsdo', 'txxsdt tdosdt todsoo toxsdt tdxsdt xdosdt', 'Ben', false, 'Eli', 'Ada and Eli are wrong in the same two places. But only Eli wrote the same wrong signs there as Ben.'),
    v4: task('sxdtoo', 'dxtxoo dxdxoo dxdooo dxdtoo dxxoos dxxooo', 'Fay', false, 'Cal', 'Everybody has the first mistake, so it tells nothing. The wrong circle does: Cal and Eli have it, but Eli has more than Fay.'),
    v5: task('dsotxt', 'dsotxx tootst tsdtst tsotst tooxst ddooxt', 'Eli', true, 'Dot', 'Eli copied Ben, and Ben copied Dot. Nobody has just one of Dot’s two mistakes, so Dot made both alone.'),
    v6: task('tsxods', 'ssoodd sxootd ssootd tsxtds tsdtds tsoodd', 'Ben', true, 'Fay', 'Ben, Cal, Ada, Fay: five mistakes, four, three, two, and always the same ones. Nobody has just one of Fay’s two.'),
    v7: task('osdxto', 'xtsstd osdoto otdsto xtdstd otdstd dtdstd', 'Ada', true, 'Cal', 'Dot and Fay are wrong in the same four places, but only Dot has Ada’s signs there. Before Dot came Eli, before Eli Cal.'),
    v8: task('dxsoto', 'oxsoso dxtoto ddsoto ddsott dxsxtd dxtodo', 'Fay', false, 'Ben', 'Ada is wrong in the fifth place too, but with another sign. Ben’s one mistake is in Fay’s row with the same sign.')
  };

  /* ---------- the picture, in units ---------- */
  const W = 316, NAME = 62, CELL = 40, ROW = 46, TOP = 50, H = TOP + 6 * ROW, cx = i => NAME + 6 + CELL * (i + 0.5), top = k => TOP + k * ROW;
  const DRAW = { o: '<circle r="9.8"/>', t: '<path d="M0-10.500 11 8.500H-11z"/>', s: '<path d="M-9-9H9V9H-9z"/>', d: '<path d="M0-12 11.500 0 0 12-11.500 0z"/>', x: '<path d="M-8.500-8.500 8.500 8.500M8.500-8.500-8.500 8.500"/>' };
  const sign = (s, x, y) => `<g class="vcopy-sign" transform="translate(${x} ${y})">${DRAW[s]}</g>`, wave = (x, y) => `<path class="vcopy-wave" d="M${x - 10} ${y}q2.500-4.500 5 0t5 0t5 0t5 0"/>`;
  const at = (n, k, cls, inner) => `<g data-k="${n}${cls.split(' ')[0]}" class="${cls}" transform="translate(0 ${top(k)})">${inner}</g>`, frame = `<rect class="vcopy-strip" x="1.500" y="1.500" width="${W - 3}" height="${ROW - 5}" rx="9"/>`, BRACKET = `<path class="vcopy-bracket" d="M11 1.500H8q-6.500 0-6.500 6.500v${ROW - 18}q0 6.500 6.500 6.500h3M${W - 11} 1.500h3q6.500 0 6.500 6.500v${ROW - 18}q0 6.500-6.500 6.500h-3"/>`;
  /** The right row and the six others. order: the names from the top · look(name) → 'on' chosen, 'asked' in brackets, 'pale', 'ok', 'bad' · bands: [[place, from row, to row, first made there]] */
  function board(d, order, look, bands) {
    const bare = n => bands && !/pale/.test(look(n)), y = k => top(k) + 19.500, beads = (bands || []).map(([i, a, b, born]) => `<rect class="vcopy-band" x="${cx(i) - 15}" y="${y(a) - 15.500}" width="30" height="${(b - a) * ROW + 31}" rx="10"/>${born ? `<rect class="vcopy-born" x="${cx(i) - 15}" y="${y(a) - 15.500}" width="30" height="31" rx="10"/>` : ''}`).join('');
    return `<svg viewBox="0 0 ${W} ${H}" aria-hidden="true"><g class="vcopy-key"><rect x="1.500" y="1.500" width="${W - 3}" height="37" rx="9"/><text x="14" y="26">Right</text>${[...d.key].map((s, i) => sign(s, cx(i), 20)).join('')}</g>`
      + order.map((n, k) => at(n, k, 'vcopy-row ' + look(n), frame)).join('') + beads
      + order.map((n, k) => at(n, k, 'vcopy-signs ' + look(n), (/asked/.test(look(n)) ? BRACKET : '') + `<text x="14" y="26">${n}</text>` + [...d.rows[n]].map((s, i) => sign(s, cx(i), bare(n) ? 19.5 : 17.5) + (!bare(n) && s !== d.key[i] ? wave(cx(i), 34.5) : '')).join(''))).join('') + '</svg>';
  }
  const plain = (d, pick, say) => board(d, N, n => n === d.who ? 'asked' : n === pick ? say || 'on' : '');
  function plate(item, w, box) {
    const d = item.data, k = Math.min(box.w / W, Math.max(box.h, 250) / H, 1.7);
    return `<div class="vcopy" style="width:${Math.floor(W * k)}px;height:${Math.floor(H * k)}px"><div data-at="board">${plain(d, w.pick)}</div>${N.map((n, i) => n === d.who || w.told ? '' : `<button class="vcopy-btn" data-do="r${n}" tabindex="${n === (w.pick || N.find(m => m !== d.who)) ? 0 : -1}" aria-pressed="${w.pick === n}" aria-label="${read(d, n)}" style="top:${(100 * top(i) / H).toFixed(2)}%;height:${(100 * ROW / H).toFixed(2)}%"></button>`).join('')}</div>`;
  }
  const read = (d, n) => n + ': ' + [...(d.rows[n] || d.key)].map((s, i) => (n !== 'Right' && s !== d.key[i] ? 'wrong ' : '') + SIGN[s]).join(', ');

  /* ---------- the solution: the rows go into the order in which they were copied, and every mistake runs down from the row where it was first made ---------- */
  function tell(item) {
    const d = item.data, L = line(d), order = L.concat(N.filter(n => !L.includes(n))), from = L.indexOf(d.who), to = L.indexOf(answerOf(d)), born = (i, k) => !k || !wrong(d, L[k - 1]).includes(i);
    /** The rows a to b joined by bands; a band begins with a ring where its mistake was first made. First the rows alone find their places. */
    const view = (a, b, done) => ({ at: 'board', show: board(d, order, n => !L.includes(n) ? 'pale' : (n === d.who ? 'asked ' : '') + (done && n === answerOf(d) ? 'ok' : ''), L.slice(a, b + 1).flatMap((n, j) => wrong(d, n).filter(i => !j || born(i, a + j)).map(i => [i, a + j, b, born(i, a + j)]))), ok: true });
    const steps = [view(from, from - 1), view(from, from)]; for (let k = from - 1; k >= to; k--) steps.push(view(k, from, k === to)); if (to > 0 || from < L.length - 1) steps.push(view(0, L.length - 1, true));
    return { say: d.why, steps, work: { pick: null, told: true } };
  }

  /* ---------- what is wrong with another pupil ---------- */
  /** The first mistake of n that the asked row hasn't got. */
  const odd = (d, n) => wrong(d, n).find(i => !same(d, n, d.who, i));
  function flaw(d, n) {
    const i = odd(d, n), a = wrong(d, n).length, b = wrong(d, d.who).length;
    if (i !== undefined) return `${n}’s wrong ${SIGN[d.rows[n][i]]} in the ${PLACE[i]} place isn’t in ${d.who}’s row.`;
    if (a > b) return `${n} has all of ${d.who}’s mistakes and one more: the other way round.`;
    return d.chain ? `${n} copied ${source(d, n)}, so the chain began earlier.` : `${n} has only ${NUM[a]} of ${d.who}’s ${NUM[b]} mistakes.`;
  }

  TR.place({
    id: 'vcopy', name: 'Copycats', version: 1, visitor: true, ideas: [], script: TASKS,
    how: 'The top row is right, and a wavy line marks every wrong sign in the other rows. Tap the row of the pupil you mean, then tap That one.',
    levels: ['one', 'two', 'three', 'four', 'five', 'six'],
    start: () => ({ pick: null }), plate, tools: () => '', toolsHeight: () => 44,
    tap(item, w, id) { const n = /^r([A-Z][a-z]+)$/.exec(id); return n && item.data.rows[n[1]] && n[1] !== item.data.who && n[1] !== w.pick ? { pick: n[1] } : w; },
    main: (item, w) => ({ label: 'That one', ready: w.pick !== null, final: true, why: 'Tap the row of a pupil first.' }),
    value: (item, w) => w.pick, fill: (item, a) => ({ pick: a }), judge: (item, a) => ({ right: a === answerOf(item.data) }),
    /* the first letter of a name, or the arrows from row to row */
    keys(item, w, now) {
      const can = N.filter(n => n !== item.data.who), k = can.indexOf((now || '').slice(1)), out = Object.fromEntries(can.map(n => [n[0].toLowerCase(), 'r' + n]));
      out.ArrowDown = '>r' + can[Math.min(can.length - 1, k + 1)]; out.ArrowUp = '>r' + can[Math.max(0, k < 0 ? 0 : k - 1)]; return out;
    },
    run(item, a) {
      const d = item.data; if (a === answerOf(d)) return { end: 'right', say: d.chain ? `Yes: the chain goes back to ${a}.` : `Yes: ${d.who}’s row is ${a}’s plus one mistake.`, steps: tell(item).steps, work: { pick: a } };
      return { end: 'breaks', say: flaw(d, a), steps: [{ at: 'board', show: plain(d, a, 'bad'), ok: false }] };
    },
    tell, refuted: (item, a) => a === answerOf(item.data) ? null : { at: 'board' }, why: item => item.data.why,
    words(item, w) { const d = item.data; return `${read(d, 'Right')}. ${N.map(n => read(d, n)).join('. ')}. Asked about: ${d.who}.${w.pick ? ` Chosen: ${w.pick}.` : ''}`; },
    looks: () => N.map(n => ({ pick: n })).slice(0, 2),
    /* the line of copies: a dot for every sign, a band for every mistake */
    thumb(item, box) {
      const d = item.data, L = line(d), y = k => 14 + k * (L.length > 1 ? Math.min(28, 84 / (L.length - 1)) : 0), x = i => 14 + i * 22;
      return `<svg viewBox="0 0 138 ${y(L.length - 1) + 14}" width="${box.w}" height="${box.h}" aria-hidden="true">${L.flatMap((n, k) => wrong(d, n).filter(i => !k || !wrong(d, L[k - 1]).includes(i)).map(i => `<rect class="vcopy-band" x="${x(i) - 8}" y="${y(k) - 8}" width="16" height="${y(L.length - 1) - y(k) + 16}" rx="7"/>`)).join('')}${L.map((n, k) => [...d.rows[n]].map((s, i) => `<circle class="vcopy-dot${s === d.key[i] ? '' : ' no'}" cx="${x(i)}" cy="${y(k)}" r="${s === d.key[i] ? 2.6 : 4}"/>`).join('')).join('')}</svg>`;
    },
    /* the picture on the first page: one cat writes, the other looks over */
    cover() {
      const HEAD = 'M-34-4-31-37q1-4 5-2L-10-27q10-3 20 0L26-39q4-2 5 2l3 33q2 33-34 33T-34-4z', eyes = cls => `<ellipse class="vcopy-white" cx="-14" cy="-2" rx="9" ry="10"/><ellipse class="vcopy-white" cx="14" cy="-2" rx="9" ry="10"/><g class="${cls}"><circle class="vcopy-pupil" cx="-14" cy="0" r="4.800"/><circle class="vcopy-pupil" cx="14" cy="0" r="4.800"/></g>`, face = '<path class="vcopy-nose" d="M-4 10h8l-4 5z"/><path class="vcopy-hair" d="M-20 13l-24-4M-20 18l-23 4M20 13l24-4M20 18l23 4"/>';
      const sheet = (x, s) => `<g transform="translate(${x} 142)"><rect class="vcopy-paper" x="-52" y="-2" width="104" height="48" rx="7"/>${[...s].map((c, i) => `<g class="vcopy-sign" transform="translate(${-32 + 32 * i} 21) scale(.95)">${DRAW[c]}</g>`).join('')}</g>`;
      return `<svg viewBox="0 0 300 196" aria-hidden="true"><g transform="translate(84 74)"><path class="vcopy-cat" d="M-36 66q0-40 36-40t36 40z"/><path class="vcopy-cat" d="${HEAD}"/>${eyes('vcopy-down')}${face}</g><g class="vcopy-ginger" transform="translate(214 72) rotate(-7)"><path class="vcopy-cat" d="M-36 66q0-40 36-40t36 40z"/><path class="vcopy-cat" d="${HEAD}"/><path class="vcopy-stripe" d="M-7-26v9M0-27v12M7-26v9M-33 8h8M-32 16h7M33 8h-8M32 16h-7"/>${eyes('vcopy-peek')}${face}</g><path class="vcopy-desk" d="M4 134H296"/>${sheet(82, 'dtx')}${sheet(214, 'dtx')}<path class="vcopy-pencil" d="M122 148l20-26"/></svg>`;
    },
    rule: { wrong, source, back, line, answerOf }
  });
})();
