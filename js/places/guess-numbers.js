/* Guess my rule, with numbers. The hill's gate: type a number from 1 to 99, send it, see whether it goes in; then four rules in words.
   As long as numbers are left there is a way back from the rules to the gate; from height 4 on the rules may be looked at before the first number.

   data: { given: numbers that were sent before the player came, list: four rules, k: which of them is the gate's, tests: how many numbers the player may send, good: numbers that leave only the right rule,
           narrow: the rule that the numbers at the start suggest (its place in the list), mem: true if the gate remembers what it saw, open: the rules may be looked at at any time, dress: 'sweets' | absent, win, why }
   All four rules fit the numbers at the start, and each of them is the gate's rule equally often: nothing but tests can tell them apart.
   answer: the place of a rule in the list, 0 to 3
   work:   { p: the number on the card or null, sent: [numbers], mode: 'test' | 'ask', pick: null | 0..3, more: extra numbers after a miss, plus: [places of the sent numbers that the app sent], miss: the wrong rule that was chosen last (in the state told),
             out: [rules that were tried], fresh: the number on the card was just sent, note: 'zero', fixed }
   Ideas: data/ideas/guess-numbers.js */
(function () {
  'use strict';
  const TR = globalThis.TR, NU = TR.worlds.numbers, ID = 'guess-numbers', same = TR.same, ALL = Array.from({ length: 99 }, (_, i) => i + 1), WORD = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'], num = n => WORD[n] || String(n), cap = s => s[0].toUpperCase() + s.slice(1), an = d => (d === 8 ? 'an ' : 'a ') + d;
  const tens = n => Math.floor(n / 10), ones = n => n % 10, S = n => String(n), last = l => l[l.length - 1];

  /* ---------- the gate's rules ----------
     Every rule: [test(n, args…), words(args…)]. The words are a name for the numbers that go in: “… go in.” stands behind it.
     Rules that remember get s: all numbers sent before, and w: those of them that went in. The first number always goes in. */
  const KIND = ['numbers', 'odd numbers', 'even numbers'], kin = (n, k) => !k || n % 2 === k % 2, table = (k, kind) => `${KIND[kind || 0]} from the ${k} times table`;
  const PLAIN = {
    any: [() => true, () => 'every number'],
    pack: [(n, k, kind) => n % k === 0 && kin(n, kind), (k, kind) => !kind && k === 2 ? 'even numbers' : table(k, kind)],
    odd: [n => n % 2 === 1, () => 'odd numbers'],
    end: [(n, d) => ones(n) === d, d => `numbers that end in ${d}`],
    begin: [(n, d) => S(n)[0] === S(d), d => `numbers that begin with ${d}`],
    has: [(n, d) => S(n).includes(S(d)), d => `numbers with ${an(d)} in them`],
    span: [(n, a, b, kind) => n >= a && n <= b && kin(n, kind), (a, b, kind) => KIND[kind || 0] + (a === 1 ? ` up to ${b}` : b === 99 ? ` from ${a} up` : ` from ${a} to ${b}`)],
    both: [(n, kind) => (n < 10 || tens(n) === ones(n)) && kin(n, kind), kind => `${KIND[kind || 0]} that read the same from both ends`],
    sum: [(n, t, kind) => tens(n) + ones(n) === t && kin(n, kind), (t, kind) => `${KIND[kind || 0]} whose digits add up to ${t}`],
    pair: [(n, a, b) => S(n).includes(S(a)) && S(n).includes(S(b)), (a, b) => `numbers with both ${an(a)} and ${an(b)} in them`],
    evens: [n => n > 9 && n % 2 === 0 && tens(n) % 2 === 0, () => 'numbers with two even digits'],
    twice: [n => n > 9 && ones(n) === 2 * tens(n), () => 'numbers with the second digit twice the first'],
    evenup: [n => n > 9 && n % 2 === 0 && ones(n) > tens(n), () => 'even numbers with the second digit more than the first'],
    only: [(n, k, b) => n % k === 0 && n <= b, (k, b) => { const l = ALL.filter(n => n % k === 0 && n <= b); return `only ${l.slice(0, -1).join(', ')} and ${last(l)}`; }],
    /* two odd digits and how they go on: which of up, alike, down go in */
    odds: [(n, up, alike, down) => n > 9 && n % 2 === 1 && tens(n) % 2 === 1 && !![up, alike, down][ones(n) > tens(n) ? 0 : ones(n) === tens(n) ? 1 : 2],
      (up, alike, down) => up && down && !alike ? 'two different odd digits' : 'two odd digits' + (up && alike && down ? '' : up && alike ? ', the second not less than the first' : alike && down ? ', the second not more than the first' : up ? ', the second more than the first' : down ? ', the second less than the first' : ', the same twice')],
    /* two digits g apart · way 1: only upwards, −1: only downwards, 0: either · kind 1: odd numbers, 2: even numbers, 0: both */
    apart: [(n, g, way, kind) => n > 9 && (way ? way * (ones(n) - tens(n)) === g : Math.abs(ones(n) - tens(n)) === g) && kin(n, kind), (g, way, kind) => `${KIND[kind || 0]} with ${way ? `the second digit ${g} ${way > 0 ? 'more' : 'less'} than the first` : `digits that are ${g} apart`}`],
    table: [(n, k, kind) => n % k === 0 && kin(n, kind), table],
    share: [(n, t, most) => t % n === 0 && n <= most, (t, most) => `groups up to ${most} that can share ${t} sweets evenly`],
    group: [(n, t) => n <= t, t => `groups of ${t} at most`],
    or: [(n, a, b) => plain(a, n) || plain(b, n), (a, b) => `${name(a)}, and ${name(b)}`]
  };
  const at = (n, w) => w === 'first' ? S(n)[0] : w === 'last' ? S(n).slice(-1) : S(n), BY = { last: 'the one sent before', first: 'the first one sent', all: 'all sent before' }, OF = { sent: 'the one sent before', in: 'the last one let in' };
  const MEMORY = {
    /* compared with: 'last' the number sent just before, 'all' every number sent, 'first' the first · g: at least so much more */
    more: [(n, s, w, by, g) => n >= (by === 'last' ? last(s) : by === 'first' ? s[0] : Math.max(...s)) + g, (by, g) => `numbers ${g > 1 ? `at least ${g} more` : 'more'} than ${BY[by]}`],
    /* dominoes · how: 'begin', 'end' or 'has' · which digit of that number: 'first', 'last' or 'any' · of: the number 'sent' before or the last one let 'in' */
    domino: [(n, s, w, how, which, of) => { const x = at(last(of === 'in' ? w : s), which); return how === 'begin' ? x.includes(S(n)[0]) : how === 'end' ? x.includes(S(n).slice(-1)) : [...S(n)].some(c => x.includes(c)); },
      (how, which, of) => `numbers ${{ begin: 'that begin with ', end: 'that end in ', has: 'that have ' }[how]}${which === 'any' ? 'a digit' : `the ${which} digit`} of ${OF[of]}`],
    /* hot and cold · all: nearer than every number before */
    warm: [(n, s, w, c, all) => { const d = Math.abs(n - c); return all ? s.every(x => d < Math.abs(x - c)) : d < Math.abs(last(s) - c); }, (c, all) => `numbers nearer to ${c} than ${all ? BY.all : BY.last}`],
    purse: [(n, s, w, t) => TR.sum(w) + n <= t, t => `numbers that keep the sum inside at ${t} or less`],
    two: [(n, s, w, t) => last(w) + n <= t, t => `numbers that make ${t} or less with ${OF.in}`]
  };
  const plain = (r, n) => PLAIN[r[0]][0](n, ...r.slice(1)), name = r => (PLAIN[r[0]] || MEMORY[r[0]])[1](...r.slice(1)), G = { ALL, PLAIN, MEMORY, name };
  /** The gate after these numbers: { s, w } → does n go in? */
  const step = (r, st, n) => PLAIN[r[0]] ? plain(r, n) : !st.s.length || MEMORY[r[0]][0](n, st.s, st.w, ...r.slice(1));
  const push = (st, n, y) => ({ s: st.s.concat(n), w: y ? st.w.concat(n) : st.w });
  const state = (r, seq) => { let st = { s: [], w: [] }; for (const n of seq) st = push(st, n, step(r, st, n)); return st; };
  /** What the gate does with these numbers, one after the other. */
  G.play = (r, seq) => { if (PLAIN[r[0]]) return seq.map(n => plain(r, n)); let st = { s: [], w: [] }; return seq.map(n => { const y = step(r, st, n); st = push(st, n, y); return y; }); };
  /** Does n go in after these numbers? */
  G.fits = (r, n, before) => step(r, PLAIN[r[0]] ? null : state(r, before || []), n);
  G.tell = r => cap(name(r)); G.says = r => `${cap(name(r))} ${r[0] === 'any' ? 'goes' : 'go'} in.`;
  /** The rules of a list that are true of these numbers. told: what the gate did with each. */
  G.live = (list, seq, told) => list.map((_, i) => i).filter(i => G.play(list[i], seq).every((y, j) => y === told[j]));
  const D = it => it.data, seqOf = (it, w) => D(it).given.concat(w ? w.sent : []), rule = it => D(it).list[D(it).k], told = (it, w) => G.play(rule(it), seqOf(it, w)), left = (it, w) => D(it).tests + (w.more || 0) - w.sent.length;
  const done = (it, w, n) => n !== null && !D(it).mem && seqOf(it, w).includes(n);      // it was sent already, and this gate doesn't remember

  /* ---------- which number tells? ---------- */
  /** What these rules say to every number that could be sent now, sorted by their answers: { '0110': [numbers] }. The answers of a gate that remembers hang on what it saw. */
  G.kinds = function (d, seq, live) { const st = d.mem ? live.map(i => state(d.list[i], seq)) : null, o = {}; for (const n of ALL) { if (!d.mem && seq.includes(n)) continue; const k = live.map((i, j) => step(d.list[i], st && st[j], n) ? 1 : 0).join(''); (o[k] = o[k] || []).push(n); } return o; };
  const middle = l => l[(l.length - 1) >> 1], half = k => Math.abs([...k].filter(c => c === '1').length * 2 - k.length), dull = k => !k.includes('1') || !k.includes('0');
  /** The numbers worth thinking about: of every kind one (a gate that remembers: three, because each one changes what comes next), those that split the rules best first. */
  function worthwhile(d, seq, live, deep) { const o = G.kinds(d, seq, live), l = []; for (const k of Object.keys(o).sort((a, b) => half(a) - half(b))) { if (dull(k) && !(d.mem && deep)) continue; const x = o[k]; for (const n of d.mem ? [...new Set([middle(x), x[0], last(x)])] : [middle(x)]) l.push([k, n]); } return l; }
  /** A way to settle it in at most `most` numbers, whatever the gate is: { n, 1: what to do after a yes, 0: after a no }, {} if one rule is left, null if there is none. */
  G.plan = function (d, seq, live, most) {
    if (live.length < 2) return {}; if (most < 1 || live.length > 2 ** most) return null;
    for (const [k, n] of worthwhile(d, seq, live, most > 1)) { const part = v => live.filter((_, j) => k[j] === v), more = seq.concat(n), yes = part('1'), no = part('0'), a = G.plan(d, more, yes, most - 1), b = a && G.plan(d, more, no, most - 1); if (b) return { n, 1: a, 0: b }; }
    return null;
  };
  /** Numbers after which only the gate's rule is left, as few as possible. */
  G.good = function (d, from) {
    const seq = (from || d.given).slice(), real = d.list[d.k], out = []; let live = G.live(d.list, seq, G.play(real, seq)), p = null;
    for (let m = 0; m < 5 && !p; m++) p = G.plan(d, seq, live, m); while (p && p.n) { const y = G.fits(real, p.n, seq.concat(out)); out.push(p.n); p = p[y ? 1 : 0]; }
    return p ? out : null;
  };
  /** One more number with which rule i and the gate do different things, after as few others as possible: [the others …, that number]. */
  G.apart = function (d, i, seq) {
    const near = l => l.slice().sort((a, b) => Math.min(...d.given.map(g => Math.abs(g - a))) - Math.min(...d.given.map(g => Math.abs(g - b))))[Math.min(1, l.length - 1)], tell = q => { const o = G.kinds(d, q, [i, d.k]), l = (o['10'] || []).concat(o['01'] || []); return l.length ? near(l) : null; }, one = tell(seq); if (one !== null) return [one];
    const o = G.kinds(d, seq, [i, d.k]), l = (o['00'] || []).concat(o['11'] || []).sort((a, b) => Math.abs(a - 40) - Math.abs(b - 40)); for (const n of l) { const m = tell(seq.concat(n)); if (m !== null) return [n, m]; } for (const a of l.slice(0, 12)) for (const b of l.slice(0, 12)) { const m = tell(seq.concat(a, b)); if (m !== null) return [a, b, m]; } return null;
  };

  /* ---------- how good was a test? ----------
     A number is worth as much as it splits the rules that are still possible, against the best number there was. Where the four rules can't be looked at yet, a library stands for what one might think of. */
  let book = null;
  function library() {
    if (book) return book; const L = [], put = (m, r) => L.push({ m, says: [false].concat(ALL.map(n => plain(r, n))) });
    put(1, ['pack', 2]); put(1, ['odd']); for (const k of [3, 4, 5, 6, 10, 11, 12, 15, 20]) put(k === 10 || k === 5 ? 1 : 0.6, ['pack', k]); for (let d = 0; d < 10; d++) { put(0.5, ['end', d]); if (d) put(0.3, ['begin', d]); put(0.4, ['has', d]); }
    for (let a = 5; a < 96; a += 5) { put(0.3, ['span', a, 99]); put(0.3, ['span', 1, a]); for (let b = a + 5; b < 96; b += 5) put(0.05, ['span', a, b]); } put(0.5, ['span', 1, 9]); put(0.5, ['span', 10, 99]); put(0.4, ['both']); put(0.4, ['any']); for (let t = 3; t < 16; t++) put(0.15, ['sum', t]); put(0.15, ['evens']); put(0.15, ['odds', 1, 1, 1]);
    return book = L;
  }
  function worth(it, w) {
    const d = D(it), res = [], y = told(it, w), split = (m, all) => all ? 2 * m / all * (1 - m / all) : 0, seq = d.given.slice(), four = !!(d.open || d.mem); let alive = four ? d.list.map((_, i) => i) : library().filter(q => d.given.every((n, i) => q.says[n] === y[i]));
    w.sent.forEach((n, i) => {
      const real = y[d.given.length + i], st = four && alive.map(q => PLAIN[d.list[q][0]] ? null : state(d.list[q], seq)), says = (q, j, m) => four ? step(d.list[q], st[j], m) : q.says[m], mass = q => four ? 1 : q.m, all = alive.reduce((s, q) => s + mass(q), 0), of = m => split(alive.reduce((s, q, j) => s + (says(q, j, m) ? mass(q) : 0), 0), all), best = Math.max(...ALL.map(of));
      if (!(w.plus || []).includes(i)) res.push(best > 0 ? Math.round(100 * of(n) / best) / 100 : four && alive.length > 1 ? 1 : 0);      // a gate that remembers: sometimes no number tells anything yet, so none was better
      alive = alive.filter((q, j) => says(q, j, n) === real); seq.push(n);
    });
    return res;
  }

  /* ---------- drawing ---------- */
  let view = { w: 336, h: 240 }; const c = (...l) => l.filter(Boolean).map(x => `${ID}-${x}`).join(' ');
  const EYES = {
    wait: `<circle class="${ID}-white" cx="58" cy="17" r="8"/><circle class="${ID}-white" cx="92" cy="17" r="8"/><circle class="${ID}-pupil" cx="54.500" cy="19" r="3.600"/><circle class="${ID}-pupil" cx="88.500" cy="19" r="3.600"/>`,
    yes: '<path d="M50 19q8-10 16 0M84 19q8-10 16 0"/>',
    no: `<path class="${ID}-white" d="M49 16h18a9 8 0 0 1-18 0zM83 16h18a9 8 0 0 1-18 0z"/><circle class="${ID}-pupil" cx="55" cy="19" r="3.200"/><circle class="${ID}-pupil" cx="89" cy="19" r="3.200"/>`
  };
  const LEAF = x => `<rect class="${ID}-door" x="${x}" y="30" width="47" height="92" rx="2"/><path class="${ID}-plank" d="M${x + 16} 31v90M${x + 31} 31v90M${x + 2} 50h43M${x + 2} 102h43"/>`;
  /** What hangs beside the gate: a bag of sweets, or a purse. Nobody sees how much is in it. */
  const EXTRA = {
    sweets: `<g class="${ID}-bag" transform="translate(141 74)"><path d="M-9-10C-19 0-21 24-13 32H13C21 24 19 0 9-10Z"/><path d="M-10-10H10M-9-10-13-18M9-10 13-18M0-10V-18"/><circle class="${ID}-sweet" cx="-6" cy="22" r="4.500"/><circle class="${ID}-sweet" cx="5" cy="23" r="4.500"/><circle class="${ID}-sweet" cx="0" cy="14" r="4.500"/></g>`,
    purse: `<g class="${ID}-bag" transform="translate(141 78)"><path d="M-15 0H15C19 8 18 24 12 28H-12C-18 24-19 8-15 0Z"/><path d="M-15 0C-13-12 13-12 15 0M-3-11a3 3 0 1 1 6 0"/><circle class="${ID}-sweet" cx="0" cy="13" r="5.500"/></g>`
  };
  /** The gate. It opens for a number that goes in and stays shut otherwise. */
  const gate = (mood, h, dress) => `<svg class="${ID}-gate" width="${Math.round(h * 150 / 130)}" height="${Math.round(h)}" viewBox="0 0 150 130" aria-hidden="true"><path class="${ID}-fence" d="M0 58h14M0 96h14M136 58h14M136 96h14"/>${mood === 'yes' ? `<rect class="${ID}-light" x="27" y="30" width="96" height="93"/><path class="${ID}-door" d="M27 30l15 9v88l-15-5zM123 30l-15 9v88l15-5z"/>` : LEAF(27) + LEAF(76) + `<path class="${ID}-lock" d="M66 72h18"/>`}<rect class="${ID}-post" x="14" y="28" width="13" height="96" rx="2"/><rect class="${ID}-post" x="123" y="28" width="13" height="96" rx="2"/><rect class="${ID}-beam" x="7" y="3" width="136" height="27" rx="9"/><g class="${ID}-eyes">${EYES[mood]}</g>${dress ? EXTRA[dress] : ''}</svg>`;
  const tag = y => `<b class="${c('tag', y ? 'in' : 'out')}">${y ? 'in' : 'out'}</b>`, TICK = `<svg class="${ID}-tick" viewBox="0 0 24 24" aria-hidden="true"><path d="m5 13 5 5L19 7"/></svg>`;
  /** One place on the tape. says: what a rule says about it: undefined, or true / false. */
  const cell = (n, y, says) => `<b class="${ID}-n num">${n}</b>${tag(y)}<i class="${ID}-says">${says === undefined ? '' : says === y ? TICK : `<em>${says ? 'in' : 'out'}</em>`}</i>`;
  function geometry(it, w, box) {
    const n = D(it).given.length + w.sent.length + Math.max(1, left(it, w)), W0 = Math.min(box.w, 480), rows = W0 / n < 33 ? 2 : 1, per = Math.ceil(n / rows), cw = Math.floor(Math.min(box.h > 430 ? 60 : 50, (W0 - 4) / per)), ch = box.h > 430 ? 38 : box.h < 215 ? 25 : 29, tape = rows * (ch + 35) + 6, W1 = Math.min(W0, 400) - 4, k = (D(it).dress ? BAG : 1) * 150 / 130, gh = Math.round(TR.clamp(box.h - tape - 40, 60, Math.min(220, Math.max(W1 / (k + 0.62), (W1 - 104) / k))));      // while somebody types, the card and the gate with its bag stand side by side
    return { rows, per, cw, ch, W0, gh, card: Math.round(TR.clamp(gh * 0.62, 50, 104)) };
  }
  /** v: { mood, card: the number on the card (null: nothing typed yet, undefined: no card), inside, cap, cls, says, wrong } */
  function scene(it, w, box, v) {
    const d = D(it), g = geometry(it, w, box), seq = seqOf(it, w), y = told(it, w), n = d.given.length, blanks = Math.max(1, left(it, w)), wide = Math.min(g.W0, 400);
    const cells = seq.map((x, i) => `<div class="${c('cell', i >= n && 'own', w.plus && w.plus.includes(i - n) && 'plus', v.wrong === i && 'wrong', w.fresh && i === seq.length - 1 && 'print')}" data-at="t${i}" style="width:${g.cw}px;--ch:${g.ch}px">${cell(x, y[i], v.says ? v.says[i] : undefined)}</div>`).concat(Array.from({ length: blanks }, (_, i) => `<div class="${c('cell', 'blank', !(left(it, w) > i && w.mode === 'test') && 'dim')}" ${i ? '' : 'data-at="more"'} style="width:${g.cw}px;--ch:${g.ch}px"></div>`));
    return `<div class="${ID}-board" style="width:${g.W0}px"><div class="${ID}-scene" data-at="gate" style="width:${wide}px;height:${g.gh}px">${front(d, v, g)}</div><p class="${c('cap', v.cls)}" data-at="cap"><span>${v.cap}</span></p><div class="${c('tape', d.mem && 'order')}" style="grid-template-columns:repeat(${g.per},${g.cw}px)">${cells.join('')}</div></div>`;
  }
  /** How much wider than the gate it is with what hangs beside it. */
  const BAG = 1.09;
  /** The gate and the card. The card stands on the left, or in the open gate. */
  function front(d, v, g) {
    const wide = Math.min(g.W0, 400), gw = Math.round(g.gh * 150 / 130), all = Math.round(gw * (d.dress ? BAG : 1)), on = v.card !== undefined, s = Math.round(g.card * (v.inside ? 0.72 : 1)), gx = Math.round(on ? wide - all - (wide - all - g.card) * 0.22 : (wide - gw) / 2), x = v.inside ? gx + (gw - s) / 2 : (wide - all - s) * 0.3, y = g.gh - s - (v.inside ? 8 : 5);
    return `<div class="${ID}-ground" style="top:${g.gh - 6}px"></div><div class="${ID}-stand" data-k="gate" style="left:${gx}px">${gate(v.mood, g.gh, d.dress)}</div>${on ? `<div class="${c('card', v.inside && 'inside', v.mood === 'no' && 'back', v.card === null && 'none', v.full && 'full' + v.full)}" data-k="card" style="left:${Math.round(x)}px;top:${Math.round(y)}px;width:${s}px;height:${s}px;font-size:${Math.round(s * 0.5)}px"><b class="num">${v.card === null ? '?' : v.card}</b></div>` : ''}`;
  }
  /** The same alone, for the run. */
  const moment = (it, w, v) => front(D(it), v, geometry(it, w, view)), mineOf = r => `<span class="${ID}-mine${G.tell(r).length > 40 ? ` ${ID}-small` : ''}">${quote(r)}</span>`, quote = r => `“${G.tell(r)}${/…$/.test(G.tell(r)) ? '' : '.'}”`;

  /** From the rules back to the gate, as long as numbers are left. */
  const again = (it, w) => left(it, w) > 0;
  /** After two misses: the number with which the rule that was chosen last is wrong. */
  function failed(it, w) {
    if (w.miss === undefined || w.miss === D(it).k) return null; const y = told(it, w), i = G.play(D(it).list[w.miss], seqOf(it, w)).findIndex((s, j) => s !== y[j]);
    return i < 0 ? null : { at: i, cap: `The chosen rule ${y[i] ? 'keeps the marked number out' : 'lets the marked number in'}.` };
  }
  let round = { id: null, work: null };                                  // the player's last numbers, for the explanation after two misses
  function plate(it, w, box) {
    view = box; const d = D(it), l = left(it, w), y = told(it, w);
    if (w.done || w.told) { const f = w.told ? failed(it, w) : null; return scene(it, w, box, { mood: 'yes', cap: f ? f.cap : d.win, cls: 'real', wrong: f ? f.at : -1, says: G.play(rule(it), seqOf(it, w)) }); }
    if (w.mode === 'ask') return scene(it, w, box, { mood: 'wait', cap: again(it, w) ? `<button class="key ${ID}-again" data-do="back">${w.out || l < 2 ? 'Send one more number' : 'Send more numbers'}</button>` : w.out && w.out.length ? 'One of the others.' : 'No numbers left.' });
    const seen = w.fresh ? last(y) : null;
    return scene(it, w, box, { mood: seen === null ? 'wait' : seen ? 'yes' : 'no', card: w.p, full: w.full, inside: seen === true, cap: l < 1 ? 'No numbers left. Tap Answer.' : `You can send <b>${l}</b>${w.sent.length ? ' more' : ''} ${l === 1 ? 'number' : 'numbers'}.` });
  }

  /* ---------- the lower part ---------- */
  const pad = w => { const none = w.p === null || w.fresh, h = NU.pad(w.p).replace('class="key" data-do="del"', `class="key ${ID}-erase" data-do="del"`).replace('</svg></button>', '</svg><small>Erase</small></button>'); return none ? h.replace('data-do="d0"', 'data-do="d0" disabled') : h; };      // there is no number nought
  function tools(it, w) {
    const d = D(it), size = s => s.length > 58 ? 'xl' : s.length > 38 ? 'long' : '';
    if (w.mode === 'ask') return `<div class="${ID}-list">${d.list.map((r, i) => `<button class="card-btn ${c('rule', size(G.tell(r)), w.out && w.out.includes(i) && 'was')}" data-do="r${i}" aria-pressed="${w.pick === i}">${G.tell(r)}</button>`).join('')}</div>`;
    const l = left(it, w), twice = done(it, w, w.p), blank = w.p === null || w.fresh;
    return `<div class="${ID}-build">${pad(w)}<div class="${ID}-foot"><span class="${ID}-hint">${l < 1 ? '' : d.mem ? w.fresh ? 'You can send the same one again.' : 'You can repeat a number.' : w.fresh ? 'Type the next number.' : twice ? 'This number was there already.' : blank ? 'Type a number from 1 to 99.' : ''}</span><button class="key ${ID}-send" data-do="send"${l < 1 || twice || w.p === null ? ' disabled' : ''}>Send</button></div></div>`;
  }

  const put = (w, o) => { const n = Object.assign({}, w, o); for (const k of ['fresh', 'fixed', 'full']) if (!(k in o)) delete n[k]; return n; };
  /** What lies there at the start is what the gate saw first: “every second one” is counted from there. */
  const mems = it => `This gate remembers. The ${D(it).given.length > 1 ? 'numbers' : 'number'} here ${D(it).given.length > 1 ? 'count' : 'counts'} as sent.`;
  const P = TR.place({
    id: 'guess.numbers', name: 'Guess my rule', world: 'numbers', version: 1, ruleFits: true, G, left, seqOf, told, done, library,
    how: 'The gate has a rule. Type a number from 1 to 99, send it, and see whether it goes in. “Answer” shows four rules. Choose the one that says exactly what goes in. As long as you have numbers left, you can go back and send them.',
    /** The question changes: testing first, then choosing. */
    ask: (it, w) => w.mode === 'ask' ? 'Which one says exactly what goes in?' : D(it).open && !w.sent.length ? `${D(it).mem ? mems(it) : D(it).dress === 'sweets' ? 'Each number is a group of children.' : 'What is its rule?'} ${D(it).mem ? 'Answer shows four rules.' : 'Tap Answer to see four rules, then come back.'}` : D(it).mem ? it.ask.replace('This gate remembers.', mems(it)) : it.ask,
    levels: ['Wider than it looks', 'Digits and borders', 'Where do they part?', 'Rules that look alike', 'It remembers', 'What does it remember?'],
    ideas: [], script: {}, controls: () => null,

    start: () => ({ p: null, sent: [], mode: 'test', pick: null }),
    plate, tools,
    toolsHeight: (it, v) => v.wide ? 148 : 158,
    tap(it, w, id) {
      const d = D(it), m = /^r(\d)$/.exec(id); if (w.done || w.told) return w;
      if (w.mode === 'ask') {
        if (id === 'back') return again(it, w) ? put(w, { mode: 'test' }) : w;
        if (!m || +m[1] >= d.list.length || w.pick === +m[1]) return w; return put(w, { pick: +m[1] });
      }
      if (id === 'main') return put(w, { mode: 'ask' });
      if (id === 'send') { if (left(it, w) < 1 || w.p === null || done(it, w, w.p)) return w; return put(w, { sent: w.sent.concat(w.p), fresh: true, fixed: true, mode: w.out ? 'ask' : 'test' }); }
      if (/^d\d$/.test(id) && !w.fresh && w.p > 9) return put(w, { full: w.full === 1 ? 2 : 1 });      // no room for a third digit: the card shakes
      const n = NU.padTap(w.p, !!w.fresh, id); return n === undefined || n === 0 || n === w.p && !w.fresh ? w : put(w, { p: n });
    },
    main(it, w) {
      if (w.mode === 'test') return { label: 'Answer', ready: w.sent.length > 0 || !!D(it).open, final: false, why: 'Send a number first.' };
      return { label: 'Check', ready: w.pick !== null, final: true, why: 'Choose a rule first.' };
    },
    value: (it, w) => w.pick,
    fill: (it, a) => ({ p: null, sent: D(it).good.slice(), mode: 'ask', pick: a }),
    judge: (it, a) => ({ right: a === D(it).k }),
    keys(it, w) {
      if (w.mode === 'ask') return { 1: 'r0', 2: 'r1', 3: 'r2', 4: 'r3', t: 'back' };
      return Object.assign(NU.padKeys(), { '+': 'send' });
    },

    run(it, a, w) {
      round = { id: it.recipe, work: w };
      const d = D(it), seq = seqOf(it, w), y = told(it, w), mine = d.list[a], says = G.play(mine, seq), steps = [], own = quote(mine), at = (i, ok) => ({ at: 't' + i, show: cell(seq[i], y[i], says[i]), ok, t: 'c' + i });
      steps.push({ at: 'cap', show: mineOf(mine), ok: true, t: 'cap' });
      const stop = says.findIndex((s, i) => s !== y[i]);
      if (a === d.k) {
        seq.forEach((_, i) => steps.push(at(i, true))); const others = G.live(d.list, seq, y).length - 1;
        steps.push({ at: 'gate', show: moment(it, w, { mood: 'yes' }), ok: true, t: 'end' }, { at: 'cap', show: `<span class="${ID}-real">${d.win}</span>`, ok: true, t: 'end' });
        const few = others || w.out || !d.good ? 0 : G.good(d).length; return { end: 'right', say: few && few < w.sent.length ? `That’s the rule. ${cap(num(few))} ${few > 1 ? 'numbers' : 'number'} can settle it.` : others ? `That’s the rule. But ${num(others)} ${others === 1 ? 'other fits' : 'others fit'} your numbers, too.` : w.sent.length ? 'That’s the rule, and your numbers leave no other.' : 'That’s the rule.', steps, work: put(w, { done: true }) };
      }
      const next = sent => round.work = put(w, { p: null, mode: 'ask', pick: a, out: (w.out || []).concat([a]), sent, more: sent.length - d.tests + 1 });      // exactly one more number, whatever was left
      if (stop >= 0) {
        for (let i = 0; i < stop; i++) steps.push(at(i, true)); steps.push(at(stop, false)); const long = own.length > 40;      // with the whole rule in it the line would get too long for large text
        return { end: 'breaks', say: long ? y[stop] ? `That rule keeps ${seq[stop]} out. But it went in.` : `That rule lets ${seq[stop]} in. But it stayed out.` : `${own} But ${seq[stop]} ${y[stop] ? 'went in' : 'stayed out'}.`, steps, work: next(w.sent) };
      }
      // it fits every number: one more shows the difference. A gate that remembers may need another one first; and after a 99, say, nothing may ever tell the two apart: then the app begins again behind the numbers of the start
      seq.forEach((_, i) => steps.push(at(i, true))); const way = G.apart(d, a, seq), anew = !way, l = way || G.apart(d, a, d.given), from = anew ? d.given : seq, sent = anew ? [] : w.sent, n = last(l), pass = l.slice(0, -1), before = from.concat(pass), real = G.fits(rule(it), n, before);
      pass.forEach((p, i) => { const inside = G.fits(rule(it), p, from.concat(pass.slice(0, i))); steps.push({ at: 'gate', show: moment(it, w, { mood: inside ? 'yes' : 'no', card: p, inside }), ok: true, t: 'p' + i }, { at: 'cap', show: `<span>${p} ${inside ? 'goes in' : 'stays out'} with both rules.</span>`, ok: true, t: 'p' + i }); });
      steps.push({ at: 'gate', show: moment(it, w, { mood: 'wait', card: n }), ok: true, t: 'try' }, { at: 'cap', show: `<span>${pass.length ? `And now ${n}.` : anew ? `Again from the start, and then ${n}.` : 'One more number.'}</span>`, ok: true, t: 'try' });
      steps.push({ at: 'gate', show: moment(it, w, { mood: real ? 'yes' : 'no', card: n, inside: real }), ok: true, t: 'end' }, { at: 'cap', show: mineOf(mine), ok: true, t: 'end' }, { at: 'more', show: cell(n, real, !real), ok: false, t: 'end' });
      return { end: 'breaks', say: anew ? `Again from the start: ${pass.length ? 'now ' : ''}${n} ${real ? 'goes in, and that rule says no' : 'stays out, and that rule says yes'}.` : `${w.sent.length ? 'Your numbers' : 'The numbers'} fit that rule. But ${n} ${real ? 'goes in as well' : 'stays out'}.`, steps, work: Object.assign(next(sent.concat(pass, [n])), { plus: (anew ? [] : w.plus || []).concat(pass.concat([n]).map((_, i) => sent.length + i)) }) };      // round.work is the same object
    },
    /** The player's own numbers stay. What they left open is settled by numbers of the app; then the right rule goes over all of them, and the number with which the chosen rule was wrong is marked. */
    tell(it, now) {
      const d = D(it), own = now && now.sent ? now : it.recipe && round.id === it.recipe ? round.work : null, rest = G.good(d, d.given.concat(own ? own.sent : [])), sent = own && rest ? own.sent : [], more = rest || G.good(d), w = { p: null, sent: sent.concat(more), mode: 'ask', pick: d.k, told: true, plus: (own && rest && own.plus || []).concat(own ? more.map((_, i) => sent.length + i) : []) };
      const miss = own ? own.told ? own.miss : own.pick : undefined; if (miss !== undefined && miss !== null && miss !== d.k) w.miss = miss;
      const seq = seqOf(it, w), y = told(it, w), n = d.given.length, f = failed(it, w), steps = seq.map((x, i) => ({ at: 't' + i, show: cell(x, y[i], y[i]), ok: true, t: i < n ? 'given' : 'g' + i })); steps.push({ at: 'cap', show: f ? `<span class="${ID}-real">${f.cap}</span>` : `<span class="${ID}-real${G.tell(rule(it)).length > 40 ? ` ${ID}-small` : ''}">${quote(rule(it))}</span>`, ok: true, t: 'end' });
      return { say: d.why, steps, work: w };
    },
    /** The first number this rule gets wrong. Without the player's work: once the good tests are made. */
    refuted(it, a, w) { if (a === D(it).k) return null; const work = w && w.sent ? w : P.fill(it, a), says = G.play(D(it).list[a], seqOf(it, work)), y = told(it, work), i = says.findIndex((s, j) => s !== y[j]); return i < 0 ? null : { at: 't' + i }; },
    why: it => D(it).why,
    tests: worth,
    words(it, w) {
      const y = told(it, w), l = seqOf(it, w).map((n, i) => `${n} ${y[i] ? 'in' : 'out'}`).join(', '), d = D(it), k = Math.max(0, left(it, w));
      return `Sent so far, in this order: ${l}. ` + (w.mode === 'ask' ? `The rules: ${d.list.map((r, i) => `${i + 1}, ${name(r)}`).join('; ')}.${w.pick === null ? '' : ` Chosen: ${w.pick + 1}.`}` : `${w.p === null ? 'No number typed yet.' : `Your number: ${w.p}.`} You can send ${num(k)} more.`);
    },
    /** A tape in the middle, a full one, the list without a choice, the list after a miss. */
    looks(it) {
      const d = D(it), all = Array.from({ length: d.tests }, (_, i) => d.good[i] || (i * 37 + 58) % 99 + 1);
      return [{ p: all[0], sent: all.slice(0, 1), mode: 'test', pick: null, fresh: true }, { p: last(all), sent: all, mode: 'test', pick: null, fresh: true }, { p: null, sent: all, mode: 'ask', pick: null }, { p: null, sent: all.concat([88]), plus: [all.length], mode: 'ask', pick: (d.k + 1) % 4, out: [(d.k + 1) % 4], more: 2 }];
    },
    thumb(it, box) {
      const d = it.data, seq = seqOf(it, P.fill(it, d.k)), y = G.play(rule(it), seq), side = v => seq.filter((_, i) => y[i] === v).slice(-3), col = (l, x, a) => l.map((n, i) => `<text x="${x}" y="${26 + i * 19}" text-anchor="${a}" font-size="17" font-weight="700">${n}</text>`).join('');
      return `<svg viewBox="0 0 160 72" width="${box.w}" height="${box.h}" aria-hidden="true">${col(side(false), 34, 'end')}<path d="M58 70V14q0-9 9-9h26q9 0 9 9v56" fill="none" stroke="currentColor" stroke-width="3"/><path d="M50 70h60" stroke="currentColor" stroke-width="2"/><path d="M69 42h20m-7-7 7 7-7 7" fill="none" stroke="currentColor" stroke-width="2.500" stroke-linecap="round" stroke-linejoin="round"/>${col(side(true), 126, 'start')}</svg>`;
    }
  });
})();
