/* Truth-tellers: some always lie, the others never do. Two to four people, a sentence each, sometimes a sign that is true.
   The engine tries every way to deal out honest and lying (at most 16), so "certain" and "can't be known" are counted, not guessed.

   item.data = { people: [{ name, hair, col, has: ['hat', …] }], says: [sentence per person], sign: sentence | null, why }
   answer    = one mark per person: 'T' never lies · 'L' lies · '?' can't be known

   Sentences (p, a, b are places in the row; `by` is the speaker):
     lies p · never p · look p f no?            Bo lies. Bo never lies. Bo has a hat. Bo has no hat.
     alike a b · differ a b                      both lie or neither does · one lies, not both
     both a b · none a b · some a b              both lie · neither lies · at least one lies
     count k · least k · either k                exactly k lie · at least k lie · k lie, or k + 2 do
     liarsHave f · haveLie f                     every liar has one · everyone who has one lies (both only on a sign)
     would p s                                   p would say: s
     and p f no? l                               has a hat and lies (l: 'lies' or 'never')
     quiet                                       says nothing */
(function () {
  'use strict';
  const TR = globalThis.TR, K = TR.truth = {};
  const NUM = ['no', 'one', 'two', 'three', 'four'];

  /* ---------- what is true: m is a set of bits, bit i = person i never lies ---------- */
  const has = (d, p, f) => d.people[p].has.includes(f);
  const liars = (d, m) => d.people.reduce((n, x, i) => n + (m >> i & 1 ? 0 : 1), 0);
  const val = K.val = function (d, s, m) {
    const H = p => !!(m >> p & 1), n = d.people.length;
    switch (s.t) {
      case 'lies': return !H(s.p);
      case 'never': return H(s.p);
      case 'look': return has(d, s.p, s.f) !== !!s.no;
      case 'alike': return H(s.a) === H(s.b);
      case 'differ': return H(s.a) !== H(s.b);
      case 'both': return !H(s.a) && !H(s.b);
      case 'none': return H(s.a) && H(s.b);
      case 'some': return !H(s.a) || !H(s.b);
      case 'count': return liars(d, m) === s.k;
      case 'least': return liars(d, m) >= s.k;
      case 'either': return liars(d, m) === s.k || liars(d, m) === s.k + 2;
      case 'liarsHave': for (let i = 0; i < n; i++) if (!H(i) && !has(d, i, s.f)) return false; return true;
      case 'haveLie': for (let i = 0; i < n; i++) if (H(i) && has(d, i, s.f)) return false; return true;
      case 'would': return H(s.p) === val(d, s.s, m);
      case 'and': return (has(d, s.p, s.f) !== !!s.no) && H(s.p) === (s.l === 'never');
      case 'quiet': return null;
    }
    throw new Error('unknown sentence ' + s.t);
  };
  /** Can everybody have said this? `skip` leaves one sentence out ('sign' or a place in the row). */
  const holds = (d, m, i) => i === 'sign' ? !d.sign || val(d, d.sign, m) : d.says[i].t === 'quiet' || val(d, d.says[i], m) === !!(m >> i & 1);
  const all = d => Array.from({ length: 1 << d.people.length }, (_, m) => m);
  const parts = K.parts = d => (d.sign ? ['sign'] : []).concat(d.people.map((_, i) => i));
  K.solve = (d, skip) => all(d).filter(m => parts(d).every(i => i === skip || holds(d, m, i)));
  const marksOf = (d, sols) => d.people.map((_, i) => { const x = sols.map(m => m >> i & 1); return x.every(v => v === x[0]) ? (x[0] ? 'T' : 'L') : '?'; });
  K.marks = marksOf;
  const fits = (marks, m) => marks.every((x, i) => x !== 'T' && x !== 'L' || (x === 'T') === !!(m >> i & 1));

  /** The habit: read from the top and believe everybody for as long as it works. */
  K.believe = function (d) {
    let s = all(d).filter(m => holds(d, m, 'sign'));
    d.people.forEach((_, i) => { const t = s.filter(m => m >> i & 1 && holds(d, m, i)), l = s.filter(m => !(m >> i & 1)); if (t.length) s = t; else if (l.length) s = l; });
    return marksOf(d, [s[s.length - 1]]);
  };
  /** In which order can it be worked out? Each step: a person, and the smallest set of sentences that settles this person. */
  K.path = function (d, sols) {
    const goal = marksOf(d, sols), ps = parts(d), out = [], known = goal.map(() => null);
    const sets = Array.from({ length: (1 << ps.length) - 1 }, (_, x) => ps.filter((_, j) => (x + 1) >> j & 1)).sort((a, b) => a.length - b.length);
    for (;;) {
      let hit = null;
      for (const s of sets) {
        const ms = all(d).filter(m => fits(known, m) && s.every(i => holds(d, m, i))), mk = marksOf(d, ms);
        const p = mk.findIndex((x, i) => x !== '?' && !known[i]);
        if (p >= 0) { hit = { p, by: s }; known[p] = mk[p]; break; }
      }
      if (!hit) return out;
      out.push(hit);
    }
  };

  /* ---------- people, drawn in ink ---------- */
  const COL = ['var(--c1)', 'var(--c2)', 'var(--c3)', 'var(--c4)'];
  K.hairs = ['crop', 'bob', 'curls', 'spikes', 'braids', 'bald', 'part', 'long'];
  const HAIR = {
    crop: ['', 'M17 31c-2-15 5-21 15-21s17 6 15 21c-2-6-5-9-8-10-5 2-11 2-15 0-3 2-6 5-7 10Z'],
    bob: ['M15 45c-5-22 1-36 17-36s22 14 17 36l-7 1V28H22v18Z', 'M19 28c2-9 8-13 13-13s11 4 13 13c-6-1-10-3-13-7-3 4-7 6-13 7Z'],
    curls: ['M17 34a6 6 0 0 1-3-10 6.5 6.5 0 0 1 6-10 7 7 0 0 1 11-5 7 7 0 0 1 11 3 6.5 6.5 0 0 1 7 9 6 6 0 0 1-2 13Z', 'M19 27c3-1 4-4 8-4 3 1 6 1 9-1 3 2 6 3 9 5-1-8-7-12-13-12s-12 4-13 12Z'],
    spikes: ['', 'M17 29 14 15l8 3 2-10 7 7 6-8 3 9 9-3-3 16c-3-5-6-7-9-7-4 1-8 1-12 0-3 1-6 3-8 7Z'],
    braids: ['M17 27c-8 6-7 16-6 27l5 0c1-9 1-16 4-22ZM47 27c8 6 7 16 6 27l-5 0c-1-9-1-16-4-22Z', 'M18 29c-1-13 6-19 14-19s15 6 14 19c-6-2-11-6-14-12-3 6-8 10-14 12Z'],
    bald: ['', ''],
    part: ['', 'M18 30c-3-14 4-20 13-20 10 0 17 5 16 20-1-5-3-8-6-10-7 2-14 1-18-3 0 5-2 9-5 13Z'],
    long: ['M14 58c-2-12 0-20 1-28C16 16 23 9 32 9s16 7 17 21c1 8 3 16 1 28h-9V30H23v28Z', 'M19 27c1-8 7-12 13-12 7 0 12 4 13 12-10 1-18-1-21-6-1 3-3 5-5 6Z']
  };
  /** One person. mark: 'T', 'L', '?' or null. `head`: only the head, for small pictures. */
  K.person = function (x, mark, head) {
    const f = x.has, hair = HAIR[x.hair], c = COL[x.col], s = [];
    if (!head) {
      s.push(`<path d="M9 72c0-14 9-20 23-20s23 6 23 20Z" fill="${c}" stroke="currentColor"/>`);
      if (f.includes('bag')) s.push('<path d="M21 54 46 72" stroke-width="3.4" stroke="currentColor"/><path d="M40 60h17v12H40Z" fill="var(--panel)" stroke="currentColor"/><path d="M40 65h17" stroke="currentColor"/>');
    }
    s.push(`<path d="${hair[0]}" fill="currentColor" stroke="none"/><path d="M27 44h10v11c-3 3-7 3-10 0Z" fill="var(--panel)" stroke="currentColor"/>`);
    if (f.includes('scarf')) s.push('<path d="M20 50c7 5 17 5 24 0l2 6c-8 5-20 5-28 0Z" fill="var(--panel)" stroke="currentColor"/><path d="M36 57l7-1 3 13-8 1Z" fill="var(--panel)" stroke="currentColor"/><path d="M26 53.500v5M33 54.500v5M39 61l6-1M40 65l6-1" stroke="currentColor"/>');
    s.push('<circle cx="17.5" cy="33" r="3.4" fill="var(--panel)" stroke="currentColor"/><circle cx="46.5" cy="33" r="3.4" fill="var(--panel)" stroke="currentColor"/><path d="M18 30c0-10 6-16 14-16s14 6 14 16c0 11-6 18-14 18s-14-7-14-18Z" fill="var(--panel)" stroke="currentColor"/>');
    if (hair[1]) s.push(`<path d="${hair[1]}" fill="currentColor" stroke="currentColor" stroke-width="1"/>`);
    s.push('<circle cx="26.5" cy="31" r="1.9" fill="currentColor" stroke="none"/><circle cx="37.5" cy="31" r="1.9" fill="currentColor" stroke="none"/>');
    if (f.includes('glasses')) s.push('<g fill="none" stroke="currentColor"><circle cx="26" cy="31" r="5.3"/><circle cx="38" cy="31" r="5.3"/><path d="M31.3 30.500h1.400M20.7 30l-3-1M43.3 30l3-1"/></g>');
    s.push(mark === 'L' ? `<path class="tt-nose" d="M32 33.5 55 31.500c2.5 0 2.5 5 0 5L32 37Z" fill="var(--panel)" stroke="currentColor"/><path d="M27 42.500c3-2 7-2 9 .5" fill="none" stroke="currentColor"/>`
      : mark === '?' ? '<path d="M32 33.500v3" stroke="currentColor"/><path d="M28 42.500h8" stroke="currentColor"/>'
      : mark === 'T' ? '<path d="M32 33.500v3" stroke="currentColor"/><path d="M26 40c3 5 9 5 12 0Z" fill="currentColor" stroke="currentColor"/>'
      : '<path d="M32 33.500v3" stroke="currentColor"/><path d="M28 41.500c2.5 2 5.5 2 8 0" fill="none" stroke="currentColor"/>');
    if (f.includes('hat')) s.push(`<path d="M20 19c0-12 4-16 12-16s12 4 12 16Z" fill="var(--panel)" stroke="currentColor"/><path d="M20 14.500h24V19H20Z" fill="${c}" stroke="currentColor"/><path d="M10 20.500c8-3 36-3 44 0-6 3.5-38 3.5-44 0Z" fill="var(--panel)" stroke="currentColor"/>`);
    return `<svg class="tt-p" viewBox="${head ? '6 0 52 54' : '4 0 60 73'}" aria-hidden="true"><g stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${s.join('')}</g></svg>`;
  };
  const SIGN = { T: 'm4 13 5 5L20 6', L: 'M6 6l12 12M18 6 6 18' };
  const badge = (m, cls) => m ? `<i class="tt-badge ${m === 'T' ? 'yes' : m === 'L' ? 'not' : 'open'} ${cls || ''}">${m === '?' ? '?' : `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${SIGN[m]}"/></svg>`}</i>` : '';

  /* ---------- sentences in words ---------- */
  const WEAR = { hat: ['has a hat', 'has no hat', 'wears a hat', 'with a hat'], glasses: ['has glasses', 'has no glasses', 'wears glasses', 'with glasses'], bag: ['has a bag', 'has no bag', 'has a bag', 'with a bag'], scarf: ['has a scarf', 'has no scarf', 'wears a scarf', 'with a scarf'] };
  /* `who(p)` writes a person; the plain text and the one with small heads use the same sentences. */
  function text(d, s, by, who, box) {
    const n = NUM[d.people.length], me = s.a === by || s.b === by, o = s.a === by ? s.b : s.a, A = () => who(me ? o : s.a), B = () => me ? 'I' : who(s.b);
    switch (s.t) {
      case 'lies': return `${who(s.p)} lies.`;
      case 'never': return `${who(s.p)} never lies.`;
      case 'look': return `${who(s.p)} ${WEAR[s.f][s.no ? 1 : 0]}.`;
      case 'alike': return `${A()} and ${B()} both lie, or neither does.`;
      case 'differ': return me ? `Either ${A()} lies or I do, not both.` : `Either ${A()} lies or ${B()} does, not both.`;
      case 'both': return `${A()} and ${B()} both lie.`;
      case 'none': return `Neither ${A()} nor ${B()} lies.`;
      case 'some': return me ? `At least one of ${A()} and me lies.` : `At least one of ${A()} and ${B()} lies.`;
      case 'count': return by === null ? `Exactly ${NUM[s.k]} of these ${n} ${s.k === 1 ? 'lies' : 'lie'}.` : `Exactly ${NUM[s.k]} of us ${n} ${s.k === 1 ? 'lies' : 'lie'}.`;
      case 'least': return `At least ${NUM[s.k]} of us ${n} lie.`;
      case 'either': return s.k === 1 ? `Exactly one or exactly three of us ${n} lie.` : `Exactly two or all four of us lie.`;
      case 'and': return `${who(s.p)} ${WEAR[s.f][s.no ? 1 : 0]} and ${s.l === 'never' ? 'never lies' : 'lies'}.`;
      case 'liarsHave': return `Every liar here ${WEAR[s.f][2]}.`;
      case 'haveLie': return `Everyone here ${WEAR[s.f][3]} lies.`;
      case 'quiet': return '…';
      case 'would': return `${who(s.p)} would say: ${box(text(d, s.s, null, who, box))}`;
    }
  }
  const plain = K.plain = (d, s, by) => text(d, s, by, p => d.people[p].name, x => `“${x}”`);
  const rich = (d, s, by) => text(d, s, by, p => `<span class="tt-n">${K.person(d.people[p], null, true)}${TR.esc(d.people[p].name)}</span>`, x => `<span class="tt-in">${x}</span>`);

  /* ---------- the picture ---------- */
  /* t: what the run says about this row: { v: is the sentence true (null: open), ok } */
  function row(d, i, mark, t) {
    const x = d.people[i];
    return `<button class="tt-who" data-do="p${i}" aria-label="${x.name}${mark ? ', ' + { T: 'never lies', L: 'lies', '?': 'can’t be known' }[mark] : ''}">${K.person(x, mark)}<b>${x.name}</b>${badge(mark)}</button>`
      + `<div class="tt-say${t ? t.ok ? ' fine' : ' clash' : ''}"><p>${rich(d, d.says[i], i)}</p>${t && t.v !== null && d.says[i].t !== 'quiet' ? `<em class="${t.v ? 'v1' : 'v0'}">${t.v ? 'true' : 'false'}</em>` : ''}</div>`;
  }
  const signHtml = (d, t) => `<div class="tt-sign${t ? t.ok ? ' fine' : ' clash' : ''}"><p>${rich(d, d.sign, null)}</p>${t ? `<em class="${t.v ? 'v1' : 'v0'}">${t.v ? 'true' : 'false'}</em>` : ''}</div>`;
  const plate = (d, marks, box) => {
    const n = d.people.length, w = Math.min(box.w, 600), sign = d.sign ? 1 : 0, room = box.h - (sign ? Math.max(38, box.h * 0.15) : 0), h = Math.min(room / n, 170), fig = Math.round(TR.clamp(h * 0.68, 54, 116));
    return `<div class="tt" style="width:${w}px;height:${Math.round(h * n + (sign ? Math.max(38, Math.min(box.h * 0.15, 60)) : 0))}px;--rows:${n};--fig:${fig}px"${sign ? ' data-sign' : ''}><div class="tt-in0">`
      + (sign ? `<div class="tt-top" data-at="sign">${signHtml(d)}</div>` : '')
      + d.people.map((_, i) => `<div class="tt-row" data-at="p${i}">${row(d, i, marks[i], null)}</div>`).join('') + '</div></div>';
  };

  /* ---------- the run ---------- */
  const show = (d, i, marks, t) => i === 'sign' ? signHtml(d, t) : row(d, i, marks[i], t);
  const at = i => i === 'sign' ? 'sign' : 'p' + i;
  /** Goes through the sentences under these marks and stops at the first that this person can't have said. */
  function hold(d, marks) {
    let ms = all(d).filter(m => fits(marks, m)); const steps = [];
    for (const i of parts(d)) {
      const next = ms.filter(m => holds(d, m, i)), s = i === 'sign' ? d.sign : d.says[i], pool = next.length ? next : ms, v = pool.map(m => val(d, s, m)), t = { v: v.every(x => x === v[0]) ? v[0] : null, ok: !!next.length };
      steps.push({ at: at(i), show: show(d, i, marks, t), ok: t.ok });
      if (!next.length) return { steps, stop: i, v: t.v };
      ms = next;
    }
    return { steps, stop: null };
  }
  const list = names => names.length < 2 ? names.join('') : names.slice(0, -1).join(', ') + ' and ' + names[names.length - 1];

  TR.place({
    id: 'truth', name: 'Truth-tellers', version: 1,
    how: 'Everybody here either always lies or never does, and a sign is always true. Mark each person, below or by tapping the picture, then tap “Check”.',
    levels: ['Each about one other', 'Someone about two', 'A sign about everybody', 'What one would say', 'Four, one about all', 'Would say, would say'],
    ideas: [], script: {},
    controls() {
      return { ask: ASK, level: 1, data: { people: [{ name: 'Ada', hair: 'bob', col: 0, has: [] }, { name: 'Bo', hair: 'crop', col: 1, has: ['hat'] }], says: [{ t: 'look', p: 1, f: 'hat' }, { t: 'lies', p: 0 }], sign: null, why: 'Bo does have a hat, so Ada never lies. Bo calls Ada a liar, so Bo lies.' }, answer: ['T', 'L'],
        guide: [{ say: 'Bo does have a hat, so Ada never lies. Mark Ada.', at: 'T0' }, { say: 'So what Bo says is false. Bo lies. Mark Bo.', at: 'L1' }, { say: 'Everybody has a mark. Tap Check.', at: 'main' }] };
    },
    start: item => ({ marks: item.data.people.map(() => null) }),
    plate: (item, w, box) => plate(item.data, w.marks, box),
    tools(item, w) {
      const d = item.data, rows = [['T', 'Never lies'], ['L', 'Lies'], ['?', 'Can’t be known']];
      return `<div class="tt-pad" data-n="${d.people.length}" style="--n:${d.people.length}">` + rows.map(([m, name]) => `<span class="tt-lab">${name}</span>` + d.people.map((x, i) => `<button class="key" data-do="${m === '?' ? 'Q' : m}${i}" aria-pressed="${w.marks[i] === m}" aria-label="${x.name}: ${name}">${K.person(x, m === '?' ? '?' : m, true)}<b>${x.name}</b></button>`).join('')).join('') + '</div>';
    },
    toolsHeight: () => 148,
    tap(item, w, id) {
      const i = +id[1], marks = w.marks.slice(), k = id[0]; if (!(i < marks.length)) return w;
      const to = k === 'p' ? { T: 'L', L: '?', '?': null }[marks[i]] : k === 'Q' ? '?' : k === 'T' || k === 'L' ? k : undefined;
      marks[i] = k === 'p' ? (marks[i] ? to : 'T') : marks[i] === to ? null : to;
      return to === undefined && k !== 'p' ? w : { marks };
    },
    main: (item, w) => ({ label: 'Check', ready: w.marks.every(Boolean), final: true, why: w.marks.some(Boolean) ? `${item.data.people[w.marks.indexOf(null)] ? item.data.people[w.marks.indexOf(null)].name : 'Somebody'} has no mark yet.` : 'Mark everybody first.' }),
    value: (item, w) => w.marks.slice(),
    fill: (item, a) => ({ marks: a.slice() }),
    judge: (item, a) => ({ right: TR.same(a, item.answer) }),
    keys: item => Object.fromEntries(item.data.people.map((_, i) => [String(i + 1), 'p' + i])),
    run(item, a) {
      const d = item.data, h = hold(d, a), sols = K.solve(d), open = item.answer.includes('?');
      if (h.stop !== null) {
        const i = h.stop, x = i === 'sign' ? null : d.people[i], sure = h.v !== null && x && a[i] !== '?';
        return { end: 'breaks', steps: h.steps, say: i === 'sign' ? 'With these marks the sign would be false.' : !sure ? `With these marks, ${x.name} can’t have said that.` : a[i] === 'T' ? `${x.name} never lies, you say. But this sentence is false.` : `${x.name} lies, you say. But this sentence is true.` };
      }
      const other = marks => { const m = sols.find(m => !fits(marks, m)); return m === undefined ? null : marksOf(d, [m]); };
      const play = (marks, t) => parts(d).map(i => ({ at: at(i), show: show(d, i, marks, { v: val(d, i === 'sign' ? d.sign : d.says[i], bits(marks)), ok: true }), ok: true, t }));
      if (TR.same(a, item.answer)) {
        if (!open) return { end: 'right', say: 'Everybody could have said that. No other way fits.', steps: h.steps };
        const one = marksOf(d, [sols[0]]), two = marksOf(d, [sols[sols.length - 1]]);
        return { end: 'right', say: `Two ways work. So ${list(d.people.filter((_, i) => a[i] === '?').map(x => x.name))} can’t be known.`, steps: play(one, 0).concat(play(two, 1), parts(d).map(i => ({ at: at(i), show: show(d, i, a, null), ok: true, t: 2 }))) };
      }
      const shy = a.filter((x, i) => x === '?' && item.answer[i] !== '?').length;
      if (shy) return { end: 'none', say: shy === 1 ? 'One “can’t be known” here can be found out.' : 'Some “can’t be known” here can be found out.', steps: [] };
      return { end: 'heavier', say: 'This works. So does another.', steps: h.steps.concat(play(other(a), 'other')) };
    },
    tell(item) {
      const d = item.data, sols = K.solve(d), path = K.path(d, sols), marks = d.people.map(() => null), steps = parts(d).map(i => ({ at: at(i), show: show(d, i, marks, null), ok: true, t: 0 }));
      path.forEach((s, j) => { marks[s.p] = item.answer[s.p]; steps.push({ at: 'p' + s.p, show: row(d, s.p, marks[s.p], { v: item.answer[s.p] === 'T', ok: true }), ok: true, t: j + 1 }); });
      item.answer.forEach((x, i) => { if (x === '?') steps.push({ at: 'p' + i, show: row(d, i, '?', null), ok: true, t: 'open' }); });
      return { say: this.why(item), steps, work: { marks: item.answer.slice() } };
    },
    refuted: (item, a) => { const h = hold(item.data, a); return h.stop === null ? null : { at: at(h.stop) }; },
    why: item => item.data.why,
    words(item, w) {
      const d = item.data;
      return (d.sign ? `A sign, always true: ${plain(d, d.sign, null)} ` : '') + d.people.map((x, i) => `${x.name}${x.has.length ? ', with ' + list(x.has.map(f => f === 'glasses' ? f : 'a ' + f)) : ''}, ${d.says[i].t === 'quiet' ? 'says nothing.' : 'says: ' + plain(d, d.says[i], i)}${w.marks[i] ? ` You say: ${{ T: 'never lies', L: 'lies', '?': 'can’t be known' }[w.marks[i]]}.` : ''}`).join(' ');
    },
    thumb(item, b) {
      const n = item.data.people.length, w = 160 / n;
      return `<svg viewBox="0 0 160 72" width="${b.w}" height="${b.h}">` + item.data.people.map((x, i) => K.person(x, item.answer[i]).replace('<svg class="tt-p"', `<svg x="${(w * i + (w - 40) / 2).toFixed(1)}" y="4" width="40" height="50"`)
        + `<text x="${(w * (i + 0.5)).toFixed(1)}" y="68" text-anchor="middle" font-size="13" font-weight="700">${{ T: '✓', L: '✗', '?': '?' }[item.answer[i]]}</text>`).join('') + '</svg>';
    }
  });
  const bits = marks => marks.reduce((m, x, i) => m | (x === 'T' ? 1 << i : 0), 0);
  const ASK = K.ASK = 'Each one always lies or never does. Who is who?';
  K.ASKSIGN = 'Each always lies or never does. The sign is true. Who is who?';
})();
