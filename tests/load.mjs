/* Loads the engine files (no DOM) into Node, in the order of the manifest. Files that are not there yet are skipped. */
import fs from 'node:fs'; import path from 'node:path'; import vm from 'node:vm'; import { fileURLToPath } from 'node:url';
export const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
/** load(['who']) also loads this place of the next build with the new worlds, and nothing of the other builders; load(['next']) loads all of them (run node tools/build.mjs once before). */
export function load(extra = []) {
  const man = JSON.parse(fs.readFileSync(path.join(root, 'tools/manifest.json'), 'utf8')), all = extra.includes('next'), own = extra.filter(x => man.next.engine.includes(`js/places/${x}.js`));
  const next = all || own.length ? ['dist/next.js', ...man.next.engine.filter(f => all || f.startsWith('js/worlds/') || own.includes(path.basename(f, '.js')))] : [];
  for (const f of [...man.engine, ...next, ...extra.filter(x => x !== 'next' && !own.includes(x))]) { const p = path.join(root, f); if (fs.existsSync(p)) vm.runInThisContext(fs.readFileSync(p, 'utf8'), { filename: f }); }
  return globalThis.TR;
}
let bad = 0, good = 0;
export const ok = (cond, what) => { if (cond) good++; else { bad++; console.log('  FAIL ' + what); } return !!cond; };
export const end = name => { console.log(`${name}: ${good} ok, ${bad} failed`); process.exit(bad ? 1 : 0); };
