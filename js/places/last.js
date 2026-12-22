/* Last move: a small game against the Rival. One move is made here; both then play their best until somebody has won.
   A game is { rule(d), moves(d, s) → [[id, next]], over?(d, s) → has the one to move won (true) or lost (false)?, key(d, s),
   draw(d, s, v) → svg inside 256 × height(d), tap(d, s, pick, id) → pick, big(d, s) → what a hurried player does, does(d, s, id, t, by), words(d, s) }.
   d never changes during a game, s does; who has no move loses unless `over` says something else. v: { pick, live, turn }. */
(function () {
  'use strict';
  const TR = globalThis.TR, W = 256, MOST = 6, NUM = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
  const G = {}, num = n => NUM[n] || String(n), cap = s => s[0].toUpperCase() + s.slice(1), f = x => Math.round(x * 100) / 100, many = (n, one, more) => num(n) + ' ' + (n === 1 ? one : more || one + 's');
  const hit = (id, x, y, w, h, label, inner) => `<g data-do="${id}" aria-label="${label}">${inner || ''}<rect class="lm-hit" x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}"/></g>`;
  const by = t => t % 2 ? 'rv' : 'yo';                        // whose move number t is: yours or the Rival's
  const text = (x, y, s, cls, a) => `<text x="${f(x)}" y="${f(y)}" class="${cls || ''}" text-anchor="${a || 'middle'}">${s}</text>`;

  /* ---------- full search ---------- */
  function solver(g, d) {
    const memo = new Map();
    const look = s => {
      const k = g.key(d, s); let e = memo.get(k); if (e) return e;
      e = { win: false, len: 0, short: 0 }; memo.set(k, e);
      const o = g.over ? g.over(d, s) : undefined; if (o !== undefined) { e.win = o; return e; }
      const next = g.moves(d, s).map(m => look(m[1])); if (!next.length) return e;
      const good = next.filter(x => !x.win); e.win = good.length > 0;
      e.len = 1 + (e.win ? Math.min(...good.map(x => x.len)) : Math.max(...next.map(x => x.len)));
      e.short = 1 + Math.min(...(e.win ? good : next).map(x => x.short));
      return e;
    };
    return look;
  }
  const kept = new Map();
  function look(d) {
    const k = JSON.stringify(d); let l = kept.get(k);
    if (!l) { l = solver(G[d.g], d); kept.set(k, l); if (kept.size > 60) kept.delete(kept.keys().next().value); }
    return l;
  }
  const ended = (g, d, s) => (g.over && g.over(d, s) !== undefined) || !g.moves(d, s).length;
  /** Every first move with what it is worth: [{ id, s, win, short }] */
  const all = (d, s) => { const l = look(d); return G[d.g].moves(d, s).map(([id, n]) => { const e = l(n); return { id, s: n, win: !e.win, len: 1 + e.len, short: 1 + e.short }; }); };
  /** The game after this first move: the side that wins plays its shortest win, the other holds out as long as six moves allow. */
  function line(d, s, first) {
    const g = G[d.g], l = look(d), out = []; let m = g.moves(d, s).find(x => x[0] === first), before = s;
    while (m) {
      out.push({ id: m[0], from: before, s: m[1], t: out.length }); before = m[1];
      if (ended(g, d, before) || out.length >= 12) break;
      const left = MOST - out.length, me = l(before), next = g.moves(d, before).map(x => ({ x, e: l(x[1]) }));
      if (me.win) { const good = next.filter(n => !n.e.win), fit = good.filter(n => 1 + n.e.short <= left); m = (fit.length ? fit : good).sort((a, b) => (fit.length ? a.e.len - b.e.len : 0) || a.e.short - b.e.short)[0].x; }
      else { const fit = next.filter(n => 1 + n.e.short <= left); m = (fit.length ? fit.sort((a, b) => b.e.len - a.e.len) : next.sort((a, b) => a.e.short - b.e.short))[0].x; }
    }
    return out;
  }

  /* ---------- pieces that several games use ---------- */
  const stone = (k, x, y, cls, r) => `<g${k ? ` data-k="${k}"` : ''}><ellipse class="lm-stone ${cls || ''}" cx="${f(x)}" cy="${f(y)}" rx="${r || 14}" ry="${f((r || 14) * 0.84)}"/>${r && r < 8 ? '' : `<path class="lm-shine" d="M${f(x - 7)} ${f(y - 4)}q4-4 9-3"/>`}</g>`;
  /** What each side has taken so far, in a line under the board. */
  const tray = (y, mine, his) => `<line class="lm-thin" x1="0" x2="${W}" y1="${y}" y2="${y}"/>` + text(0, y + 17, 'You', 'lm-name yo', 'start') + text(W, y + 17, 'Rival', 'lm-name rv', 'end')
    + mine.map((p, i) => p(34 + i * Math.min(9.5, 88 / Math.max(1, mine.length)), y + 13)).join('') + his.map((p, i) => p(W - 40 - i * Math.min(9.5, 88 / Math.max(1, his.length)), y + 13)).join('');
  const star = (x, y, r) => `<path class="lm-star" d="${Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * 0.45 : r; return (i ? 'L' : 'M') + f(x + q * Math.cos(a)) + ' ' + f(y + q * Math.sin(a)); }).join('')}Z"/>`;
  const trail = pts => pts.slice(1).map((p, i) => `<line class="lm-trail ${by(i)}" x1="${f(pts[i][0])}" y1="${f(pts[i][1])}" x2="${f(p[0])}" y2="${f(p[1])}"/>`).join('');

  /* ---------- planks: cover fields, who can't lay one loses ---------- */
  const fields = d => { const o = []; for (let i = 0; i < d.w * d.h; i++) if (!d.hole.includes(i)) o.push(i); return o; };
  const same = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);
  G.planks = {
    rule: d => `Lay a plank on ${d.n.map(num).join(' or ')} free fields in a line. Who can’t lay one loses.`,
    key: (d, s) => s.p.flat().sort((a, b) => a - b).join(),
    spots(d) { const ok = new Set(fields(d)), o = []; for (const c of ok) for (const n of d.n) for (const [dx, dy] of [[1, 0], [0, 1]]) { const x = c % d.w, y = Math.floor(c / d.w), l = []; for (let i = 0; i < n; i++) { const X = x + dx * i, Y = y + dy * i; if (X < d.w && Y < d.h && ok.has(Y * d.w + X)) l.push(Y * d.w + X); } if (l.length === n) o.push(l); } return o; },
    moves(d, s) { const used = new Set(s.p.flat()); return this.spots(d).filter(l => !l.some(c => used.has(c))).map(l => [l.join('.'), { p: s.p.concat([l]) }]); },
    q: d => Math.min(50, Math.floor(W / d.w)), height(d) { return this.q(d) * d.h + 34; },
    tap(d, s, pick, id) { const c = +id.slice(1), l = pick ? pick.split('.').map(Number) : [], x = l.includes(c) ? l.filter(a => a !== c) : l.length >= Math.max(...d.n) ? [c] : l.concat(c); return x.sort((a, b) => a - b).join('.') || null; },
    big(d, s) { const m = this.moves(d, s), n = Math.max(...m.map(x => x[0].split('.').length)); return m.filter(x => x[0].split('.').length === n).map(x => x[0]); },
    draw(d, s, v) {
      const q = this.q(d), x0 = (W - q * d.w) / 2, at = c => [x0 + (c % d.w) * q, Math.floor(c / d.w) * q], used = new Set(s.p.flat()), sel = v.pick ? v.pick.split('.').map(Number) : [], legal = v.pick && this.moves(d, s).some(m => m[0] === v.pick), laid = legal ? s.p.concat([sel]) : s.p, base = q * d.h + 8;
      const plank = (l, i) => { const [ax, ay] = at(l[0]), up = l.length > 1 && l[1] - l[0] !== 1, w = up ? q : q * l.length, h = up ? q * l.length : q; return `<g data-k="p${i}"><rect class="lm-plank ${by(i)}" x="${f(ax + 4)}" y="${f(ay + 4)}" width="${f(w - 8)}" height="${f(h - 8)}" rx="4"/>${up ? `<path class="lm-grain" d="M${f(ax + q * 0.4)} ${f(ay + 12)}v${f(h - 24)}M${f(ax + q * 0.62)} ${f(ay + 18)}v${f(h - 38)}"/>` : `<path class="lm-grain" d="M${f(ax + 12)} ${f(ay + q * 0.4)}h${f(w - 24)}M${f(ax + 18)} ${f(ay + q * 0.62)}h${f(w - 38)}"/>`}</g>`; };
      let o = fields(d).map(c => { const [x, y] = at(c), cell = `<rect class="lm-cell${sel.includes(c) && !legal ? ' sel' : ''}" x="${f(x + 1.5)}" y="${f(y + 1.5)}" width="${q - 3}" height="${q - 3}" rx="5"/>`; return v.live && !used.has(c) ? hit('c' + c, x, y, q, q, `Field ${Math.floor(c / d.w) + 1}, ${c % d.w + 1}`, cell) : cell; }).join('');
      for (let i = MOST - 1; i >= laid.length; i--) o += `<g data-k="p${i}"><rect class="lm-plank spare" x="${f(W / 2 - 36 + (i % 2) * 3)}" y="${f(base + 13 - (MOST - 1 - i) * 2.6)}" width="72" height="9" rx="3"/></g>`;
      return o + `<g class="lm-through">${laid.map(plank).join('')}</g>`;
    },
    does(d, s, id, next) { const n = this.moves(d, next).length; return n ? 'lays one and keeps a spare place' : 'lays one too. No place is left for you'; },
    move: () => 'lay a plank',
    words(d, s) { return `A floor ${d.w} fields wide and ${d.h} high${d.hole.length ? ', ' + many(d.hole.length, 'field') + ' missing: ' + d.hole.map(c => `row ${Math.floor(c / d.w) + 1} field ${c % d.w + 1}`).join(', ') : ''}. ${many(s.p.length, 'plank')} laid.`; }
  };

  /* ---------- rows of stones ---------- */
  G.rows = {
    rule: d => `Take as many stones as you like from one row. Who takes the last stone ${d.lose ? 'loses' : 'wins'}.`,
    key: (d, s) => s.r.map((n, i) => s.o[i].length ? n : n).slice().sort((a, b) => a - b).join(),
    moves: (d, s) => s.r.flatMap((n, i) => Array.from({ length: n }, (_, k) => [i + ':' + (k + 1), { r: s.r.map((x, j) => j === i ? x - k - 1 : x), o: s.o.map((x, j) => j === i ? Array(k + 1).fill((s.t || 0) % 2).concat(x) : x), t: (s.t || 0) + 1 }])),
    over: (d, s) => TR.sum(s.r) ? undefined : !!d.lose,
    height: d => d.r * 44 + 24,
    tap(d, s, pick, id) { const [i, j] = id.slice(1).split('.').map(Number); return i + ':' + (s.r[i] - j); },
    big(d, s) { const n = Math.max(...s.r); return s.r.flatMap((x, i) => x === n ? [i + ':' + n] : []); },
    draw(d, s, v) {
      const p = v.pick ? v.pick.split(':').map(Number) : null, mine = [], his = []; let o = '';
      s.r.forEach((n, i) => {
        const y = i * 44 + 21; o += `<line class="lm-thin" x1="4" x2="${W - 4}" y1="${y + 15}" y2="${y + 15}"/>`;
        const x0 = 20 + ((d.x || [])[i] || 0) * 36; for (let j = 0; j < n; j++) { const x = x0 + j * 36, off = p && p[0] === i && j >= n - p[1], st = stone(i + '.' + j, x, y, off ? 'off' : ''); o += v.live ? hit(`s${i}.${j}`, x - 18, y - 21, 36, 43, `Row ${i + 1}: take ${n - j}`, st) : st; }
        s.o[i].forEach((w, k) => (w ? his : mine).push((x, y) => stone(i + '.' + (n + k), x, y, w ? 'rv' : 'yo', 4.6)));
      });
      return o + tray(d.r * 44, mine, his);
    },
    leaves(d, r) { const a = r.filter(Boolean); if (!a.length) return 'none'; if (a.every(x => x === 1)) return a.length === 1 ? 'just one' : num(a.length) + ' single ones'; if (a.length % 2 === 0 && a.slice().sort().every((x, i, l) => x === l[i ^ 1])) return 'equal rows'; return ''; },
    does(d, s, id, next) { const [i, n] = id.split(':').map(Number), l = this.leaves(d, next.r); return l === 'none' ? (n === 1 ? 'takes the last stone' : `takes the last ${num(n)}`) : `takes ${num(n)}${l ? ' and leaves ' + l : ''}`; },
    words: (d, s) => 'Rows of stones: ' + s.r.map((n, i) => `row ${i + 1} has ${many(n, 'stone')}`).join(', ') + '.'
  };

  /* ---------- a stone on a map of arrows ---------- */
  G.track = {
    rule: () => 'Take turns to move the stone along an arrow. Who can’t move loses.',
    key: (d, s) => String(s.at),
    moves: (d, s) => d.a[s.at].map(n => ['n' + n, { at: n, way: s.way.concat(n) }]),
    height: d => Math.max(...d.p.map(p => p[1])) + 24,
    tap: (d, s, pick, id) => id,
    big(d, s) { const m = d.a[s.at].map(n => [n, d.a[n].length]).sort((a, b) => b[1] - a[1]); return m.map(x => 'n' + x[0]); },
    draw(d, s, v) {
      const at = v.pick ? +v.pick.slice(1) : s.at, way = v.pick ? s.way.concat(at) : s.way; let o = '';
      d.a.forEach((l, i) => l.forEach(j => {
        const [x, y] = d.p[i], [X, Y] = d.p[j], n = Math.hypot(X - x, Y - y), ux = (X - x) / n, uy = (Y - y) / n, a = [x + ux * 15, y + uy * 15], b = [X - ux * 16, Y - uy * 16], t = way.findIndex((w, k) => k && way[k - 1] === i && w === j);
        o += `<g class="lm-arrow${t > 0 ? ' on ' + by(t - 1) : ''}"><line x1="${f(a[0])}" y1="${f(a[1])}" x2="${f(b[0] - ux * 5)}" y2="${f(b[1] - uy * 5)}"/><path d="M${f(b[0])} ${f(b[1])}L${f(b[0] - ux * 9 - uy * 5)} ${f(b[1] - uy * 9 + ux * 5)}L${f(b[0] - ux * 9 + uy * 5)} ${f(b[1] - uy * 9 - ux * 5)}Z"/></g>`;
      }));
      d.p.forEach(([x, y], i) => { const c = `<circle class="lm-spot" cx="${x}" cy="${y}" r="13"/>`; o += v.live && d.a[s.at].includes(i) ? hit('n' + i, x - 22, y - 22, 44, 44, 'Point ' + d.name[i], c) : c; });
      const [x, y] = d.p[at];
      return o + `<g class="lm-through">${stone('st', x, y, '', 10.5)}</g>`;
    },
    does(d, s, id, next) { return d.a[next.at].length ? 'steps where every arrow helps it' : 'steps on a dead end. You are stuck'; },
    words: (d, s) => `A map of arrows. The stone lies on ${d.name[s.at]}. ` + d.a.map((l, i) => l.length ? `From ${d.name[i]} to ${l.map(j => d.name[j]).join(', ')}.` : `No arrow leaves ${d.name[i]}.`).join(' ')
  };

  /* ---------- a pawn on a path to the flag ---------- */
  const COL = 6, bend = (i, n, q, turn) => { const r = Math.floor(i / COL), c = i % COL, rows = Math.ceil(n / COL); return [((r + turn) % 2 ? COL - 1 - c : c) * q + q / 2 + 2, (turn & 2 ? r : rows - 1 - r) * (q + 3) + q / 2 + 1]; };
  G.path = {
    rule: d => `Move the pawn ${d.max === 2 ? 'one or two' : 'one to ' + num(d.max)} fields on${d.hole.length ? ', never onto a hole' : ''}. Who reaches the flag wins.`,
    key: (d, s) => String(s.at),
    moves(d, s) { const o = []; for (let k = 1; k <= d.max; k++) { const a = s.at + k; if (a < d.n && !d.hole.includes(a)) o.push(['f' + a, { at: a, way: s.way.concat(a) }]); } return o; },
    over: (d, s) => s.at === d.n - 1 ? false : undefined,
    height: d => Math.ceil(d.n / COL) * 45 + 2,
    tap: (d, s, pick, id) => id,
    big(d, s) { return this.moves(d, s).map(m => m[0]).reverse(); },
    draw(d, s, v) {
      const at = v.pick ? +v.pick.slice(1) : s.at, way = v.pick ? s.way.concat(at) : s.way, P = i => bend(i, d.n, 42, d.turn || 0), can = this.moves(d, s).map(m => +m[0].slice(1)); let o = `<path class="lm-road" d="${Array.from({ length: d.n }, (_, i) => (i ? 'L' : 'M') + P(i).map(f).join(' ')).join('')}"/>`;
      for (let i = 0; i < d.n; i++) { const [x, y] = P(i), hole = d.hole.includes(i), cell = hole ? `<ellipse class="lm-hole" cx="${f(x)}" cy="${f(y)}" rx="14" ry="11"/>` : `<rect class="lm-cell" x="${f(x - 17)}" y="${f(y - 17)}" width="34" height="34" rx="8"/>` + (i === d.n - 1 ? `<path class="lm-flag" d="M${f(x - 7)} ${f(y + 12)}V${f(y - 12)}l17 6l-17 6"/>` : ''); o += v.live && can.includes(i) ? hit('f' + i, x - 21, y - 22, 42, 44, `Move ${i - s.at} on`, cell) : cell; }
      o += trail(way.map(P));
      const [x, y] = P(at);
      return o + `<g class="lm-through">${pawn('pw', x, y, 'ink')}</g>`;
    },
    does(d, s, id, next) { const n = next.at - s.at, left = d.n - 1 - next.at; return left ? `moves ${num(n)}. Now ${many(left, 'field')} ${left === 1 ? 'is' : 'are'} left` : `moves ${num(n)} and has the flag`; },
    words: (d, s) => `A path of fields. The pawn stands ${many(d.n - 1 - s.at, 'field')} before the flag.` + (d.hole.length ? ' There are holes ' + d.hole.filter(h => h > s.at).map(h => num(h - s.at)).join(', ') + ' ahead.' : '')
  };
  const pawn = (k, x, y, cls, hat) => `<g data-k="${k}"><path class="lm-pawn ${cls}" d="M${f(x - 10)} ${f(y + 13)}c0-7 5-8 6-13h8c1 5 6 6 6 13z"/><circle class="lm-pawn ${cls}" cx="${f(x)}" cy="${f(y - 5)}" r="7"/>${hat ? `<path class="lm-pawnhat" d="M${f(x - 10)} ${f(y - 8)}h20M${f(x - 6)} ${f(y - 8)}v-6h12v6z"/>` : ''}</g>`;

  /* ---------- walkers who come towards each other ---------- */
  G.walkers = {
    rule: () => 'Move one of your walkers forward, as far as you like. No jumping. Who can’t move loses.',
    key: (d, s) => s.a.map((a, i) => s.b[i] - a - 1).sort((x, y) => x - y).join(),
    moves(d, s) { const o = [], me = s.t % 2; s.a.forEach((a, i) => { for (let k = 1; k < s.b[i] - a; k++) o.push([i + ':' + (me ? s.b[i] - k : a + k), { a: me ? s.a : s.a.map((x, j) => j === i ? a + k : x), b: me ? s.b.map((x, j) => j === i ? x - k : x) : s.b, t: s.t + 1 }]); }); return o; },
    height: d => d.r * 48 + 2,
    tap: (d, s, pick, id) => id.slice(1).replace('.', ':'),
    big(d, s) { const g = s.a.map((a, i) => s.b[i] - a - 1), m = Math.max(...g); return g.flatMap((x, i) => x === m ? [i + ':' + (s.b[i] - 1)] : []); },
    draw(d, s, v) {
      const p = v.pick ? v.pick.split(':').map(Number) : null; let o = '', top = '';
      for (let i = 0; i < d.r; i++) {
        const y = i * 48 + 24, a = p && p[0] === i ? p[1] : s.a[i];
        for (let c = 0; c < 7; c++) { const x = 20 + c * 36, cell = `<rect class="lm-cell" x="${x - 16}" y="${y - 19}" width="32" height="38" rx="6"/>`; o += v.live && c > s.a[i] && c < s.b[i] ? hit(`w${i}.${c}`, x - 18, y - 22, 36, 44, `Lane ${i + 1}: walk ${c - s.a[i]}`, cell) : cell; }
        if (a !== s.a[i]) o += `<circle class="lm-was" cx="${20 + s.a[i] * 36}" cy="${y}" r="8"/>`;
        top += pawn('a' + i, 20 + a * 36, y, 'yo') + pawn('b' + i, 20 + s.b[i] * 36, y, 'rv', true);
      }
      return o + `<g class="lm-through">${top}</g>`;
    },
    does(d, s, id, next) { const g = next.a.map((a, i) => next.b[i] - a - 1), n = this.gapOf(s, id); return g.every(x => !x) ? 'closes the last gap. You can’t move' : `walks ${num(n)}${g.filter(Boolean).length === 2 && new Set(g.filter(Boolean)).size === 1 ? ' and leaves equal gaps' : '. It can answer every step'}`; },
    gapOf(s, id) { const [i, c] = id.split(':').map(Number); return s.t % 2 ? s.b[i] - c : c - s.a[i]; },
    words: (d, s) => s.a.map((a, i) => `Lane ${i + 1}: ${many(s.b[i] - a - 1, 'free field')} between your walker and the Rival’s.`).join(' ')
  };

  /* ---------- a chocolate bar with a burnt square ---------- */
  G.bar = {
    rule: () => 'Break the bar along a line and eat one part. Who is left with only the burnt square loses.',
    parts: s => [s.bx - s.x, s.X - s.bx, s.by - s.y, s.Y - s.by],
    key(d, s) { const p = this.parts(s); return [p.slice(0, 2).sort().join('+'), p.slice(2).sort().join('+')].sort().join('/'); },
    moves(d, s) {
      const o = [], cut = (id, n) => { const eat = s.eat.slice(), t = s.t % 2; for (let y = s.y; y <= s.Y; y++) for (let x = s.x; x <= s.X; x++) if (x < n.x || x > n.X || y < n.y || y > n.Y) eat.push([x, y, t]); o.push([id, Object.assign({}, s, n, { eat, t: s.t + 1 })]); }, c = s;
      for (let x = s.x + 1; x <= s.X; x++) cut('v' + x, x > s.bx ? { x: c.x, X: x - 1, y: c.y, Y: c.Y } : { x, X: c.X, y: c.y, Y: c.Y });
      for (let y = s.y + 1; y <= s.Y; y++) cut('h' + y, y > s.by ? { x: c.x, X: c.X, y: c.y, Y: y - 1 } : { x: c.x, X: c.X, y, Y: c.Y });
      return o;
    },
    q: d => d.w > 5 && d.h > 1 || d.w > 6 || d.h > 4 ? 36 : 42, height(d) { return 40 + d.h * this.q(d) + 28; },
    tap: (d, s, pick, id) => id,
    big(d, s) { const m = this.moves(d, s).map(([id, n]) => [id, n.eat.length]).sort((a, b) => b[1] - a[1]); return m.map(x => x[0]); },
    draw(d, s, v) {
      const q = this.q(d), side = d.h > 1, x0 = side ? 40 + (216 - d.w * q) / 2 : (W - d.w * q) / 2, y0 = 38, m = v.pick ? this.moves(d, s).find(x => x[0] === v.pick) : null, n = m ? m[1] : s, gone = [[], []]; let o = '';
      for (let y = s.y; y <= s.Y; y++) for (let x = s.x; x <= s.X; x++) {
        const X = x0 + x * q, Y = y0 + y * q, off = x < n.x || x > n.X || y < n.y || y > n.Y, burnt = x === s.bx && y === s.by;
        o += `<g data-k="c${x}.${y}" class="${off ? 'lm-off' : ''}"><rect class="lm-choc${burnt ? ' burnt' : ''}" x="${X + 1}" y="${Y + 1}" width="${q - 2}" height="${q - 2}" rx="4"/>${burnt ? `<path class="lm-smoke" d="M${X + 14} ${Y + 14}l${q - 28} ${q - 28}M${X + q - 14} ${Y + 14}l${28 - q} ${q - 28}"/>` : `<rect class="lm-chocin" x="${X + 8}" y="${Y + 8}" width="${q - 16}" height="${q - 16}" rx="3"/>`}</g>`;
      }
      const knife = (id, x, y, turn) => { const on = v.pick === id; return `<g class="lm-knife${on ? ' on' : ''}" transform="translate(${f(x)} ${f(y)})${turn ? ' rotate(-90)' : ''}"><path d="M-7-10h14v7l-7 9l-7-9z"/></g>`; };
      for (let x = s.x + 1; x <= s.X; x++) { const X = x0 + x * q, id = 'v' + x, on = v.pick === id; if (v.live) o += hit(id, X - q / 2, 0, q, 38, `Break left of column ${x + 1}`, knife(id, X, y0 - 13)); if (on) o += `<line class="lm-cut" x1="${X}" x2="${X}" y1="${y0 + s.y * q - 4}" y2="${y0 + (s.Y + 1) * q + 4}"/>`; }
      if (side) for (let y = s.y + 1; y <= s.Y; y++) { const Y = y0 + y * q, id = 'h' + y, on = v.pick === id; if (v.live) o += hit(id, x0 - 40, Y - q / 2, 38, q, `Break above row ${y + 1}`, knife(id, x0 - 13, Y, true)); if (on) o += `<line class="lm-cut" y1="${Y}" y2="${Y}" x1="${x0 + s.x * q - 4}" x2="${x0 + (s.X + 1) * q + 4}"/>`; }
      for (const [x, y, w] of s.eat) gone[w].push((a, b) => `<g data-k="c${x}.${y}"><rect class="lm-choc" x="${f(a - 4)}" y="${f(b - 4)}" width="8" height="8" rx="1.5"/></g>`);
      return o + tray(y0 + d.h * q + 6, gone[0], gone[1]);
    },
    does(d, s, id, next) { const p = this.parts(next); if (!TR.sum(p)) return 'leaves you only the burnt square'; const n = next.eat.length - s.eat.length; return p[0] === p[1] && p[2] === p[3] ? 'puts the burnt square in the middle' : `eats ${num(n)}. It can answer every break`; },
    words(d, s) { const p = this.parts(s); return `A chocolate bar. Beside the burnt square: ${num(p[0])} left, ${num(p[1])} right, ${num(p[2])} above, ${num(p[3])} below.`; }
  };

  /* ---------- gates in a round wall ---------- */
  G.gates = {
    rule: () => 'Close a gate, but never one beside a closed gate. Who can’t close one loses.',
    free: (d, s) => { const c = new Set(s.c.map(x => x[0])), o = []; for (let i = 0; i < d.n; i++) if (!c.has(i) && !c.has((i + 1) % d.n) && !c.has((i + d.n - 1) % d.n)) o.push(i); return o; },
    /** Lengths of the runs of gates that can still be closed. */
    runs(d, s) { const F = new Set(this.free(d, s)), o = []; if (F.size === d.n) return [d.n]; for (const i of F) if (!F.has((i + d.n - 1) % d.n)) { let n = 0; while (F.has((i + n) % d.n)) n++; o.push(n); } return o.sort((a, b) => a - b); },
    key(d, s) { return (s.c.length ? 'r' : 'o') + this.runs(d, s).join(); },
    moves(d, s) { return this.free(d, s).map(i => ['g' + i, { c: s.c.concat([[i, s.t % 2]]), t: s.t + 1 }]); },
    height: () => 246,
    tap: (d, s, pick, id) => id,
    big(d, s) { const F = this.free(d, s), n = i => [1, d.n - 1].filter(k => F.includes((i + k) % d.n)).length; return F.slice().sort((a, b) => n(b) - n(a)).map(i => 'g' + i); },
    at(d, i) { const a = -Math.PI / 2 + i * 2 * Math.PI / d.n; return [128 + 99 * Math.cos(a), 123 + 99 * Math.sin(a)]; },
    draw(d, s, v) {
      const F = this.free(d, s), p = v.pick ? +v.pick.slice(1) : -1, shut = new Map(s.c); if (p >= 0) shut.set(p, 0); let o = `<circle class="lm-wall" cx="128" cy="123" r="99"/>`;
      for (let i = 0; i < d.n; i++) {
        const [x, y] = this.at(d, i), w = shut.get(i), stuck = w === undefined && (shut.has((i + 1) % d.n) || shut.has((i + d.n - 1) % d.n)), start = d.shut.includes(i);
        const g = `<g class="lm-gate${w !== undefined ? ' shut ' + (start ? '' : w ? 'rv' : 'yo') : ''}${stuck ? ' stuck' : ''}"><path class="arch" d="M${f(x - 16)} ${f(y + 16)}v-19a16 14 0 0 1 32 0v19z"/>${w !== undefined ? `<path class="bars" d="M${f(x - 8)} ${f(y + 16)}v-26M${f(x)} ${f(y + 16)}v-30M${f(x + 8)} ${f(y + 16)}v-26M${f(x - 14)} ${f(y + 2)}h28"/>` : `<path class="in" d="M${f(x - 10)} ${f(y + 16)}v-17a10 9 0 0 1 20 0v17z"/>`}${stuck ? `<path class="no" d="M${f(x - 5)} ${f(y - 1)}l10 10m0-10l-10 10"/>` : ''}</g>`;
        o += v.live && F.includes(i) ? hit('g' + i, x - 22, y - 22, 44, 44, 'Gate ' + (i + 1), g) : g;
      }
      return o;
    },
    does(d, s, id, next) { const r = this.runs(d, next); return !r.length ? 'closes one. None is left for you' : r.length === 2 && r[0] === r[1] ? 'closes one. Both sides are the same now' : 'closes one. It has an answer to the rest'; },
    words(d, s) { return `A round wall with ${num(d.n)} gates. Closed: ${s.c.map(x => x[0] + 1).join(', ') || 'none'}. Can still be closed: ${this.free(d, s).map(x => x + 1).join(', ') || 'none'}.`; }
  };

  /* ---------- a crate that goes into the corner ---------- */
  G.crate = {
    side: d => [d.turn & 1 ? 'right' : 'left', d.turn & 2 ? 'down' : 'up'],
    rule(d) { const [a, b] = this.side(d); return `Push the crate any distance ${a} or ${b}. ${d.hole.length ? 'Walls stop it. The corner wins.' : 'Who gets it into the corner wins.'}`; },
    key: (d, s) => s.x + '.' + s.y,
    moves(d, s) { const o = [], no = (x, y) => d.hole.includes(y * d.w + x); for (let x = s.x - 1; x >= 0 && !no(x, s.y); x--) o.push([x + '.' + s.y, { x, y: s.y, way: s.way.concat([[x, s.y]]) }]); for (let y = s.y - 1; y >= 0 && !no(s.x, y); y--) o.push([s.x + '.' + y, { x: s.x, y, way: s.way.concat([[s.x, y]]) }]); return o; },
    over: (d, s) => s.x + s.y ? undefined : false,
    height: d => d.h * 40 + 2,
    tap: (d, s, pick, id) => id.slice(1),
    big(d, s) { return this.moves(d, s).map(([id, n]) => [id, n.x + n.y]).sort((a, b) => a[1] - b[1]).map(x => x[0]); },
    draw(d, s, v) {
      const q = 40, x0 = (W - d.w * q) / 2, at = v.pick ? v.pick.split('.').map(Number) : [s.x, s.y], X0 = x => x0 + (d.turn & 1 ? d.w - 1 - x : x) * q, Y0 = y => (d.turn & 2 ? d.h - 1 - y : y) * q + 1, C = p => [X0(p[0]) + q / 2, Y0(p[1]) + q / 2], can = new Set(this.moves(d, s).map(m => m[0])), way = v.pick ? s.way.concat([at]) : s.way; let o = '';
      for (let y = 0; y < d.h; y++) for (let x = 0; x < d.w; x++) { const X = X0(x), Y = Y0(y), no = d.hole.includes(y * d.w + x), cell = no ? `<rect class="lm-brickwall" x="${X + 1}" y="${Y + 1}" width="38" height="38" rx="3"/><path class="lm-mortar" d="M${X + 1} ${Y + 14}h38M${X + 1} ${Y + 27}h38M${X + 20} ${Y + 1}v13M${X + 11} ${Y + 14}v13M${X + 29} ${Y + 14}v13M${X + 20} ${Y + 27}v12"/>` : `<rect class="lm-cell" x="${X + 1}" y="${Y + 1}" width="38" height="38" rx="5"/>`; o += v.live && can.has(x + '.' + y) ? hit('c' + x + '.' + y, X, Y, q, q, `${x} across and ${y} down from the corner`, cell) : cell; }
      o += star(...C([0, 0]), 13) + trail(way.map(C));
      const [x, y] = C(at);
      return o + `<g class="lm-through"><g data-k="cr"><rect class="lm-crate" x="${f(x - 14)}" y="${f(y - 14)}" width="28" height="28" rx="3"/><path class="lm-crateline" d="M${f(x - 14)} ${f(y - 7)}h28M${f(x - 14)} ${f(y + 7)}h28M${f(x - 9)} ${f(y + 7)}l18-14"/></g></g>`;
    },
    does(d, s, id, next) { return next.x + next.y === 0 ? 'pushes it into the corner' : next.x === next.y ? 'leaves equal ways to both walls' : 'stops where every push helps it'; },
    words(d, s) { const [a, b] = this.side(d); return `A floor ${d.w} by ${d.h}. The corner is at the ${b === 'up' ? 'top' : 'bottom'} ${a}. The crate stands ${num(s.x)} fields across and ${num(s.y)} fields up or down from it.` + (d.hole.length ? ' Walls: ' + d.hole.map(c => `${c % d.w} across, ${Math.floor(c / d.w)} up or down`).join('; ') + '.' : ''); }
  };

  /* ---------- a wall of bricks with a red one ---------- */
  G.wall = {
    rule: () => 'Take a brick: all above it and to its right fall too. Who has to take the red one loses.',
    key: (d, s) => s.c.join(),
    moves(d, s) { const o = []; s.c.forEach((h, i) => { for (let j = 0; j < h; j++) if (i + j) { const c = s.c.map((x, k) => k >= i ? Math.min(x, j) : x), fall = s.fall.slice(); s.c.forEach((x, k) => { for (let y = c[k]; y < x; y++) fall.push([k, y, s.t % 2]); }); o.push([i + '.' + j, { c, fall, t: s.t + 1 }]); } }); return o; },
    height: d => d.h * 40 + 30,
    tap: (d, s, pick, id) => id.slice(1),
    big(d, s) { return this.moves(d, s).map(([id, n]) => [id, TR.sum(n.c)]).sort((a, b) => a[1] - b[1]).map(x => x[0]); },
    draw(d, s, v) {
      const bw = 50, bh = 40, x0 = (W - d.w * bw) / 2, base = d.h * bh, m = v.pick ? this.moves(d, s).find(x => x[0] === v.pick) : null, n = m ? m[1].c : s.c, gone = [[], []]; let o = `<line class="lm-ground" x1="0" x2="${W}" y1="${base + 1}" y2="${base + 1}"/>`;
      s.c.forEach((h, i) => { for (let j = 0; j < h; j++) { const x = x0 + i * bw, y = base - (j + 1) * bh, red = !(i + j), b = `<g data-k="b${i}.${j}" class="${j >= n[i] ? 'lm-off' : ''}"><rect class="lm-brick${red ? ' red' : ''}" x="${x + 1.5}" y="${y + 1.5}" width="${bw - 3}" height="${bh - 3}" rx="4"/>${red ? `<path class="lm-smoke" d="M${x + 18} ${y + 13}l14 14m0-14l-14 14"/>` : `<path class="lm-brickin" d="M${x + 9} ${y + 11}h12M${x + 26} ${y + 27}h14"/>`}</g>`; o += v.live && !red ? hit(`b${i}.${j}`, x, y, bw, bh, `Column ${i + 1}, brick ${j + 1}`, b) : b; } });
      for (const [x, y, w] of s.fall) gone[w].push((a, b) => `<g data-k="b${x}.${y}"><rect class="lm-brick" x="${f(a - 4)}" y="${f(b - 3)}" width="8" height="6" rx="1"/></g>`);
      return o + tray(base + 5, gone[0], gone[1]);
    },
    does(d, s, id, next) { const c = next.c, n = TR.sum(s.c) - TR.sum(c), top = c[0] - 1, right = c.slice(1).filter(Boolean).length; return n && !top && !right ? 'takes all but the red one' : top === right && c.slice(1).every(x => x < 2) ? 'leaves two equal arms' : `takes ${num(n)}. It has an answer to the rest`; },
    words: (d, s) => `A wall of bricks, the red one bottom left. From left to right the columns have ${s.c.map(num).join(', ')}.`
  };

  /* ---------- cups on shelves: three side by side ---------- */
  G.shelves = {
    rule: () => 'Put a cup on a free place. Who completes three side by side wins.',
    row: (d, s, i) => { const o = Array(d.r[i]).fill(0); for (const c of s.c) if (c[0] === i) o[c[1]] = 1; return o.join(''); },
    key(d, s) { return d.r.map((_, i) => { const a = this.row(d, s, i), b = [...a].reverse().join(''); return a < b ? a : b; }).sort().join(); },
    moves(d, s) { const o = [], u = new Set(s.c.map(c => c[0] + '.' + c[1])); d.r.forEach((n, i) => { for (let j = 0; j < n; j++) if (!u.has(i + '.' + j)) o.push([i + '.' + j, { c: s.c.concat([[i, j, s.t % 2]]), t: s.t + 1 }]); }); return o; },
    over(d, s) { return d.r.some((_, i) => this.row(d, s, i).includes('111')) ? false : undefined; },
    height: d => d.r.length * 54 + 2,
    tap: (d, s, pick, id) => id.slice(1),
    big(d, s) { const u = new Set(s.c.map(c => c[0] + '.' + c[1])), n = id => { const [i, j] = id.split('.').map(Number); return [-1, 1].filter(k => u.has(i + '.' + (j + k))).length * 2 + [-2, 2].filter(k => u.has(i + '.' + (j + k))).length; }; return this.moves(d, s).map(m => m[0]).sort((a, b) => n(b) - n(a)); },
    draw(d, s, v) {
      const p = v.pick ? v.pick.split('.').map(Number) : null, cup = (x, y, cls, k) => `<g data-k="${k}"><path class="lm-cup ${cls}" d="M${f(x - 11)} ${f(y - 10)}h20l-2 20h-16z"/><path class="lm-ear" d="M${f(x + 8)} ${f(y - 6)}c8-1 7 10 0 10"/></g>`; let o = '', top = '';
      d.r.forEach((n, i) => {
        const x0 = (W - n * 36) / 2, y = i * 54 + 26, row = this.row(d, s, i); o += `<path class="lm-shelf" d="M${x0 - 1} ${y + 14}h${n * 36 + 2}v6h-${n * 36 + 2}z"/>`;
        for (let j = 0; j < n; j++) { const x = x0 + j * 36 + 18, free = row[j] === '0', c = `<circle class="lm-place" cx="${x}" cy="${y + 8}" r="3.5"/>`; if (free) o += v.live ? hit(`k${i}.${j}`, x - 18, y - 24, 36, 44, `Shelf ${i + 1}, place ${j + 1}`, c) : c; }
        const at = row.indexOf('111'); if (at >= 0) o += `<rect class="lm-three" x="${x0 + at * 36 + 2}" y="${y - 16}" width="104" height="30" rx="8"/>`;
      });
      s.c.forEach((c, k) => { top += cup((W - d.r[c[0]] * 36) / 2 + c[1] * 36 + 17, c[0] * 54 + 29, k < d.set ? '' : c[2] ? 'rv' : 'yo', 'k' + k); });
      if (p) top += cup((W - d.r[p[0]] * 36) / 2 + p[1] * 36 + 17, p[0] * 54 + 29, 'yo', 'k' + s.c.length);
      return o + `<g class="lm-through">${top}</g>`;
    },
    does(d, s, id, next) { return this.over(d, next) === false ? 'completes three side by side' : 'puts a cup where it helps nobody'; },
    words(d, s) { return d.r.map((_, i) => `Shelf ${i + 1}: ` + [...this.row(d, s, i)].map(x => x === '1' ? 'cup' : 'free').join(', ') + '.').join(' '); }
  };

  /* ---------- a chain with one gold bead ---------- */
  G.chain = {
    rule: d => `Take ${d.max === 2 ? 'one or two' : 'one, two or three'} beads from one end of the chain. Who gets the gold one wins.`,
    key: (d, s) => [d.gold - s.l, s.r - d.gold].sort((a, b) => a - b).join(),
    moves(d, s) { const o = [], n = s.r - s.l + 1, t = s.t % 2, put = (id, l, r) => { const take = s.take.slice(); for (let i = s.l; i <= s.r; i++) if (i < l || i > r) take.push([i, t]); o.push([id, { l, r, take, t: s.t + 1 }]); }; for (let k = 1; k <= Math.min(d.max, n); k++) put('L' + k, s.l + k, s.r); for (let k = 1; k <= Math.min(d.max, n); k++) put('R' + k, s.l, s.r - k); return o; },
    over: (d, s) => s.l > d.gold || s.r < d.gold ? false : undefined,
    way(d) {
      const gap = 37.5, R = 104, arc = Math.PI * R, side = Math.max(0, ((d.n - 1) * gap - arc) / 2), o = [];
      for (let i = 0; i < d.n; i++) { const p = i * gap + (side ? 0 : (arc - (d.n - 1) * gap) / 2); if (p < side) o.push([24, 20 + p]); else if (p > side + arc) o.push([232, 20 + side - (p - side - arc)]); else { const a = Math.PI - (p - side) / R; o.push([128 + R * Math.cos(a), 20 + side + R * Math.sin(a) * 0.98]); } }
      return o;
    },
    height(d) { return Math.max(...this.way(d).map(p => p[1])) + 20 + 26; },
    tap(d, s, pick, id) { const i = +id.slice(1), l = i - s.l + 1, r = s.r - i + 1; return l <= r ? 'L' + l : 'R' + r; },
    big: (d, s) => ['L' + d.max, 'R' + d.max],
    draw(d, s, v) {
      const P = this.way(d), m = v.pick ? this.moves(d, s).find(x => x[0] === v.pick) : null, l = m ? m[1].l : s.l, r = m ? m[1].r : s.r, H = this.height(d), gone = [[], []]; let o = '';
      const bead = (i, x, y, R, off) => `<g data-k="e${i}" class="${off ? 'lm-off' : ''}"><circle class="lm-bead${i === d.gold ? ' gold' : d.tint && d.tint[i] ? ' two' : ''}" cx="${f(x)}" cy="${f(y)}" r="${R}"/>${i === d.gold && R > 6 ? star(x, y, 8) : ''}</g>`;
      if (s.r > s.l) o += `<path class="lm-thread" d="${P.slice(s.l, s.r + 1).map((p, i) => (i ? 'L' : 'M') + p.map(f).join(' ')).join('')}"/>`;
      for (let i = s.l; i <= s.r; i++) { const near = Math.min(i - s.l, s.r - i) < d.max, b = bead(i, P[i][0], P[i][1], 14, i < l || i > r); o += v.live && near ? hit('e' + i, P[i][0] - 18.5, P[i][1] - 18.5, 37, 37, i - s.l <= s.r - i ? `Take ${i - s.l + 1} from the left end` : `Take ${s.r - i + 1} from the right end`, b) : b; }
      for (const [i, w] of s.take) gone[w].push((x, y) => bead(i, x, y, i === d.gold ? 6 : 4.2));
      return o + tray(H - 24, gone[0], gone[1]);
    },
    does(d, s, id, next) { return this.over(d, next) === false ? (+id[1] === 1 ? 'takes the gold one' : `takes ${num(+id[1])}, the gold one too`) : `takes ${num(+id[1])}. Now you uncover the gold one`; },
    words: (d, s) => `A chain of ${num(s.r - s.l + 1)} beads. The gold one has ${num(d.gold - s.l)} to its left and ${num(s.r - d.gold)} to its right.`
  };

  /* ---------- the Rival ---------- */
  const FACE = {
    calm: '<path class="ln" d="M17 33q4.5-3 9 0M34 33q4.5-3 9 0"/><circle class="dot" cx="22" cy="35" r="2.4"/><circle class="dot" cx="38" cy="35" r="2.4"/><path class="ln" d="M24 46h12"/>',
    think: '<path class="ln" d="M17 32q4.5-3 9 0M34 29q4.5-4 9-1"/><circle class="dot" cx="24" cy="34.5" r="2.4"/><circle class="dot" cx="40" cy="34" r="2.4"/><path class="ln" d="M25 47q4-3 9-1"/>',
    won: '<path class="ln" d="M17 34q4.5-5 9 0M34 34q4.5-5 9 0M24 46q7 2 13-3"/>',
    lost: '<path class="ln" d="M16 29l8-2M44 29l-8-2"/><circle class="dot" cx="22" cy="35" r="2.4"/><circle class="dot" cx="38" cy="35" r="2.4"/><ellipse class="ln" cx="30" cy="47" rx="3" ry="3.6"/>'
  };
  const face = mood => `<svg class="lm-face" viewBox="0 0 60 64" aria-hidden="true"><path class="head" d="M12 24v14c0 11 8 17 18 17s18-6 18-17v-14z"/><g${mood === 'lost' ? ' transform="rotate(-11 30 22) translate(0 -4)"' : ''}><path class="hat" d="M15 22v-11q15-7 30 0v11zM6 25q24-7 48 0q-24-3-48 0z"/></g>${FACE[mood]}<path class="tie" d="M30 58l-9-4v8zM30 58l9-4v8z"/></svg>`;
  const corner = (mood, words) => face(mood) + `<p class="lm-bubble${mood === 'won' || mood === 'lost' ? ' talk' : ''}">${words}</p>`;
  const WON = ['“Thank you.”', '“I was hoping for that.”', '“Kind of you.”', '“That is how I like it.”', '“You may start again.”'], LOST = ['“Hm.”', '“Noted.”', '“I blame the hat.”', '“That was my plan too.”', '“I saw it. Too late.”'], NONE = ['“Then may I start?”', '“I would like your seat.”'];
  const quip = (item, list) => list[TR.hash(item.idea + item.seed) % list.length];

  /* ---------- the place ---------- */
  const game = item => G[item.data.g];
  const pic = (item, s, v) => `<svg viewBox="0 0 ${W} ${f(game(item).height(item.data.d))}" width="100%" height="100%" class="lm">${game(item).draw(item.data.d, s, v || {})}</svg>`;
  const steps = (item, moves, mine, words) => {
    const o = []; moves.forEach((m, i) => {
      if (m.t % 2 && moves.length < 6) o.push({ at: 'rival', show: corner('think', game(item).rule(item.data.d)), ok: true, t: 'r' + i });
      const end = i === moves.length - 1, ok = !end || mine; o.push({ at: 'board', show: pic(item, m.s), ok, t: 'm' + i });
      if (end) o.push({ at: 'rival', show: corner(mine ? 'lost' : 'won', words), ok, t: 'm' + i });
    });
    return o;
  };
  const P = TR.place({
    id: 'last', name: 'Last move', version: 1,
    how: 'Make one move by tapping on the board, then tap Play. After that the Rival answers and the game is played to its end.',
    levels: ['Win at once', 'Win next time', 'Leave a lost position', 'Perhaps no move wins', 'A new board', 'A new way to win'],
    ideas: [], script: {}, games: G, all, line, look,
    controls: () => ({
      ask: 'Your move. Tap a stone: it goes, with all to its right.', answer: '0:2', data: { g: 'rows', d: { g: 'rows', r: 1 }, s: { r: [2], o: [[]], t: 0 }, why: 'Two stones lie there and you may take both, so the last one is yours.', good: 'Both are yours, and with them the last stone.' },
      guide: [{ say: 'You play against the Rival. Tap the left stone to take both.', at: 's0.0' }, { say: 'Play makes the move. Then the game is played to its end.', at: 'main' }]
    }),
    start: () => ({ pick: null }),
    plate(item, w, b) {
      const h = game(item).height(item.data.d), k = Math.min(b.w / W, b.h / h, 2);
      return `<div data-at="board" class="lm-board" style="width:${Math.floor(W * k)}px;height:${Math.floor(h * k)}px">${pic(item, item.data.s, { pick: w.pick === 'none' ? null : w.pick, live: true })}</div>`;
    },
    tools: (item, w) => `<div class="lm-tools"><div data-at="rival" class="lm-rival">${corner('calm', game(item).rule(item.data.d))}</div>${item.data.none ? `<button class="key lm-none${w.pick === 'none' ? ' on' : ''}" data-do="none" aria-pressed="${w.pick === 'none'}">No move wins</button>` : ''}</div>`,
    toolsHeight: (item, v) => (v.h < 600 ? 72 : 112) + (item.data.none ? 52 : 0),
    tap(item, w, id) {
      const pick = id === 'none' ? 'none' : game(item).tap(item.data.d, item.data.s, w.pick === 'none' ? null : w.pick, id);
      return { pick: pick === w.pick ? null : pick };
    },
    main: (item, w) => ({ label: 'Play', ready: w.pick === 'none' || game(item).moves(item.data.d, item.data.s).some(m => m[0] === w.pick), final: true }),
    value: (item, w) => w.pick, fill: (item, a) => ({ pick: a }),
    judge(item, a) { const m = all(item.data.d, item.data.s); return { right: a === 'none' ? !m.some(x => x.win) : m.some(x => x.id === a && x.win) }; },
    keys: item => item.data.none ? { n: 'none' } : {},
    run(item, a) {
      const D = item.data, d = D.d, g = game(item), right = this.judge(item, a).right, w = { pick: null };
      if (a === 'none') {
        if (!right) return { end: 'breaks', say: 'There is a move that wins. The Rival sees it.', steps: [{ at: 'rival', show: corner('won', quip(item, NONE)), ok: false, t: 0 }, { at: 'board', ok: false, t: 0 }], work: w };
        const best = all(d, D.s).sort((x, y) => Math.min(6, y.len) - Math.min(6, x.len))[0];
        return { end: 'right', say: 'Right. Even your best move loses.', steps: steps(item, line(d, D.s, best.id), true, quip(item, LOST)).map(s => Object.assign(s, { ok: true })), work: { pick: 'none' } };
      }
      const l = line(d, D.s, a);
      if (right) return { end: 'right', say: D.good, steps: steps(item, l, true, quip(item, LOST)), work: { pick: a } };
      const r = l[1];
      return { end: 'breaks', say: r ? 'The Rival ' + g.does(d, r.from, r.id, r.s).replace(/the Rival/g, 'the Rival') + '.' : 'You took the last one, and that loses.', steps: steps(item, l, false, (d.g === 'rows' || d.g === 'chain') && r && /^([LR]|\d+:)3$/.test(r.id) ? '“I always take three.”' : quip(item, WON)), work: w };
    },
    tell(item) {
      const { d, s } = item.data, a = item.answer === 'none' ? all(d, s).sort((x, y) => Math.min(6, y.len) - Math.min(6, x.len))[0].id : item.answer;
      return { say: this.why(item), steps: steps(item, line(d, s, a), true, quip(item, LOST)).map(x => Object.assign(x, { ok: true })), work: { pick: item.answer } };
    },
    refuted(item, a) { return this.judge(item, a).right ? null : { at: 'board' }; },
    why: item => item.data.why,
    words: (item, w) => game(item).rule(item.data.d) + ' ' + game(item).words(item.data.d, item.data.s) + (w.pick ? w.pick === 'none' ? ' You say that no move wins.' : ' You have chosen a move.' : ''),
    thumb(item, b) { const { d, s } = item.data, m = item.answer === 'none' ? null : game(item).moves(d, s).find(x => x[0] === item.answer); return `<svg viewBox="0 0 ${W} ${f(game(item).height(d))}" width="${b.w}" height="${b.h}" class="lm">${game(item).draw(d, m ? m[1] : s, {})}</svg>`; }
  });
  P.num = num; P.many = many;
})();
