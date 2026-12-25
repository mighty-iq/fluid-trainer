/* Do the same, with a pen that draws: node tests/order-drawing.test.mjs [seeds per idea and height, 30] [--from=0] [--table] [--quick: without the search for shorter rows]
   It has a pen of its own (complex numbers for the square paper, x/y of the plane for the triangles) and tries every shorter row of cards there is.
   1 no shorter row draws a picture of the lists, no two rows of a height draw the same one, no hooked cross · 2 every puzzle: picture, judge, run, sentences · 3 why each sentence is true · 4 players who don't think · 5 the guided puzzles, Show me */
import { load, ok, end } from './load.mjs';
const T = 'order.drawing', TR = load([T]), P = TR.places[T], args = process.argv.slice(2), N = +(args.find(a => /^\d+$/.test(a)) || 30), FROM = +((args.find(a => a.startsWith('--from=')) || '=0').split('=')[1]), once = new Set();
const say = (c, what, key) => { if (!c && once.has(key || what)) return false; if (!c) once.add(key || what); return ok(c, what); }, size = t => t.split(/\s+/).length, pc = (a, b) => Math.round(100 * a / Math.max(1, b));

/* A pen that writes down strokes as pairs of points of the plane. First the row is unrolled into a flat list, then it is walked. */
const parse = t => { let i = 0; const seq = () => { const o = []; while (i < t.length) { const c = t[i++]; if (c === ')') break; o.push(/\d/.test(c) ? { n: +c, l: seq() } : c); } return o; }; const all = []; while (i < t.length) all.push(...seq()); return all; };
const flat = (tree, lap, o) => { for (const c of tree) { if (o.length > 900) break; if (typeof c === 'string') { if (c === 'g') for (let k = 0; k < lap; k++) o.push('s'); else o.push(c); } else for (let k = 1; k <= c.n; k++) flat(c.l, k, o); } return o; };
const pen = (t, tri, x0 = 0, y0 = 0, a0 = 0, inside = () => true) => {      // a0 in turns of the paper
  const n = tri ? 6 : 4, s = [], pts = []; let x = x0, y = y0, a = a0, m = 1, k = 0, off = false; const R = v => Math.round(v * 1000) / 1000;
  for (const c of flat(parse(t), 1, [])) {
    if (c === 'r') a += m; else if (c === 'l') a -= m; else if (c === 'm') m = -m; else if (c === 'i') k = 1 - k;
    else { const w = 2 * Math.PI * a / n, u = R(x + Math.cos(w)), v = R(y + Math.sin(w)); if (!inside(u, v)) { off = true; break; } if (c === 's') s.push([x, y, u, v, k]); x = u; y = v; pts.push([x, y]); }
  }
  return { s, off, at: [x, y, ((a % n) + n) % n], pts };
};
const keyOf = ([a, b, c, d, k]) => (a < c || a === c && b < d ? [a, b, c, d, k] : [c, d, a, b, k]).join(), pic = s => [...new Set(s.map(keyOf))].sort().join(' ');
const swap = t => t.replace(/[rl]/g, c => c === 'r' ? 'l' : 'r');

/* ================= 1: the lists ================= */
const lists = Object.entries(P.ROWS).map(([id, o]) => [id, o, id === 'longer' || id === 'knot' ? 'shrl23456)g' : 'shrl23456)', false]).concat(Object.entries(P.HELD).map(([id, o]) => [id, o.rows, id === 'mirror' ? 'shrl23456m' : id === 'ink' ? 'shrl23456i' : 'shrl23456', !!o.tri]));
/** Four arms round the middle that are all bent the same way: a quarter turn changes nothing, a mirror does, and lines run inside the frame. */
const hooked = s => {
  const L = [...new Set(s.map(keyOf))].map(k => k.split(',').map(Number)), xs = L.flatMap(l => [l[0], l[2]]), ys = L.flatMap(l => [l[1], l[3]]), X = [Math.min(...xs), Math.max(...xs)], Y = [Math.min(...ys), Math.max(...ys)], cx = (X[0] + X[1]) / 2, cy = (Y[0] + Y[1]) / 2, set = f => L.map(l => { const [a, b] = f(l[0] - cx, l[1] - cy), [c, d] = f(l[2] - cx, l[3] - cy); return keyOf([a, b, c, d, l[4]].map(v => v + 0)); }).sort().join(' '), me = set((x, y) => [x, y]);
  if (set((x, y) => [-y, x]) !== me || [(x, y) => [-x, y], (x, y) => [x, -y], (x, y) => [y, x], (x, y) => [-y, -x]].some(f => set(f) === me)) return false;
  return L.some(l => !(l[0] === l[2] && X.includes(l[0]) || l[1] === l[3] && Y.includes(l[1])));
};
let tried = 0; const wants = {};
for (const [id, o, tray, tri] of lists) for (const [lv, l] of Object.entries(o)) {
  const seen = new Map(); say(l.length >= 3 || lists.find(q => q[0] === id)[1] === (P.HELD[id] || {}).rows, `${id} ${lv}: only ${l.length} pictures`);
  for (const a of l) { const p = pen(a, tri), k = pic(p.s); say(!seen.has(k), `${id} ${lv}: ${a} draws the same as ${seen.get(k)}`); seen.set(k, a); say(!hooked(p.s), `${id} ${lv}: ${a} is a hooked cross`); const g = tray + tri; (wants[g] = wants[g] || { tray, tri, m: new Map(), most: 0 }).m.set(k, [a, id + ' ' + lv].concat(wants[g].m.has(k) ? [] : [])); wants[g].most = Math.max(wants[g].most, a.length); }
}
if (!args.includes('--quick')) for (const { tray, tri, m, most } of Object.values(wants)) {
  const go = t => {      // every row, card by card; two turns that cancel each other, an end without a repeat and a repeat without anything are never the shortest way
    if (t && !/[2-6)]$/.test(t)) { tried++; const s = pen(t, tri).s; if (s.length) { const w = m.get(pic(s)); if (w && w[0].length > t.length) say(false, `${w[1]}: ${t} draws the same as ${w[0]}, with fewer cards`); } }
    if (t.length < most - 1) for (const c of tray) { const z = t[t.length - 1]; if (c === 'l' && z === 'r' || c === 'r' && z === 'l' || c === ')' && (/[2-6]/.test(z || '2') || (t.match(/\d/g) || []).length <= (t.match(/\)/g) || []).length)) continue; go(t + c); }
  }; go('');
}
for (let l = 1; l <= 12; l++) ok(TR.ideasFor(T, l).filter(i => !i.law).length >= 2, 'height ' + l + ': too few ideas'); ok(P.ideas.filter(i => i.lv[0] <= 3 && !i.held && i.smile).length * 3 >= P.ideas.filter(i => i.lv[0] <= 3 && !i.held).length, 'the bottom has too little to smile at');

/* ================= 2 to 4: the puzzles ================= */
const LAZY = {
  'the quick row': (d, a, it) => it.trap.answer, 'a square': () => '4sr', 'a square, the other way': () => '4sl', 'as many squares as laps': (d, a) => `${a.match(/\d/)[0]}4sr`, 'stairs': d => '4srsl', 'window': () => '4s3rs', 'window from inside': () => '4r6rs', 'squares in a row': () => '3s4rs',
  'a line as long as it goes': () => '6s', 'comb': () => '4r3rs', 'a frame': () => '4r3s', 'a frame of dashes': () => '4r2hs', 'plus': () => '3r2rs', 'three laps': () => '3srsl', 'the right cards without the last': (d, a) => a.slice(0, -1),
  /* These know the answer but for one thing. They are counted, not forbidden: a lap too many or a turn the other way often draws the same picture. */
  'the right cards, last two changed over': (d, a) => a.length > 2 ? a.slice(0, -2) + a.slice(-1) + a.slice(-2, -1) : null, 'the right cards, turns the other way': (d, a) => /[rl]/.test(a) ? swap(a) : null, 'four laps, whatever it is': (d, a) => /^4/.test(a) ? null : a.replace(/\d/, '4'), 'three laps, whatever it is': (d, a) => /^3/.test(a) ? null : a.replace(/\d/, '3'), 'inside always four': (d, a) => /\d.*[2356]/.test(a) ? a.replace(/(\d.*)\d/, '$14') : null
};
const share = {}, looks = {}, best = {}, times = []; let items = 0, sentences = 0, wrongs = 0;
for (const i of P.ideas) for (let lv = i.lv[0]; lv <= i.lv[1]; lv++) {
  const key = i.id + ' ' + lv, S = share[key] = {}, seen = looks[key] = new Set(), count = {}, pool = [...new Set([].concat(...Object.values((P.ROWS[i.id] || P.HELD[i.id].rows))).flatMap(a => [a, swap(a)]))]; let n = 0;
  for (let s = FROM + 1; s <= FROM + N; s++) {
    const t0 = performance.now(), it = TR.make(T, i.id, lv, s); times.push([performance.now() - t0, key + ' ' + s]); if (!say(it, `${key} ${s}: no puzzle`)) continue; items++; n++;
    const at = `${key} ${s}: `, d = it.data, a = it.answer, bad = TR.lint(it), S3 = Math.sqrt(3) / 2, XY = (x, y) => d.tri ? [x + y / 2, y * S3] : [x, y], H = d.tri ? d.h * S3 : d.h, inside = (x, y) => x >= -0.01 && x <= d.w + 0.01 && y >= -0.01 && y <= H + 0.01, V = d.tri ? 3 : 2, R = v => Math.round(v * 1000) / 1000 + 0;
    say(!bad.length, at + bad.join('; '), key + (bad[0] || '').slice(0, 30)); say(TR.same(TR.remake(it.recipe), it), at + 'can not be remade', key + 'remake'); seen.add(JSON.stringify([d.pen, d.lines, d.w]));
    const [sx, sy] = XY(d.pen[0], d.pen[1]), mine = t => pen(t, d.tri, R(sx), R(sy), d.pen[2], inside), near = k => k.split(' ').map(q => q.split(',').map(v => Math.round(+v * 20) / 20 + 0)).map(l => keyOf(l)).sort().join(' ');
    const want = near([...d.lines].map(k => { const two = k.endsWith('i') ? 1 : 0, [x, y, e] = k.replace('i', '').split(',').map(Number), w = 2 * Math.PI * e / (2 * V), p = XY(x, y); return keyOf([R(p[0]), R(p[1]), R(p[0] + Math.cos(w)), R(p[1] + Math.sin(w)), two]); }).join(' ')), right = t => { const p = mine(t); return t.length > 0 && t.length <= d.max && !p.off && p.s.length > 0 && near(pic(p.s)) === want; };
    say(right(a) && a.length === d.max, at + 'the answer does not draw the picture', key + 'answer'); say(!right(it.trap.answer), at + 'the quick row is right', key + 'trap'); say(size(it.ask) <= 14 && size(d.win) <= 14, at + d.win, key + 'win');
    const r = TR.rng(it.recipe), cards = [...d.tray].flatMap(c => c === 'x' ? ['2', '3', '4', '5', '6'] : [c]), tries = [it.trap.answer, ...pool.filter(t => t.length <= d.max && [...t].every(c => cards.includes(c))).slice(0, 40), ...Array.from({ length: 14 }, () => Array.from({ length: 1 + r.int(d.max) }, () => r.pick(cards)).join(''))];
    for (const t of tries) {
      const g = right(t), j = P.judge(it, t).right; say(g === j, at + t + ': the place says ' + j, key + 'judge'); const x = P.run(it, t, P.fill(it, t)), z = x.steps[x.steps.length - 1]; sentences++; say(size(x.say) <= 14 && x.steps.length < 60, at + t + ': ' + x.say + ' ' + x.steps.length, 'size');
      if (g) { say(x.end === 'right' && x.steps.every(q => q.ok), at + t, 'right'); say(x.say === d.win || /same picture/.test(x.say), at + t + x.say, 'rightsay'); continue; }
      wrongs++; const p = mine(t), W = new Set(want.split(' ')), firstBad = p.s.findIndex(q => !W.has(near(keyOf(q)))), left = W.size - new Set(p.s.map(q => near(keyOf(q)))).size; say(x.end === 'breaks' && z.ok === false, at + t, 'breaks');
      say(firstBad >= 0 ? x.say === 'This line isn’t in the picture.' : p.off ? x.say === 'The pen would leave the paper.' : x.say === (left === 1 ? 'One line was never drawn.' : `${left} lines were never drawn.`), at + t + ': ' + x.say, 'said');
    }
    /* the reason: the row in words read back, and the sentence behind it */
    { const why = P.why(it), [row, ...rest] = why.split('). '), text = (rest.length ? row + ')' : why.split('. ')[0]).toLowerCase(), back = text.replace(/(\d) times \(/g, '$1').replace(/other ink/g, 'i').replace(/step/g, 's').replace(/hop/g, 'h').replace(/right/g, 'r').replace(/left/g, 'l').replace(/grow/g, 'g').replace(/mirror/g, 'm').replace(/[, ]/g, ''), tail = why.slice(text.length + 1).trim(); sentences += 2;
      say(right(back.replace(/\)+$/, '')), at + why + ' → ' + back + ' ' + a + ' ' + JSON.stringify([d.pen, d.w, d.h, d.max, mine(back.replace(/\)+$/, '')).off]), key + 'why'); const p = mine(a), twice = p.s.length - new Set(p.s.map(keyOf)).size, lap = t => pen(t.replace(/^[^2-6]*[2-6]/, '').replace(/\)[^)]*$/, m => /\d.*\)/.test(t.replace(/^[^2-6]*[2-6]/, '')) ? m : ''), d.tri), net = lap(a).at[2], sub = (a.match(/^[^2-6]*[2-6][^2-6]*([2-6])([^)]*)/) || []), cell = sub[2];
      const TRUE = { 'Each lap ends a quarter turn further.': () => [1, 3].includes(net), 'Where the pen hops, a gap stays.': () => p.s.length === new Set(p.s.map(keyOf)).size && /h/.test(a), 'After each lap the pen looks the way it looked before.': () => net === 0, 'A repeat inside a repeat multiplies.': () => /[2-6].*[2-6]/.test(a), 'What stands behind the end card comes once for each side.': () => /\)[rlhs]+$/.test(a), 'The pen walks back over its own line, and that costs nothing.': () => twice > 0, 'The pen walks back over its own lines, and that costs nothing.': () => twice > 0, 'Each tooth is drawn there and back.': () => twice >= +a.match(/\d/)[0] - 1, 'Each lap draws one piece of the edge.': () => twice === 0 && [1, 2, 3].includes(net),
        'The step in front makes every second side longer.': () => /^\d+s+2/.test(a), 'The inner repeat makes a dashed side, the outer one goes round.': () => /^\d.*\dh?s+h*\)/.test(a) || /^42sh?/.test(a), 'The grow card draws one step more in every lap.': () => /g/.test(a), 'In every new round the grow card starts with one step again.': () => /^[2-6][2-6][^)]*g/.test(a), 'A hop is a step without a line.': () => /h/.test(a),
        'The laps overlap, and the small squares are what they leave.': () => twice > 0, 'One lap alone looks odd. The next ones fill its gaps.': () => true, 'The mirror card makes every second lap the other way round.': () => /^\dm?/.test(a), 'The ink card changes the ink, and the next one changes it back.': () => /i/.test(a), 'Each turn is a sixth of the way round.': () => d.tri }[tail];
      const four = /^Four laps close the (big )?square; the pen goes on to where the tail begins\.$/.test(tail), sq = c => { const q = pen('4' + c); return q.at[0] === 0 && q.at[1] === 0 && new Set(q.s.map(keyOf)).size >= 4; };
      if (TRUE) say(TRUE(), at + why, key + 'reason'); else if (four) say(sq(a.match(/[56]([^)]*)\)/)[1]) && /[56][^)]*\)/.test(a), at + why, key + 'reason');
      else if (/^Four laps close a square/.test(tail)) say(sq(cell) && +sub[1] === (/then the pen moves on/.test(tail) ? 4 : /the fifth/.test(tail) ? 5 : 6), at + why, key + 'reason'); else say(tail === 'Together the laps draw every side.' && sub[1] === '3', at + why, key + 'reason'); }
    const h = TR.helps[T].where(it), html = P.plate(it, P.start(it), { w: 336, h: 260 }); sentences++; say(h && html.includes(`data-at="${h.at}"`) && size(h.say) <= 16, at + (h && h.say), key + 'help'); say(P.words(it, P.start(it)).length > 60 && P.tell(it).steps.length <= 14, at + 'words or tell', key + 'words');
    for (const [who, go] of Object.entries(LAZY)) { const c = go(d, a, it); if (!c || c.length > d.max) continue; S[who] = S[who] || [0, 0]; S[who][1]++; if (right(c)) S[who][0]++; } for (const c of pool) if (right(c)) count[c] = (count[c] || 0) + 1;
  }
  const top = Object.entries(count).sort((x, y) => y[1] - x[1])[0]; if (top) { S['from memory'] = [top[1], n]; best[key] = top[0]; }
}

/* ================= 5: the guided puzzles ================= */
const names = ['controls', ...Object.keys(P.script).filter(k => k.startsWith('first_'))]; for (const name of names) { const it = TR.scripted(T, name); ok(it && !TR.lint(it).length, name + ': ' + (it && TR.lint(it).join('; '))); let w = P.start(it); for (const g of it.guide) { ok(size(g.say) <= 20, name + ': ' + g.say); if (g.at !== 'main') { const v = P.tap(it, w, g.at); ok(v !== w, name + ': nothing happens at ' + g.at); w = v; } } ok(P.value(it, w) === it.answer, name + ': the guide leads to ' + P.value(it, w)); }
for (const i of P.ideas) { const need = [...new Set([].concat(...Object.values(P.ROWS[i.id] || P.HELD[i.id].rows)).join(''))], f = P.script['first_' + i.id]; for (const [c, o] of [[')', 'end'], ['g', 'grow'], ['m', 'mirror'], ['i', 'ink']]) if (need.includes(c) && (c !== ')' || i.lv[0] < 10 && need.filter(q => q === ')').length && P.ROWS[i.id] && Object.values(P.ROWS[i.id])[0].every(a => a.includes(')')))) ok(f && f.once === o, `${i.id} needs the guide ${o}`); }

const at = (who, a, b) => { let x = 0, n = 0; for (const [k, S] of Object.entries(share)) { const l = +k.split(' ')[1]; if (l >= a && l <= b && S[who]) { x += S[who][0]; n += S[who][1]; } } return n ? pc(x, n) : '–'; }, spare = 165 * Math.sqrt(0.24 / N);
console.log('players who don’t think, % right first time'.padEnd(46) + '1-2  3-4  5-6  7-8  9-10 11-12'); for (const who of [...Object.keys(LAZY), 'from memory']) console.log('  ' + who.padEnd(44) + [[1, 2], [3, 4], [5, 6], [7, 8], [9, 10], [11, 12]].map(([a, b]) => String(at(who, a, b)).padEnd(5)).join(''));
for (const [k, S] of Object.entries(share)) for (const [who, [x, n]] of Object.entries(S)) { if (n < 8) continue; const v = pc(x, n); if (args.includes('--table') && v > 25) console.log(`    ${k.padEnd(14)} ${who.padEnd(44)} ${v} %${who === 'from memory' ? ' ' + best[k] : ''}`); if (+k.split(' ')[1] > 3 && N >= 25 && !/^the right cards, |whatever|always/.test(who)) ok(v <= 40 + spare, `${k}: ${who} is right in ${v} %${who === 'from memory' ? ' (' + best[k] + ')' : ''}`); }
const few = Object.entries(looks).map(([k, s]) => [s.size, k]).sort((a, b) => a[0] - b[0]); console.log(`fewest different pictures: ${few.slice(0, 4).map(f => `${f[0]} of ${N} (${f[1]})`).join(', ')}`); for (const [s, k] of few) if (N >= 25) ok(s >= N * 0.5, `${k}: only ${s} different pictures of ${N}`);
times.sort((a, b) => a[0] - b[0]); const worst = times[times.length - 1]; ok(times[times.length >> 1][0] < 20, 'making is slow'); console.log(`${items} puzzles, ${wrongs} wrong rows, ${sentences} sentences, ${tried} shorter rows tried; making: middle ${times[times.length >> 1][0].toFixed(1)} ms, worst ${worst[0].toFixed(0)} ms (${worst[1]})`);
end(T);
