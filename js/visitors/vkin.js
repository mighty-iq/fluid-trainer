/* Visitor: Family words. One family of thirteen stays on the screen for all eight puzzles. Every puzzle brings an invented word for a relative and a few sentences that use it; the player taps the one it names for somebody else.
   The lines of the tree are drawn in a box of 336 × 100 that is stretched between the first and the third row, the people stand on it at the same places in per cent: so `tell`, which gets no box, can draw its ways. */
(function () {
  'use strict';
  const TR = globalThis.TR, esc = TR.esc, fs = () => (TR.ui && TR.ui.fs) || 1, W = 336, px = x => Math.round(x * 10) / 10 + 'px';

  /* ---------- the family: q square, o round; children from the oldest to the youngest ---------- */
  const WHO = { Bo: ['q', 1, 142], Na: ['o', 1, 194], Te: ['q', 2, 24], Ka: ['o', 2, 76], Du: ['q', 2, 142], Mi: ['o', 2, 194], Li: ['o', 2, 260], Ro: ['q', 2, 312], Su: ['o', 3, 24], Pa: ['q', 3, 76], Fe: ['o', 3, 168], Jo: ['q', 3, 260], Ve: ['o', 3, 312] };
  const HOME = [['Bo', 'Na', ['Ka', 'Du', 'Li']], ['Te', 'Ka', ['Su', 'Pa']], ['Du', 'Mi', ['Fe']], ['Li', 'Ro', ['Jo', 'Ve']]];
  const N = Object.keys(WHO), Y = n => (WHO[n][1] - 1) * 50, X = n => WHO[n][2], kind = n => WHO[n][0] === 'o' ? 'round' : 'square';
  const home = n => HOME.find(h => h[2].includes(n)), pair = n => HOME.find(h => h[0] === n || h[1] === n), parents = n => home(n) ? home(n).slice(0, 2) : [], kids = n => pair(n) ? pair(n)[2] : [], mate = n => pair(n) ? pair(n)[0] === n ? pair(n)[1] : pair(n)[0] : null, sibs = n => home(n) ? home(n)[2].filter(x => x !== n) : [];
  /** The shortest way from one person to another: [[step, person] …]; steps: P parent, C child, S husband or wife, B brother or sister. */
  function way(a, b) {
    let edge = [[a, []]]; const seen = new Set([a]);
    while (edge.length) {
      const next = [];
      for (const [n, path] of edge) for (const [s, list] of [['B', sibs(n)], ['P', parents(n)], ['C', kids(n)], ['S', mate(n) ? [mate(n)] : []]]) for (const m of list) if (!seen.has(m)) { const p = path.concat([[s, m]]); if (m === b) return p; seen.add(m); next.push([m, p]); }
      edge = next;
    }
    return null;
  }
  /** The way as a line along the tree. */
  function trail(a, b) {
    let at = a, d = `M${X(a)} ${Y(a)}`;
    for (const [s, m] of way(a, b)) {
      const h = s === 'P' ? home(at) : s === 'C' ? home(m) : home(at), mid = s === 'S' ? 0 : (X(h[0]) + X(h[1])) / 2, bar = s === 'S' ? 0 : Y(h[2][0]) - 22;
      d += s === 'S' ? `H${X(m)}` : s === 'B' ? `V${bar}H${X(m)}V${Y(m)}` : s === 'P' ? `V${bar}H${mid}V${Y(m)}H${X(m)}` : `H${mid}V${bar}H${X(m)}V${Y(m)}`;
      at = m;
    }
    return d;
  }
  /** What b is to a, in plain words, from the tree. */
  const REL = { P: a => `a parent of ${a}`, C: a => `a child of ${a}`, S: a => `married to ${a}`, B: a => `a brother or sister of ${a}`, PP: a => `a grandparent of ${a}`, CC: a => `a grandchild of ${a}`, PB: a => `a brother or sister of ${a}’s parent`, BC: a => `a child of ${a}’s brother or sister`, BS: a => `married to a brother or sister of ${a}`, SB: a => `a brother or sister of ${a}’s partner`, PBS: a => `married to a brother or sister of ${a}’s parent`, PBC: a => `a cousin of ${a}`, SP: a => `a parent of ${a}’s partner`, CS: a => `married to a child of ${a}`, SBC: a => `a child of a brother or sister of ${a}’s partner`, SBS: a => `married to a brother or sister of ${a}’s partner` };
  const relation = (a, b) => { const k = way(a, b).map(s => s[0]).join(''); return REL[k] ? REL[k](a) : `related to ${a}`; };

  /* says: [who, whose, holds] · is: what the word means */
  const WORDS = {
    v1: { word: 'toma', ego: 'Fe', answer: 'Mi', says: [['Na', 'Ka', 1], ['Li', 'Jo', 1], ['Bo', 'Ka', 0], ['Li', 'Pa', 0]], is: 'the mother', why: 'A toma is the mother. For Fe that is Mi.' },
    v2: { word: 'veki', ego: 'Du', answer: 'Ka', says: [['Su', 'Pa', 1], ['Jo', 'Ve', 1], ['Pa', 'Su', 0]], is: 'an older brother or sister', why: 'A veki is an older brother or sister. The oldest stands on the left, so for Du it is Ka.' },
    v3: { word: 'sulo', ego: 'Su', answer: 'Li', says: [['Ka', 'Jo', 1], ['Li', 'Fe', 1], ['Du', 'Jo', 0], ['Mi', 'Jo', 0]], is: 'a sister of the mother or father', why: 'A sulo is a sister of the mother or father, not an aunt who married in. For Su that is Li.' },
    v4: { word: 'rann', ego: 'Ka', answer: 'Jo', says: [['Jo', 'Du', 1], ['Pa', 'Li', 1], ['Jo', 'Li', 0], ['Ve', 'Du', 0]], is: 'a nephew, the son of a brother or sister', why: 'A rann is a nephew, the son of a brother or sister. Pa is Ka’s own son, so it is Jo.' },
    v5: { word: 'dako', ego: 'Jo', answer: 'Te', says: [['Ro', 'Pa', 1], ['Te', 'Fe', 1], ['Du', 'Ve', 0], ['Mi', 'Pa', 0]], is: 'the husband of an aunt', why: 'A dako is the husband of an aunt. Du is an uncle too, but he was born into the family. For Jo it is Te.' },
    v6: { word: 'nebu', ego: 'Su', answer: 'Jo', says: [['Fe', 'Jo', 1], ['Ve', 'Pa', 1], ['Fe', 'Ve', 0], ['Ve', 'Jo', 0]], is: 'a cousin of the other shape', why: 'A nebu is a cousin of the other shape: for a girl a boy. Pa is Su’s own brother, so it is Jo.' },
    v7: { word: 'ipe', ego: 'Ve', answer: 'Na', says: [['Su', 'Na', 1], ['Bo', 'Jo', 1], ['Bo', 'Su', 0], ['Bo', 'Du', 0]], is: 'a grandparent or grandchild of the same shape', why: 'The word works both ways: grandmother and granddaughter call each other ipe, and so do grandfather and grandson. For Ve that is Na.' },
    v8: { word: 'luma', ego: 'Li', answer: 'Ro', says: [['Mi', 'Du', 1], ['Te', 'Ka', 1]], is: 'the husband or wife', why: 'A luma is the husband or wife. For Li that is Ro.' }
  };
  const part = k => { const w = WORDS[k]; return { ask: `Who is ${w.ego}’s ${w.word}?${k === 'v1' ? ' Tap the person.' : ''}`, retry: false, answer: w.answer, data: { word: w.word, ego: w.ego, says: w.says, is: w.is, why: w.why } }; };
  const an = w => /^[aeiou]/.test(w) ? 'An' : 'A', sentence = (d, s) => `${s[0]} is ${s[2] ? '' : 'not '}${s[1]}’s ${d.word}.`;

  /* ---------- the drawing ---------- */
  const TREE = HOME.map(([a, b, c]) => { const y = Y(a), m = (X(a) + X(b)) / 2, bar = Y(c[0]) - 22, xs = c.map(X); return `M${X(a)} ${y - 1.4}H${X(b)}M${X(a)} ${y + 1.4}H${X(b)}M${m} ${y + 1.4}V${bar}M${Math.min(m, ...xs)} ${bar}H${Math.max(m, ...xs)}` + xs.map(x => `M${x} ${bar}V${Y(c[0])}`).join(''); }).join('');
  const spot = n => `left:${(X(n) / W * 100).toFixed(2)}%;top:${Y(n)}%`;
  /** What lies over the tree: a ring on the one whose relative is meant, and the word on the one it names. */
  const tags = (d, s, end) => s ? `<i class="vkin-ring vkin-${WHO[s[1]][0]} vkin-from" style="${spot(s[1])}"></i><i class="vkin-ring vkin-${WHO[s[0]][0]}${s[2] ? '' : ' vkin-nope'}${end ? ' vkin-end' : ''}" style="${spot(s[0])}"></i><b class="vkin-tag${s[2] ? '' : ' vkin-nope'}${end ? ' vkin-end' : ''}" style="${spot(s[0])}">${s[2] ? '' : 'not '}${esc(d.word)}</b>` : '';
  const LEGEND = ['Round: a woman. Square: a man.', 'Double line: a couple. Oldest child on the left.'];
  const last = item => [item.answer, item.data.ego, 1];
  const trailOf = (s, end) => `<path class="vkin-way${s[2] ? '' : ' vkin-nope'}${end ? ' vkin-end' : ''}" d="${trail(s[1], s[0])}"/>`;

  const place = TR.place({
    id: 'vkin', name: 'Family words', version: 1, visitor: true,
    how: 'Tap a person to answer, then tap “That one”. Tap a sentence to see its two people in the family. Round is a woman, square a man. A double line joins a couple, lines lead down to their children, the oldest on the left.',
    levels: ['Word 1', 'Word 2', 'Word 3', 'Word 4', 'Word 5', 'Word 6'],
    script: Object.fromEntries(Object.keys(WORDS).map(k => [k, () => part(k)])),
    start: () => ({ pick: null, look: null }),
    plate(item, work, box) {
      const d = item.data, F = fs(), w = Math.min(box.w, 620, Math.max(256, box.h * 1.7)), T = Math.max(36, Math.min(w * 0.131, (box.h - 26 * F) / 4.1, 74)), l = 13.5 * F, foot = Math.max(16 * F * 1.5, LEGEND.reduce((a, t) => a + Math.ceil(t.length * l * 0.5 / w), 0) * l * 1.35) + 14, h = Math.max(T * 3 + 44, Math.min(box.h - foot - 4, T * 5.7)), s = work.told ? last(item) : work.look === null || work.look === undefined ? null : d.says[work.look];
      return `<div class="vkin-p" style="width:${px(w)};--t:${px(T)};--n:${px(Math.max(15 * F, T * 0.36))};--g:${px(Math.min(l, w / 25.5))};--l:${px(l)};--h:${px(foot - 14)};--c:${px(Math.min(17 * F, w / 17))}"><div class="vkin-tree" style="height:${px(h)}"><div class="vkin-in"><svg viewBox="0 0 ${W} 100" preserveAspectRatio="none" aria-hidden="true"><path class="vkin-line" d="${TREE}"/><g data-at="way">${work.told ? trailOf(s, true) : ''}</g></svg>${N.map(n => { const cls = `vkin-who vkin-${WHO[n][0]}`, st = `style="${spot(n)}"`; return n === d.ego || work.told ? `<span class="${cls}${n === d.ego ? ' vkin-ego' : ''}" ${st} data-at="p${n}" role="img" aria-label="${n}, ${n === d.ego ? 'the one asked about' : kind(n)}">${n}</span>` : `<button class="${cls}" ${st} data-do="p${n}" data-at="p${n}" aria-pressed="${!work.told && work.pick === n}" aria-label="${n}, ${kind(n)}">${n}</button>`; }).join('')}<div class="vkin-tags" data-at="tags">${tags(d, s, work.told)}</div></div></div><p class="vkin-foot${work.told ? ' vkin-told' : ''}" data-at="foot">${work.told ? caption(item) : LEGEND.map(t => `<span>${t}</span>`).join('')}</p></div>`;
    },
    tools(item, work) {
      const d = item.data;
      return `<div class="vkin-says">${d.says.map((s, i) => `<button class="card-btn vkin-say" data-do="s${i}" data-at="s${i}" aria-pressed="${work.look === i}" aria-label="${esc(sentence(d, s))} Show the two."><span><b>${s[0]}</b> is ${s[2] ? '' : '<u>not</u> '}<b>${s[1]}</b>’s ${esc(d.word)}.</span></button>`).join('')}</div>`;
    },
    toolsHeight(item, view) { const r = Math.ceil(item.data.says.length / 2), k = fs() > 1.2 ? 58 : view.h >= 700 && !view.wide ? 50 : 44; return r * k + (r - 1) * 6 + 6; },
    tap(item, work, id) {
      const s = /^s(\d)$/.exec(id); if (s) return +s[1] < item.data.says.length ? Object.assign({}, work, { look: work.look === +s[1] ? null : +s[1] }) : work;
      const n = id.slice(1); return id[0] === 'p' && WHO[n] && n !== item.data.ego && n !== work.pick ? Object.assign({}, work, { pick: n }) : work;
    },
    main: (item, work) => ({ label: 'That one', ready: work.pick !== null, final: true, why: 'Tap a person in the family first.' }),
    value: (item, work) => work.pick,
    fill: (item, a) => ({ pick: a, look: null }),
    judge: (item, a) => ({ right: a === item.answer }),
    /** The first letter picks a person, the arrows go to the next one, 1 to 4 show a sentence. */
    keys(item, work, at) {
      const k = {}, ego = item.data.ego, me = at && at[0] === 'p' && WHO[at.slice(1)] ? at.slice(1) : work.pick || ego, best = (list, cost) => list.filter(n => n !== ego && n !== me).sort((a, b) => cost(a) - cost(b))[0], go = (key, n) => { if (n) k[key] = 'p' + n; };
      if (at && at === 'p' + work.pick) k.Enter = k[' '] = 'main';      // a second Enter on the chosen one does what the button does
      N.forEach(n => { if (n !== ego) k[n[0].toLowerCase()] = 'p' + n; }); item.data.says.forEach((s, i) => { k[i + 1] = 's' + i; });
      go('ArrowLeft', best(N.filter(n => Y(n) === Y(me) && X(n) < X(me)), n => X(me) - X(n))); go('ArrowRight', best(N.filter(n => Y(n) === Y(me) && X(n) > X(me)), n => X(n) - X(me)));
      go('ArrowUp', best(N.filter(n => Y(n) < Y(me)), n => Math.abs(X(n) - X(me)) + (Y(me) - Y(n)) * 9)); go('ArrowDown', best(N.filter(n => Y(n) > Y(me)), n => Math.abs(X(n) - X(me)) + (Y(n) - Y(me)) * 9));
      return k;
    },
    run(item, a, work) {
      const d = item.data, right = a === item.answer, steps = d.says.map((s, t) => ({ t, at: 's' + t, ok: true }));
      if (!right) return { end: 'breaks', say: WHO[a] ? `${a} is ${relation(d.ego, a)}. That isn’t it.` : 'Nobody is picked.', steps: steps.concat({ at: 'p' + (WHO[a] ? a : d.ego), ok: false }), work };
      return { end: 'right', say: `${an(d.word)} ${d.word} is ${d.is}.`, steps: steps.concat({ t: 9, at: 'way', show: trailOf(last(item), true), ok: true }, { t: 9, at: 'tags', show: tags(d, last(item), true), ok: true }), work };
    },
    /** Every sentence walks its way through the tree; then the same way starts from the one asked. */
    tell(item) {
      const d = item.data, list = d.says.map(s => [s, sentence(d, s), false]).concat([[last(item), caption(item), true]]), steps = [];
      list.forEach(([s, text, end], t) => steps.push({ t, at: 'way', show: trailOf(s, end), ok: true }, { t, at: 'tags', show: tags(d, s, end), ok: true }, { t, at: 'foot', show: esc(text), ok: true }));
      return { say: place.why(item), steps, work: { pick: item.answer, look: null, told: true } };
    },
    refuted(item, a) { const i = NO[item.recipe.split('~')[2].slice(1)][a]; return a === item.answer || i === undefined ? null : { at: 's' + i }; },
    why: item => item.data.why,
    words(item, work) {
      const d = item.data, list = l => l.length > 1 ? l.slice(0, -1).join(', ') + ' and ' + l[l.length - 1] : l[0];
      return `A family. ${HOME.map(([a, b, c]) => `${a} and ${b} are a couple, with ${c.length > 1 ? 'the children, oldest first, ' + list(c) : 'one child, ' + c[0]}.`).join(' ')} Round: ${list(N.filter(n => kind(n) === 'round'))}. Square: ${list(N.filter(n => kind(n) === 'square'))}. ${d.says.map(s => sentence(d, s)).join(' ')}${work.pick ? ` Picked: ${work.pick}.` : ''}`;
    },
    /** The way from the one asked to the answer; everybody else is a dot. */
    thumb(item, box) {
      const y = n => 14 + Y(n) * 0.78, x = n => 10 + X(n) / W * 132, d = item.data, sc = trail(d.ego, item.answer).replace(/([MHV])(-?[\d.]+)(?: (-?[\d.]+))?/g, (m, c, a, b) => c === 'M' ? `M${(10 + a / W * 132).toFixed(1)} ${(14 + b * 0.78).toFixed(1)}` : c === 'H' ? `H${(10 + a / W * 132).toFixed(1)}` : `V${(14 + a * 0.78).toFixed(1)}`), mark = (n, r, c) => kind(n) === 'round' ? `<circle class="${c}" cx="${x(n).toFixed(1)}" cy="${y(n)}" r="${r}"/>` : `<rect class="${c}" x="${(x(n) - r).toFixed(1)}" y="${y(n) - r}" width="${2 * r}" height="${2 * r}" rx="2"/>`;
      return `<svg viewBox="0 0 152 106" width="${box.w}" height="${box.h}" aria-hidden="true"><path class="vkin-thway" d="${sc}"/>${N.filter(n => n !== d.ego && n !== item.answer).map(n => mark(n, 5, 'vkin-thdot')).join('')}${mark(d.ego, 9, 'vkin-thego')}${mark(item.answer, 9, 'vkin-thend')}</svg>`;
    },
    /** The first page: a small family with one place in question. */
    cover: () => ART.replace('<svg ', '<svg viewBox="0 0 300 200" '),
    picture: box => ART.replace('<svg ', `<svg viewBox="0 0 300 200" width="${box.w}" height="${box.h}" `)
  });
  const caption = item => `${item.answer} is ${item.data.ego}’s ${item.data.word}.`;
  /* For every wrong person: the first sentence after which no reading that names this person alone is left (worked out by tests/vkin.test.mjs, which checks it). */
  const NO = { v1: { Bo: 0, Na: 0, Te: 0, Ka: 1, Du: 2, Li: 3, Ro: 1, Su: 0, Pa: 0, Jo: 0, Ve: 0 }, v2: { Bo: 0, Na: 0, Te: 1, Mi: 2, Li: 2, Ro: 0, Su: 0, Pa: 0, Fe: 0, Jo: 0, Ve: 0 }, v3: { Bo: 0, Na: 0, Te: 0, Ka: 1, Du: 1, Mi: 0, Ro: 0, Pa: 0, Fe: 0, Jo: 0, Ve: 0 }, v4: { Bo: 1, Na: 0, Te: 0, Du: 0, Mi: 0, Li: 0, Ro: 0, Su: 0, Pa: 0, Fe: 1, Ve: 1 }, v5: { Bo: 0, Na: 0, Ka: 0, Du: 0, Mi: 1, Li: 0, Ro: 1, Su: 0, Pa: 0, Fe: 0, Ve: 0 }, v6: { Bo: 0, Na: 0, Te: 0, Ka: 0, Du: 0, Mi: 0, Li: 0, Ro: 0, Pa: 1, Fe: 1, Ve: 2 }, v7: { Bo: 0, Te: 0, Ka: 0, Du: 0, Mi: 0, Li: 0, Ro: 0, Su: 0, Pa: 0, Fe: 0, Jo: 0 }, v8: { Bo: 0, Na: 0, Te: 0, Ka: 0, Du: 0, Mi: 1, Su: 0, Pa: 0, Fe: 0, Jo: 0, Ve: 0 } };
  const ART = `<svg aria-hidden="true"><path class="vkin-art" d="M116 42h68M116 48h68M150 48v46M66 94h168M66 94v26M150 94v26M234 94v26M66 148h0"/><rect class="vkin-aq" x="78" y="24" width="42" height="42" rx="7"/><circle class="vkin-ao" cx="201" cy="45" r="22"/><circle class="vkin-ao" cx="66" cy="142" r="22"/><g class="vkin-aw"><rect x="128" y="120" width="44" height="44" rx="8"/><path d="M143 137q0-8 7-8t7 7q0 5-7 8v4M150 154v.5"/></g><rect class="vkin-aq" x="213" y="121" width="42" height="42" rx="7"/></svg>`;
})();
