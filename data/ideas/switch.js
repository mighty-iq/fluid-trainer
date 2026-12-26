/* Ideas for Switchboard. An idea hangs a few wires around one thought. `deal` then chooses the ringed lamps so that every pattern of marks comes up, looks the answer up by trying every way the lamps
   can stand, and lets a quick player run over the board, somebody who reads one kind of wire in a wrong or lazy way: what that player says is the trap.
   Never used by an idea that trains: a wire from dark to dark, exactly one of three (the two held-back ideas at the end). */
(function () {
  'use strict';
  const TR = globalThis.TR, P = TR.places.switch, S = P.S, range = n => Array.from({ length: n }, (_, i) => i), last = l => l[l.length - 1], cap = s => s[0].toUpperCase() + s.slice(1);

  /* ---------- quick players. Each has a few habits: (wire, what is known so far) → [[lamp, state], …] ---------- */
  const single = w => w.k === 'if' && w.f.length === 1, both = w => w.k === 'if' && w.f.length > 1, arrow = w => single(w) && w.f[0][1] === 1 && w.v === 1;
  const DO = {
    /* as it stands, from its start to its end */
    on(w, K) {
      if (w.k === 'if') return w.f.every(([i, s]) => K[i] === s) ? [[w.t, w.v]] : [];
      if (w.k === 'gate') return K[w.a] === 1 && K[w.g] !== null ? [[w.b, K[w.g]]] : [];
      if (w.k === 'one') { const l = w.l.filter(i => K[i] === 1), o = w.l.filter(i => K[i] === null); return l.length ? o.map(i => [i, 0]) : o.length === 1 ? [[o[0], 1]] : []; }
      const v = x => w.k === 'two' ? x : 1 - x; return K[w.a] !== null ? [[w.b, v(K[w.a])]] : K[w.b] !== null ? [[w.a, v(K[w.b])]] : [];
    },
    /* read from its end: what it says isn’t so, so its start isn’t so */
    back(w, K) {
      if (single(w)) return w.f[0][0] !== w.t && K[w.t] === 1 - w.v ? [[w.f[0][0], 1 - w.f[0][1]]] : [];
      if (both(w) && K[w.t] === 1 - w.v) { const l = w.f.filter(([i]) => K[i] === null); return l.length === 1 && w.f.every(([i, s]) => K[i] === null || K[i] === s) ? [[l[0][0], 1 - l[0][1]]] : []; }
      if (w.k === 'gate' && K[w.b] !== null) return K[w.a] === 1 ? [[w.g, K[w.b]]] : K[w.g] === 1 - K[w.b] ? [[w.a, 0]] : [];
      return [];
    },
    back1: (w, K) => single(w) ? DO.back(w, K) : [], on1: (w, K, d) => w.k === 'gate' && d.set[w.g] === null ? [] : DO.on(w, K),
    lit: (w, K) => arrow(w) && K[w.t] === 1 ? [[w.f[0][0], 1]] : [],                       // it is lit, so what feeds it is lit
    dry: (w, K) => arrow(w) && K[w.f[0][0]] === 0 ? [[w.t, 0]] : [],                       // what feeds it is dark, so it is dark
    free: (w, K) => single(w) && w.f[0][1] === 1 && !w.v && K[w.f[0][0]] === 0 ? [[w.t, 1]] : [],      // what kept it dark is off, so it is on
    legs: (w, K) => both(w) && K[w.t] === 1 ? w.f.map(([i]) => [i, 1]) : [],               // lit behind a joint, so both are on
    none: (w, K) => both(w) && K[w.t] === 0 ? w.f.map(([i]) => [i, 0]) : [],               // dark behind a joint, so both are dark
    wire: (w, K) => w.k === 'gate' && K[w.a] === 1 ? [[w.b, 1]] : [],                      // a wire is a wire, whatever it runs through
    tale: (w, K) => w.k === 'gate' && K[w.b] !== null ? [[w.g, K[w.b]]] : [],              // its end is lit, so its gate is on
    led: w => arrow(w) && w.f[0][0] !== w.t ? [[w.t, 1]] : []                              // a wire leads to it, so it is on
  };
  const play = (d, rules, from) => { const K = (from || d.set).slice(); for (let more = true; more;) { more = false; for (const r of rules) for (const w of d.w) for (const [i, s] of DO[r](w, K, d)) if (K[i] === null) { K[i] = s; more = true; } } return K.map(x => x === null ? '?' : x); };
  /** Lamps that light each other in a ring. */
  const rings = d => { const next = range(d.n).map(i => d.w.filter(w => arrow(w) && w.f[0][0] === i && w.t !== i).map(w => w.t)), reach = (a, b, seen) => next[a].some(x => x === b || !seen.includes(x) && reach(x, b, seen.concat(x))); return range(d.n).filter(i => reach(i, i, [i])); };
  const H = {
    nothing: d => d.set.map(() => '?'), forward: d => play(d, ['on']), careful: d => play(d, ['on', 'back']), led: d => play(d, ['on', 'led']), feeds: d => play(d, ['on', 'back', 'lit']), dry: d => play(d, ['on', 'dry']), free: d => play(d, ['on', 'back', 'free']),
    legs: d => play(d, ['on', 'back', 'legs']), alldark: d => play(d, ['on', 'back', 'none']), wire: d => play(d, ['on', 'back', 'wire']), tale: d => play(d, ['on', 'back', 'tale']), last: d => play(d, ['on', 'back', 'dry']),
    plain: d => play(Object.assign({}, d, { w: d.w.map(w => w.k === 'if' ? Object.assign({}, w, { f: w.f.map(([i]) => [i, 1]) }) : w) }), ['on', 'back']),      // a black start is read like a yellow one
    heads: d => play(Object.assign({}, d, { w: d.w.filter(w => w.k !== 'two') }), ['on', 'back']),      // no wire runs back, not even one with two heads
    loose: d => play(d, ['on', 'back1']), shy: d => play(d, ['on1', 'back1']),                       // a joint, or a gate that isn’t given, tells nothing
    ringshy: d => { const l = rings(d), K = play(d, ['on', 'back']); return K.map((v, i) => l.includes(i) && d.set[i] === null ? '?' : v); },
    alike: d => play(Object.assign({}, d, { w: d.w.map(w => w.k === 'twist' ? { k: 'two', a: w.a, b: w.b } : w) }), ['on', 'back']),      // a twist is read like two arrowheads
    ring: d => { const K = d.set.slice(); for (const i of rings(d)) if (K[i] === null) K[i] = 1; return play(d, ['on'], K); }                                  // a ring feeds itself, so it is on
  };

  /* ---------- building ---------- */
  const kit = () => {
    const B = { n: 0, w: [], set: [] };
    B.lamp = s => { B.set.push(s === undefined ? null : s); return B.n++; };
    B.if = (a, b, s = 1, v = 1) => { B.w.push({ k: 'if', f: [[a, s]], t: b, v }); return b; };
    B.joint = (a, b, c) => { B.w.push({ k: 'if', f: [[a, 1], [b, 1]], t: c, v: 1 }); return c; };
    B.two = (a, b) => { B.w.push({ k: 'two', a, b }); return b; };
    B.gate = (a, g, b) => { B.w.push({ k: 'gate', a, g, b }); return b; };
    B.chain = (a, n) => range(n).map(() => (a = B.if(a, B.lamp())));                                 // lamps behind a
    B.feed = (a, n) => range(n).map(() => { const x = B.lamp(); B.if(x, a); return a = x; });           // lamps in front of a, the nearest first
    return B;
  };
  /* The two smallest boards there are: a phone that lies on its side, and a small one. Nothing may touch there. */
  const SMALL = [[256, 284], [336, 230]];
  /** How much there is to do: every lamp that follows, more if it is read backwards, most if it takes a "what if". */
  const work = d => { const p = S.path(d); if (!p) return null; let s = 0; for (const x of p.steps) if (x.flow) for (const [k, i] of x.flow) s += d.w[k].k === 'if' && i === d.w[k].t ? 0.7 : 1.3; else s += 2 + x.try.size; return s + d.ask.filter(i => S.net(d).marks[i] === '?').length * 0.9 + d.w.length * 0.15; };
  /** o: mix(lv, turned) → lists of [on, dark, can’t be known] among the ringed lamps, all equally often · turn: how often the turned form is dealt · build(r, lv, B, turned) → x: { must: lamps that have to be ringed, … } or null
      foil: how often the same look comes with another answer: build(…, foil) → x.look = [lamp, what the look says], open(letter, x, T) the reason · not: a player in H who must not get it right
      even: a foil and a real board must not be told apart before anybody thinks. So both have as many ringed lamps, and on both one of them (x.must holds it, see `sure`) is settled by plain following
      quick: a name in H, or (x, T, turned) → a name or one mark per lamp · move, law · why(letter, x, T, turned) · check(d, T, x) */
  /** A lamp that plain following settles: it hangs on one that is given, or on a new one. Every board of an `even` idea has one, foil or not. */
  const sure = (r, B) => { const g = range(B.n).filter(i => B.set[i] !== null), i = B.n > 7 || g.length && r.chance(0.6) ? g.length ? r.pick(g) : -1 : B.lamp(r.int(2)); return i < 0 ? 0 : B.set[i] ? B.chain(i, 1)[0] : B.feed(i, 1)[0]; };
  function deal(o) {
    return (r, lv) => {
      const foil = !!o.foil && r.chance(o.foil), turned = !foil && !!o.turn && r.chance(o.turn), mix = o.even ? null : r.pick(o.mix(lv, turned)), size = mix ? mix[0] + mix[1] + mix[2] : r.pick(lv < 7 ? [2, 3] : [2, 3, 3, 4]);
      for (let go = 0; go < 120; go++) {
        const B = kit(), x = o.build(r, lv, B, turned, mix, foil); if (!x || B.n > 9) continue;
        const raw = { n: B.n, w: B.w, set: B.set, ask: [] }, N = S.net(raw), T = N.marks; if (!N.ways.length || (foil ? T[x.look[0]] !== '?' : o.check && !o.check(raw, T, x))) continue;
        if (o.even) { const K = H.careful(raw); if (!x.must.some(i => K[i] !== '?')) continue; } const must = x.must.filter((i, k) => x.must.indexOf(i) === k), left = mix ? mix.slice(0, 3) : [9, 9, 9], slot = i => T[i] === 1 ? 0 : T[i] === 0 ? 1 : 2; if (must.some(i => B.set[i] !== null || --left[slot(i)] < 0)) continue;
        const ask = must.slice(); for (const i of r.shuffle(range(B.n))) if (B.set[i] === null && !ask.includes(i) && !(x.not || []).includes(i) && left[slot(i)] > 0 && ask.length < Math.max(size, must.length)) { left[slot(i)]--; ask.push(i); } if (ask.length < size) continue;
        const full = Object.assign({}, raw, { ask }), quick = foil ? T.map((v, i) => i === x.look[0] ? x.look[1] : v) : typeof o.quick === 'function' ? o.quick(x, T, turned) : o.quick, q = typeof quick === 'string' ? H[quick](full) : quick, wrong = ask.filter(i => q[i] !== T[i]), move = foil ? 'else' : typeof o.move === 'function' ? o.move(turned, x) : o.move || 'fits';
        if (!wrong.length || move === 'else' && !wrong.some(i => T[i] === '?')) continue;
        if (o.not) { const f = H[o.not](full); if (ask.every(i => f[i] === T[i])) continue; }
        const hard = work(full); if (hard === null) continue;
        const L = o.lay ? o.lay(r, full, x, lv) : S.lay(r, full); if (!L || !SMALL.every(b => S.measure(L.d, ...b).fine)) continue; const d = L.d, back = range(B.n).map(i => L.to[i]), n = i => S.LET[back[i]];
        d.why = foil ? o.open(n, x, T) : o.why(n, x, T, turned); const answer = S.marks(d), trap = d.ask.map(i => q[back.indexOf(i)]);
        const item = { ask: P.ASK, data: d, answer, trap: { move, answer: trap }, d: TR.clamp(0.5 + (hard - o.mid[0] - (o.mid[1] - o.mid[0]) * o.at(lv)) / (3 + 0.45 * o.mid[0]), 0.05, 0.95) };
        if (o.law) item.law = Object.assign({ without: trap.slice() }, turned || o.law.turned ? { turned: true } : {}); return item;
      }
      return null;
    };
  }
  /* What an ordinary puzzle of an idea asks for, at its lowest and its highest level (`work`, measured). */
  const MID = { flow: [2.8, 4.5], hose: [2.8, 3.7], converse: [2.9, 3.2], inverse: [2.9, 3.2], selfwire: [3.3, 5.2], dark: [4.1, 6.5], nightlight: [2.9, 4.6], both: [4, 5.8], blocker: [3.3, 4.2], joint: [3.4, 5.7], loop: [6.8, 7], empty: [4.4, 5.3], gate: [4.5, 5.8], notboth: [4.9, 5.7], cases: [5.7, 7.1], chainback: [6.5, 8.8], blindgate: [4.7, 5.8], short: [6.4, 6.8], twist: [5.3, 7.7], tailbite: [6.1, 6.4], mirror: [4, 6.3], ringopen: [7.3, 6.9], telltale: [3.7, 6], squeeze: [4.8, 7.3], oneof: [6.1, 7.5], legs: [5.7, 6.9], whichever: [6.3, 6.9], silentgate: [3.9, 5.3], selfgate: [7.1, 7.8], fork: [8.7, 8.6] };
  const add = (id, lv, say, o) => P.ideas.push(Object.assign({ id, lv, say, draw: deal(Object.assign(o, { mid: MID[id] || [5, 5], at: l => lv[1] > lv[0] ? (l - lv[0]) / (lv[1] - lv[0]) : 0 })) }, o.law ? { law: o.law } : {}, o.held ? { held: true } : {}));
  const list = l => l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' and ' + last(l);

  /* ---------- where the light goes ---------- */
  const IF = { id: 'if', holds: [1, 0, 0, 0], breaks: { 1: 'A lamp may be on, though no wire makes it light.', 2: 'There is no group. Each lamp is asked alone.', 3: 'It is about lamps and wires.' } };
  add('flow', [1, 2], 'Only what stands behind a lit lamp is known. A wire between two lamps that nobody knows tells nothing.', {
    mix: lv => lv === 1 ? [[1, 0, 1], [1, 0, 2], [2, 0, 1]] : [[1, 0, 2], [2, 0, 1], [2, 0, 2], [1, 0, 3]],
    build(r, lv, B) {
      const A = B.lamp(1), on = B.chain(A, lv === 1 ? r.pick([1, 2]) : r.pick([2, 3])), F = B.lamp(), off = B.chain(F, lv === 1 ? 1 : r.pick([1, 2])); if (lv === 2 && r.chance(0.5)) on.push(B.if(r.pick([A, on[0]]), B.lamp()));
      return { must: [last(off)], A, F, off, on };
    },
    quick: 'led', move: 'else', why: (n, x) => `The light from ${n(x.A)} reaches ${list(x.on.map(n).sort())}. The wire to ${n(x.off[0])} starts at ${n(x.F)}, and nobody knows ${n(x.F)}.`
  });
  /* Three ways to lay a hose round the board: where the lit lamp stands, the way, where it ends; [x, y, what it is]: z no wire, n beside the light with a wire of its own to h, b lit by a short wire. */
  const HOSE = [
    { a: [3.45, 2], via: [[4.4, 0.9], [5.7, 1], [6.1, 2.6], [4.9, 3.9], [2.4, 4.1], [0.4, 3.6]], f: [0, 1.5], l: [[1.5, 1.7, 'z'], [4.9, 2.8, 'n'], [2.1, 3.1, 'h'], [1.4, 0.2, 'p'], [3.3, 0.1, 'q']], near: ['z', 'n'] },
    { a: [0, 0.4], via: [[1.8, -0.1], [4.2, -0.1], [5.6, 0.3], [6, 1], [5.6, 1.7], [4.2, 2], [1.8, 1.9], [0.4, 2.2], [0, 2.9], [0.4, 3.6], [1.8, 4], [3.8, 4]], f: [6, 3.6], l: [[1.5, 1, 'z'], [3.2, 1.05, 'n'], [4.9, 1.05, 'h'], [1.7, 2.95, 'p'], [4, 2.95, 'q']], near: ['z'] },
    { a: [5.2, 1.9], via: [[4.3, 0.7], [2.4, 0], [0.4, 0.5], [0.1, 2.4], [1.2, 3.9], [3.4, 4]], f: [6, 3.8], l: [[3.3, 1.9, 'z'], [4.1, 3.1, 'n'], [1.9, 3.1, 'h'], [1.6, 1.2, 'p'], [0, 0, '']], near: ['z', 'n'] }
  ];
  add('hose', [1, 2], 'Only wires count. A lamp right beside the light knows nothing without one, and a wire may wind across the whole board like a garden hose.', {
    mix: lv => lv === 1 ? [[1, 0, 1], [1, 0, 2], [2, 0, 1]] : [[1, 0, 2], [2, 0, 1], [1, 0, 3], [2, 0, 2]],
    build(r, lv, B, turned, mix) {
      const h = r.pick(HOSE.filter(h => mix[0] < 2 || h.near.length > 1)), A = B.lamp(1), F = B.lamp(), l = h.l.filter(q => q[2] && (lv > 1 || q[2] !== 'q' && q[2] !== 'p' || r.chance(0.4))), id = l.map(() => B.lamp()), at = [h.a, h.f].concat(l.map(q => [q[0], q[1]])), by = c => id[l.findIndex(q => q[2] === c)];
      B.w.push({ k: 'if', f: [[A, 1]], t: F, v: 1, via: h.via }); const Z = by('z'), N = by('n'), H = by('h'), p = by('p'), q = by('q'); let near = h.near.map(by); if (mix[0] > 1) { const g = r.pick(near); B.if(A, g); near = near.filter(i => i !== g); }
      B.if(N, H); if (p !== undefined && q !== undefined) B.if(p, q); return { must: [F, r.pick(near)], A, F, near, at, flip: [r.chance(0.5), r.chance(0.5)] };
    },
    quick: (x, T) => T.map((v, i) => x.near.includes(i) ? 1 : v), move: 'else', why: (n, x) => `Only wires count. The long one from ${n(x.A)} ends at ${n(x.F)}. ${n(x.must[1])} stands beside ${n(x.A)}, but no wire from there leads to it.`,
    lay(r, d, x) { const turn = p => [x.flip[0] ? 6 - p[0] : p[0], x.flip[1] ? 4 - p[1] : p[1]]; return S.place(Object.assign({}, d, { w: d.w.map(w => w.via ? Object.assign({}, w, { via: w.via.map(turn) }) : w) }), x.at.map(turn)); }
  });
  add('converse', [1, 3], 'A lit lamp at the end of a wire says nothing about where the wire starts.', {
    law: IF, mix: lv => lv === 1 ? [[1, 0, 1], [1, 0, 2], [2, 0, 1]] : [[1, 0, 1], [1, 0, 2], [2, 0, 1], [2, 0, 2]],
    build(r, lv, B) {
      const C = B.lamp(1), feeds = range(lv === 1 ? r.pick([1, 2]) : 2).map(() => B.feed(C, lv === 3 && r.chance(0.5) ? 2 : 1)).flat(), on = B.chain(C, lv === 1 ? r.pick([1, 2]) : 2); const must = [r.pick(feeds)]; if (lv > 1) B.feed(r.pick(on), 1);
      return { must, C, feeds, on };
    },
    quick: 'feeds', why: (n, x) => `${n(x.C)} is lit and lights ${n(x.on[0])}. But ${n(x.C)} can be lit without ${n(x.must[0])}, so ${n(x.must[0])} may be on or dark.`
  });
  add('inverse', [1, 3], 'A dark lamp at the start of a wire leaves its end open. A lamp can be on for reasons of its own.', {
    mix: lv => lv === 1 ? [[1, 0, 1], [0, 0, 2], [1, 0, 2], [2, 0, 1]].filter(m => m[0]) : [[1, 0, 1], [1, 0, 2], [2, 0, 1], [2, 0, 2]],
    build(r, lv, B) {
      const A = B.lamp(0), off = B.chain(A, lv === 1 ? r.pick([1, 2]) : 2), D = B.lamp(1), on = B.chain(D, lv === 1 ? r.pick([1, 2]) : r.pick([1, 2])); if (lv > 1 || r.chance(0.5)) B.if(last(off), on[0]); if (lv === 3 && r.chance(0.6)) { const Z = B.lamp(0); B.if(Z, r.pick(off)); }
      return { must: [off[0]], A, D, off, on };
    },
    quick: 'dry', move: 'else', why: (n, x) => `${n(x.A)} is dark, so its wire says nothing. ${n(x.off[0])} may be on for another reason. ${n(x.D)} is lit and does light ${n(x.on[0])}.`
  });

  /* ---------- what a dark lamp tells ---------- */
  add('selfwire', [2, 4], 'A wire can lead back to its own lamp. “If I am on, I am dark” leaves only dark. “If I am on, I am on” says nothing.', {
    mix: lv => lv === 2 ? [[0, 1, 1], [0, 1, 2], [0, 2, 1]] : lv === 3 ? [[1, 1, 1], [2, 1, 1], [1, 1, 2], [1, 0, 1], [2, 0, 1]] : [[2, 1, 1], [1, 2, 1], [1, 1, 2], [2, 2, 0], [1, 1, 1]],
    build(r, lv, B) {
      const off = () => { const a = B.lamp(); B.if(a, a, 1, 0); return a; }, any = () => { const a = B.lamp(); B.if(a, a); return a; }, on = () => { const a = B.lamp(); B.if(a, a, 0); return a; }, A = off(), Z = any();
      if (lv === 2) { if (r.chance(0.5)) B.feed(A, 1); else if (r.chance(0.5)) off(); if (r.chance(0.6)) B.chain(Z, 1); return { must: [A], A }; }
      const C = on(); if (r.chance(0.7)) B.chain(C, 1); if (lv === 4) { if (r.chance(0.6)) B.if(C, B.lamp(), 1, 0); if (r.chance(0.5)) B.feed(A, 1); else if (r.chance(0.5)) B.if(A, B.lamp(), 0); if (r.chance(0.4)) B.chain(Z, 1); } return { must: [r.chance(0.5) ? A : C], A, C };
    },
    quick: 'nothing', why: (n, x) => x.must[0] === x.A ? `With ${n(x.A)} on, its own wire would make it dark. So ${n(x.A)} can only be dark.` : `With ${n(x.C)} dark, its own wire would light it. So ${n(x.C)} can only be on.`
  });
  add('dark', [2, 4], 'One dark lamp darkens everything that feeds it, however far back.', {
    law: IF, mix: lv => lv === 2 ? [[0, 1, 1], [0, 2, 1], [0, 1, 2]] : [[0, 2, 1], [0, 2, 2], [1, 2, 1], [1, 1, 1], [0, 3, 1], [0, 1, 2]],
    build(r, lv, B) {
      const D = B.lamp(0), up = B.feed(D, lv === 2 ? 2 : r.pick([2, 3])), off = B.chain(D, 1); if (r.chance(0.6)) B.feed(off[0], 1); if (lv > 2 && r.chance(0.6)) B.feed(r.pick(up.slice(0, -1)), 1);
      if (lv > 2 && r.chance(0.6)) { const L = B.lamp(1), M = B.chain(L, 1)[0]; if (r.chance(0.5)) B.if(off[0], M); } return { must: [last(up)], D, up, off };
    },
    quick: 'forward', why: (n, x) => `With ${n(last(x.up))} on, ${list(x.up.slice(0, -1).map(n).reverse())} would light, and so would ${n(x.D)}. But ${n(x.D)} is dark.`
  });
  add('both', [3, 5], 'A wire with two arrowheads does run both ways. Its look-alike with one head does not.', {
    law: Object.assign({ turned: true }, IF), mix: () => [[2, 0, 1], [1, 0, 1], [1, 0, 2], [0, 2, 1], [0, 1, 1], [0, 3, 1], [2, 0, 2]],
    build(r, lv, B) {
      const s = r.chance(0.55) ? 1 : 0, Q = B.lamp(s), A = B.lamp(), C = B.lamp(); B.two(...r.shuffle([A, Q])); B.if(C, Q); B.chain(Q, 1); if (lv > 3) B.if(...(r.chance(0.5) ? [A, B.lamp()] : [B.lamp(), A])); if (lv > 4) { const E = B.lamp(); B.two(...r.shuffle([A, E])); }
      return { must: [A], Q, A, C, s };
    },
    quick: 'heads', why: (n, x, T) => `The wire between ${list([n(x.A), n(x.Q)].sort())} has an arrowhead at both ends, so ${n(x.A)} is ${S.st(x.s)}, like ${n(x.Q)}. The wire from ${n(x.C)} has one.`
  });
  add('blocker', [3, 5], 'What keeps a lamp dark keeps nothing dark while it is dark itself, and it lights nothing either.', {
    mix: lv => lv === 3 ? [[0, 1, 1], [0, 1, 2], [0, 2, 1], [1, 0, 1]] : [[0, 2, 1], [0, 2, 2], [1, 1, 1], [1, 1, 2], [0, 1, 2], [1, 2, 1]],
    build(r, lv, B) {
      const C = B.lamp(0), D = B.if(C, B.lamp(), 1, 0), more = r.shuffle([() => { const b = B.lamp(1); B.if(B.lamp(), b, 1, 0); }, () => B.feed(C, 1), () => B.if(B.lamp(1), B.lamp(), 1, 0), () => B.chain(D, 1), () => B.chain(B.lamp(1), 1), () => B.if(D, B.lamp(), 1, 0)]);
      more.slice(0, lv === 3 ? 2 : 3).forEach(f => f()); return { must: [D], C, D };
    },
    quick: 'free', move: 'else', why: (n, x) => `${n(x.C)} is dark, so its bar says nothing about ${n(x.D)}. What isn’t kept dark doesn’t have to be on.`
  });
  add('nightlight', [3, 4], 'A black start speaks while its lamp is dark, like a night light. While the lamp is lit it says nothing.', {
    mix: lv => lv === 3 ? [[1, 0, 1], [2, 0, 1], [1, 0, 2], [2, 0, 2]] : [[2, 0, 1], [1, 1, 1], [1, 1, 2], [2, 1, 1], [1, 0, 2]],
    build(r, lv, B) {
      const A = B.lamp(0), G = B.if(A, B.lamp(), 0), D = B.lamp(1), E = B.if(D, B.lamp(), 0); if (r.chance(0.7)) B.chain(G, 1); if (r.chance(0.5)) B.chain(E, 1); if (lv === 4) { B.if(r.pick([G, D]), B.lamp(), 1, 0); if (r.chance(0.4)) B.feed(A, 1); }
      return { must: [E, G], A, G, D, E };
    },
    quick: 'plain', move: 'else', why: (n, x) => `The wire from ${n(x.D)} speaks only while ${n(x.D)} is dark, and ${n(x.D)} is lit. So ${n(x.E)} may be on or dark.`
  });

  /* ---------- it takes both ---------- */
  add('joint', [4, 6], 'A joint takes both. Dark behind it and one start lit, so the other is dark. Lit behind it, and it says nothing about its starts.', {
    mix: lv => [[0, 1, 1], [0, 1, 2], [1, 1, 1], [1, 1, 2], [1, 0, 2], [0, 2, 2]].filter(m => lv > 4 || m[0] + m[1] + m[2] < 4),
    build(r, lv, B) {
      const D = B.lamp(), E = B.lamp(), F = B.joint(D, E, B.lamp(1)), A = B.lamp(1), Q = B.lamp(), C = B.joint(A, Q, B.lamp(0)); if (lv > 4 && r.chance(0.7)) B.feed(Q, 1); if (r.chance(lv === 4 ? 0.5 : 0.8)) B.chain(r.pick([F, A]), 1); if (lv === 6 && r.chance(0.6)) B.if(Q, B.lamp(), 0); return { must: [r.pick([D, E])], D, E, F, A, Q, C };
    },
    quick: 'legs', move: 'else', why: (n, x) => `${n(x.F)} can be lit without the joint, so ${list([n(x.D), n(x.E)].sort())} stay open. ${n(x.C)} is dark and ${n(x.A)} is on, so ${n(x.Q)} is dark.`
  });
  add('notboth', [6, 8], 'A dark lamp behind a joint says only: not both. Each start alone stays open.', {
    turn: 0.34, mix: (lv, t) => t ? [[0, 2, 0], [0, 2, 1], [1, 2, 1], [0, 3, 0], [0, 3, 1], [1, 2, 0]] : [[0, 1, 2], [0, 2, 2], [1, 1, 2], [0, 1, 3], [1, 0, 2]],
    build(r, lv, B, turned) {
      const A = B.lamp(turned ? 1 : undefined), Q = B.lamp(), deep = lv > 6 || r.chance(0.6), C = B.joint(A, Q, B.lamp(deep ? undefined : 0)); if (deep) { const D = B.if(C, B.lamp(0)); if (r.chance(0.6)) B.feed(D, 1); } else B.feed(C, 1);
      if (turned && r.chance(0.7)) B.feed(Q, 1); if (r.chance(0.6)) B.chain(A, 1); else if (lv > 6) { const L = B.lamp(1); B.chain(L, 1); } if (lv === 8 && r.chance(0.6)) B.if(Q, B.lamp(), 0); return { must: turned ? [Q] : [A, Q], A, Q, C };
    },
    quick: (x, T, t) => t ? 'loose' : 'alldark', move: t => t ? 'fits' : 'else', why: (n, x, T, t) => { const l = list([n(x.A), n(x.Q)].sort()); return t ? `${n(x.C)} is dark, so ${l} aren’t both on. ${n(x.A)} is on, so ${n(x.Q)} is dark.` : `${n(x.C)} is dark, so ${l} aren’t both on. Each of them alone can be.`; }
  });

  /* ---------- rings ---------- */
  const ring = (B, n) => { const l = range(n).map(() => B.lamp()); l.forEach((a, i) => B.if(a, l[(i + 1) % n])); return l; }, turnTo = (l, i) => l.slice(i).concat(l.slice(0, i));
  add('loop', [5, 7], 'Lamps that light each other in a ring stand or fall together.', {
    turn: 0.3, mix: (lv, t) => t ? [[2, 0, 1], [1, 0, 1], [2, 0, 2], [3, 0, 1]] : [[0, 2, 1], [0, 2, 0], [0, 3, 1], [1, 2, 0], [0, 3, 0], [1, 2, 1]],
    build(r, lv, B, lit) {
      const l = ring(B, lv === 7 ? r.pick([3, 4]) : 3), D = B.if(l[0], B.lamp(lit ? undefined : 0)), E = B.feed(l[2], 1)[0]; if (lit) B.set[l[1]] = 1; else if (r.chance(0.5)) B.chain(B.lamp(1), 1); if (r.chance(0.5)) B.chain(l[1], 1); return { must: lit ? [E] : [l[1]], l, D, E, lit };
    },
    quick: (x, T, t) => t ? 'feeds' : 'ring', move: t => t ? 'else' : 'fits',
    why: (n, x, T, t) => t ? `${n(x.l[1])} is lit, and round the ring so are ${list(x.l.filter(i => i !== x.l[1]).map(n).sort())}. But the ring can be on without ${n(x.E)}.` : `${n(x.D)} is dark, so ${n(x.l[0])} is dark. Going back round the ring, ${list(turnTo(x.l, 1).slice(0, -1).map(n).reverse())} are dark, too.`
  });
  add('ringopen', [8, 10], 'A ring holds itself up either way: all on fits, all dark fits. Only something from outside settles it, and a lit lamp behind it doesn’t.', {
    turn: 0.3, mix: (lv, t) => t ? [[1, 1, 0], [2, 1, 0], [1, 2, 0], [2, 2, 0], [1, 1, 1]] : [[0, 1, 1], [0, 1, 2], [0, 2, 1], [0, 2, 2], [0, 1, 3]],
    build(r, lv, B, on) { const a = ring(B, 3), X = B.if(a[0], B.lamp(0)), b = ring(B, lv > 8 && !on && r.chance(0.4) ? 4 : 3), Y = B.if(b[0], B.lamp(1)); if (on) { B.if(B.lamp(1), b[r.int(3)]); } return { must: [b[1 + r.int(2)], a[1 + r.int(2)]], a, X, b, Y }; },
    quick: (x, T, t) => t ? 'ringshy' : 'ring', move: t => t ? 'fits' : 'else',
    why: (n, x, T, t) => { const b = list(x.b.map(n).sort()); return t ? `Something lit feeds the ring of ${b}, so all of it is on. ${n(x.X)} is dark, so the other ring is dark.` : `${b} hold each other up: all on fits, all dark fits. ${n(x.X)} is dark, so the other ring is dark.`; }
  });

  /* ---------- a wire through a lamp ---------- */
  /** Lets lamp k stand as s: given, or worked out in one step or two. */
  function settle(r, B, k, s, steps, back) {
    if (!steps) { B.set[k] = s; return; } const way = back ? s ? 'm' : 'back' : r.pick(s ? ['go', 'night'] : ['back', 'bar']), M = B.lamp(); if (way === 'go') B.if(M, k); else if (way === 'night') B.if(M, k, 0); else if (way === 'back') B.if(k, M); else if (way === 'm') B.if(k, M, 0); else B.if(M, k, 1, 0); settle(r, B, M, way === 'go' || way === 'bar' ? 1 : 0, steps - 1);
  }
  const KEY = { id: 'key', holds: [1, 0, 0, 1], breaks: { 1: 'A boxed lamp stands one way the whole time.', 2: 'Nothing is counted here. A lamp is on or dark.' } };
  add('gate', [5, 8], 'Two wires that look the same can do opposite things. First find how their gates stand.', {
    law: KEY, turn: 0.33, mix: (lv, t) => t ? [[0, 2, 0], [0, 3, 0], [0, 2, 1], [1, 2, 0], [0, 4, 0], [1, 3, 0], [0, 1, 1, 1], [0, 2, 1, 1], [0, 1, 2, 1]] : [[1, 1, 0], [1, 2, 0], [2, 1, 0], [2, 2, 0], [1, 1, 1], [1, 2, 1], [0, 1, 1, 1], [1, 1, 1, 1], [0, 1, 2, 1]],
    build(r, lv, B, turned, mix) {      // the fourth number: one of the two wires starts at a dark lamp and says nothing
      const mute = !!mix[3], A = B.lamp(mute ? 0 : 1), K = B.lamp(), Q = B.gate(A, K, B.lamp()), C = B.lamp(1), L = B.lamp(), D = B.gate(C, L, B.lamp()), n = lv === 5 ? [0, 1] : lv === 8 ? [1, 2] : [1, 1]; settle(r, B, K, turned ? 0 : 1, n[0]); settle(r, B, L, 0, B.n > 7 ? 1 : n[1]); if (B.n < 9 && r.chance(0.4)) B.if(B.lamp(), K); return { must: [Q, D], A, K, Q, C, L, D, mute };
    },
    quick: 'wire', why: (n, x, T, t) => x.mute ? `${n(x.L)} is dark, so the wire from ${n(x.C)} keeps ${n(x.D)} dark. ${n(x.A)} is dark, so its wire says nothing, and ${n(x.Q)} stays open.` : t ? `${list([n(x.K), n(x.L)].sort())} are both dark, so both wires keep their ends dark: ${list([n(x.Q), n(x.D)].sort())} are dark.` : `${n(x.L)} is dark, so the wire from ${n(x.C)} keeps ${n(x.D)} dark. ${n(x.K)} is on, so the wire from ${n(x.A)} lights ${n(x.Q)}.`
  });
  add('blindgate', [7, 9], 'A wire through a lamp that nobody knows says nothing about its end.', {
    turn: 0.3, not: 'forward', mix: (lv, t) => t ? [[2, 0, 0], [3, 0, 0], [2, 0, 1], [2, 1, 0], [3, 0, 1]] : [[1, 0, 2], [0, 1, 2], [1, 0, 1], [0, 1, 1], [2, 0, 2], [1, 1, 2]],
    build(r, lv, B, turned) {
      const mute = !turned && r.chance(0.55), A = B.lamp(mute ? 0 : 1), K = B.lamp(mute ? r.int(2) : undefined), Q = B.gate(A, K, B.lamp()), C = B.lamp(1), L = B.lamp(), D = B.gate(C, L, B.lamp());      // mute: the box is known, but the start is dark
      settle(r, B, L, turned || r.chance(0.5) ? 1 : 0, turned ? 1 : lv - 6 > 2 ? 2 : r.pick([1, lv - 6]), true); if (turned) settle(r, B, K, 1, 1); else if (!mute && B.n < 9 && r.chance(0.5 + 0.15 * (lv - 7))) { if (r.chance(0.5)) B.if(K, B.lamp()); else B.if(B.lamp(0), K); } if (B.n < 9 && lv > 7 && r.chance(0.5)) B.if(D, B.lamp(), r.pick([0, 1])); return { must: turned ? [Q, D] : [Q], A, K, Q, C, L, D, mute };
    },
    quick: (x, T, t) => t ? 'shy' : x.mute ? T.map((v, i) => i === x.Q ? T[x.K] : v) : 'wire', move: t => t ? 'fits' : 'else', why: (n, x, T, t) => t ? `${list([n(x.K), n(x.L)].sort())} aren’t given, but both can be worked out: both are on. So the wires light ${list([n(x.Q), n(x.D)].sort())}.` : x.mute ? `${n(x.A)} is dark, so its wire says nothing, and ${n(x.Q)} stays open. ${n(x.C)} is on: ${n(x.D)} is ${S.st(T[x.D])}, like ${n(x.L)}.` : `Nobody knows ${n(x.K)}, so the wire from ${n(x.A)} may light ${n(x.Q)} or keep it dark. ${n(x.L)} is ${S.st(T[x.L])}, and so is ${n(x.D)}.`
  });
  add('telltale', [8, 10], 'The wire tells on its gate: what it did shows how the gate stands.', {
    law: KEY, turn: 0.35, mix: (lv, t) => t ? [[0, 1, 1], [1, 1, 0], [1, 1, 1], [0, 2, 1], [1, 2, 0], [1, 2, 1]] : [[2, 0, 1], [1, 0, 1], [2, 0, 2], [3, 0, 0], [2, 1, 0], [2, 1, 1]],
    build(r, lv, B, turned) {
      const s = turned ? 0 : 1, A = B.lamp(lv > 9 ? undefined : 1), K = B.lamp(), Q = B.gate(A, K, B.lamp(s)); if (lv > 9) settle(r, B, A, 1, 1); let D = null;
      if (lv > 8) { const C = B.lamp(r.chance(0.4) ? 0 : 1), L = B.lamp(); if (r.chance(0.5)) B.two(...r.shuffle([K, L])); else if (s) B.if(K, L); else B.if(K, L, 0); D = B.gate(C, L, B.lamp()); }      // what one gate tells goes on to a second one
      if (B.n < 9 && (D === null || r.chance(0.4))) B.if(K, B.lamp(), turned && r.chance(0.5) ? 0 : 1); if (B.n < 9 && r.chance(0.7)) B.if(B.lamp(), K, r.pick([0, 1])); if (B.n < 9 && r.chance(0.4)) B.if(D === null ? K : D, B.lamp(), 1, r.pick([0, 1])); return { must: D !== null && r.chance(0.6) ? [K, D] : [K], A, K, Q, s };
    },
    quick: 'shy', why: (n, x, T, t) => `${n(x.A)} is on. With ${n(x.K)} ${S.st(1 - x.s)}, its wire would ${t ? `light ${n(x.Q)}` : `keep ${n(x.Q)} dark`}. But ${n(x.Q)} is ${t ? 'dark' : 'lit'}, so ${n(x.K)} is ${S.st(x.s)}.`
  });
  add('silentgate', [10, 12], 'A wire tells on its gate only if it had something to say. With its start dark it did nothing, and the gate stays open.', {
    turn: 0.3, mix: (lv, t) => t ? [[3, 0, 0], [2, 0, 1], [4, 0, 0], [2, 1, 0], [3, 1, 0]] : [[1, 0, 1], [1, 0, 2], [2, 0, 1], [2, 0, 2], [1, 1, 1], [1, 1, 2]],
    build(r, lv, B, turned) {
      const A = B.lamp(), K = B.lamp(), Q = B.gate(A, K, B.lamp(1)), C = B.lamp(), L = B.lamp(), D = B.gate(C, L, B.lamp(turned || r.chance(0.6) ? 1 : 0)), n = lv - 10, which = r.chance(0.5); settle(r, B, A, turned ? 1 : 0, n > 1 || n && which ? 1 : 0); settle(r, B, C, 1, n > 1 || n && !which ? 1 : 0);
      if (B.n < 9 && (n < 2 || r.chance(0.5))) B.if(K, B.lamp(), r.pick([0, 1])); if (B.n < 9) B.if(L, B.lamp(), r.pick([0, 1]), r.pick([0, 1]) || 1); return { must: [K, L], A, K, Q, C, L, D };
    },
    quick: (x, T, t) => t ? 'shy' : 'tale', move: t => t ? 'fits' : 'else', why: (n, x, T, t) => t ? `${list([n(x.A), n(x.C)].sort())} are on, so both wires show how their boxed lamps stand: ${list([n(x.Q), n(x.D)].sort())} are lit, so ${list([n(x.K), n(x.L)].sort())} are on.` : `${n(x.A)} is dark, so its wire says nothing, and ${n(x.K)} stays open. ${n(x.C)} is on and ${n(x.D)} is ${T[x.D] ? 'lit' : 'dark'}, so ${n(x.L)} is ${S.st(T[x.L])}.`
  });

  /* ---------- one fact, many wires ---------- */
  add('empty', [5, 7], 'A wire that speaks in the dark can be read backwards, too: its end is dark, so its start must be on.', {
    mix: lv => [[1, 0, 1], [2, 0, 1], [1, 1, 1], [2, 1, 1], [1, 0, 2], [1, 1, 2]].filter(m => lv > 5 || m[0] + m[1] + m[2] < 4),
    build(r, lv, B) {
      const C = B.lamp(0), D = B.lamp(), F = B.lamp(1), G = B.if(F, B.lamp(), 0); B.if(D, C, 0); r.shuffle([() => B.if(C, B.lamp(), 0), () => B.chain(D, 1), () => B.feed(C, 1), () => B.chain(G, 1), () => B.if(D, B.lamp(), 1, 0)]).slice(0, lv === 5 ? 2 : 3).forEach(f => f()); return { must: [D, G], C, D, F, G };
    },
    quick: 'plain', move: 'else', why: (n, x) => `With ${n(x.D)} dark, ${n(x.C)} would light, but it is dark. So ${n(x.D)} is on. ${n(x.F)} is lit, so its wire says nothing about ${n(x.G)}.`
  });
  add('chainback', [6, 9], 'Start at the dark lamp. From there one way leads back. From the lit one many lead forward, and none arrives.', {
    law: { id: 'back', holds: [1, 0, 0, 0], breaks: { 1: 'From the lit lamp many ways lead on. None gets there.', 2: 'Nothing is early or late here.', 3: 'Nothing blocks. No wire here keeps a lamp dark.' } },
    turn: 0.33, mix: (lv, t) => t ? [[1, 0, 1], [1, 0, 2], [2, 0, 1], [2, 0, 2]] : [[1, 1, 1], [1, 1, 0], [2, 1, 1], [1, 1, 2], [1, 2, 1], [1, 2, 0], [0, 2, 1]],
    build(r, lv, B, turned) {
      const L = B.lamp(1), p = B.chain(L, 1)[0], q = B.chain(L, 1)[0], Z = B.if(p, B.lamp()); B.if(q, Z); const V = B.lamp(0), n = lv < 8 ? 2 : 3;
      if (turned) { const T = B.if(V, B.lamp()), up = B.feed(T, lv < 8 ? 1 : 2); if (r.chance(0.6)) B.feed(Z, 1); return { must: [last(up)], L, V, T, X: last(up) }; }
      const up = B.feed(V, n); if (B.n < 9 && r.chance(0.7)) B.feed(Z, 1); return { must: [last(up)], L, V, up, X: last(up) };
    },
    quick: (x, T, t) => t ? 'last' : 'forward', why: (n, x, T, t) => t ? `${n(x.V)} is dark, but its wire leads to ${n(x.T)}, not from it. So it says nothing, and ${n(x.X)} stays open.` : `Go back from ${n(x.V)}, which is dark: ${list(x.up.map(n))} must be dark, too. The light from ${n(x.L)} never gets there.`
  });
  /** A walk over mixed wires: every step settles the next lamp, forwards or backwards. The last wire has nothing to say. */
  add('squeeze', [8, 11], 'One fact runs through many kinds of wire, backwards and forwards, until a wire has nothing to say.', {
    mix: lv => [[1, 1, 1], [2, 1, 1], [1, 2, 1], [1, 1, 2], [1, 0, 1], [0, 1, 1], [0, 2, 1]].filter(m => lv > 8 || m[0] + m[1] + m[2] < 4),
    build(r, lv, B) {
      const s0 = r.int(2), G = B.lamp(s0), len = [3, 4, 5, 5][lv - 8], walk = [[G, s0]], used = []; let c = G, s = s0;
      for (let i = 0; i < len; i++) {
        const l = (s ? [['f1', 1], ['f0', 0], ['b0', 0]] : [['n1', 1], ['r', 0], ['m', 1]]).concat(used.includes('two') ? [] : [['two', s]]).filter(([k]) => k !== last(used)), fresh = l.filter(([k]) => !used.includes(k)), [k, v] = r.pick(fresh.length ? fresh : l), z = B.lamp(); used.push(k);
        if (k === 'f1') B.if(c, z); else if (k === 'f0') B.if(c, z, 1, 0); else if (k === 'b0') B.if(z, c, 1, 0); else if (k === 'n1') B.if(c, z, 0); else if (k === 'r') B.if(z, c); else if (k === 'm') B.if(z, c, 0); else B.two(...r.shuffle([c, z])); walk.push([c = z, s = v]);
      }
      const E = B.lamp(), end = r.pick(s ? [['q1', 1], ['l1', 1]] : [['d', 0], ['x', 1]]); if (end[0] === 'q1') B.if(c, E, 0); else if (end[0] === 'l1') B.if(E, c); else if (end[0] === 'd') B.if(c, E); else B.if(c, E, 1, 0); if (B.n < 9 && r.chance(0.5)) B.chain(E, 1); return { must: [E, c], walk, E, c, lie: end[1] };
    },
    quick: (x, T) => T.map((v, i) => i === x.E ? x.lie : v), move: 'else', why: (n, x) => `One after the other: ${x.walk.slice(1).map(([i, s]) => `${n(i)} ${S.st(s)}`).join(', ')}. The last wire has nothing to say, so ${n(x.E)} stays open.`
  });
  add('legs', [9, 12], 'Prove one start of a joint first. Then the dark lamp behind it speaks about the other, and that goes on.', {
    mix: lv => lv < 11 ? [[1, 1, 0], [2, 1, 0], [1, 2, 0], [1, 1, 1], [2, 1, 1], [1, 2, 1]] : [[2, 1, 0], [1, 2, 0], [2, 2, 0], [1, 2, 1], [2, 1, 1]],
    build(r, lv, B) {
      const A = B.lamp(), Q = B.lamp(), C = B.joint(A, Q, B.lamp(0)); settle(r, B, A, 1, lv === 9 ? 1 : r.pick([1, 1, 2])); const E = B.lamp(); B.if(E, Q, 0); let end = E, M = null; if (lv > 10) { M = B.lamp(); B.joint(E, M, B.lamp(0)); end = M; if (B.n < 9 && r.chance(0.6)) B.if(M, B.lamp(), 0); }       const more = r.shuffle([() => B.if(E, B.lamp(), 1, 0), () => B.feed(Q, 1), () => B.if(Q, B.lamp()), () => B.if(B.lamp(), E), () => B.if(E, B.lamp())]); for (let k = lv > 10 ? 1 : 2; k > 0 && B.n < 9; k--) more[k](); return { must: [end], A, Q, C, E, M };
    },
    quick: 'loose', why: (n, x) => x.M === null ? `${n(x.A)} is on and ${n(x.C)} is dark, so ${n(x.Q)} is dark. With ${n(x.E)} dark, ${n(x.Q)} would light, so ${n(x.E)} is on.` : `${n(x.A)} is on, so the first joint makes ${n(x.Q)} dark. Then ${n(x.E)} must be on, and the second joint makes ${n(x.M)} dark.`
  });

  /* ---------- what if? ---------- */
  add('cases', [6, 8], 'You can know how it ends without knowing which way it went.', {
    foil: 0.5, even: true,
    build(r, lv, B, turned, mix, foil) {
      const A = B.lamp(), Q = foil ? B.if(A, B.lamp(), 1, 0) : B.if(A, B.lamp(), 0), bar = r.chance(0.35), D = B.lamp(), a = lv > 6 && r.chance(0.6) ? B.chain(A, 1)[0] : A, b = lv > 7 && r.chance(0.6) ? B.chain(Q, 1)[0] : Q; B.if(a, D, 1, bar ? 0 : 1); B.if(b, D, 1, bar ? 0 : 1); const E = r.chance(0.7) ? bar ? B.if(D, B.lamp(), 0) : B.if(D, B.lamp()) : null; if (B.n < 8 && r.chance(0.5)) B.if(D, B.lamp(), bar ? 0 : 1, bar ? 1 : 0);
      return { must: [D, sure(r, B)], A, Q, D, bar, look: [D, bar ? 0 : 1] };
    },
    open: (n, x) => `${list([n(x.A), n(x.Q)].sort())} can both be dark, for ${n(x.A)} only keeps ${n(x.Q)} dark. Then nothing ${x.bar ? `keeps ${n(x.D)} dark` : `lights ${n(x.D)}`}, so ${n(x.D)} stays open.`, check: (d, T, x) => H.careful(d)[x.D] === '?', quick: 'nothing', why: (n, x) => x.bar ? `With ${n(x.A)} on, ${n(x.D)} is kept dark. With ${n(x.A)} dark, ${n(x.Q)} is on and keeps it dark, too. So ${n(x.D)} is dark either way.` : `With ${n(x.A)} on, the light gets to ${n(x.D)}. With ${n(x.A)} dark, ${n(x.Q)} is on, and it gets there from ${n(x.Q)}. So ${n(x.D)} is on.`
  });
  add('short', [7, 9], 'Two starts of a joint that hang on one lamp: that lamp is known, though neither start is.', {
    foil: 0.5, even: true,
    build(r, lv, B, turned, mix, foil) {
      const K = B.lamp(), A = B.chain(K, lv > 8 && r.chance(0.6) ? 2 : 1), Q = B.chain(K, 1), deep = r.chance(0.5), C = B.joint(last(A), last(Q), B.lamp(deep ? undefined : foil ? 1 : 0)); if (deep) B.if(C, B.lamp(foil ? 1 : 0)); const Z = sure(r, B); if (B.n < 9 && r.chance(0.6)) B.feed(K, 1); if (B.n < 9 && r.chance(0.4)) B.if(K, B.lamp(), 0); return { must: [K, Z], K, A, Q, C, deep, look: [K, 0] };
    },
    open: (n, x) => `With ${n(x.K)} on, ${list([n(last(x.A)), n(last(x.Q))].sort())} light, and so does ${n(x.C)}. Nothing says that ${n(x.C)} is dark, so ${n(x.K)} stays open.`, check: (d, T, x) => H.careful(d)[x.K] === '?', quick: 'careful', why: (n, x) => `With ${n(x.K)} on, ${list([n(last(x.A)), n(last(x.Q))].sort())} would light, and their joint would light ${n(x.C)}. But ${n(x.C)} ${x.deep ? 'must be' : 'is'} dark.`
  });
  add('tailbite', [7, 10], 'A ring with one “no” in it bites its own tail: whoever starts it puts himself out.', {
    foil: 0.5, even: true, turn: 0.45,
    build(r, lv, B, on, mix, foil) {
      if (foil) on = r.chance(0.5); const cancel = foil && r.chance(0.5), n = lv < 9 ? r.pick([2, 3, 3]) : r.pick([3, 4]), l = range(n).map(() => B.lamp()), A = l[0], pair = n > 2 && r.chance(0.6) ? 1 + r.int(n - 2) : -1;      // pair: a link with two arrowheads. The ring works the same, but it isn't one that can be spotted by its arrows
      for (let i = 0; i < n; i++) { const z = l[(i + 1) % n]; if (i === pair && !(cancel && i === 1)) B.two(...r.shuffle([l[i], z])); else if (on && (i === 0 || cancel && i === 1)) B.if(l[i], z, 0); else B.if(l[i], z, 1, !on && (i === n - 1 || cancel && i === 0) ? 0 : 1); }
      r.shuffle([() => on ? B.chain(A, 1) : B.if(A, B.lamp(), 0), () => on ? B.if(A, B.lamp(), 1, 0) : B.feed(A, 1), () => B.chain(l[1], 1), () => on ? B.feed(A, 1) : B.chain(A, 1)]).slice(0, lv < 9 ? 1 : 2).forEach(f => f()); return { must: [foil && !cancel ? l[1] : A, sure(r, B)], not: foil && !cancel ? [A] : [], A, l, on, cancel, look: [cancel ? A : l[1], on ? 1 : 0] };
    },
    open: (n, x) => x.cancel ? `The two ${x.on ? 'black starts' : 'bars'} in the ring cancel each other: with ${n(x.A)} on every wire holds, and with ${n(x.A)} dark as well.` : `${n(x.A)} works on itself and must be ${x.on ? 'on' : 'dark'}. But then its wire to ${n(x.l[1])} says nothing, so ${n(x.l[1])} stays open.`, check: (d, T, x) => H.careful(d)[x.A] === '?', quick: 'nothing', why: (n, x, T, t) => t ? `With ${n(x.A)} dark, ${list(x.l.slice(1).map(n))} would light, and ${n(last(x.l))} would light ${n(x.A)}. So ${n(x.A)} can’t be dark.` : `With ${n(x.A)} on, ${list(x.l.slice(1).map(n))} would light, and ${n(last(x.l))} would make ${n(x.A)} dark. So ${n(x.A)} can’t be on.`
  });
  add('whichever', [9, 12], 'One of two is dark, and nobody knows which. If either will do, that is enough.', {
    foil: 0.5, even: true,
    build(r, lv, B, turned, mix, foil) {
      const A = B.lamp(), Q = B.lamp(), deep = lv > 10 && r.chance(0.5), C = B.joint(A, Q, B.lamp(deep ? undefined : foil ? 1 : 0)), D = B.lamp(); if (deep) B.if(C, B.lamp(foil ? 1 : 0)); const Z = sure(r, B), a = lv > 9 && r.chance(0.5) ? B.if(A, B.lamp(), 0) : null; if (a !== null) B.if(a, D); else B.if(A, D, 0); B.if(Q, D, 0);
      const E = r.chance(0.7) ? B.if(D, B.lamp()) : null; if (B.n < 9 && r.chance(0.6)) B.if(E === null ? D : E, B.lamp(), 1, 0); return { must: [D, Z], A, Q, C, D, a, deep, look: [D, 1] };
    },
    open: (n, x) => `${n(x.C)} doesn’t have to be dark, so ${list([n(x.A), n(x.Q)].sort())} can both be on. Then nothing lights ${n(x.D)}, and ${n(x.D)} stays open.`, check: (d, T, x) => H.careful(d)[x.D] === '?', quick: 'careful', why: (n, x) => `${n(x.C)} ${x.deep ? 'must be' : 'is'} dark, so ${list([n(x.A), n(x.Q)].sort())} aren’t both on. At least one is dark, and whichever it is, that lights ${n(x.D)}.`
  });
  add('selfgate', [10, 12], 'A wire that works its own gate: try both ways, and one of them undoes itself.', {
    foil: 0.5, even: true, turn: 0.5,
    build(r, lv, B, on, mix, foil) {
      if (foil) on = r.chance(0.5); const behind = foil && r.chance(0.7);      // behind: the box is settled, but not the lamp after it. Else the start is dark
      const A = B.lamp(), K = B.lamp(), Q = B.gate(A, K, B.lamp()), far = [B.lamp()]; if (lv > 11 || lv > 10 && r.chance(0.5)) far.push(B.lamp());
      const pair = r.chance(0.65), inner = pair && far.length > 1, two = (a, b) => B.two(...r.shuffle([a, b]));      // pair: one link has two arrowheads, so the ring can't be spotted by its arrows
      if (pair && !inner && !on && !behind) two(Q, far[0]); else B.if(Q, far[0], on ? 0 : 1); if (inner) two(...far); else if (far.length > 1) B.if(...far); if (pair && !inner && on && !behind) two(last(far), K); else B.if(last(far), K, 1, on ? 1 : 0);
      settle(r, B, A, foil && !behind ? 0 : 1, lv > 10 && r.chance(0.6) ? 1 : 0); r.shuffle([() => B.if(K, B.lamp(), on ? 1 : 0), () => B.if(Q, B.lamp(), on ? 1 : 0, on ? 0 : 1), () => B.if(B.lamp(), K, 1, 1), () => B.if(Q, B.lamp(), on ? 0 : 1)]).slice(0, 1).forEach(f => B.n < 9 && f()); return { must: [foil && behind ? far[0] : K, sure(r, B)], not: behind ? [K, Q] : [], A, K, Q, on, far, behind, look: [behind ? far[0] : K, on ? 1 : 0] };
    },
    open: (n, x) => x.behind ? `${n(x.K)} must be ${x.on ? 'on' : 'dark'}, and ${n(x.Q)} with it. Then the wire from ${n(x.Q)} to ${n(x.far[0])} says nothing, so ${n(x.far[0])} stays open.` : `${n(x.A)} is dark, so its wire says nothing, and the ring has a gap. ${n(x.K)} can be on or dark, and every wire holds.`, check: (d, T, x) => H.careful(d)[x.K] === '?', quick: 'careful', why: (n, x, T, t) => t ? `With ${n(x.K)} dark, ${n(x.Q)} would be dark and ${list(x.far.map(n))} on, and that lights ${n(x.K)}. So ${n(x.K)} is on, and ${n(x.Q)} with it.` : `With ${n(x.K)} on, ${list([x.Q].concat(x.far).map(n))} would light, and that makes ${n(x.K)} dark. So ${n(x.K)} is dark, and ${n(x.Q)} with it.`
  });
  /* Two lamps, each fed by both arms. Of each: the second arm lights it as well (same: it is on), keeps it dark (differ) or may do nothing (gap). Both on, one of them, none: a third each. */
  const ARMS = [['same', 'same'], ['same', 'same'], ['same', 'same'], ['same', 'same'], ['same', 'gap'], ['same', 'gap'], ['same', 'gap'], ['same', 'differ'], ['gap', 'gap'], ['gap', 'gap'], ['gap', 'differ'], ['gap', 'differ']];
  add('fork', [10, 12], 'Suppose a lamp on, suppose it dark, and follow both. What comes out the same both times is known.', {
    even: true,
    build(r, lv, B) {
      const A = B.lamp(), long = lv > 10 ? r.int(4) : 9, l = r.pick(ARMS).map((k, i) => { const Z = B.lamp(), N = k === 'gap' ? B.if(A, B.lamp(), 1, 0) : B.if(A, B.lamp(), 0); B.if(long === i ? B.if(A, B.lamp()) : A, Z); B.if(N, Z, 1, k === 'differ' ? 0 : 1); return { k, Z, N }; }), Z = sure(r, B);
      if (B.n < 9 && r.chance(lv > 11 ? 0.9 : 0.5)) B.if(r.pick(l).Z, B.lamp(), 1, r.int(2)); return { must: [l[0].Z, l[1].Z, Z], A, l, open: l.filter(a => a.k !== 'same'), gap: l.some(a => a.k === 'gap') };
    },
    check: (d, T, x) => x.l.every(a => T[a.Z] === (a.k === 'same' ? 1 : '?') && H.careful(d)[a.Z] === '?'), quick: (x, T) => T.map((v, i) => { const a = x.l.find(q => q.Z === i); return !a ? v : a.k === 'gap' ? 1 : x.gap ? v : '?'; }), move: (t, x) => x.gap ? 'else' : 'fits',
    why: (n, x) => { const [a, b] = x.l, say = q => q.k === 'same' ? `${n(q.N)} lights ${n(q.Z)}` : q.k === 'differ' ? `${n(q.N)} keeps ${n(q.Z)} dark` : `${n(q.N)} may be dark`, both = a.k === 'gap' && b.k === 'gap', o = x.open.map(q => n(q.Z)).sort(); return `With ${n(x.A)} on, ${list([n(a.Z), n(b.Z)].sort())} light. With ${n(x.A)} dark, ${both ? `${list([n(a.N), n(b.N)].sort())} may be dark` : `${say(a)}${x.open.length === 1 ? ', but ' : ' and '}${say(b)}`}. So ${o.length ? `${list(o)} ${o.length > 1 ? 'stay' : 'stays'} open` : `${list([n(a.Z), n(b.Z)].sort())} are on either way`}.`; }
  });

  /* ---------- held back for the measurement: two wires, mirror and oneof, and what they ask for, that no idea above uses ---------- */
  add('mirror', [7, 10], 'A wire from dark to dark is a plain wire seen from behind: light runs along it against its arrow.', {
    held: true, turn: 0.4, mix: (lv, t) => t ? [[1, 1, 1], [1, 2, 1], [1, 1, 2], [2, 1, 1]] : [[2, 0, 1], [1, 0, 1], [1, 0, 2], [2, 0, 2], [1, 1, 1]],
    build(r, lv, B, dark) {
      const n = [2, 2, 3, 3][lv - 7], no = (a, b) => B.if(a, b, 0, 0);
      if (dark) { let a = B.lamp(0); const l = [a]; for (let i = 0; i < n; i++) l.push(a = no(a, B.lamp())); const Z = B.lamp(); no(Z, r.pick(l.slice(1))); if (lv > 7) B.if(l[1], B.lamp(), r.pick([0, 1])); const X = B.lamp(), Y = B.lamp(1); no(X, Y); return { must: [last(l), Z, X], l, Z, dark, X, Y }; }      // X has to be read against its arrow: without that nobody would need the thought
      let b = B.lamp(1); const l = [b]; for (let i = 0; i < n; i++) { const a = B.lamp(); no(a, b); l.push(b = a); } const Z = no(l[0], B.lamp()); if (lv > 7) B.if(l[1], B.lamp(), 1, r.pick([0, 1])); if (r.chance(0.5)) no(B.lamp(), l[0]); return { must: [last(l), Z], l, Z, dark };
    },
    quick: (x, T, t) => t ? 'last' : 'forward', why: (n, x, T, t) => t ? `From ${n(x.l[0])} the dark runs on to ${list(x.l.slice(1).map(n))}. With ${n(x.X)} dark, ${n(x.Y)} would be dark, so ${n(x.X)} is on. ${n(x.Z)} stays open.` : `With ${n(x.l[1])} dark, ${n(x.l[0])} would be dark, but it is lit. So ${list(x.l.slice(1).map(n))} ${x.l.length > 2 ? 'are' : 'is'} on. ${n(x.Z)} stays open.`
  });
  add('oneof', [8, 11], 'Exactly one: light out of darkness, and darkness out of light.', {
    held: true, mix: lv => [[1, 1, 1], [1, 2, 0], [1, 2, 1], [2, 1, 1], [1, 1, 2], [2, 2, 0]],
    build(r, lv, B) {
      const trio = l => { B.w.push({ k: 'one', l }); return l; }, a = [B.lamp(0), B.lamp(0), B.lamp()], b = [a[2], B.lamp(), B.lamp()]; trio(a); trio(b); let end = b[2];
      if (lv > 9) { B.set[a[1]] = null; const M = B.lamp(1); B.if(M, a[1], 1, 0); } if (lv > 10 && B.n < 8) { const c = [b[1], B.lamp(0), B.lamp()]; trio(c); end = c[2]; } else B.if(end, B.lamp(), r.pick([0, 1])); if (B.n < 9 && r.chance(0.6)) B.if(r.pick([b[1], end]), B.lamp(), r.pick([0, 1])); return { must: [end, a[2]], a, b, end };
    },
    quick: 'last', why: (n, x, T) => `${list([x.a[0], x.a[1]].map(n).sort())} are dark, so ${n(x.a[2])} is the one that is on. Then ${list([x.b[1], x.b[2]].map(n).sort())} must be dark.`
  });
  add('twist', [3, 5], 'Count the twists. An even number between two lamps, and they stand alike. An odd number, and they differ.', {
    mix: () => [[1, 1, 1], [2, 1, 0], [1, 2, 0], [2, 1, 1], [1, 2, 1], [1, 1, 2]],
    build(r, lv, B) {
      const n = lv - 1, l = [B.lamp(r.int(2))], tw = (a, b) => { B.w.push(Object.assign({ k: 'twist' }, r.chance(0.5) ? { a, b } : { a: b, b: a })); return b; }; const plain = lv > 3 && r.chance(0.7) ? 1 + r.int(n - 1) : -1; let c = B.set[l[0]];      // plain: from height 4 on one link is an ordinary wire, and it has to be read backwards
      for (let i = 0; i < n; i++) { const a = last(l), z = B.lamp(); if (i === plain) { B.if(z, a, 1, 1 - c); c = 0; } else { tw(a, z); c = 1 - c; } l.push(z); } if (r.chance(0.5) && B.n < 8) tw(r.pick(l.slice(1)), B.lamp()); if (B.n < 8) tw(B.lamp(), B.lamp()); if (B.n < 9 && r.chance(0.5)) B.if(last(l), B.lamp(), r.pick([0, 1])); return { must: [last(l), l[l.length - 2]], l, plain };
    },
    quick: 'alike', why: (n, x, T) => `${x.plain < 0 ? 'Every twist turns it round' : 'One after the other'}: ${x.l.map((i, k) => `${n(i)} ${S.st(T[i])}`).join(', ')}.`
  });
  P.ideas.sort((a, b) => a.lv[0] - b.lv[0] || a.lv[1] - b.lv[1]);

  /* ---------- guided puzzles: the screen first, then one new sign each. None of them says a thought that an idea is about ---------- */
  const I = (a, b, s = 1, v = 1) => ({ k: 'if', f: [[a, s]], t: b, v });
  /** at: lamps in reading order, then the joints. */
  const guided = (at, set, w, ask, why, steps, o) => () => { const d = { n: set.length, at, w, set, ask, why }; return Object.assign({ ask: P.ASK, data: d, answer: S.marks(d), guide: steps.concat([['Every ringed lamp has a mark. Check sends the current.', 'main']]).map(([say, at]) => ({ say, at })) }, o || {}); };
  P.controls = guided([[0, 0], [3, 0], [0, 2], [3, 2]], [1, null, null, null], [I(0, 1), I(2, 3)], [1, 3], 'A is lit, so its wire lights B. Nobody knows C, so nobody knows D.',
    [['A is lit, and its wire says: if A is on, B is on. Tap On for B.', 'on'], ['The wire to D starts at C, and nobody knows C. D can be on or dark: tap Can’t be known.', 'open']]);
  const once = (name, f) => Object.assign(f, { once: name });
  const BAR = once('bar', guided([[0, 0], [3, 0], [0, 2], [3, 2]], [1, null, 1, null], [I(0, 1, 1, 0), I(2, 3)], [1, 3], 'A is on, so its bar keeps B dark. C is on, so its arrow lights D.', [['A new end: a bar. If A is on, B is dark. Tap Dark for B.', 'dark'], ['This wire has an arrow, as before. Tap On for D.', 'on']]));
  const BLACK = once('black', guided([[0, 0], [3, 0], [0, 2], [3, 2]], [0, null, 1, null], [I(0, 1, 0), I(2, 3)], [1, 3], 'A is dark, and its wire speaks while A is dark, so B is on. C is on and lights D.', [['A new start: black. It speaks while A is dark. A is dark, so tap On for B.', 'on'], ['A yellow start, as before: it speaks while C is on. Tap On for D.', 'on']]));
  const JOINT = once('joint', guided([[0, 0], [5, 1], [0, 2], [2.4, 1]], [1, null, 1], [{ k: 'if', f: [[0, 1], [2, 1]], t: 1, v: 1, j: 3 }], [1], 'A and C are both on, so the joint lights B.', [['A joint. It speaks only if both A and C are on. They are. Tap On for B.', 'on']]));
  const TWO = once('two', guided([[0, 0], [3, 0], [0, 2], [3, 2]], [1, null, 0, null], [{ k: 'two', a: 0, b: 1 }, { k: 'two', a: 2, b: 3 }], [1, 3], 'Two arrowheads: B is on like A, and D is dark like C.', [['Two arrowheads: A and B are always alike. A is on. Tap On for B.', 'on'], ['The same here, and C is dark. Tap Dark for D.', 'dark']]));
  const GATE = once('gate', guided([[0, 0], [2.6, 0], [5.2, 0], [0, 2], [2.6, 2], [5.2, 2], [0, 4], [2.6, 4], [5.2, 4]], [1, 1, null, 1, 0, null, 0, 1, null], [{ k: 'gate', a: 0, g: 1, b: 2 }, { k: 'gate', a: 3, g: 4, b: 5 }, { k: 'gate', a: 6, g: 7, b: 8 }], [2, 5, 8], 'A is on, so C is like B: on. D is on, so F is like E: dark. G is dark, so nobody knows J.', [['A is on, so its wire speaks: the lamps at “=” are alike. B is on: tap On for C.', 'on'], ['D is on, too. The lamp in this box is dark: tap Dark for F.', 'dark'], ['G is dark, so its wire says nothing. H and J needn’t be alike: tap Can’t be known.', 'open']]));
  const MIRROR = once('mirror', guided([[0, 0], [3, 0], [0, 2], [3, 2]], [0, null, 1, null], [I(0, 1, 0, 0), I(2, 3)], [1, 3], 'A is dark, and its wire says: if dark, then dark. So B is dark. C is on and lights D.', [['A black start and a bar: if A is dark, B is dark. Tap Dark for B.', 'dark'], ['A plain wire, as before. Tap On for D.', 'on']]));
  const ONE = once('one', guided([[0, 0], [4.6, 0], [2.3, 2.6], [2.3, 0.8]], [0, 1, null], [{ k: 'one', l: [0, 1, 2], j: 3 }], [2], 'Exactly one of A, B and C is on. It is B, so C is dark.', [['The 1 in the middle says: exactly one of A, B and C is on. It is B. Tap Dark for C.', 'dark']]));
  const TWIST = once('twist', guided([[0, 0], [3.4, 0], [0, 2], [3.4, 2]], [1, null, 0, null], [{ k: 'twist', a: 0, b: 1 }, { k: 'twist', a: 2, b: 3 }], [1, 3], 'A twist: the two lamps are never alike. A is on, so B is dark. C is dark, so D is on.', [['A twist: A and B are never alike. A is on. Tap Dark for B.', 'dark'], ['The same here, but C is dark. Tap On for D.', 'on']]));
  for (const [f, l] of [[BAR, ['selfwire', 'blocker']], [BLACK, ['nightlight', 'empty', 'cases', 'tailbite', 'fork', 'squeeze']], [JOINT, ['joint', 'notboth', 'short', 'legs', 'whichever']], [TWO, ['both']], [GATE, ['gate', 'blindgate', 'telltale', 'silentgate', 'selfgate']], [MIRROR, ['mirror']], [ONE, ['oneof']], [TWIST, ['twist']]]) for (const id of l) P.script['first_' + id] = f;

  /* ---------- Show me ---------- */
  const L = i => S.LET[i], fit = (at, ...l) => { const say = l.find(x => x.split(/\s+/).length <= 16); return { at, say }; };
  /** The first ringed lamp that the quick player gets wrong: [lamp, what it is, what the quick player says]. */
  const slip = it => { const a = it.trap && it.trap.answer, k = a ? a.findIndex((v, j) => v !== it.answer[j]) : 0; return [it.data.ask[k], it.answer[k], a ? a[k] : null]; };
  const ends = (d, i) => d.w.filter(w => single(w) && w.t === i && w.f[0][0] !== i), stateOf = (d, i) => d.set[i] === 1 ? 'lit' : d.set[i] === 0 ? 'dark' : null;
  const BEGIN = 'Follow the wires both ways. Where that ends, try a lamp on, then dark.';
  TR.helps.switch = {
    ask: 'else', kind: BEGIN, kinds: { fits: BEGIN },      // one sentence for all: two would tell a lamp that can’t be known from one that can
    /* The words go by the look of the board alone, the same for a lamp that is certain and for one that isn't. How a lamp stands is only said if it is given. */
    where(it) {
      const d = it.data, [i, right] = slip(it), again = fit('l' + i, `Try ${L(i)} both ways: once on, once dark. Follow every wire each time.`);
      const own = d.w.find(w => w.via); if (own) return fit('l' + own.f[0][0], `Two or more lamps stand near ${L(own.f[0][0])}. Which wires leave it, and where do they end?`);
      const g = d.w.find(w => w.k === 'gate' && (w.b === i || w.g === i)); if (g) return fit('l' + g.a, `A wire runs from ${L(g.a)} through the box to ${L(g.b)}. When does it speak?`);
      if (d.w.filter(w => S.lampsOf(w).includes(i)).length > 2) return again;
      const near = d.w.find(w => single(w) && w.f[0][0] !== w.t && (w.t === i && d.set[w.f[0][0]] !== null || w.f[0][0] === i && d.set[w.t] !== null)); if (near) { const k = near.t === i ? near.f[0][0] : near.t; return near.t === i ? fit('l' + k, `${L(k)} is ${stateOf(d, k)}. When does its wire to ${L(i)} speak?`) : fit('l' + k, `${L(i)} leads to ${L(k)}, and ${L(k)} is ${stateOf(d, k)}. What if ${L(i)} were on? What if dark?`); }
      const seen = new Set([i]); let q = [i], got = null; while (q.length && got === null) { q = q.flatMap(x => d.w.filter(w => S.lampsOf(w).includes(x)).flatMap(S.lampsOf)).filter(x => !seen.has(x) && seen.add(x)); const l = q.filter(x => d.set[x] !== null); if (l.length) got = l[0]; }
      return got === null ? again : fit('l' + got, `${L(got)} is ${stateOf(d, got)}. Go from ${L(got)} to ${L(i)}, wire by wire. What does each one say?`);
    },
    decided(it) {
      const d = it.data, [i, right, said] = slip(it), N = S.net(d); if (!it.trap) return null;
      if (right === '?') { for (const w of ends(d, i)) { const [a, s] = w.f[0]; if (d.set[a] === 1 - s) return fit('l' + a, `${L(a)} is ${stateOf(d, a)}, so its wire to ${L(i)} says nothing.`); } const g = d.w.find(w => w.k === 'gate' && w.g === i && d.set[w.a] === 0); return g ? fit('l' + g.a, `${L(g.a)} is dark, so its wire says nothing, and nothing about ${L(i)}.`) : null; }
      const root = back(d, i, N), lamp = root !== null && d.set[root] !== null; return lamp ? fit('l' + root, `${L(root)} is ${stateOf(d, root)}. With ${L(i)} ${S.st(1 - right)} it would be ${d.set[root] ? 'dark' : 'lit'}.`) : null;
    }
  };
  /** The given lamp that says no when lamp i is taken the other way: followed wire by wire from i alone. Null if none does by itself. */
  function back(d, i, N) {
    const free = Object.assign({}, d, { set: d.set.map(() => null) }), K = {}; free.set[i] = 1 - N.marks[i]; const l = S.follow(S.net(Object.assign({}, free, { w: d.w })), { lit: free.set[i] === 1 ? 1 << i : 0, dark: free.set[i] === 0 ? 1 << i : 0 }).waves.flat();
    for (const [, j, s] of l) if (d.set[j] !== null && d.set[j] !== s) return j; return null;
  }
})();
