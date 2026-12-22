/* Same rule, new things. Two to four rows of figures were all changed by the same rule. The player does it to a row of numbers and lays the new row card by card.
   item.data { ex: [{ f, b, x, y, g }] the rows of figures: x became y. A row is a list of codes, and f says which look they are: size and fill 1 to 3, count 1 to 4, shape 0 to 3, corner 3 or 4, two (10 × shape + fill),
                       chief (below 10: dots, from 10 on: a shape); g: the look of y if it is another one ('dots'); b: the rest of the figure [shape, fill, size, count],
               nx: rows of numbers that are given as well (heights 1 to 3), q: the row of numbers, strip: [lowest, highest] if a strip of numbers stands on the plate, two: true if every card has two digits,
               rule: name of the reading, more: families of readings that are looked at as well, door, why, win, also: other answers that are right, free: every number is right that lies between its two neighbours }
   mute readings guard against a second meaning of a word; they are never put into anybody’s mouth
   answer     the new row as digits                 work { a: [digits], i: where the next digit goes }
   P.reads    everything one may read in such rows, written once and played on both materials: { id, w, say(words) at most nine words, f(row, scale) → [[value, place it came from or -1], …] or null }
              scale { lo, hi, order: false if there is no more and less, num: true for numbers }
   P.build    works out the rows, throws the puzzle away if another reading fits all rows and gives another row of numbers. Ideas: data/ideas/carry.js */
(function () {
  'use strict';
  const TR = globalThis.TR, F = TR.worlds.figures, N = TR.worlds.numbers, same = TR.same, cap = s => s[0].toUpperCase() + s.slice(1), sum = TR.sum, abs = Math.abs;
  let last = { w: 336, h: 300 };

  /* ---------- the two materials ---------- */
  const SCALE = { size: { lo: 1, hi: 3, order: true }, fill: { lo: 1, hi: 3, order: true }, count: { lo: 1, hi: 4, order: true }, shape: {}, corner: { lo: 3, hi: 4 }, two: {}, chief: {}, dots: { lo: 1, hi: 4, order: true } };
  const WORDS = { size: ['the biggest', 'the smallest'], fill: ['the darkest', 'the lightest'], count: ['the biggest group', 'the smallest group'], num: ['the highest', 'the lowest'] }, words = f => { const w = WORDS[f] || WORDS.num, some = (t, n) => t.replace('the ', n ? `the ${N.word(n)} ` : 'the ').replace(/group$/, 'groups'); return { top: w[0], low: w[1], tops: n => some(w[0], n), lows: n => some(w[1], n) }; };
  const figure = (f, b, v) => { const a = b.slice(); if (f === 'size') a[2] = v - 1; else if (f === 'fill') a[1] = v - 1; else if (f === 'count') a[3] = v; else if (f === 'shape') a[0] = v; else if (f === 'corner') a[0] = v === 3 ? 2 : 1; else if (f === 'two') { a[0] = Math.floor(v / 10) - 1; a[1] = v % 10 - 1; } else if (f === 'dots' || v < 10) return [0, 2, 1, v]; else a[0] = v - 10; return a; };
  const scale = D => ({ lo: D.strip ? D.strip[0] : 1, hi: D.strip ? D.strip[1] : 9, order: !D.two, num: true, two: D.two });
  /** All rows that show the rule: the figures first, then given rows of numbers. */
  const rows = D => D.ex.map(e => ({ x: e.x, y: e.y, S: SCALE[e.f], f: e.f, e, own: e })).concat((D.nx || []).map(e => ({ x: e.x, y: e.y, S: scale(D), f: 'num', own: e })));

  /* ---------- everything one may do to a row ---------- */
  const R = {}, add = (id, w, say, f, mute) => { R[id] = { id, w, say: typeof say === 'string' ? () => say : say, f, mute: !!mute }; }, ord = f => (x, S) => S.order ? f(x, S) : null;
  const all = x => x.map((v, i) => [v, i]), out = (x, k) => all(x).filter((_, i) => i !== k), put = (x, k, j) => { const l = out(x, k); l.splice(j, 0, [x[k], k]); return l; }, only = (x, k) => k < 0 || k >= x.length ? null : [[x[k], k]], swap = (x, i, j) => { const l = all(x); [l[i], l[j]] = [l[j], l[i]]; return l; };
  /* Two are equally high: who is “the highest”? tie 0: nobody, the reading says nothing. 1 to 4: the first or the last of them; ways() below tries all of them before a row may say no. */
  let tie = 0; const pick = (l, first) => l.length === 1 ? l[0] : tie && l.length ? l[first ? 0 : l.length - 1] : -1, where = (x, v) => x.map((u, i) => u === v ? i : -1).filter(i => i >= 0), centre = x => x.length % 2 ? (x.length - 1) / 2 : tie ? x.length / 2 - tie % 2 : -1;
  const top = x => pick(where(x, Math.max(...x)), tie === 1 || tie === 3), low = x => pick(where(x, Math.min(...x)), tie === 1 || tie === 4), sorted = (x, d) => all(x).sort((a, b) => d * (a[0] - b[0]) || a[1] - b[1]), each = (x, f) => x.map((v, i) => [f(v, i), i]), mean = x => sum(x) / x.length;
  const median = x => x.length % 2 ? x.slice().sort((a, b) => a - b)[(x.length - 1) / 2] : tie ? x.slice().sort((a, b) => a - b)[x.length / 2 - tie % 2] : null, legal = (l, S) => l && l.every(t => Number.isInteger(t[0]) && t[0] >= (S.lo || 0) && (S.hi === undefined || t[0] <= S.hi)) ? l : null, K = (f, need) => (x, S) => need && !S.order ? null : f(x, S);
  add('nothing', 1, 'nothing changes', x => all(x)); add('round', 1, 'turned round', x => all(x).reverse());
  add('up', 1.5, t => `sorted, ${t.low} first`, ord(x => sorted(x, 1))); add('down', 1.5, t => `sorted, ${t.top} first`, ord(x => sorted(x, -1)));
  add('topfront', 2, t => `${t.top} goes to the front`, ord(x => top(x) < 0 ? null : put(x, top(x), 0))); add('topend', 2, t => `${t.top} goes to the end`, ord(x => top(x) < 0 ? null : put(x, top(x), x.length)));
  add('lowfront', 2, t => `${t.low} goes to the front`, ord(x => low(x) < 0 ? null : put(x, low(x), 0))); add('lowend', 2, t => `${t.low} goes to the end`, ord(x => low(x) < 0 ? null : put(x, low(x), x.length)));
  add('ends', 1.5, 'the first and the last swap', x => swap(x, 0, x.length - 1)); add('toplow', 2.5, t => `${t.top} and ${t.low} swap`, ord(x => top(x) < 0 || low(x) < 0 ? null : swap(x, top(x), low(x))));
  add('firsttop', 2.5, t => `the first and ${t.top} swap`, ord(x => top(x) < 0 ? null : swap(x, 0, top(x)))); add('lasttop', 3, t => `the last and ${t.top} swap`, ord(x => top(x) < 0 ? null : swap(x, x.length - 1, top(x))));
  add('left', 1.5, 'the first goes to the end', x => put(x, 0, x.length)); add('right', 1.5, 'the last goes to the front', x => put(x, x.length - 1, 0)); add('left2', 2.5, 'the first two go to the end', x => all(x).slice(2).concat(all(x).slice(0, 2)));
  add('halves', 2.5, 'the two halves swap', x => { const h = x.length >> 1; return x.length % 2 && !tie ? null : all(x).slice(x.length - h).concat(all(x).slice(h, x.length - h), all(x).slice(0, h)); }); add('pairs', 2.5, 'two by two they swap', x => x.length % 2 && !tie ? null : x.map((_, i) => (i ^ 1) < x.length ? [x[i ^ 1], i ^ 1] : [x[i], i]));
  add('nofirst', 1.5, 'the first one leaves', x => out(x, 0)); add('nolast', 1.5, 'the last one leaves', x => out(x, x.length - 1)); add('nomid', 1.5, 'the one in the middle leaves', x => centre(x) < 0 ? null : out(x, centre(x))); add('nosecond', 2, 'the second one leaves', x => out(x, 1)); add('nothird', 2, 'the third one leaves', x => out(x, 2)); add('nobutlast', 2.5, 'the last but one leaves', x => out(x, x.length - 2));
  add('notop', 1.5, t => `${t.top} leaves`, ord(x => top(x) < 0 ? null : out(x, top(x)))); add('nolow', 1.5, t => `${t.low} leaves`, ord(x => low(x) < 0 ? null : out(x, low(x))));
  /** The one that is unlike all others: among figures by its look, among numbers by odd and even (or by standing far away, by the table of three, by high and low). */
  const lone = (x, kind) => { const k = x.map(kind), v = [...new Set(k)]; if (v.length !== 2 || x.length < 4) return -1; const a = k.filter(y => y === v[0]).length; return a === 1 ? k.indexOf(v[0]) : a === x.length - 1 ? k.indexOf(v[1]) : -1; }, far = x => { const d = x.map((v, i) => Math.min(...x.filter((_, j) => j !== i).map(u => abs(u - v)))), l = d.map((y, i) => y > 2 ? i : -1).filter(i => i >= 0); return l.length === 1 ? l[0] : -1; };
  const odd = (x, S, how) => S.num ? how === 'far' ? far(x) : lone(x, how === 'three' ? v => +(v % 3 === 0) : how === 'side' ? v => +(v > 5) : v => v % 2) : lone(x, v => v), get = f => (x, S) => { const k = f(x, S); return k < 0 ? null : k; };
  for (const [how, more] of [['', 0], ['far', 0.5], ['three', 1], ['side', 1]]) { const k = get((x, S) => odd(x, S, how)); add('odd' + how, 2.5 + more, 'the one unlike all others leaves', (x, S) => k(x, S) === null ? null : out(x, k(x, S))); add('oddfront' + how, 3 + more, 'the one unlike all others goes first', (x, S) => k(x, S) === null ? null : put(x, k(x, S), 0)); add('oddend' + how, 3 + more, 'the one unlike all others goes last', (x, S) => k(x, S) === null ? null : put(x, k(x, S), x.length)); add('oddtwice' + how, 3 + more, 'the one unlike all others comes twice', (x, S) => { const j = k(x, S); if (j === null) return null; const l = all(x); l.splice(j, 0, [x[j], j]); return l; }); if (how) for (const id of ['odd', 'oddfront', 'oddend', 'oddtwice']) R[id + how].mute = true; }
  add('first', 1.5, 'only the first one stays', x => only(x, 0)); add('lastone', 1.5, 'only the last one stays', x => only(x, x.length - 1)); add('middle', 1.5, 'only the one in the middle stays', x => only(x, centre(x))); add('placetwo', 2, 'only the second one stays', x => only(x, 1)); add('placethree', 2, 'only the third one stays', x => only(x, 2));
  add('top', 1.5, t => `only ${t.top} stays`, ord(x => top(x) < 0 ? null : only(x, top(x)))); add('low', 1.5, t => `only ${t.low} stays`, ord(x => low(x) < 0 ? null : only(x, low(x))));
  /** Second place: the next one after the best. With two best ones, or two next ones, it isn’t clear who is meant. */
  const place = (x, d, k) => { if (x.length <= k) return -1; const m = sorted(x, d).map(t => t[0]), s = [...new Set(m)]; if (tie > 2) return where(x, m[k])[0]; const l = where(x, s[k]); return m[k] === s[k] || tie ? pick(l, tie === 1) : -1; };
  add('second', 2.5, t => `only ${t.top.replace('the', 'the second')} stays`, ord(x => place(x, -1, 1) < 0 ? null : only(x, place(x, -1, 1)))); add('secondlow', 3, t => `only ${t.low.replace('the', 'the second')} stays`, ord(x => place(x, 1, 1) < 0 ? null : only(x, place(x, 1, 1))));
  add('median', 2.5, 'only the one in between stays', ord(x => { const m = median(x); return m === null ? null : only(x, pick(where(x, m), tie % 2)); }));
  const holes = x => { const l = []; for (let v = Math.min(...x) + 1; v < Math.max(...x); v++) if (!x.includes(v)) l.push(v); return l; };
  add('missing', 2.5, 'the one that is missing', ord(x => holes(x).length === 1 ? [[holes(x)[0], -1]] : null)); add('next', 2, 'the next one after them', ord((x, S) => legal([[Math.max(...x) + 1, -1]], S))); add('before', 2.5, 'the one before them', ord((x, S) => legal([[Math.min(...x) - 1, -1]], S))); add('meanone', 2.5, 'the average of them', ord((x, S) => legal([[mean(x), -1]], S))); add('under', 3, t => `one step below ${t.top}`, ord((x, S) => legal([[Math.max(...x) - 1, -1]], S))); add('medium', 2, 'always the medium one', ord((x, S) => legal([[(S.lo + S.hi) / 2, -1]], S))); add('apart', 3, 'how far apart they are', ord((x, S) => legal([[Math.max(...x) - Math.min(...x), -1]], S)));
  add('firstend', 2, 'the first comes again at the end', x => all(x).concat([[x[0], 0]])); add('lastfront', 2, 'the last also comes at the front', x => [[x[x.length - 1], x.length - 1]].concat(all(x))); add('lasttwice', 2, 'the last one comes twice', x => all(x).concat([[x[x.length - 1], x.length - 1]])); add('firsttwice', 2, 'the first one comes twice', x => [[x[0], 0]].concat(all(x)));
  add('midtwice', 2.5, 'the one in the middle comes twice', x => { const k = centre(x); if (k < 0) return null; const l = all(x); l.splice(k, 0, [x[k], k]); return l; }); add('toptwice', 2.5, t => `${t.top} comes twice`, ord(x => { if (top(x) < 0) return null; const l = all(x); l.splice(top(x), 0, [x[top(x)], top(x)]); return l; }));
  add('twice', 2, 'everyone comes twice', x => x.flatMap((v, i) => [[v, i], [v, i]])); add('thrice', 3, 'everyone comes three times', x => x.flatMap((v, i) => [[v, i], [v, i], [v, i]])); add('often', 3.5, 'each comes as often as it says', (x, S) => S.lo === undefined ? null : x.flatMap((v, i) => Array.from({ length: v }, () => [v, i])));
  add('endsstay', 2.2, 'only the first and the last stay', x => x.length > 2 ? [[x[0], 0], [x[x.length - 1], x.length - 1]] : null);
  for (const n of [2, 3]) { const w = N.word(n); add('keep' + n, 2 + n / 10, `only the first ${w} stay`, x => x.length > n ? all(x).slice(0, n) : null); add('tail' + n, 2.2 + n / 10, `only the last ${w} stay`, x => x.length > n ? all(x).slice(-n) : null); }
  add('nolast2', 2.2, 'the last two leave', x => x.length > 2 ? all(x).slice(0, -2) : null); add('nofirst2', 2.2, 'the first two leave', x => x.length > 2 ? all(x).slice(2) : null);
  add('there', 3, 'there and back again', x => all(x).concat(all(x).reverse())); add('thereonce', 3, 'there and back, the last only once', x => all(x).concat(all(x).reverse().slice(1)));
  add('plus', 2, 'everyone goes up one step', ord((x, S) => legal(each(x, v => v + 1), S))); add('minus', 2, 'everyone goes down one step', ord((x, S) => legal(each(x, v => v - 1), S))); add('pluscap', 2.5, 'everyone goes up as far as possible', ord((x, S) => each(x, v => Math.min(S.hi, v + 1)))); add('plustwo', 3, 'everyone goes up two steps', ord((x, S) => legal(each(x, v => v + 2), S)));
  add('alltop', 2, t => `all become like ${t.top}`, ord(x => each(x, () => Math.max(...x)))); add('alllow', 2, t => `all become like ${t.low}`, ord(x => each(x, () => Math.min(...x)))); add('allmid', 2, 'all become medium', ord((x, S) => legal(each(x, () => (S.lo + S.hi) / 2), S))); add('allmedian', 2.5, 'all become like the one in between', ord(x => median(x) === null ? null : each(x, () => median(x)))); add('allfirst', 2.5, 'all become like the first', x => each(x, () => x[0])); add('allhalf', 3, t => `all halfway between ${t.top} and ${t.low}`, ord((x, S) => legal(each(x, () => (Math.max(...x) + Math.min(...x)) / 2), S))); add('share', 2.5, 'they share, all get the same', ord((x, S) => legal(each(x, () => mean(x)), S)));
  add('wait', 3, t => `all go up one step, ${t.top} waits`, ord(x => each(x, v => Math.min(Math.max(...x), v + 1)))); add('sink', 3, t => `all go down one step, ${t.low} waits`, ord(x => each(x, v => Math.max(Math.min(...x), v - 1)))); add('topup', 3, t => `only ${t.top} goes up`, ord((x, S) => legal(each(x, v => v === Math.max(...x) ? v + 1 : v), S))); add('meet', 3.5, 'all go one step to the middle', ord((x, S) => { const m = (S.lo + S.hi) / 2; return each(x, v => abs(m - v) < 1 ? v : v + Math.sign(m - v)); }));
  const between = f => (x, S) => { const l = []; for (let i = 0; i < x.length; i++) { l.push([x[i], i]); if (i + 1 < x.length) l.push([f(x[i], x[i + 1], S), -1]); } return legal(l, S); };
  add('half', 3, 'what lies halfway comes in between', ord(between((a, b) => (a + b) / 2))); add('stepin', 2.8, 'one step more comes in between', ord(between(a => a + 1))); add('mediumin', 2.5, 'the medium one comes in between', ord(between((a, b, S) => (S.lo + S.hi) / 2))); add('gapin', 3.5, 'the difference comes in between', ord(between((a, b) => abs(a - b)))); add('towards', 3.5, 'one step towards the next comes between', ord(between((a, b) => a + Math.sign(b - a))));
  add('opposite', 3, 'each becomes its opposite', ord((x, S) => each(x, v => S.lo + S.hi - v))); add('trade', 3, t => `${t.top} and ${t.low} trade looks`, ord(x => { const a = Math.max(...x), b = Math.min(...x); return each(x, v => v === a ? b : v === b ? a : v); })); add('mirrorrow', 3.5, 'each becomes its opposite in this row', ord(x => { const a = Math.max(...x), b = Math.min(...x); return each(x, v => a + b - v); }));
  add('seen', 3, 'only those with more than everyone before', ord(x => all(x).filter(([v, i]) => x.slice(0, i).every(u => u < v)))); add('rise', 2.5, 'only those with more than the one before', ord(x => all(x).filter(([v, i]) => !i || v > x[i - 1]))); add('riseright', 2.7, 'only those with more than the one after', ord(x => all(x).filter(([v, i]) => i === x.length - 1 || v > x[i + 1]))); add('seenright', 3.5, 'only those with more than everyone after', ord(x => all(x).filter(([v, i]) => x.slice(i + 1).every(u => u < v))));
  add('peaks', 3.5, 'only those with more than both neighbours', ord(x => all(x).filter(([v, i]) => (i === 0 || v > x[i - 1]) && (i === x.length - 1 || v > x[i + 1])))); add('valleys', 3.5, 'only those with less than both neighbours', ord(x => all(x).filter(([v, i]) => (i === 0 || v < x[i - 1]) && (i === x.length - 1 || v < x[i + 1]))));
  const best = (x, d, n) => { const s = all(x).sort((a, b) => d * (a[0] - b[0]) || (tie % 2 ? 1 : -1) * (a[1] - b[1])); return x.length > n && (tie || s[n - 1][0] !== s[n][0]) ? s.slice(0, n).sort((a, b) => a[1] - b[1]) : null; };
  for (const n of [2, 3]) { add('best' + n, 2.5, t => `only ${t.tops(n)} stay`, ord(x => best(x, -1, n))); add('worst' + n, 2.5, t => `only ${t.lows(n)} stay`, ord(x => best(x, 1, n))); }
  add('high', 3, 'only the high ones stay', ord((x, S) => all(x).filter(([v]) => v > (S.lo + S.hi) / 2))); add('peak', 3, t => `only ${t.tops()} stay`, ord(x => all(x).filter(([v]) => v === Math.max(...x))));
  const near = (x, S) => { let m = 9, l = []; for (let i = 0; i < x.length; i++) for (let j = i + 1; j < x.length; j++) { const d = S.order ? abs(x[i] - x[j]) : x[i] === x[j] ? 0 : 9; if (d < m) { m = d; l = [[i, j]]; } else if (d === m && m < 9) l.push([i, j]); } return l.length === 1 ? l[0] : tie ? l[tie - 1] || null : null; }, two = (x, p) => p ? p.map(i => [x[i], i]) : null;
  add('near', 3, 'the two most alike stay', (x, S) => two(x, near(x, S))); add('equal', 2.5, 'only those with a twin stay', x => all(x).filter(([v]) => x.filter(u => u === v).length > 1)); add('parity', 3.5, 'the two of one kind stay', (x, S) => { const k = S.num ? v => v % 2 : v => v, g = [...new Set(x.map(k))].map(c => x.map((v, i) => k(v) === c ? i : -1).filter(i => i >= 0)).filter(l => l.length === 2); return g.length === 1 ? two(x, g[0]) : null; });
  add('single', 2.5, 'only those without a twin stay', x => all(x).filter(([v]) => x.filter(u => u === v).length === 1)); add('once', 2.5, 'nobody comes a second time', x => all(x).filter(([v, i]) => x.indexOf(v) === i));
  /* the same words, taken less strictly: “more” may mean “not less”, medium may count as high, two in the same place may both keep a place free */
  add('seenlike', 3.2, 'nobody before has more', ord(x => all(x).filter(([v, i]) => x.slice(0, i).every(u => u <= v))), true); add('riselike', 2.7, 'not less than the one before', ord(x => all(x).filter(([v, i]) => !i || v >= x[i - 1])), true); add('seenrightlike', 3.2, 'nobody after has more', ord(x => all(x).filter(([v, i]) => x.slice(i + 1).every(u => u <= v))), true); add('riserightlike', 2.7, 'not less than the one after', ord(x => all(x).filter(([v, i]) => i === x.length - 1 || v >= x[i + 1])), true); add('peakslike', 3.7, 'no neighbour has more', ord(x => all(x).filter(([v, i]) => (i === 0 || v >= x[i - 1]) && (i === x.length - 1 || v >= x[i + 1]))), true);
  add('peaksin', 3.6, 'more than both neighbours, never an end', ord(x => all(x).filter(([v, i]) => i > 0 && i < x.length - 1 && v > x[i - 1] && v > x[i + 1])), true); add('valleysin', 3.6, 'less than both neighbours, never an end', ord(x => all(x).filter(([v, i]) => i > 0 && i < x.length - 1 && v < x[i - 1] && v < x[i + 1])), true); add('valleyslike', 3.7, 'no neighbour has less', ord(x => all(x).filter(([v, i]) => (i === 0 || v <= x[i - 1]) && (i === x.length - 1 || v <= x[i + 1]))), true);
  add('highlike', 3.2, 'the low ones leave', ord((x, S) => all(x).filter(([v]) => v >= (S.lo + S.hi) / 2)), true); add('rankuplike', 3.7, 'how many are lower, and one', ord((x, S) => { const l = each(x, v => 1 + x.filter(u => u < v).length); return l; }), true); add('rankdownlike', 3.7, 'how many are higher, and one', ord(x => each(x, v => 1 + x.filter(u => u > v).length)), true); for (const d of [-1, 1]) add('secondrow' + d, 3, 'sorted, the one in second place', ord(x => x.length > 1 ? [sorted(x, d)[1]] : null), true);
  const dots = f => (x, S) => { const l = f(x, S); return l && l.every(t => t[0] > 0) ? l : null; };
  add('rankup', 3.5, t => `its place in line, ${t.low} is one`, ord(dots(x => each(x, v => 1 + new Set(x.filter(u => u < v)).size)))); add('rankdown', 3.5, t => `its place in line, ${t.top} is one`, ord(dots(x => each(x, v => 1 + new Set(x.filter(u => u > v)).size)))); add('kin', 3.5, 'how many of its kind there are', dots(x => each(x, v => x.filter(u => u === v).length))); add('seat', 2, 'one, two, three from the left', x => each(x, (v, i) => i + 1)); add('others', 4, 'how many there are of other kinds', dots(x => each(x, v => x.filter(u => u !== v).length)));
  const vanish = (x, hit, once) => { let l = all(x), go = true; while (go) { go = false; for (let i = 0; i + 1 < l.length; i++) if (hit(l[i][0], l[i + 1][0])) { l.splice(i, 2); go = !once; i = once ? i - 1 : l.length; } } return l; };
  add('cancel', 4, 'opposite neighbours vanish, again and again', ord((x, S) => vanish(x, (a, b) => a + b === S.lo + S.hi))); add('cancelonce', 3.5, 'opposite neighbours vanish, once', ord((x, S) => vanish(x, (a, b) => a + b === S.lo + S.hi, true))); add('pop', 3, 'equal neighbours vanish', x => vanish(x, (a, b) => a === b)); add('merge', 2.5, 'equal neighbours become one', x => all(x).filter(([v, i]) => !i || v !== x[i - 1]));
  add('cup', 5, 'two by two the better goes on', ord(x => { if (x.length !== 4) return null; const g = (i, j) => x[i] === x[j] ? tie ? [i, j] : null : x[i] > x[j] ? [i, j] : [j, i], a = g(0, 1), b = g(2, 3); if (!a || !b) return null; const c = g(a[0], b[0]); return c ? c.map(i => [x[i], i]) : null; }));
  add('besttwo', 3, t => `${t.top} first, then the second`, ord(x => { const s = sorted(x, -1); return s.length > 2 && (tie || (s[1][0] !== s[2][0] && s[0][0] !== s[1][0])) ? s.slice(0, 2) : null; })); add('halfbest', 4, 'the better one of each two', ord(x => x.length === 4 && (tie || (x[0] !== x[1] && x[2] !== x[3])) ? [x[0] > x[1] ? [x[0], 0] : [x[1], 1], x[2] > x[3] ? [x[2], 2] : [x[3], 3]] : null));
  add('path', 5, 'each says who is next', x => { const l = [], seen = new Set(); let i = 0; while (i >= 0 && i < x.length && !seen.has(i)) { seen.add(i); l.push([x[i], i]); if (x[i] - 1 === i) return l; i = x[i] - 1; } return null; }); add('pathend', 5, 'only the last one who is asked stays', x => { const l = R.path.f(x); return l ? l.slice(-1) : null; }); add('own', 3, 'who stands on their own number stays', x => all(x).filter(([v, i]) => v === i + 1));
  /* only among neighbours, or no matter where */
  add('nearby', 3.2, 'the two neighbours most alike stay', (x, S) => { let m = 9, l = []; for (let i = 1; i < x.length; i++) { const d = S.order ? abs(x[i] - x[i - 1]) : x[i] === x[i - 1] ? 0 : 9; if (d < m) { m = d; l = [i]; } else if (d === m && m < 9) l.push(i); } const i = l.length === 1 ? l[0] : tie ? l[tie - 1] : undefined; return i ? two(x, [i - 1, i]) : null; });
  add('together', 3.5, 'how many of its kind stand together', dots(x => each(x, (v, i) => { let a = i, b = i; while (a && x[a - 1] === v) a--; while (x[b + 1] === v) b++; return b - a + 1; })));
  const anywhere = back => ord((x, S) => { const gone = new Set(), at = x.map((_, i) => i); if (back) at.reverse(); for (const i of at) if (!gone.has(i)) { const j = at.find(j => j !== i && !gone.has(j) && x[i] + x[j] === S.lo + S.hi); if (j !== undefined) { gone.add(i); gone.add(j); } } return all(x).filter(([, i]) => !gone.has(i)); }); add('cancelany', 3.8, 'opposites vanish wherever they stand', anywhere(false)); add('cancelanyback', 3.8, 'opposites vanish wherever they stand', anywhere(true), true);
  /* one certain place, two neighbours, all alike */
  for (const [k, w] of [[1, 'second'], [2, 'third']]) { const there = f => x => x.length > k ? f(x) : null; add(w + 'front', 2.4 + k / 10, `the ${w} goes to the front`, there(x => put(x, k, 0))); add(w + 'end', 2.4 + k / 10, `the ${w} goes to the end`, there(x => put(x, k, x.length))); add(w + 'twice', 2.5 + k / 10, `the ${w} one comes twice`, there(x => { const l = all(x); l.splice(k, 0, [x[k], k]); return l; })); }
  add('swapfirst', 2.4, 'the first two swap', x => x.length > 1 ? swap(x, 0, 1) : null); add('swaplast', 2.4, 'the last two swap', x => x.length > 1 ? swap(x, x.length - 2, x.length - 1) : null); add('swapmid', 2.6, 'the two in the middle swap', x => x.length % 2 ? null : swap(x, x.length / 2 - 1, x.length / 2));
  add('allunder', 3, t => `all one step below ${t.top}`, ord((x, S) => legal(each(x, () => Math.max(...x) - 1), S))); add('allover', 3, t => `all one step above ${t.low}`, ord((x, S) => legal(each(x, () => Math.min(...x) + 1), S)));
  /* the same things looked at from below */
  add('deep', 3, t => `only ${t.lows()} stay`, ord(x => all(x).filter(([v]) => v === Math.min(...x)))); add('lowish', 3, 'only the low ones stay', ord((x, S) => all(x).filter(([v]) => v < (S.lo + S.hi) / 2))); add('lowishlike', 3.2, 'the high ones leave', ord((x, S) => all(x).filter(([v]) => v <= (S.lo + S.hi) / 2)), true);
  add('lowtwice', 2.5, t => `${t.low} comes twice`, ord(x => { const k = low(x); if (k < 0) return null; const l = all(x); l.splice(k, 0, [x[k], k]); return l; })); add('firstlow', 2.5, t => `the first and ${t.low} swap`, ord(x => low(x) < 0 ? null : swap(x, 0, low(x)))); add('lastlow', 3, t => `the last and ${t.low} swap`, ord(x => low(x) < 0 ? null : swap(x, x.length - 1, low(x))));
  add('lowdown', 3, t => `only ${t.low} goes down`, ord((x, S) => legal(each(x, v => v === Math.min(...x) ? v - 1 : v), S))); add('lowup', 3, t => `only ${t.low} goes up`, ord((x, S) => legal(each(x, v => v === Math.min(...x) ? v + 1 : v), S))); add('topdown', 3, t => `only ${t.top} goes down`, ord((x, S) => legal(each(x, v => v === Math.max(...x) ? v - 1 : v), S)));
  add('minuscap', 2.5, 'everyone goes down as far as possible', ord((x, S) => each(x, v => Math.max(S.lo, v - 1)))); add('minustwo', 3, 'everyone goes down two steps', ord((x, S) => legal(each(x, v => v - 2), S))); add('over', 3, t => `one step above ${t.low}`, ord((x, S) => legal([[Math.min(...x) + 1, -1]], S))); add('stepoff', 2.8, 'one step less comes in between', ord(between(a => a - 1)));
  add('worsttwo', 3, t => `${t.low} first, then the second`, ord(x => { const s = sorted(x, 1); return s.length > 2 && (tie || (s[1][0] !== s[2][0] && s[0][0] !== s[1][0])) ? s.slice(0, 2) : null; })); add('halfworst', 4, 'the lower one of each two', ord(x => x.length === 4 && (tie || (x[0] !== x[1] && x[2] !== x[3])) ? [x[0] < x[1] ? [x[0], 0] : [x[1], 1], x[2] < x[3] ? [x[2], 2] : [x[3], 3]] : null));
  add('sunk', 3, 'only those with less than everyone before', ord(x => all(x).filter(([v, i]) => x.slice(0, i).every(u => u > v)))); add('dip', 2.5, 'only those with less than the one before', ord(x => all(x).filter(([v, i]) => !i || v < x[i - 1]))); add('sunkright', 3.5, 'only those with less than everyone after', ord(x => all(x).filter(([v, i]) => x.slice(i + 1).every(u => u > v)))); add('dipright', 2.7, 'only those with less than the one after', ord(x => all(x).filter(([v, i]) => i === x.length - 1 || v < x[i + 1])));
  add('sunklike', 3.2, 'nobody before has less', ord(x => all(x).filter(([v, i]) => x.slice(0, i).every(u => u >= v))), true); add('diplike', 2.7, 'not more than the one before', ord(x => all(x).filter(([v, i]) => !i || v <= x[i - 1])), true); add('sunkrightlike', 3.2, 'nobody after has less', ord(x => all(x).filter(([v, i]) => x.slice(i + 1).every(u => u >= v))), true); add('diprightlike', 2.7, 'not more than the one after', ord(x => all(x).filter(([v, i]) => i === x.length - 1 || v <= x[i + 1])), true);
  const ten = v => Math.floor(v / 10), one = v => v % 10, pairwise = f => (x, S) => S.two || !S.num && x.every(v => v > 9) ? f(x) : null;
  add('walkone', 4, 'one half stays, the other walks on', pairwise(x => each(x, (v, i) => 10 * ten(v) + one(x[(i + x.length - 1) % x.length])))); add('walkoneback', 4, 'one half stays, the other walks back', pairwise(x => each(x, (v, i) => 10 * ten(v) + one(x[(i + 1) % x.length])))); add('walkten', 4, 'the front halves walk on', pairwise(x => each(x, (v, i) => 10 * ten(x[(i + x.length - 1) % x.length]) + one(v)))); add('walktenback', 4, 'the front halves walk back', pairwise(x => each(x, (v, i) => 10 * ten(x[(i + 1) % x.length]) + one(v)))); add('halvesround', 4, 'one half stays, the other turns round', pairwise(x => each(x, (v, i) => 10 * ten(v) + one(x[x.length - 1 - i]))));
  for (const [id, d, w] of [['halfup', 1, 'up'], ['halfdown', -1, 'down']]) add(id, 3.5, `one half stays, the other goes one step ${w}`, (x, S) => S.two || (!S.num && x.every(v => v > 9)) ? each(x, v => { const m = S.num ? 9 : 3; return 10 * ten(v) + (one(v) - 1 + d + m) % m + 1; }) : null);
  /* the first one gives an order to the others */
  const chief = f => x => { const n = x[0], l = all(x).slice(1); return n >= 1 && n <= l.length ? f(l, n) : null; };
  add('chiefwalk', 4, 'the first says how far they walk', chief((l, n) => l.slice(n).concat(l.slice(0, n)))); add('chiefback', 4, 'the first says how far they walk back', chief((l, n) => l.slice(-n).concat(l.slice(0, -n)))); add('chiefout', 4, 'the first says who leaves', chief((l, n) => l.filter((_, i) => i !== n - 1))); add('chiefkeep', 4, 'the first says how many stay', chief((l, n) => l.slice(0, n))); add('chiefone', 4, 'the first says who stays', chief((l, n) => [l[n - 1]])); add('chieffirst', 4, 'the first says who goes first', chief((l, n) => [l[n - 1]].concat(l.filter((_, i) => i !== n - 1)))); add('chieftwice', 4, 'the first says who comes twice', chief((l, n) => l.flatMap((t, i) => i === n - 1 ? [t, t] : [t]))); add('chiefdrop', 4, 'the first says how many leave', chief((l, n) => l.slice(n)));
  for (const k of ['round', 'left', 'right', 'nofirst', 'nolast', 'firsttwice', 'lasttwice']) add('rest' + k, 2.5, 'the first leaves, then: ' + R[k].say(), x => { const l = R[k].f(x.slice(1)); return l && x.length > 2 ? l.map(([v, i]) => [v, i + 1]) : null; });

  /* one thing decides: which of two things is done to the row */
  const ASK = {
    ends: ['ends alike', x => x[0] === x[x.length - 1]], fall: ['first above last', (x, S) => S.order ? x[0] > x[x.length - 1] : null], twins: ['with twins', x => x.some((v, i) => i && v === x[i - 1])], front: ['top first', (x, S) => !S.order || (x[0] === Math.max(...x) && top(x) < 0) ? null : top(x) === 0], even: ['four of them', x => x.length % 2 === 0]
  };
  const DO = ['round', 'nofirst', 'nolast', 'nomid', 'midtwice', 'firsttwice', 'lasttwice', 'ends', 'left', 'right', 'notop', 'topfront', 'nothing'];
  const choose = (q, a, b) => ({ id: `if_${q}_${a}_${b}`, w: 4.5, q, a, b, say: t => `${ASK[q][0]}: ${R[a].say(t)}`, f: (x, S) => { const c = ASK[q][1](x, S); return c === null ? null : R[c ? a : b].f(x, S); } });
  const pairsOf = () => { const l = []; for (const q in ASK) for (const a of DO) for (const b of DO) if (a !== b) l.push(choose(q, a, b)); return l; };
  let forks = null;
  const reading = id => R[id] || (/^if_/.test(id) ? choose(...id.split('_').slice(1)) : null);

  /* ---------- reading the rows ---------- */
  const vals = l => l && l.map(t => t[0]);
  /** Everything a reading may mean on this row: one row of cards, several if two are equal, none if it says nothing. */
  function ways(r, x, S) { const l = r.f(x, S), res = l ? [l] : []; if (!l && (HALF.has(r.id) || (S.order && TWINS.has(r.id) && new Set(x).size < x.length))) for (tie = 1; tie < (/^near/.test(r.id) ? 11 : 5); tie++) { const m = r.f(x, S); if (m && !res.some(o => same(vals(o), vals(m)))) res.push(m); } tie = 0; return res; }
  /** The readings that ask who is meant: among equal ones, or in the middle of an even row. */
  const TWINS = new Set(['topfront', 'topend', 'lowfront', 'lowend', 'toplow', 'firsttop', 'lasttop', 'notop', 'nolow', 'top', 'low', 'toptwice', 'second', 'secondlow', 'median', 'best2', 'best3', 'worst2', 'worst3', 'besttwo', 'halfbest', 'cup', 'lowtwice', 'firstlow', 'lastlow', 'worsttwo', 'halfworst']), HALF = new Set(['near', 'nearby', 'nomid', 'middle', 'midtwice', 'halves', 'pairs', 'median', 'allmedian']);
  const digits = (D, l) => D.two ? l.flatMap(v => [Math.floor(v / 10), v % 10]) : l;
  const is = (o, y) => o.length === y.length && o.every((t, i) => t[0] === y[i]), known = new WeakMap(), numeral = (D, l) => l.filter(s => s.length && s.every(t => Number.isInteger(t[0]) && t[0] > 0 && (D.two || t[0] < 10))).map(s => digits(D, vals(s)));
  /** Does this reading make this row what it became? Worked out once for every row. */
  function fits(l, id) { let m = known.get(l.own); if (!m) known.set(l.own, m = {}); return id in m ? m[id] : m[id] = ways(R[id], l.x, l.S).some(o => is(o, l.y)); }
  /** One reading on all rows: { r, good: rows that come out right, stop: the first row that doesn't | null, says: what it gives for the numbers | null, all: everything it may give }. */
  function follow(D, r, L) {
    L = L || rows(D); let good = 0, stop = null, all = null;
    for (let k = 0; k < L.length; k++) { const c = r.q ? ASK[r.q][1](L[k].x, L[k].S) : 0; if (c !== null && fits(L[k], r.q ? c ? r.a : r.b : r.id)) good++; else { stop = k; break; } }
    return { r, good, stop, get all() { return all || (all = numeral(D, ways(r, D.q, scale(D)))); }, get says() { return this.all[0] || null; } };
  }
  const kept = new WeakMap();
  function readings(D) {
    let l = kept.get(D); if (l) return l;
    const list = Object.values(R), L = rows(D); if (D.fork) list.push(...(forks || (forks = pairsOf())));
    l = list.map(r => follow(D, r, L)); kept.set(D, l); return l;
  }
  /** Why this row? right · breaks (q, it stops in row q.stop) · heavier · none */
  function reason(it, a) {
    const D = it.data; if (right(it, a)) return { end: 'right' };
    const L = readings(D).filter(q => !q.r.mute && q.all.some(x => same(x, a))), score = q => 1.6 * q.good - q.r.w + (q.r.id === D.door ? 9 : 0), fits = L.filter(q => q.stop === null), stops = L.filter(q => q.stop !== null).sort((x, y) => score(y) - score(x));
    return fits.length ? { end: 'heavier', q: fits[0] } : stops.length ? { end: 'breaks', q: stops[0] } : { end: 'none' };
  }
  const inner = (q, a) => a.length === 2 * q.length - 1 && a.every((v, i) => i % 2 ? (v - a[i - 1]) * (a[i + 1] - v) > 0 : v === q[i / 2]);
  const right = (it, a) => same(a, it.answer) || (it.data.also || []).some(x => same(x, a)) || (!!it.data.free && inner(it.data.q, a));

  /* ---------- where everything stands ---------- */
  function layout(D, box) {
    const L = rows(D), w = Math.floor(Math.min(box.w, 600)), nIn = Math.max(...L.map(r => r.x.length)), nOut = Math.max(...L.map(r => r.y.length)), per = w < 316 ? 6 : 8, lines = per < 8 ? 2 : 1, strip = D.strip ? 24 : 0;
    let size = Math.min(46, Math.floor((w - (per - 1) * 4) / per)); const room = () => (box.h - strip - size - 26 - lines * (size + 6) - (strip ? 18 : 10)) / L.length - 6; while (size > 36 && room() < 27) size--;      // the cards give way before the figures get too small
    const s = Math.floor(TR.clamp(Math.min((w - 31) / (nIn + nOut), room()), 22, 52));
    return { w, s, nIn, nOut, per, size, lines, L, strip };
  }
  const arrow = '<svg class="carry-to" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12h16M13 6l6.500 6-6.500 6"/></svg>', TICK = '<svg class="carry-mark ok" viewBox="0 0 24 24" aria-hidden="true"><path d="m5 13 5 5L19 7"/></svg>', CROSS = '<svg class="carry-mark no" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';
  const many = (r, v, y) => { const f = y && r.e.g || r.e.f; return f === 'count' || f === 'dots' || (f === 'chief' && v < 10) ? 4 : 1; };
  const card = (r, v, s, y) => r.f === 'num' ? `<b class="carry-num" style="font-size:${Math.min(24, Math.round(s * (v > 9 ? 0.5 : 0.62)))}px">${v}</b>` : F.draw(figure(y && r.e.g || r.e.f, r.e.b, v), { w: s - 9, h: s - 9 }, { max: s, most: many(r, v, y) });
  /** One row. o: { fly: a list of [value, from]: copies that still stand on the row before, made: the row a reading makes, ok, no } */
  function line(D, g, k, o) {
    o = o || {}; const r = g.L[k], s = g.s, cell = (x, html, key, cls) => `<span class="carry-f${cls || ''}" style="left:${x}px;width:${s - 3}px;height:${s - 3}px"${key ? ` data-k="${key}"` : ''}>${html}</span>`, off = g.nIn * s + 30, x0 = (g.nIn - r.x.length) * s, used = {};
    let h = r.x.map((v, i) => cell(x0 + i * s, card(r, v, s))).join('') + `<span class="carry-mid" style="left:${g.nIn * s}px;height:${s}px">${o.ok ? TICK : arrow}</span>`;
    const flies = (l, cls, half) => l.map(([v, i], j) => { const n = used[i] = (used[i] || 0) + 1; return cell(o.fly && i >= 0 ? x0 + i * s : off + j * s, card(r, v, s, !o.fly || i < 0 || !r.e || !r.e.g), `e${k}-${i < 0 ? 'n' + j : i + '-' + n}`, (cls || '') + (o.fly && i < 0 ? ' new' : '')); }).join('');
    if (o.fly) h += flies(o.fly);
    else if (o.made) h += flies(o.made, o.no ? ' wrong' : '');
    else h += r.y.map((v, j) => cell(off + j * s, card(r, v, s, true))).join('');
    if (o.no) h = r.x.map((v, i) => cell(x0 + i * s, card(r, v, s))).join('') + `<span class="carry-mid carry-both" style="left:${g.nIn * s}px;height:${s}px">${CROSS}${TICK}</span><span class="carry-clash" style="left:${off}px;height:${s}px"><span>${o.made.length ? o.made.map(([v]) => small(r, v, s, o.made.length, g, off)).join('') : `<i class="carry-none" style="width:${s - 3}px;height:${(s / 2 - 1).toFixed(1)}px">–</i>`}</span><span>${r.y.map(v => small(r, v, s, r.y.length, g, off)).join('')}</span></span>`;
    return h;
  }
  /** A card in half the height: where a wrong row and the real one stand below each other. */
  const small = (r, v, s, n, g, off) => { const h = s / 2 - 1, w = Math.min(s - 3, ((g.w + (g.nIn + g.nOut) * s + 30) / 2 - off - 4) / n - 1); return `<i style="width:${w.toFixed(1)}px;height:${h.toFixed(1)}px">${r.f === 'num' ? `<b class="carry-num" style="font-size:${Math.round(h * 0.86)}px">${v}</b>` : F.draw(figure(r.e.g || r.e.f, r.e.b, v), { w: w - 2, h: h - 3 }, { max: h, most: many(r, v, true) })}</i>`; };
  const group = (D, a) => D.two ? Array.from({ length: Math.ceil(a.length / 2) }, (_, i) => a.slice(2 * i, 2 * i + 2)) : a.map(x => [x]);
  /** The numbers: the given row, and below it the cards that were laid. o: { fly, made, ok } as above */
  function numbers(D, g, w, o) {
    o = o || {}; const c = g.size, step = c + 4, c0 = Math.min(c, Math.floor((g.w + 4) / D.q.length) - 4), step0 = c0 + 4, x0 = Math.round((g.w - D.q.length * step0 + 4) / 2), cards = group(D, w.a), at = D.two ? Math.floor(w.i / 2) : w.i, n = cards.length, used = {}, font = Math.min(25, c * (D.two ? 0.5 : 0.6));
    const total = n + (o.shut || w.a.length >= MOST(D) ? 0 : 1), row = Math.min(total, g.per), left = Math.round((g.w - (Math.max(Math.min(row, g.per), 1) * step - 4)) / 2), pos = j => [left + (j % g.per) * step, c + 26 + Math.floor(j / g.per) * (c + 6)];
    const given = D.q.map((v, i) => `<span class="carry-card" style="left:${x0 + i * step0}px;top:0;width:${c0}px;height:${c}px;font-size:${Math.min(font, c0 * 0.6 + (D.two ? 0 : 1)).toFixed(1)}px">${v}</span>`).join(''), down = `<svg class="carry-down" viewBox="0 0 24 24" aria-hidden="true" style="left:${g.w / 2 - 10}px;top:${c + 3}px"><path d="M12 3v16M6 13l6 6.500 6-6.500"/></svg>`;
    let mine = '';
    if (o.fly) mine = o.fly.map(([v, i], j) => { const k = used[i] = (used[i] || 0) + 1, [x, y] = i < 0 ? pos(j) : [x0 + i * step0, 0]; return `<span class="carry-card mine${i < 0 ? ' new' : ''}" data-k="q${i < 0 ? 'n' + j : i + '-' + k}" style="left:${x}px;top:${y}px;width:${i < 0 ? c : c0}px;height:${c}px;font-size:${font}px">${v}</span>`; }).join('');
    else if (o.made) mine = o.made.map(([v, i], j) => { const k = used[i] = (used[i] || 0) + 1, [x, y] = pos(j); return `<span class="carry-card mine${o.ok ? ' right' : ''}" data-k="q${i < 0 ? 'n' + j : i + '-' + k}" style="left:${x}px;top:${y}px;width:${c}px;height:${c}px;font-size:${font}px">${v}</span>`; }).join('');
    else { mine = cards.map((d, j) => { const [x, y] = pos(j); return `<button class="carry-card mine${j === at && at < n ? ' at' : ''}" data-do="c${j}" style="left:${x}px;top:${y}px;width:${c}px;height:${c}px;font-size:${font}px" aria-label="card ${j + 1}: ${d.join('')}">${d.join('')}${D.two && d.length < 2 ? '<u>_</u>' : ''}</button>`; }).join(''); if (w.a.length < MOST(D)) { const [x, y] = pos(n); mine += `<button class="carry-card carry-slot${at >= n ? ' at' : ''}" data-do="c${n}" style="left:${x}px;top:${y}px;width:${c}px;height:${c}px" aria-label="next card"></button>`; } }
    return given + down + mine;
  }
  const MOST = D => D.two ? 12 : 8;                                      // digits a row can have
  const strip = (D, g) => { const [a, b] = D.strip, n = b - a + 1, c = Math.min(30, Math.floor(g.w / 9)); return `<div class="carry-strip" style="grid-template-columns:repeat(${n},${c}px)">${Array.from({ length: n }, (_, i) => `<i>${a + i}</i>`).join('')}</div>`; };

  /* ---------- the run ---------- */
  /** A reading plays row by row and stops at the first row that says something else. */
  function play(it, r, stop) {
    const D = it.data, g = layout(D, last), steps = [];
    g.L.forEach((row, k) => {
      if (stop !== null && k > stop) return; const W = ways(r, row.x, row.S), bad = k === stop, made = W.find(l => same(vals(l), row.y)) || W[0];
      if (!made) { steps.push({ at: 'e' + k, show: bad ? line(D, g, k, { made: [], no: true }) : null, ok: !bad, t: 'n' + k }); return; }      // the rule gives nothing here: no shape is the highest, nothing is bigger than big
      steps.push({ at: 'e' + k, show: line(D, g, k, { fly: made }), ok: true, t: 'a' + k }, { at: 'e' + k, show: line(D, g, k, { made, ok: !bad }), ok: true, t: 'b' + k });
      if (bad) steps.push({ at: 'e' + k, show: line(D, g, k, { made, no: true }), ok: false, t: 'c' + k });
    });
    return steps;
  }
  function finish(it, a) {
    const D = it.data, g = layout(D, last); let made = ruleOf(D).f(D.q, scale(D)); if (!made || !same(digits(D, vals(made)), a)) { const alt = (D.also || []).findIndex(x => same(x, a)); made = alt >= 0 ? R[D.alsoBy[alt]].f(D.q, scale(D)) : group(D, a).map((d, j) => [+d.join(''), D.free && j % 2 === 0 ? j / 2 : -1]); }
    return [{ at: 'q', show: numbers(D, g, { a, i: 0 }, { fly: made, shut: true }), ok: true, t: 'q' }, { at: 'q', show: numbers(D, g, { a, i: 0 }, { made, ok: true, shut: true }), ok: true, t: 'r' }];
  }
  const ruleOf = D => reading(D.rule);

  const P = TR.place({
    id: 'carry', name: 'Same rule, new things', version: 1, ruleFits: true,
    how: 'One rule made all the rows of figures. Do the same to the numbers: lay the new row card by card with the keys. It can be shorter or longer than the old one. Tap a card to change it.',
    levels: ['With one row of numbers', 'Only the thought', 'What lies in between', 'Beside and before', 'One gives the orders', 'From one to the next'],
    ideas: [], script: {}, controls: () => null, reads: R,

    start: () => ({ a: [], i: 0 }),
    plate(it, w, box) {
      const D = it.data, g = layout(D, box); last = box;
      return `<div class="carry" style="width:${g.w}px;--s:${g.s}px"><div class="carry-rows" style="width:${(g.nIn + g.nOut) * g.s + 30}px">${g.L.map((r, k) => `<div class="carry-row${r.f === 'num' ? ' given' : ''}" data-at="e${k}" style="height:${g.s + 6}px">${line(D, g, k)}</div>`).join('')}</div>${D.strip ? strip(D, g) : ''}<div class="carry-q" data-at="q" style="height:${g.size + 26 + g.lines * (g.size + 6)}px">${numbers(D, g, w)}</div></div>`;
    },
    tools: it => N.digits(it.data.strip ? it.data.strip[1] : 9),
    toolsHeight: () => 106,
    tap(it, w, id) {
      const D = it.data, k = +id.slice(1), most = MOST(D), two = D.two ? 2 : 1;
      if (/^c\d+$/.test(id)) { const i = Math.min(w.a.length, k * two); return i === w.i ? w : { a: w.a, i }; }
      if (id === 'del') { if (!w.a.length) return w; const i = w.i < w.a.length ? w.i : w.a.length - 1; return { a: w.a.filter((_, j) => j !== i), i: w.i < w.a.length ? w.i : i }; }
      if (!/^d[1-9]$/.test(id) || k > (D.strip ? D.strip[1] : 9) || (w.i >= most)) return w;
      const a = w.a.slice(); a[w.i] = k; return { a, i: w.i + 1 };
    },
    main: (it, w) => ({ label: 'Check', ready: w.a.length > 0 && !(it.data.two && w.a.length % 2), final: true, why: w.a.length ? 'Every card has two digits.' : 'Lay the new row with the keys.' }),
    value: (it, w) => w.a.slice(), fill: (it, a) => ({ a: a.slice(), i: a.length }), judge: (it, a) => ({ right: right(it, a) }),
    keys(it, w) { const m = { Delete: 'del' }, two = it.data.two ? 2 : 1, at = Math.floor(w.i / two); for (let d = 1; d < 10; d++) m[d] = 'd' + d; m.ArrowRight = 'c' + Math.min(Math.ceil(w.a.length / two), at + 1); m.ArrowLeft = 'c' + Math.max(0, at - 1); return m; },
    run(it, a, w) {
      const D = it.data, q = reason(it, a), next = { a: a.slice(), i: 0 };
      if (q.end === 'right') return { end: 'right', say: D.win, steps: play(it, ruleOf(D), null).concat(finish(it, a)), work: w };
      if (q.end === 'heavier') return { end: 'heavier', say: 'That fits too. A simpler rule gives something else.', steps: play(it, q.q.r, null), work: next };
      if (q.end === 'breaks') return { end: 'breaks', say: `“${cap(q.q.r.say(words(rows(D)[q.q.stop].f)))}”? Row ${q.q.stop + 1} says no.`, steps: play(it, q.q.r, q.q.stop), work: next };
      const A = group(D, a), B = group(D, it.answer), off = A.filter((x, i) => D.free ? i % 2 ? (a[i] - a[i - 1]) * (a[i + 1] - a[i]) <= 0 : a[i] !== D.q[i / 2] : !same(x, B[i])).length; return { end: 'none', say: A.length === B.length && !D.also ? `${off === A.length ? 'None' : cap(N.word(off))} of the ${N.word(A.length)} cards ${off === A.length ? 'fits' : off === 1 ? 'doesn’t fit' : 'don’t fit'}.` : 'I know no rule that gives this row.', steps: [], work: next };
    },
    tell(it) { return { say: it.data.why, steps: play(it, ruleOf(it.data), null).filter(s => !/^a/.test(s.t)).concat(finish(it, it.answer)), work: this.fill(it, it.answer) }; },
    refuted(it, a) { const q = reason(it, a); return q.end === 'breaks' ? { at: 'e' + q.q.stop } : null; },
    why: it => it.data.why,
    words(it, w) {
      const D = it.data, say = (r, l, y) => l.map(v => r.f === 'num' ? v : F.say(figure(y && r.e.g || r.e.f, r.e.b, v))).join(', ');
      return rows(D).map((r, k) => `Row ${k + 1}: ${say(r, r.x)}; became: ${say(r, r.y, true)}.`).join(' ') + ` ${D.strip ? `There are numbers from ${D.strip[0]} to ${D.strip[1]}. ` : ''}The numbers: ${D.q.join(', ')}. Your row: ${w.a.length ? group(D, w.a).map(d => d.join('')).join(', ') : 'empty'}.`;
    },
    demo(it) { const D = it.data, g = layout(D, last), r = ruleOf(D); return g.L.map((row, k) => { const m = r.f(row.x, row.S); return m ? [{ at: 'e' + k, show: line(D, g, k, { fly: m }), ok: true, t: 'a' }, { at: 'e' + k, show: line(D, g, k, { made: m }), ok: true, t: 'b' + k }] : []; }).flat().sort((x, y) => (x.t > y.t) - (x.t < y.t)); },
    looks: it => [{ a: Array.from({ length: MOST(it.data) }, (_, i) => i % (it.data.strip ? it.data.strip[1] : 9) + 1), i: 0 }, { a: [8], i: 1 }],
    thumb(it, box) {
      const D = it.data, r = rows(D)[0], n = r.x.length + r.y.length, s = Math.min(24, 136 / n), y = 6, a = group(D, it.answer).map(d => d.join('')), c = Math.min(20, 150 / (D.q.length + a.length + 1)), x0 = (160 - (n * s + 14)) / 2, x1 = (160 - ((D.q.length + a.length) * c + 14)) / 2, at = (v, x, side) => `<g transform="translate(${x.toFixed(1)} ${y})">${F.marks(figure(side && r.e.g || r.e.f, r.e.b, v), { w: s, h: s }, { max: s, most: 4 })}</g>`, num = (v, x, mine) => `<text x="${(x + c / 2).toFixed(1)}" y="58" text-anchor="middle" font-size="${Math.min(16, c * (D.two ? 0.72 : 0.9)).toFixed(1)}" font-weight="700"${mine ? ' style="fill:var(--mark)"' : ''}>${v}</text>`, to = (x, h) => `<path d="M${x.toFixed(1)} ${h}h8m-3-3 3.500 3-3.500 3" fill="none" stroke="currentColor" stroke-width="1.300"/>`;
      return `<svg viewBox="0 0 160 72" width="${box.w}" height="${box.h}" aria-hidden="true">${r.x.map((v, i) => at(v, x0 + i * s)).join('')}${to(x0 + r.x.length * s + 2, y + s / 2)}${r.y.map((v, i) => at(v, x0 + r.x.length * s + 14 + i * s, true)).join('')}${D.q.map((v, i) => num(v, x1 + i * c)).join('')}${to(x1 + D.q.length * c + 2, 53)}${a.map((v, i) => num(v, x1 + D.q.length * c + 14 + i * c, true)).join('')}</svg>`;
    }
  });

  /** Everything that could decide between two doings, and every doing: if some other pair fits all rows as well, what does it give for the numbers? */
  const GUARD = { ends: ASK.ends[1], fall: ASK.fall[1], twins: ASK.twins[1], front: ASK.front[1], even: ASK.even[1], alike: x => new Set(x).size < x.length, starts: x => x[0] === x[1], stops: x => x[x.length - 1] === x[x.length - 2], topend: (x, S) => S.order ? top(x) === x.length - 1 : null, lowfront: (x, S) => S.order ? low(x) === 0 : null, lowend: (x, S) => S.order ? low(x) === x.length - 1 : null, rises: (x, S) => S.order ? x.every((v, i) => !i || v >= x[i - 1]) : null, begins: (x, S) => S.order ? x[0] < x[1] : null, starts2: (x, S) => S.order ? x[0] > x[1] : null, last2: (x, S) => S.order ? x[x.length - 1] > x[x.length - 2] : null, ends2: (x, S) => S.order ? x[x.length - 2] < x[x.length - 1] : null, high: (x, S) => S.order ? 2 * x[0] > S.lo + S.hi : null, midtop: (x, S) => S.order ? x.length % 2 === 1 && top(x) === (x.length - 1) / 2 : null, twotop: (x, S) => S.order ? top(x) < 0 : null }, DOES = Object.keys(R).filter(id => !R[id].mute && !/^(chief|rest|walk|half(up|down|vesround)|often|path)/.test(id));
  function forked(D) {                                                   // rows of shapes know no more and less: they may count as yes or as no
    const L = rows(D), S = scale(D), res = [];
    for (const g in GUARD) for (const none of [false, true]) {
      const side = L.map(l => GUARD[g](l.x, l.S) ?? none), here = !!GUARD[g](D.q, S), mine = L.filter((_, k) => side[k] === here), other = L.filter((_, k) => side[k] !== here); if (!mine.length || !other.length || !DOES.some(id => other.every(l => fits(l, id)))) continue;
      for (const id of DOES) if (mine.every(l => fits(l, id))) res.push(...ways(R[id], D.q, S).map(vals));
    }
    return res;
  }
  const LIGHT = Object.values(R).sort((a, b) => a.w - b.w);              // the lightest first
  const PART = ['round', 'nofirst', 'nolast', 'left', 'right', 'notop', 'nolow', 'topfront', 'lowend', 'ends', 'once', 'plus', 'up', 'down', 'toplow'];
  /** What the numbers would give if it were only a matter of places, counted from the left or from the right: the same places stay in all rows, some of them twice. Or if all rows end alike, whatever they were. */
  function places(D) {
    const L = rows(D), n = L[0].y.length, res = []; if (D.two || L.some(l => l.y.length !== n)) return res; if (L.every(l => same(l.y, L[0].y))) res.push(L[0].y); if (L.some(l => n > l.x.length)) return res;
    const pick = (len, k) => { const l = []; const go = (from, p) => { if (p.length === k) return l.push(p); for (let i = from; i < len; i++) go(i, p.concat(i)); }; go(0, []); return l; }, least = Math.min(D.q.length, ...L.map(l => l.x.length));
    for (const back of [false, true]) for (const p of pick(least, n)) { const take = x => { const y = back ? x.slice().reverse() : x, z = p.map(i => y[i]); return back ? z.reverse() : z; }; if (L.every(l => same(take(l.x), l.y))) res.push(take(D.q)); } return res;
  }
  /** What two simple doings give, one after the other, if together they fit all rows. */
  function doubles(D) {
    const L = rows(D), S = scale(D), res = [], go = (a, b, x, s) => ways(R[a], x, s).map(vals).filter(u => u.length).flatMap(u => ways(R[b], u, s).map(vals)), less = id => /^no/.test(id) ? 1 : 0, by = L.map(l => l.x.length - l.y.length);
    if (D.two) return res; for (const a of PART) for (const b of PART) if ((a === 'once' || b === 'once' || by.every(n => n === less(a) + less(b))) && L.every(l => go(a, b, l.x, l.S).some(o => same(o, l.y)))) res.push(...go(a, b, D.q, S).filter(x => x.length)); return res;
  }

  /** Any two doings one after the other that are together no heavier than most: what they give for the numbers if they make all rows. */
  function chains(D, most) {
    const L = rows(D), S = scale(D), res = [], calm = LIGHT.filter(q => !q.mute && q.w < most), next = (r, x, s) => ways(r, x, s).map(vals).filter(u => u.length), seen = new Map();
    for (const a of calm) for (const u of next(a, L[0].x, L[0].S)) { const k = String(u), list = seen.get(k); if (list) list.push(a); else seen.set(k, Object.assign([a], { row: u })); }
    for (const list of seen.values()) for (const b of calm) {              // list: everything that makes this row out of the first one, the lightest first
      if (list[0].w + b.w > most) break; if (!ways(b, list.row, L[0].S).some(o => is(o, L[0].y))) continue;
      for (const a of list) if (a.w + b.w <= most && L.slice(1).every(l => next(a, l.x, l.S).some(v => ways(b, v, l.S).some(o => is(o, l.y))))) for (const v of next(a, D.q, S)) res.push(...next(b, v, S));
    }
    return res;
  }

  /* ---------- making a puzzle ---------- */
  /** o: { rule: name, ex: [[look, row], …], nx: [row, …], q: row of numbers, strip, two, fork, also: names of readings whose answer is right as well, trap: name of the wrong door | [names, the first that leads astray is taken], level, needs: no puzzle without a wrong door, why, win, law, bases } */
  P.build = function (r, o) {
    const rule = reading(o.rule), D = { ex: [], q: o.q, rule: o.rule }; for (const k of ['strip', 'two', 'fork', 'free', 'why', 'win']) if (o[k] !== undefined) D[k] = o[k];
    const shapes = r.shuffle([0, 1, 2, 3]), fills = r.shuffle([2, 0, 1]);
    for (const [k, [f, x, g]] of o.ex.entries()) {
      const y = vals(rule.f(x, SCALE[f])); if (!y || (same(x, y) && !o.still)) return null; const b = [shapes[k % 4], fills[k % 3], 2, 1]; if (f === 'fill') b[1] = 0; if (f === 'count') { b[2] = 1; if (b[1] === 1) b[1] = 2; } if (f === 'size' && b[1] === 1) b[1] = 0; if (o.bases && o.bases[k]) Object.assign(b, o.bases[k]);
      const e = { f, b, x, y }; if (g) e.g = g; if (y.length > 8) return null; D.ex.push(e);
    }
    if (o.nx) { D.nx = []; for (const x of o.nx) { const y = vals(rule.f(x, scale(D))); if (!y || same(x, y)) return null; D.nx.push({ x, y }); } }
    const s = rule.f(o.q, scale(D)); if (!s || !s.length || s.some(t => t[0] < 1 || (!o.two && t[0] > 9))) return null; const answer = digits(D, vals(s)); if (answer.length > 8 || (same(answer, digits(D, o.q)) && !o.still)) return null;
    if (o.also) { D.also = o.also.map(id => digits(D, vals(R[id].f(o.q, scale(D))))); D.alsoBy = o.also; }
    const item = { ask: o.ask || 'One rule made all these rows. Do the same to the numbers.', data: D, answer, trap: null }, L = rows(D), S = scale(D), said = {}, gives = q => said[q.id] || (said[q.id] = numeral(D, ways(q, o.q, S))), wrong = x => !right(item, x);
    if (LIGHT.some(q => L.every(l => fits(l, q.id)) && gives(q).some(wrong))) return null;      // one rule behind it
    if (doubles(D).concat(places(D), D.fork ? forked(D) : []).some(wrong)) return null;
    if (o.level > 3) {                                                   // the first row should seldom be enough, nor the last one
      const plain = l => { const q = LIGHT.find(q => !q.mute && fits(l, q.id) && gives(q).length); return !!q && !wrong(gives(q)[0]); }, sure = D.ex.map((_, k) => plain(L[k])), n = sure.length, order = D.ex.map((_, k) => k).sort((x, y) => sure[x] - sure[y] || x - y);
      if (n > 2 && !sure[order[1]]) order.push(...order.splice(1, 1)); D.ex = order.map(k => D.ex[k]);
      if ((sure[order[0]] && r.chance(0.7)) || (sure[order[n - 1]] && r.chance(0.55))) return null;
    }
    if (o.trap) {
      const door = [].concat(o.trap).map(id => follow(D, reading(id))).find(q => q.stop !== null && q.says && wrong(q.says));
      if (door) { D.door = door.r.id; item.trap = { move: 'fits', answer: door.says }; } else if (o.needs) return null;
    }
    if (!D.fork && !D.two && chains(D, rule.w).some(wrong)) return null;
    if (o.law) { if (!item.trap) return null; item.law = Object.assign({ without: item.trap.answer }, o.law); }
    return item;
  };
  Object.assign(P, { readings, reason, follow, ways, rows, figure, layout, right, digits, ASK, DO, cap, scales: SCALE, scale });
})();
