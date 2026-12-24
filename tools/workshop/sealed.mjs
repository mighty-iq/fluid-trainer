/* The sealed puzzles: chooses them and writes data/sealed.js (docs/dev/CONTRACTS-LOOP.md §7). Six kinds, three bands, sixteen finished puzzles each, only held-back ideas.
     node tools/workshop/sealed.mjs             looks at the file: what is in it, and whether the recipes still build the same puzzles. Exit 1 if something is wrong
     node tools/workshop/sealed.mjs --write     chooses anew (about five minutes) and writes the file. NEVER once a build with the draw switched on is out: half of the players have met these puzzles, and the others would meet different ones
     --out <file>  writes somewhere else     --kind 7,8  only these kinds, for trying out

   WHAT A STEP IS. One thing on the screen that has to be taken in on the shortest way from the question to the answer. Counted by the program, for each kind in its own way:
     In or out       one card of the board: the smallest number of cards that leave only one simple rule
     The queue       one look at a sentence or a photo that says something new, given what is known by then; the smallest number of looks until everybody has a place. If no single one helps any more, two are taken together (two looks)
     Who has what    the same with the sentences. The rule for everybody is one look per person. One look more if something stays open: that has to be seen, too
     Swap your way   one swap on the shortest best way. In a circle: one wish to follow, so for everybody in the circle all who want their thing
     How sure?       one thing on the four cards: a step from bead to bead, something that is gone, a coach
     What broke?     one line on the map between two points
   "Few" and "many" are told apart inside an idea: every puzzle called few has fewer steps than every one called many of the same idea and band. So few and many differ in steps, not in the idea.

   HOW THEY ARE CHOSEN. Of every idea some hundred puzzles are made; the ones that a program from somebody else (checkers/) solves differently, or reads in a second way, are out, and so are those that a player gets right who only looks at one thing. From the rest sixteen are taken that are as unlike each other as possible, as hard as the band says
   (params.draw.at), half of them with few and half with many steps, equally hard, with answers in all places; in the harder bands of Who has what three or four of sixteen have something that can’t be known, as in practice. The list OUT holds the ones that were thrown out by eye, with the reason. */
import fs from 'node:fs'; import path from 'node:path'; import { load, root } from '../../tests/load.mjs';
import * as sort from '../../checkers/sort.mjs'; import * as lineup from '../../checkers/lineup.mjs'; import * as who from '../../checkers/who.mjs'; import * as barter from '../../checkers/barter.mjs'; import * as evidence from '../../checkers/evidence.mjs'; import * as fault from '../../checkers/fault.mjs';
const CHECK = { sort, lineup, who, barter, evidence, fault }, args = process.argv.slice(2), arg = k => { const i = args.indexOf('--' + k); return i < 0 ? null : args[i + 1]; };
const TR = load(), sum = TR.sum, D = TR.params.draw, range = n => Array.from({ length: n }, (_, i) => i), bits = m => { let n = 0; for (; m; m &= m - 1) n++; return n; }, uniq = l => [...new Set(l)];

/* ---------- what is in a band: { idea: how many }, from these levels ---------- */
const THREE = (a, b, c) => ({ [a]: 6, [b]: 5, [c]: 5 }), FOUR = (...l) => Object.fromEntries(l.map(i => [i, 4]));
const PLAN = {
  'sort.figures': [[[3, 4], THREE('vote', 'leads', 'feud')], [[6], FOUR('vote', 'leads', 'feud', 'twos')], [[8, 9], { points: 6, wheel: 4, beat: 3, turn: 3 }]],
  lineup: [[[3, 4], THREE('closer', 'tiles', 'photo')], [[5, 6, 7], THREE('tiles', 'photo', 'closer')], [[8, 9], THREE('photo', 'closer', 'tiles')]],
  who: [[[3, 4], THREE('across', 'twocolours', 'paid')], [[5, 6, 7], THREE('across', 'paid', 'twocolours')], [[8, 9], { paid: 6, across: 6, twocolours: 4 }]],
  barter: [[[3, 4], THREE('pot', 'dear', 'ring')], [[5, 6], THREE('dear', 'pot', 'ring')], [[8, 9], THREE('pot', 'dear', 'ring')]],
  evidence: [[[3, 4], THREE('beads', 'eaten', 'coach')], [[5, 6, 7], THREE('eaten', 'coach', 'beads')], [[8, 9], THREE('coach', 'beads', 'eaten')]],
  fault: [[[3, 4], THREE('gossip', 'kitchen', 'hole')], [[5, 6], THREE('kitchen', 'hole', 'gossip')], [[8, 9], THREE('hole', 'gossip', 'kitchen')]]
};
/** Thrown out by eye: recipe → why. */
const OUT = {
  'sort.figures~1~twos~6~wuu4mg': 'a second rule is nearly as simple: right after a small one stands a full one (found by the program of the other reviewer)'
};

/* ---------- steps ---------- */
/** In or out: every simple rule that would fit without the cards that speak against it. A rule nobody holds by accident (odd) isn't counted. */
function cardsNeeded(it) {
  const d = it.data, P = TR.places.sort, R = P.R, cards = d.ins.concat(d.outs), truth = cards.map((_, i) => i < d.ins.length), id = JSON.stringify(d.rule), masks = new Set();
  for (const q of P.lib(d)) { if (q.w > R.weight(d.rule)) break; if (q.odd || JSON.stringify(q.r) === id) continue; let m = 0; cards.forEach((c, i) => { if (q.t(c) !== truth[i]) m |= 1 << i; }); if (m) masks.add(m); }
  const all = [...masks], need = all.filter(m => !all.some(x => x !== m && (x & m) === x)); let best = cards.length; for (let s = 0; s < 1 << cards.length; s++) if (bits(s) < best && need.every(m => m & s)) best = bits(s); return best;
}
/** The smallest number of looks until no more can be known. tables: every way it could be, as flat lists of values; tests: what one look says about a table. A look takes in only what this sentence says by itself about each field, given what is known by then. */
function looks(tables, tests, more = 0) {
  const w = tables[0].length, apply = (s, fs) => { const n = Array(w).fill(0); for (const t of tables) { let ok = true; for (let i = 0; i < w && ok; i++) if (!(s[i] >> t[i] & 1)) ok = false; if (!ok || !fs.every(f => f(t))) continue; for (let i = 0; i < w; i++) n[i] |= 1 << t[i]; } return n; }, all = Array(w).fill(255), first = apply(all, []), end = apply(all, tests).join(), layers = [[first]], seen = new Map([[first.join(), 0]]);
  const put = (s, at) => { const k = s.join(); if (seen.has(k) && seen.get(k) <= at) return; seen.set(k, at); (layers[at] = layers[at] || []).push(s); };
  for (let n = 0; n < 24; n++) for (const s of layers[n] || []) {
    const k = s.join(); if (k === end) return n + more; if (seen.get(k) < n) continue; let moved = false; for (const f of tests) { const x = apply(s, [f]); if (x.join() !== k) { moved = true; put(x, n + 1); } }
    if (!moved) for (let a = 0; a < tests.length; a++) for (let b = 0; b < a; b++) { const x = apply(s, [tests[a], tests[b]]); if (x.join() !== k) put(x, n + 2); }
  }
  return null;
}
export const STEPS = {
  sort: cardsNeeded,
  lineup: it => { const d = it.data, L = TR.lineup; return looks(L.perms(d.people.length).map(x => x.at), d.says.filter(c => c.t).map(c => t => L.val(d, c, t))); },
  who: it => { const d = it.data, W = TR.who, n = d.people.length, back = t => d.kinds.map((_, k) => t.slice(k * n, k * n + n)), tint = (k, x) => d.kinds[k].things[x].slice(-1); return looks(W.space(d).map(T => T.flat()), d.clues.flatMap(c => c.t === 'twocolours' ? d.people.map((_, p) => t => tint(0, t[p]) !== tint(1, t[n + p])) : [t => W.val(d, c, back(t))]), JSON.stringify(it.answer).includes('?') ? 1 : 0); },
  barter: it => { const d = it.data, P = TR.places.barter; return d.goal === 'ring' ? sum(it.answer.map(k => d.stalls.filter((_, j) => j !== k && P.likes(d, j, P.gives(d, k))).length)) : P.solve(d).n; },
  evidence: it => sum(it.data.four.map(x => x.t ? x.t.length - 1 : x.n ? sum(x.n) : x.v.length)),
  fault: it => it.data.e.length
};

/* ---------- no thought needed: players who look at one thing only and get it right all the same ---------- */
const EASY = {
  sort: () => false,
  lineup: it => { const says = it.data.says.filter(s => s.l), row = uniq(says.flatMap(s => s.l).filter(p => p !== null)), rest = range(it.data.people.length).filter(p => !row.includes(p)); return says.length > 0 && [row.concat(rest), uniq(says.slice().reverse().flatMap(s => s.l).filter(p => p !== null)).concat(rest)].some(a => TR.same(a, it.answer)); },      // the photos simply one after the other
  who: it => it.answer.flat().filter(x => x !== '?').length <= it.data.clues.filter(c => c.t === 'has').length,      // nothing follows: what can be known is said
  barter: () => false, evidence: () => false,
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
const net = (kind, lines) => { let c = kind.map(String); for (let t = 0; t < 4; t++) c = c.map((x, i) => TR.hash(x + '|' + lines.filter(e => e[0] === i).map(e => c[e[1]]).sort() + '|' + lines.filter(e => e[1] === i).map(e => c[e[0]]).sort())); return c.sort().join(); };
/** What a puzzle is without its clothes: names, things, places on the screen, order of the sentences. Two with the same form are the same puzzle again; a band never holds both. */
export const FORM = {
  sort: it => JSON.stringify(it.data.rule),      // the same rule on other cards is the same puzzle again
  lineup: it => { const at = p => it.answer.indexOf(p); return it.data.says.filter(s => s.t).map(s => s.t === 'photo' ? 'p' + (at(s.l.find(p => p !== null)) - s.l.findIndex(p => p !== null)) + s.l.map(p => p === null ? '_' : 'x').join('') : s.t + [s.by, s.a, s.b, s.c].filter(p => p !== undefined).map(at).join('')).sort().join(' '); },
  who: it => {
    const d = it.data, two = d.kinds.length > 1, hue = (k, x) => two ? d.kinds[0].things.findIndex(t => t.slice(-1) === d.kinds[k].things[x].slice(-1)) : x, X = (k, x) => (two ? ['hat ', 'cup '][k] : ''), one = r => r.p !== undefined ? [[0, r.p]] : [X(r.k), [1, hue(r.k, r.x)]], out = []; if (d.prices) return d.clues.map(c => c.t === 'paid' ? 'paid ' + c.n : c.t + c.k + c.x).sort().join(' ') + JSON.stringify(d.prices.map(l => l.slice().sort()));
    for (const c of d.clues) { if (c.rule) continue; if (c.t === 'across') { const a = one(c.a), b = one(c.b); out.push(['opposite '].concat(a, b)); } else if (c.t === 'tie') out.push(['with '].concat(one({ k: c.k, x: c.x }), one({ k: c.k2, x: c.x2 }))); else for (const x of c.xs || [c.x]) out.push([c.t === 'has' ? 'has ' : 'not ', [0, c.p], ' ', ...one({ k: c.k, x })]); }
    if (d.seats) { const m = uniq(out.flat().filter(q => Array.isArray(q) && q[0] === 0).map(q => q[1])); for (const p of m) if (p < (p ^ 2) && m.includes(p ^ 2)) out.push(['face to face ', [0, p], [0, p ^ 2]]); }
    return least(out, [d.people.length, d.kinds[0].things.length]);
  },
  barter: it => { const d = it.data; if (d.goal === 'ring') return net(d.stalls.map(() => 'x'), d.stalls.flatMap((_, j) => d.stalls.map((_, k) => k !== j && TR.places.barter.likes(d, j, TR.places.barter.gives(d, k)) ? [k, j] : null).filter(Boolean))); const n = d.kinds.length, side = a => a.flatMap((m, i) => m ? [m + (i < 2 ? 'AB'[i] : ''), ...(i < 2 ? [] : [[0, i - 2]])] : []); return d.have.join() + ' ' + least(d.stalls.map(t => [...side(t.i), '>', ...side(t.o), t.more ? '+' : '']), [Math.max(1, n - 2)]); },
  evidence: it => { const d = it.data; return JSON.stringify(d.src || '') + d.four.map(x => x.t ? [x.t.join(''), x.t.slice().reverse().join('')].sort()[0] : x.n ? x.n.join('.') : x.v.slice().sort().join('')).sort().join(' '); },
  fault: it => { const d = it.data, what = d.ask === 'start' ? 'p' : 'w', at = {}; d.n.forEach((x, i) => { if (x[2] === what) at[i] = d.seen[Object.keys(at).length]; }); return d.ask + (d.days || '') + net(d.n.map((x, i) => x[2] + (at[i] === undefined ? '' : at[i])), d.e.flatMap(e => d.ask === 'start' ? [e, [e[1], e[0]]] : [e])); }
};
const LOOKS = {
  sort: it => { const d = it.data; return { rule: [5, d.rule.slice(1).join()], look: [1.5, d.rule[1]], answer: [2, d.news ? it.answer.join('') : d.lock + ':' + d.card.map(p => p.join('')).join()], sizes: [0.5, d.ins.concat(d.outs).map(c => c.length).join('')], figures: [3, figures(d)], door: [1, d.door ? d.door[0] : ''] }; },
  lineup: it => { const d = it.data; return { form: [4, FORM.lineup(it).split(' ')], talk: [3, d.says.filter(s => s.t).map(s => s.t + (s.l ? s.l.map(p => p === null ? '_' : 'x').join('') : '')).sort().join()], names: [2, names(d)], answer: [1.5, it.answer.join('')], first: [1, d.people[it.answer[0]].name], n: [0.5, d.people.length] }; },
  who: it => { const d = it.data; return { form: [4, it.data.prices ? it.recipe : FORM.who(it).split(' ')], talk: [3, d.clues.map(c => c.t + (c.k === undefined ? '' : c.k)).sort().join()], things: [2.5, d.kinds.flatMap(k => k.things)], names: [2, names(d)], answer: [1.5, JSON.stringify(it.answer)], prices: [1.5, d.prices ? d.prices.flat().join() : it.recipe] }; },
  barter: it => { const d = it.data, c = {}, side = a => a.map((n, i) => n ? n + 'xyzuvw'[i] : '').join(''); it.answer.forEach(k => { c[k] = (c[k] || 0) + 1; }); return { trades: [2.5, d.stalls.map(t => d.goal === 'ring' ? it.recipe + t.w.length : side(t.i) + '>' + side(t.o))], things: [2.5, d.kinds], answer: [2, it.answer.join('')], shape: [2, Object.values(c).join('')], first: [0.7, it.answer[0]], best: [1, d.best], have: [1, Math.max(...d.have)], turned: [1, d.goal === 'ring' ? 'ring' : / pot costs /.test(d.why) ? 'dear pot' : 'pot'] }; },
  evidence: it => { const d = it.data; return { legend: [2.5, d.src ? JSON.stringify(d.src) : it.recipe], who: [0.7, (d.who || []).join()], answer: [2, it.answer], trap: [1, it.trap && it.trap.answer], cards: [2.5, d.four.map(x => JSON.stringify(x))], best: [2, JSON.stringify(d.four[it.answer])], sizes: [1, d.four.map(x => (x.t || x.n || x.v).length).join('')] }; },
  fault: it => { const d = it.data, n = k => d.n.filter(x => x[2] === k).length; return { answer: [2.5, it.answer.join()], size: [1, n('p') + '.' + n('w')], dark: [2, d.seen.join('')], lines: [2.5, d.e.map(e => e.join('-'))], count: [1, it.answer.length], days: [0.5, d.days || 0] }; }
};
/** 0: nothing in common · 1: the same puzzle. */
function alike(a, b) { let all = 0, same = 0; for (const k in a) { const [w, x] = a[k], y = b[k][1]; all += w; if (Array.isArray(x)) { const s = uniq(x), t = new Set(y), both = s.filter(v => t.has(v)).length; same += w * both / (s.length + t.size - both); } else if (x === y) same += w; } return same / all; }
/** Where the answer stands, so that no place is right more often than others. */
const PLACE = { sort: it => it.data.news ? sum(it.answer) : 'l' + it.data.lock, lineup: it => it.answer[0], who: it => it.answer[0][0], barter: it => it.answer[0], evidence: it => it.answer, fault: it => it.answer[0] };

/* ---------- choosing ---------- */
/** All puzzles of an idea that may be taken: [{ item, steps, b, looks, place, cost }] */
function pool(type, place, band, idea, levels) {
  const out = [], seen = new Set(), P = TR.places[place], r = TR.rng(`sealed ${type} ${band} ${idea}`), why = {}, no = w => { why[w] = (why[w] || 0) + 1; };
  for (let k = 0; k < 2400 && !(out.length >= 150 && halves(out).few.length >= LEAST && halves(out).many.length >= LEAST); k++) {
    const it = TR.make(type, idea, levels[k % levels.length], r.int(2 ** 31)); if (!it) { no('no puzzle'); continue; } const look = JSON.stringify(it.data); if (seen.has(look)) { no('twice'); continue; } seen.add(look);
    if (OUT[it.recipe]) { no('by eye'); continue; } if (!it.trap || it.law) { no('no quick answer'); continue; } if (EASY[place](it)) { no('too easy'); continue; } if (!ROOM[place](it)) { no('no room'); continue; } if (TR.lint(it).length) { no('lint'); continue; }
    const o = { sealed: true, more: 1.5 }, bad = CHECK[place].check(TR, it, o); if (bad.length) { no('second program: ' + bad[0].replace(/\d+|“.*?”/g, '…').slice(0, 40)); continue; }
    const cost = place === 'sort' ? Math.min(3, sum(o.rivals.map(x => (1 - x[2]) / 2 ** (x[0] - o.own[0])))) : place === 'evidence' ? (o.lead < 0.15 ? 0.4 : 0) : 0; if (cost > 2.5) { no('other readings'); continue; }
    const steps = STEPS[place](it); if (steps === null) { no('no short way'); continue; }
    out.push({ item: it, idea, steps, form: FORM[place](it), open: JSON.stringify(it.answer).includes('?'), b: TR.level.difficulty(it), looks: LOOKS[place](it), at: PLACE[place](it), cost });
  }
  return [out, why];
}
/** Splits a pool into few and many steps, with as much room between them as leaves at least LEAST on either side. */
const LEAST = 24;
function halves(list) { const v = uniq(list.map(x => x.steps)).sort((a, b) => a - b), up = q => list.filter(x => x.steps <= q), down = q => list.filter(x => x.steps >= q); let best = null; for (const lo of v) for (const hi of v) if (lo < hi) { const a = up(lo).length, b = down(hi).length, n = Math.min(a, b), k = Math.min(n, LEAST) * 10 + (hi - lo) + n / 1000; if (!best || k > best.k) best = { k, lo, hi }; } return best ? { few: up(best.lo), many: down(best.hi), lo: best.lo, hi: best.hi } : { few: [], many: [], lo: 0, hi: 0 }; }
function choose(type, band) {
  const place = type.split('.')[0], [levels, quota] = PLAN[type][band], at = D.at[band], slots = [], report = [], r = TR.rng('chosen ' + type + band); let up = false;
  for (const idea in quota) { const [all, why] = pool(type, place, band, idea, levels), h = halves(all), n = quota[idea]; let f = n >> 1; if (n % 2) { if (up) f++; up = !up; } report.push(`${idea}: ${all.length} to choose from, few up to ${h.lo} (${h.few.length}), many from ${h.hi} (${h.many.length}), ${uniq(all.map(x => x.form)).length} different; out: ${JSON.stringify(why)}`); for (let i = 0; i < n; i++) slots.push({ few: i < f, from: i < f ? h.few : h.many }); }
  if (slots.filter(s => s.few).length !== D.per_band / 2 || slots.length !== D.per_band) throw new Error('the band isn’t half and half: ' + type + band);
  const sims = new Map(), like = (x, y) => { if (x.item.recipe > y.item.recipe) [x, y] = [y, x]; const k = x.item.recipe + y.item.recipe; let s = sims.get(k); if (s === undefined) { s = alike(x.looks, y.looks); sims.set(k, s); } return s; };
  const cost = l => {
    let c = 0; for (let i = 0; i < l.length; i++) { c += l[i].cost * 0.25; for (let j = 0; j < i; j++) { if (l[i] === l[j]) return 1e9; if (l[i].form === l[j].form) c += 40; c += like(l[i], l[j]) ** 2 * (l[i].idea === l[j].idea ? 14 : 2); } }
    const open = l.filter(x => x.open).length, mean = q => sum(q.map(x => x.b)) / q.length, few = l.filter((_, i) => slots[i].few), many = l.filter((_, i) => !slots[i].few), places = {}; for (const x of l) places[x.at] = (places[x.at] || 0) + 1;
    return c + (place === 'who' && band ? 4 * (open - 3) ** 2 : 0) + 60 * (mean(l) - at) ** 2 + 30 * (mean(few) - mean(many)) ** 2 + 0.25 * sum(Object.values(places).map(x => x * x)) + 2 * Math.max(0, Math.sqrt(sum(l.map(x => (x.b - at) ** 2)) / l.length) - 0.36);
  };
  let now = slots.map(s => r.pick(s.from)), c = cost(now), best = [c, now.slice()];
  for (let t = 0; t < 24000; t++) { const i = r.int(slots.length), old = now[i], heat = 0.6 * (1 - t / 24000) ** 2 + 0.005; now[i] = r.pick(slots[i].from); const n = cost(now); if (n <= c || r() < Math.exp((c - n) / heat)) { c = n; if (c < best[0]) best = [c, now.slice()]; } else now[i] = old; }
  return { report, list: best[1].map((x, i) => ({ part: x.item, recipe: x.item.recipe, idea: x.idea, few: slots[i].few })) };
}
const write = file => {
  const only = arg('kind') ? arg('kind').split(',').map(Number) : D.list, lines = [];
  for (const kind of only) { const type = Object.keys(PLAN).find(t => TR.type(t).kind === kind), bands = range(D.bands).map(b => { const t = Date.now(), x = choose(type, b); console.log(`${type}, band ${b + 1}\n   ${x.report.join('\n   ')}\n   ${((Date.now() - t) / 1000).toFixed(0)} s`); return x.list; }); lines.push(`${JSON.stringify(String(kind))}:{"type":${JSON.stringify(type)},"bands":[\n${bands.map(b => '[\n' + b.map(x => JSON.stringify(x)).join(',\n') + '\n]').join(',\n')}\n]}`); }
  fs.writeFileSync(file, `/* The sealed puzzles: finished, as complete data, so that a generator that is mended later can't change a puzzle that half of the players have met. Written by tools/workshop/sealed.mjs, which also says how they were chosen and what a step is. NEVER change this file once a build with the draw switched on is out: tests/sealed.test.mjs holds a mark of every puzzle.\n   TR.sealed.kinds[kind].bands[0..2]: sixteen puzzles { part: the finished item, recipe, idea, few: few steps for its idea }. Everything in here is held back: nothing else in the app may show it. */\nglobalThis.TR.sealed = {"version":1,"kinds":{\n${lines.join(',\n')}\n}};\n`); console.log('written: ' + Math.round(fs.statSync(file).size / 1024) + ' KB');
};

/* ---------- what is in the file ---------- */
export function look(S) {
  const bad = [], rows = []; for (const [kind, k] of Object.entries(S.kinds)) k.bands.forEach((band, b) => {
    const place = k.type.split('.')[0], steps = band.map(x => STEPS[place](x.part)), diff = band.map(x => TR.level.difficulty(x.part)), mean = l => sum(l) / l.length, L = band.map(x => LOOKS[place](x.part)); let top = 0, pair = ''; for (let i = 0; i < 16; i++) for (let j = 0; j < i; j++) { const s = alike(L[i], L[j]); if (s > top) { top = s; pair = band[i].recipe + ' and ' + band[j].recipe; } }
    const forms = band.map(x => FORM[place](x.part)); forms.forEach((f, i) => { if (forms.indexOf(f) < i) bad.push(`${band[forms.indexOf(f)].recipe} and ${band[i].recipe} are one puzzle in other clothes`); });
    const ideas = uniq(band.map(x => x.idea)); for (const i of ideas) { const f = steps.filter((_, n) => band[n].idea === i && band[n].few), m = steps.filter((_, n) => band[n].idea === i && !band[n].few); if (Math.max(...f) >= Math.min(...m)) bad.push(`${k.type} band ${b + 1}, ${i}: few and many steps overlap`); }
    rows.push({ kind, type: k.type, band: b + 1, ideas: ideas.map(i => i + ' ' + band.filter(x => x.idea === i).length).join(', '), steps: ideas.map(i => { const q = v => { const l = steps.filter((_, n) => band[n].idea === i && band[n].few === v).sort((x, y) => x - y); return l[0] + (l.length > 1 && l[l.length - 1] !== l[0] ? '–' + l[l.length - 1] : ''); }; return `${i} ${q(true)} / ${q(false)}`; }).join(', '), hard: mean(diff), few: mean(diff.filter((_, i) => band[i].few)), many: mean(diff.filter((_, i) => !band[i].few)), lo: Math.min(...diff), hi: Math.max(...diff), top, pair });
    band.forEach(x => { const now = TR.remake(x.recipe); if (!TR.same(now, x.part)) bad.push(x.recipe + ' doesn’t build this puzzle any more'); });
  }); return { bad, rows };
}
if (process.argv[1] && path.basename(process.argv[1]) === 'sealed.mjs') {
  const file = arg('out') || path.join(root, 'data/sealed.js'); if (args.includes('--write')) { if (TR.brand.draw && !args.includes('--anyway')) { console.log('The draw is switched on in data/brand.js: these puzzles may be out already. Nothing is written.'); process.exit(1); } write(file); }
  if (!fs.existsSync(file)) { console.log('no file yet: --write makes it'); process.exit(1); } new Function(fs.readFileSync(file, 'utf8'))(); const { bad, rows } = look(TR.sealed);
  for (const x of rows) console.log(`${x.type.padEnd(13)} band ${x.band}  ${x.hard.toFixed(2)} (few ${x.few.toFixed(2)}, many ${x.many.toFixed(2)}, from ${x.lo.toFixed(2)} to ${x.hi.toFixed(2)})  most alike ${x.top.toFixed(2)}: ${x.pair}\n    ${x.ideas}   steps, few / many: ${x.steps}`);
  console.log(bad.length ? bad.join('\n') : 'every recipe builds the puzzle in the file'); process.exit(bad.length ? 1 : 0);
}
