/* The draw, the sealed puzzles, when a visitor comes (docs/dev/CONTRACTS-LOOP.md §3). Step 0: signatures only. */
(function () {
  'use strict';
  const TR = globalThis.TR, M = TR.measure = {};
  /** The ideas of a place that may be trained. */
  TR.trained = place => TR.places[place].ideas.filter(i => !i.held);
  /** May this puzzle be played outside the measuring? Not a held-back idea, not a visitor. */
  M.free = item => { const p = item && TR.places[item.place]; if (!p || p.visitor) return false; const i = p.ideas.find(x => x.id === item.idea); return !(i && i.held); };
  M.side = (S, kind) => null;
  M.closed = (S, kind) => false;
  M.visitorDue = (S, day) => null;
  M.sealed = (S, step, k, ok, day, passed) => {};
  M.visitorItem = (S, id, k, ok) => {};
  M.visited = (S, id, r, day) => {};
})();
