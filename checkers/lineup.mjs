/* Second check of The queue (lineup). Shares no code with the app: it reads the page as a player sees it (question, board, speech bubbles, photos, heads, hats, tiles, the lamp), gives every English sentence a meaning of its own and tries every order.

   THE WORDS. "Right before", "right behind": neighbours. "Somewhere": any distance. "Next to": either side. "As far from A as from B": the same number of places. "As many people stand before me as behind Bo": counted, however many there are. The front is on the left; on a staircase the lower steps are the front, and everybody sees all who stand lower.
   On a bench they look at us, so their left hand points to our right. Tall ones hide smaller ones. A photo shows neighbours; under a thumb stands somebody. First come, first served: who is still there are the last ones that came. Everybody tells the truth, unless the question says how many sentences are wrong.
   Right is the one order that fits everything.

   node checkers/lineup.mjs [--n 60] [--ideas a,b] [--sealed] [--spoil]     --spoil exchanges the names of two people behind the place's back */
import { run, started } from './cli.mjs';
const NUM = { no: 0, nobody: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6 }, HAT = 'M20 19c0-12 4-16 12-16s12 4 12 16Z';      // the crown of a drawn hat
const strip = h => h.replace(/<svg.*?<\/svg>/gs, '').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').replace(/ ([.,?!:])/g, '$1').trim();
const CHAT = /^(I can’t decide\.|I forgot my money\.|I love Sundays\.|Is it always this slow\?|Is that rain\?|It smells good here\.|I’m so hungry\.|My feet hurt\.|What a long day\.)$/;

/** Everything on the first screen of a puzzle. */
export function readPage(p, item) {
  const work = p.start(item), box = { w: 358, h: 420 }, plate = p.plate(item, work, box), tools = p.tools(item, work, box), head = '<span class="lineup-head"[^>]*>.*?<b>(.*?)<\\/b><\\/span>';
  const page = { ask: p.ask ? p.ask(item, work) : item.ask, people: [], hat: {}, says: [], before: null, queues: [], photos: [], heights: null, tiles: null, lamp: null, kind: (/lineup-box lineup-(\w+)/.exec(plate) || [])[1], n: [...plate.matchAll(/data-do="q(\d+)"/g)].length };
  for (const m of tools.matchAll(/<button[^>]*data-do="p(\d+)"[^>]*aria-label="([^"]*)"[^>]*>(.*?)<\/button>/gs)) { const name = strip(m[3]); page.people[+m[1]] = name; page.hat[name] = m[3].includes(HAT); }
  page.board = strip((/<div class="lineup-sign[^"]*">(.*?)<\/div>/s.exec(plate) || ['', ''])[1]);
  for (const m of plate.matchAll(/<div class="lineup-was">(.*?)<\/div>/gs)) { const heads = [...m[1].matchAll(new RegExp(head, 'gs'))].map(x => x[1]), label = (/<em>(.*?)<\/em>/.exec(m[1]) || ['', ''])[1]; if (label === 'before' || label === 'earlier') page.before = heads; else if (label === 'small to tall') page.heights = heads; else page.queues.push(heads); }
  for (const m of plate.matchAll(/<div class="lineup-row"[^>]*>(.*?)<\/div>(?=<div class="lineup-row"|<\/div>)/gs)) { const who = (/class="lineup-who".*?<b>(.*?)<\/b>/s.exec(m[1]) || [])[1], say = (/<p class="lineup-say"[^>]*>(.*?)<\/p>/s.exec(m[1]) || [])[1]; if (say) page.says.push({ who, text: strip(say) }); }
  for (const m of plate.matchAll(/<div class="lineup-photo"[^>]*>(.*?)<\/div>/gs)) page.photos.push([...m[1].matchAll(new RegExp(head + '|<svg class="lineup-thumb', 'gs'))].map(x => x[1] || null));
  const cells = [...plate.matchAll(/<button class="lineup-place([^"]*)"/g)].map(m => m[1]); if (cells.some(c => /dark|light/.test(c))) page.tiles = cells.map(c => /dark/.test(c) ? 'dark' : 'light');
  if (page.kind === 'bench' && plate.includes('lineup-post')) page.lamp = plate.indexOf('lineup-post') < plate.indexOf('lineup-cells') ? 0 : page.n - 1;
  return page;
}

/** One sentence → a test on an order (order[i] = who stands on place i + 1, front or left first). null = small talk. */
export function readSentence(page, who, text) {
  const N = page.people.join('|'), at = (o, x) => o.indexOf(x), me = o => o.indexOf(who), n = page.n; let m, view = o => o;
  const only = re => (m = new RegExp('^' + re.replace(/@/g, '(' + N + ')') + '$').exec(text));
  // time words first: they say which order is meant
  if (/^Getting out, /.test(text)) { view = o => o.slice().reverse(); text = text.replace(/^Getting out, /, ''); } else if (/^Getting in, /.test(text)) text = text.replace(/^Getting in, /, '');
  else if (/^Before the swap, /.test(text)) { const [a, b] = page.swap; view = o => o.map(x => x === a ? b : x === b ? a : x); text = text.replace(/^Before the swap, /, ''); } else if (/^Now /.test(text)) text = text.replace(/^Now /, '');
  text = text.replace(/^exactly/, 'Exactly').replace(/^i(?=\b)/, 'I'); const T = f => o => f(view(o)), am = '(?:I’m|I am|I was|I)', is = '(?:is|was)', far = (o, x) => Math.abs(at(o, x) - me(o));
  let a, b, k;
  if (page.kind === 'bench') {
    if (only('@ sits next to me, on my left\\.')) return a = m[1], o => at(o, a) === me(o) + 1; if (only('@ sits next to me, on my right\\.')) return a = m[1], o => at(o, a) === me(o) - 1;
    if (only('@ sits somewhere on my left\\.')) return a = m[1], o => at(o, a) > me(o); if (only('@ sits somewhere on my right\\.')) return a = m[1], o => at(o, a) < me(o); if (text === 'I’m next to the lamp.') return o => me(o) === page.lamp;
  }
  if (only(`@ ${is} right before me\\.`)) return a = m[1], T(o => at(o, a) === me(o) - 1); if (only(`@ ${is} right behind me\\.`)) return a = m[1], T(o => at(o, a) === me(o) + 1);
  if (only(`@ ${is} somewhere before me\\.`)) return a = m[1], T(o => at(o, a) < me(o)); if (only(`@ ${is} somewhere behind me\\.`)) return a = m[1], T(o => at(o, a) > me(o));
  if (only(am + ' right before @\\.')) return a = m[1], T(o => at(o, a) === me(o) + 1); if (only(am + ' right behind @\\.')) return a = m[1], T(o => at(o, a) === me(o) - 1);
  if (only(am + ' somewhere before @\\.')) return a = m[1], T(o => me(o) < at(o, a)); if (only(am + ' somewhere behind @\\.')) return a = m[1], T(o => me(o) > at(o, a));
  if (only(am + ' next to @\\.')) return a = m[1], T(o => far(o, a) === 1); if (only(am + ' not next to @\\.')) return a = m[1], T(o => far(o, a) !== 1); if (only(am + ' next to @ and next to @\\.')) return [, a, b] = m, T(o => far(o, a) === 1 && far(o, b) === 1);
  if (only(am + ' somewhere between @ and @\\.')) return [, a, b] = m, T(o => (at(o, a) < me(o)) !== (at(o, b) < me(o)));
  if (only(am + ' first\\.')) return T(o => me(o) === 0); if (only(am + ' last\\.')) return T(o => me(o) === n - 1); if (only(am + ' not first\\.')) return T(o => me(o) !== 0); if (only(am + ' not last\\.')) return T(o => me(o) !== n - 1);
  if (only('Exactly (\\w+) (?:person|people) (?:stands?|stood|sits?|came) between me and @\\.')) return k = NUM[m[1]], a = m[2], T(o => far(o, a) === k + 1);
  if (only('Exactly (\\w+) (?:person|people) stands? before me\\.')) return k = NUM[m[1]], o => me(o) === k; if (only('Exactly (\\w+) (?:person|people) stands? behind me\\.')) return k = NUM[m[1]], o => n - 1 - me(o) === k;
  if (only('I moved (\\w+) places?\\.')) return k = NUM[m[1]], o => Math.abs(me(o) - page.before.indexOf(who)) === k; if (text === 'I didn’t move.') return o => me(o) === page.before.indexOf(who);
  if (only('@ and I stand on the same colour\\.')) return a = m[1], o => page.tiles[at(o, a)] === page.tiles[me(o)]; if (only('@ and I stand on different colours\\.')) return a = m[1], o => page.tiles[at(o, a)] !== page.tiles[me(o)]; if (only('I stand on a (dark|light) tile\\.')) return a = m[1], o => page.tiles[me(o)] === a;
  if (only('I’m as far from @ as from @\\.')) return [, a, b] = m, o => far(o, a) === far(o, b); if (only('I’m closer to @ than to @\\.')) return [, a, b] = m, o => far(o, a) < far(o, b);
  if ((m = /^As many people stand before (.+) as behind (.+)\.$/.exec(text)) || (m = /^More people stand before (.+) than behind (.+)\.$/.exec(text)) || (m = /^More people stand behind (.+) than before (.+)\.$/.exec(text))) {      // two heaps of people, one before somebody, one behind somebody
    const more = /^More/.test(text), turn = /stand behind/.test(text), one = w => { const x = w === 'me' ? who : w; if (!page.people.includes(x)) throw new Error('who is ' + w); return x; }, f = one(turn ? m[2] : m[1]), g = one(turn ? m[1] : m[2]); return o => { const before = o.slice(0, at(o, f)).length, behind = o.slice(at(o, g) + 1).length; return !more ? before === behind : turn ? behind > before : before > behind; };
  }
  const people = '(nobody|one person|two people|three people|four people|five people)', count = () => NUM[m[1].split(' ')[0]];
  if (page.kind === 'stairs') { if (only('I see (no|one|two|three|four|five) hats?\\.')) return k = NUM[m[1]], o => o.slice(0, me(o)).filter(x => page.hat[x]).length === k; if (only(`I see ${people}\\.`)) return k = count(), o => me(o) === k; if (only('I see @\\.')) return a = m[1], o => at(o, a) < me(o); }
  if (page.heights) {
    const h = x => page.heights.indexOf(x), seen = o => { const l = []; let top = -1; for (let i = me(o) - 1; i >= 0; i--) if (h(o[i]) > top) { top = h(o[i]); l.push(o[i]); } return l; };
    if (only(`I see ${people}\\.`)) return k = count(), o => seen(o).length === k; if (only('I see @\\.')) return a = m[1], o => seen(o).includes(a);
  }
  const met = l => o => { const i = me(o), g = o.slice(i - l.length, i); return i >= l.length && l.every(x => g.includes(x)); };
  if (text === 'When I came, nobody was here.') return met([]); if (only('When I came, only @ was here\\.')) return met([m[1]]); if (only('When I came, only @ and @ were here\\.')) return met([m[1], m[2]]);
  if (CHAT.test(text)) return null; throw new Error('no such sentence: ' + text);
}
const orders = l => l.length < 2 ? [l] : l.flatMap((x, i) => orders([...l.slice(0, i), ...l.slice(i + 1)]).map(r => [x, ...r]));
/** All orders that fit the page. */
export function solve(page) {
  const sw = /^(\w+) and (\w+) have swapped places/.exec(page.ask), rules = []; if (sw) page.swap = [sw[1], sw[2]]; const tests = page.says.map(s => readSentence(page, s.who, s.text)).filter(Boolean);
  if (/^No two people with(out)? a hat stand next to each other\.$/.test(page.board)) { const bare = /without/.test(page.board); rules.push(o => o.every((x, i) => !i || page.hat[x] === bare || page.hat[o[i - 1]] === bare)); }
  if (page.queues.length) rules.push(o => page.queues.every(q => q.every((x, i) => !i || o.indexOf(q[i - 1]) < o.indexOf(x))));
  for (const ph of page.photos) rules.push(o => { const i0 = o.indexOf(ph.find(x => x)) - ph.findIndex(x => x); return i0 >= 0 && i0 + ph.length <= o.length && ph.every((x, i) => !x || o[i0 + i] === x); });
  const bad = /^Exactly (one|two) of these sentences (?:is|are) wrong/.exec(page.ask), k = bad ? NUM[bad[1]] : 0; return orders(page.people).filter(o => rules.every(f => f(o)) && tests.filter(f => !f(o)).length === k);
}
export function check(TR, it) {
  const P = TR.places.lineup, page = readPage(P, it), list = solve(page), key = new Set(list.map(o => o.join())), who = o => o.map(x => page.people.indexOf(x)), out = [];
  if (page.people.length !== page.n) out.push('people and places differ'); if (list.length !== 1) out.push(list.length + ' orders fit: ' + list.slice(0, 3).map(o => o.join(' ')).join(' | ')); if (list[0] && who(list[0]).join() !== it.answer.join()) out.push('its answer is another order');
  const wrong = orders(page.people).filter(o => P.judge(it, who(o)).right !== key.has(o.join())).length; if (wrong) out.push(`the judge says something else about ${wrong} orders`); if (it.trap && key.has(it.trap.answer.map(x => page.people[x]).join())) out.push('the quick answer is right'); return out;
}
if (started(import.meta.url)) run('lineup', 'lineup', check, { spoil: it => { const d = it.data.people, a = it.answer; [d[a[0]].name, d[a[1]].name] = [d[a[1]].name, d[a[0]].name]; const x = it.answer.slice(); [x[0], x[1]] = [x[1], x[0]]; it.answer = x; } });
