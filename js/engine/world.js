/* Make a world, the engine (docs/dev/CONTRACTS-M4.md §2). A player sets rules, by hand or with the help of any chatbot; the app makes a gate (Guess my rule) and, where the Sorter knows such rules, a tray (Teach the sorter) out of each; a friend plays them from a code.
   Patterns, words and the request stand in data/worldprompt.js; the puzzles are made by the two places themselves (P.fromRule at the end of data/ideas/guess.js and teach.js). Sister of js/engine/hide.js. No DOM; the screens are in js/ui/world.js.

   A rule is a short text, as in the code: two digits for the pattern and a letter for each gap. '08bf' is “Big ones must be full. Others go in.”
   An entry is a rule in a world: { r: the rule, deal: 0 to 30, which cards it is dealt, name: '' or as TR.plainName leaves it, lost?: 1 if letters of it can't travel, note?: the chatbot's own sentence, for the maker alone }. A world is { title, rules: [entry …] }. Nothing here changes what it is given.

     TR.world.patterns()               [{ n, r: an example, says, parts, hard: 1 to 5, sorter: true if the Sorter plays it, too }]
     TR.world.say(r) · parts(r)        the app's sentence · the same in pieces: [{ t, gap? }]: the pieces with a gap are the words that can be tapped
     TR.world.words(r, gap)            what else could stand there: [{ word, look: [feature, value], r: the rule it would be, on }]. Every one of them holds up: a word that is in the way changes places
     TR.world.show(r)                  { ins, outs: up to ten cards each, goes, stays: how many of the 144 }
     TR.world.first(entry)             what a friend sees first: { cards: [{ card, y: true if it goes in }], idea: the rule the cards suggest, right: true if that is the rule, says: one line for the maker }
     TR.world.check(r, others)         { ok, what, why, r, hard, sorter }. others: the rules or entries that are there already · what: null or 'pattern' 'word' 'none' 'all' 'same' 'puzzle' · why: one sentence
     TR.world.lost(name)               true if this name can't travel as it is (another script, or nothing left)
     TR.world.entry(r, name, note)     an entry with cards dealt by chance; lost: 1 if its name was one that can't travel · again(entry): the same with other cards
     TR.world.read(text, others)       a pasted answer, or the whole chat with the request in it: { title, lost: true if the title can't travel, kept: [entry …], refused: [{ line, why, name, n: the pattern or 0, r: the rule if it is one }], at most sixty, came: how many lines were meant as rules, says: “12 came back, 7 hold up.” }
     TR.world.request(wish)            the whole text for the chatbot
     TR.world.names(world)             every name that would travel: [{ at: 'title' or the number of the rule, name, says }] · rename(world, at, text): a new world with this name, '' drops it
     TR.world.code(world), null without rules · decode(code) → { title, rules } or { why } · find(text) → the first code in any text, or null · share(world) → the text for a friend
     TR.world.sets(world)              the puzzles, in sets of up to six: [[{ i: number of the puzzle, rule: number in world.rules, no: 3 for “Rule 3”, kind: 'gate' or 'sorter' }]]
     TR.world.set(world, n, turn)      set n (from 0) ready to play: the same entries with { type, item, title, note }. turn: 0, then 1, 2 … for “Again with new cards”
     TR.world.result(world, log)       log[i] = { first, solved, skipped: 1 if it was left without an answer } of puzzle i. { over, first, of, beat: [names], lines: for the last screen } · back(world, log) → the text to send back
     TR.world.kept(S) · keep(S, entry) · drop(S, code)      worlds in the save, the newest first: { code, own: 1 if the player made it, … whatever the screens add }. The last world.kept of one's own and as many from friends */
(function () {
  'use strict';
  const TR = globalThis.TR, F = TR.worlds.figures, G = TR.places.guess.G, D = TR.worldprompt, W = TR.world = TR.world || {}, VERSION = 1, DEALS = 31, set = () => TR.params.world, text = x => x === null || x === undefined ? '' : String(x), up = s => s && s[0].toUpperCase() + s.slice(1);
  const NUM = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'], num = n => NUM[n] || String(n), list = l => l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' and ' + l[l.length - 1];

  /* ---------- a rule ---------- */
  const look = k => D.words[k], cache = new Map();
  /** The rule as it is written, with the words in the order in which the app says them; null if it is none. */
  function tidy(r) {
    const m = /^(\d\d)([a-z1-4]{0,3})$/.exec(text(r)), p = m && D.patterns[m[1] - 1]; if (!p || m[2].length !== p.gaps.length || ![...m[2]].every((k, i) => p.gaps[i].includes(k))) return null; if (!p.any) return m[0];
    const l = [...m[2]], own = p.any[0].map(i => l[i]).sort((a, b) => p.any[1].indexOf(a) - p.any[1].indexOf(b)); p.any[0].forEach((i, j) => { l[i] = own[j]; }); return m[1] + l.join('');
  }
  /** Everything about a rule: { r, p, looks, rule: for the gate, says, cards: "0110…" for the 144 cards, two: the first two words of one sort that the pattern doesn't take, or null } */
  function made(r) {
    const q = tidy(r); if (!q) return null; let x = cache.get(q); if (x) return x; const p = D.patterns[q.slice(0, 2) - 1], l = [...q.slice(2)], looks = l.map(look), rule = p.rule(...looks.map(w => [w[0], w[1]])); let two = null;
    l.forEach((a, i) => l.slice(0, i).forEach(b => { if (!two && look(a)[0] === look(b)[0] && !(a !== b && p.both && p.both.includes(a))) two = [b, a]; }));
    x = { r: q, p, looks, rule, says: G.tell(rule), cards: F.all.map(c => +G.fits(rule, c, [])).join(''), two, sorter: rule[0] === 'yes' }; if (cache.size > 2000) cache.clear(); cache.set(q, x); return x;
  }
  const own = x => typeof x === 'string' ? x : x.r, steps = h => h < 3 ? 1 : h < 4 ? 2 : h < 6 ? 3 : h < 8 ? 4 : 5;
  W.say = r => { const x = made(r); return x ? x.says : ''; };
  /* how a word looks inside a sentence; a number of figures has several forms */
  const FORM = { 1: /single ones|single|one figure/i, 2: /one or two|two or more|two figures|pairs|two/i, 3: /up to three|three or four|three figures|threes|three/i, 4: /four figures|fours|four/i };
  W.parts = function (r) {
    const x = made(r); if (!x) return []; const from = x.says.indexOf(':') + 1, cut = [...x.r.slice(2)].map((k, gap) => { const s = x.says.slice(x.rule[0] === 'least' ? from : 0), m = (FORM[k] || new RegExp(look(k)[2] + 's?', 'i')).exec(s); return { gap, a: m.index + x.says.length - s.length, n: m[0].length }; }).sort((a, b) => a.a - b.a), out = []; let at = 0;
    for (const c of cut) { if (c.a > at) out.push({ t: x.says.slice(at, c.a) }); out.push({ t: x.says.slice(c.a, c.a + c.n), gap: c.gap }); at = c.a + c.n; } if (at < x.says.length) out.push({ t: x.says.slice(at) }); return out;
  };
  W.patterns = () => D.patterns.map((p, i) => { const r = tidy(String(i + 1).padStart(2, '0') + p.eg), x = made(r); return { n: i + 1, r, says: x.says, parts: W.parts(r), hard: steps(p.hard), sorter: x.sorter }; });
  W.words = function (r, gap) {
    const x = made(r), g = x && x.p.gaps[gap]; if (!g) return []; const l = [...x.r.slice(2)], old = l[gap];
    return [...g].map(k => { const n = l.slice(); n[gap] = k; const i = n.findIndex((o, j) => j !== gap && look(o)[0] === look(k)[0] && (o === k || !(x.p.both || '').includes(k))); if (i >= 0) n[i] = old; const q = made(x.r.slice(0, 2) + n.join('')); return { word: look(k)[2], look: look(k).slice(0, 2), r: q && !q.two ? q.r : x.r, on: k === old }; });
  };

  /* ---------- ten that go in, ten that stay out ---------- */
  const apart = (a, b) => a.reduce((n, v, f) => n + (v !== b[f]), 0), READ = F.all.filter(c => c[2] !== 1);      // nobody can tell medium from big when a card stands alone
  /** As different from each other as possible. Of those that stay out, the ones come first that just miss. */
  function ten(from, near) {
    const out = [], left = from.slice(), miss = c => near ? Math.min(...near.map(a => apart(a, c))) : 0; const cost = new Map(left.map(c => [c, miss(c) * 1.5 + c[3] * 0.1]));
    while (out.length < 10 && left.length) { let b = 0, top = -99; left.forEach((c, i) => { const s = Math.min(4, ...out.map(o => apart(o, c))) + (out.length ? out.reduce((n, o) => n + apart(o, c), 0) / out.length : 0) - cost.get(c); if (s > top + 1e-9) { top = s; b = i; } }); out.push(left.splice(b, 1)[0]); } return out;
  }
  W.show = function (r) { const x = made(r); if (!x) return null; const y = c => x.cards[F.all.indexOf(c)] === '1', ins = READ.filter(y), outs = READ.filter(c => !y(c)), goes = [...x.cards].filter(c => c === '1').length; return { ins: ten(ins), outs: ten(outs, ins), goes, stays: F.all.length - goes }; };

  /* ---------- what holds up ---------- */
  const SORT = k => D.sorts[look(k)[0]];
  W.check = function (r, others) {
    const p = D.patterns[+text(r).slice(0, 2) - 1], x = made(r), no = (what, why) => ({ ok: false, what, why, r: x ? x.r : null, hard: x ? steps(x.p.hard) : 0, sorter: !!x && x.sorter }); if (!p) return no('pattern', 'There is no such pattern.'); if (!x) return no('word', 'These words don’t fit into this pattern.');
    const [a, b] = (x.two || []).map(k => look(k)[2]), f = x.two && look(x.two[0])[0], both = a && (a === b ? `“${up(a)}” stands there twice.` : f === 3 ? `No card has ${a} and ${b} figures at once.` : f ? `Nothing is ${a} and ${b} at once.` : `Nothing is a ${a} and a ${b} at once.`); if (!x.cards.includes('1')) return no('none', 'No card goes in. ' + (both || '')); if (!x.cards.includes('0')) return no('all', 'Every card goes in. ' + (both || ''));
    if (x.two) return no('puzzle', a === b ? `I can’t make a puzzle of this: “${a}” stands there twice.` : `I can’t make a puzzle of this: ${a} and ${b} are both ${SORT(x.two[0])[1]}.`);
    const i = (others || []).findIndex(o => { const y = made(own(o)); return y && y.cards === x.cards; }); if (i >= 0) return no('same', `The same as ${others[i].name ? `“${others[i].name}”` : 'rule ' + (i + 1)}.`);
    return { ok: true, what: null, why: '', r: x.r, hard: steps(x.p.hard), sorter: x.sorter };
  };
  /** A name as it may travel. Too long: as many whole words as fit. */
  const vanish = c => !TR.plainName(c, 1);
  /** True if a name can't travel as it was typed: nothing of it is left, or letters of another script are missing. */
  W.lost = t => { const s = text(t).slice(0, 300).trim(); return !!s && (!TR.plainName(s, 300) || [...new Set(s.match(/\p{L}/gu) || [])].some(vanish)); };
  const named = t => { const n = TR.plainName(t, 300), most = set().name_most, i = n.lastIndexOf(' ', most); return n.length <= most ? n : TR.plainName(i > 5 ? n.slice(0, i) : n, most); };
  const dealt = (r, name, note, deal) => { const e = { r: tidy(r) || text(r), deal: deal % DEALS, name: named(name) }; if (W.lost(name)) e.lost = 1; if (note) e.note = plain(note, set().note_most); return e; };
  W.entry = (r, name, note) => dealt(r, name, note, Math.floor(Math.random() * DEALS)); W.again = e => Object.assign({}, e, { deal: (e.deal + 1) % DEALS });

  /* ---------- the puzzles ---------- */
  const EASY = 2;      // up to this pattern.hard a friend gets a card more than it takes
  /** The gate of a rule. The same entry and turn give the same gate on every device. */
  function gate(e, turn) {
    const x = made(e.r), part = x && !x.two && TR.places.guess.fromRule(x.rule, `${x.r}.${e.deal}.${turn || 0}`, x.p.hard <= EASY ? 1 : 0); if (!part) return null; const d = part.data;
    if (e.name) { const n = `“${e.name}”`, w = `${n}. ${d.win}`, y = `${n}: ${d.why}`; d.win = w.length > 68 ? n + '.' : w; d.why = y.split(/\s+/).length > 25 ? `${n}: ${x.says}` : y; } return part;
  }
  const tray = (e, turn) => { const x = made(e.r); return x && !x.two && x.sorter ? TR.places.teach.fromRule(x.rule.slice(1), `${x.r}.${e.deal}.${turn || 0}`) : null; };
  W.first = function (e) {
    const part = gate(e, 0); if (!part) return null; const d = part.data, right = d.k === d.narrow, idea = G.tell(d.list[d.narrow]), told = G.play(d.list[d.k], d.given);
    return { cards: d.given.map((card, i) => ({ card, y: told[i] })), idea, right, says: right ? 'At first it looks like just what it is. That can be a trap, too.' : `At first it looks like “${idea}”` };
  };
  /** Which puzzle comes when. The rules are dealt to the sets like cards, so that every set goes from an easy rule to a nasty one. The gate of a rule comes before its tray, with something else between them where that is possible; a tray can wait for the next set. Two rules of a set that the Sorter knows: at least two trays in it. */
  /** How many rules for the Sorter, other rules and trays each set gets: [[a, p, t] …]. A set with two rules for the Sorter has two trays or more; a tray never comes before its rule; as even as that allows, and what is left over goes to the first ones, where most friends still are. */
  const plans = new Map();
  function plan(A, P) {
    const key = A + ' ' + P; if (plans.has(key)) return plans.get(key); const all = 2 * A + P, of = Math.ceil(all / set().set), size = Array.from({ length: of }, (_, s) => Math.floor(all / of) + (s < all % of ? 1 : 0)), even = A / of; let best = null, top = 1e9;
    (function go(s, a, t, cost, l) {      // a, t: rules for the Sorter and trays that are placed already
      if (cost >= top) return; if (s === of) { if (a === A && t === A) { top = cost; best = l; } return; }
      for (let x = 0; x <= Math.min(size[s], A - a); x++) for (let y = 0; y <= Math.min(size[s] - x, a + x - t); y++) { if (x > 1 && y < 2 || size[s] - x - y > P) continue; go(s + 1, a + x, t + y, cost + (y - even) ** 2 + (x - even) ** 2 / 2 + (a + x - t - y) / 4 + (x + y) * s / 100, l.concat([[x, size[s] - x - y, y]])); }
    })(0, 0, 0, 0, []); plans.set(key, best); return best;
  }
  W.sets = function (world) {
    const l = world.rules.map((e, i) => ({ i, x: made(e.r) })).filter(q => q.x && !q.x.two), easy = (a, b) => a.x.p.hard - b.x.p.hard || a.i - b.i, two = [true, false].map(k => l.filter(q => q.x.sorter === k).sort(easy)); if (!l.length) return []; const P = plan(two[0].length, two[1].length), hands = P.map(() => []), out = []; let wait = [], n = 0, no = 0;
    two.forEach((q, k) => { const room = P.map(p => p[k]); for (let s = k ? P.length - 1 : 0; q.length; s = (s + (k ? P.length - 1 : 1)) % P.length) if (room[s]) { room[s]--; hands[s].push(q.shift()); } });      // like cards, the ones from the front and the others from the back
    for (let s = 0; s < P.length; s++) {
      const gates = hands[s], size = gates.length + P[s][2], trays = () => wait.concat(gates.filter(q => q.x.sorter));
      gates.sort(easy); const own = trays(), here = own.slice(0, size - gates.length), piece = gates.map(q => ({ q, kind: 'gate' })).concat(here.map(q => ({ q, kind: 'sorter' }))); let best = null, top = -99;
      for (const o of orders(piece)) {      // at most 720
        let v = 0, g = 0; for (let i = 0; i < o.length && v > -99; i++) { if (o[i].kind === 'gate') { if (o[i].q !== gates[g++]) v = -99; } else { const j = o.findIndex(p => p.kind === 'gate' && p.q === o[i].q); if (j > i) v = -99; else if (j === i - 1 && j >= 0) v -= 5; } if (i && o[i].kind === o[i - 1].kind) v -= 1; }
        if (v > top) { top = v; best = o; }
      }
      wait = own.slice(here.length); out.push(best.map(({ q, kind }) => { if (kind === 'gate') q.no = ++no; return { i: n++, rule: q.i, no: q.no, kind }; }));
    } return out;
  };
  const TYPE = { gate: 'guess.figures', sorter: 'teach.figures' };
  W.set = function (world, n, turn) {
    const s = W.sets(world)[n]; return !s ? [] : s.map((q, k) => {
      const e = world.rules[q.rule], part = q.kind === 'gate' ? gate(e, turn) : tray(e, turn); if (!part) return null; const name = e.name ? `“${e.name}”` : '';
      return Object.assign({}, q, { type: TYPE[q.kind], item: TR.custom(TYPE[q.kind], part, 'world'), title: q.kind === 'sorter' && name || (world.rules.length > 1 ? `Rule ${q.no} of ${world.rules.length}` : 'A rule from a friend'), note: `${k + 1} of ${s.length}` });
    }).filter(Boolean);
  };

  /* ---------- a pasted answer ---------- */
  const CUT = /[<>&"`\\{}[\]|=\u0000-\u001f\u007f-\u009f\u00ad\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff\ufff9-\uffff\ud800-\udfff]/g;
  /** Plain words for the screen: no sign that could be markup, one line, at most so long. */
  const plain = (t, most) => { const s = text(t).slice(0, 600).replace(CUT, ' ').split(' ').filter(Boolean).join(' '); return s.length > most ? s.slice(0, most - 1).trimEnd() + '…' : s; };
  /* every word that is read, with its letter; words that say nothing; for each pattern the words of its own sentence, so that “big must be full” is read like “big, full”; and which of A, B, C and N stands in which gap */
  const SAME = new Map(), IDLE = new Set(D.filler.split(' ')), OWN = D.patterns.map(p => new Set(p.ask.toLowerCase().split(/[^a-z]/))), TAGS = D.patterns.map(p => [...new Set(p.ask.match(/\b[ABCN]\b/g) || [])]);
  for (const k in D.words) for (const w of [D.words[k][2], ...D.words[k][3].split(' ')].concat(D.words[k][0] === 3 ? k : [])) { SAME.set(w, k); SAME.set(w + 's', k); }
  /** The words of a line → letters: { l } or { why } */
  function letters(cell, p, n) {
    const g = p.gaps, tagged = [...cell.matchAll(/\b([ABCN]) ?[=:] ?([A-Za-z0-9]{1,20})/g)], s = tagged.length === g.length && g.length ? TAGS[n - 1].map(x => (tagged.find(m => m[1] === x) || [])[2] || '').join(' ') : cell;      // “B = full, A = big”
    const l = [], t = s.toLowerCase().split(/[^\p{L}\p{N}]/u).filter(Boolean); if (t.length > 24) return { why: 'I can’t read these words.' };
    for (const w of t) { const k = IDLE.has(w) ? null : SAME.get(w); if (k) l.push(k); else if (IDLE.has(w) || OWN[n - 1].has(w) || !g.length) continue; else return { why: w === 'medium' ? 'Medium is hard to tell from big on a small card. Take small or big.' : `I don’t know the word “${plain(w, 20)}”.` }; }
    if (l.length !== g.length) return { why: g.length ? `Pattern ${n} needs ${num(g.length)} ${g.length > 1 ? 'words' : 'word'}. I found ${l.length ? num(l.length) : 'none'}.` : `Pattern ${n} takes no words.` };
    if (l.every((k, i) => g[i].includes(k))) return { l }; const ways = new Set(orders(l).filter(q => q.every((k, i) => g[i].includes(k))).map(q => q.join(''))); if (ways.size === 1) return { l: [...[...ways][0]] };      // “circle, three” where the number comes first
    return { why: `“${up(look(l.find((k, i) => !g[i].includes(k)))[2])}” doesn’t fit into pattern ${n}.` };
  }
  const orders = l => l.length < 2 ? [l] : l.flatMap((x, i) => orders(l.filter((_, j) => j !== i)).map(q => [x].concat(q)));
  /** A line without the signs of a list in front of it. */
  function bare(line) { let s = line.replace(/[*`_~#]/g, ' ').trim(); for (let i = 0; i < 4; i++) { const m = /^(?:[-•–—·>+]|\d{1,3}[.):])\s/.exec(s); if (!m) break; s = s.slice(m[0].length).trim(); } return s; }
  const RULED = /^[\s:|=\-–—]*$/, HEAD = /number|pattern|words/i;
  W.read = function (answer, others) {
    const P = set(), t = text(answer), out = { title: '', lost: false, kept: [], refused: [], came: 0, says: '' }, title = t => { out.title = named(t); out.lost = W.lost(t); }, all = (others || []).slice(), full = P.rules_most, no = (c, why, n, r) => { if (out.refused.length < 5 * full) out.refused.push({ line: plain(c.filter(Boolean).join(' · '), 60), why, name: plain(c[0], P.name_most), n: n || 0, r: r || null }); };
    if (t.length > P.reply_most) { out.says = 'This text is too long. Paste only the lines with the rules.'; return out; } const asked = t.includes(D.first) && t.includes(D.last), from = asked ? t.lastIndexOf(D.last) + D.last.length : 0;      // the whole chat was copied: only what comes after the request is an answer
    for (const raw of t.slice(from).replace(/[\u00ad\u200b-\u200d\u2060\ufeff]/g, '').replace(/[｜│¦]/g, '|').split(/[\n\r\u2028\u2029]/)) {
      if (!raw.includes('|')) { const m = !out.title && raw.length <= P.line_most && /^title\s?:(.*)$/i.exec(bare(raw)); if (m) title(m[1]); continue; } if (RULED.test(raw)) continue; const long = raw.length > P.line_most; let s = bare(long ? raw.slice(0, P.line_most) : raw); if (s[0] === '|') s = bare(s.slice(1));
      let c = s.split('|').map(x => x.trim()); if (c.length > 3 && !c[c.length - 1]) c.pop(); if (c.length === 2 && /^(title|world|name)$/i.test(c[0]) && !out.title) { title(c[1]); continue; } if (c.length > 3 && !c[1] && /^\D{0,12}\d{1,3}$/.test(c[2])) c.splice(1, 1); if (c.length < 3) continue;      // “Name || 1 | full”
      if (c.length > 4 && /^\d{1,3}$/.test(c[0]) && /\d/.test(c[2])) c = c.slice(1); else if (/^\d{1,3}$/.test(c[0]) && !/\d/.test(c[1])) c = [c[1], c[0]].concat(c.slice(2)); if (!/\d/.test(c[1]) && HEAD.test(c[1] + ' ' + c[2])) continue;      // a column of numbers in front, the number of the pattern in front, the heading of a table
      out.came++; if (long) { no(c, 'This line is too long.'); continue; } if (all.length >= full) { no(c, `A world holds ${full} rules.`); continue; }
      const m = /\d{1,4}/.exec(c[1]), n = m && +m[0], p = n && D.patterns[n - 1]; if (!p) { no(c, m ? `There is no pattern ${n}.` : 'I can’t find the number of a pattern.'); continue; }
      const w = letters(c[2], p, n); if (w.why) { no(c, w.why, n); continue; } const r = String(n).padStart(2, '0') + w.l.join(''), q = W.check(r, all); if (!q.ok) { no(c, q.why, n, q.r); continue; }
      const e = dealt(q.r, c[0], c.slice(3).join(' '), TR.hash(q.r + c[0])); all.push(e); out.kept.push(e);
    }
    const a = out.came, k = out.kept.length; out.says = !a ? asked ? 'This is the request itself. Paste what the chatbot answered.' : 'I found no rule in this text. A rule is a line with | between its parts.' : a === 1 ? `1 came back, and it ${k ? 'holds' : 'doesn’t hold'} up.` : k === a ? `${a} came back, and all of them hold up.` : `${a} came back, ${k ? `${k} ${k === 1 ? 'holds' : 'hold'} up` : 'and none of them holds up'}.`; return out;
  };
  W.request = wish => D.request(plain(wish, set().line_most), set().rules_most, set().name_most);

  /* ---------- names ---------- */
  W.names = world => [{ at: 'title', name: world.title || '', says: 'The name of your world' }].concat(world.rules.map((e, i) => ({ at: i, name: e.name || '', says: W.say(e.r) })));
  W.rename = function (world, at, name) { const n = named(name); return at === 'title' ? Object.assign({}, world, { title: n }) : Object.assign({}, world, { rules: world.rules.map((e, i) => { if (i !== at) return e; const x = Object.assign({}, e, { name: n }); delete x.lost; return x; }) }); };

  /* ---------- the code ---------- */
  const SIGNS = '0123456789ABCDEFGHKMNPQRSTUVWXY', LETTERS = '0123456789cstderflb', BROKEN = 'This code isn’t complete.', OTHER = 'This world needs another version of the app.', FOOT = 'Made by the Chimera community';
  /** Two signs over all rules, not over the names: the plain sum and the sum by places, both modulo 31. So no changed sign passes, nor do two that changed places. */
  function seal(l) { const v = [VERSION].concat(...l.map(e => [...e.r].map(k => LETTERS.indexOf(k)).concat(e.deal))); return SIGNS[v.reduce((s, x) => s + x + 1, 0) % 31] + SIGNS[v.reduce((s, x, i) => s + (x + 1) * (i % 30 + 1), 0) % 31]; }
  const worn = n => n.replace(/ /g, '-'), name = t => named(t.replace(/[-_]/g, ' '));      // a space travels as “-”: between two “_” some chats set the words in italics and drop the signs
  /** The names of the rules travel with every letter thirteen places further on: the message with the code stands in the chat, and a friend shouldn't read there what the gate wants. The title stays as it is. */
  const veil = t => t.replace(/[a-z]/gi, c => String.fromCharCode((c.charCodeAt(0) - (c < 'a' ? 65 : 97) + 13) % 26 + (c < 'a' ? 65 : 97)));
  W.code = function (world) {
    const l = world.rules.map(e => Object.assign({}, e, { r: tidy(e.r), deal: ((e.deal || 0) % DEALS + DEALS) % DEALS, name: named(e.name) })); if (!l.length || l.length > set().rules_most || l.some(e => !e.r)) return null;
    const c = `w${VERSION}.${worn(named(world.title)) || '-'}.${l.map(e => e.r + SIGNS[e.deal] + (e.name ? '-' + veil(worn(e.name)) : '')).join('.')}.ok${seal(l)}`; return c.length > set().code_most ? null : c;
  };
  const RULE = /^(\d\d)([a-z0-9]{0,3}?)([a-z0-9])(?:-([a-z0-9_-]*))?$/i;
  W.decode = function (code) {
    const s = text(code).slice(0, set().code_most + 9).split('.'), v = /^w(\d{1,2})$/i.exec(s[0]), end = s.findIndex((x, i) => i > 1 && /^ok[0-9a-z]{2}$/i.test(x)); if (!v || end < 0 || end !== s.length - 1) return { why: BROKEN }; if (+v[1] !== VERSION) return { why: OTHER };
    const l = s.slice(2, end).map(x => { const m = RULE.exec(x); return m && { r: m[1] + m[2].toLowerCase(), deal: SIGNS.indexOf(m[3].toUpperCase()), name: m[4] ? name(veil(m[4])) : '' }; }); if (!l.length || l.some(e => !e || e.deal < 0 || !/^\d\d[cstderflb1-4]*$/.test(e.r)) || seal(l) !== s[end].slice(2).toUpperCase()) return { why: BROKEN };
    if (l.length > set().rules_most || l.some((e, i) => tidy(e.r) !== e.r || !W.check(e.r, l.slice(0, i)).ok)) return { why: OTHER }; return { title: s[1] === '-' ? '' : name(s[1]), rules: l };
  };
  /** The first world in a pasted text, written as code() writes it. If there is only a broken one: that one, so that decode() can say what is wrong. */
  W.find = function (t) {
    t = text(t).slice(0, 2e5).replace(/[\u00ad\u200b-\u200f\u2060\ufeff]/g, '').replace(/[\u2010-\u2015\u2212]/g, '-').replace(/\s{0,9}\.\s{1,9}/g, '.').split(FOOT).join(' '); let first = null;      // what a messenger, a keyboard or a field without line breaks may have done to it
    let tries = 0; for (const m of t.matchAll(/w\d{1,2}\.[a-z0-9_-]{1,60}\.[a-z0-9]/gi)) {
      if (m.index && /[a-z0-9]/i.test(t[m.index - 1])) continue; if (++tries > 50) break; const run = /^[a-z0-9._-]*/i.exec(t.slice(m.index, m.index + set().code_most + 9))[0], s = run.split('.'), end = s.findIndex((x, i) => i > 1 && /^ok[0-9a-z]{2}/i.test(x)), c = end < 0 ? run : s.slice(0, end).concat(s[end].slice(0, 4)).join('.'); if (end < 0 && !/^\d\d/.test(s[2])) continue;      // “w3.org.example” is no world; one of a later version ends like ours, whatever stands in it
      const w = W.decode(c); if (w.rules) return W.code(w); if (!first) first = c;
    } return first;
  };

  /* ---------- what goes to a friend and comes back ---------- */
  const link = code => `${TR.brand.address ? TR.brand.address + '#w=' + code : 'Code: ' + code}\n${FOOT}: <${TR.brand.chimera}>`;
  W.from = 'Made by a player, not by us.';
  W.share = function (world) { const n = world.rules.length, t = named(world.title), c = W.code(world); return !c ? '' : `${n === 1 ? `I made a rule${t ? `: “${t}”` : ''}. Can you find it?` : `I made a world${t ? `: “${t}”` : ''}. ${n} rules. Can you crack them all?`}\n${link(c)}`; };
  /** A rule whose gate was only skipped keeps its name; a tray has it in its title. Counted are the puzzles that were left behind; “first try” means without help. */
  W.result = function (world, log) {
    const sets = W.sets(world), all = sets.flat(), done = all.filter(q => log[q.i]), first = done.filter(q => log[q.i].first === true).length, over = done.length === all.length, seen = new Set(done.filter(q => !log[q.i].skipped || q.kind === 'sorter').map(q => q.rule)), call = q => { const e = world.rules[q.rule]; return e.name && seen.has(q.rule) ? `“${e.name}”` : `Rule ${q.no}`; }, beat = [...new Map(all.filter(q => log[q.i] && !log[q.i].solved).map(q => [q.rule, call(q)])).values()];
    const many = beat.length > 3 ? beat.slice(0, 2).concat(`${beat.length - 2} more`) : beat, who = many.length ? up(list(many)) : '', title = named(world.title), left = all.length - done.length;
    return { over, first, of: done.length, beat, lines: [`${title ? title + ': ' : ''}${first} of ${done.length} first try${over ? '' : ' so far'}.`, who ? `${who} beat you.` : 'Nothing beat you.'].concat(over ? [] : [left === 1 ? 'One more to come.' : `${left} more to come.`]), who };
  };
  W.back = function (world, log) { const q = W.result(world, log), title = named(world.title); return `${title || (world.rules.length === 1 ? 'Your rule' : 'Your world')}: ${q.first} of ${q.of} first try. ${q.who ? q.who + ' beat me.' : 'Nothing beat me.'} Your turn.\n${link(W.code(world))}`; };

  /* ---------- the worlds in the save ---------- */
  const shelf = S => { const m = S.made = S.made || {}; return m.worlds = Array.isArray(m.worlds) ? m.worlds : []; };
  W.kept = S => shelf(S).slice(); W.drop = (S, code) => { S.made.worlds = shelf(S).filter(x => x.code !== code); };
  W.keep = (S, entry) => { const n = [0, 0]; S.made.worlds = [Object.assign({}, entry)].concat(shelf(S).filter(x => x.code !== entry.code)).filter(x => n[x.own ? 1 : 0]++ < set().kept); };
})();
