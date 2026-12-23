/* Three cups. node tests/moving.test.mjs [seeds] [idea]   prints one row per idea and level, then how often simple players win.
   Every game is played a second time here by code that shares nothing with the place; the careful player who has to be able to win holds this file's own list of habits. */
import { load, ok, end } from './load.mjs';
const TR = load(['moving']), P = TR.places.moving, same = TR.same, N = +(process.argv[2] || 150), only = (process.argv[3] || '').replace(/^--.*/, ''), type = 'moving', J = JSON.stringify;
const seq = n => Array.from({ length: n }, (_, i) => i), add = l => l.reduce((a, b) => a + b, 0), NUM = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];

/* ---------- habits, written a second time: each looks at the rows so far. S: stones, Q: looks, C: signs, n: cups ---------- */
const at = l => l[l.length - 1], ago = (l, k) => l[l.length - 1 - k], turn = (c, k, n) => (((c + k) % n) + n) % n;
const RULE = {
  step: k => (S, Q, C, n) => turn(at(S), k, n), stay: () => S => at(S), back: () => S => ago(S, 1), look: k => (S, Q, C, n) => turn(at(Q), k, n), flip: () => (S, Q, C, n) => n - 1 - at(S), flook: () => (S, Q, C, n) => n - 1 - at(Q),
  pair: k => (S, Q, C, n) => S.length > 1 && at(S) === ago(S, 1) ? turn(at(S), k, n) : at(S), bounce: () => (S, Q, C, n) => { const a = at(S); if (a === 0) return 1; if (a === n - 1) return n - 2; return ago(S, 1) > a ? a - 1 : a + 1; },
  if: (f, g) => (S, Q, C, n) => rule(at(S) === at(Q) ? f : g)(S, Q, C, n), song: m => S => S[S.length - m], home: (c, k) => (S, Q, C, n) => { if (at(S) !== c) return c; let x = turn(ago(S, 1), k, n); while (x === c) x = turn(x, k, n); return x; },
  cue: k => (S, Q, C, n) => turn(C[S.length], k, n), cueflip: () => (S, Q, C, n) => n - 1 - C[S.length], hat: (f, g) => (S, Q, C, n) => rule(C[S.length] === 1 ? f : g)(S, Q, C, n)
};
const rule = h => RULE[h[0]](...h.slice(1)), short = { back: 2, pair: 2, bounce: 2, home: 2 }, need = h => short[h[0]] || (h[0] === 'song' ? h[1] : ['cue', 'cueflip'].includes(h[0]) ? 0 : 1);
/** A tune, and to and fro, keep their beat: after an odd time they go on as if the right cup had been there. Every other habit goes by what was seen. */
const beat = (d, S) => { const m = { back: 2, song: d.a[1] }[d.a[0]]; return d.odd && m && S.length > d.odd[0] ? S.map((s, t) => t === d.odd[0] ? S[t - m] : s) : S; };
/** The whole game after these calls, the first one. */
function play(d, calls) {
  const S = d.s.slice(), Q = d.q.slice(), g = { S, Q, over: null, got: 0, miss: 0, first: d.s.length };
  for (const c of calls) { if (g.over) break; const t = S.length, x = rule(d.b && t >= d.at ? d.b : d.a)(d.b ? S : beat(d, S), Q, d.cues, d.n), y = d.odd && d.odd[0] === t ? d.odd[1] : x; S.push(y); Q.push(c); if (y === c) g.got++; else g.miss++; if (g.got === d.need) g.over = 'won'; else if (g.miss === d.lives) g.over = 'lost'; }
  return g;
}

/* ---------- a list of habits that people hold ---------- */
const BASE = { r: ['step', 1], l: ['step', -1], s: ['stay'], q: ['look', 0] };
function habits(d, most) {
  const l = [[BASE.r, 1], [BASE.l, 1], [BASE.s, 1], [BASE.q, 1], [['back'], 2], [['pair', 1], 2], [['pair', -1], 2], [['bounce'], 2], [['flip'], 2], [['flook'], 2], [['look', 1], 2], [['look', -1], 2], [['song', 3], 3], [['song', 4], 3]];
  if (d.n > 3) l.push([['step', 2], 2]); for (const [f, g] of [['r', 's'], ['s', 'r'], ['l', 's'], ['s', 'l'], ['r', 'l'], ['l', 'r'], ['q', 'r'], ['q', 'l'], ['r', 'q'], ['l', 'q']]) l.push([['if', BASE[f], BASE[g]], 3]); for (const c of seq(d.n)) l.push([['home', c, 1], 3], [['home', c, -1], 3]);
  if (d.cue === 'eyes' || d.cue === 'chip') l.push([['cue', 0], 1], [['cue', 1], 2], [['cue', -1], 2], [['cueflip'], 2]); if (d.cue === 'hat') for (const f of 'rls') for (const g of 'rls') if (f !== g) l.push([['hat', BASE[f], BASE[g]], 2]);
  return l.filter(x => x[1] <= most);
}
/** From which height on the place has shown a kind of habit (the first height of its idea). */
const SHOWN = { step: 1, stay: 1, back: 1, pair: 2, look: 3, bounce: 4, if: 5, flook: 6, song: 6, home: 7, cue: 1, cueflip: 1, hat: 1 }, shown = (d, lv) => habits(d, 9).map(x => x[0]).filter(h => (h[0] === 'look' && h[1] ? 4 : SHOWN[h[0]] || 99) <= lv && !(h[0] === 'step' && Math.abs(h[1]) > 1) && !(d.cue === 'eyes' && h[0] === 'cue' && h[1]) && !(h[0] === 'if' && ![h[1][0], h[2][0]].includes('stay')) && !(h[0] === 'if' && [h[1][0], h[2][0]].includes('look')));
const weigh = (d, h) => (habits(d, 9).find(x => J(x[0]) === J(h)) || [0, 3])[1];
/** Does the habit say all rows from..to-1? */
const holds = (h, d, S, Q, from, to) => { const f = rule(h); for (let t = Math.max(from, need(h)); t < to; t++) if (f(S.slice(0, t), Q.slice(0, t), d.cues, d.n) !== S[t]) return false; return true; }, says = (h, d, S, Q) => S.length >= need(h) ? rule(h)(S, Q, d.cues, d.n) : null;
/** The first row that the first habit doesn't say, or -1. */
const surprise = (d, g) => { for (let t = need(d.a); t < g.S.length; t++) if (rule(d.a)(g.S.slice(0, t), g.Q.slice(0, t), d.cues, d.n) !== g.S[t]) return t; return -1; };

/** How many of the rows from `from` on a habit explains; -1 if one speaks against it. Where a stone has just stayed, "to the end and back" doesn't know which way, and twice at home says nothing either. */
const explained = (h, d, S, Q, from) => {
  const f = rule(h); let n = 0; for (let t = Math.max(from, need(h)); t < S.length; t++) { const a = S[t - 1], twice = t > 1 && a === S[t - 2]; if (twice && (h[0] === 'bounce' && a > 0 && a < d.n - 1 || h[0] === 'home' && a === h[1])) continue; if (f(S.slice(0, t), Q.slice(0, t), d.cues, d.n) !== S[t]) return -1; n++; }
  return n;
};
/** Somebody who thinks: every habit the place has shown up to this height, and every lighter one, that says everything. After a surprise: every one that explains it and all since; every one that looks back further, may have begun with it, and has explained two rows (home: three); or the old one with one odd time (as it should have been, as it was, or left out).
    Bad luck wherever two are possible. Returns how many calls were open, or null if the game can be lost. */
function careful(d, lv) {
  const wA = weigh(d, d.a), wB = d.b ? weigh(d, d.b) : 0, met = new Set(shown(d, lv).map(J)), hold = w => habits(d, 9).filter(x => x[1] <= w || met.has(J(x[0]))).map(x => x[0]); let worst = 0, n = 0; const H0 = hold(wA), H1 = hold(d.b ? Math.max(1, wB) : 2);
  const go = (c, open) => {
    const g = play(d, c); if (g.over) { worst = Math.max(worst, open); return g.over === 'won'; } if (++n > 4000) return false;
    const { S, Q } = g, v = surprise(d, g), real = play(d, c.concat(0)).S[S.length], say = new Set();
    if (v < 0) { for (const h of H0) if (holds(h, d, S, Q, 0, S.length)) say.add(says(h, d, S, Q)); if (say.size !== 1 || !say.has(says(d.a, d, S, Q))) return false; }
    else {
      for (const h of H1) { let ok = explained(h, d, S, Q, v) > 0; for (let k = 1; k < need(h) && !ok; k++) ok = explained(h, d, S, Q, v + k) >= (h[0] === 'home' ? 3 : 2); if (ok) say.add(says(h, d, S, Q)); }
      const plan = S.slice(); plan[v] = rule(d.a)(S.slice(0, v), Q.slice(0, v), d.cues, d.n); for (const X of [S, plan]) if (explained(d.a, d, X, Q, v + 1) >= 0) say.add(says(d.a, d, X, Q));
      if (['step', 'back', 'pair', 'bounce', 'song', 'home', 'hat'].includes(d.a[0])) { const drop = l => l && l.filter((_, i) => i !== v), e = { ...d, cues: drop(d.cues) }; if (explained(d.a, e, drop(S), drop(Q), v) >= 0) say.add(says(d.a, e, drop(S), drop(Q))); } say.add(real);
    }
    for (const x of say) if (!go(c.concat(x), open + (say.size > 1 ? 1 : 0))) return false; return true;
  };
  return go([], 0) ? worst : null;
}

/* ---------- simple players: next call from what stands on the screen ---------- */
const other = (r, c, n) => (c + 1 + r.int(n - 1)) % n, count = (S, n) => seq(n).map(k => S.filter(s => s === k).length), last = (S, n) => seq(n).map(k => S.lastIndexOf(k)), pick = (r, l) => l[r.int(l.length)];
const PLAYERS = {
  'any cup': d => (g, r) => r.int(d.n), 'always the first cup': () => () => 0, 'always the middle': d => () => d.n >> 1,
  'where it was last': () => g => at(g.S), 'never where it was last': d => (g, r) => other(r, at(g.S), d.n), 'the last look again': () => g => at(g.Q),
  'stays after a find, goes elsewhere after a miss': d => (g, r) => at(g.S) === at(g.Q) ? at(g.Q) : other(r, at(g.Q), d.n), 'elsewhere after a find, stays after a miss': d => (g, r) => at(g.S) === at(g.Q) ? other(r, at(g.Q), d.n) : at(g.Q),
  'where it was most often': d => (g, r) => { const c = count(g.S, d.n), m = Math.max(...c); return pick(r, seq(d.n).filter(k => c[k] === m)); }, 'where it hasn’t been for longest': d => g => { const l = last(g.S, d.n); return l.indexOf(Math.min(...l)); },
  'always one on': d => g => turn(at(g.S), 1, d.n), 'always one back': d => g => turn(at(g.S), -1, d.n), 'where it was the time before last': () => g => ago(g.S, 1),
  /* the two that the place is about */
  'finds the habit and stays with it for good': d => g => says(d.a, d, beat(d, g.S), g.Q),
  'finds the habit and takes another one after every miss': d => { let h = d.a; return (g, r) => { const t = g.S.length; if (t > g.first && at(g.S) !== at(g.Q)) { const S = g.S.slice(0, -1), Q = g.Q.slice(0, -1), l = habits(d, 2).map(x => x[0]).filter(x => J(x) !== J(h) && t > need(x) && says(x, d, S, Q) === at(g.S)); h = l.length ? pick(r, l) : pick(r, habits(d, 1))[0]; } return says(h, d, g.S, g.Q); }; }
};
/** Those who think, but only look back a little. */
const THINK = {
  'the lightest habit that says the last three': d => (g, r) => { const t = g.S.length, l = habits(d, 3).filter(([h]) => holds(h, d, g.S, g.Q, t - 3, t)), m = Math.min(...l.map(x => x[1])); return l.length ? says(pick(r, l.filter(x => x[1] === m))[0], d, g.S, g.Q) : at(g.S); },
  'the lightest habit since the last surprise': d => (g, r) => { const t = g.S.length, L = habits(d, 3); let from = 0, l = []; for (; from < t; from++) { l = L.filter(([h]) => holds(h, d, g.S, g.Q, from, t)); if (l.length) break; } const m = Math.min(...l.map(x => x[1])); return says(pick(r, l.filter(x => x[1] === m))[0], d, g.S, g.Q); }
};
/** Plays a game to its end and says whether it was won. */
function game(d, make, r) { const f = make(d), c = []; for (let i = 0; i < 20; i++) { const g = play(d, c); if (g.over) return g.over === 'won' ? 1 : 0; const x = f(g, r); c.push(x === null || x === undefined ? r.int(d.n) : x); } return 0; }

/* ---------- sentences, read back into habits ---------- */
const DIR = { right: 1, left: -1 }, SAY = [
  [/^it went (one cup|two cups) to the (right|left) each time$/, q => ['step', DIR[q[2]] * (q[1] === 'two cups' ? 2 : 1)]], [/^it stayed where it was$/, () => ['stay']], [/^it went one to the (right|left) of the last look$/, q => ['look', DIR[q[1]]]], [/^it went where the last look was$/, () => ['look', 0]], [/^it went to and fro between two cups$/, () => ['back']],
  [/^it came twice under each cup, then one to the (right|left)$/, q => ['pair', DIR[q[1]]]], [/^it went to the end and back$/, () => ['bounce']], [/^it went from one end to the other$/, () => ['flip']], [/^it went across from the last look$/, () => ['flook']], [/^it stayed when found and went one to the (right|left) when missed$/, q => ['if', ['stay'], ['step', DIR[q[1]]]]], [/^it went one to the (right|left) when found and stayed when missed$/, q => ['if', ['step', DIR[q[1]]], ['stay']]],
  [/^it went the same (three|four) places again and again$/, q => ['song', NUM.indexOf(q[1])]], [/^it came back to cup (\d) every second time$/, (q, d) => ['home', q[1] - 1, d.a[0] === 'home' ? d.a[2] : 1]], [/^it was right beside (where he looked|the cracked cup), to the (right|left)$/, q => ['cue', DIR[q[2]]]], [/^it was (where he looked|under the cracked cup)$/, () => ['cue', 0]], [/^it was across from (where he looked|the cracked cup)$/, () => ['cueflip']],
  [/^it went (right|left) with the hat up and (right|left) with the hat on$/, q => ['hat', ['step', DIR[q[1]]], ['step', DIR[q[2]]]]], [/^it (stayed|went right|went left) with the hat up and (stayed|went right|went left) with the hat on$/, q => ['hat', ...[q[1], q[2]].map(x => x === 'stayed' ? ['stay'] : ['step', DIR[x.slice(5)]])]]
];
const read = (s, d) => { const x = s[0].toLowerCase() + s.slice(1); for (const [e, f] of SAY) { const q = e.exec(x); if (q) return f(q, d); } return null; };
/** The first two rows, which a habit can't foretell: they must not do what it forbids. Twice under each cup: under the first one, too. */
const begins = (h, S, n) => h[0] === 'pair' ? S[1] === S[0] : h[0] === 'back' ? S[1] !== S[0] : h[0] === 'bounce' ? Math.abs(S[1] - S[0]) === 1 : h[0] === 'home' ? (S[0] === h[1]) !== (S[1] === h[1]) : true;
/** Is this story true of these rows? The habits it names have to say every row, from and up to the time it names; after an odd time the first one says every row again, from where the stone was seen (a tune: as if nothing had been). */
function tale(text, d, S, Q) {
  const all = S.length; let q = /^First (.+)\. From time (\d+) on (.+)\.$/.exec(text);
  if (q) { const a = read(q[1], d), b = read(q[3], d), v = q[2] - 1; return !!a && !!b && begins(a, S, d.n) && holds(a, d, S, Q, 0, v) && says(a, d, S.slice(0, v), Q.slice(0, v)) !== S[v] && holds(b, d, S, Q, v, all); }
  q = /^(.+), from the first time to the last\.(?: Only time (\d+) was odd\.)?$/.exec(text); if (!q) return false; const a = read(q[1], d); if (!a || !begins(a, S, d.n)) return false; if (!q[2]) return holds(a, d, S, Q, 0, all); const v = q[2] - 1; return holds(a, d, S, Q, 0, v) && says(a, d, S.slice(0, v), Q.slice(0, v)) !== S[v] && holds(a, d, beat(d, S), Q, v + 1, all);
}
const why = (d, calls) => { const g = play(d, calls); return tale(d.why, d, g.S, g.Q) && /^First /.test(d.why) === !!d.b && /was odd\.$/.test(d.why) === !!d.odd; };
/** Is what is said after a game true? */
function said(it, calls, s) {
  const d = it.data, g = play(d, calls), v = surprise(d, g), miss = seq(g.S.length).filter(t => t >= g.first && g.S[t] !== g.Q[t]); let q;
  if (g.over === 'won') { if ((q = /^Well found\. From time (\d+) on he did something else\.$/.exec(s))) return !!d.b && v === q[1] - 1; if ((q = /^Well held\. Only time (\d+) was odd\.$/.exec(s))) return !!d.odd && v === q[1] - 1 && v === d.odd[0]; return /^Found out\. He did the same thing every time\.$/.test(s) && v < 0; }
  if (/^He did the same thing every time\. Compare the rows\.$/.test(s)) return v < 0; if ((q = /^Up to time (\d+) he did the same thing every time\.$/.exec(s))) return v === +q[1] && miss.filter(t => t >= v).length < 2;
  if ((q = /^“(.+)” still held\. Only time (\d+) was odd\.$/.exec(s))) return !!d.odd && v === q[2] - 1 && v === d.odd[0] && q[1] === P.M.say(d, d.a)[0] && miss.filter(t => t > v).length > 0;
  q = /^“(.+)” worked (\w+) times\. Then it didn’t\.$/.exec(s); return !!q && !!d.b && q[1] === P.M.say(d, d.a)[0] && (NUM.includes(q[2]) ? NUM.indexOf(q[2]) : +q[2]) === seq(v).filter(t => t >= need(d.a)).length;
}
const lines = (t, n) => { let l = 1, x = 0; for (const w of t.split(' ')) { if (x && x + 1 + w.length > n) { l++; x = 0; } x += (x ? 1 : 0) + w.length; } return l; };
const BOX = { phone: { w: 366, h: 500 }, small: { w: 336, h: 254 }, big: { w: 336, h: 321 }, side: { w: 256, h: 284, wide: true }, desk: { w: 560, h: 424 }, full: { w: 760, h: 599 } };

/* ---------- every idea on every level ---------- */
const score = {}, byIdea = {}, share = {}, starts = {}, mix = {}; let sentences = 0, untrue = 0, slow = [], opens = [], held = [0, 0], later = { n: 0, two: 0 };
console.log('idea     level  changes odd plain   calls (least, middle, most)  finds needed  open calls  old habit right after the change   pictures  ms (middle, worst)');
for (const idea of P.ideas) { if (only && idea.id !== only) continue; for (let lv = idea.lv[0]; lv <= idea.lv[1]; lv++) {
  const bad = new Map(), note = b => bad.set(b, (bad.get(b) || 0) + 1), ms = [], pics = new Set(), how = { change: 0, odd: 0, plain: 0 }, len = [], fins = {}, open = []; let made = 0, traps = 0, still = [0, 0];
  for (let s = 1; s <= N; s++) {
    const c = process.cpuUsage(), it = TR.make(type, idea.id, lv, s * 7919), u = process.cpuUsage(c); ms.push((u.user + u.system) / 1000); if (!it) continue; made++; const d = it.data, kind = d.b ? 'change' : d.odd ? 'odd' : 'plain'; how[kind]++;
    { const m = mix[idea.id] = mix[idea.id] || { n: 0, odd: 0, late: 0, five: 0, fol: {} }, f = d.b && (d.b[0] === 'look' && d.b[1] ? 'beside' : d.b[0]); m.n++; if (lv > 2) { m.late++; if (d.odd) m.odd++; if (f) m.fol[f] = (m.fol[f] || 0) + 1; } if (/(.),\1,\1,\1,\1/.test(it.answer.join())) m.five++; if (f && (f === 'beside' ? 4 : SHOWN[f] || 99) > lv) note('what follows has not been shown yet: ' + f); if (!begins(d.a, d.s, d.n)) note('the first two rows do what the habit forbids'); } if (it.trap) traps++;
    if (s <= 40) for (const x of TR.lint(it)) note(x); if (s <= 40 && !same(TR.remake(it.recipe), it)) note('remake gives something else'); pics.add(J([d.n, d.s, d.q, d.cues])); starts[d.s.length] = (starts[d.s.length] || 0) + 1;
    const g = play(d, it.answer), T = P.M.table(d, it.answer); if (g.over !== 'won' || T.over !== 'won' || !same(g.S, T.s) || !same(g.Q, T.q)) note('the second engine says something else'); len.push(it.answer.length); fins[d.need] = (fins[d.need] || 0) + 1; if (it.answer.length < 5 || it.answer.length > 13) note(it.answer.length + ' calls');
    if (it.trap) { const x = play(d, it.trap.answer); if (x.over !== 'lost') note('the wrong door wins'); if (it.trap.answer.length > 13) note('the wrong door takes ' + it.trap.answer.length); } else if (kind !== 'plain') note('no wrong door');
    if (s <= 60) { const x = careful(d, lv); if (x === null) note('a careful player can lose' + (process.argv.includes('--why') ? ' ' + it.recipe + J([d.a, d.b, d.odd]) : '')); else open.push(x); }
    /* after the change: does the first habit still win now and then? */
    if (d.b) { const v = surprise(d, g); for (let t = v + 1; t < g.S.length; t++) { still[1]++; if (says(d.a, d, g.S.slice(0, t), g.Q.slice(0, t)) === g.S[t]) still[0]++; } later.n++; if (v > d.at) later.two++; }
    sentences++; if (!why(d, it.answer)) { untrue++; note('not true: ' + d.why); } if (lines(d.why, 31) > 5) note('why is too long: ' + d.why);
    const r = TR.rng(s * 31 + lv); if (s <= 40) for (let k = 0; k < 6; k++) {      // all kinds of games, well played and badly
      const f = k === 0 && it.trap ? null : k < 3 ? PLAYERS['finds the habit and takes another one after every miss'] : k < 5 ? PLAYERS['any cup'] : THINK['the lightest habit that says the last three'], c = f ? (() => { const q = f(d), c = []; while (!play(d, c).over) { const x = q(play(d, c), r); c.push(x === null || x === undefined ? r.int(d.n) : x); } return c; })() : it.trap.answer, w = P.fill(it, c), x = P.run(it, c, w), won = play(d, c).over === 'won'; sentences++;
      if (!said(it, c, x.say)) { untrue++; note('not true: ' + x.say); } if (x.end !== (won ? 'right' : 'breaks') || x.steps[x.steps.length - 1].ok !== won) note('the run ends wrong'); if (lines(x.say, 37) > 2 || x.say.split(/\s+/).length > 14) note('say is too long: ' + x.say); if (!won && (P.main(it, x.work).now || P.judge(it, P.value(it, x.work)).right)) note('no second game'); if (!won && !P.refuted(it, c, w)) note('nothing speaks against a lost game');
      if (!won) {      // the second game, lost at random, and what is explained then: the player's own rows, and no surprise that hadn't come before
        let u = x.work, n = 0; while (!P.main(it, u).now && n++ < 9) u = P.tap(it, u, 'c' + r.int(d.n)); const T = P.M.table(d, u.c), due = d.b ? d.at : d.odd ? d.odd[0] : -1, last = c.length + d.s.length - 1, e = P.tell(it, u); sentences++; if (!tale(e.say, d, T.s, T.q)) { untrue++; note('not true: ' + e.say); } if (!same(e.work.c, u.c)) note('the explanation shows another game'); if (due > last && !holds(d.a, d, T.s, T.q, 0, T.s.length)) note('a surprise in the second game');
      }
      const ats = new Set([...(P.plate(it, x.work, BOX.small) + P.tools(it, x.work, { w: 336, h: 140 })).matchAll(/data-at="([^"]+)"/g)].map(m => m[1])); for (const q of x.steps) if (!ats.has(q.at)) note('no place ' + q.at); if (!won) held[P.M.kind(d, c) === 'held' ? 0 : 1]++;
    }
    if (s <= 60) { const B = byIdea[idea.id] = byIdea[idea.id] || {}, j = (lv - 1) >> 1; for (const [k, f] of Object.entries({ ...PLAYERS, ...THINK })) { let x = 0; for (let q = 0; q < 4; q++) x += game(d, f, r) / 4; const y = B[k] = B[k] || [0, 0]; y[0] += x; y[1]++; const z = (score[k] = score[k] || {})[j] = score[k][j] || {}, q = z[idea.id] = z[idea.id] || [0, 0]; q[0] += x; q[1]++; } }
    if (s <= 30) for (const [k, b] of Object.entries(BOX)) { const L = P.M.geo(d, b); if (L.H > b.h || L.p < (k === 'side' ? 35.5 : 43.5) || L.rh < 16) note(`${k}: ${L.H} in ${b.h}, lane ${L.p}`); }
  }
  for (const k in how) share[k] = (share[k] || 0) + how[k] / made; ok(made === N, `${idea.id} level ${lv}: ${made} of ${N} made`); let k = 0; for (const [b, n] of bad) if (k++ < 6) ok(false, `${idea.id} level ${lv}: ${n}× ${b}`); if (!bad.size) ok(true);
  ms.sort((a, b) => a - b); len.sort((a, b) => a - b); const mid = ms[ms.length >> 1], worst = ms[Math.min(ms.length - 1, Math.floor(ms.length * 0.995))]; slow.push([mid, worst, idea.id + ' ' + lv]); opens.push(...open);
  ok(pics.size >= Math.min(N, 200) * 0.9, `${idea.id} level ${lv}: only ${pics.size} different starts of ${N}`); if (lv > 4 && N > 11) ok(traps > made / 2, `${idea.id} level ${lv}: a wrong door in ${traps} of ${made}`);
  console.log(idea.id.padEnd(8), String(lv).padStart(3), String(how.change).padStart(8), String(how.odd).padStart(4), String(how.plain).padStart(5), `${len[0]}, ${len[len.length >> 1]}, ${len[len.length - 1]}`.padStart(16), J(fins).padStart(26), (add(open) / Math.max(1, open.length)).toFixed(1).padStart(8), (still[1] ? Math.round(100 * still[0] / still[1]) + ' %' : '-').padStart(16), String(pics.size).padStart(20), mid.toFixed(1).padStart(9), worst.toFixed(0).padStart(5));
} }
const mean = (k, j) => { const l = Object.values((score[k] || {})[j] || {}).map(x => x[0] / x[1]); return l.length ? 100 * add(l) / l.length : null; };
console.log('\nsimple players, games won in per cent, by levels\n' + ' '.repeat(56) + '  1-2  3-4  5-6  7-8 9-10 11-12');
for (const [name, l] of [['', PLAYERS], ['those who think, but look back only a little:', THINK]]) { if (name) console.log(name); for (const k in l) { const v = seq(6).map(j => mean(k, j)); console.log(k.padEnd(56) + v.map(x => x === null ? '    -' : String(Math.round(x)).padStart(5)).join('')); if (!only && !name && N > 30) v.forEach((x, j) => { if (j > 1) ok(x === null || x < (/^finds the habit/.test(k) ? /every miss/.test(k) ? 65 : 45 : 40), `${k}: ${Math.round(x)} % at levels ${2 * j + 1}-${2 * j + 2}`); }); } }
if (process.argv.includes('--ideas')) { const n = Object.keys(PLAYERS).concat(Object.keys(THINK)); console.log('\nper idea: ' + n.map((k, i) => (i + 1) + ' ' + k).join(' · ')); for (const [id, q] of Object.entries(byIdea)) console.log(id.padEnd(8) + n.map(k => String(Math.round(100 * q[k][0] / q[k][1])).padStart(5)).join('')); }
/* a miss must never always mean a new habit, the first habit must not tell the second, and nobody should tap the same cup all the time */
console.log('\nidea     one odd time  what follows most often          five equal calls'); for (const [id, m] of Object.entries(mix)) { const l = Object.entries(m.fol).sort((a, b) => b[1] - a[1]), c = add(l.map(x => x[1])), top = l[0] || ['-', 0], odd = m.late ? m.odd / m.late : null; console.log(id.padEnd(8), (odd === null ? '-' : Math.round(100 * odd) + ' %').padStart(12), `  ${top[0]} ${Math.round(100 * top[1] / Math.max(1, c))} %`.padEnd(34), Math.round(100 * m.five / m.n) + ' %'); if (N > 30) { ok(odd === null || odd > (N < 100 ? 0.08 : 0.14) && odd < 0.5, `${id}: one odd time in ${Math.round(100 * odd)} % of the games`); ok(top[1] < 0.55 * c, `${id}: ${top[0]} follows in ${Math.round(100 * top[1] / c)} %`); ok(m.five < 0.34 * m.n, `${id}: five equal calls in ${m.five} of ${m.n}`); } }
const all = add(Object.values(share)); console.log(`\nwhat happens: ${Object.entries(share).map(([k, v]) => k + ' ' + Math.round(100 * v / all) + ' %').join(', ')}; the change shows later than it comes in ${Math.round(100 * later.two / Math.max(1, later.n))} %`); console.log(`${sentences} sentences read back, ${untrue} not true; open calls of a careful player: ${add(opens) / opens.length < 0.05 ? 0 : (add(opens) / opens.length).toFixed(1)} on average, ${Math.max(...opens)} at most`);
slow.sort((a, b) => b[0] - a[0]); console.log('slowest: ' + slow.slice(0, 3).map(x => `${x[2]} ${x[0].toFixed(1)} / ${x[1].toFixed(0)} ms`).join(', ')); ok(slow[0][0] < (N < 40 ? 15 : 5) && Math.max(...slow.map(x => x[1])) < 200, 'too slow');      // short runs are made on a full machine

/* ---------- the place as a whole ---------- */
if (!only) {
  for (let l = 1; l <= 12; l++) ok(P.ideas.filter(i => !i.law && l >= i.lv[0] && l <= i.lv[1]).length >= 2, `level ${l} has fewer than two ideas without a law`); ok(P.ideas.length >= 10, 'ten ideas');
  const HINT = /chang|new |switch|still|until|other habit|any more|turn/i; for (const s of [P.name, P.how, ...P.levels, TR.make(type, 'round', 1, 1).ask]) ok(!HINT.test(s), 'gives it away: ' + s);
  /* the guided game: two calls are shown, three are the player's own; the rows before it have no rings, so that the first ring is one's own */
  { const it = TR.scripted(type, 'controls'), rings = w => (P.plate(it, w, BOX.phone).match(/class="moving-ring[^"]*" cx/g) || []).length, right = w => { const g = P.M.table(it.data, w.c.concat(0)); return g.s[g.s.length - 1]; }; for (const x of TR.lint(it)) ok(false, 'controls: ' + x); ok(same(TR.remake(it.recipe), it), 'controls: remake gives something else');
    let w = P.start(it); ok(rings(w) === 0 && !/looked/.test(P.plate(it, w, BOX.phone) + P.words(it, w)), 'controls: a ring before the first call'); for (const g of it.guide) { ok(lines(g.say, 41) <= 2 && !HINT.test(g.say), 'controls: ' + g.say); ok(g.at === 'c' + right(w), 'the guide points at the stone'); w = P.tap(it, w, g.at); }
    ok(rings(w) === 2 && /you looked/.test(P.plate(it, w, BOX.phone)) && !P.main(it, w).now, 'controls: one’s own rings'); ok(/^Where next\? /.test(P.ask(it, w)), 'controls: asks for the next one'); const miss = P.tap(it, w, 'c' + (right(w) + 1) % 3); ok(/another cup/.test(P.ask(it, miss)) && lines(P.ask(it, miss), 41) <= 2, 'controls: says what a miss was');
    for (const start of [w, miss]) { let u = start, n = 0; while (!P.main(it, u).now && n++ < 9) u = P.tap(it, u, 'c' + right(u)); ok(n === 3 && P.judge(it, u.c).right && P.run(it, u.c, u).say === 'Found five times. The stone went one cup on each time.' && P.M.table(it.data, u.c).got === 5, 'controls: three calls of one’s own win it'); } }
  /* the words for the rings stand over the first row when a game begins */
  for (const i of P.ideas) for (const [k, b] of Object.entries(BOX)) { const it = TR.make(type, i.id, i.lv[1], 5); ok(/moving-legend.*stone.*somebody looked/.test(P.plate(it, P.start(it), b)), `${i.id}, ${k}: no words for the rings`); }
  /* played as the screen does it: tap by tap, the second game too */
  const r = TR.rng(9), tally = {}; for (const i of P.ideas) for (let s = 1; s <= 6; s++) {
    const it = TR.make(type, i.id, r.range(i.lv[0], i.lv[1]), s * 77), d = it.data; let w = P.start(it), n = 0; ok(!P.main(it, w).ready && !P.main(it, w).now && P.main(it, w).why, 'the start can’t be handed in');
    const twin = Object.assign(TR.clone(it), { data: Object.assign(TR.clone(d), { b: null, odd: null, at: null }) });
    while (!P.main(it, w).now && n++ < 30) { const g = play(d, w.c), v = surprise(d, g); if (v < 0) ok(P.plate(it, w, BOX.phone) === P.plate(twin, w, BOX.phone) && P.tools(it, w, { w: 366, h: 178 }) === P.tools(twin, w, { w: 366, h: 178 }) && P.words(it, w) === P.words(twin, w), it.recipe + ': the screen knows more than the player'); const html = P.tools(it, w, { w: 366, h: 178 }), t = />“([^”]*)”</.exec(html); ok(!!t && !HINT.test(t[1]) && lines(t[1], 32) <= 3, 'what the Rival says: ' + (t && t[1])); const k = 'c' + (r.chance(0.55) ? play(d, w.c.concat(0)).S[g.S.length] : r.int(d.n)), u = P.tap(it, w, k); ok(u !== w && u.fixed === true && u.c.length === w.c.length + 1 && P.tap(it, w, 'c9') === w && !P.keys(it)['9'], 'a tap is a call'); w = Object.assign({}, u); delete w.fixed; }
    const a = P.value(it, w), won = P.judge(it, a).right; tally[won ? 'won' : 'lost'] = (tally[won ? 'won' : 'lost'] || 0) + 1; ok(P.main(it, w).now && P.main(it, w).ready && P.main(it, w).final && P.tap(it, w, 'c0') === w, 'the game ends by itself');
    if (!won) { let w2 = P.run(it, a, w).work; ok(w2.again && !P.main(it, w2).now, 'the second game'); for (let q = 0; q < 6 && !P.main(it, w2).now; q++) { const t = P.M.table(d, w2.c.concat(0)); w2 = P.tap(it, w2, 'c' + t.s[t.s.length - 1]); } ok(P.judge(it, P.value(it, w2)).right && w2.c.length === a.length + 3 && P.run(it, w2.c, w2).end === 'right', it.recipe + ': three finds win the second game'); const f = P.fill(it, w2.c); ok(f.again && P.main(it, f).now, 'fill knows the second game'); let w3 = P.run(it, a, w).work; for (let q = 0; q < 2; q++) { const t = P.M.table(d, w3.c.concat(0)); w3 = P.tap(it, w3, 'c' + (t.s[t.s.length - 1] + 1) % d.n); } ok(P.main(it, w3).now && !P.judge(it, w3.c).right && P.run(it, w3.c, w3).end === 'breaks', it.recipe + ': two misses lose it'); }
  }
  console.log('played by taps: ' + J(tally));
}
end('moving');
