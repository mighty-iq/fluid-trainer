/* Show me, and what decided a puzzle: one entry per place (docs/dev/CONTRACTS-LOOP.md §4 and §5).

   TR.helps[place] = {
     ask                 'fits' | 'settle' | 'else': the question that this kind of puzzle asks
     kind, kinds?        one sentence for the kind, at most 14 words; kinds: { settle: '…' } where some puzzles of a place carry another question
     where(item, work)   → { at, say }          one thing on the screen, and at most 16 words about it, worked out from this puzzle
     decided(item, work) → { at, say } | null   after it is solved: the thing that rules out the quick answer; null where nothing on the plate does that alone.
                         The sentence begins with that answer or idea in quotes: “Circles go in” breaks here. The question names it before the player taps. A sentence without one isn't asked (TR.helps.named)
   }
   TR.helps.read(item)   → { move, kind }: the question for this puzzle, and its sentence. `read` isn't a place.

   `at` is a data-at on the plate, or the data-do of something that lies there. It is never the answer. Every sentence is a fact about this puzzle or a question; it names no law and hands over no answer.
   Two ways to point: hold the quick answer (item.trap) against the one thing that says no; or, where there is none, count something that is there to be seen. */
(function () {
  'use strict';
  const TR = globalThis.TR, H = TR.helps, G = TR.worlds.grids, M = TR.worlds.machines, K = TR.truth, L = TR.lineup, W = TR.who, N = TR.knows, E = TR.enough, NUM = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
  const num = n => NUM[n] || String(n), cap = s => s[0].toUpperCase() + s.slice(1), low = s => s.replace(/^The /, 'the '), range = n => Array.from({ length: n }, (_, i) => i), many = (n, one, more) => `${num(n)} ${n === 1 ? one : more || one + 's'}`;
  const list = l => l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' and ' + l[l.length - 1], size = s => s.split(/\s+/).length, bare = s => s.replace(/\.$/, '');
  /** The quick answer: what the habit gives, or what somebody says who misses the thought of the puzzle. */
  const quick = it => it.trap ? it.trap.answer : it.law && it.law.without !== undefined ? it.law.without : null;
  /** What the run says to it, and where it stops. */
  const stop = (it, w) => { const a = quick(it), p = TR.places[it.place]; if (a === null) return null; const own = w || p.fill(it, a), at = p.refuted(it, a, own); return at ? { at: at.at, cell: at.cell, say: p.run(it, a, own).say } : null; };
  const said = s => { const m = /^“(.+?)”[?]?(.*)$/.exec(s); return m ? { rule: m[1], rest: m[2].trim() } : null; };
  /** The first of these that is short enough. */
  const fit = (at, ...l) => { const say = l.find(s => s && size(s) <= 16); return say ? { at, say } : null; };
  Object.defineProperty(H, 'read', { value: it => { const h = H[it.place], m = it.trap && it.trap.move, more = h.kinds || {}, move = ['fits', 'settle', 'else'].includes(m) && (m === h.ask || more[m]) ? m : h.ask; return { move, kind: more[m] || more[move] || h.kind }; } });

  /** The quick idea in the sentence of `decided`, and what the sentence says of it: { idea, rest } or null, if it names none. */
  Object.defineProperty(H, 'named', { value: d => { const m = d && /^“(.+?)[.]?” (.+)$/.exec(d.say); return m ? { idea: m[1], rest: m[2] } : null; } });

  /* ---------- rules that somebody would hold: the quick one, and where it stops ---------- */
  /** The full lines of a table, in the way its rule runs. */
  const row = (d, c) => d.dir === 'c' ? `column ${c[1] + 1}` : `row ${c[0] + 1}`;
  const LOOKS = ['shape', 'filling', 'size', 'number'];
  function missing(it) {
    const s = stop(it); if (!s) return null; const m = /^Your piece says: (.+)\. (Row|Column) (\d+)/.exec(s.say) || /^“(.+)”\? (Row|Column) (\d+)/.exec(s.say); return m && { at: s.at, rule: cap(m[1]), line: m[2].toLowerCase() + ' ' + m[3] };
  }
  H.missing = {
    ask: 'fits', kind: 'Say a rule in words. Then try it on every row or column.',
    where(it) {
      const q = missing(it), d = it.data; if (q) return fit(q.at, `“${q.rule}”? Look at ${q.line}.`, `The first rule that comes to mind breaks in ${q.line}.`);
      const down = d.dir === 'c', lines = down ? range(d.t[0].length).map(j => d.t.map((r, i) => [i, j])) : d.t.map((r, i) => r.map((_, j) => [i, j]));
      const seen = lines.map(l => l.filter(([i, j]) => d.t[i][j])).filter(l => l.length > 1), vary = l => [0, 1, 2, 3].filter(f => new Set(l.map(([i, j]) => d.t[i][j][f])).size > 1).length, most = Math.max(...seen.map(l => l.length)), l = seen.find(l => l.length === most && vary(l)), v = vary(l);
      return fit(`r${l[0][0]}c${l[0][1]}`, v > 2 ? `Go through ${row(d, l[0])} from here. A lot changes. Follow one thing at a time.` : `Go through ${row(d, l[0])} from here. ${v === 1 ? 'One thing changes. Which?' : 'Two things change. Which two?'}`);
    },
    decided(it) { const q = missing(it); return q && fit(q.at, `“${q.rule}” breaks here, in ${q.line}.`, `The first rule that comes to mind breaks here, in ${q.line}.`); }
  };

  const THING = { '.': 'nothing', '#': 'a piece', b: 'blue', o: 'orange', g: 'green', w: 'a wall' };
  /** Where these cards say something else than the example. */
  function cell(it) { const s = stop(it); if (!s || !s.cell) return null; const i = +s.at.slice(1) - 1, [x, y] = s.cell, e = it.data.ex[i], c = t => t.split('/')[y][x]; return { at: s.at, i, x, y, before: c(e.before), after: c(e.after), e }; }
  H.order = {
    ask: 'fits', kind: 'Try your cards on both examples, not only on one.',
    where(it) {
      const q = cell(it), name = q && cap(G.tell(quick(it))); if (q) return fit(q.at, `“${name}”? Look at row ${q.y + 1} of example ${q.i + 1}.`, `Example ${q.i + 1}, row ${q.y + 1}, field ${q.x + 1}: ${q.after === '.' ? 'empty' : THING[q.after]} after. ${q.after !== '.' ? 'How did it get there?' : q.before !== '.' ? 'Where did it go?' : 'What keeps it free?'}`);
      const e = it.data.ex[1], [a, b] = [e.before, e.after].map(t => t.split('/')), up = a.findIndex(r => /[^.]/.test(r)), at = [...a[up]].findIndex(c => c !== '.'), all = a.join('').length; let same = 0, gone = 0; a.forEach((r, y) => [...r].forEach((c, x) => { if (c === b[y][x]) same++; else if (c !== '.' && b[y][x] === '.') gone++; }));
      return same === 0 ? fit('e2', `All ${all} fields of this picture change. Not one stays as it was.`) : gone === 0 ? fit('e2', `No piece has left its field here. Which fields are different, and like what?`) : fit('e2', `Follow one piece: row ${up + 1}, field ${at + 1}. Where is it after?`);
    },
    decided(it) { const q = cell(it); return q && fit(q.at, `“${cap(G.tell(quick(it)))}” breaks in this example.`, `“${cap(quick(it).map(G.short).join(', '))}” breaks in this example.`, `The quick cards break in row ${q.y + 1} of this example.`); }
  };

  /** The sentence of the quick rule and the reason, where the run already quotes it: “Both are full”? But this one is in. */
  const quoted = (it, w) => { const s = stop(it, w), q = s && said(s.say); return q && Object.assign(q, { at: s.at, rule: cap(q.rule) }); };
  H.sort = {
    ask: 'fits', kind: 'Try your rule on the cards that stay out, too.',
    where(it) { const q = quoted(it); return q && fit(q.at, `“${q.rule}”? Look here: this one ${q.at[0] === 'i' ? 'is in' : 'stays out'}.`); },
    decided(it) { const q = quoted(it); return q && fit(q.at, `“${q.rule}” breaks here: this one ${q.at[0] === 'i' ? 'is in' : 'stays out'}.`); }
  };
  H.carry = {
    ask: 'fits', kind: 'Say in words what happened to a row. Then try it on the others.',
    where(it) { const q = quoted(it); return !q ? fit('e1', 'Take the first two rows. Say one sentence that is true of both.') : fit(q.at, `“${q.rule}”? Look at row ${+q.at.slice(1) + 1}.`, `The first rule that comes to mind breaks in row ${+q.at.slice(1) + 1}.`); },
    decided(it) { const q = quoted(it); return q && fit(q.at, `“${q.rule}” breaks in this row.`); }
  };
  H.kinds = {
    ask: 'fits', kind: 'Say one rule for every jar. Are they all of one kind?',
    where(it) { const q = quoted(it); if (!q) return fit('j0', `Look into jar 1. What do all ${num(it.data.jars[0].length)} cards in there have in common?`); const n = +q.at.slice(1) + 1; return fit(q.at, /already/.test(q.rest) ? `“${q.rule}”? Jar ${n} has that one already.` : /again|alike/.test(q.rest) ? `“${q.rule}”? ${q.rest}` : `“${q.rule}”? Look into jar ${n}.`); },
    decided(it) { const q = quoted(it); if (!q) return null; const n = +q.at.slice(1) + 1; return fit(q.at, /already/.test(q.rest) ? `“${q.rule}” is taken: jar ${n} has it already.` : `“${q.rule}” breaks at jar ${n}.`); }
  };
  H.sequence = {
    ask: 'fits', kind: 'Start at the first number. Does your rule make every step?',
    where(it) {
      const q = quoted(it), v = it.data.v[0]; if (q) { const m = /^After (\S+) came ([^,]+),/.exec(q.rest) || /was (?:at )?([^,]+),/.exec(q.rest); return fit(q.at, `“${q.rule}”? ${m.length > 2 ? `After ${m[1]} came ${m[2]}` : `Here it is ${m[1]}`}.`, `Look at this one. ${m.length > 2 ? `After ${m[1]} came ${m[2]}` : `Here it is ${m[1]}`}.`); }
      const i = v.findIndex((x, k) => k && x !== null && v.slice(0, k).includes(x)), k = i < 0 ? 0 : v.indexOf(v[i]); return i < 0 ? fit('c0_0', `Begin here: ${v[0]}, then ${v[1]}. What is done to make the next one?`) : fit('c0_' + i, `${v[i]} was there before. What came ${i - k > 1 ? 'between' : 'next'} the first time?`);
    },
    decided(it) { const q = quoted(it); return q && fit(q.at, `“${q.rule}” breaks at this step.`); }
  };
  H.flaw = {
    ask: 'fits', kind: 'Say the pattern in words. Then walk along it, piece by piece.',
    where(it) {
      const q = quoted(it), d = it.data, bad = it.answer[0]; if (q && q.at !== 'c' + bad) return fit(q.at, `“${q.rule}”? This one says no, and it isn’t wrong.`, `“${q.rule}”? This one says no.`);
      const rest = d.t.filter((_, i) => i !== bad), f = [0, 1, 2, 3].filter(f => new Set(rest.map(p => p[f])).size > 1), way = d.waves.length === d.t.length ? d.waves.flat() : range(d.t.length), at = way.find(i => i !== bad), n = f.map(i => LOOKS[i]);
      return fit('c' + at, `Start here. ${f.length === 1 ? `Only the ${n[0]} changes` : `${cap(list(n.map(x => 'the ' + x)))} change`} from piece to piece.`);
    },
    decided(it) { const q = quoted(it); return q && q.at !== 'c' + it.answer[0] ? fit(q.at, `“${q.rule}” breaks here, and this piece is fine.`, `“${q.rule}” breaks here.`) : null; }
  };


  /* ---------- places where one tests: what the tests so far still leave open ---------- */
  H.teach = {
    ask: 'settle', kind: 'Which card would surprise the Sorter? A card it expects teaches it nothing.',
    /** One of the cards that somebody shows who only wants a yes: the Sorter's first idea likes it as well. */
    where(it, w) {
      const d = it.data, a = quick(it), q = said(stop(it).say), F = TR.worlds.figures.yes, r = TR.places.teach.sorting(it, a).b, likes = i => F.fits(r, d.cards[i]) === F.fits(d.rule, d.cards[i]), l = a.filter(likes).concat(range(d.cards.length).filter(i => !a.includes(i) && !d.given.includes(i) && likes(i))), k = l.find(i => !w.given.includes(i)), at = k === undefined ? l[0] : k;      // a deaf Sorter forgets what stayed out: then not every card of the quick answer fits
      return fit('c' + at, `“${cap(q.rule)}” explains this card, too. Which one does it get wrong?`, 'The Sorter’s first idea explains this card, too. Which one does it get wrong?');
    },
    decided(it) { const s = stop(it), q = said(s.say); return fit(s.at, `“${cap(q.rule)}” gets this one wrong.`, 'The Sorter’s first idea gets this one wrong.'); }
  };
  H.probe = {
    ask: 'settle', kind: 'What would prove your idea wrong? Feed the box that.', kinds: { fits: 'Does your idea explain every test on the tape?', else: 'What other machine could give the same answers?' },
    where(it, w) {
      const P = TR.places.probe, d = it.data, seq = P.seqOf(it, w), truth = M.play(d.rule, seq), name = d.door && cap(M.tell(d.door, d.y)), last = seq.map((f, i) => f === 'r' ? -1 : i).filter(i => i >= 0).pop();
      const mine = d.door && M.play(d.door, seq), off = d.door ? truth.findIndex((v, i) => v !== mine[i]) : -1;
      if (off >= 0) return fit('t' + off, `“${name}”? This test says no.`, 'The first idea that comes to mind stops at this test.');
      if (last === undefined) return fit('m', 'Nothing has gone in yet. Which first test would tell you most?');
      return d.door ? fit('t' + last, `“${name}” explains every test so far. Which test could break it?`, `“${name}” explains all of it so far. What could break it?`, 'The first idea that comes to mind explains every test so far. Which could break it?') : fit('t' + last, 'More than one machine could do this. Which test would part them?');
    },
    decided(it, w) {
      const P = TR.places.probe, d = it.data, seq = P.seqOf(it, w); if (!d.door) return null; const o = M.play(d.rule, seq), m = M.play(d.door, seq), i = o.findIndex((v, k) => v !== m[k]);
      return i < 0 ? null : fit('t' + i, `“${cap(M.tell(d.door, d.y))}” breaks at this test.`, 'The first idea that comes to mind breaks at this test.');
    }
  };
  /** Another rule of the four on offer, and the card that speaks against it, if one does. */
  function rival(it, w) {
    const P = TR.places.guess, d = it.data, cards = P.seqOf(it, w), told = P.told(it, w), l = range(d.list.length).filter(i => i !== d.k), stops = i => P.G.play(d.list[i], cards).findIndex((y, j) => y !== told[j]), t = quick(it), k = t !== null && t !== d.k ? t : l.find(i => stops(i) < 0), i = k === undefined ? l[0] : k;
    return { rule: bare(P.G.tell(d.list[i])), at: stops(i), last: cards.length - 1, told };
  }
  H.guess = {
    ask: 'settle', kind: 'Which card would get another answer if your idea were wrong?',
    where(it, w) {
      const r = rival(it, w); if (r.at >= 0) return fit('t' + r.at, `“${r.rule}”? This card ${r.told[r.at] ? 'went in' : 'stayed out'}.`, `This card ${r.told[r.at] ? 'went in' : 'stayed out'}. Which rules does that take away?`);
      return fit('t' + r.last, `“${r.rule}” explains all cards so far. Which card could break it?`, 'Change one thing on this card. Does the answer change, too?');
    },
    decided(it, w) { const s = stop(it, w); return s && fit(s.at, `“${bare(TR.places.guess.G.tell(it.data.list[quick(it)]))}” breaks at this card.`, 'The first rule that comes to mind breaks at this card.'); }
  };
  /** A machine with things on it. The quick answer is a set of things; where it is wrong, a try on the tape says so, or none does yet. */
  const things = (S, d) => m => S.count(m) === 1 ? S.the(d, m) : S.and(S.bits(m).map(i => S.nm(d, i)));
  /** The first try that the quick answer can't explain: [number, true if it stayed dark with all of it on]. */
  function against(S, d, a, tape) {
    if (!a || !a.on) return null; const i = tape.findIndex(T => (T & a.on) === a.on && !(T & (a.off || 0)) && !S.lights(d, T)); if (i >= 0) return [i, true];
    const j = tape.findIndex(T => (T & a.on) !== a.on && S.lights(d, T)); return j >= 0 ? [j, false] : null;
  }
  H.spark = {
    ask: 'settle', kind: 'Which try would come out differently if your idea were wrong?', kinds: { fits: 'Does your idea explain every try on the tape?' },
    where(it, w) {
      const S = TR.places.spark.S, d = it.data, a = quick(it), tape = S.tapeOf(it, w), lit = tape.map(T => S.lights(d, T)), name = things(S, d), x = against(S, d, a, tape);
      if (x) return x[1] ? fit('t' + x[0], `${cap(name(a.on))} ${S.count(a.on) === 1 ? 'was' : 'were'} on here, and it stayed dark.`, 'The first idea that comes to mind was on here, and it stayed dark.') : fit('t' + x[0], `It lit here without ${name(a.on & ~tape[x[0]])}.`);
      const on = lit.map((y, k) => y ? k : -1).filter(k => k >= 0), off = lit.map((y, k) => y ? -1 : k).filter(k => k >= 0), size = k => S.count(tape[k] & ~d.stuck);
      if (on.length) { const k = on.sort((p, q) => size(p) - size(q))[0], n = size(k); return fit('t' + k, n > 1 ? `It lit here with ${num(n)} things on it. What if one of them stays off?` : n ? 'It lit here with one thing on it. What else could do that?' : 'It lit here with nothing put on it. What could stop it?'); }
      if (!off.length) return fit('m', `${cap(num(S.count(S.free(d))))} things, ${many(S.left(it, w), 'try', 'tries')}. What tells you most about many of them at once?`);
      const k = off.sort((p, q) => size(q) - size(p))[0], n = size(k); return fit('t' + k, n ? `${n === 1 ? 'One thing was' : cap(num(n)) + ' things were'} on here, and it stayed dark. What does that tell you?` : 'Nothing was put on here, and it stayed dark. What is missing?');
    },
    decided(it, w) {
      const S = TR.places.spark.S, d = it.data, a = quick(it), tape = S.tapeOf(it, w), name = things(S, d), x = against(S, d, a, tape);
      return x && (x[1] ? fit('t' + x[0], `“${cap(name(a.on))}” breaks here: ${S.count(a.on) === 1 ? 'on it' : 'all on it'}, and still dark.`) : fit('t' + x[0], `“${cap(name(a.on))}” breaks here: it lit without ${name(a.on & ~tape[x[0]])}.`));
    }
  };

  /* ---------- pictures ---------- */
  const PAIR = ['', 'first', 'second', 'third', 'fourth'];
  function reading(it) { const s = stop(it), m = s && /^If (.+), this cell would (.+)\.$/.exec(s.say); return s && { at: s.at, cell: s.cell, rule: m && cap(m[1]) }; }
  H.transform = {
    ask: 'fits', kind: 'Say in words what happened. Is that true for every cell?',
    where(it) {
      const q = reading(it), d = it.data, spot = q && q.cell && `row ${q.cell[1] + 1}, cell ${q.cell[0] + 1}`;
      if (q && q.rule && /^e\d/.test(q.at)) return fit(q.at, `“${q.rule}”? Look at the ${PAIR[+q.at.slice(1)]} pair, ${spot}.`, `“${q.rule}”? Look at the ${PAIR[+q.at.slice(1)]} pair.`, `Look at the ${PAIR[+q.at.slice(1)]} pair, ${spot}. What happened there, and why?`);
      if (d.back) return fit('new', 'Careful: here you see the after. What stood in the frame before that?');
      if (q && /^e\d/.test(q.at)) return fit(q.at, `Look at the ${PAIR[+q.at.slice(1)]} pair, ${spot}. What happened there, and why?`);
      const e = d.ex[0], a = e.a.split('/').join(''), z = e.z.split('/').join(''); let n = 0; for (let i = 0; i < a.length; i++) if (a[i] !== z[i]) n++; return fit('e1', `${cap(many(n, 'cell'))} changed in this pair. What do they have in common?`);
    },
    decided(it) { const q = reading(it); return q && q.rule && /^e\d/.test(q.at) ? fit(q.at, `“${q.rule}” breaks in this pair.`, 'The first reading that comes to mind breaks in this pair.') : null; }
  };
  const HOLD = [['mirror', 'Swap left and right in the first picture'], ['flip', 'Swap top and bottom in the first picture'], ['half', 'Give the first picture half a turn'], ['turn', 'Give the first picture a quarter turn']];
  H.twoways = {
    ask: 'fits', kind: 'It has to fit the pair on top, and still end differently below.', kinds: { settle: 'Look for the picture where the two ways have to part.' },
    where(it) {
      const d = it.data, pic = e => G.parse(e.before, e.lamp), text = (c, e) => G.text(G.run(c, pic(e)));
      if (d.mine) {
        const same = (c, e) => text([[c]], e) === G.text(pic(e)), h = HOLD.find(([c]) => same(c, d.ex) && !same(c, d.opts[it.answer]));
        if (h) return fit('ex', `${h[1]}: it looks the same. Where wouldn’t it?`);
        const [a, b] = [d.his, d.mine], x = a.length === b.length ? a.map((c, i) => TR.same(c, b[i]) ? -1 : i).filter(i => i >= 0) : [], n = c => G.tell([c]);
        if (!d.third && x.length === 1) return fit('ex', `Only one step is different: “${n(a[x[0]])}” or “${n(b[x[0]])}”.`, 'Only one step is different. Watch what it does here.');
        if (!d.third && a.length > 1) return fit('ex', `One way starts with “${n(a[0])}”, the other with “${n(b[0])}”.`, 'The ways start with different steps. Watch what they do here.');
        return fit('ex', a.concat(b, d.third || []).every(c => /^(gone|toprow|leftcol|away|burn)/.test(c[0])) ? 'Each way takes something away. Here all of them take the same pieces.' : 'Here all the ways end the same. What in this picture makes that happen?');
      }
      const a = quick(it), name = cap(G.tell(a)); if (text(a, d.ex) === text(d.his, d.ex)) return fit('his', `“${name}” fits the pair, too. But it ends just like this.`, `“${name}” fits, too, but ends just like this.`, 'The first other way fits the pair, too. But it ends just like this.');
      return fit('ex', `“${name}”? Try it on this pair first.`, 'Try your cards on this pair first. Every cell has to come out right.');
    },
    decided: () => null      // two pictures side by side decide it here, never one thing alone
  };

  /** The first thing to tap on the way to this move. */
  function tapFor(it, a) {
    const P = TR.places.last, w0 = P.start(it), ids = w => [...P.plate(it, w, { w: 336, h: 260 }).matchAll(/data-do="([^"]+)"/g)].map(m => m[1]), one = ids(w0);
    for (const x of one) if (P.tap(it, w0, x).pick === a) return x;
    for (const x of one) { const w = P.tap(it, w0, x); if (w.pick !== null) for (const y of ids(w)) if (P.tap(it, w, y).pick === a) return x; }
    return 'board';
  }
  H.last = {
    ask: 'fits', kind: 'After your move, play the Rival as well as you can.',
    where(it) {
      const s = stop(it).say, one = s.split('. ')[0].replace(/\.$/, '');
      return fit(tapFor(it, quick(it)), /^You took/.test(s) ? 'Careful here. That takes the last one, and the last one loses.' : `Careful here. After that ${low(s)}`, `Careful here. After that ${low(one)}.`, 'Careful here. What does the Rival do after that?');
    },
    decided: () => null      // the board is the only thing on the plate
  };

  H.moving = {
    ask: 'fits', kind: 'Does your idea hold in every row, also in the last ones?', kinds: { else: 'Could something else explain these rows as well?' },
    where(it, w) {
      const X = TR.places.moving.M, d = it.data, T = X.table(d, w.c), all = T.s.length, from = Math.max(0, all - X.ROWS), v = X.breaks(d, T); if (v >= Math.max(from, d.s.length)) return fit('r' + v, 'Up to here one thing explained every row. Here it didn’t.');
      const by = JSON.stringify(d.b && v >= 0 ? d.b : d.a), at = 'r' + (all - 1);
      if (d.cue && /cue|hat/.test(by)) return fit(at, { eyes: 'Look where his eyes went and where the stone was, row by row.', hat: 'Look at the hat in each row, and what the stone did.', chip: 'Look where the cracked cup stood and where the stone was, row by row.' }[d.cue]);
      return fit(at, /look/.test(by) ? 'Look at the ring in one row and at the stone in the next.' : /if/.test(by) ? 'Found or missed? Look what the stone did after the one and after the other.' : /back|pair|song|home/.test(by) ? 'Follow only the stones. After how many rows does the same thing come again?' : 'Follow only the stones. How do they get from one row to the next?');
    },
    decided(it, w) {
      const X = TR.places.moving.M, d = it.data, T = X.table(d, w.c), v = X.breaks(d, T), from = Math.max(0, T.s.length - X.ROWS); if (v < from) return null;
      const h = X.say(d, d.a)[0]; return T.plan[v] !== undefined ? fit('r' + v, `Only this row was odd. After it “${h}” held again.`, 'Only this row was odd. After it the old habit held again.') : fit('r' + v, `“${h}” breaks in this row.`);
    }
  };

  /* ---------- the lock: which answer on the rack says the most ---------- */
  const apart = (a, b) => a.filter((v, i) => v !== b[i]).length;
  H.code = {
    ask: 'fits', kind: 'Hold your key against every answer the lock gave.', kinds: { settle: 'Which key would get another answer for each idea you have?' },
    where(it) {
      const d = it.data, R = d.rows, n = d.n, idx = range(R.length), pairs = idx.flatMap(i => idx.slice(i + 1).map(j => [i, j])), at = i => 'r' + i, key = i => 'key ' + (i + 1), flat = i => R[i].k.every(v => v === R[i].k[0]);
      if (d.heap) { const [i, j] = pairs.sort((x, y) => apart(R[x[0]].k, R[x[1]].k) - apart(R[y[0]].k, R[y[1]].k))[0], x = apart(R[i].k, R[j].k); return fit(at(j), `It differs from ${key(i)} in ${many(x, 'tooth', 'teeth')}. So their tags are at most ${num(x)} apart.`); }
      if (d.note) return fit(at(1), 'This key was still possible after key 1. What did key 1 get, then?');
      if (d.liar !== null) { const s = stop(it), i = s && /^r\d/.test(s.at) ? Math.min(+s.at.slice(1), R.length - 1) : 0; return fit(at(i), 'Say this answer is the lie. Do all the others fit together then?'); }
      if (d.lock === 'steps') { const i = idx.find(flat); return i !== undefined && R[i].k[0] === 1 ? fit(at(i), `All its teeth are at 1, and that is ${R[i].a} steps too low in all.`) : fit(at(0), `It is ${many(R[0].a, 'step')} off in all. No tooth alone can be more than ${num(d.h - 1)} off.`); }
      if (d.lock === 'high') { const i = idx.filter(flat).sort((x, y) => Math.abs(R[x].a - n / 2) - Math.abs(R[y].a - n / 2))[0]; return i !== undefined ? fit(at(i), `This key is ${R[i].k[0]} all along, and ${num(R[i].a)} of its teeth ${R[i].a === 1 ? 'is' : 'are'} too high.`) : fit(at(0), `${cap(many(R[0].a, 'tooth', 'teeth'))} of this key ${R[0].a === 1 ? 'is' : 'are'} too high. What about the others?`); }
      if (d.fact === 'mirror') { const i = idx.find(i => R[i].k[0] !== R[i].k[n - 1]); if (i !== undefined) return fit(at(i), `This key ends in ${R[i].k[0]} and ${R[i].k[n - 1]}. At most one of them can be right.`); }
      if (d.fact === 'uses') { const i = idx.find(i => new Set(R[i].k).size < d.h); if (i !== undefined) return fit(at(i), `The right key has every height in it. This one has no ${range(d.h).map(v => v + 1).find(v => !R[i].k.includes(v))}.`); }
      const one = pairs.find(([i, j]) => apart(R[i].k, R[j].k) === 1 && R[i].a !== R[j].a); if (one) return fit(at(one[1]), `This key and ${key(one[0])} differ in only one tooth. Compare their answers.`);
      const f = idx.find(i => flat(i) && R[i].a > 0); if (f !== undefined) return fit(at(f), `This key is ${R[f].k[0]} all along. So how many ${R[f].k[0]}s are in the right one?`);
      const few = idx.find(i => R[i].a === Math.min(...R.map(r => r.a))); if (d.h === 2) return fit(at(few), `${R[few].a ? `Only ${many(R[few].a, 'tooth', 'teeth')} of this key ${R[few].a === 1 ? 'is' : 'are'} right` : 'No tooth of this key is right'}. How many are wrong?`);
      const sum = pairs.find(([i, j]) => apart(R[i].k, R[j].k) === n && R[i].a + R[j].a === n); if (sum) return fit(at(sum[1]), `This key and ${key(sum[0])} share no tooth. Add up their answers.`);
      const zero = idx.find(i => R[i].a === 0); if (zero !== undefined) return fit(at(zero), 'Not one tooth here is right. Which heights are left for the first place?');
      const best = idx.slice().sort((x, y) => Math.max(R[y].a, n - R[y].a) - Math.max(R[x].a, n - R[x].a))[0]; return fit(at(best), `${cap(num(R[best].a))} of ${num(n)} teeth ${R[best].a === 1 ? 'is' : 'are'} right here. Which could ${R[best].a === 1 ? 'it' : 'they'} be?`);
    },
    decided(it, w) {
      const s = it.trap && it.trap.move === 'fits' && stop(it, w), m = s && /would get (\S+), not (\S+)\./.exec(s.say); return m && /^r\d/.test(s.at) ? fit(s.at, `“${quick(it).join(' ')}” breaks here: this key would get ${m[1]}, not ${m[2]}.`) : null;
    }
  };


  /* ---------- people who say something ---------- */
  /** Who lies, by this answer. */
  const lies = (it, a) => { const l = it.data.people.filter((p, i) => a[i] === 'L').map(p => p.name); return !l.length ? 'Nobody lies' : l.length === a.length ? 'They all lie' : `Only ${list(l)} ${l.length > 1 ? 'lie' : 'lies'}`; };
  H.truth = {
    ask: 'fits', kind: 'Take one sentence as true. Can all the others be said then?',
    /** The shortest way in: the fewest sentences from which something follows for somebody. */
    where(it) {
      const d = it.data, name = i => d.people[i].name, own = d.says.findIndex(s => s.t === 'look'); if (own >= 0) return fit('p' + own, `Look at the picture. Is it true what ${name(own)} says?`);
      const by = K.path(d, K.solve(d))[0], who = by ? by.by.filter(i => i !== 'sign') : [], sign = by && by.by.includes('sign'); if (!by) return fit('p0', `Say ${name(0)} never lies, and follow it through every sentence. Then try the other way.`);
      if (!who.length) return fit('p' + by.p, `The sign is true. What does it say about ${name(by.p)}?`);
      if (who.length === 1) return sign ? fit('p' + who[0], `Hold ${name(who[0])}’s sentence against the sign. That settles something already.`) : fit('p' + who[0], `Start with ${name(who[0])}. Can this be said by a liar? And by somebody who never lies?`);
      if (who.length === 2) return fit('p' + who[0], `Take what ${name(who[0])} and ${name(who[1])} say together. That settles something already.`);
      return fit('p' + who[0], `Say ${name(who[0])} never lies, and follow it through every sentence. Then try the other way.`);
    },
    decided(it) { const s = stop(it), a = quick(it); if (!s || !/^p\d/.test(s.at)) return null; const n = it.data.people[+s.at.slice(1)].name; return fit(s.at, `“${lies(it, a)}” breaks at ${n}’s sentence.`); }
  };

  /** How many different places a person can have in these lines. */
  const spots = (lines, p) => new Set(lines.map(x => x.at[p])).size;
  H.lineup = {
    ask: 'fits', kind: 'When the line stands, read every sentence once more.',
    where(it) {
      const d = it.data, n = d.people.length, ids = L.parts(d), says = i => L.clue(d, i), name = p => d.people[p].name, at = i => i === 'sign' ? 'sign' : 's' + i, base = L.perms(n).filter(x => !d.old || d.old.length < 2 || d.old.every(q => q.every((p, i) => !i || x.at[q[i - 1]] < x.at[p])));
      const who = i => i === 'sign' ? 'the sign' : says(i).by === null ? (d.says.filter(x => x.by === null).length < 2 ? 'the photo' : `the ${['first', 'second', 'third', 'fourth', 'fifth', 'sixth'][d.says.slice(0, i).filter(x => x.by === null).length]} photo`) : name(says(i).by) + '’s sentence';
      if (d.wrong) {
        for (const i of ids) for (const j of ids) if (i !== 'sign' && j !== 'sign' && i < j && L.clash(d, says(i), says(j))) return fit(at(j), `This one and ${who(i)} can’t both be true.`);
        const s = stop(it); return fit(s && /^s\d/.test(s.at) ? s.at : at(ids[ids.length - 1]), 'Say this one is false. Can all the others be true together?');
      }
      const plain = i => ['first', 'last', 'front', 'back', 'lamp'].includes(says(i).t), start = ids.some(i => !plain(i)) ? ids.filter(i => !plain(i)) : ids;      // “Bo is first” needs no hint
      let best = null; for (const i of start) { const l = base.filter(x => L.val(d, says(i), x.at)); for (let p = 0; p < n; p++) { const k = spots(l, p); if (!best || k < best.k) best = { i, p, k }; } }
      if (best.k <= n - 2) return fit(at(best.i), best.k === 1 ? `This one leaves only one place for ${name(best.p)}. Which?` : `This one leaves ${name(best.p)} only ${num(best.k)} of ${num(n)} places. Which ones?`);
      let two = null; for (const i of start) for (const j of ids) if (String(i) !== String(j)) { const l = base.filter(x => L.val(d, says(i), x.at) && L.val(d, says(j), x.at)); for (let p = 0; p < n; p++) { const k = spots(l, p); if (!two || k < two.k) two = { i, j, p, k }; } }
      return two && two.k <= n - 2 ? fit(at(two.i === 'sign' ? two.j : two.i), `With ${who(two.i === 'sign' ? two.i : two.j)}, this leaves ${name(two.p)} only ${two.k === 1 ? 'one place' : num(two.k) + ' places'}.`) : fit(at(best.i), `Begin with this one. ${cap(name(best.p))} can’t stand just anywhere then.`);
    },
    decided(it) { const s = stop(it), d = it.data; if (!s || !/^s\d/.test(s.at) || d.wrong) return null; const l = quick(it); return Array.isArray(l) ? fit(s.at, `“${list(l.map(p => d.people[p].name))}” breaks at this sentence.`, 'The first line that comes to mind breaks at this sentence.') : null; }
  };
  H.who = {
    ask: 'fits', kind: 'With the table full, read every sentence once more.',
    where(it) {
      const d = it.data, all = W.space(d), n = d.people.length, two = d.kinds.length > 1; let best = null; const plain = c => c.t === 'has' || c.t === 'at', some = d.clues.some(c => !plain(c) && all.some(T => !W.val(d, c, T)));      // “Bo has the egg” needs no hint
      d.clues.forEach((c, i) => { if (some && plain(c)) return; const l = all.filter(T => W.val(d, c, T)); if (l.length === all.length) return; let g = null; d.kinds.forEach((k, q) => { for (let p = 0; p < n; p++) { const x = new Set(l.map(T => T[q][p])).size, m = new Set(all.map(T => T[q][p])).size; if (!g || x / m < g.x / g.m) g = { x, m, p, q }; } }); if (!best || g.x / g.m < best.g.x / best.g.m || g.x / g.m === best.g.x / best.g.m && l.length < best.l) best = { i, g, l: l.length }; });
      const { i, g } = best; if (g.m - g.x > 1 || g.x < g.m && g.m < 4) return fit('c' + i, `This one leaves ${d.people[g.p].name} only ${num(g.x)} of ${num(g.m)}${two ? ` in the ${W.kinds[d.kinds[g.q].id].label} row` : ''}. Which?`);
      return fit('c' + i, best.l * 2 < all.length ? `Begin here. This one alone takes away more than half of all the tables.` : `Begin here. It takes something away from ${d.people[g.p].name}. What is left?`);
    },
    decided(it) { const s = stop(it); if (!s || !/^c\d/.test(s.at)) return null; const m = /^In your table, (.+)\.$/.exec(s.say); return fit(s.at, m && `“${cap(m[1])}” breaks at this sentence.`, 'The first table that comes to mind breaks at this sentence.'); }
  };

  const SEES = { shape: ['the shape', 'shapes'], fill: ['the filling', 'fillings'], num: ['the number', 'numbers'], top: ['the top half', 'top halves'], bottom: ['the bottom half', 'bottom halves'] };
  H.knows = {
    ask: 'fits', kind: 'Take one card. Could each of them say that, with this card?',
    where(it) {
      const d = it.data, G = N.groups(d), name = i => d.people[i].name, all = d.cards.length, quiet = d.talk.some(s => s.t === 'hush' || s.t === 'mute') || it.law && it.law.id === 'silence';
      if (!d.voices && !quiet) {
        const sets = N.play(d, d.ask === 'late' ? d.miss : null, false, G), k = d.talk.findIndex((s, i) => s.t !== 'cat' && N.pop(sets[i]) > N.pop(sets[i + 1])), s = d.talk[k];
        if (k >= 0 && k === d.talk.findIndex(x => x.t !== 'cat' && x.t !== 'in' && x.t !== 'out')) { const out = N.pop(sets[k]) - N.pop(sets[k + 1]); return fit('s' + k, s.t === 'yes' && SEES[d.people[s.by].sees] ? `${name(s.by)} sees only ${SEES[d.people[s.by].sees][0]}, and it was enough. When is it enough?` : `This sentence takes ${out === 1 ? 'one card' : num(out) + ' cards'} off the table. Which ${out === 1 ? 'one' : 'ones'}?`); }
      }
      const p = d.people.findIndex(x => SEES[x.sees]), n = range(all).filter(c => N.pop(G[p][c]) === 1).length, x = SEES[d.people[p].sees], i = d.talk.findIndex(s => s.by === p), at = i >= 0 ? 's' + i : 'table';
      return fit(at, `${name(p)} sees only ${x[0]}. ${n ? `${cap(many(n, 'card'))} would be enough for that` : 'No card is enough for that at first'}. Which${n ? '' : ' could it be'}?`, `${name(p)} sees only ${x[0]}. ${cap(many(n, 'card'))} ${n === 1 ? 'stands' : 'stand'} alone in that.`);
    },
    decided(it) { const s = stop(it), a = quick(it); return s && /^s\d/.test(s.at) && a !== null ? fit(s.at, `“${cap(N.card(it.data, a, true))}” breaks at this sentence.`) : null; }
  };

  /* ---------- is it settled? ---------- */
  H.enough = {
    ask: 'else', kind: 'Try to build a second answer that fits everything you see.',
    where(it) {
      const d = it.data, can = E.can(d), v = d.voice, name = i => d.set === 'snow' ? 'house ' + d.opts[i] : d.set === 'times' || d.set === 'order' ? 'the ' + d.opts[i] + ' bus' : d.set === 'ship' ? 'the ' + d.opts[i] : d.opts[i], at = d.set === 'order' ? 'notes' : 'scene', s = stop(it), a = quick(it);
      if (d.form === 'who' && s && /^t\d/.test(String(a)) && !(a.slice(1) in can)) return fit(at, `“${cap(name(+a.slice(1)))}”? ${s.say.split('. ')[0].replace(/\.$/, '')}.`, `“${cap(name(+a.slice(1)))}”? Look again. Something here speaks against that.`);
      const real = String(it.answer), others = range(d.opts.length).filter(i => i !== v && 't' + i !== real), o = others.find(i => i in can) !== undefined ? others.find(i => i in can) : others[0];
      return fit(at, `The Voice says ${name(v)}. Try ${name(o)}, too: does anything here speak against it?`, `Try ${name(o)}, too. Does anything here speak against it?`);
    },
    decided: () => null      // one picture is all there is on the plate
  };

  /* ---------- what broke? ---------- */
  H.fault = {
    ask: 'fits', kind: 'Break it in your head. Does every end look as it does here?', kinds: { settle: 'Think of both stories. Where would they look different?' },
    where(it) {
      const d = it.data, P = TR.places.fault, a = quick(it), s = stop(it);
      if (d.ask === 'look' || !s || /^In both|both stories/.test(s.say)) { const i = Math.max(d.seen.indexOf(1), d.seen.indexOf(0) >= 0 && !d.seen.includes(1) ? d.seen.indexOf(0) : -1); return fit('w' + i, 'This one you know already. What does it tell you about the lines to it?'); }
      const l = a.map(x => +x.slice(1) + 1), one = s.say.split('. '), name = d.net === 'days' ? `It began with ${l[0]}` : l.length === 1 ? `${l[0]} alone` : list(l); return fit(s.at, `“${cap(name)}”? ${s.say}`, `“${cap(name)}”? ${one[0].replace(/\.$/, '')}.`, `“${cap(name)}”? That doesn’t fit here.`);
    },
    decided(it) { const d = it.data, s = stop(it), a = quick(it); if (d.ask === 'look' || !s || !a) return null; const l = a.map(x => +x.slice(1) + 1); return fit(s.at, `“${d.net === 'days' ? `It began with ${l[0]}` : l.length === 1 ? `${l[0]} alone` : list(l)}” breaks here.`); }
  };


  /* ---------- plans: the way that comes to mind, and the step where it goes wrong ---------- */
  H.barter = {
    ask: 'else', kind: 'The first way you see works, perhaps. Is there a better one?',
    where(it) {
      const d = it.data, a = quick(it), s = stop(it), B = TR.places.barter, L = i => 'ABCDEFGHIJ'[i], sum = l => TR.sum(l);
      if (d.goal === 'ring') { const n = d.stalls.map((_, i) => range(d.stalls.length).filter(j => j !== i && B.likes(d, j, B.gives(d, i))).length), i = n.indexOf(Math.min(...n)); return fit('s' + i, n[i] ? `${n[i] === 1 ? 'Only one person wants' : `Only ${num(n[i])} people want`} what ${L(i)} has. Who${n[i] === 1 ? ' is it' : ' are they'}?` : `Nobody wants what ${L(i)} has. So who is left for a circle?`); }
      if (d.goal === 'bag') { const k = a[0], x = d.stalls[k]; return fit('s' + k, `Count here: ${num(sum(x.i))} in, ${num(sum(x.o))} out. And at the other stalls?`); }
      const thing = B.THING[d.kinds[d.wish]], left = s && /^s\d/.test(s.at) && !/^No .* yet/.test(s.say);
      if (!left) { const i = d.stalls.findIndex(x => sum(x.o) > sum(x.i)); return i < 0 ? fit('cart', `It isn’t enough yet. Which stall gives you more than it takes?`) : fit('s' + i, `You have too little. Here ${num(sum(d.stalls[i].i))} ${sum(d.stalls[i].i) === 1 ? 'goes' : 'go'} in and ${num(sum(d.stalls[i].o))} ${sum(d.stalls[i].o) === 1 ? 'comes' : 'come'} out.`); }
      const n = d.goal === 'most' ? d.best : d.need || 1, what = d.goal === 'most' || n > 1 ? `${num(n)} ${n === 1 ? thing[0] : thing[1]}` : `the ${thing[0]}`, first = /first swap|after the swap at/.test(s.say) && a[0] === +s.at.slice(1) && !/(second|third|fourth|fifth|sixth) swap/.test(s.say);
      return fit(s.at, first ? `Start here, and ${what} ${n > 1 ? 'are' : 'is'} out of reach.` : `The way that comes to mind goes wrong here: ${what} ${n > 1 ? 'are' : 'is'} out of reach.`, 'The way that comes to mind goes wrong here. What else could you do?');
    },
    decided: () => null
  };
  H.routes = {
    ask: 'else', kind: 'Look for a second way before you pay for the first one.',
    where(it) {
      const d = it.data, a = quick(it), R = TR.places.routes, s = stop(it), k = R.fork(d, a), next = a[k + 1], ton = /^(\d+) tons?/.exec(s.say), cost = /^(\d+)\./.exec(s.say);
      if (next === undefined || next === d.goal) return fit(s.at, `The way that comes to mind goes from here to the flag. Another ${ton ? 'carries more' : 'costs less'}.`);
      return fit('s' + next, ton ? `The way that comes to mind goes over here and carries ${ton[1]} tons. Another carries more.` : cost && `The way that comes to mind goes over here and costs ${cost[1]}. Another costs less.`, 'The way that comes to mind goes over here. There is a better one.');
    },
    decided: () => null
  };
  const THEN = { stuck: 'it is stuck', bar: 'it bars another one’s way', brake: 'neither box can stop the other', slides: 'it never gets to its place', few: 'both boxes can only reach one place', shut: 'you are on the wrong side', door: 'the door can’t be held open', pair: 'the two can’t both get home', end: 'no way leads on' };
  H.crates = {
    ask: 'fits', kind: 'Where will you stand after the push? Where will every box be?',
    where(it) {
      const C = TR.places.crates, a = quick(it), s = stop(it), key = Object.keys(C.SAY).find(k => C.SAY[k]() === s.say) || 'end', [i, way, far] = a[a.length - 1], go = ['to the right', 'down', 'to the left', 'up'][way] + (far > 1 ? ` ${num(far)} fields` : '');
      return fit('b' + i, `Push this one ${go} ${a.length > 1 ? 'too early' : 'first'}, and ${THEN[key]}.`, `Look what is left after this one goes ${C.WAY[way]}.`);
    },
    decided: () => null
  };

  /* ---------- how sure? ---------- */
  /** What stands under each of the four, in words. */
  const clues = (it, p) => { const t = p.words(it, p.start(it)), m = [...t.matchAll(/Number (\d): ([^]*?)\.(?= Number| You|$|\s*$)/g)]; return m.map(x => x[2]); };
  H.evidence = {
    ask: 'else', kind: 'Could it be another one just as well? Compare all four.',
    where(it) {
      const d = it.data, p = TR.places.evidence, a = quick(it), i = a === null ? [0, 1, 2, 3].find(k => k !== it.answer) : a, x = d.four[i], n = i + 1, at = 'h' + i, t = clues(it, p)[i] || '';
      if (d.c === 'look') return fit(at, x.l ? `${cap(many(x.l, 'look'))} here today, and nothing found. What does that leave?` : 'Nobody has looked here today. But how often was it here before?');
      if (d.c === 'again') { const k = x.t.length - new Set(x.t).size; return fit(at, `${cap(many(x.t.length, 'taxi', 'taxis'))} here. ${k ? `${cap(num(k))} of them had been met before` : 'None of them had been met before'}.`); }
      if (d.c === 'say') { const k = x.s.filter(q => q[2]).length || x.s.length, all = TR.sum(x.s.map(q => q[1])); return fit(at, `${cap(many(all, 'voice'))} in number ${n}. How many of them saw it with their own eyes?`); }
      if (d.c === 'next') { let k = 0; for (let j = 1; j < x.t.length; j++) if (x.t[j] === x.t[j - 1]) k++; return fit(at, `Go from bead to bead. The same kind follows ${k === 0 ? 'never' : k === 1 ? 'once' : k === 2 ? 'twice' : num(k) + ' times'} here, in ${many(x.t.length - 1, 'step')}.`); }
      if (d.c === 'gone') return fit(at, `${cap(num(TR.sum(x.n)))} things are gone from this box. Were there that many of each in it?`);
      if (d.c === 'crowd') return fit(at, `${cap(num(x.v.length))} coaches here. In which of them do most of the people sit?`);
      if (d.c === 'road') return fit(at, `${cap(many(x.v.length, 'bridge'))} on this road. On how many days is every single one open?`);
      if (x.pick) return fit(at, 'The seller picked some of these. What do those tell you?');
      if (x.at !== undefined) return fit(at, `Number ${n} looks good. But where was it found, and how common is that there?`);
      if (d.skin === 'wheel') return fit(at, `Number ${n} shows ${TR.sum(x.n)} turns in all. How many do the others show?`);
      const ratio = d.src[0].map((v, k) => x.n[k] ? v / Math.max(...d.src.slice(1).map(q => q[k]), 1e-9) : 99), k = ratio.indexOf(Math.min(...ratio)), part = t.split(', ').filter(Boolean), shown = x.n.map((v, j) => v ? j : -1).filter(j => j >= 0).indexOf(k), say = part[shown];
      return ratio[k] < 1 && say ? fit(at, `Number ${n} has ${say}. Look on top: where is that more common?`) : ratio[k] === 1 && say ? fit(at, `Number ${n} has ${say}. Look on top: how much does that say?`) : fit(at, `Everything number ${n} has fits. Does another one fit even better?`);
    },
    decided: () => null      // four things are weighed against each other, no single one decides
  };

  /* ---------- can it get there? ---------- */
  const SYS = {
    seats: (d, s, g) => { const n = s.filter((x, i) => x !== d.goal[i]).length; return `${n === 2 ? 'Only two' : cap(num(n))} people sit wrong here. ${n === 2 ? 'Can one swap put both right?' : 'Where can each of them go?'}`; },
    cups: (d, s) => { const n = s.filter(x => !x).length; return `${cap(many(n, 'cup'))} ${n === 1 ? 'is' : 'are'} upside down here. And one move turns ${num(d.k)}.`; },
    board: (d, s, g, name) => { const n = g.moves(d, s).length; return `${cap(name)} has ${num(n)} ${n === 1 ? 'field' : 'fields'} to go to. And from there?`; },
    drops: (d, s) => { const n = s.filter(x => x[1]).length; return `${cap(many(n, 'dark drop'))} here. Which kind of move takes dark ones away?`; },
    dials: (d, s) => { const n = s.filter(Boolean).length; return `${cap(many(n, 'hand'))} ${n === 1 ? 'is' : 'are'} off here. And a move always turns two.`; },
    bowls: (d, s) => { const n = TR.sum(s.map(x => x.length)); return `${cap(num(n))} beads in ${num(d.n)} bowls. How many would each bowl get?`; },
    meet: (d, s) => { const c = [0, 1, 2].map(k => s.filter(x => x === k).length).sort((a, b) => b - a); return `${c[0] > c[1] + c[2] ? 'Most here are alike' : cap(num(c[0])) + ' here are alike'}. ${c[1] + c[2] === 1 ? 'One is' : cap(num(c[1] + c[2])) + ' are'} different. What does one meeting do?`; },
    panel: (d, s) => { const n = s.filter(x => !x).length; return `${cap(many(n, 'lamp'))} ${n === 1 ? 'is' : 'are'} dark here. And one move switches ${num(d.n)}.`; },
    garden: (d, s) => { const n = s.filter(x => x < Math.max(...s)).length; return `${cap(many(n, 'plant'))} ${n === 1 ? 'is' : 'are'} lower than the tallest here. Who grows along with ${n === 1 ? 'it' : 'them'}?`; },
    tiles: (d, s) => { const c = new Set(s.c), near = f => [f % d.w ? f - 1 : -1, f % d.w < d.w - 1 ? f + 1 : -1, f - d.w, f + d.w].filter(x => c.has(x)).length; return s.c.some(f => near(f) === 1) ? 'One field here has only one free neighbour. Lay that plank first.' : `${cap(num(s.c.length))} fields here. Every plank takes two. Start in a corner.`; }
  };
  SYS.table = SYS.seats;
  H.impossible = {
    ask: 'fits', kind: 'Make a move or two in your head. What do they change?',
    /** The start that looks nearest to the goal, whether it gets there or not. */
    where(it) {
      const d = it.data, g = TR.places.impossible.systems[d.sys], near = d.starts.map(s => g.near(d.d, s)), i = near.indexOf(Math.max(...near)), at = g.form === 'board' ? 'all' : 's' + i, name = g.name ? g.name(i) : `number ${i + 1}`;
      return fit(at, SYS[d.sys](d.d, d.starts[i], g, name));
    },
    decided(it) {
      const d = it.data, g = TR.places.impossible.systems[d.sys], a = quick(it); if (g.form === 'board' || !a) return null; const i = a.m.findIndex((x, k) => x && !d.can[k]); return i < 0 ? null : fit('s' + i, 'This one looks as if it could get there. It never does.');
    }
  };

  /* ---------- everyday life: a sentence for every story ---------- */
  const hand = l => it => { const say = l[it.idea] || TR.cases.hints[it.idea]; return say ? { at: 'text', say } : null; };
  H.objection = {
    ask: 'fits', kind: 'Take each fact as true. Can the Voice still be right then?',
    where: hand({
      friday: 'The Voice looked at one day. But it speaks about the whole week.', planner: 'Better than the others, now. Were the two groups alike to begin with?', laps: 'They ran, and then they won. What if they hadn’t run?', film: '“On average” three stars. Which single votes could be behind that?', beach: 'Every bus to the beach stops here. Which other buses might stop here?',
      cups: 'The Voice counts broken cups. What else would have to be counted?', timetable: 'The question went to people on the bus. Whom did it never reach?', cards: '“The best of the four”, after one evening. What would you want to know?', groups: 'Two averages went up. What does that say about one single student?', oldchairs: 'You see only the old chairs that are still here.',
      nearhome: 'The Voice counts accidents near home. What would it have to compare that with?', payday: '“Every four weeks” and “twelve times a year”: is that the same?', threesay: 'Three people say it. How does each of them know?', winners: 'Only winners were asked. Who wasn’t?', called: 'It fitted once. What about all the other days?',
      speed: 'Faster saves time. How much, depends on something nobody has told you yet.', playground: '“20 on average”. Which different ages could give that?', bank: 'The bank writes the full name. Who else could write it?', ceiling: 'The walls are done, and the ceiling comes next. What happens to the walls then?', track: 'They cross the line side by side. Does that say how far each one ran?',
      boot: 'Two cases stay out this way. Is it the only way to pack?', umbrella: 'Think of the days with the umbrella. What else is different on those days?', floor: 'Follow the brush across the room. Where is the painter when it is done?', fastcar: 'The car is faster. What sets how fast it can go in town?', stars: '“A great café”, says the Voice. Who has said so up to now?',
      cat: 'Sometimes it comes, sometimes not. What could be different on those days?', fasttrain: 'The fast one leaves later. What has to be caught after it?', meter: 'Twice as far. Does every part of the price grow with the way?', eight: 'Eight pieces, not six. What would you have to know about one piece?', bikebus: 'The same driver, the same bike. What was different on the two days?'
    }), decided: () => null
  };
  H.settle = {
    ask: 'settle', kind: 'Imagine both stories. Where would you see something different?',
    where: hand({
      ticket: 'The rule knows two kinds of tickets. What makes the difference between them?', fee: 'Two things were different from Sunday to Monday. Which two?', phone: 'Two things changed in the same week. Which check changes only one of them?', cake: 'Say it was the dog. How does a dog eat cake?', egg: 'In one story the egg is hard, in the other liquid. What does that change?',
      walk: 'Word, door and jacket always come together. Which check splits them?', water: 'Say it is only a guess. How many would still be right?', catfed: 'The cat cries as always. Would that sound different in the two stories?', groupchat: 'In one story nobody has seen it. Which check would show that?', pen: 'Pen and learning always go together. Which check changes only one of them?',
      shower: 'In one story the trouble is in the shower, in the other before it.', bill: 'Both stories end in the same sum. Where do they part before that?', clock: 'Two clocks that don’t agree. Can one of them settle it?', wetstreet: 'Rain and a cleaning car both make the street wet. What does only one reach?', wifi: 'One story says that moving the box changed something. The other says it didn’t.', shoes: 'The rule looks at one side of the shoe only. Which one?'
    }), decided: () => null
  };
  H.bet = {
    ask: 'else', kind: 'Picture it a hundred times. What else could happen?',
    where: hand({
      recipes: 'How many people stand behind each of the two dishes?', schools: 'In which kind of school does one single student change the result more?', weather: 'The two apps weren’t counted over the same number of days. What does that change?', darts: 'Today was a record. What is usual for the two of them?', workshop: 'The first numbers are for all bikes. What is wrong with yours?',
      lamp: 'How often does the lamp go on in one evening, and for whom?', voucher: 'Work out both prices, one step after the other.', suitcases: 'Each bag may have 20. How much may two bags have, then?', twobuses: 'Which bus comes after the long wait, and which after the short one?', shortgame: 'One of them is better. Whom do more points help?',
      pizza: 'A wider pizza is also longer. How much does that make?', queues: 'How often does somebody have to pay in each of the queues?', light: 'One of them forgets more often. But how many others are there?', birthday: 'How many weeks is that, and how many days are left over?', oven: 'There is help with making them. And with baking them?',
      van: 'The doors are at the back. What stands in the way when they open?', updown: 'Take the price and work it out step by step, once for each shop.', trainapp: 'Think of 30 such days. On how many is it late without a message?', stairs: 'Count from the first floor to the last: how many times does one go up?', taxi: 'How many of the yellow ones are taxis, and how many aren’t?',
      league: 'Every game has two players. How many games is that in all?', giftbags: 'How many bags is each of the three kinds enough for?', bikes: 'There are two numbers for each place. What does the second one change?', driving: 'You have never driven a car. Which numbers are about people like you?', lastboat: 'Which of the two buses still reaches the boat?',
      nights: 'After how many nights is it the same as tonight again?', grey: 'Count all the grey mornings of a year. After how many does it rain?', repairshops: 'How many people were asked at each of the two shops?', trousers: 'They get a tenth shorter. But a tenth of what?'
    }), decided: () => null
  };
  const BOX = {
    only: c => { const p = /^Only (.+?) come (.+)!$/.exec(c), m = /^Only (.+?) (?:are|is) (.+)!$/.exec(c); return p ? `Look only at the ones that come ${p[2]}. Are they all ${p[1]}?` : m && `Look only at the ones that are ${m[2]}. Are they all ${m[1]}?`; },
    atleast: (c, d) => { const n = (/(one|two|three|four)/.exec(c) || [])[1]; return d.says.some(s => /^Exactly/.test(s)) && `Look at the card with exactly ${n}. Does the sentence allow that?`; },
    or: c => /never both/.test(c) ? 'One of the two, but not both. Is there a card with both, or with neither?' : 'One of the two is enough. Is there a card with neither?',
    next: () => 'Only the two cards beside the gap matter. What are they like?', oneway: () => 'Read the rule first. Which cards can’t be in the box at all?', facedown: () => 'What could be on the other side of each card? Which would break the sentence?',
    pair: () => 'In every pair, take the card with more figures. What is it like?', most: c => { const m = /^Most (.+?) here/.exec(c); return `Count only the ${m ? m[1] : 'ones it names'}, table by table. When is it more than half?`; },
    before: c => { const m = /right (before|after) (an? .+?) (?:there|is) /i.exec(c); return m && `Go to every place with ${m[2]}. Look only at the card ${m[1]} it.`; }, usual: () => 'First find the tables where the average is right. Then look at those again.', chain: () => 'First find the tables where the first sentence is true. Forget the others.',
    unless: c => { const m = /unless they are (.+)!$/.exec(c); return `The sentence says nothing about ${/s$/.test(m[1]) ? m[1] : `the ${m[1]} ones`}. Look only at the others.`; }, halves: () => 'If one half is wrong, all of it is wrong. Try both halves.', either: () => 'One true half is enough. Is there a table where both are wrong?',
    twins: c => { const m = /the same (\w+) always have the same (\w+)/.exec(c); return m && `Find two cards with the same ${m[1]}. Do they have the same ${m[2]}, too?`; }, each: c => /^There is/.test(c) ? 'One such shape is enough. Take the shapes one by one, table by table.' : 'Take the shapes one by one, table by table. What does each one need?'
  };
  H.box = {
    ask: 'fits', kind: 'Hold every card against the whole sentence, word by word.',
    where(it) {
      const d = it.data, c = d.claim, f = BOX[it.idea], own = f && f(c, d); if (own) return fit(d.table && it.idea === 'next' ? 'table' : 'claim', own);
      const m = d.says.map(s => (/The claim is only about (.+?)\.$/.exec(s) || [])[1]).find(Boolean) || (/^(?:All|None of the) (.+?) (?:are|come|is)\b/.exec(c) || [])[1], both = /^No card is both (.+) and (.+)!$/.exec(c);
      return both ? fit('claim', `A card that is only ${both[1]} or only ${both[2]} doesn’t matter. Which are both?`) : m ? fit('claim', `The sentence speaks only about ${m}. Which of the four are that?`) : fit('claim', 'Think of a card that breaks this sentence. What would it have to look like?');
    },
    decided: () => null
  };
  /* A fixed puzzle ("_…") may have no quick answer to start a hint from: then there is nothing to point at, and the line keeps the puzzle's own question. */
  for (const h of Object.values(H)) for (const f of ['where', 'decided']) { const own = h[f]; if (typeof own === 'function') h[f] = (item, work) => { try { return own.call(h, item, work); } catch (e) { if (item.idea[0] !== '_') throw e; return null; } }; }
})();
