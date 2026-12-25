/* Ideas for One is wrong, with numbers. `say` is what there is to find. `good` is the board as it should be; one number is spoiled, and `fair` keeps the puzzle only if one single change mends it. */
(function () {
  'use strict';
  const TR = globalThis.TR, P = TR.places['flaw.numbers'], num = P.num, span = n => Array.from({ length: n }, (_, i) => i), uniq = l => [...new Set(l)], cap = s => s[0].toUpperCase() + s.slice(1), sum = l => l.reduce((a, b) => a + b, 0), each = n => span(n).map(i => [i]);
  /** The wrong door: a neighbour of the wrong number is made to follow it. */
  function doorOf(it, truth) { const d = it.data, k = it.answer[0], r = P.readings(d, d.t).filter(x => x.id === truth).sort((a, b) => a.bad.length - b.bad.length)[0], l = []; for (const [c] of r.bad) if (c.includes(k)) for (const j of c.slice().sort((a, b) => b - a)) if (j !== k && P.can(d, j)) { const cons = r.cons.filter(x => x[0].includes(j)); for (let v = 0; v < 100; v++) { if (v === d.t[j]) continue; const t = d.t.slice(); t[j] = v; if (cons.every(x => !x[0].includes(k) || x[1](t))) { l.push([j, v]); break; } } }
    return l.find(a => { const q = P.reason(it, a); return q.end === 'breaks' && q.r; }) || l.find(a => P.reason(it, a).end === 'breaks') || null; }
  /** o: { form, C, good, truth, only, wrong: (value, cell) → list of values that could stand there instead, where: cells that may be wrong, waves, tags(numbers), right, why(right value, cell, wrong value), door: (cell, wrong value, numbers) → answer, law } */
  function build(r, o) {
    const no = w => { P.lastWhy = w; return null; }; if (o.good.some(x => !Number.isInteger(x) || x < 0 || x > 99)) return no('range'); const n = o.good.length, cells = r.shuffle(o.where || o.only || span(n));
    for (const k of cells.slice(0, 4)) for (const v of r.shuffle(uniq(o.wrong(o.good[k], k))).filter(v => v !== o.good[k] && v >= 0 && v < 100).slice(0, 3)) {
      const t = o.good.slice(); t[k] = v; const d = { form: o.form, C: o.C, t, waves: o.waves || each(n), tags: o.tags ? o.tags(o.good) : null, right: o.right, why: '' }; if (P.HALF[o.truth]) d.half = P.HALF[o.truth]; if (o.only) d.only = o.only; const bad = P.fair(d, k, o.good[k], o.truth); if (bad) { P.lastWhy = bad; continue; }
      d.why = o.why(o.good[k], k, v, o.good); const it = { data: d, answer: [k, o.good[k]] }, door = o.door ? o.door(k, v, t) : doorOf(it, o.truth); if (door && P.reason(it, door).end !== 'breaks') { P.lastWhy = 'door'; continue; } if (o.law && !door) continue; P.lastWhy = '';
      return Object.assign({ ask: o.ask || 'One number is wrong. Tap it and put it right.', data: d, answer: it.answer, trap: door ? { move: 'fits', answer: door } : null, d: 0.5 }, o.law ? { law: { without: door } } : {});
    }
    return null;
  }
  const add = (id, lv, say, draw, more) => P.ideas.push(Object.assign({ id, lv, say, draw(r, level) { for (let i = 0; i < 12; i++) { const o = draw(r, level); if (!o) continue; const x = build(r, o); if (x) return x; } return null; } }, more || {}));
  const near = (...l) => v => l.flatMap(x => [v + x, v - x]), grow = (a, n, f) => { const l = [a]; while (l.length < n) l.push(f(l[l.length - 1], l.length, l)); return l; }, steps = t => t.map((x, i) => i ? `${x >= t[i - 1] ? '+' : '−'}${Math.abs(x - t[i - 1])}` : '');
  const pairs = (xs, f) => xs.flatMap(x => [x, f(x)]), rights = n => span(n).map(i => 2 * i + 1), rows = n => span(n).map(i => [2 * i, 2 * i + 1]);

  /* ---------- rows ---------- */
  add('doubling', [1, 2], 'Every number is twice the one before.', (r, level) => {
    const up = level === 1 || r.chance(0.4), q = level > 1 && r.chance(0.35) ? 3 : 2, n = q === 3 ? 5 : r.pick([5, 6]), good = grow(q === 3 ? 1 : r.pick(n === 6 ? [1, 2, 3] : [1, 2, 3, 4, 5, 6]), n, x => x * q), down = !up; if (down) good.reverse();
    return { form: 'row', C: n > 5 ? 3 : 5, good, truth: down ? q === 2 ? 'half' : 'third' : 'times', where: span(n).filter(i => i > 0 && i < n - 1), wrong: near(1, 2, 3), tags: t => t.map((x, i) => i ? down ? `÷${q}` : `×${q}` : ''), right: down ? q === 2 ? 'Each one is half the one before.' : 'Three of each make the one before.' : `Each one is ${q === 2 ? 'twice' : 'three times'} the one before.`, why: (v, k) => { const [a, b] = down ? [v, k - 1] : [good[k - 1], k]; return q === 2 ? `${a} and ${a} make ${good[b]}. So it goes from end to end.` : `Three times ${a} make ${good[b]}. So it goes from end to end.`; } };
  });
  add('twobefore', [4, 6], 'Look two back: each number is the two before it together.', (r, level) => {
    const a = r.range(1, 7), b = r.range(1, 9), n = level === 4 ? 6 : 7, good = grow(a, n, (x, i, l) => i === 1 ? b : x + l[i - 2]); if (a === b) return null; const back = level === 6; if (back) good.reverse();
    return { form: 'row', C: 4, good, truth: back ? 'fibdown' : 'fib', wrong: near(1, 2, 3), tags: t => t.map((x, i) => back ? i < n - 2 ? `${t[i + 1]}+${t[i + 2]}` : '' : i > 1 ? `${t[i - 2]}+${t[i - 1]}` : ''), waves: back ? each(n).reverse() : each(n), right: back ? 'Read it from the end: two together make the next.' : 'Two together make the next one.', why: (v, k) => { const i = back ? Math.min(k, n - 3) : Math.max(k, 2), [x, y, z] = back ? [good[i + 2], good[i + 1], good[i]] : [good[i - 2], good[i - 1], good[i]]; return `${x} and ${y} make ${z}. ${back ? 'From the end to the start, two always make the next.' : 'The two before always make the next.'}`; } };
  });
  add('growing', [4, 6], 'Don’t look at the numbers but at the steps between them: each step is a bit longer.', (r, level) => {
    const c = level === 4 ? 1 : r.pick([1, 2, 3]), n = level === 4 ? 7 : 8, s = r.range(1, 4), good = grow(r.range(1, 9), n, (x, i) => x + s + c * (i - 1)); if (level === 6 && r.chance(0.7)) good.reverse(); const l = steps(good);
    return { form: 'row', C: 4, good, truth: 'grow', wrong: near(1, 2), tags: () => l, right: `Each step is ${num(c)} ${good[1] > good[0] ? 'longer' : 'shorter'} than the last.`, why: (v, k) => { const i = Math.max(1, Math.min(k, n - 2)); return `The steps go ${l[i].slice(1)}, ${l[i + 1].slice(1)}${i + 2 < n ? ', ' + l[i + 2].slice(1) : ''} …, each ${num(c)} ${good[1] > good[0] ? 'longer' : 'shorter'} than the one before.`; } };
  });
  add('clock', [5, 7], 'After twelve comes one: it goes round like a clock.', (r, level) => {
    const more = level === 7, s = r.pick(level === 5 ? [2, 5] : [5, 7]), n = more ? 7 : level === 5 ? 8 : 9, good = grow(r.range(1, 12), n, (x, i) => (x + (more ? i : s) - 1) % 12 + 1), fresh = r.chance(0.08); if (new Set(good).size < 5) return null;
    return { form: 'row', C: n > 8 ? 3 : 4, good, truth: more ? 'clockgrow' : 'clock', wrong: v => (s === 2 && !more ? near(2, 4) : near(1, 2))(v).filter(x => x > 0 && x < 13 && (fresh || !good.includes(x))), tags: t => t.map((x, i) => i ? '+' + (more ? i : s) : ''), right: more ? 'One hour on, then two, then three.' : `${cap(num(s))} hours on, every time.`, why: (v, k) => { const i = Math.max(1, k); return `It goes round like a clock${more ? ', each time one hour more' : ''}: ${num(more ? i : s)} ${more && i === 1 ? 'hour' : 'hours'} after ${good[i - 1]} it is ${good[i]}.`; } };
  });
  add('owndigits', [10, 12], 'The row feeds on itself: each number is the one before and its own digits.', (r, level) => {
    const one = level > 10 && r.chance(0.4), back = level === 12, n = level === 10 ? 6 : 7, good = grow(r.range(10, level === 10 ? 29 : 39), n, x => x + (one ? x % 10 : P.dsum(x))); if (new Set(good).size < n || one && back) return null; if (back) good.reverse(); const a = i => back ? [good[i + 1], good[i]] : [good[i - 1], good[i]];
    return { form: 'row', C: 4, good, truth: back ? 'digitsdown' : one ? 'lastdigit' : 'digits', wrong: near(1, 2, 3), waves: back ? each(n).reverse() : each(n), tags: t => t.map((x, i) => { const y = back ? t[i + 1] : t[i - 1]; return y === undefined ? '' : one ? `+${y % 10}` : `+${Math.floor(y / 10)}+${y % 10}`; }), right: one ? 'Each one takes its last digit along.' : back ? 'From the end: each one takes its digits along.' : 'Each one takes its own digits along.', why: (v, k) => { const [x, y] = a(back ? Math.min(k, n - 2) : Math.max(k, 1)); return `${x} and its ${one ? `last digit, ${x % 10},` : `digits, ${Math.floor(x / 10)} and ${x % 10},`} make ${y}. ${back ? 'Read from the end, so it goes on.' : 'So it goes on.'}`; } };
  });
  add('twodigits', [5, 6], 'Two wheels in one number: the tens turn one way, the ones another.', (r, level) => {
    const a = 1, back = level === 6 && r.chance(0.6), b0 = r.pick(level === 5 ? [3, 4, 4, 6] : back ? [3, 4] : [6, 7]), b = back ? 10 - b0 : b0, n = 8, t0 = r.range(1, 2), o0 = r.range(0, 9), good = span(n).map(i => 10 * (t0 + a * i) + (o0 + b * i) % 10), turns = span(n).filter(i => i && (back ? good[i] % 10 > good[i - 1] % 10 : good[i] % 10 < good[i - 1] % 10)); if (good[n - 1] > 99 || turns.length < 2) return null;
    return { form: 'row', C: 4, good, truth: 'wheels', law: true, where: turns.filter(i => i < n - 1), wrong: (v, k) => [good[k - 1] + 10 * a + (back ? -b0 : b)], waves: each(n), tags: () => span(n).map(i => i ? `+${a} ${back ? '−' : '+'}${b0}` : ''), right: 'Tens and ones each go their own way.', why: () => `The tens go ${num(a)} on. The ones go ${num(b0)} ${back ? 'back and go on from 9 after 0' : 'on and begin again after 9'}.`, door: (k, v) => [k + 1, v + 10 * a + (back ? -b0 : b)] };
  }, { law: { id: 'two', holds: [1, 0, 0, 0], breaks: { 1: 'Tens and ones each have a rule of their own.', 2: 'Both digits go on, each in its own way.', 3: 'No money here, only numbers.' } } });

  /* ---------- the left gives the right ---------- */
  add('times', [1, 3], 'The left tells the right: always as many times as much.', (r, level) => {
    const q = r.pick(level === 1 ? [2, 3, 4] : level === 2 ? [3, 4, 5, 6] : [4, 6, 7, 8, 9]), n = level === 1 ? 4 : 5, xs = r.sample(span(9).map(i => i + 1).filter(x => x * q < 73), n); if (xs.every((x, i) => !i || x > xs[i - 1])) return null;
    return { form: 'res', C: 2, good: pairs(xs, x => q * x), only: rights(n), truth: 'mult', wrong: v => [v + 1, v - 1, v + q, v - q], waves: rows(n), tags: () => span(2 * n).map(i => i % 2 ? '×' + q : ''), right: `The right is always ${num(q)} times the left.`, why: (v, k) => `${cap(num(q))} times ${xs[(k - 1) / 2]} is ${v}. Every line does the same.`, door: null };
  });
  add('together', [2, 3], 'Left and right belong together: they always make the same.', (r, level) => {
    const S = r.pick(level === 2 ? [10, 12, 15, 20] : [25, 30, 40, 50]), n = 5, xs = r.sample(span(S - 1).map(i => i + 1).filter(x => 2 * x !== S), n);
    return { form: 'res', C: 2, good: pairs(xs, x => S - x), only: rights(n), truth: 'sum', wrong: near(1, 2, 10), waves: rows(n), tags: () => span(2 * n).map(i => i % 2 ? '=' + S : ''), right: `Left and right always make ${S}.`, why: (v, k) => `${xs[(k - 1) / 2]} and ${v} make ${S}, and so does every other line.`, door: null };
  });
  add('backwards', [2, 4], 'A number is two digits: on the right they have changed places.', (r, level) => {
    const n = level === 2 ? 4 : 5, all = span(90).map(i => i + 10).filter(x => x % 11), z = all.filter(x => x % 10 === 0), xs = r.shuffle(r.sample(all.filter(x => x % 10), n - (level > 2 ? 1 : 0)).concat(level > 2 ? [r.pick(z)] : []));
    return { form: 'res', C: 2, good: pairs(xs, P.rev), only: rights(n), truth: 'back', wrong: v => level === 4 ? [v + 9, v - 9, v + 1, v - 1] : [v + 1, v - 1, v + 10, v - 10], waves: rows(n), tags: () => span(2 * n).map(i => i % 2 ? '⇄' : ''), right: 'The digits change places.', why: (v, k) => `Read ${xs[(k - 1) / 2]} from the back: ${v}. ${v < 10 ? 'Nought in front isn’t written.' : 'Every line does that.'}`, door: null };
  });
  add('price', [6, 8], 'A part is always there, and the rest comes with every piece.', (r, level) => {
    const m = r.pick(level === 6 ? [2, 3, 4, 5] : [3, 4, 5, 6, 7]), q = r.pick(level === 6 ? [2, 3] : level === 7 ? [3, 4, 5] : [4, 5, 6]), xs = r.sample([1, 2, 3, 4, 6, 8], 5), n = 5, twins = [[1, 2], [2, 4], [3, 6], [4, 8]].filter(x => x.every(y => xs.includes(y))); if (m === q) return null; const f = x => m + q * x;
    return { form: 'res', C: 2, good: pairs(xs, f), only: rights(n), truth: 'linear', law: true, ask: 'Pieces on the left, the price on the right. One price is wrong.', wrong: near(1, 2), waves: rows(n), tags: () => span(2 * n).map(i => i % 2 ? `${m}+${q * xs[(i - 1) / 2]}` : ''), right: `${cap(num(m))} are always there, ${num(q)} come with each piece.`, why: (v, k) => `${cap(num(m))} are always there, and each piece costs ${num(q)}. ${xs[(k - 1) / 2]} ${xs[(k - 1) / 2] > 1 ? 'pieces' : 'piece'}: ${m} and ${q * xs[(k - 1) / 2]}.`,
      door: (k, v, t) => { const at = x => 2 * xs.indexOf(x) + 1; for (const [x, y] of r.shuffle(twins)) if (at(y) !== k && at(x) !== k && t[at(y)] !== 2 * t[at(x)]) return [at(y), 2 * t[at(x)]]; return null; } };
  }, { law: { id: 'two', holds: [1, 0, 1, 1], breaks: { 1: 'The price has two parts: the start and the pieces.' } } });

  /* ---------- tables and double rows ---------- */
  add('heads', [7, 9], 'Every row is the same row, only higher up.', (r, level) => {
    const R = level === 9 ? 4 : 3, C = level === 7 ? 3 : 4, a = r.sample(span(12).map(i => i + 1), C), b = [0].concat(r.sample(span(14).map(i => i + 1), R - 1)), h = r.shuffle(b), good = h.flatMap(x => a.map(y => x + y)); if (new Set(a.slice(1).map((x, i) => x - a[i])).size < 2) return null;
    return { form: 'table', C, good, truth: 'lift', wrong: near(1, 2, 3), waves: span(R).map(i => span(C).map(c => i * C + c)), tags: t => t.map((x, i) => i % C ? `${x >= t[i - 1] ? '+' : '−'}${Math.abs(x - t[i - 1])}` : ''), right: 'Every row takes the same steps.', why: (v, k, w, t) => { const c = Math.max(1, k % C), s = a[c] - a[c - 1]; return `From column ${c} to column ${c + 1} it is always ${Math.abs(s)} ${s > 0 ? 'more' : 'less'}, in every row.`; } };
  });
  add('bill', [8, 10], 'The last row and the last column are sums. Where a wrong row and a wrong column cross, there it is.', (r, level) => {
    const R = level === 10 ? 4 : 3, C = level === 8 ? 3 : 4, m = span(R - 1).map(() => span(C - 1).map(() => r.range(1, 9))), full = m.map(l => l.concat(sum(l))), good = full.concat([span(C).map(c => sum(full.map(l => l[c])))]).flat();
    return { form: 'table', C, good, truth: 'bill', wrong: near(1, 2, 3), waves: span(R).map(i => span(C).map(c => i * C + c)), tags: t => t.map((x, i) => i % C === C - 1 || i >= (R - 1) * C ? '=' : ''), right: 'The sums stand at the side and below.', why: (v, k) => { const i = Math.floor(k / C), c = k % C; return `The last column and the last row are sums. Row ${i + 1} and column ${c + 1} were both off, and there they cross.`; } };
  });
  add('ledger', [8, 11], 'Below stands the sum so far. Several sums look wrong, and one number above is.', (r, level) => {
    const n = level === 8 ? 5 : 6, back = level === 11, left = level === 10, top = span(n).map(() => r.range(1, 9)), S = 5 * r.range(9, 16), low = span(n).map(i => left ? S - sum(top.slice(0, i + 1)) : sum(back ? top.slice(i) : top.slice(0, i + 1))); if (new Set(top).size < n - 1) return null;
    return { form: 'two', C: n, good: top.concat(low), truth: left ? 'left' : back ? 'tocome' : 'sofar', where: r.chance(0.7) ? span(n) : span(n).map(i => n + i), wrong: near(1, 2), waves: back ? span(n).reverse().map(i => [i, n + i]) : span(n).map(i => [i, n + i]), tags: () => span(2 * n).map(i => i >= n ? (left ? '−' : '+') + top[i - n] : ''), right: left ? 'Below stands what is left.' : back ? 'Below stands the sum from there to the end.' : 'Below stands the sum so far.', why: (v, k) => { const c = k % n, b = back ? c + 1 : c - 1; return left ? `Below stands what is left. ${b >= 0 ? `${low[b]} less ${top[c]} is ${low[c]}` : `It began with ${S}, and ${top[0]} went`}.` : back ? `Below stands the sum from there to the end: ${b < n ? `${low[b]} and ${top[c]} make ${low[c]}` : `${top[c]} alone`}.` : `Below stands the sum so far: ${b >= 0 ? `${low[b]} and ${top[c]} make ${low[c]}` : `${top[c]} alone`}.`; } };
  });
  add('ranks', [10, 12], 'The number below counts: how many before it are smaller?', (r, level) => {
    const n = 6, up = level === 11, after = level === 12, top = r.sample(span(9).map(i => i + 1), n), low = top.map((x, i) => (after ? top.slice(i + 1) : top.slice(0, i)).filter(y => up ? y > x : y < x).length); if (new Set(low).size < 3) return null;
    return { form: 'two', C: n, good: top.concat(low), only: span(n).map(i => n + i), truth: after ? 'rankafter' : up ? 'rankup' : 'rank', where: span(n).slice(after ? 0 : 1, after ? n - 1 : n).map(i => n + i), wrong: v => [v + 1, v - 1], waves: span(n).map(i => [i, n + i]), tags: null, right: `Below: how many ${after ? 'after' : 'before'} it are ${up ? 'bigger' : 'smaller'}.`, ask: 'One number in the lower row is wrong. Put it right.', why: (v, k) => `Below stands how many ${after ? 'after' : 'before'} it are ${up ? 'bigger' : 'smaller'}. ${after ? 'After' : 'Before'} the ${top[k - n]} there ${v === 0 ? 'is none' : v === 1 ? 'is one' : `are ${num(v)}`}.`, door: null };
  });

  /* how the screen works: four taps, nothing to find */
  P.controls = () => ({ ask: 'One number is wrong. Tap it and put it right.', data: { form: 'row', C: 3, t: [10, 20, 30, 44, 50, 60], waves: each(6), tags: ['', '+10', '+10', '+10', '+10', '+10'], right: 'Always ten more.', why: 'It is always ten more: after 30 comes 40.' }, answer: [3, 40], trap: null, d: 0,
    guide: [{ say: 'Always ten more, but one is wrong. Tap it.', at: 'c3' }, { say: 'After 30 comes 40. Type a 4 …', at: 'd4' }, { say: '… and a 0.', at: 'd0' }, { say: 'Now it fits. Tap Check.', at: 'main' }] });

  /* ---------- Show me ---------- */
  const fit = (at, ...l) => ({ at, say: l.find(x => x.split(/\s+/).length <= 16) }), quoted = it => { if (!it.trap) return null; const q = P.reason(it, it.trap.answer); return q.r && q.stop !== it.answer[0] ? { at: 'c' + q.stop, rule: cap(q.r.tell) } : null; };
  TR.helps['flaw.numbers'] = {
    ask: 'fits', kind: 'Say the pattern in words. Then walk along it, number by number.',
    where(it) {
      const q = quoted(it), d = it.data, t = d.t, bad = it.answer[0], C = d.C; if (q && !d.law) return fit(q.at, `“${q.rule}”? The ${t[+q.at.slice(1)]} says no.`);
      if (d.form === 'res') { const x = span(t.length / 2).find(i => 2 * i + 1 !== bad); return fit('c' + (2 * x + 1), `Look at this line alone. What turns ${t[2 * x]} into ${t[2 * x + 1]}?`); }
      if (d.form === 'two') { const n = t.length / 2, x = span(n).find(i => i && i !== bad % n && (i - 1) !== bad % n) || (bad % n ? 0 : n - 1); return fit('c' + (n + x), `Above a ${t[x]}, below a ${t[n + x]}. How do the two rows belong together?`); }
      if (d.form === 'table') { const R = t.length / C, x = span(R).find(i => i !== Math.floor(bad / C)); return fit('c' + x * C, `Take this row alone, from ${t[x * C]} to ${t[x * C + C - 1]}. Then look for the same in another row.`); }
      const i = span(t.length - 1).find(i => i !== bad && i + 1 !== bad), s = t[i + 1] - t[i]; return fit('c' + i, `Start here: from ${t[i]} to ${t[i + 1]} it is ${Math.abs(s)} ${s < 0 ? 'less' : 'more'}. And from step to step?`);
    },
    decided(it) { const q = quoted(it); return q ? fit(q.at, `“${q.rule}” breaks here, and this number is fine.`) : null; }
  };
})();
