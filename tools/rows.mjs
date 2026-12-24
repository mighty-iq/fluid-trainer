/* The rows of the registry, one per puzzle type, made from docs/dev/catalogue.json: for the build (data/registry.js, dist/next.js) and for the tests.
   hill: where the type stands on the map. place: the file that makes its puzzles, and its record in the save. A world with a file of its own (js/places/sequence-strings.js, named in tools/manifest.json) is a place of its own on the hill it shares. */
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), json = f => JSON.parse(fs.readFileSync(path.join(root, f), 'utf8'));
/** File names have a dash where the type has a dot. */
export const dash = id => id.replace('.', '-');
export function rows(ids) {
  const cat = json('docs/dev/catalogue.json'), man = json('tools/manifest.json'), files = [...man.engine, ...man.next.engine];
  return ids.map(id => {
    const t = cat.types.find(x => x.id === id); if (!t) throw new Error('not in the catalogue: ' + id);
    return { id, place: files.includes(`js/places/${dash(id)}.js`) ? id : t.place, hill: t.place, world: t.world.toLowerCase(), region: t.region, kind: t.kind, role: t.role, laws: t.laws, secs: t.secs, status: 'live' };
  });
}
/** The types that are being built. */
export const waiting = () => rows(json('tools/manifest.json').next.types);
