/* Same rule, new things, with beads. Two to four rows of beads were all changed by one rule. The player does the same to a row of figures and lays the new row from the same figures.
   A bead has only a kind. So a rule read off beads speaks of places (the ends, the halves) or of who is like whom (like the first, alone, side by side), and the looks of the figures pull the wrong way.
   item.data { ex: [[before, after], …] rows of beads as strings of the world Strings; nx: [[before, after], …] rows of figures that are given as well; q: the row of figures;
               figs: { A: 'shape fill size' … } what the capital letters stand for (a row of figures is a string of them); keys: the letters on the keys; rule; door: id of the reading behind the wrong door; why, win }
   answer     the new row, 'CABA'        work { a: the row laid so far, at: the card that the next key changes | null, old: 1 after a miss, won }
   A rule is a rule of S.act (['turn'], ['then', …]) or one of MORE below (['doors']), or ['fork', question, rule, rule].
   P.readings(D)   everything one may read here: { id, w, say, f(row, D) → [[letter, place it came from], …] or null: silent about this row, on: 'figures' if beads can't show it at all }.
                   by: what counts as alike: the same card, or only the same shape, filling or size, or a figure that is called like a bead (a ring is a circle)
   P.build         works out the rows and throws the puzzle away if any reading fits all rows and says something else. Ideas: data/ideas/carry-strings.js
   Run, second try, main button and wording are the hill's (js/places/carry.js). */
(function () {
  'use strict';
  const TR = globalThis.TR, S = TR.worlds.strings, A = S.act, F = TR.worlds.figures, same = TR.same, cap = S.cap, ID = 'carry-strings', MOST = 6, f1 = x => String(Math.round(x * 10) / 10), range = n => Array.from({ length: n }, (_, i) => i);
  let last = { w: 336, h: 340 };                                         // the box the plate was last drawn for: a run draws into the same places

  /* ---------- rules beside those of the world Strings ----------
     x: the row as a list → list of places, in the order in which they come out; for those that change a kind [place whose look it takes, place it came from] */
  const runs = x => S.runs(x), turn = l => l.slice().reverse(), kinds = x => S.kindsOf(x), half = (x, f) => { const n = x.length, h = n >> 1, l = range(n); return f(l.slice(0, h), l.slice(h, n - h), l.slice(n - h)); };
  const pairOf = x => { const k = kinds(x).filter(v => S.count(x, v) === 2); return k.length === 1 && kinds(x).every(v => S.count(x, v) < 3) ? S.places(x, k[0]) : null; };
  const MORE = {
    doors: [3.5, 'each half turns round by itself', x => half(x, (a, m, b) => turn(a).concat(m, turn(b)))], doorsin: [4, 'each half turns round, the middle with the left', x => { const h = (x.length + 1) >> 1, l = range(x.length); return turn(l.slice(0, h)).concat(turn(l.slice(h))); }], doorsout: [4, 'each half turns round, the middle with the right', x => { const h = x.length >> 1, l = range(x.length); return turn(l.slice(0, h)).concat(turn(l.slice(h))); }],
    leftdoor: [3, 'only the left half turns round', x => half(x, (a, m, b) => turn(a).concat(m, b))], rightdoor: [3, 'only the right half turns round', x => half(x, (a, m, b) => a.concat(m, turn(b)))], inside: [3, 'all but the two ends turn round', x => { const l = range(x.length); return x.length < 3 ? l : [0].concat(turn(l.slice(1, -1)), l.length - 1); }],
    zigzag: [4, 'one from the left, one from the right, in turn', x => { const l = range(x.length), o = []; while (l.length) { o.push(l.shift()); if (l.length) o.push(l.pop()); } return o; }], zigzag2: [4, 'one from the right, one from the left, in turn', x => { const l = range(x.length), o = []; while (l.length) { o.push(l.pop()); if (l.length) o.push(l.shift()); } return o; }], lastsecond: [2.5, 'the last goes behind the first', x => { const l = range(x.length); return l.length < 3 ? l : [0, l.pop()].concat(l.slice(1)); }], secondlast: [2.5, 'the second goes to the end', x => { const l = range(x.length); return l.length < 3 ? l : [0].concat(l.slice(2), 1); }],
    halvesin: [3, 'the halves change places, the middle with the left', x => { const h = (x.length + 1) >> 1, l = range(x.length); return l.slice(h).concat(l.slice(0, h)); }], halvesout: [3, 'the halves change places, the middle with the right', x => { const h = x.length >> 1, l = range(x.length); return l.slice(h).concat(l.slice(0, h)); }],
    nomidtwo: [2.5, 'the middle leaves, one or two of them', x => { const n = x.length, h = (n - 1) >> 1; return range(n).filter(i => i < h || i >= n - h); }], lefthalf: [2.5, 'only the left half stays', x => range((x.length + 1) >> 1)], righthalf: [2.5, 'only the right half stays', x => range(x.length).slice(x.length >> 1)],
    reunion: [3.5, 'all between the two alike leave', x => { const p = pairOf(x); return p && range(x.length).filter(i => i <= p[0] || i >= p[1]); }], onlybetween: [3.5, 'only those between the two alike stay', x => { const p = pairOf(x); return p && range(x.length).filter(i => i > p[0] && i < p[1]); }], fromtwin: [4, 'only from one alike to the other they stay', x => { const p = pairOf(x); return p && range(x.length).filter(i => i >= p[0] && i <= p[1]); }], bridge: [4, 'those between the two alike turn round', x => { const p = pairOf(x), l = range(x.length); return p && l.slice(0, p[0] + 1).concat(turn(l.slice(p[0] + 1, p[1])), l.slice(p[1])); }], embrace: [3.5, 'the second of the two alike joins the first', x => { const p = pairOf(x), l = range(x.length).filter(i => !p || i !== p[1]); if (p) l.splice(p[0] + 1, 0, p[1]); return p && l; }],
    cliquesback: [4, 'alike ones come together, the last kind first', x => turn(kinds(x)).flatMap(k => S.places(x, k))], masks: [5, 'every kind becomes the kind that came next', x => { const k = kinds(x); return x.map((v, i) => [x.indexOf(k[(k.indexOf(v) + 1) % k.length]), i]); }], masksback: [5, 'every kind becomes the kind that came before', x => { const k = kinds(x); return x.map((v, i) => [x.indexOf(k[(k.indexOf(v) + k.length - 1) % k.length]), i]); }], twokinds: [4.5, 'the first two kinds trade', x => { const [a, b] = kinds(x); return b === undefined ? range(x.length) : x.map((v, i) => [v === a ? x.indexOf(b) : v === b ? x.indexOf(a) : i, i]); }],
    crowds: [5, 'the groups stay, their sizes turn round', x => { const l = runs(x), n = turn(l.map(q => q.n)), seen = []; let at = 0; l.forEach((q, j) => { for (let i = 0; i < n[j]; i++) seen.push([q.at + Math.min(i, q.n - 1), at++]); }); return seen; }], crowdends: [5, 'the first and the last group trade sizes', x => { const l = runs(x), n = l.map(q => q.n), z = n.length - 1; [n[0], n[z]] = [n[z], n[0]]; let at = 0; return l.flatMap((q, j) => range(n[j]).map(i => [q.at + Math.min(i, q.n - 1), at++])); }], crowdon: [5, 'every group is as big as the one before was', x => { const l = runs(x), n = l.map((_, j) => l[(j + l.length - 1) % l.length].n); let at = 0; return l.flatMap((q, j) => range(n[j]).map(i => [q.at + Math.min(i, q.n - 1), at++])); }], sizesup: [5, 'the groups stay, the smallest size comes first', x => { const l = runs(x), n = l.map(q => q.n).sort((a, b) => a - b); let at = 0; return l.flatMap((q, j) => range(n[j]).map(i => [q.at + Math.min(i, q.n - 1), at++])); }], sizesdown: [5, 'the groups stay, the biggest size comes first', x => { const l = runs(x), n = l.map(q => q.n).sort((a, b) => b - a); let at = 0; return l.flatMap((q, j) => range(n[j]).map(i => [q.at + Math.min(i, q.n - 1), at++])); }],
    kindends: [5, 'the first kind and the last kind trade', x => { const k = kinds(x), a = k[0], b = k[k.length - 1]; return x.map((v, i) => [v === a ? x.indexOf(b) : v === b ? x.indexOf(a) : i, i]); }], sizesback: [5, 'every group is as big as the next one was', x => { const l = runs(x), n = l.map((_, j) => l[(j + 1) % l.length].n); let at = 0; return l.flatMap((q, j) => range(n[j]).map(i => [q.at + Math.min(i, q.n - 1), at++])); }],
    bytwin: [4.5, 'the one behind the first of two alike leaves', x => { const p = pairOf(x); return p && range(x.length).filter(i => i !== p[0] + 1); }], lefttwice: [3.5, 'the left half comes in place of the right', x => half(x, (a, m) => a.concat(m, a))], outwards: [4.5, 'from the middle outwards, right and left in turn', x => { const m = (x.length - 1) >> 1, o = [m]; for (let d = 1; d <= x.length; d++) for (const i of [m + d, m - d]) if (i >= 0 && i < x.length) o.push(i); return o; }],
    copyafter: [2.5, 'the last one comes twice, the first leaves', x => { const l = range(x.length).slice(1); return l.concat(x.length - 1); }], chainfirst: [3, 'one after the other becomes like the one before', x => x.map((_, i) => [0, i])],
    grouplast: [3.5, 'the last group goes behind the first', x => { const l = runs(x), z = l.pop(), put = q => range(q.n).map(i => q.at + i); return l.length ? put(l[0]).concat(put(z), l.slice(1).flatMap(put)) : range(x.length); }], groupswap: [3, 'the first and the last group change places', x => { const l = runs(x); if (l.length > 1) { const z = l.length - 1; [l[0], l[z]] = [l[z], l[0]]; } return l.flatMap(q => range(q.n).map(i => q.at + i)); }],
    outermany: [3.2, 'the ends change places, two and two if there are so many', x => { const l = range(x.length), h = Math.min(2, x.length >> 1); return l.slice(l.length - h).concat(l.slice(h, l.length - h), l.slice(0, h)); }], singlecopy: [4, 'whoever stands alone copies the one before', x => runs(x).flatMap(q => range(q.n).map(i => [q.n < 2 && q.at ? q.at - 1 : q.at + i, q.at + i]))], lastpair: [3.5, 'the last group of two or more goes to the front', x => { const q = runs(x).filter(q => q.n > 1).pop(), l = range(x.length); return q ? l.filter(i => i >= q.at && i < q.at + q.n).concat(l.filter(i => i < q.at || i >= q.at + q.n)) : null; }],
    outerpairs: [3, 'the first two and the last two change places', x => { const l = range(x.length); return l.length < 4 ? l : l.slice(-2).concat(l.slice(2, -2), l.slice(0, 2)); }], likedfirst: [4.5, 'those with a like come first, kind by kind', x => kinds(x).filter(k => S.count(x, k) > 1).flatMap(k => S.places(x, k)).concat(range(x.length).filter(i => S.count(x, x[i]) === 1))], likedfront: [4, 'those with a like go to the front', x => range(x.length).filter(i => S.count(x, x[i]) > 1).concat(range(x.length).filter(i => S.count(x, x[i]) === 1))],
    lasttwotrade: [5, 'the kinds of the last two trade', x => { const a = x[x.length - 1], b = x[x.length - 2]; return x.map((v, i) => [b !== undefined && v === a ? x.indexOf(b) : v === b ? x.indexOf(a) : i, i]); }], firsttwotrade: [5, 'the kinds of the first two trade', x => { const [a, b] = x; return x.map((v, i) => [b !== undefined && v === a ? x.indexOf(b) : v === b ? x.indexOf(a) : i, i]); }],
    groupfirst: [3.5, 'the first two groups change places', x => { const l = runs(x); if (l.length > 1) [l[0], l[1]] = [l[1], l[0]]; return l.flatMap(q => range(q.n).map(i => q.at + i)); }],
    grouppairs: [3.5, 'groups change places two by two', x => { const l = runs(x); for (let i = 0; i + 1 < l.length; i += 2) [l[i], l[i + 1]] = [l[i + 1], l[i]]; return l.flatMap(q => range(q.n).map(i => q.at + i)); }], lonecopy: [4.5, 'the lone ones copy the one before', x => x.map((v, i) => [i && S.count(x, v) === 1 ? i - 1 : i, i])], secondsonly: [4, 'of those who come again the first one leaves', x => range(x.length).filter(i => S.count(x, x[i]) === 1 || x.indexOf(x[i]) !== i)],
    sizetrade: [5, 'the longest and the shortest group trade sizes', x => { const l = runs(x), n = l.map(q => q.n), a = Math.max(...n), b = Math.min(...n), i = n.indexOf(a), j = n.indexOf(b); if (n.filter(v => v === a).length > 1 || n.filter(v => v === b).length > 1) return range(x.length); n[i] = b; n[j] = a; let at = 0; return l.flatMap((q, j) => range(n[j]).map(i => [q.at + Math.min(i, q.n - 1), at++])); }], betweenend: [4.5, 'those between the first two alike go to the end', x => { const l = range(x.length), i = l.find(i => x.lastIndexOf(x[i]) > i), j = i === undefined ? 0 : x.lastIndexOf(x[i]); return i === undefined ? l : l.slice(0, i + 1).concat(l.slice(j), l.slice(i + 1, j)); }],
    longtwice: [4, 'the longest group comes twice', x => { const q = S.longest(x); return q && range(x.length).flatMap(i => i >= q.at && i < q.at + q.n ? [i, i] : [i]); }], neighbourless: [3.5, 'whoever has no like beside them leaves', x => runs(x).filter(q => q.n > 1).flatMap(q => range(q.n).map(i => q.at + i))],
    firstpair: [3.5, 'the first group of two or more goes to the front', x => { const q = runs(x).find(v => v.n > 1), l = range(x.length); return q ? l.filter(i => i >= q.at && i < q.at + q.n).concat(l.filter(i => i < q.at || i >= q.at + q.n)) : l; }],
    sizeflip: [5, 'all the longest and all the shortest groups trade sizes', x => { const l = runs(x), n = l.map(q => q.n), a = Math.max(...n), b = Math.min(...n); let at = 0; return l.flatMap((q, j) => range(n[j] === a ? b : n[j] === b ? a : n[j]).map(i => [q.at + Math.min(i, q.n - 1), at++])); }]
  };
  // a step and “of every group one goes, whoever stands alone stays”, in both orders: nobody is told that they thought so
  const onegoes = x => runs(x).flatMap(q => range(Math.max(1, q.n - 1)).map(i => q.at + i)), STEPS = { round: l => l.slice(1).concat(l[0]), back: l => l.slice(-1).concat(l.slice(0, -1)), ends: l => l.length < 2 ? l : l.slice(-1).concat(l.slice(1, -1), l[0]) };
  for (const k in STEPS) { MORE[k + 'less'] = [5.5, `first a step (${k}), then every group of two or more loses one bead`, x => { const l = STEPS[k](range(x.length)); return onegoes(l.map(i => x[i])).map(i => l[i]); }]; MORE['less' + k] = [5.5, `first every group of two or more loses one bead, then a step (${k})`, x => STEPS[k](onegoes(x))]; }
  /** Who, and what happens to them. Longer to say, and nobody is told that they thought so; but no puzzle is open to one of these. */
  const WHO = {
    first: () => [0], last: x => [x.length - 1], second: x => [1], butlast: x => [x.length - 2], middle: x => x.length % 2 ? [x.length >> 1] : null, ends: x => [0, x.length - 1], inner: x => range(x.length).slice(1, -1), firsttwo: () => [0, 1], lasttwo: x => [x.length - 2, x.length - 1], odd: x => range(x.length).filter(i => i % 2 === 0), even: x => range(x.length).filter(i => i % 2),
    likefirst: x => S.places(x, x[0]), likelast: x => S.places(x, x[x.length - 1]), others: x => range(x.length).filter(i => x[i] !== x[0]), lone: x => range(x.length).filter(i => S.count(x, x[i]) === 1), notlone: x => range(x.length).filter(i => S.count(x, x[i]) > 1), newones: x => range(x.length).filter(i => x.indexOf(x[i]) === i), again: x => range(x.length).filter(i => x.indexOf(x[i]) !== i), lastones: x => range(x.length).filter(i => x.lastIndexOf(x[i]) === i),
    firstrun: x => range(runs(x)[0].n), lastrun: x => { const q = runs(x).pop(); return range(q.n).map(i => q.at + i); }, longrun: x => { const q = S.longest(x); return q && range(q.n).map(i => q.at + i); }, touching: x => runs(x).filter(q => q.n > 1).flatMap(q => range(q.n).map(i => q.at + i)), single: x => runs(x).filter(q => q.n < 2).map(q => q.at), held: x => range(x.length).filter(i => i && i < x.length - 1 && x[i - 1] === x[i + 1] && x[i] !== x[i - 1])
  }, DEED = { leave: (n, l) => range(n).filter(i => !l.includes(i)), stay: (n, l) => l, twice: (n, l) => range(n).flatMap(i => l.includes(i) ? [i, i] : [i]), front: (n, l) => l.concat(DEED.leave(n, l)), end: (n, l) => DEED.leave(n, l).concat(l), turn: (n, l) => { const o = range(n); l.forEach((i, j) => { o[i] = l[l.length - 1 - j]; }); return o; }, step: (n, l) => { const o = range(n); l.forEach((i, j) => { o[l[(j + 1) % l.length]] = i; }); return o; } };
  /** What may call one of two rules. */
  const ASK = {
    later: ['two alike further on decide', x => !runs(x).slice(1).some(q => q.n > 1)], sooner: ['two alike further in front decide', x => !runs(x).slice(0, -1).some(q => q.n > 1)],
    lastmost: ['the last one decides, if none comes more often', x => kinds(x).every(k => S.count(x, k) <= S.count(x, x[x.length - 1]))], lasttop: ['the last one decides, if it is the first of the commonest', x => { const k = kinds(x), m = Math.max(...k.map(v => S.count(x, v))); return k.find(v => S.count(x, v) === m) === x[x.length - 1]; }], apart: ['the first one decides, if it comes again further on', x => x[0] !== x[1] && x.lastIndexOf(x[0]) > 0],
    twinfront: ['two alike in front decide', x => x[0] === x[1]], twins: ['two alike anywhere side by side decide', x => x.some((v, i) => i && v === x[i - 1])], twinend: ['two alike at the end decide', x => x[x.length - 1] === x[x.length - 2]], ends: ['alike ends decide', x => x[0] === x[x.length - 1]], again: ['the first one decides, if it comes again', x => x.indexOf(x[0], 1) > 0], seen: ['the last one decides, if it was there before', x => x.indexOf(x[x.length - 1]) < x.length - 1], long: ['the length decides', x => x.length > 4], longer: ['the length decides', x => x.length > 5], even: ['an even number decides', x => x.length % 2 === 0], kind: ['somebody who comes twice decides', x => kinds(x).length < x.length], three: ['three kinds decide', x => kinds(x).length > 2], four: ['four kinds decide', x => kinds(x).length > 3], secondlast: ['the second one decides, if it comes last, too', x => x[1] === x[x.length - 1]], mid: ['two alike in the middle decide', x => x.slice(1, -1).some((v, i, l) => i && v === l[i - 1])]
  };

  /* ---------- playing a rule on a row ---------- */
  const mine = r => r[0] in MORE, SHORT = { twins: 'twins become one', round: 'the first goes last', back: 'the last goes first', ends: 'the ends trade' }, tellRule = r => r[0] === 'seats' ? 'the outer kinds trade, and the inner ones, too' : r[0] === 'then' && r[1][0] in SHORT && r[2][0] in SHORT ? `first ${SHORT[r[1][0]]}, then ${SHORT[r[2][0]]}` : r[0] === 'fork' ? ASK[r[1]][0] : mine(r) ? MORE[r[0]][1] : A.tell(r).replace(/\brun(s?)\b/g, 'group$1'), weightOf = r => r[0] === 'fork' ? 4.5 : mine(r) ? MORE[r[0]][0] : A.weight(r);
  /** [[place whose look it has, or a kind that nobody here has, place it came from], …] or null. x: a list in which alike ones are equal */
  function moves(rule, x) {
    if (rule[0] === 'fork') return moves(ASK[rule[1]][1](x) ? rule[2] : rule[3], x);
    if (rule[0] === 'deed') { const l = WHO[rule[1]](x); return l && l.every(i => i >= 0 && i < x.length) && l.length ? DEED[rule[2]](x.length, l).map(i => [i, i]) : null; }
    if (mine(rule)) { const l = MORE[rule[0]][2](x); return l && l.map(t => Array.isArray(t) ? t : [t, t]); }
    const m = A.move(rule, x); return m && m.map(([v, i]) => { if (i >= 0 && x[i] === v) return [i, i]; let b = -1; x.forEach((u, j) => { if (u === v && (b < 0 || Math.abs(j - i) < Math.abs(b - i))) b = j; }); return [b < 0 ? v : b, i]; });
  }
  const isFig = c => c >= 'A' && c <= 'Z', shape = (D, c) => +D.figs[c][0], NAME = ['o', '#', '^', 'd'], LOOK = { shape: c => c[0], filling: c => c[1], size: c => c[2] };
  const RULES = {}, pageOf = row => RULES[row] || (RULES[row] = {}); let pages = 0;
  /** What a reading makes of this row: [[letter or sign, place it came from], …], or null. by: what counts as alike among figures; beads are alike if they are the same. */
  function play(q, row, D) {
    const x = [...row], fig = isFig(x[0]); if (q.f) return fig ? q.f(x, D) : null;
    const y = !fig || !q.by ? x : x.map(c => q.by === 'name' ? NAME[shape(D, c)] : LOOK[q.by](D.figs[c])), m = moves(q.rule, y); return m && (m.every(([j]) => typeof j === 'number') ? m.map(([j, i]) => [x[j], i]) : fig ? null : m.map(([j, i]) => [typeof j === 'number' ? x[j] : j, i]));
  }
  const text = m => m && m.map(t => t[0]).join('');
  /** The pattern of a row: 'xxo^' and 'AABC' are both 'aabc'. What a rule does depends on the pattern only, unless it names a kind: so it is worked out once per pattern. */
  const shapes = new Map(), pattern = row => { let q = shapes.get(row); if (!q) { const m = {}, l = []; q = { p: [...row].map(c => { if (!(c in m)) { m[c] = 'abcdef'[l.length]; l.push(c); } return m[c]; }).join(''), l }; if (shapes.size > 20000) shapes.clear(); shapes.set(row, q); } return q; };
  function made(q, row, D) {
    if (q.f || q.by && isFig(row[0])) return text(play(q, row, D)); if (q.by === 'name') { const p = pageOf(row); if (++pages > 40000) { for (const k in RULES) delete RULES[k]; pages = 0; } return q.key in p ? p[q.key] : p[q.key] = text(play(q, row, D)); }
    const { p, l } = pattern(row), t = onPattern(q, p); if (t === null) return null; let s = ''; for (let i = 0; i < t.length; i++) s += l[t.charCodeAt(i) - 97]; return s;
  }
  const PAT = {}, NO = {}; let numbers = 0;
  /** The same for a pattern, in its own letters. */
  function onPattern(q, p) { const page = PAT[p] || (PAT[p] = []), n = q.no === undefined ? q.no = NO[q.key] = q.key in NO ? NO[q.key] : numbers++ : q.no, t = page[n]; return t === undefined ? page[n] = text(play(q, p, null)) : t; }

  /* ---------- everything one may read ---------- */
  const entry = (rule, o) => { const q = Object.assign({ rule, w: weightOf(rule), say: tellRule(rule) }, o); q.key = JSON.stringify(rule); q.id = q.key + (q.by || ''); return q; }, big = (D, c) => +D.figs[c][2], keep = l => x => l(x).map(i => [x[i], i]);
  /** What the looks of figures pull towards. No bead can say anything about it. */
  const PULL = [
    ['bigfront', 'the biggest goes to the front', (x, z) => [z[z.length - 1]].concat(range(x.length).filter(i => i !== z[z.length - 1]))], ['bigend', 'the biggest goes to the end', (x, z) => range(x.length).filter(i => i !== z[z.length - 1]).concat(z[z.length - 1])], ['small', 'sorted by size, the smallest first', (x, z) => z], ['large', 'sorted by size, the biggest first', (x, z) => turn(z)], ['bigsmall', 'the biggest and the smallest change places', (x, z) => { const l = range(x.length), a = z[0], b = z[z.length - 1]; l[a] = b; l[b] = a; return l; }], ['nobig', 'the biggest leaves', (x, z) => range(x.length).filter(i => i !== z[z.length - 1])], ['nosmall', 'the smallest leaves', (x, z) => range(x.length).filter(i => i !== z[0])]
  ].map(([id, say, f]) => ({ id, key: id, say, w: 2, on: 'figures', f: (x, D) => { const v = x.map(c => big(D, c)), z = range(x.length).sort((a, b) => v[a] - v[b] || a - b); return new Set(v).size > 1 && (/^(small|large)$/.test(id) || (!/big/.test(id) || v.filter(u => u === v[z[z.length - 1]]).length === 1) && (!/small/.test(id) || v.filter(u => u === v[z[0]]).length === 1)) ? f(x, z).map(i => [x[i], i]) : null; } }));
  let base = null, wide = null; const EMPTY = /^(tallyruns|tallykinds|allrings|stay)$/;
  /** The short readings: places and who is like whom · the same with “alike” taken by a look · rules about one kind of bead, carried over by its name. */
  function short() {
    if (base) return base; const plain = A.library('').map(q => q.r).filter(r => !EMPTY.test(r[0])).concat(Object.keys(MORE).map(k => [k])), named = A.library('o^#').map(q => q.r).filter(r => r.length > 1 && r[0] !== 'cycle');
    base = [entry(['stay'])].concat(plain.map(r => entry(r)), named.map(r => entry(r, { by: 'name' }))).sort((a, b) => a.w - b.w); return base;
  }
  const ALIKE = r => { const s = JSON.stringify(r); return ALIKE[s] !== undefined ? ALIKE[s] : ALIKE[s] = ['aabcab', 'abacc', 'abbca', 'aabbc', 'abca'].some(x => text((moves(r, [...x]) || []).map(([, i]) => ['ABCDEF'[i], i])) !== text((moves(r, [...'abcdef'.slice(0, x.length)]) || []).map(([, i]) => ['ABCDEF'[i], i]))) || /between|seats|trade|like|masks|crowd|sizes|kindends|liked|group|lone|seconds/.test(s); };      // does it ask who is like whom?
  function long() {
    if (wide) return wide; wide = []; for (const a in WHO) for (const b in DEED) wide.push({ rule: ['deed', a, b], key: `deed ${a} ${b}`, id: `deed ${a} ${b}`, w: 5, mute: true });
    const step = A.library('').map(q => q.r).filter(r => !EMPTY.test(r[0]) && (A.weight(r) <= 2 || /^(firstkind|lastkind)(end|front)$/.test(r[0])));
    for (const a of step) for (const b of step) if (a !== b) { const q = { r: ['then', a, b], w: 1 + A.weight(a) + A.weight(b) }; wide.push({ rule: q.r, key: JSON.stringify(q.r), id: JSON.stringify(q.r), w: q.w, say: tellRule(q.r), two: true }); } return wide;
  }
  const pairs = D => D.ex.concat(D.nx || []), laid = s => s && s.length <= MOST ? s : null;
  /** One reading on all rows: { good: rows that come out right, stop: the first row that doesn't | null, says: what it gives for the figures }. */
  function follow(D, q) { const L = pairs(D); let good = 0; for (let k = 0; k < L.length; k++) { if (q.on && k < D.ex.length) return { q, good, stop: k, says: laid(made(q, D.q, D)) }; const m = made(q, L[k][0], D); if (m === null) continue; if (m !== L[k][1]) return { q, good, stop: k, says: laid(made(q, D.q, D)) }; if (m !== L[k][0]) good++; } return { q, good, stop: null, says: laid(made(q, D.q, D)) }; }
  const kept = new WeakMap(), own = D => D.rule[0] === 'fork' || D.rule[0] === 'then' ? entry(D.rule) : short().find(q => q.key === JSON.stringify(D.rule) && !q.by);
  /** Two alike by shape, and between the outermost of them only the others leave: whoever takes a look-alike for a twin may well do that. Nobody is told that they thought so. */
  const SAMESTAY = { id: 'samestay', key: 'samestay', by: 'shape', mute: true, w: 4.5, rule: ['reunion'], say: 'the same shape is alike, and all others between leave', f: (x, D) => { const s = x.map(c => D.figs[c][0]), at = range(x.length).filter(i => s.indexOf(s[i]) !== s.lastIndexOf(s[i])); return at.length ? range(x.length).filter(i => i < at[0] || i > at[at.length - 1] || at.includes(i)).map(i => [x[i], i]) : null; } };
  /** The same, but “alike” means the same shape, filling or size: on beads there is no difference. */
  const loose = D => ALIKE(D.rule) ? ['shape', 'filling', 'size'].map(by => { const l = Object.values(D.figs).map(LOOK[by]); return new Set(l).size > 1 || by === 'shape' ? entry(D.rule, { by, say: `the same ${by} is enough to be alike`, w: weightOf(D.rule) + 1, far: by !== 'shape' }) : null; }).filter(Boolean).concat(D.rule[0] === 'reunion' ? [SAMESTAY] : []) : [];
  function readings(D) { let l = kept.get(D); if (!l) { l = [own(D)].concat(D.rule[0] === 'fork' ? Object.keys(ASK).filter(k => k !== D.rule[1]).map(k => entry(['fork', k, D.rule[2], D.rule[3]])) : [], loose(D), PULL, short().filter(q => q.key !== JSON.stringify(D.rule) || q.by), long()).map(q => follow(D, q)); kept.set(D, l); } return l; }
  /** Why this row? right · heavier: a reading that fits all rows · breaks (q.stop: the row that says no) · none */
  function reason(it, a) {
    const D = it.data; if (a === it.answer) return { end: 'right' }; const L = readings(D).filter(q => q.says === a), live = L.find(q => q.stop === null && q.good), score = q => 1.6 * q.good - q.q.w + (q.q.id === D.door ? 9 : 0), stops = L.filter(q => q.stop !== null && !q.q.mute && q.q.say.split(' ').length < 11).sort((x, y) => score(y) - score(x));
    return live ? { end: 'heavier', q: live } : stops.length ? { end: 'breaks', q: stops[0] } : { end: 'none' };
  }

  /* ---------- drawing ---------- */
  const state = (D, c) => [...D.figs[c]].map(Number).concat(1), sayFig = (D, c) => F.say(state(D, c)).replace(/^one /, ''), sayRow = (D, row) => row ? [...row].map(c => isFig(c) ? sayFig(D, c) : S.name(c)).join(', ') : 'nothing';
  const figure = (D, c, d) => F.marks(state(D, c), { w: d, h: d }, { most: 1, max: d });
  /** One bead or figure, its middle at x, y. */
  const piece = (D, c, x, y, d, key) => isFig(c) ? `<g class="fig"${key === undefined ? '' : ` data-k="${key}"`} transform="translate(${f1(x - d / 2)} ${f1(y - d / 2)})">${figure(D, c, d)}</g>` : S.bead(c, x, y, d, key);
  function layout(D, box) {
    const L = pairs(D), w = Math.floor(Math.min(box.w, 520)), nIn = Math.max(...L.map(p => p[0].length)), nOut = Math.max(...L.map(p => p[1].length)), gapX = 32, p = Math.floor(Math.min(40, (w - gapX) / (nIn + nOut))), c = Math.floor(Math.min(48, (w + 5) / MOST - 5));
    const free = box.h - 2 * c - 24 - 14, h = Math.floor(TR.clamp(free / L.length, 22, p + 14)), d = Math.min(p - 3, h - 5, 34); return { w, L, nIn, nOut, gapX, p, h, d, c, W: (nIn + nOut) * p + gapX, H: L.length * h + 10 + 2 * c + 24 };
  }
  const ARROW = (x, y) => `<path class="${ID}-to" d="M${f1(x - 9)} ${f1(y)}h16m-6-5.500 6 5.500-6 5.500"/>`, TICK = (x, y) => `<path class="${ID}-ok" d="m${f1(x - 7)} ${f1(y)} 5 5 10-11"/>`, CROSS = (x, y, s) => `<path class="${ID}-no" d="M${f1(x - s)} ${f1(y + s)}L${f1(x + s)} ${f1(y - s)}"/>`;
  /** One row, before and after. o: { fly: [[letter, from], …] copies that still stand on the first row, made: the same at the other end, ok, no: what a reading makes instead of the second row, silent: the reading has nothing to say here } */
  function line(D, g, k, o) {
    o = o || {}; const [a, b] = g.L[k], y = g.h / 2, x0 = (g.nIn - a.length + 0.5) * g.p, x1 = g.nIn * g.p + g.gapX + g.p / 2, used = {}, key = (i, j) => { const n = used[i] = (used[i] || 0) + 1; return `e${k}-${i < 0 ? 'n' + j : i + '-' + n}`; }, thread = (x, n) => !isFig(a[0]) && n > 1 ? `<path class="strings-thread" d="M${f1(x - g.p * 0.45)} ${f1(y)}H${f1(x + (n - 0.55) * g.p)}"/>` : '';
    let s = thread(x0, a.length) + [...a].map((c, i) => piece(D, c, x0 + i * g.p, y, g.d)).join('') + (o.ok ? TICK : ARROW)(g.nIn * g.p + g.gapX / 2 - 1, y);
    if (o.fly) s += o.fly.map(([c, i], j) => piece(D, c, i < 0 ? x1 + j * g.p : x0 + i * g.p, y, g.d, key(i, j))).join('');
    else if (o.made) s += thread(x1, o.made.length) + o.made.map(([c, i], j) => piece(D, c, x1 + j * g.p, y, g.d, key(i, j))).join('');
    else if (o.no === undefined) s += thread(x1, b.length) + [...b].map((c, j) => piece(D, c, x1 + j * g.p, y, g.d)).join('');
    else {      // what the reading makes stands above in red, what is so stands below
      const e = Math.min(g.d, g.h / 2 - 2.5), step = Math.min(e + 5, (g.W - x1 + g.p / 2 - 15) / Math.max(o.no.length, b.length, 1)), z = Math.min(e, step - 2), left = x1 - g.p / 2 + 15, half = (row, v) => [...row].map((c, j) => piece(D, c, left + (j + 0.5) * step, v, z)).join('');
      s += `<g class="${ID}-want">${CROSS(left - 8, g.h * 0.25, 4)}<path class="${ID}-no" d="M${f1(left - 12)} ${f1(g.h * 0.25 - 4)}l8 8"/>${half(o.no, g.h * 0.25)}</g><path class="${ID}-ok ${ID}-thin" d="m${f1(left - 13)} ${f1(g.h * 0.75)} 3.500 3.500 6-7"/>${half(b, g.h * 0.75)}`;
    }
    return S.svg(g.W, g.h, s, isFig(a[0]) ? ID + '-figs' : '');
  }
  const cardAt = (g, n, i, row) => `left:${Math.round((g.w - n * (g.c + 5) + 5) / 2) + i * (g.c + 5)}px;top:${row ? g.c + 24 : 0}px;width:${g.c}px;height:${g.c}px`, picture = (D, c, d) => `<svg class="fig" width="${d}" height="${d}" viewBox="0 0 ${d} ${d}" aria-hidden="true">${figure(D, c, d)}</svg>`;
  /** The row of figures and under it the row that is laid. o: { fly, made: as above, ok } */
  function asked(D, g, w, o) {
    o = o || {}; const n = D.q.length, used = {}, key = (i, j) => { const k = used[i] = (used[i] || 0) + 1; return `q${i < 0 ? 'n' + j : i + '-' + k}`; }, inner = c => picture(D, c, g.c - 12);
    const given = [...D.q].map((c, i) => `<button class="${ID}-card" data-do="g${i}" aria-label="lay ${sayFig(D, c)}" style="${cardAt(g, n, i, 0)}">${inner(c)}</button>`).join('') + `<svg class="${ID}-down" viewBox="0 0 24 24" aria-hidden="true" style="left:${g.w / 2 - 10}px;top:${g.c + 2}px"><path d="M12 3v16M6 13l6 6.500 6-6.500"/></svg>`;
    if (o.fly) return given + o.fly.map(([c, i], j) => `<span class="${ID}-card ${ID}-mine" data-k="${key(i, j)}" style="${i < 0 ? cardAt(g, o.fly.length, j, 1) : cardAt(g, n, i, 0)}">${inner(c)}</span>`).join('');
    if (o.made) return given + o.made.map(([c, i], j) => `<span class="${ID}-card ${ID}-mine${o.ok ? ` ${ID}-right` : ''}" data-k="${key(i, j)}" style="${cardAt(g, o.made.length, j, 1)}">${inner(c)}</span>`).join('');
    const m = w.a.length, open = !w.won && m < MOST && !w.old, total = Math.max(1, m + (open ? 1 : 0));
    return given + [...w.a].map((c, j) => `<button class="${ID}-card ${ID}-mine${w.old ? ` ${ID}-old` : ''}${w.won ? ` ${ID}-right` : ''}${w.at === j ? ` ${ID}-at` : ''}" data-do="m${j}" data-k="m${j}" aria-label="your card ${j + 1}: ${sayFig(D, c)}" style="${cardAt(g, total, j, 1)}">${inner(c)}</button>`).join('') + (open ? `<span class="${ID}-card ${ID}-slot${w.at === null ? ` ${ID}-now` : ''}" style="${cardAt(g, total, m, 1)}"></span>` : '');
  }

  /* ---------- the run ---------- */
  /** A reading plays row by row and stops at the first row that says something else. */
  function runOf(it, f) {
    const D = it.data, g = layout(D, last), steps = [];
    g.L.forEach((_, k) => {
      if (f.stop !== null && k > f.stop) return; const bad = k === f.stop, m = play(f.q, g.L[k][0], D);
      if (!m) { steps.push({ at: 'e' + k, show: bad ? line(D, g, k) : null, ok: !bad, t: 'n' + k }); return; }
      steps.push({ at: 'e' + k, show: line(D, g, k, { fly: m }), ok: true, t: 'a' + k }, { at: 'e' + k, show: line(D, g, k, { made: m, ok: !bad }), ok: true, t: 'b' + k });
      if (bad) steps.push({ at: 'e' + k, show: line(D, g, k, { no: text(m) }), ok: false, t: 'c' + k });
    });
    return steps;
  }
  const finish = it => { const D = it.data, g = layout(D, last), m = play(own(D), D.q, D); return [{ at: 'q', show: asked(D, g, null, { fly: m }), ok: true, t: 'q' }, { at: 'q', show: asked(D, g, null, { made: m, ok: true }), ok: true, t: 'r' }]; };
  const NUM = n => cap(S.num(n));

  const P = TR.place({
    id: 'carry.strings', name: 'Same rule, new things', world: 'beads', version: 1, ruleFits: true, plateAgain: true,
    how: 'One rule made all the rows of beads. Do the same to the figures: tap them in the order in which they stand in the new row. A figure can come again or stay away. Tap a card you have laid to change it. Two figures are alike only if they look exactly the same.',
    levels: ['Where they stand', 'Who is like the first', 'Alike or almost alike', 'What lies between', 'Two rules or one decides', 'Who takes whose part'],
    ideas: [], script: {}, controls: () => null, MORE, WHO, ASK,

    start: () => ({ a: '', at: null }),
    plate(it, w, box) {
      const D = it.data, g = layout(D, box); last = box;
      return `<div class="${ID}" style="width:${g.w}px;height:${g.H}px"><div class="${ID}-rows" style="width:${g.W}px">${g.L.map((_, k) => `<div class="${ID}-row" data-at="e${k}" style="height:${g.h}px">${line(D, g, k)}</div>`).join('')}</div><div class="${ID}-q" data-at="q" style="height:${2 * g.c + 24}px">${asked(D, g, w)}</div></div>`;
    },
    tools: (it, w) => `<div class="strings-keys">${[...it.data.keys].map(c => `<button class="key" data-do="k${c}" aria-label="${sayFig(it.data, c)}">${picture(it.data, c, 32)}</button>`).join('')}<button class="key ${ID}-del" data-do="del" aria-label="delete"${w.a ? '' : ' disabled'}><svg viewBox="0 0 24 18" width="24" height="18" aria-hidden="true"><path d="M8 2H22V16H8L2 9ZM12 6.500l5 5M17 6.500l-5 5"/></svg></button></div>`,
    toolsHeight: () => 54,
    tap(it, w, id) {
      const D = it.data, m = /^([gmk])(\w)$/.exec(id), n = w.a.length;
      if (id === 'del') { if (!n) return w; if (w.old && w.at === null) return P.start(it); const i = w.at === null ? n - 1 : w.at, a = w.a.slice(0, i) + w.a.slice(i + 1); return { a, at: w.at === null || i >= a.length ? null : i }; }
      if (!m) return w; if (m[1] === 'm') { const i = +m[2]; return i >= n ? w : { a: w.a, at: i === w.at ? null : i }; }
      const c = m[1] === 'g' ? D.q[+m[2]] : m[2]; if (!c || !D.keys.includes(c)) return w; if (w.old && w.at === null) return { a: c, at: null };
      if (w.at === null) return n >= MOST ? w : { a: w.a + c, at: null }; const a = w.a.slice(0, w.at) + c + w.a.slice(w.at + 1), at = w.at + 1 < n ? w.at + 1 : null; return { a, at };
    },
    main: (it, w) => ({ label: 'Check', ready: w.a.length > 0, final: true, why: 'Lay the new row first: tap the figures.' }),
    value: (it, w) => w.a, fill: (it, a) => ({ a, at: null }), judge: (it, a) => ({ right: a === it.answer }),
    keys(it, w) { const k = { Delete: 'del' }; [...it.data.keys].forEach((c, i) => { k[i + 1] = 'k' + c; }); const n = w.a.length; if (n) { k.ArrowLeft = 'm' + Math.max(0, (w.at === null ? n : w.at) - 1); if (w.at !== null) k.ArrowRight = 'm' + Math.min(n - 1, w.at + 1); } return k; },
    run(it, a) {
      const D = it.data, q = reason(it, a), next = { a, at: null, old: 1 };
      if (q.end === 'right') return { end: 'right', say: D.win, steps: runOf(it, { q: own(D), stop: null }).concat(finish(it)), work: { a, at: null, won: 1 } };
      if (q.end === 'heavier') return { end: 'heavier', say: 'That fits too. A simpler rule gives something else.', steps: runOf(it, q.q), work: next };
      if (q.end === 'breaks') return { end: 'breaks', say: `“${cap(q.q.q.say)}”? ${q.q.q.on ? 'Beads have no sizes.' : `Row ${q.q.stop + 1} says no.`}`, steps: runOf(it, q.q), work: next };
      const b = it.answer, off = [...a].filter((c, i) => c !== b[i]).length; return { end: 'none', say: a.length !== b.length ? 'I know no rule that gives this row.' : `${off === a.length ? 'None' : NUM(off)} of the ${S.num(a.length)} cards ${off === a.length ? 'fits' : off === 1 ? 'doesn’t fit' : 'don’t fit'}.`, steps: [], work: next };
    },
    tell(it) { return { say: it.data.why, steps: runOf(it, { q: own(it.data), stop: null }).concat(finish(it)), work: { a: it.answer, at: null, won: 1 } }; },
    refuted(it, a) { const q = reason(it, a); return q.end === 'breaks' ? { at: 'e' + q.q.stop } : null; },
    why: it => it.data.why,
    words(it, w) { const D = it.data; return pairs(D).map(([a, b], k) => `Row ${k + 1}: ${sayRow(D, a)}; became: ${sayRow(D, b)}.`).join(' ') + ` The figures: ${sayRow(D, D.q)}. Your row: ${sayRow(D, w.a)}.`; },
    demo(it) { const D = it.data, g = layout(D, last), q = own(D); return ['a', 'b'].flatMap(t => g.L.map((p, k) => { const m = play(q, p[0], D); return { at: 'e' + k, show: line(D, g, k, t === 'a' ? { fly: m } : { made: m }), ok: true, t: t === 'a' ? 'a' : 'b' + k }; })); },
    looks: it => [{ a: it.data.keys[0].repeat(MOST), at: 2 }, { a: it.data.keys[0], at: null }, { a: it.answer, at: null, won: 1 }],
    thumb(it, box) {
      const D = it.data, [a, b] = D.ex[0], rowOf = (l, m, y, d) => { const p = Math.min(d + 2, 138 / (l.length + m.length)), x = (160 - (l.length + m.length) * p - 14) / 2, z = Math.min(d, p - 1.5), put = (r, x) => [...r].map((c, i) => piece(D, c, x + (i + 0.5) * p, y, z)).join(''); return put(l, x) + `<path class="${ID}-to" d="M${f1(x + l.length * p + 3)} ${y}h8m-3-3 3 3-3 3"/>` + put(m, x + l.length * p + 14); };
      return `<svg viewBox="0 0 160 72" width="${box.w}" height="${box.h}" aria-hidden="true">${rowOf(a, b, 20, 15)}${rowOf(D.q, it.answer, 52, 17)}</svg>`;
    }
  });

  /* ---------- making a puzzle ---------- */
  /** Another question, or two other doings, that split the rows as well: what do they give for the figures? */
  function forked(D) {
    const L = pairs(D), can = short().filter(q => !q.by && !q.on && q.w <= 3.5), good = can.map(q => L.map(([a, b]) => { const m = made(q, a, D); return m === null ? null : m === b; })), res = [];
    for (const g in ASK) { const side = L.map(([a]) => !!ASK[g][1]([...a])), here = !!ASK[g][1]([...D.q]), fits = (l, s) => l.every((v, k) => side[k] !== s || v !== false) && l.some((v, k) => side[k] === s && v); if (side.every(v => v === here) || !good.some(l => fits(l, !here))) continue; can.forEach((q, i) => { if (fits(good[i], here)) res.push(made(q, D.q, D)); }); }
    return res;
  }
  /** Would somebody who looks at this row only be right? The lightest readings that make it. */
  function alone(D, p, answer) { let w = 99, n = 0, good = 0; for (const q of short()) { if (q.w > w + 0.2) break; if (made(q, p[0], D) !== p[1]) continue; const s = laid(made(q, D.q, D)); if (!s) continue; w = Math.min(w, q.w); n++; if (s === answer) good++; } return n ? good / n : 0; }
  /** What one sees at once stands in the question. */
  const question = D => { const L = pairs(D), all = f => L.every(f), bag = s => [...s].sort().join(''); return `${/^(fork|then)$/.test(D.rule[0]) ? 'One rule made all these rows.' : all(([a, b]) => bag(a) === bag(b)) ? 'One rule moves the beads in every row.' : all(([a, b]) => b.length <= a.length) && L.some(([a, b]) => b.length < a.length) ? 'One rule says who may stay.' : 'One rule changes every row.'} Do it to the figures.`; };
  /** o: { level, rule, ex: [[rows of beads to choose from], … one list for each row], nx: the same with rows of figures, q, figs, trap: rules, the first that leads astray is taken, still: how many rows may stay as they are (0), same: the answer may be the row itself,
          sure: how many rows may give the rule away alone (1), plain: short rules that may well give the answer, because they are a part of the rule, why, win, law }
      Row by row the one is chosen that speaks against most of what one could think instead. In the end nothing may be left that says something else about the figures. */
  P.build = function (r, o) {
    const no = why => { P.lastWhy = why; return null; }, D = { ex: [], q: o.q, figs: o.figs, rule: o.rule, keys: S.kindsOf([...o.q]).sort().join(''), why: o.why, win: o.win }, me = own(D), answer = laid(made(me, D.q, D)), hard = o.level > 3, places = a => { const m = moves(D.rule, [...a]); return m && m.map(([j]) => D.q[j]).join('') === answer; }; let still = o.still || 0; if (o.nx) D.nx = [];
    if (!answer || answer === D.q && !o.same) return no('answer'); const fork = D.rule[0] === 'fork', part = fork ? D.rule.slice(2).map(x => JSON.stringify(x)) : (o.plain || []).map(x => JSON.stringify([x])), alive = [], done = {};
    const far = Math.max(me.w + 1, 4.5); for (const q of [...short(), ...long().filter(q => !q.two || q.w <= far), ...loose(D).filter(q => q.by === 'shape')]) { if (q === me) continue; const says = made(q, D.q, D); if (says === answer) { if (hard && !q.by && q.w <= 2 && q.w < me.w && !part.includes(q.key) && !(o.same && q.key === '["stay"]') && r.chance(0.92)) return no('light ' + q.id); continue; } if (says !== null && says !== '') alive.push({ q, good: 0 }); }
    let left = alive, clear = 0; const most = o.sure === undefined ? 1 : o.sure;
    for (const [slots, to] of [[o.nx || [], D.nx], [o.ex, D.ex]]) for (const l of slots) {
      let best = null; for (const a of r.shuffle(l)) {
        if (done[a]) continue; const b = made(me, a, D); if (b === null || !b || b.length > MOST || a === b && still < 1 || hard && a.length === D.q.length && places(a) && answer !== D.q) continue; const gives = hard && to === D.ex && !fork ? alone(D, [a, b], answer) >= 0.5 : false; if (gives && clear >= most) continue;
        const next = [], { p, l } = pattern(a), z = [...b].map(c => 'abcdef'[l.indexOf(c)]).join(''), fig = isFig(a[0]); let cost = 0; for (const x of left) { const named = x.q.by === 'name' || x.q.by && fig, m = named ? made(x.q, a, D) : onPattern(x.q, p); if (m !== null && m !== (named ? b : z)) continue; next.push(m === null ? x : { q: x.q, good: x.good + (a !== b) }); cost += x.q.w < 3 ? 6 : 1; } if (!best || cost < best.cost) best = { a, b, next, gives, cost }; }
      if (!best) return no('row'); done[best.a] = 1; to.push([best.a, best.b]); left = best.next; if (best.gives) clear++; if (best.a === best.b) still--;
    }
    if (left.some(x => x.good || x.q.by === 'shape')) return no('open ' + left.filter(x => x.good || x.q.by === 'shape')[0].q.id); if (hard) D.ex = r.shuffle(D.ex); if (fork && forked(D).some(s => s !== null && s !== answer)) return no('fork');
    const item = { ask: question(D), data: D, answer, trap: null }, all = readings(D);
    for (const id of o.trap) { const f = all.find(f => f.q.by === id && f.q.key === me.key || f.q.id === id || f.q.key === JSON.stringify([].concat(id)) && !f.q.by); if (!f || f.stop === null || !f.says || f.says === answer || f.says === D.q || all.some(z => z.stop === null && z.good && z.says === f.says)) continue; D.door = f.q.id; item.trap = { move: 'fits', answer: f.says }; break; }
    if (!item.trap) return no('door'); if (o.law) item.law = Object.assign({ without: item.trap.answer }, o.law); P.lastWhy = ''; return item;
  };
  Object.assign(P, { readings, reason, follow, play, made, pairs, layout, moves, short, long });
})();
