/* The ideas of Crack the lock. Every idea is one thing to understand; draw() makes a lock from it, and build() keeps it only if it holds.
   With one key: exactly one key fits everything, and every key on the rack is needed for that. With more keys: somebody who asks well opens it within them, whatever the lock says;
   somebody who only ever tries keys that may be the right one is lucky in 66 to 90 of 100 (`luck`), but that is not counted as known. All keys are listed and tried, nothing is estimated. */
(function () {
  'use strict';
  const TR = globalThis.TR, P = TR.places.code, C = P.C, { says, every, could, left, num } = C, same = TR.same, seq = n => Array.from({ length: n }, (_, i) => i);
  const text = k => k.join(''), list = l => l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' and ' + l[l.length - 1], big = s => s[0].toUpperCase() + s.slice(1);
  const tries = (n, f) => { for (let i = 0; i < n; i++) { const x = f(i); if (x) return x; } return null; };

  /* ---------- how many keys does somebody need who asks well? Keys are numbers here: their place in the list of all keys ---------- */
  const books = new Map();
  /** What the lock says to every key for every right key: m[k * size + c]. */
  function book(d) {
    const id = d.lock + d.n + d.h; let b = books.get(id); if (b) return b; const l = every(d.n, d.h), N = l.length, m = new Uint8Array(N * N); for (let k = 0; k < N; k++) for (let c = 0; c < N; c++) m[k * N + c] = says(d, l[k], l[c]);
    if (books.size > 12) books.clear(); books.set(id, b = { l, N, m, most: d.lock === 'steps' ? d.n * (d.h - 1) + 1 : d.lock === 'high' ? d.n + 2 : d.n + 1, memo: new Map() }); return b;
  }
  const at = (d, k) => { let i = 0; for (const v of k) i = i * d.h + v - 1; return i; };
  /** The keys of L sorted by what the lock would say to k; k itself is left out, it opens. */
  function split(b, L, k) { const by = []; for (const c of L) if (c !== k) { const v = b.m[k * b.N + c]; (by[v] = by[v] || []).push(c); } return by.filter(Boolean); }
  /** Is there a way to open it with m keys for certain, if it may be any of L? The best first key, or -1. */
  function sure(b, L, m) {
    if (L.length === 1) return L[0]; if (!L.length || m < 2) return -1; if (m === 2 && L.length > b.most) return -1;
    const id = m + '|' + L.join(); let out = b.memo.get(id); if (out !== undefined) return out; out = -1;
    let cap = 1; for (let i = 2; i < m; i++) cap = 1 + (b.most - 1) * cap;                // so many can be told apart at most with the keys left after this one
    const c0 = [], n = new Uint16Array(b.most);
    for (let k = 0; k < b.N; k++) { n.fill(0); let top = 0, sum = 0; for (let i = 0; i < L.length; i++) if (L[i] !== k) { const v = ++n[b.m[k * b.N + L[i]]]; sum += 2 * v - 1; if (v > top) top = v; } if (top <= cap && top < L.length) { if (m === 2) { out = k; if (L.includes(k)) break; } else c0.push([sum, k]); } }
    if (m > 2) { c0.sort((x, y) => x[0] - y[0]); for (const [, k] of c0.slice(0, 30)) if (split(b, L, k).sort((x, y) => y.length - x.length).every(l => sure(b, l, m - 1) >= 0)) { out = k; break; } }
    if (b.memo.size > 4000) b.memo.clear(); b.memo.set(id, out); return out;
  }
  /** Somebody who only tries keys that may still be the right one: how often is the lock open after m of them? */
  function lucky(b, L, code, m) {
    if (!L.length) return 0; if (m === 1) return 1 / L.length; let s = 0;
    for (const k of L) if (k === code) s++; else { const v = b.m[k * b.N + code]; s += lucky(b, L.filter(c => c !== k && b.m[k * b.N + c] === v), code, m - 1); }
    return s / L.length;
  }

  /** The same player: how often was it known when it opened? One key was left, or the keys that were left would have done whatever the lock had said (the rule of the item screen). */
  function knows(b, L, code, m) {
    if (!L.length) return 0; let s = 0;
    for (const k of L) if (k === code) s += L.length === 1 || (m > 1 && split(b, L, k).every(l => sure(b, l, m - 1) >= 0)) ? 1 : 0; else if (m > 1) { const v = b.m[k * b.N + code]; s += knows(b, L.filter(c => c !== k && b.m[k * b.N + c] === v), code, m - 1); }
    return s / L.length;
  }

  /** o: { lock, n, h, code, ks: keys on the rack, fact, liar: [row, what it says], note, heap: true = the tags fell off, keys: [least, most] the player may need (1 on levels 1 to 4), luck, known: how often a player who only tries possible keys may open it, and may be sure of it (0.4),
           hold: true = no possible key is a safe first question, few, many: how many keys may be possible at the start (at most 14), free: true = a row may be superfluous, trap, without, turned, why(d), win(d), d } */
  function build(r, level, o) {
    const d = { look: [r.int(4), r.range(1, 4), r.int(3)], lock: o.lock || 'fit', n: o.n, h: o.h, code: o.code, rows: [], keys: 1, fact: o.fact || null, liar: null, note: !!o.note, heap: null, good: [], why: '', win: '' };
    d.rows = (o.ks || []).map(k => ({ k, a: o.note || o.heap ? null : says(d, k) })); if (o.heap) d.heap = C.pile(d, o.code); if (o.liar) { d.liar = o.liar[0]; if (d.rows[d.liar].a === o.liar[1]) return null; d.rows[d.liar].a = o.liar[1]; }
    if (o.fact && !C.FACT[o.fact](o.code, o.h)) return null;
    if (d.rows.some(x => same(x.k, o.code)) || d.rows.some((x, i) => d.rows.some((y, j) => j > i && same(x.k, y.k)))) return null;
    const L = left(d, []); if (!L.some(c => same(c, o.code))) return null;
    const [lo, hi] = o.keys || [1, 1];
    if (hi === 1) {
      if (L.length !== 1) return null;
      if (!o.free && !o.note && !o.heap && d.liar === null) for (let i = 0; i < d.rows.length; i++) { const e = Object.assign({}, d, { rows: d.rows.filter((_, j) => j !== i) }); if (left(e, []).length < 2) return null; }
    } else {
      if (L.length < Math.max(lo + 1, o.few || 0) || L.length > (o.many || 14)) return null;
      const b = book(d), I = L.map(k => at(d, k)), c = at(d, o.code); let m = 0; for (let q = lo; q <= hi && !m; q++) if (sure(b, I, q) >= 0) m = q; if (!m) return null;
      if (o.hold && I.some(k => split(b, I, k).every(l => sure(b, l, m - 1) >= 0))) return null;
      if (lucky(b, I, c, m) > (o.luck || 0.6) || knows(b, I, c, m) > (o.known || 0.4)) return null;
      d.keys = m; const been = new Set(d.rows.map(x => at(d, x.k)));
      for (let l = I, q = m; q > 1; q--) {                                                // the way of a good player who has no luck
        let k = sure(b, l, q); if (k === c || been.has(k)) { const g = seq(b.N).filter(k => k !== c && !been.has(k) && split(b, l, k).every(x => sure(b, x, q - 1) >= 0)); if (!g.length) return null; k = r.pick(g); }
        d.good.push(b.l[k]); been.add(k); const v = b.m[k * b.N + c]; l = l.filter(x => x !== k && b.m[k * b.N + x] === v); if (q === 2 && l.length !== 1) return null;
      }
    }
    const it = { data: d }; let trap = o.trap === undefined ? null : typeof o.trap === 'function' ? o.trap(d, L) : o.trap; if (trap && (same(trap, o.code) || !P.refuted(it, trap))) trap = null;
    if (o.trap !== undefined && !trap && o.need) return null;
    if (o.without && (same(o.without, o.code) || !P.refuted(it, o.without))) return null;
    d.why = o.why(d); d.win = o.win(d);
    return { ask: 'Cut the key that opens it.', data: d, answer: d.code, trap: trap ? { move: d.keys > 1 ? 'settle' : 'fits', answer: trap } : null, law: o.without ? { without: o.without, turned: !!o.turned } : null, d: TR.clamp(0.15 + 0.1 * d.rows.length + 0.13 * (d.keys - 1) + (o.d || 0), 0, 0.95) };
  }
  const any = (r, n, h) => seq(n).map(() => r.range(1, h));
  const other = (r, v, h) => { const x = r.range(1, h - 1); return x < v ? x : x + 1; };
  /** The first key that fits all but the rows left out: what somebody says who overlooks them. */
  const missing = (d, out) => { const e = Object.assign({}, d, { rows: d.rows.filter((_, i) => !out.includes(i)) }); return left(e, []).find(c => !same(c, d.code)) || null; };
  const overlooks = r => d => { for (const i of r.shuffle(seq(d.rows.length))) { const t = missing(d, [i]); if (t) return t; } return null; };
  /** With keys of one's own: the first possible key, tried and not it. */
  const first = d => left(d, []).find(c => !same(c, d.code) && !d.good.some(g => same(g, c))) || null;
  const WHICH = ['first', 'second', 'third', 'fourth', 'fifth'];

  P.ideas = [
    /* ---------- the keys on the rack say it all ---------- */
    { id: 'flip', lv: [1, 2], say: 'With two heights the key that is wrong everywhere is the best one: turn every tooth round.', draw(r, level) {
      const n = level < 2 ? r.range(4, 5) : 5, code = any(r, n, 2), turn = k => k.map(v => 3 - v), zero = turn(code); if (new Set(code).size < 2) return null;
      if (level < 2) { const i = r.int(n), one = zero.map((v, j) => j === i ? 3 - v : v), two = r.chance(0.6); return build(r, level, { n, h: 2, code, ks: two ? r.shuffle([zero, one]) : [zero], free: true, trap: one.map((v, j) => j === (i + 1) % n ? 3 - v : v), why: d => `Not one tooth of key ${d.rows.findIndex(x => !x.a) + 1} is right. There are only two heights, so every tooth has to be the other one.`, win: () => 'All wrong is the best answer: turn them all.' }); }
      return tries(200, () => { const ks = seq(r.range(2, 3)).map(() => any(r, n, 2)), o = build(r, level, { n, h: 2, code, ks, trap: overlooks(r), need: true, why: d => low(d), win: d => d.rows.some(x => x.a < 2) ? 'Nearly all wrong is nearly right.' : 'With two heights, wrong means the other one.' }); return o && o.data.rows.some(x => x.a < 2 || x.a > n - 2) && !o.data.rows.some(x => x.a === 0 || x.a === n - 1) ? o : null; });
    } },
    { id: 'zeros', lv: [1, 3], say: 'A key with nothing right takes one height away in every place; two of them may leave only one.', draw(r, level) {
      const n = level < 2 ? 3 : 4, h = 3, code = any(r, n, h);
      if (level < 2 || r.chance(level < 3 ? 0.5 : 0.25)) { const a = code.map(v => other(r, v, h)), b = code.map((v, i) => 6 - v - a[i]); return build(r, level, { n, h, code, ks: [a, b], trap: overlooks(r), why: () => 'Two keys with nothing right: in every place two of the three heights are out. Only the third one is left.', win: () => 'Nothing right, twice, and it is open.' }); }
      return tries(200, () => { const z = code.map(v => other(r, v, h)), ks = r.shuffle([z].concat(seq(2).map(() => any(r, n, h)))), o = build(r, level, { n, h, code, ks, trap: d => missing(d, [d.rows.findIndex(x => !x.a)]), need: true, why: d => `Key ${d.rows.findIndex(x => !x.a) + 1} has nothing right, so it takes a height away in every place. That is worth more than any other answer here.`, win: d => `Key ${d.rows.findIndex(x => !x.a) + 1} had nothing right, and that told the most.` }); return o && o.data.rows.filter(x => !x.a).length === 1 && o.data.rows.every(x => x.a < n - 1) ? o : null; });
    } },
    { id: 'change', lv: [2, 4], say: 'If only one tooth was changed, the difference between two answers tells about that tooth.', draw(r, level) {
      const n = level < 3 ? 3 : 4, h = level < 4 ? 3 : r.range(3, 4);
      return tries(300, () => {
        const code = any(r, n, h), ks = [any(r, n, h)]; for (const j of r.shuffle(seq(n))) { const k = ks[ks.length - 1].slice(); k[j] = other(r, k[j], h); ks.push(k); }      // every tooth is changed once
        const o = build(r, level, { n, h, code, ks, trap: overlooks(r), need: true, why: d => step(d), win: () => 'One tooth changed: that tells which was right.' }); return o && o.data.rows.some((x, i) => i && x.a !== o.data.rows[i - 1].a) ? o : null;
      });
    } },
    { id: 'rest', lv: [3, 6], say: 'What the lock does not count has to be the height you did not ask about.', draw(r, level) {
      const n = 4, h = 3, [x, y, z] = r.shuffle([1, 2, 3]);
      return tries(300, () => {
        const code = any(r, n, h); if (!code.includes(z)) return null; const ks = r.shuffle([seq(n).map(() => x), seq(n).map(() => y)]).concat(seq(level < 5 ? 2 : r.int(2)).map(() => any(r, n, h)));
        return build(r, level, { n, h, code, ks, keys: level < 5 ? [1, 1] : [2, 3], luck: 0.85, trap: level < 5 ? overlooks(r) : first, need: true, why: d => { const c = [x, y].map(v => code.filter(q => q === v).length), left = n - c[0] - c[1]; return `${big(num(c[0]))} ${x === 1 ? '1' : x}${c[0] === 1 ? '' : 's'}, ${num(c[1])} ${y}${c[1] === 1 ? '' : 's'}: ${c[0] + c[1]} of 4. So ${num(left)} ${left === 1 ? 'tooth has' : 'teeth have'} to be ${z}: that is what ${x} and ${y} leave open.`; }, win: () => `What the ${x}s and ${y}s leave open has to be ${z}.` });
      });
    } },
    { id: 'full', lv: [3, 6], say: 'If two answers together make all the teeth, every tooth is from one of these two keys.', draw(r, level) {
      const n = 4, h = level < 4 ? 3 : 4;
      return tries(300, () => {
        const code = any(r, n, h), a = r.range(1, 3), mine = r.sample(seq(n), a), A = code.map((v, i) => mine.includes(i) ? v : other(r, v, h)), B = code.map((v, i) => mine.includes(i) ? other(r, v, h) : v); if (A.some((v, i) => v === B[i])) return null;
        const ks = [A, B].concat(seq(level < 5 ? r.range(1, 2) : 0).map(() => any(r, n, h)));
        return build(r, level, { n, h, code, ks: r.shuffle(ks), keys: level < 5 ? [1, 1] : [2, 3], luck: 0.85, trap: level < 5 ? overlooks(r) : first, need: true, why: d => { const p = d.rows.findIndex(x => same(x.k, A)), q = d.rows.findIndex(x => same(x.k, B)); return `Keys ${Math.min(p, q) + 1} and ${Math.max(p, q) + 1} share no tooth, and ${d.rows[Math.min(p, q)].a} and ${d.rows[Math.max(p, q)].a} right make all 4. So every tooth is from one of them.`; }, win: d => `Every tooth came from ${[A, B].map(k => d.rows.findIndex(x => same(x.k, k)) + 1).sort().map(i => 'key ' + i).join(' or ')}.` });
      });
    } },
    { id: 'swap', lv: [3, 6], say: 'If no height comes twice and two teeth are right, the other two change places.', draw(r, level) {
      const n = 4, h = 4;
      return tries(300, () => {
        const code = r.shuffle([1, 2, 3, 4]), [i, j] = r.sample(seq(4), 2), k = code.slice(); [k[i], k[j]] = [k[j], k[i]]; const ks = r.shuffle([k].concat(seq(level < 5 ? r.range(1, 2) : r.int(2)).map(() => r.shuffle([1, 2, 3, 4]))));
        return build(r, level, { n, h, code, ks, fact: 'once', keys: level < 5 ? [1, 1] : [2, 3], luck: 0.85, trap: level < 5 ? overlooks(r) : first, need: true, why: d => { const q = d.rows.findIndex(x => x.a === 2); return `Key ${q + 1} has two right. No height comes twice, so the other two heights can only change places.`; }, win: d => `Key ${d.rows.findIndex(x => x.a === 2) + 1}, with two teeth changing places.` });
      });
    } },
    { id: 'high', lv: [3, 7], say: 'A key of one height all along counts how many teeth are lower than that.', draw(r, level) {
      const n = 3, h = level < 5 ? 3 : 4;
      return tries(400, () => {
        const code = any(r, n, h), flat = r.sample(seq(h - 1).map(v => v + 2), level < 5 ? 2 : r.range(1, 2)).map(v => seq(n).map(() => v)), ks = r.shuffle(flat.concat(seq(level < 5 ? r.range(1, 2) : r.int(2)).map(() => any(r, n, h))));
        return build(r, level, { lock: 'high', n, h, code, ks, keys: level < 5 ? [1, 1] : [2, 3], luck: 0.9, many: 20, trap: level < 5 ? overlooks(r) : first, need: true, why: d => { const x = flat.map(k => d.rows.find(q => same(q.k, k))).sort((p, q) => q.a - p.a)[0], v = x.k[0]; return `Key ${d.rows.indexOf(x) + 1} is ${v} all along and ${x.a ? `${num(x.a)} of its teeth ${x.a > 1 ? 'are' : 'is'} too high: so ${num(x.a)} ${x.a > 1 ? 'are' : 'is'} lower than ${v}` : `nothing is too high: so no tooth is lower than ${v}`}. The others say where.`; }, win: () => 'A flat key counts the teeth that are lower.' });
      });
    } },
    /* ---------- your own keys ---------- */
    { id: 'steps', lv: [5, 9], say: 'At the end of the scale the number of steps is a sum; in the middle it mixes up and down.', draw(r, level) {
      const [n, h] = level < 7 ? [3, r.range(4, 5)] : r.pick([[3, 5], [4, 4]]), flat = level < 8;
      return tries(200, () => {
        const code = any(r, n, h), end = r.chance(0.5) ? 1 : h, ks = [flat ? r.chance(0.6) ? seq(n).map(() => end) : seq(n).map(() => r.pick([1, h])) : any(r, n, h)].concat(flat && r.chance(0.5) ? [seq(n).map(() => r.pick([1, h]))] : []);
        const o = build(r, level, { lock: 'steps', n, h, code, ks: r.shuffle(ks), keys: [2, 3], luck: 0.88, many: 16, trap: first, need: true, why: d => { const x = d.rows.find(x => x.k.every(v => v === end)); return flat && x ? `All ${end === 1 ? 'low' : 'high'} and ${x.a} off: so the heights make ${TR.sum(code)} together. Change one tooth to the other end, and the difference tells that tooth.` : `Keys made of 1s and ${h}s tell more than keys in the middle: there a step can only go one way.`; }, win: () => 'The ends of the scale tell more than the middle.' }); if (!o) return null;
        const b = book(o.data), L = left(o.data, []).map(k => at(o.data, k)), best = f => Math.min(...b.l.map((k, i) => f(k) ? split(b, L, i).reduce((s, l) => s + l.length * l.length, L.includes(i) ? 1 : 0) : 1e9)); return best(k => k.every(v => v === 1 || v === h)) < best(k => k.every(v => v > 1 && v < h)) ? o : null;      // and that is true here
      });
    } },
    { id: 'mirror', lv: [5, 8], say: 'If both halves are the same, one key can ask about two heights at once.', draw(r, level) {
      const n = level < 7 ? 4 : 5, h = level < 7 ? 4 : r.range(3, 4);
      return tries(200, () => {
        const half = any(r, Math.ceil(n / 2), h), code = seq(n).map(i => half[Math.min(i, n - 1 - i)]), ks = [any(r, n, h)];
        return build(r, level, { n, h, code, ks, fact: 'mirror', keys: [2, 4], luck: 0.85, many: 16, trap: first, need: true, why: () => 'Both ends have the same height. A key with two different ends asks about two heights at once, though it can’t be the right one.', win: () => 'Both halves the same: one key, two questions.' });
      });
    } },
    { id: 'uses', lv: [5, 8], say: 'If every height has to be there, one of them comes twice, and an answer tells more.', draw(r, level) {
      const n = 4, h = 3;
      return tries(200, () => {
        const code = any(r, n, h), ks = seq(level < 7 ? 2 : r.range(2, 3)).map(() => any(r, n, h));
        return build(r, level, { n, h, code, ks, fact: 'all', keys: level < 7 ? [2, 2] : [3, 3], many: level < 8 ? 7 : 9, luck: 0.85, trap: first, need: true, why: () => { const v = [1, 2, 3].find(v => code.filter(q => q === v).length > 1); return `Four teeth, three heights, and all of them are there: so exactly one comes twice. Here it is the ${v}.`; }, win: () => `Only one height comes twice: the ${[1, 2, 3].find(v => code.filter(q => q === v).length > 1)}.` });
      });
    } },
    { id: 'nowin', lv: [7, 12], say: 'A key that surely is wrong can tell more than one that may be right.', draw(r, level) {
      const [n, h, keys, rack, few, many] = [[3, 4, 2, 2, 3, 3], [4, 3, 2, 3, 3, 3], [4, 4, 2, 3, 3, 3], [5, 3, 2, 3, 3, 5], [4, 4, 3, 2, 5, 9], [5, 3, 3, 2, 5, 10]][level - 7];      // more teeth or heights, then three keys of one's own and more keys that fit. Other mixtures do not exist (counted)
      return tries(400, () => {
        const code = any(r, n, h), ks = seq(rack).map(() => any(r, n, h));
        return build(r, level, { n, h, code, ks, keys: [keys, keys], few, many, hold: true, luck: 0.67, trap: first, need: true, why: d => `${big(num(left(d, []).length))} keys were still possible, and none of them was a safe question. ${text(d.good[0])} can’t be it, but ${d.keys < 3 ? 'it tells them all apart' : 'after it two are enough'}.`, win: () => 'The best question was a key that couldn’t be it.' });
      });
    } },
    /* ---------- torn notes and a lie ---------- */
    { id: 'note', lv: [8, 12], say: 'What somebody tries next gives away what they had heard.', draw(r, level) {
      const n = 3, h = level < 10 ? 3 : r.range(3, 4), m = level < 10 ? 3 : 4;
      return tries(400, () => {
        const code = any(r, n, h), d0 = { lock: 'fit', n, h, fact: null }, ks = [any(r, n, h)]; if (same(ks[0], code)) return null;
        while (ks.length < m) { const l = every(n, h).filter(c => !same(c, code) && !ks.some(k => same(k, c)) && ks.every(k => says(d0, k, c) === says(d0, k, code))); if (!l.length) return null; ks.push(r.pick(l)); }
        return build(r, level, { n, h, code, ks, note: true, keys: [1, 1], trap: d => every(n, h).find(c => !same(c, code) && C.against(d, c, []) > 0) || null, why: d => `Key 2 fitted all that key 1 had told. So the answer to key 1 was ${says(d, ks[0], ks[1])}: as many teeth as they share.`, win: () => 'The next key tells what the last answer was.' });
      });
    } },
    { id: 'lie', lv: [9, 12], say: 'One answer is false, and the others give it away: they can’t all stand with it.', draw(r, level) {
      const n = level < 11 ? 3 : 4, h = 3, m = level < 11 ? 4 : 5;
      return tries(500, () => {
        const code = any(r, n, h), ks = seq(m).map(() => any(r, n, h)), i = r.int(m), true_ = says({ lock: 'fit' }, ks[i], code), says_ = r.pick(seq(n).filter(v => v !== true_ && Math.abs(v - true_) < 3));
        return build(r, level, { n, h, code, ks, liar: [i, says_], keys: [1, 1], trap: d => left(Object.assign({}, d, { liar: null, rows: d.rows.slice(0, 2) }), []).find(c => !same(c, code) && C.against(d, c, []) !== -1) || null, need: true, why: d => `Key ${i + 1} said ${says_}; with the right key it is ${true_}. Call any other answer the lie, and no new key fits.`, win: () => `Key ${i + 1} was the lie. The others agree.` });
      });
    } },
    { id: 'heap', lv: [9, 12], say: 'The answers alone, without their keys, can be enough: only one way of hanging them back makes sense.', draw(r, level) {
      const [n, h, m, fact] = level < 10 ? [4, 2, 3] : level < 11 ? [r.range(4, 5), 2, 4] : level < 12 ? [4, 3, 4, 'all'] : r.pick([[4, 3, 5], [4, 4, 4, 'once']]), pool = could({ n, h, fact });
      return tries(900, () => {
        const code = r.pick(pool), ks = seq(m).map(() => any(r, n, h)), t = ks.map(k => says({ lock: 'fit' }, k, code)), once = v => t.filter(x => x === v).length === 1; if (new Set(t).size < 3 || !once(Math.min(...t)) || !once(Math.max(...t)) || t.every((v, i) => !i || v >= t[i - 1]) || t.every((v, i) => !i || v <= t[i - 1])) return null;      // the tags do not simply hang in the order in which they lie there, nor the other way round
        const total = TR.sum(t), i = t.indexOf(Math.min(...t)), j = t.indexOf(Math.max(...t));
        return build(r, level, { n, h, code, ks, fact, heap: true, trap: d => { const l = every(n, h).filter(c => !same(c, code) && !ks.some(k => same(k, c)) && TR.sum(C.pile(d, c)) === total && !same(C.pile(d, c), d.heap)); return l.length ? r.pick(l) : null; }, need: true, d: 0.1,
          why: d => `The ${t[j]} belongs to key ${j + 1} and the ${t[i]} to key ${i + 1}. Hang them any other way, and no key fits.`, win: () => 'Only one way of hanging the tags makes sense.' });
      });
    } },
    /* ---------- with a law ---------- */
    { id: 'nothing', lv: [3, 8], law: { id: 'silence' }, say: 'Nothing right is an answer, too: it takes one height away in every place.', draw(r, level) {
      const n = level < 5 ? 3 : 4, h = level < 5 ? 4 : r.range(3, 4), turned = r.chance(1 / 3), m = level < 5 ? 3 : 4;
      return tries(500, () => {
        const code = any(r, n, h), z = code.map(v => other(r, v, h)), ks = r.shuffle([z].concat(seq(m - 1).map(() => any(r, n, h)))), i = ks.indexOf(z); let w = null;
        if (turned && !z.some(v => code.includes(v))) return null;                          // turned: a height of the key with nothing right is there after all, only in another place
        return build(r, level, { n, h, code, ks, turned, get without() { return w; }, trap: d => { const l = left(Object.assign({}, d, { rows: d.rows.filter((_, j) => j !== i) }), []).filter(c => !same(c, code)); w = l.length ? l[0] : null; return w; }, need: true, d: 0.1,
          why: d => turned ? `Nothing right in key ${i + 1} only means: not in these places. ${big(list([...new Set(z.filter(v => code.includes(v)))].map(String)))} ${new Set(z.filter(v => code.includes(v))).size > 1 ? 'are' : 'is'} there after all, in another place.` : `Key ${i + 1} has nothing right. That takes one height away in every place, and only ${text(code)} is left.`, win: () => turned ? `Key ${i + 1}: not there, but somewhere else.` : `Nothing right in key ${i + 1}, and that settled it.` });
      });
    } }
  ];
  /** Two heights: what the keys with the clearest answers say. */
  const low = d => { const i = d.rows.map((x, j) => [Math.min(x.a, d.n - x.a), j]).sort((a, b) => a[0] - b[0])[0][1], a = d.rows[i].a; return a < d.n / 2 ? `Key ${i + 1} has only ${num(a)} right, so ${num(d.n - a)} teeth have to be turned round. The other ${d.rows.length > 2 ? 'keys tell' : 'key tells'} which.` : `Key ${i + 1} has ${num(a)} right, so only ${num(d.n - a)} ${d.n - a === 1 ? 'tooth has' : 'teeth have'} to be turned round. The other ${d.rows.length > 2 ? 'keys tell' : 'key tells'} which.`; };
  /** What the clearest step of a chain says. */
  const step = d => { for (let i = 1; i < d.rows.length; i++) { const x = d.rows[i - 1], y = d.rows[i], j = x.k.findIndex((v, q) => v !== y.k[q]); if (x.a !== y.a) return `From key ${i} to key ${i + 1} only the ${WHICH[j]} tooth changed, and the lock said ${y.a > x.a ? 'one more' : 'one less'}. So ${y.a > x.a ? y.k[j] : x.k[j]} is right there.`; } return ''; };

  /* ---------- the first puzzles ---------- */
  P.controls = () => ({
    ask: 'Cut the key that opens it.', answer: [2, 1, 2],
    data: { look: [0, 1, 0], lock: 'fit', n: 3, h: 2, code: [2, 1, 2], rows: [{ k: [1, 2, 1], a: 0 }], keys: 1, fact: null, liar: null, note: false, heap: null, good: [], why: 'Not one tooth of key 1 is right. There are only two heights, so every tooth has to be the other one.', win: 'All wrong, so every tooth is the other one.' },
    guide: [{ say: 'Key 1 was 1, 2, 1, and 0 teeth were right. So the first isn’t 1. Tap 2.', at: 'h2' }, { say: 'The second tooth isn’t 2. Tap 1.', at: 'h1' }, { say: 'And the last one?', at: 'h2' }, { say: 'Now put your key in.', at: 'main' }]
  });
  P.script = {
    first_high: () => ({
      ask: 'Cut the key that opens it.', answer: [1, 3, 2], level: 3, sister: 'high',
      data: { look: [2, 3, 1], lock: 'high', n: 3, h: 3, code: [1, 3, 2], rows: [{ k: [2, 2, 2], a: 1 }, { k: [3, 3, 3], a: 2 }, { k: [2, 1, 3], a: 2 }], keys: 1, fact: null, liar: null, note: false, heap: null, good: [], why: 'A 1 is never too high, so in key 3 the others are. Key 2 adds: one tooth is a 3.', win: 'A flat key counts the teeth that are lower.' },
      guide: [{ say: 'Another lock! A 1 is never too high, so in key 3 the 2 is. Tap 1.', at: 'h1' }, { say: 'All at 3: two too high, so one tooth is a 3. Not the last. Tap 3.', at: 'h3' }, { say: 'The last is lower than 3. All at 2: only one too high, so it’s a 2.', at: 'h2' }, { say: 'In with it!', at: 'main' }]
    }),
    first_steps: () => ({
      ask: 'Cut the key that opens it.', answer: [3, 1, 2], level: 5, sister: 'steps',
      data: { look: [1, 2, 0], lock: 'steps', n: 3, h: 3, code: [3, 1, 2], rows: [{ k: [1, 1, 1], a: 3 }, { k: [3, 1, 1], a: 1 }], keys: 2, fact: null, liar: null, note: false, heap: null, good: [[3, 2, 1]], why: 'The first tooth went up two steps and the lock said two less: 3 is right. One step is left, for one of the others.', win: 'Fewer steps off means the right way.' },
      guide: [{ say: 'This lock counts steps. First tooth at 3: two steps fewer, so 3 is right.', at: 'h3' }, { say: 'One step is left. Try it on the second tooth.', at: 'h2' }, { say: 'The last one stays at 1.', at: 'h1' }, { say: 'You have two keys, so ask.', at: 'main' }, { say: '2 off: the step was wrong there. Put the second tooth back.', at: 't1' }, { say: 'To 1.', at: 'h1' }, { say: 'So the last one goes up a step.', at: 'h2' }, { say: 'Now it has to open.', at: 'main' }]
    })
  };
  P.build = build; P.book = book; P.sure = sure; P.lucky = lucky; P.split = split; P.at = at;
})();
