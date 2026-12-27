/* Probe the box: feed a machine with a hidden rule, watch, then say what it does with something you could not feed it.

   item.data = { kind: 'num' | 'lamp' | 'abc' | 'tray' | 'beat', look: [body, face, colour, roof], lib, rule, door (the rule behind the trap),
                 pad: what can be fed, holes: what is asked and can't be fed, shut: numbers beside the question that can't be fed either, y: null | 'lamp' | 'dial' | 'die', cards, reset: true if the box remembers,
                 shown: feeds that stand there at the start, tests: how many the player may add, good: tests that settle it,
                 ask: { seq: feeds after a fresh start, want: [positions asked for] }, why, win, note? }
   work = { fed: feeds of the player, x, y: what is chosen now, mode: 'test' | 'ask', a: [answers], old: [1 = an answer from before: pale, the first digit replaces it], i: which answer is being filled, more: extra tests, plus: [positions the app fed], fresh, fixed }
   item.daily === true: as many tests as the tape can hold. */
(function () {
  'use strict';
  const TR = globalThis.TR, W = TR.worlds.machines, ROOM = 22;
  const D = it => it.data, seqOf = (it, w) => D(it).shown.concat(w ? w.fed : []), feeds = s => s.filter(q => q !== 'r');
  const truth = (it, seq) => W.play(D(it).rule, seq);
  const askOuts = (it, rule) => { const o = W.play(rule, D(it).ask.seq); return D(it).ask.want.map(i => o[i]); };
  const own = w => feeds(w.fed).length;
  const left = (it, w) => it.daily && D(it).kind !== 'beat' ? Math.max(0, ROOM - 2 - D(it).ask.seq.length - seqOf(it, w).length) : D(it).tests + (w.more || 0) - own(w);
  const same = TR.same, words = s => s.split(/\s+/).length;
  const num = D => D.kind === 'num' || D.kind === 'tray';
  const name = (d, f) => d.kind === 'tray' ? 'this tray' : d.y === 'die' ? f[0] + ' and ' + f[1] : d.y === 'lamp' ? `${f[0]}, lamp ${f[1] ? 'on' : 'off'}` : d.y === 'dial' ? `${f[0]}, dial ${f[1]}` : String(f[0]);
  const isAsked = (d, f) => d.y === 'die' ? d.ask.seq.some(q => q !== 'r' && (same(q, f) || same(q, [f[1], f[0]]))) : d.kind === 'num' || d.kind === 'lamp' || d.kind === 'abc' ? d.holes.includes(f[0]) : false;
  const done = (it, w, f) => !D(it).reset && D(it).kind !== 'beat' && seqOf(it, w).some(q => same(q, f));     // it stands on the tape already
  const feedNow = (it, w) => { const d = D(it); return w.x === null ? null : d.kind === 'tray' ? [d.pad[w.x]] : d.y === 'die' ? (w.y ? [w.x, w.y] : null) : d.y ? [w.x, w.y] : [w.x]; };
  const pool = it => { const d = D(it), ys = d.y === 'lamp' ? [0, 1] : d.y === 'dial' ? [1, 2, 3] : d.y === 'die' ? [1, 2, 3, 4, 5, 6] : null, out = []; if (d.kind === 'beat') return [[1], [0]]; for (const x of d.pad) { if (d.kind === 'tray') out.push([x]); else if (ys) { for (const y of ys) out.push([x, y]); } else out.push([x]); } return out.filter(f => !isAsked(d, f)); };

  /* ---------- pictures ---------- */
  const letter = o => `<svg viewBox="0 0 30 30"><g class="bulb lit-on"><circle cx="15" cy="15" r="11.5"/><text x="15" y="20" text-anchor="middle" font-size="14.5" font-weight="800">${'ABC'[o]}</text></g></svg>`;
  const inHtml = (d, f) => d.kind === 'tray' ? `<svg viewBox="0 0 50 34">${W.pieces(f[0][0], f[0][1], 50, 34, 9)}</svg>` : d.kind === 'beat' ? (f[0] ? '<i class="mx-press"></i>' : '<i class="mx-wait"></i>') : d.y === 'die' ? `<svg viewBox="0 0 30 30">${W.die(15, 15, 25, f[0])}</svg>` : f[0];
  const yHtml = (d, f, tick) => d.kind === 'beat' ? tick : d.y === 'lamp' ? `<svg viewBox="0 0 30 26">${W.bulb(15, 15, 7.5, f[1])}</svg>` : d.y === 'dial' ? `<u>${f[1]}</u>` : d.y === 'die' ? `<svg viewBox="0 0 30 30">${W.die(15, 15, 25, f[1])}</svg>` : '';
  const outHtml = (d, o, f) => o === '?' || o === null || o === undefined ? (d.kind === 'tray' && f ? `<svg viewBox="0 0 50 34">${W.pieces(f[0][2], 0, 26, 34, 9)}<text x="38" y="24" text-anchor="middle" font-size="18" font-weight="700">?</text></svg>` : '?')
    : d.kind === 'lamp' || d.kind === 'beat' ? `<svg viewBox="0 0 34 30">${W.bulb(17, 18, 8.5, o)}</svg>` : d.kind === 'abc' ? letter(o) : d.kind === 'tray' ? `<svg viewBox="0 0 50 34">${W.pieces(f[0][2], o, 50, 34, 9)}</svg>` : o;
  const TICK = '<svg viewBox="0 0 24 24" class="mx-ok"><path d="m5 13 5 5L19 7"/></svg>';
  const saysHtml = (d, o) => d.kind === 'lamp' || d.kind === 'beat' ? `<em><svg viewBox="0 0 34 30">${W.bulb(17, 18, 8.5, o)}</svg></em>` : `<em>${d.kind === 'abc' ? 'ABC'[o] : o}</em>`;
  /** One strip of the tape. tag: null, 'ok', or what the player's machine says. */
  const cells = (d, f, o, tag, tick) => (d.y || d.kind === 'beat' ? `<i class="y">${yHtml(d, f, tick)}</i>` : '') + `<b class="in">${inHtml(d, f)}</b><b class="out">${outHtml(d, o, f)}</b><i class="ys">${tag === 'ok' ? TICK : tag === undefined || tag === null ? '' : typeof tag === 'object' ? tag.note : saysHtml(d, tag)}</i>`;

  const answerAt = (it, w, j) => w.mode === 'ask' ? w.a[j] : null;
  function columns(it, w) {
    const d = D(it), seq = seqOf(it, w), outs = truth(it, seq), n = d.shown.length, list = []; let tick = 0;
    seq.forEach((f, i) => {
      if (f === 'r') { list.push({ sep: true, k: 't' + i }); tick = 0; return; }
      tick++; const mine = i >= n;
      list.push({ k: 't' + i, cls: (mine ? 'mine' : '') + (w.plus && w.plus.includes(i - n) ? ' plus' : '') + (mine && w.fresh && i === seq.length - 1 ? ' print' : ''), html: cells(d, f, outs[i], null, tick) });
    });
    const l = left(it, w), blanks = it.daily ? 1 : d.kind === 'beat' ? d.ask.from - 1 - tick : Math.max(1, l);
    for (let i = 0; i < blanks; i++) list.push({ k: i ? 'b' + i : 'more', cls: 'blank' + (i < l && w.mode === 'test' ? '' : ' dim'), html: d.kind === 'beat' ? `<i class="y">${tick + i + 1}</i><b class="in"></b><b class="out"></b><i class="ys"></i>` : '' });
    if (d.reset) list.push({ sep: true, k: 'qs' });
    let j = 0; d.ask.seq.forEach((f, i) => {
      if (d.kind === 'beat' && i < d.ask.from - 1) return;
      const at = d.ask.want.indexOf(i);
      if (at < 0) return list.push({ k: 'lead' + i, cls: 'lead', html: (d.y ? `<i class="y">${yHtml(d, f)}</i>` : '') + `<b class="in">${inHtml(d, f)}</b><b class="out">·</b><i class="ys"></i>` });
      const v = answerAt(it, w, j); list.push({ k: 'q' + j, cls: 'ask' + (v !== null && w.old && w.old[j] ? ' old' : '') + (w.mode === 'ask' && w.i === j && d.ask.want.length > 1 && d.kind !== 'beat' ? ' now' : ''), html: cells(d, f, v === null ? '?' : v, null, i + 1) }); j++;
    });
    return list;
  }
  /** How the tape is cut into rows so that everything fits. */
  function layout(it, list, box) {
    const d = D(it), lab = 36, free = box.w - lab - 2, sep = 14, wide = d.kind === 'tray', lo = wide ? 44 : d.kind === 'beat' ? 24 : 26, hi = wide ? 64 : box.h > 420 ? 50 : 42, extra = (d.y === 'die' ? 1 : 0), yh = d.y === 'die' ? 0 : d.y || d.kind === 'beat' ? (box.h > 420 ? 22 : 18) : 0, ys = box.h > 420 ? 25 : 19;
    const firstAsk = list.findIndex(c => /^(qs|q0|lead0)$/.test(c.k)), wd = (c, cw) => c.sep ? sep : cw, unit = cw => TR.sum(list.slice(firstAsk).map(c => wd(c, cw)));
    const cut = cw => { const rows = [[]]; let x = 0; list.forEach((c, i) => { const over = i === firstAsk && unit(cw) <= free ? x + unit(cw) > free + 0.5 : x + wd(c, cw) > free + 0.5; if (over && rows[rows.length - 1].length) { rows.push([]); x = 0; } rows[rows.length - 1].push(c); x += wd(c, cw); }); return rows; };
    const most = box.h > 420 ? 2 : 1; let best = null;
    for (let R = 1; R <= 4 && !best; R++) for (let cw = hi; cw >= lo; cw--) if (cut(cw).length <= R) { if (R < most && cw < 34 && !wide) break; best = { cw, rows: cut(cw) }; break; }
    if (!best) best = { cw: lo, rows: cut(lo) };
    const n = best.rows.length, room = box.h * (box.h < 300 ? 0.62 : 0.5) / n - yh - ys - 6;
    const ch = Math.floor(TR.clamp(room / (2 + extra), 19, box.h > 420 ? 40 : 32));
    return Object.assign(best, { ch, yh, ys, lab, sep });
  }
  function tapeHtml(it, w, box) {
    const d = D(it), list = columns(it, w), L = layout(it, list, box), y = d.y === 'die' ? `<i class="in"></i>` : L.yh ? `<i class="y">${d.kind === 'beat' ? 'tick' : d.y}</i>` : '';
    return `<div class="mx-tape${d.y === 'die' ? ' dice' : ''}${d.kind === 'tray' ? ' trays' : ''}" style="--cw:${L.cw}px;--ch:${L.ch}px;--yh:${L.yh}px;--ys:${L.ys}px;--cf:${Math.floor(Math.min(L.ch * 0.64, L.cw * 0.52, 23))}px">` + L.rows.map(row => `<div class="mx-row"><div class="mx-lab">${y}<i class="in">${d.kind === 'beat' ? 'press' : 'in'}</i><i class="out">${num(d) ? 'out' : 'lamp'}</i><i class="ys"></i></div>` +
      row.map(c => c.sep ? `<div class="mx-sep"><i>↺</i></div>` : `<div class="mx-col ${c.cls || ''}" data-at="${c.k}" data-k="${c.k}">${c.html}</div>`).join('') + '</div>').join('') + '</div>';
  }
  const mach = (it, o, cls) => { const d = D(it); return W.draw(Object.assign({ look: d.look, kind: d.kind, y: d.y, cards: d.cards ? d.cards.map(c => c.t) : null, reset: d.reset }, o), cls); };
  const trayOut = (d, f, v) => v === null || v === undefined ? null : d.kind === 'tray' ? [f[0][2], v] : v;
  const big = s => s[0].toUpperCase() + s.slice(1);
  const cap = (html, cls) => `<span class="${cls || ''}">${html}</span>`;
  const askAt = (it, j) => D(it).ask.seq[D(it).ask.want[j]];
  function plate(it, w, box) {
    const d = D(it); let o, text;
    if (w.mode === 'ask') {
      const f = askAt(it, d.kind === 'beat' ? 0 : w.i), v = w.a[w.i];
      o = { feed: d.kind === 'beat' ? null : f, yv: f[1], out: d.kind === 'beat' ? null : trayOut(d, f, v === null ? (num(d) ? '?' : null) : v) };
      text = d.kind === 'beat' ? 'Now it runs on by itself.' : d.reset ? 'It starts again, and now you can’t see.' : 'Now you can’t see what comes out.';
    } else {
      const seq = seqOf(it, w), last = w.fresh ? seq[seq.length - 1] : null, f = feedNow(it, w), l = left(it, w);
      o = last ? { feed: last, move: true, yv: last[1], out: trayOut(d, last, truth(it, seq)[seq.length - 1]) } : { feed: f || (d.y === 'die' && w.x ? [w.x] : null), yv: w.y, out: null };
      const word = l === 1 ? 'test' : 'tests', feedIt = d.kind === 'beat' ? 'Press or don’t press, and watch.' : 'Feed the box and watch.';
      text = it.daily ? (own(w) ? 'Test as often as you like.' : 'Feed the box as often as you like.') : l < 1 ? 'No tests left. Tap Predict.' : own(w) ? `<b>${l}</b> ${word} left.` : `${feedIt} You have <b>${l}</b> ${word}.`;
    }
    return `<div class="mx" style="width:${Math.floor(box.w)}px;height:${Math.floor(Math.min(box.h, box.w > 480 ? 430 : 460))}px"><div class="mx-m" data-at="m">${mach(it, o, w.mode === 'ask' && w.old && w.old[w.i] ? 'old' : '')}</div><div class="mx-cap" data-at="cap">${cap(text)}</div>${tapeHtml(it, w, box)}</div>`;
  }

  /* ---------- the lower part ---------- */
  const key = (id, html, on, off, cls, label) => `<button class="key ${cls || ''}${on ? ' on' : ''}" data-do="${id}"${off ? ' disabled' : ''}${label ? ` aria-label="${label}"` : ''}${on ? ' aria-pressed="true"' : ''}>${html}</button>`;
  const hole = html => `<span class="mx-hole" aria-hidden="true">${html}</span>`;
  function tools(it, w) {
    const d = D(it), l = left(it, w);
    if (w.mode === 'test') {
      const f = feedNow(it, w), can = f && l > 0 && !isAsked(d, f) && !done(it, w, f), go = `<button class="key mx-feed" data-do="feed"${can ? '' : ' disabled'}>Feed</button>`;
      if (d.kind === 'beat') return `<div class="mx-big">${key('press', '<i class="mx-press"></i><span>Press</span>', false, l < 1, 'tall')}${key('wait', '<i class="mx-wait"></i><span>Don’t press</span>', false, l < 1, 'tall')}</div><div class="mx-foot"><span class="mx-hint">One tick each time.</span></div>`;
      if (d.kind === 'tray') return `<div class="mx-pad trays">${d.pad.map((t, i) => key('x' + i, `<svg viewBox="0 0 90 34">${W.pieces(t[0], t[1], 90, 34, 11)}</svg>`, w.x === i, l < 1 || done(it, w, [t]), '', `${t[0]} squares and ${t[1]} dots`)).join('')}</div><div class="mx-foot"><span class="mx-hint">Choose a tray.</span>${go}</div>`;
      if (d.y === 'die') return `<div class="mx-pad six">${[1, 2, 3, 4, 5, 6].map(n => key('x' + n, `<svg viewBox="0 0 34 34">${W.die(17, 17, 28, n)}</svg>`, w.x === n, l < 1, '', 'first die ' + n)).join('')}${[1, 2, 3, 4, 5, 6].map(n => key('y' + n, `<svg viewBox="0 0 34 34">${W.die(17, 17, 28, n)}</svg>`, w.y === n, l < 1, '', 'second die ' + n)).join('')}</div><div class="mx-foot"><span class="mx-hint">${f && isAsked(d, f) ? (d.ask.seq.some(q => same(q, f)) ? 'That is the question.' : 'The question has the same two dice.') : f && done(it, w, f) ? 'That one stands there already.' : 'Choose two dice.'}</span>${go}</div>`;
      const lo = d.span[0], hi = d.span[1], per = hi - lo + 1 > 12 ? 7 : 6; let keys = '';
      for (let n = lo; n <= hi; n++) keys += d.holes.includes(n) ? hole(n) : d.shut && d.shut.includes(n) ? `<span class="mx-hole shut" aria-hidden="true">${n}</span>` : d.pad.includes(n) ? key('x' + n, n, w.x === n, l < 1 || (!d.y && done(it, w, [n])), 'num') : '';
      const y = d.y === 'lamp' ? `<button class="key mx-sw${w.y ? ' lit' : ''}" data-do="y" aria-pressed="false"><svg viewBox="0 0 30 26">${W.bulb(15, 15, 7.5, w.y)}</svg><span>lamp ${w.y ? 'on' : 'off'}</span></button>` : d.y === 'dial' ? [1, 2, 3].map(n => key('y' + n, n, w.y === n, false, 'mx-dial', 'dial at ' + n)).join('') : d.reset ? `<button class="key mx-sw" data-do="again"${w.fed.length && w.fed[w.fed.length - 1] !== 'r' || (!w.fed.length && d.shown.length) ? '' : ' disabled'}><b>↺</b><span>start again</span></button>` : '';
      const hint = f && done(it, w, f) ? 'Stands there already.' : d.y === 'lamp' ? (!f ? 'Pick a number.' : isAsked(d, f) ? 'That is the question.' : '') : d.y || d.reset ? '' : d.shut && d.shut.length ? `${d.holes.join(', ')}: the question. Grey: shut` : d.holes.length > 1 ? `${d.holes.join(', ')}: the question` : `${d.holes[0]} is the question`;
      return `<div class="mx-pad ${per === 7 ? 'seven' : 'six'}">${keys}</div><div class="mx-foot">${y}<span class="mx-hint">${hint}</span>${go}</div>`;
    }
    const n = d.ask.want.length, back = `<button class="key mx-back" data-do="back"${l > 0 ? '' : ' disabled'}>${l < 1 ? (n > 2 && d.kind !== 'beat' ? 'No tests' : 'No tests left') : n > 2 && d.kind !== 'beat' ? 'Test' : 'Test more'}</button>`;
    const q = n > 1 && d.kind !== 'beat' ? w.a.map((v, j) => `<button class="key mx-q${d.y === 'die' ? ' slim' : ''}${w.old && w.old[j] ? ' old' : ''}${w.i === j ? ' on' : ''}" data-do="q${j}" aria-label="question ${j + 1}"><span${d.y === 'die' ? ' class="two"' : ''}>${d.y === 'die' ? askAt(it, j).map(n => `<svg viewBox="0 0 30 30">${W.die(15, 15, 26, n)}</svg>`).join('') : askAt(it, j)[0]}</span>${v === null ? '<b>?</b>' : num(d) ? `<b>${v}</b>` : d.kind === 'abc' ? letter(v) : `<svg viewBox="0 0 34 30">${W.bulb(17, 18, 8.5, v)}</svg>`}</button>`).join('') : '';
    if (d.kind === 'beat') return `<div class="mx-big five">${w.a.map((v, j) => key('t' + j, `<svg viewBox="0 0 34 30">${W.bulb(17, 18, 8.5, v)}</svg><span>${d.ask.want[j] + 1}</span>`, v === 1, false, 'tall', `tick ${d.ask.want[j] + 1}, ${v ? 'lit' : 'dark'}`)).join('')}</div><div class="mx-foot"><span class="mx-hint">Tap the ticks that light.</span>${back}</div>`;
    if (d.kind === 'lamp') return `<div class="mx-big">${[1, 0].map(v => key('v' + v, `<svg viewBox="0 0 34 30">${W.bulb(17, 18, 8.5, v)}</svg><span>${v ? 'lights' : 'stays dark'}</span>`, w.a[w.i] === v, false, 'tall')).join('')}</div><div class="mx-foot">${q}${back}</div>`;
    if (d.kind === 'abc') return `<div class="mx-big">${[0, 1, 2].map(v => key('v' + v, `<svg viewBox="0 0 34 30">${W.bulb(17, 18, 9, 1, 'ABC'[v])}</svg>`, w.a[w.i] === v, false, 'tall', 'lamp ' + 'ABC'[v])).join('')}</div><div class="mx-foot">${q}${back}</div>`;
    const dg = [1, 2, 3, 4, 5].map(k => key('d' + k, k, false, false, 'num')).join('') + key('del', '⌫', false, w.a[w.i] === null, '', 'delete') + [6, 7, 8, 9, 0].map(k => key('d' + k, k, false, false, 'num')).join('');
    return `<div class="mx-pad six">${dg}</div><div class="mx-foot">${q}${q ? '' : `<span class="mx-hint">${d.kind === 'tray' ? 'How many dots?' : 'What comes out?'}</span>`}${back}</div>`;
  }

  /* ---------- taps ---------- */
  const put = (w, o) => { const n = Object.assign({}, w, o); delete n.fresh; delete n.fixed; for (const k of ['old', 'again']) if (!n[k]) delete n[k]; return n; };
  const olden = (d, a) => d.kind === 'beat' ? undefined : a.map(v => v === null ? 0 : 1);
  function start(it) { const d = D(it); return { fed: [], x: null, y: d.y === 'lamp' ? 0 : d.y === 'dial' ? 1 : null, mode: 'test', a: d.ask.want.map(() => d.kind === 'beat' ? 0 : null), i: 0 }; }
  function feed(it, w, f) { const n = put(w, { fed: w.fed.concat([f]), x: null }); if (D(it).y === 'die') n.y = null; n.fresh = true; n.fixed = true; return n; }
  function tap(it, w, id) {
    const d = D(it), n = +id.slice(1);
    if (w.mode === 'test') {
      if (id === 'main') return put(w, { mode: 'ask', x: null, i: Math.max(0, w.a.indexOf(null)) });
      if (left(it, w) < 1) return id === 'y' && d.y === 'lamp' ? put(w, { y: 1 - w.y }) : w;
      if (d.kind === 'beat') return id === 'press' ? feed(it, w, [1]) : id === 'wait' ? feed(it, w, [0]) : w;
      if (id === 'feed') { const f = feedNow(it, w); return f && !isAsked(d, f) && !done(it, w, f) ? feed(it, w, f) : w; }
      if (id === 'again') return d.reset && seqOf(it, w).length && seqOf(it, w).slice(-1)[0] !== 'r' ? put(w, { fed: w.fed.concat(['r']) }) : w;
      if (id === 'y') return d.y === 'lamp' ? put(w, { y: 1 - w.y }) : w;
      if (/^y\d$/.test(id)) return d.y && n !== w.y ? put(w, { y: n }) : w;
      if (/^x\d+$/.test(id)) return n === w.x || (d.kind === 'tray' ? n >= d.pad.length : d.y === 'die' ? n > 6 : !d.pad.includes(n)) ? w : put(w, { x: n });
      return w;
    }
    if (id === 'back') return left(it, w) > 0 ? put(w, { mode: 'test', old: olden(d, w.a) }) : w;
    if (id === 'main') { const k = w.a.indexOf(null); return k < 0 ? w : put(w, { i: k }); }
    if (/^q\d$/.test(id)) return n < w.a.length && n !== w.i ? put(w, { i: n, again: w.a[n] !== null }) : w;
    const set = v => put(w, { a: w.a.map((q, j) => j === w.i ? v : q), old: w.old ? w.old.map((q, j) => j === w.i ? 0 : q) : undefined, again: undefined });
    if (d.kind === 'beat') return /^t\d$/.test(id) && n < w.a.length ? put(w, { a: w.a.map((v, j) => j === n ? 1 - v : v) }) : w;
    if (!num(d)) { if (!/^v\d$/.test(id) || n > (d.kind === 'abc' ? 2 : 1)) return w; const u = set(n), k = u.a.findIndex((q, j) => q === null || (u.old && u.old[j])); if (k >= 0) u.i = k; return same(u, put(w, {})) ? w : u; }
    const v = w.a[w.i], over = (w.old && w.old[w.i]) || w.again;       // an answer from before is replaced, never made longer
    if (id === 'del') return v === null ? w : set(v < 10 || over ? null : Math.floor(v / 10));
    if (/^d\d$/.test(id)) { const u = v === null || v > 9 || v === 0 || over ? n : v * 10 + n; return u === v && !over ? w : set(u); }
    return w;
  }
  function main(it, w) {
    const d = D(it);
    if (w.mode === 'test') return { label: 'Predict', ready: seqOf(it, w).length > 0, final: false, why: 'Feed the box first.' };
    if (d.kind === 'beat') return { label: 'Check', ready: w.a.includes(1), final: true, why: 'Tap the ticks that light. There is at least one.' };
    if (!w.a.includes(null)) return { label: 'Check', ready: true, final: true };
    if (w.a.length > 1 && w.a[w.i] !== null) return { label: 'Next', ready: true, final: false };
    return { label: 'Check', ready: false, final: true, why: num(d) ? (w.a.length > 1 && w.a.some(v => v !== null) ? 'Type the other number too.' : 'Type a number first.') : d.kind === 'abc' ? 'Choose a lamp for all three.' : 'Say it for all three.' };
  }
  function keys(it, w) {
    const d = D(it), m = {}, dg = '0123456789'.split('');
    if (w.mode === 'test') {
      if (d.kind === 'beat') return { p: 'press', w: 'wait' };
      if (d.kind === 'tray') d.pad.forEach((_, i) => { m[i + 1] = 'x' + i; });
      else { for (const k of dg) if (d.y !== 'die' || (k > 0 && k < 7)) m[k] = 'x' + k; 'abcde'.split('').forEach((k, i) => { m[k] = 'x' + (10 + i); }); }
      if (d.y === 'die') 'qwerty'.split('').forEach((k, i) => { m[k] = 'y' + (i + 1); });
      if (d.y === 'dial') 'qwe'.split('').forEach((k, i) => { m[k] = 'y' + (i + 1); });
      if (d.y === 'lamp') m.l = 'y'; if (d.reset) m.r = 'again';
      m.f = 'feed'; m['+'] = 'feed'; return m;
    }
    if (d.kind === 'beat') { w.a.forEach((_, j) => { m[j + 1] = 't' + j; }); return m; }
    if (d.kind === 'lamp') return { 1: 'v1', 0: 'v0', y: 'v1', n: 'v0', t: 'back' };
    if (d.kind === 'abc') return { a: 'v0', b: 'v1', c: 'v2', 1: 'v0', 2: 'v1', 3: 'v2', t: 'back' };
    for (const k of dg) m[k] = 'd' + k; m.t = 'back'; m.Delete = 'del'; return m;
  }
  const value = (it, w) => w.a.slice();
  const fill = (it, a) => Object.assign(start(it), { fed: TR.clone(D(it).good), mode: 'ask', a: TR.clone(a) });
  const judge = (it, a) => ({ right: same(a, it.answer) });

  /* ---------- the run ---------- */
  /** The player's own machine. First one that fits every run (the door only if it does, too): a player whose rule fits everything must never hear that it breaks a run.
      If I know none: the door, or the machine that explains most, counted from the first run, light ones first. */
  function ownMachine(it, a, seq) {
    const outs = truth(it, seq), d = D(it), test = e => { const o = W.run(e, seq); let n = 0; while (n < seq.length && o[n] === outs[n]) n++; return n; }, all = seq.length;
    const door = d.door && same(askOuts(it, d.door), a) ? { e: { r: d.door }, n: test({ r: d.door }) } : null; if (door && door.n === all) return door;
    const full = W.explain(d, seq, outs, d.ask, a); if (full) return { e: { r: full.r }, n: all };
    if (door) return door;
    let best = null;
    for (const e of W.lib(d.lib)) {
      const o = W.run(e, d.ask.seq); if (!d.ask.want.every((q, j) => o[q] === a[j])) continue;
      const n = test(e), score = n - 1.2 * e.w;                                  // a heavier machine must explain clearly more
      if (!best || score > best.score + 1e-9) best = { e, n, score };
    }
    return best;
  }
  /** One more test on which the two machines differ: [feeds], or null. The asked one is never used. */
  function tellApart(it, e, seq, quick) {
    const d = D(it), L = pool(it).filter(f => d.kind === 'beat' || d.reset || !seq.some(q => same(q, f)));
    const differ = add => { const s = seq.concat(add), a = truth(it, s), b = W.run(e, s); return a[a.length - 1] !== b[b.length - 1]; };
    if (quick) return L.some(f => differ([f])) || (d.reset && (L.some(f => differ(['r', f])) || L.some(f => L.some(g => differ([f, g])))));      // only: is there one?
    const alive = W.track(d.lib, seq, truth(it, seq)), worthOf = add => { const s = add.slice(-1)[0]; const o = W.play(d.rule, seq.concat(add)).pop(); return W.mass(alive.filter(m => { let k = m; for (const f of add.slice(0, -1)) k = W.next(k, f); return W.peek(k, s) !== o; })); };
    const best = l => l.length ? l.map(x => [worthOf(x), x]).sort((a, b) => b[0] - a[0])[0][1] : null;
    let l = L.map(f => [f]).filter(differ); if (l.length) return best(l);
    if (d.reset && seq.length) { l = L.map(f => ['r', f]).filter(differ); if (l.length) return best(l); }
    if (d.reset) { for (const f of L) for (const g of L) if (differ([f, g])) l.push([f, g]); if (l.length) return best(l); }
    return null;
  }
  const boxWord = (d, o) => d.kind === 'lamp' || d.kind === 'beat' ? (o ? 'lit' : 'dark') : d.kind === 'abc' ? 'lamp ' + 'ABC'[o] : d.kind === 'tray' ? o + (o === 1 ? ' dot' : ' dots') : o;
  const beatWord = v => v ? 'lit up' : 'stayed dark';
  function breakSay(it, f, mine, real, tick) {
    const d = D(it);
    if (d.kind === 'beat') return mine ? `Tick ${tick}: yours lights up. The box stayed dark.` : `Tick ${tick}: yours stays dark. The box lit up.`;
    if (d.kind === 'lamp') return `${name(d, f)}: ${d.y === 'die' ? 'yours' : 'your machine'} ${mine ? 'lights up' : 'stays dark'}. The box ${beatWord(real)}.`;
    if (d.kind === 'abc') return `${name(d, f)}: your machine lights ${'ABC'[mine]}. The box lit ${'ABC'[real]}.`;
    if (d.kind === 'tray') return `Your machine gives ${mine} ${mine === 1 ? 'dot' : 'dots'} here. The box gave ${real}.`;
    return `${name(d, f)}: your machine gives ${mine}. The box gave ${real}.`;
  }
  const stepsFor = (it, e, seq, outs, upto, label, ghost) => {          // the machine e gets the runs 0 … upto-1 again
    const d = D(it), mine = W.run(e, seq), steps = []; let tick = 0;
    for (let i = 0; i < upto; i++) {
      const f = seq[i]; if (f === 'r') { tick = 0; continue; } tick++;
      const same_ = mine[i] === outs[i];
      steps.push({ at: 'm', show: mach(it, { feed: f, yv: f[1], out: trayOut(d, f, mine[i]), move: true, ghost }), ok: true, t: i }, { at: 'cap', show: cap(label, ghost ? 'own' : 'real'), ok: true, t: i });
      steps.push({ at: 't' + i, show: cells(d, f, outs[i], same_ ? 'ok' : mine[i], tick), ok: same_, t: i });
    }
    return steps;
  };
  function run(it, a, w) {
    const d = D(it), seq = seqOf(it, w), outs = truth(it, seq);
    if (judge(it, a).right) {
      const steps = []; let tick = 0; const ao = W.play(d.rule, d.ask.seq);
      seq.forEach((f, i) => { if (f === 'r') { tick = 0; return; } tick++; steps.push({ at: 't' + i, show: cells(d, f, outs[i], d.note ? { note: d.note } : 'ok', tick), ok: true, t: 'all' }); });
      if (d.kind === 'beat') { a.forEach((v, j) => steps.push({ at: 'm', show: mach(it, { feed: d.ask.seq[d.ask.want[j]], out: v, move: true }), ok: true, t: 'q' + j }, { at: 'q' + j, show: cells(d, d.ask.seq[d.ask.want[j]], v, 'ok', d.ask.want[j] + 1), ok: true, t: 'q' + j })); }
      else d.ask.want.forEach((q, j) => { const f = d.ask.seq[q]; steps.push({ at: 'm', show: mach(it, { feed: f, yv: f[1], out: trayOut(d, f, ao[q]), move: true }), ok: true, t: 'q' + j }, { at: 'q' + j, show: cells(d, f, ao[q], d.note ? { note: d.note } : 'ok'), ok: true, t: 'q' + j }); });
      steps.push({ at: 'cap', show: cap(big(TR.esc(d.short)), 'real'), ok: true, t: 'end' });
      return { end: 'right', say: d.win + par(it, w), steps, work: w };
    }
    const next = o => put(w, Object.assign({ mode: 'test', x: null, more: (w.more || 0) + 1, old: olden(d, a) }, o));
    const me = ownMachine(it, a, seq);
    if (!me) return { end: 'none', say: noneSay(it, a), steps: [], work: next() };
    const tale = TR.esc(W.tell(me.e.r, d.y)), long = tale.split(' ').length > 5, label = (long ? 'This fits your answer: ' : 'Your machine: ') + tale, mine      /* long: nobody had it in mind like that */ = W.run(me.e, seq);
    if (me.n < seq.length) {
      let tick = 0; for (let i = 0; i <= me.n; i++) tick = seq[i] === 'r' ? 0 : tick + 1;
      return { end: 'breaks', say: breakSay(it, seq[me.n], mine[me.n], outs[me.n], tick), steps: stepsFor(it, me.e, seq, outs, me.n + 1, label, true), work: next() };
    }
    const add = tellApart(it, me.e, seq);
    if (!add) return { end: 'heavier', say: 'That fits too. A simpler rule gives something else.', steps: stepsFor(it, me.e, seq, outs, seq.length, label, true), work: next() };
    // everything fits both machines: one more test tells them apart
    const s2 = seq.concat(add), o2 = truth(it, s2), m2 = W.run(me.e, s2), last = s2.length - 1, f = s2[last], n = own(w), steps = stepsFor(it, me.e, seq, outs, seq.length, label, true);
    let tick = 0; for (const q of s2) tick = q === 'r' ? 0 : tick + 1;
    steps.push({ at: 'm', show: mach(it, { feed: f, yv: f[1], out: trayOut(d, f, o2[last]), move: true }), ok: true, t: 'more' }, { at: 'cap', show: cap(long ? `That ${num(d) || d.kind === 'tray' ? 'gives' : 'says'} ${boxWord(d, m2[last])} here.` : label + (num(d) ? ', so ' + m2[last] : '') + '.', 'own') + ' ' + cap('The box: ' + boxWord(d, o2[last]) + '.', 'real'), ok: true, t: 'more' });
    steps.push({ at: 'more', show: cells(d, f, o2[last], m2[last], tick), ok: false, t: 'more' });
    return { end: 'breaks', say: n ? 'Your tests fit both machines. This one doesn’t.' : 'It fits all runs so far. This new one says no.', steps, work: next({ fed: w.fed.concat(add), plus: (w.plus || []).concat([w.fed.length + add.length - 1]), more: (w.more || 0) + 1 + feeds(add).length }) };
  }
  /** After a solve with more tests than it takes: `good` is a set of tests that settles it. Not where the box remembers: there the order counts, too. */
  function par(it, w) {
    const d = D(it), few = feeds(d.good).length, s = few ? ` ${few === 1 ? 'One test' : ['', '', 'Two', 'Three', 'Four', 'Five'][few] + ' tests'} can settle it.` : ''; return it.daily || d.reset || d.kind === 'beat' || few > 5 || !w || own(w) <= few || w.more || (d.win + s).length > 84 ? '' : s;
  }
  function noneSay(it, a) {
    const bad = a.filter((v, j) => v !== it.answer[j]).length, d = D(it);
    if (d.cards) return `No order of the cards gives ${a[0]}.`;
    return 'I know no simple box that does this.' + (a.length < 2 ? '' : ` ${['', 'One', 'Two', 'Three', 'Four', 'Five'][bad]} ${bad === 1 ? 'is' : 'are'} off.`);
  }
  function tell(it) {
    const d = D(it), w = fill(it, it.answer), seq = seqOf(it, w), outs = truth(it, seq), steps = stepsFor(it, { r: d.rule }, seq, outs, seq.length, big(TR.esc(d.short)), false), ao = W.play(d.rule, d.ask.seq);
    if (d.note) for (const s of steps) if (/^t\d/.test(s.at)) s.show = s.show.replace(TICK, d.note);
    d.ask.want.forEach((q, j) => { const f = d.ask.seq[q]; steps.push({ at: 'm', show: mach(it, { feed: f, yv: f[1], out: trayOut(d, f, ao[q]), move: true }), ok: true, t: 'q' + j }, { at: 'q' + j, show: cells(d, f, ao[q], d.note ? { note: d.note } : 'ok', q + 1), ok: true, t: 'q' + j }); });
    return { say: d.why, steps, work: w };
  }
  /** The first run this answer contradicts. With `work` it looks at the player's own tests. Without it: where the rule behind the trap breaks once the good tests are made. */
  function refuted(it, a, w) {
    if (judge(it, a).right) return null;
    const d = D(it), seq = seqOf(it, w || fill(it, a)), door = !w && d.door && same(askOuts(it, d.door), a);
    if (door) { const o = truth(it, seq), m = W.play(d.door, seq), n = o.findIndex((v, i) => v !== m[i]); return n < 0 ? null : { at: 't' + n }; }
    const me = ownMachine(it, a, seq); return me && me.n < seq.length ? { at: 't' + me.n } : null;
  }

  /* ---------- how much a test tells ---------- */
  const people = l => { const lo = l.reduce((m, x) => Math.min(m, x.e.w), 9); return l.filter(x => x.e.w <= lo + 1.6); };      // machines somebody would think of
  /** Share of the machines still possible that this test removes. The box answers as it does. */
  function worth(it, f, w) { const d = D(it), seq = seqOf(it, w), l = people(W.track(d.lib, seq, truth(it, seq))), o = truth(it, seq.concat([f])).pop(), m = W.mass(l); return m ? W.mass(l.filter(x => W.peek(x, f) !== o)) / m : 0; }
  /** One sign per own test: 'tall' ruled out at least half of what was still possible, 'mid' some, 'flat' next to nothing. The daily asks after every tap, so the last answer is kept. */
  let kept = { key: '', out: [] };
  function signs(it, w) {
    const key = it.recipe + JSON.stringify(w.fed); if (kept.key === key) return kept.out.slice();
    const d = D(it), seq = seqOf(it, w), outs = truth(it, seq), n = d.shown.length, out = []; let l = W.track(d.lib, d.shown, outs.slice(0, n));
    for (let i = n; i < seq.length; i++) {
      if (seq[i] !== 'r') { const p = people(l), m = W.mass(p), v = m ? W.mass(p.filter(x => W.peek(x, seq[i]) !== outs[i])) / m : 0; out.push(v >= 0.5 ? 'tall' : v < 0.03 ? 'flat' : 'mid'); l = l.filter(x => W.peek(x, seq[i]) === outs[i]); }
      l = l.map(x => W.next(x, seq[i]));
    }
    kept = { key, out }; return out.slice();
  }

  /* ---------- words, small picture ---------- */
  const outWord = (d, o, f) => d.kind === 'lamp' || d.kind === 'beat' ? (o ? 'the lamp lights' : 'it stays dark') : d.kind === 'abc' ? 'lamp ' + 'ABC'[o] : d.kind === 'tray' ? `${f[0][2]} squares and ${o} dots` : 'out ' + o;
  const inWord = (d, f) => d.kind === 'tray' ? `${f[0][0]} squares and ${f[0][1]} dots in` : d.kind === 'beat' ? (f[0] ? 'pressed' : 'not pressed') : name(d, f) + ' in';
  function say(it, w) {
    const d = D(it), seq = seqOf(it, w), o = truth(it, seq);
    return `A box with a way in and ${d.kind === 'num' || d.kind === 'tray' ? 'a way out' : d.kind === 'abc' ? 'three lamps, A, B and C' : 'a lamp'}.${d.cards ? ' On it: ' + d.cards.map(c => c.t.replace('×', 'times ').replace('−', 'minus ')).join(', ') + '.' : ''} So far: ` + (seq.length ? seq.map((f, i) => f === 'r' ? 'it starts again' : inWord(d, f) + ', ' + outWord(d, o[i], f)).join('; ') : 'nothing') + `. ${w.mode === 'test' ? (it.daily ? 'Any number of tests' : left(it, w) + ' tests left') : 'Now the question'}: ` + d.ask.seq.map((f, i) => d.ask.want.includes(i) ? (d.kind === 'beat' ? 'tick ' + (i + 1) + ' ' : '') + inWord(d, f) : d.kind === 'beat' ? '' : 'first ' + inWord(d, f)).filter(Boolean).join(', ') + '.' + (w.mode === 'ask' ? w.a.map((v, j) => v === null ? '' : ` You say: ${outWord(d, v, askAt(it, j))}.`).join('') : '');
  }
  function thumb(it, box) {
    const d = D(it), f = askAt(it, 0), o = W.play(d.rule, d.ask.seq)[d.ask.want[0]];
    const m = mach(it, { feed: d.kind === 'beat' ? null : f, yv: f[1], out: trayOut(d, f, o) }).replace('<svg ', '<svg x="22" y="1" width="116" height="70" ');
    return `<svg viewBox="0 0 160 72" width="${box.w}" height="${box.h}" class="mx-thumb">${m}</svg>`;
  }

  TR.place({
    id: 'probe', name: 'Probe the box', version: 1,
    ask: (it, w) => w.mode === 'test' && !it.guide ? /[.] /.test(it.ask) ? it.ask + ' Test first.' : 'Test first. Then: ' + it.ask[0].toLowerCase() + it.ask.slice(1) : it.ask,
    how: 'Feed the box, watch what comes out, and tap “Predict” when you think you know what it does. Only a box with a “start again” button remembers what went in before.',
    levels: ['One step', 'Two steps', 'Only lamps answer', 'A hidden condition', 'It remembers', 'Two machines in one'],
    ideas: [], script: {}, controls: () => null, ruleFits: true,
    start, plate, tools, toolsHeight: () => 148, tap, main, value, fill, judge, keys, run, tell, refuted, worth, signs,
    why: it => D(it).why, words: say, thumb,
    /* for the ideas, the daily and the tests */
    left, pool, seqOf, ownMachine, tellApart, words14: s => words(s) <= 14
  });
})();
