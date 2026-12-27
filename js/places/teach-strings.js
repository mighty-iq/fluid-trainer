/* Teach the sorter, with beads. The player knows a rule about rows, the Sorter doesn't, and only a few rows may be shown to it.
   data: { rule, cards: [row…] eight of them, budget: how many may be shown, habit: null | 'accident' | 'deaf', kinds: the kinds of beads on the tray, why, win, ask: true if it asks for a row that stays out, talk: true if it says what it believes while the player is still choosing }
   answer: the numbers of the shown cards, sorted. Right is every set after which the Sorter's belief sorts the whole tray like the rule.

   What the Sorter believes (`belief`): the lightest rule of its ladder that fits the rows it has seen; a rule as light as the true one comes first. That is what the "?" says, and no rule is left out: also one that all eight rows share.
   The ladder leaves out whatever In or out or this type holds back for measuring (P.ladder, `BARRED`), so the Sorter never says such a rule.
   The tray stays where it is: a shown row gets its tick or its bar on the spot, and after Check the Sorter puts its own marks on the others, one by one. Ideas: data/ideas/teach-strings.js */
(function () {
  'use strict';
  const TR = globalThis.TR, W = TR.worlds.strings, Y = W.yes, cap = W.cap, ID = 'teach-strings', f1 = x => String(Math.round(x * 10) / 10);
  const bits = n => { let c = 0; while (n) { n &= n - 1; c++; } return c; }, mask = l => l.reduce((m, i) => m | 1 << i, 0), clean = l => l.slice().sort((a, b) => a - b), list = m => { const l = []; for (let i = 0; m >> i; i++) if (m >> i & 1) l.push(i); return l; };
  const HABITS = {
    accident: { say: 'It takes two rows to change its mind.', quip: 'One says no? An accident.' },
    deaf: { say: 'It only looks at rows that go in.', quip: 'What stays out? Not my problem.' }
  };

  /* ---------- rules ---------- */
  /** Rules beside those of the world: [weight, test, sentence]. The last three are held back and never on the ladder of another puzzle. */
  const OWN = {
    clump: [3.2, (r, k) => W.runs([...r]).filter(q => q.v === k).length === 1, k => `there is ${W.an(k)}, and all ${W.names(k)} stand together`],
    pairgap: [4, (r, k, n) => { const l = W.places(r, k); return l.length === 2 && l[1] - l[0] - 1 === n; }, (k, n) => `there are exactly two ${W.names(k)}, ${n ? `with ${n === 1 ? 'one bead' : W.num(n) + ' beads'} between them` : 'side by side'}`],
    atedge: [5, (r, k) => r[0] === k || r[r.length - 1] === k, k => `it begins or ends with ${W.an(k)}`],
    growing: [6, r => W.runs([...r]).every((q, i, l) => !i || q.n > l[i - 1].n), () => 'every group is bigger than the one before'],
    seconds: [4.5, (r, k) => [...r].every((c, i) => i % 2 || c === k), k => `every second one, from the first on, is ${W.an(k)}`],
    filled: [4, r => [...r].some((c, i) => i && i < r.length - 1 && r[i - 1] === r[i + 1] && c !== r[i - 1]), () => 'one bead stands between two alike ones of another kind'],
    face: [4, r => r.includes('>') && r.lastIndexOf('<') > r.indexOf('>'), () => 'two fish look at each other, near or far']
  };
  const fits = (r, row) => r[0] in OWN ? OWN[r[0]][1](row, ...r.slice(1)) : Y.fits(r, row), tell = r => (r[0] in OWN ? OWN[r[0]][2](...r.slice(1)) : Y.tell(r)).replace(/fish that looks? /g, 'fish facing '), HEAVY = { frame: 4.5, after: 4 }, weight = r => r[0] in OWN ? OWN[r[0]][0] : HEAVY[r[0]] || Y.weight(r);
  const USED = ['has', 'begins', 'ends', 'all', 'none', 'len', 'long', 'short', 'alike', 'once', 'again', 'touch', 'calm', 'least', 'exact', 'few', 'twin', 'bothends', 'nobegin', 'noend', 'unlike', 'at', 'atend', 'mid', 'both', 'twofirst', 'twolast', 'mirror', 'next', 'beside', 'frame', 'after', 'before', 'near', 'firstagain', 'lastbefore'], BARRED = ['sandwich', 'nosandwich', 'oddplace', 'evenplace', 'seconds', 'filled', 'face', 'left', 'even', 'odd'], LAD = {};
  /** The ladder in words, stretch by stretch: [the rules in it, what the screen says]. The screen shows them down to those as simple as the true rule. */
  const STEPS = [['has', 'which bead is there'], ['begins', 'how it begins'], ['all', 'all alike'], ['len', 'how long'], ['ends', 'how it ends'], ['none', 'what is missing'], ['alike touch short long', 'two alike, longer, shorter'], ['once least twin', 'how many'], ['unlike again calm nobegin noend bothends at exact both', 'where, how many exactly'], ['twofirst twolast mirror mid atend few next beside', 'neighbours, the middle'], ['clump firstagain lastbefore', 'a kind together'], ['after before near pairgap', 'every one of a kind'], ['frame atedge', 'both ends at once'], ['growing', 'groups']].map(([l, t]) => [l.split(' '), t]);
  const stepOf = r => STEPS.findIndex(s => s[0].includes(r[0])), lightest = {}, order = d => { const w = weight(d.rule); return STEPS.filter(([l]) => l.some(k => (lightest[k] = lightest[k] || weight([k, 'o', 'x'])) <= w)).map(s => s[1]); };
  /** Every rule the Sorter may think of, light ones first. */
  function ladder(kinds) {
    if (LAD[kinds]) return LAD[kinds]; const l = Y.library(kinds, [2, 3, 4, 5]).filter(q => !q.odd && USED.includes(q.r[0]) && !BARRED.includes(q.r[0]) && !Y.held(q.r) && !(q.r[0] === 'at' && q.r[1] > 2) && !(q.r[0] === 'atend' && q.r[1] > 1) && !(q.r[0] === 'exact' && q.r[2] > 2) && !(q.r[0] === 'least' && q.r[2] > 3) && Y.tell(q.r)).map(q => q.r);
    for (const k of kinds) l.push(['clump', k], ['atedge', k], ...[0, 1, 2].map(n => ['pairgap', k, n])); l.push(['growing']); return LAD[kinds] = l.map((r, i) => ({ r, w: weight(r), i, key: JSON.stringify(r) })).sort((a, b) => a.w - b.w || stepOf(a.r) - stepOf(b.r) || a.i - b.i);
  }

  /* ---------- the Sorter's head ---------- */
  const memo = new Map();
  /** Every rule that could come before the true one or stand beside it, with the rows on which the two differ. No idea is skipped in silence: one that would send all eight rows in, or none (flat), counts like any other. Null if one of them sorts this tray like the true rule. */
  function rivals(d) {
    const key = JSON.stringify([d.rule, d.cards]); if (memo.has(key)) return memo.get(key); const all = (1 << d.cards.length) - 1, ext = r => { let m = 0; d.cards.forEach((c, i) => { if (fits(r, c)) m |= 1 << i; }); return m; }, truth = ext(d.rule), own = weight(d.rule), k = JSON.stringify(d.rule), l = []; let res = null;
    if (truth && truth !== all) { res = { truth, list: l }; for (const q of ladder(d.kinds)) { if (q.w > own) break; if (q.key === k) continue; const e = ext(q.r); if (e === truth) { res = null; break; } l.push({ r: q.r, w: q.w, diff: e ^ truth, flat: !e || e === all }); } }
    if (memo.size > 60) memo.clear(); memo.set(key, res); return res;
  }
  const seen = (d, R, m) => d.habit === 'deaf' ? m & R.truth : m, slack = d => d.habit === 'accident' ? 1 : 0;
  /** What it believes after these rows (a mask). Null before the first one that counts. */
  const belief = (d, m) => { const R = rivals(d), s = seen(d, R, m); if (!s) return null; const x = R.list.find(q => bits(q.diff & s) <= slack(d)); return x ? x.r : d.rule; };
  const taught = (d, m) => { const R = rivals(d), s = seen(d, R, m); return !!s && R.list.every(x => bits(x.diff & s) > slack(d)); };
  /** Tries every set of rows: { par, wins: the smallest sets that teach it, as masks, n: how many sets of that size there are } or null. */
  function par(d) {
    const R = rivals(d); if (!R) return null; const k = slack(d), diffs = [...new Set(R.list.map(x => seen(d, R, x.diff)))]; if (diffs.some(x => bits(x) <= k)) return null; let best = 99, wins = [];
    for (let m = 1; m < 1 << d.cards.length; m++) { const n = bits(m); if (n > best || !seen(d, R, m) || diffs.some(x => bits(x & m) <= k)) continue; if (n < best) { best = n; wins = []; } wins.push(m); }
    if (best > 8) return null; return { par: best, wins, sets: size => { let a = 0, b = 0; for (let m = 1; m < 1 << d.cards.length; m++) if (bits(m) === size) { b++; if (seen(d, R, m) && diffs.every(x => bits(x & m) > k)) a++; } return a / b; } };
  }
  const goes = (d, i) => fits(d.rule, d.cards[i]);

  /* ---------- drawing ---------- */
  let last = { w: 336, h: 300 };
  const FACE = {
    wait: '<circle cx="21" cy="24" r="6"/><circle cx="43" cy="24" r="6"/><path d="M26 39h12"/><circle class="p" cx="22" cy="26" r="2.300"/><circle class="p" cx="44" cy="26" r="2.300"/>',
    think: '<circle cx="21" cy="24" r="6"/><circle cx="43" cy="24" r="6"/><path d="M27 39q5-3 10 0"/><circle class="p" cx="23" cy="21" r="2.300"/><circle class="p" cx="45" cy="21" r="2.300"/>',
    sure: '<path d="M15 23h12a6 6 0 0 1-12 0ZM37 23h12a6 6 0 0 1-12 0ZM23 37q9 6 18-2"/>',
    oops: '<circle cx="21" cy="24" r="7"/><circle cx="43" cy="24" r="7"/><circle cx="32" cy="40" r="3.500"/><circle class="p" cx="21" cy="24" r="1.600"/><circle class="p" cx="43" cy="24" r="1.600"/>',
    glad: '<path d="M15 26q6-8 12 0M37 26q6-8 12 0M22 35q10 9 20 0"/>'
  };
  const head = mood => `<svg class="${ID}-head" width="58" height="48" viewBox="0 0 64 52" aria-hidden="true"><path d="M32 8V4"/><circle class="b" cx="32" cy="3.500" r="2.800"/><path class="s" d="M7 51V18q0-10 10-10h30q10 0 10 10v33Z"/>${FACE[mood]}</svg>`;
  const TICK = '<path class="ok" d="m5 12 5 5 9-11"/>', BAR = '<circle class="out" cx="12" cy="12" r="8"/><path class="out" d="M6.500 17.500l11-11"/>';
  const ruleOf = (d, w) => (tell(d.rule).length + 9) * 7.700 > w ? 40 : 22;
  /** The order in which it thinks: how many lines of 17 px it takes (each idea stays whole), and whether they fit: every row of the tray keeps its 40 px. Where they don't, the "?" says it. */
  const LINE = 17, inLines = (d, w) => { let n = 1, x = 26 * 6.3; for (const t of order(d)) { const q = (t.length + 2) * 6.9 + 8; if (x + q > w) { n++; x = 0; } x += q; } return n; }, base = d => d.habit ? 56 : 34;
  const toolsOf = (d, v) => { const h = base(d) + 4 + LINE * inLines(d, v.w), free = v.wide ? 146 : v.h - 166 - Math.round(44 * ((TR.ui && TR.ui.fs || 1) - 1)) - (ruleOf(d, Math.min(v.w, 440)) + 60 + 4 * 40 + 15); return h <= free ? h : base(d); };
  function layout(d, box) { const w = Math.floor(Math.min(box.w, 440)), ruleH = ruleOf(d, w), headH = 54, gap = 5, ch = Math.floor(TR.clamp((box.h - ruleH - headH - 6 - gap * 3) / 4, 40, 58)), cw = Math.floor((w - gap) / 2), p = Math.min(28, Math.floor((cw - 32) / 5)); return { w, ruleH, headH, gap, ch, cw, p, d: Math.min(p - 2, ch - 14), H: ruleH + headH + 6 + ch * 4 + gap * 3 }; }
  /** One card. o: { side: 'in' | 'out' | null, by: 'you' | 'it', bad, no: the Sorter's mark was wrong } */
  const face = (d, g, i, o) => { const mark = o.side ? `<svg class="${ID}-mark" width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">${o.side === 'in' ? TICK : BAR}</svg>` : ''; return `${W.svg(g.p * 5 + 2, g.ch - 4, W.beads(d.cards[i], { p: g.p, d: g.d, x: (5 - d.cards[i].length) * g.p / 2, y: (g.ch - 4) / 2 }))}${mark}`; };
  const cardOf = (d, g, i, o) => { const s = `left:${(i % 2) * (g.cw + g.gap)}px;top:${(i >> 1) * (g.ch + g.gap)}px;width:${g.cw}px;height:${g.ch}px`, c = `${ID}-card${o.by ? ` ${ID}-${o.by}` : ''}${o.key ? ` ${ID}-key` : ''}`; return `<button class="${c}" data-do="c${i}" data-at="c${i}" style="${s}"${o.tap ? '' : ' tabindex="-1"'} aria-label="${o.by === 'you' ? 'Take back: ' : ''}${W.say(d.cards[i])}${o.side ? ', ' + (o.side === 'in' ? 'goes in' : 'stays out') : ''}">${face(d, g, i, o)}</button>`; };
  const sorter = (mood, says) => `${head(mood)}<p class="${ID}-says"><span>${says}</span></p>`, bold = r => `<b>${cap(tell(r))}.</b>`, side = (d, i) => goes(d, i) ? 'in' : 'out';
  const SEEN = n => n === 0 ? 'I know nothing yet. Show me!' : n === 1 ? 'I’ve seen one row.' : `I’ve seen ${W.num(n)} rows.`;
  function because(d, q) {
    const w = weight(q.b), said = `“${cap(tell(q.b))}.”`; if (d.habit === 'accident' && q.shown.some(i => fits(q.b, d.cards[i]) !== goes(d, i))) return `${said} One row said no. An accident!`; if (d.habit === 'deaf') return q.shown.some(i => goes(d, i)) ? `${said} It fits all that went in.` : `${said} No row went in, so I guessed.`;
    return w < weight(d.rule) ? `${said} That fits your rows, and it’s simpler than yours.` : `${said} That fits your rows, too.`;
  }
  const enough = (d, n) => { const p = par(d), few = p ? p.par : n, rows = k => k === 1 ? 'One row' : cap(W.num(k)) + ' rows'; return n > few ? `It has your rule. ${rows(few)} would have done.` : `${rows(n)} ${n === 1 ? 'was' : 'were'} enough. It has your rule.`; };

  const P = TR.place({
    id: 'teach.strings', name: 'Teach the sorter', world: 'beads', version: 1, again: 'Swap a row, so that its idea breaks. Tap one to take it back.', HABITS, OWN, STEPS, order, ladder, rivals, belief, taught, par, fits, named: tell, weight, mask, bits, list,
    top: 10,
    how: 'Tap a row to show it, again to take it back. Tick: goes in. Bar: stays out. The Sorter tries its ideas in a fixed order and believes the first that fits all it has seen: which bead is there, how the row begins, whether all are alike, how long it is, how it ends, what is missing. Then how many, where, who stands beside whom. Groups come last. As simple as yours? Then it takes the other one. Only these eight count.',
    levels: ['Where, not only what', 'A Sorter with a habit', 'One too many', 'Almost the same rule', 'Two things at once', 'Groups that grow'],
    ideas: [], script: {}, controls: () => null,

    start: () => ({ given: [] }),
    plate(it, w, box) {
      last = box; const d = it.data, g = layout(d, box), n = w.given.length, all = w.done || w.told; let says, mood;
      if (all) { says = `${bold(d.rule)} I knew it.`; mood = 'glad'; } else if (w.note === 'full') { says = `${cap(W.num(d.budget))} ${d.budget > 1 ? 'rows' : 'row'}. That was the deal.`; mood = 'think'; } else if (d.talk && n) { says = `${bold(belief(d, mask(w.given)))} I’m sure.`; mood = 'sure'; } else { says = w.said || (d.ask && n && n < d.budget && w.given.every(i => goes(d, i)) ? 'And what stays out?' : SEEN(n)); mood = 'wait'; }
      return `<div class="${ID}" style="width:${g.w}px;height:${g.H}px"><div class="${ID}-rule" style="height:${g.ruleH}px"><span><small>Teach it:</small> <b>${cap(tell(d.rule))}.</b></span></div><div class="${ID}-who" data-at="who" style="height:${g.headH}px">${sorter(mood, says)}</div><div class="${ID}-tray" style="height:${g.ch * 4 + g.gap * 3}px">${d.cards.map((_, i) => { const on = w.given.includes(i); return cardOf(d, g, i, { tap: !all, side: on || all ? side(d, i) : null, by: on ? 'you' : all ? 'it' : null }); }).join('')}</div></div>`;
    },
    tools(it, w, box) { const d = it.data, left = d.budget - w.given.length; return `<div class="${ID}-tools"><div class="${ID}-deal" aria-label="${left} more">${Array.from({ length: d.budget }, (_, i) => `<i${i < w.given.length ? ` class="${ID}-used"` : ''}></i>`).join('')}<span>${left === 0 ? 'No rows left' : `${left} ${left === 1 ? 'row' : 'rows'}${w.given.length ? ' left' : ' to show'}`}</span></div>${d.habit ? `<p class="${ID}-habit"><small>Its habit:</small> ${HABITS[d.habit].say}</p>` : ''}${box && box.h < base(d) + LINE ? '' : `<p class="${ID}-order"><small>It tries, in this order:</small> ${order(d).map((t, i) => `<span><i>${i + 1}</i> ${t}</span>`).join(' ')}</p>`}</div>`; },
    toolsHeight: (it, v) => it && it.data ? toolsOf(it.data, v) : 34,
    tap(it, w, id) {
      const m = /^c(\d)$/.exec(id), i = m ? +m[1] : -1, d = it.data; if (i < 0 || i >= d.cards.length) return w; if (w.given.includes(i)) return { given: w.given.filter(x => x !== i) };
      if (w.given.length >= d.budget) return w.note === 'full' ? w : { given: w.given, note: 'full' }; return { given: w.given.concat(i) };
    },
    main: (it, w) => ({ label: 'Check', ready: w.given.length > 0, final: true, why: 'Show it at least one row first.' }),
    value: (it, w) => clean(w.given), fill: (it, a) => ({ given: a.slice() }), same: (it, a, b) => TR.same(clean(a), clean(b)),
    judge: (it, a) => ({ right: a.length > 0 && a.length <= it.data.budget && taught(it.data, mask(a)) }),
    keys(it) { const k = {}; it.data.cards.forEach((_, i) => { k[i + 1] = 'c' + i; }); return k; },
    /** Which rows it sorts after Check, and where it goes wrong. */
    sorting(it, a) { const d = it.data, b = belief(d, mask(a)) || rivals(d).list[0].r, rest = d.cards.map((_, i) => i).filter(i => !a.includes(i)), wrong = rest.filter(i => fits(b, d.cards[i]) !== goes(d, i)), good = rest.filter(i => !wrong.includes(i)); return { shown: a, b, rest, wrong: wrong.length ? wrong[0] : null, order: wrong.length ? good.slice(0, 2).concat(wrong[0]) : rest }; },
    run(it, a, w) {
      const d = it.data, g = layout(d, last), q = this.sorting(it, a), right = this.judge(it, a).right, odd = d.habit === 'accident' && a.some(i => fits(q.b, d.cards[i]) !== goes(d, i)) || d.habit === 'deaf' && a.some(i => !goes(d, i)), sure = `${bold(q.b)} ${odd ? HABITS[d.habit].quip : 'I’m sure.'}`, steps = [{ at: 'who', show: sorter('think', 'Hmm …'), ok: true, t: 0 }, { at: 'who', show: sorter('sure', sure), ok: true, t: 1 }, { at: 'who', show: sorter('sure', sure), ok: true, t: 2 }];
      q.order.forEach((i, n) => steps.push({ at: 'c' + i, show: face(d, g, i, { side: fits(q.b, d.cards[i]) ? 'in' : 'out' }), ok: right || i !== q.wrong, t: 3 + n }));
      if (right) { steps.push({ at: 'who', show: sorter('glad', `${bold(q.b)} I knew it.`), ok: true, t: 9 }); return { end: 'right', say: enough(d, a.length), steps, work: { given: a.slice(), done: true } }; }
      const rule = cap(tell(q.b)); steps.splice(steps.length - 1, 0, { at: 'who', show: sorter('oops', `${bold(q.b)} I’m … oh.`), ok: true, t: 3 + q.order.length - 1 });
      return { end: 'breaks', say: rule.split(' ').length > 9 ? `Its rule is wrong here: this one ${goes(d, q.wrong) ? 'goes in' : 'stays out'}.` : `“${rule}.” But this one ${goes(d, q.wrong) ? rule.split(' ').length > 8 ? 'goes in.' : 'goes in, too.' : 'stays out.'}`, steps, work: { given: w && w.given ? w.given.slice() : a.slice(), said: because(d, q) } };
    },
    tell(it) {
      const d = it.data, g = layout(d, last), a = it.answer.slice().sort((x, y) => goes(d, y) - goes(d, x)), steps = []; let t = 0;
      a.forEach((i, k) => { const b = belief(d, mask(a.slice(0, k + 1))), end = k === a.length - 1; steps.push({ at: 'c' + i, show: face(d, g, i, { side: side(d, i) }), ok: true, t }, { at: 'who', show: sorter(end ? 'sure' : 'think', b ? `<b>${cap(tell(b))}${end ? '.' : '?'}</b>` : 'So far, nothing.'), ok: true, t }); t++; });
      steps.push({ at: 'who', show: sorter('glad', `${bold(d.rule)} I knew it.`), ok: true, t }); return { say: d.why, steps, work: { given: clean(a), told: true } };
    },
    refuted(it, a) { if (this.judge(it, a).right) return null; const q = this.sorting(it, a); return q.wrong === null ? null : { at: 'c' + q.wrong }; },
    why: it => it.data.why,
    words(it, w) { const d = it.data, v = w.given; return `Your rule: ${tell(d.rule)}. ${d.habit ? 'Its habit: ' + HABITS[d.habit].say + ' ' : ''}It tries, in this order: ${order(d).join('; ')}. Rows: ${d.cards.map((c, i) => `${i + 1}, ${W.say(c)}${v.includes(i) ? goes(d, i) ? ', shown, goes in' : ', shown, stays out' : ''}`).join('; ')}. You may show ${W.num(d.budget - v.length)} more.`; },
    looks(it) { const d = it.data, l = d.cards.map((_, i) => i).slice(0, d.budget), q = ladder(d.kinds).map(x => x.r).sort((a, b) => tell(b).length - tell(a).length)[0]; return [{ given: l }, { given: l, note: 'full' }, { given: l, said: `“${cap(tell(q))}.” That fits your rows, and it’s simpler than yours.` }]; },
    thumb(it, box) { const d = it.data, l = it.answer.slice(0, 4), h = 68 / Math.max(2, l.length); return `<svg viewBox="0 0 160 72" width="${box.w}" height="${box.h}" aria-hidden="true">${l.map((i, k) => { const p = Math.min(22, h - 1); return W.beads(d.cards[i], { p, d: Math.min(p, h) - 3, x: 14, y: 2 + h * (k + 0.5) }) + `<g class="${ID}-mini" transform="translate(134 ${f1(2 + h * (k + 0.5) - 8)}) scale(.67)">${goes(d, i) ? TICK : BAR}</g>`; }).join('')}</svg>`; }
  });

  /* ---------- making a puzzle ---------- */
  const every = {}; /** All rows of these kinds from two to five beads (one bead too, if short). */
  const rows = (kinds, lo) => { const id = kinds + lo; if (every[id]) return every[id]; let l = [''], a = []; for (let i = 1; i <= 5; i++) { l = l.flatMap(r => [...kinds].map(k => r + k)); if (i >= lo) a = a.concat(l); } return every[id] = a; };
  P.rows = rows;
  /** o: { level, rule, kinds, ins: how many go in, lo: the shortest row, tray: (r, yes, no) → rows (else drawn, every length as often), habit, par: [fewest, most], more: rows allowed beyond the fewest, luck, want: (rows shown, d) → true: what every smallest set has to hold,
          quick: (d, r) → numbers of the rows that somebody shows who only wants a yes, rules: [fewest, most] simpler rules that have to be ruled out (that is what makes a height), belief: kinds of rules that this must lead to, why, bar: rules that may not sort as well } */
  P.build = function (r, o) {
    const no = w => { P.lastWhy = w; return null; }, all = rows(o.kinds, o.lo || 2), yes = [], out = []; for (const x of all) (fits(o.rule, x) ? yes : out).push(x);
    const draw = (l, n) => { const g = {}; for (const x of l) (g[x.length] = g[x.length] || []).push(x); const ls = Object.keys(g), res = []; for (let t = 0; res.length < n && t < 60; t++) { const x = r.pick(g[r.pick(ls)]); if (!res.includes(x)) res.push(x); } return res.length < n ? null : res; };
    let cards; if (o.tray) cards = o.tray(r, yes, out, draw); else { const a = draw(yes, o.ins || 4), b = draw(out, 8 - (o.ins || 4)); cards = a && b && a.concat(b); } if (!cards || cards.length !== 8 || new Set(cards).size < 8) return no('tray'); cards = r.shuffle(cards);
    const d = { rule: o.rule, cards, budget: 0, habit: o.habit || null, kinds: o.kinds, why: '' }, p = par(d); if (o.ask) d.ask = true; if (!p) return no('same'); { const n = rivals(d).list.filter(x => !x.flat).length * (o.habit === 'accident' ? 2 : 1); if (o.rules && (n < o.rules[0] || n > o.rules[1])) return no('rules ' + n); } if (p.par < o.par[0] || p.par > o.par[1]) return no('par ' + p.par); d.budget = p.par + (o.more || 0);
    const luck = p.sets(d.budget); if (luck > (o.luck || 0.25)) return no('luck'); const rowsOf = m => list(m).map(i => cards[i]); if (o.want && !p.wins.every(m => o.want(rowsOf(m), d))) return no('want');
    let trap = null; for (let t = 0; t < 8 && !trap; t++) { let q = o.quick(d, r); if (!q) break; q = clean([...new Set(q)]).slice(0, d.budget); if (!q.length || taught(d, mask(q))) continue; const b = belief(d, mask(q)); if (!b || o.belief && !o.belief.includes(b[0])) continue; if (cards.some((c, i) => !q.includes(i) && fits(b, c) !== fits(d.rule, c))) trap = q; } if (!trap) return no('trap');
    // the rows shown as the solution: at the first two heights one of them goes in, because everybody starts with such a row
    const withIn = p.wins.filter(m => rowsOf(m).some(x => fits(o.rule, x))); if (o.level < 3 && !withIn.length) return no('key'); const answer = clean(list(r.pick(withIn.length ? withIn : p.wins))); d.why = (typeof o.why === 'string' ? o.why : o.why(d, answer.map(i => cards[i]))) + ' Together the marked rows are enough.'; P.lastWhy = ''; return { ask: `Teach it your rule with ${d.budget > p.par ? 'up to ' : ''}${W.num(d.budget)} ${d.budget > 1 ? 'rows' : 'row'}.`, data: d, answer, trap: { move: 'settle', answer: trap }, d: TR.clamp(0.95 - luck * 2, 0.1, 0.95) };
  };
})();
