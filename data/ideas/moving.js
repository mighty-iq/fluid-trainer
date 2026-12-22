/* Ideas for Three cups. An idea says which habits the Rival may have and which ones may take their place; `deal` looks for a start, a moment and a number of finds that make a fair game:
   up to the change no habit as light as his says anything else, and after it somebody who holds every habit that is not heavier than the new one still wins with bad luck at every open choice.
   Sometimes nothing changes at all: then the habit runs on to the end, with one time that is out of it, or without. */
(function () {
  'use strict';
  const TR = globalThis.TR, P = TR.places.moving, { next, needs, say, table, breaks, num, mod } = P.M, seq = n => Array.from({ length: n }, (_, i) => i), J = JSON.stringify;
  const R1 = ['step', 1], L1 = ['step', -1], STAY = ['stay'], LOOK = ['look', 0], BACK = ['back'], LIVES = 3, FAR = 26;

  /* ---------- every habit that somebody may hold, with its weight: a plain move or a plain place 1, two things to keep in mind 2, more 3 ---------- */
  const books = {};
  function library(n, cue) {
    const key = n + (cue || ''); if (books[key]) return books[key]; const l = [[R1, 1], [L1, 1], [STAY, 1], [LOOK, 1]], put = (w, ...h) => h.forEach(x => l.push([x, w]));
    if (cue && cue !== 'hat') put(1, ['cue', 0]);
    put(2, ['look', 1], ['look', -1], BACK, ['pair', 1], ['pair', -1], ['bounce'], ['flip'], ['flook'], ['retrace']); if (n > 3) put(2, ['step', 2], ['step', -2]);
    if (cue && cue !== 'hat') put(2, ['cue', 1], ['cue', -1], ['cueflip']); if (cue === 'hat') for (const a of [R1, L1, STAY]) for (const b of [R1, L1, STAY]) if (a !== b) put(2, ['hat', a, b]);
    for (const a of [R1, L1, STAY, LOOK]) for (const b of [R1, L1, STAY, LOOK]) if (a !== b && !(a === LOOK && b === STAY) && !(a === STAY && b === LOOK)) put(3, ['if', a, b]);
    put(3, ['song', 3], ['song', 4], ['three', 1], ['three', -1], ['old'], ['tired', 1], ['tired', -1]); if (n === 3) put(3, ['never']); else put(3, ['alt', 1, 2], ['alt', 2, 1], ['alt', -1, 2]); for (const c of seq(n)) put(3, ['home', c, 1], ['home', c, -1]);
    return books[key] = l;
  }
  const weight = (h, n, cue) => { const k = J(h), x = library(n, cue).find(e => J(e[0]) === k); return x ? x[1] : 3; };
  /** Does this habit say where the stone was, at every time from..to-1? What it goes by before that is taken as it was. */
  const fits = (h, R, from, to) => { for (let t = Math.max(from, needs(h)); t < to; t++) if (next(h, R, t) !== R.s[t]) return false; return true; };

  /* ---------- a careful player after the first surprise ---------- */
  const SKIP = ['step', 'back', 'pair', 'bounce', 'song', 'home', 'hat'];      // habits that go by places: here somebody may leave the odd time out and count on
  /** Holds every habit up to weight w that fits all since time v, and "the old one, with one odd time". Is the game won whatever is picked where these say different things? open: how many calls were open. */
  function careful(d, v, w) {
    const L = library(d.n, d.cue).filter(x => x[1] <= w).map(x => x[0]), g = d.s.length; let most = 0, steps = 0;
    const T = table(Object.assign({}, d, { need: 99, lives: 99 }), d.first), show = T.s, plan = T.R.s;      // the calls up to v, the last one missed
    const go = (s, plan, q, miss, got, open) => {
      if (got >= d.need) { most = Math.max(most, open); return true; } if (miss >= d.lives || ++steps > 300) return false;
      const t = s.length, seen = { n: d.n, s, q, cue: d.cues, v }, his = { n: d.n, s: plan, q, cue: d.cues, v: d.at }, x = next(d.b && t >= d.at ? d.b : d.a, his, t), real = d.odd && d.odd[0] === t ? d.odd[1] : x, says = new Set([real]);
      for (const h of L) if (fits(h, seen, v, t)) says.add(next(h, seen, t));
      const slip = Object.assign({}, seen, { s: s.map((c, i) => i === v ? next(d.a, seen, v) : c) }); if (fits(d.a, slip, v + 1, t)) says.add(next(d.a, slip, t)); if (fits(d.a, seen, v + 1, t)) says.add(next(d.a, seen, t));      // the old habit goes on, from where it should have been or from where it was
      if (SKIP.includes(d.a[0])) { const out = l => l && l.filter((_, i) => i !== v), cut = { n: d.n, s: out(s), q: out(q), cue: out(d.cues), v }; if (fits(d.a, cut, v, t - 1)) says.add(next(d.a, cut, t - 1)); }      // … or as if that one time hadn't been
      for (const c of says) if (!go(s.concat(real), plan.concat(x), q.concat(c), miss + (c === real ? 0 : 1), got + (c === real ? 1 : 0), open + (says.size > 1 ? 1 : 0))) return false; return true;
    };
    return go(show, plan, T.q, T.miss, T.got, 0) ? { open: most } : null;
  }

  /** A game that is played on call by call (table() starts from the first row every time). */
  function going(d) {
    const R = { n: d.n, s: d.s.slice(), q: d.q.slice(), cue: d.cues, v: d.at }, G = { R, s: d.s.slice(), q: R.q, got: 0, miss: 0, over: null };
    G.call = c => { const t = R.s.length, x = next(d.b && t >= d.at ? d.b : d.a, R, t), y = d.odd && d.odd[0] === t ? d.odd[1] : x; R.s.push(x); R.q.push(c); G.s.push(y); if (c === y) G.got++; else G.miss++; G.over = G.got >= d.need ? 'won' : G.miss >= d.lives ? 'lost' : null; };
    return G;
  }
  /** Plays f(G, t) → cup to the end. The calls, and how it ended; null if f has nothing to say. */
  function playOut(d, f) { const G = going(d), c = []; for (let i = 0; i < 16 && !G.over; i++) { const x = f(G, G.s.length); if (x === undefined) return null; c.push(x); G.call(x); } return { c, over: G.over }; }
  /** Somebody who knows the habit and takes another light one after every miss, any that explains the last time. How often is the game won? Exactly: every choice is played out. */
  function hasty(d) {
    const L = library(d.n, d.cue).filter(e => e[1] < 3 && e[0][0] !== 'retrace').map(e => e[0]), g = d.s.length, mine = L.find(x => J(x) === J(d.a)) || d.a;
    const go = (s, plan, q, got, miss, h) => {
      const R = { n: d.n, s: plan, q, cue: d.cues, v: d.at }, S = { n: d.n, s, q, cue: d.cues, v: 0 };
      for (;;) {
        const t = s.length, c = next(h, S, t), x = next(d.b && t >= d.at ? d.b : d.a, R, t), y = d.odd && d.odd[0] === t ? d.odd[1] : x; s.push(y); plan.push(x); q.push(c);
        if (c === y) { if (++got >= d.need) return 1; continue; } if (++miss >= d.lives) return 0;
        let l = L.filter(f => f !== h && t >= needs(f) && next(f, S, t) === y); if (!l.length) l = L.slice(0, 4); let sum = 0; for (const f of l) sum += go(s.slice(), plan.slice(), q.slice(), got, miss, f); return sum / l.length;
      }
    };
    return go(d.s.slice(), d.s.slice(), d.q.slice(), 0, 0, mine);
  }

  /* ---------- one game ---------- */
  /** Where the stone is before a habit has enough behind it to say so. */
  const begin = (r, a, t, s, n) => { const away = c => mod(c + r.range(1, n - 1), n); if (!t) return a[0] === 'home' && r.chance(0.5) ? a[1] : r.int(n); if (a[0] === 'back') return away(s[0]); if (a[0] === 'bounce') return s[0] === 0 ? 1 : s[0] === n - 1 ? n - 2 : s[0] + r.pick([1, -1]); if (a[0] === 'home') return s[0] === a[1] ? away(a[1]) : a[1]; return r.int(n); };
  const signs = (r, n, cue) => { if (!cue) return null; if (cue === 'hat') { const l = [r.int(2)]; while (l.length < FAR) { const a = l.slice(-2); l.push(a.length > 1 && a[0] === a[1] ? 1 - a[1] : r.int(2)); } return l; } const l = [r.int(n)]; while (l.length < FAR) { const x = r.int(n); if (x !== l[l.length - 1] || (cue === 'eyes' && r.chance(0.3))) l.push(x); } return l; };
  /** o: { n, cue, lives, a: the habit, b: the one that may follow, tune: the places of a song, good(d): is the start a fair one?, given: [from, to] times before the player, before: [from, to] finds before the change, more: [from, to] finds after it, how: 'change' | 'odd' | 'plain' } */
  function deal(r, l, o) {
    const n = o.n, cue = o.cue || null, a = o.a, wa = weight(a, n, cue), how = o.how, b = how === 'change' ? o.b : null, d = { n, s: [], q: [], cue, cues: signs(r, n, cue), a, b, at: null, odd: null, need: 0, lives: o.lives || LIVES }, g = r.range(...o.given), R = { n, s: d.s, q: d.q, cue: d.cues, v: 0 };
    for (let t = 0; t < g; t++) { const s = t < needs(a) ? o.tune ? o.tune[t] : begin(r, a, t, d.s, n) : next(a, R, t); d.s.push(s); d.q.push(r.chance(0.36) ? s : mod(s + r.range(1, n - 1), n)); }
    if (new Set(d.s).size < 2 || !fits(a, R, 0, g) || (o.good && !o.good(d))) return null;
    const c = r.range(...o.before), at = g + c, same = library(n, cue).filter(e => e[1] <= wa && J(e[0]) !== J(a) && e[0][0] !== 'retrace' && fits(e[0], R, 0, g)).map(e => e[0]);
    if (b) d.at = at; const S = { n, s: d.s.slice(), q: d.q.slice(), cue: d.cues, v: at }; let v = -1;
    for (let t = g; t < at + 3; t++) {
      const mine = next(a, S, t); if (same.some(h => fits(h, S, 0, t) && next(h, S, t) !== mine)) return null;      // another habit, just as light, says something else
      const real = b && t >= at ? next(b, S, t) : mine; if (b && real !== mine) { v = t; S.q.push(mine); break; } if (!b && t === at) { v = t; break; } S.s.push(real); S.q.push(mine);
    }
    if (v < 0) return null; const k = r.range(...o.more); d.need = v - g + k; d.first = S.q.slice(g, v);
    if (b) d.first.push(next(a, S, v));
    else if (how === 'odd') { const mine = next(a, S, v), l = seq(n).filter(c => c !== mine && (S.s[v - 1] === undefined || r.chance(0.75) || c !== S.s[v - 1])); if (!l.length) return null; d.odd = [v, r.pick(l)]; d.first.push(mine); }
    /* the calls of somebody who is wrong once, and those of somebody who isn't quick to see it, or who lets go at once */
    const lost = f => { const x = playOut(d, f); return x && x.over === 'lost' && x.c.length < 13 ? x.c : null; }, good = playOut(d, (G, t) => t - g < d.first.length ? d.first[t - g] : next(d.b && t >= d.at ? d.b : d.a, G.R, t)); if (good.over !== 'won') return null; const win = good.c;
    let trap = null; if (b) { trap = lost((G, t) => next(a, G.R, t)); if (!trap) return null; }
    else if (how === 'odd') {      // everything that would explain the odd time by itself
      const T = table(Object.assign({}, d, { need: 99, lives: 99 }), d.first), before = Object.assign({}, T.R, { s: T.s, v }), l = library(n, cue).filter(e => e[1] < 3 && J(e[0]) !== J(a) && e[0][0] !== 'retrace' && next(e[0], before, v) === d.odd[1]).sort((p, q) => p[1] - q[1]);
      for (const [h] of l) { trap = lost((G, t) => t <= v ? next(a, G.R, t) : next(h, { n, s: G.s, q: G.q, cue: d.cues, v }, t)); if (trap) break; } if (!trap) return null;
    }
    if (l > 3 && a[0] !== 'look' && r.chance(0.85) && seq(n).some(c => playOut(d, () => c).over === 'won')) return null;      // always the same cup
    let open = 0; const sure = () => { if (how === 'plain') return true; const x = careful(d, v, b ? Math.max(1, weight(b, n, cue)) : 2); if (x) open = x.open; return !!x; }, sly = () => { if (l < 4 || !b) return true; const x = hasty(d); return x < 0.47 || x < 0.7 && r.chance(x < 0.56 ? 0.3 : 0.12); };
    if (!sure() || !sly()) return null;
    delete d.first; const A = say(d, a)[1], B = b && say(d, b)[1];
    d.why = b ? `First ${A}. From time ${v + 1} on ${B}.` : how === 'odd' ? `${P.M.cap(A)}, from the first time to the last. Only time ${v + 1} was odd.` : `${P.M.cap(A)}, from the first time to the last.`;
    if (d.why.split(/\s+/).length > 25) return null; delete d.need0; if (!d.cues) delete d.cues;
    return { ask: 'Where is the stone now?', data: d, answer: win, trap: trap ? { move: b ? 'fits' : 'else', answer: trap } : null, d: TR.clamp(0.3 + 0.2 * open + (b ? 0.1 * (weight(b, n, cue) - 1) : 0), 0, 0.95) };
  }
  /** An idea. f(r, level) → the dials, with pairs: [[habit, [what may follow it]], …]. The pair and what happens are drawn once, then a start is looked for: so the ones that are hard to deal don't get rarer. */
  const add = (id, lv, saying, f, o) => P.ideas.push(Object.assign({ id, lv, say: saying, draw(r, l) {
    const easy = l < 3, z = r(), dials = () => { const q = Object.assign({ n: 3, given: [4, 5], before: easy ? [2, 4] : [3, 5], more: easy ? [3, 3] : [3, 4], plain: [0, 0.4, 0.22, 0.1][l] || 0.02, odd: l < 3 ? 0 : l < 10 ? 0.33 : 0.4 }, f(r, l)), [a, follow] = r.pick(q.pairs); q.a = a; q.b = r.pick(follow); q.how = z < q.plain ? 'plain' : z < q.plain + q.odd ? 'odd' : 'change'; return q.with ? Object.assign(q, q.with(a, q.b, q.how)) : q; };
    let q = null; for (let i = 0; i < 160; i++) { if (i % 24 === 0) q = dials(); const x = deal(r, l, q); if (x) { if (o && o.law) x.law = { without: x.trap.answer, turned: !!x.data.b }; return x; } } return null;
  } }, o));
  const both = f => [f(1), f(-1)], PR = ['pair', 1], PL = ['pair', -1], ON = ['if', R1, STAY], BACKON = ['if', L1, STAY], S4 = seq(4);

  add('round', [1, 3], 'One cup on each time, round and round.', (r, l) => ({ n: l > 2 ? 4 : 3, given: [4, l > 1 ? 6 : 5], pairs: both(k => [['step', k], l > 2 ? [STAY, ['pair', -k]] : [['step', -k], STAY]]) }));
  add('fro', [1, 4], 'To and fro between two cups; the others stay empty.', (r, l) => ({ n: l > 2 ? 4 : 3, lives: l > 2 ? 3 : 4, odd: 0, pairs: [[BACK, l > 2 ? [R1, L1, LOOK, PR, PL] : [R1, L1]]] }));
  add('twice', [2, 5], 'Twice under each cup before it goes on.', (r, l) => Object.assign({ n: l > 3 ? 4 : 3, pairs: both(k => [['pair', k], [['step', k], ['step', -k], STAY, BACK]].map((x, i) => i && l < 4 ? [['step', k], STAY, BACK] : x)), given: [5, 6] }, l > 3 ? {} : { odd: 0 }));
  add('shadow', [3, 6], 'It is where somebody just looked.', (r, l) => ({ n: l > 4 ? 4 : 3, pairs: [[LOOK, [R1, L1]]], given: [4, 6] }));
  add('eyes', [3, 7], 'He can’t help looking at it.', (r, l) => ({ n: 3, cue: 'eyes', pairs: [[['cue', 0], l < 4 ? [R1, L1, LOOK, STAY] : [['cueflip'], ['cueflip'], ['cueflip'], R1, L1, LOOK, STAY]]].concat(l > 5 ? [[['cueflip'], [['cue', 0], R1, L1, LOOK]]] : []), given: [4, 5], with: (a, b, how) => ({ lives: how === 'change' && b[0].slice(0, 3) === 'cue' || l > 4 && r.chance(0.3) ? 4 : 3 }) }));
  add('beside', [4, 7], 'It is right beside the last look, always on the same side.', (r, l) => ({ n: l > 5 ? 4 : 3, pairs: both(k => [['look', k], [LOOK, LOOK, STAY, ['step', -k], ['step', -k]]]), given: [5, 6] }));
  add('ends', [4, 8], 'To the end, and the same way back.', (r, l) => ({ n: 4, pairs: [[['bounce'], l < 6 ? [STAY, LOOK, LOOK, PR, PL] : [STAY, LOOK, LOOK, PR, PL, ON, BACKON]]], given: [5, 6] }));
  const hits = d => { const h = seq(d.s.length - 1).filter(t => d.s[t] === d.q[t]).length; return h > 1 && h < d.s.length - 2; };
  add('temper', [5, 9], 'What it does next hangs on whether it was found.', (r, l) => ({ n: l > 6 ? 4 : 3, pairs: both(k => [['if', ['step', k], STAY], [LOOK, LOOK, LOOK, BACK, l > 5 ? ['flook'] : ['bounce']]]).concat([[['if', STAY, ['step', r.pick([1, -1])]], [['bounce']]]]), given: [6, 7], good: hits, with: (a, b, how) => ({ lives: how === 'change' && b !== LOOK || r.chance(0.3) ? 4 : 3 }) }));
  add('across', [6, 9], 'It goes to the other end from where somebody looked.', (r, l) => ({ n: l > 7 ? 4 : 3, pairs: [[['flook'], [R1, L1, LOOK, PR, PL].concat(l > 6 ? [ON, BACKON] : [])]], given: [5, 6] }));
  add('song', [6, 12], 'The same few places, over and over, like a tune.', (r, l) => { const m = l < 8 ? 3 : l < 11 ? r.pick([3, 4]) : 4, tune = r.sample(S4, 4); if (r.chance(0.6)) tune[2] = tune[r.int(2)]; return { n: 4, odd: 0, plain: 0.05, pairs: [[['song', m], m > 3 ? [L1, LOOK, PR, PL] : [L1, LOOK, PR, PR, PL]]], given: [m + 3, m + 4], tune }; });
  add('home', [7, 12], 'Every second time it comes home.', (r, l) => { const c = r.int(4); return { n: 4, pairs: both(k => [['home', c, k], [R1, L1, LOOK, ['pair', -k], STAY]]), given: [6, 7] }; });
  add('hat', [8, 12], 'The hat says which way it goes.', (r, l) => { const turn = both(k => [['hat', ['step', k], ['step', -k]], [STAY]]), after = [LOOK, LOOK, ['flook'], ['bounce']]; return { n: 4, cue: 'hat', odd: 0.42, before: [5, 6], more: [3, 3], pairs: both(k => [['hat', STAY, ['step', k]], after]).concat(both(k => [['hat', ['step', k], STAY], after]), turn), given: [6, 7], with: (a, b, how) => ({ lives: how === 'change' && b === STAY ? 3 : 4 }) }; });
  add('chip', [8, 12], 'It isn’t a place, it is a cup.', (r, l) => ({ n: l > 9 ? 4 : 3, cue: 'chip', pairs: (l < 10 ? [[['cue', 0], [R1, L1, LOOK, STAY]]] : [[['cueflip'], [['cue', 0], R1, L1, LOOK, STAY]]]).concat(both(k => [['cue', k], [['cue', 0], ['cue', 0], ['cue', -k], R1, L1, LOOK, STAY]])), given: [5, 6], with: (a, b, how) => ({ lives: how === 'change' && b[0] === 'cue' && b[1] || r.chance(0.2) ? 4 : 3 }) }));

  /* ---------- the law: a few can fool you ---------- */
  add('once', [4, 12], 'One odd time is not yet a new habit.', (r, l) => ({ n: 4, plain: 0, odd: 0.66, pairs: (l < 7 ? both(k => [['step', k], [STAY, ['pair', -k]]]) : both(k => [['look', k], [LOOK, ['step', -k]]]).concat([[['flook'], [LOOK, R1, L1]]])).concat(both(k => [['pair', k], [['step', k], ['step', -k], BACK]]), [[['bounce'], [LOOK, PR, PL]]]), given: [5, 6], before: [2, 5] }), { law: { id: 'few' } });
})();
