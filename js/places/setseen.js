/* Set or seen: a few animals in pots, each of them up or down. One does as it likes, every other one watches exactly one other and does the same, or always the opposite. Nobody says who watches whom.
   The tape shows runs that were only watched and runs in which a hand held somebody up or down. What will the others do in the next run?
   item.data = { who: [animals, from left to right], w: the wiring that is really there, free: how many do as they like (1 or 2),
                 tape: [{ s: [state of each, 1 = up], h: [who was held] }, …], hold: [[who, state], …] and see: [[who, state], …] in the next run, ask: [the others],
                 tests: how many the player may make (0: only look), now: [states] what they do while nobody is held, good: [tests that settle it], why, win,
                 easy: heights 1 to 4: nobody does the opposite, sure: everything can be known, and there is no key for "can't be known" (heights 1 to 3),
                 known: the tree is drawn (height 1), maybe: [who, a, b]: the tree is drawn but for one, who copies a or b (height 2), trees: [wiring, …]: it is one of these (heights 3 and 4), plays: a small tree that is tapped plays the earlier run and gets its red mark by itself (height 3), pair: both small trees lie on the stage (one guided puzzle) }
   wiring   w[i] = null (does as it likes) · [j, 0] does what j does · [j, 1] the opposite of j
   answer = [1 | 0 | '?', …] in the order of ask       '?': it can't be known, whatever one tries
   work   = { mode: 'test' | 'ask', x: who would be held | null, fed: [who was held, test by test], more: extra tests, m: [marks | null], s: which asked one is at hand, off: the marks that were wrong in the try before, new: the marks set since then, fresh: the last test is still on stage, won, fixed, k: the small tree that lies on the stage | null, c: [small trees that are crossed out], p: [those that have played], play: the one that plays now }

   What can be known: every wiring of this kind that fits all runs is worked out (at most 10,000 for five animals). Somebody is up (down) if that is so in all of them. */
(function () {
  'use strict';
  const TR = globalThis.TR, D = it => it.data, seq = n => Array.from({ length: n }, (_, i) => i), f1 = n => +n.toFixed(1), cap = s => s[0].toUpperCase() + s.slice(1);

  /* ---------- wirings ---------- */
  /** What everybody does: hold: { who: state }, free: { who: state } for those who do as they like. */
  function play(w, hold, free) {
    const s = Array(w.length).fill(null), go = i => { if (s[i] === null) { const x = w[i]; s[i] = hold[i] !== undefined ? hold[i] : !x ? free[i] : go(x[0]) ^ x[1]; } return s[i]; };
    for (let i = 0; i < w.length; i++) go(i); return s;
  }
  /** Nobody watches in a ring. */
  const ringless = w => w.every((_, i) => { const seen = new Set(), go = j => { if (seen.has(j)) return false; seen.add(j); const x = w[j], ok = !x || go(x[0]); seen.delete(j); return ok; }; return go(i); });
  /** Every wiring of this kind that fits these runs. */
  function fits(d, tape) {
    const like = w => tape.every(q => q.s.every((x, i) => q.h.includes(i) || !w[i] || x === (q.s[w[i][0]] ^ w[i][1]))); if (d.known) return [d.w]; if (d.trees) return d.trees.filter(like);
    if (d.maybe) { const [x, ...l] = d.maybe; return l.map(j => d.w.map((y, i) => i === x ? [j, 0] : y)).filter(like); }
    const n = d.who.length, out = [], opts = seq(n).map(i => {
      const runs = tape.filter(q => !q.h.includes(i)), l = []; for (let j = 0; j < n; j++) if (j !== i) for (const x of d.easy ? [0] : [0, 1]) if (runs.every(q => q.s[i] === (q.s[j] ^ x))) l.push([j, x]);
      return l;
    });
    const w = Array(n).fill(null), go = (i, free) => { if (free > d.free) return; if (i === n) { if (free === d.free && ringless(w)) out.push(w.slice()); return; } w[i] = null; go(i + 1, free + 1); for (const x of opts[i]) { w[i] = x; go(i + 1, free); } w[i] = null; };
    go(0, 0); return out;
  }
  const pairs = l => Object.fromEntries(l);
  /** Every way the next run can go: [{ w, s }], one for each fitting wiring and each thing the free ones could do. */
  function ways(d, tape) {
    const hold = pairs(d.hold), out = [];
    for (const w of fits(d, tape)) { const free = seq(w.length).filter(i => !w[i] && hold[i] === undefined); for (let m = 0; m < 1 << free.length; m++) { const s = play(w, hold, pairs(free.map((i, k) => [i, m >> k & 1]))); if (d.see.every(([i, v]) => s[i] === v)) out.push({ w, s }); } }
    return out;
  }
  const marksOf = (d, W) => !W.length ? [] : d.ask.map(i => { const a = W[0].s[i]; return W.every(x => x.s[i] === a) ? a : '?'; });
  const known = new WeakMap();
  /** What the tape of the player says about the next run: { W: the ways it can go, marks }. */
  function solve(d, fed) { let m = known.get(d); if (!m) known.set(d, m = {}); const k = (fed || []).join(); if (!m[k]) { const W = ways(d, tapeOf(d, fed)); m[k] = { W, marks: marksOf(d, W) }; } return m[k]; }
  /** How many different answers the tape still allows. */
  const possible = (d, fed) => new Set(solve(d, fed).W.map(x => d.ask.map(i => x.s[i]).join())).size;
  const freeNow = d => pairs(seq(d.who.length).filter(i => !d.w[i]).map(i => [i, d.now[i]]));
  /** The run that a test makes: this one is held the other way round than it is now. */
  const test = (d, i) => ({ s: play(d.w, { [i]: 1 - d.now[i] }, freeNow(d)), h: [i], own: true });
  const tapeOf = (d, fed) => d.tape.concat((fed || []).map(i => test(d, i)));
  const left = (d, w) => d.tests + (w.more || 0) - w.fed.length;
  /** Does this run stand on the tape already? */
  const there = (d, fed, i) => { const t = test(d, i); return tapeOf(d, fed).some(q => q.h.join() === t.h.join() && TR.same(q.s, t.s)); };

  /* ---------- words ---------- */
  const nm = (d, i) => 'the ' + d.who[i], and = l => l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' and ' + l[l.length - 1], names = (d, l) => and(l.map(i => nm(d, i))), pose = v => v ? 'up' : 'down';
  /** Did all of them stand alike whenever nobody was held? Then nobody can do the opposite, and the rule leaves it out. */
  const alike = d => { const l = d.tape.filter(q => !q.h.length); return l.length > 0 && l.every(q => q.s.every(x => x === q.s[0])); };
  /* "all the way up": nobody hangs in the air, and no two only copy each other */
  /* "The one on top does as it likes" stands there where in one of the trees on the screen the one on top is neither held nor seen */
  const freeTop = d => (d.trees || []).some(w => w.some((x, i) => !x && !d.hold.concat(d.see).some(q => q[0] === i)));
  const RULE = d => (d.easy || d.trees ? 'Everyone copies the one above.' + (d.easy ? freeTop(d) ? ' The one on top does as it likes.' : '' : alike(d) ? '' : ' Some always do the opposite.') : `${d.free > 1 ? 'Two are' : 'One is'} on top. Each of the others copies one animal, all the way up.${alike(d) ? '' : ' Some always do the opposite.'}`) + (d.trees ? ' It’s one of these:' : '');
  const rule = (d, L) => `<p class="setseen-rule" style="height:${L.text}px;font-size:${f1(13 * L.words)}px"><span>${RULE(d).replace('Some always do the opposite.', '<b>$&</b>')}</span></p>`;
  /** "A hand holds the owl down, the cat is up. What does the frog do?" */
  const question = d => { const [a, b] = d.hold, h = !b ? `A hand holds ${nm(d, a[0])} ${pose(a[1])}` : a[1] === b[1] ? `Hands hold ${names(d, [a[0], b[0]])} ${pose(a[1])}` : `Hands hold ${nm(d, a[0])} ${pose(a[1])} and ${nm(d, b[0])} ${pose(b[1])}`, t = h + d.see.map(([i, v]) => `, ${nm(d, i)} is ${pose(v)}`).join('') + '. ', q = d.ask.length > 1 ? 'What do the others do?' : `What does ${nm(d, d.ask[0])} do?`; return (t + q).length > 80 ? t + (d.ask.length > 1 ? 'The others?' : cap(nm(d, d.ask[0])) + '?') : t + q; };
  /** A tree in words. */
  const treeWords = (d, w) => `${cap(names(d, seq(w.length).filter(i => !w[i])))} on top` + w.map((x, i) => x ? `, ${nm(d, i)} ${x[1] ? 'always the opposite of' : 'copies'} ${nm(d, x[0])}` : '').join('');
  /** "The frog and the duck up, the owl down, the mouse can’t be known." */
  const sum = (d, a) => { const g = v => d.ask.filter((_, k) => a[k] === v), part = (v, t) => g(v).length ? `${names(d, g(v))} ${t}` : ''; return cap([part(1, 'up'), part(0, 'down'), part('?', 'can’t be known')].filter(Boolean).join(', ')) + '.'; };
  const NUM = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight'];

  /* ---------- the animals ---------- */
  const F = 'class="setseen-f"', K = 'class="setseen-k"', P = 'class="setseen-p"', N = 'class="setseen-n"';
  /** A head, 0 0 in the middle, about 30 wide. c: its colour, body: outline, more: what lies on it, e: where the eyes sit. */
  const HEAD = {
    cat: { c: 2, body: `<path ${F} d="M-13-4-14-17-5.500-12c3.500-1 7.500-1 11 0L14-17 13-4c2.500 9-3 15-13 15S-15.500 5-13-4Z"/>`, more: `<path ${N} d="M-1.500 3.500h3L0 5ZM-9 5l-7-1M-9 7.500l-6.500 1M9 5l7-1M9 7.500l6.500 1"/>`, e: [5.500, -2] },
    owl: { c: 4, body: `<path ${F} d="M-14-16c4 .5 7 2 9 4 3.500-1 6.500-1 10 0 2-2 5-3.500 9-4 .5 5 1.500 9 1.500 13C15.500 6 9 12 0 12S-15.500 6-15.500-3C-15.500-7-14.500-11-14-16Z"/>`, more: `<circle ${P} cx="-6" cy="-2.500" r="5.500"/><circle ${P} cx="6" cy="-2.500" r="5.500"/><path ${K} d="M-2 2h4L0 6.500Z"/>`, e: [6, -2.500] },
    frog: { c: 3, body: `<path ${F} d="M-13.500-6c-2.500-4 0-10 5-10 3 0 4.500 1.500 5.500 4h6c1-2.500 2.500-4 5.500-4 5 0 7.500 6 5 10C16.500-3 17 0 16.500 2.500 15.500 8.500 9 12 0 12S-15.500 8.500-16.500 2.500C-17 0-16.500-3-13.500-6Z"/>`, more: '', e: [8.300, -10] },
    mouse: { c: 1, body: `<circle ${F} cx="-10.500" cy="-9.500" r="7"/><circle ${F} cx="10.500" cy="-9.500" r="7"/><path ${F} d="M0-11c7 0 11.500 5 11.500 11 0 7-5.500 12-11.500 12S-11.500 7-11.500 0C-11.500-6-7-11 0-11Z"/>`, more: `<circle ${K} cx="0" cy="6" r="1.900"/><path ${N} d="M-6 6.500l-8 .5M6 6.500l8 .5"/>`, e: [4.500, -1.500] },
    bear: { c: 4, body: `<circle ${F} cx="-10.500" cy="-10.500" r="4.600"/><circle ${F} cx="10.500" cy="-10.500" r="4.600"/><circle ${F} cx="0" cy="-1" r="13.500"/>`, more: `<ellipse ${P} cx="0" cy="4.500" rx="6" ry="4.600"/><path ${K} d="M-2.300 2.200h4.600L0 5Z"/>`, e: [5.500, -3.500] },
    duck: { c: 3, body: `<path ${F} d="M-1-15c1.500-2 4-2.500 6-1.500-1 .5-1.500 1.500-1.500 2.500C9-12.500 13-8 13-2 13 6 7 12 0 12S-13 6-13-2C-13-9-8-14-1-15Z"/>`, more: `<path ${P} d="M-9 3c3-2.500 6-2.500 9-1.500C3 .5 6 .5 9 3 7 7.500 3.500 8.500 0 8.500S-7 7.500-9 3Z"/>`, e: [5, -4] },
    fox: { c: 2, body: `<path ${F} d="M-15-17-5.500-11h11L15-17l-.5 13C12 4 6 9 0 13-6 9-12 4-14.500-4Z"/>`, more: `<path ${P} d="M-14.500-3.500C-10-3-6 1-4.500 9.500-9 6.500-13 2-14.500-3.500ZM14.500-3.500C10-3 6 1 4.500 9.500 9 6.500 13 2 14.500-3.500Z"/><circle ${K} cx="0" cy="11" r="2.200"/>`, e: [5, -3.500] },
    pig: { c: 1, body: `<path ${F} d="M-13-6l-2-10 9 3c4-1.500 8-1.500 12 0l9-3-2 10c3 9-3 18-13 18S-16 3-13-6Z"/>`, more: `<ellipse ${P} cx="0" cy="4" rx="6" ry="4.500"/><path ${K} d="M-2.500 2.500v3M2.500 2.500v3" stroke-width="2"/>`, e: [6, -4] }
  };
  const HAND = 'M7 12.500V6.300a1.500 1.500 0 0 1 3 0V11V4.500a1.500 1.500 0 0 1 3 0V11V5.500a1.500 1.500 0 0 1 3 0V12.500l1.300-1.600a1.600 1.600 0 0 1 2.500 2L16.500 18.300C15.400 20 13.800 21 11.700 21 8.700 21 7 19 7 16Z', EYE = 'M2 12s3.600-6.500 10-6.500S22 12 22 12s-3.600 6.500-10 6.500S2 12 2 12Z';
  const SIGN = { 1: 'M-4.500 2.500 0-3 4.500 2.500', 0: 'M-4.500-2.500 0 3 4.500-2.500', '?': 'M-2.700-2.500c0-3.600 5.400-3.600 5.400 0 0 2-2.700 2.200-2.700 4M0 4.800v.1' };
  /** The head with its face. look: -1, 0, 1 to which side it looks, held: surprised, gone: only its back is seen. */
  const head = (k, o) => { const H = HEAD[k], [x, y] = H.e, g = (o.look || 0) * 1.700; return `${H.body}${H.more}${o.held ? `<circle class="setseen-eye" cx="${-x}" cy="${y}" r="3.700"/><circle class="setseen-eye" cx="${x}" cy="${y}" r="3.700"/><circle ${K} cx="${f1(-x + g)}" cy="${y}" r="1.300"/><circle ${K} cx="${f1(x + g)}" cy="${y}" r="1.300"/>` : `<circle ${K} cx="${f1(-x + g)}" cy="${y}" r="2"/><circle ${K} cx="${f1(x + g)}" cy="${y}" r="2"/>`}`; };

  /* ---------- where everybody stands ---------- */
  const UP = 29, LOW = 31, WIDE = 42;      // a pot with somebody in it: so much above its rim, below it, and across
  /** sh: null = side by side · { w, loose: [who, a, b] | null } = as a tree, everybody below the one it copies; `loose` stands below both that it may copy.
      Gives { s: size, x, y (the rims), cell, lines: [{ from, to, opp, loose }], stairs }. Where the levels don't fit one below the other, everybody gets a column of its own and the tree goes down like stairs. */
  function place(sh, n, W, H, o) {
    const [U, B, N] = o.node, name = o.name; if (!sh) { const s = Math.min(W / n / N, (H - name) / (U + B), o.most), y = (H - name - (U + B) * s) / 2 + U * s; return { s, cell: W / n, x: seq(n).map(i => (i + 0.5) * W / n), y: seq(n).map(() => y), lines: [] }; }
    const lo = sh.loose || null, X = lo ? lo[0] : -1, up = i => sh.w[i] ? sh.w[i][0] : null, kids = seq(n).map(() => []), tops = [], lv = Array(n).fill(0);
    seq(n).forEach(i => { if (i === X) return; if (up(i) === null) tops.push(i); else kids[up(i)].push(i); }); const deep = (i, k) => { lv[i] = k; kids[i].forEach(j => deep(j, k + 1)); }; tops.forEach(i => deep(i, 0));
    if (lo) { const [, a, b] = lo; lv[X] = Math.max(lv[a], lv[b]) + 1; if (up(a) !== null && up(a) === up(b)) { const p = up(a); kids[p] = [a, X, b].concat(kids[p].filter(i => i !== a && i !== b)); } else tops.push(X); }
    const L = Math.max(...lv) + 1, x = Array(n), cols = []; let u = 0; const walk = i => { const k = kids[i]; if (!k.length) { x[i] = u + 0.5; u++; return; } k.forEach(walk); x[i] = (x[k[0]] + x[k[k.length - 1]]) / 2; }; tops.forEach(walk);
    const stairs = i => { const k = kids[i], h = k.length >> 1; k.slice(0, h).forEach(stairs); cols.push(i); k.slice(h).forEach(stairs); }; tops.forEach(stairs);
    const s1 = Math.min(W / u / N, (H - (L - 1) * o.gap - L * name) / (L * (U + B)), o.most), s2 = Math.min(W / n / N, (H - name - (L - 1) * o.step) / (U + B), o.most), st = s1 < o.ok && s2 > s1, s = Math.max(st ? s2 : s1, 0.3), cell = st ? W / n : W / u, step = L > 1 ? Math.min((H - name - (U + B) * s) / (L - 1), (U + B) * s + name + o.far) : 0, y0 = (H - name - (U + B) * s - (L - 1) * step) / 2 + U * s;
    if (st) cols.forEach((i, k) => { x[i] = k + 0.5; }); return { s, cell, stairs: st, x: x.map(v => v * cell), y: lv.map(k => y0 + k * step), lines: sh.w.flatMap((q, i) => i === X ? lo.slice(1).map(j => ({ from: j, to: i, opp: 0, loose: true })) : q ? [{ from: q[0], to: i, opp: q[1] }] : []) };
  }
  let seen = { w: 336, h: 300 };      // run() gets no box: it draws as big as the plate did
  const scale = () => TR.ui && TR.ui.fs || 1;
  /** From top to bottom: the rule, the small trees, "Before:" with the tape, "Now:" with the stage. */
  function measure(d, box, more) {
    const fs = Math.min(scale(), 1.25), n = d.who.length, W = Math.min(box.w, 520), side = Math.round((W < 300 ? 42 : 50) * Math.min(fs, 1.12)), tick = 15, cw = (W - side - tick) / n, runs = d.tape.length + Math.max(d.tests, more || 0) + (d.tests ? 1 : 0), words = Math.min(fs, 1.15) * (box.h > 400 ? 1.14 : 1), text = Math.round(Math.ceil(RULE(d).length * 6.7 * words / (W * 0.97)) * 15.4 * words + 3);
    const cards = d.trees ? TR.clamp(Math.round(box.h * (box.h > 400 ? 0.27 : 0.21)), 52, 132) - (d.tests && box.h < 330 ? 12 : 0) : 0, head = Math.round(15 * fs), line = Math.round(16 * fs * (d.plays ? 1.9 : 1)) + (box.h > 340 ? 7 : 2), name = Math.round(13 * fs), rest = box.h - text - (cards ? cards + 6 : 0) - head - line - 5, rh = TR.clamp(rest * (d.easy ? 0.38 : 0.46) / runs, Math.min(17, (rest - 76) / runs), 34), stage = Math.round(TR.clamp(rest - rh * runs, 76, 430));
    return { W, side, tick, cw, rh: f1(rh), text, words, cards, head, line, name, nf: Math.min(12 * fs, cw / 3.3), stage, fs, runs, words_: cw >= 66 && rh >= 22, H: Math.round(text + (cards ? cards + 6 : 0) + head + runs * rh + 5 + line + stage) };
  }
  /** Where everybody stands in this scene. Where pots don't fit one below the other, the tree is made of tags: a head and a name. */
  function spots(d, sc, L) {
    const n = d.who.length; if (!sc.wires) return place(null, n, L.W, L.stage, { node: [UP, LOW, WIDE], name: L.name, most: 1.9 }); const sh = { w: sc.wires, loose: sc.loose }, A = place(sh, n, L.W, L.stage, { node: [UP, LOW, WIDE], name: L.name, most: 2.2, gap: sc.wires.some(x => x && x[1]) ? 21 : 12, far: 30, step: 999, ok: 0 }); if (A.s >= 0.85) return A;
    const B = place(sh, n, L.W, L.stage - 4, { node: [14, 14, 48], name: 0, most: 1.35, gap: 8, far: 24, step: 15, ok: 0.58 }); B.y = B.y.map(y => y + 2); B.wide = B.stairs ? B.cell : Math.min(B.cell - 4, 74 * Math.max(1, B.s)); B.hh = 14 * B.s;
    /* narrow tags on which "opposite" has to stand grow as high as the stage allows */
    if (B.wide < 47 && sc.wires.some(x => x && x[1])) { const lv = B.y.slice().sort((a, b) => a - b).filter((y, i, l) => !i || y - l[i - 1] > 1), n = lv.length, H = L.stage - 2, h = Math.min(19, B.stairs ? (H - (n - 1) * 10) / 2 : (H - (n - 1) * 9) / (2 * n)); if (h > B.hh) { const step = n > 1 ? Math.min((H - 2 * h) / (n - 1), 2 * h + 24) : 0, top = (H - (n - 1) * step) / 2 + 1; B.y = B.y.map(y => top + lv.findIndex(q => Math.abs(q - y) <= 1) * step); B.hh = h; } }
    return Object.assign(B, { tags: true });
  }

  /* ---------- drawing the stage ---------- */
  /** One line of the tree: from the pot above to the one below, dotted with a "?" where it is only possible, with ≠ where it means the opposite. */
  function lines(P, sc, L) {
    return P.lines.map(q => { const { from: a, to: b } = q, s = P.s, dir = Math.sign(P.x[b] - P.x[a]) || 0, v = sc.st[b], top = v === 1 ? UP : v === 0 ? 3 : 10, live = (sc.live || []).includes(b), t = P.tags, half = t ? P.wide / 2 : 0;
      const [x1, y1, x2, y2] = t ? P.stairs ? [P.x[a] + dir * half * 0.5, P.y[a] + P.hh, P.x[b] - dir * half, P.y[b]] : [P.x[a] + (q.loose ? dir * half : 0), P.y[a] + (q.loose ? 0 : P.hh), P.x[b] + (q.loose ? -dir * half * 0.3 : 0), P.y[b] - P.hh] : [P.x[a] + (q.loose ? dir * 13 * s : 0), P.y[a] + (q.loose ? 20 * s : LOW * s + L.name + 1), P.x[b] - (q.loose ? dir * 17 * s : 0), P.y[b] - (q.loose ? 3 : top) * s - 2], far = q.opp && P.cell < 100 ? 0.75 : 0.55, mx = x1 + (x2 - x1) * far, my = y1 + (y2 - y1) * far, r = t ? 6 : 7.5;
      return `<g class="setseen-wire${live ? ' setseen-live' : ''}${q.loose ? ' setseen-loose' : ''}"><path class="setseen-line" d="M${f1(x1)} ${f1(y1)}L${f1(x2)} ${f1(y2)}"/>${q.opp && !t ? word(mx, my, Math.min(11, P.cell / 6.2)) : q.loose ? `<circle cx="${f1(mx)}" cy="${f1(my)}" r="${r}"/><path class="setseen-may" transform="translate(${f1(mx)} ${f1(my)}) scale(${r / 7.5})" d="${SIGN['?']}"/>` : ''}</g>`; }).join('');
  }
  const word = (x, y, size) => `<g class="setseen-word"><rect x="${f1(x - 2.35 * size)}" y="${f1(y - 0.66 * size)}" width="${f1(4.7 * size)}" height="${f1(1.32 * size)}" rx="4"/><text x="${f1(x)}" y="${f1(y + 0.34 * size)}" text-anchor="middle" font-size="${size}">opposite</text></g>`;
  /** Somebody as a tag: on the left what it does, as on the tape or as marked, on the right its name. */
  function tag(d, sc, P, i) {
    const k = d.who[i], s = P.s, w = P.wide, v = sc.st[i], held = (sc.hold || {})[i] !== undefined, m = (sc.marks || {})[i], asked = m !== undefined, small = w < 47, u = Math.min(s, P.stairs || w < 66 ? 0.75 : 1.15), cx = -w / 2 + 14 * u, set = asked && m !== null, kind = sc.bad === i ? ' setseen-bad' : (sc.wrong || []).includes(i) ? ' setseen-wrong' : (sc.good || []).includes(i) ? ' setseen-good' : asked && (sc.sel === i || (sc.differ || []).includes(i)) ? ' setseen-sel' : asked ? ' setseen-asked' : '';
    const pic = asked && (v === null || v === '?' || set) ? `<circle class="setseen-badge setseen-ask${set ? ' setseen-set' : ''}" r="9.500"/><path class="setseen-mark${set ? ' setseen-set' : ''}" d="${SIGN[m === null ? '?' : m]}"/>` : `${v === 1 ? `<g transform="translate(${held ? 2 : 0} -1) scale(.62)">${HEAD[k].body}</g>` : ''}<path class="setseen-floor" d="M-10 10h20"/>${held ? `<g transform="translate(-15 -8) scale(.62)"><path class="setseen-hand" d="${HAND}"/></g>` : ''}`;
    /* on the right the name (a small head where there is no room for it); below it, inside the tag, "opposite", or "not" where that would be too small to read. On a narrow tag the word takes the whole width */
    const opp = !!(sc.wires[i] && sc.wires[i][1]), H = 2 * P.hh - 4, low = small && opp, room = low ? w - 5 : w - 28 * u - 5, x = P.x[i] + 13.5 * u, y = P.y[i], long = Math.min(9.5, H * 0.42, room / 4.5), say = long >= 6.5 ? 'opposite' : 'not', size = say === 'not' ? Math.min(9, H * 0.42, room / 1.7) : long, name = Math.min(12.5, (w - 28 * u) / 2.9, opp ? H * 0.52 : 99), both_ = name * 0.78 + size * 0.95 + Math.min(3, H * 0.1), base = opp ? y - both_ / 2 + name * 0.78 : y + 4, row = low ? -H / 2 + (H - size) * 0.48 : 0, u2 = low ? Math.min(u, (H - size) / 21) : u, hs = low ? Math.min(0.42, (H - size) / 30) : 0.42;
    return `<g class="setseen-c${HEAD[k].c}" data-who="${k}"><g data-k="b${i}" transform="translate(${f1(P.x[i])} ${f1(P.y[i])})"><rect class="setseen-pot setseen-tag${kind}" x="${f1(-w / 2)}" y="${f1(-P.hh)}" width="${f1(w)}" height="${f1(2 * P.hh)}" rx="7"/><g transform="translate(${f1(low ? -w / 4 : cx)} ${f1(row)}) scale(${f1(u2 * 100) / 100})">${pic}</g></g></g>${small ? `<g class="setseen-c${HEAD[k].c}" transform="translate(${f1(P.x[i] + w / 4)} ${f1(y + row)}) scale(${hs.toFixed(2)})">${head(k, {})}</g>` : ''}<text class="setseen-name${small ? ' setseen-gone' : ''}" x="${f1(x)}" y="${f1(base)}" text-anchor="middle" font-size="${f1(name)}">${k}</text>${opp ? `<text class="setseen-opp" x="${f1(low ? P.x[i] : x)}" y="${f1(low ? y + H / 2 - size * 0.2 : y + both_ / 2 - size * 0.2)}" text-anchor="middle" font-size="${f1(size)}">${say}</text>` : ''}`;
  }
  const half = L => Object.assign({}, L, { W: (L.W - 14) / 2 });
  /** Two trees that both fit, next to each other: everybody does what this tree says. */
  const pairOf = (d, W) => ({ pair: W.map(x => ({ differ: d.ask.filter(i => W[0].s[i] !== W[1].s[i]), wires: x.w, st: x.s, hold: pairs(d.hold), see: pairs(d.see), marks: pairs(d.ask.map(i => [i, x.s[i]])), good: [] })) });
  /** An earlier run as this tree would have it. -> { st, off: who does otherwise on the tape } */
  function replay(d, w, t) { const q = d.tape[t], s = play(w, pairs(q.h.map(i => [i, q.s[i]])), pairs(seq(w.length).filter(i => !w[i]).map(i => [i, q.s[i]]))); return { wires: w, st: s, hold: pairs(q.h.map(i => [i, q.s[i]])), see: {}, marks: {}, off: seq(w.length).filter(i => s[i] !== q.s[i]) }; }
  /** Everybody on stage. sc: { st: [1 | 0 | null: nobody knows], hold: { who: state }, see: { who: state }, marks: { who: mark | null }, sel, pick, wires: the tree | undefined: side by side, loose, live, good: [who came out as marked], bad: who didn't } */
  function stage(d, sc, L) {
    if (sc.pair) { const H = half(L), part = q => stage(d, q, H).replace(/^<svg [^>]*>|<\/svg>$/g, '').replace(/ data-k="[^"]*"/g, ''); return `<svg class="setseen-svg" width="${L.W}" height="${L.stage}" viewBox="0 0 ${L.W} ${L.stage}" aria-hidden="true">${part(sc.pair[0])}<path class="setseen-between" d="M${f1(L.W / 2)} 6V${f1(L.stage - 6)}"/><g transform="translate(${f1(L.W - H.W)} 0)">${part(sc.pair[1])}</g></svg>`; }
    const P = spots(d, sc, L); if (P.tags) return `<svg class="setseen-svg" width="${L.W}" height="${L.stage}" viewBox="0 0 ${L.W} ${L.stage}" aria-hidden="true">${lines(P, sc, L)}${d.who.map((_, i) => tag(d, sc, P, i)).join('')}</svg>`;
    const s = P.s, out = [], hold = sc.hold || {}, see = sc.see || {}, marks = sc.marks || {}, room = P.cell >= 62 * L.fs;
    d.who.forEach((k, i) => {
      const x = P.x[i], v = sc.st[i], held = hold[i] !== undefined, up = v === 1, y = P.y[i] + (up ? -10 : 10) * s, H = HEAD[k], asked = marks[i] !== undefined, mark = asked ? marks[i] : undefined, half = v === '?', is = !held && !asked && (v === 1 || v === 0);
      const pot = `<path class="setseen-pot${asked ? ' setseen-asked' : ''}${sc.sel === i || sc.pick === i || (sc.differ || []).includes(i) ? ' setseen-sel' : ''}${sc.bad === i ? ' setseen-bad' : (sc.wrong || []).includes(i) ? ' setseen-wrong' : (sc.good || []).includes(i) ? ' setseen-good' : ''}" d="M-16.500 0h33v6h-2.300l-2.700 25h-23L-14.200 6h-2.300Z"/><path class="setseen-rim" d="M-14.200 6h28.400"/>`;
      const lid = v === null || half ? `<path class="setseen-lid" d="M-15.500 0c1-6.500 30-6.500 31 0Z"/><circle class="setseen-k" cy="-6" r="2.200"/>` : '';
      const badge = held ? `<circle class="setseen-badge" cy="18" r="9"/><g transform="translate(-7.500 10.500) scale(.625)"><path class="setseen-hand" d="${HAND}"/></g>` : asked ? `<circle class="setseen-badge setseen-ask${mark !== null ? ' setseen-set' : ''}" cy="18" r="9"/><path class="setseen-mark${mark !== null ? ' setseen-set' : ''}" transform="translate(0 18)" d="${SIGN[mark === null ? '?' : mark]}"/>` : is ? `<path class="setseen-is" transform="translate(0 18)" d="${SIGN[v]}"/>` : '';
      out.push(`<g class="setseen-c${H.c}" data-who="${k}"><g data-k="h${i}" transform="translate(${f1(x)} ${f1(y)}) scale(${f1(s * (up ? 100 : 70)) / 100})" class="setseen-head${v === null || half ? ' setseen-gone' : ''}">${head(k, { held })}</g><g data-k="b${i}" transform="translate(${f1(x)} ${f1(P.y[i])}) scale(${f1(s * 100) / 100})">${pot}${lid}${badge}</g></g><text class="setseen-name" x="${f1(x)}" y="${f1(P.y[i] + LOW * s + L.name - 2)}" text-anchor="middle" font-size="${f1(Math.min(12 * L.fs, P.cell / 3.3))}">${k}${room && (held || is) ? `<tspan class="setseen-state"> ${pose(v)}</tspan>` : ''}</text>`);
    });
    return `<svg class="setseen-svg" width="${L.W}" height="${L.stage}" viewBox="0 0 ${L.W} ${L.stage}" aria-hidden="true">${lines(P, sc, L)}${out.join('')}</svg>`;
  }
  /** A small tree: only the heads, and the lines between them. */
  function mini(d, w, W, H) {
    const P = place({ w }, d.who.length, W, H, { node: [12, 12, 23], name: 0, most: 1.6, gap: 5, far: 16, step: 11, ok: 0.45 }), s = P.s;
    return `<svg class="setseen-mini" width="${f1(W)}" height="${f1(H)}" viewBox="0 0 ${f1(W)} ${f1(H)}" aria-hidden="true">${P.lines.map(q => { const x1 = P.x[q.from], y1 = P.y[q.from], x2 = P.x[q.to], y2 = P.y[q.to]; return `<path class="setseen-line" d="M${f1(x1)} ${f1(y1)}L${f1(x2)} ${f1(y2)}"/>`; }).join('')}${d.who.map((k, i) => `<g class="setseen-c${HEAD[k].c}" data-who="${k}" transform="translate(${f1(P.x[i])} ${f1(P.y[i])}) scale(${f1(s * 66) / 100})">${HEAD[k].body}${HEAD[k].more}<circle ${K} cx="${-HEAD[k].e[0]}" cy="${HEAD[k].e[1]}" r="2"/><circle ${K} cx="${HEAD[k].e[0]}" cy="${HEAD[k].e[1]}" r="2"/></g>`).join('')}</svg>`;
  }
  /** One of the small trees with its two buttons: the tree itself lays it out big, the corner crosses it out. */
  function card(d, w, i, L, crossed, live, on) {
    const m = d.trees.length, own = !d.plays, cw = Math.min((L.W - (m - 1) * 8) / m, 170), pic = mini(d, w, cw - (own ? 38 : 8), L.cards - 6) + (crossed ? `<svg class="setseen-cross${own ? '' : ' setseen-red'}" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="M6 6 94 94M94 6 6 94"/></svg>` : '');
    return `<button class="setseen-pick" ${live ? `data-do="s${i}"` : 'disabled'} aria-pressed="${!!on}" aria-label="Tree ${i + 1}: ${TR.esc(treeWords(d, w))}${crossed ? ', crossed out' : ''}">${pic}</button>` + (!own ? '' : `<button class="setseen-x" ${live ? `data-do="x${i}"` : 'disabled'} aria-pressed="${!!crossed}" aria-label="${crossed ? 'Bring back' : 'Cross out'} tree ${i + 1}"><svg viewBox="-9 -9 18 18" aria-hidden="true"><path d="${crossed ? 'M-5-1a5 5 0 1 1 1 5M-6-6v5h5' : 'M-5-5 5 5M5-5-5 5'}"/></svg></button>`);
  }
  /** One run on the tape: up is a head above the line, down is the line alone. */
  const cells = (d, q, tick, here) => { const h = here ? ' setseen-here' : ''; return `<i class="setseen-how${h}">${q.h.length ? `<svg viewBox="0 0 24 24" class="setseen-icon" aria-hidden="true"><path class="setseen-hand" d="${HAND}"/></svg>` : ''}</i>${d.who.map((k, i) => cell(k, q.s[i], q.h.includes(i), h)).join('')}<i class="setseen-tick${h}">${tick ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m4 13 5 5L20 6"/></svg>' : ''}</i>`; };
  const cell = (k, v, held, cls, mark) => `<i class="setseen-cell setseen-c${HEAD[k].c}${held ? ' setseen-held' : ''}${cls}"><svg viewBox="-17 -13 34 26" aria-hidden="true">${mark ? `<path class="setseen-what${v === '?' ? ' setseen-set' : ''}" transform="translate(0 -1) scale(1.500)" d="${SIGN['?']}"/>` : `${v ? `<g transform="translate(${held ? 3 : 0} -1.500) scale(.66)">${HEAD[k].body}</g>` : ''}<path class="setseen-floor" d="M-11 9.500h22"/>`}${held ? `<g transform="translate(-19 -9) scale(.68)"><path class="setseen-hand" d="${HAND}"/></g>` : ''}</svg>${mark ? '' : `<b>${pose(v)}</b>`}</i>`;
  /** The next run as the last line of the tape, where one tests: what is known of it, and what is asked. */
  function nextRow(d, w) {
    const { hold, see } = setup(d); return `<div class="setseen-run setseen-next" data-at="next" aria-label="Now"><i class="setseen-how setseen-now">Now:</i>${d.who.map((k, i) => { const held = hold[i] !== undefined, m = held ? hold[i] : see[i] !== undefined ? see[i] : w.m[d.ask.indexOf(i)]; return cell(k, m, held, held || see[i] !== undefined ? '' : ' setseen-mine', m === null || m === '?'); }).join('')}<i class="setseen-tick"></i></div>`;
  }
  const said = (d, q) => (q.h.length ? q.h.map(i => `${nm(d, i)} held ${pose(q.s[i])}`).join(', ') : 'no hand') + ': ' + d.who.map((k, i) => `${k} ${pose(q.s[i])}`).join(', ');

  /* ---------- the film: what happens after Check ---------- */
  const setup = d => ({ hold: pairs(d.hold), see: pairs(d.see) });
  /** How deep everybody stands: 0 on top. */
  const depth = w => w.map((_, i) => { let k = i, n = 0; while (w[k] && n < 9) { k = w[k][0]; n++; } return n; });
  /** The run goes through the tree from top to bottom, level by level: who is new there, and whose lines are at work. */
  function waves(d, w) { const on = new Set(d.hold.concat(d.see).map(x => x[0])), z = depth(w); return seq(Math.max(...z) + 1).map(k => ({ l: seq(w.length).filter(i => z[i] === k && !on.has(i)), live: seq(w.length).filter(i => z[i] === k && w[i] && !d.hold.some(h => h[0] === i)) })).filter(q => q.l.length); }
  /** Two ways in which everybody who can't be known does one thing here and the other there. */
  function twin(d, W, A) { const open = d.ask.filter((_, k) => marksOf(d, W)[k] === '?'); let best = null, most = 0; for (const x of W) { const c = open.filter(i => x.s[i] !== A.s[i]).length; if (c > most) { most = c; best = x; } } return best; }
  const real = (d, W) => W.find(x => TR.same(x.w, d.w)) || W[0];
  /** What one of the small trees would make of the next run. */
  const says = (d, w) => ways(Object.assign({}, d, { trees: [w], maybe: null, known: 0 }), []);
  /** The first run on the tape that this tree doesn't fit; -1: it fits them all. */
  const rules = (d, w) => d.tape.findIndex(q => !fits(Object.assign({}, d, { trees: [w], maybe: null, known: 0 }), [q]).length);
  /** What an answer sets going: { end, say, l: scenes }. */
  function film(it, a, w) {
    const d = D(it), fed = w ? w.fed : d.good, S = solve(d, fed), truth = it.answer, right = TR.same(a, truth), { hold, see } = setup(d), l = [], marks = pairs(d.ask.map((i, k) => [i, a[k]])), k = d.ask.findIndex((_, j) => a[j] !== truth[j]), x = k < 0 ? null : d.ask[k], add = (sc, ok) => l.push(Object.assign({ st: d.who.map((_, i) => hold[i] !== undefined ? hold[i] : see[i] !== undefined ? see[i] : null), hold, see, marks, good: [] }, sc, { ok: ok !== false, t: l.length }));
    const done = say => ({ end: right ? 'right' : 'breaks', say, l });
    /** Plays the next run in one wiring; stops at `at`, if that one is not to go on. */
    const go = (A, first, at) => {
      if (d.easy) { if (d.maybe) add({ wires: A.w, live: [d.maybe[0]], cap: 'This is its place.' }); if (d.trees) add({ wires: A.w, cross: out(), cap: first === SURE ? 'This tree fits.' : first }); }
      else { add({ wires: A.w, cap: (first === SURE && !sole ? 'One way that fits.' : first) }); add({ wires: A.w, ticks: true, cap: first === SURE && !sole && !S.marks.includes('?') ? 'Others fit, too. They all say the same.' : 'It fits every run.' }); } const st = d.who.map((_, i) => hold[i] !== undefined ? hold[i] : see[i] !== undefined ? see[i] : null), good = [];
      for (const q of waves(d, A.w, A.s)) { q.l.forEach(i => { st[i] = A.s[i]; if (d.ask.includes(i) && (truth[d.ask.indexOf(i)] === A.s[i] || truth[d.ask.indexOf(i)] === '?') && marks[i] === truth[d.ask.indexOf(i)]) good.push(i); }); const stop = at !== undefined && q.l.includes(at); add({ wires: A.w, ticks: !d.known, cross: d.trees ? out() : undefined, live: q.live, st: st.slice(), good: good.slice(), bad: stop ? at : undefined, cap: 'Now:' }, !stop); if (stop) return; }
    };
    /** Two ways it can go, first one with this animal up, then one with it down; everybody else who is open goes both ways, too, if that is possible. */
    const up2 = (W, i) => { const A = W.filter(y => y.s[i] === 1), B = W.filter(y => y.s[i] === 0), n = (p, q) => d.ask.filter(j => p.s[j] !== q.s[j]).length; let best = [A[0], B[0]]; for (const p of A) for (const q of B) if (n(p, q) > n(...best)) best = [p, q]; return best; }, twice = P => TR.same(P[0].w, P[1].w), nobody = (O, P) => twice(P) ? `${O.length === 1 ? cap(nm(d, O[0])) + ': the' : 'The'} one on top may be up or down. Nobody can know.` : O.length === 1 ? `${cap(nm(d, O[0]))}: this tree says up, that one says down. Nobody can know.` : `${cap(names(d, O))}: these two trees disagree. Nobody can know.`;
    const W = S.W.length ? S.W : [{ w: d.w, s: play(d.w, hold, see) }], A = real(d, W), SURE = 'This is the tree.', ONCE = 'Twice the same tree.', out = () => seq(d.trees.length).filter(i => rules(d, d.trees[i]) >= 0), sole = W.every(y => TR.same(y.w, W[0].w));      // said only where the tape leaves one wiring
    if (right) {
      if (d.trees) out().forEach((i, z, L) => { const t = rules(d, d.trees[i]), q = d.tape[t]; add({ st: q.s, hold: pairs(q.h.map(y => [y, q.s[y]])), see: {}, marks: {}, here: t, wires: d.trees[i], cross: L.slice(0, z + 1), cap: 'This run rules this tree out.' }); });
      if (!truth.includes('?')) go(A, SURE);
      if (truth.includes('?')) { const O = d.ask.filter((_, i) => truth[i] === '?'), P = up2(W, O[0]); add(Object.assign(pairOf(d, P), { ticks: true, cross: d.trees ? out() : undefined, cap: twice(P) ? ONCE : 'Nobody can know.' })); return done(nobody(O, P)); }
      if (d.trees && !sole) add(Object.assign(pairOf(d, W.slice(0, 2)), { ticks: true, cross: out(), cap: 'Both trees fit. They say the same.' }));
      const left = d.tests ? possible(d, fed) : 1, par = left > 1 ? ` ${NUM[left]} answers were still open.` : d.tests && fed.length > d.good.length ? ` ${NUM[d.good.length]} ${d.good.length === 1 ? 'test' : 'tests'} would have done.` : ''; return done(sum(d, a) + par);
    }
    /* heights 1 to 4: first the run that says no, on the stage and marked on the tape, then the tree and the next run in it, up to the mark that was wrong */
    if (truth[k] === '?') { const P = up2(W, x); add(Object.assign(pairOf(d, P), { ticks: true, bad: x, cross: d.trees ? out() : undefined, cap: twice(P) ? ONCE : 'Both trees fit.' }), false); return done(nobody([x], P)); }
    if (d.trees && a[k] === '?' && !sole) { add(Object.assign(pairOf(d, W.slice(0, 2)), { ticks: true, bad: x, cross: out(), cap: 'Both trees fit. They say the same.' }), false); return done(`Two trees fit, and both have ${nm(d, x)} ${pose(truth[k])}.`); }
    if (d.easy) {
      const j = A.w[x] ? A.w[x][0] : null, p = pose(A.s[x]), child = d.see.map(y => y[0]).find(i => A.w[i] && A.w[i][0] === x);
      const wrong = d.maybe ? d.maybe[0] === x ? fits(d, []).filter(y => !TR.same(y, A.w)) : [] : d.trees ? d.trees.filter(y => says(d, y).some(z => a[k] === '?' ? z.s[x] !== truth[k] : z.s[x] === a[k])) : [];
      const t = seq(d.tape.length).find(t => d.tape[t].h.length === 1 && d.tape[t].h[0] !== x && wrong.some(y => { const q = d.tape[t], free = pairs(seq(y.length).filter(i => !y[i]).map(i => [i, q.s[i]])); return play(y, { [q.h[0]]: q.s[q.h[0]] }, free)[x] !== q.s[x]; })), q = d.tape[t];
      if (q) { add({ st: q.s, hold: pairs(q.h.map(i => [i, q.s[i]])), see: {}, marks: {}, here: t, cap: 'Look at this run.' }); go(A, SURE, x); return done(`When ${nm(d, q.h[0])} was held, ${nm(d, x)} ${q.s[x] === q.s[q.h[0]] ? 'copied' : 'didn’t copy'} it. So it’s ${p}.`); }
      go(A, SURE, x); return done(j === null ? `${cap(nm(d, child))} copies ${nm(d, x)}, and ${nm(d, child)} is ${p}.` : `${cap(nm(d, x))} copies ${nm(d, j)}, and ${hold[j] !== undefined ? `a hand holds ${nm(d, j)} ${p}` : `${nm(d, j)} is ${p}`}.`);
    }
    if (a[k] === '?') {
      if (S.marks[k] === '?') {      // a test would settle it: two ways that fit so far, and which hold tells them apart; not which of the two it is
        go(W.find(y => y.s[x] === 1), 'It could be like this.'); go(W.find(y => y.s[x] === 0), 'Or like this.', x); const rest = d.good.filter(i => !fed.includes(i)), h = rest.find(i => solve(d, fed.concat([i])).marks[k] !== '?');
        return done(`Both fit so far. ${h === undefined ? `Test ${names(d, rest)}` : `Hold ${nm(d, h)} for a test`}, and you know.`);
      }
      go(A, 'One way that fits.', W.every(y => TR.same(y.w, A.w)) ? x : undefined);
      const B = W.find(y => !TR.same(y.w, A.w)); if (B) go(B, 'Another way that fits.', x); return done(`Every tree that fits has ${nm(d, x)} ${pose(truth[k])}.`);
    }
    /* as long as a test is missing, both stories fit, and the real one isn't shown if another does */
    const open = S.marks[k] === '?', B = d.tests && open && (W.find(y => y.s[x] !== a[k] && d.ask.some((q, j) => y.s[q] !== truth[j])) || W.find(y => y.s[x] !== a[k] && !TR.same(y.w, d.w))) || (A.s[x] !== a[k] ? A : W.find(y => y.s[x] !== a[k]) || A); go(B, open ? 'It could be like this.' : SURE, x);
    return done(`This tree fits every run${open ? ', too' : ''}, and in it ${nm(d, x)} is ${pose(B.s[x])}.`);
  }

  /* ---------- the plate ---------- */
  const scene = (it, w) => {
    const d = D(it), { hold, see } = setup(d); if (w.won) { const l = film(it, w.m, w).l; return Object.assign({}, l[l.length - 1]); }
    if (w.mode === 'test') { const i = w.fresh ? w.fed[w.fed.length - 1] : null, t = i === null ? null : test(d, i); return { st: t ? t.s : d.now, hold: t ? { [i]: t.s[i] } : {}, pick: w.x === null ? undefined : w.x, cap: tests(d, w) }; }
    if (d.pair) return Object.assign(pairOf(d, solve(d, []).W.slice().sort((a, b) => b.s[d.ask[0]] - a.s[d.ask[0]])), { cap: 'Now: both trees fit.' });
    const T = d.trees && w.k !== null && w.k !== undefined ? d.trees[w.k] : null, t = T && d.plays ? rules(d, T) : -1; if (t >= 0) { const q = replay(d, T, t); return Object.assign(q, { bad: q.off[0], here: t, clash: true, cap: `This tree doesn’t fit: ${nm(d, q.off[0])} would have been ${pose(q.st[q.off[0]])}.` }); }
    return { st: d.who.map((_, i) => hold[i] !== undefined ? hold[i] : see[i] !== undefined ? see[i] : w.m[d.ask.indexOf(i)] === '?' ? '?' : w.m[d.ask.indexOf(i)]), hold, see, marks: pairs(d.ask.map((i, k) => [i, w.m[k]])), sel: d.ask[w.s], wrong: (w.off || []).map(k => d.ask[k]), good: w.off ? d.ask.filter((_, k) => !w.off.includes(k) && !(w.new || []).includes(k)) : [], wires: d.known || d.maybe ? d.w : T || undefined, loose: d.maybe, cap: !d.trees || d.tests ? 'Now:' : !T ? d.plays ? 'Now: tap a small tree to try it.' : 'Now: cross out what doesn’t fit.' : d.plays ? 'This tree fits. Now:' : 'Now:' };
  };
  const tests = (d, w) => { const l = left(d, w); return l < 1 ? 'No tests left. Tap Answer.' : w.fed.length ? `${l} ${l === 1 ? 'test' : 'tests'} left.` : `You have ${l} ${l === 1 ? 'test' : 'tests'}.`; };
  /** Where a finger goes: the asked ones, or all of them while one tests. */
  function hits(it, w, L, sc) {
    const d = D(it), test_ = w.mode === 'test'; if (sc.clash) return ''; const l = w.won ? [] : test_ ? seq(d.who.length) : d.ask, P = sc.pair ? spots(d, sc.pair[0], half(L)) : spots(d, sc, L), wd = Math.max(37, P.tags ? P.wide : Math.min(P.cell - 2, 46 * P.s)), up_ = P.tags ? P.hh : UP * P.s, low_ = P.tags ? P.hh : LOW * P.s + L.name; return l.map(i => { const k = d.ask.indexOf(i), v = test_ ? d.now[i] : w.m[k], on = test_ ? w.x === i : d.ask[w.s] === i, x = TR.clamp(P.x[i] - wd / 2, 0, L.W - wd), h = Math.max(37, up_ + low_), y = Math.max(0, P.y[i] - up_ - (h - up_ - low_) / 2); return `<button class="setseen-hit" data-do="${test_ ? 'n' : 'c'}${i}" data-at="p${i}" aria-pressed="${on}" aria-label="${d.who[i]}, ${test_ ? 'now ' + pose(v) : v === null ? 'no mark yet' : v === '?' ? 'can’t be known' : pose(v)}${!test_ && (w.off || []).includes(k) ? ', not right yet' : ''}"${test_ && left(d, w) < 1 ? ' disabled' : ''} style="left:${f1(x)}px;top:${f1(Math.min(y, L.stage - h))}px;width:${f1(wd)}px;height:${f1(h)}px"></button>`; }).join('');
  }
  const row = (d, q, k, L, cls, tick, here) => `<div class="setseen-run${cls}" data-at="t${k}" data-k="t${k}" aria-label="${TR.esc(said(d, q))}">${cells(d, q, tick, here)}</div>`;
  /** The small tree that was tapped fits: the earlier run plays through it once, from top to bottom, and then makes room for now. Nothing but style sheets: it can be tapped away at any moment, and calm screens leave it out. */
  function again(d, w, L) {
    if (w.play === undefined || w.play === null || w.won) return ''; const T = d.trees[w.play], z = depth(T), t = d.tape.findIndex(q => q.h.length), svg = stage(d, replay(d, T, t < 0 ? 0 : t), L).replace(/ data-k="[^"]*"/g, '').replace(/<g class="(setseen-c\d)" data-who="(\w+)"/g, (_, c, k) => `<g class="${c} setseen-lv${z[d.who.indexOf(k)]}"`); return `<div class="setseen-replay" aria-hidden="true"><b>Before:</b>${svg}</div>`;
  }
  function plate(it, w, box) {
    const d = D(it), L = measure(d, box, w.fed.length + Math.max(0, left(d, w))), sc = scene(it, w), tape = tapeOf(d, w.fed), n = d.tape.length, free = Math.max(0, L.runs - tape.length - (d.tests ? 1 : 0)), cross = w.won ? sc.cross || [] : w.c || []; seen = { w: box.w, h: box.h, more: w.fed.length + Math.max(0, left(d, w)) };
    return `<div class="setseen${L.words_ ? ' setseen-wide' : ''}" style="width:${L.W}px;height:${L.H}px;--side:${L.side}px;--tick:${L.tick}px;--n:${d.who.length};--rh:${L.rh}px;--hh:${L.head}px;--nf:${f1(L.nf)}px">${rule(d, L)}`
      + (d.trees ? `<div class="setseen-cards" style="height:${L.cards}px">${d.trees.map((t, i) => `<div class="setseen-card${w.k === i && !w.won ? ' setseen-big' : ''}" data-at="k${i}">${card(d, t, i, L, cross.includes(i), !w.won, w.k === i)}</div>`).join('')}</div>` : '')
      + `<div class="setseen-tape"><div class="setseen-heads"><b>Before:</b>${d.who.map(k => `<span>${k}</span>`).join('')}<i></i></div>${tape.map((q, k) => row(d, q, k, L, (k >= n ? ' setseen-own' : '') + (w.fresh && k === tape.length - 1 ? ' setseen-new' : ''), sc.ticks, !w.won && sc.here === k)).join('')}${seq(free).map(() => '<div class="setseen-run setseen-free"></div>').join('')}${d.tests ? nextRow(d, w) : ''}</div>`
      + `<p class="setseen-cap${d.plays ? ' setseen-two-lines' : ''}" data-at="cap" style="height:${L.line}px">${TR.esc(sc.cap || '')}</p><div class="setseen-stage" style="height:${L.stage}px"><div data-at="stage">${stage(d, sc, L)}${again(d, w, L)}</div>${hits(it, w, L, sc)}</div></div>`;
  }

  /* ---------- the lower part ---------- */
  const KEYS = [['up', 1, 'Up'], ['down', 0, 'Down'], ['unk', '?', 'Can’t be known']], sign = v => `<svg viewBox="-9 -8 18 16" aria-hidden="true"><path d="${SIGN[v]}"/></svg>`;
  function tools(it, w) {
    const d = D(it), l = left(d, w); if (w.mode === 'test') {
      const x = w.x, old = x !== null && there(d, w.fed, x); return `<div class="setseen-foot"><span class="setseen-hint">${l < 1 ? '' : x === null ? 'Hold one: who copies it?' : old ? 'That stands on the tape already.' : `${cap(nm(d, x))} is ${pose(d.now[x])} now.`}</span><button class="key setseen-try" data-do="hold"${l < 1 || x === null || old ? ' disabled' : ''}>${l < 1 ? 'No tests left' : x === null ? 'First tap an animal' : `Hold it ${pose(1 - d.now[x])}`}</button></div>`;
    }
    return `<div class="setseen-keys${d.tests ? ' setseen-four' : d.sure ? ' setseen-two' : ''}">${KEYS.filter(k => !(d.sure && k[1] === '?')).map(([id, v, t]) => `<button class="key${w.m[w.s] === v ? ' on' : ''}" data-do="${id}" aria-pressed="${w.m[w.s] === v}">${sign(v)}<span>${t}</span></button>`).join('')}${d.tests ? `<button class="key setseen-back" data-do="back"${l < 1 ? ' disabled' : ''}>${l < 1 ? 'No tests left' : 'Test more'}</button>` : ''}</div>`;
  }

  /* ---------- taps ---------- */
  const put = (w, o) => { const n = Object.assign({}, w, o); delete n.fresh; delete n.fixed; delete n.play; return n; };
  const start = it => { const d = D(it); return Object.assign({ mode: d.tests ? 'test' : 'ask', x: null, fed: [], m: d.ask.map(() => null), s: 0 }, d.trees ? { k: null, c: [] } : {}); };
  function tap(it, w, id) {
    const d = D(it), i = +id.slice(1); if (w.won) return w;
    if (d.trees && /^[sx]\d$/.test(id) && d.trees[i]) {      // a small tree: lay it out big, or cross it out; on height 3 it plays the earlier run and is crossed out by itself where it doesn't fit
      const c = w.c || [], p = w.p || [], keep = w.fresh ? { fresh: true } : {}; if (id[0] === 'x') return d.plays ? w : Object.assign(put(w, { c: c.includes(i) ? c.filter(q => q !== i) : c.concat([i]) }), keep); if (w.k === i || d.pair || w.mode === 'test') return w;
      if (!d.plays) return put(w, { k: i }); const no = rules(d, d.trees[i]) >= 0, n = put(w, { k: i, c: no && !c.includes(i) ? c.concat([i]) : c, p: p.includes(i) ? p : p.concat([i]) }); return no || p.includes(i) ? n : Object.assign(n, { play: i });
    }
    if (w.mode === 'test') {
      if (id === 'main') return put(w, { mode: 'ask', x: null }); if (left(d, w) < 1) return w; if (/^n\d$/.test(id) && d.who[i]) return w.x === i ? w : put(w, { x: i });
      return id === 'hold' && w.x !== null && !there(d, w.fed, w.x) ? Object.assign(put(w, { fed: w.fed.concat([w.x]), x: null }), { fresh: true, fixed: true }) : w;
    }
    if (id === 'back') return d.tests && left(d, w) > 0 ? put(w, { mode: 'test', x: null }) : w; if (/^c\d$/.test(id)) { const k = d.ask.indexOf(i); return k < 0 || k === w.s ? w : put(w, { s: k }); }
    const K = KEYS.find(x => x[0] === id); if (!K || d.sure && K[1] === '?') return w; const m = w.m.slice(); m[w.s] = K[1]; let s = w.s; const o = w.off ? { off: w.off.filter(k => k !== w.s), new: (w.new || []).concat([w.s]) } : {}; for (let q = 1; q <= m.length; q++) { const j = (w.s + q) % m.length; if (m[j] === null || o.off && o.off.includes(j)) { s = j; break; } } return put(w, Object.assign({ m, s }, d.plays && w.k !== null && w.k !== undefined && rules(d, d.trees[w.k]) >= 0 ? { k: null } : {}, o));      // after a miss the next one that was wrong is at hand
  }
  function main(it, w) {
    const d = D(it); if (w.mode === 'test') return { label: 'Answer', ready: true, final: false }; const no = w.m.findIndex(x => x === null);
    return { label: 'Check', ready: no < 0, final: true, why: no < 0 ? undefined : `What does ${nm(d, d.ask[no])} do?` };
  }
  function keys(it, w) { const d = D(it), m = {}; if (w.mode === 'test') { d.who.forEach((_, i) => { m[i + 1] = 'n' + i; }); m['+'] = 'hold'; return m; } d.ask.forEach((i, k) => { m[k + 1] = 'c' + i; }); return Object.assign(m, { ArrowUp: 'up', ArrowDown: 'down' }, d.sure ? {} : { '?': 'unk' }, d.tests ? { t: 'back' } : {}, d.trees ? pairs(d.trees.map((_, i) => ['abc'[i], 's' + i])) : {}); }
  const fill = (it, a) => Object.assign({ mode: 'ask', x: null, fed: D(it).good.slice(), m: a.slice(), s: 0 }, D(it).trees ? { k: null, c: [] } : {});
  const judge = (it, a) => ({ right: TR.same(a, it.answer) });

  /* ---------- run, tell ---------- */
  /** Every scene: the stage, the line below it, and the ticks on the tape when they change. */
  function steps(it, l, fed) {
    const d = D(it), L = measure(d, { w: seen.w, h: seen.h }, seen.more), tape = tapeOf(d, fed); let ticks = false;
    let cross = ''; return l.flatMap(s => { const o = [{ at: 'cap', show: TR.esc(s.cap || ''), ok: s.ok, t: s.t }, { at: 'stage', show: stage(d, s, L), ok: s.ok, t: s.t }]; if (d.trees && s.cross && s.cross.join() !== cross) { cross = s.cross.join(); d.trees.forEach((t, i) => o.unshift({ at: 'k' + i, show: card(d, t, i, L, s.cross.includes(i), false), ok: true, t: s.t })); } if (s.here !== undefined) o.unshift({ at: 't' + s.here, show: cells(d, tape[s.here], ticks, true), ok: true, t: s.t }); if (!!s.ticks !== ticks) { ticks = !!s.ticks; tape.forEach((q, k) => o.unshift({ at: 't' + k, show: cells(d, q, ticks && !(l.some(z => z.here === k) && !l[l.length - 1].ok), l.some(z => z.here === k) && !l[l.length - 1].ok), ok: true, t: s.t })); } if (s.bad !== undefined) o.push({ at: 'p' + s.bad, ok: false, t: s.t }); return o; });
  }
  function run(it, a, w) {
    const d = D(it), x = film(it, a, w), st = steps(it, x.l, w ? w.fed : d.good); if (x.end === 'right') { const left = d.tests && w ? possible(d, w.fed) : 1; return Object.assign({ end: 'right', say: x.say, steps: st, work: Object.assign({}, w || fill(it, a), { won: true }) }, d.tests ? { luck: { left, sure: left === 1 } } : {}); }      // right without having found out: solved, but not known
    if (!w) return { end: 'breaks', say: x.say, steps: st }; const off = d.ask.map((_, k) => k).filter(k => a[k] !== it.answer[k]), lack = d.tests ? d.good.filter(i => !w.fed.includes(i)).length : 0;
    /* the marks that were wrong are shown, the others stay; whoever could not know it yet gets back as many tests as are missing */
    return { end: 'breaks', say: x.say, steps: st, work: Object.assign(put(w, { off, new: [], s: off[0] }), lack > left(d, w) ? { more: (w.more || 0) + lack - left(d, w) } : {}) };
  }
  const tell = it => { const d = D(it), x = film(it, it.answer); return { say: d.why, steps: steps(it, x.l, d.good), work: Object.assign(fill(it, it.answer), { won: true }) }; };
  /** The first run on the tape after which no wiring is left that does what was marked; or, where it stays open, the one that could do either. */
  function refuted(it, a, w) {
    const d = D(it), k = d.ask.findIndex((_, j) => a[j] !== it.answer[j]); if (k < 0) return null; const x = d.ask[k], tape = tapeOf(d, w ? w.fed : d.good); if (it.answer[k] === '?' || a[k] === '?' || a[k] === null) return { at: 'p' + x };
    if (d.easy && !ways(d, []).some(y => y.s[x] === a[k])) return { at: 'p' + x };      // the tree alone says no
    for (let n = 1; n <= tape.length; n++) if (!ways(d, tape.slice(0, n)).some(y => y.s[x] === a[k])) return { at: 't' + (n - 1) }; return { at: 'p' + x };
  }
  /** For the log: how much of what was still possible each test was expected to remove, against the best one there was. */
  function rate(d, fed) { const W = fits(d, tapeOf(d, fed)), free = freeNow(d), worth = i => { const c = {}; for (const w of W) { const f = {}; w.forEach((x, j) => { if (!x) f[j] = d.now[j]; }); const s = play(w, { [i]: 1 - d.now[i] }, f).join(''); c[s] = (c[s] || 0) + 1; } return 1 - Object.values(c).reduce((a, n) => a + (n / W.length) ** 2, 0); }; void free; return d.who.map((_, i) => there(d, fed, i) ? 0 : worth(i)); }
  const testsOf = (it, w) => w.fed.map((i, k) => { const l = rate(D(it), w.fed.slice(0, k)), best = Math.max(...l); return best > 1e-9 ? +(l[i] / best).toFixed(2) : 0; });

  /* ---------- words, small picture ---------- */
  function words(it, w) {
    const d = D(it), tape = tapeOf(d, w.fed); return `${RULE(d)} ${d.who.length} animals: ${d.who.join(', ')}. ${d.known ? treeWords(d, d.w) + '. ' : d.maybe ? `${treeWords(Object.assign({}, d), d.w.map((x, i) => i === d.maybe[0] ? null : x)).replace(new RegExp(`(?:, | and )?${nm(d, d.maybe[0])}(?= on top| and)`, 'i'), '')}. ${cap(nm(d, d.maybe[0]))} copies ${nm(d, d.maybe[1])} or ${nm(d, d.maybe[2])}. ` : d.trees ? d.trees.map((t, i) => `Tree ${i + 1}${(w.c || []).includes(i) ? ', crossed out' : ''}: ${treeWords(d, t)}. `).join('') : ''}${tape.map((q, k) => `Run ${k + 1}${q.own ? ', your test' : ''}, ${said(d, q)}.`).join(' ')} ` + (w.mode === 'test' ? `Now: ${d.who.map((k, i) => `${k} ${pose(d.now[i])}`).join(', ')}. ${tests(d, w)}` : `The next run: ${d.hold.map(([i, v]) => `${nm(d, i)} held ${pose(v)}`).concat(d.see.map(([i, v]) => `${nm(d, i)} seen ${pose(v)}`)).join(', ')}. ${d.ask.map((i, k) => `${cap(nm(d, i))}: ${w.m[k] === null ? 'no mark yet' : w.m[k] === '?' ? 'can’t be known' : pose(w.m[k])}`).join('. ')}.`);
  }
  function thumb(it, box) { const d = D(it), A = real(d, solve(d, d.good).W), L = { W: 300, stage: 200, name: 13, nf: 11, fs: 1 }; return stage(d, { st: A.s, hold: pairs(d.hold), see: pairs(d.see), wires: A.w }, L).replace(/<svg [^>]*>/, `<svg class="setseen-svg" width="${box.w}" height="${box.h}" viewBox="0 0 300 200">`); }
  /** On the card at the end of a round: the runs of the tape once more, on stage. */
  const demo = it => { const d = D(it), L = measure(d, { w: seen.w, h: seen.h }, seen.more); return d.tape.map((q, k) => ({ at: 'stage', show: stage(d, { st: q.s, hold: pairs(q.h.map(i => [i, q.s[i]])) }, L), ok: true, t: k })); };
  /** States the fit test should look at: somebody chosen, the longest tape, every kind of mark. */
  const looks = it => { const d = D(it), l = [], all = d.tests ? seq(d.who.length).filter(i => !there(d, [], i)) : []; if (d.tests) l.push({ mode: 'test', x: all[0], fed: [], m: d.ask.map(() => null), s: 0 }, { mode: 'test', x: null, fed: all.slice(0, d.tests), m: d.ask.map(() => null), s: 0, fresh: true }, { mode: 'test', x: all[all.length - 1], fed: all.slice(0, d.tests), more: 1, m: d.ask.map(() => null), s: 0 }); if (d.trees) d.trees.forEach((_, i) => l.push({ mode: 'ask', x: null, fed: [], m: d.ask.map(() => null), s: 0, k: i, c: [(i + 1) % d.trees.length] })); l.push({ mode: 'ask', x: null, fed: d.tests ? all.slice(0, d.tests) : [], m: d.ask.map((_, k) => [d.sure ? 0 : '?', 1, 0, null][k % 4]), s: 0 }); return l; };

  TR.place({
    id: 'setseen', name: 'Set or seen', version: 1,
    how: 'Everyone copies the animal right above it in the tree, unless a hand holds it. “Before” shows earlier runs: a head above the line is up, the line alone is down, a hand held that one. Say what the others do now. Small trees: tap one to see it big; what a run rules out is crossed out. If you have tests, tap an animal and hold it. Where two trees fit and say different things, it can’t be known.',
    levels: ['Copy the one above', 'Which tree is it?', 'Hold it and see', 'Two trees, one tape', 'Two hands', 'Opposites and groups'],
    ideas: [], script: {}, controls: () => null,
    start, plate, tools, tap, main, value: (it, w) => w.m.slice(), fill, judge, keys, run, tell, refuted, tests: testsOf, looks, words, demo, thumb,
    toolsHeight: () => 58,
    why: it => D(it).why,
    /* for the ideas and the tests */
    S: { play, fits, ways, solve, marksOf, tapeOf, test, there, left, rate, film, names, nm, and, pose, cap, sum, question, RULE, HEAD, stage, measure, ringless, waves, twin, pairs, seq, cells, depth, spots, says, rules, treeWords, place, replay, freeTop }
  });
})();
