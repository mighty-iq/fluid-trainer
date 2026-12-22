/* The lines that can get a name in this build. `say` holds the four sentences of the question; the first one is the law.
   A puzzle that carries the law says for each sentence whether it holds there (idea.law.holds) and, if not, why (idea.law.breaks);
   puzzles that don't say it themselves have their row in data/lawlines.js.
   The three puzzles of a line are chosen so that only the first sentence holds in all of them: every other sentence holds in ideas of at most two places
   (all cases of real life count as one place). tests/lawlines.test.mjs checks that over all triples. */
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
  L.few = {
    names: ['A few can fool you', 'Too few to tell', 'Wait for more tries'],
    say: ['A few tries can look like anything. Many can’t.', 'What happened last counts most.', 'Who never missed is the best.', 'You choose between two.']
  };
  L.other = {
    names: ['Something else did it', 'Was it really that?', 'Check without it'],
    say: ['Something else could have done it. Check that first.', 'Nothing does it. It comes and goes by itself.', 'What is new did it.', 'A lamp goes on.']
  };
  L.back = {
    names: ['Start at the end', 'Think back from the goal', 'Last step first'],
    say: ['Start at the end. Then think back, step by step.', 'Take the step that looks best right now.', 'The early one is the right one.', 'Something blocks the way.']
  };
  L.if = {
    names: ['“If” runs one way', 'Not the other way round', 'Only one way'],
    say: ['A rule runs one way. Turned round, it may be false.', 'What a rule does not name is not allowed.', 'The bigger group wins.', 'It is about shapes.']
  };
  L.round = {
    names: ['Full rounds don’t count', 'What is left over?', 'Rounds and a rest'],
    say: ['Take away the full rounds. What is left over decides.', 'Everything starts again from the very first one.', 'In the end it is back where it began.', 'A week is the round.']
  };
  L.silence = {
    names: ['Silence is an answer too', 'Nothing says something', 'What didn’t happen?'],
    say: ['Nothing is an answer too, if something would have come.', 'Silence means that all is well.', 'Wait long enough and the answer comes by itself.', 'Something stays dark.']
  };
  L.narrow = {
    names: ['The narrowest place sets the pace', 'Find the tight spot', 'One place holds it back'],
    say: ['One place holds everything back. Find that one.', 'What there is least of runs out first.', 'Whatever you add, it helps a bit.', 'Something has to get through.']
  };
  /* The next two are carried by cases of real life only, so far: no line can form before two other places carry them. */
  L.two = {
    names: ['Two stories at once', 'Take it apart', 'Two in one'],
    say: ['Two things are mixed here. Look at each one alone.', 'One simple rule explains all of it.', 'One part is fixed. The other part grows.', 'It is about money.']
  };
  L.many = {
    names: ['Out of how many?', 'Shares, not counts', 'A count needs a whole'],
    say: ['A count says little. Ask: out of how many?', 'The bigger count shows where the trouble is.', 'Something this rare can’t be chance.', 'It is about danger.']
  };
})();
