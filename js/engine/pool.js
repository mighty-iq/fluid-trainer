/* What leaves the device when somebody shares their results, and what a player can say so far (docs/dev/CONTRACTS-LOOP.md §7, docs/dev/CONTRACTS.md §13).
     TR.pool.make(S, rows, events, { ai })   the file as text, one thing a line, or '' if nothing has been played. ai: true or false, "Did an AI or somebody else help you?"
     TR.pool.read(text)                      what is in such a file, or null
     TR.pool.mine(S)                         finished sentences for the tab You
   In the file: a code that is used nowhere else, the version, the number of rounds, the week counted from the start, and counts. Never the id of the player, a date or a time, a word the player typed, an answer, or anything about the device.
     draw       { version, band, level, kinds: { kind: { side, byHand, practised: [before the first six, before the second six, now], before, after } } }
                before, after: { right, shown, open, few: [right, shown], many: [right, shown], rounds: [first, last], marks: "3+ 7- 12o" }: number in the band, + right, - wrong, o "I can’t tell". open: how many of those
                practised: puzzles played in this kind, sent ones and those of a world too
     visitors   in the order they came: { id, round, right, of, played, knew, stopped, quick: { question: [quick answers, chances] } }
     types      type → level → [first tries, right, how many were expected]. Without rematches and without puzzles that hide a law
     questions  { stage, yours, untaught: [shown, quick answers], silent: [chances, misses, quick answers] }
     traps      type.idea → [shown to players before the lesson, quick answers]
     tests      own tests: how good they were on average, the first ten and the last ten · claims: false claims, [shown, let through], the first ten and the last ten
     ideas      of the ideas that are trained, per type, once it has had eight own tries: first tries at an idea met for the first time, and at one met before: { new: [tries, right, how many were expected], known: [the same] }. Without rematches, without puzzles that hide a law, without the partners below
     pieces     ideas that are kept back, by their name: each came once, together with an idea this player knew, at the same height. { level, rounds: [its own, the partner's], new: its mark, known: the partner's, expected: [for it, for the partner], met: how often the partner's idea had come before }
                marks: + right at the first try, - wrong, o help before the first try or skipped, x "My rule fits too" or "Something's wrong"
     stories    the same for everyday stories in a setting that is kept back: { law, rounds, new, known }. The partner tells the same thought in the same form, in a setting that is practised
     newKinds   of the first two tries without help in the first six kinds met and in the last six: [right, of, how many were expected]
     lines      law → { places, named, where: [asked, right, pictures shown], before: [first tries, right], after }: puzzles with this law, before and after it got its name
   When days or rounds were moved with the test tools, the file says "moved": true and has no draw, no visitors, no pieces and no stories: they are about time. So do saves from before the draw, for the draw.
   restored: how often a backup was brought back. When the log holds a sealed puzzle, a visitor or a kept-back idea twice, or a sealed one that the save doesn't know, two devices went their own ways: "mixed": true, and none of the four either. */
(function () {
  'use strict';
  const TR = globalThis.TR, P = () => TR.params, M = TR.measure, Q = TR.moves, X = TR.pool = {}, FORMAT = 'tr-results', VERSION = 1;
  const moved = S => !!(S.dayShift || S.skipped), sum = l => TR.sum(l), kindOf = id => { const t = TR.type(id); return t && t.kind; }, guests = S => Object.entries(S.visitors.done).filter(([, v]) => !v.test).sort((a, b) => a[1].round - b[1].round);
  const tried = r => r.first === true || r.first === false, ideaOf = r => String(r.recipe).split('~')[2] || '';
  /** Has something that is met once been met on two devices? */
  const mixed = (S, rows) => { const l = rows.filter(r => r.role === 'sealed' || r.role === 'visitor').map(r => r.recipe).concat(rows.filter(r => r.role === 'piece' || r.role === 'keptcase').map(r => r.pair)), done = sum(Object.values(S.sealed.done).map(x => x.length)); return new Set(l).size < l.length || rows.filter(r => r.role === 'sealed').length > done; };

  /* ---------- the draw ---------- */
  /** The puzzle a mark belongs to, or undefined when this build doesn't have it. */
  const puzzle = (S, kind, n) => { const k = TR.sealed && TR.sealed.kinds && TR.sealed.kinds[kind], b = k && k.bands[S.sealed.band]; return b && b[n]; };
  const part = (S, kind, name) => (S.sealed.done[kind] || []).filter(z => z.part === name);
  function side(S, kind, name) {
    const l = part(S, kind, name), of = few => { const x = l.filter(z => { const p = puzzle(S, kind, z.n); return p && !!p.few === few; }); return [sum(x.map(z => z.ok)), x.length]; }; if (!l.length) return null;
    return { right: sum(l.map(z => z.ok)), shown: l.length, open: l.filter(z => z.passed).length, few: of(true), many: of(false), rounds: [l[0].round, l[l.length - 1].round], marks: l.map(z => z.n + (z.passed ? 'o' : z.ok ? '+' : '-')).join(' ') };
  }
  function draw(S, rows) {
    if (!S.sealed.on || S.sealed.band === null) return null; const kinds = {};
    for (const kind of M.kinds(S, 'early').concat(M.kinds(S, 'late'))) {
      let n = 0; const at = { before: null, after: null }; for (const r of rows) if (kindOf(r.type) === kind) { if (r.role === 'sealed') { if (r.part in at && at[r.part] === null) at[r.part] = n; } else if (r.role === 'practice' && (tried(r) || r.solved) || ['sent', 'hidden', 'world'].includes(r.role)) n++; }
      kinds[kind] = { side: M.side(S, kind), byHand: S.sealed.opened[kind] !== undefined, practised: [at.before, at.after, n], before: side(S, kind, 'before'), after: side(S, kind, 'after') };
    }
    return { version: TR.sealed.version, band: S.sealed.band + 1, level: S.sealed.level, kinds };
  }
  const visitors = (S, rows) => guests(S).map(([id, v]) => {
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
      out[m] = { stage: ['none', 'cued', 'after', 'silent'][s.step], yours: s.own !== null && !s.bad, untaught: [un.length, un.filter(r => r.trap.fell).length], silent: [si.length, si.filter(r => !r.first).length, si.filter(r => r.trap.fell).length] };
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
  /* ---------- new ideas against known ones ---------- */
  /** The idea of a row; a puzzle of the opening script stands for the idea it shows. */
  const shownIdea = r => { const i = ideaOf(r); return i[0] !== '_' ? i : (TR.scripted(r.type, i.slice(1)) || {}).sister || ''; };
  function ideas(rows) {
    const seen = new Set(), own = {}, out = {}; for (const r of rows) {
      const t = TR.type(r.type), i = t && !t.case && shownIdea(r); if (!i) continue; const key = r.type + '/' + i, known = seen.has(key); seen.add(key);
      if (r.role !== 'practice' || !tried(r)) continue; own[r.type] = (own[r.type] || 0) + 1; if (own[r.type] <= P().held_pieces.after_own_tries || r.fits || r.rematch || r.pair || r.law && !r.law.open) continue;
      const l = (out[r.type] = out[r.type] || { new: [0, 0, 0], known: [0, 0, 0] })[known ? 'known' : 'new']; l[0]++; if (r.first) l[1]++; l[2] = +(l[2] + (r.expected || 0)).toFixed(2);
    } return out;
  }
  const sign = r => r.fits ? 'x' : r.first === true ? '+' : r.first === false ? '-' : 'o';
  /** What was kept back, each with its partner, the nearest one if a pair before this one was given up; one whose partner hasn't come yet isn't in it. After a backup was brought back two halves may stand there that don't belong together, at another height or in the same round: those don't count as a pair. */
  function pairs(rows, kept, partner, more) {
    const out = {}, far = (a, b) => Math.abs(a.round - b.round); for (const a of rows) { const b = a.role === kept && a.pair && rows.filter(r => r.role === partner && r.pair === a.pair && r.level === a.level && far(r, a) >= P().held_pieces.apart).sort((x, y) => far(x, a) - far(y, a))[0]; if (b) out[a.pair] = Object.assign(more(a, b), { rounds: [a.round, b.round], new: sign(a), known: sign(b) }); } return out;
  }
  function newKinds(rows) {
    const met = new Map(); for (const r of rows) if (r.role === 'practice' && !r.rematch && tried(r)) { const k = kindOf(r.type); if (k === undefined) continue; if (!met.has(k)) met.set(k, []); if (met.get(k).length < 2) met.get(k).push([r.first ? 1 : 0, r.expected || 0]); }
    const l = [...met.values()].filter(x => x.length === 2), of = x => [sum(x.flat().map(z => z[0])), 2 * x.length, +sum(x.flat().map(z => z[1])).toFixed(1)]; return { met: met.size, first: l.length ? of(l.slice(0, 6)) : null, last: l.length >= 12 ? of(l.slice(-6)) : null };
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
    const both = !moved(S) && !mixed(S, rows); return text({
      format: FORMAT, v: VERSION, code: S.poolCode, app: TR.version, week: Math.max(1, 1 + Math.floor((Date.now() - Date.parse(S.created)) / 6048e5) || 1), rounds: S.rounds, puzzles: S.puzzles, helped: o && typeof o.ai === 'boolean' ? o.ai : null, moved: moved(S), restored: S.restored || 0, mixed: mixed(S, rows),
      draw: both ? draw(S, rows) : null, visitors: both ? visitors(S, rows) : null, types: types(rows), ideas: ideas(rows), pieces: both ? pairs(rows, 'piece', 'practice', (a, b) => ({ level: a.level, expected: [a.expected, b.expected], met: b.met || 0, guided: !!a.guided })) : null, stories: both ? pairs(rows, 'keptcase', 'case', a => ({ law: a.law ? a.law.id : null })) : null, questions: questions(S, rows), traps: traps(rows), tests: tests(rows), claims: claims(rows), newKinds: newKinds(rows), lines: lines(S, rows, events)
    });
  };
  X.read = function (t) { try { const x = JSON.parse(t); return x && x.format === FORMAT && x.v === VERSION ? x : null; } catch (e) { return null; } };

  /* ---------- what a player can say so far ---------- */
  const NUM = ['none', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'], num = n => NUM[n] || String(n), Up = x => x[0].toUpperCase() + x.slice(1);
  /** Puzzles nobody trains. "Up" only at the two moments, from the limits in params.up, and only if it also holds without the ones that were left open ("I can’t tell"). As long as more puzzles come, everything else is too early; after the last one it says so. */
  function never(S) {
    const d = P().draw, can = l => l.filter(k => M.sees(S, M.typeOf(k))), early = can(M.kinds(S, 'early')), late = can(M.kinds(S, 'late')), of = (list, name) => { const l = list.flatMap(k => part(S, k, name)); return { right: sum(l.map(z => z.ok)), shown: l.length, open: l.filter(z => z.passed).length, done: list.length > 0 && l.length >= list.length * d[name] }; };
    const a = of(early, 'before'), b = of(early, 'after'), all = early.concat(late), A = of(all, 'before'), B = of(all, 'after'), open = x => x.open ? `${x.open} left open` : ''; if (!a.shown) return [];
    if (!a.done) return [`Never practised: ${a.right} of ${a.shown} right so far${a.open ? ', ' + open(a) : ''}. The first ${early.length * d.before} are your start.`];
    if (!b.done) return [`Never practised: ${a.right} of ${a.shown} right at the start${a.open ? ', ' + open(a) : ''}. ${B.shown || A.shown > a.shown ? 'The next ones are on their way.' : `The next ones come from round ${d.window[0]} on.`}`];
    const limit = x => P().up['of_' + x.shown], share = x => x.shown > x.open ? x.right / (x.shown - x.open) : 0, up = (x, y) => y.right - x.right >= (limit(x) || Infinity) && share(y) - share(x) >= limit(x) / x.shown, over = !late.length || A.done && B.done, [x, y] = over ? [A, B] : [a, b], n = z => `${z.right} of ${z.shown}`, o = z => z.open ? ` (${open(z)})` : '';
    const say = up(x, y) ? 'Up, and by more than luck usually gives.' : !over ? 'Too early to say.' : late.length && up(a, b) ? 'The first half looked like up, all of them together don’t.' : limit(x) && x.right + limit(x) > x.shown ? 'So many were right at the start that a gain has little room to show.' : 'Too few puzzles to say.'; return [`Never practised: ${n(x)} before${o(x)}, ${n(y)} now${o(y)}. ${say}`];
  }
  /** Guests: counts only. Every guest is another puzzle, so nobody can say "better" from them. When a guest came is told by its round (params.visitors.counts_as), the same for everybody who reads the files. */
  function guest(S) {
    const all = guests(S), WHEN = ['at the start', 'after about ten hours', 'after about twenty hours'], at = v => { const i = P().visitors.counts_as.findIndex(([from, to]) => v.round >= from && v.round <= to); return i < 0 ? WHEN.length : i; }, sets = WHEN.concat('at other times').map((_, i) => all.map(x => x[1]).filter(v => !v.knew && at(v) === i)), knew = all.filter(x => x[1].knew).length, out = [];
    const say = l => `${sum(l.map(v => sum(v.marks)))} of ${sum(l.map(v => v.of))}`, on = l => l.length > 1 ? 'on kinds you had never seen' : 'on a kind you had never seen', met = sets.filter(l => l.length); if (!all.length) return out;
    if (met.length === 1) out.push(`Guests: ${say(met[0])} right, ${on(met[0])}.`);
    else if (met.length > 1) out.push(`Guests, kinds you had never seen: ${sets.map((l, i) => l.length ? `${say(l)} ${WHEN[i] || 'at other times'}` : null).filter(Boolean).join(', ')}. Each was another puzzle, so this says neither better nor worse.`);
    if (knew) out.push(knew > 1 ? `${Up(num(knew))} guests were no strangers to you. They aren’t counted here.` : 'One guest was no stranger to you. It isn’t counted here.'); return out;
  }
  /** What the last misses were: { quick, of }, as a sentence. */
  X.misses = ({ quick, of }) => !of ? '' : of === 1 ? `Your last miss ${quick ? 'was' : 'wasn’t'} the quick answer.` : `Of your last ${num(of)} misses, ${num(quick)} ${quick > 1 ? 'were' : 'was'} the quick answer.`;
  /** The three questions: what the misses say, from the first one on. It takes ten of them until a question can be the player's own; the third one only has its count. */
  const question = m => {
    if (!m.stage) return null; const n = `“${m.name}”`; if (m.own !== null) return `${n} is yours. ${X.misses(m.misses)}`.trim(); if (m.stage === 'cued') return `${n} stands beside your puzzles for now.`; if (m.stage === 'after') return `${n} comes after the puzzle now: sometimes you’re asked what decided it.`;
    const said = X.misses(m.misses), ten = P().loop.yours.misses; if (!said) return `${n}, now without a reminder: no miss yet where it matters.`;
    return `${n}, now without a reminder: ${said[0].toLowerCase() + said.slice(1)}${m.canBeOwn && m.misses.of < ten ? ` It takes ${num(ten)} to tell.` : ''}`;
  };
  X.mine = S => S && S.rounds ? never(S).concat(guest(S), Q.mine(S).map(question).filter(Boolean)) : [];
})();
