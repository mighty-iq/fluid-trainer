/* What broke?: a map of lines from a source to a few windows, with parts on it that may be broken. Find the smallest cause of what is dark.
   item.data = {
     set    what it looks like and which words it uses: house · garden · news · village · kitchen · street · town · radio · night · levers · songs · cups
     net    any: a window has light if one whole way leads to it · all: it needs everything above it · two: water, light and the phone, their lines only cross
            days: nobody is broken; news walks one line further each day, and one person began (two: 2, two of them)
            flip: whoever is broken passes on the opposite, so a second one below turns it back; a window is lit if the right news came
     n      [[x, y, kind, way]]  points, in per cent of the map. kind: s source · p part · w window · j joint · c corner. way: in `two`, which way ends here
     e      [[a, b, way]]        lines between them; route: how a line is drawn ('bus' down, across, down · else straight). side: per way 0 water, 1 light, 2 the phone
     off    [parts] that are switched off. An answer names those that do the opposite of what they show
     candle true: one of the lit windows has no power, only a candle
     song   per window a number: which song it hears. Whoever is still joined hears the same one, whoever isn't another one. There is no source then, the line begins at a joint or a part
     cups, get   so many cups come from the tank, and every flower that gets water gets `get` of them, as many as the others. seen 2: nobody has looked
     size   [columns, rows]       how much room the map needs
     seen   per window 1 lit · 0 dark · 2 a curtain is drawn
     phone  per window 1 it called · 0 it did not · 2 it has no phone (then nothing else is known: seen is all 2)
     tries  [{ f: [parts], seen }] new parts went in there · [{ x: [a, b], seen }] these two changed places. Each row starts from the first picture
     star   the part that is new since today; voice: what the Voice says about it; right: it is right this time
     ask    broke: tap parts · look: tap the one curtain that settles which of two stories is true · start: tap a person
     real   in `look`: which of the two stories it was. beast: who did it, one number per puzzle. why, rule: sentences, computed by the idea
   }
   Parts are numbered from 1 and windows lettered from a in reading order. An answer is a sorted list of ids: ['p2', 'p5'] or ['w3'].
   Everything the run changes is drawn in per cent of the map, because run() gets no box. */
(function () {
  'use strict';
  const TR = globalThis.TR, ROW = 46, COL = 40, TRY = 27, LABEL = 60;
  const bits = m => { const o = []; for (let i = 0; m >> i; i++) if (m >> i & 1) o.push(i); return o; }, mask = l => l.reduce((m, i) => m | 1 << i, 0);
  const f1 = x => Math.round(x * 10) / 10, LET = i => 'abcdefghi'[i];
  const list = l => l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' and ' + l[l.length - 1], NUM = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];

  /* ---------- the net: what gets light when these parts are broken ---------- */
  const nets = new WeakMap();
  function net(d) {
    let N = nets.get(d); if (N) return N;
    const n = d.n.length, P = [], W = [], S = [], near = d.n.map(() => []), up = d.n.map(() => []);
    d.n.forEach((p, i) => { if (p[2] === 'p') P.push(i); else if (p[2] === 'w') W.push(i); else if (p[2] === 's') S.push(i); });
    d.e.forEach(([a, b, t], k) => { near[a].push([b, k, t]); near[b].push([a, k, t]); up[b].push([a, k]); });
    const part = new Map(P.map((x, i) => [x, i])), shut = mask(d.off || []), dead = (m, i) => part.has(i) && (m ^ shut) >> part.get(i) & 1;      // a switch that is off lets nothing through, unless it does the opposite of what it shows
    /** Who has light, and which lines carry it. */
    const flow = m => {
      const on = Array(n).fill(false), edge = Array(d.e.length).fill(false);
      if (d.net === 'all') {
        const order = d.n.map((p, i) => i).sort((a, b) => d.n[a][1] - d.n[b][1]);
        for (const i of order) on[i] = !dead(m, i) && up[i].every(([a]) => on[a]);
        d.e.forEach(([a], k) => { edge[k] = on[a]; });
      } else if (d.net === 'flip') {      // from the top down: whoever is broken hands on the opposite of what came
        for (const i of d.n.map((p, i) => i).sort((a, b) => d.n[a][1] - d.n[b][1])) { const came = !up[i].length || on[up[i][0][0]]; on[i] = dead(m, i) ? !came : came; }
        d.e.forEach(([a], k) => { edge[k] = on[a]; });
      } else for (const t of d.net === 'two' ? d.side.map((_, i) => i) : [undefined]) {      // in `two` every line is a net of its own
        const seen = Array(n).fill(false), todo = S.filter(s => t === undefined || d.n[s][3] === t); for (const s of todo) seen[s] = true;
        while (todo.length) for (const [b, k, q] of near[todo.pop()]) { if (q !== t) continue; edge[k] = true; if (seen[b] || dead(m, b)) continue; seen[b] = true; if (d.n[b][2] !== 'w') todo.push(b); }
        seen.forEach((x, i) => { if (x) on[i] = true; });
      }
      return { on, edge };
    };
    /** How many lines away from a broken part the dark has to walk to get there. Lines: the longer of their two ends. */
    const spread = m => {
      const F = flow(m), far = Array(n).fill(-1); let todo = bits(m).map(i => P[i]); todo.forEach(i => { far[i] = 0; });
      for (let k = 1; todo.length; k++) { const next = []; for (const a of todo) for (const [b, e] of near[a]) if (far[b] < 0 && !F.edge[e] && !(d.net === 'flip' && d.n[b][1] < d.n[a][1])) { far[b] = k; if (d.n[b][2] !== 'w') next.push(b); } todo = next; }
      return { F, far, edge: d.e.map(([a, b], k) => F.edge[k] ? -1 : d.net === 'flip' ? far[a] + 1 : Math.max(far[a], far[b], 1)), last: Math.max(0, ...far) };
    };
    const memo = new Map(), dark = m => { let x = memo.get(m); if (x === undefined) { const on = flow(m).on; x = W.reduce((o, w, i) => o | (on[w] ? 0 : 1 << i), 0); memo.set(m, x); } return x; };
    /** In `days`: who knows after so many days if person i began. A mask over the people. */
    const knows = (i, days) => { let m = 1 << i, edge = [i]; for (let k = 0; k < days; k++) { const next = []; for (const a of edge) for (const [b] of near[P[a]]) { const q = part.get(b); if (!(m >> q & 1)) { m |= 1 << q; next.push(q); } } edge = next; } return m; };
    /** The same for several who began. */
    const know = (m, days) => bits(m).reduce((x, i) => x | knows(i, days), 0);
    /** In `song`: which windows are still joined by a whole way. One number per window, the first one 0, the next new one 1 … A broken part joins nobody, not even those that hang right on it. */
    const isle = new Map(), isles = m => {
      if (isle.has(m)) return isle.get(m); const at = Array(n).fill(-1), names = new Map(); let k = 0;
      for (let i = 0; i < n; i++) { if (at[i] >= 0 || dead(m, i)) continue; const todo = [i]; at[i] = k; while (todo.length) for (const [b] of near[todo.pop()]) if (at[b] < 0 && !dead(m, b)) { at[b] = k; todo.push(b); } k++; }
      const l = W.map(w => { if (!names.has(at[w])) names.set(at[w], names.size); return names.get(at[w]); }); isle.set(m, l); return l;
    };
    N = { P, W, S, near, flow, spread, dark, isles, knows, know }; nets.set(d, N); return N;
  }

  /* ---------- the clues, and which causes fit them ---------- */
  const known = seen => ({ all: seen.reduce((m, x, i) => x === 2 ? m : m | 1 << i, 0), dark: seen.reduce((m, x, i) => x === 0 ? m | 1 << i : m, 0) });
  const clue = d => d.phone ? d.phone.map(x => x === 1 ? 0 : x === 0 ? 1 : 2) : d.seen;
  /** What is still broken in a try. */
  const after = (t, m) => { if (!t.x) return m & ~mask(t.f); const [a, b] = t.x, A = m >> a & 1, B = m >> b & 1; return m & ~(1 << a | 1 << b) | B << a | A << b; };
  /** Windows that are lit though nothing comes there. */
  const candles = (d, m) => bits(net(d).dark(m) & ~known(d.seen).dark);
  function fits(d, m) {
    const N = net(d); if (d.song) { const l = N.isles(m); return d.song.every((x, i) => d.song.every((y, j) => j >= i || (x === y) === (l[i] === l[j]))); }
    const c = known(clue(d)); if (d.candle) return !(c.dark & ~N.dark(m)) && candles(d, m).length === 1; if ((N.dark(m) ^ c.dark) & c.all) return false;
    if (d.cups && (N.W.length - bits(N.dark(m)).length) * d.get !== d.cups) return false;
    return d.tries.every(t => { const k = known(t.seen); return !((N.dark(after(t, m)) ^ k.dark) & k.all); });
  }
  const SETS = {}, sets = (n, k) => { const key = n + '.' + k; if (!SETS[key]) { const o = []; for (let m = 1; m < 1 << n; m++) if (bits(m).length === k) o.push(m); SETS[key] = o; } return SETS[key]; };
  /** Every smallest cause that explains all that can be seen, as masks. In `days`: every person who can have begun, or every two. */
  function stories(d, most) {
    const N = net(d); if (d.net === 'days') { const k = known(d.seen).dark; return sets(N.P.length, d.two || 1).filter(m => N.know(m, d.days) === ((1 << N.P.length) - 1 & ~k)); }
    for (let k = 0; k <= (most || 3); k++) { const l = k ? sets(N.P.length, k).filter(m => fits(d, m)) : fits(d, 0) ? [0] : []; if (l.length) return l; }
    return [];
  }

  /* ---------- words ---------- */
  /** The player's own answer in a sentence: “only 6 and 7 asleep”. */
  const only = (l, how) => l.length > 2 ? `just these ${how}` : `only ${list(l)} ${how}`;
  const SET = {
    house: { w: 'Window', one: 'window', off: 'dark', on: 'lit', lose: x => `Window ${x} would go dark too. It is lit.`, keep: (x, l) => `Window ${x} is dark. With ${only(l, 'broken')} it keeps its light.`, had: ['had light', 'was still dark', 'went dark'], here: ['stays dark', 'goes dark', 'gets light', 'keeps its light'], right: 'Every window fits.', ask: 'Some windows are dark. What broke? Tap as few parts as you can.', rule: 'Light comes from the roof. Behind a broken part it is dark.' },
    garden: { w: 'Flower', one: 'flower', off: 'dry', on: 'fresh', lose: x => `Flower ${x} would dry out too. It is fresh.`, keep: (x, l) => `Flower ${x} is dry. With ${only(l, 'blocked')} it still gets water.`, had: ['was fresh', 'was still dry', 'dried out'], here: ['stays dry', 'dries out', 'gets water', 'stays fresh'], right: 'Every flower fits.', ask: 'Some flowers are dry. What is blocked? Tap as few parts as you can.', rule: 'Water comes from the tank. Behind a blocked part it is dry.' },
    news: { w: '', one: 'person', off: 'without the news', on: 'with it', lose: (x, l) => `With ${l.length > 2 ? 'these' : list(l)} asleep, ${x} would never hear it. But ${x} knows.`, keep: (x, l) => `With ${only(l, 'asleep')}, ${x} would still hear it. But ${x} didn’t.`, had: ['knew', 'still didn’t know', 'didn’t know'], here: ['never hears it', 'never hears it', 'knows', 'knows'], right: 'Everyone fits.', ask: 'Some never heard the news. Who fell asleep? Tap as few as you can.', rule: 'The news comes from the top. Whoever sleeps passes nothing on.' },
    village: { w: 'House', one: 'house', off: 'dark', on: 'lit', lose: x => `House ${x} would go dark too. It is lit.`, keep: (x, l) => `House ${x} is dark. With ${only(l, 'broken')} it still gets light.`, had: ['had light', 'was still dark', 'went dark'], here: ['stays dark', 'goes dark', 'gets light', 'keeps its light'], right: 'Every house fits.', ask: 'Some houses are dark. What broke? Tap as few parts as you can.', rule: 'Light can come from either side. One whole way is enough.' },
    kitchen: { w: 'Dish', one: 'dish', off: 'missing', on: 'served', lose: x => `Dish ${x} would be missing too. It was served.`, keep: (x, l) => `Dish ${x} is missing. With ${only(l, 'broken')} it would be served.`, had: ['', '', ''], here: [], right: 'Every dish fits.', ask: 'Some dishes never came. What failed? Tap as few parts as you can.', rule: 'A part or a dish needs every line that comes down into it.' },
    street: { w: '', one: 'place', off: 'cut off', on: 'fine', lose: x => `Then ${x} would be cut off too. It is fine.`, keep: (x, l) => `${x} is cut off. With ${l.length > 2 ? 'these holes' : `${l.length > 1 ? 'holes' : 'a hole'} at ${list(l)}`} it is fine.`, had: ['', '', ''], here: [], right: 'Everything fits.', ask: 'Somebody dug here. Where? Tap as few places as you can.', rule: 'A hole cuts every line through that place. Each line leads to one end.' },
    town: { w: '', one: 'person', off: 'without the news', on: 'with it', lose: x => `Number ${x} would know by then. But ${x} doesn’t.`, keep: x => `Number ${x} knows. From there it takes longer.`, had: ['', '', ''], here: [], right: 'Everyone fits.', ask: '', rule: 'Every day, whoever knows tells everyone one line away.' },
    radio: { w: '', one: 'person', off: 'rain', on: 'sun', lose: x => `Then ${x} would have heard rain. But ${x} heard sun.`, keep: x => `Then ${x} would have heard sun. But ${x} heard rain.`, had: ['', '', ''], here: [], right: 'Everyone fits.', ask: 'The radio said sun, some heard rain. Which numbers misheard? As few as you can.', rule: 'Whoever mishears passes on the opposite. Those with letters heard right.' }
  };
  SET.night = Object.assign({}, SET.house, { lose: x => `Then ${x} would need a candle, too. There is only one.`, rule: 'One lit window has no power, only a candle. Behind a broken part there is no power.' });
  SET.levers = Object.assign({}, SET.house, { lose: x => `Then window ${x} would be dark. It is lit.`, keep: x => `Then window ${x} would be lit. It is dark.`, right: 'Every window fits.', ask: 'Not every switch does what it shows. What is stuck? Tap as few as you can.', rule: 'Light comes from the roof. Behind a switch that is off it should be dark.' });
  SET.songs = Object.assign({}, SET.house, { on: '', off: '', right: 'Every song fits.', ask: 'The signs show who hears which song. What broke? Tap as few parts as you can.', rule: 'Joined: the same song. Cut off: another one. A broken part joins nothing.' });
  SET.cups = Object.assign({}, SET.garden, { ask: 'Something is blocked. What? Tap as few parts as you can.', rule: '' });
  /* Who did it. Shown on the part after a right answer; the second sentence is what the fixer says. */
  const BEAST = {
    house: [['mouse', 'A mouse', '“It likes the taste of cable.”'], ['cat', 'A cat', '“It sleeps where it is warm.”'], ['snail', 'A snail', '“It took all night to get in.”'], ['bird', 'A bird', '“It came in through the roof.”'], ['mouse', 'A mouse', '“It has made a bed in there.”'], ['cat', 'A cat', '“It knows exactly what it did.”']],
    garden: [['frog', 'A frog', '“It says it lives there now.”'], ['snail', 'A snail', '“In no hurry to leave.”'], ['mouse', 'A mouse', '“Having a bath.”'], ['frog', 'A frog', '“I heard it sing in there.”'], ['bird', 'A bird', '“It only wanted a drink.”'], ['cat', 'A cat', '“It hates water. It can’t explain it.”']],
    news: [['zzz', 'Asleep', '“With the radio on.”'], ['zzz', 'Asleep', '“Standing up. How?”'], ['zzz', 'Asleep', '“I nearly did too.”'], ['zzz', 'Asleep', '“I put a blanket on.”'], ['zzz', 'Asleep', '“With both eyes open. Strange.”']],
    village: [['bird', 'A bird', '“That is a nest. We wait till May.”'], ['mouse', 'A mouse', '“Again. The same one, I think.”'], ['cat', 'A cat', '“Of course it is a cat.”'], ['snail', 'A snail', '“It wanted to see the lights.”'], ['frog', 'A frog', '“A long way from the pond.”'], ['mouse', 'A mouse', '“It waved at me.”']],
    kitchen: [['cat', 'The cat', '“It was hungry too.”'], ['mouse', 'A mouse', '“Never tell the guests.”'], ['frog', 'A frog', '“How did it get up here?”']],
    street: [['mole', 'A mole', '“No permit, of course.”'], ['mole', 'A mole', '“It says it was here first.”'], ['mole', 'A mole', '“It can’t read the signs.”']],
    town: [['gab', '', '“I only told two people!”'], ['gab', '', '“It was meant to be a secret.”'], ['gab', '', '“Who, me?”']],
    radio: [['turn', '', '“The kettle was so loud.”'], ['turn', '', '“I only heard the last word.”'], ['turn', '', '“Sun, rain. It’s all weather.”'], ['turn', '', '“My ears were still asleep.”'], ['turn', '', '“I thought that was a joke.”']]
  };
  BEAST.night = BEAST.house; BEAST.cups = BEAST.garden; BEAST.songs = [['bird', 'A bird', '“It sang along, on the wire.”'], ['cat', 'A cat', '“It doesn’t like that song.”'], ['mouse', 'A mouse', '“It wanted to dance.”'], ['bird', 'A bird', '“It knows them all by heart.”'], ['snail', 'A snail', '“It likes the slow ones.”']]; BEAST.levers = [['snail', 'A snail', '“It sat on the spring.”'], ['mouse', 'A mouse', '“It likes the click.”'], ['snail', 'A snail', '“It wanted to look at the light.”'], ['cat', 'A cat', '“It pushes everything that moves.”'], ['bird', 'A bird', '“It thought that was a perch.”']];
  const HOME = d => d.set === 'house' || d.set === 'night' || d.set === 'levers', SOIL = d => d.set === 'garden' || d.set === 'cups';
  const FOLK = d => d.set === 'news' || d.set === 'town' || d.set === 'radio';      // here the parts are people
  /* What the Voice says when it was wrong, and when it was right. */
  const VOICE = [[x => `“I never said ${x}.”`, x => `“${x} looked guilty. You saw it too.”`, () => '“Somebody told me it was new.”'], [() => '“What did I say?”', x => `“${x}. I should do this for a living.”`, () => '“You could have asked me at once.”']];
  const CALL = { lose: x => `Then ${x} would sit in the dark and call. It didn’t.`, keep: (x, l) => `A call came from ${x}. With ${only(l, 'broken')} it has light.` };
  const S = d => d.phone ? Object.assign({}, SET[d.set], CALL) : SET[d.set], beast = (d, k) => { const l = BEAST[d.set]; return l[(d.beast + (k || 0)) % l.length]; };
  const nameP = i => String(i + 1), pair = m => list(bits(m).map(nameP));
  const nameW = (d, i) => d.net === 'days' ? nameP(i) : LET(i);

  /* ---------- pictures: small drawings around (0, 0), 40 units across ---------- */
  const SIGN = { ok: 'M-4.500 .5-1.200 4 5-4', no: 'M-4-4 4 4M4-4-4 4' };
  const sign = k => `<i class="fault-sign ${k}"><svg viewBox="-8 -8 16 16" aria-hidden="true"><path d="${SIGN[k]}"/></svg></i>`;
  const svg = (inner, cls, box) => `<svg class="${cls || ''}" viewBox="${box || '-20 -20 40 40'}" aria-hidden="true">${inner}</svg>`;
  /** Hair, or a cap, for a head of radius 8 at (0, y). */
  const HAIR = ['<path class="hair" d="M-8.200-.500c-1-7 4-9.500 8.200-9.500s9.200 2.500 8.200 9.500c-3-1-4.500-2.500-5.500-4.500-3 3-6.900 3.500-10.900 4.500Z"/>', '<path class="hair" d="M-9.500 6c-2.500-12 1-16.500 9.500-16.500S12-6 9.500 6l-3 .500V-1.500C1-2-2-3.500-3-5-4-3-5-2-6.500-1.500v8Z"/>', '<g class="hair"><circle cx="-6.500" cy="-5" r="4"/><circle cx="-2.500" cy="-8.500" r="4"/><circle cx="3" cy="-8.500" r="4"/><circle cx="7" cy="-4.500" r="4"/></g>', '<path class="in cap" d="M-8.500-2.500c0-10 17-10 17 0Z"/><path class="ink" d="M-11.500-2.500h20"/>'];
  const hair = (k, y, x) => `<g transform="translate(${x || 0} ${y})">${HAIR[k % 4]}</g>`;
  const RAYS = '<path class="rays" d="M-19-15l-1.500-1.500M19-15l1.500-1.500M-20 2h-2M20 2h2M0-19v-2"/>';
  const ICON = {
    /* a window: 1 lit, 0 dark, 2 the curtain is drawn */
    house: x => x === 2 ? '<rect class="in cloth" x="-15" y="-15" width="30" height="28" rx="2.500"/><path class="fold" d="M-10-14c-1.500 9 1.500 18 0 26M-4.500-14c-1.500 9 1.500 18 0 26M4.500-14c1.500 9-1.500 18 0 26M10-14c1.500 9-1.500 18 0 26"/><path class="ink" d="M0-15V13M-18-15.500H18"/>'
      : `${x ? RAYS : ''}<rect class="in ${x ? 'light' : 'night'}" x="-15" y="-15" width="30" height="28" rx="2.500"/><path class="bar" d="M0-15V13M-15-2H15"/><path class="ink" d="M-18 14.500H18"/>`,
    village: x => `${x === 1 ? RAYS.replace(/19-15/g, '19-8') : ''}<path class="in wall" d="M-14 14V-3L0-16 14-3V14Z"/>${x === 2 ? '<path class="fold" d="M-6-2.500h12v9h-12ZM-2-2.500v9M2-2.500v9"/>' : `<rect class="in ${x ? 'light' : 'night'}" x="-7.500" y="-4" width="15" height="12" rx="1.500"/><path class="bar" d="M0-4V8M-7.500 2h15"/>`}<path class="ink" d="M-17-.5 0-16.500 17-.5M-17 14.500H17"/>`,
    garden: x => x ? '<path class="stem" d="M0 15C1 6-1 2 0-3M0 9c4-1 7-4 8-7M0 11c-4-1-7-3-8-6"/><g class="petal"><circle cx="0" cy="-13" r="4.600"/><circle cx="6.300" cy="-8.400" r="4.600"/><circle cx="3.900" cy="-1.200" r="4.600"/><circle cx="-3.900" cy="-1.200" r="4.600"/><circle cx="-6.300" cy="-8.400" r="4.600"/></g><circle class="heart" cx="0" cy="-6.500" r="3.600"/><path class="ink" d="M-16 15.500H16"/>'
      : '<path class="stem dry" d="M-1 15C-1 6-2-6 4-9c5-2 8 2 8 6M-1 9c-3 0-5 2-6 5"/><path class="petal dry" d="M8-4c-1 3-1 6 0 8M12-3c0 3 0 5 .5 8M16-4c0 3 .5 5 1.500 7"/><path class="petal dry" d="M7.500-3.500c1-3 8-3 9 0Z"/><path class="ink" d="M-16 15.500H16"/><path class="ink thin" d="M-11 15l-2-3M7 15l2-2.500"/>',
    news: (x, t, k) => `<path class="in wall" d="M-12 15c0-8 5-11 12-11s12 3 12 11Z"/><circle class="in" cx="0" cy="-5" r="8"/>${hair(k || 0, -5)}<path class="ink" d="M-3-4v.8M3-4v.8"/>${x === 1 ? '<path class="mouth" d="M-3.500-1c1.500 3.500 5.500 3.500 7 0Z"/>' : '<path class="ink" d="M-2-.200h4"/>'}`,
    kitchen: x => x ? '<path class="steam" d="M-6-8c-2-3 2-4 0-7M0-9c-2-3 2-4 0-7M6-8c-2-3 2-4 0-7"/><path class="in food" d="M-11 3c0-12 22-12 22 0Z"/><path class="in" d="M-17 3h34c-2 8-9 9-17 9s-15-1-17-9Z"/>' : '<path class="in" d="M-17 3h34c-2 8-9 9-17 9s-15-1-17-9Z"/><path class="ink empty" d="M-11 0c0-15 22-15 22 0"/>'
  };
  /* what somebody heard: sun, and they wear dark glasses · rain, and they stand under an umbrella */
  ICON.radio = (x, t, k) => x ? `<g class="rays"><path d="M13-19v-1.500M19-13h1.500M17.500-17.500l1.200-1.200M17.500-8.500l1.200 1.200M7.500-17.500 6.300-18.700"/></g><circle class="in light" cx="13" cy="-13" r="4.600"/><path class="in wall" d="M-14 15c0-8 5-11 12-11s12 3 12 11Z"/><circle class="in" cx="-2" cy="-4" r="8"/>${hair(k || 0, -4, -2)}<path class="shades" d="M-8.500-5.500h5.800v2.400c0 2.800-5.800 2.800-5.800 0ZM-1.300-5.500h5.800v2.400c0 2.800-5.800 2.800-5.800 0ZM-3-5h2"/><path class="ink" d="M-4.500 1c1.500 1.200 3.500 1.200 5 0"/>`
    : `<path class="in wall" d="M-12 16c0-6 5-8.500 12-8.500S12 10 12 16Z"/><circle class="in" cx="0" cy="1" r="7"/><path class="ink" d="M-2.500 1.500v.8M2.500 1.500v.8M-2 5.500c1.200-1 2.800-1 4 0"/><path class="in brolly" d="M-18-5C-18-23 18-23 18-5 14.500-8.500 9.500-8.500 6-5 3-8.500-3-8.500-6-5-9.500-8.500-14.500-8.500-18-5Z"/><path class="ink" d="M0-18.500v-1.500"/><path class="drops" d="M-17 1l-1.200 3.500M-14 8l-1.200 3.500M16.500 0l-1.200 3.500M15.500 8l-1.200 3.500"/>`;
  /* 3: dark, and somebody has lit a candle */
  ICON.night = x => x === 3 ? '<rect class="in night" x="-15" y="-15" width="30" height="28" rx="2.500"/><path class="in light" d="M0-11c5 5 4 9 0 9s-5-4 0-9Z"/><rect class="in wall" x="-3.500" y="-1" width="7" height="13"/><path class="ink" d="M-18 14.500H18"/>' : ICON.house(x);
  /* a window with the sign of the song it hears */
  const SONG = ['<path class="note" d="M-4.500 8.500V-9L8.500-12V5.500"/><ellipse class="s0" cx="-7.500" cy="8.500" rx="4" ry="3.200"/><ellipse class="s0" cx="5.500" cy="5.500" rx="4" ry="3.200"/>', '<path class="s1" d="m0-12.500 3.500 7.400 8.100 1-6 5.600 1.600 8L0 5.500l-7.200 4 1.600-8-6-5.600 8.100-1Z"/>', '<path class="s2" d="M0 10.500C-13 2-11.500-9.500-5-9.500c2.600 0 4.300 1.500 5 3.600.700-2.100 2.400-3.600 5-3.600C11.500-9.500 13 2 0 10.500Z"/>', '<path class="s3" d="M4-11.500a11.500 11.500 0 1 0 7.500 16A12 12 0 0 1 4-11.500Z"/>', '<path class="s4" d="M0-13C5-5.500 9-2 9 3A9 9 0 0 1-9 3C-9-2-5-5.500 0-13Z"/>', '<path class="s5" d="M2.500-13-9 2.500h7.500L-3 12 9-3.500H1.500Z"/>'];
  ICON.songs = s => `<rect class="in" x="-17" y="-17" width="34" height="32" rx="3"/><g transform="translate(0 -.500)">${SONG[s % 6]}</g><path class="ink" d="M-20 17.500H20"/>`;
  /* a flower nobody has looked at yet: a leaf before it, and a question */
  ICON.cups = x => x === 2 ? '<path class="in wait" d="M-12 15V-6c0-13 24-13 24 0v21Z"/><path class="ink" d="M-5-5.500c0-6.500 10-6.500 10 0C5-1.500 0-1.500 0 3M0 8v.2"/><path class="ink" d="M-16 15.500H16"/>' : ICON.garden(x);
  ICON.street = (x, t) => t === 2 ? PHONE(x) : t ? ICON.house(x) : ICON.garden(x);
  /* the phone on a wall: 1 it rings, 0 quiet, 2 none */
  const PHONE = x => `<rect class="in ${x === 2 ? '' : 'wall'}" x="-14" y="-15" width="28" height="29" rx="3"${x === 2 ? ' stroke-dasharray="3 3"' : ''}/>${x === 2 ? '<path class="ink thin" d="M-6-6 6 6M6-6-6 6"/>' : `<path class="${x ? 'ring' : 'hand'}" d="M-7.500-6.500c1.500-1.500 3.500-1 4.300 1l.7 2c.4 1.300-1.300 2-1 3 .8 2 2.200 3.400 4 4.200 1.100.4 1.800-1.300 3.100-.9l2 .7c2 .8 2.400 2.800 1 4.200-2.600 2.600-7.400.6-10.600-2.700S-10-3.900-7.500-6.500Z"/>${x ? '<path class="arcs" d="M2-6.500c2.500.5 4 2 4.500 4.500M3-11c4.500.8 7.300 3.500 8 8"/>' : ''}`}`;
  const SOURCE = {
    house: '<circle class="in light" r="13"/><path class="bolt" d="M2.500-9-5 1.500h4L-2.500 9 5-1.500H1Z"/>', village: '<circle class="in light" r="13"/><path class="bolt" d="M2.500-9-5 1.500h4L-2.500 9 5-1.500H1Z"/>',
    garden: '<path class="in" d="M-13-11h26V9h-26Z"/><path class="wet" d="M-11.500-4c3-2.500 5 2.500 8 0s5 2.500 8 0 4-.5 6.500-1V7.500h-22.500Z"/><path class="ink" d="M-15-11.500h30M0 9v5"/>',
    news: '<path class="in" d="M-13-11h22c3 0 4 2 4 4v18h-26Z"/><path class="ink" d="M-9-6h12M-9-1h16M-9 3.500h16M-9 7.500h9"/>',
    kitchen: '<path class="in" d="M-9 11h18l1-15h-20Z"/><path class="ink" d="M-13-4h26M0-4c0-4 4-3 4-7"/>',
    radio: '<path class="ink" d="M-9-3 1-15"/><rect class="in" x="-16" y="-3" width="32" height="16" rx="3"/><circle class="ink" cx="-8" cy="5" r="4.800"/><path class="ink" d="M2 2h9M2 6h9"/><g class="rays"><path d="M13-19.500v-1M19.500-13h1M17.700-17.700l.8-.8M8.300-17.700l-.8-.8"/></g><circle class="in light" cx="13" cy="-13" r="4.600"/>',
    phone: '<path class="in" d="M-12 13 0-9 12 13Z"/><path class="ink" d="M-7.500 5h15M0-9v-3"/><path class="ink" d="M-5-10c-2-2.500-2-5.500 0-8M5-10c2-2.500 2-5.500 0-8"/>'
  };
  const HEAD = {
    mouse: '<path class="in" d="M-9 5c-1-8 4-11 9-11 6 0 11 4 14 10-6 4-17 5-23 1Z"/><circle class="in" cx="-5" cy="-7" r="4.500"/><circle class="in" cx="4" cy="-8" r="4.500"/><circle class="dot" cx="5" cy="-.5" r="1.400"/><circle class="dot" cx="13.500" cy="4" r="1.600"/><path class="ink thin" d="M-9 5c-5 2-6-3-9-1"/>',
    cat: '<path class="in" d="M-10-1-9-12l6 4.500h6L9-12l1 11c0 13-20 13-20 0Z"/><path class="ink" d="M-6 0q2-2 4 0M2 0q2-2 4 0M-2 4.500q2 2 4 0"/><path class="ink thin" d="M-15 2l5 .5M-15 6l5-1M15 2l-5 .5M15 6l-5-1"/>',
    snail: '<path class="in" d="M-14 9c8-1 14-2 18-2 2-3 2-8 3-11 3 0 5 2 5 6 0 6-4 9-11 9h-13c-3 0-4-2-2-2Z"/><circle class="in shell" cx="-3" cy="-1" r="8"/><path class="ink" d="M-3-1c2-2 5 0 4 3s-6 3-7-1 3-8 7-6M8-4l-1-5M11-3l2-5"/>',
    frog: '<path class="in green" d="M-13 6c0-9 5-12 13-12S13-3 13 6c-4 5-22 5-26 0Z"/><circle class="in green" cx="-7" cy="-7" r="4.500"/><circle class="in green" cx="7" cy="-7" r="4.500"/><circle class="dot" cx="-7" cy="-7" r="1.700"/><circle class="dot" cx="7" cy="-7" r="1.700"/><path class="ink" d="M-7 3c4 3.500 10 3.500 14 0"/>',
    bird: '<path class="in brown" d="M-15 5c4 9 26 9 30 0Z"/><path class="ink thin" d="M-11 8l5-3M-3 10l5-5M5 9.500l5-4"/><path class="in" d="M-8 5c-2-9 3-14 9-13 5 0 7 4 7 7l5 1.500-5 2c-1 2-2 2.500-3 2.500Z"/><circle class="dot" cx="3" cy="-3" r="1.500"/>',
    mole: '<path class="in brown" d="M-16 11c2-7 8-8 16-8s14 1 16 8Z"/><path class="in dark" d="M-9 4c-1-11 3-15 9-15s10 4 9 15Z"/><ellipse class="in pink" cx="0" cy="-3" rx="3.600" ry="2.600"/><path class="lightline" d="M-4.500-7h2M2.500-7h2"/><path class="in pink" d="M-13 5c2-3 6-2 6 1M13 5c-2-3-6-2-6 1"/>',
    zzz: '<path class="z" d="M-12-2h8l-8 9h8M-2-10h7l-7 8h7M8-15h5l-5 6h5"/>', turn: '<path class="z" d="M-11-5H9l-5-5M11 5H-9l5 5"/>', gab: '<path class="in" d="M-14-9c0-5 28-5 28 0v9c0 5-14 5-18 5l-6 6 1-6c-4-1-5-2-5-5Z"/><path class="ink" d="M-8-5h16M-8 0h10"/>'
  };

  /* ---------- layers of the map; all in per cent, so that the run can draw them without knowing the box ---------- */
  const at = (x, y, w) => `left:calc(${f1(x)}% - var(--${w || 'u'})/2);top:calc(${f1(y)}% - var(--${w || 'u'})/2)`;
  function path(d, [a, b]) {
    const [x, y] = d.n[a], [X, Y] = d.n[b];
    if (d.song && d.n[a][2] === 'p') {      // the box is the joint: every line leaves it on its own and stays alone all the way, so that nobody sees a fork below a broken part that still holds. Of two that go to one side the outer one turns first
      const own = d.e.filter(e => e[0] === a).map(e => e[1]).sort((p, q) => d.n[p][0] - d.n[q][0]), X0 = q => d.n[q][0] - x, row = 100 / d.size[1], cell = 100 / d.size[0], k = own.indexOf(b), flat = own.length < 3 && own.some(q => Math.abs(X0(q)) < 0.5);
      const from = x + (own.length < 2 || Math.abs(X - x) < 0.5 && flat ? 0 : flat ? Math.sign(X - x) * 0.2 : (k / (own.length - 1) - 0.5) * 0.4) * cell; if (Math.abs(from - X) < 0.5) return `M${f1(X)} ${f1(y)}V${f1(Y)}`;
      const side = own.filter(q => X0(q) * (X - x) > 0), turn = X < x ? side.indexOf(b) : side.length - 1 - side.indexOf(b), h = y + row * (side.length < 2 ? 0.5 : 0.42 + 0.16 * turn / (side.length - 1)); return `M${f1(from)} ${f1(y)}V${f1(h)}H${f1(X)}V${f1(Y)}`;
    }
    if (d.route !== 'bus' || x === X || y === Y) return `M${f1(x)} ${f1(y)}L${f1(X)} ${f1(Y)}`;
    const h = y + (100 / d.size[1]) * (d.n[a][2] === 's' ? 0.45 : 0.5); return `M${f1(x)} ${f1(y)}V${f1(h)}H${f1(X)}V${f1(Y)}`;
  }
  /** The lines. on: null before the answer, or per line whether it carries something. fell: lines that lost it just now. An open line is a pipe: an edge, and what is in it. */
  function wires(d, on, fell) {
    const flip = d.net === 'flip', cls = (e, k) => `${d.net === 'two' ? 't' + d.side[e[2]] + ' ' : ''}${on ? on[k] ? 'go' : flip ? 'wet' : 'off' : ''}`, p = (k, c) => `<path class="${c}" d="${path(d, d.e[k])}"/>`, l = d.e.map((e, k) => k), open = l.filter(k => !on || on[k] || flip);      // flip: every line carries something, the right news or the opposite
    return `<svg class="fault-wires" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${l.filter(k => on && !on[k] && !flip).map(k => p(k, cls(d.e[k], k) + (fell && fell[k] ? ' fell' : ''))).join('')}${open.map(k => p(k, 'rim ' + cls(d.e[k], k))).join('')}${open.map(k => p(k, 'in ' + cls(d.e[k], k))).join('')}</svg>`;
  }
  const person = k => `<path class="in shirt" d="M-14 19c0-12 5-16 14-16s14 4 14 16Z"/><circle class="in" cx="0" cy="-6" r="8"/>${hair(k, -6)}<path class="ink" d="M-2.800-5v.8M2.800-5v.8M-2-1h4"/>`;
  const SHAPE = { house: '<rect class="in" x="-18" y="-16" width="36" height="32" rx="7"/>', garden: '<path class="ink" d="M0-12v-6M-7-18.500H7"/><circle class="in" cy="1.500" r="15.500"/>', kitchen: '<path class="ink" d="M-18-3h-2M18-3h2"/><path class="in" d="M-17-11h34v18c0 7-4 9-9 9H-8c-5 0-9-2-9-9Z"/><path class="ink" d="M-19-11h38"/>', street: '<circle class="in" r="17"/><circle class="ink thin" r="13.500"/>' };
  /* a switch: its button is up and it says on, or down and it says off */
  const LEVER = off => `<rect class="in ${off ? 'shut' : ''}" x="-18" y="-17" width="36" height="34" rx="7"/><path class="ink" d="M-18 3h36"/><text class="onoff${off ? ' shut' : ''}" x="0" y="13.500">${off ? 'off' : 'on'}</text>`;
  SHAPE.village = SHAPE.night = SHAPE.songs = SHAPE.house; SHAPE.cups = SHAPE.garden; const shape = (d, i) => FOLK(d) ? person(i * 3 + d.beast) : d.off ? LEVER(d.off.includes(i)) : SHAPE[d.set];
  /** The parts. s: { pick: [chosen], broke: mask (crossed out), fresh: [new ones], swap: [a, b], who: [beasts shown], knows, days } */
  function parts(d, s) {
    const N = net(d), spot = N.P.map((_, i) => i); if (s.swap) { const [a, b] = s.swap; spot[a] = b; spot[b] = a; }
    return N.P.map((_, i) => {
      const [x, y] = d.n[N.P[spot[i]]], on = s.pick && s.pick.includes('p' + i), gone = s.broke >> i & 1, fresh = s.fresh && s.fresh.includes(i), who = s.who && s.who.includes(i), kind = FOLK(d) ? ' body' : '';
      const state = d.net === 'days' ? (s.knows !== undefined ? s.knows >> i & 1 : d.seen[i]) : 0;
      const inner = svg(shape(d, i) + (gone && !who ? '<path class="crack" d="M-15-13 15 13M15-13-15 13"/>' : ''), 'fault-pic') + `<b>${i + 1}</b>` + (who ? `<span class="fault-who">${svg(HEAD[beast(d, s.who.indexOf(i))[0]])}</span>` : '') + (fresh ? '<em class="fault-new">new</em>' : d.star === i ? '<em class="fault-new star">new</em>' : '') + (d.net === 'days' && !who ? `<span class="fault-talk ${state ? 'yes' : 'not'}">${state ? '!' : ''}</span>` : '') + (s.marks && s.marks[i] ? sign(s.marks[i]) : '');
      const cls = `fault-p${kind}${d.off && d.off.includes(i) ? ' shut' : ''}${on ? ' on' : ''}${gone ? ' gone' : ''}${fresh ? ' fresh' : ''}${d.net === 'days' ? state ? ' yes' : ' not' : ''}`, say = `${FOLK(d) ? 'Person' : d.set === 'street' ? 'Place' : d.off ? 'Switch' : 'Part'} ${i + 1}${d.off ? d.off.includes(i) ? ', off' : ', on' : ''}${d.star === i ? ', new' : ''}${d.net === 'days' ? d.seen[i] ? ', knows' : ', doesn’t know' : ''}${on ? ', chosen' : ''}`;
      return d.ask === 'look' ? `<div class="${cls}" data-at="p${i}" data-k="p${i}" style="${at(x, y)}">${inner}</div>` : `<button class="${cls}" data-do="p${i}" data-at="p${i}" data-k="p${i}" aria-pressed="${!!on}" aria-label="${say}" style="${at(x, y)}">${inner}</button>`;
    }).join('');
  }
  /** What stands in a window: its picture, its letter and, after the answer, a sign. In `look` it can show both stories, one in each half. */
  function win(d, i, o) {
    o = o || {}; const icon = ICON[d.set] || ICON.house, x = o.x === undefined ? d.seen[i] : o.x, t = d.side && d.side[d.n[net(d).W[i]][3]];
    const pic = o.two ? `<span class="fault-two">${o.two.map((v, k) => v === null ? '<i></i>' : svg(icon(v, t, i + d.beast), 'h' + k)).join('')}</span>` : svg(d.phone ? PHONE(d.phone[i]) : d.song ? ICON.songs(d.song[i]) : icon(x, t, i + d.beast));
    return pic + (d.cups && x === 1 && (o.get || d.seen[i] === 1) ? `<span class="fault-cup"><svg viewBox="0 0 12 12" aria-hidden="true"><path d="M1.500 2h7l-.700 8.500h-5.600ZM8.500 4c4-.5 3 4.500-.4 4"/></svg>${o.get || d.get}</span>` : '') + (!o.two && (d.set === 'news' || (x === 2 && !d.phone && !d.cups)) ? `<span class="fault-talk ${x === 1 ? 'yes' : x === 0 ? 'not' : 'ask'}">${x === 1 ? '!' : x === 2 && d.set === 'news' ? '…' : '?'}</span>` : '') + `<b>${LET(i)}</b>` + (o.sign ? sign(o.sign) : '');
  }
  const wins = (d, w) => net(d).W.map((k, i) => {
    const [x, y] = d.n[k], pos = at(x, y, 'w'), on = w && w.set.includes('w' + i), inner = win(d, i), say = `${S(d).w || (d.set === 'street' ? ['Flower', 'Window', 'Phone'][d.side[d.n[k][3]]] : 'Person')} ${LET(i)}`;
    return d.ask === 'look' && d.seen[i] === 2 ? `<button class="fault-w${on ? ' on' : ''}" data-do="w${i}" data-at="w${i}" aria-pressed="${!!on}" aria-label="${say}, ${d.set === 'news' ? 'not asked yet' : 'curtain drawn'}${on ? ', chosen' : ''}" style="${pos}">${inner}</button>` : `<div class="fault-w" data-at="w${i}" style="${pos}">${inner}</div>`;
  }).join('');
  /* In a try a person is small: there the bubble is part of the picture. */
  const TALK = x => `<g class="say ${x ? 'yes' : 'not'}" transform="translate(16.500 -11)"><path class="in" d="M-7.500 8V0a7.500 7.500 0 1 1 7.500 8Z"/><path class="ink" d="${x ? 'M0-3.600v4M0 3.800v.1' : 'M-2.400-2.200c0-3.400 5-3 4.800 0C2.200 0 0-.300 0 1.500M0 4.200v.1'}"/></g>`;
  const cell = (d, x, s, i) => svg((ICON[d.set] || ICON.house)(x, d.side && d.side[d.n[net(d).W[i]][3]], i + d.beast) + (d.set === 'news' ? TALK(x) : '')) + (s ? sign(s) : '');
  const label = t => t.x ? `<i>${t.x[0] + 1}</i>⇄<i>${t.x[1] + 1}</i>` : t.f.map(i => `<i>${i + 1}</i>`).join('');      // the parts of a try
  const tape = d => d.tries.map((t, k) => `<div class="fault-lab">${label(t)}</div><div class="fault-row">${net(d).W.map((q, i) => `<span class="fault-c" data-at="r${k}.${i}" style="left:calc(${f1(d.n[q][0])}% - var(--t)/2)">${cell(d, t.seen[i], null, i)}</span>`).join('')}</div>`).join('');
  /** The house, the ground, the streets behind the lines. */
  function back(d) {
    const T = d.size[1], roof = f1(100 / T * 0.78), g = p => `<svg class="fault-back" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${p}</svg>`;
    if (HOME(d)) return g(d.shape === 'floors' ? `<path class="wall" d="M.8 ${roof}V2H25V${roof}H99.200V99.600H.8Z"/>` + Array.from({ length: Math.round(T) - 1 }, (_, i) => `<path class="floor" d="M1 ${f1((i + 1.65) * 100 / T)}H99"/>`).join('') : `<path class="wall" d="M.6 99.600V${roof}L50 .6 99.400 ${roof}V99.600Z"/><path class="eave" d="M-1.500 ${f1(roof * 1.05)}L50 .6 101.500 ${f1(roof * 1.05)}"/>`);
    if (SOIL(d)) return g(`<path class="soil" d="M0 ${f1(100 - 100 / T * 0.34)}C20 ${f1(100 - 100 / T * 0.42)} 40 ${f1(100 - 100 / T * 0.28)} 60 ${f1(100 - 100 / T * 0.36)}S90 ${f1(100 - 100 / T * 0.3)} 100 ${f1(100 - 100 / T * 0.38)}V100H0Z"/>`);
    return '';
  }
  const sources = d => net(d).S.map(i => `<div class="fault-s" style="${at(d.n[i][0], d.n[i][1], 's')}">${svg(d.net === 'two' ? SOURCE[['garden', 'house', 'phone'][d.side[d.n[i][3]]]] : SOURCE[d.set === 'cups' ? 'garden' : d.set] || SOURCE.house)}</div>`).join('') + d.n.map((p, i) => p[2] === 'j' ? `<i class="fault-j" style="left:calc(${p[0]}% - 4px);top:calc(${p[1]}% - 4px)"></i>` : '').join('');
  function plate(item, w, box) {
    const d = item.data, [C, R] = d.size, tries = d.tries.length, side = tries ? LABEL : 0, high = Math.round(TR.clamp((box.h - R * 50) / Math.max(1, tries), TRY, 36)), foot = tries ? tries * high + 6 : 0;
    const W = Math.max(C * (C > 5 && tries ? 36 : COL), Math.min(box.w - side, C * (C < 4 ? 104 : 82))), H = Math.max(R * (tries ? 42 : ROW), Math.min(box.h - foot, R * 84, W * 1.5)), cw = W / C, ch = H / R, u = Math.max(36, Math.min(54, Math.round(Math.min(cw * 0.8, ch * 0.62)))), v = Math.max(36, Math.min(60, Math.round(Math.min(cw * 0.92, ch * 0.72))));
    return `<div class="fault-board ${d.set} ${d.shape}" style="--u:${u}px;--w:${v}px;--t:${high}px;--s:${Math.round(u * 0.86)}px;width:${Math.round(W + side)}px;margin:0 ${Math.min(0, Math.floor((box.w - W - side) / 2))}px;height:${Math.round(H + foot)}px;grid-template:${Math.round(H)}px${` ${high}px`.repeat(tries)}/${side}px ${Math.round(W)}px">`
      + (tries ? `<div class="fault-first"><span class="fault-lab" data-at="when">at first</span><span>${d.tries[0].x ? 'swapped' : 'new part'}</span></div>` : '<div></div>')
      + `<div class="fault-map">${back(d)}<div class="fault-l" data-at="wires">${wires(d)}</div>${sources(d)}<div class="fault-l" data-at="parts">${parts(d, { pick: w.set })}</div>${d.net === 'days' ? '' : wins(d, w)}</div>${tape(d)}</div>`;
  }
  const fixer = (d, words, mood) => `<span class="fault-face">${d.voice ? TR.cases.voice(!mood ? 'sure' : d.right ? 'proud' : 'sunk') : TR.truth.person({ hair: 'crop', col: 1, has: ['hat'] }, mood || null, true)}</span><p>${words}</p>`;
  /** After a miss the old choice stays. As long as something of it is still chosen, the fixer says so and how to take it back: two marked parts would look like one new answer. */
  const still = w => { const l = (w.old || []).filter(x => w.set.includes(x)).map(x => +x.slice(1) + 1).sort(); return !l.length ? '' : l.length > 1 ? `${list(l)} are still chosen. Tap one again to take it back.` : `${l[0]} is still chosen. Tap it again to take it back.`; };
  const tools = (item, w) => `<div class="fault-tools" data-at="fixer">${fixer(item.data, w && still(w) || item.data.voice || item.data.rule)}</div>`;

  /* ---------- the run: the dark (or the news) spreads from the player's cause and is held against every window ---------- */
  /** Frames for cause m. The last one has ok: false if something that can be seen says no. bad: { at, say } then. */
  function trace(d, m) {
    if (d.net === 'days') return days(d, m); if (d.off || d.candle) return held(d, m); if (d.song) return joined(d, m); if (d.cups) return poured(d, m);
    const N = net(d), G = N.spread(m), all = N.flow(0), c = clue(d), o = [], done = new Set(), pick = bits(m).map(i => 'p' + i), step = (id, show, ok, t) => o.push({ at: id, show, ok, t });
    const look = (i, x, t) => { done.add(i); const ok = c[i] === 2 || c[i] === x; step('w' + i, win(d, i, { sign: c[i] === 2 ? null : ok ? 'ok' : 'no' }), ok, t); return ok; };
    for (let k = 0; k <= G.last; k++) {
      const hit = N.W.map((w, i) => i).filter(i => G.far[N.W[i]] === k), no = hit.find(i => c[i] === 1), end = no === undefined ? k : 99;      // where it stops, the whole consequence is shown
      step('wires', wires(d, all.edge.map((x, e) => x && !(G.edge[e] > 0 && G.edge[e] <= end)), all.edge.map((x, e) => x && k > 0 && G.edge[e] >= k && G.edge[e] <= end)), true, 'k' + k);
      if (!k) step('parts', parts(d, { broke: m, pick }), true, 'k0');
      for (const i of hit) if (!look(i, 0, 'k' + k)) return { steps: o, bad: { at: 'w' + i, say: S(d).lose(nameW(d, i), bits(m).map(nameP)), w: i } };
    }
    for (let i = 0; i < N.W.length; i++) if (!done.has(i) && !look(i, N.dark(m) >> i & 1 ? 0 : 1, 'rest')) return { steps: o, bad: { at: 'w' + i, say: S(d).keep(nameW(d, i), bits(m).map(nameP)), w: i } };
    /* The tries: the map changes to what was seen then, the same signs stand in the map and in the row. */
    for (let k = 0; k < d.tries.length; k++) {
      const t = d.tries[k], left = after(t, m), F = N.flow(left), dark = N.dark(left), id = 'try' + k, V = S(d), x = N.W.map((_, i) => dark >> i & 1 ? 0 : 1), no = x.findIndex((v, i) => v !== t.seen[i]);
      step('parts', parts(d, t.x ? { broke: m, pick, swap: t.x } : { broke: left, pick, fresh: t.f }), true, id); step('wires', wires(d, F.edge), true, id); step('when', label(t), true, id);
      const mark = i => { const s = no < 0 || i < no ? 'ok' : i === no ? 'no' : null, ok = s !== 'no'; step(`r${k}.${i}`, cell(d, t.seen[i], s, i), ok, id); step('w' + i, win(d, i, { x: t.seen[i], sign: s }), ok, id); };
      N.W.forEach((_, i) => { if (i !== no) mark(i); }); if (no < 0) continue; mark(no);
      const was = t.seen[no] ? V.had[0] : clue(d)[no] ? V.had[2] : V.had[1];
      return { steps: o, bad: { at: 'w' + no, row: k, say: `With ${list((t.x || t.f).map(nameP))} ${t.x ? 'swapped' : 'new'}, ${nameW(d, no)} ${was}. ${NEWS(d) ? `With this answer ${nameW(d, no)}` : 'Here it'} ${V.here[2 * x[no] + (clue(d)[no] ? 1 : 0)]}.`, w: no } };
    }
    return { steps: o, bad: null };
  }
  /** With switches, or with a candle in one window: first everything as it is shown, then as it would be with this answer; every window is held against that, in reading order. */
  function held(d, m) {
    const N = net(d), F = N.flow(m), dark = N.dark(m), o = [], pick = bits(m).map(i => 'p' + i); let candle = -1;
    if (d.off) o.push({ at: 'wires', show: wires(d, N.flow(0).edge), ok: true, t: 'as' });
    o.push({ at: 'parts', show: parts(d, { broke: m, pick }), ok: true, t: 'k0' }, { at: 'wires', show: wires(d, F.edge, F.edge.map((x, k) => !x && N.flow(0).edge[k])), ok: true, t: 'k0' });
    for (let i = 0; i < N.W.length; i++) {
      const now = dark >> i & 1 ? 0 : 1, lone = !!d.candle && !now && d.seen[i] === 1 && candle < 0, ok = now === d.seen[i] || lone; if (lone) candle = i;
      o.push({ at: 'w' + i, show: win(d, i, { x: lone ? 3 : undefined, sign: ok ? 'ok' : 'no' }), ok, t: 'w' + i });
      if (!ok) return { steps: o, bad: { at: 'w' + i, say: now ? S(d).keep(nameW(d, i), bits(m).map(nameP)) : S(d).lose(nameW(d, i)), w: i } };
    }
    if (d.candle && candle < 0) { const i = d.seen.indexOf(1); o.push({ at: 'w' + i, show: win(d, i, { sign: 'no' }), ok: false, t: 'end' }); return { steps: o, bad: { at: 'w' + i, say: 'Then every lit window has power. But one only has a candle.', w: i } }; }
    return { steps: o, bad: null };
  }
  /** Songs: the parts break, and every window is held against those before it: the same song and still joined, or another song and cut off. */
  function joined(d, m) {
    const N = net(d), l = N.isles(m), out = new Set(bits(m).map(i => N.P[i])), o = [{ at: 'parts', show: parts(d, { broke: m, pick: bits(m).map(i => 'p' + i) }), ok: true, t: 'k0' }, { at: 'wires', show: wires(d, d.e.map(([a, b]) => !out.has(a) && !out.has(b)), d.e.map(([a, b]) => out.has(a) || out.has(b))), ok: true, t: 'k0' }];
    for (let j = 0; j < N.W.length; j++) {
      const i = d.song.findIndex((x, q) => q < j && (x === d.song[j]) !== (l[q] === l[j])); if (i < 0) { o.push({ at: 'w' + j, show: win(d, j, { sign: 'ok' }), ok: true, t: 'w' + j }); continue; }
      o.push({ at: 'w' + i, show: win(d, i, { sign: 'no' }), ok: true, t: 'w' + j }, { at: 'w' + j, show: win(d, j, { sign: 'no' }), ok: false, t: 'w' + j });
      return { steps: o, bad: { at: 'w' + j, say: d.song[i] === d.song[j] ? `Then ${LET(i)} and ${LET(j)} are no longer joined. But they hear the same song.` : `Then ${LET(i)} and ${LET(j)} are still joined. But they hear different songs.`, w: j } };
    }
    return { steps: o, bad: null };
  }
  /** Cups: the parts are blocked, the flowers one knows are looked at, then it is counted how many still get water, and with that how much each of them gets. */
  function poured(d, m) {
    const N = net(d), F = N.flow(m), dry = N.dark(m), k = N.W.length - bits(dry).length, o = [{ at: 'parts', show: parts(d, { broke: m, pick: bits(m).map(i => 'p' + i) }), ok: true, t: 'k0' }, { at: 'wires', show: wires(d, F.edge, F.edge.map(x => !x)), ok: true, t: 'k0' }];
    for (let i = 0; i < N.W.length; i++) {
      if (d.seen[i] === 2) continue; const now = dry >> i & 1 ? 0 : 1, ok = now === d.seen[i]; o.push({ at: 'w' + i, show: win(d, i, { sign: ok ? 'ok' : 'no' }), ok, t: 'w' + i });
      if (!ok) return { steps: o, bad: { at: 'w' + i, say: now ? S(d).keep(nameW(d, i), bits(m).map(nameP)) : S(d).lose(nameW(d, i)), w: i } };
    }
    const right = k * d.get === d.cups, a = d.seen.indexOf(1); for (let i = 0; i < N.W.length; i++) if (d.seen[i] === 2) o.push({ at: 'w' + i, show: win(d, i, { x: dry >> i & 1 ? 0 : 1, get: right ? d.get : 0 }), ok: true, t: 'all' });
    if (right) return { steps: o, bad: null }; o.push({ at: 'w' + a, show: win(d, a, { sign: 'no' }), ok: false, t: 'end' });
    return { steps: o, bad: { at: 'w' + a, say: `Then ${NUM[k]} flowers get water, and ${LET(a)} gets ${k * d.get > d.cups ? 'less' : 'more'} than ${d.get} cups.`, w: a } };
  }
  function days(d, m) {
    const N = net(d), o = [], n = N.P.length, marks = {}, pick = bits(m).map(i => 'p' + i); let before = 0;
    for (let k = 0; k <= d.days; k++) {
      const now = N.know(m, k), fresh = now & ~before, wrong = bits(fresh).find(q => !d.seen[q]); before = now;
      for (const q of bits(fresh)) if (wrong === undefined || q <= wrong) marks[q] = d.seen[q] ? 'ok' : 'no';
      const lines = d.e.map(([a, b]) => { const A = N.P.indexOf(a), B = N.P.indexOf(b); return !!(now >> A & 1 && now >> B & 1 && k); });
      o.push({ at: 'wires', show: wires(d, lines), ok: true, t: 'd' + k }, { at: 'parts', show: parts(d, { pick, marks }), ok: true, t: 'd' + k });
      if (wrong !== undefined) { o.push({ at: 'p' + wrong, ok: false, t: 'd' + k }); return { steps: o, bad: { at: 'p' + wrong, say: S(d).lose(nameP(wrong)), w: wrong } }; }
    }
    for (let q = 0; q < n; q++) if (d.seen[q] && !(before >> q & 1)) { marks[q] = 'no'; o.push({ at: 'parts', show: parts(d, { pick, marks }), ok: true, t: 'rest' }, { at: 'p' + q, ok: false, t: 'rest' }); return { steps: o, bad: { at: 'p' + q, say: S(d).keep(nameP(q)), w: q } }; }
    for (let q = 0; q < n; q++) if (!marks[q]) marks[q] = 'ok'; o.push({ at: 'parts', show: parts(d, { pick, marks }), ok: true, t: 'rest' });
    return { steps: o, bad: null };
  }
  const word = (d, x) => S(d)[x ? 'on' : 'off'], up = s => s[0].toUpperCase() + s.slice(1);
  /** Both stories one after the other, at the curtain that was chosen. */
  function both(d, i) {
    const N = net(d), l = stories(d), o = [], x = l.map(m => N.dark(m) >> i & 1 ? 0 : 1);
    l.forEach((m, k) => { const t = 's' + k; o.push({ at: 'parts', show: parts(d, { broke: m }), ok: true, t }, { at: 'wires', show: wires(d, N.flow(m).edge), ok: true, t }, { at: 'w' + i, show: win(d, i, { two: k ? x : [x[0], null] }), ok: true, t }); });
    return { l, x, steps: o };
  }
  const NEWS = d => d.set === 'news';
  /** What the two stories say about this curtain. */
  function tale(d, i, l, x) {
    const [a, b] = l.map(pair), w = LET(i), long = bits(l[0]).length > 1;
    if (x[0] === x[1]) return `${NEWS(d) ? `${up(w)} ${x[0] ? 'knows' : 'can’t know'}` : up(word(d, x[0]))} in both stories. That tells you nothing.`;
    if (NEWS(d)) return `With ${a} asleep ${w} ${x[0] ? 'knows' : 'can’t know'}, with ${b} ${x[1] ? 'yes' : 'not'}.${long ? '' : ` ${up(w)} ${x[d.real] ? 'knows' : 'doesn’t'}.`}`;
    return `${up(word(d, x[0]))} with ${a}, ${word(d, x[1])} with ${b}. It is ${word(d, x[d.real])}.`;
  }
  /** Who did it. After the tries the map goes back to the first picture. */
  function reveal(d, m, t) { const l = bits(m), N = net(d), first = d.tries.length ? [{ at: 'wires', show: wires(d, N.flow(m).edge), ok: true, t }, { at: 'when', show: 'at first', ok: true, t }].concat(N.W.map((_, i) => ({ at: 'w' + i, show: win(d, i, { sign: 'ok' }), ok: true, t }))) : []; return [...first, { at: 'parts', show: parts(d, { broke: m, who: l }), ok: true, t }, { at: 'fixer', show: fixer(d, d.voice ? VOICE[d.right ? 1 : 0][d.beast % 3](d.star + 1) : beast(d)[2], 'T'), ok: true, t }]; }
  function found(d, m) { const l = bits(m), a = beast(d, 0), b = beast(d, 1); if (d.candle) return `A candle in ${LET(candles(d, m)[0])}, broken: ${pair(m)}. ${S(d).right}`; if (d.cups) return `${up(pair(m))} blocked: ${NUM[d.cups / d.get]} flowers get ${d.get} cups each.`; return NEWS(d) || d.net === 'flip' ? `${up(list(l.map(nameP)))} ${NEWS(d) ? 'slept' : 'misheard'}. ${S(d).right}` : (l.length === 1 ? `${a[1]} in ${l[0] + 1}. ` : l.length === 2 ? `${a[1]} in ${l[0] + 1}, ${b[1].toLowerCase()} in ${l[1] + 1}. ` : `${pair(m)}: found. `) + S(d).right; }

  const start = () => ({ set: [] });
  const judge = (item, a) => ({ right: Array.isArray(a) && TR.same(a.slice().sort(), item.answer) });
  const asMask = a => mask(a.map(x => +x.slice(1)));
  function run(item, a) {
    const d = item.data, right = judge(item, a).right;
    if (d.ask === 'look') {
      const i = +a[0].slice(1), { l, x, steps } = both(d, i), now = x[d.real], say = tale(d, i, l, x);
      if (!right) { steps.push({ at: 'w' + i, show: win(d, i, { two: x, sign: 'no' }), ok: false, t: 'end' }); return { end: 'breaks', say, steps }; }
      steps.push({ at: 'w' + i, show: win(d, i, { two: x, sign: 'ok' }), ok: true, t: 'eq' }, { at: 'w' + i, show: win(d, i, { x: now }), ok: true, t: 'end' }, { at: 'wires', show: wires(d, net(d).flow(l[d.real]).edge), ok: true, t: 'end' }, ...reveal(d, l[d.real], 'end'));
      return { end: 'right', say, steps };
    }
    const m = asMask(a), T = trace(d, m);
    const work = d.ask === 'broke' ? { set: a.slice(), old: a.slice() } : undefined; if (T.bad) return { end: 'breaks', say: T.bad.say, steps: T.steps, work };
    if (!right) { const k = bits(m).find(i => !item.answer.includes('p' + i)); T.steps.push({ at: 'p' + k, ok: false, t: 'more' }); return { end: 'breaks', say: `Everything fits. But ${NUM[item.answer.length]} ${item.answer.length === 1 ? 'alone is' : 'are'} enough.`, steps: T.steps, work }; }
    return { end: 'right', say: d.net === 'days' ? `${a.length > 1 ? 'Numbers' : 'Number'} ${pair(m)} began. ${S(d).right}` : found(d, m), steps: T.steps.concat(reveal(d, m, 'end')) };
  }
  function tell(item) { const r = run(item, item.answer); return { say: item.data.why, steps: r.steps, work: { set: item.answer.slice() } }; }
  function refuted(item, a) {
    const d = item.data; if (!Array.isArray(a) || !a.length || judge(item, a).right) return null;
    if (d.ask === 'look') return { at: a[0] };
    const b = trace(d, asMask(a)).bad; return b ? { at: b.at } : null;
  }
  /** Everything on the screen for somebody who doesn't see it: with these words and the question alone the puzzle can be solved (a test does). */
  function words(item, w) {
    const d = item.data, N = net(d), V = S(d), people = FOLK(d), J = d.n.map((p, i) => i).filter(i => d.n[i][2] === 'j' || d.n[i][2] === 'c'), end = i => LET(N.W.indexOf(i));
    const nm = i => { const k = d.n[i][2]; return k === 'p' ? `${people ? 'person' : d.set === 'street' ? 'place' : d.off ? 'switch' : 'part'} ${N.P.indexOf(i) + 1}` : k === 'w' ? `${V.one === 'place' ? ['flower', 'window', 'phone'][d.side[d.n[i][3]]] : V.one} ${end(i)}` : k === 's' ? 'the source' : `joint ${J.indexOf(i) + 1}`; };
    const sound = ['the note song', 'the star song', 'the heart song', 'the moon song', 'the drop song', 'the flash song'], state = (x, i) => d.song ? 'hears ' + sound[d.song[i]] : d.cups ? ['dry', `fresh, gets ${d.get} cups`, 'not looked at yet'][x] : d.phone ? ['did not call', 'called', 'has no phone'][d.phone[i]] : NEWS(d) ? ['never heard the news', 'knows the news', 'was not asked yet'][x] : d.net === 'flip' ? ['heard rain', 'heard sun'][x] : d.set === 'street' ? ['cut off', 'fine'][x] : [V.off, V.on, 'behind a curtain'][x];
    const way = t => { const l = []; let at = N.S.find(i => d.n[i][3] === t), from = -1; while (at !== undefined) { l.push(at); const x = N.near[at].find(([b, , q]) => q === t && b !== from); from = at; at = x && x[0]; } return `${['water', 'light', 'the phone line'][d.side[t]]} runs through ${list(l.slice(1, -1).map(nm))} to ${nm(l[l.length - 1])}`; };      // in `two` every line is told on its own
    const lines = d.net === 'two' ? d.side.map((_, t) => way(t)).join('; ') : d.net === 'days' || d.shape === 'ring' ? d.e.map(([a, b]) => `${nm(a)} and ${nm(b)}`).join('; ') : d.n.map((p, i) => { const to = d.e.filter(e => e[0] === i).map(e => nm(e[1])); return to.length ? `from ${nm(i)} to ${list(to)}` : ''; }).filter(Boolean).join('; ');
    return `${d.voice ? d.voice + ' ' : ''}${d.rule} Lines: ${lines}. ` + (d.net === 'days' ? `These know: ${list(d.seen.map((x, i) => x ? nameP(i) : null).filter(Boolean))}.` : (d.off ? `Off: ${list(d.off.map(nameP))}, all others are on. ` : '') + d.seen.map((x, i) => `${LET(i)}: ${state(x, i)}`).join(', ') + '.') + d.tries.map((t, k) => ` Try ${k + 1}, ${t.x ? `${t.x[0] + 1} and ${t.x[1] + 1} changed places` : `new ${list(t.f.map(nameP))}`}: ${t.seen.map((x, i) => `${LET(i)} ${state(x, i)}`).join(', ')}.`).join('') + (w.set.length ? ` You chose ${list(w.set.map(x => x[0] === 'p' ? nameP(+x.slice(1)) : LET(+x.slice(1))))}.` : '');
  }
  function thumb(item, b) {
    const d = item.data, N = net(d), m = d.ask === 'look' ? stories(d)[d.real] : asMask(item.answer), out = new Set(bits(m).map(i => N.P[i])), h = b.h - 6, w = Math.min(b.w - 6, h * 1.7), X = x => f1((b.w - w) / 2 + x * w / 100), Y = y => f1(3 + y * h / 100), on = d.net === 'days' ? d.e.map(() => true) : d.song ? d.e.map(([p, q]) => !out.has(p) && !out.has(q)) : N.flow(m).edge, dark = d.net === 'days' || d.song ? 0 : N.dark(m);
    const line = (e, k) => { const [x, y] = d.n[e[0]], [q, z] = d.n[e[1]]; return `<path class="fault-tl${on[k] ? ' go' : ''}" d="M${X(x)} ${Y(y)}L${X(q)} ${Y(z)}"/>`; };
    return `<svg viewBox="0 0 ${b.w} ${b.h}" width="${b.w}" height="${b.h}" class="fault-thumb">${d.e.map(line).join('')}${N.P.map((q, i) => `<circle class="fault-tp${m >> i & 1 ? ' gone' : ''}" cx="${X(d.n[q][0])}" cy="${Y(d.n[q][1])}" r="${m >> i & 1 ? 6 : 4}"/>`).join('')}${N.W.map((q, i) => `<rect class="fault-tw${dark >> i & 1 ? '' : ' light'}" x="${X(d.n[q][0]) - 4}" y="${Y(d.n[q][1]) - 4}" width="8" height="8" rx="1.500"/>`).join('')}</svg>`;
  }

  TR.place({
    id: 'fault', name: 'What broke?', version: 1,
    how: 'Tap the parts that you think are broken; tap again to take one back. “Check” breaks them and holds that against every window. Sometimes the question is which curtain to open: then tap one curtain.',
    levels: ['One thing broke', 'Behind a lit window', 'One new part', 'Light from two sides', 'Which look tells you?', 'Two stories left'],
    ideas: [], script: {}, SET, net, stories, fits, candles, trace, bits, mask, sets, list, LET, pair, after, clue, known,
    controls: () => null,
    start, plate, tools,
    toolsHeight(item, v) { const n = (item.data.voice || item.data.rule).length, low = v.wide || v.h < 600; return Math.max(low ? 58 : 62, Math.ceil(n / (low ? 31 : 22)) * (low ? 18.6 : 24.2) + 16) + (item.guide ? 6 : 0); },
    tap(item, w, id) {
      if (!/^[pw]\d$/.test(id)) return w; const one = item.data.ask !== 'broke' && !item.data.two;
      const more = w.old ? { old: w.old } : {}; if (w.set.includes(id)) return Object.assign({ set: w.set.filter(x => x !== id) }, more);
      return Object.assign({ set: one ? [id] : w.set.concat(id).sort() }, more);
    },
    main: (item, w) => ({ label: 'Check', ready: item.data.two ? w.set.length === item.data.two : w.set.length > 0, final: true, why: item.data.two ? 'Two people had it first. Tap two.' : item.data.ask === 'look' ? item.data.set === 'news' ? 'Tap somebody you want to ask.' : 'Tap a curtain first.' : item.data.ask === 'start' || FOLK(item.data) ? 'Tap somebody first.' : 'Tap a part first.' }),
    value: (item, w) => w.set.slice(), fill: (item, a) => ({ set: a.slice() }),
    judge, run, tell, refuted, why: item => item.data.why, words, thumb,
    keys(item) { const d = item.data, l = d.ask === 'look' ? d.seen.map((x, i) => x === 2 ? 'w' + i : null).filter(Boolean) : net(d).P.map((_, i) => 'p' + i), k = Object.fromEntries(l.map((x, i) => [i + 1, x])); if (d.ask === 'look') d.seen.forEach((x, i) => { if (x === 2) k[LET(i)] = 'w' + i; }); return k; },
    looks: item => item.data.ask === 'look' ? [] : [{ set: net(item.data).P.map((_, i) => 'p' + i) }]
  });
})();
