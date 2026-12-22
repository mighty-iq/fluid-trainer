/* Second program for "Missing piece" (missing). Written from the picture on the screen; shares no code with the engine.

   The language. A piece has four looks: shape (4), filling (3), size (3, small to large), number (1 to 4). A table is rows of pieces; some places may be blank.
   Every look is explained on its own by one of these sentences, read along the rows or down the columns:
     same everywhere | same along the row | same along the column | the same step each time (up or down, with or without starting again at the end)
     | one step per row or per column | read like a page, one step each time | diagonals | each once per row (and column)
     | another look decides it in the same piece | another look of the piece (or of the row, or of the piece before) decides the step | the piece before decides it
     | the last one: copies the first or the second, is the sum or the difference, the third one if two differ, or depends on whether two looks of the first two are the same
     | every row has the same total | a row begins with the piece that ended the row above, the same or with one look one step on (one sentence for all four looks)
   The cost of a sentence is what one has to keep in mind: every value that is not explained (log2 of the choices), every entry of its little table, and a fixed price for the kind of sentence (PRICE).
   Each of the 144 pieces is put into the gap; the piece that makes the whole table cheapest is the simplest explanation. Its lead over the best other piece is the margin, in bits.

   node checkers/missing.mjs [--n 100] [--ideas a,b] [--levels 1,2] [--part solve|readings|rivals|players|planted|run|why] [--recipe r]     exit 1 if solve, planted or run finds a mistake; `--spoil` shows that */
import { load } from '../tests/load.mjs';
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1]; };
const N = +arg('n', 100), PART = arg('part', 'solve'), ONLY = arg('ideas', ''), LV = arg('levels', '');
const TR = load(), P = TR.places.missing, TYPE = 'missing.figures';
const SIZE = [4, 3, 3, 4], LOOK = ['shape', 'filling', 'size', 'number'];
const NAME = p => !p ? '-' : 'CSTD'[p[0]] + 'o=#'[p[1]] + 'smL'[p[2]] + p[3];
const lg = Math.log2, mod = (a, n) => ((a % n) + n) % n;
const PRICE = { same: 1, line: 1.5, step: 2, wrap: 2.5, page: 4, diag: 4, once: 3, look: 3, lookStep: 4, rowLook: 3.5, before: 4.5, col: 1, last: 3.5, lastIf: 4.5, total: 5, chain: 3, whole: 3, down: 1 };

/* ---------- the table as a player sees it: rows of pieces, 0 = blank, null = gap ---------- */
const table = item => item.data.t.map(r => r.map(c => c === 0 ? 0 : c === null ? null : c.slice()));
const turned = t => t[0].map((_, c) => t.map(r => r[c]));
/* Little tables: the price of the entries a set of observations [key, value] needs; Infinity if it contradicts itself. */
function entries(obs, price) { const m = new Map(); let s = 0; for (const [k, v] of obs) { if (m.has(k)) { if (m.get(k) !== v) return Infinity; } else { m.set(k, v); s += price(v); } } return s; }
const stepPrice = d => d === 0 ? 0.5 : Math.abs(d) === 1 ? 1.5 : 3;
/** All explanations of look f in a full table t: [{ by, bits, on }]; `on` is the look of the same piece it leans on. */
function explain(t, f, handed) {   // handed: every row begins with the whole piece that ended the row above
  const n = SIZE[f], raw = lg(n), R = t.length, C = t[0].length, out = [], put = (by, bits, on = -1) => { if (bits < Infinity) out.push({ by, bits, on }); }, ordered = f > 0;   // shapes have no order: no steps for them
  for (const way of ['along', 'down']) {
    const T = way === 'along' ? t : turned(t), rows = T.length, cols = T[0].length, V = (r, c, g = f) => T[r] && T[r][c] ? T[r][c][g] : null;
    const cells = []; for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) if (T[r][c]) cells.push([r, c]);
    const val = v => raw, others = [0, 1, 2, 3].filter(g => g !== f);
    if (way === 'along') { put('same everywhere', PRICE.same + entries(cells.map(([r, c]) => ['', V(r, c)]), val)); for (const g of others) put(LOOK[g] + ' decides it', PRICE.look + entries(cells.map(([r, c]) => [V(r, c, g), V(r, c)]), val), g); }
    // the first of every row: raw, or a rule of its own, or handed on from the row above
    const firsts = []; for (let r = 0; r < rows; r++) { const c = [...Array(cols).keys()].find(c => T[r][c]); if (c !== undefined) firsts.push([r, c]); }
    const fv = firsts.map(([r, c]) => V(r, c)); let start = fv.length * raw, startBy = '';
    const level = firsts.every(x => x[1] === firsts[0][1]), alt = (b, by) => { if (b < start) { start = b; startBy = by; } };
    if (level) alt(PRICE.same + entries(fv.map(v => ['', v]), val), ', all rows start the same');
    if (fv.length > 2 && level && ordered) { const d = fv.slice(1).map((v, i) => ['', v - fv[i]]); alt(PRICE.step + raw + entries(d, stepPrice), ', the starts go in steps'); alt(PRICE.step + PRICE.wrap + raw + entries(d.map(([k, v]) => [k, mod(v + 1, n) - 1]), stepPrice), ', the starts go in steps, round and round'); }
    if (cols > 1 && rows > 1) { let ok = true, k = 0; for (let r = 1; r < rows; r++) { const a = V(r - 1, cols - 1), b = V(r, 0); if (a === null || b === null || a !== b) ok = false; else k++; } if (ok && k) alt((handed === 0 ? 0 : PRICE.chain) + raw, ', a row begins where the one above ended'); if (handed) alt(raw + stepPrice(handed), ', a row begins one step on from where the one above ended'); }
    const pre = (r, c) => { for (let k = c - 1; k >= 0; k--) if (T[r][k]) return k; return -1; };
    if (way === 'along') { put('nothing explained', cells.length * raw + 1); if (startBy.includes('above')) put(handed ? 'a row begins one step on from where the one above ended, the rest is free' : 'a row begins where the one above ended, the rest is free', start + (cells.length - firsts.length) * raw); }
    const later = cells.map(([r, c]) => [r, c, pre(r, c)]).filter(x => x[2] >= 0);
    if (!later.length) continue;
    const near = later.every(([r, c, p]) => c - p === 1);
    const stepRule = (by, price, key, on) => { if (!ordered) return;   // f = f before + H[key]
      put(`${way}: ${by}${startBy}`, start + price + entries(later.map(([r, c, p]) => [key(r, c, p), (V(r, c) - V(r, p)) / (near ? 1 : c - p)]), stepPrice), on);
      if (near) put(`${way}: ${by}, round and round${startBy}`, start + price + PRICE.wrap + entries(later.map(([r, c, p]) => [key(r, c, p), mod(V(r, c) - V(r, p) + 1, n) - 1]), stepPrice), on);
    };
    if (later.every(([r, c, p]) => V(r, c) === V(r, p))) put(`${way}: the same${startBy}`, start + PRICE.line);
    stepRule('the same step', PRICE.step, () => '');
    stepRule('each row its own step', PRICE.step + 1, r => r);
    if (cols > 2) stepRule('one step per place', PRICE.step + PRICE.col, (r, c) => c);
    if (f > 1) for (const g of others) { stepRule(LOOK[g] + ' of the one before decides the step', PRICE.lookStep, (r, c, p) => V(r, p, g)); stepRule(LOOK[g] + ' decides the step', PRICE.lookStep, (r, c) => V(r, c, g), g); }
    if (f > 1) stepRule('its own value decides the step', PRICE.lookStep, (r, c, p) => V(r, p));
    for (const g of others) put(`${way}: ${LOOK[g]} of the one before decides it${startBy}`, start + PRICE.before + entries(later.map(([r, c, p]) => [V(r, p, g), V(r, c)]), val));
    if (rows > 1 && cols > 1 && way === 'along') {   // like a page
      const d = cells.slice(1).map(([r, c], i) => V(r, c) - V(...cells[i])); if (ordered && cells.length === rows * cols) { put('page: one step each time', PRICE.page + raw + entries(d.map(x => ['', x]), stepPrice)); put('page: one step each time, round and round', PRICE.page + PRICE.wrap + raw + entries(d.map(x => ['', mod(x + 1, n) - 1]), stepPrice)); }
      if (cells.length === rows * cols && cols === 3) for (const k of [2, 4]) put(`page: the same ${k === 2 ? 'two' : 'four'} again and again`, PRICE.page + entries(cells.map(([r, c]) => [(r * cols + c) % k, V(r, c)]), val));
      if (rows === 3 && cols === 3) for (const s of [1, 2]) put('diagonals ' + (s === 1 ? '\\' : '/'), PRICE.diag + entries(cells.map(([r, c]) => [(r * (3 - s) + c) % 3, V(r, c)]), val));
    }
    if (cols === 3 && cells.length === rows * 3) {
      const key = r => [0, 1, 2].map(c => V(r, c)).sort().join(''), k0 = key(0); let same = true, order = 0; for (let r = 0; r < rows; r++) { if (key(r) !== k0) same = false; }
      const kinds = new Set(k0).size, perms = kinds === 3 ? 6 : kinds === 2 ? 3 : 1; if (same && kinds > 1) put(`${way}: the same ${kinds === 3 ? 'three' : 'two and one'} in every row`, PRICE.once + (kinds === 3 && n === 3 ? 1 : kinds * raw) + rows * lg(perms));
      // rules for the last one; the first two are kept in mind as cheaply as they allow
      const two = T.map(r => r.slice(0, 2)), first2 = twoBits(two, f), rs = [...Array(rows).keys()];
      const side = way === 'down' ? PRICE.down : 0, last = (by, price, fn) => { if (rs.every(r => fn(r) === V(r, 2))) put(`${way}: the last one ${by}`, first2 + price + side); };
      last('copies the first', PRICE.last, r => V(r, 0)); last('copies the second', PRICE.last, r => V(r, 1));
      if (f === 3) { last('is the sum', PRICE.last + 0.5, r => V(r, 0) + V(r, 1)); last('is the difference', PRICE.last + 0.5, r => Math.abs(V(r, 0) - V(r, 1))); const s = V(0, 0) + V(0, 1) + V(0, 2); last(`makes the row ${s}`, PRICE.total + 1, r => s - V(r, 0) - V(r, 1)); }
      last('is the third if two differ, else the same', PRICE.lastIf + 1, r => V(r, 0) === V(r, 1) ? V(r, 0) : n === 3 ? 3 - V(r, 0) - V(r, 1) : -1);
      const by = (name, price, k) => put(`${way}: the last one: ${name}`, first2 + price + side + entries(rs.map(r => [k(r), V(r, 2)]), val));
      by('always the same', PRICE.last, () => '');
      for (const g of [0, 1, 2, 3]) { by(`do the first two have the same ${LOOK[g]}?`, PRICE.lastIf, r => V(r, 0, g) === V(r, 1, g)); by(`${LOOK[g]} of the first decides`, PRICE.lastIf, r => V(r, 0, g)); by(`${LOOK[g]} of the second decides`, PRICE.lastIf, r => V(r, 1, g)); }
      by('do the first two have more?', PRICE.lastIf + 0.5, r => Math.sign(V(r, 0, 3) - V(r, 1, 3))); by('which of the first two is larger?', PRICE.lastIf + 0.5, r => Math.sign(V(r, 0, 2) - V(r, 1, 2)));
    }
  }
  return out;
}
/* Four sentences for the four looks, cheapest together. Two looks may not explain each other in a circle. */
const PLANS = []; for (let k = 0; k < 256; k++) { const on = [k & 3, k >> 2 & 3, k >> 4 & 3, k >> 6 & 3].map((x, f) => x === f ? -1 : x); let ok = true; for (let f = 0; f < 4; f++) { let g = on[f], j = 0; while (g >= 0 && j++ < 5) g = on[g]; if (g >= 0) ok = false; } if (ok) PLANS.push(on); }
/* Does every row begin with the piece that ended the row above, the same or with one look (never the shape) one step on? The step for every look, or null. */
const handedOn = t => { if (t.length < 3 || t[0].length < 3) return null; let d = null; for (let i = 1; i < t.length; i++) { const a = t[i - 1][t[i].length - 1], b = t[i][0]; if (!a || !b) return null; const e = b.map((v, f) => v - a[f]); if (d && e.join() !== d.join()) return null; d = e; } return d[0] === 0 && d.reduce((x, y) => x + Math.abs(y), 0) < 2 ? d : null; };
function whole(t) { const hand = handedOn(t);
  const best = [0, 1, 2, 3].map(f => { const m = {}; for (const e of explain(t, f, hand ? hand[f] : null)) if (!m[e.on] || e.bits < m[e.on].bits) m[e.on] = e; return m; });
  let low = { bits: 999 }; for (const on of PLANS) { let bits = 0; for (let f = 0; f < 4; f++) bits += best[f][on[f]] ? best[f][on[f]].bits : 999; if (bits < low.bits) low = { bits, by: on.map((g, f) => best[f][g]) }; }
  if (hand) low.bits += PRICE.whole + (hand.some(x => x) ? 1 : 0); return low;
}
/** What the first two columns cost, by the short sentences only. */
function twoBits(two, f) { const raw = lg(SIZE[f]), rows = two.length, col = c => two.map(r => r[c][f]); let best = 2 * rows * raw; const try_ = b => { if (b < best) best = b; };
  const one = v => Math.min(rows * raw, PRICE.same + entries(v.map(x => ['', x]), () => raw)); const a = one(col(0)); try_(a + one(col(1))); if (two.every(r => r[0][f] === r[1][f])) try_(a + PRICE.line);
  try_(a + PRICE.step + entries(two.map(r => ['', r[1][f] - r[0][f]]), stepPrice)); return best; }
const PIECES = []; for (let a = 0; a < 4; a++) for (let b = 0; b < 3; b++) for (let c = 0; c < 3; c++) for (let d = 1; d <= 4; d++) PIECES.push([a, b, c, d]);
/** All pieces with the price of the table they complete, cheapest first. */
function solve(item, t0) {
  const t = t0 || table(item), [r, c] = item.data.gap, out = [];
  for (const p of PIECES) { t[r][c] = p; out.push({ p, bits: whole(t).bits }); }
  t[r][c] = null; return out.sort((a, b) => a.bits - b.bits);
}
/** True if the sentence behind piece x says nothing about the gap: x and another piece that differs from it in one look only cost the same, and neither is the app's. */
const free = (s, x, app) => s.some(y => y !== x && Math.abs(y.bits - x.bits) < 0.01 && y.p.filter((v, f) => v !== x.p[f]).length === 1 && y.p.join() !== app.join());
const reasons = (item, p) => { const t = table(item), [r, c] = item.data.gap; t[r][c] = p; return whole(t).by.map((e, f) => LOOK[f] + ': ' + e.by + ' ' + e.bits.toFixed(1)).join(' | '); };
const show = item => table(item).map(r => '    ' + r.map(c => c === null ? ' ?? ' : c === 0 ? ' .  ' : NAME(c)).join('  ')).join('\n');

/* ---------- the puzzles ---------- */
function* puzzles(n) { for (const i of P.ideas) { if (ONLY && !ONLY.split(',').includes(i.id)) continue; for (let l = i.lv[0]; l <= i.lv[1]; l++) { if (LV && !LV.split(',').includes('' + l)) continue; for (let s = 1; s <= n; s++) { const it = TR.make(TYPE, i.id, l, s); if (it) yield it; else console.log('no puzzle', i.id, l, s); } } } }
const scripts = () => ONLY || LV ? [] : [...Object.keys(P.script), 'controls'].map(n => TR.scripted(TYPE, n));
const pair = l => Math.ceil(l / 2) * 2 - 1 + '-' + Math.ceil(l / 2) * 2, add = (o, k, n = 1) => { o[k] = (o[k] || 0) + n; };
export { TR, P, table, explain, solve, reasons, show, puzzles, scripts, NAME, PIECES };
if (!(process.argv[1] || "").endsWith('missing.mjs')) { /* used as a library */ } else {
const list = arg('recipe') ? [TR.remake(arg('recipe'))] : [...scripts(), ...puzzles(N)];
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
if (process.argv.includes('--spoil')) { const it = list[list.length - 1]; it.answer = it.answer.slice(); it.answer[3] = it.answer[3] % 4 + 1; }
if (PART === 'solve') {
  const by = {}, eg = {}; let bad = 0;
  for (const it of list) { const k = it.idea + ' L' + it.level, s = solve(it), b = by[k] = by[k] || { n: 0, other: 0, tie: 0, near: 0, margin: [] }; b.n++; const mine = s.find(x => eq(x.p, it.answer)), rival = s.find(x => !eq(x.p, it.answer) && !free(s, x, it.answer)), m = rival ? rival.bits - mine.bits : 99; b.margin.push(m);
    if (!P.judge(it, it.answer).right) { console.log('own answer judged wrong', it.recipe); bad++; }
    if (m < -0.01) { b.other++; bad++; (eg[k] = eg[k] || []).push([m, it, rival.p]); } else if (m < 0.01) { b.tie++; bad++; (eg[k] = eg[k] || []).push([m, it, rival.p]); } else if (m < 1.5) { b.near++; (eg[k] = eg[k] || []).push([m, it, rival.p]); } }
  console.log('idea | n | another piece is cheaper | tie | lead under 1.5 bits | lead: least, median'); for (const k in by) { const b = by[k]; b.margin.sort((x, y) => x - y); console.log(k.padEnd(16), b.n, b.other, b.tie, b.near, b.margin[0].toFixed(1), b.margin[b.margin.length >> 1].toFixed(1)); }
  for (const k in eg) for (const [m, it, p] of eg[k].sort((a, b) => a[0] - b[0]).slice(0, +arg('show', 2))) console.log(`\n${it.recipe}  lead ${m.toFixed(1)}  app ${NAME(it.answer)}  other ${NAME(p)}\n${show(it)}\n    app:   ${reasons(it, it.answer)}\n    other: ${reasons(it, p)}`);
  console.log(`\n${list.length} puzzles, ${bad} where the app's piece is not the cheapest`); if (bad) process.exitCode = 1;
}
/* Named readings: what an honest player may say after looking at one look of the pieces. Each returns the value it wants in the gap, or null if it does not fit everything that is visible.
   A table a reading needs may only use entries that the visible rows show; at least two visible rows (or pieces) must confirm it. */
const READ = (() => {
  const L = {}, whole3 = rows => rows.length > 2 && rows.every(r => r.length === 3 && r.every(c => c !== 0));
  const forLast = (name, fn, only) => { L[name] = (T, f) => { if (!whole3(T) || (only && !only.includes(f))) return null; const n = SIZE[f], gap = T.findIndex(r => r.includes(null)), g = T[gap].indexOf(null), low = f === 3 ? 1 : 0; const seen = T.filter((_, i) => i !== gap);
    const st = fn(seen, f); if (!st) return null; const fits = []; for (let v = low; v < low + n; v++) { const row = T[gap].map(c => c === null ? null : c); const val = (c, h) => row[c] === null ? (h === f ? v : undefined) : row[c][h]; const w = st(val); if (w !== undefined && w !== null && w === val(2, f)) fits.push(v); }
    return fits.length === 1 ? fits[0] : null; }; };
  const rowVal = r => (c, h) => r[c][h];
  const fixed = (name, rule, only) => forLast(name, (seen, f) => seen.every(r => rule(rowVal(r), f) === r[2][f]) ? val => rule(val, f) : null, only);
  fixed('last = first + second', (v, f) => v(0, f) + v(1, f), [3]);
  fixed('last = difference of the two', (v, f) => Math.abs(v(0, f) - v(1, f)), [3]);
  fixed('last = the first again', (v, f) => v(0, f)); fixed('last = the second again', (v, f) => v(1, f));
  fixed('last = the same if two are the same, else the third', (v, f) => v(0, f) === undefined || v(1, f) === undefined ? undefined : v(0, f) === v(1, f) ? v(0, f) : 3 - v(0, f) - v(1, f), [1, 2]);
  forLast('row total stays the same', (seen, f) => { const s = seen[0][0][f] + seen[0][1][f] + seen[0][2][f]; return seen.every(r => r[0][f] + r[1][f] + r[2][f] === s) ? v => s - v(0, f) - v(1, f) : null; }, [3]);
  const ask = (name, key, only) => forLast(name, (seen, f) => { const m = new Map(), n = new Map(); for (const r of seen) { const k = key(rowVal(r), f); if (m.has(k) && m.get(k) !== r[2][f]) return null; m.set(k, r[2][f]); n.set(k, (n.get(k) || 0) + 1); } if (new Set(m.values()).size < 2) return null; if (seen.length - m.size < 2 && !/together/.test(name)) return null; return v => { const k = key(v, f); return m.has(k) && (n.get(k) > 1 || !/together/.test(name)) ? m.get(k) : undefined; }; }, only);
  for (const g of [0, 1, 2, 3]) { ask(`last: do the first two have the same ${LOOK[g]}?`, v => v(0, g) === undefined || v(1, g) === undefined ? 'x' : v(0, g) === v(1, g)); ask(`last: ${LOOK[g]} of the first decides`, v => v(0, g)); ask(`last: ${LOOK[g]} of the second decides`, v => v(1, g)); ask(`last: the two ${LOOK[g]}s together decide, in any order`, v => v(0, g) === undefined || v(1, g) === undefined ? 'x' : [v(0, g), v(1, g)].sort().join());
    for (let x = g === 3 ? 1 : 0; x < SIZE[g] + (g === 3 ? 1 : 0); x++) { ask(`last: is there one with ${LOOK[g]} ${x} among the first two?`, v => v(0, g) === x || v(1, g) === x); } }
  L['the first two are always the same'] = (T, f) => { if (!whole3(T)) return null; const r = T.find(r => r.includes(null)), i = r.indexOf(null), rest = T.filter(q => q !== r); if (i > 1 || !rest.every(q => q[0][f] === q[1][f]) || new Set(rest.map(q => q[0][f])).size < 2) return null; return r[1 - i][f]; };
  L['the same four again and again, like a page'] = (T, f) => { if (T[0].length !== 3 || T.some(r => r.includes(0))) return null; const l = T.flat(), i = l.indexOf(null), m = {}; for (let k = 0; k < l.length; k++) if (k !== i) { if (m[k % 4] !== undefined && m[k % 4] !== l[k][f]) return null; m[k % 4] = l[k][f]; } return new Set(Object.values(m)).size > 1 && m[i % 4] !== undefined ? m[i % 4] : null; };
  L['every row goes its own even step'] = (T, f) => { if (f === 0) return null; let want = null, k = 0; for (const r of T) { const i = r.indexOf(null), v = r.map(c => c ? c[f] : null); if (r.length !== 3 || r.includes(0)) return null; if (i < 0) { if (v[1] - v[0] !== v[2] - v[1]) return null; k++; } else want = i === 0 ? 2 * v[1] - v[2] : i === 2 ? 2 * v[1] - v[0] : Number.isInteger((v[0] + v[2]) / 2) ? (v[0] + v[2]) / 2 : null; } const low = f === 3 ? 1 : 0; return k > 1 && want !== null && want >= low && want < low + SIZE[f] ? want : null; };
  L['every row goes its own step, round and round'] = (T, f) => { if (f === 0) return null; const n = SIZE[f], low = f === 3 ? 1 : 0; let want = null, k = 0; for (const r of T) { const i = r.indexOf(null), v = r.map(c => c ? c[f] : null); if (r.length !== 3 || r.includes(0)) return null; if (i < 0) { if (mod(v[1] - v[0], n) !== mod(v[2] - v[1], n)) return null; k++; } else { const w = []; for (let x = low; x < low + n; x++) { const u = v.slice(); u[i] = x; if (mod(u[1] - u[0], n) === mod(u[2] - u[1], n)) w.push(x); } if (w.length !== 1) return null; want = w[0]; } } return k > 1 ? want : null; };
  L['the same three in every row'] = (T, f) => { if (T[0].length !== 3) return null; const full = T.filter(r => !r.includes(null) && !r.includes(0)).map(r => r.map(c => c[f]).sort()); if (full.length < 2 || full.some(k => k.join() !== full[0].join()) || new Set(full[0]).size < 2) return null; const g = T.find(r => r.includes(null)); if (!g || g.includes(0)) return null; const left = full[0].slice(); for (const c of g) if (c) { const i = left.indexOf(c[f]); if (i < 0) return null; left.splice(i, 1); } return left.length === 1 ? left[0] : null; };
  return L;
})();
if (PART === 'readings') {
  const by = {}, eg = {}, tot = {}, hit = {}, deep = {};
  for (const it of list) { const t = table(it); add(tot, it.idea); const wrong = [];
    for (const f of [0, 1, 2, 3]) for (const way of ['row', 'column']) { const T = way === 'row' ? t : turned(t); for (const n in READ) { const v = READ[n](T, f); if (v === null || v === undefined || v === it.answer[f]) continue; wrong.push([way, f, n, v]); } }
    if (wrong.length) add(hit, it.idea); if (wrong.some(w => w[0] === 'row')) add(deep, it.idea);
    const seen = new Set(); for (const [way, f, n, v] of wrong) { const k = `${it.idea} | ${way}, ${LOOK[f]}: ${n.replace(/ \d among/, ' x among')}`; if (seen.has(k)) continue; seen.add(k); add(by, k); (eg[k] = eg[k] || []).push(`${it.recipe} wants ${LOOK[f]} ${v}, app ${NAME(it.answer)}`); } }
  console.log('idea | puzzles | with a named reading that fits everything and says something else | read along the rows');
  for (const k in tot) { console.log(k.padEnd(12), tot[k], hit[k] || 0, deep[k] || 0); for (const [q, n] of Object.entries(by).filter(x => x[0].startsWith(k + ' |')).sort((a, b) => b[1] - a[1]).slice(0, +arg('show', 6))) console.log(`     ${n}  ${q.split(' | ')[1]}   ${eg[q].slice(0, 2).join(' ; ')}`); }
}
/* Players: they do not think, or only a little. None looks at item.answer except the last two, who get part of it as a gift. */
if (PART === 'players') {
  const rnd = seed => { let x = (seed * 2654435761) >>> 0 || 1; return n => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x % n; }; };
  const clamp = p => p.map((v, f) => { const low = f === 3 ? 1 : 0; return low + mod(v - low, SIZE[f]); });
  const at = (t, r, c) => t[r] && t[r][c] ? t[r][c] : null, all = t => t.flat().filter(c => c);
  const mode = (l, least) => { if (!l.length) return 1; const m = new Map(); for (const x of l) m.set(x, (m.get(x) || 0) + 1); return [...m].sort((a, b) => least ? a[1] - b[1] : b[1] - a[1])[0][0]; };
  const line = (t, r, c, f) => { const row = t[r].filter(x => x).map(x => x[f]), col = t.map(x => x[c]).filter(x => x).map(x => x[f]); return row.length && new Set(row).size === 1 ? row[0] : col.length && new Set(col).size === 1 ? col[0] : null; };
  const pick = v => [0, 1, 2, 3].map(v);
  const near = (t, r, c) => at(t, r, c - 1) || at(t, r, c + 1) || at(t, r - 1, c) || at(t, r + 1, c) || all(t)[0];
  const change = (t, r, c, q) => { const L = at(t, r, c - 1), A = at(t, q, c), B = at(t, q, c - 1); if (L && A && B) return clamp(pick(f => L[f] + A[f] - B[f])); const R = at(t, r, c + 1), D = at(t, q, c + 1); if (R && A && D) return clamp(pick(f => R[f] + A[f] - D[f])); return near(t, r, c); };
  const PL = {
    'touches nothing: what stands in the gap at the start': it => P.value(it, P.start(it)),
    'copies the piece to the left (or right)': (it, t, r, c) => near(t, r, c),
    'copies the piece above (or below)': (it, t, r, c) => at(t, r - 1, c) || at(t, r + 1, c) || near(t, r, c),
    'the most common value of every look': (it, t) => pick(f => mode(all(t).map(x => x[f]))),
    'the rarest value of every look': (it, t) => pick(f => mode(all(t).map(x => x[f]), true)),
    'the most common value in this column': (it, t, r, c) => pick(f => mode(t.map(x => x[c]).filter(x => x).map(x => x[f]))),
    'the most common value in this row': (it, t, r) => pick(f => mode(t[r].filter(x => x).map(x => x[f]))),
    'repeats the change of the row above (next row if there is none)': (it, t, r, c) => change(t, r, c, r > 0 ? r - 1 : r + 1),
    'repeats the change of the first row': (it, t, r, c) => change(t, r, c, r === 0 ? 1 : 0),
    'repeats the last change in this row': (it, t, r, c) => { const a = at(t, r, c - 1), b = at(t, r, c - 2), d = at(t, r, c + 1), e = at(t, r, c + 2); return a && b ? clamp(pick(f => 2 * a[f] - b[f])) : d && e ? clamp(pick(f => 2 * d[f] - e[f])) : a && d ? pick(f => Math.round((a[f] + d[f]) / 2)) : change(t, r, c, r > 0 ? r - 1 : r + 1); },
    'shape from the row, all else from the row above': (it, t, r, c) => { const n = near(t, r, c), a = at(t, r - 1, c) || at(t, r + 1, c) || n; return [n[0], a[1], a[2], a[3]]; },
    'same along the row or the column, else the most common': (it, t, r, c) => pick(f => line(t, r, c, f) ?? mode(all(t).map(x => x[f]))),
    'same along the row or the column, else a value the row lacks': (it, t, r, c, R) => pick(f => { const v = line(t, r, c, f); if (v !== null) return v; const have = t[r].filter(x => x).map(x => x[f]), l = [...new Set(all(t).map(x => x[f]))].filter(x => !have.includes(x)); return l.length ? l[R(l.length)] : have[0]; }),
    'same along the row or the column, else the change of the row above': (it, t, r, c) => { const z = change(t, r, c, r > 0 ? r - 1 : r + 1); return pick(f => line(t, r, c, f) ?? z[f]); },
    'copies the end of the row above or the start of the row below': (it, t, r, c) => c === 0 ? at(t, r - 1, t[r].length - 1) || near(t, r, c) : at(t, r + 1, 0) || near(t, r, c),
    'the last column always looks the same: copies it, a coin for what differs': (it, t, r, c, R) => pick(f => { const l = [...new Set(t.map(x => x[c]).filter(x => x).map(x => x[f]))]; return l[R(l.length)]; }),
    'gift: three looks right, the fourth by luck from the table': (it, t, r, c, R) => { const f = R(4), a = it.answer.slice(), l = [...new Set(all(t).map(x => x[f]))]; a[f] = l[R(l.length)]; return a; },
    'gift: the hardest look by luck, the others right': (it, t, r, c, R) => { const a = it.answer.slice(); let F = 0, top = -1; const g = table(it); g[r][c] = it.answer; const w = whole(g).by; for (let f = 0; f < 4; f++) if (w[f].bits > top) { top = w[f].bits; F = f; } const l = [...new Set(t.map(x => x[c]).filter(x => x).map(x => x[F]))]; a[F] = l[R(l.length)]; return a; },
  };
  const pairs = ['1-2', '3-4', '5-6', '7-8', '9-10', '11-12'], S = {}, T = {}, I = {};
  for (const it of list) { if (it.idea[0] === '_') continue; const k = pair(it.level), t = table(it), [r, c] = it.data.gap; add(T, k); add(I, it.idea); for (const n in PL) { const o = PL[n](it, t, r, c, rnd(it.seed + it.level * 7919 + n.length)); if (o && P.judge(it, o).right) { add(S, n + '|' + k); add(S, n + '/' + it.idea); } } }
  console.log('| player | ' + pairs.join(' | ') + ' | by idea |'); for (const n in PL) console.log('| ' + n + ' | ' + pairs.map(k => Math.round(100 * (S[n + '|' + k] || 0) / T[k])).join(' | ') + ' | ' + Object.keys(I).map(i => [i, Math.round(100 * (S[n + '/' + i] || 0) / I[i])]).filter(x => x[1]).map(x => x.join(' ')).join(', ') + ' |');
  const gaps = {}; for (const it of list) { const k = it.idea; (gaps[k] = gaps[k] || {}); add(gaps[k], 'r' + (it.data.gap[0] + 1) + 'c' + (it.data.gap[1] + 1)); } console.log('\nwhere the gap is'); for (const k in gaps) console.log(k.padEnd(12), JSON.stringify(gaps[k]));
}
/* Planted mistakes: one look of the answer, or of one visible piece that the answer leans on, is changed; the solver must notice. */
if (PART === 'planted') {
  let made = 0, found = 0; const miss = [];
  for (const it of list) { const x = TR.clone(it), f = (it.seed + it.level) % 4, low = f === 3 ? 1 : 0, d = 1 + it.seed % (SIZE[f] - 1); const s0 = solve(it); if (!eq(s0[0].p, it.answer) || s0[1].bits - s0[0].bits < 0.01) continue;   // already on the list of `solve`
    x.answer[f] = low + mod(x.answer[f] - low + d, SIZE[f]); made++; if (!eq(solve(x)[0].p, x.answer)) found++; else miss.push(it.recipe); }
  console.log(`planted ${made}, found ${found}`, miss.slice(0, 5)); if (found < 0.99 * made) process.exitCode = 1;
}
/* The run: does it end where it should, is the sentence true? Tries: the answer, the trap, the untaught habit, the start, and every piece that is wrong in one look. */
if (PART === 'run') {
  const F = { shape: 0, filling: 1, size: 2, number: 3 }, UP = { darker: [1, 1], lighter: [1, -1], bigger: [2, 1], smaller: [2, -1], 'one more': [3, 1], 'one fewer': [3, -1] }, NUM = 'zero one two three four five six seven eight nine ten eleven twelve'.split(' ');
  const same = l => new Set(l).size < 2, lineOf = (t, dir, k) => dir === 'Row' ? t[k] : t.map(r => r[k]);
  /* true: the line obeys the sentence, false: it does not, null: this program does not know the sentence */
  const obeys = (rule, l, dir) => { let m; const at = f => l.map(c => c ? c[f] : null), seen = f => at(f).filter(x => x !== null);
    if ((m = /^one (\w+) for the whole/.exec(rule)) || (m = /^the same (\w+) in this/.exec(rule)) || (m = /^the same (\w+) everywhere/.exec(rule))) return same(seen(F[m[1]]));
    if ((m = /^the last has the (first|second) one’s (\w+)/.exec(rule))) { const v = at(F[m[2]]); return v[2] === v[m[1] === 'first' ? 0 : 1]; }
    if ((m = /^(.+) each time(, going down)?$/.exec(rule)) && UP[m[1]]) { const [f, d] = UP[m[1]], v = at(f), b = v.findIndex(x => x !== null); return v.every((x, i) => x === null || x === v[b] + (i - b) * d); }
    if ((m = /^the last is (.+) than the second$/i.exec(rule)) && UP[m[1]]) { const [f, d] = UP[m[1]], v = at(f); return v[2] === v[1] + d; }
    if ((m = /^the last has one (more|fewer) than the second$/i.exec(rule))) { const v = at(3); return v[2] === v[1] + (m[1] === 'more' ? 1 : -1); }
    if (/^the last is the difference$/i.test(rule)) { const v = at(3); return Math.abs(v[0] - v[1]) === v[2]; }
    if (/^even steps in every (row|column)$/i.test(rule)) { return [1, 2, 3].some(f => { const v = at(f); return v[1] - v[0] === v[2] - v[1]; }) && null; }
    if (/^the first two together make the last$/i.test(rule)) { const v = at(3); return v[0] + v[1] === v[2]; }
    if (/^the first without the second makes the last$/i.test(rule)) { const v = at(3); return v[0] - v[1] === v[2]; }
    if ((m = /^(\w+) in every (row|column)$/.exec(rule)) && NUM.includes(m[1])) return seen(3).reduce((a, b) => a + b, 0) === NUM.indexOf(m[1]);
    if ((m = /^each (\w+) once in a/.exec(rule))) { const v = seen(F[m[1]]); return new Set(v).size === v.length; }
    return null; };
  const ends = {}, wrong = {}, eg = {}, own = {}; let n = 0, known = 0, unknown = {}; const w = (k, t) => { add(wrong, k); (eg[k] = eg[k] || []).push(t); };
  for (const it of list) { const t = table(it), [r, c] = it.data.gap, tries = [['answer', it.answer], ['start', P.value(it, P.start(it))]]; if (it.trap) tries.push(['trap', it.trap.answer]); if (it.law && it.law.without) tries.push(['habit', it.law.without]);
    for (let f = 0; f < 4; f++) for (let d = 1; d < SIZE[f]; d++) { const a = it.answer.slice(), low = f === 3 ? 1 : 0; a[f] = low + mod(a[f] - low + d, SIZE[f]); tries.push(['one look wrong: ' + LOOK[f], a]); }
    for (const [kind, a] of tries) { n++; const v = P.run(it, a, P.fill(it, a)), ok = eq(a, it.answer), tag = `${it.recipe} ${NAME(a)} for ${NAME(it.answer)}: ${v.end} ${v.say}`; add(ends, kind + ' -> ' + v.end);
      if ((v.end === 'right') !== ok || P.judge(it, a).right !== ok) w('end', tag); if (v.say.split(/\s+/).length > 14) w('longer than 14 words', tag);
      if (v.end !== 'breaks') { if (v.steps.some(s => !s.ok)) w('a bad step without a break', tag); continue; }
      const last = v.steps[v.steps.length - 1], m = /^(?:Your piece says: (.+)\.|“(.+)”\?) (Row|Column) (\d+) says no\.$/.exec(v.say), q = P.refuted(it, a); if (!m) { w('sentence not understood', tag); continue; }
      const rc = /^r(\d+)c(\d+)$/.exec(last.at); if (last.ok || v.steps.slice(0, -1).some(s => !s.ok) || !rc) { w('does not stop at one bad step', tag); continue; } if (!q || q.at !== last.at) w('refuted() names another place', tag);
      const R = +rc[1], C = +rc[2]; if (!t[R][C]) w('stops at a place without a piece', tag); if ((m[3] === 'Row' ? R : C) !== m[4] - 1) w('names another line than the one it stops in', tag);
      const rule = m[1] || m[2], bad = obeys(rule, lineOf(t, m[3], m[4] - 1)), g = table(it); g[r][c] = a; const mine = obeys(rule, lineOf(g, m[3], m[3] === 'Row' ? r : c), m[3]);
      if (bad === null) { add(unknown, rule.replace(/\b(circle|square|triangle|diamond)s?\b/g, 'X').replace(/\b(ones|pairs|threes|fours)\b/g, 'K')); continue; } known++;
      if (/everywhere/.test(rule)) { const f = F[/same (\w+)/.exec(rule)[1]]; if (t.slice(0, 1).flat().concat(lineOf(t, m[3], m[4] - 1)).filter(x => x).every(x => x[f] === a[f])) w('the named line does not contradict the rule', tag); continue; }
      if (bad) w('the named line does not contradict the rule', tag); add(own, kind); if (mine === false) { w('the piece does not say this in its own line', tag); add(own, kind + ' !'); } } }
  console.log(`${n} runs`, ends); console.log(`${known} sentences checked word by word, ${Object.values(unknown).reduce((a, b) => a + b, 0)} about other rules, not checked:`, Object.entries(unknown).sort((a, b) => b[1] - a[1]).slice(0, 12)); console.log('checked in the own line, by kind of try (! = false there)', own); console.log('mistakes', wrong); for (const k in eg) console.log(k + '\n  ' + eg[k].slice(0, 6).join('\n  ')); if (Object.keys(wrong).length) process.exitCode = 1;
}
/* Rivals: other pieces that an explained table allows, within `--within` bits of the app's piece (default 3); which sentence differs. */
if (PART === 'rivals') {
  const W = +arg('within', 3), by = {}, eg = {}, tot = {};
  for (const it of list) { add(tot, it.idea); const t = table(it), [r, c] = it.data.gap, s = solve(it), mine = s.find(x => eq(x.p, it.answer)); t[r][c] = it.answer; const A = whole(t).by; const seen = new Set();
    for (const x of s) { if (eq(x.p, it.answer) || x.bits > mine.bits + W) continue; t[r][c] = x.p; const B = whole(t).by; const d = [0, 1, 2, 3].filter(f => B[f].by !== A[f].by); if (d.some(f => /free|nothing/.test(B[f].by)) || !d.length) continue; const text = d.map(f => LOOK[f] + ': ' + B[f].by.replace(/,.*/, '')).join(' & '), k = it.idea + ' | ' + text; if (seen.has(text)) continue; seen.add(text); add(by, k); if (seen.size === 1) add(tot, it.idea + '!'); (eg[k] = eg[k] || []).push([x.bits - mine.bits, it, x.p]); } }
  for (const k in tot) if (!k.endsWith('!')) { console.log(`${k}: ${tot[k]} puzzles, ${tot[k + '!'] || 0} with a rival within ${W} bits`); for (const [q, n] of Object.entries(by).filter(x => x[0].startsWith(k + ' |')).sort((a, b) => b[1] - a[1]).slice(0, 5)) { const e = eg[q].sort((a, b) => a[0] - b[0])[0]; console.log(`   ${n}  ${q.split(' | ')[1]}   e.g. ${e[1].recipe} other ${NAME(e[2])} app ${NAME(e[1].answer)} (${e[0].toFixed(1)})`); } }
}
if (PART === 'why') for (const it of list) { console.log(it.recipe + '\n' + show(it) + '\n app ' + NAME(it.answer) + ' ' + it.data.why); for (const s of solve(it).slice(0, 4)) console.log('  ', NAME(s.p), s.bits.toFixed(1), reasons(it, s.p)); }
}
