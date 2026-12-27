/* The map. Every place is a hill; its depth is the number of isolines around it. The hills are one height field, so neighbours grow together like real land. */
(function () {
  'use strict';
  const TR = globalThis.TR, U = TR.ui, W = 360, M = TR.map = { W, H: 456 }; let H = 456;
  /* Where the hills stand. Each question owns one piece of land; the paper grows downwards as places are lit, and the road (real life) always runs below the lowest hill. A hill never moves: new ones find room between the others or further down. */
  const AT = {
    missing: [84, 92, 0.5], sequence: [46, 188, -0.3], flaw: [138, 184, 0.9], order: [262, 84, -0.4], transform: [226, 188, 0.4], carry: [314, 184, 1.1],
    teach: [64, 292, 0.9], probe: [180, 286, 0.2], sort: [298, 294, -0.5], guess: [66, 388, 0.3], moving: [180, 386, 1.2], kinds: [300, 390, 0.6],
    truth: [58, 500, -0.7], lineup: [70, 598, 0.4], who: [52, 698, 1.0], knows: [68, 798, -0.2], enough: [56, 896, 0.7],
    last: [180, 512, 0.4], routes: [172, 610, -0.6], code: [188, 710, 0.2], crates: [176, 808, 1.1], barter: [184, 922, -0.3], evidence: [170, 1018, 0.6],
    impossible: [300, 498, 1.2], twoways: [290, 598, 0.1], box: [304, 696, -0.6], spark: [292, 816, 0.5], fault: [302, 914, -0.4],
    roles: [174, 98, -0.8], constraint: [62, 996, -0.5], setseen: [300, 1012, 0.9], switch: [56, 1098, 0.3], mix: [180, 1118, 1.0], works: [300, 1112, -0.2], hands: [60, 1230, 0.6], rival: [180, 1236, -0.4], unspoken: [302, 1228, 0.2]
  };
  const ASK = { next: [84, 34], done: [262, 28], rule: [180, 240], true: [62, 446], move: [180, 462], assume: [298, 442], cause: [294, 762], much: [180, 872], move2: [120, 1180], assume2: [300, 1176] };
  /* Two questions go on in a second piece of land, further down: the hills there have a name of the question of their own. */
  const SECOND = { move2: ['hands', 'rival'], assume2: ['unspoken'] }, further = Object.values(SECOND).flat();
  const wave = x => 11 * Math.sin(x / 41 + 0.5) + 5 * Math.sin(x / 17); let base = 452;      // base: the height of the road, set by M.fit
  const roadY = x => base + wave(x), road = () => 'M' + Array.from({ length: 48 }, (_, i) => { const x = -8 + i * 8; return x + ' ' + roadY(x).toFixed(1); }).join('L');
  /** The paper of this player: as long as the lit land needs. Everybody who asks for points or crops calls this first. */
  M.fit = S => { base = Math.max(388, ...Object.keys(AT).filter(id => M.hill(S, id)).map(id => AT[id][1] + 100)); M.H = H = Math.round(base + 68); return M; };
  /** A hill as the map shows it, the best of its worlds, or null while none of them is lit: { place: the world played highest (its names say what the heights mean), gauge, held: the highest mark in any of them, worlds: the lit ones } */
  M.hill = (S, id) => {
    const lit = [...new Set([id].concat(TR.worldsOf(id).map(t => t.place)))].filter(p => S.places[p] && S.places[p].lit); if (!lit.length) return null; const top = lit.reduce((a, b) => S.places[b].gauge > S.places[a].gauge ? b : a);
    return { place: top, gauge: S.places[top].gauge, held: Math.max(...lit.map(p => S.places[p].held || 0)), worlds: lit };
  };
  /** The lit hills: what "places" counts. Two worlds of a hill are one. */
  M.hills = S => [...new Set(Object.keys(S.places).filter(p => S.places[p].lit).map(TR.hillOf))];
  const SETTINGS = ['money', 'work', 'health', 'home', 'travel', 'food', 'sport', 'school', 'news', 'repairs', 'friends', 'shopping'];
  M.at = AT;

  const noise = (() => { const r = TR.rng('land'), w = Array.from({ length: 7 }, () => [r() * 0.017 + 0.004, r() * 0.017 + 0.004, r() * 6.28, r() * 6.28]); return (x, y) => w.reduce((s, [a, b, p, q]) => s + Math.sin(x * a * 2 + p) * Math.cos(y * b * 2 + q), 0) / 7; })();
  /** Isolines of f at the given heights, as one svg path each. */
  function isolines(f, levels, step) {
    const nx = Math.ceil(W / step) + 3, ny = Math.ceil(H / step) + 3, g = new Float64Array(nx * ny);
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) g[j * nx + i] = f((i - 1) * step, (j - 1) * step);
    return levels.map(z => {
      const next = new Map(), key = (x, y) => Math.round(x * 50) * 100003 + Math.round(y * 50);
      const seg = (a, b) => { const k = key(a[0], a[1]), m = key(b[0], b[1]); (next.get(k) || next.set(k, []).get(k)).push([b, m]); (next.get(m) || next.set(m, []).get(m)).push([a, k]); };
      for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
        const a = g[j * nx + i], b = g[j * nx + i + 1], c = g[(j + 1) * nx + i + 1], d = g[(j + 1) * nx + i], code = (a > z) | (b > z) << 1 | (c > z) << 2 | (d > z) << 3;
        if (!code || code === 15) continue;
        const x = (i - 1) * step, y = (j - 1) * step, t = [x + step * (z - a) / (b - a), y], r = [x + step, y + step * (z - b) / (c - b)], m = [x + step * (z - d) / (c - d), y + step], l = [x, y + step * (z - a) / (d - a)];
        const S = { 1: [[l, t]], 2: [[t, r]], 3: [[l, r]], 4: [[r, m]], 5: [[l, t], [r, m]], 6: [[t, m]], 7: [[l, m]], 8: [[m, l]], 9: [[t, m]], 10: [[t, r], [m, l]], 11: [[r, m]], 12: [[r, l]], 13: [[t, r]], 14: [[l, t]] }[code];
        for (const [p, q] of S) seg(p, q);
      }
      let out = ''; const used = new Set();
      for (const [k0] of next) {
        if (used.has(k0)) continue; const line = []; let k = k0, from = null;
        const start = next.get(k0); if (start.length === 2) { /* closed or middle: walk one way */ }
        for (;;) { used.add(k); const n = next.get(k).find(([, m]) => m !== from && !used.has(m)); if (!n) break; from = k; k = n[1]; line.push(n[0]); }
        if (line.length < 4) continue; const p = line.map(q => [q[0].toFixed(1), q[1].toFixed(1)]);
        out += 'M' + p[0].join(' ') + 'L' + p.slice(1).map(q => q.join(' ')).join(' '); const a = line[0], b = line[line.length - 1]; if (Math.hypot(a[0] - b[0], a[1] - b[1]) < step * 2.5) out += 'Z';
      }
      return out;
    });
  }
  let last = null;
  function land(S) {
    const hills = Object.keys(AT).filter(id => M.hill(S, id)).map(id => ({ x: AT[id][0], y: AT[id][1], t: AT[id][2], g: Math.max(1, M.hill(S, id).gauge) })), sig = H + JSON.stringify(hills), far = last && last.H === H ? last.far : null;
    if (last && last.sig === sig) return last;
    const f = (x, y) => { let z = 0; for (const h of hills) { const dx = x - h.x, dy = y - h.y; if (dy > 130 || dy < -130 || dx > 150 || dx < -150) continue; const u = dx * Math.cos(h.t) + dy * Math.sin(h.t), v = -dx * Math.sin(h.t) + dy * Math.cos(h.t), s = 17 + h.g * 1.35; z += (1.35 + h.g * 0.62) * Math.exp(-(u * u / (2.3 * s * s) + v * v / (1.3 * s * s))); } return z + noise(x, y) * 0.55 * Math.min(1, z + 0.1); };
    const top = Math.max(0, ...hills.map(h => 1.35 + h.g * 0.62));
    const levels = []; for (let z = 0.45; z < top + 0.4; z += 0.62) levels.push(z);
    last = { sig, H, lines: hills.length ? isolines(f, levels, 4) : [], far: far || isolines(noise, [-0.3, -0.08, 0.14, 0.34], 6), hills };
    return last;
  }
  const settingAt = k => { const x = (SETTINGS.indexOf(k) + 0.5) / 12 * W; return [x, roadY(x)]; };
  /** Where a hill, one of its worlds or a setting of real life stands. */
  M.point = key => { if (key.startsWith('life:')) return settingAt(key.slice(5)); const at = AT[key] || AT[TR.hillOf(key)]; return at && at.slice(0, 2); };

  /** Long names stand on two lines, broken where the halves are most alike. */
  const twoLines = n => { const w = n.split(' '); if (n.length < 13 || w.length < 2) return [n]; let best = null; for (let i = 1; i < w.length; i++) { const p = [w.slice(0, i).join(' '), w.slice(i).join(' ')], d = Math.max(p[0].length, p[1].length); if (!best || d < best[0]) best = [d, p]; } return best[1]; };
  /** A soft curve through points. */
  const curve = p => { if (p.length < 2) return ''; let d = `M${p[0][0]} ${p[0][1]}`; for (let i = 1; i < p.length; i++) { const [a, b] = [p[i - 1], p[i]], mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, nx = -(b[1] - a[1]) * 0.16, ny = (b[0] - a[0]) * 0.16; d += `Q${(mx + nx).toFixed(1)} ${(my + ny).toFixed(1)} ${b[0]} ${b[1]}`; } return d; };
  M.lineOf = (S, law) => { const l = S.lines[law]; return l ? Object.keys(l.found).concat(Object.keys(l.stops)) : []; };

  /** A land for the first screen: four hills and one line. */
  M.sample = () => ({ places: { missing: { lit: 1, gauge: 7 }, order: { lit: 1, gauge: 4 }, flaw: { lit: 1, gauge: 3 }, carry: { lit: 1, gauge: 8 } }, lines: { key: { found: { missing: 1, order: 1, carry: 1 }, named: { name: '' }, stops: {} } } });

  /* ---------- the fog: land nobody has been to. It says that there is more, not how much ---------- */
  const litAt = S => Object.keys(AT).filter(id => M.hill(S, id)).map(id => AT[id]);
  /** Short level strokes, as a map draws mist, wherever no lit hill is near. */
  function mist(S) {
    const lit = litAt(S), r = TR.rng('mist'), later = M.later(S).map(x => x.at); let d = '';
    for (let y = 16, row = 0; y < base - 26; y += 12, row++) for (let x = 6 + (row % 2) * 13; x < W - 12; x += 26) {
      const a = r(), b = r(), n = noise(x * 1.7, y * 1.7); if (n < -0.24 || lit.some(q => Math.hypot((x + 7 - q[0]) / 1.12, y - q[1] - 4) < 60) || later.some(q => Math.hypot(x + 7 - q[0], (y - q[1] - 8) * 1.3) < 34) || Object.values(ASK).some(q => Math.abs(x + 7 - q[0]) < 76 && Math.abs(y - q[1] + 4) < 11)) continue;
      d += `M${(x + a * 6).toFixed(1)} ${(y + b * 3).toFixed(1)}h${(7 + b * 9).toFixed(1)}`;
    }
    return d;
  }
  /** Banks of fog over the empty land, as old maps draw clouds: where they lie has nothing to do with what is hidden there. */
  function banks(S) {
    const lit = litAt(S), later = M.later(S).map(x => x.at), r = TR.rng('banks'), at = []; let s = '';
    for (let k = 0; k < 420 && at.length < 14; k++) {
      const x = 26 + r() * (W - 52), y = 26 + r() * (base - 82), z = 0.75 + r() * 0.55, wide = 47 * z; if (lit.some(q => Math.hypot((x - q[0]) / 1.1, y - q[1] - 4) < 62 + 24 * z) || later.some(q => Math.hypot(x - q[0], y - q[1]) < 44 + 24 * z) || at.some(q => Math.hypot(x - q[0], (y - q[1]) * 1.6) < 84) || Object.values(ASK).some(q => Math.abs(x - q[0]) < 58 + wide && Math.abs(y - q[1] + 4) < 12 + 16 * z)) continue;
      const turn = r() < 0.5 ? -1 : 1; at.push([x, y]); s += `<g class="bank" style="--i:${at.length % 4}"><g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${(z * turn).toFixed(2)} ${z.toFixed(2)})"><path class="puff" d="M-40 12a10 10 0 0 1 1-20a15 15 0 0 1 26-9a18 18 0 0 1 32 3a13 13 0 0 1 20 9a9 9 0 0 1 0 17Z"/><path d="M-27-3a9 9 0 0 1 12-5M3-9a11 11 0 0 1 14 2M-50 18h34M-6 18h52M-32 24h40"/></g></g>`;
    }
    return s;
  }
  /** The kinds the draw keeps for later that lie on this player's paper: [{ kind, place, at }]. */
  M.later = S => TR.params.draw.list.filter(k => TR.measure.closed(S, k)).map(kind => { const place = TR.type(TR.measure.typeOf(kind)).place; return { kind, place, at: AT[TR.hillOf(place)] }; }).filter(x => x.at && x.at[1] < base - 30);

  /** The name of a line, on the line itself, where it covers no hill. */
  function tag(pts, name, lit, crop, esc) {
    const w = Math.min(230, name.length * 8.4 + 22); let best = null; for (let i = 1; i < pts.length; i++) for (const t of [0.3, 0.4, 0.5, 0.6, 0.7]) {
      const [a, b] = [pts[i - 1], pts[i]], nx = -(b[1] - a[1]) * 0.16, ny = (b[0] - a[0]) * 0.16, cx = (a[0] + b[0]) / 2 + nx, cy = (a[1] + b[1]) / 2 + ny, q = k => (1 - t) * (1 - t) * a[k] + 2 * t * (1 - t) * [cx, cy][k] + t * t * b[k], x = TR.clamp(q(0), Math.max(0, crop[0]) + w / 2 + 6, Math.min(W, crop[0] + crop[2]) - w / 2 - 6), y = q(1), out = y < crop[1] + 18 || y > crop[1] + crop[3] - 18, far = (out ? -999 : 0) + Math.min(...lit.map(h => Math.hypot(Math.max(0, Math.abs(x - h[0]) - w / 2 - 20), Math.max(0, Math.abs(y - h[1] - 8) - 34)))) - Math.abs(x - q(0)) * 0.6;
      if (!best || far > best[0]) best = [far, x, y];
    }
    return best ? `<g class="tag" transform="translate(${best[1].toFixed(1)} ${best[2].toFixed(1)})"><rect x="${-w / 2}" y="-14" width="${w}" height="28" rx="14"/><text y="5" text-anchor="middle"${name.length * 8.4 + 22 > 230 ? ` textLength="${w - 18}" lengthAdjust="spacingAndGlyphs"` : ''}>${esc(name)}</text></g>` : '';
  }

  /** o: { line: law shown, fog: the land nobody has been to can be tapped, tap: places can be tapped, crop: [x, y, w, h], bare: no names, grow: the isolines and the line draw themselves, label: the name of the line stands on it, glow: this place has a ring } */
  M.svg = function (S, o) {
    o = o || {}; M.fit(S); const ROAD = road(), g = land(S), crop = o.crop || [0, 0, W, H], esc = TR.esc; let s = '';
    s += `<g class="far">${g.far.map(d => `<path d="${d}"/>`).join('')}</g>`;
    s += `<g class="near">${g.lines.map((d, i) => `<path pathLength="1" style="--i:${i}" d="${d}"${i % 4 === 3 ? ' class="fat"' : ''}/>`).join('')}</g>`;
    if (o.fog) s += `<g class="fog" data-fog><rect x="0" y="0" width="${W}" height="${Math.round(base - 24)}"/><path d="${mist(S)}"/>${banks(S)}</g>`;
    s += `<path class="road" d="${ROAD}"/><path class="road in" d="${ROAD}"/>`;
    for (const k of SETTINGS) { const [x, y] = settingAt(k), met = S.seenSettings && S.seenSettings[k]; s += `<circle class="mile${met ? ' met' : ''}" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${met ? 3.6 : 2}"/>`; }
    const lit = id => M.hill(S, id), regions = new Set(TR.registry.filter(t => !t.case && !further.includes(TR.hillOf(t.id)) && lit(TR.hillOf(t.id))).map(t => t.region)); if (S.seenSettings) regions.add('life');
    const law = o.line, l = law && S.lines[law], bare = o.bare;
    if (l && (l.dotted || l.named)) {
      const keys = M.lineOf(S, law), pts = keys.map(M.point).filter(Boolean);
      s += `<path class="line${l.named ? '' : ' dotted'}"${l.named ? ' pathLength="1"' : ''} d="${curve(pts)}"/>`;
      if (!l.named && pts.length === 2) { const a = pts[1], x = TR.clamp(a[0] + (180 - a[0]) * 0.55, 40, 320), y = TR.clamp(a[1] + 78, 60, H - 40); s += `<path class="line dotted open" d="M${a[0]} ${a[1]}Q${(a[0] + x) / 2 + 14} ${(a[1] + y) / 2} ${x} ${y}"/><g class="quest"><circle cx="${x}" cy="${y}" r="12"/><text x="${x}" y="${y + 6}" text-anchor="middle">?</text></g>`; }
      for (let i = 0; i < pts.length; i++) { const st = l.stops[keys[i]]; s += `<circle class="stop${st && !st.first ? ' ring' : ''}" cx="${pts[i][0]}" cy="${pts[i][1]}" r="6.5"/>`; }
    }
    for (const r of TR.regions) { const q = r.id === 'life' ? [180, H - 22] : ASK[r.id], more = SECOND[r.id + '2'], ask = q => `<text class="ask" x="${q[0]}" y="${q[1]}" text-anchor="middle">${esc(r.name)}</text>`; if (!bare && regions.has(r.id) && q) s += ask(q); if (!bare && more && more.some(lit)) s += ask(ASK[r.id + '2']); }
    if (o.tap) for (const x of M.later(S)) s += `<g class="later" data-later tabindex="0" role="button" aria-label="${esc(TR.places[x.place].name)}: opens later, drawn by lot"><rect x="${x.at[0] - 42}" y="${x.at[1] - 22}" width="84" height="50" fill="transparent"/><circle cx="${x.at[0]}" cy="${x.at[1]}" r="11"/><text x="${x.at[0]}" y="${x.at[1] + 25}" text-anchor="middle">opens later</text></g>`;
    for (const id in AT) {
      const [x, y] = AT[id], p = lit(id), name = TR.nameOf(id, true); if (!p || (!name && !bare)) continue;
      if (bare) { s += `<path class="peak" d="M${x} ${y - 6}l6 10h-12z"/>`; continue; }
      const steps = TR.places[p.place].levels, held = p.held;
      s += `<g class="hill" ${o.tap ? `data-place="${id}" tabindex="0" role="button" aria-label="${esc(name)}, height ${p.gauge}${held ? `, kept ${held}` : ''}: ${esc(steps[(Math.max(1, p.gauge) - 1) >> 1])}"` : ''}><rect x="${x - 44}" y="${y - 30}" width="88" height="66" fill="transparent"/><path class="peak" d="M${x} ${y - 6}l6 10h-12z"/><text class="name" text-anchor="middle">${twoLines(name).map((n, i) => `<tspan x="${x}" y="${y + 18 + i * 13}">${esc(n)}</tspan>`).join('')}</text><text class="deep" x="${x + 9}" y="${y + 3}">${p.gauge}</text>${held ? `<text class="deep kept"${x > 290 ? ` x="${x - 9}" text-anchor="end"` : ` x="${x + (p.gauge > 9 ? 26 : 19)}"`} y="${y + 3}">${held === p.gauge ? 'kept' : 'kept ' + held}</text>` : ''}</g>`;
    }
    const glow = o.glow && M.point(o.glow); if (glow) s += `<circle class="glow" cx="${glow[0]}" cy="${glow[1] + 4}" r="44"/>`;
    if (o.label && l && l.named) s += tag(M.lineOf(S, law).map(M.point).filter(Boolean), l.named.name, litAt(S), crop, esc);
    return `<svg class="map${o.grow ? ' grow' : ''}" viewBox="${crop.join(' ')}" role="img" aria-label="Your map">${s}${bare ? '' : '<g class="reg"><path d="M10 4v12M4 10h12M350 4v12M344 10h12M10 ' + (H - 16) + 'v12M4 ' + (H - 10) + 'h12M350 ' + (H - 16) + 'v12M344 ' + (H - 10) + 'h12"/></g>'}</svg>`;
  };
})();
