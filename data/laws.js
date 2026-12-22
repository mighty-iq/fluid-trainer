/* The lines that can get a name in this build. `say` holds the four sentences of the question; the first one is the law.
   A puzzle that carries the law says for each sentence whether it holds there (idea.law.holds) and, if not, why (idea.law.breaks).
   The three puzzles of a line are chosen so that only the first sentence holds in all of them. */
(function () {
  'use strict';
  const L = globalThis.TR.laws;
  L.key = {
    names: ['One thing decides', 'Find the switch', 'What makes the difference?'],
    say: ['First find what decides. Then you know which rule counts.', 'The rule changes every time.', 'Everything gets more or fewer.', 'There is a lamp.']
  };
  L.order = {
    names: ['Order matters', 'Which one first?', 'Same steps, other end'],
    say: ['Same steps, other order, other result.', 'First comes what touches everything.', 'Something goes away.', 'It is about numbers.']
  };
  L.never = {
    names: ['Something never changes', 'What can’t move', 'The fixed point'],
    say: ['However much moves, one thing can’t change.', 'The number of pieces stays the same.', 'Things swap places.', 'Something is split into smaller parts.']
  };
  /* Met in this build, but not yet in three places. */
  L.few = { names: ['A few can fool you'], say: [] };
  L.other = { names: ['Something else did it'], say: [] };
})();
