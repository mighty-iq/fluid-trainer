/* The puzzles that were already given out stay the same: node tests/digest.test.mjs [--write]. A recipe builds its puzzle again only while worlds, ideas and weights don't change.
   If a change is wanted, raise the version of the place or write the digests again and say so in DECISIONS. */
import fs from 'node:fs'; import path from 'node:path'; import { load, ok, end, root } from './load.mjs';
const T = load(), file = path.join(root, 'tests/digest.json'), now = {};
for (const t of T.registry) { let h = '', n = 0; for (const i of T.places[t.place].ideas) for (let l = i.lv[0]; l <= i.lv[1]; l++) for (const s of [11, 222, 3333]) { const it = T.make(t.id, i.id, l, s); h = String(T.hash(h + JSON.stringify(it))); n++; } now[t.id] = { version: T.places[t.place].version, n, h }; }
if (process.argv.includes('--write')) { fs.writeFileSync(file, JSON.stringify(now, null, 1) + '\n'); console.log('written'); }
const old = JSON.parse(fs.readFileSync(file, 'utf8')); for (const k in now) ok(old[k] && old[k].h === now[k].h, `${k}: the puzzles changed (${now[k].n} looked at)`); end('digest');
