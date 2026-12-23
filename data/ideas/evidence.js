/* Ideas for How sure? An idea says what kind of clues there are and which wrong doors stand open; `deal` picks four of all the hands there can be:
   one is the most likely by a clear lead, and what a hurried player goes by (the most of it, the highest share, the one that looks right …) points to another one as often as not. */
(function () {
  'use strict';
  const TR = globalThis.TR, P = TR.places.evidence, E = P.E, { num, cap, S, PLACE } = E, sum = TR.sum, seq = n => Array.from({ length: n }, (_, i) => i);
  const times = q => ({ 2: 'twice', 3: 'three times', 4: 'four times', 5: 'five times', 6: 'six times' })[q], part = q => ({ 2: 'half', 3: 'a third', 4: 'a quarter', 5: 'a fifth', 6: 'a sixth' })[q];
  const amount = v => v % 1 ? String(v).replace(/^0/, '').replace('.5', '½').replace('.25', '¼').replace('.75', '¾') : num(v);

  /* ---------- what a hurried player goes by. Each gives a number, the highest wins ---------- */
  const typical = d => d.src[0].indexOf(Math.max(...d.src[0])), side = (d, t) => Math.sign(d.src[0][t] - d.src[1][t]), of = (x, f) => x.n.reduce((s, c, t) => s + c * f(t), 0);
  const LOOK = {
    most: (d, x) => sum(x.n), least: (d, x) => -sum(x.n), typical: (d, x) => x.n[typical(d)], share: (d, x) => x.n[typical(d)] / sum(x.n), good: (d, x) => of(x, t => side(d, t) > 0 ? 1 : 0), purest: (d, x) => of(x, t => side(d, t) > 0 ? 1 : 0) / sum(x.n), clean: (d, x) => -of(x, t => side(d, t) < 0 ? 1 : 0),
    strongest: (d, x) => { let b = 0, q = -1; d.src[0].forEach((m, t) => { const v = m / Math.max(0.01, d.src[1][t]); if (v > q) { q = v; b = t; } }); return x.n[b]; }, more: (d, x) => of(x, t => side(d, t)), alike: (d, x) => -x.n.reduce((s, c, t) => s + Math.abs(c / sum(x.n) - d.src[0][t] / 10), 0), kinds: (d, x) => x.n.filter(Boolean).length,
    /* with unequal starts */ clues: (d, x) => { const w = E.weights(Object.assign({}, d, { starts: null }), x); return w[0] / w[1]; }, begin: (d, x) => d.starts[x.at][0],
    /* looking for something */ before: (d, x) => x.n, fresh: (d, x) => x.l ? -1 : x.n, looked: (d, x) => x.l,
    /* taxis */ again: (d, x) => x.t.length - new Set(x.t).size, half: (d, x) => 1 - new Set(x.t).size / x.t.length, few: (d, x) => -new Set(x.t).size, rides: (d, x) => x.t.length, short: (d, x) => -x.t.length, one: (d, x) => Math.max(...x.t.map(v => x.t.filter(u => u === v).length)),
    /* rumours */ voices: (d, x) => sum(x.s.map(s => s[0] ? s[1] : -s[1])), yes: (d, x) => sum(x.s.map(s => s[0] ? s[1] : 0)), part: (d, x) => sum(x.s.map(s => s[0] ? s[1] : 0)) / sum(x.s.map(s => s[1])), strings: (d, x) => x.s.filter(s => s[0]).length, tall: (d, x) => Math.max(...x.s.map(s => s[0] ? s[1] : 0)), eyes: (d, x) => sum(x.s.map(s => s[0] ? 1 : -1)),
    /* the seller */ apples: (d, x) => x.pick[0] + x.n[0], nice: (d, x) => (x.pick[0] + x.n[0]) / (sum(x.pick) + sum(x.n)), shown: (d, x) => x.pick[0], ownshare: (d, x) => sum(x.n) ? x.n[0] / sum(x.n) : 0.5,
    /* beads */ colour: (d, x) => Math.max(sum(x.t), x.t.length - sum(x.t)) / x.t.length, black: (d, x) => sum(x.t), long: (d, x) => x.t.length, run: (d, x) => { let b = 1, c = 1; for (let i = 1; i < x.t.length; i++) { c = x.t[i] === x.t[i - 1] ? c + 1 : 1; b = Math.max(b, c); } return b; }, mixed: (d, x) => -LOOK.run(d, x), calm: (d, x) => -x.t.filter((v, i) => i && v !== x.t[i - 1]).length, lively: (d, x) => -LOOK.calm(d, x),
    /* trains */ fulls: (d, x) => x.v.filter(v => v >= d.full).length, rate: (d, x) => x.v.filter(v => v >= d.full).length / x.v.length, crowd: (d, x) => sum(x.v), small: (d, x) => -x.v.length
  };
  /** The one of the four that somebody takes who goes by this look, or -1 if two are equal on top. */
  const door = (d, look) => { const v = d.four.map(x => LOOK[look](d, x)), m = Math.max(...v), i = v.indexOf(m); return v.lastIndexOf(m) === i ? i : -1; };

  /* ---------- four hands ---------- */
  /** How many things there are on a card, whatever the clue is. */
  const things = x => x.n && x.n.length ? sum(x.n) + (x.pick ? sum(x.pick) : 0) : x.t ? x.t.length : x.s ? sum(x.s.map(q => q[1])) : x.v.length;
  /** The right card has the most things, the fewest, or neither, as often as chance would have it: so its size says nothing. */
  const SIZE = ['most', 'least', 'rides', 'short', 'small'], sized = r => coin(r, 'size', 0.26) ? 1 : coin(r, 'size', 0.52) ? -1 : 0;
  const gapAt = l => l < 5 ? 0.12 : l < 9 ? 0.1 : 0.09;
  /** What is left to chance about a puzzle is drawn once and kept until one is found: else those that are easy to find would come more often, and with them the ones a hurried player gets right. */
  let luck = {}, ease = 1, lead = 1; const coin = (r, name, p) => (name in luck ? luck[name] : luck[name] = r()) < p;      // ease: after some tries in vain one look after the other is let go
  /** o: { looks: what may mislead, off: how often each of them has to, hard: those that have to nearly always, trap: [looks] the wrong door of the idea, lo, hi: how sure the best one is, best(x), ok(four) }
      Every x in the list has x.p. Gives d.four in a mixed order and the trap, or null. */
  function deal(r, l, d, list, o) {
    const gap = o.gap || gapAt(l), lo = o.lo === undefined ? 0.6 : o.lo, hi = o.hi || 1.1, val = (x, n) => { const f = x.f || (x.f = {}); return f[n] === undefined ? f[n] = LOOK[n](d, x) : f[n]; }, bests = list.filter(x => x.p >= lo && x.p <= hi && (!o.best || o.best(x))); if (!bests.length) return null;
    const usual = o.off === undefined ? l < 4 ? 0.45 : 0.74 : o.off, off = o.looks.filter(n => !SIZE.includes(n) && coin(r, n, (o.hard && o.hard.includes(n) ? 0.9 : usual) * ease));
    const pool = bests.slice(), size = ease > 0.4 ? sized(r) : 0, tight = ease > 0.3, near = o.near === undefined ? 0.2 : o.near, big = x => x.z === undefined ? x.z = things(x) : x.z;
    for (let k = 0; k < 60 && pool.length; k++) {
      const at = r.int(pool.length), b = pool[at], tb = big(b), rest = list.filter(x => x.p <= b.p - gap && !(o.not && o.not(x)) && (size > 0 ? big(x) <= tb : size < 0 ? big(x) >= tb : true)), close = rest.filter(x => x.p > near && (!tight || x.p >= b.p - lead)), over = []; let fine = rest.length > 2 && close.length > 0;
      if (fine && !size && ease > 0.4) { over.push(rest.filter(x => big(x) > tb), rest.filter(x => big(x) < tb)); fine = over[0].length > 0 && over[1].length > 0; }
      /* whoever goes by this look must be able to go wrong; the look that failed last is asked first */
      for (let q = 0; q < off.length && fine; q++) { const n = off[q], h = val(b, n); if (!rest.some(x => val(x, n) > h)) { fine = false; if (q) off.unshift(off.splice(q, 1)[0]); } }
      if (!fine) { pool.splice(at, 1); continue; }
      for (const n of off) { const h = val(b, n); over.push(rest.filter(x => val(x, n) > h)); }
      for (let j = 0; j < 24; j++) {
        /* one runs close behind; the other two are taken from those that mislead by a look nobody serves yet */
        const four = [b, r.pick(close)]; for (let q = 0; q < 2; q++) { const open = over.filter(l => !four.some(x => l.includes(x))); four.push(r.pick(open.length ? r.pick(open) : rest)); }
        if (four[1] === four[2] || four[1] === four[3] || four[2] === four[3] || new Set(four.map(x => x.id)).size < 4 || over.some(l => !l.includes(four[1]) && !l.includes(four[2]) && !l.includes(four[3])) || (o.ok && !o.ok(four, d))) continue;
        return finish(r, d, four, o);
      }
    }
    return null;
  }
  function finish(r, d, four, o) {
    d.four = r.shuffle(four).map(x => { const y = Object.assign({}, x); delete y.p; delete y.id; delete y.f; delete y.z; return y; }); const b = E.best(d); let trap = null;
    for (const n of o.trap || []) { const i = door(d, n); if (i >= 0 && i !== b) { trap = i; break; } }
    return { b, trap };
  }
  /** Every hand with lo to hi pieces, at most `each` of a type. */
  const kept = new Map();
  function hands(d, lo, hi, each, extra) {
    const key = JSON.stringify([d.c, d.src, extra ? d.starts : 0, lo, hi, each, extra]), old = kept.get(key); if (old) return old; if (kept.size > 80) kept.clear();
    const T = d.types.length, out = [], go = (t, n, left) => { if (t === T) { if (hi - left >= lo) out.push(n); return; } for (let c = 0; c <= Math.min(each, left); c++) go(t + 1, n.concat(c), left - c); }; go(0, [], hi);
    const list = out.map(n => { const x = Object.assign({ n, id: n.join() }, extra || {}); const w = E.weights(d, x), s = sum(w); x.p = s ? w[0] / s : 0; if (x.at !== undefined) x.id += '@' + x.at; return x; }); kept.set(key, list); return list;
  }
  /** Somebody may think of ten pieces in a bag that are not put back. Then the same one of the four has to be the best, or the picture speaks against it. */
  function steady(d) {
    const fits = d.src.map(m => d.four.map(x => x.n.every((c, t) => c <= m[t]))), can = d.four.every((_, i) => fits.some(f => f[i])); if (!can) return true;
    const p = d.four.map(x => { const w = E.weights(Object.assign({}, d, { c: 'gone' }), x).map((v, k) => v * (d.starts ? d.starts[x.at][k] : 1)); return w[0] / sum(w); }); return p.indexOf(Math.max(...p)) === E.best(d);
  }

  /** Somebody may think that a taxi that just went off can't be the next one. Where no trip speaks against that, the same one has to be the best. */
  function other(d) {
    if (d.four.some(x => x.t.some((v, i) => i && v === x.t[i - 1]))) return true;
    const p = d.four.map(x => { const w = d.src.map(n => x.t.reduce((w, v, i) => w * (x.t.indexOf(v) < i ? 1 : Math.max(0, n - new Set(x.t.slice(0, i)).size)) / (i ? n - 1 : n), 1)); return w[0] / sum(w); }); return p.indexOf(Math.max(...p)) === E.best(d);
  }

  /** Somebody may think of a crate with so many apples, out of which the seller took the good ones first. Then the same crate has to be the best, too. */
  function stock(d, all) {
    const p = d.four.map(x => { const w = d.src.map(m => { let left = m.map(c => c * all / 10), v = 1, n = all; const take = (t, luck) => { if (luck) v *= Math.max(0, left[t]) / n; n--; left[t]--; }; x.pick.forEach((c, t) => { for (let i = 0; i < c; i++) take(t, x.blind); }); x.n.forEach((c, t) => { for (let i = 0; i < c; i++) take(t, true); }); return v; }), s = sum(w); return s ? w[0] / s : 0; });
    return p.indexOf(Math.max(...p)) === E.best(d);
  }

  /* ---------- the stories ---------- */
  const SKIN = { radio: ['guitar', 'horn', 'drum'], nest: ['white', 'stripe', 'dark'], plate: ['star', 'heart', 'ring', 'moon'], bus: ['case', 'ball', 'shade', 'pack'] };
  /** A story for pieces out of `src`: who they may come from, and which pieces stand for the types. */
  function story(r, src, only) {
    const skin = r.pick(only || Object.keys(SKIN)), T = src[0].length, order = r.shuffle(seq(T));      // the types change places, so that the telling one isn't always the last
    return { c: 'mix', skin, who: r.sample(Object.keys(S[skin].who), src.length), types: r.sample(SKIN[skin], T), src: src.map(m => order.map(t => m[t])), at0: order };
  }
  const W = (d, k) => S[d.skin].by(E.name(d, k)), T = (d, t, n) => S[d.skin].types[d.types[t]][n === 1 ? 0 : 1], V = d => S[d.skin].does, pl = n => 'number ' + (n + 1);
  const short = (d, k) => who(d, k).replace(/^people from /, ''), by = (d, k) => ({ radio: 'on ', bus: 'from ' }[d.skin] || 'with ') + short(d, k);
  /** `Radio Moon plays guitars`, `An owl loses white feathers`, `People from the beach carry balls`. */
  const does = (d, k, t, how) => `${cap(W(d, k))} ${how ? how + ' ' : ''}${V(d)} ${T(d, t)}`, who = (d, k) => { const w = W(d, k); return /^(Radio|Ada|Bo|Cem)/.test(w) ? w : w[0].toLowerCase() + w.slice(1); };
  const say = (id, lv, saying, draw, o) => P.ideas.push(Object.assign({ id, lv, say: saying, draw(r, l) { luck = {}; lead = 0.42 - 0.24 * (l - lv[0]) / (lv[1] - lv[0]); for (let k = 0; k < 40; k++) { ease = 1 - k / 40; const x = draw(r, l); if (x) return x; } return null; } }, o));
  const item = (d, x, why, o, mark) => { d.why = why; if (mark) d.mark = mark; delete d.at0; return Object.assign({ ask: S[d.skin].ask(d.skin === 'look' ? d : d.who ? E.name(d, 0) : ''), data: d, answer: x.b, retry: false, trap: x.trap === null ? null : { move: 'else', answer: x.trap } }, o); };
  const PLAIN = ['most', 'least', 'typical', 'share', 'good', 'purest', 'clean', 'strongest', 'alike'];

  say('only', [1, 3], 'A piece that only one of them has settles it, for or against.', (r, l) => {
    const yes = coin(r, 'yes', 0.5), d = story(r, r.pick(yes ? [[[5, 3, 2], [4, 6, 0]], [[4, 4, 2], [5, 5, 0]], [[6, 2, 2], [4, 6, 0]], [[3, 5, 2], [5, 5, 0]]] : [[[7, 3, 0], [4, 4, 2]], [[6, 4, 0], [3, 5, 2]], [[5, 5, 0], [3, 4, 3]], [[8, 2, 0], [4, 3, 3]]])), key = d.at0.indexOf(2), all = hands(d, 1, 3 + l, 4);
    const x = deal(r, l, d, all, yes ? { looks: ['typical', 'share', 'most'], off: 0.3 + l * 0.12, lo: 1, best: h => h.n[key] === 1, trap: ['typical', 'share', 'most'] } : { looks: ['typical', 'share', 'most'], off: 0.3 + l * 0.12, lo: 0.6, trap: ['typical', 'good', 'most'], ok: f => f.some(h => h.n[key] && sum(h.n) > 2) && f.filter(h => h.n[key]).length < 3 }); if (!x || !steady(d)) return null;
    const out = d.four.findIndex(h => h.n[key] && LOOK.good(d, h) === Math.max(...d.four.filter(q => q.n[key]).map(q => LOOK.good(d, q)))), top = pl(x.b), K = T(d, key), none = `${does(d, 0, key, 'never')}`;
    d.whys = d.four.map((h, i) => i === x.b ? null : yes ? `Only ${who(d, 0)} ${V(d)} ${K}. ${cap(top)} has one, ${pl(i)} has none. One is enough.` : h.n[key] ? `${none}, and ${pl(i)} has ${num(h.n[key])}. That rules it out, however well the rest fits.` : `${none}. ${cap(pl(i))} has none, but ${top} fits better still.`);
    return item(d, x, yes ? `Only ${who(d, 0)} ${V(d)} ${K}, and ${top} has one. One is enough.` : `${none}. That rules out ${pl(out)}, however well the rest fits.`, { d: 0.3 }, d.types.map((_, t) => t === key ? 'key' : 'dim'));
  });

  say('plus', [1, 5], 'What speaks for it and what speaks against it cancel out; what is left over counts.', (r, l) => {
    const d = story(r, r.pick(l < 3 ? [[[8, 2], [2, 8]], [[7, 3], [3, 7]]] : [[[8, 2], [2, 8]], [[7, 3], [3, 7]], [[6, 4], [4, 6]], [[6, 4], [4, 6]]])), a = d.at0.indexOf(0), left = h => h.n[a] - h.n[1 - a];
    const x = deal(r, l, d, hands(d, 1, [0, 4, 5, 7, 9, 10][l], l < 3 ? 4 : 6), { looks: ['most', 'typical', 'share', 'least', 'clean', 'alike'], off: l < 3 ? 0.3 : 0.72, trap: ['share', 'typical', 'most'], best: h => l < 3 || h.n[1 - a] > 0 || r.chance(0.4) }); if (!x || !steady(d)) return null;
    d.cancel = [0, 1]; const b = left(d.four[x.b]), next = Math.max(...d.four.filter((_, i) => i !== x.b).map(left));
    return item(d, x, `${cap(T(d, a))} and ${T(d, 1 - a)} cancel out. ${cap(pl(x.b))} is left with ${num(b)} ${T(d, a, b)}, no other with ${next > 0 ? 'more than ' + num(next) : 'any'}.`);
  });

  say('same', [2, 6], 'What is as common with both says nothing, however much of it there is.', (r, l) => {
    const d = story(r, r.pick([[[5, 4, 1], [5, 1, 4]], [[4, 5, 1], [4, 1, 5]], [[6, 3, 1], [6, 1, 3]], [[4, 4, 2], [4, 2, 4]]])), o = d.at0.indexOf(0), a = d.at0.indexOf(1), c = d.at0.indexOf(2);
    const x = deal(r, l, d, hands(d, 1, 4 + Math.ceil(l / 2), 5), { looks: PLAIN.filter(n => n !== 'strongest'), off: l < 4 ? 0.45 : 0.68, trap: ['typical', 'alike', 'most', 'good'], ok: f => f.some((h, i) => i && h.n[o] > 2) }); if (!x || !steady(d)) return null;
    const h = d.four[x.b].n, more = h[a] - h[c];
    return item(d, x, `${cap(T(d, o))} are as common with both and say nothing. ${cap(pl(x.b))} has ${h[c] ? `${num(more)} more ${T(d, a, more)} than ${T(d, c)}` : `${num(h[a])} ${T(d, a, h[a])} and no ${T(d, c)}`}.`, null, d.at0.map(t => t ? '' : 'off'));
  });

  say('dry', [3, 6], 'Nothing happens, and that adds up too.', (r, l) => {
    const kids = coin(r, 'kids', 0.6), d = { c: 'mix', skin: 'station', who: ['sun', 'rain'], types: ['dry', 'kid', r.pick(['wet', 'soaked'])], src: kids ? [[6, 4, 0], [3, 1, 6]] : [[4, 6, 0], [1, 3, 6]] }, big = kids ? 1 : 0;
    const x = deal(r, l, d, hands(d, 1, 4 + Math.floor(l / 2), 4).filter(h => h.n[2] < 2), { looks: ['most', 'typical', 'least', 'kinds'], off: l < 4 ? 0.5 : 0.75, trap: ['most', 'typical'], ok: f => f.some(h => h.n[2]) || r.chance(0.3) }); if (!x) return null;
    return item(d, x, `In the rain dry grown-ups are only ${kids ? 'half' : 'a quarter'} as common, dry children ${kids ? 'a quarter' : 'half'}. So everybody who is dry says something.`, { d: big ? 0.5 : 0.6 });
  });

  say('fits', [4, 8], 'Don’t ask whether it fits; ask whom it fits better.', (r, l) => {
    const d = story(r, r.pick([[[5, 3, 2], [8, 1, 1]], [[4, 3, 3], [8, 1, 1]], [[4, 4, 2], [8, 1, 1]], [[6, 2, 2], [8, 1, 1]], [[4, 4, 2], [7, 2, 1]]])), a = d.at0.indexOf(0), all = hands(d, 1, 6, 5);
    const x = deal(r, l, d, all, { looks: ['most', 'typical', 'share', 'good', 'purest', 'clean', 'strongest', 'alike', 'least'], off: 0.66, hard: ['strongest', 'good', 'alike'], trap: ['alike', 'typical', 'share'], best: h => h.n[a] > 0, ok: (f, q) => { const v = f.map(h => LOOK.typical(q, h)); return Math.max(...v) > v[0]; } }); if (!x || !steady(d)) return null;
    return item(d, x, `${cap(T(d, a))} are common with both, but more so ${by(d, 1)}: ${num(d.src[1][a])} in ten against ${num(d.src[0][a])}. So they speak for ${short(d, 1)}.`, null, d.at0.map(t => t ? '' : 'key'));
  });

  say('weight', [5, 9], 'One strong clue can outweigh several weak ones, and the other way round.', (r, l) => {
    const d = story(r, r.pick([[[4, 4, 2], [8, 1, 1]], [[3, 4, 3], [6, 1, 3]], [[6, 1, 3], [3, 4, 3]], [[8, 1, 1], [4, 4, 2]], [[2, 6, 2], [6, 3, 1]], [[6, 3, 1], [2, 6, 2]]]));
    const x = deal(r, l, d, hands(d, 2, 5 + Math.floor(l / 3), 5), { looks: ['most', 'least', 'typical', 'share', 'good', 'purest', 'clean', 'strongest', 'more', 'alike'], off: 0.7, trap: ['more', 'good', 'clean', 'purest'] }); if (!x || !steady(d)) return null;
    const q = d.src[0].map((m, t) => m / d.src[1][t]), up = q.indexOf(Math.max(...q)), down = q.indexOf(Math.min(...q));
    return item(d, x, `${cap(T(d, up))} are ${times(Math.round(q[up]))} as common ${by(d, 0)}, ${T(d, down)} only ${part(Math.round(1 / q[down]))}. Weigh them, don’t count them.`, null, d.types.map((_, t) => t === up || t === down ? '' : q[t] === 1 ? 'off' : 'dim'));
  });

  say('look', [4, 8], 'A place that was searched in vain is worth less than before, even if it was the best.', (r, l) => {
    const miss = l > 6 && r.chance(0.4) ? 3 : 2, what = r.pick(['key', 'cat', 'phone']), ids = r.sample(what === 'cat' ? ['sofa', 'bed', 'yard', 'hall', 'desk', 'car'] : ['coat', 'sofa', 'car', 'bag', 'desk', 'bed', 'hall'], 4), d = { c: 'look', skin: 'look', what, miss };
    for (let k = 0; k < 400; k++) {
      d.four = ids.map(id => ({ id, n: r.range(1, 8), l: r.pick([0, 0, 1, 1, 2, l > 5 ? 3 : 1]) })); const all = sum(d.four.map(x => x.n)); if (all < 9 || all > 18 || !d.four.some(x => x.l)) continue;
      const p = E.chance(d), b = E.best(d), next = Math.max(...p.filter((_, i) => i !== b)), start = door(d, 'before'), fresh = door(d, 'fresh'); if (p[b] - next < gapAt(l) || k < 240 && p[b] - next > lead || start < 0 || new Set(d.four.map(x => x.n + '.' + x.l)).size < 4) continue;
      if (r.chance(0.8) && start === b || r.chance(0.7) && fresh === b || r.chance(0.7) && door(d, 'looked') === b || !d.four[b].l && !d.four[start].l) continue;
      const v = i => d.four[i].n / Math.pow(miss, d.four[i].l), nice = i => miss === 2 ? v(i) * 4 % 1 === 0 : v(i) % 1 === 0, trap = start !== b ? start : fresh >= 0 && fresh !== b ? fresh : null, show = start !== b ? start : b; if (!nice(show) || !nice(b)) continue;
      const began = i => `${cap(PLACE[d.four[i].id])} began with ${num(d.four[i].n)}`;
      return item(d, { b, trap }, `Each look leaves only ${miss === 2 ? 'half' : 'a third'} of a place. ${start !== b ? `${began(start)} and is down to ${amount(v(start))}, ${PLACE[d.four[b].id]} still has ${amount(v(b))}.` : `${began(b)} and still has ${amount(v(b))}, more than any other.`}`);
    }
    return null;
  });

  say('rare', [6, 12], 'Where it comes from counts as much as what is found.', (r, l) => {
    /* from the usual place or from the rare one: neither is the thing to go by */
    const rare = coin(r, 'rare', 0.45), [skin, at] = r.pick([['bus', ['morning', 'evening']], ['nest', ['wood', 'pond']], ['bus', ['evening', 'morning']], ['nest', ['pond', 'wood']]]), d = Object.assign(story(r, r.pick([[[6, 3, 1], [3, 6, 1]], [[8, 2], [4, 6]], [[6, 4], [3, 7]], [[6, 2, 2], [2, 6, 2]]]), [skin]), { at, starts: r.pick([[[5, 5], [2, 8]], [[8, 2], [2, 8]], [[6, 4], [2, 8]], [[5, 5], [1, 9]], [[7, 3], [1, 9]]]) });
    const x = deal(r, l, d, [0, 1].flatMap(i => hands(d, 1, (i ? 5 : 4) + (l > 7) + (l > 9 && !i), 5, { at: i })), { looks: rare ? ['begin', 'strongest', 'purest', 'most', 'typical', 'clean', 'least', 'alike'] : ['clues', 'strongest', 'good', 'purest', 'more', 'most', 'typical', 'clean', 'least', 'alike'], off: 0.62, hard: rare ? ['begin'] : ['clues'], best: h => h.at === (rare ? 1 : 0), trap: rare ? ['purest', 'most', 'typical', 'good'] : ['clues', 'more', 'purest', 'good'], ok: f => f.filter(h => h.at === 0).length === 2 }); if (!x || !steady(d)) return null;
    const few = d.starts[1][0], when = E.START[at[1]][1], one = skin === 'bus' ? few === 1 ? 'bus' : 'buses' : few === 1 ? 'nest' : 'nests', does = (few === 1 ? ['comes from ', 'belongs to '] : ['come from ', 'belong to '])[skin === 'bus' ? 0 : 1] + E.name(d, 0), rate = i => LOOK.clues(d, d.four[i]);
    return item(d, x, rare ? `${cap(when)} only ${num(few)} ${one} in ten ${does}. But the clues of ${pl(x.b)} make up for it.` : x.trap !== null && d.four[x.trap].at === 1 && rate(x.trap) > rate(x.b) * 1.01 ? `${cap(pl(x.trap))} has better clues, but ${when} only ${num(few)} ${one} in ten ${does}. That counts as well.` : `Two things count: where it comes from, and what is found. ${cap(pl(x.b))} is the best of both.`);
  });

  say('say', [6, 11], 'Count eyes, not voices: who only passes it on adds nothing.', (r, l) => {
    const near = l > 8 && coin(r, 'near', 0.65), d = { c: 'say', skin: 'rumour', who: ['true', 'not'], far: near ? [3, 4] : r.pick([[3, 4], [2, 3]]) }; if (near) d.near = [9, 10]; const list = [], len = () => r.pick([1, 1, 2, 2, 3, 4]);
    for (let k = 0; k < 90; k++) { const n = r.range(1, 4), s = seq(n).map(() => [r.chance(0.7) ? 1 : 0, len(), near && r.chance(0.4) ? 1 : 0]), v = sum(s.map(q => q[1])); if (v < 2 || v > 8) continue; s.sort((a, b) => b[0] - a[0] || b[1] - a[1]); const x = { s, id: s.join('/') }, w = E.weights(d, x); x.p = w[0] / sum(w); list.push(x); }
    const x = deal(r, l, d, list, { looks: ['voices', 'yes', 'part', 'tall', near ? 'eyes' : 'strings'], off: 0.7, trap: near ? ['eyes', 'voices', 'yes', 'part'] : ['voices', 'yes', 'part', 'strings'] }); if (!x) return null;
    const eyes = (i, y) => d.four[i].s.filter(s => s[0] === y).length, b = eyes(x.b, 1), no = eyes(x.b, 0);
    return item(d, x, near ? 'Count eyes, not voices. One who saw it from near is worth two who saw it from far, and the others only pass it on.' : `Count eyes, not voices. In ${pl(x.b)} ${num(b)} ${b === 1 ? 'person saw it and says' : 'people saw it and say'} yes, ${no ? num(no) : 'nobody'} ${no > 1 ? 'say' : 'says'} no. The others only pass it on.`);
  });

  say('sell', [7, 11], 'What somebody picked out for you says nothing, what was taken blindly says a lot.', (r, l) => {
    const d = { c: 'mix', skin: 'crate', who: ['good', 'bad'], types: ['good', 'bad'], src: r.pick([[[8, 2], [4, 6]], [[8, 2], [2, 8]], [[9, 1], [3, 7]], [[6, 4], [3, 7]]]) }, key = 'sell' + d.src, put = x => { const w = E.weights(d, x); x.p = w[0] / sum(w); return x; };
    if (!kept.has(key)) { const all = []; for (let g = 1; g <= 5; g++) for (let a = 0; a <= 5; a++) for (let b = 0; b <= 4; b++) if (g + a + b > 1 && a + b < 7) all.push(put({ pick: [g, 0], n: [a, b], id: g + '/' + a + ',' + b })); kept.set(key, all); }
    const list = kept.get(key).slice(); if (l > 8) for (let k = 0; k < 40; k++) { const q = [r.range(1, 3), r.int(2)], n = [r.range(0, 4), r.range(0, 3)]; if (sum(n) < 6) list.push(put({ pick: q, luck: q, blind: true, n, id: 'b' + q + '/' + n })); }      // now and then he doesn't look either
    const x = deal(r, l, d, list, { looks: ['apples', 'nice', 'shown', 'ownshare', 'good', 'clean', 'alike'], off: l < 9 ? 0.55 : 0.7, hard: ['good'], trap: ['apples', 'nice', 'shown'], ok: f => f.filter(h => !h.blind).length > 1 }); if (!x || !stock(d, 40)) return null;
    const q = d.four[x.b], good = q.n[0] + (q.blind ? q.pick[0] : 0), bad = q.n[1] + (q.blind ? q.pick[1] : 0);
    return item(d, x, `Good apples that the seller picked say nothing. Without looking, ${pl(x.b)} gave ${num(good)} good and ${num(bad)} bad ${bad === 1 ? 'one' : 'ones'}.`);
  });

  say('again', [7, 12], 'Where the same ones come round again, there are only a few.', (r, l) => {
    const d = { c: 'again', skin: 'trip', who: ['town', 'city'], src: r.pick([[4, 12], [3, 9], [4, 10]]) }, key = 'again' + d.src, signs = seq(8);
    /* every way in which two to eight rides fall on different taxis; which taxi has which sign and who comes when is drawn at the end */
    if (!kept.has(key)) { const all = [], go = (left, most, l) => { if (!left) { const t = l.flatMap((c, i) => Array(c).fill(i)), x = { t, id: l.join() }; const w = E.weights(d, x); x.p = w[0] / sum(w); all.push(x); return; } for (let c = Math.min(left, most); c > 0; c--) if (l.length < 6) go(left - c, c, l.concat(c)); }; for (let n = 2; n <= 8; n++) go(n, 6, []); kept.set(key, all); }
    const list = kept.get(key).filter(x => x.t.length < (l < 10 ? 8 : 9));
    const x = deal(r, l, d, list, { looks: ['again', 'half', 'few', 'rides', 'short', 'one'], off: 0.6, hard: ['half'], trap: ['again', 'one', 'few', 'short'] }); if (!x) return null; for (const h of d.four) { const q = r.shuffle(signs); h.t = r.shuffle(h.t.map(v => q[v])); } if (!other(d)) return null;
    const diff = i => new Set(d.four[i].t).size, more = i => d.four[i].t.length - diff(i), over = x.trap !== null && diff(x.trap) > d.src[0] ? x.trap : -1;
    return item(d, x, over >= 0 ? `${cap(pl(over))} met ${num(diff(over))} different taxis, and the small town has only ${num(d.src[0])}. ${cap(pl(x.b))} met ${num(more(x.b))} again.` : `Meeting a taxi again speaks for few taxis, each new one for many. ${cap(pl(x.b))} met ${num(more(x.b))} again and ${num(diff(x.b))} different ${diff(x.b) === 1 ? 'one' : 'ones'}.`);
  });

  say('three', [9, 12], 'It has to beat both of the others, not just one.', (r, l) => {
    const d = story(r, r.pick([[[4, 4, 2], [4, 1, 5], [1, 4, 5]], [[4, 4, 2], [4, 2, 4], [2, 4, 4]], [[3, 6, 1], [3, 2, 5], [1, 6, 3]], [[5, 4, 1], [5, 1, 4], [2, 4, 4]]])), a = d.at0.indexOf(0), c = d.at0.indexOf(1), both = h => Math.min(h.n[a], h.n[c]);
    const x = deal(r, l, d, hands(d, 2, l < 11 ? 6 : 7, 5), { looks: ['most', 'typical', 'share', 'good', 'purest', 'clean', 'strongest', 'alike'], off: 0.66, hard: ['alike'], trap: ['typical', 'good', 'most', 'purest', 'alike'], best: h => both(h) > 0, ok: f => f.some((h, i) => i && Math.max(h.n[a], h.n[c]) > Math.max(f[0].n[a], f[0].n[c])) }); if (!x || !steady(d)) return null;
    /* the third kind speaks against the one who is asked for, whoever else it was */
    const z = d.at0.indexOf(2), odds = d.four.map(h => E.weights(d, h)), rule = `${cap(T(d, a))} speak only against ${short(d, 2)}, ${T(d, c)} only against ${short(d, 1)}, ${T(d, z)} against ${short(d, 0)}.`;
    d.whys = d.four.map((h, i) => { if (i === x.b) return null; const w = odds[i], left = [1, 2].filter(k => w[k] >= w[0] * (1 - 1e-9)); return left.length === 1 ? `In ${pl(i)} it is as likely ${short(d, left[0])} as ${short(d, 0)}, or more so. ${cap(pl(x.b))} beats both.` : left.length ? `In ${pl(i)} both of the others are as likely as ${short(d, 0)}, or more so. ${cap(pl(x.b))} beats both.` : `It has to beat both of the others. ${cap(pl(i))} does, but ${pl(x.b)} does it more clearly.`; });
    return item(d, x, rule);
  });

  /* ---------- the law: a few can fool you ---------- */
  /** How often a plain wheel wins as often as that, or more often. */
  const chances = ([a, b]) => { let c = 1, all = 0, N = a + b; for (let i = 0; i < N; i++) c /= 2; for (let i = 0; i <= N; i++) { if (i >= a) all += c; c = c * (N - i) / (i + 1); } return all; };
  say('wheel', [3, 9], 'Three out of three says less than sixty-five out of a hundred.', (r, l) => {
    /* a few that were all wins, and hundreds: one good, one dull that may have more wins than the good one because it was turned more often; the fourth is small or dull */
    const turned = coin(r, 'turned', 0.4), src = r.pick([[[7, 3], [5, 5]], [[7, 3], [5, 5]], [[8, 2], [5, 5]]]), d = { c: 'mix', skin: 'wheel', big: true, who: ['luck', 'plain'], types: ['win', 'miss'], src }, lucky = src[0][0] === 8, P0 = (a, b) => { const x = { n: [a, b], id: a + ':' + b }, w = E.weights(d, x); x.p = w[0] / sum(w); return x; };
    const dull = (N, lo) => { const a = Math.round(N * r.range(lo || 44, lucky ? 60 : 57) / 100); return P0(a, N - a); }, few = r.range(turned ? 5 : 3, turned ? 9 : lucky ? 5 : 6), N = r.pick([30, 40, 50, 60, 80, 100]), good = Math.round(N * r.range(lucky ? 72 : 65, lucky ? 82 : 76) / 100), M = coin(r, 'more', 0.55) ? 100 : r.pick([20, 30, 40, 50]);
    const four = [P0(few, 0), turned ? dull(Math.max(80, N), 54) : P0(good, N - good), dull(M), coin(r, 'small', 0.6) ? P0(r.range(2, 6), r.range(1, 3)) : dull(r.pick([20, 30, 40, 60, 80]))], right = turned ? 0 : 1; if (new Set(four.map(x => x.id)).size < 4) return null;
    const gap = four[right].p - Math.max(...four.filter((_, i) => i !== right).map(x => x.p)); if (gap < gapAt(l) || ease > 0.5 && gap > lead || four[right].p < 0.75) return null; if (four.slice(2).some(x => x.n[1] === 0) || !turned && chances(four[1].n) > 0.01) return null;
    /* the one that misleads: the few, or, where they are enough, the hundred with the most wins */
    const lure = turned ? four.slice(1).reduce((a, x) => x.n[0] > a.n[0] ? x : a) : four[0], x = finish(r, d, four.slice(), {}), without = d.four.findIndex(q => q.n.join() === lure.n.join()), [A, B] = turned ? lure.n : four[1].n;
    return item(d, { b: x.b, trap: without }, turned ? `${A} wins in ${A + B} are closer to a plain wheel. ${cap(num(few))} of ${num(few)} happen to a plain wheel only once in ${2 ** few} times.` : `${cap(num(few))} wins in ${num(few)} happen to one plain wheel in ${2 ** few}. ${A} wins in ${A + B} happen to almost none.`, { law: { without, turned } });
  }, { law: { id: 'few' } });

  /* ---------- held back for the measurement: three kinds of clue that no idea above uses ---------- */
  say('beads', [3, 9], 'The clue is the step from one bead to the next.', (r, l) => {
    const keep = coin(r, 'keep', 0.55), s = r.pick([[7, 3], [8, 2]]), d = { c: 'next', skin: 'string', who: keep ? ['Ida', 'Oto'] : ['Oto', 'Ida'], src: keep ? s : [s[1], s[0]] }, list = [];
    for (let k = 0; k < 160; k++) { const n = r.range(3, l < 6 ? 8 : 9), q = r.pick([2, 5, 8]) / 10, t = [r.int(2)]; while (t.length < n) t.push(r.chance(q) ? t[t.length - 1] : 1 - t[t.length - 1]); const x = { t, id: t.join('') }, w = E.weights(d, x); x.p = w[0] / sum(w); list.push(x); }
    const x = deal(r, l, d, list, { looks: ['colour', 'black', 'long', keep ? 'run' : 'mixed', keep ? 'calm' : 'lively'], off: 0.6, trap: keep ? ['colour', 'run', 'long', 'black'] : ['mixed', 'long', 'lively'] }); if (!x) return null;
    const t = d.four[x.b].t, turns = t.filter((v, i) => i && v !== t[i - 1]).length, same = t.length - 1 - turns;
    return item(d, x, `What counts is each step to the next bead. ${cap(pl(x.b))} has ${num(same)} ${same === 1 ? 'step' : 'steps'} to the same kind and ${num(turns)} to the other.`);
  }, { held: true });

  say('eaten', [3, 9], 'What is used up can’t come again.', (r, l) => {
    /* either one has more of a thing than the other box ever held, or the one with the most of it has too much of the other thing */
    const plenty = coin(r, 'plenty', 0.68), d = { c: 'gone', skin: 'box', who: r.sample(['Ada', 'Bo', 'Cem'], 2), types: r.shuffle(['nut', 'grape']), src: r.pick([[[6, 4], [3, 7]], [[7, 3], [4, 6]], [[6, 4], [2, 8]], [[5, 5], [2, 8]], [[7, 3], [3, 7]]]) }, [A, B] = d.src, sure = h => h.n[0] > B[0], never = h => h.n[1] > A[1];
    const all = hands(d, 2, 8, 6).filter(h => [A, B].some(m => h.n.every((c, t) => c <= m[t])));
    const x = deal(r, l, d, all, plenty ? { looks: ['more', 'share', 'clean', 'least', 'alike'], off: 0.6, hard: ['more'], best: sure, trap: ['share', 'most', 'alike', 'clean'] } : { looks: ['share', 'more', 'alike', 'most'], off: 0.5, hard: ['more', 'share'], best: h => !sure(h), trap: ['typical', 'more', 'most', 'share'], ok: f => f.some((h, i) => i && never(h) && h.n[0] > f[0].n[0]) }); if (!x) return null;
    const b = d.four[x.b], out = d.four.findIndex(h => never(h) && h.n[0] > b.n[0]); d.extra = plenty ? [0, B[0]] : [1, A[1]];
    const gone = i => { const n = d.four[i].n; return num(n[0]) + ' ' + T(d, 0, n[0]); };
    d.whys = d.four.map((h, i) => i === x.b ? null : never(h) ? `${cap(W(d, 0))}’s box had only ${num(A[1])} ${T(d, 1, A[1])}. ${cap(num(h.n[1]))} are gone from ${pl(i)}, so it can’t be that one.` : plenty ? `There were only ${num(B[0])} ${T(d, 0, B[0])} in ${W(d, 1)}’s box. ${cap(gone(x.b))} are gone from ${pl(x.b)}, ${h.n[0] ? 'only ' + num(h.n[0]) : 'none'} from ${pl(i)}.` : `${cap(pl(i))} can be ${W(d, 0)}’s. But what is gone from ${pl(x.b)} fits that box better.`);
    return item(d, x, plenty ? `There were only ${num(B[0])} ${T(d, 0, B[0])} in ${W(d, 1)}’s box, and ${num(b.n[0])} are gone from ${pl(x.b)}.` : `${cap(W(d, 0))}’s box had only ${num(A[1])} ${T(d, 1, A[1])}. ${cap(num(d.four[out].n[1]))} are gone from ${pl(out)}, so it can’t be that one.`);
  }, { held: true });

  say('coach', [3, 9], 'You meet people, not coaches, and most people sit where it is full.', (r, l) => {
    const d = { c: 'crowd', skin: 'train', full: 8, top: 8 }, list = [];
    for (let k = 0; k < 160; k++) { const n = r.range(2, 5), f = r.range(0, Math.min(3, n)), v = r.shuffle(seq(n).map(i => i < f ? 8 : r.range(1, 6))), x = { v, id: v.slice().sort().join() }; x.p = sum(v.filter(q => q >= 8)) / sum(v); list.push(x); }
    const x = deal(r, l, d, list, { looks: ['fulls', 'rate', 'crowd', 'small'], off: 0.72, lo: 0.5, hi: 0.95, trap: ['fulls', 'rate', 'crowd'] }); if (!x) return null; const v = d.four[x.b].v, f = v.filter(q => q >= 8);
    return item(d, x, `You meet people, not coaches. ${sum(f)} of ${sum(v)} people on ${pl(x.b)} sit in a full coach, though only ${num(f.length)} of ${num(v.length)} coaches ${f.length === 1 ? 'is' : 'are'} full.`);
  }, { held: true });
})();
