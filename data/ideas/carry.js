/* Ideas for Same rule, new things. `say` is what there is to find. Every idea takes one word whose meaning changes on the way from figures to numbers. */
(function () {
  'use strict';
  const TR = globalThis.TR, N = TR.worlds.numbers, P = TR.places.carry, R = P.reads, S = P.scales, word = N.word, cap = P.cap, abs = Math.abs, sum = TR.sum;
  const line = (r, lo, hi, n) => Array.from({ length: n }, () => r.range(lo, hi)), uniq = x => new Set(x).size === x.length;
  /** A row of figures on which the rule does something and the condition holds. */
  function row(r, f, n, ok) { const s = S[f], nominal = f === 'shape'; for (let i = 0; i < 80; i++) { const x = nominal ? line(r, 0, 3, n) : line(r, s.lo, s.hi, n); if (ok(x, s)) return [f, x]; } return null; }
  /** A row of numbers. */
  function nums(r, n, ok, hi) { for (let i = 0; i < 80; i++) { const x = line(r, 1, hi || 9, n); if (ok(x)) return x; } return null; }
  const val = (id, x, s) => { const l = R[id].f(x, s || { lo: 1, hi: 9, order: true, num: true }); return l && l.map(t => t[0]); }, differ = (a, b, x, s) => !TR.same(val(a, x, s), val(b, x, s)), does = (id, x, s) => { const v = val(id, x, s); return !!v && v.length > 0 && !TR.same(v, x); };
  /** Rows with different looks: want is a list of [length, condition]. */
  function some(r, looks, want) { const l = []; for (const [i, [n, ok]] of want.entries()) { const q = row(r, looks[i], typeof n === 'number' ? n : r.pick(n), ok); if (!q) return null; l.push(q); } return l; }
  /** Numbers with a given average. */
  const shares = (r, n, m) => { for (let i = 0; i < 200; i++) { const x = line(r, 1, 9, n - 1), v = n * m - sum(x); if (v > 0 && v < 10) return r.shuffle(x.concat(v)); } return null; };
  const looks = r => r.shuffle(['size', 'count', 'fill']);

  P.ideas.push(...[
    { id: 'first', lv: [1, 3], say: 'The biggest goes to the front, whatever “biggest” means: big, dark, many, or a high number. Nobody else moves.',
      draw(r, level) {
        const id = level === 1 ? 'topfront' : r.pick(['topfront', 'lowend', 'topend']), rival = { topfront: 'down', lowend: 'down', topend: 'up' }[id], ok = (x, s) => does(id, x, s) && differ(id, rival, x, s), n = level === 1 ? 3 : 4, ex = some(r, looks(r), [[n, (x, s) => does(id, x, s)], [4, ok]].concat(level === 3 ? [[4, ok]] : [])), nx = nums(r, 4, x => uniq(x) && ok(x, { lo: 1, hi: 9, order: true })), q = nums(r, 5, x => uniq(x) && ok(x, { lo: 1, hi: 9, order: true })); if (!ex || !nx || !q) return null;
        const who = id === 'lowend' ? 'lowest' : 'highest', to = id === 'topfront' ? 'front' : 'end'; return P.build(r, { level, rule: id, ex, nx: level === 3 ? undefined : [nx], q, trap: rival, needs: true, why: `The ${who} number goes to the ${to}, as the ${id === 'lowend' ? 'smallest' : 'biggest'} figure did. All others keep their order.`, win: id === 'topfront' ? 'The highest one jumps the queue.' : `The ${who} one goes to the end.` });
      } },
    /* gap and share: with 1 2 4 and 1 3 4, or 1 1 4 and 1 4 4, neither “one more than the lowest” nor “one less than the highest” fits */
    { id: 'gap', lv: [1, 3], say: 'One is missing between the others. Put them in order, and you see which.',
      draw(r, level) {
        const f = looks(r).filter(x => x !== 'count'), ex = [[f[0], r.shuffle([1, 3])], ['count', r.shuffle(r.pick([[1, 2, 4], [1, 3, 4]]))]]; if (level === 2) ex.push([f[1], r.shuffle([1, 3])]); if (level === 3) ex.splice(1, 1, ...r.shuffle([['count', r.shuffle([1, 2, 4])], ['count', r.shuffle([1, 3, 4])]])); const run = (n, k) => { const a = r.range(1, 10 - n), l = Array.from({ length: n }, (_, i) => a + i), v = a + r.range(1, n - 2); return r.shuffle(l.filter(x => x !== v)).slice(0, k); };
        const nx = run(4, 3), q = run(level === 3 ? 6 : 5, 5), v = val('missing', q); if (!v || Math.max(...q) === 9 && level > 1) return null; if (q[q.length - 1] === Math.max(...q)) return null;
        return P.build(r, { level, rule: 'missing', ex, nx: level < 3 ? [nx] : undefined, q, trap: ['next', 'meanone', 'before'], why: `Put them in order: ${q.slice().sort((a, b) => a - b).join(', ')}. Between them ${v[0]} is missing.`, win: `${v[0]} was missing.` });
      } },
    { id: 'swap', lv: [2, 4], say: 'Not the two ends change places but the biggest and the smallest, wherever they stand.',
      draw(r, level) {
        const ok = (x, s) => does('toplow', x, s), quiet = (x, s) => ok(x, s) && differ('toplow', 'ends', x, s), ex = some(r, looks(r), [[level === 2 ? 3 : 4, ok], [4, quiet]].concat(level > 2 ? [[4, quiet]] : [])), good = x => uniq(x) && quiet(x, { lo: 1, hi: 9, order: true }), nx = nums(r, 4, good), q = nums(r, level === 4 ? 6 : 5, good); if (!ex || !nx || !q) return null;
        return P.build(r, { level, rule: 'toplow', ex, nx: level === 2 ? [nx] : undefined, q, trap: 'ends', needs: true, why: `The highest and the lowest number change places: ${Math.max(...q)} and ${Math.min(...q)}. All others stay where they are.`, win: 'Highest and lowest changed places.' });
      } },
    { id: 'share', lv: [2, 4], say: 'They share until everybody has the same; small and big make two medium ones.',
      draw(r, level) {
        const m = x => sum(x) / x.length, ok = x => Number.isInteger(m(x)) && new Set(x).size > 1, f = looks(r).filter(x => x !== 'count'), ex = [[f[0], r.pick([[1, 3], [3, 1], [1, 2, 3], [3, 1, 2]])], row(r, 'count', 3, x => ok(x) && m(x) !== R.median.f(x, S.count)?.[0][0])]; if (!ex[1]) return null; if (level > 2) ex.splice(1, 1, ...r.shuffle([[1, 1, 4], [1, 4, 4]]).map(x => ['count', r.shuffle(x)])); if (level === 4) ex.push([f[1], r.shuffle([1, 3])]); 
        const want = r.pick([2, 3, 4, 6, 7, 8]), good = x => ok(x) && m(x) !== 5 && !x.includes(m(x)), nx = nums(r, 2, good), q = shares(r, level === 4 ? 4 : 3, want); if (!q || !nx || !good(q)) return null;
        return P.build(r, { level, rule: 'share', ex, nx: level === 2 ? [nx] : undefined, q, trap: ['allmedian', 'alltop', 'allmid'], why: `They share until all have the same: ${sum(q)} for ${word(q.length)} makes ${m(q)} each.`, win: 'Fair is fair.' });
      } },
    { id: 'second', lv: [3, 5], say: 'Not the best one stays and not the one in second place, but the second best. Later it may be the second lowest.',
      draw(r, level) {
        const low = level > 3 && r.chance(0.4), f = looks(r).filter(x => x !== 'count'), turn = (x, sum) => low ? x.map(v => sum - v) : x, ex = [['count', r.shuffle(turn(r.pick([[1, 1, 2, 3, 4], [1, 2, 2, 3, 4], [1, 1, 1, 3, 4], [1, 1, 1, 2, 4], [1, 1, 1, 2, 3]]), 5))], ['count', r.shuffle(turn(r.pick([[1, 2, 3, 4], [1, 1, 2, 4], [1, 1, 2, 3], [1, 1, 3, 4]]), 5))]]; if (level !== 4) ex.unshift([f[0], r.shuffle([1, 2, 3])]);      // five in a row: the second best is not the one in the middle
        const n = level === 3 ? 4 : 5, want = r.range(3, 7), q = r.shuffle(turn([r.range(want + 2, 9), want].concat(line(r, 1, want - 1, n - 2)), 10)), v = low ? 10 - want : want; if (q[1] === v || new Set(q).size < n - 1) return null;
        return P.build(r, { level, rule: low ? 'secondlow' : 'second', ex, q, trap: ['placetwo', 'median', low ? 'low' : 'top', 'medium'], needs: level > 3, why: low ? `Only the second lowest stays. Just one number is lower than ${v}.` : `Only the second best stays. Just one number is higher than ${v}.`, win: low ? 'Nearly the lowest, and it stays.' : 'Second best is best here.' });
      } },
    { id: 'odd', lv: [3, 6], say: 'One is unlike all others. Among figures it is the look; among numbers you have to find what the others have in common.',
      draw(r, level) {
        const id = level < 5 ? r.pick(['odd', 'odd', 'oddtwice']) : r.pick(['odd', 'oddfront', 'oddend', 'oddtwice']), f = r.shuffle(['shape', 'fill', 'size', 'count']).slice(0, level === 6 ? 3 : 2), ex = f.map(l => row(r, l, 4, x => { const v = val('odd', x, S[l]); return v && v.length === 3 && does(id, x, S[l]); })); if (ex.some(x => !x)) return null;
        const o = r.int(2), pool = [1, 2, 3, 4, 5, 6, 7, 8, 9], many = r.sample(pool.filter(x => x % 2 === o), level === 6 ? 4 : r.pick([4, 5].slice(0, o ? 2 : 1))), one = r.pick(pool.filter(x => x % 2 !== o)); if (one > Math.max(...many) || one < Math.min(...many)) return null; const q = r.shuffle(many.concat(one)); if (q[0] === one || q[q.length - 1] === one) return null;
        const m2 = r.sample(pool.filter(x => x % 2 !== o), 3), nx = r.shuffle(m2.concat(r.pick(pool.filter(x => x % 2 === o && x < Math.max(...m2) && x > Math.min(...m2))))); if (nx.some(x => !x)) return null;
        const does2 = { odd: 'leaves', oddfront: 'goes to the front', oddend: 'goes to the end', oddtwice: 'comes twice' }[id];
        return P.build(r, { level, rule: id, ex, nx: level === 3 ? [nx] : undefined, q, trap: ({ odd: ['notop', 'nolow', 'nothird', 'nomid', 'nosecond'], oddfront: ['topfront', 'lowfront'], oddend: ['topend', 'lowend'], oddtwice: ['toptwice', 'midtwice', 'lasttwice'] })[id], needs: level > 4, why: `One is unlike all others. ${one} is the only ${o ? 'even' : 'odd'} number, so it ${does2}.`, win: o ? 'This time the even one is the odd one out.' : 'The odd one out, in both senses.' });
      } },
    { id: 'wait', lv: [4, 6], say: 'Everybody grows by one step, but the biggest waits. It isn’t the end of the scale that stops it.',
      draw(r, level) {
        const id = level === 4 ? 'wait' : r.pick(['wait', 'sink']), end = id === 'wait' ? s => s.hi : s => s.lo, edge = id === 'wait' ? x => Math.max(...x) : x => Math.min(...x), open = (x, s) => does(id, x, s) && edge(x) !== end(s), ex = some(r, looks(r), [[3, open], [level === 4 ? 3 : 4, (x, s) => does(id, x, s) && differ(id, id === 'wait' ? 'alltop' : 'alllow', x, s)]].concat(level === 6 ? [[3, (x, s) => does(id, x, s)]] : [])); if (!ex) return null;
        const q = nums(r, level === 4 ? 4 : 5, x => edge(x) !== (id === 'wait' ? 9 : 1) && new Set(x).size > x.length - 2 && abs(Math.max(...x) - Math.min(...x)) > 2); if (!q) return null;
        return P.build(r, { level, rule: id, ex, q, trap: id === 'wait' ? 'plus' : 'minus', why: `Everyone goes ${id === 'wait' ? 'up' : 'down'} by one, only the ${id === 'wait' ? 'highest' : 'lowest'} waits for the others.`, win: id === 'wait' ? 'The leader waits for the others.' : 'The lowest one waits for the others.' });
      } },
    { id: 'often', lv: [4, 5], say: 'Each comes as often as it says: a triangle three times, a pair twice, and a four four times.',
      draw(r, level) {
        const ex = [['corner', r.pick([[3], [4]])], ['count', r.shuffle(r.pick([[2, 1], [2, 3], [3, 1], [2, 1, 1]]))]]; if (level === 4) ex.push(['count', r.shuffle(r.pick([[1, 2, 1], [1, 1, 3], [4, 1], [2, 2]]))]); if (ex[2] && TR.same(ex[2][1], ex[1][1])) return null;
        const q = nums(r, 3, x => uniq(x) && sum(x) < 9 && sum(x) > 5); if (!q || TR.same(q, q.slice().sort())) return null;
        return P.build(r, { level, rule: 'often', ex, q, trap: ['twice', 'thrice'], needs: true, why: `A ${ex[0][1][0] === 3 ? 'triangle has three corners and comes three' : 'square has four corners and comes four'} times. So every number comes as often as it says.`, win: 'Each one comes as often as it says.' });
      } },
    { id: 'half', lv: [5, 6], say: 'What lies between small and big is medium; what lies between 2 and 8 is a number in between.',
      draw(r, level) {
        const f = looks(r).filter(x => x !== 'count'), even = x => x.every((v, i) => !i || (v !== x[i - 1] && (v - x[i - 1]) % 2 === 0)), ex = [[f[0], r.pick([[3, 1], [3, 1, 3], [1, 3, 1]])], ['count', r.pick(level === 5 ? [[2, 4, 2], [4, 2], [4, 2, 4], [1, 3, 1]] : [[2, 4], [1, 3]])]]; if (level === 5) ex.push([f[1], r.pick([[1, 3, 1], [3, 1, 3], [1, 3]])]);
        const q = nums(r, level === 5 ? 3 : 4, x => even(x) && x.some((v, i) => i && abs(v - x[i - 1]) > 2) && x.some((v, i) => i && v < x[i - 1])); if (!q) return null;
        return P.build(r, { level, rule: 'half', free: true, ex, q, trap: ['stepin', 'mediumin'], needs: true, why: 'Between two neighbours comes one that lies between them, as medium lies between small and big.', win: 'Always one from in between.' });
      } },
    { id: 'near', lv: [5, 7], say: 'The two most alike stay together. Two numbers are alike when they are near each other.',
      draw(r, level) {
        const f = looks(r).filter(x => x !== 'count'), n = level === 5 ? 4 : 5, ok = (x, s) => { const v = val('near', x, s); return !!v && v.length < x.length; }, ex = [level === 7 ? row(r, f[1], 3, ok) : row(r, 'shape', 3, ok), row(r, 'count', 3, (x, s) => ok(x, s) && uniq(val('near', x, s)))]; if (level < 7) ex.push(row(r, f[0], 3, ok)); if (ex.some(x => !x)) return null;
        const q = nums(r, n, x => { const v = uniq(x) && val('near', x); if (!v) return false; const s = x.slice().sort((a, b) => a - b), t = v.slice().sort((a, b) => a - b); return !TR.same(t, s.slice(0, 2)) && !TR.same(t, s.slice(-2)) && abs(x.indexOf(v[0]) - x.indexOf(v[1])) > (level > 5 ? 1 : 0); }); if (!q) return null; const v = val('near', q);
        return P.build(r, { level, rule: 'near', ex, q, trap: ['best2', 'worst2', 'parity'], why: `The two most alike stay. For numbers these are the two nearest to each other: ${v[0]} and ${v[1]}.`, win: 'Near each other means alike.' });
      } },
    { id: 'opposite', lv: [6, 8], say: 'Each becomes its own opposite, counted from the other end; what is in the middle stays.',
      draw(r, level) {
        const hi = level === 8 ? r.pick([6, 7, 8]) : 9, scale = { lo: 1, hi, order: true }, bad = ['trade', 'mirrorrow', 'round'], ok = (x, s) => does('opposite', x, s) && differ('opposite', 'round', x, s), clear = (x, s) => ok(x, s) && bad.every(b => differ('opposite', b, x, s)), ex = some(r, looks(r), [[r.pick([2, 3]), (x, s) => does('opposite', x, s) && !differ('opposite', 'round', x, s)], [r.pick([3, 4]), clear], [level === 6 ? 3 : 4, (x, s) => ok(x, s) && !differ('opposite', 'trade', x, s)]]), q = nums(r, level === 6 ? 4 : 5, x => clear(x, scale) && uniq(x), hi); if (!ex || !q) return null; const v = q.find(x => 2 * x !== 1 + hi);
        return P.build(r, { level, rule: 'opposite', ex, q, strip: [1, hi], trap: r.shuffle(['trade', 'round']), needs: true, why: `Each becomes its opposite, as big becomes small. Counted from the other end of the strip, ${v} becomes ${1 + hi - v}.`, win: 'Everything from the other end.' });
      } },
    { id: 'seen', lv: [6, 8], say: 'Only those stay that have more than everybody before them, like in a class photo. From height 7 on the camera may stand on the right.',
      draw(r, level) {
        const id = level === 6 ? 'seen' : r.pick(['seen', 'seenright']), next = id === 'seen' ? 'rise' : 'riseright', ok = (x, s) => does(id, x, s) && val(id, x, s).length > 1, clear = (x, s) => ok(x, s) && differ(id, next, x, s), ex = some(r, ['count'].concat(looks(r).filter(x => x !== 'count')), [[4, clear], [4, ok]].concat(level === 8 ? [] : [[r.pick([4, 5]), ok]])), q = nums(r, level === 6 ? 5 : 6, x => uniq(x) && clear(x, { lo: 1, hi: 9, order: true })); if (!ex || !q) return null;
        return P.build(r, { level, rule: id, ex, q, trap: [next, 'high', 'best2', 'best3'], needs: true, why: `Only those stay that have more than everybody ${id === 'seen' ? 'before' : 'after'} them. The others are hidden behind.`, win: 'Like in a class photo: only these can be seen.' });
      } },
    { id: 'peaks', lv: [7, 9], say: 'It doesn’t matter how high somebody is, only whether they stand higher than both neighbours. From height 8 on it may be the valleys.',
      draw(r, level) {
        const id = level === 7 ? 'peaks' : r.pick(['peaks', 'valleys']), hills = id === 'peaks', ok = (x, s) => does(id, x, s) && val(id, x, s).length > 1 && x.every((v, i) => !i || v !== x[i - 1]), clear = (x, s) => ok(x, s) && (!hills || (differ('peaks', 'high', x, s) && differ('peaks', 'peak', x, s))), ex = some(r, looks(r), [[level === 7 ? 4 : 5, ok], [5, clear]].concat(level === 9 ? [] : [[5, ok]])), q = nums(r, level === 7 ? 6 : 7, x => { if (!uniq(x) || !clear(x, { lo: 1, hi: 9, order: true })) return false; const v = val(id, x), far = x.slice().sort((a, b) => hills ? b - a : a - b).slice(0, v.length); return v.some(y => !far.includes(y)); }); if (!ex || !q) return null;
        return P.build(r, { level, rule: id, ex, q, trap: hills ? ['best2', 'best3', 'high', 'rise', 'seen'] : ['worst2', 'worst3', 'low'], needs: true, why: hills ? 'Those stay that have more than both their neighbours. How high they are doesn’t matter.' : 'Those stay that have less than both their neighbours. How low they are doesn’t matter.', win: hills ? 'A small hill is a hill, too.' : 'A valley between two peaks is a valley, too.' });
      } },
    { id: 'rank', lv: [7, 9], say: 'The dots don’t say how big it is but which place it has when all stand in line.',
      draw(r, level) {
        const id = r.pick(['rankup', 'rankdown']), up = id === 'rankup', f = looks(r).filter(x => x !== 'count'), ex = [[f[0], r.shuffle(up ? [1, 3] : [1, 2, 3]), 'dots'], ['count', r.shuffle(r.pick(up ? [[1, 2, 4], [1, 3, 4], [2, 3, 4]] : [[1, 2, 4], [1, 3, 4], [1, 2, 3]])), 'dots'], [f[1], r.shuffle(up ? [2, 3] : [1, 2]), 'dots']];
        const q = nums(r, level === 7 ? 4 : 5, x => uniq(x) && does(id, x)); if (!q || Math.max(...q) - Math.min(...q) < q.length) return null;
        return P.build(r, { level, rule: id, ex, q, trap: up ? 'rankdown' : 'rankup', needs: true, why: `Each card says which place it has when all stand in line, the ${up ? 'lowest' : 'highest'} first.`, win: 'Now every card says its place in line.' });
      } },
    { id: 'kin', lv: [8, 9], say: 'The dots say how many of the same kind are there. What a number is worth doesn’t matter here.',
      draw(r, level) {
        const ok = x => new Set(x).size > 1 && new Set(x.map(v => x.filter(u => u === v).length)).size > 1, f = looks(r), like = r.shuffle(['rankup', 'rankdown']), ex = [0, 1].map(i => { const q = row(r, f[i], i ? r.pick([3, 4]) : 3, (x, s) => ok(x) && !differ('kin', like[i], x, s) && differ('kin', like[1 - i], x, s)); return q && q.concat('dots'); }); if (level === 8) { const q = row(r, 'shape', 4, ok); if (q) ex.splice(1, 0, q.concat('dots')); } if (ex.some(x => !x)) return null;
        const k = r.sample([1, 2, 3, 4, 5, 6, 7, 8, 9], 4), q = r.shuffle((level === 8 ? r.pick([[0, 0, 0, 1, 1], [0, 0, 1, 1, 1], [0, 0, 1, 1, 2], [0, 0, 0, 1, 2]]) : r.pick([[0, 0, 0, 1, 1, 2], [0, 0, 0, 0, 1, 1], [0, 0, 1, 1, 2, 3]])).map(i => k[i])); if (q[0] === q[1] && q[1] === q[2]) return null; const count = v => q.filter(x => x === v).length, v1 = q.find(v => count(v) !== v && count(v) > 1); if (!v1) return null; const n1 = count(v1);
        return P.build(r, { level, rule: 'kin', ex, q, trap: ['others', 'rankup', 'rankdown', 'nothing'], needs: true, why: `Each card says how many of its kind are in the row. There ${n1 > 1 ? 'are' : 'is'} ${word(n1)} times ${v1}, so ${v1} becomes ${n1}.`, win: 'Here the numbers are only names.' });
      } },
    { id: 'chief', lv: [8, 10], say: 'The first one is not part of the row: it says what happens to the others.',
      draw(r, level) {
        const id = r.pick(level === 8 ? ['chiefout', 'chiefkeep', 'chieffirst', 'chieftwice'] : ['chiefwalk', 'chiefback', 'chiefout', 'chieffirst', 'chiefdrop']), n = level === 10 ? 4 : r.pick([3, 4]), most = n - (/walk|back|keep|drop/.test(id) ? 1 : 0), ks = r.shuffle([1, most]), ex = ks.map(k => ['chief', [k].concat(r.sample([10, 11, 12, 13], n))]); if (level === 8 && most > 2) ex.splice(1, 0, ['chief', [r.range(2, most - 1)].concat(r.sample([10, 11, 12, 13], n))]);
        const m = r.pick([4, 5]), k = r.range(2, /walk|back|keep|drop/.test(id) ? m - 1 : m), q = [k].concat(r.sample([1, 2, 3, 4, 5, 6, 7, 8, 9].filter(x => x !== k), m)); if (id === 'chieffirst' && k === 1) return null;
        const how = { chiefwalk: `the first ${word(k)} of them go to the end`, chiefback: `the last ${word(k)} go to the front`, chiefout: `the ${N.nth(k)} of the others leaves`, chiefkeep: `only ${word(k)} of the others stay`, chieffirst: `the ${N.nth(k)} of the others goes first`, chieftwice: `the ${N.nth(k)} of the others comes twice`, chiefdrop: `${word(k)} of the others leave from the front` }[id];
        return P.build(r, { level, rule: id, ex, q, trap: { chiefwalk: ['chiefback', 'left', 'nofirst'], chiefback: ['chiefwalk', 'right', 'nofirst'], chiefout: ['nofirst'], chiefkeep: ['chiefdrop', 'nofirst'], chieffirst: ['left', 'nofirst'], chieftwice: ['nofirst', 'firsttwice'], chiefdrop: ['chiefkeep', 'nofirst'] }[id], needs: true, why: `The first card gives an order to the others. It is a ${k}: ${how}.`, win: 'The first one gives the orders.' });
      } },
    { id: 'walk', lv: [9, 10], say: 'Every card is two things. One of them stays, the other walks to the next card.',
      draw(r, level) {
        const id = level === 9 ? 'walkone' : r.pick(['walkone', 'walkoneback', 'halvesround']), twin = { walkone: 'walkten', walkoneback: 'walktenback' }[id], n = 3, fig = () => { const s = r.sample([1, 2, 3, 4], n), f = r.shuffle([1, 2, 3]); return s.map((x, i) => 10 * x + f[i]); }, ex = [['two', fig()], ['two', fig()]]; if (level === 9) ex.push(['two', fig()]); const goes = x => differ(id, 'halfup', x[1], S.two) ? differ(id, 'halfdown', x[1], S.two) ? 0 : -1 : 1; if (id !== 'halvesround' && new Set(ex.map(goes)).size < 2) return null;
        const a = r.sample([1, 2, 3, 4, 5, 6, 7, 8, 9], 2 * (level === 10 ? 4 : 3)), q = a.slice(0, a.length / 2).map((x, i) => 10 * x + a[a.length / 2 + i]), back = q.map((v, i) => 10 * Math.floor(q[q.length - 1 - i] / 10) + v % 10);
        const it = P.build(r, { level, rule: id, two: true, ex, q, also: twin ? [twin] : undefined, turned: back, trap: { walkone: 'right', walkoneback: 'left', halvesround: 'round' }[id], needs: true, why: `The shapes stay and the fillings ${id === 'halvesround' ? 'turn round' : id === 'walkone' ? 'walk one place on' : 'walk one place back'}. So one digit of every number stays, and the others ${id === 'halvesround' ? 'turn round' : 'walk'}.`, win: 'One half stays, the other half moves.' });
        return it;
      } },
    { id: 'switch', lv: [7, 9], say: 'Two rows do one thing, two do the opposite: something in the row says which.', law: { id: 'key' }, draw: (r, level) => fork(r, level, false) },
    { id: 'loud', lv: [10, 11], say: 'Two alike jump to the eye and decide nothing; how the row starts and ends decides.', law: { id: 'key', turned: true }, draw: (r, level) => fork(r, level, true) },
    { id: 'cancel', lv: [10, 12], say: 'Opposites side by side vanish, the row closes up, and those who meet then may vanish, too.',
      draw(r, level) {
        const hi = level === 12 ? r.pick([6, 7, 8]) : 9, scale = { lo: 1, hi, order: true }, no = x => x.every((v, i) => !i || v !== x[i - 1]), ok = (x, s) => { const v = val('cancel', x, s); return !!v && v.length > 0 && v.length < x.length && no(x); }, chain = (x, s) => ok(x, s) && differ('cancel', 'cancelonce', x, s), apart = (x, s) => ok(x, s) && differ('cancel', 'cancelany', x, s) && differ('cancel', 'cancelanyback', x, s), f = r.pick([['count', 'size'], ['count', 'fill']]).concat('count'), ex = some(r, f, [[5, apart], [5, chain]].concat(level === 10 ? [[r.pick([3, 4]), ok]] : [])); if (!ex) return null; if (!ex.some(e => e[0] === 'count')) return null;
        const pairOf = () => { const v = r.range(1, hi); return 2 * v === hi + 1 ? null : [v, hi + 1 - v]; }, a = pairOf(), b = pairOf(), rest = r.sample(Array.from({ length: hi }, (_, i) => i + 1), level === 10 ? 2 : 3); if (!a || !b) return null; const q = [a[0], b[0], b[1], a[1]]; if (r.chance(0.5)) q.splice(3, 0, ...[]); rest.forEach((v, i) => q.splice(i ? q.length : 0, 0, v)); if (!no(q) || !chain(q, scale) || val('cancel', q, scale).length < 2) return null;
        return P.build(r, { level, rule: 'cancel', ex, q, strip: [1, hi], trap: 'cancelonce', needs: true, why: `Two opposites side by side vanish, like small and big. The row closes up, and new neighbours can vanish, too.`, win: 'One pair after the other is gone.' });
      } },
    { id: 'cup', lv: [10, 12], say: 'It is a cup, two by two: the second best can be out after the first round.',
      draw(r, level) {
        const p = ok => { for (let i = 0; i < 60; i++) { const x = r.shuffle([1, 2, 3, 4]); if (ok(x)) return x; } return null; }, two = x => !differ('cup', 'besttwo', x, S.count), pair = x => !differ('cup', 'halfbest', x, S.count), rows = [p(x => two(x) && !pair(x)), p(x => pair(x) && !two(x))]; if (r.chance(0.5)) rows.reverse(); if (level === 10) rows.splice(1, 0, p(x => !two(x) && !pair(x))); if (rows.some(x => !x)) return null;
        const q = nums(r, 4, x => uniq(x) && differ('cup', 'besttwo', x) && differ('cup', 'halfbest', x)); if (!q) return null;
        return P.build(r, { level, rule: 'cup', ex: rows.map(x => ['count', x]), q, trap: r.shuffle(['besttwo', 'halfbest']), needs: true, why: 'A cup: first against second, third against fourth, then the two winners. Those two stay, the winner first.', win: 'The second best was out after round one.' });
      } },
    { id: 'path', lv: [11, 12], say: 'The numbers are not amounts, they are seats: each one sends you to the next.',
      draw(r, level) {
        const good = (x, least) => { const v = val('path', x, {}); return v && v.length >= least && v.length < x.length ? v : null; }, back = x => { const v = good(x, 3); return v && x[2] === 3 && v.length === 3 ? v : null; }, ex = [row(r, 'count', 4, x => good(x, 3)), row(r, 'count', r.pick([4, 5]), x => good(x, 3)), row(r, 'count', 4, back)]; if (ex.some(x => !x) || new Set(ex.map(e => String(e[1]))).size < ex.length) return null;
        const n = level === 11 ? 5 : 6, q = nums(r, n, x => { const v = good(x, level === 11 ? 3 : 4); return !!v && x.filter((y, i) => y === i + 1).length > 1; }, n); if (!q) return null; const v = val('path', q, {}), way = x => { const l = [0]; while (x[l[l.length - 1]] - 1 !== l[l.length - 1]) l.push(x[l[l.length - 1]] - 1); return l.slice(0, 3).join(); }; if (ex.some(e => way(e[1]) === way(q))) return null;
        return P.build(r, { level, rule: 'path', ex, q, trap: ['own', 'once'], needs: true, why: `Start on the left. Each number says which seat is next: ${v.slice(0, -1).join(', ')}. The last one names its own seat.`, win: 'Don’t ask me, ask the one over there.' });
      } }
  ]);

  /* ---------- one thing decides ---------- */
  const DO = { round: 'the row is turned round', nofirst: 'the first one leaves', nolast: 'the last one leaves', nomid: 'the one in the middle leaves', midtwice: 'the one in the middle comes twice', firsttwice: 'the first one comes twice', lasttwice: 'the last one comes twice', ends: 'the first and the last swap', left: 'the first goes to the end', right: 'the last goes to the front', topfront: 'the highest goes to the front' };
  const IF = { ends: ['If both ends are alike', 'The two ends tell what to do.'], twins: ['If two alike stand side by side', 'The twins tell what to do.'], fall: ['If the first is higher than the last', 'First and last tell what to do.'], front: ['If the highest stands first', 'The first place tells what to do.'] };
  function fork(r, level, loud) {
    const quiet = loud ? r.pick(['fall', 'front']) : r.pick(level === 7 ? ['ends', 'twins'] : ['ends', 'twins', 'fall', 'front']), noise = loud ? r.pick(['ends', 'twins'].filter(x => !(quiet === 'fall' && x === 'ends'))) : null, [a, b] = loud ? r.sample(['round', 'left', 'right', 'ends', 'topfront'], 2) : r.shuffle(r.pick([['nomid', 'midtwice'], ['nofirst', 'firsttwice'], ['nolast', 'lasttwice']])), order = loud || quiet === 'fall' || quiet === 'front', f = order ? r.shuffle(['size', 'count', 'fill', 'count']) : r.shuffle(['shape', 'shape', 'fill', 'size']);
    const middle = !loud && /mid/.test(a + b), len = i => loud ? i === 1 || i === 2 ? r.pick([3, 4]) : 4 : middle ? 3 : [3, 4][lengths[i]], lengths = r.pick([[0, 0, 1, 1], [1, 1, 0, 0], [0, 1, 1, 0], [1, 0, 0, 1]]), ask = P.ASK[quiet][1], hear = noise && P.ASK[noise][1], id = `if_${quiet}_${a}_${b}`, acts = (k, x, s) => { const v = R[k].f(x, s); return !!v && !TR.same(v.map(t => t[0]), x); }, plan = loud ? [[1, 1], [0, 0], [1, 0], [0, 1]] : r.pick([[[1], [0], [0], [1]], [[1], [0], [1], [0]]]);
    const fits = (x, s, [c, d]) => { const v = ask(x, s); return v !== null && +v === c && (!loud || +hear(x, s) === d) && acts(c ? a : b, x, s) && (!loud || differ(a, b, x, s)) && new Set(x).size > 1; }, ex = plan.map((p, i) => row(r, f[i], len(i), (x, s) => fits(x, s, p))); if (!loud && !middle) { const by = c => plan.map((p, i) => p[0] === c ? len(i) : 0).filter(Boolean); if (new Set(by(1)).size < 2 || new Set(by(0)).size < 2) return null; }
    if (ex.some(x => !x)) return null;
    const want = loud ? r.pick([[1, 0], [0, 1]]) : [0], q = nums(r, loud ? 5 : middle ? 3 : level === 7 ? 4 : 5, x => { const s = { lo: 1, hi: 9, order: true, num: true }; return fits(x, s, want) && (loud || new Set(x).size > 1); }); if (!q) return null; const c = want[0];
    return P.build(r, { level, rule: id, fork: true, ex, q, trap: loud ? `if_${noise}_${a}_${b}` : a, needs: true, law: { holds: [1, 0, loud ? 0 : 1, 0], breaks: loud ? { 1: 'Two rows do the same.', 2: 'All cards stay in the row.', 3: 'No lamp here.' } : { 1: 'Two rows do the same.', 3: 'No lamp here.' } }, why: `${IF[quiet][0]}, ${DO[a]}. If not, ${DO[b]}.`, win: IF[quiet][1] });
  }

  /* ---------- how the screen works ---------- */
  P.controls = () => { const it = P.build(TR.rng('carry controls'), { rule: 'round', ex: [['size', [1, 2, 3]], ['fill', [2, 3, 1]]], q: [4, 7, 2], why: 'Every row is turned round.', win: 'Turned round, card by card.', ask: 'Each row was turned round. Turn the numbers round, too.' }); return Object.assign(it, { guide: [{ say: 'Each row was turned round. Do that to 4 7 2: lay the 2 first.', at: 'd2' }, { say: 'Then the 7.', at: 'd7' }, { say: 'And the 4.', at: 'd4' }, { say: 'Now tap Check.', at: 'main' }] }); };
})();
