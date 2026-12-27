/* The cheapest way: a second solver written from the rules on the screen, a reader for every sentence the place can say, other ways to read the rules, and players who don't plan.
   node tests/routes.test.mjs [seeds] */
import { load, ok, end } from './load.mjs';
const TR = load(['routes']), P = TR.places.routes, N = +process.argv[2] || 40, words = s => s.split(/\s+/).length, range = n => Array.from({ length: n }, (_, i) => i), clock = () => { const c = process.cpuUsage(); return (c.user + c.system) / 1000; };      // time of this process only: other work on the machine doesn't count

/* ---------- the second solver: a walk is a list of stops, the state is worked out from the list again ---------- */
/** What this walk costs line by line under the rule on the screen, or null if it can't be walked. opt: another reading. */
function bill(d, way, opt = {}) {
  const have = new Set(d.things.filter(t => t[0] === way[0]).map(t => t[1])), got = new Set(d.things.map((t, i) => t[0] === way[0] ? i : -1)), used = [], out = []; got.delete(-1); const colour = k => (d.e[k][3] || {}).tram;
  for (let i = 1; i < way.length; i++) {
    const [a, b] = [way[i - 1], way[i]], k = d.e.findIndex(e => (e[0] === a && e[1] === b) || (e[1] === a && e[0] === b && !(e[3] && e[3].one))); if (k < 0) return null;
    const o = d.e[k][3] || {}; let p = d.e[k][2]; if (o.lock && !have.has('key' + o.lock)) return null;
    if (o.mud) p += o.mud * used.filter(u => u[0] === k).length; if (o.blue && have.has('ticket')) p = 1; if (d.change && used.length && colour(used.at(-1)[0]) !== colour(k)) p += d.change; if (opt.end && a === d.goal && i > 1) return null;
    const heavy = have.has('piano'), now = d.things.map((t, j) => t[0] === b ? j : -1).filter(j => j >= 0); for (const j of now) { have.add(d.things[j][1]); got.add(j); }
    if (heavy || (opt.lift && have.has('piano'))) p *= d.heavy; if (d.free && i % d.free === 0) p = 0; if (opt.once && used.some(u => u[0] === k)) p = 0;
    used.push([k, a]); out.push(p);
  }
  const all = d.things.every((t, j) => !(d.need >> j & 1) || got.has(j)); return { out, done: all && (d.goal < 0 || way.at(-1) === d.goal), sum: d.weak ? Math.min(99, ...out) : d.gift ? TR.sum(out) - (opt.ties ? Math.max(0, ...out) * out.filter(x => x === Math.max(...out)).length : Math.max(0, ...out)) : TR.sum(out), state: way.at(-1) + '|' + [...got].sort() + '|' + (d.free ? (way.length - 1) % d.free : '') + '|' + (d.e.some(e => e[3] && e[3].mud) ? d.e.map((e, k) => e[3] && e[3].mud ? used.filter(u => u[0] === k).length : '').join('') : '') + (d.gift ? '|' + Math.max(0, ...out) + (opt.ties ? 'x' + out.filter(x => x === Math.max(...out)).length : '') : '') + (d.change && used.length ? '|' + colour(used.at(-1)[0]) : '') + (opt.once ? '|' + [...new Set(used.map(u => u[0]))].sort((x, y) => x - y) : '') };
}
const beside = (d, at) => d.e.flatMap(e => e[0] === at ? [e[1]] : e[1] === at && !(e[3] && e[3].one) ? [e[0]] : []);
/** The best way that goes on from this one: spreads out by price, one state at a time. turn: which of two equal ways comes first. */
function better(d, way, opt = {}, turn = 1) {
  const shelf = [], seen = new Set(), put = (b, w) => { const c = d.weak ? 99 - b.sum : b.sum; (shelf[c] = shelf[c] || []).push([b, w]); }; put(bill(d, way, opt), way);
  for (let c = 0; c < shelf.length; c++) while (shelf[c] && shelf[c].length) { const [b, w] = turn < 0 ? shelf[c].pop() : shelf[c].shift(); if (seen.has(b.state)) continue; seen.add(b.state); if (b.done) return { sum: b.sum, way: w }; if (w.length > 24) continue; for (const to of beside(d, w.at(-1))) { const x = bill(d, w.concat(to), opt); if (x && !seen.has(x.state)) put(x, w.concat(to)); } }
  return null;
}
const best = (d, opt, turn) => better(d, [0], opt, turn), right = (it, way) => { const b = way && bill(it.data, way); return !!b && b.done && b.sum === it.data.best; };

/** On a phone and on a desktop: a price that whoever stands at a stop would hide by more than a quarter, or null. */
function hidden(d) {
  for (const [W, H, u] of [[366, 483, 48], [470, 560, 48]]) for (const i of range(d.n.length)) {
    const [a, c] = P.side(d, i), x = d.n[i][0] * W / 100 + u * a * 0.84, y = d.n[i][1] * H / 100 + u * c * 0.84, [w, h] = d.weak ? [22, 14] : [10, 20], over = (p, r, q, t) => Math.max(0, Math.min(p + r, q + t) - Math.max(p - r, q - t));
    for (const [p, q, n, o] of d.e) { const r = 11 + (o && (o.lock || o.one) ? 8 : 0) + (o && o.mud ? 9 : 0); if (over(x, w, (d.n[p][0] + d.n[q][0]) * W / 200, r) * over(y, h, (d.n[p][1] + d.n[q][1]) * H / 200, 10.5) > r * 10.5) return `${n} behind the walker at stop ${i}`; }
  }
  return null;
}

/* ---------- is this sentence true? ---------- */
const stops = d => { const o = { 'the house': 0, 'the flag': d.goal }; let k = 0; d.n.forEach((p, i) => { if (i && i !== d.goal) o['ABCDEFGHI'[k++]] = i; }); return o; }, NTH = ['first', 'second', 'third', 'fourth', 'fifth'], NUMS = { two: 2, three: 3, four: 4, five: 5 };
const has = (e, i) => e[0] === i || e[1] === i, line = (d, a, b) => d.e.find(e => has(e, a) && has(e, b));
const priceOf = (d, a, b) => { const e = d.e.find(e => (e[0] === a && e[1] === b) || (e[1] === a && e[0] === b && !(e[3] && e[3].one))); return e ? e[2] : null; };
function trueSay(it, way, say) {
  const d = it.data, b = bill(d, way), S = stops(d); let m;
  if ((m = /^(\d+)\. No way is cheaper\.$/.exec(say))) return !d.weak && b.sum === +m[1] && best(d).sum === +m[1];
  if ((m = /^(\d+) tons get through\. No other way takes more\.$/.exec(say))) return !!d.weak && b.sum === +m[1] && best(d).sum === +m[1];
  if ((m = /^(\d+)\. There is a way for (\d+)\. It turns off (?:at (the house|the flag|[A-I])|at the start)\.$/.exec(say)) || (m = /^(\d+) tons get through\. Another way takes (\d+)\. It turns off (?:at (the house|the flag|[A-I])|at the start)\.$/.exec(say)) || (m = /^(\d+)(?:\. A way for| tons, not) (\d+)(?:\. Better: turn off| turns off) the (\w+) time at (the house|the flag|[A-I])\.$/.exec(say)) && (m = [m[0], m[1], m[2], m[4], m[3]])) { if (b.sum !== +m[1] || best(d).sum !== +m[2] || b.sum === +m[2]) return false; let k = 0; for (let i = 0; i < way.length; i++) { const x = better(d, way.slice(0, i + 1)); if (x && x.sum === +m[2]) k = i; else break; } const visits = way.map((x, i) => x === way[k] ? i : -1).filter(i => i >= 0); return m[4] ? k > 0 && visits.length > 1 && way[k] === S[m[3]] && visits[NTH.indexOf(m[4])] === k : k ? visits.length === 1 && way[k] === S[m[3]] : m[3] === undefined; }
  throw new Error('cannot read: ' + say);
}
/** The least that a way costs which takes the thing at this stop before any other. */
function firstly(d, at) { const other = d.things.map(q => q[0]).filter(x => x !== at), e = d.e.filter(x => !other.includes(x[0]) && !other.includes(x[1])); let low = 999; const to = better(Object.assign({}, d, { e, goal: at, need: 0, heavy: 1 }), [0]); if (to) low = better(d, to.way).sum; return low; }
/** The least up to `cap` of all ways of up to eight lines that `ok` likes. */
function least(d, ok, cap) { let low = cap + 1; const go = w => { const x = bill(d, w); if (!x || x.sum >= low) return; if (x.done) { if (ok(x, w)) low = x.sum; return; } if (w.length < 9) for (const to of beside(d, w.at(-1))) go(w.concat(to)); }; go([0]); return low; }
function trueWhy(it) {
  const d = it.data, S = stops(d), A = it.answer, b = bill(d, A), T = it.trap.answer, t = bill(d, T), say = d.why, own = b.out.join('+') + ' = ' + b.sum, over = s => TR.same(s.split(/, | and /).map(x => S[x]), A.slice(1, -1)), begin = beside(d, 0).map(i => [priceOf(d, 0, i), i]).sort((x, y) => x[0] - y[0]), parcels = A.slice(1).filter((x, i, l) => l.indexOf(x) === i && d.things.some(q => q[0] === x)); let m;
  if ((m = /^Over ([\w, ]+): ([\d+]+ = \d+)\. (.+)$/.exec(say)) && !d.weak && !d.free && !d.gift) {
    if (!over(m[1]) || m[2] !== own) return false; const z = m[3]; let q;
    if ((q = /^The cheap (\d) at the start leads to expensive lines\.$/.exec(z))) return begin[0][0] === +q[1] && +q[1] < 4 && begin.slice(1).every(x => x[0] > +q[1] + 1) && begin.filter(x => x[0] === +q[1]).every(x => better(d, [0, x[1]]).sum > b.sum);
    if ((q = /^Here the cheap (\d) at the flag comes after expensive lines\.$/.exec(z))) { const into = d.e.filter(e => has(e, d.goal)).sort((x, y) => x[2] - y[2]), last = into[0][0] === d.goal ? into[0][1] : into[0][0]; return into[0][2] === +q[1] && into[1][2] > +q[1] && best(Object.assign({}, d, { goal: last })).sum + +q[1] > b.sum; }
    throw new Error('cannot read: ' + say);
  }
  if (d.gift && ((m = /^Over ([\w, ]+?) the (\d) is the free one: ([\d+]+ = \d+)\. The way of small prices costs (\d+)\.$/.exec(say)) || (m = /^Over ([\w, ]+?) the (\d) is free, so it costs (\d+)\. The way of small prices costs (\d+)\.$/.exec(say)))) { const l = b.out.slice().sort((x, y) => x - y), top = l.pop(); return over(m[1]) && top === +m[2] && l.at(-1) < top && m[3] === (l.length > 1 ? A.slice(1).map((x, i) => b.out[i]).filter((x, i, a) => i !== a.indexOf(top)).join('+') + ' = ' + b.sum : String(b.sum)) && t.sum === +m[4] && TR.sum(t.out) === best(Object.assign({}, d, { gift: 0 })).sum; }
  if (d.gift && ((m = /^Over ([\w, ]+?) the (\d) is the free one: ([\d+]+) = (\d+)\. With a 7 or more(?: it is|,) at least (\d+)\.$/.exec(say)) || (m = /^Over ([\w, ]+?) the (\d) is free, so it costs ((\d+))\. With a 7 or more it is at least (\d+)\.$/.exec(say)))) { const l = b.out.slice(), top = Math.max(...l); l.splice(l.indexOf(top), 1); return over(m[1]) && top === +m[2] && top < 7 && m[3] === l.join('+') && (l.length > 1) === /free one/.test(say) && +m[4] === b.sum && least(d, x => Math.max(...x.out) > 6, +m[5]) === +m[5] && t.sum === +m[5]; }
  if (d.change && (m = /^Over ([\w, ]+?): ([\d+]+) = (\d+), (?:with (\d) for (one change|two changes|three changes)|without a change)\. (?:The way of small prices costs|With (no change|one change|two changes) it is at least) (\d+)\.$/.exec(say))) {
    const n = w => w.slice(2).filter((x, i) => line(d, w[i], w[i + 1])[3].tram !== line(d, w[i + 1], x)[3].tram).length, C = ['no change', 'one change', 'two changes', 'three changes'], own = A.slice(1).map((x, i) => priceOf(d, A[i], x)), k = n(A), few = m[6] ? C.indexOf(m[6]) : -1;
    return over(m[1]) && m[2] === own.concat(k ? [3 * k] : []).join('+') && +m[3] === b.sum && (k ? +m[4] === 3 * k && m[5] === C[k] : !m[4]) && t.sum === +m[7] && (few < 0 ? TR.sum(T.slice(1).map((x, i) => priceOf(d, T[i], x))) === best(Object.assign({}, d, { change: 0 })).sum : few === n(T) && few < k && least(d, (x, w) => n(w) <= few, +m[7]) === +m[7]);
  }
  if ((m = /^Over ([\w, ]+?) the (\d) is the free one: ([\d+]+ = \d+)\. The way of small prices costs (\d+)\.$/.exec(say))) return over(m[1]) && Math.max(...A.slice(1).map((x, i) => i % 3 === 2 ? priceOf(d, A[i], x) : 0)) === +m[2] && m[3] === own && t.sum === +m[4] && TR.sum(T.slice(1).map((x, i) => priceOf(d, T[i], x))) === best(Object.assign({}, d, { free: 0 })).sum;
  if ((m = /^One line out and back, then the (\d) is the free one: ([\d+]+ = \d+)\. Without this it is (\d+)\.$/.exec(say))) { let low = 999; const all = w => { const x = bill(d, w); if (x.done) { low = Math.min(low, x.sum); return; } for (const to of beside(d, w.at(-1))) if (!w.includes(to)) all(w.concat(to)); }; all([0]); return [0, 3].some(i => A[i + 2] !== undefined && A[i] === A[i + 2] && priceOf(d, A[i + 2], A[i + 3]) === +m[1] && b.out[i + 2] === 0) && m[2] === own && low === +m[3]; }
  if ((m = /^Seen from the flag, the cheap line leads on every time: ([\d, ]+)\. Together (\d+)\.$/.exec(say))) { const back = A.slice().reverse(); return TR.same(m[1].split(', ').map(Number), b.out.slice().reverse()) && b.sum === +m[2] && back.slice(0, -1).every((x, i) => { const l = beside(d, x).filter(q => q !== back[i - 1]).map(q => [priceOf(d, x, q), q]).sort((p, q) => p[0] - q[0]); return l[0][1] === back[i + 1] && (l.length < 2 || l[1][0] > l[0][0]); }); }
  if ((m = /^Over ([\w, ]+) every bridge can carry (\d+) tons\. The strong ones lead to one for only (\d+)\.$/.exec(say))) return over(m[1]) && b.sum === +m[2] && t.sum === +m[3] && t.out[0] > b.out[0];
  if ((m = /^Round the gate: ([\d+]+ = \d+)\. With the detour to the key it is (\d+)\.$/.exec(say))) return m[1] === own && t.sum === +m[2] && A.slice(1).every((x, i) => !(line(d, x, A[i])[3])) && T.slice(1).some((x, i) => line(d, x, T[i])[3]);
  if ((m = /^First to the (?:(round|square) )?key, then through the gate: ([\d+]+ = \d+)\. Without (?:the|a) gate it is (\d+)\.$/.exec(say))) { const k = A.slice(1).map((x, i) => (line(d, x, A[i])[3] || {}).lock).find(Boolean), at = d.things.find(q => q[1] === 'key' + k)[0]; return m[2] === own && (!m[1] || (m[1] === 'round') === (k === 1)) && A.includes(at) && best(Object.assign({}, d, { e: d.e.filter(e => !(e[3] && e[3].lock)) })).sum === +m[3]; }
  if ((m = /^Fetch the ticket, then (two|three|four|five) blue lines for 1 each: ([\d+]+ = \d+)\. Without it: (\d+)\.$/.exec(say))) { const at = A.indexOf(d.things[0][0]), n = A.slice(at + 1).filter((x, i) => { const e = line(d, x, A[at + i]); return e[3] && e[3].blue; }).length; return at > 0 && n === NUMS[m[1]] && m[2] === own && best(Object.assign({}, d, { things: [] })).sum === +m[3]; }
  if ((m = /^Without the ticket: ([\d+]+ = \d+)\. The detour to it costs more than it saves: (\d+)\.$/.exec(say))) return m[1] === own && !A.includes(d.things[0][0]) && best(Object.assign({}, d, { need: 1 })).sum === +m[2] && t.sum === +m[2];
  if ((m = /^First ([A-I]), then ([\w, ]+): ([\d+]+ = \d+)\. The nearer ([A-I]) first makes it (\d+)\.$/.exec(say))) { const near = i => best(Object.assign({}, d, { goal: i, need: 0 })).sum, first = T.slice(1).find(x => d.things.some(q => q[0] === x)); return TR.same([m[1], ...m[2].split(/, | and /)].map(x => S[x]), parcels) && m[3] === own && first === S[m[4]] && near(first) < near(parcels[0]) && t.sum === +m[5] && firstly(d, first) === +m[5]; }
  if ((m = /^First ([A-I]), then ([A-I]): ([\d+]+ = \d+)\. The other way round it is (\d+)\.$/.exec(say))) return TR.same([S[m[1]], S[m[2]]], parcels) && m[3] === own && t.sum === +m[4] && firstly(d, S[m[2]]) === +m[4];
  if ((m = /^(The parcel first, the piano late|This time the piano first): ([\d+]+ = \d+)\. (The other way round it is|The parcel first makes it) (\d+)\.$/.exec(say))) { const lead = w => d.things.find(q => q[0] === w.slice(1).find(x => d.things.some(z => z[0] === x)))[1]; return m[2] === own && t.sum === +m[4] && lead(A) === (/piano late/.test(m[1]) ? 'parcel' : 'piano') && lead(T) !== lead(A) && firstly(d, d.things.find(q => q[1] === lead(T))[0]) === +m[4]; }
  if ((m = /^From ([A-I]) no line goes to the flag, only one back\. (?:So round it|Over ([\w, ]+)): ([\d+]+ = \d+)\.$/.exec(say))) { const x = S[m[1]]; return A.includes(x) && !beside(d, x).includes(d.goal) && beside(d, d.goal).includes(x) && m[3] === own; }
  if ((m = /^No line leaves ([A-I]), so it comes last\. ([\w, ]+): ([\d+]+ = \d+)\.$/.exec(say))) return !beside(d, S[m[1]]).length && A.at(-1) === S[m[1]] && m[3] === own && (m[2].split(', ').length === A.length - 1 ? TR.same(m[2].split(', ').map(x => S[x]), A.slice(1)) : TR.same(m[2].split(', ').map(x => S[x]), parcels));
  if ((m = /^Not twice over the brown line between (the house|the flag|[A-I]) and (the house|the flag|[A-I]): ([\d+]+ = \d+)\. The second time it costs (\d+), and the whole way (\d+)\.$/.exec(say))) { const e = line(d, S[m[1]], S[m[2]]), on = w => w.slice(1).map((x, i) => has(e, x) && has(e, w[i]) ? i : -1).filter(i => i >= 0), at = on(T), twice = w => w.slice(1).some((x, i) => { const q = line(d, w[i], x); return q[3] && w.slice(1, i + 1).some((y, j) => line(d, w[j], y) === q); }); return m[3] === own && e[3].mud > 0 && at.length > 1 && !twice(A) && t.out[at[1]] === +m[4] && t.sum === +m[5]; }
  if ((m = /^Past the flag and back: ([\d+]+ = \d+)\. Straight to A and then to the flag it is (\d+)\.$/.exec(say))) return m[1] === own && A.slice(0, -1).includes(d.goal) && t.sum === +m[2] && TR.same(T, [0, S.A, d.goal]);
  throw new Error('cannot read: ' + say);
}

/* ---------- other ways to read the rules ---------- */
const READ = { 'a line that was paid is paid (where the screen does not say otherwise)': [d => (d.need || d.things.length) && !/every time you walk|After every walk/.test(d.rule), { once: 1 }], 'the line to the piano costs double too': [d => d.things.some(t => t[1] === 'piano'), { lift: 1 }], 'the flag ends the walk (where the screen does not say otherwise)': [d => d.need && d.goal > 0 && !/walk past the flag/.test(d.rule), { end: 1 }], 'all equally dear lines are free': [d => d.gift, { ties: 1 }] };
/* ---------- players who don't plan. A walk that gets stuck or too long is no answer ---------- */
const go = (d, choose) => { const way = [0]; for (let i = 0; i < 14; i++) { const b = bill(d, way); if (b.done) return way; const l = beside(d, way.at(-1)).map(to => [to, bill(d, way.concat(to))]).filter(x => x[1]), fresh = l.filter(x => !way.includes(x[0])), c = fresh.length ? fresh : l; if (!c.length) return null; way.push(choose(c, way)); } return null; };
const G = d => d.goal >= 0 ? d.goal : d.things[0][0], dist = (d, a, b) => Math.hypot(d.n[a][0] - d.n[b][0], d.n[a][1] - d.n[b][1]), low = f => (l, w) => l.map(x => [f(x, w), x[0]]).sort((a, b) => a[0] - b[0] || a[1] - b[1])[0][1];
const hopTo = (d, pick) => { let way = [0]; const left = new Set(range(d.things.length).filter(i => d.need >> i & 1)); for (let k = 0; k < 6; k++) { if (bill(d, way).done) return way; const c = [...left].filter(i => !way.includes(d.things[i][0])).map(i => better(Object.assign({}, d, { goal: d.things[i][0], need: 0 }), way)).filter(Boolean), x = c.length ? pick(c, way) : d.goal >= 0 ? better(Object.assign({}, d, { need: 0 }), way) : null; if (!x || x.way.length === way.length) return null; way = x.way; } return null; };
const DUMB = {
  'the cheapest next line': d => go(d, low(x => d.weak ? -x[1].out.at(-1) : x[1].out.at(-1))),
  'straight towards the flag': d => go(d, low(x => dist(d, x[0], G(d)))),
  'fewest lines': d => { let l = [[0]]; for (let k = 0; k < 9; k++) { const f = l.find(w => bill(d, w).done); if (f) return f; l = l.flatMap(w => beside(d, w.at(-1)).map(to => w.concat(to)).filter(w2 => bill(d, w2))).slice(0, 6000); } return null; },
  'cheapest line backwards from the flag': d => { if (d.goal < 0) return null; const w = [d.goal]; for (let i = 0; i < 10 && w[0] !== 0; i++) { const l = d.e.filter(e => has(e, w[0])).map(e => [e[2], e[0] === w[0] ? e[1] : e[0]]).filter(x => !w.includes(x[1])).sort((a, b) => (d.weak ? b[0] - a[0] : a[0] - b[0])); if (!l.length) return null; w.unshift(l[0][1]); } const b = bill(d, w); return b && b.done ? w : null; },
  'the nearest errand first': d => d.need ? hopTo(d, (c, w) => c.sort((a, b) => a.sum - b.sum)[0]) : go(d, low(x => dist(d, x[0], G(d)))),
  'the errands in the order of the letters': d => d.need ? hopTo(d, c => c[0]) : go(d, low(x => x[0])),
  'the first letter next': d => go(d, low(x => x[0])),
  'the last letter next': d => go(d, low(x => -x[0])),
  'the dearest next line': d => go(d, low(x => d.weak ? x[1].out.at(-1) : -x[1].out.at(-1))),
  'the shortest next line': d => go(d, low((x, w) => dist(d, x[0], w.at(-1)))),
  'fewest changes, then the cheapest': d => { if (!d.change) return undefined; const x = best(Object.assign({}, d, { change: 50 })); return x && x.way; },
  'over the dearest line there is': d => { if (!d.gift) return undefined; const top = Math.max(...d.e.map(e => e[2])); let low = 999, way = null; const go = w => { const x = bill(d, w); if (x.done) { const p = TR.sum(x.out); if (Math.max(...x.out) === top && p < low) { low = p; way = w; } return; } for (const to of beside(d, w.at(-1))) if (!w.includes(to)) go(w.concat(to)); }; go([0]); return way; },
  'over a line of 7 or more by the fewest lines': d => { if (!d.gift) return undefined; let l = [[0]]; for (let k = 0; k < 8; k++) { const f = l.filter(w => { const b = bill(d, w); return b.done && Math.max(...b.out) > 6; }).sort((a, b) => TR.sum(bill(d, a).out) - TR.sum(bill(d, b).out))[0]; if (f) return f; l = l.flatMap(w => bill(d, w).done ? [] : beside(d, w.at(-1)).filter(to => !w.includes(to)).map(to => w.concat(to))); } return null; },
  'over a line of 7 or more, the cheapest': d => { if (!d.gift) return undefined; let low = 999, way = null; const go = w => { const x = bill(d, w); if (x.done) { const p = TR.sum(x.out); if (Math.max(...x.out) > 6 && p < low) { low = p; way = w; } return; } for (const to of beside(d, w.at(-1))) if (!w.includes(to)) go(w.concat(to)); }; go([0]); return way; },
  'as if every line kept its first price': d => { if (!d.free && !d.heavy && !d.gift && !d.change && !d.e.some(e => e[3] && (e[3].mud || e[3].blue))) return undefined; const plain = Object.assign({}, d, { free: 0, heavy: 1, gift: 0, change: 0, e: d.e.map(e => e[3] && (e[3].mud || e[3].blue) ? e.slice(0, 3) : e) }); const x = best(plain); return x && bill(d, x.way) ? x.way : null; }
};

const score = {}, ideaScore = {}, luck = {}, times = [], rivals = {}, looks = [], memory = {}, said = { n: 0 }, equal = {}, gaps = []; let dice = TR.rng('luck');
const TURNED = /at least \d+\.$/, turned = {};      // gift, change: the kind in which the rule isn't worth a detour
for (const idea of P.ideas) for (let level = idea.lv[0]; level <= idea.lv[1]; level++) {
  const at = idea.id + ' ' + level, pics = new Set(), firsts = {}, L = luck[level] = luck[level] || [0, 0], E = equal[idea.id] = equal[idea.id] || []; let same = 0;
  for (let seed = 1; seed <= N; seed++) {
    const t = clock(), it = TR.make('routes', idea.id, level, seed); times.push(clock() - t); if (!ok(it, at + ' has no puzzle for seed ' + seed)) continue;
    const d = it.data, tag = at + ' seed ' + seed, bad = TR.lint(it); ok(!bad.length, tag + ': ' + bad[0]); ok(TR.same(TR.remake(it.recipe), it), tag + ' comes back from its recipe'); ok(!hidden(d), tag + ': ' + hidden(d));
    const B = best(d); ok(B && B.sum === d.best && right(it, it.answer), `${tag}: the second solver finds ${B && B.sum}, the place says ${d.best}`); ok(P.judge(it, B.way).right && P.same(it, B.way, it.answer), tag + ': every cheapest way counts');
    ok(d.n.length >= 6 && d.n.length <= 10, tag + ': six to ten stops'); ok(new Set(d.e.map(e => [e[0], e[1]].sort().join())).size === d.e.length, tag + ': one line between two stops'); ok(d.n.every((p, i) => d.e.some(e => has(e, i))), tag + ': no lonely stop');
    const tb = bill(d, it.trap.answer); ok(tb && tb.done && (d.weak ? tb.sum < d.best : tb.sum > d.best), tag + ': the trap is dearer'); gaps.push(Math.abs(tb.sum - d.best));
    if (d.gift || d.change) { const q = turned[at] = turned[at] || [0, 0]; q[0]++; if (TURNED.test(d.why)) q[1]++; } pics.add(JSON.stringify([d.n, d.e, d.things])); const f = String(it.answer[1]); firsts[f] = (firsts[f] || 0) + 1;
    for (const [k, fn] of Object.entries(DUMB)) { const w = fn(d); if (w === undefined) continue; const r = w ? right(it, w) : false, q = (score[k] = score[k] || {})[level] = score[k][level] || [0, 0], z = (ideaScore[k] = ideaScore[k] || {})[idea.id] = ideaScore[k][idea.id] || [0, 0]; for (const y of [q, z]) { y[0]++; if (r) y[1]++; } if (k === 'the cheapest next line' && level >= 3) ok(!r, tag + ': going by the cheapest next line is right'); }
    for (let k = 0; k < 25; k++) { const w = go(d, l => l[dice.int(l.length)][0]); L[0]++; if (w && right(it, w)) L[1]++; }
    for (const [k, [when, opt]] of Object.entries(READ)) if (when(d)) { const q = rivals[k] = rivals[k] || [0, 0, 0, []], a = best(d, opt), b = best(d, opt, -1); q[0]++; if (bill(d, it.answer, opt).sum !== a.sum) { q[1]++; if (q[3].length < 3) q[3].push(tag); } else if (!right(it, a.way) || !right(it, b.way)) q[2]++; }
    ok(trueWhy(it), tag + ': why is not true: ' + d.why); said.n++;
    // ways of all kinds: each ends properly, stops where the better one leaves, says true things
    const ways = new Map(); for (let k = 0; k < 60 && ways.size < 12; k++) { const w = go(d, l => l[dice.int(l.length)][0]); if (w) ways.set(w.join(), w); } ways.set('trap', it.trap.answer); ways.set('answer', it.answer);
    for (const w of ways.values()) { const r = P.run(it, w, P.fill(it, w)), g = right(it, w); said.n++; ok(P.judge(it, w).right === g, tag + ' ' + w + ': judged wrongly'); ok(g ? r.end === 'right' && r.steps.every(s => s.ok) && !P.refuted(it, w) : r.end === 'breaks' && r.steps.at(-1).ok === false && P.refuted(it, w).at === r.steps.at(-1).at, tag + ' ' + w + ' ends as ' + r.end); ok(words(r.say) <= 14, tag + ' says too much: ' + r.say); ok(trueSay(it, w, r.say), tag + ' ' + w + ': not true: ' + r.say); ok(!/undefined|null|NaN/.test(r.say + r.steps.map(s => s.show || '').join('')), tag + ': something undefined is drawn'); const last = r.steps.filter(s => s.at === 'sum').at(-1).show; ok(last.includes(d.weak ? `Tons: ${bill(d, w).sum}` : w.length > 2 ? `= ${bill(d, w).sum}` : `>${bill(d, w).sum}<`), tag + ': the purse shows ' + last.replace(/<[^>]+>/g, '')); }
    for (const box of [{ w: 336, h: 286 }, { w: 256, h: 284 }]) { const h = P.plate(it, P.fill(it, it.trap.answer), box) + P.tools(it, P.start(it), box) + P.words(it, P.fill(it, it.answer)) + P.thumb(it, { w: 160, h: 72 }); ok(!/undefined|null|NaN/.test(h), tag + ': something undefined is drawn'); }
    ok(!P.tools(it, P.fill(it, it.answer), { w: 336, h: 110 }).includes(String('= ' + d.best)) && P.tools(it, P.fill(it, it.answer), { w: 336, h: 110 }).replace(/disabled/, '') === P.tools(it, P.fill(it, it.trap.answer), { w: 336, h: 110 }).replace(/disabled/, ''), tag + ': no sum before the walk'); same++;
  }
  looks.push([at, pics.size]); memory[at] = Math.max(...Object.values(firsts)) / N; ok(pics.size >= N * 0.95, at + ': only ' + pics.size + ' different pictures of ' + N); E.push(same);
}
for (let l = 1; l <= 12; l++) ok(TR.ideasFor('routes', l).filter(i => !i.law).length >= 2, 'level ' + l + ' has two ideas without a law');
ok(P.ideas.filter(i => !i.law).length >= 10 && ['back', 'order', 'narrow'].every(x => P.ideas.some(i => i.law && i.law.id === x)), 'ten ideas, three laws');

/* ---------- the fixed puzzles, tapped through ---------- */
for (const name of ['controls', ...Object.keys(P.script)]) {
  const it = TR.scripted('routes', name), d = it.data, bad = TR.lint(it), B = best(d); ok(!bad.length, name + ': ' + bad[0]); ok(TR.same(TR.remake(it.recipe), it), name + ' comes back'); ok(!hidden(d), name + ': ' + hidden(d)); ok(B.sum === d.best && right(it, it.answer), name + ': the best price'); ok(trueWhy(it), name + ': ' + d.why);
  let w = P.start(it); for (const g of it.guide) if (g.at !== 'main') { ok(new RegExp(`data-do="${g.at}" data-at="${g.at}" aria`).test(P.plate(it, w, { w: 336, h: 286 })), name + ': ' + g.at + ' can be tapped'); w = P.tap(it, w, g.at); } ok(P.main(it, w).ready && TR.same(w.way, it.answer), name + ' ends right'); ok(it.guide.every(g => g.say.length <= 80), name + ': short steps');
}
{ const it = TR.make('routes', 'bait', 3, 1), w = P.start(it), a = it.answer, x = P.tap(it, w, 's' + a[1]), y = P.tap(it, x, 's' + a[2]); ok(TR.same(y.way, a.slice(0, 3)) && TR.same(P.tap(it, y, 's' + a[2]).way, a.slice(0, 2)) && TR.same(P.tap(it, y, 'anew').way, [0]) && P.tap(it, w, 's0') === w && P.tap(it, w, 'anew') === w && !P.main(it, y).ready, 'tap on, tap back, start again'); const far = range(it.data.n.length).find(i => i && !beside(it.data, 0).includes(i)); ok(P.tap(it, w, 's' + far) === w, 'no line, no step'); const k = P.keys(it, w); ok(Object.values(k).every(v => v === 'anew' || /^s\d$/.test(v)) && Object.keys(k).some(q => /^Arrow/.test(q)), 'letters and arrows of the keyboard'); }

/* ---------- what a hand-in needs ---------- */
times.sort((a, b) => a - b); const med = times[times.length >> 1], worst = times.at(-1); ok(med < 3 && worst < 200, `speed: ${med.toFixed(2)} ms, worst ${worst.toFixed(0)} ms`);
const few = n => 200 * Math.max(0, Math.sqrt(0.24 / n) - Math.sqrt(0.24 / 40));      // what chance may add when there are fewer than forty puzzles
const two = x => range(6).map(i => { const y = [2 * i + 1, 2 * i + 2].map(l => x[l]).filter(Boolean); return y.length ? `${2 * i + 1}-${2 * i + 2} ${Math.round(100 * TR.sum(y.map(z => z[1])) / TR.sum(y.map(z => z[0])))}%` : ''; }).filter(Boolean).join('  ');
console.log(`make: median ${med.toFixed(2)} ms, worst ${worst.toFixed(0)} ms · sentences read: ${said.n} · the trap costs ${TR.med(gaps)} more at the median`);
console.log('luck (walking at random): ' + two(Object.fromEntries(Object.entries(luck).map(([l, x]) => [l, x])))); for (const [l, x] of Object.entries(luck)) ok(x[1] / x[0] <= 0.25, 'by luck at most one in four, level ' + l);
console.log('fewest different pictures: ' + looks.sort((a, b) => a[1] - b[1]).slice(0, 4).map(x => x.join(': ')).join(' · ') + ` of ${N}`);
console.log('most frequent first stop: ' + Object.entries(memory).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([k, v]) => `${k} ${Math.round(100 * v)}%`).join(' · '));
for (const [k, [a, b, c, l]] of Object.entries(rivals)) console.log(`reading "${k}": says something else in ${b} of ${a} = ${(100 * b / a).toFixed(1)}%, has a second best way that is wrong here in ${(100 * c / a).toFixed(1)}%  ${l.join(' · ')}`);
for (const [k, x] of Object.entries(score)) { const w = Object.entries(ideaScore[k]).map(([i, y]) => [i, 100 * y[1] / y[0]]).sort((a, b) => b[1] - a[1])[0]; console.log(`${k}: ${two(x)}  (most in ${w[0]}: ${Math.round(w[1])}%)`); for (const [l, y] of Object.entries(x)) ok(+l < 4 && !/^over /.test(k) || 100 * y[1] / y[0] < (/^(over a line of 7 or more, the cheapest|fewest changes)/.test(k) ? 50 : 40) + (+l < 4 ? 10 : 0) + few(y[0]), `${k} is right too often at level ${l}: ${Math.round(100 * y[1] / y[0])}%`); }
console.log('gift and change, the kind that isn’t worth it: ' + Object.entries(turned).map(([k, [a, b]]) => `${k}: ${Math.round(100 * b / a)}%`).join(' · ')); for (const [k, [a, b]] of Object.entries(turned)) ok(Math.abs(b / a - 0.52) < 0.14 + 1.5 * Math.sqrt(0.25 / a), `${k}: the kind that isn’t worth it comes in ${Math.round(100 * b / a)}%`);
end('routes');
