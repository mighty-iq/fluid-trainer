/* Saves, codes and hints without a browser: a healthy save comes out of the repair as it went in, a damaged one can be played, a code only builds what the app itself could deal. The windows, the disk and the pages: tests/e2e/windows_test.py */
import fs from 'node:fs'; import path from 'node:path'; import { load, ok, end, root } from './load.mjs'; import { season } from './kept_player.mjs';
const TR = load(), M = TR.store.migrate, C = TR.composer, copy = TR.clone, same = TR.same;

/* ---------- healthy saves ---------- */
const players = [[1, 1], [2, 3], [3, 9], [4, 30], [5, 140], [6, 260]].map(([seed, rounds]) => { const S = season(TR, { seed, week: 24, rounds, ability: seed % 2 ? 0.4 : 1.6, helps: 0.05, skips: 0.05 }).S; S.seen.welcome = 1; S.settings.playtest = false; return S; });
for (const S of players) { ok(same(M(copy(S)), copy(S)), `a healthy save of ${S.rounds} rounds stays as it is`); const b = TR.store.readBackup(JSON.stringify({ format: 'tr-backup', v: S.v, core: S, rows: [], events: [] })); ok(b.ok && same(b.core, copy(S)), 'and in a backup'); }
{ const S = TR.store.fresh(); ok(same(M(copy(S)), copy(S)), 'a new player’s, too'); }

/* ---------- damaged ones ---------- */
const S = copy(players[3]), DAY = 20100, put = (p, v) => { const c = copy(S); let x = c; for (const k of p.slice(0, -1)) x = x[k]; x[p[p.length - 1]] = v; return c; }, paths = (x, p = []) => typeof x === 'number' ? [p] : Array.isArray(x) ? x.slice(0, 1).flatMap((v, i) => paths(v, p.concat(i))) : x && typeof x === 'object' ? Object.keys(x).flatMap(k => paths(x[k], p.concat(k))) : [];
const cases = Object.keys(S).flatMap(k => [null, 7, 'x', [], {}].filter(v => !same(v, S[k])).map(v => [[k], v])).concat(Object.keys(S).filter(k => S[k] && typeof S[k] === 'object' && !Array.isArray(S[k])).flatMap(k => Object.keys(S[k]).filter(n => S[k][n] !== null).map(n => [[k, n], null])), paths(S).filter(p => p.length > 2).map(p => [p, null])); let n = 0;
for (const [p, v] of cases) {
  if (p[0] === 'v' && v === 7) continue; const name = p.join('.') + ' = ' + JSON.stringify(v); n++;
  try {
    const c = M(put(p, v)); if (!ok(c && !c.newer && (p[0] === 'rounds' || c.rounds === S.rounds) && (p[0] === 'player' || c.player === S.player), name + ': the player and the rounds stay')) continue;
    let k = 0; if (!c.plan) C.start(c, DAY); if (!c.plan.step && c.plan.i < c.plan.slots.length) C.fill(c, DAY);
    while (c.plan.step && k++ < 12) { const s = c.plan.step, it = s.recipe && TR.remake(s.recipe), r = { solved: true, first: k % 3 > 0, tries: 1, ms: 30000, help: 0 }; if (s.what === 'line') TR.lines.name(c, s.law, 'x', c.round, DAY); else if (s.what === 'lesson') TR.moves.taught(c, s.move, DAY); if (it && s.role === 'practice') r.count = TR.record.first(c, s, it, r.first, DAY); if (it) TR.record.left(c, s, it, r, DAY); C.left(c, s, it || null, it ? r : null, DAY); if (c.plan.i < c.plan.slots.length) C.fill(c, DAY); else c.plan.step = null; }
    C.finish(c, DAY); C.start(c, DAY); ok(Number.isFinite(c.level.G) && Object.values(c.places).every(q => Number.isFinite(q.gauge) && Number.isFinite(q.n)), `${name}: a round later the numbers are numbers (${c.level.G})`);
  } catch (e) { ok(false, `${name}: ${e.message} ${(e.stack || '').split('\n')[1]}`); }
}
console.log('  ' + n + ' damages'); for (const x of [null, undefined, 7, 'x', [], {}, { stamp: 1, rev: 9 }]) ok(M(copy(x)) === null, 'no save at all: ' + JSON.stringify(x)); ok(M({ v: 3, player: 'x' }).newer === true, 'a newer version’s');
ok(M(put(['sealed'], null)).sealed.on === false, 'whether somebody was in the draw is lost: then they are not'); ok(!TR.store.readBackup(JSON.stringify({ format: 'tr-backup', v: 2, core: [1] })).ok, 'a damaged backup is refused');

/* ---------- codes ---------- */
const RX = /[a-z.]{1,40}~\d+~[A-Za-z0-9_.-]+~\d+~[0-9a-z]+/g; let own = 0; const lost = [];
for (const f of ['climb', 'daily', 'sealed']) for (const r of new Set(fs.readFileSync(path.join(root, 'data', f + '.js'), 'utf8').match(RX))) { own++; if (!TR.remake(r)) lost.push(r); }
for (const t of TR.registry) { const p = TR.places[t.place]; if (!p) continue; for (const k of Object.keys(p.script).concat(p.controls ? 'controls' : [])) { const it = TR.scripted(t.id, k); own++; if (it && !TR.remake(it.recipe)) lost.push(it.recipe); } for (const i of p.ideas) for (const lv of new Set(i.lv)) { const it = TR.make(t.id, i.id, lv, 77); own++; if (it && !TR.remake(it.recipe)) lost.push(it.recipe); } }
ok(own > 3000 && !lost.length, `all ${own} puzzles of the app still build ${lost.slice(0, 3)}`);
let tried = 0; const t0 = Date.now(); for (const t of TR.registry) { const p = TR.places[t.place]; if (!p) continue; for (const i of p.ideas) for (const lv of [0, i.lv[0] - 1, i.lv[1] + 1, 13, 99, 999]) if (lv >= 0 && (lv < i.lv[0] || lv > i.lv[1])) { tried++; const q = Date.now(), it = tried < 40 || /^(sort|carry)\.strings$/.test(t.id) || t.id === 'mix' || t.id === 'constraint' ? TR.remake([t.id, p.version, i.id, lv, '1'].join('~')) : null; if (it || Date.now() - q > 500) { ok(false, `${t.id} ${i.id} at ${lv} is built or takes long`); if (Date.now() - t0 > 60000) { end('saves'); } } } }
ok(tried > 2000, tried + ' heights an idea is not made for'); for (const k of ['constructor', 'toString', '__proto__', 'hasOwnProperty', 'valueOf']) ok(TR.scripted('teach.figures', k) === null && TR.remake(`teach.figures~1~_${k}~1~0`) === null, k + ' is no puzzle');

/* ---------- hints on the fixed puzzles ---------- */
let looked = 0; for (const [id, p] of Object.entries(TR.places)) { const h = TR.helps[id], t = TR.registry.find(x => x.place === id); if (!h || !t) continue; for (const k of Object.keys(p.script).concat(p.controls ? 'controls' : [])) { const it = TR.scripted(t.id, k); if (!it) continue; looked++; for (const w of [p.start(it), p.fill(it, it.answer)]) for (const f of ['where', 'decided']) if (h[f]) try { const x = h[f](it, w); ok(!x || typeof x.say === 'string', `${id} ${k}: ${f}`); } catch (e) { ok(false, `${id} ${k}: ${f} throws ${e.message.slice(0, 60)}`); } } }
ok(looked > 300, looked + ' fixed puzzles'); end('saves');
