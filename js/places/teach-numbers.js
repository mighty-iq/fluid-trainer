/* Teach the sorter, with numbers. The player knows a rule about numbers, the Sorter doesn't, and only a few numbers may be shown to it.
   data: { rule, cards: eight numbers, given: [places it has seen already], budget: how many the player may show, order: [steps] the order in which it thinks, deaf: true if it only looks at what goes in, why, talk: true if it says what it believes while the player is still choosing }
   answer: the places of the shown cards, sorted, without the given ones. Right is every set after which the Sorter's belief sorts the whole tray like the rule.

   The Sorter's ladder (`belief`): it goes through the steps in d.order, one after the other, and takes the first one in which some rule fits all it has seen. The steps stand on the screen, up to the one of the true rule.
   A border needs a number on each side and lies halfway between the two nearest ones. If several rules of one step fit, it takes one that is wrong. No idea is skipped in silence: one that would send all eight numbers in, or none, counts like any other.
   A tray is only dealt if no other rule of an earlier step, or of the same one, sorts it like the player's; and the stored answer leaves the Sorter with the player's rule in the player's words.
   Ideas: data/ideas/teach-numbers.js */
(function () {
  'use strict';
  const TR = globalThis.TR, ID = 'teach-numbers', NUM = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight'], num = n => NUM[n] || String(n), cap = s => s[0].toUpperCase() + s.slice(1), span = n => Array.from({ length: n }, (_, i) => i), f1 = x => String(Math.round(x * 10) / 10);
  const bits = n => { let c = 0; while (n) { n &= n - 1; c++; } return c; }, mask = l => l.reduce((m, i) => m | 1 << i, 0), clean = l => l.slice().sort((a, b) => a - b), list = m => { const l = []; for (let i = 0; m >> i; i++) if (m >> i & 1) l.push(i); return l; };

  /* ---------- rules ---------- */
  const dsum = n => Math.floor(n / 10) + n % 10, row = k => `${k}, ${2 * k}, ${3 * k} …`;
  /** “it is even and more than 20”, “it ends in 5 or is less than 10”. */
  const join = (p, w, q) => { const a = tell(p), b = tell(q).slice(3); return `${a} ${w} ${/^it is /.test(a) ? b.replace(/^is /, '') : b}`; };
  /** [test, words]: “it …”, a statement about one number. */
  const RULES = {
    more: [(n, a) => n > a, a => `it is more than ${a}`], less: [(n, a) => n < a, a => `it is less than ${a}`], even: [n => n % 2 === 0, () => 'it is even'], odd: [n => n % 2 === 1, () => 'it is odd'], row: [(n, k) => n % k === 0, k => `it is in the row ${row(k)}`], end: [(n, d) => n % 10 === d, d => `it ends in ${d}`],
    norow: [(n, k) => n % k !== 0, k => `it is not in the row ${row(k)}`], noend: [(n, d) => n % 10 !== d, d => `it doesn’t end in ${d}`], span: [(n, a, b) => n >= a && n <= b, (a, b) => `it is from ${a} to ${b}`], outer: [(n, a, b) => n < a || n > b, (a, b) => `it is less than ${a} or more than ${b}`],
    sum: [(n, t) => dsum(n) === t, t => `its digits add up to ${t}`], both: [(n, p, q) => fits(p, n) && fits(q, n), (p, q) => join(p, 'and', q)], either: [(n, p, q) => fits(p, n) || fits(q, n), (p, q) => join(p, 'or', q)]
  };
  const fits = (r, n) => RULES[r[0]][0](n, ...r.slice(1)), tell = r => RULES[r[0]][1](...r.slice(1));
  /** The step in which a rule comes to its mind. */
  const STEP = { more: 'border', less: 'border', even: 'parity', odd: 'parity', row: 'row', end: 'digit', norow: 'but', noend: 'but', span: 'two', outer: 'two', sum: 'sum', both: 'both', either: 'either' }, ORDER = ['border', 'parity', 'row', 'digit', 'but', 'two', 'sum', 'both', 'either'], stepOf = r => STEP[r[0]];
  const SAYS = { border: 'one border', parity: 'even or odd', row: 'a row like 3, 6, 9', digit: 'the last digit', but: 'one row or last digit stays out', two: 'two borders', sum: 'the digits make one sum', both: 'two of these at once', either: 'one or the other of two' };
  const ROWS = [3, 4, 5, 6, 7, 8, 9, 10], PLAIN = { parity: [['even'], ['odd']], row: ROWS.map(k => ['row', k]), digit: span(10).map(d => ['end', d]), but: ROWS.map(k => ['norow', k]).concat(span(10).map(d => ['noend', d])), sum: span(17).map(t => ['sum', t + 1]) }, PROPS = [...PLAIN.parity, ...PLAIN.row, ...PLAIN.digit];

  /* ---------- the Sorter's head ---------- */
  const memo = new Map(), key = d => JSON.stringify([d.rule, d.cards, d.order, !!d.deaf]);
  const extOf = (cards, r) => cards.reduce((m, n, i) => fits(r, n) ? m | 1 << i : m, 0);
  /** What can be worked out before anything is shown: the true sides, and the rules of the plain steps with what they do to this tray. */
  function base(d) { const k = key(d); if (memo.has(k)) return memo.get(k); const all = (1 << d.cards.length) - 1, B = { truth: extOf(d.cards, d.rule), all, step: stepOf(d.rule), plain: {} }; for (const s in PLAIN) B.plain[s] = PLAIN[s].map(r => ({ r, ext: extOf(d.cards, r) })); B.props = PROPS.map(r => ({ r, ext: extOf(d.cards, r) })); if (memo.size > 80) memo.clear(); memo.set(k, B); return B; }
  /** The border between these numbers: all of a on one side, all of b on the other; it lies halfway. Null if they are mixed. Gives the rule in which a goes in. */
  function border(a, b) { if (!a.length || !b.length) return null; const la = Math.min(...a), ha = Math.max(...a), lb = Math.min(...b), hb = Math.max(...b); return la > hb ? ['more', Math.floor((la + hb) / 2)] : ha < lb ? ['less', Math.ceil((ha + lb) / 2)] : null; }
  /** The rules of one step that fit what it has seen. ins, outs: the numbers; m, t: the same as masks (seen, and which of them went in). */
  function thinks(d, B, s, ins, outs, m, t) {
    const ok = x => (x.ext & m) === t, plain = B.plain[s]; if (plain) return plain.filter(ok);
    const out = [], add = r => { if (r) out.push({ r, ext: extOf(d.cards, r) }); };
    if (s === 'border') { if (!d.deaf) add(border(ins, outs)); }
    else if (s === 'two') { if (d.deaf) return out; const l = Math.min(...ins), h = Math.max(...ins), low = outs.filter(n => n < l), high = outs.filter(n => n > h); if (ins.length && low.length && high.length && low.length + high.length === outs.length) add(['span', Math.floor((Math.max(...low) + l) / 2) + 1, Math.ceil((Math.min(...high) + h) / 2) - 1]); const L = Math.min(...outs), H = Math.max(...outs), a = ins.filter(n => n < L), b = ins.filter(n => n > H); if (outs.length && a.length && b.length && a.length + b.length === ins.length) add(['outer', Math.ceil((Math.max(...a) + L) / 2), Math.floor((Math.min(...b) + H) / 2)]); }
    else if (s === 'both') { for (const p of B.props) { if ((p.ext & t) !== t) continue; const rest = outs.filter(n => fits(p.r, n)); if (!d.deaf) { const b = border(ins, rest); if (b) add(['both', p.r, b]); } for (const q of B.props) if (q !== p && B.props.indexOf(q) > B.props.indexOf(p) && ((p.ext & q.ext) & m) === t) add(['both', p.r, q.r]); } }
    else if (s === 'either') { for (const p of B.props) { if (p.ext & m & ~t) continue; const rest = ins.filter(n => !fits(p.r, n)); if (!d.deaf) { const b = border(rest, outs); if (b) add(['either', p.r, b]); } for (const q of B.props) if (B.props.indexOf(q) > B.props.indexOf(p) && ((p.ext | q.ext) & m) === t) add(['either', p.r, q.r]); } }
    return out;
  }
  /** What it believes after these cards (a mask, the given ones with it): { r, ext, step }, r: null if none of its ideas fits yet, or null as long as it has seen nothing that counts. */
  function belief(d, m0) {
    const B = base(d), m = d.deaf ? m0 & B.truth : m0, t = m & B.truth; if (!m) return null; const ins = list(t).map(i => d.cards[i]), outs = list(m & ~B.truth).map(i => d.cards[i]);
    for (const s of steps_(d)) { const l = thinks(d, B, s, ins, outs, m, t); if (!l.length) continue; const x = l.find(q => q.ext !== B.truth) || l[0]; return { r: x.r, ext: x.ext, step: s, truth: x.ext === B.truth }; }
    return { r: null, ext: outs.length && B.truth & ~m0 ? 0 : B.all, step: null, truth: false };      // no idea fits yet: whatever it saw last time, all of them
  }
  const steps_ = d => d.order.slice(0, d.order.indexOf(stepOf(d.rule)) + 1).filter(s => !d.deaf || s !== 'border' && s !== 'two');      // without what stays out there are no borders
  /** Another rule, of an earlier step or of the same one, that sorts the whole tray like the player's. */
  function double(d) { const x = Object.assign({}, d, { deaf: false }), B = base(d), all = side => list(side).map(i => d.cards[i]), own = stepOf(d.rule); for (const s of steps_(d)) for (const q of thinks(x, B, s, all(B.truth), all(B.all & ~B.truth), B.all, B.truth)) if (q.ext === B.truth && (s !== own || !(s === 'border' || s === 'two') && !(q.r[0] === d.rule[0] && (Array.isArray(d.rule[1]) ? TR.same(q.r[1], d.rule[1]) && (q.r[2] || [])[0] === (d.rule[2] || [])[0] : TR.same(q.r, d.rule))))) return tell(q.r); return null; }
  /** Does it know the player's rule? The same for every number from 1 to 99, whatever the words: “even and less than 39” is “even and less than 40”. */
  const NINETY = span(99).map(i => i + 1), exact = (d, m) => { const b = belief(d, m | mask(d.given || [])); return !!b && !!b.r && b.truth && NINETY.every(n => fits(b.r, n) === fits(d.rule, n)); };
  /** And in the player's own words? The stored answer always ends there. */
  const word = (d, m) => { const b = belief(d, m | mask(d.given || [])); return !!b && !!b.r && b.truth && tell(b.r) === tell(d.rule); };
  const given = d => mask(d.given || []), taught = (d, m) => { const b = belief(d, m | given(d)); return !!b && b.truth; };
  /** Tries every set of cards: { par, wins: the smallest sets that teach it, as masks, sets(k): the share of sets of k cards that do } or null. */
  function par(d) {
    const g = given(d), n = d.cards.length, good = []; let best = 99, wins = []; for (let m = 1; m < 1 << n; m++) { if (m & g) continue; if (!taught(d, m)) continue; good.push(m); const b = bits(m); if (b < best) { best = b; wins = []; } if (b === best) wins.push(m); }
    if (best > n) return null; const free = n - bits(g), choose = k => { let x = 1; for (let i = 0; i < k; i++) x = x * (free - i) / (i + 1); return x; }; return { par: best, wins, sets: k => good.filter(m => bits(m) === k).length / choose(k) };
  }
  const goes = (d, i) => fits(d.rule, d.cards[i]);

  /* ---------- drawing ---------- */
  let last = { w: 336, h: 300 };
  const FACE = {
    wait: '<circle cx="21" cy="24" r="6"/><circle cx="43" cy="24" r="6"/><path d="M26 39h12"/><circle class="p" cx="22" cy="26" r="2.300"/><circle class="p" cx="44" cy="26" r="2.300"/>',
    think: '<circle cx="21" cy="24" r="6"/><circle cx="43" cy="24" r="6"/><path d="M27 39q5-3 10 0"/><circle class="p" cx="23" cy="21" r="2.300"/><circle class="p" cx="45" cy="21" r="2.300"/>',
    sure: '<path d="M15 23h12a6 6 0 0 1-12 0ZM37 23h12a6 6 0 0 1-12 0ZM23 37q9 6 18-2"/>', oops: '<circle cx="21" cy="24" r="7"/><circle cx="43" cy="24" r="7"/><circle cx="32" cy="40" r="3.500"/><circle class="p" cx="21" cy="24" r="1.600"/><circle class="p" cx="43" cy="24" r="1.600"/>', glad: '<path d="M15 26q6-8 12 0M37 26q6-8 12 0M22 35q10 9 20 0"/>'
  };
  const head = mood => `<svg class="${ID}-head" width="58" height="48" viewBox="0 0 64 52" aria-hidden="true"><path d="M32 8V4"/><circle class="b" cx="32" cy="3.500" r="2.800"/><path class="s" d="M7 51V18q0-10 10-10h30q10 0 10 10v33Z"/>${FACE[mood]}</svg>`, TICK = '<path class="ok" d="m5 12 5 5 9-11"/>', BAR = '<circle class="out" cx="12" cy="12" r="8"/><path class="out" d="M6.500 17.500l11-11"/>';
  let G = 1;      // the size of the list of ideas: on a low screen it leaves the room to the rule and the bubble
  /** f: the size of the text; it gives way a little where a small screen has large text, but never below the plain size. The bubble has room for the longest thing it says in a round. */
  function layout(d, box, len) {
    const w = Math.floor(Math.min(box.w, 420)), gap = 7, cw = Math.floor((w - 3 * gap) / 4), at = f => { const ruleH = Math.round(20 * f * Math.ceil((tell(d.rule).length + 12) * 8 * f / w)) + 4, headH = Math.max(58, Math.round(15.5 * f * Math.ceil(Math.max(len || 0, tell(d.rule).length + 14) * 7 * f / (w - 92))) + 16); return { f, ruleH, headH, room: (box.h - ruleH - headH - 8 - gap) / 2 }; };
    const fs = TR.ui && TR.ui.fs || 1, low = fs > 1 ? 1 : 0.86; let f = fs, g = at(f); while (g.room < 46 && f > low) { f = Math.max(low, f - 0.04); g = at(f); } const ch = Math.floor(TR.clamp(g.room, 40, 64)); return { w, ruleH: g.ruleH, headH: g.headH, f: Math.round(f * 100) / 100, gap, cw, ch, H: g.ruleH + g.headH + 8 + 2 * ch + gap };
  }
  /** One card. o: { side: 'in' | 'out' | null } */
  const face = (d, i, o) => `<b class="num">${d.cards[i]}</b>${o.side ? `<svg class="${ID}-mark" width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">${o.side === 'in' ? TICK : BAR}</svg>` : ''}`;
  const cardOf = (d, g, i, o) => `<button class="${ID}-card${o.by ? ` ${ID}-${o.by}` : ''}" data-do="c${i}" data-at="c${i}" style="left:${(i % 4) * (g.cw + g.gap)}px;top:${(i >> 2) * (g.ch + g.gap)}px;width:${g.cw}px;height:${g.ch}px"${o.tap ? '' : ' tabindex="-1"'} aria-label="${o.by === 'you' ? 'Take back: ' : ''}${d.cards[i]}${o.side ? ', ' + (o.side === 'in' ? 'goes in' : 'stays out') : ''}">${face(d, i, o)}${o.tap && o.by === 'you' ? `<i class="${ID}-back" aria-hidden="true">×</i>` : ''}</button>`;
  const sorter = (mood, says) => `${head(mood)}<p class="${ID}-says"><span>${says}</span></p>`, dot = r => cap(tell(r)) + (/…$/.test(tell(r)) ? '' : '.'), GUESS = q => !q.b ? 'Nothing went in? So <b>nothing goes in.</b>' : q.ext ? 'All I saw goes in. So <b>all of them go in.</b>' : 'I have no idea yet. So <b>nothing goes in.</b>', bold = r => `<b>${dot(r)}</b>`, side = (d, i) => goes(d, i) ? 'in' : 'out', SEEN = n => n === 0 ? 'I know nothing yet. Show me!' : n === 1 ? 'I’ve seen one number.' : `I’ve seen ${num(n)} numbers.`;
  const pcs = (n, w) => `${num(n)} ${w || 'number'}${n === 1 ? '' : 's'}`;
  const enough = (d, n, m) => { const p = par(d), few = p ? p.par : n; if (!exact(d, m)) return 'Not quite your rule, but it sorts all eight like you.'; return n > few ? `It has your rule. ${cap(pcs(few))} would have done.` : `${cap(pcs(n))} ${n === 1 ? 'was' : 'were'} enough. It has your rule.`; };
  /** Why it believes that: what stands in its bubble after a miss. */
  const because = (d, b) => `“${dot(b.r)}” ${d.deaf ? 'It fits all that went in.' : b.step === 'border' && stepOf(d.rule) === 'border' ? 'That is halfway between the nearest two I saw.' : b.step === stepOf(d.rule) ? 'It fits as well, and it comes at the same time as yours.' : 'It fits all I saw, and it comes to my mind before yours.'}`;

  const P = TR.place({
    id: 'teach.numbers', name: 'Teach the sorter', world: 'numbers', version: 1, RULES, STEP, ORDER, SAYS, belief, taught, double, exact, par, base, extOf, fits, named: tell, mask, bits, list, stepOf, ROWS, PROPS, steps: steps_,
    how: 'You know the rule, the Sorter doesn’t. Tap a number to show it, tap again to take it back. The Sorter keeps the first idea below that fits all it has seen. A border lies halfway between the nearest two. Rows go from 3, 6, 9 to 10, 20, 30. If two ideas of one kind fit, it picks a wrong one. “Two of these” joins even, odd, a row, a last digit or one border. Only these eight numbers count.',
    levels: ['Where the border lies', 'In, out, in', 'The last digit', 'Another order', 'Two things at once', 'Near misses only'],
    ideas: [], script: {}, controls: () => null,

    /** given: the numbers shown · again: a try went wrong before · once: what was shown in that try, so that a number taken back is not held against anybody */
    start: () => ({ given: [] }),
    plate(it, w, box) {
      last = box; const d = it.data, n = w.given.length + d.given.length, all = w.done || w.told; let says, mood;
      if (all) { const b = belief(d, mask(w.given.concat(d.given))); says = !b || !b.r || exact(d, mask(w.given)) ? `${bold(d.rule)} I knew it.` : `${bold(b.r)} That sorts them all.`; mood = 'glad'; } else if (w.note === 'full') { says = `${cap(pcs(d.budget))}. That was the deal.`; mood = 'think'; } else if (d.talk && w.given.length > 1 && (belief(d, mask(w.given.concat(d.given))) || {}).r) { says = `${bold(belief(d, mask(w.given.concat(d.given))).r)} I’m sure.`; mood = 'sure'; } else if (w.said) { says = w.said; mood = 'wait'; } else if (d.given.length && !w.given.length) { const b = belief(d, given(d)); says = b && b.r ? `${bold(b.r)} I’m sure.` : SEEN(n); mood = b && b.r ? 'sure' : 'wait'; } else { says = SEEN(n); mood = 'wait'; }
      const g = layout(d, box, says.replace(/<[^>]+>/g, '').length); return `<div class="${ID}" style="width:${g.w}px;height:${g.H}px;--f:${g.f}"><div class="${ID}-rule" style="height:${g.ruleH}px"><span><small>It goes in if</small> <b>${tell(d.rule)}${/…$/.test(tell(d.rule)) ? '' : '.'}</b></span></div><div class="${ID}-who" data-at="who" style="height:${g.headH}px">${sorter(mood, says)}</div><div class="${ID}-tray" style="height:${2 * g.ch + g.gap}px">${d.cards.map((_, i) => { const on = w.given.includes(i), was = d.given.includes(i); return cardOf(d, g, i, { tap: !all && !was, side: on || was || all ? side(d, i) : null, by: on ? 'you' : was ? 'was' : all ? 'it' : null }); }).join('')}</div></div>`;
    },
    tools(it, w) { const d = it.data, left = d.budget - w.given.length, s = steps_(d); return `<div class="${ID}-tools" style="--g:${G}"><div class="${ID}-deal" aria-label="${left} more">${left === 0 ? `<span class="${ID}-hint">Tap a shown number to take it back</span>` : `${span(d.budget).map(i => `<i${i < w.given.length ? ` class="${ID}-used"` : ''}></i>`).join('')}<span>${pcs(left)}${w.given.length ? ' left' : ' to show'}</span>`}</div><p class="${ID}-order"><small>${d.deaf ? 'It only looks at what goes in. It tries' : s.length > 1 ? 'It tries, in this order' : 'It tries'}:</small> ${s.map((x, i) => `<span>${s.length > 1 ? `<i>${i + 1}</i> ` : ''}${SAYS[x]}</span>`).join(' ')}</p></div>`; },
    /** As many lines as the ideas need: each one stays whole, so a line is not always full. */
    toolsHeight: (it, v) => { const fs = TR.ui && TR.ui.fs || 1, f = v.wide ? 0.94 : v.h < 720 ? Math.min(fs, 1.06) : fs, W = Math.min(v.w, 560) - 4, s = it && it.data ? steps_(it.data) : [], deaf = it && it.data && it.data.deaf; let lines = 1; G = f; let x = (deaf ? 41 : 25) * 6.9 * f; if (x > W) { lines = 2; x -= W; } for (const q of s) { const w = (SAYS[q].length + 2.2) * 7.7 * f + 9; if (x + w > W) { lines++; x = 0; } x += w; } return (v.wide ? 32 : 38) + Math.ceil(lines * (v.wide ? 17 : 20 * f)); },
    tap(it, w, id) {
      const m = /^c(\d)$/.exec(id), i = m ? +m[1] : -1, d = it.data; if (i < 0 || i >= d.cards.length || d.given.includes(i) || w.done || w.told) return w; const keep = w.again ? { again: true, once: w.once } : {}; if (w.given.includes(i)) return Object.assign({ given: w.given.filter(x => x !== i) }, keep);
      if (w.given.length >= d.budget) return w.note === 'full' ? w : Object.assign({ given: w.given, note: 'full' }, keep); return Object.assign({ given: w.given.concat(i) }, keep);
    },
    main: (it, w) => ({ label: w.again ? 'Check again' : 'Check', ready: w.given.length > 0, final: true, why: 'Show it at least one number first.' }),
    value: (it, w) => clean(w.given), fill: (it, a) => ({ given: a.slice() }), same: (it, a, b) => TR.same(clean(a), clean(b)),
    judge: (it, a) => ({ right: a.length > 0 && a.length <= it.data.budget && taught(it.data, mask(a)) }),
    keys(it) { const k = {}; it.data.cards.forEach((_, i) => { k[i + 1] = 'c' + i; }); return k; },
    /** Which cards it sorts after Check, and where it goes wrong. Nothing seen that counts: nothing goes in. */
    sorting(it, a, w) { const d = it.data, m = mask(a) | given(d), b = belief(d, m), B = base(d), ext = b ? b.ext : 0, rest = span(d.cards.length).filter(i => !(m >> i & 1)), off = rest.filter(i => (ext ^ B.truth) >> i & 1), once = w && w.once || [], fresh = off.filter(i => !once.includes(i)), wrong = fresh.length ? fresh : off, good = rest.filter(i => !wrong.includes(i)); return { b, ext, rest, wrong: wrong.length ? wrong[0] : null, gone: !!off.length && !fresh.length, order: wrong.length ? good.slice(0, 2).concat(wrong[0]) : rest }; },
    run(it, a, w) {
      const d = it.data, q = this.sorting(it, a, w), right = this.judge(it, a).right, r = q.b && q.b.r, sure = r ? `${bold(r)} I’m sure.` : GUESS(q), steps = [{ at: 'who', show: sorter('think', 'Hmm …'), ok: true, t: 0 }, { at: 'who', show: sorter('sure', sure), ok: true, t: 1 }, { at: 'who', show: sorter('sure', sure), ok: true, t: 2 }];
      q.order.forEach((i, n) => steps.push({ at: 'c' + i, show: face(d, i, { side: q.ext >> i & 1 ? 'in' : 'out' }), ok: right || i !== q.wrong, t: 3 + n }));
      if (right) { const own = exact(d, mask(a)); steps.push({ at: 'who', show: sorter('glad', own ? `${bold(d.rule)} I knew it.` : `${bold(r)} That sorts them all.`), ok: true, t: 12 }); return { end: 'right', say: enough(d, a.length, mask(a)), steps, work: { given: a.slice(), done: true } }; }
      steps.splice(steps.length - 1, 0, { at: 'who', show: sorter('oops', r ? `${bold(r)} I’m … oh.` : 'Oh.'), ok: true, t: 3 + q.order.length - 1 });
      const text = r ? dot(r) : '', n = d.cards[q.wrong], io = goes(d, q.wrong) ? 'goes in' : 'stays out', long = `“${text}” But ${n} ${io}.`; return { end: 'breaks', say: q.gone ? 'It forgets a number that you take back. So this one goes wrong.' : !r ? `${!q.b ? 'It saw nothing that goes in.' : q.ext ? 'It saw nothing that stays out.' : 'None of its ideas fits yet.'} But ${n} ${io}.` : long.split(/\s+/).length > 14 || long.length > 62 ? `Its rule is wrong here: ${n} ${io}.` : long, steps, work: { given: w && w.given ? w.given.slice() : a.slice(), again: true, once: clean([...new Set((w && w.once || []).concat(a))]), said: r ? because(d, q.b) : !q.b ? 'I need at least one that goes in.' : q.ext ? 'I need one that stays out, too.' : 'What I saw fits none of my ideas yet.' } };
    },
    tell(it) {
      const d = it.data, a = it.answer.slice().sort((x, y) => goes(d, y) - goes(d, x)), steps = []; let t = 0;
      a.forEach((i, k) => { const b = belief(d, mask(a.slice(0, k + 1)) | given(d)), end = k === a.length - 1; steps.push({ at: 'c' + i, show: face(d, i, { side: side(d, i) }), ok: true, t }, { at: 'who', show: sorter(end ? 'sure' : 'think', b && b.r ? `<b>${end ? dot(b.r) : cap(tell(b.r)) + '?'}</b>` : 'So far, nothing.'), ok: true, t }); t++; });
      steps.push({ at: 'who', show: sorter('glad', `${bold(d.rule)} I knew it.`), ok: true, t }); return { say: d.why, steps, work: { given: clean(a), told: true } };
    },
    refuted(it, a, w) { if (this.judge(it, a).right) return null; const q = this.sorting(it, a, w); return q.wrong === null ? null : { at: 'c' + q.wrong }; },
    why: it => it.data.why,
    words(it, w) { const d = it.data, v = w.given; return `Your rule: it goes in if ${tell(d.rule)}. ${d.deaf ? 'The Sorter only looks at what goes in. ' : ''}It tries, in this order: ${steps_(d).map(s => SAYS[s]).join(', ')}. Numbers: ${d.cards.map((c, i) => `${c}${v.includes(i) || d.given.includes(i) ? goes(d, i) ? ', shown, goes in' : ', shown, stays out' : ''}`).join('; ')}. You may show ${num(d.budget - v.length)} more.`; },
    looks(it) { const d = it.data, l = span(8).filter(i => !d.given.includes(i)).slice(0, d.budget), b = belief(d, mask(l) | given(d)); return [{ given: l }, { given: l, note: 'full' }, { given: l.slice(0, 1), again: true, once: l }, { given: l, said: because(d, b && b.r ? b : { r: d.rule, step: 'x' }) }, { given: l, said: because(d, { r: ['either', ['row', 10], ['less', 48]], step: 'border' }) }]; },
    thumb(it, box) { const d = it.data, l = it.answer.concat(d.given).slice(0, 4), h = 68 / Math.max(2, l.length); return `<svg viewBox="0 0 160 72" width="${box.w}" height="${box.h}" aria-hidden="true">${l.map((i, k) => `<text x="66" y="${f1(2 + h * (k + 0.5) + Math.min(6, h * 0.3))}" text-anchor="end" font-size="${f1(Math.min(18, h))}" font-weight="700">${d.cards[i]}</text><g class="${ID}-mini" transform="translate(84 ${f1(2 + h * (k + 0.5) - 8)}) scale(.67)">${goes(d, i) ? TICK : BAR}</g>`).join('')}</svg>`; }
  });

  /* ---------- making a puzzle ---------- */
  /** o: { level, rule, cards: eight numbers, given: numbers it has seen, order, deaf, par: [fewest, most], more: cards allowed beyond the fewest, luck, want: (numbers shown, d) → true: what every smallest set has to hold, quick: (d, r) → places that somebody shows who only wants a yes, why } */
  P.build = function (r, o) {
    const no = w => { P.lastWhy = w; return null; }; if (!o.cards || o.cards.length !== 8 || new Set(o.cards).size < 8 || o.cards.some(n => n < 1 || n > 99)) return no('tray'); const cards = r.shuffle(o.cards), d = { rule: o.rule, cards, given: (o.given || []).map(n => cards.indexOf(n)), budget: 0, order: o.order || ORDER, why: '' }; if (o.deaf) d.deaf = true; if (d.given.includes(-1)) return no('given');
    const B = base(d); if (!B.truth || B.truth === B.all) return no('one side'); const twice = double(d); if (twice) return no('same: ' + twice);
    if (d.given.length && taught(d, 0)) return no('known'); const p = par(d); if (!p) return no('never'); if (p.par < o.par[0] || p.par > o.par[1]) return no('par ' + p.par); d.budget = p.par + (o.more || 0); const luck = p.sets(d.budget); if (luck > (o.luck || 0.25)) return no('luck'); if (o.level > 3) for (const x of [B.truth, B.all & ~B.truth]) { let a = 0, b = 0; for (let m = 1; m < 256; m++) if (!(m & ~x) && !(m & given(d)) && bits(m) === d.budget) { b++; if (taught(d, m)) a++; } if (b && a / b > 0.4) return no('one side is enough'); }      // whoever only shows what goes in, or only what stays out
    const nums = m => list(m).map(i => cards[i]); if (o.want && !p.wins.every(m => o.want(nums(m), d))) return no('want'); const own = p.wins.filter(m => word(d, m)); if (!own.length) return no('not in its own words');
    let trap = null; for (let t = 0; t < 6 && !trap; t++) { let q = o.quick(d, r); if (!q) break; q = clean([...new Set(q)].filter(i => !d.given.includes(i))).slice(0, d.budget); if (q.length && !taught(d, mask(q)) && (belief(d, mask(q) | given(d)) || {}).r) trap = q; } if (!trap) return no('trap');
    d.why = typeof o.why === 'string' ? o.why : o.why(d, nums(own[0])); if (d.why.split(/\s+/).length > 25) return no('why'); P.lastWhy = ''; return { ask: `Teach it your rule with ${o.more ? 'up to ' : ''}${pcs(d.budget)}.`, data: d, answer: clean(list(own[0])), trap: { move: 'settle', answer: trap }, d: TR.clamp(0.95 - luck * 2, 0.1, 0.95) };
  };
})();
