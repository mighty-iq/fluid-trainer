/* Show me and "What decided it?": every place, idea and level with several seeds: node tests/helps.test.mjs [seeds] [places]
   At is on the screen · word limits · every sentence is true (checked here against the data of the puzzle, one rule per kind of sentence; a sentence nobody can check fails) ·
   it isn't the answer (at most one in four of the things pointed at is part of a right answer by itself) · no sentence of a law · no word of ours reaches the player. */
import fs from 'node:fs'; import path from 'node:path'; import vm from 'node:vm'; import { load, ok, end, root } from './load.mjs'; import { dash } from '../tools/rows.mjs';
const TR = load(), args = process.argv.slice(2), draft = args.find(a => a.endsWith('.js')), SEEDS = +(args.find(a => /^\d+$/.test(a)) || 4), only = (args.find(a => /^[a-z.,]+$/.test(a)) || '').split(',').filter(Boolean);
if (draft) vm.runInThisContext(fs.readFileSync(path.resolve(draft), 'utf8'), { filename: draft });
const H = TR.helps, G = TR.worlds.grids, M = TR.worlds.machines, Y = TR.worlds.figures.yes, NUM = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
const n_ = w => { const i = NUM.indexOf(String(w).toLowerCase()); return i >= 0 ? i : +w; }, size = s => s.split(/\s+/).length, low = s => s.toLowerCase(), quick = it => it.trap ? it.trap.answer : it.law && it.law.without !== undefined ? it.law.without : null, BOX = { w: 366, h: 420 }, uniq = l => [...new Set(l)];
const MOVES = ['fits', 'settle', 'else'], P = TR.places, idx = at => +/\d+/.exec(at)[0], count = (l, f) => l.filter(f).length;

/* ---------- the sentences ---------- */
/** The quick answer stops exactly there, says the run of the place. */
const stops = (it, w, at) => { const a = quick(it), p = P[it.place], own = w || p.fill(it, a), x = p.refuted(it, a, own); return !!x && x.at === at && !p.judge(it, a).right; };
const said = it => { const a = quick(it), p = P[it.place]; return p.run(it, a, p.fill(it, a)).say; };
const ask = () => true;      // a question or an advice: it claims nothing
const grid = t => t.split('/').map(r => [...r]);
const cut = s => s.replace(/[.“”]/g, '').toLowerCase();
const apart = (a, b) => a.filter((v, i) => v !== b[i]).length;
const RULES = {
  missing: [
    [/^“(.+)”\? Look at (row|column) (\d+)\.$/, (m, it, w, at) => stops(it, null, at) && cut(said(it)).includes(cut(m[1])) && +(m[2] === 'row' ? /r(\d)/ : /c(\d)/).exec(at)[1] === m[3] - 1],
    [/^The first rule that comes to mind breaks in (row|column) (\d+)\.$/, (m, it, w, at) => stops(it, null, at) && +(m[1] === 'row' ? /r(\d)/ : /c(\d)/).exec(at)[1] === m[2] - 1],
    [/^Go through (row|column) (\d+) from here\. (A lot|One thing|Two things)/, (m, it) => { const t = it.data.t, l = (m[1] === 'row' ? t[m[2] - 1] : t.map(r => r[m[2] - 1])).filter(Boolean), v = count([0, 1, 2, 3], f => new Set(l.map(p => p[f])).size > 1); return m[3] === 'A lot' ? v > 2 : v === n_(m[3].split(' ')[0]); }],
    [/^“(.+)” breaks here, in (row|column) (\d+)\.$/, (m, it, w, at) => stops(it, null, at) && +(m[2] === 'row' ? /r(\d)/ : /c(\d)/).exec(at)[1] === m[3] - 1]
  ],
  order: [
    [/^“(.+)”\? Look at row (\d+) of example (\d)\.$/, (m, it, w, at) => { const e = it.data.ex[m[3] - 1], a = quick(it), out = grid(G.text(G.run(a, G.parse(e.before, e.lamp)))); return at === 'e' + m[3] && low(G.tell(a)) === low(m[1]) && out[m[2] - 1].join('') !== e.after.split('/')[m[2] - 1]; }],
    [/^Example (\d), row (\d+), field (\d+): (.+) after\. (How did|Where did|What keeps)/, (m, it, w, at) => { const e = it.data.ex[m[1] - 1], z = grid(e.after)[m[2] - 1][m[3] - 1], a = grid(e.before)[m[2] - 1][m[3] - 1]; return at === 'e' + m[1] && ({ '.': 'empty', '#': 'a piece', b: 'blue', o: 'orange', g: 'green' })[z] === m[4] && (m[5] !== 'Where did' || a !== '.') && (m[5] !== 'What keeps' || a === '.' && z === '.'); }],
    [/^Follow one piece: row (\d+), field (\d+)\./, (m, it) => grid(it.data.ex[1].before)[m[1] - 1][m[2] - 1] !== '.'],
    [/^All (\d+) fields of this picture change/, (m, it) => { const a = grid(it.data.ex[1].before).flat(), z = grid(it.data.ex[1].after).flat(); return a.length === +m[1] && a.every((c, i) => c !== z[i]); }],
    [/^No piece has left its field here/, (m, it) => { const a = grid(it.data.ex[1].before).flat(), z = grid(it.data.ex[1].after).flat(); return a.every((c, i) => c === '.' || z[i] !== '.'); }],
    [/^“.+” breaks in this example\.$|^The quick cards break in row \d+ of this example\.$/, (m, it, w, at) => { const e = it.data.ex[idx(at) - 1]; return G.text(G.run(quick(it), G.parse(e.before, e.lamp))) !== e.after; }]
  ],
  teach: [
    [/^“(.+)” explains this card, too\./, (m, it, w, at) => { const d = it.data, r = rule(it, m[1]), c = d.cards[idx(at)]; return !!r && Y.fits(r, c) === Y.fits(d.rule, c) && d.cards.some(x => Y.fits(r, x) !== Y.fits(d.rule, x)); }],
    [/^The Sorter’s first idea explains this card, too\./, (m, it, w, at) => { return P.teach.refuted(it, quick(it)).at !== at; }],
    [/^(“(.+)”|The Sorter’s first idea) gets this one wrong\.$/, (m, it, w, at) => { const c = it.data.cards[idx(at)], r = m[2] && rule(it, m[2]); return r ? Y.fits(r, c) !== Y.fits(it.data.rule, c) : !m[2] && stops(it, null, at); }]
  ],
  probe: [
    [/^(?:“(.+)”\? This test says no|The first idea that comes to mind stops at this test)\.$/, (m, it, w, at) => { const [a, b] = both(it, w), i = idx(at); return (!m[1] || named(it, m[1])) && a[i] !== b[i] && a.slice(0, i).every((x, k) => x === b[k]); }],
    [/^(?:“(.+)” explains (?:every test|all of it) so far|The first idea that comes to mind explains every test so far)\. (?:Which|What)/, (m, it, w) => { const [a, b] = both(it, w); return (!m[1] || named(it, m[1])) && a.every((x, k) => x === b[k]); }],
    [/^Nothing has gone in yet/, (m, it, w) => !it.data.shown.length && !w.fed.length],
    [/^(?:“(.+)”|The first idea that comes to mind) breaks at this test\.$/, (m, it, w, at) => { const [a, b] = both(it, w), i = idx(at); return (!m[1] || named(it, m[1])) && a[i] !== b[i]; }]
  ],
  guess: [
    [/^“(.+)”\? This card (went in|stayed out)\.$/, (m, it, w, at) => { const [r, t] = gate(it, m[1], w), i = idx(at); return !!r && r[i] !== t[i] && t[i] === (m[2] === 'went in'); }],
    [/^This card (went in|stayed out)\. Which rules/, (m, it, w, at) => P.guess.told(it, w)[idx(at)] === (m[1] === 'went in')],
    [/^“(.+)” explains all cards so far\./, (m, it, w) => { const [r, t] = gate(it, m[1], w); return !!r && r.every((x, i) => x === t[i]); }], [/^Change one thing on this card\./, ask],
    [/^(?:“(.+)”|The first rule that comes to mind) breaks at this card\.$/, (m, it, w, at) => { const r = P.guess.G.play(it.data.list[quick(it)], P.guess.seqOf(it, w)), i = idx(at); return r[i] !== P.guess.told(it, w)[i]; }]
  ],
  spark: [
    [/^(.+) (?:was|were) on here, and it stayed dark\.$/, (m, it, w, at) => { const [T, lit] = tape(it, w, at); return !lit && (/^The first idea/.test(m[1]) || onIt(it, m[1]).every(i => T >> i & 1)); }],
    [/^It lit here without (.+)\.$/, (m, it, w, at) => { const [T, lit] = tape(it, w, at); return lit && onIt(it, m[1]).every(i => !(T >> i & 1)); }],
    [/^It lit here with (.+?)(?: things? on it| put on it)\. What/, (m, it, w, at) => { const [T, lit] = tape(it, w, at), k = P.spark.S.count(T & ~it.data.stuck); return lit && k === (m[1] === 'nothing' ? 0 : n_(m[1])); }],
    [/^(.+?) (?:things?) (?:was|were) on here, and it stayed dark\. What/, (m, it, w, at) => { const [T, lit] = tape(it, w, at); return !lit && P.spark.S.count(T & ~it.data.stuck) === n_(m[1]); }], [/^Nothing was put on here, and it stayed dark/, (m, it, w, at) => { const [T, lit] = tape(it, w, at); return !lit && !(T & ~it.data.stuck); }],
    [/^(\w+) things, (\w+) (?:try|tries)\. What tells/, (m, it, w) => n_(m[1]) === it.data.things.length - P.spark.S.count(it.data.stuck | it.data.gone) && n_(m[2]) === it.data.tests + (w.more || 0) - w.fed.length],
    [/^“(.+)” breaks here: (?:on it|all on it), and still dark\.$/, (m, it, w, at) => { const [T, lit] = tape(it, w, at); return !lit && onIt(it, m[1]).every(i => T >> i & 1); }],
    [/^“.+” breaks here: it lit without (.+)\.$/, (m, it, w, at) => { const [T, lit] = tape(it, w, at); return lit && onIt(it, m[1]).every(i => !(T >> i & 1)); }]
  ],
  transform: [
    [/^“(.+)”\? Look at the (first|second|third|fourth) pair(?:, row (\d+), cell (\d+))?\.$/, (m, it, w, at) => { const x = P.transform.refuted(it, quick(it)); return stops(it, null, at) && cut(said(it)).includes(cut(m[1])) && idx(at) === ['first', 'second', 'third', 'fourth'].indexOf(m[2]) + 1 && (!m[3] || x.cell[1] === m[3] - 1 && x.cell[0] === m[4] - 1); }],
    [/^Look at the \w+ pair, row \d+, cell \d+\./, (m, it, w, at) => stops(it, null, at)], [/^Careful: here you see the after\./, (m, it) => !!it.data.back],
    [/^(\w+|\d+) cells? changed in this pair\./, (m, it) => { const e = it.data.ex[0], a = grid(e.a).flat(), z = grid(e.z).flat(); return apart(a, z) === n_(m[1]); }], [/^(“.+”|The first reading that comes to mind) breaks in this pair\.$/, (m, it, w, at) => stops(it, null, at)]
  ],
  twoways: [
    [/^(?:“(.+)”|The first other way) fits(?: the pair)?, too[.,] ?(?:But it|but) ends just like this\.$/, (m, it) => { const d = it.data, t = (c, e) => G.text(G.run(c, G.parse(e.before, e.lamp))), a = quick(it); return (!m[1] || low(G.tell(a)) === low(m[1])) && t(a, d.ex) === t(d.his, d.ex) && t(a, d.news) === t(d.his, d.news); }],
    [/^“(.+)”\? Try it on this pair first\.$|^Try your cards on this pair first\./, (m, it) => { const d = it.data, t = (c, e) => G.text(G.run(c, G.parse(e.before, e.lamp))); return t(quick(it), d.ex) !== t(d.his, d.ex); }],
    [/^(Swap left and right in the first picture|Swap top and bottom in the first picture|Give the first picture half a turn|Give the first picture a quarter turn): it looks the same\./, (m, it) => { const g = grid(it.data.ex.before), r = l => l.map(x => x.slice().reverse()), u = l => l.slice().reverse(), q = g[0].map((_, x) => g.map((_, y) => g[g.length - 1 - y][x])), f = { 'Swap left and right in the first picture': r(g), 'Swap top and bottom in the first picture': u(g), 'Give the first picture half a turn': r(u(g)), 'Give the first picture a quarter turn': q }[m[1]]; return TR.same(f, g); }],
    [/^Only one step is different(?:: “(.+)” or “(.+)”)?\./, (m, it) => { const d = it.data; return d.his.length === d.mine.length && count(d.his, (c, i) => !TR.same(c, d.mine[i])) === 1 && (!m[1] || d.his.some(c => G.tell([c]) === m[1]) && d.mine.some(c => G.tell([c]) === m[2])); }],
    [/^One way starts with “(.+)”, the other with “(.+)”\.$/, (m, it) => G.tell([it.data.his[0]]) === m[1] && G.tell([it.data.mine[0]]) === m[2]], [/^The ways start with different steps\./, (m, it) => !TR.same(it.data.his[0], it.data.mine[0])],
    [/^(Here all the ways end the same|Each way takes something away\. Here all of them take the same pieces)\./, (m, it) => { const d = it.data; return uniq([d.his, d.mine].concat(d.third ? [d.third] : []).map(c => G.text(G.run(c, G.parse(d.ex.before, d.ex.lamp))))).length === 1; }]
  ],
  last: [
    [/^Careful here\. After that (the Rival .+)$/, (m, it, w, at) => low(said(it)).startsWith(low(m[1]).replace(/\.$/, '')) && leads(it, at) && !P.last.all(it.data.d, it.data.s).find(x => x.id === quick(it)).win],
    [/^Careful here\. That takes the last one, and the last one loses\.$/, (m, it, w, at) => leads(it, at) && /^You took the last one/.test(said(it))], [/^Careful here\. What does the Rival do after that\?$/, (m, it, w, at) => leads(it, at)]
  ],
  moving: [
    [/^Up to here one thing explained every row\. Here it didn’t\.$/, (m, it, w, at) => { const [T, v] = roll(it, w); return v === idx(at); }],
    [/^Look where his eyes went/, (m, it) => it.data.cue === 'eyes'], [/^Look at the hat/, (m, it) => it.data.cue === 'hat'], [/^Look where the cracked cup/, (m, it) => it.data.cue === 'chip'],
    [/^Look at the ring in one row and at the stone in the next\.$/, (m, it) => /look/.test(JSON.stringify([it.data.a, it.data.b]))], [/^Found or missed\?/, (m, it) => /"if"/.test(JSON.stringify([it.data.a, it.data.b]))],
    [/^Follow only the stones\./, (m, it, w) => { const X = P.moving.M, [T] = roll(it, w), t = T.s.length, h = X.breaks(it.data, T) >= 0 && it.data.b ? it.data.b : it.data.a, q = T.R.q.map(x => x === null ? null : (x + 1) % it.data.n); return X.next(h, T.R, t) === X.next(h, Object.assign({}, T.R, { q }), t); }],
    [/^“(.+)” breaks in this row\.$/, (m, it, w, at) => { const [T, v] = roll(it, w); return v === idx(at) && P.moving.M.say(it.data, it.data.a)[0] === m[1]; }],
    [/^Only this row was odd\./, (m, it, w, at) => { const [T, v] = roll(it, w), X = P.moving.M; return v === idx(at) && T.s.every((s, t) => t <= v || X.next(it.data.a, T.R, t) === s); }]
  ],
  code: [
    [/^It differs from key (\d) in (\w+) (?:tooth|teeth)\. So their tags are at most (\w+) apart\.$/, (m, it, w, at) => { const d = it.data, a = d.rows[m[1] - 1].k, b = d.rows[idx(at)].k, f = k => count(k, (v, i) => v === d.code[i]); return apart(a, b) === n_(m[2]) && m[2] === m[3] && Math.abs(f(a) - f(b)) <= n_(m[3]); }],
    [/^This key was still possible after key 1\./, (m, it, w, at) => at === 'r1' && it.data.note], [/^Say this answer is the lie\./, (m, it) => it.data.liar !== null],
    [/^All its teeth are at 1, and that is (\d+) steps too low in all\.$/, (m, it, w, at) => it.data.rows[idx(at)].k.every(v => v === 1) && TR.sum(it.data.code.map(v => v - 1)) === +m[1]],
    [/^It is (\w+|\d+) steps? off in all\. No tooth alone can be more than (\w+) off\.$/, (m, it, w, at) => TR.sum(it.data.rows[idx(at)].k.map((v, i) => Math.abs(v - it.data.code[i]))) === n_(m[1]) && n_(m[2]) === it.data.h - 1],
    [/^This key is (\d) all along, and (\w+) of its teeth (?:is|are) too high\.$/, (m, it, w, at) => { const k = it.data.rows[idx(at)].k; return k.every(v => v === +m[1]) && count(k, (v, i) => v > it.data.code[i]) === n_(m[2]); }],
    [/^(\w+) (?:tooth|teeth) of this key (?:is|are) too high\./, (m, it, w, at) => count(it.data.rows[idx(at)].k, (v, i) => v > it.data.code[i]) === n_(m[1])],
    [/^This key ends in (\d) and (\d)\. At most one/, (m, it, w, at) => { const k = it.data.rows[idx(at)].k, c = it.data.code; return k[0] === +m[1] && k[k.length - 1] === +m[2] && m[1] !== m[2] && c[0] === c[c.length - 1]; }],
    [/^The right key has every height in it\. This one has no (\d)\.$/, (m, it, w, at) => new Set(it.data.code).size === it.data.h && !it.data.rows[idx(at)].k.includes(+m[1])],
    [/^This key and key (\d) differ in only one tooth\./, (m, it, w, at) => apart(it.data.rows[m[1] - 1].k, it.data.rows[idx(at)].k) === 1], [/^This key is (\d) all along\. So how many (\d)s/, (m, it, w, at) => it.data.rows[idx(at)].k.every(v => v === +m[1]) && m[1] === m[2]],
    [/^Only (\w+) (?:tooth|teeth) of this key (?:is|are) right\. How many are wrong\?$/, (m, it, w, at) => good(it, at) === n_(m[1])], [/^No tooth of this key is right\.|^Not one tooth here is right\./, (m, it, w, at) => good(it, at) === 0],
    [/^This key and key (\d) share no tooth\./, (m, it, w, at) => apart(it.data.rows[m[1] - 1].k, it.data.rows[idx(at)].k) === it.data.n], [/^(\w+) of (\w+) teeth (?:is|are) right here\./, (m, it, w, at) => good(it, at) === n_(m[1]) && n_(m[2]) === it.data.n],
    [/^“(.+)” breaks here: this key would get (\d+), not (\d+)\.$/, (m, it, w, at) => { const d = it.data, a = quick(it), k = d.rows.concat(w.own.map(k => ({ k })))[idx(at)].k, f = c => count(k, (v, i) => d.lock === 'high' ? v > c[i] : v === c[i]); return m[1] === a.join(' ') && (d.lock === 'steps' || f(a) === +m[2] && f(d.code) === +m[3]); }]
  ],
  sort: [[/^“(.+)”(?:\? Look here| breaks here): this one (is in|stays out)\.$/, (m, it, w, at) => (at[0] === 'i') === (m[2] === 'is in') && (at[0] === 'i' ? it.data.ins : it.data.outs)[idx(at)] !== undefined && stops(it, null, at) && cut(said(it)).startsWith(cut(m[1]))]],
  carry: [[/^“(.+)”\? Look at row (\d+)\.$/, (m, it, w, at) => stops(it, null, at) && idx(at) === m[2] - 1 && cut(said(it)).startsWith(cut(m[1]))], [/^The first rule that comes to mind breaks in row (\d+)\.$/, (m, it, w, at) => stops(it, null, at) && idx(at) === m[1] - 1], [/^“.+” breaks in this row\.$/, (m, it, w, at) => stops(it, null, at)]],
  kinds: [
    [/^“(.+)”\? (?:Look into jar (\d)|Jar (\d) has that one already)\.$/, (m, it, w, at) => stops(it, null, at) && idx(at) === (m[2] || m[3]) - 1 && cut(said(it)).startsWith(cut(m[1])) && (!m[3] || /already/.test(said(it)))], [/^“(.+)”\? (Then .+)$/, (m, it, w, at) => stops(it, null, at) && said(it).includes(m[2])],
    [/^Look into jar 1\. What do all (\w+) cards/, (m, it) => it.data.jars[0].length === n_(m[1])], [/^“.+” (?:is taken: jar (\d) has it already|breaks at jar (\d))\.$/, (m, it, w, at) => stops(it, null, at) && idx(at) === (m[1] || m[2]) - 1]
  ],
  sequence: [
    [/^(?:“(.+)”\?|Look at this one\.) (?:After (\S+) came (\S+)|Here it is (\S+))\.$/, (m, it, w, at) => { const [r, i] = at.slice(1).split('_').map(Number), v = it.data.v[r], n = x => +String(x).replace('−', '-'); return stops(it, null, at) && (m[2] ? v[i - 1] === n(m[2]) && v[i] === n(m[3]) : v[i] === n(m[4])); }],
    [/^(\S+) was there before\. What came (between|next) the first time\?$/, (m, it, w, at) => { const v = it.data.v[0], i = +at.split('_')[1]; return v[i] === +m[1] && v.indexOf(v[i]) < i; }], [/^Begin here: (\S+), then (\S+)\./, (m, it) => it.data.v[0][0] === +m[1] && it.data.v[0][1] === +m[2]], [/^“.+” breaks at this step\.$/, (m, it, w, at) => stops(it, null, at)]
  ],
  flaw: [
    [/^“(.+)”\? This one says no(, and it isn’t wrong)?\.$/, (m, it, w, at) => stops(it, null, at) && idx(at) !== it.answer[0]],
    [/^Start here\. (?:Only the (\w+) changes|(.+) change) from piece to piece\.$/, (m, it, w, at) => { const t = it.data.t.filter((_, i) => i !== it.answer[0]), f = [0, 1, 2, 3].filter(f => new Set(t.map(p => p[f])).size > 1).map(f => ['shape', 'filling', 'size', 'number'][f]), l = m[1] ? [m[1]] : m[2].match(/shape|filling|size|number/g); return TR.same(f, l) && idx(at) !== it.answer[0]; }],
    [/^“.+” breaks here(, and this piece is fine)?\.$/, (m, it, w, at) => stops(it, null, at) && idx(at) !== it.answer[0]]
  ],
  truth: [
    [/^Look at the picture\. Is it true what (.+) says\?$/, (m, it, w, at) => it.data.people[idx(at)].name === m[1] && it.data.says[idx(at)].t === 'look'], [/^Say (.+) never lies, and follow/, (m, it, w, at) => it.data.people[idx(at)].name === m[1]],
    [/^The sign is true\. What does it say about (.+)\?$/, (m, it, w, at) => !!it.data.sign && known(it, ['sign']).includes(idx(at))], [/^Hold (.+)’s sentence against the sign\. That settles/, (m, it, w, at) => it.data.people[idx(at)].name === m[1] && known(it, ['sign', idx(at)]).length > 0],
    [/^Start with (.+)\. Can this be said/, (m, it, w, at) => it.data.people[idx(at)].name === m[1] && known(it, [idx(at)]).length > 0], [/^Take what (.+) and (.+) say together\. That settles/, (m, it) => { const i = [m[1], m[2]].map(n => it.data.people.findIndex(p => p.name === n)); return known(it, i).length > 0; }],
    [/^“(Nobody lies|They all lie|Only (.+) (?:lie|lies))” breaks at (.+)’s sentence\.$/, (m, it, w, at) => { const d = it.data, i = idx(at), a = quick(it), b = a.reduce((s, x, k) => x === 'T' ? s | 1 << k : s, 0), who = m[1] === 'Nobody lies' ? [] : m[1] === 'They all lie' ? d.people.map(p => p.name) : m[2].split(/, | and /); return TR.same(who, d.people.filter((p, k) => a[k] === 'L').map(p => p.name)) && d.people[i].name === m[3] && TR.truth.val(d, d.says[i], b) !== (a[i] === 'T'); }]
  ],
  lineup: [
    [/^This one and (.+) can’t both be true\.$/, (m, it, w, at) => { const j = who(it, m[1]); return !!it.data.wrong && !lines(it).some(x => holds(it, idx(at), x) && holds(it, j, x)); }], [/^Say this one is false\./, (m, it) => !!it.data.wrong],
    [/^This one leaves only one place for (.+)\. Which\?$/, (m, it, w, at) => room(it, [at], m[1]) === 1], [/^This one leaves (.+) only (\w+) of (\w+) places\./, (m, it, w, at) => room(it, [at], m[1]) === n_(m[2]) && n_(m[3]) === it.data.people.length],
    [/^With (.+), this leaves (.+) only (one place|(\w+) places)\.$/, (m, it, w, at) => room(it, [at, who(it, m[1])], m[2]) === (m[4] ? n_(m[4]) : 1)], [/^Begin with this one\. (.+) can’t stand just anywhere then\.$/, (m, it, w, at) => room(it, [at], m[1]) < it.data.people.length],
    [/^(“.+”|The first line that comes to mind) breaks at this sentence\.$/, (m, it, w, at) => { const l = quick(it), p = []; l.forEach((x, i) => { p[x] = i; }); return !holds(it, idx(at), p); }]
  ],
  who: [
    [/^This one leaves (.+?) only (\w+) of (\w+)(?: in the (.+) row)?\. Which\?$/, (m, it, w, at) => { const d = it.data, p = d.people.findIndex(x => x.name === m[1]), all = TR.who.space(d), c = d.clues[idx(at)], l = all.filter(T => TR.who.table[c.t].is(c, T, d)); return d.kinds.some((k, q) => (!m[4] || TR.who.kinds[k.id].label === m[4]) && uniq(l.map(T => T[q][p])).length === n_(m[2]) && uniq(all.map(T => T[q][p])).length === n_(m[3])); }],
    [/^Begin here\. This one alone takes away more than half of all the tables\.$/, (m, it, w, at) => { const d = it.data, all = TR.who.space(d), c = d.clues[idx(at)]; return count(all, T => TR.who.table[c.t].is(c, T, d)) * 2 < all.length; }],
    [/^Begin here\. It takes something away from (.+)\. What is left\?$/, (m, it, w, at) => { const d = it.data, all = TR.who.space(d), c = d.clues[idx(at)]; return all.some(T => !TR.who.table[c.t].is(c, T, d)); }],
    [/^“(.+)” breaks at this sentence\.$/, (m, it, w, at) => { const c = it.data.clues[idx(at)]; return !TR.who.table[c.t].is(c, quick(it), it.data) && cut(said(it)).includes(cut(m[1])); }],
    [/^The first table that comes to mind breaks at this sentence\.$/, (m, it, w, at) => { const c = it.data.clues[idx(at)]; return !TR.who.table[c.t].is(c, quick(it), it.data); }]
  ],
  knows: [
    [/^(.+) sees only (?:the .+), and it was enough\./, (m, it, w, at) => { const s = it.data.talk[idx(at)]; return s.t === 'yes' && it.data.people[s.by].name === m[1]; }],
    [/^This sentence takes (\w+) cards? off the table\./, (m, it, w, at) => { const d = it.data, k = idx(at), s = d.talk[k], N = TR.knows, prev = d.talk.slice(0, k), skip = d.ask === 'late' ? d.miss : null; if (prev.every(x => /in|out/.test(x.t)) && (s.t === 'no' || s.t === 'fit')) { const g = d.cards.map(x => count(d.cards, y => N.val(d, x, d.people[s.by].sees) === N.val(d, y, d.people[s.by].sees))); return count(g, x => s.t === 'no' ? x === 1 : x !== s.k) === n_(m[1]); } const S = N.play(d, skip); return N.pop(S[k]) - N.pop(S[k + 1]) === n_(m[1]); }],
    [/^(.+) sees only (?:the .+)\. (\w+) (?:card|cards) (?:would be enough for that|is enough for that at first|stands alone in that|stand alone in that)\.? ?/, (m, it) => { const d = it.data, p = d.people.find(x => x.name === m[1]), v = d.cards.map(x => TR.knows.val(d, x, p.sees)); return count(v, x => count(v, y => y === x) === 1) === n_(m[2]); }],
    [/^“.+” breaks at this sentence\.$/, (m, it, w, at) => stops(it, null, at)]
  ],
  enough: [
    [/^“(.+)”\? (.+)$/, (m, it) => { const a = quick(it), i = +String(a).slice(1); return !(i in TR.enough.can(it.data)) && low(m[1]).includes(low(it.data.opts[i])); }],
    [/^(?:The Voice says (.+)\. )?Try (.+), too[:.] [Dd]oes anything here speak against it\?$/, (m, it) => { const o = it.data.opts, is = (t, i) => low(t).includes(low(o[i])); return (!m[1] || is(m[1], it.data.voice)) && o.some((x, i) => i !== it.data.voice && is(m[2], i)); }]
  ],
  fault: [
    [/^This one you know already\. What does it tell you/, (m, it, w, at) => it.data.seen[idx(at)] !== 2], [/^“It began with (\d)”\? /, (m, it, w, at) => { const d = it.data, N = P.fault.net(d); return stops(it, null, at) && !P.fault.fits(d, 1 << m[1] - 1) && quick(it)[0] === 'p' + (m[1] - 1); }],
    [/^“(.+?)”\? /, (m, it, w, at) => broken(it, m[1], at)], [/^“(.+)” breaks here\.$/, (m, it, w, at) => /began/.test(m[1]) ? stops(it, null, at) : broken(it, m[1], at)]
  ],
  barter: [
    [/^(Only one person wants|Only (\w+) people want|Nobody wants) what ([A-J]) has\./, (m, it, w, at) => { const d = it.data, i = 'ABCDEFGHIJ'.indexOf(m[3]), thing = d.stalls[i].o.findIndex(Boolean); return idx(at) === i && count(d.stalls, (x, j) => j !== i && x.w.includes(thing)) === (/^Nobody/.test(m[0]) ? 0 : m[2] ? n_(m[2]) : 1); }],
    [/^Count here: (\w+) in, (\w+) out\./, (m, it, w, at) => { const x = it.data.stalls[idx(at)]; return TR.sum(x.i) === n_(m[1]) && TR.sum(x.o) === n_(m[2]); }], [/^You have too little\. Here (\w+) (?:goes|go) in and (\w+) (?:comes|come) out\.$/, (m, it, w, at) => { const x = it.data.stalls[idx(at)]; return TR.sum(x.i) === n_(m[1]) && TR.sum(x.o) === n_(m[2]) && n_(m[2]) > n_(m[1]); }],
    [/^It isn’t enough yet\./, ask], [/^(Start here, and|The way that comes to mind goes wrong here:) (.+) (?:is|are) out of reach\.$/, (m, it, w, at) => { const s = said(it), l = /swap at ([A-J])/.exec(s), a = quick(it), k = l ? 'ABCDEFGHIJ'.indexOf(l[1]) : /after the bridge/.test(s) ? it.data.stalls.findIndex(x => x.half) : -1; return k === idx(at) && a.includes(k) && (!/^Start/.test(m[0]) || a[0] === k) && (it.data.goal !== 'most' || n_(m[2].split(' ')[0]) === it.data.best) && !P.barter.judge(it, a).right; }]
  ],
  routes: [
    [/^The way that comes to mind goes over here and (costs|carries) (\d+)(?: tons)?\. Another/, (m, it, w, at) => { const d = it.data, a = quick(it), W = P.routes.walk(d, a), i = idx(at); let sum = 0; const plain = /^No special rule/.test(d.rule); for (let k = 1; k < a.length; k++) sum += d.e.find(e => e[0] === a[k - 1] && e[1] === a[k] || e[1] === a[k - 1] && e[0] === a[k])[2]; return a.includes(i) && (!plain || sum === +m[2]) && (m[1] === 'costs' ? d.best < +m[2] : d.best > +m[2]); }],
    [/^The way that comes to mind goes from here to the flag\. Another (costs less|carries more)\.$/, (m, it, w, at) => { const a = quick(it), k = a.indexOf(idx(at)); return k >= 0 && a.some((x, i) => x === idx(at) && a[i + 1] === it.data.goal) && !P.routes.judge(it, a).right; }]
  ],
  crates: [[/^(?:Push this one (to the right|down|to the left|up)(?: (\w+) fields)? (first|too early), and (.+)|Look what is left after this one goes (?:right|down|left|up))\.$/, (m, it, w, at) => { const d = it.data, C = P.crates, a = quick(it), [i, way, far] = a[a.length - 1], o = C.play(d, a), z = o && o[o.length - 1]; return idx(at) === i && (!m[1] || ['to the right', 'down', 'to the left', 'up'][way] === m[1] && (m[2] ? n_(m[2]) : 1) === far && (m[3] === 'first') === (a.length === 1)) && C.solve(d, z.box, z.me) === null; }]],
  evidence: [
    [/^(\w+) looks? here today, and nothing found/, (m, it, w, at) => it.data.four[idx(at)].l === n_(m[1]) && n_(m[1]) > 0], [/^Nobody has looked here today/, (m, it, w, at) => !it.data.four[idx(at)].l],
    [/^(\w+) (?:taxi|taxis) here\. (\w+) of them had been met before\.$/, (m, it, w, at) => { const t = it.data.four[idx(at)].t; return t.length === n_(m[1]) && count(t, (x, i) => t.indexOf(x) < i) === n_(m[2].replace('None', 'no')); }],
    [/^(\w+) voices? in number (\d)\./, (m, it, w, at) => idx(at) === m[2] - 1 && TR.sum(it.data.four[idx(at)].s.map(x => x[1])) === n_(m[1])], [/^Go from bead to bead\. The same kind follows (never|once|twice|(\w+) times) here, in (\w+) steps?\.$/, (m, it, w, at) => { const t = it.data.four[idx(at)].t; return count(t.slice(1), (x, i) => x === t[i]) === (m[2] ? n_(m[2]) : ['never', 'once', 'twice'].indexOf(m[1])) && t.length - 1 === n_(m[3]); }],
    [/^(\w+) things are gone from this box\./, (m, it, w, at) => TR.sum(it.data.four[idx(at)].n) === n_(m[1])], [/^(\w+) coaches here\./, (m, it, w, at) => it.data.four[idx(at)].v.length === n_(m[1])], [/^(\w+) bridges? on this road\./, (m, it, w, at) => it.data.c === 'road' && it.data.four[idx(at)].v.length === n_(m[1])], [/^The seller picked some of these\./, (m, it, w, at) => TR.sum(it.data.four[idx(at)].pick || []) > 0],
    [/^Number (\d) looks good\. But where was it found/, (m, it, w, at) => idx(at) === m[1] - 1 && !!it.data.starts], [/^Number (\d) shows (\d+) turns in all\./, (m, it, w, at) => idx(at) === m[1] - 1 && TR.sum(it.data.four[idx(at)].n) === +m[2]],
    [/^Number (\d) has (\w+) (.+)\. Look on top: (where is that more common|how much does that say)\?$/, (m, it, w, at) => { const d = it.data, x = d.four[idx(at)], r = d.src[0].map((v, k) => [x.n[k], v, Math.max(...d.src.slice(1).map(q => q[k]))]); return idx(at) === m[1] - 1 && r.some(([n, a, b]) => n === (/^\d+$/.test(m[2]) ? +m[2] : n_(m[2])) && (/where/.test(m[4]) ? b > a : a === b)); }],
    [/^Everything number (\d) has fits\./, (m, it, w, at) => { const d = it.data, x = d.four[idx(at)]; return idx(at) === m[1] - 1 && d.src[0].every((v, k) => !x.n[k] || d.src.slice(1).every(q => v > q[k])); }]
  ],
  impossible: [
    [/^(?:Only two|(\w+)) people sit wrong here\./, (m, it, w, at) => { const d = it.data; return count(d.starts[idx(at)], (x, i) => x !== d.d.goal[i]) === (m[1] && m[1] !== 'Only' ? n_(m[1]) : 2); }], [/^(\w+) cups? (?:is|are) upside down here\. And one move turns (\w+)\.$/, (m, it, w, at) => count(it.data.starts[idx(at)], x => !x) === n_(m[1]) && n_(m[2]) === it.data.d.k],
    [/^(?:Crab|Frog) ([A-D]) has (\w+) fields? to go to\./, (m, it) => { const d = it.data.d, s = it.data.starts['ABCD'.indexOf(m[1])], [a, b] = d.leap, x = s % d.w, y = Math.floor(s / d.w); let n = 0; for (let j = 0; j < d.h; j++) for (let i = 0; i < d.w; i++) { const u = Math.abs(i - x), v = Math.abs(j - y); if ((u === a && v === b || u === b && v === a) && !(d.hole || []).includes(j * d.w + i)) n++; } return n === n_(m[2]); }],
    [/^(\w+) dark drops? here\./, (m, it, w, at) => count(it.data.starts[idx(at)], x => x[1]) === n_(m[1])], [/^(\w+) hands? (?:is|are) off here\./, (m, it, w, at) => count(it.data.starts[idx(at)], x => x !== 0) === n_(m[1])], [/^(\w+|\d+) beads in (\w+) bowls\./, (m, it, w, at) => it.data.starts[idx(at)].flat().length === n_(m[1]) && it.data.starts[idx(at)].length === n_(m[2])],
    [/^Most here are alike\. (\w+) (?:is|are) different\./, (m, it, w, at) => { const s = it.data.starts[idx(at)], top = Math.max(...[0, 1, 2].map(k => count(s, x => x === k))); return s.length - top === n_(m[1]) && top * 2 > s.length; }], [/^(\w+) here are alike\. (\w+) (?:is|are) different\./, (m, it, w, at) => { const s = it.data.starts[idx(at)], top = Math.max(...[0, 1, 2].map(k => count(s, x => x === k))); return top === n_(m[1]) && s.length - top === n_(m[2]) && top * 2 <= s.length; }], [/^(\w+) lamps? (?:is|are) dark here\. And one move switches (\w+)\.$/, (m, it, w, at) => count(it.data.starts[idx(at)], x => !x) === n_(m[1]) && n_(m[2]) === it.data.d.n],
    [/^(\w+) plants? (?:is|are) lower than the tallest here\./, (m, it, w, at) => { const s = it.data.starts[idx(at)]; return count(s, x => x < Math.max(...s)) === n_(m[1]); }],
    [/^One field here has only one free neighbour\./, (m, it, w, at) => { const d = it.data.d, c = it.data.starts[idx(at)].c; return c.some(f => count(c, g => Math.abs(f % d.w - g % d.w) + Math.abs(Math.floor(f / d.w) - Math.floor(g / d.w)) === 1) === 1); }], [/^(\w+|\d+) fields here\. Every plank takes two\./, (m, it, w, at) => it.data.starts[idx(at)].c.length === n_(m[1])],
    [/^This one looks as if it could get there\. It never does\.$/, (m, it, w, at) => quick(it).m[idx(at)] === 1 && it.data.can[idx(at)] === 0]
  ],
  box: [
    [/^The sentence speaks only about (.+)\. Which of the four are that\?$/, (m, it) => low(it.data.claim).includes(low(m[1]).replace(/ ones$/, ''))], [/^Look only at the ones that are (.+)\. Are they all (.+)\?$/, (m, it) => it.data.claim === `Only ${m[2]} are ${m[1]}!` || it.data.claim === `Only ${m[2]} is ${m[1]}!`],
    [/^Look only at the ones that come (.+)\. Are they all (.+)\?$/, (m, it) => it.data.claim === `Only ${m[2]} come ${m[1]}!`],
    [/^Look at the card with exactly (\w+)\./, (m, it) => low(it.data.claim).includes(m[1]) && it.data.opts.some(o => o.k === 'card' && o.c[3] === n_(m[1]))], [/^One of the two, but not both\./, (m, it) => /never both/.test(it.data.claim)], [/^One of the two is enough\./, (m, it) => / or /.test(it.data.claim) && !/never both/.test(it.data.claim)],
    [/^A card that is only (.+) or only (.+) doesn’t matter\./, (m, it) => it.data.claim === `No card is both ${m[1]} and ${m[2]}!`], [/^Only the two cards beside the gap matter\./, (m, it) => !!it.data.table], [/^Read the rule first\./, (m, it) => /^The rule of the box/.test(it.data.note)], [/^What could be on the other side/, (m, it) => it.data.opts[0].k === 'turn'],
    [/^In every pair, take the card with more figures\./, (m, it) => it.data.opts[0].k === 'pair'], [/^Count only the (.+), table by table\./, (m, it) => it.data.claim.startsWith('Most ' + m[1])], [/^Go to every place with (an? .+)\. Look only at the card (before|after) it\.$/, (m, it) => low(it.data.claim).includes(`right ${m[2]} ${m[1]} `)],
    [/^First find the tables where the average is right\./, (m, it) => /average/.test(it.data.claim)], [/^First find the tables where the first sentence is true\./, (m, it) => /\. So /.test(it.data.claim)], [/^The sentence says nothing about (?:the )?(.+?)(?: ones)?\. Look only at the others\.$/, (m, it) => it.data.claim.endsWith(`unless they are ${m[1]}!`)],
    [/^If one half is wrong/, (m, it) => /, and /.test(it.data.claim)], [/^One true half is enough\./, (m, it) => /, or both!$/.test(it.data.claim)], [/^Find two cards with the same (\w+)\. Do they have the same (\w+), too\?$/, (m, it) => it.data.claim === `Cards with the same ${m[1]} always have the same ${m[2]}!`],
    [/^Think of a card that breaks this sentence\./, (m, it) => /^Every card is/.test(it.data.claim)],
    [/^One such shape is enough\./, (m, it) => /^There is a shape here/.test(it.data.claim)], [/^Take the shapes one by one/, (m, it) => /shape/.test(it.data.claim)]
  ]
};
/* What the everyday sentences take for granted, story by story: it has to be in the text or in what the Voice says. */
const LIFE = {
  objection: { friday: /on Fridays/, planner: /better grades than the others/, laps: /made them run.*won/s, film: /3 of 5 stars on average/, beach: /Every bus to the beach stops/, cups: /came back broken/, timetable: /on the bus/, cards: /Tonight.*best of the four/s, groups: /both have a better average/, oldchairs: /two chairs from 1950 are still strong/, nearhome: /accidents.*near home/s, payday: /every four weeks.*twelve times a year/s, threesay: /Three people/, winners: /The winners .* all say/, called: /one minute later/,
    speed: /save .* minutes/, playground: /20 years old on average/, bank: /full name/, ceiling: /first the four walls, and on the next day the ceiling/, track: /side by side/, boot: /Two cases don’t fit in/, umbrella: /On days when .* takes the umbrella/, floor: /starts at the door/, fastcar: /much faster car.*sooner/s, stars: /first three people/, cat: /sometimes it doesn’t/, fasttrain: /last bus.*fast train leaves later/s, meter: /Twice as far/, eight: /eight pieces, not into six/, bikebus: /same driver/ },
  settle: { ticket: /website can go back.*machine can’t/s, fee: /another bank.*own bank/s, phone: /phone.*first week of the holidays/s, cake: /and the dog/, egg: /not boiled/, walk: /says “walk”.*at the door, with the jacket on/s, water: /I can taste/, catfed: /as always/, groupchat: /Nobody saw the message/, pen: /every test with the .* pen.*before every test/s, shower: /shower head[^]*comes to the bathroom|comes to the bathroom[^]*shower head/, bill: /The price went up/, clock: /The clock at the station/, wetstreet: /cleaning car[^]*rained|rained[^]*cleaning car/, wifi: /It’s the new place.*like that before|like that before.*It’s the new place/s, shoes: /white underneath, on top they can have any colour/ },
  bet: { recipes: /people liked it/, schools: /small, with 15 students.*big, with 900/s, weather: /apps/, darts: /Today it was \d+, a record/, workshop: /fixes \d+ of 10/, lamp: /The lamp .* goes on/, voucher: /which one comes first/, suitcases: /each bag may have 20 kilos/, twobuses: /bus.*later/s, shortgame: /wins \d of every 10 points/, pizza: /cm wide/, queues: /paying takes/, light: /1 time in \d+, the other/, birthday: /exactly 36\d days later/, oven: /helps to make/, van: /opens only at the back/, updown: /cut the price/, trainapp: /late on 2 days in 3/, stairs: /from floor \d+ to floor \d+/, taxi: /yellow/, league: /Everyone plays one game against each/, giftbags: /For each gift bag/, bikes: /stolen at .*Every day/s, driving: /You have never driven a car/, lastboat: /bus to the boat/, nights: /again and again\. Tonight is the first night/, grey: /start.* grey/, repairshops: /people were happy|were happy/, trousers: /a tenth shorter/ }
};
for (const k of Object.keys(LIFE)) RULES[k] = [[/./, (m, it) => { if (TR.cases.hints[it.idea] === m.input) return true; const d = it.data, r = LIFE[k][it.idea]; return !!r && r.test([d.text, d.claim, ...(d.sides || [])].join('\n')); }]];

/* ---------- small helpers for the rules above ---------- */
const rule = (it, t) => Y.list().find(r => low(Y.tell(r)) === low(t));
const both = (it, w) => { const s = it.data.shown.concat(w.fed); return [M.play(it.data.rule, s), M.play(it.data.door, s)]; }, named = (it, t) => low(M.tell(it.data.door, it.data.y)) === low(t);
const gate = (it, t, w) => { const X = P.guess, r = it.data.list.find((r, i) => i !== it.data.k && low(X.G.tell(r)).replace(/\.$/, '') === low(t)); return [r && X.G.play(r, X.seqOf(it, w)), X.told(it, w)]; };
const tape = (it, w, at) => { const S = P.spark.S, T = S.tapeOf(it, w)[idx(at)]; return [T, S.lights(it.data, T)]; }, onIt = (it, t) => it.data.things.map((x, i) => i).filter(i => new RegExp('\\b' + P.spark.S.nm(it.data, i) + '\\b', 'i').test(t));
const leads = (it, at) => { const p = P.last, a = quick(it), w0 = p.start(it), w = p.tap(it, w0, at); if (w.pick === a) return true; const ids = [...p.plate(it, w, BOX).matchAll(/data-do="([^"]+)"/g)].map(m => m[1]); return ids.some(x => p.tap(it, w, x).pick === a); };
const roll = (it, w) => { const X = P.moving.M, T = X.table(it.data, w.c); return [T, X.breaks(it.data, T)]; }, good = (it, at) => count(it.data.rows[idx(at)].k, (v, i) => v === it.data.code[i]);
const known = (it, parts) => { const d = it.data, n = d.people.length, V = TR.truth.val, l = Array.from({ length: 1 << n }, (_, m) => m).filter(m => parts.every(i => i === 'sign' ? V(d, d.sign, m) : d.says[i].t === 'quiet' || V(d, d.says[i], m) === !!(m >> i & 1))); return l.length ? d.people.map((_, i) => i).filter(i => uniq(l.map(m => m >> i & 1)).length === 1) : []; };
const perm = l => l.length < 2 ? [l] : l.flatMap((x, i) => perm(l.filter((_, j) => j !== i)).map(r => [x].concat(r))), PERM = {}, lines = it => { const d = it.data, n = d.people.length; PERM[n] = PERM[n] || perm(d.people.map((_, i) => i)); return PERM[n].filter(at => !d.old || d.old.length < 2 || d.old.every(q => q.every((p, i) => !i || at[q[i - 1]] < at[p]))); };
const part = (it, i) => i === 'sign' ? it.data.sign : it.data.says[+String(i).replace('s', '')], holds = (it, i, at) => TR.lineup.val(it.data, part(it, i), at);
const ORD = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth'];
const who = (it, t) => t === 'the sign' ? 'sign' : / photo$/.test(t) && t !== 'the photo' ? it.data.says.map((s, i) => s.by === null ? i : -1).filter(i => i >= 0)[ORD.indexOf(t.split(' ')[1])] : it.data.says.findIndex(s => s.t && (t === 'the photo' ? s.by === null && it.data.says.filter(q => q.by === null).length === 1 : s.by !== null && it.data.people[s.by].name + '’s sentence' === t));
const room = (it, l, name) => { const p = it.data.people.findIndex(x => x.name === name); return uniq(lines(it).filter(at => l.every(i => holds(it, i, at))).map(at => at[p])).length; };
const broken = (it, t, at) => { const d = it.data, l = (t.match(/\d+/g) || []).map(x => 'p' + (x - 1)); return TR.same(l.slice().sort(), quick(it).slice().sort()) && stops(it, null, at) && !P.fault.fits(d, l.reduce((m, x) => m | 1 << idx(x), 0)); };

/* ---------- is the thing that is pointed at an answer? ---------- */
/** True if somebody who takes the thing under the finger for the answer (or for the first step of it) is right. null: there is nothing to answer with it. */
const HIT = {
  flaw: (it, at) => idx(at) === it.answer[0], teach: (it, at) => P.teach.judge(it, [idx(at)]).right, last: (it, at) => { const w = P.last.tap(it, P.last.start(it), at); return P.last.main(it, w).ready && P.last.judge(it, w.pick).right; }, evidence: (it, at) => idx(at) === it.answer,
  routes: (it, at) => it.answer[1] === idx(at), barter: (it, at) => at[0] === 's' && it.answer[0] === idx(at), crates: () => null, impossible: (it, at) => /^s\d/.test(at) ? it.data.can.every((x, i) => x === (i === idx(at) ? 1 : 0)) : null,
  fault: (it, at) => it.data.ask === 'look' ? it.answer.includes(at) : at[0] === 'p' ? it.answer.includes(at) : null, moving: () => null, box: (it, at) => at === 'f' + it.answer, bet: () => null
};
const LAW = Object.values(TR.laws).flatMap(l => l.say.slice(0, 1)).flatMap(s => s.split(/[.?]/)).map(s => low(s).replace(/[^a-z’ ]/g, '').trim()).filter(s => size(s) > 3), grams = s => { const w = low(s).replace(/[^a-z’ ]/g, '').split(/\s+/); return w.slice(0, -3).map((_, i) => w.slice(i, i + 4).join(' ')); }, LAWS = new Set(LAW.flatMap(grams));
const OURS = /\b(law|trap|foil|sealed|recipe|seed|staircase|undefined|NaN|null|answer key|distractor|instance|tray\.|hypothesis|attribute|invariant|operator)\b|\[object|“”|\s\s|\$\{/;
const NAMES = LAW.length > 8;

/* ---------- through everything ---------- */
ok(NAMES, 'the sentences of the laws were read');
/* A place without a table in RULES checks the truth of its sentences in its own test (tests/<name>.test.mjs, TR.helps), as those of the third build do. Here it gets the checks that are the same for all. */
const own = t => !RULES[t.place], tests = t => { const f = path.join(root, 'tests', dash(t.place) + '.test.mjs'); return fs.existsSync(f) && /TR\.helps\b/.test(fs.readFileSync(f, 'utf8')); };
for (const t of TR.registry) {
  if (own(t)) ok(tests(t), `${t.place}: nobody checks its help sentences. A table in RULES here, or TR.helps in tests/${dash(t.place)}.test.mjs`);
  const h = H[t.place]; ok(h && MOVES.includes(h.ask) && typeof h.kind === 'string', `${t.place}: a question and a sentence`); if (!h) continue;
  for (const s of [h.kind, ...Object.values(h.kinds || {})]) ok(size(s) <= 14 && !OURS.test(s) && !grams(s).some(g => LAWS.has(g)), `${t.place}: the sentence for the kind: ${s}`);
}
const tally = {}; let sentences = 0, asked = 0, withName = 0, items = 0; const slow = [];
for (const t of TR.registry) {
  if (only.length && !only.includes(t.place)) continue; const p = P[t.place], h = H[t.place], life = !!LIFE[t.place], T = tally[t.place] = { n: 0, hit: 0, could: 0, texts: new Set(), chance: 0, asked: 0 };
  const check = (it, w, x, when, html) => {
    const name = `${t.place}.${it.idea} ${it.level} ${it.seed} ${when}`; if (!ok(!!x && !!x.at && !!x.say, `${name}: nothing to say`)) return; sentences++;
    const m = html(w); ok(m.includes(`data-at="${x.at}"`) || m.includes(`data-do="${x.at}"`), `${name}: ${x.at} is not on the plate`);
    ok(size(x.say) <= 16, `${name}: ${size(x.say)} words: ${x.say}`); ok(!OURS.test(x.say) && /^[“A-Z0-9−]/.test(x.say) && /[.?]$/.test(x.say), `${name}: how it is written: ${x.say}`); ok(!grams(x.say).some(g => LAWS.has(g)), `${name}: words a law: ${x.say}`);
    if (own(t)) return; const r = (RULES[t.place] || []).find(q => q[0].test(x.say)); if (!ok(!!r, `${name}: nobody checks this sentence: ${x.say}`)) return; let v = false; try { v = r[1](r[0].exec(x.say), it, w, x.at); } catch (e) { v = false; console.log('   ' + e.message); } ok(v, `${name}: not true: [${x.at}] ${x.say}`);
  };
  const plate = it => w => p.plate(it, w, BOX) + (p.tools ? p.tools(it, w, BOX) || '' : '');      // on the plate first, then among the keys, as the screen does
  for (const i of p.ideas) for (let lv = i.lv[0]; lv <= i.lv[1]; lv++) {
    if (life && ![1, 12].includes(lv)) continue;
    for (let s = 1; s <= (life ? SEEDS * 3 : SEEDS); s++) {
      const it = TR.make(t.id, i.id, lv, s); if (!it) continue; items++; const t0 = performance.now(), start = p.start(it), x = h.where(it, start); slow.push(performance.now() - t0);
      const keep = JSON.stringify([it, start]); check(it, start, x, 'start', plate(it)); T.texts.add(x && x.say); T.n++; if (x && HIT[t.place]) { const v = HIT[t.place](it, x.at); if (v !== null) { T.could++; if (v) T.hit++; } }
      const q = H.read(it); ok(MOVES.includes(q.move) && !!q.kind && (!it.trap || !MOVES.includes(it.trap.move) || q.move === it.trap.move || ['truth', 'evidence', 'enough', 'bet', 'works', 'setseen', 'twoways.numbers'].includes(t.place)), `${t.place}.${it.idea}: the question is ${q.move}, the puzzle asks ${it.trap && it.trap.move}`);
      /* in the middle of a puzzle, and with the quick answer standing there */
      if (s <= 2) for (const w of (p.looks ? p.looks(it) : []).concat(quick(it) !== null ? [p.fill(it, quick(it))] : [])) if (!w.done && !w.told && !w.won) check(it, w, h.where(it, w), 'middle', plate(it));
      const full = p.fill(it, it.answer), r = p.run(it, it.answer, full), won = r.work || full, d = h.decided(it, won); ok(d === null || typeof d === 'object', `${t.place}: decided gives an object or null`);
      if (it.trap && MOVES.includes(it.trap.move)) { T.chance++; if (d) T.asked++; }
      if (d) { asked++; const y = H.named(d); if (y) { withName++; ok(!/quick|first (?:rule|idea|table)/i.test(y.idea) && size(y.idea) <= 14 && /^[a-z]/.test(y.rest) && /[.]$/.test(y.rest) && !/undefined|null/.test(p.why(it)), `${t.place}: the question can’t name “${d.say}”`); } check(it, won, d, 'decided', w => p.plate(it, w, BOX)); ok(it.trap || it.law, `${t.place}: asked without a quick answer`); }
      ok(JSON.stringify([it, start]) === keep, `${t.place}: something changed the puzzle`);
    }
  }
  ok(!T.could || T.hit / T.could <= 0.25, `${t.place}: the finger lies on a right answer in ${T.hit} of ${T.could}`);
}
slow.sort((a, b) => a - b); ok(slow[slow.length - 1] < 400, `the slowest took ${slow[slow.length - 1].toFixed(0)} ms`);
if (args.includes('--table')) for (const [k, T] of Object.entries(tally)) console.log(`${k.padEnd(11)} ${String(T.n).padStart(4)} puzzles · ${String(T.texts.size).padStart(4)} different sentences · finger on a right answer ${T.could ? Math.round(100 * T.hit / T.could) + ' %' : '–'} · asked what decided ${T.chance ? Math.round(100 * T.asked / T.chance) + ' % of ' + T.chance : '–'}`);
/* puzzles without a quick answer: Show me has something to say all the same (it crashed here until 26 December 2026) */ for (const r of ['carry.figures~1~gap~3~8tqk', 'carry.figures~1~switch~9~ys1up3']) { const it = TR.remake(r); ok(!it || !!H.carry.where(it).say, `${r}: no second help`); if (it) H.carry.decided(it); }
console.log(`${items} puzzles, ${sentences} sentences, ${asked} times "What decided it?", ${withName} of them with a name for the quick idea, middle ${slow[slow.length >> 1].toFixed(1)} ms, slowest ${slow[slow.length - 1].toFixed(0)} ms`);
end('helps');
