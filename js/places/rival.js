/* Read the rival. Rock, paper, scissors against the Rival: the record of the rounds so far, and two more rounds to play.
   He goes by one habit, the same from the first round to the last, and mostly it looks at what you do: your first sign decides his second. Each habit is a character; its name is said when he is found out.

   item.data = { c: his character (BOOK), y: [your signs so far], r: [his signs], s: what he says he will play, for every round and for some that come later, or none,
                 no: a sign that you can’t play any more · t: [{ c, y, r }, { c, y, r }]: two tables instead of c, y, r · odds: { last, rows: [[R, P, S] × 3] }: only counts, by the sign you had played before; dice: [his signs if it comes to that, two for each of your nine pairs]
                 loose: the table (0 | 1) whose record fits many habits · arrows: the first height shows what his sign hangs on
                 near: [habits that are nearly right, for the run], why; good: only in the guided game: what the run says }
   Signs: 0 rock, 1 paper, 2 scissors; x + 1 beats x. Rounds count from 0, on the screen from 1.
   answer = the games: [[sign, sign]], at two tables [[sign, sign, table]]. After a lost game its two rounds stay in the record and another two follow: [[…], […]]. The last game counts: right if nobody could do better with what lies there.
   work   = { g: [games that are over], a: [sign or null, sign or null], at: the round that gets the next sign (0 | 1), t: the table or null, sit: a sign was tapped before a table } */
(function () {
  'use strict';
  const TR = globalThis.TR, D = it => it.data, seq = n => Array.from({ length: n }, (_, i) => i), f1 = x => String(Math.round(x * 10) / 10), SIGN = ['rock', 'paper', 'scissors'];
  const NUM = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'], num = n => NUM[n] || String(n), cap = s => s[0].toUpperCase() + s.slice(1);
  const up = (x, k) => (((x + k) % 3) + 3) % 3, won = (y, r) => y === r ? 0 : y === up(r, 1) ? 1 : -1;      // seen from the player's side
  const lead = (R, t) => TR.sum(seq(t).map(i => won(R.y[i], R.r[i]))), last = (l, s, t) => { for (let i = t - 1; i >= 0; i--) if (l[i] === s) return i; return -1; };

  /* ---------- habits ----------
     R = { y, r, s }. next(h, R, t) is what he plays in round t; look(h, R, t) → { s: the same, f: the cards it hangs on [[row, round] …], b: which half of the habit it is }, or null if he has nothing to go by yet. Nothing from round t on is looked at.
     ['fix', s] · ['own', k] k steps on from his last sign · ['you', k] from your last sign · ['you2', k], ['own2', k] from the round before last · ['said', k] from his own word
     ['res', w, d, l] after a round he won, a draw, a round he lost · ['score', a, e, b] while he leads, level, behind · ['rep', a, b] you played the same sign twice, you changed · ['turns', a, b] every second round
     ['step', k] k on from where you get with your last step once more · ['mem', k] k on from what you played last time after this sign · ['patient', k] stays, and after two losses in a row goes k on · ['tally', k] k on from the sign you played most (level: the later one) */
  /** What he plays in round t, or -1 if he has nothing to go by yet. */
  function next(h, R, t) {
    const y = R.y, r = R.r, k = h[1], a = y[t - 1], c = r[t - 1]; let j;
    switch (h[0]) {
      case 'fix': return k; case 'said': return (R.s[t] + k) % 3; case 'turns': return next(h[1 + t % 2], R, t);
      case 'own': return t < 1 ? -1 : (c + k) % 3; case 'you': return t < 1 ? -1 : (a + k) % 3; case 'you2': return t < 2 ? -1 : (y[t - 2] + k) % 3; case 'own2': return t < 2 ? -1 : (r[t - 2] + k) % 3; case 'step': return t < 2 ? -1 : (2 * a - y[t - 2] + 3 + k) % 3;
    }
    if (t < 1) return -1;
    switch (h[0]) {
      case 'res': return next(h[2 + won(a, c)], R, t); case 'score': { let l = 0; for (j = 0; j < t; j++) l += won(y[j], r[j]); return next(h[l < 0 ? 1 : l ? 3 : 2], R, t); } case 'rep': return next(h[t > 1 && a === y[t - 2] ? 1 : 2], R, t);
      case 'patient': return twoLost(R, t) ? (c + k) % 3 : c; case 'mem': j = last(y, a, t - 1); return j < 0 ? -1 : (y[j + 1] + k) % 3;
      default: { const n = [0, 0, 0]; for (j = 0; j < t; j++) n[y[j]]++; for (j = t - 1; n[y[j]] < Math.max(...n); j--); return (y[j] + k) % 3; }      // tally: the sign you played most; level: the later one
    }
  }
  const twoLost = (R, t) => t > 1 && R.r[t - 2] === R.r[t - 1] && won(R.y[t - 1], R.r[t - 1]) > 0 && won(R.y[t - 2], R.r[t - 2]) > 0;
  /** The same for the picture. */
  function look(h, R, t) {
    const s = next(h, R, t), y = R.y, r = R.r, a = y[t - 1]; if (s < 0) return null; const one = (...f) => ({ s, f, b: 0 }), half = (x, ...all) => Object.assign(look(x, R, t), { b: [...new Set(all.map(z => z.join()))].indexOf(x.join()) });
    switch (h[0]) {
      case 'own': return one(['r', t - 1]); case 'you': return one(['y', t - 1]); case 'you2': return one(['y', t - 2]); case 'own2': return one(['r', t - 2]); case 'said': return one(['s', t]); case 'step': return one(['y', t - 2], ['y', t - 1]);
      case 'turns': return half(h[1 + t % 2], h[1], h[2]); case 'rep': return half(h[t > 1 && a === y[t - 2] ? 1 : 2], h[1], h[2]); case 'res': return half(h[2 + won(a, r[t - 1])], h[1], h[3], h[2]); case 'score': { const l = lead(R, t); return half(h[l < 0 ? 1 : l ? 3 : 2], h[1], h[3], h[2]); }
      case 'patient': return twoLost(R, t) ? { s, f: [['r', t - 2], ['r', t - 1]], b: 1 } : one(['r', t - 1]); case 'mem': { const j = last(y, a, t - 1); return one(['y', t - 1], ['y', j], ['y', j + 1]); }
      case 'tally': return one(...seq(t).filter(j => (y[j] + h[1]) % 3 === s).map(j => ['y', j]));
    }
    return one();
  }
  const O = k => ['own', k], Y = k => ['you', k], S = k => ['said', k];

  /* ---------- who he can be ----------
     h: the habit · name · say: the habit in one sentence · two: its two halves in the order of `b`, where it has any · good: what he says when he is found out */
  const BOOK = {
    stone: { h: ['fix', 0], name: 'The rock', say: 'He plays rock. Always.', good: '“I like rock.”' },
    parrot: { h: Y(0), name: 'The parrot', say: 'He plays what you played last.', good: '“I only say what you say.”' },
    moth: { h: Y(2), name: 'The moth', say: 'He plays what your last sign beats.', good: '“I was so sure it would work this time.”' },
    general: { h: Y(1), name: 'The old general', say: 'He beats the sign you have just played.', good: '“I was ready for your last move.”' },
    fox: { h: S(2), name: 'The fox', say: 'He beats whoever believes him.', good: '“But I told you what I would play!”' },
    fan: { h: ['res', O(0), O(0), Y(0)], name: 'The fan', say: 'He plays the sign that won.', two: ['He won: the same sign again', 'You won: he takes your sign'], good: '“I only love winners.”' },
    mule: { h: ['res', O(0), O(0), Y(1)], name: 'The mule', say: 'He keeps his sign until it loses.', two: ['Not beaten: the same sign again', 'Beaten: what beats your sign'], good: '“I don’t give up a good sign.”' },
    gentleman: { h: ['res', Y(0), Y(2), Y(0)], name: 'The gentleman', say: 'He copies you, but after a draw he lets you win.', two: ['He copies your last sign', 'After a draw he lets that sign win'], good: '“A draw? After you, please.”' },
    cat: { h: ['rep', Y(1), Y(0)], name: 'The cat', say: 'He waits until you repeat a sign.', two: ['The same sign twice: he beats it', 'A new sign: he copies it'], good: '“Nobody repeats himself with me.”' },
    banker: { h: ['score', O(0), Y(1), Y(1)], name: 'The banker', say: 'As long as he leads, he changes nothing.', two: ['He leads: the same sign again', 'He doesn’t: he beats your last sign'], good: '“When I lead, I sit still.”' },
    loser: { h: ['res', S(0), S(0), S(2)], name: 'The bad loser', say: 'After a loss he lies.', two: ['He plays what he says', 'After a loss he beats whoever believes him'], good: '“I had just lost. Then I say things.”' },
    winner: { h: ['res', S(2), S(2), S(0)], name: 'The show-off', say: 'Only a loss makes him honest.', two: ['He beats whoever believes him', 'After a loss he plays what he says'], good: '“Honest? Only when I am down.”' },
    bear: { h: ['patient', 2], name: 'The bear', say: 'He keeps his sign until it loses twice in a row.', two: ['The same sign again', 'It lost twice in a row: what beats yours'], good: '“Once is bad luck. Twice is a message.”' },
    clockmaker: { h: ['step', 1], name: 'The clockmaker', say: 'He thinks you take the same step again, and beats it.', good: '“People go round like clocks. You don’t.”' },
    elephant: { h: ['mem', 1], name: 'The elephant', say: 'He remembers what you did last time, and beats it.', good: '“I never forget a move. You changed yours.”' },
    /* held back: they train nothing */
    postman: { h: ['you2', 0], name: 'The postman', say: 'He plays what you played the round before last.', good: '“The post takes a day.”' },
    twinsA: { h: ['turns', ['own2', 1], Y(0)], name: 'The twins', say: 'Two of them take turns.', two: ['One goes on: rock, paper, scissors', 'The other copies you'], good: '“My brother and I look alike.”' },
    twinsB: { h: ['turns', Y(0), ['own2', 1]], name: 'The twins', say: 'Two of them take turns.', two: ['One copies you', 'The other goes on: rock, paper, scissors'], good: '“My brother and I look alike.”' },
    bookkeeper: { h: ['tally', 1], name: 'The bookkeeper', say: 'He beats the sign you have played most.', good: '“I have it all written down.”' }
  };
  /** A light habit as somebody would say it who believes it. */
  function claim(h) {
    const k = h[1]; switch (h[0]) {
      case 'fix': return `He loves ${SIGN[k]}`; case 'own': return ['He always plays the same again', 'He goes round: rock, paper, scissors', 'He goes round: rock, scissors, paper'][k];
      case 'you': return ['He copies you', 'He beats your last sign', 'He plays what your last sign beats'][k]; case 'you2': return ['He copies you two rounds late', 'He beats your sign from two rounds ago', 'He plays what your sign from two rounds ago beats'][k];
      case 'said': return ['He plays what he says', 'He plays what beats his word', 'He beats whoever believes him'][k]; case 'res': return h.join() === BOOK.mule.h.join() ? 'He keeps his sign until it loses' : 'He plays the sign that won';
      default: return 'While he leads, he changes nothing';
    }
  }
  const LIGHT = seq(3).flatMap(k => [['fix', k], O(k), Y(k)]).concat([['you2', 0], ['you2', 1]]);

  /* ---------- a game ---------- */
  const tables = d => d.t || [d], habit = T => BOOK[T.c].h;
  /** The records after these games: [{ c, y, r, s, n: rounds that were there before the player came }]. Where there are only counts nothing is added. */
  function records(it, g) { const d = D(it), l = tables(d).map(T => ({ c: T.c, y: (T.y || []).slice(), r: (T.r || []).slice(), s: T.s, n: (T.y || []).length })); if (!d.odds) for (const p of g) turn(l[p[2] || 0], p); return l; }
  /** Two rounds: what he plays and who wins. It changes the record. */
  const turn = (T, p) => [0, 1].map(q => { const t = T.y.length, m = next(habit(T), T, t), r = m < 0 ? T.r[t - 1] : m; T.y.push(p[q]); T.r.push(r); return { t, y: p[q], r, w: won(p[q], r) }; });
  const PAIRS = seq(9).map(i => [Math.floor(i / 3), i % 3]), full = p => !!p && p[0] !== null && p[1] !== null && p[0] !== undefined && p[1] !== undefined;
  /** What two signs are worth after the games before: rounds won, and among equals the fewer lost. */
  const net = (it, g, p) => TR.sum(turn(records(it, g)[p[2] || 0], p).map(x => x.w > 0 ? 10 : x.w));
  /** With counts only: the wins to expect from two signs. */
  const share = (row, s) => row[up(s, 2)] / TR.sum(row), hope = (o, p) => share(o.rows[o.last], p[0]) + share(o.rows[p[0]], p[1]);
  const worth = (it, g, p) => D(it).odds ? hope(D(it).odds, p) : net(it, g, p), can = (it, p) => D(it).no === undefined || p[0] !== D(it).no && p[1] !== D(it).no;
  const best = (it, g, t) => Math.max(...PAIRS.filter(p => can(it, p)).map(p => worth(it, g, t === undefined ? p : p.concat(t))));
  function judge(it, a) { const p = a && a[a.length - 1]; if (!full(p) || (D(it).t && !(p[2] >= 0)) || !can(it, p)) return { right: false }; const g = a.slice(0, -1); return { right: worth(it, g, p) >= best(it, g, p[2]) - 1e-9 }; }

  /* ---------- drawing: cards ---------- */
  const ICON = [
    '<path class="rival-fill" d="M6 19.500 3 13l3-7 6.500-3L19 5.500 21.500 12 19 18l-6 3Z"/><path class="rival-cut" d="M6 6l5 4 8-4.500M11 10l-2 10.500M11 10l10 2"/>',
    '<path class="rival-fill" d="M5 2.500h9.500L19.500 7.500V21.500H5Z"/><path class="rival-cut" d="M14.500 2.500v5h5M8 11.500h8.500M8 15h8.500M8 18.300h5.500"/>',
    '<path class="rival-ln" d="M8.500 15.500 17.500 2.500M15.500 15.500 6.500 2.500"/><circle class="rival-ln" cx="6.800" cy="18" r="3.400"/><circle class="rival-ln" cx="17.200" cy="18" r="3.400"/>'];
  const icon = (s, x, y, q) => `<g transform="translate(${f1(x)} ${f1(y)}) scale(${Math.round(q / 24 * 1000) / 1000})">${ICON[s]}</g>`;
  /** A card. cls: rival-win for the one that won the round; s null: 'back' lies face down, anything else is an empty place. */
  function card(s, x, y, q, cls) {
    const r = f1(q * 0.17), box = `<rect class="rival-face" width="${f1(q)}" height="${f1(q)}" rx="${r}"/>`, at = c => `<g transform="translate(${f1(x)} ${f1(y)})"><g class="rival-card ${c} ${cls || ''}">`;
    if (s === 'back') return at('rival-back') + `${box}<path class="rival-hatlet" transform="translate(${f1(q / 2)} ${f1(q / 2)}) scale(${f1(q / 24)})" d="M-5 2.500v-7q5-2 10 0v7ZM-8.500 3q8.500-2.500 17 0-8.500 1.700-17 0Z"/></g></g>`;
    if (s === null) return at('rival-empty') + box + '</g></g>';
    return at('') + box + icon(s, q * 0.17, q * 0.17, q * 0.66) + '</g></g>';
  }

  /* ---------- drawing: where everything stands ---------- */
  let lastBox = { w: 336, h: 300 };      // run() gets no box: it draws as big as the plate did
  const SIDE = 42;
  /** One record on W × h: in one line or in two, whatever gives the larger cards. k: which table. */
  function block(T, k, W, y0, h, lines) {
    if (!lines) { const one = block(T, k, W, y0, h, 1), two = block(T, k, W, y0, h, 2); return two.q > one.q * 1.12 ? two : one; }
    const from = Math.max(0, T.y.length - 12), n = T.y.length - from + 2, say = T.s ? 0.62 : 0, per = lines === 1 ? n : Math.max(Math.ceil(n / 2), 3), cw = (W - SIDE - 4) / per, lh = h / lines, q = Math.min(56, cw - 5, (lh - 24) / (2.42 + say));
    return size({ T, k, from, n, lines, per, room: cw, h, W, y0 }, q);
  }
  /** The same record with cards of another size. */
  function size(G, q) {
    const cw = Math.min(G.room, Math.max(37, q * 1.55)), say = G.T.s ? 0.62 : 0; Object.assign(G, { cw, q, nh: 13, sh: q * say, gap: Math.max(12, q * 0.42), x0: SIDE + Math.max(0, (G.W - SIDE - 4 - G.per * cw) / 2) * (G.W > 420 ? 1 : 0.5) });
    const one = G.nh + G.sh + 2 * q + G.gap; G.lh = one + (G.lines > 1 ? Math.min(14, Math.max(7, (G.h - 2 * one) / 2)) : 4); G.h = G.lh * G.lines; return G;
  }
  /** Two tables under each other: the longer record in one line or in two, both with cards of one size. */
  function both(R, W, room) {
    const long = R[0].y.length > R[1].y.length ? 0 : 1, way = l => { const n = R.map((T, k) => k === long ? l : 1), h = (room - 46) / (l + 1), B = R.map((T, k) => block(T, k, W - 8, 0, h * n[k], n[k])), q = Math.min(B[0].q, B[1].q); return { B, q }; }, a = way(1), b = way(2), { B, q } = b.q > a.q * 1.12 ? b : a;
    let y = 0; for (const G of B) { G.x0 -= 0; size(G, q); G.y0 = y + 20; y = G.y0 + G.h + 5; } return B;
  }
  const spot = (G, t) => { const c = t - G.from, l = G.lines > 1 && c >= G.per ? 1 : 0, x = G.x0 + (c - (l ? G.per : 0)) * G.cw + (G.cw - G.q) / 2, y = G.y0 + l * G.lh + G.nh; return { l, x, y, s: y, r: y + G.sh, u: y + G.sh + G.q + G.gap, m: x + G.q / 2, first: !(c - (l ? G.per : 0)) }; };
  function geo(it, w, box) {
    const d = D(it), W = Math.floor(Math.min(box.w, 560)), H = Math.max(box.h, 236), rv = H >= 440 ? 100 : H >= 330 ? 64 : 48, lab = 36, room = H - rv - lab - 8, R = records(it, w.g), V = { W, H, rv, lab, R };
    if (d.odds) { V.q = Math.min(30, (W - 62) / Math.max(...d.odds.rows.map(TR.sum)) - 2, (room - 24) / 5.6); V.rh = Math.min(V.q * 1.45, (room - 10) / 4.3); V.svg = V.rh * 3 + V.q * 1.9 + 22; return V; }
    V.B = d.t ? both(R, W, room) : [block(R[0], 0, W, 0, room)]; const G = V.B[V.B.length - 1]; V.svg = Math.ceil(G.y0 + G.h + 4); return V;
  }

  /* ---------- drawing: the record ---------- */
  const id = (k, t) => (k ? 'b' : 'c') + t;
  /** A round that has been played, or one that is open. o: { his, mine: signs, null for an empty place, 'back'; open, sel: gets the next sign; flip: his card has just been turned } */
  function round(G, t, o) {
    const p = spot(G, t), w = typeof o.his === 'number' && typeof o.mine === 'number' ? won(o.mine, o.his) : null, T = G.T;
    return (T.s && T.s[t] !== undefined ? `<g class="rival-word"><path class="rival-say" d="M${f1(p.m - G.sh * 0.72)} ${f1(p.s + 1)}h${f1(G.sh * 1.44)}q3 0 3 3v${f1(G.sh * 0.78 - 7)}q0 3-3 3h-${f1(G.sh * 0.55)}l-${f1(G.sh * 0.17)} ${f1(G.sh * 0.16)}-${f1(G.sh * 0.17)}-${f1(G.sh * 0.16)}h-${f1(G.sh * 0.55)}q-3 0-3-3v-${f1(G.sh * 0.78 - 7)}q0-3 3-3Z"/>${icon(T.s[t], p.m - G.sh * 0.3, p.s + G.sh * 0.1, G.sh * 0.6)}</g>` : '')
      + `<text class="rival-nr" x="${f1(p.m)}" y="${f1(p.y - 3)}" text-anchor="middle">${t + 1}</text>` + card(o.his, p.x, p.r, G.q, (w === -1 ? 'rival-win rival-rv' : '') + (o.flip ? ' rival-flip' : '')) + card(o.mine, p.x, p.u, G.q, (w === 1 ? 'rival-win rival-yo' : '') + (o.sel ? ' rival-sel' : '') + (o.open && o.mine !== null ? ' rival-own' : ''))
      + (w === 0 ? `<path class="rival-even" d="M${f1(p.m - 4)} ${f1(p.u - G.gap / 2 - 2)}h8m-8 4h8"/>` : '');
  }
  /** The part of an open round that takes a tap; it stays when the cards are drawn again. */
  const touch = (G, t) => { const p = spot(G, t); return G.cw >= 36 ? `<rect class="rival-hit" x="${f1(p.m - G.cw / 2)}" y="${f1(p.r)}" width="${f1(G.cw)}" height="${f1(2 * G.q + G.gap)}"/>` : ''; };
  const names = (G, l, T, upto) => { const y = G.y0 + l * G.lh + G.nh + G.sh, mid = y + G.q / 2, low = y + G.q * 1.5 + G.gap, end = l === G.lines - 1 && upto !== null, n = w => seq(upto || 0).filter(i => won(T.y[i], T.r[i]) === w).length; return `<text class="rival-name rival-rv" x="0" y="${f1(mid + (end ? -2 : 4))}">Rival</text><text class="rival-name rival-yo" x="0" y="${f1(low + (end ? -2 : 4))}">You</text>` + (end ? `<text class="rival-score rival-rv" x="0" y="${f1(mid + 14)}">${n(-1)}</text><text class="rival-score rival-yo" x="0" y="${f1(low + 14)}">${n(1)}</text>` : ''); };
  /** From the card his next one hangs on to that card. In the next line it begins at the edge, with a small copy of the sign it comes from. */
  function arrow(G, from, t, cls) {
    const b = spot(G, t), T = G.T, a = spot(G, from[1]), q = G.q, head = (x, y, ang) => `<path class="rival-tip ${cls}" d="M0 0-7 3.800-7-3.800Z" transform="translate(${f1(x)} ${f1(y)}) rotate(${Math.round(ang)})"/>`, line = (x1, y1, x2, y2) => { const g = Math.atan2(y2 - y1, x2 - x1); return `<path class="rival-way ${cls}" d="M${f1(x1)} ${f1(y1)}L${f1(x2 - 6 * Math.cos(g))} ${f1(y2 - 6 * Math.sin(g))}"/>` + head(x2, y2, g * 180 / Math.PI); };
    if (from[0] === 's') return line(b.m, b.r - G.sh * 0.12 - 3, b.m, b.r + 3); const low = b.r + q + 1.5;
    if (a.l !== b.l) { const x = b.x - 17, y = b.u - G.gap * 0.3; return icon(T[from[0]][from[1]], x - 15, y - 8, 13) + line(x, y, b.x + q * 0.22, low); }
    if (from[0] === 'y') return line(a.m + (from[1] === t - 1 ? q * 0.2 : q * 0.1), a.u - 1, b.x + q * (from[1] === t - 1 ? 0.3 : 0.12), low);
    const x1 = a.x + q * 0.72, x2 = b.x + q * 0.28, d = G.gap * 0.8; return `<path class="rival-way ${cls}" d="M${f1(x1)} ${f1(low)}Q${f1((x1 + x2) / 2)} ${f1(low + d * 1.6)} ${f1(x2 - 2)} ${f1(low + 5)}"/>` + head(x2, low, -58);
  }
  const ring = (G, c, cls) => { const p = spot(G, c[1]), y = c[0] === 'y' ? p.u : c[0] === 's' ? p.s : p.r; return c[0] === 's' ? '' : `<rect class="rival-ring ${cls}" x="${f1(p.x - 2.500)}" y="${f1(y - 2.500)}" width="${f1(G.q + 5)}" height="${f1(G.q + 5)}" rx="${f1(G.q * 0.2)}"/>`; };
  /** What his card in round t hangs on: rings and the arrow. Where it takes more than one look back, only this one round is shown at a time. */
  const deep = h => ['mem', 'tally', 'step'].includes(h[0]);
  function trace(G, h, t, cls) {
    const m = look(h, G.T, t); if (!m) return ''; const tone = cls || (m.b ? 'rival-b' : 'rival-a'), f = m.f.filter(c => c[1] >= G.from), to = ring(G, ['r', t], tone); if (!deep(h)) return (h[0] === 'fix' ? to : f.slice(-1).map(c => arrow(G, c, t, tone)).join('')) + (cls === 'rival-bad' ? to : '');
    const near = f[f.length - 1]; return f.map(c => ring(G, c, h[0] === 'mem' && c === near ? tone : 'rival-src')).join('') + (near && near[1] < t && (h[0] === 'mem' || h[0] === 'step') && spot(G, near[1]).l === spot(G, t).l ? arrow(G, near, t, tone) : '') + to;
  }

  /* ---------- drawing: the Rival ---------- */
  const eyes = g => [-1, 1].map(i => `<circle class="rival-white" cx="${f1(30 + i * 5.7)}" cy="35" r="5.300"/><circle class="rival-ink" cx="${f1(30 + i * 5.7 + g * 3)}" cy="35.500" r="2.200"/>`).join('');
  const FACE = {
    calm: () => `${eyes(0)}<path class="rival-ln2" d="M16.500 31.500q5-2.500 10.500-.5M33 31q5.500-2 10.500.5M24 47h12"/>`, sly: () => `${eyes(0.8)}<path class="rival-ln2" d="M16.500 31q5-2 10.500.500M33 27.500q5.500-2.500 10.500.500M23 46.500q6 2.500 13-1.500"/>`,
    won: () => '<path class="rival-ln2" d="M17 35q4.500-5 9 0M34 35q4.500-5 9 0M23 45.500q8 3 14-3"/>', even: () => `${eyes(0)}<path class="rival-ln2" d="M16.500 30l10.500-1M33 29l10.500 1M24 47.500q6-2 12 0"/>`,
    lost: () => '<path class="rival-ln2" d="M16 28l8-2M44 28l-8-2"/><circle class="rival-ink" cx="22" cy="35" r="2.500"/><circle class="rival-ink" cx="38" cy="35" r="2.500"/><ellipse class="rival-ln2" cx="30" cy="47" rx="3" ry="3.600"/>'
  };
  const face = (mood, h) => `<svg class="rival-him" viewBox="0 -8 60 72" width="${f1(h * 60 / 72)}" height="${h}" aria-hidden="true"><path class="rival-head" d="M12 24v14c0 11 8 17 18 17s18-6 18-17v-14z"/>${FACE[mood]()}<g transform="${mood === 'lost' ? 'rotate(-11 30 22) translate(0 -4)' : ''}"><path class="rival-hat" d="M15 22v-11q15-7 30 0v11zM6 25q24-7 48 0q-24-3-48 0z"/></g><path class="rival-tie" d="M30 58l-9-4v8zM30 58l9-4v8z"/></svg>`;
  const pick = (it, l, k) => l[(TR.hash(it.idea + it.seed) + (k || 0)) % l.length];
  const WON = [['“Rock. A classic.”', '“Rock. It never lets me down.”'], ['“Paper. Quiet, but it works.”', '“Paper covers everything.”'], ['“Scissors. I love that sound.”', '“Snip.”']], EVEN = ['“A draw. How polite.”', '“Two of a kind.”', '“Nobody wins, nobody cries.”'], AGAIN = ['“Once more. I never change.”', '“Double or nothing?”', '“Same table, same me. Again?”'];
  /** What he says before a game. Everything in it can be seen on the record. */
  function hello(it, w) {
    const d = D(it), T = records(it, w.g)[0]; if (d.good) return '“Rock again. What else?”'; if (d.arrows && !d.s && !w.g.length) return '“I watch your last sign. See the arrows?”'; if (d.t) return w.g.length ? pick(it, AGAIN) : '“Two tables. I play my own way at each.”'; if (w.g.length) return pick(it, AGAIN, w.g.length); if (d.odds) return '“I’m no machine. But I have my favourites.”'; if (d.no !== undefined) return pick(it, [`“You are out of ${SIGN[d.no]}. What a pity.”`, `“No ${SIGN[d.no]} left? How sad.”`]);
    if (d.s) return `“${cap(SIGN[d.s[d.y.length]])} next. And then ${SIGN[d.s[d.y.length + 1]]}. My word.”`; const l = -lead(T, T.y.length); return l > 1 ? pick(it, [`“I am ${num(l)} ahead. Care to go on?”`, `“${cap(num(l))} ahead. I like this table.”`]) : l === 1 ? pick(it, ['“One ahead. I like this table.”', '“I am one ahead. Your turn.”', '“One ahead, two rounds to go.”']) : l === 0 ? '“We are level. For now.”' : '“You are ahead. Don’t get used to it.”';
  }
  const bubble = (V, mood, say, loud) => `<div class="rival-top" style="grid-template-columns:${f1(V.rv * 60 / 72)}px minmax(0,1fr);height:${V.rv}px">${face(mood, V.rv)}<p class="rival-bubble${loud ? ' rival-talk' : ''}">${say}</p></div>`;
  const him = (it, w, V, mood, say, loud) => bubble(V, mood || (w.g.length ? 'sly' : 'calm'), say || hello(it, w), loud);

  /* ---------- drawing: the line above the record ---------- */
  const TAG = b => `<svg class="rival-key" viewBox="0 0 26 10" width="26" height="10" aria-hidden="true"><path class="rival-way ${b ? 'rival-b' : 'rival-a'}" d="M1 5h16"/><path class="rival-tip ${b ? 'rival-b' : 'rival-a'}" d="M25 5l-7 3.800v-7.600Z"/></svg>`;
  const legend = it => D(it).odds ? '<span>What he played, sorted by your sign the round before</span>' : `<span><svg viewBox="0 0 18 18" width="15" height="15" aria-hidden="true"><rect class="rival-dot rival-rv" x="1" y="1" width="16" height="16" rx="4"/></svg><svg viewBox="0 0 18 18" width="15" height="15" aria-hidden="true"><rect class="rival-dot rival-yo" x="1" y="1" width="16" height="16" rx="4"/></svg> won the round</span><span><b>=</b> draw</span>`;
  const told = (it, c) => { const B = BOOK[c]; return B.two ? `<div class="rival-two"><span>${TAG(0)} ${B.two[0]}</span><span>${TAG(1)} ${B.two[1]}</span></div>` : `<span class="rival-rule">${B.say.replace(/\.$/, '')}</span>`; };
  const guess = h => `<span class="rival-rule">Your two signs say: “${claim(h)}”</span>`;

  /* ---------- drawing: only counts ---------- */
  function counts(it, w, V, o) {
    const d = D(it).odds, { q, rh } = V, a = w.a; o = o || {};
    const row = (x, i) => { const l = d.rows[x].flatMap((n, s) => Array(n).fill(s)).sort((p, r) => d.rows[x][r] - d.rows[x][p] || p - r), y = i * rh + 4; return `<g data-at="o${x}" class="rival-row${o.row === x ? ' rival-hot' : ''}${o.bad === x ? ' rival-cold' : ''}"><rect class="rival-band" x="0" y="${f1(y - 3)}" width="${V.W}" height="${f1(rh - 2)}" rx="6"/>${card(x, 4, y, q, 'rival-yo rival-was')}<path class="rival-then" d="M${f1(q + 9)} ${f1(y + q / 2)}h14m-5-4 5 4-5 4"/>${l.map((s, j) => icon(s, q + 32 + j * (q + 1.5), y + q * 0.14, q * 0.72)).join('')}</g>`; };
    const y = 3 * rh + 14, big = q * 1.5, x = i => V.W / 2 - big * 1.1 + i * (big + 22) + 30;
    return [0, 1, 2].map(row).join('') + `<text class="rival-name" x="2" y="${f1(y + big / 2 - 3)}">Your last</text><text class="rival-name" x="2" y="${f1(y + big / 2 + 11)}">sign</text>${card(d.last, 60, y + big * 0.1, big * 0.8, 'rival-was')}` + [0, 1].map(i => `<g data-at="n${i}" data-do="s${i}" aria-label="Round ${i + 1}, your sign${a[i] === null ? '' : ': ' + SIGN[a[i]]}">${o.his && o.his[i] !== undefined ? round2(o, i, x(i), y, big, a) : card(a[i], x(i), y, big, a[i] === null ? (w.at === i ? 'rival-sel' : '') : 'rival-own' + (w.at === i ? ' rival-sel' : ''))}${pad(x(i), y, big)}</g>`).join('');
  }
  const pad = (x, y, big) => `<rect class="rival-hit" x="${f1(x - 4)}" y="${f1(y - 4)}" width="${f1(Math.max(big + 8, 40))}" height="${f1(Math.max(big + 8, 40))}"/>`;
  const round2 = (o, i, x, y, big, a) => card(a[i], x, y, big, won(a[i], o.his[i]) > 0 ? 'rival-win rival-yo' : '') + card(o.his[i], x + big * 0.62, y - big * 0.28, big * 0.62, won(a[i], o.his[i]) < 0 ? 'rival-win rival-rv' : '');

  /* ---------- the plate ---------- */
  function tape(it, w, V, o) {
    const d = D(it); o = o || {}; if (d.odds) return counts(it, w, V, o);
    return V.B.map((G, k) => {
      const T = G.T, all = T.y.length, on = d.t ? w.t === k : true, wide = G.cw >= 36 && !d.t;
      const cells = seq(all - G.from).map(i => { const t = G.from + i; return `<g data-at="${id(k, t)}" data-k="${id(k, t)}">${round(G, t, { his: T.r[t], mine: T.y[t] })}</g>`; }).join('');
      const open = [0, 1].map(i => { const t = all + i, s = on ? w.a[i] : null, x = round(G, t, { his: i ? null : 'back', mine: s, open: true, sel: on && w.at === i }); return `<g data-at="${id(k, t)}" data-k="${id(k, t)}"${wide ? ` data-do="s${i}" aria-label="Round ${t + 1}, your sign${s === null ? ', still open' : ': ' + SIGN[s]}"` : ''}>${x}${wide ? touch(G, t) : ''}</g>`; }).join('');
      const seat = d.t ? `<rect class="rival-table${on ? ' rival-on' : ''}" x="0.750" y="${f1(G.y0 - 18)}" width="${V.W - 1.5}" height="${f1(G.h + 19)}" rx="9"/><text class="rival-title" x="8" y="${f1(G.y0 - 3)}">Table ${k ? 'B' : 'A'}</text>` : '', lines = d.arrows ? `<g data-at="lead" class="rival-lead">${seq(all + 2 - G.from).map(i => G.from + i).filter(t => d.s || t > G.from && (t <= all || w.a[0] !== null || spot(G, t).l === spot(G, t - 1).l)).map(t => arrow(Object.assign({}, G, { T: { y: T.y.concat(on ? w.a[0] : []) } }), d.s ? ['s', t] : ['y', t - 1], t, 'rival-a')).join('')}</g>` : '', B = seat + `<g data-at="sc${k}" transform="translate(${d.t ? 7 : 0} 0)">${seq(G.lines).map(l => names(G, l, T, all)).join('')}</g>` + cells + open + lines + `<g data-at="over${k}" class="rival-over"></g>`;
      return d.t ? `<g data-do="t${k}" aria-label="Sit down at table ${k ? 'B' : 'A'}">${B}<rect class="rival-hit" x="0" y="${f1(G.y0 - 18)}" width="${V.W}" height="${f1(G.h + 18)}"/></g>` : B;
    }).join('');
  }
  function plate(it, w, box) { lastBox = box; const V = geo(it, w, box); return `<div class="rival" style="width:${V.W}px"><div data-at="him">${him(it, w, V)}</div><div class="rival-label" data-at="label" style="height:${V.lab}px">${legend(it)}</div><svg class="rival-tape" viewBox="0 0 ${V.W} ${f1(V.svg)}" width="${V.W}" height="${f1(V.svg)}" aria-hidden="${D(it).t || (V.B && V.B[0].cw >= 36) || D(it).odds ? 'false' : 'true'}">${tape(it, w, V)}</svg></div>`; }

  /* ---------- the tools: three signs, and who beats whom ---------- */
  const WHEEL = (() => { const P = [[32, 11], [55, 47], [9, 47]], at = [0, 2, 1], tip = (x, y, g) => `<path class="rival-tip2" d="M0 0-6 3.300-6-3.300Z" transform="translate(${x} ${y}) rotate(${g})"/>`; return `<svg class="rival-wheel" viewBox="0 0 64 60" width="70" height="66" role="img" aria-label="Rock beats scissors, scissors beats paper, paper beats rock">${at.map((s, i) => icon(s, P[i][0] - 9, P[i][1] - 9, 18)).join('')}<path class="rival-arc" d="M43 13q9 5 11 16M43 52q-11 5-21 1M10 34q0-12 9-19"/>${tip(54.6, 32, 78)}${tip(19, 51.500, 200)}${tip(21.500, 13, -32)}<text class="rival-beats" x="32" y="37" text-anchor="middle">beats</text></svg>`; })();
  const big = (s, q) => `<svg viewBox="0 0 24 24" width="${q}" height="${q}" aria-hidden="true">${ICON[s]}</svg>`;
  function tools(it, w, box) {
    const d = D(it), low = !box || box.h < 100, q = low ? 34 : 42, off = d.t && w.t === null;
    const keys = [0, 1, 2].map(s => d.no === s ? `<button class="key rival-sign rival-gone" data-do="k${s}" disabled aria-label="${cap(SIGN[s])}, none left">${big(s, q)}</button>` : `<button class="key rival-sign${off ? ' rival-off' : ''}" data-do="k${s}" aria-label="${cap(SIGN[s])}">${big(s, q)}</button>`);
    return `<div class="rival-tools">${WHEEL}<div class="rival-keys">${keys.join('')}</div></div>`;
  }

  /* ---------- playing ---------- */
  const start = () => ({ g: [], a: [null, null], at: 0, t: null });
  function tap(it, w, x) {
    const d = D(it), m = /^([skt])(\d)$/.exec(x); if (!m) return w; const n = +m[2];
    if (m[1] === 't') { if (!d.t || n > 1 || w.t === n) return w; const q = Object.assign({}, w, { t: n, a: [null, null], at: 0 }); delete q.sit; return q; }
    if (m[1] === 's') return n > 1 || w.at === n || (d.t && w.t === null) ? w : Object.assign({}, w, { at: n });
    if (n > 2 || n === d.no) return w; if (d.t && w.t === null) return w.sit ? w : Object.assign({}, w, { sit: true });      // sit: a sign was tapped too early, so the question says what comes first
    const a = w.a.slice(); a[w.at] = n; const open = a.indexOf(null), at = open < 0 ? 1 : open; return w.a[w.at] === n && w.at === at ? w : Object.assign({}, w, { a, at });
  }
  const value = (it, w) => w.g.concat([D(it).t ? w.a.concat(w.t === null ? [] : w.t) : w.a.slice()]);
  const fill = (it, a) => { const p = a[a.length - 1] || [null, null]; return { g: a.slice(0, -1).map(x => x.slice()), a: [p[0], p[1]], at: 1, t: D(it).t ? p[2] : null }; };
  const main = (it, w) => { const d = D(it), n = w.a.filter(x => x !== null).length, ready = n === 2; return { label: 'Play', ready, final: ready, why: d.t && w.t === null ? 'Tap the table where you want to sit down.' : n ? 'One round is still open. Lay a sign for it, too.' : 'Tap a sign for each of the two rounds.' }; };
  const ask = (it, w) => { const d = D(it), n = w ? w.g.length : 0; if (w && w.sit) return 'First tap the table where you want to sit down.'; if (!n) return it.ask; return d.odds ? 'Once more from here. Get as much as you can.' : d.no !== undefined ? `Two more rounds, still without ${SIGN[d.no]}. Win as much as you can.` : d.t ? 'Two more rounds. Win both, at any table.' : 'Two more rounds, and his habit is still the same. Win both.'; };

  /* ---------- the run ---------- */
  /** The two signs of somebody who believes in a habit. */
  function believer(h, T, n) { const X = { y: T.y.slice(0, n), r: T.r.slice(0, n), s: T.s }; return [0, 1].map(() => { const p = Math.max(0, next(h, X, X.y.length)); X.r.push(p); X.y.push(up(p, 1)); return up(p, 1); }); }
  /** Which habit two signs were laid for: somebody who believes in it plays exactly these two. Of several the one that explains most of the record; null if there is none. Every one of them breaks somewhere; b: the first round it can't explain.
      T: the record with this game in it; out: its two rounds; q: the one that wasn't won. */
  function meant(it, T, out, q) {
    const d = D(it), n = out[0].t, t = out[q].t, pair = out.map(x => x.y).join(); let top = null;
    for (const h of (d.s ? [S(0), S(1), S(2)] : []).concat(LIGHT, d.near || [])) {
      if (believer(h, T, n).join() !== pair) continue; let hit = 0, said = 0, b = -1; for (let i = 0; i < t; i++) { const x = next(h, T, i); if (x < 0) continue; said++; if (x === T.r[i]) hit++; else if (b < 0) b = i; } if (b < 0) continue;
      const score = hit / Math.max(said, 4) - (h[0] === 'fix' || h[0] === 'said' ? 0 : h[0] === 'you2' ? 0.08 : 0.03) + b / 200; if (!top || score > top.score) top = { h, b, score };
    }
    return top;
  }
  /** The two rounds as they are played: his card is turned, the winner's card gets its colour. */
  function reveal(it, V, G, p, out, k) {
    const steps = []; out.forEach((x, i) => { const rec = { y: G.T.y.slice(0, x.t + 1), r: G.T.r.slice(0, x.t + 1) }; steps.push({ at: id(k, x.t), show: round(G, x.t, { his: x.r, mine: x.y, flip: true, open: true }) + touch(G, x.t), ok: true, t: 'p' + i }, { at: 'sc' + k, show: seq(G.lines).map(l => names(G, l, rec, x.t + 1)).join(''), ok: true, t: 'p' + i }); if (!i) { const n = out[1]; if (n) steps.push({ at: id(k, n.t), show: round(G, n.t, { his: 'back', mine: n.y, open: true }) + touch(G, n.t), ok: true, t: 'p' + i }); } });
    return steps;
  }
  /** Geometry and records for a run: the two rounds of this game are in the record, whether the picture on the screen has them as played already or as open. */
  function stage(it, a, w) {
    const own = w || fill(it, a), V = geo(it, own, lastBox), p = a[a.length - 1], k = p[2] || 0; if (D(it).odds) return { V, p, k }; const T = records(it, a.slice(0, -1))[k], out = turn(T, p), G = Object.assign({}, V.B[k], { T }); return { V, G, T, p, k, out };
  }
  const later = (it, a, w) => ({ g: a.map(x => x.slice()), a: [null, null], at: 0, t: D(it).t ? a[a.length - 1][2] : null });
  const known = (h, T, t) => next(h, T, t) >= 0, first = (G, h, t) => { let i = G.from; while (i < t && !known(h, G.T, i)) i++; return i; };
  /** A habit goes along the record from round `from` to `to`. */
  const walk = (G, k, h, from, to, cls, slow) => { const l = [], keep = deep(h) ? '' : null; let html = ''; for (let t = from; t <= to; t++) { if (!known(h, G.T, t)) continue; html = keep === '' ? trace(G, h, t, cls) : html + trace(G, h, t, cls); l.push({ at: 'over' + k, show: html, ok: true, t: (slow || 'w') + t }, { at: id(k, t), show: null, ok: true, t: (slow || 'w') + t }); } return l; };
  /** At the table that can't be known: does the record before this game still fit habits that say different things? */
  const chanced = (it, a) => { const k = a[a.length - 1][2]; return k === D(it).loose && !TR.places.rival.M.lab.agree(records(it, a.slice(0, -1))[k]); };
  /** One sign is gone: what became of the two rounds. */
  const without = ([a, b]) => a > 0 ? b > 0 ? 'Both rounds won, with one sign less.' : 'The first round won. That is what was in it.' : b > 0 ? a ? 'The first round given away, the second one won.' : 'A draw first, and the second round is yours.' : 'No round won, but there was no more in it.';
  function run(it, a, w) {
    const d = D(it); if (d.odds) return chance(it, a, w); const { V, G, T, p, k, out } = stage(it, a, w), B = BOOK[T.c], right = judge(it, a).right, steps = reveal(it, V, G, p, out, k), mine = w || fill(it, a), clear = d.arrows ? [{ at: 'lead', show: '', ok: true, t: 'p1' }] : [], talk = (mood, say, t) => ({ at: 'him', show: bubble(V, mood, say, true), ok: true, t });
    if (right) {
      const lucky = d.t && chanced(it, a), h = B.h, end = out[1].t, whole = []; for (let t = first(G, h, end); t <= end; t++) if (known(h, T, t)) whole.push(trace(G, h, t));
      steps.push(...clear, talk('lost', lucky ? '“Lucky. You can’t have known that.”' : d.no !== undefined ? out[0].w < 0 && out[1].w > 0 ? '“You gave me that one. On purpose.”' : '“And without ' + SIGN[d.no] + '. Well, well.”' : B.good, 'end'), { at: 'label', show: told(it, T.c), ok: true, t: 'end' }, { at: 'over' + k, show: (deep(h) ? whole.slice(-1) : whole).join(''), ok: true, t: 'end' });
      return Object.assign({ end: 'right', say: d.good || (lucky ? new Set(T.y.slice(0, T.n)).size > 1 || T.n < 5 ? `Won. But ${num(T.n)} rounds could have meant many things.` : `Won. But against one sign, ${num(T.n)} rounds say little.` : d.no !== undefined ? without(out.map(x => x.w)) : `${B.name}. ${B.say}`), steps, work: mine }, d.t ? { luck: lucky ? { left: 9, sure: false } : { left: 1, sure: true } } : {});
    }
    const back = later(it, a, w), q = out[0].w > 0 ? 1 : 0, lost = out[q], sign = lost.w < 0 ? pick(it, WON[lost.r], a.length) : pick(it, EVEN, a.length);
    if (d.no !== undefined) {
      const word = x => x.w > 0 ? 'win' : x.w ? 'loss' : 'draw', both = out[0].w === out[1].w ? { loss: 'Two losses', draw: 'Two draws' }[word(out[0])] : `A ${word(out[0])}, then a ${word(out[1])}`;
      steps.push(talk('won', sign, 'end'), { at: id(k, out[1].t), show: null, ok: false, t: 'end' }); return { end: 'breaks', say: out.some(x => x.w > 0) ? `${both}. There was more in it.` : `${both}. Not one round won.`, steps, work: back };
    }
    const part = steps.filter(s => q || s.t !== 'p1').concat(clear.map(x => Object.assign(x, { t: 'p' + q }))), m = meant(it, T, out, q); part.push(talk(lost.w < 0 ? 'won' : 'even', sign, 'p' + q));
    if (d.t && k === d.loose) return { end: 'breaks', say: `${cap(num(T.n))} rounds fit many habits. This was only one of them.`, steps: part.concat({ at: id(k, lost.t), show: null, ok: false, t: 'end' }), work: back };
    if (!m) return { end: 'breaks', say: `He played ${SIGN[lost.r]} in round ${lost.t + 1}. What made him do that?`, steps: part.concat({ at: id(k, lost.t), show: null, ok: false, t: 'end' }), work: back };
    const from = first(G, m.h, m.b), good = walk(G, k, m.h, from, m.b - 1, 'rival-ok'), before = deep(m.h) || !good.length ? '' : good[good.length - 2].show;
    part.push({ at: 'label', show: guess(m.h), ok: true, t: good.length ? good[0].t : 'x' }, ...good, { at: 'over' + k, show: before + trace(G, m.h, m.b, 'rival-bad'), ok: true, t: 'x' }, { at: id(k, Math.max(m.b, G.from)), show: null, ok: false, t: 'x' });
    return { end: 'breaks', say: `“${claim(m.h)}”? In round ${m.b + 1} he played ${SIGN[T.r[m.b]]}.`, steps: part, work: back };
  }
  /** Only counts: which row the first sign leads to, and how sure that row is. */
  const top = (row, s) => [row[up(s, 2)], TR.sum(row)], ofRow = (o, x) => { const s = [0, 1, 2].map(y => share(o.rows[x], y)), y = s.indexOf(Math.max(...s)); return { y, n: top(o.rows[x], y) }; };
  function chance(it, a, w) {
    const d = D(it), o = d.odds, p = a[a.length - 1], V = geo(it, w || fill(it, a), lastBox), own = Object.assign({}, w || fill(it, a), { a: [p[0], p[1]] }), i = p[0] * 3 + p[1], his = [d.dice[2 * i], d.dice[2 * i + 1]], right = judge(it, a).right, goal = PAIRS.reduce((x, y) => hope(o, y) > hope(o, x) ? y : x), draw = x => ({ at: 'tape', show: counts(it, own, V, x) });
    const say = (mood, t) => ({ at: 'him', show: bubble(V, mood[0], mood[1], true), ok: true, t }), A = top(o.rows[p[0]], p[1]), Z = ofRow(o, goal[0]).n, after = x => `After your ${SIGN[x]}`;
    const row = (x, bad, t) => ({ at: 'o' + x, show: null, ok: !bad, t }), cell = (j, t) => ({ at: 'n' + j, show: round2({ his }, j, V.W / 2 - V.q * 1.65 + j * (V.q * 1.5 + 22) + 30, 3 * V.rh + 14, V.q * 1.5, own.a) + pad(V.W / 2 - V.q * 1.65 + j * (V.q * 1.5 + 22) + 30, 3 * V.rh + 14, V.q * 1.5), ok: true, t });
    if (right) return { end: 'right', say: `${after(p[0])} he played ${SIGN[up(p[1], 2)]} ${num(A[0])} times in ${num(A[1])}.`, steps: [cell(0, 'a'), row(p[0], false, 'b'), cell(1, 'c'), say(['lost', '“You made me do that.”'], 'c')], work: own };
    return { end: 'breaks', say: p[0] === goal[0] ? `${after(p[0])} it was ${SIGN[up(goal[1], 2)]} ${num(Z[0])} times in ${num(Z[1])}.` : `${cap(num(A[0]))} in ${num(A[1])}. After your ${SIGN[goal[0]]} it was ${num(Z[0])} in ${num(Z[1])}.`, steps: [cell(0, 'a'), row(p[0], false, 'b'), cell(1, 'c'), say(won(p[1], his[1]) > 0 ? ['even', '“That was luck.”'] : ['won', '“I have my favourites.”'], 'c'), row(goal[0], true, 'd')], work: later(it, a, w) };
  }
  /** The explanation: the habit goes over the record and through the two rounds. */
  function tell(it, own) {
    const d = D(it), w = fill(it, it.answer); if (d.odds) { const r = chance(it, it.answer, w); return { say: d.why, steps: r.steps, work: w }; }
    const { V, G, T, p, k, out } = stage(it, it.answer, w), h = habit(T), end = out[1].t, line = walk(G, k, h, first(G, h, out[0].t), end, null, 'x'), steps = (d.arrows ? [{ at: 'lead', show: '', ok: true, t: 'l' }] : []).concat({ at: 'label', show: told(it, T.c), ok: true, t: 'l' }), shown = reveal(it, V, G, p, out, k);
    for (const s of line) { const i = out.findIndex(x => s.t === 'x' + x.t); if (i >= 0 && s.at === 'over' + k) for (const x of shown.filter(z => z.t === 'p' + i)) steps.push(Object.assign({}, x, { t: s.t })); steps.push(s); }
    steps.push({ at: 'him', show: bubble(V, 'lost', d.no !== undefined ? '“One round is all it takes.”' : BOOK[T.c].good, true), ok: true, t: 'x' + end }); return { say: d.why, steps, work: w };
  }

  /* ---------- the rest ---------- */
  /** The first round that speaks against an answer. */
  function refuted(it, a) {
    if (judge(it, a).right || !full(a && a[a.length - 1])) return null; const d = D(it); if (d.odds) return { at: 'o' + PAIRS.reduce((x, y) => hope(d.odds, y) > hope(d.odds, x) ? y : x)[0] };
    const p = a[a.length - 1], k = p[2] || 0, T = records(it, a.slice(0, -1))[k], out = turn(T, p), q = out[0].w > 0 ? 1 : 0, m = d.no !== undefined || (d.t && k === d.loose) ? null : meant(it, T, out, q); return { at: id(k, m ? m.b : out[d.no !== undefined ? 1 : q].t) };
  }
  function words(it, w) {
    const d = D(it), res = x => x > 0 ? 'you won' : x ? 'he won' : 'a draw', a = w.a.map(x => x === null ? 'open' : SIGN[x]);
    if (d.odds) return [0, 1, 2].map(x => `After your ${SIGN[x]} he played ${[0, 1, 2].filter(s => d.odds.rows[x][s]).map(s => `${SIGN[s]} ${num(d.odds.rows[x][s])} times`.replace('one times', 'once').replace('two times', 'twice')).join(', ')}.`).join(' ') + ` Your last sign was ${SIGN[d.odds.last]}. Your next two: ${a.join(', ')}.`;
    return (d.arrows ? `His sign hangs on ${d.s ? 'his word' : 'your last one'}. ` : '') + records(it, w.g).map((T, k) => (d.t ? `Table ${k ? 'B' : 'A'}. ` : '') + T.y.map((y, t) => `Round ${t + 1}: ${T.s ? `he said ${SIGN[T.s[t]]}, ` : ''}you ${SIGN[y]}, he ${SIGN[T.r[t]]}, ${res(won(y, T.r[t]))}.`).join(' ')).join(' ') + (d.s ? ` For the next two rounds he says ${SIGN[d.s[records(it, w.g)[0].y.length]]}, then ${SIGN[d.s[records(it, w.g)[0].y.length + 1]]}.` : '') + (d.no !== undefined ? ` You have no ${SIGN[d.no]} left.` : '') + (d.t ? w.t === null ? ' You haven’t sat down yet.' : ` You sit at table ${w.t ? 'B' : 'A'}.` : '') + ` Your next two signs: ${a.join(', ')}.`;
  }
  function thumb(it, b) {
    const d = D(it), p = it.answer[0], open = `<svg viewBox="0 0 160 72" width="${b.w}" height="${b.h}">`; if (d.odds) { const x = p[0], l = d.odds.rows[x].flatMap((n, s) => Array(n).fill(s)).sort((i, j) => d.odds.rows[x][j] - d.odds.rows[x][i] || i - j); return open + card(x, 6, 8, 24, 'rival-yo rival-was') + l.map((s, i) => icon(s, 40 + (i % 7) * 16, 8 + Math.floor(i / 7) * 16, 13)).join('') + card(p[1], 6, 42, 24, 'rival-win rival-yo') + '</svg>'; }
    const T = records(it, [])[p[2] || 0], out = turn(T, p), h = habit(T), from = Math.max(0, T.y.length - 6), G = { T, k: 0, from, n: T.y.length - from, lines: 1, per: 6, cw: 26, q: 21, nh: 0, sh: 0, gap: 14, x0: 2, y0: 7, lh: 60 }; return open + seq(T.y.length - from).map(i => { const t = from + i, z = spot(G, t), w = won(T.y[t], T.r[t]); return card(T.r[t], z.x, z.r, 21, w < 0 ? 'rival-win rival-rv' : '') + card(T.y[t], z.x, z.u, 21, w > 0 ? 'rival-win rival-yo' : ''); }).join('') + seq(T.y.length - from).map(i => from + i).filter(t => t > from && (!deep(h) || t === out[1].t)).map(t => trace(G, h, t)).join('') + '</svg>';
  }

  TR.place({
    id: 'rival', name: 'Read the rival', version: 1, ruleFits: true,
    how: 'Rock, paper, scissors. Every column is one round: his card above, yours below, and the winner’s card is filled. The first rounds were played before you sat down. He goes by one habit from the first round to the last. His next card lies there already, face down; the one after it he picks when he has seen yours. Tap a sign for each of the two open rounds, then Play.',
    levels: ['He looks at your sign', 'He knows what you did', 'Who won the last one?', 'When does he do that?', 'Give one, take one', 'He expects you'],
    ideas: [], script: {},
    controls: () => ({ ask: 'He plays rock every time. Win both rounds.', level: 1, answer: [[1, 1]], data: { c: 'stone', y: [2, 0, 1, 2], r: [0, 0, 0, 0], good: 'Two rounds won. He plays rock, every time.', why: 'He plays rock every time, and paper beats rock.' },
      guide: [{ say: 'A filled card won its round. He always plays rock: tap paper.', at: 'k1' }, { say: 'One round is still open. The same again.', at: 'k1' }, { say: 'Now play both rounds.', at: 'main' }] }),
    ask, start, plate, tools, toolsHeight: (it, v) => v.h < 600 || v.wide ? 78 : 92, tap, main, value, fill, judge, same: (it, a, b) => TR.same(a, b),
    keys(it, w) { const d = D(it), m = {}; if (d.t) Object.assign(m, { a: 't0', b: 't1' }); seq(3).forEach(i => { m[i + 1] = 'k' + i; }); if (!d.t) Object.assign(m, { ArrowLeft: 's0', ArrowRight: 's1' }); return m; },
    run, tell, why: it => D(it).why, words, refuted, thumb,
    looks(it) { const d = D(it), p = it.answer[0], s = start(), lose = it.trap ? it.trap.answer : [[up(p[0], 1), p[1]].concat(d.t ? 1 : [])]; return [Object.assign({}, s, { a: [p[0], null], at: 1, t: d.t ? p[2] : null }), later(it, lose), later(it, lose.concat(lose)), Object.assign(fill(it, it.answer), { at: 0 })]; },
    demo(it) { const w = fill(it, it.answer); if (D(it).odds) return chance(it, it.answer, w).steps; const { G, k, out, T } = stage(it, it.answer, w), h = habit(T); return [{ at: 'label', show: told(it, T.c), ok: true, t: 'l' }].concat(walk(G, k, h, first(G, h, out[0].t), out[0].t - 1, null, 'x')); },
    /* for the ideas, the helps and the tests */
    M: { next, look, won, lead, up, BOOK, SIGN, LIGHT, claim, records, turn, net, best, hope, share, meant, believer, PAIRS, can, num, cap, id, habit, deep }
  });
})();
