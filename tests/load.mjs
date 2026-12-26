/* Loads the engine files (no DOM) into Node, in the order of the manifest. Files that are not there yet are skipped. */
import fs from 'node:fs'; import path from 'node:path'; import vm from 'node:vm'; import { fileURLToPath } from 'node:url';
export const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
/** load(['sequence-strings']) (or 'sequence.strings', 'switch') also loads this type of the next build with the new worlds, and nothing of the other builders; load(['next']) loads all of them, as far as they load (run node tools/build.mjs once before).
    A file that is broken while somebody works on it stops only whoever needs it: its own type, and for a new world the types that are named after it. The others get a line about it. */
const WORLD = { strings: 'strings', networks: 'networks', machines: 'cards', drawing: 'cards' };
export { waiting } from '../tools/rows.mjs';
export function load(extra = []) {
  const man = JSON.parse(fs.readFileSync(path.join(root, 'tools/manifest.json'), 'utf8')), dash = x => x.replace('.', '-'), all = extra.includes('next'), mine = x => man.next.engine.includes(`js/places/${dash(x)}.js`), own = extra.filter(mine).map(dash);
  const next = all || own.length ? ['dist/next.js', ...man.next.engine.filter(f => all || f.startsWith('js/worlds/') || own.includes(path.basename(f, '.js')))] : [];
  const needs = f => man.engine.includes(f) || !man.next.engine.includes(f) || own.includes(path.basename(f, '.js')) || own.some(x => WORLD[x.split('-')[1]] === path.basename(f, '.js'));
  for (const f of [...man.engine, ...next, ...extra.filter(x => x !== 'next' && !mine(x))]) {
    const p = path.join(root, f); if (!fs.existsSync(p)) continue;
    try { vm.runInThisContext(fs.readFileSync(p, 'utf8'), { filename: f }); } catch (e) { if (needs(f)) throw e; console.log('  not loaded, somebody is working on it: ' + f + ' (' + e.message + ')'); }
  }
  return globalThis.TR;
}
/** A player whose start is over: the level is known and stands at G, the kinds and worlds beside it as they are. It works with whatever js/engine/level.js keeps, guesses and how unsure they are, or one number. */
export const stand = (S, G) => {
  const L = S.level, slips = globalThis.TR.params.level.slips; if (!L.guess) { L.tries = null; L.G = G; return S; }
  const all = slips.reduce((s, x) => s + x[0], 0); delete L.top; return Object.assign(S, { level: Object.assign(L, { G, v: 0.2, slip: +slips.reduce((s, x) => s + x[0] * x[1] / all, 0).toFixed(3), guess: slips.map(x => [x[0] / all, G, 0.2]), tries: 0, wait: 0, run: globalThis.TR.params.level.care_gone_after }) });
};
let bad = 0, good = 0;
export const ok = (cond, what) => { if (cond) good++; else { bad++; console.log('  FAIL ' + what); } return !!cond; };
export const end = name => { console.log(`${name}: ${good} ok, ${bad} failed`); process.exit(bad ? 1 : 0); };
