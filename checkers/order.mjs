/* Second program for "Give the order" (order.grids). Written from the words on the cards and the state on screen; shares no code with the engine.

   The language. A picture is a square of cells; a cell is empty or holds a piece (black, blue, orange, green). The lamp burns at one side and stays there.
   A card is one change of the whole picture:
     slide to D            every piece moves toward wall D until the wall or another piece stops it; order along the line is kept
     slide to the lamp     the same, D = the lamp's side            slide away from the lamp   D = the side across
     slide to the fullest side   D = the side whose outermost row or column holds the most pieces (tie: left open by the words)
     left and right swap / top and bottom swap   mirror picture     quarter turn right, half turn   the whole picture turns, the lamp stays
     the top row / the left column / the lamp's side goes away      this one line is emptied, nothing moves up
     full and empty swap   every cell                               C goes away, all become C, two colours swap: pieces only, empty cells stay
     the most common       the colour with the most pieces (tie: left open by the words)
     each gets a twin D    a copy in the next cell toward D, if there is a cell and it is empty; copies are not copied again
     bottom mirrors top    the lower half is overwritten by the upper half upside down; a middle row stays
   An order is a row of 1 to 4 cards, a card may come twice. The simplest explanation is the shortest order that turns every before into its after.

   node checkers/order.mjs [--n 100] [--ideas a,b] [--levels 1,2] [--part solve|longer|readings|planted|players|run|facts]
   Ends with exit code 1 if solve, run or planted finds a mistake; `--spoil` breaks one answer on purpose to show that. */
import { load } from '../tests/load.mjs';
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1]; };
const N = +arg('n', 100), PART = arg('part', 'solve'), ONLY = arg('ideas', ''), LV = arg('levels', '');
const TR = load(), P = TR.places.order, TYPE = 'order.grids';

/* ---------- pictures ---------- */
const parse = t => { const r = t.split('/'); return { n: r.length, m: r[0].length, s: r.join('') }; };
const LINES = {};
const lines = (n, m, D) => LINES[n + ',' + m + D] || (LINES[n + ',' + m + D] = (() => {      // cells of each line, the wall first
  const out = [], at = (r, c) => r * m + c;
  if (D === 'left' || D === 'right') for (let r = 0; r < n; r++) { const l = []; for (let c = 0; c < m; c++) l.push(at(r, D === 'left' ? c : m - 1 - c)); out.push(l); }
  else for (let c = 0; c < m; c++) { const l = []; for (let r = 0; r < n; r++) l.push(at(D === 'top' ? r : n - 1 - r, c)); out.push(l); }
  return out;
})());
const ACROSS = { left: 'right', right: 'left', top: 'bottom', bottom: 'top' }, SIDES = ['left', 'right', 'top', 'bottom'];
const remap = (g, from) => { let s = ''; for (let i = 0; i < g.s.length; i++) s += g.s[from(Math.floor(i / g.m), i % g.m)]; return s; };
const edge = (g, D) => lines(g.n, g.m, D).map(l => l[0]);
const count = g => { const k = {}; for (const c of g.s) if (c !== '.') k[c] = (k[c] || 0) + 1; return k; };
const tops = k => { const b = Math.max(0, ...Object.values(k)); return Object.keys(k).filter(c => k[c] === b && b > 0); };
const slide = (g, D) => { const a = Array(g.s.length).fill('.'); for (const l of lines(g.n, g.m, D)) { let j = 0; for (const i of l) if (g.s[i] !== '.') a[l[j++]] = g.s[i]; } return a.join(''); };
const crowdSides = (g, half) => { const k = {}; for (const D of SIDES) { k[D] = 0; for (const l of lines(g.n, g.m, D)) for (let j = 0; j < (half ? Math.floor(l.length / 2) : 1); j++) if (g.s[l[j]] !== '.') k[D]++; } return tops(k); };
/* what a card does; null = the words leave it open here */
const DO = {
  slide: (g, v, L) => { const D = v === 'lamp' ? L : v; return D ? slide(g, D) : null; },
  away: (g, v, L) => L ? slide(g, ACROSS[L]) : null,
  crowd: g => { const t = crowdSides(g); return t.length === 1 ? slide(g, t[0]) : null; },
  mirror: g => remap(g, (r, c) => r * g.m + g.m - 1 - c),
  flip: g => remap(g, (r, c) => (g.n - 1 - r) * g.m + c),
  turn: g => remap(g, (r, c) => (g.n - 1 - c) * g.m + r),
  half: g => [...g.s].reverse().join(''),
  toprow: g => { const e = new Set(edge(g, 'top')); return [...g.s].map((c, i) => e.has(i) ? '.' : c).join(''); },
  leftcol: g => { const e = new Set(edge(g, 'left')); return [...g.s].map((c, i) => e.has(i) ? '.' : c).join(''); },
  burn: (g, v, L) => { if (!L) return null; const e = new Set(edge(g, L)); return [...g.s].map((c, i) => e.has(i) ? '.' : c).join(''); },
  invert: g => [...g.s].map(c => c === '.' ? '#' : '.').join(''),
  gone: (g, v) => { let c = v; if (v === 'most') { const t = tops(count(g)); if (t.length !== 1) return null; c = t[0]; } return g.s.split(c).join('.'); },
  dye: (g, v) => { let c = v; if (v === 'most') { const t = tops(count(g)); if (t.length !== 1) return null; c = t[0]; } return g.s.replace(/[^.]/g, c); },
  trade: (g, v) => [...g.s].map(c => c === v[0] ? v[1] : c === v[1] ? v[0] : c).join(''),
  twin: (g, D) => { const a = [...g.s]; for (const l of lines(g.n, g.m, D)) for (let j = 1; j < l.length; j++) if (g.s[l[j]] !== '.' && g.s[l[j - 1]] === '.') a[l[j - 1]] = g.s[l[j]]; return a.join(''); },
  water: g => remap(g, (r, c) => (r < g.n / 2 ? r : g.n - 1 - r) * g.m + c),
};
/* ---------- other honest readings of the same words ---------- */
const halfLine = (g, D) => { const o = new Set(); for (const l of lines(g.n, g.m, D)) for (let j = 0; j < Math.floor(l.length / 2); j++) o.add(l[j]); return o; };
const drop = (g, set) => [...g.s].map((c, i) => set.has(i) ? '.' : c).join('');
const block = (g, D) => { const ls = lines(g.n, g.m, D); let k = 0; while (k < g.n && ls.every(l => g.s[l[k]] === '.')) k++; if (k >= g.n) return g.s; const a = Array(g.s.length).fill('.'); for (const l of ls) for (let j = k; j < l.length; j++) a[l[j - k]] = g.s[l[j]]; return a.join(''); };
const step1 = (g, D) => { const a = [...g.s]; for (const l of lines(g.n, g.m, D)) for (let j = 1; j < l.length; j++) if (a[l[j]] !== '.' && a[l[j - 1]] === '.') { a[l[j - 1]] = a[l[j]]; a[l[j]] = '.'; } return a.join(''); };
const pull = (g, D) => { const a = Array(g.s.length).fill('.'); for (const l of lines(g.n, g.m, D)) for (let j = 1; j < l.length; j++) a[l[j - 1]] = g.s[l[j]]; return a.join(''); };
const tie = (g, f) => { const t = tops(count(g)); return f(t); };
const READ = {
  'slide: the picture moves as one block': { slide: (g, v, L) => { const D = v === 'lamp' ? L : v; return D ? block(g, D) : null; }, away: (g, v, L) => L ? block(g, ACROSS[L]) : null, crowd: g => { const t = crowdSides(g); return t.length === 1 ? block(g, t[0]) : null; } },
  'slide: one step only': { slide: (g, v, L) => { const D = v === 'lamp' ? L : v; return D ? step1(g, D) : null; }, away: (g, v, L) => L ? step1(g, ACROSS[L]) : null, crowd: g => { const t = crowdSides(g); return t.length === 1 ? step1(g, t[0]) : null; } },
  'fullest side: the fuller half': { crowd: g => { const t = crowdSides(g, true); return t.length === 1 ? slide(g, t[0]) : null; } },
  'fullest side: the side with most room': { crowd: g => { const k = {}; for (const D of SIDES) k[D] = edge(g, D).filter(i => g.s[i] === '.').length; const t = tops(k); return t.length === 1 ? slide(g, t[0]) : null; } },
  'lamp side goes away: the half at the lamp': { burn: (g, v, L) => L ? drop(g, halfLine(g, L)) : null },
  'line goes away: the rest moves up': { burn: (g, v, L) => L ? pull(g, L) : null, toprow: g => pull(g, 'top'), leftcol: g => pull(g, 'left') },
  'left and right swap: the halves change places': { mirror: g => remap(g, (r, c) => r * g.m + (c + Math.ceil(g.m / 2)) % g.m), flip: g => remap(g, (r, c) => ((r + Math.ceil(g.n / 2)) % g.n) * g.m + c) },
  'left and right swap: only the two outer lines': { mirror: g => remap(g, (r, c) => r * g.m + (c === 0 ? g.m - 1 : c === g.m - 1 ? 0 : c)), flip: g => remap(g, (r, c) => (r === 0 ? g.n - 1 : r === g.n - 1 ? 0 : r) * g.m + c) },
  'most common: one piece less / tie = all of them': { gone: (g, v) => v !== 'most' ? DO.gone(g, v) : tie(g, t => [...g.s].map(c => t.includes(c) ? '.' : c).join('')), dye: DO.dye },
  'twin: covers what stands there': { twin: (g, D) => { const a = [...g.s]; for (const l of lines(g.n, g.m, D)) for (let j = 1; j < l.length; j++) if (g.s[l[j]] !== '.') a[l[j - 1]] = g.s[l[j]]; return a.join(''); } },
  'bottom mirrors top: the top is copied down as it stands': { water: g => { const h = Math.floor(g.n / 2), o = g.n - h; return remap(g, (r, c) => (r < o ? r : r - o) * g.m + c); } },
  'bottom mirrors top: the two halves swap': { water: DO.flip },
};

/* ---------- the solver ---------- */
const opsOf = item => item.data.tray.flatMap(([c, vs]) => vs ? vs.map(v => [c, v]) : [[c]]);
const read = item => { const ex = item.data.ex.map(e => ({ b: parse(e.before), a: e.after.split('/').join(''), L: e.lamp })), news = item.data.news.map(e => ({ b: parse(e.before), L: e.lamp })); return { ex, news }; };
const machine = rules => { const memo = new Map(); return (g, L, op) => { if (g === null) return null; const k = g.n + g.s + (L || '-') + op; let r = memo.get(k); if (r === undefined) { const f = (rules && rules[op[0]]) || DO[op[0]], s = f(g, op[1], L); r = s === null ? null : { n: g.n, m: g.m, s }; memo.set(k, r); } return r; }; };
const apply = (g, L, order, act) => { for (const o of order) g = act(g, L, o); return g; };
/** Every different joint result of orders up to `max` cards that fits the examples: [{ order, len, news }]; `open` if a tie left a new picture open. */
function solve(item, max, rules) {
  const { ex, news } = read(item), act = machine(rules), ops = opsOf(item), out = [];
  const key = st => st.map(g => g ? g.s : '?').join('|');
  let front = [{ st: [...ex.map(e => e.b), ...news.map(e => e.b)], order: [] }]; const Ls = [...ex.map(e => e.L), ...news.map(e => e.L)], seen = new Set([key(front[0].st)]);
  for (let d = 1; d <= max; d++) {
    const next = [];
    for (const f of front) for (const o of ops) {
      const st = []; let dead = false;
      for (let i = 0; i < f.st.length; i++) { const g = act(f.st[i], Ls[i], o); if (g === null && i < ex.length) { dead = true; break; } st.push(g); }
      if (dead) continue; const k = key(st); if (seen.has(k)) continue; seen.add(k);
      const n = { st, order: [...f.order, o] }; next.push(n);
      if (ex.every((e, i) => st[i].s === e.a)) out.push({ order: n.order, len: d, news: st.slice(ex.length).map(g => g ? g.s : '?').join('|') });
    }
    front = next;
  }
  return out;
}
const newsOf = (item, order, rules) => { const { news } = read(item), act = machine(rules); return news.map(e => { const g = apply(e.b, e.L, order, act); return g ? g.s : '?'; }).join('|'); };
const fits = (item, order, rules) => { const { ex } = read(item), act = machine(rules); return ex.map(e => { const g = apply(e.b, e.L, order, act); return !!g && g.s === e.a; }); };
const say = o => o.map(c => c.join(' ')).join(' > ');

/* ---------- the puzzles ---------- */
function* puzzles(n) {
  for (const i of P.ideas) { if (ONLY && !ONLY.split(',').includes(i.id)) continue; for (let l = i.lv[0]; l <= i.lv[1]; l++) { if (LV && !LV.split(',').includes('' + l)) continue; for (let s = 1; s <= n; s++) { const it = TR.make(TYPE, i.id, l, s); if (it) yield it; else console.log('no puzzle', i.id, l, s); } } }
}
const scripts = () => ONLY ? [] : [...Object.keys(P.script), 'controls'].map(n => TR.scripted(TYPE, n));
const pair = l => Math.ceil(l / 2) * 2 - 1 + '-' + Math.ceil(l / 2) * 2;
const add = (o, k, n = 1) => { o[k] = (o[k] || 0) + n; };
export { TR, P, parse, DO, READ, solve, fits, newsOf, opsOf, say, puzzles, scripts, read, slide, count, tops, edge, crowdSides, lines };
if (!process.argv[1].endsWith('order.mjs')) { /* used as a library */ } else {
const list = [...scripts(), ...puzzles(N)]; if (process.argv.includes('--spoil')) list[list.length - 1].answer.push(['mirror']);
const bad = [], tally = {};
const flag = (kind, item, text) => { add(tally, kind); bad.push([kind, item.recipe, text]); };
if (PART === 'solve') {
  const max = +arg('max', 3); let shortest = 0, nn = 0;
  for (const it of list) {
    nn++; const right = newsOf(it, it.answer), all = solve(it, max);
    if (!fits(it, it.answer).every(Boolean)) { flag('answer does not fit the examples', it, say(it.answer)); continue; }
    if (right.includes('?')) flag('a tie leaves the new picture open', it, say(it.answer));
    if (!all.length) { flag('no order found', it, ''); continue; }
    const L = all[0].len; if (L < it.answer.length) flag('a shorter order fits', it, say(all[0].order) + (all[0].news === right ? ' (same new picture)' : ' (OTHER new picture)') + ' instead of ' + say(it.answer));
    const first = all.filter(s => s.len === L);
    if (first.length === 1 && L === it.answer.length && first[0].news === right) shortest++;
    for (const s of all) {
      const j = P.judge(it, s.order).right, same = s.news === right;
      if (s.news.includes('?')) { add(tally, 'a longer or equal order runs into a tie on a new picture: judged ' + (j ? 'right' : 'wrong')); if (s.len <= it.answer.length) flag('tie in an order as short as the answer', it, say(s.order)); continue; }
      if (same && !j) flag('fits, same new picture, judged wrong', it, say(s.order));
      if (!same && s.len <= it.answer.length) flag('EQUAL LENGTH, other new picture' + (j ? ', judged right' : ', judged wrong'), it, say(s.order) + ' | app: ' + say(it.answer));
      if (!same && s.len > it.answer.length) flag('longer (' + s.len + ' for ' + it.answer.length + '), other new picture' + (j ? ', judged right' : ', judged wrong'), it, say(s.order) + ' | app: ' + say(it.answer));
      if (same && s.len > it.answer.length && !s.order.every((o, i) => it.answer[i] && say([o]) === say([it.answer[i]]))) add(tally, 'longer, same new picture (fine)');
    }
    // the judge on orders that do not fit an example
    const ops = opsOf(it); for (let k = 0; k < 40; k++) { const o = Array.from({ length: 1 + k % 3 }, (_, i) => ops[(k * 7 + i * 5 + it.seed * 3) % ops.length]); const want = fits(it, o).every(Boolean) && newsOf(it, o) === right; if (!newsOf(it, o).includes('?') && P.judge(it, o).right !== want) flag('judge and checker differ on a random order', it, say(o) + ' judge ' + P.judge(it, o).right + ' news ' + (newsOf(it, o) === right)); }
  }
  console.log(`${nn} puzzles; ${shortest} where the app's answer is the one shortest order`); console.log(tally);
  if (bad.some(b => !b[0].startsWith('longer'))) process.exitCode = 1;
  const show = {}; for (const b of bad) { (show[b[0]] = show[b[0]] || []).push(b); } for (const k in show) { console.log('\n' + k + ': ' + show[k].length); const by = {}; for (const b of show[k]) add(by, b[1].split('~').slice(2, 4).join(' L')); console.log(JSON.stringify(by)); for (const b of show[k].slice(0, +arg('show', 6))) console.log('  ' + b[1] + '  ' + b[2]); }
}
/* Longer orders in which no card is idle: every card changes every example (strict) or at least one example (loose). */
const active = (it, order) => { const { ex } = read(it), act = machine(); const on = order.map(() => 0); for (const e of ex) { let g = e.b; order.forEach((o, i) => { const h = act(g, e.L, o); if (h && h.s !== g.s) on[i]++; g = h; }); } return on.every(n => n === ex.length) ? 2 : on.every(n => n) ? 1 : 0; };
if (PART === 'longer') {
  const strict = {}, loose = {}, idle = {}, tot = {}, eg = {};
  for (const it of list) { const k = it.idea, right = newsOf(it, it.answer), ops = opsOf(it), { ex } = read(it), act = machine(); add(tot, k); let best = -1, who = null;
    const walk = (o, left) => { for (const c of ops) { const p = [...o, c]; if (p.length > it.answer.length && ex.every(e => { const g = apply(e.b, e.L, p, act); return g && g.s === e.a; }) && newsOf(it, p) !== right && !newsOf(it, p).includes('?')) { const a = active(it, p); if (a > best) { best = a; who = p; } } if (left > 1) walk(p, left - 1); } };
    walk([], it.answer.length + 1 > 3 ? 3 : it.answer.length + 1);
    if (best >= 0) add(best === 2 ? strict : best === 1 ? loose : idle, k); if (best > 0) (eg[k] = eg[k] || []).push(it.recipe + '  ' + say(who) + ' | app: ' + say(it.answer) + (best === 2 ? '  *' : '')); }
  console.log('idea, puzzles, one more card and fits both examples but judged wrong: all cards at work in both examples / in one / one card idle');
  for (const k in tot) console.log(k.padEnd(12), tot[k], strict[k] || 0, loose[k] || 0, idle[k] || 0);
  for (const k in eg) console.log(k + '\n  ' + eg[k].sort((a, b) => b.endsWith('*') - a.endsWith('*')).slice(0, 3).join('\n  '));
}
/* Other readings of the words. For each reading and each puzzle whose answer uses such a card. */
if (PART === 'readings') {
  console.log('reading | puzzles whose answer has the card | the right cards still fit the examples | nothing fits any more | another order as short fits, and the app calls it wrong');
  const eg = {};
  for (const [name, rules] of Object.entries(READ)) { let n = 0, still = 0, none = 0, other = 0; const by = {};
    for (const it of list) { if (!it.answer.some(c => rules[c[0]])) continue; n++; const f = fits(it, it.answer, rules).every(Boolean); if (f) { still++; } const sol = solve(it, it.answer.length, rules).filter(s => !P.judge(it, s.order).right); if (!f && !sol.length) none++; if (sol.length) { other++; add(by, it.idea); (eg[name] = eg[name] || []).push(it.recipe + '  ' + say(sol[0].order) + ' | app: ' + say(it.answer) + (f ? ' (the right cards fit too)' : '')); } }
    // the card is not in the answer: a reading that makes a wrong card fit
    let m = 0, lure = 0; const by2 = {}; for (const it of list) { if (it.answer.some(c => rules[c[0]]) || !it.data.tray.some(t => rules[t[0]])) continue; m++; const sol = solve(it, it.answer.length, rules).filter(s => s.order.some(c => rules[c[0]]) && !P.judge(it, s.order).right); if (sol.length) { lure++; add(by2, it.idea); (eg[name] = eg[name] || []).push(it.recipe + '  LURE ' + say(sol[0].order) + ' | app: ' + say(it.answer)); } }
    console.log(`${name} | ${n} | ${still} | ${none} | ${other} ${other ? JSON.stringify(by) : ''} || card only in the tray: ${m}, a wrong order with it fits: ${lure} ${lure ? JSON.stringify(by2) : ''}`); }
  for (const k in eg) console.log(k + '\n  ' + eg[k].slice(0, 4).join('\n  '));
}
/* Planted mistakes: the answer or an example is changed; the solver must notice. */
if (PART === 'planted') {
  let made = 0, found = 0; const miss = [];
  for (const it of list) { const x = TR.clone(it), ops = opsOf(it), k = (it.seed + it.level) % 4;
    if (k === 0) { const e = x.data.ex[x.data.ex.length - 1], cs = [...e.after], i = [...cs.keys()].filter(i => cs[i] !== '/')[it.seed % 9]; cs[i] = cs[i] === '.' ? (/#/.test(e.after) ? '#' : 'b') : '.'; e.after = cs.join(''); }
    else if (k === 1 && x.answer.length > 1) x.answer.reverse();
    else if (k === 2) x.answer[0] = ops[(it.seed * 7) % ops.length];
    else x.answer.push(ops[(it.seed * 5) % ops.length]);
    if (JSON.stringify(x) === JSON.stringify(it) || (k !== 0 && newsOf(it, x.answer) === newsOf(it, it.answer) && fits(it, x.answer).every(Boolean))) continue;   // no mistake after all
    made++; const L = solve(x, x.answer.length).filter(s => s.len <= x.answer.length); const fine = fits(x, x.answer).every(Boolean) && L.length === 1 && L[0].news === newsOf(x, x.answer); if (!fine) found++; else miss.push(it.recipe + ' ' + say(x.answer)); }
  if (found < 0.99 * made) process.exitCode = 1;
  console.log(`planted ${made}, found ${found}`, miss.slice(0, 5));
}

/* Players. Each returns an order; no player may use item.answer (except the two that are marked: they get part of it as a gift). */
if (PART === 'players') {
  const rnd = seed => { let x = (seed * 2654435761) >>> 0 || 1; return n => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x % n; }; };
  const has = (it, c, v) => opsOf(it).find(o => o[0] === c && (v === undefined || o[1] === v));
  const only = (it, k) => { const y = TR.clone(it); y.data.ex = [y.data.ex[Math.min(k, y.data.ex.length - 1)]]; return y; };
  const dist = (a, b) => { let d = 0; for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) d++; return d; };
  const greedy = (it, k, steps) => { const { ex } = read(it), act = machine(), o = []; const err = p => (k === 'all' ? ex : [ex[0]]).reduce((t, e) => { const g = apply(e.b, e.L, p, act); return t + (g ? dist(g.s, e.a) : 99); }, 0); let now = err([]); for (let j = 0; j < steps && now > 0; j++) { let b = null, be = now; for (const c of opsOf(it)) { const e = err([...o, c]); if (e < be) { be = e; b = c; } } if (!b) break; o.push(b); now = be; } return o; };
  const wallOf = (a, n, m) => SIDES.filter(D => { const g = { n, m, s: a }; return slide(g, D) === a; });
  const pick = (l, r) => l.length ? l[r(l.length)] : null;
  const firstEx = (it, k, r) => { const y = only(it, k); for (let d = 1; d <= 3; d++) { const l = solve(y, d); if (l.length) return pick(l, r).order; } return []; };
  // everything that fits example k with d cards, without merging equal pictures
  const habit = (it, k) => { const y = only(it, k); const l = solve(y, 2); return l; };
  const last = {}, mode = {};
  for (const it of list) { const k = pair(it.level) + '|' + JSON.stringify(it.data.tray); (mode[k] = mode[k] || {}); add(mode[k], JSON.stringify(it.answer)); }
  const PL = {
    'first card of the tray, first value': it => [opsOf(it)[0]],
    'middle card': it => { const o = opsOf(it); return [o[o.length >> 1]]; },
    'last card': it => { const o = opsOf(it); return [o[o.length - 1]]; },
    'one card at random': (it, r) => [pick(opsOf(it), r)],
    'two cards at random': (it, r) => [pick(opsOf(it), r), pick(opsOf(it), r)],
    'always "slide to the lamp"': it => [has(it, 'slide', 'lamp') || has(it, 'slide', 'bottom')],
    'the last answer again': it => { const a = last.a || [['slide', 'bottom']]; return a; },
    'the most frequent answer for this tray (knows the statistics)': it => JSON.parse(Object.entries(mode[pair(it.level) + '|' + JSON.stringify(it.data.tray)]).sort((a, b) => b[1] - a[1])[0][0]),
    'only the first example, one of the shortest orders': (it, r) => firstEx(it, 0, r),
    'only the second example, one of the shortest orders': (it, r) => firstEx(it, 1, r),
    'first example, plainest words (no lamp, no most, no fullest)': (it, r) => { const y = only(it, 0); y.data.tray = y.data.tray.filter(t => !['away', 'crowd', 'burn'].includes(t[0])).map(([c, v]) => v ? [c, v.filter(x => x !== 'lamp' && x !== 'most')] : [c]); for (let d = 1; d <= 3; d++) { const l = solve(y, d); if (l.length) return pick(l, r).order; } return []; },
    'first example, cleverest words first (lamp, most, fullest)': (it, r) => { const y = only(it, 0); const F = o => o.filter(c => c[1] === 'lamp' || c[1] === 'most' || ['away', 'crowd', 'burn'].includes(c[0])).length; for (let d = 1; d <= 3; d++) { const ops = opsOf(y), { ex } = read(y), act = machine(); let best = null, b = -1; const walk = (o, left) => { for (const c of ops) { const p = [...o, c]; if (left === 1) { const g = apply(ex[0].b, ex[0].L, p, act); if (g && g.s === ex[0].a && F(p) > b) { b = F(p); best = p; } } else walk(p, left - 1); } }; walk([], d); if (best) return best; } return []; },
    'greedy: the card that brings example 1 nearest, then the next': it => greedy(it, 'one', 3),
    'greedy on both examples': it => greedy(it, 'all', 3),
    'where do the pieces stand in "after": slide there, nothing else': it => { const { ex } = read(it); const w = ex.map(e => wallOf(e.a, e.b.n, e.b.m)); const lamp = ex.every((e, i) => e.L && w[i].includes(e.L)); if (lamp && has(it, 'slide', 'lamp')) return [has(it, 'slide', 'lamp')]; const D = w[0].find(D => w.every(x => x.includes(D))); return [D ? ['slide', D] : ['mirror']]; },
    'the same, and the colour that is missing goes away first': it => { const { ex } = read(it); const w = ex.map(e => wallOf(e.a, e.b.n, e.b.m)); const lamp = ex.every((e, i) => e.L && w[i].includes(e.L)) && has(it, 'slide', 'lamp'); const D = w[0].find(D => w.every(x => x.includes(D))); const o = []; const miss = ex.map(e => ['b', 'o', 'g'].find(c => e.b.s.includes(c) && !e.a.includes(c))); if (miss[0]) o.push(miss.every(m => m === miss[0]) || !has(it, 'gone', 'most') ? ['gone', miss[0]] : ['gone', 'most']); if (lamp) o.push(['slide', 'lamp']); else if (D) o.push(['slide', D]); return o; },
    'gift: the right cards, order at random': (it, r) => { const a = it.answer.map(c => c); for (let i = a.length - 1; i > 0; i--) { const j = r(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; },
    'gift: the right kinds of card, values at random': (it, r) => it.answer.map(c => { const t = it.data.tray.find(t => t[0] === c[0]); return t[1] ? [c[0], pick(t[1], r)] : c; }),
  };
  const pairs = ['1-2', '3-4', '5-6', '7-8', '9-10', '11-12'], sum = {}, tot = {}, byIdea = {}, all = list.filter(i => i.idea[0] !== '_');
  // in a mixed row, as in a round: neighbours come from different ideas
  const mixed = [...all].sort((a, b) => TR.hash(a.recipe) - TR.hash(b.recipe));
  for (const it of mixed) { const k = pair(it.level); add(tot, k); add(byIdea, it.idea); const r = rnd(it.seed + it.level * 7919); for (const n in PL) { const o = PL[n](it, r); if (o && o.length && P.judge(it, o).right) { add(sum, n + k); add(sum, n + '/' + it.idea); } } last.a = it.answer; }
  console.log('| player | ' + pairs.join(' | ') + ' | best ideas |'); for (const n in PL) console.log('| ' + n + ' | ' + pairs.map(k => Math.round(100 * (sum[n + k] || 0) / tot[k])).join(' | ') + ' | ' + Object.keys(byIdea).map(i => [i, Math.round(100 * (sum[n + '/' + i] || 0) / byIdea[i])]).sort((a, b) => b[1] - a[1]).slice(0, 4).map(x => x.join(' ')).join(', ') + ' |');
  const answers = {}; for (const it of all) { const k = pair(it.level); (answers[k] = answers[k] || {}); add(answers[k], say(it.answer)); } for (const k of pairs) console.log(k, tot[k], Object.entries(answers[k]).sort((a, b) => b[1] - a[1]).slice(0, 5).map(x => x[0] + ' ' + Math.round(100 * x[1] / tot[k]) + '%').join(', '));
  const trays = {}; for (const it of all) { const k = it.data.tray.map(t => t[0] + (t[1] ? '(' + t[1].length + ')' : '')).join(' '); (trays[k] = trays[k] || {}); add(trays[k], it.idea + ' L' + it.level); } console.log('\ntrays'); for (const k in trays) console.log(k + ' => ' + Object.keys(trays[k]).join(', '));
}

/* The run: every picture the run shows is compared with this program's own pictures, and the sentence with the first cell that differs. */
if (PART === 'run') {
  const shown = (html, id, n, m) => { const a = Array(n * m).fill('.'); let k = 0; for (const x of html.matchAll(/data-k="([a-z]\d*)-[^"]*" transform="translate\(([\d.]+) ([\d.]+)\)"><g class="gr-p gr-([a-z])/g)) if (x[1] === id) { a[(x[3] - 10) / 20 * m + (x[2] - 10) / 20] = x[4] === 'n' ? '#' : x[4]; k++; } return k || html.includes('gr-pic') ? a.join('') : null; };
  const NAME = { '#': 'a piece', b: 'blue', o: 'orange', g: 'green' }, wrong = {}, ends = {}, said = {}; let n = 0, silent = 0, tiePics = {}, tieAll = {}; const eg = {};
  const w = (k, t) => { add(wrong, k); (eg[k] = eg[k] || []).push(t); };
  for (const it of list) {
    const ops = opsOf(it), { ex, news } = read(it), act = machine(), tries = [it.answer, [...it.answer].reverse(), it.answer.slice(0, -1), [...it.answer, ops[it.seed % ops.length]], [ops[(it.seed * 7) % ops.length]], [ops[(it.seed * 5) % ops.length], ops[(it.seed * 11) % ops.length]]]; if (it.trap) tries.push(it.trap.answer);
    for (const c of ops) if (c[0] === 'crowd' || c[1] === 'most') for (const e of [...ex, ...news]) { add(tieAll, say([c])); if (act(e.b, e.L, c) === null) add(tiePics, say([c])); }
    for (const o of tries) { if (!o.length) continue; let open = false; for (const e of [...ex, ...news]) if (!apply(e.b, e.L, o, act)) open = true; if (open) { add(ends, 'tie, not compared'); continue; }
      n++; const r = P.run(it, o, P.fill(it, o)), f = fits(it, o), bad1 = f.indexOf(false), same = newsOf(it, o) === newsOf(it, it.answer); add(ends, r.end); add(said, r.end + ': ' + r.say.replace(/blue|orange|green/g, 'C'));
      const want = bad1 >= 0 ? 'breaks' : same ? 'right' : 'heavier'; if (r.end !== want) w('end', it.recipe + ' ' + say(o) + ' ' + r.end + ' not ' + want);
      if (r.end === 'breaks') { const e = ex[bad1], g = apply(e.b, e.L, o, act), i = [...g.s].findIndex((c, i) => c !== e.a[i]), me = o.length === 1 ? ['Your card puts', 'Your card leaves'] : ['Your cards put', 'Your cards leave'], t = g.s[i] === '.' ? `${me[1]} this cell empty. The example has ${NAME[e.a[i]]} here.` : `${me[0]} ${NAME[g.s[i]]} here. The example has ${e.a[i] === '.' ? 'nothing' : NAME[e.a[i]]} here.`;
        if (r.say !== t) w('sentence', it.recipe + ' ' + say(o) + ' | ' + r.say + ' | ' + t); const last = r.steps[r.steps.length - 1]; if (last.at !== 'e' + (bad1 + 1) || last.ok) w('stops at the wrong place', it.recipe + ' ' + say(o)); const q = P.refuted(it, o, P.fill(it, o)); if (!q || q.at !== last.at || q.cell[1] * e.b.m + q.cell[0] !== i) w('refuted cell', it.recipe + ' ' + say(o)); }
      // the pictures, step by step
      const at = {}; for (const s of r.steps) { if (!s.show) continue; const k = s.at[0] === 'e' ? ex[s.at.slice(1) - 1] : news[(+s.at.slice(1) || 1) - 1]; if (!k) { w('step for an unknown picture ' + s.at, it.recipe); continue; } const pic = shown(s.show, s.at, k.b.n, k.b.m); const chain = [k.b.s]; let g = k.b; for (const c of o) { g = act(g, k.L, c); chain.push(g.s); } if (!chain.includes(pic)) w('a picture that no card made', it.recipe + ' ' + say(o) + ' ' + s.at + ' ' + pic); else { const from = at[s.at] === undefined ? 0 : at[s.at]; if (chain.indexOf(pic, from) < 0 && pic !== chain[0]) w('order of the pictures', it.recipe + ' ' + say(o) + ' ' + s.at); at[s.at] = chain.indexOf(pic, pic === chain[0] && from !== 0 ? 0 : from); if (at[s.at] < 0) at[s.at] = chain.lastIndexOf(pic); } }
      let changes = 0; { for (const e of ex) { let g = e.b; for (const c of o) { const h = act(g, e.L, c); if (h.s !== g.s) changes++; g = h; } } } if (!changes) silent++;
    }
  }
  if (Object.keys(wrong).length) process.exitCode = 1;
  console.log(n + ' orders run', ends, 'mistakes', wrong, '| orders that change nothing on the examples:', silent); for (const k in eg) console.log(k, eg[k].slice(0, 3)); console.log(said);
  console.log('cards that meet a tie when they are tried first (pictures):', Object.keys(tieAll).map(k => k + ' ' + (tiePics[k] || 0) + '/' + tieAll[k]).join(', '));
}

/* Numbers about the set: how much one example gives away, how often the order of the cards matters, which clever words are ever a decoy. */
if (PART === 'facts') {
  const pairs = ['1-2', '3-4', '5-6', '7-8', '9-10', '11-12'], T = {}, H = { same: 0, tie: 0, other: 0, all: 0 }, dec = {}, ans = {};
  for (const it of list) { if (it.idea[0] === '_') continue; const k = pair(it.level), t = T[k] = T[k] || { n: 0, one: 0, two: 0, both: 0, multi: 0, order: 0, trap: 0 }; t.n++;
    const right = newsOf(it, it.answer), sure = j => { const y = TR.clone(it); y.data.ex = [it.data.ex[j]]; let l = []; for (let d = 1; d <= 3 && !l.length; d++) l = solve(y, d); return l.length > 0 && l.every(s => s.news === right); }; const a = sure(0), b = sure(1); if (a) t.one++; if (b) t.two++; if (a || b) t.both++; if (it.trap) t.trap++;
    if (it.answer.length > 1) { t.multi++; const r = [...it.answer].reverse(); if (!(fits(it, r).every(Boolean) && newsOf(it, r) === right)) t.order++; }
    if (it.answer.some(c => c[0] === 'crowd')) for (const e of read(it).ex) { H.all++; const h = crowdSides(e.b, true), s = crowdSides(e.b); if (h.length > 1) H[h.includes(s[0]) ? 'tie' : 'other']++; else H[h[0] === s[0] ? 'same' : 'other']++; }
    for (const v of ['lamp', 'most']) if (it.data.tray.some(t => t[1] && t[1].includes(v))) { const u = it.answer.some(c => c[1] === v); add(dec, v + (u ? ' in the answer' : ' in the tray only: ' + it.idea)); }
    (ans[it.idea] = ans[it.idea] || new Set()).add(say(it.answer)); }
  for (const k of pairs) { const t = T[k], p = x => Math.round(100 * x / t.n) + '%'; if (t) console.log(`levels ${k}: example 1 alone leaves one simplest answer ${p(t.one)}, example 2 alone ${p(t.two)}, one of the two ${p(t.both)} | more than one card ${p(t.multi)}, order matters ${p(t.order)} | has a trap ${p(t.trap)}`); }
  console.log('fullest side, by row at the wall and by half of the picture:', H); console.log(dec); console.log('different answers per idea', Object.fromEntries(Object.entries(ans).map(([k, v]) => [k, v.size])));
}
}
