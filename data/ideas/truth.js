/* Ideas for Truth-tellers. An idea deals out sentences; `deal` below keeps trying until exactly what is wanted comes out:
   one certain answer (or, now and then, somebody who can't be known), a first person who lies half of the time, a spare sentence or none. */
(function () {
  'use strict';
  const TR = globalThis.TR, P = TR.places.truth, K = TR.truth;
  const NAMES = ['Ada', 'Ari', 'Bo', 'Cem', 'Dao', 'Dina', 'Eli', 'Eun', 'Fay', 'Gio', 'Hana', 'Ida', 'Ivo', 'Jin', 'Juno', 'Kai', 'Kofi', 'Lea', 'Lin', 'Mika', 'Mio', 'Nia', 'Noor', 'Oto', 'Omar', 'Pia', 'Raj', 'Rui', 'Sol', 'Sami', 'Tam', 'Timo', 'Uma', 'Vera', 'Wen', 'Yara', 'Yuki', 'Zoe', 'Zuri'];
  const THINGS = ['hat', 'glasses', 'bag', 'scarf'];
  const wear = { hat: 'a hat', glasses: 'glasses', bag: 'a bag', scarf: 'a scarf' };
  const lies = p => ({ t: 'lies', p }), never = p => ({ t: 'never', p }), two = (t, a, b) => ({ t, a, b }), num = (t, k) => ({ t, k }), would = (p, s) => ({ t: 'would', p, s });
  const quiet = { t: 'quiet' };
  const about = (r, p) => r.chance(0.6) ? lies(p) : never(p);
  const name = (d, p) => d.people[p].name;
  const not = m => m === 'T' ? 'never lies' : 'lies';

  function people(r, n) {
    const out = [], hairs = r.sample(K.hairs, n), cols = r.sample([0, 1, 2, 3], n);
    for (const x of r.shuffle(NAMES)) if (out.length < n && (n < 4 || x.length < 4 && x !== 'Wen') && !out.some(o => o.name[0] === x[0])) out.push({ name: x, hair: hairs[out.length], col: cols[out.length], has: [] });
    return out;
  }
  /** Something to look at: who has what. `who` is a list of places in the row, or nothing for chance. */
  function dress(r, d, f, who) { d.people.forEach((x, i) => { const on = who ? who.includes(i) : r.chance(0.5); if (on && !x.has.includes(f)) x.has.push(f); }); }
  /** A sentence about looks, true or false, about somebody else. */
  function look(r, d, by, truth) {
    const p = r.pick(d.people.map((_, i) => i).filter(i => i !== by)), f = r.pick(THINGS);
    if (!d.people.some(x => x.has.includes(f))) dress(r, d, f);
    const no = r.chance(0.35), want = truth === undefined ? r.chance(0.5) : truth, has = want !== no, x = d.people[p];
    if (d.fixed && d.fixed.includes(p + f)) return { t: 'look', p, f, no: x.has.includes(f) !== want };
    if (has !== x.has.includes(f)) x.has = has ? x.has.concat(f) : x.has.filter(y => y !== f);
    d.fixed = (d.fixed || []).concat(p + f);
    return { t: 'look', p, f, no };
  }
  const others = (n, i) => Array.from({ length: n }, (_, j) => j).filter(j => j !== i);

  /** o: { n, make(r, d, roles, level) fills d.says (and d.sign), why(d, answer, path, roles), check?(d, sols, answer) } */
  function deal(o) {
    return function (r, level) {
      const n = o.n || 3, late = level >= 5, open = late && r.chance(1 / 6), spare = late && r.chance(0.21), lead = r.chance(0.5), fool = o.flat ? lead && r.chance(0.88) : r.chance(late ? 0.68 : 0.6), plain = r.chance(0.3), gull = r.chance(0.65);
      for (let i = 0; i < 700; i++) {
        const d = { people: people(r, n), says: [], sign: null }, roles = r.shuffle(others(n, -1));
        o.make(r, d, roles, level, spare); delete d.fixed;
        if (d.says.length < n || d.people.some(x => x.has.length > 2)) continue;
        const sols = K.solve(d), full = (1 << n) - 1;
        if (!sols.length || sols.includes(0) || sols.includes(full)) continue;       // "some lie, some don't" must never be needed
        const answer = K.marks(d, sols), q = answer.filter(x => x === '?').length;
        if (open ? !q || q > n - 1 || sols.length > 3 : q) continue;
        if (late && !open && K.parts(d).some(p => p !== 'sign' && d.says[p].t !== 'quiet' && TR.same(K.solve(d, p), sols)) !== spare) continue;
        if (d.sign && TR.same(K.solve(d, 'sign'), sols)) continue;                      // the sign must be needed
        const looks = d.says.filter(s => s.t === 'look').length;
        if (looks > (o.looks || 1) || new Set(d.says.map(s => JSON.stringify(s))).size < n && r.chance(0.7)) continue;
        const believed = o.trap ? o.trap(d) || K.believe(d) : K.believe(d), wrong = !sols.some(m => TR.same(K.marks(d, [m]), believed));
        if (!open && (answer[0] === 'L') !== lead) continue;                              // nobody can win by "the first one lies"
        if (!open && !o.trap && i < (o.flat ? 700 : 500) && wrong !== fool) continue;                      // believing everybody from the top must fail more often than not
        if (!open && level > 2 && !plain && i < 350 && TR.same(goOn(d, 'L'), answer)) continue;       // … and go on from there with the short sentences only
        if (!open && o.trap && TR.same(K.believe(d), answer) === gull) continue;       // here reading from the top must not be enough either
        const path = K.path(d, sols); if (o.check && !o.check(d, sols, answer, path, roles, level)) continue;
        const work = path.reduce((s, x) => s + x.by.length * x.by.length, 0) + (open ? 3 : 0);
        d.why = open ? unknown(d, answer) : o.why(d, answer, path, roles);
        return { ask: d.sign ? K.ASKSIGN : K.ASK, data: d, answer, trap: wrong && !open ? { move: 'fits', answer: believed } : null, d: TR.clamp(0.25 + (work - n) / (n * 3), 0.05, 0.95) };
      }
      return null;
    };
  }
  /** Settles the first person by a guess and follows only "X lies" and "X never lies". Who is left never lies. */
  function goOn(d, v) {
    const m = d.people.map(() => null), not1 = x => x === 'T' ? 'L' : 'T'; m[0] = v;
    for (let k = 0; k < 4; k++) d.says.forEach((s, i) => { if (s.t !== 'lies' && s.t !== 'never') return; const f = s.t === 'lies' ? not1 : x => x; if (m[i] && !m[s.p]) m[s.p] = f(m[i]); else if (m[s.p] && !m[i]) m[i] = f(m[s.p]); });
    return m.map(x => x || 'T');
  }
  const list = x => x.length < 2 ? x.join('') : x.slice(0, -1).join(', ') + ' and ' + x[x.length - 1];
  function unknown(d, a) {
    const k = a.map((x, i) => x === '?' ? null : `${name(d, i)} ${not(x)}`).filter(Boolean);
    return `More than one way fits everything. Only this is the same in all of them: ${list(k)}.`;
  }
  /** The first person that can be settled, and by what. */
  function first(d, a, path) {
    const s = path[0], p = s.p, by = s.by.filter(i => i !== 'sign');
    if (s.by.length === 1 && d.says[p] && by[0] === p && d.says[p].t === 'look') return seen(d, p, a) + ' The others follow from that.';
    if (s.by.length === 1) return `Start with what ${name(d, by[0])} says: it only works if ${name(d, p)} ${not(a[p])}. The others follow from that.`;
    return `Try ${name(d, p)} both ways: if ${name(d, p)} ${a[p] === 'T' ? 'lies' : 'never lies'}, the sentences can’t all be right. The others follow from that.`;
  }
  const seen = (d, p, a) => `You can check what ${name(d, p)} says by looking: it is ${a[p] === 'T' ? 'true' : 'false'}. So ${name(d, p)} ${not(a[p])}.`;

  const add = (id, lv, say, o) => P.ideas.push({ id, lv, say, draw: deal(o) });

  /* 1–2: each speaks about one other */
  add('eye', [1, 2], 'One sentence can be checked by looking. Start there, whoever speaks first.', {
    flat: true,
    make(r, d, [a, b, c]) { d.says[a] = look(r, d, a); d.says[b] = about(r, a); d.says[c] = about(r, a); },
    why: (d, a, path, [x]) => seen(d, x, a) + ' The other two talk about ' + name(d, x) + '.'
  });
  add('chain', [1, 2], 'The sentence you can check is the last link of a chain. Walk it back.', {
    make(r, d, [a, b, c]) { d.says[a] = look(r, d, a); d.says[b] = about(r, a); d.says[c] = about(r, b); },
    check: (d, s, a, p, [x], level) => level === 1 || x !== 0,
    why: (d, a, path, [x, y, z]) => `${seen(d, x, a)} Then ${name(d, y)}, then ${name(d, z)}.`
  });
  add('known', [1, 2], 'The sign tells one of them. The others hang on that one.', {
    flat: true,
    make(r, d, [a, b, c], level) { d.sign = r.chance(0.6) ? lies(a) : never(a); d.says[a] = about(r, r.pick([b, c])); d.says[b] = about(r, level === 1 ? a : r.pick([a, c])); d.says[c] = about(r, level === 1 ? r.pick([a, b]) : b); },
    why: (d, a, path, [x, y, z]) => { const s = d.says[x], w = name(d, s.p), other = s.p === y ? z : y; return `The sign settles ${name(d, x)}, so what ${name(d, x)} says is ${a[x] === 'T' ? 'true' : 'false'}: ${w} ${not(a[s.p])}. Then ${name(d, other)}.`; }
  });
  add('clash', [1, 2], 'Two say the opposite about the same person. Your eyes decide between them.', {
    looks: 2,
    make(r, d, [a, b, c]) { const s = look(r, d, a); if (s.p === b) { d.says = []; return; } d.says[a] = s; d.says[b] = { t: 'look', p: s.p, f: s.f, no: !s.no }; d.says[c] = about(r, r.pick([a, b])); },
    why: (d, a, path, [x, y, z]) => { const t = a[x] === 'T' ? x : y, l = t === x ? y : x; return `${name(d, x)} and ${name(d, y)} say the opposite. Look at ${name(d, z)}: ${name(d, t)} is right, ${name(d, l)} lies. Then ${name(d, z)}.`; }
  });
  add('twohalves', [1, 2], 'Two things in one sentence: if your eyes refute one of them, all of it is false.', {
    make(r, d, [a, b, c], level) {
      const f = r.pick(THINGS), no = r.chance(0.35), wrong = r.chance(0.7); dress(r, d, f); const x = d.people[b], on = wrong === no; x.has = on ? [...new Set(x.has.concat(f))] : x.has.filter(y => y !== f); d.fixed = [b + f];
      d.says[a] = { t: 'and', p: b, f, no, l: r.chance(0.5) ? 'lies' : 'never' }; d.says[b] = about(r, wrong ? a : c); d.says[c] = wrong || r.chance(0.5) ? about(r, r.pick([a, b])) : look(r, d, c);
    },
    why: (d, a, path, [x, y]) => { const s = d.says[x], ok = d.people[y].has.includes(s.f) !== !!s.no; return ok ? `What you can see of ${name(d, y)} is right. So only the other half counts, and ${name(d, x)} ${not(a[x])}.` : `${name(d, y)} ${d.people[y].has.includes(s.f) ? 'has' : 'doesn’t have'} ${wear[s.f]}, so the whole sentence is false: ${name(d, x)} lies. The others follow from that.`; }
  });
  /* 3–4: someone speaks about two */
  add('alike', [3, 4], 'Who says "you and I are alike" has told you about you, liar or not.', {
    make(r, d, [a, b, c], level) { d.says[a] = two(r.chance(0.5) ? 'alike' : 'differ', b, a); d.says[b] = r.chance(0.5) ? about(r, c) : about(r, a); d.says[c] = level === 4 && r.chance(0.5) ? two(r.pick(['both', 'none']), a, b) : about(r, r.pick([a, b])); },
    why: (d, a, path, [x, y]) => `Whether ${name(d, x)} lies or not, that sentence about two only works if ${name(d, y)} ${not(a[y])}. The rest follows from ${name(d, y)}.`
  });
  add('both', [3, 4], 'Nobody honest can say "we both lie".', {
    flat: true,
    make(r, d, [a, b, c], level) { d.says[a] = two(r.chance(0.6) ? 'both' : 'some', b, a); d.says[b] = about(r, c); d.says[c] = level === 4 && r.chance(0.4) ? two(r.pick(['alike', 'differ']), a, b) : about(r, r.pick([a, b])); },
    why: (d, a, path, [x, y]) => d.says[x].t === 'both' ? `Someone who never lies can’t say “we both lie”. So ${name(d, x)} lies, and then ${name(d, y)} doesn’t.` : `If ${name(d, x)} lied, the sentence about the two would be true. So ${name(d, x)} never lies, and ${name(d, y)} does.`
  });
  add('half', [3, 4], 'A sentence about two is false as soon as one half of it is.', {
    make(r, d, [a, b, c], level) { d.says[a] = two(r.pick(['both', 'none', 'none', 'differ']), b, c); d.says[b] = level === 3 && r.chance(0.5) ? look(r, d, b) : about(r, r.pick([a, c])); d.says[c] = about(r, r.pick([a, b])); },
    why: (d, a, path) => first(d, a, path)
  });
  /* 5–6: a sign about everybody */
  const mirror = (d, s) => { const w = K.solve(d, 'sign'), full = (1 << d.people.length) - 1; return w.length === 2 && w[0] === (w[1] ^ full); };
  add('count', [5, 6], 'Every story here has a mirror story, all turned round. The number on the sign picks one.', {
    make(r, d, [a, b, c], level, spare) { d.sign = num('count', r.pick([1, 2, 2])); for (const i of [a, b, c]) d.says[i] = r.chance(0.72) ? about(r, r.pick(others(3, i))) : r.chance(0.6) ? two(r.pick(['alike', 'differ']), ...others(3, i)) : look(r, d, i); if (!spare) d.says[c] = quiet; },
    why: (d, a, path) => mirror(d) ? `Without the sign two ways work, one the other turned round. Only one of them has ${d.sign.k === 1 ? 'one liar' : 'two liars'}.` : first(d, a, path)
  });
  add('hats', [5, 6], 'Every liar wears a hat, but not everyone with a hat lies.', {
    make(r, d, [a, b, c], level, spare) {
      const f = r.pick(THINGS), turn = r.chance(0.35); d.sign = { t: turn ? 'haveLie' : 'liarsHave', f };
      dress(r, d, f, turn ? [a] : r.chance(0.8) ? [a, b] : [a]); d.fixed = [0, 1, 2].map(i => i + f);
      for (const i of [a, b, c]) d.says[i] = r.chance(0.55) ? about(r, r.pick(others(3, i))) : r.chance(0.5) ? num('count', r.pick([1, 2])) : two(r.pick(['alike', 'differ', 'both']), ...others(3, i));
      if (!spare) d.says[r.pick([a, b, c])] = quiet;
    },
    trap: d => d.people.map(x => x.has.includes(d.sign.f) ? 'L' : 'T'),
    check: (d, s, a) => d.sign.t === 'haveLie' ? d.people.some((x, i) => a[i] === 'L' && !x.has.includes(d.sign.f)) || a.includes('?') : a.some((x, i) => x === 'T' && d.people[i].has.includes(d.sign.f)) || a.includes('?'),
    why(d, a) {
      const f = d.sign.f, w = wear[f], on = i => d.people[i].has.includes(f);
      if (d.sign.t === 'liarsHave') { const free = a.map((_, i) => i).filter(i => !on(i)); return `Without ${w} you can’t be a liar: ${list(free.map(i => name(d, i)))} never ${free.length > 1 ? 'lie' : 'lies'}. But having ${w} proves nothing.`; }
      const [x] = a.map((_, i) => i).filter(on), y = a.findIndex((m, i) => m === 'L' && !on(i)); return `${name(d, x)} has ${w} and lies. But the sign doesn’t say that the others don’t: ${name(d, y)} lies too.`;
    }
  });
  /* 7–8: what one would say of another */
  add('would', [7, 8], 'What a liar says that another would say comes out turned round, twice if the other lies too.', {
    make(r, d, [a, b, c]) { d.says[a] = would(b, about(r, c)); d.says[b] = r.chance(0.35) ? look(r, d, b) : about(r, r.pick([a, c])); d.says[c] = r.chance(0.3) ? two(r.pick(['both', 'none', 'differ', 'alike']), a, b) : r.chance(0.35) ? would(r.pick([a, b]), about(r, r.pick([a, b]))) : about(r, r.pick([a, b])); },
    check: (d, s, a, p, r2, level) => p.some(x => x.by.length > 1) || level === 7 || a.includes('?'),
    why(d, a, path, [x, y, z]) { const n = (a[x] === 'L') + (a[y] === 'L'); return n === 0 ? `Neither ${name(d, x)} nor ${name(d, y)} lies, so the sentence about ${name(d, z)} arrives as it is.` : n === 1 ? `One of ${name(d, x)} and ${name(d, y)} lies, so the sentence about ${name(d, z)} arrives turned round.` : `${name(d, x)} and ${name(d, y)} both lie. The sentence about ${name(d, z)} is turned round twice, and right again.`; }
  });
  add('oneself', [7, 8], 'Everybody says "I never lie", even a liar.', {
    make(r, d, [a, b, c]) { d.says[a] = would(b, r.pick([never(b), lies(b), never(a), lies(a), lies(a)])); d.says[b] = r.chance(0.75) ? about(r, c) : two(r.pick(['both', 'alike', 'differ']), a, c); d.says[c] = r.chance(0.6) ? about(r, r.pick([a, b])) : two(r.pick(['both', 'alike', 'none']), a, b); },
    why(d, a, path, [x, y]) {
      const s = d.says[x].s;
      if (s.p === y) return s.t === 'never' ? `Everybody would say “I never lie”, liar or not. So what ${name(d, x)} says is true.` : `Nobody would ever say “I lie”, liar or not. So what ${name(d, x)} says is false.`;
      return `Try ${name(d, x)} as a liar and as honest: both times that sentence only works if ${name(d, y)} ${not(a[y])}.`;
    }
  });
  /* 9–10: four people, one speaks about all */
  const some = (r, d, i, n) => r.chance(0.7) ? about(r, r.pick(others(n, i))) : r.chance(0.75) ? two(r.pick(['both', 'alike', 'differ', 'none']), ...r.sample(others(n, i), 2)) : look(r, d, i);
  add('four', [9, 10], 'Try the number: only one count of liars can live with all four sentences.', {
    n: 4,
    make(r, d, roles) { const a = roles[0]; d.says[a] = r.chance(0.7) ? num('count', r.pick([1, 2, 3])) : num('least', r.pick([2, 3])); for (const i of roles.slice(1)) d.says[i] = some(r, d, i, 4); },
    check: (d, s, a, p, r2, level) => level === 9 || p.some(x => x.by.length > 1) || a.includes('?'),
    why(d, a) { const l = a.map((x, i) => x === 'L' ? name(d, i) : null).filter(Boolean); return `Count with every guess: only ${l.length === 1 ? 'one liar works' : ['', '', 'two', 'three'][l.length] + ' liars work'} for all four sentences, and that is ${list(l)}.`; }
  });
  add('even', [9, 10], 'Who says "exactly two or all four of us lie" has told you about the other three, liar or not.', {
    n: 4,
    make(r, d, roles) { const a = roles[0]; d.says[a] = num('either', r.pick([1, 2])); for (const i of roles.slice(1)) d.says[i] = some(r, d, i, 4); },
    check: (d, s, a, p, r2, level) => level === 9 || p.some(x => x.by.length > 1) || a.includes('?'),
    why(d, a, path, [x]) { const odd = a.filter((m, i) => m === 'L' && i !== x).length % 2; return `Whether ${name(d, x)} lies or not, that sentence needs ${odd ? 'one or all three' : 'none or two'} of the others to lie. Then the rest fits only one way.`; }
  });
  /* 11–12: what one would say another would say */
  add('relay', [11, 12], 'Every liar on the way turns the sentence round. Two liars turn it back.', {
    make(r, d, [a, b, c]) { d.says[a] = would(b, would(c, r.chance(0.75) ? about(r, r.pick([a, b, c])) : { t: 'look', p: r.pick([a, b, c]), f: 'hat', no: r.chance(0.4) })); if (d.says[a].s.s.t === 'look') { dress(r, d, 'hat'); d.fixed = [0, 1, 2].map(i => i + 'hat'); } d.says[b] = r.chance(0.7) ? about(r, r.pick([a, c])) : would(r.pick([a, c]), about(r, r.pick([a, b, c]))); d.says[c] = r.chance(0.5) ? about(r, r.pick([a, b])) : two(r.pick(['both', 'alike', 'differ', 'none']), a, b); },
    check: (d, s, a, p, [x, y, z]) => d.says[x].s.s.p !== x || d.says[x].s.s.t === 'look',
    why(d, a, path, [x, y, z]) { const n = [x, y, z].filter(i => a[i] === 'L').length; return `${['No liar', 'One liar', 'Two liars', 'Three liars'][n]} on the way from ${name(d, x)} to ${name(d, z)}: the sentence at the end arrives ${n % 2 ? 'turned round' : n ? 'turned twice, so as it was' : 'as it was'}.`; }
  });
  add('loop', [11, 12], 'A detour that comes back to the speaker cancels the speaker out.', {
    make(r, d, [a, b, c]) { d.says[a] = r.chance(0.6) ? would(b, would(c, about(r, a))) : would(b, would(a, about(r, c))); d.says[b] = r.chance(0.6) ? about(r, r.pick([a, c])) : two(r.pick(['both', 'none', 'differ', 'alike']), a, c); d.says[c] = r.chance(0.6) ? about(r, r.pick([a, b])) : two(r.pick(['both', 'none', 'differ', 'alike']), a, b); },
    why(d, a, path, [x, y, z]) { return `Try ${name(d, x)} both ways: it makes no difference. That long sentence only works if ${name(d, y)} and ${name(d, z)} ${a[y] === a[z] ? 'are the same: both lie or neither does' : 'are not the same: one lies'}.`; }
  });

  /* ---------- the opening script ---------- */
  P.script.other = () => ({
    ask: K.ASK, level: 2, sister: 'chain',
    data: { people: [{ name: 'Lea', hair: 'curls', col: 0, has: ['glasses'] }, { name: 'Omar', hair: 'crop', col: 2, has: [] }, { name: 'Yuki', hair: 'bob', col: 1, has: ['hat'] }],
      says: [lies(1), { t: 'look', p: 2, f: 'hat', no: false }, lies(0)], sign: null,
      why: 'You can check what Omar says by looking: Yuki has a hat. So Omar never lies, Lea lies, and Yuki is right about Lea.' },
    answer: ['L', 'T', 'T'], trap: { move: 'fits', answer: ['T', 'L', 'L'] }
  });
})();
