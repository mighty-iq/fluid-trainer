/* Ideas for Three cups. An idea says which habit the Rival begins with; `deal` looks for a start that makes a fair game:
   up to the surprise no habit that the place has shown so far, and none as light as his, says anything else; after it somebody who holds all of these still wins with bad luck at every open choice.
   Sometimes nothing changes at all: then the habit runs on to the end, with one time that is out of it, or without. */
(function () {
  'use strict';
  const TR = globalThis.TR, P = TR.places.moving, { next, needs, story, table, breaks, mod } = P.M, seq = n => Array.from({ length: n }, (_, i) => i), J = JSON.stringify;
  const R1 = ['step', 1], L1 = ['step', -1], STAY = ['stay'], LOOK = ['look', 0], BACK = ['back'], S4 = seq(4), FAR = 28;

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
  /** What the place has shown up to this height: at which height each kind of habit is met first. A sign on the table can always be thought of. 'flip' and the ones that only stand in the library are never shown. */
  const SINCE = { stay: 1, step: 1, back: 1, pair: 2, look: 3, beside: 4, bounce: 4, if: 5, flook: 6, song: 6, home: 7, cue: 1, cueflip: 1, hat: 1 };
  const since = h => SINCE[h[0] === 'look' && h[1] ? 'beside' : h[0]] || 99, taught = (l, n, cue) => library(n, cue).map(e => e[0]).filter(h => since(h) <= l && !(h[0] === 'step' && Math.abs(h[1]) > 1) && !(h[0] === 'if' && (h[1][0] === 'look' || h[2][0] === 'look' || h[1][0] === h[2][0])) && !(cue === 'eyes' && h[0] === 'cue' && h[1]));
  const weight = (h, n, cue) => { const k = J(h), x = library(n, cue).find(e => J(e[0]) === k); return x ? x[1] : 3; };
  /** Does this habit say where the stone was, at every time from..to-1? What it goes by before that is taken as it was. */
  const fits = (h, R, from, to) => { for (let t = Math.max(from, needs(h)); t < to; t++) if (next(h, R, t) !== R.s[t]) return false; return true; };

  /** The same, as the eye takes it: "to the end and back" says nothing where the stone has just stayed. */
  const looks = (h, R, from, to) => { if (h[0] !== 'bounce') return fits(h, R, from, to); let said = 0; for (let t = Math.max(from, 2); t < to; t++) { const a = R.s[t - 1]; if (a === R.s[t - 2] && a && a < R.n - 1) continue; if (next(h, R, t) !== R.s[t]) return false; said++; } return said > 1; };

  /* ---------- a careful player after the first surprise ---------- */
  const SKIP = ['step', 'back', 'pair', 'bounce', 'song', 'home', 'hat'];      // habits that go by places: here somebody may leave the odd time out and count on
  /** Holds every habit that the place has shown up to this height, every lighter one besides, and "the old one, with one odd time" (from where the stone was, from where it should have been, or as if that time hadn't been).
      Is the game won whatever is picked where these say different things? open: how many calls were open. */
  function careful(d, v, held) {
    const g = d.s.length; let most = 0, steps = 0; const T = table(Object.assign({}, d, { need: 99, lives: 99 }), d.first), sOld = next(d.a, Object.assign({}, T.R, { s: T.s.slice(0, v), q: T.q.slice(0, v) }), v);
    const go = (s, q, miss, got, open) => {
      if (got >= d.need) { most = Math.max(most, open); return true; } if (miss >= d.lives || ++steps > 400) return false;
      const t = s.length, seen = { n: d.n, s, q, cue: d.cues, v }, x = next(d.b && t >= d.at ? d.b : d.a, seen, t), real = d.odd && d.odd[0] === t ? d.odd[1] : x, says = new Set([real]);
      for (const h of held) if (fits(h, seen, v, t)) says.add(next(h, seen, t));
      const slip = Object.assign({}, seen, { s: s.map((c, i) => i === v ? sOld : c) }); if (fits(d.a, slip, v + 1, t)) says.add(next(d.a, slip, t)); if (fits(d.a, seen, v + 1, t)) says.add(next(d.a, seen, t));
      if (SKIP.includes(d.a[0])) { const out = l => l && l.filter((_, i) => i !== v), cut = { n: d.n, s: out(s), q: out(q), cue: out(d.cues), v }; if (fits(d.a, cut, v, t - 1)) says.add(next(d.a, cut, t - 1)); }
      for (const c of says) if (!go(s.concat(real), q.concat(c), miss + (c === real ? 0 : 1), got + (c === real ? 1 : 0), open + (says.size > 1 ? 1 : 0))) return false; return true;
    };
    return go(T.s, T.q, T.miss, T.got, 0) ? { open: most } : null;
  }

  /** A game that is played on call by call (table() starts from the first row every time). */
  function going(d) {
    const R = { n: d.n, s: d.s.slice(), q: d.q.slice(), cue: d.cues, v: d.at }, G = { R, s: R.s, q: R.q, got: 0, miss: 0, over: null };
    G.call = c => { const t = R.s.length, x = next(d.b && t >= d.at ? d.b : d.a, R, t), y = d.odd && d.odd[0] === t ? d.odd[1] : x; R.s.push(y); R.q.push(c); if (c === y) G.got++; else G.miss++; G.over = G.got >= d.need ? 'won' : G.miss >= d.lives ? 'lost' : null; };
    return G;
  }
  /** Plays f(G, t) → cup to the end. The calls, and how it ended; null if f has nothing to say. */
  function playOut(d, f) { const G = going(d), c = []; for (let i = 0; i < 18 && !G.over; i++) { const x = f(G, G.s.length); if (x === undefined) return null; c.push(x); G.call(x); } return { c, over: G.over }; }
  /** Somebody who knows the habit and takes another light one after every miss, any that explains the last time. How often is the game won? Exactly: every choice is played out. */
  function hasty(d) {
    const L = library(d.n, d.cue).filter(e => e[1] < 3 && e[0][0] !== 'retrace').map(e => e[0]), mine = L.find(x => J(x) === J(d.a)) || d.a;
    const go = (s, q, got, miss, h) => {
      const S = { n: d.n, s, q, cue: d.cues, v: 0 };
      for (;;) {
        const t = s.length, c = next(h, S, t), x = next(d.b && t >= d.at ? d.b : d.a, S, t), y = d.odd && d.odd[0] === t ? d.odd[1] : x; s.push(y); q.push(c);
        if (c === y) { if (++got >= d.need) return 1; continue; } if (++miss >= d.lives) return 0;
        let l = L.filter(f => f !== h && t >= needs(f) && next(f, S, t) === y); if (!l.length) l = L.slice(0, 4); let sum = 0; for (const f of l) sum += go(s.slice(), q.slice(), got, miss, f); return sum / l.length;
      }
    };
    return go(d.s.slice(), d.q.slice(), 0, 0, mine);
  }

  /* ---------- one game ---------- */
  /** Where the stone is before a habit has enough behind it to say so. */
  const begin = (r, a, t, s, n) => { const away = c => mod(c + r.range(1, n - 1), n); if (!t) return a[0] === 'home' && r.chance(0.5) ? a[1] : r.int(n); if (a[0] === 'back') return away(s[0]); if (a[0] === 'bounce') return s[0] === 0 ? 1 : s[0] === n - 1 ? n - 2 : s[0] + r.pick([1, -1]); if (a[0] === 'home') return s[0] === a[1] ? away(a[1]) : a[1]; return r.int(n); };
  const signs = (r, n, cue) => { if (!cue) return null; if (cue === 'hat') { const l = [r.int(2)]; while (l.length < FAR) { const a = l.slice(-2); l.push(a.length > 1 && a[0] === a[1] ? 1 - a[1] : r.int(2)); } return l; } const l = [r.int(n)]; while (l.length < FAR) { const x = r.int(n); if (x !== l[l.length - 1] || (cue === 'eyes' && r.chance(0.3))) l.push(x); } return l; };
  /** Where an odd time breaks the habit itself, there is none: to and fro between two cups and a song go on with the odd cup in them, and "home" would lose its beat. */
  const oddly = (a, x, before) => a[0] === 'back' || a[0] === 'song' ? [] : a[0] === 'home' ? x === a[1] ? [] : [a[1]] : a[0] === 'bounce' ? [before] : [];
  const noOdd = a => a[0] === 'back' || a[0] === 'song';
  /** o: { n, cue, lives, a: the habit, b: the one that may follow, tune: the places of a song, good(d): is the start a fair one?, given: [from, to] times before the player, before: finds before the surprise, after: finds that are still open then, how: 'change' | 'odd' | 'plain' } */
  function deal(r, l, o) {
    const n = o.n, cue = o.cue || null, a = o.a, wa = weight(a, n, cue), how = o.how, b = how === 'change' ? o.b : null, d = { n, s: [], q: [], cue, cues: signs(r, n, cue), a, b, at: null, odd: null, need: o.before + o.after, lives: o.lives }, g = r.range(...o.given), R = { n, s: d.s, q: d.q, cue: d.cues, v: 0 };
    for (let t = 0; t < g; t++) { const s = t < needs(a) ? o.tune ? o.tune[t] : begin(r, a, t, d.s, n) : next(a, R, t); d.s.push(s); d.q.push(r.chance(0.36) ? s : mod(s + r.range(1, n - 1), n)); }
    if (new Set(d.s).size < 2 || !fits(a, R, 0, g) || (o.good && !o.good(d))) return null;
    /* no other habit that has been shown, and none as light, says anything else before the surprise */
    const v = g + (how === 'plain' ? d.need : o.before), shown = taught(l, n, cue), rivals = library(n, cue).filter(e => (e[1] <= wa && e[0][0] !== 'retrace' || shown.includes(e[0]) || e[0][0] === 'song' || cue === 'hat' && e[0][0] === 'three') && J(e[0]) !== J(a) && looks(e[0], R, 0, g)).map(e => e[0]), S = { n, s: d.s.slice(), q: d.q.slice(), cue: d.cues, v };
    if (b) d.at = v;
    for (let t = g; t <= v; t++) {
      const mine = next(a, S, t); if (rivals.some(h => looks(h, S, 0, t) && next(h, S, t) !== mine)) return null; if (t === v && b && next(b, S, t) === mine) return null;
      S.q.push(mine); if (t < v) S.s.push(mine);
    }
    d.first = S.q.slice(g);
    if (how === 'odd') { const mine = S.q[v], no = oddly(a, mine, S.s[v - 1]); if (noOdd(a) || a[0] === 'home' && mine === a[1]) return null; const c = seq(n).filter(c => c !== mine && !no.includes(c) && (c !== S.s[v - 1] || r.chance(0.25))); if (!c.length) return null; d.odd = [v, r.pick(c)]; }
    if (how === 'plain') d.first.pop();
    /* the calls of somebody who is wrong once, and those of somebody who isn't quick to see it, or who lets go at once */
    const lost = f => { const x = playOut(d, f); return x && x.over === 'lost' && x.c.length < 14 ? x.c : null; }, good = playOut(d, (G, t) => t - g < d.first.length ? d.first[t - g] : next(d.b && t >= d.at ? d.b : d.a, G.R, t)); if (good.over !== 'won') return null; const win = good.c;
    let trap = null; if (b) { trap = lost((G, t) => next(a, G.R, t)); if (!trap) return null; }
    else if (how === 'odd') {      // everything that would explain the odd time by itself
      const before = { n, s: S.s, q: S.q, cue: d.cues, v }, L = library(n, cue).filter(e => e[1] < 3 && J(e[0]) !== J(a) && e[0][0] !== 'retrace' && next(e[0], before, v) === d.odd[1]).sort((p, q) => p[1] - q[1]);
      for (const [h] of L) { trap = lost((G, t) => next(t <= v ? a : h, G.R, t)); if (trap) break; } if (!trap) return null;
    }
    if (l > 3 && a[0] !== 'look' && r.chance(0.85) && seq(n).some(c => playOut(d, () => c).over === 'won')) return null;      // always the same cup
    let open = 0; if (how !== 'plain') { const w = b ? Math.max(1, weight(b, n, cue)) : 2, x = careful(d, v, library(n, cue).filter(e => e[1] <= w || shown.includes(e[0])).map(e => e[0])); if (!x) return null; open = x.open; }
    if (l > 3 && b && r.chance(0.6) && hasty(d) > 0.66) return null;      // switching after every miss must not be the way
    delete d.first; if (!d.cues) delete d.cues; d.why = story(d, table(d, win)); if (d.why.split(/\s+/).length > 25) return null;
    return { ask: 'Where is the stone now?', data: d, answer: win, trap: trap ? { move: b ? 'fits' : 'else', answer: trap } : null, d: TR.clamp(0.3 + 0.2 * open + (b ? 0.1 * (weight(b, n, cue) - 1) : 0), 0, 0.95) };
  }
  P.M.lab = { hasty, deal, taught };      // for the test: how often somebody wins who switches after every miss
  /** Finds before the surprise and finds that are still open then: spread evenly, so that neither pile says when it comes. */
  const SPANS = []; for (let b = 1; b <= 5; b++) for (let a = 2; a <= 6; a++) if (a + b > 4 && a + b < 10) SPANS.push([b, a]);
  /** An idea. f(r, level) → the dials: a, the habit, and what the sign on the table is. What happens (change, one odd time, nothing) and when is drawn first and kept while a start is looked for: so the ones that are hard to deal don't get rarer.
      What follows is any habit that has been shown up to this height, or one of `after`. The fourth miss loses, with the hat the fifth, whatever comes: so that number says nothing either. */
  const add = (id, lv, saying, f, o) => P.ideas.push(Object.assign({ id, lv, say: saying, draw(r, l) {
    const z = r(), odd = l < 3 ? 0 : 0.25, plain = [0, 0.35, 0.25, 0.17][l] || 0.1, span = r.pick(SPANS), dials = () => { const q = Object.assign({ n: 3, given: [4, 5], before: span[0], after: span[1], lives: 4, plain, odd }, f(r, l)); q.how = z < q.plain ? 'plain' : z < q.plain + q.odd && !noOdd(q.a) ? 'odd' : 'change'; const kin = {}; for (const h of q.next || taught(l, q.n, q.cue)) if (J(h) !== J(q.a) && !(h[0] === 'home')) (kin[h[0]] = kin[h[0]] || []).push(h); q.b = r.pick(r.pick(Object.values(kin))); return q; };
    let q = null; for (let i = 0; i < 240; i++) { if (i % 12 === 0) q = dials(); const x = deal(r, l, q); if (x) { if (o && o.law) x.law = { without: x.trap.answer, turned: !!x.data.b }; return x; } } return null;
  } }, o));
  const side = r => r.pick([1, -1]);

  add('round', [1, 3], 'One cup on each time, round and round.', (r, l) => ({ n: l > 2 ? 4 : 3, given: [4, l > 1 ? 6 : 5], a: ['step', side(r)] }));
  add('fro', [1, 4], 'To and fro between two cups; the others stay empty.', (r, l) => ({ n: l > 2 ? 4 : 3, a: BACK }));
  add('twice', [2, 5], 'Twice under each cup before it goes on.', (r, l) => ({ n: l > 3 ? 4 : 3, a: ['pair', side(r)], given: [5, 6] }));
  add('shadow', [3, 6], 'It is where somebody just looked.', (r, l) => ({ n: l > 4 ? 4 : 3, a: LOOK, given: [4, 6], odd: 0.16, plain: 0.06 }));      // here one cup, tapped again and again, wins every game without a change
  add('eyes', [3, 7], 'He can’t help looking at it.', (r, l) => ({ n: 3, cue: 'eyes', a: l > 5 && r.chance(0.35) ? ['cueflip'] : ['cue', 0], given: [4, 5] }));
  add('beside', [4, 7], 'It is right beside the last look, always on the same side.', (r, l) => ({ n: l > 5 ? 4 : 3, a: ['look', side(r)], given: [5, 6] }));
  add('ends', [4, 8], 'To the end, and the same way back.', () => ({ n: 4, a: ['bounce'], given: [5, 6] }));
  const hits = d => { const h = seq(d.s.length - 1).filter(t => d.s[t] === d.q[t]).length; return h > 1 && h < d.s.length - 2; };
  add('temper', [5, 9], 'What it does next hangs on whether it was found.', (r, l) => ({ n: l > 6 ? 4 : 3, a: r.chance(0.67) ? ['if', ['step', side(r)], STAY] : ['if', STAY, ['step', side(r)]], given: [6, 7], good: hits, next: [BACK, STAY, ['bounce'], ['flook'], LOOK] }));
  add('across', [6, 9], 'It goes to the other end from where somebody looked.', (r, l) => ({ n: l > 7 ? 4 : 3, a: ['flook'], given: [5, 6] }));
  add('song', [6, 12], 'The same few places, over and over, like a tune.', (r, l) => { const m = l < 8 ? 3 : l < 11 ? r.pick([3, 4]) : 4, tune = r.sample(S4, 4); if (r.chance(0.6)) tune[2] = tune[r.int(2)]; return { n: 4, a: ['song', m], given: [m + 3, m + 4], tune }; });
  add('home', [7, 12], 'Every second time it comes home.', r => ({ n: 4, a: ['home', r.int(4), side(r)], given: [6, 7] }));
  add('hat', [8, 12], 'The hat says which way it goes.', r => { const k = side(r); return { n: 4, cue: 'hat', lives: 5, a: r.pick([['hat', STAY, ['step', k]], ['hat', STAY, ['step', k]], ['hat', ['step', k], STAY], ['hat', ['step', k], STAY], ['hat', ['step', k], ['step', -k]]]), next: [['bounce'], ['flook'], LOOK, STAY], given: [7, 8] }; });
  add('chip', [8, 12], 'It isn’t a place, it is a cup.', (r, l) => ({ n: l > 9 ? 4 : 3, cue: 'chip', a: r.pick(l > 9 ? [['cueflip'], ['cue', 1], ['cue', -1]] : [['cue', 0], ['cue', 1], ['cue', -1]]), given: [5, 6] }));

  /* ---------- the law: a few can fool you ---------- */
  add('once', [4, 12], 'One odd time is not yet a new habit.', (r, l) => ({ n: 4, plain: 0, odd: 0.45, a: r.pick([['pair', side(r)], ['bounce']].concat(l < 7 ? [['step', side(r)], ['look', side(r)]] : [['look', side(r)], ['flook']])), given: [5, 6] }), { law: { id: 'few' } });
})();
