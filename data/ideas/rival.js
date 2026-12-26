/* Ideas for Read the rival. An idea says who he is; `deal` looks for a record that is fair:
   whatever habit somebody may hold (`agree`: about 4,000 of them), if it fits every round, it says the same two signs as his own. That also goes for the record after any lost game, so the rematch is fair as well.
   And something else tempts: a light habit that explains many rounds and breaks in one. */
(function () {
  'use strict';
  const TR = globalThis.TR, P = TR.places.rival, { next, look, won, lead, up, BOOK, LIGHT, SIGN, claim, records, turn, net, hope, share, meant, believer, PAIRS, can, num, cap, id, habit, source } = P.M, seq = n => Array.from({ length: n }, (_, i) => i), J = JSON.stringify;

  /* ---------- every habit that somebody may hold ----------
     Cards: his last sign, your last sign, what he says (0, 1 or 2 steps on), one fixed sign. A habit takes one of them always, or one for each case: who won last, the score, whether you or he repeated a sign, two losses in a row, every second round;
     or a fixed sign every third or fourth round, a tune of three or four, one fixed sign for each of your last signs (his last signs, his words), or one of the single ones. Each case is looked at by itself: bit i says that card i explains every round of the case. */
  const back = (l, s, t) => { for (let i = t - 1; i >= 0; i--) if (l[i] === s) return i; return -1; };
  const most = (l, t, later) => { const c = [0, 0, 0]; for (let i = 0; i < t; i++) c[l[i]]++; const m = Math.max(...c), at = [0, 1, 2].filter(s => c[s] === m).map(s => back(l, s, t)); return l[later ? Math.max(...at) : Math.min(...at)]; };
  const away = (ls, t, late) => { let b = -1, at = 99; for (let s = 0; s < 3; s++) { const x = Math.max(...ls.map(l => back(l, s, t))); if (x < 0) return -1; if (x < at) { at = x; b = s; } else if (x === at && late) b = s; } return b; };      // level: he could take either, so both are looked at
  const lastWin = (a, b, t, w, k) => { for (let i = t - 1; i >= 0; i--) if (won(a[i], b[i]) === w) return up(a[i], k); return -1; };
  const ONE = []; for (const k of [0, 1, 2]) ONE.push((y, r, t) => t < 2 ? -1 : up(y[t - 2], k), (y, r, t) => t < 2 ? -1 : up(r[t - 2], k), (y, r, t) => up(most(y, t, true), k), (y, r, t) => up(most(y, t, false), k), (y, r, t) => up(most(r, t, true), k), (y, r, t) => t < 2 ? -1 : up(2 * y[t - 1] - y[t - 2], k),
    (y, r, t) => { const j = t < 2 ? -1 : back(y, y[t - 1], t - 1); return j < 0 ? -1 : up(y[j + 1], k); }, (y, r, t) => { const j = t < 2 ? -1 : back(r, r[t - 1], t - 1); return j < 0 ? -1 : up(y[j + 1], k); }, (y, r, t) => { const a = away([y], t); return a < 0 ? -1 : up(a, k); }, (y, r, t) => lastWin(y, r, t, 1, k), (y, r, t) => lastWin(r, y, t, 1, k), (y, r, t) => { const j = t < 2 ? -1 : back(y, y[t - 1], t - 1); return j < 0 ? -1 : up(r[j + 1], k); });
  ONE.push((y, r, t) => away([y, r], t), (y, r, t) => away([y, r], t, true), (y, r, t) => away([r], t)); for (const k of [1, 2]) ONE.push((y, r, t) => t > 1 && won(y[t - 1], r[t - 1]) > 0 && won(y[t - 2], r[t - 2]) > 0 && r[t - 2] === r[t - 1] ? up(r[t - 1], k) : r[t - 1], (y, r, t) => t > 1 && won(y[t - 1], r[t - 1]) >= 0 && won(y[t - 2], r[t - 2]) >= 0 && r[t - 2] === r[t - 1] ? up(r[t - 1], k) : r[t - 1]);
  /* he drops a sign once it has lost twice, in a row or not; the second one: a win of his in between wipes the first loss out */
  const worn = (y, r, t, k, forgives) => { let n = 0; for (let i = t - 1; i >= 0 && r[i] === r[t - 1]; i--) { const w = won(y[i], r[i]); if (w > 0) n++; else if (w < 0 && forgives) break; } return n > 1 ? up(r[t - 1], k) : r[t - 1]; }; for (const k of [1, 2]) ONE.push((y, r, t) => worn(y, r, t, k, false), (y, r, t) => worn(y, r, t, k, true));
  const CASE = [[1, () => 0], [3, (y, r, t) => won(y[t - 1], r[t - 1]) + 1], [3, (y, r, t, l) => l[t] < 0 ? 0 : l[t] ? 2 : 1], [2, (y, r, t) => t < 2 ? -1 : +(y[t - 1] === y[t - 2])], [2, (y, r, t) => t < 2 ? -1 : +(r[t - 1] === r[t - 2])], [2, (y, r, t) => t % 2], [2, (y, r, t) => t < 2 ? -1 : +(won(y[t - 1], r[t - 1]) > 0 && won(y[t - 2], r[t - 2]) > 0)]];
  /* The cards of one round as bits: his last sign and 0, 1, 2 steps on · your last sign and so many on · a fixed sign · his word and so many on · only for every second round: his and your sign of the round before last. TURN[m][k]: the signs that three such bits stand for, if they count from sign k. */
  const TURN = seq(8).map(m => [0, 1, 2].map(k => [0, 1, 2].reduce((s, i) => m >> i & 1 ? s | 1 << (i + k) % 3 : s, 0))), step = (a, b) => 1 << (a - b + 3) % 3, HIS = 0x3f, FIXED = 0x1c0, WORD = 0xe00, TWICE = 0x3f000;
  /** Somebody who never looks at your row: what comes next if his own row is a pattern of its own? Runs that get longer, shorter or stay as they are (PPP RR S), going round or to and fro, the first one perhaps cut off, or a tune of two to five signs that has been heard twice, perhaps after one round that doesn’t belong to it. → [[next, the one after that or -1] …] */
  function patterns(r) {
    const n = r.length, out = [], R = []; for (const s of r) { const q = R[R.length - 1]; if (q && q[0] === s) q[1]++; else R.push([s, 1]); } const k = R.length, step = i => up(R[i][0], -R[i - 1][0]);
    if (k > 2 && (R.every((x, i) => !i || step(i) === step(1)) || R.every((x, i) => i < 2 || x[0] === R[i - 2][0]))) for (const b of k > 3 ? [0, 1] : [0]) {
      const L = i => R[b][1] + (R[b + 1][1] - R[b][1]) * (i - b), sign = i => i < k ? R[i][0] : step(1) === step(2) ? up(R[k - 1][0], step(1) * (i - k + 1)) : R[k - 2 + (i - k) % 2][0]; if (Math.abs(R[b + 1][1] - R[b][1]) > 1 || b && R[0][1] >= L(0) || !R.every((x, i) => i < b || (i < k - 1 ? x[1] === L(i) : x[1] <= L(i)))) continue;
      const l = []; for (let i = k - 1, left = L(k - 1) - R[k - 1][1]; l.length < 2; left--) { if (!left) { i++; left = L(i); if (left < 1) break; } l.push(sign(i)); } if (l.length) out.push([l[0], l.length > 1 ? l[1] : -1]);
    }
    for (const p of [2, 3, 4, 5]) for (const from of [0, 1]) if (n - from >= 2 * p && r.every((s, t) => t < p + from || s === r[t - p])) out.push([r[n - p], r[n - p + 1]]);
    return out;
  }
  /** What he plays in the next two rounds, if every habit that fits this record says the same; else null. moves: your two signs, or none: the ones that win.
      lite: only habits that are as light as his (1: one card always; 2: also one card for each case, no fixed signs; 3: his word counts only always, in a table, or by how the last round went): enough for the record after a lost game, and for the first ones who talk. */
  function agree(T, moves, lite) {
    const y = T.y.slice(), r = T.r.slice(), s = T.s, n = y.length, W = s ? WORD : 0, mask = [0], l = [0], out = []; let S = 0, t = n;
    for (let t = 1; t <= n; t++) l[t] = l[t - 1] + won(y[t - 1], r[t - 1]);
    for (let t = 1; t < n; t++) { const x = r[t]; mask[t] = step(x, r[t - 1]) | step(x, y[t - 1]) << 3 | 64 << x | (s ? step(x, s[t]) << 9 : 0) | (t < 2 ? TWICE : step(x, r[t - 2]) << 12 | step(x, y[t - 2]) << 15); }
    const add = M => { S |= TURN[M & 7][r[t - 1]] | TURN[M >> 3 & 7][y[t - 1]] | M >> 6 & 7; if (M & WORD) S |= TURN[M >> 9 & 7][s[t]]; if (M & TWICE) S |= TURN[M >> 12 & 7][r[t - 2]] | TURN[M >> 15 & 7][y[t - 2]]; }, split = () => S & S - 1;      // more than one bit: two habits say different things
    const cases = []; for (let i = 0; i < (lite === 1 ? 1 : CASE.length); i++) { const [k, f] = CASE[i], M = Array(k).fill((lite === 1 || lite === 2 ? HIS | W : lite === 3 && i > 1 ? HIS | FIXED : HIS | FIXED | W) | (i === 5 ? TWICE : 0)); let fits = true; for (let t = 1; t < n && fits; t++) { const b = f(y, r, t, l); if (b >= 0 && !(M[b] &= mask[t])) fits = false; } if (fits) { cases.push([f, M]); add(M[f(y, r, n, l)]); if (split()) return null; } }
    const tab = [], tune = []; if (!lite || lite === 3) {
      for (const f of s ? [t => y[t - 1], t => r[t - 1], t => s[t]] : [t => y[t - 1], t => r[t - 1]]) { const M = [7, 7, 7]; let fits = true; for (let t = 1; t < n && fits; t++) if (!(M[f(t)] &= 1 << r[t])) fits = false; if (fits) { tab.push([f, M]); S |= M[f(n)]; if (split()) return null; } }
      for (const m of [3, 4]) { for (let c = 0; c < m; c++) { let a = 7, M = lite ? HIS : HIS | W; for (let t = 0; t < n && a && M; t++) if (t % m === c) a &= 1 << r[t]; else if (t) M &= mask[t]; if (a && M) tune.push(t => t % m === c ? a : -M); } const X = Array(m).fill(7); for (let t = 0; t < n; t++) X[t % m] &= 1 << r[t]; if (X.every(x => x)) tune.push(t => X[t % m]); }
    }
    const one = ONE.filter(f => { let said = 0; for (let t = n - 1; t > 0; t--) { const p = f(y, r, t); if (p < 0) continue; if (p !== r[t]) return false; said++; } return said >= Math.min(4, n - 3); });
    const alone = patterns(r); for (let q = 0; q < 2; q++) {
      t = n + q; S = 0; for (const [f, M] of cases) add(M[f(y, r, t, l)]); for (const [f, M] of tab) S |= M[f(t)]; for (const f of tune) { const x = f(t); if (x < 0) add(-x); else S |= x; } for (const f of one) { const p = f(y, r, t); if (p >= 0) S |= 1 << p; } for (const x of alone) if (x[q] >= 0) S |= 1 << x[q];
      if (!S || split()) return null; const p = S >> 1, m = moves ? moves[q] : up(p, 1); out.push(p); r.push(p); y.push(m); l.push(l[t] + won(m, p));
    }
    return out;
  }

  /** The same where the arrows say what his sign hangs on (your last sign, or his word): then only one question is open, what he makes of each of the three. null if the record hasn't shown it, or if his own row looks like a pattern that goes on differently. */
  function told(T, moves) { const alone = patterns(T.r), y = T.y.slice(), r = T.r.slice(), key = t => T.s ? T.s[t] : t ? y[t - 1] : -1, M = [-1, -1, -1], out = []; for (let t = 0; t < r.length; t++) if (key(t) >= 0) M[key(t)] = r[t]; for (let q = 0; q < 2; q++) { const p = M[key(y.length)]; if (p < 0 || alone.some(x => x[q] >= 0 && x[q] !== p)) return null; out.push(p); r.push(p); y.push(moves ? moves[q] : up(p, 1)); } return out; }

  /* Who counts signs, and how somebody may imagine that: all of yours or his, or only the last two to six; and where two are level, the one that came later, the one that came first, or a favourite. */
  const COUNTS = []; for (const own of [false, true]) for (const back of [2, 3, 4, 5, 6, 99]) for (const tie of ['late', 'last', 'first', '012', '021', '102', '120', '201', '210']) for (const k of [0, 1, 2]) COUNTS.push((y, r, t) => {
    const l = (own ? r : y).slice(Math.max(0, t - back), t), c = [0, 0, 0]; for (const x of l) c[x]++; const top = [0, 1, 2].filter(x => c[x] === Math.max(...c)), by = (f, sign) => top.slice().sort((a, b) => sign * (f(a) - f(b)))[0]; return up(tie === 'late' ? by(x => l.lastIndexOf(x), -1) : tie === 'last' ? by(x => l.lastIndexOf(x), 1) : tie === 'first' ? by(x => l.indexOf(x), 1) : by(x => tie.indexOf(x), 1), k);
  });
  for (const k of [0, 1, 2]) COUNTS.push((y, r, t) => { let now = y[0]; const c = [0, 0, 0]; for (let i = 0; i < t; i++) if (++c[y[i]] > c[now]) now = y[i]; return up(now, k); });      // stays with a sign of yours until another one has come more often
  /** Does everybody who counts, and whose count fits every round, expect the same two signs as he really plays? moves: your two signs, or none: the ones that win. */
  function counted(T, moves) {
    const y = T.y, r = T.r, n = y.length, p = next(habit(T), T, n), Y = y.concat(moves ? moves[0] : up(p, 1)), R = r.concat(p), b = next(habit(T), { y: Y, r: R, s: T.s }, n + 1);
    return COUNTS.every(f => { for (let t = n - 1; t > 0; t--) if (f(y, r, t) !== r[t]) return true; return f(y, r, n) === p && f(Y, R, n + 1) === b; });
  }

  /* ---------- what tempts ---------- */
  /** A light habit held against the record: how much of it it explains, where it breaks, and what somebody plays who believes it. */
  function tempt(h, T, d) {
    const n = T.y.length; let hit = 0, said = 0, b = -1, tail = 0; for (let t = 0; t < n; t++) { const m = next(h, T, t); if (m < 0) continue; said++; if (m === T.r[t]) { hit++; tail++; } else { tail = 0; if (b < 0) b = t; } } if (b < 0 || !said) return null;
    return { h, share: hit / said, b, tail, pair: believer(h, T, n) };
  }
  const tempts = (T, d) => LIGHT.concat(T.s ? [0, 1, 2].map(k => ['said', k]) : [], d && d.near || []).filter(h => J(h) !== J(habit(T))).map(h => tempt(h, T, d)).filter(Boolean).sort((a, b) => b.share + b.b / 60 + b.tail / 60 - a.share - a.b / 60 - a.tail / 60);

  /* ---------- a record ---------- */
  /** Does one lens show the whole habit at a glance: the same step in every round? Above height 5 that is no puzzle any more. */
  const glance = T => ['h', 'y', 'w'].concat(T.s ? 's' : []).some(L => { const steps = new Set(); for (let t = 0; t < T.y.length; t++) { const f = source(T, L, t); if (f) steps.add(up(T.r[t], -(f[0] === '=' ? T.y[f[1]] : T[f[0]][f[1]]))); } return steps.size === 1; });
  /** His part of a record against these signs of yours; the rounds in which he has nothing to go by yet are drawn. */
  function against(r, c, y, s) { const T = { c, y, r: [], s }, h = BOOK[c].h; for (let t = 0; t < y.length; t++) { const m = next(h, T, t); T.r.push(m < 0 ? r.int(3) : m); } return T; }
  /** Your signs: drawn, but nobody plays the same sign four times running, and every sign comes up. */
  function signs(r, n, o) { const y = []; while (y.length < n) { const a = y[y.length - 1], b = y[y.length - 2], x = o.again && a !== undefined && r.chance(o.again) ? a : r.int(3); if (x === a && a === b && y[y.length - 3] === a) continue; y.push(x); } return new Set(y).size === 3 ? y : null; }
  /** Whatever half of his habit the two rounds need has been seen twice in the record. */
  function seen(T, a) { const h = habit(T), n = T.y.length, X = turned(T, a); return [n, n + 1].every(t => { const m = look(h, X, t); return m && (!BOOK[T.c].two || seq(n).filter(i => i && (look(h, X, i) || {}).b === m.b).length > 1); }); }
  /** o: { c, n: [from, to], door: the wrong habit that has to tempt, lead: [least, most] rounds he is ahead, again: how often you repeat a sign, scent: [least, most] share of the record that the best wrong habit explains, last(T): is the end of the record what the idea needs?, thought: no lens may show the habit at a glance, half, not: a character whose habit gives the right pair in too many of these records, says, arrows, counts: he counts signs himself, and the reason says who comes first where two are level; false: nobody who counts is asked (two ideas that are held back), tries } */
  function deal(r, o) {
    const n = r.range(...o.n), want = r.chance(0.3), apart = o.not && r.chance(0.6) ? BOOK[o.not].h : null, light = /^(res|rep|score|turns)$/.test(BOOK[o.c].h[0]) ? 2 : 1, halves = BOOK[o.c].h.slice(1).filter(Array.isArray), count = !o.arrows && o.counts !== false;      // the arrows say that his sign hangs on one sign alone, so nobody counts there
    for (let i = 0; i < (o.tries || 60); i++) {
      const y = signs(r, n, o); if (!y) continue; const s = o.says ? seq(n + 14).map(() => r.int(3)) : undefined, T = against(r, o.c, y, s), l = -lead(T, n); if (o.thought && glance(T)) continue; if (l < o.lead[0] || l > o.lead[1] || (o.last && !o.last(T))) continue;
      const p = o.arrows ? told(T) : agree(T, null, o.lib); if (!p) continue; const a = p.map(x => up(x, 1)); if (net(shell(T), [], a) !== 20) continue; if (a[0] === up(T.r[n - 1], 1) && !want && !o.free) continue;      // "beat his last sign" is right in one record of three at most
      if (!o.half && halves.some(h => J(believer(h, T, n)) === J(a))) continue;      // one half of his habit alone would do; `half`: this record may end like that, others of the idea don't
      if (apart && J(believer(apart, T, n)) === J(a)) continue;
      const L = tempts(T, o); if (L.some(x => J(x.pair) === J(a) && x.share > (o.half ? 0.85 : 0.6))) continue; if (!seen(T, a)) continue; const t = o.door ? L.find(x => J(x.h) === J(o.door) && J(x.pair) !== J(a)) : L.find(x => J(x.pair) !== J(a)); if (!t || t.share < o.scent[0] || t.share > o.scent[1]) continue;
      if (count && !counted(T)) continue; if (!PAIRS.every(q => J(q) === J(a) || (o.arrows ? told(turned(T, q)) : agree(turned(T, q), null, light) && (!count || counted(turned(T, q)))))) continue;      // the rematch
      return { T, a, t };
    }
    return null;
  }
  /** A record as a puzzle, for the functions of the place that take one. */
  const shell = T => ({ data: { c: T.c, y: T.y, r: T.r, s: T.s } });
  const turned = (T, q) => { const X = { c: T.c, y: T.y.slice(), r: T.r.slice(), s: T.s }; turn(X, q); return X; };
  const FULL = {
    parrot: 'He plays what you played last.', moth: 'He plays what your last sign beats.', general: 'He beats the sign you have just played.', fox: 'He says one sign and plays what beats the answer to it.', fan: 'He plays the sign that won the last round, his or yours.', mule: 'He keeps his sign until it loses. Then he takes what beats yours.',
    gentleman: 'He copies you. Only after a draw he plays what your sign beats.', cat: 'Play a sign twice, and he beats it. Change, and he copies you.', banker: 'While he leads, he keeps his sign. Otherwise he beats your last one.', loser: 'He plays what he says. Only after a loss he beats the answer to it.', winner: 'He beats the answer to what he says. Only after a loss he keeps his word.',
    bear: 'He keeps his sign until it loses twice in a row. Then he takes what beats yours.', clockmaker: 'He thinks you take the same step again, and beats where that leads.', elephant: 'He remembers what you played last time after this sign, and beats that.',
    postman: 'He plays what you played the round before last.', twinsA: 'He does two things in turn: he goes on, rock, paper, scissors, and he copies you.', twinsB: 'He does two things in turn: he copies you, and he goes on, rock, paper, scissors.', bookkeeper: 'He counts your signs and beats the one you have played most.'
  };
  /** Scissors come, rock and paper come(s). */
  const verb = (s, v) => s === 2 ? v.replace(/s$/, '') : v;
  const comes = (T, a) => { const out = turn({ c: T.c, y: T.y.slice(), r: T.r.slice(), s: T.s }, a); return `${SIGN[out[0].r]} ${verb(out[0].r, 'comes')}, then ${SIGN[out[1].r]}`; }, goal = l => l > 0 ? `He is ${num(l)} ahead, and two rounds are left. Win both.` : l === 0 ? 'You are level, and two rounds are left. Win both.' : `You are ${num(-l)} ahead, and two rounds are left. Win both.`;
  function part(o, x, extra) { const { T, a, t } = x, n = T.y.length, d = { c: T.c, y: T.y, r: T.r }; if (T.s) d.s = T.s; if (o.near) d.near = o.near; if (o.arrows) d.arrows = true; if (o.lens) d.lens = o.lens; const last = T.s && T.s[n + 1]; d.why = `${T.c === 'fox' ? `He says ${SIGN[last]}, you would play ${SIGN[up(last, 1)]}, and he plays ${SIGN[up(last, 2)]}.` : FULL[T.c]}${o.counts && level(T, a) ? ' Level? Then the later one.' : ''} So ${comes(T, a)}.`; return Object.assign({ ask: o.lens ? 'Small sign: what he said. Card: what he played. Win both rounds.' : goal(-lead(T, n)), data: d, answer: [a], trap: { move: 'fits', answer: [t.pair] }, d: TR.clamp((t.share - 0.3) * 1.3 + (n - o.n[0]) * 0.05, 0.05, 0.95) }, extra); }
  const add = (name, lv, saying, f, o) => P.ideas.push(Object.assign({ id: name, lv, say: saying, draw(r, l) { const q = f(r, l), x = deal(r, q); return x && part(q, x, q.law ? { law: Object.assign({ without: [x.t.pair], turned: !!q.turned }, q.turned ? { holds: [1, 0, 0, 0], breaks: { 1: 'He has one habit, from the first round to the last.', 2: 'Signs are played. Nothing gets more or fewer.', 3: 'No lamp here. It is about signs.' } } : null) } : null); } }, o));
  /** Are two of your signs level when he counts for one of the two rounds? */
  const level = (T, a) => [T.y, T.y.concat(a[0])].some(l => { const c = [0, 1, 2].map(s => l.filter(x => x === s).length); return c.filter(x => x === Math.max(...c)).length > 1; });
  const by = (l, from, ...v) => v[Math.min(v.length - 1, l - from)];
  P.M.lab = { agree, patterns, deal, tempts, against, FULL };      // for the test

  /** How the last round went: 1 you won it, 0 a draw, -1 he did. An idea ends its records in different ways, so that its look doesn't give the answer away. */
  const end = T => won(T.y[T.y.length - 1], T.r[T.r.length - 1]), drawn = T => end(T) === 0, down2 = T => { const n = T.y.length; return end(T) > 0 && won(T.y[n - 2], T.r[n - 2]) > 0 && T.r[n - 1] === T.r[n - 2]; };

  /* ---------- he looks at your last sign ---------- */
  /* the first height of each: arrows show what his sign hangs on, and there is only to see what he makes of it */
  add('copies', [1, 4], 'He looks at your last sign, so your first one decides his second.', (r, l) => l < 2 ? { c: r.pick(['parrot', 'moth']), arrows: true, n: [6, 8], lead: [-2, 2], scent: [0, 0.8], again: 0.2, free: true, tries: 400 }
    : { c: 'parrot', n: by(l, 2, [7, 8], [7, 8], [8, 8]), lead: [l < 3 ? -1 : 1, 2], scent: by(l, 2, [0, 0.8], [0.45, 0.8], [0.55, 0.9]), again: 0.15, tries: 500 });
  add('beats', [3, 5], 'He beats your last sign: he expects you to play it again.', (r, l) => ({ c: 'general', arrows: l < 4, n: by(l, 3, [8, 8], [8, 8], [8, 8]), lead: [1, 3], scent: by(l, 3, [0.3, 0.75], [0.45, 0.8], [0.5, 0.9]), again: 0.15, tries: 120 }));

  /* ---------- it hangs on something else as well ---------- */
  add('sulks', [5, 6], 'He keeps his sign until it loses.', (r, l, beaten = r() < (l < 6 ? 0.58 : 0.5)) => ({ c: 'mule', half: beaten, n: by(l, 5, [7, 8], [8, 8], [8, 9], [9, 9]), lead: [0, 2], scent: by(l, 5, [0.5, 0.75], [0.5, 0.8], [0.6, 0.85], [0.7, 0.9]), again: 0.1, free: true, last: T => beaten ? end(T) > 0 : end(T) < 1, tries: 900 }));      // fewer records of the beaten kind stand up to everybody who counts, so height 5 asks for them more often: in the end it is nearly half and half
  add('draw', [6, 7], 'The rare case tells: after a draw he does something else.', (r, l, rare = r() < 0.52) => ({ c: 'gentleman', half: !rare, n: by(l, 6, [8, 9], [8, 9], [9, 9], [9, 10]), lead: [rare ? 1 : 0, 4], scent: by(l, 6, [0.4, 0.75], [0.5, 0.8], [0.55, 0.8], [0.6, 0.8]), again: 0.15, last: T => rare ? drawn(T) : end(T) > 0, tries: 800 }));
  add('patient', [8, 11], 'He forgives his sign one loss. When it loses twice in a row, he drops it.', (r, l, x = r(), how = x < by(l, 8, 0.25, 0.32, 0.36, 0.38) ? 0 : x < 0.8 ? 1 : 2) => ({ c: 'bear', half: how > 1, n: by(l, 8, [8, 9], [9, 9], [9, 10], [10, 10]), lead: [-6, 1], scent: by(l, 8, [0.5, 0.75], [0.55, 0.8], [0.6, 0.9], [0.7, 0.92]), again: 0.4, free: true, last: T => how === 1 ? down2(T) : how ? end(T) < 1 : end(T) > 0 && !down2(T), tries: 800 }));
  add('twice', [8, 12], 'He watches whether you repeat yourself.', (r, l, how = r.pick(l < 12 ? [0, 0, 0, 0, 0, 0, 0, 0, 1, 2, 2, 2] : [0, 0, 0, 0, 0, 0, 1, 2, 2, 2])) => ({ c: 'cat', not: how === 2 ? 'fan' : undefined, half: how === 2, n: by(l, 8, [8, 9], [9, 9], [9, 9], [9, 10], [10, 10]), lead: [1, 2], scent: by(l, 8, [0.4, 0.75], [0.45, 0.8], [0.5, 0.85], [0.55, 0.9], [0.6, 0.9]), again: 0.4, last: T => { const [a, b, c] = T.y.slice(-3); return how === 2 ? b !== c : b === c && (a === b) === !how; }, tries: how ? 600 : 2500 }));
  add('step', [10, 12], 'He expects your next step to be like your last one.', (r, l) => ({ c: 'clockmaker', n: by(l, 10, [9, 9], [9, 10], [10, 10]), lead: [1, 3], scent: by(l, 10, [0.35, 0.75], [0.4, 0.8], [0.45, 0.9]), again: 0.25, tries: 120 }));
  /** Every sign of yours has come up before the last round, so that he always has something to remember. */
  add('mem', [10, 12], 'He remembers what you did last time after this sign.', (r, l) => ({ c: 'elephant', n: by(l, 10, [9, 10], [10, 10], [10, 10]), lead: [1, 4], scent: by(l, 10, [0.3, 0.75], [0.35, 0.8], [0.4, 0.9]), again: 0.1, tries: 160, last: T => new Set(T.y.slice(0, -1)).size === 3 }));

  /* ---------- he talks ---------- */
  add('says', [1, 5], 'He never plays what he says: he beats whoever believes him.', (r, l) => ({ c: 'fox', arrows: l < 2, lens: l < 3 ? 's' : undefined, n: by(l, 1, [5, 6], [6, 7], [6, 7], [6, 7], [7, 7]), lead: l < 2 ? [0, 3] : [1, 3], scent: [0, by(l, 1, 0.6, 0.6, 0.6, 0.7, 0.8)], door: r.chance(l < 4 ? 0.7 : 0.4) ? ['said', 0] : undefined, again: 0.1, says: true, lib: 3, tries: 400 }));
  add('lies', [6, 9], 'When does he lie? The round before tells.', (r, l) => ({ c: r.pick(['loser', 'winner']), n: by(l, 6, [7, 8], [8, 8], [8, 9], [9, 9]), lead: [1, 2], scent: by(l, 6, [0.4, 0.8], [0.45, 0.85], [0.5, 0.9], [0.5, 0.9]), again: 0.1, says: true, tries: 200 }));

  /* ---------- the law: one thing decides ---------- */
  const KEY = { holds: [1, 0, 0, 0], breaks: { 1: 'He has one habit, from the first round to the last.', 2: 'Signs are played. Nothing gets more or fewer.', 3: 'No lamp here. It is about signs.' } }, FAN = BOOK.fan.h, MULE = BOOK.mule.h, BANK = BOOK.banker.h;
  /** Turned: it looks as if it mattered who won, and one habit does for every round. */
  add('keeps', [4, 5], 'The sign that won is played again, his or yours.', (r, l, turned = r.chance(0.33), his = r() < by(l, 4, 0.42, 0.5, 0.48, 0.5)) => turned ? { c: 'general', near: [MULE], door: MULE, n: by(l, 4, [7, 8], [8, 8], [8, 9], [9, 9]), lead: [0, 3], scent: [0.5, 0.92], again: 0.15, free: true, last: T => his ? drawn(T) : end(T) !== 0, law: true, turned: true, tries: 3000 }
    : { c: 'fan', not: 'cat', half: !his, door: his ? ['you', 0] : undefined, n: by(l, 4, [7, 8], [8, 8], [8, 9], [9, 9]), lead: [1, 3], scent: by(l, 4, [0.4, 0.75], [0.4, 0.8], [0.5, 0.9], [0.5, 0.9]), again: 0.15, last: T => his ? end(T) < 0 : end(T) > 0, free: true, law: true, tries: 2000 }, { law: Object.assign({ id: 'key' }, KEY) });
  /* turned: the cat, because the mule is told by who won alone, and he belongs to heights 5 and 6 */
  add('mood', [9, 12], 'The score decides: while he leads, he changes nothing.', (r, l, turned = r.chance(0.33), how = r.pick([0, 0, 0, 1, 1, 2, 2])) => turned ? { c: 'cat', thought: true, half: how > 1, near: [BANK], door: BANK, n: by(l, 9, [9, 9], [9, 10], [10, 10]), lead: [-1, 2], scent: [0.5, 0.92], again: 0.15, free: true, last: T => how > 1 ? end(T) > 0 : end(T) < 1, law: true, turned: true, tries: 3000 }
    : { c: 'banker', thought: true, half: how > 0, near: [MULE], door: how < 2 ? ['you', 1] : undefined, n: by(l, 9, [9, 9], [9, 10], [10, 10]), lead: how ? how > 1 ? [-3, 0] : [2, 4] : [1, 1], scent: by(l, 9, [0.4, 0.8], [0.45, 0.85], [0.5, 0.9]), again: 0.15, free: true, law: true, tries: 3000 }, { law: Object.assign({ id: 'key' }, KEY) });

  /* ---------- one sign is gone ---------- */
  /** The next round can't be won, because the sign that would win it is gone: only a draw or a loss is left, and one of the two makes him play something that can be beaten. */
  P.ideas.push({ id: 'gone', lv: [10, 12], say: 'A round you can’t win can still prepare the next one.', draw(r, l) {
    /* What helps follows from the character. The banker: a draw, then your last sign. The clockmaker and the elephant: a draw, then the same sign again. Here the two look alike, and only his habit tells them apart, so most puzzles are of these two kinds, half and half.
       The clockmaker on the move (give it away, then the same again) is told by the sign that is gone alone; he comes now and then, so that a draw isn't always the first step. The general and the parrot would fit too, but the lens shows them at one glance. The mule, the bear and the fan can't be beaten like this, and against the moth, the cat and the gentleman both first signs help. */
    const x = r(), giving = x < 0.09, c = x < 0.62 && !giving ? 'banker' : giving || l < 11 ? 'clockmaker' : r.pick(['clockmaker', 'elephant', 'elephant']), n = by(l, 10, 9, 9, 10);
    for (let i = 0; i < 1150; i++) {
      const y = signs(r, n, { again: 0.2 }); if (!y) continue; const T = against(r, c, y), h = BOOK[c].h, p = next(h, T, n); if (p < 0 || glance(T)) continue; const no = up(p, 1), then = z => next(h, turned(T, [z, z]), n + 1), ok = [p, up(p, 2)].filter(z => then(z) !== p && then(z) >= 0); if (ok.length !== 1 || (ok[0] !== p) !== giving) continue;
      const a = [ok[0], up(then(ok[0]), 1)], it = { data: { c, y, r: T.r, no } }, two = PAIRS.filter(q => can(it, q)), other = ok[0] === p ? up(p, 2) : p;
      const after = q => { const X = { data: { c, y: y.concat(q), r: turned(T, q).r, no } }, v = two.map(z => net(X, [], z)); return Math.max(...v) > 8; }; if (!two.every(q => J(q) === J(a) || after(q)) || !seen(T, a) || !two.every(q => agree(T, q) && counted(T, q))) continue;      // whatever was lost, one more round can be won, sometimes in more than one way
      if (!two.every(q => J(q) === J(a) || two.every(z => agree(turned(T, q), z, 2) && counted(turned(T, q), z)))) continue;
      const loses = ok[0] !== p, last = turned(T, a).r[n + 1]; return { ask: `Your ${SIGN[no]} ${no === 2 ? 'are' : 'is'} gone. Win one of the two rounds.`, data: { c, y, r: T.r, no, why: `${FULL[c]} Your ${SIGN[a[0]]} ${verb(a[0], loses ? 'loses' : 'draws')} now, but then ${SIGN[last]} ${verb(last, 'comes')}, and ${SIGN[a[1]]} ${verb(a[1], 'wins')}.` }, answer: [a], trap: { move: 'plan', answer: [[other, other]] }, d: TR.clamp(0.35 + (loses ? 0.2 : 0) + 0.05 * (n - 9), 0, 0.9) };
    }
    return null;
  } });

  /* ---------- the law: a few can fool you ---------- */
  /** Table A begins like table B: the same three rounds could be many habits. Turned: there the long record is the empty one, because you always played the same sign. */
  P.ideas.push({ id: 'whom', lv: [6, 9], say: 'Three rounds fit many habits. A long record fits one.', law: { id: 'few' }, draw(r, l) {
    const turnedOne = r.chance(0.33), c = r.pick(by(l, 6, ['general', 'moth'], ['general', 'mule'], ['cat', 'mule', 'fan'], ['cat', 'gentleman', 'fan'])), n = turnedOne ? by(l, 6, 7, 7, 8, 8) : 8;
    const x = deal(r, { c, n: [n, n], lead: [0, 3], scent: [0, 0.95], again: 0.15, free: true, tries: 2000 }); if (!x) return null; const { T, a } = x, s = r.int(3), m = turnedOne ? n + 1 : 3;
    /* who sits at the table that can't be known: one of several who all would have played like this, but go on differently. He wins every round there, so each lens shows one and the same step there as well: that a lens finds a habit doesn't tell the two tables apart. */
    const h2 = r.pick(['general', 'mule', 'fan', 'fan', 'banker', 'banker']), A = { c: h2, y: Array(m).fill(s), r: [up(s, 1)] }; for (let t2 = 1; t2 < m; t2++) A.r.push(next(BOOK[h2].h, A, t2));
    const first = r.chance(0.5) ? 0 : 1, t = first ? [T, A] : [A, T], k = first ? 0 : 1, quick = [up(s, 2), up(s, h2 === 'banker' ? 1 : 2), 1 - k]; if (agree(A)) return null;
    const why = turnedOne ? `At table ${first ? 'B' : 'A'} you always played the same sign: ${num(m)} rounds, and they say little. At table ${k ? 'B' : 'A'} one habit fits all ${num(n)}.` : `Three rounds at table ${first ? 'B' : 'A'} fit many habits. At table ${k ? 'B' : 'A'} only one fits all ${num(n)}.`; if (why.split(/\s+/).length > 25) return null;
    return { ask: 'Two tables. Sit down at one of them, and win both rounds.', data: { t: t.map(X => ({ c: X.c, y: X.y, r: X.r })), loose: 1 - k, why }, answer: [a.concat(k)], trap: { move: 'else', answer: [quick] }, law: { without: [quick], turned: turnedOne, holds: turnedOne ? [0, 0, 0, 1] : [1, 0, 0, 1], breaks: turnedOne ? { 0: 'Here the long record says nothing. Nobody changed.', 1: 'The last round says no more than the first.', 2: 'He lost none at one table, and that is the wrong one.' } : { 1: 'The last round says no more than the first.', 2: 'He never missed at the short table: the wrong one.' } }, d: 0.5 };
  } });

  /* ---------- the law: out of how many? ---------- */
  /** No habit, only favourites: what he played after each of your signs. The first round is worth the same whatever you play, so it can only choose the row for the second. */
  P.ideas.push({ id: 'steer', lv: [5, 8], say: 'Play the sign that makes his next one sure.', law: { id: 'many', holds: [1, 0, 0, 0], breaks: { 1: 'Here the bigger count is the worse bet.', 2: 'Nothing here is rare. It is his habit.', 3: 'Nobody is in danger. It is a game.' } }, draw(r, l) {
    const same = r.chance(0.33); for (let i = 0; i < 80; i++) { const x = one(r, l, same); if (x) return x; } return null;
  } });
  function one(r, l, same) {
    const last = r.int(3), [sure, long] = r.shuffle([0, 1, 2].filter(x => x !== last)), k = r.range(1, l > 6 ? 2 : 1), f = r.int(3), g = r.int(3), others = s => [up(s, 1), up(s, 2)], rows = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
    const few = by(l, 5, r.range(4, 5), r.range(4, 6), r.range(5, 6), r.range(5, 7)), slip = l > 6 ? r.int(2) : 0, big = few + r.range(1, 3); rows[last] = [k, k, k];
    if (same) { rows[sure][f] = big; rows[sure][others(f)[0]] = slip; rows[long][g] = few - 1; rows[long][others(g)[0]] = r.range(2, 3); rows[long][others(g)[1]] = r.range(1, 2); } else { rows[sure][f] = few; rows[sure][others(f)[0]] = slip; rows[long][g] = big; rows[long][others(g)[0]] = r.range(3, 4); rows[long][others(g)[1]] = r.range(2, 3); }
    if (rows.some(x => TR.sum(x) > 12)) return null; const o = { last, rows }, v = PAIRS.map(p => hope(o, p)).sort((a, b) => b - a), a = PAIRS.find(p => hope(o, p) === v[0]); if (v[0] - v[1] < 0.25 || a[0] !== sure) return null;
    /* the wrong door: the largest number on the board; turned: somebody who only looks at the row of the last sign, or at the sign he plays most of all */
    const all = [0, 1, 2].map(s => rows[0][s] + rows[1][s] + rows[2][s]), fav = all.indexOf(Math.max(...all)), quick = same ? [up(fav, 1), up(fav, 1)] : [long, up(g, 1)]; if (J(quick) === J(a) || hope(o, quick) > v[0] - 0.2) return null;
    /* what he plays if it comes to that: drawn from the row, but a poor choice never wins both rounds, and a good one draws the first and wins the second */
    const from = (row, no) => { const l = [0, 1, 2].filter(s => row[s] && s !== no); return l.length ? l.flatMap(s => Array(row[s]).fill(s)) : null; }, dice = PAIRS.flatMap(p => { const good = J(p) === J(a), one = good ? p[0] : r.pick(from(rows[last])); return [one, good ? up(p[1], 2) : r.pick(won(p[0], one) > 0 && from(rows[p[0]], up(p[1], 2)) || from(rows[p[0]]))]; });
    const [n1, m1] = [rows[sure][f], TR.sum(rows[sure])], [n2, m2] = [rows[long][g], TR.sum(rows[long])];
    return { ask: 'Two more rounds. Which two signs give you the best chance?', data: { odds: o, dice, why: `After your ${SIGN[sure]} he played ${SIGN[f]} ${num(n1)} times in ${num(m1)}, after your ${SIGN[long]} his favourite came only ${num(n2)} times in ${num(m2)}. So ${SIGN[a[0]]}, then ${SIGN[a[1]]}.` }, answer: [a], trap: { move: 'plan', answer: [quick] }, law: { without: [quick], turned: same, holds: same ? [1, 1, 0, 0] : [1, 0, 0, 0], breaks: same ? { 2: 'Nothing here is rare. It is his habit.', 3: 'Nobody is in danger. It is a game.' } : { 1: 'Here the bigger count is the worse bet.', 2: 'Nothing here is rare. It is his habit.', 3: 'Nobody is in danger. It is a game.' } }, d: TR.clamp(0.8 - (v[0] - v[1]), 0.2, 0.8) };
  }

  /* ---------- held back ---------- */
  add('delay', [6, 9], 'He copies what you played the round before last. It is settled already.', (r, l) => ({ c: 'postman', thought: true, n: by(l, 6, [7, 8], [8, 8], [8, 9], [9, 9]), lead: [1, 2], scent: by(l, 6, [0.35, 0.7], [0.4, 0.75], [0.45, 0.85], [0.5, 0.9]), again: 0.15, counts: false, tries: 160 }), { held: true });
  add('turns', [8, 11], 'Two rivals take turns, and each has his own habit.', (r, l) => ({ c: r.pick(['twinsA', 'twinsB']), thought: true, n: by(l, 8, [9, 9], [9, 10], [10, 10], [10, 10]), lead: [1, 2], scent: by(l, 8, [0.35, 0.7], [0.4, 0.75], [0.45, 0.85], [0.5, 0.9]), again: 0.15, counts: false, tries: 200 }), { held: true });
  add('tally', [9, 12], 'He counts everything you ever played.', (r, l) => ({ c: 'bookkeeper', thought: true, n: [10, 10], lead: [1, 3], scent: by(l, 9, [0.35, 0.8], [0.4, 0.8], [0.45, 0.85], [0.5, 0.9]), again: 0.2, counts: true, tries: 1200 }), { held: true });

  /* ---------- Show me ---------- */
  const size = t => t.split(/\s+/).length, fit = (at, ...l) => { const say = l.find(t => t && size(t) <= 16); return say ? { at, say } : null; };
  /** The habit that the quick answer goes by, and the round in which it breaks. */
  const quick = (it, w) => { const d = it.data, a = it.trap && it.trap.answer[0]; if (!a || d.odds || d.no !== undefined || d.t) return null; const T = records(it, [])[0], out = turn(T, a), q = out[0].w > 0 ? 1 : 0; return meant(it, T, out, q); };
  TR.helps.rival = {
    ask: 'fits', kind: 'Say his habit in words. Then try it on every round.', kinds: { else: 'Which habits fit? How many of them are there?', plan: 'What does your first sign make him play?' },
    where(it, w) {
      const d = it.data, T = records(it, w.g), X = T[0], n = X.y.length;
      if (d.odds) { const o = d.odds, i = [0, 1, 2].filter(x => x !== o.last).sort((a, b) => TR.sum(o.rows[b]) - TR.sum(o.rows[a]))[0], m = Math.max(...o.rows[i]); return fit('o' + i, `The most here: ${num(m)}. What share of its row is that? And in the others?`); }
      if (d.t) { const k = d.loose, A = T[k]; return fit(id(k, A.y.length - 1), 'Always the same sign against him. What would he do against another one?'); }
      if (d.no !== undefined) return fit(id(0, n), 'His card for this round lies there already. Yours decides the one after it.');
      const from = Math.max(0, n - 12), m = quick(it, w); if (m && m.b >= from) return fit(id(0, m.b), `“${claim(m.h)}”? Look at round ${m.b + 1}.`, `The first habit that comes to mind breaks in round ${m.b + 1}.`);
      return fit(id(0, from + 1), 'Look at his sign here, and at yours one round before.');
    },
    decided(it) { const m = quick(it); return m && fit(id(0, m.b), `“${claim(m.h)}” breaks here, in round ${m.b + 1}.`, `The first habit that comes to mind breaks here, in round ${m.b + 1}.`); }
  };
})();
