/* Two ways: one shown pair that more than one reading fits. Up to level 6 the Voice says its reading and is sure; the player places order cards for another one that fits just as well and ends
   differently on the new picture. From level 7 on two readings (or three) stand there, and the player finds the one picture of four on which they part.
   item.data  { ex: { before, after, lamp }, his: cards, why, win } and either
                build  { news: { before, lamp }, tray, max }                                 answer: the cards, any second reading that fits and ends differently
                pick   { mine: cards, third: cards or null, opts: [{ before, lamp } × 4] }     answer: the number of the picture
   work       build { cards, open } as in Do the same · pick { at: number or null }
   P.build, P.pick make and check the puzzles of data/ideas/twoways.js: see there */
(function () {
  'use strict';
  const TR = globalThis.TR, W = TR.worlds.grids, O = TR.places.order, esc = TR.esc, text = W.text;
  const at = e => W.parse(e.before, e.lamp), goal = e => W.parse(e.after, e.lamp), run = (cards, e) => W.run(cards, at(e)), res = (cards, e) => text(run(cards, e));
  const shim = it => ({ data: { tray: it.data.tray, max: it.data.max, deep: true, news: [], ex: [] } }), pick = it => !!it.data.opts;
  const Up = s => s[0].toUpperCase() + s.slice(1);

  /* ---------- pictures ---------- */
  const SIGN = { left: '<path d="M19 12H7M11.500 7.500 7 12l4.500 4.500"/>', right: '<path d="M5 12H17M12.500 7.500 17 12l-4.500 4.500"/>', ok: '<path d="m4.500 12.500 5 5L20 6.500"/>', no: '<path d="M5 9.500H19M5 15H19M15.500 4 8.500 20.500"/>', same: '<path d="M5 9.500H19M5 15H19"/>' };
  const mid = (k, cls) => `<span class="twoways-mid ${cls || ''}"><svg class="gi" viewBox="0 0 24 24" aria-hidden="true">${SIGN[k]}</svg></span>`;
  /** A picture after n cards. o: { id, step: play the last card, mark, still } */
  const after = (cards, e, n, o) => { const play = W.play(cards.slice(0, n), at(e)), last = play[play.length - 1]; return W.draw(last ? last.state : at(e), null, { id: o.id, step: o.step && last ? { prev: last.prev, card: last.card } : null, mark: o.mark, still: o.still }); };
  const blank = e => { const z = W.size(at(e)); return `<span class="twoways-blank" style="width:calc(var(--g)*${z.w});height:calc(var(--g)*${z.h})">?</span>`; };
  const three = (l, m, r, a, b) => `<div class="twoways-three"><div class="twoways-l">${l}</div>${a}<div class="twoways-m">${m}</div>${b}<div class="twoways-r">${r}</div></div>`;
  const voice = mood => TR.cases && TR.cases.voice ? TR.cases.voice(mood) : '';
  const bubble = (it, mood, cards) => `<div class="twoways-say${cards ? ' named' : ''}${cards && W.tell(cards).length > W.tell(it.data.his).length + 5 ? ' long' : ''}">${voice(mood || 'sure')}<p>${cards ? esc('Oh. ' + Up(W.tell(cards)) + '.') : mood === 'sunk' ? 'Oh. That fits, too.' : esc(Up(W.tell(it.data.his)) + '.' + SURE)}</p></div>`;
  const face = mood => `<span class="twoways-face">${voice(mood || 'sure')}</span>`, friend = it => it.data.third ? `<div data-at="third">${cap(2, chips(it.data.third), 'friend')}</div>` : '';
  /** Above, on the higher levels: the Voice's face, the shown pair, and what a friend says. */
  const ahead = (it, mood) => `<div class="twoways-talk">${face(mood)}${pairOf(it)}${friend(it)}</div>`;
  const chips = cards => `<span class="twoways-chips">${cards.map(c => `<span>${W.icon(c)}<b>${esc(W.short(c))}</b></span>`).join('')}</span>`;
  const pairOf = (it, o) => `<div class="twoways-pair">${W.draw(at(it.data.ex), null, { id: 'a' })}${mid('right')}${W.draw(o && o.blank ? Object.assign(goal(it.data.ex), { p: [] }) : goal(it.data.ex), null, { id: 'z', arrive: o && o.arrive })}</div>`;
  const WHO = ['the Voice', 'you', 'a friend'], cap = (i, html, cls) => `<div class="twoways-col ${cls || ''}"><small>${WHO[i]}</small>${html}</div>`;
  /** What stands in the three columns below: the Voice's end, the new picture, the player's end. */
  const parts = (it, w) => {
    const D = it.data;
    if (!pick(it)) return { his: cap(0, after(D.his, D.news, 9, { id: 'h' })), new: cap2('new', W.draw(at(D.news), null, { id: 'n' })), mine: cap(1, w.cards.length ? after(w.cards, D.news, 9, { id: 'm' }) : blank(D.news), 'mine') };
    const e = w.at === null ? null : D.opts[w.at];
    return { his: cap(0, chips(D.his)), new: cap2('picture', e ? W.draw(at(e), null, { id: 'n' }) : blank(D.opts[0])), mine: cap(1, chips(D.mine), 'mine') };
  };
  const cap2 = (word, html) => `<div class="twoways-col"><small>${word}</small>${html}</div>`;
  const MID = 20, SURE = ' I’m sure.';
  /** Height of the bubble when it may be so wide. */
  /** How high the Voice's bubble gets: its words laid into lines one after the other, or by their number, whichever is higher. */
  const tall = (words, w, fs) => { const most = Math.max(6, (w - 46 - 8 * fs - 24) / (6.9 * fs)); let n = 1, k = 0; for (const x of words.split(' ')) { if (k && k + 1 + x.length > most) { n++; k = 0; } k += (k ? 1 : 0) + x.length; } return Math.max(n, Math.ceil(words.length / most * 1.12)) * 16.5 * fs + 13; };
  /** Height of the cards of a way, with its name above them: about nine letters stand on one line. */
  const chipsHigh = (cards, fs) => 15 * fs + TR.sum(cards.map(c => { let n = 1, k = 0; for (const x of W.short(c).split(' ')) { if (k && k + 1 + x.length > 9) { n++; k = 0; } k += (k ? 1 : 0) + x.length; } return Math.max(18, 13.5 * n * fs) + 13; }));
  /** c: cells of the shown pair, C: cells of the row below, side: the Voice stands beside the pair, not above it, say: width of the bubble, top: height of the upper part (it stays the same while things run) */
  function layout(it, box) {
    const D = it.data, me = pick(it), z = W.size(at(D.ex)), big = (me ? D.opts : [D.news]).map(at).map(W.size), w = Math.max(...big.map(q => q.w)), h = Math.max(...big.map(q => q.h)), fs = TR.ui ? TR.ui.fs : 1, chip = me ? 78 + 22 * fs : 0, words = me ? '' : W.tell(D.his) + '.' + SURE;
    let best = null;
    for (const side of me ? [true, false] : [true, false]) for (let C = 9; C <= 34; C += 0.25) {      // on the higher levels `side` only says whether the face has room
      if ((me ? w * C + 2 * Math.max(chip, w * C) : 3 * w * C) + 2 * MID > box.w) break;
      const H = box.h - Math.max(h * C + 15 * fs, me ? Math.max(...[D.his, D.mine].map(l => chipsHigh(l, fs))) : 0) - 12;
      for (let c = 34; c >= 9; c -= 0.25) {
        const pw = 2 * z.w * c + MID, ph = z.h * c, say = side ? box.w - pw - 10 : box.w; if (3 * z.w * c + 2 * MID > box.w || (me && pw + (D.third ? 10 + Math.max(chip, w * c) : 0) + (side ? 56 + 8 * fs : 0) > box.w)) continue;
        if (!me && side && say < 46 + 92 * fs) continue; const b = me ? 0 : tall(words, say, fs), top = side ? Math.max(ph, b) : me ? Math.max(ph, D.third ? Math.max(h * c + 15 * fs, chipsHigh(D.third, fs)) : 0) : b + 7 + ph; if (top > H) continue;
        const v = Math.min(c, C) + 0.4 * Math.max(c, C) + (me && side ? 1.5 : 0); if (!best || v > best.v + 0.01) best = { v, c, C, side, say: Math.min(say, 340), top: Math.ceil(top) }; break;
      }
    }
    // a narrow plate, as on a sideways phone: the Voice's way and the player's stand below each other, the picture beside them, and what a friend says stands under the pair
    if (me && (!best || Math.min(best.c, best.C) < 11)) {
      const block = (l, C) => Math.max(h * C + 15 * fs, chipsHigh(l, fs)), face = 56 + 8 * fs;
      for (let C = 9; C <= 34 && Math.max(chip, w * C) + 16 + w * C <= box.w; C += 0.25) for (let c = 34; c >= 9; c -= 0.25) {
        const top = Math.max(z.h * c, 46 + 8 * fs) + (D.third ? 7 + block(D.third, C) : 0); if (3 * z.w * c + 2 * MID > box.w || 2 * z.w * c + MID + face > box.w || top + 9 + block(D.his, C) + block(D.mine, C) + 6 > box.h) continue;
        const v = Math.min(c, C) + 0.4 * Math.max(c, C); if (!best || v > best.v + 0.01) best = { v, c, C, side: true, say: 150, top: Math.ceil(top), narrow: true }; break;
      }
    }
    return best || { c: 9, C: 9, side: true, say: 150, top: 0 };
  }

  /* ---------- the run ---------- */
  const fits = (it, cards) => res(cards, it.data.ex) === it.data.ex.after, news = it => it.data.news;
  const verdict = (made, stands, one) => {
    const word = c => c === 'n' ? 'a piece' : W.word(c), who = one ? 'Your card' : 'Your cards', s = one ? 's' : '';
    return made === '' ? `${who} leave${s} this cell empty. The picture has ${word(stands)} here.` : stands === '' ? `${who} put${s} ${word(made)} here. The picture has nothing here.` : `${who} put${s} ${word(made)} here. The picture has ${word(stands)} here.`;
  };
  /** Readings side by side on the shown pair: l and r play towards the after in the middle. o: { bad: cell where r breaks, solo: only r plays } */
  const both = (it, l, r, n, o) => three(o.solo ? '' : after(l, it.data.ex, n, { id: 'x', step: o.step }), W.draw(goal(it.data.ex), null, { id: 'y', mark: o.bad }), after(r, it.data.ex, n, { id: 'w', step: o.step, mark: o.bad }), o.solo ? '<span class="twoways-mid"></span>' : mid(o.done ? 'ok' : 'right', o.done ? 'ok' : 'on'), mid(o.bad ? 'no' : o.done ? 'ok' : 'left', o.bad ? 'no' : o.done ? 'ok' : 'on'));
  function onPair(it, l, r) {
    const most = Math.max(l.length, r.length), cell = W.differ(run(r, it.data.ex), goal(it.data.ex)), steps = [{ at: 'ex', show: both(it, l, r, 0, {}), ok: true }];
    for (let n = 1; n <= most; n++) steps.push({ at: 'ex', show: both(it, l, r, n, { step: true }), ok: true });
    steps.push({ at: 'ex', show: both(it, l, r, most, { done: true, bad: cell }), ok: !cell }); return { steps, cell };
  }
  /** The same readings on the new picture, all at once. list: [{ at, who, cards }] */
  function onNew(it, e, list, o) {
    const most = Math.max(...list.map(x => x.cards.length)), cls = ['', 'mine', 'friend'], ends = list.map(x => run(x.cards, e)), steps = [];
    const put = (n, t, f) => list.forEach((x, i) => steps.push({ at: x.at, show: cap(x.who, after(x.cards, e, n, Object.assign({ id: 'hmf'[x.who] }, f ? f(i) : { step: n > 0 })), cls[x.who] + (f ? ' apart' : '')), ok: true, t }));
    put(0, 'new0'); for (let n = 1; n <= most; n++) put(n, 'new' + n);
    const cell = list.length > 1 ? W.differ(ends[0], ends[1]) : null; put(9, 'end', () => ({ mark: o && o.quiet ? null : cell })); return steps;
  }

  /* ---------- the place ---------- */
  const P = TR.place({
    id: 'twoways', name: 'Two ways', version: 1, ruleFits: true,
    how: 'More than one way fits the pair at the top. Place a card for a way that fits just as well as the Voice’s, but ends differently in the new picture. Higher up you see the ways, and you find the picture on which they end differently.',
    levels: ['Fell or flipped?', 'Colour or place?', 'Two cards, two ways', 'Which picture decides?', 'Nearly the same', 'Two or three ways'],
    ideas: [], script: {}, controls: () => null,

    start: it => pick(it) ? { at: null } : { cards: [], open: null },
    plate(it, w, box) {
      const L = layout(it, box), p = parts(it, w), D = it.data, col = (k, html, cls) => `<div class="${cls}" data-at="${k}">${html}</div>`;
      const row = pick(it) ? `<div class="twoways-three wide">${col('his', p.his, 'twoways-l')}${mid('left')}${col('new', p.new, 'twoways-m')}${mid('right')}${col('mine', p.mine, 'twoways-r')}</div>` : three(`<div data-at="his">${p.his}</div>`, `<div data-at="new">${p.new}</div>`, `<div data-at="mine">${p.mine}</div>`, mid('left'), mid('right'));
      return `<div class="twoways ${pick(it) ? 'pick ' : ''}${L.narrow ? 'narrow ' : ''}${L.side ? 'side' : 'over'}" style="--c:${L.c}px;--n:${L.C}px;--say:${L.say.toFixed(0)}px;--top:${L.top}px"><div class="twoways-top" data-at="ex">${pick(it) ? ahead(it) : `<div class="twoways-talk">${bubble(it)}${pairOf(it)}</div>`}</div><div class="twoways-low">${row}</div></div>`;
    },
    tools(it, w, box) {
      if (!pick(it)) return O.tools(shim(it), w, box);
      const D = it.data, z = D.opts.map(e => W.size(at(e))), w1 = Math.max(...z.map(q => q.w)), h1 = Math.max(...z.map(q => q.h)), g = cols => Math.min((box.w - 6 * (cols - 1)) / cols - 9, 260) / w1, r = cols => ((box.h - 6 - 6 * (4 / cols - 1)) * cols / 4 - 10) / h1, fit = [[2, 1.15], [4, 1]].map(([c, more]) => [Math.min(g(c), r(c), 30), c, more]).sort((a, b) => b[0] * b[2] - a[0] * a[2])[0];      // two and two, unless four in a row are clearly bigger
      return `<div class="twoways-opts" style="--g:${fit[0].toFixed(2)}px;grid-template-columns:repeat(${fit[1]},minmax(0,1fr))">${D.opts.map((e, i) => `<button class="card-btn twoways-opt${w.at === i ? ' on' : ''}" data-do="o${i}" aria-pressed="${w.at === i}" aria-label="Picture ${i + 1}. ${esc(W.say(at(e)))}">${W.draw(at(e), null, { id: 'o' + i })}</button>`).join('')}</div>`;
    },
    toolsHeight: (it, v) => pick(it) ? (v.wide ? 148 : v.h < 600 ? 190 : v.h < 700 ? 206 : v.h < 800 ? 236 : 272) : v.wide ? (v.h < 350 ? 148 : 198) : v.h < 600 ? 198 : v.h < 700 ? 247 : 282,
    tap(it, w, id) {
      if (!pick(it)) return O.tap(shim(it), w, id);
      const i = /^o[0-3]$/.test(id) ? +id[1] : -1; return i < 0 || i === w.at ? w : { at: i };
    },
    main: (it, w) => ({ label: 'Check', ready: pick(it) ? w.at !== null : w.cards.length > 0, final: true, why: pick(it) ? 'Tap one of the four pictures first.' : 'Place a card first.' }),
    value: (it, w) => pick(it) ? w.at : w.cards,
    fill: (it, a) => pick(it) ? { at: a } : { cards: a, open: null },
    judge(it, a) { const D = it.data; if (pick(it)) { const e = D.opts[a]; if (!e) return { right: false }; const l = [D.his, D.mine].concat(D.third ? [D.third] : []).map(c => res(c, e)); return { right: new Set(l).size === l.length }; } return { right: a.length > 0 && a.length <= D.max && fits(it, a) && res(a, D.news) !== res(D.his, D.news) }; },
    same(it, a, b) { if (pick(it)) return a === b; const all = c => res(c, it.data.ex) + ' ' + res(c, it.data.news); return a.length > 0 && b.length > 0 && all(a) === all(b); },
    keys: (it, w) => pick(it) ? { 1: 'o0', 2: 'o1', 3: 'o2', 4: 'o3' } : O.keys(shim(it), w),
    looks: it => pick(it) ? [{ at: 0 }] : [{ cards: [], open: (it.data.tray.find(t => t[1]) || [null])[0] }],
    run(it, a) {
      const D = it.data, right = this.judge(it, a).right;
      if (pick(it)) {
        const e = D.opts[a], list = [{ at: 'his', who: 0, cards: D.his }, { at: 'mine', who: 1, cards: D.mine }].concat(D.third ? [{ at: 'third', who: 2, cards: D.third }] : []), pair = onPair(it, D.his, D.mine).steps, steps = pair.concat({ at: 'ex', show: ahead(it), ok: true }, onNew(it, e, list, { quiet: !right }));
        if (right) return { end: 'right', say: D.win, steps };
        const l = list.map(x => res(x.cards, e)), [i, j] = l[0] === l[1] ? [0, 1] : l[0] === l[2] ? [0, 2] : [1, 2];
        steps.push({ at: list[j].at, show: null, ok: false });
        return { end: 'breaks', say: D.third ? `Here ${WHO[i]} and ${WHO[j]} end the same. It can’t tell them apart.` : 'Here both end the same. This picture can’t decide.', steps };
      }
      const p = onPair(it, D.his, a);
      if (p.cell) return { end: 'breaks', say: verdict(W.at(run(a, D.ex), ...p.cell), W.at(goal(D.ex), ...p.cell), a.length === 1), steps: p.steps };
      const list = [{ at: 'his', who: 0, cards: D.his }, { at: 'mine', who: 1, cards: a }], steps = p.steps.concat(onNew(it, D.news, list));
      if (right) return { end: 'right', say: TR.same(a, it.answer) ? D.win : 'That fits, too, and it ends differently.', steps: steps.concat({ at: 'ex', show: `<div class="twoways-talk">${bubble(it, 'sunk')}${pairOf(it)}</div>`, ok: true }) };
      return { end: 'breaks', say: TR.same(a, D.his) ? 'That is the Voice’s own way. Find another one.' : 'It fits, but it ends just like the Voice’s way.', steps: steps.concat({ at: 'mine', show: null, ok: false }) };
    },
    tell(it) {
      const D = it.data; if (pick(it)) { const r = this.run(it, it.answer); return { say: D.why, steps: r.steps, work: this.fill(it, it.answer) }; }
      return { say: D.why, steps: onPair(it, D.his, it.answer).steps.concat(onNew(it, D.news, [{ at: 'his', who: 0, cards: D.his }, { at: 'mine', who: 1, cards: it.answer }]), { at: 'ex', show: `<div class="twoways-talk">${bubble(it, 'sunk', it.answer)}${pairOf(it)}</div>`, ok: true }), work: this.fill(it, it.answer) };
    },
    demo: it => [{ at: 'ex', show: pairOf(it, { blank: true }), ok: true, t: 0 }, { at: 'ex', show: pairOf(it, { arrive: true }), ok: true }],
    refuted(it, a) { if (this.judge(it, a).right) return null; if (pick(it)) return { at: 'new' }; const cell = W.differ(run(a, it.data.ex), goal(it.data.ex)); return cell ? { at: 'ex', cell } : { at: 'mine' }; },
    why: it => it.data.why,
    words(it, w) {
      const D = it.data, S = e => W.say(at(e)), pair = `Shown pair, before. ${S(D.ex)} After. ${W.say(goal(D.ex))}`;
      if (pick(it)) return `${pair} The Voice says: ${W.tell(D.his)}. You say: ${W.tell(D.mine)}.${D.third ? ` A friend says: ${W.tell(D.third)}.` : ''} ${w.at === null ? 'No picture chosen yet.' : `Picture ${w.at + 1} is chosen. ${S(D.opts[w.at])}`}`;
      return `${pair} The Voice says: ${W.tell(D.his)}. New picture. ${S(D.news)} The Voice’s way ends like this. ${W.say(run(D.his, D.news))} ` + (w.cards.length ? `Your cards: ${W.tell(w.cards)}. Your way ends like this. ${W.say(run(w.cards, D.news))}` : 'No cards placed yet.');
    },
    thumb(it, box) {
      const D = it.data, e = pick(it) ? D.opts[it.answer] : D.news, l = [run(D.his, e), at(e), run(pick(it) ? D.mine : it.answer, e)], z = W.size(l[1]), k = Math.min(42 / z.w, 60 / z.h), put = (s, x) => `<g transform="translate(${x + (42 - z.w * k) / 2} ${((72 - z.h * k) / 2).toFixed(1)})">${W.draw(s, { w: z.w * k, h: z.h * k }, { still: true })}</g>`;
      return `<svg viewBox="0 0 160 72" width="${box.w}" height="${box.h}" role="img" aria-label="${esc(D.why)}">${put(l[0], 2)}<path class="gr-to" d="M57 36H49M53 32 49 36 53 40"/>${put(l[1], 59)}<path class="gr-to" d="M103 36H111M107 32 111 36 107 40"/>${put(l[2], 116)}</svg>`;
    }
  });

  /* ---------- making and checking ---------- */
  const singles = tray => O.singles(tray), asks = tray => singles(tray).filter(c => c[0] === 'crowd' || c[1] === 'most'), calm = (l, cards) => cards.every(c => l.every(e => !W.tie(c, at(e)))), diff = (a, b) => { let n = 0; for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) n++; return n; };
  const steady = (cards, e) => W.play(cards, at(e)).every(x => !W.tie(x.card, x.prev)), busy = (cards, e) => W.play(cards, at(e)).every(x => text(x.prev) !== text(x.state));
  const pic = e => ({ before: e[0], lamp: e[1] || null });
  /** spec: { his, mine, like?, ways?, clear?, tray, ex: [text, lamp], new: [text, lamp] or a function that makes one, why, win, d } → item part, or null: the two readings must make the same of the shown picture and something else of the new one
      (two cells at least); no shorter reading fits the pair; nobody meets a tie for "most common" or "fullest"; and at most one card in four is right by luck.
      like: a third reading that fits the pair and ends like the Voice's on the new picture. Whoever stops at "it fits" builds that one, so it is the wrong door. ways: how many cards fit the pair, the Voice's included · clear: a step that is in every way that fits */
  P.build = function (sp) {
    if (!sp.ex || !sp.ex[0] || !sp.new) return null;
    const ex = pic(sp.ex), { his, mine, like, tray } = sp, max = his.length, end = res(his, ex), ones = singles(tray), look = asks(tray);
    if (end !== res(mine, ex) || diff(end, ex.before) < 3 || (like && res(like, ex) !== end) || !calm([ex], look) || ![his, mine].concat(like ? [like] : []).every(c => steady(c, ex) && busy(c, ex))) return null;
    const good1 = e => { const v = res(his, e); return e.before !== ex.before && diff(v, res(mine, e)) > 1 && diff(v, e.before) > 1 && (!like || res(like, e) === v) && calm([e], look) && [his, mine].every(c => steady(c, e)); };
    let nw = null; for (let i = 0; i < (typeof sp.new === 'function' ? 60 : 1) && !nw; i++) { const e = typeof sp.new === 'function' ? sp.new() : sp.new; if (e && e[0] && good1(pic(e))) nw = pic(e); } if (!nw) return null;
    if (max > 1 && look.length && ones.some(c => look.some(q => [[c, q], [q, c]].some(w => !steady(w, ex) || !steady(w, nw))))) return null;      // no way that somebody can lay meets a tie
    const all = O.search(tray, at(ex), W.parse(end, ex.lamp), max), good = all.filter(c => res(c, nw) !== res(his, nw)); if ((max > 1 && all.some(c => c.length < max)) || (sp.ways && all.length !== sp.ways) || (sp.clear && !all.every(c => c.some(q => TR.same(q, sp.clear))))) return null;
    if (max === 1 && good.length / ones.length > 0.25) return null;
    // without a third reading the wrong door is the nearest miss: ends differently, and nearly fits: as many pieces, few of them in the wrong place
    const miss = like ? { c: like } : (max === 1 ? ones.map(c => [c]) : ones.flatMap(c => [mine.slice(0, 1).concat([c]), [c].concat(mine.slice(1)), his.slice(0, 1).concat([c]), [c].concat(his.slice(1))])).map(c => ({ c, n: diff(res(c, ex), end) })).filter(x => x.n && res(x.c, nw) !== res(his, nw) && busy(x.c, ex)).map(x => Object.assign(x, { n: x.n + 2 * Math.abs(run(x.c, ex).p.length - W.parse(end).p.length) })).sort((a, b) => a.n - b.n)[0];
    return { ask: 'Find another way that fits, and that ends differently below.', answer: mine, trap: miss ? { move: 'fits', answer: miss.c } : null, d: sp.d === undefined ? 0.5 : sp.d, data: { ex: { before: ex.before, after: end, lamp: ex.lamp }, news: nw, his, tray, max, why: sp.why, win: sp.win } };
  };
  /** spec: { his, mine, third?, ex, opts: [[text, lamp] × 4], right: number, truth, why, win, d } → item part, or null: all readings make the same of the shown picture; exactly one of the four pictures parts them all;
      no two pictures alike, no ties */
  P.pick = function (sp) {
    if (!sp.ex || !sp.opts || sp.opts.some(e => !e)) return null;
    const ex = pic(sp.ex), opts = sp.opts.map(pic), ways = [sp.his, sp.mine].concat(sp.third ? [sp.third] : []), end = res(sp.his, ex);
    if (ways.some(c => res(c, ex) !== end || !busy(c, ex) || !steady(c, ex)) || diff(end, ex.before) < 3 || new Set(opts.map(e => e.before)).size < 4 || opts.some(e => e.before === ex.before)) return null;
    if (opts.some(e => ways.some(c => !steady(c, e)))) return null;
    const parts2 = opts.map(e => new Set(ways.map(c => res(c, e))).size); if (parts2.some((n, i) => (n === ways.length) !== (i === sp.right))) return null;
    const e = opts[sp.right], ends = ways.map(c => res(c, e)); if (ends.some((a, i) => ends.some((b, j) => j > i && diff(a, b) < 2))) return null;
    if (sp.odd) { const top = opts.map(o => W.most(at(o))); if (top.every((c, i) => i === sp.right || (c && c !== top[sp.right])) && new Set(top.filter((_, i) => i !== sp.right)).size === 1) return null; }      // odd: the right picture must not be the only one with another colour in the lead
    // the most tempting of the others: the one that looks least like the shown picture
    const trap = opts.map((o, i) => ({ i, n: (o.lamp !== ex.lamp ? 6 : 0) + diff(o.before, ex.before) })).filter(o => o.i !== sp.right).sort((a, b) => b.n - a.n)[0].i;
    return { ask: sp.third ? 'All three fit. On which picture do they all end differently?' : 'Both ways fit the pair. On which picture do they end differently?', answer: sp.right, trap: { move: 'settle', answer: trap }, d: sp.d === undefined ? 0.5 : sp.d, data: { ex: { before: ex.before, after: end, lamp: ex.lamp }, his: sp.his, mine: sp.mine, third: sp.third || null, opts, why: sp.why, win: sp.win } };
  };
  Object.assign(P, { res: (cards, e) => res(cards, pic(e)), calm, steady: (cards, e) => steady(cards, pic(e)) });
})();
