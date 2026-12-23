/* Ideas for Who knows? An idea lays random cards on the table and lets people talk; `deal` keeps trying until exactly one card fits everything they say,
   every sentence is needed, no other way to read the talk leads to another single card, and the hasty answer goes wrong. */
(function () {
  'use strict';
  const TR = globalThis.TR, W = TR.knows, P = W.P, pop = W.pop, bits = W.bits, list = W.list, NUM = W.num, cap = W.cap, range = n => Array.from({ length: n }, (_, i) => i);
  const NAMES = ['Ada', 'Ari', 'Bo', 'Cem', 'Dao', 'Eli', 'Eun', 'Fay', 'Gio', 'Ida', 'Ivo', 'Jin', 'Kai', 'Lea', 'Lin', 'Mio', 'Nia', 'Oto', 'Pia', 'Raj', 'Rui', 'Sol', 'Tam', 'Uma', 'Zoe'];
  const name = (d, p) => d.people[p].name, WORD = { shape: 'shape', fill: 'filling', num: 'number' };
  const say = (t, by, more) => Object.assign({ t, by }, more);

  /* ---------- the table ---------- */
  /** n cards on R rows and C columns; every row and every column has one. A, B: for each card the cards of its row and of its column. */
  function grid(r, R, C, n) {
    const cells = r.sample(range(R * C), n).sort((a, b) => a - b), row = cells.map(x => Math.floor(x / C)), col = cells.map(x => x % C); let a = 0, b = 0; for (let i = 0; i < n; i++) { a |= 1 << row[i]; b |= 1 << col[i]; }
    if (a !== (1 << R) - 1 || b !== (1 << C) - 1) return null;
    const mask = f => { const m = []; f.forEach((x, i) => { m[x] = (m[x] || 0) | 1 << i; }); return f.map(x => m[x]); };
    return { R, C, n, row, col, A: mask(row), B: mask(col), all: (1 << n) - 1 };
  }
  const one = (g, S) => { let m = 0; for (let x = S; x; x &= x - 1) { const c = 31 - Math.clz32(x & -x); if (pop(g[c] & S) === 1) m |= 1 << c; } return m; };      // the cards of S that nobody else in S looks like
  const first = m => m ? 31 - Math.clz32(m & -m) : null, single = m => m !== 0 && (m & (m - 1)) === 0;
  /** Two features for rows and columns, and the cards. */
  function dress(r, T, kinds) {
    const [f, g] = r.pick((kinds || [['shape', 'num'], ['shape', 'num'], ['shape', 'fill'], ['num', 'shape'], ['fill', 'num']]).filter(x => !(x[0] === 'fill' && T.R > 4) && !(x[1] === 'fill' && T.C > 4)));
    const vals = (k, n) => k === 'shape' ? r.sample(range(6), n) : k === 'fill' ? r.sample(range(4), n).sort() : r.sample([1, 2, 3, 4, 5, 6], n).sort(), fv = vals(f, T.R), gv = vals(g, T.C), other = r.pick([1, 0, 5]);
    const cards = T.row.map((x, i) => { const c = [other, 0, 0, x, T.col[i]], at = { shape: 0, fill: 1, num: 2 }; c[at[f]] = fv[x]; c[at[g]] = gv[T.col[i]]; return c; });
    return { sees: [f, g], cards, nums: f === 'num' || g === 'num', fills: f === 'fill' || g === 'fill' };
  }
  function people(r, sees) {
    const out = [], hairs = r.sample(TR.truth.hairs, sees.length), cols = r.sample([0, 1, 2, 3], sees.length);
    for (const x of r.shuffle(NAMES)) if (out.length < sees.length && !out.some(o => o.name[0] === x[0])) out.push({ name: x, hair: hairs[out.length], col: cols[out.length], has: [], sees: sees[out.length] });
    return out;
  }

  /* ---------- other ways to hear the talk: which cards would fit then? ---------- */
  const with_ = (d, f) => Object.assign({}, d, { talk: d.talk.map(f) });
  /** The cards that fit if "now" means nothing but "at this moment". */
  const anyNow = d => W.solve(with_(d, s => s.t === 'now' ? Object.assign({}, s, { t: 'yes' }) : s));
  /** Silence taken person by person instead of all at once. */
  const inTurn = (d, order) => { if (!d.talk.some(s => s.t === 'hush')) return 0; const G = W.groups(d), all = (1 << d.cards.length) - 1; let S = all; for (const s of d.talk) if (s.t === 'hush') { for (const p of order) if (d.people[p].sees !== 'none' && p !== s.mute) S &= ~one(G[p], S); } else S = W.after(d, G, S, all, s.t === 'now' ? Object.assign({}, s, { t: 'yes' }) : s); return S; };
  const RIVALS = W.rivals = {
    '“now” = at this moment': anyNow, 'silence one after the other': d => inTurn(d, [0, 1]), 'silence one after the other, turned round': d => inTurn(d, [1, 0]),
    'nobody listens to the others': d => { const G = W.groups(d), all = (1 << d.cards.length) - 1; if (d.voices || d.ask || d.talk.some(s => s.t === 'now')) return 0; let m = all; for (const s of d.talk) m &= W.after(d, G, all, all, s); return m; },
    'counted after the other had spoken': d => { const G = W.groups(d); let S = (1 << d.cards.length) - 1; if (!d.talk.every(s => s.t === 'fit')) return 0; for (const s of d.talk) { let m = 0; for (const c of bits(S)) if (pop(G[s.by][c] & S) === s.k) m |= 1 << c; S = m; } return S; },
    'sure even after the first half was said': d => { const i = d.talk.findIndex(s => s.t === 'sure'); if (i < 0) return 0; const s = d.talk[i]; return W.solve(Object.assign({}, d, { talk: d.talk.slice(0, i).concat({ t: 'no', by: s.by }, s, d.talk.slice(i + 1)) })); },
    'whoever is quiet at the end doesn’t know it': d => { if (!d.talk.some(s => s.t === 'hush')) return 0; const S = W.play(d), n = d.talk.length, G = W.groups(d), q = 1 - d.talk[n - 1].by; let m = 0; for (const c of bits(S[n])) if (pop(G[q][c] & S[n - 1]) > 1) m |= 1 << c; return m; },
    '“if you don’t, I do”, said by somebody who knows it anyway': d => { const i = d.talk.findIndex(s => s.t === 'if'); if (i < 0) return 0; const G = W.groups(d), s = d.talk[i], all = (1 << d.cards.length) - 1, ask = all & ~one(G[s.to], all); let m = 0; for (const c of range(d.cards.length)) if (pop(G[s.by][c] & ask) <= 1) m |= 1 << c; return W.after(d, G, m, all, d.talk[i + 1]); }
  };
  /** The second half of "I don't know it. But …" alone, as if somebody had missed the first half: it has to lead to the same card. */
  const secondHalf = d => W.solve(with_(d, s => s.t === 'could' || s.t === 'if' ? Object.assign({}, s, { bare: true }) : s));
  /** The readings under which somebody finds exactly one card, and it is another one. */
  W.misread = d => { const c = W.solve(d); return Object.keys(RIVALS).filter(k => { const m = RIVALS[k](d); return single(m) && m !== c; }); };

  /* o: { size(level) → [[rows, columns, cards], …], plan(r, level) → what kind of puzzle it shall be (drawn once, so that the shares hold), who: how many see something (2), third: what a third one sees,
          make(T, G, m, r, level) → { talk, trap, law?, rule?, miss?, ask?, voices?, who? } | null   G: [groups of person 0, of person 1], m: the plan
          why(d, answer, m, x), win?(d, m, x), ask?(d, m), needed: false = not every sentence has to be needed, law, d } */
  function deal(o) {
    return function (r, level) {
      const m = o.plan ? o.plan(r, level) : {}, sizes = o.size(level, m), turn = r.chance(0.5);
      for (let t = 0; t < 6000; t++) {
        const T = grid(r, ...r.pick(sizes)); if (!T) continue;
        const G = turn ? [T.B, T.A] : [T.A, T.B], x = o.make(T, G, m, r, level); if (!x) continue;
        const look = dress(r, T, o.kinds), sees = (turn ? look.sees.slice().reverse() : look.sees).slice(0, o.who || 2).concat(o.third ? [o.third] : []);
        const part = finish(r, o, { set: 'cards', nums: look.nums, fills: look.fills, rows: T.R, cols: T.C, cards: look.cards, people: people(r, sees) }, x, m, level); if (part) return part;
      }
      return null;
    };
  }
  /** Puts the talk to the table and checks it with the engine of the place. */
  function finish(r, o, d, x, m, level) {
    for (const s of x.talk) if (s.t === 'could') { s.f = d.people[1 - s.by].sees; s.v = W.val(d, d.cards[s.x], s.f); delete s.x; }      // what "it could be a 3" is about is known only now
    Object.assign(d, { talk: x.talk, rule: x.rule || null, miss: x.miss || null, ask: x.ask || null, voices: !!x.voices }); if (x.who !== undefined) d.who = x.who;
    const S = W.solve(d); if (!single(S)) return null; const c = first(S);
    if (o.needed !== false && d.talk.length > 1) { const count = d.talk.map((s, i) => i).filter(i => d.talk[i].by !== null && !(d.ask === 'late' && d.miss.includes(i))); if (count.length > 1) for (const i of count) if (W.without(d, i) === S) return null; }      // every sentence counts
    if (W.misread(d).length || secondHalf(d) !== S) return null;
    if (x.trap === c || x.trap === undefined) return null;
    d.why = o.why(d, c, m, x); if (d.why.split(/\s+/).length > 25) return null; const w = o.win && o.win(d, c, m, x); if (w) d.win = w;
    return { ask: o.ask ? o.ask(d, m) : W.ask(d), data: d, answer: c, trap: x.trap === null ? null : { move: 'fits', answer: x.trap }, law: o.law && x.law ? x.law : null, d: TR.clamp((o.d || 0.3) + (d.cards.length - o.size(level, m)[0][2]) * 0.08 + (d.talk.length - 2) * 0.05, 0.05, 0.95) };
  }
  W.deals = {}; W.grid = grid;
  const add = (id, lv, saying, o) => (W.deals[id] = o) && P.ideas.push(Object.assign({ id, lv, say: saying, draw: o.draw || deal(o) }, o.law ? { law: o.law } : {}));

  /* ---------- words for the reasons ---------- */
  const seen = (d, p, c) => W.val(d, d.cards[c], d.people[p].sees), noun = (d, p, c, k) => W.noun(d.people[p].sees, seen(d, p, c), k), names = (d, l) => list(l.map(c => W.card(d, c, true)));
  const kinds = (d, p, l) => { const v = [...new Set(l.map(c => seen(d, p, c)))]; return v.map(x => W.noun(d.people[p].sees, x, 2)); };
  const short = (long, other) => long.split(/\s+/).length > 25 ? other : long;
  const left = (d, p, c) => `only one ${noun(d, p, c)} is left: ${W.card(d, c)}`;

  /* 1–2: one sentence */
  add('once', [1, 2], 'Whoever knows it at once sees something that is there only once.', {
    who: 1, needed: false, size: l => l < 2 ? [[3, 3, 5], [3, 3, 6]] : [[3, 4, 7], [4, 3, 7], [4, 4, 8], [4, 4, 9]],
    make(T, G) { const u = one(G[0], T.all), v = one(G[1], T.all) & ~u; return single(u) && v ? { talk: [say('yes', 0)], trap: first(v) } : null; },
    why: (d, c) => `There is only one ${noun(d, 0, c)}. ${name(d, 0)} sees only the ${WORD[d.people[0].sees]}, and that is enough.`
  });
  add('judge', [1, 2], 'What one of them can’t tell apart, the other can.', {
    third: 'all', needed: false, size: l => l < 2 ? [[3, 3, 5], [3, 3, 6]] : [[3, 4, 7], [4, 3, 7], [4, 4, 8], [4, 4, 9]], plan: r => ({ yes: r.pick([[0], [1], [0, 1], []]) }),
    make(T, G, m) {
      const u = [one(G[0], T.all), one(G[1], T.all)], yes = p => m.yes.includes(p), fit = f => T.all & (f[0] ? u[0] : ~u[0]) & (f[1] ? u[1] : ~u[1]), c = fit([yes(0), yes(1)]); if (!single(c)) return null;
      const near = m.yes.length === 1 ? fit([true, true]) || fit([!yes(0), !yes(1)]) : m.yes.length ? fit([true, false]) || fit([false, true]) : fit([true, false]) | fit([false, true]);
      return near || m.yes.length > 1 && T.n < 6 ? { talk: [say('all', 2, { yes: m.yes, no: [0, 1].filter(p => !yes(p)) })], trap: first(near) } : null;
    },
    ask: d => `${name(d, 2)} talks about one of these cards. Which one?`,
    why(d, c, m) { const G = W.groups(d), n = p => pop(G[p][c]), are = p => n(p) === 1 ? `only one ${noun(d, p, c)}` : `${NUM[n(p)]} ${noun(d, p, c, 2)}`; return m.yes.length === 2 ? `There is ${are(0)} and ${are(1)}. So both know it.` : m.yes.length ? `There is ${are(m.yes[0])}, so ${name(d, m.yes[0])} knows it. There are ${are(1 - m.yes[0])}, so ${name(d, 1 - m.yes[0])} doesn’t.` : `There are ${are(0)} and ${are(1)}. Every other card has something that is there only once.`; }
  });
  add('cat', [2, 3], 'When a card goes, its partner is alone.', {
    who: 1, size: l => l < 3 ? [[3, 3, 7], [4, 3, 8], [3, 4, 8]] : [[4, 3, 7], [4, 4, 8], [4, 4, 9], [3, 4, 8]],
    make(T, G, m, r, level) {
      const lone = one(G[0], T.all); if (level < 3 ? lone : !single(lone)) return null; const x = r.int(T.n); if (pop(G[0][x]) !== 2) return null; const c = first(G[0][x] & ~(1 << x)), near = one(G[1], T.all & ~(1 << x)) & ~(1 << c);
      const t = level < 3 ? near : lone; return t ? { talk: (level < 3 ? [] : [say('no', 0)]).concat({ t: 'cat', x }, say('now', 0)), trap: first(t) } : null;
    },
    needed: false,
    why(d, c, m, x) { const two = `The cat took one of two ${noun(d, 0, c, 2)}`; return d.talk.length < 3 ? `${two}. The other one is alone now, so ${name(d, 0)} knows it.` : `With ${W.card(d, x.trap)}, ${name(d, 0)} would have known at once. ${two}, so the other is alone now.`; },
    win: () => 'Its partner is gone, so this one is alone.'
  });

  /* 3–4: one after the other */
  add('thanks', [3, 4], '“I know it” helps the others too: only a few cards let somebody say that.', {
    size: l => l < 4 ? [[3, 4, 7], [4, 4, 7], [4, 4, 8]] : [[4, 4, 9], [4, 5, 9], [4, 5, 10]],
    make(T, G, m, r) {
      const p = r.int(2), q = 1 - p, S = one(G[p], T.all), was = one(G[q], T.all), now = one(G[q], S), c = now & ~was; if (!single(c)) return null; if (now !== c && pop(S) !== 2) return null;
      const t = now & was || was; return t ? { talk: [say('yes', p), say('now', q, { w: 'too' })], trap: first(t), S } : null;
    },
    why(d, c, m, x) { const p = d.talk[0].by, q = 1 - p, l = bits(x.S), o = l.find(i => i !== c); return l.length === 2 && x.S >> x.trap & 1 ? `Only ${names(d, l)} tell ${name(d, p)} at once. With ${W.card(d, o)}, ${name(d, q)} would have known it before.` : `Only ${names(d, l)} tell ${name(d, p)} at once. Among these there is only one ${noun(d, q, c)}.`; }
  });
  add('first', [3, 5], '“I don’t know it” takes a card out, and then another one is alone.', {
    size: l => l < 4 ? [[4, 4, 7]] : l < 5 ? [[4, 4, 7], [4, 5, 8], [5, 4, 8]] : [[4, 5, 8], [4, 6, 9], [5, 5, 10], [5, 5, 9], [4, 6, 10]],
    make(T, G, m, r) { const p = r.int(2), q = 1 - p, u = one(G[p], T.all), S = T.all & ~u, was = one(G[q], T.all), c = one(G[q], S); return u && single(c) && single(was) && !(c & was) ? { talk: [say('no', p), say('now', q)], trap: first(was), u } : null; },
    why(d, c, m, x) { const p = d.talk[0].by, l = bits(x.u); return `With ${list(l.map(i => W.card(d, i))).replace(/ and /, ' or ')}, ${name(d, p)} would have known at once. After that, ${left(d, 1 - p, c)}.`; }
  });
  add('count', [3, 5], 'A number belongs to the one who says it: it counts what that person sees.', {
    size: l => l < 4 ? [[3, 4, 8], [4, 3, 8], [4, 4, 8]] : [[4, 4, 9], [4, 4, 10], [4, 5, 11]], plan: r => { const k = r.pick([1, 2, 2, 3, 3]); return { k, l: r.pick([1, 2, 2, 3, 3].filter(x => x !== k)) }; },
    make(T, G, m, r, level) { let c = 0, t = 0, h = 0; for (let i = 0; i < T.n; i++) { const a = pop(G[0][i]), b = pop(G[1][i]); if (a === m.k && b === m.l) c |= 1 << i; else if (a === m.l && b === m.k) t |= 1 << i; else if (a === m.k || b === m.l) h |= 1 << i; } if (!single(c) || !(t || h) || level > 3 && [[0, m.k], [1, m.l]].some(([p, k]) => T.col.filter((x, i) => pop(G[p][i]) === k).length < 3)) return null; return { talk: r.shuffle([say('fit', 0, { k: m.k }), say('fit', 1, { k: m.l })]), trap: first(t || h) }; },
    why(d, c) { const G = W.groups(d), can = s => range(d.cards.length).filter(i => pop(G[s.by][i]) === s.k), part = s => `${cap(NUM[s.k])} ${s.k === 1 ? 'fits' : 'fit'} what ${name(d, s.by)} sees: ${list(kinds(d, s.by, can(s))).replace(' and ', ' or ')}.`; return `${part(d.talk[0])} ${part(d.talk[1])} Only ${W.card(d, c)} is in both.`; }
  });
  add('now', [4, 6], '“Now” and “before” say when somebody knew it, and that decides between two cards.', {
    size: (l, m) => l < 5 ? m.had ? [[4, 4, 6], [5, 4, 8], [4, 5, 8]] : [[4, 3, 7], [3, 4, 7], [4, 4, 8]] : m.had ? [[4, 5, 8], [5, 4, 8], [5, 5, 10], [5, 5, 9]] : [[4, 5, 9], [5, 4, 9], [4, 5, 10], [5, 5, 11]], plan: r => ({ had: r.chance(0.5) }),
    make(T, G, m, r) { const p = r.int(2), q = 1 - p, u = one(G[p], T.all), S = T.all & ~u, was = one(G[q], T.all), l = one(G[q], S), a = l & ~was, b = l & was; return u && single(a) && single(b) && (!m.had || pop(was) > 1) ? { talk: [say('no', p), say(m.had ? 'had' : 'now', q)], trap: first(m.had ? a : b), u } : null; },
    why(d, c, m, x) { const q = d.talk[1].by, p = 1 - q, w = WORD[d.people[q].sees]; return m.had ? `${name(d, q)} knew it without help, so there is only one ${noun(d, q, c)}. With ${W.card(d, x.trap)}, ${name(d, q)} had to hear ${name(d, p)} first.` : `With ${W.card(d, x.trap)}, ${name(d, q)} would have known it before ${name(d, p)} spoke. With ${W.card(d, c)}, that sentence was needed.`; }
  });
  /* the law: nobody says a word */
  const RULE = 'Whoever knows it says so within a minute.';
  add('quiet', [3, 9], 'Nobody says a word, and that takes cards out. Unless somebody can’t speak.', {
    law: { id: 'silence' }, needed: false, plan: (r, l) => { const turned = r.chance(1 / 3); return { turned, k: l < 5 ? 1 : l < 8 ? 2 : r.pick([2, 3]) }; },
    size: (l, m) => m.turned ? l < 5 ? [[4, 4, 7], [4, 5, 8]] : [[4, 5, 8], [4, 4, 8], [4, 5, 9], [4, 6, 10]] : l < 5 ? [[3, 4, 7], [4, 3, 7], [4, 4, 8]] : [[4, 4, 8], [4, 5, 9], [5, 4, 9], [4, 5, 10], [5, 5, 11]],
    make(T, G, m, r, level) {
      const p = r.int(2), q = 1 - p, was = one(G[q], T.all); let S = T.all;
      if (m.turned && level > 4) {      // p can't speak at first, so that silence says nothing; then q, p and q say something. p's sentence is needed, and whoever counts the silence finds another card
        const go = (A, seq) => { let Z = A; for (const k of seq) Z &= ~one(G[k], Z); return one(G[q], Z); }, no = T.all & ~one(G[p], T.all), c = go(T.all, [q, p]), o = go(no, [q, p]); if (no === T.all || !was || !single(c) || !single(o) || c === o || go(T.all, [q]) === c) return null;
        const x1 = one(G[p], T.all & ~was); return x1 ? { rule: RULE, talk: [{ t: 'mute', by: null, who: p }, say('no', q), say('no', p, { w: 'too' }), say('now', q)], trap: first(o), law: { without: first(o), turned: true }, was, x1 } : null;
      }
      if (m.turned) {      // the same with one sentence
        const no = T.all & ~one(G[p], T.all), c = was, o = one(G[q], no); if (no === T.all || !single(c) || !single(o) || c === o) return null; return { rule: RULE, talk: [{ t: 'mute', by: null, who: p }, say('yes', q)], trap: first(o), law: { without: first(o), turned: true }, was };
      }
      const cut = []; for (let i = 0; i < m.k; i++) { const u = one(G[0], S) | one(G[1], S); if (!u || u === S) return null; cut.push(u); S &= ~u; }
      const c = one(G[q], S); if (!single(c) || !single(was) || c === was || c & one(G[p], S)) return null;
      return { rule: RULE, talk: cut.map((u, i) => ({ t: 'hush', by: null, n: i })).concat(say('now', q)), trap: first(was), law: { without: first(was) }, cut };
    },
    why(d, c, m, x) {
      const q = d.talk[d.talk.length - 1].by, mute = d.talk[0].who; if (m.turned) return d.talk.length < 3 ? `${name(d, mute)} couldn’t speak, so that silence tells nothing. ${name(d, q)} knows it from the start: there is only one ${noun(d, q, c)}.` : `${name(d, mute)} couldn’t speak, so only what is said counts. It takes out ${NUM[pop(x.was)]} ${pop(x.was) > 1 ? 'cards' : 'card'}, then ${NUM[pop(x.x1)]} more. Now only one ${noun(d, q, c)} is left.`;
      return m.k === 1 ? `The silence takes out ${pop(x.cut[0])} cards: with those, somebody would have known it. Now only one ${noun(d, q, c)} is left.` : `Every silent minute takes cards out: first ${NUM[pop(x.cut[0])]} ${pop(x.cut[0]) > 1 ? 'cards' : 'card'}, then ${list(x.cut.slice(1).map(u => NUM[pop(u)]))} more. Now only one ${noun(d, q, c)} is left.`;
    }
  });

  /* 5–6: somebody missed it, and halves of digits */
  add('late', [5, 8], 'The same words tell something else to somebody who missed the sentence before.', {
    third: 'none', size: l => l < 7 ? [[4, 4, 7], [4, 5, 8], [4, 6, 9]] : [[4, 5, 8]], plan: r => ({ late: r.chance(0.5) }),
    make(T, G, m, r, level) {
      const p = r.int(2), q = 1 - p, three = level > 6, talk = three ? [say('no', p), { t: 'in', by: null, who: 2 }, say('no', q), say('yes', p)] : [say('no', p), { t: 'in', by: null, who: 2 }, say('yes', q)];
      const run = l => { let S = T.all; for (const s of l) if (s.t !== 'in') { const u = one(G[s.by], S); S = s.t === 'no' ? S & ~u : u; } return S; }, real = run(talk), cem = run(talk.slice(1)); if (!single(real) || !single(cem) || real === cem) return null;
      if (one(G[p], T.all) === 0 || three && (!one(G[q], T.all & ~one(G[p], T.all)) || cem === one(G[p], T.all))) return null;
      return { talk, miss: [0], who: 2, ask: m.late ? 'late' : 'real', trap: first(m.late ? real : cem), cem: first(cem), real: first(real) };
    },
    ask: (d, m) => m.late ? `${name(d, 2)} came late. Which card does ${name(d, 2)} think it is?` : `${name(d, 2)} came late. Which card is it really?`,
    why: (d, c, m, x) => m.late ? `${name(d, 2)} heard only what came after. With all ${d.cards.length} cards still there, that means ${W.card(d, x.cem)}. Really it is ${W.card(d, x.real)}.` : `What ${name(d, 2)} missed still counts. All of it together leaves ${W.card(d, x.real)}. ${name(d, 2)} thinks it is ${W.card(d, x.cem)}.`,
    win: (d, c, m, x) => m.late ? `That is what ${name(d, 2)} thinks. Really it is ${W.card(d, x.real)}.` : `That is the one. ${name(d, 2)} thinks it is ${W.card(d, x.cem)}.`
  });
  /* Every set of six to ten digits, and what two people who see half of each can say about it: worked out once, sorted by the answer. */
  const TALKS = { 5: ['no now', 'yes too'], 6: ['no now', 'yes too'], 7: ['no too now', 'no now'], 8: ['no too now', 'no too still now'] };
  let digitDeals = null;
  function digitSets() {
    if (digitDeals) return digitDeals; digitDeals = {};
    const G = W.groups({ people: [{ sees: 'top' }, { sees: 'bottom' }], cards: range(10).map(n => [n]) }), put = (k, c, x) => { const o = digitDeals[k] = digitDeals[k] || {}; (o[first(c)] = o[first(c)] || []).push(x); };
    for (let D = 0; D < 1024; D++) if (pop(D) > 5) for (const p of [0, 1]) for (const k of ['no now', 'yes too', 'no too now', 'no too still now']) {
      let S = D, by = p, was = D; const w = k.split(' ');
      if (k === 'yes too') { S = one(G[p], D); by = 1 - p; if (pop(S) < 2) continue; } else for (let i = 0; i < w.length - 1; i++) { const u = one(G[by], S); if (!u || u === S) { S = 0; break; } was = S; S &= ~u; by = 1 - by; }
      const l = one(G[by], S), c = l & ~one(G[by], was); if (S && single(c) && (k === 'yes too' || pop(D) > 6 || single(l))) put(k, c, { D, p, clean: single(l) });
    }
    return digitDeals;
  }
  add('half', [5, 8], 'Half of a digit is all they see. First find out which digits look the same from there.', {
    size: () => [[2, 5, 8]], draw(r, level) {
      const k = r.pick(TALKS[level]), by = digitSets()[k], ds = Object.keys(by).map(Number), most = 8, w = ds.map(n => Math.min(most, by[n].length)); let z = r() * TR.sum(w), at = 0; while (at < ds.length - 1 && (z -= w[at]) > 0) at++;      // every digit is the answer about equally often
      const o = { why: null, size: () => [[2, 5, 8]], d: 0.4 }, pool = by[ds[at]], turn = r.chance(0.5);
      for (let t = 0; t < 60; t++) {
        const x = r.pick(pool), D = r.shuffle(bits(x.D)), C = Math.ceil(D.length / 2), who = i => turn === !!((i + x.p) % 2) ? 0 : 1;      // who sits on the left changes
        const d = { set: 'digits', nums: false, fills: false, rows: 2, cols: C, cards: D.map((n, i) => [n, 0, 0, i < C ? 0 : 1, i % C]), people: people(r, turn ? ['bottom', 'top'] : ['top', 'bottom']) };
        const talk = k.split(' ').map((v, i) => v === 'yes' ? say('yes', who(i)) : i && k === 'yes too' ? say('now', who(i), { w: 'too' }) : v === 'now' ? say('now', who(i)) : say('no', who(i), v === 'no' ? {} : { w: v }));
        const G = W.groups(d), all = (1 << D.length) - 1, from = d.people.map(p => p.sees === 'top' ? 'from above' : 'from below'), q = talk[talk.length - 1].by, sols = W.solve(Object.assign({}, d, { talk })), near = one(G[q], all) & ~sols; if (!single(sols) || !near) continue;
        o.why = (e, c) => { const p = talk[0].by, u = one(G[p], all), S = W.play(e), digits = m => list(bits(m).map(i => String(D[i])).sort()); return k === 'yes too' ? `Only ${digits(u)} look like no other digit ${from[p]}. Among these, ${D[c]} is the one ${name(e, q)} needed help with.` : talk.length === 2 ? `${cap(from[p])}, only ${digits(u)} ${pop(u) > 1 ? 'look' : 'looks'} like no other digit. Without ${pop(u) > 1 ? 'them' : 'it'}, ${name(e, q)} knows the ${D[c]} ${from[q]}.` : `After the last “I don’t know it”, ${digits(S[S.length - 2])} are left. Now only the ${D[c]} looks like that ${from[q]}.`; };
        const part = finish(r, o, d, { talk, trap: first(near), rule: 'Neither of them sees the middle bar.' }, {}, level); if (part) return part;
      }
      return null;
    }
  });

  /* 6–9: what somebody can say about the other one */
  add('maybe', [6, 8], '“It could be a 3” says more about the speaker than about the 3.', {
    size: (l, m) => l < 8 ? m.not ? [[4, 4, 9], [4, 4, 10], [4, 5, 11]] : [[3, 4, 8], [4, 3, 8], [4, 4, 10], [4, 4, 11]] : [[4, 5, 11], [5, 4, 12], [4, 5, 12], [4, 5, 13]], plan: r => ({ not: r.chance(0.45) }),
    make(T, G, m, r) {
      const p = r.int(2), q = 1 - p, x = r.int(T.n), v = G[q][x]; let S = 0; for (let i = 0; i < T.n; i++) if (pop(G[p][i]) > 1 && !!(G[p][i] & v) !== m.not) S |= 1 << i;
      const was = one(G[q], T.all), l = one(G[q], S); if (!single(l) || l & was || l & v) return null; const half = m.not ? one(G[q], T.all & ~v & ~one(G[p], T.all)) & ~l : v & S; if (!half) return null;
      return { talk: [say('could', p, { x, not: m.not }), say('now', q)], trap: first(half), S };
    },
    why(d, c, m, x) { const s = d.talk[0], p = s.by, q = 1 - p; return `${name(d, p)} doesn’t know it, and ${m.not ? 'none' : 'one'} of ${name(d, p)}’s cards is ${W.kind(s.f, s.v)}. That leaves ${list(kinds(d, p, bits(x.S)))}, with only one ${noun(d, q, c)} among them.`; }
  });
  add('voices', [7, 9], 'You don’t know who spoke first. Try both: only one way works.', {
    needed: false, size: l => l < 8 ? [[3, 4, 7], [4, 3, 7], [4, 4, 8]] : [[4, 4, 8], [4, 5, 9], [5, 4, 9], [4, 6, 11], [4, 5, 10]], plan: r => ({ swap: r.chance(0.5) }),
    make(T, G, m, r, level) {
      const n = level < 8 ? 2 : 3, run = p => { let S = T.all, was = T.all; for (let i = 0; i < n - 1; i++) { const u = one(G[(p + i) % 2], S); if (i === 0 && !u) return 0; was = S; S &= ~u; } const q = (p + n - 1) % 2; return one(G[q], S) & ~one(G[q], was); };
      const a = run(m.swap ? 1 : 0), b = run(m.swap ? 0 : 1); if (!single(a) || b) return null; const q = (n - 1) % 2 ^ (m.swap ? 1 : 0), was = one(G[q], T.all), t = was & ~a || one(G[1 - q], T.all) & ~a; if (!t) return null;
      return { voices: true, talk: n < 3 ? [say('no', 0), say('now', 1)] : [say('no', 0), say('no', 1, { w: 'too' }), say('now', 0)], trap: first(t) };
    },
    ask: d => `Two voices behind a door: ${name(d, 0)} and ${name(d, 1)}, but who is who? Which card?`,
    why: (d, c, m) => `If ${name(d, m.swap ? 0 : 1)} spoke first, no card would fit. So ${name(d, m.swap ? 1 : 0)} did, and then only ${W.card(d, c)} is left.`
  });
  /** Is c among the cards that share their row and their column with somebody, but with the fewest? */
  const fewest = (T, G, c) => { const l = range(T.n).filter(i => pop(G[0][i]) > 1 && pop(G[1][i]) > 1), n = i => pop(G[0][i]) + pop(G[1][i]), i = first(c); return l.includes(i) && n(i) === Math.min(...l.map(n)); };
  add('sure', [7, 11], 'To be sure that you don’t know, I must look at every card I still think possible.', {
    size: l => l < 9 ? [[4, 4, 9], [4, 4, 10], [4, 5, 10], [4, 5, 11]] : [[3, 5, 10], [4, 5, 10], [4, 6, 11], [4, 6, 12], [3, 6, 12]], plan: r => ({ few: r.chance(0.3) }),
    make(T, G, m, r, level) {
      const p = r.int(2), q = 1 - p, was = one(G[q], T.all); let S = 0; for (let i = 0; i < T.n; i++) if (pop(G[p][i]) > 1 && !(G[p][i] & was)) S |= 1 << i; if (!S || !was) return null;
      const s2 = one(G[q], S) & ~was, deep = level > 8; let c = s2; if (deep) c = one(G[p], s2) & ~one(G[p], S); if (!single(c) || deep && (pop(s2) < 2 || fewest(T, G, c) !== m.few)) return null;
      const no = T.all & ~one(G[p], T.all), h = one(G[q], no) & ~c, t = h || was; return { talk: [say('sure', p, { to: q }), say('now', q)].concat(deep ? say('now', p, { w: 'then' }) : []), trap: first(t), S, s2 };
    },
    why(d, c, m, x) { const p = d.talk[0].by, q = 1 - p, w = WORD[d.people[q].sees]; return d.talk.length < 3 ? `${name(d, p)}’s ${WORD[d.people[p].sees]} never comes with a ${w} that is there only once. That leaves ${list(kinds(d, p, bits(x.S)))}, with only one ${noun(d, q, c)} among them.` : short(`“I’m sure” leaves only ${list(kinds(d, p, bits(x.S)))}. “Now I know it” leaves ${names(d, bits(x.s2))}. Only one is ${article(d, p, c)}.`, `“I’m sure” leaves ${pop(x.S)} cards, “now I know it” leaves ${pop(x.s2)}. Of these, only one is ${article(d, p, c)}.`); }
  });
  add('still', [7, 10], 'Every “I still don’t know it” is news, even in the same words.', {
    law: { id: 'silence' }, size: l => l < 8 ? [[4, 4, 8], [4, 5, 9], [5, 4, 9], [4, 6, 10]] : [[4, 5, 9], [4, 4, 8], [4, 6, 10]], plan: (r, l) => ({ n: l < 8 ? 3 : l < 9 ? 4 : r.pick([4, 5]) }),
    make(T, G, m, r) {
      const p = r.int(2), left_ = [T.n]; let S = T.all, was = S; for (let i = 0; i < m.n - 1; i++) { const u = one(G[(p + i) % 2], S); if (!u || u === S) return null; was = S; S &= ~u; left_.push(pop(S)); }
      const q = (p + m.n - 1) % 2, c = one(G[q], S), w = one(G[q], T.all); if (!single(c) || !single(w) || c === w) return null;
      return { talk: range(m.n - 1).map(i => say('no', (p + i) % 2, i ? { w: i > 1 ? 'still' : 'too' } : {})).concat(say('now', q)), trap: first(w), law: { without: first(w) }, left: left_ };
    },
    why: (d, c, m, x) => `Every sentence takes cards out: ${x.left.slice(0, -1).join(', ')}, then ${x.left[x.left.length - 1]} are left. Of these, only one is ${article(d, d.talk[d.talk.length - 1].by, c)}.`
  });
  const article = (d, p, c) => { const f = d.people[p].sees, n = noun(d, p, c); return `${/^(empty|8)/.test(n) ? 'an' : 'a'} ${n}`; };

  /* 9–12 */
  /** n cards with three features of four values each, sorted by shape, then number, then filling. */
  function triple(r, n) {
    const l = []; while (l.length < n) { const x = r.int(64); if (!l.includes(x)) l.push(x); } l.sort((a, b) => a - b);
    const G = [4, 0, 2].map(k => { const m = [0, 0, 0, 0]; l.forEach((x, i) => { m[x >> k & 3] |= 1 << i; }); return l.map(x => m[x >> k & 3]); });
    return { l: l.map(x => [x >> 4, x & 3, x >> 2 & 3]), n, all: (1 << n) - 1, G };      // [shape, filling, number]
  }
  add('trio', [9, 12], 'Three people, three things to see: each clears the way a little for the next.', {
    size: () => [[4, 4, 9]], draw(r, level) {
      const order = r.shuffle([0, 1, 2]), k = level < 11 ? 3 : level < 12 ? 4 : r.pick([4, 5]), o = { size: () => [[4, 4, 9]], d: 0.3, ask: () => 'They talk about one of these cards. Which one?', why: null }, last = order[(k - 1) % 3], two = r.chance(0.4);
      for (let t = 0; t < 4000; t++) {
        const T = triple(r, r.pick([9, 10, 11])); let S = T.all, was = S, ok = true; const left_ = [T.n];
        for (let i = 0; i < k - 1 && ok; i++) { const g = T.G[order[i % 3]], u = one(g, S), next = two && i === k - 2 ? u : S & ~u; if (!u || u === S || next === u && (pop(u) < 2 || u & one(g, was))) ok = false; else { was = S; S = next; left_.push(pop(S)); } } if (!ok) continue;      // two: the last but one knows it now, and that helps the last one
        const start = one(T.G[last], T.all), all = one(T.G[last], S), c = two ? all & ~start : all, w = start & ~c; if (!single(c) || !w || two && (c & one(T.G[last], was) || pop(all) > 2)) continue;      // "then": whoever would have known it at the start doesn't say so
        const rows = [...new Set(T.l.map(x => x[0]))], C = Math.max(...rows.map(a => T.l.filter(x => x[0] === a).length)); if (C > 5 || rows.length < 3) continue;
        const sh = r.sample(range(6), 4), nu = r.sample([1, 2, 3, 4, 5, 6], 4).sort(), at = {}, seat = r.shuffle([0, 1, 2]);
        const d = { set: 'cards', nums: true, fills: true, rows: rows.length, cols: C, cards: T.l.map(x => { const j = rows.indexOf(x[0]); at[j] = (at[j] || 0) + 1; return [sh[x[0]], x[1], nu[x[2]], j, at[j] - 1]; }), people: people(r, seat.map(f => ['shape', 'fill', 'num'][f])) };
        const talk = range(k - 1).map(i => two && i === k - 2 ? say('now', seat.indexOf(order[i % 3])) : say('no', seat.indexOf(order[i % 3]), i > 2 ? { w: 'still' } : i ? { w: 'too' } : {})).concat(say('now', seat.indexOf(last), two ? { w: 'then' } : {}));
        o.why = (e, z) => pop(all) > 1 ? `After ${name(e, seat.indexOf(order[(k - 2) % 3]))}, ${left_[left_.length - 1]} cards are left. With ${W.card(e, first(all & ~c))}, ${name(e, seat.indexOf(last))} would have known it before. So it is ${W.card(e, z)}.` : `Every sentence takes cards out: ${left_.slice(0, -1).join(', ')}, then ${left_[left_.length - 1]} are left. Of these, only one is ${article(e, seat.indexOf(last), z)}.`;
        const part = finish(r, o, d, { talk, trap: first(w) }, {}, level); if (part) return part;
      }
      return null;
    }
  });
  add('tea', [10, 12], 'Who goes out for a moment hears a different story, sentence by sentence.', {
    third: 'none', size: () => [[4, 4, 8], [4, 5, 9], [4, 6, 10], [4, 5, 10]], plan: r => ({ late: r.chance(0.5) }),
    make(T, G, m, r) {
      const p = r.int(2), q = 1 - p, talk = [say('no', p), { t: 'out', by: null, who: 2 }, say('no', q, { w: 'too' }), say('no', p, { w: 'still' }), { t: 'in', by: null, who: 2, back: true }, say('yes', q)];
      const run = l => { let S = T.all; for (const s of l) if (s.by !== null) { const u = one(G[s.by], S); if (s.t === 'no' && !u) return 0; S = s.t === 'no' ? S & ~u : u; } return S; }, real = run(talk), cem = run([talk[0], talk[5]]); if (!single(real) || !single(cem) || real === cem) return null;
      return { talk, miss: [2, 3], who: 2, ask: m.late ? 'late' : 'real', trap: first(m.late ? real : cem), cem: first(cem), real: first(real) };
    },
    ask: (d, m) => m.late ? `Which card does ${name(d, 2)} think it is?` : `${name(d, 2)} missed something. Which card is it really?`,
    why: (d, c, m, x) => m.late ? `For ${name(d, 2)} there were only two sentences, the first and the last. They lead to ${W.card(d, x.cem)}. Really it is ${W.card(d, x.real)}.` : `All four sentences count, also the two that ${name(d, 2)} missed. They lead to ${W.card(d, x.real)}; ${name(d, 2)} thinks of ${W.card(d, x.cem)}.`,
    win: (d, c, m, x) => m.late ? `That is what ${name(d, 2)} thinks. Really it is ${W.card(d, x.real)}.` : `That is the one. ${name(d, 2)} thinks it is ${W.card(d, x.cem)}.`
  });
  add('if', [11, 12], 'A sentence with “if” tells something even when its first half turns out wrong.', {
    size: l => l < 12 ? [[4, 5, 8], [5, 4, 8], [4, 6, 9], [5, 5, 9]] : [[4, 6, 9], [4, 6, 10], [5, 5, 10], [5, 5, 10]], plan: r => ({ knew: r.chance(0.55), lonely: r.chance(0.2) }),
    /** Bo still thinks of two or three cards, and only one of them Ada wouldn't know at once. lonely: whoever looks for the loneliest card (or its partner) and never reads the "if" is right. */
    make(T, G, m, r) {
      const p = r.int(2), q = 1 - p, u = one(G[q], T.all), ask = T.all & ~u; let S = 0; for (let i = 0; i < T.n; i++) if (pop(G[p][i]) > 1 && pop(G[p][i] & ask) === 1) S |= 1 << i;
      const c = m.knew ? S & u : S & ask, o = S & ~c; if (!single(c) || !o || pop(S) > 3) return null; const size = i => pop(G[p][i]) + pop(G[q][i]), low = Math.min(...range(T.n).map(size)), lone = range(T.n).filter(i => size(i) === low), guess = m.knew ? lone : lone.flatMap(i => bits(G[p][i] & ~(1 << i))); if (guess.includes(first(c)) !== m.lonely) return null;
      return { talk: [say('if', p, { to: q }), m.knew ? say('had', q, { w: 'but' }) : say('now', q)], trap: first(o), S, o };
    },
    why(d, c, m, x) { const q = 1 - d.talk[0].by, o = pop(x.o) > 1 ? 'the others' : W.card(d, x.trap, true), z = W.card(d, c, true), n = name(d, q); return `Only ${names(d, bits(x.S))} fit the “if”. With ${o}, ${n} ${m.knew ? 'couldn’t' : 'would'} have known it all along. So it is ${z}.`; }
  });

  /* ---------- "Now I know it" means: not before. One guided puzzle, shown once, before the first one in which that decides ---------- */
  const now = () => ({ ask: 'Ada and Bo talk about one of these cards. Which one?', level: 3, sister: 'now', d: 0.1, answer: 1, trap: { move: 'fits', answer: 4 },
    data: { set: 'cards', nums: true, fills: false, rows: 3, cols: 3, cards: [[0, 0, 1, 0, 0], [3, 0, 1, 1, 0], [3, 0, 2, 1, 1], [4, 0, 2, 2, 1], [4, 0, 3, 2, 2]], people: [{ name: 'Ada', hair: 'bob', col: 0, has: [], sees: 'shape' }, { name: 'Bo', hair: 'crop', col: 1, has: [], sees: 'num' }], talk: [say('no', 0), say('now', 1)], rule: null, miss: null, ask: null, voices: false,
      why: 'With the heart 3, Bo would have known it before Ada spoke. Only the star 1 is alone now and wasn’t before.', win: 'Alone only now: that is what “now” means.' },
    guide: [{ say: 'Ada would know the only circle at once, so it is out. Tap “Put aside”.', at: 'lay1' }, { say: 'Tap the circle. It only lies down while you think.', at: 'c0' }, { say: '1 and 3 are alone now. With the 3, Bo knew it before. To answer, tap “Choose”.', at: 'lay0' }, { say: '“Now” means: not before. So it is the star with the 1. Tap it.', at: 'c1' }, { say: 'Check it and see them talk.', at: 'main' }] });
  /** Read as "at this moment", would another card fit, too? */
  now.when = item => !single(anyNow(item.data)); now.once = 'now';
  for (const id of ['thanks', 'now', 'half', 'voices', 'trio', 'if']) P.script['first_' + id] = now;      // the ideas in which that happens
})();
