/* Who knows?: cards lie on a table and one of them is meant. Everybody sees one thing about it, everybody hears everything, thinks well and says only what is true.
   Every sentence takes cards out, "I don't know it" too.

   item.data = { set: 'cards' | 'digits', cards: [[shape, fill, number, row, column], …] | [[digit, 0, 0, row, column], …], rows, cols,
                 people: [{ name, hair, col, has, sees: 'shape' | 'fill' | 'num' | 'top' | 'bottom' | 'all' | 'none' }],
                 talk: [{ t, by, … }], rule: a rule in words | null, miss: [sentences somebody didn't hear] | null, who: the one who missed them, ask: 'late' = what that one thinks,
                 voices: true = nobody knows who of the two speaks first, why }
   answer    = the number of a card
   work      { pick, down: [cards the player laid down], gone: [cards that were tried], lay: true = tapping lays down }

   THE SENTENCES. S = the cards still in, before = the cards that were in before the sentence just heard; "group" = the cards that look the same to somebody.
     no        I don't know it.                 the group has more than one card        w: 'too' either · 'still' · (nothing)
     yes       I know it!                       the group has one card
     now       Now I know it!                   one card now, more than one before      w: 'too' = Thanks! Now I know it too! · 'then' = Then I know it too!
     had       I knew it before you spoke.      one card before                         w: 'but' = But I knew it all along!
     fit k     Two cards fit what I see.        k cards on the whole table look like that
     all       Ada knows it. Bo doesn't.        said by somebody who sees the whole card: yes: [who knows], no: [who doesn't]
     cat x     a cat takes card x away. It isn't the one.
     hush      nobody says a word               nobody knows it yet; n: which minute it is; mute: one of them can't speak in this minute, so that one's silence tells nothing
     mute      somebody can't speak: tells nothing
     could v   I don't know it. But it could be a 3.      not: true = it can't be a 3 · f: what the 3 is about
     sure      I don't know it. And I'm sure you don't either.
     if        I don't know it. But if you don't either, then I do!
               bare: true = somebody heard only the second half of "could" and "if" (the puzzles are dealt so that it makes no difference)
     in, out   somebody comes in late, goes out: tells nothing */
(function () {
  'use strict';
  const TR = globalThis.TR, K = TR.truth, W = TR.knows = {}, esc = TR.esc;
  const NUM = W.num = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen'], cap = W.cap = s => s[0].toUpperCase() + s.slice(1);
  const list = W.list = x => x.length < 2 ? x.join('') : x.slice(0, -1).join(', ') + ' and ' + x[x.length - 1], range = n => Array.from({ length: n }, (_, i) => i);
  const pop = W.pop = x => { let k = 0; while (x) { x &= x - 1; k++; } return k; }, bits = W.bits = m => { const o = []; for (let i = 0; m >> i; i++) if (m >> i & 1) o.push(i); return o; }, low = m => 31 - Math.clz32(m & -m);

  /* ---------- what somebody sees ---------- */
  W.shapes = ['circle', 'square', 'triangle', 'star', 'heart', 'diamond']; W.fills = ['empty', 'striped', 'dotted', 'full'];
  /* A digit in seven bars: a on top, then clockwise b c d e f, g in the middle. The fence hides g. */
  const BARS = ['abcdef', 'bc', 'abged', 'abgcd', 'fgbc', 'afgcd', 'afgedc', 'abc', 'abcdefg', 'abcdfg'], part = (n, l) => [...l].filter(x => BARS[n].includes(x)).join('');
  const val = W.val = (d, x, sees) => sees === 'shape' ? x[0] : sees === 'fill' ? x[1] : sees === 'num' ? x[2] : sees === 'top' ? part(x[0], 'abf') : sees === 'bottom' ? part(x[0], 'cde') : 0;
  /** For everybody and every card: the cards that look the same to that person. */
  W.groups = d => d.people.map(p => d.cards.map(x => d.cards.reduce((m, y, i) => p.sees === 'all' ? m : val(d, y, p.sees) === val(d, x, p.sees) ? m | 1 << i : m, 0)));
  /** Which cards are left after this sentence? S: the cards before it, was: the cards before the sentence before it, G: the groups. */
  const after = W.after = function (d, G, S, was, s) {
    const all = (1 << d.cards.length) - 1, g = s.by === null || s.by === undefined ? null : G[s.by], one = (h, c, m) => pop(h[c] & m) === 1, keep = f => { let m = 0; for (let x = S; x; x &= x - 1) { const c = low(x); if (f(c)) m |= 1 << c; } return m; };
    switch (s.t) {
      case 'no': return keep(c => !one(g, c, S));
      case 'yes': return keep(c => one(g, c, S));
      case 'now': return keep(c => one(g, c, S) && !one(g, c, was));
      case 'had': return keep(c => one(g, c, was));
      case 'fit': return keep(c => pop(g[c] & all) === s.k);
      case 'all': return keep(c => s.yes.every(p => one(G[p], c, S)) && s.no.every(p => !one(G[p], c, S)));
      case 'cat': return S & ~(1 << s.x);
      case 'hush': return keep(c => d.people.every((p, i) => p.sees === 'none' || i === s.mute || !one(G[i], c, S)));
      case 'could': return keep(c => (s.bare || !one(g, c, S)) && bits(g[c] & S).some(i => val(d, d.cards[i], s.f) === s.v) !== !!s.not);
      case 'sure': return keep(c => !one(g, c, S) && bits(g[c] & S).every(i => !one(G[s.to], i, S)));
      case 'if': { const ask = keep(c => !one(G[s.to], c, S)); return keep(c => (s.bare || !one(g, c, S)) && one(g, c, ask)); }
      case 'in': case 'out': case 'mute': return S;
    }
    throw new Error('unknown sentence ' + s.t);
  };
  const idle = s => s.t === 'in' || s.t === 'out' || s.t === 'mute';      // tells nobody anything about the card
  /** The talk from the first to the last sentence: the cards that are in after each. skip: sentences that weren't heard. swap: the two speakers changed places. */
  const play = W.play = function (d, skip, swap, G) {
    G = G || W.groups(d); const all = (1 << d.cards.length) - 1, sets = [all]; let was = all;
    d.talk.forEach((s, i) => { const S = sets[i], z = swap && s.by !== null && s.by !== undefined ? Object.assign({}, s, { by: 1 - s.by }) : s, quiet = skip && skip.includes(i); sets.push(quiet ? S : after(d, G, S, was, z)); if (!quiet && !idle(s)) was = S; });
    return sets;
  };
  const last = l => l[l.length - 1];
  /** The cards that fit everything that is asked about. */
  W.solve = function (d, G) { return d.voices ? last(play(d, null, false, G)) | last(play(d, null, true, G)) : last(play(d, d.ask === 'late' ? d.miss : null, false, G)); };

  /** The same without sentence i. */
  W.without = (d, i) => { const skip = (d.ask === 'late' ? d.miss : []).concat(i); return d.voices ? last(play(d, skip, false)) | last(play(d, skip, true)) : last(play(d, skip)); };

  /* ---------- words ---------- */
  const NOUN = { shape: v => [W.shapes[v], W.shapes[v] + 's'], fill: v => [W.fills[v] + ' card', W.fills[v] + ' cards'], num: v => [String(v), v + 's'] };
  W.noun = (sees, v, k) => NOUN[sees][k === 1 || k === undefined ? 0 : 1](v).toString();
  for (const k of Object.keys(NOUN)) { const f = NOUN[k]; NOUN[k] = [v => f(v)[0], v => f(v)[1]]; }
  /** A card in words: the star 3, the striped heart. bare: without "the". */
  const card = W.card = (d, i, bare) => { const x = d.cards[i]; return (bare ? '' : 'the ') + (d.set === 'digits' ? String(x[0]) : [d.fills ? W.fills[x[1]] : '', W.shapes[x[0]], d.nums ? String(x[2]) : ''].filter(Boolean).join(' ')); };
  const HALF = { top: 'from above', bottom: 'from below' };
  /** What a group is: "only one star is left", "two 3s are left", "2, 3 and 7 look the same from above". m: the group, first: nothing has been taken out yet. */
  const lot = W.lot = function (d, p, m, first) {
    const k = pop(m), sees = d.people[p].sees, v = val(d, d.cards[low(m)], sees);
    if (d.set === 'digits') return k === 1 ? `only the ${d.cards[low(m)][0]} ${first ? 'looks' : 'still looks'} like that ${HALF[sees]}` : `${list(bits(m).map(i => String(d.cards[i][0])))} look the same ${HALF[sees]}`;
    return first ? `there ${k === 1 ? 'is only one' : 'are ' + NUM[k]} ${W.noun(sees, v, k)}` : `${k === 1 ? 'only one' : NUM[k]} ${W.noun(sees, v, k)} ${k === 1 ? 'is' : 'are'} left`;
  };
  const kind = W.kind = (f, v) => f === 'num' ? `a ${v}` : f === 'fill' ? `${v === 0 ? 'an' : 'a'} ${W.fills[v]} one` : `a ${W.shapes[v]}`;
  const name = (d, p) => d.people[p].name;
  /** A sentence of the talk, as it is said. */
  const text = W.text = function (d, s) {
    switch (s.t) {
      case 'no': return s.w === 'too' ? 'I don’t know it either.' : s.w === 'still' ? 'I still don’t know it.' : 'I don’t know it.';
      case 'yes': return 'I know it!';
      case 'now': return s.w === 'too' ? 'Thanks! Now I know it too!' : s.w === 'then' ? 'Then I know it too!' : 'Now I know it!';
      case 'had': return s.w === 'but' ? 'But I knew it all along!' : 'I knew it before you spoke.';
      case 'fit': return `${cap(NUM[s.k])} ${s.k === 1 ? 'card fits' : 'cards fit'} what I see.`;
      case 'all': return s.yes.length === 2 ? `${name(d, 0)} knows it, and ${name(d, 1)} does too.` : s.no.length === 2 ? `${name(d, 0)} doesn’t know it, and ${name(d, 1)} doesn’t either.` : `${name(d, s.yes[0])} knows it. ${name(d, s.no[0])} doesn’t.`;
      case 'cat': return 'The cat takes a card. It isn’t the one.';
      case 'hush': return `Minute ${s.n + 1}: nobody says a word.${s.mute === undefined ? '' : ` ${name(d, s.mute)}’s mouth is full of cake.`}`;
      case 'mute': return `${name(d, s.who)} says nothing. ${name(d, s.who)}’s mouth is full of cake.`;
      case 'could': return `I don’t know it. But it ${s.not ? 'can’t' : 'could'} be ${kind(s.f, s.v)}.`;
      case 'sure': return 'I don’t know it. And I’m sure you don’t either.';
      case 'if': return 'I don’t know it. But if you don’t either, then I do!';
      case 'in': return s.back ? `${name(d, s.who)} is back and thinks it was quiet.` : `${name(d, s.who)} comes in and thinks they just began.`;
      case 'out': return `${name(d, s.who)} goes out to get tea.`;
    }
  };
  const SEES = { shape: 'only the shape', fill: 'only the filling', num: 'only the number', top: 'only the top half', bottom: 'only the bottom half', all: 'the whole card', none: 'only the table' }, sees = p => 'sees ' + SEES[p.sees];

  /* ---------- how the run stops ---------- */
  /** Why this card is out at this sentence: at most fourteen words, about this puzzle. mind: told for somebody who missed something. */
  function reason(d, G, i, c, S, was, s) {
    const n = s.by === null || s.by === undefined ? '' : name(d, s.by), all = (1 << d.cards.length) - 1, g = p => G[p][c] & S, one = p => pop(g(p)) === 1, say = (p, m, set) => cap(lot(d, p, m, set === all)), with_ = d.set === 'digits' ? '' : 'With this card, ';
    const knew = (p, x) => `${say(p, g(p), S)}. ${with_}${name(d, p)} ${x || 'would know it'}.`, open = p => `${say(p, g(p), S)}. ${with_}${name(d, p)} couldn’t know it.`;
    switch (s.t) {
      case 'no': return knew(s.by);
      case 'yes': return open(s.by);
      case 'now': return one(s.by) ? `${say(s.by, G[s.by][c] & was, was)}. ${n} would have known it before.` : open(s.by);
      case 'had': return `${say(s.by, G[s.by][c] & was, was)}. ${n} couldn’t know it before.`;
      case 'fit': return d.set === 'digits' ? `${say(s.by, G[s.by][c], all)}. ${n} speaks of ${NUM[s.k]}.` : `${say(s.by, G[s.by][c], all)}. But ${n} speaks of ${NUM[s.k]} card${s.k === 1 ? '' : 's'}.`;
      case 'all': { const p = s.yes.find(q => !one(q)); return p !== undefined ? open(p) : knew(s.no.find(one)); }
      case 'hush': return knew(range(d.people.length).find(p => d.people[p].sees !== 'none' && p !== s.mute && one(p)), 'would have spoken');
      case 'could': return one(s.by) ? knew(s.by) : `There is ${s.not ? '' : 'no '}${s.not ? kind(d.people[s.by].sees, val(d, d.cards[c], d.people[s.by].sees)) : W.noun(d.people[s.by].sees, val(d, d.cards[c], d.people[s.by].sees))} ${s.f === 'num' ? `with a ${s.v}` : `that is ${s.f === 'fill' ? W.fills[s.v] : kind(s.f, s.v)}`}. ${n} couldn’t say that.`;
      case 'sure': { if (one(s.by)) return knew(s.by); const x = bits(g(s.by)).find(q => pop(G[s.to][q] & S) === 1), v = val(d, d.cards[x], d.people[s.to].sees); return `${cap(card(d, x))} is the only ${d.set === 'digits' ? 'one like that ' + HALF[d.people[s.to].sees] : W.noun(d.people[s.to].sees, v)}. ${n} couldn’t be sure.`; }
      case 'if': { if (one(s.by)) return knew(s.by); const ask = after(d, G, S, was, { t: 'no', by: s.to }); const m = G[s.by][c] & ask; return m ? `If ${name(d, s.to)} doesn’t know it, ${lot(d, s.by, m, false)}. ${n} couldn’t be sure.` : `Then ${name(d, s.to)} would know it for sure. ${n} wouldn’t say “if”.`; }
    }
    return '';
  }
  /** The talk with this card on the table. → { sets, stop: the first sentence it doesn't fit, say } */
  function hold(d, c, skip, swap) {
    const G = W.groups(d), sets = play(d, skip, swap, G), stop = d.talk.findIndex((s, i) => !(sets[i + 1] >> c & 1)); if (stop < 0) return { sets, stop: null };
    let was = sets[0]; for (let i = 0; i < stop; i++) if (!(skip && skip.includes(i)) && !idle(d.talk[i])) was = sets[i];
    const s = d.talk[stop], z = swap && s.by !== null && s.by !== undefined ? Object.assign({}, s, { by: 1 - s.by }) : s;
    return { sets, stop, say: reason(d, G, stop, c, sets[stop], was, z) };
  }
  W.hold = hold;

  /* ---------- drawing: shapes with their fillings, made once ---------- */
  const f1 = x => String(Math.round(x * 10) / 10), ring = (n, f) => range(n).map(i => f(i / n * 2 * Math.PI));
  const OUT = [
    ring(48, a => [20 + 16 * Math.cos(a), 20 + 16 * Math.sin(a)]), [[5.5, 5.5], [34.5, 5.5], [34.5, 34.5], [5.5, 34.5]], [[20, 4], [37, 34.5], [3, 34.5]],
    range(10).map(i => { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? 9 : 19; return [20 + q * Math.cos(a), 21.5 + q * Math.sin(a)]; }),
    ring(60, a => [20 + 16 * Math.sin(a) ** 3, 19 - (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) * 1.02]), [[20, 2.5], [34.5, 20], [20, 37.5], [5.5, 20]]];
  const cuts = (P, x) => { const ys = []; P.forEach((p, i) => { const q = P[(i + 1) % P.length]; if (p[0] <= x !== q[0] <= x) ys.push(p[1] + (x - p[0]) / (q[0] - p[0]) * (q[1] - p[1])); }); return ys.sort((a, b) => a - b); };
  const inside = (P, x, y) => cuts(P, x).filter(v => v < y).length % 2 === 1;
  const mark = (s, f) => {
    const P = OUT[s], path = s === 0 ? '<circle cx="20" cy="20" r="16"' : `<path d="M${P.map(p => f1(p[0]) + ' ' + f1(p[1])).join('L')}Z"`; let html = `${path} fill="${f === 3 ? 'currentColor' : 'var(--panel)'}" stroke="currentColor" stroke-width="2.6" stroke-linejoin="round"/>`;
    if (f === 1) { let m = ''; for (let x = 5.500; x < 36; x += 4.900) { const y = cuts(P, x); for (let i = 0; i + 1 < y.length; i += 2) if (y[i + 1] - y[i] > 2) m += `M${f1(x)} ${f1(y[i])}V${f1(y[i + 1])}`; } html += `<path d="${m}" stroke="currentColor" stroke-width="2" fill="none"/>`; }
    if (f === 2) { let m = ''; for (let j = 0; j < 7; j++) for (let i = 0; i < 7; i++) { const x = 20 + (i - 3) * 6.200 + (j % 2 ? 3.100 : 0), y = 20.500 + (j - 3) * 5.400; if ([[2.900, 0], [-2.900, 0], [0, 2.900], [0, -2.900]].every(q => inside(P, x + q[0], y + q[1]))) m += `M${f1(x)} ${f1(y)}h.01`; } html += `<path d="${m}" stroke="currentColor" stroke-width="3.300" stroke-linecap="round"/>`; }
    return html;
  };
  const MARK = {}, glyph = W.glyph = (s, f, cls) => `<svg class="knows-g${cls ? ' ' + cls : ''}" viewBox="0 0 40 40" aria-hidden="true">${MARK[s + ':' + f] = MARK[s + ':' + f] || mark(s, f)}</svg>`;
  /* A digit in seven bars, 36 × 60; half: only the bars somebody sees over or under the fence. */
  const BAR = { a: 'M9 6h18', b: 'M30 9v18', c: 'M30 33v18', d: 'M9 54h18', e: 'M6 33v18', f: 'M6 9v18', g: 'M9 30h18' };
  const digit = (n, only, cls) => `<svg class="knows-d${cls ? ' ' + cls : ''}" viewBox="0 0 36 60" aria-hidden="true"><path d="${[...BARS[n]].filter(b => !only || only.includes(b)).map(b => BAR[b]).join('')}" stroke="currentColor" stroke-width="6" stroke-linecap="round" fill="none"/></svg>`;
  const half = (n, sees) => `<svg class="knows-h" viewBox="0 ${sees === 'top' ? 0 : 27} 36 33" aria-hidden="true"><path d="${[...part(n, sees === 'top' ? 'abf' : 'cde')].map(b => BAR[b]).join('')}" stroke="currentColor" stroke-width="6" stroke-linecap="round" fill="none"/><path d="M0 30h36" stroke="var(--edge)" stroke-width="5"/></svg>`;
  const PUSS = '<svg class="knows-cat" viewBox="0 0 44 40" aria-hidden="true"><g stroke="currentColor" stroke-width="2.600" stroke-linejoin="round" stroke-linecap="round"><path d="M6 20 7.500 3l9 6.500h11L36.500 3 38 20c1.500 11-7 17-16 17S4.500 31 6 20Z" fill="var(--mute)"/><path d="M15 19v2.500M29 19v2.500" stroke="var(--panel)" stroke-width="3.600"/><path d="M19.500 27.500 22 30l2.500-2.500" fill="none" stroke="var(--panel)"/><path d="M2 24.500l7 .5M2 31l7-2M42 24.500l-7 .5M42 31l-7-2" fill="none"/></g></svg>';
  const EYE = '<svg class="knows-eye" viewBox="0 0 24 14" aria-hidden="true"><path d="M1 7C6 .5 18 .5 23 7 18 13.500 6 13.500 1 7Z" fill="var(--panel)" stroke="currentColor" stroke-width="1.900"/><circle cx="12" cy="7" r="3.200" fill="currentColor"/></svg>';
  /** What somebody sees of the cards on this table, as small pictures. */
  function view(d, p) {
    const sees = p.sees, vs = [...new Set(d.cards.map(x => val(d, x, sees)))].sort();
    if (sees === 'shape') return vs.map(v => glyph(v, 0)).join('');
    if (sees === 'fill') return vs.map(v => glyph(1, v)).join('');
    if (sees === 'num') return vs.map(v => `<b>${v}</b>`).join('');
    if (sees === 'top' || sees === 'bottom') return vs.map(v => half(d.cards.find(x => val(d, x, sees) === v)[0], sees)).join('');
    return '';
  }
  /** One of them with a face: null calm · 'cake' a mouth full · 'no' cross. */
  const CALM = '<path d="M28 41.500c2.5 2 5.5 2 8 0" fill="none" stroke="currentColor"/>', FACE = { cake: '<path d="M27 43c3-3.500 7-3.500 10 0M22 38c-3 1-4 5-1.500 7M42 38c3 1 4 5 1.500 7" fill="none" stroke="currentColor"/><path d="M34 47l7-3 2 6-8 1Z" fill="var(--mark)" stroke="currentColor"/>', no: '<path d="M27 44.500c2.500-4 7.500-4 10 0M21.500 24.500l7 3M42.500 24.500l-7 3" fill="none" stroke="currentColor"/>' };
  const face = (x, mood, head) => { const s = K.person(x, mood === 'ok' ? 'T' : null, head); return FACE[mood] ? s.replace(CALM, FACE[mood]) : s; };
  const HIDDEN = '<svg class="tt-p" viewBox="6 0 52 54" aria-hidden="true"><path d="M18 30c0-10 6-16 14-16s14 6 14 16c0 11-6 18-14 18s-14-7-14-18Z" fill="var(--panel)" stroke="var(--edge)" stroke-width="2.200" stroke-dasharray="4 4"/><path d="M27.500 27c0-6 9-6 9 0 0 4-4.500 3.500-4.500 7.500M32 40v.1" fill="none" stroke="currentColor" stroke-width="3.200" stroke-linecap="round"/></svg>';

  /* ---------- the picture ---------- */
  const EM = {}; for (const [w, l] of [[0.28, ' '], [0.33, 'ijl.,’:!'], [0.42, 'fI'], [0.45, 'rt'], [0.52, 'ckszJE'], [0.68, 'ADGHNOQUVY'], [0.82, 'wmMW']]) for (const c of l) EM[c] = w;
  /** How many lines this text needs in a room of so many em. */
  const lines = (t, room) => { let n = 1, x = 0; for (const word of t.split(' ')) { let w = 0; for (const c of word) w += EM[c] || 0.58; if (x && x + 0.28 + w > room) { n++; x = w; } else x += (x ? 0.28 : 0) + w; } return n; };
  const event = s => s.t === 'cat' || s.t === 'hush' || idle(s);
  const CLOCK = '<svg class="knows-ic" viewBox="0 0 30 30" aria-hidden="true"><circle cx="15" cy="16" r="11" fill="var(--panel)" stroke="currentColor" stroke-width="2.400"/><path d="M15 9.500V16l4.500 3M12 2.500h6" fill="none" stroke="currentColor" stroke-width="2.400" stroke-linecap="round"/></svg>', CAT = '<svg class="knows-ic" viewBox="0 0 30 30" aria-hidden="true"><path d="M4 15 5.500 4l6 4.500h7l6-4.500L26 15c1 8-5 12-11 12S3 23 4 15Z" fill="var(--panel)" stroke="currentColor" stroke-width="2.300" stroke-linejoin="round"/><path d="M10.500 15v1.500M19.500 15v1.500M13.500 20.500 15 22l1.500-1.500" fill="none" stroke="currentColor" stroke-width="2.300" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  /** One sentence of the talk. o: { st: 'fine' | 'clash' | 'deaf', by: who says it, if that isn't what the puzzle says } */
  function row(d, i, o) {
    const s = d.talk[i], st = o && o.st ? ' knows-' + o.st : '', by = o && o.by !== undefined ? o.by : s.by, right = by === 1;
    if (event(s)) { const who = idle(s) ? d.people[s.who] : null, cake = s.mute === undefined ? '' : `<span class="knows-mini">${face(d.people[s.mute], 'cake', true)}</span>`; return `<div class="knows-event${st}">${who ? `<span class="knows-mini">${face(who, s.t === 'mute' ? 'cake' : null, true)}</span>` : s.t === 'cat' ? CAT : CLOCK}<p>${esc(text(d, s))}</p>${cake}</div>`; }
    const hidden = d.voices && !(o && o.by !== undefined), x = d.people[by];
    return `<div class="knows-line${right && !hidden ? ' knows-right' : ''}${hidden && i % 2 ? ' knows-right' : ''}"><span class="knows-mini">${hidden ? HIDDEN : face(x, o && o.st === 'clash' ? 'no' : null, true)}</span>${hidden ? '' : `<b>${esc(x.name)}</b>`}<p class="knows-say${st}">${esc(text(d, s))}</p></div>`;
  }
  /** The table. w: { pick, down, gone }, o: in a run { S: the cards that are in, was: those that were in just before, won } */
  function table(d, w, o) {
    const cat = d.talk.find(s => s.t === 'cat'), stop = c => w.gone.includes(c);
    return d.cards.map((x, c) => {
      const out = o ? !(o.S >> c & 1) : w.down.includes(c), falls = o && out && o.was >> c & 1, taken = cat && cat.x === c, mine = w.pick === c, won = o && o.won && o.S >> c & 1;
      const cls = ['card', !taken && out && 'down', !taken && falls && 'falls', stop(c) && !o && 'gone', taken && 'taken', won && 'won', o && mine && out && 'miss'].filter(Boolean).map(k => 'knows-' + k).join(' ');
      const inner = d.set === 'digits' ? digit(x[0]) : glyph(x[0], x[1]) + (d.nums ? `<b>${x[2]}</b>` : '');
      return `<button class="${cls}" style="grid-area:${x[3] + 1}/${x[4] + 1}" data-do="c${c}"${stop(c) || taken ? ' disabled' : ''} aria-pressed="${mine}" aria-label="${esc(card(d, c, true))}${taken ? ', taken away' : stop(c) ? ', tried' : out ? ', lies down' : ''}"><span class="knows-face">${inner}</span>${taken ? PUSS : ''}</button>`;
    }).join('');
  }
  /** Who sees what. When the question is what somebody thinks, that one stands out and holds the card with the question mark; the table below is drawn as a thought. */
  const ASKED = '<svg class="knows-q" viewBox="0 0 20 24" aria-hidden="true"><rect x="1.500" y="1.500" width="17" height="21" rx="3.500" fill="var(--panel)" stroke="var(--ink)" stroke-width="2"/><path d="M6.800 9c0-4.500 6.400-4.500 6.400 0 0 3-3.200 2.600-3.200 5.600M10 18.200v.1" fill="none" stroke="var(--ink)" stroke-width="2.300" stroke-linecap="round"/></svg>', asked = (d, i) => d.ask === 'late' && d.who === i;
  const strip = d => d.people.map((p, i) => `<div class="knows-p"><span class="knows-head">${face(p, null, false)}${asked(d, i) ? ASKED : ''}</span><span class="knows-sees${asked(d, i) ? ' knows-asked' : ''}"><b>${esc(p.name)}</b> <em>${sees(p)}</em><span class="knows-view">${EYE}${view(d, p)}</span></span></div>`).join('');
  const talk = d => (d.rule ? `<p class="knows-rule">${esc(d.rule)}</p>` : '') + d.talk.map((s, i) => `<div class="knows-row" data-at="s${i}">${row(d, i)}</div>`).join('');

  /** Everything is sized by the box: the words take what they need, the cards get the rest. On a phone held sideways the talk moves to the other side. */
  function sizes(d, box) {
    const fs = TR.ui && TR.ui.fs || 1, wide = !!box.wide, w = Math.min(box.w, 560), n = d.people.length, R = d.rows, C = d.cols, tight = wide || box.h < 440 * fs, edge = tight ? 13 : 24, least = 36; let gap = tight ? 3 : 6;
    const tall = (t, room, f) => lines(t, room / (f * fs)) * f * fs * (tight ? 1.17 : 1.2), said = f => TR.sum(d.talk.map(s => Math.max(tight ? 21 : 31, tall(text(d, s), event(s) ? w - (tight ? 38 : 50) - (s.mute === undefined ? 0 : tight ? 27 : 37) : w - (tight ? 58 + 27 * fs : 78 + 30 * fs), f) + (event(s) ? 2 : tight ? 7 : 15)) + (tight ? 3 : 6))) + (d.rule ? tall(d.rule, w - 26, f) + (tight ? 9 : 16) : 0);
    const head = tight ? Math.max(33, ...d.people.map(p => tall(p.name + ' ' + sees(p), w / n - (n > 2 ? 32 : 42), n > 2 ? 11.5 : 12.5))) + 4 : 14 + (n > 1 ? 4 : 3) * 15.5 * fs + 20;
    const list_ = tight ? [15, 14.5, 14, 13.5, 13, 12.5, 12] : [16.5, 16, 15.5, 15, 14.5], f = wide ? 13 : list_.find(f => head + said(f) + edge + R * (least + gap) + 10 <= box.h) || list_[list_.length - 1]; if (tight && !wide && head + said(f) + edge + R * (least + gap) + 10 > box.h) gap = 1;
    const room = box.h - head - (wide ? 0 : said(f)) - edge - 10, cw = Math.floor(Math.min((w - (tight ? 13 : 20)) / C - gap, wide ? 60 : tight ? 76 : 92)), ch = Math.floor(Math.min(room / R - gap, cw * 1.18, wide ? 60 : 96));
    return { w, f, cw: Math.max(36, cw), ch: Math.max(36, ch), gap, tight, wide, flat: ch < cw * 0.92 };
  }
  W.sizes = sizes;
  function plate(d, w, box) {
    const z = sizes(d, box);
    return `<div class="knows-box${z.tight ? ' knows-tight' : ''}${z.flat ? ' knows-flat' : ''}" data-n="${d.people.length}" style="width:${z.w}px;min-height:${Math.min(box.h, 700)}px;--cols:${d.cols};--rows:${d.rows};--cw:${z.cw}px;--ch:${z.ch}px;--gap:${z.gap}px;--f:${z.f}px">`
      + `<div class="knows-people">${strip(d)}</div>${z.wide ? '' : `<div class="knows-talk">${talk(d)}</div>`}<div class="knows-table${d.ask === 'late' ? ' knows-mind' : ''}" data-at="table">${table(d, w)}</div></div>`;
  }
  const KEY = { pick: `<svg viewBox="0 0 34 30" aria-hidden="true"><rect x="8" y="2" width="18" height="25" rx="3" fill="var(--panel)" stroke="var(--mark)" stroke-width="3"/><path d="m12.500 15 3.500 3.500 6-7" fill="none" stroke="currentColor" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round"/></svg>`, lay: '<svg viewBox="0 0 34 30" aria-hidden="true"><path d="M9 17h16l7 9H2Z" fill="var(--panel)" stroke="currentColor" stroke-width="2.300" stroke-linejoin="round"/><path d="M17 3v9M13.500 8.500 17 12l3.500-3.500" fill="none" stroke="currentColor" stroke-width="2.300" stroke-linecap="round" stroke-linejoin="round"/></svg>', up: '<svg viewBox="0 0 34 30" aria-hidden="true"><rect x="5" y="4" width="11" height="17" rx="2" fill="var(--panel)" stroke="currentColor" stroke-width="2.300"/><rect x="18" y="4" width="11" height="17" rx="2" fill="var(--panel)" stroke="currentColor" stroke-width="2.300"/><path d="M4 26.500h26" stroke="currentColor" stroke-width="2.300" stroke-linecap="round"/></svg>' };
  function tools(d, w, box) {
    const key = (id, icon, label, on, off) => `<button class="key knows-key" data-do="${id}" aria-label="${label}"${on === null ? '' : ` aria-pressed="${on}"`}${off ? ' disabled' : ''}>${KEY[icon]}${box.wide ? '' : `<b>${label}</b>`}</button>`, keys = `<div class="knows-keys">${key('lay0', 'pick', 'Choose', !w.lay)}${key('lay1', 'lay', 'Lay down', !!w.lay)}${key('up', 'up', 'All up', null, !w.down.length)}</div>`; if (!box.wide) return keys;
    const fs = TR.ui && TR.ui.fs || 1, H = Math.min(140, (box.h || 148) - 8), f = [14.5, 14, 13.5, 13, 12.5, 12, 11.5, 11, 10.5].find(f => { const z = f * fs; return TR.sum(d.talk.map(s => Math.max(21, lines(text(d, s), (event(s) ? s.mute === undefined ? 246 : 219 : 221 - 27 * fs) / z) * z * 1.17 + 6) + 2)) + (d.rule ? lines(d.rule, 256 / z) * z * 1.17 + 8 : 0) <= H; }) || 10;
    return `<div class="knows-wide"><div class="knows-side" style="--f:${f}px">${talk(d)}</div>${keys}</div>`;
  }

  /* ---------- the run ---------- */
  /** Plays the talk with this card: sentence after sentence, the cards that are out fall. At the sentence that doesn't fit only this card falls: the others stay up, so that there is something left to find. */
  function scenes(d, c, h, o) {
    const steps = [], skip = o.skip || [];
    for (let i = 0; i < d.talk.length; i++) {
      const s = d.talk[i], bad = h.stop === i, deaf = skip.includes(i), by = o.swap && !event(s) ? 1 - s.by : d.voices ? s.by : undefined, t = (o.t || '') + i, still = h.sets[i + 1] === h.sets[i], S = bad ? h.sets[i] & ~(1 << c) : h.sets[i + 1];
      steps.push({ at: 's' + i, show: row(d, i, { st: deaf ? 'deaf' : bad ? 'clash' : 'fine', by }), ok: true, t });
      if (!still || bad || !i) steps.push({ at: 'table', show: table(d, { pick: c, down: [], gone: [] }, { S, was: h.sets[i] }), ok: !bad, t });
      if (bad) return steps;
    }
    return steps;
  }
  const clear = (d, c, w) => w && (w.down.length || w.gone.length) ? [{ at: 'table', show: table(d, { pick: c, down: [], gone: [] }, { S: -1, was: 0 }), ok: true, t: 'clear' }] : [];
  const stand = (d, c) => ({ at: 'table', show: table(d, { pick: c, down: [], gone: [] }, { S: 1 << c, was: 1 << c, won: true }), ok: true, t: 'won' });

  const P = TR.place({
    id: 'knows', name: 'Who knows?', version: 1,
    how: 'One card is meant. Each person sees only one thing about it, but everybody sees the whole table and hears every word. They think well and never say anything false. “Now I know it” means: not before. Tap the card that fits what they say. With “Lay down” you can put cards aside while you think; that changes nothing.',
    levels: ['One sentence', 'One after the other', 'Somebody missed it', 'What they are sure of', 'Not yet, still not', 'Three, and “if”'],
    ideas: [], script: {},
    controls: () => ({ ask: 'Ada talks about one of these cards. Which one?', level: 1, data: { set: 'cards', nums: true, rows: 3, cols: 2, cards: [[0, 0, 1, 0, 0], [0, 0, 2, 0, 1], [3, 0, 2, 1, 1], [4, 0, 1, 2, 0], [4, 0, 2, 2, 1]], people: [{ name: 'Ada', hair: 'bob', col: 0, has: [], sees: 'shape' }], talk: [{ t: 'yes', by: 0 }], rule: null, why: 'There is only one star. Ada sees only the shape, and that is enough.' }, answer: 2,
      guide: [{ say: 'Ada sees only the shape and knows it. Which shape is there once? Tap it.', at: 'c2' }, { say: 'That is your card. Check it.', at: 'main' }] }),

    start: () => ({ pick: null, down: [], gone: [], lay: false }),
    plate: (it, w, box) => plate(it.data, w, box),
    tools: (it, w, box) => tools(it.data, w, box),
    toolsHeight: (it, v) => v.wide ? 148 : 56,
    tap(it, w, id) {
      const d = it.data, cat = d.talk.find(s => s.t === 'cat'), shut = c => w.gone.includes(c) || cat && cat.x === c, put = x => Object.assign({}, w, x);
      if (id === 'lay0' || id === 'lay1') { const lay = id === 'lay1'; return lay === w.lay ? w : put({ lay }); }
      if (id === 'lay') return put({ lay: !w.lay });
      if (id === 'up') return w.down.length ? put({ down: [] }) : w;
      if (/^(left|right|up2|down2)$/.test(id)) {      // from the keyboard: the next card in this direction
        if (w.pick === null) { const c = d.cards.findIndex((x, i) => !shut(i)); return put({ pick: c }); }
        const [, , , r, k] = d.cards[w.pick], [dr, dk] = { left: [0, -1], right: [0, 1], up2: [-1, 0], down2: [1, 0] }[id], far = (x, i) => { const a = (x[3] - r) * dr + (x[4] - k) * dk, b = Math.abs((x[3] - r) * dk) + Math.abs((x[4] - k) * dr); return a > 0 && !shut(i) ? a + b * 2.5 : 1e9; };
        const best = d.cards.map((x, i) => [far(x, i), i]).sort((a, b) => a[0] - b[0])[0]; return best[0] < 1e9 ? put({ pick: best[1], down: w.down.filter(i => i !== best[1]) }) : w;
      }
      const c = /^c\d+$/.test(id) ? +id.slice(1) : -1; if (!d.cards[c] || shut(c)) return w;
      if (w.lay) return w.down.includes(c) ? put({ down: w.down.filter(i => i !== c) }) : put({ down: w.down.concat(c), pick: w.pick === c ? null : w.pick });
      return put({ pick: w.pick === c ? null : c, down: w.down.filter(i => i !== c) });
    },
    main: (it, w) => ({ label: 'Check', ready: w.pick !== null, final: true, why: w.lay ? 'Tap “Choose”, then the card that is meant.' : 'Tap a card first.' }),
    value: (it, w) => w.pick,
    fill: (it, a) => ({ pick: a, down: [], gone: [], lay: false }),
    judge: (it, a) => ({ right: a === it.answer }),
    keys: it => Object.assign(Object.fromEntries(range(Math.min(9, it.data.cards.length)).map(i => [String(i + 1), 'c' + i])), { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up2', ArrowDown: 'down2', x: 'lay' }),
    run(it, a, w) {
      const d = it.data, right = a === it.answer, skip = d.ask === 'late' ? d.miss : null, again = right || a === null ? undefined : { pick: null, down: w ? w.down.filter(c => c !== a) : [], gone: (w ? w.gone : []).concat(a), lay: false };
      if (d.voices) {
        const one = hold(d, a), two = hold(d, a, null, true); if (right) { const swap = one.stop !== null; return { end: 'right', say: `So ${name(d, swap ? 1 - d.talk[0].by : d.talk[0].by)} spoke first. No other card fits.`, steps: clear(d, a, w).concat(scenes(d, a, swap ? two : one, { swap }), stand(d, a)) }; }
        return { end: 'breaks', say: 'With this card it doesn’t work, whoever speaks first.', steps: clear(d, a, w).concat(scenes(d, a, one, { t: 'a' }), [{ at: 'table', show: table(d, { pick: a, down: [], gone: [] }, { S: -1, was: 0 }), ok: true, t: 'b' }], d.talk.map((s, i) => ({ at: 's' + i, show: row(d, i), ok: true, t: 'b' })), scenes(d, a, two, { swap: true, t: 'c' }), [{ at: 'table', show: table(d, { pick: a, down: [], gone: [] }, { S: (1 << d.cards.length) - 1 & ~(1 << a), was: 0 }), ok: false, t: 'd' }]), work: again };      // at the end only this card is down: what falls in the wrong order says nothing
      }
      const h = hold(d, a, skip), steps = clear(d, a, w).concat(scenes(d, a, h, { skip }));
      if (!right) return { end: 'breaks', say: h.say, steps, work: again };
      return { end: 'right', say: d.win || (d.talk.length > 1 ? 'Every sentence fits. Only this card is left.' : 'That fits, and no other card does.'), steps: steps.concat(stand(d, a)) };
    },
    tell(it) {
      const d = it.data, a = it.answer, skip = d.ask === 'late' ? d.miss : null, swap = !!d.voices && hold(d, a).stop !== null, h = hold(d, a, skip, swap);
      return { say: this.why(it), steps: [{ at: 'table', show: table(d, { pick: null, down: [], gone: [] }, { S: -1, was: 0 }), ok: true, t: 'clear' }].concat(scenes(d, null, h, { skip, swap }), stand(d, a)), work: this.fill(it, a) };
    },
    refuted(it, a) { const d = it.data; if (a === null || a === it.answer) return null; const h = hold(d, a, d.ask === 'late' ? d.miss : null), g = d.voices ? hold(d, a, null, true) : h; return h.stop === null || g.stop === null ? null : { at: 's' + h.stop }; },
    why: it => it.data.why,
    words(it, w) {
      const d = it.data, say = l => l.map(c => card(d, c, true)).join(', ');
      return `On the table: ${say(range(d.cards.length))}. ` + d.people.map(p => `${p.name} ${sees(p)}.`).join(' ') + (d.rule ? ' ' + d.rule : '') + ' '
        + d.talk.map((s, i) => event(s) ? text(d, s) + (s.t === 'cat' ? ` It takes the ${card(d, s.x, true)}.` : '') : `${d.voices ? 'Voice ' + (s.by + 1) : name(d, s.by)}: ${text(d, s)}`).join(' ') + (w.pick === null ? '' : ` You chose the ${card(d, w.pick, true)}.`) + (w.down.length ? ` Laid down: ${say(w.down)}.` : '') + (w.gone.length ? ` Tried: ${say(w.gone)}.` : '');
    },
    looks: it => { const o = range(it.data.cards.length).filter(c => c !== it.answer); return [{ pick: it.answer, down: o.slice(0, 3), gone: [], lay: true }, { pick: null, down: [], gone: [o[0]], lay: false }]; },
    thumb(it, b) {
      const d = it.data, x = d.cards[it.answer], head = (p, at) => face(p, 'ok').replace('<svg class="tt-p"', `<svg x="${at}" y="10" width="46" height="56"`);
      return `<svg viewBox="0 0 160 72" width="${b.w}" height="${b.h}">${head(d.people[0], 4)}${d.people[1] ? head(d.people[1], 110) : ''}<rect x="${d.people[1] ? 58 : 82}" y="7" width="44" height="58" rx="6" fill="var(--panel)" stroke="currentColor" stroke-width="2.4"/>`
        + (d.set === 'digits' ? digit(x[0]).replace('<svg class="knows-d"', '<svg x="66" y="13" width="28" height="46"') : `<g transform="translate(${d.people[1] ? 64 : 88} ${d.nums ? 11 : 20}) scale(.8)">${mark(x[0], x[1])}</g>` + (d.nums ? `<text x="${d.people[1] ? 80 : 104}" y="61" text-anchor="middle" font-size="16" font-weight="750">${x[2]}</text>` : '')) + '</svg>';
    }
  });
  W.ask = d => `${list(d.people.map(p => p.name))} ${d.people.length > 1 ? 'talk' : 'talks'} about one of these ${d.set === 'digits' ? 'digits' : 'cards'}. Which one?`;
  W.P = P;
})();
