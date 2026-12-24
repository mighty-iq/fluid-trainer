/* What leaves the device when somebody shares their results, and what a player can say so far (docs/dev/CONTRACTS-LOOP.md §7, docs/dev/CONTRACTS.md §13).
     TR.pool.make(S, rows, events, { ai })   the file as text, one thing a line, or '' if nothing has been played. ai: true or false, "Did an AI or somebody else help you?"
     TR.pool.read(text)                      what is in such a file, or null
     TR.pool.mine(S)                         finished sentences for the tab You
   In the file: a code that is used nowhere else, the version, the number of rounds, the week counted from the start, and counts. Never the id of the player, a date or a time, a word the player typed, an answer, or anything about the device.
     draw       { version, band, level, kinds: { kind: { side, byHand, practised: [before the first six, before the second six, now], before, after } } }
                before, after: { right, shown, few: [right, shown], many: [right, shown], rounds: [first, last], marks: "3+ 7- 12o" }: number in the band, + right, - wrong, o "I can’t tell"
     visitors   in the order they came: { id, round, right, of, played, knew, stopped, quick: { question: [quick answers, chances] } }
     types      type → level → [first tries, right, how many were expected]. Without rematches and without puzzles that hide a law
     questions  { stage, yours, untaught: [shown, quick answers], silent: [chances, misses, quick answers] }
     traps      type.idea → [shown to players before the lesson, quick answers]
     tests      own tests: how good they were on average, the first ten and the last ten · claims: false claims, [shown, let through], the first ten and the last ten
     newKinds   of the first two tries without help in the first six kinds met and in the last six: [right, of]
     lines      law → { places, named, where: [asked, right, pictures shown], before: [first tries, right], after }: puzzles with this law, before and after it got its name
   When days or rounds were moved with the test tools, the file says "moved": true and has no draw and no visitors: they are about time. So do saves from before the draw, for the draw. */
(function () {
  'use strict';
  const TR = globalThis.TR, P = () => TR.params, M = TR.measure, Q = TR.moves, X = TR.pool = {}, FORMAT = 'tr-results', VERSION = 1;
  const SETS = 3, moved = S => !!(S.dayShift || S.skipped), sum = l => TR.sum(l), kindOf = id => { const t = TR.type(id); return t && t.kind; }, guests = S => Object.entries(S.visitors.done).filter(([, v]) => !v.test).sort((a, b) => a[1].round - b[1].round);
  const tried = r => r.first === true || r.first === false, ideaOf = r => String(r.recipe).split('~')[2] || '';

  /* ---------- the draw ---------- */
  /** The puzzle a mark belongs to, or undefined when this build doesn't have it. */
  const puzzle = (S, kind, n) => { const k = TR.sealed && TR.sealed.kinds && TR.sealed.kinds[kind], b = k && k.bands[S.sealed.band]; return b && b[n]; };
  const part = (S, kind, name) => (S.sealed.done[kind] || []).filter(z => z.part === name);
  function side(S, kind, name) {
    const l = part(S, kind, name), of = few => { const x = l.filter(z => { const p = puzzle(S, kind, z.n); return p && !!p.few === few; }); return [sum(x.map(z => z.ok)), x.length]; }; if (!l.length) return null;
    return { right: sum(l.map(z => z.ok)), shown: l.length, few: of(true), many: of(false), rounds: [l[0].round, l[l.length - 1].round], marks: l.map(z => z.n + (z.passed ? 'o' : z.ok ? '+' : '-')).join(' ') };
  }
  function draw(S, rows) {
    if (!S.sealed.on || moved(S) || S.sealed.band === null) return null; const kinds = {};
    for (const kind of M.kinds(S, 'early').concat(M.kinds(S, 'late'))) {
      let n = 0; const at = { before: null, after: null }; for (const r of rows) if (kindOf(r.type) === kind) { if (r.role === 'sealed') { if (r.part in at && at[r.part] === null) at[r.part] = n; } else if (r.role === 'practice' && (tried(r) || r.solved)) n++; }
      kinds[kind] = { side: M.side(S, kind), byHand: S.sealed.opened[kind] !== undefined, practised: [at.before, at.after, n], before: side(S, kind, 'before'), after: side(S, kind, 'after') };
    }
    return { version: TR.sealed.version, band: S.sealed.band + 1, level: S.sealed.level, kinds };
  }
  const visitors = (S, rows) => moved(S) ? null : guests(S).map(([id, v]) => {
    const quick = {}; for (const r of rows) if (r.role === 'visitor' && r.type === id && r.trap && r.trap.move) { const q = quick[r.trap.move] = quick[r.trap.move] || [0, 0]; q[1]++; if (r.trap.fell) q[0]++; }
    return { id, round: v.round, right: sum(v.marks), of: v.of, played: v.played, knew: !!v.knew, stopped: !!v.stopped, quick };
  });

  /* ---------- practice ---------- */
  function types(rows) {
    const out = {}; for (const r of rows) {
      if (r.role !== 'practice' || !tried(r) || r.fits || r.rematch || r.law && !r.law.open) continue; const l = (out[r.type] = out[r.type] || {})[r.level] = out[r.type][r.level] || [0, 0, 0]; l[0]++; if (r.first) l[1]++; l[2] = +(l[2] + (r.expected || 0)).toFixed(2);
    } return out;
  }
  /** A first try at a puzzle or a case with a quick answer that belongs to a question. */
  const chance = r => (r.role === 'practice' || r.role === 'case') && !r.rematch && !r.fits && tried(r) && r.trap && r.trap.move;
  function questions(S, rows) {
    const out = {}; for (const m of P().moves.order) {
      const l = rows.filter(r => chance(r) === m), un = l.filter(r => !r.stage), si = l.filter(r => r.stage === 'silent'), s = S.moves[m];
      out[m] = { stage: ['none', 'cued', 'after', 'silent'][s.step], yours: s.own !== null, untaught: [un.length, un.filter(r => r.trap.fell).length], silent: [si.length, si.filter(r => !r.first).length, si.filter(r => r.trap.fell).length] };
    } return out;
  }
  function traps(rows) { const out = {}; for (const r of rows) { const i = ideaOf(r); if (!chance(r) || r.stage || i[0] === '_') continue; const l = out[r.type + '.' + i] = out[r.type + '.' + i] || [0, 0]; l[0]++; if (r.trap.fell) l[1]++; } return out; }
  /** The first ten and the last ten of a list; the last ten only when they are other ones. */
  const ends = (l, f) => ({ first: l.length ? f(l.slice(0, 10)) : null, last: l.length >= 20 ? f(l.slice(-10)) : null });
  const tests = rows => { const l = rows.filter(r => r.role === 'practice' && Array.isArray(r.tests)).flatMap(r => r.tests); return Object.assign({ made: l.length }, ends(l, x => +(sum(x) / x.length).toFixed(2))); };
  /** Claims that were false: was one let through? A wrong tap on a fact doesn't say whether the claim was false: then the puzzle is looked up. */
  function claims(rows) {
    const l = []; for (const r of rows) {
      if (r.type !== 'objection' && r.type !== 'box' || !tried(r) || r.rematch) continue; const stands = r.answer === 'stand'; let wrong = r.first !== stands;      // right: false if a fact was tapped · wrong: false if it was let through
      if (!r.first && !stands) { const it = TR.remake(r.recipe); if (!it) continue; wrong = it.answer !== 'stand'; } if (wrong) l.push(stands ? 1 : 0);
    } return Object.assign({ shown: l.length }, ends(l, x => [x.length, sum(x)]));
  }
  function newKinds(rows) {
    const met = new Map(); for (const r of rows) if (r.role === 'practice' && !r.rematch && tried(r)) { const k = kindOf(r.type); if (k === undefined) continue; if (!met.has(k)) met.set(k, []); if (met.get(k).length < 2) met.get(k).push(r.first ? 1 : 0); }
    const l = [...met.values()].filter(x => x.length === 2), of = x => [sum(x.flat()), 2 * x.length]; return { met: met.size, first: l.length ? of(l.slice(0, 6)) : null, last: l.length >= 12 ? of(l.slice(-6)) : null };
  }
  function lines(S, rows, events) {
    const out = {}; for (const law of Object.keys(S.lines).sort()) {
      const l = S.lines[law], e = events.filter(x => x.law === law), named = e.find(x => x.what === 'line'), w = e.filter(x => x.what === 'where'), a = { before: [0, 0], after: [0, 0] };
      for (const r of rows) if ((r.role === 'practice' || r.role === 'case') && !r.rematch && r.law && r.law.id === law && !r.law.open && tried(r)) { const x = a[l.named && (named ? r.t > named.t : r.round > l.named.round) ? 'after' : 'before']; x[0]++; if (r.first) x[1]++; }
      out[law] = { places: Object.keys(l.found).length + Object.keys(l.stops).filter(k => !l.found[k]).length, named: !!l.named, where: [w.length, w.filter(x => x.right).length, w.filter(x => x.shown).length], before: a.before, after: a.after };
    } return out;
  }

  /* ---------- the file ---------- */
  const flat = v => JSON.stringify(v, null, 1).replace(/\n\s*/g, ' ');
  /** One thing a line, so that somebody can read what they are about to share. */
  const text = o => '{\n' + Object.entries(o).map(([k, v]) => { const list = v && typeof v === 'object' ? k === 'draw' ? v.kinds : v : null, rows = list && Object.keys(list).length ? Array.isArray(list) ? list.map(x => '  ' + flat(x)) : Object.entries(list).map(([a, b]) => `  ${flat(a)}: ${flat(b)}`) : null; if (!rows) return `${flat(k)}: ${flat(v)}`; const [a, z] = Array.isArray(list) ? '[]' : '{}', inner = `${a}\n${rows.join(',\n')}\n${z}`; return `${flat(k)}: ${k === 'draw' ? flat(Object.assign({}, v, { kinds: 0 })).replace(/0 }$/, inner + ' }') : inner}`; }).join(',\n') + '\n}\n';
  X.make = function (S, rows, events, o) {
    rows = (rows || []).slice().sort((a, b) => a.t < b.t ? -1 : a.t > b.t ? 1 : 0); events = (events || []).slice().sort((a, b) => a.t < b.t ? -1 : a.t > b.t ? 1 : 0); if (!S || !S.rounds && !S.puzzles) return '';
    return text({
      format: FORMAT, v: VERSION, code: S.poolCode, app: TR.version, week: Math.max(1, 1 + Math.floor((Date.now() - Date.parse(S.created)) / 6048e5) || 1), rounds: S.rounds, puzzles: S.puzzles, helped: o && typeof o.ai === 'boolean' ? o.ai : null, moved: moved(S),
      draw: draw(S, rows), visitors: visitors(S, rows), types: types(rows), questions: questions(S, rows), traps: traps(rows), tests: tests(rows), claims: claims(rows), newKinds: newKinds(rows), lines: lines(S, rows, events)
    });
  };
  X.read = function (t) { try { const x = JSON.parse(t); return x && x.format === FORMAT && x.v === VERSION ? x : null; } catch (e) { return null; } };

  /* ---------- what a player can say so far ---------- */
  const NUM = ['none', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'], num = n => NUM[n] || String(n), were = n => n > 1 ? 'were' : 'was';
  /** Puzzles nobody trains. "Up" only at the two moments and from the limits in params.up; everything else is too early. */
  function never(S) {
    const d = P().draw, can = l => l.filter(k => M.sees(S, M.typeOf(k))), early = can(M.kinds(S, 'early')), late = can(M.kinds(S, 'late')), of = (list, name) => { const l = list.flatMap(k => part(S, k, name)); return { right: sum(l.map(z => z.ok)), shown: l.length, done: list.length > 0 && l.length >= list.length * d[name] }; };
    const a = of(early, 'before'), b = of(early, 'after'), all = early.concat(late), A = of(all, 'before'), B = of(all, 'after'); if (!a.shown) return [];
    if (!a.done) return [`Never practised: ${a.right} of ${a.shown} right so far. The first ${early.length * d.before} are your start.`];
    if (!b.done) return [`Never practised: ${a.right} of ${a.shown} right at the start. ${B.shown || A.shown > a.shown ? 'The next ones are on their way.' : `The next ones come from round ${d.window[0]} on.`}`];
    const [x, y] = A.done && B.done && late.length ? [A, B] : [a, b], up = y.right - x.right >= (P().up['of_' + x.shown] || Infinity); return [`Never practised: ${x.right} of ${x.shown} before, ${y.right} of ${y.shown} now. ${up ? 'Up, and by more than luck usually gives.' : 'Too early to say.'}`];
  }
  /** Guests: counts only. Every guest is another puzzle, so nobody can say "better" from them. */
  function guest(S) {
    const all = guests(S), size = P().visitors.first_set.length, WHEN = ['at the start', 'after about ten hours', 'after about twenty hours'], sets = Array.from({ length: SETS }, (_, i) => all.slice(i * size, (i + 1) * size).map(x => x[1]).filter(v => !v.knew)), knew = all.filter(x => x[1].knew).length, out = [];
    const say = l => `${sum(l.map(v => sum(v.marks)))} of ${sum(l.map(v => v.of))}`, on = l => l.length > 1 ? 'on kinds you had never seen' : 'on a kind you had never seen', met = sets.filter(l => l.length); if (!all.length) return out;
    if (met.length === 1) out.push(`Guests: ${say(met[0])} right, ${on(met[0])}.`);
    else if (met.length > 1) out.push(`Guests, kinds you had never seen: ${sets.map((l, i) => l.length ? `${say(l)} ${WHEN[i]}` : null).filter(Boolean).join(', ')}. Each was another puzzle, so this says neither better nor worse.`);
    if (knew) out.push(knew > 1 ? `${num(knew)[0].toUpperCase() + num(knew).slice(1)} guests were no strangers to you. They aren’t counted here.` : 'One guest was no stranger to you. It isn’t counted here.'); return out;
  }
  /** The three questions: what the misses say. */
  const question = m => {
    if (!m.stage) return null; const n = `“${m.name}”`, five = P().loop.yours.misses, quick = `Of your last ${num(m.misses.of)} misses, ${num(m.misses.quick)} ${were(m.misses.quick)} the quick answer.`;
    if (m.own !== null) return `${n} is yours. ${m.misses.of ? quick : ''}`.trim(); if (m.stage === 'cued') return `${n} stands beside your puzzles for now.`; if (m.stage === 'after') return `${n} comes after the puzzle now: sometimes you’re asked what decided it.`;
    return m.misses.of >= five ? `${n} has no reminder any more. ${quick}` : `${n} has no reminder any more. Too early to say how it goes.`;
  };
  X.mine = S => S && S.rounds ? never(S).concat(guest(S), Q.mine(S).map(question).filter(Boolean)) : [];
})();
