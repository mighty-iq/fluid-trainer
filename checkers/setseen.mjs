/* Second check of Set or seen. Shares no code with the app. It reads the tape a player sees (whose head is above the line, who has a hand), the sentence above the pots, the badges on the pots and the question,
   and then tries every wiring there is, one after the other: everybody gets somebody to watch and does the same or the opposite, rings are left out, and what doesn't fit a run is thrown away.
   Tests are made on the screen, by tapping, and read off the tape like all other runs. The judge is asked about every answer that can be given.

   node checkers/setseen.mjs [--n 60] [--ideas a,b] [--spoil] [--readings]      --spoil turns the first mark of the answer round; --readings: what other ways to read the rule would say */
import { run, started, arg, flag } from './cli.mjs'; import { load } from '../tests/load.mjs';
const BOX = { w: 366, h: 470 }, range = n => Array.from({ length: n }, (_, i) => i);

/** Who stands below whom in a drawing: every line begins at somebody above and ends at somebody below; the nearest ones count. Dotted lines are only possible. nodes: [{ x, y }] */
function tree(nodes, svg, foot, top) {
  const near = (x, y, off) => nodes.reduce((b, q, i) => Math.hypot(q.x - x, q.y + off - y) < Math.hypot(nodes[b].x - x, nodes[b].y + off - y) ? i : b, 0), l = [...svg.matchAll(/(<g class="setseen-wire([^"]*)">)?<path class="setseen-line" d="M(-?[\d.]+) (-?[\d.]+)L(-?[\d.]+) (-?[\d.]+)"/g)].map(m => ({ may: /loose/.test(m[2] || ''), a: near(+m[3], +m[4], foot), b: near(+m[5], +m[6], -top) }));
  let all = [nodes.map(() => null)]; nodes.forEach((_, i) => { const of = l.filter(q => q.b === i).map(q => q.a); if (of.length) all = all.flatMap(w => of.map(a => w.map((x, k) => k === i ? a : x))); }); return { all, lines: l };
}
/** The tape: [{ up: [0 | 1], held: [who] }], names, sentence, stage: [{ badge, up }], shown: the trees that are drawn before anything is played: [[whom each copies | null], …], or null. */
export function look(P, it, w) {
  const html = P.plate(it, w, BOX), names = [.../<div class="setseen-heads">([\s\S]*?)<\/div>/.exec(html)[1].matchAll(/<span>(\w+)<\/span>/g)].map(m => m[1]), tape = [...html.matchAll(/<div class="setseen-run([^"]*)" data-at="t(\d+)"[^>]*>([\s\S]*?)<\/div>/g)].map(m => { const l = m[3].split('<i class="setseen-cell').slice(1); return { own: m[1].includes('own'), up: l.map(c => c.includes('class="setseen-f"') ? 1 : 0), held: l.map((c, i) => /^[^>]*setseen-held/.test(c) && c.includes('setseen-hand') ? i : -1).filter(i => i >= 0) }; });
  const rule = /<p class="setseen-rule"[^>]*>([\s\S]*?)<\/p>/.exec(html), svg = html.slice(html.indexOf('<svg class="setseen-svg"')), nodes = [], stage = [], pair = html.includes('setseen-between'); if (!pair) svg.split(/<g class="setseen-c\d" data-who="/).slice(1).forEach(g => { const i = names.indexOf(/^\w+/.exec(g)[0]), h = /<g data-k="h\d" transform="translate\((-?[\d.]+) (-?[\d.]+)\)/.exec(g), pot = /<g data-k="b\d" transform="translate\((-?[\d.]+) (-?[\d.]+)\) scale\(([\d.]+)/.exec(g), tag = /<g data-k="b\d" transform="translate\((-?[\d.]+) (-?[\d.]+)\)"><rect class="setseen-pot setseen-tag[^>]*height="([\d.]+)"/.exec(g); if (tag) { nodes[i] = { x: +tag[1], y: +tag[2], s: 1, tag: +tag[3] / 2 }; stage[i] = { up: g.includes('class="setseen-f"') ? 1 : 0, unseen: g.includes('setseen-ask') && !g.includes('setseen-set'), badge: g.includes('setseen-ask') ? '?' : g.includes('setseen-hand') ? 'hand' : 'is' }; return; } nodes[i] = { x: +pot[1], y: +pot[2], s: +pot[3] }; stage[i] = { up: +h[2] < +pot[2] ? 1 : 0, unseen: g.includes('setseen-lid'), badge: g.includes('setseen-ask') ? '?' : g.includes('setseen-hand') ? 'hand' : g.includes('setseen-is') ? 'is' : '' }; });
  const s = pair ? 1 : nodes[0].s, big = !pair && /setseen-line/.test(svg) ? tree(nodes, svg, nodes[0].tag || 31 * s, nodes[0].tag || 10 * s) : null, small = [...html.matchAll(/<svg class="setseen-mini"[\s\S]*?<\/svg>/g)].map(m => { const at = []; for (const q of m[0].matchAll(/data-who="(\w+)" transform="translate\((-?[\d.]+) (-?[\d.]+)\)/g)) at[names.indexOf(q[1])] = { x: +q[2], y: +q[3] }; return tree(at, m[0], 0, 0).all[0]; });
  return { pair, shown: small.length ? small : big ? big.all : null, may: big ? big.lines.filter(q => q.may).length : 0, nodes, lines: big ? big.lines : [], names, tape, rule: rule ? rule[1].replace(/<[^>]+>/g, '') : '', stage };
}
/** Everything somebody could do who watches two others and needs both: the ten tables that hang on either. */
const TABLES = range(16).filter(t => { const f = (a, b) => t >> (2 * a + b) & 1; return (f(0, 0) !== f(1, 0) || f(0, 1) !== f(1, 1)) && (f(0, 0) !== f(0, 1) || f(1, 0) !== f(1, 1)); });
/** All wirings of the kind the sentence tells of that fit the tape. A wiring: for each a list [whom it watches …, how]. */
function wirings(n, rule, tape, shown) {
  if (shown) { const usual = tape.find(q => !q.held.length), opp = (i, j) => /Some always do the opposite/.test(rule) ? usual.up[i] ^ usual.up[j] : 0; return shown.filter(w => tape.every(q => q.up.every((x, i) => w[i] === null || q.held.includes(i) || x === (q.up[w[i]] ^ opp(i, w[i]))))).map(w => w.map((j, i) => j === null ? { lead: true } : { eyes: [j], f: v => v[0] ^ opp(i, j) })); }
  const lead = /^Two are on top/.test(rule) ? 2 : 1, two = /one watches two at once/i.test(rule), rings = !/all the way up/.test(rule), opps = two || /Some always do the opposite/.test(rule) ? [0, 1] : [0], pick = range(n).map(i => {
    const free = tape.filter(q => !q.held.includes(i)), l = [{ lead: true }]; for (const j of range(n)) if (j !== i) for (const opp of opps) if (free.every(q => (q.up[j] + opp) % 2 === q.up[i])) l.push({ eyes: [j], f: v => (v[0] + opp) % 2, opp });
    if (two) for (const j of range(n)) for (const k of range(n)) if (j < k && j !== i && k !== i) for (const t of TABLES) if (free.every(q => (t >> (2 * q.up[j] + q.up[k]) & 1) === q.up[i])) l.push({ eyes: [j, k], f: v => t >> (2 * v[0] + v[1]) & 1 }); return l;
  }), out = [], w = []; const deal = i => { if (i < n) { for (const x of pick[i]) { w[i] = x; deal(i + 1); } return; } if (w.filter(x => x.lead).length !== lead || w.filter(x => !x.lead && x.eyes.length > 1).length !== (two ? 1 : 0)) return; const known = new Set(range(n).filter(j => w[j].lead)); for (let k = 0; k < n; k++) range(n).forEach(j => { if (!w[j].lead && w[j].eyes.every(e => known.has(e))) known.add(j); }); if (known.size === n || rings) out.push(w.slice()); }; deal(0); return out;
}
/** What all of them do when these are held and the leaders stand like this. */
function settle(w, held, lead) { const n = w.length, v = Array(n).fill(null); range(n).forEach(i => { if (held[i] !== undefined) v[i] = held[i]; else if (w[i].lead) v[i] = lead[i]; }); for (let k = 0; k <= n; k++) range(n).forEach(i => { if (v[i] === null && w[i].eyes.every(e => v[e] !== null)) v[i] = w[i].f(w[i].eyes.map(e => v[e])); }); return v; }
/** The marks for the next run: held and seen are { who: 0 | 1 }. */
export function marks(names, rule, tape, held, seen, shown) {
  const n = names.length, can = range(n).map(() => new Set()), all = new Set(), out = range(n).filter(i => held[i] === undefined && seen[i] === undefined); let ways = 0;
  for (const w of wirings(n, rule, tape, shown)) { const lead = range(n).filter(i => w[i].lead && held[i] === undefined); for (let m = 0; m < 2 ** lead.length; m++) { const v = settle(w, held, Object.fromEntries(lead.map((i, k) => [i, m >> k & 1]))); if (Object.entries(seen).some(([i, x]) => v[i] !== x)) continue; ways++; v.forEach((x, i) => can[i].add(x)); all.add(out.map(i => v[i]).join()); } }
  return { ways, answers: all.size, m: range(n).filter(i => held[i] === undefined && seen[i] === undefined).map(i => can[i].size === 1 ? [...can[i]][0] : '?') };
}
export function question(names, ask) {
  const held = {}, seen = {}, m = /^(?:A hand holds|Hands hold) ([^,.]+)((?:, the \w+ is (?:up|down))*)\. (?:What|The|And)/.exec(ask); let wait = []; for (const q of m[1].matchAll(/the (\w+)(?: (up|down))?/g)) { wait.push(q[1]); if (q[2]) { wait.forEach(k => { held[names.indexOf(k)] = q[2] === 'up' ? 1 : 0; }); wait = []; } }
  for (const q of m[2].matchAll(/the (\w+) is (up|down)/g)) seen[names.indexOf(q[1])] = q[2] === 'up' ? 1 : 0; return { held, seen };
}
export function check(TR, it) {
  const P = TR.places.setseen, bad = [], say = (ok, t) => { if (!ok) bad.push(t); }, w0 = P.start(it), A = look(P, it, w0), { held, seen } = question(A.names, it.ask), ask = range(A.names.length).filter(i => held[i] === undefined && seen[i] === undefined), of = tape => marks(A.names, A.rule, tape, held, seen, A.shown);
  say(new Set(A.names).size === A.names.length && !A.names.some((_, i) => !A.names[i]), 'two of the same name'); say(A.tape.every(q => q.up.length === A.names.length), 'a run without everybody');
  const w1 = w0.mode === 'test' ? P.tap(it, w0, 'main') : w0, B = look(P, it, w1); if (!B.pair) range(A.names.length).forEach(i => { const s = B.stage[i], want = held[i] !== undefined ? ['hand', held[i]] : seen[i] !== undefined ? ['is', seen[i]] : ['?', null]; say(s.badge === want[0] && (want[1] === null ? s.unseen : s.up === want[1] && !s.unseen), `the stage shows ${A.names[i]} otherwise than the question`); });
  const n0 = of(A.tape); say(n0.ways > 0, 'no wiring fits the tape'); if (!n0.ways) return bad; let truth = n0.m;
  if (w0.mode === 'test') {      // every order of tests, as many as there are
    const made = +/You have (\d)/.exec(P.plate(it, w0, BOX))[1]; let fewest = 99, seenTruth = null; const go = (w, k) => { const m = of(look(P, it, w).tape); say(m.ways > 0, 'no wiring fits after a test'); if (!m.m.includes('?')) { fewest = Math.min(fewest, k); const t = m.m.join(); say(seenTruth === null || seenTruth === t, 'two series of tests say different things'); seenTruth = t; truth = m.m; return; } if (k >= made) return; range(A.names.length).forEach(i => { const x = P.tap(it, w, 'n' + i), y = P.tap(it, x, 'hold'); if (y !== x) go(y, k + 1); }); }; go(w0, 0);
    say(fewest > 0, 'the tape alone settles it'); say(fewest < 99, 'the tests don’t settle it'); say(fewest === it.data.good.length, `${fewest} tests would do, the app says ${it.data.good.length}`); say(made === fewest, `${made} tests for ${fewest}`);
  }
  if (it.level < 5 && it.idea[0] !== '_' || it.data.easy) { say(w0.mode !== 'test', 'a test of one’s own below height 5'); say(/^Everyone copies the one above\.( The one on top does as it likes\.)?( It’s one of these:)?$/.test(A.rule), 'the rule below height 5: ' + A.rule); say(!!A.shown, 'no tree below height 5'); const key = /data-do="unk"/.test(P.tools(it, w0)); say(key || !truth.includes('?'), 'can’t be known, and there is no key for it'); }
  say(JSON.stringify(truth) === JSON.stringify(it.answer), `I say ${truth}, the app says ${it.answer}`);
  if (w0.mode === 'test' && !it.answer.includes('?')) {      // right without a single test: the app has to say how much was still open
    let w = w1; ask.forEach((i, k) => { w = P.tap(it, w, 'c' + i); w = P.tap(it, w, it.answer[k] ? 'up' : 'down'); }); const r = P.run(it, P.value(it, w), w), N = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight'][n0.answers];
    if (r.end === 'right') say(r.luck && !r.luck.sure && r.luck.left === n0.answers && r.say.endsWith(`${N} answers were still open.`), `a lucky hit: I count ${n0.answers} answers, the app says ${JSON.stringify(r.luck)} ${r.say}`);
  }
  for (let k = 0; k < 3 ** ask.length; k++) { const a = ask.map((_, i) => [0, 1, '?'][Math.floor(k / 3 ** i) % 3]), mine = JSON.stringify(a) === JSON.stringify(truth), its = P.judge(it, a).right; if (mine !== its) say(false, `${a}: the judge says ${its}`); }
  return bad;
}
/* ---------- other ways to read the rule ---------- */
const bits = n => range(2 ** n).map(m => range(n).map(i => m >> i & 1));
/** All ways the next run can go if the rule is read like this. o: { lead: n => how many may do as they like, opp, near: watches neighbours only, first: only the one on the left leads, ring: two may watch each other, late: one run later, deaf: nobody minds the hand, stays: whoever leads stands as in the last run, free: never leads } */
function otherwise(n, tape, held, seen, o) {
  const see = (q, k) => o.late ? tape[k - 1] && tape[k - 1].up : q.up, pick = range(n).map(i => { const l = []; if ((!o.first || i === 0) && !(o.free && held[i] !== undefined)) l.push(null); for (const j of range(n)) if (j !== i && (!o.near || Math.abs(i - j) === 1)) for (const opp of o.opp || [0, 1]) if (tape.every((q, k) => { const v = see(q, k); return !v || q.held.includes(i) || (v[j] ^ opp) === q.up[i]; })) l.push([j, opp]); return l; });
  const out = new Set(), asked = range(n).filter(i => held[i] === undefined && seen[i] === undefined), last = tape[tape.length - 1].up, w = []; let ways = 0; const all = bits(n);
  const go = i => { if (i < n) { for (const x of pick[i]) { w[i] = x; go(i + 1); } return; } const free = w.filter(x => !x).length; if (!(o.lead || (k => k === 1))(free)) return; if (!o.ring) for (let a = 0; a < n; a++) { let j = a, k = 0; while (w[j] && k++ <= n) j = w[j][0]; if (w[j]) return; }
    for (const v of all) { if (range(n).some(j => held[j] !== undefined && v[j] !== held[j] || seen[j] !== undefined && v[j] !== seen[j])) continue; if (range(n).some(j => held[j] === undefined && (w[j] ? ((o.late ? last : v)[w[j][0]] ^ w[j][1]) !== v[j] : o.stays && seen[j] === undefined && v[j] !== last[j]))) continue; ways++; out.add(asked.map(j => v[j]).join()); } };
  go(0); if (!ways) return null; const l = [...out].map(x => x.split(',').map(Number)); return { m: asked.map((_, k) => l.every(x => x[k] === l[0][k]) ? l[0][k] : '?'), l };
}
/** What would come out if nobody minded a hand: everybody goes with the leader, as in the runs in which nobody was held. */
function deaf(n, tape, held, seen) { const q0 = tape.find(q => !q.held.length); if (!q0) return null; const p = q0.up.map(x => x ^ q0.up[0]), ok = tape.every(q => [0, 1].some(L => range(n).every(i => q.held.includes(i) || q.up[i] === (L ^ p[i])))); if (!ok) return null; const L = [0, 1].filter(x => Object.entries(seen).every(([i, v]) => v === (x ^ p[i]))); return { m: range(n).filter(i => held[i] === undefined && seen[i] === undefined).map(i => L.length === 1 ? L[0] ^ p[i] : '?') }; }
const READINGS = {
  'two may watch each other, and nobody else': [{ ring: true }, 'rule: the others follow (the one who leads)'], 'two may do as they like': [{ lead: k => k === 2 }, 'rule: one leads'], 'any number may do as they like': [{ lead: k => k > 0 }, 'rule: one leads'],
  'nobody ever does the opposite': [{ opp: [0] }, 'rule'], 'they do it one run later': [{ late: true }, 'how-to: every run starts afresh'], 'nobody minds the hand': ['deaf', 'how-to: a hand means held, the others did what they do'], 'the leader stands as in the last run': [{ stays: true }, 'rule: does as it likes; how-to: every run starts afresh'],
  'one only watches a neighbour': [{ near: true }, 'rule: one other'], 'the one on the left leads': [{ first: true }, 'nothing says so'], 'the held one is never the leader': [{ free: true }, 'nothing says so'], 'the hand stays on for all runs after it': ['stays on', 'how-to: an eye means nobody was touched'],
  'the shortest story that fits is meant': ['short', 'how-to: where both fit, it can’t be known'], 'what most stories say': ['most', 'how-to: where both fit, it can’t be known'], 'somebody nobody ever held goes with the leader': ['unheld', 'how-to: where both fit, it can’t be known']
};
/** For every reading: in how many puzzles it fits the tape and gives another answer. */
function readings(TR, items) {
  const res = Object.fromEntries(Object.keys(READINGS).map(k => [k, [0, 0]])); let any = 0, n = 0;
  for (const it of items) {
    const P = TR.places.setseen; let w = P.start(it); if (it.data.easy) continue; for (const x of it.data.good) { w = P.tap(it, P.tap(it, w, 'n' + x), 'hold'); } const A = look(P, it, w), { held, seen } = question(A.names, it.ask), N = A.names.length, lead = /^Two are on top/.test(A.rule) ? 2 : 1, base = { lead: k => k === lead }; n++;
    for (const [name, [o]] of Object.entries(READINGS)) {
      let r; if (o === 'deaf') r = deaf(N, A.tape, held, seen); else if (o === 'stays on') { let on = []; const tape = A.tape.map(q => { if (q.held.length) { on = q.held; return q; } return { up: q.up, held: on.filter(i => q.up[i] === (A.tape.find(x => x.held.includes(i)) || q).up[i]) }; }); r = otherwise(N, tape, held, seen, base); }
      else if (typeof o === 'string') { const all = wirings(N, A.rule, A.tape), deep = x => { let t = 0; range(N).forEach(i => { let j = i, k = 0; while (!x[j].lead && k++ < 9) j = x[j].eyes[0]; t += k; }); return t; }, ans = x => { const l = range(N).filter(i => x[i].lead && held[i] === undefined), c = new Set(); for (let m = 0; m < 2 ** l.length; m++) { const v = settle(x, held, Object.fromEntries(l.map((i, k) => [i, m >> k & 1]))); if (Object.entries(seen).every(([i, z]) => v[i] === z)) c.add(range(N).filter(i => held[i] === undefined && seen[i] === undefined).map(i => v[i]).join()); } return [...c]; };
        let use = all; if (o === 'short') { const d = Math.min(...all.map(deep)); use = all.filter(x => deep(x) === d); } if (o === 'unheld') { const touched = new Set(A.tape.flatMap(q => q.held)), u = all.filter(x => range(N).every(i => x[i].lead || touched.has(x[i].eyes[0]) || x[x[i].eyes[0]].lead)); if (u.length) use = u; }
        const l = use.flatMap(ans); if (!l.length) r = null; else if (o === 'most') r = { m: it.answer.map((_, k) => { const up = l.filter(x => x.split(',')[k] === '1').length / l.length; return up > 0.5 ? 1 : up < 0.5 ? 0 : '?'; }) }; else r = { m: it.answer.map((_, k) => new Set(l.map(x => x.split(',')[k])).size > 1 ? '?' : +l[0].split(',')[k]) }; }
      else r = otherwise(N, A.tape, held, seen, Object.assign({}, base, o));
      if (r) { res[name][0]++; if (JSON.stringify(r.m) !== JSON.stringify(it.answer)) res[name][1]++; }
    }
  }
  void any; console.log(`${n} puzzles, with the tests that settle them\n` + 'the reading'.padEnd(50) + 'fits the tape %   says something else %   what speaks against it'); for (const [k, [f, e]] of Object.entries(res)) console.log(k.padEnd(50) + String(Math.round(100 * f / n)).padStart(10) + String(Math.round(100 * e / n)).padStart(20) + '              ' + READINGS[k][1]);
}
if (started(import.meta.url) && flag('readings')) { const TR = load(['setseen']), P = TR.places.setseen, items = [], N = +arg('n', 10); for (const i of P.ideas) for (let l = i.lv[0]; l <= i.lv[1]; l++) for (let s = 1; s <= N; s++) { const it = TR.make('setseen', i.id, l, 7919 * s + l); if (it) items.push(it); } readings(TR, items); }
else if (started(import.meta.url)) run('setseen', 'setseen', check, { spoil: it => { it.answer = it.answer.slice(); it.answer[0] = it.answer[0] === 1 ? 0 : 1; } });
