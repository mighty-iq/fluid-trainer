/* Who has what: people side by side, one or two kinds of things, each thing goes to one of them. The sentences and the picture leave one table.
   People, faces, the clue table for places in a row and the measuring of text come from The queue (js/places/lineup.js).

   item.data = { people: [{ name, hair, col, has }], kinds: [{ id, things: [key, …] }], clues: [{ t, … }] in reading order (a rule for everybody is a clue with rule: true),
                 likes: [[things, best first] per person] | null (breakfast), prices: [[number per thing] per kind] | null, seats: true if they sit at a table, go: by how many places each kind of thing moved on, dense: 1 short sentences, 2 and close together (only in held-back puzzles), key: [the clues to start with], why }
   answer    = one row per kind, one entry per person: the number of the thing, or '?' for "can’t be known". Parcels: the entry of person p says at whose place p's parcel is; places can repeat
   work      { rows, last: the field that was tapped last, base: its row before the first of these taps, step: how many taps since, hand: a thing that is picked up, 'kind.thing' }

   A clue type has say(c, w) the sentence, is(c, T, d) true or not in the table T (T[kind][person] = thing), miss(c, T, d, w) what is so instead, who(c, T, d) the people it is about. */
(function () {
  'use strict';
  const TR = globalThis.TR, L = TR.lineup, W = TR.who = {}, esc = TR.esc;
  if (!L) throw new Error('Who has what uses js/places/lineup.js. In a test: load([\'lineup\', \'who\'])');
  const range = L.range, list = L.list, cap = L.cap, NUM = L.num, ORD = ['', 'first', 'second', 'third', 'fourth', 'fifth'];

  /* ---------- pictures, 32 × 32 ---------- */
  const g = (s, w) => `<svg class="who-pic" viewBox="0 0 32 32" aria-hidden="true"><g stroke="currentColor" stroke-width="${w || 1.9}" stroke-linejoin="round" stroke-linecap="round" fill="none">${s}</g></svg>`;
  const P0 = 'fill="var(--panel)"', C = n => `fill="var(--c${n})"`, INK = 'fill="currentColor" stroke="none"', dot = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r || 1.3}" ${INK}/>`;
  const cup = `<path d="M5 12h17v7a7 7 0 0 1-7 7h-3a7 7 0 0 1-7-7Z" ${P0}/><path d="M22 14h2.500a3.400 3.400 0 0 1 0 6.800H21.500"/>`;
  const text = (s, x, y, z) => `<text x="${x}" y="${y}" text-anchor="middle" font-size="${z}" font-weight="800" stroke="none">${s}</text>`;
  const ART = {
    tea: cup + `<path d="M10 12V7.500h5V12"/><path d="M12 12v4M9.500 16h5v5h-5Z" ${C(2)}/>`,
    coffee: cup + `<path d="M5 12h17v2.500H5Z" ${INK}/><path d="M10 8.500c-2-2 2-3.500 0-5.500M16 8.500c-2-2 2-3.500 0-5.500"/>`,
    milk: `<path d="M12 3h8v5l3.500 6v15h-15V14L12 8Z" ${P0}/><path d="M12 8h8M8.500 17h15v7h-15Z" ${C(1)}/>`,
    juice: `<path d="M8 9h15l-2 20H10Z" ${P0}/><path d="M8.800 15h13.500L21 29H10Z" ${C(2)}/><path d="M16 15l3-12h5"/>`,
    water: `<path d="M8 5h16l-2 24H10Z" ${P0}/><path d="M9 14c2.500-2 5 2 7 0s4.500-2 6.500 0"/>`,
    dog: `<path d="M9 8c-5-1-6 6-5 11 3 1 5-1 5-4M23 8c5-1 6 6 5 11-3 1-5-1-5-4" ${C(2)}/><path d="M9 8c3-3 11-3 14 0 1.500 5 1 11-1.500 15-2 4-9 4-11 0C8 19 7.500 13 9 8Z" ${P0}/><path d="M13 20.500h6l-3 3.500Z" ${INK}/><path d="M16 24v1.500"/>${dot(12.5, 14)}${dot(19.5, 14)}`,
    cat: `<path d="M6 4l6 4.500h8L26 4v13c0 7-5 10.500-10 10.500S6 24 6 17Z" ${P0}/><path d="M14.200 19.500h3.600L16 21.500Z" ${INK}/><path d="M16 21.500c0 2-3 2.500-4 1M16 21.500c0 2 3 2.500 4 1M2.500 18l5 1M2.500 23l5-1.500M29.500 18l-5 1M29.500 23l-5-1.500"/>${dot(11.5, 15)}${dot(20.5, 15)}`,
    bird: `<path d="M8 13c0-6 9-8 12-2l5 1.500-4.500 2.500c1 9-6 12-13 9l-5 1.500L6 21c-1-3 0-5 2-8Z" ${C(1)}/><path d="M9.500 17c3-1.500 6-.5 7 2-2 2.500-5 2.500-7 1" ${P0}/><path d="M12 25v4M16 24.500V29"/>${dot(16.5, 11, 1.5)}`,
    fish: `<path d="M3 16c4-8 14-9 19-2l7-5c-1.500 5-1.500 9 0 14l-7-5c-5 7-15 6-19-2Z" ${C(3)}/><path d="M12 11c2 3 2 7 0 10"/>${dot(7.8, 14.5, 1.5)}`,
    apple: `<path d="M16 10c-3-3-10-2.500-10.500 5C5 23 10 29 13 28.500c2-.8 4-.8 6 0C22 29 27 23 26.500 15 26 7.500 19 7 16 10Z" ${C(2)}/><path d="M16 10c0-3 1-5 3-7"/><path d="M17 6.500c2.500-3 6-2.500 7-2-1 3-4 4.500-7 2Z" ${C(3)}/>`,
    pear: `<path d="M16 7c-4 0-4.500 4-5 7s-5 4-5 9 5 6 10 6 10-1 10-6-4.500-6-5-9-1-7-5-7Z" ${C(3)}/><path d="M16 7c0-2 .5-3.500 2-4.500"/>`,
    banana: `<path d="M7 4c-1 11 5 20 19 19l1.500 3.500C12 31 1 18 4 4.500Z" ${P0}/><path d="M7 4 4 4.500M26 23l1.500 3.500M8.500 12c2 6 6.500 10 12.500 12.500"/>`,
    cherries: `<path d="M10 20C11 12 15 7 24 4c-2 5-2 9-1 15"/><circle cx="9.500" cy="23.500" r="5.200" ${C(4)}/><circle cx="22.500" cy="23" r="5.200" ${C(4)}/><path d="M24 4c-3-1.500-6-1-8 1"/>`,
    hat: `<path d="M8 19C8 8 11 5 16 5s8 3 8 14Z" ${P0}/><path d="M8 14.500h16V20H8Z" ${C(1)}/><path d="M2 21c6-3 22-3 28 0-4 4-24 4-28 0Z" ${P0}/>`,
    glasses: `<circle cx="9.500" cy="17.500" r="5.500" ${P0}/><circle cx="22.500" cy="17.500" r="5.500" ${P0}/><path d="M15 17h2M4 16.500 2 10M28 16.500 30 10"/>`,
    scarf: `<path d="M4 8c6 5 18 5 24 0l2 5c-7 6-21 6-28 0Z" ${C(4)}/><path d="M19 15.500l6-1.500 4 14-7 1.500Z" ${C(4)}/><path d="M21.500 19.500l5-1M23 24.500l5-1"/>`,
    bag: `<path d="M5 12h22v16H5Z" ${C(3)}/><path d="M11 12V9a5 5 0 0 1 10 0v3M5 17.500h22"/><path d="M14 16h4v4h-4Z" ${P0}/>`,
    ball: `<circle cx="16" cy="16.500" r="11.500" ${P0}/><path d="M16 11l5 3.700-2 6h-6l-2-6Z" ${INK}/><path d="M16 11V5M21 14.700l6-2M19 20.700l3.500 5M13 20.700l-3.500 5M11 14.700l-6-2"/>`,
    book: `<path d="M16 8c-3-3-8-3.500-12-2.500v19c4-1 9-.5 12 2.500 3-3 8-3.500 12-2.500v-19C24 4.500 19 5 16 8Z" ${P0}/><path d="M16 8v19M8 11c2-.4 3.500-.2 5 .5M8 16c2-.4 3.500-.2 5 .5M19 11.500c1.500-.7 3-.9 5-.5M19 16.500c1.500-.7 3-.9 5-.5"/>`,
    kite: `<path d="M18 2 28 13 13 23 8 9Z" ${C(1)}/><path d="M18 2 13 23M8 9l20 4"/><path d="M13 23c-3 0-3 4-6 3s-2 4-4 4"/>`,
    key: `<circle cx="10" cy="11" r="6.500" ${C(2)}/><circle cx="10" cy="11" r="2" ${P0}/><path d="M14.500 15.500 27 28M22 23l3.500-3.500M25 26l3-3"/>`,
    tomatoes: `<path d="M16 9c-6-3-12 1-12 8.500S10 29 16 29s12-4 12-11.500S22 6 16 9Z" ${C(2)}/><path d="M16 9c-1.500 2-4 2.500-6 2 2-1.500 3.500-3 6-2ZM16 9c1.500 2 4 2.500 6 2-2-1.500-3.500-3-6-2ZM16 9V4" ${C(3)}/>`,
    onions: `<path d="M16 8c-2 4-11 5-11 12.500C5 26 10 28 16 28s11-2 11-7.500C27 13 18 12 16 8Z" ${C(4)}/><path d="M16 8c0-2-1-3-2-5M16 8c0-2 1-3 2.500-4.500M16 9c-5 6-5 13-2 19M16 9c5 6 5 13 2 19M12 28.500l-1 2M16 28.500v2.500M20 28.500l1 2"/>`,
    olives: `<ellipse cx="13" cy="19" rx="9.500" ry="7.500" transform="rotate(-24 13 19)" ${C(3)}/><circle cx="19.300" cy="15.600" r="2.300" ${P0}/><path d="M22 11c1-4 4-6 8-6.500-.5 4-3.500 6.500-8 6.500Z" ${P0}/>`,
    mushrooms: `<path d="M12 16h8c-1 5 0 8 1.500 12h-11C12 24 13 21 12 16Z" ${P0}/><path d="M3 17C3 8 9 4 16 4s13 4 13 13c-7 1.500-19 1.500-26 0Z" ${C(4)}/><circle cx="11" cy="11" r="1.800" ${P0}/><circle cx="19" cy="9" r="2" ${P0}/><circle cx="24" cy="13.500" r="1.500" ${P0}/>`,
    egg: `<path d="M16 3c-5 0-8.500 7-8.500 12.500h17C24.500 10 21 3 16 3Z" ${P0}/><path d="M6 15.500h20c0 5-3 8-7 8.500v2l4 3H9l4-3v-2c-4-.5-7-3.500-7-8.500Z" ${C(1)}/>`,
    bread: `<path d="M6 14c-4-2-3-9 3-9h14c6 0 7 7 3 9v14H6Z" ${P0}/><path d="M10 14c-2-1.500-1.500-4.500 1-4.500h10c2.500 0 3 3 1 4.500v9.500H10Z" ${C(2)}/>`,
    cake: `<path d="M3 17 25 8c3 2 4 5 4 9Z" ${P0}/><path d="M3 17h26v11H3Z" ${P0}/><path d="M3 21.500h26" stroke-width="4" stroke="var(--c4)"/><path d="M3 17h26v11H3Z"/><circle cx="21" cy="7.500" r="2.800" ${C(4)}/>`,
    cheese: `<path d="M3 18 21 7c5 1 8 5 8 11Z" ${P0}/><path d="M3 18h26v10H3Z" ${C(2)}/><circle cx="10" cy="23" r="2.200" ${P0}/><circle cx="19" cy="24" r="1.700" ${P0}/><circle cx="24" cy="21.500" r="1.500" ${P0}/>`,
    box: `<path d="M4 11h24v17H4Z" ${C(2)}/><path d="M4 11l4-6h16l4 6Z" ${P0}/><path d="M14 11h4v7h-4Z" ${P0}/>`,
    basket: `<path d="M5 14h22l-3 14H8Z" ${C(2)}/><path d="M3 14h26M8 14C8 4 24 4 24 14M8 20.500h16M12.500 14l1 14M19.500 14l-1 14"/>`,
    suitcase: `<path d="M3 11h26v17H3Z" ${C(4)}/><path d="M11 11V7h10v4M8.500 11v17M23.500 11v17"/>`
  };
  const PAT = ['', '<path d="M9.500 6.500 7 14M16 4.200V14M22.500 6.500 25 14" stroke="var(--panel)" stroke-width="2.200"/>', '<g fill="var(--panel)" stroke="none"><circle cx="10" cy="11" r="1.700"/><circle cx="16" cy="8" r="1.700"/><circle cx="22" cy="11" r="1.700"/></g>', '<path d="M7.500 12.500l3-3.500 3 3.500 3-3.500 3 3.500 3-3.500 2.500 3" stroke="var(--panel)" stroke-width="2"/>', '<path d="M11 8h10M11 12h10" stroke="currentColor" stroke-width="1.700"/>'], HUE = c => +c > 3 ? 'fill="var(--lamp)"' : C(+c + 1);      // yellow only where something is held back
  const SHELLS = [[[16, 16]], [[9, 16], [23, 16]], [[16, 9], [8.5, 22], [23.5, 22]], [[9, 9], [23, 9], [9, 23], [23, 23]], [[8, 8], [24, 8], [16, 16.5], [8, 25], [24, 25]]];
  /* Things with two marks a and b (0 or 1), for the traces people leave. */
  const DRAW = {
    present: () => g('<path d="M4 11h24v17H4Z"/><path d="M2.500 7.500h27V12h-27Z"/><path d="M16 7.500c-9 0-8-6.500-4.500-5.500 2.500.7 4.500 3.500 4.500 5.500 0-2 2-4.800 4.500-5.500C24 1 25 7.500 16 7.500Z"/>'),
    umbrella: c => g(`<path d="M3 16a13 13 0 0 1 26 0c-2-2.200-4.500-2.200-6.500 0-2-2.200-4.500-2.200-6.500 0-2-2.200-4.500-2.200-6.500 0C7.500 13.800 5 13.800 3 16Z" ${C(+c + 1)}/>${PAT[c]}<path d="M16 3V1.500M16 16v9.500a3.500 3.500 0 0 1-7 0"/>`),
    hat: c => g(`<path d="M8 19C8 8 11 5 16 5s8 3 8 14Z" ${HUE(c)}/><path d="M2 21c6-3 22-3 28 0-4 4-24 4-28 0Z" ${HUE(c)}/><g transform="translate(4 5.500) scale(.75)">${PAT[c]}</g>`),
    cup2: c => g(cup.replace(P0, HUE(c)) + `<g transform="translate(1.500 10) scale(.75)">${PAT[c]}</g>`),
    door: n => g(`<path d="M7 3h18v26H7Z" ${P0}/>${dot(21, 22.5, 1.5)}<path d="M4 29h24"/>${text(n, 16, 16, 12.5)}`),
    platform: n => g(`<path d="M16 21v8M11 29h10"/><circle cx="16" cy="12" r="9.500" ${P0}/>${text(n, 16, 16.6, 13)}`),
    string: n => g(`<path d="M16 1 29 15 16 31 3 15Z" ${n < 5 ? C(n) : P0}/><circle cx="16" cy="15" r="7.800" ${P0}/>${text(n, 16, 19.6, 12.5)}`),
    shells: n => g(SHELLS[n - 1].map(([a, b]) => `<path d="M${a - 1.5} ${b + 5}c-9-3-7-10.500 1.500-10.500S${a + 10.5} ${b + 2} ${a + 1.5} ${b + 5}Z" ${C(4)}/><path d="M${a} ${b + 4.5}v-7M${a} ${b + 4.5}l-3-6M${a} ${b + 4.5}l3-6" stroke-width="1.100"/>`).join(''), 1.4),
    cup: ([a, b]) => g(`<path d="M3 26.500h21c0 2-3 3-10.500 3S3 28.500 3 26.500Z" ${P0}/><path d="M5 10h15v8.500a7 7 0 0 1-7 7h-1a7 7 0 0 1-7-7Z" ${P0}/><path d="M20 12h2.500a3.300 3.300 0 0 1 0 6.600H20"/>${+a ? `<path d="M10 10s-1 4 0 5.500"/><path d="M7.500 15.500h5.500v6H7.500Z" ${C(2)}/>` : ''}${+b ? '<path d="M31 3.500c-2-1-4 1.500-3 4M28 7.500 25.500 27" stroke-width="2.200"/><ellipse cx="29.300" cy="5" rx="2" ry="3" transform="rotate(20 29.300 5)" fill="currentColor"/>' : ''}`, 1.8),
    plate: ([a, b]) => g(`<ellipse cx="16" cy="17.500" rx="14" ry="10.500" ${P0}/><ellipse cx="16" cy="17" rx="9.500" ry="6.500"/>${+a ? `<g ${C(4)}><circle cx="11.500" cy="16" r="1.900"/><circle cx="15.500" cy="18.800" r="1.900"/><circle cx="13.500" cy="13.500" r="1.900"/></g>` : ''}${+b ? '<path d="M19 13.500l1.500 1M21.500 17l1.800-.6M18.500 18l1 1.400M20.500 20.500l1.500.3M22 14.200l.8.2" stroke="var(--c2)" stroke-width="2.600"/>' : ''}`, 1.7),
    glass: ([a, b]) => g(`<path d="M7 9h16l-2.500 20h-11Z" ${P0}/><path d="M8 17h14l-1.500 12h-11Z" ${C(1)} opacity=".45" stroke="none"/><path d="M7 9h16l-2.500 20h-11Z"/>${+a ? '<path d="M14 26 18.500 3H25" stroke-width="2.600"/>' : ''}${+b ? `<circle cx="8" cy="8.500" r="5.500" ${P0}/><path d="M8 3v11M3.200 5.800l9.600 5.400M12.800 5.800l-9.600 5.400" stroke-width="1.200"/>` : ''}`, 1.8),
    boots: ([a, b]) => { const s = +b ? 1 : 0.7, one = dx => `<g transform="translate(${dx} ${29 - 26 * s}) scale(${s})"><path d="M3 2h8v13l6 4c2 1.500 1.500 5 1 7H3Z" ${C(1)}/><path d="M3 23h15"/>${+a ? `<path d="M3 20c2-3 4 0 6-1s6 1 8.500 2.500c.6 2 .2 3.500 0 4.500H3Z" ${C(2)}/>` : ''}</g>`; return g(one(0) + one(13), 1.8); }
  };
  /** The picture of a thing: 'dog', 'door:3', 'cup:10'. */
  const pic = W.pic = key => { const [k, v] = key.split(':'); return v === undefined ? g(ART[k]) : DRAW[k](v); };

  /* ---------- how one talks about each kind of thing ---------- */
  const has = { have: (s, x) => `${s} has ${x}`, not: (s, x) => `${s} doesn’t have ${x}`, one: x => `the one with ${x}` };
  const nth = (word, v) => ({ word: k => word + ' ' + k.split(':')[1], bare: true, have: (s, x) => `${s} ${v[0]} ${x}`, not: (s, x) => `${s} ${v[1]} ${x}`, one: x => `the one ${v[2]} ${x}` });
  const trace = (label, verb, shows, says) => Object.assign({ label, wordless: true, shows, says, show: (f, on) => `${verb} ${shows[f][on]}`, both: (i, j) => `${verb} ${shows[0][i]} and ${shows[1][j]}` }, has);
  const KIND = W.kinds = {
    pet: Object.assign({ label: 'pet', things: ['dog', 'cat', 'bird', 'fish'] }, has),
    drink: Object.assign({ label: 'drink', things: ['tea', 'milk', 'juice', 'water', 'coffee'] }, has),
    fruit: Object.assign({ label: 'fruit', things: ['apple', 'pear', 'banana', 'cherries'] }, has),
    wear: Object.assign({ label: 'wears', worn: true, things: ['hat', 'glasses', 'scarf', 'bag'] }, has),
    luggage: Object.assign({ label: 'luggage', things: ['box', 'basket', 'suitcase', 'bag'] }, has),
    stuff: Object.assign({ label: 'thing', things: ['ball', 'book', 'kite', 'key', 'box', 'hat', 'bag'] }, has),
    toy: Object.assign({ label: 'thing', things: ['ball', 'book', 'kite', 'key'] }, has),
    food: Object.assign({ label: 'food', things: ['egg', 'bread', 'cake', 'cheese'] }, has),
    snack: Object.assign({ label: 'food', things: ['egg', 'bread', 'cake', 'cheese', 'banana'] }, has),
    platform: Object.assign({ label: 'waits at', things: ['platform:1', 'platform:2', 'platform:3', 'platform:4'] }, nth('platform', ['waits at', 'doesn’t wait at', 'at'])),
    door: Object.assign({ label: 'door', things: ['door:1', 'door:2', 'door:3', 'door:4', 'door:5'] }, nth('door', ['opens', 'doesn’t open', 'behind'])),
    string: Object.assign({ label: 'kite', things: ['string:1', 'string:2', 'string:3', 'string:4', 'string:5'] }, nth('kite', ['holds', 'doesn’t hold', 'with'])),
    left: Object.assign({ label: 'left over', things: ['tomatoes', 'onions', 'olives', 'mushrooms'], bare: true }, has, { have: (s, x) => `${s} left ${x}`, not: (s, x) => `${s} didn’t leave ${x}` }),
    umbrella: Object.assign({ label: 'umbrella', things: ['umbrella:0', 'umbrella:1', 'umbrella:2', 'umbrella:3'], owned: true }, has),
    shells: Object.assign({ label: 'shells', things: ['shells:1', 'shells:2', 'shells:3', 'shells:4', 'shells:5'], word: k => NUM[+k.split(':')[1]], bare: true }, has),
    hat: Object.assign({ label: 'hat', things: ['hat:0', 'hat:1', 'hat:2', 'hat:3', 'hat:4'], tint: true }, has),
    cup2: Object.assign({ label: 'cup', things: ['cup2:0', 'cup2:1', 'cup2:2', 'cup2:3', 'cup2:4'], tint: true }, has),
    parcel: Object.assign({ label: 'is at', many: true }, has),
    present: Object.assign({ label: 'has', noun: 'present', owned: true, named: true }, has),
    cup: trace('cup', 'has', [['no tea bag', 'a tea bag'], ['no spoon', 'a spoon']], [['doesn’t drink tea', 'drinks tea', 'drink tea'], ['takes no sugar', 'takes sugar', 'take sugar']]),
    plate: trace('plate', 'has', [['no cherry stones', 'cherry stones'], ['no crumbs', 'crumbs']], [['ate no cherries', 'ate cherries', 'ate cherries'], ['ate no bread', 'ate bread', 'ate bread']]),
    glass: trace('glass', 'has', [['no straw', 'a straw'], ['no lemon slice', 'a lemon slice']], [['never uses a straw', 'always uses a straw', 'use a straw'], ['doesn’t like lemon', 'likes lemon', 'like lemon']]),
    boots: trace('boots', 'are', [['clean', 'full of mud'], ['small', 'big']], [['came by bus', 'walked through mud', 'walked through mud'], ['has small feet', 'has big feet', 'have big feet']])
  };
  const TINT = ['blue', 'orange', 'green', 'purple', 'yellow'], own = (d, x) => d.people[x] ? d.people[x].name : '';
  const noun = K => ' ' + (K.noun || 'umbrella');
  /** The word for a thing, without "the". */
  const word = W.word = (d, k, x) => { const K = KIND[d.kinds[k].id], key = d.kinds[k].things[x]; return K.many ? own(d, x) : K.owned ? own(d, x) + '’s' : K.tint ? TINT[key.split(':')[1]] : K.word ? K.word(key) : key; };
  const spoken = (d, k, x) => { const K = KIND[d.kinds[k].id], w = word(d, k, x); if (K.wordless) { const [a, b] = d.kinds[k].things[x].split(':')[1]; return `${K.label}: ${K.shows[0][+a]}, ${K.shows[1][+b]}`; } return K.many ? 'at ' + w + '’s' : K.owned ? w + noun(K) : K.tint ? `${w} ${K.label}` : w; };

  /* ---------- the clue types ---------- */
  const owner = (T, k, x) => T[k].indexOf(x), feat = (d, T, k, p, f) => +d.kinds[k].things[T[k][p]].split(':')[1][f];
  const number = (d, k, x) => +d.kinds[k].things[x].split(':')[1], count = (d, T, p) => number(d, 0, T[0][p]);
  /** At which try does the key of p fit, if they come one after the other from the left and nobody tries an open door? */
  const tries = W.tries = (T, p) => { let n = 1; for (let x = 0; x < T[0][p]; x++) { const q = T[0].indexOf(x); if (q < 0 || q > p) n++; } return n; };
  const crossed = W.crossed = (T, p, q) => (p < q) !== (T[0][p] < T[0][q]), crossings = W.crossings = (T, p) => at.filter(q => q < T[0].length && q !== p && crossed(T, p, q)).length, others = n => n ? `exactly ${NUM[n]} other${n > 1 ? 's' : ''}` : 'no other';
  const ref = (r, T) => r.p !== undefined ? r.p : owner(T, r.k, r.x), at = range(6);
  const price = (d, T, p) => d.kinds.reduce((s, k, i) => s + d.prices[i][T[i][p]], 0);
  /* A table: half of them sit on one side, the others on the other side in the same order. Of four 0 is across from 2 and 1 from 3, of six 0 from 3. */
  const across = W.across = (d, p) => (p + d.people.length / 2) % d.people.length;
  /* Everything has moved by d.go[kind] places to the right (-1: to the left, 0: it stays), from one end to the other. The table is the one before that. before: whose thing p has now; holder: who has x now; moved: the table of now. */
  const turn = (p, n) => (p + n) % n, before = W.before = (d, k, p) => turn(p - d.go[k], d.people.length), holder = (T, d, k, x) => turn(T[k].indexOf(x) + d.go[k], T[k].length), moved = (d, rows) => rows.map((r, k) => r.map((_, p) => r[before(d, k, p)]));
  /** Is there an order in which they came so that everybody took the best that was left? Returns who comes when, and where it stops. */
  W.guests = function (d, row) {
    const there = new Set(range(d.people.length)), left = new Set(range(row.length)), out = [];
    while (left.size) { const p = [...left].find(q => d.likes[q].find(x => there.has(x)) === row[q]); if (p === undefined) { const q = [...left][0]; return { order: out, stop: q, better: d.likes[q].find(x => there.has(x)) }; } out.push(p); left.delete(p); there.delete(row[p]); }
    return { order: out, stop: null };
  };
  const several = (d, z) => /ies$/.test(d.kinds[z.k].things[z.x]);      // the cherries are
  const T0 = W.table = {
    has: { say: (c, w) => w.have(c.k, w.p(c.p), c.x), is: (c, T) => T[c.k][c.p] === c.x, miss: (c, T, d, w) => { const q = owner(T, c.k, c.x); return q < 0 ? w.have(c.k, w.p(c.p), T[c.k][c.p]) : w.have(c.k, w.p(q), c.x); }, who: c => [c.p] },
    not: { say: (c, w) => w.not(c.k, w.p(c.p), c.x), is: (c, T) => T[c.k][c.p] !== c.x, miss: (c, T, d, w) => w.have(c.k, w.p(c.p), c.x), who: c => [c.p] },
    nor: { say: (c, w) => `${w.p(c.p)} has neither ${w.x(c.k, c.xs[0])} nor ${w.x(c.k, c.xs[1])}`, is: (c, T) => !c.xs.includes(T[c.k][c.p]), miss: (c, T, d, w) => w.have(c.k, w.p(c.p), T[c.k][c.p]), who: c => [c.p] },
    or: { say: (c, w) => `${w.have(c.k, w.p(c.p), c.xs[0])} or ${w.x(c.k, c.xs[1])}`, is: (c, T) => c.xs.includes(T[c.k][c.p]), miss: (c, T, d, w) => w.have(c.k, w.p(c.p), T[c.k][c.p]), who: c => [c.p] },
    /* a thing tied to a thing, or kept apart from it */
    tie: { say: (c, w, d) => d.dense ? `${w.x(c.k, c.x)} is with ${w.x(c.k2, c.x2)}` : w.have(c.k2, w.one(c.k, c.x), c.x2), is: (c, T) => owner(T, c.k, c.x) === owner(T, c.k2, c.x2), miss: (c, T, d, w) => `${w.have(c.k, w.p(owner(T, c.k, c.x)), c.x)}, but ${w.have(c.k2, w.p(owner(T, c.k2, c.x2)), c.x2)}`, who: (c, T) => [owner(T, c.k, c.x), owner(T, c.k2, c.x2)] },
    untie: { say: (c, w, d) => d.dense ? `${w.x(c.k, c.x)} isn’t with ${w.x(c.k2, c.x2)}` : w.not(c.k2, w.one(c.k, c.x), c.x2), is: (c, T) => owner(T, c.k, c.x) !== owner(T, c.k2, c.x2), miss: (c, T, d, w) => w.have(c.k, w.p(owner(T, c.k, c.x)), c.x) + ' and ' + w.have(c.k2, '', c.x2).trim(), who: (c, T) => [owner(T, c.k, c.x)] },
    /* two people in one sentence are two people */
    do: { say: (c, w) => `${w.p(c.p)} ${c.v} ${w.one(c.k, c.x)}`, is: (c, T) => T[c.k][c.p] !== c.x, miss: (c, T, d, w) => `${w.p(c.p)} ${c.v} ${w.p(c.p)}`, who: (c, T) => [c.p] },
    do2: { say: (c, w) => `${w.one(c.k, c.x)} ${c.v} ${w.one(c.k2, c.x2)}`, is: (c, T) => owner(T, c.k, c.x) !== owner(T, c.k2, c.x2), miss: (c, T, d, w) => { const p = w.p(owner(T, c.k, c.x)); return `${p} ${c.v} ${p}`; }, who: (c, T) => [owner(T, c.k, c.x)] },
    /* places in the picture, said with the clue table of The queue: { t, a, b, c, k } about people ({ p }) or whoever has a thing ({ k, x }) */
    line: {
      say: (c, w) => L.table[c.c.t].say(c.c, { me: null, be: r => w.r(r) + ' is', o: w.r, one: 'stands', more: 'stand', is: 'is' }), who: (c, T) => [c.c.a, c.c.b, c.c.c].filter(Boolean).map(r => ref(r, T)),
      is: (c, T, d) => { const p = [c.c.a, c.c.b, c.c.c].map(r => r && ref(r, T)); if (p[0] === p[1] && c.c.t === 'apart') return true; if (p[0] === p[1] || p[2] !== undefined && (p[0] === p[2] || p[1] === p[2])) return false; return L.table[c.c.t].is({ a: p[0], b: p[1], c: p[2], k: c.c.k }, at, d.people.length); },
      miss: (c, T, d, w) => { const e = c.c, a = ref(e.a, T), b = ref(e.b, T), t = e.a.x !== undefined ? e.a : e.b, k = Math.abs(a - b) - 1, s = w.have(t.k, w.p(ref(t, T)), t.x); return a === b ? e.t === 'gap' ? `${s}. But that sentence is about two people` : `${s} and can’t stand next to ${w.p(a)}` : e.t === 'gap' ? k > 0 ? `${s}, with ${L.many(k)} between ${w.p(a)} and ${w.p(b)}` : `${s}, right next to ${w.p(t === e.a ? b : a)}` : `${s}, and ${w.p(a)} ${e.t === 'next' ? 'isn’t' : 'is'} next to ${w.p(b)}`; }
    },
    /* the traces: a cup with a tea bag belongs to somebody who drinks tea */
    feat: { say: (c, w, d) => `${w.p(c.p)} ${KIND[d.kinds[0].id].says[c.f][c.on]}`, is: (c, T, d) => feat(d, T, 0, c.p, c.f) === c.on, miss: (c, T, d, w) => `${w.p(c.p)}’s ${KIND[d.kinds[0].id].label} ${KIND[d.kinds[0].id].show(c.f, 1 - c.on)}`, who: c => [c.p] },
    only: { say: (c, w, d) => `only ${list(c.ps.map(w.p))} ${KIND[d.kinds[0].id].says[c.f][c.ps.length > 1 ? 2 : 1]}`, is: (c, T, d) => d.people.every((x, p) => feat(d, T, 0, p, c.f) === (c.ps.includes(p) ? 1 : 0)), who: (c, T, d) => [wrongFeat(c, T, d)].filter(p => p >= 0), miss: (c, T, d, w) => { const p = wrongFeat(c, T, d), K = KIND[d.kinds[0].id]; return `${w.p(p)}’s ${K.label} ${K.show(c.f, c.ps.includes(p) ? 0 : 1)}`; } },
    loves: { say: (c, w) => `${w.p(c.p)} loves ${list(c.xs.map(x => w.x(0, x)))}`, is: (c, T) => !c.xs.includes(T[0][c.p]), miss: (c, T, d, w) => `${w.p(c.p)} loves ${w.x(0, T[0][c.p])} and left them`, who: c => [c.p] },
    fans: { say: (c, w) => `${list(c.ps.map(w.p))} love ${w.x(0, c.x)}`, is: (c, T) => !c.ps.includes(owner(T, 0, c.x)), miss: (c, T, d, w) => `${w.p(owner(T, 0, c.x))} loves ${w.x(0, c.x)} and left them`, who: (c, T) => [owner(T, 0, c.x)] },
    /* rules for everybody */
    leftover: { say: () => 'everybody left the one thing they don’t like', is: () => true, miss: () => '', who: () => [] },
    noown: { say: (c, w, d) => 'nobody has their own' + noun(KIND[d.kinds[0].id]), is: (c, T) => T[0].every((x, p) => x !== p), miss: (c, T, d, w) => { const p = T[0].findIndex((x, q) => x === q); return `${w.p(p)} has ${w.p(p)}’s own${noun(KIND[d.kinds[0].id])}`; }, who: (c, T) => T[0].map((x, p) => x === p ? p : -1).filter(p => p >= 0).slice(0, 1) },
    doors: { say: () => 'they go one by one, from left to right. Each tries the closed doors in order. Open doors stay open', is: () => true, miss: () => '', who: () => [] },
    try: { say: (c, w) => `${w.p(c.p)}’s key fits at the ${ORD[c.n]} try`, is: (c, T) => tries(T, c.p) === c.n, miss: (c, T, d, w) => `${w.p(c.p)}’s key fits at the ${ORD[tries(T, c.p)]} try`, who: c => [c.p] },
    /* straight strings from the people to the kites 1 to 4 (or 5) above them: two cross if left and right change places */
    cross: { say: (c, w) => `${w.p(c.p)}’s string crosses ${w.p(c.q)}’s`, is: (c, T) => crossed(T, c.p, c.q), miss: (c, T, d, w) => `${w.p(c.p)}’s string doesn’t cross ${w.p(c.q)}’s`, who: c => [c.p, c.q] },
    uncross: { say: (c, w) => `${w.p(c.p)}’s string doesn’t cross ${w.p(c.q)}’s`, is: (c, T) => !crossed(T, c.p, c.q), miss: (c, T, d, w) => `${w.p(c.p)}’s string crosses ${w.p(c.q)}’s`, who: c => [c.p, c.q] },
    crosses: { say: (c, w) => `${w.p(c.p)}’s string crosses ${others(c.n)}`, is: (c, T) => crossings(T, c.p) === c.n, miss: (c, T, d, w) => `${w.p(c.p)}’s string crosses ${others(crossings(T, c.p))}`, who: c => [c.p] },
    /* numbers of shells */
    more: { say: (c, w) => `${w.p(c.p)} has more than ${w.p(c.q)}`, is: (c, T, d) => count(d, T, c.p) > count(d, T, c.q), miss: (c, T, d, w) => `${w.p(c.p)} has ${NUM[count(d, T, c.p)]} and ${w.p(c.q)} ${NUM[count(d, T, c.q)]}`, who: c => [c.p, c.q] },
    twice: { say: (c, w) => `${w.p(c.p)} has twice as many as ${w.p(c.q)}`, is: (c, T, d) => count(d, T, c.p) === 2 * count(d, T, c.q), miss: (c, T, d, w) => `${w.p(c.p)} has ${NUM[count(d, T, c.p)]} and ${w.p(c.q)} ${NUM[count(d, T, c.q)]}`, who: c => [c.p, c.q] },
    sum: { say: (c, w) => `${w.p(c.ps[0])} and ${w.p(c.ps[1])} have ${W.many(c.n)} together`, is: (c, T, d) => TR.sum(c.ps.map(p => count(d, T, p))) === c.n, miss: (c, T, d, w) => `${w.p(c.ps[0])} and ${w.p(c.ps[1])} have ${W.many(TR.sum(c.ps.map(p => count(d, T, p))))} together`, who: c => c.ps },
    level: { say: (c, w) => `${w.p(c.ps[0])} and ${w.p(c.ps[1])} together have as many as ${w.p(c.qs[0])} and ${w.p(c.qs[1])}`, is: (c, T, d) => TR.sum(c.ps.map(p => count(d, T, p))) === TR.sum(c.qs.map(p => count(d, T, p))), miss: (c, T, d, w) => `${w.p(c.ps[0])} and ${w.p(c.ps[1])} have ${W.many(TR.sum(c.ps.map(p => count(d, T, p))))}, ${w.p(c.qs[0])} and ${w.p(c.qs[1])} ${W.many(TR.sum(c.qs.map(p => count(d, T, p))))}`, who: c => c.ps.concat(c.qs) },
    /* the breakfast: everybody takes the best that is left */
    best: { say: () => 'they come one after another, nobody saw in what order, and each takes the best that is left', is: (c, T, d) => W.guests(d, T[0]).stop === null, miss: (c, T, d, w) => { const s = W.guests(d, T[0]), x = w.x(0, s.better), more = /s$/.test(x); return `${x} ${more ? 'are' : 'is'} still there, and ${w.p(s.stop)} likes ${more ? 'those' : 'that'} better`; }, who: (c, T, d) => { const s = W.guests(d, T[0]).stop; return s === null ? [] : [s]; } },
    /* parcels: at home it stays, else a neighbour who is home keeps it */
    post: { say: () => 'nobody home? Then one of the others who is home keeps the parcel', is: (c, T) => T[0].every((q, p) => T[0][q] === q), miss: (c, T, d, w) => { const p = T[0].findIndex(q => T[0][q] !== q), q = T[0][p]; return `${w.p(q)} was out, so nobody could keep a parcel at ${w.p(q)}’s`; }, who: (c, T) => T[0].filter(q => T[0][q] !== q).slice(0, 1) },
    at: { say: (c, w) => `${w.p(c.p)}’s parcel is at ${w.p(c.q)}’s`, is: (c, T) => T[0][c.p] === c.q, miss: (c, T, d, w) => `${w.p(c.p)}’s parcel is at ${w.p(T[0][c.p])}’s`, who: (c, T) => [c.p, c.q] },
    notat: { say: (c, w) => `${w.p(c.p)}’s parcel isn’t at ${w.p(c.q)}’s`, is: (c, T) => T[0][c.p] !== c.q, miss: (c, T, d, w) => `${w.p(c.p)}’s parcel is at ${w.p(c.q)}’s`, who: c => [c.p, c.q] },
    piled: { say: (c, w) => `exactly ${NUM[c.n]} parcels are at ${w.p(c.q)}’s`, is: (c, T) => T[0].filter(q => q === c.q).length === c.n, miss: (c, T, d, w) => { const n = T[0].filter(q => q === c.q).length; return `${n ? NUM[n] : 'no'} ${n === 1 ? 'parcel is' : 'parcels are'} at ${w.p(c.q)}’s`; }, who: c => [c.q] },
    /* one half right, one half wrong */
    halves: { say: () => 'each sentence: one half is right, one half is wrong', is: () => true, miss: () => '', who: () => [] },
    half: { say: (c, w, d) => `${say(d, c.a, w)}, ${w.p(c.b.p)} ${w.x(c.b.k, c.b.x)}`, is: (c, T, d) => val(d, c.a, T) !== val(d, c.b, T), miss: (c, T, d) => `both halves of this sentence are ${val(d, c.a, T) ? 'right' : 'wrong'}`, who: (c, T, d) => [c.a.p, c.b.p] },
    if: { say: (c, w, d) => `if ${say(d, c.a, w)}, ${say(d, c.b, w)}`, is: (c, T, d) => !val(d, c.a, T) || val(d, c.b, T), miss: (c, T, d, w) => `${say(d, c.a, w)}, but ${T0[c.b.t].miss(c.b, T, d, w)}`, who: (c, T, d) => [c.a.p, c.b.p] },
    /* held back for the measurement: no idea that trains uses these */
    move: { say: (c, w, d) => { const n = d.people.length - 1, [a, b] = d.kinds.map(k => KIND[k.id].label); return `every ${a} moved one place right, ${w.p(n)}’s to ${w.p(0)}` + (!b ? '' : d.go[1] ? `. The ${b} moved left, ${w.p(0)}’s to ${w.p(n)}` : `. The ${b} stayed`); }, is: () => true, miss: () => '', who: () => [] },
    was: { say: (c, w) => `at first ${w.p(c.p)} had ${w.x(c.k, c.x)}`, is: (c, T) => T[c.k][c.p] === c.x, miss: (c, T, d, w) => `at first ${w.p(c.p)} had ${w.x(c.k, T[c.k][c.p])}`, who: c => [c.p] },
    wasnot: { say: (c, w) => `at first ${w.p(c.p)} didn’t have ${w.x(c.k, c.x)}`, is: (c, T) => T[c.k][c.p] !== c.x, miss: (c, T, d, w) => `at first ${w.p(c.p)} had ${w.x(c.k, c.x)}`, who: c => [c.p] },
    wastie: { say: (c, w) => `at first ${w.x(c.k, c.x)} was with ${w.x(c.k2, c.x2)}`, is: (c, T) => owner(T, c.k, c.x) === owner(T, c.k2, c.x2), miss: (c, T, d, w) => `at first ${w.p(owner(T, c.k, c.x))} had ${w.x(c.k, c.x)}, but ${w.p(owner(T, c.k2, c.x2))} ${w.x(c.k2, c.x2)}`, who: (c, T) => [owner(T, c.k, c.x), owner(T, c.k2, c.x2)] },
    now: { say: (c, w) => `now ${w.p(c.p)} has ${w.x(c.k, c.x)}`, is: (c, T, d) => T[c.k][before(d, c.k, c.p)] === c.x, miss: (c, T, d, w) => `now ${w.p(c.p)} has ${w.x(c.k, T[c.k][before(d, c.k, c.p)])}`, who: c => [c.p] },
    nownot: { say: (c, w) => `now ${w.p(c.p)} doesn’t have ${w.x(c.k, c.x)}`, is: (c, T, d) => T[c.k][before(d, c.k, c.p)] !== c.x, miss: (c, T, d, w) => `now ${w.p(c.p)} has ${w.x(c.k, c.x)}`, who: c => [c.p] },
    nowtie: { say: (c, w) => `now ${w.x(c.k, c.x)} is with ${w.x(c.k2, c.x2)}`, is: (c, T, d) => holder(T, d, c.k, c.x) === holder(T, d, c.k2, c.x2), miss: (c, T, d, w) => `now ${w.p(holder(T, d, c.k, c.x))} has ${w.x(c.k, c.x)}, but ${w.p(holder(T, d, c.k2, c.x2))} ${w.x(c.k2, c.x2)}`, who: (c, T, d) => [holder(T, d, c.k, c.x), holder(T, d, c.k2, c.x2)] },
    /* whose present p has: that of whoever has q's. From hand to hand */
    via: { say: (c, w) => `${w.p(c.p)} got a present from whoever has ${w.x(0, c.q).replace(/ present$/, '')}`, is: (c, T) => T[0][c.p] === owner(T, 0, c.q), miss: (c, T, d, w) => `${w.have(0, w.p(c.p), T[0][c.p])}, but ${w.have(0, w.p(owner(T, 0, c.q)), c.q)}`, who: (c, T) => [c.p, owner(T, 0, c.q)] },
    twocolours: { say: () => 'nobody has two things of the same colour', is: (c, T, d) => { const [a, b] = d.kinds; return T[0].every((x, p) => a.things[x].slice(-1) !== b.things[T[1][p]].slice(-1)); }, miss: (c, T, d, w) => { const p = T[0].findIndex((x, q) => tint(d, 0, x) === tint(d, 1, T[1][q])); return `${w.p(p)} has two things in ${TINT[tint(d, 0, T[0][p])]}`; }, who: (c, T, d) => T[0].map((x, p) => tint(d, 0, x) === tint(d, 1, T[1][p]) ? p : -1).filter(p => p >= 0).slice(0, 1) },
    across: { say: (c, w, d) => { const o = z => z.p === undefined ? w.x(z.k, z.x) : w.p(z.p); return `${o(c.a)} ${c.a.k !== undefined && c.a.p === undefined && several(d, c.a) ? 'are' : 'is'} opposite ${o(c.b)}`; }, is: (c, T, d) => ref(c.b, T) === across(d, ref(c.a, T)), miss: (c, T, d, w) => { const a = ref(c.a, T), b = ref(c.b, T); return a === b ? `both of them are ${w.p(a)}` : `${c.a.x === undefined ? w.p(a) + ' sits' : w.have(c.a.k, w.p(a), c.a.x) + ' and sits'} opposite ${w.p(across(d, a))}`; }, who: (c, T) => [ref(c.a, T), ref(c.b, T)] },
    paid: { say: (c, w) => `${w.p(c.p)} paid ${c.n}`, is: (c, T, d) => price(d, T, c.p) === c.n, miss: (c, T, d, w) => `${w.p(c.p)} would pay ${price(d, T, c.p)}`, who: c => [c.p] }
  };
  const wrongFeat = (c, T, d) => d.people.findIndex((x, p) => feat(d, T, 0, p, c.f) !== (c.ps.includes(p) ? 1 : 0)), tint = (d, k, x) => number(d, k, x);
  W.many = n => ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'][n];
  const val = W.val = (d, c, T) => T0[c.t].is(c, T, d), say = (d, c, w) => T0[c.t].say(c, w, d);

  /* ---------- all tables, and which of them fit ---------- */
  const SPACE = {}, HELD = new WeakMap();
  /** Every way to fill the table. Parcels can lie together, everything else goes to one person each. */
  const space = W.space = d => {
    const n = d.people.length, many = KIND[d.kinds[0].id].many, m = d.kinds[0].things.length, k = [n, many ? 'many' : m, d.kinds.length].join('.'); if (SPACE[k]) return SPACE[k];
    const rows = many ? range(n ** n).map(i => range(n).map(p => Math.floor(i / n ** p) % n)) : m === n ? L.perms(n).map(x => x.at) : L.perms(m).map(x => x.line.slice(0, n)).filter((r, i, all) => !i || !TR.same(r, all[i - 1]));
    let all = [[]]; for (let i = 0; i < d.kinds.length; i++) all = all.flatMap(t => rows.map(r => t.concat([r]))); return SPACE[k] = all;
  };
  const PLAIN = ['has', 'not', 'nor', 'or', 'tie', 'untie', 'do', 'do2', 'at', 'notat', 'piled', 'try', 'line', 'across', 'half', 'if', 'loves', 'fans', 'cross', 'uncross', 'crosses', 'move', 'was', 'wasnot', 'wastie', 'now', 'nownot', 'nowtie', 'via'], KNOWN = new Map(); let kept = 0;      // these don't look at the things themselves, only at their numbers. At most 32 MB of them are kept: with five people and three things each, one alone takes 0.2
  /** One bit per table: does the clue hold there? */
  function mask(d, c) {
    const h = HELD.get(c); if (h && h.k === d.kinds) return h.m; const all = space(d), key = PLAIN.includes(c.t) ? all.length + '.' + d.people.length + (d.go || '') + JSON.stringify(c) : c.t === 'twocolours' ? d.kinds.map(k => k.things.join()).join('/') : null; let m = key && KNOWN.get(key);
    if (!m) { m = new Int32Array((all.length + 31) >> 5); for (let i = 0; i < all.length; i++) if (val(d, c, all[i])) m[i >> 5] |= 1 << (i & 31); if (key) { if ((kept += m.length) > 8e6) { KNOWN.clear(); kept = m.length; } KNOWN.set(key, m); } }
    HELD.set(c, { k: d.kinds, m }); return m;
  }
  const fitting = (d, skip, extra) => { const all = space(d), e = new Int32Array((all.length + 31) >> 5).fill(-1); if (all.length & 31) e[all.length >> 5] = (1 << (all.length & 31)) - 1; d.clues.forEach((c, i) => { if (skip === i || Array.isArray(skip) && skip.includes(i)) return; const m = mask(d, c); for (let j = 0; j < e.length; j++) e[j] &= m[j]; }); if (extra) for (let j = 0; j < e.length; j++) e[j] &= extra[j]; return e; };
  const bits = m => { const out = []; for (let j = 0; j < m.length; j++) for (let x = m[j]; x; x &= x - 1) out.push(j * 32 + 31 - Math.clz32(x & -x)); return out; };
  /** The tables that fit all clues, without those in skip. */
  W.solve = (d, skip) => { const all = space(d); return bits(fitting(d, skip)).map(i => all[i]); };
  W.count = (d, skip) => { const m = fitting(d, skip); let k = 0; for (let j = 0; j < m.length; j++) for (let x = m[j]; x; x &= x - 1) k++; return k; };
  /** Does clue a alone already say what clue b says? */
  W.implies = (d, a, b) => { const x = mask(d, a), y = mask(d, b); for (let j = 0; j < x.length; j++) if (x[j] & ~y[j]) return false; return true; };
  /** What is the same in all of them; where they differ: '?'. */
  W.marks = tables => tables[0].map((r, k) => r.map((x, p) => tables.every(t => t[k][p] === x) ? x : '?'));
  const agrees = (a, T) => a.every((r, k) => r.every((x, p) => x === '?' || x === null || x === T[k][p]));

  /* ---------- clues in words ---------- */
  const writer = (d, person, thing) => { const w = { p: person, x: (k, x) => { const K = KIND[d.kinds[k].id]; return (K.bare || K.owned || K.many ? '' : 'the ') + thing(k, x) + (K.owned ? noun(K) : K.tint ? ' ' + K.label : ''); }, have: (k, s, x) => KIND[d.kinds[k].id].have(s, w.x(k, x)), not: (k, s, x) => KIND[d.kinds[k].id].not(s, w.x(k, x)), one: (k, x) => KIND[d.kinds[k].id].one(w.x(k, x)), r: r => r.p !== undefined ? person(r.p) : w.one(r.k, r.x) }; return w; };
  const plainW = d => writer(d, p => d.people[p].name, (k, x) => word(d, k, x));
  W.plain = (d, c) => cap(say(d, c, plainW(d))) + '.';
  const richW = d => writer(d, p => `<span class="who-n">${L.face(d.people[p], null, true)}<b>${esc(d.people[p].name)}</b></span>`, (k, x) => `<span class="who-n">${pic(d.kinds[k].things[x])}<b>${esc(word(d, k, x))}</b></span>`);
  /** What is so in this table instead of what the clue says. */
  W.instead = (d, c, T) => T0[c.t].miss(c, T, d, plainW(d));

  /* ---------- the picture ---------- */
  const clueHtml = (d, i, st) => { const c = d.clues[i]; return `<p class="who-clue${c.rule ? ' who-rule' : ''}${st ? ' who-' + st : ''}"><span>${cap(say(d, c, richW(d)))}.</span></p>`; };
  const thing = (d, k, x, cls) => { const K = KIND[d.kinds[k].id]; return `<span class="who-thing${cls || ''}" data-k="t${k}.${x}" role="img" aria-label="${esc(spoken(d, k, x))}">${K.many || K.named ? `<i class="who-parcel">${pic('box')}<b>${esc(d.people[x].name)}</b></i>` : pic(d.kinds[k].things[x])}${d.prices ? `<b class="who-price">${d.prices[k][x]}</b>` : ''}</span>`; };
  /* Where hats, cups or kites have colours, the shirts have none: the same colour on both would look like a clue. */
  const body = (d, x, mood) => { const s = L.face(x, mood); return ['hat', 'string'].includes(d.kinds[0].id) ? s.replace(/var\(--c\d\)/g, 'var(--line)') : s; };
  /** The kites in their order, and the cloud before the strings. o.open: the strings show, from everybody who holds one. */
  const CLOUD = '<svg class="who-cloud" viewBox="1 0 364 40" preserveAspectRatio="none" aria-hidden="true"><path d="M14 34C-2 34-2 18 12 17 14 6 34 5 42 12 54 1 78 2 86 11c12-10 34-9 42 1 10-11 36-12 46-1 12-11 36-10 44 1 10-11 36-11 46 0 12-10 34-9 42 1 14-8 34-6 38 5 20 0 24 16 6 16Z"/></svg>';
  const sky = (d, rows, o) => {
    const n = d.people.length, x = i => ((i + 0.5) * 100 / n).toFixed(1), no = p => (o.faces || {})[p] === 'no';
    return `<div class="who-sky" role="img" aria-label="Kites 1 to ${n} from left to right. ${o.open ? 'The strings show.' : 'A cloud hides the strings.'}">${o.open ? `<svg class="who-lines" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${rows[0].map((k, p) => typeof k === 'number' ? `<path d="M${x(k)} 0 ${x(p)} 100"${no(p) ? ' class="who-cut"' : ''}/>` : '').join('')}</svg>` : CLOUD}<div class="who-kites">${d.kinds[0].things.map((t, x) => rows[0].includes(x) ? pic(t) : loose(d, 0, x, pic(t), o)).join('')}</div></div>`;
  };
  /** A free thing that can be tapped. */
  const loose = (d, k, x, html, o) => o.pick ? `<button class="who-pick" data-do="t${k}.${x}" aria-label="${esc(spoken(d, k, x))}" aria-pressed="${o.hand === k + '.' + x}">${html}</button>` : html;
  const flies = d => d.kinds[0].id === 'string';
  /** The people, what each has in this table, and what still lies in the middle. o: { faces: { p: mood }, back: [things that jump out, 'k.x'], note: words below the people, open: the strings show, pick: the things that are still free can be tapped, hand: the one that is picked up } */
  function scene(d, rows, o) {
    o = o || {}; const many = KIND[d.kinds[0].id].many, faces = o.faces || {}, given = (k, x) => many ? rows[k][x] !== null && rows[k][x] !== '?' : rows[k].includes(x);
    const folk = d.people.map((x, p) => {
      const wears = d.kinds.flatMap((kd, k) => KIND[kd.id].worn && typeof rows[k][p] === 'number' ? [kd.things[rows[k][p]]] : []), mine = many ? range(d.people.length).filter(q => rows[0][q] === p).map(q => thing(d, 0, q)) : d.kinds.flatMap((kd, k) => rows[k][p] === null || KIND[kd.id].worn && rows[k][p] !== '?' ? [] : rows[k][p] === '?' ? ['<span class="who-thing who-open">?</span>'] : [thing(d, k, rows[k][p], o.back && o.back.includes(k + '.' + rows[k][p]) ? ' who-back' : '')]);
      return `<div class="who-one${faces[p] === 'no' ? ' who-no' : ''}"><span class="who-fig">${body(d, Object.assign({}, x, { has: x.has.concat(wears) }), faces[p] || null)}</span><b>${esc(x.name)}</b><span class="who-spot">${mine.join('')}</span></div>`;
    });
    const free = d.kinds.flatMap((kd, k) => (many ? d.people : kd.things).map((_, x) => given(k, x) ? '' : loose(d, k, x, thing(d, k, x), o)));
    if (flies(d)) return sky(d, rows, o) + `<div class="who-folk">${folk.join('')}</div>${o.note ? `<em class="who-note">${o.note}</em>` : ''}`;
    return `<div class="who-folk${d.seats ? ' who-seats' : ''}"${d.seats && folk.length > 4 ? ` style="--s:${folk.length / 2}"` : ''}>${d.seats ? folk.slice(0, folk.length / 2).join('') + '<i class="who-board"></i>' + folk.slice(folk.length / 2).join('') : folk.join('')}</div><div class="who-free">${o.note ? `<em class="who-note">${o.note}</em>` : ''}${free.join('')}</div>`;
  }
  const likes = (d, narrow) => !d.likes ? '' : `<div class="who-likes${narrow ? ' who-narrow' : ''}">${d.likes.map((l, p) => `<span class="who-like" aria-label="${esc(d.people[p].name)} likes, best first: ${l.map(x => word(d, 0, x)).join(', ')}">${L.face(d.people[p], null, true)}<b>${esc(d.people[p].name)}</b>${l.map((x, i) => `${i ? '<i>›</i>' : ''}${pic(d.kinds[0].things[x])}`).join('')}</span>`).join('')}</div>`;
  /** Only in puzzles that are held back. d.dense 1: short sentences; 2: many of them, or many people, so they stand closer together, too. */
  const dense = d => d.dense > 1;
  const skyH = th => th > 40 ? 104 : th > 31 ? 84 : th > 27 ? 68 : 58;
  /** How large everything is in this box. need: the least height this board can have. */
  function sizes(d, box, scaled) {
    const n = d.people.length, fs = scaled || TR.ui && TR.ui.fs || 1, Wd = Math.min(box.w, 620), words = d.kinds.flatMap((k, i) => k.things.map((_, x) => word(d, i, x))), glue = t => words.reduce((s, x) => x.includes(' ') ? s.split(x).join(x.replace(' ', '\u00a0')) : s, t), icons = d.people.map(x => x.name).concat(words.map(glue)), texts = d.clues.filter(c => !(c.rule && box.wide)).map(c => glue(W.plain(d, c))), gifts = KIND[d.kinds[0].id].owned ? t => t.replace(/\S+’s/g, 'mm$&') : t => t, lists = d.likes ? Math.ceil(n / 2) * 36 : 0;
    const close = dense(d), seen = d.kinds.some(k => KIND[k.id].wordless || k.things.length > n && !KIND[k.id].bare) || !!d.prices, stage = (fig, th, free) => (d.seats ? 2 * (Math.max(fig + 15 * fs, d.kinds.length * th * 0.8) + 3) + 14 : fig + 15 * fs + th + 3) + (flies(d) ? skyH(th) + 18 : free ? Math.ceil(all / Math.floor((Wd + space) / (th + space))) * th + (close ? 8 : 14) : 8);
    /* without the small faces a name has no picture, but somebody's present still has one: gifts makes room for it */
    const high = (f, lean) => texts.map(t => { const k = L.lines(lean ? gifts(t) : t, (Wd - (close ? 20 : 24)) / (f * fs), lean ? icons.slice(n) : icons); return close ? Math.max(21, k * 1.24 * f * fs + 5) + 2 : Math.max(26, k * 1.3 * f * fs + 9) + 3; });
    const all = KIND[d.kinds[0].id].many ? n : TR.sum(d.kinds.map(k => k.things.length)), space = close ? d.prices ? 8 : 5 : TR.clamp(Wd * 0.03, 4, 14);      // what still lies there can need two rows
    const most = Math.min(112, (Wd / n - 8) * 1.217), big = d.kinds.length === 1 ? 54 : 44;
    const steps = [[17.5, most, big, false, true], [17, Math.min(most, 92), 38, false, true], [16, Math.min(most, 74), 34, false, true], [15.5, 56, 32, false, true], [14.5, 48, 28, false, true], [14, 40, 28, true, true], [13.5, 38, 26, true, true], [13, 36, 25, true, true], ...(!close ? [[13, 36, 25, true, seen]] : [[12.6, 33, 24, true, true], [12.6, 31, 22, true, true], [13, 36, 25, true, seen], [12.6, 34, 25, true, seen], [12.6, 31, 24, true, seen], ...(fs > 1.1 ? [[12, 34, 25, true, seen], [11.4, 34, 25, true, seen], [10.8, 32, 24, true, seen]] : [])])];      // on the tightest boards the things that are still free are only in the fields
    for (const [f, fig, th, lean, free] of steps) {
      const need = TR.sum(high(f, lean)) + lists + stage(fig, th, free); if (need <= box.h - (close ? 1 : 0) || steps.at(-1)[0] === f && steps.at(-1)[1] === fig && steps.at(-1)[4] === free) return { W: Wd, H: Math.round(Math.min(box.h, need + (d.clues.length + 1) * 11)), f, free, fig: Math.round(fig), th, lean, need: Math.round(need) };
    }
  }
  W.sizes = sizes;
  /** Does the board fit on the three tightest screens? */
  W.fits = d => { const t = d.kinds.length === 1 ? 74 : 16 + 46 * d.kinds.length, ask = d.kinds[0].id === 'present' ? 26 : 0; return sizes(d, { w: 256, h: 284, wide: true }, 1).need <= 283 && sizes(d, { w: 336, h: 392 - ask - t }, 1).need <= 391 - ask - t && sizes(d, { w: 336, h: 458 - ask * 1.3 - t }, 1.3).need <= 457 - ask * 1.3 - t; };      // the question about the presents takes two lines
  const rows = (d, f) => d.clues.map((c, i) => f(c) ? `<div class="who-row" data-at="c${i}">${clueHtml(d, i)}</div>` : '').join('');
  const plate = (d, w, box) => { const z = sizes(d, box); return `<div class="who-box${dense(d) ? ' who-dense' : ''}${z.lean ? ' who-lean' : ''}${z.free ? '' : ' who-tight'}" style="width:${z.W}px;min-height:${z.H}px;--n:${d.people.length};--f:${z.f}px;--fig:${z.fig}px;--th:${z.th}px${flies(d) ? `;--sky:${skyH(z.th)}px` : ''}"><div class="who-clues">${rows(d, c => !(c.rule && box.wide))}${likes(d, z.W < 360)}</div><div class="who-scene" data-at="scene">${scene(d, w.rows, { pick: z.free && (z.th > 35 || z.W >= 36 * (flies(d) ? d.kinds[0].things.length : TR.sum(d.kinds.map(k => KIND[k.id].many ? d.people.length : k.things.length)))), hand: w.hand })}</div></div>`; };

  /* ---------- the run ---------- */
  const empty = d => d.kinds.map(() => d.people.map(() => null));
  /** The clues light up one after the other and stop at the first that this table breaks. */
  function hold(d, a) {
    const all = space(d); let left = all.filter(T => agrees(a, T)); const whole = left.length === 1 ? left[0] : null, faces = {}, steps = [];
    for (let i = 0; i < d.clues.length; i++) {
      const c = d.clues[i], next = left.filter(T => val(d, c, T)), ok = next.length > 0, T = whole, t = 'c' + i, who = T ? T0[c.t].who(c, T, d) : [];
      if (c.t === 'best' && T) {      // the guests come in, one after the other
        const s = W.guests(d, T[0]), row = d.people.map(() => null); steps.push({ at: 'scene', show: scene(d, [row]), ok: true, t: 'g' });
        s.order.forEach((p, j) => { row[p] = T[0][p]; faces[p] = 'ok'; steps.push({ at: 'scene', show: scene(d, [row.slice()], { faces: Object.assign({}, faces) }), ok: true, t: 'g' + j }); });
        if (s.stop !== null) { faces[s.stop] = 'no'; row[s.stop] = T[0][s.stop]; }
        steps.push({ at: 'scene', show: scene(d, ok ? a : [row], { faces: Object.assign({}, faces), back: ok ? [] : ['0.' + T[0][s.stop]] }), ok: true, t }, { at: t, show: clueHtml(d, i, ok ? 'fine' : 'clash'), ok, t });
      } else {
        for (const p of who) if (ok || faces[p] !== 'no') faces[p] = ok ? 'ok' : 'no';
        const now = /^now/.test(c.t), rows = now ? moved(d, a) : a, back = ok || !T ? [] : d.kinds.flatMap((_, k) => who.map(p => k + '.' + (KIND[d.kinds[0].id].many ? c.p : now ? moved(d, T)[k][p] : T[k][p]))).filter(x => c.k === undefined || x[0] === String(c.k) || x[0] === String(c.k2));
        steps.push({ at: 'scene', show: scene(d, rows, { faces: Object.assign({}, faces), back, open: true }), ok: true, t }, { at: t, show: clueHtml(d, i, ok ? 'fine' : 'clash'), ok, t });
      }
      if (!ok) return { steps, stop: i, T };
      left = next;
    }
    return { steps, stop: null, left };
  }
  /** The last free thing goes in by itself. */
  const rest = (r, m) => { const gap = r.indexOf(null), over = range(m).filter(x => !r.includes(x)); if (m === r.length && gap >= 0 && r.lastIndexOf(null) === gap && over.length === 1) r[gap] = over[0]; };
  /** This free thing goes to this person. */
  /** The rule for everybody beside a wide picture. Where things move it is long: two lines, without the small faces. */
  const sideRule = d => `<div class="who-side${d.clues.some(c => c.t === 'move') ? ' who-brief' : ''}">${rows(d, c => c.rule)}</div>`;
  const give = (d, w, k, p, x) => { const rows = w.rows.map(r => r.slice()); rows[k][p] = x; rest(rows[k], d.kinds[k].things.length); return { rows, last: null, base: null, step: 0, hand: null }; };
  const field = id => { const m = /^f(\d)\.(\d)$/.exec(id); return m && [+m[1], +m[2]]; };

  TR.place({
    id: 'who', name: 'Who has what', version: 1,
    how: 'Tap a thing, then a field. Or tap only the field: the next free thing goes in; tap again for the one after it. The last free thing goes in by itself. If nothing is free, two people swap. After the things comes “?”: can’t be known. When every field is full, tap “Check”.',
    levels: ['Traces on a table', 'Two people, one line', 'Behind the cloud', 'Sums and doors', 'Who was home?', 'Half right'],
    ideas: [], script: {},
    controls: () => ({ ask: 'Who has which pet?', level: 1, data: { people: [{ name: 'Ada', hair: 'bob', col: 0, has: [] }, { name: 'Bo', hair: 'crop', col: 1, has: [] }, { name: 'Cem', hair: 'curls', col: 2, has: [] }], kinds: [{ id: 'pet', things: ['dog', 'cat', 'fish'] }], clues: [{ t: 'has', k: 0, p: 0, x: 0 }, { t: 'not', k: 0, p: 1, x: 1 }], key: [0, 1], why: 'Ada has the dog. Bo doesn’t have the cat, so Bo has the fish. The cat is left for Cem.' }, answer: [[0, 2, 1]],
      guide: [{ say: 'Ada has the dog. Tap the dog.', at: 't0.0' }, { say: 'Now tap the field below Ada.', at: 'f0.0' }, { say: 'Or tap only a field, and the next free pet goes in. Try Bo’s.', at: 'f0.1' }, { say: 'But Bo doesn’t have the cat. Tap again for the next one.', at: 'f0.1' }, { say: 'The last one goes to Cem by itself. Check it.', at: 'main' }] }),

    start: it => ({ rows: empty(it.data), last: null, base: null, step: 0, hand: null }),
    plate: (it, w, box) => plate(it.data, w, box),
    tools(it, w, box) {
      const d = it.data, one = d.kinds.length === 1, K = k => KIND[d.kinds[k].id];
      return `<div class="who-table${one ? d.people.length > 6 ? ' who-single who-seven' : ' who-single' : d.people.length > 4 ? ' who-five' : ''}${w.hand ? ' who-wait' : ''}" style="--n:${d.people.length};--k:${d.kinds.length}">${one ? '' : '<span></span>'}${d.people.map(x => `<span class="who-head">${esc(x.name)}${K(0).many ? '’s' : ''}</span>`).join('')}` + d.kinds.map((kd, k) => (one ? '' : `<span class="who-kind">${K(k).label}</span>`) + d.people.map((x, p) => { const v = w.rows[k][p], set = typeof v === 'number'; return `<button class="key who-field${w.last === k + '.' + p ? ' who-last' : ''}" data-do="f${k}.${p}" aria-label="${esc(x.name)}, ${K(k).label}: ${v === null ? 'empty' : v === '?' ? 'can’t be known' : esc(spoken(d, k, v))}">${set ? (K(k).many ? L.face(d.people[v], null, true) : pic(kd.things[v])) + (K(k).wordless ? '' : `<b${/^\S{9,}$/.test(word(d, k, v)) ? ' class="who-long"' : ''}>${esc(word(d, k, v))}</b>`) : v === '?' ? '<b class="who-q">?</b><small>can’t be known</small>' : '<i></i>'}</button>`; }).join('')).join('') + '</div>' + (box.wide && d.clues.some(c => c.rule) ? sideRule(d) : '');      // on a phone held sideways the rule stands under the table
    },
    toolsHeight(it, v) { const k = it.data.kinds.length, low = v.h < 700 || v.wide, rule = v.wide ? it.data.clues.find(c => c.rule) : null; return (k === 1 ? low ? 74 : 86 : 16 + k * (low ? 46 : 54)) + (rule ? L.lines(W.plain(it.data, rule), 21) * 19 + 14 : 0) + (v.wide && it.guide ? 7 : 0); },
    tap(it, w, id) {
      const d = it.data, t = /^t(\d)\.(\d)$/.exec(id); let f = field(id === 'known' ? 'f' + w.last : id);
      if (t) {      // a thing: into the field that was just tapped, or into the hand until a field is tapped. A parcel is its own field
        const k = +t[1], x = +t[2]; if (!w.rows[k]) return w; if (KIND[d.kinds[k].id].many) return this.tap(it, w, `f${k}.${x}`); if (!(x < d.kinds[k].things.length) || w.rows[k].includes(x)) return w;
        if (w.last && +w.last[0] === k) return give(d, w, k, +w.last[2], x); const hand = k + '.' + x; return Object.assign({}, w, { last: null, base: null, step: 0, hand: w.hand === hand ? null : hand });
      }
      if (w.hand && f && f[1] < d.people.length && w.rows[f[0]]) return give(d, w, +w.hand[0], f[1], +w.hand[2]);
      if (!f || !w.rows[f[0]] || !(f[1] < d.people.length)) return w;
      const [k, p] = f, last = k + '.' + p, many = KIND[d.kinds[k].id].many, all = range(many ? d.people.length : d.kinds[k].things.length), known = id === 'known', again = !known && w.last === last && w.base, base = again ? w.base : w.rows[k].slice(), own = base[p], r = base.slice(), rows = w.rows.map((x, i) => i === k ? r : x.slice());
      /* Where each thing goes to somebody, a “?” never stands alone: the last empty field gets one too. */
      const pair = () => { const gap = r.indexOf(null); if (!many && all.length === r.length && r[p] === '?' && r.filter(x => x === '?').length === 1 && gap >= 0 && r.lastIndexOf(null) === gap) r[gap] = '?'; };
      if (known) { r[p] = own === '?' ? null : '?'; pair(); return { rows, last, base: null, step: 0, hand: null }; }
      /* What the taps on one field go through: what is free, from the thing it has on; if nothing is, everything (then two people swap); then “?”, empty, and what it had. A parcel starts at home. */
      const others = all.filter(x => x !== own), free = others.filter(x => many || !base.includes(x)), from = typeof own === 'number' ? own : -1, turn = l => many ? l.filter(x => x === p).concat(l.filter(x => x !== p)) : l.filter(x => x > from).concat(l.filter(x => x < from)), cycle = turn(free.length ? free : others).concat(['?', null].filter(x => x !== own), [own]), step = again ? (w.step + 1) % cycle.length : 0;
      r[p] = cycle[step]; pair(); const q = many || typeof r[p] !== 'number' ? -1 : base.findIndex((x, i) => x === r[p] && i !== p); if (q >= 0) r[q] = own;
      if (!many && typeof r[p] === 'number') rest(r, all.length);
      return { rows, last, base, step, hand: null };
    },
    main(it, w) {
      const d = it.data, no = d.people.filter((x, p) => w.rows.some(r => r[p] === null)), k = no.length ? -1 : w.rows.findIndex((r, i) => !KIND[d.kinds[i].id].many && d.kinds[i].things.length === r.length && r.filter(x => x === '?').length === 1);
      if (k >= 0) return { label: 'Check', ready: false, final: true, why: `Only one thing is left for ${d.people[w.rows[k].indexOf('?')].name}. A “?” never stands alone.` };
      return { label: 'Check', ready: !no.length, final: true, why: no.length === d.people.length ? 'Tap the fields below the people.' : no.length ? `${list(no.map(x => x.name))} still ${no.length > 1 ? 'have' : 'has'} an empty field.` : '' };
    },
    value: (it, w) => w.rows.map(r => r.slice()),
    fill: (it, a) => ({ rows: a.map(r => r.slice()), last: null, base: null, step: 0, hand: null }),
    judge: (it, a) => ({ right: TR.same(a, it.answer) }),
    keys: (it) => Object.assign({ '?': 'known' }, Object.fromEntries(it.data.kinds.flatMap((_, k) => it.data.people.map((_, p) => [String(k * it.data.people.length + p + 1), `f${k}.${p}`])))),
    run(it, a) {
      const d = it.data, h = hold(d, a), sols = W.solve(d), open = it.answer.some(r => r.includes('?')), all = (o, note) => ({ at: 'scene', show: scene(d, o, { note, open: true, faces: Object.fromEntries(d.people.map((_, p) => [p, 'ok'])) }), ok: true });
      if (h.stop !== null) return { end: 'breaks', steps: h.steps, say: h.T ? d.clues[h.stop].t === 'best' ? cap(W.instead(d, d.clues[h.stop], h.T)) + '.' : `In your table, ${W.instead(d, d.clues[h.stop], h.T)}.` : 'With this table, that sentence can’t be true.' };
      const names = m => list(d.people.filter((_, p) => m.some(r => r[p] === '?')).map(x => x.name));
      if (TR.same(a, it.answer)) return open ? { end: 'right', say: `More than one table works. So ${names(a)} can’t be known.`, steps: [Object.assign(all(sols[0], 'one table that fits'), { t: 'one' }), Object.assign(all(sols[sols.length - 1], 'another table that fits'), { t: 'two' }), Object.assign(all(a), { t: 'end' })] } : { end: 'right', say: 'Everything fits. No other table does.', steps: h.steps.concat(Object.assign(all(a), { t: 'end' })) };
      const shy = a.flatMap((r, k) => r.filter((x, p) => x === '?' && it.answer[k][p] !== '?')).length;
      if (shy) return { end: 'none', say: shy === 1 ? 'One “can’t be known” here can be found out.' : 'Some “can’t be known” here can be found out.', steps: [] };
      return { end: 'heavier', say: 'This works. So does another. Where they differ, choose “?”.', steps: h.steps.concat(Object.assign(all(sols.find(T => !agrees(a, T)) || sols[0], 'another table that fits'), { t: 'other' })) };
    },
    tell(it) {
      const d = it.data, first = d.key || [], order = first.concat(range(d.clues.length).filter(i => !first.includes(i))), rows = empty(d), steps = [{ at: 'scene', show: scene(d, rows), ok: true, t: 0 }].concat(d.clues.map((_, i) => ({ at: 'c' + i, show: clueHtml(d, i), ok: true, t: 0 })));
      let left = space(d);
      order.forEach((i, j) => {      // what is settled after this clue moves to its owner
        left = left.filter(T => val(d, d.clues[i], T)); const m = W.marks(left), t = 'c' + i; m.forEach((r, k) => r.forEach((x, p) => { if (x !== '?' || j === order.length - 1) rows[k][p] = x; }));
        steps.push({ at: 'c' + i, show: clueHtml(d, i, 'fine'), ok: true, t }, { at: 'scene', show: scene(d, rows.map(r => r.slice()), { open: true }), ok: true, t });
      });
      return { say: this.why(it), steps, work: this.fill(it, it.answer) };
    },
    refuted(it, a) { const h = hold(it.data, a); return h.stop === null ? null : { at: 'c' + h.stop }; },
    why: it => it.data.why,
    /* Everything the picture shows, so that the puzzle can be solved from these words alone. */
    words(it, w) {
      const d = it.data, K = k => KIND[d.kinds[k].id], N = d.people.map(x => x.name);
      return (d.seats ? `${N.length > 4 ? 'Three' : 'Two'} sit on each side of a table: ${range(N.length / 2).map(p => `${N[p]} faces ${N[across(d, p)]}`).join(', ')}. ` : '') + `From left to right: ${N.join(', ')}. ` + (flies(d) ? `Kites 1 to ${N.length} fly above them, also from left to right. ` : '') + d.clues.map(c => (c.rule ? 'A rule: ' : '') + W.plain(d, c)).join(' ') + (d.likes ? ' ' + d.likes.map((l, p) => `${N[p]} likes, best first: ${l.map(x => word(d, 0, x)).join(', ')}.`).join(' ') : '')
        + ' ' + d.kinds.map((kd, k) => K(k).many ? `Parcels can be: ${N.map(x => `at ${x}’s`).join('; ')}.` : `${cap(K(k).label)}: ${kd.things.map((_, x) => spoken(d, k, x) + (d.prices ? ' costs ' + d.prices[k][x] : '')).join('; ')}.`).join(' ')
        + ' Your table: ' + d.people.map((x, p) => `${x.name}${K(0).many ? '’s parcel' : ''}, ${d.kinds.map((kd, k) => w.rows[k][p] === null ? 'nothing yet' : w.rows[k][p] === '?' ? 'can’t be known' : spoken(d, k, w.rows[k][p])).join(', ')}`).join('; ') + '.' + (w.hand ? ` Picked up: ${spoken(d, +w.hand[0], +w.hand[2])}.` : '');
    },
    looks: it => { const d = it.data, half = it.answer.map(r => r.map((x, p) => p % 2 ? null : x)); return [{ rows: half, last: '0.0', base: null, step: 0, hand: null }, { rows: it.answer.map((r, k) => r.map((x, p) => (p + k) % 2 ? '?' : x)), last: null, base: null, step: 0, hand: null }]; },
    thumb(it, b) {
      const d = it.data, n = d.people.length, w = 160 / n, many = KIND[d.kinds[0].id].many, put = (s, x, y, z) => s.replace(/<svg class="[^"]*"/, `<svg x="${x.toFixed(1)}" y="${y}" width="${z}" height="${z}"`);
      return `<svg viewBox="0 0 160 72" width="${b.w}" height="${b.h}">` + d.people.map((x, p) => put(L.face(x, 'ok', true), w * p + w / 2 - 17, 2, 34) + (many ? [it.answer[0].filter(q => q === p).length].filter(Boolean).map(k => put(pic('box'), w * p + w / 2 - 14, 40, 26) + `<text x="${(w * p + w / 2 + 14).toFixed(1)}" y="60" font-size="13" font-weight="800">${k}</text>`).join('') : it.answer.map((r, k) => r[p] === '?' ? `<text x="${(w * p + w / 2 + (k - (d.kinds.length - 1) / 2) * 20).toFixed(1)}" y="61" text-anchor="middle" font-size="19" font-weight="800">?</text>` : put(pic(d.kinds[k].things[r[p]]), w * p + w / 2 - (d.kinds.length > 1 ? 18 - k * 19 : 14), 41, d.kinds.length > 1 ? 18 : 28)).join(''))).join('') + '</svg>';
    }
  });
})();
