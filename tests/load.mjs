/* Loads the engine files (no DOM) into Node, in the order of the manifest. Files that are not there yet are skipped. */
import fs from 'node:fs'; import path from 'node:path'; import vm from 'node:vm'; import { fileURLToPath } from 'node:url';
export const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
/** load(['next']) also loads the places of the next build (run node tools/build.mjs once before). */
export function load(extra = []) {
  const man = JSON.parse(fs.readFileSync(path.join(root, 'tools/manifest.json'), 'utf8'));
  const next = extra.includes('next') ? ['dist/next.js', ...man.next.engine] : [];
  for (const f of [...man.engine, ...next, ...extra.filter(x => x !== 'next')]) { const p = path.join(root, f); if (fs.existsSync(p)) vm.runInThisContext(fs.readFileSync(p, 'utf8'), { filename: f }); }
  return globalThis.TR;
}
let bad = 0, good = 0;
export const ok = (cond, what) => { if (cond) good++; else { bad++; console.log('  FAIL ' + what); } return !!cond; };
export const end = name => { console.log(`${name}: ${good} ok, ${bad} failed`); process.exit(bad ? 1 : 0); };
