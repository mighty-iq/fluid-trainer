/* The ideas of Impossible?. Each one is a system of moves and something that these moves can't touch (or only seem not to touch). Where nothing stands in the way,
   the puzzle itself says that the first sentence of the law does not hold (law.holds of the item).
   `deal` lays out four starts: some look nearly finished and can't be done, some look hopeless and can. In about one puzzle of three no start is a false friend,
   but a hopeless one can be done (law.turned). Every reason on offer is tested on every state that can be reached; a number that changes only in steps past the goal's is a proof, too, and isn't offered beside the right one.
   What is not on the screen at the start (which one is asked about, which reasons are offered) is worked out from the four starts, so the same starts always make the same puzzle. */
(function () {
  'use strict';
  const TR = globalThis.TR, P = TR.places.impossible, S = P.systems, range = P.range, clone = TR.clone;
  const holds = (h, b) => ({ id: 'never', holds: h, breaks: b });
  const WHOLE = 'Nothing is split here.';

  /** Four reasons for one start: exactly one of them proves that it can't. Things that sound alike (same g) never stand side by side. */
  function offer(q, sys, d, s, can, o) {
    const T = id => P.thing(sys, id), still = id => P.stays(sys, d, id, s) || !can && P.steps(sys, d, id, s), right = q.shuffle(o.right.filter(id => can || (P.stays(sys, d, id, s) && !P.fits(sys, d, id, s))))[0]; if (!right) return null;
    const used = [right].concat(o.same || []).map(id => T(id).g), len = id => T(id).text(d).length, wrong = [], pool = q.shuffle(o.wrong).filter(id => can || !still(id));
    if (!can && o.same && (!P.stays(sys, d, o.same, s) || !P.fits(sys, d, o.same, s))) return null;
    const want = o.same ? 2 : 3, longer = pool.find(id => len(id) >= len(right) && !used.includes(T(id).g)); if (longer) { wrong.push(longer); used.push(T(longer).g); }      // the right one should not be known by its length
    for (const id of pool) if (wrong.length < want && !used.includes(T(id).g)) { wrong.push(id); used.push(T(id).g); }
    return wrong.length < want ? null : { o: q.shuffle(wrong.concat(right, o.same || [])), right: can ? null : right };
  }

  /* pool: starts to choose from. o: { hi, lo: from where on a start looks nearly done or hopeless, max: longest way, right, wrong: ids of things, same: a thing that never changes and is no reason, cheap(s) → what the habit says, why, good, ask, show, note, who } */
  function deal(r, level, sys, d, pool, o) {
    const g = S[sys], n = 4, seen = new Set(), box = { A: [], B: [], C: [], D: [] };
    for (const s of pool) {
      const k = JSON.stringify((g.like || g.key)(d, s)); if (seen.has(k) || g.done(d, s)) continue; seen.add(k);
      const v = g.near(d, s), looks = o.cheap ? o.cheap(s) : v >= o.hi ? 1 : v <= o.lo ? 0 : -1; if (looks < 0) continue;
      const far = P.far(sys, d, s); if (far > (o.max || 5) || (far >= 0 && far < (o.min || 2))) continue;
      if (far < 0 && o.right && !o.right.some(id => !P.fits(sys, d, id, s))) continue;                 // something must prove it
      if (far < 0 && o.same && !P.fits(sys, d, o.same, s)) continue;
      box[far < 0 ? looks ? 'A' : 'D' : looks ? 'C' : 'B'].push(s);
      if (box.A.length + box.D.length >= 8 && box.B.length + box.C.length >= 8) break;
    }
    const allCan = o.allCan, turned = !allCan && (o.turned || r.chance(0.3)), want = o.shut ? r.pick([['B', 'B', 'C', 'D'], ['B', 'C', 'C', 'D'], ['B', 'B', 'D', 'C']]) : allCan ? r.pick([['B', 'B', 'C', 'C'], ['B', 'B', 'B', 'C'], ['B', 'C', 'C', 'C']]) : turned ? ['B', r.pick(['C', 'B']), 'D', r.pick(['C', 'D', 'B'])] : ['A', 'B', r.pick(['A', 'C', 'D', 'B']), r.pick(['C', 'C', 'D', 'A'])];
    const list = []; for (const w of want) { const s = box[w].pop(); if (!s) return null; list.push([w, s]); }
    const mix = r.shuffle(list), starts = mix.map(x => x[1]), can = mix.map(x => 'BC'.includes(x[0]) ? 1 : 0), habit = mix.map(x => 'AC'.includes(x[0]) ? 1 : 0), q = TR.rng(JSON.stringify([sys, d, starts]));
    let reasons = null; if (can.includes(0) && !o.shut) { reasons = starts.map((s, i) => offer(q, sys, d, s, can[i], o)); if (reasons.some(x => !x)) return null; }
    let ways = null; const fine = [];                          // fine: a start whose first moves leave a real choice
    if (!g.noWay) {
      ways = starts.map((s, i) => {
        const m = g.moves(d, s), all = q.shuffle(m.map(x => x[0])); if (!can[i]) return all.length ? { o: all.slice(0, 4), right: null } : null;
        const now = P.far(sys, d, s), good = m.filter(x => P.far(sys, d, x[1]) === now - 1).map(x => x[0]), bad = all.filter(x => !good.includes(x)).slice(0, 3), a = q.pick(good); if (bad.length > 1) fine.push(i);
        return { o: q.shuffle(bad.concat(a)), right: a };
      });
      if (ways.some(x => !x) || !fine.length) ways = null;
    }
    if (!reasons && !ways) return null;
    const kind = !reasons ? 'way' : ways && q.chance(0.42) ? 'way' : 'why', rank = i => (kind === 'way' && !fine.includes(i) ? 9 : 0) + (kind === 'why' ? 'ABCD' : 'BCAD').indexOf(mix[i][0]), order = q.shuffle(range(n)).sort((a, b) => rank(a) - rank(b));
    const no = order.find(i => !can[i]), key = reasons && no !== undefined ? reasons[no].right : null, why = typeof o.why === 'function' ? o.why(key) : o.why;
    const data = { sys, d, starts, can, show: o.show, note: o.note || null, order, kind, reasons, ways, why, good: typeof o.good === 'function' ? o.good(kind === 'why' ? key : null) : o.good }; if (o.who) data.who = o.who;
    return finish({ ask: o.ask, data, d: TR.clamp(0.35 + 0.1 * can.filter(x => !x).length + (kind === 'why' ? 0.1 : 0), 0, 1) }, can, habit, turned || !!allCan, allCan ? o.free : null);
  }
  /* The right answer, and what the habit says: its marks, and the first thing on offer after them. */
  function finish(part, can, habit, turned, free) {
    const item = { data: part.data }, marks = habit.some(Boolean) ? habit : habit.map((x, i) => i === 0 ? 1 : 0), q = P.step(item, can), h = P.step(item, marks); if (!q || q.right === null || TR.same(marks, can)) return null;
    const trap = { m: marks, s: h ? h.o[0].id : null };
    return Object.assign(part, { answer: { m: can, s: q.right }, trap: { move: 'fits', answer: trap }, law: Object.assign({ without: clone(trap), turned }, free ? { holds: free.holds, breaks: free.breaks } : {}) });
  }

  /* The kind of puzzle is chosen first and kept while a few layouts are tried, so that the shares stay as wished. */
  const keep = (kind, f) => { for (let i = 0; i < 14; i++) { const p = f(kind); if (p) return p; } return null; };

  const LET = 'ABCDEF', letters = n => LET.slice(0, n).split('');
  const people = (r, d, n) => range(n).map(() => { const s = d.goal.slice(); if (r.chance(0.6)) for (let k = r.range(1, 2); k > 0; k--) { const [i, j] = r.sample(range(d.n), 2);[s[i], s[j]] = [s[j], s[i]]; } else return r.shuffle(s); return s; });
  const bits = (r, n, m) => range(m).map(() => { const p = r.pick([0.2, 0.5, 0.8]); return range(n).map(() => r.chance(p) ? 1 : 0); });
  const cupsOf = (r, d, n) => bits(r, d.n, n), ones = n => range(n).map(() => 1);
  const bowls = l => { let k = 0; return l.map(n => range(n).map(() => k++)); };
  const split = (r, n, t, most) => { const l = Array(n).fill(0); for (let i = 0; i < t; i++) { const f = range(n).filter(q => l[q] < most), q = r.chance(0.5) ? f.sort((a, b) => l[b] - l[a])[0] : r.pick(f); l[q]++; } return r.shuffle(l); };
  const mixOf = c => c.flatMap((n, t) => Array(n).fill(t));
  /** A floor of n fields that hangs together, on w × h. */
  const floor = (r, w, h, n) => { let c = [r.int(w * h)]; while (c.length < n) { const e = [...new Set(c.flatMap(x => [x - w, x + w, ...(x % w ? [x - 1] : []), ...(x % w < w - 1 ? [x + 1] : [])]))].filter(x => x >= 0 && x < w * h && !c.includes(x)); c.push(r.pick(e)); } return c.sort((a, b) => a - b); };
  const SEAT = [1, 1, 1, 0], NOSPLIT = { 3: 'Nobody is split up here.' };
  const ORDER = 'Goal: the people sit in the order on top.', STAND = 'Goal: every cup stands up.', LIT = 'Goal: every lamp is lit.', SAME = 'Goal: every bowl holds the same number, no matter which.';
  const CUPS = { right: ['odd', 'pairs', 'up'], wrong: ['first', 'ends', 'twins', 'twinodd', 'more', 'left'] };
  const SEATS = d => ({ right: range(d.gap).map(c => 'set:' + c).concat(d.goal.map(x => 'on:' + x)), wrong: ['mid', 'right', 'ends', 'apart:AB', 'apart:CD'].concat(d.goal.map(x => 'next:' + x).slice(0, 4)) });
  const BOARD = ['edge', 'corner', 'rim', 'down', 'left', 'dist', 'side', 'above'];
  /* What the four lamps are that a panel is about. */
  const FOUR = { '0202': 'the four corners', '0303': 'the four corners' };
  const lamps = all => key => { const four = FOUR[(key || '').slice(3)] || 'these four lamps'; return all ? `Every panel keeps an even number of lit lamps. But of ${four}, a row or column switches two or none: odd stays odd.` : `A row or a column switches two of ${four}, or none. So an odd number of lit ones there stays odd.`; };

  P.ideas = [
    { id: 'leap', lv: [1, 3], say: 'Who sits on an odd seat stays on odd seats.', law: holds(SEAT, NOSPLIT), draw(r, level) {
      const d = { n: 5, gap: 2, goal: level < 3 ? letters(5) : r.shuffle(letters(5)) };
      return deal(r, level, 'seats', d, people(r, d, 60), Object.assign(SEATS(d), { hi: 0.6, lo: 0.2, max: 4, ask: ORDER, show: d.goal, why: 'A swap jumps over one seat, so whoever sits on 1, 3 or 5 stays on 1, 3 or 5.', good: 'Right. Seats 1, 3 and 5 kept their three.' }));
    } },
    { id: 'cups', lv: [1, 3], say: 'Two at a time: odd stays odd.', law: holds([1, 1, 0, 0], { 2: 'The cups stay where they are.', 3: 'No cup is split.' }), draw(r, level) {
      const n = level === 1 ? 5 : 6, d = level < 3 ? { n, k: 2 } : { n, k: 2, near: 1 };
      return deal(r, level, 'cups', d, cupsOf(r, d, 60), Object.assign({}, CUPS, { hi: 0.6, lo: 0.4, max: level < 3 ? 3 : 6, ask: STAND, show: ones(n), why: 'Every move turns two cups. An odd number upside down stays odd, so it never gets down to none.', good: 'Right. Two at a time, odd stays odd.' }));
    } },
    { id: 'crab', lv: [3, 4], say: 'A diagonal step never leaves its colour, even if no colours are drawn.', law: holds([1, 1, 0, 0], { 2: 'The crabs walk alone. Nobody swaps.', 3: WHOLE }), draw(r, level) {
      const hop = level === 4 && r.chance(0.6), d = { w: 5, h: 5, leap: hop ? [2, 0] : [1, 1], goal: r.pick([6, 7, 8, 11, 12, 13, 16, 17, 18, 2, 10, 14, 22]) };
      return deal(r, level, 'board', d, r.shuffle(range(25)), { hi: 0.75, lo: 0.5, max: 5, right: hop ? ['rows', 'cols'] : ['tint', 'par'], wrong: BOARD, ask: 'Goal: a crab on the star.', show: d.goal, who: 'crab', why: hop ? 'A jump of two keeps odd rows odd and even rows even, and columns too. The star must fit in both.' : 'On a chessboard every diagonal step stays on one colour. Only crabs on the colour of the star get there.', good: hop ? 'Right. Odd stays odd, even stays even.' : 'Right. They never leave their colour.' });
    } },
    { id: 'drops', lv: [3, 5], say: 'Dark drops only go away in twos.', law: holds([1, 0, 0, 0], { 1: 'Two drops become one.', 2: 'Nothing swaps places here.', 3: 'Drops melt together. Nothing is split.' }), draw(r, level) {
      const pool = range(40).map(() => { const n = r.range(level === 3 ? 3 : 4, level === 3 ? 5 : 7), p = r.pick([0.25, 0.5, 0.8]); return range(n).map(i => [i, r.chance(p) ? 1 : 0]); }).filter(s => s.some(x => x[1]));
      return deal(r, level, 'drops', {}, pool, { hi: 0.55, lo: 0.4, max: 6, right: ['odd', 'pairs', 'lone'], wrong: ['all', 'light', 'more', 'n'], ask: 'Goal: one light drop is left, nothing else.', show: [[0, 0]], why: 'Dark drops go away only in twos. An odd number of them stays odd, and one dark drop is left.', good: 'Right. Dark drops only go in twos.' });
    } },
    { id: 'far', lv: [4, 6], say: 'Exactly two between: the six seats fall into three pairs.', law: holds(SEAT, NOSPLIT), draw(r, level) {
      const d = { n: 6, gap: 3, goal: level < 6 ? letters(6) : r.shuffle(letters(6)) }, pool = people(r, d, 70).concat(range(30).map(() => { const s = d.goal.slice(); for (let i = 0; i < 3; i++) if (r.chance(0.6)) [s[i], s[i + 3]] = [s[i + 3], s[i]]; return s; }));
      return deal(r, level, 'seats', d, pool, Object.assign(SEATS(d), { hi: 0.5, lo: 0.34, max: 3, ask: ORDER, show: d.goal, why: 'A swap goes from seat 1 to 4, from 2 to 5 or from 3 to 6. So these pairs of seats keep their people.', good: 'Right. Each pair of seats kept its people.' }));
    } },
    { id: 'share', lv: [5, 6], say: 'Beads go round, and what counts is how many there are, or whether a bowl is odd.', law: holds([1, 1, 0, 0], { 2: 'Nothing swaps places. The beads only move.', 3: WHOLE }), draw(r, level) {
      const n = level === 5 ? r.pick([3, 3, 4]) : 3, d = { n, k: level === 5 ? 1 : 2 }, pool = range(60).map(() => bowls(split(r, n, level === 5 ? r.range(2 * n, 4 * n) : 3 * r.range(2, 4), 9)));
      return deal(r, level, 'bowls', d, pool, { hi: 0.75, lo: 0.6, max: 6, right: level === 5 ? ['all', 'share'] : ['which', 'mixed'], wrong: level === 5 ? ['which', 'full', 'fullodd', 'lead', 'same', 'gap', 'empty'] : ['full', 'fullodd', 'fullodd', 'lead', 'same', 'gap', 'empty'], ask: SAME, show: bowls(Array(n).fill(3)), note: 'all the same', why: level === 5 ? `Moving beads never changes how many there are, and only a number that ${P.num(n)} bowls can share evenly works.` : 'Two at a time keeps odd bowls odd and even bowls even. In the goal all are odd or all are even.', good: level === 5 ? 'Right. Only the number in all counts.' : 'Right. Odd bowls stay odd.' });
    } },
    { id: 'dials', lv: [5, 7], say: 'One to the right, one to the left: the turns added up stay the same.', law: holds([1, 1, 0, 0], { 2: 'The hands stay where they are.', 3: WHOLE }), draw(r, level) {
      const n = level === 5 ? 3 : 4, d = { n }, pool = range(60).map(() => { const p = r.pick([0.7, 0.2, 0]); return range(n).map(() => r.chance(p) ? 0 : r.range(1, 3)); });
      return deal(r, level, 'dials', d, pool, { hi: n === 3 ? 0.6 : 0.5, lo: n === 3 ? 0.34 : 0.25, max: 5, right: ['sum', 'flat', 'flat'], wrong: ['up', 'down', 'ends', 'kinds', 'first'], ask: 'Goal: every hand points up.', show: Array(n).fill(0), why: 'Count quarter turns from up: right 1, down 2, left 3. One hand gains one, the other loses one, and four are a full round.', good: key => key === 'flat' ? 'Right. Two hands turn, so odd stays odd.' : 'Right. The total of quarter turns never changes.' });
    } },
    { id: 'tiles', lv: [6, 8], say: 'Every plank covers one light and one dark field.', law: holds([1, 0, 0, 0], { 1: 'With every move there is one plank more.', 2: 'Nothing swaps places here.', 3: WHOLE }), draw(r, level) {
      const w = 4, h = level === 6 ? 3 : 4, n = level === 6 ? 8 : 10, d = { w, h }, rag = c => c.filter(x => [x % w < w - 1 && x + 1, x % w > 0 && x - 1, x + w, x - w].filter(t => t !== false && c.includes(t)).length === 1).length, pool = range(26).map(i => ({ c: floor(r, w, h, i % 6 === 5 ? n - 1 : n), p: [] }));
      return deal(r, level, 'tiles', d, pool, { cheap: s => rag(s.c) <= 1 ? 1 : 0, max: 5, right: ['lead', 'equal', 'odd'], wrong: ['count', 'rows', 'cols', 'lone'], ask: 'Goal: planks cover every field.', show: null, note: 'all covered', why: key => key === 'odd' ? 'Every plank covers two fields. So an odd number of fields never gets covered, whatever goes where.' : 'Coloured like a chessboard, every plank covers one light and one dark field. So there must be as many light as dark ones.', good: key => key === 'odd' ? 'Right. Two fields every time, so odd stays odd.' : 'Right. One light, one dark, every time.' });
    } },
    { id: 'panel', lv: [7, 8], say: 'Only four lamps count: the corners, or four that make a square.', law: holds([1, 1, 0, 0], { 2: 'The lamps stay where they are.', 3: WHOLE }), draw(r, level) {
      const d = { n: 3 }, make = () => { let s = ones(9); for (let k = r.range(2, 4); k > 0; k--) s = r.pick(S.panel.moves(d, s))[1]; return s; }, pool = range(24).map(make).concat(bits(r, 9, 40));
      return deal(r, level, 'panel', d, r.shuffle(pool), { hi: 0.66, lo: level === 7 ? 0.45 : 0.56, max: 4, right: S.panel.squares(d).map(x => 'sq:' + x), wrong: ['count', 'odd', 'one', 'top', 'full', 'slant'], ask: LIT, show: ones(9), why: lamps(false), good: 'Right. Any such four switch in twos or not at all.' });
    } },
    { id: 'garden', lv: [7, 8], say: 'Every watering reaches one plant of each pair across.', law: holds([1, 0, 0, 0], { 1: 'New leaves grow with every watering.', 2: 'The plants stay where they are.', 3: WHOLE }), draw(r, level) {
      const d = { top: 6 }, pool = range(50).map(() => { const b = r.range(1, 4); return range(4).map(() => TR.clamp(b + r.range(-3, 3) * (r.chance(0.5) ? 1 : 0), 0, 5)); });
      return deal(r, level, 'garden', d, pool, { hi: 0.82, lo: 0.6, max: 7, right: ['cross', 'even', 'odd'], wrong: ['tall', 'same', 'left', 'who', 'gap'], ask: 'Goal: four plants of the same height, no matter how tall.', show: [3, 3, 3, 3], note: 'all equal', why: key => key === 'odd' ? 'Every watering adds two leaves, so an odd number of leaves stays odd. Four equal plants have an even number.' : 'Every watering reaches one of A and C and one of B and D. So the lead of one pair over the other never changes.', good: key => key === 'odd' ? 'Right. Two leaves more each time, so odd stays odd.' : 'Right. The lead of one pair stayed the same.' });
    } },
    { id: 'table', lv: [9, 10], say: 'Round a table of five, odd and even seats are not apart.', law: holds(SEAT, NOSPLIT), draw: (r, level) => keep(r.chance(0.22) ? 5 : 6, n => {
      const d = { n, gap: 2, ring: 1, goal: letters(n) }, five = n === 5, half = s => S.table.things.set.f(d, s).join('') === S.table.things.set.f(d, d.goal).join('') ? 1 : 0;
      return deal(r, level, 'table', d, people(r, d, 50), { cheap: five ? half : undefined, hi: 0.5, lo: 0.34, max: 5, allCan: five, free: holds([0, 1, 1, 0], { 0: 'At a table for five, everybody can get everywhere.', 3: 'Nobody is split up here.' }), right: five ? null : ['set'].concat(letters(n).map(x => 'two:' + x)), wrong: ['top', 'right', 'across:A', 'across:B', 'across:C'].concat(letters(4).map(x => 'next:' + x)), ask: 'Goal: everybody on the same seat as at the small table.', show: d.goal, why: five ? 'With five at the table, going round twice by twos visits every seat. So nobody is tied to every second one.' : 'With six at the table, a swap always leads to every second seat. So those three seats keep their people.', good: five ? 'Right. Round a table of five, all can.' : 'Right. Every second seat kept its people.' });
    }) },
    { id: 'frog', lv: [9, 10], say: 'The frog beside the star has a way after all.', law: holds([1, 1, 0, 0], { 2: 'The frogs jump alone. Nobody swaps.', 3: WHOLE }), draw: (r, level) => keep(r.pick([0, 0, 0, 1, 2, 2, 2]), kind => {
      const near = kind > 0, d = { w: 5, h: near ? r.pick([4, 5]) : 5, leap: near ? [1, 2] : [1, 3], goal: 0 }, all = range(d.w * d.h), tint = c => (c % d.w + Math.floor(c / d.w)) % 2, away = s => Math.abs(s % d.w - d.goal % d.w) + Math.abs(Math.floor(s / d.w) - Math.floor(d.goal / d.w));
      const shut = kind === 2 ? r.pick([0, d.w - 1, d.w * (d.h - 1), d.w * d.h - 1]) : -1; if (shut >= 0) d.hole = S.board.moves(d, shut).map(x => x[1]).sort((a, b) => a - b);      // one frog in a corner, holes wherever it could jump
      d.goal = r.pick(all.filter(c => c !== shut && !(d.hole || []).includes(c)));
      return deal(r, level, 'board', d, r.shuffle(all.filter(c => !(d.hole || []).includes(c))), { cheap: near ? s => { if (s === shut) return 0; const x = away(s), n = P.far('board', d, s); return x === 1 || (x === 2 && n > 2) ? 0 : tint(s) !== tint(d.goal) || n === 2 ? 1 : -1; } : undefined, hi: 0.75, lo: 0.5, max: 6, allCan: near, free: holds([0, 1, 0, 0], { 0: 'With this jump a frog can get everywhere.', 2: 'The frogs jump alone. Nobody swaps.', 3: WHOLE }), shut: shut >= 0, right: near ? null : ['tint', 'par'], wrong: BOARD, ask: 'Goal: a frog on the star.', show: d.goal, who: 'frog', why: shut >= 0 ? 'This jump changes the colour of the field, as on a chessboard, so frogs get everywhere. Only the one in the corner is shut in by holes.' : near ? 'This jump changes the colour of the field every time, as on a chessboard. So the frogs can get to every field.' : 'Three straight and one to the side always ends on the same colour of a chessboard. The star needs the right one.', good: shut >= 0 ? 'Right. Only the one in the corner is shut in.' : near ? 'Right. Even the one beside the star can.' : 'Right. They never leave their colour.' });
    }) },
    { id: 'trio', lv: [9, 10], say: 'Three at a time makes even out of odd.', law: holds([1, 1, 0, 0], { 2: 'The cups stay where they are.', 3: 'No cup is split.' }), draw: (r, level) => keep(r.chance(0.25), three => {
      const n = three ? r.range(5, 6) : 6, d = { n, k: three ? 3 : 4 };
      return deal(r, level, 'cups', d, cupsOf(r, d, 60), { cheap: three ? s => (n - TR.sum(s)) % 2 ? 0 : 1 : undefined, hi: 0.6, lo: 0.4, max: 4, allCan: three, free: holds([0, 1, 0, 0], { 0: 'Three at a time can turn odd into even.', 2: 'The cups stay where they are.', 3: 'No cup is split.' }), right: three ? null : CUPS.right, wrong: CUPS.wrong, ask: STAND, show: ones(n), why: three ? 'Three at a time makes even out of odd and odd out of even. So nothing stands in the way of any row.' : 'Four at a time: an odd number upside down stays odd, so it never gets down to none.', good: three ? 'Right. Three at a time can do them all.' : 'Right. Four at a time, odd stays odd.' });
    }) },
    { id: 'pairs', lv: [11, 12], say: 'The beads could be shared evenly, but two at a time can’t do it.', law: holds([1, 1, 0, 0], { 2: 'Nothing swaps places. The beads only move.', 3: WHOLE }), draw(r, level) {
      const n = level === 11 ? 3 : r.pick([3, 4]), d = { n, k: 2 }, pool = range(80).map(() => bowls(split(r, n, n * r.range(2, 4), 9)));
      return deal(r, level, 'bowls', d, pool, { hi: 0.72, lo: 0.6, max: 6, right: ['which', 'mixed'], same: r.pick(['all', 'share']), wrong: ['full', 'fullodd', 'fullodd', 'lead', 'same', 'gap', 'empty'], ask: SAME, show: bowls(Array(n).fill(3)), note: 'all the same', why: 'The beads could be shared evenly every time. But two at a time keeps odd bowls odd and even bowls even.', good: 'Right. Odd bowls stay odd.' });
    } },
    { id: 'meet', lv: [11, 12], say: 'The lead of one shape over another changes only by three.', law: holds([1, 1, 0, 0], { 2: 'Nothing swaps places here.', 3: WHOLE }), draw(r, level) {
      const n = level === 11 ? 6 : 9, d = { n }, pool = range(60).map(() => r.shuffle(mixOf(split(r, 3, n, n)))).filter(s => new Set(s).size > 1);
      return deal(r, level, 'meet', d, pool, { hi: 0.6, lo: 0.5, max: 7, right: ['div:01', 'div:02', 'div:12'], same: 'all', wrong: ['most', 'kinds', 'odd:0', 'odd:1', 'odd:2', 'first'], ask: 'Goal: only one shape is left, no matter which.', show: Array(n).fill(0), note: 'all alike', why: 'Each meeting changes circles minus squares by three or not at all. At the goal that number can be divided by three. Here it can’t.', good: 'Right. A lead changes only by three.' });
    } },
    { id: 'grid', lv: [11, 12], say: 'The number of all lamps stays even, and yet it is four of them that count.', law: holds([1, 1, 0, 0], { 2: 'The lamps stay where they are.', 3: WHOLE }), draw(r, level) {
      const d = { n: 4 }, make = () => { let s = ones(16); for (let k = r.range(2, 5); k > 0; k--) s = r.pick(S.panel.moves(d, s))[1]; return s; }, spoil = s => { const x = s.slice(), [i, j] = r.sample(range(16), 2); x[i] = 1 - x[i]; x[j] = 1 - x[j]; return x; }, pool = range(30).map(make);
      return deal(r, level, 'panel', d, r.shuffle(pool.concat(pool.map(spoil), range(10).map(() => spoil(ones(16))))), { hi: 0.7, lo: 0.6, max: 5, right: S.panel.squares(d).map(x => 'sq:' + x), same: 'odd', wrong: ['one', 'top', 'full', 'slant'], ask: LIT, show: ones(16), why: lamps(true), good: 'Right. Any such four switch in twos or not at all.' });
    } }
  ];

  /* The first one: who can get home? Two rows, the one that looks nearly done never gets there. */
  const HOME = { o: ['right', 'set:0', 'mid', 'next:B'] };
  P.script = { home: () => { const p = finish({ level: 2, sister: 'leap', ask: ORDER, data: { sys: 'seats', d: { n: 5, gap: 2, goal: letters(5) }, starts: ['BACDE'.split(''), 'EDCBA'.split('')], can: [0, 1], one: 1, show: letters(5), note: null, order: [0, 1], kind: 'why', reasons: [{ o: HOME.o, right: 'set:0' }, { o: HOME.o, right: null }], ways: [{ o: ['0.2', '1.3', '2.4'], right: null }, { o: ['0.2', '1.3', '2.4'], right: null }], why: 'A swap jumps over one seat, so whoever sits on 1, 3 or 5 stays on 1, 3 or 5.', good: 'Right. Seats 1, 3 and 5 kept their three.' } }, [0, 1], [1, 0], false); p.law = Object.assign({ id: 'never', open: true, holds: SEAT, breaks: NOSPLIT }, p.law); return p; } };      // a place on the line "Something never changes", shown openly like the other puzzles of the script: the same thought as its sister, and no wrong door
})();
