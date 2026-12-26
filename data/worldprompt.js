/* Make a world (docs/dev/CONTRACTS-M4.md §2): the words, the patterns and the request for a chatbot. This one list is the request, the reader and the maker's keys (js/engine/world.js) and the test (tests/world.test.mjs).
   The number of a pattern, its gaps and the letters of the words stand in every code that players have sent. So nothing here changes its place or its meaning, and new patterns go to the end.
   A card is one figure of js/worlds/figures.js, one to four times. "Medium" is no word for a rule: on the small cards of the gate nobody can tell it from big. */
(function () {
  'use strict';
  const TR = globalThis.TR, P = TR.worldprompt = {};
  /** letter: [feature, value, the word, other words that are read as the same] */
  P.words = {
    c: [0, 0, 'circle', 'round disc disk dot'], s: [0, 1, 'square', 'box'], t: [0, 2, 'triangle', 'triangular'], d: [0, 3, 'diamond', 'rhombus rhomb lozenge'],
    e: [1, 0, 'empty', 'hollow open outline outlined unfilled blank'], r: [1, 1, 'striped', 'stripe stripy hatched'], f: [1, 2, 'full', 'filled solid'],
    l: [2, 0, 'small', 'little tiny mini'], b: [2, 2, 'big', 'large huge giant'],
    1: [3, 1, 'one', 'single'], 2: [3, 2, 'two', 'pair double couple twin'], 3: [3, 3, 'three', 'triple trio'], 4: [3, 4, 'four', 'quadruple']
  };
  /** Words between the others that say nothing. */
  P.filler = 'a b c n an the and or of with is are that ones card cards figure figures shape shaped fill filling size number count';
  P.sorts = [['shape', 'shapes'], ['filling', 'fillings'], ['size', 'sizes'], ['number', 'numbers']];

  const SHAPE = 'cstd', FILL = 'erf', SIZE = 'lb', LOOK = SHAPE + FILL + SIZE, ANY = LOOK + '1234', FEW = '23';
  const yes = k => (...l) => ['yes', k].concat(...l), inside = op => (B, A, C) => ['cross', op, ...B, ...A, ...C];
  /** ask: the sentence in the request · gaps: which words fit · eg: an example · hard: 1 to 9, for the Sorter's rules in the order in which the Sorter thinks of them · any: gaps that can change places, and the order in which the app says them · both: words of which a rule may take two of a sort ·
      rule: the rule of Guess my rule (P.G in js/places/guess.js); one that begins with 'yes' is a rule of the Sorter as well · by: practised ideas that use it */
  const FIRST = SIZE + SHAPE + '1234' + FILL, LATER = SHAPE + FILL + SIZE + '1234';
  P.patterns = [
    { ask: 'A go in.', gaps: [ANY], eg: 'f', hard: 1, rule: yes('is'), by: ['guess/door', 'teach/strangers'] },
    { ask: 'Anything but A goes in.', gaps: [ANY], eg: 'c', hard: 2, rule: yes('not'), by: ['guess/but', 'teach/outsider'] },
    { ask: 'A B go in. Both at once.', gaps: [ANY, ANY], eg: 'bc', hard: 3, any: [[0, 1], FIRST], rule: yes('and'), by: ['guess/door', 'teach/both'] },
    { ask: 'A B C go in. A size, a filling and a shape at once.', gaps: [SIZE, FILL, SHAPE], eg: 'bfd', hard: 3, rule: (z, f, s) => ['cross', 'and', ...z, ...f, ...s], by: ['guess/inside', 'guess/trio'] },
    { ask: 'N A B go in. N is two, three or four, A a filling or a size, B a shape.', gaps: ['234', FILL + SIZE, SHAPE], eg: '3lc', hard: 3, rule: (n, A, s) => ['group', ...A, s[1], n[1]], by: ['guess/corners'] },
    { ask: 'A go in, and so do B.', gaps: [ANY, ANY], eg: 'cf', hard: 5, any: [[0, 1], FIRST], both: SHAPE + '1234', rule: yes('or'), by: ['guess/which', 'teach/either'] },
    { ask: 'Anything but A B goes in.', gaps: [ANY, ANY], eg: 'cf', hard: 4, any: [[0, 1], FIRST], rule: yes('nand'), by: ['teach/notBoth'] },
    { ask: 'A must be B. All others go in.', gaps: [ANY, ANY], eg: 'bf', hard: 7, rule: yes('must'), by: ['teach/mustBe'] },
    { ask: 'A go in, but no B.', gaps: [LOOK, LOOK], eg: 'bs', hard: 3, rule: (B, A) => ['cross', 'nota', ...B, ...A, 3 - B[0] - A[0], 0], by: ['guess/exception'] },
    { ask: 'A go in, but no B and no C.', gaps: [LOOK, LOOK, LOOK], eg: 'lte', hard: 6, any: [[1, 2], LATER], rule: inside('nor'), by: ['guess/exception'] },
    { ask: 'A go in, but no B C.', gaps: [LOOK, LOOK, LOOK], eg: 'bcf', hard: 6, any: [[1, 2], LATER], rule: inside('nand'), by: ['guess/exception'] },
    { ask: 'A go in if they are B or C.', gaps: [LOOK, LOOK, LOOK], eg: 'fcb', hard: 6, any: [[1, 2], LATER], rule: inside('or'), by: ['guess/inside'] },
    { ask: 'A go in, but B only if C.', gaps: [LOOK, LOOK, LOOK], eg: 'bcf', hard: 8, rule: inside('must'), by: ['guess/open'] },
    { ask: 'Up to N A go in. N is two or three.', gaps: [FEW, LOOK], eg: '3t', hard: 4, rule: (n, B) => ['count', ...B, 1, n[1]], by: ['guess/fence'] },
    { ask: 'N or more A go in. N is two or three.', gaps: [FEW, LOOK], eg: '2s', hard: 4, rule: (n, B) => ['count', ...B, n[1], 4], by: ['guess/fence'] },
    { ask: 'An even number of A goes in.', gaps: [LOOK], eg: 'd', hard: 5, rule: B => ['even', ...B], by: ['guess/even'] },
    { ask: 'An odd number of A goes in.', gaps: [LOOK], eg: 'l', hard: 5, rule: B => ['odd', ...B], by: ['guess/even'] },
    { ask: 'Any number of A goes in, but not N. N is two or three.', gaps: [LOOK, FEW], eg: 'c3', hard: 5, rule: (B, n) => ['skip', ...B, n[1]], by: ['guess/even'] },
    { ask: 'As many figures as the shape has corners.', gaps: [], eg: '', hard: 6, rule: yes('corners'), by: ['teach/corners'] },
    { ask: 'A go in if there are as many as the shape has corners. A is a filling or a size.', gaps: [FILL + SIZE], eg: 'e', hard: 7, rule: B => ['corner', ...B], by: ['guess/corners'] },
    { ask: 'At least two of these three must be right: A, B, C.', gaps: [ANY, ANY, ANY], eg: 'sf2', hard: 8, any: [[0, 1, 2], LATER], rule: (...l) => ['least', 2, l], by: ['guess/twoof'] }
  ];

  /** Five rules as they should come back: [name, number of the pattern, words, sentence]. */
  P.examples = [
    ['Full moon', 7, 'full, circle', 'Everybody may come in, but not at full moon.'],
    ['Dress code', 8, 'big, full', 'Big ones must be full. Nobody looks at the others.'],
    ['Third wheel', 18, 'circle, three', 'Any number of circles is welcome, but not three.'],
    ['Couples only', 16, 'diamond', 'Diamonds come in pairs or not at all.'],
    ['Tax office', 19, '-', 'It counts the corners and wants the same number of figures.']
  ];
  const list = l => l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' and ' + l[l.length - 1], word = s => [...s].map(k => P.words[k][2]).join(', '), where = f => P.patterns.map((p, i) => f(p) ? i + 1 : 0).filter(Boolean);
  P.first = 'rules for a puzzle game.'; P.last = 'Use no names of real people.';      // so that the app knows its own request when somebody pastes that instead of the answer, or the whole chat
  /** The text that goes to a chatbot. wish: what the maker typed, in one line · most: how many rules · letters: the longest name */
  P.request = (wish, most, letters) => `Make ${most} ${P.first} My wish: ${wish || 'surprise me'}

A gate lets some cards in and keeps others out. My friend sends cards to it and has to find its rule.
On a card there are one to four equal figures. Each has a shape, a filling and a size. There is nothing else: no colours, no letters, no order.

The words for a rule:
shape: ${word(SHAPE)}
filling: ${word(FILL)}
size: ${word(SIZE)}
number of figures (as A, B or C only in the patterns ${list(where(p => p.gaps.includes(ANY)))}): ${word('1234')}
Never take two words of the same line for one rule. Only pattern ${list(where(p => p.both))} may have two shapes or two numbers.

These are all the patterns, each with its words behind it:
${P.patterns.map((p, i) => `${i + 1} | ${p.ask} | ${p.eg ? word(p.eg) : '-'}`).join('\n')}

Answer in plain lines, no table. The first line:
title | a short name for all the rules together
Then one line for each rule:
name | number of the pattern | words | one short sentence

These five are good, but make new ones:
${P.examples.map(e => e.join(' | ')).join('\n')}

What makes a rule fun:
The first idea is wrong. The first cards look like a simple rule, and the real one is a little different.
The name is a small joke that fits my wish, ${letters} letters at most. My friend reads it only after finding the rule, so it may give the rule away.
Every rule is different. Take many patterns. If my wish says nothing else: some easy ones, and most of them nasty.
${P.last}`;
})();
