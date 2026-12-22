(function () {
  'use strict';
  const TR = globalThis.TR, W = TR.worlds.grids, P = TR.places.order;
  const example = (before, lamp, cards) => ({ before, after: W.text(W.run(cards, W.parse(before, lamp))), lamp: lamp || null });
  const WALLS = ['right', 'left', 'top', 'bottom'], INK = [['slide', WALLS], ['mirror'], ['flip'], ['turn'], ['half'], ['toprow'], ['leftcol'], ['invert']];
  P.script.lamp = () => {
    const order = [['slide', 'lamp']];
    return {
      level: 3, sister: 'lampwall', ask: 'What was done here? Give the order.', answer: order,
      law: { id: 'key', open: true, holds: [1, 1, 0, 1], breaks: { 2: 'Nothing gets more or fewer here.' } }, trap: { move: 'fits', answer: [['slide', 'bottom']] },
      data: { ex: [example('.#.../#..#./...../.#.#./#....', 'right', order), example('...#./#.#../.#.../...../..#.#', 'bottom', order)], news: [{ before: '..#.#/.#.../...#./#...#/..#..', lamp: 'left' }], tray: [['slide', WALLS.concat('lamp')], ...INK.slice(1)], deep: false, max: 4, why: 'The lamp decides: everything slides to its wall, right, down or left.', win: 'Everything goes to the light.' }
    };
  };
})();
