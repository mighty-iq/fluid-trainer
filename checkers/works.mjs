/* Second check of Does it work?. Shares no code with the app. It reads the picture a player sees: the little figures (full, half, hollow, gone) by the row they stand in, the pictures and words in front of the rows,
   the buttons, the sentence above and the card of the one who is asked about. From that alone it works out which two rows can be compared and what they say, and then asks the judge about every answer that can be given.

   How it reasons, in its own words: a row is a group of people; I may hold two rows against each other if the people in them are alike in everything the board tells me, except for the thing in question.
   Where the board tells me nothing about who sits in a row, I take it that the rows are alike. Where something is hidden, I try every way it could be.

   node checkers/works.mjs [--n 60] [--ideas a,b] [--spoil]      --spoil says "no difference" where it helps or harms, and the other way round */
import { run, started } from './cli.mjs';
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
if (started(import.meta.url)) run('works', 'works', check, { spoil: it => { it.answer = { p: it.answer.p, say: it.answer.say === 'same' ? 'helps' : 'same' }; } });
