/* The queue: node tests/lineup.test.mjs [seeds per idea and level, 40] [--table]. A second solver reads the English sentences on the board, shares nothing with the place and tries every order. */
import { load, ok, end } from './load.mjs';
const TR = load(['lineup']), P = TR.places.lineup, L = TR.lineup, SEEDS = +process.argv[2] || 40, table = process.argv.includes('--table'), NUM = { nobody: 0, no: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6 };

/* ---------- the second solver ---------- */
const orders = l => l.length < 2 ? [l] : l.flatMap((x, i) => orders(l.slice(0, i).concat(l.slice(i + 1))).map(o => [x, ...o])), memo = {}, all = names => (memo[names.join()] = memo[names.join()] || orders(names));
const N = '([A-Z][a-z]+)', re = s => new RegExp('^' + s.replace(/N/g, '([A-Z][a-z]+|me|I)') + '$');
/** The board as a player reads it: names, hats, heights, sentences in words. */
function read(it) {
  const d = it.data, names = d.people.map(p => p.name), note = d.note || '', sw = new RegExp(`^${N} and ${N} have swapped places\\.$`).exec(note), w = /^Exactly (one|two) sentences? (?:is|are) wrong\.$/.exec(note);
  return { names, hat: Object.fromEntries(d.people.map(p => [p.name, p.has.includes('hat')])), tall: Object.fromEntries(d.people.map(p => [p.name, p.tall || 0])), says: d.says.filter(s => s.t).map(s => [s.by === null ? null : names[s.by], L.plain(d, s)]), sign: d.sign ? L.plain(d, d.sign) : null, old: d.old ? d.old.map(q => q.map(p => names[p])) : null, swap: sw && sw.slice(1), wrong: w ? NUM[w[1]] : 0, lift: /^The last one in/.test(note), served: /^First come/.test(note), lamp: d.set === 'bench' ? d.lamp : null, stairs: d.set === 'stairs' };
}
/** The same board from what a screen reader says, and from nothing else: the words and the question. */
export function readWords(text, ask) {
  const take = re => { const m = re.exec(text); if (m) text = text.replace(m[0], ' '); return m; }, list = s => s.split(', ');
  const folk = take(/^People: ([^.]*)\. /)[1].split('; ').map(x => x.split(', ')), names = folk.map(x => x[0]), sign = take(/A sign: (.*?\.(?: Then they go home\.)?) /), old = []; let m; while ((m = take(/(?:Earlier|Old queue \d), front first: ([^.]*)\. /))) old.push(list(m[1]));
  const small = take(/From small to tall: ([^.]*)\. /), places = take(/ Places: (.*)\.$/)[1].split(', '), lamp = take(/The lamp stands next to place (\d)\./), note = sign ? sign[1] : '', sw = new RegExp(`^${N} and ${N} have swapped places\\.$`).exec(note), w = /^Exactly (one|two) sentences? (?:is|are) wrong\.$/.exec(note);
  const front = take(/Place 1 is at the front, next to the kiosk\./) || take(/Place 1 got in first\./) || take(/Place 1 is the lowest step, place \d the highest\./) || take(/Place 1 is on your left\./); if (!front) throw new Error('which end is the front? ' + text); take(/They look at you\./);
  const says = []; for (const x of text.trim().split(/(?=(?:\b[A-Z][a-z]+ says: )|A photo shows)/)) { if ((m = /^([A-Z][a-z]+) says: (.*?)\s*$/.exec(x))) says.push([m[1], m[2]]); else if (/^A photo/.test(x)) says.push([null, x.trim()]); else if (x.trim()) throw new Error('what is this? ' + x); }
  if (!/Who (stands|sits|is) where|In which order/.test(ask)) throw new Error('what is asked? ' + ask);
  return { names, hat: Object.fromEntries(folk.map(x => [x[0], x[1] === 'with a hat'])), tall: Object.fromEntries(names.map(x => [x, small ? list(small[1]).indexOf(x) + 1 : 0])), says: says.filter(s => /\bI\b|\bme\b|\bmy\b|^A photo/.test(s[1]) && !CHAT.includes(s[1])), sign: note && !sw && !w && /^No two/.test(note) ? note : null, old: old.length ? old : null, swap: sw && sw.slice(1), wrong: w ? NUM[w[1]] : 0, lift: /^The last one in/.test(note), served: /^First come/.test(note), lamp: lamp ? lamp[1] - 1 : null, tiles: / (dark|light) /.test(places[0]) ? places.map(x => x.split(' ')[1]) : null };
}
const CHAT = [...new Set(P.ideas.flatMap(i => [1, 2, 3, 4, 5, 6].flatMap(l => l < i.lv[0] || l > i.lv[1] ? [] : Array.from({ length: 30 }, (_, s) => TR.make('lineup', i.id, l, s)).flatMap(it => it.data.says.filter(s => s.chat).map(s => s.chat)))))];
/** Is this sentence true in this order? q: the order, front first; me: who says it; alt: another way to read it. */
export function holds(b, text, q, me, alt = {}) {
  let t = text.replace(/\.$/, ''), m; const n = q.length;
  if ((m = /^Getting (in|out), (.*)$/.exec(t))) { if (m[1] === 'out' && !alt.sameWay) q = q.slice().reverse(); t = m[2][0].toUpperCase() + m[2].slice(1); }
  if ((m = /^Before the swap, (.*)$/.exec(t))) { if (!alt.noSwap) q = q.map(x => x === b.swap[0] ? b.swap[1] : x === b.swap[1] ? b.swap[0] : x); t = m[1][0].toUpperCase() + m[1].slice(1); }
  if ((m = /^Now (.*)$/.exec(t))) t = m[1][0].toUpperCase() + m[1].slice(1);
  const who = x => x === 'me' || x === 'I' ? me : x, at = x => { const i = q.indexOf(who(x)); if (i < 0) throw new Error('nobody called ' + x); return i; }, seen = x => q.slice(0, at(x)).filter((y, i, l) => alt.noHiding || !l.slice(i + 1).some(z => b.tall[z] > b.tall[y] && !(alt.over && b.tall[z] < b.tall[who(x)])));
  if ((m = re('(?:I’m|I was|N (?:is|was)) (.*)').exec(t))) {
    const s = m[1] || me, p = m[2]; let k;
    if ((k = re('right behind N').exec(p))) return alt.loose ? at(s) > at(k[1]) : at(s) === at(k[1]) + 1;
    if ((k = re('right before N').exec(p))) return alt.loose ? at(s) < at(k[1]) : at(s) === at(k[1]) - 1;
    if ((k = re('somewhere behind N').exec(p))) return alt.tight ? at(s) === at(k[1]) + 1 : at(s) > at(k[1]);
    if ((k = re('somewhere before N').exec(p))) return alt.tight ? at(s) === at(k[1]) - 1 : at(s) < at(k[1]);
    if (p === 'next to the lamp') return at(s) === b.lamp;
    if ((k = re('next to N and next to N').exec(p))) return Math.abs(at(s) - at(k[1])) === 1 && Math.abs(at(s) - at(k[2])) === 1;
    if ((k = re('next to N').exec(p))) return Math.abs(at(s) - at(k[1])) === 1;
    if ((k = re('not next to N').exec(p))) return Math.abs(at(s) - at(k[1])) !== 1;
    if ((k = re('somewhere between N and N').exec(p))) return alt.betweenTight ? Math.abs(at(s) - at(k[1])) === 1 && Math.abs(at(s) - at(k[2])) === 1 : (at(s) - at(k[1])) * (at(s) - at(k[2])) < 0;
    if (p === 'first') return at(s) === 0; if (p === 'last') return at(s) === n - 1; if (p === 'not first') return at(s) !== 0; if (p === 'not last') return at(s) !== n - 1;
    if ((k = re('closer to N than to N').exec(p))) return Math.abs(at(s) - at(k[1])) < Math.abs(at(s) - at(k[2]));
    if ((k = re('as far from N as from N').exec(p))) return Math.abs(at(s) - at(k[1])) === Math.abs(at(s) - at(k[2]));
  }
  if ((m = re('Exactly (one|two|three|four) (?:person|people) (?:stands?|stood|sits?|sat|came) between N and N').exec(t))) { const g = Math.abs(at(m[2]) - at(m[3])) - 1; return alt.atLeast ? g >= NUM[m[1]] : g === NUM[m[1]]; }
  if ((m = re('Exactly (one|two|three|four) (?:person|people) (?:stands?|stood) (before|behind) N').exec(t))) return (m[2] === 'before' ? at(m[3]) : n - 1 - at(m[3])) === NUM[m[1]] - (alt.withMe ? 1 : 0);
  if ((m = /^I see (no|one|two|three) hats?$/.exec(t))) return q.slice(0, at(me) + (alt.ownHat ? 1 : 0)).filter(x => b.hat[x]).length === NUM[m[1]];
  if ((m = /^I see (nobody|one person|(?:two|three|four|five) people)$/.exec(t))) return seen(me).length === NUM[m[1].split(' ')[0]];
  if ((m = re('I see N').exec(t))) return seen(me).includes(m[1]);
  if ((m = /^I (didn’t move|moved (one|two|three|four|five) places?)$/.exec(t))) { const g = b.old[0].indexOf(me) - at(me), k = m[2] ? NUM[m[2]] : 0; return alt.forward ? g === k : Math.abs(g) === k; }
  if ((m = re('N sits (next to me, on|somewhere on) my (left|right)').exec(t))) { let g = at(m[1]) - at(me); if (m[3] === 'right') g = -g; if (alt.ourSide) g = -g; return m[2][0] === 'n' || alt.tight ? g === 1 : g > 0; }
  if ((m = /^When I came, (?:nobody was|only (.*) (?:was|were)) here$/.exec(t))) { const l = m[1] ? m[1].split(/, | and /) : [], i = at(me); if (alt.anywhere) return l.every(x => at(x) < i) && (l.length > 0 || i === 0); if (alt.nobodyFirst && !l.length) return i === 0; return i >= l.length && l.every(x => at(x) < i && at(x) >= i - l.length); }
  if ((m = /^I stand on a (dark|light) tile$/.exec(t))) return b.tiles ? b.tiles[at(me)] === m[1] : at(me) % 2 === (m[1] === 'dark' ? 0 : 1);
  if ((m = re('N and I stand on (the same colour|different colours)').exec(t))) return ((at(m[1]) - at(me)) % 2 === 0) === (m[2] === 'the same colour');
  if ((m = re('As many people (?:stand|sit) before N as behind N').exec(t))) return at(m[1]) === n - 1 - at(m[2]);
  if ((m = re('More people (?:stand|sit) (before|behind) N than (before|behind) N').exec(t))) { const k = (w, x) => w === 'before' ? at(x) : n - 1 - at(x); return m[1] !== m[3] && k(m[1], m[2]) > k(m[3], m[4]); }
  if ((m = /^A photo shows, from the left: (.*)$/.exec(t))) { const l = m[1].split(', '); return q.some((x, i) => i + l.length <= n && l.every((y, j) => y === 'somebody hidden' || q[i + j] === y)); }
  if ((m = /^No two people with(out)? a hat stand next to each other$/.exec(t))) return q.every((x, i) => !i || b.hat[x] === !!m[1] || b.hat[q[i - 1]] === !!m[1]);
  throw new Error('cannot read: ' + text);
}
/** First come, first served: the number of people who have left never goes down. */
const queueWorks = (b, q) => { let gone = 0; for (const x of q) { const s = b.says.find(y => y[0] === x && /^When I came/.test(y[1])); if (!s) continue; const k = /nobody was/.test(s[1]) ? 0 : s[1].split(/, | and /).length - 1, g = q.indexOf(x) - k; if (g < gone) return false; gone = g; } return true; };
const wrongs = (b, q, alt) => b.says.filter(([who, t]) => !holds(b, t, q, who, alt)).length;
export const solve = (b, alt = {}) => all(b.names).filter(q => (!b.sign || alt.noSign || holds(b, b.sign, q)) && (!b.old || b.old.length < 2 || alt.noOld || b.old.every(l => l.every((x, i) => !i || q.indexOf(l[i - 1]) < q.indexOf(x)))) && (!b.served || alt.anywhere || alt.nobodyFirst || queueWorks(b, q)) && wrongs(b, q, alt) === b.wrong);

/* ---------- what the run says about a wrong line, and why the right one is right ---------- */
const V = '(?:stands?|stood|sits?|sat|came)';
function said(b, say, q) {
  { const k = / “(Behind|Before)” means (further back|closer to the kiosk)\.$/.exec(say); if (k) { if ((k[1] === 'Behind') !== (k[2] === "further back") || !b.says.some(([, s]) => s.includes(k[1].toLowerCase()))) return false; say = say.slice(0, k.index); if (!/ (stands|stood) before /.test(say)) return false; } }
  let t = say.replace(/\.$/, ''), m; const list = s => s.split(/, | and /);
  if ((m = /^That makes (two|three) wrong sentences\. Only (one is|two are) wrong$/.exec(t))) return b.wrong + 1 === NUM[m[1]] && wrongs(b, q) >= NUM[m[1]] && b.wrong === NUM[m[2].split(' ')[0]];
  if ((m = /^Here (nobody|only one) is wrong\. It must be (one|two)$/.exec(t))) return wrongs(b, q) === (m[1] === 'nobody' ? 0 : 1) && b.wrong === NUM[m[2]];
  if ((m = new RegExp(`^${N} stood behind ${N} earlier, and nobody passed anybody$`).exec(t))) return b.old.some(l => l.includes(m[2]) && l.indexOf(m[1]) > l.indexOf(m[2])) && q.indexOf(m[1]) < q.indexOf(m[2]);
  if (!(m = /^In your line, (.*?)( on the way in| on the way out| before the swap| now)?$/.exec(t))) return null; t = m[1];
  if (m[2] === ' on the way out') q = q.slice().reverse(); if (m[2] === ' before the swap') q = q.map(x => x === b.swap[0] ? b.swap[1] : x === b.swap[1] ? b.swap[0] : x);
  const at = x => { const i = q.indexOf(x); if (i < 0) throw new Error('nobody called ' + x); return i; }, n = q.length, X = s => new RegExp('^' + s.replace(/N/g, N).replace(/V/g, V) + '$').exec(t), many = '(nobody|one person|two people|three people|four people|five people)', sees = x => q.slice(0, at(x)).filter((y, i, l) => !l.slice(i + 1).some(z => b.tall[z] > b.tall[y]));
  if ((m = X('N V between N and N'))) return Math.abs(at(m[2]) - at(m[3])) === 2 && (at(m[1]) - at(m[2])) * (at(m[1]) - at(m[3])) < 0;
  if ((m = X(many + ' V between N and N'))) return Math.abs(at(m[2]) - at(m[3])) - 1 === NUM[m[1].split(' ')[0]];
  if ((m = X('N and N (?:V next to each other|stood together|came one right after the other)'))) return Math.abs(at(m[1]) - at(m[2])) === 1;
  if ((m = X('N and N both V (before|behind) N'))) return [m[1], m[2]].every(x => m[3] === 'before' ? at(x) < at(m[4]) : at(x) > at(m[4]));
  if ((m = X(many + ' V (before|behind) N'))) return (m[2] === 'before' ? at(m[3]) : n - 1 - at(m[3])) === NUM[m[1].split(' ')[0]];
  if ((m = X('N V (before|below) N'))) return (m[2] === 'below') === !!b.stairs && at(m[1]) < at(m[3]);      // on a staircase one stands below, never before
  if ((m = X('N (?:is|was) (first|last)'))) return at(m[1]) === (m[2] === 'first' ? 0 : n - 1);
  if ((m = X('N sees (no|one|two|three) hats?'))) return q.slice(0, at(m[1])).filter(x => b.hat[x]).length === NUM[m[2]];
  if ((m = X('N sees ' + many))) return sees(m[1]).length === NUM[m[2].split(' ')[0]];
  if ((m = X('somebody taller hides N'))) return q.some(x => at(x) > at(m[1]) && b.tall[x] > b.tall[m[1]]);
  if ((m = X('N (?:didn’t move|moved (one|two|three|four|five) places?)'))) return Math.abs(at(m[1]) - b.old[0].indexOf(m[1])) === (m[2] ? NUM[m[2]] : 0);
  if ((m = X('N sits on N’s (left|right)'))) return (at(m[1]) > at(m[2])) === (m[3] === 'left');
  if ((m = X('N is next to the lamp'))) return at(m[1]) === b.lamp;
  if ((m = X('only (one person|two people|three people) came before N'))) return at(m[2]) === NUM[m[1].split(' ')[0]];
  if ((m = X('N came first'))) return at(m[1]) === 0;
  if ((m = /^([A-Z][a-z]+) came just before (.*)$/.exec(t))) return Math.min(...list(m[2]).map(at)) === at(m[1]) + 1 && list(m[2]).every(x => at(x) <= at(m[1]) + list(m[2]).length);
  if ((m = X('N was still here when N came'))) return at(m[1]) < at(m[2]) && b.says.some(([w, s]) => /^When/.test(s) && s.includes(m[1]) && at(w) > at(m[2]));
  if ((m = X('N and N stand together, both (with|without) a hat'))) return Math.abs(at(m[1]) - at(m[2])) === 1 && [m[1], m[2]].every(x => b.hat[x] === (m[3] === 'with'));
  if ((m = X('N is closer to N'))) return b.says.some(([w, s]) => w === m[1] && s.includes(m[2]) && s.split(/from |than to |closer to |as from /).slice(1).map(x => x.replace(/ .*|\.$/, '')).filter(x => x !== m[2]).every(x => Math.abs(at(w) - at(m[2])) < Math.abs(at(w) - at(x))));
  if ((m = X('N is as far from N as from N'))) return Math.abs(at(m[1]) - at(m[2])) === Math.abs(at(m[1]) - at(m[3]));
  if ((m = X('N stands on a (dark|light) tile'))) return at(m[1]) % 2 === (m[2] === 'dark' ? 0 : 1);
  if ((m = X('N and N stand on (the same colour|different colours)'))) return ((at(m[1]) - at(m[2])) % 2 === 0) === (m[3] === 'the same colour');
  if ((m = X(many + ' V before N and ' + many + ' behind N'))) return at(m[2]) === NUM[m[1].split(' ')[0]] && n - 1 - at(m[4]) === NUM[m[3].split(' ')[0]] && b.says.some(([w, s]) => /before .* (?:as|than) behind|behind .* than before/.test(s) && [m[2], m[4]].every(x => x === w || s.includes(x)));
  if ((m = X('N is too close to an end'))) return at(m[1]) < 2 || at(m[1]) > n - 3;
  return null;
}
const without = (b, s) => Object.assign({}, b, { says: b.says.filter(x => x !== s) }), row = s => s.split(/, | and /), next = (q, l) => l.every((x, i) => !i || q.indexOf(x) === q.indexOf(l[i - 1]) + 1);
/** The reason, idea by idea: null if a part of it can't be read. */
const WHY = {
  chain: (w, b, q) => { const m = /^(\w+) was (first|last) and moved (\w+) places?, so now (\w+) is on place (\d)\. The others hang on from there\.$/.exec(w); return m && m[1] === m[4] && b.old[0].indexOf(m[1]) === (m[2] === 'first' ? 0 : 3) && q[m[5] - 1] === m[1] && Math.abs(b.old[0].indexOf(m[1]) - q.indexOf(m[1])) === NUM[m[3]]; },
  turn: (w, b, q) => { const k = /^(\w+) is in the middle, next to both\. But with (\w+) before (\w+) the sentences can’t all be true\. So (\w+) is before (\w+)\.$/.exec(w); if (k) return k[2] === k[5] && k[3] === k[4] && b.says.some(([x, t]) => new RegExp(`next to (${k[2]} and next to ${k[3]}|${k[3]} and next to ${k[2]})`).test(t) && x === k[1]) && !solve(b).some(o => o.indexOf(k[2]) < o.indexOf(k[3])); const m = /^“Between (\w+) and (\w+)” works both ways round\. But with (\w+) before (\w+) the sentences can’t all be true\. So (\w+) is before (\w+)\.$/.exec(w); return m && [m[1], m[2]].sort().join() === [m[3], m[4]].sort().join() && m[3] === m[6] && m[4] === m[5] && !solve(b).some(o => o.indexOf(m[3]) < o.indexOf(m[4])) && b.says.some(([, t]) => / between /.test(t) && t.includes(m[1]) && t.includes(m[2])); },
  gap: (w, b, q) => { let m = /^Nobody says a word about (\w+)\. But somebody must stand between (\w+) and (\w+), and only (\w+) can\.$/.exec(w), s; if (m) s = m[1] === m[4] && Math.abs(q.indexOf(m[2]) - q.indexOf(m[3])) === 2 && (q.indexOf(s = m[1]) - q.indexOf(m[2])) * (q.indexOf(m[1]) - q.indexOf(m[3])) < 0; else { m = /^Two people must stand between (\w+) and (\w+)\. One of them is (\w+), about whom nobody says a word\.$/.exec(w); if (!m) return null; m = [0, m[3], m[1], m[2]]; s = Math.abs(q.indexOf(m[2]) - q.indexOf(m[3])) === 3 && (q.indexOf(m[1]) - q.indexOf(m[2])) * (q.indexOf(m[1]) - q.indexOf(m[3])) < 0; } return s && !b.says.some(([x, t]) => x === m[1] || new RegExp('\\b' + m[1] + '\\b').test(t)); },
  halves: (w, b, q) => { const m = /^(\w+) is next to (\w+) and somewhere before (\w+)\. Put together, that is right before (\w+)\.$/.exec(w); return m && m[2] === m[3] && m[3] === m[4] && next(q, [m[1], m[2]]) && b.says.some(([x, t]) => /next to/.test(t) && [m[1], m[2]].includes(x) && [m[1], m[2]].some(y => y !== x && t.includes(y))) && b.says.some(([x, t]) => /somewhere/.test(t) && [m[1], m[2]].includes(x) && [m[1], m[2]].some(y => y !== x && t.includes(y))); },
  hats: (w, b, q) => { const five = q.length === 5, on = q.filter(x => b.hat[x]).length, kind = /without|have no hat/.test(w) ? on === q.length - 3 : on === 3, places = orders([0, 1, 2, 3, 4, 5].slice(0, q.length)).map(o => o.slice(0, 3).sort().join()).filter((x, i, l) => l.indexOf(x) === i).map(x => x.split(',').map(Number)).filter(([i, j, k]) => j - i > 1 && k - j > 1); return kind && (five ? places.length === 1 && /places 1, 3 and 5/.test(w) : places.length === 4 && /only four patterns/.test(w)); },
  lift: (w, b, q) => { const m = /^Who gets in last stands at the door and gets out first\. So turn every “getting out” round: (.*)\.$/.exec(w); if (!m) return null; let k, i = x => q.indexOf(x); if ((k = /^(\w+) got in (right|somewhere) (before|behind) (\w+)$/.exec(m[1]))) { const g = i(k[4]) - i(k[1]), s = k[3] === 'before' ? g : -g; return k[2] === 'right' ? s === 1 : s > 0; } if ((k = /^(\w+) (got|didn’t get) in (first|last)$/.exec(m[1]))) return (i(k[1]) === (k[3] === 'first' ? 0 : q.length - 1)) === (k[2] === 'got'); return null; },
  merge: (w, b, q) => { const m = /^(\w+) stands right before (\w+)\. In the old queue (.*) stood (before|behind) (\w+), so now (before|behind) (\w+) too\.$/.exec(w); if (!m) return null; const l = b.old.find(x => x.includes(m[5])), i = x => l.indexOf(x); return next(q, [m[1], m[2]]) && m[4] === m[6] && (m[4] === 'before' ? m[5] === m[2] && m[7] === m[1] : m[5] === m[1] && m[7] === m[2]) && row(m[3]).every(x => i(x) >= 0 && (m[4] === 'before' ? i(x) < i(m[5]) && q.indexOf(x) < q.indexOf(m[7]) : i(x) > i(m[5]) && q.indexOf(x) > q.indexOf(m[7]))); },
  small: (w, b, q) => { const m = /^“(.*)” sounds like nothing\. But without it (.*) would fit as well\.$/.exec(w), s = m && b.says.find(x => x[1] === m[1] + '.'); return m && s && solve(without(b, s)).some(o => o.join() === row(m[2]).join()) && row(m[2]).join() !== q.join(); },
  moved: (w, b, q) => { const m = /^(\w+) was (first|last) and moved (\w+) places?\. That only goes one way: to place (\d)\. Go on from there\.$/.exec(w); return m && b.old[0].indexOf(m[1]) === (m[2] === 'first' ? 0 : q.length - 1) && Math.abs(b.old[0].indexOf(m[1]) - q.indexOf(m[1])) === NUM[m[3]] && NUM[m[3]] > 0 && q[m[4] - 1] === m[1]; },
  bench: (w, b, q) => { const m = /^They look at you, so their left is your right\. (\w+) is on the (left|right) of (\w+): for you, further to the (left|right)\.$/.exec(w); return m && m[2] !== m[4] && (q.indexOf(m[1]) > q.indexOf(m[3])) === (m[4] === 'right') && b.says.some(([x, t]) => x === m[3] && t.startsWith(m[1]) && t.includes('my ' + m[2])); },
  see: (w, b, q) => { const m = /^The number of hats only grows on the way up\. (.*): that is their order\.$/.exec(w); if (!m) return null; const l = m[1].split(', ').map(x => x.split(' ')), i = l.map(x => q.indexOf(x[0])), k = l.map(x => ({ none: 0, one: 1, two: 2, three: 3 })[x[x.length - 1]]); return i.every((x, j) => q.slice(0, x).filter(y => b.hat[y]).length === k[j] && (!j || x > i[j - 1])); },
  swap: (w, b, q) => { const m = /^Some sentences are older than the swap\. For those, (\w+) stood on place (\d) and (\w+) on place (\d)\.$/.exec(w); return m && b.swap.includes(m[1]) && b.swap.includes(m[3]) && q[m[2] - 1] === m[3] && q[m[4] - 1] === m[1]; },
  empty: (w, b, q) => { const m = /^(\w+) met nobody and still wasn’t first: (.*) had gone home already\. Whoever you do meet came just before you\.$/.exec(w); return m && q.indexOf(m[1]) > 0 && row(m[2]).join() === q.slice(0, q.indexOf(m[1])).join() && b.says.some(([x, t]) => x === m[1] && /nobody/.test(t)); },
  wrong: (w, b, q) => { const can = l => all(b.names).some(o => l.every(x => { const s = b.says.find(y => y[0] === x); return holds(b, s[1], o, x); })), right = x => holds(b, b.says.find(y => y[0] === x)[1], q, x); let m = /^(.*) can’t (?:both|all) be right, so the wrong sentence is one of theirs\. (.*) can be trusted\.$/.exec(w); if (m) return b.wrong === 1 && !can(row(m[1])) && row(m[1]).some(x => !right(x)) && row(m[2]).every(right) && row(m[1]).length + row(m[2]).length === 5; m = /^(\w+) and (\w+) can’t both be right, and neither can (\w+) and (\w+)\. One of each is wrong\. So (\w+) is right\.$/.exec(w); return m && b.wrong === 2 && !can([m[1], m[2]]) && !can([m[3], m[4]]) && right(m[1]) !== right(m[2]) && right(m[3]) !== right(m[4]) && right(m[5]); },
  tall: (w, b, q) => { const m = /^(\w+) stands on place (\d) and sees only (\w+) (?:person|people): (\w+) hides (.*)\.$/.exec(w); if (!m) return null; const i = q.indexOf(m[1]), t = q.indexOf(m[4]), sees = q.slice(0, i).filter((y, j, l) => !l.slice(j + 1).some(z => b.tall[z] > b.tall[y])); return q[m[2] - 1] === m[1] && sees.length === NUM[m[3]] && t < i && row(m[5]).every(x => q.indexOf(x) < t && b.tall[x] < b.tall[m[4]] && !sees.includes(x)); },
  photo: (w, b) => { const m = /^(\w+) is on two photos\. Lay them over each other there, and the queue grows\.$/.exec(w); return m ? b.says.filter(([, t]) => t.includes(m[1])).length > 1 : /^Where one photo hides somebody/.test(w) && b.says.some(([, t]) => t.includes('somebody hidden')) ; },
  closer: (w, b, q) => { const m = /^(\w+) is as far from (\w+) as from (\w+)\. So (\w+) stands exactly in the middle between them\.$/.exec(w); return m && m[1] === m[4] && 2 * q.indexOf(m[1]) === q.indexOf(m[2]) + q.indexOf(m[3]); },
  ends: (w, b, q) => { const m = /^As many before (\w+) as behind (\w+): their places mirror each other, the first goes with the last\. Here they are (\d) and (\d)\.$/.exec(w); return m && m[1] !== m[2] && q[m[3] - 1] === m[1] && q[m[4] - 1] === m[2] && +m[3] + +m[4] === q.length + 1 && b.says.some(([x, t]) => x === m[1] && /^As many people stand before me as behind /.test(t) && t.includes(m[2])); },
  tiles: (w, b, q) => { const m = /^Sort them by colour first\. The dark tiles are places (.*), and only (.*) fit there\.$/.exec(w); return m && row(m[1]).join() === q.map((x, i) => i + 1).filter(i => i % 2).join() && row(m[2]).join() === q.filter((x, i) => i % 2 === 0).join(); }
};

/* ---------- people who don't think ---------- */
const byList = b => all(b.names), fits = (b, l, q) => l.every(([w, t]) => holds(b, t, q, w)), firstFit = (b, l) => byList(b).find(q => fits(b, l, q)) || byList(b)[0];
/* A player who skips something is only counted where there is something to skip: elsewhere they solve the whole puzzle. */
const none = null, strong = t => !/not |somewhere/.test(t), mention = b => { const o = []; for (const [w, t] of b.says) for (const x of [w, ...(t.match(/[A-Z][a-z]+/g) || [])]) if (b.names.includes(x) && !o.includes(x)) o.push(x); return o.concat(b.names.filter(x => !o.includes(x))); };
/** Reads the sentences from the top; where one isn't true, moves one person as little as possible. rounds: how often. */
const sweep = (b, rounds) => { let q = b.names.slice(); for (let k = 0; k < rounds; k++) for (const [w, t] of b.says) { if (holds(b, t, q, w)) continue; let best = null; for (const p of [w, ...(t.match(/[A-Z][a-z]+/g) || [])].filter(x => q.includes(x))) { const i = q.indexOf(p); for (let j = 0; j < q.length; j++) { if (j === i) continue; const l = q.filter(x => x !== p); l.splice(j, 0, p); if ((!best || Math.abs(j - i) < best[0]) && holds(b, t, l, w)) best = [Math.abs(j - i), l]; } if (best) break; } if (best) q = best[1]; } return q; };
const chain = b => { const o = []; for (const [w, t] of b.says) { const y = (t.match(/[A-Z][a-z]+/g) || []).filter(x => b.names.includes(x) && x !== w); const l = /behind/.test(t) ? /me/.test(t) ? [w, ...y] : [...y, w] : [w, ...y]; for (const x of l) if (x && !o.includes(x)) o.push(x); } return o.concat(b.names.filter(x => !o.includes(x))); };
const DUMB = {
  'as they are listed': b => b.names, 'listed, from the end': b => b.names.slice().reverse(), 'as they are named': mention, 'named, from the end': b => mention(b).reverse(), 'each sentence hangs on': chain,
  'first line for sentence one': b => firstFit(b, b.says.slice(0, 1)), 'first line for the first two': b => firstFit(b, b.says.slice(0, 2)), 'last sentence skipped': b => firstFit(b, b.says.slice(0, -1)), 'first sentence skipped': b => firstFit(b, b.says.slice(1)), 'only the strong sentences': b => b.says.every(s => strong(s[1])) ? none : firstFit(b, b.says.filter(s => strong(s[1]))),
  'the board not read': b => { if (!b.sign && !b.wrong && !b.old && !b.lift && !b.swap && !b.served && b.lamp === null && !Object.values(b.tall)[0]) return none; const s = solve(b, { sameWay: true, noSwap: true, noSign: true, noOld: true, noHiding: true, ourSide: true, nobodyFirst: true }); return s[0] || (b.wrong ? firstFit(b, b.says.slice(0, 3)) : b.names); }, 'somewhere = right': b => b.says.some(s => /somewhere/.test(s[1])) ? solve(b, { tight: true })[0] || b.names : none, 'written from the wrong end': (b, q) => q.slice().reverse(), 'any line': (b, q, r) => r.pick(byList(b)), 'makes each one true, once': b => sweep(b, 1), 'makes each one true, twice': b => sweep(b, 2), 'last row skipped': (b, q, r, d) => d.says[d.says.length - 1].t ? DUMB['last sentence skipped'](b) : q
};
const ALT = { 'somewhere behind = right behind': { tight: true }, 'right behind = somewhere behind': { loose: true }, 'between = right between': { betweenTight: true }, 'exactly one = at least one': { atLeast: true }, 'two before me, me included': { withMe: true }, 'my own hat counts': { ownHat: true }, 'I see everybody, tall or not': { noHiding: true }, 'moved = moved forward': { forward: true }, 'my left = your left': { ourSide: true }, 'getting out in the same order': { sameWay: true }, 'the swap forgotten': { noSwap: true }, 'only Bo was here = Bo came earlier': { anywhere: true }, 'the sign not read': { noSign: true }, 'the old queues not read': { noOld: true }, 'tall people look over small ones': { over: true } };

/* ---------- go ---------- */
for (const name of [...Object.keys(P.script), 'controls']) {
  const it = TR.scripted('lineup', name); ok(it, name); const bad = TR.lint(it); ok(!bad.length, name + ': ' + bad.join('; ')); ok(TR.same(TR.remake(it.recipe), it), name + ' rebuilds'); const s = solve(read(it)); ok(s.length === 1 && s[0].join() === it.answer.map(p => it.data.people[p].name).join(), name + ': second solver');
  let w = P.start(it); for (const g of it.guide || []) if (g.at !== 'main') { ok((P.plate(it, w, { w: 336, h: 340 }) + P.tools(it, w, { w: 336, h: 60 })).includes(`data-do="${g.at}"`), name + ': the guide points at nothing: ' + g.at); w = P.tap(it, w, g.at); } if (it.guide) ok(P.judge(it, P.value(it, w)).right, name + ': the guide leads to the answer');
}
ok(P.how.length <= 420 && P.levels.length === 6 && P.levels.every(x => x.length <= 24), 'how and level names');
for (let l = 1; l <= 12; l++) ok(TR.ideasFor('lineup', l).filter(i => !i.held && !i.law).length >= 2, 'two ideas on level ' + l);
ok(P.ideas.filter(i => !i.held).length >= 10 && P.ideas.filter(i => i.held).length === 4, 'ten ideas and four held back');
/* what is held back grows: four people on levels 3 and 4, five on 5 to 7, six on 8 and 9 */
for (const i of P.ideas.filter(i => i.held)) for (let l = i.lv[0]; l <= i.lv[1]; l++) for (let s = 1; s <= 12; s++) { const d = TR.make('lineup', i.id, l, s * 31).data, n = d.people.length, k = d.says.filter(x => x.t).length; ok(n === (l < 5 ? 4 : l < 8 ? 5 : 6) && k >= (i.id === 'photo' ? n - 2 : n < 6 ? n - 1 - (i.id === 'closer' && n === 5 ? 1 : 0) - (n === 5 ? 1 : 0) : 4), `${i.id} level ${l}: ${n} people, ${k} sentences`); }
{ const kinds = h => new Set(P.ideas.filter(i => !!i.held === h).flatMap(i => [1, 2, 3, 4, 5, 6].flatMap(s => [i.lv[0], i.lv[1]].flatMap(l => TR.make('lineup', i.id, l, s).data.says.map(x => x.t))))), h = ['photo', 'closer', 'equal', 'dark', 'light', 'same', 'other', 'mirror', 'morefront', 'moreback'], train = kinds(false); ok(h.every(t => !train.has(t)), 'a held-back clue trains'); }
{ const x = L.face({ name: 'A', hair: 'crop', col: 0, has: [] }, 'no'); ok(x.includes('M27 44.500'), 'the cross face is there'); }
{ // taps: a person, a place, back again, swapping two, from the keyboard
  const it = TR.make('lineup', 'chain', 1, 5), t = (...l) => l.reduce((w, id) => P.tap(it, w, id), P.start(it)), line = (...l) => t(...l).line;
  ok(TR.same(line('p2', 'q0'), [2, null, null, null]) && TR.same(line('q1', 'p3', 'p0'), [null, 3, 0, null]), 'person then place, place then person'); ok(TR.same(line('p2', 'q0', 'q0', 'q0'), [null, null, null, null]) && t('p2', 'q0', 'q0').hand === 2, 'tapped twice: back'); ok(TR.same(line('p2', 'q0', 'p1', 'q1', 'q0', 'q1'), [1, 2, null, null]), 'two in the queue change places');
  ok(TR.same(line('p2', 'q0', 'p1', 'q0'), [1, null, null, null]), 'the new one takes the place'); ok(TR.same(line('p0', 'q0', 'p1', 'q1', 'p2', 'q2', 'p3'), [0, 1, 2, 3]), 'the last one goes to the last place'); ok(TR.same(line('p1', 'right', 'right'), [null, 1, null, null]) && TR.same(line('p1', 'left', 'left', 'left', 'left'), [1, null, null, null]), 'arrows'); const w = P.start(it); ok(P.tap(it, w, 'left') === w && P.tap(it, w, 'x9') === w, 'nothing happened: the same work');
}
const worst = {}, S = { of: { 'commonest line so far': Array(6).fill(0) }, rival: {}, rivalN: 0, dumb: {}, pairs: Array(6).fill(0), pic: [], fixed: [], spots: [], said: 0, times: [], trap: 0, n: 0, spare: 0, late: 0 }, learn = {};
for (const i of P.ideas) for (let l = i.lv[0]; l <= i.lv[1]; l++) {
  const pat = {}, spot = {}, look = new Set(); let n = 0, traps = 0;
  for (let s = 1; s <= SEEDS; s++) {
    const cpu = process.cpuUsage(), t = performance.now(), it = TR.make('lineup', i.id, l, s * 7), wall = performance.now() - t, used = process.cpuUsage(cpu); S.times.push(Math.min(wall, (used.user + used.system) / 1000));      // on a busy machine the clock says more than the work took
    if (!ok(it, `${i.id} ${l} ${s}: no item`)) continue; n++;
    const bad = TR.lint(it); ok(!bad.length, `${it.recipe}: ${bad.join('; ')}`); ok(TR.same(TR.remake(it.recipe), it), it.recipe + ' rebuilds');
    const b = read(it), q = it.answer.map(p => b.names[p]), sols = solve(b); ok(sols.length === 1 && sols[0].join() === q.join(), `${it.recipe}: the second solver finds ${sols.length}: ${sols.slice(0, 2).join(' | ')}`);
    const w = solve(readWords(P.words(it, P.start(it)), it.ask)); ok(w.length === 1 && w[0].join() === q.join(), `${it.recipe}: from the words alone ${w.length} lines: ${P.words(it, P.start(it))}`);
    ok(L.fits(it.data), it.recipe + ' fits the tight screens'); const why = WHY[i.id](P.why(it), b, q); ok(why, `${it.recipe}: ${why === false ? 'not true' : 'can not be read'}: ${P.why(it)}`); S.said++;
    if (it.trap) { traps++; ok(P.refuted(it, it.trap.answer) && it.trap.answer.length === q.length, it.recipe + ': trap'); }
    const r = TR.rng(it.recipe), wrong = [it.trap && it.trap.answer, r.shuffle(it.answer), r.shuffle(it.answer), it.answer.slice().reverse(), it.answer.map((p, k) => k === 0 ? it.answer[1] : k === 1 ? it.answer[0] : p)].filter(a => a && !TR.same(a, it.answer));
    for (const a of wrong) { const x = P.run(it, a, P.fill(it, a)), o = a.map(p => b.names[p]), v = said(b, x.say, o); ok(x.end === 'breaks' && x.steps.at(-1).ok === false && x.steps.slice(0, -1).every(y => y.ok), `${it.recipe} ${o}: ends as ${x.end}`); ok(v, `${it.recipe} ${o}: ${v === false ? 'not true' : 'can not be read'}: ${x.say}`); ok(x.say.split(/\s+/).length <= 14, 'say: ' + x.say); S.said++; const stop = P.refuted(it, a).at; if (/^s\d/.test(stop) && !b.wrong) ok(!holds(b, L.plain(it.data, it.data.says[+stop.slice(1)]), o, b.names[it.data.says[+stop.slice(1)].by]) || b.served, `${it.recipe}: stops at a true sentence`); }
    const pair = (l - 1) >> 1; if (!i.held) { S.pairs[pair]++; for (const k in DUMB) { const g = DUMB[k](b, q, r, it.data); const wk = (worst[k] = worst[k] || {}), we = wk[i.id + ' ' + l] = wk[i.id + ' ' + l] || [0, 0]; if (g) { we[0]++; we[1] += g.join() === q.join(); } S.dumb[k] = S.dumb[k] || Array(6).fill(0); S.of[k] = S.of[k] || Array(6).fill(0); if (!g) continue; S.of[k][pair]++; if (g.join() === q.join()) S.dumb[k][pair]++; } const e = i.id + l, key = it.answer.join(''); learn[e] = learn[e] || {}; const top = Object.entries(learn[e]).sort((x, y) => y[1] - x[1])[0]; S.dumb['commonest line so far'] = S.dumb['commonest line so far'] || Array(6).fill(0); S.of['commonest line so far'][pair]++; if (top && top[0] === key) S.dumb['commonest line so far'][pair]++; learn[e][key] = (learn[e][key] || 0) + 1;
      S.rivalN++; for (const k in ALT) { const a = solve(b, ALT[k]); if (a.length === 1 && a[0].join() !== q.join()) S.rival[k] = (S.rival[k] || 0) + 1; }
      if (l >= 5 && !b.wrong) { S.late++; if (b.says.some(x => solve(without(b, x)).length === 1)) S.spare++; } }
    pat[it.answer.join('')] = (pat[it.answer.join('')] || 0) + 1; spot[it.answer.indexOf(0)] = (spot[it.answer.indexOf(0)] || 0) + 1; look.add(JSON.stringify([it.data.says.map(x => Object.assign({}, x, { chat: undefined })), it.data.old, it.data.people.map(x => [x.has, x.tall])]));
  }
  const top = Math.max(...Object.values(pat)) / n, sp = Math.max(...Object.values(spot)) / n; if (SEEDS >= 40) { ok(top <= (it4(i, l) ? 0.2 : 0.14), `${i.id} ${l}: one line in ${top.toFixed(2)}`); ok(sp <= 0.45, `${i.id} ${l}: the first of the list is at one place in ${sp.toFixed(2)}`); }
  if (l > 4 && !i.held) ok(traps / n >= 0.5, `${i.id} ${l}: a false scent in ${(traps / n).toFixed(2)}`); S.trap += traps; S.n += n; S.pic.push([look.size / n, i.id + ' ' + l]); S.fixed.push([top, i.id + ' ' + l]);
  if (table) console.log(`${i.id.padEnd(7)} level ${String(l).padStart(2)}  false scent ${(traps / n).toFixed(2)}  one line at most ${top.toFixed(2)}  place of the first listed ${sp.toFixed(2)}  different ${look.size} of ${n}`);
}
function it4(i, l) { return TR.make('lineup', i.id, l, 7).answer.length === 4; }
const pc = x => (100 * x).toFixed(0).padStart(4);
if (table) { console.log('\nright first time, per cent, levels 1-2 … 11-12'); for (const k in S.dumb) console.log('  ' + k.padEnd(30) + S.dumb[k].map((x, j) => S.of[k][j] ? pc(x / S.of[k][j]) : '   –').join('')); console.log('\nother readings: exactly one line, and another one'); for (const k in ALT) console.log('  ' + k.padEnd(38) + pc((S.rival[k] || 0) / S.rivalN) + ' %'); }
for (const k in S.dumb) S.dumb[k].forEach((x, j) => { if (j > 1) if (S.of[k][j] > 60) ok(x / S.of[k][j] < 0.4, `${k} wins ${pc(x / S.of[k][j])} % on levels ${2 * j + 1}-${2 * j + 2}`); });
for (const k of ['somewhere behind = right behind', 'right behind = somewhere behind', 'between = right between', 'exactly one = at least one', 'two before me, me included']) ok((S.rival[k] || 0) / S.rivalN <= 0.02, `${k}: ${S.rival[k]} of ${S.rivalN} puzzles have exactly one other line`);
S.times.sort((a, b) => a - b); const med = S.times[S.times.length >> 1], max = S.times.at(-1); ok(med <= 3 && max < 400, `speed: ${med.toFixed(1)} ms, slowest ${max.toFixed(0)} ms`); S.pic.sort((a, b) => a[0] - b[0]); S.fixed.sort((a, b) => b[0] - a[0]);
console.log(`${S.n} puzzles · false scent in ${pc(S.trap / S.n)} % · a sentence to spare in ${pc(S.spare / S.late)} % from level 5 · ${S.said} sentences of the app checked · fewest different boards ${S.pic[0][1]}: ${pc(S.pic[0][0])} % · commonest line ${S.fixed[0][1]}: ${pc(S.fixed[0][0])} % · TR.make ${med.toFixed(2)} ms, slowest ${max.toFixed(0)} ms`);
end('lineup');
