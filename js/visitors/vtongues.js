/* Visitor: Strange languages. Four small pictures, each with what the speakers of an invented language say for it, and a fifth without words. The player builds the fifth sentence from word tiles.
   Every puzzle is another language with another habit. A picture is data: one or two groups { thing, n, size }, with two groups the first lies on the second.
   The cards are html in sizes that CSS counts from --ph (height of a picture) and --f (size of the words), so that `tell`, which gets no box, can hand out cards that fit. */
(function () {
  'use strict';
  const TR = globalThis.TR, esc = TR.esc, fs = () => (TR.ui && TR.ui.fs) || 1, MOST = 5, r1 = x => Math.round(x * 10) / 10;
  const g = (thing, n, size) => ({ thing, n: n || 1, size: size || null });

  /* shown: [picture, sentence tile by tile] · mean: what each tile stands for: [short word under the sentence when it is solved, "goes with …"] */
  const TONGUES = {
    v1: { shown: [[[g('fish', 2)], 'mako ne'], [[g('fish', 3)], 'mako do'], [[g('bird')], 'tili su'], [[g('bird', 3)], 'tili do']], ask: [g('bird', 2)], answer: 'tili ne', tiles: 'mako tili su ne do',
      mean: { mako: ['fish', 'fish'], tili: ['bird', 'birds'], su: ['one', 'one'], ne: ['two', 'two'], do: ['three', 'three'] }, why: 'The thing comes first, then how many: “tili” is bird and “ne” is two.' },
    v2: { shown: [[[g('fish')], 'pemu'], [[g('fish', 3)], 'pemu -k ga'], [[g('leaf', 3)], 'hali -k ga'], [[g('leaf', 2)], 'hali -k ti']], ask: [g('fish', 2)], answer: 'pemu -k ti', tiles: 'pemu hali -k ti ga',
      mean: { pemu: ['fish', 'fish'], hali: ['leaf', 'leaves'], '-k': ['more', 'more than one'], ti: ['two', 'two'], ga: ['three', 'three'] }, why: 'They say it twice: “-k” for more than one, then the number. So two fish is “pemu-k ti”.' },
    v3: { shown: [[[g('star', 3)], 'ne su'], [[g('star', 4)], 'ne ne'], [[g('star', 6)], 'ne ne ne'], [[g('star', 7)], 'ne ne ne su']], ask: [g('star', 5)], answer: 'ne ne su', tiles: 'ne su',
      mean: { ne: ['2', 'two'], su: ['1', 'one'] }, why: 'They count in twos: “ne” is two, “su” is the one left over. Five is two and two and one.' },
    v4: { shown: [[[g('fish', 1, 'big')], 'lu mako'], [[g('fish', 2, 'big')], 'lu -t mako -t'], [[g('bird', 1, 'small')], 'pi tili'], [[g('fish', 2, 'small')], 'pi -t mako -t']], ask: [g('bird', 2, 'big')], answer: 'lu -t tili -t', tiles: 'lu pi mako tili -t',
      mean: { lu: ['big', 'big'], pi: ['small', 'small'], mako: ['fish', 'fish'], tili: ['bird', 'birds'], '-t': ['two', 'two'] }, why: 'With two of a thing, “-t” hangs on both words, on the size and on the thing: “lu-t tili-t”.' },
    v5: { shown: [[[g('cup'), g('stone')], 'noka ruko wa'], [[g('stone'), g('cup')], 'ruko noka wa'], [[g('snake'), g('stone')], 'noka sisa wa'], [[g('cup'), g('snake')], 'sisa ruko wa']], ask: [g('snake'), g('cup')], answer: 'ruko sisa wa', tiles: 'noka ruko sisa wa',
      mean: { noka: ['stone', 'the stone'], ruko: ['cup', 'the cup'], sisa: ['snake', 'the snake'], wa: ['on', 'one thing on another'] }, why: 'They begin at the bottom. What lies below is named first and “wa” closes the sentence: cup, snake, on.' },
    v6: { shown: [[[g('bird', 1, 'big')], 'tili lu- -li'], [[g('fish', 1, 'small')], 'mako pi- -ko'], [[g('stone', 1, 'big')], 'noka lu- -ka'], [[g('stone', 1, 'small')], 'noka pi- -ka']], ask: [g('bird', 1, 'small')], answer: 'tili pi- -li', tiles: 'tili mako noka lu- pi- -li -ko -ka',
      mean: { tili: ['bird', 'birds'], mako: ['fish', 'fish'], noka: ['stone', 'stones'], 'lu-': ['big', 'big'], 'pi-': ['small', 'small'], '-li': ['', 'birds'], '-ko': ['', 'fish'], '-ka': ['', 'stones'] }, why: 'They rhyme! The size word ends like the thing: tili luli, mako piko, noka pika. So a small bird is “tili pili”.' },
    v7: { shown: [[[g('bird'), g('stone')], 'tili noka ka'], [[g('bird', 2), g('stone')], 'tili -ne noka ka'], [[g('fish'), g('stone', 2)], 'mako noka -ne ka'], [[g('stone'), g('fish')], 'noka mako ka']], ask: [g('stone', 2), g('fish')], answer: 'noka -ne mako ka', tiles: 'tili noka mako -ne ka',
      mean: { tili: ['bird', 'birds'], noka: ['stone', 'stones'], mako: ['fish', 'fish'], '-ne': ['two', 'two'], ka: ['on', 'one thing on another'] }, why: 'What lies on top comes first, and “-ne” hangs on the thing there are two of: “noka-ne mako ka”.' },
    v8: { shown: [[[g('leaf', 1, 'big')], 'ru wena'], [[g('leaf', 1, 'small')], 'mi wena'], [[g('hat', 1, 'small')], 'mi tupa'], [[g('star', 1, 'big')], 'ru dova']], ask: [g('hat', 1, 'big')], answer: 'ru tupa', tiles: 'ru mi wena tupa dova',
      mean: { ru: ['big', 'big'], mi: ['small', 'small'], wena: ['leaf', 'leaves'], tupa: ['hat', 'hats'], dova: ['star', 'stars'] }, why: 'Size comes first: “ru” is big and “tupa” is the hat.' }
  };
  const cut = s => s.split(' ');
  const part = (k, i) => { const t = TONGUES[k]; return { ask: 'What do they say here for the last picture? Build it from the words.', retry: false, answer: cut(t.answer), data: { shown: t.shown.map(([pic, say]) => ({ pic, say: cut(say) })), ask: t.ask, tiles: cut(t.tiles), mean: t.mean, why: t.why.replace(/(“[a-z]*-)(?=[a-z])/g, '$1\u2060'), who: i } }; };

  /* ---------- how a row of tiles reads ---------- */
  /** Tiles to written words: "pemu -k" is pemu-k, "lu- -li" is luli. [{ tiles, text }] */
  function spoken(row) {
    const out = [];
    row.forEach((t, i) => {
      const last = out[out.length - 1], before = i ? row[i - 1] : '';
      if (last && before.endsWith('-') && t.startsWith('-')) { last.tiles.push(t); last.text = last.text.slice(0, -1) + t.slice(1); }
      else if (last && (before.endsWith('-') || t.startsWith('-'))) { last.tiles.push(t); last.text += t; }
      else out.push({ tiles: [t], text: t });
    });
    return out;
  }
  const line = row => spoken(row).map(w => w.text).join(' ');
  const PL = { fish: 'fish', leaf: 'leaves' }, noun = p => { const many = p.n > 1; return `${many ? p.n : 'a'}${p.size ? ' ' + p.size : ''} ${many ? PL[p.thing] || p.thing + 's' : p.thing}`; }, told = pic => pic.map(noun).join(' on ');

  /* ---------- pictures, each thing in a square of 40; top and bottom say where others can lie ---------- */
  const DRAW = {
    fish: [11, 30, '<path class="vtongues-a" d="M29 20.500 38 12v17z"/><path class="vtongues-a" d="M3 20.500C9 9 24 8 31 20.500 24 33 9 32 3 20.500z"/><path class="vtongues-l" d="M14 14q4 6.500 0 13"/><circle class="vtongues-d" cx="9.500" cy="18.500" r="1.700"/>'],
    bird: [5, 37, '<path class="vtongues-l" d="M19 29v8M24 29v8"/><path class="vtongues-b" d="M7 12 1.500 14.500 7 16z"/><path class="vtongues-b" d="M6.500 13C6.500 7.500 10 5 13.500 5s6.500 3 6.500 7c4 2.500 11 2.500 18.500-1.500C38 23 31 31 21 31S6.500 24 6.500 13z"/><path class="vtongues-l" d="M17 19q6 6.500 13-.5"/><circle class="vtongues-d" cx="12.500" cy="11" r="1.700"/>'],
    stone: [13, 36, '<path class="vtongues-s" d="M3 36C1 27 6 17 16 14.500 26 11 35 17 37 27q1.500 5 0 9z"/><path class="vtongues-l" d="M11 24l6-3M24 30l7-2"/>'],
    cup: [9, 36, '<path class="vtongues-l thick" d="M29 15h2.500c6 0 6 11 0 11H28"/><path class="vtongues-c4" d="M7 9h23v18q0 9-9 9h-5q-9 0-9-9z"/><path class="vtongues-l" d="M7 15h23"/>'],
    snake: [17, 35, '<path class="vtongues-n1" d="M4 31c1-10 9-10 11-3s9 6 10-1 3-8 7-8"/><path class="vtongues-n2" d="M4 31c1-10 9-10 11-3s9 6 10-1 3-8 7-8"/><path class="vtongues-l" d="M36.500 18.500l3-1.500M36.500 18.500l3 1.500"/><circle class="vtongues-d" cx="33" cy="18" r="1.500"/>'],
    leaf: [6, 36, '<path class="vtongues-c3" d="M8 32C2 14 16 5 36 6 37 25 26 38 8 32z"/><path class="vtongues-l" d="M4 36 27 14M14 26l.5-9M20 20.500l9 1"/>'],
    star: [3, 36, '<path class="vtongues-y" d="M20 3l5 11 12 1.300-9 8.200 2.600 12L20 29.500 9.400 35.500 12 23.500 3 15.300 15 14z"/>'],
    hat: [8, 34, '<path class="vtongues-c4" d="M11 29V9.500q9-3 18 0V29z"/><path class="vtongues-f" d="M11 23h18v6H11z"/><path class="vtongues-c4" d="M2 29h36v5H2z"/>']
  };
  const put = (thing, x, base, s, wide) => `<g transform="translate(${r1(x)},${r1(base - DRAW[thing][1] * s)}) scale(${r1(s * (wide || 1) * 100) / 100},${s})">${DRAW[thing][2]}</g>`;
  const SIZE = { big: 1.05, small: 0.56 }, W = 116, H = 60;
  /** One picture in a box of 116 × 60. Groups side by side stand on one line, the second group carries the first. */
  function scene(pic) {
    if (pic.length === 1) {
      const p = pic[0];
      if (p.thing === 'star' && p.n > 2) { const up = Math.ceil(p.n / 2), rows = p.n > 3 ? [up, p.n - up] : [p.n], s = 0.66, w = 27; return rows.map((n, r) => Array.from({ length: n }, (_, i) => put('star', W / 2 - n * w / 2 + i * w + 0.5, rows.length > 1 ? 27 + r * 29 : 42, s)).join('')).join(''); }
      const s = SIZE[p.size] || 0.82, w = 40 * s + 3;
      return `<path class="vtongues-g" d="M8 57.500H108"/>` + Array.from({ length: p.n }, (_, i) => put(p.thing, W / 2 - p.n * w / 2 + i * w + 1.5, 57, s)).join('');
    }
    const [a, b] = pic, s = 0.78, bw = b.n > 1 ? 40 * s + 2 : 40 * s * (a.n > 1 ? 1.75 : 1.25), aw = 40 * s + 1, top = 57 - (DRAW[b.thing][1] - DRAW[b.thing][0]) * s;
    return `<path class="vtongues-g" d="M8 57.500H108"/>` + Array.from({ length: b.n }, (_, i) => put(b.thing, W / 2 - b.n * bw / 2 + i * bw, 57, s, b.n > 1 ? 1 : a.n > 1 ? 1.75 : 1.25)).join('') + Array.from({ length: a.n }, (_, i) => put(a.thing, W / 2 - a.n * aw / 2 + i * aw, top + (b.thing === 'stone' || b.thing === 'fish' ? 2.5 : b.thing === 'snake' ? 3 : 0), s)).join('');
  }
  const rows = pic => pic[0].thing === 'star' && pic[0].n > 3;
  /** The frame that all pictures of a language share: as wide and as high as the largest of them needs. */
  function frame(d) {
    const pics = d.shown.map(s => s.pic).concat([d.ask]), high = pic => rows(pic) ? H : pic.length > 1 ? H : 61 - (57 - (DRAW[pic[0].thing][1] - DRAW[pic[0].thing][0]) * (SIZE[pic[0].size] || 0.82)) + 1;
    return { w: Math.min(W, Math.max(...pics.map(span))), h: Math.min(H, Math.ceil(Math.max(...pics.map(high)))) };
  }
  const picture = (d, pic) => { const z = frame(d); return `<svg class="vtongues-pic" viewBox="${(W - z.w) / 2} ${H - z.h} ${z.w} ${z.h}" aria-hidden="true">${scene(pic)}</svg>`; };
  /** How wide a picture really is. The last one is cut to that, so that it has the same scale as the others and leaves room for the sentence. */
  const span = pic => Math.min(W, 10 + Math.max(...pic.map((p, i) => p.thing === 'star' && p.n > 2 ? Math.ceil(p.n / 2) * 27 : p.n * (pic.length > 1 ? 34 : 40 * (SIZE[p.size] || 0.82) + 3)), pic.length > 1 ? 56 : 40));
  const slim = (d, pic) => { const w = Math.round(span(pic)), h = frame(d).h; return `<svg class="vtongues-pic" viewBox="${(W - w) / 2} ${H - h} ${w} ${h}" aria-hidden="true">${scene(pic)}</svg>`; };

  /* ---------- who speaks: one little creature per language ---------- */
  const eye = (x, y) => `<circle class="vtongues-w" cx="${x}" cy="${y}" r="3.600"/><circle class="vtongues-d" cx="${x - 1}" cy="${y}" r="1.600"/>`, mouth = (x, y) => `<ellipse class="vtongues-m" cx="${x}" cy="${y}" rx="4" ry="3"/>`;
  const FOLK = [
    `<path class="vtongues-l" d="M20 9V3"/><circle class="vtongues-m" cx="20" cy="3" r="2.500"/><circle class="vtongues-a" cx="20" cy="24" r="15"/>${eye(14, 20)}${eye(24, 20)}${mouth(18, 30)}`,
    `<path class="vtongues-b" d="M5 39V14q0-6 6-6h18q6 0 6 6v25z"/><path class="vtongues-l" d="M10 8 7 2M30 8l3-6"/>${eye(19, 19)}${mouth(18, 30)}`,
    `<path class="vtongues-c3" d="M20 3 37 39H3z"/>${eye(15, 24)}${eye(23, 24)}${mouth(18, 33)}`,
    `<path class="vtongues-c4" d="M4 39C2 16 10 6 20 6s18 10 16 33l-5-4-5 4-6-4-5 4-6-4z"/>${eye(14, 18)}${eye(24, 18)}${mouth(18, 27)}`,
    `<path class="vtongues-y" d="M6 16 3 4l10 6h14l10-6-3 12v13q0 10-14 10T6 29z"/>${eye(14, 21)}${eye(24, 21)}${mouth(19, 31)}`,
    `<path class="vtongues-a" d="M8 39V16C8 1 32 1 32 16v23z"/>${eye(12, 15)}${eye(20, 13)}${eye(28, 15)}${mouth(19, 27)}`,
    `<ellipse class="vtongues-b" cx="20" cy="26" rx="18" ry="13"/><path class="vtongues-l" d="M12 14V6M27 14V6"/>${eye(12, 6)}${eye(27, 6)}${mouth(18, 28)}`,
    `<path class="vtongues-c3" d="M20 4c10 7 16 14 16 22 0 9-7 13-16 13S4 35 4 26C4 18 10 11 20 4z"/>${eye(14, 22)}${eye(23, 22)}${mouth(18, 32)}`
  ];
  const speaker = i => `<svg class="vtongues-who" viewBox="0 0 40 42" aria-hidden="true">${FOLK[i % FOLK.length]}</svg>`;

  /* ---------- cards; `known` are the tiles that are explained so far (only in the solution) ---------- */
  function said(d, row, known) {
    if (!known) return `<span class="vtongues-said">${esc(line(row))}</span>`;
    const order = [...new Set(d.answer)];
    return `<span class="vtongues-said vtongues-gloss">${spoken(row).map(w => { const parts = w.tiles.map(t => ({ t, on: known.includes(t), c: order.indexOf(t) })), solid = w.tiles.length === 2 && w.tiles[0].endsWith('-') && w.tiles[1].startsWith('-');
      return `<span class="vtongues-word"><b>${parts.map(p => `<span class="${p.on && p.c >= 0 ? 'vtongues-k' + p.c : ''}">${esc(solid ? p.t.replace('-', '') : p.t)}</span>`).join('')}</b><i>${esc(parts.filter(p => p.on && d.mean[p.t][0]).map(p => d.mean[p.t][0]).join(' · ')) || '&nbsp;'}</i></span>`; }).join('')}</span>`;
  }
  /** How wide a sentence is, in letters; with the meanings under it a short word can need the room of its meaning. */
  const wide = (d, row, known) => { if (!known) return line(row).length; const w = spoken(row); return w.reduce((t, x) => t + Math.max(x.text.length, x.tiles.map(p => d.mean[p][0]).filter(Boolean).join(' · ').length * 0.72), 0) + (w.length - 1) * 0.8; };
  const card = (d, i, known) => picture(d, d.shown[i].pic) + said(d, d.shown[i].say, known);
  const asked = (d, row, known) => `${slim(d, d.ask)}<span class="vtongues-bubble">${row.length ? `<span class="vtongues-fit" style="--c:${Math.max(6, wide(d, row, known)).toFixed(1)}">${said(d, row, known)}</span>` : '<span class="vtongues-q">?</span>'}</span>${speaker(d.who)}`;
  const all = item => Object.assign({}, item.data, { answer: item.answer });

  /* ---------- what is wrong with a row: the first shown sentence that it contradicts, and one true sentence ---------- */
  const NUM = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'], times = n => n === 1 ? 'once' : n === 2 ? 'twice' : NUM[n] + ' times', count = (row, t) => row.filter(x => x === t).length;
  function wrong(item, row) {
    const d = item.data, A = item.answer; if (TR.same(row, A)) return null; if (!row.length) return { card: 0, say: 'There is no word yet.' };
    const at = f => Math.max(0, d.shown.findIndex(f));
    if (d.ask[0].thing === 'star') { const v = count(row, 'ne') * 2 + count(row, 'su'), n = d.ask[0].n; return v !== n ? { card: count(row, 'su') ? 0 : 1, say: `That makes ${NUM[v]}, and there are ${NUM[n]} stars.` } : { card: 0, say: `That makes ${NUM[n]}, but they take twos first and “su” last.` }; }
    const extra = row.find(t => !A.includes(t)); if (extra) return { card: at(s => s.say.includes(extra)), say: `“${extra}” goes with ${d.mean[extra][1]}, and that isn’t in the last picture.` };
    const miss = A.find(t => !row.includes(t)); if (miss) return { card: at(s => s.say.includes(miss)), say: `“${miss}” is missing. It goes with ${d.mean[miss][1]}.` };
    const off = A.find(t => count(A, t) !== count(row, t)); if (off) return { card: at(s => count(s.say, off) === count(A, off)), say: `“${off}” is there ${times(count(row, off))}. They would say it ${times(count(A, off))}.` };
    return { card: at(s => s.say.length === Math.max(...d.shown.map(x => x.say.length))), say: 'The right pieces, but the first four sentences put them in another order.' };
  }

  const place = TR.place({
    id: 'vtongues', name: 'Strange languages', version: 1, visitor: true,
    how: 'Tap words to put them in a row; tap a word in the row to take it out. A word can be used more than once, and a piece with a dash joins its neighbour.',
    levels: ['Language 1', 'Language 2', 'Language 3', 'Language 4', 'Language 5', 'Language 6'],
    script: Object.fromEntries(Object.keys(TONGUES).map((k, i) => [k, () => part(k, i)])),
    start: () => ({ row: [] }),
    plate(item, work, box) {
      const F = fs(), d = all(item), w = Math.min(box.w, box.h < 420 ? 480 : 620), known = work.told ? d.tiles : null, cw = (w - 6) / 2, longest = Math.max(...d.shown.map(s => wide(d, s.say, known)));
      const f = Math.min(18 * F * (box.h > 400 && w > 330 ? 1.12 : 1), (cw - 14) / (longest * (known ? 0.585 : 0.565))), gl = known ? Math.max(10.5, f * 0.68) * 1.2 : 0, words = f * 1.25 + gl + 8;
      const z = frame(d), ph = Math.max(34, Math.min((box.h - 12 - 2 * (words + 8) - 10) / 3.02, (cw - 12) * z.h / z.w, z.h * 1.95, w * 0.36 * z.h / span(d.ask))), pw = ph * span(d.ask) / z.h, who = Math.min(ph * 0.92, 58, w * 0.15), bw = w - pw - who - 40;
      return `<div class="vtongues-p" style="width:${r1(w)}px;--ph:${r1(ph)}px;--who:${r1(who)}px;--f:${r1(f)}px;--bw:${r1(bw)}px">${d.shown.map((s, i) => `<div class="vtongues-card" data-at="c${i}">${card(d, i, known)}</div>`).join('')}<div class="vtongues-card vtongues-ask" data-at="ask">${asked(d, work.row, known)}</div></div>`;
    },
    tools(item, work) {
      const d = item.data, full = work.row.length >= MOST, two = d.tiles.length > 5, seen = {}, key = t => { seen[t] = (seen[t] || 0) + 1; return t + seen[t]; };
      return `<div class="vtongues-tools" style="grid-template-rows:minmax(44px,1fr) minmax(${two ? 93 : 44}px,${two ? 2 : 1}fr)"><div class="vtongues-row" role="group" aria-label="Your sentence">${Array.from({ length: MOST }, (_, i) => i < work.row.length ? `<button class="vtongues-tile vtongues-put" data-do="row${i}" data-k="${esc(key(work.row[i]))}" aria-label="${esc(work.row[i])}, word ${i + 1}. Take it out.">${esc(work.row[i])}</button>` : '<span class="vtongues-slot"></span>').join('')}</div><div class="vtongues-tray" role="group" aria-label="Words" style="grid-template-columns:repeat(${two ? 4 : d.tiles.length},1fr)">${d.tiles.map((t, i) => `<button class="key vtongues-tile" data-do="tile${i}"${full ? ' disabled' : ''} aria-label="${esc(t)}">${esc(t)}</button>`).join('')}</div></div>`;
    },
    toolsHeight(item, view) { const rows = item.data.tiles.length > 5 ? 3 : 2, k = view.wide ? 44 : view.h >= 700 || fs() > 1.2 ? 52 : 44; return rows * k + (rows - 1) * 5 + 6; },
    tap(item, work, id) {
      const m = /^(tile|row)(\d)$/.exec(id); if (!m) return work; const i = +m[2];
      if (m[1] === 'tile') return i < item.data.tiles.length && work.row.length < MOST ? { row: [...work.row, item.data.tiles[i]] } : work;
      return i < work.row.length ? { row: work.row.filter((_, j) => j !== i) } : work;
    },
    main: (item, work) => ({ label: 'Say it', ready: work.row.length > 0, final: true, why: 'Tap words to build the sentence first.' }),
    value: (item, work) => work.row.slice(),
    fill: (item, a) => ({ row: (a || []).slice() }),
    judge: (item, a) => ({ right: TR.same(a, item.answer) }),
    keys(item, work) { const k = {}; item.data.tiles.forEach((t, i) => { k[i + 1] = 'tile' + i; }); if (work.row.length) k.Delete = 'row' + (work.row.length - 1); return k; },
    run(item, a, work) {
      const bad = wrong(item, a), d = item.data, upTo = bad ? bad.card : d.shown.length - 1, steps = [];
      for (let i = 0; i < upTo + (bad ? 0 : 1); i++) steps.push({ at: 'c' + i, ok: true });
      if (bad) return { end: 'breaks', say: bad.say, steps: steps.concat({ at: 'c' + bad.card, ok: false }), work };
      return { end: 'right', say: `“${line(a)}”: ${told(d.ask)}.`, steps: steps.concat({ at: 'ask', ok: true }), work };
    },
    /** Piece by piece: the words that hold it get their meaning on every card, and the last sentence grows. */
    tell(item) {
      const d = all(item), steps = [], known = []; let t = 0;
      d.shown.forEach((s, i) => steps.push({ t, at: 'c' + i, show: card(d, i, known.slice()), ok: true })); steps.push({ t, at: 'ask', show: asked(d, [], known), ok: true });
      item.answer.forEach((p, n) => { t++; if (!known.includes(p)) { known.push(p); d.shown.forEach((s, i) => { if (s.say.includes(p)) steps.push({ t, at: 'c' + i, show: card(d, i, known.slice()), ok: true }); }); } steps.push({ t, at: 'ask', show: asked(d, item.answer.slice(0, n + 1), known.slice()), ok: true }); });
      if (known.length < d.tiles.length) { t++; d.shown.forEach((s, i) => { if (s.say.some(x => !known.includes(x))) steps.push({ t, at: 'c' + i, show: card(d, i, d.tiles), ok: true }); }); steps.push({ t, at: 'ask', show: asked(d, item.answer, d.tiles), ok: true }); }
      return { say: place.why(item), steps, work: { row: item.answer.slice(), told: true } };
    },
    refuted(item, a) { const b = wrong(item, a || []); return b ? { at: 'c' + b.card } : null; },
    why: item => item.data.why,
    words(item, work) { const d = item.data; return `${d.shown.map(s => `For ${told(s.pic)} they say: ${line(s.say)}.`).join(' ')} The last picture: ${told(d.ask)}. ${work.row.length ? `Your sentence: ${line(work.row)}.` : 'No words yet.'}`; },
    thumb(item, box) { const s = line(item.answer), f = Math.min(26, 146 / (s.length * 0.58)); return `<svg viewBox="0 0 152 106" width="${box.w}" height="${box.h}" aria-hidden="true"><g class="vtongues-th" transform="translate(12,2) scale(1.1)">${scene(item.data.ask)}</g><text x="76" y="95" text-anchor="middle" font-size="${r1(f)}" font-weight="750">${esc(s)}</text></svg>`; },
    /** The first page: somebody says something about a moon. */
    cover: () => ART.replace('<svg ', '<svg viewBox="0 0 300 200" '),
    picture: box => ART.replace('<svg ', `<svg viewBox="0 0 300 200" width="${box.w}" height="${box.h}" `)
  });
  const ART = `<svg aria-hidden="true"><path class="vtongues-paper" d="M22 40h96v96H22z"/><path class="vtongues-y" transform="translate(70 88) scale(2.200)" d="M5-13A14 14 0 1 0 13 6 11 11 0 0 1 5-13z"/><path class="vtongues-paper" d="M158 24h116q14 0 14 14v34q0 14-14 14h-22l-14 20-4-20h-76q-14 0-14-14V38q0-14 14-14z"/><text class="vtongues-art" x="216" y="65" text-anchor="middle" font-size="30" font-weight="750">fuba?</text><g transform="translate(196 108) scale(2.050)">${FOLK[2]}</g></svg>`;
})();
