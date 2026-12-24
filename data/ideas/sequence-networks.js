/* Ideas for Keep it going, Networks. Every puzzle is played by its rule first; it is thrown away if any other reading of P.readings fits everything that is shown and says something else. */
(function () {
  'use strict';
  const TR = globalThis.TR, W = TR.worlds.networks, P = TR.places['sequence.networks'], K = P.kinds, { NUM, cap, uniq, sorted, same, all, drawn, deg } = P, SEAT = [5, 4];
  /** Draws until something comes out. */
  const until = (n, f) => (r, level) => { for (let i = 0; i < n; i++) { const x = f(r, level); if (x) return x; } return null; };
  /** One rule behind it: whatever else fits everything shown says the same. */
  const alone = (D, answer) => P.readings(D).every(q => q.stop || q.heavy || !q.says || same(q.says, answer));
  /** The finished puzzle; the rule itself has to be sure of the answer. door: which readings may be the quick answer, the most tempting first; it has to break somewhere. */
  function done(D, answer, o) {
    if (!same(P.readings(D)[0].says, answer) || !alone(D, answer)) return null; let trap = null; for (const id of o.doors || []) { const q = P.readings(D).filter(x => x.id === id && x.stop && x.says && !same(x.says, answer) && (!o.fair || o.fair(x)))[0]; if (q) { trap = { move: 'fits', answer: q.says }; D.door = id; break; } } if (!trap && o.doors) return null;
    if (trap && P.reason({ data: D, answer }, trap.answer).end !== 'breaks') return null; const it = { ask: o.ask, data: D, answer, trap, d: o.d === undefined ? 0.5 : o.d }; if (o.law) it.law = Object.assign({ without: trap.answer }, o.law); return it;
  }
  const comb = (n, k) => { let x = 1; for (let i = 0; i < k; i++) x = x * (n - i) / (i + 1); return x; };
  const sum = TR.sum, mark = (r, n, k) => { const l = Array(n).fill(0); r.sample(all(n), k).forEach(i => { l[i] = 1; }); return l; };

  /* ---------- a secret goes round ---------- */
  const STORY = 'A secret goes round. The number is the day on which somebody heard it.';
  /** The day on which everybody hears it, 0: never. The same as playing it day by day (P.told), only faster: it is asked thousands of times. */
  const arrive = (g, start, R) => { const t = Array(g.n).fill(99), w = R.wavy === undefined ? 1 : R.wavy, lazy = g.look && R.square < 0; t[start] = 1; for (let on = true; on;) { on = false; for (const [a, b, z] of g.e) { const k = z === 3 ? w : 1; if (!k) continue; if (!(lazy && g.look[a]) && t[a] + k < t[b]) { t[b] = t[a] + k; on = true; } if (!(lazy && g.look[b]) && t[b] + k < t[a]) { t[a] = t[b] + k; on = true; } } } return t.map(x => x > 12 ? 0 : x); };
  /** shows: readings that the numbers on the plate have to refute · needs: rules without which another answer comes out · over: nine of ten puzzles where straight lines alone give the answer are thrown away
      o: { size, cross, wavy: how many, square: how many, now, ahead: days, rule, doors, why, win, most } */
  const secret = p => until(3000, (r, level) => {
    const o = p(r, level), [n, m] = r.pick(o.size), g = W.make(r, n, m, 4); if (!g) return null; if (o.wavy) { const w = mark(r, m, r.pick(o.wavy)); g.e = g.e.map((e, i) => w[i] ? e.concat(3) : e); }
    const start = r.int(n); if (o.square) { g.look = mark(r, n, r.pick(o.square)); if (o.deep) { const F = W.far(g, start), a = all(n).filter(x => F[x] === 1), b = all(n).filter(x => F[x] === o.now - 1); if (!b.length) return null; g.look = g.look.map(() => 0); g.look[r.pick(a)] = 1; g.look[r.pick(b)] = 1; if (o.square.length > 1 && r.chance(0.6)) g.look[r.int(n)] = 1; } if (g.look[start]) return null; }      // deep: one near the start, whose silence can be seen, and one among the newest
    const D = { k: 'spread', g, d: { s: SEAT.concat(0), at: all(n) }, t: all(n).map(x => x === start ? 1 : 0), now: o.now, ask: o.now + (o.ahead || 1), rule: o.rule }, t = arrive(g, start, o.rule);
    const answer = all(n).filter(x => t[x] === D.ask), blank = t.filter(x => !x || x > o.now).length; if (!answer.length || answer.length > 4 || comb(blank, answer.length) < 4 || !t.includes(o.now)) return null; if (o.newest && same(all(n).filter(x => (!t[x] || t[x] > o.now) && W.map(g).near[x].some(q => t[q] === o.now)), answer)) return null; if (o.over && same(all(n).filter(x => (!t[x] || t[x] > o.now) && g.e.some(([a, b, z]) => z !== 3 && ((a === x && t[b] === o.now) || (b === x && t[a] === o.now)))), answer) && r.chance(0.9)) return null; D.t = t.map(x => x <= o.now ? x : 0);
    if ((o.shows || []).some(q => !P.follow(D, q).stop) || (o.needs || []).some(q => same(P.follow(D, q).says, answer))) return null; if (o.square) { const quick = P.follow(D, {}).says; if (!quick || same(quick, answer) || [2, 3].some(k => { const x = P.follow(D, Object.assign({}, o.rule, { square: k })); return !x.stop && same(x.says, quick); })) return null; }      // the quick answer must not be what a square that waits longer would say: that fits
    if ((o.must || []).some(q => { const x = P.follow(D, q); return !x.stop && x.says && !same(x.says, answer); }) || (o.quick && !P.follow(D, {}).stop)) return null;      // before it is drawn: the readings that need no drawing
    for (let i = 0; i < 6; i++) { D.d = W.lay(r, g, { s: SEAT, cross: o.cross || 0 }); if (!D.d) continue; const E = Object.assign({}, D, { story: STORY, th: 'bubble', how: 'set', why: o.why(t), win: o.win(t, g, start) }), it = done(E, answer, { doors: o.doors, fair: o.fair && (q => o.fair(E, q)), ask: `Who hears it on day ${D.ask}? Tap all of them.`, d: o.d }); if (it) return it; } return null;
  });
  const lastDay = t => Math.max(...t), whole = t => t.every(Boolean) ? `By day ${lastDay(t)} everybody knows it.` : 'So it goes round.';

  /* ---------- a phone chain ---------- */
  const CALLS = { two: ['Everybody calls two others, in the order in which they were called themselves.', 'The first one who still had a call left.'], three: ['Everybody calls three others, in the order in which they were called themselves.', 'The first one who still had a call left.'], round: ['Every round everybody who knows it calls one more: first one call, then two, then four.', 'Every round twice as many calls.'] };
  const phone = until(200, (r, level) => {
    const rule = level === 1 ? r.pick(['two', 'three']) : level === 2 ? r.pick(['two', 'two', 'three']) : r.pick(['three', 'round', 'round']), n = level === 1 ? r.pick([5, 6, 7, 8]) : rule === 'three' ? r.pick([6, 7, 8]) : rule === 'round' ? r.pick([5, 8, 9, 10]) : r.pick([5, 6, 7, 8]), want = level === 1 ? 1 : 2, host = [null]; for (let k = 1; k < n + want; k++) host.push(P.CALL[rule].f(host, k));
    const g = { n, e: host.slice(1, n).map((h, i) => [h, i + 1, 1]) }, d = W.lay(r, g, { s: SEAT, cross: 0 }); if (!d) return null; const D = { k: 'calls', g, d, story: 'A phone chain. The numbers show in which order they were called.', th: 'phone', how: 'row', want, n, host, rule, why: CALLS[rule][0], win: CALLS[rule][1] };
    return done(D, host.slice(n), { doors: ['one', 'next', 'again', rule === 'round' ? 'two' : 'round'], ask: want === 1 ? `Who calls number ${n + 1}?` : `Who calls number ${n + 1}, and who calls number ${n + 2}?` });
  });

  /* ---------- a plant that grows ---------- */
  const GROWS = { ends: 'It grows at its tips: every point with only one line gets a new one.', knots: 'It grows where three or more lines meet.', twos: 'It grows where just two lines meet.', next: 'It grows right behind its tips: at the points that a dead end hangs on.' }, BED = [5, 3];
  const plant = until(500, (r, level) => {
    const rule = level === 2 ? 'ends' : level === 3 ? r.pick(['ends', 'knots', 'knots']) : r.pick(['twos', 'next', 'knots']), f = P.GROW[rule].f, a = W.make(r, r.pick([5, 6]), r.pick([5, 6]), 4), g = W.make(r, level === 2 ? 7 : 8, level === 2 ? 7 : r.pick([8, 9]), 4); if (!a || !g) return null;
    const from = f(a), to = sorted(f(g)); if (from.length < 2 || from.length > 3 || to.length < 2 || to.length > 4) return null; const grown = { n: a.n + from.length, e: a.e.concat(from.map((p, i) => [p, a.n + i])) }, d0 = W.lay(r, grown, { s: BED, cross: 0 }), d = W.lay(r, g, { s: BED, cross: level > 3 ? 1 : 0 }); if (!d0 || !d) return null;
    const D = { k: 'grow', past: [{ g: grown, d: d0, new: from.map((_, i) => a.n + i), cap: 'this plant grew' }], cap: 'this one is next', g, d, story: 'Two plants of one kind. The first one has grown: its green points are new.', th: 'bush', how: 'set', rule, why: GROWS[rule], win: 'New shoots, all in the right places.' };
    return done(D, to, { doors: ['rim', 'ends', 'inner', 'all', 'top', 'knots', 'next', 'twos'], ask: 'Where does the second plant grow? Tap every point that gets a new one.' });
  });

  /* ---------- a cat in a house ---------- */
  const cat = until(400, (r, level) => {
    const n = level === 4 ? 7 : 8, g = W.make(r, n, level === 6 ? n : level === 5 ? r.pick([n - 1, n]) : n - 1, 4); if (!g) return null; const h = [r.int(n)]; for (let i = 0; i < 30; i++) { const l = P.WALK.new.f(g, h); if (!l.length) break; h.push(r.pick(l)); }
    const M = W.map(g), back = h.map((p, i) => i && h.slice(0, i).includes(p)), off = i => back.slice(0, i).some((x, j) => x && j + 1 < i && !back[j + 1]);      // it has turned back once and gone on into another room
    const cuts = all(h.length - 3).filter(c => c > 4 && c < 12 && off(c) && [0, 1, 2].some(j => back[c + j]) && [0, 1, 2].some(j => !back[c + j] && j)); if (!cuts.length || g.e.some(([x, y]) => M.near[x].length + M.near[y].length > 7)) return null; const c = r.pick(cuts); if ([0, 1, 2].reduce((x, j) => x * M.near[h[c + j - 1]].length, 1) < 4) return null; { const e = h.slice(0, c); for (let j = 0; j < 3; j++) { const l = M.near[e[e.length - 1]].filter(q => q !== e[e.length - 2]).sort((x, y) => x - y); e.push(l.length ? l[0] : e[e.length - 2]); } if (same(e.slice(c), h.slice(c, c + 3)) && r.chance(0.6)) return null; } const d = W.lay(r, g, { s: SEAT, cross: 0 }); if (!d) return null;
    const D = { k: 'walk', who: 'cat', g, d, story: 'A cat walks through a house. Below is its way so far.', th: 'cat', how: 'row', want: 3, way: h.slice(0, c), rule: 'new', why: 'It goes into a room it hasn’t seen. If there is none, it goes back the way it came.', win: 'Curious, but never lost.' };
    return done(D, h.slice(c, c + 3), { doors: ['home', 'back', 'long', 'seldom'], ask: 'Where does it go next? Tap the next three rooms.' });
  });

  /* ---------- a toy train ---------- */
  /** What somebody writes who never looks at the rails: the longest piece at the end of the way that was there before, and what came after it. */
  const tape = h => { const o = h.slice(); for (let i = 0; i < 3; i++) { let best = 0, next; for (let j = 0; j < o.length - 1; j++) { let k = 0; while (k <= j && o[j - k] === o[o.length - 1 - k]) k++; if (k && k >= best) { best = k; next = o[j + 1]; } } if (!best) return null; o.push(next); } return o.slice(h.length); };
  const train = until(600, (r, level) => {
    const forks = 3, n = level === 8 ? 6 : 7, out = all(n).map(() => []), has = (a, b) => out[a].includes(b) || out[b].includes(a), ring = r.shuffle(all(n)); ring.forEach((p, i) => { out[p].push(ring[(i + 1) % n]); });      // one ring through all of them, then the forks
    const at = r.sample(all(n), forks); for (const p of at) { const l = all(n).filter(q => q !== p && !has(p, q)); if (!l.length) return null; out[p].push(r.pick(l)); }
    const g = { n, e: all(n).flatMap(p => out[p].map(q => [p, q, 1])) }, h = [r.int(n)], M = W.map(g); while (h.length < 20) { const l = P.WALK.turn.f(g, h); h.push(r.pick(l)); }
    const c = r.range(level === 8 ? 9 : 10, 12), next = h.slice(c - 1, c + 2), seen = p => h.slice(0, c - 1).filter(x => x === p).length; if (next.filter(p => M.out[p].length > 1).length < 2 || next.some(p => M.out[p].length > 1 && seen(p) < 2) || !at.some(p => seen(p) > 2) || same(tape(h.slice(0, c)), h.slice(c, c + 3))) return null;
    /* the short rail, the long one, up, down, where most lines are: none of them right too often */
    const next3 = h.slice(c, c + 3), habit = f => { const e = h.slice(0, c); for (let j = 0; j < 3; j++) { const p = e[e.length - 1], l = M.out[p]; e.push(l.length < 2 || f(p, l[0]) <= f(p, l[1]) ? l[0] : l[1]); } return same(e.slice(c), next3); }, some = l => l.filter(habit).length, most = r.chance(0.3) ? 3 : 1;
    const plain = some([(p, q) => -M.near[q].length, (p, q) => M.near[q].length, (p, q) => q, (p, q) => -q]); if (plain > most) return null; let d = null;
    for (let k = 0; k < 5 && !d; k++) { d = W.lay(r, g, { s: SEAT, cross: level === 8 ? 0 : 1, starts: 5 }); if (!d) return null; const A = W.anchors(d.s), len = (p, q) => drawn({ d }, p, q); if (plain + some([len, (p, q) => -len(p, q), (p, q) => A[d.at[q]][1], (p, q) => -A[d.at[q]][1], (p, q) => A[d.at[q]][0], (p, q) => -A[d.at[q]][0]]) > most) d = null; } if (!d) return null;
    const D = { k: 'walk', who: 'train', g, d, story: 'A toy train. The rails run one way only. Below is its way so far.', th: 'train', how: 'row', want: 3, way: h.slice(0, c), rule: 'turn', why: 'At a fork it takes the other way than last time. Every fork remembers that for itself.', win: 'Every fork takes turns.' };
    return done(D, h.slice(c, c + 3), { doors: ['same', 'abc', 'zyx', 'shared', 'seldom'], ask: 'Where does the train go next? Tap the next three stations.' });
  });

  /* ---------- on arrows: a tail that leads into a ring, and perhaps points that nobody ever comes to ---------- */
  /** { g, l: the points along the way, the ring from place t on } */
  const track = (r, t, c, side) => { const n = t + c + side, p = r.shuffle(all(n)), l = p.slice(0, t + c), e = l.map((x, i) => [x, l[i + 1 < l.length ? i + 1 : t], 1]); p.slice(t + c).forEach(x => e.push([x, r.pick(l), 1])); return { g: { n, e: r.shuffle(e) }, l }; };
  const lamp = until(300, (r, level) => {
    const t = level === 6 ? 1 : level === 7 ? r.pick([1, 2]) : level === 8 ? r.pick([2, 3]) : 3, c = level === 6 ? 5 : level === 7 ? r.pick([5, 6]) : r.pick([4, 5, 6]), side = level < 8 ? 0 : t + c < 8 ? r.pick([1, 2]) : 0, N = level === 6 ? r.range(30, 45) : level === 7 ? r.range(35, 60) : level === 8 ? r.range(45, 80) : r.range(60, 100), { g, l } = track(r, t, c, side), D = { k: 'far', g, start: l[0], steps: N, story: 'A light jumps along the arrows, one point every second.', th: 'lamp', how: 'one' }, x = l[t + (N - t) % c], L = P.readings(D).slice(1);
    if (x === l[l.length - 1] || L.some(q => /whole|every/.test(q.id) && q.says[0] === x)) return null; D.d = W.lay(r, g, { s: SEAT, cross: 0 }); if (!D.d) return null; const rest = (N - t) % c, full = Math.floor((N - t) / c);
    D.why = `${cap(NUM[t])} ${t > 1 ? 'seconds' : 'second'} to get to the ring. The other ${N - t} go in rounds of ${NUM[c]}: ${rest ? NUM[rest] : 'none'} ${rest > 1 ? 'are' : 'is'} left over.`; D.win = `${full > 12 ? 'All the' : cap(NUM[full])} full rounds change nothing.`;
    return done(D, [x], { doors: ['whole'], ask: `It starts at the light. Where is it after ${N} seconds?`, law: { id: 'round' } });
  });
  const hare = until(300, (r, level) => {
    const t = level === 7 ? r.pick([1, 2]) : level === 8 ? r.pick([2, 3]) : r.pick([1, 2]), c = level === 7 ? r.pick([4, 5]) : r.pick([5, 6]), { g, l } = track(r, t, c, 0), D = { k: 'race', g, snail: l[0], hare: l[0], story: 'Along the arrows: the snail goes one point a day, the hare two.', th: 'hare', how: 'one' };
    if (level === 9) { D.snail = r.pick(l); D.hare = r.pick(l.filter(p => p !== D.snail)); } const { S, n } = P.race(D), x = P.at(S, n); if (n < 3 || n > 7 || P.readings(D).length < 2) return null; D.d = W.lay(r, g, { s: SEAT, cross: 0 }); if (!D.d) return null; const same_ = D.snail === D.hare;
    D.why = same_ ? `After ${NUM[n]} days the snail has gone ${NUM[n]} points and the hare ${NUM[2 * n] || 2 * n}. That is ${n === c ? 'just one round' : NUM[n / c] + ' rounds'} more.` : `After ${NUM[n]} days both are there: the snail after ${NUM[n]} points, the hare after ${NUM[2 * n] || 2 * n}.`; D.win = 'There the hare catches up with the snail.';
    return done(D, [x], { doors: same_ ? ['door', 'start', 'last'] : ['door', 'last', 'start'], ask: same_ ? 'They start together. Where do they meet again?' : 'They start on different points. Where do they meet?' });
  });

  /* ---------- a party ---------- */
  const party = until(600, (r, level) => {
    const n = level === 5 ? 7 : level === 6 ? 8 : 9, g = W.make(r, n, level === 5 ? r.pick([6, 7]) : level === 6 ? r.pick([8, 9]) : r.pick([10, 11]), 4); if (!g) return null; const F = all(n).map(p => W.far(g, p)), top = Math.max(...F.flat()); if (top !== 3 && top !== 5) return null; let k = 0; for (let x = 0; x < n; x++) for (let y = x + 1; y < n; y++) if (F[x][y] === top) k++; if (k !== 1 || (level > 5 && top === 3)) return null; { const x = all(n).findIndex(p => F[p].includes(top)), y = F[x].indexOf(top), least = Math.min(...all(n).map(p => deg(g, p))); if (deg(g, x) === least && deg(g, y) === least && all(n).filter(p => deg(g, p) === least).length < 4) return null; }      // the last round has only one pair
    const D = { k: 'friends', g, story: 'A party. Every round, all friends of friends become friends, too.', th: 'party', how: 'two', why: `Between them lie ${NUM[top]} lines, the longest way of all. Every round makes the ways about half as long.`, win: 'Now everybody is friends with everybody.' };
    for (let i = 0; i < 5; i++) { D.d = W.lay(r, g, { s: SEAT, cross: level === 5 ? 0 : 1 }); if (D.d) { const E = Object.assign({}, D), it = done(E, P.readings(E)[0].says, { doors: ['wide'], ask: 'Which two become friends last? Tap both.' }); if (it) return it; } } return null;
  });

  /* ---------- one call a day ---------- */
  const abc = until(900, (r, level) => {
    const n = level === 7 ? 7 : level === 8 ? 8 : 9, g = W.make(r, n, n - 1, 5); if (!g) return null; const start = r.int(n), D = { k: 'abc', g, start, now: 2, story: 'Whoever knows it phones one friend a day who doesn’t, in ABC order. The small numbers are the days.', th: 'phone', how: 'one' }, { t, by } = P.calls(D), top = Math.max(...t), x = t.indexOf(top), F = W.far(g, start); if (t.filter(v => v === top).length > 1 || deg(g, by[x]) < (level === 7 ? 4 : 3) || F[x] > Math.max(...F) - (level === 9 ? 1 : 2) || t.filter(v => v > 2).length < 4 || (x === n - 1 && r.chance(0.8)) || (level > 7 && by[x] === start && r.chance(0.6))) return null;
    D.d = W.lay(r, g, { s: SEAT, cross: 0 }); if (!D.d) return null; const w = P.letter(by[x]); D.why = `${w} can phone only one friend a day, so ${P.letter(x)} has to wait until day ${top}.`; D.win = `${P.letter(x)} is the last one, on day ${top}.`; return done(D, [x], { doors: ['far'], ask: 'Who hears it last?', law: { id: 'narrow' } });
  });

  /* ---------- two rumours. After a miss the run shows the ways to one point: they must not uncover everybody who isn't the answer ---------- */
  const rumour = until(900, (r, level) => {
    const n = level === 7 ? 8 : 9, g = W.make(r, n, level === 7 ? r.pick([8, 9]) : r.pick([9, 10, 11]), 4); if (!g) return null; const from = r.sample(all(n), 2), D = { k: 'two', g, from, now: 2, story: 'You believe the rumour that comes first. If both come on one day, you believe neither and tell nobody.', th: 'bubble', how: 'set' }, { c, t, by } = P.rumours(D), grey = c.filter(x => x === 3).length, never = c.filter(x => !x).length, a = all(n).filter(p => c[p] === 3 || !c[p]);
    if (!grey || a.length > 3 || (level === 7 ? grey > 1 || never : level === 8 ? grey + never < 2 : !never) || comb(t.filter(x => !x || x > 2).length, a.length) < 4 || t.filter(x => !x || x > 2).length < a.length + 2 || t.some((x, p) => x === 2 && c[p] === 3)) return null; if (a.some(p => { const on = new Set(), back = x => { on.add(x); (by[x] || []).forEach(back); }; back(p); return all(n).every(x => a.includes(x) || (t[x] && t[x] < 3) || on.has(x)); })) return null; const D3 = Math.max(...a.map(p => t[p])); D.why = grey > 1 ? never ? 'There both rumours come on the same day. And whoever is behind them never hears a word.' : 'There both rumours come on the same day.' : never ? `Both rumours come there on day ${D3}. And whoever is behind it never hears a word.` : `Both rumours come there on day ${D3}.`; D.win = never ? 'There both rumours end, and behind it all is quiet.' : 'There both rumours end.';
    for (let i = 0; i < 4; i++) { D.d = W.lay(r, g, { s: SEAT, cross: level === 7 ? 0 : 1 }); if (D.d) { const it = done(Object.assign({}, D), a, { doors: ['half', 'drawn', 'touch'], ask: 'Who believes no rumour in the end? Tap all of them.' }); if (it) return it; } } return null;
  });

  /* ---------- two colours in turn ---------- */
  const houses = until(1500, (r, level) => {
    const n = level === 10 ? 8 : 9, g = W.make(r, n, level === 10 ? n : level === 11 ? r.pick([n, n + 1]) : n + 1, 4); if (!g || W.rules.teams.f(g) || all(n).some(p => W.rules.triangle.f(g, p).length)) return null; const start = r.int(n), F = W.far(g, start), clash = g.e.filter(([a, b]) => F[a] === F[b]); if (clash.length !== 1 || F[clash[0][0]] < (level === 10 ? 2 : 3) || g.e.filter(([a, b]) => F[a] > 1 && F[b] > 1).length < 4 || (level > 10 && W.rules.parts.f(g, start).length < 2 && level === 11)) return null;
    const x = clash[0][0], D = { k: 'paint', g, start, now: 2, story: 'Every day, all houses next to a painted one get their paint: blue next to orange, orange next to blue.', th: 'brush', how: 'two', why: `Both are ${NUM[F[x]]} lines from the first house, so both get ${F[x] % 2 ? 'blue' : 'orange'}. And a line joins them.`, win: 'Around a ring with an odd number, two alike have to meet.' }; D.d = W.lay(r, g, { s: SEAT, cross: level === 10 ? 0 : 1 }); if (!D.d) return null;
    return done(D, sorted(clash[0].slice(0, 2)), { doors: ['last', 'knot'], ask: 'Somewhere two neighbours get the same colour. Which two?' });
  });

  /* ---------- calls in order ---------- */
  const talk = back => until(2000, (r, level) => {
    const n = level < 10 ? 7 : 8, g0 = W.make(r, n, level === 8 ? r.pick([7, 8]) : level < 11 ? r.pick([8, 9]) : r.pick([9, 10]), 4); if (!g0) return null; const g = { n, e: r.shuffle(g0.e) }, who = r.int(n), D = { k: 'gossip', g, who, back, story: 'The numbers are the order of the phone calls. In every call both tell all they know.', th: 'phone', how: 'set' }, { at } = P.gossip(D), a = all(n).filter(p => at[p] > 0), F = W.far(g, who);
    if (a.length < 2 || a.length > n - 3 || !a.some(p => F[p] > 1) || !all(n).some(p => at[p] < 0 && F[p] < 3) || W.map(g).near[who].length < 2) return null; D.win = back ? 'All the others called too early or too late.' : 'The others had their last call too early.';
    D.why = back ? 'Go back from the last call. A secret only gets through if every call on its way comes after the one before.' : 'A secret only goes on in calls that come later. Along each way the numbers have to grow.'; D.d = W.lay(r, g, { s: SEAT, cross: level > 9 ? 1 : 0 }); if (!D.d) return null;
    return done(D, a, { doors: back ? ['turned', 'all', 'near'] : ['all', 'near', 'turned'], ask: back ? 'Whose secrets does the one with the hat know in the end? Tap all.' : 'The one with the hat has a secret. Who knows it in the end? Tap all.' });
  });

  /* ---------- hats ---------- */
  const WEAR = { more: g => 'Whoever sees a hat on more than half of the friends next door wears one the next day. The others go without.', most: g => 'Everybody does what most of the neighbours did the day before.', less: g => 'Everybody does the opposite of what most neighbours did the day before.', one: g => 'A hat only goes with just one hat next door. With none or with more it stays at home.', two: g => 'Whoever sees two or more hats next door wears one the next day. The others go without.', any: g => 'Whoever sees a hat next door wears one the next day. The others go without.', none: g => 'Whoever sees no hat next door wears one the next day. The others go without.', just2: g => 'A hat only goes with just two hats next door. With fewer or more it stays at home.' };
  /** Does one that looks at its own head, too, explain both days and say something else for the third? "Once on, always on, a new one if …", "nobody puts one on, kept if …" and the like. */
  const ALONG = ['any', 'none', 'one', 'two', 'just2', 'few', 'upto2', 'three', 'every', 'notall', 'more', 'tie', 'under', 'half'];
  const own = (D, a) => { const g = D.g, day = (x, f) => x.map((o, p) => { const l = W.map(g).near[p]; return f(!!o, l.filter(q => x[q]).length, l.length) ? 1 : 0; }), H = ALONG.map(k => P.HATS[k].f), L = [(o, k, m) => 2 * (k + (o ? 1 : 0)) >= m + 1, (o, k, m) => 2 * k === m, (o, k, m) => 2 * k !== m]; for (const f of H) L.push((o, k, m) => o || f(o, k, m), (o, k, m) => o && f(o, k, m), (o, k, m) => !o && f(o, k, m), (o, k, m) => !o || f(o, k, m)); return L.some(f => D.days.slice(1).every((x, i) => same(day(D.days[i], f), x)) && !same(all(g.n).filter(p => day(D.days[D.days.length - 1], f)[p]), a)); };
  /** The rule is drawn once, so that none is rare because it seldom works out. */
  const town = (rules, story) => (r, level) => street(r.pick(rules(level)), story)(r, level), street = (rule, story) => until(6000, (r, level) => {
    const n = level < 11 ? 6 : 7, g = W.make(r, n, r.pick(level < 11 ? [7, 8] : [8, 9, 10]), 4); if (!g) return null; const one = mark(r, n, r.pick([2, 3, 4])), two = P.wear(g, one, rule), three = P.wear(g, two, rule), k = sum(three); if (same(one, two) || same(two, three) || k < 2 || k > n - 2 || !sum(two)) return null;
    const D = { k: 'hats', g, days: [one, two], rule, story: story || 'In this town everybody looks at the neighbours and decides for the next day.', th: 'hat', how: 'set', cap: 'day 3', why: WEAR[rule](g) + (['most', 'less'].includes(rule) && [one, two].some(y => all(n).some(p => { const l = W.map(g).near[p]; return 2 * l.filter(q => y[q]).length === l.length; })) ? ' With as many hats as heads without, nothing changes.' : ''), win: 'That is how fashion goes here.' }, a = all(n).filter(p => three[p]); if (!alone(D, a) || own(D, a)) return null;
    const d = W.lay(r, g, { s: [5, 3], cross: 0 }); if (!d) return null; D.d = d; D.past = [{ g, d, cap: 'day 1' }, { g, d, cap: 'day 2' }]; return done(D, a, { doors: r.shuffle(['keep', 'swap', 'any', 'most', 'two', 'less', 'none', 'one', 'plus', 'tie']).filter(x => x !== rule), ask: 'Who wears a hat on day 3? Tap all of them.' });
  });

  P.ideas.push(
    { id: 'news', lv: [1, 3], say: 'What one point knows, all its neighbours know a day later, along every line, also the long one.',
      draw: secret((r, level) => ({ size: level === 1 ? [[6, 6], [6, 7]] : level === 2 ? [[7, 7], [7, 8]] : [[8, 8], [8, 9]], now: 2, ahead: level === 3 ? 2 : 1, rule: {}, doors: level === 3 ? ['soon'] : ['near', 'short'], fair: (D, q) => q.id === 'soon' || (q.r.near || q.r.short) < 2.3, why: () => 'Whoever knows it tells everybody they have a line to, a day later. Near or far on the paper makes no difference.', win: whole })) },
    { id: 'secret', lv: [4, 5], say: 'Some never pass it on: look at who heard nothing although a friend knew it.',
      draw: secret((r, level) => ({ size: level === 4 ? [[9, 9], [9, 10], [10, 10]] : [[10, 10], [10, 11]], square: level === 4 ? [2] : [2, 3], now: 4, rule: { square: -1 }, quick: true, newest: true, deep: true, must: [{ square: 1 }], doors: ['all'], why: () => 'The round ones tell all their friends the next day. The square ones keep it to themselves.', win: () => 'The square ones can keep a secret.' })) },
    { id: 'slow', lv: [4, 6], say: 'It is slower along the waves: count two days for each of them.',
      draw: secret((r, level) => ({ size: level === 4 ? [[8, 8], [8, 9]] : level === 5 ? [[8, 9], [8, 10]] : [[9, 10], [9, 11]], cross: level > 5 ? 1 : 0, wavy: level === 4 ? [2, 3] : [3, 4], now: level === 4 ? 3 : 4, rule: { wavy: 2 }, quick: true, newest: true, over: true, shows: [{ wavy: 3 }, { wavy: 0 }], doors: ['all'], why: () => 'Along a straight line it takes one day, along a wavy one two.', win: (t, g, start) => { const by = w => { const x = all(g.n).map(i => i === start ? 0 : 99); for (let i = 0; i < g.n; i++) g.e.forEach(([a, b, z]) => { const d = z === 3 ? w : 1; x[a] = Math.min(x[a], x[b] + d); x[b] = Math.min(x[b], x[a] + d); }); return x; }, one = by(1), two = by(2), none = by(99); return all(g.n).some(p => none[p] === two[p] && one[p] < two[p]) ? 'The long way round was the quicker one.' : 'A wave costs a day.'; } })) },
    { id: 'both', lv: [6, 8], say: 'Two things at once: the waves are slow, and the square ones keep it.',
      draw: secret((r, level) => ({ size: level === 6 ? [[8, 9], [9, 10]] : level === 7 ? [[9, 10], [9, 11]] : [[10, 11], [10, 12]], cross: 1, wavy: level === 8 ? [3, 4] : [2, 3], square: level === 8 ? [2, 3] : [2], now: 4, rule: { wavy: 2, square: -1 }, quick: true, newest: true, over: true, shows: [{ wavy: 2 }, { square: -1 }, { wavy: 3, square: -1 }, { wavy: 0, square: -1 }], needs: [{ wavy: 2 }], must: [{ wavy: 2, square: 1 }], doors: ['all', 's-1', 'w2s0'], why: () => 'A wavy line takes two days, a straight one one. And the square ones keep it to themselves.', win: () => 'Slow waves, and square ones that say nothing.' })) },
    { id: 'phone', lv: [1, 3], say: 'Everybody has so many calls, and the oldest go first: not the newest one calls.', draw: phone },
    { id: 'plant', lv: [2, 4], say: 'Not where a point is drawn counts, but how many lines meet there: look at who got a new one.', draw: plant },
    { id: 'cat', lv: [4, 6], say: 'A new room first. If there is none, back the way it came, until a door is left that it hasn’t seen.', draw: cat },
    { id: 'train', lv: [8, 10], say: 'Every fork sends the train the other way than last time, and remembers that for itself.', draw: train },
    { id: 'party', lv: [5, 7], say: 'What counts is the way along the lines: the two with the longest one come last, however near they are drawn.', draw: party },
    { id: 'lamp', lv: [6, 9], law: { id: 'round', holds: [1, 0, 0, 0], breaks: { 1: 'It starts again where the ring begins.', 2: 'It never comes back to where it began.', 3: 'A round has four, five or six points here.' } }, say: 'Full rounds change nothing. But the way to the ring is not part of the round.', draw: lamp },
    { id: 'hare', lv: [7, 9], say: 'Both go round the ring, and the fast one comes from behind: they meet where one is a whole round ahead.', draw: hare },
    { id: 'abc', lv: [7, 9], law: { id: 'narrow', holds: [1, 0, 0, 0], breaks: { 1: 'Nothing runs out here.', 2: 'A faster phone for the last one would change nothing.', 3: 'Nobody goes through here. People phone each other.' } }, say: 'Whoever has the most friends to tell is the slowest: the last one there waits longest, though it is near.', draw: abc },
    { id: 'rumour', lv: [7, 9], say: 'Where two things meet at the same moment both stop, and behind that nothing comes any more.', draw: rumour },
    { id: 'gossip', lv: [8, 10], say: 'It matters who called whom when: a secret can only go on in a call that comes later.', draw: talk(false) },
    { id: 'ears', lv: [10, 12], say: 'Think back from the end: what somebody knows came in by the last calls, and before that by earlier ones.', draw: talk(true) },
    { id: 'houses', lv: [10, 12], say: 'Colours that take turns can’t work out around an odd ring: two that are as far from the start meet.', draw: houses },
    { id: 'fashion', lv: [9, 11], say: 'No number decides, but a comparison: are there more friends with a hat than without?', draw: town(() => ['more'], 'In this town everybody compares the friends next door with a hat and those without, and decides for the next day.') },
    { id: 'snobs', lv: [10, 12], say: 'They don’t copy: a hat may need just one hat next door, or none, or that most go without.', draw: town(level => level === 10 ? ['none', 'less'] : level === 11 ? ['less', 'one'] : ['one', 'just2']) }
  );

  /* ---------- the first puzzle: how the screen works ---------- */
  P.controls = () => ({
    ask: 'Who hears it on day 3? Tap both of them.', answer: [3, 4],
    data: { k: 'spread', g: { n: 6, e: [[0, 1], [0, 2], [1, 3], [2, 4], [4, 5]] }, d: { s: [5, 4, 2], at: [6, 2, 15, 4, 18, 9] }, t: [1, 2, 2, 0, 0, 0], now: 2, ask: 3, rule: {}, story: STORY, th: 'bubble', how: 'set', why: 'Whoever knows it tells everybody they have a line to, a day later.', win: 'On day 4 everybody knows it.' },
    guide: [{ say: 'The numbers are days. A secret goes along the lines. On day 3 it comes here: tap.', at: 'p3' }, { say: 'And here. The line may be long: only who is joined counts.', at: 'p4' }, { say: 'That is everybody for day 3. Check plays it from the start.', at: 'main' }]
  });

  /* ================================================================== Show me, and what decided it ================================================================== */
  const many = (n, one, more) => `${NUM[n]} ${n === 1 ? one : more || one + 's'}`, stopOf = it => { if (!it.trap) return null; const q = P.reason({ data: it.data, answer: it.answer }, it.trap.answer).q; return q && q.stop ? q : null; }, deg_ = (D, p) => W.map(D.g).near[p].length, eccentric = D => all(D.g.n).map(p => [p, Math.max(...W.far(D.g, p))]).sort((x, y) => x[1] - y[1])[0];
  /** One thing on the drawing, and what is to be seen there: never a point of the answer by itself. */
  const LOOK = {
    spread(D, q) { const s = q && q.stop, t = p => D.t[p]; if (!s) { const p = D.t.indexOf(2); return ['p' + p, 'This one heard it on day 2. Who is joined to it?']; } if (s.soon) { const p = D.t.indexOf(D.now); return ['p' + p, `Here it came on day ${D.now}. The question is about day ${D.ask}.`]; } return s.early ? ['p' + s.by, `This one knows it since day ${t(s.by)}. When did each of its friends hear it?`] : ['p' + s.p, `This one heard it on day ${s.d}. Which line brought it there?`]; },
    calls(D, q) { const s = q.stop; return ['p' + s.was, D.rule === 'round' ? `Number ${s.was + 1} called number ${s.p + 1}. Who made the calls before and after that?` : `Number ${s.was + 1} called number ${s.p + 1}. How many calls did it make in all?`]; },
    grow(D, q) { const s = q.stop; return ['h0_' + s.p, `${s.grew ? 'Here it grew.' : 'Here nothing grew.'} ${D.rule === 'next' ? 'What hung on this point before?' : 'How many lines did this point have before?'}`]; },
    walk(D, q) { const h = D.way, M = W.map(D.g); if (D.who === 'cat') { const i = h.findIndex((p, j) => j && j + 1 < h.length && h.slice(0, j).includes(h[j + 1])); return ['p' + h[i], `Here it turned back. Which rooms next door had it seen by then?`]; } const f = all(D.g.n).filter(p => M.out[p].length > 1).map(p => [p, h.slice(0, -1).filter(x => x === p).length]).sort((x, y) => y[1] - x[1])[0]; return ['p' + f[0], `From here it went on ${many(f[1], 'time')}. Which way each time?`]; },
    far: D => ['p' + D.start, 'The light starts here. How many seconds until it is on the ring?'],
    race(D) { return ['p' + D.snail, 'The snail starts here. How far ahead is the hare after each day?']; },
    friends(D) { const [p, far] = eccentric(D); return ['p' + p, `From here nobody is more than ${many(far, 'line')} away. Who is farther from somebody?`]; },
    abc: D => ['p' + D.start, 'It starts here. Write down day 3: who phones whom?'],
    two(D) { return ['p' + D.from[0], 'Count the lines from here. Then do the same from where the other one starts.']; },
    paint(D) { return ['p' + D.start, 'Count the lines from here. Who is as far away as somebody next door?']; },
    hats(D, q) { const s = q.stop; return [`h${s.d}_${s.p}`, `This one ${s.had ? 'wears a hat' : 'has no hat'} on day ${s.d + 1}. How many neighbours wore one the day before?`]; },
    gossip(D) { const c = D.g.e.map((e, i) => e[0] === D.who || e[1] === D.who ? i + 1 : 0).filter(Boolean); return ['p' + D.who, D.back ? `Its last call is number ${c[c.length - 1]}. What comes after that doesn’t count.` : `Its first call is number ${c[0]}. What comes before that doesn’t count.`]; }
  };
  const DECIDED = {
    far: D => ['p' + P.path(D.g, D.start).ring[0], 'Here the ring begins. The way to it is not part of the round.'],
    abc: D => { const { t, by } = P.calls(D), p = by[t.indexOf(Math.max(...t))], n = by.filter(y => y === p).length; return ['p' + p, `This one has ${many(n, 'friend')} to phone, one a day.`]; }
  };
  TR.helps['sequence.networks'] = {
    ask: 'fits', kind: 'Say in words who does what each day. Then play it from day 1.',
    where(it) { const D = it.data, [at, say] = LOOK[D.k](D, stopOf(it)); return { at, say }; },
    decided(it) { const D = it.data, q = stopOf(it); if (DECIDED[D.k]) { const [at, say] = DECIDED[D.k](D); return { at, say }; } if (!q || !q.say || q.stop.soon) return null; return { at: K[D.k].stopAt ? K[D.k].stopAt(D, q) : 'p' + q.stop.p, say: `“${cap(q.say)}” breaks here.` }; }
  };
})();
