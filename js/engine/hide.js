/* Hide a machine, the engine (docs/dev/CONTRACTS-M4.md §1). A player lays one to three step cards into a box; here it is decided whether a friend can find out what it does, which number is asked, and how all of it travels in a short code.
   The friend's puzzle is made and checked by Probe the box itself (P.fromRule in data/ideas/probe.js). Worked out here is only what that doesn't tell: which question is the best one, and how few tests really settle it. No DOM; the screens are in js/ui/hide.js.
   A step is [sign, number] as in js/worlds/machines.js; the cards of a box are a list of steps: [['+', 2], ['*', 3]].

     TR.hide.tray()                        the cards a maker can lay, one entry a kind: [{ op, sign, words, cards: [{ step, k, sign, words }] }]
     TR.hide.runs(steps, xs)               at once, without the finder: [{ x, y, looks }] for these numbers, or for five that are worth seeing. y: null if x can't go in · looks: what x → y looks like at first sight ("doubles") and isn't; null if the run would mislead nobody
     TR.hide.check(steps, shown, xs)       everything about the box. shown: the number whose run the friend sees from the start, or null
                                           { ok, what, why, looks, from, asked, shown, needs, gets, tricky, take, runs, part }
                                           what: null, or why it can't be hidden: 'empty' 'card' 'nothing' 'always' 'big' 'unknown' 'easy' 'unfair' 'run' (this run can't be the one that is shown) · why, looks, from: whole sentences for the maker; looks and from may be null
                                           asked: the number the friend has to answer for · needs, gets: tests · tricky, 0 to 1: how often the simplest guess after any two runs is wrong · take: the card that has to go so that it works (counted from 0, the last one that will do), or null · part: the friend's puzzle
     TR.hide.later(steps, shown, xs, then) the same in small bites between the taps; then(answer) once. A new call ends the one before; the function that comes back ends this one
     TR.hide.warm(then)                    makes the finder's list ready, in bites as well: to be called when the screen stands
     TR.hide.code(steps, asked, shown, name) → "m1.a2x3.12.-.9~Doubler" · read(code) → { steps, asked, shown, name } or { why } · find(text) → the first code in any text, or null · item(code) → { item, title, name, code, steps, asked, shown } or { why }
     TR.hide.share(code, name) · end(h, r) · back(h, r)      texts: for the friend, the friend's last screen (html), the way back. h: what item(code) gave, r: the result of the puzzle
     TR.hide.keep(S, entry) · kept(S) · drop(S, code)        the machines a maker hid, the newest first: { code, name, … }
     TR.plainName(text, most)              a name as it may travel: letters, digits and single spaces, or '' */
(function () {
  'use strict';
  const TR = globalThis.TR, W = TR.worlds.machines, H = TR.hide = TR.hide || {}, VERSION = 1, LAST = 12, HIGH = 99, MARGIN = 0.25;      // the pad ends at 12, two digits come out at most, and a machine up to a quarter heavier is still as simple: as in data/ideas/probe.js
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
  /** What somebody thinks who sees one run, in the order in which it comes to mind. */
  function thoughts(x, y) {
    if (x === y) return [['id']]; const plain = [y > x ? ['+', y - x] : ['-', x - y]]; if (x < 1 || y < 1) return plain; const times = l => l.filter(k => y === k * x).map(k => ['*', k]), part = l => l.filter(k => x === k * y).map(k => ['/', k]);
    return x === 1 ? plain.concat(times([2])) : times([2, 3]).concat(part([2]), plain, times([4, 5]), part([3, 4]));
  }
  /** The first thought about the run of x that is wrong for a number one can ask for, or null. `any`: also where the answer would be the number that came out of x, which nobody is asked. */
  const lie = (b, x, any) => b.ask.includes(x) && b.all[x] <= HIGH && thoughts(x, b.all[x]).find(t => { const o = outs([t]); return b.ask.some(a => a !== x && o[a] !== b.all[a] && o[a] <= HIGH && (any || b.all[a] !== b.all[x])); }) || null;
  /** Low, middle and high numbers, and among them one whose run would mislead a friend, if there is any. */
  function five(b) {
    const l = b.lo < 2 ? [1, 3, 5, 8, 12] : range(0, 4).map(i => Math.round(b.lo + i * (LAST - b.lo) / 4)), good = x => x > 0 && lie(b, x); if (l.some(good)) return l;
    const x = b.pad.slice().reverse().find(good); if (x === undefined) return l; const near = l.reduce((p, q) => Math.abs(q - x) < Math.abs(p - x) ? q : p); return l.map(q => q === near ? x : q).sort((p, q) => p - q);
  }
  H.runs = function (steps, xs) {
    const b = look(steps); return (xs || five(b)).map(x => { const t = steps.length && lie(b, x); return { x, y: b.pad.includes(x) ? b.all[x] : null, looks: t ? tell(t) : null }; });
  };

  /* ---------- the finder's list as a table: every machine, what it makes of 0 to 12 ---------- */
  let ones = null; const weight = steps => { if (!ones) ones = new Map(W.lib('num').filter(e => e.r.s && e.r.s.length < 2).map(e => [JSON.stringify(e.r.s[0]), e.w])); return steps.reduce((s, q) => s + ones.get(JSON.stringify(q)) + 0.2, -0.2); };
  /* With the door W.add (js/worlds/machines.js) the list also holds every machine of two cards of the tray, so that none of them is refused as unknown. Without it: the list of the box. */
  const LIST = W.add ? 'hid' : 'num'; let pairs = null;
  function* pair() {
    if (pairs) return; const cards = H.tray().flatMap(k => k.cards.map(c => c.step)), old = new Set(W.lib('num').map(e => W.run(e, FEEDS).join())), more = new Map(); yield;
    for (const a of cards) { for (const b of cards) { const k = outs([a, b]).join(), w = weight([a, b]), e = more.get(k); if (!old.has(k) && (!e || w < e.w)) more.set(k, { r: { s: [a, b] }, w }); } yield; } pairs = [...more.values()];      // of those that do the same the lightest is enough
  }
  if (W.add) W.add(LIST, () => { end(pair()); return W.lib('num').map(e => ({ r: e.r, w: e.w })).concat(pairs); });
  const N = LAST + 1, ALL = (1 << N) - 1, bit = x => 1 << x, bits = l => l.reduce((s, x) => s | bit(x), 0); let table = null, sets = null;
  function* lay() {
    if (table) return; if (W.add) yield* pair(); const l = W.lib(LIST), m = new Int16Array(l.length * N), w = new Float64Array(l.length); yield; for (let i = 0; i < l.length; i++) { m.set(W.run(l[i], FEEDS), i * N); w[i] = l[i].w; if (i % 3000 === 2999) yield; }
    const s = range(0, set().good_most).map(() => []); for (let q = 0; q <= ALL; q++) { let n = 0; for (let p = q; p; p &= p - 1) n++; if (s[n]) s[n].push(q); } sets = s; table = { l, m, w };
  }
  function end(g) { let q; do q = g.next(); while (!q.done); return q.value; }
  /** Compares every machine of the list with this box. light: for each set of numbers in which one differs, the weight of the lightest that does · twin: the lightest that never differs */
  function compare({ all, lo }) {
    end(lay()); const { l, m, w } = table, light = new Float64Array(ALL + 1).fill(99); let twin = null;
    for (let i = 0, p = 0; i < l.length; i++, p += N) { let d = 0; for (let x = lo; x < N; x++) if (m[p + x] !== all[x]) d |= 1 << x; if (w[i] < light[d]) { light[d] = w[i]; if (!d) twin = l[i]; } } return { light, twin };
  }
  /** The same twin for somebody who only opens a code: without the table. */
  const twinOf = b => W.track(LIST, b.pad.map(x => [x]), b.pad.map(x => b.all[x])).reduce((t, m) => !t || m.e.w < t.w ? m.e : t, null);
  /** For the question a: right[S], wrong[S] = the lightest machine that differs from ours only within S and gives the same answer, another answer. */
  function sides(light, a) {
    const A = bit(a), right = new Float64Array(ALL + 1).fill(99), wrong = new Float64Array(ALL + 1).fill(99);
    for (let d = 0; d <= ALL; d++) if (light[d] < 99) { if (!(d & A)) right[d] = light[d]; else if (light[d] < wrong[d ^ A]) wrong[d ^ A] = light[d]; }
    for (let x = 0; x < N; x++) if (x !== a) for (let s = 0, B = bit(x); s <= ALL; s++) if (s & B) { if (right[s ^ B] < right[s]) right[s] = right[s ^ B]; if (wrong[s ^ B] < wrong[s]) wrong[s] = wrong[s ^ B]; }
    return { right, wrong, rest: ALL ^ A };
  }

  /* ---------- the friend's puzzle ---------- */
  const front = (steps, asked, shown) => `m${VERSION}.${steps.map(([op, k]) => kind(op)[1] + k).join('')}.${asked}.${shown === null ? '-' : shown}`;
  /** Cards inside a sentence: "+2, then triples, then never more than 8". Where that gets too long: "at most 8", and where that still does: "rest of 4". */
  const SHORT = { cap: 'at most ', least: 'at least ', to: 'missing to ', left: 'left after packs of ', only: 'packs of ' }, TINY = Object.assign({}, SHORT, { left: 'rest of ', '/': '÷', '*': '×' });
  const inside = steps => [{}, SHORT, TINY].map(brief => steps.map(s => s[0] === '+' || s[0] === '-' ? sign(s) : brief[s[0]] ? brief[s[0]] + s[1] : tell(s).replace(/^gives /, '')).join(', then '));
  /** What one sees from outside, if a lighter machine than these cards does the same; else null. */
  const outside = (twin, steps) => twin && twin.w < weight(steps) - 1e-9 && !TR.same(twin.r, { s: steps }) ? W.tell(twin.r) : null;
  const fit = (l, words, letters) => l.find(t => t.split(/\s+/).length <= words && t.length <= letters) || l[l.length - 1];
  function words(steps, asked, shown, door, view, all) {
    const l = inside(steps), I = l.map(t => `Inside: ${t}.`), y = all[asked], out = view ? ` From outside: ${/[:.]/.test(view) ? `“${view}”` : view}.` : '', no = door ? ` ${shown} → ${all[shown]} only looked like “${tell(door)}”.` : '';
    const wins = I.flatMap(t => [`${y} it is. ${t}`, `${y}. ${t}`]).concat(`${y}. ${I[2].replace(/, then /g, ', ')}`).filter(t => t.length < 48 || t.length > 55);      // the box adds “Three tests would have done.” up to 84 letters in all, and with large text only 76 fit
    return { win: fit(wins, 14, 70), why: fit([out + no, out, no, ''].flatMap(t => I.map(i => i + t)), 25, 170), short: fit(l, 99, 48) };
  }
  /** Probe the box makes the puzzle, or null if it finds a fault. The same cards, question and shown run give the same puzzle on every device. For one question in twenty it hangs on the draw whether its search gets there, so it draws up to six times. */
  function* make(steps, asked, shown, view) {
    const b = look(steps), door = shown === null ? null : lie(b, shown), key = front(steps, asked, shown); if (shown !== null && !door) return null; const say = Object.assign({ lib: LIST }, words(steps, asked, shown, door, view, b.all), door ? { auto: false, easy: true, door: { s: [door] } } : {});
    for (let i = 0; i < 6; i++) {
      if (i) yield; const part = TR.places.probe.fromRule({ s: steps }, asked, shown, i ? key + '+' + i : key, say), d = part && part.data; if (!part) continue; if (d.good.length + d.shown.length > 1) return part;
      const x = d.good[0][0], more = d.pad.filter(q => q !== x).sort((p, q) => Math.abs(q - x) - Math.abs(p - x)).find(q => holds(part, [[x], [q]])); if (more === undefined) continue; d.good.push([more]); d.tests++; return part;      // one run never shows a rule: "adds 20" fits it as well as "triples"
    } return null;
  }
  /** After these runs no rule as simple as the machine gives another answer, whether it stands on the list or not. */
  const holds = (part, runs) => { const d = part.data, [mine, other] = W.rivals(d, runs, W.play(d.rule, runs), d.ask, part.answer); return other >= mine + MARGIN; };

  /* ---------- the check ---------- */
  /* inner: asked by the check itself, for what is left when a card is out */
  function* think(steps, shown, xs, inner) {
    if (shown === undefined) shown = null; const r = { ok: false, what: null, why: '', looks: null, from: null, asked: null, shown, needs: null, gets: null, tricky: null, take: null, runs: [], part: null }, no = (what, why) => Object.assign(r, { what, why });
    if (!steps.every(card)) return no('card', 'I don’t know this card.'); if (steps.length > set().cards_most) return no('card', `No more than ${set().cards_most} cards fit in.`); const b = look(steps), { all, lo, pad } = b; r.runs = H.runs(steps, xs); if (!steps.length) return no('empty', 'Lay a card into the box first.');
    if (pad.every(x => all[x] === x)) return no('nothing', 'This does nothing: 7 stays 7.'); if (pad.every(x => all[x] === all[lo])) return no('always', `It always gives ${all[lo]}.`);
    const over = r.runs.filter(q => q.y > HIGH).map(q => q.x).concat(pad.filter(x => all[x] > HIGH))[0]; if (over !== undefined) return no('big', `Too big for the box: ${over} gives ${all[over]}.`);
    yield; yield* lay(); yield; const { light, twin } = compare(b); if (!twin) { for (let i = steps.length - 1; i >= 0 && r.take === null && steps.length > 1 && !inner; i--) if ((yield* think(steps.filter((_, j) => j !== i), null, null, true)).ok) r.take = i; return no('unknown', 'I know no simple box that does this. Take a card out.'); } const view = outside(twin, steps); if (view) r.from = `From outside this is “${view}”.`;
    const door = shown === null ? null : lie(b, shown), wrong = door && outs([door]); if (shown !== null && !door) return no('run', !b.ask.includes(shown) ? 'This run can’t be shown. Pick another.' : lie(b, shown, true) ? 'The answer would stand there already. Pick another run.' : 'This run gives it away. Pick another.'); yield;
    /* the questions: how many cards count for the answer, how few tests settle it, how often the simplest guess after any two runs is right */
    const first = shown === null ? 0 : bit(shown), least = first ? 1 : 2, less = steps.map((_, i) => outs(steps.filter((_, j) => j !== i))), doors = door ? bits(pad.filter(x => wrong[x] !== all[x])) : 0, l = [];
    for (const a of b.ask) {
      if (a === shown || door && (wrong[a] === all[a] || wrong[a] > HIGH || all[a] === all[shown])) continue; const { right, wrong: other, rest } = sides(light, a), free = bits(pad) & ~bit(a) & ~first, able = s => !(s & ~free), after = s => rest & ~(s | first), done = s => other[after(s)] > right[after(s)] + MARGIN && (!door || !!(s & doors));      // done: nothing as simple as our machine gives another answer, and the first thought about the shown run is gone (“adds 14” stands on no list)
      const n = sets.findIndex(l => l.some(s => able(s) && done(s))); if (n < 1) continue; const two = sets[least].filter(able), hit = TR.sum(two.map(s => { const d = right[after(s)] - other[after(s)]; return d < -1e-9 ? 1 : d < 1e-9 ? 0.5 : 0; })) / two.length;
      l.push({ a, n: Math.max(n, least), hit, able, done, count: less.filter(o => o[a] !== all[a]).length }); if (l.length % 4 === 0) yield;
    }
    l.sort((p, q) => q.count - p.count || q.n - p.n || Math.round(10 * p.hit) - Math.round(10 * q.hit) || q.a - p.a);
    for (const q of l) {
      yield; const part = yield* make(steps, q.a, shown, view); if (!part) continue; yield; const d = part.data; let n = q.n;
      while (n < d.good.length && !sets[n].some(s => q.able(s) && q.done(s) && holds(part, d.shown.concat(XS.filter(x => s & bit(x)).map(x => [x]))))) n++;
      return Object.assign(r, { ok: true, why: `A careful friend needs ${n} ${n === 1 ? 'test' : 'tests'}. Yours gets ${d.tests}.`, looks: door ? `After ${shown} → ${all[shown]} it will look like “${tell(door)}”.` : null, asked: q.a, needs: n, gets: d.tests, tricky: 1 - q.hit, part });
    }
    return shown !== null ? no('run', 'I find no fair question behind this run. Pick another.') : b.ask.every(a => all[a] === a) ? no('easy', 'Nobody needs a test for this one.') : no('unfair', 'I find no fair question for this one. Change a card.');
  }
  H.check = (steps, shown, xs) => end(think(steps, shown, xs));
  let turn = 0; const bites = (g, then) => { const me = ++turn, go = () => { if (me !== turn) return; const q = g.next(); if (!q.done) return setTimeout(go, 0); if (then) then(q.value); }; setTimeout(go, 0); return () => { if (me === turn) turn++; }; };
  H.later = (steps, shown, xs, then) => bites(think(steps, shown, xs), then);
  H.warm = then => bites((function* () { W.lib('num'); yield; yield* lay(); })(), then);

  /* ---------- the code ---------- */
  const SIGNS = '0123456789ABCDEFGHKMNPQRSTUVWXY', VALUE = '0123456789.-atxdcfurpmgvqbhknsw', BROKEN = 'This code isn’t complete.', OTHER = 'This machine needs another version of the app.', FOOT = 'Made by the Chimera community';
  /** The last sign makes the sum of all signs, each times its place, a multiple of 31. So a changed letter never passes, nor do two that changed places; the same in every version of the code. */
  const value = c => { const i = VALUE.indexOf(c); return i < 0 ? { y: 10, e: 11 }[c] || 0 : i; }, seal = t => { const n = [...t].reduce((s, c, i) => s + (i % 30 + 1) * (value(c) + 1), 0), k = t.length % 30 + 1; return [...SIGNS].find(c => (n + k * (value(c.toLowerCase()) + 1)) % 31 === 0); };
  H.code = function (steps, asked, shown, name) {
    if (!steps.length || !steps.every(card) || !Number.isInteger(asked)) return null; const t = front(steps, asked, shown === undefined ? null : shown), n = TR.plainName(name, set().name_most); return `${t}.${seal(t)}${n ? '~' + n.replace(/ /g, '_') : ''}`;
  };
  H.read = function (code) {
    const m = /^(m(\d{1,2})\.([a-z0-9.-]{1,60}))\.([a-z0-9])(?:~(.*))?$/i.exec(text(code).slice(0, 200)), t = m && m[1].toLowerCase(); if (!m || seal(t) !== m[4].toUpperCase()) return { why: BROKEN }; if (+m[2] !== VERSION) return { why: OTHER };
    const q = /^((?:[a-z]\d{1,2}){1,9})\.(\d{1,2})\.(\d{1,2}|-)$/.exec(m[3].toLowerCase()); if (!q) return { why: BROKEN }; const steps = q[1].match(/[a-z]\d+/g).map(c => [(KINDS.find(k => k[1] === c[0]) || [])[0], +c.slice(1)]), asked = +q[2], shown = q[3] === '-' ? null : +q[3];
    if (!steps.every(card) || steps.length > set().cards_most) return { why: OTHER }; if (front(steps, asked, shown) !== t) return { why: BROKEN }; const { ask } = look(steps); if (!ask.includes(asked) || shown !== null && (!ask.includes(shown) || shown === asked)) return { why: OTHER };
    return { steps, asked, shown, name: TR.plainName(text(m[5]).replace(/_/g, ' '), set().name_most) };
  };
  const WHOLE = /(?:^|[^a-z0-9])(m\d{1,2}\.(?:[a-z]\d{1,2}){1,9}\.\d{1,2}\.(?:\d{1,2}|-)\.)([a-z0-9])(?![a-z0-9])(?:~([a-z0-9_]{1,60}))?/gi, SOME = /(?:^|[^a-z0-9])(m\d{1,2}\.[a-z]\d[a-z0-9.~_-]{0,60})/i;
  /** The first machine in a pasted text, written as code() writes it. If there is only a broken one: that one, so that item() can say what is wrong. */
  H.find = function (t) {
    t = text(t).slice(0, 2e5).replace(/%7e/gi, '~').replace(/[\u00ad\u200b-\u200d\u2060\ufeff]/g, '').replace(/[\u2010-\u2015\u2212]/g, '-').replace(/\s{0,9}\.\s{1,9}/g, '.').split(FOOT).join(' '); let first = null;      // what a messenger, a keyboard or a field without line breaks may have done to it
    for (const m of t.matchAll(WHOLE)) { const c = m[1].toLowerCase() + m[2].toUpperCase(), q = H.read(m[3] ? c + '~' + m[3] : c); if (q.steps) return H.code(q.steps, q.asked, q.shown, q.name); if (!first) first = c; }
    const some = !first && SOME.exec(t); return first || some && some[1] || null;
  };
  H.item = function (code) {
    const q = H.read(code); if (q.why) return q; const part = end(make(q.steps, q.asked, q.shown, outside(twinOf(look(q.steps)), q.steps))); if (!part) return { why: OTHER };
    return Object.assign({ item: TR.custom('probe.machines', part, 'hid'), title: 'A machine from a friend' + (q.name ? `: “${q.name}”` : ''), code: H.code(q.steps, q.asked, q.shown, q.name) }, q);
  };

  /* ---------- what goes to a friend and comes back ---------- */
  const link = code => `${TR.brand.address ? TR.brand.address + '#m=' + code : 'Code: ' + code}\n${FOOT}: <${TR.brand.chimera}>`;
  H.share = (code, name) => { const n = TR.plainName(name, set().name_most); return `I hid a machine${n ? `: “${n}”` : ''}. Can you crack it?\n${link(code)}`; };
  /** "3 tests": the friend's own ones, without those that the box made after a wrong answer. */
  const tests = r => { const w = r.work || {}, n = (w.fed || []).filter((q, i) => q !== 'r' && !(w.plus || []).includes(i)).length; return n ? `${n} ${n === 1 ? 'test' : 'tests'}` : ''; };
  const how = r => { const n = tests(r); return r.helped ? 'with a hint' + (n && ' and ' + n) : (r.first ? '' : 'on the second try, ') + (n ? 'with ' + n : 'without a test'); };
  H.end = function (h, r) {
    const n = h.name ? `“${TR.esc(h.name)}”` : 'The machine', left = r.skipped && !r.solved;
    return `<h1>${r.solved ? 'Cracked.' : 'Not cracked this time.'}</h1><p>${r.solved ? `${n}, ${how(r)}.` : left ? `${n} keeps its secret.` : `${n} beat you.`}</p>${left ? '' : `<p>${TR.esc(h.item.data.why)}</p>`}<button class="btn" data-back>Send it back${left ? '' : ' with your result'}</button>${typeof H.open === 'function' ? '<button class="btn" data-hide>Hide one yourself</button>' : ''}<p class="sm">People to tell: <a href="${TR.esc(TR.brand.chimera)}" target="_blank" rel="noopener">Chimera on Discord</a></p>`;
  };
  H.back = (h, r) => `${r.solved ? `Cracked ${h.name ? `“${h.name}”` : 'your machine'} ${how(r)}` : `${h.name ? `“${h.name}”` : 'Your machine'} beat me`}. Your turn.\n${link(h.code)}`;

  /* ---------- the machines a maker hid ---------- */
  const shelf = S => { const m = S.made = S.made || {}; return m.machines = Array.isArray(m.machines) ? m.machines : []; };
  H.kept = S => shelf(S).slice();
  H.drop = (S, code) => { S.made.machines = shelf(S).filter(x => x.code !== code); };
  H.keep = (S, entry) => { S.made.machines = [Object.assign({}, entry)].concat(shelf(S).filter(x => x.code !== entry.code)).slice(0, TR.params.world.kept); };

  /* ---------- names ---------- */
  const ALIKE = { ß: 'ss', æ: 'ae', œ: 'oe', ø: 'o', đ: 'd', ð: 'd', ł: 'l', þ: 'th', ı: 'i' }, LETTER = { 0: 'o', 3: 'e', 4: 'a', 5: 's', 7: 't', 8: 'b', 9: 'g' };
  /** Letters, digits and single spaces, at most `most`; accents and other signs go. A name with a word of data/unshown.js is no name. */
  TR.plainName = function (name, most) {
    const t = text(name).slice(0, 300).replace(/[’'`]/g, '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[ßæœøđðłþı]/gi, c => { const l = ALIKE[c.toLowerCase()]; return c === c.toLowerCase() ? l : l[0].toUpperCase() + l.slice(1); }).replace(/[^A-Za-z0-9]+/g, ' ').trim().slice(0, most).trim(); return unshown(t) ? '' : t;
  };
  /** Does this name hold a word of the list? Digits are read as the letters they stand for, single letters with spaces between them as one word, "fuuun" as "fun". */
  let list = null; const back = s => s.replace(/[a-z]/g, c => String.fromCharCode((c.charCodeAt(0) - 84) % 26 + 97)).split(' ');
  function unshown(name) {
    if (!TR.unshown || !name) return false; if (!list) list = { whole: new Set(back(TR.unshown.whole)), inside: back(TR.unshown.inside), fine: new Set(back(TR.unshown.fine)) };
    const l = name.toLowerCase().split(' '), all = l.concat(l.filter(w => w.length < 2).join('')), read = one => w => w.replace(/\d/g, c => c === '1' ? one : LETTER[c] || c), more = all.concat(all.map(read('i')), all.map(read('l')));
    return more.concat(more.map(w => w.replace(/(.)\1{2,}/g, '$1')), more.map(w => w.replace(/(.)\1{2,}/g, '$1$1'))).some(w => w && !list.fine.has(w) && (list.whole.has(w) || list.whole.has(w.replace(/s$/, '')) || list.inside.some(q => w.includes(q))));
  }
})();
