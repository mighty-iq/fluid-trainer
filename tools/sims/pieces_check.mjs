/* What the ideas that are kept back can and can't tell (docs/dev/CONTRACTS-M4.md §8, docs/dev/WHAT-WE-WILL-SAY.md §3), and the calculation that will be done with real files.
   node tools/sims/pieces_check.mjs [seasons, default 100] > docs/dev/receipts/pieces_check.txt     some minutes; exit 1 if the plan's needs aren't met
   In steps on a busy machine, with the same result: node tools/sims/pieces_check.mjs 100 --play /tmp/seasons.json stops after eight minutes and goes on when it is called again (exit 2 until it is done), then --from /tmp/seasons.json > docs/dev/receipts/pieces_check.txt
   node tools/sims/pieces_check.mjs --files a.txt b.txt …     reads files people have shared (js/engine/pool.js) and says what the rule says
   node tools/sims/pieces_check.mjs --list     the kept-back ideas with their heights, as JSON (for season_check.py)

   Seasons are played on the app's own engine by made-up players (tests/kept_player.mjs): who gets which pair, at which height, what the app expected. Then the answers of many pools are drawn from them, every pool with its own hard and easy ideas, the same for all its players.
   Assumed until files exist: people differ by 1.2 logits, ideas of one height by 0.5, a person in one idea by 0.4, single puzzles by 0.62, what a new idea costs by three tenths from person to person. */
import fs from 'node:fs'; import { load } from '../../tests/load.mjs'; import { season, gauss } from '../../tests/kept_player.mjs';
const TR = load(['tests/fake_places.js']), P = TR.params, H = P.held_pieces, W = H.read, args = process.argv.slice(2), sum = l => l.reduce((a, b) => a + b, 0), mean = l => l.length ? sum(l) / l.length : NaN, isStory = k => !!TR.type(k.split('/')[0]).case;

/* ---------- the calculation ---------- */
/** The middle 95 of 100 of a t distribution end here. */
const T95 = {}; function t95(v) {
  if (T95[v]) return T95[v]; const area = t => { const n = 400, h = t / n, f = x => (1 + x * x / v) ** (-(v + 1) / 2); let s = f(0) + f(t); for (let i = 1; i < n; i++) s += f(i * h) * (i % 2 ? 4 : 2); return s * h / 3; }, whole = area(60) + (v < 6 ? 60 ** -v * v ** ((v + 1) / 2) / v : 0); let a = 0, b = 60; for (let i = 0; i < 50; i++) { const m = (a + b) / 2; if (area(m) / whole < 0.95) a = m; else b = m; } return T95[v] = (a + b) / 2;
}
const range = (d, se, v) => ({ d, lo: d - t95(v) * se, hi: d + t95(v) * se });
/** Every idea is one vote, because the ideas are a sample, too: with more files alone the answer never gets surer than so many ideas allow.
    list: [[idea, difference], …]. Ideas with few pairs weigh less; how much ideas differ by nature is read from the differences between them (Paule and Mandel), and the range from how well they agree (Hartung and Knapp). Null with fewer than three ideas. */
export function byIdeas(list) {
  const g = {}; for (const [k, d] of list) (g[k] = g[k] || []).push(d); const I = Object.values(g).filter(l => l.length >= W.pairs_per_idea); if (I.length < 3) return null; const k = I.length, m = I.map(mean), within = Math.max(1e-6, sum(I.map((l, i) => sum(l.map(x => (x - m[i]) ** 2)))) / Math.max(1, sum(I.map(l => l.length - 1)))), v = I.map(l => within / l.length);
  const at = T => { const w = v.map(x => 1 / (T + x)), d = sum(w.map((x, i) => x * m[i])) / sum(w); return { q: sum(w.map((x, i) => x * (m[i] - d) ** 2)), d, w: sum(w) }; }; let lo = 0, hi = 1, T = 0; if (at(0).q > k - 1) { for (let i = 0; i < 40; i++) { T = (lo + hi) / 2; if (at(T).q > k - 1) lo = T; else hi = T; } } const x = at(T); return Object.assign(range(x.d, Math.sqrt(Math.max(1, x.q / (k - 1)) / x.w), k - 1), { ideas: k, pairs: list.length, apart: Math.sqrt(T) });
}
/** One number per person, the usual way. */
export function byPeople(l) { if (l.length < 3) return null; const d = mean(l); return Object.assign(range(d, Math.sqrt(sum(l.map(x => (x - d) ** 2)) / (l.length - 1) / l.length), l.length - 1), { people: l.length }); }
const Y = { '+': 1, '-': 0, o: 0, x: 0 }, clear = m => m === '+' || m === '-';
/** The pairs of a file as differences, kept-back one less its partner, each against what the app expected: twice. o (skipped, or first solved with help) and x ("My rule fits too") are wrong the first time; the second time a pair with one of them in either half is left out. */
const pairsOf = (f, what) => Object.entries(f[what] || {}).filter(([, x]) => x.new in Y && x.known in Y).map(([k, x]) => { const [a, b] = x.expected || [0, 0], d = Y[x.new] - a - Y[x.known] + b; return [k, d, clear(x.new) && clear(x.known) ? d : null]; });
/** Trained ideas in one file: first tries at an idea met for the first time less those at one met before, each against what was expected. Null with few tries. */
const trainedOf = f => { const s = { new: [0, 0, 0], known: [0, 0, 0] }; for (const t of Object.values(f.ideas || {})) for (const k in s) t[k].forEach((x, i) => { s[k][i] += x; }); return Math.min(s.new[0], s.known[0]) < W.tries_per_file ? null : (s.new[1] - s.new[2]) / s.new[0] - (s.known[1] - s.known[2]) / s.known[0]; };
/** What the rule of WHAT-WE-WILL-SAY.md §3 says about files: [{ pieces, stories, ideas }, …]. what: 'pieces' or 'stories'; for stories there is no second opinion.
    → { say: 'costs' | 'hardly' | 'odd' | 'can’t tell', first, second: the pairs, counted both ways, trained: the second opinion, size: what a new idea costs, no more than the smallest of the three carries, files } */
export function verdict(files, what) {
  what = what || 'pieces'; const own = files.map(f => pairsOf(f, what)).filter(l => l.length >= W.pairs_per_file), all = own.flat(), a = byIdeas(all.map(x => [x[0], x[1]])), b = byIdeas(all.filter(x => x[2] !== null).map(x => [x[0], x[2]])), ideas = what === 'pieces', t = ideas ? byPeople(files.map(f => f.trained !== undefined ? f.trained : trainedOf(f)).filter(x => x !== null)) : null, both = f => !!a && !!b && f(a) && f(b), worse = both(x => x.hi < 0);
  const costs = worse && (!ideas || !!t && t.hi < -W.costs_trained), little = both(x => x.lo > -W.little) && (!ideas || !!t && t.lo > -W.little_trained), odd = both(x => x.lo > 0) || ideas && worse && !!t && t.hi >= 0;
  return { say: costs ? 'costs' : odd ? 'odd' : little ? 'hardly' : 'can’t tell', size: costs ? [a, b, t].filter(Boolean).sort((x, y) => y.d - x.d)[0] : null, first: a, second: b, trained: t, files: own.length };
}
/** One file a person: of several with the same code the one with the most rounds, however they are listed. */
export const latest = files => { const by = new Map(); for (const f of files) if (!by.has(f.code) || f.rounds > by.get(f.code).rounds) by.set(f.code, f); return [...by.values()]; };

/* ---------- run as a program ---------- */
const HOME = TR.registry.filter(t => !t.case && TR.places[t.place] && !P.draw.list.includes(t.kind)).flatMap(t => TR.places[t.place].ideas.filter(i => i.held && !i.spare).map(i => [t.id, i.id, ...i.lv]));
const pct = x => (100 * x).toFixed(0), one = x => (100 * x).toFixed(1), signed = x => (x >= 0 ? '+' : '−') + Math.abs(100 * x).toFixed(1), med = l => l.slice().sort((a, b) => a - b)[l.length >> 1];
/** A season, cut down to what is asked below. */
function play(i, week, price) {
  const g = 1.2 * gauss(TR.rng('person' + i)), o = season(TR, { seed: 'c' + i, world: 'c' + i, week, rounds: LAST, ability: g, price }), log = o.log, at = new Map(o.steps.map((s, i) => [s, i])), S = q => (q.first ? 1 : 0) - q.expected, halves = {}, d = { dealt: [], last: [], three: [], fresh: [] }, late = []; for (const x of o.steps) if (x.step.pair) (halves[x.step.pair] = halves[x.step.pair] || {})[x.step.look !== undefined ? 'new' : 'known'] = x;
  const both = Object.entries(halves).filter(([, p]) => p.new && p.known), short = x => ({ round: x.round, level: x.level, core: x.core, type: x.step.type, idea: x.idea, exp: x.step.exp });
  for (const [k, p] of both) if (!isStory(k)) {      // the kept-back idea against each partner one could think of
    const i = at.get(p.new), me = S(log[i]), old = o.steps.slice(0, i).map((s, j) => [s, log[j]]).filter(([s, q]) => q.type === log[i].type && q.role === 'practice'), before = old.filter(([, q]) => q.first !== null && q.level === log[i].level && !(q.law && !q.law.open)), of = l => mean(l.map(([, q]) => S(q))), f = before.filter(([s]) => s.isNew);
    d.dealt.push(me - S(log[at.get(p.known)])); if (before.length) { d.last.push(me - of(before.slice(-1))); d.three.push(me - of(before.slice(-3))); } if (f.length) d.fresh.push(me - of(f.slice(-2))); const l = old.filter(([s]) => s.level === p.new.level).slice(-3); if (l.length) late.push(mean(l.map(([s]) => s.isNew ? 1 : 0)));
  }
  return { g, trained: trainedOf(TR.pool.read(TR.pool.make(o.S, log, [], { ai: false }))), pairs: both.map(([k, p]) => ({ k, round: Math.max(p.new.round, p.known.round), new: short(p.new), known: short(p.known) })), partners: Object.fromEntries(Object.entries(d).map(([k, l]) => [k, l.length ? mean(l) : null])), late };
}
const LAST = 300, chance = (core, slip) => 0.03 + (0.97 - slip) * TR.sig(core);
/** How many of 100 puzzles a price in logits is, at the heights where the pairs come. */
const gap = (plain, price) => { const x = TR.rng('gap'); return mean(plain.flatMap(q => q.pairs.filter(p => !isStory(p.k)).map(p => { const z = 0.5 * gauss(x) + 0.4 * gauss(x) + 0.62 * gauss(x); return chance(p.known.core + z + price, 0.06) - chance(p.known.core + z, 0.06); }))); };
function seasons(n, file) {
  TR.fake.kept(); TR.fake.quick(); TR.fake.visitors(); TR.composer.lessonsBuilt = 3; TR.fake.sealed(); const A = file && fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : { PRICE: 0, plain: [], slow: [], costly: [], mild: [] }, stop = file ? Date.now() + 480000 : Infinity;
  const more = (name, n, week, price) => { while (A[name].length < n) { if (Date.now() > stop) { fs.writeFileSync(file, JSON.stringify(A)); console.log(`${A.plain.length + A.slow.length + A.costly.length + A.mild.length} seasons so far. Call it again.`); process.exit(2); } A[name].push(play(A[name].length, week, price)); } }; more('plain', n, 24, 0); more('slow', n >> 1, 12, 0);
  let lo = 0, hi = 2; for (let i = 0; i < 20; i++) { const m = (lo + hi) / 2; if (gap(A.plain, m) < 0.1) lo = m; else hi = m; } A.PRICE = Math.round(100 * lo) / 100; more('costly', n, 24, A.PRICE); more('mild', n >> 1, 24, A.PRICE / 2); return A;
}
function main() {
  const flag = f => args.includes(f) ? args[args.indexOf(f) + 1] : null, A = flag('--from') ? JSON.parse(fs.readFileSync(flag('--from'), 'utf8')) : seasons(+args[0] || 100, flag('--play')), { PRICE, plain, slow, costly, mild } = A, n = plain.length; if (flag('--play')) { fs.writeFileSync(flag('--play'), JSON.stringify(A)); process.exit(0); }
  const FAILS = [], want = (name, x, lo, hi) => { const ok = x >= lo && x <= hi; console.log(`      ${ok ? 'ok  ' : 'FAIL'} ${name}: ${x.toFixed(2)} (the plan needs ${lo.toFixed(2)} to ${hi.toFixed(2)})`); if (!ok) FAILS.push(name); }, r = TR.rng('pieces');

  /* 1 */
  const got = (l, story, round) => med(l.map(x => x.pairs.filter(p => isStory(p.k) === story && p.round <= round).length));
  console.log(`1. What a player gets, ${n} seasons at 24 rounds a week and ${slow.length} at 12: ${H.count} ideas are kept back outside the draw, each with a partner this player knows`);
  for (const [name, l] of [['24 a week', plain], ['12 a week', slow]]) console.log(`      ${name}: ideas met with their partner by rounds 160, 200, 250, 300: ${[160, 200, 250, 300].map(x => got(l, false, x)).join(', ')}; stories ${[160, 200, 250, 300].map(x => got(l, true, x)).join(', ')} of ${P.case.held_settings_cases}`);
  { const by = plain.slice().sort((a, b) => a.g - b.g), k = Math.floor(n / 3), part = [by.slice(0, k), by.slice(k, 2 * k), by.slice(2 * k)]; console.log(`      weak, middle and strong players by round 300: ${part.map(l => got(l, false, 300)).join(', ')}`); const share = {}; for (const x of plain) for (const p of x.pairs) if (!isStory(p.k)) share[p.k] = (share[p.k] || 0) + 1; const l = Object.entries(share).sort((a, b) => b[1] - a[1]); console.log(`      least often met: ${l.slice(-4).map(([k, v]) => `${k} (${pct(v / n)} %)`).join(', ')}; ${l.filter(x => x[1] >= 0.8 * n).length} ideas by eight in ten players`); }
  want('pairs by round 200 at 24 a week', got(plain, false, 200), 8, 18); want('pairs by round 300 at 24 a week', got(plain, false, 300), 12, 18);

  /* 2 */
  console.log(`2. Which partner? Kept-back idea less partner, both against what the app expected, of 100 puzzles. A new idea costs nothing, or ${PRICE} logits, which is ${one(gap(plain, PRICE))} of 100 at these heights`);
  const se = l => { const m = mean(l); return Math.sqrt(sum(l.map(x => (x - m) ** 2)) / (l.length - 1) / l.length); }, there = l => l.filter(x => x !== null);
  for (const [k, name] of [['dealt', 'dealt for it: a known idea by lot, same height, same place of the round'], ['last', 'the last trained puzzle of the same type and height'], ['three', 'the last three of them'], ['fresh', 'the last two of them with an idea met for the first time'], ['', 'for comparison, trained ideas only: first meeting less later ones']]) console.log(`      ${name}: ${[plain, costly].map(l => there(l.map(x => k ? x.partners[k] : x.trained))).map(l => `${signed(mean(l))} ± ${one(se(l))}`).join(' | ')}`);
  console.log(`      in the last three trained puzzles of the same type and height the idea was itself new in ${pct(mean(plain.flatMap(x => x.late)))} %`);
  /* the same without the luck of the answers and without easy and hard ideas: does the dealing itself favour one side? */
  const Z = Array.from({ length: 200 }, (_, i) => 0.9 * gauss(TR.rng('noise' + i))), real = core => mean(Z.map(z => chance(core + z, 0.06))), lean = plain.concat(slow).map(x => mean(x.pairs.filter(p => !isStory(p.k)).map(p => real(p.new.core) - p.new.exp - real(p.known.core) + p.known.exp))).filter(x => x === x); console.log(`      what the dealing alone adds to the difference, luck and hard ideas left out: ${signed(mean(lean))} ± ${one(se(lean))} of 100`); want('the dealing favours neither side, of 100', 100 * Math.abs(mean(lean)), 0, 0.6);

  /* 3 */
  const RUNS = 400, y = p => r() < p ? 1 : 0, draw = (N, seasons, price, round, apart, loose, helps, harder = 0) => {      // one pool: N files, answers drawn anew. The ideas are as hard for everybody in it
    const u = {}, U = k => u[k] === undefined ? u[k] = apart * gauss(r) : u[k]; return Array.from({ length: N }, () => { const x = r.pick(seasons), upto = Array.isArray(round) ? round[0] + r() * (round[1] - round[0]) : round, slip = 0.12 * r(), cost = price * (1 + 0.3 * gauss(r)), own = () => 0.4 * gauss(r) + 0.62 * gauss(r), pieces = {}, stories = {};
      for (const p of x.pairs) if (p.round <= upto) { if (isStory(p.k)) stories[p.k] = { new: y(chance(0.9 - (loose ? price * 1.05 : 0) - U(p.k) + own(), slip)) ? '+' : '-', known: y(chance(0.9 - U('s:' + p.known.idea) + own(), slip)) ? '+' : '-' }; else pieces[p.k] = { new: y(chance(p.new.core - U(p.k) - harder + own(), slip)) ? '+' : '-', known: y(chance(p.known.core - U('t:' + p.known.type + p.known.idea) + own() + cost, slip)) ? '+' : '-', expected: [p.new.exp, p.known.exp] }; if (helps && pieces[p.k]) ['new', 'known'].forEach((w, i) => { if (r() < helps[i]) pieces[p.k][w] = 'o'; }); } return { pieces, stories, trained: x.trained }; }); };
  const naive = files => byPeople(files.map(f => { const l = pairsOf(f, 'pieces').map(x => x[1]); return l.length ? mean(l) : null; }).filter(x => x !== null));
  const many = (N, price, round, apart, what = 'pieces', helps, harder) => { const c = {}, D = [], sizes = [], truth = [0, gap(plain, PRICE), gap(plain, PRICE / 2)][price]; let within = 0, wide = 0, ideas = 0, people = 0, one = 0; for (let i = 0; i < RUNS; i++) { const files = draw(N, [plain, costly, mild][price], [0, PRICE, PRICE / 2][price], round, apart, what === 'stories', helps, harder), v = verdict(files, what), a = v.first, p = what === 'stories' ? null : naive(files); c[v.say] = (c[v.say] || 0) + 1; if (v.size) { D.push(-a.d); sizes.push(-v.size.d); if (v.size.lo <= -truth && -truth <= v.size.hi) within++; } if (a) { wide += (a.hi - a.lo) / 2; if (a.hi < 0 || a.lo > 0) ideas++; if (a.hi < 0) one++; } if (p && (p.hi < 0 || p.lo > 0)) people++; } return { c, D: mean(D), size: mean(sizes), within: within / Math.max(1, D.length), wide: wide / RUNS, ideas: ideas / RUNS, one: one / RUNS, people: people / RUNS }; };
  const say = c => ['costs', 'hardly', 'odd', 'can’t tell'].filter(k => c[k] >= 0.005 * RUNS).map(k => `${k} ${pct(c[k] / RUNS)}`).join(', '), share = (c, k) => (c[k] || 0) / RUNS, res = {};
  console.log(`3. How many files (${RUNS} pools each, ideas of one height differ by 0.5 logits). “Costs”: the whole range lies below 0 and the trained ideas say the same. “Hardly”: all of it lies above −${pct(W.little)} of 100`);
  for (const [name, price] of [['nothing there', 0], [`a new idea costs ${one(gap(plain, PRICE))} of 100`, 1]]) for (const N of [30, 60, 100, 200, 300]) { const x = res[price + ':' + N] = many(N, price, LAST, 0.5); console.log(`      ${name}, ${String(N).padStart(3)} files: ${say(x.c)} · range ±${one(x.wide)}${price ? '' : ` · the pairs alone look like something in ${pct(x.ideas)} %; if only people counted as chance, in ${pct(x.people)} %`}`); }
  for (const N of [100, 300]) { const x = res['2:' + N] = many(N, 2, LAST, 0.5); console.log(`      a new idea costs ${one(gap(plain, PRICE / 2))} of 100, ${N} files: ${say(x.c)} · range ±${one(x.wide)}`); }
  for (const N of [60, 100]) { const x = many(N, 1, 200, 0.5), z = many(N, 0, 200, 0.5); console.log(`      files of people who have played ${200} rounds, ${N}: it costs that much: ${say(x.c)}; nothing there: ${say(z.c)}`); }
  for (const N of [60, 100]) { const x = many(N, 1, [170, LAST], 0.5), z = many(N, 0, [170, LAST], 0.5); res['l' + N] = x; res['m' + N] = z; console.log(`      files of people who leave anywhere between round 170 and ${LAST}, ${N}: it costs that much: ${say(x.c)}; nothing there: ${say(z.c)}`); }
  for (const harder of [0, 0.3, 0.6]) for (const N of [100, 300]) { const x = res['h' + harder + ':' + N] = many(N, 2, LAST, 0.5, 'pieces', null, harder), z = harder ? many(N, 0, LAST, 0.5, 'pieces', null, harder) : null; console.log(`      a new idea costs ${one(gap(plain, PRICE / 2))} of 100 and the kept-back ones are ${harder} logits harder by nature, ${N} files: ${say(x.c)} · when it says costs: the pairs ${one(x.D)}, the size that is said ${one(x.size)}, the truth in its range in ${pct(x.within)} %${z ? ` · a new idea costs nothing: ${say(z.c)}` : ''}`); }
  for (const a of [0.35, 0.7]) { const x = many(100, 1, LAST, a), z = many(100, 0, LAST, a); console.log(`      if ideas differ by ${a} logits, 100 files: it costs that much: ${say(x.c)}; nothing there: ${say(z.c)}`); }
  for (const N of [100, 300]) { const x = many(N, 0, LAST, 0.5, 'pieces', [0.12, 0.03]); console.log(`      nothing there, but help before the first try on 12 of 100 new ideas and on 3 of 100 known ones, ${N} files: counted as wrong only, the pairs lie below 0 in ${pct(x.one)} %; the rule says: ${say(x.c)}`); }
  for (const harder of [0.3, 0.6]) want(`the size that is said when the kept-back ideas are ${harder} logits harder, above the truth by of 100`, 100 * (res['h' + harder + ':300'].size - gap(plain, PRICE / 2)), -3, 2);
  want('100 files say so when a new idea costs that much and people leave', share(res.l100.c, 'costs'), 0.75, 1);
  want('60 files say so when a new idea costs that much', share(res['1:60'].c, 'costs'), 0.75, 1); want('100 files say so when nothing is there', share(res['0:100'].c, 'hardly'), 0.75, 1); for (const N of [60, 100, 300]) want(`${N} files, nothing there: they say it costs something`, share(res['0:' + N].c, 'costs'), 0, 0.03);

  /* 4 */
  console.log(`4. Everyday stories in settings that are kept back: the same calculation, ${P.case.held_settings_cases} stories, no expectation and no second opinion. Assumed: two of three right first time where the setting is known`);
  for (const [name, price] of [['nothing there', 0], ['a new setting costs about 12 of 100', 1]]) for (const N of [60, 100, 300]) { const x = res['s' + price + ':' + N] = many(N, price, LAST, 0.5, 'stories'); console.log(`      ${name}, ${String(N).padStart(3)} files: ${say(x.c)} · range ±${one(x.wide)}`); }
  want('stories, 100 files, nothing there: they say it costs something', share(res['s0:100'].c, 'costs'), 0, 0.05);
  console.log(FAILS.length ? '\nThe plan is wrong about: ' + FAILS.join('; ') : '\nAll as the plan says.'); process.exit(FAILS.length ? 1 : 0);
}
if (process.argv[1] && process.argv[1].endsWith('pieces_check.mjs')) {
  if (args[0] === '--list') { const o = {}; for (const [t, ...x] of HOME) (o[t] = o[t] || []).push(x); console.log(JSON.stringify(o)); process.exit(0); }
  if (args[0] === '--files') {
    const files = args.slice(1).map(f => TR.pool.read(fs.readFileSync(f, 'utf8'))).filter(f => f && !f.helped && !f.moved && !f.mixed), last = latest(files), show = x => x ? `${signed(x.d)} of 100, between ${signed(x.lo)} and ${signed(x.hi)}` : 'too little';
    for (const what of ['pieces', 'stories']) { const v = verdict(last, what); console.log(`${what}: ${v.say}${v.size ? `, ${show(v.size)}` : ''}. ${v.files} files. Unanswered as wrong: ${show(v.first)}. Without them: ${show(v.second)}.${v.trained ? ` Trained ideas, first meeting against later ones: ${show(v.trained)}.` : ''}`); if (what === 'pieces') { const l = last.flatMap(f => pairsOf(f, what).map(([k, d]) => [!!f.pieces[k].guided, d])); console.log('        with a guided puzzle right before / without: ' + [true, false].map(g => { const x = l.filter(z => z[0] === g).map(z => z[1]); return x.length ? `${signed(mean(x))} of 100 in ${x.length} pairs` : 'none'; }).join(' / ')); } } process.exit(0);
  }
  main();
}
