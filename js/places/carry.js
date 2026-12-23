/* Same rule, new things. Two to four rows of figures were all changed by the same rule. The player does it to a row of numbers and lays the new row card by card.
   item.data { ex: [{ f, b, x, y, g, n, m }] the rows of figures: x became y. A row is a list of codes, and f says which look they are: size and fill 1 to 3, count 1 to 4, shape 0 to 3, corner 3 or 4, two (10 × shape + fill),
                       chief (below 10: dots, from 10 on: a shape); g: the look of y if it is another one ('dots'); b: the rest of the figure [shape, fill, size, count];
                       n: every card has another shape (these), and m says from which place each card of y came,
               nx: rows of numbers that are given as well (heights 1 to 3), q: the row of numbers, strip: [lowest, highest] if a strip of numbers stands on the plate, two: true if every card has two digits,
               rule: name of the reading, fork: one thing decides between two doings, door, why, win, also: other answers that are right, alsoBy: their readings, free: every number is right that lies between its two neighbours }
   answer     the new row as digits                 work { a: [digits], i: where the next digit goes }
   P.reads    everything one may read in such rows, written once and played on both materials: { id, w, say(words) at most ten words, f(row, scale) → [[value, place it came from or -1], …] or null, need, mute }
              need: 'order' (more and less), 'says' (the first card says a number), 'all' (every card does): about a row without it the reading is silent. The row is no proof for it and none against it, and it is never named.
              mute readings guard against a second meaning of a word; they are never put into anybody’s mouth
   P.more     what fits as well, but is longer to say (who × what happens to them, two doings one after the other): such an answer ends with “That fits too”
   P.build    works out the rows, throws the puzzle away if another reading fits all rows and gives another row of numbers, and lets no more than one row in three give the rule away alone. Ideas: data/ideas/carry.js */
(function () {
  'use strict';
  const TR = globalThis.TR, F = TR.worlds.figures, N = TR.worlds.numbers, same = TR.same, cap = s => s[0].toUpperCase() + s.slice(1), sum = TR.sum, abs = Math.abs;
  let last = { w: 336, h: 300 };

  /* ---------- the two materials ---------- */
  const SCALE = { size: { lo: 1, hi: 3, order: true }, fill: { lo: 1, hi: 3, order: true }, count: { lo: 1, hi: 4, order: true, says: true, all: true }, corner: { lo: 3, hi: 4, order: true, says: true, all: true }, shape: {}, two: {}, chief: { says: true }, dots: { lo: 1, hi: 4, order: true } }; for (const f in SCALE) SCALE[f].id = f;
  const WORDS = { size: ['the biggest', 'the smallest', 'bigger', 'smaller'], fill: ['the fullest', 'the emptiest', 'fuller', 'emptier'], count: ['the biggest group', 'the smallest group', 'bigger', 'smaller'], num: ['the highest', 'the lowest', 'higher', 'lower'] }; WORDS.corner = WORDS.size;
  const words = f => { const w = WORDS[f] || WORDS.num, some = (t, n) => t.replace('the ', n ? `the ${N.word(n)} ` : 'the ').replace(/group$/, 'groups'); return { top: w[0], low: w[1], more: w[2], less: w[3], tops: n => some(w[0], n), lows: n => some(w[1], n) }; };
  const figure = (f, b, v, shape) => { const a = b.slice(); if (shape !== undefined) a[0] = shape; if (f === 'size') a[2] = v - 1; else if (f === 'fill') a[1] = v - 1; else if (f === 'count') a[3] = v; else if (f === 'shape') a[0] = v; else if (f === 'corner') a[0] = v === 3 ? 2 : 1; else if (f === 'two') { a[0] = Math.floor(v / 10) - 1; a[1] = v % 10 - 1; } else if (f === 'dots' || v < 10) return [0, 2, 1, v]; else a[0] = v - 10; return a; };
  /** The numbers. most, least: how far one may count on; what is over 9 can’t be laid, but somebody may still think it. */
  const scale = D => ({ lo: D.strip ? D.strip[0] : 1, hi: D.strip ? D.strip[1] : 9, least: 0, most: 99, order: !D.two, says: !D.two, all: !D.two, num: true, two: D.two });
  /** All rows that show the rule: the figures first, then given rows of numbers. */
  const rows = D => D.ex.map(e => ({ x: e.x, y: e.y, S: SCALE[e.f], f: e.f, e, n: e.n, m: e.m, t: String(e.m || e.y) })).concat((D.nx || []).map(e => ({ x: e.x, y: e.y, S: scale(D), f: 'num', t: String(e.y) })));

  /* ---------- everything one may do to a row ---------- */
  const R = {}, add = (id, w, say, f, mute) => { R[id] = { id, w, say: typeof say === 'string' ? () => say : say, f, mute: !!mute, need: f.need }; }, needs = need => f => need ? Object.assign((x, S) => S[need] ? f(x, S) : null, { need }) : f, ord = needs('order'), says = needs('says'), every = needs('all');
  const all = x => x.map((v, i) => [v, i]), out = (x, k) => all(x).filter((_, i) => i !== k), put = (x, k, j) => { const l = out(x, k); l.splice(j, 0, [x[k], k]); return l; }, only = (x, k) => k < 0 || k >= x.length ? null : [[x[k], k]], swap = (x, i, j) => { const l = all(x); [l[i], l[j]] = [l[j], l[i]]; return l; };
  /* Two are equally high: who is “the highest”? tie 0: nobody, the reading says nothing. 1 to 4: the first or the last of them, 5: all of them; ways() below tries every meaning before a row may say no. */
  let tie = 0; const pick = (l, first) => l.length === 1 ? l[0] : tie && l.length ? l[first ? 0 : l.length - 1] : -1, where = (x, v) => x.map((u, i) => u === v ? i : -1).filter(i => i >= 0), centre = x => x.length % 2 ? (x.length - 1) / 2 : tie ? x.length / 2 - tie % 2 : -1;
  const top = x => pick(where(x, Math.max(...x)), tie === 1 || tie === 3), low = x => pick(where(x, Math.min(...x)), tie === 1 || tie === 4), sorted = (x, d) => all(x).sort((a, b) => d * (a[0] - b[0]) || a[1] - b[1]), each = (x, f) => x.map((v, i) => [f(v, i), i]), mean = x => sum(x) / x.length;
  const them = (x, v) => { const l = where(x, v); return l.length < 2 || tie === 5 ? l : tie ? [l[tie % 2 ? 0 : l.length - 1]] : null; }, highest = x => them(x, Math.max(...x)), lowest = x => them(x, Math.min(...x));
  const median = x => x.length % 2 ? x.slice().sort((a, b) => a - b)[(x.length - 1) / 2] : tie ? x.slice().sort((a, b) => a - b)[x.length / 2 - tie % 2] : null, legal = (l, S) => l && l.every(t => Number.isInteger(t[0]) && t[0] >= (S.least === undefined ? S.lo || 0 : S.least) && (S.hi === undefined || t[0] <= (S.most || S.hi))) ? l : null;
  /** What happens to some of the cards: l is the list of their places. */
  const DEED = {
    stay: (x, l) => l.map(i => [x[i], i]), leave: (x, l) => all(x).filter((_, i) => !l.includes(i)), twice: (x, l) => x.flatMap((v, i) => l.includes(i) ? [[v, i], [v, i]] : [[v, i]]), front: (x, l) => DEED.stay(x, l).concat(DEED.leave(x, l)), end: (x, l) => DEED.leave(x, l).concat(DEED.stay(x, l)),
    often: (x, l) => x.flatMap((v, i) => Array.from({ length: l.includes(i) ? v : 1 }, () => [v, i])), trade: (x, l) => l.length === 2 ? swap(x, l[0], l[1]) : null, withfirst: (x, l) => l.length === 1 ? swap(x, 0, l[0]) : null, withlast: (x, l) => l.length === 1 ? swap(x, x.length - 1, l[0]) : null,
    again: (x, l) => all(x).concat(DEED.stay(x, l)), before: (x, l) => DEED.stay(x, l).concat(all(x)), up: (x, l, S) => legal(each(x, (v, i) => l.includes(i) ? v + 1 : v), S), down: (x, l, S) => legal(each(x, (v, i) => l.includes(i) ? v - 1 : v), S)
  }, on = (who, deed) => (x, S) => { const l = who(x, S); return l && l.length ? DEED[deed](x, l, S) : null; }, both = (...who) => x => { const l = who.map(w => w(x)); return l.includes(null) ? null : [...new Set(l.flat())].sort((a, b) => a - b); }, FIRST = () => [0], LAST = x => [x.length - 1];
  add('nothing', 1, 'nothing changes', x => all(x)); add('round', 1, 'turned round', x => all(x).reverse());
  add('up', 1.5, t => `sorted, ${t.low} first`, ord(x => sorted(x, 1))); add('down', 1.5, t => `sorted, ${t.top} first`, ord(x => sorted(x, -1)));
  add('topfront', 2, t => `${t.top} goes to the front`, ord(on(highest, 'front'))); add('topend', 2, t => `${t.top} goes to the end`, ord(on(highest, 'end')));
  add('lowfront', 2, t => `${t.low} goes to the front`, ord(on(lowest, 'front'))); add('lowend', 2, t => `${t.low} goes to the end`, ord(on(lowest, 'end')));
  add('ends', 1.5, 'the first and the last swap', x => swap(x, 0, x.length - 1)); add('toplow', 2.5, t => `${t.top} and ${t.low} swap`, ord(x => top(x) < 0 || low(x) < 0 ? null : swap(x, top(x), low(x))));
  add('firsttop', 2.5, t => `the first and ${t.top} swap`, ord(on(highest, 'withfirst'))); add('lasttop', 3, t => `the last and ${t.top} swap`, ord(on(highest, 'withlast'))); add('firstlow', 2.5, t => `the first and ${t.low} swap`, ord(on(lowest, 'withfirst'))); add('lastlow', 3, t => `the last and ${t.low} swap`, ord(on(lowest, 'withlast')));
  add('left', 1.5, 'the first goes to the end', x => put(x, 0, x.length)); add('right', 1.5, 'the last goes to the front', x => put(x, x.length - 1, 0)); add('left2', 2.5, 'the first two go to the end', x => all(x).slice(2).concat(all(x).slice(0, 2)));
  add('halves', 2.5, 'the two halves swap', x => { const h = x.length >> 1; return x.length % 2 && !tie ? null : all(x).slice(x.length - h).concat(all(x).slice(h, x.length - h), all(x).slice(0, h)); }); add('pairs', 2.5, 'two by two they swap', x => x.length % 2 && !tie ? null : x.map((_, i) => (i ^ 1) < x.length ? [x[i ^ 1], i ^ 1] : [x[i], i]));
  add('nofirst', 1.5, 'the first one leaves', x => out(x, 0)); add('nolast', 1.5, 'the last one leaves', x => out(x, x.length - 1)); add('nomid', 1.5, 'the one in the middle leaves', x => centre(x) < 0 ? null : out(x, centre(x))); add('nosecond', 2, 'the second one leaves', x => out(x, 1)); add('nothird', 2, 'the third one leaves', x => out(x, 2)); add('nobutlast', 2.5, 'the last but one leaves', x => out(x, x.length - 2));
  add('notop', 1.5, t => `${t.top} leaves`, ord(on(highest, 'leave'))); add('nolow', 1.5, t => `${t.low} leaves`, ord(on(lowest, 'leave')));
  /** The one that is unlike all others: among figures by its look, among numbers by odd and even (or by the table of three, or by high and low); or the one that is clearly further away than all others. */
  const lone = (x, kind) => { const k = x.map(kind), v = [...new Set(k)]; if (v.length !== 2 || x.length < 3) return -1; const a = k.filter(y => y === v[0]).length; return a === 1 ? k.indexOf(v[0]) : a === x.length - 1 ? k.indexOf(v[1]) : -1; }, far = (x, least) => { const d = x.map((v, i) => Math.min(...x.filter((_, j) => j !== i).map(u => abs(u - v)))), l = where(d, Math.max(...d)); return x.length > 2 && l.length === 1 && d[l[0]] >= least ? l[0] : -1; };
  const odd = (x, S, how) => how === 'far' && S.num ? far(x, 3) : how === 'far' && S.order && lone(x, v => v) < 0 ? far(x, 2) : S.num ? lone(x, how === 'three' ? v => +(v % 3 === 0) : how === 'side' ? v => +(v > 5) : v => v % 2) : lone(x, v => v), unlike = how => (x, S) => { const k = odd(x, S, how); return k < 0 ? null : [k]; };
  for (const [how, more, name] of [['', 0, 'the one unlike all others'], ['far', 0.5, 'the one furthest from the others'], ['three', 1], ['side', 1]]) for (const [id, w, does, deed] of [['odd', 2.5, 'leaves', 'leave'], ['oddfront', 3, 'goes first', 'front'], ['oddend', 3, 'goes last', 'end'], ['oddtwice', 3, 'comes twice', 'twice'], ['oddone', 2.5, 'stays', 'stay']]) add(id + how, w + more, `${deed === 'stay' ? 'only ' : ''}${name || 'the one unlike all others'} ${does}`, on(unlike(how), deed), !name);
  add('first', 1.5, 'only the first one stays', x => only(x, 0)); add('lastone', 1.5, 'only the last one stays', x => only(x, x.length - 1)); add('middle', 1.5, 'only the one in the middle stays', x => only(x, centre(x))); add('placetwo', 2, 'only the second one stays', x => only(x, 1)); add('placethree', 2, 'only the third one stays', x => only(x, 2)); add('placebutlast', 2.5, 'only the last but one stays', x => only(x, x.length - 2));
  add('top', 1.5, t => `only ${t.top} stays`, ord(x => top(x) < 0 ? null : only(x, top(x)))); add('low', 1.5, t => `only ${t.low} stays`, ord(x => low(x) < 0 ? null : only(x, low(x))));
  /** Second place: the next one after the best. With two best ones, or two next ones, it isn’t clear who is meant. */
  const place = (x, d, k) => { if (x.length <= k) return -1; const m = sorted(x, d).map(t => t[0]), s = [...new Set(m)]; if (tie > 2) return where(x, m[k])[0]; const l = where(x, s[k]); return m[k] === s[k] || tie ? pick(l, tie === 1) : -1; };
  add('second', 2.5, t => `only ${t.top.replace('the', 'the second')} stays`, ord(x => place(x, -1, 1) < 0 ? null : only(x, place(x, -1, 1)))); add('secondlow', 3, t => `only ${t.low.replace('the', 'the second')} stays`, ord(x => place(x, 1, 1) < 0 ? null : only(x, place(x, 1, 1))));
  add('median', 2.5, 'only the one in between stays', ord(x => { const m = median(x); return m === null ? null : only(x, pick(where(x, m), tie % 2)); }));
  const holes = x => { const l = []; for (let v = Math.min(...x) + 1; v < Math.max(...x); v++) if (!x.includes(v)) l.push(v); return l; };
  add('missing', 2.5, 'the one that is missing', ord(x => holes(x).length === 1 ? [[holes(x)[0], -1]] : null)); add('next', 2, 'the next one after them', ord((x, S) => legal([[Math.max(...x) + 1, -1]], S))); add('before', 2.5, 'the one before them', ord((x, S) => legal([[Math.min(...x) - 1, -1]], S))); add('meanone', 2.5, 'the average of them', ord((x, S) => legal([[mean(x), -1]], S))); add('under', 3, t => `one step below ${t.top}`, ord((x, S) => legal([[Math.max(...x) - 1, -1]], S))); add('medium', 2, 'always the medium one', ord((x, S) => legal([[(S.lo + S.hi) / 2, -1]], S))); add('apart', 3, 'how far apart they are', ord((x, S) => legal([[Math.max(...x) - Math.min(...x), -1]], S)));
  add('firstend', 2, 'the first comes again at the end', x => all(x).concat([[x[0], 0]])); add('lastfront', 2, 'the last also comes at the front', x => [[x[x.length - 1], x.length - 1]].concat(all(x))); add('lasttwice', 2, 'the last one comes twice', x => all(x).concat([[x[x.length - 1], x.length - 1]])); add('firsttwice', 2, 'the first one comes twice', x => [[x[0], 0]].concat(all(x)));
  add('midtwice', 2.5, 'the one in the middle comes twice', x => { const k = centre(x); return k < 0 ? null : DEED.twice(x, [k]); }); add('toptwice', 2.5, t => `${t.top} comes twice`, ord(on(highest, 'twice'))); add('lowtwice', 2.5, t => `${t.low} comes twice`, ord(on(lowest, 'twice')));
  add('twice', 2, 'everyone comes twice', x => x.flatMap((v, i) => [[v, i], [v, i]])); for (const [id, w, n] of [['thrice', 3, 3], ['fourtimes', 3.2, 4]]) add(id, w, `everyone comes ${N.word(n)} times`, x => x.flatMap((v, i) => Array.from({ length: n }, () => [v, i])));
  add('often', 3.5, 'each comes as often as it says', every(x => DEED.often(x, x.map((_, i) => i)))); add('oftentop', 3, t => `only ${t.top} comes as often as it says`, every(on(highest, 'often'))); add('oftenlow', 3, t => `only ${t.low} comes as often as it says`, every(on(lowest, 'often'))); add('oftenrank', 4, 'each comes as often as its place in line', ord(x => x.flatMap((v, i) => Array.from({ length: 1 + new Set(x.filter(u => u < v)).size }, () => [v, i])))); add('oftenfirst', 3, 'only the first comes as often as it says', every(on(FIRST, 'often'))); add('oftenlast', 3, 'only the last comes as often as it says', every(on(LAST, 'often')));
  add('endsstay', 2.2, 'only the first and the last stay', x => x.length > 2 ? [[x[0], 0], [x[x.length - 1], x.length - 1]] : null);
  for (const n of [2, 3]) { const w = N.word(n); add('keep' + n, 2 + n / 10, `only the first ${w} stay`, x => x.length > n ? all(x).slice(0, n) : null); add('tail' + n, 2.2 + n / 10, `only the last ${w} stay`, x => x.length > n ? all(x).slice(-n) : null); }
  add('nolast2', 2.2, 'the last two leave', x => x.length > 2 ? all(x).slice(0, -2) : null); add('nofirst2', 2.2, 'the first two leave', x => x.length > 2 ? all(x).slice(2) : null);
  add('there', 3, 'there and back again', x => all(x).concat(all(x).reverse())); add('thereonce', 3, 'there and back, the last only once', x => all(x).concat(all(x).reverse().slice(1)));
  add('plus', 2, 'everyone goes up one step', ord((x, S) => legal(each(x, v => v + 1), S))); add('minus', 2, 'everyone goes down one step', ord((x, S) => legal(each(x, v => v - 1), S))); add('pluscap', 2.5, 'everyone goes up as far as possible', ord((x, S) => each(x, v => Math.min(S.hi, v + 1)))); add('plustwo', 3, 'everyone goes up two steps', ord((x, S) => legal(each(x, v => v + 2), S)));
  add('alltop', 2, t => `all become like ${t.top}`, ord(x => each(x, () => Math.max(...x)))); add('alllow', 2, t => `all become like ${t.low}`, ord(x => each(x, () => Math.min(...x)))); add('allmid', 2, 'all become medium', ord((x, S) => legal(each(x, () => (S.lo + S.hi) / 2), S))); add('allmedian', 2.5, 'all become like the one in between', ord(x => median(x) === null ? null : each(x, () => median(x)))); add('allfirst', 2.5, 'all become like the first', x => each(x, () => x[0])); add('allhalf', 3, t => `all halfway between ${t.top} and ${t.low}`, ord((x, S) => legal(each(x, () => (Math.max(...x) + Math.min(...x)) / 2), S))); add('share', 2.5, 'they share, all get the same', ord((x, S) => legal(each(x, () => mean(x)), S)));
  add('wait', 3, t => `all go up one step, ${t.top} waits`, ord(x => each(x, v => Math.min(Math.max(...x), v + 1)))); add('sink', 3, t => `all go down one step, ${t.low} waits`, ord(x => each(x, v => Math.max(Math.min(...x), v - 1)))); add('topup', 3, t => `only ${t.top} goes up`, ord((x, S) => legal(each(x, v => v === Math.max(...x) ? v + 1 : v), S))); add('meet', 3.5, 'all go one step to the middle', ord((x, S) => { const m = (S.lo + S.hi) / 2; return each(x, v => abs(m - v) < 1 ? v : v + Math.sign(m - v)); }));
  add('nextup', 3, t => `each becomes the next ${t.more} one in the row`, ord(x => each(x, v => Math.min(...x.filter(u => u > v), v === Math.max(...x) ? v : 99)))); add('nextdown', 3, t => `each becomes the next ${t.less} one in the row`, ord(x => each(x, v => Math.max(...x.filter(u => u < v), v === Math.min(...x) ? v : 0))));
  const between = f => (x, S) => { const l = []; for (let i = 0; i < x.length; i++) { l.push([x[i], i]); if (i + 1 < x.length) l.push([f(x[i], x[i + 1], S), -1]); } return legal(l, S); };
  /* Halfway between 1 and 4 there is nobody: then it is the lower one of the two in the middle. For the numbers everything that lies between is right. */
  add('half', 3, 'one from in between comes in', ord(between((a, b) => Math.floor((a + b) / 2)))); add('stepin', 2.8, 'one step more comes in between', ord(between(a => a + 1))); add('mediumin', 2.5, 'the medium one comes in between', ord(between((a, b, S) => (S.lo + S.hi) / 2))); add('gapin', 3.5, 'the difference comes in between', ord(between((a, b) => abs(a - b)))); add('towards', 3.5, 'one step towards the next comes between', ord(between((a, b) => a + Math.sign(b - a))));
  add('fillin', 2.7, 'all that lie between come in', ord(x => x.flatMap((v, i) => { const l = [[v, i]], n = x[i + 1], d = Math.sign(n - v); if (d) for (let u = v + d; u !== n; u += d) l.push([u, -1]); return l; })));
  add('opposite', 3, 'each becomes its opposite', ord((x, S) => each(x, v => S.lo + S.hi - v))); add('trade', 3, t => `${t.top} and ${t.low} trade looks`, ord(x => { const a = Math.max(...x), b = Math.min(...x); return each(x, v => v === a ? b : v === b ? a : v); })); add('mirrorrow', 3.5, 'each becomes its opposite in this row', ord(x => { const a = Math.max(...x), b = Math.min(...x); return each(x, v => a + b - v); }));
  add('seen', 3, 'only those with more than everyone before', ord(x => all(x).filter(([v, i]) => x.slice(0, i).every(u => u < v)))); add('rise', 2.5, 'only those with more than the one before', ord(x => all(x).filter(([v, i]) => !i || v > x[i - 1]))); add('riseright', 2.7, 'only those with more than the one after', ord(x => all(x).filter(([v, i]) => i === x.length - 1 || v > x[i + 1]))); add('seenright', 3.5, 'only those with more than everyone after', ord(x => all(x).filter(([v, i]) => x.slice(i + 1).every(u => u < v))));
  /** Higher (d 1) or lower (d -1) than both neighbours; ends: a card at the end has only one neighbour, or it never counts. */
  const hill = (x, i, d, ends) => (ends || (i > 0 && i < x.length - 1)) && (i === 0 || d * (x[i] - x[i - 1]) > 0) && (i === x.length - 1 || d * (x[i] - x[i + 1]) > 0);
  add('peaks', 3.5, 'only those with more than both neighbours', ord(x => all(x).filter((_, i) => hill(x, i, 1, true)))); add('valleys', 3.5, 'only those with less than both neighbours', ord(x => all(x).filter((_, i) => hill(x, i, -1, true))));
  add('novalleys', 3, t => `those ${t.less} than both neighbours leave`, ord(x => all(x).filter((_, i) => !hill(x, i, -1, true)))); add('nopeaks', 3, t => `those ${t.more} than both neighbours leave`, ord(x => all(x).filter((_, i) => !hill(x, i, 1, true)))); add('novalleysin', 3.2, 'less than both leave, never an end', ord(x => all(x).filter((_, i) => !hill(x, i, -1))), true); add('nopeaksin', 3.2, 'more than both leave, never an end', ord(x => all(x).filter((_, i) => !hill(x, i, 1))), true);
  add('above', 3, 'only those above the average stay', ord(x => all(x).filter(([v]) => v > mean(x)))); add('below', 3, 'only those below the average stay', ord(x => all(x).filter(([v]) => v < mean(x)))); add('abovelike', 3.2, 'those below the average leave', ord(x => all(x).filter(([v]) => v >= mean(x))), true); add('belowlike', 3.2, 'those above the average leave', ord(x => all(x).filter(([v]) => v <= mean(x))), true);
  add('firsthigh', 2.5, t => `only the first and ${t.top} stay`, ord(on(both(FIRST, highest), 'stay'))); add('lasthigh', 2.5, t => `only ${t.top} and the last stay`, ord(on(both(highest, LAST), 'stay'))); add('firstdeep', 2.5, t => `only the first and ${t.low} stay`, ord(on(both(FIRST, lowest), 'stay'))); add('lastdeep', 2.5, t => `only ${t.low} and the last stay`, ord(on(both(lowest, LAST), 'stay'))); add('farstay', 2.5, t => `only ${t.top} and ${t.low} stay`, ord(on(both(highest, lowest), 'stay')));
  const best = (x, d, n) => { const s = all(x).sort((a, b) => d * (a[0] - b[0]) || (tie % 2 ? 1 : -1) * (a[1] - b[1])); return x.length > n && (tie || s[n - 1][0] !== s[n][0]) ? s.slice(0, n).sort((a, b) => a[1] - b[1]) : null; };
  for (const n of [2, 3]) { add('best' + n, 2.5, t => `only ${t.tops(n)} stay`, ord(x => best(x, -1, n))); add('worst' + n, 2.5, t => `only ${t.lows(n)} stay`, ord(x => best(x, 1, n))); }
  add('high', 3, 'only the high ones stay', ord((x, S) => all(x).filter(([v]) => v > (S.lo + S.hi) / 2))); add('peak', 3, t => `only ${t.tops()} stay`, ord(x => all(x).filter(([v]) => v === Math.max(...x))));
  const near = (x, S) => { let m = 9, l = []; for (let i = 0; i < x.length; i++) for (let j = i + 1; j < x.length; j++) { const d = S.order ? abs(x[i] - x[j]) : x[i] === x[j] ? 0 : 9; if (d < m) { m = d; l = [[i, j]]; } else if (d === m && m < 9) l.push([i, j]); } return l.length === 1 ? l[0] : tie ? l[tie - 1] || null : null; }, two = (x, p) => p ? p.map(i => [x[i], i]) : null;
  add('near', 3, 'the two most alike stay', (x, S) => two(x, near(x, S))); add('equal', 2.5, 'only those with a twin stay', x => all(x).filter(([v]) => x.filter(u => u === v).length > 1)); add('parity', 3.5, 'the two of one kind stay', (x, S) => { const k = S.num ? v => v % 2 : v => v, g = [...new Set(x.map(k))].map(c => x.map((v, i) => k(v) === c ? i : -1).filter(i => i >= 0)).filter(l => l.length === 2); return g.length === 1 ? two(x, g[0]) : null; });
  const mate = who => (x, S) => { const i = who(x), d = x.map((v, j) => j === i ? 99 : S.order ? abs(v - x[i]) : v === x[i] ? 0 : 99), m = Math.min(...d), j = m > 9 ? -1 : pick(where(d, m), tie % 2); return j < 0 ? null : two(x, [i, j].sort((a, b) => a - b)); };
  add('nearfirst', 3.2, 'the first stays, and the one most like it', mate(() => 0)); add('nearlast', 3.2, 'the last stays, and the one most like it', mate(x => x.length - 1));
  add('single', 2.5, 'only those without a twin stay', x => all(x).filter(([v]) => x.filter(u => u === v).length === 1)); add('once', 2.5, 'nobody comes a second time', x => all(x).filter(([v, i]) => x.indexOf(v) === i)); add('singletwice', 3, 'who has no twin comes twice', x => x.flatMap((v, i) => x.filter(u => u === v).length === 1 ? [[v, i], [v, i]] : [[v, i]]));
  /* the same words, taken less strictly: “more” may mean “not less”, medium may count as high, two in the same place may both keep a place free */
  add('seenlike', 3.2, 'nobody before has more', ord(x => all(x).filter(([v, i]) => x.slice(0, i).every(u => u <= v))), true); add('riselike', 2.7, 'not less than the one before', ord(x => all(x).filter(([v, i]) => !i || v >= x[i - 1])), true); add('seenrightlike', 3.2, 'nobody after has more', ord(x => all(x).filter(([v, i]) => x.slice(i + 1).every(u => u <= v))), true); add('riserightlike', 2.7, 'not less than the one after', ord(x => all(x).filter(([v, i]) => i === x.length - 1 || v >= x[i + 1])), true); add('peakslike', 3.7, 'no neighbour has more', ord(x => all(x).filter(([v, i]) => (i === 0 || v >= x[i - 1]) && (i === x.length - 1 || v >= x[i + 1]))), true);
  add('peaksin', 3.6, 'more than both neighbours, never an end', ord(x => all(x).filter((_, i) => hill(x, i, 1))), true); add('valleysin', 3.6, 'less than both neighbours, never an end', ord(x => all(x).filter((_, i) => hill(x, i, -1))), true); add('valleyslike', 3.7, 'no neighbour has less', ord(x => all(x).filter(([v, i]) => (i === 0 || v <= x[i - 1]) && (i === x.length - 1 || v <= x[i + 1]))), true);
  add('highlike', 3.2, 'the low ones leave', ord((x, S) => all(x).filter(([v]) => v >= (S.lo + S.hi) / 2)), true); add('rankuplike', 3.7, 'how many are lower, and one', ord(x => each(x, v => 1 + x.filter(u => u < v).length)), true); add('rankdownlike', 3.7, 'how many are higher, and one', ord(x => each(x, v => 1 + x.filter(u => u > v).length)), true); for (const d of [-1, 1]) add('secondrow' + d, 3, 'sorted, the one in second place', ord(x => x.length > 1 ? [sorted(x, d)[1]] : null), true);
  add('lineflip', 3.5, 'more and less change places in line', ord(x => { const u = [...new Set(x)].sort((a, b) => a - b); return each(x, v => u[u.length - 1 - u.indexOf(v)]); }), true); add('nextround', 3.5, 'the next one in the row, and round again', ord(x => { const u = [...new Set(x)].sort((a, b) => a - b); return each(x, v => u[(u.indexOf(v) + 1) % u.length]); }), true); add('plusround', 3, 'one step up, and round again', ord((x, S) => each(x, v => v === S.hi ? S.lo : v + 1)), true); add('minusround', 3, 'one step down, and round again', ord((x, S) => each(x, v => v === S.lo ? S.hi : v - 1)), true);
  const dots = f => (x, S) => { const l = f(x, S); return l && l.every(t => t[0] > 0) ? l : null; };
  add('rankup', 3.5, t => `its place in line, ${t.low} is one`, ord(dots(x => each(x, v => 1 + new Set(x.filter(u => u < v)).size)))); add('rankdown', 3.5, t => `its place in line, ${t.top} is one`, ord(dots(x => each(x, v => 1 + new Set(x.filter(u => u > v)).size)))); add('kin', 3.5, 'how many of its kind there are', dots(x => each(x, v => x.filter(u => u === v).length))); add('seat', 2, 'one, two, three from the left', x => each(x, (v, i) => i + 1)); add('others', 4, 'how many there are of other kinds', dots(x => each(x, v => x.filter(u => u !== v).length)));
  const vanish = (x, hit, once) => { let l = all(x), go = true; while (go) { go = false; for (let i = 0; i + 1 < l.length; i++) if (hit(l[i][0], l[i + 1][0])) { l.splice(i, 2); go = !once; i = once ? i - 1 : l.length; } } return l; };
  add('cancel', 4, 'opposite neighbours vanish, again and again', ord((x, S) => vanish(x, (a, b) => a + b === S.lo + S.hi))); add('cancelonce', 3.5, 'opposite neighbours vanish, once', ord((x, S) => vanish(x, (a, b) => a + b === S.lo + S.hi, true))); add('cancelstrict', 4, 'opposite neighbours vanish, equal ones never', ord((x, S) => vanish(x, (a, b) => a !== b && a + b === S.lo + S.hi)), true); add('pop', 3, 'equal neighbours vanish', x => vanish(x, (a, b) => a === b)); add('merge', 2.5, 'equal neighbours become one', x => all(x).filter(([v, i]) => !i || v !== x[i - 1]));
  add('cup', 5, 'two by two the better goes on', ord(x => { if (x.length !== 4) return null; const g = (i, j) => x[i] === x[j] ? tie ? [i, j] : null : x[i] > x[j] ? [i, j] : [j, i], a = g(0, 1), b = g(2, 3); if (!a || !b) return null; const c = g(a[0], b[0]); return c ? c.map(i => [x[i], i]) : null; }));
  add('besttwo', 3, t => `${t.top} first, then the second`, ord(x => { const s = sorted(x, -1); return s.length > 1 && (tie || new Set(x).size === x.length) ? s.slice(0, 2) : null; })); add('halfbest', 4, 'the better one of each two', ord(x => x.length === 4 && (tie || (x[0] !== x[1] && x[2] !== x[3])) ? [x[0] > x[1] ? [x[0], 0] : [x[1], 1], x[2] > x[3] ? [x[2], 2] : [x[3], 3]] : null));
  add('path', 5, 'each says who is next', every(x => { const l = [], seen = new Set(); let i = 0; while (i >= 0 && i < x.length && !seen.has(i)) { seen.add(i); l.push([x[i], i]); if (x[i] - 1 === i) return l; i = x[i] - 1; } return null; })); add('pathend', 5, 'only the last one who is asked stays', every((x, S) => { const l = R.path.f(x, S); return l ? l.slice(-1) : null; })); add('own', 3, 'who stands on their own number stays', every(x => all(x).filter(([v, i]) => v === i + 1)));
  add('pathkeep', 5, 'those who are asked stay in their places', every((x, S) => { const l = R.path.f(x, S); return l && l.slice().sort((a, b) => a[1] - b[1]); }));
  /* the first one stays, and something happens behind it */
  const behind = f => (x, S) => { const l = x.length > 2 ? f(x.slice(1), S) : null; return l && [[x[0], 0]].concat(l.map(([v, i]) => [v, i < 0 ? i : i + 1])); };
  add('firsttwins', 4, 'the first stays, and the twins behind it', behind(x => all(x).filter(([v]) => x.filter(u => u === v).length > 1))); add('firstodd', 4, 'the first stays, the odd one behind it leaves', behind((x, S) => { const k = lone(x, S.num ? v => v % 2 : v => v), j = lone(x, v => v); return j >= 0 ? out(x, j) : k < 0 ? null : out(x, k); })); add('firstsays', 4, 'the first stays and says who leaves', says(x => x.length > 2 && x[0] >= 1 && x[0] < x.length ? out(x, x[0]) : null)); add('firstsaysround', 4, 'the first stays and says who leaves, going round', says(x => x.length > 2 && x[0] >= 1 ? out(x, 1 + (x[0] - 1) % (x.length - 1)) : null), true);
  for (const [id, f, w] of [['top', highest, t => t.top], ['low', lowest, t => t.low]]) add('first' + id + 'out', 4, t => `the first stays, ${w(t)} behind it leaves`, ord(behind(on(f, 'leave'))));
  /* only among neighbours, or no matter where */
  add('nearby', 3.2, 'the two neighbours most alike stay', (x, S) => { let m = 9, l = []; for (let i = 1; i < x.length; i++) { const d = S.order ? abs(x[i] - x[i - 1]) : x[i] === x[i - 1] ? 0 : 9; if (d < m) { m = d; l = [i]; } else if (d === m && m < 9) l.push(i); } const i = l.length === 1 ? l[0] : tie ? l[tie - 1] : undefined; return i ? two(x, [i - 1, i]) : null; });
  add('together', 3.5, 'how many of its kind stand together', dots(x => each(x, (v, i) => { let a = i, b = i; while (a && x[a - 1] === v) a--; while (x[b + 1] === v) b++; return b - a + 1; })));
  const anywhere = back => ord((x, S) => { const gone = new Set(), at = x.map((_, i) => i); if (back) at.reverse(); for (const i of at) if (!gone.has(i)) { const j = at.find(j => j !== i && !gone.has(j) && x[i] + x[j] === S.lo + S.hi); if (j !== undefined) { gone.add(i); gone.add(j); } } return all(x).filter(([, i]) => !gone.has(i)); }), [from, to] = [anywhere(false), anywhere(true)]; add('cancelany', 3.8, 'opposites vanish wherever they stand', ord((x, S) => { const a = from(x, S), b = to(x, S); return same(vals(a), vals(b)) || tie % 2 ? a : tie ? b : null; }));      // it isn’t said which of two equal ones goes
  /* one certain place, two neighbours, all alike */
  for (const [k, w] of [[1, 'second'], [2, 'third']]) { const there = f => x => x.length > k ? f(x) : null; add(w + 'front', 2.4 + k / 10, `the ${w} goes to the front`, there(x => put(x, k, 0))); add(w + 'end', 2.4 + k / 10, `the ${w} goes to the end`, there(x => put(x, k, x.length))); add(w + 'twice', 2.5 + k / 10, `the ${w} one comes twice`, there(x => DEED.twice(x, [k]))); }
  add('swapfirst', 2.4, 'the first two swap', x => x.length > 1 ? swap(x, 0, 1) : null); add('swaplast', 2.4, 'the last two swap', x => x.length > 1 ? swap(x, x.length - 2, x.length - 1) : null); add('swapmid', 2.6, 'the two in the middle swap', x => x.length % 2 ? null : swap(x, x.length / 2 - 1, x.length / 2));
  add('allunder', 3, t => `all one step below ${t.top}`, ord((x, S) => legal(each(x, () => Math.max(...x) - 1), S))); add('allover', 3, t => `all one step above ${t.low}`, ord((x, S) => legal(each(x, () => Math.min(...x) + 1), S)));
  /* the same things looked at from below */
  add('deep', 3, t => `only ${t.lows()} stay`, ord(x => all(x).filter(([v]) => v === Math.min(...x)))); add('lowish', 3, 'only the low ones stay', ord((x, S) => all(x).filter(([v]) => v < (S.lo + S.hi) / 2))); add('lowishlike', 3.2, 'the high ones leave', ord((x, S) => all(x).filter(([v]) => v <= (S.lo + S.hi) / 2)), true);
  add('lowdown', 3, t => `only ${t.low} goes down`, ord((x, S) => legal(each(x, v => v === Math.min(...x) ? v - 1 : v), S))); add('lowup', 3, t => `only ${t.low} goes up`, ord((x, S) => legal(each(x, v => v === Math.min(...x) ? v + 1 : v), S))); add('topdown', 3, t => `only ${t.top} goes down`, ord((x, S) => legal(each(x, v => v === Math.max(...x) ? v - 1 : v), S)));
  add('minuscap', 2.5, 'everyone goes down as far as possible', ord((x, S) => each(x, v => Math.max(S.lo, v - 1)))); add('minustwo', 3, 'everyone goes down two steps', ord((x, S) => legal(each(x, v => v - 2), S))); add('over', 3, t => `one step above ${t.low}`, ord((x, S) => legal([[Math.min(...x) + 1, -1]], S))); add('stepoff', 2.8, 'one step less comes in between', ord(between(a => a - 1)));
  add('worsttwo', 3, t => `${t.low} first, then the second`, ord(x => { const s = sorted(x, 1); return s.length > 1 && (tie || new Set(x).size === x.length) ? s.slice(0, 2) : null; })); add('halfworst', 4, 'the lower one of each two', ord(x => x.length === 4 && (tie || (x[0] !== x[1] && x[2] !== x[3])) ? [x[0] < x[1] ? [x[0], 0] : [x[1], 1], x[2] < x[3] ? [x[2], 2] : [x[3], 3]] : null));
  add('sunk', 3, 'only those with less than everyone before', ord(x => all(x).filter(([v, i]) => x.slice(0, i).every(u => u > v)))); add('dip', 2.5, 'only those with less than the one before', ord(x => all(x).filter(([v, i]) => !i || v < x[i - 1]))); add('sunkright', 3.5, 'only those with less than everyone after', ord(x => all(x).filter(([v, i]) => x.slice(i + 1).every(u => u > v)))); add('dipright', 2.7, 'only those with less than the one after', ord(x => all(x).filter(([v, i]) => i === x.length - 1 || v < x[i + 1])));
  add('sunklike', 3.2, 'nobody before has less', ord(x => all(x).filter(([v, i]) => x.slice(0, i).every(u => u >= v))), true); add('diplike', 2.7, 'not more than the one before', ord(x => all(x).filter(([v, i]) => !i || v <= x[i - 1])), true); add('sunkrightlike', 3.2, 'nobody after has less', ord(x => all(x).filter(([v, i]) => x.slice(i + 1).every(u => u >= v))), true); add('diprightlike', 2.7, 'not more than the one after', ord(x => all(x).filter(([v, i]) => i === x.length - 1 || v <= x[i + 1])), true);
  /* cards that are two things: the front half stays and the back half does something, or the other way round */
  const ten = v => Math.floor(v / 10), one = v => v % 10, pairwise = f => (x, S) => S.two || !S.num && x.every(v => v > 9) ? f(x) : null, back = f => pairwise(x => { const l = f(x.map(one)); return each(x, (v, i) => 10 * ten(v) + l[i]); }), front = f => pairwise(x => { const l = f(x.map(ten)); return each(x, (v, i) => 10 * l[i] + one(v)); });
  const MOVE = { walk: l => l.map((_, i) => l[(i + l.length - 1) % l.length]), back: l => l.map((_, i) => l[(i + 1) % l.length]), turn: l => l.slice().reverse(), ends: l => l.map((v, i) => i === 0 ? l[l.length - 1] : i === l.length - 1 ? l[0] : v), up: l => l.slice().sort((a, b) => a - b), down: l => l.slice().sort((a, b) => b - a) };
  for (const [id, m, w] of [['walkone', 'walk', 'the other walks on'], ['walkoneback', 'back', 'the other walks back'], ['halvesround', 'turn', 'the other turns round'], ['halvesends', 'ends', 'the other swaps ends']]) { add(id, 4, 'one half stays, ' + w, back(MOVE[m])); add({ walkone: 'walkten', walkoneback: 'walktenback' }[id] || id + 'front', 4, 'the back halves stay, ' + w.replace('the other', 'the front one'), front(MOVE[m])); }
  for (const m of ['up', 'down']) { add('halves' + m, 4, 'one half stays, the other is sorted', back(MOVE[m]), true); add('halves' + m + 'front', 4, 'one half stays, the other is sorted', front(MOVE[m]), true); }
  for (const [id, d, w] of [['halfup', 1, 'up'], ['halfdown', -1, 'down']]) add(id, 3.5, `one half stays, the other goes one step ${w}`, (x, S) => S.two || (!S.num && x.every(v => v > 9)) ? each(x, v => { const m = S.num ? 9 : 3; return 10 * ten(v) + (one(v) - 1 + d + m) % m + 1; }) : null);
  /* the first one gives an order to the others */
  const chief = f => says(x => { const n = x[0], l = all(x).slice(1); return n >= 1 && n <= l.length ? f(l, n) : null; });
  add('chiefwalk', 4, 'the first says how far they walk', chief((l, n) => l.slice(n).concat(l.slice(0, n)))); add('chiefback', 4, 'the first says how far they walk back', chief((l, n) => l.slice(-n).concat(l.slice(0, -n)))); add('chiefout', 4, 'the first says who leaves', chief((l, n) => l.filter((_, i) => i !== n - 1))); add('chiefkeep', 4, 'the first says how many stay', chief((l, n) => l.slice(0, n))); add('chiefone', 4, 'the first says who stays', chief((l, n) => [l[n - 1]])); add('chieffirst', 4, 'the first says who goes first', chief((l, n) => [l[n - 1]].concat(l.filter((_, i) => i !== n - 1)))); add('chieftwice', 4, 'the first says who comes twice', chief((l, n) => l.flatMap((t, i) => i === n - 1 ? [t, t] : [t]))); add('chiefdrop', 4, 'the first says how many leave', chief((l, n) => l.slice(n)));
  /* with a one or a two in front these are the same as “goes first” */
  add('chieftrade', 4, 'the first says which card trades with the second', chief((l, n) => l.map((t, i) => l[i === 0 ? n - 1 : i === n - 1 ? 0 : i]))); add('chiefseat', 4, 'the first says how far back the second goes', chief((l, n) => l.slice(1, n).concat([l[0]], l.slice(n)))); add('chiefturn', 4, 'the first says how many turn round', chief((l, n) => l.slice(0, n).reverse().concat(l.slice(n)))); add('chiefstep', 4, 'the first says who goes one step forward', chief((l, n) => n < 2 ? l : l.slice(0, n - 2).concat([l[n - 1], l[n - 2]], l.slice(n))));
  for (const k of ['round', 'left', 'right', 'nofirst', 'nolast', 'firsttwice', 'lasttwice']) add('rest' + k, 2.5, 'the first leaves, then: ' + R[k].say(), x => { const l = R[k].f(x.slice(1)); return l && x.length > 2 ? l.map(([v, i]) => [v, i + 1]) : null; });
  for (const id of ['nomid', 'middle', 'midtwice', 'halves', 'pairs', 'median', 'allmedian', 'nearfirst', 'nearlast', 'cancelany']) R[id].half = 1; R.near.half = R.nearby.half = 2;      // who is meant isn’t clear although nobody is equally high
  for (const id of ['equal', 'single', 'singletwice', 'once', 'pop', 'merge', 'firsttwins']) R[id].twin = 1; for (const id of ['kin', 'others', 'together']) R[id].twin = 2;      // they ask who looks the same: with a shape of its own nobody does

  /* ---------- what fits as well and is longer to say: who × what happens to them ---------- */
  const X = [], tell2 = (id, w, f, o) => X.push(Object.assign({ id, w, f, need: f.need }, o)), at = (x, k) => k >= 0 && k < x.length ? [k] : null, those = f => (x, S) => x.map((v, i) => f(v, i, x, S) ? i : -1).filter(i => i >= 0), count = (x, v) => x.filter(u => u === v).length, end = (i, x) => i === x.length - 1;
  const WHO = {
    first: [0, FIRST], last: [0, LAST], second: [0.5, x => at(x, 1)], third: [1, x => at(x, 2)], butlast: [1, x => at(x, x.length - 2)], middle: [0.5, x => at(x, centre(x)), '', { half: 1 }], ends: [1, x => x.length > 2 ? [0, x.length - 1] : null], firsttwo: [0.7, x => x.length > 2 ? [0, 1] : null], lasttwo: [0.7, x => x.length > 2 ? [x.length - 2, x.length - 1] : null], inner: [1.5, those((v, i, x) => i && !end(i, x))], oddseats: [1.5, those((v, i) => i % 2 === 0)], evenseats: [1.5, those((v, i) => i % 2)], front: [1.5, x => x.length % 2 ? null : those((v, i) => i < x.length / 2)(x)], rear: [1.5, x => x.length % 2 ? null : those((v, i) => i >= x.length / 2)(x)],
    top: [0.5, highest, 'order'], low: [0.5, lowest, 'order'], secondtop: [1.5, x => at(x, place(x, -1, 1)), 'order'], secondlow: [1.5, x => at(x, place(x, 1, 1)), 'order'], thirdtop: [2.5, x => at(x, place(x, -1, 2)), 'order'], median: [1.5, x => { const m = median(x); return m === null ? null : at(x, pick(where(x, m), tie % 2)); }, 'order', { half: 1 }], topandlow: [1.5, both(highest, lowest), 'order'], firstandtop: [1.5, both(FIRST, highest), 'order'], lastandtop: [1.5, both(highest, LAST), 'order'], firstandlow: [1.5, both(FIRST, lowest), 'order'], lastandlow: [1.5, both(lowest, LAST), 'order'], neither: [2, those((v, i, x) => v !== Math.max(...x) && v !== Math.min(...x)), 'order'],
    loner: [1.5, unlike('')], loner2: [2, unlike('far')], outer: [2.5, x => { const d = x.map(v => sum(x.map(u => abs(u - v)))), l = where(d, Math.max(...d)); return x.length > 2 && l.length === 1 ? l : null; }, 'order'], clash: [2, (x, S) => { let m = 0, l = null; for (let i = 1; i < x.length; i++) { const d = abs(x[i] - x[i - 1]); if (d > m) { m = d; l = [i - 1, i]; } } return l; }, 'order'], twins: [1.5, those((v, i, x) => count(x, v) > 1), '', { twin: 1 }], singles: [1.5, those((v, i, x) => count(x, v) === 1), '', { twin: 1 }], kinds: [1.5, those((v, i, x) => x.indexOf(v) === i), '', { twin: 1 }], kindslast: [1.5, those((v, i, x) => x.lastIndexOf(v) === i), '', { twin: 1 }], common: [1.5, x => { const n = Math.max(...x.map(v => count(x, v))), l = [...new Set(x.filter(v => count(x, v) === n))]; return l.length === 1 ? where(x, l[0]) : null; }, '', { twin: 1 }],
    likefirst: [1.5, x => where(x, x[0]), '', { twin: 1 }], likelast: [1.5, x => where(x, x[x.length - 1]), '', { twin: 1 }], unlikefirst: [1.5, those((v, i, x) => v !== x[0]), '', { twin: 1 }], unlikelast: [1.5, those((v, i, x) => v !== x[x.length - 1]), '', { twin: 1 }],
    even: [1.5, those(v => v % 2 === 0), 'all'], odd: [1.5, those(v => v % 2), 'all'], besttwo: [1.5, x => { const l = best(x, -1, 2); return l && l.map(t => t[1]); }, 'order'], worsttwo: [1.5, x => { const l = best(x, 1, 2); return l && l.map(t => t[1]); }, 'order'], bestthree: [2, x => { const l = best(x, -1, 3); return l && l.map(t => t[1]); }, 'order'], worstthree: [2, x => { const l = best(x, 1, 3); return l && l.map(t => t[1]); }, 'order'], over: [2, those((v, i, x) => v > mean(x)), 'order'], under: [2, those((v, i, x) => v < mean(x)), 'order'], nearest: [2, (x, S) => near(x, S), '', { half: 2 }]
  };
  for (const [d, w] of [[1, 'more'], [-1, 'less']]) Object.assign(WHO, { [w + 'before']: [1.5, those((v, i, x) => !i || d * (v - x[i - 1]) > 0), 'order'], [w + 'before2']: [2, those((v, i, x) => i && d * (v - x[i - 1]) > 0), 'order'], [w + 'after']: [1.5, those((v, i, x) => end(i, x) || d * (v - x[i + 1]) > 0), 'order'], [w + 'after2']: [2, those((v, i, x) => !end(i, x) && d * (v - x[i + 1]) > 0), 'order'], [w + 'first']: [1.5, those((v, i, x) => d * (v - x[0]) > 0), 'order'], [w + 'last']: [1.5, those((v, i, x) => d * (v - x[x.length - 1]) > 0), 'order'], [w + 'orfirst']: [2, those((v, i, x) => d * (v - x[0]) >= 0), 'order'], [w + 'orlast']: [2, those((v, i, x) => d * (v - x[x.length - 1]) >= 0), 'order'],
    [w + 'both']: [2, those((v, i, x) => hill(x, i, d, true)), 'order'], [w + 'bothin']: [2.5, those((v, i, x) => hill(x, i, d)), 'order'], [w + 'some']: [2.5, those((v, i, x) => i && d * (v - x[i - 1]) > 0 || !end(i, x) && d * (v - x[i + 1]) > 0), 'order'], [w + 'allbefore']: [2, those((v, i, x) => x.slice(0, i).every(u => d * (v - u) > 0)), 'order'], [w + 'allafter']: [2, those((v, i, x) => x.slice(i + 1).every(u => d * (v - u) > 0)), 'order'] });
  const DEEDS = [['stay', 1], ['leave', 1], ['twice', 1.5], ['front', 1.5], ['end', 1.5], ['trade', 1.5], ['withfirst', 2], ['withlast', 2], ['again', 2], ['before', 2], ['up', 2], ['down', 2]], CAST = Object.entries(WHO).map(([id, [w, f, need, o]]) => Object.assign({ id, w, f: needs(need)(f), need }, o)), LONG = { stay: (n, k) => k, leave: (n, k) => n - k, twice: (n, k) => n + k, again: (n, k) => n + k, before: (n, k) => n + k };
  for (const c of CAST) for (const [deed, v] of DEEDS) tell2(c.id + ' ' + deed, c.w + v, needs(c.need || (/^(up|down)$/.test(deed) ? 'order' : ''))(on(c.f, deed)), { half: c.half, twin: c.twin });
  /* … and what happens to the whole row */
  const whole = (id, w, need, f, o) => tell2(id, w, needs(need)(f), o), sweep = d => x => { const l = all(x); for (let i = 0; i + 1 < l.length; i++) if (d * (l[i][0] - l[i + 1][0]) > 0) [l[i], l[i + 1]] = [l[i + 1], l[i]]; return l; }, roll = (x, k) => all(x).slice(k).concat(all(x).slice(0, k));
  for (const [n, f] of [['up', Math.ceil], ['down', Math.floor], ['near', Math.round]]) for (const [m, g] of [['mean', mean], ['mid', x => (Math.max(...x) + Math.min(...x)) / 2]]) { whole(`one ${m} ${n}`, 4, 'order', x => [[f(g(x)), -1]]); whole(`all ${m} ${n}`, 4, 'order', x => each(x, () => f(g(x)))); }
  whole('roll 2', 2.5, '', x => x.length > 2 ? roll(x, 2) : null); whole('roll -2', 2.5, '', x => x.length > 2 ? roll(x, x.length - 2) : null); whole('roll top first', 3, 'order', x => top(x) < 0 ? null : roll(x, top(x))); whole('roll top last', 3, 'order', x => top(x) < 0 ? null : roll(x, top(x) + 1)); whole('roll low first', 3, 'order', x => low(x) < 0 ? null : roll(x, low(x))); whole('sweep up', 3.5, 'order', sweep(1)); whole('sweep down', 3.5, 'order', sweep(-1)); whole('twice in a row', 2.5, '', x => all(x).concat(all(x))); whole('ends stay, inside turned', 3, '', x => x.length > 3 ? all(x).slice(0, 1).concat(all(x).slice(1, -1).reverse(), all(x).slice(-1)) : null);
  whole('highest so far', 3, 'order', x => each(x, (v, i) => Math.max(...x.slice(0, i + 1)))); whole('lowest so far', 3, 'order', x => each(x, (v, i) => Math.min(...x.slice(0, i + 1)))); whole('higher of two', 3, 'order', x => each(x, (v, i) => Math.max(v, x[i + 1] || 0))); whole('higher of two back', 3, 'order', x => each(x, (v, i) => Math.max(v, x[i - 1] || 0))); whole('halfway up', 3.5, 'order', x => each(x, v => Math.ceil((v + Math.max(...x)) / 2))); whole('halfway down', 3.5, 'order', x => each(x, v => Math.floor((v + Math.max(...x)) / 2)));
  whole('to the first', 3.5, 'order', x => each(x, v => v + Math.sign(x[0] - v))); whole('to the average', 3.5, 'order', x => each(x, v => v + Math.sign(mean(x) - v))); whole('to the next', 3.5, 'order', x => each(x, (v, i) => i < x.length - 1 ? v + Math.sign(x[i + 1] - v) : v)); whole('seat it names', 3.5, 'all', x => x.every(v => v <= x.length) ? x.map(v => [x[v - 1], v - 1]) : null); whole('first and its seat', 3, 'all', x => x[0] <= x.length ? [[x[0], 0], [x[x[0] - 1], x[0] - 1]] : null); whole('as many as the first says', 3, 'says', x => x[0] <= x.length ? all(x).slice(0, x[0]) : null); whole('the first, then the pair', 4, '', behind(x => { const i = x.findIndex((v, k) => v === x[k + 1]); return i < 0 ? null : [[x[i], i], [x[i], i + 1]]; }), { twin: 1 }); whole('the first, then the commonest', 4, '', x => { const l = WHO.common[1](x); return l && x[l[0]] !== x[0] ? DEED.stay(x, [0].concat(l)) : null; }, { twin: 1 });
  const gone = (x, S) => { const l = []; for (let v = S.lo; v <= S.hi; v++) if (!x.includes(v)) l.push([v, -1]); return l; }; whole('all missing', 3.5, 'order', gone); whole('highest missing', 3.5, 'order', (x, S) => gone(x, S).slice(-1)); whole('lowest missing', 3.5, 'order', (x, S) => gone(x, S).slice(0, 1)); whole('first two apart', 3.5, 'order', x => [[abs(x[0] - x[1]), -1]]); whole('ends apart', 3.5, 'order', x => [[abs(x[0] - x[x.length - 1]), -1]]);
  whole('hills in line', 5.2, 'order', x => all(x).filter((_, i) => hill(x, i, 1, true)).sort((a, b) => b[0] - a[0])); whole('top, then two on', 5.2, 'order', x => { const i = top(x); return i < 0 || x.length !== 4 ? null : [[x[i], i], [x[(i + 2) % 4], (i + 2) % 4]]; }); whole('steps till the end', 5.5, 'all', x => { const l = []; for (let i = 0; i < x.length; i += x[i]) l.push([x[i], i]); return l; });
  whole('behind the first in line', 4, 'order', behind(x => sorted(x, 1))); whole('behind the first in line back', 4, 'order', behind(x => sorted(x, -1))); whole('path from the right', 5.5, 'all', x => { const l = [], seen = new Set(); let i = x.length - 1; while (i >= 0 && i < x.length && !seen.has(i)) { seen.add(i); l.push([x[i], i]); if (x[i] - 1 === i) return l; i = x[i] - 1; } return null; }); whole('path by steps', 5.5, 'all', x => { const l = [], seen = new Set(); let i = 0; while (!seen.has(i)) { seen.add(i); l.push([x[i], i]); i = (i + x[i]) % x.length; } return l; }); whole('path until it comes round', 5.5, 'all', x => { const l = [], seen = new Set(); let i = 0; while (i < x.length && !seen.has(i)) { seen.add(i); l.push([x[i], i]); i = x[i] - 1; } return l; });

  Object.values(R).concat(X).forEach((r, k) => { r.k = k; });

  /* ---------- one thing decides: which of two things is done to the row ---------- */
  const ASK = {
    ends: [() => 'ends alike', x => x[0] === x[x.length - 1]], fall: [() => 'first above last', (x, S) => S.order ? x[0] > x[x.length - 1] : null], twins: [() => 'twins together', x => x.some((v, i) => i && v === x[i - 1])], front: [t => t.top.replace('the ', '') + ' first', (x, S) => !S.order || (x[0] === Math.max(...x) && top(x) < 0) ? null : top(x) === 0], even: [() => 'four of them', x => x.length % 2 === 0]
  };
  const DO = ['round', 'nofirst', 'nolast', 'nomid', 'midtwice', 'firsttwice', 'lasttwice', 'ends', 'left', 'right', 'notop', 'topfront', 'nothing'];
  const choose = (q, a, b) => ({ id: `if_${q}_${a}_${b}`, w: 4.5, q, a, b, say: t => `${ASK[q][0](t)}: ${R[a].say(t).replace('the one in the middle', 'the middle one')}`, ways: (x, S) => { const c = ASK[q][1](x, S); return c === null ? [] : ways(R[c ? a : b], x, S); }, f: (x, S) => { const c = ASK[q][1](x, S); return c === null ? null : R[c ? a : b].f(x, S); } });
  const pairsOf = () => { const l = []; for (const q in ASK) for (const a of DO) for (const b of DO) if (a !== b) l.push(choose(q, a, b)); return l; };
  let forks = null;
  const reading = id => R[id] || (/^if_/.test(id) ? choose(...id.split('_').slice(1)) : null);

  /* ---------- reading the rows ---------- */
  const vals = l => l && l.map(t => t[0]);
  /** Everything a reading may mean on this row: one row of cards, several if two are equal, none if it says nothing. l: the row, if its cards have shapes of their own. */
  function ways(r, x, S, l) {
    if (r.ways) return r.ways(x, S, l); const own = l && l.n, y = own && r.twin ? x.map((v, i) => 10 * i + 10 + v) : x, res = [], name = o => JSON.stringify(own ? o : vals(o));
    const go = () => { let o = r.f(y, S); if (o && y !== x && r.twin < 2) o = o.map(([v, i]) => [x[i], i]); if (o && !res.some(p => name(p) === name(o))) res.push(o); return o; };
    if (!go() && (r.half || (S.order && new Set(x).size < x.length))) { for (tie = 1; tie < (r.half > 1 ? 11 : 6); tie++) go(); tie = 0; } return res;
  }
  const digits = (D, l) => D.two ? l.flatMap(v => [Math.floor(v / 10), v % 10]) : l, laid = (D, l) => l.length > 0 && l.length <= MOST(D) / (D.two ? 2 : 1) && l.every(v => Number.isInteger(v) && v > 0 && (D.two || v <= (D.strip ? D.strip[1] : 9)));
  /** Is this row the one it became? Where every card has a shape of its own, the same cards have to stand there. */
  const is = (o, l) => l.m ? o.length === l.m.length && o.every((t, i) => t[1] === l.m[i]) : o.length === l.y.length && o.every((t, i) => t[0] === l.y[i]);
  const shelf = new Map();
  /** The page of a row of cards: what every reading makes of it, as text, written down when somebody asks. Where every card has a shape of its own, the text says which cards stand there, not what they show. */
  const page = (x, S, own) => { const k = `${S.id || S.lo + '-' + S.hi}${own ? '*' : ''}${x}`; let p = shelf.get(k); if (!p) { if (shelf.size > 1000) shelf.clear(); shelf.set(k, p = []); } return p; }, OWN = { n: 1 };
  const texts = (p, r, x, S, own) => p[r.k] || (p[r.k] = ways(r, x, S, own ? OWN : null).map(o => o.map(t => t[own ? 1 : 0]).join()));
  /** Does this reading make this row what it became? true, false, or null: it is silent, because it asks for more and less and there is none. */
  const fits = (l, r) => { if (r.q) { const c = ASK[r.q][1](l.x, l.S); return c === null ? null : fits(l, R[c ? r.a : r.b]); } return r.need && !l.S[r.need] ? r.need === 'order' ? null : false : texts(l.page || (l.page = page(l.x, l.S, l.m)), r, l.x, l.S, l.m).includes(l.t); };
  /** What a reading gives for the numbers: { all: rows that can be laid, over: it gives something that can’t be laid (a ten, or more cards than there is room for) }. */
  function gives(D, r) { const l = ways(r, D.q, scale(D)).map(vals).filter(x => x.length), all = l.filter(x => laid(D, x)).map(x => digits(D, x)); return { all, over: all.length < l.length && l.some(x => !laid(D, x) && x.every(Number.isInteger)) }; }
  /** One reading on all rows: { r, good: rows that come out right, stop: the first row that doesn’t | null, live: it makes all rows, says: what it gives for the numbers | null, all: everything it may give }. */
  function follow(D, r, L) {
    L = L || rows(D); let good = 0, stop = null, all = null; for (let k = 0; k < L.length; k++) { const f = fits(L[k], r); if (f) good++; else if (f === false) { stop = k; break; } }
    return { r, good, stop, live: stop === null && good > 0, get all() { return all || (all = gives(D, r).all); }, get says() { return this.all[0] || null; } };
  }
  const kept = new WeakMap(), wide = new WeakMap();
  function readings(D) {
    let l = kept.get(D); if (l) return l;
    const list = Object.values(R), L = rows(D); if (D.fork) list.push(...(forks || (forks = pairsOf())));
    l = list.map(r => follow(D, r, L)); kept.set(D, l); return l;
  }
  /** Which of the longer readings make this row what it became: 1 yes, 0 no, 2 silent. Who is meant is worked out once, not once for every deed. */
  function longer(l) {
    const p = l.page || (l.page = page(l.x, l.S, l.m)), T = p.long || (p.long = {}); if (T[l.t]) return T[l.t]; const res = T[l.t] = new Uint8Array(X.length), n = l.x.length, m = l.y.length, text = o => o.map(t => t[l.m ? 1 : 0]).join();
    CAST.forEach((c, i) => {
      const dumb = c.need && !l.S[c.need], lists = dumb ? [] : ways({ f: (x, S) => { const w = c.f(x, S); return w && w.length ? w.map(k => [k, k]) : null; }, half: c.half, twin: c.twin ? 2 : 0 }, l.x, l.S, l.m ? OWN : null).map(vals);
      DEEDS.forEach(([deed], j) => { const at = i * DEEDS.length + j, r = X[at]; if (r.need && !l.S[r.need]) { res[at] = r.need === 'order' ? 2 : 0; return; } for (const w of lists) if ((LONG[deed] ? LONG[deed](n, w.length) : n) === m) { const o = DEED[deed](l.x, w, l.S); if (o && text(o) === l.t) { res[at] = 1; return; } } });
    });
    for (let k = CAST.length * DEEDS.length; k < X.length; k++) { const f = fits(l, X[k]); res[k] = f === null ? 2 : +f; } return res;
  }
  /** The longer readings that make all rows. */
  const more = D => { let l = wide.get(D); if (!l) { const M = rows(D).map(longer); l = X.filter((_, k) => M.every(m => m[k]) && M.some(m => m[k] === 1)).map(r => ({ r, live: true, stop: null, good: M.length, all: gives(D, r).all })); wide.set(D, l); } return l; };
  /** Why this row? right · heavier: it fits all rows · breaks (q, it stops in row q.stop) · none. What is short to say comes before what is long to say. */
  function reason(it, a) {
    const D = it.data; if (right(it, a)) return { end: 'right' };
    const L = readings(D).filter(q => !q.r.mute && q.all.some(x => same(x, a))), score = q => 1.6 * q.good - q.r.w + (q.r.id === D.door ? 9 : 0), live = L.find(q => q.live) || more(D).find(q => q.all.some(x => same(x, a))), stops = L.filter(q => q.stop !== null).sort((x, y) => score(y) - score(x));
    if (live) return { end: 'heavier', q: live }; if (stops.length) return { end: 'breaks', q: stops[0] };
    const c = D.two ? null : chains(D, ruleOf(D).w + (D.fork ? 0 : 1.5), a)[0]; return c ? { end: 'heavier', q: { r: c, good: rows(D).length, stop: null } } : { end: 'none' };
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
  const shape = (r, i) => r.n && i >= 0 ? r.n[i] : undefined;      // the shape of the card that came from place i, where every card has one of its own
  const card = (r, v, s, y, i) => r.f === 'num' ? `<b class="carry-num" style="font-size:${Math.min(24, Math.round(s * (v > 9 ? 0.5 : 0.62)))}px">${v}</b>` : F.draw(figure(y && r.e.g || r.e.f, r.e.b, v, shape(r, i)), { w: s - 9, h: s - 9 }, { max: s, most: many(r, v, y) });
  /** One row. o: { fly: a list of [value, from]: copies that still stand on the row before, made: the row a reading makes, ok, no } */
  function line(D, g, k, o) {
    o = o || {}; const r = g.L[k], s = g.s, cell = (x, html, key, cls) => `<span class="carry-f${cls || ''}" style="left:${x}px;width:${s - 3}px;height:${s - 3}px"${key ? ` data-k="${key}"` : ''}>${html}</span>`, off = g.nIn * s + 30, x0 = (g.nIn - r.x.length) * s, used = {};
    let h = r.x.map((v, i) => cell(x0 + i * s, card(r, v, s, false, i))).join('') + `<span class="carry-mid" style="left:${g.nIn * s}px;height:${s}px">${o.ok ? TICK : arrow}</span>`;
    const flies = (l, cls, half) => l.map(([v, i], j) => { const n = used[i] = (used[i] || 0) + 1; return cell(o.fly && i >= 0 ? x0 + i * s : off + j * s, card(r, v, s, !o.fly || i < 0 || !r.e || !r.e.g, i), `e${k}-${i < 0 ? 'n' + j : i + '-' + n}`, (cls || '') + (o.fly && i < 0 ? ' new' : '')); }).join('');
    if (o.fly) h += flies(o.fly);
    else if (o.made) h += flies(o.made, o.no ? ' wrong' : '');
    else h += r.y.map((v, j) => cell(off + j * s, card(r, v, s, true, r.m && r.m[j]))).join('');
    if (o.no) h = r.x.map((v, i) => cell(x0 + i * s, card(r, v, s, false, i))).join('') + `<span class="carry-mid carry-both" style="left:${g.nIn * s}px;height:${s}px">${CROSS}${TICK}</span><span class="carry-clash" style="left:${off}px;height:${s}px"><span>${o.made.length ? o.made.map(([v, i]) => small(r, v, s, o.made.length, g, off, i)).join('') : `<i class="carry-none" style="width:${s - 3}px;height:${(s / 2 - 1).toFixed(1)}px">–</i>`}</span><span>${r.y.map((v, j) => small(r, v, s, r.y.length, g, off, r.m && r.m[j])).join('')}</span></span>`;
    return h;
  }
  /** A card in half the height: where a wrong row and the real one stand below each other. */
  const small = (r, v, s, n, g, off, i) => { const h = s / 2 - 1, w = Math.min(s - 3, ((g.w + (g.nIn + g.nOut) * s + 30) / 2 - off - 4) / n - 1); return `<i style="width:${w.toFixed(1)}px;height:${h.toFixed(1)}px">${r.f === 'num' ? `<b class="carry-num" style="font-size:${Math.round(h * 0.86)}px">${v}</b>` : F.draw(figure(r.e.g || r.e.f, r.e.b, v, shape(r, i)), { w: w - 2, h: h - 3 }, { max: h, most: many(r, v, true) })}</i>`; };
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
      if (stop !== null && k > stop) return; const W = ways(r, row.x, row.S, row), bad = k === stop, made = W.find(l => is(l, row)) || W[0];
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
    ideas: [], script: {}, controls: () => null, reads: R, more: X,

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
      const A = group(D, a), B = group(D, it.answer), off = A.filter((x, i) => D.free ? i % 2 ? (a[i] - a[i - 1]) * (a[i + 1] - a[i]) <= 0 : a[i] !== D.q[i / 2] : !same(x, B[i])).length; return { end: 'none', say: A.length === 1 && B.length === 1 ? 'I know no rule that gives this number.' : A.length === B.length && !D.also ? `${off === A.length ? 'None' : cap(N.word(off))} of the ${N.word(A.length)} cards ${off === A.length ? 'fits' : off === 1 ? 'doesn’t fit' : 'don’t fit'}.` : 'I know no rule that gives this row.', steps: [], work: next };
    },
    tell(it) { return { say: it.data.why, steps: play(it, ruleOf(it.data), null).filter(s => !/^a/.test(s.t)).concat(finish(it, it.answer)), work: this.fill(it, it.answer) }; },
    refuted(it, a) { const q = reason(it, a); return q.end === 'breaks' ? { at: 'e' + q.q.stop } : null; },
    why: it => it.data.why,
    words(it, w) {
      const D = it.data, say = (r, l, y) => l.map((v, i) => r.f === 'num' ? v : F.say(figure(y && r.e.g || r.e.f, r.e.b, v, shape(r, y ? r.m && r.m[i] : i)))).join(', ');
      return rows(D).map((r, k) => `Row ${k + 1}: ${say(r, r.x)}; became: ${say(r, r.y, true)}.`).join(' ') + ` ${D.strip ? `There are numbers from ${D.strip[0]} to ${D.strip[1]}. ` : ''}The numbers: ${D.q.join(', ')}. Your row: ${w.a.length ? group(D, w.a).map(d => d.join('')).join(', ') : 'empty'}.`;
    },
    demo(it) { const D = it.data, g = layout(D, last), r = ruleOf(D); return g.L.map((row, k) => { const m = r.f(row.x, row.S); return m ? [{ at: 'e' + k, show: line(D, g, k, { fly: m }), ok: true, t: 'a' }, { at: 'e' + k, show: line(D, g, k, { made: m }), ok: true, t: 'b' + k }] : []; }).flat().sort((x, y) => (x.t > y.t) - (x.t < y.t)); },
    looks: it => [{ a: Array.from({ length: MOST(it.data) }, (_, i) => i % (it.data.strip ? it.data.strip[1] : 9) + 1), i: 0 }, { a: [8], i: 1 }],
    thumb(it, box) {
      const D = it.data, r = rows(D)[0], n = r.x.length + r.y.length, s = Math.min(24, 136 / n), y = 6, a = group(D, it.answer).map(d => d.join('')), c = Math.min(20, 150 / (D.q.length + a.length + 1)), x0 = (160 - (n * s + 14)) / 2, x1 = (160 - ((D.q.length + a.length) * c + 14)) / 2, at = (v, x, side, i) => `<g transform="translate(${x.toFixed(1)} ${y})">${F.marks(figure(side && r.e.g || r.e.f, r.e.b, v, shape(r, i)), { w: s, h: s }, { max: s, most: 4 })}</g>`, num = (v, x, mine) => `<text x="${(x + c / 2).toFixed(1)}" y="58" text-anchor="middle" font-size="${Math.min(16, c * (D.two ? 0.72 : 0.9)).toFixed(1)}" font-weight="700"${mine ? ' style="fill:var(--mark)"' : ''}>${v}</text>`, to = (x, h) => `<path d="M${x.toFixed(1)} ${h}h8m-3-3 3.500 3-3.500 3" fill="none" stroke="currentColor" stroke-width="1.300"/>`;
      return `<svg viewBox="0 0 160 72" width="${box.w}" height="${box.h}" aria-hidden="true">${r.x.map((v, i) => at(v, x0 + i * s, false, i)).join('')}${to(x0 + r.x.length * s + 2, y + s / 2)}${r.y.map((v, i) => at(v, x0 + r.x.length * s + 14 + i * s, true, r.m && r.m[i])).join('')}${D.q.map((v, i) => num(v, x1 + i * c)).join('')}${to(x1 + D.q.length * c + 2, 53)}${a.map((v, i) => num(v, x1 + D.q.length * c + 14 + i * c, true)).join('')}</svg>`;
    }
  });

  /* ---------- making a puzzle: what else would fit? ---------- */
  const LIGHT = Object.values(R).sort((a, b) => a.w - b.w);              // the lightest first
  /** Everything in a row that could decide between two doings. */
  const last1 = x => x[x.length - 1], GUARD = {
    ends: ASK.ends[1], fall: ASK.fall[1], twins: ASK.twins[1], front: ASK.front[1], even: ASK.even[1], alike: x => new Set(x).size < x.length, starts: x => x[0] === x[1], stops: x => last1(x) === x[x.length - 2], again: x => x.indexOf(x[0], 1) > 0, before: x => x.indexOf(last1(x)) < x.length - 1, three: x => x.some(v => count(x, v) > 2), kinds: x => new Set(x).size === 2, long: x => x.length > 3, longer: x => x.length > 4,
    ...Object.fromEntries(Object.entries({ climb: x => x[0] < last1(x), topend: x => top(x) === x.length - 1, lowfront: x => low(x) === 0, lowend: x => low(x) === x.length - 1, topfirst: x => x[0] === Math.max(...x), toplast: x => last1(x) === Math.max(...x), lowfirst: x => x[0] === Math.min(...x), lowlast: x => last1(x) === Math.min(...x), rises: x => x.every((v, i) => !i || v >= x[i - 1]), falls: x => x.every((v, i) => !i || v <= x[i - 1]), begins: x => x[0] < x[1], starts2: x => x[0] > x[1], last2: x => last1(x) > x[x.length - 2], ends2: x => last1(x) < x[x.length - 2], high: (x, S) => 2 * x[0] > S.lo + S.hi, midtop: x => x.length % 2 === 1 && top(x) === (x.length - 1) / 2, twotop: x => top(x) < 0, twolow: x => low(x) < 0 }).map(([k, f]) => [k, (x, S) => S.order ? f(x, S) : null]))
  }, DOES = LIGHT.filter(r => !r.mute && !/^(chief|rest|walk|halves.|half(up|down)|path)/.test(r.id));
  /** Another sign, or two other doings, that split the rows as well: what do they give for the numbers? A row that is silent about the sign may stand on either side. */
  function forked(D) {
    const L = rows(D), S = scale(D), res = [], can = DOES.map(r => L.map(l => fits(l, r))), done = {};
    for (const g in GUARD) {
      const side = L.map(l => GUARD[g](l.x, l.S)), open = side.map((v, k) => v === null ? k : -1).filter(k => k >= 0), here = !!GUARD[g](D.q, S);
      for (let c = 0; c < 1 << open.length; c++) {
        open.forEach((k, j) => { side[k] = !!(c >> j & 1); }); const agree = (m, mine) => { let some = false; for (let k = 0; k < side.length; k++) if (side[k] === mine) { if (m[k] === false) return false; if (m[k]) some = true; } return some; };
        if (side.every(v => v === here) || !can.some(m => agree(m, !here))) continue; DOES.forEach((r, k) => { if (!done[k] && agree(can[k], here)) { done[k] = true; res.push(...ways(r, D.q, S).map(vals)); } });
      }
    }
    return res;
  }
  /** It were only a matter of places: the same places stay in all rows, counted from the left or from the right, some of them twice; or all rows end alike, whatever they were. */
  function places(D) {
    const L = rows(D), n = L[0].y.length, res = []; if (D.two || L.some(l => l.y.length !== n)) return res; if (L.every(l => same(l.y, L[0].y)) && !L.some(l => l.m)) res.push(L[0].y); if (L.some(l => n > l.x.length)) return res;
    const pick = (len, k) => { const l = []; const go = (from, p) => { if (p.length === k) return l.push(p); for (let i = from; i < len; i++) go(i, p.concat(i)); }; go(0, []); return l; }, least = Math.min(D.q.length, ...L.map(l => l.x.length));
    for (const back of [false, true]) for (const p of pick(least, n)) { const take = x => { const l = p.map(i => back ? x.length - 1 - i : i); return (back ? l.reverse() : l).map(i => [x[i], i]); }; if (L.every(l => is(take(l.x), l))) res.push(vals(take(D.q))); } return res;
  }
  const PART = ['round', 'nofirst', 'nolast', 'left', 'right', 'notop', 'nolow', 'topfront', 'lowend', 'ends', 'once', 'plus', 'up', 'down', 'toplow'].map(id => R[id]);
  const SHORT = LIGHT.filter(r => !r.mute && (r.w <= 2.5 || /^(besttwo|worsttwo)$/.test(r.id)) && !/^(rest|half|walk)/.test(r.id));      // what one may do first, or afterwards
  /* 1: every card at most once, unchanged · 2: some come more than once · 3: cards change or are new. It tells at a glance that a doing can’t bring back what has left. */
  for (const r of new Set(SHORT.concat(PART))) { r.kind = 1; for (const x of [[1, 2, 3], [3, 1, 2, 2], [2, 4, 1, 3], [1, 1, 3], [2, 1], [4, 3, 3, 1, 2]]) for (const o of ways(r, x, SCALE.count)) r.kind = Math.max(r.kind, o.some(([v, i]) => i < 0 || v !== x[i]) ? 3 : new Set(o.map(t => t[1])).size < o.length ? 2 : 1); }
  const within = (y, u, once) => { const l = u.slice(); return y.every(v => { const k = l.indexOf(v); if (k < 0) return false; if (once) l.splice(k, 1); return true; }); };
  /** Two doings one after the other, as one reading. */
  const then = (a, b) => ({ id: a.id + '>' + b.id, w: a.w + b.w, ways: (x, S, l) => ways(a, x, S, l).filter(u => u.length).flatMap(u => ways(b, vals(u), S, l && l.n ? { n: l.n } : null).map(o => o.map(([v, j]) => [v, j < 0 ? -1 : u[j][1]]))) });
  /** Every pair out of list that makes all rows and is together no heavier than most; with want: only those that give this row. */
  function chains(D, most, want, list) {
    const L = rows(D).sort((a, b) => !!b.S.order - !!a.S.order || a.x.length - b.x.length), [l0] = L, calm = (list || SHORT).filter(r => fits(l0, r) !== null && (!r.need || l0.S[r.need])), seen = new Map(), res = [];
    /** What b makes of the row that a left behind, as text about the first row. */
    const after = (b, u, l) => { const x = u.x || (u.x = vals(u)), t = texts(u.page || (u.page = page(x, l.S, l.m)), b, x, l.S, l.m); return l.m ? t.map(k => k && k.split(',').map(j => u[j] ? u[j][1] : -1).join()) : t; };
    for (const a of calm) for (const u of ways(a, l0.x, l0.S, l0)) if (u.length) { const k = (l0.m ? u.map(t => t[1]) : vals(u)).join(), e = seen.get(k); if (e) e.by.push(a); else seen.set(k, { u, by: [a] }); }
    for (const { u, by } of seen.values()) { const left = vals(u), one = within(l0.y, left, true), any = one || within(l0.y, left); for (const b of calm) {        // by: everything that makes this out of the first row, the lightest first
      if (by[0].w + b.w > most && !list) break; if (b.kind === 1 ? !one : b.kind === 2 && !any) continue; if (!after(b, u, l0).includes(l0.t)) continue;
      for (const a of by) {
        if (a.w + b.w > most && !list) break;
        if (!L.slice(1).every(l => (a.need || b.need) && !l.S.order && [a, b].some(r => r.need === 'order') || (!a.need || l.S[a.need]) && (!b.need || l.S[b.need]) && ways(a, l.x, l.S, l).some(v => v.length && after(b, v, l).includes(l.t)))) continue;
        const c = then(a, b); c.all = gives(D, c).all; if (!want) res.push(c); else if (c.all.some(x => same(x, want))) return [c];
      }
    } }
    return res;
  }
  /** What one reads first in a row: only the places count, not what stands on the cards. P.plain(row): the readings of that kind that make it. (“The first leaves, then turned round” only where the first one gives the orders.) */
  const PLACES = LIGHT.filter(r => /^(nothing|round|left|right|ends|no(first|last|second|mid)|first|lastone|middle|(first|last|mid)twice|twice|keep2|tail2|swap(first|last)|rest(round|left|right))$/.test(r.id)); P.plain = l => PLACES.filter(r => (l.S.id === 'chief' || !/^rest/.test(r.id)) && fits(l, r));
  /** Would somebody who looks at this one row only be right? The share of right ones among the shortest readings that make it and say something about the numbers. */
  function alone(D, l, wrong) { let w = 99, n = 0, good = 0; for (const r of LIGHT) { if (r.w > w + 0.2) break; if (r.mute || !fits(l, r)) continue; const g = gives(D, r).all; if (!g.length) continue; w = Math.min(w, r.w); n++; if (!wrong(g[0])) good++; } return n ? good / n : 0; }
  /** What one sees at once: whether cards leave, come in, move or change. It stands in the question. */
  function question(D) {
    const L = rows(D), all = f => L.every(f), sort = x => x.slice().sort((a, b) => a - b), what = D.fork || D.two ? '' : L.some(l => l.e && l.e.g) ? 'One rule turned every row into dots.' : all(l => l.y.length === 1 && l.x.length > 1) ? 'One rule made one card of every row.' : all(l => l.y.length < l.x.length) ? 'One rule says who may stay.' : all(l => l.y.length > l.x.length) ? 'One rule brings more cards into every row.' : all(l => same(sort(l.x), sort(l.y))) ? 'One rule moves the cards in every row.' : all(l => l.x.length === l.y.length) ? 'One rule changes the cards in every row.' : '';
    return `${what || 'One rule made all these rows.'} Do ${what ? 'it' : 'the same'} to the numbers${D.strip ? `, from ${D.strip[0]} to ${D.strip[1]}` : ''}.`;
  }

  /** o: { rule: name, ex: [[look, row, look of the new row, shapes], …], nx: [row, …], q: row of numbers, strip, two, fork, also: names of readings whose answer is right as well, trap: name of the wrong door | [names, the first that leads astray is taken], level, plain: at most so many rows don’t look like a wrong rule about places, needs: no puzzle without a wrong door, ask, why, win, law, bases } */
  P.build = function (r, o) {
    if (!o.q || o.ex.some(e => !e) || (o.nx && o.nx.some(x => !x))) return null;      // no such row was found
    const rule = reading(o.rule), D = { ex: [], q: o.q, rule: o.rule }; for (const k of ['strip', 'two', 'fork', 'free', 'why', 'win']) if (o[k] !== undefined) D[k] = o[k];
    const shapes = r.shuffle([0, 1, 2, 3]), fills = r.shuffle([2, 0, 1]);
    for (const [k, [f, x, g, n]] of o.ex.entries()) {
      const got = rule.f(x, SCALE[f]), y = vals(got); if (!y || (same(x, y) && !o.still)) return null; const b = [shapes[k % 4], fills[k % 3], 2, 1]; if (f === 'fill') b[1] = 0; if (f === 'count') { b[2] = 1; if (b[1] === 1) b[1] = 2; } if (f === 'size' && b[1] === 1) b[1] = 0; if (o.bases && o.bases[k]) Object.assign(b, o.bases[k]);
      const e = { f, b, x, y }; if (g) e.g = g; if (n) { e.n = n; e.m = got.map(t => t[1]); } if (y.length > 8) return null; D.ex.push(e);
    }
    if (o.nx) { D.nx = []; for (const x of o.nx) { const y = vals(rule.f(x, scale(D))); if (!y || same(x, y)) return null; D.nx.push({ x, y }); } }
    const s = vals(rule.f(o.q, scale(D))); if (!s || !laid(D, s)) return null; const answer = digits(D, s); if (same(answer, digits(D, o.q)) && !o.still) return null;
    if (o.also) { D.also = o.also.map(id => digits(D, vals(R[id].f(o.q, scale(D))))); D.alsoBy = o.also; }
    const item = { ask: '', data: D, answer, trap: null }, said = {}, wrong = x => !right(item, x), get = q => said[q.id] || (said[q.id] = gives(D, q)); let L = rows(D);
    /* one rule behind it: nothing else that is short to say makes all rows and gives another row, or one that can’t be laid */
    if (LIGHT.some(q => { let good = 0; for (const l of L) { const f = fits(l, q); if (f === false) return false; if (f) good++; } return good > 0 && (get(q).over || get(q).all.some(wrong)); })) return null;
    if (places(D).map(x => digits(D, x)).concat(D.fork ? forked(D) : []).some(wrong)) return null;
    if (o.level > 3) {                                                   // the rows are needed together, and none has a place of its own
      const sure = L.filter(l => alone(D, l, wrong) >= 0.5).length; if (!D.fork && sure > (o.sure === undefined ? L.length > 2 ? 1 : 0 : o.sure)) return null; if (o.plain !== undefined && L.filter(l => !P.plain(l).some(q => gives(D, q).all.some(wrong))).length > o.plain) return null; D.ex = r.shuffle(D.ex); L = rows(D);
    }
    if (!D.two && chains(D, rule.w).concat(D.fork ? [] : chains(D, 99, null, PART)).some(c => c.all.some(wrong))) return null;      // also where one thing decides: two doings in turn may do it without any sign
    if (more(D).some(q => q.r.w <= rule.w && q.all.some(wrong))) return null;
    if (o.trap) {
      const door = [].concat(o.trap).map(id => follow(D, reading(id))).find(q => q.stop !== null && q.says && wrong(q.says) && !more(D).some(m => m.all.some(x => same(x, q.says))));
      if (door) { D.door = door.r.id; item.trap = { move: 'fits', answer: door.says }; } else if (o.needs) return null;
    }
    if (o.law) { if (!item.trap) return null; item.law = Object.assign({ without: item.trap.answer }, o.law); }
    item.ask = o.ask || question(D); return item;
  };
  Object.assign(P, { readings, reason, follow, ways, rows, fits, chains, signs: GUARD, figure, layout, right, digits, ASK, DO, cap, scales: SCALE, scale });
})();
