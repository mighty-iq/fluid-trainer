/* Second check of Who has what (who). Shares no code with the app: it reads the page as a player sees it (question, sentences, rules, the things with their words and prices, who likes what, who sits where), lists every table that fits,
   and works out which fields are the same in all of them. Where they differ, the answer is "can't be known".

   THE WORDS. Everybody has exactly one thing of each kind. "The one with the fish" is somebody else than a person named in the same sentence, if the sentence is about two people. At the table two rows of two or three face each other: of four the first sits opposite the third, the second opposite the fourth; of six the first opposite the fourth. "The tea is with the cake": one person has both. "The tea is opposite the cake": whoever has one sits opposite whoever has the other.
   "Ada got a present from whoever has Bo's": she has the one with the name of the person who has Bo's.
   "Every drink moved one place right": what stands with somebody NOW stood with their left neighbour AT FIRST, and with the last one if they are the first. The answer is the table of the beginning.
   "Paid 7": the drink and the thing to eat cost 7 together. "If A, B" says nothing when A isn't so. Right is that table and no other.

   node checkers/who.mjs [--n 60] [--ideas a,b] [--sealed] [--spoil]     --spoil exchanges two people behind the place's back */
import { run, started } from './cli.mjs';
const NUM = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, first: 1, second: 2, third: 3, fourth: 4, fifth: 5 };
const strip = h => h.replace(/<svg.*?<\/svg>/gs, '').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').replace(/ ([.,?!:’])/g, '$1').trim();
/** Everything on the first screen of a puzzle. */
export function readPage(p, item) {
  const work = p.start(item), box = { w: 358, h: 420 }, plate = p.plate(item, work, box), page = { ask: p.ask ? p.ask(item, work) : item.ask, clues: [], rules: [], things: [], prices: [], likes: {}, people: [], seats: /who-seats/.test(plate) };
  for (const m of plate.matchAll(/<p class="who-clue( who-rule)?">(.*?)<\/p>/gs)) (m[1] ? page.rules : page.clues).push(strip(m[2])); for (const m of plate.matchAll(/<span class="who-like" aria-label="(\w+) likes, best first: ([^"]*)"/g)) page.likes[m[1]] = m[2].split(', ');
  for (const m of plate.matchAll(/<span class="who-thing" data-k="t(\d+)\.(\d+)" role="img" aria-label="([^"]*)">(.*?)<\/span>/gs)) { (page.things[+m[1]] = page.things[+m[1]] || [])[+m[2]] = m[3]; const c = /who-price">(\d+)</.exec(m[4]); if (c) (page.prices[+m[1]] = page.prices[+m[1]] || [])[+m[2]] = +c[1]; }
  if (!page.things.length) for (const m of plate.matchAll(/data-do="t0\.(\d+)" aria-label="(kite \d)"/g)) (page.things[0] = page.things[0] || [])[+m[1]] = m[2];      // the kites in the sky
  page.people = [...plate.matchAll(/<div class="who-one"><span class="who-fig">.*?<\/span><b>(.*?)<\/b>/gs)].map(m => m[1]); return page;
}
/* What somebody did, and what must be on their thing. */
const DID = { 'drinks? tea': 'a tea bag', 'takes? sugar': 'a spoon', '(?:always )?uses? a straw': 'a straw', 'likes? lemon': 'a lemon slice', 'walked through mud': 'full of mud', '(?:has|have) big feet': 'big', 'ate cherries': 'cherry stones', 'ate bread': 'crumbs' };
const DIDNT = { 'doesn’t drink tea': 'a tea bag', 'takes no sugar': 'a spoon', 'never uses a straw': 'a straw', 'doesn’t like lemon': 'a lemon slice', 'came by bus': 'full of mud', 'has small feet': 'big', 'ate no cherries': 'cherry stones', 'ate no bread': 'crumbs' };
/** One sentence → a test on a table T, T[kind][person] = thing. */
export function readClue(page, text) {
  const P = page.people, who = x => P.indexOf(x), R = '(' + P.join('|') + ')', all = page.things.flatMap((l, k) => l.map((x, i) => [x, k, i])), th = name => { const l = all.filter(t => t[0] === name); if (l.length !== 1) throw new Error('not on the page once: ' + name); return l[0]; };
  let m, a, b, x, y, k; const only = re => (m = new RegExp('^' + re.replace(/@/g, R) + '$').exec(text)), has = (T, p, mark) => page.things[0][T[0][p]].replace(/^[a-z]+: /, '').split(', ').includes(mark), num = (T, i) => NUM[page.things[0][T[0][i]]];
  for (const s in DID) { if (only('@ ' + s + '\\.')) return a = who(m[1]), T => has(T, a, DID[s]); if (only('Only @ and @ ' + s + '\\.')) return a = [who(m[1]), who(m[2])], T => P.every((_, i) => has(T, i, DID[s]) === a.includes(i)); }
  for (const s in DIDNT) if (only('@ ' + s + '\\.')) return a = who(m[1]), T => !has(T, a, DIDNT[s]);
  const spot = (T, x) => T[x[1]].indexOf(x[2]), later = T => T.map((row, i) => row.map((_, q) => row[(q - page.go[i] + 2 * P.length) % P.length]));
  if (only('(At first|Now) (.+)\\.')) {
    const w = m[1] === 'Now' ? later : T => T, s = m[2]; if (m[1] === 'Now' && !page.go) throw new Error('nothing has moved');
    if ((m = new RegExp('^' + R + ' (had|has|didn’t have|doesn’t have) the (\\w+)$').exec(s))) { a = who(m[1]); y = /^ha/.test(m[2]); x = th(m[3]); return T => (w(T)[x[1]][a] === x[2]) === y; }
    if ((m = /^the (\w+) (?:is|was) with the (\w+)$/.exec(s))) { x = th(m[1]); y = th(m[2]); return T => spot(w(T), x) === spot(w(T), y); } throw new Error('no such sentence: ' + text);
  }
  if ((m = /^The ([\w ]+) (is|isn’t) with the ([\w ]+)\.$/.exec(text))) { x = th(m[1]); k = m[2] === 'is'; y = th(m[3]); return T => (spot(T, x) === spot(T, y)) === k; }
  if ((m = /^The (\w+) (?:is|are) opposite the (\w+)\.$/.exec(text))) { x = th(m[1]); y = th(m[2]); return T => Math.abs(spot(T, x) - spot(T, y)) === P.length / 2; }
  if (only('The (\\w+) (?:is|are) opposite @\\.')) { x = th(m[1]); a = who(m[2]); return T => Math.abs(spot(T, x) - a) === P.length / 2; }
  if (only('@ loves ([\\w, ]+)\\.')) return a = who(m[1]), x = m[2].split(/, | and /).map(th), T => x.every(q => T[q[1]][a] !== q[2]); if (only('@ and @ love (\\w+)\\.')) return a = [who(m[1]), who(m[2])], x = th(m[3]), T => a.every(i => T[x[1]][i] !== x[2]);
  if (/ present\.$|^\w+ got a present from whoever has \w+’s\.$/.test(text)) {      // everybody's present carries the name of whoever brought it
    const gift = n => { const i = page.things[0].indexOf(n + '’s present'); if (i < 0) throw new Error('no such present: ' + n); return i; };
    if (only('@ got a present from whoever has @’s\\.')) return a = who(m[1]), x = gift(m[2]), T => page.things[0][T[0][a]] === P[T[0].indexOf(x)] + '’s present';
    if (only('@ (has|doesn’t have) @’s present\\.')) return a = who(m[1]), y = m[2] === 'has', x = gift(m[3]), T => (T[0][a] === x) === y;
    if (only('@ has @’s present or @’s present\\.')) return a = who(m[1]), x = [gift(m[2]), gift(m[3])], T => x.includes(T[0][a]); if (only('@ has neither @’s present nor @’s present\\.')) return a = who(m[1]), x = [gift(m[2]), gift(m[3])], T => !x.includes(T[0][a]);
  }
  if (only('@ (has|doesn’t have) @’s umbrella\\.')) return a = who(m[1]), y = m[2] === 'has', x = page.things[0].indexOf(m[3] + '’s umbrella'), T => (T[0][a] === x) === y;
  if (only('@’s parcel (is|isn’t) at @’s\\.')) return a = who(m[1]), y = m[2] === 'is', x = who(m[3]), T => (T[0][a] === x) === y; if (only('Exactly (two|three) parcels are at @’s\\.')) return k = NUM[m[1]], x = who(m[2]), T => T[0].filter(q => q === x).length === k;
  if (only('@ (opens|doesn’t open) door (\\d)\\.')) return a = who(m[1]), y = m[2] === 'opens', x = +m[3] - 1, T => (T[0][a] === x) === y; if (only('@’s key fits at the (\\w+) try\\.')) return a = who(m[1]), k = NUM[m[2]], T => page.things[0].map((_, i) => i).filter(i => !T[0].slice(0, a).includes(i))[k - 1] === T[0][a];
  if (only('@’s string (crosses|doesn’t cross) @’s\\.')) return a = who(m[1]), y = m[2] === 'crosses', b = who(m[3]), T => ((a < b) !== (T[0][a] < T[0][b])) === y;
  if (only('@’s string crosses (no|exactly \\w+) others?\\.')) return a = who(m[1]), k = m[2] === 'no' ? 0 : NUM[m[2].slice(8)], T => P.filter((_, i) => i !== a && (a < i) !== (T[0][a] < T[0][i])).length === k; if (only('@ (holds|doesn’t hold) kite (\\d)\\.')) return a = who(m[1]), y = m[2] === 'holds', x = +m[3] - 1, T => (T[0][a] === x) === y;
  if (only('@ paid (\\d+)\\.')) return a = who(m[1]), k = +m[2], T => page.prices[0][T[0][a]] + page.prices[1][T[1][a]] === k;
  if (only('@ and @ have (\\w+) together\\.')) return a = who(m[1]), b = who(m[2]), k = m[3] === 'ten' ? 10 : NUM[m[3]], T => num(T, a) + num(T, b) === k; if (only('@ and @ together have as many as @ and @\\.')) return a = m.slice(1, 5).map(who), T => num(T, a[0]) + num(T, a[1]) === num(T, a[2]) + num(T, a[3]);
  if (only('@ has more than @\\.')) return a = who(m[1]), b = who(m[2]), T => num(T, a) > num(T, b); if (only('@ has twice as many as @\\.')) return a = who(m[1]), b = who(m[2]), T => num(T, a) === 2 * num(T, b);
  /** Somebody named, or whoever has something. */
  const one = s => { let q; if ((q = new RegExp('^' + R + '$').exec(s))) { const i = who(q[1]); return () => i; } if ((q = /^[Tt]he one (?:with the ([\w ]+)|who waits at (platform \d)|at (platform \d)|with (kite \d))$/.exec(s))) { const t = th(q[1] || q[2] || q[3] || q[4]); return T => T[t[1]].indexOf(t[2]); } throw new Error('who is that: ' + s); };
  if (only('(.+) (?:is talking to|is waiting for|is looking for|is older than|phones|waves at) (.+)\\.')) return a = one(m[1]), b = one(m[2]), T => a(T) !== b(T); if (only('(.+) is (not )?next to (.+)\\.')) return a = one(m[1]), y = !m[2], b = one(m[3]), T => { const d = Math.abs(a(T) - b(T)); return y ? d === 1 : d > 1; };
  if (only('Exactly (one|two) (?:person|people) stands? between (.+) and (.+)\\.')) return k = NUM[m[1]], a = one(m[2]), b = one(m[3]), T => Math.abs(a(T) - b(T)) === k + 1;
  if (only('If @ has the (.+), @ has the (.+)\\.')) return a = who(m[1]), x = th(m[2]), b = who(m[3]), y = th(m[4]), T => T[x[1]][a] !== x[2] || T[y[1]][b] === y[2]; if (only('@ has the (.+), @ the (.+)\\.')) return a = who(m[1]), x = th(m[2]), b = who(m[3]), y = th(m[4]), T => (T[x[1]][a] === x[2]) !== (T[y[1]][b] === y[2]);
  if (only('@ has the (.+) or the (.+)\\.')) return a = who(m[1]), x = th(m[2]), y = th(m[3]), T => T[x[1]][a] === x[2] || T[y[1]][a] === y[2]; if (only('@ has neither the (.+) nor the (.+)\\.')) return a = who(m[1]), x = th(m[2]), y = th(m[3]), T => T[x[1]][a] !== x[2] && T[y[1]][a] !== y[2];
  if (only('(.+) (has|doesn’t have) the (.+)\\.')) return a = one(m[1]), k = m[2] === 'has', x = th(m[3]), T => (T[x[1]][a(T)] === x[2]) === k; if (only('(.+) (waits|doesn’t wait) at (platform \\d)\\.')) return a = one(m[1]), k = m[2] === 'waits', x = th(m[3]), T => (T[x[1]][a(T)] === x[2]) === k;
  throw new Error('no such sentence: ' + text);
}
const pick = (n, k) => { const out = [], go = l => { if (l.length === k) return void out.push(l); for (let i = 0; i < n; i++) if (!l.includes(i)) go([...l, i]); }; go([]); return out; }, any = (n, k) => Array.from({ length: k }).reduce(l => l.flatMap(x => Array.from({ length: n }, (_, j) => [...x, j])), [[]]);
/** Every table that fits the page, and every table there is. */
export function solve(page) {
  const n = page.people.length, rules = [];
  for (const r of page.rules) { const m = /^Every (?:drink|fruit) moved one place right, (\w+)’s to (\w+)\.(?: The food (stayed|moved left, (\w+)’s to (\w+))\.)?$/.exec(r); if (m) { if (m[1] !== page.people[n - 1] || m[2] !== page.people[0]) throw new Error('from which end?'); if (m[4] && (m[4] !== page.people[0] || m[5] !== page.people[n - 1])) throw new Error('and the food, from which end?'); page.go = [1, m[4] ? -1 : 0]; if (!m[3] !== page.things.length < 2) throw new Error('and the food?'); } }
  for (const r of page.rules) {
    if (/^Every (drink|fruit) (has )?moved /.test(r) || /^(Everybody left the one thing they don’t like|Each sentence: one half is right, one half is wrong|They go one by one, from left to right\. Each tries the closed doors in order\. Open doors stay open)\.$/.test(r)) continue;      // used by the sentences
    if (r === 'Nobody has their own umbrella.') rules.push(T => T[0].every((x, i) => page.things[0][x] !== page.people[i] + '’s umbrella'));
    else if (r === 'Nobody has their own present.') rules.push(T => T[0].every((x, i) => page.things[0][x] !== page.people[i] + '’s present'));
    else if (r === 'Nobody has two things of the same colour.') { const c = (k, x) => page.things[k][x].split(' ')[0]; rules.push(T => T[0].every((x, i) => c(0, x) !== c(1, T[1][i]))); }
    else if (r === 'They come one after another, nobody saw in what order, and each takes the best that is left.') { const seq = pick(n, n); rules.push(T => seq.some(o => { const left = new Set(page.things[0]); return o.every(i => { const x = page.likes[page.people[i]].find(y => left.has(y)); left.delete(x); return page.things[0][T[0][i]] === x; }); })); }
    else if (r === 'Nobody home? Then one of the others who is home keeps the parcel.') rules.push(T => T[0].every(x => T[0][x] === x)); else throw new Error('no such rule: ' + r);
  }
  const tests = page.clues.map(t => readClue(page, t)), rows = page.things.map(l => /parcel/.test(page.ask) ? any(n, n) : pick(l.length, n)); let T = rows[0].map(r => [r]); if (rows[1]) T = T.flatMap(a => rows[1].map(b => [a[0], b]));
  return { all: T.filter(t => rules.every(f => f(t)) && tests.every(f => f(t))), space: T };
}
/** What can be said of every field: the thing, or "?" where two tables differ. */
export const certain = all => all[0].map((row, k) => row.map((x, i) => all.every(t => t[k][i] === x) ? x : '?'));
export function check(TR, it) {
  const P = TR.places.who, page = readPage(P, it), s = solve(page), out = [], r = TR.rng('second table ' + it.recipe); if (!s.all.length) return ['no table fits'];
  const c = certain(s.all), text = JSON.stringify(c); if (JSON.stringify(it.answer) !== text) out.push(`I find ${text}, its answer is ${JSON.stringify(it.answer)}`); if (!P.judge(it, c).right) out.push('my table is called wrong');
  let wrong = 0; const one = a => { if (P.judge(it, a).right !== (JSON.stringify(a) === text)) wrong++; }; for (const t of s.space.length > 2000 ? Array.from({ length: 1500 }, () => r.pick(s.space)) : s.space) one(t); if (page.things.length === 1 && (page.things[0].length + 1) ** page.people.length < 1e5) for (const t of any(page.things[0].length + 1, page.people.length)) one([t.map(x => x === page.things[0].length ? '?' : x)]); else for (let i = 0; i < 200; i++) one(r.pick(s.space).map(q => q.map(x => r.chance(0.3) ? '?' : x)));
  c.forEach((q, a) => q.forEach((_, i) => { for (const x of ['?', ...page.things[a].keys()]) if (x !== c[a][i]) one(c.map((z, d) => z.map((y, e) => d === a && e === i ? x : y))); })); if (wrong) out.push(`the judge says something else about ${wrong} tables`);      // the last ones: one field off
  if (it.trap && s.all.some(t => JSON.stringify(t) === JSON.stringify(it.trap.answer))) out.push('the quick answer fits everything'); return out;
}
if (started(import.meta.url)) run('who', 'who', check, { spoil: it => { const p = it.data.people; [p[0].name, p[1].name] = [p[1].name, p[0].name]; it.answer = it.answer.map(r => [r[1], r[0], ...r.slice(2)]); } });
