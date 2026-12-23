/* Every jar its rule. Three jars with three cards each. Every jar keeps to a rule of its own, and all these rules are of one kind. One card lies in the new jar: which of the six cards belong with it?
   One card alone could mean many things; only the kind of rule, learned from the three jars, says what counts. Where the card allows two rules of the right kind, one of them is a jar’s already.

   data: { jars: [[card, card, card] …three], one: the card in the new jar, six: [card …], kind: [id, …], n: figures on a card, arrow: true (the left one becomes the right one), price: true (a number stands behind the figures),
           looks: the looks that differ somewhere, most: the highest count, labels: what the four labels say in the end, short: the same for narrow jars, where the kind has no short form of its own, door: [kind, answer] behind the wrong door, right, why }
   card:  [[shape, fill, size, count] …], with a price its number at the end
   answer: [0, 1, 0, 0, 1, 0], a 1 for every card that belongs in the new jar        work: { on: [0 | 1 …] }; done, told: the labels are written */
(function () {
  'use strict';
  const TR = globalThis.TR, W = TR.worlds.figures, cap = W.cap, LOOK = W.table.thing, NUM = W.num, NTH = ['1st', '2nd', '3rd', '4th'], ORD = ['first', 'second', 'third', 'fourth'], span = n => Array.from({ length: n }, (_, i) => i), uniq = l => [...new Set(l)];
  const figs = c => typeof c[c.length - 1] === 'number' ? c.slice(0, -1) : c, cost = c => typeof c[c.length - 1] === 'number' ? c[c.length - 1] : null;
  const kept = new WeakMap(), look = c => { let k = kept.get(c); if (!k) { const l = figs(c); kept.set(c, k = { v: [0, 1, 2, 3].map(f => l.map(p => p[f])) }); k.u = k.v.map(uniq); } return k; }, col = (c, f) => look(c).v[f], kinds = (c, f) => look(c).u[f];      // the values of one look on a card, and the different ones
  const word = (f, v) => W.word(f, v), noun = (f, v) => W.yes.noun(['is', f, v]), one = (f, v) => f === 0 ? word(0, v) : f === 3 ? ['', 'single one', 'pair', 'group of three', 'group of four'][v] : word(f, v) + ' one', an = s => (/^[aeiou]/.test(s) ? 'an ' : 'a ') + s, some = (k, f, v) => k === 1 ? 'one ' + one(f, v) : (k ? W.nums(k) : 'no') + ' ' + (k ? noun(f, v) : one(f, v));
  const SIGN = ['●', '■', '▲', '◆'], sign = (f, v) => f === 0 ? SIGN[v] : word(f, v);      // labels are small: shapes stand there as signs
  const VALS = [[0, 1, 2, 3], [0, 1, 2], [0, 1, 2], [1, 2, 3, 4]], vals = f => VALS[f];
  /** The one figure that is alone with its value of f while all others agree, or -1. */
  const lone = (c, f) => { const v = col(c, f), u = kinds(c, f); if (v.length < 3 || u.length !== 2) return -1; const a = v.filter(x => x === u[0]).length; return a === 1 ? v.indexOf(u[0]) : v.length - a === 1 ? v.indexOf(u[1]) : -1; };
  const top = (c, s, by) => { const v = col(c, by || 2).map(x => x * s), m = Math.max(...v); return v.indexOf(m) === v.lastIndexOf(m) ? v.indexOf(m) : -1; }, WAY = { 2: ['smaller', 'bigger'], 1: ['emptier', 'fuller'], 3: ['fewer', 'more'] }, a1 = (f, v) => an(one(f, v)), amount = v => v % 10 === 1 ? `one ${LOOK[Math.floor(v / 10)]}` : `${W.nums(v % 10)} ${LOOK[Math.floor(v / 10)]}s`;      // how many different ones of a look, 12 = two fillings

  /* ---------- kinds of rules ----------
     A kind is a question that every card answers; in one jar all cards give the same answer. [id, …parameters]
     w: how soon somebody thinks of it · keys(d, card, …) → the answers this card allows (mostly one, none if it doesn't fit the question) · tell(…, d): the kind in at most 8 words · label(answer, …, d): what stands on the jar ·
     short(answer, …): for a jar that breaks the kind, and on narrow jars · say(answer, …, d): the label in words, only for kinds of which one card can allow several answers · on(card, answer, …): the figures that show it · seen(card): one card of a jar has to show it */
  const K = {
    all: { w: 1.5, keys: (d, c, f) => kinds(c, f).length === 1 ? kinds(c, f) : [], tell: f => `one ${LOOK[f]} in every jar`, label: (v, f) => noun(f, v), short: (v, f) => sign(f, v), no: 'mixed' },
    tone: { w: 2.5, keys: (d, c, f) => { const u = kinds(c, f); return [u.length === 1 ? u[0] : 9]; }, tell: f => `one ${LOOK[f]} per jar, or a mix`, label: (v, f) => v === 9 ? 'a mix' : noun(f, v), short: (v, f) => v === 9 ? 'a mix' : sign(f, v) },
    two: { w: 2.5, keys: (d, c, f, g) => [c[0][f] * 10 + c[0][g]], tell: (f, g) => `one ${LOOK[f]} and one ${LOOK[g]} per jar`, label: (v, f, g) => W.yes.noun(['and', f, Math.floor(v / 10), g, v % 10]), short: (v, f, g) => { const [x, y] = [[f, Math.floor(v / 10)], [g, v % 10]].sort((a, b) => b[0] - a[0]); return word(...x) + ' ' + sign(...y); } },
    at: { w: 2, keys: (d, c, k, f) => { const v = col(c, f); return [v[k < 0 ? v.length + k : k]]; }, tell: (k, f) => k === 0 ? `every jar starts with one ${LOOK[f]}` : k < 0 ? `every jar ends with one ${LOOK[f]}` : `every jar has one ${LOOK[f]} ${ORD[k]}`, label: (v, k, f) => `${sign(f, v)} ${k < 0 ? 'last' : ORD[k]}`, short: (v, k, f) => sign(f, v), on: (c, v, k) => [k < 0 ? figs(c).length + k : k] },
    has: { w: 2, keys: (d, c, f) => kinds(c, f), tell: f => `one ${LOOK[f]} is always there`, label: (v, f) => `always ${sign(f, v)}`, short: (v, f) => sign(f, v), say: (v, f) => `always ${f === 3 ? NUM[v] : a1(f, v)}`, on: (c, v, f) => where(c, p => p[f] === v) },
    num: { w: 2.5, keys: (d, c, f, v) => { let n = 0; for (const p of figs(c)) if (p[f] === v) n += p[3]; return [n]; }, tell: (f, v) => `as many ${noun(f, v)} on every card`, label: (k, f, v) => some(k, f, v), short: k => String(k), on: (c, k, f, v) => where(c, p => p[f] === v) },
    parts: { w: 3, keys: (d, c, f, v) => [col(c, f).filter(x => x === v).length], tell: (f, v) => `as many parts with ${noun(f, v)}`, label: (k, f, v) => k ? `${noun(f, v)} in ${k} part${k > 1 ? 's' : ''}` : `no ${noun(f, v)}`, short: k => String(k), on: (c, k, f, v) => where(c, p => p[f] === v) },
    seat: { w: 2.5, keys: (d, c, f, v) => { const l = col(c, f), k = l.indexOf(v); return k >= 0 && l.lastIndexOf(v) === k ? [k] : []; }, tell: (f, v, d) => d.most > 1 ? `the ${noun(f, v)} have a fixed place` : `the ${one(f, v)} has a fixed place`, label: (k, f, v, d) => `${d.most > 1 ? noun(f, v) : one(f, v)} ${NTH[k]}`, short: k => NTH[k], on: (c, k) => [k] },
    seats: { w: 3, keys: (d, c, f, v) => { const l = where(c, p => p[f] === v); return l.length ? [l.join('')] : []; }, tell: (f, v) => `the ${noun(f, v)} have fixed places`, label: (k, f, v) => `${noun(f, v)} ${k.split('').map(i => NTH[i]).join(' + ')}`, short: k => k.split('').map(i => NTH[i]).join('+'), on: (c, k) => k.split('').map(Number) },
    oddat: { w: 3, keys: (d, c, f) => { const k = lone(c, f); return k < 0 ? [] : [k]; }, tell: f => `the odd ${LOOK[f]} has a fixed place`, label: k => `odd one ${NTH[k]}`, short: k => NTH[k], on: (c, k) => [k] },
    sum: { w: 2.5, keys: (d, c) => [TR.sum(col(c, 3))], tell: () => 'the same number in all', label: v => `${W.nums(v)} in all`, short: v => String(v) },
    peak: { w: 3, keys: (d, c, s) => [Math.max(...col(c, 3).map(x => x * s)) * s], tell: s => `the ${s > 0 ? 'highest' : 'lowest'} number is always the same`, label: (v, s) => `${s > 0 ? 'highest' : 'lowest'}: ${W.nums(v)}`, short: v => String(v) },
    gap: { w: 2.5, keys: (d, c) => { const v = col(c, 3); return v.length === 2 ? [v[1] - v[0]] : []; }, tell: () => 'the same difference on every card', label: v => v === 0 ? 'as many' : `${W.nums(Math.abs(v))} ${v > 0 ? 'more' : 'fewer'}`, short: v => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v) },
    step: { w: 3, keys: (d, c, f) => { const v = col(c, f); return [v[1] - v[0]]; }, tell: f => `the same step in ${LOOK[f]} every time`, label: (v, f) => v ? (Math.abs(v) > 1 ? 'much ' : '') + WAY[f][+(v > 0)] : `same ${LOOK[f]}`, short: (v, f) => v ? (Math.abs(v) > 1 ? 'much ' : '') + WAY[f][+(v > 0)] : 'same' },
    set: { w: 2.5, keys: (d, c, f) => { const v = kinds(c, f); return v.length > 1 ? [v.slice().sort().join('')] : []; }, tell: f => `the same ${LOOK[f]}s on every card`, label: (v, f) => v.split('').map(x => sign(f, +x)).join(' + '), short: (v, f) => v.split('').map(x => sign(f, +x)).join('+') },
    bag: { w: 3.5, keys: (d, c, f) => [col(c, f).slice().sort().join('')], tell: f => `the same mix of ${LOOK[f]}s every time`, label: (v, f) => v.split('').map(x => sign(f, +x)).join(' '), short: (v, f) => v.split('').map(x => sign(f, +x)).join(f ? ' ' : '') },
    miss: { w: 3, keys: (d, c, f) => VALS[f].filter(x => !kinds(c, f).includes(x)), tell: f => `one ${LOOK[f]} is never there`, label: (v, f) => `no ${sign(f, v)}`, short: (v, f) => `no ${sign(f, v)}`, say: (v, f) => `never ${f === 3 ? NUM[v] : a1(f, v)}` },
    many: { w: 3, keys: (d, c, f) => [kinds(c, f).length], tell: f => `as many different ${LOOK[f]}s on every card`, label: (k, f) => k === 1 ? `one ${LOOK[f]}` : `${W.nums(k)} ${LOOK[f]}s`, short: k => String(k) },
    share: { w: 3, keys: (d, c) => d.looks.filter(f => kinds(c, f).length === 1), tell: () => 'always the same thing in common', label: f => `same ${LOOK[f]}`, short: f => LOOK[f], say: f => `same ${LOOK[f]}` },
    shares: { w: 3.5, keys: (d, c) => { const l = d.looks.filter(f => kinds(c, f).length === 1); return l.length ? [l.join('')] : []; }, tell: () => 'always the same things in common', label: v => 'same ' + v.split('').map(f => LOOK[f]).join(' + '), short: v => v.split('').map(f => LOOK[f]).join(' + ') },
    change: { w: 3, keys: (d, c) => d.looks.filter(f => kinds(c, f).length > 1), tell: () => 'always the same thing changes', label: f => `new ${LOOK[f]}`, short: f => LOOK[f], say: f => `new ${LOOK[f]}` },
    changes: { w: 3.5, keys: (d, c) => { const l = d.looks.filter(f => kinds(c, f).length > 1); return l.length ? [l.join('')] : []; }, tell: () => 'always the same things change', label: v => 'new ' + v.split('').map(f => LOOK[f]).join(' + '), short: v => v.split('').map(f => LOOK[f]).join(' + ') },
    order: { w: 3.5, keys: (d, c, f) => [col(c, f).join('')], tell: f => `the same ${LOOK[f]}s in the same order`, label: (v, f) => v.split('').map(x => sign(f, +x)).join(' '), short: (v, f) => v.split('').map(x => sign(f, +x)).join('') },
    differ: { w: 3.5, keys: (d, c) => d.looks.filter(f => kinds(c, f).length === d.n), tell: d => `always the same thing ${d.n > 2 ? 'is all different' : 'differs'}`, label: f => `all ${LOOK[f]}s differ`, short: f => LOOK[f], say: (f, d) => d.n > 2 ? `${LOOK[f]}s all different` : `different ${LOOK[f]}s` },
    differs: { w: 3.5, keys: (d, c) => { const l = d.looks.filter(f => kinds(c, f).length === d.n); return l.length ? [l.join('')] : []; }, tell: d => `always the same things ${d.n > 2 ? 'are all different' : 'differ'}`, label: v => 'all differ: ' + v.split('').map(f => LOOK[f]).join(' + '), short: v => v.split('').map(f => LOOK[f]).join(' + ') },
    boss: { w: 3.5, keys: (d, c, s, g, by) => { const k = top(c, s, by); return k < 0 ? [] : [figs(c)[k][g]]; }, tell: (s, g, by) => by === 3 ? `the ${s > 0 ? 'bigger' : 'smaller'} group has one ${LOOK[g]}` : `the ${s > 0 ? 'biggest' : 'smallest'} one has one ${LOOK[g]}`, label: (v, s, g, by) => `${by === 3 ? s > 0 ? 'more' : 'fewer' : s > 0 ? 'biggest' : 'smallest'}: ${sign(g, v)}`, short: (v, s, g) => sign(g, v), on: (c, v, s, g, by) => [top(c, s, by)] },
    chief: { w: 4, keys: (d, c, s) => { const k = top(c, s); return k < 0 ? [] : [0, 1].filter(f => d.looks.includes(f)).map(f => f * 10 + figs(c)[k][f]); }, tell: s => `the ${s > 0 ? 'biggest' : 'smallest'} one always keeps one look`, label: (v, s) => `${s > 0 ? 'biggest' : 'smallest'}: ${sign(Math.floor(v / 10), v % 10)}`, short: v => sign(Math.floor(v / 10), v % 10), say: (v, s) => `${s > 0 ? 'biggest' : 'smallest'} one ${v < 10 ? a1(0, v) : word(1, v % 10)}`, on: (c, v, s) => [top(c, s)] },
    count: { w: 4, keys: (d, c) => d.looks.map(f => f * 10 + kinds(c, f).length), tell: d => `as many different ${d.looks.slice(0, -1).map(f => LOOK[f] + 's').join(', ')} or ${LOOK[d.looks[d.looks.length - 1]]}s`, label: v => amount(v), short: v => amount(v), say: v => amount(v) },
    way: { w: 3.5, keys: (d, c) => d.looks.filter(f => f).flatMap(f => { const v = col(c, f), up = v.every((x, i) => !i || x > v[i - 1]), down = v.every((x, i) => !i || x < v[i - 1]); return up ? [f * 10 + 1] : down ? [f * 10] : []; }), tell: () => 'always the same direction', label: v => WAY[Math.floor(v / 10)][v % 10], short: v => WAY[Math.floor(v / 10)][v % 10], say: v => WAY[Math.floor(v / 10)][v % 10] },
    stands: { w: 4, keys: (d, c) => d.looks.filter(f => lone(c, f) >= 0), tell: () => 'always the same thing stands out', label: f => `odd ${LOOK[f]}`, short: f => LOOK[f], say: f => `odd ${LOOK[f]}`, on: (c, f) => [lone(c, f)] },
    trays: { w: 4.5, keys: (d, c) => { const l = []; for (const f of d.looks) for (const g of d.looks) if (f !== g && kinds(c, f).length === 1 && kinds(c, g).length === d.n) l.push(f * 10 + g); return l; }, tell: () => 'one thing alike, another all different', label: v => `= ${LOOK[Math.floor(v / 10)]} ≠ ${LOOK[v % 10]}`, short: v => `= ${LOOK[Math.floor(v / 10)]}`, say: v => `same ${LOOK[Math.floor(v / 10)]}, different ${LOOK[v % 10]}s` },
    swap: { w: 4.5, keys: (d, c) => { const [a, b] = col(c, 0), l = []; for (let x = 0; x < 4; x++) for (let y = x + 1; y < 4; y++) if (a === b ? a !== x && a !== y : a + b === x + y && a * b === x * y) l.push(x * 10 + y); return l; }, seen: c => c[0][0] !== c[1][0], tell: () => 'two shapes always swap places', label: v => `${SIGN[Math.floor(v / 10)]} ↔ ${SIGN[v % 10]}`, short: v => `${SIGN[Math.floor(v / 10)]} ↔ ${SIGN[v % 10]}`, say: v => `${word(0, Math.floor(v / 10))} and ${word(0, v % 10)} swap` },
    turns: { w: 4, keys: (d, c) => { const [a, b] = col(c, 0); return a !== b ? [a * 10 + b] : VALS[0].flatMap(x => x === a ? [] : VALS[0].filter(y => y !== x).map(y => x * 10 + y)); }, seen: c => c[0][0] !== c[1][0], tell: () => 'one shape always turns into another', label: v => `${SIGN[Math.floor(v / 10)]} → ${SIGN[v % 10]}`, short: v => `${SIGN[Math.floor(v / 10)]} → ${SIGN[v % 10]}`, say: v => `${word(0, Math.floor(v / 10))} becomes ${word(0, v % 10)}` },
    fee: { w: 1.5, keys: (d, c) => [cost(c)], tell: () => 'one price in every jar', label: v => `price ${W.nums(v)}`, short: v => String(v) },
    price: { w: 4, keys: (d, c) => d.looks.flatMap(f => vals(f).filter(v => col(c, f).filter(x => x === v).length === cost(c)).map(v => f * 10 + v)).concat(cost(c) === d.n ? [99] : []), tell: () => 'the price always counts the same thing', label: v => v === 99 ? 'all of them' : noun(Math.floor(v / 10), v % 10), short: v => v === 99 ? 'all' : word(Math.floor(v / 10), v % 10), say: v => v === 99 ? 'all of them' : noun(Math.floor(v / 10), v % 10), on: (c, v) => where(c, p => v === 99 || p[Math.floor(v / 10)] === v % 10) }
  };
  const where = (c, fn) => { const l = []; figs(c).forEach((p, i) => { if (fn(p)) l.push(i); }); return l; };
  const keys = (d, k, c) => K[k[0]].keys(d, c, ...k.slice(1)), weight = (d, k) => K[k[0]].w - (k[0] === 'all' && d.n === 1 ? 0.5 : 0) + (k[0] === 'at' && k[1] > 0 ? 0.5 : 0), tell = (d, k) => K[k[0]].tell(...k.slice(1), d), label = (d, k, v) => K[k[0]].label(v, ...k.slice(1), d), short = (k, v) => K[k[0]].short(v, ...k.slice(1)), on = (k, c, v) => K[k[0]].on ? K[k[0]].on(c, v, ...k.slice(1)) : [];
  /** The answers that all these cards allow. In a jar a swap has to be seen on one of them; the one card in the new jar may show a shape that stays. */
  const common = (d, k, cards) => K[k[0]].seen && cards.length > 1 && !cards.some(K[k[0]].seen) ? [] : cards.map(c => keys(d, k, c)).reduce((a, b) => a.filter(x => b.includes(x)));
  /** Every kind of rule for cards like these, light ones first. */
  const books = new Map();
  function library(d) {
    const half = !!d.kind && ['trays', 'stands'].includes(d.kind[0]);      // “one shape, three fillings” is what those two say in other words: it always fits, and always leaves a choice
    const key = [d.n, d.looks, !!d.price, d.most > 1, !!d.arrow, half].join('|'); if (books.has(key)) return books.get(key); const L = [], put = (...k) => L.push(k), F = d.looks, n = d.n;
    for (const f of F) {
      put('all', f); if (n === 1) { for (const g of F) if (g > f) put('two', f, g); continue; }
      put('tone', f); put('at', 0, f); put('at', -1, f); for (let k = 1; k < n - 1; k++) put('at', k, f); put('has', f); put('set', f); put('miss', f); put('many', f); put('order', f); if (f < 3) for (const v of vals(f)) { put('num', f, v); put('seat', f, v); if (n > 2) put('seats', f, v); if (d.most > 1) put('parts', f, v); } if (n === 2 && f && f < 3) put('step', f);
      if (n > 2) { put('bag', f); put('oddat', f); } for (const by of [2, 3]) if (f !== by && F.includes(by) && (by === 3 || n > 2)) for (const s of [1, -1]) if (by === 3) put('boss', s, f, 3); else put('boss', s, f);
    }
    if (n > 2 && F.includes(0) && F.includes(1) && F.includes(2)) { put('chief', 1); put('chief', -1); } if (n > 2 && F.length > 1 && !half) put('count');
    if (n > 1) {
      if (F.includes(3)) { put('sum'); if (n === 2) put('gap'); put('peak', 1); put('peak', -1); }
      put('share'); put('shares'); if (d.arrow) { put('change'); put('changes'); put('swap'); put('turns'); } else { put('differ'); put('differs'); } if (F.some(f => f)) put('way'); if (n > 2) { put('stands'); if (n === 3) put('trays'); } if (d.price) { put('fee'); put('price'); }
    }
    const l = L.map((k, i) => ({ k, w: weight(d, k), i })).sort((a, b) => a.w - b.w || a.i - b.i); books.set(key, l); return l;
  }
  const same = (a, b) => a.length === b.length && a.every((x, i) => !!x === !!b[i]), empty = a => !a.some(Boolean), allowed = (d, k) => d.jars.map(j => common(d, k, j));
  /** A label of its own for each of the first n jars, none of them e, the label of the new jar. Null if there is no such choice: only then two jars are alike. */
  function own(vals, n, e) { const go = (i, l) => { if (i === n) return l; for (const x of vals[i]) if (x !== e && !l.includes(x)) { const q = go(i + 1, l.concat([x])); if (q) return q; } return null; }; return go(0, []); }
  /** How far a kind gets when the new jar has the label e. vals: the labels that the cards of each jar allow. { labels, stop: the first jar that gets no label of its own (3 if none),
      twin: -1 its cards don't go together · 0 to 2 that earlier jar has the same rule · 3 the new one has it · 4 two jars have the same rule, however the labels are given } */
  function trial(vals, e) {
    for (let i = 0; i < 3; i++) {
      const got = own(vals, i, e), v = vals[i]; if (!v.length) return { stop: i, twin: -1, labels: got }; if (own(vals, i + 1, e)) continue;
      const j = v.length > 1 ? 4 : v[0] === e ? 3 : vals.slice(0, i).findIndex(l => l.length === 1 && l[0] === v[0]); return { stop: i, twin: j < 0 ? 4 : j, labels: got.concat([v.find(x => x === e || got.includes(x))]) };
    }
    return { stop: 3, twin: -1, labels: own(vals, 3, e) };
  }
  /** What a kind says about the new jar: one entry for every label that its card allows and that takes in a card. { k, w, v: the label, six: the cards that go in, …trial, other: another label that fits as well and takes in other cards } */
  function entries(d, q) {
    const E = common(d, q.k, [d.one]); if (!E.length) return []; const vals = allowed(d, q.k), S = d.six.map(c => keys(d, q.k, c)), l = E.map(v => Object.assign({ k: q.k, w: q.w, v, six: S.map(x => +x.includes(v)) }, trial(vals, v))).filter(x => !empty(x.six)), fits = l.filter(x => x.stop === 3);
    for (const x of fits) { const y = fits.find(z => !same(z.six, x.six)); if (y) x.other = y.v; } return l;
  }
  const views = (d, from, upto) => library(d).flatMap(q => q.w <= from || q.w > upto ? [] : entries(d, q));
  /** The cards that go into the new jar if this is the kind and every jar has a label of its own. Null if it doesn't fit all jars, or if it leaves a choice. */
  function says(d, k) {
    const E = common(d, k, [d.one]); if (!E.length) return null; const vals = []; for (const j of d.jars) { const v = common(d, k, j); if (!v.length) return null; vals.push(v); }
    let six = null; for (const e of E) { if (!own(vals, 3, e)) continue; const s = d.six.map(c => +keys(d, k, c).includes(e)); if (empty(s)) continue; if (six && !same(six, s)) return null; six = s; } return six;
  }
  /** A kind as light as this one, or up to 1 heavier, that gives every jar a label of its own and puts other cards into the new one. */
  const rival = (d, k, answer) => { const top = weight(d, k) + 1; for (const q of library(d)) { if (q.w > top) return null; if (TR.same(q.k, k)) continue; const s = says(d, q.k); if (s && !same(s, answer)) return q; } return null; };
  /** Which cards would somebody put in who has this question and looks at the new card alone? */
  const pick = (d, k) => { const E = keys(d, k, d.one), t = E.map(v => d.six.map(c => +keys(d, k, c).includes(v))); return t.length && t.every(x => same(x, t[0])) && !empty(t[0]) ? { six: t[0], v: E[0] } : null; };

  /* ---------- why this answer? ----------
     right · part: only right ones, but not all · heavier { q }: this kind gives every jar a label of its own and takes in these cards · breaks { q }: the kind behind it, and where it stops · none: how many don’t belong, how many are missing */
  function reason(it, a) {
    const d = it.data; if (same(a, it.answer)) return { end: 'right' }; const wrong = a.filter((x, i) => x && !it.answer[i]).length, open = it.answer.filter((x, i) => x && !a[i]).length; if (!wrong) return { end: 'part', n: open };
    const l = views(d, 0, 9).filter(q => same(q.six, a)), fits = l.find(x => x.stop === 3), few = a.filter(Boolean).length < 4; if (fits) return { end: 'heavier', q: fits };
    const q = d.door && l.find(x => TR.same([x.k, x.v], d.door)) || (few && (l.find(x => TR.same(x.k, d.kind)) || l.filter(x => x.w <= 4).sort((x, y) => (y.stop - x.stop) * 0.8 + x.w - y.w)[0])); return q ? { end: 'breaks', q } : { end: 'none', wrong, open };
  }

  /* ---------- drawing ----------
     Three jars side by side and the new one below them, or four jars two by two: whichever leaves the figures bigger. Size is something one looks at, so all figures of a board have one scale. */
  let last = { w: 336, h: 290 };                                        // the box the plate was last drawn for: a run draws into the same jars, and the keys take their scale from it
  const f1 = x => String(Math.round(x * 10) / 10), GAP = 8, PAD = 5, G = 4, room = d => d.n + (d.arrow ? 0.45 : 0) + (d.price ? 0.9 : 0);
  /** How big a figure can be on a card of w × h. Groups that stand side by side keep a little distance; three pairs may stand upright. */
  const upright = (d, pw, h) => d.most === 2 && d.n > 2 && Math.min(pw, h / 2) > Math.min(pw / 2, h), slot = (d, w, h) => { const pw = w / room(d) - (d.most > 1 && d.n > 1 && !d.arrow ? 5 : 0), m = d.most, y = h - 5; return upright(d, pw, y) ? Math.min(pw, y / 2) : Math.max(Math.min(pw / m, y), m > 2 ? Math.min(pw / 2, y / 2) : 0); };
  function geometry(d, box) {
    const w = Math.min(box.w, 540), H = Math.max(box.h, 280) - 1, lid = box.h < 330 ? 20 : 25, own = lid + 2 * PAD + 3, loose = d.n === 1 && d.most === 1, rows = loose ? 2 : 3, tw = ((box.wide ? 336 : Math.min(w, 536)) - 14) / 3 - 6, most = Math.min(58, slot(d, tw, box.h < 330 ? 45 : 70) * 1.3);
    const cell = jw => Math.floor((jw - 2 * PAD - 3 - (loose ? G : 0)) / (loose ? 2 : 1)), plan = [];
    { const jw = Math.floor((w - 2 * GAP) / 3), ch = Math.floor((H - GAP - 2 * own - G * rows) / (rows + 2)), cw = cell(jw), nw = Math.min(cw, Math.floor((w - 2 * PAD - 3 - 2 * G) / 3)), u = Math.min(most, slot(d, nw, ch)); plan.push({ u: u * 1.04, unit: u, jw, cw, ch, below: true }); }
    { const jw = Math.floor((w - GAP) / 2), ch = Math.floor(((H - GAP) / 2 - own - G * (rows - 1)) / rows), cw = cell(jw), u = Math.min(most, slot(d, cw, ch)); plan.push({ u, unit: u, jw, cw, ch }); }
    const p = plan[0].u >= plan[1].u ? plan[0] : plan[1], unit = Math.floor(p.unit), two = d.most > 2 ? unit * d.most > p.cw / room(d) - 5 : upright(d, p.cw / room(d) - 5, p.ch - 5), ch = Math.min(p.ch, Math.max(26, Math.round(unit * (two ? 2.15 : d.most > 2 ? 1.35 : 1.5)) + 7)), th = own + rows * ch + (rows - 1) * G, nh = p.below ? own + 2 * ch + G : th, y1 = th + GAP;
    const at = p.below ? [[0, 0], [p.jw + GAP, 0], [2 * (p.jw + GAP), 0], [0, y1]] : [[0, 0], [p.jw + GAP, 0], [0, y1], [p.jw + GAP, y1]];
    return { w, H: y1 + nh, lid, loose, unit, cw: p.cw, ch, below: !!p.below, jars: at.map(([x, y], i) => [x, y, i === 3 && p.below ? w : p.jw, i === 3 ? nh : th]) };
  }
  /** Room for k cards in the new jar: as big as in the others, as long as they fit. { cols, cw, ch, unit } */
  function places(d, g, k) {
    const [, , jw, jh] = g.jars[3], iw = jw - 2 * PAD - 3, ih = jh - g.lid - 2 * PAD - 3; let best = null;
    for (let cols = 1; cols <= Math.max(k, 3); cols++) { const rows = Math.ceil(k / cols), cw = Math.min(g.cw, Math.floor((iw - (cols - 1) * G) / cols)), ch = Math.min(g.ch, Math.floor((ih - (rows - 1) * G) / rows)), u = Math.min(g.unit, slot(d, cw, ch)); if (!best || u > best.unit + 0.4 || (g.below && u > best.unit - 0.4)) best = { cols, cw, ch, unit: u }; }
    return best;
  }
  /** What is on a card. o: { bar: figures with a line under them, on the edge of the card } */
  function face(d, c, w, h, unit, o) {
    const l = figs(c), k = room(d), wide = d.most > 1 && d.n > 1 && !d.arrow ? 5 : 0, up = upright(d, w / k - wide, h - 5), pw = Math.min(w / k, unit * (up ? 1.35 : d.most > 2 ? Math.min(d.most, 4) : d.most > 1 ? 2.1 : 1.35) + wide), s1 = Math.min(pw - wide, h / 2), x0 = (w - pw * k) / 2, at = i => x0 + i * pw * (d.arrow ? 1.45 : 1); let m = '';
    l.forEach((p, i) => { m += up ? span(p[3]).map(j => `<g transform="translate(${f1(at(i) + (pw - s1) / 2)} ${f1(h / 2 + (j - p[3] / 2) * s1)})">${W.marks([p[0], p[1], p[2], 1], { w: s1, h: s1 }, { most: 1, max: unit })}</g>`).join('') : `<g transform="translate(${f1(at(i) + wide / 2)} 0)">${W.marks(p, { w: pw - wide, h }, { most: d.most, max: unit })}</g>`; });
    if (wide) m += span(d.n - 1).map(i => `<path class="kinds-mid" d="M${f1(at(i + 1))} ${f1(h * 0.16)}V${f1(h * 0.84)}"/>`).join('');
    if (d.arrow) { const a = at(0) + pw + pw * 0.06, b = at(1) - pw * 0.06, y = h / 2; m += `<path class="kinds-to" d="M${f1(a)} ${f1(y)}H${f1(b)}M${f1(b - 4)} ${f1(y - 4)}l4 4l-4 4"/>`; }
    if (d.price) { const x = x0 + d.n * pw + pw * 0.1, s = Math.min(pw * 0.76, h * 0.8), y = (h - s) / 2; m += `<rect class="kinds-tag" x="${f1(x)}" y="${f1(y)}" width="${f1(s)}" height="${f1(s)}" rx="${f1(s * 0.24)}"/><text class="kinds-fee" x="${f1(x + s / 2)}" y="${f1(y + s * 0.76)}" font-size="${f1(s * 0.74)}" text-anchor="middle">${cost(c)}</text>`; }
    if (o && o.bar && o.bar.length) m += `<path class="kinds-bar" d="${o.bar.map(i => `M${f1(at(i) + pw * 0.16)} ${f1(h + 0.6)}h${f1(pw * 0.68)}`).join('')}"/>`;
    return `<svg class="fig" width="${f1(w)}" height="${f1(h)}" viewBox="0 0 ${f1(w)} ${f1(h)}" aria-hidden="true">${m}</svg>`;
  }
  const put = (x, y, w, h) => `left:${f1(x)}px;top:${f1(y)}px;width:${f1(w)}px;height:${f1(h)}px`, sayCard = (d, c) => figs(c).map(p => W.say(p)).join(d.arrow ? ' becomes ' : ', ') + (d.price ? `, price ${cost(c)}` : '');
  const card = (cls, key, x, y, w, h, html) => `<span class="kinds-card${cls}"${key ? ` data-k="${key}"` : ''} style="${put(x, y, w, h)}">${html}</span>`, bars = (k, c, v) => k ? { bar: on(k, c, v) } : null;
  /** The cards of a jar. k, v: the kind and its answer, if the figures that show it get a line. */
  function inside(d, g, cards, k, v) {
    const jw = g.jars[0][2]; return cards.map((c, i) => { const [x, y] = g.loose ? [i ? PAD + (i - 1) * (g.cw + G) : (jw - 3 - g.cw) / 2, PAD + (i ? g.ch + G : 0)] : [PAD, PAD + i * (g.ch + G)]; return card(g.loose ? ' kinds-loose' : '', '', x, y, g.cw, g.ch, face(d, c, g.cw - 3, g.ch - 3, g.unit, bars(k, c, v))); }).join('');
  }
  /** The new jar: the card that lay in it, then what the player has put in. */
  function filled(d, g, w, k, v) {
    const l = [[d.one, -1]].concat(d.six.map((c, i) => [c, i]).filter(x => w.on[x[1]])), p = places(d, g, l.length), x0 = PAD + (g.below ? (g.jars[3][2] - 3 - 2 * PAD - p.cols * p.cw - (p.cols - 1) * G) / 2 : 0);
    return l.map(([c, i], q) => card(`${g.loose ? ' kinds-loose' : ''}${i < 0 ? ' kinds-given' : ' kinds-mine'}`, i < 0 ? 'one' : 'in' + i, x0 + (q % p.cols) * (p.cw + G), PAD + Math.floor(q / p.cols) * (p.ch + G), p.cw, p.ch, face(d, c, p.cw - 3, p.ch - 3, p.unit, bars(k, c, v)))).join('');
  }
  /** What stands on a label; the longer, the smaller. bad: the jar breaks the rule, all: at the end, over the number of the jar. */
  const wide = t => [...t].reduce((n, c) => n + (/[●■▲◆↔→≠]/.test(c) ? 0.95 : /[mw]/i.test(c) ? 0.9 : c === ' ' ? 0.45 : 0.57), 0), fits = (g, text, i, all) => Math.min(g.lid > 22 ? 15 : 13.5, (g.jars[i][2] - (all ? 18 : 34)) / wide(text));
  const written = (g, text, i, bad, all) => `<b class="kinds-text${bad ? ' kinds-no' : ''}${all ? ' kinds-all' : ''}" style="font-size:${f1(Math.max(9, fits(g, text, i, all)))}px">${TR.esc(text)}</b>`;
  /** The first of these texts that can be read on the label of jar i; the last one always can. */
  const legible = (g, i, l) => l.find(t => (g.jars[i][2] - 34) / wide(t) >= 9) || l[l.length - 1];
  /** The four labels at the end, or their short forms if one of them would get too small and the short form says it all. v: the answers of the jars */
  const named = (d, g, v) => !d.labels.some((t, i) => fits(g, t, i, true) < 11) ? d.labels : d.short || (['sum', 'gap', 'num', 'seat', 'many'].includes(d.kind[0]) ? v.map(x => short(d.kind, x)) : d.labels);
  const blank = '<i class="kinds-blank"></i>', known = w => w.done || w.told, truth = d => { const e = entries(d, { k: d.kind, w: 0 }).find(x => x.stop === 3); return e.labels.concat([e.v]); };
  function shelf(d, w, box) {
    const g = geometry(d, box), end = known(w), v = end ? truth(d) : null, L = end && named(d, g, v);
    const jar = (i, cards) => { const [x, y, jw, h] = g.jars[i]; return `<div class="kinds-jar${i === 3 ? ' kinds-new' : ''}" style="${put(x, y, jw, h)}"><div class="kinds-lid" style="height:${g.lid}px"><em>${i === 3 ? 'new' : i + 1}</em><span class="kinds-label" data-at="l${i}">${end ? written(g, L[i], i, false, true) : blank}</span></div><div class="kinds-in" data-at="j${i}" style="height:${h - g.lid - 3}px">${cards}</div></div>`; };
    return `<div class="kinds-shelf" style="width:${g.w}px;height:${g.H}px">${d.jars.map((j, i) => jar(i, inside(d, g, j, end && d.kind, end && v[i]))).join('')}${jar(3, filled(d, g, w, end && d.kind, end && v[3]))}</div>`;
  }

  const Num = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six'], ASK = 'Every jar has its own rule, all of one kind. Which cards belong in the new jar?', inWords = (d, k, v) => K[k[0]].say(v, ...k.slice(1), d);
  const P = TR.place({
    id: 'kinds', name: 'Every jar its rule', version: 1, ruleFits: true, ASK, Q: { K, library, keys, common, own, allowed, trial, entries, says, rival, pick, views, reason, weight, tell, label, figs, cost },
    how: 'Every jar keeps to a rule of its own, and all the rules are of one kind. One card lies in the new jar. Tap all the cards that belong with it; they go into the jar. A second tap takes a card out again.',
    levels: ['One look per jar', 'A fixed place', 'How many, how much', 'What is not there', 'What changes, what stays', 'Rules about rules'],
    ideas: [], script: {},
    controls() {
      const c = (s, f) => [[s, f, 2, 1]], jars = [[c(0, 0), c(0, 1), c(0, 2)], [c(1, 2), c(1, 0), c(1, 1)], [c(3, 1), c(3, 2), c(3, 0)]];
      return { ask: ASK, data: { n: 1, looks: [0, 1], most: 1, jars, one: c(2, 2), six: [c(1, 2), c(2, 0), c(0, 2), c(3, 1), c(2, 1), c(1, 0)], kind: ['all', 0], labels: ['circles', 'squares', 'diamonds', 'triangles'], right: 'Every jar gets its label.', why: 'Every jar has one shape: circles, squares, diamonds. In the new one: triangles.' }, answer: [0, 1, 0, 0, 1, 0], d: 0,
        guide: [{ say: 'One shape for each jar. In the new one lies a triangle. Tap another triangle.', at: 's1' }, { say: 'It went in. One more triangle belongs with it.', at: 's4' }, { say: 'Now check. Every jar gets its label.', at: 'main' }] };
    },

    start: it => ({ on: it.data.six.map(() => 0) }),
    plate(it, w, box) { last = box; return shelf(it.data, w, box); },
    tools(it, w, box) {
      const d = it.data, g = geometry(d, last), tw = Math.floor((Math.min(box.w, 536) - 14) / 3), th = Math.floor((box.h - 6 - 7) / 2);
      return `<div class="kinds-keys" style="grid-template-columns:repeat(3,${tw}px);grid-auto-rows:${th}px">${d.six.map((c, i) => `<button class="kinds-key" data-do="s${i}" data-at="s${i}" aria-pressed="${!!w.on[i]}" aria-label="${i + 1}: ${sayCard(d, c)}">${face(d, c, tw - 6, th - 6, g.unit)}</button>`).join('')}</div>`;
    },
    toolsHeight: (it, v) => (v.wide ? 112 : v.h < 600 ? 108 : v.h < 700 ? 118 : 164) + (it.guide && v.wide ? 6 : 0),
    tap(it, w, id) { const m = /^s(\d)$/.exec(id); if (!m || known(w) || !it.data.six[+m[1]]) return w; const on = w.on.slice(); on[+m[1]] = 1 - on[+m[1]]; return { on }; },
    main: (it, w) => ({ label: 'Check', ready: !empty(w.on), final: true, why: 'Tap the cards that belong in the new jar first.' }),
    value: (it, w) => w.on.slice(), fill: (it, a) => ({ on: a.map(x => +!!x) }), judge: (it, a) => ({ right: same(a, it.answer) }),
    keys(it) { const k = {}; it.data.six.forEach((_, i) => { k[i + 1] = 's' + i; }); return k; },

    run(it, a) {
      const d = it.data, q = reason(it, a), g = geometry(d, last), now = { on: a };
      if (q.end === 'right') return { end: 'right', say: d.right, steps: P.write(it, a, g), work: { on: a.slice(), done: true } };
      if (q.end === 'none') return { end: 'none', say: `${Num[q.wrong]} ${q.wrong === 1 ? 'doesn’t' : 'don’t'} belong, ${q.open ? `${Num[q.open].toLowerCase()} ${q.open === 1 ? 'is' : 'are'}` : 'nothing is'} missing.`, steps: [{ at: 'j3', show: null, ok: true }] };
      if (q.end === 'part') return { end: 'none', say: `All of that belongs in it. ${Num[q.n]} more ${q.n === 1 ? 'does' : 'do'}, too.`, steps: [{ at: 'j3', show: null, ok: true }] };
      const { k, v, labels, stop, twin, other } = q.q, say = (x, i, sign) => { const t = label(d, k, x), b = short(k, x); return fits(g, t, i) < 11 ? legible(g, i, [b, b.replace(/ \+ /g, '+'), sign || '✓']) : t; }, steps = [{ at: 'l3', show: written(g, say(v, 3), 3), ok: true, t: 'new' }, { at: 'j3', show: filled(d, g, now, k, v), ok: true, t: 'new' }];
      for (let i = 0; i < Math.min(3, stop); i++) steps.push({ at: 'l' + i, show: written(g, say(labels[i], i), i), ok: true, t: i }, { at: 'j' + i, show: inside(d, g, d.jars[i], k, labels[i]), ok: true, t: i });
      if (q.end === 'heavier') return { end: 'heavier', say: other === undefined ? 'That fits too. A simpler kind of rule fills it in another way.' : `That fits too, and so does “${inWords(d, k, other)}”. Another rule decides it.`, steps };
      const said = `“${cap(tell(d, k))}”?`; if (twin >= 0) { const x = labels[stop], j = labels.indexOf(x); steps.push({ at: 'l' + stop, show: written(g, say(x, stop, x === v ? '= new' : `= jar ${j + 1}`), stop, true), ok: false, t: 'stop' }, { at: 'j' + stop, show: inside(d, g, d.jars[stop], k, x), ok: false, t: 'stop' }); return { end: 'breaks', say: twin === 3 ? K[k[0]].say ? `“${cap(inWords(d, k, v))}”? Jar ${stop + 1} has that rule already.` : `${said} Then it is jar ${stop + 1} again.` : twin === 4 ? `${said} Then two jars are alike.` : `${said} Then jars ${twin + 1} and ${stop + 1} are alike.`, steps }; }
      const seen = uniq(d.jars[stop].map(c => { const l = keys(d, k, c); return l.length ? short(k, l[0]) : K[k[0]].no || '?'; })); steps.push({ at: 'l' + stop, show: written(g, seen.length > 1 ? legible(g, stop, [seen.slice(0, 2).join(' / ') + (seen.length > 2 ? ' …' : ''), `${seen[0]} / …`, `${seen[0]}/…`, '?']) : '?', stop, true), ok: false, t: 'stop' }, { at: 'j' + stop, show: null, ok: false, t: 'stop' });
      return { end: 'breaks', say: `${said} Jar ${stop + 1} says no.`, steps };
    },
    /** Every jar gets its label, one after the other. */
    write(it, a, g) { const d = it.data, v = truth(d), L = named(d, g, v), s = []; for (let i = 0; i < 4; i++) s.push({ at: 'l' + i, show: written(g, L[i], i, false, true), ok: true, t: i }, { at: 'j' + i, show: i < 3 ? inside(d, g, d.jars[i], d.kind, v[i]) : filled(d, g, { on: a }, d.kind, v[3]), ok: true, t: i }); return s; },
    tell(it) { return { say: it.data.why, steps: P.write(it, it.answer, geometry(it.data, last)), work: { on: it.answer.slice(), told: true } }; },
    refuted(it, a) { const q = reason(it, a); return q.end === 'breaks' ? { at: 'j' + q.q.stop } : null; },
    why: it => it.data.why,
    words(it, w) { const d = it.data, list = l => l.map(c => `[${sayCard(d, c)}]`).join(' '); return d.jars.map((j, i) => `Jar ${i + 1}: ${list(j)}.`).join(' ') + ` New jar: ${list([d.one].concat(d.six.filter((_, i) => w.on[i])))}. Six cards: ${d.six.map((c, i) => `${i + 1} [${sayCard(d, c)}]${w.on[i] ? ' chosen' : ''}`).join(', ')}.`; },
    /** All six in the jar · after the right answer. */
    looks: it => [{ on: it.data.six.map(() => 1) }, Object.assign(P.fill(it, it.answer), { done: true })],
    thumb(it, box) {
      const d = it.data, l = d.jars.map(j => j.slice(0, 2)).concat([[d.one].concat(d.six.filter((_, i) => it.answer[i])).slice(0, 2)]), k = room(d);
      return `<svg viewBox="0 0 160 72" width="${box.w}" height="${box.h}" aria-hidden="true">${l.map((j, i) => { const x = 2 + i * 39.500, u = Math.min(d.most > 2 ? 11 : 18, 33 / k / (d.most === 2 ? 1.9 : 1)); return `<rect x="${f1(x)}" y="4" width="37" height="65" rx="6" fill="none" stroke="${i === 3 ? 'var(--mark)' : 'currentColor'}" stroke-width="${i === 3 ? 1.8 : 1.1}"/><path d="M${f1(x + 4)} 14H${f1(x + 33)}" stroke="${i === 3 ? 'var(--mark)' : 'currentColor'}" stroke-width="1.4"/>${j.map((c, q) => figs(c).map((p, z) => `<g transform="translate(${f1(x + 2 + z * 33 / k * (d.arrow ? 1.45 : 1) + (33 - 33 / k * k) / 2)} ${19 + q * 25})">${W.marks(p, { w: 33 / k, h: 22 }, { most: d.most, max: u })}</g>`).join('')).join('')}`; }).join('')}</svg>`;
    }
  });
})();
