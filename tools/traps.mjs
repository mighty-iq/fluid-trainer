/* Which quick answer comes where: for every type and level the share of puzzles (in per cent) whose trap belongs to one of the three questions. The composer and the lessons read it.
   node tools/traps.mjs            makes the rows again whose puzzle files have changed, and writes data/live.json "traps"
   node tools/traps.mjs --all      makes every row again
   node tools/traps.mjs --check    exits 1 when a row is older than its puzzle files or a type has no row (--check --all: makes every row again and compares) */
import fs from 'node:fs'; import path from 'node:path'; import { createHash } from 'node:crypto'; import { fileURLToPath } from 'node:url'; import { load, root } from '../tests/load.mjs'; import { dash } from './rows.mjs';
const file = path.join(root, 'data/live.json'), live = JSON.parse(fs.readFileSync(file, 'utf8')), check = process.argv.includes('--check'), all = process.argv.includes('--all'), SEEDS = 8, MOVES = ['fits', 'settle', 'else'];
const TR = load([]), types = TR.registry.filter(t => t.status === 'live' && !t.case), read = f => fs.existsSync(path.join(root, f)) ? fs.readFileSync(path.join(root, f), 'utf8') : '';
const bare = s => s.replace(/^\s*\/\*[\s\S]*?\*\/\n/gm, '');      // a comment on lines of its own makes no puzzles
const shared = ['js/core/base.js', 'js/core/place.js', ...JSON.parse(read('tools/manifest.json')).engine.filter(f => f.startsWith('js/worlds/')).sort()].map(read).map(bare).join('\n');      // a world that is still being built changes nothing here
/** Changes when a file changes that makes the puzzles of this type. */
export const mark = t => createHash('sha256').update(shared + read(`js/places/${dash(t.place)}.js`) + read(`js/cases/${t.place}.js`) + read(`data/ideas/${dash(t.place)}.js`)).digest('hex').slice(0, 10);
/** One row: { move: [twelve shares] }, trained ideas that carry no law, each idea weighing the same. */
export function row(TR, t, seeds = SEEDS) {
  const out = {}, ideas = TR.places[t.place].ideas.filter(i => !i.held && !(i.law && !i.law.open));
  for (let lv = 1; lv <= 12; lv++) {
    let here = []; for (let d = 0; d < 12 && !here.length; d++) for (const at of [lv - d, lv + d]) if (!here.length) here = ideas.filter(i => at >= i.lv[0] && at <= i.lv[1]).map(i => ({ i, at }));      // a level without such an idea: the nearest one that has some, as the composer does
    const sum = {}; let n = 0;
    for (const { i, at } of here) { let k = 0; const c = {}; for (let s = 0; s < seeds; s++) { const it = TR.make(t.id, i.id, at, TR.hash('trap' + i.id + at + ':' + s)); if (!it) continue; k++; if (it.trap && MOVES.includes(it.trap.move)) c[it.trap.move] = (c[it.trap.move] || 0) + 1; } if (!k) continue; n++; for (const m in c) sum[m] = (sum[m] || 0) + c[m] / k; }
    for (const m in sum) (out[m] = out[m] || Array(12).fill(0))[lv - 1] = Math.round(100 * sum[m] / n);
  }
  return Object.fromEntries(MOVES.filter(m => out[m]).map(m => [m, out[m]]));
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const old = live.traps || {}, marks = live._traps || {}, stale = types.filter(t => !old[t.id] || marks[t.id] !== mark(t)), gone = Object.keys(old).filter(id => !types.some(t => t.id === id));
  if (check && !all) { for (const t of stale) console.log('out of date: ' + t.id); for (const id of gone) console.log('not open any more: ' + id); console.log(stale.length + gone.length ? 'run node tools/traps.mjs' : `traps: ${types.length} rows, up to date`); process.exit(stale.length + gone.length ? 1 : 0); }
  const rows = {}, hashes = {}; let bad = 0;
  for (const t of types) { const make = all || stale.includes(t); rows[t.id] = make ? row(TR, t) : old[t.id]; hashes[t.id] = mark(t); if (check && JSON.stringify(rows[t.id]) !== JSON.stringify(old[t.id])) { bad++; console.log('differs: ' + t.id + '\n  now  ' + JSON.stringify(rows[t.id]) + '\n  file ' + JSON.stringify(old[t.id])); } }
  if (check) { console.log(bad || gone.length ? 'run node tools/traps.mjs --all' : `traps: ${types.length} rows made again, all the same`); process.exit(bad || gone.length ? 1 : 0); }
  const keep = Object.fromEntries(Object.entries(live).filter(([k]) => k !== 'traps' && k !== '_traps' && k !== '_trapsAbout')), body = JSON.stringify(keep, null, 1).replace(/\n\}$/, ''), lines = o => '{\n' + Object.entries(o).map(([k, v]) => `  ${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(',\n') + '\n }';
  fs.writeFileSync(file, `${body},\n "traps": ${lines(rows)},\n "_traps": ${lines(hashes)},\n "_trapsAbout": "Written by tools/traps.mjs: per type and question the share of puzzles, level 1 to 12, whose quick answer belongs to it. _traps: a mark of the files behind each row."\n}\n`);
  console.log(`traps: ${types.length} rows, ${all ? types.length : stale.length} made again`);
}
