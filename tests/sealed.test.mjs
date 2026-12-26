/* The sealed puzzles (data/sealed.js): what is in the file, that every idea gets harder from band to band, that nothing in it changes, that a second program finds the same answers, that every drawn order is fair, and that no door of the app lets anybody practise one.
   node tests/sealed.test.mjs              all of it, about a minute
   node tests/sealed.test.mjs --write      writes the marks again (tests/sealed.json). Once the draw is on (data/brand.js) it only renews the marks of how a puzzle looks and what is said: look at the pictures first */
import fs from 'node:fs'; import path from 'node:path'; import vm from 'node:vm'; import { look, STEPS, FIELDS, SHAPE, FORM, LAZY, ONCE, TWINS } from '../tools/workshop/sealed.mjs'; import { load, ok, end, root } from './load.mjs';
import * as sort from '../checkers/sort.mjs'; import * as lineup from '../checkers/lineup.mjs'; import * as who from '../checkers/who.mjs'; import * as barter from '../checkers/barter.mjs'; import * as evidence from '../checkers/evidence.mjs'; import * as fault from '../checkers/fault.mjs';
const TR = load(), CHECK = { sort, lineup, who, barter, evidence, fault }, P = TR.params, D = P.draw, M = TR.measure, C = TR.composer, L = TR.level, R = TR.record, Q = TR.moves, sum = TR.sum, mean = l => sum(l) / l.length, line = x => console.log('  ' + x), range = n => Array.from({ length: n }, (_, i) => i);
const kinds = Object.entries(TR.sealed.kinds).map(([k, x]) => ({ kind: +k, type: x.type, place: x.type.split('.')[0], bands: x.bands })), every = kinds.flatMap(k => k.bands.flatMap((b, i) => b.map((x, n) => Object.assign({ k, band: i, n }, x))));

/* ---------- what is in the file ---------- */
ok(TR.same(kinds.map(k => k.kind).sort((a, b) => a - b), D.list) && every.length === D.list.length * D.bands * D.per_band, `six kinds, three bands of sixteen: ${every.length}`);
for (const x of every) {
  const i = TR.places[x.k.place].ideas.find(q => q.id === x.idea); ok(x.recipe === x.part.recipe && x.idea === x.part.idea && x.k.type === x.part.type && i && i.held === true && !M.free(x.part), x.recipe + ': a held-back idea of its kind, and the same names inside and outside');
  ok(x.part.level >= 3 && x.part.level <= 9 && !x.part.law && x.part.trap && !TR.lint(x.part).length, x.recipe + ': levels 3 to 9, with a quick answer, no law, nothing for lint');
}
const ideasOf = b => [...new Set(b.map(x => x.idea))];
for (const k of kinds) k.bands.forEach((b, i) => {
  const hard = b.map(x => L.difficulty(x.part)), at = `${k.type}, band ${i + 1}`, ids = ideasOf(b); ok(ids.length === 4 && ids.every(id => { const l = b.filter(x => x.idea === id); return l.length === 4 && l.filter(x => x.few).length === 2; }), at + ': four ideas with four puzzles, two of them with few steps');
  ok(Math.abs(mean(hard) - D.at[i]) < 0.1, `${at}: as hard as params.draw.at says (${mean(hard).toFixed(2)}, wanted ${D.at[i]})`); ok(Math.abs(mean(hard.filter((_, n) => b[n].few)) - mean(hard.filter((_, n) => !b[n].few))) < 0.15, at + ': few and many are equally hard');
  for (const id of ids) { const m = mean(hard.filter((_, n) => b[n].idea === id)); ok(Math.abs(m - mean(hard)) < 0.1, `${at}: ${id} is as hard as the others (${m.toFixed(2)}, the band ${mean(hard).toFixed(2)})`); }
});

/* ---------- the level is no label: from band to band every idea has another shape, and there is more to do ---------- */
/** What is wrong with these three bands. do: steps on the shortest way and places that wait for an answer (tools/workshop/sealed.mjs) */
function flat(place, bands) {
  const bad = []; for (const id of new Set(bands.flatMap(ideasOf))) {
    const q = bands.map(b => b.filter(x => x.idea === id).map(x => x.part)), shapes = q.map(l => [...new Set(l.map(it => SHAPE[place](it)))]), work = q.map(l => l.length ? mean(l.map(it => STEPS[place](it) + FIELDS[place](it))) : null); shapes.forEach((a, i) => shapes.forEach((c, j) => { if (j > i && a.some(x => c.includes(x))) bad.push(`${id}: bands ${i + 1} and ${j + 1} have the same shape (${a.filter(x => c.includes(x)).join(', ')})`); }));
    const w = work.filter(x => x !== null); w.forEach((x, i) => { if (i && x < w[i - 1] * 1.125) bad.push(`${id}: hardly more to do from band to band (${w.map(z => z.toFixed(1)).join(', ')})`); });
  } return bad;
}
for (const k of kinds) { const bad = flat(k.place, k.bands); ok(!bad.length, `${k.type}: ${bad.join(' · ')}`); const spoilt = [k.bands[0], k.bands[1], k.bands[2].map(x => { const y = k.bands[1].find(q => q.idea === x.idea); return y ? Object.assign({}, x, { part: y.part }) : x; })]; ok(k.place === 'sort' || flat(k.place, spoilt).length >= 4, `${k.type}: the check sees it when the last band is no harder than the one before`); }
{ const s = kinds.find(k => k.place === 'sort'); ok(flat('sort', [s.bands[0], s.bands[0], s.bands[2]]).length >= 4, 'sort.figures: the check sees it when the second band is the first again'); }
{ const { bad } = look(TR.sealed); if (TR.brand.draw) line(bad.length ? 'the draw is on and a generator has changed since: the data stays as it is\n    ' + bad.slice(0, 5).join('\n    ') : 'the generators still build the same puzzles'); else ok(!bad.length, 'made again, compared with the file, no puzzle twice in a band: ' + bad.slice(0, 5).join(' · ') + '. node tools/workshop/sealed.mjs --write'); }

/* ---------- nothing changes ---------- */
/** How it looks at the start, what it says, what counts as right and what the solution says. */
const BOX = { w: 336, h: 300, wide: false }, face = it => { const p = TR.places[it.place], w = p.start(it), t = p.tell(it); return String(TR.hash([it.ask, p.plate(it, w, BOX), p.tools ? p.tools(it, w, BOX) : '', p.words(it, w), t && t.say, p.judge(it, it.answer).right, p.judge(it, it.trap.answer).right].join('|'))); };
{
  const file = path.join(root, 'tests/sealed.json'), marks = f => Object.fromEntries(kinds.map(k => [k.kind, k.bands.map(b => b.map(f).join(' '))])), now = { version: TR.sealed.version, data: marks(x => String(TR.hash(JSON.stringify(x)))), face: marks(x => face(x.part)) }; let was = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : { data: {}, face: {} };
  if (process.argv.includes('--write')) { was = { version: now.version, data: TR.brand.draw && was.version ? was.data : now.data, face: now.face }; fs.writeFileSync(file, JSON.stringify(was, null, 1) + '\n'); console.log('  written'); }
  const odd = part => kinds.flatMap(k => k.bands.flatMap((b, i) => { const a = ((was[part][k.kind] || [])[i] || '').split(' '), z = now[part][k.kind][i].split(' '); return b.filter((_, n) => a[n] !== z[n]).map(x => x.recipe); }));
  { const all = kinds.flatMap(k => now.face[k.kind].join(' ').split(' ')); ok(new Set(all).size === every.length, 'no two of them look the same'); }
  const d = odd('data'), f = odd('face'); ok(!d.length, `the data of ${d.length} puzzles changed: ${d.slice(0, 3).join(', ')}. Half of the players may have met them`); ok(!f.length, `${f.length} puzzles look, judge or speak differently: ${f.slice(0, 3).join(', ')}. Look at them, then --write`);
}

/* ---------- a second program finds the same answers ---------- */
for (const x of every) { const bad = CHECK[x.k.place].check(TR, TR.clone(x.part), { sealed: true }); ok(!bad.length, x.recipe + ', second program: ' + bad[0]); }

/* ---------- what two reviewers found in version 3 stays found: the old puzzles against today's checks ---------- */
{
  const OLD = JSON.parse(fs.readFileSync(path.join(root, 'tests/sealed_old.json'), 'utf8')), now = new Set(every.map(x => x.recipe));
  for (const it of OLD.two_readings) ok(sort.check(TR, TR.clone(it), { sealed: true }).length > 0 && !now.has(it.recipe), it.recipe + ' has a second reading, and nobody sees it'); { const [a, b] = OLD.one_in_other_clothes; ok(FORM.evidence(a) === FORM.evidence(b), 'the same boxes with the foods exchanged count as one puzzle'); }
  const wins = l => { const c = {}; for (const it of l) for (const t of LAZY.evidence(it)) c[t] = (c[t] || 0) + 1; return c['fewest missing days'] || 0; }, roads = every.filter(x => x.idea === 'bridges'); ok(wins(OLD.one_look_is_enough) === 4, 'counting the missing days won all four of the first band');
  ok(wins(roads.map(x => x.part)) <= 6 && [0, 1, 2].every(b => wins(roads.filter(x => x.band === b).map(x => x.part)) < 4), `whoever counts the missing days wins ${wins(roads.map(x => x.part))} of 12 bridges, never all four of a band`); line(`counting the missing days wins ${wins(roads.map(x => x.part))} of 12 bridges`);
  { const habit = {}; for (const x of roads) for (const t of LAZY.evidence(x.part)) habit[t] = (habit[t] || 0) + 1; ok(Object.values(habit).every(n => n <= 6), 'no way to look at one thing only wins more than half of the bridges: ' + JSON.stringify(habit)); line('bridges, right of 12 by one look: ' + JSON.stringify(habit)); }
  /* version 4: five boards that went before the file was frozen */
  for (const it of OLD.second_rule) ok(sort.check(TR, TR.clone(it), { sealed: true }).some(m => /somebody found/.test(m)) && !now.has(it.recipe), it.recipe + ' has a second rule, and nobody sees it');
  for (const l of OLD.same_boxes) ok(new Set(l.map(FORM.evidence)).size === 1 && l.filter(x => now.has(x.recipe)).length < 2, l.map(x => x.recipe).join(' and ') + ': the same two boxes, and nobody sees it'); ok(kinds.find(k => k.place === 'evidence').bands.every(b => { const f = b.filter(x => x.idea === 'eaten').map(x => FORM.evidence(x.part)); return new Set(f).size === f.length; }), 'four different pairs of lunch boxes in every band');
  ok(kinds.find(k => k.place === 'fault').bands.every(b => { const l = b.filter(x => x.idea === 'cups').map(x => x.part), f = l.map(FORM.fault); return new Set(l.flatMap(ONCE.fault)).size === 4 && new Set(f).size === 4; }), 'cups: every tank and every tree once a band');
  const vague = x => JSON.stringify(x.part.answer).includes('?'); for (const k of kinds.filter(k => k.place === 'who')) k.bands.forEach((b, i) => { const n = ideasOf(b).map(id => b.filter(x => x.idea === id && vague(x)).length).sort((x, y) => y - x); ok(n[0] + n[1] <= 2, `who, band ${i + 1}: a six can hold ${n[0] + n[1]} puzzles in which something can’t be known`); });
  for (const x of every.filter(x => x.part.data.candle)) ok(/has no power, only a candle/.test(TR.places.fault.words(x.part, TR.places.fault.start(x.part)) + x.part.data.rule), x.recipe + ': the window with the candle has no power, and that is said'); for (const x of every.filter(x => x.idea === 'stuck')) ok(/^Not every switch does what it shows/.test(x.part.ask), x.recipe + ': some switch is stuck, and that is said');
}

/* ---------- everyday cases that tell a held-back thought wait ---------- */
{ const w = TR.sealedTwins || {}, cases = Object.values(TR.places).filter(p => ['bet', 'objection', 'settle'].includes(p.id)).flatMap(p => p.ideas.map(i => i.id)); ok(TR.same(w, TWINS), 'TR.sealedTwins is the list of tools/workshop/sealed.mjs'); for (const c in w) ok(cases.includes(c) && D.list.includes(w[c]), `${c}: an everyday case and a kind of the draw`); }

/* ---------- every drawn order is fair ---------- */
{
  const N = 100; let worst = 1, least = N, most = 0; for (const k of kinds) k.bands.forEach((b, i) => {
    let near = 0, used = Array(D.per_band).fill(0), good = 0; for (let t = 0; t < N; t++) {
      const o = M.order(b, TR.rng(`order ${k.kind} ${i} ${t}`)), six = [o.slice(0, D.before), o.slice(D.before, D.before + D.after)], hard = six.map(s => mean(s.map(n => L.difficulty(b[n].part)))); six.flat().forEach(n => used[n]++);
      const ideas = six.map(s => s.map(n => b[n].idea)), two = ideas.map(l => new Set(l)); if (new Set(o).size === D.per_band && six.every(s => s.filter(n => b[n].few).length === s.length / 2) && two.every((s, j) => s.size === 2 && [...s].every(x => ideas[j].filter(y => y === x).length === 3)) && ![...two[0]].some(x => two[1].has(x)) && new Set(o.slice(2 * D.before).map(n => b[n].idea)).size === 4) good++; if (Math.abs(hard[0] - hard[1]) < 0.1) near++;
    }
    ok(good === N, `${k.type}, band ${i + 1}: ${N - good} of ${N} orders break the rules: two ideas in a six, three puzzles each, three of them short; no idea in both sixes; a spare one of each`); ok(near >= 95, `${k.type}, band ${i + 1}: only ${near} of ${N} orders give two sixes that differ by less than 0.1 logits`); worst = Math.min(worst, near / N); least = Math.min(least, ...used); most = Math.max(most, ...used);
  });
  ok(least >= 55 && most <= 95, `a puzzle is used in ${least} to ${most} of ${N} orders, wanted about 75`); line(`orders: at least ${Math.round(100 * worst)} of ${N} give two sixes less than 0.1 logits apart; every puzzle is in ${least} to ${most} of ${N}`);
}

/* ---------- a player in the middle of the season ---------- */
/** Six kinds in the draw: 2, 7, 8 early, 10, 13, 15 late. o: round, open: types in play */
function save(seed, o = {}) {
  const S = TR.store.fresh(); Object.assign(S, { player: 'sealed' + seed, intro: 4, round: o.round || 30, rounds: o.round || 30, puzzles: 90, created: new Date(20000 * 864e5).toISOString() }); S.draws = { kinds: [0, 1, 2, 3, 4, 5], seed, visitors: [] }; Object.assign(S.sealed, { on: true, band: null, off: Array(10).fill(0) });
  const e = [S.level.off, S.level]; S.level = Object.assign(L.start(), { G: o.G === undefined ? -0.6 : o.G }); delete S.level.tries; if (!S.level.off && e[0]) S.level.off = []; S.seen = {}; for (const t of o.open || ['teach.figures', 'order.grids', 'probe.machines', 'missing.figures', 'last']) C.open(S, t); return S;
}
const held = it => !it || !M.free(it), names = it => it ? it.recipe : 'nothing', asked = new Map(), say = (door, n) => asked.set(door, (asked.get(door) || 0) + n), DAY = 20040;
const guides = kinds.flatMap(k => TR.places[k.place].ideas.filter(i => i.held).flatMap(i => Object.keys(TR.places[k.place].script).filter(s => s === 'first_' + i.id).map(s => TR.scripted(k.type, s)))), guests = Object.values(TR.places).filter(p => p.visitor).flatMap(p => range(P.visitors.items).map(i => TR.scripted(p.id, 'v' + (i + 1)))).filter(Boolean);
ok(guides.length >= 1 && guides.every(g => !M.free(g)), `the guided puzzles of held-back ideas are held back too (${guides.map(names).join(', ')})`); ok(guests.every(g => !M.free(g)), 'visitors are held back');

/* the composer: rounds as they are played, with the real puzzles, from round 9 to the end of the window. The first six of the early kinds come on the way */
{
  const MADE = +(process.env.PLAYERS || 3), starts = [], off = []; let dealt = 0, pairs = 0;
  for (let p = 0; p < MADE; p++) {
    const S = TR.store.fresh(), ability = -1.2 + 2.8 * p / (MADE - 1), r = TR.rng('player' + p), kd = {}; let day = DAY; Object.assign(S, { player: 'sealed' + p, created: new Date(DAY * 864e5).toISOString() }); S.draws = { kinds: r.shuffle([0, 1, 2, 3, 4, 5]), seed: p, visitors: [] }; S.sealed.on = true;
    const able = kind => ability + (kd[kind] = kd[kind] === undefined ? (r() + r() + r() - 1.5) * 0.9 : kd[kind]), one = s => {
      const it = TR.remake(s.recipe), t = TR.type(s.type); if (!s.shown) for (const [, key] of C.guides(S, s.type, it.idea, it)) S.seen[key] = 1; dealt++; ok(s.slot === 'intro' || !held(it) || !!s.pair && s.look !== undefined && ['piece', 'keptcase'].includes(s.role) && !P.draw.list.includes(t.kind), 'the composer deals a held-back idea: ' + names(it) + ' as ' + s.role);      // ideas outside the draw and stories in kept-back settings come in pairs (tests/kept.test.mjs) ok(t.case || !M.closed(S, t.kind), 'the composer deals a closed kind: ' + s.recipe);
      const right = s.shown || r() < TR.sig(able(t.kind) - L.difficulty(it)), res = { first: right, solved: right, tries: 1, skipped: false, fits: false, ms: 4e4, trap: null }, f = R.first(S, s, it, right, day); res.count = { expected: f.expected }; R.left(S, s, it, res, day); Q.first(S, s, it, res, day); return [it, res];
    };
    for (let s; (s = R.intro(S));) { one(s); S.intro++; } for (const q of ['teach', 'order']) C.place(S, q).lit = day; C.start(S, day);
    for (let n = 0; n < 54; n++) {
      if (n % 3 === 0) { day++; M.visit(S, day * 864e5); L.rest(S.level, day); } if (n === 42) { S.round = 85; S.plan = null; C.start(S, day); }
      for (let g = 0; g < 14; g++) {
        const s = S.plan.step; if (!s) break; if (s.what === 'line') TR.lines.name(S, s.law, 'x', S.round, day); if (s.what === 'lesson') Q.taught(S, s.move, day);
        if (s.what === 'sealed') { if (off.length <= p) off.push(S.sealed.level - ability); s.list.forEach((x, k) => { const pr = TR.sig(able(s.kind) - L.difficulty(M.item(S, s, k))); if (s.part === 'before' && M.side(S, s.kind) === 'early') starts.push(pr); M.sealed(S, s, k, r() < pr, day); pairs++; }); }
        C.left(S, s, ...(s.what === 'puzzle' ? one(s) : [null, null]), day); if (S.plan.i < S.plan.slots.length) C.fill(S, day); else break;
      }
      C.finish(S, day); S.visit.rounds++; C.notice(S, day); C.start(S, day);
    }
  }
  say('rounds of the composer', dealt); ok(pairs >= 24 * MADE, 'sealed pairs came on the way: ' + pairs); const m = mean(starts), l = mean(off); line(`${MADE} made-up players: ${dealt} practice puzzles and cases, ${pairs} sealed ones; chance at the first six ${m.toFixed(2)}; the level is off by ${l.toFixed(2)} when the band is chosen`); ok(m > 0.4 && m < 0.7, `the first six are ${m.toFixed(2)} likely to be right, wanted about ${D.right_at_start}`);
}
/* the parts the doors are made of, for every kind of the draw, also when the player has opened it by hand */
for (const k of kinds) for (const G of [-2.4, -0.6, 1.5]) {
  const S = save(k.kind, { G }), r = TR.rng('doors' + k.kind + G); S.round = 20; ok(M.closed(S, k.kind), k.type + ' is closed before its first six'); ok(M.openKind(S, k.kind) === k.type && !M.closed(S, k.kind), k.type + ' can be opened by hand'); C.open(S, k.type);
  for (const slot of ['first', 'second', 'peak', 'last', 'stay', 'third']) for (let i = 0; i < 2; i++) { S.puzzles++; const s = C.puzzle(S, k.type, slot, [0.85, 0.55][i]), it = s && TR.remake(s.recipe); ok(!held(it), `${slot} in ${k.type}: ${names(it)}`); say('a puzzle for a place', 1); }
  for (let lv = 1; lv <= P.level.levels; lv++) for (let i = 0; i < 3; i++) { const x = C.idea(S, k.type, lv, null, r); ok(x && !TR.places[k.place].ideas.find(q => q.id === x.idea).held, `an idea for ${k.type}, level ${lv}: ${x && x.idea}`); say('an idea for a level (the wall takes it from here)', 1); }
  for (const move of P.moves.order.filter(m => Q.best(k.type, m, L.levelFor(S.level, k.type, 0.55), 2))) for (let n = 0; n < 2; n++) { const s = Q.puzzle(S, move, n, { type: k.type }), it = s && TR.remake(s.recipe); if (s) { ok(!held(it), `lesson "${move}" with ${k.type}: ${names(it)}`); say('lessons', 1); } }
}
for (let i = 0; i < 6; i++) for (const move of P.moves.order) { const S = save(300 + i, { G: -2.6 + 0.8 * i, open: kinds.map(k => k.type).concat('last', 'probe.machines', 'who') }); for (let n = 0; n < 3; n++) { const s = Q.puzzle(S, move, n), it = s && TR.remake(s.recipe); if (s) { ok(!held(it) && !M.closed(S, TR.type(s.type).kind), `lesson "${move}": ${names(it)}`); say('lessons', 1); } } }
for (let i = 0; i < 3; i++) { const S = save(400 + i); let n = 0; for (let t; (t = C.newLand(S)) && n < 40; n++) { ok(!M.closed(S, TR.type(t).kind), 'New land opens a closed kind: ' + t); const s = C.puzzle(S, t, 'stay', 0.75), it = s && TR.remake(s.recipe); ok(!held(it), 'New land: ' + names(it)); C.open(S, t); say('New land', 1); } ok(n > 5, 'New land has something to show'); }
/* what is written down beforehand */
for (const q of (TR.climbWeeks || []).flat()) { ok(!held(TR.remake(q)), 'Climb: ' + q); say('Climb, all weeks', 1); } for (const q of (TR.dailyDays || []).flat()) { ok(!held(TR.remake(q)), 'Daily: ' + q); say('Daily, all days', 1); } ok((TR.dailyDays || []).length > 0, 'the days of the Daily Machine are there');

/* ---------- the doors themselves: js/ui/flow.js with a stand-in for the screen ---------- */
{
  let shown = [], words = [], full = null, sheet = null; const box = { scrollHeight: 0, clientHeight: 0, offsetHeight: 0, clientWidth: 300, scrollWidth: 0, style: {}, classList: { add() {} }, focus() {}, setAttribute() {}, isConnected: false, querySelectorAll: () => [], getBoundingClientRect: () => ({ top: 0, bottom: 0, width: 0, height: 0 }) }; box.parentNode = box;
  const page = { innerHTML: '', onclick: null, onkeydown: null }, tap = d => page.onclick({ target: { closest: q => { const k = q.match(/data-([a-z-]+)/)[1]; return d[k] === undefined ? null : { dataset: d }; } } });
  Object.assign(globalThis, { document: { body: { dataset: {} }, addEventListener() {} }, innerWidth: 390, innerHeight: 844, CSS: { escape: x => x } });
  TR.ui = { $: () => box, $$: () => [], toast: t => words.push(t), full: (el, html, label, next) => { full = { html, label, next }; page.onclick = () => next(); }, sheet: (html, o) => { sheet = { html, o }; }, give() {}, thumb: () => '', icon: () => '', view: () => ({ wide: false }), reduced: () => true, wait: () => Promise.resolve(), voice: '', demo() {} };
  TR.itemScreen = (el, item, o) => { shown.push({ item, o }); return { destroy() {} }; }; Object.assign(TR, { app: { go() {}, redraw() {} }, sealedPage: (el, n, next) => next(), setPage: (el, name, list) => { full = { list }; }, latePage: (el, S, k, next) => next(), lessonScreen() {}, lineScreen() {}, whereScreen() {}, visitorScreen() {} }); TR.playtest = { errors: [], state: () => ({ notes: [] }), send() {}, rate: (S, r, t, s, next) => next() }; TR.sound = { play() {} }; TR.map = { svg: () => '', fit() {}, point: () => [100, 100], lineOf: () => [], H: 600 }; TR.goal = { line: () => '' };
  for (const f of ['js/ui/climb.js', 'js/ui/daily.js', 'js/ui/flow.js']) vm.runInThisContext(fs.readFileSync(path.join(root, f), 'utf8'), { filename: f });
  const F = TR.flow, last = () => shown[shown.length - 1], res = (item, o) => Object.assign({ recipe: item.recipe, first: false, end: 'breaks', second: false, solved: false, skipped: false, passed: false, help: 0, helped: false, asked: null, ms: 3e4, tapMs: 1e4, firstAnswer: item.trap && item.trap.answer, refuted: null, fits: false, tries: 2, trap: null, without: null }, o), fresh = S => { shown = []; words = []; full = sheet = null; F.bind(S, page); return S; }, clear = () => { shown = []; words = []; };

  let S = fresh(save(1)); let fell = 0; for (const x of every.map(q => q.part).concat(guides, guests)) { clear(); try { F.sent(x.recipe); } catch (e) { if (!guests.includes(x)) throw e; fell++; words.push(''); } ok(!shown.length && words.length === 1, 'a typed or sent code opens ' + x.recipe); say('typed and sent codes', 1); } if (fell) line(`the code of a visitor makes F.sent stop with an error instead of a word: ${fell} of ${guests.length}`); clear(); F.sent(TR.make('last', TR.trained('last')[0].id, TR.trained('last')[0].lv[0], 7).recipe); ok(shown.length === 1, 'an ordinary code still opens');
  /* the shelf: a held-back idea, and a closed kind, as an old save could have them */
  for (const k of kinds) { const h = TR.places[k.place].ideas.find(i => i.held), t = TR.trained(k.place)[0]; S = fresh(save(2)); S.sealed.opened[k.kind] = 3; S.rematch = [{ type: k.type, idea: h.id, level: h.lv[0], round: 1, day: 1, recipe: 'x' }]; F.rematch(0); ok(!shown.length, 'a rematch of a held-back idea in ' + k.type); S = fresh(save(3)); S.rematch = [{ type: k.type, idea: t.id, level: t.lv[0], round: 1, day: 1, recipe: 'x' }]; F.rematch(0); ok(!shown.length, 'a rematch in the closed ' + k.type); S.sealed.opened[k.kind] = 3; F.rematch(0); ok(shown.length === 1 && !held(last().item), 'a rematch of an ordinary idea works: ' + k.type); say('the shelf', 3); }
  /* Play here: closed kinds not at all, open ones never with a held-back idea, for as long as somebody likes */
  for (const k of kinds) { S = fresh(save(4)); F.stay(k.type); ok(!shown.length && words.length === 1, 'Play here in the closed ' + k.type); M.openKind(S, k.kind); clear(); F.stay(k.type); for (let i = 0; i < 12; i++) { const x = last(); if (!x) { ok(false, 'Play here shows nothing: ' + k.type); break; } ok(!held(x.item), `Play here in ${k.type}: ${names(x.item)}`); say('Play here', 1); const own = x.o.role !== 'lesson'; x.o.onFirst(i % 3 > 0, null); full = null; x.o.onDone(res(x.item, i % 3 ? { first: true, solved: true, second: null, tries: 1 } : {})); if (own && full) full.next(); } }
  /* the wall is built after a round, when somebody stops */
  { const got = new Set(); for (let i = 0; i < 16; i++) { S = fresh(save(500 + i, { open: kinds.map(k => k.type).concat('order.grids', 'probe.machines', 'missing.figures', 'impossible') })); for (const k of kinds) S.sealed.opened[k.kind] = 2; C.start(S, F.day()); S.card = { sentence: { kind: 'plain', text: 'x' }, round: 30, types: [], marks: [], items: [], notice: null, n: 0, wrong: 0, asked: true }; F.card(); tap({ go: 'stop' }); if (S.wall) { const it = TR.remake(S.wall.recipe); ok(!held(it), 'the wall: ' + names(it)); got.add(it.type); clear(); F.wall(); ok(shown.length === 1 && !held(last().item), 'the wall opens'); } say('the wall', 1); } ok(got.size >= 2, 'walls were built: ' + [...got].join(', ')); }
  /* Climb, even with a held-back idea in its list */
  if (TR.climbWeeks) { const keep = TR.climbWeeks, bad = every[0].part.recipe; TR.climbWeeks = [[bad, ...keep[0].slice(1)]]; S = fresh(save(6, { open: TR.registry.filter(t => !t.case && t.status === 'live').map(t => t.id) })); for (const t of TR.registry) S.seen[C.seenKey(t.id, 'controls')] = 1; F.climb(); for (let i = 0; i < 4 && !shown.length; i++) if (full) { const f = full; full = null; f.next(); } ok(shown.length > 0 && shown.every(x => !held(x.item) && x.o.role === 'climb'), 'Climb jumps over a held-back idea: ' + shown.map(x => names(x.item)).join(', ')); TR.climbWeeks = keep; say('Climb with a held-back idea in it', 1); }
  S = fresh(save(7)); F.daily(); ok(shown.length === 1 && !held(last().item), 'the Daily Machine');

  /* a sealed pair: it is shown as it stands in the file, it leaves no trace, and it can't be sent */
  for (const right of [false, true]) {
    S = fresh(save(8, { round: 12 })); S.lessons = P.moves.order.map(m => ({ move: m, round: 1, day: 1 }));
    for (let i = 0; i < 20 && !(S.plan && S.plan.step && S.plan.step.what === 'sealed'); i++) { S.round++; C.start(S, F.day()); if (!S.plan.sealed) continue; S.plan.i = 1; S.plan.step = null; const c = C.fill(S, F.day()); if (c && c.what === 'controls') { for (const g of c.guides) S.seen[C.seenKey(c.type, g)] = 1; C.left(S, c, null, null, F.day()); C.fill(S, F.day()); } }
    const st = S.plan.step; ok(st && st.what === 'sealed', 'a sealed pair comes'); if (!st || st.what !== 'sealed') continue; F.touch(); const before = JSON.stringify([S.level, S.places, S.rematch, S.puzzles, S.met, S.moves, S.stuck, S.lines, S.skips, S.helped]), kind = st.kind, list = st.list; F.on();
    for (let i = 0; i < 2; i++) { const x = last(), it = TR.sealed.kinds[kind].bands[S.sealed.band][list[i].n].part; ok(TR.same(Object.assign(TR.clone(x.item), { guide: null }), Object.assign(TR.clone(it), { guide: null })), 'the puzzle of the file is shown'); ok(x.o.sealed === true && !x.o.help && !x.o.cue && !x.o.after && x.o.count === false, 'without help, question or level'); x.o.onPause(); ok(sheet && !/data-act="send"|data-act="easier"/.test(sheet.html), 'it can’t be sent or made easier'); x.o.onFirst(right, right ? it.answer : it.trap.answer); x.o.onDone(res(it, right ? { first: true, solved: true, tries: 1, second: null } : { tries: 1 })); }
    const d = S.sealed.done[kind] || []; ok(d.length === 2 && d.every(z => z.ok === (right ? 1 : 0)), 'both are in the book: ' + JSON.stringify(d)); ok(JSON.stringify([S.level, S.places, S.rematch, S.puzzles, S.met, S.moves, S.stuck, S.lines, S.skips, S.helped]) === before, (right ? 'a solved' : 'a missed') + ' sealed puzzle leaves no trace on level, map, shelf or questions'); clear(); F.sealedShow(kind); ok(!full || !full.list, 'the solutions stay shut until the set is done'); say('a sealed pair', 1);
  }
}
/* the test tools: a pair and the solutions of a set, with the draw off. Never a real sealed puzzle: whoever tests today plays the released app tomorrow */
{ const real = new Set(every.map(x => x.recipe)), S = save(1); S.sealed.on = false; const pair = M.testPair(S), stand = it => it && !real.has(it.recipe) && (TR.places[it.place].ideas.find(i => i.id === it.idea) || {}).spare === true, two = pair ? pair.list.map((_, k) => M.item(S, pair, k)) : []; ok(two.length === 2 && two.every(stand), `the test pair shows ${two.map(names).join(', ')}`);
  const F = TR.flow, keep = [TR.setPage, TR.itemScreen], got = []; TR.setPage = (el, name, list) => got.push(...list.map(x => x.item)); F.bind(S, { innerHTML: '', onclick: null, onkeydown: null }); for (const k of kinds) { const n = got.length; F.sealedShow(k.kind, null, true); ok(got.length === n + D.before + D.after, `the tools show a set of ${got.length - n} solutions for kind ${k.kind}`); } ok(got.length > 0 && got.every(stand), `the solutions of the tools: ${got.filter(x => !stand(x)).slice(0, 3).map(names).join(', ')} are real sealed puzzles`); [TR.setPage, TR.itemScreen] = keep;
  S.sealed.on = true; ok(!M.testPair(S), 'no test pair while the draw is on'); }
/* nobody else reads the list of ideas: whoever needs one takes TR.trained */
{ const known = { 'js/ui/you.js': 1 }, bad = []; for (const dir of ['js/ui']) for (const f of fs.readdirSync(path.join(root, dir))) { const n = (fs.readFileSync(path.join(root, dir, f), 'utf8').match(/\.ideas\b/g) || []).length; if (n > (known[dir + '/' + f] || 0)) bad.push(`${dir}/${f}: ${n}`); } ok(!bad.length, 'a screen reads P.ideas itself, held-back ones included: ' + bad.join(', ')); }
line('tried: ' + [...asked].map(([k, n]) => `${k} ${n}`).join(' · ')); end('sealed');
