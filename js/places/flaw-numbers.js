/* One is wrong, with numbers. A row, a list or a small table of numbers follows a rule, except for one number. Tap it and type the right one. One judgement at the end.
   data: { form: 'row' (one after the other, a thread goes through it) | 'res' (the left gives the right) | 'table' | 'two' (two rows that belong together, one above the other),
           C: columns, t: the numbers in reading order, only: the cells that can be tapped (if not all), waves: [[cell …] …] the order in which the pattern is read, tags: what is written on each cell once the rule is known, right, why }
   answer: [cell, number]
   work:   { at: the tapped cell or null, v: the number there now or null, old: true while nothing was typed }; back: another one was changed before and has just gone back; done, told: the plate shows the rule

   FAMILIES: what somebody could take for the rule. Each one gives constraints: a few cells and whether they go together. `mends` tries every single number: a puzzle is only dealt if no family of about the weight of the true one is mended by another change. */
(function () {
  'use strict';
  const TR = globalThis.TR, NU = TR.worlds.numbers, ID = 'flaw-numbers', span = n => Array.from({ length: n }, (_, i) => i), cap = s => s[0].toUpperCase() + s.slice(1), WORD = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'], num = n => WORD[n] || String(n), dsum = n => Math.floor(n / 10) + n % 10, rev = n => n % 10 * 10 + Math.floor(n / 10), uniq = l => [...new Set(l)], MOST = 99;

  /* ---------- families ----------
     { id, w: how soon somebody thinks of it, params(t, d) → list, cons(p, t, d) → [[cells, test(t)] …], tell(p) }: a constraint looks at a few cells; the rule holds if all of them do */
  const chain = (n, k, f) => span(n - k).map(i => { const c = span(k + 1).map(j => i + j); return [c, t => f(...c.map(j => t[j]), i + k)]; });
  const ROW = [
    { id: 'step', w: 1, params: t => uniq(t.slice(1).map((x, i) => x - t[i])), cons: (p, t) => chain(t.length, 1, (a, b) => b - a === p), tell: p => p ? `always ${Math.abs(p)} ${p > 0 ? 'more' : 'less'}` : 'always the same number' },
    { id: 'times', w: 1.5, params: () => [2, 3], cons: (p, t) => chain(t.length, 1, (a, b) => b === p * a), tell: p => p === 2 ? 'always double' : 'always three times as much' },
    { id: 'half', w: 2, params: () => [2], cons: (p, t) => chain(t.length, 1, (a, b) => 2 * b === a), tell: () => 'always half' },
    { id: 'third', w: 2.2, params: () => [3], cons: (p, t) => chain(t.length, 1, (a, b) => 3 * b === a), tell: () => 'three of each make the one before' },
    { id: 'grow', w: 2.5, params: t => uniq(span(t.length - 2).map(i => t[i + 2] - 2 * t[i + 1] + t[i])).filter(p => p && Math.abs(p) < 30), cons: (p, t) => chain(t.length, 2, (a, b, c) => c - 2 * b + a === p), tell: (p, t) => { const up = t.slice(1).every((x, i) => x >= t[i]), down = t.slice(1).every((x, i) => x <= t[i]); return `each step ${num(Math.abs(p))} ${up || down ? (p > 0) === up ? 'longer' : 'shorter' : p > 0 ? 'more' : 'less'} than the last`; } },
    { id: 'turns', w: 2.5, params: () => [2, 3], cons: (p, t) => span(t.length - p - 1).map(i => [[i, i + 1, i + p, i + p + 1], x => x[i + 1] - x[i] === x[i + p + 1] - x[i + p]]), tell: p => `${num(p)} steps take turns` },
    { id: 'again', w: 2, params: () => [2, 3, 4], cons: (p, t) => span(Math.max(0, t.length - p)).map(i => [[i, i + p], x => x[i] === x[i + p]]), tell: p => `the same ${num(p)} again and again` },
    { id: 'woven', w: 3, params: t => { const a = uniq(span(t.length - 2).filter(i => i % 2 === 0).map(i => t[i + 2] - t[i])), b = uniq(span(t.length - 2).filter(i => i % 2).map(i => t[i + 2] - t[i])); return a.flatMap(x => b.map(y => [x, y])); }, cons: (p, t) => chain(t.length, 2, (a, b, c, i) => c - a === p[i % 2]), tell: () => 'two rows take turns' },
    { id: 'fib', w: 3, params: () => [0, 1, -1], cons: (p, t) => chain(t.length, 2, (a, b, c) => c === a + b + p), tell: p => p ? `the last two together and one ${p > 0 ? 'more' : 'less'}` : 'the last two together' },
    { id: 'fibdown', w: 3.4, params: () => [1], cons: (p, t) => chain(t.length, 2, (a, b, c) => a === b + c), tell: () => 'the next two together make each one' },
    { id: 'three', w: 3.5, params: () => [1], cons: (p, t) => chain(t.length, 3, (a, b, c, e) => e === a + b + c), tell: () => 'the last three together' },
    { id: 'dsteps', w: 3, params: () => [2], cons: (p, t) => chain(t.length, 2, (a, b, c) => c - b === 2 * (b - a) && b !== a), tell: () => 'the steps double' },
    { id: 'line', w: 3.5, params: () => [[2, 1], [2, -1], [2, 2], [2, -2], [2, 3], [2, -3], [3, 1], [3, -1]], cons: (p, t) => chain(t.length, 1, (a, b) => b === p[0] * a + p[1]), tell: p => `${p[0] === 2 ? 'double' : 'three times as much'} and ${num(Math.abs(p[1]))} ${p[1] > 0 ? 'more' : 'less'}` },
    { id: 'all', w: 3.5, params: () => [1], cons: (p, t) => span(t.length - 2).map(i => [span(i + 3), x => x[i + 2] === TR.sum(x.slice(0, i + 2))]), tell: () => 'all before it together' },
    { id: 'clock', w: 3, params: t => span(11).map(i => i + 1), cons: (p, t) => chain(t.length, 1, (a, b) => a > 0 && a < 13 && b === (a + p - 1) % 12 + 1), tell: p => `${num(p)} ${p > 1 ? 'hours' : 'hour'} on, on a clock` },
    { id: 'clockgrow', w: 4, params: () => [1], cons: (p, t) => chain(t.length, 2, (a, b, c) => [a, b, c].every(x => x > 0 && x < 13) && (c - 2 * b + a + 36) % 12 === 1), tell: () => 'each time one hour more, on a clock' },
    { id: 'wheels', w: 3.5, params: t => { const a = uniq(t.slice(1).map((x, i) => (Math.floor(x / 10) - Math.floor(t[i] / 10) + 10) % 10)), b = uniq(t.slice(1).map((x, i) => (x % 10 - t[i] % 10 + 10) % 10)); return a.flatMap(x => b.map(y => [x, y])); }, cons: (p, t) => chain(t.length, 1, (a, b) => Math.floor(b / 10) === (Math.floor(a / 10) + p[0]) % 10 && b % 10 === (a % 10 + p[1]) % 10), tell: () => 'tens and ones go on by themselves' },
    { id: 'digits', w: 4, params: () => [1], cons: (p, t) => chain(t.length, 1, (a, b) => b === a + dsum(a)), tell: () => 'each number and its own digits' },
    { id: 'digitsdown', w: 4.2, params: () => [1], cons: (p, t) => chain(t.length, 1, (a, b) => a === b + dsum(b)), tell: () => 'each one is the next and its own digits' },
    { id: 'lastdigit', w: 4, params: () => [1], cons: (p, t) => chain(t.length, 1, (a, b) => b === a + a % 10), tell: () => 'each number and its last digit' }
  ];
  /** The left x gives the right y. Rows of a list: cells 2r and 2r + 1. */
  const res = (id, w, params, f, tell) => ({ id, w, params, cons: (p, t) => span(t.length / 2).map(r => [[2 * r, 2 * r + 1], x => f(x[2 * r], x[2 * r + 1], p)]), tell }), right = t => t.filter((_, i) => i % 2), pairOf = t => span(t.length / 2).map(r => [t[2 * r], t[2 * r + 1]]);
  const lines = t => { const l = pairOf(t), o = new Map(); for (let i = 0; i < l.length; i++) for (let j = 0; j < i; j++) { const [a, b] = l[i], [c, e] = l[j]; if (a === c || (b - e) % (a - c)) continue; const q = (b - e) / (a - c), m = b - q * a; if (Math.abs(q) < 10) o.set(q + ':' + m, [q, m]); } return [...o.values()]; };
  const RES = [
    res('plus', 1, t => uniq(pairOf(t).map(([a, b]) => b - a)), (a, b, p) => b - a === p, p => p ? `always ${Math.abs(p)} ${p > 0 ? 'more' : 'less'}` : 'always the same'),
    res('mult', 1.5, () => [2, 3, 4, 5, 6, 7, 8, 9], (a, b, p) => b === p * a, p => p === 2 ? 'always double' : `always ${num(p)} times as many`),
    res('sum', 2, t => uniq(pairOf(t).map(([a, b]) => a + b)), (a, b, p) => a + b === p, p => `left and right together make ${p}`),
    res('back', 2.5, () => [1], (a, b) => b === rev(a), () => 'the digits change places'),
    res('ending', 2.5, () => [1], (a, b) => a % 10 === b % 10, () => 'left and right end alike'),
    res('digitsum', 3, () => [1], (a, b) => b === dsum(a), () => 'the digits of the left one together'),
    res('digitgap', 3, () => [1], (a, b) => a > 9 && b === Math.abs(Math.floor(a / 10) - a % 10), () => 'how far the two digits are apart'),
    res('digitprod', 3.2, () => [1], (a, b) => a > 9 && b === Math.floor(a / 10) * (a % 10), () => 'the two digits times each other'),
    res('mirror', 3.4, () => [1], (a, b) => a > 9 && b === a + rev(a), () => 'the left one and its mirror image together'),
    res('selfsum', 3.5, () => [1], (a, b) => b === a + dsum(a), () => 'the left one and its own digits'),
    res('linear', 3, t => lines(t).filter(([q, m]) => m && q && q !== 1 && q !== -1), (a, b, p) => b === p[0] * a + p[1], p => p[0] > 0 ? `${p[0] === 2 ? 'double' : num(p[0]) + ' times as many'} and ${num(Math.abs(p[1]))} ${p[1] > 0 ? 'more' : 'less'}` : 'it goes down evenly'),
    { id: 'down', w: 2.5, params: t => uniq(right(t).slice(1).map((x, i) => x - right(t)[i])), cons: (p, t) => span(t.length / 2 - 1).map(r => [[2 * r + 1, 2 * r + 3], x => x[2 * r + 3] - x[2 * r + 1] === p]), tell: p => p ? `down the right side always ${Math.abs(p)} ${p > 0 ? 'more' : 'less'}` : 'always the same on the right' },
    { id: 'twofold', w: 2.8, params: t => [1], cons: (p, t) => { const l = pairOf(t), o = []; l.forEach(([a], i) => l.forEach(([b], j) => { if (b === 2 * a && a) o.push([[2 * i + 1, 2 * j + 1], x => x[2 * j + 1] === 2 * x[2 * i + 1]]); })); return o.length > 1 ? o : [[[1], () => false], [[3], () => false]]; }, tell: () => 'twice as many, twice as much' }
  ];
  const grid = (t, C) => ({ R: t.length / C, C, at: (r, c) => r * C + c });
  const TABLE = [
    { id: 'lift', w: 3, params: () => [1], cons: (p, t, d) => { const { R, C, at } = grid(t, d.C), o = []; for (let r = 0; r + 1 < R; r++) for (let c = 0; c + 1 < C; c++) { const l = [at(r, c), at(r, c + 1), at(r + 1, c), at(r + 1, c + 1)]; o.push([l, x => x[l[1]] - x[l[0]] === x[l[3]] - x[l[2]]]); } return o; }, tell: () => 'from row to row all go up by the same' },
    { id: 'along', w: 2, params: (t, d) => { const { R, C, at } = grid(t, d.C); return uniq(span(R).flatMap(r => span(C - 1).map(c => t[at(r, c + 1)] - t[at(r, c)]))); }, cons: (p, t, d) => { const { R, C, at } = grid(t, d.C); return span(R).flatMap(r => span(C - 1).map(c => [[at(r, c), at(r, c + 1)], x => x[at(r, c + 1)] - x[at(r, c)] === p])); }, tell: p => `always ${Math.abs(p)} ${p > 0 ? 'more' : 'less'} along the row` },
    { id: 'rowsum', w: 2.5, params: () => [1], cons: (p, t, d) => { const { R, C, at } = grid(t, d.C); return span(R).map(r => { const l = span(C).map(c => at(r, c)); return [l, x => x[l[C - 1]] === TR.sum(l.slice(0, -1).map(i => x[i]))]; }); }, tell: () => 'the last one in a row is the others together' },
    { id: 'firsttwo', w: 3, params: () => [1], cons: (p, t, d) => { const { R, C, at } = grid(t, d.C); return C < 4 ? [] : span(R).map(r => [[at(r, 0), at(r, 1), at(r, 2)], x => x[at(r, 2)] === x[at(r, 0)] + x[at(r, 1)]]); }, tell: () => 'the first two make the third' },
    { id: 'colsum', w: 2.5, params: () => [1], cons: (p, t, d) => { const { R, C, at } = grid(t, d.C); return span(C).map(c => { const l = span(R).map(r => at(r, c)); return [l, x => x[l[R - 1]] === TR.sum(l.slice(0, -1).map(i => x[i]))]; }); }, tell: () => 'the lowest one is the others above it together' },
    { id: 'bill', w: 3, params: () => [1], cons: (p, t, d) => TABLE.filter(f => f.id === 'rowsum' || f.id === 'colsum').flatMap(f => f.cons(p, t, d)), tell: () => 'sums at the side and below' },
    { id: 'colratio', w: 3.5, params: (t, d) => span(d.C - 1).flatMap(c => [2, 3, 4, 5].map(q => [c, q])), cons: (p, t, d) => { const { R, at } = grid(t, d.C); return span(R).map(r => [[at(r, p[0]), at(r, p[0] + 1)], x => x[at(r, p[0] + 1)] === p[1] * x[at(r, p[0])]]); }, tell: p => `always ${p[1] === 2 ? 'double' : num(p[1]) + ' times'} the one before it` },
    { id: 'same', w: 2, params: () => [1], cons: (p, t, d) => { const { R, C, at } = grid(t, d.C); return span(R - 1).map(r => [span(C).flatMap(c => [at(r, c), at(r + 1, c)]), x => TR.sum(span(C).map(c => x[at(r, c)])) === TR.sum(span(C).map(c => x[at(r + 1, c)]))]); }, tell: () => 'every row makes the same together' },
    { id: 'colsame', w: 2.5, params: () => [1], cons: (p, t, d) => { const { R, C, at } = grid(t, d.C); return span(C - 1).map(c => [span(R).flatMap(r => [at(r, c), at(r, c + 1)]), x => TR.sum(span(R).map(r => x[at(r, c)])) === TR.sum(span(R).map(r => x[at(r, c + 1)]))]); }, tell: () => 'every column makes the same together' },
    { id: 'evenrow', w: 2.5, params: () => [1], cons: (p, t, d) => { const { R, C, at } = grid(t, d.C); return span(R).flatMap(r => span(C - 2).map(c => [[at(r, c), at(r, c + 1), at(r, c + 2)], x => x[at(r, c)] + x[at(r, c + 2)] === 2 * x[at(r, c + 1)]])); }, tell: () => 'along each row it goes up evenly' },
    { id: 'midcol', w: 3, params: (t, d) => span(d.C - 2), cons: (p, t, d) => { const { R, at } = grid(t, d.C); return span(R).map(r => [[at(r, p), at(r, p + 1), at(r, p + 2)], x => x[at(r, p)] + x[at(r, p + 2)] === 2 * x[at(r, p + 1)]]); }, tell: () => 'the middle one is halfway between its neighbours' },
    { id: 'evencol', w: 2.5, params: () => [1], cons: (p, t, d) => { const { R, C, at } = grid(t, d.C); return span(C).flatMap(c => span(R - 2).map(r => [[at(r, c), at(r + 1, c), at(r + 2, c)], x => x[at(r, c)] + x[at(r + 2, c)] === 2 * x[at(r + 1, c)]])); }, tell: () => 'down each column it goes evenly' }
  ];
  /** Two rows: a above, b below, column by column. */
  const col = (t, f) => { const n = t.length / 2; return span(n).map(c => [[...span(c + 1), n + c, ...(c ? [n + c - 1] : [])], x => f(c, x.slice(0, n), x.slice(n))]); };
  const TWO = [
    { id: 'sofar', w: 3, params: () => [1], cons: (p, t) => { const n = t.length / 2; return span(n).map(c => [c ? [c, n + c - 1, n + c] : [0, n], x => x[n + c] === (c ? x[n + c - 1] : 0) + x[c]]); }, tell: () => 'below stands the sum so far' },
    { id: 'tocome', w: 3.4, params: () => [1], cons: (p, t) => { const n = t.length / 2; return span(n).map(c => [c + 1 < n ? [c, n + c + 1, n + c] : [c, n + c], x => x[n + c] === (c + 1 < n ? x[n + c + 1] : 0) + x[c]]); }, tell: () => 'below stands the sum from here to the end' },
    { id: 'rank', w: 4, params: () => [1], cons: (p, t) => col(t, (c, a, b) => b[c] === a.slice(0, c).filter(x => x < a[c]).length), tell: () => 'below stands how many before it are smaller' },
    { id: 'rankup', w: 4, params: () => [1], cons: (p, t) => col(t, (c, a, b) => b[c] === a.slice(0, c).filter(x => x > a[c]).length), tell: () => 'below stands how many before it are bigger' },
    { id: 'rankafter', w: 4.2, params: () => [1], cons: (p, t) => { const n = t.length / 2; return span(n).map(c => [[...span(n).slice(c), n + c], x => x[n + c] === x.slice(c + 1, n).filter(y => y < x[c]).length]); }, tell: () => 'below stands how many after it are smaller' },
    { id: 'seen', w: 3.8, params: () => [1], cons: (p, t) => col(t, (c, a, b) => b[c] === a.slice(0, c + 1).filter(x => x === a[c]).length), tell: () => 'below stands how often it was there so far' },
    { id: 'ago', w: 4, params: () => [1], cons: (p, t) => col(t, (c, a, b) => b[c] === (a.slice(0, c).includes(a[c]) ? c - a.slice(0, c).lastIndexOf(a[c]) : 0)), tell: () => 'below stands how many steps ago it was there' },
    { id: 'until', w: 4.2, params: () => [1], cons: (p, t) => { const n = t.length / 2; return span(n).map(c => [[...span(n).slice(c), n + c], x => { const j = span(n).find(i => i > c && x[i] === x[c]); return x[n + c] === (j === undefined ? 0 : j - c); }]); }, tell: () => 'below stands in how many steps it comes again' },
    { id: 'left', w: 3.2, params: t => { const n = t.length / 2; return uniq(span(n).map(c => t[n + c] + TR.sum(t.slice(0, c + 1)))); }, cons: (p, t) => { const n = t.length / 2; return span(n).map(c => [c ? [c, n + c - 1, n + c] : [0, n], x => x[n + c] === (c ? x[n + c - 1] : p) - x[c]]); }, tell: () => 'below stands what is left' },
    { id: 'best', w: 3, params: () => [1], cons: (p, t) => col(t, (c, a, b) => b[c] === Math.max(...a.slice(0, c + 1))), tell: () => 'below stands the biggest so far' },
    { id: 'plus', w: 1, params: t => { const n = t.length / 2; return uniq(span(n).map(c => t[n + c] - t[c])); }, cons: (p, t) => { const n = t.length / 2; return span(n).map(c => [[c, n + c], x => x[n + c] - x[c] === p]); }, tell: p => `below always ${Math.abs(p)} ${p > 0 ? 'more' : 'less'}` },
    { id: 'make', w: 2, params: t => { const n = t.length / 2; return uniq(span(n).map(c => t[n + c] + t[c])); }, cons: (p, t) => { const n = t.length / 2; return span(n).map(c => [[c, n + c], x => x[n + c] + x[c] === p]); }, tell: p => `above and below together make ${p}` },
    { id: 'low', w: 1.5, params: t => { const n = t.length / 2, b = t.slice(n); return uniq(b.slice(1).map((x, i) => x - b[i])); }, cons: (p, t) => { const n = t.length / 2; return span(n - 1).map(c => [[n + c, n + c + 1], x => x[n + c + 1] - x[n + c] === p]); }, tell: p => p ? `below always ${Math.abs(p)} ${p > 0 ? 'more' : 'less'} each time` : 'below always the same' },
    { id: 'apart', w: 3, params: () => [1], cons: (p, t) => { const n = t.length / 2; return span(n - 1).map(c => [[c, c + 1, n + c + 1], x => x[n + c + 1] === Math.abs(x[c + 1] - x[c])]); }, tell: () => 'below stands the step above' }
  ];
  const FAMILIES = { row: ROW, res: RES, table: TABLE, two: TWO }, can = (d, i) => !d.only || d.only.includes(i);
  /** Every reading of these numbers: { key, id, w, p, cons, bad: the constraints that don't hold }. */
  function readings(d, t, upto) { const out = []; for (const f of FAMILIES[d.form]) { if (upto !== undefined && f.w > upto) continue; for (const p of f.params(t, d)) { const cons = f.cons(p, t, d); if (!cons.length) continue; out.push({ key: f.id + ':' + JSON.stringify(p), id: f.id, w: f.w, p, cons, bad: cons.filter(([, ok]) => !ok(t)), tell: f.tell(p, t) }); } } return out; }
  /** Every single change that makes this reading true everywhere: [[cell, number] …]. */
  function mends(d, t, r) { if (!r.bad.length) return []; const cells = r.bad.reduce((l, [c]) => l.filter(i => c.includes(i)), span(t.length)).filter(i => can(d, i)), o = []; for (const i of cells) { const x = t.slice(), near = r.cons.filter(([c]) => c.includes(i)); for (let v = 0; v <= MOST; v++) { if (v === t[i]) continue; x[i] = v; if (near.every(([, ok]) => ok(x))) o.push([i, v]); } } return o; }
  /** Plain looks that all numbers but one have: whoever sees that taps the odd one out. */
  const LOOKS = [x => x % 2 === 0, x => x % 2 === 1, x => x % 3 === 0, x => x % 5 === 0, x => x > 9, x => x < 10, x => x % 10 === 0];
  /** A reading that sees only half of the true one: the sums at the side without those below. It leaves several ways out, and the other half says which is right. */
  const HALF = { bill: ['rowsum', 'colsum'] };
  /** Is it fair? One change, and only one, puts the true reading right; nothing about as light as it is mended by another one, nothing holds as it stands, and no other number is the only one with or without a plain look. */
  function fair(d, k, v, truth) {
    const row = d.form === 'row', l = readings(d, d.t), own = l.filter(r => r.id === truth); if (!own.length) return 'no truth'; const w = own[0].w; let hit = false;
    for (const r of l) { if (!r.bad.length) { if (r.cons.length > 2 || r.id === truth || r.w < w + 1) return 'holds ' + r.id; continue; } if (!row && r.w > w + 1.2 || (HALF[truth] || []).includes(r.id)) continue; const m = mends(d, d.t, r); for (const [i, x] of m) { if (i === k && x === v) { if (r.id === truth) hit = true; else if (row && w >= 3 && r.w <= 2.5) return 'cheap ' + r.id; } else if (r.id === truth || r.cons.length > (d.form === 'table' || r.id === 'turns' ? 1 : 2)) return 'other ' + r.id; } }
    if (!hit) return 'not mended'; const cells = d.only || span(d.t.length); if (cells.length > 5 && d.form === 'row') for (const f of LOOKS) { const y = cells.filter(i => f(d.t[i])), n = cells.filter(i => !f(d.t[i])); if (y.length === 1 && y[0] !== k || n.length === 1 && n[0] !== k) return 'odd one'; }
    return row ? odder(d, k, v) : d.form === 'two' && d.only ? counted(d, k, v) : '';
  }
  /** Rarer ways to read a row, as a yes or no about the whole of it. Nobody has to find them; but a row is not dealt if one of them holds as it stands, or is mended by another change. */
  const df = t => { const o = []; for (let i = 1; i < t.length; i++) o.push(t[i] - t[i - 1]); return o; }, mod = (a, m) => (a % m + m) % m, one = l => { for (let i = 1; i < l.length; i++) if (l[i] !== l[0]) return false; return true; }, back = (l, n) => { for (let i = n; i < l.length; i++) if (l[i] !== l[i - n]) return false; return true; }, ratio = (l, q) => { if (!l[0]) return false; for (let i = 1; i < l.length; i++) if (l[i] !== q * l[i - 1]) return false; return true; }, next = (t, f) => { for (let i = 1; i < t.length; i++) if (t[i] !== f(t[i - 1])) return false; return true; }, pal = l => { for (let i = 0; i < l.length >> 1; i++) if (l[i] !== l[l.length - 1 - i]) return false; return true; }, prime = n => { if (n < 2) return false; for (let i = 2; i * i <= n; i++) if (n % i === 0) return false; return true; }, hours = t => t.every(x => x > 0 && x < 13);
  const ODD = {
    'steps times something': t => { const s = df(t); return [3, -1, -2, 0.5].some(q => ratio(s, q)); }, 'four steps take turns': t => t.length > 7 && back(df(t), 4), 'every step twice': t => { const s = df(t); return s.length > 5 && s[0] !== s[2] && s.every((x, i) => x === s[i - i % 2]) && one(df(s.filter((x, i) => i % 2 === 0))); }, 'steps woven': t => { const s = df(t); return s.length > 5 && one(df(s.filter((x, i) => i % 2 === 0))) && one(df(s.filter((x, i) => i % 2))); },
    'woven, one of them by times': t => t.length > 6 && [0, 1].every(o => { const l = t.filter((x, i) => i % 2 === o); return one(df(l)) || [2, 3, 0.5].some(q => ratio(l, q)); }), 'three layers of steps': t => { if (t.length < 7) return false; const s = df(df(df(t))); return s[0] !== 0 && one(s); }, 'growth takes turns': t => t.length > 6 && back(df(df(t)), 2), 'growth by times': t => t.length > 6 && [2, 0.5].some(q => ratio(df(df(t)), q)), 'halfway back': t => next(t, x => (x + t[1] * 2 - t[0]) / 2) && t[0] !== t[1],
    'a clock with steps in turn': t => hours(t) && back(df(t).map(x => mod(x, 12)), 2), 'a clock with growing steps': t => hours(t) && one(df(df(t)).map(x => mod(x, 12))), 'another round': t => { const m = Math.max(...t), s = df(t); if (t.some(x => x < 1)) return false; for (let q = m; q < m + 4; q++) if (q !== 12 && one(s.map(x => mod(x, q)))) return true; return false; }, 'past a hundred': t => one(df(t).map(x => mod(x, 100))), 'wheels with growing steps': t => one(df(t.map(x => Math.floor(x / 10))).map(x => mod(x, 10))) && one(df(df(t)).map(x => mod(x, 10))),
    'less its own digits': t => next(t, x => x - dsum(x)), 'and its first digit': t => next(t, x => x + Math.floor(x / 10)), 'less its last digit': t => next(t, x => x - x % 10), 'the same from both ends': t => pal(t), 'steps the same from both ends': t => { const s = df(t); return s.length > 5 && !one(s) && pal(s); }, 'this one and the one three back': t => { for (let i = 3; i < t.length; i++) if (t[i] !== t[i - 1] + t[i - 3]) return false; return true; }, squares: t => t.every(x => Number.isInteger(Math.sqrt(x))), primes: t => t.every((x, i) => prime(x) && (!i || x > t[i - 1] && !span(x - t[i - 1] - 1).some(j => prime(t[i - 1] + 1 + j))))
  };
  /** What a lower row could count besides, worked out from the upper one. A board is not dealt if one of these holds as it stands or is mended by another change. */
  const COUNTS = (() => { const n = (a, i, f) => { let c = 0; for (let j = 0; j < a.length; j++) if (j !== i && f(a[j], j)) c++; return c; }, was = (a, i) => i ? a.lastIndexOf(a[i], i - 1) : -1, next = (a, i) => a.indexOf(a[i], i + 1); return {
    'how often before': (a, i) => n(a, i, (x, j) => j < i && x === a[i]), 'how often so far': (a, i) => n(a, i, (x, j) => j < i && x === a[i]) + 1, 'how often still': (a, i) => n(a, i, (x, j) => j > i && x === a[i]), 'how often still, with this one': (a, i) => n(a, i, (x, j) => j > i && x === a[i]) + 1, 'how often in all': (a, i) => n(a, i, x => x === a[i]) + 1, 'how many more in all': (a, i) => n(a, i, x => x === a[i]),
    'steps since the last': (a, i) => was(a, i) < 0 ? 0 : i - was(a, i), 'steps since the first': (a, i) => i - a.indexOf(a[i]), 'place of the last': (a, i) => was(a, i) + 1, 'place of the first': (a, i) => a.indexOf(a[i]) + 1, 'steps to the next': (a, i) => next(a, i) < 0 ? 0 : next(a, i) - i, 'steps to the last one': (a, i) => a.lastIndexOf(a[i]) - i, 'place of the next': (a, i) => next(a, i) + 1, 'how many in between': (a, i) => was(a, i) < 0 ? 0 : i - was(a, i) - 1,
    'kinds so far': (a, i) => new Set(a.slice(0, i + 1)).size, 'kinds before': (a, i) => new Set(a.slice(0, i)).size, 'kinds still': (a, i) => new Set(a.slice(i + 1)).size, 'smaller before': (a, i) => n(a, i, (x, j) => j < i && x < a[i]), 'bigger before': (a, i) => n(a, i, (x, j) => j < i && x > a[i]), 'smaller after': (a, i) => n(a, i, (x, j) => j > i && x < a[i]), 'bigger after': (a, i) => n(a, i, (x, j) => j > i && x > a[i]), 'smaller in all': (a, i) => n(a, i, x => x < a[i]), 'bigger in all': (a, i) => n(a, i, x => x > a[i]), 'which from below': (a, i) => n(a, i, x => x < a[i]) + 1, 'which from above': (a, i) => n(a, i, x => x > a[i]) + 1
  }; })();
  function counted(d, k, v) { const m = d.t.length / 2, a = d.t.slice(0, m), b = d.t.slice(m), g = b.slice(); g[k - m] = v; if (g.every((x, i) => !i || x >= g[i - 1]) || g.every((x, i) => !i || x <= g[i - 1])) return 'climbs'; for (const id in COUNTS) { const w = a.map((_, i) => COUNTS[id](a, i)); if (TR.same(w, g)) continue; if (w.filter((x, i) => x !== b[i]).length < 2) return 'other count: ' + id; } return ''; }
  function odder(d, k, v) { const x = d.t.slice(), l = Object.keys(ODD); if (l.some(n => ODD[n](x))) return 'holds, odd'; for (let i = 0; i < x.length; i++) { for (let q = 0; q <= MOST; q++) { x[i] = q; if (q !== d.t[i] && !(i === k && q === v)) for (const n of l) if (ODD[n](x)) return 'other, odd: ' + n; } x[i] = d.t[i]; } return ''; }

  /* ---------- why this answer? ----------
     right · heavier { r }: after the change this reading holds everywhere · breaks { r, seen, stop }: a plain rule stands behind the change, and a number says no · breaks { how: 'place' }: the right one, not right yet · breaks { how: 'was' }: it was right before
     own: the rule behind the change is the board's own. It is never called wrong then: what is wrong is that a second number wouldn't fit. */
  /** Is this rule, taken by its numbers, true of the board once it is mended? Words are not enough: the same rule can be said in two ways, and one sentence can stand for several rules. Where the words name no number (“it goes down evenly”, “two rows take turns”), any rule they fit counts; and an even step counts on a clock that goes on by the same. */
  function trueOf(it) {
    const d = it.data, t = d.t.slice(); t[it.answer[0]] = it.answer[1]; const l = readings(d, t).filter(r => !r.bad.length), said = new Set(l.map(r => r.tell)), falls = d.form === 'res' && RES.length && lines(t).some(([q, m]) => q < 0 && pairOf(t).every(([x, y]) => y === q * x + m)), hour = l.find(r => r.id === 'clock'), later = l.some(r => r.id === 'clockgrow');
    return r => r.cons.every(([, ok]) => ok(t)) || said.has(r.tell) || falls && r.id === 'linear' && r.p[0] < 0 || !!hour && r.id === 'step' && (r.p - hour.p) % 12 === 0 || !!hour && r.id === 'grow' && r.p % 12 === 0 || later && r.id === 'grow' && ((r.p % 12) + 12) % 12 === 1;
  }
  function reason(it, a) {
    const d = it.data, [k, v] = it.answer, [at, x] = a; if (at === k && x === v) return { end: 'right' }; const t1 = d.t.slice(); t1[at] = x;
    const now = readings(d, t1), fit = now.filter(r => !r.bad.length && r.cons.length > 2 && r.cons.some(([c]) => c.includes(at))).sort((p, q) => p.w - q.w)[0]; if (fit && d.half && d.half.includes(fit.id)) { const c = d.C, rows = fit.id === 'rowsum', stop = rows ? (d.t.length / c - 1) * c + at % c : Math.floor(at / c) * c + c - 1; return { end: 'breaks', how: rows ? 'rows' : 'columns', stop, seen: [] }; }
    if (fit) return { end: 'heavier', r: fit };
    if (at === k) return { end: 'breaks', how: 'place', stop: k }; const own = trueOf(it), good = d.t.slice(); good[k] = v;
    const l = now.filter(r => { const mine = r.cons.filter(([c]) => c.includes(at)), n = r.cons.length - r.bad.length; return r.w < 4.5 && mine.some(([, ok]) => ok(t1) && !ok(d.t)) && n > 1 && (n >= r.bad.length || own(r)) && r.id !== 'woven'; }).sort((p, q) => p.bad.length - q.bad.length + (p.w - q.w) * 0.5);
    for (const r of l) {
      const w = walk(r, t1, at); if (!w) continue; if (!own(r)) return Object.assign({ end: 'breaks', r, own: false }, w);
      /* the board's own rule: show a number that was fine and would be wrong now, never the one that is wrong anyway */ const c = r.cons.filter(([c, ok]) => c.includes(at) && !ok(t1)).map(([c]) => c.filter(i => i !== at && i !== k)).find(c => c.length); if (c) return { end: 'breaks', r, own: true, seen: w.seen.filter(i => i !== c[c.length - 1]), stop: c[c.length - 1] };
    }
    /* does the board's own rule break here at all? Where its start isn't shown (what is left of a sum), any number may stand there */ const idle = d.form === 'two' && at === 0 && readings(d, good).some(r => r.id === 'left' && !r.bad.length);
    return { end: 'breaks', how: idle ? 'idle' : 'was', stop: at };
  }
  /** The reading goes from the changed number onwards, then backwards, and stops at the first number that doesn't go with the others. */
  function walk(r, t, at) {
    const seen = [], far = c => Math.min(...c.map(i => i >= at ? i - at : 100 + at - i)), good = c => c[0].includes(at) ? c[1](t) ? 0 : 1 : 2, l = r.cons.slice().sort((a, b) => good(a) - good(b) || far(a[0]) - far(b[0]));
    for (const [c, ok] of l) { if (ok(t)) { for (const i of c) if (!seen.includes(i)) seen.push(i); continue; } const rest = c.filter(i => i !== at), fresh = rest.filter(i => !seen.includes(i)), stop = fresh.length ? fresh[fresh.length - 1] : rest[rest.length - 1]; return { seen: seen.filter(i => i !== stop), stop }; }
    return null;
  }

  /* ---------- drawing ---------- */
  let last = { w: 336, h: 340 }; const f1 = x => String(Math.round(x * 10) / 10), TOP = 9, svg = (w, h, m) => `<svg class="${ID}-under" width="${f1(w)}" height="${f1(h)}" viewBox="0 0 ${f1(w)} ${f1(h)}" aria-hidden="true">${m}</svg>`, icon = (n, p) => `<i class="${ID}-${n}"><svg viewBox="0 0 24 24"><path d="${p}"/></svg></i>`;
  const TICK = icon('tick', 'm5 13 5 5L19 7'), CROSS = icon('cross', 'M6 6l12 12M18 6 6 18'), PEN = icon('pen', 'M5 19l1-4L16.500 4.500l3 3L9 18z');
  function geometry(d, box) {
    const C = d.C, n = d.t.length, R = Math.ceil(n / C), row = d.form === 'row', side = row ? 10 : 0, gx = row ? 14 : d.form === 'table' ? 6 : 8, gy = row ? 16 : d.form === 'two' ? 5 : 9, arrow = d.form === 'res' ? 34 : 0, W0 = Math.min(box.w, 460);
    const cw = Math.max(36, Math.min(Math.floor((W0 - 2 * side - gx * (C - 1) - arrow) / C), 84)), ch = Math.max(36, Math.min(Math.floor((box.h - TOP - 2 - gy * (R - 1)) / R), 60, Math.round(cw * 0.95))), w = C * cw + (C - 1) * gx + 2 * side + arrow, h = TOP + R * ch + (R - 1) * gy + 2;
    return { C, R, n, cw, ch, gx, gy, side, arrow, w, h, at: span(n).map(i => [side + (i % C) * (cw + gx) + (arrow && i % C === C - 1 ? arrow : 0), TOP + Math.floor(i / C) * (ch + gy)]) };
  }
  /** What stands inside a cell. o: { pen: it was changed, tag, tick, cross } */
  const inner = (v, o) => `<b class="num">${v === null ? '' : v}</b>${o.pen ? PEN : ''}${o.tag ? `<span class="${ID}-tag">${o.tag}</span>` : ''}${o.tick ? TICK : ''}${o.cross ? CROSS : ''}`;
  function thread(g) {
    let s = '', heads = ''; for (let i = 1; i < g.n; i++) { const [x, y] = g.at[i], [u, v] = g.at[i - 1], my = y + g.ch / 2; if (i % g.C) { s += `M${f1(u + g.cw)} ${f1(my)}H${f1(x)}`; heads += `M${f1(x - g.gx / 2 - 2)} ${f1(my - 3.5)}l4 3.500l-4 3.500`; } else { const mid = v + g.ch + g.gy / 2; s += `M${f1(u + g.cw)} ${f1(v + g.ch / 2)}H${f1(g.w - 1.5)}V${f1(mid)}H1.500V${f1(my)}H${f1(x)}`; heads += `M${f1(g.w / 2 + 3)} ${f1(mid - 3.5)}l-4 3.500l4 3.500`; } }
    return `<path class="${ID}-thread" d="${s}"/><path class="${ID}-heads" d="${heads}"/>`;
  }
  const known = w => !!(w.done || w.told), moved = (d, w) => w.at !== null && w.v !== null && w.v !== d.t[w.at], pieces = (d, w) => w.at === null ? d.t : d.t.map((x, i) => i === w.at ? w.v : x);
  function draw(d, w, box) {
    const g = geometry(d, box), t = pieces(d, w), end = known(w), ch = moved(d, w), sum = d.form === 'table' && d.sums;
    const cells = t.map((v, i) => { const on = w.at === i, tap = can(d, i), cls = `${ID}-cell${on && w.full ? ` ${ID}-full${w.full}` : ''}${tap ? '' : ` ${ID}-given`}${on ? ` ${ID}-${ch ? 'new' : 'on'}` : ''}${sum && (i % g.C === g.C - 1 || i >= g.n - g.C) ? ` ${ID}-sum` : ''}`, st = `left:${f1(g.at[i][0])}px;top:${f1(g.at[i][1])}px;width:${g.cw}px;height:${g.ch}px`, body = inner(v, { pen: on && ch, tag: end ? d.tags && d.tags[i] : '' });
      return tap ? `<button class="${cls}" data-do="c${i}" data-at="c${i}" aria-pressed="${on}" aria-label="${g.R > 1 ? `Row ${Math.floor(i / g.C) + 1}, ` : ''}${i % g.C + 1}: ${v === null ? 'empty' : v}${on && ch ? ', changed' : ''}" style="${st}">${body}</button>` : `<span class="${cls}" data-at="c${i}" style="${st}">${body}</span>`; }).join('');
    const under = d.form === 'row' ? svg(g.w, g.h, thread(g)) : g.arrow ? svg(g.w, g.h, span(g.R).map(r => { const x = g.at[r * g.C + g.C - 1][0] - g.arrow - g.gx / 2 + 4, y = TOP + r * (g.ch + g.gy) + g.ch / 2, e = x + g.arrow - 2; return `<path class="${ID}-arrow" d="M${f1(x)} ${f1(y)}H${f1(e)}M${f1(e - 6)} ${f1(y - 5)}l6 5l-6 5"/>`; }).join('')) : '';
    return `<div class="${ID}-board" style="width:${f1(g.w)}px;height:${f1(g.h)}px">${under}${cells}</div>`;
  }

  const P = TR.place({
    HALF, trueOf, odder, counted,
    id: 'flaw.numbers', name: 'One is wrong', world: 'numbers', version: 1, ruleFits: true, FAMILIES, readings, mends, fair, reason, geometry, can, dsum, rev, num,
    how: 'Exactly one number breaks the pattern. Tap it, then type the right one. If you tap another number, the first one goes back to what it was. When everything fits, tap “Check”.',
    levels: ['From left to right', 'What the digits do', 'Look two back', 'Two things at once', 'Rows and sums', 'It counts itself'],
    ideas: [], script: {}, controls: () => null,

    start: () => ({ at: null, v: null }),
    plate(it, w, box) { last = box; return draw(it.data, w, box); },
    tools: (it, w) => w.at === null ? `<p class="${ID}-hint">Tap the one that is wrong.<br>The number keys come up here.</p>` : NU.pad(w.v).replace('class="key" data-do="del"', `class="key ${ID}-erase" data-do="del"`).replace('</svg></button>', '</svg><small>Erase</small></button>'),
    toolsHeight: (it, v) => 108 + (it.guide && v.wide ? 6 : 0),
    tap(it, w, id) {
      const d = it.data, m = /^c(\d+)$/.exec(id), other = x => moved(d, w) && x.at !== w.at ? Object.assign(x, { back: 1 }) : x, take = i => other({ at: i, v: d.t[i], old: true }); if (known(w)) return w;
      if (m) { const i = +m[1]; if (d.t[i] === undefined || !can(d, i) || w.at === i) return w; return take(i); }
      const go = { left: -1, right: 1, up: -d.C, down: d.C }[id]; if (go) { const l = d.only || span(d.t.length); if (w.at === null) return take(l[0]); const j = w.at + go; return l.includes(j) ? take(j) : w; }
      if (w.at === null) return w; if (/^d\d$/.test(id) && !w.old && w.v > 9) return { at: w.at, v: w.v, full: w.full === 1 ? 2 : 1 };      // two digits are all there is room for: the box shakes, the number stays
      const v = NU.padTap(w.v, !!w.old, id); if (v === undefined || v === w.v && !w.old) return w; return { at: w.at, v };
    },
    main: (it, w) => ({ label: 'Check', ready: moved(it.data, w), final: true, why: w.at === null ? 'Tap the number that is wrong first.' : w.v === null ? 'Type the right number.' : 'Now type the right number.' }),
    ask: (it, w) => w.back && !known(w) ? 'Only one is wrong, so the other one went back. Now change this one.' : it.ask,
    value: (it, w) => [w.at, w.v], fill: (it, a) => ({ at: a[0], v: a[1] }), judge: (it, a) => ({ right: a[0] === it.answer[0] && a[1] === it.answer[1] }),
    keys: () => Object.assign({ ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down' }, NU.padKeys()),

    run(it, a) {
      const d = it.data, q = reason(it, a), t = d.t.map((x, i) => i === a[0] ? a[1] : x), show = (i, o) => inner(t[i], Object.assign({ pen: i === a[0] }, o)), steps = [], tick = (i, n) => steps.push({ at: 'c' + i, show: show(i, { tick: true }), ok: true, t: n }), stop = () => steps.push({ at: 'c' + q.stop, show: show(q.stop, { cross: true }), ok: false, t: 'stop' });
      if (q.end === 'right') return { end: 'right', say: d.right, steps: P.read(it, a), work: { at: a[0], v: a[1], done: true } };
      if (q.end === 'heavier') { uniq(q.r.cons.flatMap(c => c[0])).forEach(tick); return { end: 'heavier', say: 'That fits too. Another rule changes another number.', steps }; }
      const work = { at: a[0], v: a[1], old: true }; if (q.r) { q.seen.forEach(tick); stop(); return { end: 'breaks', say: q.own ? `With your ${a[1]}, the ${t[q.stop]} would be wrong, too. Only one is.` : `“${cap(q.r.tell)}”? The ${t[q.stop]} says no.`, steps, work }; }
      stop(); return { end: 'breaks', say: q.how === 'place' ? 'This is the wrong one, yes. But the new number doesn’t fit.' : q.how === 'idle' ? 'That changes nothing. The wrong number is still there.' : `The ${d.t[a[0]]} was right before. Now it breaks the pattern.`.replace(/^.*$/, x => q.how === 'rows' ? 'Every row adds up now. But this column doesn’t.' : q.how === 'columns' ? 'Every column adds up now. But this row doesn’t.' : x), steps, work };
    },
    /** The pattern, read from start to end, with its signs. */
    read(it, a) { const d = it.data, t = d.t.map((x, i) => i === a[0] ? a[1] : x), steps = []; d.waves.forEach((l, n) => { for (const i of l) steps.push({ at: 'c' + i, show: inner(t[i], { pen: i === a[0], tag: d.tags && d.tags[i] }), ok: true, t: n }); }); return steps; },
    tell(it) { return { say: it.data.why, steps: P.read(it, it.answer), work: { at: it.answer[0], v: it.answer[1], told: true } }; },
    refuted(it, a) { const q = reason(it, a); return q.end === 'breaks' ? { at: 'c' + q.stop } : null; },
    why: it => it.data.why,
    words(it, w) { const d = it.data, t = pieces(d, w), C = d.C, name = d.form === 'row' ? 'Line' : 'Row'; return span(Math.ceil(t.length / C)).map(r => `${name} ${r + 1}: ` + t.slice(r * C, r * C + C).map((v, c) => (d.form === 'res' && c ? 'gives ' : '') + (v === null ? 'empty' : v)).join(', ') + '.').join(' ') + (w.at === null ? '' : ` Chosen: ${name.toLowerCase()} ${Math.floor(w.at / C) + 1}, number ${w.at % C + 1}${moved(d, w) ? ', changed' : ''}.`); },
    looks(it) { const a = it.answer, i = it.data.only ? it.data.only[0] : 0; return [{ at: i, v: it.data.t[i], old: true }, { at: i, v: null }, Object.assign(P.fill(it, a), { done: true }), { at: i, v: 88, back: 1 }]; },
    thumb(it, box) {
      const d = it.data, n = d.t.length, C = d.C, R = Math.ceil(n / C), w = Math.min(156 / C, 40), h = Math.min(68 / R, 30), x0 = (160 - w * C) / 2, y0 = (72 - h * R) / 2;
      return `<svg viewBox="0 0 160 72" width="${box.w}" height="${box.h}" aria-hidden="true">${d.t.map((v, i) => { const k = i === it.answer[0], x = x0 + (i % C) * w, y = y0 + Math.floor(i / C) * h; return `<rect x="${f1(x + 1)}" y="${f1(y + 1)}" width="${f1(w - 2)}" height="${f1(h - 2)}" rx="3" fill="none" stroke="${k ? 'var(--mark)' : 'currentColor'}" stroke-width="${k ? 1.8 : 0.6}"/><text x="${f1(x + w / 2)}" y="${f1(y + h / 2 + Math.min(h * 0.3, 5))}" text-anchor="middle" font-size="${f1(Math.min(14, h * 0.78))}" font-weight="700">${k ? it.answer[1] : v}</text>`; }).join('')}</svg>`;
    }
  });
})();
