/* Second check of The table (unspoken). Shares no code with the app. It takes the picture a player sees (which tile lies where and how it is turned, what covers what, where the frames run)
   and the sentence under it, reads both by itself and says whether the sentence is true of that picture. Then the hand goes to work:
     every single thing it can do from the start, and from there every second one (all of them where few things can be moved, a part of them where there are many), and arrangements thrown together at random.
   For each of them the judge has to say what this program reads. And every arrangement that makes the sentence true has to use what the idea is about: a way that only moves tiles about, or that reaches the goal
   by something else, is reported. Which freedoms an arrangement uses is worked out from the two pictures, before and after.

   node checkers/unspoken.mjs [--n 60] [--ideas a,b] [--sealed] [--spoil] [--deep]     --deep: two steps for every puzzle, three where at most two things move · --spoil turns one sentence into another one */
import { run, started, flag } from './cli.mjs';
const range = n => Array.from({ length: n }, (_, i) => i), sum = l => l.reduce((a, b) => a + b, 0), NUM = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'], num = w => NUM.indexOf(w.toLowerCase());

/* ---------- the picture ---------- */
/** What is drawn: { mat, T, tiles: [{ k, face, x, y, turn, up, pin, on }], frames: [{ i, x, y, X, Y, on }], tray }. Lengths in tiles. */
export function picture(html, faces) {
  const num1 = (s, n) => +new RegExp(` ${n}="(-?[\\d.]+)"`).exec(s)[1], m = /<rect class="unspoken-mat"[^>]*>/.exec(html)[0], body = html.slice(html.indexOf('unspoken-mat')), l = body.split('<g data-k="i').slice(1), mat = { x: num1(m, 'x'), y: num1(m, 'y'), w: num1(m, 'width'), h: num1(m, 'height') }, tiles = [], frames = []; let T = 0, tray = null;
  l.forEach((s, z) => {
    const k = parseInt(s, 10), [, x, y] = /translate\((-?[\d.]+) (-?[\d.]+)\)/.exec(s).map(Number), t = s.split('<g class="unspoken-hits">')[0];
    if (t.includes('unspoken-face')) { const r = /<rect class="unspoken-face"[^>]*>/.exec(t)[0]; T = num1(r, 'width'); const q = +/rotate\((-?\d+)\)/.exec(t)[1] / 90; tiles.push({ k, face: faces[k], x, y, turn: ((q % 4) + 4) % 4, pin: t.includes('unspoken-pin'), z }); }
    else if (t.includes('unspoken-wood')) { const r = /<rect class="unspoken-wood[^>]*>/.exec(t)[0], w = num1(r, 'width'), h = num1(r, 'height'); frames.push({ k, x: x - w / 2, y: y - h / 2, X: x + w / 2, Y: y + h / 2, pin: t.includes('unspoken-pin'), z }); }
    else tray = { k, x, y, turn: +(/rotate\((-?\d+)\)/.exec(t) || [0, 0])[1] / 90 };
  });
  tiles.sort((a, b) => a.k - b.k); frames.sort((a, b) => a.k - b.k); const onMat = (x, y) => x > mat.x && x < mat.x + mat.w && y > mat.y && y < mat.y + mat.h;
  for (const a of tiles) { a.on = onMat(a.x, a.y); a.over = tiles.filter(b => b !== a && b.z > a.z && Math.abs(b.x - a.x) < T * 0.45 && Math.abs(b.y - a.y) < T * 0.45); a.up = !a.over.length; }
  for (const f of frames) f.on = onMat((f.x + f.X) / 2, (f.y + f.Y) / 2); return { mat, T, tiles, frames, tray };
}
const UP = { 6: '9', 9: '6', 0: '0', 1: '1', 2: '2', 5: '5', 8: '8' };
/** What a stranger reads on this tile. half: he sits across the table. */
const reads = (t, half) => { const q = (t.turn + (half ? 2 : 0)) % 4; if (t.face === '1') return q % 2 ? '-' : '1'; if (t.face === '<') return q === 0 ? '<' : q === 2 ? '>' : '?'; if (t.face === '^') return '^'; if (t.face === ' ') return ' '; return q === 0 ? t.face : q === 2 && UP[t.face] ? UP[t.face] : '?'; };
/** The rows of the mat as lists of { s: '12' | '-' | '<' …, l: tiles }. Tiles that touch and show digits are one number. */
function rows(p, half) {
  const up = p.tiles.filter(t => t.on && t.up), ys = [...new Set(up.map(t => Math.round(t.y / p.T * 4)))].sort((a, b) => a - b), out = [];
  for (const y of ys) { const l = up.filter(t => Math.round(t.y / p.T * 4) === y).sort((a, b) => a.x - b.x), row = []; if (half) l.reverse(); for (const [i, t] of l.entries()) { const s = reads(t, half), last = row[row.length - 1], near = i && Math.abs(Math.abs(t.x - l[i - 1].x) - p.T) < p.T * 0.05; if (near && /\d/.test(s) && /\d/.test(last.s)) { last.s += s; last.l.push(t); } else row.push({ s, l: [t] }); } out.push(row); }
  return half ? out.reverse() : out;
}
/** What a list of words adds up to, or null if something can't be read. */
function count(row) { let t = 0; for (let i = 0; i < row.length; i++) { const w = row[i]; if (/\d/.test(w.s)) { t += i && row[i - 1].s === '-' ? -w.s : +w.s; continue; } if (w.s === ' ' || w.s === '^') continue; if (w.s === '-' && i < row.length - 1 && /\d/.test(row[i + 1].s)) continue; return null;      /* a minus stands in front of a number */ } return t; }
/** How much of a tile sticks out of this frame, in parts of a tile. An eighth is no more than a touch, and the lower tiles of a pile are drawn a little to the side; more than that, and its edge runs through the tile. */
const over = (f, t) => Math.max(f.x - t.x, t.x - f.X, f.y - t.y, t.y - f.Y) / TILE + 0.5 - (t.up ? 0 : 0.08 * Math.min(t.over.length, 2)), within = (f, t) => f.on && t.on && over(f, t) < 0.137, cutBy = (f, t) => f.on && t.on && !within(f, t) && over(f, t) < 0.863;
/** The words of the mat that lie in this frame; null if its edge runs through a number. */
function inFrame(p, f) { const out = []; for (const row of rows(p)) { const l = []; for (const w of row) { const n = w.l.filter(t => within(f, t)).length; if (n && n < w.l.length) return null; if (n) l.push(w); } if (l.length) out.push(l); } return out; }
const worth = (p, f) => { const l = inFrame(p, f); if (!l) return null; const v = l.map(count); return v.includes(null) ? null : sum(v); };
let TILE = 1;
const evenly = l => { const s = l.slice().sort((a, b) => a.x - b.x || a.y - b.y), dx = s[1].x - s[0].x, dy = s[1].y - s[0].y; return s.every((t, i) => !i || (Math.abs(t.x - s[i - 1].x - dx) < 0.2 * TILE && Math.abs(t.y - s[i - 1].y - dy) < 0.2 * TILE)); };

/* ---------- the sentence ---------- */
/** Is this sentence true of this picture? was: the picture before anything was touched. */
export function truth(ask, p, was) {
  TILE = p.T; let m; const all = p.tiles, up = all.filter(t => t.on && t.up), L = rows(p), flat = L.flat(), here = all.every(t => t.on), seen = all.every(t => t.on && t.up), figures = l => l.every(w => /^\d+$/.test(w.s)), P = p.T / 0.62, F = p.frames, big = F.length === 2 && (F[0].X - F[0].x) * (F[0].Y - F[0].y) < (F[1].X - F[1].x) * (F[1].Y - F[1].y) ? 1 : 0;
  if (/frame/.test(ask) && F.some(f => all.some(t => cutBy(f, t)))) return false;      // nobody can say whether it is in
  if ((m = /^The mat must show (\d+) in all\.$/.exec(ask))) { const v = L.map(count); return up.length > 0 && flat.some(w => /\d/.test(w.s)) && !v.includes(null) && sum(v) === +m[1]; }
  if (/^Both tiles must show the same number\.$/.test(ask)) { const l = all.map(t => reads(t)); return seen && l.every(s => /\d/.test(s)) && new Set(l).size === 1; }
  if (/^Push all the tiles into one number, as big as it can be\.$/.test(ask)) { const best = all.map(t => UP[t.face] ? Math.max(+t.face, +UP[t.face]) : +t.face).sort((a, b) => b - a).join(''); return seen && flat.length === 1 && flat[0].s === best; }
  if ((m = /^The number in the frame must be (odd|even|more than (\d+)|less than (\d+))\.$/.exec(ask))) { const l = inFrame(p, F[0]); if (!l || l.flat().length !== 1 || !figures(l.flat())) return false; const v = +l.flat()[0].s; return m[1] === 'odd' ? v % 2 === 1 : m[1] === 'even' ? v % 2 === 0 : m[2] ? v > +m[2] : v < +m[3]; }
  if (/^No tile may lie in a frame\.$/.test(ask)) return !F.some(f => all.some(t => within(f, t)));
  if ((m = /^Only the (\d)(?: and the (\d))? may be seen\. Every tile stays on the mat\.$/.exec(ask))) return here && up.map(t => t.face).sort().join() === [m[1], m[2]].filter(Boolean).sort().join();
  if ((m = /^(?:The|Every) frame must hold (\w+) tiles\.$/.exec(ask))) return F.every(f => all.filter(t => within(f, t)).length === num(m[1]));
  if ((m = /^(\w+) in the frame\.$/.exec(ask))) { const n = num(m[1]), l = inFrame(p, F[0]), v = l && l.map(count); return all.filter(t => within(F[0], t)).length === n || (!!l && l.length > 0 && !v.includes(null) && sum(v) === n) || (!!l && l.flat().some(w => w.s === String(n))); }
  if (/Make it true\.$|^Make both rows true\.$/.test(ask)) { const signs = all.filter(t => t.face === '<').length; return seen && L.every(r => r.length > 2 && r.length % 2 === 1 && r.every((w, i) => i % 2 ? (w.s === '<' ? +r[i - 1].s < +r[i + 1].s : w.s === '>' && +r[i - 1].s > +r[i + 1].s) : /^\d+$/.test(w.s))) && flat.filter(w => /[<>]/.test(w.s)).length === signs; }
  if ((m = /^Lay all tiles in (two) rows\. Each row adds up to (\d+)\.$/.exec(ask))) { if (flat.some(w => !/^\d+$|^ $/.test(w.s))) return false; const U = flat.filter(w => w.s !== ' ').map(w => ({ v: +w.s, x: sum(w.l.map(t => t.x)) / w.l.length / P, y: w.l[0].y / P, l: w.l })), lines = []; if (!seen) return false; for (const [a, b] of [[1, 0], [0, 1], [1, 1], [1, -1]]) for (const u of U) { const at = (q, d) => U.find(z => z !== q && Math.abs(z.x - q.x - a * d) < 0.3 && Math.abs(z.y - q.y - b * d) < 0.1); if (at(u, -1)) continue; const l = [u]; for (let z = at(u, 1); z; z = at(z, 1)) l.push(z); if (l.length > 1) lines.push(l); } const good = lines.filter(l => sum(l.map(u => u.v)) === +m[2]); return good.some((a, i) => good.some((b, j) => j > i && new Set(a.concat(b).flatMap(u => u.l)).size === up.length)); }
  if ((m = /^Lay (\w+) rows of exactly three\.$/.exec(ask))) { let n = 0; for (const a of up) for (const b of up) for (const c of up) { if (a.k >= b.k || b.k >= c.k || !evenly([a, b, c])) continue; const s = [a, b, c].sort((x, y) => x.x - y.x || x.y - y.y), dx = s[1].x - s[0].x, dy = s[1].y - s[0].y; if (Math.max(Math.abs(dx), Math.abs(dy)) > 1.3 * P) continue; const at = (x, y) => up.some(t => !s.includes(t) && Math.abs(t.x - x) < 0.3 * p.T && Math.abs(t.y - y) < 0.3 * p.T); if (at(s[0].x - dx, s[0].y - dy) || at(s[2].x + dx, s[2].y + dy) || at(s[0].x + dx / 2, s[0].y + dy / 2) || at(s[1].x + dx / 2, s[1].y + dy / 2)) continue; n++; } return n >= num(m[1]); }
  if (/^Lay [\d, ]+ in one straight row on the mat\. No tile lies on another\.$/.test(ask)) { const l = all.filter(t => !t.pin); const s = l.slice().sort((a, b) => a.x - b.x || a.y - b.y); return seen && evenly(l) && Math.max(Math.abs(s[1].x - s[0].x), Math.abs(s[1].y - s[0].y)) < 1.3 * P; }
  if ((m = /^Each frame adds up to (\d+)\. Every tile lies in a frame\.$/.exec(ask))) return F.every(f => worth(p, f) === +m[1] && all.some(t => within(f, t))) && all.every(t => F.some(f => within(f, t)));
  if ((m = /^The big frame makes (\d+), the small one (\d+)\. Every tile lies in a frame\.$/.exec(ask))) return worth(p, F[big]) === +m[1] && worth(p, F[1 - big]) === +m[2] && all.every(t => F.some(f => within(f, t)));
  if ((m = /^All tiles in frames\. The big one holds (twice|three times|four times) as many as the small one\.$/.exec(ask))) { const n = F.map(f => all.filter(t => within(f, t)).length); return n[1 - big] > 0 && n[big] === { twice: 2, 'three times': 3, 'four times': 4 }[m[1]] * n[1 - big] && all.every(t => F.some(f => within(f, t))); }
  if (/^Make a \+\.$/.test(ask)) return up.length === 5 && up.some(c => { const o = up.filter(t => t !== c), h = o.filter(t => Math.abs(t.y - c.y) < 0.1 * p.T).sort((a, b) => a.x - b.x), v = o.filter(t => Math.abs(t.x - c.x) < 0.1 * p.T).sort((a, b) => a.y - b.y); return h.length === 2 && v.length === 2 && evenly([h[0], c, h[1]]) && h[0].x < c.x && c.x < h[1].x && h[1].x - c.x < 1.1 * P && v[0].y < c.y && c.y < v[1].y && v[1].y - v[0].y < 2.2 * P; });
  if (/^Make an X\.$/.test(ask)) return up.length === 5 && up.some(c => [[1, 1], [1, -1], [-1, 1], [-1, -1]].every(([a, b]) => up.some(t => Math.abs(t.x - c.x - a * P) < 0.1 * p.T && Math.abs(t.y - c.y - b * P) < 0.1 * p.T)));
  const target = a => { const [dx, dy] = [[0, -1], [1, 0], [0, 1], [-1, 0]][a.turn]; return up.find(t => t !== a && Math.abs(t.x - a.x - dx * P) < 0.45 * P && Math.abs(t.y - a.y - dy * P) < 0.1 * P); }, arrows = all.filter(t => t.face === '^');
  if ((m = /^Only turn the arrows\. The numbers they point at must make (\d+)\.$/.exec(ask))) return all.every((t, i) => Math.abs(t.x - was.tiles[i].x) < 1 && Math.abs(t.y - was.tiles[i].y) < 1 && t.up) && all.every((t, i) => t.face === '^' || t.turn === was.tiles[i].turn) && arrows.every(a => target(a) && /^\d$/.test(reads(target(a)))) && sum(arrows.map(a => +reads(target(a)))) === +m[1];
  if ((m = /^All stay on the mat\. Three show, (\d+) in all\. A tile lies only on a smaller one\.$/.exec(ask))) return here && up.length === 3 && flat.length === 3 && figures(flat) && sum(flat.map(w => +w.s)) === +m[1] && all.every(t => t.over.every(o => +(/\d/.test(reads(o)) ? reads(o) : NaN) > +(/\d/.test(reads(t)) ? reads(t) : NaN)));
  const they = rows(p, true);
  if ((m = /^(?:Lay one row\. )?The one across the table must read ([\d, ]+)\.$/.exec(ask))) return seen && they.length === 1 && they[0].map(w => w.s).join(', ') === m[1];
  if (/^Push all the tiles into one number that reads the same from both sides\.$/.test(ask)) return seen && flat.length === 1 && figures(flat) && they.flat().length === 1 && they.flat()[0].s === flat[0].s;
  if ((m = /^Push all the tiles into one number\. From across they must read (\d+) more\.$/.exec(ask))) return seen && flat.length === 1 && figures(flat) && they.flat().length === 1 && figures(they.flat()) && they.flat()[0].s - flat[0].s === +m[1];
  if ((m = /^Push all the tiles into two numbers\. Together they must make (\d+)\.$/.exec(ask))) return seen && flat.length === 2 && figures(flat) && +flat[0].s + +flat[1].s === +m[1];
  if ((m = /^Push all the tiles into two numbers that are (\d+) apart\.$/.exec(ask))) return seen && flat.length === 2 && figures(flat) && Math.abs(flat[0].s - flat[1].s) === +m[1];
  if ((m = /^The row must read (\d+)\.$/.exec(ask))) return flat.length === 1 && flat[0].s === m[1];
  if (/^Every arrow points at a tile right next to it\. No two at the same tile\.$/.test(ask)) { const l = arrows.map(a => a.on && a.up ? target(a) : null); return l.every(Boolean) && new Set(l).size === l.length; }
  if (/^No two frames hold the same number of tiles\. Every tile lies in a frame\.$/.test(ask)) { const n = F.map(f => all.filter(t => within(f, t)).length); return new Set(n).size === n.length && all.every(t => F.some(f => within(f, t))); }
  if (/^Only the 4 and the arrow stay on the mat\. The arrow points at the 4\.$/.test(ask)) { const a = arrows[0], four = all.find(t => t.face === '4'); return four.on && four.up && a.on && a.up && target(a) === four && all.every(t => t === a || t === four || !t.on); }
  if ((m = /^Only one number of (two|three) tiles stays on the mat, as near to (\d+) as it can be\.$/.exec(ask))) { const n = num(m[1]), v = new Set(), go = (s, left) => { if (s.length === n) { v.add(+s); return; } left.forEach((c, i) => go(s + c, left.filter((_, j) => j !== i))); }; go('', all.map(t => t.face)); const best = Math.min(...[...v].map(x => Math.abs(x - m[2]))); return up.length === n && all.filter(t => t.on).length === n && flat.length === 1 && figures(flat) && Math.abs(flat[0].s - m[2]) === best; }
  if (/^Push both tiles into one number, as big as it can be\.$/.test(ask)) return seen && flat.length === 1 && flat[0].s === all.map(t => t.face).sort().reverse().join('');
  throw new Error('a sentence I don’t know: ' + ask);
}

/* ---------- which freedoms an arrangement uses, from the pictures before and after ---------- */
export function used(p, was, ask) {
  TILE = p.T; const o = new Set(), up = p.tiles.filter(t => t.on && t.up), P = p.T / 0.62; p.tiles.forEach((t, i) => {
    const b = was.tiles[i]; if (/\d/.test(t.face) && t.turn % 2 === 0 && reads(t) !== reads(b) && /\d/.test(reads(b))) o.add('turned'); if (t.face === '1' && t.turn % 2 && t.on && t.up) o.add('lying'); if (t.face === '<' && t.turn !== b.turn) o.add('sign turned'); if (!t.on && b.on) o.add('beside the mat'); if (t.on && !t.up) o.add('covered');
  });
  for (const row of rows(p)) for (const w of row) if (w.l.length > 1) o.add('pushed together');
  p.frames.forEach((f, i) => { const b = was.frames[i]; if (Math.abs(f.x - b.x) + Math.abs(f.y - b.y) > 2) o.add(f.on ? 'frame moved' : 'frame beside the mat'); }); for (const [i, f] of p.frames.entries()) for (const g of p.frames.slice(i + 1)) if (p.tiles.some(t => within(f, t) && within(g, t))) o.add('in two frames');
  if (p.tray && p.tray.turn !== was.tray.turn) o.add('tray turned'); if (/rows/.test(ask)) { const lines = []; for (const [a, b] of [[1, 0], [0, 1], [1, 1], [1, -1]]) for (const u of up) { const at = (q, d) => up.find(z => z !== q && Math.abs(z.x - q.x - a * d * P) < 0.3 * P && Math.abs(z.y - q.y - b * d * P) < 0.1 * P); if (at(u, -1)) continue; const l = [u]; for (let z = at(u, 1); z; z = at(z, 1)) l.push(z); if (l.length > 1) lines.push({ l, slant: a && b }); } if (lines.some((x, i) => lines.some((y, j) => j > i && x.l.some(t => y.l.includes(t))))) o.add('in two rows'); }
  if (/one straight row/.test(ask)) { const l = p.tiles.filter(t => !t.pin); if (l.every(t => t.on) && Math.abs(l[0].x - l[1].x) > 0.3 * P && Math.abs(l[0].y - l[1].y) > 0.3 * P) o.add('slanting'); }
  if (/^\w+ in the frame\.$/.test(ask)) { const l = p.tiles.filter(t => within(p.frames[0], t)); if (l.length) o.add('tiles counted'); } if (/^Make a/.test(ask)) o.add('laid as a figure'); if (/^Every arrow/.test(ask)) { const A = p.tiles.filter(t => t.face === '^'); if (A.length > 1) o.add('arrow at an arrow'); } if (/^No two frames/.test(ask) && p.frames.some(f => !p.tiles.some(t => within(f, t)))) o.add('an empty frame');
  return o;
}
/** One of these has to be in every right arrangement (mix: so many of the four). Plain ideas have none. */
const NEEDS = { turn: ['turned'], turn_b: ['turned'], spare: ['beside the mat', 'covered'], spare_b: ['beside the mat', 'covered'], join: ['pushed together'], join_b: ['pushed together'], goal: ['frame moved'], goal_b: ['frame beside the mat'], cover: ['covered'], cover_b: ['covered'], pinturn: ['turned'], share: ['in two rows'], share_b: ['in two rows'], slant: ['slanting'], sign: ['lying'], count: ['tiles counted'], greater: ['sign turned'], overlap: ['in two frames'], overlap_b: ['in two frames'], nest: ['in two frames'], unlike: ['in two frames'], shape: ['laid as a figure'], mix2: 2, mix3: 3, pins: ['lying', 'turned'], tray: ['tray turned'], facing: ['arrow at an arrow'], empty: ['an empty frame'] };
const four = o => ['turned', 'pushed together', 'lying'].filter(x => o.has(x)).length + (o.has('beside the mat') || o.has('covered') ? 1 : 0);

/* ---------- everything the hand can do ---------- */
const BOX = { w: 366, h: 560 };
export function check(TR, it, o = {}) {
  const P = TR.places.unspoken, d = it.data, faces = d.t.map(x => x[0]), out = [], r = TR.rng('second reader ' + it.recipe), pic = s => picture(P.plate(it, { s, c: null }, BOX), faces), s0 = P.start(it).s, was = pic(s0), ask = it.ask, need = NEEDS[it.idea], ways = check.ways[it.idea] = check.ways[it.idea] || {}, n = d.t.length + d.f.length + (d.on ? 1 : 0), key = s => JSON.stringify([s.r, s.p, s.o.slice().sort(), s.f, s.y]);
  const loose = range(n).filter(k => k < d.t.length ? !d.t[k][3] : k === d.t.length + d.f.length || !d.f[k - d.t.length][3]), turns = range(n).filter(k => k < d.t.length || !d.f[k - d.t.length] || !d.f[k - d.t.length][3]);
  const seen = new Set(), look = s => {
    const id = key(s); if (seen.has(id)) return false; seen.add(id); const p = pic(s), mine = truth(ask, p, was), says = P.judge(it, s).right; if (mine !== says) out.push(`I read ${mine ? 'yes' : 'no'}, the judge says ${says ? 'yes' : 'no'}: ${JSON.stringify(s)} (${P.run(it, s).say})`);
    if (mine) { const u = used(p, was, ask), name = [...u].sort().join(' + ') || 'only moved about'; ways[name] = (ways[name] || 0) + 1; if (need && (typeof need === 'number' ? four(u) < need : !need.some(x => u.has(x)))) out.push(`another way: ${name} ${JSON.stringify(s)}`); } return true;
  };
  /** All that one more move of the hand can make of this arrangement. A turn by a half is one move, too. */
  const next = s => { const l = [], tap = (...ids) => { let w = { s, c: null }; for (const id of ids) w = P.tap(it, w, id); if (w.c === null || w.c === undefined) l.push(w.s); }; for (const k of turns) { tap('i' + k, 'i' + k); tap('i' + k, 'i' + k, 'i' + k, 'i' + k); } for (const k of loose) { for (const c of range(d.w * d.h)) tap('i' + k, 'p' + c); tap('i' + k, 'm'); if (k < d.t.length) for (const j of range(d.t.length)) if (j !== k) { tap('i' + k, 'i' + j); tap('i' + k, 'r' + j); tap('i' + k, 'l' + j); } } return l; };
  if (truth(ask, was, was)) out.push('it is true from the start'); look(s0); if (!truth(ask, pic(it.answer), was)) out.push('I don’t read its answer as right: ' + JSON.stringify(it.answer)); if (it.trap && truth(ask, pic(it.trap.answer), was)) out.push('the quick answer is right');
  let edge = [s0]; const deep = flag('deep'), many = loose.length * d.w * d.h; for (let k = 0; k < (deep && loose.length <= 2 ? 3 : 2) && out.length < 4; k++) { const all = edge.flatMap(next), part = k === 0 || deep ? all : r.sample(all, Math.min(all.length, many > 30 ? 260 : 500)); edge = []; for (const s of part) if (look(s)) edge.push(s); if (deep && k && edge.length > 3000) edge = r.sample(edge, 3000); }
  /* thrown together: every loose thing somewhere, turned somehow; and the answer with one thing changed */
  for (let k = 0; k < (deep ? 400 : 60) && out.length < 4; k++) { let s = s0; for (const j of r.shuffle(loose)) { const l = r.chance(0.72) ? ['p' + r.int(d.w * d.h)] : j < d.t.length ? ['m', 'i' + r.int(d.t.length), 'r' + r.int(d.t.length), 'l' + r.int(d.t.length)] : ['m'], w = P.tap(it, { s, c: j }, r.pick(l)); if (w.c === null) s = w.s; } for (const j of turns) if (r.chance(0.3)) { const w = P.tap(it, P.tap(it, { s, c: j }, 'i' + j), 'i' + j); s = P.tap(it, w, 'i' + j).s; } look(s); }
  for (const s of next(it.answer).slice(0, deep ? 1e9 : 120)) look(s);
  return out;
}
check.ways = {};
if (started(import.meta.url)) { process.on('exit', () => { for (const [id, w] of Object.entries(check.ways)) console.log(`${id}: ` + Object.entries(w).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${n}`).join(' · ')); }); run('unspoken', 'unspoken', check, { spoil: it => { it.ask = it.ask.replace(/\d+/, x => +x + 1).replace('Every tile', 'Each tile'); } }); }
