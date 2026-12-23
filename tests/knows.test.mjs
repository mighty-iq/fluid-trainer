/* Who knows?: node tests/knows.test.mjs [seeds per idea and level, 40] [--table]
   A second solver reads what is on the screen (cards, who sees what, the sentences in English) and shares nothing with the place. */
import { load, ok, end } from './load.mjs';
const TR = load(['knows']), P = TR.places.knows, SEEDS = +process.argv[2] || 40, table = process.argv.includes('--table'), BOX = { w: 366, h: 620 };
const upTo = (share, z) => share + z * Math.sqrt(share * (1 - share) / SEEDS);      // how high a share may come out with so few puzzles
const NUM = { no: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10 }, SHAPES = ['circle', 'square', 'triangle', 'star', 'heart', 'diamond'], FILLS = ['empty', 'striped', 'dotted', 'full'];
/* a digit in seven bars, from the top clockwise, the middle one last: bits 0 to 6 */
const SEG = [0x3f, 0x06, 0x5b, 0x4f, 0x66, 0x6d, 0x7d, 0x07, 0x7f, 0x6f];

/* ---------- the board as a player reads it ---------- */
function read(it) {
  const h = P.plate(it, P.start(it), BOX), cut = h.indexOf('class="knows-table"');
  const cards = [...h.matchAll(/<button class="knows-card[^"]*" style="grid-area:(\d+)\/(\d+)" data-do="c(\d+)"[^>]*aria-label="([^",]*)(, taken away)?[^"]*"/g)].map(m => ({ at: [+m[1], +m[2]], id: +m[3], words: m[4], taken: !!m[5] }));
  const people = [...h.matchAll(/<b>([A-Z][a-z]+)<\/b>\s*<em>sees (?:only )?the ([a-z ]+)<\/em>/g)].map(m => ({ name: m[1], sees: m[2] }));
  const talk = h.slice(0, cut).split(/data-at="s\d+">/).slice(1).map(x => ({ who: (/<b>([A-Z][a-z]+)<\/b><p/.exec(x) || [])[1] || null, text: /<p[^>]*>([^<]*)<\/p>/.exec(x)[1], hidden: /stroke-dasharray/.test(x) }));
  return { cards, people, talk, rule: (/knows-rule">([^<]*)</.exec(h) || [])[1] || null, ask: it.ask };
}
const parts = w => { const l = w.split(' '); return { shape: l.find(x => SHAPES.includes(x)), filling: l.find(x => FILLS.includes(x)), number: l.find(x => /^\d$/.test(x)) }; };
/** How this card looks to somebody who sees this. */
const look = (card, sees) => sees === 'top half' ? SEG[+card.words] & 0x23 : sees === 'bottom half' ? SEG[+card.words] & 0x1c : parts(card.words)[sees];
const person = (b, n) => b.people.find(p => p.name === n);
const mates = (b, p, c, open) => open.filter(x => look(x, person(b, p).sees) === look(c, person(b, p).sees));
const watchers = b => b.people.filter(p => p.sees !== 'table' && p.sees !== 'whole card').map(p => p.name);

/* ---------- the second solver ---------- */
/** Can somebody say this if c is the card? open: the cards everybody still thinks possible, before: the same one sentence earlier. alt: another way to read it. */
function fits(b, s, who, c, open, before, alt) {
  const n = who && mates(b, who, c, open).length, was = who && mates(b, who, c, before).length, t = s.text; let m;
  if (/^(I don’t know it( either)?|I still don’t know it)\.$/.test(t)) return n > 1;
  if (t === 'I know it!') return n === 1;
  if (/^(Now I know it|Thanks! Now I know it too|Now I know it too)!$/.test(t)) return n === 1 && (alt.now || was > 1);
  if (/^(I knew it before you spoke\.|But I knew it all along!)$/.test(t)) return mates(b, who, c, alt.start ? b.cards : before).length === 1;
  if ((m = /^(One|Two|Three) cards? fits? what I see\.$/.exec(t))) return mates(b, who, c, alt.after ? open : b.cards).length === NUM[m[1].toLowerCase()];
  if ((m = /^(\w+) (knows|doesn’t know) it(?:, and|\.) (\w+) (does too|doesn’t either|doesn’t)\.$/.exec(t))) return [[m[1], m[2] === 'knows'], [m[3], m[4] === 'does too']].every(([p, yes]) => (mates(b, p, c, open).length === 1) === yes);
  if (/^The cat takes a card\. It isn’t the one\.$/.test(t)) return !c.taken;
  if ((m = /^Minute \d: nobody says a word\.$/.exec(t))) { let left = open; if (alt.inTurn) { for (const p of alt.inTurn > 0 ? watchers(b) : watchers(b).reverse()) left = left.filter(x => mates(b, p, x, left).length > 1); return left.includes(c); } return watchers(b).every(p => mates(b, p, c, open).length > 1); }
  if ((m = /^I don’t know it\. But it (could|can’t) be (?:an? (\w+) one|an? (\w+))\.$/.exec(t))) { const v = m[2] || m[3]; return (alt.half || n > 1) && mates(b, who, c, open).some(x => x.words.split(' ').includes(v)) === (m[1] === 'could'); }
  if (/^I don’t know it\. And I’m sure you don’t either\.$/.test(t)) { const you = watchers(b).find(p => p !== who), then = alt.twoSteps ? open.filter(x => mates(b, who, x, open).length > 1) : open; return n > 1 && mates(b, who, c, open).every(x => mates(b, you, x, then).length > 1); }
  if (/^I don’t know it\. But if you don’t either, then I do!$/.test(t)) { const you = watchers(b).find(p => p !== who), rest = mates(b, who, c, open).filter(x => mates(b, you, x, open).length > 1).length; return alt.loose ? rest <= 1 : (alt.half || n > 1) && rest === 1; }
  if (/ (comes in and thinks they just began|goes out to get tea|is back and thinks it was quiet)\.$/.test(t) || /^(\w+) says nothing\. \1’s mouth is full of cake\.$/.test(t)) return null;
  throw new Error('cannot read: ' + t);
}
/** Goes through the talk. swap: the two voices the other way round. ear: only what this one hears. → [the cards after each sentence, each with the state before it] */
function talk(b, o = {}) {
  const alt = o.alt || {}; let open = b.cards, before = open, there = true; const steps = [], names = watchers(b);
  const late = o.ear && b.talk.some(s => s.text.startsWith(o.ear + ' comes in')); if (late) there = false;
  b.talk.forEach((s, i) => {
    if (o.ear && s.text.startsWith(o.ear + ' goes out')) there = false; if (o.ear && /comes in|is back/.test(s.text) && s.text.startsWith(o.ear)) there = true;
    const who = s.hidden ? names[(i + (o.swap ? 1 : 0)) % 2] : s.who, state = { open, before, who, heard: there }; steps.push(state);
    if (!there && !/comes in|goes out|is back/.test(s.text)) { state.heard = false; return; }
    if (alt.skip === i) return; const next = open.filter(c => fits(b, s, who, c, alt.deaf ? b.cards : open, alt.deaf ? b.cards : before, alt) !== false), news = open.some(c => fits(b, s, who, c, open, before, alt) !== null);
    if (news) { before = open; open = next; }
  });
  return { steps, open };
}
function solve(b, alt = {}) {
  const think = /^(?:\w+ came late\. )?Which card does (\w+) think it is\?$/.exec(b.ask);
  if (b.talk.some(s => s.hidden)) return [...new Set([...talk(b, { alt }).open, ...talk(b, { alt, swap: true }).open])];
  return talk(b, { alt, ear: think && !alt.real ? think[1] : null }).open;
}

/* ---------- are the sentences of the run and the reasons true? ---------- */
const word = (v, k) => k === 1 ? v : v + 's';
/** "only one star", "two striped cards", "three 3s": does this phrase describe this group? */
const group = (b, phrase, g, sees) => { const m = /^(only one|two|three|four|five|six) (.+)$/i.exec(phrase); if (!m || !g.length) return false; const k = m[1].toLowerCase() === 'only one' ? 1 : NUM[m[1].toLowerCase()], v = look(g[0], sees); return g.length === k && m[2] === (sees === 'filling' ? `${v} card${k > 1 ? 's' : ''}` : word(v, k)); };
const cardsIn = (b, t) => t.replace(/\bthe\b/g, '').split(/,| and | or |;/).map(x => x.trim()).filter(Boolean).map(x => b.cards.find(c => c.words === x) || { words: '?' + x });
const same = (a, l) => a.length === l.length && a.every(x => l.includes(x));
/** What the run says when it stops at card c. */
function said(b, say, c) {
  if (say === 'With this card it doesn’t work, whoever speaks first.') return ![...talk(b).open, ...talk(b, { swap: true }).open].includes(c);
  const think = /Which card does (\w+) think/.exec(b.ask), t = talk(b, { ear: think ? think[1] : null }), i = b.talk.findIndex((s, j) => t.steps[j].heard && fits(b, s, t.steps[j].who, c, t.steps[j].open, t.steps[j].before, {}) === false); if (i < 0) return false;
  const { open, before, who } = t.steps[i], s = b.talk[i]; let m, g, p;
  const there = (phrase, x, left) => { g = mates(b, x, c, left === undefined ? open : left); return group(b, phrase, g, person(b, x).sees); }, all = open.length === b.cards.length, how = l => l === 'left' ? !all : all;
  if ((m = /^(?:There (?:is|are) (.+)|(.+) (?:is|are) (left))\. With this card, (\w+) (would know it|couldn’t know it|would have spoken)\.$/.exec(say))) { p = m[4]; const n = m[1] || m[2]; return there(n, p) && how(m[3]) && (/^only one/i.test(n)) === (m[5] !== 'couldn’t know it') && (m[5] !== 'would have spoken' || /nobody/.test(s.text)); }
  if ((m = /^(?:There (?:is|are) (.+)|(.+) (?:is|are) (left))\. (\w+) (would have known it before|couldn’t know it before)\.$/.exec(say))) return m[4] === who && there(m[1] || m[2], who, before) && (/^only one/i.test(m[1] || m[2])) === (m[5] === 'would have known it before');
  if ((m = /^There (?:is|are) (.+)\. But (\w+) speaks of (one|two|three) cards?\.$/.exec(say))) return there(m[1], m[2], b.cards) && s.text.toLowerCase().startsWith(m[3]) && m[2] === s.who && g.length !== NUM[m[3]];
  if ((m = /^There is (no|an?) (.+?) (?:with an? (\d)|that is (?:an? )?(\w+))\. (\w+) couldn’t say that\.$/.exec(say))) { const v = m[3] || m[4], mine = look(c, person(b, who).sees), some = b.cards.some(x => look(x, person(b, who).sees) === mine && x.words.split(' ').includes(v)); return m[5] === who && m[2].replace(/ (card|one)$/, '') === mine && some === (m[1] !== 'no') && s.text.includes(v); }
  if ((m = /^(The .+) is the only (.+)\. (\w+) couldn’t be sure\.$/.exec(say))) { const x = cardsIn(b, m[1].replace('The', 'the'))[0], you = watchers(b).find(q => q !== who); return m[3] === who && mates(b, who, c, open).includes(x) && mates(b, you, x, open).length === 1 && m[2].replace(/ card$/, '') === look(x, person(b, you).sees); }
  if ((m = /^If (\w+) doesn’t know it, (.+) are left\. (\w+) couldn’t be sure\.$/.exec(say))) { g = mates(b, who, c, open).filter(x => mates(b, m[1], x, open).length > 1); return m[3] === who && group(b, m[2], g, person(b, who).sees); }
  if ((m = /^Then (\w+) would know it for sure\. (\w+) wouldn’t say “if”\.$/.exec(say))) return m[2] === who && mates(b, who, c, open).every(x => mates(b, m[1], x, open).length === 1);
  if ((m = /^Only the (\d) (looks|still looks) like that from (above|below)\. (\w+) (would know it|would have known it before)\.$/.exec(say))) { const st = m[5] === 'would know it' ? open : before; return m[1] === c.words && person(b, m[4]).sees === (m[3] === 'above' ? 'top half' : 'bottom half') && mates(b, m[4], c, st).length === 1 && (m[2] === 'looks') === (st.length === b.cards.length); }
  if ((m = /^(.+) look the same from (above|below)\. (\w+) couldn’t know it( before)?\.$/.exec(say))) return person(b, m[3]).sees === (m[2] === 'above' ? 'top half' : 'bottom half') && same(mates(b, m[3], c, m[4] ? before : open), cardsIn(b, m[1]));
  return null;
}
const one = l => l.length === 1, lone = (b, p, open = b.cards) => open.filter(c => mates(b, p, c, open).length === 1), feature = (b, p) => person(b, p).sees, val = (b, p, c) => look(c, feature(b, p));
const plural = (b, p, t) => [...new Set(t.split(/, | and | or /))].map(x => x.replace(/ cards$/, '').replace(/s$/, '')), kinds = (b, p, l) => [...new Set(l.map(c => val(b, p, c)))], bare = t => t.split(/, | or /).map(x => x.replace(/^an? /, '').replace(/ one$/, ''));
const is = (b, p, c, noun) => noun.replace(/ card$/, '') === val(b, p, c);
/** The reason under the solution, idea by idea: null if it can't be read. */
const WHY = {
  once: (w, b, c) => { const m = /^There is only one (.+)\. (\w+) sees only the (\w+), and that is enough\.$/.exec(w); return m && is(b, m[2], c, m[1]) && feature(b, m[2]) === m[3] && one(mates(b, m[2], c, b.cards)); },
  judge: (w, b, c) => { const n = (t, p) => group(b, t, mates(b, p, c, b.cards), feature(b, p)), [p, q] = watchers(b); let m = /^There is (only one .+) and (only one .+)\. So both know it\.$/.exec(w); if (m) return n(m[1], p) && n(m[2], q); m = /^There is (only one .+), so (\w+) knows it\. There are (.+), so (\w+) doesn’t\.$/.exec(w); if (m) return n(m[1], m[2]) && n(m[3], m[4]); m = /^There are (.+) and (.+)\. Every other card has something that is there only once\.$/.exec(w); return m && n(m[1], p) && n(m[2], q) && b.cards.every(x => x === c || one(mates(b, p, x, b.cards)) || one(mates(b, q, x, b.cards))); },
  cat: (w, b, c) => { const p = watchers(b)[0], cat = b.cards.find(x => x.taken); let m = /^The cat took one of two (.+)\. The other one is alone now, so (\w+) knows it\.$/.exec(w); if (m) return plural(b, p, m[1])[0] === val(b, p, c) && same(mates(b, p, c, b.cards), [cat, c]); m = /^With (the .+), (\w+) would have known at once\. The cat took one of two (.+), so the other is alone now\.$/.exec(w); return m && one(mates(b, p, cardsIn(b, m[1])[0], b.cards)) && plural(b, p, m[3])[0] === val(b, p, c) && same(mates(b, p, c, b.cards), [cat, c]); },
  thanks: (w, b, c) => { const m = /^Only (.+) tell (\w+) at once\. (?:Among these there is only one (.+)|With (the .+), (\w+) would have known it before)\.$/.exec(w); if (!m || !same(lone(b, m[2]), cardsIn(b, m[1]))) return m && false; const q = watchers(b).find(x => x !== m[2]), l = lone(b, m[2]); return m[3] ? is(b, q, c, m[3]) && one(l.filter(x => val(b, q, x) === val(b, q, c))) : m[5] === q && l.length === 2 && one(mates(b, q, cardsIn(b, m[4])[0], b.cards)); },
  first: (w, b, c) => { const m = /^With (.+), (\w+) would have known at once\. After that, only one (.+) is left: (the .+)\.$/.exec(w), q = m && watchers(b).find(x => x !== m[2]), out = m && lone(b, m[2]); return m && same(out, cardsIn(b, m[1])) && cardsIn(b, m[4])[0] === c && is(b, q, c, m[3]) && one(mates(b, q, c, b.cards.filter(x => !out.includes(x)))); },
  count: (w, b, c) => { const m = /^(\w+) fits? what (\w+) sees: (.+)\. (\w+) fits? what (\w+) sees: (.+)\. Only (the .+) is in both\.$/.exec(w); return m && cardsIn(b, m[7])[0] === c && [[1, 2, 3], [4, 5, 6]].every(([k, p, l]) => { const g = b.cards.filter(x => mates(b, m[p], x, b.cards).length === NUM[m[k].toLowerCase()]); return same(kinds(b, m[p], g), plural(b, m[p], m[l])) && g.includes(c); }); },
  now: (w, b, c) => { let m = /^With (the .+), (\w+) would have known it before (\w+) spoke\. With (the .+), that sentence was needed\.$/.exec(w); const [p, q] = [b.talk[0].who, b.talk[1].who]; if (m) return m[2] === q && m[3] === p && one(mates(b, q, cardsIn(b, m[1])[0], b.cards)) && cardsIn(b, m[4])[0] === c && !one(mates(b, q, c, b.cards)); m = /^(\w+) knew it without help, so there is only one (.+)\. With (the .+), (\w+) had to hear (\w+) first\.$/.exec(w); return m && m[1] === q && m[4] === q && m[5] === p && is(b, q, c, m[2]) && one(mates(b, q, c, b.cards)) && !one(mates(b, q, cardsIn(b, m[3])[0], b.cards)); },
  quiet: (w, b, c) => {
    const t = talk(b), sizes = t.steps.map(x => x.open.length).concat(t.open.length), q = b.talk[b.talk.length - 1].who, end = (n, st) => is(b, q, c, n) && one(mates(b, q, c, st)), final = t.steps[t.steps.length - 1].open; let m;
    if ((m = /^The silence takes out (\d+) cards: with those, somebody would have known it\. Now only one (.+) is left\.$/.exec(w))) return +m[1] === sizes[0] - sizes[1] && end(m[2], final);
    if ((m = /^Every silent minute takes cards out: first (.+?) cards?, then (.+) more\. Now only one (.+) is left\.$/.exec(w))) return [m[1]].concat(m[2].split(/, | and /)).map(x => NUM[x]).join() === sizes.slice(1, -1).map((x, i) => sizes[i] - x).join() && end(m[3], final);
    if ((m = /^(\w+) couldn’t speak, so that silence tells nothing\. (\w+) knows it from the start: there is only one (.+)\.$/.exec(w))) return b.talk[0].text.startsWith(m[1] + ' says nothing') && m[2] === q && end(m[3], b.cards);
    m = /^(\w+) couldn’t speak, so only what is said counts\. It takes out (\w+) cards?, then (\w+) more\. Now only one (.+) is left\.$/.exec(w); return m && b.talk[0].text.startsWith(m[1] + ' says nothing') && NUM[m[2]] === sizes[1] - sizes[2] && NUM[m[3]] === sizes[2] - sizes[3] && end(m[4], final);
  },
  late: (w, b, c) => { let m = /^(\w+) heard only what came after\. With all (\d+) cards still there, that means (the .+)\. Really it is (the .+)\.$/.exec(w); if (m) return +m[2] === b.cards.length && same(talk(b, { ear: m[1] }).open, cardsIn(b, m[3])) && same(talk(b).open, cardsIn(b, m[4])); m = /^What (\w+) missed still counts\. All of it together leaves (the .+)\. (\w+) thinks it is (the .+)\.$/.exec(w); return m && same(talk(b).open, cardsIn(b, m[2])) && same(talk(b, { ear: m[3] }).open, cardsIn(b, m[4])); },
  half: (w, b, c) => {
    const last = b.talk[b.talk.length - 1].who, side = p => feature(b, p) === 'top half' ? 'above' : 'below'; let m;
    if ((m = /^Only (.+) look like no other digit from (above|below)\. Among these, (\d) is the one (\w+) needed help with\.$/.exec(w))) { const p = b.talk[0].who; return side(p) === m[2] && same(lone(b, p), cardsIn(b, m[1])) && m[3] === c.words && m[4] === last && !one(mates(b, last, c, b.cards)) && lone(b, p).every(x => x === c || one(mates(b, last, x, b.cards)) || mates(b, last, x, lone(b, p)).length > 1); }
    if ((m = /^From (above|below), only (.+) looks? like no other digit\. Without (?:them|it), (\w+) knows the (\d) from (above|below)\.$/.exec(w))) { const p = b.talk[0].who, out = lone(b, p); return side(p) === m[1] && same(out, cardsIn(b, m[2])) && m[3] === last && m[4] === c.words && side(last) === m[5] && one(mates(b, last, c, b.cards.filter(x => !out.includes(x)))); }
    m = /^After the last “I don’t know it”, (.+) are left\. Now only the (\d) looks like that from (above|below)\.$/.exec(w); const t = talk(b), st = t.steps[t.steps.length - 1].open; return m && same(st, cardsIn(b, m[1])) && m[2] === c.words && side(last) === m[3] && one(mates(b, last, c, st));
  },
  maybe: (w, b, c) => { const m = /^(\w+) doesn’t know it, and (one|none) of \1’s cards is an? (\w+)(?: one)?\. That leaves (.+), with only one (.+) among them\.$/.exec(w); if (!m) return null; const p = b.talk[0].who, q = b.talk[1].who, st = talk(b).steps[1].open, has = x => mates(b, p, x, b.cards).some(y => y.words.split(' ').includes(m[3])); return m[1] === p && (m[2] === 'none') === /can’t/.test(b.talk[0].text) && b.talk[0].text.includes(m[3]) && same(kinds(b, p, st), plural(b, p, m[4])) && is(b, q, c, m[5]) && one(mates(b, q, c, st)) && b.cards.every(x => st.includes(x) === (mates(b, p, x, b.cards).length > 1 && has(x) === (m[2] === 'one'))); },      // the kinds that are named are exactly the ones that are left, for exactly the reason that is given
  voices: (w, b, c) => { const m = /^If (\w+) spoke first, no card would fit\. So (\w+) did, and then only (the .+) is left\.$/.exec(w), names = watchers(b), at = x => talk(b, { swap: names.indexOf(x) === 1 }).open; return m && at(m[1]).length === 0 && same(at(m[2]), cardsIn(b, m[3])) && cardsIn(b, m[3])[0] === c; },
  sure: (w, b, c) => {
    const p = b.talk[0].who, q = b.talk[1].who, t = talk(b), s1 = t.steps[1].open; let m;
    if ((m = /^(\w+)’s (\w+) never comes with an? (\w+) that is there only once\. That leaves (.+), with only one (.+) among them\.$/.exec(w))) return m[1] === p && feature(b, p) === m[2] && feature(b, q) === m[3] && same(kinds(b, p, s1), plural(b, p, m[4])) && is(b, q, c, m[5]) && one(mates(b, q, c, s1)) && s1.every(x => mates(b, p, x, b.cards).every(y => !one(mates(b, q, y, b.cards))));
    const s2 = t.steps[2].open, a = n => is(b, p, c, n) && one(mates(b, p, c, s2)); if ((m = /^“I’m sure” leaves only (.+)\. “Now I know it” leaves (.+)\. Only one is an? (.+)\.$/.exec(w))) return same(kinds(b, p, s1), plural(b, p, m[1])) && same(s2, cardsIn(b, m[2])) && a(m[3]);
    m = /^“I’m sure” leaves (\d+) cards, “now I know it” leaves (\d+)\. Of these, only one is an? (.+)\.$/.exec(w); return m && +m[1] === s1.length && +m[2] === s2.length && a(m[3]);
  },
  still: (w, b, c) => { const m = /^Every sentence takes cards out: (.+), then (\d+) are left\. Of these, only one is an? (.+)\.$/.exec(w), t = talk(b), last = b.talk[b.talk.length - 1].who, st = t.steps[t.steps.length - 1].open; return m && m[1].split(', ').concat(m[2]).join() === t.steps.map(x => x.open.length).join() && is(b, last, c, m[3]) && one(mates(b, last, c, st)); },
  tea: (w, b, c) => { let m = /^For (\w+) there were only two sentences, the first and the last\. They lead to (the .+)\. Really it is (the .+)\.$/.exec(w); if (m) return same(talk(b, { ear: m[1] }).open, cardsIn(b, m[2])) && same(talk(b).open, cardsIn(b, m[3])) && talk(b, { ear: m[1] }).steps.filter((x, i) => x.heard && b.talk[i].who).length === 2; m = /^All four sentences count, also the two that (\w+) missed\. They lead to (the .+); (\w+) thinks of (the .+)\.$/.exec(w); return m && b.talk.filter(s => s.who).length === 4 && same(talk(b).open, cardsIn(b, m[2])) && same(talk(b, { ear: m[3] }).open, cardsIn(b, m[4])); },
  if: (w, b, c) => { const m = /^Only (.+) fit the “if”\. With (.+), (\w+) (couldn’t|would) have known it all along\. So it is (.+)\.$/.exec(w); if (!m) return null; const q = b.talk[1].who, S = talk(b).steps[1].open, l = cardsIn(b, m[1]), o = m[2] === 'the others' ? S.filter(x => x !== c) : cardsIn(b, m[2]); return m[3] === q && same(l, S) && same(o, S.filter(x => x !== c)) && cardsIn(b, m[5])[0] === c && o.every(x => one(mates(b, q, x, b.cards)) === (m[4] === 'would')); }
};
WHY.trio = (w, b, c) => { const m = /^After (\w+), (\d+) cards are left\. With (the .+), (\w+) would have known it before\. So it is (the .+)\.$/.exec(w); if (!m) return WHY.still(w, b, c); const n = b.talk.length, st = talk(b).steps[n - 1].open, x = cardsIn(b, m[3])[0], q = b.talk[n - 1].who; return m[1] === b.talk[n - 2].who && +m[2] === st.length && m[4] === q && one(mates(b, q, x, b.cards)) && st.includes(x) && lone(b, q, st).length === 2 && cardsIn(b, m[5])[0] === c; };
/** The line after a right answer. */
function won(b, say, c) { let m; if ((m = /^That is what (\w+) thinks\. Really it is (the .+)\.$/.exec(say))) return same(talk(b, { ear: m[1] }).open, [c]) && same(talk(b).open, cardsIn(b, m[2])); if ((m = /^That is the one\. (\w+) thinks it is (the .+)\.$/.exec(say))) return same(talk(b).open, [c]) && same(talk(b, { ear: m[1] }).open, cardsIn(b, m[2])); if ((m = /^So (\w+) spoke first\. No other card fits\.$/.exec(say))) return same(talk(b, { swap: watchers(b).indexOf(m[1]) === 1 }).open, [c]) && !talk(b, { swap: watchers(b).indexOf(m[1]) !== 1 }).open.length; if (say === 'Its partner is gone, so this one is alone.') return b.cards.some(x => x.taken && mates(b, b.talk[0].who || watchers(b)[0], x, b.cards).includes(c)); return ['Every sentence fits. Only this card is left.', 'That fits, and no other card does.'].includes(say); }

/* ---------- people who don't think: a list of cards, one of which they tap ---------- */
const fullest = (b, k) => { const n = c => b.cards.filter(x => x.at[k] === c.at[k]).length, top = Math.max(...b.cards.map(n)); return b.cards.filter(c => n(c) === top); };
const cardsOf = b => b.cards.filter(c => !c.taken), speaks = b => b.talk.filter(s => s.who || s.hidden).map(s => s.who).filter(Boolean), lastWho = b => speaks(b).slice(-1)[0] || watchers(b)[0], firstWho = b => speaks(b)[0] || watchers(b)[0];
const DUMB = {
  'any card': cardsOf, 'the first card': b => [cardsOf(b)[0]], 'the last card': b => cardsOf(b).slice(-1), 'the card in the middle': b => [cardsOf(b)[cardsOf(b).length >> 1]],
  'alone for the last one who speaks': b => lone(b, person(b, lastWho(b)).sees === 'whole card' ? watchers(b)[1] || watchers(b)[0] : lastWho(b)), 'alone for the first one who speaks': b => lone(b, person(b, firstWho(b)).sees === 'whole card' ? watchers(b)[0] : firstWho(b)), 'alone in any way': b => cardsOf(b).filter(c => watchers(b).some(p => one(mates(b, p, c, b.cards)))), 'alone in no way': b => cardsOf(b).filter(c => watchers(b).every(p => !one(mates(b, p, c, b.cards)))),
  'from the fullest row': b => fullest(b, 0).filter(c => !c.taken), 'from the fullest column': b => fullest(b, 1).filter(c => !c.taken), 'fullest row, fullest column': b => { const l = fullest(b, 0).filter(c => fullest(b, 1).includes(c)); return l.length ? l : fullest(b, 0); },
  'after the first sentence, any card': b => { const t = talk(b); return t.steps[1] ? t.steps[1].open : t.open; }, 'after everything but the last sentence, any card': b => { const t = talk(b); return t.steps[t.steps.length - 1].open; }, 'every sentence for itself': b => solve(b, { deaf: true, now: true }), 'the first sentence skipped': b => { const i = b.talk.findIndex(s => s.who || s.hidden || /Minute/.test(s.text)); return b.talk.filter(s => s.who || s.hidden || /Minute/.test(s.text)).length > 1 ? solve(b, { skip: i, now: true }) : []; },
  'alone for nobody, with the fewest partners': b => { const l = cardsOf(b).filter(c => watchers(b).every(p => !one(mates(b, p, c, b.cards)))), n = c => watchers(b).reduce((s, p) => s + mates(b, p, c, b.cards).length, 0), least = Math.min(...l.map(n)); return l.filter(c => n(c) === least).slice(0, 1); },
  'who sees what mixed up': b => { const [p, q] = watchers(b); if (!q) return []; const s = person(b, p).sees, e = Object.assign({}, b, { people: b.people.map(x => x.name === p ? { name: p, sees: person(b, q).sees } : x.name === q ? { name: q, sees: s } : x) }); return solve(e); }
};
const ALT = { 'now = at this moment': { now: true }, 'nobody listens to the others': { deaf: true }, 'counted after the other one': { after: true }, 'sure even after the first half was heard': { twoSteps: true }, '“if” from somebody who knows anyway': { loose: true }, 'before = before anybody spoke': { start: true }, 'only the second half of “I don’t know it. But …”': { half: true }, 'silence one after the other': { inTurn: 1 }, 'silence one after the other, turned round': { inTurn: -1 } };

/* ---------- go ---------- */
for (const name of [...Object.keys(P.script), 'controls']) {
  const it = TR.scripted('knows', name); ok(it, name); const bad = TR.lint(it); ok(!bad.length, name + ': ' + bad.join('; ')); ok(TR.same(TR.remake(it.recipe), it), name + ' rebuilds'); const b = read(it), s = solve(b); ok(s.length === 1 && s[0].id === it.answer, name + ': second solver');
  let w = P.start(it); for (const g of it.guide || []) if (g.at !== 'main') { ok((P.plate(it, w, BOX) + P.tools(it, w, { w: 336, h: 56 })).includes(`data-do="${g.at}"`), name + ': the guide points at nothing: ' + g.at); w = P.tap(it, w, g.at); } if (it.guide) ok(P.judge(it, P.value(it, w)).right, name + ': the guide leads to the answer');
}
ok(P.script.first_thanks.once === 'now' && /not before/.test(P.how), 'what “now” means is said'); { const need = new Set(); for (const i of P.ideas) for (let l = i.lv[0]; l <= i.lv[1]; l++) for (let s = 1; s <= Math.min(SEEDS, 25); s++) { const it = TR.make('knows', i.id, l, s * 11); if (it && solve(read(it), { now: true }).length !== 1) { need.add(i.id); ok(P.script['first_' + i.id] && P.script['first_' + i.id].when(it), it.recipe + ': “now” decides here, and nobody has been told'); } else if (it && P.script['first_' + i.id]) ok(!P.script['first_' + i.id].when(it), it.recipe + ': “now” does not decide here'); } ok(need.size > 3, 'ideas in which “now” decides: ' + [...need]); }
ok(P.how.length <= 420 && P.levels.length === 6 && P.levels.every(x => x.length <= 24), 'how and level names');
for (let l = 1; l <= 12; l++) ok(TR.ideasFor('knows', l).filter(i => !i.law).length >= 2, 'two ideas without a law on level ' + l);
ok(P.ideas.length >= 10, 'ten ideas');
{ // taps: choose, lay down, up again, from the keyboard
  const it = TR.make('knows', 'first', 4, 5), t = (...l) => l.reduce((w, id) => P.tap(it, w, id), P.start(it)), w0 = P.start(it);
  ok(t('c1').pick === 1 && t('c1', 'c1').pick === null && t('c1', 'c2').pick === 2, 'choose'); ok(TR.same(t('lay1', 'c1', 'c2').down, [1, 2]) && TR.same(t('lay1', 'c1', 'c2', 'c1').down, [2]) && t('c1', 'lay1', 'c1').pick === null, 'lay down'); ok(TR.same(t('lay1', 'c1', 'lay0', 'c1'), Object.assign(P.start(it), { pick: 1 })), 'a chosen card stands up'); ok(t('lay1', 'c1', 'up').down.length === 0 && P.tap(it, w0, 'up') === w0 && P.tap(it, w0, 'c99') === w0 && P.tap(it, w0, 'lay0') === w0, 'nothing happened: the same work'); ok(t('right').pick === 0 && t('right', 'right').pick !== 0, 'arrows');
  const r = P.run(it, it.trap.answer, t('lay1', 'c0')); ok(r.work.gone.includes(it.trap.answer) && r.work.pick === null && P.tap(it, r.work, 'c' + it.trap.answer) === r.work && !P.main(it, r.work).ready, 'the tapped card is out after a miss');
}
const S = { rival: {}, dumb: {}, dumbBy: {}, pairs: Array(6).fill(0), pic: [], fixed: [], place: [], said: 0, times: [], n: 0, trap: 0, late: 0, luck: [], left: {}, iff: [0, 0] }, learn = {};
for (const i of P.ideas) for (let l = i.lv[0]; l <= i.lv[1]; l++) {
  const looks = new Set(), feat = {}, spot = {}; let n = 0, traps = 0, turned = 0, cards = 0; const pair = (l - 1) >> 1;
  for (let s = 1; s <= SEEDS; s++) {
    const cpu = process.cpuUsage(), t0 = performance.now(), it = TR.make('knows', i.id, l, s * 7), wall = performance.now() - t0, used = process.cpuUsage(cpu); S.times.push(Math.min(wall, (used.user + used.system) / 1000));
    if (!ok(it, `${i.id} ${l} ${s}: no item`)) continue; n++; S.n++; const bad = TR.lint(it); ok(!bad.length, `${it.recipe}: ${bad.join('; ')}`); ok(TR.same(TR.remake(it.recipe), it), it.recipe + ' rebuilds'); looks.add(JSON.stringify(it.data));
    const b = read(it), sols = solve(b), c = b.cards.find(x => x.id === it.answer); cards += b.cards.length; ok(b.cards.length === it.data.cards.length && new Set(b.cards.map(x => x.words)).size === b.cards.length, it.recipe + ': the cards can be read and are all different'); ok(sols.length === 1 && sols[0] === c, `${it.recipe}: the second solver finds ${sols.map(x => x.words)} instead of ${c.words}`); S.luck.push(1 / b.cards.filter(x => !x.taken).length);
    if (it.trap) { traps++; ok(P.refuted(it, it.trap.answer), it.recipe + ': the trap is refuted'); } if (it.law && it.law.turned) turned++;
    // every sentence of a talk counts
    if (i.id === 'quiet' && b.talk[0].text.includes('cake') && l > 4) { const z = solve(b, { skip: 2 }); ok(z.length !== 1 || z[0] !== c, it.recipe + ': the sentence of the one with the cake can be left out'); ok(mates(b, b.talk.at(-1).who, c, b.cards).length > 1, it.recipe + ': the answer is alone at the start'); }
    if (i.id === 'if') { const [p, q] = watchers(b)[0] === b.talk[0].who ? watchers(b) : watchers(b).slice().reverse(), size = x => mates(b, p, x, b.cards).length + mates(b, q, x, b.cards).length, least = Math.min(...b.cards.map(size)), lone_ = b.cards.filter(x => size(x) === least), guess = /all along/.test(b.talk[1].text) ? lone_ : lone_.flatMap(x => mates(b, p, x, b.cards).filter(y => y !== x)); S.iff[0]++; if (guess.includes(c)) S.iff[1]++; }
    if (b.talk.filter(x => x.who).length > 1 && !/late|tea|voices|quiet|cat/.test(i.id)) b.talk.forEach((x, k) => { if (x.who) { const z = solve(b, { skip: k }); ok(!(z.length === 1 && z[0] === c), `${it.recipe}: sentence ${k + 1} isn't needed`); } });
    // every card gets a run that ends as it should and says something true
    for (const x of b.cards) if (!x.taken) { const a = x.id, r = P.run(it, a, P.fill(it, a)), right = a === it.answer; ok(r.end === (right ? 'right' : 'breaks'), `${it.recipe} ${x.words}: ends as ${r.end}`); ok(right ? r.steps.every(q => q.ok) : r.steps.at(-1).ok === false, it.recipe + ' ' + x.words + ': last step'); ok(r.say.split(/\s+/).length <= 14, 'too long: ' + r.say); const v = right ? won(b, r.say, x) : said(b, r.say, x); ok(v, `${it.recipe} ${x.words}: ${v === false ? 'not true' : 'can not be read'}: ${r.say}`); S.said++; ok(right || P.refuted(it, a), it.recipe + ': not refuted');
      if (!right) { const up = [...r.steps.at(-1).show.matchAll(/class="([^"]*knows-card[^"]*)"[^>]*data-do="c(\d+)"/g)].filter(m => !/knows-(down|taken)/.test(m[1])).map(m => +m[2]), z = S.left[i.id] = S.left[i.id] || [0, 0]; ok(up.includes(it.answer) && !up.includes(a), `${it.recipe} ${x.words}: the right card lies down or the wrong one is up`); z[0]++; if (up.length === 1) z[1]++; } }
    const w = WHY[i.id](P.why(it), b, c); ok(w, `${it.recipe}: ${w === false ? 'not true' : 'can not be read'}: ${P.why(it)}`); S.said++; ok(P.why(it).split(/\s+/).length <= 25, 'why too long: ' + P.why(it));
    // the question is about what somebody thinks: the picture says so
    const plate = P.plate(it, P.start(it), BOX), think = /Which card does (\w+) think it is\?$/.exec(it.ask), marked = /knows-asked"><b>(\w+)<\/b>/.exec(plate); ok(think ? marked && marked[1] === think[1] && plate.includes('knows-mind') : !marked && !plate.includes('knows-mind'), it.recipe + ': the picture shows who is asked about');
    if (b.talk.some(x => x.hidden)) ok([...P.words(it, P.start(it)).matchAll(/Voice (\d):/g)].map(m => m[1]).join() === b.talk.map((_, k) => k % 2 + 1).join(), it.recipe + ': the voices for a screen reader');
    { const z = solve(b, { half: true }); ok(z.length === 1 && z[0] === c, `${it.recipe}: without “I don’t know it” ${z.length} cards fit`); }
    // other ways to read the talk
    for (const k in ALT) { const alt = ALT[k], z = solve(b, alt); S.rival[k] = S.rival[k] || { n: 0, other: 0, open: 0 }; S.rival[k].n++; if (z.length === 1 && z[0] !== c) { S.rival[k].other++; (S.rival[k].by = S.rival[k].by || {})[i.id] = (S.rival[k].by[i.id] || 0) + 1; } if (z.length > 1) S.rival[k].open++; }
    S.pairs[pair]++; for (const k in DUMB) { const z = DUMB[k](b), p = z.length ? (z.includes(c) ? 1 / z.length : 0) : 1 / cardsOf(b).length; (S.dumb[k] = S.dumb[k] || Array(6).fill(0))[pair] += p; const key = i.id + ' ' + l; (S.dumbBy[key] = S.dumbBy[key] || {})[k] = (S.dumbBy[key][k] || 0) + p; }
    const f = c.words.split(' '); for (const x of f) feat[x] = (feat[x] || 0) + 1; spot[c.at.join()] = (spot[c.at.join()] || 0) + 1;
  }
  if (l >= 5) { S.late += n; S.trap += traps; }
  const top = o => Object.entries(o).sort((a, b) => b[1] - a[1])[0], ff = top(feat), sp = top(spot); S.pic.push([looks.size / n, i.id + ' ' + l]); S.fixed.push([ff[1] / n, `${i.id} ${l} “${ff[0]}”`]); S.place.push([sp[1] / n, `${i.id} ${l} ${sp[0]}`]);
  // late: half of the questions are answered by taking every sentence for itself, because the one who came late did just that. if: both sentences are about the start
  const d = Object.entries(S.dumbBy[i.id + ' ' + l]).filter(([k]) => !(i.id === 'count' && k === 'every sentence for itself' || i.id === 'voices' && k === 'who sees what mixed up')).map(      // there it is the right way
    ([k, v]) => [v / n, k]).sort((a, b) => b[0] - a[0]);
  if (l >= 4) ok(d[0][0] <= upTo(/^(late|if)$/.test(i.id) ? 0.65 : 0.46, 2.5), `${i.id} ${l}: “${d[0][1]}” solves ${(d[0][0] * 100).toFixed(0)} %`);
  if (table) console.log(`${i.id.padEnd(7)} ${String(l).padStart(2)}  cards ${(cards / n).toFixed(1)}  different ${looks.size}/${n}  trap ${(traps / n).toFixed(2)}${i.law ? '  turned ' + (turned / n).toFixed(2) : ''}  same word ${(ff[1] / n).toFixed(2)}  same place ${(sp[1] / n).toFixed(2)}  best careless: ${d.slice(0, 3).map(x => `${x[1]} ${(x[0] * 100).toFixed(0)}`).join(', ')}`);
}
for (const k in S.dumb) for (let p = 1; p < 6; p++) if (p > 1) ok(S.dumb[k][p] / S.pairs[p] <= (SEEDS < 12 ? 0.7 : 0.4), `“${k}” solves ${(100 * S.dumb[k][p] / S.pairs[p]).toFixed(0)} % on levels ${2 * p + 1} and ${2 * p + 2}`);
for (const k in S.rival) ok(S.rival[k].other / S.rival[k].n <= 0.01, `the reading “${k}” leads to another card in ${(100 * S.rival[k].other / S.rival[k].n).toFixed(1)} %: ${JSON.stringify(S.rival[k].by)}`);
ok(S.iff[1] / S.iff[0] <= 0.4, `if: the loneliest card or its partner, without reading the “if”: ${(100 * S.iff[1] / S.iff[0]).toFixed(0)} %`); S.times.sort((a, b) => a - b); const med = S.times[S.times.length >> 1], most = S.times.at(-1); ok(med < 3 && most < 200, `speed ${med} / ${most}`);
const worst = l => l.sort((a, b) => b[0] - a[0])[0];
console.log('careless players, % right the first time, levels 1-2 … 11-12'); for (const k in S.dumb) console.log('  ' + k.padEnd(50) + S.dumb[k].map((x, p) => String(Math.round(100 * x / S.pairs[p])).padStart(4)).join(''));
console.log('other readings, % that lead to another single card / to several: ' + Object.entries(S.rival).map(([k, v]) => `${k} ${(100 * v.other / v.n).toFixed(1)} / ${(100 * v.open / v.n).toFixed(0)}`).join(' · '));
console.log(`answer from memory: a word ${worst(S.fixed).map(x => x.toFixed ? x.toFixed(2) : x).join(' ')}, a place ${worst(S.place).map(x => x.toFixed ? x.toFixed(2) : x).join(' ')} · fewest different pictures ${S.pic.sort((a, b) => a[0] - b[0])[0]} · luck ${(TR.sum(S.luck) / S.luck.length).toFixed(3)}, most ${Math.max(...S.luck).toFixed(2)} · a false scent from level 5 on ${(S.trap / S.late).toFixed(2)} · ${S.said} sentences checked · TR.make ${med.toFixed(2)} ms, slowest ${most.toFixed(0)} ms`);
console.log('after a miss only the right card is still up, % of all misses: ' + Object.entries(S.left).map(([k, v]) => `${k} ${(100 * v[1] / v[0]).toFixed(0)}`).join(' · '));
end('knows');
