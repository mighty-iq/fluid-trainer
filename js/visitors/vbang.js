/* The bang, a visitor: met once, never trained. A map of rooms cut into rock; ears show how much later than the first one each of them heard a bang. Where was it?
   item.data   { map: rows of '.' room, 'P' room with an ear (a post), '#' rock; shows: what the posts show, in reading order, by: the order in which the solution takes the posts, why }
   work        { at: null | [r, c], done, no }   done: the sound has walked out from there, and the try is over · no: a post was tapped */
(function () {
  'use strict';
  const TR = globalThis.TR, ASK = 'Where was the bang? Its sound goes one room per second.', name = t => 'ABCDEFG'[t[1]] + (t[0] + 1), eq = (a, b) => !!a && !!b && a[0] === b[0] && a[1] === b[1];
  const list = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];

  /* ---------- the rule: the sound goes through the openings, from room to room, one room per second; the first post that hears it shows +0, the others how many seconds later ---------- */
  const at = (d, r, c) => (d.map[r] || '')[c] || '#', tiles = d => d.map.flatMap((row, r) => [...row].map((_, c) => [r, c])), rooms = d => tiles(d).filter(([r, c]) => at(d, r, c) !== '#'), posts = d => tiles(d).filter(([r, c]) => at(d, r, c) === 'P');
  /** Seconds from one room to every other: { 'r_c': seconds }. */
  function walk(d, from) {
    const T = { [from.join('_')]: 0 }, q = [from]; for (const [r, c] of q) for (const [y, x] of [[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]]) if (at(d, y, x) !== '#' && T[y + '_' + x] === undefined) { T[y + '_' + x] = T[r + '_' + c] + 1; q.push([y, x]); }
    return T;
  }
  const ticks = (d, from) => { const T = walk(d, from); return posts(d).map(p => T[p.join('_')]); }, shows = (d, from) => { const t = ticks(d, from), first = Math.min(...t); return t.map(x => x - first); };
  const far = (d, from) => Math.max(...Object.values(walk(d, from))), can = (d, t) => at(d, t[0], t[1]) === '.', fits = (d, t) => !!t && can(d, t) && TR.same(shows(d, t), d.shows);

  /* ---------- the eight maps, the same for everybody ---------- */
  const task = (map, shows, answer, by, why) => () => ({ ask: ASK, retry: false, data: { map: map.split(' '), shows, by, why }, answer });
  const TASKS = {
    v1: task('P.....P', [0, 2], [0, 2], [1], 'From the middle both ears would hear it together. One room nearer to the left ear, and that one is two seconds ahead.'),
    v2: task('.P.P .... ...P', [0, 0, 2], [0, 2], [1, 2], 'Two ears heard it together, so it was in the column between them. Only from its top room is the third ear two seconds later.'),
    v3: task('.... P... ...P ..P.', [0, 2, 0], [3, 0], [2, 1], 'Six rooms are equally far from the two ears with +0. Only from the bottom left corner is the third ear two seconds later.'),
    v4: task('.P... ..... P...P .....', [1, 4, 0], [0, 4], [1, 0], 'Two ears four rooms apart heard it four seconds apart, so it was in the right column. Only its top room gives the +1.'),
    v5: task('P...P ..... ..... ..... ..P..', [4, 0, 0], [3, 4], [0, 2], 'The upper ears are four rooms and four seconds apart, so it was below the right one, halfway to the lowest ear.'),
    v6: task('...P. .###. P.... .P...', [3, 2, 0], [3, 3], [1, 0], 'Straight up the top ear is only three rooms away, but the sound has to go round the rock: five. So it hears it last.'),
    v7: task('....P .###. ..#.. ..#.P P....', [4, 3, 0], [2, 1], [0, 1], 'The sound goes round the rock both ways: over the top seven rooms to one ear, through the bottom six to the other.'),
    v8: task('...P P... .P..', [2, 0, 0], [1, 1], [2, 0], 'Two rooms lie next to both of the first ears. From one the third ear is two seconds later, from the other four.')
  };

  /* ---------- the picture, in units ---------- */
  const size = d => { const n = d.map[0].length, p = n > 5 ? 50 : 64, s = n > 5 ? 43 : 48, m = n > 5 ? 7 : 11; return { p, s, m, W: n * p - (p - s) + 2 * m, H: d.map.length * p - (p - s) + 2 * m, x: c => m + s / 2 + p * c, y: r => m + s / 2 + p * r }; };
  const BURST = (() => { let p = ''; for (let i = 0; i < 20; i++) { const a = i * Math.PI / 10 - Math.PI / 2, r = i % 2 ? 8.6 : i % 4 ? 15 : 18.5; p += (i ? 'L' : 'M') + (r * Math.cos(a)).toFixed(1) + ' ' + (r * Math.sin(a)).toFixed(1); } return p + 'z'; })();
  /* an ear, around its middle, 40 wide and 56 high */
  const EAR = '<path class="vbang-ear" d="M-18-7C-18-21-8-28 1-28C13-28 20-18 20-8C20 5 9 8 7 18C5 25-1 29-7 27C-12 25-15 21-15 16M-9-7C-9-15-4-19 2-19C8-19 11-14 11-8C11 0 4-1 2 6C1 10-2 11-5 8"/>';
  const HATCH = '<defs><pattern id="vbang-h" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect class="vbang-h0" width="7" height="7"/><path class="vbang-h1" d="M0 0V7"/></pattern></defs>';
  const POST = (h, s, n, cls) => `<rect class="vbang-post${cls}" x="${-h}" y="${-h}" width="${s}" height="${s}" rx="13"/><g transform="translate(0 -11.500) scale(.36)">${EAR}</g><text class="vbang-tag" text-anchor="middle" y="17">+${n}</text>`;
  /** The map. s: { on: chosen room, from: the room the sound walks out from, marks: [[room, 0 | 1]] rooms that fit the first and the second pair of posts, pairs: [[post, post] …], ok } */
  function map(d, s) {
    const z = size(d), h = z.s / 2, T = s.from ? walk(d, s.from) : null, P = posts(d), gap = z.p - z.s, half = 10;
    const room = ([r, c]) => {
      const i = P.findIndex(p => eq(p, [r, c])), n = T && T[r + '_' + c], start = eq(s.from, [r, c]), on = eq(s.on, [r, c]), box = `x="${-h}" y="${-h}" width="${z.s}" height="${z.s}" rx="13"`, ring = (s.pairs || []).map((q, k) => q.includes(i) ? ' p' + k : '').join('');
      return `<g transform="translate(${z.x(c)} ${z.y(r)})" style="--t:${n || 0}">` + (i >= 0 ? POST(h, z.s, d.shows[i], ring + (s.ok ? ' ok' : '')) + (T ? `<g transform="translate(${h - 3} ${-h + 3})"><g class="vbang-heard"><circle r="10.500"/><text text-anchor="middle" y="4.800">${n}</text></g></g>` : '')
        : `<rect class="vbang-room${on ? ' on' : ''}" ${box}/>${T ? `<rect class="vbang-ring ${n % 2 ? 'odd' : 'even'}" ${box}/>` : ''}` + (start || on ? `<path class="vbang-burst${start ? ' boom' : ''}" d="${BURST}"/>` : T ? `<text class="vbang-tick" text-anchor="middle" y="6.500">${n}</text>` : ''))
        + (s.marks || []).filter(m => eq(m[0], [r, c])).map(m => m[1] ? '<path class="vbang-two" d="M0-16 16 0 0 16-16 0z"/>' : '<circle class="vbang-one" r="8.500"/>').join('') + '</g>';
    };
    const doors = rooms(d).flatMap(([r, c]) => [at(d, r, c + 1) !== '#' ? `<rect class="vbang-door" x="${z.x(c) + h - 2}" y="${z.y(r) - half}" width="${gap + 4}" height="${2 * half}"/>` : '', at(d, r + 1, c) !== '#' ? `<rect class="vbang-door" x="${z.x(c) - half}" y="${z.y(r) + h - 2}" width="${2 * half}" height="${gap + 4}"/>` : '']).join('');
    return `<svg viewBox="0 0 ${z.W} ${z.H}" aria-hidden="true">${HATCH}<rect class="vbang-rock" x="1.500" y="1.500" width="${z.W - 3}" height="${z.H - 3}" rx="18"/>${rooms(d).map(([r, c]) => `<rect class="vbang-wall" x="${z.x(c) - h}" y="${z.y(r) - h}" width="${z.s}" height="${z.s}" rx="13"/>`).join('')}${doors}${rooms(d).map(room).join('')}</svg>`;
  }
  function plate(item, w, box) {
    const d = item.data, z = size(d), k = Math.min(box.w / z.W, Math.max(box.h, 200) / z.H, 1.75);
    return `<div class="vbang${w.done ? ' run n' + far(d, w.at) : ''}" style="width:${Math.floor(z.W * k)}px;height:${Math.floor(z.H * k)}px"><div data-at="map">${map(d, w.done ? { from: w.at } : { on: w.at })}</div>${tiles(d).map(t => `<button class="vbang-btn" data-do="c${t[0]}_${t[1]}" tabindex="${eq(w.at || [0, 0], t) ? 0 : -1}" aria-pressed="${eq(w.at, t)}" aria-label="${name(t)}, ${here(d, t)}" style="left:${(100 * (z.x(t[1]) - z.p / 2) / z.W).toFixed(2)}%;top:${(d.map.length > 1 ? 100 * (z.y(t[0]) - z.p / 2) / z.H : 0).toFixed(2)}%;width:${(100 * z.p / z.W).toFixed(2)}%;height:${(d.map.length > 1 ? 100 * z.p / z.H : 100).toFixed(2)}%"></button>`).join('')}</div>`;
  }
  const here = (d, t) => { const i = posts(d).findIndex(p => eq(p, t)); return i >= 0 ? 'ear, shows +' + d.shows[i] : can(d, t) ? 'room' : 'rock'; };

  /** The rooms from which one post hears it as much later than the first post as it shows: a line across the map. */
  const zero = d => d.shows.indexOf(0), where = (d, i) => rooms(d).filter(t => can(d, t)).filter(t => { const x = ticks(d, t); return x[i] - x[zero(d)] === d.shows[i]; });
  TR.place({
    id: 'vbang', name: 'The bang', version: 1, visitor: true, ideas: [], script: TASKS,
    how: 'The sound goes through the openings, never through the striped rock, and +2 means: heard 2 seconds after the first ear. Tap the room where the bang was, then tap “Here”.',
    levels: ['one', 'two', 'three', 'four', 'five', 'six'],
    start: () => ({ at: null, done: false }), plate,
    toolsHeight: () => 44,
    tools(item) { const n = Math.max(...item.data.shows); return `<p class="vbang-key"><svg viewBox="-24 -24 48 48" aria-hidden="true">${POST(24, 48, n, '')}</svg><span>heard it ${n} seconds after the first ear</span></p>`; },
    /* Here is the player's own bang: the sound walks out from there, and the try is over */
    tap(item, w, id) {
      const m = /^c(\d)_(\d)$/.exec(id), t = m && [+m[1], +m[2]], d = item.data; if (w.done) return w;
      if (id === 'main') return w.at ? { at: w.at, done: true, fixed: 'move' } : w; if (!t) return w;
      if (at(d, t[0], t[1]) === 'P') return w.no ? w : { at: w.at, done: false, no: true }; return !can(d, t) || eq(w.at, t) && !w.no ? w : { at: t, done: false };
    },
    main: (item, w) => ({ label: 'Here', ready: !!w.at, final: w.done, now: w.done, wait: w.done ? 160 * far(item.data, w.at) + 300 : 0, why: 'Tap the room where you think it was.' }),
    ask: (item, w) => w.no ? 'Not in a room with an ear. Tap one of the empty rooms.' : ASK,
    value: (item, w) => w.at, fill: (item, a) => ({ at: a, done: false }), judge: (item, a) => ({ right: fits(item.data, a) }),
    /* one room is in the order of the Tab key, the arrows walk from there: from every room it is one step to Here */
    keys(item, w, now) {
      const g = item.data.map, m = /^c(\d)_(\d)$/.exec(now || ''), out = {}; for (const [k, r, c] of [['ArrowUp', -1, 0], ['ArrowDown', 1, 0], ['ArrowLeft', 0, -1], ['ArrowRight', 0, 1]]) out[k] = m ? '>c' + TR.clamp(+m[1] + r, 0, g.length - 1) + '_' + TR.clamp(+m[2] + c, 0, g[0].length - 1) : '>c' + (w.at || [0, 0]).join('_');
      if (w.at && !w.no && now === 'c' + w.at.join('_')) out.Enter = out[' '] = 'main';      // a second Enter on the chosen room is Here
      return out;
    },
    run(item, a) {
      const d = item.data, right = fits(d, a), got = shows(d, a), i = got.findIndex((x, k) => x !== d.shows[k]);
      return { end: right ? 'right' : 'breaks', say: right ? 'From there every ear shows just these numbers.' : `From there one ear would show +${got[i]}, not +${d.shows[i]}.`, steps: [{ at: 'map', show: map(d, { from: a, ok: right }), ok: right }], work: { at: a, done: right } };
    },
    /* two posts leave a few rooms, two other posts a few others: one room is in both. Then the bang itself */
    tell(item) {
      const d = item.data, z = zero(d), steps = d.by.map((_, k) => ({ at: 'map', show: map(d, { marks: d.by.slice(0, k + 1).flatMap((i, j) => where(d, i).map(t => [t, j])), pairs: d.by.slice(0, k + 1).map((i, j) => j === k ? [z, i] : []) }), ok: true }));
      return { say: d.why, steps: steps.concat({ at: 'map', show: map(d, { from: item.answer, ok: true }), ok: true }), work: { at: null, done: false } };
    },
    refuted: (item, a) => fits(item.data, a) ? null : { at: 'map' }, why: item => item.data.why,
    words(item, w) {
      const d = item.data, P = posts(d), rock = tiles(d).filter(([r, c]) => at(d, r, c) === '#').map(name), t = w.done ? ticks(d, w.at) : null;
      return `A map of ${d.map[0].length} columns and ${d.map.length === 1 ? 'one row' : d.map.length + ' rows'}, A1 is top left. ${P.map((p, i) => `The ear on ${name(p)} shows +${d.shows[i]}.`).join(' ')} ${rock.length ? 'Rock on ' + list(rock) + '.' : 'No rock between the rooms.'} Rooms side by side are joined by an opening.` + (t ? ` Your bang was on ${name(w.at)}: the sound reaches ${list(P.map((p, i) => name(p) + ' after ' + t[i]))} seconds.` : w.at ? ` Chosen: ${name(w.at)}.` : '');
    },
    looks: item => [{ at: item.answer, done: true }, { at: item.answer, done: false }, { at: null, done: false, no: true }],
    /* rooms, posts and the bang, nothing else */
    thumb(item, box) {
      const d = item.data, T = walk(d, item.answer), W = d.map[0].length * 20, H = d.map.length * 20;
      return `<svg viewBox="-2 -2 ${W + 4} ${H + 4}" width="${box.w}" height="${box.h}" aria-hidden="true">${rooms(d).map(([r, c]) => `<rect class="${at(d, r, c) === 'P' ? 'vbang-post' : 'vbang-cell ' + (T[r + '_' + c] % 2 ? 'odd' : 'even')}" x="${c * 20 + 1.5}" y="${r * 20 + 1.5}" width="17" height="17" rx="4.500"/>`).join('')}<path class="vbang-burst boom" transform="translate(${item.answer[1] * 20 + 10} ${item.answer[0] * 20 + 10}) scale(.52)" d="${BURST}"/></svg>`;
    },
    /* the picture on the first page: an ear, a bang, and rock between them */
    cover() {
      const arcs = [0, 1, 2].map(i => `<path class="vbang-arc" style="--t:${i}" d="M${196 - 25 * i} ${74 - 9 * i}q${-13 - 3 * i} ${26 + 9 * i} 0 ${52 + 18 * i}"/>`).join('');
      return `<svg viewBox="0 0 300 200" aria-hidden="true">${HATCH}<rect class="vbang-rock" x="2" y="2" width="296" height="196" rx="22"/><rect class="vbang-wall" x="24" y="34" width="252" height="132" rx="24"/><rect class="vbang-post" x="24" y="34" width="92" height="132" rx="24"/><g transform="translate(70 100) scale(1.35)">${EAR}</g>${arcs}<g transform="translate(233 100) scale(1.75)"><path class="vbang-burst boom" d="${BURST}"/></g></svg>`;
    },
    rule: { walk, ticks, shows, fits, posts, where, can }
  });
})();
