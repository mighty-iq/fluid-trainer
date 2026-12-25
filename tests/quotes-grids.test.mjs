/* What the app quotes as a wrong rule has to be wrong, however somebody hears it: node tests/quotes-grids.test.mjs [seeds]. Keep it going and In or out, both with pictures.
   Every quoted sentence is read in all the ways people read it ("below": right below or somewhere below; "touch": edges only or corners, too), and each reading is played on 200 boards (cards, or the pictures of 40 films) beside the true rule. It is a fault
   if one reading does the same as the true rule on every board · if it is one half of the true rule (the true rule = the quoted one, then something else) and the sentence doesn't say what it leaves out ·
   if the picture that is pointed at doesn't show it. */
import { load, ok, end } from './load.mjs';
const TR = load(['sequence-grids', 'sort-grids']), SEEDS = +(process.argv[2] || 12), seq = n => [...Array(n).keys()], once = new Set(), bad = (key, w) => { if (once.has(key)) return; once.add(key); ok(false, w); };

/* ---------- cards ---------- */
{
  const P = TR.places['sort.grids'], X = i => i % 4, NEXT = seq(16).map(i => [X(i) ? i - 1 : -1, X(i) < 3 ? i + 1 : -1, i - 4, i + 4].filter(j => j >= 0 && j < 16)), ROUND = seq(16).map(i => seq(16).filter(j => j !== i && Math.abs(X(i) - X(j)) < 2 && Math.abs((i >> 2) - (j >> 2)) < 2)), SIDE = seq(16).map(i => NEXT[i].filter(j => i >> 2 === j >> 2)), K = { blue: 'b', orange: 'o' };
  const at = (c, k) => seq(16).filter(i => k ? c[i] === k : c[i] !== '.'), groups = (c, l, N) => { const left = new Set(l); let n = 0, big = 0; while (left.size) { const t = [[...left][0]]; left.delete(t[0]); for (let q = 0; q < t.length; q++) for (const j of N[t[q]]) if (left.delete(j)) t.push(j); n++; big = Math.max(big, t.length); } return [n, big]; }, NUM = { one: 1, two: 2, three: 3, four: 4, five: 5 };
  const meet = (c, a, b, N) => at(c, a).some(i => N[i].some(j => b ? c[j] === b : c[j] !== '.')), under = { right: (c, i, b) => i < 12 && (b ? c[i + 4] === b : c[i + 4] !== '.'), far: (c, i, b) => seq(3).some(n => i + 4 * (n + 1) < 16 && (b ? c[i + 4 * (n + 1)] === b : c[i + 4 * (n + 1)] !== '.')) };
  /** Sentences that can be heard in more than one way: [the sentence, the ways]. All others are read by the place's own rule. */
  const HEARD = [
    [/^every (?:(blue|orange) )?piece has (blue|orange) below it$/, (a, b) => [under.right, under.far].map(u => c => at(c, K[a]).every(i => u(c, i, K[b])))], [/^(blue|orange) has (blue|orange) somewhere below it$/, (a, b) => [c => at(c, K[a]).every(i => under.far(c, i, K[b]))]],
    [/^blue and orange (?:touch|lie side by side) somewhere$/, () => [NEXT, ROUND].map(N => c => meet(c, 'b', 'o', N))], [/^two (?:(blue|orange) )?pieces (?:touch|lie side by side)$/, a => [NEXT, ROUND].map(N => c => meet(c, K[a], K[a], N))], [/^no two (?:(blue|orange) )?pieces (?:touch|lie side by side)$/, a => [NEXT, ROUND].map(N => c => !meet(c, K[a], K[a], N))],
    [/^one piece touches nothing, corners count$/, () => [ROUND, NEXT].map(N => c => at(c).some(i => N[i].every(j => c[j] === '.')))], [/^the pieces make (two|three|four) groups$/, n => [NEXT, ROUND].map(N => c => groups(c, at(c), N)[0] === NUM[n])], [/^the pieces don’t all hang together$/, () => [NEXT, ROUND].map(N => c => groups(c, at(c), N)[0] > 1)],      // the first one was quoted once; read as “corners count as touching” or as “only corners are left”
    [/^every (blue|orange) piece touches an? (blue|orange) piece$/, (a, b) => [NEXT, ROUND].map(N => c => at(c, K[a]).every(i => N[i].some(j => c[j] === K[b])))], [/^every piece touches another one$/, () => [NEXT, ROUND].map(N => c => at(c).every(i => N[i].some(j => c[j] !== '.')))],
    [/^all (?:(blue|orange) )?pieces hang together$/, a => [NEXT, ROUND].map(N => c => groups(c, at(c, K[a]), N)[0] === 1)], [/^(two|three|four|five) (?:(blue|orange) )?pieces hang together$/, (n, a) => [NEXT, ROUND].map(N => c => groups(c, at(c, K[a]), N)[1] >= NUM[n])], [/^at most (two|three) (?:(blue|orange) )?pieces hang together$/, (n, a) => [NEXT, ROUND].map(N => c => groups(c, at(c, K[a]), N)[1] <= NUM[n])]
  ];
  const ways = (r, say) => { for (const [re, f] of HEARD) { const m = re.exec(say); if (m) return f(...m.slice(1)); } return [c => P.yes.fits(r, c)]; };
  for (const idea of P.ideas) for (let level = idea.lv[0]; level <= idea.lv[1]; level++) {
    const boards = [], r = TR.rng('boards' + idea.id + level); for (let i = 0; i < 100; i++) { const n = r.range(1, 8), c = Array(16).fill('.'); for (const j of r.sample(seq(16), n)) c[j] = r.chance(0.5) ? 'b' : 'o'; boards.push(c.join('')); }
    const items = seq(SEEDS).map(s => TR.make('sort.grids', idea.id, level, 400 + s)).filter(Boolean); for (const it of items) for (const c of it.data.ins.concat(it.data.outs)) if (boards.length < 200) boards.push(c); while (boards.length < 200) boards.push(boards[boards.length - 100].split('').reverse().join(''));
    for (const it of items) {
      const d = it.data, truth = c => P.yes.fits(d.rule, c), say = P.yes.tell(d.door), key = idea.id + ' ' + say, card = P.refuted(it, it.trap.answer); ok(!!card, it.recipe + ': nothing is pointed at'); const at_ = card && (card.at[0] === 'i' ? d.ins : d.outs)[+card.at[1]], l = ways(d.door, say); if (!l.some(f => boards.concat(at_).every(c => !!f(c) === P.yes.fits(d.door, c)))) bad('meant ' + key, `${it.recipe}: “${say}”: no way to hear it is the one that is meant`);
      if (l.some(f => boards.every(c => !!f(c) === truth(c)))) bad('same ' + key, `${it.recipe}: “${say}” can be heard as the true rule`); if (at_ && l.some(f => !!f(at_) === truth(at_))) bad('card ' + key, `${it.recipe}: “${say}” is right about the card it points at, as somebody may hear it`);
      const own = P.yes.tell(d.rule); if (say === own) bad('own ' + key, `${it.recipe}: the true rule is quoted`);
    }
  }
}

/* ---------- films ---------- */
{
  const P = TR.places['sequence.grids'], turn = (t, w, h, d) => w !== h ? null : seq(h).map(y => seq(w).map(x => d > 0 ? t[(w - 1 - x) * w + y] : t[x * w + w - 1 - y]).join('')).join(''), fall = (t, w, h) => { const o = Array(w * h).fill('.'); for (let x = 0; x < w; x++) { let y = h - 1; for (let v = h - 1; v >= 0; v--) if (t[v * w + x] !== '.' && t[v * w + x] !== '#') o[y-- * w + x] = t[v * w + x]; } return o.join(''); }, slide = (dx, dy) => (t, w, h) => seq(w * h).map(i => { const x = i % w - dx, y = Math.floor(i / w) - dy; return x < 0 || y < 0 || x >= w || y >= h ? '.' : t[y * w + x]; }).join('');
  /** What a story may do in one step beside what is quoted. */
  const MORE = { 'then falls': fall, 'then turns to the right': (t, w, h) => turn(t, w, h, 1), 'then turns to the left': (t, w, h) => turn(t, w, h, -1), 'then goes on to the right': slide(1, 0), 'then goes on to the left': slide(-1, 0), 'then goes down': slide(0, 1), 'then goes up': slide(0, -1) };
  const LEAVES = /\bonly\b|\bnothing\b|\bnobody\b|\bnever\b|\bstays?\b|as it lies|as long as it is|then/, flat = t => t.replace(/\//g, '');
  for (const idea of P.ideas) for (let level = idea.lv[0]; level <= idea.lv[1]; level++) {
    const seen = {}; let n = 0; for (let s = 0; s < 100 && n < 40; s++) {
      const it = TR.make('sequence.grids', idea.id, level, 400 + s); if (!it) continue; n++; const D = P.data(it), T = P.truth(D).r;
      /* every wrong rule that can be quoted here, one after the other */
      for (const q of P.readings(D)) { if (q.own === undefined && D.door !== q.r.id || q.r.mute || q.r.long || q.r.say === T.say || !q.stop || !(q.stop.j > 0)) continue; const say = q.r.say, S = seen[say] = seen[say] || { n: 0, same: 0, more: {} }; S.n++;
        const begin = T.first ? T.first(D) : D.begin, one = r => { const z = r.next(r.first ? r.first(D) : D.begin, 1, D.shown); return z && flat(P.text(P.paint(z, D.w, D.h), D.w)); }, a = one(q.r), b = one(T); void begin; const all = q.all.slice(0, D.n).every((z, i) => D.shown(i) && z && P.text(P.paint(z, D.w, D.h), D.w) === P.text(D.shown(i), D.w)); if (all) S.same++; if (a && b) for (const k in MORE) if (a !== b && MORE[k](a, D.w, D.h) === b) S.more[k] = (S.more[k] || 0) + 1; }
      /* a wall is only quoted where a wall was seen at work */
      const door = it.trap && P.refuted(it, it.trap.answer), say = door && TR.helps['sequence.grids'].where(it).say; if (say && /wall|goes out/.test(say) && ['ball', 'hide', 'diagonal'].includes(idea.id)) { const j = +door.at.slice(1), F = D.F, w = D.w, h = D.h, spots = k => { const o = {}; F[k].forEach((v, i) => { if (v) o[v] = [i % w, Math.floor(i / w)]; }); return o; }, A = spots(j - 2 < 0 ? 0 : j - 2), B = spots(j - 1), C = spots(j); if (j < 2 || !Object.keys(B).some(c => A[c] && B[c] && (!C[c] || [0, 1].some(k => { const v = B[c][k] - A[c][k], m = k ? h : w; return v && (B[c][k] + v < 0 || B[c][k] + v >= m) && C[c][k] !== B[c][k] + v; }))) && level < 5) bad('wall ' + idea.id, `${it.recipe}: ${say} But no wall is seen at work there.`); }
    }
    for (const [say, S] of Object.entries(seen)) { if (S.n > 9 && S.same === S.n) bad('same ' + idea.id + say, `${idea.id} ${level}: “${say}” does the same as the true rule in ${S.n} films`); for (const k in S.more) if (S.n > 9 && S.more[k] > 0.9 * S.n && !LEAVES.test(say)) bad('part ' + idea.id + say, `${idea.id} ${level}: “${say}” is one half of the true rule: everything ${k} in ${S.more[k]} of ${S.n} films, and the sentence doesn’t say that it leaves this out`); }
  }
}
ok(true, ''); end('quotes-grids');
