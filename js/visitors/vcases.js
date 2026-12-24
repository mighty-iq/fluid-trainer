/* Visitor: Cases you can't prepare for. An everyday choice in two lanes of small discs: what is spent already (struck through), what goes out (hollow, minus), what comes in (full, plus).
   Tap the better choice and the one reason that decides it. Two reasons speak for each choice; of the two for the better one, one says something the story contradicts.
   Everything on the plate is html in sizes that CSS counts from --d and --f, so that `tell` (which gets no box) can hand out pieces that fit. */
(function () {
  'use strict';
  const TR = globalThis.TR, esc = TR.esc, sum = a => a.reduce((s, x) => s + x, 0), fs = () => (TR.ui && TR.ui.fs) || 1, sg = n => (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n);

  /* cols: [text over the column, how many columns it spans] · gone: spent before the choice, the same in both lanes · rows: what differs from now on, column by column
     why: [speaks for choice, text, why it doesn't decide (null: it does)] */
  const CASES = {
    v1: { story: 'Mona has dug 5 hours for a garden pond. It needs 4 more. A free plastic pond, just as good, would take 1 hour.', unit: 'hours', names: ['Keep digging', 'Plastic pond'], gone: 5, lead: 'Hours', cols: [['so far', 1], ['still to do', 1]], rows: [[-4], [-1]], choice: 1, reason: 1,
      why: [[0, '5 hours done, only 4 to go', 'The 5 hours are gone either way.'], [1, '1 hour is less than 4', null], [0, 'A dug pond is better', 'The plastic pond is just as good.'], [1, 'The plastic one takes no time', 'It takes 1 hour.']],
      tell: 'The 5 hours are gone either way. From now on it is 4 hours against 1, for the same pond.' },
    v2: { story: 'A museum opens on 4 evenings. A guard by the vases costs 1 coin each evening. With no guard, a vase worth 8 coins will break on one evening.', unit: 'coins', names: ['Pay the guard', 'No guard'], gone: 0, lead: 'Evening', cols: [['1', 1], ['2', 1], ['3', 1], ['4', 1]], rows: [[-1, -1, -1, -1], [0, 0, 0, -8]], choice: 0, reason: 2,
      why: [[1, 'Mostly nothing breaks', 'On one evening 8 coins are gone.'], [1, '4 payments for only 1 vase', 'That counts how often, not how much.'], [0, 'The guard costs 4, the vase 8', null], [0, 'A vase breaks every evening', 'It breaks on one evening of the four.']],
      tell: 'All four evenings count: the guard costs 4 coins, the broken vase 8. Mostly nothing breaks, and the guard still pays off.' },
    v3: { story: 'You help at the library for 4 days. Offer A: 3 coins a day. Offer B: 1 coin, then each day double the day before.', unit: 'coins', names: ['Offer A', 'Offer B'], gone: 0, lead: 'Day', cols: [['1', 1], ['2', 1], ['3', 1], ['4', 1]], rows: [[3, 3, 3, 3], [1, 2, 4, 8]], choice: 1, reason: 3,
      why: [[0, 'On day 1 A gives 3, B only 1', 'That is day 1 only. All four days count.'], [0, 'After 2 days A is ahead', 'That is two days only. All four count.'], [1, 'B gives 20, A gives 12', 'B gives 1, 2, 4 and 8. That is 15.'], [1, 'B gives 15, A gives 12', null]],
      tell: 'A gives 12 in all. B gives 1, 2, 4, 8: 15. Its last day alone is more than its first three days together.' },
    v4: { story: 'A museum club keeps boxes in one of its rooms. A painter would pay 5 coins a month for that room. A garage for the boxes costs 2.', unit: 'coins', names: ['Leave the boxes', 'Rent a garage'], gone: 0, lead: 'A month', cols: [['garage', 1], ['painter', 1]], rows: [[0, 0], [-2, 5]], choice: 1, reason: 0,
      why: [[1, 'The painter pays 5, a garage takes 2', null], [0, 'The room costs less than a garage', 'That leaves out the 5 coins from the painter.'], [1, '7 coins come in, nothing goes out', '5 come in, and 2 go out.'], [0, 'The painter pays only 2', 'The painter pays 5.']],
      tell: 'The room isn’t free: with boxes in it, the painter’s 5 coins stay away. With a garage, 5 come in and 2 go out.' },
    v5: { story: 'A choir paid 6 coins for a table at a market. That money is gone. Staying longer costs 4 for light and brings in 3 for cards.', unit: 'coins', names: ['Go home', 'Stay longer'], gone: 6, lead: 'Coins', cols: [['table', 1], ['light', 1], ['cards', 1]], rows: [[0, 0], [-4, 3]], choice: 0, reason: 3,
      why: [[1, 'The 6 coins are already paid', 'The 6 coins are gone either way.'], [1, 'Cards bring in more than light costs', 'Cards bring in 3, light costs 4.'], [0, 'Going home brings back the 6', 'Nothing brings back the 6 coins.'], [0, 'Light costs more than cards bring in', null]],
      tell: 'The 6 coins are gone either way. Staying pays 4 to get 3: one coin worse than going home.' },
    v6: { story: 'Sam can copy the band’s songs by hand in 4 evenings. A shop does it for 3 coins. An evening of playing music earns Sam 2 coins.', unit: 'coins', names: ['Pay the shop', 'Copy by hand'], gone: 0, lead: 'Coins', cols: [['shop', 1], ['4 evenings', 4]], rows: [[-3, 2, 2, 2, 2], [0, 0, 0, 0, 0]], choice: 0, reason: 1,
      why: [[1, 'Own work costs nothing', 'That leaves out what the 4 evenings could earn.'], [0, '4 evenings earn 8, the shop takes 3', null], [1, 'One evening earns 2, the shop takes 3', 'That is one evening. Copying takes four.'], [0, 'The shop does it for nothing', 'The shop takes 3 coins.']],
      tell: 'Copying isn’t free: it takes 4 evenings that could earn 8 coins. The shop takes only 3.' },
    v7: { story: 'A garden group leaves a 3-coin lamp outside for 4 weeks. A locked box costs 2 coins a week. With no box, the lamp will be stolen one week.', unit: 'coins', names: ['Rent the box', 'No box'], gone: 0, lead: 'Week', cols: [['1', 1], ['2', 1], ['3', 1], ['4', 1]], rows: [[-2, -2, -2, -2], [0, 0, 0, -3]], choice: 1, reason: 2,
      why: [[0, 'Safe is always better', 'Here the safe way costs more than the loss.'], [1, 'The box costs 8 a week', 'It costs 2 a week, and 8 for all four.'], [1, '4 weeks of box cost more than the lamp', null], [0, '1 week of box costs less than the lamp', 'That is one week. The lamp is outside for four.']],
      tell: 'Four weeks of box cost 8 coins, losing the lamp costs 3. Here the safe way costs more than the loss.' },
    v8: { story: 'You help at the town hall for 3 days. Offer A: 3 coins a day. Offer B: 1 coin, then each day double the day before.', unit: 'coins', names: ['Offer A', 'Offer B'], gone: 0, lead: 'Day', cols: [['1', 1], ['2', 1], ['3', 1]], rows: [[3, 3, 3], [1, 2, 4]], choice: 0, reason: 0,
      why: [[0, 'A gives 9, B gives 7', null], [1, 'Doubling always wins', 'In three days it only gets to 7.'], [1, 'On day 3 B gives 4, A only 3', 'That is day 3 only. All three days count.'], [0, 'B gives 1 every day', 'B gives 1, then 2, then 4.']],
      tell: 'A gives 9. B gives 1, 2, 4: only 7. One day more and B would win, 15 against 12.' }
  };
  const tie = s => s.replace(/(\d) (?=(?:coins?|hours?|evenings?|weeks?|days?)\b)/g, '$1\u00a0').replace(/(Offer|day|gives|only|earns?|takes|pays|costs) (?=[AB1-9]\b)/g, '$1\u00a0');      // a number and its unit stay on one line
  const part = k => { const c = CASES[k]; return { ask: 'Which is better from now on? Then tap the reason that decides it.', retry: false, answer: { choice: c.choice, reason: c.reason }, data: { story: tie(c.story), unit: c.unit, names: c.names.map(tie), gone: c.gone, lead: c.lead, cols: c.cols, rows: c.rows, reasons: c.why.map(w => ({ for: tie(c.names[w[0]]), side: w[0], text: tie(w[1]), no: w[2] })), tell: c.tell } }; };

  /* ---------- the two lanes ---------- */
  const disc = (kind, k, cls) => `<i class="vcases-t vcases-${kind}${cls ? ' vcases-' + cls : ''}" data-k="${k}"></i>`;
  const width = n => Math.max(1, Math.ceil(n / 2));      // discs stand two high
  /** The discs of a lane, one list per column: [{ n, kind, k }] */
  const lane = (d, r) => (d.gone ? [{ n: d.gone, kind: 'gone', say: String(d.gone) }] : []).concat(d.rows[r].map(x => ({ n: Math.abs(x), kind: x < 0 ? 'out' : 'in', say: sg(x) }))).map((c, i) => Object.assign(c, { i }));
  const slots = d => { const a = lane(d, 0), b = lane(d, 1); return a.map((c, i) => width(Math.max(c.n, b[i].n))); };
  /** step 0: as in the puzzle · 1: what is spent fades · 2: a coin that goes out takes one that comes in with it · 3: what is left stands in one line, with its sum · 4: the better lane has its tick */
  function lanes(d, step, best) {
    const W = slots(d), least = d.cols.reduce((a, c) => { for (let i = 0; i < c[1]; i++) a.push(c[0].length / c[1]); return a; }, []);
    const grid = `grid-template-columns:var(--n) ${W.map((w, i) => `minmax(calc(var(--d)*${w}),max-content)`).join(' ')} 1fr`;
    const head = `<div class="vcases-l vcases-h" style="${grid}">${step >= 3 ? '<span></span><span style="grid-column:2/-1">from now on, in all</span></div>' : `<span>${esc(d.lead)}</span>${d.cols.map(c => `<span style="grid-column:span ${c[1]}">${esc(c[0])}</span>`).join('')}<span></span></div>`}`;
    const row = r => {
      const L = lane(d, r), s = sum(d.rows[r]), out = [], inn = [];
      L.forEach(c => { for (let j = 0; j < c.n; j++) (c.kind === 'out' ? out : c.kind === 'in' ? inn : []).push(`${r}_${c.i}_${j}`); });
      const pairs = Math.min(out.length, inn.length), dead = new Set(out.slice(out.length - pairs).concat(inn.slice(inn.length - pairs)));
      const name = `<b class="vcases-n">${esc(d.names[r])}</b>`, tail = `<span class="vcases-sum" data-at="sum${r}">${step >= 3 ? total(d, r) : ''}</span>`, tick = `<span class="vcases-tick" data-at="tick${r}">${step >= 4 && r === best ? OK : ''}</span>`;
      if (step >= 3) return `<div class="vcases-l vcases-bar" style="grid-template-columns:var(--n) auto 1fr">${name}<span class="vcases-g">${(s < 0 ? out : inn).slice(0, Math.abs(s)).map(k => disc(s < 0 ? 'out' : 'in', k)).join('') || '<i class="vcases-0"></i>'}</span><span class="vcases-end">${tail}${tick}</span></div>`;
      return `<div class="vcases-l" style="${grid}">${name}${L.map(c => `<span class="vcases-s${c.kind === 'gone' && step ? ' vcases-faded' : ''}"><span class="vcases-g">${Array.from({ length: c.n }, (_, j) => { const k = `${r}_${c.i}_${j}`; return disc(c.kind, k, step === 2 && dead.has(k) ? 'dead' : ''); }).join('') || '<i class="vcases-0"></i>'}</span><small>${c.say}</small></span>`).join('')}<span class="vcases-end">${tail}${tick}</span></div>`;
    };
    return head + row(0) + row(1);
  }
  const OK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m4 13 5 5L20 6"/></svg>', NO = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';
  const total = (d, r) => `<b class="num">${sg(sum(d.rows[r]))}</b>`;
  const deciding = item => `${OK}<span>${esc(item.data.reasons[item.answer.reason].text)}</span>`;

  /* ---------- sizes: the story and the lanes have to fit the box ---------- */
  /** The longer line of a name, cut in two where it is best. */
  const half = x => { const w = x.split(' '); return Math.min(x.length > 8 ? 99 : x.length, ...w.slice(1).map((_, i) => Math.max(w.slice(0, i + 1).join(' ').length, w.slice(i + 1).join(' ').length)), w.length === 1 ? x.length : 99); };
  function sizes(d, w, h, told) {
    const F = fs(), W = slots(d), long = Math.max(...W.map((x, i) => x)), cols = sum(W); let best = null;
    for (let k = 1.32; k > 0.72 && !best; k -= 0.02) {
      const f = 16 * F * k, lines = Math.ceil(d.story.length * f * 0.535 / (w - 4) + 0.35), n = Math.min(w * 0.31, 6 + 14 * F * Math.min(1.2, k) * 0.585 * Math.max(...d.names.concat(d.lead).map(half))), small = 12 * F * Math.min(1.25, k);
      const disc = Math.min(24, Math.floor((w - n - 20 - (W.length + 1) * 9) / Math.max(cols, 5)), Math.round(15 * Math.min(1.5, k * 1.05)));
      const row = Math.max(2 * disc + small * 1.25, 14 * F * Math.min(1.2, k) * 2.3) + 9, all = lines * f * 1.36 + 10 + small * 1.5 + 2 * row + 8 + (told ? 15 * F * Math.min(1.2, k) * 2.5 + 14 : 0);
      if (disc >= 12 && all <= h) best = { f, n, small, disc, name: 14 * F * Math.min(1.2, k), row };
    }
    return best || { f: 12.5 * F, n: 74, small: 10.5 * F, disc: 11, name: 12 * F, row: 40 };
  }

  const place = TR.place({
    id: 'vcases', name: 'Small decisions', version: 1, visitor: true,
    how: 'Tap one of the two choices, then one of the four reasons, then Done. The discs show the numbers of the story: a minus goes out, a plus comes in, struck through is spent already.',
    levels: ['Case 1', 'Case 2', 'Case 3', 'Case 4', 'Case 5', 'Case 6'],
    script: Object.fromEntries(Object.keys(CASES).map(k => [k, () => part(k)])),
    start: () => ({ choice: null, reason: null }),
    plate(item, work, box) {
      const d = item.data, w = Math.min(box.w, 640), z = sizes(d, w, box.h, !!work.told), px = x => Math.round(x * 10) / 10 + 'px';
      return `<div class="vcases-p" style="width:${w}px;--f:${px(z.f)};--n:${px(z.n)};--s:${px(z.small)};--d:${z.disc}px;--nf:${px(z.name)};--row:${px(z.row)}"><p class="vcases-story">${esc(d.story)}</p><div class="vcases-lanes" data-at="lanes">${lanes(d, work.told ? 4 : 0, item.answer.choice)}</div>${work.told ? `<p class="vcases-why" data-at="why">${deciding(item)}</p>` : ''}</div>`;
    },
    tools(item, work, box) {
      const d = item.data;
      return `<div class="vcases-tools${box.h > 160 ? ' vcases-roomy' : ''}"><div class="vcases-two" role="group" aria-label="The better choice">${d.names.map((n, i) => `<button class="card-btn vcases-c" data-do="choice${i}" data-at="choice${i}" aria-pressed="${work.choice === i}">${esc(n)}</button>`).join('')}</div><div class="vcases-four" role="group" aria-label="The reason that decides it">${d.reasons.map((r, i) => `<button class="card-btn vcases-r" data-do="reason${i}" data-at="reason${i}" aria-pressed="${work.reason === i}">${esc(r.text)}</button>`).join('')}</div></div>`;
    },
    toolsHeight(item, view) { const F = fs(); return view.wide ? 148 : F > 1.2 ? 218 : view.h >= 700 ? 186 : 150; },
    tap(item, work, id) {
      const m = /^(choice|reason)([0-3])$/.exec(id); if (!m) return work; const i = +m[2]; if (m[1] === 'choice' && i > 1 || work[m[1]] === i) return work;
      return Object.assign({}, work, { [m[1]]: i });
    },
    main: (item, work) => ({ label: 'Done', ready: work.choice !== null && work.reason !== null, final: true, why: work.choice === null ? 'Tap one of the two choices first.' : 'Now tap the reason that decides it.' }),
    value: (item, work) => ({ choice: work.choice, reason: work.reason }),
    fill: (item, a) => ({ choice: a.choice, reason: a.reason }),
    judge: (item, a) => ({ right: !!a && a.choice === item.answer.choice && a.reason === item.answer.reason }),
    keys: () => ({ 1: 'choice0', 2: 'choice1', 3: 'reason0', 4: 'reason1', 5: 'reason2', 6: 'reason3' }),
    run(item, a, work) {
      const d = item.data, best = item.answer.choice, other = 1 - best, steps = [{ at: 'sum0', show: total(d, 0), ok: true }, { at: 'sum1', show: total(d, 1), ok: true }];
      const amount = r => { const s = sum(d.rows[r]); return d.unit === 'hours' ? `${Math.abs(s)} hour${Math.abs(s) === 1 ? '' : 's'}` : sg(s); };
      if (a.choice !== best) return { end: 'breaks', say: `From now on ${d.names[other]} comes to ${amount(other)}, ${d.names[best]} to ${amount(best)}.`, steps: steps.concat({ at: 'tick' + other, show: NO, ok: false }), work };
      steps.push({ at: 'tick' + best, show: OK, ok: true });
      if (a.reason !== item.answer.reason) return { end: 'breaks', say: d.reasons[a.reason] ? d.reasons[a.reason].no : 'A reason is missing.', steps: steps.concat({ at: 'reason' + a.reason, ok: false }), work };
      return { end: 'right', say: `From now on: ${amount(best)} against ${amount(other)}.`, steps: steps.concat({ at: 'reason' + a.reason, ok: true }), work };
    },
    tell(item) {
      const d = item.data, best = item.answer.choice, mixed = d.rows.some(r => r.some(x => x > 0) && r.some(x => x < 0)), list = [0].concat(d.gone ? [1] : [], mixed ? [2] : [], [3, 4]);
      const steps = list.map((s, t) => ({ t, at: 'lanes', show: lanes(d, s, best), ok: true })); steps.splice(1, 0, { t: 0, at: 'why', show: '', ok: true }); steps.push({ t: list.length, at: 'why', show: deciding(item), ok: true });
      return { say: place.why(item), steps, work: { choice: best, reason: item.answer.reason, told: true } };
    },
    refuted(item, a) { return a && a.choice !== item.answer.choice ? { at: 'sum' + (a.choice === null || a.choice === undefined ? 0 : a.choice) } : a && a.reason !== item.answer.reason ? { at: 'lanes' } : null; },
    why: item => item.data.tell,
    words(item, work) {
      const d = item.data, heads = d.cols.reduce((a, c) => { for (let i = 0; i < c[1]; i++) a.push(c[1] > 1 ? `${c[0]}, number ${i + 1}` : /^\d+$/.test(c[0]) ? `${d.lead.toLowerCase()} ${c[0]}` : c[0]); return a; }, []), val = c => c.kind === 'gone' ? `${c.n} spent already` : c.n === 0 ? 'nothing' : `${c.n} ${c.kind === 'out' ? 'out' : 'in'}`;
      return `${d.story} In ${d.unit}: ${[0, 1].map(r => `${d.names[r]}: ${lane(d, r).map((c, i) => `${heads[i]}, ${val(c)}`).join('; ')}.`).join(' ')}${work.choice === null ? '' : ` Chosen: ${d.names[work.choice]}.`}${work.reason === null ? '' : ` Reason: ${d.reasons[work.reason].text}.`}`;
    },
    /** The two sums as thick lanes; the better one has the tick. */
    thumb(item, box) {
      const d = item.data, s = d.rows.map(sum), most = Math.max(...s.map(Math.abs), 1), L = 96;
      return `<svg viewBox="0 0 152 106" width="${box.w}" height="${box.h}" aria-hidden="true">${s.map((x, r) => { const y = r ? 62 : 14, w = Math.max(10, Math.abs(x) / most * L); return (x === 0 ? `<circle class="vcases-th0" cx="13" cy="${y + 15}" r="5"/>` : `<rect class="${x < 0 ? 'vcases-thout' : 'vcases-thin'}" x="5" y="${y}" width="${w.toFixed(1)}" height="30" rx="8"/>`) + (r === item.answer.choice ? `<path class="vcases-thok" d="M${116} ${y + 16}l9 9 18-20"/>` : ''); }).join('')}</svg>`;
    },
    /** The first page: a way that forks, and coins along both arms. */
    cover: () => ART.replace('<svg ', '<svg viewBox="0 0 300 200" '),
    picture: box => ART.replace('<svg ', `<svg viewBox="0 0 300 200" width="${box.w}" height="${box.h}" `)
  });
  const coin = (x, y, on) => `<circle class="${on ? 'vcases-thin' : 'vcases-aout'}" cx="${x}" cy="${y}" r="10"/><path class="${on ? 'vcases-asign' : 'vcases-asign out'}" d="M${x - 4.5} ${y}h9${on ? `M${x} ${y - 4.5}v9` : ''}"/>`;
  const ART = `<svg aria-hidden="true"><path class="vcases-road" d="M150 196V128C150 92 96 96 62 44M150 128C150 92 204 96 238 44"/><path class="vcases-mid" d="M150 192V132C150 96 96 98 66 50M150 132C150 96 204 98 234 50"/>${[[38, 24, 0], [62, 18, 0], [86, 24, 0], [214, 24, 1], [238, 18, 1], [262, 24, 0]].map(c => coin(...c)).join('')}<path class="vcases-post" d="M150 118V44"/><path class="vcases-arm" d="M146 50h-42l-12 12 12 12h42zM154 78h42l12 12-12 12h-42z"/><path class="vcases-post" d="M107 62h30M163 90h30"/></svg>`;
})();
