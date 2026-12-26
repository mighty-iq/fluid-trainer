/* Texts for outside: the link stands in the first line of the README, the announcement is short enough, and every number in them is the app's. */
import fs from 'node:fs'; import { load } from './load.mjs';
const TR = load(), read = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8'); let ok = 0, bad = 0;
const is = (x, what) => { if (x) ok++; else { bad++; console.log('  FAIL ' + what); } };
const kinds = TR.registry.filter(t => !t.case).length, cases = TR.registry.filter(t => t.case).reduce((s, t) => s + TR.trained(t.place).length, 0) /* the stories that are kept back for measuring aren't named anywhere */, R = read('README.md'), A = read('docs/release/announcement.md');
is(R.split('\n')[0].includes(TR.brand.chimera), 'the first line of the README has no link to Chimera'); is(A.includes(TR.brand.chimera), 'the announcement has no link to Chimera');
is([...A].length <= 1900, `the announcement has ${[...A].length} characters, 1,900 are allowed`);
for (const [n, t] of [['README', R], ['announcement', A]]) for (const m of t.matchAll(/(\d+) kinds/g)) is(+m[1] === kinds, `${n}: ${m[1]} kinds, the app has ${kinds}`);
for (const m of R.matchAll(/(\d+) small stories/g)) is(+m[1] === cases, `README: ${m[1]} stories, the app has ${cases}`);
for (const [n, t] of [['README', R], ['announcement', A]]) is(!/\bIQ\b|intelligen|smarter|proven|guarantee/i.test(t), `${n}: a word that promises too much`);
console.log(`words: ${ok} ok, ${bad} failed`); process.exit(bad ? 1 : 0);
