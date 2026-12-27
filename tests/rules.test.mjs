/* The rules a player reads against the game that is played: wherever a number stands in both, they have to be the same number.
   What a sentence says is read from the text; what the game allows is found out by playing (every move of a wide board, every test that can still be made), never by looking at the puzzle's own numbers.
   node tests/rules.test.mjs [seeds] */
import { load, ok, end } from './load.mjs';
const TR = load(), N = +process.argv[2] || 6, L = TR.places.last, G = L.games, range = n => Array.from({ length: n }, (_, i) => i), sorted = l => [...new Set(l)].sort((a, b) => a - b);
const NUM = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'], n = w => NUM.includes(w) ? NUM.indexOf(w) : +w, W = '(' + NUM.join('|') + '|\\d+)';
const flat = html => String(html).replace(/<svg[\s\S]*?<\/svg>/g, ' ').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
/** "one to four" → 1 2 3 4 · "one, two or three" → 1 2 3 · "two" → 2. Null if the text has no number there. */
const said = t => { let m = new RegExp(`\\b${W} to ${W}\\b`).exec(t); if (m) return range(n(m[2]) - n(m[1]) + 1).map(i => i + n(m[1])); m = new RegExp(`\\b${W}(?:(?:, ${W})* or ${W})?\\b`).exec(t); return m ? sorted(m[0].split(/, | or /).map(n)) : null; };
ok(TR.same(said('Take one to four beads'), [1, 2, 3, 4]) && TR.same(said('Take one, two or three beads'), [1, 2, 3]) && TR.same(said('on two or three free'), [2, 3]) && said('as you like') === null, 'the reader of numbers');
const checked = {}; const same = (kind, a, b, what) => { checked[kind] = (checked[kind] || 0) + 1; return ok(TR.same(a, b), `${kind} ${what}: the text says ${JSON.stringify(a)}, the game allows ${JSON.stringify(b)}`); };

/* ---------- Last move: every idea on every height ---------- */
/* The same rules on a board with all the room there is; what one move can do there: how many fields, stones, beads. */
const WIDE = {
  planks: d => { const e = Object.assign({}, d, { w: 6, h: 4, hole: [] }); return [G.planks.moves(e, { p: [] }), m => m[0].split('.').length]; },
  path: d => { const e = Object.assign({}, d, { n: 40, hole: [] }), s = { at: 0, way: [0], token: d.wait ? 1 : undefined }; return [G.path.moves(e, s).filter(m => m[0] !== 'wait'), m => m[1].at]; },
  chain: d => { const e = Object.assign({}, d, { n: 40, gold: 20 }), s = { l: 0, r: 39, take: [], t: 0 }; return [G.chain.moves(e, s), m => m[1].take.length]; }
};
const HITS = { chain: t => [...t.matchAll(/aria-label="Take (\d+) from/g)].map(m => +m[1]), path: t => [...t.matchAll(/aria-label="Move (\d+) on"/g)].map(m => +m[1]) };
const boards = new Set();
for (const idea of L.ideas) for (let level = idea.lv[0]; level <= idea.lv[1]; level++) for (let seed = 1; seed <= 5 * N; seed++) {
  const it = TR.make('last', idea.id, level, seed); if (!ok(it, idea.id + ' ' + level + ' ' + seed)) continue;
  const { g, d, s, none } = it.data, rule = G[g].rule(d), at = `${idea.id} ${level}, seed ${seed}, “${rule}”`; boards.add(g);
  ok(flat(L.tools(it, L.start(it))).includes(rule), at + ': this is the text on the screen');
  if (WIDE[g]) {
    const [m, size] = WIDE[g](d), here = G[g].moves(d, s).filter(x => x[0] !== 'wait'), can = said(rule); same('last', can, sorted(m.map(size)), at);
    if (HITS[g]) { const h = sorted(HITS[g](L.plate(it, L.start(it), { w: 336, h: 270 }))); ok(h.length && h.every(x => can.includes(x)), `${at}: a place to tap for ${h.join(', ')}`); }
    if (g === 'chain') ok(here.every(x => can.includes(x[1].take.length)), at + ': a move here');
  } else if (g === 'shelves') { same('last', said(rule.split('completes')[1]), [Math.min(...range(6).filter(k => G.shelves.over({ r: [6], set: 0 }, { c: range(k).map(j => [0, j, 0]), t: 0 }) === false))], at); }
  else ok(!new RegExp(`\\b${W}\\b`).test(rule.replace(/\bone\b/g, 'a')), at + ': a number nobody checks');
  if (g === 'rows') {      // no number, but how many rows, and who wins
    const all = G.rows.moves(d, { r: [3, 4], o: [[], []], t: 0 }).map(m => [3 - m[1].r[0], 4 - m[1].r[1]]); ok(all.some(([a, b]) => a && b) === /from both/.test(rule) && all.every(([a, b]) => !a || !b || a === b), at + ': one row or both'); ok(G.rows.over(d, { r: [0, 0] }) === /last stone loses/.test(rule), at + ': who wins');
  }
  ok(none === (level >= 7), at + ': the other button');
}
ok(boards.size === 9, 'all boards of Last move were seen: ' + [...boards].join(' '));

/* ---------- Impossible?: what one move does ---------- */
{ const P = TR.places.impossible, S = P.systems, gap = (d, i, j) => { const a = Math.abs(i - j) - 1; return d.ring ? Math.min(a, d.n - 2 - a) : a; }, X = (d, i) => i % d.w, Y = (d, i) => Math.floor(i / d.w), J = k => k.split('.').map(Number);
  const RULE = {
    seats: (d, s, m, t) => [said(t.split('exactly')[1]), sorted(m.map(x => gap(d, ...J(x[0]))))], table: (d, s, m, t) => RULE.seats(d, s, m, t),
    cups: (d, s, m, t) => [said(t.split('turn over')[1]), sorted(m.map(x => x[1].filter((v, i) => v !== s[i]).length))],
    bowls: (d, s, m, t) => [said(t.split('take')[1]), sorted(m.map(x => Math.max(...x[1].map((b, i) => s[i].length - b.length))))],
    board: (d, s, m, t) => [t.startsWith('A frog') ? sorted([...said(t.split('straight')[0]), ...said(t.split('straight')[1])]) : said(t), sorted(m.flatMap(x => [Math.abs(X(d, x[1]) - X(d, s)), Math.abs(Y(d, x[1]) - Y(d, s))]).filter(Boolean))]
  };
  for (const i of P.ideas) for (let l = i.lv[0]; l <= i.lv[1]; l++) for (let seed = 1; seed <= N; seed++) {
    const it = TR.make('impossible', i.id, l, seed); if (!it) continue; const D = it.data, f = RULE[D.sys], rule = S[D.sys].rule(D.d); if (!f) continue;
    for (const s of D.starts) { const m = S[D.sys].moves(D.d, s); if (!m.length) continue; const [a, b] = f(D.d, s, m, rule); same('impossible', a, b, `${i.id} ${l}, seed ${seed}, “${rule}”`); }
  }
}

/* ---------- so many tests, cards, keys ---------- */
/* A player who taps about until nothing more can be tested: how many the game took. */
const COUNT = /\b(?:You have|You can send|with(?: up to)?) (?:up to )?X (?:tests?|cards?|numbers?|rows?|keys?)\b|\bX tests?\b/.source.replace(/X/g, W), OWN = ['fed', 'sent', 'given', 'tried', 'own', 'keys'];
const own = w => Math.max(0, ...OWN.map(k => Array.isArray(w[k]) ? w[k].filter(x => x !== 'r').length : 0));      // 'r': the box is let go, which is no test
const spend = (P, it, seed) => {
  const r = TR.rng('tap' + seed); let w = P.start(it), most = 0, last = 0;
  for (let k = 0; k < 2000 && !(k > 400 && k > 9 * last); k++) {
    const ids = [...(P.tools(it, w, { w: 366, h: 200 }) + P.plate(it, w, { w: 366, h: 478 })).matchAll(/<(?:button|g|div|span)[^>]*data-do="([^"]+)"[^>]*>/g)].filter(m => !/ disabled/.test(m[0]) && !/^(back|ans)/.test(m[1])).map(m => m[1]).filter(x => x !== 'main').concat(it.place === 'code' ? 'main' : []); if (!ids.length) break;
    const go = ids.filter(x => /^(feed|send|try|go|key|hold|test|main)$/.test(x)), x = P.tap(it, w, go.length && r.chance(0.5) ? r.pick(go) : r.pick(ids)); if (own(x) >= own(w)) w = x; if (own(w) > most) { most = own(w); last = k; }
  }
  return most;
};
for (const [type, n0] of [['probe.machines', 2], ['probe.strings', 1], ['spark', 1], ['setseen', 1], ['guess.figures', 1], ['guess.numbers', 1], ['code', 1], ['teach.figures', 2], ['teach.numbers', 2], ['teach.strings', 2]]) {
  const t = TR.type(type), P = TR.places[t.place]; let seen = 0;
  for (const i of P.ideas) for (const l of new Set([i.lv[0], i.lv[1]])) for (let seed = 1; seed <= n0; seed++) {
    const it = TR.make(type, i.id, l, seed); if (!it) continue; const w = P.start(it), text = [typeof P.ask === 'function' ? P.ask(it, w) : it.ask, flat(P.tools(it, w, { w: 366, h: 200 })), flat(P.plate(it, w, { w: 366, h: 478 }))].join(' | '), m = new RegExp(COUNT).exec(text); if (!m) continue;
    seen++; same(type, n(m.slice(1).find(x => x !== undefined)), spend(P, it, seed), `${i.id} ${l}, seed ${seed}, “${m[0]}”`);
  }
  ok(seen >= 4, `${type}: only ${seen} puzzles say how many`);
}

/* ---------- a market that closes, a cup game, costs that grow, things to bring ---------- */
const deal = (type, f, seeds = N) => { const P = TR.places[TR.type(type).place]; for (const i of P.ideas) for (const l of new Set([i.lv[0], i.lv[1]])) for (let seed = 1; seed <= seeds; seed++) { const it = TR.make(type, i.id, l, seed); if (it) f(it, P, `${i.id} ${l}, seed ${seed}`); } };
deal('barter', (it, P, at) => {
  const m = new RegExp(`closes after ${W} swaps`).exec(it.data.rule); if (!m) return; let most = 0; const r = TR.rng(at);
  for (let k = 0; k < 400 && most < 12; k++) { let w = P.start(it); for (;;) { const x = r.shuffle(it.data.stalls.map((_, i) => 'a' + i)).map(id => P.tap(it, w, id)).find(x => x.way.length > w.way.length); if (!x) break; w = x; } most = Math.max(most, w.way.length); }
  same('barter', n(m[1]), most, at);
}, 2 * N);
deal('moving', (it, P, at) => {
  const cups = range(it.data.n), M = P.M.table, play = hit => { const c = []; let T = M(it.data, c); while (!T.over && c.length < 40) { const x = cups.find(x => (M(it.data, c.concat(x)).got > T.got) === hit); c.push(x); T = M(it.data, c); } return [c, T]; }, count = l => [n(l[1]), n(l[2] === 'twice' ? 'two' : l[2])];
  const [won, A] = play(true), [lost, B] = play(false), text = w => flat(P.tools(it, w, { w: 366, h: 200 }) + P.plate(it, w, { w: 366, h: 478 })), m = new RegExp(`Find it ${W} times, and you win\\. Miss it ${W} times`).exec(text(P.start(it))); if (!ok(m, 'moving ' + at + ': what wins')) return;
  same('moving', count(m), [A.got, B.miss], at); ok(A.over === 'won' && B.over === 'lost' && won.length === A.got && lost.length === B.miss, 'moving ' + at + ': both ends');
  const again = new RegExp(`find it ${W} times, before you miss (twice|${W} times)`).exec(text({ c: lost, again: true })); if (!ok(again, 'moving ' + at + ': the second game says what wins')) return;
  const go = hit => { const c = lost.slice(); let T = null, k = 0; while (k < 20 && !(T && T.over)) { const was = T || { got: 0 }; const x = cups.find(x => (M(it.data, c.concat(x)).got > was.got) === hit); c.push(x); T = M(it.data, c); k++; } return T; }; same('moving', count(again), [go(true).got, go(false).miss], at + ', second game');
}, 2);
deal('routes', (it, P, at) => {
  const d = it.data, t = it.ask + ' ' + (d.rule || ''), num = r => { const m = new RegExp(r.replace('#', W)).exec(t); return m ? n(m[1]) : null; }, line = f => d.e.findIndex(e => e[3] && f(e[3]) && !e[3].one), start = P.first(d);
  const more = num('a brown line costs # more'), k = line(o => o.mud); if (more !== null && k >= 0) { const [a, b] = d.e[k], s = Object.assign({}, start, { at: a }), x = P.step(d, s, b, k), y = P.step(d, x.s, a, k), z = P.step(d, y.s, b, k); same('routes', [more, more], [y.show - x.show, z.show - y.show], at); }
  const change = num('blue and green costs # more'); if (change !== null) { const k = line(o => o.tram), o = d.e[k][3].tram, s = l => P.step(d, Object.assign({}, start, { at: d.e[k][0], last: l }), d.e[k][1], k).show; same('routes', change, s(3 - o) - s(o), at); }
  const ticket = num('every blue line costs #\\.'); if (ticket !== null) { const k = line(o => o.blue), i = d.things.findIndex(x => x[1] === 'ticket'); same('routes', ticket, P.step(d, Object.assign({}, start, { at: d.e[k][0], got: 1 << i }), d.e[k][1], k).show, at); }
  const third = /Every third line you walk is free/.test(t); if (third) { const k = d.e.findIndex(e => !e[3]), free = range(6).filter(q => P.step(d, Object.assign({}, start, { at: d.e[k][0], n: q }), d.e[k][1], k).show === 0).map(q => q + 1); same('routes', [3, 6], free, at); }
  const bring = /(?:Fetch|Bring) (both|all (\w+)) (parcels|letters)/.exec(t); if (bring) same('routes', bring[1] === 'both' ? 2 : n(bring[2]), d.things.filter((x, i) => /parcel|letter/.test(x[1]) && d.need & 1 << i).length, at);
});
deal('crates', (it, P, at) => { const m = /Push (both|all (\w+)|the) box/.exec(it.ask); if (m) same('crates', m[1] === 'the' ? 1 : m[1] === 'both' ? 2 : n(m[2]), it.data.p.length, at); });
deal('fault', (it, P, at) => { const m = new RegExp(`You may (?:open|ask) ${W} (?:curtain|person)`).exec(it.data.rule || ''); if (!m) return; let w = P.start(it), most = 0; for (const id of [...P.plate(it, w, { w: 366, h: 478 }).matchAll(/data-do="([^"]+)"/g)].map(x => x[1])) { w = P.tap(it, w, id); most = Math.max(most, w.set.length); } same('fault', n(m[1]), most, at); }, 2);

/* ---------- what can be typed and fed ---------- */
{ const P = TR.places['probe.strings'], i = P.ideas[0], it = TR.make('probe.strings', i.id, i.lv[0], 1), w0 = P.start(it), m = new RegExp(`Feed it ${W} to ${W} beads`).exec(flat(P.plate(it, w0, { w: 366, h: 478 }))); let w = w0; const id = [...P.tools(it, w0, { w: 366, h: 200 }).matchAll(/data-do="([^"]+)"/g)].map(x => x[1]).find(x => P.tap(it, w0, x).f.r.length === 1); for (let k = 0; k < 9; k++) w = P.tap(it, w, id); if (ok(m, 'probe.strings: how many beads')) same('probe.strings', [1, n(m[2])], [n(m[1]), w.f.r.length], 'the row that is fed'); }
{ const P = TR.places['guess.numbers'], i = P.ideas[0], it = TR.make('guess.numbers', i.id, i.lv[0], 1), tools = P.tools(it, P.start(it), { w: 366, h: 200 }), m = new RegExp(`number from ${W} to ${W}`).exec(flat(tools)), ids = [...tools.matchAll(/data-do="([^"]+)"/g)].map(x => x[1]).filter(x => !/send|main|del|back/.test(x)), got = []; for (const a of ids) for (const b of [null, ...ids]) for (const c of [null, ids[0]]) { let w = P.start(it); for (const x of [a, b, c]) if (x) w = P.tap(it, w, x); if (w.p !== null) got.push(+w.p); } if (ok(m, 'guess.numbers: from where to where')) same('guess.numbers', [n(m[1]), n(m[2])], [Math.min(...got), Math.max(...got)], 'the number that is typed'); }

console.log('compared: ' + Object.entries(checked).map(([k, x]) => k + ' ' + x).join(' · '));
end('rules');
