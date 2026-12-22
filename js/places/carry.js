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
  const WORDS = { size: ['the biggest', 'the smallest'], fill: ['the darkest', 'the lightest'], count: ['the biggest group', 'the smallest group'], num: ['the highest', 'the lowest'] }, words = f => { const w = WORDS[f] || WORDS.num; return { top: w[0], low: w[1] }; };
  const figure = (f, b, v) => { const a = b.slice(); if (f === 'size') a[2] = v - 1; else if (f === 'fill') a[1] = v - 1; else if (f === 'count') a[3] = v; else if (f === 'shape') a[0] = v; else if (f === 'corner') a[0] = v === 3 ? 2 : 1; else if (f === 'two') { a[0] = Math.floor(v / 10) - 1; a[1] = v % 10 - 1; } else if (f === 'dots' || v < 10) return [0, 2, 1, v]; else a[0] = v - 10; return a; };
  const scale = D => ({ lo: D.strip ? D.strip[0] : 1, hi: D.strip ? D.strip[1] : 9, order: !D.two, num: true, two: D.two });
  /** All rows that show the rule: the figures first, then given rows of numbers. */
  const rows = D => D.ex.map(e => ({ x: e.x, y: e.y, S: SCALE[e.f], f: e.f, e })).concat((D.nx || []).map(e => ({ x: e.x, y: e.y, S: scale(D), f: 'num' })));

  /* ---------- everything one may do to a row ---------- */
  const R = {}, add = (id, w, say, f, mute) => { R[id] = { id, w, say: typeof say === 'string' ? () => say : say, f, mute: !!mute }; }, ord = f => (x, S) => S.order ? f(x, S) : null;
  const all = x => x.map((v, i) => [v, i]), out = (x, k) => all(x).filter((_, i) => i !== k), put = (x, k, j) => { const l = out(x, k); l.splice(j, 0, [x[k], k]); return l; }, only = (x, k) => k < 0 || k >= x.length ? null : [[x[k], k]], swap = (x, i, j) => { const l = all(x); [l[i], l[j]] = [l[j], l[i]]; return l; };
  const top = x => { const m = Math.max(...x), k = x.indexOf(m); return x.lastIndexOf(m) === k ? k : -1; }, low = x => { const m = Math.min(...x), k = x.indexOf(m); return x.lastIndexOf(m) === k ? k : -1; }, sorted = (x, d) => all(x).sort((a, b) => d * (a[0] - b[0]) || a[1] - b[1]), each = (x, f) => x.map((v, i) => [f(v, i), i]), mean = x => sum(x) / x.length;
  const median = x => x.length % 2 ? x.slice().sort((a, b) => a - b)[(x.length - 1) / 2] : null, mid = x => (x.length - 1) / 2, legal = (l, S) => l && l.every(t => Number.isInteger(t[0]) && t[0] >= (S.lo || 0) && (S.hi === undefined || t[0] <= S.hi)) ? l : null, K = (f, need) => (x, S) => need && !S.order ? null : f(x, S);
  add('nothing', 1, 'nothing changes', x => all(x)); add('round', 1, 'turned round', x => all(x).reverse());
  add('up', 1.5, t => `sorted, ${t.low} first`, ord(x => sorted(x, 1))); add('down', 1.5, t => `sorted, ${t.top} first`, ord(x => sorted(x, -1)));
  add('topfront', 2, t => `${t.top} goes to the front`, ord(x => top(x) < 0 ? null : put(x, top(x), 0))); add('topend', 2, t => `${t.top} goes to the end`, ord(x => top(x) < 0 ? null : put(x, top(x), x.length)));
  add('lowfront', 2, t => `${t.low} goes to the front`, ord(x => low(x) < 0 ? null : put(x, low(x), 0))); add('lowend', 2, t => `${t.low} goes to the end`, ord(x => low(x) < 0 ? null : put(x, low(x), x.length)));
  add('ends', 1.5, 'the first and the last swap', x => swap(x, 0, x.length - 1)); add('toplow', 2.5, t => `${t.top} and ${t.low} swap`, ord(x => top(x) < 0 || low(x) < 0 ? null : swap(x, top(x), low(x))));
  add('firsttop', 2.5, t => `the first and ${t.top} swap`, ord(x => top(x) < 0 ? null : swap(x, 0, top(x)))); add('lasttop', 3, t => `the last and ${t.top} swap`, ord(x => top(x) < 0 ? null : swap(x, x.length - 1, top(x))));
  add('left', 1.5, 'the first goes to the end', x => put(x, 0, x.length)); add('right', 1.5, 'the last goes to the front', x => put(x, x.length - 1, 0)); add('left2', 2.5, 'the first two go to the end', x => all(x).slice(2).concat(all(x).slice(0, 2)));
  add('halves', 2.5, 'the two halves swap', x => x.length % 2 ? null : all(x).slice(x.length / 2).concat(all(x).slice(0, x.length / 2))); add('pairs', 2.5, 'two by two they swap', x => x.length % 2 ? null : x.map((_, i) => [x[i ^ 1], i ^ 1]));
  add('nofirst', 1.5, 'the first one leaves', x => out(x, 0)); add('nolast', 1.5, 'the last one leaves', x => out(x, x.length - 1)); add('nomid', 1.5, 'the one in the middle leaves', x => x.length % 2 ? out(x, mid(x)) : null); add('nosecond', 2, 'the second one leaves', x => out(x, 1)); add('nothird', 2, 'the third one leaves', x => out(x, 2)); add('nobutlast', 2.5, 'the last but one leaves', x => out(x, x.length - 2));
  add('notop', 1.5, t => `${t.top} leaves`, ord(x => top(x) < 0 ? null : out(x, top(x)))); add('nolow', 1.5, t => `${t.low} leaves`, ord(x => low(x) < 0 ? null : out(x, low(x))));
  /** The one that is unlike all others: among figures by its look, among numbers by odd and even (or by standing far away, by the table of three, by high and low). */
  const lone = (x, kind) => { const k = x.map(kind), v = [...new Set(k)]; if (v.length !== 2 || x.length < 4) return -1; const a = k.filter(y => y === v[0]).length; return a === 1 ? k.indexOf(v[0]) : a === x.length - 1 ? k.indexOf(v[1]) : -1; }, far = x => { const d = x.map((v, i) => Math.min(...x.filter((_, j) => j !== i).map(u => abs(u - v)))), l = d.map((y, i) => y > 2 ? i : -1).filter(i => i >= 0); return l.length === 1 ? l[0] : -1; };
  const odd = (x, S, how) => S.num ? how === 'far' ? far(x) : lone(x, how === 'three' ? v => +(v % 3 === 0) : how === 'side' ? v => +(v > 5) : v => v % 2) : lone(x, v => v), get = f => (x, S) => { const k = f(x, S); return k < 0 ? null : k; };
  for (const [how, more] of [['', 0], ['far', 0.5], ['three', 1], ['side', 1]]) { const k = get((x, S) => odd(x, S, how)); add('odd' + how, 2.5 + more, 'the one unlike all others leaves', (x, S) => k(x, S) === null ? null : out(x, k(x, S))); add('oddfront' + how, 3 + more, 'the one unlike all others goes first', (x, S) => k(x, S) === null ? null : put(x, k(x, S), 0)); add('oddend' + how, 3 + more, 'the one unlike all others goes last', (x, S) => k(x, S) === null ? null : put(x, k(x, S), x.length)); add('oddtwice' + how, 3 + more, 'the one unlike all others comes twice', (x, S) => { const j = k(x, S); if (j === null) return null; const l = all(x); l.splice(j, 0, [x[j], j]); return l; }); if (how) for (const id of ['odd', 'oddfront', 'oddend', 'oddtwice']) R[id + how].mute = true; }
  add('first', 1.5, 'only the first one stays', x => only(x, 0)); add('lastone', 1.5, 'only the last one stays', x => only(x, x.length - 1)); add('middle', 1.5, 'only the one in the middle stays', x => x.length % 2 ? only(x, mid(x)) : null); add('placetwo', 2, 'only the second one stays', x => only(x, 1)); add('placethree', 2, 'only the third one stays', x => only(x, 2));
  add('top', 1.5, t => `only ${t.top} stays`, ord(x => top(x) < 0 ? null : only(x, top(x)))); add('low', 1.5, t => `only ${t.low} stays`, ord(x => low(x) < 0 ? null : only(x, low(x))));
  const place = (x, d, k) => { const s = [...new Set(x)].sort((a, b) => d * (a - b)); return s.length > k && x.filter(v => v === s[k]).length === 1 ? x.indexOf(s[k]) : -1; };
  add('second', 2.5, t => `only the second after ${t.top} stays`, ord(x => place(x, -1, 1) < 0 ? null : only(x, place(x, -1, 1)))); add('secondlow', 3, t => `only the second after ${t.low} stays`, ord(x => place(x, 1, 1) < 0 ? null : only(x, place(x, 1, 1))));
  add('median', 2.5, 'only the one in between stays', ord(x => { const m = median(x); return m === null || x.filter(v => v === m).length > 1 ? null : only(x, x.indexOf(m)); }));
  const holes = x => { const l = []; for (let v = Math.min(...x) + 1; v < Math.max(...x); v++) if (!x.includes(v)) l.push(v); return l; };
  add('missing', 2.5, 'the one that is missing', ord(x => holes(x).length === 1 ? [[holes(x)[0], -1]] : null)); add('next', 2, 'the next one after them', ord((x, S) => legal([[Math.max(...x) + 1, -1]], S))); add('before', 2.5, 'the one before them', ord((x, S) => legal([[Math.min(...x) - 1, -1]], S))); add('meanone', 2.5, 'the average of them', ord((x, S) => legal([[mean(x), -1]], S))); add('under', 3, t => `one step below ${t.top}`, ord((x, S) => legal([[Math.max(...x) - 1, -1]], S))); add('medium', 2, 'always the medium one', ord((x, S) => legal([[(S.lo + S.hi) / 2, -1]], S))); add('apart', 3, 'how far apart they are', ord((x, S) => legal([[Math.max(...x) - Math.min(...x), -1]], S)));
  add('firstend', 2, 'the first comes again at the end', x => all(x).concat([[x[0], 0]])); add('lastfront', 2, 'the last also comes at the front', x => [[x[x.length - 1], x.length - 1]].concat(all(x))); add('lasttwice', 2, 'the last one comes twice', x => all(x).concat([[x[x.length - 1], x.length - 1]])); add('firsttwice', 2, 'the first one comes twice', x => [[x[0], 0]].concat(all(x)));
  add('midtwice', 2.5, 'the one in the middle comes twice', x => { if (x.length % 2 === 0) return null; const l = all(x); l.splice(mid(x), 0, [x[mid(x)], mid(x)]); return l; }); add('toptwice', 2.5, t => `${t.top} comes twice`, ord(x => { if (top(x) < 0) return null; const l = all(x); l.splice(top(x), 0, [x[top(x)], top(x)]); return l; }));
  add('twice', 2, 'everyone comes twice', x => x.flatMap((v, i) => [[v, i], [v, i]])); add('thrice', 3, 'everyone comes three times', x => x.flatMap((v, i) => [[v, i], [v, i], [v, i]])); add('often', 3.5, 'each comes as often as it says', (x, S) => S.lo === undefined ? null : x.flatMap((v, i) => Array.from({ length: v }, () => [v, i])));
  for (const n of [2, 3]) { const w = N.word(n); add('keep' + n, 2 + n / 10, `only the first ${w} stay`, x => x.length > n ? all(x).slice(0, n) : null); add('tail' + n, 2.2 + n / 10, `only the last ${w} stay`, x => x.length > n ? all(x).slice(-n) : null); }
  add('nolast2', 2.2, 'the last two leave', x => x.length > 2 ? all(x).slice(0, -2) : null); add('nofirst2', 2.2, 'the first two leave', x => x.length > 2 ? all(x).slice(2) : null);
  add('there', 3, 'there and back again', x => all(x).concat(all(x).reverse())); add('thereonce', 3, 'there and back, the last only once', x => all(x).concat(all(x).reverse().slice(1)));
  add('plus', 2, 'everyone goes up one step', ord((x, S) => legal(each(x, v => v + 1), S))); add('minus', 2, 'everyone goes down one step', ord((x, S) => legal(each(x, v => v - 1), S))); add('pluscap', 2.5, 'everyone goes up as far as possible', ord((x, S) => each(x, v => Math.min(S.hi, v + 1)))); add('plustwo', 3, 'everyone goes up two steps', ord((x, S) => legal(each(x, v => v + 2), S)));
  add('alltop', 2, t => `all become like ${t.top}`, ord(x => each(x, () => Math.max(...x)))); add('alllow', 2, t => `all become like ${t.low}`, ord(x => each(x, () => Math.min(...x)))); add('allmid', 2, 'all become medium', ord((x, S) => legal(each(x, () => (S.lo + S.hi) / 2), S))); add('allmedian', 2.5, 'all become like the one in between', ord(x => median(x) === null ? null : each(x, () => median(x)))); add('allfirst', 2.5, 'all become like the first', x => each(x, () => x[0])); add('allhalf', 3, t => `all halfway between ${t.top} and ${t.low}`, ord((x, S) => legal(each(x, () => (Math.max(...x) + Math.min(...x)) / 2), S))); add('share', 2.5, 'they share, all get the same', ord((x, S) => legal(each(x, () => mean(x)), S)));
  add('wait', 3, t => `all go up one step, ${t.top} waits`, ord(x => each(x, v => Math.min(Math.max(...x), v + 1)))); add('sink', 3, t => `all go down one step, ${t.low} waits`, ord(x => each(x, v => Math.max(Math.min(...x), v - 1)))); add('topup', 3, t => `only ${t.top} goes up`, ord((x, S) => legal(each(x, v => v === Math.max(...x) ? v + 1 : v), S))); add('meet', 3.5, 'all go one step to the middle', ord((x, S) => { const m = (S.lo + S.hi) / 2; return each(x, v => abs(m - v) < 1 ? v : v + Math.sign(m - v)); }));
  const between = f => (x, S) => { const l = []; for (let i = 0; i < x.length; i++) { l.push([x[i], i]); if (i + 1 < x.length) l.push([f(x[i], x[i + 1], S), -1]); } return legal(l, S); };
  add('half', 3, 'what lies halfway comes in between', ord(between((a, b) => (a + b) / 2))); add('stepin', 3, 'one step more comes in between', ord(between(a => a + 1))); add('mediumin', 2.5, 'the medium one comes in between', ord(between((a, b, S) => (S.lo + S.hi) / 2))); add('gapin', 3.5, 'the difference comes in between', ord(between((a, b) => abs(a - b)))); add('towards', 3.5, 'one step towards the next comes between', ord(between((a, b) => a + Math.sign(b - a))));
  add('opposite', 3, 'each becomes its opposite', ord((x, S) => each(x, v => S.lo + S.hi - v))); add('trade', 3, t => `${t.top} and ${t.low} trade looks`, ord(x => { const a = Math.max(...x), b = Math.min(...x); return each(x, v => v === a ? b : v === b ? a : v); })); add('mirrorrow', 3.5, 'each becomes its opposite in this row', ord(x => { const a = Math.max(...x), b = Math.min(...x); return each(x, v => a + b - v); }));
  add('seen', 3, 'more than everyone before them', ord(x => all(x).filter(([v, i]) => x.slice(0, i).every(u => u < v)))); add('rise', 2.5, 'more than the one before', ord(x => all(x).filter(([v, i]) => !i || v > x[i - 1]))); add('seenright', 3.5, 'more than everyone after them', ord(x => all(x).filter(([v, i]) => x.slice(i + 1).every(u => u < v))));
  add('peaks', 3.5, 'more than both neighbours', ord(x => all(x).filter(([v, i]) => (i === 0 || v > x[i - 1]) && (i === x.length - 1 || v > x[i + 1])))); add('valleys', 3.5, 'fewer than both neighbours', ord(x => all(x).filter(([v, i]) => (i === 0 || v < x[i - 1]) && (i === x.length - 1 || v < x[i + 1]))));
  const best = (x, d, n) => { const s = x.slice().sort((a, b) => d * (a - b)); return x.length > n && s[n - 1] !== s[n] ? all(x).filter(([v]) => d < 0 ? v >= s[n - 1] : v <= s[n - 1]) : null; };
  for (const n of [2, 3]) { add('best' + n, 2.5, t => `only ${t.top} ${N.word(n)} stay`, ord(x => best(x, -1, n))); add('worst' + n, 2.5, t => `only ${t.low} ${N.word(n)} stay`, ord(x => best(x, 1, n))); }
  add('high', 3, 'only the high ones stay', ord((x, S) => all(x).filter(([v]) => v > (S.lo + S.hi) / 2))); add('peak', 3, t => `only ${t.top} ones stay`, ord(x => all(x).filter(([v]) => v === Math.max(...x))));
  const near = (x, S) => { let m = 99, p = null, n = 0; for (let i = 0; i < x.length; i++) for (let j = i + 1; j < x.length; j++) { const d = S.order ? abs(x[i] - x[j]) : x[i] === x[j] ? 0 : 9; if (d < m) { m = d; p = [i, j]; n = 1; } else if (d === m) n++; } return n === 1 && m < 9 ? p : null; }, two = (x, p) => p ? p.map(i => [x[i], i]) : null;
  add('near', 3, 'the two most alike stay', (x, S) => two(x, near(x, S))); add('equal', 2.5, 'only those with a twin stay', x => all(x).filter(([v]) => x.filter(u => u === v).length > 1)); add('parity', 3.5, 'the two of one kind stay', (x, S) => { const k = S.num ? v => v % 2 : v => v, g = [...new Set(x.map(k))].map(c => x.map((v, i) => k(v) === c ? i : -1).filter(i => i >= 0)).filter(l => l.length === 2); return g.length === 1 ? two(x, g[0]) : null; });
  add('single', 2.5, 'only those without a twin stay', x => all(x).filter(([v]) => x.filter(u => u === v).length === 1)); add('once', 2.5, 'nobody comes a second time', x => all(x).filter(([v, i]) => x.indexOf(v) === i));
  const dots = f => (x, S) => { const l = f(x, S); return l && l.every(t => t[0] > 0) ? l : null; };
  add('rankup', 3.5, t => `its place in line, ${t.low} is one`, ord(dots(x => each(x, v => 1 + new Set(x.filter(u => u < v)).size)))); add('rankdown', 3.5, t => `its place in line, ${t.top} is one`, ord(dots(x => each(x, v => 1 + new Set(x.filter(u => u > v)).size)))); add('kin', 3.5, 'how many of its kind there are', dots(x => each(x, v => x.filter(u => u === v).length))); add('seat', 2, 'one, two, three from the left', x => each(x, (v, i) => i + 1)); add('others', 4, 'how many there are of other kinds', dots(x => each(x, v => x.filter(u => u !== v).length)));
  const vanish = (x, hit, once) => { let l = all(x), go = true; while (go) { go = false; for (let i = 0; i + 1 < l.length; i++) if (hit(l[i][0], l[i + 1][0])) { l.splice(i, 2); go = !once; i = once ? i - 1 : l.length; } } return l; };
  add('cancel', 4, 'opposite neighbours vanish, again and again', ord((x, S) => vanish(x, (a, b) => a + b === S.lo + S.hi))); add('cancelonce', 3.5, 'opposite neighbours vanish, once', ord((x, S) => vanish(x, (a, b) => a + b === S.lo + S.hi, true))); add('pop', 3, 'equal neighbours vanish', x => vanish(x, (a, b) => a === b)); add('merge', 2.5, 'equal neighbours become one', x => all(x).filter(([v, i]) => !i || v !== x[i - 1]));
  add('cup', 5, 'two by two the better goes on', ord(x => { if (x.length !== 4) return null; const g = (i, j) => x[i] === x[j] ? null : x[i] > x[j] ? [i, j] : [j, i], a = g(0, 1), b = g(2, 3); if (!a || !b) return null; const c = g(a[0], b[0]); return c ? c.map(i => [x[i], i]) : null; }));
  add('besttwo', 3, t => `${t.top} first, then the second`, ord(x => { const s = sorted(x, -1); return s.length > 2 && s[1][0] !== s[2][0] && s[0][0] !== s[1][0] ? s.slice(0, 2) : null; })); add('halfbest', 4, 'the better one of each two', ord(x => x.length === 4 && x[0] !== x[1] && x[2] !== x[3] ? [x[0] > x[1] ? [x[0], 0] : [x[1], 1], x[2] > x[3] ? [x[2], 2] : [x[3], 3]] : null));
  add('path', 5, 'each says who is next', x => { const l = [], seen = new Set(); let i = 0; while (i >= 0 && i < x.length && !seen.has(i)) { seen.add(i); l.push([x[i], i]); if (x[i] - 1 === i) return l; i = x[i] - 1; } return null; }); add('pathend', 5, 'only the last one who is asked stays', x => { const l = R.path.f(x); return l ? l.slice(-1) : null; }); add('own', 3, 'who stands on their own number stays', x => all(x).filter(([v, i]) => v === i + 1));
  const ten = v => Math.floor(v / 10), one = v => v % 10, pairwise = f => (x, S) => S.two || !S.num && x.every(v => v > 9) ? f(x) : null;
  add('walkone', 4, 'one half stays, the other walks on', pairwise(x => each(x, (v, i) => 10 * ten(v) + one(x[(i + x.length - 1) % x.length])))); add('walkoneback', 4, 'one half stays, the other walks back', pairwise(x => each(x, (v, i) => 10 * ten(v) + one(x[(i + 1) % x.length])))); add('walkten', 4, 'the front halves walk on', pairwise(x => each(x, (v, i) => 10 * ten(x[(i + x.length - 1) % x.length]) + one(v)))); add('walktenback', 4, 'the front halves walk back', pairwise(x => each(x, (v, i) => 10 * ten(x[(i + 1) % x.length]) + one(v)))); add('halvesround', 4, 'one half stays, the other turns round', pairwise(x => each(x, (v, i) => 10 * ten(v) + one(x[x.length - 1 - i]))));
  /* the first one gives an order to the others */
  const chief = f => x => { const n = x[0], l = all(x).slice(1); return n >= 1 && n <= l.length ? f(l, n) : null; };
  add('chiefwalk', 4, 'the first says how far they walk', chief((l, n) => l.slice(n).concat(l.slice(0, n)))); add('chiefback', 4, 'the first says how far they walk back', chief((l, n) => l.slice(-n).concat(l.slice(0, -n)))); add('chiefout', 4, 'the first says who leaves', chief((l, n) => l.filter((_, i) => i !== n - 1))); add('chiefkeep', 4, 'the first says how many stay', chief((l, n) => l.slice(0, n))); add('chiefone', 4, 'the first says who stays', chief((l, n) => [l[n - 1]])); add('chieffirst', 4, 'the first says who goes first', chief((l, n) => [l[n - 1]].concat(l.filter((_, i) => i !== n - 1)))); add('chieftwice', 4, 'the first says who comes twice', chief((l, n) => l.flatMap((t, i) => i === n - 1 ? [t, t] : [t]))); add('chiefdrop', 4, 'the first says how many leave', chief((l, n) => l.slice(n)));
  for (const k of ['round', 'left', 'nofirst', 'nolast']) add('rest' + k, 2.5, 'the first leaves, then: ' + R[k].say(), x => { const l = R[k].f(x.slice(1)); return l && x.length > 2 ? l.map(([v, i]) => [v, i + 1]) : null; });

  /* one thing decides: which of two things is done to the row */
  const ASK = {
    ends: ['ends alike', x => x[0] === x[x.length - 1]], fall: ['first above last', (x, S) => S.order ? x[0] > x[x.length - 1] : null], twins: ['with twins', x => x.some((v, i) => i && v === x[i - 1])], front: ['the top one first', (x, S) => S.order ? top(x) === 0 : null], even: ['four of them', x => x.length % 2 === 0]
  };
  const DO = ['round', 'nofirst', 'nolast', 'nomid', 'midtwice', 'firsttwice', 'lasttwice', 'ends', 'left', 'right', 'notop', 'topfront', 'nothing'];
  const choose = (q, a, b) => ({ id: `if_${q}_${a}_${b}`, w: 4.5, q, a, b, say: t => `${ASK[q][0]}: ${R[a].say(t)}`, f: (x, S) => { const c = ASK[q][1](x, S); return c === null ? null : R[c ? a : b].f(x, S); } });
  const pairsOf = () => { const l = []; for (const q in ASK) for (const a of DO) for (const b of DO) if (a !== b) l.push(choose(q, a, b)); return l; };
  let forks = null;
  const reading = id => R[id] || (/^if_/.test(id) ? choose(...id.split('_').slice(1)) : null);

  /* ---------- reading the rows ---------- */
  const vals = l => l && l.map(t => t[0]), digits = (D, l) => D.two ? l.flatMap(v => [Math.floor(v / 10), v % 10]) : l;
  /** One reading on all rows: { good: rows that come out right, stop: the first row that doesn't | null, says: what it gives for the numbers | null }. */
  function follow(D, r) {
    const L = rows(D); let good = 0, stop = null;
    for (let k = 0; k < L.length; k++) { const l = vals(r.f(L[k].x, L[k].S)); if (l && same(l, L[k].y)) good++; else { stop = k; break; } }
    const s = r.f(D.q, scale(D)), says = s && s.length && s.every(t => Number.isInteger(t[0]) && t[0] > 0 && (D.two || t[0] < 10)) ? digits(D, vals(s)) : null;
    return { good, stop, says };
  }
  const kept = new WeakMap();
  function readings(D) {
    let l = kept.get(D); if (l) return l;
    const list = Object.values(R); if (D.fork) list.push(...(forks || (forks = pairsOf())));
    l = list.map(r => Object.assign({ r }, follow(D, r))); kept.set(D, l); return l;
  }
  /** Why this row? right · breaks (q, it stops in row q.stop) · heavier · none */
  function reason(it, a) {
    const D = it.data; if (right(it, a)) return { end: 'right' };
    const L = readings(D).filter(q => !q.r.mute && q.says && same(q.says, a)), score = q => 1.6 * q.good - q.r.w + (q.r.id === D.door ? 9 : 0) + (q.shows ? 1 : 0), fits = L.filter(q => q.stop === null), stops = L.filter(q => q.stop !== null).sort((x, y) => score(y) - score(x));
    return fits.length ? { end: 'heavier', q: fits[0] } : stops.length ? { end: 'breaks', q: stops[0] } : { end: 'none' };
  }
  const inner = (q, a) => a.length === 2 * q.length - 1 && a.every((v, i) => i % 2 ? (v - a[i - 1]) * (a[i + 1] - v) > 0 : v === q[i / 2]);
  const right = (it, a) => same(a, it.answer) || (it.data.also || []).some(x => same(x, a)) || (!!it.data.free && inner(it.data.q, a));

  /* ---------- where everything stands ---------- */
  function layout(D, box) {
    const L = rows(D), w = Math.floor(Math.min(box.w, 600)), nIn = Math.max(...L.map(r => r.x.length)), nOut = Math.max(...L.map(r => r.y.length)), per = w < 316 ? 6 : 8, size = Math.min(46, Math.floor((w - (per - 1) * 4) / per)), lines = per < 8 ? 2 : 1, strip = D.strip ? 24 : 0;
    const low = strip + size + 26 + lines * (size + 6) + (strip ? 18 : 10), room = (box.h - low) / L.length - 6, s = Math.floor(TR.clamp(Math.min((w - 34) / (nIn + nOut), room), 24, 52));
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
    if (o.no) h = r.x.map((v, i) => cell(x0 + i * s, card(r, v, s))).join('') + `<span class="carry-mid two" style="left:${g.nIn * s}px;height:${s}px">${CROSS}${TICK}</span><span class="carry-clash" style="left:${off}px;height:${s}px"><span>${o.made.map(([v]) => small(r, v, s, o.made.length, g, off)).join('')}</span><span>${r.y.map(v => small(r, v, s, r.y.length, g, off)).join('')}</span></span>`;
    return h;
  }
  /** A card in half the height: where a wrong row and the real one stand below each other. */
  const small = (r, v, s, n, g, off) => { const h = s / 2 - 1, w = Math.min(s - 3, (g.w - off) / n - 1); return `<i style="width:${w.toFixed(1)}px;height:${h.toFixed(1)}px">${r.f === 'num' ? `<b class="carry-num" style="font-size:${Math.round(h * 0.86)}px">${v}</b>` : F.draw(figure(r.e.g || r.e.f, r.e.b, v), { w: w - 2, h: h - 3 }, { max: h, most: many(r, v, true) })}</i>`; };
  const group = (D, a) => D.two ? Array.from({ length: Math.ceil(a.length / 2) }, (_, i) => a.slice(2 * i, 2 * i + 2)) : a.map(x => [x]);
  /** The numbers: the given row, and below it the cards that were laid. o: { fly, made, ok } as above */
  function numbers(D, g, w, o) {
    o = o || {}; const c = g.size, step = c + 4, wide = D.q.length * step - 4, x0 = Math.round((g.w - wide) / 2), cards = group(D, w.a), at = D.two ? Math.floor(w.i / 2) : w.i, n = cards.length, used = {}, font = Math.min(25, c * (D.two ? 0.5 : 0.6));
    const total = n + (o.shut || w.a.length >= MOST(D) ? 0 : 1), row = Math.min(total, g.per), left = Math.round((g.w - (Math.max(Math.min(row, g.per), 1) * step - 4)) / 2), pos = j => [left + (j % g.per) * step, c + 26 + Math.floor(j / g.per) * (c + 6)];
    const given = D.q.map((v, i) => `<span class="carry-card" style="left:${x0 + i * step}px;top:0;width:${c}px;height:${c}px;font-size:${font}px">${v}</span>`).join(''), down = `<svg class="carry-down" viewBox="0 0 24 24" aria-hidden="true" style="left:${g.w / 2 - 10}px;top:${c + 3}px"><path d="M12 3v16M6 13l6 6.500 6-6.500"/></svg>`;
    let mine = '';
    if (o.fly) mine = o.fly.map(([v, i], j) => { const k = used[i] = (used[i] || 0) + 1, [x, y] = i < 0 ? pos(j) : [x0 + i * step, 0]; return `<span class="carry-card mine${i < 0 ? ' new' : ''}" data-k="q${i < 0 ? 'n' + j : i + '-' + k}" style="left:${x}px;top:${y}px;width:${c}px;height:${c}px;font-size:${font}px">${v}</span>`; }).join('');
    else if (o.made) mine = o.made.map(([v, i], j) => { const k = used[i] = (used[i] || 0) + 1, [x, y] = pos(j); return `<span class="carry-card mine${o.ok ? ' right' : ''}" data-k="q${i < 0 ? 'n' + j : i + '-' + k}" style="left:${x}px;top:${y}px;width:${c}px;height:${c}px;font-size:${font}px">${v}</span>`; }).join('');
    else { mine = cards.map((d, j) => { const [x, y] = pos(j); return `<button class="carry-card mine${j === at && at < n ? ' at' : ''}" data-do="c${j}" style="left:${x}px;top:${y}px;width:${c}px;height:${c}px;font-size:${font}px" aria-label="card ${j + 1}: ${d.join('')}">${d.join('')}${D.two && d.length < 2 ? '<u>_</u>' : ''}</button>`; }).join(''); if (w.a.length < MOST(D)) { const [x, y] = pos(n); mine += `<button class="carry-card slot${at >= n ? ' at' : ''}" data-do="c${n}" style="left:${x}px;top:${y}px;width:${c}px;height:${c}px" aria-label="next card"></button>`; } }
    return given + down + mine;
  }
  const MOST = D => D.two ? 12 : 8;                                      // digits a row can have
  const strip = (D, g) => { const [a, b] = D.strip, n = b - a + 1, c = Math.min(30, Math.floor(g.w / 9)); return `<div class="carry-strip" style="grid-template-columns:repeat(${n},${c}px)">${Array.from({ length: n }, (_, i) => `<i>${a + i}</i>`).join('')}</div>`; };

  /* ---------- the run ---------- */
  /** A reading plays row by row and stops at the first row that says something else. */
  function play(it, r, stop) {
    const D = it.data, g = layout(D, last), steps = [];
    g.L.forEach((row, k) => {
      if (stop !== null && k > stop) return; const made = r.f(row.x, row.S), bad = k === stop;
      if (!made) { steps.push({ at: 'e' + k, show: null, ok: !bad, t: 'n' + k }); return; }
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

  const PART = ['round', 'nofirst', 'nolast', 'left', 'right', 'notop', 'nolow', 'topfront', 'lowend', 'ends', 'once', 'plus', 'up', 'down', 'toplow'];
  /** What two simple doings give, one after the other, if together they fit all rows. */
  function doubles(D) {
    const L = rows(D), S = scale(D), res = [], go = (a, b, x, s) => { const u = vals(R[a].f(x, s)); return u && u.length ? vals(R[b].f(u, s)) : null; };
    if (D.two) return res; for (const a of PART) for (const b of PART) if (L.every(l => same(go(a, b, l.x, l.S), l.y))) { const x = go(a, b, D.q, S); if (x && x.length) res.push(x); } return res;
  }

  /* ---------- making a puzzle ---------- */
  /** o: { rule: name, ex: [[look, row], …], nx: [row, …], q: row of numbers, strip, two, fork, also: names of readings whose answer is right as well, trap: name of the wrong door | [names] | 'auto', level, keep: the rows stay in this order, needs, why, win, law, bases } */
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
    const L = readings(D), item = { ask: o.ask || 'One rule made all these rows. Do the same to the numbers.', data: D, answer, trap: null }; if (L.some(q => q.stop === null && q.says && !right(item, q.says))) return null;      // one rule behind it
    if (doubles(D).some(x => !right(item, x))) return null;
    if (o.level > 3) {                                                   // the first row should seldom be enough, nor the last one
      const lines = rows(D), plain = k => { let b = null; for (const q of L) if (q.says && !q.r.mute && (!b || q.r.w < b.r.w)) { const l = vals(q.r.f(lines[k].x, lines[k].S)); if (l && same(l, lines[k].y)) b = q; } return !!b && right(item, b.says); }, sure = D.ex.map((_, k) => plain(k)), n = sure.length;
      if (!o.keep) { const order = D.ex.map((_, k) => k).sort((x, y) => sure[x] - sure[y] || x - y); if (n > 2 && !sure[order[1]]) order.push(...order.splice(1, 1)); D.ex = order.map(k => D.ex[k]); kept.delete(D); sure.splice(0, n, ...order.map(k => sure[k])); }
      if ((sure[0] && r.chance(0.7)) || (sure[n - 1] && r.chance(0.55))) return null;
    }
    if (o.trap) {
      const open = q => q.stop !== null && q.says && !right(item, q.says), list = [].concat(o.trap), L2 = readings(D), door = list[0] === 'auto' ? L2.filter(q => open(q) && !q.r.mute).sort((x, y) => (1.5 * y.good - y.r.w) - (1.5 * x.good - x.r.w))[0] : list.map(id => L2.find(q => q.r.id === id && open(q))).find(Boolean);
      if (door) { D.door = door.r.id; item.trap = { move: 'fits', answer: door.says }; if (reason(item, door.says).end !== 'breaks') return null; } else if (o.needs) return null;
    }
    if (o.law) { if (!item.trap) return null; item.law = Object.assign({ without: item.trap.answer }, o.law); }
    return item;
  };
  Object.assign(P, { readings, reason, follow, rows, figure, layout, right, digits, ASK, DO, cap, scales: SCALE, scale });
})();
