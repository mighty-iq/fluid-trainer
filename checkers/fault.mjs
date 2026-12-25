/* Second check of What broke? (fault). Shares no code with the app: it reads the question and the map as it is drawn (points, lines, what every window shows, the rows of tries, the phones), and has a network of its own. Answers go in by tapping.

   THE NETWORK. Light, water or news run along the lines from the source, never through a broken part. In a kitchen a part or a dish needs every line that comes down into it. In a street every line has a source and an end of its own, and a hole cuts all lines through that place. In a town the news walks one line a day.
   With one candle a single lit window gets no light. A switch that is off holds back what comes, and those that are looked for do the opposite of what they show.
   With the radio everybody hands on what they were told, and whoever mishears hands on the opposite of it: an even number of them on the way up to the radio, and it is sun again.
   With songs there is no source at all: windows that are still joined hear the same song, all others another one, and a broken part joins nobody. With cups every flower that is reached gets as much as the others, and what comes from the tank stands in the sentence below the map.
   In a row of tries new parts work, and of two that changed places each takes its fault along; every row starts from the first picture. A ringing phone means dark, a drawn curtain says nothing.
   Right is the smallest set of parts that explains everything shown (if several are as small, all of them are) · the one curtain behind which the two stories differ · the one person (or the two) from whom exactly those who know are near enough.

   node checkers/fault.mjs [--n 60] [--ideas a,b] [--sealed] [--spoil]     --spoil falsifies one window */
import { run, started } from './cli.mjs';
const flood = (edges, from, dead) => { const nb = new Map(), put = (a, b) => (nb.get(a) || nb.set(a, []).get(a)).push(b); for (const [a, b] of edges) { put(a, b); put(b, a); } const got = new Set(from.filter(x => !dead.has(x))), todo = [...got]; while (todo.length) for (const y of nb.get(todo.pop()) || []) if (!got.has(y) && !dead.has(y)) { got.add(y); todo.push(y); } return got; };
/** Which windows have light when these points are dead. */
function lights(w, dead) {
  const d = w.d; if (d.net === 'all') { const into = d.n.map(() => []), memo = new Map(); for (const [a, b] of d.e) into[b].push(a); const works = i => { if (!memo.has(i)) { memo.set(i, false); memo.set(i, !dead.has(i) && into[i].every(works)); } return memo.get(i); }; return w.wins.map(i => works(i) ? 1 : 0); }
  if (d.off) dead = new Set(w.parts.filter((x, i) => d.off.includes(i) !== dead.has(x)));      // a switch that is off holds everything back, one that does the opposite of what it shows is the other way round
  if (d.net === 'flip') { const told = i => { const e = d.e.filter(q => q[1] === i); if (!e.length) return true; if (e.length > 1) throw new Error('told by two'); return told(e[0][0]) !== dead.has(e[0][0]); }; return w.wins.map(i => told(i) ? 1 : 0); }      // what the one above hands on: what came there, or the opposite
  if (d.net === 'two') return w.wins.map(i => { const line = d.n[i][3]; return flood(d.e.filter(e => e[2] === line), w.src.filter(x => d.n[x][3] === line), dead).has(i) ? 1 : 0; });
  const got = flood(d.e, w.src, dead); return w.wins.map(i => got.has(i) ? 1 : 0);
}
const world = d => { const w = { d, parts: [], wins: [], src: [] }; d.n.forEach((n, i) => { const l = { p: w.parts, w: w.wins, s: w.src }[n[2]]; if (l) l.push(i); }); return w; };
/** Songs: from every window along the lines, never through a broken part; its group is named after the first window met. */
const groups = (w, dead) => w.wins.map(i => { const got = flood(w.d.e, [i], dead); return w.wins.findIndex(j => got.has(j)); });
const shows = d => d.phone ? d.phone.map(v => v === 2 ? 2 : 1 - v) : d.seen, agrees = (shown, now) => shown.every((v, i) => v === 2 || v === undefined || v === now[i]);
/** Does this set of broken parts explain the first picture and every row? */
function explains(w, set) {
  if (w.d.song) { const g = groups(w, new Set(set.map(p => w.parts[p]))); return w.d.song.every((x, i) => w.d.song.every((y, j) => (x === y) === (g[i] === g[j]))); }
  if (w.d.set === 'cups') { const now = lights(w, new Set(set.map(p => w.parts[p]))), all = +/The tank gives (\d+) cups/.exec(w.d.rule)[1]; if (!agrees(w.d.seen, now) || now.filter(v => v).length * w.d.get !== all) return false; }
  if (w.d.candle) { const now = lights(w, new Set(set.map(p => w.parts[p]))), odd = now.map((v, i) => v !== w.d.seen[i] ? i : -1).filter(i => i >= 0); return odd.length === 1 && !now[odd[0]]; }      // exactly one window shows light where none comes
  if (!agrees(shows(w.d), lights(w, new Set(set.map(p => w.parts[p]))))) return false;
  return (w.d.tries || []).every(t => { const at = w.parts.map((_, i) => i), bad = new Set(set); for (const p of t.f || []) bad.delete(p); if (t.x) { const [i, j] = t.x; [at[i], at[j]] = [at[j], at[i]]; } return agrees(t.seen, lights(w, new Set(at.map((part, place) => bad.has(part) ? w.parts[place] : -1)))); });
}
function* subsets(n, k, from = 0) { if (!k) { yield []; return; } for (let i = from; i <= n - k; i++) for (const r of subsets(n, k - 1, i + 1)) yield [i, ...r]; }
/** All right answers, as lists of things to tap, and all that can be tapped. */
export function solve(item) {
  const d = item.data, w = world(d), n = w.parts.length;
  if (d.ask === 'start') {
    const nb = d.n.map(() => []), days = { one: 1, two: 2, three: 3 }[(/\bAfter (\w+) days?\b/.exec(item.ask) || [])[1]], some = /^Two people had the news first/.test(item.ask) ? 2 : 1, right = []; if (!days) throw new Error('how many days? ' + item.ask); for (const [a, b] of d.e) { nb[a].push(b); nb[b].push(a); }
    for (const s of subsets(d.n.length, some)) { let know = new Set(s); for (let k = 0; k < days; k++) know = new Set([...know].flatMap(x => [x, ...nb[x]])); if (d.seen.every((v, i) => (v === 1) === know.has(i))) right.push(s.map(i => 'p' + i)); } return { right, all: [...subsets(d.n.length, some)].map(s => s.map(i => 'p' + i)) };
  }
  if (d.ask === 'look') {
    const k = /^Two/.test(item.ask) ? 2 : 1, st = [...subsets(n, k)].filter(s => explains(w, s)), hidden = w.wins.map((_, i) => i).filter(i => shows(d)[i] === 2), sees = st.map(s => lights(w, new Set(s.map(p => w.parts[p]))));
    return { right: hidden.filter(i => new Set(sees.map(l => l[i])).size === st.length).map(i => ['w' + i]), all: hidden.map(i => ['w' + i]), stories: st.length };
  }
  let right = []; for (let k = 1; k <= Math.min(5, n) && !right.length; k++) right = [...subsets(n, k)].filter(s => explains(w, s)); const size = right.length ? right[0].length : 0;
  return { right: right.map(s => s.map(p => 'p' + p)), all: [...new Set([1, size, Math.min(size + 1, 4)])].flatMap(k => [...subsets(n, k)].map(s => s.map(p => 'p' + p))) };
}
export function check(TR, it) {
  const P = TR.places.fault, s = solve(it), out = [], id = a => a.slice().sort().join(), good = new Set(s.right.map(id)), says = taps => { let k = P.start(it); for (const t of taps) k = P.tap(it, k, t); return P.main(it, k).ready ? P.judge(it, P.value(it, k)).right : false; };
  if (!s.right.length) out.push('nothing explains what is shown'); if (s.right.length > 1) out.push(s.right.length + ' answers: ' + s.right.map(r => r.join('+')).join(' ')); if (s.stories !== undefined && s.stories !== 2) out.push(s.stories + ' stories fit, the question says two'); if (it.idea[0] !== '_' && it.data.ask === 'look' && s.right.length === s.all.length) out.push('every curtain is right');
  if (says([])) out.push('no tap at all is right'); if (!good.has(id(it.answer))) out.push(`its answer is ${it.answer.join('+')}, I say ${s.right.map(r => r.join('+')).join(' ')}`); const wrong = s.all.filter(a => says(a) !== good.has(id(a))); if (wrong.length) out.push(`the judge says something else about ${wrong.length} answers, such as ${wrong[0].join('+')}`);
  if (it.trap && good.has(id(it.trap.answer))) out.push('the quick answer is right'); return out;
}
if (started(import.meta.url)) run('fault', 'fault', check, { spoil: it => { const d = it.data; if (d.song) { d.song[0] = d.song[0] === d.song[1] ? 6 : d.song[1]; return; } const l = d.phone || d.seen, k = l.findIndex(v => v !== 2); l[k] = 1 - l[k]; } });
