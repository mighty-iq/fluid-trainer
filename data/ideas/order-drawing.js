/* The ideas of Do the same, with a pen that draws. The rows are written with one letter for each card (see js/places/order-drawing.js): s step, h hop, r right, l left, 2 to 6 so many times, ) end, g grow, m mirror, i other ink.
   ROWS are written by hand, looked at, and proven by tests/order-drawing.test.mjs: no row with fewer cards draws the same picture. The generator mirrors, turns and moves them.
   Heights 1 and 2: the pen looks along the first line already, no row begins with a turn. Heights 1 to 3: the pen draws along while the row is built; from height 4 on it waits for Draw, because running the row in the head is the puzzle there.
   Never put a hooked cross into ROWS (four arms round the middle, all bent the same way): the test looks for them. */
(function () {
  'use strict';
  const TR = globalThis.TR, P = TR.places['order.drawing'], tell = P.spell, cut = a => a.replace(/\)/g, ''), sp = t => t.split(' ');
  const ROWS = {
    dashes: { 1: sp('3sh 3hs 4sh 4hs'), 2: sp('3ssh 3shh 3hss 3hhs 3hsh 2shh 2ssh'), 3: sp('2sssh 2sshs 2shss 2hssh 2sshh 2shhs') },
    square: { 1: sp('4sr 3sr 2sr'), 2: sp('4ssr 3ssr 2ssr 4srs 3srs 2srs') },
    gaps: { 3: sp('4hsr 4shr 4rhs 4rsh 4hrs 4srh 3hsr 3shr'), 4: sp('4hsrs 4shsr 4rshs 4srsh 4hssr 4sshr 4rhss 4rssh'), 5: sp('4r2hs 4r2sh 4r3hs 4r3sh 3r2hs 3r2sh 3r3hs 3r3sh') },
    stairs: { 2: sp('2srsl 3srsl 4srsl 5srsl'), 3: sp('3srhl 4srhl 5srhl 3hrsl 4hrsl 4rslh 3rhls 4rhls'), 4: sp('3ssrsl 3srssl 3rssls 3rslss 2ssrssl 3ssrhl 3srshl 3rsslh') },
    eight: { 3: sp('24s 33s 2r3s 2r4s 3r3s'), 4: sp('4r3s 3r4s 4r4s 2r5s 3r5s 4r5s') },
    bigger: { 4: sp('43s)r 33s)r 44s)r 34s)r 23s)r 24s)r 25s)r'), 5: sp('43s)rh 43s)hr 44s)hr 33s)hr 33s)rh 24s)hr 34s)hr 44s)rh'), 6: sp('43s)rs 44s)rs 33s)rs 34s)rs 23s)rs 24s)rs') },
    plus: { 4: sp('3r2rs 3r2sr 3h2rsr 4h2rsr 5h2rsr'), 5: sp('3r2rss 3r2ssr 2r2rss 2r2ssr h3r2sr') },
    comb: { 5: sp('3r3rs 3r3sr 4r3rs 4r3sr 5r3rs 5r3sr'), 6: sp('3s2rsr 4s2rsr 5s2rsr 3r3rss 3r3ssr 2r3rss 2r3ssr'), 7: sp('3srh3rs 4srh3rs 3rhh3rs 4rhh3rs 2rh3rss 2hr3ssr 4hhr3sr 2r3r3s') },
    outline: { 6: sp('4rr3sl 4rs2ls 4sl2sr 4sr2sl'), 7: sp('4l2srs 4r2sls 2l3srs 2r3sls') },
    oblong: { 6: sp('4s2sr 4s2rs 4ss2sr 4ss2rs'), 7: sp('4s2ssr 4s2rss 4s2srs 2s2r3s 2s2r4s') },
    rows: { 6: sp('2s4rs 3s4rs 2s4sr 3s4sr 3h4sr 2h4sr 3r5sl 3l5sr'), 7: sp('2s4rss 2s4srs 3s4rss 3s4srs 4r35sr 4r35rs'), 8: sp('2s6r3s 2s4r3s 2s5r3s 3s4r3s 4s4rss 4s4srs') },
    corner: { 7: sp('3r6rs 3r6sr 3r4sl 3r4sr 3h5sr 3s5rs 3s3rs 3s3sr'), 8: sp('3l6rss 3l6ssr 3r6lss 3r6rss 3r6ssl 3r4lss 3r4rss 3r4ssr 3h5ssr') },
    chain: { 7: sp('3rr6rs 3rr6sl 3rr6sr 3rs5ls 2rr6rs 2rr5sr'), 8: sp('4rr6rs 4rr6sl 4rr6sr 4rs5ls 3hl5sr 3hr5sl'), 9: sp('3ls5sr 3rs5sl 3sr5sl 3sl5sr 4hl5sr 4hr5sl') },
    tail: { 6: sp('5rs)s 6rs)s 5rs)hs 6rs)hs'), 7: sp('5rs)ls 6rs)ls 5rs)ss 6rs)ss'), 8: sp('5rs)3s 6rs)3s 5sr)3s 6sr)3s 6rs)4s 5sr)4s'), 9: sp('5ssr)4s 6ssr)4s 5rss)3s 6rss)3s 25rs)3s 25sr)3s') },
    dashframe: { 7: sp('42hs)r 42sh)r 32hs)r 32sh)r 23sh)r 23hs)r'), 8: sp('42hs)rh 42sh)rh 42sh)hr 32hs)rh 32sh)rh 32sh)hr'), 9: sp('42hs)rs 32hs)rs 22hss)r 22ssh)r 22shh)r 4s2hs)r') },
    window: { 8: sp('4r6rs 4r6ls 4s5rs 4s5sr 4s3rs 4s3sr'), 9: sp('4r6lss 4r6rss 4r6ssl 4r6ssr 4r4ssr'), 10: sp('4rs6sr 4sl6sr 4sr6rs 4sr6sl 4sl4sr 4sr4sl') },
    apart: { 8: sp('2lh6sr 2rh6sl 2hs6rs 2sh6sr 2hs5rs 3hs4rs 3hh4sr'), 9: sp('4hs5rs 4hs3rs 4sh5sr 4sh3sr 4lh4sr 4rh4sl 4hr6ls'), 10: sp('3lh6sr 3rh6sl 3hh5sr 3hs5rs 3sh5sr 35rs)hh 35sr)3h') },
    overlap: { 9: sp('2l4srs 2r4sls 2r5srs 2r6sls 2r6srs 2r4srs 2r5sls'), 10: sp('4l6srs 4r6sls 4r6srs 4r4srs'), 11: sp('3l5srs 3r5sls 4l5srs 4r5sls') },
    longer: { 8: sp('3grsl 3rslg 3rgls 3srgl 2grsl 2rslg'), 9: sp('3grhl 3hrgl 3rhlg 3rglh 4hgr 4grh 4ghr 4rgh'), 10: sp('4sgr 4rsg 4grs 4srg 3sgr 3rsg') },
    knot: { 10: sp('23gr 23rg 33gr 33rg'), 11: sp('24gr 24rg 23grs 23rsg 23sgr 23srg'), 12: sp('33grs 33rsg 33sgr 33srg 23grg 33grg') },
    hash: { 10: sp('4hr2ssr 4rh2rss 3h3r2sr 3hr2ssr 3rh2rss'), 11: sp('4r2r2rs 4r2r2sr 4r2rsls 4r2slsr 3r2r2rs 3r2slsr'), 12: sp('3l3r2rs 3l3r2sr 3r5r2sr 4h4r2sr 3s3r2rs 3s5r2sr') },
    nine: { 10: sp('4s5rss 4s5srs 4s5ssr 4s3rss 4s3srs 4s3ssr'), 11: sp('4s5r3s 4s3r3s 3s5rss 3s5srs 3h5ssr'), 12: sp('4s5r4s 4s3r4s 3s3srs 3s3rss 3s3ssr') },
    ring: { 11: sp('4ss5rs 4ss5sr 4rs6sl 4ls6sr 4sr6ls 4h3srs'), 12: sp('4ss3rs 4ss3sr 4ls4sr 4rs4sl 4sr4ls') },
    fence: { 11: sp('3s4rsh 4s4rsh 3s4hsr 4s4hsr 3s4rhs 3s4hrs'), 12: sp('4h4rsh 5s4rsh 5s4hsr 4h4hsr 4s4rhs 4s4hrs 5h4rsh') }
  };
  const TRAY = { a: 'shrlx', b: 'shrlx)', g: 'shrlx)g' };
  /* The row somebody lays first. a: the right one */
  const first = a => +a.match(/\d/)[0], unit = a => /ss/.test(a) || /[2-6]s/.test(a) ? 'ss' : 's', slips = a => [a.replace(/([2-6].*)[2-6]/, '$1'), a.replace(/[2-6]/, ''), a.slice(0, -1)];
  const QUICK = {
    dashes: a => [a.replace(/h/g, 's')], square: a => [a.replace(/r/g, 'l')], gaps: a => [a.replace(/h/g, ''), a.replace(/h/g, 's')], stairs: a => [a.replace(/l/g, ''), a.replace(/l/g, 'r')], eight: a => [a.slice(1), a.replace(/[2-6]s/, 's')],
    bigger: a => [cut(a)], plus: a => [a.replace(/([2-6].*)[2-6]/, '$1')], comb: a => [a.replace(/([2-6].*)[2-6]/, '$1')], outline: a => [a.replace(/([2-6].*)[2-6]/, '$1')], oblong: a => [a.replace(/[2-6](.*[2-6])/, '2$1'), a.replace(/([2-6].*)[2-6]/, '$1')],
    tail: a => [a.replace(/[56]/, '4')], dashframe: a => [cut(a)], longer: a => [a.replace(/g/g, 's')], knot: a => [`${Math.min(6, first(a) * +a[1])}${a.slice(2)}`, a.slice(1)], hash: a => [a.replace(/([2-6].*)[2-6]/, '$1')],
    nine: a => ['4r3s', '4r4s'], fence: a => [`${first(a)}4sr`, `${first(a)}4rs`]
  };
  for (const k of ['rows', 'corner', 'chain', 'window', 'apart', 'overlap', 'ring']) QUICK[k] = a => [`${first(a)}4${unit(a)}r`, `${first(a)}4r${unit(a)}`];
  /* Why it works, after the row in words. */
  const inner = a => { const m = a.match(/[2-6].*?([2-6])/); return m ? +m[1] : 0; };
  const SQUARES = a => ({ 3: 'Together the laps draw every side.', 4: 'Four laps close a square, then the pen moves on to the next one.', 5: 'Four laps close a square, the fifth leads to the next one.', 6: 'Four laps close a square, two more lead to the next one.' })[inner(a)] || 'After each square the pen stands ready for the next one.';
  const WHY = {
    dashes: () => 'A hop is a step without a line.', square: () => 'Each lap ends a quarter turn further.', gaps: () => 'Where the pen hops, a gap stays.', stairs: () => 'After each lap the pen looks the way it looked before.', eight: () => 'A repeat inside a repeat multiplies.',
    bigger: () => 'What stands behind the end card comes once for each side.', plus: () => 'The pen walks back over its own line, and that costs nothing.', comb: () => 'Each tooth is drawn there and back.', outline: () => 'Each lap draws one piece of the edge.', oblong: () => 'The step in front makes every second side longer.',
    tail: a => `Four laps close the ${/ss/.test(a) ? 'big ' : ''}square; the pen goes on to where the tail begins.`, dashframe: () => 'The inner repeat makes a dashed side, the outer one goes round.', longer: () => 'The grow card draws one step more in every lap.', knot: () => 'In every new round the grow card starts with one step again.',
    hash: () => 'The pen walks back over its own lines, and that costs nothing.', nine: () => 'The laps overlap, and the small squares are what they leave.', fence: () => 'One lap alone looks odd. The next ones fill its gaps.',
    rows: SQUARES, corner: SQUARES, chain: SQUARES, window: SQUARES, apart: SQUARES, overlap: SQUARES, ring: SQUARES
  };
  const ideas = {
    dashes: { say: 'Say one piece and say how often. A hop is a step without a line.', win: 'One piece, said once.', smile: true },
    square: { say: 'A square is one side and one turn, four times.', win: 'One side and one turn are enough.' },
    gaps: { say: 'The gap belongs to the side: it comes back with every lap.', win: 'The gap goes round with it.' },
    stairs: { say: 'After each lap the pen has to look the way it looked before, or the next lap goes somewhere else.', win: 'Turn there, turn back, go on.', smile: true },
    eight: { say: 'A repeat inside a repeat multiplies.', win: 'So many times so many.' },
    bigger: { say: 'A side is several steps, a square is four sides: the end card says where the inner repeat stops.', win: 'The end card holds the turn back.', first: 'end' },
    plus: { say: 'Walk back over your own line: a line drawn twice costs nothing.', win: 'There and back, and the pen is home again.' },
    comb: { say: 'A tooth is there and back, and then the back of the comb goes on.', win: 'Some lines were drawn twice. Nobody sees it.' },
    outline: { say: 'A long edge with many corners can be one small piece, four times.', win: 'All those corners, and only one piece.', smile: true },
    oblong: { say: 'A long side is a short side with a step in front.', win: 'One step in front, and every second side is longer.' },
    rows: { say: 'It looks like some squares. Where does the pen stand when one is finished?', win: 'Each lap hands over to the next one.' },
    corner: { say: 'Turns that are left over after a square send the next square round the corner.', win: 'What was left over led round the corner.' },
    chain: { say: 'Squares that touch only at a corner: the way from one to the next is the puzzle.', win: 'A whole chain out of one lap.', smile: true },
    tail: { say: 'After four laps the pen is home again. Go round on until it stands where the tail begins.', win: 'Once round, and on to the right corner.', first: 'end', law: { id: 'round', holds: [1, 0, 0, 0], breaks: { 1: 'Each lap starts where the last one ended.', 2: 'It ends at the tail, not where it began.', 3: 'Four laps are a round here.' } } },
    dashframe: { say: 'Two repeats with different jobs: one makes a side, the other one makes the frame.', win: 'One repeat for the side, one for the frame.', first: 'end' },
    window: { say: 'It looks like four squares. The end of one lap is the start of the next.', win: 'Four squares, and the laps share their lines.' },
    apart: { say: 'Squares that don’t touch: the hop between them can lie on a line, or in the air.', win: 'One hop, and the next one stands apart.', smile: true },
    overlap: { say: 'Squares that lie across each other: look for the corner where one ends and the next begins.', win: 'Every square starts on the one before.' },
    longer: { say: 'The grow card draws as many steps as the lap has its number.', win: 'Lap one: one step. Lap two: two.', first: 'grow' },
    knot: { say: 'Count inside a repeat, and the count starts again in every round.', win: 'One, two, three, and from the start again.', first: 'grow', smile: true },
    hash: { say: 'Long lines that cross are short walks, there and back.', win: 'All those crossings, and one small lap.' },
    nine: { say: 'Many small squares can be a few big ones that overlap.', win: 'Nobody drew the small squares. They were left over.' },
    ring: { say: 'Squares in the corners and lines between them: one lap does both.', win: 'A corner and the way to the next one, four times.' },
    fence: { say: 'One lap alone looks like nothing. The laps fill each other’s gaps.', win: 'One lap looked odd. All of them make a fence.' }
  };
  for (const [id, o] of Object.entries(ideas)) {
    const L = Object.keys(ROWS[id]).map(Number), grow = id === 'longer' || id === 'knot', low = Math.min(...L) < 4;
    P.ideas.push(Object.assign({ id, lv: [Math.min(...L), Math.max(...L)], say: o.say }, o.smile ? { smile: true } : {}, o.law ? { law: o.law } : {}, {
      draw(r, lv) { const a = r.pick(ROWS[id][lv]); return P.build(r, { answer: a, quick: QUICK[id](a).concat(slips(a)), tray: grow ? TRAY.g : lv < 4 ? TRAY.a : TRAY.b, why: b => `${tell(b)}. ${WHY[id](a)}`, win: o.win, law: !!o.law, along: lv < 4, ask: low && lv === 4 ? 'From here on the pen waits for you. Make it draw this picture.' : null }); }
    }));
  }

  /* ================= held back for measuring: a card or a paper that no idea above uses ================= */
  const HELD = {
    mirror: { lv: [4, 9], tray: 'shrlxm', say: 'The mirror card: from here on right means left. Inside a lap it makes every second lap the other way round.', win: 'Every second lap ran in the mirror.', rows: { 4: sp('6m2sr 6m2rs 5m2sr'), 5: sp('5m2sr 4m2sr 5m2rs'), 6: sp('4m2rs 4m2sr 6m2rs 5m2rs'), 7: sp('4m3sr 6m3sr 5m3sr'), 8: sp('4m3sr 4m3rs 5m3rs'), 9: sp('6ms2sr 5ms2sr 4m2ssr 5m2ssr') }, quick: a => [a.replace('m', '')], why: () => 'The mirror card makes every second lap the other way round.' },
    ink: { lv: [3, 9], tray: 'shrlxi', say: 'The ink card changes the ink: once in a lap, and every lap gets the other one.', win: 'The ink changed and changed back.', rows: { 3: sp('4si 5si 6si'), 4: sp('4sir 3sir 4isr'), 5: sp('4sisr 3sisr'), 6: sp('4sisr 4srsi 3sirsl'), 7: sp('4sirsl 3srsil 4srsil'), 8: sp('3si4rs 3s4rsi 2s4rsi'), 9: sp('4s3rsi 4s5rsi 3si5rs') }, quick: a => [a.replace('i', '')], why: () => 'The ink card changes the ink, and the next one changes it back.' },
    honeycomb: { lv: [2, 8], tray: 'shrlx', tri: true, say: 'On paper of triangles a turn is a sixth of the way round, so a cell has six sides.', win: 'Six turns make a round here.', rows: { 2: sp('6sr 5sr 4sr 3sr'), 3: sp('6sr 6ssr 5ssr 4ssr'), 4: sp('3srrsll 3srr 3ssrr 4srrsll'), 5: sp('6hsr 6shr 6shsr 3srsll'), 6: sp('2s6rs 3s6rs'), 7: sp('3s6rs 2ss6rs 2s6ssr'), 8: sp('6r3srr 3rr6sr 6s6rs') }, quick: a => [a.replace(/6/g, '4'), a.replace(/([2-6].*)[2-6]/, '$1')], why: () => 'Each turn is a sixth of the way round.' }
  };
  for (const [id, o] of Object.entries(HELD)) P.ideas.push({ id, lv: o.lv, held: true, say: o.say, draw(r, lv) { const a = r.pick(o.rows[lv]); return P.build(r, { answer: a, quick: o.quick(a).concat(slips(a)), tray: o.tray, tri: o.tri, why: b => `${tell(b)}. ${o.why()}`, win: o.win }); } });
  P.ROWS = ROWS; P.HELD = HELD;

  /* ================= the guided puzzles ================= */
  const fixed = (o, D) => Object.assign({ ask: 'Make the pen draw this picture.', trap: null, law: null, d: 0.2 }, o, { data: Object.assign({ w: 6, h: 4, tri: false, look: null }, D, { max: o.answer.length }) });
  const linesOf = (pen, a, tri) => [...new Set(P.walk({ w: 6, h: 4, tri: !!tri, pen }, a).filter(m => m.line).map(m => m.line))].sort(), make = (o, pen, D) => fixed(o, Object.assign({ pen, lines: linesOf(pen, o.answer, D.tri) }, D));
  const CUT = { w: 4, h: 4, still: true }, along = Object.assign({ along: true, tray: TRAY.a }, CUT);
  P.controls = () => make({ answer: 'srs', level: 1, sister: 'square', guide: [{ say: 'The arrow is your pen. It looks to the right, along the grey line. Tap “step”.', at: 'c-s' }, { say: 'It drew one step. Now it has to go down. Tap “right”: it turns on the spot.', at: 'c-r' }, { say: 'Now it looks down, and one line is left. Tap “step”.', at: 'c-s' }, { say: 'The grey picture is covered. Tap “Draw”.', at: 'main' }] }, [1, 1, 0], Object.assign({ why: 'Step, right, step: the turn itself draws nothing.', win: 'Step, turn, step. The pen does card after card.' }, along));
  const times1 = () => make({ answer: '4s', level: 1, sister: 'square', guide: [{ say: 'Four steps in a row. One card can say how often. Tap “times”.', at: 'c-x' }, { say: 'Four times.', at: 'v-4' }, { say: 'And what comes four times? Tap “step”.', at: 'c-s' }, { say: 'Whatever stands in the frame is repeated. Tap “Draw”.', at: 'main' }] }, [0, 2, 0], Object.assign({ why: '4 times (step): one card and a number.', win: 'Four steps with two cards.' }, along));
  const hop = (o, D) => make(Object.assign({ answer: 'sh3s' }, o), [0, 1, 0], Object.assign({ why: 'Step, hop, 3 times (step): the hop leaves a gap.', win: 'Up with the pen, and down again.' }, D));
  const hop1 = () => hop({ level: 1, sister: 'dashes', guide: [{ say: 'One line, a gap, then three lines. First “step”.', at: 'c-s' }, { say: 'Now the pen has to cross the gap without a line. “Hop” lifts it. Tap it.', at: 'c-h' }, { say: 'Three steps are left. One card can say how often. Tap “times”.', at: 'c-x' }, { say: 'Three times.', at: 'v-3' }, { say: 'And what comes three times? Tap “step”.', at: 'c-s' }, { say: 'Whatever stands in the frame is repeated. Tap “Draw”.', at: 'main' }] }, Object.assign({}, along, { w: 5 }));
  /** From height 4 on: the same, and the pen no longer draws along. */
  const waits1 = () => hop({ level: 4, sister: 'plus', guide: [{ say: 'From here on the pen waits for you: nothing is drawn before you tap “Draw”. First “step”.', at: 'c-s' }, { say: '“Hop” lifts the pen: one step on without a line.', at: 'c-h' }, { say: 'Three steps are left. One card can say how often. Tap “times”.', at: 'c-x' }, { say: 'Three times.', at: 'v-3' }, { say: 'And what comes three times? Tap “step”. Whatever stands in the frame is repeated.', at: 'c-s' }, { say: 'Go through the row with your finger on the picture. Then tap “Draw”.', at: 'main' }] }, Object.assign({}, CUT, { w: 5, tray: TRAY.b }));
  const end1 = () => make({ answer: '3s)hrs', level: 4, sister: 'bigger', guide: [{ say: 'From here on the pen waits for “Draw”. Three steps to the right first: tap “times”.', at: 'c-x' }, { say: 'Three times.', at: 'v-3' }, { say: 'Three times a step.', at: 'c-s' }, { say: 'The frame takes in every new card. “End” closes it. Tap it.', at: 'c-)' }, { say: 'What comes now comes only once. “Hop” lifts the pen over the gap.', at: 'c-h' }, { say: 'Then it turns right …', at: 'c-r' }, { say: '… and draws one step down.', at: 'c-s' }, { say: 'Go through the row with your finger on the picture. Then tap “Draw”.', at: 'main' }] }, [0, 1, 0], Object.assign({ why: '3 times (step), hop, right, step: the end card closes the frame.', win: 'Behind the end card everything comes once.' }, CUT, { tray: TRAY.b }));
  const grow1 = () => make({ answer: '4gr', level: 8, sister: 'longer', guide: [{ say: 'From here on the pen waits for “Draw”. Each side is longer than the last: tap “times”.', at: 'c-x' }, { say: 'Four times. Whatever stands in the frame is repeated.', at: 'v-4' }, { say: 'The new card “grow”: one step in lap one, two in lap two …', at: 'c-g' }, { say: 'And a turn after each side.', at: 'c-r' }, { say: 'One, two, three, four steps. Let the pen draw.', at: 'main' }] }, [3, 2, 0], { still: true, tray: TRAY.g, why: '4 times (grow, right): one step more in every lap.', win: 'It grew all by itself.' });
  const mirror1 = () => make({ answer: '4msr', level: 4, sister: 'mirror', guide: [{ say: 'Stairs. A new card makes them short. First “times”.', at: 'c-x' }, { say: 'Four times.', at: 'v-4' }, { say: '“Mirror”: from here on right means left. The next one turns it back.', at: 'c-m' }, { say: 'A step.', at: 'c-s' }, { say: 'And “right”: the mirror makes it left in every second lap.', at: 'c-r' }, { say: 'Let the pen draw.', at: 'main' }] }, [1, 3, 0], { still: true, tray: 'shrlxm', why: '4 times (mirror, step, right): it turns the other way in every lap.', win: 'Right, left, right, left, with one card.' });
  const ink1 = () => make({ answer: 'ssis', level: 3, sister: 'ink', guide: [{ say: 'Two steps in the first ink. Tap “step”.', at: 'c-s' }, { say: 'And one more.', at: 'c-s' }, { say: 'The last line has the other ink. A new card changes it.', at: 'c-i' }, { say: 'Now the step.', at: 'c-s' }, { say: 'Let the pen draw.', at: 'main' }] }, [1, 2, 0], { still: true, tray: 'shrlxi', why: 'Step, step, other ink, step: the ink changes behind the card.', win: 'From there on in the other ink.' });
  const tri1 = () => make({ answer: 'srs', level: 2, sister: 'honeycomb', guide: [{ say: 'New paper, made of triangles. First a step.', at: 'c-s' }, { say: 'A turn is smaller here: only a sixth of the way round. Tap “right”.', at: 'c-r' }, { say: 'And a step again.', at: 'c-s' }, { say: 'Let the pen draw.', at: 'main' }] }, [1, 1, 0], { w: 6, h: 4, tri: true, tray: 'shrlx', why: 'Step, right, step: a turn is a sixth of the way round.', win: 'A small turn on this paper.' });
  times1.once = 'times'; hop1.once = 'hop'; waits1.once = 'waits'; end1.once = 'end'; grow1.once = 'grow'; mirror1.once = 'mirror'; ink1.once = 'ink'; tri1.once = 'triangles';
  for (const i of P.ideas) { const f = { end: end1, grow: grow1 }[(ideas[i.id] || {}).first] || { mirror: mirror1, ink: ink1, honeycomb: tri1 }[i.id] || (i.id === 'dashes' || i.id === 'gaps' ? hop1 : i.lv[0] < 4 ? times1 : waits1); if (f) P.script['first_' + i.id] = f; }

  /* ================= Show me =================
     Where to look, and a question. No card of the answer is named. */
  const LOOK = {
    dashes: ['lap', 'This piece comes back again and again. What is in it besides the line?'], square: ['lap', 'The pen has drawn this. Which way must it look before the next side?'], gaps: ['lap', 'Each side has the same gap. Where in the side does it come?'], stairs: ['lap', 'One stair. Which way does the pen look after it, and which way should it look?'], eight: ['lap', 'So many steps, and not so many cards. Which two numbers make them?'],
    bigger: ['lap', 'What comes several times on this side, and what comes only once?'], plus: ['pen', 'The pen has to come back to the middle. May it use a line twice?'], comb: ['lap', 'How does the pen get out of a tooth again?'], outline: ['lap', 'This piece comes back all round the edge. Where does the pen look after it?'], oblong: ['lap', 'Take a short side as the measure. What does a long side have in front?'],
    rows: ['lap', 'After this part, where should the pen stand to draw the next one just the same?'], corner: ['lap', 'The next one lies round the corner. Which way must the pen look then?'], chain: ['lap', 'The next square touches only a corner of this one. How does the pen get there?'], tail: ['pen', 'Go round the square with your finger. After how many sides are you at the tail?'], dashframe: ['lap', 'Two jobs: the dashes of one side, and going round. What belongs to which?'],
    window: ['lap', 'Draw this with your finger. In which corner must you stop for the next one?'], apart: ['lap', 'Between this one and the next there is a gap. Where can the pen cross it?'], overlap: ['lap', 'Which corner of this square lies on the next one?'], longer: ['lap', 'The first piece. What gets longer from piece to piece, and what stays the same?'], knot: ['pen', 'Follow the line from the pen and count the steps of each side.'],
    hash: ['pen', 'Follow one long line. Where can the pen turn round on it?'], nine: ['lap', 'Don’t count the small squares. Which bigger shape comes back, turned?'], ring: ['lap', 'This is one lap. Where does it stop, and where does it look?'], fence: ['lap', 'This much belongs to the first lap. It leaves gaps for the next one.'],
    mirror: ['lap', 'The next piece is this one in the mirror.'], ink: ['pen', 'Follow the line from the pen. Where does the ink change?'], honeycomb: ['lap', 'How many turns bring the pen all the way round on this paper?']
  };
  TR.helps['order.drawing'] = { ask: 'fits', kind: 'Be the pen: go along the picture with your finger and say what you do.', where: it => LOOK[it.idea] ? { at: LOOK[it.idea][0], say: LOOK[it.idea][1] } : null, decided: () => null };
})();
