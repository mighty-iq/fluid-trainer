/* Set or seen: a few animals in pots, each of them up or down. One does as it likes, every other one watches exactly one other and does the same, or always the opposite. Nobody says who watches whom.
   The tape shows runs that were only watched and runs in which a hand held somebody up or down. What will the others do in the next run?
   item.data = { who: [animals, from left to right], w: the wiring that is really there, free: how many do as they like (1 or 2),
                 tape: [{ s: [state of each, 1 = up], h: [who was held] }, …], hold: [[who, state], …] and see: [[who, state], …] in the next run, ask: [the others],
                 tests: how many the player may make (0: only look), now: [states] what they do while nobody is held, good: [tests that settle it], why, win,
                 easy: heights 1 to 4: nobody does the opposite, one short sentence as the rule, draw: [1 | 0, …] whose arrow is drawn (heights 1 and 2), sure: everything can be known, and there is no key for "can't be known" (heights 1 to 3) }
   wiring   w[i] = null (does as it likes) · [j, 0] does what j does · [j, 1] the opposite of j
   answer = [1 | 0 | '?', …] in the order of ask       '?': it can't be known, whatever one tries
   work   = { mode: 'test' | 'ask', x: who would be held | null, fed: [who was held, test by test], more: extra tests, m: [marks | null], s: which asked one is at hand, off: the marks that were wrong in the try before, new: the marks set since then, fresh: the last test is still on stage, won, fixed }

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
    const n = d.who.length, out = [], opts = seq(n).map(i => {
      const runs = tape.filter(q => !q.h.includes(i)), l = []; if (d.draw && d.draw[i]) return d.w[i] ? [d.w[i]] : l; for (let j = 0; j < n; j++) if (j !== i) for (const x of d.easy ? [0] : [0, 1]) if (runs.every(q => q.s[i] === (q.s[j] ^ x))) l.push([j, x]);
      return l;
    });
    const w = Array(n).fill(null), go = (i, free) => { if (free > d.free) return; if (i === n) { if (free === d.free && ringless(w)) out.push(w.slice()); return; } if (!(d.draw && (d.draw[i] ? d.w[i] : d.draw.some((y, j) => y && !d.w[j])))) { w[i] = null; go(i + 1, free + 1); } for (const x of opts[i]) { w[i] = x; go(i + 1, free); } w[i] = null; };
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
  /* "All the others hang on it": nobody hangs in the air, and no two only watch each other */
  const RULE = d => d.easy ? d.draw ? 'Each watches the one its arrow comes from, and does the same.' : 'Each watches one animal and does the same, all the way to the leader.' : `${d.free > 1 ? 'Two lead and do as they like. All the others hang on them' : 'One leads and does as it likes. All the others hang on it'}: each watches one other and does the same${alike(d) ? '' : ', or always the opposite'}.`;
  const rule = (d, L) => `<p class="setseen-rule" style="height:${L.text}px;font-size:${f1(12.5 * L.words)}px"><span>${RULE(d).replace('or always the opposite', '<b>$&</b>')}</span></p>`;
  /** "Next: owl held down, cat seen up. What do the others do?" */
  const question = d => d.easy ? easyAsk(d) : `Next: ${d.hold.map(([i, v]) => `${d.who[i]} held ${pose(v)}`).concat(d.see.map(([i, v]) => `${d.who[i]} seen ${pose(v)}`)).join(', ')}. What ${d.ask.length > 1 ? 'do the others' : 'does the other'} do?`;
  /** "A hand holds the owl down, the cat is up. What does the frog do?" */
  const easyAsk = d => { const [a, b] = d.hold, h = !b ? `A hand holds ${nm(d, a[0])} ${pose(a[1])}` : a[1] === b[1] ? `Hands hold ${names(d, [a[0], b[0]])} ${pose(a[1])}` : `Hands hold ${nm(d, a[0])} ${pose(a[1])} and ${nm(d, b[0])} ${pose(b[1])}`; return `${h}${d.see.map(([i, v]) => `, ${nm(d, i)} is ${pose(v)}`).join('')}. What ${d.ask.length > 1 ? 'do the others' : 'does ' + nm(d, d.ask[0])} do?`; };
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

  /* ---------- how big everything is ---------- */
  let seen = { w: 336, h: 300 };      // run() gets no box: it draws as big as the plate did
  const scale = () => TR.ui && TR.ui.fs || 1;
  function measure(d, box, more) {
    const fs = Math.min(scale(), 1.25), n = d.who.length, W = Math.min(box.w, 520), side = W < 300 ? 20 : 26, tick = 16, cw = (W - side - tick) / n, runs = d.tape.length + Math.max(d.tests, more || 0) + (d.tests ? 1 : 0), words = Math.min(fs, 1.18) * (box.h > 400 ? 1.14 : 1), text = Math.round(Math.ceil(RULE(d).length * 6.4 * words / (W * 0.95)) * 14.8 * words + 5), air = d.draw ? 20 + 7 * n : 0, top = d.draw ? text + air : Math.max(22 + 7 * n, text), line = Math.round(17 * fs) + (box.h > 340 ? 8 : box.h > 300 ? 3 : 0), name = Math.round(13 * fs), rest = box.h - top - line - name - 10;
    const rh = TR.clamp(rest * 0.52 / runs, 19, 42), s = TR.clamp(Math.min((rest - rh * runs - 6) / 60, cw / 38, 2.4), 0.86, 2.4), stage = Math.round(top + 60 * s + name + 4);
    return { W, side, tick, cw, rh: f1(rh), s, top, air: air || top, text: d.draw ? text : top - 4, stage, line, name, fs, words, x: i => side + (i + 0.5) * cw, runs, H: Math.round(stage + line + runs * rh + 8) };
  }

  /* ---------- drawing the stage ---------- */
  /** The wires, from the one that is watched to the one that watches; a crossed sign where it does the opposite. */
  function wires(d, sc, L) {
    const y0 = L.top + 1 * L.s, out = []; if (!sc.wires) return '';
    sc.wires.forEach((x, i) => { if (x === '?') { const X = f1(L.x(i)); out.push(`<g class="setseen-lost" data-lost="${i}"><path d="M${X} ${f1(y0 - 9)}v5"/><path class="setseen-tip" d="M${X} ${f1(y0 + 1)}l-4-7h8Z"/><circle cx="${X}" cy="${f1(y0 - 17)}" r="8"/><path transform="translate(${X} ${f1(y0 - 17)})" d="${SIGN['?']}"/></g>`); return; } if (!x) { out.push(`<path class="setseen-crown" d="M${f1(L.x(i) - 7)} ${f1(y0 - 2)}l-1.500-8 4.500 3.500 4-5.500 4 5.500 4.500-3.500-1.500 8Z"/>`); return; }
      for (const j of [x[0]]) {      // the wire ends above the one that watches, and there stands the sign for the opposite: every one of them has only one
        const dir = i > j ? 1 : -1, span = Math.abs(i - j), a = L.x(j) + dir * 12, b = L.x(i), h = Math.min(L.air - 6, 10 + 7.500 * span) / 0.75, y = y0 - 3, live = (sc.live || []).includes(i), my = y - 9, mx = b;
        out.push(`<g class="setseen-wire${live ? ' setseen-live' : ''}"><path d="M${f1(a)} ${f1(y)}C${f1(a)} ${f1(y - h)} ${f1(b)} ${f1(y - h)} ${f1(b)} ${f1(y)}"/><path class="setseen-tip" d="M${f1(b)} ${f1(y + 4)}l-4-7h8Z"/>${x[1] ? `<circle cx="${f1(mx)}" cy="${f1(my)}" r="6.500"/><path d="M${f1(mx - 3)} ${f1(my - 1.500)}h6M${f1(mx - 3)} ${f1(my + 1.700)}h6M${f1(mx - 2)} ${f1(my + 4)}l4-8"/>` : ''}</g>`);
      } });
    return out.join('');
  }
  /** Everybody on stage. sc: { st: [1 | 0 | null: nobody knows], hold: { who: state }, see: { who: state }, marks: { who: mark | null }, sel, pick, wires, live, look: true = the eyes follow the wires, good: [who came out as marked], bad: who didn't } */
  function stage(d, sc, L) {
    const s = L.s, yR = L.top + 27 * s, out = [wires(d, sc, L)], hold = sc.hold || {}, see = sc.see || {}, marks = sc.marks || {};
    d.who.forEach((k, i) => {
      const x = L.x(i), v = sc.st[i], held = hold[i] !== undefined, up = v === 1, y = yR + (up ? -10 : 10) * s, H = HEAD[k], w = sc.wires && sc.wires[i], dir = w && w !== '?' ? Math.sign(w[0] - i) : 0, asked = marks[i] !== undefined, mark = asked ? marks[i] : undefined, half = v === '?';
      const pot = `<path class="setseen-pot${asked ? ' setseen-asked' : ''}${sc.sel === i || sc.pick === i ? ' setseen-sel' : ''}${sc.bad === i ? ' setseen-bad' : (sc.wrong || []).includes(i) ? ' setseen-wrong' : (sc.good || []).includes(i) ? ' setseen-good' : ''}" d="M-16.500 0h33v6h-2.300l-2.700 25h-23L-14.200 6h-2.300Z"/><path class="setseen-rim" d="M-14.200 6h28.400"/>`;
      const lid = v === null || half ? `<path class="setseen-lid" d="M-15.500 0c1-6.500 30-6.500 31 0Z"/><circle class="setseen-k" cy="-6" r="2.200"/>` : '';
      const badge = held ? `<circle class="setseen-badge" cy="18" r="9"/><g transform="translate(-7.500 10.500) scale(.625)"><path class="setseen-hand" d="${HAND}"/></g>` : see[i] !== undefined ? `<circle class="setseen-badge" cy="18" r="9"/><g transform="translate(-7 11) scale(.583)"><path class="setseen-look" d="${EYE}"/><circle class="setseen-k" cx="12" cy="12" r="3.500"/></g>` : asked ? `<circle class="setseen-badge setseen-ask${mark !== null ? ' setseen-set' : ''}" cy="18" r="9"/><path class="setseen-mark${mark !== null ? ' setseen-set' : ''}" transform="translate(0 18)" d="${SIGN[mark === null ? '?' : mark]}"/>` : '';
      out.push(`<g class="setseen-c${H.c}"><g data-k="h${i}" transform="translate(${f1(x)} ${f1(y)}) scale(${f1(s * (up ? 100 : 70)) / 100})" class="setseen-head${v === null || half ? ' setseen-gone' : ''}">${head(k, { look: dir, held })}</g><g transform="translate(${f1(x)} ${f1(yR)}) scale(${f1(s * 100) / 100})">${pot}${lid}${badge}</g></g><text class="setseen-name" x="${f1(x)}" y="${f1(L.stage - 3)}" text-anchor="middle" font-size="${f1(12 * L.fs)}">${k}</text>`);
    });
    return `<svg class="setseen-svg" width="${L.W}" height="${L.stage}" viewBox="0 0 ${L.W} ${L.stage}" aria-hidden="true">${out.join('')}</svg>`;
  }
  const icon = held => `<svg viewBox="0 0 24 24" class="setseen-icon" aria-hidden="true">${held ? `<path class="setseen-hand" d="${HAND}"/>` : `<path class="setseen-look" d="${EYE}"/><circle class="setseen-k" cx="12" cy="12" r="3.200"/>`}</svg>`;
  /** One run on the tape: up is a head above the line, down is the line alone. */
  const cells = (d, q, tick, here) => `<i class="setseen-how${here ? ' setseen-here' : ''}">${icon(q.h.length > 0)}</i>${d.who.map((k, i) => { const held = q.h.includes(i), H = HEAD[k]; return `<i class="setseen-cell setseen-c${H.c}${held ? ' setseen-held' : ''}${here ? ' setseen-here' : ''}"><svg viewBox="-24 -13 48 26" aria-hidden="true">${q.s[i] ? `<g transform="translate(0 -1.500) scale(.66)">${H.body}</g>` : ''}<path class="setseen-floor" d="M-12 9.500h24"/>${held ? `<g transform="translate(-24.500 -11) scale(.72)"><path class="setseen-hand" d="${HAND}"/></g>` : ''}</svg></i>`; }).join('')}<i class="setseen-tick${here ? ' setseen-here' : ''}">${tick ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m4 13 5 5L20 6"/></svg>' : ''}</i>`;
  /** The next run as the last line of the tape, where one tests: what is known of it, and what is asked. */
  function nextRow(d, w) {
    const { hold, see } = setup(d); return `<div class="setseen-run setseen-next" data-at="next" aria-label="The next run"><i class="setseen-how"><svg viewBox="0 0 24 24" class="setseen-icon" aria-hidden="true"><path class="setseen-to" d="M5 12h12M12.500 6.500 18.500 12l-6 5.500"/></svg></i>${d.who.map((k, i) => {
      const H = HEAD[k], held = hold[i] !== undefined, eye = see[i] !== undefined, m = held ? hold[i] : eye ? see[i] : w.m[d.ask.indexOf(i)], q = m === null || m === '?';
      return `<i class="setseen-cell setseen-c${H.c}${held ? ' setseen-held' : ''}${!held && !eye ? ' setseen-mine' : ''}"><svg viewBox="-24 -13 48 26" aria-hidden="true">${q ? `<path class="setseen-what${m === '?' ? ' setseen-set' : ''}" transform="translate(0 -1) scale(1.500)" d="${SIGN['?']}"/>` : `${m ? `<g transform="translate(0 -1.500) scale(.66)">${H.body}</g>` : ''}<path class="setseen-floor" d="M-12 9.500h24"/>`}${held ? `<g transform="translate(-24.500 -11) scale(.72)"><path class="setseen-hand" d="${HAND}"/></g>` : eye ? `<g transform="translate(-24.500 -8.500) scale(.62)"><path class="setseen-look" d="${EYE}"/><circle class="setseen-k" cx="12" cy="12" r="3.500"/></g>` : ''}</svg></i>`;
    }).join('')}<i class="setseen-tick"></i></div>`;
  }
  const said = (d, q) => (q.h.length ? q.h.map(i => `${nm(d, i)} held ${pose(q.s[i])}`).join(', ') : 'only watched') + ': ' + d.who.map((k, i) => `${k} ${pose(q.s[i])}`).join(', ');

  /* ---------- the film: what happens after Check ---------- */
  const setup = d => ({ hold: pairs(d.hold), see: pairs(d.see) });
  /** The order in which it becomes clear what everybody does, in this wiring: the held and the seen first, then who watches them, and so on; back from somebody who is seen to the one it watches. */
  function waves(d, w, s) {
    const { hold, see } = setup(d), on = new Set(d.hold.concat(d.see).map(x => x[0])), out = [], n = w.length;
    for (;;) {
      let l = seq(n).filter(i => !on.has(i) && w[i] && on.has(w[i][0])), live = l.slice(); if (!l.length) { const back = seq(n).filter(i => on.has(i) && hold[i] === undefined && w[i] && !on.has(w[i][0])); if (back.length) { l = [w[back[0]][0]]; live = [back[0]]; } }
      if (!l.length) { const f = seq(n).filter(i => !on.has(i)); if (!f.length) break; l = [f.find(i => !w[i]) !== undefined ? f.find(i => !w[i]) : f[0]]; live = []; } l.forEach(i => on.add(i)); out.push({ l, live });
    }
    void see; void s; return out;
  }
  /** Two ways in which everybody who can't be known does one thing here and the other there. */
  function twin(d, W, A) { const open = d.ask.filter((_, k) => marksOf(d, W)[k] === '?'); let best = null, most = 0; for (const x of W) { const c = open.filter(i => x.s[i] !== A.s[i]).length; if (c > most) { most = c; best = x; } } return best; }
  const real = (d, W) => W.find(x => TR.same(x.w, d.w)) || W[0];
  /** The arrows that are drawn: a wiring with '?' where one is missing. */
  const drawn = d => d.w.map((x, i) => d.draw[i] ? x : '?');
  /** The runs with one hand that settle, together with the runs that were only watched, what this one will do: one, or if one isn't enough, all of them. */
  const against = (it, x) => { const d = D(it), v = it.answer[d.ask.indexOf(x)], free = d.tape.filter(q => !q.h.length), l = seq(d.tape.length).filter(t => d.tape[t].h.length === 1 && (d.tape[t].h[0] !== x || d.hold.length === 1 && d.tape[t].s[d.hold[0][0]] === d.tape[t].s[x])); const settles = t => { const W = ways(d, free.concat(t.map(k => d.tape[k]))); return W.length > 0 && W.every(y => y.s[x] === v); }, one = l.find(t => settles([t])); return one !== undefined ? [one] : settles(l) ? l : []; };
  /** What an answer sets going: { end, say, l: scenes }. */
  function film(it, a, w) {
    const d = D(it), fed = w ? w.fed : d.good, S = solve(d, fed), truth = it.answer, right = TR.same(a, truth), { hold, see } = setup(d), l = [], marks = pairs(d.ask.map((i, k) => [i, a[k]])), k = d.ask.findIndex((_, j) => a[j] !== truth[j]), x = k < 0 ? null : d.ask[k], add = (sc, ok) => l.push(Object.assign({ st: d.who.map((_, i) => hold[i] !== undefined ? hold[i] : see[i] !== undefined ? see[i] : null), hold, see, marks, good: [] }, sc, { ok: ok !== false, t: l.length }));
    const done = say => ({ end: right ? 'right' : 'breaks', say, l });
    /** Plays the next run in one wiring; stops at `at`, if that one is not to go on. */
    const go = (A, first, at) => {
      if (d.draw && first === SURE && sole) { if (d.draw.includes(0)) add({ wires: A.w, live: d.draw.map((x, i) => x ? -1 : i), cap: 'The missing arrow.' }); }
      else { add({ wires: A.w, cap: (first === SURE && !sole ? 'One way that fits.' : first) + (A.w.some(q => q && q[1]) ? ' (≠ the opposite)' : '') }); add({ wires: A.w, ticks: true, cap: first === SURE && !sole && !S.marks.includes('?') ? 'Others fit, too. They all say the same.' : 'It fits every run on the tape.' }); } const st = d.who.map((_, i) => hold[i] !== undefined ? hold[i] : see[i] !== undefined ? see[i] : null), good = [];
      for (const q of waves(d, A.w, A.s)) { q.l.forEach(i => { st[i] = A.s[i]; if (d.ask.includes(i) && (truth[d.ask.indexOf(i)] === A.s[i] || truth[d.ask.indexOf(i)] === '?') && marks[i] === truth[d.ask.indexOf(i)]) good.push(i); }); const stop = at !== undefined && q.l.includes(at); add({ wires: A.w, ticks: !(d.draw && !d.draw.includes(0)), live: q.live, st: st.slice(), good: good.slice(), bad: stop ? at : undefined, cap: 'The next run.' }, !stop); if (stop) return; }
    };
    const W = S.W.length ? S.W : [{ w: d.w, s: play(d.w, hold, see) }], A = real(d, W), SURE = 'This is who watches whom.', sole = W.every(y => TR.same(y.w, W[0].w));      // said only where the tape leaves one wiring
    if (right) {
      go(A, truth.includes('?') ? 'It could be like this.' : SURE); if (truth.includes('?')) { const B = twin(d, W, A); if (B) go(B, 'Or like this.'); }
      const left = d.tests ? possible(d, fed) : 1, par = left > 1 ? ` ${NUM[left]} answers were still open.` : d.tests && fed.length > d.good.length ? ` ${NUM[d.good.length]} ${d.good.length === 1 ? 'test' : 'tests'} would have done.` : ''; return done(sum(d, a) + par);
    }
    /* heights 1 to 4: first the run that says no, on the stage and marked on the tape, then the next run up to the mark that was wrong */
    if (d.easy && S.marks[k] !== '?') {
      const j = A.w[x] && A.w[x][0]; if (d.draw && d.draw.every(y => y)) { go(A, SURE, x); return done(`${cap(nm(d, x))}’s arrow comes from ${nm(d, j)}, and ${nm(d, j)} is ${pose(A.s[j])}.`); }
      const T = against(it, x), q = d.tape[T[0]]; if (q && !(d.draw && d.draw[x])) { T.forEach((t, i) => { const z = d.tape[t]; add({ st: z.s, hold: pairs(z.h.map(i => [i, z.s[i]])), see: {}, marks: {}, here: t, wires: d.draw ? drawn(d) : undefined, cap: i ? 'And at this one.' : 'Look at this run.' }); }); go(A, SURE, x); if (q.h[0] === x) return done(`${cap(nm(d, x))} took ${nm(d, d.hold[0][0])} along, not the reverse. So ${nm(d, x)} is ${pose(A.s[x])}.`); if (T.length > 1) return done(`Neither ${nm(d, q.h[0])} nor ${nm(d, d.tape[T[1]].h[0])} took ${nm(d, x)} along. So it’s ${pose(A.s[x])}.`); return done(`When ${nm(d, q.h[0])} was held, ${nm(d, x)} ${q.s[x] === q.s[q.h[0]] ? 'went' : 'didn’t go'} along. So it’s ${pose(A.s[x])}.`); }
      if (d.draw) { go(A, SURE, x); return done(`${cap(nm(d, x))}’s arrow comes from ${nm(d, j)}, and ${nm(d, j)} is ${pose(A.s[j])}.`); }
    }
    if (a[k] === '?') {
      if (S.marks[k] === '?') {      // a test would settle it: two ways that fit so far, and which hold tells them apart; not which of the two it is
        go(W.find(y => y.s[x] === 1), 'It could be like this.'); go(W.find(y => y.s[x] === 0), 'Or like this.', x); const rest = d.good.filter(i => !fed.includes(i)), h = rest.find(i => solve(d, fed.concat([i])).marks[k] !== '?');
        return done(`Both fit so far. ${h === undefined ? `Test ${names(d, rest)}` : `Hold ${nm(d, h)} for a test`}, and you know.`);
      }
      go(A, 'One way that fits.', W.every(y => TR.same(y.w, A.w)) ? x : undefined);
      const B = W.find(y => !TR.same(y.w, A.w)); if (B) go(B, 'Another way that fits.', x); return done(`Every way that fits the runs has ${nm(d, x)} ${pose(truth[k])}.`);
    }
    /* as long as a test is missing, both stories fit, and the real one isn't shown if another does */
    const open = S.marks[k] === '?', B = d.tests && open && (W.find(y => y.s[x] !== a[k] && d.ask.some((q, j) => y.s[q] !== truth[j])) || W.find(y => y.s[x] !== a[k] && !TR.same(y.w, d.w))) || (A.s[x] !== a[k] ? A : W.find(y => y.s[x] !== a[k]) || A); go(B, open ? 'It could be like this.' : SURE, x);
    return done(`This fits every run${open ? ', too' : ''}, and in it ${nm(d, x)} is ${pose(B.s[x])}.`);
  }

  /* ---------- the plate ---------- */
  const scene = (it, w) => {
    const d = D(it), { hold, see } = setup(d); if (w.won) { const l = film(it, w.m, w).l; return Object.assign({}, l[l.length - 1]); }
    if (w.mode === 'test') { const i = w.fresh ? w.fed[w.fed.length - 1] : null, t = i === null ? null : test(d, i); return { st: t ? t.s : d.now, hold: t ? { [i]: t.s[i] } : {}, pick: w.x === null ? undefined : w.x, cap: tests(d, w) }; }
    return { st: d.who.map((_, i) => hold[i] !== undefined ? hold[i] : see[i] !== undefined ? see[i] : w.m[d.ask.indexOf(i)] === '?' ? '?' : w.m[d.ask.indexOf(i)]), hold, see, marks: pairs(d.ask.map((i, k) => [i, w.m[k]])), sel: d.ask[w.s], wrong: (w.off || []).map(k => d.ask[k]), good: w.off ? d.ask.filter((_, k) => !w.off.includes(k) && !(w.new || []).includes(k)) : [], wires: d.draw ? drawn(d) : undefined, cap: d.easy ? `The next run. Below: ${d.tape.length > 1 ? 'runs' : 'a run'} before it.` : d.tests ? 'The next run.' : 'The next run. No tests this time.' };
  };
  const tests = (d, w) => { const l = left(d, w); return l < 1 ? 'No tests left. Tap Answer.' : w.fed.length ? `${l} ${l === 1 ? 'test' : 'tests'} left.` : `You have ${l} ${l === 1 ? 'test' : 'tests'}.`; };
  /** Where a finger goes: the asked ones, or all of them while one tests. */
  function hits(it, w, L) {
    const d = D(it), test_ = w.mode === 'test', l = w.won ? [] : test_ ? seq(d.who.length) : d.ask; return l.map(i => { const k = d.ask.indexOf(i), v = test_ ? d.now[i] : w.m[k], on = test_ ? w.x === i : d.ask[w.s] === i; return `<button class="setseen-hit" data-do="${test_ ? 'n' : 'c'}${i}" data-at="p${i}" aria-pressed="${on}" aria-label="${d.who[i]}, ${test_ ? 'now ' + pose(v) : v === null ? 'no mark yet' : v === '?' ? 'can’t be known' : pose(v)}${!test_ && (w.off || []).includes(k) ? ', not right yet' : ''}"${test_ && left(d, w) < 1 ? ' disabled' : ''} style="left:${f1(L.x(i) - L.cw / 2 + 1)}px;top:${f1(L.top - 2)}px;width:${f1(L.cw - 2)}px;height:${f1(L.stage - L.top + 2)}px"></button>`; }).join('');
  }
  const row = (d, q, k, L, cls, tick) => `<div class="setseen-run${cls}" data-at="t${k}" data-k="t${k}" aria-label="${TR.esc(said(d, q))}">${cells(d, q, tick)}</div>`;
  function plate(it, w, box) {
    const d = D(it), L = measure(d, box, w.fed.length + Math.max(0, left(d, w))), sc = scene(it, w), tape = tapeOf(d, w.fed), n = d.tape.length, free = Math.max(0, L.runs - tape.length - (d.tests ? 1 : 0)); seen = { w: box.w, h: box.h, more: w.fed.length + Math.max(0, left(d, w)) };
    return `<div class="setseen" style="width:${L.W}px;height:${L.H}px;--side:${L.side}px;--tick:${L.tick}px;--n:${d.who.length};--rh:${L.rh}px"><div class="setseen-stage" style="height:${L.stage}px"><div data-at="stage">${stage(d, sc, L)}${sc.wires && !d.draw ? '' : rule(d, L)}</div>${hits(it, w, L)}</div>`
      + `<p class="setseen-cap" data-at="cap" style="height:${L.line}px">${TR.esc(sc.cap || '')}</p><div class="setseen-tape">${tape.map((q, k) => row(d, q, k, L, (k >= n ? ' setseen-own' : '') + (w.fresh && k === tape.length - 1 ? ' setseen-new' : ''), sc.ticks)).join('')}${seq(free).map(() => '<div class="setseen-run setseen-free"></div>').join('')}${d.tests ? nextRow(d, w) : ''}</div></div>`;
  }

  /* ---------- the lower part ---------- */
  const KEYS = [['up', 1, 'Up'], ['down', 0, 'Down'], ['unk', '?', 'Can’t be known']], sign = v => `<svg viewBox="-9 -8 18 16" aria-hidden="true"><path d="${SIGN[v]}"/></svg>`;
  function tools(it, w) {
    const d = D(it), l = left(d, w); if (w.mode === 'test') {
      const x = w.x, old = x !== null && there(d, w.fed, x); return `<div class="setseen-foot"><span class="setseen-hint">${l < 1 ? '' : x === null ? 'Hold one: who goes with it?' : old ? 'That stands on the tape already.' : `${cap(nm(d, x))} is ${pose(d.now[x])} now.`}</span><button class="key setseen-try" data-do="hold"${l < 1 || x === null || old ? ' disabled' : ''}>${l < 1 ? 'No tests left' : x === null ? 'First tap an animal' : `Hold it ${pose(1 - d.now[x])}`}</button></div>`;
    }
    return `<div class="setseen-keys${d.tests ? ' setseen-four' : d.sure ? ' setseen-two' : ''}">${KEYS.filter(k => !(d.sure && k[1] === '?')).map(([id, v, t]) => `<button class="key${w.m[w.s] === v ? ' on' : ''}" data-do="${id}" aria-pressed="${w.m[w.s] === v}">${sign(v)}<span>${t}</span></button>`).join('')}${d.tests ? `<button class="key setseen-back" data-do="back"${l < 1 ? ' disabled' : ''}>${l < 1 ? 'No tests left' : 'Test more'}</button>` : ''}</div>`;
  }

  /* ---------- taps ---------- */
  const put = (w, o) => { const n = Object.assign({}, w, o); delete n.fresh; delete n.fixed; return n; };
  const start = it => { const d = D(it); return { mode: d.tests ? 'test' : 'ask', x: null, fed: [], m: d.ask.map(() => null), s: 0 }; };
  function tap(it, w, id) {
    const d = D(it), i = +id.slice(1); if (w.won) return w;
    if (w.mode === 'test') {
      if (id === 'main') return put(w, { mode: 'ask', x: null }); if (left(d, w) < 1) return w; if (/^n\d$/.test(id) && d.who[i]) return w.x === i ? w : put(w, { x: i });
      return id === 'hold' && w.x !== null && !there(d, w.fed, w.x) ? Object.assign(put(w, { fed: w.fed.concat([w.x]), x: null }), { fresh: true, fixed: true }) : w;
    }
    if (id === 'back') return d.tests && left(d, w) > 0 ? put(w, { mode: 'test', x: null }) : w; if (/^c\d$/.test(id)) { const k = d.ask.indexOf(i); return k < 0 || k === w.s ? w : put(w, { s: k }); }
    const K = KEYS.find(x => x[0] === id); if (!K || d.sure && K[1] === '?') return w; const m = w.m.slice(); m[w.s] = K[1]; let s = w.s; const o = w.off ? { off: w.off.filter(k => k !== w.s), new: (w.new || []).concat([w.s]) } : {}; for (let q = 1; q <= m.length; q++) { const j = (w.s + q) % m.length; if (m[j] === null || o.off && o.off.includes(j)) { s = j; break; } } return put(w, Object.assign({ m, s }, o));      // after a miss the next one that was wrong is at hand
  }
  function main(it, w) {
    const d = D(it); if (w.mode === 'test') return { label: 'Answer', ready: true, final: false }; const no = w.m.findIndex(x => x === null);
    return { label: 'Check', ready: no < 0, final: true, why: no < 0 ? undefined : `What does ${nm(d, d.ask[no])} do?` };
  }
  function keys(it, w) { const d = D(it), m = {}; if (w.mode === 'test') { d.who.forEach((_, i) => { m[i + 1] = 'n' + i; }); m['+'] = 'hold'; return m; } d.ask.forEach((i, k) => { m[k + 1] = 'c' + i; }); return Object.assign(m, { ArrowUp: 'up', ArrowDown: 'down' }, d.sure ? {} : { '?': 'unk' }, d.tests ? { t: 'back' } : {}); }
  const fill = (it, a) => ({ mode: 'ask', x: null, fed: D(it).good.slice(), m: a.slice(), s: 0 });
  const judge = (it, a) => ({ right: TR.same(a, it.answer) });

  /* ---------- run, tell ---------- */
  /** Every scene: the stage, the line below it, and the ticks on the tape when they change. */
  function steps(it, l, fed) {
    const d = D(it), L = measure(d, { w: seen.w, h: seen.h }, seen.more), tape = tapeOf(d, fed); let ticks = false;
    return l.flatMap(s => { const o = [{ at: 'cap', show: TR.esc(s.cap || ''), ok: s.ok, t: s.t }, { at: 'stage', show: stage(d, s, L) + (s.wires && !d.draw ? '' : rule(d, L)), ok: s.ok, t: s.t }]; if (s.here !== undefined) o.unshift({ at: 't' + s.here, show: cells(d, tape[s.here], ticks, true), ok: true, t: s.t }); if (!!s.ticks !== ticks) { ticks = !!s.ticks; tape.forEach((q, k) => o.unshift({ at: 't' + k, show: cells(d, q, ticks && !l.some(z => z.here === k), l.some(z => z.here === k)), ok: true, t: s.t })); } if (s.bad !== undefined) o.push({ at: 'p' + s.bad, ok: false, t: s.t }); return o; });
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
    if (d.draw && !ways(d, []).some(y => y.s[x] === a[k])) return { at: 'p' + x };      // the arrows alone say no
    for (let n = 1; n <= tape.length; n++) if (!ways(d, tape.slice(0, n)).some(y => y.s[x] === a[k])) return { at: 't' + (n - 1) }; return { at: 'p' + x };
  }
  /** For the log: how much of what was still possible each test was expected to remove, against the best one there was. */
  function rate(d, fed) { const W = fits(d, tapeOf(d, fed)), free = freeNow(d), worth = i => { const c = {}; for (const w of W) { const f = {}; w.forEach((x, j) => { if (!x) f[j] = d.now[j]; }); const s = play(w, { [i]: 1 - d.now[i] }, f).join(''); c[s] = (c[s] || 0) + 1; } return 1 - Object.values(c).reduce((a, n) => a + (n / W.length) ** 2, 0); }; void free; return d.who.map((_, i) => there(d, fed, i) ? 0 : worth(i)); }
  const testsOf = (it, w) => w.fed.map((i, k) => { const l = rate(D(it), w.fed.slice(0, k)), best = Math.max(...l); return best > 1e-9 ? +(l[i] / best).toFixed(2) : 0; });

  /* ---------- words, small picture ---------- */
  function words(it, w) {
    const d = D(it), tape = tapeOf(d, w.fed); return `${RULE(d)} ${d.who.length} animals: ${d.who.join(', ')}. ${d.draw ? d.who.map((k, i) => !d.draw[i] ? `The arrow of the ${k} is missing. ` : d.w[i] ? `An arrow from the ${d.who[d.w[i][0]]} to the ${k}. ` : `The ${k} leads. `).join('') : ''}${tape.map((q, k) => `Run ${k + 1}${q.own ? ', your test' : ''}, ${said(d, q)}.`).join(' ')} ` + (w.mode === 'test' ? `Now: ${d.who.map((k, i) => `${k} ${pose(d.now[i])}`).join(', ')}. ${tests(d, w)}` : `The next run: ${d.hold.map(([i, v]) => `${nm(d, i)} held ${pose(v)}`).concat(d.see.map(([i, v]) => `${nm(d, i)} seen ${pose(v)}`)).join(', ')}. ${d.ask.map((i, k) => `${cap(nm(d, i))}: ${w.m[k] === null ? 'no mark yet' : w.m[k] === '?' ? 'can’t be known' : pose(w.m[k])}`).join('. ')}.`);
  }
  function thumb(it, box) { const d = D(it), L = measure(d, { w: 300, h: 200 }), A = real(d, solve(d, d.good).W), h = L.stage + 2; return stage(d, { st: A.s, hold: pairs(d.hold), see: pairs(d.see), wires: A.w }, L).replace(/<svg [^>]*>/, `<svg class="setseen-svg" width="${box.w}" height="${box.h}" viewBox="0 0 ${L.W} ${f1(h)}">`); }
  /** On the card at the end of a round: the runs of the tape once more, on stage. */
  const demo = it => { const d = D(it), L = measure(d, { w: seen.w, h: seen.h }, seen.more); return d.tape.map((q, k) => ({ at: 'stage', show: stage(d, { st: q.s, hold: pairs(q.h.map(i => [i, q.s[i]])) }, L), ok: true, t: k })); };
  /** States the fit test should look at: somebody chosen, the longest tape, every kind of mark. */
  const looks = it => { const d = D(it), l = [], all = d.tests ? seq(d.who.length).filter(i => !there(d, [], i)) : []; if (d.tests) l.push({ mode: 'test', x: all[0], fed: [], m: d.ask.map(() => null), s: 0 }, { mode: 'test', x: null, fed: all.slice(0, d.tests), m: d.ask.map(() => null), s: 0, fresh: true }, { mode: 'test', x: all[all.length - 1], fed: all.slice(0, d.tests), more: 1, m: d.ask.map(() => null), s: 0 }); l.push({ mode: 'ask', x: null, fed: d.tests ? all.slice(0, d.tests) : [], m: d.ask.map((_, k) => [d.sure ? 0 : '?', 1, 0, null][k % 4]), s: 0 }); return l; };

  TR.place({
    id: 'setseen', name: 'Set or seen', version: 1,
    how: 'Each line of the tape is one run, and every run starts afresh: a head above the line is up, the line alone is down. An eye: nobody was touched. A hand: this one was held up or down, the others did what they do. An arrow goes from the one that is watched to the one that watches. If you have tests, tap an animal and hold it. Mark what the others do next. Where up and down both fit the tape, it can’t be known.',
    levels: ['Follow the arrows', 'Together, or following?', 'Hold it and see', 'Two stories, one tape', 'Two hands', 'Opposites and groups'],
    ideas: [], script: {}, controls: () => null,
    start, plate, tools, tap, main, value: (it, w) => w.m.slice(), fill, judge, keys, run, tell, refuted, tests: testsOf, looks, words, demo, thumb,
    toolsHeight: () => 58,
    why: it => D(it).why,
    /* for the ideas and the tests */
    S: { play, fits, ways, solve, marksOf, tapeOf, test, there, left, rate, film, names, nm, and, pose, cap, sum, question, RULE, HEAD, stage, measure, ringless, waves, twin, pairs, seq, cells }
  });
})();
