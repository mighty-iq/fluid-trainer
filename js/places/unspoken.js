/* The table: a mat with places, tiles and frames on it, and one sentence that has to become true. It looks impossible until something falls that nobody said.

   The hand, in every puzzle alike: tap a thing, then tap where it goes. Tap it twice and it turns a quarter.
     Where it goes: a free place of the mat · the edge of a tile (the two read as one number then) · the top of a thing · the table beside the mat.
     A thing with a pin stays in its place. A tile has its pin in the middle and still turns round it; a frame has two pins and doesn't.
   The reader sees what a stranger would see from above: faces that are not covered; tiles pushed together are one number; a 1 lying down in front of a number is a minus;
   what lies beside the mat is not on the mat. A 7 on its side is nothing that can be read.

   item.data = {
     w, h      places across and down
     t         tiles: [[face, quarter turns, place (-1: beside the mat), 1: pinned]]    face: a digit (the 1 is a plain bar), '<', '^' an arrow, ' ' nothing on it
     f         frames: [[places across, places down, place of the upper left corner (-1: beside the mat), 1: pinned]]
     g         the goal: { k: its kind, … }, see GOAL below
     on        (tray) the tray: { at: place of its middle, t: [tiles on it, from left to right] }
     who       somebody sits across the table
     why       what had to be dropped
   }
   Things have numbers: the tiles first, then the frames, then the tray.
   An arrangement = { r: quarter turns of every thing, p: [[place, which tile of the group stands there, [[tiles from below to above], …]], …] the groups of tiles that touch,
                      o: [things beside the mat], f: [place of every frame or -1], y: place of the tray (only with a tray) }
   answer = an arrangement      work = { s: arrangement, c: the chosen thing or null, no: true = it can't go there }
   Right is every arrangement that makes the sentence true as it is written. */
(function () {
  'use strict';
  const TR = globalThis.TR, D = it => it.data, range = n => Array.from({ length: n }, (_, i) => i), f1 = x => Math.round(x * 10) / 10, clamp = TR.clamp, esc = TR.esc;
  const NUM = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'], num = n => NUM[n] || String(n), sg = n => n < 0 ? '−' + -n : String(n), an = f => (/^(8|11|18)/.test(f) ? 'an ' : 'a ') + f, cap = s => s[0].toUpperCase() + s.slice(1), list = l => l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' and ' + l[l.length - 1];
  const SIDE = 0.62, SLIT = 0.16, RIM = 0.04, SLIVER = 0.085;      // a tile, the least gap between two groups and to the end of the mat, how much of a tile may lie on the edge of a frame; one place is 1

  /* ---------- the hand ---------- */
  const isTile = (d, k) => k < d.t.length, isTray = (d, k) => k === d.t.length + d.f.length, pinned = (d, k) => isTile(d, k) ? !!d.t[k][3] : !isTray(d, k) && !!d.f[k - d.t.length][3];
  const things = d => d.t.length + d.f.length + (d.on ? 1 : 0), carried = (d, k) => !!d.on && d.on.t.includes(k);
  const clone = s => Object.assign({ r: s.r.slice(), p: s.p.map(([c, a, t]) => [c, a, t.map(x => x.slice())]), o: s.o.slice(), f: s.f.slice() }, s.y === undefined ? {} : { y: s.y });
  const tidy = s => { s.p.sort((a, b) => a[0] - b[0]); return s; };
  const begin = d => tidy(Object.assign({ r: d.t.map(x => x[1]).concat(d.f.map(() => 0), d.on ? [0] : []), p: d.t.flatMap((x, k) => x[2] >= 0 && !carried(d, k) ? [[x[2], 0, [[k]]]] : []), o: d.t.flatMap((x, k) => x[2] < 0 && !carried(d, k) ? [k] : []).concat(d.f.flatMap((x, i) => x[2] < 0 ? [d.t.length + i] : [])), f: d.f.map(x => x[2]) }, d.on ? { y: d.on.at } : {}));
  const groupOf = (s, k) => s.p.find(t => t[2].some(p => p.includes(k))), rowOf = (d, s, y) => s.p.filter(t => Math.floor(t[0] / d.w) === y);
  /** Where a row of groups comes to lie: for every group the middle of its first tile, in places. They make room for each other; what has a pin doesn't move. Null if there is no room. */
  function lie(d, row) {
    const lo = RIM + SIDE / 2 - 0.5, hi = d.w - 0.5 - RIM - SIDE / 2, long = row.map(t => (t[2].length - 1) * SIDE), fix = row.map(t => t[2].some(p => p.some(k => pinned(d, k)))), x = row.map(([c, a]) => c % d.w - a * SIDE), gap = SIDE + SLIT;
    for (let i = 0; i < x.length; i++) if (!fix[i]) x[i] = Math.max(x[i], i ? x[i - 1] + long[i - 1] + gap : lo);
    for (let i = x.length - 1; i >= 0; i--) if (!fix[i]) x[i] = Math.min(x[i], (i < x.length - 1 ? x[i + 1] - gap : hi) - long[i]);
    return x.every((v, i) => v > lo - 1e-6 && v + long[i] < hi + 1e-6 && (!i || v > x[i - 1] + long[i - 1] + gap - 1e-6)) ? x : null;
  }
  const fits = (d, s) => range(d.h).every(y => { const row = rowOf(d, s, y); return !row.length || lie(d, row); });
  const sizeOf = (d, s, i) => { const [a, b] = d.f[i]; return s.r[d.t.length + i] & 1 ? [b, a] : [a, b]; };
  /** A frame stays on the mat with all of it. */
  const corner = (d, s, i, c) => { const [a, b] = sizeOf(d, s, i); return Math.min(d.h - b, Math.floor(c / d.w)) * d.w + Math.min(d.w - a, c % d.w); };
  /** Takes thing k away. If it stood in the middle of a group, the two ends go to the nearest free places of their row. */
  function lift(d, s, k) {
    const i = s.o.indexOf(k); if (i >= 0) return void s.o.splice(i, 1); if (!isTile(d, k)) return void (s.f[k - d.t.length] = -1);
    const t = groupOf(s, k), [c, a, l] = t, j = l.findIndex(p => p.includes(k)); if (l[j].length > 1) return void l[j].splice(l[j].indexOf(k), 1);
    const y = Math.floor(c / d.w), row = rowOf(d, s, y), x = (lie(d, row) || row.map(q => q[0] % d.w - q[1] * SIDE))[row.indexOf(t)]; s.p.splice(s.p.indexOf(t), 1);
    const near = (at, no) => range(d.w).filter(q => q !== no && !s.p.some(z => z[0] === y * d.w + q)).sort((p, q) => Math.abs(p - at) - Math.abs(q - at) || p - q)[0], left = l.slice(0, j), right = l.slice(j + 1), add = (q, b, part) => s.p.push([y * d.w + q, b, part]);
    const lc = !left.length ? null : a < j ? c % d.w : near(x + (j - 1) * SIDE, a > j ? c % d.w : null), rc = !right.length ? null : a > j ? c % d.w : near(x + (j + 1) * SIDE, lc);
    if (left.length && right.length && (lc === undefined || rc === undefined || lc >= rc)) { l.splice(j, 1); s.p.push([c, Math.min(a > j ? a - 1 : a, l.length - 1), l]); return; }
    if (left.length) add(lc, a < j ? a : left.length - 1, left); if (right.length) add(rc, a > j ? a - j - 1 : 0, right);
  }
  /** The hand sets thing k down. where: 'p' and a place · 'r' or 'l' and the tile whose right or left edge it goes to · 'i' and the thing it goes on · 'm'. Null if there is no room for it. */
  function put(d, was, k, where, v) {
    const s = clone(was), frame = !isTile(d, k), i = k - d.t.length;
    if (isTray(d, k)) { if (where === 'm') return null; const c = where === 'p' ? v : middleOf(d, s, v); s.y = c === null ? s.y : seat(d, s, c); return s; }
    if (frame) { const c = where === 'p' ? v : where === 'm' ? -1 : middleOf(d, s, v); if (c === null) return null; if (s.o.includes(k)) s.o.splice(s.o.indexOf(k), 1); if (c < 0) { s.f[i] = -1; s.o.push(k); } else s.f[i] = corner(d, s, i, c); return s; }
    lift(d, s, k); if (where === 'm') s.o.push(k);
    else if (where === 'p') { if (s.p.some(t => t[0] === v)) return null; s.p.push([v, 0, [[k]]]); }
    else { const t = groupOf(s, v); if (!t) return null; const j = t[2].findIndex(p => p.includes(v)); if (where === 'i') t[2][j].push(k); else if (where === 'r') t[2].splice(j + 1, 0, [k]), t[1] = t[1] > j ? t[1] + 1 : t[1]; else t[2].splice(j, 0, [k]), t[1] = t[1] >= j ? t[1] + 1 : t[1]; }
    tidy(s); return fits(d, s) ? s : null;
  }
  /** The place on which a thing lies, or null beside the mat. */
  const middleOf = (d, s, k) => { if (!isTile(d, k)) return isTray(d, k) ? s.y : s.f[k - d.t.length] < 0 ? null : s.f[k - d.t.length]; const t = groupOf(s, k); return t ? t[0] : null; };
  /** The tray is as long as its tiles and a grip at each end; it stays on the mat. */
  const reach = d => d.on ? (d.on.t.length * SIDE + 0.9) / 2 : 0;
  const seat = (d, s, c) => { const n = Math.ceil(reach(d) - 0.5 - 0.1), flat = !(s.r[things(d) - 1] & 1), x = c % d.w, y = Math.floor(c / d.w); return flat ? y * d.w + clamp(x, n, d.w - 1 - n) : clamp(y, n, d.h - 1 - n) * d.w + x; };
  function turn(d, was, k) { if (!isTile(d, k) && pinned(d, k)) return null; const s = clone(was); s.r[k] = (s.r[k] + 1) & 3; if (isTray(d, k)) s.y = seat(d, s, s.y); else if (!isTile(d, k) && s.f[k - d.t.length] >= 0) s.f[k - d.t.length] = corner(d, s, k - d.t.length, s.f[k - d.t.length]); return s; }

  /** Frames lie a little inside the borders of their places; a smaller or a later one a little more, so that two of them never run on one line. */
  const inset = (d, i) => { const a = d.f.map(x => x[0] * x[1]), n = a.filter((x, j) => x > a[i] || (x === a[i] && j < i)).length; return 0.045 + 0.05 * Math.min(n, 2); };

  /* ---------- the reader ---------- */
  const HEAD = { 0: '0', 1: '1', 2: '2', 5: '5', 6: '9', 8: '8', 9: '6' };
  /** What a face says as it lies: a digit, '−', '<', '>', where an arrow points (u r d l), ' ', or null where nobody can read it. */
  function says(f, q) { q &= 3; return f === '1' ? q & 1 ? '−' : '1' : f === '<' ? q & 1 ? null : q ? '>' : '<' : f === '^' ? 'urdl'[q] : f === ' ' ? ' ' : q & 1 ? null : q ? HEAD[f] || null : f; }
  /** The table as it lies: { at: for every tile { x, y, up: it can be seen, m: how many lie under it, n: how many are in the pile } or null beside the mat, rows: [[[tiles that can be seen, from left to right], …], …], fr: for every frame { x, y, X, Y } or null } */
  function see(d, s, over) {
    const at = d.t.map(() => null), rows = range(d.h).map(y => { const row = rowOf(d, s, y), x = lie(d, row) || row.map(q => q[0] % d.w - q[1] * SIDE); return row.map((t, i) => t[2].map((p, j) => { p.forEach((k, m) => { at[k] = { x: x[i] + j * SIDE, y, up: m === p.length - 1, m, n: p.length }; }); return p[p.length - 1]; })); });
    if (d.on) { const q = s.r[things(d) - 1], n = d.on.t.length, X = s.y % d.w, Y = Math.floor(s.y / d.w); d.on.t.forEach((k, j) => { const z = (j - (n - 1) / 2) * SIDE * (q > 1 ? -1 : 1); at[k] = { x: X + (q & 1 ? 0 : z), y: Y + (q & 1 ? z : 0), up: true, m: 0, n: 1 }; }); if (!(q & 1)) rows[Y].push(q ? d.on.t.slice().reverse() : d.on.t.slice()); }
    if (over) { rows.reverse(); for (const row of rows) { row.reverse(); for (const g of row) g.reverse(); } }
    return { at, rows, fr: s.f.map((c, i) => { if (c < 0) return null; const [a, b] = sizeOf(d, s, i), z = inset(d, i), x = c % d.w - 0.5 + z, y = Math.floor(c / d.w) - 0.5 + z; return { x, y, X: x + a - 2 * z, Y: y + b - 2 * z }; }) };
  }
  const turnOf = (d, s, k) => s.r[k] + (carried(d, k) ? s.r[things(d) - 1] : 0), sayOf = (d, s, k, over) => says(d.t[k][0], turnOf(d, s, k) + (over ? 2 : 0)), out = (b, p) => Math.max(b.x - p.x, p.x - b.X, b.y - p.y, p.y - b.Y) + SIDE / 2, inside = (b, p) => !!b && !!p && out(b, p) < SLIVER, cut = (b, p) => !!b && !!p && !inside(b, p) && out(b, p) < SIDE - SLIVER;
  /** Every row as words: { n: a number, ids } · { op: '−' '<' '>', ids } · { is: ' ' or an arrow, ids } · { bad: why nobody can read it, ids }. Tiles that touch are one number. */
  function words1(d, s, V, over) {
    return V.rows.map(row => { const l = [];
      for (const g of row) { let open = null; for (const k of g) { const c = sayOf(d, s, k, over); if (c !== null && /\d/.test(c)) { if (open) { open.t += c; open.n = +open.t; open.ids.push(k); } else l.push(open = { t: c, n: +c, ids: [k] }); continue; } open = null; l.push(c === null ? { bad: lying(d, s, k, over), ids: [k] } : /[−<>]/.test(c) ? { op: c, ids: [k] } : { is: c, ids: [k] }); } }
      const num1 = i => l[i] && l[i].n !== undefined, bad1 = i => l[i] && l[i].bad;
      return l.map((x, i) => !x.op || (num1(i + 1) && (x.op === '−' || num1(i - 1))) || bad1(i - 1) || bad1(i + 1) ? x : { bad: x.op === '−' ? 'The 1 lies down there, and no number comes after it.' : 'The sign needs a number on each side.', ids: x.ids }); });
  }
  const lying = (d, s, k, over) => { const f = d.t[k][0], q = turnOf(d, s, k) + (over ? 2 : 0); return f === '<' ? 'The sign points up or down. That says nothing.' : `The ${f} ${q & 1 ? 'lies on its side' : 'stands on its head'}. Nobody can read that.`; };
  /** What the mat shows in all: { parts: [{ t: text, ids }], sum, bad }. ok: only these tiles count. */
  function total(d, s, V, ok, over) {
    const o = { parts: [], sum: 0, bad: null };
    for (const row of words1(d, s, V, over)) for (let i = 0; i < row.length && !o.bad; i++) {
      const x = row[i], here = !ok || x.ids.every(ok); if (ok && !here) { if (x.ids.some(ok)) o.bad = { bad: `The edge of the frame cuts through ${x.t || 'it'}.`, ids: x.ids }; continue; }
      if (x.bad) { o.bad = x; break; } if (x.op === '−') continue; if (x.n === undefined) continue;
      const minus = i > 0 && row[i - 1].op === '−' && (!ok || row[i - 1].ids.every(ok)); o.sum += minus ? -x.n : x.n; o.parts.push({ t: (minus ? o.parts.length ? ' − ' : '−' : o.parts.length ? ', ' : '') + x.t, ids: (minus ? row[i - 1].ids : []).concat(x.ids) });
    }
    return o;
  }
  /** Is this tile in the frame? */
  const held = (d, s, V, i) => d.t.map((_, k) => k).filter(k => inside(V.fr[i], V.at[k]));

  /* ---------- the goals: what the reader looks at, one after the other, and what it says at the end ----------
     Each one: (d, s, g, V, see) → { right, say }. see(ids, text) = it looks at these things and says so far; the last look before a "no" is where the goal is still open. */
  const row1 = d => (d.f.length === 2 && d.f[0][0] * d.f[0][1] !== d.f[1][0] * d.f[1][1]) ? ['the big frame', 'the small frame'] : null;
  const allThere = (d, s) => d.t.findIndex((_, k) => s.o.includes(k));
  /** Do these tiles lie in one straight row, evenly and side by side? */
  const straight = l => { const p = l.slice().sort((a, b) => a.x - b.x || a.y - b.y), dx = p[1].x - p[0].x, dy = p[1].y - p[0].y; return Math.max(Math.abs(dx), Math.abs(dy)) < 1.3 && p.every((q, i) => !i || (Math.abs(q.x - p[i - 1].x - dx) < 0.13 && Math.abs(q.y - p[i - 1].y - dy) < 0.13)); };
  const GOAL = {
    /* n: all that can be seen on the mat, added up */
    sum(d, s, g, V, look) {
      const o = total(d, s, V); let t = ''; for (const p of o.parts) look(p.ids, t += p.t); if (o.bad) { look(o.bad.ids, '?'); return { say: o.bad.bad }; } if (!o.parts.length) return { say: 'There is no number on the mat.' };
      const right = o.sum === g.n; look(o.parts.flatMap(p => p.ids), `${t.replace(/, /g, ' + ')} = ${sg(o.sum)}`); return { right, say: o.sum < 0 ? `${t}: that is less than nothing.` : `${t}: ${o.sum} in all${right ? '' : `, not ${g.n}`}.` };
    },
    /* every tile shows the same number */
    same(d, s, g, V, look) {
      const up = d.t.map((_, k) => k).filter(k => V.at[k] && V.at[k].up), l = up.map(k => sayOf(d, s, k)); if (up.length < d.t.length) { look(up, up.length ? 'only one' : '…'); return { say: up.length ? V.at.every(p => p) ? 'One tile is covered.' : 'Only one tile lies on the mat.' : 'No tile lies on the mat.' }; }
      let bad = null; up.forEach((k, i) => { if (bad === null) { look([k], l.slice(0, i + 1).map(x => x || '?').join(', ')); if (!/\d/.test(l[i] || '')) bad = k; } }); if (bad !== null) return { say: sayOf(d, s, bad) ? 'The 1 lies down there and shows no number.' : lying(d, s, bad) };
      const right = new Set(l).size === 1; return { right, say: right ? `${l.join(' and ')}: the same number.` : `${l.join(' and ')}: not the same number.` };
    },
    /* n: all tiles in one number, and no bigger one can be built */
    big(d, s, g, V, look) {
      const w = words1(d, s, V).flat(), off = allThere(d, s), t = w.map(x => x.t || x.op || '?').join(', '); for (const x of w) look(x.ids, x.t || '?'); const b = w.find(x => x.n === undefined); if (b) return { say: b.bad || 'There is a line in it.' };
      if (off >= 0) return { say: s.o.length > 1 ? `${cap(num(s.o.length))} tiles lie beside the mat.` : 'One tile lies beside the mat.' }; if (V.at.some(p => !p.up)) return { say: `One tile lies on another: ${t}.` }; if (w.length > 1) return { say: `${t}: ${num(w.length)} numbers. Tiles that touch are one number.` };
      const right = w[0].n === g.n; if (!right) { const G = String(g.n), j = [...w[0].t].findIndex((c, i) => c !== G[i]); look([w[0].ids[j]], w[0].t); } return { right, say: right ? `${w[0].t}. No bigger one can be built.` : `${w[0].t}. A bigger number can be built.` };
    },
    /* odd, even, over or under: the number in the frame */
    framed(d, s, g, V, look) {
      const w = words1(d, s, V).flat().filter(x => x.ids.some(k => inside(V.fr[0], V.at[k]))), F = [d.t.length]; look(F, 'the frame'); if (!w.length || w.every(x => x.is === ' ')) return { say: 'No number lies in the frame.' }; if (w.length > 1) { look(w.flatMap(x => x.ids), w.map(x => x.t || '?').join(', ')); return { say: 'More than one number lies in the frame.' }; }
      const x = w[0]; look(x.ids, x.t || '?'); if (x.n === undefined) return { say: x.bad || 'No number lies in the frame.' }; if (!x.ids.every(k => inside(V.fr[0], V.at[k]))) return { say: `The edge of the frame cuts through ${x.t}.` };
      const odd = x.n % 2 === 1, is = odd ? 'odd' : 'even', right = g.odd ? odd : g.even ? !odd : g.over !== undefined ? x.n > g.over : x.n < g.under; return { right, say: g.odd || g.even ? `${x.n} in the frame. That is ${is}${right ? '' : `, not ${odd ? 'even' : 'odd'}`}.` : `${x.n} in the frame. That is ${right ? '' : 'not '}${g.over !== undefined ? 'more than ' + g.over : 'less than ' + g.under}.` };
    },
    /* no tile in a frame */
    bare(d, s, g, V, look) { for (const i of range(d.f.length)) { const l = held(d, s, V, i); look([d.t.length + i], l.length ? 'a tile' : 'empty'); if (l.length) return { say: 'A tile still lies in this frame.' }; } return { right: true, say: 'No tile lies in a frame.' }; },
    /* l: only these faces can be seen, and every tile is on the mat */
    seen(d, s, g, V, look) {
      const off = allThere(d, s), up = d.t.map((_, k) => k).filter(k => V.at[k] && V.at[k].up), l = up.map(k => d.t[k][0]), want = g.l.slice(); for (const k of up) { const i = want.indexOf(d.t[k][0]); look([k], d.t[k][0]); if (i < 0) return { say: `${cap(an(d.t[k][0]))} can still be seen.` }; want.splice(i, 1); }
      if (off >= 0) { look([off], 'beside the mat'); return { say: 'A tile lies beside the mat. Every tile has to stay on it.' }; } if (want.length) return { say: `The ${want[0]} can’t be seen.` }; return { right: true, say: `Only the ${l.join(' and the ')} can be seen. No tile is missing.` };
    },
    /* n: so many tiles in every frame. A pile counts as its tiles */
    hold(d, s, g, V, look) {
      const one = d.f.length === 1; let bad = null; for (const i of range(d.f.length)) if (!bad) { const n = V.fr[i] ? held(d, s, V, i).length : 0; look([d.t.length + i], num(n)); if (n !== g.n) bad = V.fr[i] ? `${one ? 'The' : 'This'} frame holds ${n ? num(n) : 'no'} tile${n === 1 ? '' : 's'}, not ${num(g.n)}.` : 'This frame lies beside the mat and holds nothing.'; }
      return bad ? { say: bad } : { right: true, say: `${cap(num(g.n))} tiles in ${one ? 'the' : 'every'} frame.` };
    },
    /* n: "Three in the frame." So many tiles, or numbers that make it */
    count(d, s, g, V, look) {
      const l = held(d, s, V, 0), o = total(d, s, V, k => l.includes(k)), F = d.t.length; if (!l.length) { look([F], '0'); return { say: 'Nothing lies in the frame.' }; } l.forEach((k, i) => look([k], String(i + 1))); const right = l.length === g.n || (!o.bad && o.parts.length > 0 && (o.sum === g.n || o.parts.some(p => p.t.replace(/\D/g, '') === String(g.n)))), t = o.parts.map(p => p.t).join('');
      return { right, say: right && l.length === g.n ? `${cap(range(g.n).map(i => num(i + 1)).join(', '))}: ${num(g.n)} tiles in the frame.` : right ? `${t}: that makes ${g.n}.` : `${t || cap(num(l.length)) + (l.length === 1 ? ' tile' : ' tiles')} in the frame. That is not ${num(g.n)}.` };
    },
    /* one row that rises (or falls) from left to right, with every tile in it */
    rise(d, s, g, V, look) {
      const off = allThere(d, s), W = words1(d, s, V).filter(r => r.length), w = W.flat(), v = g.down ? -1 : 1; if (off >= 0) { look([off], 'beside the mat'); return { say: 'A tile lies beside the mat.' }; } if (V.at.some(p => p && !p.up)) { look([V.at.findIndex(p => p && !p.up)], '?'); return { say: 'One tile is covered.' }; } let t = '';
      for (let i = 0; i < w.length; i++) { look(w[i].ids, t += (i ? ', ' : '') + (w[i].t || '?')); if (w[i].n === undefined) return { say: w[i].bad || 'That is no number.' }; if (W.length === 1 && i && (w[i].n - w[i - 1].n) * v <= 0) return { say: w[i].n === w[i - 1].n ? `${w[i - 1].t}, ${w[i].t}: the same twice.` : `First ${w[i - 1].t}, then ${w[i].t}: there it ${g.down ? 'rises' : 'falls'}.` }; }
      if (W.length > 1) return { say: 'The tiles don’t lie in one row.' }; return { right: w.length > 1, say: `${t}: it ${g.down ? 'falls' : 'rises'} all the way.` };
    },
    /* n rows, and each adds up to s; or n rows of `len` tiles. Across, down or slanting */
    rows(d, s, g, V, look) {
      const P = V.at.map((p, k) => p && p.up ? Object.assign({ k }, p) : null).filter(Boolean);
      if (g.len) { const L = threes(P, g.len); L.slice(0, g.n).forEach((l, i) => look(l.map(p => p.k), num(i + 1))); if (L.length >= g.n) return { right: true, say: `${cap(num(g.n))} rows of exactly ${num(g.len)}. ${cap(num(twice(L.slice(0, g.n))))} tile${twice(L.slice(0, g.n)) === 1 ? ' counts' : 's count'} more than once.` }; if (!L.length) look(P.slice(0, 1).map(p => p.k), 'none'); const four = P.some(p => [[1, 0], [0, 1], [1, 1], [1, -1]].some(([a, b]) => range(g.len + 1).every(i => P.some(q => Math.abs(q.x - p.x - a * i) < 0.2 && Math.abs(q.y - p.y - b * i) < 0.2)))); return { say: four ? `Four in a row are no row of three. ${L.length ? `Only ${num(L.length)} row${L.length > 1 ? 's' : ''} so far.` : 'No row so far.'}` : `${L.length ? `Only ${num(L.length)} row${L.length > 1 ? 's' : ''} of exactly ${num(g.len)} so far.` : `No row of exactly ${num(g.len)} yet.`}` }; }
      const off = V.at.findIndex(p => !p), under = V.at.findIndex(p => p && !p.up); if (off >= 0) { look([off], 'beside the mat'); return { say: `The ${d.t[off][0]} lies beside the mat.` }; } if (under >= 0) { look([under], '?'); return { say: 'One tile is covered.' }; }
      const U = units(d, s, V), all = lanes(d, U), good = all.filter(l => TR.sum(l.map(u => u.n)) === g.s), ids = q => new Set(q.flat().flatMap(u => u.ids)), ways = subsets(good, g.n).find(q => ids(q).size === P.length), some = !ways && subsets(good, g.n)[0], t = l => l.map(u => u.t).join(' + ');
      if (U.bad) { look(U.bad.ids, '?'); return { say: U.bad.bad }; } if (ways) { ways.forEach(l => look(l.flatMap(u => u.ids), `${t(l)} = ${g.s}`)); const two = ways.flat().find((u, i, z) => z.indexOf(u) !== i); return { right: true, say: `${ways.map(l => l.map(u => u.t).join(', ')).join(' and ')}: each makes ${g.s}.${two ? '' : ''}` }; }
      if (some) { some.forEach(l => look(l.flatMap(u => u.ids), `${t(l)} = ${g.s}`)); const alone = P.find(p => !ids(some).has(p.k)); look([alone.k], 'in no row'); return { say: `Two rows make ${g.s}, but the ${sayOf(d, s, alone.k)} stands in neither of them.` }; }
      if (good.length) { look(good[0].flatMap(u => u.ids), `${t(good[0])} = ${g.s}`); const rest = all.filter(l => l !== good[0] && !l.every(u => good[0].includes(u))).sort((a, b) => b.length - a.length)[0], sum = rest && TR.sum(rest.map(u => u.n)); if (rest) look(rest.flatMap(u => u.ids), `${t(rest)} = ${sum}`); return { say: rest ? `One row makes ${g.s}. The other one makes ${sum}.` : `One row makes ${g.s}. There is no other row.` }; }
      const l = all.filter(x => x.length > 1).sort((a, b) => b.length - a.length)[0]; if (l) look(l.flatMap(u => u.ids), `${t(l)} = ${TR.sum(l.map(u => u.n))}`); else look(P.slice(0, 1).map(p => p.k), '…'); return { say: l ? `This row makes ${TR.sum(l.map(u => u.n))}, not ${g.s}.` : 'There is no row yet.' };
    },
    /* the free tiles in one straight row, and nothing on anything */
    line(d, s, g, V, look) {
      const l = d.t.map((_, k) => k).filter(k => !d.t[k][3]), off = l.find(k => !V.at[k]), on = V.at.findIndex(p => p && p.m > 0), T = l.map(k => d.t[k][0]); if (off !== undefined) { look([off], 'beside the mat'); return { say: `The ${d.t[off][0]} lies beside the mat.` }; } if (on >= 0) { look([on], 'on a tile'); return { say: 'One tile lies on another.' }; }
      look(l, T.join(', ')); const right = straight(l.map(k => V.at[k])); return { right, say: right ? `${T.join(', ')} in one straight row.` : `${list(T)} don’t lie in one straight row.` };
    },
    /* numbers with signs between them, and every sign is right; in several rows, if there are several */
    truth(d, s, g, V, look) {
      const W = words1(d, s, V).filter(r => r.length), w = W.flat(), full = d.t.filter(x => x[0] === '<').length; for (const x of w) if (x.bad) { look(x.ids, '?'); return { say: x.bad }; } const ok = W.every(l => l.length > 2 && l.length % 2 === 1 && l.every((x, i) => i % 2 ? /[<>]/.test(x.op || '') : x.n !== undefined)) && w.filter(x => x.op).length === full; if (!w.length || !ok || allThere(d, s) >= 0 || V.at.some(p => !p.up)) { look(w.length ? w[0].ids : [], '?'); return { say: 'There is no whole sentence on the mat any more.' }; }
      for (const l of W) { let so = l[0].t; look(l[0].ids, so); for (let i = 1; i < l.length; i += 2) { const a = l[i - 1].n, b = l[i + 1].n; so += ` ${l[i].op} ${l[i + 1].t}`; look(l[i].ids.concat(l[i + 1].ids), so); if (!(l[i].op === '<' ? a < b : a > b)) return { say: `${a} ${l[i].op} ${b}. That is not true.` }; } } return { right: true, say: `${W.map(l => l.map(x => x.t || x.op).join(' ')).join(' and ')}. That is true.` };
    },
    /* s: the first frame makes s[0], the second one s[1], and every tile lies in a frame */
    two(d, s, g, V, look) {
      const own = [0, 1].map(i => held(d, s, V, i)), N = row1(d).map(cap); for (const i of [0, 1]) { const o = total(d, s, V, k => own[i].includes(k)), x = o.parts.map(p => p.t).join('').replace(/, /g, ' + '); if (o.bad) { look(o.bad.ids, '?'); return { say: o.bad.bad }; } look([d.t.length + i].concat(own[i]), own[i].length ? `${x} = ${sg(o.sum)}` : 'nothing'); if (o.sum !== g.s[i]) return { say: own[i].length ? `${N[i]} makes ${sg(o.sum)}, not ${g.s[i]}.` : `Nothing lies in ${N[i].toLowerCase()}.` }; }
      const out = d.t.findIndex((_, k) => !own[0].includes(k) && !own[1].includes(k)); if (out >= 0) { look([out], 'in no frame'); return { say: V.at[out] ? `The ${sayOf(d, s, out) || d.t[out][0]} lies in no frame.` : 'A tile lies beside the mat, in no frame.' }; } const both = own[0].filter(k => own[1].includes(k)); return { right: true, say: `${g.s[0]} and ${g.s[1]}.${both.length === 1 ? ` The ${sayOf(d, s, both[0]) || d.t[both[0]][0]} counts in both.` : ''}` };
    },
    /* the first puzzle of all: only the first tile and the arrow lie on the mat, and the arrow points at the tile */
    lone(d, s, g, V, look) {
      const a = V.at[0], b = V.at[1], more = d.t.findIndex((_, k) => k > 1 && V.at[k]), [dx, dy] = [[0, -1], [1, 0], [0, 1], [-1, 0]][s.r[1] & 3]; if (more >= 0) { look([more], d.t[more][0]); return { say: `The ${d.t[more][0]} still lies on the mat.` }; } if (!a || !b) { look([a ? 1 : 0], 'beside the mat'); return { say: `The ${a ? 'arrow' : d.t[0][0]} lies beside the mat.` }; }
      look([0], d.t[0][0]); look([1], '…'); const right = a.up && b.up && Math.abs(a.x - b.x - dx) < 0.45 && Math.abs(a.y - b.y - dy) < 0.1; return { right, say: right ? `The arrow points at the ${d.t[0][0]}, and nothing else is on the mat.` : `The arrow doesn’t point at the ${d.t[0][0]}.` };
    },
    /* n: one number of two (len) tiles on the mat, and the rest beside it; nothing nearer to n can be made (best: how far away that is) */
    near(d, s, g, V, look) {
      const w = words1(d, s, V).flat(), under = V.at.findIndex(p => p && !p.up), t = w.map(x => x.t || x.op || '?').join(', '); if (!w.length) return { say: 'Nothing lies on the mat.' }; if (under >= 0) { look([under], '?'); return { say: 'One tile is covered. The rest goes beside the mat.' }; } for (const x of w) look(x.ids, x.t || '?'); const b = w.find(x => x.n === undefined); if (b) return { say: b.bad || 'That is no number.' };
      if (w.length > 1) return { say: `${t}: ${num(w.length)} numbers. Tiles that touch are one number.` }; if (w[0].ids.length !== g.len) return { say: `${t} is a number of ${num(w[0].ids.length)} tile${w[0].ids.length === 1 ? '' : 's'}, not of ${num(g.len)}.` }; const off = Math.abs(w[0].n - g.n), right = off === g.best; return { right, say: `${t} is ${off} away from ${g.n}. ${right ? 'Nothing gets nearer.' : 'Another number gets nearer.'}` };
    },
    /* s: what can be seen in every frame adds up to this, and every tile lies in a frame. left: the rest lies beside the mat */
    each(d, s, g, V, look) {
      const F = range(d.f.length), own = F.map(i => held(d, s, V, i)); let t = '';
      for (const i of F) { const o = total(d, s, V, k => own[i].includes(k)), x = o.parts.map(p => p.t).join('').replace(/, /g, ' + '); if (o.bad) { look(o.bad.ids, '?'); return { say: o.bad.bad }; } look([d.t.length + i].concat(own[i]), own[i].length ? `${x} = ${sg(o.sum)}` : 'nothing'); if (o.sum !== g.s) return { say: own[i].length ? `This frame makes ${sg(o.sum)}, not ${g.s}.` : 'Nothing lies in this frame.' }; }
      const out = d.t.findIndex((_, k) => !own.some(l => l.includes(k)) && (V.at[k] || !g.left)); if (out >= 0) { look([out], 'in no frame'); return { say: V.at[out] ? `The ${sayOf(d, s, out) || d.t[out][0]} lies in no frame.` : 'A tile lies beside the mat, in no frame.' }; }
      const n = own.flat().length - new Set(own.flat()).size, one = own.flat().find((k, i, l) => l.indexOf(k) !== i); return { right: true, say: `${g.s} in every frame.${n === 1 ? ` The ${sayOf(d, s, one)} counts for two.` : ''}` };
    },
    /* n: the big frame (the first one) holds n times as many tiles as the small one, and every tile lies in a frame */
    times(d, s, g, V, look) {
      const a = held(d, s, V, 0), b = held(d, s, V, 1), T = d.t.length; look([T].concat(a), num(a.length)); look([T + 1].concat(b), `${num(a.length)} and ${num(b.length)}`); const m = n => n ? num(n) : 'none', t = `${cap(m(a.length))} in the big frame, ${m(b.length)} in the small one`; if (a.length !== g.n * b.length || !b.length) return { say: t + '.' };
      const out = d.t.findIndex((_, k) => !a.includes(k) && !b.includes(k)); if (out >= 0) { look([out], 'in no frame'); return { say: 'One tile lies in no frame.' }; } return { right: true, say: t + `: ${['', '', 'twice', 'three times', 'four times', 'five times'][g.n]} as many.` };
    },
    /* the tiles themselves lie as a +, or with x as an X */
    plus(d, s, g, V, look) {
      const l = V.at.map((p, k) => p && p.up ? Object.assign({ k }, p) : null).filter(Boolean), near = (a, b) => Math.abs(a - b) < 0.08, at = (x, y) => l.some(p => near(p.x, x) && near(p.y, y)), m = l.find(c => g.x ? [[-1, -1], [1, -1], [-1, 1], [1, 1]].every(([a, b]) => at(c.x + a, c.y + b)) : at(c.x, c.y - 1) && at(c.x, c.y + 1) && [1, SIDE].some(q => at(c.x - q, c.y) && at(c.x + q, c.y))), right = !!m && l.length === 5, F = g.x ? 'an X' : 'a +';
      look(l.map(p => p.k), right ? (g.x ? 'X' : '+') : '?'); return { right, say: right ? `Five tiles, laid as ${F}.` : m ? `There is ${F}, and more than that.` : `That is no ${g.x ? 'X' : '+'}.` };
    },
    /* n: the row reads as this number */
    reads(d, s, g, V, look) { const w = words1(d, s, V).flat(), up = V.at.filter(p => p && p.up).length, k = w.length ? w[0].ids : [things(d) - 1]; if (!w.length) { look(k, '?'); return { say: up ? 'It stands on end. There is no row to read.' : 'Nothing lies on the mat.' }; } for (const x of w) look(x.ids, x.t || '?'); const b = w.find(x => x.n === undefined); if (b) return { say: b.bad || 'That is no number.' }; const t = w.map(x => x.t).join(', '); return { right: w.length === 1 && w[0].n === g.n, say: w.length === 1 && w[0].n === g.n ? `It reads ${g.n}.` : `It reads ${t}, not ${g.n}.` }; },
    /* every arrow points at a tile next to it, no two at the same one. at: only numbers count (plain); s: what they point at adds up to it, and nothing was moved */
    arrows(d, s, g, V, look) {
      const A = d.t.map((_, k) => k).filter(k => d.t[k][0] === '^'), hit = []; let sum = 0, t = ''; const off = A.find(k => !V.at[k]); if (off !== undefined) { look([off], 'beside the mat'); return { say: 'An arrow lies beside the mat.' }; } const under = A.find(k => !V.at[k].up); if (under !== undefined) { look([under], '?'); return { say: 'An arrow is covered.' }; }
      if (g.s !== undefined) { const a = begin(d), moved = d.t.findIndex((_, k) => middleOf(d, a, k) !== middleOf(d, s, k) || (V.at[k] && (V.at[k].n > 1 || groupOf(s, k)[2].length > 1))); if (moved >= 0) { look([moved], 'moved'); return { say: 'Something was moved. Only the arrows may turn.' }; } const spun = d.t.findIndex((x, k) => x[0] !== '^' && (s.r[k] & 3) !== (a.r[k] & 3)); if (spun >= 0) { look([spun], 'turned'); return { say: 'A number was turned. Only the arrows may turn.' }; } }
      for (const k of A) { const p = V.at[k], [dx, dy] = [[0, -1], [1, 0], [0, 1], [-1, 0]][s.r[k] & 3], to = d.t.map((_, j) => j).find(j => j !== k && V.at[j] && V.at[j].up && Math.abs(V.at[j].x - p.x - dx) < 0.45 && Math.abs(V.at[j].y - p.y - dy) < 0.1); if (to === undefined) { look([k], 'nothing'); return { say: 'This arrow points at nothing.' }; }
        if (g.s !== undefined) { const v = sayOf(d, s, to); if (!/^\d$/.test(v || '')) { look([k], '?'); return { say: d.t[to][0] === '^' ? 'This arrow points at an arrow, not at a number.' : 'This arrow points at no number.' }; } sum += +v; look([k, to], t += (t ? ' + ' : '') + v); continue; }
        look([k, to], num(hit.length + 1)); if (hit.includes(to)) return { say: 'Two arrows point at the same tile.' }; hit.push(to); }
      return g.s !== undefined ? { right: sum === g.s, say: `${t} = ${sum}${sum === g.s ? '.' : `, not ${g.s}.`}` } : { right: true, say: 'Every arrow points at a tile of its own.' };
    },
    /* every frame holds another number of tiles, and every tile lies in a frame */
    differ(d, s, g, V, look) {
      const n = range(d.f.length).map(i => held(d, s, V, i)), out = d.t.findIndex((_, k) => !n.some(l => l.includes(k))); for (const i of range(n.length)) { look([d.t.length + i], n.slice(0, i + 1).map(l => l.length).join(', ')); if (n.slice(0, i).some(l => l.length === n[i].length)) return { say: `Two frames hold ${num(n[i].length)} tile${n[i].length === 1 ? '' : 's'} each.` }; }
      if (out >= 0) { look([out], 'in no frame'); return { say: 'One tile lies in no frame.' }; } return { right: true, say: `${cap(list(n.map(l => l.length).sort().map(x => x ? num(x) : 'none')))}: no two alike.` };
    },
    /* t: what somebody across the table reads. more: they read so much more than you do; twin: they read the same as you */
    across(d, s, g, V, look) {
      const O = see(d, s, true), they = words1(d, s, O, true).flat(), me = words1(d, s, V).flat(), off = allThere(d, s), ids = d.t.map((_, k) => k).filter(k => V.at[k] && V.at[k].up), t = l => l.map(x => x.t || '?').join(', '); if (off >= 0) { look([off], 'beside the mat'); return { say: 'A tile lies beside the mat.' }; } if (ids.length < d.t.length) { look(ids, '?'); return { say: 'One tile is covered.' }; }
      const b = they.find(x => x.n === undefined); if (g.t !== undefined) { for (const x of they) look(x.ids, t(they.slice(0, they.indexOf(x) + 1)), 'who'); if (b) return { say: b.bad ? 'For them: ' + b.bad[0].toLowerCase() + b.bad.slice(1) : 'They see a line and no number.' }; const flat = see(d, s, true).rows.filter(r => r.length).length === 1, right = flat && t(they) === g.t; return { right, say: !flat ? 'The tiles don’t lie in one row.' : `They read ${t(they)}${right ? '' : `, not ${g.t}`}.` }; }
      const c = me.find(x => x.n === undefined); if (c) { look(c.ids, '?'); return { say: c.bad || 'There is a line in it.' }; } if (me.length > 1) { look(me[0].ids, t(me)); return { say: `${t(me)}: ${num(me.length)} numbers. Tiles that touch are one number.` }; } look(me[0].ids, 'you: ' + me[0].t); look(me[0].ids, `you: ${me[0].t}, they: ${t(they)}`, 'who'); if (b) return { say: b.bad ? 'For them: ' + b.bad[0].toLowerCase() + b.bad.slice(1) : 'They see a line and no number.' };
      const y = me[0].n, z = they[0].n, right = g.twin ? y === z : z - y === g.more; return { right, say: `You read ${y}, they read ${z}${right ? g.twin ? '. The same.' : `. That is ${g.more} more.` : g.twin ? '. Not the same.' : z > y ? `. That is ${z - y} more, not ${g.more}.` : z === y ? '. The same.' : '. That is less.'}` };
    },
    /* n: how many numbers all the tiles are pushed into; s: what they make together; by: how far two of them lie apart */
    push(d, s, g, V, look) {
      const w = words1(d, s, V).flat(), off = allThere(d, s); let t = ''; if (off >= 0) { look([off], 'beside the mat'); return { say: 'A tile lies beside the mat.' }; } if (V.at.some(p => !p.up)) { look([V.at.findIndex(p => !p.up)], '?'); return { say: 'One tile is covered.' }; } for (const x of w) look(x.ids, t += (t ? ', ' : '') + (x.t || '?')); const b = w.find(x => x.n === undefined); if (b) return { say: b.bad || 'There is a line between them.' }; if (w.length !== g.n) return { say: `${t}: ${num(w.length)} number${w.length === 1 ? '' : 's'}, not ${num(g.n)}.${w.length > g.n ? ' Tiles that touch are one.' : ''}` };
      const v = w.map(x => x.n), z = g.s !== undefined ? TR.sum(v) : Math.abs(v[0] - v[1]), right = z === (g.s !== undefined ? g.s : g.by); look(w.flatMap(x => x.ids), g.s !== undefined ? `${v.join(' + ')} = ${z}` : `${Math.max(...v)} − ${Math.min(...v)} = ${z}`); return { right, say: g.s !== undefined ? `${v.join(' and ')} make ${z}${right ? '' : `, not ${g.s}`}.` : `${v.join(' and ')}: ${z} apart${right ? '' : `, not ${g.by}`}.` };
    },
    /* n: so many tiles can be seen, they add up to s, and a tile lies only on a smaller one */
    piles(d, s, g, V, look) {
      const off = allThere(d, s), up = d.t.map((_, k) => k).filter(k => V.at[k] && V.at[k].up), on = s.p.flatMap(t => t[2]).flatMap(p => p.slice(1).map((k, i) => [k, p[i]])).find(([k, j]) => +sayOf(d, s, k) <= +sayOf(d, s, j)); if (off >= 0) { look([off], 'beside the mat'); return { say: 'A tile lies beside the mat. All of them have to stay on it.' }; } if (on) { look([on[0]], '?'); return { say: `The ${d.t[on[0]][0]} lies on a tile that is not smaller.` }; }
      const o = total(d, s, V); let t = ''; for (const p of o.parts) look(p.ids, t += p.t); if (o.bad) { look(o.bad.ids, '?'); return { say: o.bad.bad }; } if (up.length !== g.n) return { say: `${cap(num(up.length))} tiles can be seen, not ${num(g.n)}.` }; if (o.parts.length !== up.length) return { say: `${t}: tiles that touch are one number.` }; look(up, `${t.replace(/, /g, ' + ')} = ${sg(o.sum)}`); return { right: o.sum === g.s, say: o.sum < 0 ? `${t}: that is less than nothing.` : `${t}: ${o.sum} in all${o.sum === g.s ? '' : `, not ${g.s}`}.` };
    }
  };
  /** All rows of `n` tiles that can be seen, across, down or slanting. */
  function threes(P, n) {
    const out = [], on = (x, y, no) => P.some(p => !no.includes(p) && Math.abs(p.x - x) < 0.2 && Math.abs(p.y - y) < 0.2), alone = l => { const p = l.slice().sort((a, b) => a.x - b.x || a.y - b.y), dx = (p[n - 1].x - p[0].x) / (n - 1), dy = (p[n - 1].y - p[0].y) / (n - 1); return !on(p[0].x - dx, p[0].y - dy, p) && !on(p[n - 1].x + dx, p[n - 1].y + dy, p) && p.slice(1).every((q, i) => !P.some(z => !l.includes(z) && Math.abs(z.x - (p[i].x + q.x) / 2) < 0.2 && Math.abs(z.y - (p[i].y + q.y) / 2) < 0.2)); };      // a longer row is no row of three
    const go = (l, from) => { if (l.length === n) { if (straight(l) && alone(l)) out.push(l); return; } for (let i = from; i < P.length; i++) go(l.concat(P[i]), i + 1); }; go([], 0); return out;
  }
  const twice = L => { const l = L.flat().map(p => p.k); return new Set(l.filter((k, i) => l.indexOf(k) !== i)).size; };
  /** Numbers with their place on the mat; what touches is one of them. */
  function units(d, s, V) { const U = []; for (const row of words1(d, s, V)) for (const x of row) { if (x.n === undefined) { if (x.is !== ' ') U.bad = U.bad || { bad: x.bad || 'There is a line in it.', ids: x.ids }; continue; } U.push({ n: x.n, t: x.t, ids: x.ids, x: TR.sum(x.ids.map(k => V.at[k].x)) / x.ids.length, y: V.at[x.ids[0]].y }); } return U; }
  /** Rows of numbers on neighbouring places: two or more of them in a straight line. Parts of a longer row are no row of their own. */
  function lanes(d, U) {
    const out = [], near = (u, dx, dy) => U.find(v => v !== u && Math.abs(v.y - u.y - dy) < 0.1 && Math.abs(v.x - u.x - dx) < 0.3); for (const [dx, dy] of [[1, 0], [0, 1], [1, 1], [1, -1]]) for (const u of U) { if (near(u, -dx, -dy)) continue; const l = [u]; for (let v = near(u, dx, dy); v; v = near(v, dx, dy)) l.push(v); if (l.length > 1) out.push(l); }
    return out;
  }
  const subsets = (l, n) => n === 0 ? [[]] : l.flatMap((x, i) => subsets(l.slice(i + 1), n - 1).map(q => [x].concat(q)));
  /** A tile across the edge of a frame: nobody can say whether it is in. */
  const FRAMES = ['framed', 'bare', 'hold', 'count', 'each', 'two', 'times', 'differ'];
  const across = (d, V) => { for (const i of range(d.f.length)) { const k = V.at.findIndex(p => cut(V.fr[i], p)); if (k >= 0) return [i, k]; } return null; };
  /** The whole look over the table: { right, say, steps, at: the thing where it stopped } */
  function look(d, s) {
    const V = see(d, s), steps = [], x = FRAMES.includes(d.g.k) && across(d, V); let n = 0, at = 'read'; const o = (x ? (d, s, g, V, look) => { look([d.t.length + x[0], x[1]], '?'); return { say: `The edge of ${d.f.length > 1 ? 'a' : 'the'} frame cuts through the ${d.t[x[1]][0]}.` }; } : GOAL[d.g.k])(d, s, d.g, V, (ids, text, more) => { const t = 's' + n++; if (ids.length) at = 'i' + ids[ids.length - 1]; for (const k of ids) steps.push({ at: 'i' + k, ok: true, t }); if (more) steps.push({ at: more, ok: true, t }); steps.push({ at: 'read', show: esc(text), ok: true, t }); });
    if (!o.right) { if (!steps.length) steps.push({ at: 'read', show: '…', ok: true, t: 's0' }); const t = steps[steps.length - 1].t; for (const x of steps) if (x.t === t) x.ok = false; }
    return { right: !!o.right, say: o.say, steps, at };
  }

  /* ---------- drawing. The middle of a place is (x + 0.5) · P, one unit is P px ---------- */
  const GLYPH = { 0: 'M-15-17Q-15-25-7-25H7Q15-25 15-17V17Q15 25 7 25H-7Q-15 25-15 17Z', 1: 'M0-25V25', 2: 'M-15-25H7Q15-25 15-17V-8Q15 0 7 0H-7Q-15 0-15 8V17Q-15 25-7 25H15', 3: 'M-15-25H7Q15-25 15-17V17Q15 25 7 25H-15M-8 0H15', 4: 'M-14-25V0H14M14-25V25', 5: 'M15-25H-7Q-15-25-15-17V-8Q-15 0-7 0H7Q15 0 15 8V17Q15 25 7 25H-15', 6: 'M13-25H-7Q-15-25-15-17V17Q-15 25-7 25H7Q15 25 15 17V8Q15 0 7 0H-15', 7: 'M-15-25H7Q15-25 15-17V25', 8: 'M-15-17Q-15-25-7-25H7Q15-25 15-17V17Q15 25 7 25H-7Q-15 25-15 17ZM-15 0H15', 9: 'M-13 25H7Q15 25 15 17V-17Q15-25 7-25H-7Q-15-25-15-17V-8Q-15 0-7 0H15', '<': 'M13-18-14 0 13 18', '^': 'M0 25V-22M-16-7 0-24 16-7' };
  let seen = { key: '', r: [] }, margin = { key: '', n: 3, at: {} }, last = null;      // how everything lay when it was drawn last, so that a turn can be seen; and the places of the last picture, for the keys
  /** o.small: only a picture */
  function geo(d, box) { const up = d.who ? 30 : 0, P = Math.max(20, Math.min((box.w - 12) / d.w, (box.h - up - 12) / (d.h + 0.7), 116)); return { P, up, x: 6, y: up + 6, W: d.w * P + 12, H: up + 12 + (d.h + 0.7) * P }; }
  const mid = (L, x, y) => [L.x + (x + 0.5) * L.P, L.y + (y + 0.5) * L.P];
  /** Things beside the mat lie in a row under it; frames are drawn smaller there. */
  function beside(d, s, L, key) {
    const l = s.o, w = L.W - 12, old = key && margin.key === key ? margin : { n: 3, at: {} }, at = {}, taken = new Set(); for (const k of l) if (old.at[k] !== undefined) taken.add(at[k] = old.at[k]);
    for (const k of l) if (at[k] === undefined) { let i = 0; while (taken.has(i)) i++; taken.add(at[k] = i); } const n = Math.max(key ? old.n : 1, ...Object.values(at).map(i => i + 1)); if (key) margin = { key, n: l.length ? n : 3, at };      // whoever lies there stays where it is when another one leaves
    const step = Math.min(L.P * 0.72, n > 1 ? (w - L.P * SIDE) / (n - 1) : 0); return Object.fromEntries(l.map(k => [k, [L.W / 2 + (at[k] - (n - 1) / 2) * step, L.y + (d.h + 0.35) * L.P]]));
  }
  const PIN = r => `<circle class="unspoken-pin" r="${f1(r)}"/><circle class="unspoken-shine" cx="${f1(-r * 0.3)}" cy="${f1(-r * 0.35)}" r="${f1(r * 0.3)}"/>`;
  function tile(d, k, T, turns, from) { const f = d.t[k][0], h = T / 2, r = f1(T * 0.17); return `<rect class="unspoken-side" x="${f1(-h)}" y="${f1(-h + T * 0.05)}" width="${f1(T)}" height="${f1(T)}" rx="${r}"/><g${from ? ` class="unspoken-spin" style="--a:${from * 90}deg"` : ''}><g transform="rotate(${turns * 90})"><rect class="unspoken-face" x="${f1(-h)}" y="${f1(-h)}" width="${f1(T)}" height="${f1(T)}" rx="${r}"/>${GLYPH[f] ? `<path class="unspoken-glyph${/\d/.test(f) ? '' : ' unspoken-mark'}" transform="scale(${Math.round(T * 11.6) / 1000})" d="${GLYPH[f]}"/>` : ''}${d.t[k][3] ? PIN(Math.max(3, T * 0.062)) : ''}</g></g>`; }
  /** A frame of w × h px round its middle. The second one has a line in it, the third one dots. */
  function frame(d, i, w, h, thick, turns, from) { const r = f1(Math.min(Math.min(w, h) * 0.2, thick * 3.4)), box = c => `<rect class="${c}" x="${f1(-w / 2)}" y="${f1(-h / 2)}" width="${f1(w)}" height="${f1(h)}" rx="${r}" stroke-width="THICK"/>`; return `<g${from ? ` class="unspoken-spin" style="--a:${from * 90}deg"` : ''}>${box('unspoken-rim').replace('THICK', f1(thick + 3))}${box('unspoken-wood unspoken-w' + (i % 3)).replace('THICK', f1(thick))}${i % 3 ? box('unspoken-line unspoken-l' + (i % 3)).replace('THICK', f1(thick * 0.3)) : ''}${d.f[i][3] ? [[-1, -1], [1, 1]].map(([a, b]) => `<g transform="translate(${f1(a * (w / 2 - r * 0.29))} ${f1(b * (h / 2 - r * 0.29))})">${PIN(Math.max(3.6, thick * 0.62))}</g>`).join('') : ''}</g>`; }
  const tray = (d, T, turns, from) => { const w = (d.on.t.length * SIDE + 0.9) / SIDE * T, h = T * 1.24, g = w / 2 - T * 0.36; return `<g${from ? ` class="unspoken-spin" style="--a:${from * 90}deg"` : ''}><g transform="rotate(${turns * 90})"><rect class="unspoken-tray" x="${f1(-w / 2)}" y="${f1(-h / 2)}" width="${f1(w)}" height="${f1(h)}" rx="${f1(T * 0.22)}"/>${[-g, g].map(x => `<rect class="unspoken-grip" x="${f1(x - T * 0.09)}" y="${f1(-h * 0.24)}" width="${f1(T * 0.18)}" height="${f1(h * 0.48)}" rx="${f1(T * 0.09)}"/>`).join('')}</g></g>`; };
  const frameAt = (d, s, L, i) => { const [a, b] = sizeOf(d, s, i), c = s.f[i], z = inset(d, i); if (c < 0) return null; const [x, y] = mid(L, c % d.w + (a - 1) / 2, Math.floor(c / d.w) + (b - 1) / 2); return { x, y, w: (a - 2 * z) * L.P, h: (b - 2 * z) * L.P }; };
  const thickOf = L => clamp(L.P * 0.075, 4, 8);
  /** The person at the other side, from above. */
  const guest = L => { const x = L.W / 2, y = L.up; return `<g data-at="who" class="unspoken-who"><path class="unspoken-coat" d="M${f1(x - 34)} ${f1(y + 1)}q2-19 34-19t34 19Z"/><circle class="unspoken-hat" cx="${f1(x)}" cy="${f1(y - 13)}" r="13"/><circle class="unspoken-knob" cx="${f1(x)}" cy="${f1(y - 13)}" r="6.500"/></g>`; };
  const wood = L => { const o = []; for (let i = 1; i < 6; i++) { const y = L.up + (L.H - L.up) * i / 6; o.push(`<path class="unspoken-grain" d="M4 ${f1(y)}q${f1(L.W * 0.25)} ${i % 2 ? 5 : -5} ${f1(L.W / 2 - 4)} 0t${f1(L.W / 2 - 4)} 0"/>`); } return o.join(''); };
  function scene(d, w, L, o) {
    o = o || {}; const s = w.s, P = L.P, T = P * SIDE, V = see(d, s), key = o.key || '', out = beside(d, s, L, key), spin = (k, q) => { if (!key || seen.key !== key) return 0; let a = seen.r[k] - q; if (!a) return 0; a = ((a % 4) + 4) % 4; return a === 3 ? -1 : a === 1 ? 1 : a === 2 ? -2 : 0; };
    const put = (k, x, y, inner, on) => `<g data-k="i${k}" transform="translate(${f1(x)} ${f1(y)})"><g data-at="i${k}" class="unspoken-thing${on ? ' unspoken-on' : ''}${on && (pinned(d, k) || w.no) ? ' unspoken-no' : ''}">${on ? `<g class="unspoken-lift">${inner}</g>` : inner}</g></g>`;
    const marks = range(d.w * d.h).map(c => { const [x, y] = mid(L, c % d.w, Math.floor(c / d.w)); return `<rect class="unspoken-spot" x="${f1(x - T / 2)}" y="${f1(y - T / 2)}" width="${f1(T)}" height="${f1(T)}" rx="${f1(T * 0.17)}"/>`; }).join('');
    const draw = k => { const on = w.c === k; if (isTray(d, k)) { const [x, y] = mid(L, s.y % d.w, Math.floor(s.y / d.w)); return put(k, x, y, tray(d, T, s.r[k], spin(k, s.r[k])), on); }
      if (!isTile(d, k)) { const i = k - d.t.length, b = frameAt(d, s, L, i), q = s.r[k]; if (b) return put(k, b.x, b.y, frame(d, i, b.w, b.h, thickOf(L), q, spin(k, q)), on); const [a, h] = sizeOf(d, s, i), z = 0.58 / Math.max(h, a * 0.8) * P, [x, y] = out[k]; return put(k, x, y, frame(d, i, a * z, h * z, thickOf(L) * 0.8, q, spin(k, q)), on); }
      const p = V.at[k], q = turnOf(d, s, k), low = p ? p.n - 1 - p.m : 0, [x, y] = p ? mid(L, p.x, p.y) : out[k]; return put(k, x + low * T * 0.055, y + low * T * 0.075, tile(d, k, T, q, spin(k, q)), on); };
    const order = range(d.t.length).sort((a, b) => (V.at[a] ? V.at[a].m : 0) - (V.at[b] ? V.at[b].m : 0)), all = (d.on ? [things(d) - 1] : []).concat(range(d.f.length).map(i => d.t.length + i), order), up = w.c === null || w.c === undefined ? all : all.filter(k => k !== w.c).concat(w.c);
    const html = `<svg class="unspoken" viewBox="0 0 ${f1(L.W)} ${f1(L.H)}" width="${f1(L.W)}" height="${f1(L.H)}">${d.who ? guest(L) : ''}<rect class="unspoken-table" x="1" y="${f1(L.up + 1)}" width="${f1(L.W - 2)}" height="${f1(L.H - L.up - 2)}" rx="12"/>${wood(L)}<rect class="unspoken-mat" x="${f1(L.x)}" y="${f1(L.y)}" width="${f1(d.w * P)}" height="${f1(d.h * P)}" rx="${f1(P * 0.12)}"/>${marks}${up.map(draw).join('')}${o.live ? hits(d, w, L, V, out) : ''}</svg>`;
    if (key) seen = { key, r: range(things(d)).map(k => isTile(d, k) ? turnOf(d, s, k) : s.r[k]) }; return html;
  }
  /** Where a finger can go now. With nothing in the hand: the things. With a thing in the hand: the table, the mat, the free places, the tops, the edges, and the thing itself. Everything is always there, whatever the puzzle is about. */
  function hits(d, w, L, V, out) {
    const s = w.s, P = L.P, T = P * SIDE, o = [], spots = {}, c = w.c, free = c === null || c === undefined || (pinned(d, c)), add = (id, x, y, W, H, say, more) => { spots[id] = [x + W / 2, y + H / 2]; o.push(`<g data-do="${id}" aria-label="${esc(say)}" class="unspoken-h${more || ''}"><rect class="unspoken-hit" x="${f1(x)}" y="${f1(y)}" width="${f1(W)}" height="${f1(H)}" rx="8"/></g>`); };
    const name = k => isTray(d, k) ? 'the tray' : !isTile(d, k) ? row1(d) ? row1(d)[k - d.t.length] : 'a frame' : faceName(d, s, k), whereIs = k => { const m = middleOf(d, s, k); return m === null || carried(d, k) ? carried(d, k) ? 'on the tray' : 'beside the mat' : `row ${Math.floor(m / d.w) + 1}, place ${m % d.w + 1}`; };
    const visible = d.t.map((_, k) => V.at[k]).filter(p => p && p.up), clear = x => Math.abs(x) < 1e-6;
    /* A frame: its border, a finger wide, and every place in it on which nothing lies. A tile that lies in it keeps a middle of 34 px. Outwards the border goes on over the gap, where no other frame runs. The frame in the hand is only its border: a tap into it means the place, so that it can go one place further. */
    const band = (k, more) => {
      const i = k - d.t.length, b = frameAt(d, s, L, i), at = 'i' + k; if (!b) { const [x, y] = out[k], z = Math.max(36, P * 0.66); return add(at, x - z / 2, y - z / 2, z, z, `${name(k)}, beside the mat`, more); }
      const [a, h] = sizeOf(d, s, i), C = s.f[i], x0 = C % d.w, y0 = Math.floor(C / d.w), box = [x0 - 0.5, y0 - 0.5, x0 + a - 0.5, y0 + h - 0.5], others = s.f.flatMap((c, j) => { if (j === i || c < 0) return []; const [p, q] = sizeOf(d, s, j), X = c % d.w, Y = Math.floor(c / d.w); return [[X - 0.5, Y - 0.5, X + p - 0.5, Y + q - 0.5]]; });
      const side = z => { const across = z & 1, v = box[z]; return others.some(o => (clear(o[across] - v) || clear(o[across + 2] - v)) && o[1 - across] < box[3 - across] - 1e-6 && o[3 - across] > box[1 - across] + 1e-6) ? 0 : 0.15 * P; }, mineNow = c === k, e = [0, 1, 2, 3].map(z => mineNow ? 0 : side(z)), [mx, my] = mid(L, box[0], box[1]), X = mx, Y = my, W = a * P, H = h * P, t = Math.max(8, Math.min(Math.max(0.3 * P, 28 - Math.min(...e)), P / 2 - 17));
      const r = (x, y, w, h) => `M${f1(x)} ${f1(y)}h${f1(w)}v${f1(h)}h${f1(-w)}z`, empty = (mineNow ? [] : range(a * h)).map(n => [x0 + n % a, y0 + Math.floor(n / a)]).filter(([x, y]) => !visible.some(p => Math.abs(p.x - x) < 0.5 + SIDE / 2 - 0.05 && Math.abs(p.y - y) < 0.5));
      spots[at] = [b.x, b.y - b.h / 2]; o.push(`<g data-do="${at}" aria-label="${esc(`${name(k)}${pinned(d, k) ? ', pinned' : ''}, ${whereIs(k)}`)}" class="unspoken-h${more || ''}"><path class="unspoken-hit" fill-rule="evenodd" d="${r(X - e[0], Y - e[1], W + e[0] + e[2], H + e[1] + e[3])}${r(X + t, Y + t, W - 2 * t, H - 2 * t)}"/>${empty.length ? `<path class="unspoken-hit unspoken-in" d="${empty.map(([x, y]) => { const [u, v] = mid(L, x, y); return r(u - P / 2, v - P / 2, P, P); }).join('')}"/>` : ''}</g>`);
    };
    const block = (k, more) => { const p = V.at[k], [x, y] = p ? mid(L, p.x, p.y) : out[k], h = p ? P * 0.86 : P * 0.68, W = Math.max(36, T), [X, B] = mine && k === c ? mine : [x - W / 2, W]; add('i' + k, X, y - h / 2, B, h, `${name(k)}${pinned(d, k) ? ', pinned' : ''}, ${whereIs(k)}${p && p.n > 1 ? `, on ${num(p.n - 1)} other${p.n > 2 ? 's' : ''}` : ''}`, more); };
    const board = (k, more) => { const [x, y] = mid(L, s.y % d.w, Math.floor(s.y / d.w)), n = reach(d) * P, flat = !(s.r[k] & 1); spots['i' + k] = flat ? [x - n + 18, y] : [x, y - n + 18]; const [a, b] = flat ? [n, T * 0.62] : [T * 0.62, n]; o.push(`<g data-do="i${k}" aria-label="the tray" class="unspoken-h${more || ''}"><rect class="unspoken-hit" x="${f1(x - a)}" y="${f1(y - b)}" width="${f1(2 * a)}" height="${f1(2 * b)}" rx="8"/></g>`); };
    const tops = d.t.map((_, k) => k).filter(k => !V.at[k] || V.at[k].up); let mine = null;
    if (free) { if (d.on) board(things(d) - 1); tops.filter(k => k !== c).forEach(k => block(k)); range(d.f.length).sort((p, q) => d.f[q][0] * d.f[q][1] - d.f[p][0] * d.f[p][1] || p - q).forEach(i => band(d.t.length + i)); if (c !== null && c !== undefined && isTile(d, c)) block(c); last = { spots, L }; return `<g class="unspoken-hits">${o.join('')}</g>`; }
    add('m', 1, L.y + d.h * P, L.W - 2, L.H - L.y - d.h * P - 1, 'beside the mat'); add('n', L.x, L.y, d.w * P, d.h * P, 'the mat');
    const under = o.length, wider = {};
    if (isTile(d, c)) {
      const t = tops.filter(k => k !== c && V.at[k] && !carried(d, k)); for (const k of t) { const [x, y] = mid(L, V.at[k].x, V.at[k].y); add('i' + k, x - T / 2, y - P / 2, T, P, `on top of ${name(k)}, ${whereIs(k)}`); }
      /* The edge of a tile: the gap beside it and a little of the tile. Where the gap to the next one is wide enough for two fingers, its nearer half belongs to each of the two; else it belongs to the left one. */
      const IN = 0.08, edges = []; V.rows.forEach((row, y) => { const g = row.map(l => l.filter(k => k !== c || V.at[c].n > 1)).filter(l => l.length); g.forEach((l, i) => { for (const side of ['l', 'r']) {
        const k = side === 'r' ? l[l.length - 1] : l[0], dir = side === 'r' ? 1 : -1; if (k === c || carried(d, k) || !put(d, s, c, side, k)) continue; const a = V.at[k], n = side === 'r' ? g[i + 1] : g[i - 1], edge = a.x + dir * SIDE / 2, next = n ? V.at[side === 'r' ? n[0] : n[n.length - 1]].x - dir * SIDE / 2 : null, gap = n ? Math.abs(next - edge) : 9, end = (side === 'r' ? d.w - 0.5 + 5 / P : -0.5 - 5 / P);
        let to; if (gap < SIDE) { const two = (gap / 2 + 0.12) * P >= 35.5; if (!two && side === 'l') continue; to = two ? edge + dir * gap / 2 : next + dir * IN; } else to = dir * Math.min(dir * (edge + dir * 0.38), dir * end); let from = edge - dir * (gap < SIDE && (gap / 2 + 0.12) * P >= 35.5 ? 0.12 : IN); if (Math.abs(to - from) * P < 36) from = to - dir * 36 / P;
        edges.push([side + k, Math.min(from, to), Math.max(from, to), y, `at the ${side === 'r' ? 'right' : 'left'} edge of ${name(k)}, ${whereIs(k)}`]); } }); });
      /* A free place beside a number that sticks out of its own: edge and place share what is left, and the place borrows from the next free one. */
      const isFree = q => q >= 0 && q < d.w * d.h && !s.p.some(t => t[0] === q);
      for (const e of edges) { const right = e[0][0] === 'r', y = e[3], x = Math.round(right ? e[2] - 0.01 : e[1] + 0.01), q = y * d.w + x; if (x < 0 || x >= d.w || !isFree(q)) continue; const wall = x + (right ? 0.5 : -0.5), left = Math.abs(wall - (right ? e[2] : e[1])) * P; if (left >= 36) continue;
        const room = Math.abs(wall - (right ? e[1] : e[2])) * P, own = room >= 72 ? room - 36 : room / 2; if (right) e[2] = e[1] + own / P; else e[1] = e[2] - own / P; const next = right ? x + 1 : x - 1, more = Math.max(0, 36 - (room - own)) / P; if (more && next >= 0 && next < d.w && isFree(y * d.w + next)) wider[q] = right ? [0, more] : [more, 0]; }
      for (const [id, a, b, y, say] of edges) { const [x, yy] = mid(L, a, y); add(id, x, yy - P / 2, (b - a) * P, P, say); }
      /* the tile in the hand gives way to the edges beside it, but keeps a finger's width */
      const p = V.at[c]; if (p) { const [x, y] = mid(L, p.x, p.y), near = edges.filter(e => e[3] === p.y).map(e => [mid(L, e[1], 0)[0], mid(L, e[2], 0)[0]]), W = Math.max(36, T); let lo = x - W / 2, hi = x + W / 2; for (const [a, b] of near) { if ((a + b) / 2 < x) lo = Math.max(lo, Math.min(b, x - 18)); else hi = Math.min(hi, Math.max(a, x + 18)); } mine = [lo, hi - lo]; }
    }
    { const above = o.splice(under), all = range(d.w * d.h).filter(j => !isTile(d, c) || !s.p.some(t => t[0] === j)); for (const j of all.filter(j => !wider[j]).concat(all.filter(j => wider[j]))) { const [x, y] = mid(L, j % d.w, Math.floor(j / d.w)), [l, r] = wider[j] || [0, 0]; add('p' + j, x - P / 2 - l * P, y - P / 2, P * (1 + l + r), P, `row ${Math.floor(j / d.w) + 1}, place ${j % d.w + 1}`); } o.push(...above); }
    (isTray(d, c) ? board : isTile(d, c) ? block : band)(c, ' unspoken-mine'); last = { spots, L }; return `<g class="unspoken-hits">${o.join('')}</g>`;
  }
  /** What a tile looks like, never what it means: a lying 1 is "a 1, lying". */
  const faceName = (d, s, k) => { const f = d.t[k][0], q = turnOf(d, s, k) & 3; return f === ' ' ? 'a blank tile' : f === '^' ? 'an arrow pointing ' + ['up', 'right', 'down', 'left'][q] : f === '<' ? `a sign, open to the ${['right', 'bottom', 'left', 'top'][q]}` : f === '1' ? q & 1 ? 'a bar, lying' : '1' : `${says(f, q) || f}${says(f, q) ? '' : q & 1 ? ', on its side' : ', on its head'}`; };

  /* ---------- playing ---------- */
  const none = c => c === null || c === undefined;
  function tap(it, w, id) {
    const d = D(it), c = none(w.c) ? null : w.c, m = /^([iprlt])(\d+)$/.exec(id), k = m ? +m[2] : -1, s0 = begin(d), done = s => ({ s, c: null }), no = () => ({ s: w.s, c, no: true });
    if (id === 'anew') return c === null && TR.same(w.s, s0) ? w : { s: s0, c: null }; if (!m && id !== 'm' && id !== 'n') return w; if (m && 'irlt'.includes(m[1]) && k >= things(d)) return w;
    if (m && m[1] === 't') { const s = turn(d, w.s, k); return s ? done(s) : { s: w.s, c: k, no: true }; }      // the key r
    if (c === null || pinned(d, c)) { if (!m || m[1] !== 'i') return c === null ? w : { s: w.s, c: null }; if (k !== c) return { s: w.s, c: hand(d, w.s, k) }; const s = turn(d, w.s, k); return s ? done(s) : { s: w.s, c: null }; }
    if (m && m[1] === 'i' && k === c) { const s = turn(d, w.s, c); return s ? done(s) : no(); }
    if (id === 'n') return no(); if (id === 'm') { if (w.s.o.includes(c)) return { s: w.s, c: null }; const s = put(d, w.s, c, 'm'); return s ? done(s) : no(); }
    if (m[1] === 'i' && isTile(d, c) && !isTile(d, k)) return no(); if (m[1] === 'p' && k >= d.w * d.h) return w; const s = put(d, w.s, c, m[1], m[1] === 'i' && isTile(d, k) ? k : k); return s ? done(s) : no();
  }
  /** The thing a finger gets hold of: the top one of a pile. */
  const hand = (d, s, k) => { if (!isTile(d, k)) return k; const t = groupOf(s, k), p = t && t[2].find(q => q.includes(k)); return p ? p[p.length - 1] : k; };
  const judge = (it, a) => ({ right: look(D(it), a).right });
  function run(it, a) { const o = look(D(it), a); return { end: o.right ? 'right' : 'breaks', say: o.say, steps: o.steps }; }
  const tell = it => ({ say: 'It can go like this. ' + D(it).why, steps: look(D(it), it.answer).steps, work: { s: it.answer, c: null } });
  const keyOf = s => JSON.stringify([s.r, s.p, s.o.slice().sort((a, b) => a - b), s.f, s.y]);
  /** Everything as it lies, without a word about what it is good for. */
  function words(it, w) {
    const d = D(it), s = w.s, V = see(d, s), at = j => s.p.filter(t => t[0] === j).map(t => t[2].map(p => { const k = p[p.length - 1]; return faceName(d, s, k) + (pinned(d, k) ? ' (pinned)' : '') + (p.length > 1 ? ` on ${num(p.length - 1)} more` : ''); }).join(' touching ')).join('');
    const rows = range(d.h).map(y => `Row ${y + 1}: ${range(d.w).map(x => at(y * d.w + x) || 'free').join(', ')}.`).join(' '), fr = d.f.map((_, i) => { const b = V.fr[i], n = row1(d) ? cap(row1(d)[i]) : d.f.length > 1 ? `Frame ${i + 1}` : 'The frame', p = d.f[i][3] ? ', pinned,' : ''; return b ? `${n}${p} lies round row ${Math.floor(s.f[i] / d.w) + 1}${sizeOf(d, s, i)[1] > 1 ? ` to ${Math.floor(s.f[i] / d.w) + sizeOf(d, s, i)[1]}` : ''}, place ${s.f[i] % d.w + 1}${sizeOf(d, s, i)[0] > 1 ? ` to ${s.f[i] % d.w + sizeOf(d, s, i)[0]}` : ''}.` : `${n} lies beside the mat.`; }).join(' ');
    return `A table with a mat of ${d.w} by ${d.h} places.${d.who ? ' Somebody sits across the table.' : ''} ${rows}${fr ? ' ' + fr : ''}${d.on ? ` A tray lies in row ${Math.floor(s.y / d.w) + 1} with ${d.on.t.map(k => faceName(d, s, k)).join(' and ')}, pinned to it.` : ''} Beside the mat: ${s.o.filter(k => isTile(d, k)).map(k => faceName(d, s, k)).join(', ') || 'nothing'}.${none(w.c) ? '' : ` In your hand: ${isTile(d, w.c) ? faceName(d, s, w.c) : isTray(d, w.c) ? 'the tray' : 'a frame'}.`}`;
  }
  const HOW = 'Tap a thing, then its new place. Tap it twice: a quarter turn.', pins = d => !d.on && (d.t.some(x => x[3]) || d.f.some(x => x[3]));      // what a pin does stands there wherever one is on the plate; that a pinned tile turns nevertheless is left to find out
  const tools = (it, w) => `<div class="unspoken-tools"><p class="unspoken-how${pins(D(it)) ? ' unspoken-pins' : ''}" data-at="read">${HOW}${pins(D(it)) ? ' Pins hold things in place.' : ''}</p><button class="key unspoken-anew" data-do="anew"${none(w.c) && TR.same(w.s, begin(D(it))) ? ' disabled' : ''}>Start again</button></div>`;
  const plate = (it, w, box) => scene(D(it), w, geo(D(it), box), { live: true, key: it.recipe || it.idea || 'x' });
  /** Arrow keys walk over everything that can be tapped now; r turns what is chosen or in the focus. */
  function keys(it, w, at) {
    const o = { 0: 'anew' }, me = !none(w.c) ? w.c : /^i\d+$/.test(at || '') ? +at.slice(1) : null; if (me !== null) o.r = 't' + me; if (!last) return o; const S = last.spots, from = S[at] || (me !== null && S['i' + me]) || null;
    for (const [k, dx, dy] of [['ArrowRight', 1, 0], ['ArrowLeft', -1, 0], ['ArrowDown', 0, 1], ['ArrowUp', 0, -1]]) { const l = Object.keys(S).filter(id => id !== at && id !== 'n').map(id => { const X = S[id][0] - (from ? from[0] : 0), Y = S[id][1] - (from ? from[1] : 0), a = X * dx + Y * dy, b = Math.abs(X * dy) + Math.abs(Y * dx); return [a > 3 && b <= a * 1.6 ? a + b * 1.7 : 1e9, id]; }).sort((p, q) => p[0] - q[0])[0]; if (!from) o[k] = '>' + Object.keys(S).filter(id => id !== 'n' && id !== 'm')[0]; else if (l && l[0] < 1e9) o[k] = '>' + l[1]; }
    return o;
  }

  const P = TR.place({
    id: 'unspoken', name: 'The table', version: 1,
    how: 'Tap a thing, then tap where it goes: a free place, the edge of a tile, the top of a thing, or the table beside the mat. Tap it twice and it turns a quarter. A pin holds a thing in its place. What lies beside the mat doesn’t count, and tiles that touch are one number. The sentence says what must be so in the end. “Check” reads what lies on the mat, as anybody would who comes to the table.',
    levels: ['Two or three things', 'Pins and frames', 'Rows and signs', 'Several frames', 'The whole table', 'Everything you know'],
    ideas: [], script: {}, things, begin, clone, put, turn, see, says, look, total, words1, fits, middleOf, pinned, isTile, keyOf, scene, geo, SIDE, num, cap, list, range, an,
    start: it => ({ s: begin(D(it)), c: null }), plate, tools, plateAgain: true, toolsHeight: (it, v) => (v.wide || v.h < 600 ? pins(D(it)) ? 62 : 46 : pins(D(it)) ? 92 : 70) + (it.guide ? 6 : 0), tap,
    main: (it, w) => ({ label: 'Check', ready: keyOf(w.s) !== keyOf(begin(D(it))), final: true, why: 'Nothing on the table has changed yet.' }),
    value: (it, w) => w.s, fill: (it, a) => ({ s: a, c: null }), judge, run, tell, words, keys, why: it => D(it).why,
    same: (it, a, b) => { if (keyOf(a) === keyOf(b)) return true; const x = look(D(it), a), y = look(D(it), b); return x.right && y.right || (!x.right && !y.right && x.say === y.say); },
    refuted(it, a) { const o = look(D(it), a); return o.right ? null : { at: o.at }; },
    looks(it) { const d = D(it), s = begin(d), k = range(things(d)).find(i => !pinned(d, i)); return [{ s, c: k === undefined ? 0 : k }]; },
    thumb(it, b) { const L = geo(D(it), { w: 400, h: 300 }); return scene(D(it), { s: it.answer, c: null }, L, {}).replace(/<svg class="unspoken" viewBox="([^"]+)" width="[^"]+" height="[^"]+"/, `<svg class="unspoken unspoken-thumb" viewBox="$1" width="${b.w}" height="${b.h}"`).replace(/ data-(k|at|do)="[^"]*"/g, ''); }
  });
  TR.unspoken = P;
})();
