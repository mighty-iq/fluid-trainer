/* The ideas of Draw the after, and the families of rules they are made of.
   A family: the first rule is the one that is right, the others are what else a person may read in the pictures (`if` goes on after the word If). P.build (js/places/transform.js) holds a puzzle
   against every rule of every family and against the order cards, and throws it away when another one fits all that is shown and says something else in the frame. */
(function () {
  'use strict';
  const TR = globalThis.TR, P = TR.places.transform, { state, next, end, text, cells, born, quarter, facing, along } = P.kit, SIDES = P.kit.sides, F = P.rules, C3 = ['b', 'o', 'g'], NAME = { b: 'blue', o: 'orange', g: 'green', p: 'purple' };
  const Up = s => s[0].toUpperCase() + s.slice(1), third = (a, b) => C3.find(c => c !== a && c !== b), DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]], pairs = l => l.flatMap(a => l.filter(b => b !== a).map(b => [a, b]));
  const TO = { right: 'to the right', left: 'to the left', top: 'up', bottom: 'down' }, FROM = { right: 'from the left', left: 'from the right', top: 'from below', bottom: 'from above' }, WAY = { right: 'right', left: 'left', top: 'up', bottom: 'down' }, AXES = ['row', 'column'];
  const at = (s, g, x, y) => x >= 0 && y >= 0 && x < s.w && y < s.h ? g[y * s.w + x] : null;      // undefined: empty, null: outside
  const move = (q, x, y) => ({ k: q.k, x, y, c: q.c }), dyed = (q, c) => ({ k: q.k, x: q.x, y: q.y, c });

  /** The right rule stands first: the one with number i of the list, the others after it in their order. */
  const lead = (l, i) => [l[i]].concat(l.filter((_, j) => j !== i));

  /* ================= families ================= */
  /* water that rises */
  const depth = s => { const g = cells(s); let k = 0; for (; k < s.h; k++) for (let x = 0; x < s.w; x++) { const q = g[(s.h - 1 - k) * s.w + x]; if (!q || q.c !== '~') return k; } return k; };
  const flood = (s, to, keep) => { const g = cells(s), p = []; for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) { const q = g[y * s.w + x]; if (y < s.h - to || (q && q.c === '~')) { if (q) p.push(q); } else p.push(keep && q ? q : born(x, y, '~')); } return next(s, p); };
  F.tide = { needs: '~', all: () => SIDES.flatMap(side => [1, 2].map(n => ({ side, n }))), of: ({ side, n }) => [
    { if: `the water came ${n === 1 ? 'one line' : 'two lines'} further`, run: facing(side, s => [flood(s, depth(s) + n)]) },
    { if: 'the water got twice as wide', run: facing(side, s => [flood(s, depth(s) * 2)]) },
    { if: 'everything floated on the water', run: facing(side, s => [flood(next(s, s.p.map(q => q.c === '~' ? q : move(q, q.x, q.y - n)).filter(q => q.y >= 0)), depth(s) + n, true)]) },
    { if: 'things stayed where the water came', run: facing(side, s => [flood(s, depth(s) + n, true)]) },
    ...[2, 3, 4].map(k => ({ if: `the water always came up to line ${k}`, run: facing(side, s => [flood(s, Math.max(k, depth(s)))]) })),
    { if: 'the water stopped below the first thing', run: facing(side, s => { const l = s.p.filter(q => q.c !== '~'); return [l.length ? flood(s, Math.max(depth(s), s.h - 1 - Math.min(...l.map(q => q.y)))) : s]; }) }, { if: 'the water rose until a line was free', run: facing(side, s => { const g = cells(s); let k = depth(s); while (k < s.h && Array.from({ length: s.w }, (_, x) => g[(s.h - 1 - k) * s.w + x]).some(Boolean)) k++; return [flood(s, k)]; }) }
  ] };

  /* each colour has its own way; `dir` says for a piece: -1 up, 1 down, 0 stays */
  const lift = (s, dir, through) => {
    const g = cells(s), p = [];
    for (let x = 0; x < s.w; x++) {
      let ups = [], downs = [], free = [];
      const flush = () => { ups.forEach((q, i) => p.push(move(q, x, free[i]))); downs.forEach((q, i) => p.push(move(q, x, free[free.length - downs.length + i]))); ups = []; downs = []; free = []; };
      for (let y = 0; y < s.h; y++) { const q = g[y * s.w + x], d = q ? dir(q, s) : 0; if (q && !d) { if (!through) flush(); p.push(q); } else { free.push(y); if (q) (d < 0 ? ups : downs).push(q); } }
      flush();
    }
    return [next(s, p)];
  };
  const one = (s, dir) => { const g = cells(s); return [next(s, s.p.map(q => { const d = dir(q, s), y = q.y + d; return d && at(s, g, q.x, y) === undefined ? move(q, q.x, y) : q; }))]; };
  F.balloons = { does: 'mix dye', line: o => o.side === 'bottom' || o.side === 'top' ? 'column' : 'row', all: () => pairs(C3).flatMap(([up, down]) => ['bottom', 'right'].map(side => ({ up, down, side }))), of: ({ up, down, side }) => {
    const [U, D] = side === 'bottom' ? ['up', 'down'] : ['left', 'right'], still = third(up, down), d = q => q.c === up ? -1 : q.c === down ? 1 : 0, r = (say, f) => ({ if: say, run: facing(side, f) });
    return [r(`${NAME[up]} went ${U} and ${NAME[down]} ${D}`, s => lift(s, d)), r('each half went to its own side', s => lift(s, q => q.y < s.h / 2 - 0.5 ? -1 : q.y > s.h / 2 - 0.5 ? 1 : 0)), r(`everything went ${U}`, s => lift(s, () => -1)), r(`everything went ${D}`, s => lift(s, () => 1)),
      r(`${NAME[down]} went ${U} and ${NAME[up]} ${D}`, s => lift(s, q => -d(q))), r('each one moved just one cell', s => one(s, d)),  r(`only ${NAME[up]} moved`, s => lift(s, q => q.c === up ? -1 : 0)), r(`only ${NAME[down]} moved`, s => lift(s, q => q.c === down ? 1 : 0)),
      r(`${NAME[still]} went ${D} too`, s => lift(s, q => q.c === up ? -1 : 1)), r(`${NAME[still]} went ${U} too`, s => lift(s, q => q.c === down ? 1 : -1)), r(`${NAME[still]} stopped nobody`, s => lift(s, d, true)), ...[2, 3].map(k => r(`each one moved up to ${k === 2 ? 'two' : 'three'} cells`, s => { let z = s; for (let i = 0; i < k; i++) z = one(z, d)[0]; return [z]; }))];
  } };

  /* snow lies on what is seen first from outside */
  const snowed = (s, where) => { const g = cells(s), p = s.p.slice(); for (let x = 0; x < s.w; x++) { const col = Array.from({ length: s.h }, (_, y) => !!g[y * s.w + x]), top = g[col.indexOf(true) * s.w + x]; for (const y of where(col, s.h, top && top.c !== 'w')) if (y >= 0 && !col[y]) p.push(born(x, y, 's')); } return [next(s, p)]; };
  F.snow = { gives: 's', all: () => SIDES.map(side => ({ side })), of: ({ side }) => [
    [`the snow flew ${{ bottom: 'down', top: 'up', left: 'to the left', right: 'to the right' }[side]}`, (c, h) => [(c.indexOf(true) + h + 1) % (h + 1) - 1]], ['the snow got inside too', (c, h) => c.map((_, y) => !c[y] && (y === h - 1 || c[y + 1]) ? y : -1)], ['no snow stuck to the edge', c => [c.indexOf(true) - 1]],
    ['snow stuck only to the edge', (c, h) => [h - 1]], ['the snow flew through everything', (c, h) => { let y = h - 1; while (y >= 0 && c[y]) y--; return [y]; }], ['the snow lay two deep', (c, h) => { const y = (c.indexOf(true) + h + 1) % (h + 1) - 1; return [y, y - 1]; }],
    ['no snow stuck to blue or orange', (c, h, who) => who ? [] : [(c.indexOf(true) + h + 1) % (h + 1) - 1]], ['every free cell at the edge got snow', (c, h) => [(c.indexOf(true) + h + 1) % (h + 1) - 1, h - 1]]
  ].map(([say, f]) => ({ if: say, run: s => snowed(s, f) })).concat({ if: 'no snow lay right beside a wall', run: s => { const g = cells(s), z = snowed(s, (c, h) => [(c.indexOf(true) + h + 1) % (h + 1) - 1])[0], wall = (x, y) => (at(s, g, x, y) || {}).c === 'w'; return [next(z, z.p.filter(q => q.c !== 's' || !(wall(q.x - 1, q.y) || wall(q.x + 1, q.y))))]; } }, { if: 'the edge beside a wall stayed dry', run: s => { const g = cells(s), z = snowed(s, (c, h) => [(c.indexOf(true) + h + 1) % (h + 1) - 1])[0], wall = (x, y) => (at(s, g, x, y) || {}).c === 'w'; return [next(z, z.p.filter(q => q.c !== 's' || q.y < s.h - 1 || !(wall(q.x - 1, q.y) || wall(q.x + 1, q.y))))]; } }).map(r => ({ if: r.if, run: facing(side, r.run) })) };

  /* it snows; some drive one cell on before it, some after it. Where one stood when it snowed, the ground is dry */
  const white = s => { const g = cells(s), p = s.p.slice(); for (let i = 0; i < s.w * s.h; i++) if (!g[i]) p.push(born(i % s.w, Math.floor(i / s.w), 's')); return next(s, p); };
  const onward = (s, who) => { const g = cells(s), goes = q => { if (!q || !who.includes(q.c)) return false; const t = at(s, g, q.x, q.y + 1); return t !== null && (!t || t.c === 's' || goes(t)); }, on = new Map(); s.p.forEach(q => { if (goes(q)) on.set(q.x + ',' + (q.y + 1), q); }); return next(s, s.p.filter(q => q.c !== 's' || !on.has(q.x + ',' + q.y)).map(q => goes(q) ? move(q, q.x, q.y + 1) : q)); };
  const drives = (first, last) => s => { const a = first.length ? onward(s, first) : s, b = white(a); return (first.length ? [a] : []).concat([b], last.length ? [onward(b, last)] : []); };
  /** The same with two cells instead of one: where somebody only drove through, the snow lies on. */
  const twice = (first, last) => s => {
    const go = (t, who) => { const a = onward(t, who), z = onward(a, who), g = cells(z), old = cells(t); return next(z, z.p.concat(a.p.filter(q => who.includes(q.c) && at(z, g, q.x, q.y) === undefined && (at(t, old, q.x, q.y) || {}).c === 's').map(q => born(q.x, q.y, 's')))); };
    const a = first.length ? go(s, first) : s, b = white(a); return [last.length ? go(b, last) : b];
  };
  F.parked = { gives: 's', all: () => SIDES.flatMap(side => C3.flatMap(late => [null].concat(C3.filter(c => c !== late)).map(early => ({ side, late, early })))), of: ({ side, late, early }) => (early ? [
    [`they drove ${WAY[side]}, ${NAME[early]} early, ${NAME[late]} late`, [early], [late]], ['everybody drove before it snowed', [early, late], []], ['everybody drove after it snowed', [], [early, late]], [`${NAME[late]} drove before and ${NAME[early]} after the snow`, [late], [early]], [`${NAME[third(early, late)]} drove early too`, C3.filter(c => c !== late), [late]], [`${NAME[third(early, late)]} drove late too`, [early], C3.filter(c => c !== early)]
  ] : [[`${NAME[late]} drove ${WAY[side]} after it snowed`, [], [late]], [`${NAME[late]} drove before it snowed`, [late], []], ['nobody drove at all', [], []], ...C3.filter(c => c !== late).flatMap(c => [[`${NAME[c]} drove early too`, [c], [late]], [`${NAME[c]} drove late too`, [], [late, c]]]), ['all others drove early', C3.filter(c => c !== late), [late]], ['all drove late', [], C3]]).map(([say, a, b]) => ({ if: say, run: facing(side, drives(a, b)) })).concat({ if: 'they drove two cells', run: facing(side, twice(early ? [early] : [], [late])) }) };

  /* fire takes the trees beside it and leaves ash */
  const NEAR8 = DIRS.concat([[1, 1], [1, -1], [-1, 1], [-1, -1]]);
  const burn = (s, o) => {
    const g = cells(s), lit = new Set(s.p.filter(q => q.c === 'h').map(q => q.k)), near = o.near || DIRS; let hot = s.p.filter(q => q.c === 'h');
    for (let i = 0; i < (o.times || 1) && hot.length; i++) { const now = []; for (const q of hot) for (const [dx, dy] of near) { let t = at(s, g, q.x + dx, q.y + dy); if (t === undefined && o.over) t = at(s, g, q.x + 2 * dx, q.y + 2 * dy); if (t && t.c === 't' && !lit.has(t.k)) { lit.add(t.k); now.push(t); if (o.single) break; } } hot = now; }
    const last = new Set(hot.map(q => q.k)), out = o.out === undefined ? 'a' : o.out;
    return [next(s, s.p.map(q => q.c === 'h' || (o.last && lit.has(q.k) && !last.has(q.k)) ? out ? dyed(q, out) : null : lit.has(q.k) ? dyed(q, 'h') : q).filter(Boolean))];
  };
  F.fire = { needs: 'th', all: () => [{ slant: 0 }, { slant: 1 }], of: ({ slant }) => { const near = slant ? NEAR8 : DIRS; return [
    { if: slant ? 'the fire went slanting too' : 'the fire never went slanting', run: s => burn(s, { near }) }, { if: 'the whole wood caught fire', run: s => burn(s, { times: 30, near }) }, { if: slant ? 'the fire never went slanting' : 'the fire went slanting too', run: s => burn(s, { near: slant ? DIRS : NEAR8 }) }, { if: 'the old fire kept burning', run: s => burn(s, { out: 'h', near }) },
    { if: 'the old fire left nothing', run: s => burn(s, { out: null, near }) }, { if: 'the fire jumped over a gap', run: s => burn(s, { near, over: true }) }, { if: 'only the old fire went out', run: s => burn(s, { near: [] }) }, { if: 'each fire took one tree', mute: true, run: s => burn(s, { single: true, near }) }, { if: 'a tree between two fires was spared', run: s => { const g = cells(s), two1 = q => near.filter(([dx, dy]) => (at(s, g, q.x + dx, q.y + dy) || {}).c === 'h').length > 1, z = burn(s, { near })[0], spared = new Set(s.p.filter(q => q.c === 't' && two1(q)).map(q => q.k)); return [next(z, z.p.map(q => spared.has(q.k) ? dyed(q, 't') : q))]; } }, { if: 'the fire took two steps', run: s => burn(s, { times: 2, last: true, near }) }, { if: 'the fire took two steps and burns there', mute: true, run: s => { const z = burn(s, { times: 2, near })[0], old = new Set(s.p.filter(q => q.c === 'h').map(q => q.k)); return [next(s, z.p.map(q => old.has(q.k) ? dyed(q, 'a') : q))]; } },
    ...[['right', 1, 0], ['left', -1, 0], ['down', 0, 1], ['up', 0, -1]].map(([say, x, y]) => ({ if: 'the fire never went ' + say, run: s => burn(s, { near: near.filter(d => !(x && d[0] === x) && !(y && d[1] === y)) }) })),
    ...[['only up and down', 0], ['only left and right', 1]].map(([say, k]) => ({ if: 'the fire went ' + say, run: s => burn(s, { near: DIRS.filter(d => !d[k]) }) })), { if: 'the fire went only slanting', run: s => burn(s, { near: NEAR8.slice(4) }) }
  ]; } };

  /* frost: a cell with two icy neighbours turns to ice; with `melt` ice that has none melts, at the same moment. grow and out look at how many of the neighbours are ice, and at which */
  const freeze = (s, grow, out, near) => {
    const g = cells(s), p = [];
    for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) { const q = g[y * s.w + x], l = (near || DIRS).map(([a, b]) => (at(s, g, x + a, y + b) || {}).c === 'z'), n = l.filter(Boolean).length; if (q ? !(q.c === 'z' && out && out(n)) : grow(n, l)) p.push(q || born(x, y, 'z')); }
    return next(s, p);
  };
  /** The same on a picture as text, for the many that are tried while a puzzle is made. */
  const iced = (t, g, out) => {
    const w = t.indexOf('/') + 1, eight = g[2] === NEAR8, z = i => t[i] === 'z', l = [false, false, false, false]; let o = '';
    for (let i = 0; i < t.length; i++) {
      const c = t[i]; if (c === '/') { o += c; continue; }
      l[0] = z(i + 1); l[1] = z(i - 1); l[2] = z(i + w); l[3] = z(i - w); const four = l[0] + l[1] + l[2] + l[3];
      if (c === 'z') o += out && out(four) ? '.' : 'z'; else o += g[1](eight ? four + z(i + w + 1) + z(i + w - 1) + z(i - w + 1) + z(i - w - 1) : four, l) ? 'z' : '.';
    }
    return o;
  };
  /* how: 0 ice on two or more sides, 1 on exactly one side, 2 three of the eight around · melt: -1 never, 0 ice without ice beside it, 1 ice with one icy side or none */
  F.frost = { needs: 'z', does: 'mix add gone', all: () => [[0, -1], [1, -1], [2, -1], [0, 0], [0, 1], [1, 0], [1, 1]].map(([how, melt]) => ({ how, melt })), of: ({ how, melt }) => {
    const GROW = [['two icy sides were enough', n => n > 1], ['it took exactly one icy side', n => n === 1], ['three of the eight around were enough', n => n > 2, NEAR8], ['one icy side was enough', n => n > 0], ['it took exactly two icy sides', n => n === 2], ['only gaps between two icy ones froze', (n, l) => (l[0] && l[1]) || (l[2] && l[3])],
      ['only corners between icy ones froze', (n, l) => (l[0] || l[1]) && (l[2] || l[3])], ['two of the eight around were enough', n => n > 1, NEAR8], ['it took three icy sides', n => n > 2], ['one of the eight around was enough', n => n > 0, NEAR8], ['it took exactly one of the eight around', n => n === 1, NEAR8]];
    const g0 = GROW[how], none = () => false, out = m => m < 0 ? null : n => n <= m, m = out(melt), say = ['ice without ice beside it melted', 'ice with only one icy side melted too'];
    const both = (s, g, o) => { const a = freeze(s, g[1], null, g[2]), b = freeze(s, none, o || null), left = new Set(b.p.map(q => q.x + ',' + q.y)), old = new Set(s.p.map(q => q.x + ',' + q.y)); return next(s, a.p.filter(q => { const k = q.x + ',' + q.y; return !old.has(k) || left.has(k); })); }, r = (say1, g, o) => ({ if: say1, run: s => [both(s, g, o)], quick: t => iced(t, g, o) }), once = s => both(s, g0, m);
    const l = lead(GROW, how).map(g => r(g[0], g, m)); if (melt >= 0) l[0].mute = true;      // in short words two things can't be said
    l.push(...[-1, 0, 1].filter(k => k !== melt).map(k => r(k < 0 ? 'no ice melted' : k > melt ? say[k] : 'only ice without ice beside it melted', g0, out(k))), { if: 'it happened twice', run: s => { const a = once(s); return [a, both(a, g0, m)]; } });
    l.push(...[0, 2].map(i => Object.assign(r(i ? 'only gaps from top to bottom froze' : 'only gaps from left to right froze', ['', (n, d) => d[i] && d[i + 1]], m), { mute: true })));
    l.push({ if: 'only the biggest piece grew', mute: true, run: s => { const big = lumps(s).sort((a, b) => b.p.length - a.p.length)[0], on = new Set((big ? big.p : []).map(q => q.x + ',' + q.y)), a = once(s), old = new Set(s.p.map(q => q.x + ',' + q.y)); return [next(s, a.p.filter(q => old.has(q.x + ',' + q.y) || DIRS.some(([x, y]) => on.has((q.x + x) + ',' + (q.y + y)))))]; } });
    if (melt < 0) l.push({ if: 'the frost went on to the end', run: s => { const f = [once(s)]; for (let i = 0; i < 40; i++) { const a = once(f[i]); if (text(a) === text(f[i])) break; f.push(a); } return f.length > 4 ? f.slice(0, 3).concat(f[f.length - 1]) : f; } });
    else l.push(r('nothing new froze', ['', none], m), { if: 'it melted first and froze then', run: s => { const a = freeze(s, none, m); return [a, both(a, g0, null)]; } }, { if: 'it froze first and melted then', run: s => { const a = both(s, g0, null); return [a, freeze(a, none, m)]; } }, r('ice with four icy sides melted too', g0, n => n <= melt || n === 4),
      { if: 'slanting ice kept it from melting', run: s => { const a = freeze(s, g0[1], null, g0[2]), b = freeze(s, none, n => n <= melt, NEAR8), left = new Set(b.p.map(q => q.x + ',' + q.y)), old = new Set(s.p.map(q => q.x + ',' + q.y)); return [next(s, a.p.filter(q => { const k = q.x + ',' + q.y; return !old.has(k) || left.has(k); }))]; } });
    return l;
  } };

  /* balls out of one jar into the other: geo.jars [[x, width], [x, width]] */
  const inJar = (s, j) => s.p.filter(q => q.x >= j[0] && q.x < j[0] + j[1]), place = (s, j, i) => [j[0] + i % j[1], s.h - 1 - Math.floor(i / j[1])], above = l => l.slice().sort((a, b) => a.y - b.y || b.x - a.x);
  F.pour = { geo: 'jars', all: () => [{ from: 0 }, { from: 1 }], of: ({ from }) => {      // from: 0 the left jar is emptied, 1 the right one
    const r = (say, f) => ({ if: say, run: s => { const a = s.geo.jars[from], b = s.geo.jars[1 - from]; return f(s, a, b, above(inJar(s, a)), inJar(s, b)); } });
    const all = (s, a, b, full, low, n) => next(s, low.concat(Array.from({ length: n }, (_, i) => { const [x, y] = place(s, b, low.length + i), q = full[i]; return q ? move(q, x, y) : born(x, y, full[0].c); }).filter(q => q.y >= 0)));
    return [r(`the ${from ? 'right' : 'left'} jar was emptied`, (s, a, b, full, low) => [all(s, a, b, full, low, full.length)]), r('they stood as high as before', (s, a, b, full, low) => full.length ? [all(s, a, b, full, low, Math.ceil(full.length / a[1]) * b[1])] : [s]),
      r('the pile kept its shape', (s, a, b, full, low) => [next(s, full.filter(q => q.x - a[0] < b[1]).map(q => move(q, q.x - a[0] + b[0], q.y)))]), r('the two jars changed places', (s, a, b, full, low) => [next(s, full.map((q, i) => move(q, ...place(s, b, full.length - 1 - i))).concat(above(low).map((q, i) => move(q, ...place(s, a, low.length - 1 - i)))))]),
      r('one ball too few came along', (s, a, b, full, low) => [all(s, a, b, full, low, Math.max(0, full.length - 1))]), r('each row began on the right', (s, a, b, full, low) => [next(s, low.concat(full.map((q, i) => { const [x, y] = place(s, b, low.length + i); return move(q, 2 * b[0] + b[1] - 1 - x, y); }).filter(q => q.y >= 0)))]),
      r('the new balls went to the bottom', (s, a, b, full, low) => [next(s, full.map((q, i) => move(q, ...place(s, b, i))).concat(above(low).reverse().map((q, i) => move(q, ...place(s, b, full.length + i)))).filter(q => q.y >= 0))]), r('the jar was filled to the top', (s, a, b, full, low) => full.length ? [all(s, a, b, full, low, Math.max(0, (s.h - 1) * b[1] - low.length))] : [s])];
  } };

  /* one walks, and whoever holds on comes along */
  const group = (s, from, near) => { const g = cells(s), in1 = new Set(from.map(q => q.k)), todo = from.slice(); while (todo.length) { const q = todo.pop(); for (const [dx, dy] of near || DIRS) { const t = at(s, g, q.x + dx, q.y + dy); if (t && !in1.has(t.k)) { in1.add(t.k); todo.push(t); } } } return in1; };
  const walk = (s, who, n) => { const f = []; for (let i = 1; i <= n; i++) { const on = new Set(s.p.filter(q => who.has(q.k)).map(q => q.x + ',' + (q.y + i))); f.push(next(s, s.p.filter(q => who.has(q.k) || !on.has(q.x + ',' + q.y)).map(q => who.has(q.k) ? move(q, q.x, q.y + i) : q).filter(q => q.y < s.h))); } return f; };      // whoever walks covers the others
  F.hands = { does: 'mix gone dye', line: o => o.side === 'bottom' || o.side === 'top' ? 'column' : 'row', all: () => SIDES.flatMap(side => [1, 2].flatMap(n => C3.map(lead => ({ side, n, lead })))), of: ({ side, n, lead }) => {
    const r = (say, who) => ({ if: say, run: facing(side, s => { const l = s.p.filter(q => q.c === lead); return walk(s, who(s, l, cells(s)), n); }) });
    return [r(`${NAME[lead]} moved ${n === 1 ? 'one cell' : 'two cells'} ${WAY[side]} with its group`, (s, l) => group(s, l)), r(`only ${NAME[lead]} moved`, (s, l) => new Set(l.map(q => q.k))), r('everybody moved', s => new Set(s.p.map(q => q.k))), r(`all in one line with ${NAME[lead]} moved`, (s, l) => new Set(s.p.filter(q => l.some(a => a.x === q.x)).map(q => q.k))),
      r(`only those right beside ${NAME[lead]} came along`, (s, l) => new Set(s.p.filter(q => l.some(a => Math.abs(a.x - q.x) + Math.abs(a.y - q.y) <= 1)).map(q => q.k))), r('those at a corner came along too', (s, l) => group(s, l, NEAR8)),
      { if: 'they went as far as they could', run: facing(side, s => { const who = group(s, s.p.filter(q => q.c === lead)), g = cells(s); let k = 0; const free1 = i => s.p.every(q => { if (!who.has(q.k)) return true; const t = at(s, g, q.x, q.y + i); return t !== null && (!t || who.has(t.k)); }); while (who.size && k < s.h && free1(k + 1)) k++; return k ? walk(s, who, k) : [s]; }) }];
  } };

  /* paint that is still wet prints on the other half when the page is folded */
  const print = (s, wet, way, o) => {
    const g = cells(s), p = o && o.leave ? s.p.filter(q => !wet(q)) : s.p.slice();
    for (const q of s.p) if (wet(q)) { const [x, y] = o && o.push ? way === 'column' ? [(q.x + s.w / 2) % s.w, q.y] : [q.x, (q.y + s.h / 2) % s.h] : way === 'column' ? [s.w - 1 - q.x, q.y] : [q.x, s.h - 1 - q.y]; if (!at(s, g, x, y)) p.push({ k: (o && o.leave ? '' : 'c' + way[0]) + q.k, x, y, c: q.c }); }
    return next(s, p);
  };
  F.paint = { does: 'add mix', all: () => C3.flatMap(wet => ['column', 'row', 'both'].map(way => ({ wet, way }))), of: ({ wet, way }) => {
    const r = (say, w, o) => ({ if: say, run: s => { const a = print(s, w, way === 'both' ? 'column' : way, o); return way === 'both' ? [a, print(a, w, 'row', o)] : [a]; } }), is = q => q.c === wet;
    return [r(`only ${NAME[wet]} was wet, folded ${{ column: 'left to right', row: 'top to bottom', both: 'twice' }[way]}`, is), r('every colour printed on the other side', () => true), r(`${NAME[wet]} was pushed over, not folded over`, is, { push: true }), r(`${NAME[wet]} went to the other side`, is, { leave: true }), r('everything went to the other side', () => true, { leave: true }), ...C3.filter(c => c !== wet).map(c => r(`only ${NAME[c]} was still wet`, q => q.c === c)), ...C3.filter(c => c !== wet).map(c => r(`only ${NAME[c]} was dry`, q => q.c !== c)),
      ...['column', 'row', 'both'].filter(w => w !== way).map(w => ({ if: { column: 'the page was folded only left to right', row: 'the page was folded only top to bottom', both: 'the page was folded twice' }[w], run: s => { const a = print(s, is, w === 'both' ? 'column' : w); return w === 'both' ? [a, print(a, is, 'row')] : [a]; } }))];
  } };

  /* a spring at the top: water falls, and on a stone it runs to both sides until it can fall again */
  const run = (s, o) => {
    const g = cells(s), wet = new Map(), wall = (x, y) => y >= s.h || (at(s, g, x, y) || {}).c === 'w', open = (x, y) => x >= 0 && x < s.w && !wall(x, y), add = (x, y) => { const k = x + ',' + y; if (wet.has(k)) return false; if (!at(s, g, x, y)) wet.set(k, born(x, y, '~')); else wet.set(k, null); return true; };
    const todo = s.p.filter(q => q.c === '~').map(q => [q.x, q.y]);
    for (let i = 0; i < todo.length && i < 60; i++) {
      let [x, y] = todo[i]; if (i && !add(x, y)) continue; if (!i) add(x, y);
      let met = false; while (!met && y + 1 < s.h && (o.through || !wall(x, y + 1))) { y++; met = !wall(x, y) && !add(x, y); }      // it meets water that is there already
      if (met || y + 1 >= s.h || o.stops) continue;
      const ways = o.only ? [o.only] : [-1, 1], long = d => { for (let u = x + d, n = 1; open(u, y); u += d, n++) if (!wall(u, y + 1)) return n; return 99; }, to = o.close && long(-1) !== long(1) ? [long(-1) < long(1) ? -1 : 1] : ways;
      for (const d of to) for (let u = x + d, n = 1; ; u += d, n++) { if (!open(u, y)) { if (o.hollow && u >= 0 && u < s.w) o.hollow.push([u, y]); break; } if (!wall(u, y + 1) && !o.flat) { todo.push([u, y]); break; } add(u, y); if (o.flat && n > 9) break; }
    }
    return next(s, s.p.concat([...wet.values()].filter(Boolean)));
  };
  F.stream = { needs: '~w', gives: '~', does: 'add', all: () => [0, 1, 2].map(way => ({ way })), of: ({ way }) => lead([      // way: 0 both, 1 right, 2 left
    ['on a stone the water ran both ways', {}], ['on a stone the water always ran right', { only: 1 }], ['on a stone the water always ran left', { only: -1 }], ['a stone stopped the water', { stops: true }], ['the water ran straight through the stones', { through: true }], ['the water ran only to the nearer end', { close: true }], ...(way ? [] : [['the water never fell from the stone', { flat: true }]])
  ], way).map(([say, o]) => ({ if: say, run: s => [run(s, o)] })) };

  /* two in a row: the same ones run apart, different ones meet */
  const rowsOf = s => Array.from({ length: s.h }, (_, y) => s.p.filter(q => q.y === y).sort((a, b) => a.x - b.x));
  const pulled = (s, how) => [next(s, rowsOf(s).flatMap(row => { const l = row.filter(q => q.c !== 'w'), wall = row.find(q => q.c === 'w'); if (l.length !== 2) return row; const [a, b] = l, g = b.x - a.x - 1, h = how(a, b, !!wall && wall.x > a.x && wall.x < b.x), rest = wall ? [wall] : []; return rest.concat(h === 'apart' ? [move(a, 0, a.y), move(b, s.w - 1, b.y)] : h === 'meet' ? [move(a, a.x + Math.floor(g / 2), a.y), move(b, b.x - Math.ceil(g / 2), b.y)] : h === 'left' ? [a, move(b, a.x + 1, b.y)] : h === 'right' ? [move(a, b.x - 1, a.y), b] : h === 'middle' ? [move(a, (s.w >> 1) - 1, a.y), move(b, s.w >> 1, b.y)] : l); }))];
  F.magnets = { does: 'mix dye', line: o => o.axis, all: () => AXES.flatMap(axis => [0, 1].map(love => ({ axis, love }))), of: ({ axis, love }) => { const off = (a, b) => (a.c === b.c) === !love, A = love ? 'others' : 'the same ones', B = love ? 'the same ones' : 'others'; return [      // love: the same ones meet
    [love ? 'the same ones met and others ran apart' : 'the same ones ran apart and others met', (a, b, w) => w ? 'stay' : off(a, b) ? 'apart' : 'meet'], ['any two of them met', (a, b, w) => w ? 'stay' : 'meet'], ['any two of them ran apart', (a, b, w) => w ? 'stay' : 'apart'], [love ? 'the same ones ran apart and others met' : 'the same ones met and others ran apart', (a, b, w) => w ? 'stay' : off(a, b) ? 'meet' : 'apart'],
    ['only the second one came over', (a, b, w) => w ? 'stay' : off(a, b) ? 'apart' : 'left'], ['only the first one came over', (a, b, w) => w ? 'stay' : off(a, b) ? 'apart' : 'right'], [A + ' stood still', (a, b, w) => w || off(a, b) ? 'stay' : 'meet'], ['the wall held nobody back', (a, b) => off(a, b) ? 'apart' : 'meet'], [B + ' went to the middle of the picture', (a, b, w) => w ? 'stay' : off(a, b) ? 'apart' : 'middle'],
    ...[1, 2, 3, 4].map(n => [`only gaps of ${['one', 'two', 'three', 'four'][n - 1]} or more were closed`, (a, b, w) => w ? 'stay' : b.x - a.x - 1 >= n ? 'meet' : 'apart']), ...C3.flatMap(c => [[`pairs with ${NAME[c]} ran apart, others met`, (a, b, w) => w ? 'stay' : a.c === c || b.c === c ? 'apart' : 'meet'], [`pairs with ${NAME[c]} met, others ran apart`, (a, b, w) => w ? 'stay' : a.c === c || b.c === c ? 'meet' : 'apart'], [`only ${NAME[c]} pulled`, (a, b, w) => w || (a.c !== c && b.c !== c) ? 'stay' : off(a, b) ? 'apart' : 'meet']])
  ].map(([say, f]) => ({ if: say, mute: /pulled$/.test(say), run: along(axis, s => pulled(s, f)) })); } };

  /* two teams pull at a flag */
  const pull = (s, f) => { const p = rowsOf(s).flatMap(l => { const y = l.find(q => q.c === 'y'); if (!y) return []; const a = l.filter(q => q.c !== 'y' && q.x < y.x).length, b = l.filter(q => q.c !== 'y' && q.x > y.x).length; return [move(y, Math.max(0, Math.min(s.w - 1, f(y.x, a, b, s.w, l.filter(q => q.c !== 'y').map(q => q.x)))), y.y)]; }); const far = new Map(p.map(q => [q.k, q])); return [next(s, s.p.map(q => far.get(q.k) || q)), next(s, p)]; };
  F.tug = { line: o => o.axis, needs: 'y', all: () => AXES.flatMap(axis => [0, 1].map(all => ({ axis, all }))), of: ({ axis, all }) => lead([      // all: every one of the winners counts, not only those they have more
    ['only the difference counted', (x, a, b) => x + b - a], ['the flag moved one cell per winner', (x, a, b) => b > a ? x + b : a > b ? x - a : x], ['the stronger team won one cell', (x, a, b) => x + Math.sign(b - a)], ['the stronger team took the flag home', (x, a, b, w) => a > b ? 0 : b > a ? w - 1 : x],
    ['the flag went to the weaker team', (x, a, b) => x + a - b], ['the flag stayed where it was', x => x], ['the flag went to the nearest winner', (x, a, b, w, l) => a > b ? Math.max(...l.filter(i => i < x)) : b > a ? Math.min(...l.filter(i => i > x)) : x], ['the flag went to the last winner', (x, a, b, w, l) => a > b ? Math.min(...l) : b > a ? Math.max(...l) : x], ['half of all counted', (x, a, b) => x + Math.sign(b - a) * ((a + b) >> 1)], ['only the right counts', (x, a, b) => b], ['only the left counts', (x, a, b, w) => w - 1 - a]
  ], all).map(([say, f]) => ({ if: say, mute: /^only the (right|left) counts/.test(say), run: along(axis, s => pull(s, f)) })) };

  /* rock, paper, scissors: `beats` is a circle of three */
  const CIRCLES = [['b', 'o', 'g'], ['b', 'g', 'o']], ORDERS = CIRCLES.flatMap(c => [0, 1, 2].map(i => [c[i], c[(i + 1) % 3], c[(i + 2) % 3]]));
  const fight = (s, wins, tired) => { const g = cells(s), hit = q => DIRS.some(([dx, dy]) => { const t = at(s, g, q.x + dx, q.y + dy); return t && t.c !== q.c && wins(t, q); }), lost = new Set(s.p.filter(hit).map(q => q.k)); return [next(s, s.p.filter(q => !lost.has(q.k) || (tired && !DIRS.some(([dx, dy]) => { const t = at(s, g, q.x + dx, q.y + dy); return t && t.c !== q.c && wins(t, q) && !lost.has(t.k); }))))]; };
  F.rps = { does: 'gone', all: () => [{ circle: 0 }, { circle: 1 }], of: ({ circle }) => {
    const c = CIRCLES[circle], beats = (a, b) => c[(c.indexOf(a.c) + 1) % 3] === b.c, r = (say, w, t) => ({ if: say, run: s => fight(s, w, t) });
    return [r(`${NAME[c[0]]} beat ${NAME[c[1]]} and ${NAME[c[2]]} beat ${NAME[c[0]]}`, beats), ...ORDERS.map(o => r(`${NAME[o[0]]} was strongest and ${NAME[o[2]]} weakest`, (a, b) => o.indexOf(a.c) < o.indexOf(b.c))), r('the first one always won', (a, b) => a.x + a.y < b.x + b.y), r('the second one always won', (a, b) => a.x + a.y > b.x + b.y), r('a beaten one could not win any more', beats, true),
      ...[1, -1].map(d => { const far = (s, q) => Math.abs(q.x - (s.w - 1) / 2) + Math.abs(q.y - (s.h - 1) / 2); return { if: d > 0 ? 'the inner one won' : 'the outer one won', mute: true, run: s => fight(s, (a, b) => d * (far(s, a) - far(s, b)) < 0) }; }),
      { if: 'those at a corner fought too', run: s => { const g = cells(s); return [next(s, s.p.filter(q => !NEAR8.some(([dx, dy]) => { const t = at(s, g, q.x + dx, q.y + dy); return t && beats(t, q); })))]; } },
      { if: 'only pairs side by side fought', run: s => { const g = cells(s); return [next(s, s.p.filter(q => ![1, -1].some(dx => { const t = at(s, g, q.x + dx, q.y); return t && beats(t, q); })))]; } }, { if: 'only pairs above each other fought', run: s => { const g = cells(s); return [next(s, s.p.filter(q => ![1, -1].some(dy => { const t = at(s, g, q.x, q.y + dy); return t && beats(t, q); })))]; } },
      ...[1, -1].map(d => ({ if: `they fought one by one from the ${d > 0 ? 'top' : 'bottom'}`, run: s => { const gone = new Set(), g = cells(s); for (const q of s.p.slice().sort((a, b) => d * (a.y - b.y || a.x - b.x))) for (const [dx, dy] of d > 0 ? [[1, 0], [0, 1]] : [[-1, 0], [0, -1]]) { const t = at(s, g, q.x + dx, q.y + dy); if (t && !gone.has(q.k) && !gone.has(t.k)) { if (beats(q, t)) gone.add(t.k); else if (beats(t, q)) gone.add(q.k); } } return [next(s, s.p.filter(q => !gone.has(q.k)))]; } }))];
  } };

  /* a row that is told again and again, and each time a little is lost */
  const retell = (s, drop) => { const f = []; let l = s.p.filter(q => q.y === 0).sort((a, b) => a.x - b.x), p = s.p; for (let y = 1; y < s.h; y++) { l = drop(l); if (!l.length) break; p = p.concat(l.map((q, i) => ({ k: q.k + 'r' + y, x: i, y, c: q.c }))); f.push(next(s, p)); } return f.length ? f : [s]; };
  const upside = f => s => { const t = u => next(u, u.p.map(q => move(q, q.x, u.h - 1 - q.y))); return f(t(s)).map(t); };
  F.story = { does: 'add', all: () => [0, 1].flatMap(up => [0, 1, 2, 3].map(lost => ({ up, lost }))), of: ({ up, lost }) => lead([      // lost: 0 the middle, 1 the last two, 2 the first two, 3 both ends
    ['the middle was forgotten each time', l => l.filter((_, i) => i < l.length / 2 - 1 || i >= l.length / 2 + 1)], ['the last two were forgotten each time', l => l.slice(0, -2)], ['the first two were forgotten each time', l => l.slice(2)], ['the first and last were forgotten each time', l => l.slice(1, -1)],
    ['the third and fourth were forgotten each time', l => l.filter((_, i) => i !== 2 && i !== 3)], ['the second and third were forgotten each time', l => l.filter((_, i) => i !== 1 && i !== 2)], ['the ones beside the ends were forgotten', l => l.filter((_, i) => i !== 1 && i !== l.length - 2)], ['the two before the last were forgotten', l => l.filter((_, i) => i !== l.length - 3 && i !== l.length - 2)],
    ['last of each half gone', l => l.filter((_, i) => i !== l.length / 2 - 1 && i !== l.length - 1)], ['first of each half gone', l => l.filter((_, i) => i !== 0 && i !== l.length / 2)], ['no more than a third in one colour', l => { const n = {}; return l.filter(q => (n[q.c] = (n[q.c] || 0) + 1) <= Math.ceil(l.length / 3)).slice(0, l.length - 2); }], ['only one from each half', l => l.length === 6 ? [l[0], l[2], l[3], l[5]] : l.length === 4 ? [l[0], l[3]] : l.slice(0, -2)]
  ], lost).map(([say, f], i) => ({ if: say, mute: i > 7, run: up ? upside(s => retell(s, f)) : s => retell(s, f) })) };

  /* whoever stands between two of one colour takes it */
  const copy = (s, f) => { const rows = rowsOf(s); return [next(s, rows.flatMap(l => { const c = l.map(q => q.c), out = f(c); return l.map((q, i) => out[i] === q.c ? q : dyed(q, out[i])); }))]; };
  const topOf = c => { const n = {}; c.forEach(x => { n[x] = (n[x] || 0) + 1; }); const l = Object.keys(n).sort((a, b) => n[b] - n[a]); return l.length === 1 || n[l[0]] > n[l[1]] ? l[0] : null; };
  F.between = { does: 'dye', all: () => AXES.map(axis => ({ axis })), of: ({ axis }) => [
    [`only the two ${axis === 'row' ? 'left and right' : 'above and below'} counted`, c => c.map((x, i) => i && i < c.length - 1 && c[i - 1] === c[i + 1] ? c[i - 1] : x)], ['they changed one after the other', c => { const o = c.slice(); for (let i = 1; i < o.length - 1; i++) if (o[i - 1] === o[i + 1]) o[i] = o[i - 1]; return o; }], ['each one copied the one before', c => c.map((x, i) => i ? c[i - 1] : x)],
    ['the most common colour of its line won', c => { const t = topOf(c); return c.map(x => t || x); }], ['the ends copied their neighbour too', c => c.map((x, i) => i === 0 ? c[1] || x : i === c.length - 1 ? c[i - 1] : c[i - 1] === c[i + 1] ? c[i - 1] : x)], ['each one copied the one after', c => c.map((x, i) => i < c.length - 1 ? c[i + 1] : x)],
    [`they changed one by one from ${axis === 'row' ? 'the right' : 'below'}`, c => { const o = c.slice(); for (let i = o.length - 2; i > 0; i--) if (o[i - 1] === o[i + 1]) o[i] = o[i - 1]; return o; }], ['a single one in a longer row', c => c.map((x, i) => i && i < c.length - 1 && c[i - 1] === c[i + 1] && c[i - 1] !== x && (c[i - 2] === c[i - 1] || c[i + 2] === c[i + 1]) ? c[i - 1] : x)], ['they went on until nothing changed', c => { let o = c; for (let n = 0; n < 9; n++) o = o.map((x, i) => i && i < o.length - 1 && o[i - 1] === o[i + 1] ? o[i - 1] : x); return o; }]
  ].map(([say, f]) => ({ if: say, run: along(axis, s => copy(s, f)) })).concat([0, 1].map(turn => ({ mute: !!turn, if: `the two ${axis === 'row' ? 'above and below' : 'left and right'} counted too`, run: s => { const g = cells(s), c = (x, y) => (at(s, g, x, y) || {}).c, two = (q, a, b) => { const l = [c(q.x - a, q.y - b), c(q.x + a, q.y + b)]; return l[0] && l[0] === l[1] && l[0] !== q.c ? l[0] : null; }; return [next(s, s.p.map(q => dyed(q, ((axis === 'row') === !turn ? two(q, 1, 0) || two(q, 0, 1) : two(q, 0, 1) || two(q, 1, 0)) || q.c)))]; } }))) };

  /* two coats of paint, and perhaps a tape: marks on the left are for rows, marks on top for columns */
  F.coats = { does: 'add mix', on: s => s.p.every(q => !q.x || !q.y || q.c === 'x'), all: () => pairs(C3).flatMap(([row, col]) => ['row', 'col'].flatMap(first => ['before', 'between'].map(tape => ({ row, col, first, tape })))), of: ({ row, col, first, tape }) => {
    const paint = (o) => s => {
      const g = cells(s), ys = [], xs = []; for (let y = 1; y < s.h; y++) { const q = g[y * s.w]; if (q && q.c === row) ys.push(y); } for (let x = 1; x < s.w; x++) { const q = g[x]; if (q && q.c === col) xs.push(x); }
      const keep = s.p.filter(q => q.c !== 'x'), tapes = s.p.filter(q => q.c === 'x'), on = new Map(), taped = new Set(tapes.map(q => q.x + ',' + q.y)), f = [];
      const coat = (what, open) => { for (let y = 1; y < s.h; y++) for (let x = 1; x < s.w; x++) if ((what === 'row' ? ys.includes(y) : xs.includes(x)) && (open || !taped.has(x + ',' + y))) on.set(x + ',' + y, born(x, y, what === 'row' ? row : col, what[0])); };
      const show = t => f.push(next(s, keep.concat([...on.values()].filter(q => !t || !taped.has(q.x + ',' + q.y)), t ? tapes : [])));
      if (o.stop) { ys.forEach(y => { for (let x = 1, open = true; x < s.w; x++) { if (taped.has(x + ',' + y)) open = false; if (open) on.set(x + ',' + y, born(x, y, row, 'r')); } }); xs.forEach(x => { for (let y = 1, open = true; y < s.h; y++) { if (taped.has(x + ',' + y)) open = false; if (open && (o.first === 'row' || !on.has(x + ',' + y))) on.set(x + ',' + y, born(x, y, col, 'c')); } }); show(false); return f; }
      const second = o.first === 'row' ? 'col' : 'row', any = l => (l === 'row' ? ys : xs).length; if (any(o.first)) { coat(o.first, o.tape !== 'before'); show(true); } if (any(second)) { coat(second, !o.tape); show(true); } if (o.stays) return f.length ? f : [s]; if (tapes.length || !f.length) show(false); return f;
    };
    const other = first === 'row' ? 'col' : 'row', n = c => NAME[c === 'row' ? row : col];
    return [{ if: `${n(other)} was painted last`, run: paint({ first, tape }) }, { if: `${n(first)} was painted last`, run: paint({ first: other, tape }) }, { if: 'the paint went through the tape', run: paint({ first, tape: null }) }, { if: `the tape was there for ${tape === 'before' ? 'one colour only' : 'both colours'}`, run: paint({ first, tape: tape === 'before' ? 'between' : 'before' }) }, { if: 'the tape was still there', run: paint({ first, tape, stays: true }) }, { if: 'the paint stopped at the tape', run: paint({ first, tape, stop: true }) }].concat(tape === 'between' ? [{ if: 'the first paint covered the tape', run: s => {
      const f = paint({ first, tape })(s), g = cells(s), l = (x, y) => (at(s, g, x, y) || {}).c, a = first === 'row' ? row : col, b = first === 'row' ? col : row; return [next(s, f[f.length - 1].p.map(q => q.x && q.y && l(q.x, q.y) === 'x' && q.c === a && (first === 'row' ? l(q.x, 0) : l(0, q.y)) === b ? dyed(q, b) : q))]; } }, { if: 'where both cross on the tape it stayed empty', mute: true, run: s => { const f = paint({ first, tape })(s), g = cells(s), l = (x, y) => (at(s, g, x, y) || {}).c; return [next(s, f[f.length - 1].p.filter(q => !(q.x && q.y && l(q.x, q.y) === 'x' && l(q.x, 0) === col && l(0, q.y) === row)))]; } }] : []);
  } };

  /* lumps of clay: other shape, other place, the same number of cells. geo.sil: the new shapes, one digit each */
  const lumps = s => { const seen = new Set(), l = []; for (const q of s.p.slice().sort((a, b) => a.y - b.y || a.x - b.x)) if (!seen.has(q.k)) { const g = cells(s), one = [q]; seen.add(q.k); for (let i = 0; i < one.length; i++) for (const [dx, dy] of DIRS) { const t = at(s, g, one[i].x + dx, one[i].y + dy); if (t && t.c === q.c && !seen.has(t.k)) { seen.add(t.k); one.push(t); } } l.push({ c: q.c, p: one }); } return l; };
  const mid = p => [TR.sum(p.map(q => q.x)) / p.length, TR.sum(p.map(q => q.y)) / p.length], wide = p => Math.max(...p.map(q => q.x)) - Math.min(...p.map(q => q.x)), tall = p => Math.max(...p.map(q => q.y)) - Math.min(...p.map(q => q.y));
  const mould = (s, match) => {
    const from = lumps(s), sil = lumps(W1(s.geo.sil)), to = match(from, sil), f = []; let p = s.p.slice(); if (!to) return [s];
    from.map((a, i) => [a, sil[to[i]]]).sort((a, b) => b[0].p.length - a[0].p.length).forEach(([a, b]) => { if (!b) return; const old = new Set(a.p.map(q => q.k)); p = p.filter(q => !old.has(q.k)).concat(b.p.map((q, i) => a.p[i] ? move(a.p[i], q.x, q.y) : born(q.x, q.y, a.c, 'm'))); f.push(next(s, p)); });
    return f.length ? f : [s];
  };
  const W1 = t => state({ a: t }), rank = (l, key) => l.map((x, i) => [key(x.p), i]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(x => x[1]), byRank = key => (a, b) => { const x = rank(a, key), y = rank(b, key), to = []; x.forEach((i, k) => { to[i] = y[k]; }); return to; };
  const nearest = (a, b) => { const d = a.flatMap((x, i) => b.map((y, j) => { const [p, q] = [mid(x.p), mid(y.p)]; return [(p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2, i, j]; })).sort((x, y) => x[0] - y[0] || x[1] - y[1] || x[2] - y[2]), to = [], used = new Set(); for (const [, i, j] of d) if (to[i] === undefined && !used.has(j)) { to[i] = j; used.add(j); } return to; };
  F.clay = { geo: 'sil', all: () => [{}], of: () => [['each lump kept its number of cells', byRank(p => p.length)], ['each lump stayed near its old place', nearest], ['they kept their order from left to right', byRank(p => mid(p)[0])], ['they kept their order from top to bottom', byRank(p => mid(p)[1])], ['each lump stayed as wide as it was', byRank(p => wide(p) + p.length / 100)], ['each lump stayed as tall as it was', byRank(p => tall(p) + p.length / 100)], ['each lump stayed as long as it was', (a, b) => { const f = p => Math.max(wide(p), tall(p)), all = l => l.map(x => f(x.p)).sort().join(); return all(a) === all(b) ? byRank(p => f(p) * 100 + mid(p)[0])(a, b) : null; }]].map(([say, f]) => ({ if: say, run: s => mould(s, f) })) };

  /* wind: a wall holds what flies against it and shelters what lies behind it */
  const blown = (s, o) => { const p = []; for (let x = 0; x < s.w; x++) { const col = s.p.filter(q => q.x === x).sort((a, b) => a.y - b.y), w = col.filter(q => q.c === 'w'), first = w[0]; col.forEach((q, i) => { if (q.c === 'w') return p.push(q); const stop = w.find(a => a.y > q.y); if (first && q.y > first.y && !o.open && (!o.close || w.some(a => a.y === q.y - 1))) return p.push(q); if (o.still && first) return p.push(q); if (!stop && !o.edge) return; const end1 = stop ? stop.y : s.h, n = col.filter(a => a.c !== 'w' && a.y > q.y && a.y < end1).length; if (o.single && n) return; p.push(move(q, x, end1 - 1 - n)); }); } return [next(s, p)]; };
  F.wind = { line: o => o.side === 'bottom' || o.side === 'top' ? 'column' : 'row', needs: 'w', all: () => SIDES.map(side => ({ side })), of: ({ side }) => [
    [`the wind blew ${FROM[side]}`, {}], ['the wind blew behind the wall too', { open: true }], ['nothing moved where a wall stands', { still: true }], ['the edge of the picture held the leaves', { edge: true }], ['everything slid as far as it can', { edge: true, open: true }], ['only right behind a wall it was still', { close: true }], ['only one leaf stayed at the wall', { single: true }]
  ].map(([say, o]) => ({ if: say, run: facing(side, s => blown(s, o)) })) };

  /* seed, plant, flower; the flower drops its seed */
  const grow = (dx, dy) => s => { const seeds = s.p.filter(q => q.c === 'f').map(q => ({ k: q.k, x: q.x + dx, y: q.y + dy, c: 'v' })).filter(q => q.x >= 0 && q.y >= 0 && q.x < s.w && q.y < s.h), on = new Set(seeds.map(q => q.x + ',' + q.y)); return [next(s, s.p.filter(q => q.c !== 'f' && !on.has(q.x + ',' + q.y)).map(q => dyed(q, q.c === 'v' ? 'i' : 'f')).concat(seeds))]; };      // a seed takes the place on which it falls
  F.month = { needs: 'vif', all: () => [[0, 1], [1, 0], [-1, 0], [0, -1]].map(([dx, dy]) => ({ dx, dy })), of: ({ dx, dy }) => [
    { if: 'the seed fell beside the flower', run: grow(dx, dy) }, { if: 'the seed fell on the same cell', run: grow(0, 0) }, { if: 'the flower dropped two seeds', run: s => { const z = grow(dx, dy)(s)[0], g = cells(z); return [next(z, z.p.concat(s.p.filter(q => q.c === 'f' && at(z, g, q.x - dx, q.y - dy) === undefined).map(q => born(q.x - dx, q.y - dy, 'v'))))]; } }, { if: 'the flower died without a seed', run: s => [next(s, s.p.filter(q => q.c !== 'f').map(q => dyed(q, q.c === 'v' ? 'i' : 'f')))] }, ...[[0, 1], [1, 0], [-1, 0], [0, -1]].filter(d => d[0] !== dx || d[1] !== dy).map(d => ({ if: `the seed fell ${d[1] > 0 ? 'one cell lower' : d[1] < 0 ? 'one cell higher' : 'one cell to the ' + (d[0] > 0 ? 'right' : 'left')}`, run: grow(...d) }))
  ] };

  /* hermit crabs: the grey shell is empty, everybody wants one size more */
  const moving = (s, chain) => {
    const l = lumps(s), c = l.map(a => a.c), f = []; let e = l.findIndex(a => a.c === 'x');
    for (let n = 0; e >= 0 && n < 8; n++) { const i = chain(l, e, c); if (i === undefined || i < 0) break; c[e] = c[i]; c[i] = 'x'; e = i; f.push(next(s, l.flatMap((a, j) => a.p.map(q => q.c === c[j] ? q : dyed(q, c[j]))))); }
    return f.length ? f : [s];
  };
  const down = (key, ok) => (l, e) => { let b = -1; l.forEach((a, i) => { if (i !== e && ok(key(a.p), key(l[e].p)) && (b < 0 || !ok(key(a.p), key(l[b].p)))) b = i; }); return b; }, less = (a, b) => a < b, more = (a, b) => a > b;
  F.crabs = { does: 'dye', needs: 'x', all: () => [{ size: 0 }, { size: 1 }], of: ({ size }) => lead([      // size: 0 everybody wants a bigger shell, 1 everybody wants a smaller one
    ['the next smaller one moved in', down(p => p.length, less)], ['the next bigger one moved in', down(p => p.length, more)], ['the next one below moved in', down(p => mid(p)[1], more)], ['the next one above moved in', down(p => mid(p)[1], less)], ['the next one to the right moved in', down(p => mid(p)[0], more)], ['the next one to the left moved in', down(p => mid(p)[0], less)]
  ], size).map(([say, f]) => ({ if: say, run: s => moving(s, f) })).concat([{ if: 'only one of them moved', run: s => [moving(s, down(p => p.length, size ? more : less))[0]] }, { if: 'the smallest one moved in', run: s => [moving(s, (l, e) => rank(l, p => p.length).find(i => i !== e))[0]] }, { if: 'the biggest one moved in', run: s => [moving(s, (l, e) => rank(l, p => p.length).reverse().find(i => i !== e))[0]] }, { if: 'the longest side counted', mute: true, run: s => moving(s, down(p => Math.max(wide(p), tall(p)), size ? more : less)) }]) };

  /* sheets of paper on each other: geo.sheets [[x, y, w, h, colour]], the lowest first */
  const lay = (s, l) => { const c = {}; for (const [x, y, w, h, k] of l) for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) c[i + ',' + j] = k; const old = new Map(s.p.map(q => [q.x + ',' + q.y, q])); return next(s, Object.keys(c).map(k => { const q = old.get(k), [x, y] = k.split(',').map(Number); return q && q.c === c[k] ? q : born(x, y, c[k], 'u'); })); };
  F.sheet = { geo: 'sheets', all: () => [{ low: 0 }, { low: 1 }], of: ({ low }) => {      // low: the lowest sheet is pulled out, not the top one
    const r = (say, f) => ({ if: say, run: s => [lay(s, f(s.geo.sheets))] }), size = a => a[2] * a[3], top = l => l[l.length - 1], but = (l, a) => l.filter(x => x !== a), by = (l, f) => l.slice().sort((a, b) => f(a) - f(b));
    return lead([r('the top sheet was taken away', l => l.slice(0, -1)), r('the lowest sheet was taken away', l => l.slice(1)), { if: 'nothing lay under the top sheet', run: s => [next(s, s.p.filter(q => q.c !== top(s.geo.sheets)[4]))] }, ...C3.map(c => r(`${NAME[c]} was always taken away`, l => l.filter(a => a[4] !== c))), r('the biggest sheet was taken away', l => but(l, by(l, size)[l.length - 1])), r('the smallest sheet was taken away', l => but(l, by(l, size)[0])), r('the one in the middle was taken away', l => but(l, l[1]))], low);
  } };

  /* a fence on every cell that is as far from one house as from the other */
  const steps = (s, q, near) => { const g = cells(s), d = new Map([[q.x + ',' + q.y, 0]]), todo = [[q.x, q.y]]; for (let i = 0; i < todo.length; i++) { const [x, y] = todo[i], n = d.get(x + ',' + y); for (const [dx, dy] of near) { const t = at(s, g, x + dx, y + dy), k = (x + dx) + ',' + (y + dy); if (t === null || (t && t.c === 'w') || d.has(k)) continue; d.set(k, n + 1); todo.push([x + dx, y + dy]); } } return (x, y) => d.get(x + ',' + y); };
  const fenced = (s, f) => { const l = s.p.filter(q => q.c !== 'w'); if (l.length !== 2) return [s]; const g = cells(s), on = f(l[0], l[1], s), p = s.p.slice(); for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) if (!g[y * s.w + x] && on(x, y)) p.push(born(x, y, 'x')); return [next(s, p)]; };
  const evenly = d => (a, b) => (x, y) => d(x - a.x, y - a.y) === d(x - b.x, y - b.y);
  const king = (x, y) => Math.max(Math.abs(x), Math.abs(y)), town = (x, y) => Math.abs(x) + Math.abs(y), paths = near => (a, b, s) => { const [d, e] = [steps(s, a, near), steps(s, b, near)]; return (x, y) => d(x, y) !== undefined && d(x, y) === e(x, y); };
  F.fence = { gives: 'x', all: () => [{ slant: 0 }, { slant: 1 }], of: ({ slant }) => lead([
    ['nobody walked slanting', paths(DIRS)], ['slanting steps counted too', paths(NEAR8)], ['the fence ran straight through the middle', (a, b) => Math.abs(a.x - b.x) >= Math.abs(a.y - b.y) ? x => 2 * x === a.x + b.x : (x, y) => 2 * y === a.y + b.y], ['the way of a bird counted', evenly((x, y) => x * x + y * y)],
    ['nobody had to walk round a wall', evenly(slant ? king : town)], ['the walls and slanting steps did not matter', evenly(slant ? town : king)]
  ], slant).map(([say, f], i) => ({ if: say, mute: /did not matter/.test(say), run: s => fenced(s, f) })) };

  /* slow ones and fast ones on one road; nobody overtakes */
  const road = (s, speed, how) => next(s, rowsOf(s).flatMap(l => { const out = []; let front = s.w; for (let i = l.length - 1; i >= 0; i--) { const q = l[i], n = speed(q), want = q.x + n, old = l[i + 1] ? l[i + 1].x : s.w; const x = how === 'jump' ? want : how === 'wait' ? want < front ? want : q.x : how === 'old' ? Math.min(want, old - 1) : Math.min(want, front - 1); out.push(move(q, x, q.y)); front = x; } return out; }).filter((q, i, a) => q.x < s.w && a.findIndex(b => b.x === q.x && b.y === q.y) === i));
  F.road = { does: 'mix gone dye', line: o => o.side === 'bottom' || o.side === 'top' ? 'column' : 'row', all: () => pairs(C3).flatMap(([slow, fast]) => SIDES.flatMap(side => [1, 2].map(n => ({ slow, fast, side, n })))), of: ({ slow, fast, side, n }) => {
    const v = q => q.c === fast ? 2 : q.c === slow ? 1 : 0, r = (say, sp, how, m) => ({ if: say, run: facing(side, s => { const f = []; let t = flat1(s); for (let i = 0; i < (m || n); i++) { t = road(t, sp, how); f.push(flat1(t)); } return f; }) });
    return [r(`${NAME[fast]} went ${WAY[side]} twice as fast as ${NAME[slow]}`, v), r('the held-up ones did not move at all', v, 'wait'), r('the fast ones overtook', v, 'jump'), r('nobody went where somebody just stood', v, 'old'), { if: 'all in one line went as one, slowly', run: facing(side, s => { const t = flat1(s), low = new Map(); t.p.forEach(q => low.set(q.y, Math.min(low.get(q.y) || 9, v(q) || 9))); const f = []; for (let i = 1; i <= n; i++) f.push(flat1(next(t, t.p.map(q => move(q, q.x + i * low.get(q.y), q.y)).filter(q => q.x < t.w)))); return f; }) }, r('everybody went one cell', () => 1), r('everybody went two cells', () => 2), r(`${NAME[slow]} was the fast one`, q => q.c === slow ? 2 : q.c === fast ? 1 : 0), ...(n === 2 ? [r('they moved only once', v, undefined, 1)] : [r('they moved twice', v, undefined, 2)]), r(`${NAME[fast]} went as far as it could`, q => q.c === fast ? 9 : v(q)), r(`${NAME[fast]} went three cells, not two`, q => q.c === fast ? 3 : v(q)), Object.assign(r('the slow ones went two, the fast ones three', q => q.c === fast ? 3 : 2), { mute: true })];
  } };
  const flat1 = s => ({ w: s.h, h: s.w, lamp: null, geo: s.geo, p: s.p.map(q => ({ k: q.k, x: q.y, y: q.x, c: q.c })) });      // "down" becomes "right"

  /* crackers: a flame sets off what it reaches, and that sets off more; what went off is ash */
  const bang = (s, reach, o) => {
    const g = cells(s), gone = new Set(), f = []; let hot = s.p.filter(q => q.c === 'h'); hot.forEach(q => gone.add(q.k));
    for (let i = 0; hot.length && i < (o && o.times || 20); i++) { const now = []; for (const q of hot) for (const [dx, dy] of o && o.near || DIRS) for (let n = 1; n <= (q.c === 'h' && !(o && o.flame) ? 1 : q.c === 'h' ? 2 : reach(q)); n++) { const t = at(s, g, q.x + dx * n, q.y + dy * n); if (t && !gone.has(t.k) && t.c !== 'w') { gone.add(t.k); now.push(t); } } hot = now; f.push(next(s, s.p.map(q => gone.has(q.k) ? dyed(q, 'a') : q))); }
    return f.length ? f : [s];
  };
  F.crackers = { does: 'dye', needs: 'h', all: () => pairs(C3).map(([near, far]) => ({ near, far })), of: ({ near, far }) => {
    const r = (say, f, o) => ({ if: say, run: s => bang(s, f, o) });
    return [r(`${NAME[near]} reached one cell and ${NAME[far]} two`, q => q.c === far ? 2 : 1), r('only what lies beside the flame went off', () => 1, { times: 1 }), r('every cracker reached one cell', () => 1), r('every cracker reached two cells', () => 2), r(`${NAME[far]} reached one cell and ${NAME[near]} two`, q => q.c === near ? 2 : 1), r('they went off slanting too', q => q.c === far ? 2 : 1, { near: NEAR8 }), r('everything went off', () => 9, { near: NEAR8 }), r(`${NAME[far]} reached as far as it likes`, q => q.c === far ? 9 : 1), r(`${NAME[far]} reached three cells`, q => q.c === far ? 3 : 1), r('the flame reached two cells too', q => q.c === far ? 2 : 1, { flame: true }), r('only the flame reached two cells', () => 1, { flame: true }), Object.assign(r('the flame and the near ones reached two', q => q.c === near ? 2 : 1, { flame: true }), { mute: true }), Object.assign(r('all and the flame reached two', () => 2, { flame: true }), { mute: true }),
      { if: `${NAME[far]} reached round the corner too`, run: s => { let hot = s.p.filter(q => q.c === 'h'); const gone = new Set(hot.map(q => q.k)), f = []; while (hot.length) { const now = s.p.filter(t => !gone.has(t.k) && hot.some(q => Math.abs(q.x - t.x) + Math.abs(q.y - t.y) <= (q.c === far ? 2 : 1))); now.forEach(t => gone.add(t.k)); hot = now; f.push(next(s, s.p.map(q => gone.has(q.k) ? dyed(q, 'a') : q))); } return f; } },
      { if: `${NAME[far]} hit only what lies exactly two away`, run: s => { const g = cells(s); let hot = s.p.filter(q => q.c === 'h'); const gone = new Set(hot.map(q => q.k)), f = []; while (hot.length) { const now = []; for (const q of hot) for (const [dx, dy] of DIRS) { const n = q.c === far ? 2 : 1, t = at(s, g, q.x + dx * n, q.y + dy * n); if (t && !gone.has(t.k)) { gone.add(t.k); now.push(t); } } hot = now; f.push(next(s, s.p.map(q => gone.has(q.k) ? dyed(q, 'a') : q))); } return f; } }];
  } };

  /* chameleons take the colour of the nearest one */
  const far = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y), pickBy = (s, q, better) => { let b = null; if (s.p.length < 2) return q; for (const t of s.p) if (t !== q && t.k !== q.k && (!b || better(far(q, t), far(q, b)))) b = t; return b; }, reading1 = s => s.p.slice().sort((a, b) => a.y - b.y || a.x - b.x);
  F.chameleons = { does: 'dye', all: () => [{ away: 0 }, { away: 1 }], of: ({ away }) => { const best = away ? more : less, l = [
    { if: 'each one copied the nearest', run: s => [next(s, s.p.map(q => dyed(q, pickBy(s, q, less).c)))] }, { if: 'each one copied the farthest', run: s => s.p.some(q => { const t = pickBy(s, q, more); return s.p.some(a => a !== t && a !== q && far(q, a) === far(q, t)); }) ? [s] : [next(s, s.p.map(q => dyed(q, pickBy(s, q, more).c)))] },      // two equally far ones: then nobody can say it
    { if: 'each one copied the next one', run: s => { const l = reading1(s); return [next(s, l.map((q, i) => dyed(q, l[(i + 1) % l.length].c)))]; } }, { if: 'each one copied the one before', run: s => { const l = reading1(s); return [next(s, l.map((q, i) => dyed(q, l[(i + l.length - 1) % l.length].c)))]; } }, { if: 'the most common colour won', run: s => { const t = topOf(s.p.map(q => q.c)); return [next(s, s.p.map(q => dyed(q, t || q.c)))]; } },
    { if: 'they changed one after the other', run: s => { let t = s; for (const q of reading1(s)) t = next(t, t.p.map(a => a.k === q.k ? dyed(a, pickBy(t, a, best).c) : a)); return [t]; } },
    { if: 'each copied the nearest in its line', run: s => [next(s, s.p.map(q => { let b = null; for (const t of s.p) if (t !== q && (t.x === q.x || t.y === q.y) && (!b || far(q, t) < far(q, b))) b = t; return b ? dyed(q, b.c) : q; }))] },
    { if: 'only those that touch each other copied', run: s => [next(s, s.p.map(q => { let b = null; for (const t of s.p) if (t !== q && Math.max(Math.abs(t.x - q.x), Math.abs(t.y - q.y)) === 1 && (!b || far(q, t) < far(q, b))) b = t; return b ? dyed(q, b.c) : q; }))] }
    , { if: 'slanting steps count as one', mute: true, run: s => [next(s, s.p.map(q => { const l1 = s.p.filter(t => t !== q).map(t => [Math.max(Math.abs(t.x - q.x), Math.abs(t.y - q.y)), t.c]).sort((a, b) => away ? b[0] - a[0] : a[0] - b[0]), best1 = l1.filter(t => t[0] === l1[0][0]); return new Set(best1.map(t => t[1])).size === 1 ? dyed(q, best1[0][1]) : q; }))] }
  ]; return away ? lead(l, 1) : l; } };

  /* ================= pictures ================= */
  const TURN = P.kit.turns, show = (w, h, c) => Array.from({ length: h }, (_, y) => Array.from({ length: w }, (_, x) => c[x + ',' + y] || '.').join('')).join('/');
  const spots = (w, h) => Array.from({ length: w * h }, (_, i) => [i % w, Math.floor(i / w)]), put = (c, l, signs) => { l.forEach((p, i) => { c[p[0] + ',' + p[1]] = signs[i]; }); return c; };
  const scatter = (r, w, h, signs) => show(w, h, put({}, r.sample(spots(w, h), signs.length), signs)), some = (c, n) => Array(n).fill(c), st = e => state(typeof e === 'string' ? { a: e, geo: null } : e);
  /** n pieces of these colours, every colour at least once. */
  const mixed = (r, n, cols) => r.shuffle(cols.concat(Array.from({ length: n - cols.length }, () => r.pick(cols))));
  /** Do the readings in `like` say the same about this picture as the rule, and all in `not` something else? idle: it may stay as it is. */
  const suits = (R, e, like, not, idle) => { let s = null; const made = r => r.quick ? r.quick(e) : text(end(r, s = s || st(e))), z = made(R[0]); return (idle || z !== (typeof e === 'string' ? e : e.a)) && like.every(i => made(R[i]) === z) && not.every(i => made(R[i]) !== z); };
  const seek = (R, like, not, make, n, idle) => { for (let k = 0; k < (n || 40); k++) { const e = make(k); if (e && suits(R, e, like, not, idle)) return e; } return null; };
  /** n lines that have nothing to do with each other: all suit `like`, and against each reading in `not` there is at least one. */
  const stack = (r, R, make, n, like, not) => { const l = not.map(j => seek(R, like, [j], make, 150, true)); for (let t = 0; l.length < n && t < 12; t++) { const q = seek(R, like, [], make, 60, true); if (q && !l.includes(q)) l.push(q); } return l.length === n && l.every(Boolean) && new Set(l).size === n ? r.shuffle(l).join('/') : null; };
  /* Two examples that mislead alone: to the first one reading a fits as well, to the second one reading b, and each speaks against the other. */
  const two = (r, R, a, b, one, other, n) => { const x = seek(R, [a], [b], one, n), y = x && seek(R, [b], [a], other || one, n); return [x, y]; };
  /** Two examples that mislead, each to a reading of its own: pairs of readings out of these numbers are tried in turn. → { ex, trap } or null */
  const mislead = (r, R, cand, make, n, tries) => { const l = r.shuffle(cand.flatMap(a => cand.filter(b => b !== a).map(b => [a, b]))); for (const [a, b] of l.slice(0, tries || 5)) { const [x, y] = two(r, R, a, b, make, null, n || 60); if (x && y) return { ex: [x, y], trap: [a, b] }; } return null; };
  /** Numbers of the readings with these words. */
  const nr = (R, ...words) => words.map(w => { const i = R.findIndex(q => q.if.includes(w)); if (i < 0) throw new Error('no reading: ' + w); return i; });
  /** A picture made for "down", turned so that down becomes this side. lying: rows become columns. */
  const aim = (side, t) => { if (!t) return t; let s = st(t); for (let i = 0; i < (4 - TURN[side]) % 4; i++) s = quarter(s); return text(s); }, lying = t => { if (!t) return t; const g = t.split('/'); return [...g[0]].map((_, x) => g.map(l => l[x]).join('')).join('/'); };
  const free = (g, w, h, x, y) => x >= 0 && y >= 0 && x < w && y < h && !g[x + ',' + y], lonely = (g, w, h, l) => l.every(([x, y]) => free(g, w, h, x, y) && DIRS.every(([a, b]) => !g[(x + a) + ',' + (y + b)]));
  /** A connected shape of n cells that touches nothing in g, or null. */
  const lump = (r, g, w, h, n, from) => { const p = [from || [r.int(w), r.int(h)]]; if (!lonely(g, w, h, p)) return null; for (let t = 0; p.length < n && t < 60; t++) { const [x, y] = r.pick(p), [a, b] = r.pick(DIRS), q = [x + a, y + b]; if (!p.some(c => c[0] === q[0] && c[1] === q[1]) && lonely(g, w, h, [q])) p.push(q); } return p.length === n ? p : null; };
  /** One lump for each size. start(i): where lump i begins. No two of them have their middle on the same height or side. */
  const lumpsOn = (r, w, h, sizes, signs, start) => { for (let t = 0; t < 40; t++) { const g = {}, m = []; let ok = true; for (let i = 0; i < sizes.length && ok; i++) { let l = null; for (let k = 0; k < 6 && !l; k++) l = lump(r, g, w, h, sizes[i], start && start(i)); if (l) { put(g, l, some(signs[i], l.length)); m.push(mid(l.map(([x, y]) => ({ x, y })))); } else ok = false; } if (ok && [0, 1].every(k => m.every((a, i) => m.every((b, j) => j <= i || Math.abs(a[k] - b[k]) > 0.2)))) return show(w, h, g); } return null; };

  /* ================= laws: how the four sentences stand to a puzzle (data/laws.js) ================= */
  const KEY = { id: 'key', holds: [1, 1, 0, 0], breaks: { 2: 'Nothing gets more or fewer here.', 3: 'There is no lamp here.' } }, NEVER = { id: 'never', holds: [1, 1, 0, 0], breaks: { 2: 'Nothing swaps places here.', 3: 'Nothing is split here.' } };
  const ORDER = { id: 'order', holds: [1, 1, 0, 0], breaks: { 2: 'Nothing goes away here.', 3: 'No numbers here.' } };

  P.ideas = [
    { id: 'tide', lv: [1, 3], say: 'The water rises, and what it reaches is gone.', draw(r, lv) {
      const n = r.range(1, 2), side = lv === 1 ? 'bottom' : r.pick(lv === 2 ? ['bottom', 'left', 'right'] : SIDES), w = lv === 1 ? 4 : 5, h = n + 4, cols = r.sample(C3, 2), [a, b, c] = n === 1 ? [1, 2, r.pick([1, 2])] : [2, 1, 1];
      const sea = d => { const g = {}, line = h - d; for (let y = line; y < h; y++) for (let x = 0; x < w; x++) g[x + ',' + y] = '~'; r.sample([...Array(w).keys()], r.range(2, 3)).forEach(x => { g[x + ',' + (line - 1)] = r.pick(cols); }); r.sample(spots(w, line - 1), Math.min(line * 2 - 1, r.range(3, 4))).forEach(p => { g[p.join()] = r.pick(cols); }); return aim(side, show(w, h, g)); };
      const how = side === 'bottom' ? `The water rises by ${n === 1 ? 'one row' : 'two rows'}.` : `The water comes ${n === 1 ? 'one line' : 'two lines'} further in ${side === 'top' ? 'from above' : 'from the ' + side}.`;
      return P.build({ rule: ['tide', { side, n }], ex: [sea(a), sea(b)], new: sea(c), trap: n === 1 ? [1, 2, 3] : [1, 3], scent: n === 2 && lv === 3, most: 5, r, d: lv === 1 ? 0.4 : 0.5, why: how + ' Whatever stood there is gone.', win: side === 'bottom' ? 'High tide. The low ones got wet.' : 'The water came in and took them.' });
    } },
    { id: 'balloons', lv: [1, 3], say: 'One colour goes up, another one goes down.', draw(r, lv) {
      const [up, down] = r.sample(C3, 2), still = third(up, down), side = lv < 3 ? 'bottom' : r.pick(['bottom', 'right']), z = lv === 1 ? 4 : 5, o = { up, down, side };
      const any = () => aim(side, scatter(r, z, z, some(up, 3).concat(some(down, 3), lv === 3 ? some(still, 2) : lv === 2 ? [r.pick([up, down])] : [])));
      // the first picture: each colour lies already in the half to which it goes, so "each half goes to its own side" seems to be enough
      const half = () => aim(side, show(5, 5, put(put(put({}, r.sample(spots(5, 2), 4), some(up, 4)), r.sample(spots(5, 2), 4).map(([x, y]) => [x, y + 3]), some(down, 4)), r.sample([0, 1, 2, 3, 4], 2).map(x => [x, 2]), some(still, 2))));
      const [U, D] = side === 'bottom' ? ['up', 'down'] : ['to the left', 'to the right'];
      return P.build({ rule: ['balloons', o], ex: lv === 3 ? [half(), any()] : [any(), any()], new: any(), trap: lv === 3 ? 1 : [5, 1, 3], scent: lv === 3, most: 4, r, why: `${Up(NAME[up])} goes ${U} and ${NAME[down]} goes ${D}, as far as they can.` + (lv === 3 ? ` ${Up(NAME[still])} stays and stops them.` : ''), win: side === 'bottom' ? 'Balloons go up, stones go down.' : 'Each colour has a way of its own.' });
    } },
    { id: 'snow', lv: [2, 4], say: 'Snow lies on whatever is seen from above; under a roof it stays dry.', draw(r, lv) {
      const w = lv === 2 ? 5 : 6, h = 5, side = r.pick(SIDES), R = F.snow.of({ side: 'bottom' }), turn = t => t && aim(side, t), who = () => r.pick(['b', 'o']);
      const scene = (roof, open) => {      // roof: a wall on one or two legs; open: somebody stands under the open sky
        const g = {}, wall = (x, y) => { g[x + ',' + y] = 'w'; }, len = roof ? w === 5 ? 3 : r.range(3, 4) : 0, x0 = r.int(w - len + 1), y0 = r.range(1, 2), legs = r.pick(['left', 'right', 'both']);
        if (roof) { for (let x = x0; x < x0 + len; x++) wall(x, y0); for (let y = y0 + 1; y < h; y++) { if (legs !== 'right') wall(x0, y); if (legs !== 'left') wall(x0 + len - 1, y); } const in1 = x0 + (legs === 'right' ? 0 : 1) + r.int(len - (legs === 'both' ? 2 : 1)); if (r.chance(0.6)) g[in1 + ',' + (h - 1)] = who(); }
        const out = [...Array(w).keys()].filter(x => x < x0 || x >= x0 + len); r.sample(out, Math.max(1, out.length - (roof ? 1 : 2))).forEach((x, i) => { if (open && (!i || r.chance(0.4))) g[x + ',' + (h - 1)] = who(); else for (let k = 1; k <= r.range(1, 3); k++) wall(x, h - k); });
        return show(w, h, g);
      };
      const hard = lv === 4, ex = hard ? two(r, R, 1, 6, () => scene(false, true), () => scene(true, false)) : [scene(r.chance(0.5), true), scene(true, r.chance(0.5))];
      return P.build({ rule: ['snow', { side }], ex: ex.map(turn), new: turn(seek(R, [], [1, 6], () => scene(true, true))), trap: [1, 6], scent: hard, most: 5, r, why: `The snow comes ${FROM[side]}. It sticks to the first thing it meets, or to the edge. What lies behind that stays dry.`, win: side === 'bottom' ? 'Under the roof it stayed dry.' : 'Behind the wall it stayed dry.' });
    } },
    { id: 'parked', lv: [3, 6], say: 'Dry patches in the snow show who drove on late.', law: ORDER, draw(r, lv) {
      const [late, early, stay] = r.shuffle(C3), both = lv > 4, side = r.pick(SIDES), o = { side, late, early: both ? early : null }, R = F.parked.of(o), w = 5, h = lv < 5 ? 4 : 5;
      // everybody who drives must have room for it
      const lot = (a, b, c) => () => { const t = aim(side, scatter(r, w, h, some(late, a).concat(some(early, b), some(stay, c)))), s = st(t), f = R[0].run(s), z = f[f.length - 1], was = new Map(s.p.map(q => [q.k, q])); return z.p.every(q => { const p = was.get(q.k); return !p || p.c === stay || p.x !== q.x || p.y !== q.y; }) ? t : null; };
      const ex = both ? two(r, R, 1, 2, lot(0, r.range(4, 5), lv === 6 ? 2 : 0), lot(r.range(4, 5), 0, lv === 6 ? 2 : 0)) : [seek(R, [], [1], lot(4, 0, 3)), seek(R, [], [1], lot(4, 0, 3))];
      return P.build({ rule: ['parked', o], ex, new: seek(R, [], both ? [1, 2, 3] : [1], both ? lot(4, 4, lv === 6 ? 2 : 0) : lot(4, 0, 3), 80), high: 2, trap: both ? [1, 2, 3] : 1, scent: both, law: 1, lawMore: both ? { holds: [1, 0, 0, 0], breaks: { 1: 'Here one colour drives first, and the snow comes later.', 2: 'Nothing goes away here.', 3: 'No numbers here.' } } : { open: lv === 3 }, most: 5, r, d: both ? 0.6 : 0.5,
        why: both ? `${Up(NAME[early])} drove on before it snowed. ${Up(NAME[late])} drove on later, so its old places are still dry.` : `First it snowed, then ${NAME[late]} drove one cell on. That is why its old places are dry.`, win: 'The dry patches tell who left late.' });
    } },
    { id: 'fire', lv: [3, 5], say: 'Trees beside a fire catch fire, and what burned is ash.', draw(r, lv) {
      const slant = r.int(2), R = F.fire.of({ slant }), wood = () => scatter(r, 5, 5, some('t', slant ? r.range(7, 10) : lv === 3 ? 9 : r.range(9, 12)).concat(some('h', lv === 3 ? 2 : r.range(1, 2)))), hard = lv > 3, grown = () => { const t = wood(); return suits(R, t, [], [7]) && text(end(R[0], st(t))).split('h').length > t.split('h').length ? t : null; };      // more fires than before: it was not one tree each
      const ex = hard ? two(r, R, 1, 2, grown, null, 200) : [seek(R, [], [1], grown), seek(R, [], [1], grown)];
      return P.build({ rule: ['fire', { slant }], ex, new: seek(R, [], [1, 2], wood), trap: [1, 2], scent: hard, most: lv === 3 ? 5 : 6, r, why: (slant ? 'The fire goes to every tree that touches it, at the corners too.' : 'The fire goes to the trees right beside it, never slanting.') + ' The old fire is ash. Over a gap it doesn’t jump.', win: slant ? 'A corner is near enough for a spark.' : 'Fire needs the next tree.' });
    } },
    { id: 'frost', lv: [5, 7], say: 'One icy neighbour is not enough to freeze a cell, it takes two.', draw(r, lv) {
      const how = r.int(3), o = { how, melt: -1 }, R = F.frost.of(o), z = lv === 5 ? 5 : 6, pond = () => scatter(r, z, z, some('z', how === 1 ? r.range(3, z === 5 ? 4 : 5) : how === 2 ? r.range(4, z === 5 ? 6 : 7) : z === 5 ? r.range(5, 7) : r.range(6, 9))), wide = () => scatter(r, z, z, some('z', z === 5 ? r.range(5, 7) : r.range(7, 10)));
      // each of the first pictures leaves another reading open; both together leave one
      const [a, b] = r.shuffle(nr(R, ...[['only gaps', 'only corners'], ['one icy side was'], ['two icy sides were', 'only corners']][how])), m = { trap: b ? [a, b] : [a], ex: b ? two(r, R, a, b, pond, null, 400) : r.shuffle([seek(R, [a], [], pond, 300), seek(R, [], [a], wide, 100)]) };
      return P.build({ rule: ['frost', o], ex: m.ex, new: seek(R, [], m.trap, wide, 80), trap: m.trap, scent: true, most: 6, r, why: ['An empty cell freezes when it has ice on two or more of its four sides. One is not enough.', 'An empty cell freezes when it has ice on exactly one of its four sides. Two are too many.', 'An empty cell freezes when three or more of the eight cells around it are ice. Corners count.'][how], win: ['One cold neighbour is not enough.', 'One icy side. Not none, not two.', 'Three cold ones around you, and you freeze.'][how] });
    } },
    { id: 'pour', lv: [3, 6], say: 'Poured into another jar, it looks like more or less, but it is the same amount.', law: NEVER, draw(r, lv) {
      const w = 6, h = 5, c = r.pick(C3), under = r.pick(C3.filter(x => x !== c)), from = r.int(2), hard = lv > 3, R = F.pour.of({ from });
      const jars = (a, b, n, low) => {      // a, b: widths of the full and the empty jar
        const room = w - 1 - a - b, x0 = r.int(room + 1), x1 = x0 + (from ? b : a) + 1 + r.int(room - x0 + 1), J = from ? [[x0, b], [x1, a]] : [[x0, a], [x1, b]], A = J[from], B = J[1 - from], g = {}; if (n < 3 || Math.ceil(n / a) + low / b > h - 1 || Math.ceil((n + low) / b) > h - 1) return null;      // the jars are one row lower than the picture: nothing may stand above the rim, not even what somebody draws who takes the height along
        for (let i = 0; i < n; i++) g[(A[0] + i % a) + ',' + (h - 1 - Math.floor(i / a))] = c; for (let i = 0; i < low; i++) g[(B[0] + i % b) + ',' + (h - 1 - Math.floor(i / b))] = under;
        return { a: show(w, h, g), geo: { jars: J, lines: J.flatMap(([x, k]) => [[x, 1, x, h], [x, h, x + k, h], [x + k, h, x + k, 1]]) } };
      };
      const wide = [[2, 3], [3, 2], [1, 3], [3, 1], [2, 1], [1, 2], [4, 1], [1, 4], [2, 3], [3, 2]], one = low => () => { const [a, b] = r.pick(wide); const n = a * r.range(1, 4), deep = low * b * r.pick([1, 1, 2]); return (b < 4 || !low) && (deep <= low * b || deep < n) ? jars(a, b, n, deep) : null; };      // never two rows below where that is more than what is poured: "the fuller one is poured" would fit as well
      const ex = hard ? two(r, R, 1, 6, () => { const k = r.pick([1, 2, 2]); return jars(k, k, k * r.range(2, 3), k * r.range(1, 2)); }, one(0)) : [seek(R, [], [1], one(0)), seek(R, [], [1], one(0))];
      return P.build({ rule: ['pour', { from }], ex, new: seek(R, [], hard ? [1, 6] : [1], one(hard ? 1 : 0), 80), trap: hard ? [1, 6] : [1, 2], scent: hard, law: 1, lawMore: { open: lv === 3 }, free: true, most: 6, r, d: lv < 5 ? 0.5 : 0.6, why: 'It is poured into the other jar. Every ball comes along: a narrow jar gets fuller, a wide one less full.', win: 'Another jar, the same number of balls.' });
    } },
    { id: 'hands', lv: [4, 6], say: 'One walks, and whoever holds on to it comes along.', draw(r, lv) {
      const side = r.pick(SIDES), n = lv === 4 ? 1 : r.range(1, 2), lead = r.pick(C3), rest = C3.filter(c => c !== lead), w = 5, h = lv === 4 ? 5 : 6, o = { side, n, lead }, R = F.hands.of(o);
      // a group with its leader, and some who stand alone; nobody may stand in the way
      const crew = (size, alone) => { const g = {}, l = lump(r, g, w, h - n, size); if (!l) return null; put(g, l, [lead].concat(Array.from({ length: size - 1 }, () => r.pick(rest)))); for (let i = 0; i < alone; i++) { const k = lump(r, g, w, h, r.range(1, 2)); if (!k) return null; put(g, k, k.map(() => r.pick(rest))); } const s = st(show(w, h, g)), who = group(s, s.p.filter(q => q.c === lead)); return s.p.every(q => !who.has(q.k) || Array.from({ length: n }, (_, i) => g[q.x + ',' + (q.y + i + 1)]).every((t, i) => !t || who.has(s.p.find(a => a.x === q.x && a.y === q.y + i + 1).k))) ? aim(side, show(w, h, g)) : null; };
      const kind = i => i === 2 ? () => crew(r.range(5, 6), 0) : i === 4 ? () => crew(r.range(3, 4), 2) : () => crew(r.range(4, 5), 2), [a, b] = r.sample([2, 4, 6], 2);
      return P.build({ rule: ['hands', o], ex: two(r, R, a, b, kind(a), kind(b), 80), new: seek(R, [], [a, b], () => crew(r.range(4, 5), 2), 60), trap: [a, b], scent: true, most: 6, r, why: `${Up(NAME[lead])} moves ${n === 1 ? 'one cell' : 'two cells'} ${TO[side]}. Whoever hangs on to it, one behind the other, comes along. The others stay.`, win: 'Whoever holds on comes along.' });
    } },
    { id: 'paint', lv: [4, 6], say: 'The page is folded, and only the paint that is still wet prints on the other side.', draw(r, lv) {
      const wet = r.pick(C3), dry = C3.filter(c => c !== wet), way = lv === 6 ? 'both' : r.pick(['column', 'row']), w = way === 'row' ? 5 : 6, h = way === 'column' ? 4 : 6, R = F.paint.of({ wet, way }), left = r.chance(0.5), high = r.chance(0.5);
      // all paint lies on one half. middle: the wet paint lies in the middle of that half, where folding and pushing over come to the same
      const page = (a, b, middle) => () => { const all = spots(way === 'row' ? w : w / 2, way === 'column' ? h : h / 2), wets = r.sample(middle ? all.filter(([x, y]) => (way === 'row' || x === 1) && (way === 'column' || y === 1)) : all, a), l = wets.concat(r.sample(all.filter(p => !wets.includes(p)), b)).map(([x, y]) => [way !== 'row' && !left ? x + w / 2 : x, way !== 'column' && !high ? y + h / 2 : y]); return show(w, h, put({}, l, some(wet, wets.length).concat(r.shuffle(Array.from({ length: b }, (_, i) => i < 2 ? dry[i] : r.pick(dry)))))); };      // both dry colours are there, so that nobody has to guess about one
      const k = way === 'both' ? 2 : 3, where = way === 'both' ? 'left to right, then top to bottom' : way === 'column' ? 'left to right' : 'top to bottom';
      return P.build({ rule: ['paint', { wet, way }], ex: two(r, R, 1, 2, page(k + 1, 0), page(way === 'both' ? 1 : r.range(2, 3), k, true)), new: seek(R, [], [1, 2], page(k, k)), trap: [1, 2], scent: true, most: 6, r, why: `The page is folded ${where}. Only ${NAME[wet]} is still wet, so only ${NAME[wet]} prints on the other side.`, win: 'Wet paint. Don’t touch.' });
    } },
    { id: 'stream', lv: [4, 6], say: 'Water falls, and on a stone it runs to both sides until it can fall again.', draw(r, lv) {
      const w = lv === 4 ? 5 : 6, h = 6, way = r.int(3), R = F.stream.of({ way }), side = r.pick([2, 3]);
      // stones in the way of the water. edge: the first stone reaches the side of the picture, so that only one way is open
      const hill = (edge, side, deep) => () => {
        const g = {}, x = edge ? side === 2 ? r.int(2) : w - 1 - r.int(2) : r.range(1, w - 2), y = deep ? 3 : r.range(1, 2); g[x + ',0'] = '~'; const stone = (x0, n, y0) => { for (let i = 0; i < n; i++) if (x0 + i >= 0 && x0 + i < w && y0 < h) g[(x0 + i) + ',' + y0] = 'w'; };
        if (edge) { const n = r.range(2, 3); stone(side === 2 ? 0 : w - n, n, y); } else { const n = r.range(1, 3); stone(Math.max(1, Math.min(w - 1 - n, x - r.int(n))), n, y); }
        for (let i = 0; i < (lv === 4 ? 1 : 2); i++) stone(r.int(w), r.range(1, 2), y + 2 + i * r.range(1, 2) + r.int(2)); if (g[x + ',0'] !== '~') return null;
        if (lv === 6 && !edge) { const x2 = r.pick([...Array(w).keys()].filter(i => Math.abs(i - x) > 1)); g[x2 + ',0'] = '~'; }      // two springs
        const e = show(w, h, g), hollow = []; run(st(e), { hollow }); return hollow.length ? null : e;      // a hollow in which the water would stand and rise is left out
      };
      const right = nr(R, 'ran right')[0], left = nr(R, 'ran left')[0], stop = nr(R, 'stopped')[0], one = side === 2 ? right : left; let ex, trap;
      if (way) { const [a, b] = r.shuffle([nr(R, 'ran both')[0], stop]); const at1 = i => () => hill(true, i === stop ? way === 1 ? 3 : 2 : way === 1 ? 2 : 3, i === stop)(); ex = two(r, R, a, b, at1(a), at1(b), 120); trap = [a, b]; }      // at the edge both ways are one, and a stone at the edge stops the water
      else { const a = seek(R, [one], [stop], hill(true, side), 80), b = seek(R, [], [right, left], hill(false), 80); ex = r.chance(0.5) ? [a, b] : [b, a]; trap = one; }
      return P.build({ rule: ['stream', { way }], ex, new: seek(R, [], way ? trap : [right, left], hill(false), 80), trap, scent: true, most: 6, least: 3, r, wild: 9, ok: (f, a) => !/^(~~~\/ww~\/\.\.~|~~~\/~ww\/~\.\.)$/.test(a) || r.chance(0.12), d: lv === 6 ? 0.6 : 0.5, why: `The water falls. On a stone it runs ${['to both sides', 'to the right', 'to the left'][way]}, and where the stone ends it falls on.`, win: 'Water always finds a way down.' });
    } },
    { id: 'magnets', lv: [4, 7], say: 'Two of one colour run apart, two different ones meet.', law: KEY, draw(r, lv) {
      const axis = lv < 6 ? 'row' : r.pick(AXES), n = lv < 6 ? 4 : 5, wall = lv === 7, love = r.int(2), o = { axis, love };
      const line = kind => { const [a, c] = r.sample(C3, 2), l = some('.', 6), meet = kind === 'meet', b = love ? a : c, twin = love ? c : a, g = meet ? r.pick([2, 2, 4]) : kind === 'wall' ? r.range(1, 3) : r.range(0, 3), x = r.int(5 - g); l[x] = a; l[x + g + 1] = meet || (kind === 'wall' && r.chance(0.5)) ? b : twin; if (kind === 'wall') l[x + 1 + r.int(g)] = 'w'; return l.join(''); };
      const field = kinds => { const l = r.shuffle(kinds).map(line); if (new Set(l).size < l.length) return null; const t = l.join('/'); return axis === 'row' ? t : lying(t); }, more = wall ? ['wall'] : [], field2 = k => { for (let i = 0; i < 12; i++) { const t = field(k); if (t) return t; } return null; }, fill = k => field2(more.concat(some(k, n - more.length))), first = r.pick(['meet', 'apart']), other = first === 'meet' ? 'apart' : 'meet';
      return P.build({ rule: ['magnets', o], ex: [fill(first), fill(other)], new: field2([...more, 'meet', 'meet', 'apart', 'apart', ...(n - more.length > 4 ? [r.pick(['meet', 'apart'])] : [])]), trap: first === 'meet' ? [1, 2] : [2, 1], scent: true, law: first === 'meet' ? 1 : 2, most: 5, r, d: wall ? 0.7 : 0.5, why: (love ? 'Two of the same colour run together until they touch. Two different ones run apart to the edge.' : 'Two of the same colour run apart to the edge. Two different ones run together until they touch.') + (wall ? ' Behind a wall they feel nothing.' : ''), win: love ? 'The same ones like to be together.' : 'The same ones can’t stand each other.' });
    } },
    { id: 'tug', lv: [5, 7], say: 'The flag moves by as many cells as one team has more people.', draw(r, lv) {
      const axis = lv < 7 ? 'row' : r.pick(AXES), n = lv === 5 ? 3 : 4, [a, b] = r.sample(C3, 2), all = r.int(2), R = F.tug.of({ axis: 'row', all }), turn = t => axis === 'row' ? t : lying(t), [t] = r.sample([1, 2], 1);      // 1: the other way to count, 2: always one cell
      const line = () => { const x = r.range(1, 4), l = r.range(1, Math.min(3, x)), m = r.range(0, Math.min(3, 5 - x)), d = all ? m > l ? m : m < l ? -l : 0 : m - l; if (!d || x + d < 0 || x + d > 5) return null; const c = some('.', 6); c[x] = 'y'; r.sample([...Array(x).keys()], l).forEach(i => { c[i] = a; }); r.sample([...Array(5 - x).keys()], m).forEach(i => { c[x + 1 + i] = b; }); return c.join(''); };
      const near = turn(stack(r, R, line, n, [t], [3 - t])), wide = turn(stack(r, R, line, n, [], [1, 2]));      // one example that leaves the other reading open
      return P.build({ rule: ['tug', { axis, all }], ex: r.chance(0.5) ? [near, wide] : [wide, near], new: turn(stack(r, R, line, n, [], [1, 2])), trap: [t, 3 - t], scent: true, least: 2, most: 4, r, why: all ? 'The team with more people pulls the flag to its side, one cell for each of its people. Then all go home.' : 'The team with more people pulls the flag to its side, one cell for each person more. Then all go home.', win: all ? 'Pull! Everybody on the winning side counts.' : 'Pull! One more person, one cell more.' });
    } },
    { id: 'rps', lv: [5, 8], say: 'Who beats whom goes round in a circle, as in rock, paper, scissors.', draw(r, lv) {
      const circle = r.int(2), c = CIRCLES[circle], o = { circle }, w = lv < 7 ? 5 : 6, h = 5, i = r.int(3), [s1, s2, s3] = [c[i], c[(i + 1) % 3], c[(i + 2) % 3]], line = (...l) => 1 + ORDERS.findIndex(q => q.join() === l.join());
      const meet = l => { for (let t = 0; t < 40; t++) { const g = {}; let ok = true; for (const p of l) { let k = null; for (let u = 0; u < 12 && !k; u++) { const x = r.int(w), y = r.int(h), [a, b] = r.pick(DIRS), q = p.map((_, j) => [x + a * j, y + b * j]); if (lonely(g, w, h, q)) k = q; } if (!k) { ok = false; break; } put(g, k, p); } if (ok) return show(w, h, g); } return null; };
      const A = [s1, s2], B = [s2, s3], C = [s3, s1], three = lv > 6, slant = nr(F.rps.of(o), 'at a corner')[0], close = l => () => { const t = meet(l); return t && suits(F.rps.of(o), t, [], [slant], true) ? t : null; }, touch = l => { for (let k = 0; k < 25; k++) { const t = close(l)(); if (t) return t; } return null; }, i1 = r.int(2);      // one example has two that touch at a corner and leave each other alone. The first example shows A and B: s1 seems to be the strongest; the second one B and C: then s2 does
      return P.build({ rule: ['rps', o], ex: [(i1 ? meet : touch)(three ? [[s1, s2, s3], A, B] : [A, B, A, B]), (i1 ? touch : meet)(three ? [[s2, s3, s1], B, C] : [B, C, B, C])], new: meet(three ? [C, A, r.pick([[s1, s2, s3], [s2, s3, s1], [s3, s1, s2]])] : [C, A, B, C]), trap: [line(s1, s2, s3), line(s2, s3, s1)], scent: true, most: 5, least: 2, r, d: three ? 0.6 : 0.5, why: `${Up(NAME[s1])} beats ${NAME[s2]}, ${NAME[s2]} beats ${NAME[s3]}, and ${NAME[s3]} beats ${NAME[s1]}. Whoever stands beside a stronger one is gone.`, win: 'Rock, paper, scissors: nobody is the strongest.' });
    } },
    { id: 'story', lv: [6, 8], say: 'A story is told again, and each time its middle is forgotten.', draw(r, lv) {
      const up = lv < 8 ? 0 : r.int(2), cols = lv === 6 ? r.sample(C3, 2) : C3, lost = r.int(4), o = { up, lost }, R = F.story.of(o), tell = l => { const t = [l.join(''), '......', '......']; return (up ? t.reverse() : t).join('/'); }, any = () => tell(mixed(r, 6, cols)), m = mislead(r, R, R.map((_, i) => i).filter(i => i && !R[i].mute), any, 60, 25); if (!m) return null;
      return P.build({ rule: ['story', o], ex: m.ex, new: seek(R, [], m.trap, any), high: 2, ok: f => f[1] === (up ? 0 : 1), trap: m.trap, scent: true, most: 5, r, why: `The row is told again ${up ? 'above' : 'below'}, and each time ${['the two in the middle are forgotten. The beginning and the end stay', 'its last two are forgotten. Only the beginning stays', 'its first two are forgotten. Only the end stays', 'the first and the last one are forgotten. Only the middle stays'][lost]}.`, win: ['Beginnings and ends stay in the mind.', 'Nobody knows how it ended.', 'How did it begin? Nobody knows.', 'Only the middle was left.'][lost] });
    } },
    { id: 'between', lv: [6, 8], say: 'Whoever stands between two of one colour takes it, all at the same moment.', draw(r, lv) {
      const axis = r.pick(AXES), n = lv === 6 ? 4 : 5, cols = lv === 6 ? r.sample(C3, 2) : C3, R = F.between.of({ axis: 'row' }), turn = t => axis === 'row' ? t : lying(t), any = () => (r.chance(0.8) ? mixed(r, 6, cols) : mixed(r, 6, r.sample(cols, 2))).join('');
      // either both examples mislead (the most common colour of the row; the ends too), or one of them leaves open whether they change one after the other
      const [a, b] = r.chance(0.5) ? r.shuffle([3, 4]) : [1, 0], busy = f => { for (let i = 0; i < 12; i++) { const t = f(); if (t && P.kit.gap(t, text(end(R[0], st(t)))) > 1) return turn(t); } return null; }, x = busy(() => stack(r, R, any, n, [a], b ? [b] : [])), y = busy(() => stack(r, R, any, n, b ? [b] : [], [a]));
      return P.build({ rule: ['between', { axis }], ex: r.chance(0.5) ? [x, y] : [y, x], new: busy(() => stack(r, R, any, n, [], [1, 3])), high: 2, trap: b ? [a, b] : [a], scent: true, most: 6, r, d: 0.6, why: `Everybody looks at the two ${axis === 'row' ? 'left and right' : 'above and below'}. If both wear one colour, they put it on too, all at the same moment.`, win: 'If both of them wear it, I will too.' });
    } },
    { id: 'coats', lv: [6, 9], say: 'Where two coats of paint cross, the later one is seen, and under the tape it stays white.', law: Object.assign({}, ORDER, { holds: [1, 0, 0, 0], breaks: { 1: 'Here each colour touches only its own lines.', 2: 'Nothing goes away here.', 3: 'No numbers here.' } }), draw(r, lv) {
      const [row, col] = r.sample(C3, 2), first = r.pick(['row', 'col']), last = first === 'row' ? 'col' : 'row', tape = lv < 8 || r.chance(0.5) ? 'before' : 'between', taped = lv > 6, over = tape === 'between', o = { row, col, first, tape }, w = 5, h = 5, n = c => NAME[c === 'row' ? row : col];
      const wall = (a, b, t) => { const g = {}, ys = r.sample([1, 2, 3, 4], a), xs = r.sample([1, 2, 3, 4], b); ys.forEach(y => { g['0,' + y] = row; }); xs.forEach(x => { g[x + ',0'] = col; }); r.sample(spots(4, 4).map(([x, y]) => [x + 1, y + 1]).filter(([x, y]) => ys.includes(y) || xs.includes(x)), t).forEach(p => { g[p.join()] = 'x'; }); return show(w, h, g); };
      // one example has lines of one colour only, so it can't say which came last. With the tape in between, these are the later ones, and the tape seems to keep off both
      const k = taped ? r.range(2, 3) : 0, t = taped ? 2 : 0, late = over ? 3 : 1, plain = (over ? last : r.pick(['row', 'col'])) === 'row' ? wall(2, 0, t) : wall(0, 2, t), both = wall(2, r.range(1, 2), k);
      return P.build({ rule: ['coats', o], ex: r.chance(0.5) ? [plain, both] : [both, plain], new: wall(r.range(1, 2), 2, k), trap: late, scent: true, law: late, lawMore: taped ? { holds: [1, 0, 1, 0], breaks: { 1: 'Here each colour touches only its own lines.', 3: 'No numbers here.' } } : {}, most: 7, r, ok: f => f[0] > 0 && f[1] > 0,
        why: `${Up(n(first))} is painted first, then ${n(last)} over it.` + (over ? ` The tape came in between, so under it ${n(first)} is still there.` : taped ? ' The tape was there before, so under it stays white.' : ' The marks at the edge say which lines.'), win: over ? 'Under the tape you see what came before.' : 'The last coat is the one you see.' });
    } },
    { id: 'clay', lv: [7, 9], say: 'Shape and place change; the number of cells tells who is who.', law: NEVER, draw(r, lv) {
      const w = 6, h = 6, sizes = r.shuffle(r.pick([[2, 3, 4, 5], [1, 3, 4, 5], [1, 2, 3, 5], [1, 2, 4, 5]])), names = ['b', 'o', 'g', 'p'], R = F.clay.of(), [a, b] = r.sample([1, 2, 3], 2);
      // the new lumps begin near the old ones (1), or in the same order from the left (2) or from the top (3), when the picture shall mislead that way
      const pic = like => () => {
        const cols = r.shuffle(names), old = lumpsOn(r, w, h, sizes, cols); if (!old) return null; const m = lumps(st(old)), of = i => mid(m.find(l => l.c === cols[i]).p), order = k => sizes.map((_, i) => i).sort((p, q) => of(p)[k] - of(q)[k]), xs = order(0), ys = order(1), round = v => Math.max(0, Math.min(5, Math.round(v + r.pick([-1, 0, 1]))));
        const s = lumpsOn(r, w, h, sizes, ['1', '2', '3', '4'], like === 1 ? i => [round(of(i)[0]), round(of(i)[1])] : like === 2 ? i => [Math.min(5, xs.indexOf(i) * 2 - r.int(2) + (xs.indexOf(i) ? 0 : r.int(2))), r.int(6)].map(v => Math.max(0, v)) : like === 3 ? i => [r.int(6), Math.max(0, Math.min(5, ys.indexOf(i) * 2 - r.int(2)))] : null); return s ? { a: old, geo: { sil: s } } : null;
      };
      const last = () => { const [x, y] = [r.range(1, 2), r.range(1, 2)], c = r.shuffle([[x, y], [x + 2, y], [x, y + 2], [x + 2, y + 2]]), old = lumpsOn(r, w, h, sizes, r.shuffle(names)), s = lumpsOn(r, w, h, sizes, ['1', '2', '3', '4'], i => c[i]); return old && s ? { a: old, geo: { sil: s } } : null; };
      return P.build({ rule: ['clay', {}], ex: two(r, R, a, b, pic(a), pic(b), 40), new: seek(R, [], [a, b], last, 40), veil: true, free: true, trap: [a, b], law: a, scent: true, most: 7, least: 4, r, d: lv === 7 ? 0.5 : 0.6, ask: 'The new colours are gone. Who is who? Paint what is in the frame.', ok: (f, t) => new Set(t.replace(/[/.]/g, '')).size === 4, why: 'Each lump gets a new shape and a new place, but no lump gets bigger or smaller. Count the cells.', win: 'New shape, new place, but not one cell more.' });
    } },
    { id: 'wind', lv: [7, 9], say: 'A wall holds what flies against it and shelters what lies behind it.', law: Object.assign({}, KEY, { breaks: { 2: 'Only leaves in the open get fewer.', 3: 'There is no lamp here.' } }), draw(r, lv) {
      const side = r.pick(SIDES), R = F.wind.of({ side: 'right' }), n = lv === 7 ? 4 : 5, turn = t => t && aim(side, aim('left', t));      // the lines are made for wind to the right
      const line = () => { const l = some('.', 6), k = r.pick(lv === 9 ? [0, 1, 1, 2] : [0, 1, 1, 1]), xs = r.sample([1, 2, 3, 4], k).sort(); if (k === 2 && xs[1] - xs[0] < 2) return null; xs.forEach(x => { l[x] = 'w'; }); r.sample([0, 1, 2, 3, 4, 5].filter(x => !l[x] || l[x] === '.'), r.range(2, 3)).forEach(x => { l[x] = 'l'; }); return l.join(''); };
      const ex = [stack(r, R, line, n, [1], [2]), stack(r, R, line, n, [2], [1])], nw = stack(r, R, line, n, [], [1, 2]), i = r.int(2);
      return P.build({ rule: ['wind', { side }], ex: (i ? ex.reverse() : ex).map(turn), new: turn(nw), trap: i ? [2, 1] : [1, 2], scent: true, law: i ? 2 : 1, most: 6, r, d: lv === 9 ? 0.7 : 0.5, why: `The wind blows ${FROM[side]}. A wall stops the leaves that fly against it, and behind a wall nothing moves. All others are gone.`, win: 'Behind the wall it is quiet.' });
    } },
    { id: 'before', lv: [7, 9], say: 'Going back an hour: what burns now was a tree, and the trees tell which ash was still burning.', draw(r, lv) {
      // there is old ash too: what is ash now was burning only if a tree beside it burns now that nothing else can have set on fire, and never if a tree beside it is still green
      const slant = r.int(2), R = F.fire.of({ slant }), wood = () => { const t = scatter(r, 5, 5, some('t', slant ? r.range(8, 10) : lv === 7 ? 10 : 11).concat(some('h', 2), some('a', lv === 7 ? 2 : 3))), z = text(end(R[0], st(t))); return z.split('h').length > 3 ? t : null; }, at1 = () => seek(R, [], [1, 2, 7], wood);
      const burnt = (t, near) => { let o = ''; for (let i = 0; i < t.length; i++) o += t[i] === 'h' ? 'a' : t[i] === 't' && near.some(d => t[i + d] === 'h') ? 'h' : t[i]; return o; }, SIDE4 = [1, -1, 6, -6], ALL8 = SIDE4.concat([7, 5, -7, -5]), mine = slant ? ALL8 : SIDE4, others = slant ? SIDE4 : ALL8;      // on the picture as text, six signs to a row
      // exactly one picture before leads here; and with the other kind of neighbours another one would, or the new picture alone would tell which kind it is
      const sure = (t0, f, a) => {
        const l = [...a].map((c, i) => c === 'h' || c === 'a' ? i : -1).filter(i => i >= 0); if (!/h/.test(a) || !/a/.test(a) || l.length > 5) return false;
        const z = burnt(t0, mine); let n = 0, m2 = 0; for (let m = 0; m < 1 << l.length; m++) { const c = [...a]; l.forEach((i, k) => { c[i] = m >> k & 1 ? 'h' : 'a'; }); const u = c.join(''), p = P.kit.paste(t0, f, u); if (burnt(p, mine) === z && ++n > 1) return false; if (u !== a && burnt(p, others) === z) m2++; } return n === 1 && m2 > 0;
      };
      const frames = spots(3, 3).map(([x, y]) => [x, y, 3, 3]); let nw = null; for (let k = 0; k < 60 && !nw; k++) { const t = scatter(r, 5, 5, some('t', r.range(7, 10)).concat(some('h', r.range(1, 2)), some('a', r.range(2, 3)))); if (frames.some(f => sure(t, f, P.kit.cut(t, f)))) nw = t; } if (!nw) return null;
      return P.build({ rule: ['fire', { slant }], ex: [at1(), at1()], new: nw, back: true, most: 6, r, ok: (f, a) => sure(nw, f, a), d: lv === 7 ? 0.5 : 0.6, why: `What burns now was a tree. Ash ${slant ? 'that touches a green tree, even at a corner,' : 'beside a green tree'} was ash already, or that tree would burn too.`, win: 'Green trees are good witnesses.' });
    } },
    { id: 'month', lv: [8, 10], say: 'A life goes round, and one step of it changes the place.', draw(r, lv) {
      const [dx, dy] = r.pick([[0, 1], [1, 0], [-1, 0], [0, -1]]), o = { dx, dy }, R = F.month.of(o), w = 5, h = 5;
      const bed = () => { const k = [2, r.range(2, 3), r.range(2, 3)], g = {}, l = r.sample(spots(w, h), k[0] + k[1] + k[2]); put(g, l, some('v', k[0]).concat(some('i', k[1]), some('f', k[2]))); return l.every(([x, y]) => g[x + ',' + y] !== 'f' || (x + dx >= 0 && x + dx < w && y + dy >= 0 && y + dy < h && !g[(x + dx) + ',' + (y + dy)])) ? show(w, h, g) : null; };
      const some3 = () => seek(R, [], [1], bed), hidden = f => dy ? dy > 0 ? f[1] + f[3] < h : f[1] > 0 : dx > 0 ? f[0] + f[2] < w : f[0] > 0;      // a flower at the edge would leave no trace: that line is never asked
      return P.build({ rule: ['month', o], ex: [some3(), some3()], new: some3(), back: true, fog: true, most: 5, least: 3, r, ok: (f, a) => hidden(f) && /f/.test(a) && new Set(a.replace(/[/.]/g, '')).size > 1, d: 0.6, why: `Seed, plant, flower. Then the flower dies and drops its seed ${dy ? dy > 0 ? 'one cell lower' : 'one cell higher' : 'one cell to the ' + (dx > 0 ? 'right' : 'left')}. So go back one step for each.`, win: 'Every seed had a flower before.' });
    } },
    { id: 'crabs', lv: [8, 11], say: 'An empty shell, and everybody moves one size up. Or down.', draw(r, lv) {
      const w = 6, h = lv < 10 ? 5 : 6, size = r.int(2), sizes = r.pick(size ? [[2, 1, 3, 5], [2, 1, 4, 5], [2, 1, 3, 4], [3, 2, 4, 5], [2, 1, 4, 3]] : [[3, 5, 2, 1], [4, 5, 2, 1], [3, 4, 2, 1], [4, 5, 3, 2], [3, 5, 4, 2]]), o = { size }, R = F.crabs.of(o), ways = nr(R, 'one below', 'one above', 'to the right', 'to the left');      // the first shell is the empty one
      // the next one always lies below, above, to the right, to the left
      const beach = t => () => { const n = sizes.length, big = j => size ? -sizes[j] : sizes[j], z = i => (t ? sizes.map((_, j) => j).sort((p, q) => (p ? 9 - big(p) : 0) - (q ? 9 - big(q) : 0)).indexOf(i) : 0) / (n - 1), len = t < 3 ? h : w, along1 = i => Math.max(0, Math.min(len - 1, Math.round((t === 2 || t === 4 ? 1 - z(i) : z(i)) * (len - 1)) + r.range(-1, 1))); return lumpsOn(r, w, h, sizes, ['x'].concat(r.shuffle(C3)), t ? i => t < 3 ? [r.int(w), along1(i)] : [along1(i), r.int(h)] : null); };
      const [a, b] = r.sample([1, 2, 3, 4], 2), trap = [ways[a - 1], ways[b - 1]];
      return P.build({ rule: ['crabs', o], ex: two(r, R, trap[0], trap[1], beach(a), beach(b), 60), new: seek(R, [], trap, beach(0), 30), trap, scent: true, avoid: /^every colour/, most: 6, least: 3, r, d: 0.6, ok: (f, k) => new Set(k.replace(/[/.]/g, '')).size > 1, why: size ? 'The grey shell is empty. The next bigger one moves in, the next takes its old shell, and so on. The biggest shell stays empty.' : 'The grey shell is empty. The next smaller one moves in, the next takes its old shell, and so on. The smallest shell stays empty.', win: size ? 'Everybody one size down. It will be tight.' : 'Everybody one size up, like hermit crabs.' });
    } },
    { id: 'sheet', lv: [9, 11], say: 'Take the top sheet away, or pull out the lowest: what is under what?', draw(r, lv) {
      const w = 6, h = lv === 9 ? 5 : 6, low = r.int(2), R = F.sheet.of({ low }), tops = r.shuffle(C3);
      // the top sheet first; the others stick out from under two of its corners, so that one still sees how big they are. No two are equally big
      const desk = gone => () => {      // gone: the colour of the sheet that is taken away
        const top = low ? r.pick(C3.filter(c => c !== gone)) : gone, tw = r.range(2, 4), th = r.range(2, 3), x = r.int(w - tw + 1), y = r.int(h - th + 1), cols = low ? [gone, third(top, gone)] : r.shuffle(C3.filter(c => c !== top)), l = [];
        const left = [x, w - x - tw], over = [y, h - y - th], corners = [[0, 0], [0, 1], [1, 0], [1, 1]].filter(([sx, sy]) => left[sx] && over[sy]); if (corners.length < 2) return null;
        for (const [i, [sx, sy]] of r.sample(corners, 2).entries()) { const a = r.range(1, tw), b = r.range(1, th), c = r.range(1, Math.min(3, left[sx])), d = r.range(1, Math.min(3, over[sy])), q = [sx ? x + tw - a : x - c, sy ? y + th - b : y - d, a + c, b + d, cols[i]]; if (q[0] < 0 || q[1] < 0 || q[0] + q[2] > w || q[1] + q[3] > h) return null; l.push(q); }
        const meet = (p, q) => Math.max(0, Math.min(p[0] + p[2], q[0] + q[2]) - Math.max(p[0], q[0])) * Math.max(0, Math.min(p[1] + p[3], q[1] + q[3]) - Math.max(p[1], q[1])), t = [x, y, tw, th, top];
        const both = (p, q) => meet(p, q) - spots(w, h).filter(([a, b]) => [p, q, t].every(s => a >= s[0] && a < s[0] + s[2] && b >= s[1] && b < s[1] + s[3])).length;
        if (!both(l[0], l[1]) || !meet(l[0], t) || meet(l[0], t) + meet(l[1], t) < 3) return null;      // the lowest one is seen to lie under the second, whichever will go: or the picture would tell which
        l.push(t); if (new Set(l.map(q => q[2] * q[3])).size < 3) return null;
        const g = {}; for (const [i, j, a, b, c] of l) for (let v = j; v < j + b; v++) for (let u = i; u < i + a; u++) g[u + ',' + v] = c;
        const seen = q => { const c = spots(w, h).filter(p => g[p.join()] === q[4]), at1 = k => c.map(p => p[k]); return c.length && Math.min(...at1(0)) === q[0] && Math.min(...at1(1)) === q[1] && Math.max(...at1(0)) === q[0] + q[2] - 1 && Math.max(...at1(1)) === q[1] + q[3] - 1; };
        return l.every(seen) ? { a: show(w, h, g), geo: { sheets: l } } : null;      // of each sheet one sees how far it goes
      };
      const t = nr(R, ...tops.map(c => NAME[c] + ' was always'));      // the first example: this colour seems to go always; the second one: that colour
      return P.build({ rule: ['sheet', { low }], ex: two(r, R, t[0], t[1], desk(tops[0]), desk(tops[1]), 80), new: seek(R, [], [t[0], t[1]], desk(tops[2]), 80), trap: [t[0], t[1]], scent: true, most: 8, least: 3, r, d: 0.6, why: low ? 'Three sheets of paper lie on each other. The lowest one, which the others cover, is pulled out. The other two stay as they lie.' : 'Three sheets of paper lie on each other. The top one, the only one you see whole, is taken away. The others are whole again.', win: low ? 'Pulled out from under them, and nothing fell.' : 'You saw what was under it.' });
    } },
    { id: 'fence', lv: [9, 12], say: 'A fence between two houses: from every post the way to both is equally long.', draw(r, lv) {
      const w = 6, h = lv < 11 ? 5 : 6, slant = r.int(2), R = F.fence.of({ slant }), stones = lv > 10, [mid1, wall1, step1] = nr(R, 'straight through', 'round a wall', slant ? 'nobody walked slanting' : 'slanting steps counted too');
      const land = (flat, rocks) => () => { const g = {}, [a, b] = r.sample(spots(w, h), 2), dx = Math.abs(a[0] - b[0]), dy = Math.abs(a[1] - b[1]); if ((!slant && (dx + dy) % 2) || dx === dy || dx + dy < 3 || (flat ? dx && dy : !dx || !dy)) return null; put(g, [a, b], r.shuffle(['b', 'o'])); if (rocks) r.sample(spots(w, h).filter(p => !g[p.join()]), rocks).forEach(p => { g[p.join()] = 'w'; }); return show(w, h, g); };
      const t = stones ? wall1 : mid1, m = stones ? two(r, R, wall1, step1, land(false, 0), land(false, r.range(3, 5)), 150) : null, ex = m && m[1] ? m : [stones ? seek(R, [wall1], [step1], land(false, 0), 80) : seek(R, [], [step1], land(true, 0), 120), seek(R, [], [t, step1], land(false, stones ? 4 : 0), 120)];
      return P.build({ rule: ['fence', { slant }], ex: r.chance(0.5) ? ex : ex.reverse(), new: seek(R, [], [t, step1], land(false, stones ? 4 : 0), 120), trap: [t, step1], scent: !!(m && m[1]), most: 5, least: 2, r, d: 0.6, why: `From every post it is the same number of steps to both houses${slant ? '. Slanting steps count, too' : ', up, down, left or right'}.${stones ? ' You walk round the walls.' : ''}`, win: 'Fair is fair: the same way to both houses.' });
    } },
    { id: 'road', lv: [10, 12], say: 'Slow ones and fast ones on one road: nobody overtakes.', draw(r, lv) {
      const [slow, fast] = r.sample(C3, 2), side = r.pick(SIDES), n = lv === 12 ? 2 : 1, o = { slow, fast, side, n }, k = lv === 10 ? 3 : 4, R = F.road.of({ slow, fast, side: 'right', n }), free1 = n === 2 ? 2 : r.pick([1, 2]), [a, b] = r.shuffle([free1, 5]), turn = t => t && aim(side, aim('left', t));
      const line = () => { const l = some('.', 6), xs = r.sample([...Array(6 - n).keys()], r.range(2, 3)); xs.forEach(x => { l[x] = r.chance(0.55) ? fast : slow; }); return xs.every(x => x + n * (l[x] === fast ? 2 : 1) < 6) ? l.join('') : null; };
      return P.build({ rule: ['road', o], ex: [turn(stack(r, R, line, k, [a], [b])), turn(stack(r, R, line, k, [b], [a]))], new: turn(stack(r, R, line, k, [], [a, b])), trap: [a, b], scent: true, most: 6, least: 3, r, d: 0.6, why: `All go ${TO[side]}: ${NAME[slow]} one cell, ${NAME[fast]} two${n === 2 ? ', and that twice' : ''}. Nobody overtakes; whoever is held up closes up behind.`, win: 'Fast is no use behind a slow one.' });
    } },
    { id: 'crackers', lv: [10, 12], say: 'What the flame reaches goes off and sets off the next ones, some near, some far. What went off is ash.', draw(r, lv) {
      const [near, wide] = r.sample(C3, 2), o = { near, far: wide }, w = lv === 10 ? 5 : 6, h = 5, R = F.crackers.of(o), left = (g, i) => new Set(end(R[i], g).p.filter(q => q.c !== 'a').map(q => q.k)), [a, b] = r.shuffle([2, 3]), [flame, bend] = nr(R, 'the flame reached two', 'round the corner'), nots = { 2: [3, flame], 3: [2, bend] };
      // for the examples, crackers whose fate differs are taken away until both readings say the same
      const yard = like => () => { let g = st(scatter(r, w, h, ['h'].concat(some(near, r.range(5, 6)), some(wide, r.range(4, 5))))); for (let i = 0; like && i < 8; i++) { const x = left(g, 0), y = left(g, like), odd = g.p.filter(q => x.has(q.k) !== y.has(q.k)); if (!odd.length) break; g = next(g, g.p.filter(q => !odd.includes(q))); } const z = left(g, 0).size; return z > 1 && g.p.length - z > 3 ? text(g) : null; };
      return P.build({ rule: ['crackers', o], ex: [seek(R, [a], nots[a], yard(a), 60), seek(R, [b], nots[b], yard(b), 60)], new: seek(R, [], [a, b], yard(0), 60), trap: [a, b], scent: true, most: 6, least: 4, r, ok: (f, k) => /a/.test(k) && /[bog]/.test(k), d: 0.6, why: `The flame sets off what lies beside it. ${Up(NAME[near])} reaches one cell, ${NAME[wide]} two, and so on. What is left was never reached.`, win: 'One flame, and it goes on and on.' });
    } },
    { id: 'thaw', lv: [10, 12], say: 'Two make ice, alone it melts, all at the same moment.', draw(r, lv) {
      const how = r.int(2), melt = r.int(2), o = { how, melt }, R = F.frost.of(o), z = lv === 10 ? 5 : 6, pond = () => scatter(r, z, z, some('z', how ? r.range(3, z === 5 ? 4 : 5) : z === 5 ? r.range(4, 6) : r.range(5, 8))), wide = () => scatter(r, z, z, some('z', z === 5 ? r.range(5, 8) : r.range(7, 11)));
      const [a, b] = r.shuffle(nr(R, melt ? 'only ice without' : 'only one icy side melted', how ? 'one icy side was enough' : r.pick(['only gaps', 'only corners']))), m = { trap: [a, b], ex: two(r, R, a, b, pond, null, 400) };
      return P.build({ rule: ['frost', o], ex: m.ex, new: seek(R, [], m.trap, wide, 120), trap: m.trap, scent: true, most: 6, r, d: 0.6, why: `An empty cell with ice on ${how ? 'exactly one side' : 'two or more sides'} freezes. Ice with ${melt ? 'one icy side or none' : 'no ice beside it'} melts. Both at the same moment.`, win: melt ? 'One friend is not enough to stay cold.' : how ? 'Where one ends, the next one begins.' : 'Alone, ice melts. Together it grows.' });
    } },
    { id: 'chameleons', lv: [11, 12], say: 'Each one takes the colour of its nearest neighbour, all at the same moment.', draw(r, lv) {
      const w = 6, h = 5, n = lv === 11 ? 5 : 6, away = r.int(2), R = F.chameleons.of({ away }), [a, b] = r.sample(nr(R, 'the next one', 'the one before', 'one after the other'), 2), more1 = nr(R, 'in its line', 'touch each other');
      const tree = (like, not) => {      // nobody has two nearest ones, neither by steps nor as the crow flies; then the colours that suit the reading
        for (let u = 0; u < 400; u++) {
          const l = r.sample(spots(w, h), n); if (!l.every(p => { let one = 99, two = 99, near = null; for (const q of l) if (q !== p) { const d = Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]); if (d < one) { two = one; one = d; near = q; } else if (d < two) two = d; } const e = (p[0] - near[0]) ** 2 + (p[1] - near[1]) ** 2; const crow = l.filter(q => q !== p).map(q => [(p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2, Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1])]).sort((x, y) => y[0] - x[0]); return one < two && l.every(q => q === p || q === near || (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 > e) && (!away || (crow[0][0] > crow[1][0] && crow.every((q, i) => !i || q[1] < crow[0][1]))); })) continue;
          const e = seek(R, like, not, () => show(w, h, put({}, l, mixed(r, n, like.length && r.chance(0.6) ? r.sample(C3, 2) : C3))), 25); if (e) return e;
        }
        return null;
      };
      return P.build({ rule: ['chameleons', { away }], ex: [tree([a], [b, more1[0]]), tree([b], [a, more1[1]])], new: tree([], [a, b]), trap: [a, b], scent: true, most: 6, least: 3, r, d: 0.6, why: away ? 'Each one takes the colour of the one farthest from it, all at the same moment.' : 'Each one takes the colour of the one nearest to it, all at the same moment. So two alone just swap.', win: away ? 'They only have eyes for the one far away.' : 'Two chameleons alone will never agree.' });
    } }
  ];

  /* ---------- how the screen works: one puzzle with a guide ---------- */
  P.controls = () => Object.assign(P.build({
    rule: ['tide', { side: 'bottom', n: 1 }], ex: ['b.../..o./.b.b/~~~~', 'o..b/.b../~~~~/~~~~'], new: '...b/b.../.o.o/~~~~', at: [0, 0], trap: [3, 2], why: 'The water rises by one row. Whatever stood there is gone.', win: 'High tide. The low ones got wet.', d: 0.2
  }), { level: 1, sister: 'tide', trap: null, guide: [{ say: 'Every time the water rises by one row. Here too. Pick the water.', at: 'i~' }, { say: 'This row is under water now. Tap it.', at: 'c6' }, { say: 'And this cell.', at: 'c7' }, { say: 'And this one. What stood here is gone.', at: 'c8' }, { say: 'Blue stands higher and stays. Pick blue.', at: 'ib' }, { say: 'Draw it where it stood.', at: 'c3' }, { say: 'Your frame is finished. Check it.', at: 'main' }] });
  /* the first puzzle in which the before is drawn: a rule that is known by then, so only the direction is new */
  const back = () => Object.assign(P.build({
    rule: ['parked', { side: 'right', late: 'b', early: null }], ex: ['b..g/..../.b..', '.b../b.../g...'], new: '.b../..../b..g', back: true, at: [0, 0], why: 'First it snowed, then blue drove one cell on. The dry patches show where blue stood.', win: 'Where it is dry, there it stood.', d: 0.2
  }), { level: 5, sister: 'before', trap: null, guide: [{ say: 'This time you see the after. Blue left a dry patch here. Tap it.', at: 'c1' }, { say: 'Here is another dry patch. So blue stood here, too.', at: 'c6' }, { say: 'That is what was there before the snow. Check it.', at: 'main' }] });
  back.once = 'back';                                          // shown once, not once per idea
  P.script = { first_before: back, first_month: back };
})();
