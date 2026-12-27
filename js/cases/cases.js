/* Everyday cases in three forms, built as three places: bet, objection, settle. A case is data (data/cases.js); everything it needs to be drawn, played and judged is here.

   TR.cases.add(form, [ case, … ])     a case is one idea of its place:
     id, setting (one of twelve: the map has a stone for each; or one of the four that are kept free of practice, params.case.held_settings: data/cases5.js), pic (a drawing below; without it the drawing of the setting), law: { id, open?, holds, breaks, turned?: { holds, breaks } } or nothing;
     `turned` counts for a claim that stands and for a row marked turned (the cases of the first two builds have their rows in data/lawlines.js)
     names: how many people (A, B, C) · pick: [[keys], [words]] for words that change · rows: [{ w: weight, …numbers, better, impulse }]: one row is drawn
     script: { row, names, words }     the case also has a fixed form for the opening
     hint: one sentence for Show me (at most 16 words) · twins: [ids] of other cases with the same thought, to be kept apart from this one (TR.cases.twins)
     text (at most 32 words together with the claim, words from school), ask, why (≤ 25 words), say (≤ 14, after a right answer). {A} puts something in, {Dish} the same with a capital.
   bet:        opts: [two], best: [how each is named when it was the better bet], better and impulse: 0 or 1, world: { model, p, view, … },
               a row may also have pic, say, why, miss, cap (under the world) and parts of its own, and holds + breaks where the law reads differently in this row (updown);
               world.view 'amounts' shows two amounts: bars: what each stands for, unit, parts: names for the pieces of a sum
               world.view 'field' shows the model `share`; the views of the model `sure` are drawings of TR.caseViews (worlds.js)
               miss: what is said after the other choice ({x} of a hundred). `say` and `why` begin with “… was the better bet.” by themselves; won: other words for it, where nothing is a bet.
   objection:  claim, sink, help, idle: [four or more], stands: how often the claim stands (help takes the place of sink), whyStands
               near: [[fact, what is said when it is chosen], …]: about the same thing as the claim, but nothing against it, whether it stands or falls. One of them and two idle ones are dealt
               (without `near`, as in the first twenty: three idle ones). So the only fact that belongs to the matter is no longer the right one by itself
   settle:     sides: [two explanations], split: [{ q, r: [what the one says, what the other says], say?, why? }], same: [{ q, r }], n: how many checks

   The item also carries `setting` and `caseId`. */
(function () {
  'use strict';
  const TR = globalThis.TR, C = TR.cases = {}, F = 20;
  const LAWS = ['few', 'key', 'never', 'order', 'other', 'back', 'if', 'round', 'silence', 'narrow', 'two', 'many'];
  for (const id of ['bet', 'objection', 'settle']) TR.registry.push({ id, place: id, world: '', region: 'life', kind: 0, role: 'case', laws: LAWS, secs: [32, 55, 92], status: 'live', case: true });
  C.hints = {};      // the sentence of Show me for a story that brings its own; the older ones have theirs in data/helps.js
  C.twins = {};      // stories with the same thought, each with its own list: whoever deals keeps them apart
  C.settings = ['money', 'work', 'health', 'home', 'travel', 'food', 'sport', 'school', 'news', 'repairs', 'friends', 'shopping'];
  const NAMES = ['Ada', 'Bilal', 'Chen', 'Dina', 'Emre', 'Farah', 'Goran', 'Hana', 'Ivan', 'Jin', 'Kofi', 'Leyla', 'Mateo', 'Nia', 'Olek', 'Priya', 'Rosa', 'Samir', 'Tariq', 'Uma', 'Vera', 'Yuki', 'Zeynep'];

  /* ---------- from data to an item ---------- */
  const put = (s, v) => String(s).replace(/\{(\w+)\}/g, (_, k) => { const low = k[0].toLowerCase() + k.slice(1); if (k in v) return v[k]; if (low in v) { const t = String(v[low]); return t[0].toUpperCase() + t.slice(1); } throw new Error('nothing for {' + k + '}'); });
  const heavy = (r, list) => { let x = r() * TR.sum(list.map(o => o.w || 1)); for (const o of list) if ((x -= o.w || 1) < 0) return o; return list[list.length - 1]; };
  function values(r, c, fix) {
    const row = c.rows ? fix && fix.row !== undefined ? c.rows[fix.row] : heavy(r, c.rows) : {}, v = Object.assign({}, row), names = [];
    for (const x of fix && fix.names || r.shuffle(NAMES)) if (names.length < (c.names || 0) && !names.some(y => y[0] === x[0])) names.push(x);
    names.forEach((x, i) => { v['ABC'[i]] = x; });
    for (const [keys, list] of c.pick || []) { const got = fix && fix.words || r.sample(list, keys.length); keys.forEach((k, i) => { v[k] = got[i]; }); }
    return v;
  }
  const BUILD = {
    bet(r, c, v) {
      const flip = r.chance(0.5) ? [1, 0] : [0, 1], pos = side => flip.indexOf(side), seed = r.int(1e6), w = TR.caseWorlds[c.world.model](v.p, seed);
      if (w.better !== v.better || w.tally[v.better] < w.tally[1 - v.better] * 1.25) return null;           // the world must say clearly what the case says
      const won = put(c.best[v.better], v) + ' ' + (c.won || 'was the better bet.'), at = c.world, d = { text: put(c.text, v), opts: flip.map(s => put(c.opts[s], v)), sides: flip, world: { model: at.model, p: v.p, seed, view: at.view, cap: put(v.cap || at.cap, v) }, say: won + ' ' + put(v.say || c.say, v), why: won + ' ' + put(v.why || c.why, v), miss: put(v.miss || c.miss, Object.assign({ x: w.tally[1 - v.better] }, v)) };
      if (at.names) d.world.names = at.names.map(x => put(x, v)); if (at.bars) d.world.bars = at.bars.map(x => put(x, v)); if (at.parts) d.world.parts = v.parts || at.parts;
      for (const k of ['axis', 'range', 'kinds', 'glyph', 'unit', 'flag', 'of', 'bar']) if (at[k]) d.world[k] = k === 'unit' ? put(at[k], v) : k === 'flag' ? [v.p.a[1], v.p.b[1]] : at[k];
      const wrong = v.impulse !== v.better ? pos(v.impulse) : v.turned ? pos(1 - v.better) : null;
      return { part: { data: d, answer: pos(v.better), retry: false, trap: wrong === null ? null : { move: 'else', answer: wrong } }, without: pos(1 - v.better) };
    },
    objection(r, c, v) {
      const stands = r.chance(c.stands || 0), near = c.near ? [r.pick(c.near)] : [], facts = [[stands ? c.help : c.sink, 1]].concat(near.map(x => [x[0], 0, x[1]]), r.sample(c.idle, 3 - near.length).map(x => [x, 0])).sort((a, b) => b[1] - a[1]);
      const order = r.shuffle(facts), key = order.findIndex(f => f[1]), d = { text: put(c.text, v), claim: put(c.claim, v), facts: order.map(f => put(f[0], v)), say: put(stands ? 'The Voice may be right. Nothing speaks against it.' : c.say, v), why: put(stands ? c.whyStands : c.why, v) };
      if (c.near) d.replies = order.map(f => f[2] ? put(f[2], v) : null);
      return { part: { data: d, answer: stands ? 'stand' : key, trap: { move: 'fits', answer: stands ? key : 'stand' } }, without: stands ? key : 'stand', turned: stands };
    },
    settle(r, c, v) {
      const n = c.n || 3, [good] = r.sample(c.split, 1), same = r.shuffle(c.same), first = c.same[0], rest = [first].concat(same.filter(x => x !== first)).slice(0, n - 1), order = r.shuffle([good, ...rest]), flip = r.chance(0.5) ? [1, 0] : [0, 1];
      const d = { text: put(c.text, v), sides: flip.map(s => put(c.sides[s], v)), checks: order.map(x => ({ q: put(x.q, v), r: flip.map(s => put(x.r[s], v)) })), say: put(good.say || c.say, v), why: put(good.why || c.why, v) };
      return { part: { data: d, answer: order.indexOf(good), trap: { move: 'settle', answer: order.indexOf(first) } }, without: order.indexOf(first) };
    }
  };
  function draw(form, c, fix) {
    return function (r) {
      const v = values(r, c, fix), b = BUILD[form](r, c, v); if (!b) return null;
      const p = b.part; p.ask = put(c.ask, v); p.setting = c.setting; p.caseId = c.id; p.data.pic = v.pic || c.pic || c.setting; p.d = 0.5;
      if (c.law) p.law = c.law.open ? {} : { without: b.without, turned: !!(b.turned || v.turned) };
      if (p.law && p.law.turned && c.law.turned) Object.assign(p.law, { holds: c.law.turned.holds, breaks: c.law.turned.breaks || {} });
      if (v.holds && p.law) Object.assign(p.law, { holds: v.holds, breaks: v.breaks });      // this row reads the sentences of its law differently
      return p;
    };
  }
  C.add = function (form, list) {
    const P = TR.places[form];
    for (const c of list) {
      if (c.hint) C.hints[c.id] = c.hint;
      for (const t of c.twins || []) { (C.twins[c.id] = C.twins[c.id] || []).push(t); (C.twins[t] = C.twins[t] || []).push(c.id); }
      P.ideas.push({ id: c.id, lv: [1, 12], setting: c.setting, law: c.law, say: c.idea, draw: draw(form, c) });
      if (c.script) P.script[c.id] = () => { let p = null; for (let i = 0; !p; i++) p = draw(form, c, c.script)(TR.rng(c.id + ':script:' + i)); p.level = 1; p.sister = c.id; if (c.law) p.law = Object.assign({ id: c.law.id, open: !!c.law.open, turned: false }, p.law); return p; };
    }
  };

  /* ---------- drawings: ink on paper, 120 × 80 ---------- */
  const PIC = {
    food: '<path d="M26 42h68c0 20-14 30-34 30S26 62 26 42Z" class="f1"/><path d="M20 42h80M46 72h28"/><path d="M46 32c-6-8 6-10 0-18M60 32c-6-8 6-10 0-18M74 32c-6-8 6-10 0-18"/>',
    school: '<path d="M60 24C50 16 34 15 20 18v46c14-3 30-2 40 6 10-8 26-9 40-6V18c-14-3-30-2-40 6Z" class="f0"/><path d="M60 24v46M29 30c8-1 15 0 22 3M29 41c8-1 15 0 22 3M69 33c7-3 14-4 22-3M69 44c7-3 14-4 22-3"/><path d="M80 55l22-26 6 5-22 26-8 3Z" class="f2"/>',
    news: '<path d="M22 14h66v54a6 6 0 0 0 6 4H28a6 6 0 0 1-6-6Z" class="f0"/><path d="M88 26h12v40a6 6 0 0 1-12 0Z" class="f0"/><path d="M30 24h50v9H30Z" class="f1"/><path d="M30 42h22v18H30ZM60 42h20M60 51h20M60 60h20"/>',
    sport: '<circle cx="54" cy="42" r="31" class="f0"/><circle cx="54" cy="42" r="20" class="f1"/><circle cx="54" cy="42" r="9" class="f0"/><path d="M54 42 90 18M84 12l6 6 8-2-6-6ZM90 18l2 8 8-2-2-8Z" class="f2"/>',
    ball: '<path d="M14 68V20h72v48M14 32h72M14 44h72M14 56h72M26 20v48M38 20v48M50 20v48M62 20v48M74 20v48" class="thin"/><path d="M14 70V18h72v52"/><circle cx="92" cy="58" r="14" class="f0"/><path d="m92 51 7 5-3 8h-8l-3-8Z" class="f2"/><path d="M92 51v-7M99 56l7-2M96 64l4 6M88 64l-4 6M85 56l-7-2"/>',
    repairs: '<circle cx="32" cy="54" r="17" class="f0"/><path d="M70 70h34M72 69c-3-26 31-26 30 0" class="f0"/><path d="M32 54 46 30h34l7 26M46 30l14 25 20-25M32 54h28M42 24h10M80 30l-3-9h10"/><circle cx="32" cy="54" r="3" class="f2"/><circle cx="60" cy="55" r="4" class="f1"/>',
    home: '<path d="M42 74V26h34v48Z" class="f1"/><circle cx="69" cy="52" r="2.5" class="f2"/><path d="M20 74h82"/><path d="M59 6v5M52 18a7 7 0 0 1 14 0Z" class="lamp"/><path d="M40 13l-8-4M78 13l8-4M38 22h-9M80 22h9"/>',
    shopping: '<path d="M28 30h52l5 42H23Z" class="f1"/><path d="M42 38V24c0-14 24-14 24 0v14"/><path d="m88 34 18 8-10 22-18-8Z" class="f0"/><circle cx="96" cy="43" r="1.8" class="f2"/><path d="m88 57 4-10"/>',
    travel: '<path d="M16 32h44v40H16Z" class="f1"/><path d="M30 32v-9h16v9M24 32v40M52 32v40"/><path d="M68 42h36v30H68Z" class="f0"/><path d="M79 42v-7h14v7M75 42v30M97 42v30"/>',
    work: '<circle cx="50" cy="42" r="31" class="f0"/><path d="M50 42V20M50 42l14 10"/><path d="M50 14v4M50 66v4M22 42h4M74 42h4"/><path d="M84 30h20v42H84Z" class="f1"/><path d="M88 38h12M88 46h12M88 54h12M88 62h6"/>',
    money: '<path d="M22 12h76v48H22Z" class="f0"/><path d="M32 20h34v18H32Z" class="f1"/><path d="M76 22h12M76 30h12M76 38h12M34 50h52"/><path d="M42 50h36v24H42Z" class="f0"/><circle cx="60" cy="63" r="6" class="f2"/>',
    health: '<path d="M14 72V30M14 60h92v12M106 60v-9c0-5-4-8-10-8H44v17"/><path d="M20 58V48c0-4 20-4 22 0v10Z" class="f0"/><path d="M44 43h52c6 0 10 3 10 8v9H44Z" class="f1"/><path d="M84 8a14 14 0 1 0 14 20A16 16 0 0 1 84 8Z" class="lamp"/><path d="M52 14h9l-9 10h9M38 24h6l-6 7h6"/>',
    friends: '<path d="m24 28 25-9 14 40-25 9Z" class="f0"/><path d="M48 16h27v42H48Z" class="f0"/><path d="m73 18 25 9-14 40-25-9Z" class="f0"/><path d="m79 32 5 8-9 5-4-9Z" class="f2"/><path d="M54 22v5M56.5 24.500h-5M31 30l1.5 4"/><path d="M61.5 32c4 6 8 7 0 14-8-7-4-8 0-14Z" class="f1"/>',
    bus: '<path d="M14 18h78c8 0 12 6 12 14v28H14Z" class="f1"/><path d="M22 26h16v14H22ZM43 26h16v14H43ZM64 26h12v34H64ZM82 26h12c4 0 5 4 5 14H82Z" class="f0"/><circle cx="34" cy="62" r="9" class="f0"/><circle cx="86" cy="62" r="9" class="f0"/><circle cx="34" cy="62" r="2" class="f2"/><circle cx="86" cy="62" r="2" class="f2"/>',
    cup: '<path d="M14 26h32v28c0 14-32 14-32 0Z" class="f1"/><path d="M46 33c12-2 12 16 0 15M22 26l6 11-5 7M8 70h104"/><path d="M68 26h32v28c0 14-32 14-32 0Z" class="f0"/><path d="M100 33c12-2 12 16 0 15M76 26l6 11-5 7"/>',
    dishes: '<path d="M6 60h52M8 72h104"/><path d="M11 60c0-28 42-28 42 0Z" class="f1"/><path d="M27 37h10v-5H27ZM20 54c1-6 4-9 8-10"/><path d="M66 46h44c0 15-10 23-22 23S66 61 66 46Z" class="f0"/><path d="M62 46h52M78 69h20"/><path d="M80 38c-5-7 5-9 0-16M92 38c-5-7 5-9 0-16"/>',
    weather: '<circle cx="44" cy="34" r="14" class="lamp"/><path d="M44 10v5M20 34h5M27 17l4 4M61 17l-4 4M27 51l4-4"/><path d="M50 66c-13 0-13-17-1-18 2-14 23-14 25-1 15-2 17 19 2 19Z" class="f0"/>',
    film: '<path d="M12 12h96v48H12Z" class="f0"/><path d="M52 26l20 10-20 10Z" class="f2"/><path d="M20 72v-3c0-5 12-5 12 0v3M43 72v-3c0-5 12-5 12 0v3M66 72v-3c0-5 12-5 12 0v3M89 72v-3c0-5 12-5 12 0v3"/>',
    plate: '<ellipse cx="60" cy="50" rx="44" ry="15" class="f0"/><ellipse cx="60" cy="48" rx="27" ry="8" class="f1"/><path d="M46 47h3M56 50h3M66 45h3M74 49h2M98 66h3M18 65h3M30 70h3"/>',
    cake: '<path d="M22 34c10-14 52-16 64-4L58 40v26c-14 2-30-1-36-8Z" class="f1"/><path d="M58 40v26M22 46c6 6 22 9 36 8"/><path d="M58 40 86 30"/><circle cx="46" cy="24" r="4" class="f2"/><path d="M10 68c20 8 74 8 96 0M78 60h4M90 56h3M86 64h3"/>',
    train: '<path d="M14 28h62v30H14Z" class="f1"/><path d="M14 28h62M22 35h30v4H22ZM22 45h18v4H22Z" class="f0"/><path d="M58 28v30" stroke-dasharray="3 4"/><path d="M82 22h24v46H82Z" class="f0"/><path d="M87 28h14v12H87Z" class="f2"/><path d="M87 48h14M87 54h14M90 62h8"/>',
    die: '<path d="M36 18h48v48H36Z" class="f0"/><g class="f2"><circle cx="48" cy="30" r="4"/><circle cx="72" cy="30" r="4"/><circle cx="48" cy="54" r="4"/><circle cx="72" cy="54" r="4"/><circle cx="60" cy="42" r="4"/></g>',
    bat: '<path d="M62 50 76 66" stroke-width="7"/><path d="M62 50 76 66" stroke-width="2.6" stroke="var(--panel)"/><ellipse cx="46" cy="32" rx="22" ry="24" transform="rotate(-42 46 32)" class="f1"/><path d="M50 56 68 42"/><circle cx="94" cy="26" r="6" class="f0"/><path d="M82 20l-6-3M84 32l-7 1" class="thin"/>',
    chair: '<path d="M40 8v64M78 8v64M40 14h38M40 26h38M40 46h38"/><path d="M34 46h50l6 10H28Z" class="f1"/><path d="M31 56v18M87 56v18"/>',
    pizza: '<circle cx="60" cy="40" r="32" class="f0"/><circle cx="60" cy="40" r="26" class="f1"/><path d="M60 14v52M37 27l46 26M37 53l46-26" class="thin"/><g class="f2"><circle cx="50" cy="27" r="3.600"/><circle cx="74" cy="33" r="3.600"/><circle cx="44" cy="42" r="3.600"/><circle cx="68" cy="54" r="3.600"/><circle cx="54" cy="56" r="3.600"/></g>',
    egg: '<path d="M34 42c0-24 16-30 18-12M52 40c-2-30 24-32 22 0M72 42c0-20 16-20 16 0" class="f0"/><path d="M20 40h80c0 22-16 32-40 32S20 62 20 40Z" class="f1"/><path d="M14 40h92M46 72h28"/>',
    dog: '<path d="M24 72V50c0-14 8-20 20-22l2-14 10 9h12c4 0 6 3 6 6 0 8-6 11-14 11l-2 10v22" class="f0"/><path d="M46 14c-8 2-10 12-6 20" /><circle cx="59" cy="29" r="1.800" class="f2"/><path d="M24 60c-10-2-12-12-8-18M36 72V60M10 72h100"/><path d="M80 72v-9c0-4 6-4 7 0 6 1 14 3 18 9Z" class="f1"/>',
    phone: '<path d="M12 70h96"/><path d="M44 8h32a5 5 0 0 1 5 5v50a5 5 0 0 1-5 5H44a5 5 0 0 1-5-5V13a5 5 0 0 1 5-5Z" class="f0"/><path d="M44 16h32v40H44Z" class="f1"/><path d="M56 12h8M50 25h20M50 33h14"/><circle cx="60" cy="62" r="2" class="f2"/>',
    broken: '<path d="M44 6h32a5 5 0 0 1 5 5v58a5 5 0 0 1-5 5H44a5 5 0 0 1-5-5V11a5 5 0 0 1 5-5Z" class="f0"/><path d="M44 14h32v48H44Z" class="f1"/><path d="M62 34 44 22M62 34l14-14M62 34l14 12M62 34l-6 28M62 34 44 44M52 27l3 12M68 28l2 12M60 45l10-4" stroke-width="1.600"/><circle cx="60" cy="68" r="2" class="f2"/>',
    water: '<path d="M30 26h28l-4 46H34Z" class="f0"/><path d="M31.500 42h25l-2.500 30H34Z" class="f1"/><path d="M76 8h10v12c0 6 8 8 8 18v34H68V38c0-10 8-12 8-18Z" class="f0"/><path d="M68 46h26v14H68Z" class="f2"/><path d="M75 8h12M12 72h98"/>',
    brush: '<path d="M18 22h44v18H18Z" class="f1"/><path d="M62 31h8v14H42v12M36 57h12v18H36Z"/><path d="M76 44h32l-3 30H79Z" class="f0"/><path d="M76 44c0-16 32-16 32 0"/><path d="M80 52h24" class="thin"/><path d="M84 58h16v8H84Z" class="f2"/>',
    cat: '<path d="M30 72c-4-20 2-32 12-34V18l8 7h12l8-7v18c0 8-4 11-8 13 8 6 8 14 8 23Z" class="f0"/><path d="M30 72c-14 0-16-14-8-18M50 72v-9M8 72h104"/><circle cx="52" cy="33" r="1.600" class="f2"/><circle cx="62" cy="33" r="1.600" class="f2"/><path d="M57 37v2M46 38l-7-1M68 38l7-1" class="thin"/><path d="M80 60h28l-4 12H84Z" class="f1"/>',
    steps: '<path d="M14 72V60h18V48h18V36h18V24h18V12h20v60Z" class="f1"/><path d="M10 72h102M18 47 82 4" class="thin"/><path d="M23 60V44M59 36V20"/>',
    taxi: '<path d="M12 60V46l16-4 12-16h34l14 16 20 4v14Z" class="f1"/><path d="M34 42l9-11h13v11ZM61 42V31h11l9 11Z" class="f0"/><path d="M46 26v-9h22v9Z" class="f2"/><circle cx="34" cy="61" r="9" class="f0"/><circle cx="86" cy="61" r="9" class="f0"/><path d="M58 47h6"/>',
    car: '<path d="M8 58V46l22-6 16-14h30l16 14 18 5v13Z" class="f1"/><path d="M38 40l12-9h10v9ZM65 40v-9h10l10 9Z" class="f0"/><circle cx="32" cy="59" r="9.500" class="f0"/><circle cx="88" cy="59" r="9.500" class="f0"/><circle cx="32" cy="59" r="2" class="f2"/><circle cx="88" cy="59" r="2" class="f2"/><path d="M4 70h112M60 46h6"/>',
    giftbag: '<path d="M36 28h48l4 46H32Z" class="f1"/><path d="M48 28c-2-20 24-20 24 0"/><path d="M60 42c-14-12-16 8 0 2 16 6 14-14 0-2Z" class="f2"/><path d="m60 44-7 14M60 44l7 14"/>',
    shower: '<path d="M22 74V14c0-8 34-10 40 4"/><path d="m50 24 26-10 5 10-28 10Z" class="f1"/><path d="M62 42v6M74 38l2 6M70 56v5M84 50l2 5M62 66v3" class="f2"/><path d="M16 50h12M18 44h8v12h-8Z" class="f0"/>',
    shoes: '<path d="M10 26c8 6 14 4 16-2l22 20c10 6 20 4 22 14H10Z" class="f1"/><path d="M8 58h64v7H8Z" class="f0"/><path d="m32 32 6-5M38 38l6-5M44 43l6-5"/><path d="M80 20c12-8 30 0 28 18-1 10-6 12-6 22 0 10-18 10-18 0 0-12-10-28-4-40Z" class="f0"/><path d="M84 26h18M83 34h20M86 42h14M87 60h12" class="thin"/>',
    trousers: '<path d="M26 8h38l6 64H52L45 30l-7 42H20Z" class="f1"/><path d="M25 16h40M45 16v14"/><path d="M80 18l22 34M104 18 82 52" stroke-width="3"/><circle cx="106" cy="59" r="6.500" class="f0"/><circle cx="78" cy="59" r="6.500" class="f0"/>',
    boat: '<path d="M18 50h84l-14 18H32Z" class="f1"/><path d="M40 50V34h38v16M50 34V22h14v12"/><path d="M46 39h6v5h-6ZM58 39h6v5h-6ZM69 39h5v5h-5Z" class="f2"/><path d="M8 72c8-5 12 5 20 0s12 5 20 0 12 5 20 0 12 5 20 0 12 5 20 0"/>',
    chat: '<path d="M16 10h52a6 6 0 0 1 6 6v18a6 6 0 0 1-6 6H34L22 50V40h-6a6 6 0 0 1-6-6V16a6 6 0 0 1 6-6Z" class="f1"/><path d="M20 20h42M20 29h26"/><path d="M58 48h44a6 6 0 0 1 6 6v10a6 6 0 0 1-6 6H58a6 6 0 0 1-6-6V54a6 6 0 0 1 6-6Z" class="f0"/><g class="f2"><circle cx="70" cy="59" r="2"/><circle cx="80" cy="59" r="2"/><circle cx="90" cy="59" r="2"/></g>',
    clocks: '<circle cx="74" cy="34" r="26" class="f0"/><path d="M74 34V16M74 34l-11 6.400M74 60v14M62 74h24M74 11v2M97 34h-2M74 57v-2M51 34h2"/><path d="M12 48h28v20H12Z" class="f1"/><path d="M18 48l2-14h12l2 14M18 68l2 8h12l2-8"/><path d="M26 58l3.400-6M26 58l-4.400 2.300"/><circle cx="74" cy="34" r="2" class="f2"/>',
    coffee: '<path d="M32 30h44v18c0 18-44 18-44 0Z" class="f1"/><path d="M76 34c15-3 15 17-2 16"/><path d="M46 23c-6-7 6-9 0-17M61 23c-6-7 6-9 0-17"/><path d="M18 66h72c-3 6-10 7-18 7H36c-8 0-15-1-18-7Z" class="f0"/><path d="M94 62l12-9" /><ellipse cx="109" cy="50" rx="4.500" ry="3" transform="rotate(-37 109 50)" class="f2"/>',
    umbrella: '<path d="M18 44c4-38 80-38 84 0-8-7-20-7-28 0-8-7-20-7-28 0-8-7-20-7-28 0Z" class="f1"/><path d="M60 8v7M60 40v27c0 8 13 8 13 0"/><path d="M60 15c-10 8-14 18-14 29M60 15c10 8 14 18 14 29" class="thin"/>',
    tablet: '<path d="M22 18h64a4 4 0 0 1 4 4v36a4 4 0 0 1-4 4H22a4 4 0 0 1-4-4V22a4 4 0 0 1 4-4Z" class="f0"/><path d="M46 29l19 11-19 11Z" class="f2"/><path d="M38 62l-7 10h46l-7-10M8 72h104"/><path d="M95 14c5-4 11-4 16 0M98.500 19c3-2.300 6-2.300 9 0"/><circle cx="103" cy="24" r="1.800" class="f2"/>',
    room: '<path d="M16 72 36 44h48l20 28Z" class="f1"/><path d="M36 44V12h48v32M36 12 16 4M84 12l20-8"/><path d="M50 44V20h18v24" class="f0"/><circle cx="64" cy="33" r="1.800" class="f2"/><path d="M40 60h17v6H40Z" class="f2"/><path d="M57 63h16"/>',
    track: '<path d="M36 12h48a28 28 0 0 1 0 56H36a28 28 0 0 1 0-56Z" class="f1"/><path d="M38 28h44a12 12 0 0 1 0 24H38a12 12 0 0 1 0-24Z" class="f0"/><path d="M38 20h44a20 20 0 0 1 0 40H38a20 20 0 0 1 0-40Z" class="thin"/><path d="M60 52v16" stroke-width="4"/>',
    bike: '<circle cx="28" cy="54" r="17" class="f0"/><circle cx="92" cy="54" r="17" class="f0"/><path d="M28 54 44 30h34L62 54ZM44 30l18 24M92 54 78 24h10M38 25h14"/><circle cx="62" cy="54" r="4" class="f2"/>',
    coin: '<circle cx="42" cy="38" r="26" class="f1"/><circle cx="42" cy="38" r="19" class="thin"/><path d="M34 47V29l8 6 8-6v18" stroke-width="3"/><path d="M80 14h30v56H80Z" class="f0"/><path d="M85 24h6M85 33h6M85 42h6M85 51h6M85 60h6M99 24h6M99 33h6M99 42h6M99 51h6M99 60h6"/><path d="M12 14c4-6 10-9 16-10M10 70c6 4 14 6 22 5" class="thin"/>',
    iron: '<path d="M4 12c30 5 80 5 112 0"/><path d="M18 14 8 24l7 6 4-3v25h26V27l4 3 7-6-10-9c-4 5-14 5-18-1Z" class="f0"/><path d="M22 12v5M43 12v5M74 13v5M104 12v5" class="f2"/><path d="M62 70h50c0-16-9-24-26-24H70v8h15c4 0 6 2 7 5H78c-9 0-14 4-16 11Z" class="f1"/><path d="M58 76h58"/>',
    kettle: '<path d="M22 70 28 36h32l6 34Z" class="f1"/><path d="M30 36c0-8 28-8 28 0M44 30v-5M63 46l13-8M26 38C8 34 6 58 21 62"/><path d="M76 28c5-5-3-7 2-13M85 32c5-5-3-7 2-13" class="thin"/><path d="M80 66h32c4-10-1-16-8-16H88c-7 0-12 6-8 16Z" class="f0"/><path d="M90 51v15M99 50v16" class="thin"/><path d="M8 72h106"/>',
    printer: '<path d="M36 30V8h48v22" class="f0"/><path d="M18 30h84a6 6 0 0 1 6 6v22H92V48H28v10H12V36a6 6 0 0 1 6-6Z" class="f1"/><path d="M30 48h60v26H30Z" class="f0"/><path d="M38 57h44M38 65h30M44 16h32M44 23h20"/><circle cx="98" cy="38" r="2.500" class="f2"/>',
    map: '<path d="M14 10h92v60H14Z" class="f0"/><path d="M20 16h18v14H20ZM45 16h18v14H45ZM70 16h18v14H70ZM20 37h18v14H20ZM45 37h18v14H45ZM70 37h18v14H70ZM20 58h18v7H20ZM45 58h18v7H45ZM70 58h18v7H70ZM95 16h6v14h-6ZM95 37h6v14h-6ZM95 58h6v7h-6Z" class="f1" stroke-width="1.200"/><circle cx="16.500" cy="54.500" r="3.500" class="f2"/><circle cx="91.500" cy="13" r="3.500" class="f2"/>',
    path: '<path d="M10 40 24 28l14 12v24H10Z" class="f1"/><path d="M20 64V50h8v14"/><path d="M82 34 96 22l14 12v24H82Z" class="f0"/><path d="M92 58V44h8v14"/><path d="M24 64c0 20 30 10 32-10s18-42 24-18c4 18-6 38 16 24" stroke-dasharray="5 5" stroke-width="3"/>',
    hook: '<path d="M10 10h100"/><path d="M34 10v10M84 10v10" class="f2" stroke-width="3"/><path d="M18 38h34v32H18Z" class="f1"/><path d="M24 38c0-24 22-24 22 0M18 48h34"/><path d="M84 18c-5 6-14 7-18 12l-4 22 7 3 3-12v28h26V43l3 12 7-3-4-22c-4-5-13-6-20-12Z" class="f0"/><path d="M85 24v47M77 56h5M89 56h5"/>',
    mirror: '<path d="M16 8h40v36H16Z" class="f1"/><path d="M22 14h28v24H22Z" class="f0"/><path d="M28 34l12-14M38 34l7-8" class="thin"/><path d="M92 18a7 7 0 1 1 0 .1ZM80 56V42c0-14 24-14 24 0v14M85 56v17M99 56v17" class="f0"/><path d="M10 74h102"/>',
    pool: '<path d="M12 28h96v40H12Z" class="f1"/><path d="M12 41h96M12 55h96" stroke-dasharray="4 5"/><path d="M84 40V14c0-7 9-7 9 0M98 40V14c0-7 9-7 9 0M84 22h14M84 30h14"/><circle cx="36" cy="47" r="4" class="f2"/><path d="M42 49c5-6 10-6 14-1M20 35c4-3 7 3 11 0M56 62c4-3 7 3 11 0" />',
    calendar: '<path d="M20 16h80v56H20Z" class="f0"/><path d="M20 16h80v13H20Z" class="f1"/><path d="M36 10v10M84 10v10"/><path d="M20 40h80M20 51h80M20 62h80M31.500 29v43M43 29v43M54.500 29v43M66 29v43M77.500 29v43M89 29v43" class="thin"/><path d="M68 42h7v7h-7ZM80 42h7v7h-7ZM91 42h7v7h-7Z" class="f2"/>',
    snowdoor: '<path d="M40 54V14h30v40Z" class="f1"/><circle cx="64" cy="35" r="2" class="f2"/><path d="M46 20h18v9H46Z" class="f0"/><path d="M6 54h108"/><path d="M8 54c5-8 12-8 16-3 4-4 10-2 12 3M78 54c3-6 9-6 12-2 5-6 15-5 18 2" class="f0"/><path d="M16 14v8M12 18h8M94 20v8M90 24h8M24 34v6M21 37h6M104 38v6M101 41h6"/>',
    bath: '<path d="M10 38h100c0 22-8 30-22 30H32C18 68 10 60 10 38Z" class="f0"/><path d="M15 48h90c-3 14-9 20-19 20H34c-10 0-16-6-19-20Z" class="f1"/><path d="M28 68l-4 7M92 68l4 7M92 38V18c0-9-15-9-15 0v4M86 22h12"/><path d="M77 26v18" class="f2" stroke-dasharray="4 4"/><path d="M44 58h10"/>',
    tower: '<path d="M44 74V32h26v42Z" class="f1"/><path d="M40 32v-9h7v5h7v-5h7v5h7v-5h6v9Z" class="f0"/><path d="M53 74V62c0-6 9-6 9 0v12M57 42v8"/><path d="M74 18C62 18 62 6 72 6c3-6 20-6 22 0 13-1 13 12 2 12Z" class="f0"/><path d="M80 18l-9 10h8l-9 10" class="lamp" /><path d="M6 74c20-6 92-6 108 0"/>',
    fridge: '<path d="M28 6h38v68H28Z" class="f0"/><path d="M28 28h38" /><path d="M66 6l30 7v64l-30-3Z" class="f1"/><path d="M73 28v12"/><path d="M34 40h26M34 54h26"/><circle cx="47" cy="17" r="5" class="lamp"/><path d="M38 40v-6h6v6M50 54v-8h7v8M36 54c0-6 9-6 9 0" class="f2"/>',
    tank: '<path d="M8 44h30v26H8Z" class="f0"/><path d="M8 50h30v20H8Z" class="f1"/><path d="M18 61c3-4 8-4 10 0-2 4-7 4-10 0Zm0 0-4-3v6Z" class="f2"/><path d="M50 14h62v56H50Z" class="f0"/><path d="M50 24h62v46H50Z" class="f1"/><path d="M4 72h112M58 70c0-10 5-10 3-20M64 70c0-7 4-8 2-14" /><circle cx="96" cy="36" r="2" class="f0"/><circle cx="92" cy="29" r="1.500" class="f0"/>',
    headphones: '<path d="M18 44V34C18 4 66 4 66 34v10" stroke-width="3"/><path d="M12 40h10v22H12ZM62 40h10v22H62Z" class="f1"/><path d="M94 58V22l14-4v34"/><ellipse cx="89" cy="59" rx="6" ry="4.500" class="f2"/><ellipse cx="103" cy="53" rx="6" ry="4.500" class="f2"/><path d="M66 62c0 12 10 12 18 10" class="thin"/>',
    doors: '<path d="M12 72V14h52v58Z" class="f1"/><path d="M38 14v58M18 22h14v18H18ZM44 22h14v18H44Z"/><path d="M84 72V22h18v50Z" class="f0"/><circle cx="34" cy="48" r="1.800" class="f2"/><circle cx="42" cy="48" r="1.800" class="f2"/><circle cx="98" cy="50" r="1.800" class="f2"/><path d="M4 74h112"/>',
    window: '<path d="M30 10h60v54H30Z" class="f1"/><path d="M60 10v54M30 37h60M24 64h72v6H24Z" class="f0"/><path d="M16 14v34" stroke-width="6"/><path d="M16 14v34" stroke-width="2" stroke="var(--panel)"/><circle cx="16" cy="54" r="6.500" class="f2"/><circle cx="76" cy="23" r="6" class="lamp"/><path d="M104 14v34" stroke-width="6"/><path d="M104 14v34" stroke-width="2" stroke="var(--panel)"/><circle cx="104" cy="54" r="6.500" class="f2"/>',
    letters: '<path d="M14 12h92v54H14Z" class="f1"/><path d="M14 30h92M14 48h92M60 12v54"/><path d="M22 20h28M68 20h28M22 38h28M68 38h28M22 56h28M68 56h28" stroke-width="3.500"/><path d="M34 66v9M86 66v9M8 75h104"/>',
    hamster: '<path d="M12 12h96v58H12Z" class="f0"/><path d="M24 12v58M36 12v58M48 12v58M60 12v58M72 12v58M84 12v58M96 12v58" class="thin"/><circle cx="82" cy="40" r="20"/><circle cx="82" cy="40" r="3" class="f2"/><path d="M82 20v40M62 40h40M68 26l28 28M96 26 68 54" class="thin"/><path d="M20 68c0-16 10-20 18-19 9 1 14 8 14 19Z" class="f1"/><path d="M26 53c-4-5 2-8 5-4M44 60h4" /><circle cx="42" cy="57" r="1.600" class="f2"/><path d="M8 70h104"/>',
    scale: '<path d="M38 40h44l8 32H30Z" class="f1"/><circle cx="60" cy="56" r="10" class="f0"/><path d="M60 56l5-6M60 40v-6M24 34h72"/><path d="M24 34c4 6 68 6 72 0" class="f0"/><path d="M46 32c-9-2-9-16 0-14 8-2 9 12 0 14ZM64 32c-9-2-9-16 0-14 8-2 9 12 0 14ZM80 32c-7-2-7-13 0-11 7-2 7 9 0 11Z" class="f2"/><path d="M46 17v-4M64 17v-4M80 20v-4M22 74h76"/>',
    pieces: '<path d="M14 16h30v10c10-5 10 13 0 8v12H32c5 10-13 10-8 0H14Z" class="f1"/><path d="M62 10h30v12c10-5 10 13 0 8v10H80c-5 9-13 9-8 0H62V30c-10 5-10-13 0-8Z" class="f0"/><path d="M50 54h12c-5-10 13-10 8 0h12v20H50Z" class="f1"/><path d="M92 58l16-6 6 16-16 6Z" class="f2"/>',
    signpost: '<path d="M56 6h8v68h-8Z" class="f0"/><path d="M58 14h42l10 9-10 9H58Z" class="f1"/><path d="M62 38H20l-10 9 10 9h42Z" class="f0"/><path d="M68 23h24M28 47h24"/><path d="M38 75h44"/><path d="M96 48c0-8 12-8 12 0 0 5-6 5-6 10M102 64v.1" stroke-width="3"/>',
    pane: '<path d="M12 8h50v44H12Z" class="f0"/><path d="M16 46V28h12v18M32 46V20h12v26M48 46V32h10v14" class="f1" stroke-width="1.500"/><path d="M37 8v44M8 52h58v5H8Z" class="f0"/><path d="M92 18a7 7 0 1 1 0 .1ZM80 56V42c0-14 24-14 24 0v14M85 56v17M99 56v17" class="f0"/><path d="M8 74h104"/>',
    boxes: '<path d="M12 46h32v26H12ZM48 46h32v26H48ZM30 18h32v26H30Z" class="f1"/><path d="M24 46v8h8v-8M60 46v8h8v-8M42 18v8h8v-8" class="f0"/><path d="M88 50l14-10 10 14v18H88Z" class="f0"/><path d="M88 54h24M8 72h106"/>',
    doorsrow: '<path d="M6 74 26 8h68l20 66Z" class="f0"/><path d="M34 74V16h52v58" class="f1"/><path d="M34 16 12 24v50M86 16l22 8v50" class="f0"/><path d="M52 60V34h16v26Z" class="f0"/><circle cx="64" cy="48" r="1.600" class="f2"/><path d="M44 74l8-14M76 74l-8-14M40 60h40" class="thin"/><path d="M60 72v-7M57 68l3-3 3 3"/>',
    tanklow: '<path d="M10 40h30v30H10Z" class="f0"/><path d="M10 47h30v23H10Z" class="f1"/><path d="M20 59c3-4 8-4 10 0-2 4-7 4-10 0Zm0 0-4-3v6Z" class="f2"/><path d="M52 40h60v30H52Z" class="f0"/><path d="M52 47h60v23H52Z" class="f1"/><path d="M4 72h112M60 70c0-8 4-8 2-15" /><circle cx="98" cy="54" r="1.800" class="f0"/>',
    shelf: '<path d="M14 12h92v14H14Z" class="f1"/><path d="M14 46h92v14H14Z" class="f1"/><path d="M14 26v20M106 26v20"/><g class="f2"><circle cx="22" cy="19" r="2.600"/><circle cx="98" cy="19" r="2.600"/><circle cx="22" cy="53" r="2.600"/><circle cx="98" cy="53" r="2.600"/></g><path d="M56 66h20v6H56ZM76 69h22M98 69l4-2v4Z" class="f0"/>',
    cone: '<path d="M46 38h28L60 74Z" class="f1"/><path d="M50 48l12 20M70 48 58 68M48 43l20 8M72 43l-20 8" class="thin"/><path d="M44 38c-6-12 4-26 16-26s22 14 16 26c-4 5-9 1-11-1-3 5-8 5-11 0-3 3-7 5-10 1Z" class="f0"/><circle cx="60" cy="9" r="4" class="f2"/><path d="M22 74h76M88 74V52h18v22M92 58h10" /><path d="M84 52h26l-3-10H87Z" class="f1"/>',
    seats: '<path d="M8 6h104v24H8Z" class="f1"/><path d="M60 6v24M8 12h10v12H8M112 12h-10v12h10" class="thin"/><circle cx="60" cy="18" r="6" class="thin"/><path d="M12 56V44c0-8 14-8 14 0v12M36 56V44c0-8 14-8 14 0v12M60 56V44c0-8 14-8 14 0v12M84 56V44c0-8 14-8 14 0v12" class="f0"/><path d="M4 56h112"/><path d="M24 76V64c0-8 14-8 14 0v12M48 76V64c0-8 14-8 14 0v12M72 76V64c0-8 14-8 14 0v12" class="f1"/><path d="M4 76h112"/>',
    machine: '<path d="M38 6h44l4 14-6 22v32H40V42l-6-22Z" class="f1"/><path d="M42 20h36l-4 18H46Z" class="f0"/><path d="M40 48h40l5 8H35Z" class="f0"/><path d="M50 52v-5"/><circle cx="50" cy="45" r="3" class="f2"/><circle cx="64" cy="52" r="1.800" class="f2"/><circle cx="71" cy="52" r="1.800" class="f2"/><path d="M50 32h5v-5h5v5h5M44 13h32M52 64h16M24 74h72"/>',
    windsky: '<circle cx="60" cy="24" r="13" class="lamp"/><path d="M60 2v4M38 24h-4M86 24h-4M45 9l3 3M75 9l-3 3"/><path d="M12 50h52c9 0 9-11 1-10M12 58h80c10 0 10 12 1 11M12 66h38c7 0 7 9 1 9"/>',
    dice: '<path d="M14 28h36v36H14Z" class="f0"/><path d="M66 18h38v38H66Z" class="f1" transform="rotate(14 85 37)"/><g class="f2"><circle cx="32" cy="46" r="3.400"/><circle cx="23" cy="37" r="3.400"/><circle cx="41" cy="55" r="3.400"/><circle cx="78" cy="27" r="3.400"/><circle cx="92" cy="47" r="3.400"/></g><path d="M8 72h104"/>',
    month: '<path d="M20 16h80v56H20Z" class="f0"/><path d="M20 16h80v13H20Z" class="f1"/><path d="M36 10v10M84 10v10"/><path d="M20 40h80M20 51h80M20 62h80M31.500 29v43M43 29v43M54.500 29v43M66 29v43M77.500 29v43M89 29v43" class="thin"/>',
    grey: '<path d="M34 50c-16 0-16-20-2-21 2-18 28-18 31-3 18-4 24 24 4 24Z" class="f1"/><path d="M76 34c12-10 28 2 20 12-2 3-5 4-9 4H72" class="f0"/><path d="M12 72h96M30 60v0M48 60v0M66 60v0"/>',
    chocolate: '<path d="M18 12h84v56H18Z" class="f1"/><path d="M32 12v56M46 12v56M60 12v56M74 12v56M88 12v56M18 26h84M18 40h84M18 54h84"/><path d="M22 22v-6h6M36 22v-6h6M50 22v-6h6M64 22v-6h6M78 22v-6h6M92 22v-6h6" class="thin"/>',
    lowmoon: '<circle cx="62" cy="34" r="17" class="lamp"/><path d="M6 74V50l17-15 17 15v24Z" class="f1"/><path d="M40 74V58l14-12 14 12v16Z" class="f0"/><path d="M68 74V48l22-19 22 19v26Z" class="f1"/><path d="M18 56h10v9H18ZM49 62h10v7H49ZM76 52h9v9h-9ZM95 52h9v9h-9Z" class="f0"/><path d="M98 36V24h7v18M4 74h112"/><path d="M14 14v5M11.5 16.5h5M104 10v5M101.5 12.5h5" class="thin"/>',
    daymoon: '<circle cx="28" cy="42" r="11" class="lamp"/><path d="M28 23v5M9 42h5M42 42h5M14.5 28.5l3.5 3.5M41.5 28.5 38 32"/><circle cx="86" cy="26" r="15" class="f0"/><path d="M86 11a15 15 0 0 0 0 30Z" class="lamp"/><path d="M4 74c14-18 28-18 40-8 16-14 44-16 72-2v10Z" class="f1"/><path d="M58 40c4-4 7-4 9 0 2-4 5-4 9 0" class="thin"/>',
    screw: '<circle cx="44" cy="40" r="28" class="f1"/><path d="M39.5 17h9v46h-9Z" class="f0"/><path d="M24 28a24 24 0 0 1 8-8" class="thin"/><path d="M89 6h16v32H89Z" class="f1"/><path d="M94 11v22M100 11v22" class="thin"/><path d="M97 38v22" stroke-width="4"/><path d="M92.5 60h9v12h-9Z" class="f0"/>',
    keyring: '<circle cx="60" cy="18" r="14"/><g transform="rotate(46 60 18)"><circle cx="60" cy="40" r="8" class="f1"/><circle cx="60" cy="37" r="2.2" class="f0"/><path d="M60 48V72M60 62h6M60 69h6"/></g><g transform="rotate(-46 60 18)"><circle cx="60" cy="40" r="8" class="f0"/><circle cx="60" cy="37" r="2.2" class="f1"/><path d="M60 48V72M60 60h7v6h-7"/></g><circle cx="60" cy="40" r="8" class="f1"/><circle cx="60" cy="37" r="2.2" class="f0"/><path d="M60 48V76M60 66h6M60 73h7"/>',
    tipping: '<path d="M6 5h108M6 74h108" stroke-width="3"/><path d="M14 74V52h66v22Z" class="f1"/><path d="M14 57h66M47 57v17" class="thin"/><path d="M42 65h2.5M50 65h2.5"/><path d="M34 44c4-18 18-28 40-30" stroke-dasharray="4 5"/><path d="m68 9 7 5-6 6"/><path d="M98 74V8M94 12l4-4 4 4M94 70l4 4 4-4" class="thin"/>',
    crossing: '<path d="M4 4h40v22H4ZM76 4h40v22H76ZM4 54h40v22H4ZM76 54h40v22H76Z" class="f1"/><path d="M8 40h32M80 40h32M60 6v18M60 56v18" stroke-dasharray="6 5"/><path d="M12 11h9v8h-9ZM28 11h9v8h-9ZM84 11h9v8h-9ZM99 11h9v8h-9ZM12 61h9v8h-9ZM28 61h9v8h-9ZM84 61h9v8h-9ZM99 61h9v8h-9Z" class="f0" stroke-width="1.3"/>',
    escalator: '<path d="M30 74 44 8h32l14 66Z" class="f1"/><path d="M42.3 16h35.4M40.6 24h38.800M38.900 32h42.2M37.2 40h45.6M35.5 48h49M33.800 56h52.4M32 65h56" class="thin"/><path d="M60 10v62" stroke-dasharray="4 4"/><path d="M23 74 38 6M97 74 82 6" stroke-width="4"/><path d="M10 44V22M5 28l5-6 5 6M110 44V22M105 28l5-6 5 6"/>',
    level: '<path d="M6 54h108v8H6Z" class="f0"/><path d="M20 62v12M100 62v12M20 74l12-12M100 74 88 62"/><path d="M20 32h80v22H20Z" class="f1"/><path d="M42 37h36v12H42Z" class="f0"/><ellipse cx="54" cy="43" rx="6" ry="3.6" class="f2"/><path d="M53 37v12M67 37v12" class="thin"/><circle cx="30" cy="43" r="4" class="f0"/><circle cx="90" cy="43" r="4" class="f0"/>',
    postcard: '<path d="M12 10h96v60H12Z" class="f0"/><path d="M62 18v44"/><path d="M84 16h17v18H84Z" class="f1"/><path d="M88 29c3-4 5-4 7-1l2 2M91 22h2" class="thin"/><path d="M70 44h30M70 52h30M70 60h20"/><path d="M19 22c6-4 9 4 15 0s9 4 15 0M19 32c6-4 9 4 15 0s9 4 18 0M19 42c6-4 9 4 15 0s9 4 13 0M19 52c6-4 9 4 17 0" class="thin"/><circle cx="80" cy="24" r="8" class="thin"/>',
    bumpy: '<path d="M4 76v-7c8-7 16-6 24 0 8 3 14-5 24-3 9 3 14 6 24 1 9-6 16-3 22 0 6 2 12 0 18-3v12Z" class="f0"/><path d="M24 24h72v8H24Z" class="f1"/><path d="M31 32v36M89 32v28" stroke-width="3.5"/><path d="M45 32v27M75 32v27" class="thin"/><path d="M54 24v-9h12v9M66 17c6-1 6 5 0 5" class="f0"/><path d="M10 20l5 4M9 30h6M110 20l-5 4M111 30h-6" class="thin"/>',
    lamppost: '<path d="M70 74V46l20-17 20 17v28Z" class="f0"/><path d="M84 74V58h12v16M85 44h10v8H85Z" class="f1"/><path d="M30 74V18c0-11 22-11 22 0v3" stroke-width="3"/><path d="M42 21h20l5 9H37Z" class="f1"/><path d="M44 30a8 8 0 0 0 16 0Z" class="lamp"/><path d="M23 74h14M4 74h112"/><path d="M14 14v5M11.5 16.5h5M94 12v5M91.5 14.5h5" class="thin"/>',
    roofs: '<path d="M12 74V44h38v30Z" class="f0"/><path d="M6 44 31 18l25 26Z" class="f1"/><path d="M14 36h34M22 28h18" class="thin"/><path d="M70 74V44h38v30Z" class="f0"/><path d="M62 45c1-5 5-6 8-10l14-15c4-4 6-4 10 0l14 15c3 4 7 5 8 10 0 4-6 3-8 0-3 5-8 5-11 0-3 4-8 4-11 0-3 5-8 5-10 0-3 4-14 5-14 0Z" class="f0"/><path d="M25 52h11v10H25ZM84 54h11v10H84Z" class="f1"/><path d="M4 74h112"/><path d="M58 12v6M55 15h6M108 14v6M105 17h6" class="thin"/>',
    plane: '<path d="M8 40c6-8 18-12 32-12h46l14-18h9l-5 28c-2 8-10 10-20 10H30C16 48 8 46 8 40Z" class="f1"/><path d="M50 40 36 64h11l28-24Z" class="f0"/><path d="M84 28 94 36h12" class="thin"/><path d="M34 35h4v5h-4ZM44 35h4v5h-4ZM74 35h4v5h-4ZM84 38h4" class="f0"/><path d="M8 40c4 0 8-1 11-4"/><path d="M6 72h26M44 72h38M94 72h18" class="thin"/>',
    alarm: '<path d="M6 10h108" stroke-width="3"/><path d="M34 11h52v8c0 10-8 14-26 14S34 29 34 19Z" class="f1"/><path d="M41 19h38M44 25h32" class="thin"/><path d="M55 33h10v5H55Z" class="f2"/><path d="M60 50a7 7 0 1 1 0 .1ZM42 76v-3c0-15 36-15 36 0v3" class="f0"/><path d="M12 76h96"/>',
    garden: '<path d="M54 34h36l3 38H51Z" class="f1"/><path d="M58 34c0-17 28-17 28 0"/><path d="M91 42c18-3 18 22 2 22"/><path d="M52 62 27 35l6-6 20 20Z" class="f0"/><path d="M20 38 36 22" stroke-width="4"/><path d="M53 45h38" class="thin"/><path d="M17 44l-2 6M23 48l-2 6M11 40l-2 6" class="thin"/><path d="M20 72V58M20 66c-9 0-11-6-11-9 7 0 11 3 11 9ZM20 63c0-5 4-8 10-8 0 5-3 8-10 8Z" class="f2"/><path d="M6 72h108"/>',
    music: '<path d="M8 18h104M8 29h104M8 40h104M8 51h104M8 62h104" class="thin"/><path d="M34 57V22l30-8v35" stroke-width="3"/><path d="M34 31l30-8" stroke-width="3"/><ellipse cx="27" cy="58" rx="7.500" ry="5.500" transform="rotate(-18 27 58)" class="f2"/><ellipse cx="57" cy="50" rx="7.500" ry="5.500" transform="rotate(-18 57 50)" class="f2"/><path d="M97 46V12c2 8 12 8 9 20" stroke-width="3"/><ellipse cx="90" cy="47" rx="7.500" ry="5.500" transform="rotate(-18 90 47)" class="f1"/>',
    library: '<path d="M14 6h92v68H14Z" class="f0"/><path d="M14 39h92M14 72h92"/><path d="M20 14h8v25h-8ZM36 17h9v22h-9ZM72 12h8v27h-8ZM30 49h9v23h-9ZM62 46h8v26h-8ZM86 50h9v22h-9Z" class="f1"/><path d="M28 19h8v20h-8ZM80 18h7v21h-7ZM22 53h8v19h-8ZM70 51h7v21h-7Z" class="f0"/><path d="m52 39 7-24 8 2-7 22Z" class="f0"/><path d="m46 72-5-20 7-2 6 22Z" class="f1"/><path d="M95 26v13h6V26Z" class="f2"/><path d="M20 20h8M72 18h8M62 52h8M30 55h9" class="thin"/>',
    volunteer: '<g transform="translate(20 9)"><path d="M6 44-3 33a3.200 3.200 0 0 1 5-4l5 5V15a3 3 0 0 1 6 0v13V8a3 3 0 0 1 6 0v20V10a3 3 0 0 1 6 0v19V17a3 3 0 0 1 6 0v20c0 7-3 9-5 14H12c-1-3-3-4-6-7Z" class="f0"/><path d="M9 51h24v14H9Z" class="f1"/></g><g transform="translate(102 1) scale(-1 1)"><path d="M6 44-3 33a3.200 3.200 0 0 1 5-4l5 5V15a3 3 0 0 1 6 0v13V8a3 3 0 0 1 6 0v20V10a3 3 0 0 1 6 0v19V17a3 3 0 0 1 6 0v20c0 7-3 9-5 14H12c-1-3-3-4-6-7Z" class="f0"/><path d="M9 51h24v22H9Z" class="f1"/></g><path d="M6 74h108"/>',
    lighthouse: '<path d="M48 66 53 28h14l5 38Z" class="f1"/><path d="M51 44.500h18.500M50 55.500h21" stroke-width="5"/><path d="M53 28V16h14v12Z" class="lamp"/><path d="M50 16l10-10 10 10Z" class="f2"/><path d="M47 28h26"/><path d="M76 18l30-8M76 23h32M44 18 14 10M44 23H12" class="thin"/><path d="M28 72c2-7 12-8 20-6h25c8-2 16 0 19 6" class="f0"/><path d="M6 73c8-5 12 5 20 0s12 5 20 0 12 5 20 0 12 5 20 0 12 5 20 0"/>'
  };
  C.picture = (name, cls) => `<svg class="cs-pic ${cls || ''}" viewBox="0 0 120 80" aria-hidden="true">${PIC[name]}</svg>`;
  /** The Voice: very sure, sometimes wrong, sometimes right. mood: sure | sunk | proud */
  C.voice = mood => `<svg class="cs-voice" viewBox="0 0 72 72" aria-hidden="true"><g stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" fill="none">`
    + '<path d="M12 38c0-17 9-27 22-27s22 10 22 27-9 25-22 25-22-8-22-25Z" fill="var(--panel)"/><path d="M29 12c-1-6 3-9 8-7M35 11c1-5 6-6 9-3"/>'
    + (mood === 'sunk' ? '<circle cx="26" cy="32" r="5" fill="var(--panel)"/><circle cx="43" cy="32" r="5" fill="var(--panel)"/><path d="M26 33v.1M43 33v.1" stroke-width="4"/><path d="M20 21l8-1M49 21l-8-1"/><ellipse cx="34.5" cy="48" rx="4" ry="5" fill="currentColor"/><path d="M57 22c4 5 4 8 1 9s-5-3-1-9Z" fill="var(--c1)"/>'
      : mood === 'proud' ? '<path d="M20 32c3-5 9-5 11 0M38 32c3-5 9-5 11 0M19 23l11-2M50 23l-11-2"/><path d="M23 44c6 9 18 9 23 0Z" fill="currentColor"/>'
      : '<path d="M22 31v2M43 31v2" stroke-width="4"/><path d="M17 22l11 3M50 20l-11 5"/><path d="M23 42c7-3 16-3 23-1 1 17-22 18-23 1Z" fill="currentColor"/><path d="M29 52c4-3 8-3 11-.5" stroke="var(--mark)"/>')
    + '<path d="m34 63-9 6v-11ZM34 63l9 6v-11Z" fill="var(--mark)"/>' + (mood === 'sunk' ? '<path d="M56 52c5 2 8 5 9 10"/>' : '<path d="M55 50c5-3 8-8 9-16l1-8c.300-3 4-2.5 4 .500l-1 10c-1 9-5 15-11 19" fill="var(--panel)"/>') + '</g></svg>';

  /* ---------- the box of the plate and of the tools: which of the two holds what depends on the shape of the screen ---------- */
  let size = { w: 336, h: 200 }, before = { recipe: null, pick: null };     // run() gets no box: the plate drawn just before tells the size of the world. tell() gets no answer: run() keeps it
  const isWide = box => !!box.wide;
  const frame = (cls, box, html) => `<div class="cs ${cls}" style="width:${Math.min(box.w, 620)}px;height:${box.h}px"><div class="cs-in">${html}</div></div>`;
  const story = d => `<div class="cs-text" data-at="text">${TR.esc(d.text)}</div>`;
  const long = s => s.length > 46 ? `<span class="cs-long">${TR.esc(s)}</span>` : TR.esc(s);      // on a small phone with large text it grows less than the rest
  const button = (id, html, on, off) => `<button class="card-btn cs-b" data-do="${id}" aria-pressed="${on}"${off ? ' disabled' : ''}>${html}</button>`;

  /* ---------- bet: the made-up world ---------- */
  const worldOf = d => TR.caseWorlds[d.world.model](d.world.p, d.world.seed);
  const GLYPH = { dot: s => `<circle r="${s}"/>`, person: s => `<path transform="scale(${s / 5})" d="M0-6a2.6 2.6 0 0 1 0 5.200A2.6 2.6 0 0 1 0-6ZM-4.8 5.500c0-7.5 9.6-7.5 9.6 0Z"/>`, sun: s => `<circle r="${s * 0.56}"/><path style="fill:none;stroke:currentColor;stroke-width:${(s * 0.2).toFixed(2)};stroke-linecap:round" d="${[[0, 1], [0.71, 0.71], [1, 0], [0.71, -0.71], [0, -1], [-0.71, -0.71], [-1, 0], [-0.71, 0.71]].map(([x, y]) => `M${(x * s * 0.78).toFixed(2)} ${(y * s * 0.78).toFixed(2)}L${(x * s).toFixed(2)} ${(y * s).toFixed(2)}`).join('')}"/>`, drop: s => `<path transform="scale(${s / 5})" d="M0-5.500C2.500-2 4-0 4 2a4 4 0 0 1-8 0c0-2 1.500-4 4-7.500Z"/>`, bag: s => `<path transform="scale(${s / 5})" d="M-4.5-1.500h9V5h-9ZM-3-2c0-5 6-5 6 0h-1.200c0-3.200-3.600-3.200-3.600 0Z"/>`, jacket: s => `<path transform="scale(${s / 5})" d="M-2-5h4L5-2.500 3.800.5 2.700 0V5h-5.400V0l-1.100.5L-5-2.500Z"/>`, cat: s => `<path transform="scale(${s / 5})" d="M-4.8 1-4.4-6-1.6-3.2H1.6L4.4-6 4.8 1C4.8 6.4-4.8 6.4-4.8 1Z"/><g class="eye"><circle cx="${-s * 0.36}" cy="${s * 0.12}" r="${s * 0.17}"/><circle cx="${s * 0.36}" cy="${s * 0.12}" r="${s * 0.17}"/></g>` };
  const n1 = x => x.toFixed(1);
  /* One mark. age: how many steps ago it was let go (it is still falling for three steps). */
  const mark = (g, x, y, s, cls, age, dx, dy) => `<g transform="translate(${n1(x)} ${n1(y)})"><g class="${cls}${age < 3 ? ' cw-f' : ''}"${age < 3 ? ` style="--x:${n1(dx)}px;--y:${n1(dy)}px;animation-delay:${-age * 150}ms"` : ''}>${GLYPH[g || 'dot'](s)}</g></g>`;
  /* The name of an option, how many dots it has, whose bet it was, and at the end which one was better. */
  const SIGN = { ok: 'm4 13 5 5L20 6', no: 'M6 6l12 12M18 6 6 18' };
  const sign = k => `<i class="cw-s ${k}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${SIGN[k]}"/></svg></i>`;
  const head = (d, i, count, e) => `<div class="cw-h"><b>${TR.esc(d.opts[i])}</b><em>${i === e.pick ? 'your bet' : ''}</em><span class="num">${count}${e.last && d.sides[i] === e.better ? sign('ok') : e.last && i === e.pick ? sign('no') : ''}</span></div>`;
  /** The world after k of 20 steps. pick: the option that was bet on. */
  function world(d, k, pick) {
    const w = worldOf(d), D = d.world, last = k >= F, end = { last, pick, better: w.better }, W0 = Math.min(size.w, 620), done = last ? ' cw-end' : '';
    const cls = i => `${i === pick ? ' cw-mine' : ''}${last && d.sides[i] === w.better ? ' cw-lead' : ''}`;
    let body;
    if (TR.caseViews[D.view]) {      // counted out instead of dealt: one drawing, then the two answers
      const h = Math.max(96, size.h - 84);
      body = `<div class="cw-one">${TR.caseViews[D.view](d, w, k, { w: Math.min(W0, 470), h: Math.min(h, 290), last })}</div><div class="cw-two cw-foot">` + [0, 1].map(i => `<div class="cw-ft${cls(i)}"><b>${TR.esc(d.opts[i])}</b>${last && d.sides[i] === w.better ? sign('ok') : last && i === pick ? sign('no') : ''}<em>${i === pick ? 'your bet' : ''}</em></div>`).join('') + '</div>';
      return `<div class="cw cw-v-sure${done}"><div class="cw-cap">${TR.esc(D.cap)}</div>${body}</div>`;
    }
    if (D.view === 'cuts') {      // a sum, not a bet: the two ways side by side, and nothing that rolls a hundred times
      body = `<div class="cw-one cw-sum">${cuts(d, k)}</div><div class="cw-two cw-foot">` + [0, 1].map(i => `<div class="cw-ft${cls(i)}"><b>${TR.esc(d.opts[i])}</b>${last && d.sides[i] === w.better ? sign('ok') : last && i === pick ? sign('no') : ''}<em>${i === pick ? 'your choice' : ''}</em></div>`).join('') + '</div>';
      return `<div class="cw cw-v-sure${done}"><div class="cw-cap">${TR.esc(D.cap)}</div>${body}</div>`;
    }
    if (D.view === 'field') {      // so many of a hundred on each side: the full ones count
      const cw = (W0 - 20) / 2, pitch = Math.min(cw / 10, Math.max(60, size.h - 100) / 10, 19), from = (k * 100) / F;
      body = '<div class="cw-two">' + [0, 1].map(i => {
        const s = d.sides[i], mine = w.marks.filter(m => m.s === s), n = mine.slice(0, from).filter(m => m.ok).length;
        const out = mine.map((m, j) => j < from ? mark('dot', (j % 10 + 0.5) * pitch, (Math.floor(j / 10) + 0.5) * pitch, pitch * (m.ok ? 0.42 : 0.3), (m.ok ? 'cw-on' : 'cw-off') + (s ? ' cw-b' : ' cw-a'), Math.floor((from - 1 - j) / 5), 0, -40) : '').join('');
        return `<div class="cw-col${cls(i)}"><svg viewBox="0 0 ${n1(pitch * 10)} ${n1(pitch * 10)}" style="width:${n1(pitch * 10)}px;height:${n1(pitch * 10)}px">${out}</svg>${head(d, i, n, end)}</div>`;
      }).join('') + '</div>';
    } else if (D.view === 'scale') {
      const from = (k * 100) / F, H = TR.clamp((size.h - 100) / 2, 34, 150), [lo, hi] = D.range;
      const rows = [0, 1].map(i => {
        const s = d.sides[i], all = w.marks.map((m, j) => ({ j, g: m.g, x: m.x })).filter(m => m.g === s);
        let pitch = 11; const stack = p => { const n = Math.floor(W0 / p), b = {}; let top = 0; for (const m of all) { m.c = TR.clamp(Math.round((m.x - lo) / (hi - lo) * (n - 1)), 0, n - 1); m.y = b[m.c] = (b[m.c] || 0) + 1; top = Math.max(top, m.y); } return top; };
        while (stack(pitch) * pitch > H && pitch > 2.6) pitch -= 0.4;
        const at = m => [(m.c + 0.5) * pitch, H - (m.y - 0.5) * pitch], dots = all.filter(m => m.j < from).map(m => mark('dot', ...at(m), pitch * 0.43, 'cw-on' + (s ? ' cw-b' : ' cw-a'), Math.floor((from - 1 - m.j) / 5), 0, -H * 0.8)).join('');
        const m = last && all.find(x => x.j === w.ring), ring = m ? `<circle class="cw-ring" cx="${n1(at(m)[0])}" cy="${n1(at(m)[1])}" r="${n1(pitch * 1.3)}"/>` : '';
        return `<div class="cw-row${cls(i)}">${head(d, i, last ? `${w.tally[s]}<small> ${D.unit}</small>` : '', end)}<svg viewBox="0 0 ${W0} ${n1(H + 3)}" preserveAspectRatio="xMidYMax meet">${dots}${ring}<path class="cw-base" d="M0 ${n1(H + 1.5)}H${W0}"/></svg></div>`;
      });
      body = rows.join('') + `<div class="cw-axis"><span>← ${D.axis[0]}</span><span>${D.axis[1]} →</span></div>`;
    } else if (D.view === 'split') {
      const from = (k * 100) / F, cw = (W0 - 16) / 2, pitch = Math.min(cw / 10, Math.max(40, size.h - 104) / 11, 17);
      body = '<div class="cw-two">' + [0, 1].map(i => {
        const s = d.sides[i], mine = w.marks.filter(m => m.g === s); let y0 = 0;
        const groups = [0, 1].map(g => {
          const m = mine.map((x, j) => ({ x, j })).filter(q => q.x.k === g), top = y0 + 16, out = m.map((q, n) => q.j < from ? mark('dot', (n % 10 + 0.5) * pitch, top + (Math.floor(n / 10) + 0.5) * pitch, pitch * 0.4, (q.x.ok ? 'cw-on' : 'cw-off') + (s ? ' cw-b' : ' cw-a'), Math.floor((from - 1 - q.j) / 5), 0, -50) : '').join('');
          y0 = top + Math.ceil(m.length / 10) * pitch + 3;
          const label = D.kinds[g] + (last ? `: ${m.filter(q => q.x.ok).length} of ${m.length}` : ''), wide = pitch * 10 - 2;      // on a phone on its side a long label is wider than its column: it gets squeezed
          return `<g class="cw-g${last && g !== D.p.mine ? ' cw-pale' : ''}"><text x="1" y="${n1(top - 4)}"${label.length * 6.2 > wide ? ` textLength="${n1(wide)}" lengthAdjust="spacingAndGlyphs"` : ''}>${label}</text>${out}</g>`;
        }).join('');
        return `<div class="cw-col${cls(i)}"><svg viewBox="0 0 ${n1(pitch * 10)} ${n1(y0)}" style="width:${n1(pitch * 10)}px;height:${n1(y0)}px" preserveAspectRatio="xMidYMin meet">${groups}</svg>${head(d, i, last ? w.tally[s] + '<small> of 100</small>' : '', end)}</div>`;
      }).join('') + '</div>';
    } else {
      const from = k * 100 / F, per = 100 / F, top = D.view === 'piles' ? '' : D.view === 'bags' ? bags(D, w, k, from) : bars(d, w, k, from), topH = D.view === 'bags' ? 80 : D.view === 'piles' ? 0 : 92;
      const cw = (W0 - 20) / 2, room = Math.max(36, size.h - topH - 84), pitch = Math.min(cw / 10, room / 10, 17), H = Math.min(room, pitch * 10 + 50), n = [0, 0];
      const cols = [0, 1].map(i => {
        const s = d.sides[i], out = w.marks.map((m, j) => { if (m.s !== s || j >= from) return ''; const q = n[i]++; return mark(D.glyph && D.glyph[s], (q % 10 + 0.5) * pitch, H - (Math.floor(q / 10) + 0.5) * pitch, pitch * 0.42, 'cw-on' + (s ? ' cw-b' : ' cw-a'), Math.floor((from - 1 - j) / per), (i ? -1 : 1) * cw * 0.3, -H * 0.7); }).join('');
        return `<div class="cw-col${cls(i)}"><svg viewBox="0 0 ${n1(pitch * 10)} ${n1(H + 2)}" style="width:${n1(pitch * 10)}px;height:${n1(H + 2)}px">${out}<path class="cw-base" d="M0 ${n1(H + 1)}H${n1(pitch * 10)}"/></svg>${head(d, i, n[i], end)}</div>`;
      }).join('');
      body = top + `<div class="cw-two">${cols}</div>`;
    }
    return `<div class="cw cw-v-${D.view}${done}"><div class="cw-cap">${TR.esc(D.cap)}</div>${body}</div>`;
  }
  /* Two bags on the scales; the line is what is allowed. */
  function bags(D, w, k, from) {
    const m = k === 0 ? { a: D.p.a, b: D.p.b } : w.marks[Math.min(99, Math.max(0, Math.round(from) - 1))], max = D.p.max, u = 50 / (max * 1.5), one = (x, v) => `<g transform="translate(${x} 0)"><path class="bag${v > max ? ' over' : ''}" d="M4 62V${n1(62 - v * u)}H76V62Z"/><path class="box" d="M4 10H76V62H4ZM28 10V3H52V10"/><text x="40" y="58" text-anchor="middle">${v % 1 ? v.toFixed(1) : v}</text></g>`;
    return `<svg class="cw-top" viewBox="0 0 240 68">${one(20, m.a)}${one(140, m.b)}<path class="cw-flag" d="M8 ${n1(62 - max * u)}H232"/><text class="lim" x="120" y="${n1(62 - max * u - 4)}" text-anchor="middle">${max}</text></svg>`;
  }
  /* How good each of the two was this time: the longer bar gets the dot. At the end the bars show the average of the hundred. Above them stands what they measure. */
  function bars(d, w, k, from) {
    const D = d.world, [lo, hi] = D.range, L = D.of ? 230 : 262, j = Math.min(99, Math.max(0, Math.round(from) - 1)), mean = f => TR.sum(w.marks.map(m => m[f])) / 100, off = k === 0;
    const bar = (i, y) => { const s = d.sides[i], f = s ? 'y' : 'x', v = k >= F ? mean(f) : w.marks[j][f], len = off ? 0 : TR.clamp((v - lo) / (hi - lo), 0.02, 1) * L, t = Math.round(D.of ? v * D.of : v); return `<g transform="translate(0 ${y})"><path class="box" d="M0 0H${L}V23H0Z"/><path class="${s ? 'cw-b' : 'cw-a'} left" d="M0 0H${n1(len)}V23H0Z"/>${D.flag ? `<path class="cw-flag" d="M${n1((D.flag[s] - lo) / (hi - lo) * L)} -3V26"/>` : ''}<text class="nm" x="8" y="16.5">${TR.esc(d.opts[i])}</text>${off ? '' : `<text x="${L + 7}" y="17">${t}${D.of ? `<tspan class="of"> of ${D.of}</tspan>` : ''}</text>`}</g>`; };
    return `<svg class="cw-top cw-bars" viewBox="0 0 304 73"><text class="bl" x="0" y="11">${TR.esc(D.bar || '')}${k >= F ? ', on average' : ''}</text>${bar(0, 18)}${bar(1, 47)}</svg>`;
  }
  /* What is left of a price after two cuts, once in each order. */
  function cuts(d, k) {
    const p = d.world.p, x = p.price, step = k <= 4 ? 0 : k <= 11 ? 1 : 2, share = p.part[0] / p.part[1], L = 250, u = L / Math.max(x, 1);
    const bar = (s, y) => { const mid = s ? x * (1 - share) : x - p.off, end = s ? mid - p.off : mid * (1 - share), v = [x, mid, end][step], t = v % 1 ? v.toFixed(1) : v; return `<g transform="translate(0 ${y})"><path class="box" d="M0 0H${L}V22H0Z"/>${step > 0 ? `<path class="gone" d="M${n1(mid * u)} 0H${L}V22H${n1(mid * u)}Z"/>` : ''}${step > 1 ? `<path class="gone" d="M${n1(end * u)} 0H${n1(mid * u)}V22H${n1(end * u)}Z"/>` : ''}<path class="${s ? 'cw-b' : 'cw-a'} left" d="M0 0H${n1(v * u)}V22H0Z"/><text class="nm" x="8" y="16">${TR.esc(d.opts[d.sides.indexOf(s)])}</text><text x="${L + 7}" y="16.5">${t}</text></g>`; };
    return `<svg class="cw-top" viewBox="0 0 296 56">${bar(d.sides[0], 2)}${bar(d.sides[1], 31)}</svg>`;
  }
  const measure = (d, box) => { const w = Math.min(box.w, 620), lines = isWide(box) ? 0 : Math.ceil(d.text.length / (w / 7.9)); size = { w, h: Math.max(110, box.h - lines * 22 - 14) }; };

  TR.place({
    id: 'bet', name: 'Bet', version: 1,
    how: 'Tap what you would bet on, then tap “Check”. Then the small world of the story plays out a hundred times. There is one try.',
    levels: Array(6).fill('An everyday bet'), ideas: [], script: {},
    controls: () => ({ ask: 'What do you bet on?', level: 1, retry: false, setting: 'friends', caseId: 'die', data: { text: 'You throw one dice.', opts: ['A six', 'Not a six'], sides: [0, 1], pic: 'die', world: { model: 'start', p: { n: [1, 5], sets: [1, 1] }, seed: 4, view: 'piles', cap: 'Each dot is one throw.' }, say: '“Not a six” was the better bet. Five sides are not a six.', why: '“Not a six” was the better bet. Five of the six sides are not a six.', miss: 'A six came only 17 times in a hundred.' }, answer: 1, guide: [{ say: 'Five of the six sides are not a six. Tap that one.', at: 'o1' }, { say: 'Now tap Check and watch.', at: 'main' }] }),
    start: () => ({ pick: null }),
    plate(item, w, box) { const d = item.data; measure(d, box); return frame('cs-bet', box, (isWide(box) ? '' : story(d)) + `<div class="cs-world" data-at="world">${w.done ? world(d, F, w.pick) : C.picture(d.pic, 'cs-big')}</div>`); },
    tools(item, w, box) { const two = `<div class="cs-two">${item.data.opts.map((x, i) => button('o' + i, TR.esc(x), w.pick === i)).join('')}</div>`; return isWide(box) ? `<div class="cs-side">${story(item.data)}${w.told ? '' : two}</div>` : two; },      // told: the solution needs the room, and the picture names both answers
    toolsHeight: (item, v) => v.wide ? 148 : v.h < 600 ? 66 : 80,
    tap: (item, w, id) => /^o[01]$/.test(id) ? w.pick === +id[1] ? w : { pick: +id[1] } : w,
    main: (item, w) => ({ label: 'Check', ready: w.pick !== null, final: true, why: 'Tap one of the two first.' }),
    value: (item, w) => w.pick, fill: (item, a) => ({ pick: a }), judge: (item, a) => ({ right: a === item.answer }),
    keys: () => ({ 1: 'o0', 2: 'o1', ArrowLeft: 'o0', ArrowRight: 'o1' }),
    run(item, a) {
      before = { recipe: item.recipe, pick: a };
      const d = item.data, right = a === item.answer, steps = Array.from({ length: F }, (_, i) => ({ at: 'world', show: world(d, i + 1, a), ok: right || i < F - 1 }));
      return { end: right ? 'right' : 'breaks', say: right ? d.say : d.miss, steps, work: { pick: a, done: true } };
    },
    tell(item) { const w = { pick: before.recipe === item.recipe ? before.pick : null, done: true, told: true }; return { say: item.data.why, steps: [{ at: 'world', show: world(item.data, F, w.pick), ok: true }], work: w }; },
    refuted: (item, a) => a === item.answer ? null : { at: 'world' },
    why: item => item.data.why,
    words: (item, w) => `${item.data.text} You can bet on: ${item.data.opts.join('; or ')}.${w.pick === null ? '' : ' You bet on: ' + item.data.opts[w.pick] + '.'}`,
    thumb: (item, b) => thumb(item, b)
  });
  const thumb = (item, b) => `<svg viewBox="0 0 160 72" width="${b.w}" height="${b.h}"><svg x="26" y="0" width="108" height="72" viewBox="0 0 120 80" class="cs-pic">${PIC[item.data.pic]}</svg></svg>`;

  /* ---------- objection ---------- */
  const claim = (d, st, fact) => `<div class="vo ${st || ''}">${C.voice(st === 'sinks' ? 'sunk' : st === 'stands' ? 'proud' : 'sure')}<div class="vo-b"><p>${TR.esc(d.claim)}</p></div>${fact === undefined ? '' : `<div class="vo-f">${TR.esc(d.facts[fact])}</div>`}</div>`;
  const facts = (d, w) => `<div class="cs-facts">${d.facts.map((x, i) => `<div data-at="f${i}">${button('f' + i, long(x), w.pick === i, w.tried.includes(i))}</div>`).join('')}<div data-at="fs">${button('fs', 'None of these', w.pick === 'stand', w.tried.includes('stand'))}</div></div>`;
  const talk = (d, w) => story(d) + `<div class="cs-claim" data-at="claim">${claim(d)}</div>`;
  TR.place({
    id: 'objection', name: 'Objection', version: 1,
    how: 'The Voice is always sure and sometimes right. All four facts are true. Tap the one that shows that the Voice is wrong, or “None of these”.',
    levels: Array(6).fill('An everyday claim'), ideas: [], script: {},
    controls: () => ({ ask: 'Which fact shows that this is wrong?', level: 1, setting: 'home', caseId: 'light', data: { text: 'The light is on in Bo’s flat.', claim: 'So Bo is at home!', facts: ['Bo’s light is yellow.', 'Bo is sitting here beside you.', 'Bo’s flat is on the third floor.', 'Bo moved in last summer.'], pic: 'home', say: 'Bo is here, so Bo isn’t at home.', why: 'Bo is here, so Bo isn’t at home, light or no light.' }, answer: 1, guide: [{ say: 'The Voice is always sure, but not always right. Bo is here: tap that fact.', at: 'f1' }, { say: 'Now tap Check.', at: 'main' }] }),
    start: () => ({ pick: null, tried: [] }),
    plate: (item, w, box) => isWide(box) ? frame('cs-ob side', box, facts(item.data, w)) : frame('cs-ob', box, `<div class="cs-world">${C.picture(item.data.pic)}</div>` + talk(item.data, w)),
    tools: (item, w, box) => isWide(box) ? `<div class="cs cs-ob" style="height:${Math.round(box.h) - 6}px"><div class="cs-in">${talk(item.data, w)}</div></div>` : facts(item.data, w),
    toolsHeight: (item, v) => v.wide ? 148 : v.h < 600 ? 250 : 284,
    tap(item, w, id) { const x = id === 'fs' ? 'stand' : /^f[0-3]$/.test(id) ? +id[1] : null; return x === null || x === w.pick || w.tried.includes(x) ? w : { pick: x, tried: w.tried }; },
    main: (item, w) => ({ label: 'Check', ready: w.pick !== null, final: true, why: 'Tap a fact first, or “None of these”.' }),
    value: (item, w) => w.pick, fill: (item, a) => ({ pick: a, tried: [] }), judge: (item, a) => ({ right: a === item.answer }),
    keys: () => ({ 1: 'f0', 2: 'f1', 3: 'f2', 4: 'f3', 5: 'fs' }),
    run(item, a, w) {
      const d = item.data, sinks = item.answer === 'stand' ? -1 : item.answer, right = a === item.answer, out = [], lit = i => out.push({ at: 'f' + i, show: null, ok: true }), hit = (i, st, ok) => out.push({ at: 'claim', show: claim(d, st, i), ok });
      if (a === 'stand' && right) { for (const i of [0, 1, 2, 3]) hit(i, 'bounce', true); out.push({ at: 'claim', show: claim(d, 'stands'), ok: true }); }
      else if (a === 'stand') { for (const i of [0, 1, 2, 3]) lit(i); out.push({ at: 'claim', show: claim(d, 'sinks'), ok: false }); }      // one of the four sinks it, but which one is still to be found
      else { lit(a); hit(a, 'comes', true); hit(a, a === sinks ? 'sinks' : 'bounce', a === sinks); if (right) out.push({ at: 'claim', show: null, ok: true }); }
      const again = { pick: a, tried: (w && w.tried || []).concat(right ? [] : [a]) };
      return { end: right ? 'right' : 'breaks', say: right ? d.say : a === 'stand' ? 'One of these facts does show it.' : sinks < 0 && item.trap && a === item.trap.answer ? 'True. But that speaks for the Voice, not against it.' : d.replies && d.replies[a] || 'True. But that doesn’t show it.', steps: out, work: again };
    },
    tell(item) {
      const d = item.data, a = item.answer, steps = a === 'stand' ? [0, 1, 2, 3].map(i => ({ at: 'claim', show: claim(d, 'bounce', i), ok: true })).concat({ at: 'claim', show: claim(d, 'stands'), ok: true }) : [{ at: 'claim', show: claim(d, 'comes', a), ok: true }, { at: 'claim', show: claim(d, 'sinks', a), ok: true }];
      return { say: (a === 'stand' ? 'None of these. ' : '') + d.why, steps, work: { pick: a, tried: [] } };
    },
    refuted: (item, a) => a === item.answer ? null : a === 'stand' ? { at: 'f' + item.answer } : { at: 'claim' },
    why: item => item.data.why,
    words: (item, w) => `${item.data.text} The Voice says: ${item.data.claim} Four facts: ${item.data.facts.map((x, i) => `${i + 1}. ${x}`).join(' ')} Or none of these.${w.pick === null ? '' : ' You chose ' + (w.pick === 'stand' ? 'none of these.' : 'fact ' + (w.pick + 1) + '.')}`,
    thumb: (item, b) => thumb(item, b)
  });

  /* ---------- settle it ---------- */
  /* st: how far the check has got: 0 not begun, 2 the first story, 3 both, 4 the verdict */
  function stories(d, pick, st) {
    const c = pick === null ? null : d.checks[pick], same = c && c.r[0] === c.r[1], seen = st || 0;
    const side = i => `<div class="st-s${seen > 1 + i ? ' on' : ''}${seen > 3 ? same ? ' same' : ' apart' : ''}"><small>If this is true:</small><b>${TR.esc(d.sides[i])}</b><div class="st-r">${c && seen > 1 + i ? `<small>then</small><span>${TR.esc(c.r[i])}</span>` : '<small>then</small><i>?</i>'}</div></div>`;
    return `<div class="st"><div class="st-two">${side(0)}<div class="st-m${seen > 3 ? same ? ' same' : ' apart' : ''}">${seen > 3 ? same ? '=' : '≠' : ''}</div>${side(1)}</div></div>`;
  }
  TR.place({
    id: 'settle', name: 'Settle it', version: 1,
    how: 'There are two explanations. Tap what would tell them apart, then tap “Check”. It is tried out in both stories.',
    levels: Array(6).fill('Two explanations'), ideas: [], script: {},
    controls: () => ({ ask: 'What would tell you which one is true?', level: 1, setting: 'home', caseId: 'crumbs', data: { text: 'The last cookie is gone. Ada ate it, or Bo did.', sides: ['Ada ate it.', 'Bo ate it.'], checks: [{ q: 'Is the box empty?', r: ['Yes.', 'Yes.'] }, { q: 'Who has chocolate on the shirt?', r: ['Ada.', 'Bo.'] }, { q: 'Did it taste good?', r: ['Yes.', 'Yes.'] }], pic: 'plate', say: 'Only there the two stories are different.', why: 'The box is empty in both stories. Only the chocolate is on different shirts.' }, answer: 1, guide: [{ say: 'The box is empty in both stories. The shirt tells. Tap it.', at: 'c1' }, { say: 'Now tap Check.', at: 'main' }] }),
    start: () => ({ pick: null, tried: [] }),
    plate: (item, w, box) => frame('cs-st', box, `<div class="cs-world">${C.picture(item.data.pic)}</div>` + story(item.data) + `<div class="cs-st0" data-at="both">${stories(item.data, null, 0)}</div>`),
    tools: (item, w, box) => `<div class="cs-facts${item.data.checks.length > 3 && isWide(box) ? ' grid' : ''}">${item.data.checks.map((x, i) => `<div data-at="c${i}">${button('c' + i, long(x.q), w.pick === i, w.tried.includes(i))}</div>`).join('')}</div>`,
    toolsHeight: (item, v) => v.wide ? 148 : item.data.checks.length * 52 + 2,
    tap(item, w, id) { const x = /^c\d$/.test(id) ? +id[1] : null; return x === null || x === w.pick || w.tried.includes(x) || !item.data.checks[x] ? w : { pick: x, tried: w.tried }; },
    main: (item, w) => ({ label: 'Check', ready: w.pick !== null, final: true, why: 'Tap one of them first.' }),
    value: (item, w) => w.pick, fill: (item, a) => ({ pick: a, tried: [] }), judge: (item, a) => ({ right: a === item.answer }),
    keys: item => Object.fromEntries(item.data.checks.map((_, i) => [String(i + 1), 'c' + i])),
    run(item, a, w) {
      const d = item.data, right = a === item.answer;
      return { end: right ? 'right' : 'breaks', say: right ? d.say : 'The same answer in both. That doesn’t help.', steps: [{ at: 'c' + a, show: null, ok: true }].concat([2, 3, 4].map(st => ({ at: 'both', show: stories(d, a, st), ok: right || st < 4 }))), work: { pick: a, tried: (w && w.tried || []).concat(right ? [] : [a]) } };
    },
    tell(item) { const d = item.data; return { say: d.why, steps: [2, 3, 4].map(st => ({ at: 'both', show: stories(d, item.answer, st), ok: true })), work: { pick: item.answer, tried: [] } }; },
    refuted: (item, a) => a === item.answer ? null : { at: 'both' },
    why: item => item.data.why,
    words: (item, w) => `${item.data.text} Two explanations: ${item.data.sides.join(' Or: ')} Checks: ${item.data.checks.map((x, i) => `${i + 1}. ${x.q}`).join(' ')}${w.pick === null ? '' : ' You chose ' + (w.pick + 1) + '.'}`,
    thumb: (item, b) => thumb(item, b)
  });
})();
