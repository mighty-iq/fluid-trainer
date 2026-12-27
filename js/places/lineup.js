/* The queue: up to six people in one line, worked out from the one sentence each of them says. Everybody tells the truth, unless the board says otherwise.

   item.data = { set: 'queue' | 'lift' | 'stairs' | 'bench' | 'tiles', people: [{ name, hair, col, has: ['hat'], tall? }],
                 says: [{ by, t, … } | { by, chat }] in the order of the people (by: null = a photo instead of a sentence), sign: clue | null, note: a rule in words | null,
                 old: [[people], …] | null (how they stood before), wrong: so many sentences are false, swap: [a, b] | null, lamp: the place next to the lamp, key: [the clues to start with], why }
   answer    = the people by number, front first: [2, 0, 3, 1]
   work      { line: [somebody or null, …], hand: who is picked up, spot: a free place that waits for somebody }

   THE CLUE TABLE (TR.lineup.table) serves this place and Who has what: one way to say each clue, one reading.
     say(c, w)               the sentence, without its full stop; w writes "I'm / Ada is", "me / Ada" and "stands / sits / stood"
     is(c, at, n, d)         true or not; at[p] = place of p, 0 = front
     miss(c, at, n, d, w)    what is so instead, when it isn't true
   c.when: 'in' | 'out' (the lift: the order turned round) · 'was' | 'now' (before and after two of them swapped) · 'came' (told afterwards, so in the past) */
(function () {
  'use strict';
  const TR = globalThis.TR, K = TR.truth, L = TR.lineup = {}, esc = TR.esc;
  const NUM = L.num = ['no', 'one', 'two', 'three', 'four', 'five', 'six'], range = L.range = n => Array.from({ length: n }, (_, i) => i);
  const list = L.list = x => x.length < 2 ? x.join('') : x.slice(0, -1).join(', ') + ' and ' + x[x.length - 1];
  const cap = L.cap = s => s[0].toUpperCase() + s.slice(1), many = L.many = k => k === 1 ? 'one person' : k ? NUM[k] + ' people' : 'nobody';

  /* ---------- how much room a text takes ---------- */
  const EM = {}; for (const [w, letters] of [[0.3, ' '], [0.35, 'ijl.,’:!'], [0.4, 'f'], [0.45, 'r'], [0.5, 'ctIJ'], [0.55, 'szEFL'], [0.65, 'ADGHNOQUVY'], [0.8, 'wM'], [0.85, 'm'], [0.95, 'W']]) for (const c of letters) EM[c] = w;
  /** How many lines this text needs in a room of so many em, in our typeface. heads: names that carry a small head. */
  L.lines = function (text, room, heads) {
    let n = 1, x = 0;
    for (const word of text.split(' ')) { let w = heads && heads.includes(word.replace(/(’s)?[.,:]*$/, '')) ? 1.56 : 0; for (const c of word) w += EM[c] || 0.6; if (x && x + 0.3 + w > room) { n++; x = w; } else x += (x ? 0.3 : 0) + w; }
    return n;
  };

  /* ---------- people ---------- */
  L.names = ['Ada', 'Ari', 'Bo', 'Cem', 'Dao', 'Dina', 'Eli', 'Eun', 'Fay', 'Gio', 'Hana', 'Ida', 'Ivo', 'Jin', 'Juno', 'Kai', 'Kofi', 'Lea', 'Lin', 'Mika', 'Mio', 'Nia', 'Noor', 'Oto', 'Omar', 'Pia', 'Raj', 'Rui', 'Sol', 'Sami', 'Tam', 'Timo', 'Uma', 'Vera', 'Yara', 'Yuki', 'Zoe', 'Zuri'];
  /** n people with different first letters and different hair. */
  L.people = function (r, n) {
    const out = [], hairs = r.sample(K.hairs, n), cols = r.shuffle([0, 1, 2, 3]).concat(r.shuffle([0, 1, 2, 3]));
    for (const x of r.shuffle(L.names)) if (out.length < n && (n < 4 || x.length < 4) && !out.some(o => o.name[0] === x[0])) out.push({ name: x, hair: hairs[out.length], col: cols[out.length], has: [] });
    return out;
  };
  const CALM = '<path d="M28 41.500c2.5 2 5.5 2 8 0" fill="none" stroke="currentColor"/>', CROSS = '<path d="M27 44.500c2.500-4 7.500-4 10 0M21.500 24.500l7 3M42.500 24.500l-7 3" fill="none" stroke="currentColor"/>';
  /** Somebody with a face: null calm · 'ok' pleased · 'no' cross. head: only the head. */
  L.face = (x, mood, head) => { const s = K.person(x, mood === 'ok' ? 'T' : null, head); return mood === 'no' ? s.replace(CALM, CROSS) : s; };

  /* ---------- the clue table ---------- */
  const who = (at, i) => at.indexOf(i), gap = (a, b, at) => at[a] - at[b], far = (a, b, at) => Math.abs(at[a] - at[b]);
  const order = (a, b, w) => `${w.o(a)} ${w.one} ${w.low || 'before'} ${w.o(b)}`;      // a before b; on a staircase the front is below
  /** What stands between two of them. */
  const apart = (a, b, at, w) => { const m = at.map((x, p) => p).filter(p => (at[p] - at[a]) * (at[p] - at[b]) < 0); return m.length ? `${m.length === 1 ? w.o(m[0]) : many(m.length)} ${m.length === 1 ? w.one : w.more} between ${w.o(a)} and ${w.o(b)}` : `${w.o(a)} and ${w.o(b)} ${w.near}`; };
  const hat = (d, p) => d.people[p].has.includes('hat'), hatText = d => d.people.map((x, p) => hat(d, p) ? 1 : 0).join('');
  const hatsBefore = (d, at, a) => { let k = 0; for (let p = 0; p < at.length; p++) if (at[p] < at[a] && hat(d, p)) k++; return k; };
  /** Whom somebody in this line sees in front of them: everybody, or, where people differ in height, whoever isn't hidden by somebody taller. */
  L.view = (d, at, a) => range(at.length).filter(q => sees(d, at, a, q));
  const sees = (d, at, a, q) => { if (at[q] >= at[a]) return false; const t = d.people[q].tall || 0; for (let m = 0; m < at.length; m++) if (at[m] < at[a] && at[m] > at[q] && (d.people[m].tall || 0) > t && !(d.over && d.people[m].tall < d.people[a].tall)) return false; return true; };
  const seen = (d, at, a) => { let k = 0; for (let q = 0; q < at.length; q++) if (sees(d, at, a, q)) k++; return k; };
  const tallText = d => d.people.map(x => x.tall || 0).join('.') + (d.over ? 'over' : '');
  /** The first two neighbours who both have a hat (on) or both have none. */
  const twins = (d, at, on) => { for (let i = 0; i + 1 < at.length; i++) { const a = who(at, i), b = who(at, i + 1); if (hat(d, a) === on && hat(d, b) === on) return [a, b]; } return null; };
  /* First come, first served. Whom somebody met on arrival came just before them, and those people were all there together. What is wrong with that in this order? */
  const met = (c, at, d, w) => {
    const k = c.l.length, me = at[c.a], say = f => w ? f() : true;
    if (k > me) return say(() => me ? `only ${many(me)} came before ${w.o(c.a)}` : `${w.o(c.a)} came first`);
    for (let i = 1; i <= k; i++) { const p = who(at, me - i); if (!c.l.includes(p)) return say(() => `${w.o(p)} came just before ${i === 1 ? w.o(c.a) : list(range(i - 1).map(j => w.o(who(at, me - i + 1 + j))).concat(w.o(c.a)))}`); }
    for (let i = 1; i < k; i++) { const p = who(at, me - i), s = d.says.find(x => x.by === p && x.t === 'met'); if (s && s.l.length < k - i) return say(() => `${w.o(who(at, me - k))} was still here when ${w.o(p)} came`); }
    return null;
  };
  const bench = (c, at, w) => { const g = at[c.b] - at[c.a], left = c.t === 'left' || c.t === 'farleft'; return (g > 0) === left ? apart(c.a, c.b, at, w) : `${w.o(c.b)} sits on ${w.o(c.a)}’s ${g > 0 ? 'left' : 'right'}`; };
  const strip = (l, at) => { const f = l.findIndex(p => p !== null), s = at[l[f]] - f; return s >= 0 && s + l.length <= at.length && l.every((p, i) => p === null || at[p] === s + i); };
  /** How many stand before the one and behind the other. */
  const ends = (c, at, n, w) => `${many(at[c.a])} ${at[c.a] < 2 ? w.one : w.more} before ${w.o(c.a)} and ${many(n - 1 - at[c.b])} behind ${w.o(c.b)}`;
  const T = L.table = {
    behind: { say: (c, w) => `${w.be(c.a)} right behind ${w.o(c.b)}`, is: (c, at) => gap(c.a, c.b, at) === 1, miss: (c, at, n, d, w) => at[c.a] < at[c.b] ? order(c.a, c.b, w) : apart(c.a, c.b, at, w) },
    ahead: { say: (c, w) => `${w.be(c.a)} right before ${w.o(c.b)}`, is: (c, at) => gap(c.b, c.a, at) === 1, miss: (c, at, n, d, w) => at[c.a] > at[c.b] ? order(c.b, c.a, w) : apart(c.a, c.b, at, w) },
    later: { say: (c, w) => `${w.be(c.a)} somewhere behind ${w.o(c.b)}`, is: (c, at) => at[c.a] > at[c.b], miss: (c, at, n, d, w) => order(c.a, c.b, w) },
    earlier: { say: (c, w) => `${w.be(c.a)} somewhere before ${w.o(c.b)}`, is: (c, at) => at[c.a] < at[c.b], miss: (c, at, n, d, w) => order(c.b, c.a, w) },
    next: { say: (c, w) => `${w.be(c.a)} next to ${w.o(c.b)}`, is: (c, at) => far(c.a, c.b, at) === 1, miss: (c, at, n, d, w) => apart(c.a, c.b, at, w) },
    apart: { say: (c, w) => `${w.be(c.a)} not next to ${w.o(c.b)}`, is: (c, at) => far(c.a, c.b, at) !== 1, miss: (c, at, n, d, w) => apart(c.a, c.b, at, w) },
    mid: { say: (c, w) => `${w.be(c.a)} somewhere between ${w.o(c.b)} and ${w.o(c.c)}`, is: (c, at) => gap(c.a, c.b, at) * gap(c.a, c.c, at) < 0, miss: (c, at, n, d, w) => `${w.o(c.b)} and ${w.o(c.c)} both ${w.more} ${at[c.b] < at[c.a] ? 'before' : 'behind'} ${w.o(c.a)}` },
    both: { say: (c, w) => `${w.be(c.a)} next to ${w.o(c.b)} and next to ${w.o(c.c)}`, is: (c, at) => far(c.a, c.b, at) === 1 && far(c.a, c.c, at) === 1, miss: (c, at, n, d, w) => apart(c.a, far(c.a, c.b, at) === 1 ? c.c : c.b, at, w) },
    gap: { say: (c, w) => `exactly ${many(c.k)} ${c.k === 1 ? w.one : w.more} between ${w.me === c.b ? 'me' : w.o(c.a)} and ${w.me === c.b ? w.o(c.a) : w.o(c.b)}`, is: (c, at) => far(c.a, c.b, at) === c.k + 1, miss: (c, at, n, d, w) => apart(c.a, c.b, at, w) },
    first: { say: (c, w) => `${w.be(c.a)} first`, is: (c, at) => at[c.a] === 0, miss: (c, at, n, d, w) => `${w.o(who(at, 0))} ${w.is} first` },
    last: { say: (c, w) => `${w.be(c.a)} last`, is: (c, at, n) => at[c.a] === n - 1, miss: (c, at, n, d, w) => `${w.o(who(at, n - 1))} ${w.is} last` },
    notfirst: { say: (c, w) => `${w.be(c.a)} not first`, is: (c, at) => at[c.a] !== 0, miss: (c, at, n, d, w) => `${w.o(c.a)} ${w.is} first` },
    notlast: { say: (c, w) => `${w.be(c.a)} not last`, is: (c, at, n) => at[c.a] !== n - 1, miss: (c, at, n, d, w) => `${w.o(c.a)} ${w.is} last` },
    front: { say: (c, w) => `exactly ${many(c.k)} ${c.k === 1 ? w.one : w.more} before ${w.o(c.a)}`, is: (c, at) => at[c.a] === c.k, miss: (c, at, n, d, w) => `${many(at[c.a])} ${at[c.a] < 2 ? w.one : w.more} before ${w.o(c.a)}` },
    back: { say: (c, w) => `exactly ${many(c.k)} ${c.k === 1 ? w.one : w.more} behind ${w.o(c.a)}`, is: (c, at, n) => n - 1 - at[c.a] === c.k, miss: (c, at, n, d, w) => `${many(n - 1 - at[c.a])} ${n - 1 - at[c.a] < 2 ? w.one : w.more} behind ${w.o(c.a)}` },
    /* what they see: everybody looks to the front */
    hats: { ctx: hatText, say: (c, w) => `${w.see(c.a)} ${NUM[c.k]} ${c.k > 1 ? 'hats' : 'hat'}`, is: (c, at, n, d) => hatsBefore(d, at, c.a) === c.k, miss: (c, at, n, d, w) => { const k = hatsBefore(d, at, c.a); return `${w.see(c.a)} ${NUM[k]} ${k > 1 ? 'hats' : 'hat'}`; } },
    sees: { ctx: tallText, say: (c, w) => `${w.see(c.a)} ${many(c.k)}`, is: (c, at, n, d) => seen(d, at, c.a) === c.k, miss: (c, at, n, d, w) => `${w.see(c.a)} ${many(seen(d, at, c.a))}` },
    seep: { ctx: tallText, say: (c, w) => `${w.see(c.a)} ${w.o(c.b)}`, is: (c, at, n, d) => sees(d, at, c.a, c.b), miss: (c, at, n, d, w) => at[c.b] > at[c.a] ? order(c.a, c.b, w) : `somebody taller hides ${w.o(c.b)}` },
    /* how far they moved, not which way */
    moved: { ctx: d => d.old[0].join('.'), say: (c, w) => c.k ? `${w.me === c.a ? 'I' : w.o(c.a)} moved ${NUM[c.k]} ${c.k > 1 ? 'places' : 'place'}` : `${w.me === c.a ? 'I' : w.o(c.a)} didn’t move`, is: (c, at, n, d) => Math.abs(at[c.a] - d.old[0].indexOf(c.a)) === c.k, miss: (c, at, n, d, w) => T.moved.say({ a: c.a, k: Math.abs(at[c.a] - d.old[0].indexOf(c.a)) }, w) },
    /* on the bench they look at us: their left is our right */
    left: { say: (c, w) => `${w.o(c.b)} sits next to me, on my left`, is: (c, at) => gap(c.b, c.a, at) === 1, miss: (c, at, n, d, w) => bench(c, at, w) },
    right: { say: (c, w) => `${w.o(c.b)} sits next to me, on my right`, is: (c, at) => gap(c.a, c.b, at) === 1, miss: (c, at, n, d, w) => bench(c, at, w) },
    farleft: { say: (c, w) => `${w.o(c.b)} sits somewhere on my left`, is: (c, at) => at[c.b] > at[c.a], miss: (c, at, n, d, w) => bench(c, at, w) },
    farright: { say: (c, w) => `${w.o(c.b)} sits somewhere on my right`, is: (c, at) => at[c.b] < at[c.a], miss: (c, at, n, d, w) => bench(c, at, w) },
    lamp: { ctx: d => String(d.lamp), say: (c, w) => `${w.be(c.a)} next to the lamp`, is: (c, at, n, d) => at[c.a] === d.lamp, miss: (c, at, n, d, w) => `${w.o(who(at, d.lamp))} is next to the lamp` },
    met: { ctx: d => JSON.stringify(d.says.map(s => s.t === 'met' ? s.l : 0)), say: (c, w) => `when I came, ${c.l.length ? `only ${list(c.l.map(w.o))} ${c.l.length > 1 ? 'were' : 'was'}` : 'nobody was'} here`, is: (c, at, n, d) => !met(c, at, d), miss: (c, at, n, d, w) => met(c, at, d, w) },
    /* signs about everybody */
    hatsapart: { ctx: hatText, say: () => 'no two people with a hat stand next to each other', is: (c, at, n, d) => !twins(d, at, true), miss: (c, at, n, d, w) => list(twins(d, at, true).map(w.o)) + ' stand together, both with a hat' },
    bareapart: { ctx: hatText, say: () => 'no two people without a hat stand next to each other', is: (c, at, n, d) => !twins(d, at, false), miss: (c, at, n, d, w) => list(twins(d, at, false).map(w.o)) + ' stand together, both without a hat' },
    /* held back for the measurement: no idea that trains uses these clues */
    closer: { say: (c, w) => `${w.be(c.a)} closer to ${w.o(c.b)} than to ${w.o(c.c)}`, is: (c, at) => far(c.a, c.b, at) < far(c.a, c.c, at), miss: (c, at, n, d, w) => far(c.a, c.b, at) === far(c.a, c.c, at) ? T.equal.say(c, w) : `${w.be(c.a)} closer to ${w.o(c.c)}` },
    equal: { say: (c, w) => `${w.be(c.a)} as far from ${w.o(c.b)} as from ${w.o(c.c)}`, is: (c, at) => far(c.a, c.b, at) === far(c.a, c.c, at), miss: (c, at, n, d, w) => `${w.be(c.a)} closer to ${w.o(far(c.a, c.b, at) < far(c.a, c.c, at) ? c.b : c.c)}` },
    dark: { say: (c, w) => `${w.st(c.a)} on a dark tile`, is: (c, at) => at[c.a] % 2 === 0, miss: (c, at, n, d, w) => T.light.say(c, w) },
    light: { say: (c, w) => `${w.st(c.a)} on a light tile`, is: (c, at) => at[c.a] % 2 === 1, miss: (c, at, n, d, w) => T.dark.say(c, w) },
    same: { say: (c, w) => `${w.o(c.b)} and ${w.i(c.a)} stand on the same colour`, is: (c, at) => far(c.a, c.b, at) % 2 === 0, miss: (c, at, n, d, w) => T.other.say(c, w) },
    other: { say: (c, w) => `${w.o(c.b)} and ${w.i(c.a)} stand on different colours`, is: (c, at) => far(c.a, c.b, at) % 2 === 1, miss: (c, at, n, d, w) => T.same.say(c, w) },
    /* counted from both ends: how many stand before the one, how many behind the other (b can be a) */
    mirror: { say: (c, w) => `as many people ${w.more} before ${w.o(c.a)} as behind ${w.o(c.b)}`, is: (c, at, n) => at[c.a] === n - 1 - at[c.b], miss: (c, at, n, d, w) => ends(c, at, n, w) },
    morefront: { say: (c, w) => `more people ${w.more} before ${w.o(c.a)} than behind ${w.o(c.b)}`, is: (c, at, n) => at[c.a] > n - 1 - at[c.b], miss: (c, at, n, d, w) => ends(c, at, n, w) },
    moreback: { say: (c, w) => `more people ${w.more} behind ${w.o(c.b)} than before ${w.o(c.a)}`, is: (c, at, n) => at[c.a] < n - 1 - at[c.b], miss: (c, at, n, d, w) => ends(c, at, n, w) },
    photo: { say: (c, w) => `a photo shows, from the left: ${c.l.map(p => p === null ? 'somebody hidden' : w.o(p)).join(', ')}`, is: (c, at) => strip(c.l, at), miss: (c, at, n, d, w) => { for (let i = 1, k = null; i <= c.l.length; i++) { const a = c.l[i - 1], b = c.l[i]; if (a !== null) k = i - 1; if (k !== null && b !== null && b !== undefined && at[b] - at[c.l[k]] !== i - k) return at[b] < at[c.l[k]] ? order(b, c.l[k], w) : apart(c.l[k], b, at, w); } return `${w.o(c.l.find(p => p !== null))} is too close to an end`; } }
  };

  /* ---------- all lines, and which of them fit ---------- */
  const PERM = {};
  const perms = L.perms = n => PERM[n] || (PERM[n] = (() => { const out = [], go = (l, rest) => { if (!rest.length) out.push({ line: l, at: places(l) }); rest.forEach((x, i) => go(l.concat(x), rest.filter((_, j) => j !== i))); }; go([], range(n)); return out; })());
  const places = L.places = line => { const at = []; line.forEach((p, i) => { at[p] = i; }); return at; };
  /** The line at the moment a clue speaks about. */
  const moment = L.moment = (d, c, at) => c.when === 'out' ? at.map(x => at.length - 1 - x) : c.when === 'was' ? at.map((x, p) => p === d.swap[0] ? at[d.swap[1]] : p === d.swap[1] ? at[d.swap[0]] : x) : at;
  const val = L.val = (d, c, at) => T[c.t].is(c, moment(d, c, at), at.length, d);
  const MASK = new Map(), keep = (m, k, v, most) => { if (m.size > most) m.clear(); m.set(k, v); return v; };
  /** One bit per line: does this hold there? The same clue is asked again and again while puzzles are being dealt. */
  const bits = (n, f) => { const all = perms(n), m = new Int32Array((all.length + 31) >> 5); for (let i = 0; i < all.length; i++) if (f(all[i])) m[i >> 5] |= 1 << (i & 31); return m; };
  const HELD = new WeakMap();
  function mask(d, c) {
    const n = d.people.length, plain = !T[c.t].ctx && c.when !== 'was'; if (plain) { const h = HELD.get(c); if (h && h.n === n) return h.m; const m = maskOf(d, c, n); HELD.set(c, { n, m }); return m; }
    return maskOf(d, c, n);
  }
  function maskOf(d, c, n) {
    const k = [n, c.t, c.a, c.b, c.c, c.k, c.l, c.when, c.when === 'was' ? d.swap : '', T[c.t].ctx ? T[c.t].ctx(d) : ''].join('|');
    return MASK.get(k) || keep(MASK, k, bits(n, x => val(d, c, x.at)), 8000);
  }
  const OLD = new Map();
  /** Two queues became one: each keeps its order. */
  const merged = d => { if (!d.old || d.old.length < 2) return null; const n = d.people.length, k = n + JSON.stringify(d.old); return OLD.get(k) || keep(OLD, k, bits(n, x => d.old.every(q => q.every((p, i) => !i || x.at[q[i - 1]] < x.at[p]))), 500); };
  const parts = L.parts = d => (d.sign ? ['sign'] : []).concat(d.says.map((s, i) => s.t ? i : -1).filter(i => i >= 0)), clue = L.clue = (d, i) => i === 'sign' ? d.sign : d.says[i];
  /** The lines that fit the board, as bits. skip: leave these clues out. Where the board says so, exactly that many sentences are false. */
  function fitting(d, skip) {
    const n = d.people.length, N = perms(n).length, wrong = d.wrong || 0, e = [new Int32Array((N + 31) >> 5).fill(-1)]; if (N & 31) e[0][N >> 5] = (1 << (N & 31)) - 1; for (let k = 1; k <= wrong; k++) e.push(new Int32Array(e[0].length));
    const old = merged(d); if (old) for (let j = 0; j < old.length; j++) e[0][j] &= old[j];
    for (const i of parts(d)) {
      if (skip === i || Array.isArray(skip) && skip.includes(i)) continue; const m = mask(d, clue(d, i));
      for (let j = 0; j < m.length; j++) { for (let k = i === 'sign' ? 0 : wrong; k > 0; k--) e[k][j] = e[k][j] & m[j] | e[k - 1][j] & ~m[j]; e[0][j] &= m[j]; }
    }
    return e[wrong];
  }
  /** Their numbers in perms(n), and how many there are. */
  const solve = L.solve = (d, skip) => { const m = fitting(d, skip), out = []; for (let j = 0; j < m.length; j++) for (let x = m[j]; x; x &= x - 1) out.push(j * 32 + 31 - Math.clz32(x & -x)); return out; };
  /** Can these two sentences not both be true? */
  L.clash = (d, a, b) => { const x = mask(d, a), y = mask(d, b); for (let j = 0; j < x.length; j++) if (x[j] & y[j]) return false; return true; };
  L.count = (d, skip) => { const m = fitting(d, skip); let k = 0; for (let j = 0; j < m.length; j++) for (let x = m[j]; x; x &= x - 1) k++; return k; };

  /* ---------- clues in words ---------- */
  const LEAD = { in: 'getting in, ', out: 'getting out, ', was: 'before the swap, ', now: 'now ' }, LATE = { in: ' on the way in', out: ' on the way out', was: ' before the swap', now: ' now' };
  const writer = (d, c, name, me) => { const past = !!c.when && c.when !== 'now', verb = d.set === 'bench' ? ['sits', 'sit', 'sat'] : ['stands', 'stand', 'stood'], [one, more] = c.when === 'came' ? ['came', 'came'] : past ? [verb[2], verb[2]] : verb; return { me, low: d.set === 'stairs' ? 'below' : '', be: p => p === me ? past ? 'I was' : 'I’m' : name(p) + (past ? ' was' : ' is'), o: p => p === me ? 'me' : name(p), i: p => p === me ? 'I' : name(p), see: p => p === me ? 'I see' : name(p) + ' sees', st: p => p === me ? 'I stand' : name(p) + ' stands', is: past ? 'was' : 'is', one, more, near: c.when === 'came' ? 'came one right after the other' : past ? 'stood together' : more + ' next to each other' }; };
  /** A clue as a sentence. name(p) writes somebody. */
  const text = L.text = (d, c, name) => c.chat || cap((LEAD[c.when] || '') + T[c.t].say(c, writer(d, c, name, c.by === undefined ? null : c.by))) + '.';
  const plainly = d => p => d.people[p].name;
  L.plain = (d, c) => text(d, c, plainly(d));
  /** What is so in this line instead of what the clue says: "Cem stands between Ada and Bo". */
  L.instead = (d, c, at) => T[c.t].miss(c, moment(d, c, at), at.length, d, writer(d, c, plainly(d), null)) + (LATE[c.when] || '');

  /* ---------- the picture: everything is sized by the box and by css, so that a step of the run needs no box ---------- */
  const ink = (w, s) => `<g stroke="currentColor" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round" fill="none">${s}</g>`;
  const SIDE = {
    queue: `<svg viewBox="0 0 56 92" aria-hidden="true">${ink(2, '<path d="M8 24v32M48 24v32M5 56h46v35H5Z" fill="var(--panel)"/><path d="M2 50h52v6H2Z" fill="var(--panel)"/><path d="M8 6h40l6 15H2Z" fill="var(--panel)"/><path d="M8 6h8l-3 15H2ZM24 6h8l1.500 15h-11ZM40 6h8l6 15H43Z" fill="var(--mark)"/><path d="M2 21a5.200 5.200 0 0 0 10.400 0 5.200 5.200 0 0 0 10.400 0 5.200 5.200 0 0 0 10.400 0 5.200 5.200 0 0 0 10.400 0 5.200 5.200 0 0 0 10.400 0Z" fill="var(--panel)"/><path d="M23 73h10l-5 13Z"/><path d="M21.500 73a6.500 6.500 0 1 1 13 0Z"/>')}</svg>`,
    lift: `<svg viewBox="0 0 56 92" aria-hidden="true">${ink(2, '<path d="M3 3h50v88H3Z" fill="var(--panel)"/><path d="M9 19h7v72H9ZM40 19h7v72h-7Z" fill="var(--line)"/><path d="M16 19h24v72H16Z" fill="var(--bg)"/><path d="M21 13l4-5 4 5M30 8l3 5 4-5"/>')}</svg>`,
    bench: `<svg viewBox="0 0 26 92" aria-hidden="true">${ink(2.2, '<path d="M13 24v67M6 91h14"/><path d="M4 24 8.500 7h9L22 24Z" fill="var(--lamp)"/>')}</svg>`
  };
  SIDE.tiles = SIDE.queue;
  const cone = `<svg class="lineup-cone" viewBox="0 0 20 30" aria-hidden="true">${ink(1.8, '<path d="M4.500 12h11L10 28Z" fill="var(--panel)"/><path d="M3 12a7 7 0 1 1 14 0Z" fill="var(--mark)"/>')}</svg>`;
  const ghost = '<svg class="lineup-ghost" viewBox="4 0 60 73" aria-hidden="true"><path d="M10 72c0-14 9-20 23-20s23 6 23 20M18 30c0-10 6-16 14-16s14 6 14 16c0 11-6 18-14 18s-14-7-14-18Z"/></svg>';
  const eye = `<svg class="lineup-eye" viewBox="0 0 20 12" aria-hidden="true"><path d="M1 6c5-6 13-6 18 0-5 6-13 6-18 0Z" fill="var(--panel)" stroke="currentColor" stroke-width="1.700"/><circle cx="10" cy="6" r="2.700" fill="currentColor"/></svg>`;
  const scale = (d, x) => x.tall ? ` style="--tall:${(0.58 + 0.42 * (x.tall - 1) / (d.people.length - 1)).toFixed(3)}"` : '';
  const named = (x, cls, d) => `<span class="${cls}"${d ? scale(d, x) : ''}>${L.face(x, null, !(d && x.tall))}<b>${esc(x.name)}</b></span>`;
  /** The rows of heads above the sentences: how they stood earlier, the two old queues, or everybody by height. (“Before” is a place on this board, “earlier” is a time.) */
  const stripsOf = d => d.old ? d.old.map(q => [d.old.length > 1 ? '' : 'earlier', q]) : d.people[0].tall ? [['small to tall', d.people.map((x, p) => p).sort((a, b) => d.people[a].tall - d.people[b].tall)]] : [];

  /* Somebody's thumb in front of the lens. */
  const thumb = '<svg class="lineup-thumb" viewBox="0 0 34 44" preserveAspectRatio="none" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.900" stroke-linecap="round"><path d="M4 45V18C4 8 9.500 2.500 17 2.500S30 8 30 18v27" fill="var(--mute)" fill-opacity=".28"/><path d="M10 20.500V16c0-5.500 2.500-8.500 7-8.500s7 3 7 8.500v4.500c0 3.200-14 3.200-14 0Z" fill="var(--panel)"/><path d="M10.500 30.500c4 1.600 9 1.600 13 0M12.500 35.500c3 1 6 1 9 0"/></g></svg>';
  /** One clue. o: { st: '' | 'fine' | 'clash', here: the speaker isn't in the line, live: can be tapped } */
  function row(d, i, o) {
    const s = d.says[i], x = s.by === null ? null : d.people[s.by], st = o.st ? ' lineup-' + o.st : '', tag = o.live ? 'button' : 'span';
    if (!x) return `<div class="lineup-photo${st}" role="img" aria-label="${esc(L.plain(d, s))}">${s.l.map(p => p === null ? thumb : named(d.people[p], 'lineup-head')).join('')}</div>`;
    return `<${tag} class="lineup-who${o.here ? '' : ' lineup-gone'}"${o.live ? ` data-do="p${s.by}" aria-label="${esc(x.name)}"` : ''}><span class="lineup-bust"${o.here ? ` data-k="p${s.by}"` : ''}>${L.face(x, o.st === 'fine' ? 'ok' : o.st === 'clash' ? 'no' : null)}</span><b>${esc(x.name)}</b></${tag}>`
      + `<p class="lineup-say${st}"><span>${text(d, s, p => named(d.people[p], 'lineup-n'))}</span></p>`;
  }
  /** The line. o: { live, hand, spot, faces: { p: mood }, out: who steps out, dim: [people], seen: [people], rev: turned round, won } */
  function stand(d, line, o) {
    o = o || {};
    const tag = o.live ? 'button' : 'span', has = (l, p) => !!l && l.includes(p);
    const cell = (p, j) => {
      const x = p === null ? null : d.people[p], open = o.live && o.hand !== null && o.hand !== undefined;
      const cls = ['place', !x && open && 'open', o.spot === j && 'spot', x && o.hand === p && 'hand', x && o.out === p && 'out', x && has(o.dim, p) && 'dim', d.set === 'tiles' && (j % 2 ? 'light' : 'dark')].filter(Boolean).map(c => 'lineup-' + c).join(' ');
      return `<${tag} class="${cls}" style="--j:${j}"${o.live ? ` data-do="q${j}" aria-label="Place ${j + 1}: ${x ? esc(x.name) + (o.hand === p ? ', picked up' : '') : 'free'}"` : ''}>`
        + `<span class="lineup-fig"${x ? ` data-k="p${p}"${scale(d, x)}` : ''}>${x ? L.face(x, o.faces && o.faces[p] || null) : ghost}${x && has(o.seen, p) ? eye : ''}${o.won && !j && d.set === 'queue' ? cone : ''}</span><span class="lineup-floor"><b>${x ? esc(x.name) : '&nbsp;'}</b><i>${j + 1}</i></span></${tag}>`;
    };
    const post = SIDE[d.set] ? `<span class="lineup-post">${SIDE[d.set]}${d.set === 'lift' ? `<em>${o.rev ? 'out' : 'in'}</em>` : d.set === 'bench' ? '' : '<em>front</em>'}</span>` : '', cells = `<div class="lineup-cells">${(o.rev ? line.slice().reverse() : line).map(cell).join('')}</div>`;
    return d.set === 'bench' && d.lamp ? cells + post : post + cells;
  }
  const signOf = (d, st) => `<div class="lineup-sign${st ? ' lineup-' + st : ''}">${esc(d.note || L.plain(d, d.sign))}</div>`;
  /** How large everything is in this box: the sentences take what they need, the people get the rest. need: the least height this board can have. */
  function sizes(d, box, scaled) {
    const n = d.people.length, fs = scaled || TR.ui && TR.ui.fs || 1, W = Math.min(box.w, 620), post = d.set === 'bench' ? 24 : SIDE[d.set] ? Math.round(TR.clamp(W * 0.13, 28, 60)) : 0, shots = d.says[0].by === null, rows = shots ? Math.ceil(d.says.length / 2) : d.says.length;
    const names = d.people.map(x => x.name), sign = d.sign || d.note ? d.note || L.plain(d, d.sign) : '', top = box.wide ? 0 : (sign ? L.lines(sign, (W - 30) / (14.5 * fs)) * 17.7 * fs + 16 : 0) + (stripsOf(d).length ? 46 + 11 * fs : 0);
    const pw = Math.min(100, Math.floor((W - post) / n)), up = d.set === 'stairs' ? Math.round(TR.clamp((box.h - top - rows * 40 - 100) / (n - 1), 5, 15)) : 0, floor = 14 + 34 * fs + up * (n - 1), most = Math.round((pw - 4) * 1.217), said = shots ? [] : d.says.map(s => L.plain(d, s));
    const high = (f, tall) => shots ? L.range(rows).map(() => tall ? 70 + 13 * fs : 47 + 12 * fs) : said.map(t => tall ? Math.max(46 + 14.5 * fs, L.lines(t, (W - 99) / (f * fs), names) * 1.28 * f * fs + 20) : Math.max(27, L.lines(t, (W - 56) / (f * fs) - 2.2) * 1.16 * f * fs + 10));
    const tall = shots && W < 352 ? 0 : [17, 16, 15.5].find(f => TR.sum(high(f, true)) + top + floor + most <= box.h), f = tall || [14, 13.5, 13].find(f => TR.sum(high(f)) + top + floor + 42 <= box.h) || 12.5;
    const each = high(f, tall), fh = Math.round(TR.clamp(box.h - top - floor - TR.sum(each), 38, most)), room = box.h - top - floor - fh - 2;
    let rh = tall ? 62 : 27; while (rh < (tall ? 92 : 40) && TR.sum(each.map(h => Math.max(h, rh + 1))) <= room) rh++;      // as much air as there is
    return { W, H: Math.floor(Math.min(box.h, top + floor + fh + TR.sum(each.map(h => Math.max(h, rh))))), pw, fh, up, post, rh, flat: !tall, f, least: Math.round(floor + 38), need: top + floor + 38 + TR.sum(high(12.5)) };
  }
  /** Does the board fit on the three tightest screens: a small phone, a phone held sideways, large text? */
  L.fits = d => sizes(d, { w: 256, h: 284, wide: true }, 1).need <= 283 && sizes(d, { w: 336, h: 332 }, 1).need <= 331 && sizes(d, { w: 336, h: 388 }, 1.3).need <= 387;
  L.sizes = sizes;
  const kiosk = `<i class="lineup-front">${SIDE.queue}</i>`;
  /** The rule and the rows of heads: above the sentences, on a phone held sideways under the tray. */
  const board = d => (d.sign || d.note ? `<div class="lineup-top" data-at="sign">${signOf(d)}</div>` : '')
    + (stripsOf(d).length ? `<div class="lineup-old">${stripsOf(d).map(([label, q]) => `<div class="lineup-was">${label ? `<em>${label}</em>` : kiosk}${q.map(p => named(d.people[p], 'lineup-head', d)).join('')}</div>`).join('')}</div>` : '');
  const n3 = d => d.people.some(x => x.name.length > 3) ? ' data-long' : '';
  function plate(d, w, box) {
    const z = sizes(d, box);
    return `<div class="lineup-box lineup-${d.set}${z.flat ? ' lineup-flat' : ''}"${n3(d)} style="width:${z.W}px;min-height:${z.H}px;--n:${d.people.length};--pw:${z.pw}px;--fh:${z.fh}px;--rh:${z.rh}px;--f:${z.f}px;--post:${z.post}px;--up:${z.up}px;--least:${z.least}px">`
      + (box.wide ? '' : board(d))
      + `<div class="lineup-says${d.says[0].by === null ? ' lineup-shots' : ''}">${d.says.map((s, i) => `<div class="lineup-row" data-at="s${i}">${row(d, i, { live: !z.flat, here: !w.line.includes(s.by) })}</div>`).join('')}</div>`
      + `<div class="lineup-stage" data-at="line">${stand(d, w.line, { hand: w.hand, spot: w.spot, live: true })}</div></div>`;
  }

  /* ---------- the run ---------- */
  /** What the line looks like while this clue is held against it. */
  const scene = (d, c, at) => c.when === 'out' ? { rev: true } : c.t === 'hats' ? { seen: range(at.length).filter(p => at[p] < at[c.a] && hat(d, p)) } : c.t === 'sees' || c.t === 'seep' ? { seen: L.view(d, at, c.a) } : c.t === 'met' ? { dim: range(at.length).filter(p => p !== c.a && !(at[p] < at[c.a] && at[p] >= at[c.a] - c.l.length)) } : {};
  const lineThen = (d, c, line) => c.when === 'was' ? line.map(p => p === d.swap[0] ? d.swap[1] : p === d.swap[1] ? d.swap[0] : p) : line;
  /** Everybody says their sentence, one after the other, until one can't be true. */
  function hold(d, line) {
    const at = places(line), faces = {}, steps = [], q = merged(d) && d.old.find(q => q.some((p, i) => i && at[q[i - 1]] > at[p])); let bad = 0;
    if (q) { const j = q.findIndex((p, i) => i && at[q[i - 1]] > at[p]); return { steps: [{ at: 'line', show: stand(d, line, { faces: { [q[j - 1]]: 'no' }, out: q[j] }), ok: false }], stop: 'old', a: q[j], b: q[j - 1] }; }
    for (const i of parts(d)) {
      const c = clue(d, i), yes = val(d, c, at), over = !yes && (i === 'sign' || ++bad > (d.wrong || 0)), st = yes ? 'fine' : 'clash', p = i === 'sign' ? null : c.by, t = 'c' + i;
      if (p !== null) faces[p] = yes ? 'ok' : 'no';
      steps.push({ at: 'line', show: stand(d, lineThen(d, c, line), Object.assign({ faces: Object.assign({}, faces) }, scene(d, c, at), over && p !== null ? { out: p } : {})), ok: true, t },
        i === 'sign' ? { at: 'sign', show: signOf(d, st), ok: !over, t } : { at: 's' + i, show: row(d, i, { st }), ok: !over, t });
      if (over) return { steps, stop: i, bad };
    }
    return { steps, stop: bad < (d.wrong || 0) ? 'none' : null, bad };
  }

  /** After two people the wrong way round: which way the word in the sentence points. */
  const wayOf = (d, c, at) => {
    if (c.when || d.set !== 'queue' && d.set !== 'tiles') return ''; const back = c.t === 'behind' || c.t === 'later'; if (!back && c.t !== 'ahead' && c.t !== 'earlier' || at[c.a] > at[c.b] === back) return '';
    return back ? ' “Behind” means further back.' : ' “Before” means closer to the kiosk.';
  };

  const P = TR.place({
    id: 'lineup', name: 'The queue', version: 1,
    how: 'Tap a person, then a place. Place 1 is on the left. Changed your mind? Tap somebody in the queue, then another place; tap them twice to send them back. Everybody tells the truth, unless the board says otherwise. Then tap “Check”.',
    levels: ['Who is behind whom', 'A place nobody fills', 'Two queues, one lift', 'How far, which way', 'What they saw', 'Somebody is wrong'],
    ideas: [], script: {},
    controls: () => ({ ask: L.ASK, level: 1, data: { set: 'queue', people: [{ name: 'Ada', hair: 'bob', col: 0, has: [] }, { name: 'Bo', hair: 'crop', col: 1, has: [] }, { name: 'Cem', hair: 'curls', col: 2, has: [] }], says: [{ by: 0, t: 'first', a: 0 }, { by: 1, t: 'behind', a: 1, b: 2 }, { by: 2, chat: 'My feet hurt.' }], sign: null, key: [0, 1], why: 'Ada is first. Bo stands right behind Cem, so Cem comes second and Bo third.' }, answer: [0, 2, 1],
      guide: [{ say: 'Ada says who is first. Tap Ada.', at: 'p0' }, { say: 'Now tap place 1, next to the kiosk.', at: 'q0' }, { say: 'Bo is right behind Cem. So Cem comes before Bo. Tap Cem.', at: 'p2' }, { say: 'Put Cem on place 2.', at: 'q1' }, { say: 'One place is left. Tap Bo.', at: 'p1' }, { say: 'Everybody stands in the queue. Check it.', at: 'main' }] }),

    start: it => ({ line: it.data.people.map(() => null), hand: null, spot: null }),
    plate: (it, w, box) => plate(it.data, w, box),
    tools: (it, w, box) => `<div class="lineup-tray" style="--n:${it.data.people.length}">` + it.data.people.map((x, i) => { const at = w.line.indexOf(i); return `<button class="key lineup-key${at < 0 ? '' : ' lineup-there'}" data-do="p${i}" aria-pressed="${w.hand === i}" aria-label="${esc(x.name)}${at < 0 ? '' : ', place ' + (at + 1)}">${L.face(x, null, true)}<b>${esc(x.name)}</b></button>`; }).join('') + '</div>' + (box.wide ? `<div class="lineup-side">${board(it.data)}</div>` : ''),
    toolsHeight: (it, v) => v.wide ? 60 + (it.guide ? 7 : 0) + (it.data.sign || it.data.note ? L.lines(it.data.note || L.plain(it.data, it.data.sign), 21) * 18 + 14 : 0) + (stripsOf(it.data).length ? 60 : 0) : v.h < 600 ? 60 : 72,
    tap(it, w, id) {
      const n = w.line.length, i = +id.slice(1), line = w.line.slice(), done = (hand, spot) => ({ line, hand: hand === undefined ? null : hand, spot: spot === undefined ? null : spot });
      if (id === 'left' || id === 'right') {      // from the keyboard: whoever is picked up moves by one place
        const g = id === 'left' ? -1 : 1, j = line.indexOf(w.hand); if (w.hand === null || j + g < 0 && j >= 0 || j + g >= n) return w;
        if (j < 0) line[g > 0 ? line.indexOf(null) : line.lastIndexOf(null)] = w.hand; else [line[j], line[j + g]] = [line[j + g], line[j]];
        return done(w.hand);
      }
      if (!(i >= 0 && i < n)) return w;
      if (id[0] === 'p') {
        const j = line.indexOf(i), free = line.filter(x => x === null).length;
        if (w.hand === i) { if (j >= 0) line[j] = null; return done(); }
        if (j >= 0 || w.spot === null && free > 1) return done(i);
        const to = w.spot === null ? line.indexOf(null) : w.spot; line[to] = i;
        const next = range(n).map(k => (to + 1 + k) % n).find(k => line[k] === null); return done(null, w.spot === null || next === undefined ? null : next);
      }
      if (id[0] !== 'q') return w;
      if (w.hand === null) return line[i] === null ? done(null, w.spot === i ? null : i) : done(line[i]);
      const from = line.indexOf(w.hand); if (from === i) line[i] = null; else { if (from >= 0) line[from] = line[i]; line[i] = w.hand; }
      return done();
    },
    main(it, w) { const no = it.data.people.map((_, p) => p).filter(p => !w.line.includes(p)); return { label: 'Check', ready: !no.length, final: true, why: no.length === w.line.length ? 'Tap a person, then a place.' : no.length ? `${list(no.map(plainly(it.data)))} ${no.length > 1 ? 'have' : 'has'} no place yet.` : '' }; },
    value: (it, w) => w.line.slice(),
    fill: (it, a) => ({ line: a.slice(), hand: null, spot: null }),
    judge: (it, a) => ({ right: TR.same(a, it.answer) }),
    keys: it => Object.assign(Object.fromEntries(it.data.people.map((_, i) => [String(i + 1), 'p' + i])), { ArrowLeft: 'left', ArrowRight: 'right' }),
    run(it, a) {
      const d = it.data, h = hold(d, a), N = plainly(d);
      if (h.stop === 'old') return { end: 'breaks', steps: h.steps, say: `${N(h.a)} stood behind ${N(h.b)} earlier, and nobody passed anybody.` };
      if (h.stop === 'none') return { end: 'breaks', steps: h.steps.map((s, i) => i < h.steps.length - 1 ? s : Object.assign({}, s, { ok: false })), say: `Here ${h.bad ? 'only ' + NUM[h.bad] : 'nobody'} is wrong. It must be ${NUM[d.wrong]}.` };
      if (h.stop !== null) return { end: 'breaks', steps: h.steps, say: d.wrong && h.stop !== 'sign' ? `That makes ${NUM[h.bad]} wrong sentences. Only ${NUM[d.wrong]} ${d.wrong > 1 ? 'are' : 'is'} wrong.` : `In your line, ${L.instead(d, clue(d, h.stop), places(a))}.${wayOf(d, clue(d, h.stop), places(a))}` };
      if (!this.judge(it, a).right) return { end: 'heavier', steps: h.steps, say: 'This works. So does another.' };
      return { end: 'right', steps: h.steps.concat({ at: 'line', show: stand(d, a, { faces: Object.fromEntries(a.map(p => [p, 'ok'])), won: true }), ok: true, t: 'won' }), say: d.wrong ? `${cap(NUM[d.wrong])} wrong, the others right. No other line does that.` : 'Everybody is right. No other line fits.' };
    },
    tell(it) {
      const d = it.data, a = it.answer, at = places(a), first = d.key || [], key = first.concat(parts(d).filter(i => !first.includes(i))), there = new Set(), show = () => ({ at: 'line', show: stand(d, a.map(p => there.has(p) ? p : null)), ok: true });
      const steps = [Object.assign(show(), { t: 0 })].concat(d.says.map((s, i) => ({ at: 's' + i, show: row(d, i, { here: true }), ok: true, t: 0 })), d.sign || d.note ? [{ at: 'sign', show: signOf(d), ok: true, t: 0 }] : []);
      key.forEach((i, j) => {
        const c = clue(d, i), yes = val(d, c, at), t = 'c' + i;
        if (i === 'sign') d.people.forEach((x, p) => { if (hat(d, p) === (c.t === 'hatsapart')) there.add(p); }); else if (yes) for (const p of [c.a, c.b, c.c].concat(c.l || [])) if (p !== undefined && p !== null) there.add(p);
        if (j === key.length - 1) a.forEach(p => there.add(p));
        steps.push(i === 'sign' ? { at: 'sign', show: signOf(d, 'fine'), ok: true, t } : { at: 's' + i, show: row(d, i, { st: yes ? 'fine' : 'clash' }), ok: true, t }, Object.assign(show(), { t }));
      });
      return { say: this.why(it), steps, work: this.fill(it, a) };
    },
    refuted(it, a) { const h = hold(it.data, a); return h.stop === null ? null : { at: typeof h.stop === 'number' ? 's' + h.stop : h.stop === 'sign' ? 'sign' : 'line' }; },
    why: it => it.data.why,
    /* Everything the picture shows, so that the puzzle can be solved from these words alone. */
    words(it, w) {
      const d = it.data, N = plainly(d), n = d.people.length, where = { queue: 'Place 1 is at the front, next to the kiosk.', tiles: 'Place 1 is at the front, next to the kiosk.', lift: 'Place 1 got in first.', stairs: `Place 1 is the lowest step, place ${n} the highest.`, bench: `Place 1 is on your left. The lamp stands next to place ${(d.lamp || 0) + 1}. They look at you.` }[d.set];
      return `People: ${d.people.map((x, p) => N(p) + (hat(d, p) ? ', with a hat' : '')).join('; ')}. ` + (d.sign || d.note ? `A sign: ${d.note || L.plain(d, d.sign)} ` : '') + (d.old ? d.old.map((q, k) => `${d.old.length > 1 ? 'Old queue ' + (k + 1) : 'Earlier'}, front first: ${q.map(N).join(', ')}. `).join('') : '')
        + (d.people[0].tall ? `From small to tall: ${d.people.map((x, p) => p).sort((a, b) => d.people[a].tall - d.people[b].tall).map(N).join(', ')}. ` : '') + d.says.map(s => s.by === null ? L.plain(d, s) : `${N(s.by)} says: ${L.plain(d, s)}`).join(' ')
        + ` ${where} Places: ` + w.line.map((p, i) => `${i + 1}${d.set === 'tiles' ? i % 2 ? ' light' : ' dark' : ''} ${p === null ? 'free' : N(p)}`).join(', ') + '.' + (w.hand === null ? '' : ` Picked up: ${N(w.hand)}.`);
    },
    looks: it => { const n = it.answer.length; return [{ line: it.answer.map((p, i) => i < n - 2 ? p : null), hand: it.answer[n - 1], spot: null }, { line: it.answer.map((p, i) => i === 1 ? p : null), hand: null, spot: 0 }]; },
    thumb(it, b) {
      const n = it.answer.length, w = Math.min(34, 148 / n), x0 = 80 - n * w / 2;
      return `<svg viewBox="0 0 160 72" width="${b.w}" height="${b.h}"><path d="M${x0.toFixed(1)} 60h${(n * w).toFixed(1)}" stroke="currentColor" stroke-width="2"/>` + it.answer.map((p, i) => L.face(it.data.people[p], 'ok').replace('<svg class="tt-p"', `<svg x="${(x0 + i * w).toFixed(1)}" y="${(60 - w * 1.217).toFixed(1)}" width="${w.toFixed(1)}" height="${(w * 1.217).toFixed(1)}"`)).join('') + '</svg>';
    }
  });
  L.ASK = 'Everybody tells the truth. Who stands where?';
})();
