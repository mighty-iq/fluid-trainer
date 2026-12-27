/* Hide a machine, the engine (docs/dev/CONTRACTS-M4.md §1). A player lays one to three step cards into a box; here it is decided whether a friend can find out what it does, which number is asked, and how all of it travels in a short code.
   The friend's puzzle is made and checked by Probe the box itself (P.fromRule in data/ideas/probe.js). Worked out here is only what that doesn't tell: which question is the best one, and how few tests really settle it. No DOM; the screens are in js/ui/hide.js.
   A step is [sign, number] as in js/worlds/machines.js; the cards of a box are a list of steps: [['+', 2], ['*', 3]].

     TR.hide.tray()                        the cards a maker can lay, one entry a kind: [{ op, sign, words, cards: [{ step, k, sign, words }] }]
     TR.hide.runs(steps, xs)               at once, without the finder: [{ x, y, looks }] for these numbers, or for five that are worth seeing. y: null if x can't go in · looks: what x → y looks like at first sight ("doubles") and isn't; null if the run would mislead nobody
     TR.hide.check(steps, shown, xs)       everything about the box. shown: the number whose run the friend sees from the start, or null
                                           { ok, what, why, looks, from, asked, shown, needs, gets, tricky, take, runs, part }
                                           what: null, or why it can't be hidden: 'empty' 'card' 'nothing' 'always' 'big' 'easy' (only where it runs empty) 'thin' (too little to see) 'unfair' 'hard' (three cards nobody could find out) 'run' (this run can't be the one that is shown) · why, looks, from: whole sentences for the maker; looks and from may be null
                                           asked: the number the friend has to answer for · needs, gets: tests; needs is also what the friend hears (“Two tests would have done.”) · tricky, 0 to 1: how often the simplest guess after any two runs is wrong · take: the card that has to go so that it works (counted from 0, the last one that will do), or null · part: the friend's puzzle · runs: as runs() gives them, and show: true if this run can be the one the friend sees first
     TR.hide.later(steps, shown, xs, then) the same in small bites between the taps; then(answer) once. A new call ends the one before; the function that comes back ends this one
     TR.hide.warm(then)                    makes the finder's list ready, in bites as well: to be called when the screen stands
     TR.hide.code(steps, asked, shown, name) → "m2.k3v7wdc.9~Doubler": nobody can read the cards in it · key(steps, asked, shown) → "m1.a2x3.12.-", the machine in plain letters: the seed of its puzzle, and the first part of the codes that were sent before version 2; those still open · read(code) → { steps, asked, shown, name } or { why } · find(text) → the first code in any text, or null · item(code) → { item, title, name, code, steps, asked, shown } or { why }
     TR.hide.fetch(code, then) the same in small bites · ready() is the finder's list there · face(code) what the closed box looks like, without the list
     TR.hide.share(code, name) · end(h, r) · back(h, r)      texts: for the friend, the friend's last screen (html), the way back. h: what item(code) gave, r: the result of the puzzle
     TR.hide.keep(S, entry) · kept(S) · drop(S, code)        the machines a maker hid, the newest first: { code, name, … }
     TR.plainName(text, most)              a name as it may travel: letters, digits and single spaces, or '' */
(function () {
  'use strict';
  const TR = globalThis.TR, W = TR.worlds.machines, H = TR.hide = TR.hide || {}, VERSION = 2, LAST = 12, HIGH = 99, MARGIN = 0.25, TELLING = 3;      // the pad ends at 12, two digits come out at most, and a machine up to a quarter heavier is still as simple: as in data/ideas/probe.js
  const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i), XS = range(0, LAST), FEEDS = XS.map(x => [x]), text = x => x === null || x === undefined ? '' : String(x), set = () => TR.params.hide;

  /* ---------- the cards ---------- */
  /* the step, its letter in the code, its sign, what the kind is called, lowest and highest number. Every card is a one-step machine of W.lib('num') (tests/hide.test.mjs) */
  const KINDS = [['+', 'a', '+', 'adds', 1, 12], ['-', 't', '−', 'takes away', 1, 10], ['*', 'x', '×', 'times', 2, 5], ['/', 'd', '÷', 'halves', 2, 4], ['cap', 'c', 'max', 'never more than', 2, 16], ['least', 'f', 'min', 'never less than', 2, 12], ['to', 'u', 'to', 'what is missing to', 5, 24], ['left', 'r', 'rest', 'what is left after packs of', 2, 7], ['only', 'p', 'packs', 'only full packs of', 2, 6]];
  const kind = op => KINDS.find(k => k[0] === op), sign = ([op, k]) => { const s = kind(op)[2]; return s.length > 1 ? s + ' ' + k : s + k; }, tell = s => W.tell({ s: [s] });
  const card = s => { const k = Array.isArray(s) && kind(s[0]); return !!k && Number.isInteger(s[1]) && s[1] >= k[4] && s[1] <= k[5]; };
  H.tray = () => KINDS.map(([op, , s, words, a, b]) => ({ op, sign: s, words, cards: range(a, b).map(k => ({ step: [op, k], k, sign: sign([op, k]), words: tell([op, k]) })) }));

  /* ---------- what goes in and what comes out ---------- */
  const outs = steps => W.play({ s: steps }, FEEDS), boxes = new Map();
  /** all: what comes out for 0 to 12 · lo, pad: the numbers that can go in · ask: those a friend can be asked for, or shown (nothing on the way falls below nothing) */
  function look(steps) {
    const key = JSON.stringify(steps); let b = boxes.get(key); if (b) return b; const rule = { s: steps }, lo = W.lowest(rule), pad = range(lo, LAST);
    b = { all: outs(steps), lo, pad, ask: pad.filter(x => !W.below(rule, [[x]])) }; if (boxes.size > 60) boxes.clear(); boxes.set(key, b); return b;
  }
  /** The first thing somebody thinks who sees one run. */
  function thought(x, y) {
    if (x === y) return ['id']; if (x > 1 && y > 0) { if (y === 2 * x) return ['*', 2]; if (y === 3 * x) return ['*', 3]; if (x === 2 * y) return ['/', 2]; } return y > x ? ['+', y - x] : ['-', x - y];
  }
  /** The run of x as a decoy: { t: the first thought, o: what it makes of 0 to 12, at: the numbers a friend can be asked for because the thought is wrong there, no: null or why this run can't be one }. */
  function decoy(b, x) {
    if (!b.ask.includes(x) || b.all[x] > HIGH) return { t: null, at: [], no: 'This run can’t be shown.' }; const t = thought(x, b.all[x]), o = outs([t]), wrong = b.ask.filter(a => a !== x && o[a] !== b.all[a]), able = wrong.filter(a => o[a] <= HIGH && !W.below({ s: [t] }, [[a]])), at = able.filter(a => b.all[a] !== b.all[x]);
    return { t, o, at, no: at.length ? null : !wrong.length ? 'This run gives it away.' : able.length ? 'The answer would stand there already.' : 'This run misleads nobody.' };      // wrong nowhere: the thought is the machine itself
  }
  /** Low, middle and high numbers, and among them one whose run would mislead a friend, if there is any. */
  function five(b) {
    const l = b.lo < 2 ? [1, 3, 5, 8, 12] : range(0, 4).map(i => Math.round(b.lo + i * (LAST - b.lo) / 4)), good = x => x > 0 && !decoy(b, x).no; if (l.some(good)) return l;
    const x = b.pad.slice().reverse().find(good); if (x === undefined) return l; const near = l.reduce((p, q) => Math.abs(q - x) < Math.abs(p - x) ? q : p); return l.map(q => q === near ? x : q).sort((p, q) => p - q);
  }
  H.runs = function (steps, xs) {
    const b = look(steps); return (xs || five(b)).map(x => { const q = steps.length && decoy(b, x); return { x, y: b.pad.includes(x) ? b.all[x] : null, looks: q && !q.no ? tell(q.t) : null }; });
  };

  /* ---------- the finder's list ---------- */
  let ones = null; const weight = steps => { if (!ones) ones = new Map(W.lib('num').filter(e => e.r.s && e.r.s.length < 2).map(e => [JSON.stringify(e.r.s[0]), e.w])); return steps.reduce((s, q) => s + ones.get(JSON.stringify(q)) + 0.2, -0.2); };
  /* The list 'hid' also holds every machine of two cards of the tray, so that none of them is refused as unknown and none stands there heavier than its cards. With [steps, weight] behind the name it holds this machine of three cards, too. */
  const LIST = 'hid', CARDS = H.tray().flatMap(k => k.cards.map(c => c.step)); let pairs = null;
  function* pair() {
    if (pairs) return; const best = new Map(), more = new Map(); for (const e of W.lib('num')) { const k = W.run(e, FEEDS).join(); if (!(best.get(k) <= e.w)) best.set(k, e.w); } yield;
    for (const a of CARDS) { for (const b of CARDS) { const k = outs([a, b]).join(), w = weight([a, b]); if (!(best.get(k) <= w)) { best.set(k, w); more.set(k, { r: { s: [a, b] }, w }); } } yield; } pairs = [...more.values()];      // of those that do the same the lightest is enough
  }
  W.add(LIST, (steps, w) => { end(pair()); return W.lib('num').concat(pairs, steps ? { r: { s: steps }, w } : []); });

  /* ---------- three cards ---------- */
  /* Every machine of three cards is one of two and a card more. Those of two that do the same are one entry here, the lightest first; `then`: what each card makes of whatever two cards give. Nothing else is kept, because all 636,056 are gone through in a moment. */
  const TRIO = 3.4; let twos = null;      // the lightest machine of three cards
  function* trio() {
    if (twos) return; const best = new Map(); for (const a of CARDS) { for (const b of CARDS) { const o = outs([a, b]), k = o.join(), w = weight([a, b]), e = best.get(k); if (!e || w < e.w) best.set(k, { s: [a, b], o, w }); } yield; }
    const l = [...best.values()].sort((p, q) => p.w - q.w), top = Math.max(...l.map(e => Math.max(...e.o))), then = []; for (const c of CARDS) { then.push({ c, w: weight([c]) + 0.2, m: Int16Array.from(W.play({ s: [c] }, range(0, top).map(v => [v]))) }); if (then.length % 20 === 0) yield; } twos = { l, then: then.sort((p, q) => p.w - q.w) };
  }
  /** The lightest rule of three cards that gives these numbers for those, or null: [[x, y], …]. */
  function three(runs) {
    end(trio()); let best = null; for (const p of twos.l) { if (best && p.w + 1.2 >= best.w) break; const v = runs.map(q => p.o[q[0]]); for (const c of twos.then) { if (best && p.w + c.w >= best.w) break; if (runs.every((q, i) => c.m[v[i]] === q[1])) best = { r: { s: p.s.concat([c.c]) }, w: p.w + c.w }; } } return best;
  }
  /* What fits a friend's answer in a hidden machine may have three cards as well, so nobody who holds such a rule is told that it breaks a run. The box asks for it through W.explain. */
  const explain = W.explain; W.explain = (d, seq, outs, ask, answer, alive) => explain(d, seq, outs, ask, answer, alive) || ([].concat(d.lib)[0] === LIST ? three(seq.map((q, i) => [q[0], outs[i]]).concat(ask.want.map((i, j) => [ask.seq[i][0], answer[j]]))) : null);

  /* ---------- the finder's list as a table: every machine, what it makes of 0 to 12 ---------- */
  const N = LAST + 1, ALL = (1 << N) - 1, bit = x => 1 << x, bits = l => l.reduce((s, x) => s | bit(x), 0); let table = null, sets = null;
  function* lay() {
    if (table) return; yield* pair(); const l = W.lib(LIST), m = new Int16Array(l.length * N), w = new Float64Array(l.length); yield; for (let i = 0; i < l.length; i++) { m.set(W.run(l[i], FEEDS), i * N); w[i] = l[i].w; if (i % 3000 === 2999) yield; }
    const s = range(0, set().good_most).map(() => []); for (let q = 0; q <= ALL; q++) { let n = 0; for (let p = q; p; p &= p - 1) n++; if (s[n]) s[n].push(q); } sets = s; table = { l, m, w };
  }
  function end(g) { let q; do q = g.next(); while (!q.done); return q.value; }
  /** What is worked out once for a box, and kept for the last few, because the screen asks again after every run that is tapped: { steps, b: look(), light: for each set of numbers in which one differs, the weight of the lightest that does, view: what one sees from outside, or null, lib: the list its puzzle needs, sides, best }. */
  const studied = new Map();
  function* study(steps) {
    const key = JSON.stringify(steps); let k = studied.get(key); if (k) return k; yield* lay(); const b = look(steps), { all, lo } = b, { l, m, w } = table, light = new Float64Array(ALL + 1).fill(99), twins = [];
    for (let i = 0, p = 0; i < l.length; i++, p += N) { let d = 0; for (let x = lo; x < N; x++) if (m[p + x] !== all[x]) d |= 1 << x; if (w[i] < light[d]) light[d] = w[i]; if (!d) twins.push(l[i]); } yield;
    const known = light[0], mine = Math.min(known, weight(steps));
    if (mine > TRIO - MARGIN) { yield* trio(); let n = 0; for (const p of twos.l) { if (p.w + 1.2 >= mine + MARGIN) break; for (const c of twos.then) { const v = p.w + c.w; if (v >= mine + MARGIN) break; let d = 0; for (let x = lo; x < N; x++) if (c.m[p.o[x]] !== all[x]) d |= 1 << x; if (v < light[d]) light[d] = v; } if (++n % 400 === 0) yield; } }      // what is heavier than this can't be in the way
    if (steps.length > 2) { yield* trio(); const { then } = twos; for (const p of then) for (const q of then) if (b.pad.every(x => q.m[p.m[x]] === all[x])) twins.push({ r: { s: [p.c, q.c] }, w: weight([p.c, q.c]) }); }      // the list has only the lightest of those that do the same
    const plain = twins.filter(e => e.r.s && e.r.s.length < steps.length && e.w < weight(steps) - 1e-9 && !b.pad.some(x => W.below(e.r, [[x]]))).sort((p, q) => p.w - q.w)[0], best = Math.min(light[0], weight(steps)); light[0] = best;
    k = { steps, b, light, view: plain ? W.tell(plain.r) : null, lib: best < known - 1e-9 ? [LIST, steps, +best.toFixed(2)] : LIST, sides: new Map(), best: new Map() }; if (studied.size > 2) studied.delete(studied.keys().next().value); studied.set(key, k); return k;      // from outside: fewer cards, and nothing on the way that only comes out because the box stops at nothing
  }
  /** For the question a: right[S], wrong[S] = the lightest machine that differs from ours only within S and gives the same answer, another answer. */
  function sides({ light, sides: kept }, a) {
    if (kept.has(a)) return kept.get(a); const A = bit(a), right = new Float64Array(ALL + 1).fill(99), wrong = new Float64Array(ALL + 1).fill(99);
    for (let d = 0; d <= ALL; d++) if (light[d] < 99) { if (!(d & A)) right[d] = light[d]; else if (light[d] < wrong[d ^ A]) wrong[d ^ A] = light[d]; }
    for (let x = 0; x < N; x++) if (x !== a) for (let s = 0, B = bit(x); s <= ALL; s++) if (s & B) { if (right[s ^ B] < right[s]) right[s] = right[s ^ B]; if (wrong[s ^ B] < wrong[s]) wrong[s] = wrong[s ^ B]; }
    const q = { right, wrong, rest: ALL ^ A }; kept.set(a, q); return q;
  }

  /* ---------- the friend's puzzle ---------- */
  const front = H.key = (steps, asked, shown) => `m1.${steps.map(([op, k]) => kind(op)[1] + k).join('')}.${asked}.${shown === null ? '-' : shown}`;
  /** Cards inside a sentence: "+2, then triples, then never more than 8". Where that gets too long: "at most 8", and where that still does: "rest of 4". */
  const SHORT = { cap: 'at most ', least: 'at least ', to: 'missing to ', left: 'left after packs of ', only: 'packs of ' }, TINY = Object.assign({}, SHORT, { left: 'rest of ', '/': '÷', '*': '×' });
  const inside = steps => [{}, SHORT, TINY].map(brief => steps.map(s => s[0] === '+' || s[0] === '-' ? sign(s) : brief[s[0]] ? brief[s[0]] + s[1] : tell(s).replace(/^gives /, '')).join(', then '));
  const fit = (l, words, letters) => l.find(t => t.split(/\s+/).length <= words && t.length <= letters) || l[l.length - 1];
  function words(steps, asked, shown, door, view, all) {
    const l = inside(steps), I = l.map(t => `Inside: ${t}.`), y = all[asked], out = view ? ` From outside: ${/[:.]/.test(view) ? `“${view}”` : view}.` : '', no = door ? ` ${shown} → ${all[shown]} only looked like “${tell(door)}”.` : '';
    const wins = I.flatMap(t => [`${y} it is. ${t}`, `${y}! ${t}`]).concat(`${y}! ${I[2].replace(/, then /g, ', ')}`).filter(t => t.length < 48 || t.length > 55);      // the box adds “Three tests would have done.” up to 84 letters in all, and with large text only 76 fit
    return { win: fit(wins, 14, 70), why: fit([out + no, out, no, ''].flatMap(t => I.map(i => i + t)), 25, 170), short: fit(l, 99, 48) };
  }
  /** How often this number comes out most often, among those that a friend can feed, and how many runs say anything else. */
  const most = l => Math.max(...l.map(y => l.filter(z => z === y).length)), telling = (b, a) => { const l = b.pad.filter(x => x !== a).map(x => b.all[x]); return l.length - most(l); };
  /** The questions that are fair behind this run (or null for none), the best one first. How many cards count for the answer, how few tests settle it, how often the simplest guess after any two runs is right. */
  function* questions(k, shown) {
    const { steps, b } = k, { all, pad } = b, door = shown === null ? null : decoy(b, shown), first = door ? bit(shown) : 0, least = door ? 1 : 2, less = steps.map((_, i) => outs(steps.filter((_, j) => j !== i))), doors = door ? bits(pad.filter(x => door.o[x] !== all[x])) : 0, l = [];
    for (const a of door ? door.at : b.ask) {
      const { right, wrong, rest } = sides(k, a), free = bits(pad) & ~bit(a) & ~first, able = s => !(s & ~free), after = s => rest & ~(s | first), done = s => wrong[after(s)] > right[after(s)] + MARGIN && (!door || !!(s & doors));      // done: nothing as simple as our machine gives another answer, and the first thought about the shown run is gone (“adds 14” stands on no list)
      const n = sets.findIndex(l => l.some(s => able(s) && done(s))); if (n < 1) continue; const hit = m => { const l = sets[m].filter(able); return l.length ? TR.sum(l.map(s => { const d = right[after(s)] - wrong[after(s)]; return d < -1e-9 ? 1 : d < 1e-9 ? 0.5 : 0; })) / l.length : 1; };
      l.push({ a, n: Math.max(n, least), hit: hit(least), able, done, telling: telling(b, a), count: less.filter(o => o[a] !== all[a]).length }); if (l.length % 4 === 0) yield;
    } return l.sort((p, q) => q.count - p.count || q.n - p.n || Math.round(10 * p.hit) - Math.round(10 * q.hit) || q.a - p.a);
  }
  /** Probe the box makes the puzzle, or null if it finds a fault. The same cards, question and shown run give the same puzzle on every device. For one question in twenty it hangs on the draw whether its search gets there, so it draws up to six times. The tests that would have done are as few as can be: the maker and the friend hear the same number. */
  function* make(k, q, shown) {
    const { steps, b, view, lib } = k, door = shown === null ? null : decoy(b, shown).t, key = front(steps, q.a, shown), say = Object.assign({ lib }, words(steps, q.a, shown, door, view, b.all), door ? { auto: false, easy: true, door: { s: [door] } } : {});
    for (let i = 0; i < 6; i++) {
      const part = TR.places.probe.fromRule({ s: steps }, q.a, shown, i ? key + '+' + i : key, say); yield; if (!part) continue; const d = part.data, good = bits(d.good.map(f => f[0])), will = s => q.able(s) && q.done(s) && holds(part, d.shown.concat(XS.filter(x => s & bit(x)).map(x => [x])));
      for (let n = q.n; n < sets.length; n++) { const s = d.good.length === n && will(good) ? good : sets[n].find(will); if (s === undefined) { yield; continue; } if (s !== good) d.good = XS.filter(x => s & bit(x)).map(x => [x]); d.tests = Math.max(d.tests, n + 2); return part; }
    } return null;
  }
  /** After these runs no rule as simple as the machine gives another answer, whether it stands on the list or not. */
  const holds = (part, runs) => { const d = part.data, [mine, other] = W.rivals(d, runs, W.play(d.rule, runs), d.ask, part.answer); return other >= mine + MARGIN; };
  /** The best question behind this run, with its puzzle: { q, part }, or {}. None that leaves a friend with nearly the same number everywhere: that would be a guess. */
  function* best(k, shown) {
    if (k.best.has(shown)) return k.best.get(shown); let out = {}; for (const q of yield* questions(k, shown)) { if (q.telling < TELLING) continue; yield; const part = yield* make(k, q, shown); if (part) { out = { q, part }; break; } } k.best.set(shown, out); return out;
  }

  /* ---------- the check ---------- */
  /* inner: asked by the check itself, for what is left when a card is out */
  function* think(steps, shown, xs, inner) {
    if (shown === undefined) shown = null; const r = { ok: false, what: null, why: '', looks: null, from: null, asked: null, shown, needs: null, gets: null, tricky: null, take: null, runs: [], part: null }, no = (what, why) => Object.assign(r, { what, why });
    if (!steps.every(card)) return no('card', 'I don’t know this card.'); if (steps.length > set().cards_most) return no('card', `No more than ${set().cards_most} cards fit in.`); const b = look(steps), { all, lo, pad } = b; r.runs = H.runs(steps, xs).map(q => Object.assign(q, { show: false })); if (!steps.length) return no('empty', 'Lay a card into the box first.');
    if (pad.every(x => all[x] === x)) return no('nothing', 'This does nothing: 7 stays 7.'); if (pad.every(x => all[x] === all[lo])) return no('always', `It always gives ${all[lo]}.`);
    const over = r.runs.filter(q => q.y > HIGH).map(q => q.x).concat(pad.filter(x => all[x] > HIGH))[0]; if (over !== undefined) return no('big', `Too big for the box: ${over} gives ${all[over]}.`);
    yield; const k = yield* study(steps); if (k.view) r.from = `From outside this is “${k.view}”.`; yield;
    const door = shown === null ? null : decoy(b, shown); if (door && door.no) return no('run', door.no + ' Pick another.'); const got = yield* best(k, shown);
    if (!got.part) {
      if (door) return no('run', 'I find no fair question behind this run. Pick another.'); if (b.ask.every(a => all[a] === a)) return no('easy', 'It only does something when it runs empty, and that is no fair question.');
      const l = pad.map(x => all[x]), top = most(l); if (b.ask.every(a => telling(b, a) < TELLING) && 2 * top > l.length) return no('thin', `Most numbers give ${l.find(y => l.filter(z => z === y).length === top)}. That’s too little to go on.`); if (steps.length < 3 || k.lib === LIST) return no('unfair', 'I find no fair question for this one.');
      if (!inner) for (let i = steps.length - 1; i >= 0 && r.take === null; i--) if ((yield* think(steps.filter((_, j) => j !== i), null, null, true)).ok) r.take = i; return no('hard', 'Too hard to find out. Take a card out.');
    }
    if (!inner) for (const q of r.runs) if (q.looks) q.show = q.x === shown || !!(yield* best(k, q.x)).part;
    const { q, part } = got, n = part.data.good.length; return Object.assign(r, { ok: true, why: `A careful friend needs ${n} ${n === 1 ? 'test' : 'tests'}. Yours gets ${part.data.tests}.`, looks: door ? `After ${shown} → ${all[shown]} it will look like “${tell(door.t)}”.` : null, asked: q.a, needs: n, gets: part.data.tests, tricky: 1 - q.hit, part });
  }
  H.check = (steps, shown, xs) => end(think(steps, shown, xs));
  let turn = 0; const bites = (g, then) => { const me = ++turn, go = () => { if (me !== turn) return; const q = g.next(); if (!q.done) return setTimeout(go, 0); if (then) then(q.value); }; setTimeout(go, 0); return () => { if (me === turn) turn++; }; };
  H.later = (steps, shown, xs, then) => bites(think(steps, shown, xs), then);
  H.warm = then => bites((function* () { W.lib('num'); yield; yield* lay(); })(), then);

  /* ---------- the code ---------- */
  const SIGNS = '0123456789ABCDEFGHKMNPQRSTUVWXY', VALUE = '0123456789.-atxdcfurpmgvqbhknsw', BROKEN = 'This code isn’t complete.', OTHER = 'This machine needs another version of the app.', FOOT = 'Made by the Chimera community';
  /** The last sign makes the sum of all signs, each times its place, a multiple of 31. So a changed letter never passes, nor do two that changed places; the same in every version of the code. */
  const value = c => { const i = VALUE.indexOf(c); return i < 0 ? { y: 10, e: 11 }[c] || 0 : i; }, seal = t => { const n = [...t].reduce((s, c, i) => s + (i % 30 + 1) * (value(c) + 1), 0), k = t.length % 30 + 1; return [...SIGNS].find(c => (n + k * (value(c.toLowerCase()) + 1)) % 31 === 0); };
  /* Version 2 hides what is inside: the cards, the question and the shown run are one number, that number is scrambled (times MIX plus ADD, over the prime PRIME; BACK undoes it) and written with the 31 signs of the seal. The same machine has the same code everywhere. */
  const PRIME = 27512614091, MIX = 17320508075, BACK = 2489344807, ADD = 9142135623, WIDE = 7, ONE = 226, MOST = ONE ** 3 * 13 * 14, LOW = SIGNS.toLowerCase();
  const times = (a, b) => { let r = 0; for (const p of [b >= 2 ** 30 ? Math.floor(b / 2 ** 30) : 0, Math.floor(b / 2 ** 15) % 2 ** 15, b % 2 ** 15]) r = (r * 2 ** 15 + a * p) % PRIME; return r; };      // no step gets above 2 ** 53
  const pack = (steps, asked, shown) => { let n = 0; for (let i = 2; i >= 0; i--) n = n * ONE + (steps[i] ? 1 + KINDS.indexOf(kind(steps[i][0])) * 25 + steps[i][1] : 0); n = (n * 13 + asked) * 14 + (shown === null ? 0 : shown + 1); n = (times(n, MIX) + ADD) % PRIME; let t = ''; for (let i = 0; i < WIDE; i++) { t = LOW[n % 31] + t; n = Math.floor(n / 31); } return t; };
  function unpack(t) {
    let n = 0; for (const c of t) { const v = LOW.indexOf(c); if (v < 0) return null; n = n * 31 + v; } if (n >= PRIME) return null; n = times((n - ADD + PRIME) % PRIME, BACK); if (n >= MOST) return null;
    const shown = n % 14 - 1, asked = Math.floor(n / 14) % 13, steps = []; n = Math.floor(n / 182); for (let i = 0; i < 3; i++) { const v = n % ONE; n = Math.floor(n / ONE); if (v) { const k = KINDS[Math.floor((v - 1) / 25)]; if (!k || steps.length < i) return null; steps.push([k[0], (v - 1) % 25]); } }
    return steps.length ? { steps, asked, shown: shown < 0 ? null : shown } : null;
  }
  H.code = function (steps, asked, shown, name) {
    if (!steps.length || !steps.every(card) || !Number.isInteger(asked)) return null; const t = `m${VERSION}.${pack(steps, asked, shown === undefined ? null : shown)}`, n = TR.plainName(name, set().name_most); return `${t}.${seal(t)}${n ? '~' + n.replace(/ /g, '_') : ''}`;
  };
  H.read = function (code) {
    const m = /^(m(\d{1,2})\.([a-z0-9.-]{1,60}))\.([a-z0-9])(?:~(.*))?$/i.exec(text(code).slice(0, 200)), t = m && m[1].toLowerCase(); if (!m || seal(t) !== m[4].toUpperCase()) return { why: BROKEN }; const name = TR.plainName(text(m[5]).replace(/_/g, ' '), set().name_most); if (+m[2] > VERSION || !+m[2]) return { why: OTHER };
    if (+m[2] === 2) { const q = m[3].length === WIDE && unpack(m[3].toLowerCase()); return !q || /^m0/i.test(code) ? { why: BROKEN } : fair(q, name); }
    const q = /^((?:[a-z]\d{1,2}){1,9})\.(\d{1,2})\.(\d{1,2}|-)$/.exec(m[3].toLowerCase()); if (!q) return { why: BROKEN }; const steps = q[1].match(/[a-z]\d+/g).map(c => [(KINDS.find(k => k[1] === c[0]) || [])[0], +c.slice(1)]), asked = +q[2], shown = q[3] === '-' ? null : +q[3];
    if (!steps.every(card) || steps.length > set().cards_most) return { why: OTHER }; if (front(steps, asked, shown) !== t) return { why: BROKEN }; return fair({ steps, asked, shown }, name);
  };
  /** A machine this version can lay, with a question a friend can be asked. */
  function fair({ steps, asked, shown }, name) {
    if (!steps.every(card) || steps.length > set().cards_most) return { why: OTHER }; const { ask } = look(steps); if (!ask.includes(asked) || shown !== null && (!ask.includes(shown) || shown === asked)) return { why: OTHER };
    return { steps, asked, shown, name };
  }
  /** The same machine as this version writes it. */
  const now = code => { const q = H.read(code); return q.steps ? H.code(q.steps, q.asked, q.shown, q.name) : code; };
  const WHOLE = /(?:^|[^a-z0-9])(m1\.(?:[a-z]\d{1,2}){1,9}\.\d{1,2}\.(?:\d{1,2}|-)\.|m2\.[a-z0-9]{7}\.)([a-z0-9])(?![a-z0-9])(?:~([a-z0-9_]{1,60}))?/gi, SOME = /(?:^|[^a-z0-9])(m\d{1,2}\.[a-z]\d[a-z0-9.~_-]{0,60}|m2\.(?=[a-z]{0,6}\d)[a-z0-9]{4,7}(?![a-z0-9])[a-z0-9.~_-]{0,40})/i, NEWER = /(?:^|[^a-z0-9])(m\d{1,2}(?:\.[a-z0-9-]{1,40}){2,8})/gi;
  /** The first machine in a pasted text, written as code() writes it. If there is only a broken one: that one, so that item() can say what is wrong. */
  H.find = function (t) {
    t = text(t).slice(0, 2e5).replace(/%7e/gi, '~').replace(/[\u00ad\u200b-\u200d\u2060\ufeff]/g, '').replace(/[\u2010-\u2015\u2212]/g, '-').replace(/\s{0,9}\.\s{1,9}/g, '.').split(FOOT).join(' '); let first = null;      // what a messenger, a keyboard or a field without line breaks may have done to it
    for (const m of t.matchAll(WHOLE)) { const c = m[1].toLowerCase() + m[2].toUpperCase(), q = H.read(m[3] ? c + '~' + m[3] : c); if (q.steps) return H.code(q.steps, q.asked, q.shown, q.name); if (!first) first = c; }
    for (const m of t.matchAll(NEWER)) for (let l = m[1].split('.'); l.length > 2; l.pop()) if (H.read(l.join('.')).why === OTHER) return l.join('.');      // of a later version, whatever its fields are: the last sign is right
    const some = !first && SOME.exec(t); return first || some && some[1] || null;
  };
  function* puzzle({ steps, asked, shown }) { const k = yield* study(steps); if (shown !== null && decoy(k.b, shown).no) return null; const q = (yield* questions(k, shown)).find(q => q.a === asked); return q ? yield* make(k, q, shown) : null; }
  const items = new Map();      // the last few, because Play draws an open machine again and again
  function* open(code) {
    const old = items.get(code); if (old) return old; const q = H.read(code); if (q.why) return q; const part = yield* puzzle(q); if (!part) return { why: OTHER };
    const h = Object.assign({ item: TR.custom('probe.machines', part, 'hid'), title: 'A machine from a friend' + (q.name ? `: “${q.name}”` : ''), code: H.code(q.steps, q.asked, q.shown, q.name) }, q); if (items.size > 2) items.delete(items.keys().next().value); items.set(code, h); return h;
  }
  H.item = code => end(open(code));
  /** The same in small bites, for a phone that opens its first machine; then(h) once. */
  H.fetch = (code, then) => bites(open(code), then);
  /** Is the finder's list there? Then item() is a matter of a moment. */
  H.ready = () => !!table;
  /** What the closed box looks like, without the finder's list: { look, asked, shown, name }, or null. */
  H.face = function (code) { const q = H.read(code); if (q.why) return null; const r = TR.rng('hide:' + front(q.steps, q.asked, q.shown)); return { look: [r.int(W.bodies), r.int(W.faces), r.int(4), r.int(W.roofs)], asked: q.asked, shown: q.shown, name: q.name }; };

  /* ---------- what goes to a friend and comes back ---------- */
  const link = code => `${TR.brand.address ? TR.brand.address + '#m=' + now(code) : 'Code: ' + now(code)}\n${FOOT}: <${TR.brand.chimera}>`;
  H.share = (code, name) => { const n = TR.plainName(name, set().name_most); return `I hid a machine${n ? `: “${n}”` : ''}. Can you crack it?\n${link(code)}`; };
  /** "3 tests": the friend's own ones, without those that the box made after a wrong answer. */
  const tests = r => { const w = r.work || {}, n = (w.fed || []).filter((q, i) => q !== 'r' && !(w.plus || []).includes(i)).length; return n ? `${n} ${n === 1 ? 'test' : 'tests'}` : ''; };
  const how = r => { const n = tests(r); return r.helped ? 'with help' + (n && ' and ' + n) : (r.first ? '' : 'on the second try, ') + (n ? 'with ' + n : 'without a test'); };
  /** The friend's last screen: the open box, what was in it, and the reply as it will be sent. Whoever tried a machine of their own gets the way back to it instead. */
  H.end = function (h, r) {
    const n = h.name ? `“${TR.esc(h.name)}”` : 'The machine', left = r.skipped && !r.solved, S = TR.app && TR.app.state, own = !!S && H.kept(S).some(x => x.code === h.code), d = h.item.data, hide = typeof H.open === 'function' ? own ? '<button class="btn go" data-hide>Back to your machine</button>' : '<button class="btn" data-hide>Hide one yourself</button>' : '';
    const box = W.draw(Object.assign({ look: d.look, kind: 'num', y: null, feed: [h.asked], move: !left, out: left ? '?' : h.item.answer[0] }, left ? {} : { cards: h.steps.map(sign) })), head = own ? r.solved ? ['It works.', 'This is how your friend meets it.'] : ['That was your own machine.', 'Your friend will meet it the same way.'] : [r.solved ? 'Cracked.' : 'Not cracked this time.', r.solved ? `${n}, ${how(r)}.` : left ? `${n} keeps its secret.` : `${n} beat you.`];
    return `<div class="hm-over${r.solved ? ' won' : ''}"><div class="hm-pic mx-m" aria-hidden="true">${box}</div><h1>${head[0]}</h1><p>${head[1]}</p>${left ? '' : `<p>${TR.esc(d.why)}</p>`}${own ? '' : `<p class="hm-bubble" aria-label="Your reply"><span>${TR.esc(H.back(h, r).split('\n')[0])}</span></p><button class="btn go" data-back>Send it back${left ? '' : ' with your result'}</button>`}${hide}<p class="sm">People to tell: <a href="${TR.esc(TR.brand.chimera)}" target="_blank" rel="noopener">Chimera on Discord</a></p></div>`;
  };
  H.back = (h, r) => `${r.solved ? `Cracked ${h.name ? `“${h.name}”` : 'your machine'} ${how(r)}` : `${h.name ? `“${h.name}”` : 'Your machine'} beat me`}. Your turn.\n${link(h.code)}`;

  /* ---------- the machines a maker hid ---------- */
  const shelf = S => { const m = S.made = S.made || {}; m.machines = Array.isArray(m.machines) ? m.machines : []; for (const x of m.machines) if (/^m1\./.test(x.code)) x.code = now(x.code); return m.machines; };      // hidden before version 2: from now on it goes out as the others do
  H.kept = S => shelf(S).slice();
  H.drop = (S, code) => { S.made.machines = shelf(S).filter(x => x.code !== code); };
  H.keep = (S, entry) => { S.made.machines = [Object.assign({}, entry)].concat(shelf(S).filter(x => x.code !== entry.code)).slice(0, TR.params.world.kept); };

  /* ---------- names ---------- */
  const ALIKE = { ß: 'ss', æ: 'ae', œ: 'oe', ø: 'o', đ: 'd', ð: 'd', ł: 'l', þ: 'th', ı: 'i' }, LETTER = { 0: 'o', 3: 'e', 4: 'a', 5: 's', 7: 't', 8: 'b', 9: 'g' };
  /** Letters, digits and single spaces, at most `most`; accents and other signs go. A name with a word of data/unshown.js is no name. */
  const letters = t => t.replace(/[^A-Za-z0-9]+/g, ' ').trim();
  TR.plainName = function (name, most) {
    const raw = text(name).slice(0, 300).replace(/[’'`]/g, '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[ßæœøđðłþı]/gi, c => { const l = ALIKE[c.toLowerCase()]; return c === c.toLowerCase() ? l : l[0].toUpperCase() + l.slice(1); }), t = letters(raw).slice(0, most).trim();
    return unshown(t) || unshown(letters(raw.replace(/!(?=[a-z])/gi, 'i').replace(/\$/g, 's').replace(/@/g, 'a')).slice(0, most)) ? '' : t;
  };
  /** Does this name hold a word of the list? Read are also: digits and z for the letters they stand for, letters that stand there twice or more often as one or two, and up to four neighbours as one word if it begins with the first of them ("fu nny", but not "Push it"). */
  let list = null; const back = s => s.replace(/[a-z]/g, c => String.fromCharCode((c.charCodeAt(0) - 84) % 26 + 97)).split(' ');
  const READ = [w => w, w => w.replace(/\d/g, c => c === '1' ? 'i' : LETTER[c] || c), w => w.replace(/\d/g, c => c === '1' ? 'l' : LETTER[c] || c)], EVERYDAY = ['an', 'who'];
  /** Every way to read it if a letter that stands there twice or more often is one or two: "fuunny" is "funy", "funny", "fuuny" and "fuunny". */
  const folded = w => { let n = 0; return w.split(/((.)\2+)/).filter((p, i) => i % 3 < 2).reduce((l, p, i) => i % 2 && ++n < 7 ? l.flatMap(q => [p[0], p[0] + p[0], p].slice(0, p.length).map(x => q + x)) : l.map(q => q + (i % 2 ? p[0] : p)), ['']); };
  function unshown(name) {
    if (!TR.unshown || !name) return false; if (!list) list = { whole: new Set(back(TR.unshown.whole)), inside: back(TR.unshown.inside), fine: new Set(back(TR.unshown.fine)) };
    const l = name.toLowerCase().split(' '), whole = w => list.whole.has(w) || list.whole.has(w.replace(/s$/, '')), read = w => [...new Set(READ.flatMap(f => [f(w), f(w).replace(/z/g, 's')]).flatMap(folded))], bad = w => !list.fine.has(w) && (whole(w) || list.inside.some(q => w.includes(q)));
    const first = w => !list.fine.has(w) && (whole(w) || list.inside.some(q => w.startsWith(q)));
    for (let i = 0; i < l.length; i++) { if (list.fine.has(l[i])) continue; if (read(l[i]).some(bad)) return true; for (let k = i + 1, w = l[i]; k < l.length && k < i + 4; k++) { w += l[k]; if (EVERYDAY.includes(l[i]) ? whole(w) || list.inside.includes(w) : read(w).some(first)) return true; } }      // "who read" and "an all" are no such words
    const one = l.filter(w => w.length < 2).join(''); return one.length > 2 && read(one).some(bad);
  }
})();
