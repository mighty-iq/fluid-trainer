/* Ideas for Same roles, Networks. An idea is one thing that tells the star from its look-alikes when everything lighter fails.
   They are found by trying random networks: with `light` alone (all of it together) at least one look-alike is left, with `own` none is. Then the network is numbered anew and drawn twice,
   and who lies where the star was is drawn by lot among all points: the place says nothing. `held`: thick lines and lit points: used for measuring only, no other idea has them. */
(function () {
  'use strict';
  const TR = globalThis.TR, W = TR.worlds.networks, P = TR.places['roles.networks'], { NUM, lines, many, cap, triangles, toEnd, four, sizes, bits } = P, all = n => Array.from({ length: n }, (_, i) => i), ASK = 'The same network, shaken up. Which point is the star now?', TWO = 'Shaken up again. Two points play the star’s part now. Tap both.';

  /* ---------- quick counting for the search. Every cue: (network, point) → something to compare ---------- */
  const deg = (g, p) => bits(g).deg[p], tint = (g, k) => { const B = bits(g), t = B.t || (B.t = [B.deg]); while (t.length <= k) { const c = t[t.length - 1], ids = new Map(); t.push(c.map((x, p) => { const l = []; for (let q = 0, m = B.M[p]; m; q++, m >>= 1) if (m & 1) l.push(c[q]); const s = x + '|' + l.sort((u, v) => u - v).join(); if (!ids.has(s)) ids.set(s, ids.size); return ids.get(s); })); } return t[k]; };
  const near = (g, p) => tint(g, 1)[p], two = (g, p) => tint(g, 2)[p], three = (g, p) => tint(g, 3)[p], square = (g, p) => !!four(g, p), gate = (g, p) => sizes(g, p).includes(','), hang = (g, p) => W.map(g).near[p].filter(q => deg(g, q) === 1).length;
  /** The same with everything that a line or a point can be: arrows, thick, lit. */
  const kinds = k => (g, p) => { const B = bits(g), c = 'k' + k; return (B[c] || (B[c] = W.tints([g], k)[0]))[p]; };
  /** Who looks like s if one checks all of these? s is among them. */
  const alike = (g, s, cues) => { const v = cues.map(f => f(g, s)), l = []; for (let q = 0; q < g.n; q++) { let ok = true; for (let i = 0; i < cues.length && ok; i++) ok = q === s || cues[i](g, q) === v[i]; if (ok) l.push(q); } return l; };

  /* ---------- a puzzle from a network ---------- */
  /** o: { a, s, fool: points that look like the star, da: a drawing made by hand, cue, cross, notes, ask, fig, why, win, d } */
  function build(r, o) {
    const a = { n: o.a.n, e: o.a.e }; if (o.a.look) a.look = o.a.look; const x = W.mix(r, a), b = x.g, right = W.twins(a, o.s, b).sort((p, q) => p - q), fool = o.fool.map(p => x.to[p]).filter(q => !right.includes(q)); if (!right.length || !fool.length) return null;
    const door = r.pick(fool), sits = r.int(b.n), D = { a, b, s: o.s, cue: o.cue }, bend = 1 + r.int(6), s = P.LAT.concat(bend), cross = o.cross || 0, da = o.da || W.lay(r, a, { s, bend, cross, full: true }); if (!da) return null;
    const db = W.lay(r, b, { s, bend, cross, full: true, want: at => (at[sits] === da.at[o.s] ? 0 : 3) + Math.max(0, x.to.filter((q, p) => at[q] === da.at[p]).length - 1) }); if (!db) return null;      // at most one point stays where it was
    Object.assign(D, { da: { s: da.s, at: da.at }, db }); if (right.length > 1) D.two = true; if (o.fig) D.fig = o.fig; if (o.notes) D.notes = true; D.why = typeof o.why === 'function' ? o.why(D, door) : o.why; D.win = o.win || (right.length > 1 ? `All ${lines(a.e.length)} fit, whichever of the two is the star.` : `Laid on each other, all ${lines(a.e.length)} fit.`); if (!D.why) return null;
    if (D.two) { const other = fool.find(p => p !== door); return { ask: TWO, data: D, answer: right, trap: { move: 'fits', answer: [door, other === undefined ? right[0] : other].sort((p, q) => p - q) }, d: o.d === undefined ? 0.5 : o.d }; }
    return { ask: o.ask || ASK, data: D, answer: right[0], trap: { move: 'fits', answer: door }, d: o.d === undefined ? 0.5 : o.d };
  }
  /** p(r, level) → { n, m: points and lines, most: lines at a point, cross, kinds(r, g), light, own: cues, fools: so many look-alikes at least, as: so many points with as many lines as the star at least (from height 4 on four: whoever only counts lines guesses),
      crowd: so many points at least that nobody tells apart by their lines and their neighbours' lines (whoever stops there guesses among them), ok(g, s): what else has to be so, twins, cue, why(g, s, D, door), tries } */
  const seek = p => (r, level) => {
    const q = p(r, level), least = (q.fools || 1) + 1, as = q.as === undefined ? level > 3 ? 4 : 0 : q.as; for (let t = 0; t < (q.tries || 20000); t++) {
      const [n, m] = r.pick(q.size), g = W.make(r, n, m, q.most || 4); if (!g) continue; const h = [0, 0, 0, 0, 0, 0, 0]; for (const d of bits(g).deg) h[d]++; if (as && Math.max(...h) < as) continue; if (q.kinds) q.kinds(r, g);
      let s = -1, fool; for (const x of r.shuffle(all(n))) { if (h[deg(g, x)] < as || (q.crowd && alike(g, x, [kinds(1)]).length < q.crowd) || (q.ok && !q.ok(g, x))) continue; fool = alike(g, x, q.light); if (fool.length < least || (q.own && alike(g, x, q.light.concat(q.own)).length !== (q.twins || 1))) continue; s = x; break; }
      if (s < 0 || W.twins(g, s, g).length !== (q.twins || 1)) continue;
      const it = build(r, { a: g, s, fool, cue: q.cue, cross: q.cross, notes: level > 6, why: (D, door) => q.why(g, s, D, door), d: Math.min(0.9, 0.35 + 0.15 * (fool.length - least)) }); if (it) return it;
    } return null;
  };

  /* ---------- things made of points and lines ---------- */
  /** at: [column, row] of every point · parts: [point, its name, from which height on: 1 the lines are enough, 2 and 3 its neighbours are needed] */
  const FIGURES = {
    man: { at: [[1, 0], [1, 1], [1, 2], [0, 1], [2, 1], [1, 3], [0, 4], [2, 4]], e: [[0, 1], [1, 2], [2, 3], [2, 4], [2, 5], [5, 6], [5, 7]], name: 'stick man', parts: [[1, 'his head', 1], [1, 'his head', 1], [5, 'his hip', 1], [0, 'his hat', 3], [0, 'his hat', 3]] },
    kite: { at: [[1, 0], [0, 1], [2, 1], [1, 2], [0, 3], [1, 4]], e: [[0, 1], [0, 2], [1, 2], [1, 3], [2, 3], [3, 4], [4, 5]], name: 'kite', parts: [[5, 'the end of its tail', 1], [0, 'its top', 3]] },
    fish: { at: [[1, 0], [0, 1], [2, 1], [1, 2], [0, 4], [2, 4]], e: [[0, 1], [0, 2], [1, 3], [2, 3], [3, 4], [3, 5], [4, 5]], name: 'fish', parts: [[3, 'the start of its tail', 1], [0, 'its nose', 3]] },
    house: { at: [[1, 0], [1, 1], [0, 2], [2, 2], [0, 4], [2, 4]], e: [[0, 1], [1, 2], [1, 3], [2, 3], [2, 4], [3, 5], [4, 5]], name: 'house', parts: [[0, 'its chimney', 1], [1, 'the top of its roof', 3]] },
    rocket: { at: [[1, 0], [0, 1], [2, 1], [0, 3], [2, 3], [1, 4]], e: [[0, 1], [0, 2], [1, 3], [2, 4], [3, 4], [3, 5], [4, 5]], name: 'rocket', parts: [[0, 'its nose', 2], [5, 'its flame', 2]] },
    balloon: { at: [[1, 0], [0, 1], [2, 1], [1, 2], [2, 3], [1, 4]], e: [[0, 1], [0, 2], [1, 3], [2, 3], [3, 4], [4, 5]], name: 'balloon', parts: [[3, 'its knot', 1], [5, 'the end of its string', 1]] },
    flower: { at: [[1, 0], [0, 1], [2, 1], [1, 2], [1, 3], [2, 4], [0, 4]], e: [[0, 1], [0, 2], [1, 3], [2, 3], [3, 4], [4, 5], [4, 6]], name: 'flower', parts: [[0, 'the top of its blossom', 2], [3, 'the bottom of its blossom', 3]] },
    dress: { at: [[0, 0], [2, 0], [1, 1], [1, 2], [0, 4], [2, 4]], e: [[0, 2], [1, 2], [2, 3], [3, 4], [3, 5], [4, 5]], name: 'dress', parts: [[3, 'its belt', 3], [2, 'its neck', 3]] }
  };
  P.figures = FIGURES;
  function drawn(r, k, s, part) {
    const F = FIGURES[k], left = r.chance(0.5), a = { n: F.at.length, e: F.e.map(x => x.slice()) }, d = deg(a, s), n = W.map(a).near[s].map(q => deg(a, q)).sort((x, y) => x - y), same = alike(a, s, [deg]).filter(q => q !== s);
    return build(r, { a, s, da: { s: P.LAT.concat(0), at: F.at.map(([x, y]) => (left ? 2 - x : x) + 3 * y) }, fool: same.length ? same : all(a.n).filter(q => q !== s), fig: k, cue: same.length ? 'near' : 'count', ask: `Somebody shook the ${F.name}. Where is ${part} now?`, win: k === 'man' ? 'There he is again. No line was lost.' : `There it is again, the ${F.name}. No line was lost.`,
      why: same.length ? `${cap(part)} has ${lines(d)}, and the ${n.length > 1 ? 'points' : 'point'} next to it ${n.length > 1 ? 'have' : 'has'} ${W.list(n.map(x => NUM[x]))}. That fits only here.` : `${cap(part)} has ${lines(d)}. No other point has as many.`, d: same.length ? 0.6 : 0.4 });
  }
  const figure = (r, level) => { const list = Object.keys(FIGURES).flatMap(k => FIGURES[k].parts.filter(p => level === 1 ? p[2] === 1 : level === 2 ? p[2] < 3 : p[2] > 1).map(p => [k, p[0], p[1]])); return drawn(r, ...r.pick(list)); };

  /* ---------- reasons: worked out from the puzzle ---------- */
  const its = (g, s) => W.map(g).near[s].map(q => deg(g, q)).sort((x, y) => x - y), words = l => W.list(l.map(x => NUM[x])), cross = level => level < 5 ? 0 : level < 9 ? 1 : 2, inn = (g, p) => g.e.filter(e => e[2] === 1 && e[1] === p).length, out = (g, p) => g.e.filter(e => e[2] === 1 && e[0] === p).length;
  const its_ = l => l > 2 ? 'its look-alikes' : 'its look-alike', It = l => l > 2 ? 'Its look-alikes' : 'Its look-alike', don = l => l > 2 ? 'don’t' : 'doesn’t';
  /** The number of lines at the points that are exactly so many lines away: what is only there from the star, or only from all its look-alikes. */
  function behind(g, s, fool, n) {
    const ends = p => { const d = W.far(g, p); return new Set(all(g.n).filter(q => d[q] === n).map(q => deg(g, q))); }, mine = ends(s), rest = fool.filter(q => q !== s).map(ends), only = [...mine].sort((x, y) => x - y).find(v => rest.every(l => !l.has(v))), not = [1, 2, 3, 4, 5].find(v => !mine.has(v) && rest.every(l => l.has(v))), far = cap(lines(n)), them = fool.length > 2 ? 'each of its look-alikes' : 'its look-alike';
    return only !== undefined ? `${far} from the star is a point with ${lines(only)}. ${far} from ${its_(fool.length)} there is none.` : not !== undefined ? `${far} from ${them} is a point with ${lines(not)}. ${far} from the star there is none.` : null;
  }
  /** The same for arrows: what the way does two arrows after or before the star, and doesn't at its look-alikes. */
  function onward(g, s, fool) {
    const M = W.map(g), ends = (p, l) => l[p].flatMap(x => l[x].filter(y => y !== p)), rest = fool.filter(q => q !== s), them = its_(fool.length);
    for (const [way, l] of [['after', M.out], ['before', M.into]]) for (const [f, says, not] of P.TURNS) { const x = ends(s, l).some(p => f(g, p)), y = rest.map(q => ends(q, l).some(p => f(g, p))), Way = cap(way); if (x && !y.includes(true)) return `Two arrows ${way} the star ${says}. ${Way} ${them} ${not}.`; if (!x && !y.includes(false) && ends(s, l).length) return `Two arrows ${way} ${them} ${says}. ${Way} the star ${not}.`; }
    return `Around ${them} the same arrows come and go. Only one step further along they are different.`;
  }
  const arrow = p => (r, g) => { g.e = g.e.map(([a, b]) => r.chance(p) ? r.chance(0.5) ? [a, b, 1] : [b, a, 1] : [a, b]); };

  /** Networks in which two points look alike however far one follows the lines and counts, and stand in as many triangles, and yet are not alike. They are so rare that a search takes a second: these were found by looking through three million. The first list, for height 11, holds only networks that no figure tells apart either: no triangle, no ring of four, no dead end, no part. Lines | star | its look-alikes. */
  const WHOLE = ['05 07 12 17 23 26 35 36 37 45 47|1|04, 01 08 13 15 16 25 27 36 45 47 58|0|8, 01 08 13 15 16 25 27 36 45 47 58|8|0, 01 03 14 16 17 25 26 35 36 37 45 56|4|07, 03 06 07 14 15 17 23 24 25 34 35 56 67|0|6, 03 06 07 14 15 17 23 24 25 34 35 56 67|6|0, 01 02 08 14 16 24 27 28 34 37 45 56 57|1|5, 01 02 08 14 16 24 27 28 34 37 45 56 57|5|1',
    '02 04 06 08 14 17 25 26 28 35 36 45 47 57|0|2, 02 04 06 08 14 17 25 26 28 35 36 45 47 57|2|0, 01 02 04 06 14 24 25 26 35 36 48 57 58 67|8|37, 06 08 12 13 14 16 25 27 28 34 37 45 56 78|3|4, 01 05 08 14 15 17 23 25 27 36 37 46 48 78|0|5, 02 06 08 12 14 26 35 36 37 45 48 57 78|3|7, 02 06 08 12 14 26 35 36 37 45 48 57 78|7|3, 02 06 08 13 14 17 23 28 36 46 47 56 58 78|4|7'];

  /* ---------- the ideas ---------- */
  P.ideas.push(
    { id: 'count', lv: [1, 2], say: 'Count the lines of the star: only one point over there has as many.',
      draw: seek((r, level) => ({ cue: 'count', size: level === 1 ? [[5, 5], [5, 6]] : [[6, 6], [6, 7]], light: [], own: [deg], fools: 3, why: (g, s) => `The star has ${lines(deg(g, s))}, and only one point over there has ${NUM[deg(g, s)]}.` })) },
    { id: 'samespot', lv: [1, 3], say: 'Where a point is drawn means nothing. Its lines come along, wherever it goes.', draw: figure },
    { id: 'deadend', lv: [2, 4], say: 'Dead ends are not all alike: what counts is what they hang on.',
      draw: seek((r, level) => ({ cue: 'near', size: level === 2 ? [[6, 6], [6, 7]] : level === 3 ? [[7, 7], [7, 8]] : [[8, 9], [9, 9]], ok: (g, s) => deg(g, s) === 1, light: [deg], own: [near], fools: level === 2 ? 1 : 2, why: (g, s) => `The star is a dead end on a point with ${lines(its(g, s)[0])}. No other dead end hangs on such a point.` })) },
    { id: 'neighbours', lv: [3, 5], say: 'Several points have as many lines. Look at how many lines their neighbours have.',
      draw: seek((r, level) => ({ cue: 'near', size: level === 3 ? [[6, 7], [6, 8]] : level === 4 ? [[7, 8], [7, 9]] : [[8, 9], [8, 10]], cross: cross(level), ok: (g, s) => deg(g, s) > 1, light: level < 5 ? [deg] : [deg, hang], own: [near], fools: level === 3 ? 1 : 2, why: (g, s) => `The star’s neighbours have ${words(its(g, s))} lines. Only here it is the same.` })) },
    { id: 'arrows', lv: [4, 6], say: 'With arrows a point is known by how many come in and how many go out.',
      draw: seek((r, level) => ({ cue: 'arrows', size: [[level + 1, level + 1], [level + 1, level + 2]], kinds: arrow(1), light: [deg], own: [kinds(0)], fools: 2, why: (g, s) => { const i = inn(g, s), o = out(g, s); return `${cap(many(i, 'arrow'))} ${i === 1 ? 'comes' : 'come'} to the star and ${o ? NUM[o] : 'none'} ${o > 1 ? 'go' : 'goes'} out. No other point has the same.`; } })) },
    { id: 'far', lv: [4, 6], say: 'Same lines, same neighbours: what tells them apart is how far it is to the nearest dead end.',
      draw: seek((r, level) => ({ cue: 'toend', crowd: 3, size: level === 4 ? [[7, 8], [8, 8], [8, 9]] : [[8, 8], [8, 9], [8, 10]], cross: cross(level), light: [near, triangles], own: [toEnd], why: (g, s, D) => { const l = alike(g, s, [near, triangles]).filter(q => q !== s).map(q => toEnd(g, q)); return `From the star it is ${lines(toEnd(g, s))} to the nearest dead end, from ${its_(l.length + 1)} ${words(l)}.`; } })) },
    { id: 'triangle', lv: [6, 8], say: 'Two of its neighbours know each other. The look-alike’s neighbours are strangers.',
      draw: seek((r, level) => ({ cue: 'triangle', crowd: 3, ok: (g, s) => alike(g, s, [near, triangles]).length === 1, size: level === 6 ? [[7, 9], [8, 9]] : level === 7 ? [[8, 9], [8, 10]] : [[8, 10], [8, 11]], cross: cross(level), light: level < 8 ? [near] : [near, toEnd], own: [triangles], why: (g, s) => { const k = triangles(g, s), l = alike(g, s, [near]).length; return k ? `The star stands in ${k === 1 ? 'just one triangle' : NUM[k] + ' triangles'}. ${It(l)} ${don(l)}, though all neighbours have as many lines.` : `The star stands in no triangle. ${It(l)} ${l > 2 ? 'do' : 'does'}, though all neighbours have as many lines.`; } })) },
    { id: 'gate', lv: [7, 9], say: 'Take the point away in your head: the network falls apart. The look-alike can go, and all still hangs together.',
      draw: seek((r, level) => ({ cue: 'gate', crowd: 3, size: level === 7 ? [[9, 9], [9, 10]] : level === 8 ? [[9, 10], [9, 11]] : [[9, 10], [9, 11], [9, 12]], cross: level === 7 ? 0 : 1, light: [near, triangles, toEnd], own: [gate], why: (g, s) => gate(g, s) ? `Without the star the network falls into ${NUM[sizes(g, s).split(',').length]} parts. Without its look-alike all of it still hangs together.` : 'Without the star all of it still hangs together. Without its look-alike the network falls apart.' })) },
    { id: 'parts', lv: [7, 9], say: 'Both are gates. What counts is how much hangs on each side.',
      draw: seek((r, level) => ({ cue: 'parts', crowd: 3, size: level === 7 ? [[8, 8], [9, 9]] : level === 8 ? [[9, 9], [9, 10]] : [[9, 9], [9, 10], [9, 11]], cross: level === 7 ? 0 : 1, ok: gate, light: [near, triangles, gate], own: [sizes], why: (g, s) => { const l = alike(g, s, [near, triangles, gate]).filter(q => q !== s), size = q => words(sizes(g, q).split(',').map(Number)); return `Without the star ${size(s)} points are left, each part for itself. Without ${its_(l.length + 1)} it is ${l.map(size).join(', or ')}.`; } })) },
    { id: 'ring', lv: [8, 10], say: 'No triangle helps here: the star stands on a ring of four, the look-alike only on longer ones.',
      draw: seek((r, level) => ({ cue: 'four', crowd: 3, size: level === 8 ? [[8, 10], [9, 10]] : level === 9 ? [[8, 10], [8, 11], [9, 11]] : [[9, 11], [9, 12]], cross: cross(level), light: [near, triangles, toEnd, sizes], own: [square], why: (g, s) => { const l = alike(g, s, [near, triangles, toEnd, sizes]).length; return square(g, s) ? `The star stands on a ring of four lines. ${It(l)} ${don(l)}.` : `${It(l)} ${l > 2 ? 'stand' : 'stands'} on a ring of four lines. The star doesn’t.`; } })) },
    { id: 'chain', lv: [9, 11], say: 'The same comings and goings twice: follow the arrows further, to where they come from and where they lead.',
      draw: seek((r, level) => ({ cue: 'two', crowd: 3, ok: (g, s) => deg(g, s) > 1, size: level === 9 ? [[7, 7], [7, 8]] : level === 10 ? [[8, 8], [8, 9]] : [[8, 9], [8, 10]], cross: level === 9 ? 0 : 1, kinds: arrow(1), light: [kinds(1), triangles, toEnd], own: [kinds(2)], why: (g, s) => onward(g, s, alike(g, s, [kinds(1), triangles, toEnd])) })) },
    { id: 'tworings', lv: [10, 12], say: 'The neighbours look alike as well. Only the neighbours of the neighbours tell the two apart.',
      draw: seek((r, level) => ({ cue: 'two', crowd: 3, ok: (g, s) => deg(g, s) > 1, size: level === 10 ? [[8, 10], [9, 10], [9, 11]] : level === 11 ? [[8, 10], [9, 10], [9, 11]] : [[9, 11], [9, 12]], cross: cross(level), light: [near, triangles, toEnd, sizes, square], own: [two], why: (g, s) => behind(g, s, alike(g, s, [near, triangles, toEnd, sizes, square]), 2) })) },
    { id: 'twins', lv: [10, 12], say: 'Some points have a twin: the network looks the same from both. Then two points over there play its part.',
      draw: seek((r, level) => ({ cue: 'two', twins: 2, crowd: 4, size: level === 10 ? [[8, 10], [9, 10]] : level === 11 ? [[8, 10], [9, 10], [9, 11]] : [[9, 11], [9, 12]], cross: cross(level), light: [near, triangles, toEnd], own: [two], why: () => 'The star has a twin: from both points the network looks the same. Nobody can say which of the two is the star.' })) },
    { id: 'threerings', lv: [11, 12], say: 'Three steps out before anything differs: start at the point that is unlike all others, and walk back.',
      draw: seek((r, level) => ({ cue: 'three', crowd: 3, size: level === 11 ? [[8, 10], [9, 10], [9, 11]] : [[9, 11], [9, 12]], cross: 2, light: [two, triangles, toEnd, sizes, square], own: [three], why: (g, s) => { const l = alike(g, s, [two, triangles, toEnd, sizes, square]); return behind(g, s, l, 3) || `Around ${its_(l.length)} everything is the same for two steps. Only the third one tells them apart.`; } })) },
    { id: 'whole', lv: [11, 12], say: 'Step by step the numbers of lines are the same, near and far. Lay the networks on each other: begin with the points that can only go one way.',
      draw(r, level) { const [e, s, fool] = r.pick(WHOLE[level - 11].split(', ')).split('|'), g = { n: 0, e: e.split(' ').map(x => [+x[0], +x[1]]) }; g.n = 1 + Math.max(...g.e.flat()); return build(r, { a: g, s: +s, fool: [...fool].map(Number), cue: 'match', cross: 2, notes: true, why: 'Step by step its look-alike has the same numbers of lines. But only if the star goes here, every line finds a partner.', d: level === 11 ? 0.5 : 0.7 }); } }
  );

  /* ---------- held back for measuring ---------- */
  const thick = (r, g) => { g.e = g.e.map(([a, b]) => r.chance(0.36) ? [a, b, 2] : [a, b]); }, lit = (r, g) => { g.look = all(g.n).map(() => 0); r.sample(all(g.n), r.pick([3, 4])).forEach(p => { g.look[p] = 1; }); };
  /** The deeper one has to look, the higher: the point itself, its neighbours, what lies behind them. */
  /** Without its thick lines, or with every point dark, the network has to look the same from another point as from the star. Otherwise the bare lines give the answer, and nobody needs what is held back here. */
  const bare = g => ({ n: g.n, e: g.e.map(e => [e[0], e[1]]) }), hidden = (g, s) => { const b = bare(g); return W.twins(b, s, b).length > 1; };
  const deep = (level, a, b, c) => level <= a ? 0 : level <= b ? 1 : 2, held = (kind, lo, hi, a, b, why, least) => seek((r, level) => { const k = deep(level, a, b), n = level < lo + 2 ? 6 : level < hi - 2 ? 7 : 8; return { cue: ['count', 'near', 'two'][k], size: [[n, n], [n, n + 1]].concat(n === 8 ? [[8, 10]] : []), cross: cross(level), kinds: kind, ok: (g, s) => (!least || least(g)) && hidden(g, s), light: k ? [kinds(k - 1)] : [deg], own: [kinds(k)], fools: level > a - 1 && k === 0 ? 2 : 1, why: (g, s) => why[k] }; });
  const some = f => g => { const k = g.e.filter(f).length; return k > 1 && k < g.e.length - 1; };
  P.ideas.push(
    { id: 'thicklines', lv: [3, 9], held: true, say: 'Thick and thin lines: a part is also what kind of line a point holds.', draw: held(thick, 3, 9, 4, 7, ['Its look-alikes have as many lines, but not as many thick ones.', 'As many thick and thin lines, but they lead to other points. Only here the neighbours are the same.', 'The neighbours have the same thick and thin lines, too. Only the points behind them tell it.'], some(e => e[2] === 2)) },
    { id: 'looks', lv: [4, 10], held: true, say: 'Lit and dark points: the look belongs to the part, and so do the looks of the neighbours.', draw: held(lit, 4, 10, 5, 8, ['Its look-alikes have as many lines, but another look.', 'As many lines and the same look, but the neighbours are different: other looks or other lines.', 'The neighbours look the same, too. Only the points behind them tell it.']) },
    { id: 'mixed', lv: [8, 10], say: 'Arrows and plain lines in one network: the same number of each can still lead to different company.',
      draw: seek((r, level) => { const k = level === 8 ? 1 : 2; return { cue: ['count', 'near', 'two'][k], size: level === 8 ? [[8, 8], [8, 9]] : level === 9 ? [[8, 9], [9, 10]] : [[9, 10], [9, 11]], cross: cross(level), kinds: arrow(0.5), ok: some(e => e[2] === 1), light: [kinds(k - 1)], own: [kinds(k)], fools: 2, why: () => ['', 'The same arrows and plain lines, but they lead to other points. Only here the neighbours are the same.', 'The neighbours have the same arrows and lines, too. Only the points behind them tell it.'][k] }; }) }
  );

  /* ---------- the first puzzle: how the screen works ---------- */
  P.controls = () => {
    const F = FIGURES.man, a = { n: 8, e: F.e.map(x => x.slice()) }, to = [4, 2, 6, 0, 7, 3, 1, 5], b = { n: 8, e: a.e.map(([x, y]) => to[x] < to[y] ? [to[x], to[y]] : [to[y], to[x]]) };
    return { ask: 'Somebody shook the stick man. Where is his head now?', data: { a, b, s: 1, cue: 'count', fig: 'man', da: { s: [3, 5, 0], at: F.at.map(([x, y]) => x + 3 * y) }, db: { s: [3, 5, 2], at: [13, 14, 9, 11, 4, 8, 10, 2] }, why: 'His head has two lines. No other point has two.', win: 'There he is again. No line was lost.' }, answer: 2, trap: { move: 'fits', answer: 4 },
      guide: [{ say: 'The star is his head. It has two lines. Tap the point with two lines over here.', at: 'b2' }, { say: 'Every point keeps its lines, wherever it lies. Check puts him together again.', at: 'main' }] };
  };

  /* ================================================================== Show me, and what decided it ================================================================== */
  /** What tells the star from the quick answer, seen from the star's side: one point of the first drawing (never one of the second), and what is to be found there. */
  function look(it) {
    const D = it.data, { a, s } = D, x = it.trap && P.apart(D, P.wrong(D, it.trap.answer)), star = 'a' + s, d = deg(a, s), side = x && x.at[0] === 'a' && x.at !== star ? +x.at.slice(1) : null; if (!x) return { at: star, say: `The star has ${lines(d)}. How many points over there have as many?` };
    if (x.id === 'count') return x.kind === 'arrows' ? { at: star, say: `Count the arrows at the star: ${inn(a, s) ? NUM[inn(a, s)] : 'none'} in, ${out(a, s) ? NUM[out(a, s)] : 'none'} out.` } : x.kind === 'thick' ? { at: star, say: `The star has ${many(P.own(a, s).filter(k => a.e[k][2] === 2).length, 'thick line')}. Who has as many over there?` } : x.kind === 'look' ? { at: star, say: `The star’s point is ${a.look[s] ? 'lit' : 'dark'}. Which points over there are, too?` } : { at: star, say: `The star has ${lines(d)}. How many points over there have as many?` };
    if (x.id === 'near' && !a.look && a.e.some(e => e[2])) {      // which kind of line leads to what: something the look-alike has less often
      const of = (g, p) => W.map(g).near[p].map(q => ({ q, k: W.map(g).kind(p, q), n: deg(g, q) })), mine = of(a, s), other = of(D.b, P.wrong(D, it.trap.answer)), many_ = (l, z) => l.filter(y => y.k === z.k && y.n === z.n).length, z = mine.filter(y => many_(mine, y) > many_(other, y)).sort((u, v) => many_(other, u) - many_(other, v))[0];
      if (z) { const m = many_(other, z) ? many_(mine, z) : 1, one = m === 1, n = lines(z.n), to = one ? `this point with ${n}` : `points with ${n}`, C = one ? 'A' : cap(NUM[m]), kind = z.k === 2 ? 'thick' : a.e.some(e => e[2] === 1) ? 'plain' : 'thin'; return { at: 'a' + z.q, say: (z.k === 1 ? `${one ? 'An arrow leads' : C + ' arrows lead'} from the star to ${to}.` : z.k === -1 ? `${one ? 'An arrow comes' : C + ' arrows come'} to the star from ${to}.` : `${C} ${kind} ${one ? 'line leads' : 'lines lead'} from the star to ${to}.`) + ' Look for that.' }; }
      if (a.e.some(e => e[2] === 2)) return { at: star, say: 'Which neighbours of the star hang on a thick line, and which on a thin one?' };
    }
    if (x.id === 'near' && side !== null && a.look) return { at: x.at, say: `This ${a.look[side] ? 'lit' : 'dark'} neighbour of the star has ${lines(deg(a, side))}. Look for that.` };
    if (x.id === 'near' && side !== null && !a.e.some(e => e[2])) return { at: x.at, say: `This neighbour of the star has ${lines(deg(a, side))}. Look for that over there.` };
    if (x.id === 'triangle') return { at: star, say: triangles(a, s) ? 'Two neighbours of the star are joined. Where is that so over there?' : 'No two neighbours of the star are joined. Where is that so over there?' };
    if (x.id === 'toend') return { at: x.at, say: `This is the nearest dead end, ${lines(toEnd(a, s))} from the star. Count over there, too.` };
    if (x.id === 'four') return side !== null ? { at: x.at, say: 'Two different ways of two lines lead from the star to here. Look for that.' } : { at: star, say: 'Is the star on a ring of four lines? Then look at the others.' };
    if (x.id === 'gate') return { at: star, say: 'Take the star away in your head. Does all the rest still hang together?' };
    if (x.id === 'parts') return { at: star, say: 'Take the star away in your head. How many points are on each side?' };
    if (x.id !== 'match' && a.e.some(e => e[2] === 1)) { const n = x.far || 1, steps = n === 1 ? 'one step' : `${NUM[n]} steps`; return { at: star, say: x.way ? `Follow the arrows ${x.way === 'after' ? 'from the star' : 'back from the star'}, ${steps}. Does the way fork, meet or ${x.way === 'after' ? 'end' : 'begin'}?` : `Look around the star, ${steps} out. Which way do the arrows point?` }; }
    if (x.far && side !== null) return { at: x.at, say: `This point is ${lines(x.far)} from the star and has ${lines(deg(a, side))}. Look for that.` };
    const c = W.tints([a])[0], one = all(a.n).filter(p => p !== s).sort((p, q) => c.filter(z => z === c[p]).length - c.filter(z => z === c[q]).length || deg(a, q) - deg(a, p))[0], k = c.filter(z => z === c[one]).length; return { at: 'a' + one, say: k === 1 ? 'Start here: only one point over there can be this one.' : `Start here: only ${NUM[k]} points over there can be this one.` };
  }
  TR.helps['roles.networks'] = {
    ask: 'fits', kind: 'Say what is special about the star. Is it so for just one point?', where: it => look(it),
    decided(it) { const D = it.data, x = it.trap && P.apart(D, P.wrong(D, it.trap.answer), 'its look-alike'); if (!x || x.id === 'match' || /^The next/.test(x.say)) return null; return { at: x.at[0] === 'a' ? x.at : 'a' + D.s, say: x.say }; }
  };
})();
