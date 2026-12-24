/* Ideas for The queue. An idea starts from a finished line and lets people say true things about it; `deal` keeps trying until exactly one line fits,
   every sentence is needed (from level 5 on one puzzle in three has one to spare), no other way to read a sentence leads to another finished line, and the habit goes wrong. */
(function () {
  'use strict';
  const TR = globalThis.TR, P = TR.places.lineup, L = TR.lineup, range = L.range, NUM = L.num, list = L.list;
  const CHAT = {
    queue: ['My feet hurt.', 'I’m so hungry.', 'I forgot my money.', 'It smells good here.', 'Is it always this slow?', 'I can’t decide.', 'Is that rain?', 'I love Sundays.', 'What a long day.'],
    lift: ['I don’t like lifts.', 'Which floor is this?', 'I need the stairs.', 'It’s so quiet in here.', 'Somebody has a cold.'],
    bench: ['The sun is warm.', 'Is this paint still wet?', 'I could stay all day.', 'Look, a bird!', 'My ice cream is gone.'],
    stairs: ['Say cheese!', 'I blinked.', 'My shoes are new.', 'Hurry up, please.', 'It’s cold here.']
  };
  const name = (d, p) => d.people[p].name, names = (d, l) => list(l.map(p => name(d, p))), say = (d, i) => L.plain(d, d.says[i]).replace(/\.$/, ''), lineText = (d, l) => l.map(p => name(d, p)).join(', ');

  /* ---------- true sentences about a line z, said by p ---------- */
  const both = (r, a, b) => r.chance(0.5) ? [a, b] : [b, a];
  /** Somebody else in the line, mostly not a neighbour: who reads "somewhere" as "right" should seldom get away with it. */
  const other = (r, z, i) => { const far = z.filter((q, j) => Math.abs(j - i) > 1); return far.length && r.chance(0.88) ? r.pick(far) : r.pick(z.filter((q, j) => j !== i)); };
  const S = {
    behind: (r, z, p, i) => { const o = [i > 0 && { a: p, b: z[i - 1] }, i < z.length - 1 && { a: z[i + 1], b: p }].filter(Boolean); return r.pick(o); },
    ahead: (r, z, p, i) => { const o = [i < z.length - 1 && { a: p, b: z[i + 1] }, i > 0 && { a: z[i - 1], b: p }].filter(Boolean); return r.pick(o); },
    later: (r, z, p, i) => { const q = other(r, z, i); return z.indexOf(q) < i ? { a: p, b: q } : { a: q, b: p }; },
    earlier: (r, z, p, i) => { const q = other(r, z, i); return z.indexOf(q) > i ? { a: p, b: q } : { a: q, b: p }; },
    next: (r, z, p, i) => ({ a: p, b: r.pick([z[i - 1], z[i + 1]].filter(q => q !== undefined)) }),
    apart: (r, z, p, i) => { const o = z.filter((q, j) => Math.abs(j - i) > 1); return o.length ? { a: p, b: r.pick(o) } : null; },
    mid: (r, z, p, i) => { if (!i || i === z.length - 1) return null; const [b, c] = both(r, r.pick(z.slice(0, i)), r.pick(z.slice(i + 1))); return { a: p, b, c }; },
    both: (r, z, p, i) => { if (!i || i === z.length - 1) return null; const [b, c] = both(r, z[i - 1], z[i + 1]); return { a: p, b, c }; },
    gap: (r, z, p, i) => { const o = z.map((q, j) => ({ a: p, b: q, k: Math.abs(j - i) - 1 })).filter(c => c.k > 0 && c.k < 3); return o.length ? r.pick(o) : null; },
    first: (r, z, p, i) => i ? null : { a: p }, last: (r, z, p, i) => i === z.length - 1 ? { a: p } : null, notfirst: (r, z, p, i) => i ? { a: p } : null, notlast: (r, z, p, i) => i < z.length - 1 ? { a: p } : null,
    front: (r, z, p, i) => i > 0 && i < z.length - 1 ? { a: p, k: i } : null, back: (r, z, p, i) => i > 0 && i < z.length - 1 ? { a: p, k: z.length - 1 - i } : null
  };
  /** One true sentence of one of these kinds, said by p. */
  const tell = (r, z, p, kinds, more) => { for (const t of r.shuffle(kinds)) { const c = S[t](r, z, p, z.indexOf(p)); if (c) return Object.assign({ by: p, t }, c, more); } return null; };
  /** Two neighbours, x right before y, said by one of them (by) or by whoever is free. */
  const link = (r, x, y, by) => Object.assign({ by: by === undefined ? r.pick([x, y]) : by }, r.chance(0.5) ? { t: 'behind', a: y, b: x } : { t: 'ahead', a: x, b: y });
  const loose = (r, x, y, by) => Object.assign({ by: by === undefined ? r.pick([x, y]) : by }, r.chance(0.5) ? { t: 'later', a: y, b: x } : { t: 'earlier', a: x, b: y });

  /* ---------- other ways to read a sentence ---------- */
  const swap = m => c => m[c.t] ? Object.assign({}, c, { t: m[c.t] }) : c;
  const RIVALS = L.rivals = { 'somewhere behind = right behind': swap({ later: 'behind', earlier: 'ahead' }), 'right behind = somewhere behind': swap({ behind: 'later', ahead: 'earlier' }), 'between = next to both': swap({ mid: 'both' }), 'next to both = somewhere between': swap({ both: 'mid' }), 'next to = right behind': swap({ next: 'behind' }),
    'two before me, with me': c => c.t === 'front' && c.k ? Object.assign({}, c, { k: c.k - 1 }) : c.t === 'back' && c.k ? Object.assign({}, c, { k: c.k - 1 }) : c, 'exactly one between = at least one': c => c.t === 'gap' ? Object.assign({}, c, { t: 'apart' }) : c };
  const ownHat = d => c => c.t === 'hats' && d.people[c.a].has.includes('hat') ? Object.assign({}, c, { k: c.k - 1 }) : c;
  /** Under one of these readings somebody finds exactly one line, and it is another one. */
  L.misread = d => Object.keys(RIVALS).concat('my own hat counts').filter(k => { const e = Object.assign({}, d, { says: d.says.map(c => c.t ? (RIVALS[k] || ownHat(d))(c) : c) }); if (TR.same(e.says, d.says)) return false; const s = L.solve(e); return s.length === 1 && s[0] !== L.solve(d)[0]; });

  const lineOf = (n, i) => L.perms(n)[i].line, find = (d, s) => s.map(i => lineOf(d.people.length, i));
  /** Everybody in the order in which the sentences name them. */
  L.asRead = d => { const out = []; for (const s of d.says) for (const p of [s.by, s.a, s.b, s.c].concat(s.l || [])) if (p !== undefined && p !== null && !out.includes(p)) out.push(p); d.people.forEach((x, p) => { if (!out.includes(p)) out.push(p); }); return out; };

  /** Somebody who reads the sentences once (or twice) from the top and, where one isn't true, moves one person as little as possible. Never looks back. */
  const sweep = (d, rounds) => {
    let line = range(d.people.length);
    for (let k = 0; k < rounds; k++) for (const c of (d.sign ? [d.sign] : []).concat(d.says)) {
      if (!c.t || L.val(d, c, L.places(line))) continue; let best = null;
      for (const p of c.by === undefined ? line : [c.by, c.a, c.b, c.c].concat(c.l || [])) { if (p === undefined || p === null) continue; const i = line.indexOf(p); for (let j = 0; j < line.length; j++) { if (j === i) continue; const l = line.filter(x => x !== p); l.splice(j, 0, p); if ((!best || Math.abs(j - i) < best[0]) && L.val(d, c, L.places(l))) best = [Math.abs(j - i), l]; } if (best) break; }
      if (best) line = best[1];
    }
    return line;
  };

  /** How hard a held-back puzzle is among those of its stage: 0.5 is the middle, [lines left after the two sentences that say most, how many sentences (or people on photos) there are]. */
  const middle = (d, two, [left, many]) => 0.5 + 0.12 * Math.log2(two / left) + 0.06 * (TR.sum(d.says.map(s => s.t === 'photo' ? s.l.filter(p => p !== null).length : s.t ? 1 : 0)) - many) + 0.05 * d.says.filter(s => s.t === 'photo' && s.l.includes(null)).length * (d.people.length < 6 ? 1 : 0);
  /* o: { n, set, chat: 0 = who has no clue doesn't talk, make(r, b) → { says, … goes into the data, r: roles }, trap(d, answer, m, r) → line | null, why(d, answer, m), key(d, m) → clues to start with, spare: false = not looked at, 'any' = one may be left over, ask, check, most, need } */
  function deal(id, o) {
    return function (r, level) {
      const n = typeof o.n === 'function' ? o.n(level) : o.n, spare = level >= 5 && o.spare !== false && r.chance(1 / 3), people = L.people(r, n), chat = r.shuffle(CHAT[o.set] || CHAT.queue);
      for (let t = 0; t < 400; t++) {
        const z = r.shuffle(range(n)), d = { set: o.set || 'queue', people: people.map(x => Object.assign({}, x, { has: [] })), says: [], sign: null }, m = o.make(r, { d, z, n, level, at: L.places(z) });
        if (!m || m.says.some(s => !s)) continue;
        const { says, r: roles } = m, more = Object.assign({}, m); delete more.says; delete more.r; Object.assign(d, more);
        const quiet = says[0].by === null || n > 5 || o.chat === 0 ? [] : range(n).filter(p => !says.some(s => s.by === p));
        d.says = says.concat(quiet.map((p, i) => ({ by: p, chat: chat[i] }))); if (says[0].by !== null) d.says.sort((a, b) => a.by - b.by); else d.says = r.shuffle(d.says);
        if (new Set(d.says.filter(s => s.by !== null).map(s => s.by)).size < d.says.filter(s => s.by !== null).length) continue;
        const sols = L.solve(d); if (sols.length !== 1) continue; const answer = lineOf(n, sols[0]);
        if (!d.wrong) {
          if (d.sign && L.count(d, 'sign') === 1) continue;
          const idle = L.parts(d).filter(i => i !== 'sign' && L.count(d, i) === 1); if (o.spare === 'any' ? idle.length > 1 : o.spare !== false && (level < 5 ? idle.length : spare ? idle.length !== 1 : idle.length)) continue;
          const skip = L.parts(d).map(i => 1 / L.count(d, i)); if (level > 2 && TR.sum(skip) / skip.length > ((typeof o.skip === 'function' ? o.skip(level) : o.skip) || (spare ? 0.49 : level < 5 ? 0.4 : 0.38))) continue;                      // who skips one sentence should seldom be right
        }
        if (level > 4 && !d.wrong && id !== 'halves') {      // reading "somewhere" as "right", or leaving out the sentences that say little, shouldn't pay either
          const at = L.places(answer), some = d.says.filter(c => c.t === 'later' || c.t === 'earlier'), weak = L.parts(d).filter(i => i !== 'sign' && ['later', 'earlier', 'apart', 'notfirst', 'notlast'].includes(d.says[i].t));
          if (some.length && !some.some(c => { const x = L.moment(d, c, at); return Math.abs(x[c.a] - x[c.b]) > 1; }) || weak.length && id !== 'small' && L.count(d, weak) < 3) continue;
        }
        if (level > 2 && t < 250) {      // nor should making one sentence after the other true, or not reading the last one
          const last = d.says[d.says.length - 1]; if (last.t ? !d.wrong && L.count(d, d.says.length - 1) < 3 && r.chance(level < 5 ? 0.75 : 0.6) : r.chance(0.92)) continue;
          const up = d.set === 'stairs'; if (TR.same(sweep(d, 1), answer) ? r.chance(up ? 0.97 : id === 'photo' ? 0.5 : level > 4 ? 0.8 : id === 'lift' ? 0.72 : 0.65) : TR.same(sweep(d, 2), answer) && r.chance(up ? 0.97 : level < 5 ? 0.25 : 0.5)) continue;
        }
        if (L.misread(d).length) continue;
        if (o.check && !o.check(d, answer, roles, level, r)) continue;
        const trap = o.trap ? o.trap(d, answer, roles, r) : L.asRead(d); if (trap === undefined || o.need && t < 300 && !trap && r.chance(o.need)) continue;
        const ps = L.parts(d), all = L.perms(n).length, two = d.wrong ? all / 12 : Math.min(...ps.flatMap((i, x) => ps.slice(x + 1).map(j => L.count(d, ps.filter(k => k !== i && k !== j)))));      // how many lines are left after the two clues that say most
        if (o.most && two > o.most(level) || !L.fits(d)) continue;
        d.key = o.key ? o.key(d, roles) : []; d.why = o.why(d, answer, roles);
        return { ask: o.ask ? typeof o.ask === 'function' ? o.ask(d) : o.ask : L.ASK, data: d, answer, trap: trap && !TR.same(trap, answer) ? { move: 'fits', answer: trap } : null, d: TR.clamp(o.mid ? middle(d, two, o.mid[level < 5 ? 0 : level < 8 ? 1 : 2]) : (o.d || 0.15) + 0.13 * Math.log2(two), 0.05, 0.95) };
      }
      return null;
    };
  }
  const add = (id, lv, saying, o) => P.ideas.push(Object.assign({ id, lv, say: saying, draw: deal(id, o) }, o.held ? { held: true } : {}));
  const index = (d, by) => d.says.findIndex(s => s.by === by && s.t);

  /* 1–2 */
  add('chain', [1, 2], 'Find somebody whose place is certain. The others hang on, one behind the other.', {
    n: 4, ask: 'That is how they stood earlier. Who stands where now?',
    make(r, b) {      // whoever stood at an end and moved can only have gone one way; the rest is a chain from there
      const { z, level } = b, i = level === 1 ? r.pick([0, 3]) : r.int(4), s = z[i], rest = r.shuffle(z.filter(p => p !== s)), end = r.pick([0, 3].filter(e => e !== i)), old = end ? rest.concat(s) : [s].concat(rest), k = Math.abs(end - i), says = [{ by: s, t: 'moved', a: s, k }];
      for (const j of r.shuffle([0, 1, 2]).slice(0, 2)) says.push(link(r, z[j], z[j + 1])); return { says, old: [old], r: { s, end, k } };
    },
    check: (d, a, m) => !TR.same(a, d.old[0]),
    trap: d => d.old[0],
    why: (d, a, m) => `${name(d, m.s)} was ${m.end ? 'last' : 'first'} and moved ${NUM[m.k]} ${m.k > 1 ? 'places' : 'place'}, so now ${name(d, m.s)} is on place ${a.indexOf(m.s) + 1}. The others hang on from there.`
  });
  add('turn', [1, 3], '“Between” says who is in the middle, not which way round.', {
    n: l => l < 3 ? 4 : 5,
    make(r, b) {
      const { z, n, level } = b, i = r.range(1, n - 2), mid = level === 1 ? S.both(r, z, z[i], i) : S.mid(r, z, z[i], i), says = [Object.assign({ by: z[i], t: level === 1 ? 'both' : 'mid' }, mid)], rest = r.shuffle(z.filter(p => p !== z[i]));
      says.push(tell(r, z, rest[0], ['behind', 'ahead'])); for (const p of rest.slice(1, level < 3 ? 3 : 4)) if (r.chance(0.8)) says.push(tell(r, z, p, level < 3 ? ['notfirst', 'notlast', 'later', 'earlier', 'apart'] : ['behind', 'ahead', 'later', 'earlier', 'notfirst', 'notlast', 'first', 'last']));
      return { says, r: { m: z[i], b: mid.b, c: mid.c } };
    },
    check: (d, a, m, level, r) => a.indexOf(m.b) > a.indexOf(m.c) || r.chance(0.3),
    trap(d, a, m) { const n = a.length; if (a.indexOf(m.b) < a.indexOf(m.c)) return null; const l = L.perms(n).filter(x => x.at[m.b] < x.at[m.a] || x.at[m.b] < x.at[m.m] && x.at[m.m] < x.at[m.c]), score = x => L.parts(d).filter(i => L.val(d, d.says[i], x.at)).length; let best = null; for (const x of l) { const s = score(x); if (x.at[m.m] < x.at[m.c] && x.at[m.b] < x.at[m.m] && (!best || s > best[0])) best = [s, x.line]; } return best && best[1]; },
    why(d, a, m) { const [f, s] = a.indexOf(m.b) < a.indexOf(m.c) ? [m.b, m.c] : [m.c, m.b]; return d.says.some(x => x.t === 'both' && x.a === m.m) ? `${name(d, m.m)} is in the middle, next to both. But with ${name(d, s)} before ${name(d, f)} the sentences can’t all be true. So ${name(d, f)} is before ${name(d, s)}.` : `“Between ${name(d, m.b)} and ${name(d, m.c)}” works both ways round. But with ${name(d, s)} before ${name(d, f)} the sentences can’t all be true. So ${name(d, f)} is before ${name(d, s)}.`; }
  });
  add('gap', [2, 4], 'Whoever nobody mentions gets the place that nobody can fill.', {
    n: l => l < 3 ? 4 : 5,
    make(r, b) {
      const { z, n, level } = b, i = r.range(1, n - 2), s = z[i], k = level === 4 && r.chance(0.5) && i < n - 2 ? 2 : 1, a = z[i - 1], c = z[i + k], rest = z.filter(p => p !== s), says = [{ by: r.pick([a, c]), t: 'gap', a, b: c, k }]; if (says[0].by === c) [says[0].a, says[0].b] = [c, a];
      for (const p of r.shuffle(rest.filter(p => p !== says[0].by))) if (r.chance(0.85)) { let x = null; for (let j = 0; j < 8 && !x; j++) { x = tell(r, z, p, ['behind', 'ahead', 'later', 'earlier', 'first', 'last', 'notfirst', 'notlast']); if (x && (x.a === s || x.b === s)) x = null; } says.push(x); }
      return { says, r: { s, a, c, k } };
    },
    trap: (d, a, m) => a.filter(p => p !== m.s).concat(m.s),
    why: (d, a, m) => m.k === 1 ? `Nobody says a word about ${name(d, m.s)}. But somebody must stand between ${name(d, m.a)} and ${name(d, m.c)}, and only ${name(d, m.s)} can.` : `Two people must stand between ${name(d, m.a)} and ${name(d, m.c)}. One of them is ${name(d, m.s)}, about whom nobody says a word.`,
    key: (d, m) => [d.says.findIndex(s => s.t === 'gap')]
  });
  /* 3–4 */
  add('halves', [3, 4], 'Two half sentences make a whole one: next to, and somewhere behind, is right behind.', {
    n: l => l === 3 ? 4 : 5, most: l => l === 3 ? 8 : 12,
    make(r, b) {
      const { z, n } = b, i = r.int(n - 1), x = z[i], y = z[i + 1], [by, other] = both(r, x, y), says = [{ by, t: 'next', a: by, b: other }, loose(r, x, y, other)];
      for (const p of r.shuffle(z.filter(p => p !== x && p !== y))) says.push(tell(r, z, p, n === 4 ? ['next', 'next', 'later', 'earlier', 'apart', 'notfirst', 'notlast'] : ['next', 'behind', 'ahead', 'later', 'earlier', 'first', 'last']));
      return { says, r: { x, y } };
    },
    trap(d, a, m) { const i = d.says.findIndex(s => (s.t === 'later' || s.t === 'earlier') && [s.a, s.b].includes(m.x) && [s.a, s.b].includes(m.y)), o = find(d, L.solve(d, i)).filter(l => l.indexOf(m.x) > l.indexOf(m.y)); return o.length ? o[0] : undefined; },
    why: (d, a, m) => `${name(d, m.x)} is next to ${name(d, m.y)} and somewhere before ${name(d, m.y)}. Put together, that is right before ${name(d, m.y)}.`,
    key: (d, m) => [index(d, m.x), index(d, m.y)]
  });
  add('hats', [3, 6], 'Three things on five places, no two together: there is only one way.', {
    n: l => l < 5 ? 5 : 6,
    make(r, b) {
      const { d, z, n, level } = b, on = r.chance(0.6), spots = n === 5 ? [0, 2, 4] : r.pick([[0, 2, 4], [0, 2, 5], [0, 3, 5], [1, 3, 5]]); z.forEach((p, i) => { if (spots.includes(i) === on) d.people[p].has.push('hat'); });
      const says = r.sample(z, level < 5 ? 3 : 4).map(p => tell(r, z, p, level < 5 ? ['later', 'earlier', 'first', 'last', 'gap', 'behind', 'ahead', 'notlast', 'notfirst'] : ['later', 'earlier', 'gap', 'behind', 'ahead', 'next', 'mid']));
      return { says, sign: { t: on ? 'hatsapart' : 'bareapart' }, r: { on } };
    },
    check: d => L.count(d, 'sign') >= 3,
    trap: (d, a, m, r) => r.pick(find(d, L.solve(d, 'sign')).filter(l => !TR.same(l, a))),
    why: (d, a, m) => a.length === 5 ? m.on ? 'Three hats on five places, and no two of them together: the hats must be on places 1, 3 and 5.' : 'Three people have no hat, and no two of them may stand together. So they have places 1, 3 and 5.' : `Three ${m.on ? 'hats' : 'people without a hat'} on six places, no two together: only four patterns work. The sentences leave one.`,
    key: () => ['sign']
  });
  /* 4–8 */
  add('lift', [4, 7], 'Last in, first out: what is said about getting out has to be turned round.', {
    n: l => l < 6 ? 4 : 5, set: 'lift', chat: 0, ask: 'Last in, first out. In which order did they get in?',
    make(r, b) {
      const { z, n, level } = b, back = z.slice().reverse(), who = r.shuffle(z).slice(0, n === 4 ? r.pick([3, 4]) : r.pick([4, 5])), outs = r.range(1, who.length - 1), kinds = level < 6 ? ['behind', 'ahead', 'later', 'earlier', 'first', 'last'] : ['behind', 'ahead', 'later', 'earlier', 'gap', 'notfirst', 'notlast', 'mid'];
      const says = who.map((p, i) => tell(r, i < outs ? back : z, p, kinds, { when: i < outs ? 'out' : 'in' })); if (!says.some(s => s && s.when === 'out' && s.t !== 'gap' && s.t !== 'mid')) return null;
      return { says, note: 'The last one in is the first one out.', r: {} };
    },
    trap(d, a) { const e = Object.assign({}, d, { says: d.says.map(s => Object.assign({}, s, { when: undefined })) }), s = L.solve(e); return s.length === 1 || s.length === 2 ? lineOf(a.length, s[0]) : undefined; },
    why(d, a) { const s = d.says.find(x => x.when === 'out' && x.t !== 'gap' && x.t !== 'mid'), [x, y] = [name(d, s.a), s.b === undefined ? '' : name(d, s.b)], g = { behind: `${x} got in right before ${y}`, ahead: `${x} got in right behind ${y}`, later: `${x} got in somewhere before ${y}`, earlier: `${x} got in somewhere behind ${y}`, first: `${x} got in last`, last: `${x} got in first`, notfirst: `${x} didn’t get in last`, notlast: `${x} didn’t get in first` }[s.t]; return `Who gets in last stands at the door and gets out first. So turn every “getting out” round: ${g}.`; }
  });
  add('merge', [5, 8], 'When two queues become one, each keeps its order. One sentence then places many.', {
    n: l => l < 7 ? 5 : 6, chat: 0, ask: 'Two queues became one. Nobody passed anybody. Who stands where?',
    make(r, b) {
      const { z, n } = b, k = n === 5 ? 3 : r.pick([3, 3, 4]), one = r.sample(z, k), q = r.shuffle([z.filter(p => one.includes(p)), z.filter(p => !one.includes(p))]);
      const says = r.sample(z, n === 5 ? 2 : r.pick([2, 3])).map(p => tell(r, z, p, ['behind', 'ahead', 'gap', 'next', 'front', 'back', 'notfirst', 'notlast']));
      return { says, old: q, r: { q } };
    },
    check(d, a, m) { const side = p => m.q[0].includes(p); return d.says.some(s => (s.t === 'behind' || s.t === 'ahead') && side(s.a) !== side(s.b)) && !this.why(d, a, m).startsWith('Each'); },
    trap(d, a, m, r) { const zip = (x, y) => { const o = []; for (let i = 0; i < Math.max(x.length, y.length); i++) { if (x[i] !== undefined) o.push(x[i]); if (y[i] !== undefined) o.push(y[i]); } return o; }, l = [zip(m.q[0], m.q[1]), zip(m.q[1], m.q[0])].filter(x => !TR.same(x, a)); return l[0]; },
    why(d, a, m) {
      for (const s of d.says) if (s.t === 'behind' || s.t === 'ahead') { const [x, y] = s.t === 'behind' ? [s.b, s.a] : [s.a, s.b], q = m.q.find(l => l.includes(y)), w = m.q.find(l => l.includes(x)); if (q !== w && q.indexOf(y) > 0) return `${name(d, x)} stands right before ${name(d, y)}. In the old queue ${names(d, q.slice(0, q.indexOf(y)))} stood before ${name(d, y)}, so now before ${name(d, x)} too.`; if (q !== w && w.indexOf(x) < w.length - 1) return `${name(d, x)} stands right before ${name(d, y)}. In the old queue ${names(d, w.slice(w.indexOf(x) + 1))} stood behind ${name(d, x)}, so now behind ${name(d, y)} too.`; }
      return 'Each old queue keeps its order. So a sentence about two people from different queues also says where the others can’t stand.';
    }
  });
  add('small', [5, 8], 'The sentence that sounds like nothing decides.', {
    n: 5, chat: 0, spare: false,
    make(r, b) {
      const { z, level } = b, who = r.shuffle(z).slice(0, level < 7 ? r.pick([4, 5]) : 5), weak = tell(r, z, who[0], ['notfirst', 'notlast', 'apart']);
      return { says: [weak].concat(who.slice(1).map(p => tell(r, z, p, level < 7 ? ['behind', 'ahead', 'gap', 'both', 'next', 'mid'] : ['gap', 'next', 'mid', 'later', 'earlier', 'both', 'gap']))), r: { w: who[0] } };
    },
    check(d, a, m) { const i = index(d, m.w); return L.count(d, i) === 2 && L.parts(d).every(j => j === i || L.count(d, j) > 1); },
    trap: (d, a, m) => find(d, L.solve(d, index(d, m.w))).find(l => !TR.same(l, a)),
    why: (d, a, m) => `“${say(d, index(d, m.w))}” sounds like nothing. But without it ${lineText(d, find(d, L.solve(d, index(d, m.w))).find(l => !TR.same(l, a)))} would fit as well.`,
    key: (d, m) => L.parts(d).filter(i => i !== index(d, m.w)).concat(index(d, m.w))
  });
  add('moved', [6, 9], 'They say how far they moved, not which way. At the ends there is only one way.', {
    n: l => l < 8 ? 5 : 6, chat: 0, spare: 'any', skip: 0.55, ask: 'That is how they stood earlier. Who stands where now?',
    make(r, b) { const { z, n } = b, old = r.shuffle(z), says = r.shuffle(z).slice(0, n - (r.chance(0.35) ? 0 : 1)).map(p => ({ by: p, t: 'moved', a: p, k: Math.abs(z.indexOf(p) - old.indexOf(p)) })); return { says, old: [old], r: { old } }; },
    check(d, a, m) { const k = d.says.map(s => s.k); return k.filter(x => !x).length < 2 && Math.max(...k) > 1 && [m.old[0], m.old[a.length - 1]].some(p => d.says.some(s => s.a === p && s.k)); },
    trap(d, a, m) { const n = a.length, k = p => { const s = d.says.find(x => x.a === p); return s ? s.k : 1; }, go = (l, way) => { const out = Array(n).fill(null); for (const p of l) { const i = m.old.indexOf(p), t = [i - way * k(p), i + way * k(p)].find(j => j >= 0 && j < n && out[j] === null); out[t === undefined ? out.indexOf(null) : t] = p; } return out; }; return [go(m.old, 1), go(m.old.slice().reverse(), -1)].find(l => !TR.same(l, a)) || null; },
    why(d, a, m) { const n = a.length, s = d.says.find(x => x.a === m.old[0] && x.k) || d.says.find(x => x.a === m.old[n - 1] && x.k), first = s.a === m.old[0]; return `${name(d, s.a)} was ${first ? 'first' : 'last'} and moved ${NUM[s.k]} ${s.k > 1 ? 'places' : 'place'}. That only goes one way: to place ${a.indexOf(s.a) + 1}. Go on from there.`; },
    key: (d, m) => [m.old[0], m.old[m.old.length - 1]].map(p => index(d, p)).filter(i => i >= 0)
  });
  add('bench', [7, 9], 'They look at you: their left is your right.', {
    n: 5, set: 'bench', chat: 0, ask: 'They sit and look at you. Who sits where?',
    make(r, b) {
      const { z, n, d } = b, lamp = r.pick([0, n - 1]); d.lamp = lamp; const by = z[lamp], says = [{ by, t: 'lamp', a: by }];
      for (const p of r.shuffle(z.filter(q => q !== by)).slice(0, r.pick([3, 4]))) { const i = z.indexOf(p), o = [i < n - 1 && { t: 'left', b: z[i + 1] }, i > 0 && { t: 'right', b: z[i - 1] }, i < n - 1 && { t: 'farleft', b: r.pick(z.slice(i + 1)) }, i > 0 && { t: 'farright', b: r.pick(z.slice(0, i)) }].filter(Boolean); says.push(r.chance(0.78) ? Object.assign({ by: p, a: p }, r.pick(o)) : tell(r, z, p, ['gap', 'next', 'apart'])); }
      return { says, lamp, r: {} };
    },
    check: d => d.says.filter(s => /left|right/.test(s.t)).length >= 2,
    trap(d, a) { const flip = { left: 'right', right: 'left', farleft: 'farright', farright: 'farleft' }, s = L.solve(Object.assign({}, d, { says: d.says.map(x => flip[x.t] ? Object.assign({}, x, { t: flip[x.t] }) : x) })); return s.length === 1 || s.length === 2 ? lineOf(a.length, s[0]) : undefined; },
    why(d) { const s = d.says.find(x => /left|right/.test(x.t)), l = /left/.test(s.t); return `They look at you, so their left is your right. ${name(d, s.b)} is on the ${l ? 'left' : 'right'} of ${name(d, s.a)}: for you, further to the ${l ? 'right' : 'left'}.`; }
  });
  /* 8–12 */
  add('see', [8, 10], 'The higher you stand, the more hats you see. The number tells how far back you are.', {
    n: l => l < 10 ? 5 : 6, set: 'stairs', chat: 0, spare: 'any', skip: 0.45, ask: 'Everybody sees all who stand lower. Who stands where?',
    make(r, b) {
      const { d, z, n } = b, k = r.pick(n === 5 ? [2, 3] : [3]); r.sample(z, k).forEach(p => d.people[p].has.push('hat')); const count = i => z.slice(0, i).filter(p => d.people[p].has.length).length;
      let says; for (let go = 0; go < 12; go++) {      // several sets of sentences for one staircase
        says = r.shuffle(z).slice(0, n - r.int(2)).map((p, j) => { const i = z.indexOf(p); return j < 3 ? { by: p, t: 'hats', a: p, k: count(i) } : j === 3 ? tell(r, z, p, ['next', 'gap', 'apart']) : r.chance(0.3) ? { by: p, t: 'hats', a: p, k: count(i) } : i === 0 ? { by: p, t: 'sees', a: p, k: 0 } : r.chance(0.7) ? { by: p, t: 'seep', a: p, b: r.pick(z.slice(0, i)) } : { by: p, t: 'sees', a: p, k: i }; });
        if (!says[3]) continue; const e = Object.assign({}, d, { says }); if (L.count(e) === 1 && says.filter((x, i) => L.count(e, i) === 1).length < 2) break;
      }
      return { says, r: {} };
    },
    check: d => new Set(d.says.filter(s => s.t === 'hats').map(s => s.k)).size > 2,
    trap(d, a) { const k = p => { const s = d.says.find(x => x.by === p && (x.t === 'hats' || x.t === 'sees')); return s ? s.k : 9; }, l = range(a.length).sort((x, y) => k(x) - k(y) || x - y); return l; },
    why(d) { const h = d.says.filter(s => s.t === 'hats').sort((x, y) => x.k - y.k).filter((s, i, l) => !i || s.k !== l[i - 1].k); return `The number of hats only grows on the way up. ${h.map((s, i) => `${name(d, s.a)} ${i ? '' : 'sees '}${s.k ? NUM[s.k] : 'none'}`).join(', ')}: that is their order.`; }
  });
  add('swap', [8, 11], 'Some sentences are older than the swap.', {
    n: 5, chat: 0, ask: d => `${names(d, d.swap)} have swapped places. Who stands where now?`,
    make(r, b) {
      const { d, z, n } = b, sw = r.sample(z, 2), old = z.map(p => p === sw[0] ? sw[1] : p === sw[1] ? sw[0] : p); d.swap = sw;
      const who = r.shuffle(z).slice(0, r.pick([4, 5])), k = r.range(2, who.length - 1), says = who.map((p, i) => tell(r, i < k ? old : z, p, ['behind', 'ahead', 'next', 'gap', 'later', 'earlier', 'first', 'last'], { when: i < k ? 'was' : 'now' }));
      if (says.some(s => !s) || !says.some(s => s.when === 'was' && [s.a, s.b].some(p => sw.includes(p)))) return null; return { says, swap: sw, note: `${names(d, sw)} have swapped places.`, r: { sw } };
    },
    trap(d, a) { const s = L.solve(Object.assign({}, d, { says: d.says.map(x => Object.assign({}, x, { when: undefined })) })); return s.length === 1 || s.length === 2 ? lineOf(a.length, s[0]) : undefined; },
    why(d, a, m) { return `Some sentences are older than the swap. For those, ${name(d, m.sw[0])} stood on place ${a.indexOf(m.sw[1]) + 1} and ${name(d, m.sw[1])} on place ${a.indexOf(m.sw[0]) + 1}.`; }
  });
  add('empty', [9, 12], 'An empty kiosk doesn’t make you the first. Whoever you meet came just before you.', {
    n: 5, chat: 0, spare: 'any', ask: 'First come, first served. In which order did they come?',
    make(r, b) {
      const { z, n } = b, w = [0]; for (let i = 1; i < n; i++) w.push(r.pick([0, 0, 1, 1, 2, 2].filter(k => k <= w[i - 1] + 1))); if (!w.slice(1).includes(0)) return null;
      const who = r.shuffle(z).slice(0, r.pick([4, 5])), k = r.pick([3, 3, 4]), says = who.map((p, j) => { const i = z.indexOf(p); return j < k ? { by: p, t: 'met', a: p, l: r.shuffle(z.slice(i - w[i], i)) } : tell(r, z, p, ['later', 'earlier', 'first', 'last', 'notfirst', 'notlast', 'gap'], { when: 'came' }); });
      if (!says.some(s => s && s.t === 'met' && !s.l.length && s.a !== z[0]) || !says.some(s => s && s.t === 'met' && s.l.length)) return null;
      return { says, note: 'First come, first served. Then they go home.', r: { w } };
    },
    trap(d, a) { const s = d.says.filter(x => x.t === 'met' && !x.l.length && x.a !== a[0])[0], k = p => { const x = d.says.find(y => y.by === p && y.t === 'met'); return p === s.a ? -1 : x ? x.l.length : 1; }; return range(a.length).sort((x, y) => k(x) - k(y) || a.indexOf(x) - a.indexOf(y)); },
    why(d, a) { const s = d.says.find(x => x.t === 'met' && !x.l.length && x.a !== a[0]), g = a.slice(0, a.indexOf(s.a)); return `${name(d, s.a)} met nobody and still wasn’t first: ${names(d, g)} had gone home already. Whoever you do meet came just before you.`; }
  });
  /** Two pairs of sentences with nobody in both, each pair fighting. */
  const fights = (d, says) => { const p = range(says.length).flatMap(i => range(says.length).slice(i + 1).map(j => [i, j])).filter(([i, j]) => L.clash(d, says[i], says[j])); return p.flatMap((x, i) => p.slice(i + 1).filter(y => !y.some(k => x.includes(k))).map(y => [x, y])); };
  add('wrong', [9, 12], 'Find the sentences that fight. The wrong one is among them, so all the others can be trusted.', {
    n: 5, chat: 0, spare: false, ask: d => d.wrong > 1 ? 'Exactly two of these sentences are wrong. Who stands where?' : 'Exactly one of these sentences is wrong. Who stands where?',
    make(r, b) {
      const { d, z, n, level } = b, w = level > 10 ? 2 : 1, liars = r.sample(z, w), kinds = w > 1 ? ['behind', 'ahead', 'first', 'last', 'gap', 'front', 'back'] : ['behind', 'ahead', 'later', 'earlier', 'first', 'last', 'gap', 'next', 'front', 'back'], at = b.at;
      const honest = r.shuffle(z.filter(p => !liars.includes(p))), says = honest.map(p => tell(r, z, p, kinds));
      if (says.some(x => !x) || L.count(Object.assign({}, d, { says })) !== 1) return null;      // the true ones alone have to settle the line; checked first, because it is cheap
      const part = x => JSON.stringify([x.t, x.a, x.b, x.c, x.k]);
      for (let go = 0; ; go++) {      // new false sentences for the same true ones, until one line is left
        if (go > 24) return null; says.length = honest.length;
        liars.forEach((p, k) => { const one = says[k]; let s = null; for (let i = 0; i < 40 && !s; i++) { const x = tell(r, r.shuffle(z), p, kinds); if (x && !L.val(d, x, at) && (w < 2 && i % 2 || L.clash(d, one, x))) s = x; } says.push(s); });
        if (says.some(x => !x) || new Set(says.map(part)).size < 5 || L.count(Object.assign({}, d, { wrong: w, says })) !== 1) continue;
        if (w > 1) { const l = fights(d, says).length; if (!l || l > 2) continue; } break;
      }
      return { says, wrong: w, note: w > 1 ? 'Exactly two sentences are wrong.' : 'Exactly one sentence is wrong.', r: { liars } };
    },
    check(d, a, m, level, r) {
      if (d.wrong === 2) { const two = fights(d, d.says); m.two = two[0]; return two.length > 0 && two.length < 3 && (!m.liars.includes(0) || r.chance(0.5)); }
      const ps = range(5), clash = l => !L.solve(Object.assign({}, d, { wrong: 0, says: l.map(i => d.says[i]) })).length, pairs = ps.flatMap(i => ps.slice(i + 1).map(j => [i, j])).filter(clash);
      const three = pairs.length ? [] : ps.flatMap(i => ps.slice(i + 1).flatMap(j => ps.slice(j + 1).map(k => [i, j, k]))).filter(clash), f = pairs.concat(three); m.fight = f[0]; return f.length === 1 && (!m.liars.includes(0) || r.chance(0.35));      // the wrong one shouldn't always be the first
    },
    need: 0.93,
    trap(d, a, m) { let s = L.perms(5).map((x, i) => i); for (const c of d.says) { const t = s.filter(i => L.val(d, c, L.perms(5)[i].at)); if (t.length) s = t; } const l = lineOf(5, s[0]); return TR.same(l, a) ? null : l; },
    why: (d, a, m) => m.two ? `${names(d, m.two[0])} can’t both be right, and neither can ${names(d, m.two[1])}. One of each is wrong. So ${name(d, range(5).find(p => !m.two.flat().includes(p)))} is right.` : `${names(d, m.fight)} can’t ${m.fight.length > 2 ? 'all' : 'both'} be right, so the wrong sentence is one of theirs. ${names(d, range(5).filter(p => !m.fight.includes(p)))} can be trusted.`,
    key: (d, m) => range(5).filter(p => !(m.two ? m.two.flat() : m.fight).includes(p))
  });
  add('tall', [10, 12], 'Whoever stands behind a tall one sees almost nobody.', {
    n: 5, chat: 0, ask: 'All look ahead. Tall people hide smaller ones from everybody. Who stands where?',
    make(r, b) {
      const { d, z, n } = b; r.shuffle(range(n)).forEach((p, i) => { d.people[p].tall = i + 1; });
      const says = r.shuffle(z).slice(0, r.pick([4, 5])).map((p, j) => { const v = L.view(d, b.at, p); return j < 3 || r.chance(0.4) ? { by: p, t: 'sees', a: p, k: v.length } : v.length && r.chance(0.5) ? { by: p, t: 'seep', a: p, b: r.pick(v) } : tell(r, z, p, ['behind', 'ahead', 'later', 'earlier', 'gap', 'next']); });
      return { says, r: {} };
    },
    /* Whoever thinks that tall people look over small ones must not find another line. */
    check: (d, a) => !find(d, L.solve(Object.assign({}, d, { over: true }))).some((l, i, all) => !all.some(x => TR.same(x, a))) && d.says.some(s => s.t === 'sees' && s.k > 0 && s.k < a.indexOf(s.a)) && d.says.filter(s => s.t === 'sees' && s.k === 0).length < 2,
    trap(d, a) { const k = p => { const s = d.says.find(x => x.by === p && x.t === 'sees'); return s ? s.k : 9; }; return range(a.length).sort((x, y) => k(x) - k(y) || x - y); },
    why(d, a) {
      const at = L.places(a), hidden = p => a.slice(0, at[p]).filter(q => !L.view(d, at, p).includes(q)), by = (p, t) => hidden(p).filter(q => at[q] < at[t] && d.people[q].tall < d.people[t].tall), s = d.says.filter(x => x.t === 'sees' && x.k > 0 && hidden(x.a).length).sort((x, y) => hidden(y.a).length - hidden(x.a).length)[0];
      const t = a.slice(0, at[s.a]).sort((x, y) => by(s.a, y).length - by(s.a, x).length || at[y] - at[x])[0]; return `${name(d, s.a)} stands on place ${at[s.a] + 1} and sees only ${L.many(s.k)}: ${name(d, t)} hides ${names(d, by(s.a, t))}.`;
    }
  });

  /* ---------- held back for the measurement: four kinds of clue that no idea above uses. They grow in three stages, one for each band of the sealed puzzles:
     levels 3 and 4: four people · 5 to 7: five · 8 and 9: six, and hardly a sentence that says a place by itself ---------- */
  const people = l => l < 5 ? 4 : l < 8 ? 5 : 6;
  /** After any two of the sentences at least so many lines are left: no two of them do most of the work. */
  const slow = (d, k) => { const p = L.parts(d); return p.every((i, x) => p.slice(x + 1).every(j => L.count(d, p.filter(q => q !== i && q !== j)) >= k)); };
  /** With six people: takes out every sentence that isn't needed, in a random order. Null if they don't settle the line, or if too few are left. */
  const lean = (r, d, says, least) => { if (d.people.length < 6) return says; if (says.some(s => !s)) return null; let l = says; const one = x => L.count(Object.assign({}, d, { says: x })) === 1; if (!one(l)) return null; for (const s of r.shuffle(says)) { const x = l.filter(q => q !== s); if (one(x)) l = x; } return l.length < least ? null : l; };
  add('photo', [3, 9], 'Two photos that share somebody can be laid over each other.', {
    n: people, held: true, mid: [[1, 5], [2.4, 7], [9, 8]], chat: 0, spare: false, ask: d => d.says.some(s => s.l.includes(null)) ? 'Photos of neighbours, front on the left. A thumb hides somebody. Who is where?' : 'Photos of neighbours in one queue, front on the left. Who stands where?',
    make(r, b) { const { z, n } = b, many = n === 4 ? r.chance(0.7) ? 3 : 2 : n - 2, says = range(many).map(() => { const k = n === 4 ? many === 3 && r.chance(0.6) ? 2 : r.pick([2, 3]) : r.pick([3, 3, 2]), s = r.int(n - k + 1), l = z.slice(s, s + k); if (k === 3 && r.chance(n === 4 ? 0.6 : 0.7)) l[1] = null; return { by: null, t: 'photo', l }; }); return says.some(s => s.l.filter(p => p !== null).length < 2 && s.l.length < 3) ? null : { says, r: {} }; },
    skip: l => l < 5 ? 0.67 : 0, check: d => L.parts(d).filter(i => L.count(d, i) === 1).length <= (d.people.length < 5 ? 1 : 0) && (d.people.length < 6 || slow(d, 6)),      // four people: one photo may be more than is needed, or there would be only one way to lay two of them
   
    why(d, a) { for (let i = 0; i < d.says.length; i++) for (let j = i + 1; j < d.says.length; j++) { const p = d.says[i].l.find(x => x !== null && d.says[j].l.includes(x)); if (p !== undefined) return `${name(d, p)} is on two photos. Lay them over each other there, and the queue grows.`; } return 'Where one photo hides somebody, another one shows who it can be. Lay them side by side until the line is full.'; }
  });
  add('closer', [3, 9], 'As far from one as from the other means exactly in the middle.', {
    n: people, held: true, mid: [[2, 3], [5, 4], [12, 5]], spare: false,
    make(r, b) {
      const { z, n } = b, dist = (p, q) => Math.abs(z.indexOf(p) - z.indexOf(q)), who = r.shuffle(z).slice(0, n < 5 ? r.pick([3, 4]) : n - r.pick([0, 1, 1])), sure = r.pick([1, 1, 2]);
      const says = who.map((p, j) => { if (j < sure) return tell(r, z, p, n < 6 ? ['first', 'last', 'notfirst', 'notlast', 'later', 'earlier'] : ['later', 'earlier', 'next', 'gap', 'notfirst', 'notlast']); const o = r.shuffle(z.filter(q => q !== p)), pairs = o.flatMap((x, i) => o.slice(i + 1).map(y => [x, y])), eq = pairs.filter(([x, y]) => dist(p, x) === dist(p, y)); if (eq.length && r.chance(n < 6 ? 0.75 : 0.85)) { const [x, y] = r.pick(eq); return { by: p, t: 'equal', a: p, b: x, c: y }; } const [x, y] = r.pick(pairs.filter(q => dist(p, q[0]) !== dist(p, q[1]))); return dist(p, x) < dist(p, y) ? { by: p, t: 'closer', a: p, b: x, c: y } : { by: p, t: 'closer', a: p, b: y, c: x }; }), l = lean(r, b.d, says, 4);
      return l && { says: l, r: {} };
    },
    check: d => d.says.some(s => s.t === 'equal') && L.parts(d).every(i => L.count(d, i) > 1) && (d.people.length < 6 || slow(d, 8)), skip: l => l > 7 ? 0.45 : 0,
    why(d) { const s = d.says.find(x => x.t === 'equal'); return `${name(d, s.a)} is as far from ${name(d, s.b)} as from ${name(d, s.c)}. So ${name(d, s.a)} stands exactly in the middle between them.`; }
  });
  add('tiles', [3, 9], 'Side by side means two colours. The tiles count in twos.', {
    n: people, held: true, mid: [[4, 4], [15, 5], [24, 5]], set: 'tiles', chat: 1, spare: false, ask: 'Dark and light tiles take turns. Who stands where?',
    make(r, b) {
      const { z, n } = b, says = r.shuffle(z).slice(0, n - r.int(2)).map((p, j) => { const i = z.indexOf(p), q = r.pick(z.filter(x => x !== p)); return j < 2 || r.chance(0.35) ? r.chance(n < 6 ? 0.45 : 0.25) ? { by: p, t: i % 2 ? 'light' : 'dark', a: p } : { by: p, t: (i - z.indexOf(q)) % 2 ? 'other' : 'same', a: p, b: q } : tell(r, z, p, n < 6 ? ['later', 'earlier', 'mid', 'notfirst', 'notlast', 'next'] : ['later', 'earlier', 'mid', 'next', 'behind', 'ahead', 'gap']); }), l = lean(r, b.d, says, 4);
      return l && { says: l, r: {} };
    },
    check: d => d.says.filter(s => ['dark', 'light', 'same', 'other'].includes(s.t)).length >= 2 && L.parts(d).every(i => L.count(d, i) > 1) && (d.people.length < 6 || slow(d, 8)), skip: l => l > 7 ? 0.45 : 0,
    why(d, a) { const dark = a.filter((p, i) => i % 2 === 0); return `Sort them by colour first. The dark tiles are places ${list(range(a.length).filter(i => i % 2 === 0).map(i => i + 1))}, and only ${names(d, dark)} fit there.`; }
  });
  add('ends', [3, 9], 'As many before me as behind you: from the front I stand where you stand from the back.', {
    n: people, held: true, mid: [[2.2, 3], [6, 4], [27, 5]], spare: false,
    make(r, b) {
      const { z, n } = b, back = q => n - 1 - z.indexOf(q), who = r.shuffle(z).slice(0, n < 5 ? r.pick([3, 4]) : n - r.pick([0, 1, 1])), plain = n < 6 ? 2 : 1;
      const says = who.map((p, j) => {
        const i = z.indexOf(p); if (j < plain && r.chance(n < 6 ? 0.8 : 1)) return tell(r, z, p, n < 5 ? ['first', 'last', 'notfirst', 'notlast', 'later', 'earlier', 'next'] : n < 6 ? ['notfirst', 'notlast', 'later', 'earlier', 'next', 'behind', 'ahead'] : ['later', 'earlier', 'next', 'apart', 'gap']);
        const q = z[n - 1 - i]; if (r.chance(q === p ? 0.25 : 0.55)) return { by: p, t: 'mirror', a: p, b: q }; const o = r.pick(z.filter(x => back(x) !== i && (x !== p || r.chance(0.6)))); return i > back(o) ? { by: p, t: 'morefront', a: p, b: o } : { by: p, t: 'moreback', a: p, b: o };
      }), l = lean(r, b.d, says, 4);
      return l && { says: l, r: {} };
    },
    check: d => d.says.some(s => s.t === 'mirror' && s.a !== s.b) && d.says.filter(s => ['mirror', 'morefront', 'moreback'].includes(s.t)).length >= (d.people.length < 5 ? 1 : d.people.length < 6 ? 2 : 3) && L.parts(d).every(i => L.count(d, i) > 1) && (d.people.length < 6 || slow(d, 6)),
    why(d, a) { const s = d.says.find(x => x.t === 'mirror' && x.a !== x.b); return `As many before ${name(d, s.a)} as behind ${name(d, s.b)}: their places mirror each other, the first goes with the last. Here they are ${a.indexOf(s.a) + 1} and ${a.indexOf(s.b) + 1}.`; }
  });
})();
