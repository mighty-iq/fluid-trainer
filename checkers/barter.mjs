/* Second check of Swap your way (barter). Shares no code with the app. It reads what stands on the screen (cart, bubbles, tables, +1 marks, "takes all", the bridge, the bags, how many swaps are left, what melts or eats),
   has a market of its own and looks through everything that can be reached.

   THE MARKET. A stall takes what is in its bubble and gives what is on its table. +1 at the bubble: one more of it after every visit. A letter and +1 at the table: one more for whoever comes straight from the stall with that letter. "All": takes the whole cart, one thing for every so many. The bridge: of every pile the troll keeps half,
   a single thing is safe, and nobody comes back. After every swap one ice cube melts, or the goat eats one thing. A circle: everybody hands their thing to somebody who wants it, the last thing goes to the first one; it may be tapped in either direction.
   Right is every way with the best value there is.

   node checkers/barter.mjs [--n 60] [--ideas a,b] [--sealed] [--spoil]     --spoil empties the table of the last stall on the way */
import { run, started } from './cli.mjs';
const FULL = 45;      // a cart with more things than this: something makes things out of nothing
const sum = a => a.reduce((x, y) => x + y, 0), LET = k => 'ABCDEFGHIJ'[k];

/** One visit of stall k. The new state { c: the cart, far: over the bridge, v: visits, n: swaps }, or null if it can't be done. */
export function visit(d, s, k) {
  const t = d.stalls[k]; if (!t || (d.close !== undefined && s.n >= d.close)) return null; let c = s.c.slice(), far = s.far;
  if (t.half) { if (far) return null; c = c.map(x => x < 2 ? x : Math.ceil(x / 2)); far = true; }
  else {
    if (d.stalls.some(x => x.half) && !!t.far !== far) return null;
    if (t.all) { const got = Math.floor(sum(c) / t.all), o = t.o.findIndex(x => x); if (!got) return null; c = c.map(() => 0); c[o] = got * t.o[o]; }
    else { for (let i = 0; i < c.length; i++) { const need = t.i[i] ? t.i[i] + (t.more ? t.more * s.v[k] : 0) : 0; if (c[i] < need) return null; c[i] -= need; } for (let i = 0; i < c.length; i++) c[i] += t.o[i] + (t.o[i] && t.hot !== undefined && s.from === t.hot ? 1 : 0); }
    const a = d.after; if (a && a.ice !== undefined && c[a.ice] > 0) c[a.ice]--; if (a && a.goat !== undefined && c[a.goat] > 0 && c[a.food] > 0) c[a.food]--;
  }
  const v = s.v.slice(); v[k]++; return { c, far, v, n: s.n + 1, from: k };
}
const begin = d => ({ c: d.have.slice(), far: false, v: d.stalls.map(() => 0), n: 0 });
const key = (d, s) => s.c.join() + '|' + (s.far ? 1 : 0) + '|' + d.stalls.map((t, k) => t.more ? s.v[k] : '').join() + '|' + (d.close !== undefined ? s.n : '') + (d.stalls.some(t => t.hot !== undefined && t.hot === s.from) ? '|straight' : '');
/** Everything that can be reached: { seen: Map key → { s, from, by }, endless }. until: a state that is good enough; two layers behind the first one it stops. */
function all(d, full, until) {
  const s0 = begin(d), seen = new Map([[key(d, s0), { s: s0, from: null, by: -1 }]]); let edge = [s0], endless = false, more = -1;
  while (edge.length && more !== 0) {
    const next = []; if (more > 0) more--;
    for (const s of edge) for (let k = 0; k < d.stalls.length; k++) {
      const t = visit(d, s, k); if (!t) continue; if (sum(t.c) > full) { endless = true; continue; } const id = key(d, t); if (seen.has(id)) continue;
      seen.set(id, { s: t, from: key(d, s), by: k }); next.push(t); if (until && more < 0 && until(t)) more = 2; if (seen.size > 400000) return { seen, endless: true };
    }
    edge = next;
  }
  return { seen, endless };
}
const wayTo = (seen, id) => { const w = []; for (let n = seen.get(id); n && n.by >= 0; n = seen.get(n.from)) w.unshift(n.by); return w; };
/** The longest circles, begun anywhere. */
function circles(d) {
  const out = d.stalls.map(t => t.o.findIndex(x => x)), n = d.stalls.length; let best = 0, ways = [];
  const go = (p, used) => { const last = p[p.length - 1]; if (p.length > 1 && d.stalls[p[0]].w.includes(out[last])) { if (p.length > best) { best = p.length; ways = []; } if (p.length === best) ways.push(p.slice(), p.slice().reverse()); } for (let k = 0; k < n; k++) if (!(used >> k & 1) && d.stalls[k].w.includes(out[last])) go([...p, k], used | 1 << k); };
  for (let k = 0; k < n; k++) go([k], 1 << k); return { best, ways };
}
/** What the best is, from the screen alone: { best, ways, good(state), endless, bags }. */
export function truth(d) {
  if (d.goal === 'ring') return circles(d); const need = d.need || 1, a = d.goal === 'get' ? all(d, 24, s => s.c[d.wish] >= need) : all(d, FULL), list = [...a.seen];
  const best = Math.max(...list.map(([, x]) => x.s.c[d.wish])), good = d.goal === 'bag' ? s => d.bags.some(b => b.join() === s.c.join()) : d.goal === 'get' ? s => s.c[d.wish] >= need : s => s.c[d.wish] === best;
  return { best, good, endless: a.endless && d.goal !== 'get', bags: d.goal === 'bag' ? d.bags.filter(b => list.some(([, x]) => x.s.c.join() === b.join())).length : null, ways: list.filter(([, x]) => good(x.s)).slice(0, 400).map(([id]) => wayTo(a.seen, id)) };
}

export function check(TR, it) {
  const P = TR.places.barter, d = it.data, t = truth(d), out = [], ring = d.goal === 'ring', r = TR.rng('second market ' + it.recipe), n = d.stalls.length, says = w => P.judge(it, w).right, way = w => w.map(LET).join(' ');
  if (t.endless) out.push('the market makes more and more'); if (d.goal === 'bag' && t.bags !== 1) out.push(t.bags + ' bags can be filled'); if (!t.ways.length) out.push('nothing leads to it'); if ((d.goal === 'most' || ring) && t.best !== d.best) out.push(`the best is ${t.best}, the place says ${d.best}`);
  if (!says(it.answer)) out.push('its own answer is wrong'); if (says([])) out.push('no swap at all is right'); for (const w of t.ways.slice(0, 40)) if (!says(w)) out.push('a best way is called wrong: ' + way(w));
  const walk = w => { let s = begin(d); for (const k of w) { s = visit(d, s, k); if (!s) return null; } return s; }, mine = w => { if (ring) return t.ways.some(q => q.join() === w.join()); const s = walk(w); return !!s && t.good(s); };
  for (const [name, a] of [['the quick answer', it.trap && it.trap.answer], ['the answer without the law', it.law && it.law.without]]) if (a) { if (says(a) || mine(a)) out.push(name + ' is right'); if (!ring && !walk(a)) out.push(name + ' can’t be walked'); }
  for (let k = 0; k < 120; k++) {      // any ways, also ones that can't be done
    const w = []; if (ring) { const left = [...Array(n).keys()]; for (let i = 1 + r.int(n); i > 0; i--) w.push(left.splice(r.int(left.length), 1)[0]); }
    else { let s = begin(d); for (let i = 1 + r.int(9); i > 0; i--) { const can = s ? [...Array(n).keys()].filter(j => visit(d, s, j)) : [], j = can.length && r.int(8) ? r.pick(can) : r.int(n); w.push(j); s = s && visit(d, s, j); } }
    if (says(w) !== mine(w)) out.push(`the judge says ${says(w) ? 'right' : 'wrong'}, I say the opposite: ${way(w)}`);
  }
  return out;
}
if (started(import.meta.url)) run('barter', 'barter', check, { spoil: it => { const d = it.data; if (d.goal === 'ring') d.stalls[it.answer[1]].w = []; else { d.stalls[it.answer[it.answer.length - 1]].o = d.have.map(() => 0); if (d.best) d.best++; } } });
