/* Ideas for Same rule, new things. `say` is what there is to find. Every idea takes one word whose meaning changes on the way from figures to numbers.
   From height 4 on the rows are chosen so that each of them alone looks like something shorter (a place, the highest, …) and only all of them together show the rule. */
(function () {
  'use strict';
  const TR = globalThis.TR, N = TR.worlds.numbers, P = TR.places.carry, R = P.reads, S = P.scales, word = N.word, abs = Math.abs, sum = TR.sum, NUM = { lo: 1, hi: 9, least: 0, most: 99, order: true, says: true, all: true, num: true };
  const line = (r, lo, hi, n) => Array.from({ length: n }, () => r.range(lo, hi)), uniq = x => new Set(x).size === x.length, top = x => Math.max(...x), low = x => Math.min(...x);
  const val = (id, x, s) => { const l = R[id].f(x, s || NUM); return l && l.map(t => t[0]); }, differ = (a, b, x, s) => !TR.same(val(a, x, s), val(b, x, s)), does = (id, x, s) => { const v = val(id, x, s); return !!v && v.length > 0 && v.length < 9 && !TR.same(v, x); };
  /** A row of numbers. */
  function nums(r, n, ok, hi) { for (let i = 0; i < 80; i++) { const x = line(r, 1, hi || 9, n); if (ok(x)) return x; } return null; }
  /** A row of figures for which ok holds, as P.build wants it. n: a length or several. */
  function row(r, f, n, ok) { const s = S[f], lo = s.lo === undefined ? 0 : s.lo, hi = s.hi === undefined ? 3 : s.hi; for (let i = 0; i < 120; i++) { const x = line(r, lo, hi, typeof n === 'number' ? n : r.pick(n)); if (ok(x, s)) return [f, x]; } return null; }
  /** Does the reading b, in any of its meanings, make the same of this row? What is shorter to say than the rule and does that lures away from it. */
  const as = (id, x, s) => ({ x, S: s, t: String(val(id, x, s)) }), can = (b, id, x, s) => !!P.fits(as(id, x, s), R[b]), lures = (id, x, s) => { const l = as(id, x, s); return ALL.filter(q => q.w < R[id].w - 0.2 && P.fits(l, q)); }, ALL = Object.values(R).filter(q => !q.mute), lured = (id, x, s) => { const l = as(id, x, s); return ALL.some(q => q.w < R[id].w - 0.2 && P.fits(l, q)); };
  /** Does it look like a rule about places (the last one leaves, the first two stay)? That is what one reads first. */
  const placed = (id, x, s) => P.plain(as(id, x, s)).length > 0;
  /** Numbers with a given average. */
  const shares = (r, n, m) => { for (let i = 0; i < 200; i++) { const x = line(r, 1, 9, n - 1), v = n * m - sum(x); if (v > 0 && v < 10) return r.shuffle(x.concat(v)); } return null; };
  const looks = r => r.shuffle(['size', 'count', 'fill']), smooth = x => x.every((v, i) => !i || v !== x[i - 1]);

  P.ideas.push(...[
    { id: 'first', lv: [1, 3], say: 'The biggest goes to the front, whatever “biggest” means: big, full, many, or a high number. Nobody else moves.',
      draw(r, level) {
        const id = level === 1 ? 'topfront' : r.pick(['topfront', 'lowend', 'topend']), rival = { topfront: 'down', lowend: 'down', topend: 'up' }[id], f = looks(r), any = (x, s) => does(id, x, s), clear = (x, s) => any(x, s) && differ(id, rival, x, s), ex = [level === 1 ? row(r, f[0], 3, any) : row(r, f[0], 4, clear), row(r, f[1], 4, clear)].concat(level === 3 ? [row(r, f[2], 4, clear)] : []), good = x => uniq(x) && clear(x, NUM), nx = nums(r, 4, good), q = nums(r, level === 1 ? 4 : 5, good); if (ex.includes(null) || !nx || !q) return null;
        const who = id === 'lowend' ? 'lowest' : 'highest', to = id === 'topfront' ? 'front' : 'end'; return P.build(r, { level, rule: id, ex, nx: level === 3 ? undefined : [nx], q, trap: rival, needs: true, why: `The ${who} number goes to the ${to}, as the ${id === 'lowend' ? 'smallest' : 'biggest'} figure did. All others keep their order.`, win: id === 'topfront' ? 'The highest one jumps the queue.' : `The ${who} one goes to the end.` });
      } },
    /* gap and share: with 1 2 4 and 1 3 4, or 1 1 4 and 1 4 4, neither “one more than the lowest” nor “one less than the highest” fits */
    { id: 'gap', lv: [1, 3], say: 'One is missing between the others. Put them in order, and you see which.',
      draw(r, level) {
        const f = looks(r).filter(x => x !== 'count'), ex = [[f[0], r.shuffle([1, 3])], ['count', r.shuffle(r.pick([[1, 2, 4], [1, 3, 4]]))]]; if (level === 2) ex.push([f[1], r.shuffle([1, 3])]); if (level === 3) ex.splice(1, 1, ...r.shuffle([['count', r.shuffle([1, 2, 4])], ['count', r.shuffle([1, 3, 4])]])); const run = (n, k, hi) => { const v = r.range(2, hi - 1), a = r.range(Math.max(1, v - n + 2), Math.min(v - 1, hi - n + 1)), l = Array.from({ length: n }, (_, i) => a + i); return r.shuffle(l.filter(x => x !== v)).slice(0, k); };      // every number is missing equally often
        const nx = run(4, 3, 9), q = run(level === 3 ? 6 : 5, 5, level > 1 ? 8 : 9), v = val('missing', q); if (!v || q[q.length - 1] === top(q)) return null;
        return P.build(r, { level, rule: 'missing', ex, nx: level < 3 ? [nx] : undefined, q, trap: ['next', 'meanone', 'before'], why: `Put them in order: ${q.slice().sort((a, b) => a - b).join(', ')}. Between them ${v[0]} is missing.`, win: `${v[0]} was missing.` });
      } },
    /* 1 and 4 side by side get one card, not two: so it isn’t “all that lie between” */
    { id: 'half', lv: [2, 3], say: 'What lies between small and big is medium; what lies between 2 and 8 is a number in between.',
      draw(r, level) {
        const f = looks(r).filter(x => x !== 'count'), even = x => x.every((v, i) => !i || (v !== x[i - 1] && (v - x[i - 1]) % 2 === 0)), far = x => x.some((v, i) => i && abs(v - x[i - 1]) > 2), ex = [[f[0], r.pick([[3, 1], [3, 1, 3], [1, 3, 1], [1, 3]])], ['count', r.pick(level === 2 ? [[1, 4], [4, 1]] : [[1, 4], [4, 1], [1, 4, 2], [3, 1, 4], [4, 1, 3], [2, 4, 1]])]]; if (level === 3) ex.push([f[1], r.pick([[1, 3, 1], [3, 1, 3], [3, 1]])]);
        const nx = nums(r, 2, x => even(x) && far(x)), q = nums(r, 3, x => even(x) && far(x) && x.some((v, i) => i && v < x[i - 1])); if (!q || !nx) return null;
        return P.build(r, { level, rule: 'half', free: true, ex, nx: level === 2 ? [nx] : undefined, q, trap: ['fillin', 'mediumin', 'stepin', 'stepoff'], needs: true, why: 'Between two neighbours comes one that lies between them, as medium lies between small and big.', win: 'Always one from in between.' });
      } },
    /* in one row the two have somebody between them: so it isn’t “two neighbours change places” or “the lowest goes one step on” */
    { id: 'swap', lv: [2, 4], say: 'Not the two ends change places but the biggest and the smallest, wherever they stand.',
      draw(r, level) {
        const ok = (x, s) => does('toplow', x, s), quiet = (x, s) => ok(x, s) && differ('toplow', 'ends', x, s), apart = (x, s) => quiet(x, s) && abs(x.indexOf(top(x)) - x.indexOf(low(x))) > 1, f = looks(r), at = r.int(level === 2 ? 2 : 3), ex = level === 2 ? [row(r, f[0], 3, ok), row(r, f[1], 4, at ? quiet : apart)] : f.map((k, i) => { const fit = i === at ? apart : quiet; return k === 'count' ? row(r, k, 4, (x, s) => uniq(x) && fit(x, s)) : row(r, k, 4, fit); }), good = x => uniq(x) && quiet(x, NUM), nx = nums(r, 4, x => good(x) && (level > 2 || !at || apart(x, NUM))), q = nums(r, level === 4 ? 6 : 5, good); if (ex.includes(null) || !nx || !q) return null;
        return P.build(r, { level, rule: 'toplow', ex, nx: level === 2 ? [nx] : undefined, q, trap: 'ends', needs: true, why: `The highest and the lowest number change places: ${top(q)} and ${low(q)}. All others stay where they are.`, win: 'Highest and lowest changed places.' });
      } },
    { id: 'share', lv: [2, 3], say: 'They share until everybody has the same; small and big make two medium ones.',
      draw(r, level) {
        const m = x => sum(x) / x.length, ok = x => Number.isInteger(m(x)) && new Set(x).size > 1, f = looks(r).filter(x => x !== 'count'), ex = [[f[0], r.pick([[1, 3], [3, 1], [1, 2, 3], [3, 1, 2]])]].concat(level === 2 ? [row(r, 'count', 3, x => ok(x) && m(x) !== val('allmedian', x, S.count)[0])] : r.shuffle([[1, 1, 4], [1, 4, 4]]).map(x => ['count', r.shuffle(x)]));
        const want = r.pick([2, 3, 4, 6, 7, 8]), good = x => ok(x) && m(x) !== 5 && !x.includes(m(x)), nx = nums(r, 2, good), q = shares(r, level === 3 ? r.pick([3, 4]) : 3, want); if (!q || !nx || !good(q)) return null;
        return P.build(r, { level, rule: 'share', ex, nx: level === 2 ? [nx] : undefined, q, trap: ['allmedian', 'alltop', 'allmid'], why: `They share until all have the same: ${sum(q)} for ${word(q.length)} makes ${m(q)} each.`, win: 'Fair is fair.' });
      } },
    { id: 'second', lv: [3, 5], say: 'Not the best one stays and not the one in second place, but the second best. Later it may be the second lowest.',
      draw(r, level) {
        const low = level > 3 && r.chance(0.4), id = low ? 'secondlow' : 'second', f = looks(r).filter(x => x !== 'count'), turn = (x, sum) => low ? x.map(v => sum - v) : x, telling = x => level < 4 || lured(id, x, S.count), mix = l => { for (let i = 0; i < 20; i++) { const x = r.shuffle(turn(r.pick(l), 5)); if (telling(x)) return ['count', x]; } return null; };
        /* once it isn’t one step below the highest, once not one step above the lowest and not the last but one */
        const ex = r.shuffle([mix([[1, 1, 2, 4], [1, 1, 1, 2, 4]]), mix([[1, 1, 2, 3, 4], [1, 2, 2, 3, 4], [1, 2, 3, 4]])]); if (level !== 4) ex.unshift([f[0], r.shuffle([1, 2, 3])]); if (ex.includes(null)) return null;      // five in a row: the second best is not the one in the middle
        const n = level === 3 ? 4 : 5, want = r.range(3, 7), q = r.shuffle(turn([r.range(want + 2, 9), want].concat(line(r, 1, want - 1, n - 2)), 10)), v = low ? 10 - want : want; if (q[1] === v || new Set(q).size < n - 1) return null;
        return P.build(r, { level, rule: id, ex, q, trap: ['placetwo', 'median', low ? 'low' : 'top', 'medium'], needs: level > 3, why: low ? `Only the second lowest stays. Just one number is lower than ${v}.` : `Only the second best stays. Just one number is higher than ${v}.`, win: low ? 'Nearly the lowest, and it stays.' : 'Second best is best here.' });
      } },
    /* the others have one thing in common, but every card has a shape of its own: so it isn’t about twins; once the odd one has more, once less: so it isn’t about the highest */
    { id: 'odd', lv: [3, 6], say: 'One is unlike all others. Among figures it is the look; among numbers you have to find what the others have in common.',
      draw(r, level) {
        const id = r.pick(level < 5 ? ['odd', 'oddtwice'] : ['odd', 'oddtwice', 'oddone']), f = looks(r), seats = r.pick([[0, 1, 2], [0, 2, 3], [0, 3, 1], [1, 0, 2], [2, 0, 1], [1, 3, 0], [3, 1, 2], [3, 2, 0], [2, 3, 0]]), four = (k, up, seat) => { const s = S[k], a = up ? r.range(s.lo, s.hi - 1) : r.range(s.lo + 1, s.hi), b = up ? r.range(a + 1, s.hi) : r.range(s.lo, a - 1); return [k, [0, 1, 2, 3].map(i => i === seat ? b : a), null, r.shuffle([0, 1, 2, 3])]; }, ex = r.shuffle([true, false]).map((up, i) => four(f[i], up, seats[i])); if (level > 4) { const [a, b] = r.sample([0, 1, 2, 3], 2); ex.push(['shape', [0, 1, 2, 3].map(i => i === seats[2] ? b : a)]); }
        const o = r.int(2), pool = [1, 2, 3, 4, 5, 6, 7, 8, 9], many = r.sample(pool.filter(x => x % 2 === o), level === 6 ? 4 : r.pick([4, 5].slice(0, o ? 2 : 1))), one = r.pick(pool.filter(x => x % 2 !== o)); if (one > top(many) || one < low(many)) return null; const q = r.shuffle(many.concat(one)); if (q[0] === one || q[q.length - 1] === one) return null;
        const m2 = r.sample(pool.filter(x => x % 2 !== o), 3), nx = r.shuffle(m2.concat(r.pick(pool.filter(x => x % 2 === o && x < top(m2) && x > low(m2))))); if (nx.some(x => !x)) return null;
        const so = { odd: 'it leaves', oddtwice: 'it comes twice', oddone: 'only this one stays' }[id];
        return P.build(r, { level, rule: id, ex, nx: level === 3 ? [nx] : undefined, q, trap: { odd: ['notop', 'nolow', 'nothird', 'nomid', 'nosecond'], oddtwice: ['toptwice', 'lowtwice', 'midtwice', 'lasttwice'], oddone: ['top', 'low', 'middle', 'placetwo', 'placethree'] }[id], needs: level > 3, why: `One is unlike all others. ${one} is the only ${o ? 'even' : 'odd'} number, so ${so}.`, win: o ? 'This time the even one is the odd one out.' : 'The odd one out, in both senses.' });
      } },
    /* in one row all end alike, in the other the leader stands at the end of the scale and somebody has a gap above: each alone looks simpler, and “the next one in the row” fits only the first */
    { id: 'wait', lv: [4, 6], say: 'Everybody grows by one step, but the biggest waits. It isn’t the end of the scale that stops it.',
      draw(r, level) {
        const id = level === 4 ? 'wait' : r.pick(['wait', 'sink']), up = id === 'wait', f = looks(r), edge = x => up ? top(x) : low(x), last = s => up ? s.hi : s.lo, hole = x => x.some(v => up ? v < top(x) && !x.includes(v + 1) : v > low(x) && !x.includes(v - 1)), n = level === 4 ? 3 : [3, 4];
        const g = f.filter(k => k !== 'count'), ex = [row(r, g[0], n, (x, s) => does(id, x, s) && edge(x) !== last(s) && top(x) - low(x) === 1), row(r, 'count', n, (x, s) => edge(x) === last(s) && hole(x) && new Set(x).size === 3)]; if (level === 6) ex.push(row(r, g[1], 3, (x, s) => does(id, x, s))); if (ex.includes(null)) return null;
        const q = nums(r, level === 4 ? 4 : 5, x => edge(x) !== (up ? 9 : 1) && new Set(x).size > x.length - 2 && top(x) - low(x) > 2); if (!q) return null;
        return P.build(r, { level, rule: id, ex, q, trap: up ? ['plus', 'alltop'] : ['minus', 'alllow'], needs: true, why: `Everyone goes ${up ? 'up' : 'down'} by one, only the ${up ? 'highest' : 'lowest'} waits for the others.`, win: up ? 'The leader waits for the others.' : 'The lowest one waits for the others.' });
      } },
    /* one row without a single one and with two different groups: so it isn’t only the biggest, or only the first, that comes as often as it says; and somewhere a number is left out, so it isn’t the place in line */
    { id: 'often', lv: [4, 5], say: 'Each comes as often as it says: a triangle three times, a pair twice, and a four four times.',
      draw(r, level) {
        const two = r.shuffle([[2, 1], [1, 2], [2, 2], [1, 2, 1], [2, 1, 1], [1, 1, 2]]), three = r.shuffle(r.pick([[2, 3], [2, 3], [2, 4], [1, 3], [2, 2, 3]])), ex = [level === 4 ? ['corner', r.pick([[3], [4]])] : ['count', two[1]], ['count', two[0]], ['count', three]];      // at height 5 two rows look like “the first one twice”
        const q = nums(r, level === 4 ? 3 : r.pick([3, 4]), x => new Set(x).size > x.length - 2 && new Set(x).size > 2 && sum(x) < 9 && sum(x) > (level === 4 ? 5 : 6)); if (!q || TR.same(q, q.slice().sort())) return null;
        return P.build(r, { level, rule: 'often', ex, q, trap: ['twice', 'oftentop', 'thrice', 'firsttwice', 'lasttwice', 'midtwice'], plain: level === 4 ? 2 : 1, needs: true, why: level === 5 ? `A group of ${word(top(three))} comes ${word(top(three))} times. So every number comes as often as it says.` : `A ${ex[0][1][0] === 3 ? 'triangle has three corners and comes three' : 'square has four corners and comes four'} times. So every number comes as often as it says.`, win: 'Each one comes as often as it says.' });
      } },
    /* four cards, two of them alike: so it isn’t the odd one out that leaves; of three groups once the highest leaves, once the lowest; and once the first one leaves, once the last: so it isn’t “the first, and the one most like it” */
    { id: 'near', lv: [5, 7], say: 'The two most alike stay together. Two numbers are alike when they are near each other.',
      draw(r, level) {
        const f = looks(r).filter(x => x !== 'count'), n = level === 5 ? 4 : 5, k = level === 7 ? f[0] : r.pick(['shape', f[0]]), pair = row(r, k, 4, (x, s) => { const l = R.near.f(x, s); return !!l && new Set(x).size === 3 && (!s.order || lured('near', x, s)); }), three = up => r.chance(0.7) ? ['count', r.shuffle(up ? [1, 3, 4] : [1, 2, 4])] : [f[1], r.shuffle(up ? [1, 3, 3] : [1, 1, 3])], trio = () => { for (let i = 0; i < 30; i++) { const l = [three(true), three(false)], stay = [pair, ...l].map(([g, x]) => R.near.f(x, S[g]).map(t => t[1])); if (l.some(e => e[0] === 'count') && stay.some(t => t[0] > 0) && stay.some((t, i) => t[1] < (i ? 2 : 3))) return l; } return []; }, ex = pair ? [pair].concat(trio()) : []; if (ex.length < 3) return null;
        const q = nums(r, n, x => { const v = uniq(x) && val('near', x); if (!v) return false; const s = x.slice().sort((a, b) => a - b), t = v.slice().sort((a, b) => a - b); return !TR.same(t, s.slice(0, 2)) && !TR.same(t, s.slice(-2)) && abs(x.indexOf(v[0]) - x.indexOf(v[1])) > (level > 5 ? 1 : 0); }); if (!q) return null; const v = val('near', q);
        return P.build(r, { level, rule: 'near', ex, q, trap: ['best2', 'worst2', 'parity'], needs: true, why: `The two most alike stay. For numbers these are the two nearest to each other: ${v[0]} and ${v[1]}.`, win: 'Near each other means alike.' });
      } },
    /* one row looks turned round, one as if two and two had swapped, and in the third nobody stands at one end of the scale */
    { id: 'opposite', lv: [6, 8], say: 'Each becomes its own opposite, counted from the other end; what is in the middle stays.',
      draw(r, level) {
        const hi = level === 8 ? r.pick([6, 7, 8]) : 9, scale = Object.assign({}, NUM, { hi }), clear = (x, s) => does('opposite', x, s) && ['trade', 'mirrorrow', 'round'].every(b => differ('opposite', b, x, s)), f = looks(r), ex = [row(r, f[0], [2, 3], (x, s) => does('opposite', x, s) && !differ('opposite', 'round', x, s)), row(r, f[1], [3, 4], (x, s) => does('opposite', x, s) && differ('opposite', 'round', x, s) && placed('opposite', x, s)), row(r, f[2], level === 6 ? 3 : [3, 4], clear)], q = nums(r, level === 6 ? 4 : 5, x => clear(x, scale) && uniq(x), hi); if (ex.includes(null) || !q) return null; const v = q.find(x => 2 * x !== 1 + hi);
        return P.build(r, { level, rule: 'opposite', ex, q, strip: [1, hi], plain: 1, trap: r.shuffle(['trade', 'round']), needs: true, why: `Each becomes its opposite, as big becomes small. Counted from the other end of the strip, ${v} becomes ${1 + hi - v}.`, win: 'Everything from the other end.' });
      } },
    { id: 'seen', lv: [6, 8], say: 'Only those stay that have more than everybody before them, like in a class photo. From height 7 on the camera may stand on the right.',
      draw(r, level) {
        const id = level === 6 ? 'seen' : r.pick(['seen', 'seenright']), next = id === 'seen' ? 'rise' : 'riseright', stay = (x, s) => { const v = val(id, x, s); return does(id, x, s) ? v.length : 0; }, f = looks(r), ex = [row(r, f[0], [4, 5], (x, s) => stay(x, s) > 1 && placed(id, x, s)), row(r, 'count', [4, 5], (x, s) => stay(x, s) > 2 && differ(id, next, x, s)), row(r, f[f[1] === 'count' ? 2 : 1], [3, 4], (x, s) => stay(x, s) > 0 && placed(id, x, s))], q = nums(r, level === 6 ? 5 : 6, x => uniq(x) && does(id, x) && val(id, x).length > 1 && differ(id, next, x, NUM)); if (ex.includes(null) || !q) return null;
        return P.build(r, { level, rule: id, ex, q, trap: [next, 'high', 'best2', 'best3', 'firsthigh'], plain: 1, needs: true, why: `Only those stay that have more than everybody ${id === 'seen' ? 'before' : 'after'} them. The others are hidden behind.`, win: 'Like in a class photo: only these can be seen.' });
      } },
    /* in the row of groups somebody on a slope stands higher than one of the hills: so it is neither about the highest ones nor about the lowest that leave */
    { id: 'peaks', lv: [7, 9], say: 'It doesn’t matter how high somebody is, only whether they stand higher than both neighbours. From height 8 on it may be the valleys.',
      draw(r, level) {
        const id = level === 7 ? 'peaks' : r.pick(['peaks', 'valleys']), hills = id === 'peaks', other = hills ? 'novalleys' : 'nopeaks', f = looks(r).filter(x => x !== 'count'), ok = (x, s) => smooth(x) && does(id, x, s) && val(id, x, s).length > 1, low1 = (x, v) => hills ? x.filter(u => u > low(v)).length >= v.length : x.filter(u => u < top(v)).length >= v.length;
        const some = (x, s) => smooth(x) && does(id, x, s) && placed(id, x, s), ex = [row(r, f[0], [3, 4], some), row(r, 'count', 5, (x, s) => ok(x, s) && low1(x, val(id, x, s))), row(r, f[1], [3, 4], some)], q = nums(r, level === 7 ? 6 : 7, x => uniq(x) && ok(x, NUM) && differ(id, other, x, NUM) && low1(x, val(id, x)));
        return P.build(r, { level, rule: id, ex, q, trap: hills ? ['best2', 'best3', 'high', 'rise', 'seen', other] : ['worst2', 'worst3', 'low', other], plain: 1, needs: true, why: hills ? 'Those stay that have more than both their neighbours. How high they are doesn’t matter.' : 'Those stay that have less than both their neighbours. How low they are doesn’t matter.', win: hills ? 'A small hill is a hill, too.' : 'A valley between two peaks is a valley, too.' });
      } },
    { id: 'rank', lv: [7, 9], say: 'The dots don’t say how big it is but which place it has when all stand in line.',
      draw(r, level) {
        const id = r.pick(['rankup', 'rankdown']), up = id === 'rankup', f = looks(r).filter(x => x !== 'count'), ex = [[f[0], r.shuffle(up ? [1, 3] : [1, 2, 3]), 'dots'], ['count', r.shuffle(r.pick(up ? [[1, 2, 4], [1, 3, 4], [2, 3, 4]] : [[1, 2, 4], [1, 3, 4], [1, 2, 3]])), 'dots'], [f[1], r.shuffle(up ? [2, 3] : [1, 2]), 'dots']];
        const q = nums(r, level === 7 ? 4 : 5, x => uniq(x) && does(id, x)); if (!q || top(q) - low(q) < q.length) return null;
        return P.build(r, { level, rule: id, ex, q, trap: up ? 'rankdown' : 'rankup', needs: true, why: `Each card says which place it has when all stand in line, the ${up ? 'lowest' : 'highest'} first.`, win: 'Now every card says its place in line.' });
      } },
    { id: 'kin', lv: [8, 9], say: 'The dots say how many of the same kind are there. What a number is worth doesn’t matter here.',
      draw(r, level) {
        const ok = x => new Set(x).size > 1 && new Set(x.map(v => x.filter(u => u === v).length)).size > 1, f = looks(r), like = r.shuffle(['rankup', 'rankdown']), ex = [0, 1].map(i => { const q = row(r, f[i], i ? [3, 4] : 3, (x, s) => ok(x) && !differ('kin', like[i], x, s) && differ('kin', like[1 - i], x, s)); return q && q.concat('dots'); }), shape = row(r, 'shape', 4, ok); ex.push(shape.concat('dots')); if (ex.includes(null)) return null;
        const k = r.sample([1, 2, 3, 4, 5, 6, 7, 8, 9], 4), q = r.shuffle((level === 8 ? r.pick([[0, 0, 0, 1, 1], [0, 0, 1, 1, 1], [0, 0, 1, 1, 2], [0, 0, 0, 1, 2]]) : r.pick([[0, 0, 0, 1, 1, 2], [0, 0, 0, 0, 1, 1], [0, 0, 1, 1, 2, 3]])).map(i => k[i])); if (q[0] === q[1] && q[1] === q[2]) return null; const count = v => q.filter(x => x === v).length, v1 = q.find(v => count(v) !== v && count(v) > 1); if (!v1) return null; const n1 = count(v1);
        return P.build(r, { level, rule: 'kin', ex, q, trap: ['others', 'rankup', 'rankdown', 'nothing'], needs: true, why: `Each card says how many of its kind are in the row. There ${n1 > 1 ? 'are' : 'is'} ${word(n1)} times ${v1}, so ${v1} becomes ${n1}.`, win: 'Here the numbers are only names.' });
      } },
    { id: 'chief', lv: [8, 10], say: 'The first one is not part of the row: it says what happens to the others.',
      draw(r, level) {
        const id = r.pick(level === 8 ? ['chiefout', 'chiefkeep', 'chiefdrop'] : ['chiefout', 'chiefkeep', 'chieffirst', 'chiefdrop']), one = (n, k) => ['chief', [k].concat(r.sample([10, 11, 12, 13], n))], all = r.shuffle([[2, 1], [2, 2], [3, 1], [3, 2], [3, 3], [4, 4], [4, 1]]).map(q => one(...q)).filter(e => placed(id, e[1], S.chief) && does(id, e[1], S.chief)), l1 = all.find(e => e[1][0] < 2), rest = all.filter(e => e[1][0] > 1), two = l1 && rest.length < 2 || l1 && r.chance(0.6) ? r.shuffle([l1, rest[0]]) : rest.slice(0, 2), big = two.some(e => e && e[1][0] > 2), clear = id === 'chieffirst' && !big ? [4, 3] : r.pick(level === 10 ? [[4, 2], [4, 3]] : [[4, 2], [4, 3], [3, 2]]), ex = two.concat([one(...clear)]); if (ex.includes(undefined)) return null;      // two rows look as if places decided; the third shows what the first card is for. At most one starts with a one, and “goes first” needs a three somewhere: with two it is also “the two trade places”
        const m = level === 10 ? 5 : r.pick([4, 5]), k = r.range(2, /keep|drop/.test(id) ? m - 1 : m), q = [k].concat(r.sample([1, 2, 3, 4, 5, 6, 7, 8, 9].filter(x => x !== k), m));
        const how = { chiefout: `the ${N.nth(k)} of the others leaves`, chiefkeep: `only ${word(k)} of the others stay`, chieffirst: `the ${N.nth(k)} of the others goes first`, chiefdrop: `${word(k)} of the others leave from the front` }[id];
        return P.build(r, { level, rule: id, ex, q, trap: { chiefout: [], chiefkeep: ['chiefdrop'], chieffirst: ['left'], chiefdrop: ['chiefkeep'] }[id].concat(['nofirst', 'lastone', 'tail2', 'middle']), plain: 1, needs: true, ask: 'One rule made all these rows. Do the same to the numbers.', why: `The first card gives an order to the others. It is a ${k}: ${how}.`, win: 'The first one gives the orders.' });
      } },
    /* in one row the fillings look one step fuller, in the other one step emptier; only the walk makes both */
    { id: 'walk', lv: [9, 10], say: 'Every card is two things. One of them stays, the other walks to the next card.',
      draw(r, level) {
        const id = level === 9 ? 'walkone' : r.pick(['walkone', 'walkoneback']), on = id === 'walkone', fig = () => { const s = r.sample([1, 2, 3, 4], 3), f = r.shuffle([1, 2, 3]); return ['two', s.map((x, i) => 10 * x + f[i])]; }, ex = [fig(), fig()].concat(level === 9 ? [fig()] : []), a = r.sample([1, 2, 3, 4, 5, 6, 7, 8, 9], level === 9 ? 6 : 8), q = a.slice(0, a.length / 2).map((x, i) => 10 * x + a[a.length / 2 + i]);
        return P.build(r, { level, rule: id, two: true, ex, q, also: [on ? 'walkten' : 'walktenback'], trap: on ? 'right' : 'left', needs: true, why: `The shapes stay and the fillings walk one place ${on ? 'on' : 'back'}. So one digit of every number stays, and the others walk.`, win: 'One half stays, the other half moves.' });
      } },
    { id: 'switch', lv: [7, 9], say: 'Two rows do one thing, two do the opposite: something in the row says which.', law: { id: 'key' }, draw: (r, level) => fork(r, level, false) },
    { id: 'loud', lv: [10, 11], say: 'Two alike jump to the eye and decide nothing; how the row starts and ends decides.', law: { id: 'key', turned: true }, draw: (r, level) => fork(r, level, true) },
    /* the chain stands on groups: with three sizes two medium ones would meet and vanish, and those look the same, not opposite */
    { id: 'cancel', lv: [10, 12], say: 'Opposites side by side vanish, the row closes up, and those who meet then may vanish, too.',
      draw(r, level) {
        const hi = level === 12 ? r.pick([6, 7, 8]) : 9, scale = Object.assign({}, NUM, { hi }), ok = (x, s) => { const v = val('cancel', x, s); return smooth(x) && v.length > 0 && v.length < x.length && !differ('cancel', 'cancelstrict', x, s); }, chain = (x, s) => ok(x, s) && differ('cancel', 'cancelonce', x, s), apart = (x, s) => ok(x, s) && !can('cancelany', 'cancel', x, s), f = r.shuffle(['size', 'fill']), ex = [row(r, f[0], 5, apart), row(r, 'count', 5, chain), row(r, r.pick(['count', f[1]]), [3, 4], ok)]; if (ex.includes(null) || [0, -1].some(k => ex.every(([g, x]) => R.cancel.f(x, S[g]).slice(k)[0][1] !== (k ? x.length - 1 : 0)))) return null;      // not always the first ones that go, and not always the last
        const pairOf = () => { const v = r.range(1, hi); return 2 * v === hi + 1 ? null : [v, hi + 1 - v]; }, a = pairOf(), b = pairOf(), rest = r.sample(Array.from({ length: hi }, (_, i) => i + 1), level === 10 ? 2 : 3); if (!a || !b) return null; const q = [a[0], b[0], b[1], a[1]]; rest.forEach((v, i) => q.splice(i ? q.length : 0, 0, v)); if (!smooth(q) || !chain(q, scale) || val('cancel', q, scale).length < 2) return null;
        return P.build(r, { level, rule: 'cancel', ex, q, strip: [1, hi], trap: 'cancelonce', needs: true, why: `Two opposites side by side vanish, like small and big. The row closes up, and new neighbours can vanish, too.`, win: 'One pair after the other is gone.' });
      } },
    { id: 'cup', lv: [10, 12], say: 'It is a cup, two by two: the second best can be out after the first round.',
      draw(r, level) {
        const two = x => !differ('cup', 'besttwo', x, S.count), pair = x => !differ('cup', 'halfbest', x, S.count), p = (key, ok) => row(r, 'count', 4, x => uniq(x) && ok(x)), ex = [p('two', x => two(x) && !pair(x)), p('pair', x => pair(x) && !two(x))]; ex.push(level === 10 ? p('clear', x => !two(x) && !pair(x)) : r.chance(0.5) ? p('two', x => two(x) && !pair(x)) : p('pair', x => pair(x) && !two(x)));
        const q = nums(r, 4, x => uniq(x) && differ('cup', 'besttwo', x) && differ('cup', 'halfbest', x)); if (!q) return null;
        return P.build(r, { level, rule: 'cup', ex, q, trap: r.shuffle(['besttwo', 'halfbest']), needs: true, ask: 'One rule made all these rows. Do the same to the numbers.', why: 'A cup: first against second, third against fourth, then the two winners. Those two stay, the winner first.', win: 'The second best was out after round one.' });
      } },
    /* ways of different lengths, and somewhere two alike that nobody is sent to: so it isn’t “the first and the twins behind it”; in one row the way goes back, and one sees it: so it isn’t “those who are asked stay where they are” */
    { id: 'path', lv: [11, 12], say: 'The numbers are not amounts, they are seats: each one sends you to the next.',
      draw(r, level) {
        const good = (x, least) => { const v = val('path', x, S.count); return v && v.length >= least && v.length < x.length ? v : null; }, back = x => !!good(x, 3) && differ('path', 'pathkeep', x, S.count), ex = [row(r, 'count', 4, x => !!good(x, 2)), row(r, 'count', 5, x => !!good(x, 3)), row(r, 'count', r.pick([4, 5]), back)]; if (ex.includes(null) || new Set(ex.map(e => val('path', e[1], S.count).length)).size < 2) return null;
        const n = level === 11 ? 5 : 6, q = nums(r, n, x => { const v = good(x, level === 11 ? 3 : 4); return !!v && x.filter((y, i) => y === i + 1).length > 1; }, n); if (!q) return null; const v = val('path', q), way = x => { const l = [0]; while (x[l[l.length - 1]] - 1 !== l[l.length - 1]) l.push(x[l[l.length - 1]] - 1); return l.slice(0, 3).join(); }; if (ex.some(e => way(e[1]) === way(q))) return null;
        return P.build(r, { level, rule: 'path', ex, q, trap: ['own', 'once', 'firsttwins'], needs: true, ask: 'One rule made all these rows. Do the same to the numbers.', why: `Start on the left. Each number says which seat is next: ${v.slice(0, -1).join(', ')}. The last one names its own seat.`, win: 'Don’t ask me, ask the one over there.' });
      } }
  ]);

  /* ---------- one thing decides ---------- */
  const DO = { round: 'the row is turned round', nofirst: 'the first one leaves', nolast: 'the last one leaves', nomid: 'the one in the middle leaves', midtwice: 'the one in the middle comes twice', firsttwice: 'the first one comes twice', lasttwice: 'the last one comes twice', ends: 'the first and the last swap', left: 'the first goes to the end', right: 'the last goes to the front', topfront: 'the highest goes to the front' };
  const IF = { ends: ['If both ends are alike', 'The two ends tell what to do.'], twins: ['If two alike stand side by side', 'The twins tell what to do.'], fall: ['If the first is higher than the last', 'First and last tell what to do.'], front: ['If the highest stands first', 'The first place tells what to do.'] };
  function fork(r, level, loud) {
    const quiet = loud ? r.pick(['fall', 'front']) : r.pick(level === 7 ? ['ends', 'twins'] : ['ends', 'twins', 'fall', 'front']), noise = loud ? r.pick(['ends', 'twins'].filter(x => !(quiet === 'fall' && x === 'ends'))) : null, [a, b] = loud ? r.sample(['round', 'left', 'right', 'ends', 'topfront'], 2) : r.shuffle(r.pick([['nomid', 'midtwice'], ['nofirst', 'firsttwice'], ['nolast', 'lasttwice']])), order = loud || quiet === 'fall' || quiet === 'front', f = order ? r.shuffle(['size', 'count', 'fill', 'count']) : r.shuffle(['shape', 'shape', 'fill', 'size']);
    const middle = !loud && /mid/.test(a + b), len = i => loud ? i === 1 || i === 2 ? r.pick([3, 4]) : 4 : middle ? 3 : [3, 4][lengths[i]], lengths = r.pick([[0, 0, 1, 1], [1, 1, 0, 0], [0, 1, 1, 0], [1, 0, 0, 1]]), ask = P.ASK[quiet][1], hear = noise && P.ASK[noise][1], id = `if_${quiet}_${a}_${b}`, plan = loud ? [[1, 1], [0, 0], [1, 0], [0, 1]] : [[1], [0], [0], [1]];
    const fits = (x, s, [c, d]) => { const v = ask(x, s); return v !== null && +v === c && (!loud || +hear(x, s) === d) && does(c ? a : b, x, s) && (!loud || differ(a, b, x, s)) && new Set(x).size > 1; }, want = loud ? r.pick([[1, 0], [0, 1]]) : [r.int(2)]; let ex = null, q = null;
    /** Does another sign split the rows in the same way, or the other way round, and then send the numbers to the other side? */
    const fooled = g => { const side = ex.map(([k, x]) => P.signs[g](x, S[k])), here = !!P.signs[g](q, NUM); return g !== quiet && [0, 1].some(t => side.every((v, i) => v === null || +!!v === (plan[i][0] ^ t)) && (+here ^ t) !== want[0]); };
    for (let i = 0; i < 40; i++) {
      ex = plan.map((p, i) => row(r, f[i], len(i), (x, s) => fits(x, s, p))); q = nums(r, loud ? 5 : middle ? 3 : level === 7 ? 4 : 5, x => fits(x, NUM, want)); if (ex.includes(null) || !q) return null;
      const by = c => plan.map((p, i) => p[0] === c ? ex[i][1].length : 0).filter(Boolean); if ((loud || middle || (new Set(by(1)).size > 1 && new Set(by(0)).size > 1)) && !Object.keys(P.signs).some(fooled)) break; ex = null;
    }
    if (!ex) return null;
    return P.build(r, { level, rule: id, fork: true, ex, q, trap: loud ? `if_${noise}_${a}_${b}` : want[0] ? b : a, needs: true, law: { holds: [1, 0, loud ? 0 : 1, 0], breaks: loud ? { 1: 'Two rows do the same.', 2: 'All cards stay in the row.', 3: 'No lamp here.' } : { 1: 'Two rows do the same.', 3: 'No lamp here.' } }, why: `${IF[quiet][0]}, ${DO[a]}. If not, ${DO[b]}.`, win: IF[quiet][1] });
  }

  /* ---------- how the screen works ---------- */
  P.controls = () => { const it = P.build(TR.rng('carry controls'), { rule: 'round', ex: [['size', [1, 2, 3]], ['fill', [2, 3, 1]]], q: [4, 7, 2], why: 'Every row is turned round.', win: 'Turned round, card by card.', ask: 'Each row was turned round. Turn the numbers round, too.' }); return Object.assign(it, { guide: [{ say: 'Each row was turned round. Do that to 4 7 2: lay the 2 first.', at: 'd2' }, { say: 'Then the 7.', at: 'd7' }, { say: 'And the 4.', at: 'd4' }, { say: 'The empty place at the end doesn’t count. Tap Check.', at: 'main' }] }); };
})();
