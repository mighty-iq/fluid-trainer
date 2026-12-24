/* Three cups. The Rival hides a stone under one of the cups, again and again, and there is a habit in it. A tap on a cup is a call; it is answered at once and stays.

   item.data = { n: how many cups, s, q: the times before the player came: where the stone was, where somebody looked (null: nobody did),
                 cue: null | 'eyes' | 'hat' | 'chip', cues: [for every time: where he looks, 1 = the hat is up, where the cracked cup stands],
                 a: the habit, b: the habit from time `at` on or null, odd: [time, cup] one time that is out of the habit, or null, need: finds that win, lives: the miss that loses, why; lesson, good: only in the guided game }
   A habit is a list, see `next`. Times count from 0, the rows on the screen from 1.
   answer = the calls, [cup, cup, …]. Right if they win. After a lost game a second one goes on where it stopped: three finds, before two misses.
   work   = { c: [calls], again: true in the second game, fresh: a call was just made, fixed }
   What the screen says is all there is to know; nothing on it says that a habit can end. */
(function () {
  'use strict';
  const TR = globalThis.TR, D = it => it.data, same = TR.same, f1 = x => String(Math.round(x * 10) / 10), seq = n => Array.from({ length: n }, (_, i) => i), mod = (x, n) => ((x % n) + n) % n, ROWS = 12;
  const NUM = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'], num = n => NUM[n] || String(n), cap = s => s[0].toUpperCase() + s.slice(1);

  /* ---------- habits ----------
     R = { n, s: where the stone was, q: where somebody looked, cue, skip: an odd time or null }. next(h, R, t) is the cup for time t.
     After an odd time a habit goes on from where the stone was seen. Only the two that repeat a fixed row of places (`back`, `song`) keep their beat: they leave the odd time out, if they are told it (skip).
     ['step', k] k cups on, round and round · ['stay'] · ['back'] where it was the time before last · ['pair', k] twice under each cup, then k on · ['bounce'] to the end and back · ['flip'] from one end to the other
     ['look', k] k beside the last look · ['flook'] across from the last look · ['if', h, g] h if it was found, g if it was missed · ['song', m] the same m places again · ['home', c, k] every second time cup c, in between k on
     ['cue', k] k beside the sign · ['cueflip'] across from it · ['hat', h, g] h if the hat is up, else g
     only as other readings, no puzzle uses them: ['three', k] three times under each · ['old'] where the look before last was · ['alt', j, k] j on, k on, in turn · ['tired', k] on by k once it was found twice · ['retrace'] the same way back · ['never'] neither where it was nor where the look was */
  function next(h, R, t) {
    const n = R.n, a = R.s[t - 1], b = R.s[t - 2], l = R.q[t - 1];
    switch (h[0]) {
      case 'step': return mod(a + h[1], n);
      case 'stay': return a;
      case 'look': return mod(l + h[1], n);
      case 'back': return t - 2 === R.skip ? R.s[t - 4] : b;
      case 'pair': return a === b ? mod(a + h[1], n) : a;
      case 'bounce': return a === n - 1 ? a - 1 : a === 0 ? 1 : a + (b > a ? -1 : 1);
      case 'flip': return n - 1 - a;
      case 'flook': return n - 1 - l;
      case 'if': return next(l === a ? h[1] : h[2], R, t);
      case 'song': return R.s[t - h[1] === R.skip ? t - 2 * h[1] : t - h[1]];
      case 'home': { if (a !== h[1]) return h[1]; const x = mod(b + h[2], n); return x === h[1] ? mod(x + h[2], n) : x; }
      case 'cue': return mod(R.cue[t] + h[1], n);
      case 'cueflip': return n - 1 - R.cue[t];
      case 'hat': return next(R.cue[t] ? h[1] : h[2], R, t);
      case 'three': return a === b && b === R.s[t - 3] ? mod(a + h[1], n) : a;
      case 'old': return R.q[t - 2];
      case 'alt': return mod(a + (mod(a - b, n) === mod(h[1], n) ? h[2] : h[1]), n);
      case 'tired': return l === a && a === b && R.q[t - 2] === b ? mod(a + h[1], n) : a;
      case 'retrace': return R.s[2 * (R.v - 1) - t];
      default: return a !== l && n === 3 ? 3 - a - l : mod(a + 1, n);
    }
  }
  /** How many times have to have been before a habit says something. */
  const needs = h => ({ back: 2, pair: 2, bounce: 2, home: 2, three: 3, old: 2, alt: 2, tired: 2, cue: 0, cueflip: 0, retrace: 0 })[h[0]] || (h[0] === 'song' ? h[1] : h[0] === 'cue' || h[0] === 'cueflip' || h[0] === 'retrace' ? 0 : 1);
  const right = k => k > 0 ? 'right' : 'left';
  /** A habit in a few words, and as the end of "First …" or "From time 8 on …". */
  function say(d, h) {
    const C = d.cue === 'chip' ? 'the cracked cup' : 'where he looks', W = d.cue === 'chip' ? 'the cracked cup' : 'where he looked', k = h[1];
    switch (h[0]) {
      case 'step': return [`${k === 2 ? 'Two' : 'One'} to the ${right(k)}`, `it went ${k === 2 ? 'two cups' : 'one cup'} to the ${right(k)} each time`];
      case 'stay': return ['Always the same cup', 'it stayed where it was'];
      case 'look': return k ? [`${cap(right(k))} of the last look`, `it went one to the ${right(k)} of the last look`] : ['Where the last look was', 'it went where the last look was'];
      case 'back': return ['To and fro', 'it went to and fro between two cups'];
      case 'pair': return [`Twice, then one to the ${right(k)}`, `it came twice under each cup, then one to the ${right(k)}`];
      case 'bounce': return ['To the end and back', 'it went to the end and back'];
      case 'flip': return ['From end to end', 'it went from one end to the other'];
      case 'flook': return ['Across from the last look', 'it went across from the last look'];
      case 'if': return h[1][0] === 'stay' ? [`Found: it stays. Missed: one ${h[2][1] > 0 ? 'on' : 'back'}`, `it stayed when found and went one to the ${right(h[2][1])} when missed`] : [`Found: one ${k[1] > 0 ? 'on' : 'back'}. Missed: it stays`, `it went one to the ${right(k[1])} when found and stayed when missed`];
      case 'song': return [`The same ${num(k)} again`, `it went the same ${num(k)} places again and again`];
      case 'home': return [`Every second time cup ${k + 1}`, `it came back to cup ${k + 1} every second time`];
      case 'cue': return k ? [`${cap(right(k))} of ${C}`, `it was right beside ${W}, to the ${right(k)}`] : d.cue === 'chip' ? ['Under the cracked cup', 'it was under the cracked cup'] : ['Where he looks', 'it was where he looked'];
      case 'cueflip': return [`Across from ${C}`, `it was across from ${W}`];
      case 'hat': { const go = x => x[0] === 'stay' ? 'it stays' : right(x[1]), went = x => x[0] === 'stay' ? 'stayed' : 'went ' + right(x[1]); return [`Hat up: ${go(k)}. Hat on: ${go(h[2])}`, `it ${went(k)} with the hat up and ${went(h[2])} with the hat on`]; }
    }
  }

  /* ---------- a game ---------- */
  /** Everything after these calls. s: where the stone was, plan: where the habit would have had it at the odd time; R: what the habits go by, which is what everybody can see;
      over: null | 'won' | 'lost'; lostAt: the time at which the first game was lost. A surprise that hasn't come by then doesn't come any more: the second game goes on with the habit there is. */
  function table(d, calls) {
    const R = { n: d.n, s: d.s.slice(), q: d.q.slice(), cue: d.cues, v: d.at, skip: d.odd ? d.odd[0] : null }, T = { s: R.s, q: R.q, R, need: d.need, lives: d.lives, got: 0, miss: 0, over: null, game: 1, lostAt: null, given: d.s.length, plan: {} }, due = d.b ? d.at : d.odd ? d.odd[0] : 0;
    for (const c of calls) {
      if (T.over === 'won' || (T.over && T.game > 1)) break; if (T.over) second(T);
      const t = R.s.length, calm = T.lostAt !== null && due > T.lostAt, x = next(d.b && t >= d.at && !calm ? d.b : d.a, R, t), y = d.odd && d.odd[0] === t && !calm ? d.odd[1] : x; if (y !== x) T.plan[t] = x; R.s.push(y); R.q.push(c);
      if (c === y) T.got++; else T.miss++; if (T.got >= T.need) T.over = 'won'; else if (T.miss >= T.lives) { T.over = 'lost'; if (T.game === 1) T.lostAt = t; }
    }
    return T;
  }
  const second = T => Object.assign(T, { game: 2, over: null, need: 3, lives: 2, got: 0, miss: 0 });
  const view = (it, w) => { const T = table(D(it), w.c); return w.again && T.game === 1 && T.over === 'lost' ? second(T) : T; };
  /** The first time at which the first habit doesn't say where the stone was, or -1. */
  function breaks(d, T) { for (let t = needs(d.a); t < T.s.length; t++) if (next(d.a, T.R, t) !== T.s[t]) return t; return -1; }
  const old = (d, T, t) => t >= needs(d.a) ? next(d.a, T.R, t) : null;

  /* ---------- drawing: the roll ---------- */
  let last = { p: 90, rh: 24, W: 366, m: 48, n: 3 };      // run() gets no box: it draws as big as the plate did
  /** p: width of a lane, so that the lanes stand over the cups; m: what is left on both sides. */
  const lane = (d, W, m) => Math.floor(Math.min(100, (W - 2 * m) / d.n));
  const signed = d => d.cue === 'eyes' || d.cue === 'hat', side = (d, W) => (W < 300 ? { eyes: 62, hat: 50 }[d.cue] || 38 : { eyes: 72, hat: 60 }[d.cue] || 52), signAt = d => d.cue === 'eyes' ? 20 : 15;      // room for the pile and the number, or for the pile and what he does
  function geo(d, box) { const W = Math.floor(Math.min(box.w, 480)), m = side(d, W), p = lane(d, W, m), rh = Math.floor(TR.clamp((box.h - 6) / (ROWS + 1.15), 16, 31) * 10) / 10; return { W, m, p, rh, n: d.n, x0: (W - d.n * p) / 2, H: Math.ceil(rh * (ROWS + 1.15) + 4), low: box.h < 190 }; }
  const eyes = (x, y, h, g, n) => { const r = h * 0.38, k = (g / (n - 1) - 0.5) * 2; return [-1, 1].map(i => `<circle class="moving-white" cx="${f1(x + i * r * 1.08)}" cy="${f1(y)}" r="${f1(r)}"/><circle class="moving-ink" cx="${f1(x + i * r * 1.08 + k * r * 0.6)}" cy="${f1(y)}" r="${f1(r * 0.42)}"/>`).join(''); };
  /** A head with its hat on, or with the hat lifted and tilted. */
  const hatOf = (x, y, h, up) => { const k = h / 26; return `<g transform="translate(${f1(x)} ${f1(y + 0.8 * h / 26)}) scale(${Math.round(k * 100) / 100})"><circle class="moving-white" cx="${up ? -2 : 0}" cy="6" r="5.600"/><path class="moving-hat" transform="${up ? 'translate(2.500 -3.500) rotate(27)' : 'translate(0 1.500)'}" d="M-5.500 1.500v-8q5.500-2 11 0v8ZM-10 2.500q10-3 20 0-10 1.800-20 0Z"/></g>`; };
  const sign = (d, t, x, y, h) => d.cue === 'eyes' ? eyes(x, y, h, d.cues[t], d.n) : hatOf(x, y, h * 1.08, d.cues[t]);
  const number = (d, t, x0, L, y) => signed(d) ? `<text class="moving-no" x="${f1(x0 + d.n * L.p + 5)}" y="${f1(y + 4)}">${t + 1}</text>` : `<text class="moving-no" x="${f1(x0 - 5)}" y="${f1(y + 4)}" text-anchor="end">${t + 1}</text>`;
  /** One row of the roll. o: { ghost: a cup that a habit names, bad: it is wrong, tone: 'a' | 'b' colours the way, plan: where the habit would have put it (an odd time), first } */
  function row(d, T, t, L, o) {
    o = o || {}; const { p, rh, x0 } = L, x = k => x0 + (k + 0.5) * p, y = rh / 2, own = t >= T.given, s = T.s[t], q = T.q[t], r = Math.min(rh * 0.42, 12), odd = o.plan !== undefined, tone = o.tone && !odd ? ' moving-' + o.tone : '', from = T.s[t - 1], right = x0 + d.n * p + (signed(d) ? 19 : 4);
    return `<rect class="moving-ground" x="${f1(x0)}" y="0.500" width="${f1(d.n * p)}" height="${f1(rh - 1)}"/>${number(d, t, x0, L, y)}` + (signed(d) ? sign(d, t, x0 - signAt(d), y, Math.min(rh, 21)) : d.cue === 'chip' ? mini(x(d.cues[t]), y, rh) : '')
      + (o.first ? '' : `<path class="moving-way${tone}" d="M${f1(x(from))} ${f1(y - rh)}L${f1(x(s))} ${f1(y)}"/>`) + (odd ? `<circle class="moving-plan" cx="${f1(x(o.plan))}" cy="${f1(y)}" r="${f1(r * 0.6)}"/>` : '')
      + `<ellipse class="moving-stone${tone}" cx="${f1(x(s))}" cy="${f1(y)}" rx="${f1(r * 0.76)}" ry="${f1(r * 0.6)}"/>` + (q === null ? '' : `<circle class="moving-ring${own ? ' moving-own' : ''}" cx="${f1(x(q))}" cy="${f1(y)}" r="${f1(r)}"/>`)
      + (o.ghost === undefined || o.ghost === null ? '' : `<circle class="moving-ghost${o.bad ? ' moving-wrong' : ''}" cx="${f1(x(o.ghost))}" cy="${f1(y)}" r="${f1(r + 2.500)}"/>` + (o.bad ? `<path class="moving-cross" d="M${f1(x(o.ghost) - r * 0.55)} ${f1(y - r * 0.55)}l${f1(r * 1.1)} ${f1(r * 1.1)}m0-${f1(r * 1.1)}l-${f1(r * 1.1)} ${f1(r * 1.1)}"/>` : `<path class="moving-tick" d="M${f1(right)} ${f1(y)}l3.500 4 6-8"/>`));
  }
  /** What the signs in the rows mean. It stands right above the first row as long as there is room: at the start always, for the first calls. */
  function legend(T, L) {
    const n = Math.min(ROWS, T.s.length), top = (ROWS - n) * L.rh + 2 - 25, pic = x => `<svg viewBox="-10 -10 20 20" width="17" height="17" aria-hidden="true">${x}</svg>`; if (top < 0 || L.low) return '';
    return `<p class="moving-legend" data-k="legend" style="top:${f1(top)}px"><span>${pic('<ellipse class="moving-stone" rx="7.600" ry="6"/>')}stone</span>${T.q[0] === null ? '' : `<span>${pic('<circle class="moving-ring" r="8.500"/>')}somebody looked</span>`}${T.s.length > T.given ? `<span>${pic('<circle class="moving-ring moving-own" r="8.200"/>')}you${L.W < 300 ? '' : ' looked'}</span>` : ''}</p>`;
  }
  /** The cracked cup, small, behind what lies in this lane. */
  const mini = (x, y, rh) => { const k = rh / 31; return `<g transform="translate(${f1(x)} ${f1(y)}) scale(${Math.round(k * 100) / 100})"><path class="moving-mini" d="M-15 12-11-11q11-3 22 0l4 23q-15 3-30 0Z"/><path class="moving-crack" d="M12 11.500 8 5l3-3-4-5"/></g>`; };
  /** A pile of stones on either side, yours and his, with the name on top. */
  function pile(x, y, L, n, of, cls, name) { const g = Math.min(18, (L.rh * ROWS - 14) / Math.max(8, of)), r = Math.min(6.5, g * 0.4); return seq(of).map(i => `<ellipse class="moving-slot${i < n ? ' moving-' + cls : ''}" cx="${f1(x)}" cy="${f1(y - 8 - i * g)}" rx="${f1(r * 1.15)}" ry="${f1(r * 0.92)}"/>`).join('') + `<text class="moving-name moving-${cls}" x="${f1(x)}" y="${f1(y - 8 - of * g + g / 2 - 5)}" text-anchor="middle">${name}</text>`; }
  function roll(it, T, L) {
    const d = D(it), all = T.s.length, from = Math.max(0, all - ROWS), n = all - from, first = (ROWS - n) * L.rh + 2, ask = first + n * L.rh, { x0, p, rh } = L, live = !T.over;
    const lanes = seq(d.n + 1).map(k => `<path class="moving-lane${k % d.n ? '' : ' moving-end'}" d="M${f1(x0 + k * p)} ${f1(first)}V${f1(ask + rh)}"/>`).join('');
    const rows = seq(n).map(i => { const t = from + i; return `<g class="moving-row" data-at="r${t}" data-k="r${t}" transform="translate(0 ${f1(first + i * rh)})">${row(d, T, t, L, { first: !i })}</g>`; }).join('');
    const open = `<g class="moving-row"${live ? ` data-k="r${all}"` : ''} transform="translate(0 ${f1(ask)})"><rect class="moving-ask" x="${f1(x0)}" y="1" width="${f1(d.n * p)}" height="${f1(rh - 1)}"/>${live ? number(d, all, x0, L, rh / 2) + (d.cue === 'chip' ? mini(x0 + (d.cues[all] + 0.5) * p, rh / 2, rh) : d.cue ? sign(d, all, x0 - signAt(d), rh / 2, Math.min(rh, 21)) : '') + seq(d.n).map(k => `<text class="moving-q" x="${f1(x0 + (k + 0.5) * p - (d.cue === 'chip' && k === d.cues[all] ? rh * 0.16 : 0))}" y="${f1(rh / 2 + 5)}" text-anchor="middle">?</text>`).join('') : ''}</g>`;
    const base = ask + rh - 1, far = L.W < 300 ? { eyes: 51, hat: 40 }[d.cue] || 30 : { eyes: 59, hat: 47 }[d.cue] || 36, right = L.W < 300 ? 30 : 36; return `<svg class="moving-roll" viewBox="0 0 ${L.W} ${L.H}" width="${L.W}" height="${L.H}" aria-hidden="true">${open}${rows}${lanes}${pile(x0 - far, base, L, T.got, T.need, 'yo', 'You')}${pile(x0 + d.n * p + (signed(d) ? right + 4 : right - 5), base, L, T.miss, T.lives, 'rv', 'Rival')}</svg>`;
  }

  /* ---------- drawing: the Rival and the cups ---------- */
  const LID = '<path class="moving-ln" d="M16.500 31.500q5-2.500 10.500-.5M33 31q5.500-2 10.500.5"/>';
  const FACE = {
    calm: (g => `${eyes(30, 35, 14, g, 3)}${LID}<path class="moving-ln" d="M24 47h12"/>`), won: () => '<path class="moving-ln" d="M17 35q4.500-5 9 0M34 35q4.500-5 9 0M23 45.500q8 3 14-3"/>',
    lost: () => '<path class="moving-ln" d="M16 28l8-2M44 28l-8-2"/><circle class="moving-ink" cx="22" cy="35" r="2.500"/><circle class="moving-ink" cx="38" cy="35" r="2.500"/><ellipse class="moving-ln" cx="30" cy="47" rx="3" ry="3.600"/>'
  };
  /** gaze: where he looks, 0 to 2 (1 = at you) · up: he lifts the hat */
  const face = (mood, gaze, up) => `<svg class="moving-face" viewBox="0 -10 60 74" aria-hidden="true"><path class="moving-head" d="M12 24v14c0 11 8 17 18 17s18-6 18-17v-14z"/>${FACE[mood](gaze)}<g transform="${mood === 'lost' ? 'rotate(-11 30 22) translate(0 -4)' : up ? 'translate(0 -9)' : ''}"><path class="moving-hat" d="M15 22v-11q15-7 30 0v11zM6 25q24-7 48 0q-24-3-48 0z"/></g>${up ? '<path class="moving-hand" d="M50 26c4-6 9-4 8 0l-3 12h-8Z"/>' : ''}<path class="moving-tie" d="M30 58l-9-4v8zM30 58l9-4v8z"/></svg>`;
  const HIT = ['“Found.”', '“Hm.”', '“Lucky.”', '“Again, then.”', '“You have good eyes.”', '“That was a present.”'], MISS = ['“Not there.”', '“Over here.”', '“Ha.”', '“Missed me.”'], WON = ['“You read me like a menu.”', '“I need a new trick.”', '“Take the stone. I have more.”', '“Who told you?”'], LOST = ['“The stone stays with me.”', '“I could do this all day.”', '“Thank you for playing.”', '“Nobody finds everything.”'];
  const TELL = { hat: '“My hat gave me away.”', eyes: '“I can’t help looking.”' }, quip = (it, l, k) => l[(TR.hash(it.idea + it.seed) + k) % l.length];      // the k-th of its kind: never the same words twice in a row
  function speech(it, T, w) {
    if (T.over) return T.over === 'won' ? quip(it, TELL[D(it).cue] ? WON.concat(TELL[D(it).cue]) : WON, 0) : quip(it, LOST, 0); if (!w.fresh) return T.game > 1 ? '“Once more: find it three times, before you miss twice.”' : `“Find it ${num(T.need)} times, and you win. Miss it ${num(T.lives)} times, and I win.”`;
    const hit = T.q[T.q.length - 1] === T.s[T.s.length - 1], alike = seq(T.s.length).filter(t => t >= T.given && (T.q[t] === T.s[t]) === hit).length; return T.need - T.got === 1 ? '“One more, and you win.”' : !hit && T.lives - T.miss === 1 ? '“One more miss, and I win.”' : quip(it, hit ? HIT : MISS, alike);
  }
  function rival(it, T, w, mood) { const d = D(it), t = T.s.length, hit = w.fresh && T.q[t - 1] === T.s[t - 1]; return face(mood || (T.over ? T.over === 'won' ? 'lost' : 'won' : 'calm'), d.cue === 'eyes' && !T.over ? d.cues[t] : 1, d.cue === 'hat' && !T.over && d.cues[t]) + `<p class="moving-bubble${hit || T.over ? ' moving-talk' : ''}">${speech(it, T, w)}</p>`; }
  const CUP = '<path class="moving-shade" d="M8 84q37 9 74 0l3 5q-40 9-80 0Z"/><path class="moving-body" d="M12 82 23 17q22-7 44 0l11 65q-33 8-66 0Z"/><path class="moving-band" d="M15.500 61q29.500 7.500 59 0l2 12q-31.500 8-63 0Z"/><path class="moving-shine" d="M29 25 24 52"/>', CRACK = '<path class="moving-break" d="M62 15.500 56 30l8 6-7 13 6 7"/><path class="moving-gap" d="M56 13.500l9 1.500-4 7Z"/>';
  /** The cups on the table. open: the last answer stays in view. After a call the cups go up for a moment by themselves (styles). */
  function cups(it, T, w, L, open) {
    const d = D(it), t = T.s.length - 1, shown = w.fresh || open, now = Math.min(t + (T.over || open ? 0 : 1), d.cues ? d.cues.length - 1 : 0), crack = d.cue === 'chip' ? d.cues[now] : -1, was = d.cue === 'chip' && t >= 0 ? d.cues[t] : -1, h = L.cup;
    /* the cracked cup changes places with the one that stands where it goes */
    const from = k => crack < 0 || !shown || open ? k : k === crack ? was : k === was ? crack : k;
    return `<div class="moving-cups${open ? ' moving-open' : shown ? ' moving-fresh' : ''}" style="width:${d.n * L.p}px;height:${h}px">` + seq(d.n).map(k => {
      const f = from(k), stone = shown && T.s[t] === f, up = shown && (stone || T.q[t] === f);
      return `<button class="moving-cup${up ? ' moving-up' : ''}${shown && T.q[t] === f ? ' moving-called' : ''}" data-do="c${k}" aria-label="Cup ${k + 1}${k === crack ? ', cracked' : ''}" style="width:${L.p}px;--dx:${(f - k) * L.p}px"><svg viewBox="0 -22 90 116" width="${L.p}" height="${h}" preserveAspectRatio="xMidYMax meet" aria-hidden="true">${stone ? '<ellipse class="moving-pebble" cx="45" cy="78" rx="13" ry="9.500"/>' : ''}<g class="moving-lift">${CUP}${k === crack ? CRACK : ''}</g></svg></button>`;
    }).join('') + (shown && !open ? '<i class="moving-wait"></i>' : '') + '</div>';      // a second tap within 0.4 s of a call is a slip of the finger: a pane lies over the cups
  }
  const small = v => v.wide || v.h < 600;
  function tools(it, w, box) { const d = D(it), T = view(it, w), wide = box && box.wide, W = box ? box.w : 336, low = box ? box.h < 160 : true, L = { p: wide ? Math.floor(Math.min(100, W / d.n)) : lane(d, Math.min(W, 480), side(d, W)), cup: low ? 82 : 108 }; last.cups = L; return `<div class="moving-tools"><div class="moving-rival" data-at="rival">${rival(it, T, w)}</div><div data-at="cups">${cups(it, T, w, L, !!T.over)}</div></div>`; }
  function plate(it, w, box) { const L = geo(D(it), box); last = Object.assign(L, { cups: last.cups }); return `<div class="moving" data-at="roll" style="width:${L.W}px;height:${L.H}px">${legend(view(it, w), L)}${roll(it, view(it, w), L)}</div>`; }

  /* ---------- playing ---------- */
  function tap(it, w, id) { const m = /^c(\d)$/.exec(id); if (!m || +m[1] >= D(it).n || view(it, w).over) return w; return Object.assign({ c: w.c.concat(+m[1]) }, w.again ? { again: true } : {}, { fresh: true, fixed: true }); }
  const main = (it, w) => view(it, w).over ? { label: 'Tap a cup', ready: true, final: true, now: true } : { label: 'Tap a cup', ready: false, final: false, why: 'Tap the cup where you think it is.' };
  const fill = (it, a) => { const T = table(D(it), a), n = T.lostAt === null ? 0 : T.lostAt + 1 - T.given; return Object.assign({ c: a.slice(), fresh: true }, n && a.length > n ? { again: true } : {}); };
  const judge = (it, a) => ({ right: table(D(it), a || []).over === 'won' });
  /** How a game ended: 'won' · 'held': lost by holding on to a habit that was over · 'let go': lost by dropping one that still held · 'early': lost before anything happened · 'open' */
  function kind(d, a) {
    const T = table(d, a || []); if (T.over !== 'lost') return T.over || 'open'; const v = breaks(d, T), miss = seq(T.s.length).filter(t => t >= T.given && T.q[t] !== T.s[t]), late = miss.filter(t => v >= 0 && t >= v); if (v < 0 || late.length < 2) return 'early';
    return T.plan[v] !== undefined ? 'let go' : late.filter(t => T.q[t] === old(d, T, t)).length > late.length / 2 ? 'held' : 'searched';
  }

  /* ---------- the run ---------- */
  /** At an odd time a dotted ring shows the cup that the habit would have taken. */
  const strange = (T, t) => T.plan[t] === undefined ? {} : { plan: T.plan[t] };
  /** What he did, as the rows of this game show it. */
  function story(d, T) { const v = breaks(d, T), A = say(d, d.a)[1]; return v < 0 ? `${cap(A)}, from the first time to the last.` : T.plan[v] !== undefined ? `${cap(A)}, from the first time to the last. Only time ${v + 1} was odd.` : `First ${A}. From time ${v + 1} on ${say(d, d.b)[1]}.`; }
  /** The last answer stays in sight while the rows are gone through. */
  const still = (it, T, w) => [{ at: 'cups', show: cups(it, T, w, last.cups || { p: 90, cup: 82 }, true), ok: true, t: 0 }];
  function run(it, a, w) {
    const d = D(it), T = table(d, a), all = T.s.length, from = Math.max(0, all - ROWS), L = last.x0 === undefined ? geo(d, { w: 336, h: 252 }) : last, v = breaks(d, T), at = (t, o, ok) => ({ at: 'r' + t, show: row(d, T, t, L, Object.assign({ first: t === from }, o)), ok: ok !== false, t: 'r' + t }), me = { at: 'rival', show: rival(it, T, w || {}), t: 0, ok: true };
    const steps = still(it, T, w || {}).concat(me), odd = v >= 0 && T.plan[v] !== undefined, missed = t => T.q[t] !== T.s[t];
    if (T.over === 'won') {
      const late = v >= 0 && !odd ? v : all; for (let t = from; t < all; t++) steps.push(at(t, Object.assign({ tone: t < late ? 'a' : 'b' }, strange(T, t))));
      return { end: 'right', say: d.good ? d.good : v < 0 ? 'Found out. He did the same thing every time.' : odd ? `Well held. Only time ${v + 1} was odd.` : `Well found. From time ${v + 1} on he did something else.`, steps, work: Object.assign({}, w || fill(it, a)) };
    }
    const back = { c: a.slice(), again: true }, held = say(d, d.a)[0], start = Math.max(from, needs(d.a)), after = seq(all).filter(t => t >= Math.max(v, T.given) && missed(t));
    if (v < 0 || after.length < 2) {      // lost before anything changed: the habit is there in every row
      for (let t = from; t < all - 1; t++) steps.push(at(t, {})); steps.push(at(all - 1, { ghost: T.q[all - 1], bad: true }, false)); return { end: 'breaks', say: v < 0 ? 'He did the same thing every time. Compare the rows.' : `Up to time ${v} he did the same thing every time.`, steps, work: back };
    }
    if (odd) {      // the habit held all the way, one time was odd: the first call after that which left it
      const x = after.find(t => t > v); for (let t = start; t < x; t++) steps.push(at(t, t === v ? strange(T, t) : { ghost: old(d, T, t) }));
      steps.push(at(x, { ghost: T.q[x], bad: true }, false)); return { end: 'breaks', say: `“${held}” still held. Only time ${v + 1} was odd.`, steps, work: back };
    }
    for (let t = start; t < v; t++) steps.push(at(t, { ghost: old(d, T, t) })); steps.push(at(v, { ghost: old(d, T, v), bad: true }, !missed(v)));
    if (!missed(v)) steps.push(at(after[0], { ghost: T.q[after[0]], bad: true }, false));      // found there by other means: then the first call that went wrong after it
    return { end: 'breaks', say: `“${held}” worked ${num(seq(v).filter(t => t >= needs(d.a)).length)} times. Then it didn’t.`, steps, work: back };
  }
  /** The explanation goes over the player's own rows; without any, over the best game. */
  function tell(it, own) {
    const d = D(it), w = own && own.c && own.c.length && view(it, own).over ? own : fill(it, it.answer), T = view(it, w), all = T.s.length, from = Math.max(0, all - ROWS), L = last.x0 === undefined ? geo(d, { w: 336, h: 252 }) : last, v = breaks(d, T), late = v >= 0 && T.plan[v] === undefined ? v : all;
    return { say: story(d, T), steps: seq(all - from).map(i => { const t = from + i; return { at: 'r' + t, show: row(d, T, t, L, Object.assign({ first: !i, tone: t < late ? 'a' : 'b' }, strange(T, t))), ok: true, t: t < late ? 'a' + Math.floor(i / 3) : 'b' + t }; }), work: w };
  }

  function words(it, w) {
    const d = D(it), T = view(it, w), all = T.s.length, from = Math.max(0, all - ROWS), sig = t => d.cue === 'eyes' ? `, he looked at cup ${d.cues[t] + 1}` : d.cue === 'hat' ? `, the hat was ${d.cues[t] ? 'up' : 'on'}` : d.cue === 'chip' ? `, the cracked cup stood at ${d.cues[t] + 1}` : '';
    return `${num(d.n)} cups in a row, and the Rival behind them. ` + seq(all - from).map(i => { const t = from + i; return `Time ${t + 1}: stone under cup ${T.s[t] + 1}${T.q[t] === null ? '' : `, ${t >= T.given ? 'you' : 'somebody'} looked under cup ${T.q[t] + 1}`}${sig(t)}.`; }).join(' ') + (T.over ? '' : ` Now time ${all + 1}${sig(all).replace('looked', 'looks').replace('was', 'is').replace('stood', 'stands')}.`) + ` Found ${T.got} of ${T.need}, missed ${T.miss} of ${T.lives}.`;
  }

  TR.place({
    id: 'moving', name: 'Three cups', version: 1,
    how: 'The Rival hides a stone under one of the cups, again and again. Tap the cup where you think it is; it is lifted at once. Every row is one time: the dark stone shows where it was, a ring where somebody looked, a pink ring where you looked. The first rows were there before you came. The piles beside them count what you found and what you missed.',
    levels: ['Round and round', 'Always twice', 'Your look counts', 'His face, his hands', 'A little song', 'Signs on the table'],
    ideas: [], script: {},
    /* Five calls with the plainest habit there is, and it holds to the end. The first rows have no rings, so that the first ring is one's own. Two calls are shown, three are left to the player. */
    controls: () => ({ ask: 'Where is the stone now?', level: 1, answer: [2, 0, 1, 2, 0], data: { n: 3, s: [0, 1, 2, 0, 1], q: [null, null, null, null, null], cue: null, a: ['step', 1], b: null, at: null, odd: null, need: 5, lives: 4, lesson: true, good: 'Found five times. The stone went one cup on each time.', why: 'It went one cup to the right each time, from the first time to the last.' },
      guide: [{ say: 'Each row is one time. The dark stone shows where it was. Tap the next cup.', at: 'c2' }, { say: 'The ring is your call. The stone goes one cup on each time, round and round.', at: 'c0' }] }),
    ask(it, w) { if (!w || !w.c.length) return it.ask; const T = view(it, w), t = T.s.length - 1; if (!D(it).lesson) return T.over ? it.ask : `Found ${T.got} of ${T.need}. Missed ${T.miss} of ${T.lives}.`; return T.q[t] === T.s[t] ? 'Where next? Look at the last rows.' : 'It was under another cup. Look at the last rows again.'; },
    start: () => ({ c: [] }), plate, tools, toolsHeight: (it, v) => (small(v) ? 140 : 178) + (it.guide ? 6 : 0), tap, main, value: (it, w) => w.c, fill, judge, same: (it, a, b) => same(a, b) || kind(D(it), a) === kind(D(it), b),
    keys: it => Object.fromEntries(seq(D(it).n).map(k => [k + 1, 'c' + k])), run, tell, why: it => D(it).why, words,
    refuted(it, a) { if (judge(it, a).right) return null; const d = D(it), T = table(d, a || []), v = breaks(d, T), m = seq(T.s.length).filter(t => t >= T.given && T.q[t] !== T.s[t]); return !m.length ? null : { at: 'r' + (v >= m[0] ? v : m[m.length - 1]) }; },
    looks(it) { const d = D(it), c = it.answer.slice(0, -1), lose = it.trap ? it.trap.answer : null; return [{ c, fresh: true }].concat(lose ? [{ c: lose, again: true }, { c: lose.concat(it.answer.slice(-1)), again: true, fresh: true }] : []); },
    demo(it) { const d = D(it), T = table(d, []), L = last; return seq(T.s.length).map(t => ({ at: 'r' + t, show: '', ok: true, t: 0 })).concat(seq(T.s.length).map(t => ({ at: 'r' + t, show: row(d, T, t, L, { first: !t }), ok: true, t: t + 1 }))); },
    thumb(it, b) { const d = D(it), T = table(d, it.answer), from = Math.max(0, T.s.length - 9), v = d.b ? breaks(d, T) : -1, X = t => 12 + (t - from) * 17, Y = k => 16 + k * (40 / (d.n - 1)); return `<svg viewBox="0 0 160 72" width="${b.w}" height="${b.h}">${seq(d.n).map(k => `<path class="moving-lane" d="M4 ${f1(Y(k))}H156"/>`).join('')}${seq(T.s.length - from).map(i => { const t = from + i, c = v >= 0 && t >= v ? 'b' : 'a'; return (i ? `<path class="moving-way moving-${c}" d="M${X(t - 1)} ${f1(Y(T.s[t - 1]))}L${X(t)} ${f1(Y(T.s[t]))}"/>` : '') + `<ellipse class="moving-stone moving-${c}" cx="${X(t)}" cy="${f1(Y(T.s[t]))}" rx="6" ry="4.800"/>`; }).join('')}</svg>`; },
    /* for the ideas and the tests */
    M: { next, needs, say, story, table, breaks, kind, old, num, cap, mod, ROWS, geo }
  });
})();
