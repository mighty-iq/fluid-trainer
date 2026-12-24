/* The bang: the eight maps against the contract, against a second program that measures the ways without walking them, and with a bang in every room there is.
   node tests/vbang.test.mjs      Every check is also run on a spoiled copy and has to notice it. */
import { createHash } from 'node:crypto'; import { load, ok, end } from './load.mjs';
const T = load(), P = T.places.vbang, KEYS = Array.from({ length: 8 }, (_, i) => 'v' + (i + 1)), items = () => KEYS.map(k => T.scripted('vbang', k)), words = s => s.trim().split(/\s+/).length, name = t => 'ABCDEFG'[t[1]] + (t[0] + 1);
const DIGEST = 'dba8514a27afd0171ee540ba', all2 = d => d.map.flatMap((row, r) => [...row].map((ch, c) => [r, c, ch])), rooms = d => all2(d).filter(t => t[2] !== '#').map(t => t.slice(0, 2)), empty = d => all2(d).filter(t => t[2] === '.').map(t => t.slice(0, 2)), posts = d => all2(d).filter(t => t[2] === 'P').map(t => t.slice(0, 2));

/* ---------- the second program: all ways between all rooms at once, shortened until nothing gets shorter. near(a, b): are the two rooms joined? ---------- */
const side = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) === 1, corner = (a, b) => Math.max(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1])) === 1;
function ways(R, near = side) {
  const D = R.map(a => R.map(b => T.same(a, b) ? 0 : near(a, b) ? 1 : 99)); for (const k in R) for (const i in R) for (const j in R) if (D[i][k] + D[k][j] < D[i][j]) D[i][j] = D[i][k] + D[k][j];
  return (a, b) => D[R.findIndex(x => T.same(x, a))][R.findIndex(x => T.same(x, b))];
}
const show = (d, t, w = ways(rooms(d))) => { const a = posts(d).map(p => w(p, t)); return a.map(x => x - Math.min(...a)); }, fit = (d, list = empty(d), w = ways(rooms(d))) => list.filter(t => T.same(show(d, t, w), d.shows));
/** The rooms from which post i hears it as much later than post z as the numbers say. */
const pair = (d, i, z = d.shows.indexOf(0)) => { const w = ways(rooms(d)); return empty(d).filter(t => w(posts(d)[i], t) - w(posts(d)[z], t) === d.shows[i] - d.shows[z]); };

const CHECK = {
  'the contract'(all) { return all.flatMap((it, i) => T.lint(it).map(b => KEYS[i] + ': ' + b).concat(T.same(T.remake(it.recipe), it) ? [] : [KEYS[i] + ' does not come back from its recipe'], it.retry ? [KEYS[i] + ' has a second try'] : [], P.how.split(/(?<=\.)\s/).length === 2 ? [] : ['how'])); },
  'of all rooms one is right, and it is the answer'(all) { return all.flatMap((it, i) => { const d = it.data, f = fit(d), said = all2(d).map(t => t.slice(0, 2)).filter(t => P.judge(it, t).right); return [!T.same(f, [it.answer]) && 'the numbers fit ' + f.map(name), !T.same(said, f) && 'judge says ' + said.map(name), 1 / empty(d).length > 0.25 && 'luck'].filter(Boolean).map(x => KEYS[i] + ': ' + x); }); },
  'the numbers begin with +0, the sound reaches every room, and no room with a post would fit as well'(all) { return all.flatMap((it, i) => { const d = it.data, w = ways(rooms(d)); return [Math.min(...d.shows) !== 0 || d.shows.length !== posts(d).length ? 'numbers' : '', rooms(d).some(t => w(t, it.answer) > 50) ? 'a room without a way' : '', fit(d, posts(d)).length ? 'also ' + fit(d, posts(d)).map(name) : ''].filter(Boolean).map(x => KEYS[i] + ': ' + x); }); },
  'who sends the sound through the rock lands in another empty room'(all) { return all.flatMap((it, i) => { const d = it.data; if (!d.map.join('').includes('#')) return []; const R = all2(d).map(t => t.slice(0, 2)), f = fit(d, R, ways(R)); return f.length === 1 && empty(d).some(t => T.same(t, f[0])) && !T.same(f[0], it.answer) ? [] : [`${KEYS[i]}: ${f.map(name)}`]; }); },
  'the picture joins rooms side by side and nothing else'(all) {      // no opening at a corner, none into the rock: the only ways the sound has are the ones that can be seen
    return all.flatMap((it, i) => { const d = it.data, svg = P.plate(it, P.start(it), { w: 336, h: 300 }), box = (cls, s = svg) => [...s.matchAll(new RegExp(`class="${cls}" x="([\\d.]+)" y="([\\d.]+)" width="([\\d.]+)" height="([\\d.]+)"`, 'g'))].map(m => m.slice(1).map(Number)), wall = box('vbang-wall'), door = box('vbang-door'), touch = (a, b) => a[0] <= b[0] + b[2] && b[0] <= a[0] + a[2] && a[1] <= b[1] + b[3] && b[1] <= a[1] + a[3];
      const R = rooms(d), want = R.flatMap((a, k) => R.slice(k + 1).filter(b => side(a, b)).map(b => name(a) + name(b))).sort(), seen = door.map(q => wall.map((x, k) => touch(q, x) ? name(R[k]) : '').join('')).sort(); return wall.length === R.length && T.same(seen, want) ? [] : [`${KEYS[i]}: ${seen.filter(x => !want.includes(x))}`]; });
  },
  'the two clues of the solution cross in one room'(all) {
    return all.flatMap((it, i) => { const d = it.data, t = P.tell(it), z = d.shows.indexOf(0), last = t.steps[d.by.length - 1].show, at = cls => [...last.matchAll(/<g transform="translate\(([\d.]+) ([\d.]+)\)"[^>]*>((?:(?!<g transform)[\s\S])*?)<\/g>/g)].filter(m => m[3].includes(cls)).length, sets = d.by.map(k => pair(d, k)), both = sets.reduce((a, b) => a.filter(x => b.some(y => T.same(x, y))));
      return [!T.same(both, [it.answer]) && 'they cross in ' + both.map(name), d.by.length !== posts(d).length - 1 || d.by.includes(z) ? 'a post is missing' : '', at('vbang-one') !== sets[0].length || (sets[1] && at('vbang-two') !== sets[1].length) ? `marks ${at('vbang-one')} ${at('vbang-two')}` : '', t.steps.length !== d.by.length + 1 || !/vbang-post[^"]* ok/.test(t.steps[d.by.length].show) ? 'steps' : ''].filter(Boolean).map(x => KEYS[i] + ': ' + x); });
  },
  'every sentence is true'(all) {
    return all.flatMap((it, i) => { const d = it.data, C = claims(KEYS[i], d, it.answer), bad = Object.entries(C).filter(([, v]) => v !== true).map(([k]) => `${KEYS[i]}: not true: ${k}`), w = ways(rooms(d)); if (Object.keys(C).join(' ') !== d.why) bad.push(`${KEYS[i]}: sentences without a check: ${d.why}`);
      const key = P.tools(it, P.start(it), { w: 336, h: 44 }), n = Math.max(...d.shows); if (!key.includes(`>+${n}<`) || !key.includes(`heard it ${n} seconds after the first ear`)) bad.push(KEYS[i] + ': the key');
      for (const t of empty(d)) { const say = P.run(it, t).say, got = show(d, t), m = /^From there one ear would show \+(\d+), not \+(\d+)\.$/.exec(say), sound = posts(d).map(p => w(p, t)); if (T.same(got, d.shows) ? say !== 'From there every ear shows just these numbers.' : !m || !got.some((x, k) => x === +m[1] && d.shows[k] === +m[2] && m[1] !== m[2])) bad.push(`${KEYS[i]} ${name(t)}: ${say}`);
        const said = /the sound reaches (.*) seconds\./.exec(P.words(it, { at: t, done: true })); if (!said || !T.same([...said[1].matchAll(/([A-G]\d) after (\d+)/g)].map(x => [x[1], +x[2]]), posts(d).map((p, k) => [name(p), sound[k]]))) bad.push(`${KEYS[i]} ${name(t)}: words`); }
      return bad; });
  },
  'who does not measure gets at most half of them'(all) {
    const best = (l, f) => { const m = Math.min(...l.map(f)); return l.filter(t => f(t) === m); }, sum = a => a.reduce((s, x) => s + x, 0);
    const LAZY = { 'nearest to the posts with +0': (d, w) => best(empty(d), t => sum(posts(d).map((p, k) => d.shows[k] ? 0 : w(p, t)))), 'furthest from the biggest number': (d, w) => best(empty(d), t => -w(posts(d)[d.shows.indexOf(Math.max(...d.shows))], t)), 'takes +n for the way from the bang': (d, w) => best(empty(d), t => sum(posts(d).map((p, k) => Math.abs(w(p, t) - d.shows[k])))), 'looks at two posts only': d => pair(d, d.by[0]), 'the middle of the map': d => best(empty(d), t => Math.abs(t[0] - (d.map.length - 1) / 2) + Math.abs(t[1] - (d.map[0].length - 1) / 2)) };
    return Object.entries(LAZY).map(([k, f]) => [k, all.reduce((s, it) => { const a = f(it.data, ways(rooms(it.data))); return s + (a.some(t => T.same(t, it.answer)) ? 1 / a.length : 0); }, 0)]).filter(([, s]) => s > 4).map(([k, s]) => `${k}: ${s.toFixed(1)} of 8`);
  },
  'the picture on the first page is none of the eight'(all) { const c = P.cover(), of = s => [...s.matchAll(/translate\(([^)]*)\)/g)].map(m => m[1]).join(); return (/^<svg[^>]*viewBox/.test(c) && !/data-do|\+\d/.test(c) ? [] : ['no picture']).concat(all.flatMap((it, i) => [P.start(it), P.fill(it, it.answer)].some(w => of(P.plate(it, w, { w: 336, h: 300 })) === of(c)) ? [KEYS[i]] : [])); },
  'a second Enter on the chosen room is Here, and only there'(all) { return all.flatMap((it, i) => { const a = 'c' + it.answer.join('_'), w = P.tap(it, P.start(it), a), at = (work, id) => P.keys(it, work, id).Enter; return at(w, a) === 'main' && !at(w, 'c9_9') && !at(w, null) && !at(P.start(it), a) && !at({ ...w, no: true }, a) ? [] : [KEYS[i]]; }); },
  'the eight puzzles are the ones that were given out'(all) { const h = createHash('sha256').update(JSON.stringify(all)).digest('hex').slice(0, 24); return h === DIGEST ? [] : [`the digest is ${h}`]; }
};
/** What the sentences say, one by one. */
function claims(k, d, a) {
  const w = ways(rooms(d)), p = posts(d), s = d.shows, later = (t, i, j) => w(p[i], t) - w(p[j], t), zeros = p.filter((_, i) => s[i] === 0), equal = empty(d).filter(t => w(zeros[0], t) === w(zeros[1] || zeros[0], t)), column = c => empty(d).filter(t => t[1] === c), only = (l, f) => T.same(l.filter(f), [a]), cut = row => { const R = rooms(d).filter(t => t[0] !== row || p.some(q => T.same(q, t))); return ways(R); };
  return {
    v1: () => ({ 'From the middle both ears would hear it together.': later([0, 3], 0, 1) === 0 && w([0, 3], p[0]) === 3 && d.map[0].length === 7, 'One room nearer to the left ear, and that one is two seconds ahead.': T.same(a, [0, 2]) && later(a, 1, 0) === 2 }),
    v2: () => ({ 'Two ears heard it together, so it was in the column between them.': zeros.length === 2 && T.same(equal, column(2)) && zeros[0][1] === 1 && zeros[1][1] === 3 && column(2).length === 3, 'Only from its top room is the third ear two seconds later.': a[0] === 0 && only(equal, t => later(t, 2, 0) === 2) }),
    v3: () => ({ 'Six rooms are equally far from the two ears with +0.': zeros.length === 2 && equal.length === 6, 'Only from the bottom left corner is the third ear two seconds later.': T.same(a, [d.map.length - 1, 0]) && only(equal, t => later(t, 1, 0) === 2) }),
    v4: () => ({ 'Two ears four rooms apart heard it four seconds apart, so it was in the right column.': w(p[1], p[2]) === 4 && s[1] - s[2] === 4 && T.same(pair(d, 1, 2), column(4)), 'Only its top room gives the +1.': a[0] === 0 && only(column(4), t => T.same(show(d, t), s)) }),
    v5: () => ({ 'The upper ears are four rooms and four seconds apart, so it was below the right one, halfway to the lowest ear.': p[0][0] === 0 && p[1][0] === 0 && p[2][0] === 4 && w(p[0], p[1]) === 4 && s[0] - s[1] === 4 && T.same(pair(d, 0, 1), column(p[1][1])) && a[1] === p[1][1] && w(a, p[1]) === w(a, p[2]) && w(a, p[1]) + w(a, p[2]) === w(p[1], p[2]) }),
    v6: () => ({ 'Straight up the top ear is only three rooms away, but the sound has to go round the rock: five.': p[0][1] === a[1] && a[0] - p[0][0] === 3 && w(p[0], a) === 5 && Array.from({ length: 2 }, (_, i) => d.map[p[0][0] + 1 + i][a[1]]).includes('#'), 'So it hears it last.': p.slice(1).every(q => w(q, a) < w(p[0], a)) }),
    v7: () => ({ 'The sound goes round the rock both ways: over the top seven rooms to one ear, through the bottom six to the other.': w(p[0], a) === 7 && w(p[1], a) === 6 && cut(4)(p[0], a) === 7 && cut(0)(p[0], a) > 7 && cut(0)(p[1], a) === 6 && cut(4)(p[1], a) > 6 }),
    v8: () => ({ 'Two rooms lie next to both of the first ears.': zeros.length === 2 && empty(d).filter(t => zeros.every(q => side(q, t))).length === 2, 'From one the third ear is two seconds later, from the other four.': T.same(empty(d).filter(t => zeros.every(q => side(q, t))).map(t => later(t, 0, 1)).sort(), [2, 4]) && zeros.every(q => side(q, a)) })
  }[k]();
}

/* ---------- run them, then spoil something and see whether each one notices ---------- */
const all = items(); for (const [k, f] of Object.entries(CHECK)) { const bad = f(all); ok(!bad.length, k + ': ' + bad.slice(0, 3).join(' | ')); }
for (const [i, it] of all.entries()) { const d = it.data; console.log(`  ${KEYS[i]} ${name(it.answer)}: posts show ${d.shows.map(x => '+' + x).join(' ')}; ${empty(d).length} rooms, luck 1 in ${empty(d).length}; clues leave ${d.by.map(k => pair(d, k).length).join(' and ')}; who goes round corners finds ${fit(d, empty(d), ways(rooms(d), corner)).map(name).join() || 'nothing'}`); }
const spoil = (k, f) => { const c = items(); f(c[k - 1]); return c; }, swap = (o, k, g) => { const f = o[k]; o[k] = g(f); return [items(), () => { o[k] = f; }]; }, SPOILED = {
  'the contract': () => spoil(1, it => { it.ask = 'x'.repeat(90); }),
  'of all rooms one is right, and it is the answer': () => spoil(2, it => { it.data.map = ['.P.P', '....', '....']; it.data.shows = [0, 0]; it.data.by = [1]; }),
  'the numbers begin with +0, the sound reaches every room, and no room with a post would fit as well': () => spoil(6, it => { it.data.map[1] = '#####'; }),
  'who sends the sound through the rock lands in another empty room': () => spoil(6, it => { it.data.map[1] = '.#...'; it.data.shows = [1, 2, 0]; }),
  'the picture joins rooms side by side and nothing else': () => swap(P, 'plate', f => (it, w, b) => f(it, w, b).replace(/<rect class="vbang-door"[^>]*>/, '')),
  'the two clues of the solution cross in one room': () => spoil(3, it => { it.data.by = [2]; }),
  'every sentence is true': () => spoil(3, it => { it.data.why = it.data.why.replace('Six', 'Five'); }),
  'who does not measure gets at most half of them': () => items().map(() => T.scripted('vbang', 'v2')),
  'the picture on the first page is none of the eight': () => swap(P, 'cover', () => () => P.plate(items()[0], { at: null, done: false }, { w: 336, h: 300 }).replace(/^[\s\S]*?(<svg[\s\S]*<\/svg>)[\s\S]*$/, '$1')),
  'a second Enter on the chosen room is Here, and only there': () => swap(P, 'keys', f => (it, w, now) => ({ ...f(it, w, now), Enter: now ? 'main' : undefined })),
  'the eight puzzles are the ones that were given out': () => spoil(7, it => { it.data.shows[0] = 5; })
};
for (const k of Object.keys(CHECK)) { const s = SPOILED[k](), undo = typeof s[1] === 'function' ? s[1] : null; let n; try { n = CHECK[k](undo ? s[0] : s).length; } catch (e) { n = 1; } if (undo) undo(); ok(n > 0, 'spoiled on purpose, and this check did not notice: ' + k); }
end('vbang');
