/* The ideas of Probe the box. Every idea is one sentence; draw() makes a box from it, and build() keeps it only if it holds:
   after good tests the lightest machine that fits everything gives the intended answer, nothing as light says something else, the trap is refuted,
   and (from level 5 on) always feeding 0, 1, 2, 10 rarely settles it. */
(function () {
  'use strict';
  const TR = globalThis.TR, W = TR.worlds.machines, P = TR.places.probe, same = TR.same;
  const S = (...s) => ({ s }), range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
  const list = l => l.length < 2 ? String(l[0]) : l.slice(0, -1).join(', ') + ' and ' + l[l.length - 1];
    const LAZY = [0, 1, 2, 10], MARGIN = 0.25;

  /** The lightest machines that fit: their answers. */
  const verdict = (alive, answers) => { let lo = 99; for (const m of alive) if (m.e.w < lo) lo = m.e.w; const out = new Map(); for (const m of alive) if (m.e.w <= lo + 1e-9) { const a = answers(m.e); out.set(a.join(), a); } return [...out.values()]; };
  /** o: kind, lib, rule, door, span or pad, shut (also close the numbers beside the question), y, reset, cards, shown, ask: { seq, want }, tests, easy (the runs shown may already decide it), lazy (the lazy list may solve it), why, win, short, move, law, askText, max */
  function build(r, level, o) {
    const kind = o.kind || 'num', asks = o.ask.want.map(i => o.ask.seq[i]), plain = !o.y || o.y === 'lamp' || o.y === 'dial';
    const holes = kind === 'tray' || kind === 'beat' || o.y === 'die' ? [] : [...new Set(asks.map(f => f[0]))].sort((a, b) => a - b);
    const span = (o.span || [0, 12]).slice(), low = kind === 'num' && o.y !== 'die' && !o.cards ? W.lowest(o.rule) : 0; if (span[0] < low) span[0] = low;      // where it would have to go below nothing nobody can feed it
    const shut = o.shut ? range(span[0], span[1]).filter(x => !holes.includes(x) && (holes.includes(x - 1) || holes.includes(x + 1)) && !o.shown.some(f => f[0] === x)) : [];
    if (kind === 'num' && o.y !== 'die' && o.shown.concat(o.ask.seq).some(f => f[0] < span[0])) return null;
    const pad = o.pad || (kind === 'beat' ? [] : o.y === 'die' ? [1, 2, 3, 4, 5, 6] : range(span[0], span[1]).filter(x => !holes.includes(x) && !shut.includes(x)));
    if (o.shut && pad.length - o.shown.length < 4) return null;
    if (plain && kind !== 'tray' && kind !== 'beat' && o.shown.some(f => f !== 'r' && holes.includes(f[0]))) return null;
    const data = { kind, look: [o.cards ? r.pick([0, 3, 5]) : r.int(W.bodies), r.int(W.faces), r.int(4), r.int(W.roofs)], lib: o.lib || 'num', rule: o.rule, door: o.door || null, span, pad, holes, shut, y: o.y || null, cards: o.cards || null, reset: !!o.reset, shown: o.shown, tests: 0, good: [], ask: o.ask, why: o.why, win: o.win, short: o.short || W.tell(o.rule, o.y), note: null };
    if (o.y === 'die' && o.shown.some(f => asks.some(q => same(q, f) || same(q, [f[1], f[0]])))) return null;
    const answers = e => { const x = W.run(e, o.ask.seq); return o.ask.want.map(i => x[i]); };
    const right = answers({ r: o.rule }), it = { data };
    if (right.some(v => !Number.isInteger(v) || v < 0 || v > 99)) return null;
    if (kind === 'num' && (W.below(o.rule, o.ask.seq) || W.below(o.rule, o.shown))) return null;
    if (kind === 'num' && right.length === 1 && o.shown.length && !o.y && right[0] === W.play(o.rule, o.shown).pop()) return null;      // copying the last run
    if ((kind === 'lamp' || kind === 'abc') && right.every(v => v === right[0])) return null;
    let pool = P.pool(it);
    if (!o.reset && kind !== 'tray' && W.play(o.rule, pool).some(v => !Number.isInteger(v) || v < 0 || v > 99)) return null;
    const outs = W.play(o.rule, o.shown); let alive = W.track(data.lib, o.shown, outs), seq = o.shown.slice(), door = null;
    if (o.auto) {                                                               // the door: the lightest machine that fits what is shown and says something else
      const l = alive.filter(m => m.e.w <= (o.autoMax || 9) && !same(answers(m.e), right) && answers(m.e).every(v => Number.isInteger(v) && v >= 0 && v < 100)); if (!l.length) return null;
      l.sort((a, b) => a.e.w - b.e.w); data.door = l[0].e.r;
    }
    if (data.door) {
      const a = answers({ r: data.door }); if (same(a, right) || a.some(v => !Number.isInteger(v) || v < 0 || v > 99)) return null;
      if (kind === 'beat' && !a.includes(1)) return null;
      const d = W.play(data.door, o.shown), n = d.filter((v, i) => o.shown[i] !== 'r' && v === outs[i]).length;
      if (o.doorFits !== undefined ? n < o.doorFits : n < o.shown.filter(q => q !== 'r').length) return null;
      if (n === o.shown.filter(q => q !== 'r').length) door = { e: { r: data.door, w: 0, f: null }, S: null };
    }
    const first = verdict(alive, answers);
    if (!first.length) return null;
    if (!o.easy && first.length === 1 && same(first[0], right)) return null;       // the shown runs give it away
    const ans = new Map(), key = right.join(), start = alive; for (const m of alive) ans.set(m.e, answers(m.e).join() === key);
    const wrong = () => { let lo = 99; for (const m of alive) if (m.e.w < lo && ans.get(m.e)) lo = m.e.w; return lo > 90 ? null : alive.filter(m => m.e.w <= lo + MARGIN && !ans.get(m.e)); };
    const doorIn = () => { if (!data.door) return false; const a = W.play(data.door, seq), b = W.play(o.rule, seq); return same(a, b); };
    const good = [], max = o.max || 4; let bad = wrong();
    while (bad && (bad.length || doorIn())) {
      if (good.length >= max) return null;
      let best = null;
      const fromDoor = doorIn(), used = pool.filter(f => o.reset || kind === 'beat' || !seq.some(q => same(q, f)));
      for (const f of r.shuffle(used)) {
        const v = W.play(o.rule, seq.concat([f])).pop(); let g = 0;
        for (const m of bad) if (W.peek(m, f) !== v) g += Math.pow(3, -m.e.w);
        if (fromDoor && W.play(data.door, seq.concat([f])).pop() !== v) g += 0.5;
        if (g > 0 && (!best || g > best[0] + 1e-12)) best = [g, f, v];
      }
      if (!best) { if (o.reset && seq.length && seq[seq.length - 1] !== 'r') { seq.push('r'); good.push('r'); alive = alive.map(m => W.next(m, 'r')); continue; } return null; }
      const [, f, v] = best; good.push(f); seq.push(f); alive = alive.filter(m => W.peek(m, f) === v).map(m => W.next(m, f)); bad = wrong();
    }
    if (!bad) return null;
    const [mine, other] = W.rivals(data, seq, W.play(o.rule, seq), o.ask, right, alive); if (other < mine + (o.cards ? 0 : MARGIN)) return null;       // a rule outside the library that is as light and says something else
    if (kind !== 'tray' && kind !== 'beat' && !o.cards) {                          // and with everything fed that can be fed the right machine must still be the lightest
      const more = r.shuffle(pool).slice(0, o.reset ? 13 : 28), all = seq.concat(o.reset ? more.slice(0, 7).concat(['r'], more.slice(7)) : more.filter(f => !seq.some(q => same(q, f)))), [m2, b2] = W.rivals(data, all, W.play(o.rule, all), o.ask, right); if (b2 < m2 + MARGIN) return null;
    }
    data.good = good; const n = good.filter(q => q !== 'r').length;
    data.tests = o.tests || Math.max(n + (level < 5 ? 2 : 1), 3) + (o.extra || 0);
    if (kind === 'beat') { if (n > data.tests) return null; }
    if (level >= 5 && kind !== 'tray' && kind !== 'beat' && !o.lazy) {                // the lazy list
      const l = P.lazy(it, data.tests, start); if (l.right > 0.5 ? !r.chance(0.05) : l.right > 0.3 && !r.chance(0.35)) return null;
    }
    const door2 = data.door ? answers({ r: data.door }) : null;
    if (door2) { const o2 = W.play(o.rule, seq), e = W.explain(data, seq, o2, o.ask, door2, alive); if (e && !P.tellApart(it, { r: e.r }, seq, true)) return null; }      // no test could show a player with this answer that the box is another one
    return { ask: o.askText || question(kind, asks, o), data, answer: right, trap: door2 && !o.law ? { move: o.move || 'settle', answer: door2 } : door2 ? { move: o.move || 'fits', answer: door2 } : null, law: o.law ? { without: door2 } : null, d: TR.clamp(0.2 + 0.18 * n + 0.1 * (data.tests - n < 2 ? 1 : 0), 0, 0.95) };
  }
  function question(kind, asks, o) {
    const xs = list(asks.map(q => q[0]));
    if (o.reset) return 'What comes out after it starts again?';
    if (kind === 'lamp') return o.y === 'die' ? 'Which of the last three throws light it?' : `Does it light for ${xs}?`;
    if (kind === 'abc') return `Which lamp lights for ${xs}?`;
    if (o.y && asks.length > 1) return 'What comes out for the last two?';
    return `What comes out for ${xs}${o.y === 'lamp' ? ', lamp ' + (asks[0][1] ? 'on' : 'off') : ''}?`;
  }
  /** What somebody gets who always feeds 0, 1, 2, 10 and then says what the lightest machine says: { right: 0 or 1 or a share }. */
  P.lazy = function (it, tests, start) {
    const d = it.data, vals = d.y === 'die' ? [[1, 1], [2, 2], [1, 2], [6, 6]] : LAZY.map(x => d.y === 'lamp' ? [x, 0] : d.y === 'dial' ? [x, 1] : [x]), pool = P.pool(it), seq = d.shown.slice(); let n = tests;
    for (const f of vals) if (n > 0 && pool.some(q => same(q, f)) && (d.reset || !seq.some(q => same(q, f)))) { seq.push(f); n--; }
    const o = W.play(d.rule, seq), a = start ? start.filter(m => { const x = W.run(m.e, seq); return x.every((q, i) => q === o[i]); }) : W.track(d.lib, seq, o), v = verdict(a, e => { const x = W.run(e, d.ask.seq); return d.ask.want.map(i => x[i]); }), t = W.play(d.rule, d.ask.seq), right = d.ask.want.map(i => t[i]);
    return { right: v.some(q => same(q, right)) ? 1 / v.length : 0, seq };
  };
  /** A box from a machine that a player laid (CONTRACTS-M4 §1): the number asked, the run shown (or null), a seed, and its own words { why, win, short }. The same checks as for every other box; null if they fail. */
  P.fromRule = (rule, asked, shown, seed, say) => build(TR.rng('hide:' + seed), 4, Object.assign({ rule, shown: shown === null || shown === undefined ? [] : [[shown]], ask: { seq: [[asked]], want: [0] }, auto: shown !== null && shown !== undefined, lazy: true, max: TR.params.hide.good_most, why: '', win: '' }, say));
  const seqs = xs => xs.map(x => [x]), ask = (xs, want) => ({ seq: seqs(xs), want: want || xs.map((_, i) => i) });
  const up = l => l.slice().sort((a, b) => a - b), part = r => r.pick([['+', r.range(2, 6)], ['-', r.range(1, 3)], ['*', 2]]);
  const say1 = ([op, k]) => op === '+' ? `adds ${k}` : op === '-' ? `takes ${k} away` : op === '*' ? (k === 2 ? 'doubles' : k === 3 ? 'triples' : `gives ${k} times as many`) : op === '/' ? 'halves' : op === '=' ? `gives ${k}` : op === 'id' ? 'changes nothing' : W.tell(S([op, k]));
  const card = ([op, k]) => ({ t: op === '+' ? '+' + k : op === '-' ? '−' + k : k === 2 ? 'double' : 'triple', s: [op, k] });

  const sign = c => c[0] === '*' ? '×' + c[1] : card(c).t;

  const NEVER = { id: 'never', holds: [1, 0, 0, 1], breaks: { 1: 'The number of pieces going in and coming out differs.', 2: 'Nothing swaps places here.' } };
  P.ideas = [
    /* ---------- levels 1 to 4: one step, two steps ---------- */
    { id: 'same', lv: [1, 2], say: 'The same amount is added every time; the first run only looks like doubling.', draw(r, level) {
      const plus = r.range(3, 6), minus = level === 2 && r.chance(0.5), k = minus ? r.range(3, 7) : plus, top = minus ? 14 : 12, x0 = minus ? 2 * k : k, step = minus ? ['-', k] : ['+', k];
      const x = r.pick(range(minus ? k + 1 : 2, top).filter(q => q !== x0 && (!minus || q % 2 === 0)));
      return build(r, level, { rule: S(step), door: minus ? S(['/', 2]) : S(['*', 2]), shown: [[x0]], span: minus ? [k, top] : [0, top], ask: ask([x]), move: 'settle', easy: minus,      // 6 → 3: half, or 3 away? Both are thought of at once, as with double and plus. The finder's weights lie 0.2 apart there, so build would call the answer given away; the tests still have to rule out the half
        win: `${W.play(S(step), [[x]])[0]} it is. It ${say1(step)} every time.`, why: `It ${say1(step)} every time. ${x0} → ${W.play(S(step), [[x0]])[0]} only looked like ${minus ? 'half' : 'double'}.` });
    } },
    { id: 'full', lv: [1, 3], say: 'What comes out is what is missing to a full number.', draw(r, level) {
      const third = r.chance(level === 3 ? 0.6 : level === 2 ? 0.5 : 0), K = third ? r.pick(level === 3 ? [9, 12, 15] : [9, 12]) : r.pick(level === 3 ? [10, 14, 16] : [8, 10, 12]), x0 = third ? K / 3 : K / 2, x = r.pick(range(1, Math.min(K - 1, 13)).filter(q => q !== x0 && 2 * q !== K));
      return build(r, level, { rule: S(['to', K]), door: third ? S(['*', 2]) : S(['id']), shown: [[x0]], span: [0, Math.min(K, 13)], ask: ask([x]),
        win: `${x} and ${K - x} make ${K}. It fills up to ${K}.`, why: `Look at what goes in and what comes out together: it is always ${K}. The box gives what is missing.` });
    } },
    { id: 'lid', lv: [2, 4], say: 'There is a lid: more than so many never come out.', draw(r, level) {
      const add = level > 2 ? r.range(1, 4) : 0, C = add ? r.range(8, 11) : r.range(5, 8), top = C - add, low = up(r.sample(range(1, top - 1), 2)), x = r.pick(range(top + 2, 12).filter(q => q > top + 1)); if (!x) return null;
      const rule = add ? S(['+', add], ['cap', C]) : S(['cap', C]);
      return build(r, level, { rule, door: add ? S(['+', add]) : S(['id']), shown: seqs(low), ask: ask([x]),
        win: `${C}. More than ${C} never comes out.`, why: `${add ? `It adds ${add}, but` : 'It gives everything back, but'} never more than ${C}. Only a big number shows the lid.` });
    } },
    { id: 'rest', lv: [2, 4], say: 'It makes full packs and gives what is left over.', draw(r, level) {
      const k = r.range(3, 5), xs = up(r.sample(range(k + 1, 2 * k - 1), Math.min(k - 1, level > 2 ? 2 : 1))), x = r.pick(range(2 * k + 1, 12).filter(q => q % k)); if (!x) return null;
      return build(r, level, { rule: S(['left', k]), door: S(['-', k]), shown: seqs(xs), ask: ask([x]),
        win: `${Math.floor(x / k)} packs of ${k}, and ${x % k} left over.`, why: `It makes packs of ${k} and gives what is left. ${x} is ${Math.floor(x / k)} packs and ${x % k} more.` });
    } },
    { id: 'packs', lv: [2, 4], say: 'Only full packs come out, the rest stays inside.', draw(r, level) {
      const k = r.range(3, 5), x = r.pick(range(k + 1, 12).filter(q => q % k)), xs = [k, 2 * k];
      return build(r, level, { rule: S(['only', k]), door: S(['id']), shown: seqs(level > 2 ? xs : [r.pick(xs)]), ask: ask([x]),
        win: `Only full packs of ${k} come out.`, why: `Only full packs of ${k} come out. From ${x} that makes ${x - x % k}; the other ${x % k === 1 ? 'one stays' : x % k + ' stay'} inside.` });
    } },
    { id: 'floor', lv: [2, 4], say: 'There is a bottom: less than so many never come out.', draw(r, level) {
      const add = level > 2 ? r.range(1, 3) : 0, F = r.range(4, 7), big = up(r.sample(range(F + 1, 12), 2)), x = r.pick(range(0, F - 2)), rule = add ? S(['least', F], ['+', add]) : S(['least', F]); if (x === undefined) return null;
      return build(r, level, { rule, door: add ? S(['+', add]) : S(['id']), shown: seqs(level > 2 ? big : [big[0]]), ask: ask([x]),
        win: `${F + add}. Less than ${F + add} never comes out.`, short: `${add ? `adds ${add}, but ` : ''}never less than ${F + add}`, why: `${add ? `It adds ${add}, but` : 'It gives everything back, but'} never less than ${F + add}. Only a small number shows the bottom.` });
    } },
    { id: 'trade', lv: [2, 4], say: 'So many go in for one that comes out; the rest is lost.', draw(r, level) {
      const k = r.range(2, 4), m = level > 2 ? r.range(1, 2) : 1, x0 = k * m, x = r.pick(range(2 * k + 1, 12).filter(q => q !== x0 && q % k)); if (!x) return null;
      return build(r, level, { rule: S(['/', k]), door: S(['-', x0 - m]), shown: [[x0]], span: [0, 12], ask: ask([x]),
        win: `One for every ${k}. The rest is lost.`, short: `one for every ${k}`, why: `One comes out for every ${k} that go in, and the rest is lost: ${x} gives ${Math.floor(x / k)}.` });
    } },
    { id: 'fillup', lv: [3, 4], say: 'The last pack is always filled up.', draw(r, level) {
      const k = r.range(3, 5), x = r.pick(range(k + 1, 12).filter(q => q % k)), xs = r.sample([k, 2 * k, 3 * k].filter(q => q < 13), 2);
      return build(r, level, { rule: S(['fill', k]), door: S(['id']), shown: seqs(up(xs)), ask: ask([x]),
        win: `It fills up the last pack of ${k}.`, short: `fills up to full packs of ${k}`, why: `Only full packs of ${k} come out, and the last one is filled up: ${x} becomes ${Math.ceil(x / k) * k}.` });
    } },
    { id: 'price', lv: [3, 4], say: 'There is a start price, and then so much for each piece.', draw(r, level) {
      const a = r.range(2, level > 3 ? 4 : 3), b = r.range(1, 6) * (level > 3 && r.chance(0.5) ? -1 : 1), x0 = r.range(3, 6), rule = S(['*', a], b > 0 ? ['+', b] : ['-', -b]), y0 = a * x0 + b; if (y0 < 1 || a - Math.abs(b) < 0 && b < 0) return null;
      return build(r, level, { rule, door: S(['rate', [y0, x0]]), shown: [[x0]], span: [1, 12], ask: ask([2 * x0]), 
        win: `${a} for each one, ${b > 0 ? b + ' on top' : -b + ' less at the end'}.`, why: `Each one counts ${a}, and ${b > 0 ? b + (b > 1 ? ' come' : ' comes') + ' on top' : -b + (b < -1 ? ' go' : ' goes') + ' away'} only once. So twice as many in is not twice as many out.` });
    } },
    { id: 'cards', lv: [3, 4], say: 'All three cards are inside, but not in the order in which they stand on the box.',
      law: { id: 'order', holds: [1, 0, 0, 1], breaks: { 1: 'Here the card that multiplies doesn’t come first.', 2: 'Nothing goes away here.' } }, draw(r, level) {
        const [a, b] = r.sample(range(1, 6), 2), m = level > 3 && r.chance(0.4) ? 3 : 2, all = [['+', a], ['*', m], ['+', b]], real = r.shuffle(all), box = r.shuffle(all); if (real[0][0] === '*') return null;
        return cardsBox(r, level, real, box, box, {});
      } },
    { id: 'cardsback', lv: [4, 4], say: 'This time the cards stand on the box in just the right order.',
      law: { id: 'order', turned: true, holds: [1, 0, 1, 1], breaks: { 1: 'Here the card that multiplies doesn’t come first.' } }, draw(r, level) {
        const [a, b] = r.sample(range(1, 6), 2), m = level > 4 && r.chance(0.5) ? 3 : 2, all = [['+', a], ['*', m], ['-', b]], real = r.shuffle(all); if (real[0][0] === '*') return null;
        return cardsBox(r, level, real, real, real.slice().reverse(), {});
      } },
    { id: 'pair', lv: [3, 4], say: 'Only two of the four cards are inside.', draw(r, level) {
      const [a, b, c] = r.sample(range(1, 7), 3), all = r.shuffle([['+', a], ['+', b], ['*', 2], r.chance(0.5) ? ['-', c] : ['*', 3]]), real = r.sample(all, 2), xs = r.sample(range(2, 9), 1), x = r.pick(range(3, 12).filter(q => !xs.includes(q)));
      return build(r, level, { lib: ['some', all, 2], rule: { s: real }, auto: true, shown: seqs(xs), span: [2, 12], ask: ask([x]), cards: all.map(c => Object.assign(card(c), c[0] === '*' ? { t: '×' + c[1] } : {})), lazy: true, max: 2, tests: 2,
        askText: `Only two of the four cards are inside. What comes out for ${x}?`, win: `First ${sign(real[0])}, then ${sign(real[1])}.`, short: `first ${sign(real[0])}, then ${sign(real[1])}`, why: `Inside are ${sign(real[0])} and ${sign(real[1])}, in this order. Every run throws out some of the other pairs.` });
    } },
    { id: 'lampbox', lv: [3, 4], say: 'The lamp decides which of two rules counts.',
      law: { id: 'key', holds: [1, 0, 1, 1], breaks: { 1: 'With the lamp on it does the same twice in a row.' } }, draw(r, level) {
        const a = part(r), b = r.pick([['-', r.range(1, 3)], ['+', r.range(1, 6)], ['*', 2], ['*', 3]]); if (same(a, b)) return null;
        const [x1, x2, x3, x] = r.sample(range(3, 10), 4), rule = { c: ['on'], a: S(a), b: S(b) }, two = r.chance(0.5);
        return build(r, level, { lib: 'sw', y: 'lamp', rule, door: S(a), doorFits: 2, shown: two ? [[x1, 1], [x2, 1], [x3, 0]] : [[x3, 0], [x1, 1], [x2, 1]], span: [1, 12], ask: { seq: [[x, 0]], want: [0] }, move: 'fits', law: true, lazy: true, easy: true,
          win: `Lamp off, so it ${say1(b)}.`, short: `lamp on: ${say1(a)}. Lamp off: ${say1(b)}`, why: `The lamp decides. On: the box ${say1(a)}. Off: it ${say1(b)}.` });
      } },
    /* ---------- trays: the worth stays ---------- */
    { id: 'worth', lv: [3, 4], say: 'A square is worth so many dots; the worth stays, the number of pieces doesn’t.', law: NEVER, draw: (r, level) => trayBox(r, level, r.pick([2, 2, 3])) },
    { id: 'change', lv: [7, 8], say: 'Two squares are worth three dots, or five; the worth stays.', law: NEVER, draw: (r, level) => trayBox(r, level, r.pick([1.5, 2.5, 3.5, 4, 5])) },
    /* ---------- levels 5 and 6: only lamps answer ---------- */
    { id: 'between', lv: [5, 6], say: 'Two borders: it lights (or stays dark) only between two numbers.', draw(r, level) {
      const dark = r.chance(0.4), a = r.range(3, 6), b = r.range(a + 2, Math.min(10, a + 4)), inn = r.sample(range(a, b), 2), low = r.pick(range(0, a - 1)), free = l => l.filter(x => !inn.includes(x) && x !== low);
      const H = r.shuffle(range(b + 1, 13)), M = r.shuffle(free(range(a, b))), L = r.shuffle(free(range(0, a - 1))), mix = r.pick([[1, 1, 1], [1, 1, 1], [1, 2, 0], [2, 1, 0], [2, 0, 1], [1, 0, 2]]), q = H.slice(0, mix[0]).concat(M.slice(0, mix[1]), L.slice(0, mix[2])); if (q.length < 3) return null;
      const rule = { l: dark ? ['not', ['in', a, b]] : ['in', a, b] }, door = { l: dark ? ['not', ['over', a]] : ['over', a] };
      return build(r, level, { extra: 2, kind: 'lamp', lib: 'lamp', rule, door, shown: seqs(r.shuffle([inn[0], low, inn[1]])), span: [0, 13], ask: ask(r.shuffle(q)), max: 6,
        win: dark ? `It is dark from ${a} to ${b}, and lights again above.` : `It lights from ${a} to ${b}, and not above.`, why: dark ? `It is dark only from ${a} to ${b}. Below and above it lights, so it takes a test on both sides.` : `It lights from ${a} to ${b}. Small ones and very big ones leave it dark, so it takes a test on both sides.` });
    } },
    { id: 'thirds', lv: [5, 6], say: 'The lamp counts in steps, and the first runs look like odd or even.', draw(r, level) {
      const k = r.pick([3, 4]), on = k === 3 ? [3, 9] : [4, 8, 12], off = range(1, 11).filter(x => k === 3 ? x % 2 === 0 && x % 3 : x % 2 === 1), wrong = k === 3 ? range(1, 12).filter(x => x % 2 ? x % 3 : x % 3 === 0) : [2, 6, 10];
      const a = r.sample(on, 2), b = r.sample(off, 2), rest = range(1, 12).filter(x => !a.includes(x) && !b.includes(x)), t = r.sample(wrong.filter(x => rest.includes(x)), 2), u = r.pick(rest.filter(x => !t.includes(x) && (x % k === 0) !== (t[0] % k === 0 && t[1] % k === 0))); if (!u || t.length < 2) return null;
      return build(r, level, { kind: 'lamp', lib: 'lamp', rule: { l: ['mult', k] }, door: { l: k === 3 ? ['not', ['even']] : ['even'] }, shown: seqs(r.shuffle(a.concat(b))), span: [1, 12], ask: ask(r.shuffle(t.concat([u]))), max: 6,
        win: `It lights for every ${k === 3 ? 'third' : 'fourth'} number.`, why: `It lights for ${k}, ${2 * k} and ${3 * k}. ${k === 3 ? 'Odd' : 'Even'} numbers only looked like the rule at first.` });
    } },
    { id: 'round', lv: [5, 6], say: 'The three lamps take turns; the first runs look like small, middle, big.', draw(r, level) {
      const d = r.int(3), f = (n, a, b) => r.pick(range(a, b).filter(x => (x + d) % 3 === n)), x1 = f(0, 1, 3), x2 = f(1, 4, 7), x3 = f(2, 8, 12);
      const q = r.sample(range(1, 12).filter(x => ![x1, x2, x3].includes(x)), 3);
      return build(r, level, { kind: 'abc', lib: 'abc', rule: { abc: ['round', d] }, door: { abc: ['size', x2 < 5 ? 4 : 5, Math.min(x3, 9)] }, shown: seqs(level > 5 ? [x1, x3] : [x1, x2, x3]), span: [1, 12], ask: ask(q), max: 5,
        win: 'A, B, C, A, B, C: they take turns.', why: `The lamps take turns: A, B, C and then A again. Neighbours never light the same lamp, so two numbers side by side show it.` });
    } },
    { id: 'turnover', lv: [6, 6], say: 'From some number on, it does just the opposite.', draw(r, level) {
      const q = r.range(6, 8), odd = r.chance(0.5), low = r.sample(range(1, q - 1), 3), base = odd ? ['not', ['even']] : ['even'], rest = range(1, 12).filter(x => !low.includes(x)), hi = r.sample(rest.filter(x => x >= q + 1), 2), lo = r.pick(rest.filter(x => x < q)); if (!lo || low.every(x => x % 2 === low[0] % 2)) return null;
      return build(r, level, { extra: 1, kind: 'lamp', lib: 'lamp', rule: { l: ['xor', base, ['over', q]] }, door: { l: base }, shown: seqs(low), span: [1, 12], ask: ask(r.shuffle(hi.concat([lo]))), max: 6,
        short: `below ${q}: ${odd ? 'odd' : 'even'} ones. From ${q} on: ${odd ? 'even' : 'odd'} ones`, win: `From ${q} on it is the other way round.`, why: `Below ${q} it lights for ${odd ? 'odd' : 'even'} numbers, from ${q} on for ${odd ? 'even' : 'odd'} ones. Only the big numbers show the change.` });
    } },
    { id: 'dice', lv: [5, 6], say: 'Two dice, one lamp: it looks at the two together.', draw(r, level) {
      const easy = [['alike'], ['twins'], ['sum', r.range(7, 9)], ['first']], hard = [['near'], ['sumis', r.range(6, 8)], ['far', 3], ['not', ['near']]], c = r.pick(level < 6 ? easy : hard), rule = { l: c }, d = () => [r.range(1, 6), r.range(1, 6)], lit = f => W.play(rule, [f])[0];
      const s = [], q = []; for (let i = 0; i < 60 && s.length < 3; i++) { const f = d(); if (!s.some(x => same(x, f)) && (s.length !== 2 || lit(f) !== lit(s[0]) || lit(s[1]) !== lit(s[0]))) s.push(f); }
      const plan = r.pick([[1, 0, 0], [0, 1, 0], [0, 0, 1], [1, 1, 0], [1, 0, 1], [0, 1, 1]]); for (let i = 0; i < 90 && q.length < 3; i++) { const f = d(); if (!s.concat(q).some(x => same(up(x), up(f))) && lit(f) === plan[q.length]) q.push(f); } if (s.length < 3 || q.length < 3) return null;
      const t = W.tell(rule).replace('lights for ', '');
      return build(r, level, { extra: 2, kind: 'lamp', y: 'die', lib: 'dice', rule, auto: true, autoMax: 1.7, shown: s, ask: { seq: q, want: [0, 1, 2] }, max: 6,
        win: { alike: 'Both even or both odd: then it lights.', twins: 'Only twins light it.', first: 'It lights when the first is bigger.', near: 'It lights for neighbours.', far: 'It lights when they are 3 or more apart.', not: 'It lights for all but neighbours.' }[c[0]] || `It lights for ${t}.`,
        why: { alike: 'It lights when both dice are even or both are odd. One changed die switches it.', twins: 'It lights only when both dice show the same. How big they are doesn’t matter.', first: 'It lights when the first die is bigger. The same two dice the other way round leave it dark.', near: 'It lights when the two dice are neighbours, one apart. How big they are doesn’t matter.', far: 'It lights when the dice are at least 3 apart. How big they are doesn’t matter.', not: 'It stays dark only when the two dice are neighbours, one apart.', sum: `It adds the two dice and lights from ${c[1]} on. No single die decides.`, sumis: `It lights when the two dice make ${c[1]} together, no more and no less.` }[c[0]] });
    } },
    /* ---------- levels 7 and 8: a hidden condition ---------- */
    { id: 'tempers', lv: [7, 8], say: 'Even and odd numbers are treated differently; the first runs look like big and small.',
      law: { id: 'key', holds: [1, 0, 1, 0], breaks: { 1: 'Here two runs in a row follow the same rule.', 3: 'This box has no lamp.' } }, draw(r, level) {
        const turn = r.chance(0.5), a = r.pick([['/', 2], ['-', r.range(1, 3)], ['+', r.range(2, 6)]]), b = r.pick([['+', r.range(1, 5)], ['*', 2], ['-', r.range(1, 2)]]); if (same(a, b)) return null;
        const tell = r.chance(0.75), E = turn ? r.sample([2, 4, 6], 2) : r.sample([8, 10, 12], 2), O = turn ? r.sample([7, 9, 11], 2) : r.sample([3, 5], 2), q = turn ? [r.pick([3, 5]), tell ? 10 : r.pick([8, 10, 12])] : [tell ? 2 : r.pick([2, 4, 6]), r.pick([7, 9, 11])];
        const edge = 7, rule = { c: ['even'], a: S(a), b: S(b) }, door = turn ? { c: ['over', edge], a: S(b), b: S(a) } : { c: ['over', edge], a: S(a), b: S(b) };
        return build(r, level, { rule, door, shown: seqs(r.pick([[E[0], E[1], O[0], O[1]], [O[0], O[1], E[0], E[1]], [E[0], O[0], O[1], E[1]], [O[0], E[0], E[1], O[1]]])), span: [turn && tell ? 2 : 1, 12], ask: ask(q), move: 'settle', law: true, max: 4,
          win: `Even: it ${say1(a)}. Odd: it ${say1(b)}.`, short: `even: ${say1(a)}. Odd: ${say1(b)}`, why: `Even or odd decides: even ones ${gets(a)}, odd ones ${gets(b)}. Big and small only looked like it.` });
      } },
    { id: 'idle', lv: [7, 8], say: 'There is a lamp, but it does nothing; the number itself decides.',
      law: { id: 'key', turned: true, holds: [1, 0, 1, 1], breaks: { 1: 'Here two runs in a row follow the same rule.' } }, draw(r, level) {
        const a = part(r), b = part(r), size = r.chance(0.4), on = r.int(2); if (a[0] === b[0] || (size && a[0] === '*')) return null;
        const q0 = r.range(6, 8), cond = size ? ['over', q0] : ['even'], fits = range(1, 12).filter(x => size ? x >= q0 : x % 2 === 0), other = range(1, 12).filter(x => !fits.includes(x)), A = r.sample(fits, 3), B = r.sample(other, 3); if (A.length < 3 || B.length < 3) return null;
        const rule = { c: cond, a: S(a), b: S(b) }, door = on ? { c: ['on'], a: S(a), b: S(b) } : { c: ['on'], a: S(b), b: S(a) };
        return build(r, level, { lib: 'sw', y: 'lamp', rule, door, shown: r.pick([[0, 1, 2, 3], [2, 3, 0, 1], [0, 2, 3, 1], [2, 0, 1, 3]]).map(i => i < 2 ? [A[i], on] : [B[i - 2], 1 - on]), span: [1, 12], ask: { seq: [[A[2], 1 - on], [B[2], on]], want: [0, 1] }, move: 'settle', law: true, max: 4,
          win: 'The lamp does nothing. The number decides.', short: `${size ? 'from ' + q0 + ' on' : 'even'}: ${say1(a)}. ${size ? 'Below' : 'Odd'}: ${say1(b)}`, why: `The lamp does nothing. ${size ? `From ${q0} on` : 'For even numbers'} it ${say1(a)}, ${size ? 'below' : 'for odd ones'} it ${say1(b)}.` });
      } },
    { id: 'missing', lv: [7, 8], say: 'It looks like doubling small ones and halving big ones, and is one single rule.', draw(r, level) {
      const K = r.pick([9, 12, 15]), x1 = K / 3, x2 = 2 * K / 3, q = up(r.sample(range(1, Math.min(12, K - 1)).filter(x => x !== x1 && x !== x2 && x * 2 !== K), 2)), sh = r.chance(0.5) ? [x1, x2] : [x2, x1];
      const door = { c: ['over', Math.ceil(K / 2)], a: S(['/', 2]), b: S(['*', 2]) };
      return build(r, level, { rule: S(['to', K]), door, shown: seqs(sh), span: [1, Math.min(12, K - 1)], ask: ask(q), move: 'else', easy: true, lazy: true, max: 3,
        win: `In and out make ${K} together, every time.`, why: `One rule does both: in and out make ${K} together. That small ones doubled and big ones halved was chance.` });
    } },
    { id: 'edge', lv: [7, 8], say: 'It has one rule for small numbers and another for big ones, and only small ones were tried.', draw(r, level) {
      const q = r.range(6, 9), a = r.pick([['-', r.range(2, 5)], ['+', r.range(2, 7)], ['*', 2], ['=', r.range(1, 3)]]), b = r.pick([['*', 2], ['+', r.range(1, 5)], ['*', 3], ['-', 1]]), flip = r.chance(0.35); if (same(a, b)) return null;
      const lowR = range(1, q - 1), hiR = range(q, 14), side = flip ? hiR : lowR, off = flip ? lowR : hiR, sh = r.sample(side, 3), x1 = r.pick(off), x2 = r.pick(side.filter(x => !sh.includes(x)).concat(off.filter(x => x !== x1))); if (sh.length < 3 || !x2) return null;
      const rule = { c: ['over', q], a: S(a), b: S(b) };
      return build(r, level, { extra: 2, shut: true, rule, door: S(flip ? a : b), shown: seqs(sh), span: [1, 14], ask: ask(up([x1, x2])), max: 4,
        win: `From ${q} on it ${say1(a)}. Below, it ${say1(b)}.`, short: `from ${q} on: ${say1(a)}. Below: ${say1(b)}`, why: `Below ${q} it ${say1(b)}, from ${q} on it ${say1(a)}. All three runs came from one side, so they couldn’t show it.` });
    } },
    { id: 'near', lv: [7, 8], say: 'It tells how far the number is from its favourite.', draw(r, level) {
      const K = r.range(4, 8), m = r.chance(0.5) ? 2 : 1, rule = m > 1 ? S(['gap', K], ['*', 2]) : S(['gap', K]), hi = r.sample(range(K + 1, 14), 2), lo = r.pick([[1, 2], [1, K - 1], [K - 2, K - 1], [1, 3]]); if (hi.length < 2 || lo.length < 2) return null;
      return build(r, level, { extra: 1, shut: true, rule, door: m > 1 ? S(['-', K], ['*', 2]) : S(['-', K]), shown: seqs(hi), span: [1, 14], ask: ask(up([...new Set(lo)])), max: 3,
        win: `${m > 1 ? 'Twice the' : 'The'} distance to ${K}, from both sides.`, why: `It gives ${m > 1 ? 'double ' : ''}the distance to ${K}, from below as well as from above. With big numbers alone it looks like taking away.` });
    } },
    { id: 'dial', lv: [7, 8], say: 'Marks 1 and 2 of the dial fit two rules; only mark 3 tells them apart.', draw(r, level) {
      const [x1, x2, x3] = r.sample(range(1, 8), 3), [q1, q2] = r.sample(range(1, 9).filter(x => ![x1, x2, x3].includes(x)), 2), k = r.range(2, 5), lo = r.range(1, 2);
      const often = `At mark 3 it is ${3 * k}`, V = {
        doubles: [S(['up', 'y']), S(['*', 'y'], ['*', 2]), 'At mark 3 it doubles three times.', 'the dial says how often it doubles', 'The dial says how often it doubles: 2 times as many, 4 times, then 8 times. Not 6 at mark 3.'],
        times: [S(['*', 'y']), S(['up', 'y'], ['/', 2]), 'At mark 3 it is three times as many.', 'as many times as the dial says', 'It gives as many times the number as the dial says: once, twice, three times. Not four times at mark 3.'],
        twice: [S(['up', 'y'], ['/', 2]), S(['*', 'y']), 'At mark 3 it is four times as many.', 'every mark doubles once more', 'Every mark doubles once more: once, twice, four times as many. Not three times at mark 3.'],
        adds: [S(['y+', k]), S(['y^', k]), `At mark 3 it adds ${k} three times.`, `adds ${k} as often as the dial says`, `The dial says how often it adds ${k}: ${k}, ${2 * k}, then ${3 * k}. It doesn’t double from mark to mark.`],
        grows: [S(['y^', k]), S(['y+', k]), `At mark 3 it adds ${4 * k}.`, `adds ${k}, then ${2 * k}, then ${4 * k}`, `What it adds doubles from mark to mark: ${k}, ${2 * k}, then ${4 * k}. Not ${3 * k} at mark 3.`]
      }[r.pick(['doubles', 'times', 'twice', 'adds', 'grows'])];
      return build(r, level, { extra: 1, lib: 'dial', y: 'dial', rule: V[0], door: V[1], easy: true, shown: level > 7 ? [[x1, 1], [x2, 2]] : [[x1, 1], [x2, 2], [x3, lo]], span: [1, 9], ask: { seq: [[q1, 3], [q2, r.range(1, 2)]], want: [0, 1] }, max: 3, win: V[2], short: V[3], why: V[4] });
    } },
    { id: 'corridor', lv: [7, 8], say: 'There is a floor and a lid; in between nothing happens.', draw(r, level) {
      const a = r.range(3, 5), b = r.range(a + 4, 10), sh = r.sample(range(a, b), 3), add = level > 7 && r.chance(0.5) ? r.range(1, 3) : 0, lo = r.pick(range(0, a - 2)), hi = r.pick(range(b + 2, 14)); if (lo === undefined || hi === undefined) return null;
      return build(r, level, { extra: 2, shut: true, rule: S(['least', a], add ? ['+', add] : ['id'], ['cap', b + add]), lib: 'hall', door: add ? S(['+', add]) : S(['id']), shown: seqs(sh), span: [0, 14], ask: ask(r.shuffle([lo, hi])), max: 4,
        win: `Never less than ${a + add}, never more than ${b + add}.`, short: `${add ? `adds ${add}, but ` : ''}never less than ${a + add}, never more than ${b + add}`, why: `${add ? `It adds ${add}, but` : 'It gives everything back, but'} never less than ${a + add} and never more than ${b + add}. Only a small and a big number show it.` });
    } },
    { id: 'third', lv: [7, 8], say: 'Every third number is treated differently; the first runs look like odd and even.', draw(r, level) {
      const a = r.pick([['+', r.range(2, 6)], ['*', 2], ['-', r.range(1, 3)], ['=', 0]]), b = r.pick([['+', r.range(1, 5)], ['*', 2], ['-', 1], ['id']]); if (same(a, b)) return null;
      const A = [3, 9], B = r.sample([4, 8, 10], 2), rest = r.sample([1, 5, 7, 11], 1), q = r.shuffle([r.pick([6, 12]), rest[0]]), sh = r.pick([[0, 1, 2, 3], [2, 3, 0, 1], [0, 2, 3, 1], [2, 0, 1, 3]]).map(i => i < 2 ? A[i] : B[i - 2]);
      return build(r, level, { extra: 1, rule: { c: ['mult', 3], a: S(a), b: S(b) }, door: { c: ['even'], a: S(b), b: S(a) }, shown: seqs(sh), span: [1, 12], ask: ask(q), max: 4,
        win: `3, 6, 9: it ${say1(a)}. Others: it ${say1(b)}.`, short: `3, 6, 9 …: ${say1(a)}. Others: ${say1(b)}`, why: `For 3, 6, 9 and 12 it ${say1(a)}, for all others it ${say1(b)}. Odd and even only looked like it.` });
    } },
    /* ---------- a lamp on a strip of ticks ---------- */
    { id: 'beat', lv: [8, 10], say: 'The lamp keeps its own beat; the presses only happened to fall on it.', law: { id: 'other', holds: [], breaks: {} }, draw: (r, level) => beatBox(r, level, false) },
    { id: 'pressed', lv: [8, 10], say: 'This time it really is the pressing; the beat is an accident.', law: { id: 'other', turned: true, holds: [], breaks: {} }, draw: (r, level) => beatBox(r, level, true) },
    /* ---------- levels 9 and 10: it remembers ---------- */
    { id: 'turns', lv: [9, 10], say: 'It takes turns: the first gets one rule, the second another, whatever goes in.', law: { id: 'other', holds: [], breaks: {} }, draw(r, level) {
      const a = r.pick([['/', 2], ['+', r.range(2, 6)], ['*', 2]]), b = r.pick([['+', r.range(1, 5)], ['*', 2], ['-', 1]]); if (same(a, b)) return null;
      const ev = r.chance(0.5) || a[0] === '/', E = r.sample([2, 4, 6, 8, 10], 3), O = r.sample([3, 5, 7, 9, 11], 3), sh = ev ? [E[0], O[0], E[1], O[1]] : [O[0], E[0], O[1], E[1]], q = ev ? [O[2], E[2]] : [E[2], O[2]], half = a[0] === '/' && q[0] % 2; if (half) return null;
      return build(r, level, { lib: 'mem', reset: true, rule: { c: ['turn', 2, 1], a: S(a), b: S(b) }, door: { c: ['even'], a: S(ev ? a : b), b: S(ev ? b : a) }, shown: seqs(sh), span: [1, 12], ask: ask(q), move: 'settle', law: true, max: 3,
        win: 'It only takes turns. The number doesn’t matter.', short: `takes turns: ${say1(a)}, ${say1(b)}`, why: `It takes turns: first it ${say1(a)}, then it ${say1(b)}, over and over. Even and odd only happened to fit.` });
    } },
    { id: 'record', lv: [9, 10], say: 'It always gives the biggest number so far.', draw(r, level) {
      const m = r.range(4, 7), k = level > 9 ? r.range(0, 2) : 0, sh = [m].concat(r.sample(range(1, m - 1), 2)), L = r.pick(range(m + 1, 10)), s = r.pick(range(1, m - 1).filter(x => !sh.includes(x))), B = r.pick(range(L + 1, 12)); if (!s || !B) return null;
      const rule = k ? S(['least', 'm'], ['+', k]) : S(['least', 'm']), door = k ? S(['least', m], ['+', k]) : S(['least', m]);
      return build(r, level, { lib: 'mem', reset: true, rule, door, shown: seqs(sh), span: [1, 12], ask: ask([L, s, B], [1, 2]), move: 'settle', max: 3,
        win: `It keeps the biggest so far${k ? ` and adds ${k}` : ''}.`, short: `the biggest so far${k ? ` and ${k} more` : ''}`, why: `It remembers the biggest number so far${k ? ` and adds ${k}` : ''}. ${m} came first, so nothing smaller ever showed.` });
    } },
    { id: 'before', lv: [9, 10], say: 'It adds the one before, and only that one.', draw(r, level) {
      const two = level > 9 && r.chance(0.6), rule = two ? S(['*', 2], ['+', 'p']) : S(['+', 'p']), door = two ? S(['*', 2], ['+', 't']) : S(['+', 't']), sh = r.sample(range(2, 7), 2), q = r.sample(range(2, 9).filter(x => !sh.includes(x)), 3);
      return build(r, level, { lib: 'mem', reset: true, rule, door, shown: seqs(sh), span: [0, 12], ask: ask(q, [1, 2]), move: 'settle', max: 3, lazy: r.chance(0.5),
        win: 'Only the one right before is added.', short: `${two ? 'doubles, then ' : ''}adds the one before`, why: `It ${two ? 'doubles and ' : ''}adds the number right before, not everything so far. After two numbers that still looks the same; the third shows it.` });
    } },
    { id: 'echo', lv: [9, 10], say: 'It is always one behind: it gives what went in before.', draw(r, level) {
      const st = r.range(2, 4), k = level > 9 ? r.range(0, 2) : 0, x0 = st, sh = [x0, x0 + st, x0 + 2 * st].filter(x => x <= 12), q = r.sample(range(1, 12).filter(x => !sh.includes(x)), 3); if (sh.length < 3 || k >= st) return null;
      const rule = k ? S(['=', 'p'], ['+', k]) : S(['=', 'p']);
      return build(r, level, { lib: 'mem', reset: true, rule, door: S(['-', st - k]), shown: seqs(sh), span: [1, 12], ask: ask(q, [1, 2]), move: 'settle', max: 3, lazy: r.chance(0.5),
        win: `It is one behind${k ? `, and ${k} more` : ''}.`, short: `the one before${k ? `, and ${k} more` : ''}`, why: `It gives the number that went in before${k ? `, plus ${k}` : ''}. The runs went up in steps of ${st}, so it looked like taking ${st - k} away.` });
    } },
    { id: 'again', lv: [9, 10], say: 'The same number twice in a row gets something else the second time.', draw(r, level) {
      const a = r.pick([['+', r.range(2, 6)], ['-', 1], ['*', 2], ['id']]), b = r.pick([['*', 2], ['*', 3], ['=', 0], ['+', r.range(1, 6)], ['-', 1]]); if (same(a, b)) return null;
      const sh = r.sample(range(2, 11), 3), rest = range(2, 11).filter(x => !sh.includes(x)), [q, u] = r.sample(rest, 2);
      return build(r, level, { extra: 3, askText: `What comes out when ${q} goes in twice?`, lib: 'mem', reset: true, rule: { c: ['again'], a: S(b), b: S(a) }, door: S(a), shown: seqs(sh), span: [1, 12], ask: r.chance(0.5) ? ask([u, q, q], [1, 2]) : ask([q, q], [0, 1]), move: 'settle', max: 4,
        win: `Twice in a row: then it ${say1(b)}.`, short: `new number: ${say1(a)}. The same again: ${say1(b)}`, why: `A new number: it ${say1(a)}. The same one twice in a row: the second time it ${say1(b)}.` });
    } },
    { id: 'climb', lv: [9, 11], say: 'It cares whether the number is bigger than the one before.', draw(r, level) {
      const a = r.pick([['+', r.range(2, 6)], ['*', 2]]), b = r.pick([['-', r.range(1, 3)], ['+', r.range(1, 6)], ['*', 2], ['*', 3], ['=', r.range(0, 3)]]); if (same(a, b)) return null;
      const sh = up(r.sample(range(1, 9), 3)), rest = range(1, 12).filter(x => !sh.includes(x)), L = r.pick(rest.filter(x => x > 3 && x < 9)); if (!L) return null; const hi = r.pick(rest.filter(x => x > L)), lo = r.pick(rest.filter(x => x < L && x > 1)); if (!hi || !lo) return null;
      return build(r, level, { extra: 2, lib: 'mem', reset: true, rule: { c: ['up'], a: S(a), b: S(b) }, door: S(a), shown: seqs(sh), span: [1, 12], ask: ask(r.chance(0.5) ? [L, hi, lo] : [L, lo, hi], [1, 2]), move: 'settle', max: 4,
        win: `Up: it ${say1(a)}. Not up: it ${say1(b)}.`, short: `bigger than the last: ${say1(a)}. If not: ${say1(b)}`, why: `Bigger than the one before: it ${say1(a)}. If not: it ${say1(b)}. The three runs only went up.` });
    } },
    { id: 'pairs', lv: [10, 12], say: 'It works in pairs: the first comes out alone, the second with the first on top.', draw(r, level) {
      const other = r.pick([[['+', 'p']], [['gap', 'p']]]), one = r.chance(0.6) ? ['id'] : ['*', 2], ev = r.int(2), A = r.sample(range(1, 7).filter(x => x % 2 === ev), 2), B = r.sample(range(2, 10).filter(x => x % 2 !== ev && x > A[0]), 2), sh = [A[0], B[0], A[1], B[1]], q = r.sample(range(1, 11).filter(x => !sh.includes(x)), 3); if (B.length < 2) return null;
      const two = S([other[0][0] === '+' ? '+' : '-', A[0]]), door = ev ? { c: ['even'], a: two, b: S(one) } : { c: ['even'], a: S(one), b: two };
      return build(r, level, { extra: 1, lib: 'mem', reset: true, rule: { c: ['turn', 2, 1], a: S(one), b: S(other[0]) }, door, doorFits: 3, shown: seqs(level > 11 ? sh.slice(0, 3) : sh), span: [1, 12], ask: ask(q, [1, 2]), move: level > 11 ? 'settle' : 'fits', max: 4,
        win: 'It works in pairs, then starts anew.', short: `first: ${one[0] === 'id' ? 'gives it back' : 'doubles'}. Second: ${other[0][0] === '+' ? 'adds the one before' : 'the gap between them'}`, why: `It works in pairs. The first ${one[0] === 'id' ? 'comes out as it is' : 'is doubled'}, the second gives ${other[0][0] === '+' ? 'both together' : 'the gap between the two'}. Then a new pair begins.` });
    } },
    /* ---------- levels 11 and 12: two machines in one ---------- */
    { id: 'swap', lv: [11, 12], say: 'The lamp doesn’t choose the rule, it turns even and odd round.', draw(r, level) {
      const a = part(r), b = r.pick([['-', r.range(1, 3)], ['+', r.range(1, 6)], ['*', 2]]), odd = r.int(2), big = level > 11 && r.chance(0.4), q0 = 7; if (same(a, b)) return null;
      const cond = big ? ['over', q0] : ['even'], yes = range(1, 12).filter(x => W.play({ l: cond }, [[x]])[0]), no = range(1, 12).filter(x => !yes.includes(x)), my = odd ? no : yes, his = odd ? yes : no, sh = r.sample(my, 3), q = r.sample(his, 2).concat([]), x2 = r.pick(my.filter(x => !sh.includes(x))), both = r.chance(0.5);
      const rule = { c: ['xor', ['on'], cond], a: S(a), b: S(b) }, first = y => W.play(rule, [[sh[0], y]])[0] === W.play(S(a), [[sh[0]]])[0] ? a : b, A = first(1), B = same(A, a) ? b : a; if (sh.length < 3 || q.length < 2) return null;
      return build(r, level, { extra: 1, lib: 'sw', y: 'lamp', rule, door: { c: ['on'], a: S(A), b: S(B) }, shown: r.pick([[1, 1, 0], [1, 0, 0], [0, 1, 1], [0, 0, 1]]).map((y, i) => [sh[i], y]), span: [1, 12], ask: { seq: both || !x2 ? [[q[0], 1], [q[1], 0]] : [[q[0], r.int(2)], [x2, r.int(2)]], want: [0, 1] }, move: 'settle', max: 5,
        win: `With the lamp on, ${big ? 'big and small' : 'even and odd'} change places.`, short: `lamp off, ${big ? 'big' : 'even'}: ${say1(a)}, ${big ? 'small' : 'odd'}: ${say1(b)}. Lamp on: the other way round`, why: `Lamp off: ${big ? `from ${q0} on` : 'with even ones'} it ${say1(a)}, ${big ? 'below' : 'with odd ones'} it ${say1(b)}. Lamp on: the other way round.` });
    } },
    { id: 'neck', lv: [11, 12], say: 'Two machines work on every number, and the smaller result comes out.', draw(r, level) {
      const a = r.pick([['*', 2], ['*', 3], ['+', r.range(3, 7)]]), b = r.pick([['to', r.range(13, 20)], ['+', r.range(2, 9)], ['to', r.range(12, 16)]]); if (a[0] === b[0]) return null;
      const f = x => W.play(S(a), [[x]])[0], g = x => W.play(S(b), [[x]])[0], A = range(1, 12).filter(x => f(x) < g(x)), B = range(1, 12).filter(x => g(x) < f(x)), side = r.chance(0.7) ? A : B, off = side === A ? B : A, sh = r.sample(side, 3); if (sh.length < 3 || off.length < 4 || side.length < 5) return null;      // both machines must show in at least two numbers that can be fed
      const q = r.sample(off, 2), rule = { min: [S(a), S(b)] };
      return build(r, level, { extra: 1, lib: 'neck', rule, door: S(side === A ? a : b), shown: seqs(level > 11 ? sh.slice(0, 2) : sh), span: [1, 12], ask: ask(up(q)), move: 'settle', max: 4,
        win: 'Two machines work, the smaller result comes out.', short: `${say1(a)}, or ${W.tell(S(b))}: the smaller one`, why: `Two machines work side by side: one ${say1(a)}, the other ${say1(b)}. The smaller result comes out.` });
    } },
    { id: 'top', lv: [11, 12], say: 'Two machines work on every number, and the bigger result comes out.', draw(r, level) {
      const a = r.pick([['*', 2], ['*', 3]]), b = r.pick([['+', r.range(3, 7)], ['to', r.range(12, 18)], ['=', r.range(8, 14)]]), f = x => W.play(S(a), [[x]])[0], g = x => W.play(S(b), [[x]])[0], A = range(1, 12).filter(x => f(x) > g(x)), B = range(1, 12).filter(x => g(x) > f(x)), side = r.chance(0.6) ? B : A, off = side === A ? B : A, sh = r.sample(side, 3); if (sh.length < 3 || off.length < 4 || side.length < 4) return null;
      return build(r, level, { extra: 1, lib: 'neck', rule: { max: [S(a), S(b)] }, door: S(side === A ? a : b), shown: seqs(level > 11 ? sh.slice(0, 2) : sh), span: [1, 12], ask: ask(up(r.sample(off, 2))), move: 'settle', max: 4,
        win: 'Two machines work, the bigger result comes out.', short: `${say1(a)}, or ${W.tell(S(b))}: the bigger one`, why: `Two machines work side by side: one ${say1(a)}, the other ${say1(b)}. The bigger result comes out.` });
    } },
    { id: 'push', lv: [11, 12], say: 'Some numbers stay inside until another one pushes them out.', draw(r, level) {
      const ev = r.int(2), big = r.chance(0.5), k = r.range(5, 7), c = big ? (ev ? ['over', k] : ['not', ['over', k]]) : ev ? ['even'] : ['not', ['even']], keep = x => big ? (x >= k) === !!ev : (x % 2 === 0) === !!ev, inn = big ? (ev ? `Numbers from ${k} on` : `Numbers below ${k}`) : `${ev ? 'Even' : 'Odd'} numbers`, one = big ? (ev ? 'smaller' : 'bigger') : ev ? 'odd' : 'even', K = r.sample(range(1, 10).filter(keep), 4), G = r.sample(range(1, 10).filter(x => !keep(x)), 4); if (K.length < 4 || G.length < 4) return null;
      const sh = level > 11 ? [G[0], K[0], G[1]] : [G[0], K[0], G[1], G[2]], q = [K[1], K[2], G[3]], two = r.chance(0.5) ? q : [K[1], K[2], G[3], G[2]].filter(x => !sh.includes(x));
      return build(r, level, { extra: 1, easy: true, lazy: r.chance(0.35), lib: 'mem', reset: true, rule: { hold: c }, door: { c, a: S(['=', 0]), b: S(['+', 'p']) }, doorFits: 3, shown: seqs(sh), span: [1, 12], ask: ask(two, [1, 2]), move: level > 11 ? 'settle' : 'fits', max: 5,
        win: `${inn} wait for the next ${one} one.`, short: `keeps ${inn[0].toLowerCase() + inn.slice(1)}; the next ${one} one brings them all out`, why: `${inn} stay inside. The next ${one} one comes out together with everything that was kept, and the box is empty again.` });
    } },
    { id: 'anchor', lv: [11, 12], say: 'It never forgets the first number.', draw(r, level) {
      const op = level > 10 && r.chance(0.4) ? 'gap' : '+', dbl = level > 11 && op === '+' && r.chance(0.5), mk = k => dbl ? S(['*', 2], [op, k]) : S([op, k]), sh = r.sample(range(2, 9), 2), q = r.sample(range(1, 11).filter(x => !sh.includes(x)), 3);
      return build(r, level, { lib: 'mem', reset: true, rule: mk('a'), door: mk(op === 'gap' || r.chance(0.5) ? 'p' : 't'), shown: seqs(sh), span: [1, 12], ask: ask(q, [1, 2]), move: 'settle', max: 4, lazy: r.chance(0.4),
        win: 'It never forgets the first number.', short: `${dbl ? 'doubles, then ' : ''}${op === '+' ? 'adds the first one' : 'the gap to the first one'}`, why: `It keeps the first number and ${dbl ? 'doubles, then ' : ''}${op === '+' ? 'adds it every time' : 'gives the gap to it every time'}. With two numbers, first one and one before are the same.` });
    } },
    { id: 'tank', lv: [11, 12], say: 'It keeps everything until there is enough, then lets it all go.', draw(r, level) {
      const K = r.range(9, 13), xs = r.sample(range(2, 7), 3), q = r.sample(range(2, 9).filter(x => !xs.includes(x)), level > 11 ? 4 : 3), rule = { tank: K }, o = W.play(rule, seqs(xs)); if (o[0] || o[1] || !o[2]) return null;
      const a = W.play(rule, seqs(q)); if (a.filter(v => v).length < 1 || (a[2] && !a[1] && q.length < 4)) return null;
      return build(r, level, { extra: 1, lib: 'mem', reset: true, rule, door: { c: ['turn', 3, 0], a: S(['+', 't']), b: S(['=', 0]) }, shown: seqs(xs), span: [1, 12], ask: ask(q, q.length > 3 ? [1, 3] : [1, 2]), move: 'settle', max: 5,
        win: `It waits for ${K}, then lets everything go.`, short: `keeps all until ${K} are there, then lets go`, why: `It keeps what goes in until at least ${K} are there. Then everything comes out at once and it is empty again.` });
    } },
    { id: 'clock', lv: [11, 12], say: 'It adds everything up, but like a clock it begins again.', draw(r, level) {
      const K = r.pick([10, 12, 12, 14, 15]), n = level > 11 ? 2 : 3, sh = r.sample(range(1, 5), n), q = r.sample(range(3, 11).filter(x => !sh.includes(x)), 3); if (TR.sum(sh) > K - 2 || q[0] + q[1] <= K || q[0] >= K) return null;
      return build(r, level, { lib: 'mem', reset: true, rule: { clock: K }, door: S(['+', 't']), shown: seqs(sh), span: [1, 12], ask: ask(q, [1, 2]), move: 'settle', max: 5,
        win: `It adds up like a clock with ${K} hours.`, short: `adds everything up; after ${K} comes 1`, why: `It adds up everything so far, but like a clock: after ${K} it starts at 1 again. A few more numbers would have shown it.` });
    } },
    { id: 'dicesum', lv: [11, 12], say: 'Two dice decide between them whether they are added or taken apart.', draw(r, level) {
      const c = r.pick([['alike'], ['first'], ['sum', 7], ['near']]), p = r.sample([['+', 'y'], ['gap', 'y'], ['*', 'y'], ['least', 'y']], 2), rule = { c, a: S(p[0]), b: S(p[1]) }, d = () => [r.range(1, 6), r.range(1, 6)], W2 = { '+': 'adds them', gap: 'gives the gap', '*': 'multiplies them', least: 'gives the bigger one' };
      const on = f => W.play({ l: c }, [f])[0], side = r.int(2), s = []; for (let i = 0; i < 80 && s.length < 3; i++) { const f = d(); if (on(f) === side && !s.some(x => same(up(x), up(f)))) s.push(f); }
      const q = []; for (let i = 0; i < 80 && q.length < 2; i++) { const f = d(); if (on(f) === (q.length ? r.int(2) : 1 - side) && !s.concat(q).some(x => same(up(x), up(f)))) q.push(f); } if (s.length < 3 || q.length < 2) return null;
      const cw = { alike: ['Both even or both odd', 'one of each'], first: ['The first one bigger', 'if not'], sum: ['7 or more together', 'less'], near: ['Neighbours', 'others'] }[c[0]];
      return build(r, level, { extra: 2, lib: 'dice2', y: 'die', rule, door: S(side ? p[0] : p[1]), shown: s, ask: { seq: q, want: [0, 1] }, move: 'settle', max: 5,
        win: `${cw[0]}: it ${W2[p[0][0]]}.`, short: `${cw[0].toLowerCase()}: ${W2[p[0][0]]}. Else: ${W2[p[1][0]]}`, why: `${cw[0]}: it ${W2[p[0][0]]}. ${cw[1][0].toUpperCase() + cw[1].slice(1)}: it ${W2[p[1][0]]}. The runs shown were all of one sort.` });
    } }
  ];
  function gets([op, k]) { return op === '+' ? `get ${k} more` : op === '-' ? `lose ${k}` : op === '*' ? 'are doubled' : 'are halved'; }
  /** Three cards on a box: `real` is the order inside, `box` the order written on it, `door` the order people try. */
  function cardsBox(r, level, real, box, door) {
    if (same(real, door)) return null;
    const lib = ['cards', box], x0 = r.range(2, 6), x = r.pick(range(3, 10).filter(q => q !== x0)), at = v => new Set(W.lib(lib).map(e => W.run(e, [[v]])[0]));
    if (at(x0).size < 4 || at(x).size < 4 || W.lib(lib).some(e => W.run(e, seqs(range(1, 12))).some(v => v < 0))) return null;
    const minus = box.some(c => c[0] === '-' && c[1] >= x0); if (minus) return null;
    const names = real.map(c => card(c).t);
    return build(r, level, { lib, rule: { s: real }, door: { s: door }, doorFits: 0, shown: [[x0]], span: [2, 12], ask: ask([x]), cards: box.map(card), move: 'fits', law: true, easy: true, lazy: true, tests: level > 4 ? 1 : 2, max: 2,
      askText: `The three cards work in some order. What does ${x} give?`, win: `First ${names[0]}, then ${names[1]}, then ${names[2]}.`, short: `${names[0]}, then ${names[1]}, then ${names[2]}`, why: `Inside it goes ${names[0]}, ${names[1]}, ${names[2]}: that turns ${x0} into ${W.play({ s: real }, [[x0]])[0]}. ${same(real, box) ? 'The other way round' : 'The order on the box'} would give ${W.play({ s: door }, [[x0]])[0]}.` });
  }
  /** T2 and its sisters: squares and dots go in, others come out, the worth stays. */
  function trayBox(r, level, w) {
    const st = w % 1 ? 2 : 1, tray = () => { for (let i = 0; i < 60; i++) { const s = r.range(0, 6), d = r.range(0, 5), so = r.range(0, 4), o = w * (s - so) + d; if ((s - so) % st === 0 && s + d > 1 && s + d < 9 && o >= 0 && o < 10 && so !== s && so + o > 0 && so + o < 10) return [s, d, so, o]; } return null; };
    const all = []; for (let i = 0; i < 40 && all.length < 8; i++) { const t = tray(); if (t && !all.some(q => q[0] === t[0] && q[1] === t[1])) all.push(t); } if (all.length < 8) return null;
    const q = all.find(t => t[2] > 0 && t[2] < 4 && t[3] > 0 && t[0] + t[1] - t[2] >= 0 && t[3] !== t[0] + t[1] - t[2]); if (!q) return null;
    const rest = all.filter(t => t !== q), shown = rest.slice(0, 2), many = w % 1 ? `Two squares are worth ${2 * w} dots` : `One square is worth ${w} dots`, sum = w * q[0] + q[1]; if (shown.some(t => t[0] + t[1] === t[2] + t[3]) || !shown.some(t => t[0] > t[2]) || shown.every(t => t[3] === q[3])) return null;
    return build(r, level, { kind: 'tray', lib: 'tray', rule: { worth: w }, door: { tray: [1, 1, -1, 0] }, doorFits: 0, shown: shown.map(t => [t]), pad: rest.slice(2, 8), ask: { seq: [[q]], want: [0] }, move: 'fits', law: true, easy: true, max: 2, tests: 2,
      askText: `The last tray gives ${['', 'one square', 'two squares', 'three squares'][q[2]]}. And how many dots?`,
      win: `${many}, before and after.`, short: many[0].toLowerCase() + many.slice(1), why: `${many}, going in and coming out. The number of pieces changes, what they are worth doesn’t${sum % 1 ? '' : `: here ${sum} dots`}.` });
  }
  /** T6 and its turned sister: presses that fall on a beat. Eight ticks are shown, three can be tried, two are kept back, five are asked. */
  function beatBox(r, level, turned) {
    const p = r.range(3, level > 8 ? 5 : 4), f = r.int(p), n = r.range(p > 4 ? 7 : 6, 8), on = t => t % p === f, word = ['', '', '', 'third', 'fourth', 'fifth'][p], rule = turned ? { press: 0 } : { beat: [p, f] }, door = turned ? { beat: [p, f] } : { press: 0 };
    const shown = range(1, n).map(t => [on(t) ? 1 : 0]), tests = 3, from = n + tests + 3, press = range(0, 4).map(() => r.int(2)), ticks = range(from, from + 4);
    if (shown.filter(q => q[0]).length < 2) return null;
    const lit = ticks.filter(on), both = ticks.filter((t, i) => on(t) && press[i]); if (!lit.length || press.filter(q => q).length < 2 || press.filter(q => q).length > 3 || both.length === lit.length || both.length === press.filter(q => q).length) return null;
    return build(r, level, { kind: 'beat', lib: 'beat', rule, door, shown, ask: { seq: shown.concat(range(n + 1, from - 1).map(() => [0]), press.map(q => [q])), want: range(from - 1, from + 3), from }, move: 'settle', law: true, tests, max: 3, easy: turned,
      askText: 'Which of the last five ticks light?', win: turned ? 'It lights when somebody presses.' : `It lights every ${word} tick, pressed or not.`, short: turned ? 'pressing lights it' : `its own beat: every ${word} tick`,
      why: turned ? `It lights when somebody presses, and only then. That the presses came every ${word} tick was chance.` : `The lamp keeps its own beat, every ${word} tick. The presses only happened to fall on it.` });
  }

  /* ---------- fixed puzzles ---------- */
  const fixed = o => { const d = o.data; d.span = d.span || [0, 12]; d.holes = d.holes || []; d.pad = range(d.span[0], d.span[1]).filter(x => !d.holes.includes(x)); return Object.assign(o, { data: Object.assign({ kind: 'num', look: [0, 0, 0, 0], lib: 'num', door: null, y: null, cards: null, reset: false, note: null }, d) }); };
  P.script = {
    lamp: () => fixed({ level: 3, sister: 'lampbox', ask: 'What does 9 give with the lamp off?', answer: [8], trap: { move: 'fits', answer: [11] },
      law: { id: 'key', open: true, turned: false, without: null, holds: [1, 1, 1, 1], breaks: {} },
      data: { look: [0, 0, 1, 0], lib: 'sw', y: 'lamp', rule: { c: ['on'], a: S(['+', 2]), b: S(['-', 1]) }, door: S(['+', 2]), span: [1, 12], holes: [9], shown: [[3, 1], [5, 0], [6, 1]], tests: 2, good: [[4, 0], [4, 1]], ask: { seq: [[9, 0]], want: [0] },
        win: 'Lamp off, so one goes away.', short: 'lamp on: adds 2. Lamp off: takes 1 away', why: 'The lamp decides. On, the box adds two; off, it takes one away.' } }),
    plusdouble: () => fixed({ level: 4, sister: 'cards', ask: '+3 or double, which comes first? What does 7 give?', answer: [20], trap: { move: 'fits', answer: [17] },
      law: { id: 'order', open: true, turned: false, without: null, holds: [1, 0, 0, 1], breaks: { 1: 'Here +3 comes first and doubling second.', 2: 'Nothing goes away here.' } },
      data: { look: [3, 1, 2, 3], lib: ['cards', [['*', 2], ['+', 3]]], rule: S(['+', 3], ['*', 2]), door: S(['*', 2], ['+', 3]), span: [1, 12], holes: [7], cards: [{ t: 'double', s: ['*', 2] }, { t: '+3', s: ['+', 3] }], shown: [[2]], tests: 1, good: [], ask: { seq: [[7]], want: [0] },
        win: 'First +3, then double.', short: '+3, then double', why: 'First +3, then double: 2 becomes 5, then 10. So 7 becomes 10, then 20.' } })
  };
  P.controls = () => fixed({ level: 1, ask: 'What comes out for 7?', answer: [8],
    guide: [{ say: 'Tap the number 4.', at: 'x4' }, { say: 'Tap Feed: it drops in.', at: 'feed' }, { say: 'It adds one. Now go on to the question.', at: 'main' }, { say: 'What comes out for 7? Tap the number 8.', at: 'd8' }, { say: 'Now tap Check.', at: 'main' }],
    data: { look: [3, 0, 0, 1], rule: S(['+', 1]), span: [1, 12], holes: [7], shown: [[1], [2]], tests: 2, good: [[4]], ask: { seq: [[7]], want: [0] }, win: 'One more comes out.', short: 'adds 1', why: 'It adds one to everything.' } });
})();
