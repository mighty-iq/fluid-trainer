/* Ideas for How sure? An idea says what kind of clues there are and which wrong doors stand open; `deal` picks four of all the hands there can be:
   one is the most likely by a clear lead, and what a hurried player goes by (the most of it, the highest share, the one that looks right …) points to another one as often as not. */
(function () {
  'use strict';
  const TR = globalThis.TR, P = TR.places.evidence, E = P.E, { num, cap, S, PLACE } = E, sum = TR.sum, seq = n => Array.from({ length: n }, (_, i) => i);
  const times = q => ({ 2: 'twice', 3: 'three times', 4: 'four times', 5: 'five times', 6: 'six times' })[q], part = q => ({ 2: 'half', 3: 'a third', 4: 'a quarter', 5: 'a fifth', 6: 'a sixth' })[q];
  /** Halves, quarters and thirds can be said, nothing finer. */
  const PART = [[0.25, '¼'], [1 / 3, '⅓'], [0.5, '½'], [2 / 3, '⅔'], [0.75, '¾']], rest = v => PART.find(q => Math.abs(v - Math.floor(v) - q[0]) < 1e-9), told = v => v % 1 === 0 || !!rest(v), amount = v => v % 1 === 0 ? num(v) : (Math.floor(v) || '') + rest(v)[1];

  /* ---------- what a hurried player goes by. Each gives a number, the highest wins ---------- */
  const typical = d => d.src[0].indexOf(Math.max(...d.src[0])), side = (d, t) => Math.sign(d.src[0][t] - d.src[1][t]), of = (x, f) => x.n.reduce((s, c, t) => s + c * f(t), 0);
  const LOOK = {
    most: (d, x) => sum(x.n), least: (d, x) => -sum(x.n), typical: (d, x) => x.n[typical(d)], share: (d, x) => x.n[typical(d)] / sum(x.n), good: (d, x) => of(x, t => side(d, t) > 0 ? 1 : 0), purest: (d, x) => of(x, t => side(d, t) > 0 ? 1 : 0) / sum(x.n), clean: (d, x) => -of(x, t => side(d, t) < 0 ? 1 : 0),
    strongest: (d, x) => { let b = 0, q = -1; d.src[0].forEach((m, t) => { const v = m / Math.max(0.01, d.src[1][t]); if (v > q) { q = v; b = t; } }); return x.n[b]; }, more: (d, x) => of(x, t => side(d, t)), alike: (d, x) => -x.n.reduce((s, c, t) => s + Math.abs(c / sum(x.n) - d.src[0][t] / 10), 0), kinds: (d, x) => x.n.filter(Boolean).length,
    /* with unequal starts */ clues: (d, x) => { const w = E.weights(Object.assign({}, d, { starts: null }), x); return w[0] / w[1]; }, begin: (d, x) => d.starts[x.at][0],
    /* as if everything were put back */ back: (d, x) => { const w = E.weights(Object.assign({}, d, { c: 'mix' }), x); return w[0] / w[1]; },
    /* looking for something */ before: (d, x) => x.n, fresh: (d, x) => x.l ? -1 : x.n, looked: (d, x) => x.l, calmest: (d, x) => x.n - 100 * x.l,
    /* taxis */ again: (d, x) => x.t.length - new Set(x.t).size, half: (d, x) => 1 - new Set(x.t).size / x.t.length, few: (d, x) => -new Set(x.t).size, rides: (d, x) => x.t.length, short: (d, x) => -x.t.length, one: (d, x) => Math.max(...x.t.map(v => x.t.filter(u => u === v).length)),
    /* rumours */ voices: (d, x) => sum(x.s.map(s => s[0] ? s[1] : -s[1])), yes: (d, x) => sum(x.s.map(s => s[0] ? s[1] : 0)), part: (d, x) => sum(x.s.map(s => s[0] ? s[1] : 0)) / sum(x.s.map(s => s[1])), strings: (d, x) => x.s.filter(s => s[0]).length, tall: (d, x) => Math.max(...x.s.map(s => s[0] ? s[1] : 0)), eyes: (d, x) => sum(x.s.map(s => s[0] ? 1 : -1)),
    /* the seller */ apples: (d, x) => x.pick[0] + x.n[0], nice: (d, x) => (x.pick[0] + x.n[0]) / (sum(x.pick) + sum(x.n)), shown: (d, x) => x.pick[0], ownshare: (d, x) => sum(x.n) ? x.n[0] / sum(x.n) : 0.5,
    /* beads */ colour: (d, x) => Math.max(sum(x.t), x.t.length - sum(x.t)) / x.t.length, black: (d, x) => sum(x.t), long: (d, x) => x.t.length, run: (d, x) => { let b = 1, c = 1; for (let i = 1; i < x.t.length; i++) { c = x.t[i] === x.t[i - 1] ? c + 1 : 1; b = Math.max(b, c); } return b; }, mixed: (d, x) => -LOOK.run(d, x), calm: (d, x) => -x.t.filter((v, i) => i && v !== x.t[i - 1]).length, lively: (d, x) => -LOOK.calm(d, x),
    /* bridges */ fewest: (d, x) => -x.v.length, weakest: (d, x) => Math.min(...x.v), mean: (d, x) => sum(x.v) / x.v.length, open: (d, x) => sum(x.v), shut: (d, x) => sum(x.v) - 10 * x.v.length,      // shut: the fewest missing days in all
   
    /* trains */ fulls: (d, x) => x.v.filter(v => v >= d.full).length, rate: (d, x) => x.v.filter(v => v >= d.full).length / x.v.length, crowd: (d, x) => sum(x.v), small: (d, x) => -x.v.length
  };
  /** The one of the four that somebody takes who goes by this look, or -1 if two are equal on top. */
  const door = (d, look) => { const v = d.four.map(x => LOOK[look](d, x)), m = Math.max(...v), i = v.indexOf(m); return v.lastIndexOf(m) === i ? i : -1; };

  /* ---------- four hands ---------- */
  /** How many things there are on a card, whatever the clue is. */
  const things = x => x.n && x.n.length ? sum(x.n) + (x.pick ? sum(x.pick) : 0) : x.t ? x.t.length : x.s ? sum(x.s.map(q => q[1])) : sum(x.v);
  /** By its number of things the right card is the first of the four, the second, the third or the last, each as often as the others: so its size says nothing. */
  const SIZE = ['most', 'least', 'rides', 'short', 'crowd'], sized = (r, q) => [1, 2, 3].find(i => coin(r, 'size', q ? q[i - 1] : i / 4)) || 4;
  const gapAt = l => l < 5 ? 0.12 : l < 9 ? 0.1 : 0.09;
  /** What is left to chance about a puzzle is drawn once and kept until one is found: else those that are easy to find would come more often, and with them the ones a hurried player gets right. */
  let luck = {}, ease = 1, lead = 1; const coin = (r, name, p) => (name in luck ? luck[name] : luck[name] = r()) < p;      // ease: after some tries in vain one look after the other is let go
  /** o: { looks: what may mislead, off: how often each of them has to, hard: those that have to nearly always, must: { look: how often }, not let go before the very end, trap: [looks] the wrong door of the idea, lo, hi: how sure the best one is, best(x), ok(four) }
      Every x in the list has x.p. Gives d.four in a mixed order and the trap, or null. */
  function deal(r, l, d, list, o) {
    const gap = o.gap || gapAt(l), lo = o.lo === undefined ? 0.6 : o.lo, hi = o.hi || 1.1, val = (x, n) => { const f = x.f || (x.f = {}); return f[n] === undefined ? f[n] = LOOK[n](d, x) : f[n]; }, bests = list.filter(x => x.p >= lo && x.p <= hi && (!o.best || o.best(x))); if (!bests.length) return null;
    const usual = o.off === undefined ? l < 4 ? 0.45 : 0.74 : o.off, off = o.looks.filter(n => !SIZE.includes(n) && coin(r, n, o.must && o.must[n] && ease > 0.2 ? o.must[n] : (o.hard && o.hard.includes(n) ? 0.9 : usual) * ease));
    const pool = bests.slice(), size = ease > 0.4 ? sized(r, o.size) : 0, bigger = (four, tb) => four.filter(x => big(x) > tb).length, smaller = (four, tb) => four.filter(x => big(x) < tb).length, tight = ease > 0.3, near = o.near === undefined ? 0.2 : o.near, big = x => x.z === undefined ? x.z = things(x) : x.z;
    for (let k = 0; k < 60 && pool.length; k++) {
      const at = r.int(pool.length), b = pool[at], tb = big(b), rest = list.filter(x => x.p <= b.p - gap && !(o.not && o.not(x)) && (size === 1 ? big(x) <= tb : size === 4 ? big(x) >= tb : true)), close = rest.filter(x => x.p > near && (!tight || x.p >= b.p - lead)), over = []; let fine = rest.length > 2 && close.length > 0;
      if (fine && (size === 2 || size === 3)) { over.push(rest.filter(x => big(x) > tb), rest.filter(x => big(x) < tb)); fine = over[0].length > 0 && over[1].length > 0; }
      /* whoever goes by this look must be able to go wrong; the look that failed last is asked first */
      for (let q = 0; q < off.length && fine; q++) { const n = off[q], h = val(b, n); if (!rest.some(x => val(x, n) > h)) { fine = false; if (q) off.unshift(off.splice(q, 1)[0]); } }
      if (!fine) { pool.splice(at, 1); continue; }
      for (const n of off) { const h = val(b, n); over.push(rest.filter(x => val(x, n) > h)); }
      for (let j = 0; j < 24; j++) {
        /* one runs close behind; the other two are taken from those that mislead by a look nobody serves yet */
        const four = [b, r.pick(close)]; for (let q = 0; q < 2; q++) { const open = over.filter(l => !four.some(x => l.includes(x))); four.push(r.pick(open.length ? r.pick(open) : rest)); }
        if (four[1] === four[2] || four[1] === four[3] || four[2] === four[3] || new Set(four.map(x => x.id)).size < 4 || over.some(l => !l.includes(four[1]) && !l.includes(four[2]) && !l.includes(four[3])) || size === 2 && bigger(four, tb) > 1 || size === 3 && smaller(four, tb) > 1 || (o.ok && !o.ok(four, d))) continue;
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
  const say = (id, lv, saying, draw, o) => P.ideas.push(Object.assign({ id, lv, say: saying, draw(r, l) { luck = {}; lead = 0.42 - 0.24 * (l - lv[0]) / (lv[1] - lv[0]); for (let k = 0; k < 24; k++) { ease = 1 - k / 24; const x = draw(r, l); if (x) return x; } return null; } }, o));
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
    /* one kind of dry people says a lot, the other little. In more than a third of the puzzles two who say a lot beat three who say little; and not always half of the four are out because of somebody wet */
    const kids = coin(r, 'kids', 0.5), few = coin(r, 'few', 0.4), wets = coin(r, 'wets', 0.5) ? 1 : 2, m = r.pick(few ? [[6, 4, 4, 1], [5, 5, 4, 1]] : [[6, 4, 3, 1], [6, 4, 3, 1], [6, 4, 4, 1], [5, 5, 4, 1]]), two = (a, b, c) => kids ? [a, b, c] : [b, a, c];
    const d = { c: 'mix', skin: 'station', who: ['sun', 'rain'], types: ['dry', 'kid', r.pick(['wet', 'soaked'])], src: [two(m[0], m[1], 0), two(m[2], m[3], 10 - m[2] - m[3])] }, dry = h => !h.n[2], fuller = (h, g) => sum(h.n) > sum(g.n);
    const x = deal(r, l, d, hands(d, 1, 4 + Math.floor(l / 2), 4).filter(h => h.n[2] < 2), { looks: ['typical', 'kinds', 'share', 'alike', 'strongest'], off: l < 4 ? 0.4 : 0.65, size: few ? [0, 0.6, 0.75] : [0.34, 0.56, 0.7], trap: few ? ['most', 'typical'] : ['typical', 'most', 'alike'], ok: f => f.filter(h => !dry(h)).length <= wets && f.some(h => !dry(h)) && (!few || f.some((h, i) => i && dry(h) && fuller(h, f[0]))) }); if (!x) return null;
    const lone = d.four.some((h, i) => i !== x.b && dry(h) && fuller(h, d.four[x.b])), [weak, strong, one] = kids ? ['grown-ups', 'children', 'child'] : ['children', 'grown-ups', 'grown-up'], q = m[0] / m[2];
    return item(d, x, `In the rain dry ${weak} are ${q === 2 ? 'half' : q === 1.5 ? 'two thirds' : 'nearly'} as common, dry ${strong} only ${part(m[1] / m[3])}. So ${lone ? `a dry ${one} says more` : 'everybody who is dry says something'}.`, { d: lone ? 0.65 : 0.5 });
  });

  const FITS = [[[5, 3, 2], [8, 1, 1]], [[5, 4, 1], [7, 1, 2]], [[4, 4, 2], [7, 1, 2]]];
  say('fits', [4, 8], 'Don’t ask whether it fits; ask whom it fits better.', (r, l) => {
    const d = story(r, r.pick(FITS)), a = d.at0.indexOf(0), all = hands(d, 1, 7, 5);
    const x = deal(r, l, d, all, { looks: ['typical', 'share', 'good', 'purest', 'clean', 'strongest', 'alike', 'more'], off: 0.6, hard: ['good', 'strongest'], must: { more: 0.55 }, trap: ['alike', 'typical', 'more', 'share'], best: h => h.n[a] > 0, ok: (f, q) => { const v = f.map(h => LOOK.typical(q, h)); return Math.max(...v) > v[0]; } }); if (!x || !steady(d)) return null;
    return item(d, x, `${cap(T(d, a))} are common with both, but more so ${by(d, 1)}: ${num(d.src[1][a])} in ten against ${num(d.src[0][a])}. So they speak for ${short(d, 1)}.`, null, d.at0.map(t => t ? '' : 'key'));
  });

  say('weight', [5, 9], 'One strong clue can outweigh several weak ones, and the other way round.', (r, l) => {
    const d = story(r, r.pick([[[4, 4, 2], [8, 1, 1]], [[3, 4, 3], [6, 1, 3]], [[6, 1, 3], [3, 4, 3]], [[8, 1, 1], [4, 4, 2]], [[2, 6, 2], [6, 3, 1]], [[6, 3, 1], [2, 6, 2]]]));
    const x = deal(r, l, d, hands(d, 2, 5 + Math.floor(l / 3), 5), { looks: ['most', 'least', 'typical', 'share', 'good', 'purest', 'clean', 'strongest', 'more', 'alike'], off: 0.7, trap: ['more', 'good', 'clean', 'purest'] }); if (!x || !steady(d)) return null;
    const q = d.src[0].map((m, t) => m / d.src[1][t]), up = q.indexOf(Math.max(...q)), down = q.indexOf(Math.min(...q));
    return item(d, x, `${cap(T(d, up))} are ${times(Math.round(q[up]))} as common ${by(d, 0)}, ${T(d, down)} only ${part(Math.round(1 / q[down]))}. Weigh them, don’t count them.`, null, d.types.map((_, t) => t === up || t === down ? '' : q[t] === 1 ? 'off' : 'dim'));
  });

  say('look', [4, 8], 'A place that was searched in vain is worth less than before, even if it was the best.', (r, l) => {
    const miss = l > 6 && coin(r, 'miss', 0.4) ? 3 : 2, what = r.pick(['key', 'cat', 'phone']), ids = r.sample(what === 'cat' ? ['sofa', 'bed', 'yard', 'hall', 'desk', 'car'] : ['coat', 'sofa', 'car', 'bag', 'desk', 'bed', 'hall'], 4), d = { c: 'look', skin: 'look', what, miss };
    /* By how often it was there the right place is the first in a third of the puzzles, the second in a third, else the third or the last. In most of them somebody has looked there in vain, and another place that saw fewer looks is worth less all the same. */
    const want = coin(r, 'want', 0.35) ? 0 : coin(r, 'want', 0.7) ? 1 : coin(r, 'want', 0.92) ? 2 : 3, calm = want < (l > 5 ? 3 : 2) && coin(r, 'calm', 0.7), worth = x => x.n / Math.pow(miss, x.l), least = l > 5 ? 3 : 1, one = (lo, hi, looks) => ({ n: r.range(lo, hi), l: r.pick(looks) });
    for (let k = 0; k < 500; k++) {
      const top = one(want ? 2 : 4, want ? 7 : 8, [0, 0, 1, 1, 2, least]), v0 = worth(top); if (calm || !want ? !top.l : top.l) continue;
      const rest = [0, 1, 2].map(i => { for (let q = 0; q < 12; q++) { const x = i < want ? one(top.n + 1, 8, [1, 2, 2, least]) : one(1, top.n - 1, [0, 0, 1, 1, 2, least]); if (worth(x) < v0) return x; } return null; }); if (rest.includes(null)) continue;
      d.four = r.shuffle([top].concat(rest)).map((x, i) => Object.assign({ id: ids[i] }, x)); const all = sum(d.four.map(x => x.n)); if (all < 9 || all > 21 || !d.four.some(x => !x.l) || new Set(d.four.map(x => x.n + '.' + x.l)).size < 4) continue;
      const p = E.chance(d), b = E.best(d), next = Math.max(...p.filter((_, i) => i !== b)), start = door(d, 'before'), out = q => { const i = door(d, q); return i >= 0 && i !== b; }, v = i => worth(d.four[i]); if (p[b] - next < gapAt(l) || k < 400 && p[b] - next > lead || start < 0) continue;
      if (calm && !out('calmest') || k < 400 && coin(r, 'looked', 0.75) && door(d, 'looked') === b || !told(v(b)) || v(start) >= 1 && !told(v(start))) continue;
      const wrong = ['before', 'fresh', 'calmest'].find(out), trap = wrong ? door(d, wrong) : null;
      const the = i => PLACE[d.four[i].id], less = v(start) < 1 && !told(v(start)), found = d.four[b].l;
      return item(d, { b, trap }, `Each look leaves only ${miss === 2 ? 'half' : 'a third'} of a place. ${start !== b ? `${cap(the(start))} began with ${num(d.four[start].n)} and ${less ? 'has less than one left' : 'is down to ' + amount(v(start))}, ${the(b)} ${!found ? 'still has' : less ? 'has' : 'only to'} ${amount(v(b))}.` : `${cap(the(b))} began with ${num(d.four[b].n)} and still has ${amount(v(b))}, more than any other.`}`);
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
    /* now and then he doesn't look either: then there are bad ones among his, too. That such a crate stands there says nothing about which one is right */
    const list = kept.get(key).slice(), shut = l > 8, mine = shut && coin(r, 'shut', 0.3); if (shut) for (let k = 0; k < 60; k++) { const q = [r.range(0, 3), r.range(0, 2)], n = [r.range(0, 4), r.range(0, 3)]; if (sum(q) && sum(n) && sum(n) < 6) list.push(put({ pick: q, luck: q, blind: true, n, id: 'b' + q + '/' + n })); }
    const x = deal(r, l, d, list, { looks: ['apples', 'nice', 'shown', 'ownshare', 'good', 'clean', 'alike'], off: l < 9 ? 0.55 : 0.7, hard: ['good'], trap: ['apples', 'nice', 'shown'], best: h => !shut || !!h.blind === mine, ok: f => f.filter(h => !h.blind).length > 1 && (!shut || f.some(h => h.blind)) }); if (!x || !stock(d, 40)) return null;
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

  /* ---------- held back for the measurement: four kinds of clue that no idea above uses. Three stages, levels 3 and 4, 5 to 7, 8 and 9: from one to the next there is more on every card, and the best one leads by less ---------- */
  const at = (l, ...x) => x[l < 5 ? 0 : l < 8 ? 1 : 2];
  /** The best one leads by so much at least and at most. */
  const AHEAD = [[0.13, 0.32], [0.105, 0.22], [0.09, 0.16]], margin = l => at(l, ...AHEAD), next = d => { const p = E.chance(d).slice().sort((a, b) => b - a); return p[0] - p[1]; };
  const held = (r, l, d, list, o) => { const [gap, most] = margin(l); return deal(r, l, d, list, Object.assign({ gap }, o, { ok: (f, q) => f[0].p - Math.max(...f.slice(1).map(x => x.p)) <= most && (!o.ok || o.ok(f, q)) })); };
  /** How hard among those of its stage: 0.5 is the middle of the lead and of how much there is to look at. */
  const middle = (d, l, many, usual) => ({ d: TR.clamp(0.5 + 1.2 * ((margin(l)[0] + margin(l)[1]) / 2 - next(d)) + 0.3 * (many / usual - 1), 0.2, 0.8) });

  say('beads', [3, 9], 'The clue is the step from one bead to the next.', (r, l) => {
    /* even numbers only: the ten pairs of the legend begin dark and light in turn, so that after either kind the same one follows equally often */
    const keep = coin(r, 'keep', 0.55), s = r.pick(at(l, [[8, 2]], [[8, 2], [6, 4], [6, 2]], [[6, 4], [8, 4], [6, 2]])), d = { c: 'next', skin: 'string', who: keep ? ['Ida', 'Oto'] : ['Oto', 'Ida'], src: keep ? s : [s[1], s[0]] }, list = [];
    for (let k = 0; k < 200; k++) { const n = at(l, r.range(3, 5), r.range(5, 7), r.range(7, 9)), q = r.pick([2, 5, 8]) / 10, t = [r.int(2)]; while (t.length < n) t.push(r.chance(q) ? t[t.length - 1] : 1 - t[t.length - 1]); const x = { t, id: t.join('') }, w = E.weights(d, x); x.p = w[0] / sum(w); list.push(x); }
    const x = held(r, l, d, list, { looks: ['colour', 'black', 'long', keep ? 'run' : 'mixed', keep ? 'calm' : 'lively'], off: 0.6, trap: keep ? ['colour', 'run', 'long', 'black'] : ['mixed', 'long', 'lively'] }); if (!x || [1, 0].some(v => { const p = d.four.map(q => q.t.filter(u => u === v).length / q.t.length), m = Math.max(...p); return p[x.b] === m && p.filter(u => u === m).length === 1; }) && !coin(r, 'share', 0.25)) return null;      // mostly not the one with the most dark ones, or light ones
    const t = d.four[x.b].t, turns = t.filter((v, i) => i && v !== t[i - 1]).length, same = t.length - 1 - turns;
    return item(d, x, `What counts is each step to the next bead. ${cap(pl(x.b))} has ${num(same)} ${same === 1 ? 'step' : 'steps'} to the same kind and ${num(turns)} to the other.`, middle(d, l, sum(d.four.map(q => q.t.length - 1)), at(l, 12, 20, 28)));
  }, { held: true });

  say('eaten', [3, 9], 'What is used up can’t come again.', (r, l) => {
    /* of a thing that is rare in a box a few are enough: more of it than the other box ever held, and it is settled; more than the own box ever held, and it is out. Whoever counts, or thinks that things are put back, is led elsewhere in most puzzles. */
    const plenty = coin(r, 'plenty', 0.5), size = [0.34, 0.58, 0.7], order = r.shuffle([0, 1, 2]), drawn = r.pick(l > 7 ? [[[4, 3, 3], [6, 2, 2]], [[5, 3, 2], [3, 2, 5]], [[4, 4, 2], [2, 3, 5]], [[5, 4, 1], [4, 2, 4]]] : [[[5, 4, 1], [4, 2, 4]], [[6, 3, 1], [4, 1, 5]], [[4, 4, 2], [6, 1, 3]], [[5, 3, 2], [7, 1, 2]], [[6, 2, 2], [3, 1, 6]], [[3, 5, 2], [5, 2, 3]], [[4, 5, 1], [5, 2, 3]], [[5, 2, 3], [2, 1, 7]]]);
    /* on the middle heights most of these pairs of boxes give no good four cards: three in ten puzzles take one of the two that the last heights have, too (from the coin above, so the others stay as they were) */
    const base = l > 4 && l < 8 && luck.plenty * 709 % 1 < 0.3 ? luck.plenty * 9311 % 1 < 0.5 ? [[4, 3, 3], [6, 2, 2]] : [[4, 4, 2], [2, 3, 5]] : drawn;
    const d = { c: 'gone', skin: 'box', who: r.sample(['Ada', 'Bo', 'Cem'], 2), types: r.shuffle(['nut', 'grape', 'egg']), src: base.map(m => order.map(t => m[t])) }, [A, B] = d.src, over = (h, m) => h.n.findIndex((c, t) => c > m[t]), sure = h => over(h, B) >= 0, never = h => over(h, A) >= 0, full = f => sum(f.map(h => sum(h.n))) >= at(l, 0, 17, 25);      // more on the cards than on any of the stage before
    const all = hands(d, ...at(l, [2, 4], [4, 6], [5, 7]), 5).filter(h => !sure(h) || !never(h)), x = held(r, l, d, all, plenty ? { looks: ['good', 'more', 'purest', 'clean', 'typical', 'strongest', 'alike', 'back', 'share'], off: l > 7 ? 0.35 : 0.6, must: { share: 0.85, back: 0.95 }, hard: ['good', 'more'], best: sure, size, trap: ['back', 'more', 'good', 'typical', 'purest', 'clean', 'alike', 'most'], ok: full }
      : { looks: ['good', 'more', 'purest', 'clean', 'typical', 'strongest', 'alike', 'back', 'share'], off: l > 7 ? 0.3 : 0.55, must: { share: 0.85, back: 0.95 }, hard: ['good', 'back'], best: h => !sure(h), size, trap: ['back', 'good', 'more', 'typical', 'purest', 'clean', 'alike', 'most'], ok: f => full(f) && f.some((h, i) => i && never(h) && LOOK.good(d, h) >= LOOK.good(d, f[0])) }); if (!x || door(d, 'back') === x.b || door(d, 'share') === x.b && !coin(r, 'share', 0.25)) return null;      // weighing them as if everything were put back is practised in nearly every other idea: here it always leads elsewhere
    const b = d.four[x.b], good = h => LOOK.good(d, h), most = Math.max(...d.four.filter(never).map(good)), out = plenty ? -1 : d.four.findIndex(h => never(h) && good(h) === most), t0 = plenty ? over(b, B) : over(d.four[out], A); d.extra = plenty ? [t0, B[t0]] : [t0, A[t0]];
    const cant = i => { const t = over(d.four[i], A), n = d.four[i].n[t]; return `${cap(W(d, 0))}’s box had only ${num(A[t])} ${T(d, t, A[t])}. ${cap(num(n))} are gone from ${pl(i)}, so it can’t be that one.`; };
    d.whys = d.four.map((h, i) => i === x.b ? null : never(h) ? cant(i) : plenty ? `There ${B[t0] === 1 ? 'was' : 'were'} only ${num(B[t0])} ${T(d, t0, B[t0])} in ${W(d, 1)}’s box. ${cap(num(b.n[t0]))} ${T(d, t0, b.n[t0])} are gone from ${pl(x.b)}, ${h.n[t0] ? 'only ' + num(h.n[t0]) : 'none'} from ${pl(i)}.` : `${cap(pl(i))} can be ${W(d, 0)}’s. But what is gone from ${pl(x.b)} fits that box better.`);
    return item(d, x, plenty ? `There ${B[t0] === 1 ? 'was' : 'were'} only ${num(B[t0])} ${T(d, t0, B[t0])} in ${W(d, 1)}’s box, and ${num(b.n[t0])} are gone from ${pl(x.b)}.` : cant(out), middle(d, l, sum(d.four.map(q => sum(q.n))), at(l, 12, 20, 28)));
  }, { held: true });

  say('coach', [3, 9], 'You meet people, not coaches, and most people sit where it is full.', (r, l) => {
    const d = { c: 'crowd', skin: 'train', full: 6, top: 6 }, list = [];
    for (let k = 0; k < 200; k++) { const n = at(l, r.range(2, 3), r.range(3, 4), r.range(5, 6)), f = r.range(at(l, 0, 0, 1), Math.min(at(l, 2, 3, 4), n)), v = r.shuffle(seq(n).map(i => i < f ? 6 : r.range(1, 4))), x = { v, id: v.slice().sort().join() }; x.p = sum(v.filter(q => q >= 6)) / sum(v); list.push(x); }
    const x = held(r, l, d, list, { looks: ['fulls', 'rate', 'crowd', 'small'], off: 0.72, lo: 0.5, hi: 0.95, trap: ['fulls', 'rate', 'crowd'] }); if (!x) return null; const v = d.four[x.b].v, f = v.filter(q => q >= 6);
    return item(d, x, `You meet people, not coaches. ${sum(f)} of ${sum(v)} people on ${pl(x.b)} sit in a full coach, though only ${num(f.length)} of ${num(v.length)} coaches ${f.length === 1 ? 'is' : 'are'} full.`, middle(d, l, sum(d.four.map(q => q.v.length)), at(l, 10, 14, 22)));
  }, { held: true });

  say('bridges', [3, 9], 'If all of them have to be open, every single one counts.', (r, l) => {
    const d = { c: 'road', skin: 'road' }, [lo, hi, low] = at(l, [1, 3, 4], [2, 4, 5], [3, 5, 5]), list = [], go = (v, n) => { if (v.length === n) { const x = { v: r.shuffle(v), id: v.join() }; x.p = v.reduce((p, q) => p * q / 10, 1); list.push(x); return; } for (let q = v.length ? v[v.length - 1] : low; q < 10; q++) go(v.concat(q), n); }; for (let n = lo; n <= hi; n++) go([], n);
    /* few bridges, no bad one, good ones on the whole: no four roads can mislead in all three, so each time another one of them is let go. Whoever adds up all the days on which a bridge is shut has seen the point. */
    const three = ['fewest', 'weakest', 'mean'], free = coin(r, 'free', 1 / 3) ? 0 : coin(r, 'free', 2 / 3) ? 1 : 2, must = { open: 0.6 }; three.forEach((n, i) => { must[n] = i === free ? 0.05 : 0.95; });
    /* Whoever only counts the missing days of a road is right nearly always, because that comes close to it. Not where they all lie on one bridge: two days in ten there are worse than ten missing days on five good bridges. Such roads are drawn in three of ten puzzles (from the coin above, so the others stay as they were);
       the best one gets you through on 27 to 45 of 100 days only, or there would be none. */
    if (luck.free * 967 % 1 < 0.3) {
      const all = [], put = (v, n) => { if (v.length === n) { const x = { v: r.shuffle(v), id: v.join() }; x.p = v.reduce((p, q) => p * q / 10, 1); all.push(x); return; } for (let q = v.length ? v[v.length - 1] : 2; q < 10; q++) put(v.concat(q), n); }; for (let n = lo; n <= hi; n++) put([], n);
      const x = held(r, l, d, all, { looks: ['shut', 'open', 'fewest'], off: 0.6, must: { shut: 1 }, near: 0.08, lo: at(l, 0.3, 0.27, 0.27), hi: at(l, 0.5, 0.45, 0.45), trap: ['shut'], ok: f => ((n, [a, b]) => n >= a && n <= b)(sum(f.map(q => q.v.length)), at(l, [6, 9], [11, 13], [15, 19])) }); if (!x || x.trap === null || door(d, 'shut') !== x.trap) return null;
      const p = E.counts(d); return item(d, x, `Every bridge has to be open, so each one counts. ${cap(pl(x.b))} gets you through on ${p[x.b]} of 100 days, ${pl(x.trap)} on ${p[x.trap]}.`, middle(d, l, sum(d.four.map(q => q.v.length)), at(l, 8, 12, 16)));
    }
    const x = held(r, l, d, list, { looks: three.concat('open'), off: 0.65, must, near: 0.1, lo: at(l, 0.45, 0.4, 0.35), hi: at(l, 0.9, 0.8, 0.75), trap: ['mean', 'weakest', 'open', 'fewest'], ok: f => ((n, [a, b]) => n >= a && n <= b)(sum(f.map(q => q.v.length)), at(l, [6, 9], [11, 13], [15, 19])) && three.filter(n => f.every(q => LOOK[n](d, q) <= LOOK[n](d, f[0]))).length < (ease > 0.4 ? 2 : 3) }); if (!x || x.trap === null) return null;
    const p = E.counts(d); return item(d, x, `Every bridge has to be open, so each one counts. ${cap(pl(x.b))} gets you through on ${p[x.b]} of 100 days, ${pl(x.trap)} on ${p[x.trap]}.`, middle(d, l, sum(d.four.map(q => q.v.length)), at(l, 8, 12, 16)));
  }, { held: true });
})();
