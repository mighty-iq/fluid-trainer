/* The map. Every place is a hill; its depth is the number of isolines around it. The hills are one height field, so neighbours grow together like real land. */
(function () {
  'use strict';
  const TR = globalThis.TR, U = TR.ui, W = 360, H = 520, M = TR.map = { W, H };
  /* where the places of this build stand; regions without an open place are only named by their question once something there is lit */
  const AT = { missing: [84, 92, 0.5], order: [262, 84, -0.4], teach: [120, 206, 0.9], probe: [242, 196, 0.2], truth: [70, 320, -0.7], last: [186, 344, 0.4], impossible: [292, 318, 1.2] };
  const ASK = { next: [84, 34], done: [262, 28], rule: [184, 142], true: [70, 262], move: [186, 400], assume: [292, 262], life: [180, 498] };
  const roadY = x => 452 + 11 * Math.sin(x / 41 + 0.5) + 5 * Math.sin(x / 17), ROAD = 'M' + Array.from({ length: 48 }, (_, i) => { const x = -8 + i * 8; return x + ' ' + roadY(x).toFixed(1); }).join('L');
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
    const hills = Object.keys(AT).filter(id => S.places[id] && S.places[id].lit).map(id => ({ x: AT[id][0], y: AT[id][1], t: AT[id][2], g: Math.max(1, S.places[id].gauge) })), sig = JSON.stringify(hills);
    if (last && last.sig === sig) return last;
    const f = (x, y) => { let z = 0; for (const h of hills) { const dx = x - h.x, dy = y - h.y, u = dx * Math.cos(h.t) + dy * Math.sin(h.t), v = -dx * Math.sin(h.t) + dy * Math.cos(h.t), s = 17 + h.g * 1.35; z += (1.35 + h.g * 0.62) * Math.exp(-(u * u / (2.3 * s * s) + v * v / (1.3 * s * s))); } return z + noise(x, y) * 0.55 * Math.min(1, z + 0.1); };
    const top = Math.max(0, ...hills.map(h => 1.35 + h.g * 0.62));
    const levels = []; for (let z = 0.45; z < top + 0.4; z += 0.62) levels.push(z);
    last = { sig, lines: hills.length ? isolines(f, levels, 4) : [], far: last ? last.far : isolines(noise, [-0.3, -0.08, 0.14, 0.34], 6), hills };
    return last;
  }
  const settingAt = k => { const x = (SETTINGS.indexOf(k) + 0.5) / 12 * W; return [x, roadY(x)]; };
  M.point = key => key.startsWith('life:') ? settingAt(key.slice(5)) : AT[key] && AT[key].slice(0, 2);

  /** A soft curve through points. */
  const curve = p => { if (p.length < 2) return ''; let d = `M${p[0][0]} ${p[0][1]}`; for (let i = 1; i < p.length; i++) { const [a, b] = [p[i - 1], p[i]], mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, nx = -(b[1] - a[1]) * 0.16, ny = (b[0] - a[0]) * 0.16; d += `Q${(mx + nx).toFixed(1)} ${(my + ny).toFixed(1)} ${b[0]} ${b[1]}`; } return d; };
  M.lineOf = (S, law) => { const l = S.lines[law]; return l ? Object.keys(l.found).concat(Object.keys(l.stops)) : []; };

  /** A land for the first screen: four hills and one line. */
  M.sample = () => ({ places: { missing: { lit: 1, gauge: 7 }, order: { lit: 1, gauge: 4 }, teach: { lit: 1, gauge: 3 }, probe: { lit: 1, gauge: 9 } }, lines: { key: { found: { missing: 1, order: 1, probe: 1 }, named: { name: '' }, stops: {} } } });

  /** o: { line: law shown, tap: places can be tapped, crop: [x, y, w, h], bare: no names, grow: the isolines draw themselves } */
  M.svg = function (S, o) {
    o = o || {}; const g = land(S), crop = o.crop || [0, 0, W, H], esc = TR.esc; let s = '';
    s += `<g class="far">${g.far.map(d => `<path d="${d}"/>`).join('')}</g>`;
    s += `<g class="near">${g.lines.map((d, i) => `<path pathLength="1" style="--i:${i}" d="${d}"${i % 4 === 3 ? ' class="fat"' : ''}/>`).join('')}</g>`;
    s += `<path class="road" d="${ROAD}"/><path class="road in" d="${ROAD}"/>`;
    for (const k of SETTINGS) { const [x, y] = settingAt(k), met = S.seenSettings && S.seenSettings[k]; s += `<circle class="mile${met ? ' met' : ''}" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${met ? 3.6 : 2}"/>`; }
    const lit = id => S.places[id] && S.places[id].lit, regions = new Set(TR.registry.filter(t => !t.case && lit(t.place)).map(t => t.region)); if (S.seenSettings) regions.add('life');
    const law = o.line, l = law && S.lines[law], bare = o.bare;
    if (l && (l.dotted || l.named)) {
      const keys = M.lineOf(S, law), pts = keys.map(M.point).filter(Boolean);
      s += `<path class="line${l.named ? '' : ' dotted'}" d="${curve(pts)}"/>`;
      if (!l.named && pts.length === 2) { const a = pts[1], x = TR.clamp(a[0] + (180 - a[0]) * 0.55, 40, 320), y = TR.clamp(a[1] + 78, 60, 480); s += `<path class="line dotted open" d="M${a[0]} ${a[1]}Q${(a[0] + x) / 2 + 14} ${(a[1] + y) / 2} ${x} ${y}"/><g class="quest"><circle cx="${x}" cy="${y}" r="12"/><text x="${x}" y="${y + 6}" text-anchor="middle">?</text></g>`; }
      for (let i = 0; i < pts.length; i++) { const st = l.stops[keys[i]]; s += `<circle class="stop${st && !st.first ? ' ring' : ''}" cx="${pts[i][0]}" cy="${pts[i][1]}" r="6.5"/>`; }
    }
    for (const r of TR.regions) if (!o.bare && regions.has(r.id) && ASK[r.id]) s += `<text class="ask" x="${ASK[r.id][0]}" y="${ASK[r.id][1]}" text-anchor="middle">${esc(r.name)}</text>`;
    for (const id in AT) {
      const [x, y] = AT[id], p = S.places[id], name = TR.places[id] ? TR.places[id].name : ''; if (!lit(id) || (!TR.places[id] && !bare)) continue;
      if (bare) { s += `<path class="peak" d="M${x} ${y - 6}l6 10h-12z"/>`; continue; }
      const steps = TR.places[id].levels, held = p.held;
      s += `<g class="hill" ${o.tap ? `data-place="${id}" tabindex="0" role="button" aria-label="${esc(name)}, height ${p.gauge}: ${esc(steps[(Math.max(1, p.gauge) - 1) >> 1])}"` : ''}><rect x="${x - 44}" y="${y - 30}" width="88" height="66" fill="transparent"/><path class="peak" d="M${x} ${y - 6}l6 10h-12z"/><text class="name" x="${x}" y="${y + 18}" text-anchor="middle">${esc(name)}</text><text class="deep" x="${x + 9}" y="${y + 3}">${p.gauge}${held ? '•' : ''}</text></g>`;
    }
    return `<svg class="map${o.grow ? ' grow' : ''}" viewBox="${crop.join(' ')}" role="img" aria-label="Your map">${s}${bare ? '' : '<g class="reg"><path d="M10 4v12M4 10h12M350 4v12M344 10h12M10 504v12M4 510h12M350 504v12M344 510h12"/></g>'}</svg>`;
  };
})();
