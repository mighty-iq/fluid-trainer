/* The Daily Machine: three hidden machines for everybody, new every UTC day. Moves no level. */
(function () {
  'use strict';
  const TR = globalThis.TR, U = TR.ui, D = TR.daily = {}, SIGN = { tall: '▇', mid: '▅', flat: '▁', cross: '✕' };
  D.number = now => Math.floor((now - Date.parse(TR.brand.dayOne + 'T00:00:00Z')) / 864e5) + 1;
  /** When the next one comes, for everybody at the same moment (0:00 UTC): "in 5 hours", rounded up, so that nobody comes too early. */
  D.next = now => { const h = Math.ceil((864e5 - now % 864e5) / 36e5); return h > 1 ? `in ${h} hours` : 'in under an hour'; };
  D.of = n => TR.dailyDays && TR.dailyDays.length ? TR.dailyDays[(((n - 1) % TR.dailyDays.length) + TR.dailyDays.length) % TR.dailyDays.length] : null;
  D.state = (S, n) => S.daily[n] || (S.daily[n] = { stage: 0, signs: [[], [], []], done: false });
  D.rows = st => st.signs.map(r => r.map(x => SIGN[x]).join('')).filter((r, i) => i <= st.stage && r);
  D.text = (n, st) => `${TR.brand.name} · Daily Machine ${n}\n${D.rows(st).join('\n')}\n${D.score(st)}\n${TR.brand.address ? TR.brand.address + '\n' : ''}Made by the Chimera community: <${TR.brand.chimera}>`;
  D.score = st => { const all = st.signs.flat(), wrong = all.filter(x => x === 'cross').length, tests = all.length - wrong; return `${tests} ${tests === 1 ? 'test' : 'tests'}, ${wrong ? wrong + (wrong === 1 ? ' wrong call' : ' wrong calls') : 'no wrong call'}`; };
  /** Runs the stage that is due. o: { onDone(finished), onPause() } */
  D.play = function (root, S, n, o) {
    const st = D.state(S, n), recipe = D.of(n)[st.stage], item = Object.assign(TR.remake(recipe), { daily: true, guide: null }), p = TR.places[item.place], done = st.signs[st.stage].filter(x => x === 'cross').length;
    let crosses = done;
    const signs = work => { const s = p.signs ? p.signs(item, work) : []; return s.concat(Array(crosses).fill('cross')); };
    return TR.itemScreen(root, item, {
      left: S.settings.left,
      title: `Daily Machine ${n} · ${st.stage + 1} of 3`, unlimited: true, noSkip: true, count: false, state: st.now && st.now.recipe === recipe ? st.now : null, onLabel: st.stage < 2 ? 'Next' : 'Done',
      onState: s => { st.now = s; st.signs[st.stage] = signs(s.work); o.save(); },
      onWrong: () => { crosses++; }, onPause: o.onPause,
      onDone: r => { st.signs[st.stage] = signs(r.work); st.now = null; o.row(item, r, st.stage); if (st.stage < 2) st.stage++; else st.done = true; o.save(); o.onDone(st.done); }
    });
  };
  D.card = (n, st) => `<div class="card"><div class="txt"><p class="big">Daily Machine ${n}</p>${D.rows(st).map(r => `<p class="num" style="font-size:24px;letter-spacing:3px;line-height:1.25">${r}</p>`).join('')}<p><b>${D.score(st)}</b></p><p class="sm mute">One sign for every test you made: tall if it ruled out many of the machines that were still possible, flat if almost none, ✕ for a wrong call.</p></div><div class="next"><button class="btn" data-go="share-daily">Copy the card</button></div></div>`;
})();
