/* Copycats, a visitor: met once, never trained. Six pupils wrote a row of six signs each, the right row stands on top. A copy keeps every mistake of the row it came from and adds one: who copied whom?
   item.data   { key, rows: { name: six signs }, want, who: [names], why }      signs: o circle, t triangle, s square, d diamond, x cross
               want 'copy': whose row did who[0] copy? · 'chain': with whose row did the chain to who[0] begin? · 'both': to whose row do both go back? · 'alone': five make a chain, who is the sixth?
   work        { pick: null | name, told }   told: the solution plays, nothing can be tapped */
(function () {
  'use strict';
  const TR = globalThis.TR, N = ['Ada', 'Ben', 'Cal', 'Dan', 'Eli', 'Fay'], SIGN = { o: 'circle', t: 'triangle', s: 'square', d: 'diamond', x: 'cross' }, PLACE = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth'], NUM = ['no', 'one', 'two', 'three', 'four', 'five', 'six'];

  /* ---------- the rule: a source has every mistake of the copy but one (the same wrong sign in the same place), and no other ---------- */
  const wrong = (d, n) => [...d.rows[n]].map((s, i) => s === d.key[i] ? -1 : i).filter(i => i >= 0), same = (d, a, b, i) => d.rows[a][i] === d.rows[b][i];
  const source = (d, n) => N.find(m => m !== n && wrong(d, m).length === wrong(d, n).length - 1 && wrong(d, m).every(i => same(d, m, n, i))) || null;
  /** From one pupil back to the one who began: [n, whose row n copied, …]. */
  const back = (d, n) => { const out = [n]; for (let s; (s = source(d, out[out.length - 1]));) out.push(s); return out; };
  const kids = (d, n) => N.filter(m => source(d, m) === n), alone = d => N.find(n => !source(d, n) && !kids(d, n).length);
  const answerOf = d => { const b = d.who.map(n => back(d, n)); return d.want === 'alone' ? alone(d) : d.want === 'both' ? b[0].find(n => b[1].includes(n)) : d.want === 'chain' ? b[0][b[0].length - 1] : b[0][1]; };
  /** The rows of the solution, every source above its copies: the whole line through `who`, both branches, or the chain and then the one who isn't in it. */
  const line = d => {
    const down = n => [n].concat(kids(d, n).flatMap(down)), first = d.want === 'alone' ? N.find(n => n !== alone(d) && !source(d, n)) : d.want === 'both' ? answerOf(d) : back(d, d.who[0]).pop();
    if (d.want === 'both') return down(first).filter(n => d.who.some(w => back(d, w).includes(n))); if (d.want === 'alone') return down(first).concat(alone(d));
    const out = back(d, d.who[0]).reverse(); for (let k; (k = kids(d, out[out.length - 1])[0]);) out.push(k); return out;
  };

  /* ---------- the eight puzzles, the same for everybody ---------- */
  const QUESTION = { copy: w => `Every copy adds one mistake. Whose row did ${w[0]} copy?`, chain: w => `Every copy adds one mistake. With whose row did the chain to ${w[0]} begin?`, both: w => `Every copy adds one mistake. ${w[0]} and ${w[1]} go back to the same row. Whose?`, alone: () => 'Every copy adds one mistake. Five make a chain, the sixth worked alone. Who?' };
  const task = (want, who, key, rows, answer, why) => () => ({ ask: QUESTION[want](who.split(' ')), retry: false, data: { key, rows: Object.fromEntries(rows.split(' ').map((r, i) => [N[i], r])), want, who: who ? who.split(' ') : [], why }, answer });
  const TASKS = {
    v1: task('copy', 'Cal', 'otsdxo', 'ossdxo otsoxx ossdoo ttsdxo otxdxo dtodxo', 'Ada', 'A copy keeps the mistakes of the row it came from. Cal has Ada’s one mistake, and one more.'),
    v2: task('copy', 'Dan', 'xdotss', 'ddotss sdoxsd xdotts sdoxss xddoss xdoxss', 'Fay', 'Ben has both of Dan’s mistakes and one more, so Ben copied Dan. Dan has Fay’s one mistake and one more.'),
    v3: task('copy', 'Ben', 'toxsdo', 'txxsdt tdosdt todsdx toxsdt tdxsdt xdosdt', 'Eli', 'Ada and Eli are wrong in the same two places. But only Eli wrote the same wrong signs there as Ben.'),
    v4: task('copy', 'Dan', 'ostxds', 'dsdxds sdtxds ostxds odtxds sdtxss ostods', 'Cal', 'Dan has one mistake, so the row before had none: that is Cal’s. Ben and Eli have Dan’s mistake and more, so they came later.'),
    v5: task('chain', 'Eli', 'dsotxt', 'osotxt tootst tsdtst tsotst tooxst ddooxt', 'Dan', 'Eli copied Ben, and Ben copied Dan. Ada is wrong in the first place too, but with another sign, so Dan copied nobody.'),
    v6: task('alone', '', 'odotxs', 'osxoxt xsxost osooxs osxost odosxs osxoxs', 'Eli', 'The wavy lines go from one to six, like one long chain. But Eli has a square where the others have a circle.'),
    v7: task('both', 'Cal Fay', 'txdxds', 'tsdxos tsdxoo tsdtos ttdxxs todxts tsoxoo', 'Ada', 'Cal and Fay share just two mistakes, and Ada has exactly these two. Dan and Eli are wrong there too, but with other signs.'),
    v8: task('copy', 'Fay', 'dxsoto', 'dxsoso dxtoto dxooto ddsott dxsxtd dxtodo', 'Ben', 'Ada and Cal are wrong in the same places as Fay, but with other signs. Only Ben’s wrong sign is in Fay’s row.')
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
  const asked = (d, n) => d.who.includes(n), can = d => N.filter(n => !asked(d, n)), plain = (d, pick, say) => board(d, N, n => asked(d, n) ? 'asked' : n === pick ? say || 'on' : '');
  function plate(item, w, box) {
    const d = item.data, k = Math.min(box.w / W, Math.max(box.h, 250) / H, 1.7);
    return `<div class="vcopy" style="width:${Math.floor(W * k)}px;height:${Math.floor(H * k)}px"><div data-at="board">${plain(d, w.pick)}</div>${N.map((n, i) => asked(d, n) || w.told ? '' : `<button class="vcopy-btn" data-do="r${n}" tabindex="${n === (w.pick || can(d)[0]) ? 0 : -1}" aria-pressed="${w.pick === n}" aria-label="${read(d, n)}" style="top:${(100 * top(i) / H).toFixed(2)}%;height:${(100 * ROW / H).toFixed(2)}%"></button>`).join('')}</div>`;
  }
  const read = (d, n) => n + ': ' + [...(d.rows[n] || d.key)].map((s, i) => (n !== 'Right' && s !== d.key[i] ? 'wrong ' : '') + SIGN[s]).join(', ');

  /* ---------- the solution: the rows go into the order in which they were copied, and every mistake runs down from the row where it was first made ---------- */
  function tell(item) {
    const d = item.data, L = line(d), order = L.concat(N.filter(n => !L.includes(n))), a = answerOf(d), all = L.map((_, k) => k), has = (k, i, m) => L[k] && d.rows[L[k]][i] === d.rows[m][i];
    /** The rows in `on` with their mistakes: one band runs through all neighbours that share it, and begins with a ring where the mistake was first made. First the rows alone find their places. */
    const view = (on, done) => ({ at: 'board', show: board(d, order, n => !L.includes(n) ? 'pale' : (asked(d, n) ? 'asked ' : '') + (done && n === a ? 'ok' : ''), on.flatMap(k => wrong(d, L[k]).filter(i => !(on.includes(k - 1) && has(k - 1, i, L[k]))).map(i => { let b = k; while (on.includes(b + 1) && has(b + 1, i, L[k])) b++; const from = source(d, L[k]); return [i, k, b, !from || d.rows[from][i] !== d.rows[L[k]][i]]; }))), ok: true });
    const steps = [view([])], at = d.who.map(n => L.indexOf(n));
    if (d.want === 'alone') for (let k = 1; k < 5; k++) steps.push(view(all.slice(0, k + 1)));
    else if (d.want === 'both') steps.push(view(at), view(all.filter(k => k)));
    else for (let k = at[0]; k >= L.indexOf(a); k--) steps.push(view(all.slice(k, at[0] + 1), k === L.indexOf(a)));
    if (d.want === 'alone' || d.want === 'both' || at[0] - L.indexOf(a) < L.length - 1) steps.push(view(all, true));
    return { say: d.why, steps, work: { pick: null, told: true } };
  }

  /* ---------- what is wrong with another pupil ---------- */
  function flaw(d, n) {
    if (d.want === 'alone') return source(d, n) ? `${n} copied ${source(d, n)}, so ${n} is in the chain.` : `${kids(d, n)[0]} copied ${n}, so ${n} is in the chain.`;
    const odd = who => wrong(d, n).find(i => !same(d, n, who, i)), w = d.who.find(x => odd(x) !== undefined), a = wrong(d, n).length, b = wrong(d, d.who[0]).length;
    if (w) return `${n}’s wrong ${SIGN[d.rows[n][odd(w)]]} in the ${PLACE[odd(w)]} place isn’t in ${w}’s row.`;
    return d.want === 'chain' ? `${n} copied ${source(d, n)}, so the chain began earlier.` : `${n} has only ${NUM[a]} of ${d.who[0]}’s ${NUM[b]} mistakes.`;
  }

  TR.place({
    id: 'vcopy', name: 'Copycats', version: 1, visitor: true, ideas: [], script: TASKS,
    how: 'The top row is right, and a wavy line marks every wrong sign in the other rows. Tap the row of the pupil you mean, then tap “That one”.',
    levels: ['one', 'two', 'three', 'four', 'five', 'six'],
    start: () => ({ pick: null }), plate, tools: () => '', toolsHeight: () => 44,
    tap(item, w, id) { const n = /^r([A-Z][a-z]+)$/.exec(id); return n && can(item.data).includes(n[1]) && n[1] !== w.pick ? { pick: n[1] } : w; },
    main: (item, w) => ({ label: 'That one', ready: w.pick !== null, final: true, why: 'Tap the row of a pupil first.' }),
    value: (item, w) => w.pick, fill: (item, a) => ({ pick: a }), judge: (item, a) => ({ right: a === answerOf(item.data) }),
    /* the first letter of a name, or the arrows from row to row */
    keys(item, w, now) {
      const l = can(item.data), k = l.indexOf((now || '').slice(1)), out = Object.fromEntries(l.map(n => [n[0].toLowerCase(), 'r' + n]));
      out.ArrowDown = '>r' + l[Math.min(l.length - 1, k + 1)]; out.ArrowUp = '>r' + l[Math.max(0, k < 0 ? 0 : k - 1)];
      if (w.pick && now === 'r' + w.pick) out.Enter = out[' '] = 'main';      // a second Enter on the chosen row is That one
      return out;
    },
    run(item, a) {
      const d = item.data; if (a === answerOf(d)) return { end: 'right', say: { copy: `Yes: ${d.who[0]}’s row is ${a}’s plus one mistake.`, chain: `Yes: the chain goes back to ${a}.`, both: `Yes: ${d.who[0]} and ${d.who[1]} both go back to ${a}.`, alone: `Yes: ${a}’s mistake is in no other row.` }[d.want], steps: tell(item).steps, work: { pick: a } };
      return { end: 'breaks', say: flaw(d, a), steps: [{ at: 'board', show: plain(d, a, 'bad'), ok: false }] };
    },
    tell, refuted: (item, a) => a === answerOf(item.data) ? null : { at: 'board' }, why: item => item.data.why,
    words(item, w) { const d = item.data; return `${read(d, 'Right')}. ${N.map(n => read(d, n)).join('. ')}. ${d.who.length ? `Asked about: ${d.who.join(' and ')}.` : ''}${w.pick ? ` Chosen: ${w.pick}.` : ''}`; },
    looks: item => can(item.data).slice(0, 2).map(n => ({ pick: n })),
    /* the line of copies: a dot for every sign, a band for every mistake */
    thumb(item, box) {
      const d = item.data, L = line(d), y = k => 14 + k * (L.length > 1 ? Math.min(28, 84 / (L.length - 1)) : 0), x = i => 14 + i * 22;
      return `<svg viewBox="0 0 138 ${y(L.length - 1) + 14}" width="${box.w}" height="${box.h}" aria-hidden="true">${L.flatMap((n, k) => wrong(d, n).filter(i => !k || d.rows[L[k - 1]][i] !== d.rows[n][i]).map(i => { let b = k; while (L[b + 1] && d.rows[L[b + 1]][i] === d.rows[n][i]) b++; return `<rect class="vcopy-band" x="${x(i) - 8}" y="${y(k) - 8}" width="16" height="${y(b) - y(k) + 16}" rx="7"/>`; })).join('')}${L.map((n, k) => [...d.rows[n]].map((s, i) => `<circle class="vcopy-dot${s === d.key[i] ? '' : ' no'}" cx="${x(i)}" cy="${y(k)}" r="${s === d.key[i] ? 2.6 : 4}"/>`).join('')).join('')}</svg>`;
    },
    /* the picture on the first page: one cat writes, the other looks over */
    cover() {
      const HEAD = 'M-34-4-31-37q1-4 5-2L-10-27q10-3 20 0L26-39q4-2 5 2l3 33q2 33-34 33T-34-4z', eyes = cls => `<ellipse class="vcopy-white" cx="-14" cy="-2" rx="9" ry="10"/><ellipse class="vcopy-white" cx="14" cy="-2" rx="9" ry="10"/><g class="${cls}"><circle class="vcopy-pupil" cx="-14" cy="0" r="4.800"/><circle class="vcopy-pupil" cx="14" cy="0" r="4.800"/></g>`, face = '<path class="vcopy-nose" d="M-4 10h8l-4 5z"/><path class="vcopy-hair" d="M-20 13l-24-4M-20 18l-23 4M20 13l24-4M20 18l23 4"/>';
      const sheet = (x, s) => `<g transform="translate(${x} 142)"><rect class="vcopy-paper" x="-52" y="-2" width="104" height="48" rx="7"/>${[...s].map((c, i) => `<g class="vcopy-sign" transform="translate(${-32 + 32 * i} 21) scale(.95)">${DRAW[c]}</g>`).join('')}</g>`;
      return `<svg viewBox="0 0 300 196" aria-hidden="true"><g transform="translate(84 74)"><path class="vcopy-cat" d="M-36 66q0-40 36-40t36 40z"/><path class="vcopy-cat" d="${HEAD}"/>${eyes('vcopy-down')}${face}</g><g class="vcopy-ginger" transform="translate(214 72) rotate(-7)"><path class="vcopy-cat" d="M-36 66q0-40 36-40t36 40z"/><path class="vcopy-cat" d="${HEAD}"/><path class="vcopy-stripe" d="M-7-26v9M0-27v12M7-26v9M-33 8h8M-32 16h7M33 8h-8M32 16h-7"/>${eyes('vcopy-peek')}${face}</g><path class="vcopy-desk" d="M4 134H296"/>${sheet(82, 'dtx')}${sheet(214, 'dtx')}<path class="vcopy-pencil" d="M122 148l20-26"/></svg>`;
    },
    rule: { wrong, source, back, kids, line, answerOf }
  });
})();
