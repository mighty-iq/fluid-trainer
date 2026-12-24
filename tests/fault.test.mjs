/* What broke?: a second solver written from the sentences on the screen, a reader for every sentence the place can say, other ways to read the rules, and players who don't think.
   node tests/fault.test.mjs [seeds] */
import { load, ok, end } from './load.mjs';
const TR = load(['fault']), P = TR.places.fault, N = +process.argv[2] || 40, words = s => s.split(/\s+/).length, range = n => Array.from({ length: n }, (_, i) => i), clock = () => { const c = process.cpuUsage(); return (c.user + c.system) / 1000; };      // time of this process only: other work on the machine doesn't count

/* ---------- the second solver: names instead of masks, every set of parts in turn ---------- */
const kindOf = (d, k) => d.n.map((p, i) => [p, i]).filter(([p]) => p[2] === k).map(([, i]) => i);
/** Which windows get nothing if these parts (numbers from 0) are broken. opt: another way to read the rule. */
function dark(d, broken, opt = {}) {
  const parts = kindOf(d, 'p'), wins = kindOf(d, 'w'), bad = new Set(parts.filter((x, i) => broken.includes(i) !== !!(d.off && d.off.includes(i) && !opt.trust)));      // a switch that is off lets nothing through, unless it is one of those
  if (d.net === 'flip') return wins.map(w => { let turns = 0; for (let at = w, e; (e = d.e.find(e => e[1] === at)); at = e[0]) if (bad.has(e[0])) turns++; return opt.once ? turns > 0 : turns % 2 === 1; });      // from the window up to the radio: how often was it turned round?
  if (d.net === 'all' && !opt.any) { const works = i => !bad.has(i) && d.e.filter(e => e[1] === i).every(e => works(e[0])); return wins.map(w => !works(w)); }
  if (opt.needAll) { const works = (i, from) => !bad.has(i) && (d.n[i][2] === 's' || d.e.filter(e => e.includes(i)).map(e => e[0] === i ? e[1] : e[0]).filter(q => q !== from && d.n[q][1] <= d.n[i][1]).every(q => works(q, i))); return wins.map(w => !works(w)); }
  if (d.net === 'two' && !opt.mix) return wins.map(w => { const way = d.n[w][3]; return d.e.some(e => e[2] === way && e.some(q => bad.has(q))); });
  const side = i => d.side ? d.side[i] : 0, colour = {}, find = x => colour[x] === undefined || colour[x] === x ? x : colour[x] = find(colour[x]);
  if (opt.down) { const got = new Set(kindOf(d, 's')); for (let k = 0; k < d.n.length; k++) for (const [a, b] of d.e) for (const [p, q] of [[a, b], [b, a]]) if (got.has(p) && !bad.has(p) && !bad.has(q) && d.n[p][2] !== 'w' && d.n[q][1] >= d.n[p][1]) got.add(q); return wins.map(w => !got.has(w)); }
  const key = (i, t) => i + ':' + (d.net === 'two' ? side(t) : 0); for (const [a, b, t] of d.e) if (!bad.has(a) && !bad.has(b)) { const x = find(key(a, t)), y = find(key(b, t)); if (x !== y) colour[x] = y; }
  return wins.map(w => { const t = d.n[w][3]; return !kindOf(d, 's').some(s => (d.net !== 'two' || side(d.n[s][3]) === side(t)) && find(key(s, d.n[s][3])) === find(key(w, t))); });
}
const steps = d => { const p = kindOf(d, 'p'), D = p.map((_, i) => p.map((_, j) => i === j ? 0 : 99)); for (const [a, b] of d.e) { const i = p.indexOf(a), j = p.indexOf(b); D[i][j] = D[j][i] = 1; } for (const k of range(p.length)) for (const i of range(p.length)) for (const j of range(p.length)) D[i][j] = Math.min(D[i][j], D[i][k] + D[k][j]); return D; };
const clue = d => d.phone ? d.phone.map(x => x === 1 ? 'dark' : x === 0 ? 'lit' : null) : d.seen.map(x => x === 1 ? 'lit' : x === 0 ? 'dark' : null);
const agree = (is, seen) => is.every((x, i) => seen[i] === null || (seen[i] === 'dark') === x);
const swap = (l, [a, b]) => l.map(i => i === a ? b : i === b ? a : i);
function fits(d, set, opt = {}) {
  if (d.candle && !opt.trust) { const is = dark(d, set, opt), lies = is.map((x, i) => x && d.seen[i] === 1 ? i : -1).filter(i => i >= 0); return lies.length === 1 && is.every((x, i) => x || d.seen[i] === 1); }      // everything fits but one light
  if (!agree(dark(d, set, opt), opt.deaf && d.phone ? clue(d).map(x => x === 'lit' ? null : x) : clue(d))) return false; let left = set, gone = [];
  return d.tries.every(t => { if (opt.follow) { if (t.x) left = swap(left, t.x); else { gone = gone.concat(t.f); left = set.filter(i => !gone.includes(i)); } } else left = t.x ? swap(set, t.x) : set.filter(i => !t.f.includes(i)); return agree(dark(d, left, opt), t.seen.map(x => x ? 'lit' : 'dark')); });
}
const pick = (n, k, from = 0) => k ? range(n).slice(from).flatMap(i => pick(n, k - 1, i + 1).map(l => [i, ...l])) : [[]];
const smallest = (d, opt) => { const n = kindOf(d, 'p').length; for (const k of [0, 1, 2, 3, 4]) { const l = pick(n, k).filter(s => fits(d, s, opt)); if (l.length) return l; } return []; };
const near = (D, l, j) => Math.min(...l.map(i => D[i][j])), began = (d, days) => { const D = steps(d); return pick(d.seen.length, d.two || 1).filter(l => d.seen.every((x, j) => (near(D, l, j) <= days) === !!x)); };
const answers = (d, opt) => d.net === 'days' ? began(d, d.days) : smallest(d, opt);
const id = l => l.map(i => 'p' + i).sort(), num = a => a.map(x => +x.slice(1)).sort((x, y) => x - y);
/** The curtains that tell two causes apart. */
const telling = (d, l) => { const a = dark(d, l[0]), b = dark(d, l[1]); return d.seen.map((x, i) => x === 2 && a[i] !== b[i] ? i : -1).filter(i => i >= 0); };

/** On a phone: the letter of a window that a line runs through, or null. */
function crossed(d) {
  if (d.net === 'days') return null; const [C, R] = d.size, n = d.tries.length, high = n ? Math.round(TR.clamp((540 - R * 50) / n, 27, 36)) : 0, W = Math.max(C * 40, Math.min(366 - (n ? 60 : 0), C * (C < 4 ? 104 : 82))), H = Math.max(R * (n ? 42 : 46), Math.min(540 - (n ? n * high + 6 : 0), R * 84, W * 1.5)), v = Math.max(36, Math.min(60, Math.round(Math.min(W / C * 0.92, H / R * 0.72))));
  const X = i => d.n[i][0] * W / 100, Y = i => d.n[i][1] * H / 100;
  for (const [j, k] of d.n.map((q, i) => i).filter(i => d.n[i][2] === 'w').entries()) for (const [a, b] of d.e) {
    const h = d.route === 'bus' && X(a) !== X(b) && Y(a) !== Y(b) ? Y(a) + H / R * (d.n[a][2] === 's' ? 0.45 : 0.5) : null, way = h === null ? [[X(a), Y(a)], [X(b), Y(b)]] : [[X(a), Y(a)], [X(a), h], [X(b), h], [X(b), Y(b)]];
    for (let q = 1; q < way.length; q++) for (let t = 0; t <= 60; t++) { const x = way[q - 1][0] + (way[q][0] - way[q - 1][0]) * t / 60, y = way[q - 1][1] + (way[q][1] - way[q - 1][1]) * t / 60; if (Math.abs(x - X(k)) < 5 && y > Y(k) + v / 2 - 12 && y < Y(k) + v / 2 - 1) return `a line runs through the letter of window ${j + 1}`; }
  }
  return null;
}

/* ---------- is this sentence true? ---------- */
const L = s => 'abcdefghi'.indexOf(s), NUMS = s => s.split(/, | and /).map(x => +x - 1);
function trueSay(it, a, say) {
  const d = it.data, set = num(a), now = d.ask === 'look' || d.net === 'days' ? null : dark(d, set), c = clue(d), mine = (l, any) => l === undefined || l === any ? set.length > 2 : TR.same(NUMS(l), set), own = (x, any) => x && mine(x[1], any) ? [x[0], x[2]] : null, own2 = x => x && mine(x[2]) ? x : null; let m;      // the answer the sentence names is the player's
  if ((m = /^(?:Window|Flower|House|Dish) (\w) would (?:go dark|dry out|be missing) too\. It (?:is|was) (?:lit|fresh|served)\.$/.exec(say)) || (m = own(/^With (.+) asleep, (\w) would never hear it\. But \2 knows\.$/.exec(say), 'these')) || (m = /^Then (\w) would be cut off too\. It is fine\.$/.exec(say)) || (m = /^Then (\w) would sit in the dark and call\. It didn’t\.$/.exec(say))) return now[L(m[1])] && c[L(m[1])] === 'lit';
  if ((m = own2(/^(?:Window|Flower|House|Dish) (\w) is (?:dark|dry|missing)\. With (?:only (.+)|just these) (?:broken|blocked) it (?:keeps its light|still gets water|still gets light|would be served)\.$/.exec(say))) || (m = own(/^With (?:only (.+)|just these) asleep, (\w) would still hear it\. But \2 didn’t\.$/.exec(say))) || (m = own2(/^(\w) is cut off\. With (?:(?:a hole|holes) at (.+)|these holes) it is fine\.$/.exec(say))) || (m = own2(/^A call came from (\w)\. With (?:only (.+)|just these) broken it has light\.$/.exec(say)))) return !now[L(m[1])] && c[L(m[1])] === 'dark';
  if ((m = /^Then window (\w) would be (dark|lit)\. It is (dark|lit)\.$/.exec(say))) return !!d.off && m[2] !== m[3] && now[L(m[1])] === (m[2] === 'dark') && c[L(m[1])] === m[3];
  if ((m = /^Then (\w) would need a candle, too\. There is only one\.$/.exec(say))) return !!d.candle && now[L(m[1])] && c[L(m[1])] === 'lit' && now.some((x, i) => x && c[i] === 'lit' && i !== L(m[1]));
  if (say === 'Then every lit window has light. But one only has a candle.') return !!d.candle && !now.some((x, i) => x && c[i] === 'lit');
  if ((m = /^Number (\d) would know by then\. But \1 doesn’t\.$/.exec(say))) return near(steps(d), set, m[1] - 1) <= d.days && !d.seen[m[1] - 1];
  if ((m = /^Number (\d) knows\. From there it takes longer\.$/.exec(say))) return near(steps(d), set, m[1] - 1) > d.days && !!d.seen[m[1] - 1];
  if ((m = /^Then (\w) would have heard (rain|sun)\. But \1 heard (rain|sun)\.$/.exec(say))) return m[2] !== m[3] && now[L(m[1])] === (m[2] === 'rain') && c[L(m[1])] === (m[3] === 'rain' ? 'dark' : 'lit');
  if ((m = /^With ([\d, and]+) (swapped|new), (\w) (had light|was fresh|was still dark|was still dry|went dark|dried out|knew|still didn’t know|didn’t know)\. (?:Here it (stays dark|goes dark|gets light|keeps its light|stays dry|dries out|gets water|stays fresh)|With this answer \3 (never hears it|knows))\.$/.exec(say))) {
    const at = NUMS(m[1]), t = d.tries.find(t => TR.same(t.x || t.f, at) && !!t.x === (m[2] === 'swapped')), i = L(m[3]), is = dark(d, t.x ? swap(set, t.x) : set.filter(q => !t.f.includes(q)))[i], was = !t.seen[i], first = c[i] === 'dark';
    return is !== was && (/^(had|was f|knew)/.test(m[4]) ? !was : was && (/still/.test(m[4]) ? first : !first)) && (m[6] ? (m[6] === 'knows') === !is : is === /^(stays dark|goes dark|stays dry|dries out)$/.test(m[5]) && first === /^(stays dark|stays dry|gets light|gets water)$/.test(m[5])) && agree(now, c);
  }
  if ((m = /^Everything fits\. But (one alone is|two are|three are) enough\.$/.exec(say))) { const k = ['one alone is', 'two are', 'three are'].indexOf(m[1]) + 1, l = smallest(d); return fits(d, set) && set.length > k && l.length === 1 && l[0].length === k; }
  if (d.ask === 'look') {
    const i = +a[0].slice(1), [A, B] = smallest(d), x = dark(d, A)[i], y = dark(d, B)[i], real = [x, y][d.real], s = l => TR.same(l, A) ? 0 : TR.same(l, B) ? 1 : -1;
    if ((m = /^(Dark|Lit) with ([\d and]+), (dark|lit) with ([\d and]+)\. It is (dark|lit)\.$/.exec(say))) return s(NUMS(m[2])) === 0 && s(NUMS(m[4])) === 1 && (m[1] === 'Dark') === x && (m[3] === 'dark') === y && x !== y && (m[5] === 'dark') === real;
    if ((m = /^(Dark|Lit|\w knows|\w can’t know) in both stories\. That tells you nothing\.$/i.exec(say))) return x === y && /^(Dark|.*can’t know)$/.test(m[1]) === x && (/^(Dark|Lit)$/.test(m[1]) || L(m[1][0].toLowerCase()) === i);
    if ((m = /^With ([\d and]+) asleep (\w) (knows|can’t know), with ([\d and]+) (yes|not)\.(?: (\w) (knows|doesn’t)\.)?$/.exec(say))) return L(m[2]) === i && s(NUMS(m[1])) === 0 && s(NUMS(m[4])) === 1 && (m[3] === 'knows') === !x && (m[5] === 'yes') === !y && x !== y && (!m[6] || (m[7] === 'knows') === !real);
  }
  throw new Error('cannot read: ' + say);
}
const RIGHT = /^(?:A candle in \w, broken: [\d, and]+\. |(?:A \w+|The cat) in \d(?:, (?:a \w+|the cat) in \d)?\. |[\d, and]+: found\. |[\d, and]+ (?:slept|misheard)\. |Number \d began\. |Numbers \d and \d began\. )(?:Every (?:window|flower|house|dish) fits|Everyone fits|Everything fits)\.$/;
function trueWhy(it) {
  const d = it.data, say = d.why, c = clue(d), parts = range(kindOf(d, 'p').length), behind = i => dark(d, [i]), D = c.map(x => x === 'dark'), is = D.map((x, i) => i).filter(i => D[i]), lit = c.map((x, i) => i).filter(i => c[i] === 'lit'), A = d.ask === 'look' ? null : num(it.answer), only = i => is.every(w => behind(i)[w]) && !lit.some(w => behind(i)[w]); let m;
  if ((m = /^Every (?:dark window|dry flower) is behind (\d), and no (?:lit|fresh) one is\.(?: This time the new part did it\.| One fault is enough\.)?$/.exec(say)) || (m = /^Everyone without the news stands behind (\d), and nobody who has it does\.(?: One sleeper is enough\.)?$/.exec(say)) || (m = /^Every missing dish needs (\d), and no served one does\.$/.exec(say)) || (m = /^Every line that is cut runs through (\d), and no other line does\.$/.exec(say))) return only(m[1] - 1) && (!/new part/.test(say) || d.star === m[1] - 1);
  if ((m = /^(?:Window|Flower|Person) (\w) (?:is (?:lit|fresh)|knows it), so (\d) (?:works|was awake)\. Then (?:it takes two|two slept): (\d and \d)\.$/.exec(say))) return c[L(m[1])] === 'lit' && behind(m[2] - 1)[L(m[1])] && is.every(w => behind(m[2] - 1)[w]) && TR.same(NUMS(m[3]), A);
  if ((m = /^A new (\d) changed nothing: no (?:light|water) came as far as that\. (\d) stands before it\.$/.exec(say))) { const q = m[1] - 1, p = m[2] - 1; return TR.same(d.tries.find(t => TR.same(t.f, [q])).seen, d.seen) && dark(d, [p]).every((x, i) => x || !behind(q)[i]) && TR.same([p], A); }
  if ((m = /^The new (\d) brought ([\w, ]+) back\. But ([\w, ]+) stayed (?:dark|dry), so (\d) was broken too\.$/.exec(say))) { const t = d.tries.find(t => TR.same(t.f, [m[1] - 1])), S = s => s.split(/, | and /).map(L); return TR.same(S(m[2]), is.filter(i => t.seen[i])) && TR.same(S(m[3]), is.filter(i => !t.seen[i])) && A.includes(m[4] - 1) && S(m[3]).every(i => behind(m[4] - 1)[i]); }
  if ((m = /^(?:A new (\d)|New parts at ([\d, and]+)) didn’t help, because (\d) was broken as well\. It takes (\d and \d|both)\.$/.exec(say))) { const f = m[1] ? [m[1] - 1] : NUMS(m[2]), t = d.tries.find(t => TR.same(t.f, f) && !t.f.includes(m[3] - 1) && TR.same(t.seen, d.seen)); return !!t && f.some(i => A.includes(i)) && A.includes(m[3] - 1) && (m[4] === 'both' ? TR.same(f.concat(m[3] - 1).sort((x, y) => x - y), A) : TR.same(NUMS(m[4]), A)); }
  if ((m = /^When (\d) and (\d) changed places, the (?:dark|dry spot|silence) changed sides too\. (\d) took it along\.$/.exec(say))) { const t = d.tries.find(t => TR.same(t.x, [m[1] - 1, m[2] - 1])), half = i => d.n[kindOf(d, 'w')[i]][0] < 50; return is.every(half) !== is.some(i => !half(i)) && t.seen.every((x, i) => x || half(i) !== half(is[0])) && t.seen.includes(0) && [m[1], m[2]].includes(m[3]) && TR.same([m[3] - 1], A); }
  if ((m = /^((?:\d and \d(?:, then )?)+) changed places, and nothing changed\. That leaves (\d)\.$/.exec(say))) return m[1].split(', then ').every(s => { const t = d.tries.find(t => TR.same(t.x, NUMS(s))); return t && TR.same(t.seen, d.seen); }) && TR.same([m[2] - 1], A);
  if ((m = /^With (\d) and (\d) swapped ([\w, ]+?) (?:lost the news|dried out|went dark), so (\d) (?:slept|broke)\. Still (?:without it|without the news|dry|dark): ([\w, ]+), so (\d) too\.$/.exec(say))) { const S = s => s.split(/, | and /).map(L), t = d.tries.find(t => TR.same(t.x, [m[1] - 1, m[2] - 1])), w = m[4] - 1, v = m[6] - 1, alone = dark(d, swap([w], t.x)); return TR.same([w, v].sort((x, y) => x - y), A) && t.x.includes(w) && !t.x.includes(v) && TR.same(S(m[3]), lit.filter(i => !t.seen[i])) && S(m[3]).every(i => alone[i]) && S(m[5]).every(i => D[i] && !t.seen[i] && !alone[i]); }
  if ((m = /^One break is not enough, light comes round from the other side\. It takes ([\d, and]+)\.$/.exec(say))) return TR.same(NUMS(m[1]), A) && parts.every(i => !is.every(w => behind(i)[w])) && A.every(i => { const x = dark(d, A.filter(q => q !== i)); return is.some(w => !x[w]); });
  if ((m = /^With one of ([\d, and]+) still working, light would come round to a dark house\.$/.exec(say))) return TR.same(NUMS(m[1]), A) && A.every(i => { const x = dark(d, A.filter(q => q !== i)); return is.some(w => !x[w]); });
  if ((m = /^It was ([\d and]+) or ([\d and]+)\. Only (\w) is different in the two stories\.$/.exec(say))) { const l = smallest(d); return l.length === 2 && TR.same(NUMS(m[1]), l[0]) && TR.same(NUMS(m[2]), l[1]) && TR.same(telling(d, l), [L(m[3])]); }
  if ((m = /^(?:Window|Flower) (\w) is (?:dark|dry) too, and it isn’t behind (\d)\. (?:(\d) stands before them all|It takes (\d and \d)\. The new (\d) may well be fine)\.$/.exec(say))) return D[L(m[1])] && !behind(m[2] - 1)[L(m[1])] && d.star === m[2] - 1 && (m[3] ? only(m[3] - 1) && TR.same([m[3] - 1], A) : TR.same(NUMS(m[4]), A) && !A.includes(d.star) && m[5] - 1 === d.star);
  if ((m = /^Window (\w) has no phone, so its silence says nothing\. (\d) stands before everyone who called\.$/.exec(say))) return d.phone[L(m[1])] === 2 && only(m[2] - 1) && TR.same([m[2] - 1], A);
  if ((m = /^From (\w) nobody called, so it has light and (\d) works\. Then it takes (\d and \d)\.$/.exec(say))) return d.phone[L(m[1])] === 0 && behind(m[2] - 1)[L(m[1])] && is.every(w => behind(m[2] - 1)[w]) && TR.same(NUMS(m[3]), A);
  if ((m = /^No single (?:part is needed for every missing dish and for no served one|place lies on every line that is cut and on no other)\. It takes ([\d, and]+)\.$/.exec(say))) return parts.every(i => !only(i)) && TR.same(NUMS(m[1]), A);
  if ((m = /^From (\d) everyone who knows is at most (one line|two lines) away, and everyone else is further\.$/.exec(say))) { const x = steps(d)[m[1] - 1], k = m[2] === 'one line' ? 1 : 2; return d.seen.every((s, j) => (x[j] <= k) === !!s); }
  if ((m = /^Everyone who knows is at most two lines away from (\d) or (\d), and everyone else is further from both\.$/.exec(say))) { const D = steps(d), l = [m[1] - 1, m[2] - 1]; return TR.same(l, A) && d.seen.every((s, j) => (near(D, l, j) <= 2) === !!s); }
  if ((m = /^(\d) turned sun into rain, and further down (\d) turned it back into sun\. It takes ([\d, and]+)\.$/.exec(say))) { const P0 = kindOf(d, 'p'), up = i => { const l = []; for (let at = P0[i], e; (e = d.e.find(e => e[1] === at)); at = e[0]) l.push(P0.indexOf(e[0])); return l.filter(q => A.includes(q)); }, u = m[1] - 1, v = m[2] - 1; return TR.same(NUMS(m[3]), A) && A.includes(u) && A.includes(v) && !up(u).length && TR.same(up(v), [u]); }
  if ((m = /^Believe every light but (\w), and ([\d, and]+) are enough\.$/.exec(say)) || (m = /^Every window behind (\d) is dark but (\w)\. So the candle is in \2\.$/.exec(say))) { const one = /^Every/.test(say), w = L(one ? m[2] : m[1]), l = one ? [m[1] - 1] : NUMS(m[2]), is = dark(d, l); return !!d.candle && TR.same(l, A) && is[w] && d.seen[w] === 1 && is.every((x, i) => i === w || x === !d.seen[i]); }
  if ((m = /^Window (\w) (is lit, though it stands behind a switch that is off|should be lit, and it is dark)\. (?:It takes ([\d, and]+)|Only (\d) explains it all)\.$/.exec(say))) { const w = L(m[1]), lit = /^is lit/.test(m[2]), should = dark(d, [])[w]; return !!d.off && lit === should && (d.seen[w] === 1) === lit && TR.same(NUMS(m[3] || m[4]), A); }
  throw new Error('cannot read: ' + say);
}

/* ---------- other ways to read the rules. Each gives the smallest causes under that reading ---------- */
const READ = {
  'light only runs down': (d) => d.set === 'village' ? smallest(d, { down: 1 }) : null,
  'a house needs both of its ways': (d) => d.set === 'village' ? smallest(d, { needAll: 1 }) : null,
  'the tries build on each other': (d) => d.tries.length > 1 ? smallest(d, { follow: 1 }) : null,
  'one line is enough for a dish': (d) => d.net === 'all' ? smallest(Object.assign({}, d, { n: d.n.concat([[50, -5, 's']]), e: d.e.concat(d.n.map((p, i) => i).filter(i => !d.e.some(e => e[1] === i)).map(i => [d.n.length, i])) }), { any: 1, down: 1 }) : null,
  'pipes join where they meet': (d) => d.net === 'two' ? smallest(d, { mix: 1 }) : null,
  'the candle is taken for light': (d) => d.candle ? smallest(d, { trust: 1 }) : null,
  'one day more': (d) => d.net === 'days' ? began(d, d.days + 1) : null,
  'one day less': (d) => d.net === 'days' ? began(d, d.days - 1) : null
};
/* ---------- somebody who only hears the words: the map, the clues and the question are read from words() and the ask, nothing else ---------- */
function heard(it) {
  const text = P.words(it, P.start(it)), ask = it.ask, lines = /Lines: ([^.]+)\./.exec(text)[1].split('; '), edge = [], all = /needs every line/.test(text), many = s => s.split(/, | and /), parts = new Set(), ends = [];
  const node = s => { if (/^(part|person|place|switch) \d$/.test(s)) parts.add(s); return s; }, ways = [];
  if (/After (one day|two days)/.test(ask)) {
    const know = new Set(many(/These know: ([^.]+)\./.exec(text)[1])), near = {}; for (const l of lines) { const [a, b] = l.split(' and ').map(x => x.slice(7)); (near[a] = near[a] || []).push(b); (near[b] = near[b] || []).push(a); }
    const all = Object.keys(near), c = (/^Two people/.test(ask) ? all.flatMap((a, i) => all.slice(i + 1).map(b => [a, b])) : all.map(a => [a])).filter(l => { let s = new Set(l); for (let k = 0; k < (/two days/.test(ask) ? 2 : 1); k++) s = new Set([...s, ...[...s].flatMap(x => near[x])]); return s.size === know.size && [...s].every(x => know.has(x)); }); return c.length === 1 ? c[0].map(x => 'p' + (x - 1)).sort() : c;
  }
  for (const l of lines) { let m; if ((m = /^(?:light|water|the phone line) runs through (.+) to (?:window|flower|phone) (\w)$/.exec(l))) { ways.push([many(m[1]).map(node), m[2]]); } else if ((m = /^from (.+?) to (.+)$/.exec(l))) for (const b of many(m[2])) edge.push([node(m[1]), node(b)]); else { const [a, b] = l.split(' and '); edge.push([node(a), node(b)]); } }
  const off0 = new Set(many((/ Off: ([^,]+(?:, \d)* and \d|\d), all others/.exec(text) || /Off: ([\d, and]+), all others/.exec(text) || [, ''])[1]).filter(Boolean).map(x => 'switch ' + x)), one = /One lit window only has a candle/.test(text), names = [...parts].sort(), end = x => /^(window|flower|person|house|dish) [a-i]$/.test(x), off = hit => {      // the letters that get nothing
    const gone = new Set([...parts].filter(p => hit.has(p) !== off0.has(p)));
    if (ways.length) return new Set(ways.filter(w => w[0].some(p => gone.has(p))).map(w => w[1]));
    const nodes = [...new Set(edge.flat())]; if (/passes on the opposite/.test(text)) { const rain = x => { const e = edge.find(e => e[1] === x); return e ? rain(e[0]) !== gone.has(x) : false; }; return new Set(nodes.filter(x => end(x) && rain(x)).map(x => x.at(-1))); } if (all) { const on = {}, ok = x => on[x] === undefined ? on[x] = !gone.has(x) && edge.filter(e => e[1] === x).every(e => ok(e[0])) : on[x]; return new Set(nodes.filter(x => end(x) && !ok(x)).map(x => x.at(-1))); }
    const got = new Set(['the source']), todo = ['the source']; while (todo.length) { const a = todo.pop(); for (const [x, y] of edge) for (const [u, v] of [[x, y], [y, x]]) if (u === a && !got.has(v) && !gone.has(v)) { got.add(v); if (!end(v)) todo.push(v); } } return new Set(nodes.filter(x => end(x) && !got.has(x)).map(x => x.at(-1)));
  };
  const state = s => { const o = {}; for (const m of s.matchAll(/\b([a-i]):? (dark|lit|dry|fresh|missing|served|cut off|fine|never heard the news|knows the news|heard rain|heard sun|called|did not call|has no phone|behind a curtain|was not asked yet)/g)) o[m[1]] = /^(dark|dry|missing|cut off|never|heard rain|called)/.test(m[2]) ? 0 : /^(has no|behind|was not)/.test(m[2]) ? 2 : 1; return o; }, fit = (o, d) => Object.entries(o).every(([k, x]) => x === 2 || d.has(k) === !x);
  const tail = text.slice(text.indexOf('Lines: ')).split(/ Try \d, /), first = state(tail[0].slice(tail[0].indexOf('. ') + 2)), noun = names[0].split(' ')[0] + ' ', rows = tail.slice(1).map(t => { const m = /^(?:(\d) and (\d) changed places|new ([\d, and]+)):/.exec(t); return { x: m[1] && [noun + m[1], noun + m[2]], f: m[3] && many(m[3]).map(q => noun + q), o: state(t.slice(m[0].length)) }; });
  const good = l => (one ? (x => { const o = Object.entries(first).filter(([k, v]) => x.has(k) === !!v); return o.length === 1 && o[0][1] === 1; })(off(new Set(l))) : fit(first, off(new Set(l)))) && rows.every(t => fit(t.o, off(new Set(t.x ? l.map(p => p === t.x[0] ? t.x[1] : p === t.x[1] ? t.x[0] : p) : l.filter(p => !t.f.includes(p))))));
  const pick = (k, from) => k ? names.slice(from).flatMap((p, i) => pick(k - 1, from + i + 1).map(q => [p, ...q])) : [[]], code = l => l.map(p => 'p' + (p.split(' ')[1] - 1)).sort();
  for (let k = 1; k < 5; k++) { const l = pick(k, 0).filter(good); if (!l.length) continue; if (!/would fit/.test(ask)) return l.length === 1 ? code(l[0]) : null; const [a, b] = l.map(x => off(new Set(x))); return l.length === 2 ? Object.keys(first).filter(q => first[q] === 2 && a.has(q) !== b.has(q)).map(q => 'w' + L(q)) : null; }
  return null;
}
/* ---------- players who don't think ---------- */
const spot = (d, i) => { const q = d.n[kindOf(d, 'w')[i]]; return [q[0] * d.size[0], q[1] * d.size[1]]; }, close = (d, i) => Math.min(...darks(d).map(j => Math.hypot(spot(d, i)[0] - spot(d, j)[0], spot(d, i)[1] - spot(d, j)[1]))), look = f => d => d.ask === 'look' ? ['w' + f(d, hidden(d))] : null, least = (l, f) => l.map(i => [f(i), i]).sort((a, b) => a[0] - b[0] || a[1] - b[1])[0][1];
const above = (d, w) => { let at = kindOf(d, 'w')[w]; for (let k = 0; k < 9; k++) { const e = d.e.filter(e => e[1] === at || (d.set === 'village' && e[0] === at)); if (!e.length) return null; at = e[0][1] === at ? e[0][0] : e[0][1]; if (d.n[at][2] === 'p') return kindOf(d, 'p').indexOf(at); if (d.set === 'village') break; } const X = d.n[kindOf(d, 'w')[w]]; return kindOf(d, 'p').map((q, i) => [Math.hypot(d.n[q][0] - X[0], d.n[q][1] - X[1]), i]).sort((a, b) => a[0] - b[0])[0][1]; };
const darks = d => d.net === 'days' ? [] : clue(d).map((x, i) => x === 'dark' ? i : -1).filter(i => i >= 0), hidden = d => d.seen.map((x, i) => x === 2 ? i : -1).filter(i => i >= 0), far = (d, i, l) => { const X = d.n[kindOf(d, 'w')[i]]; return Math.min(...l.map(j => { const Y = d.n[kindOf(d, 'w')[j]]; return Math.hypot(X[0] - Y[0], X[1] - Y[1]); })); };
const cover = (d, i, l) => l.filter(w => dark(d, [i])[w]).length, n = d => kindOf(d, 'p').length;
const DUMB = {
  'the first one': d => d.ask === 'look' ? ['w' + hidden(d)[0]] : ['p0'],
  'the last one': d => d.ask === 'look' ? ['w' + hidden(d).at(-1)] : ['p' + (n(d) - 1)],
  'the one in the middle': d => d.ask === 'look' ? ['w' + hidden(d)[hidden(d).length >> 1]] : ['p' + (n(d) >> 1)],
  'right before the first dark window': d => d.ask === 'look' ? ['w' + hidden(d).sort((a, b) => far(d, a, darks(d)) - far(d, b, darks(d)))[0]] : d.net === 'days' ? ['p' + d.seen.indexOf(1)] : ['p' + above(d, darks(d)[0])],
  'one for every dark window': d => d.ask === 'look' ? ['w' + hidden(d).sort((a, b) => far(d, b, darks(d)) - far(d, a, darks(d)))[0]] : d.net === 'days' ? ['p' + d.seen.lastIndexOf(1)] : id([...new Set(darks(d).map(w => above(d, w)))]),
  'before all dark ones, never mind the lit': d => { if (d.ask === 'look') return ['w' + hidden(d)[1]]; if (d.net === 'days') return ['p' + d.seen.map((x, i) => [x * steps(d)[i].filter(q => q === 1).length, -i]).sort((a, b) => b[0] - a[0] || b[1] - a[1]).map(x => -x[1])[0]]; const l = darks(d), c = range(n(d)).filter(i => cover(d, i, l) === l.length).sort((a, b) => dark(d, [a]).filter(x => x).length - dark(d, [b]).filter(x => x).length); return ['p' + (c.length ? c[0] : range(n(d)).sort((a, b) => cover(d, b, l) - cover(d, a, l))[0])]; },
  'greedy: most dark ones first': d => { if (d.ask === 'look') return ['w' + hidden(d).at(-2)]; if (d.net === 'days') return ['p0']; let l = darks(d); const o = []; while (l.length && o.length < 4) { const i = range(n(d)).sort((a, b) => cover(d, b, l) - cover(d, a, l))[0]; if (!cover(d, i, l)) break; o.push(i); l = l.filter(w => !dark(d, [i])[w]); } return id(o.length ? o : [0]); },
  'tries set after set until one fits (that is the task)': d => { if (d.ask === 'look') return ['w' + hidden(d)[0]]; if (d.net === 'days') return ['p0']; const e = Object.assign({}, d, { tries: [] }); for (let m = 1; m < 1 << n(d); m++) { const l = range(n(d)).filter(i => m >> (n(d) - 1 - i) & 1); if (fits(e, l)) return id(l); } return ['p0']; },
  'never looks at the rows under the map': d => d.tries.length ? id(smallest(Object.assign({}, d, { tries: [] }))[0]) : null,
  'every part that the rows name': d => d.tries.length ? id([...new Set(d.tries.flatMap(t => t.f || t.x))].sort((a, b) => a - b)) : null,
  'the one part that fits most windows': d => d.ask !== 'broke' ? null : ['p' + least(range(n(d)), i => { const x = dark(d, [i]); return clue(d).filter((c, w) => c !== 'any' && (c === 'dark') !== !!x[w] && (c === 'dark' || c === 'lit')).length; })],
  'the part right above most dark ones': d => { if (d.ask !== 'broke') return null; const up = i => darks(d).filter(w => d.e.some(e => e[0] === kindOf(d, 'p')[i] && e[1] === kindOf(d, 'w')[w])).length; return ['p' + least(range(n(d)), i => -up(i))]; },
  'the curtain right before the first dark window': look((d, l) => { const b = l.filter(i => i < darks(d)[0]); return b.length ? b.at(-1) : l[0]; }),
  'the curtain before a dark one in its row, else the nearest': look((d, l) => { const b = d.shape === 'floors' ? l.filter(i => darks(d).some(j => spot(d, i)[1] === spot(d, j)[1] && spot(d, i)[0] < spot(d, j)[0])) : []; return least(b.length ? b : l, i => close(d, i)); }),
  'the curtain nearest to a dark one': look((d, l) => least(l, i => close(d, i))),
  'what was changed last, or is new': d => d.ask === 'look' ? ['w' + hidden(d)[0]] : d.star !== undefined ? ['p' + d.star] : d.tries.length ? id(d.tries.at(-1).f || [d.tries.at(-1).x[0]]) : ['p0'],
  'the part with most lines': d => d.ask === 'look' ? ['w' + hidden(d)[1]] : ['p' + kindOf(d, 'p').map((q, i) => [d.e.filter(e => e.includes(q)).length, -i]).sort((a, b) => b[0] - a[0] || b[1] - a[1]).map(x => -x[1])[0]]
};

const score = {}, ideaScore = {}, luck = {}, times = [], rivals = {}, memory = {}, looks = [], said = { n: 0, bad: 0 }, kinds = {};
const pair = l => (l + 1) >> 1;
for (const idea of P.ideas) for (let level = idea.lv[0]; level <= idea.lv[1]; level++) {
  const at = idea.id + ' ' + level, pics = new Set(), common = {}, where = {};
  for (let seed = 1; seed <= N; seed++) {
    const t = clock(), it = TR.make('fault', idea.id, level, seed); times.push(clock() - t); if (!ok(it, at + ' has no puzzle for seed ' + seed)) continue;
    const d = it.data, tag = at + ' seed ' + seed, bad = TR.lint(it); ok(!bad.length, tag + ': ' + bad[0]); ok(TR.same(TR.remake(it.recipe), it), tag + ' comes back from its recipe'); ok(!crossed(d), tag + ': ' + crossed(d)); { const h = heard(it); ok(TR.same(h, it.answer), tag + ': from the words alone the answer is ' + JSON.stringify(h) + ', not ' + it.answer); }
    const l = answers(d); if (d.ask === 'look') { ok(l.length === 2 && TR.same(telling(d, l).map(i => 'w' + i), it.answer), tag + ': two stories and one telling curtain'); ok(hidden(d).length >= 4, tag + ': four curtains at least'); } else ok(l.length === 1 && TR.same(id(l[0]), it.answer), tag + ': the second solver finds ' + JSON.stringify(l));
    ok(kindOf(d, 'p').length <= 9 && kindOf(d, 'w').length <= 9, tag + ': nine parts at most'); ok(it.trap && !P.judge(it, it.trap.answer).right, tag + ': a trap');
    const count = d.ask === 'look' ? hidden(d).length : n(d); (luck[pair(level)] = luck[pair(level)] || []).push(1 / count);
    pics.add(JSON.stringify([d.set, d.n, d.e, d.seen, d.phone, d.tries, d.star])); common[it.answer.join()] = (common[it.answer.join()] || 0) + 1; const wn = d.why.replace(/\d|\b[a-i]\b/g, '#').replace(/#(, #)*( and #)?/g, '#'); where[wn] = (where[wn] || 0) + 1;
    for (const [k, f] of Object.entries(DUMB)) { const a = f(d); if (!a) continue; const right = P.judge(it, a).right, q = idea.held ? null : ((score[k] = score[k] || {})[level] = score[k][level] || [0, 0]), z = (ideaScore[k] = ideaScore[k] || {})[idea.id] = ideaScore[k][idea.id] || [0, 0]; for (const y of [q, z]) if (y) { y[0]++; if (right) y[1]++; } }
    for (const [k, f] of Object.entries(READ)) { const x = f(d); if (!x) continue; const q = rivals[k] = rivals[k] || [0, 0, []]; q[0]++; const say = d.ask === 'look' ? x.length === 2 && telling(d, x).length === 1 && !TR.same(telling(d, x).map(i => 'w' + i), it.answer) : x.length === 1 && !TR.same(id(x[0]), it.answer); if (say) { q[1]++; if (q[2].length < 3) q[2].push(tag); } }
    // every sentence is true, every wrong answer ends properly
    ok(trueWhy(it), tag + ': why is not true: ' + d.why); said.n++;
    if (seed <= 25) { const all = d.ask === 'look' ? hidden(d).map(i => ['w' + i]) : d.ask === 'start' ? pick(n(d), d.two || 1).map(id) : pick(n(d), 1).concat(pick(n(d), 2), pick(n(d), 3).filter((_, i) => i % 5 === seed % 5)).map(id);
      for (const a of all) { const r = P.run(it, a, P.fill(it, a)), right = P.judge(it, a).right, f = P.refuted(it, a); said.n++; ok(right ? r.end === 'right' && r.steps.every(s => s.ok) && !f : r.end === 'breaks' && r.steps.at(-1).ok === false, tag + ' ' + a + ' ends as ' + r.end); ok(words(r.say) <= 14, tag + ' says too much: ' + r.say); ok(right && d.ask !== 'look' ? RIGHT.test(r.say) : trueSay(it, a, r.say), tag + ' ' + a + ': not true: ' + r.say); if (f && d.ask === 'broke') ok(r.steps.at(-1).at === f.at, tag + ': the run stops where the answer is refuted'); ok(!/undefined|null|NaN/.test(r.say + r.steps.map(s => s.show || '').join('')), tag + ': something undefined is drawn'); } }
    for (const box of [{ w: 336, h: 200 }, { w: 256, h: 284 }]) ok(!/undefined|null|NaN/.test(P.plate(it, P.fill(it, it.trap.answer), box) + P.tools(it, P.start(it), box) + P.words(it, P.fill(it, it.answer)) + P.thumb(it, { w: 160, h: 72 })), tag + ': something undefined is drawn');
  }
  looks.push([at, pics.size]); memory[at] = [Math.max(...Object.values(common)) / N, Math.max(...Object.values(where)) / N, Object.keys(where).length]; ok(pics.size >= N * (N > 60 ? 0.6 : 0.8), at + ': only ' + pics.size + ' different pictures of ' + N);
}
for (let l = 1; l <= 12; l++) ok(TR.ideasFor('fault', l).filter(i => !i.law && !i.held).length >= 2, 'level ' + l + ' has two ideas without a law');
ok(P.ideas.filter(i => i.held && !i.spare).length === 4 && P.ideas.filter(i => !i.held && !i.law).length >= 10, 'ten ideas and four that are held back');
/* what is held back grows from stage to stage: levels 3 and 4 · 5 to 7 · 8 and 9 */
{ const rowsOf = d => new Set(kindOf(d, 'p').map(i => d.n[i][1])).size, SIZE = { kitchen: (d, it) => [rowsOf(d), kindOf(d, 'w').length, it.answer.length], hole: (d, it) => [d.side.length, new Set(d.side).size, it.answer.length], gossip: d => [d.days, d.two || 1], turned: (d, it) => [n(d), it.answer.length], candle: (d, it) => [n(d), it.answer.length], stuck: (d, it) => [n(d), it.answer.length] }, WANT = { kitchen: [[[2, 2], [4, 4], [1, 1]], [[3, 3], [5, 5], [1, 1]], [[3, 4], [6, 6], [2, 3]]], hole: [[[4, 5], [2, 2], [1, 1]], [[5, 5], [2, 2], [2, 2]], [[6, 6], [3, 3], [2, 3]]], gossip: [[[1, 1], [1, 1]], [[2, 2], [1, 1]], [[2, 2], [2, 2]]], turned: [[[5, 6], [2, 3]], [[7, 8], [2, 4]], [[9, 9], [3, 5]]], candle: [[[5, 6], [1, 2]], [[7, 8], [1, 2]], [[9, 9], [2, 3]]], stuck: [[[5, 6], [1, 2]], [[7, 8], [1, 2]], [[9, 9], [2, 3]]] };
  for (const id in SIZE) for (let l = 3; l <= 9; l++) for (let s = 1; s <= 30; s++) { const it = TR.make('fault', id, l, s * 31), v = SIZE[id](it.data, it); ok(v.every((x, i) => x >= WANT[id][l < 5 ? 0 : l < 8 ? 1 : 2][i][0] && x <= WANT[id][l < 5 ? 0 : l < 8 ? 1 : 2][i][1]), `${id} level ${l}: its size is ${v}`); } }
{ const wires = i => { const it = TR.make('fault', i.id, i.lv[0], 1).data; return (it.candle ? 'candle' : it.off ? 'switches' : it.net) + '/' + it.shape; }, open = new Set(P.ideas.filter(i => !i.held).flatMap(i => range(12).map(s => { const d = TR.make('fault', i.id, i.lv[0], s + 1).data; return d.net; }))); for (const i of P.ideas.filter(i => i.held)) { const w = wires(i); kinds[i.id] = w; ok(!open.has(w.split('/')[0]), i.id + ' asks for nothing that isn’t trained: ' + w); } }

/* ---------- the fixed puzzles, tapped through ---------- */
for (const name of ['controls', ...Object.keys(P.script)]) {
  const it = TR.scripted('fault', name), d = it.data, bad = TR.lint(it), l = answers(d); ok(!bad.length, name + ': ' + bad[0]); ok(TR.same(TR.remake(it.recipe), it), name + ' comes back'); ok(!crossed(d), name + ': ' + crossed(d)); ok(TR.same(heard(it), it.answer), name + ': from the words alone ' + JSON.stringify(heard(it))); ok(d.ask === 'look' ? l.length === 2 && TR.same(telling(d, l).map(i => 'w' + i), it.answer) : l.length === 1 && TR.same(id(l[0]), it.answer), name + ': one answer');
  let w = P.start(it); for (const g of it.guide) if (g.at !== 'main') { ok(P.plate(it, w, { w: 336, h: 270 }).includes(`data-do="${g.at}"`), name + ': ' + g.at + ' is there'); w = P.tap(it, w, g.at); } ok(P.main(it, w).ready && P.judge(it, P.value(it, w)).right, name + ' ends right'); ok(it.guide.every(g => g.say.length <= 80), name + ': short steps'); const say = P.run(it, it.answer, w).say; ok(d.ask === 'look' ? trueSay(it, it.answer, say) : RIGHT.test(say), name + ': ' + say);
}
{ const it = TR.make('fault', 'shared', 2, 1), w = P.start(it), a = P.tap(it, w, 'p1'), b = P.tap(it, a, 'p0'); ok(TR.same(b.set, ['p0', 'p1']) && TR.same(P.tap(it, b, 'p1').set, ['p0']) && P.tap(it, w, 'zz') === w && !P.main(it, w).ready && P.main(it, a).ready, 'a tap chooses, a second tap takes back'); ok(TR.same(P.keys(it, w)['2'], 'p1'), 'the keys are the numbers'); }
{ const it = TR.make('fault', 'curtain', 9, 1), h = hidden(it.data), a = P.tap(it, P.start(it), 'w' + h[0]), b = P.tap(it, a, 'w' + h[1]); ok(TR.same(b.set, ['w' + h[1]]), 'only one curtain at a time'); }

/* after a miss: the old choice is still there, the fixer names it until it is gone, and only then */
{ const it = TR.make('fault', 'shared', 2, 1), bad = it.trap.answer[0], w = P.run(it, [bad]).work, n = +bad.slice(1) + 1, box = { w: 336, h: 62 }, next = P.tap(it, w, it.answer[0]), clean = P.tap(it, next, bad); ok(P.tools(it, w, box).includes(`${n} is still chosen. Tap it again to take it back.`) && P.tools(it, next, box).includes(`${n} is still chosen`) && !P.tools(it, clean, box).includes('still chosen') && TR.same(P.value(it, clean), it.answer), 'the old choice is named until it is taken back'); }

/* ---------- what a hand-in needs ---------- */
times.sort((a, b) => a - b); const med = times[times.length >> 1], worst = times.at(-1); ok(med < 3 && worst < 200, `speed: ${med.toFixed(2)} ms, worst ${worst.toFixed(0)} ms`);
console.log(`make: median ${med.toFixed(2)} ms, worst ${worst.toFixed(0)} ms · sentences read: ${said.n}`);
console.log('luck: ' + Object.entries(luck).map(([p, l]) => `${2 * p - 1}-${2 * p}: ${Math.round(100 * TR.sum(l) / l.length)}% (most ${Math.round(100 * Math.max(...l))}%)`).join('  ')); ok(Object.values(luck).every(l => Math.max(...l) <= 0.25), 'by luck at most one in four');
console.log('fewest different pictures: ' + looks.sort((a, b) => a[1] - b[1]).slice(0, 4).map(x => x.join(': ')).join(' · ') + ` of ${N}`);
console.log('most frequent answer: ' + Object.entries(memory).sort((a, b) => b[1][0] - a[1][0]).slice(0, 6).map(([k, v]) => `${k} ${Math.round(100 * v[0])}%`).join(' · '));
for (const [k, [a, b, c]] of Object.entries(rivals)) console.log(`reading "${k}": says something else in ${b} of ${a} = ${(100 * b / a).toFixed(1)}%  ${c.join(' · ')}`);
for (const [k, x] of Object.entries(score)) { const v = Object.entries(x).map(([p, y]) => [+p, 100 * y[1] / y[0]]), two = range(6).map(i => { const y = [2 * i + 1, 2 * i + 2].map(l => x[l]).filter(Boolean); return y.length ? `${2 * i + 1}-${2 * i + 2} ${Math.round(100 * TR.sum(y.map(z => z[1])) / TR.sum(y.map(z => z[0])))}%` : ''; }).filter(Boolean), w = Object.entries(ideaScore[k]).map(([i, y]) => [i, 100 * y[1] / y[0]]).sort((a, b) => b[1] - a[1])[0]; console.log(`${k}: ` + two.join('  ') + `  (most in ${w[0]}: ${Math.round(w[1])}%)`); if (!/the task/.test(k)) for (const [p, y] of v) ok(p < 4 || y < 40, `${k} is right too often at level ${p}: ${Math.round(y)}%`); }
end('fault');
