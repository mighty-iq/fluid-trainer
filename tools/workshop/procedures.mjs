/* What somebody can do who has only practised one idea: a small procedure for each idea of the six kinds of the draw, and what it answers to a puzzle of another idea.
   A held-back idea is only held back if none of these procedures solves it: a new wiring of a practised thought is not a new thought. The choice of the sealed puzzles leaves out every puzzle that one of them solves,
   and tests/held.test.mjs runs them over fresh puzzles of every held-back idea: more than 40 in 100 solved is a failure.

     In or out       the families of rules this idea teaches: does one of them fit all eight cards and give the same answer? (For cards that are built: does the finished pair fit it?)
     The queue, Who has what     this idea's kinds of sentences, together with the plain ones and all that are practised. ALIAS: another wording for the same thought. Every sentence that is not understood is passed over
     Swap your way   the best plan of somebody who knows only this idea's special rule and leaves any other one alone
     How sure?       the clues weighed one by one as if everything were put back; the share of one kind; and what the held-back ideas teach
     What broke?     cover: leave out what a working end needs; of the rest the fewest that stand before every other end (shared, floors, apart, suspect, calls) · cut: the fewest breaks after which exactly these are dark, rows of tries included (hidden, single, travels, ring, web)
                     curtain: where two stories differ · centre: from whom all are near enough · flips: the fewest turns · witness: the same as cut, but one lit window is not believed · switches: the same as cut, but against what is shown
                     isles: the fewest breaks after which just those are joined who hear the same song · count: the fewest that leave water for as many flowers as the cups are enough for
                     Where nobody sits in the dark (songs), the others are given their best chance: the biggest group is taken for lit, the rest for dark. */
const range = n => Array.from({ length: n }, (_, i) => i), same = (a, b) => JSON.stringify(a) === JSON.stringify(b), sum = l => l.reduce((a, b) => a + b, 0), pick = (n, k, from = 0) => k ? range(n).slice(from).flatMap(i => pick(n, k - 1, i + 1).map(l => [i, ...l])) : [[]];

/* ---------- what broke? ---------- */
const spots = (d, k) => d.n.map((x, i) => x[2] === k ? i : -1).filter(i => i >= 0), ids = l => l.map(i => 'p' + i).sort();
/** By the map alone, from the top down: which ends stand below one of these parts. */
const beneath = (d, bad) => { const P = spots(d, 'p'), up = {}; for (const [a, b] of d.e) up[b] = a; return spots(d, 'w').map(w => { for (let i = up[w]; i !== undefined; i = up[i]) if (bad.some(q => P[q] === i)) return true; return false; }); };
/** Which ends are still joined by a whole way: a number for each. */
function groups(d, bad) { const P = spots(d, 'p'), out = new Set(bad.map(i => P[i])), at = d.n.map((_, i) => i), find = i => at[i] === i ? i : at[i] = find(at[i]); for (const [a, b] of d.e) if (!out.has(a) && !out.has(b)) at[find(a)] = find(b); return spots(d, 'w').map(find); }
/** Which ends get nothing if these parts let nothing through. In a kitchen everything needs all that comes into it, a line of its own colour goes on by itself. */
function dark(d, bad) {
  const P = spots(d, 'p'), out = new Set(bad.map(i => P[i])), W = spots(d, 'w');
  if (d.song) return beneath(d, bad);
  if (d.net === 'all') { const ok = i => !out.has(i) && d.e.filter(e => e[1] === i).every(e => ok(e[0])); return W.map(w => !ok(w)); }
  if (d.net === 'two') return W.map(w => d.e.some(e => e[2] === d.n[w][3] && (out.has(e[0]) || out.has(e[1]))));
  const got = new Set(spots(d, 's')), todo = [...got]; while (todo.length) { const a = todo.pop(); for (const [x, y] of d.e) for (const [u, v] of [[x, y], [y, x]]) if (u === a && !got.has(v) && !out.has(v)) { got.add(v); if (d.n[v][2] !== 'w') todo.push(v); } } return W.map(w => !got.has(w));
}
const biggest = d => { const n = {}; for (const x of d.song) n[x] = (n[x] || 0) + 1; const m = Math.max(...Object.values(n)); return d.song.find(x => n[x] === m); }, shown = d => d.song ? d.song.map(x => x !== biggest(d)) : d.phone ? d.phone.map(x => x === 2 ? null : !!x) : d.seen.map(x => x === 2 ? null : !x), fewest = (n, ok) => { for (let k = 1; k < 6; k++) { const l = pick(n, k).filter(ok); if (l.length) return l.length === 1 ? ids(l[0]) : null; } return null; }, agree = (now, seen) => now.every((x, i) => seen[i] === null || x === seen[i]);
const FAULT = {
  cover(d) { if (d.ask !== 'broke') return null; const s = shown(d), n = spots(d, 'p').length, D = range(n).map(i => dark(d, [i])), may = i => !D[i].some((x, w) => x && s[w] === false); return fewest(n, l => l.every(may) && s.every((x, w) => !x || l.some(i => D[i][w]))); },
  cut(d) { if (d.ask !== 'broke') return null; const s = shown(d), n = spots(d, 'p').length; return fewest(n, l => agree(dark(d, l), s) && d.tries.every(t => agree(dark(d, t.x ? l.map(i => i === t.x[0] ? t.x[1] : i === t.x[1] ? t.x[0] : i) : l.filter(i => !t.f.includes(i))), t.seen.map(x => !x)))); },
  known(d) { if (!d.off) return null; const s = shown(d), n = spots(d, 'p').length; return fewest(n, l => agree(dark(d, [...new Set(l.concat(d.off))]), s)); },      // the switches that are off taken for broken ones that one knows of already
  curtain(d) { if (d.ask !== 'look') return null; const s = shown(d), n = spots(d, 'p').length; for (let k = 1; k < 4; k++) { const l = pick(n, k).filter(q => agree(dark(d, q), s)).map(q => dark(d, q)); if (l.length !== 2) { if (l.length) return null; continue; } const x = range(s.length).filter(i => s[i] === null && l[0][i] !== l[1][i]); return x.length === 1 ? ['w' + x[0]] : null; } return null; },
  centre(d) { if (d.ask !== 'start') return null; const n = d.seen.length, near = range(n).map(i => d.e.filter(e => e.includes(i)).map(e => e[0] === i ? e[1] : e[0])), l = pick(n, d.two || 1).filter(q => { let k = new Set(q); for (let t = 0; t < d.days; t++) k = new Set([...k].flatMap(i => [i, ...near[i]])); return d.seen.every((x, i) => !!x === k.has(i)); }); return l.length === 1 ? ids(l[0]) : null; },
  flips(d) { if (d.ask !== 'broke' || d.net === 'two' || d.net === 'all') return null; const P = spots(d, 'p'), up = {}, s = shown(d); d.e.forEach(([a, b]) => { up[b] = a; }); const W = spots(d, 'w'); return fewest(P.length, l => W.every((w, i) => { let k = 0, at = up[w], far = 0; while (at !== undefined && far++ < 20) { if (l.includes(P.indexOf(at))) k++; at = up[at]; } return s[i] === null || (k % 2 === 1) === s[i]; })); },
  witness(d) { if (d.ask !== 'broke') return null; const s = shown(d), n = spots(d, 'p').length; return fewest(n, l => { const x = dark(d, l), off = x.map((v, i) => v !== s[i] ? i : -1).filter(i => i >= 0); return off.length === 1 && x[off[0]]; }); },
  isles(d) { if (!d.song) return null; return fewest(spots(d, 'p').length, l => { const g = groups(d, l); return d.song.every((x, i) => d.song.every((y, j) => (x === y) === (g[i] === g[j]))); }); },
  count(d) { if (!d.cups) return null; const s = shown(d); return fewest(spots(d, 'p').length, l => { const x = dark(d, l); return agree(x, s) && x.filter(v => !v).length === d.cups / d.get; }); },
  switches(d) { if (!d.off) return null; const s = shown(d), n = spots(d, 'p').length; return fewest(n, l => agree(dark(d, range(n).filter(i => d.off.includes(i) !== l.includes(i))), s)); }
};
const TEACH = { shared: ['cover'], floors: ['cover'], apart: ['cover'], suspect: ['cover'], calls: ['cover'], hidden: ['cut', 'cover'], travels: ['cut'], single: ['cut'], ring: ['cut'], web: ['cut'], curtain: ['curtain', 'known'], pairs: ['curtain'], circle: ['curtain'], kitchen: ['cover'], hole: ['cover'], gossip: ['centre'], turned: ['flips'], candle: ['witness'], stuck: ['switches'], songs: ['isles'], cups: ['count'] };

/* ---------- sentences ---------- */
/** The same thought in other words. */
const ALIAS = { who: { paid: 'sum' }, lineup: {} };
const TYPES = {}, typesOf = (TR, place, type, id) => { const key = place + '.' + id; if (TYPES[key]) return TYPES[key]; const i = TR.places[place].ideas.find(x => x.id === id), t = new Set(); for (let lv = i.lv[0]; lv <= i.lv[1]; lv++) for (let s = 1; s <= 25; s++) { const it = TR.make(type, id, lv, s); if (it) for (const c of it.data.clues || it.data.says) if (c.t) t.add(c.t); } return TYPES[key] = t; };
const practised = (TR, place, type) => { const key = place + '.*'; return TYPES[key] || (TYPES[key] = new Set(TR.places[place].ideas.filter(i => !i.held).flatMap(i => [...typesOf(TR, place, type, i.id)]))); };
function sentences(TR, place, it, id) {
  const d = it.data, know = new Set([...practised(TR, place, it.type), ...typesOf(TR, place, it.type, id)]), ok = c => !c.t || know.has(c.t) || know.has(ALIAS[place][c.t]);
  if (place === 'who') { const l = TR.who.solve(d, range(d.clues.length).filter(i => !ok(d.clues[i]))); return l.length < 400 ? TR.who.marks(l) : null; }
  const L = TR.lineup, all = L.perms(d.people.length).filter(x => d.says.every(c => !c.t || !ok(c) || L.val(d, c, x.at))); return all.length === 1 ? all[0].line : null;
}

/* ---------- plans ---------- */
/** The stalls as somebody sees them who doesn't know their special rule. */
function plain(TR, it, id) {
  const P = TR.places.barter, d = TR.clone(it.data); if (d.goal === 'ring' && id === 'ring') return P.solve(d).way; if (d.goal === 'ring') { const n = d.stalls.length, takes = (a, b) => P.likes(d, b, P.gives(d, a)); let best = null; for (const a of range(n)) for (const b of range(n)) if (a < b && takes(a, b) && takes(b, a)) best = best || [a, b]; if (best) return best; const way = [0]; for (;;) { const k = range(n).find(q => !way.includes(q) && takes(way[way.length - 1], q)); if (k === undefined) break; way.push(k); } while (way.length > 1 && !takes(way[way.length - 1], way[0])) way.pop(); return way.length > 1 ? way : null; }
  const pot = d.kinds.indexOf('pot'); d.stalls.forEach(t => { if (id !== 'warm') delete t.hot; if (id !== 'dear') delete t.more; if (id !== 'pot' && pot >= 0 && t.i[pot] && t.o[pot]) t.o[pot] = 0; }); const s = P.solve(d); return s && s.way;
}

/* ---------- how sure? ---------- */
const LOOKS = {
  back: (TR, d, x) => { if (d.c !== 'mix' && d.c !== 'gone') return null; const w = TR.places.evidence.E.weights(Object.assign({}, d, { c: 'mix' }), x); return w[0] / Math.max(1e-9, w[1]); },      // every piece is a clue of its own, as if it had been put back
  share: (TR, d, x) => x.n ? x.n[d.src[0].indexOf(Math.max(...d.src[0]))] / sum(x.n) : x.t ? sum(x.t) / x.t.length : null, light: (TR, d, x) => x.t ? 1 - sum(x.t) / x.t.length : null,
  /* what the held-back ideas teach */
  steps: (TR, d, x) => { if (!x.t || d.c !== 'next') return null; const same = x.t.filter((v, i) => i && v === x.t[i - 1]).length, turns = x.t.length - 1 - same, [a, b] = d.src; return (a / b) ** same * ((10 - a) / (10 - b)) ** turns; },
  used: (TR, d, x) => { if (!x.n) return null; const w = m => x.n.reduce((p, c, t) => { for (let i = 0; i < c; i++) p *= Math.max(0, m[t] - i); return p; }, 1); return w(d.src[0]) / Math.max(1e-9, w(d.src[1])); },
  met: (TR, d, x) => x.v && d.full ? sum(x.v.filter(v => v >= d.full)) / sum(x.v) : null, all: (TR, d, x) => x.v ? x.v.reduce((p, v) => p * v, 1) / 10 ** x.v.length : null
};
/** say, look, again: nothing in them is on the cards of another idea. */
const EVIDENCE = { only: ['back'], plus: ['back'], same: ['back'], dry: ['back'], fits: ['back'], weight: ['back'], three: ['back'], rare: ['back'], sell: ['back'], wheel: ['share', 'light'], beads: ['steps'], eaten: ['used'], coach: ['met'], bridges: ['all'] };

/* ---------- in or out ---------- */
const FAMILY = {}, families = (TR, id) => { if (FAMILY[id]) return FAMILY[id]; const i = TR.places.sort.ideas.find(x => x.id === id), f = new Set(); for (let lv = i.lv[0]; lv <= i.lv[1]; lv++) for (let s = 1; s <= 12; s++) { const it = TR.make('sort.figures', id, lv, s); if (it) f.add(it.data.rule[0]); } return FAMILY[id] = f; };
function rules(TR, it, id) {
  const P = TR.places.sort, d = it.data, f = families(TR, id); if (d.rule && f.has(d.rule[0])) return true;
  return P.lib(d).concat(P.after(d)).some(q => f.has(q.r[0]) && q.w <= P.R.weight(d.rule) + 1 && d.ins.every(c => q.t(c)) && d.outs.every(c => !q.t(c)) && (d.news ? d.news.every((c, i) => +q.t(c) === it.answer[i]) : q.t(it.answer[0]) && !q.t(it.answer[1])));
}

/** Does somebody who has practised (or met) the idea `id`, and nothing else, solve this puzzle with what it taught? */
export function solves(TR, place, id, it) {
  const d = it.data; if (place === 'sort') return rules(TR, it, id);
  if (place === 'fault') return (TEACH[id] || []).some(k => { const a = FAULT[k](d); return !!a && same(a, it.answer); });
  if (place === 'who' || place === 'lineup') { const a = sentences(TR, place, it, id); return !!a && same(a, it.answer); }
  if (place === 'barter') { const w = plain(TR, it, id); return !!w && TR.places.barter.judge(it, w).right; }
  return (EVIDENCE[id] || []).some(k => { const v = d.four.map(x => LOOKS[k](TR, d, x)); if (v.includes(null)) return false; const m = Math.max(...v); return v.filter(x => x === m).length === 1 && v.indexOf(m) === it.answer; });
}
/** The ideas of this kind whose procedure solves this puzzle, without its own. held: the held-back ideas that are used for the draw. */
export const others = (TR, place, it) => TR.places[place].ideas.filter(i => i.id !== it.idea && !i.spare && (!i.held || TR.places[place].ideas.find(x => x.id === it.idea))).map(i => i.id).filter(id => solves(TR, place, id, it));
