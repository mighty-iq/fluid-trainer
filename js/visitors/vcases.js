/* Small decisions, a visitor: met once, never trained. Eight little stories with a choice at the end. Tap the better choice and the one reason that decides it.
   The four thoughts behind them are never taught: what is spent already, what else the time or the room could bring, how often times how much, pay that doubles.
   item.data   { story, unit, names: [two], gone, lead, cols, rows, reasons: [{ side, text, no }], end, scene, tell }
               gone: spent before the choice · rows: what differs from now on, column by column; cols: [text over the column, how many it spans] · no: why a reason doesn't decide (null: it does) · end: how the story went on
   work        { choice, reason, told }   told: the solution plays; only there the amounts stand in two lanes of discs (struck through: spent, hollow with a minus: goes out, full with a plus: comes in)
   Pieces of the solution are html in sizes that CSS counts from --d and --f, because `tell` gets no box. */
(function () {
  'use strict';
  const TR = globalThis.TR, esc = TR.esc, sum = a => a.reduce((s, x) => s + x, 0), fs = () => (TR.ui && TR.ui.fs) || 1, sg = n => (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n), ASK = 'Which is better now? Then tap the reason that decides it.';

  /* why: [speaks for which choice, text, why it doesn't decide (null: it does)]. More than one is true; one alone holds every amount from now on */
  const CASES = {
    v1: { scene: 'pond', story: 'Mona has dug 5 hours for a frog pond, and 4 hours are left. A neighbour gives away a plastic pond, just as good: 1 hour, and it’s done. Two frogs are waiting at the fence.', unit: 'hours', names: ['Keep digging', 'Plastic pond'], gone: 5, lead: 'Hours', cols: [['so far', 1], ['still to do', 1]], rows: [[-4], [-1]], choice: 1, reason: 1,
      why: [[0, '5 hours are done, only 4 are left', 'The 5 hours are gone either way.'], [1, '1 hour is less than 4', null], [1, '5 hours of digging are enough', 'It doesn’t say what is left to do.'], [0, '5 hours of work would be lost', 'They are gone either way.']],
      tell: 'The 5 hours are gone either way. From now on it is 4 hours or 1, for a pond just as good.', end: 'That evening the frogs moved in.' },
    v2: { scene: 'vase', story: 'In the next 4 evenings the museum cat pushes one vase off the shelf. That is certain, only the evening isn’t. A vase costs 8 coins. A guard who watches the cat costs 1 coin an evening.', unit: 'coins', names: ['Pay the guard', 'No guard'], gone: 0, lead: 'Evening', cols: [['1', 1], ['2', 1], ['3', 1], ['4', 1]], rows: [[-1, -1, -1, -1], [0, 0, 0, -8]], choice: 0, reason: 2,
      why: [[1, '4 payments, but only 1 broken vase', 'That counts how often, not how much.'], [1, 'On 3 of 4 evenings nothing breaks', 'On one evening 8 coins are gone.'], [0, '4 evenings cost 4 coins, the vase 8', null], [0, '1 evening costs 1 coin, the vase 8', 'That is one evening. The guard comes on four.']],
      tell: 'All four evenings count: the guard costs 4 coins, the vase 8. Mostly nothing happens, and the guard is still worth it.', end: 'The guard brought a ball of wool. Not one vase fell.' },
    v3: { scene: 'ghost', story: 'The library has a ghost and needs somebody brave for 4 nights. You choose the pay: 3 coins a night, or 1 coin for the first night and then each night twice as much as the night before.', unit: 'coins', names: ['3 a night', 'Doubling'], gone: 0, lead: 'Night', cols: [['1', 1], ['2', 1], ['3', 1], ['4', 1]], rows: [[3, 3, 3, 3], [1, 2, 4, 8]], choice: 1, reason: 3,
      why: [[1, 'The last night alone gives 8, not 3', 'That is one night. All four count.'], [0, '3 a night gives 12, doubling only 10', 'Doubling gives 1, 2, 4 and 8. That is 15.'], [0, 'After 3 nights, 3 a night leads 9 to 7', 'Those are three nights. All four count.'], [1, 'Doubling gives 15, 3 a night only 12', null]],
      tell: 'Doubling brings 1, 2, 4, 8: that is 15. Three a night brings 12. The last night beats the first three together.', end: 'The ghost was the librarian, looking for a pair of glasses.' },
    v4: { scene: 'lamp', story: 'A garden lamp worth 3 coins stands outside for 4 weeks. One week the magpie will steal it, nobody knows which. A box with a lock costs 2 coins a week.', unit: 'coins', names: ['Rent the box', 'No box'], gone: 0, lead: 'Week', cols: [['1', 1], ['2', 1], ['3', 1], ['4', 1]], rows: [[-2, -2, -2, -2], [0, 0, 0, -3]], choice: 1, reason: 0,
      why: [[1, '4 weeks of box cost 8, the lamp 3', null], [0, 'Without a box the lamp is gone for sure', 'It doesn’t say what is cheaper.'], [1, 'In 3 of 4 weeks nothing is stolen', 'That counts how often, not how much.'], [0, '1 week of box costs 2, the lamp 3', 'That is one week. The lamp is outside for four.']],
      tell: 'Four weeks of box cost 8 coins, a new lamp costs 3. Here it is cheaper to let the magpie have it.', end: 'Now the magpie’s nest has the best light in the garden.' },
    v5: { scene: 'boxes', story: 'The puppet museum keeps empty boxes in its sunny room. A painter would love that room and pay 5 coins a month for it. The boxes could go into a garage for 2 coins a month.', unit: 'coins', names: ['Rent a garage', 'Leave the boxes'], gone: 0, lead: 'A month', cols: [['garage', 1], ['painter', 1]], rows: [[-2, 5], [0, 0]], choice: 0, reason: 2,
      why: [[1, 'The room is theirs, so it costs nothing', 'That leaves out the 5 coins from the painter.'], [0, 'Boxes don’t need a sunny room', 'It doesn’t say what the garage costs.'], [0, 'The painter pays 5, the garage takes 2', null], [1, 'Here 0 coins, in a garage 24 a year', 'That leaves out what the painter pays.']],
      tell: 'The room isn’t free: while the boxes are in it, the painter’s 5 coins stay away. The garage takes only 2.', end: 'The painter’s first picture shows the boxes. It hangs in the garage.' },
    v6: { scene: 'choir', story: 'At the night market the choir paid 6 coins for a table, but nobody has bought a card yet. Now it gets dark. Light costs 4 coins. With light the cards would bring in 3.', unit: 'coins', names: ['Go home', 'Stay longer'], gone: 6, lead: 'Coins', cols: [['table', 1], ['light', 1], ['cards', 1]], rows: [[0, 0], [-4, 3]], choice: 0, reason: 1,
      why: [[1, 'The table cost 6, so use it', 'The 6 coins are gone either way.'], [0, 'Light costs 4, the cards bring in 3', null], [1, 'Cards win back 3 of the 6 coins', 'That leaves out the 4 coins for light.'], [0, 'Nobody buys cards in the dark', 'With light somebody would.']],
      tell: 'The 6 coins are gone either way. Staying pays 4 for light and gets 3 back: one coin worse than going home.', end: 'They sang all the way home, and three windows opened.' },
    v7: { scene: 'songs', story: 'Sam needs 30 pages of music copied. By hand that takes 4 evenings, a shop does it for 3 coins. On a free evening Sam plays in the park and earns 2 coins.', unit: 'coins', names: ['Copy by hand', 'Pay the shop'], gone: 0, lead: 'Coins', cols: [['shop', 1], ['4 evenings', 4]], rows: [[0, 0, 0, 0, 0], [-3, 2, 2, 2, 2]], choice: 1, reason: 3,
      why: [[0, '1 evening earns 2, the shop takes 3', 'That is one evening. Copying takes four.'], [1, '3 coins for 30 pages is a fair price', 'It doesn’t say what the evenings are worth.'], [0, 'Own work costs nothing', 'That leaves out what the 4 evenings could earn.'], [1, '4 evenings earn 8, the shop takes 3', null]],
      tell: 'Own work isn’t free: it takes 4 evenings that could bring 8 coins. The shop takes only 3.', end: 'On the fourth evening the whole park sang along.' },
    v8: { scene: 'flower', story: 'A giant sunflower needs water for 3 days. You choose the pay: 3 coins a day, or 1 coin for the first day and then each day twice as much as the day before.', unit: 'coins', names: ['3 a day', 'Doubling'], gone: 0, lead: 'Day', cols: [['1', 1], ['2', 1], ['3', 1]], rows: [[3, 3, 3], [1, 2, 4]], choice: 0, reason: 0,
      why: [[0, '3 a day gives 9, doubling only 7', null], [1, 'On day 3 doubling gives 4, not 3', 'That is one day. All three count.'], [1, 'Doubling gives 15, 3 a day only 12', 'That would be four days. Here it is three.'], [0, 'On day 1 doubling gives 1, not 3', 'That is one day. All three count.']],
      tell: '3 a day brings 9. Doubling brings 1, 2, 4: only 7. One day more, and it would have won, 15 to 12.', end: 'The sunflower is taller than the house now.' }
  };
  const tie = s => s.replace(/(\d) (?=(?:coins?|hours?|evenings?|nights?|weeks?|days?|pages?|payments?|a)\b)/g, '$1\u00a0');      // a number and its unit stay on one line
  const part = k => { const c = CASES[k]; return { ask: ASK, retry: false, answer: { choice: c.choice, reason: c.reason }, data: { story: tie(c.story), unit: c.unit, names: c.names.map(tie), gone: c.gone, lead: c.lead, cols: c.cols, rows: c.rows, reasons: c.why.map(w => ({ side: w[0], text: tie(w[1]), no: w[2] })), end: c.end, scene: c.scene, tell: c.tell } }; };

  /* ---------- the little stage: a picture for the story and one for how it went on, 300 × 118 ---------- */
  const p = (c, d, o) => `<path class="vcases-q${c}" d="${d}"${o || ''}/>`, o = (c, x, y, r, ry) => ry ? `<ellipse class="vcases-q${c}" cx="${x}" cy="${y}" rx="${r}" ry="${ry}"/>` : `<circle class="vcases-q${c}" cx="${x}" cy="${y}" r="${r}"/>`, at = (x, y, s, h) => `<g transform="translate(${x} ${y})${s === 1 ? '' : ` scale(${s})`}">${h}</g>`;
  const GROUND = p('i', 'M6 112H294'), eyes = (dx, y, r, look) => [-1, 1].map(k => o('w', k * dx, y, r) + o('k', k * dx + (look || 0), y, r * 0.46)).join('');
  const frog = p('g', 'M-15 9C-15-5-8-9 0-9s15 4 15 18z') + o('g', -8, -9, 5.4) + o('g', 8, -9, 5.4) + o('k', -7.4, -9.4, 2) + o('k', 8.6, -9.4, 2) + p('i', 'M-8 1q8 6 16 0');
  const fence = [16, 38, 60, 82].map(x => p('w', `M${x - 6} 112V66l6-8 6 8v46z`)).join('') + p('w', 'M4 76h92v8H4zM4 96h92v8H4z');
  const cat = turn => p('k', 'M-15 30C-20 8-12-2 0-2S20 8 15 30z') + p('k', 'M-17-14-15.500-32q.5-2 2.500-1L-5-27.500q5-1.500 10 0L13-33q2-1 2.500 1L17-14q1 16.500-17 16.500T-17-14z') + eyes(7, -15, 4.6, turn);
  const vase = (x, y, c) => at(x, y, 1, p(c, 'M-7-34H7l-2 7C12-23 14-16 11-8L8 0H-8l-3-8C-14-16-12-23-5-27z') + p('i', 'M-11-14H11'));
  const ghost = p('w', 'M-24 46V0C-24-34 24-34 24 0V46q-6-10-12 0t-12 0-12 0-12 0z');
  const book = (x, w, h, c) => `<rect class="vcases-q${c}" x="${x}" y="${112 - h}" width="${w}" height="${h}" rx="1.500"/>`, books = x => [[0, 9, 40, 'b'], [10, 7, 34, 'r'], [18, 11, 44, 'g'], [30, 8, 37, 'p'], [39, 9, 42, 'r']].map(b => book(x + b[0], b[1], b[2], b[3])).join('');
  const lantern = lit => (lit ? o('y', 0, -14, 30) : '') + p('w', 'M-9 0-12-26H12L9 0z') + p('k', 'M-13-26 0-37 13-26zM-11 0h22v5h-22z') + p('i', 'M-4-37a4 5 0 0 1 8 0') + p(lit ? 'l' : 'i', 'M0-5v-8') + (lit ? o('l', 0, -15, 4.4) : '');
  const magpie = p('k', 'M-13 1Q-10-13 3-14Q15-14 17-6L26-3 17 0Q14 13 0 13Q-9 13-13 8L-41 17-43 10z') + p('w', 'M-9 7Q0 0 12 3Q9 11-1 11Q-7 11-9 7z') + o('w', 10, -7, 2.6) + p('i', 'M-1 13v7M5 12v8');
  const box = (x, y, w, h) => `<rect class="vcases-qo" x="${x}" y="${y - h}" width="${w}" height="${h}" rx="2"/>` + p('i', `M${x + w / 2} ${y - h}v${h * 0.4}M${x} ${y - h * 0.6}h${w}`);
  const sun = p('i', 'M0-19v-7M0 19v7M-19 0h-7M19 0h7M-13.500-13.500l-5-5M13.500-13.500l5-5M-13.500 13.500l-5 5M13.500 13.500l5 5') + o('y1', 0, 0, 12), note = (x, y) => at(x, y, 1, p('i', 'M0 0v-17l11-3v16') + o('k', -4, 0, 4.4, 3.4) + o('k', 7, -4, 4.4, 3.4));
  const singer = (x, c, y, sad) => at(x, y || 112, 1, p(c, 'M-16 0C-16-24-10-31 0-31S16-24 16 0z') + o('w', 0, -42, 13) + p('k', 'M-13-43C-13-60 13-60 13-43C7-51-5-51-13-43z') + o('k', -4.500, -41, 1.8) + o('k', 4.500, -41, 1.8) + (sad ? p('i', 'M-4-33q4-4 8 0') : o('m', 0, -35, 3.4, 4.2)));
  const moon = p('y1', 'M7-13A14 14 0 1 0 13 7A12 12 0 0 1 7-13z'), star = (x, y) => p('i', `M${x} ${y - 4}v8M${x - 4} ${y}h8`);
  const guitar = p('o', 'M-15 6C-15-3-9-6-9-11S-13-19-10-25C-6-33 6-33 10-25C13-19 9-16 9-11S15-3 15 6C15 24-15 24-15 6z') + o('k', 0, -8, 4.6) + p('i', 'M0-4V-66M-7 9H7') + p('k', 'M-5-78H5l-1.500 13h-7z');
  const pages = (x, n) => Array.from({ length: n }, (_, i) => `<rect class="vcases-qw" x="${x + (i % 3) * 2}" y="${106 - 7 * i}" width="46" height="6" rx="1.500"/>`).join('');
  const bloom = Array.from({ length: 12 }, (_, i) => `<ellipse class="vcases-qy1" cx="0" cy="-19" rx="5.500" ry="9" transform="rotate(${30 * i})"/>`).join('') + o('n', 0, 0, 13), house = (x, on) => p('w', `M${x} 112V66h64v46z`) + p('r', `M${x - 8} 68 ${x + 32} 40 ${x + 72} 68z`) + `<rect class="vcases-q${on ? 'y1' : 'w'}" x="${x + 9}" y="76" width="16" height="15"/>` + p('w', `M${x + 38} 112V82h15v30z`);
  const SCENE = {
    pond: a => GROUND + (a ? fence + o('b', 196, 104, 74, 13) + at(166, 95, 1, frog) + at(228, 95, 1, frog) + p('g', 'M184 108a13 5 0 1 1 26 0z') + p('i', 'M286 112V72m-7 0h14')
      : at(28, 56, 1, frog) + at(72, 60, 1, frog) + fence + p('n', 'M190 112Q202 78 218 90T246 112z') + p('i', 'M217 90 201 38m-8 3 15-5') + p('k', 'M108 111H184Q176 120 146 120T108 111z') + at(272, 82, 1, p('b', 'M-14 30C-24 8-20-22-4-28S20-14 16 2 20 22 12 30z') + p('w', 'M-6 22C-13 6-11-14-3-18S11-8 8 3 11 16 6 22z'))),
    vase: a => a ? GROUND + p('n', 'M116 70H292v7H116zM138 77v9l-8-9zM270 77v9l8-9z') + vase(140, 70, 'b') + vase(178, 70, 'r') + vase(216, 70, 'g') + vase(254, 70, 'p') + at(52, 82, 1, cat(1)) + p('t', 'M88 112Q104 92 122 104T160 110') + o('p', 98, 100, 12) + p('i', 'M88 94q10 6 20 1M90 107q8-12 14-16M97 88q6 12 1 24')
      : GROUND + p('n', 'M8 70H256v7H8zM30 77v9l-8-9zM234 77v9l8-9z') + vase(34, 70, 'b') + vase(76, 70, 'g') + vase(118, 70, 'p') + p('i', 'M160 62Q142 56 150 40') + at(180, 40, 1, cat(2)) + p('k', 'M190 56 226 50q5 0 5 4t-5 4L194 68z') + `<g transform="translate(246 70) rotate(16)">${p('r', 'M-7-34H7l-2 7C12-23 14-16 11-8L8 0H-8l-3-8C-14-16-12-23-5-27z') + p('i', 'M-11-14H11')}</g>` + p('i', 'M268 42q5 3 4 9M278 38q7 6 5 16'),
    ghost: a => GROUND + p('n', 'M8 64h84v5H8zM8 20h5v92H8zM87 20h5v92h-5z') + books(14) + at(0, -48, 1, books(26)) + at(258, 40, 1.1, moon) + star(226, 30) + star(280, 66) + (a ? at(160, 62, 1, ghost + o('k', -10, -6, 2.4) + o('k', 10, -6, 2.4) + p('i', 'M-18-6a8 8 0 1 0 16 0a8 8 0 1 0-16 0zM2-6a8 8 0 1 0 16 0a8 8 0 1 0-16 0zM-2-6h4M-18-7l-5-3M18-7l5-3M-6 9q6 5 12 0')) + p('w', 'M196 104q18-9 27 0q9-9 27 0v8q-18-8-27 0q-9-8-27 0z') + p('i', 'M223 104v8') : at(160, 58, 1, ghost + o('k', -8, -6, 3.6, 5) + o('k', 8, -6, 3.6, 5) + o('k', 0, 8, 4, 5)) + p('w', 'M180 60q16-4 17-16q7 14-12 26z') + p('w', 'M140 60q-16-4-17-16q-7 14 12 26z')),
    lamp: a => GROUND + p('n', 'M300 112H254C262 90 256 84 236 82H112L108 76H236C258 74 262 50 258 6H300z') + p('g', 'M118 77q-16-2-18-16q18-1 18 16zM232 76q-2-18-20-18q-1 17 20 18zM260 34q-20 2-26-14q20-4 26 14z') + (a ? at(166, 66, 1, lantern(1)) : '') + p('n', 'M136 62h60q-4 17-30 17t-30-17z') + p('i', 'M142 68h48') + (a ? at(212, 57, 1, `<g transform="scale(-1 1)">${magpie}</g>`) : at(178, 47, 1, `<g transform="scale(-1 1)">${magpie}</g>`) + at(82, 107, 1, lantern(1)) + p('b', 'M12 84h42v28H12z') + p('i', 'M24 84v-6a9 9 0 0 1 18 0v6') + o('w', 33, 97, 4) + p('i', 'M33 99v5')),
    boxes: a => GROUND + `<rect class="vcases-qw" x="20" y="18" width="70" height="56" rx="3"/>` + at(55, 46, 0.8, sun) + p('i', 'M55 18v8M55 66v8') + (a ? p('i', 'M196 112 216 34 236 112M203 84h26') + `<rect class="vcases-qw" x="180" y="26" width="72" height="50" rx="2"/>` + at(180, 74, 1, box(12, 0, 22, 18) + box(36, 0, 24, 20) + box(24, -20, 20, 16)) + at(132, 112, 1, puppet) : box(112, 112, 44, 34) + box(158, 112, 38, 28) + box(124, 78, 34, 26) + box(200, 112, 46, 36) + at(180, 84, 1, puppet)) + (a ? '' : at(276, 112, 1, painter)),
    choir: a => a ? GROUND + at(30, 26, 1, moon) + star(66, 18) + p('i', 'M172 112V20H296M172 74H296') + [196, 234, 272].map(x => `<rect class="vcases-qy1" x="${x - 9}" y="34" width="18" height="24"/>` + p('w', `M${x - 9} 34l-7-4v24l7 4zM${x + 9} 34l7-4v24l-7 4z`)).join('') + singer(56, 'b') + singer(94, 'p') + singer(132, 'g') + note(80, 46) + note(116, 34) + note(148, 50)
      : GROUND + at(276, 28, 1, moon) + star(244, 20) + star(22, 24) + star(214, 34) + singer(84, 'b', 100, 1) + singer(128, 'p', 100, 1) + singer(172, 'g', 100, 1) + p('w', 'M52 88H204v24H52zM44 82H212v8H44z') + p('i', 'M66 98q8 5 16 0t16 0 16 0 16 0 16 0 16 0 16 0') + [54, 74, 100, 144, 188].map(x => `<rect class="vcases-qy1" x="${x}" y="73" width="13" height="9"/>`).join('') + p('i', 'M250 112V60h-16v5') + at(234, 102, 0.95, lantern(0)),
    songs: a => a ? GROUND + at(96, 86, 1, `<g transform="rotate(38)">${guitar}</g>`) + at(82, 112, 1, p('b', 'M-18 0C-18-26-12-34 0-34S18-26 18 0z') + o('w', 0, -46, 14) + p('k', 'M-14-47C-14-66 14-66 14-47C8-56-6-56-14-47z') + o('k', -4, -45, 1.8) + o('k', 6, -45, 1.8) + p('i', 'M-4-39q5 4 9 0')) + singer(182, 'g') + singer(218, 'p') + singer(254, 'r') + note(142, 42) + note(168, 26) + note(238, 34) : GROUND + pages(28, 11) + pages(82, 8) + p('i', 'M150 112V84M136 84h54v28') + at(163, 78, 1, p('w', 'M-18 0-10-10H20L12 0z')) + p('i', 'M168 70 186 46m-4-2 6 4') + at(244, 90, 1, guitar) + p('i', 'M262 112 244 96'),
    flower: a => GROUND + house(206, a) + (a ? p('gl', 'M120 112C116 70 126 56 132 40') + p('g', 'M119 88q-26 2-32-16q26-4 32 16zM121 74q24-2 28-19q-24 0-28 19z') + at(134, 37, 1.22, bloom) : p('gl', 'M104 112V84') + p('g', 'M104 104q-20 0-24-13q20-2 24 13zM104 100q18 0 22-12q-18-2-22 12z') + at(104, 70, 0.82, bloom)) + at(42, 112, 1, p('b', 'M-14 0V-26H14V0z') + p('i', 'M14-20 32-34M29-38l8 8M-14-22C-30-24-30-4-14-6'))
  };
  const puppet = p('i', 'M-12-92-14-40M12-92 14-40M0-92V-62') + p('r', 'M-9-18-12-44H12L9-18z') + o('w', 0, -54, 10) + p('k', 'M-10-56-3-72 10-57z') + o('k', -3.500, -54, 1.6) + o('k', 3.500, -54, 1.6) + p('i', 'M-4-50q4 4 8 0M-12-42l-8 10M12-42l8 10M-5-18v17m0 0h-5M5-18v17m0 0h5'), painter = p('p', 'M-14 0C-14-26-9-34 0-34S14-26 14 0z') + o('w', 0, -45, 12) + p('k', 'M-14-50q2-11 15-10t13 8q-14-3-28 2z') + o('k', -6, -44, 1.7) + o('k', 1, -44, 1.7) + p('i', 'M-5-39q3 3 6 0M-12-18-25-30M-23-27-36-43') + p('o', 'M-39-49q4-1 5 5l-3 3q-5-2-2-8z');
  const scene = (d, after) => `<svg viewBox="0 0 300 120" aria-hidden="true">${SCENE[d.scene](after)}</svg>`;

  /* ---------- the two lanes of the solution ---------- */
  const disc = (kind, k, cls) => `<i class="vcases-t vcases-${kind}${cls ? ' vcases-' + cls : ''}" data-k="${k}"></i>`;
  const width = n => Math.max(1, Math.ceil(n / 2));      // discs stand two high
  /** The discs of a lane, one list per column: [{ n, kind, k }] */
  const lane = (d, r) => (d.gone ? [{ n: d.gone, kind: 'gone', say: String(d.gone) }] : []).concat(d.rows[r].map(x => ({ n: Math.abs(x), kind: x < 0 ? 'out' : 'in', say: sg(x) }))).map((c, i) => Object.assign(c, { i }));
  const slots = d => { const a = lane(d, 0), b = lane(d, 1); return a.map((c, i) => width(Math.max(c.n, b[i].n))); };
  /** step 0: the amounts of the story · 1: what is spent fades · 2: a coin that goes out takes one that comes in with it · 3: what is left stands in one line, with its sum · 4: the better lane has its tick */
  function lanes(d, step, best) {
    const W = slots(d), grid = `grid-template-columns:var(--n) ${W.map(w => `minmax(calc(var(--d)*${w}),max-content)`).join(' ')} 1fr`;
    const head = `<div class="vcases-l vcases-h" style="${grid}">${step >= 3 ? '<span></span><span style="grid-column:2/-1">from now on, in all</span></div>' : `<span>${esc(d.lead)}</span>${d.cols.map(c => `<span style="grid-column:span ${c[1]}">${esc(c[0])}</span>`).join('')}<span></span></div>`}`;
    const row = r => {
      const L = lane(d, r), s = sum(d.rows[r]), out = [], inn = [];
      L.forEach(c => { for (let j = 0; j < c.n; j++) (c.kind === 'out' ? out : c.kind === 'in' ? inn : []).push(`${r}_${c.i}_${j}`); });
      const pairs = Math.min(out.length, inn.length), dead = new Set(out.slice(out.length - pairs).concat(inn.slice(inn.length - pairs)));
      const name = `<b class="vcases-n">${esc(d.names[r])}</b>`, end = `<span class="vcases-end">${step >= 3 ? `<b class="num">${sg(s)}</b>` : ''}<span class="vcases-tick">${step >= 4 && r === best ? OK : ''}</span></span>`;
      if (step >= 3) return `<div class="vcases-l vcases-bar" style="grid-template-columns:var(--n) auto 1fr">${name}<span class="vcases-g">${(s < 0 ? out : inn).slice(0, Math.abs(s)).map(k => disc(s < 0 ? 'out' : 'in', k)).join('') || '<i class="vcases-0"></i>'}</span>${end}</div>`;
      return `<div class="vcases-l" style="${grid}">${name}${L.map(c => `<span class="vcases-s${c.kind === 'gone' && step ? ' vcases-faded' : ''}"><span class="vcases-g">${Array.from({ length: c.n }, (_, j) => { const k = `${r}_${c.i}_${j}`; return disc(c.kind, k, step === 2 && dead.has(k) ? 'dead' : ''); }).join('') || '<i class="vcases-0"></i>'}</span><small>${c.say}</small></span>`).join('')}${end}</div>`;
    };
    return head + row(0) + row(1);
  }
  const OK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m4 13 5 5L20 6"/></svg>', deciding = item => `${OK}<span>${esc(item.data.reasons[item.answer.reason].text)}</span>`;

  /* ---------- sizes: everything has to fit the box, the picture gets what the words leave ---------- */
  /** The longer line of a name, cut in two where it is best. */
  const half = x => { const w = x.split(' '); return Math.min(x.length > 8 ? 99 : x.length, ...w.slice(1).map((_, i) => Math.max(w.slice(0, i + 1).join(' ').length, w.slice(i + 1).join(' ').length)), w.length === 1 ? x.length : 99); };
  const rowsOf = (text, w, f) => Math.ceil(text.length * f * 0.52 / w + 0.45);
  /** The story as large as it can be while the picture keeps a fair share. */
  function open(d, w, h) {
    const F = fs(); let f = 12.5 * F, art = 0;
    for (let k = 1.3; k > 0.77; k -= 0.02) { const g = 16 * F * k, left = h - rowsOf(d.story, w - 4, g) * g * 1.36 - 12, a = Math.min(left, w * 0.4, 190); if (left >= 0 && (a >= Math.min(w * 0.4, h * 0.36) || k < 0.8 + 0.1 * (F < 1.2))) { f = g; art = a >= 52 ? a : 0; break; } }
    return { f, art };
  }
  function shown(d, w, h) {
    const F = fs(), W = slots(d), cols = sum(W); let best = null;
    for (let k = 1.24; k > 0.7 && !best; k -= 0.02) {
      const f = 15.5 * F * k, small = 12 * F * Math.min(1.2, k), name = 14 * F * Math.min(1.2, k), n = Math.min(w * 0.31, 6 + name * 0.585 * Math.max(...d.names.concat(d.lead).map(half)));
      const ball = Math.min(24, Math.floor((w - n - 20 - (W.length + 1) * 9) / Math.max(cols, 5)), Math.round(15 * Math.min(1.5, k * 1.05))), row = Math.max(2 * ball + small * 1.25, name * 2.3) + 7, why = rowsOf(' '.repeat(42), w - 34, name * 1.05) * name * 1.27;
      const left = h - rowsOf(d.story, w - 4, f) * f * 1.36 - small * 1.5 - 2 * row - 11 - why - 34, art = Math.min(left, w * 0.2, 110), end = wide => rowsOf(d.end, wide, f * 0.96) * f * 1.25;
      if (ball >= 11 && (k > 0.79 ? art >= (k > 0.9 ? 58 : 44) && end(w - art * 2.5 - 16) <= left : end(w - 4) <= left)) best = { f, n, small, disc: ball, name, row, why, art: k > 0.79 ? art : 0 };
    }
    return best || { f: 12 * F, n: 74, small: 10.5 * F, disc: 11, name: 12 * F, row: 38, why: 18 * F, art: 0 };
  }

  const place = TR.place({
    id: 'vcases', name: 'Small decisions', version: 1, visitor: true,
    how: 'Tap one of the two choices, then one of the four reasons, then “Done”. More than one reason can be true: look for the one that settles it.',
    levels: ['Case 1', 'Case 2', 'Case 3', 'Case 4', 'Case 5', 'Case 6'],
    script: Object.fromEntries(Object.keys(CASES).map(k => [k, () => part(k)])),
    start: () => ({ choice: null, reason: null }),
    /* the puzzle: the picture and the story. The amounts are in the words and nowhere else */
    plate(item, work, box) {
      const d = item.data, w = Math.min(box.w, 640), px = x => Math.round(x * 10) / 10 + 'px';
      if (!work.told) { const z = open(d, w, box.h); return `<div class="vcases-p" style="width:${w}px;--f:${px(z.f)};--a:${px(z.art)}">${z.art ? `<div class="vcases-art" data-at="art">${scene(d, false)}</div>` : ''}<p class="vcases-story">${esc(d.story)}</p></div>`; }
      const z = shown(d, w, box.h), pic = z.art >= 44;
      return `<div class="vcases-p vcases-told${pic ? '' : ' vcases-bare'}" style="width:${w}px;--f:${px(z.f)};--n:${px(z.n)};--s:${px(z.small)};--d:${z.disc}px;--nf:${px(z.name)};--row:${px(z.row)};--why:${px(z.why)};--a:${px(z.art)}"><p class="vcases-story">${esc(d.story)}</p><div class="vcases-lanes" data-at="lanes">${lanes(d, 0, item.answer.choice)}</div><p class="vcases-why" data-at="why"></p><div class="vcases-last"><div class="vcases-art" data-at="art">${scene(d, false)}</div><p data-at="end"></p></div></div>`;
    },
    tools(item, work, box) {
      const d = item.data;
      return `<div class="vcases-tools${box.h > 160 ? ' vcases-roomy' : ''}"><div class="vcases-two" role="group" aria-label="The better choice">${d.names.map((n, i) => `<button class="card-btn vcases-c" data-do="choice${i}" data-at="choice${i}" aria-pressed="${work.choice === i}">${esc(n)}</button>`).join('')}</div><div class="vcases-four" role="group" aria-label="The reason that decides it">${d.reasons.map((r, i) => `<button class="card-btn vcases-r" data-do="reason${i}" data-at="reason${i}" aria-pressed="${work.reason === i}">${esc(r.text)}</button>`).join('')}</div></div>`;
    },
    toolsHeight(item, view) { const F = fs(); return view.wide ? 148 : F > 1.2 ? 218 : view.h >= 700 ? 190 : 156; },
    tap(item, work, id) {
      const m = /^(choice|reason)([0-3])$/.exec(id); if (!m) return work; const i = +m[2]; if (m[1] === 'choice' && i > 1 || work[m[1]] === i) return work;
      return Object.assign({}, work, { [m[1]]: i });
    },
    main: (item, work) => ({ label: 'Done', ready: work.choice !== null && work.reason !== null, final: true, why: work.choice === null ? 'Tap one of the two choices first.' : 'Now tap the reason that decides it.' }),
    value: (item, work) => ({ choice: work.choice, reason: work.reason }),
    fill: (item, a) => ({ choice: a.choice, reason: a.reason }),
    judge: (item, a) => ({ right: !!a && a.choice === item.answer.choice && a.reason === item.answer.reason }),
    keys(item, work, now) {
      const k = { 1: 'choice0', 2: 'choice1', 3: 'reason0', 4: 'reason1', 5: 'reason2', 6: 'reason3' };
      if (work.choice !== null && work.reason !== null && (now === 'choice' + work.choice || now === 'reason' + work.reason)) k.Enter = k[' '] = 'main';      // a second Enter on the chosen one is Done
      return k;
    },
    run(item, a, work) {
      const d = item.data, best = item.answer.choice, ways = [0, 1].map(r => { const s = sum(d.rows[r]); return d.unit === 'hours' ? `${Math.abs(s)} hour${Math.abs(s) === 1 ? '' : 's'}` : sg(s); });
      if (a.choice !== best) return { end: 'breaks', say: `From now on ${d.names[1 - best]} comes to ${ways[1 - best]}, ${d.names[best]} to ${ways[best]}.`, steps: [{ at: 'choice' + (a.choice || 0), ok: false }], work };
      const steps = [{ at: 'choice' + best, ok: true }];
      if (a.reason !== item.answer.reason) return { end: 'breaks', say: d.reasons[a.reason] ? d.reasons[a.reason].no : 'A reason is missing.', steps: steps.concat({ at: 'reason' + (a.reason || 0), ok: false }), work };
      return { end: 'right', say: `From now on: ${ways[best]} against ${ways[1 - best]}.`, steps: steps.concat({ at: 'reason' + a.reason, ok: true }), work };
    },
    /** The amounts of the story go into the two lanes, what is spent fades, what cancels goes, what is left is counted. Then how it went on. */
    tell(item) {
      const d = item.data, best = item.answer.choice, mixed = d.rows.some(r => r.some(x => x > 0) && r.some(x => x < 0)), list = [0].concat(d.gone ? [1] : [], mixed ? [2] : [], [3, 4]);
      const steps = list.map((s, t) => ({ t, at: 'lanes', show: lanes(d, s, best), ok: true })), n = list.length;
      steps.push({ t: n - 1, at: 'why', show: deciding(item), ok: true }, { t: n, at: 'art', show: scene(d, true), ok: true }, { t: n, at: 'end', show: esc(d.end), ok: true });
      return { say: place.why(item), steps, work: { choice: best, reason: item.answer.reason, told: true } };
    },
    refuted(item, a) { return a && a.choice !== item.answer.choice ? { at: 'choice' + (a.choice === 1 ? 1 : 0) } : a && a.reason !== item.answer.reason ? { at: 'reason' + (a.reason || 0) } : null; },
    why: item => item.data.tell,
    words: (item, work) => `${item.data.story}${work.choice === null ? '' : ` Chosen: ${item.data.names[work.choice]}.`}${work.reason === null ? '' : ` Reason: ${item.data.reasons[work.reason].text}.`}`,
    looks: () => [{ choice: 0, reason: 0 }],
    thumb: (item, box) => scene(item.data, true).replace('<svg ', `<svg width="${box.w}" height="${box.h}" `),
    /** The first page: a way that forks, and coins along both arms. */
    cover: () => ART.replace('<svg ', '<svg viewBox="0 0 300 200" '),
    picture: box => ART.replace('<svg ', `<svg viewBox="0 0 300 200" width="${box.w}" height="${box.h}" `)
  });
  const coin = (x, y, on) => `<circle class="${on ? 'vcases-thin' : 'vcases-aout'}" cx="${x}" cy="${y}" r="10"/><path class="${on ? 'vcases-asign' : 'vcases-asign out'}" d="M${x - 4.5} ${y}h9${on ? `M${x} ${y - 4.5}v9` : ''}"/>`;
  const ART = `<svg aria-hidden="true"><path class="vcases-road" d="M150 196V128C150 92 96 96 62 44M150 128C150 92 204 96 238 44"/><path class="vcases-mid" d="M150 192V132C150 96 96 98 66 50M150 132C150 96 204 98 234 50"/>${[[38, 24, 0], [62, 18, 0], [86, 24, 0], [214, 24, 1], [238, 18, 1], [262, 24, 0]].map(c => coin(...c)).join('')}<path class="vcases-post" d="M150 118V44"/><path class="vcases-arm" d="M146 50h-42l-12 12 12 12h42zM154 78h42l12 12-12 12h-42z"/><path class="vcases-post" d="M107 62h30M163 90h30"/></svg>`;
})();
