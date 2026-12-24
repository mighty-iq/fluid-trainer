/* Second check of Does it work?. Shares no code with the app. It reads the picture a player sees: the little figures (full, half, hollow, gone) by the row they stand in, the pictures and words in front of the rows,
   the buttons, the sentence above and the card of the one who is asked about. From that alone it works out which two rows can be compared and what they say, and then asks the judge about every answer that can be given.

   How it reasons, in its own words: a row is a group of people; I may hold two rows against each other if the people in them are alike in everything the board tells me, except for the thing in question.
   Where the board tells me nothing about who sits in a row, I take it that the rows are alike. Where something is hidden, I try every way it could be.

   node checkers/works.mjs [--n 60] [--ideas a,b] [--spoil] [--readings]      --readings: what other ways to read the question would say · --spoil says "no difference" where it helps or harms, and the other way round */
import { run, started, arg, flag } from './cli.mjs'; import { load } from '../tests/load.mjs';
const sum = l => l.reduce((a, b) => a + b, 0), BOX = { w: 366, h: 480 };
/* how it ended: what is good */
const GOOD = ['stayed dry', 'won', 'finished', 'still stood', 'stood the tide', 'flew far', 'flew', 'rose', 'lost the hiccups', 'came home', 'came back', 'slept all night', 'stayed whole', 'passed', 'slept well', 'had no pain', 'healed', 'popped', 'got faster', 'did better', 'slept longer', 'ran better', 'rose higher'];
const BAD = ['got wet', 'lost', 'gave up', 'melted', 'fell', 'crashed', 'stayed flat', 'still had them', 'got lost', 'ran off', 'did not', 'cracked', 'failed', 'lay awake', 'had pain', 'still itched', 'stayed hard', 'got slower', 'did worse', 'slept less', 'ran worse', 'fell flat'];
const strip = s => s.replace(/<[^>]*>/g, '').trim();

/** One view as a player sees it: [{ id, things: [names], word, n: { on, mid, off, gone }, text, veil, half: people by what they got }]. */
export function look(P, it, view) {
  let w = P.start(it); if (view) w = P.tap(it, w, view); const html = P.plate(it, w, BOX), pics = Object.fromEntries(Object.entries(P.W.PIC).map(([k, v]) => [v, k])), rows = [];
  for (const m of html.matchAll(/<div class="works-row[^"]*"([^>]*)>([\s\S]*?)<\/div>/g)) {
    const px = k => +new RegExp(`[;"]${k}:(-?[\\d.]+)`).exec(m[1])[1], lab = m[2].split('<span class="works-count">')[0], seen = [...lab.matchAll(/<svg viewBox="0 0 24 24" class="works-pic ?([^"]*)"[^>]*>([\s\S]*?)<\/svg>/g)].map(q => ({ k: pics[q[2]], no: q[1].includes('works-not') }));
    const em = /<em[^>]*>([^<]*)<\/em>/.exec(lab), town = /<b class="works-town"[^>]*><span>([^<]*)<\/span><\/b>/.exec(lab); rows.push({ id: /data-at="([^"]+)"/.exec(m[1])[1], x: px('left'), y: px('top'), w: px('width'), h: px('height'), things: seen.filter(q => !q.no).map(q => q.k).sort(), not: seen.filter(q => q.no).map(q => q.k), word: em ? em[1] : '', town: town ? town[1] : null, text: strip(m[2].split('<span class="works-count">')[1].replace(/<i>/g, ' ')), l: [], veil: false, tags: [] });
  }
  rows.forEach((r, i) => { if (!r.town && i && rows[i - 1].town && rows[i - 1].x === r.x) r.town = rows[i - 1].town; });
  const at = (x, y) => rows.find(r => x >= r.x - 1 && x <= r.x + r.w && y >= r.y - 1 && y <= r.y + r.h), svg = html.slice(html.indexOf('<svg class="works-figs"'));
  for (const m of svg.matchAll(/<g data-k="([^"]+)" transform="translate\((-?[\d.]+) (-?[\d.]+)\) scale\(([\d.]+)\)" class="works-(on|off|mid|gone)([^"]*)"/g)) { const r = at(+m[2] + 6 * m[4], +m[3] + 8 * m[4]); if (!r) throw new Error('a figure stands outside every row'); r.l.push({ x: +m[2], e: m[5], hue: (/works-c\d/.exec(m[6]) || [''])[0] }); }
  for (const m of svg.matchAll(/<g data-k="cur([^"]+)"><path class="works-cloth" d="M(-?[\d.]+) (-?[\d.]+)/g)) at(+m[2] + 2, +m[3] + 4).veil = true;
  for (const m of svg.matchAll(/<g class="works-tag" transform="translate\((-?[\d.]+) (-?[\d.]+)\)">([\s\S]*?)<text[^>]*>(\d+)<\/text>/g)) at(+m[1] + 2, +m[2] + 14).tags.push({ x: +m[1], n: +m[4], no: m[3].includes('works-not'), things: [...m[3].matchAll(/class="works-pic[^"]*">([\s\S]*?)<\/svg>/g)].map(q => pics[q[1]]).sort() });
  for (const r of rows) r.n = { on: 0, mid: 0, off: 0, gone: 0, ...Object.fromEntries(['on', 'mid', 'off', 'gone'].map(e => [e, r.l.filter(q => q.e === e).length])) };
  return { rows, html };
}
/** Everything on the board: the views, the thing in question, who is asked about, what counts. */
export function read(TR, P, it) {
  const W = P.W, w0 = P.start(it), buttons = [...P.tools(it, w0, { w: 366, h: 108 }).matchAll(/data-do="(v[a-z0-9]+)"[^>]*>([^<]*)</g)].map(m => ({ id: m[1], name: m[2] })), first = look(P, it), B = { views: {}, order: [], start: null };
  if (!buttons.length) { B.views.only = first; B.start = 'only'; } for (const b of buttons) { B.views[b.id] = look(P, it, b.id); B.views[b.id].name = b.name; if (b.id === 'v' + w0.v) B.start = b.id; }
  const key = first.html.split('works-key')[1].split('</div>')[0], ends = [...key.matchAll(/<\/svg>([^<]*)<\/span>/g)].map(m => m[1]).filter(e => e !== 'left early'); B.up = GOOD.includes(ends[0]) ? 1 : BAD.includes(ends[0]) ? -1 : 0; B.ends = ends; if (!B.up || ends.slice(1).some(e => !GOOD.includes(e) && !BAD.includes(e) && !/the same/.test(e))) throw new Error('unknown ending: ' + ends);
  const names = Object.entries(W.THING).sort((a, b) => b[1].length - a[1].length), text = it.ask + ' '; B.x = /\ba lot of it\b/.test(text) ? 'lots' : (names.find(([, n]) => text.includes(n)) || [])[0]; if (!B.x) throw new Error('which thing? ' + it.ask);
  const who = /class="works-who"[\s\S]*?<b>([^<]*)<\/b>/.exec(first.html); B.who = null; if (who) { const has = Object.entries(W.HAS).filter(([, t]) => who[1].includes(t + ' already')).map(x => x[0]), dim = Object.values(W.DIM).flatMap(D => D.who.map((t, k) => ({ t, w: D.n[k] }))).filter(q => q.t && who[1].endsWith(' ' + q.t + '.')).sort((a, b) => b.t.length - a.t.length)[0]; B.who = has.length ? { has } : /has nothing yet/.test(who[1]) ? { has: [] } : dim ? { kind: dim.w, words: Object.values(W.DIM).filter(D => D.who.some((t, k) => t === dim.t && D.n[k] === dim.w)).map(D => D.n) } : null; if (!B.who) throw new Error('who? ' + who[1]); }
  B.three = ends.length > 2; B.counts = !B.three ? n => n.on : /“(Above all, not|.*(no worse|not worse))/.test(it.ask) ? n => n.on + n.mid : n => n.on; return B;
}
/** Works out the answer: { say, pairs: ['a-b', …] }. */
export function solve(TR, P, it) {
  const B = read(TR, P, it), V = Object.values(B.views), isEnd = v => v.rows.every(r => B.ends.includes(r.word)) && v.rows.some(r => r.tags.length), base = V.filter(v => !isEnd(v)), end = V.find(isEnd), later = v => / after$/.test(v.name || ''), all = base.find(v => v.name === 'All' || !v.name), cuts = base.filter(v => v !== all), x = B.x;
  const size = n => n.on + n.mid + n.off + n.gone, good = n => B.up > 0 ? B.counts(n) : size(n) - n.gone - B.counts(n), pair = (a, b) => [a.id, b.id].sort().join('-'), found = [], thing = r => r.things.join();
  /* a row that nobody can see: the same people from "All", without the ones that can be seen */
  for (const v of cuts) for (const r of v.rows) if (r.veil) { const whole = all.rows.find(q => thing(q) === thing(r)), others = v.rows.filter(q => q !== r && thing(q) === thing(r)); if (others.some(q => q.veil)) throw new Error('two hidden rows of one group'); r.n = Object.fromEntries(['on', 'mid', 'off', 'gone'].map(e => [e, whole.n[e] - sum(others.map(q => q.n[e]))])); }
  /* the mix of a row: how its people spread over the kinds of every cut that was there before */
  const mix = r => cuts.filter(v => !later(v)).map(v => { const own = v.rows.filter(q => thing(q) === thing(r)), words = [...new Set(v.rows.map(q => q.town || q.word))].sort(), t = sum(own.map(q => size(q.n))); return words.map(z => { const q = own.find(k => (k.town || k.word) === z); return q ? size(q.n) / t : 0; }); }), near = (a, b) => a.every((l, i) => l.every((z, j) => Math.abs(z - b[i][j]) < 1e-9));
  const verdict = (a, b) => { const A = size(a.n), C = size(b.n), lo = r => good(r.n) / size(r.n), hi = r => (good(r.n) + r.n.gone) / size(r.n); if (!A || !C) return null; if (a.n.gone || b.n.gone) return lo(a) > hi(b) + 1e-9 ? 'helps' : hi(a) < lo(b) - 1e-9 ? 'harms' : '?'; const z = lo(a) - lo(b); return Math.abs(z) < 1e-9 ? 'same' : z > 0 ? 'helps' : 'harms'; };
  const compare = (v, a, b) => {      // a with the thing, b without
    if (!a.things.includes(x) || b.things.includes(x) || a.things.filter(t => t !== x).join() !== b.things.join()) return; if (a.town !== b.town || v !== all && a.word !== b.word) return; if (v !== all && later(v)) return;
    if (B.who && B.who.has && b.things.join() !== B.who.has.slice().sort().join()) return; if (B.who && B.who.kind && (v === all || a.word !== B.who.kind)) return;
    if (v === all && !near(mix(a), mix(b))) return; if (v !== all && cuts.length > 1) { const hue = (r, h) => r.l.filter(q => q.hue === h).length / r.l.length, all4 = [...new Set(a.l.concat(b.l).map(q => q.hue))]; if (all4.some(h => Math.abs(hue(a, h) - hue(b, h)) > 1e-9)) return; }      // with two cuts the colours tell the other one
    found.push({ v, p: pair(a, b), say: verdict(a, b), town: a.town });
  };
  if (all && all.rows.some(r => r.veil)) {      // the length of a row is hidden, unless a number says it
    if (all.rows.every(r => / of \d+/.test(r.text))) for (const r of all.rows) { const [, a, n] = /(\d+) +of (\d+)/.exec(r.text); if (+a !== r.n.on) throw new Error('the number does not fit the figures'); r.n.off = n - a; } else return { say: '?', pairs: [], B };
  }
  if (!all && end) {      // only cut by how it ended
    if (end.rows.length < 2) return { say: '?', pairs: [], B }; const [f, h] = end.rows.map(r => ({ a: sum(r.tags.filter(t => !t.no && t.things.includes(x)).map(t => t.n)), b: sum(r.tags.filter(t => t.no || !t.things.includes(x)).map(t => t.n)), full: r.word === B.ends[0] })).sort((p, q) => q.full - p.full), z = (f.a / (f.a + h.a) - f.b / (f.b + h.b)) * B.up; return { say: Math.abs(z) < 1e-9 ? 'same' : z > 0 ? 'helps' : 'harms', pairs: [pair(end.rows[0], end.rows[1])], B };
  }
  for (const v of base) for (const a of v.rows) for (const b of v.rows) if (a !== b) compare(v, a, b);
  let fair = found.filter(q => q.say && q.say !== '?'); if (new Set(fair.map(q => q.say)).size > 1) fair = B.who ? [] : fair.filter(q => q.v === all); if (!fair.length) return { say: '?', pairs: [], B }; if (new Set(fair.map(q => q.say)).size > 1) return { say: 'none', pairs: [], B };
  const pairs = fair.map(q => q.p); if (end && !B.three && all.rows.length === 2 && fair.some(q => q.v === all)) pairs.push(pair(end.rows[0], end.rows[1])); return { say: fair[0].say, pairs, B };
}
export function check(TR, it) {
  const P = TR.places.works, bad = [], S = solve(TR, P, it), say = (ok, t) => { if (!ok) bad.push(t); }; say(S.say === it.answer.say, `I say ${S.say}, the app says ${it.answer.say}`); if (it.answer.p) say(S.pairs.includes(it.answer.p.slice().sort().join('-')), 'the pair of the app is none of mine: ' + it.answer.p);
  for (const v of Object.values(S.B.views)) {      // the numbers beside the rows are the numbers of the figures, and every view shows the same crowd
    for (const r of v.rows) if (!r.veil) { const n = r.n, t = r.text.replace(/\s+/g, ' '); if (r.tags.length) say(+t === r.l.length && sum(r.tags.map(q => q.n)) === r.l.length, `row ${r.id}: ${t}, but ${r.l.length} figures`); else if (S.B.three) say(t.replace(/ /g, '') === `${n.on}${n.mid}${n.off}`, `row ${r.id}: ${t}`); else if (r.town) say(+t === n.on, `row ${r.id}: ${t}`); else say(t === `${n.on} of ${n.on + n.off}`, `row ${r.id}: ${t} beside ${n.on} and ${n.off}`); say(new Set(r.l.map(q => q.hue)).size < 2 || Object.values(S.B.views).length > 3, `row ${r.id}: two colours`); }
    if (!it.data.veil && !it.data.left) say(sum(v.rows.map(r => r.l.length)) === sum(Object.values(S.B.views)[0].rows.map(r => r.l.length)), 'the views show crowds of different sizes');
  }
  const ids = Object.values(S.B.views).flatMap(v => v.rows.map(r => r.id).flatMap((a, i, l) => l.slice(i + 1).map(b => [a, b].sort())));      // every answer that can be given
  for (const verdict of ['helps', 'harms', 'same', '?']) for (const p of verdict === '?' ? [null] : ids.concat([null])) { const mine = verdict === S.say && (verdict === '?' || !!p && S.pairs.includes(p.join('-'))), its = P.judge(it, { p, say: verdict }).right; if (mine !== its) say(false, `${verdict} with ${p}: the judge says ${its}, I say ${mine}`); }
  return bad;
}
/* ---------- other ways to read the question ---------- */
const lf = n => { let t = 0; for (let i = 2; i <= n; i++) t += Math.log(i); return t; };
/** How likely is a table at least as uneven as this one, if it does nothing (Fisher, both sides)? */
const chance = (a, n, b, m) => { const k = a + b, N = n + m, p = i => Math.exp(lf(n) + lf(m) + lf(k) + lf(N - k) - lf(N) - lf(i) - lf(n - i) - lf(k - i) - lf(m - k + i)), p0 = p(a); let t = 0; for (let i = Math.max(0, k - m); i <= Math.min(k, n); i++) if (p(i) <= p0 * (1 + 1e-9)) t += p(i); return t; };
/** What the board shows, without asking what is fair: the two rows of all, the like pairs of every cut, everybody by what they got. */
function board(TR, P, it) {
  const S = solve(TR, P, it), B = S.B, x = B.x, V = Object.values(B.views), isEnd = v => v.rows.every(r => B.ends.includes(r.word)) && v.rows.some(r => r.tags.length), base = V.filter(v => !isEnd(v)), all = base.find(v => v.name === 'All' || !v.name), size = n => n.on + n.mid + n.off + n.gone;
  const Z = { up: B.up, who: B.who, all: null, kinds: [], lone: false, B }, row = (r, bad) => { const n = r.n, stay = size(n) - (bad ? 0 : n.gone), full = B.counts(n); return { good: B.up > 0 ? full : size(n) - n.gone - full, n: stay, full, plus: n.on, minus: n.off, gone: n.gone }; }, pairs = v => v.rows.flatMap(a => v.rows.filter(b => a !== b && a.things.includes(x) && !b.things.includes(x) && (v === all || (a.word || '') === (b.word || '') && a.town === b.town)).map(b => ({ a, b, like: a.things.filter(t => t !== x).join() === b.things.join() })));
  const seen = r => !r.veil && size(r.n) > 0; if (all) { const l = pairs(all).filter(q => seen(q.a) && seen(q.b)), q = l.find(z => z.like) || l[0]; if (q) Z.all = [row(q.a), row(q.b)]; Z.first = l[0] && [row(l[0].a), row(l[0].b)]; const w = all.rows.filter(seen); Z.mass = [w.filter(r => r.things.includes(x)), w.filter(r => !r.things.includes(x))].map(g => g.length ? g.map(r => row(r)).reduce((t, r) => ({ good: t.good + r.good, n: t.n + r.n })) : null); Z.left = q && [row(q.a, true), row(q.b, true)]; Z.veil = all.rows.some(r => r.veil) || !q; }
  for (const v of base.filter(q => q !== all)) { for (const q of pairs(v)) if (seen(q.a) && seen(q.b)) Z.kinds.push([row(q.a), row(q.b)]); const w = [...new Set(v.rows.map(r => r.town || r.word))]; if (w.some(z => !v.rows.some(r => (r.town || r.word) === z && r.things.includes(x)) || !v.rows.some(r => (r.town || r.word) === z && !r.things.includes(x)))) Z.lone = true; }
  return Z;
}
const by = (x, y) => Math.abs(x - y) < 1e-9 ? 'same' : x > y ? 'helps' : 'harms', sh = r => r.good / r.n, pv = q => by(sh(q[0]), sh(q[1])), gap = q => Math.abs(sh(q[0]) - sh(q[1])), mass = q => q[0].n + q[1].n, top = (l, f) => l.slice().sort((a, b) => f(b) - f(a))[0], K = Z => Z.kinds.length ? Z.kinds : Z.all ? [Z.all] : [];
const READINGS = {
  'it always helps': [() => 'helps', 'no reading'], 'more full ones with it': [Z => Z.all && by(Z.all[0].full, Z.all[1].full), 'the numbers beside the rows; the run'], 'more good endings with it': [Z => Z.all && by(Z.all[0].good, Z.all[1].good), 'the numbers beside the rows; the run'],
  'all together, by share': [Z => Z.all && pv(Z.all), 'the run: who is in these two rows'], 'the first like pair on the board': [Z => K(Z)[0] && pv(K(Z)[0]), 'the card; the run'], 'the last like pair on the board': [Z => K(Z).length && pv(K(Z)[K(Z).length - 1]), 'the card; the run'],
  'the pair with the biggest difference': [Z => K(Z).length && pv(top(K(Z), gap)), 'the run'], 'the pair with the smallest difference': [Z => K(Z).length && pv(top(K(Z), q => -gap(q))), 'the run'], 'the biggest pair': [Z => K(Z).length && pv(top(K(Z), mass)), 'the run'], 'the smallest pair': [Z => K(Z).length && pv(top(K(Z), q => -mass(q))), 'the run'],
  'most pairs decide': [Z => { const l = K(Z).map(pv), h = l.filter(x => x === 'helps').length, a = l.filter(x => x === 'harms').length; return l.length && by(h, a); }, 'how-to: about all that had it'], 'one pair that helps is enough': [Z => K(Z).length && (K(Z).some(q => pv(q) === 'helps') ? 'helps' : 'same'), 'the run'], 'one pair that harms is enough': [Z => K(Z).length && (K(Z).some(q => pv(q) === 'harms') ? 'harms' : 'same'), 'the run'],
  'two pairs disagree: can’t be known': [Z => K(Z).length && (new Set(K(Z).map(pv)).size > 1 ? '?' : pv(K(Z)[0])), 'how-to: about all that had it; the card'], 'cut by kind: can’t be known': [Z => Z.all && (Z.kinds.length ? '?' : pv(Z.all)), 'the run: these two rows can tell'], 'more than half ended well with it': [Z => Z.all && by(sh(Z.all[0]), 0.5), 'the row without it'],
  'about everybody, also a kind that never had it': [(Z, it) => Z.lone ? '?' : it.answer.say, 'how-to: about all that had it'], 'it could be chance (1 in 20)': [(Z, it) => { if (!Z.all || it.answer.say === '?' || it.answer.say === 'same') return it.answer.say; const l = [Z.all, ...Z.kinds].filter(q => pv(q) === it.answer.say); return l.length && l.some(q => chance(q[0].good, q[0].n, q[1].good, q[1].n) <= 0.05) ? it.answer.say : '?'; }, 'how-to: chance is left out'],
  'every pair weighs the same': [Z => { const l = K(Z); return l.length && by(l.reduce((t, q) => t + sh(q[0]), 0) / l.length, l.reduce((t, q) => t + sh(q[1]), 0) / l.length); }, 'how-to: about all that had it'], 'against everybody without it, whatever else they had': [Z => Z.mass && Z.mass[0] && Z.mass[1] && pv(Z.mass), 'the run: these rows differ in …, too'], 'against the first row without it': [Z => Z.first && pv(Z.first), 'the run: these rows differ in …, too'],
  'whoever left ended badly': [Z => Z.left && (Z.left.some(r => r.gone) ? pv(Z.left) : pv(Z.all)), 'the run: it could be like this'], 'whoever left doesn’t count': [Z => Z.all && pv(Z.all), 'the run: it could be like this'], 'better minus worse': [Z => Z.all && by((Z.all[0].plus - Z.all[0].minus) / Z.all[0].n, (Z.all[1].plus - Z.all[1].minus) / Z.all[1].n), 'the question names what counts']
};
function readings(TR, items) {
  const res = Object.fromEntries(Object.keys(READINGS).map(k => [k, [0, 0]])); let n = 0; for (const it of items) { n++; const Z = board(TR, TR.places.works, it); for (const [k, [f]] of Object.entries(READINGS)) { const v = f(Z, it); if (!v) continue; res[k][0]++; if (v !== it.answer.say) res[k][1]++; } }
  console.log(`${n} puzzles\n` + 'the reading'.padEnd(56) + 'gives an answer %   another verdict %   what speaks against it'); for (const [k, [a, b]] of Object.entries(res)) console.log(k.padEnd(56) + String(Math.round(100 * a / n)).padStart(10) + String(Math.round(100 * b / n)).padStart(20) + '           ' + READINGS[k][1]);
}
if (started(import.meta.url) && flag('readings')) { const TR = load(['works']), P = TR.places.works, items = [], N = +arg('n', 20), only = arg('ideas', '').split(',').filter(Boolean); for (const i of P.ideas) if (!only.length || only.includes(i.id)) for (let l = i.lv[0]; l <= i.lv[1]; l++) for (let s = 1; s <= N; s++) { const it = TR.make('works', i.id, l, 7919 * s + l); if (it) items.push(it); } readings(TR, items); }
else if (started(import.meta.url)) run('works', 'works', check, { spoil: it => { it.answer = { p: it.answer.p, say: it.answer.say === 'same' ? 'helps' : 'same' }; } });
