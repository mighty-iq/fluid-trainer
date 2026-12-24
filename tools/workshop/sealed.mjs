/* The sealed puzzles: chooses them and writes data/sealed.js (docs/dev/CONTRACTS-LOOP.md §7, §13). Six kinds, three bands, sixteen finished puzzles each, only held-back ideas: four ideas with four puzzles.
     node tools/workshop/sealed.mjs             looks at the file: what is in it, and whether the recipes still build the same puzzles. Exit 1 if something is wrong
     node tools/workshop/sealed.mjs --write     chooses anew (ten to fifteen minutes) and writes the file. NEVER once a build with the draw switched on is out: half of the players have met these puzzles, and the others would meet different ones
     --out <file>  writes somewhere else     --kind 7,8  only these kinds, for trying out

   WHAT A STEP IS. One thing on the screen that has to be taken in on the shortest way from the question to the answer. Counted by the program, for each kind in its own way:
     In or out       one card of the board: the smallest number of cards that leave only one simple rule
     The queue       one look at a sentence or a photo that says something new, given what is known by then; the smallest number of looks until everybody has a place. If no single one helps any more, two are taken together (two looks)
     Who has what    the same with the sentences. The rule for everybody is one look per person. One look more if something stays open: that has to be seen, too. And one for every thing that has to be moved back in a sentence about now, or for the hands a present goes through
     Swap your way   one swap on the shortest best way. In a circle: one wish to follow, so for everybody in the circle all who want their thing
     How sure?       one thing on the four cards: a step from bead to bead, something that is gone, a coach, a bridge
     What broke?     one line on the map, as often as it has to be followed: once for every one that is to be found, and once a day; and one for every part or person that could be it, in the street one for every line through such a place. Where a message is turned round, a candle burns or switches do as they like: from every window the lines up to the top, and one for every turn on the way, for every lit window that could be the one with the candle, or for every window that is held against what is shown
   "Few" and "many" are told apart inside an idea: every puzzle called few has fewer steps than every one called many of the same idea and band. So few and many differ in steps, not in the idea.

   WHAT A LEVEL IS. Every idea has a shape for each band: more people, places, stalls, lines, days, things on the cards, or more that has to be found. SHAPE says it in words; two bands of an idea never share a shape.
   And from band to band there is more to do: the steps together with the places that have to be filled or told apart (FIELDS) grow by an eighth at least. Both are tested (tests/sealed.test.mjs).

   HOW THEY ARE CHOSEN. Of every idea some hundred puzzles are made; the ones that a program from somebody else (checkers/) solves differently, or reads in a second way, are out, and so are those that a player gets right who only looks at one thing. From the rest sixteen are taken that are as unlike each other as possible, as hard as the band says
   (params.draw.at), of each idea two with few and two with many steps, every idea and both halves equally hard, so that any two sixes are; with answers in all places; in the harder bands of Who has what three or four of sixteen have something that can’t be known, as in practice. What a practised idea teaches solves none of them (procedures.mjs), within an idea the same place, number or kind of answer comes at most twice (TELLS), and whichever two ideas make a six, it has at most a third more steps than the other. If an idea doesn’t have enough more to do than in the band before, or isn’t as hard as its band, the band is chosen once more and both cost more. The list OUT holds the ones that were thrown out by eye, with the reason. */
import { others } from './procedures.mjs'; import fs from 'node:fs'; import path from 'node:path'; import { load, root } from '../../tests/load.mjs';
import * as sort from '../../checkers/sort.mjs'; import * as lineup from '../../checkers/lineup.mjs'; import * as who from '../../checkers/who.mjs'; import * as barter from '../../checkers/barter.mjs'; import * as evidence from '../../checkers/evidence.mjs'; import * as fault from '../../checkers/fault.mjs';
const CHECK = { sort, lineup, who, barter, evidence, fault }, args = process.argv.slice(2), arg = k => { const i = args.indexOf('--' + k); return i < 0 ? null : args[i + 1]; };
const TR = load(), sum = TR.sum, D = TR.params.draw, range = n => Array.from({ length: n }, (_, i) => i), bits = m => { let n = 0; for (; m; m &= m - 1) n++; return n; }, uniq = l => [...new Set(l)];

/* ---------- what is in a band: these four ideas, four puzzles of each, from these levels ---------- */
const EACH = 4, BANDS = [[3, 4], [6], [8, 9]], all4 = (...l) => BANDS.map(levels => [levels, l]);
const PLAN = {
  'sort.figures': [[[3, 4], ['vote', 'leads', 'feud', 'sorts']], [[6], ['vote', 'leads', 'feud', 'twos']], [[8, 9], ['points', 'wheel', 'fair', 'turn']]],
  lineup: all4('closer', 'tiles', 'photo', 'ends'), who: all4('across', 'twocolours', 'relay', 'passed'), barter: all4('pot', 'dear', 'ring', 'warm'), evidence: all4('beads', 'eaten', 'coach', 'bridges'), fault: all4('gossip', 'turned', 'candle', 'stuck')
};
/** Thrown out by eye: recipe → why. */
const OUT = {
  'sort.figures~1~sorts~4~luk5c2': 'exactly one small triangle on every card that is in: as fair a reading, and it sorts all four new cards the other way'
};

/* ---------- steps ---------- */
/** In or out: every simple rule that would fit without the cards that speak against it. A rule nobody holds by accident (odd) isn't counted. */
function cardsNeeded(it) {
  const d = it.data, P = TR.places.sort, R = P.R, cards = d.ins.concat(d.outs), truth = cards.map((_, i) => i < d.ins.length), id = JSON.stringify(d.rule), masks = new Set();
  for (const q of P.lib(d)) { if (q.w > R.weight(d.rule)) break; if (q.odd || JSON.stringify(q.r) === id) continue; let m = 0; cards.forEach((c, i) => { if (q.t(c) !== truth[i]) m |= 1 << i; }); if (m) masks.add(m); }
  const all = [...masks], need = all.filter(m => !all.some(x => x !== m && (x & m) === x)); let best = cards.length; for (let s = 0; s < 1 << cards.length; s++) if (bits(s) < best && need.every(m => m & s)) best = bits(s); return best;
}
/** The smallest number of looks until no more can be known. tables: every way it could be, as flat lists of values; tests: what one look says about a table. A look takes in only what this sentence says by itself about each field, given what is known by then.
    One bit per table: for five people with two things there are 14,400. */
function quickLooks(tables, tests, more = 0) {
  const w = tables[0].length, n = (tables.length + 31) >> 5, bit = f => { const m = new Int32Array(n); tables.forEach((t, i) => { if (f(t)) m[i >> 5] |= 1 << (i & 31); }); return m; }, top = Math.max(...tables.map(t => Math.max(...t))) + 1, is = Array.from({ length: w }, (_, i) => Array.from({ length: top }, (_, v) => bit(t => t[i] === v))), says = tests.map(bit), full = (1 << top) - 1;
  let last = null, base = null; const known = s => { if (s === last) return base; const m = new Int32Array(n).fill(-1); if (tables.length & 31) m[n - 1] = (1 << (tables.length & 31)) - 1; for (let i = 0; i < w; i++) if (s[i] !== full) for (let j = 0; j < n; j++) { if (!m[j]) continue; let o = 0; for (let v = 0; v < top; v++) if (s[i] >> v & 1) o |= is[i][v][j]; m[j] &= o; } last = s; return base = m; };
  const apply = (s, fs) => { const b = known(s), m = [], at = []; for (let j = 0; j < n; j++) { let x = b[j]; for (const f of fs) x &= says[f][j]; if (x) { m.push(x); at.push(j); } } return s.map((old, i) => { let o = 0; for (let v = 0; v < top; v++) if (old >> v & 1) { const q = is[i][v]; for (let j = 0; j < m.length; j++) if (m[j] & q[at[j]]) { o |= 1 << v; break; } } return o; }); };
  return walk(Array(w).fill(full), tests.map((_, i) => i), apply, more);
}
const FAR = 14;
/** From layer to layer: what is known after so many looks. */
function walk(all, tests, apply, more) {
  const first = apply(all, []), end = apply(all, tests).join(), layers = [[first]], seen = new Map([[first.join(), 0]]), put = (s, at) => { const k = s.join(); if (seen.has(k) && seen.get(k) <= at) return; seen.set(k, at); (layers[at] = layers[at] || []).push(s); };
  for (let n = 0; n < FAR; n++) for (const s of layers[n] || []) {      // whoever needs more looks than that is lost, and so is the program
    const k = s.join(); if (k === end) return n + more; if (seen.get(k) < n) continue; let moved = false; for (const f of tests) { const x = apply(s, [f]); if (x.join() !== k) { moved = true; put(x, n + 1); } }
    if (!moved) for (let a = 0; a < tests.length; a++) for (let b = 0; b < a; b++) { const x = apply(s, [tests[a], tests[b]]); if (x.join() !== k) put(x, n + 2); }
  }
  return null;
}
/** Lines on the map, and who or what could be it. */
function linesNeeded(it) {
  const d = it.data, N = TR.places.fault.net(d), n = d.ask === 'start' ? d.two || 1 : it.answer.length, x = d.seen.reduce((m, v, i) => m | (d.ask === 'start' ? v : 1 - v) << i, 0), P = N.P.map((_, i) => i);
  if (d.net === 'flip' || d.candle || d.off) {      // from every window the way up to the top, line by line
    const up = {}; d.e.forEach(([a, b]) => { up[b] = a; }); const bad = new Set(it.answer.map(a => N.P[+a.slice(1)])), ways = N.W.map(w => { const l = []; for (let i = up[w]; i !== undefined; i = up[i]) l.push(i); return l; }), walk = sum(ways.map(l => l.length));
    return walk + (d.net === 'flip' ? sum(ways.map(l => l.filter(i => bad.has(i)).length)) : d.candle ? sum(d.seen) : N.W.length + bad.size);
  }
  if (d.ask === 'start') return d.e.length * n * d.days + P.filter(i => !(N.knows(i, d.days) & ~x)).length;
  const may = P.filter(i => N.dark(1 << i) && !(N.dark(1 << i) & ~x)); return d.e.length * n + (d.net === 'two' ? sum(may.map(i => bits(N.dark(1 << i)))) : may.length);
}
export const STEPS = {
  sort: cardsNeeded,
  lineup: it => { const d = it.data, L = TR.lineup; return quickLooks(L.perms(d.people.length).map(x => x.at), d.says.filter(c => c.t).map(c => t => L.val(d, c, t))); },
  who: it => {
    const d = it.data, W = TR.who, n = d.people.length, back = t => d.kinds.map((_, k) => t.slice(k * n, k * n + n)), tint = (k, x) => d.kinds[k].things[x].slice(-1), moved = c => c.t === 'via' ? 1 : /^now/.test(c.t) ? [c.k, c.k2].filter(k => k !== undefined && d.go[k]).length : 0;
    return quickLooks(W.space(d).map(T => T.flat()), d.clues.flatMap(c => c.t === 'move' ? [] : c.t === 'twocolours' ? d.people.map((_, p) => t => tint(0, t[p]) !== tint(1, t[n + p])) : [t => W.val(d, c, back(t))]), (JSON.stringify(it.answer).includes('?') ? 1 : 0) + sum(d.clues.map(moved)));
  },
  barter: it => { const d = it.data, P = TR.places.barter; return d.goal === 'ring' ? sum(it.answer.map(k => d.stalls.filter((_, j) => j !== k && P.likes(d, j, P.gives(d, k))).length)) : P.solve(d).n; },
  evidence: it => sum(it.data.four.map(x => x.t ? x.t.length - 1 : x.n ? sum(x.n) : x.v.length)),
  fault: linesNeeded
};

/** So many places wait for an answer: figures on a card, people in the line, fields of the table, stalls, cards, parts or people on the map. */
export const FIELDS = { sort: it => it.data.n, lineup: it => it.data.people.length, who: it => it.data.people.length * it.data.kinds.length, barter: it => it.data.stalls.length, evidence: it => it.data.four.length, fault: it => TR.places.fault.net(it.data).P.length };

/* ---------- what an idea looks like in a band ---------- */
export const SHAPE = {
  sort: it => { const d = it.data, all = d.ins.concat(d.outs, d.news || [], d.card ? [d.card] : []).flat(); return `${d.n} figures, ${[0, 1, 2, 3].filter(f => uniq(all.map(p => p[f])).length > 1).length} looks, ${d.news ? 'sorted' : 'built'}`; },
  lineup: it => `${it.data.people.length} people`,
  who: it => { const d = it.data; return `${d.people.length} people, ${d.kinds.length === 1 ? 'one thing' : 'two things'} each` + (d.go ? `, ${d.go.filter(Boolean).length} moved on` : ''); },
  barter: it => { const d = it.data; return d.goal === 'ring' ? `${d.stalls.length} people` : `${d.stalls.length} stalls`; },
  evidence: it => { const l = it.data.four.map(x => x.t ? x.t.length - 1 : x.n ? sum(x.n) : x.v.length); return `${sum(l)} on four cards`; },
  fault: it => { const d = it.data, N = TR.places.fault.net(d); return d.ask === 'start' ? `${d.days === 1 ? 'one day' : d.days + ' days'}, ${d.two || 1} began` : d.net === 'two' ? `${N.S.length} lines, ${it.answer.length === 1 ? 'one hole' : it.answer.length + ' holes'}` : d.net === 'flip' || d.candle || d.off ? `${N.P.length < 7 ? 'five or six' : N.P.length < 9 ? 'seven or eight' : 'nine'} ${d.net === 'flip' ? 'people' : d.off ? 'switches' : 'parts'}` : `${N.W.length} dishes, ${it.answer.length === 1 ? 'one' : 'more than one'} spoilt`; }
};

/* ---------- no thought needed: players who look at one thing only and get it right all the same ---------- */
const EASY = {
  sort: () => false,
  lineup: it => { const says = it.data.says.filter(s => s.l), row = uniq(says.flatMap(s => s.l).filter(p => p !== null)), rest = range(it.data.people.length).filter(p => !row.includes(p)); return says.length > 0 && [row.concat(rest), uniq(says.slice().reverse().flatMap(s => s.l).filter(p => p !== null)).concat(rest)].some(a => TR.same(a, it.answer)); },      // the photos simply one after the other
  who: it => it.answer.flat().filter(x => x !== '?').length <= it.data.clues.filter(c => ['has', 'was', 'now'].includes(c.t)).length,      // nothing follows: what can be known is said
  barter: () => false,
  evidence: it => { const d = it.data; if (d.c !== 'road') return false; return [x => -x.v.length, x => Math.min(...x.v), x => sum(x.v) / x.v.length].filter(f => d.four.every(x => f(x) <= f(d.four[it.answer]))).length > 1; },      // of three ways to look at the bridges two lead there
  fault: it => { const d = it.data, P = TR.places.fault, N = P.net(d), deg = N.P.map(i => N.near[i].length), dark = i => N.dark(1 << i), most = l => { const m = Math.max(...l); return l.map((x, i) => x === m ? 'p' + i : null).filter(Boolean); }; if (d.ask === 'start') return most(deg).includes(it.answer[0]); if (d.net !== 'all' || it.answer.length > 1) return false; const x = N.dark(1 << +it.answer[0].slice(1)); return most(deg.map((_, i) => bits(dark(i) & x))).length === 1; }      // the one with most friends · in the kitchen the only part that explains so much of what is missing. (In the street that is the thought itself.)
};

/* ---------- everything is there on the smallest phone ---------- */
const ROOM = { sort: () => true, lineup: () => true, who: it => TR.who.sizes(it.data, { w: 336, h: 376 - 46 * it.data.kinds.length + (it.data.kinds.length < 2 ? -12 : 0) }, 1).free, barter: () => true, evidence: () => true, fault: () => true };      // Who has what leaves out the things that are still free when the sentences are long

/* ---------- what makes two puzzles look like the same one: [weight, value or list] ---------- */
const names = d => (d.people || []).map(p => p.name), figures = d => d.ins.concat(d.outs).flat().map(p => p.join(''));
const perms = n => n < 2 ? [[0]] : perms(n - 1).flatMap(p => range(n).map(i => p.slice(0, i).concat(n - 1, p.slice(i)))), ALL = { 1: perms(1), 2: perms(2), 3: perms(3), 4: perms(4) };
/** The smallest way to write a list of sentences when every name can be exchanged: parts are texts, or [family, number]. */
const least = (list, sizes) => { let best = null; const go = (k, maps) => { if (k < sizes.length) return ALL[sizes[k]].forEach(m => go(k + 1, maps.concat([m]))); const x = list.map(a => { const w = a.map(q => typeof q === 'string' ? q : 'abcdwxyz'[q[0] * 4 + maps[q[0]][q[1]]]); return /^opp|^face/.test(w[0]) ? w[0] + w.slice(1).sort().join('') : w.join(''); }).sort().join(' '); if (best === null || x < best) best = x; }; go(0, []); return best; };
/** A map without its picture: every point becomes a mark of what it is and what it hangs on, four steps far. Two maps with the same marks are taken for the same. */
const marks = (kind, lines, far = 4) => { let c = kind.map(String); for (let t = 0; t < far; t++) c = c.map((x, i) => TR.hash(x + '|' + lines.filter(e => e[0] === i).map(e => c[e[1]]).sort() + '|' + lines.filter(e => e[1] === i).map(e => c[e[0]]).sort())); return c.sort(); }, net = (kind, lines) => marks(kind, lines).join();
/** Who has what as such a map: people, things and sentences are points. Who is meant goes into a sentence, what is said about them comes out. */
function talk(it, far) {
  const d = it.data, n = d.people.length, at = d.kinds.map((_, k) => n + sum(d.kinds.slice(0, k).map(q => q.things.length))), kind = d.people.map(() => 'p').concat(d.kinds.flatMap((q, k) => q.things.map(() => 'k' + k))), lines = [], both = (a, b) => lines.push([a, b], [b, a]), tint = (k, x) => d.kinds[k].things[x].slice(-1);
  for (const c of d.clues) { if (c.rule) continue; const i = kind.push(c.t) - 1, of = r => r.p !== undefined ? r.p : at[r.k] + r.x; if (c.t === 'via') lines.push([c.p, i], [i, at[0] + c.q]); else if (c.a) lines.push([i, of(c.a)], [i, of(c.b)]); else { if (c.p !== undefined) lines.push([c.p, i]); for (const x of c.xs || [c.x]) lines.push([i, at[c.k] + x]); if (c.k2 !== undefined) lines.push([i, at[c.k2] + c.x2]); } }
  if (d.kinds[0].id === 'present') for (let p = 0; p < n; p++) both(p, at[0] + p); if (d.seats) for (let p = 0; p < n / 2; p++) both(p, p + n / 2); if (d.go) d.people.forEach((_, p) => lines.push([p, (p + 1) % n])); if (d.clues.some(c => c.t === 'twocolours')) d.kinds[0].things.forEach((_, x) => d.kinds[1].things.forEach((_, y) => { if (tint(0, x) === tint(1, y)) both(at[0] + x, at[1] + y); }));
  return marks(kind, lines, far);
}
/** What a puzzle is without its clothes: names, things, places on the screen, order of the sentences. Two with the same form are the same puzzle again; a band never holds both. */
export const FORM = {
  sort: it => it.data.n + JSON.stringify(it.data.rule),      // the same rule on other cards is the same puzzle again, unless the cards are longer
  lineup: it => { const at = p => it.answer.indexOf(p); return it.data.says.filter(s => s.t).map(s => s.t === 'photo' ? 'p' + (at(s.l.find(p => p !== null)) - s.l.findIndex(p => p !== null)) + s.l.map(p => p === null ? '_' : 'x').join('') : s.t + [s.by, s.a, s.b, s.c].filter(p => p !== undefined).map(at).join('')).sort().join(' '); },
  who: it => { const d = it.data; return d.prices ? d.clues.map(c => c.t === 'paid' ? 'paid ' + c.n : c.t + c.k + c.x).sort().join(' ') + JSON.stringify(d.prices.map(l => l.slice().sort())) : talk(it).join(); },
  barter: it => { const d = it.data; if (d.goal === 'ring') return net(d.stalls.map(() => 'x'), d.stalls.flatMap((_, j) => d.stalls.map((_, k) => k !== j && TR.places.barter.likes(d, j, TR.places.barter.gives(d, k)) ? [k, j] : null).filter(Boolean))); const n = d.kinds.length, side = a => a.flatMap((m, i) => m ? [m + (i < 2 ? 'AB'[i] : ''), ...(i < 2 ? [] : [[0, i - 2]])] : []); return d.have.join() + ' ' + least(d.stalls.map(t => [...side(t.i), '>', ...side(t.o), t.more ? '+' : '', ...(t.hot === undefined ? [] : ['~', ...side(d.stalls[t.hot].i), '>', ...side(d.stalls[t.hot].o)])]), [Math.max(1, n - 2)]); },
  evidence: it => { const d = it.data; return JSON.stringify(d.src || '') + d.four.map(x => x.t ? [x.t.join(''), x.t.slice().reverse().join('')].sort()[0] : x.n ? x.n.join('.') : x.v.slice().sort().join('')).sort().join(' '); },
  fault: it => { const d = it.data, what = d.ask === 'start' ? 'p' : 'w', at = {}; d.n.forEach((x, i) => { if (x[2] === what) at[i] = d.seen[Object.keys(at).length]; }); return d.ask + (d.days || '') + (d.candle ? 'c' : d.off ? 'o' : '') + net(d.n.map((x, i) => x[2] + (at[i] === undefined ? '' : at[i]) + (d.off && x[2] === 'p' && d.off.includes(d.n.slice(0, i).filter(q => q[2] === 'p').length) ? 'off' : '')), d.e.flatMap(e => d.ask === 'start' ? [e, [e[1], e[0]]] : [e])); }
};
const LOOKS = {
  sort: it => { const d = it.data; return { rule: [5, d.rule.slice(1).join()], look: [1.5, d.rule[1]], answer: [2, d.news ? it.answer.join('') : d.lock + ':' + d.card.map(p => p.join('')).join()], sizes: [0.5, d.ins.concat(d.outs).map(c => c.length).join('')], figures: [3, figures(d)], door: [1, d.door ? d.door[0] : ''] }; },
  lineup: it => { const d = it.data; return { form: [4, FORM.lineup(it).split(' ')], talk: [3, d.says.filter(s => s.t).map(s => s.t + (s.l ? s.l.map(p => p === null ? '_' : 'x').join('') : '')).sort().join()], names: [2, names(d)], answer: [1.5, it.answer.join('')], first: [1, d.people[it.answer[0]].name], n: [0.5, d.people.length] }; },
  who: it => { const d = it.data; return { form: [4, d.prices ? it.recipe : talk(it, 2)], talk: [3, d.clues.map(c => c.t + (c.k === undefined ? '' : c.k)).sort().join()], things: [2.5, d.kinds.flatMap(k => k.things)], names: [2, names(d)], answer: [1.5, JSON.stringify(it.answer)], prices: [1.5, d.prices ? d.prices.flat().join() : it.recipe] }; },
  barter: it => { const d = it.data, c = {}, side = a => a.map((n, i) => n ? n + 'xyzuvw'[i] : '').join(''); it.answer.forEach(k => { c[k] = (c[k] || 0) + 1; }); return { trades: [2.5, d.stalls.map(t => d.goal === 'ring' ? it.recipe + t.w.length : side(t.i) + '>' + side(t.o))], things: [2.5, d.kinds], answer: [2, it.answer.join('')], shape: [2, Object.values(c).join('')], first: [0.7, it.answer[0]], best: [1, d.best], have: [1, Math.max(...d.have)], turned: [1, d.goal === 'ring' ? 'ring' : / pot costs |^Going by /.test(d.why) ? 'turned' : 'plain'] }; },
  evidence: it => { const d = it.data; return { legend: [2.5, d.src ? JSON.stringify(d.src) : it.recipe], who: [0.7, (d.who || []).join()], answer: [2, it.answer], trap: [1, it.trap && it.trap.answer], cards: [2.5, d.four.map(x => JSON.stringify(x))], best: [2, JSON.stringify(d.four[it.answer])], sizes: [1, d.four.map(x => (x.t || x.n || x.v).length).join('')] }; },
  fault: it => { const d = it.data, n = k => d.n.filter(x => x[2] === k).length; return { answer: [2.5, it.answer.join()], size: [1, n('p') + '.' + n('w')], dark: [2, d.seen.join('')], lines: [2.5, d.e.map(e => e.join('-'))], off: [1, d.off ? d.off.join() : it.recipe], count: [1, it.answer.length], days: [0.5, d.days || 0] }; }
};
/** 0: nothing in common · 1: the same puzzle. */
function alike(a, b) { let all = 0, same = 0; for (const k in a) { const [w, x] = a[k], y = b[k][1]; all += w; if (Array.isArray(x)) { const s = uniq(x), t = new Set(y), both = s.filter(v => t.has(v)).length; same += w * both / (s.length + t.size - both); } else if (x === y) same += w; } return same / all; }
/** Where the answer stands, so that no place is right more often than others. */
const PLACE = { sort: it => it.data.news ? sum(it.answer) : 'l' + it.data.lock, lineup: it => it.answer[0], who: it => it.answer[0][0], barter: it => it.answer[0], evidence: it => it.answer, fault: it => it.answer[0] };

/** What the answer to one puzzle could tell about the next one of the same idea: its place, its number, its kind. Each at most twice among the four of an idea: three of them make half a six.
    Where the question says how many there are, the number gives nothing away. */
export const TELLS = {
  sort: it => it.data.news ? ['pattern ' + it.answer.join(''), sum(it.answer) + ' go in'] : [],
  lineup: () => [], who: it => JSON.stringify(it.answer).includes('?') ? ['something stays open'] : [],
  barter: it => it.data.goal === 'ring' ? [it.answer.length + ' in the circle'] : [it.data.best + ' at best', it.answer.length + ' swaps', 'stall ' + it.answer[0] + ' first'],
  evidence: it => { const x = it.data.four[it.answer]; return ['number ' + (it.answer + 1)].concat(it.data.c === 'road' ? [x.v.length + ' bridges'] : it.data.c === 'crowd' ? [x.v.filter(v => v >= it.data.full).length + ' full of ' + x.v.length] : []); },
  fault: it => [it.answer.join()].concat(it.data.ask === 'start' ? [] : it.answer.length + ' to find').concat(it.data.off ? [...new Set(it.answer.map(a => it.data.off.includes(+a.slice(1)) ? 'lets through' : 'holds back'))].sort().join(' and ') : [])
};
/** The four of an idea: how much too often something comes again. */
const again = (place, l) => { const c = {}; for (const x of l) for (const t of TELLS[place](x)) c[t] = (c[t] || 0) + 1; return sum(Object.values(c).map(n => Math.max(0, n - 2))); };
/** The steps of a six against those of the other, for the worst way to put two of the ideas together. */
const SIXES = 4 / 3, uneven = m => Math.max(...[[0, 1, 2, 3], [0, 2, 1, 3], [0, 3, 1, 2]].map(([a, b, c, d]) => { const x = m[a] + m[b], y = m[c] + m[d]; return Math.max(x, y) / Math.min(x, y); }));
/** The same for the worst of all orders that can be drawn: three of the four of each idea, two with few and one with many steps, or one and two. four: [[few, few, many, many], …] */
const worst = four => { const s = four.map(([a, b, c, d]) => ({ f: [a + b + Math.min(c, d), a + b + Math.max(c, d)], m: [c + d + Math.min(a, b), c + d + Math.max(a, b)] })), six = (p, q, i) => (i ? Math.max : Math.min)(s[p].f[i] + s[q].m[i], s[p].m[i] + s[q].f[i]); return Math.max(...[[0, 1, 2, 3], [0, 2, 1, 3], [0, 3, 1, 2]].flatMap(([a, b, c, d]) => [six(a, b, 1) / six(c, d, 0), six(c, d, 1) / six(a, b, 0)])); };

/* ---------- choosing ---------- */
/** All puzzles of an idea that may be taken: [{ item, steps, b, looks, place, cost }] */
function pool(type, place, band, idea, levels) {
  const out = [], seen = new Set(), P = TR.places[place], r = TR.rng(`sealed ${type} ${band} ${idea}`), why = {}, no = w => { why[w] = (why[w] || 0) + 1; };
  for (let k = 0; k < 2400 && !(out.length >= 150 && halves(out).few.length >= LEAST && halves(out).many.length >= LEAST); k++) {
    const it = TR.make(type, idea, levels[k % levels.length], r.int(2 ** 31)); if (!it) { no('no puzzle'); continue; } const look = JSON.stringify(it.data); if (seen.has(look)) { no('twice'); continue; } seen.add(look);
    if (OUT[it.recipe]) { no('by eye'); continue; } if (!it.trap || it.law) { no('no quick answer'); continue; } if (EASY[place](it)) { no('too easy'); continue; } if (others(TR, place, it).length) { no('a practised way solves it'); continue; } if (!ROOM[place](it)) { no('no room'); continue; } if (TR.lint(it).length) { no('lint'); continue; }
    const o = { sealed: true, more: 1.5 }, bad = CHECK[place].check(TR, it, o); if (bad.length) { no('second program: ' + bad[0].replace(/\d+|“.*?”/g, '…').slice(0, 40)); continue; }
    const cost = place === 'sort' ? Math.min(3, sum(o.rivals.map(x => (1 - x[2]) / 2 ** (x[0] - o.own[0])))) : 0; if (cost > 2) { no('other readings'); continue; }
    const steps = STEPS[place](it); if (steps === null) { no('no short way'); continue; }
    out.push({ item: it, idea, steps, form: FORM[place](it), open: JSON.stringify(it.answer).includes('?'), b: TR.level.difficulty(it), looks: LOOKS[place](it), at: PLACE[place](it), cost });
  }
  return [out, why];
}
/** Splits a pool into few and many steps, with as much room between them as leaves at least LEAST on either side. lean: 1 or -1: an idea with less, or more, to do than the others of its band is split further up, or further down. */
const LEAST = 24;
function halves(list, lean = 0) { const v = uniq(list.map(x => x.steps)).sort((a, b) => a - b), up = q => list.filter(x => x.steps <= q), down = q => list.filter(x => x.steps >= q); let best = null; for (const lo of v) for (const hi of v) if (lo < hi) { const a = up(lo).length, b = down(hi).length, n = Math.min(a, b), k = Math.min(n, lean ? LEAST / 2 : LEAST) * 10 + (lean ? 0.3 : 1) * (hi - lo) + 3 * lean * (lo + hi) / 2 + n / 1000; if (!best || k > best.k) best = { k, lo, hi }; } return best ? { few: up(best.lo), many: down(best.hi), lo: best.lo, hi: best.hi } : { few: [], many: [], lo: 0, hi: 0 }; }
/** below: the band chosen before this one. Whoever is a band further must have more to do: when an idea doesn't grow by GROWS here, or isn't as hard as the band (EVEN logits), the band is chosen a second time and both cost much more. */
const GROWS = 1.14, EVEN = 0.06, work = (place, it) => STEPS[place](it) + FIELDS[place](it);
function choose(type, band, below) {
  const place = type.split('.')[0], [levels, ideas] = PLAN[type][band], at = D.at[band], slots = [], report = [], pools = [], r = TR.rng('chosen ' + type + band);
  for (const idea of ideas) { const [all, why] = pool(type, place, band, idea, levels), h = halves(all); pools.push(all); report.push(`${idea}: ${all.length} to choose from, few up to ${h.lo} (${h.few.length}), many from ${h.hi} (${h.many.length}), ${uniq(all.map(x => x.form)).length} different; out: ${JSON.stringify(why)}`); for (let i = 0; i < EACH; i++) slots.push({ idea, few: i < EACH / 2, from: i < EACH / 2 ? h.few : h.many }); }
  if (slots.length !== D.per_band || slots.some(s => !s.from.length)) throw new Error('not enough to choose from: ' + type + ' ' + band + '\n' + report.join('\n'));
  const sims = new Map(), like = (x, y) => { if (x.item.recipe > y.item.recipe) [x, y] = [y, x]; const k = x.item.recipe + y.item.recipe; let s = sims.get(k); if (s === undefined) { s = alike(x.looks, y.looks); sims.set(k, s); } return s; };
  const was = ideas.map(id => { const l = (below || []).filter(x => x.idea === id).map(x => work(place, x.part)); return l.length ? sum(l) / l.length : 0; }), some = l => l.map(x => x.steps + FIELDS[place](x.item));
  /** So much is missing until every idea has grown enough. */
  const short = l => { const w = some(l); return sum(ideas.map((_, k) => was[k] ? Math.max(0, GROWS - sum(w.slice(k * EACH, (k + 1) * EACH)) / EACH / was[k]) : 0)); }; let price = 0, firm = false;
  const cost = l => {
    let c = price && price * short(l); for (let i = 0; i < l.length; i++) { c += l[i].cost * 2; for (let j = 0; j < i; j++) { if (l[i] === l[j]) return 1e9; if (l[i].form === l[j].form) c += 400; c += like(l[i], l[j]) ** 2 * (l[i].idea === l[j].idea ? 14 : 2); } }
    const open = l.filter(x => x.open).length, mean = q => sum(q.map(x => x.b)) / q.length, few = l.filter((_, i) => slots[i].few), many = l.filter((_, i) => !slots[i].few), all = mean(l), places = {}; for (const x of l) places[x.at] = (places[x.at] || 0) + 1;
    const four = ideas.map((_, k) => l.slice(k * EACH, (k + 1) * EACH)), sixes = uneven(four.map(q => sum(q.map(x => x.steps))));
    c += 25 * sum(four.map(q => again(place, q.map(x => x.item)))) + (firm ? 8000 * Math.max(0, worst(four.map(q => q.map(x => x.steps))) - 1.32) ** 2 : 4000 * Math.max(0, sixes - 1.22) ** 2) + (place === 'evidence' ? 3 * four.filter(q => uniq(q.map(x => x.at)).length === EACH).length : 0);      // not every number once either: after three one would know the fourth
    return c + (place === 'who' && band ? 4 * (open - 3) ** 2 : 0) + (firm ? 3000 : 400) * (all - at) ** 2 + 200 * (mean(few) - mean(many)) ** 2 + (price ? 600 : 60) * sum(ideas.map((_, k) => (mean(l.slice(k * EACH, (k + 1) * EACH)) - all) ** 2)) + 0.25 * sum(Object.values(places).map(x => x * x)) + 2 * Math.max(0, Math.sqrt(sum(l.map(x => (x.b - at) ** 2)) / l.length) - 0.36);
  };
  const run = () => { let now = slots.map(s => r.pick(s.from)), c = cost(now), best = [c, now.slice()];
    for (let t = 0; t < 24000; t++) { const i = r.int(slots.length), old = now[i], heat = 0.6 * (1 - t / 24000) ** 2 + 0.005; now[i] = r.pick(slots[i].from); const n = cost(now); if (n <= c || r() < Math.exp((c - n) / heat)) { c = n; if (c < best[0]) best = [c, now.slice()]; } else now[i] = old; }
    return best; };
  const off = l => { const m = q => sum(q.map(x => x.b)) / q.length, all = m(l); return Math.max(...ideas.map((_, k) => Math.abs(m(l.slice(k * EACH, (k + 1) * EACH)) - all))); }, wrong = l => short(l) > 0 || off(l) > EVEN;
  const sixes = l => uneven(ideas.map((_, k) => sum(l.slice(k * EACH, (k + 1) * EACH).map(x => x.steps))));
  const split = () => { const m = pools.map(q => sum(q.map(x => x.steps)) / q.length), all = sum(m) / m.length; pools.forEach((q, k) => { const h = halves(q, m[k] > 1.05 * all ? -1 : m[k] < 0.95 * all ? 1 : 0); for (let i = 0; i < EACH; i++) slots[k * EACH + i].from = i < EACH / 2 ? h.few : h.many; }); };
  let best = run(); if (sixes(best[1]) > SIXES - 0.03) { split(); best = run(); report.push(`split anew, because one six had too much more to do: now ${sixes(best[1]).toFixed(2)} : 1`); }
  if (wrong(best[1])) { price = 300; best = run(); if (wrong(best[1])) { price = 2000; best = run(); } report.push(`chosen again: ${wrong(best[1]) ? 'STILL ' : ''}${short(best[1]).toFixed(3)} short of growing, ideas up to ${off(best[1]).toFixed(3)} from the band`); }
  const steps = l => worst(ideas.map((_, k) => l.slice(k * EACH, (k + 1) * EACH).map(x => x.steps)));
  if (steps(best[1]) > SIXES) { firm = true; best = run(); if (steps(best[1]) > SIXES) { split(); best = run(); } report.push(`chosen for the worst order: a six has now at most ${steps(best[1]).toFixed(2)} times the steps of the other${wrong(best[1]) ? ', BUT an idea doesn’t grow or isn’t as hard as its band' : ''}`); }
  return { report, list: best[1].map((x, i) => ({ part: x.item, recipe: x.item.recipe, idea: x.idea, few: slots[i].few })) };
}
const write = file => {
  const only = arg('kind') ? arg('kind').split(',').map(Number) : D.list, lines = [];
  for (const kind of only) { let below = null; const type = Object.keys(PLAN).find(t => TR.type(t).kind === kind), bands = range(D.bands).map(b => { const t = Date.now(), x = choose(type, b, below); below = x.list; console.log(`${type}, band ${b + 1}\n   ${x.report.join('\n   ')}\n   ${((Date.now() - t) / 1000).toFixed(0)} s`); return x.list; }); lines.push(`${JSON.stringify(String(kind))}:{"type":${JSON.stringify(type)},"bands":[\n${bands.map(b => '[\n' + b.map(x => JSON.stringify(x)).join(',\n') + '\n]').join(',\n')}\n]}`); }
  fs.writeFileSync(file, `/* The sealed puzzles: finished, as complete data, so that a generator that is mended later can't change a puzzle that half of the players have met. Written by tools/workshop/sealed.mjs, which also says how they were chosen and what a step is. NEVER change this file once a build with the draw switched on is out: tests/sealed.test.mjs holds a mark of every puzzle.\n   TR.sealed.kinds[kind].bands[0..2]: sixteen puzzles { part: the finished item, recipe, idea, few: few steps for its idea }. Everything in here is held back: nothing else in the app may show it. */\nglobalThis.TR.sealed = {"version":3,"kinds":{\n${lines.join(',\n')}\n}};\n`); console.log('written: ' + Math.round(fs.statSync(file).size / 1024) + ' KB');
};

/* ---------- what is in the file ---------- */
export function look(S) {
  const bad = [], rows = []; for (const [kind, k] of Object.entries(S.kinds)) k.bands.forEach((band, b) => {
    const place = k.type.split('.')[0], steps = band.map(x => STEPS[place](x.part)), diff = band.map(x => TR.level.difficulty(x.part)), mean = l => sum(l) / l.length, L = band.map(x => LOOKS[place](x.part)); let top = 0, pair = ''; for (let i = 0; i < band.length; i++) for (let j = 0; j < i; j++) { const s = alike(L[i], L[j]); if (s > top) { top = s; pair = band[i].recipe + ' and ' + band[j].recipe; } }
    const forms = band.map(x => FORM[place](x.part)); forms.forEach((f, i) => { if (forms.indexOf(f) < i) bad.push(`${band[forms.indexOf(f)].recipe} and ${band[i].recipe} are one puzzle in other clothes`); });
    const ideas = uniq(band.map(x => x.idea)); for (const i of ideas) { const f = steps.filter((_, n) => band[n].idea === i && band[n].few), m = steps.filter((_, n) => band[n].idea === i && !band[n].few); if (Math.max(...f) >= Math.min(...m)) bad.push(`${k.type} band ${b + 1}, ${i}: few and many steps overlap`); }
    rows.push({ kind, type: k.type, band: b + 1, ideas: ideas.map(i => i + ' ' + band.filter(x => x.idea === i).length).join(', '), steps: ideas.map(i => { const q = v => { const l = steps.filter((_, n) => band[n].idea === i && band[n].few === v).sort((x, y) => x - y); return l[0] + (l.length > 1 && l[l.length - 1] !== l[0] ? '–' + l[l.length - 1] : ''); }; return `${i} ${q(true)} / ${q(false)}`; }).join(', '), shapes: ideas.map(i => `${i}: ${uniq(band.filter(x => x.idea === i).map(x => SHAPE[place](x.part))).join(' · ')}`).join(', '), hard: mean(diff), few: mean(diff.filter((_, i) => band[i].few)), many: mean(diff.filter((_, i) => !band[i].few)), lo: Math.min(...diff), hi: Math.max(...diff), top, pair });
    for (const i of ideas) { const n = again(place, band.filter(x => x.idea === i).map(x => x.part)); if (n) bad.push(`${k.type} band ${b + 1}, ${i}: the same place, number or kind of answer more than twice`); }
    const six = worst(ideas.map(i => [true, false].flatMap(v => steps.filter((_, n) => band[n].idea === i && band[n].few === v)))); if (ideas.length === 4 && six > SIXES) bad.push(`${k.type} band ${b + 1}: in some orders one six has ${six.toFixed(2)} times the steps of the other`); rows[rows.length - 1].six = six;
    for (const x of band) { const o = others(TR, place, x.part); if (o.length) bad.push(`${x.recipe}: solved by what ${o.join(', ')} teaches`); }
    if (b) for (const i of ideas) { const of = q => q.filter(x => x.idea === i), old = k.bands.slice(0, b).flatMap(of).map(x => SHAPE[place](x.part)), same = uniq(of(band).map(x => SHAPE[place](x.part))).filter(x => old.includes(x)); if (same.length) bad.push(`${k.type}, ${i}: band ${b + 1} looks like an easier one: ${same.join(' · ')}`);
      const w = q => mean(of(q).map(x => work(place, x.part))), low = of(k.bands[b - 1]).length ? w(k.bands[b - 1]) : 0; if (low && w(band) < low * 1.125) bad.push(`${k.type}, ${i}: hardly more to do in band ${b + 1} than in the one before (${low.toFixed(1)}, ${w(band).toFixed(1)})`); }
    band.forEach(x => { const now = TR.remake(x.recipe); if (!TR.same(now, x.part)) bad.push(x.recipe + ' doesn’t build this puzzle any more'); });
  }); return { bad, rows };
}
if (process.argv[1] && path.basename(process.argv[1]) === 'sealed.mjs') {
  const file = arg('out') || path.join(root, 'data/sealed.js'); if (args.includes('--write')) { if (TR.brand.draw && !args.includes('--anyway')) { console.log('The draw is switched on in data/brand.js: these puzzles may be out already. Nothing is written.'); process.exit(1); } write(file); }
  if (!fs.existsSync(file)) { console.log('no file yet: --write makes it'); process.exit(1); } new Function(fs.readFileSync(file, 'utf8'))(); const { bad, rows } = look(TR.sealed);
  for (const x of rows) console.log(`${x.type.padEnd(13)} band ${x.band}  ${x.hard.toFixed(2)} (few ${x.few.toFixed(2)}, many ${x.many.toFixed(2)}, from ${x.lo.toFixed(2)} to ${x.hi.toFixed(2)})  most alike ${x.top.toFixed(2)}: ${x.pair}  steps of the sixes up to ${x.six.toFixed(2)} : 1\n    ${x.ideas}   steps, few / many: ${x.steps}\n    ${x.shapes}`);
  console.log(bad.length ? bad.join('\n') : 'every recipe builds the puzzle in the file'); process.exit(bad.length ? 1 : 0);
}
