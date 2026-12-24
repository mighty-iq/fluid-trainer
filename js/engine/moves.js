/* The three questions: when a lesson is due, what stands beside a puzzle, what a miss says (docs/dev/CONTRACTS-LOOP.md §4). Step 0: signatures only. */
(function () {
  'use strict';
  const TR = globalThis.TR, M = TR.moves = {};
  M.name = { fits: 'Does it fit everything?', settle: 'What would settle it?', else: 'What else fits?' };
  M.due = S => null;
  M.mode = (S, step, item) => null;
  M.first = (S, step, item, result, day) => {};
  M.taught = (S, move, known, day) => {};
  M.mine = S => [];
})();
