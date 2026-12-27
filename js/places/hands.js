/* Two hands: several jobs and one pair of hands. Some jobs run alone once they have been started. The player puts the jobs in order, then the clock runs through it: the fewest minutes win.

   item.data = {
     j       the jobs, as their cards lie on the screen: [[name, minutes for the hands, minutes alone after that, its machine or -1, [jobs it waits for], more]]
             more, only where it is needed: { good: n }  at the end of everything it may have been done for at most n minutes · { quick: [job, n] } n minutes for the hands once that job is done
     m       the machines: [[name, more]]   more: { open: n } nobody gets in before minute n · { rest: n } it stands still for n minutes after every load
     best    the minute at which everything can be done
     why     what there was to see
   }
   One job after the other: a job starts as soon as the hands are free, everything it waits for is done and its machine is free. Until then the hands wait.
   answer = the jobs in order: [2, 0, 1, 3]      work = { o: [jobs put in order so far] }
   Right is every order that is done at `best`; every order is tried (js: orders). Before Start the screen gives no minute away. */
(function () {
  'use strict';
  const TR = globalThis.TR, D = it => it.data, range = n => Array.from({ length: n }, (_, i) => i), f1 = x => Math.round(x * 10) / 10, esc = TR.esc, NEVER = 1e6;
  const NUM = ['no', 'one', 'two', 'three', 'four', 'five', 'six'], num = n => NUM[n] || String(n), cap = s => s[0].toUpperCase() + s.slice(1), list = l => l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' and ' + l[l.length - 1], min = n => n === 1 ? '1 minute' : n + ' minutes';

  /* ---------- the clock ---------- */
  const more = (d, j) => d.j[j][5] || {}, idle = (d, m) => d.m[m][1] || {};
  /** Job j after everything in S. S: { at: when the hands are free, done: [minute at which every job is done, or -1], free: [when every machine is free], n: jobs so far, end } */
  function next(d, S, j) {
    const [, h, m, q, a] = d.j[j], x = more(d, j); let s = S.at; for (const b of a) s = Math.max(s, S.done[b]); if (q >= 0) s = Math.max(s, S.free[q]);
    const own = x.quick && S.done[x.quick[0]] >= 0 && S.done[x.quick[0]] <= s ? x.quick[1] : h, done = S.done.slice(), free = S.free.slice(), z = s + own + m; done[j] = z; if (q >= 0) free[q] = z + (idle(d, q).rest || 0); return { at: s + own, done, free, n: S.n + 1, end: Math.max(S.end, z), bar: { j, from: S.at, s, h: s + own, z } };
  }
  const first = d => ({ at: 0, done: d.j.map(() => -1), free: d.m.map((_, q) => idle(d, q).open || 0), n: 0, end: 0 });
  const ready = (d, S, j) => S.done[j] < 0 && d.j[j][4].every(b => S.done[b] >= 0);
  /** The jobs that are too old at the end. */
  const old = (d, S) => range(d.j.length).filter(j => more(d, j).good !== undefined && S.end - S.done[j] > more(d, j).good);
  /** An order from the first job to the last: { bars: [{ j, from: the hands are free, s: it starts, h: the hands are done, z: it is done }], end, old, S } */
  function play(d, o) { let S = first(d); const bars = []; for (const j of o) { S = next(d, S, j); bars.push(S.bar); } return { bars, end: S.end, old: S.n === d.j.length ? old(d, S) : [], S }; }
  const start = (d, o) => { let S = first(d); for (const j of o) S = next(d, S, j); return S; };
  /** The best that can still be made of S: { best, ways: [orders of what is left], all: how many orders there are }. NEVER where something is always too old. */
  function finish(d, S, keep) {
    let best = NEVER, ways = [], all = 0; const n = d.j.length, go = (S, o) => {
      if (S.n === n) { all++; const e = old(d, S).length ? NEVER : S.end; if (e < best) { best = e; ways = [o]; } else if (e === best && e < NEVER && ways.length < (keep || 1)) ways.push(o); return; }
      for (let j = 0; j < n; j++) if (ready(d, S, j)) go(next(d, S, j), o.concat(j));
    }; go(S, []); return { best, ways, all };
  }
  /** Every order there is: { best, ways, all, worst, count: how many are the best } */
  function solve(d) { let worst = 0, count = 0, all = 0, best = NEVER; const ways = [], n = d.j.length, go = (S, o) => { if (S.n === n) { all++; worst = Math.max(worst, S.end); const e = old(d, S).length ? NEVER : S.end; if (e < best) { best = e; ways.length = 0; } if (e === best && e < NEVER) ways.push(o); return; } for (let j = 0; j < n; j++) if (ready(d, S, j)) go(next(d, S, j), o.concat(j)); }; go(first(d), []); count = ways.length; return { best, ways, all, worst, count }; }

  /* ---------- where an order loses time ----------
     The first job after which the best minute is out of reach, and then the first stretch that anybody can see: the hands wait, or a machine stands empty that a better order would have loaded by then,
     or at the very end a machine still runs and there is nothing left to do. */
  /** The whole time that this machine stands empty around minute t: [from, to], or null if it runs, rests, is shut or gets no other load */
  function empty(d, P, q, t) { const l = P.bars.filter(b => d.j[b.j][3] === q), rest = idle(d, q).rest || 0; if (l.some(b => b.s <= t && t < b.z + rest) || t < (idle(d, q).open || 0)) return null; const to = Math.min(NEVER, ...l.filter(b => b.s > t).map(b => b.s)); return to < NEVER ? [Math.max(idle(d, q).open || 0, ...l.filter(b => b.z + rest <= t).map(b => b.z + rest)), to] : null; }
  function lost(d, o) {
    const P = play(d, o); if (!P.old.length && P.end === d.best) return null; const end = P.end; if (P.old.length) { const j = P.old[0]; return { k: o.length - 1, kind: 'old', j, age: end - P.S.done[j], from: P.S.done[j], to: end, stop: end, end }; }
    let S = first(d), k = 0; for (; k < o.length; k++) { const T = next(d, S, o[k]); if (finish(d, T).best > d.best) break; S = T; } const b = P.bars[k], ways = finish(d, S, 24).ways.map(w => play(d, o.slice(0, k).concat(w))), y = more(d, o[k]).quick;
    if (y && !o.slice(0, k).includes(y[0])) return { k, kind: 'slow', j: o[k], from: b.s, to: b.h, stop: b.h, end };      // it takes long because it comes too early
    if (b.s > b.from && ways.some(Q => Q.bars[k].s === b.from)) return { k, kind: 'wait', from: b.from, to: b.s, stop: b.s, end };
    let c = null; for (const Q of ways) for (const x of Q.bars.slice(k)) { const q = d.j[x.j][3], mine = P.bars.find(z => z.j === x.j); if (q < 0 || mine.s <= x.s) continue; const e = empty(d, P, q, x.s); if (e && e[1] > e[0] && (!c || e[0] < c.from || (e[0] === c.from && e[1] < c.to))) c = { k, kind: 'empty', q, from: e[0], to: e[1], stop: Math.max(e[1], b.h), end }; } if (c) return c;
    const w = P.bars.slice(k).filter(z => z.s > z.from).sort((p, q) => (q.s - q.from) - (p.s - p.from))[0], tail = end - P.S.at; if (w && w.s - w.from >= tail) return { k: o.indexOf(w.j), kind: 'wait', from: w.from, to: w.s, stop: w.s, end };
    if (tail > 0) return { k, kind: 'tail', q: d.j[P.bars.find(z => z.z === end).j][3], from: P.S.at, to: end, stop: end, end };
    return { k, kind: 'late', from: d.best, to: end, stop: end, end };      // nothing stands still, and yet it takes longer
  }

  /* ---------- pictures, 24 × 24, lines only ---------- */
  const ICON = {
    hand: 'M8 21v-4.500L4.200 12a1.500 1.500 0 0 1 2.300-1.900L8.500 12V5a1.400 1.400 0 0 1 2.800 0v5V3.800a1.400 1.400 0 0 1 2.800 0V10V5a1.400 1.400 0 0 1 2.800 0v6V7.800a1.300 1.300 0 0 1 2.600 0V15c0 3-1.500 3.500-1.500 6',
    oven: 'M4 3h16v18H4zM7 11h10v7H7zM8 7h.1M12 7h.1M16 7h.1', kettle: 'M6.500 20.500h10.500c1.500-2.500 1.500-7-1.500-10h-7.500c-3 3-3 7.500-1.500 10zM17.500 15.500l4-4.500M9.500 10.500h4.500M11.700 10.500V8.700M5.500 12C2.500 7 6 3 11.700 3s8 3 6.800 6.500', washer: 'M4 3h16v18H4zM12 8a5 5 0 1 0 0 10 5 5 0 0 0 0-10zM7 5.700h3M8 14c1.500-1.500 2.500 1 4 0s2.500-1 4 0', dryer: 'M4 3h16v18H4zM12 8a5 5 0 1 0 0 10 5 5 0 0 0 0-10zM15 5.700h2M10.500 15.500c1.500-1.700-1-3 .5-5M13.500 15.500c1.500-1.700-1-3 .5-5', press: 'M4 21h16M4 3h16M6 3v18M18 3v18M12 3v6M8.500 9h7v3h-7zM9 16h6v5H9z', printer: 'M7 9V3h10v6M7 17H3.500V11a2 2 0 0 1 2-2h13a2 2 0 0 1 2 2v6H17M7 14h10v7H7z',
    sweep: 'M16.500 2.500 11 13M7 12.500l8 3.500-3.500 5.500H4zM8.500 17l-1 4M11.500 18l-1.500 3.500', cut: 'M6 3.800a2.400 2.400 0 1 0 0 4.800 2.400 2.400 0 0 0 0-4.800zM6 15.400a2.400 2.400 0 1 0 0 4.800 2.400 2.400 0 0 0 0-4.800zM8 7.600 20 17M8 16.400 20 7', sew: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM9.300 9.200h.1M14.700 9.200h.1M9.300 14.800h.1M14.700 14.800h.1M12 6a6 6 0 1 0 0 12 6 6 0 0 0 0-12z', fold: 'M4 6h16v13H4zM9 6l3 3.500L15 6M4 14h16', pack: 'M4 8l8-4.500L20 8v9l-8 4.500L4 17zM4 8l8 4.500L20 8M12 12.500v9M8 5.700l8 4.500', sort: 'M4 6h16M4 12h11M4 18h6', paint: 'M4 3.500h13v5H4zM17 6h3.500v6H11v3M9.500 15h3v6h-3z', iron: 'M3 18h18c0-6-3.500-9-8.500-9H8M3 18c0-3.500 3-4.500 6-4.500h10', stamp: 'M9 4a3 3 0 0 1 6 0c0 3-1.500 4-1.500 7H18v4H6v-4h4.500C10.500 8 9 7 9 4zM5 19.500h14',
    bake: 'M4 11a4 4 0 0 1 4-5.500h8A4 4 0 0 1 20 11c0 1-.700 1.700-1.500 2v6h-13v-6C4.700 12.700 4 12 4 11zM9 9.500v3M13 9.500v3', boil: 'M5 10h12v6a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4zM17 12h1.500a2.300 2.300 0 0 1 0 4.600H17M8.500 3c-1 1.800 1 2.200 0 4M13 3c-1 1.800 1 2.200 0 4', wash: 'M8 4 3 7l2 4 2-1v10h10V10l2 1 2-4-5-3a4 4 0 0 1-8 0z', dry: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2v2.500M12 19.500V22M2 12h2.500M19.500 12H22M5 5l1.700 1.700M17.300 17.300 19 19M5 19l1.700-1.700M17.300 6.700 19 5', glue: 'M9 9.500h6l2 11.500H7zM10.500 9.500V6h3v3.500M12 6V2.500M8.300 15h7.400', print: 'M6 3h8.500L19 7.500V21H6zM14.500 3v4.500H19M9 12h7M9 16h7'
  };
  const pic = (n, x, y, s, cls) => `<g transform="translate(${f1(x - s / 2)} ${f1(y - s / 2)}) scale(${Math.round(s / 24 * 1000) / 1000})" class="hands-pic${cls ? ' ' + cls : ''}"><path d="${ICON[n]}"/></g>`, small = n => `<svg viewBox="0 0 24 24" class="hands-pic" aria-hidden="true"><path d="${ICON[n]}"/></svg>`;
  const WARM = { boil: ['the tea', 'hot'], bake: ['the bread', 'warm'] }, kind = n => n.replace(/ \d$/, ''), load = n => (/ (\d)$/.exec(n) || [])[1] || '';

  /* ---------- the board: the plan above, then a lane for the hands and one for every machine ---------- */
  let last = null;      // run() gets no box: it draws as big as the plate did
  function geo(d, box) {
    const W = Math.floor(Math.min(box.w, 560)), n = d.m.length + 1, lab = W < 300 ? 34 : 44, foot = 19, room = Math.min(box.h, 430) - foot - 4, plan = Math.min(56, Math.max(42, room / (n + 1.15))), lane = Math.min(62, Math.max(30, (room - plan - 4) / n)), H = Math.ceil(plan + 4 + n * lane + foot + 2); return { W, H, n, lab, plan, lane, foot, x0: lab + 2, top: plan + 4, cw: Math.min(58, (W - lab - 4) / d.j.length) };
  }
  const laneY = (L, i) => L.top + i * L.lane;
  /** The plan: the jobs in order, all of them equally wide. now: the job that is at work, to: jobs up to here have been done */
  function plan(d, o, L, now) {
    const w = L.cw, h = L.plan - 4, icon = Math.min(26, w * 0.52, h * 0.6); return `<g class="hands-lab" transform="translate(${f1(L.lab / 2 - 13)} ${f1(h / 2 - 10)})"><path d="M10 4h15M10 11h15M10 18h15"/>${[1, 2, 3].map((n, i) => `<text x="0" y="${8 + 7 * i}">${n}</text>`).join('')}</g>` + range(d.j.length).map(i => { const j = o[i], x = L.x0 + i * w; if (j === undefined) return `<rect class="hands-slot" x="${f1(x + 2)}" y="2" width="${f1(w - 4)}" height="${f1(h - 2)}" rx="7"/>`; const n = d.j[j][0], q = d.j[j][3];
      return `<g${w < 40 ? '' : ` data-do="q${i}"`} data-at="q${i}" data-k="j${j}" aria-label="${i + 1}: ${n}" class="hands-chip${q >= 0 ? ' hands-c' + (q + 1) : ''}${now === i ? ' hands-now' : ''}"><rect x="${f1(x + 2)}" y="2" width="${f1(w - 4)}" height="${f1(h - 2)}" rx="7"/>${pic(kind(n), x + w / 2 + 3, h / 2 + 3, icon)}<text class="hands-no" x="${f1(x + 7)}" y="14">${i + 1}</text>${load(n) ? `<text class="hands-load" x="${f1(x + w - 7)}" y="${f1(h - 5)}" text-anchor="end">${load(n)}</text>` : ''}</g>`; }).join('');
  }
  /** The names at the left end of the lanes. */
  const labels = (d, L) => range(L.n).map(i => pic(i ? d.m[i - 1][0] : 'hand', L.lab / 2 - 1, laneY(L, i) + L.lane / 2, Math.min(28, L.lane * 0.62, L.lab - 8), i ? 'hands-i' + i : 'hands-me')).join('');
  const tracks = (d, L) => range(L.n).map(i => `<rect class="hands-track" x="${f1(L.x0)}" y="${f1(laneY(L, i) + 3)}" width="${f1(L.W - L.x0 - 4)}" height="${f1(L.lane - 6)}" rx="6"/>`).join('');
  /** Everything that has happened up to minute t. A picture of the lanes, without the plan. o: { u: px for a minute, grow: from this minute on the bars grow while one looks, mark: what was lost, over } */
  function lanes(d, P, t, L, o) {
    o = o || {}; const u = o.u, X = m => L.x0 + m * u, a = [], bar = (i, s, e, cls, z) => { const v = Math.min(e, t); if (v <= s) return; const y = laneY(L, i) + 5, g = o.grow !== undefined && v > o.grow ? ` style="--p:${f1(100 * Math.max(0, o.grow - s) / (v - s))}%"` : ''; a.push(`<g class="hands-bar ${cls}${g ? ' hands-grow' : ''}"${g}><rect x="${f1(X(s) + 0.8)}" y="${f1(y)}" width="${f1((v - s) * u - 1.6)}" height="${f1(L.lane - 10)}" rx="${f1(Math.min(5, (v - s) * u / 2 - 0.8))}"/>${z && (v - s) * u > 19 ? pic(kind(z), X(s) + Math.min((v - s) * u / 2, 16), y + (L.lane - 10) / 2, Math.min(18, L.lane * 0.5)) : ''}</g>`); };
    d.m.forEach(([, x], q) => { if (x && x.open) bar(q + 1, 0, x.open, 'hands-shut'); });
    for (const b of P.bars) { const [n, , , q] = d.j[b.j], c = q >= 0 ? ' hands-c' + (q + 1) : ''; if (b.s > b.from) bar(0, b.from, b.s, 'hands-wait'); bar(0, b.s, b.h, 'hands-work' + c, n); if (q >= 0) { bar(q + 1, b.h, b.z, 'hands-run' + c + (t < b.z ? ' hands-on' : ''), n); if (t >= b.z) a.push(`<path class="hands-ding" d="M${f1(X(b.z) - 1)} ${f1(laneY(L, q + 1) + 3)}v${f1(L.lane - 6)}"/>`); if (idle(d, q).rest) bar(q + 1, b.z, b.z + idle(d, q).rest, 'hands-shut'); } }
    const w = P.bars.find(b => b.from <= t && b.s > t && b.s > b.from), z = w ? t - w.from : 0; if (w && z * u > 28) a.push(`<text class="hands-zz" x="${f1(X(t) - 4)}" y="${f1(laneY(L, 0) + L.lane / 2 + 5)}" text-anchor="end">${'z'.repeat(Math.min(3, 1 + z % 3))}</text>`);
    if (o.mark) { const m = o.mark, i = m.kind === 'empty' ? m.q + 1 : m.kind === 'old' ? d.j[m.j][3] + 1 : 0, y = laneY(L, i); a.push(`<g class="hands-lost"><rect x="${f1(X(m.from) + 1)}" y="${f1(y + 3)}" width="${f1(Math.max(6, (m.to - m.from) * u - 2))}" height="${f1(L.lane - 6)}" rx="5"/><text x="${f1(X((m.from + m.to) / 2))}" y="${f1(y + L.lane / 2 + 5)}" text-anchor="middle">${m.to - m.from}</text></g>`); }
    const cx = X(t), tag = cx > L.W - 18 ? L.W - 18 : cx < L.x0 + 14 ? L.x0 + 14 : cx, five = []; for (let m = 0; X(m) < L.W - 4; m += 5) five.push(`<path class="hands-tick${m % 10 ? '' : ' hands-ten'}" d="M${f1(X(m))} ${f1(laneY(L, 0) + 2)}V${f1(laneY(L, L.n))}"/>` + ((m % 10 && u < 9) || Math.abs(X(m) - tag) < 24 || X(m) > L.W - 9 ? '' : `<text class="hands-min" x="${f1(X(m))}" y="${f1(L.H - 5)}" text-anchor="middle">${m}</text>`));
    return `${five.join('')}${a.join('')}<g class="hands-clock${o.over ? ' hands-over' : ''}"><path d="M${f1(cx)} ${f1(laneY(L, 0))}V${f1(laneY(L, L.n) + 2)}"/><rect x="${f1(tag - 15)}" y="${f1(laneY(L, L.n) + 1)}" width="30" height="17" rx="8"/><text x="${f1(tag)}" y="${f1(laneY(L, L.n) + 14)}" text-anchor="middle">${t}</text></g>`;
  }
  const scale = (L, d, ...m) => (L.W - L.x0 - 16) / Math.max(...m, 6);
  /** What every row stands for, written into it until the clock starts. The name goes first if there is room. */
  const notes = (d, L) => range(L.n).map(i => { const [n, x] = i ? d.m[i - 1] : ['your hands'], t = !i ? 'one job at a time' : x && x.open ? `opens at minute ${x.open}` : x && x.rest ? `rests ${min(x.rest)} after a load` : d.j.filter(y => y[3] === i - 1).length > 1 ? 'one load at a time' : 'runs alone', full = `${n}: ${t}`; return `<text class="hands-note" x="${L.x0 + 9}" y="${f1(laneY(L, i) + L.lane / 2 + 5)}">${full.length * 7.6 > L.W - L.x0 - 20 ? t : full}</text>`; }).join('');
  function plate(it, w, box) { const d = D(it), L = geo(d, box); last = L; return `<svg class="hands" viewBox="0 0 ${L.W} ${L.H}" width="${L.W}" height="${L.H}"><g data-at="plan">${plan(d, w.o, L)}</g>${tracks(d, L)}${labels(d, L)}<g data-at="time">${notes(d, L)}</g></svg>`; }

  /* ---------- the cards ---------- */
  function card(d, o, j) {
    const [n, h, m, q, a] = d.j[j], x = more(d, j), at = o.indexOf(j), wait = a.some(b => !o.includes(b)), say = `${n}: ${min(h)} by hand${x.quick ? `, ${x.quick[1]} once ${d.j[x.quick[0]][0]} is done` : ''}${m ? `, then ${min(m)} alone in the ${d.m[q][0]}` : ''}${a.length ? `, after ${list(a.map(b => d.j[b][0]))}` : ''}${x.good !== undefined ? `, stays ${WARM[kind(n)][1]} for ${min(x.good)}` : ''}${at >= 0 ? `, number ${at + 1} in your order` : ''}`;
    return `<button class="hands-card${q >= 0 ? ' hands-c' + (q + 1) : ''}${at >= 0 ? ' hands-in' : ''}${wait ? ' hands-later' : ''}${a.length && x.good !== undefined ? ' hands-both' : ''}" data-do="c${j}" data-at="c${j}" aria-label="${esc(say)}"${at < 0 && wait ? ' disabled' : ''}><span class="hands-name">${small(kind(n))}<b>${n}</b>${at >= 0 ? `<i>${at + 1}</i>` : ''}</span><span class="hands-times"><span>${small('hand')}<b>${h}</b>${x.quick ? `<small>or ${x.quick[1]}</small>` : ''}</span>${m ? `<span class="hands-alone">${small(d.m[q][0])}<b>${m}</b></span>` : ''}</span>${a.length ? `<em>after ${a.map(b => d.j[b][0]).join(' + ')}</em>` : ''}${x.good !== undefined ? `<em class="hands-good">${WARM[kind(n)][1]} ${x.good} min</em>` : x.quick && !a.length ? `<em>${x.quick[1]} after ${d.j[x.quick[0]][0]}</em>` : ''}</button>`;
  }
  const tools = (it, w) => { const d = D(it); return `<div class="hands-tools" data-n="${d.j.length}">${d.j.map((_, j) => card(d, w.o, j)).join('')}</div>`; };

  /* ---------- playing ---------- */
  function tap(it, w, id) {
    const d = D(it), m = /^([cq])(\d)$/.exec(id); if (!m) return w; const k = +m[2], at = m[1] === 'q' ? k : w.o.indexOf(k); if (m[1] === 'q' && k >= w.o.length) return w; if (at >= 0) return { o: w.o.slice(0, at) };
    return k >= d.j.length || d.j[k][4].some(b => !w.o.includes(b)) ? w : { o: w.o.concat(k) };
  }
  const main = (it, w) => { const d = D(it), n = d.j.length - w.o.length; return { label: 'Start', ready: !n, final: true, why: n === d.j.length ? 'Tap the job that you do first.' : `${cap(num(n))} ${n === 1 ? 'job still needs its' : 'jobs still need their'} place in the order.` }; };
  const valid = (d, o) => Array.isArray(o) && o.length === d.j.length && new Set(o).size === o.length && o.every((j, i) => d.j[j] && d.j[j][4].every(b => o.indexOf(b) < i && o.includes(b)));
  const judge = (it, a) => { const d = D(it); if (!valid(d, a)) return { right: false }; const P = play(d, a); return { right: !P.old.length && P.end === d.best }; };

  /* ---------- the run: the clock goes through the order, minute by minute, and stops where time is lost ---------- */
  const box0 = { w: 336, h: 250 };
  /** Which job of the order is at work at minute t? */
  const busy = (P, t) => { let k = -1; P.bars.forEach((b, i) => { if (b.from <= t && t < b.h) k = i; }); return k; };
  function run(it, a) {
    const d = D(it), L = last || geo(d, box0), P = play(d, a), x = lost(d, a), stop = x ? x.stop : P.end, u = scale(L, d, Math.max(P.end, d.best)), steps = [], n = Math.min(stop, 40);
    for (let i = 0; i <= n; i++) { const t = Math.round(stop * i / n), now = busy(P, t); steps.push({ at: 'time', show: lanes(d, P, t, L, { u }), ok: true, t: 'm' + i }, { at: 'plan', show: plan(d, a, L, now), ok: true, t: 'm' + i }); }
    if (!x) { steps.push({ at: 'time', show: lanes(d, P, P.end, L, { u, over: true }), ok: true, t: 'end' }); return { end: 'right', say: `Done at minute ${P.end}. No other order is quicker.`, steps }; }
    steps.push({ at: 'plan', show: plan(d, a, L, x.kind === 'tail' || x.kind === 'late' || x.kind === 'old' ? -1 : x.kind === 'empty' ? busy(P, Math.max(x.from, x.stop - 1)) : x.k), ok: true, t: 'end' }, { at: 'time', show: lanes(d, P, stop, L, { u, mark: x }), ok: false, t: 'end' }); return { end: 'breaks', say: reason(d, x), steps };
  }
  /** What the clock found, in one sentence, and what another order can do. */
  function reason(d, x) {
    const other = `The best is minute ${d.best}.`, n = min(x.to - x.from), W = x.kind === 'old' && WARM[kind(d.j[x.j][0])];
    return x.kind === 'wait' ? `Here you wait ${n}. ${other}` : x.kind === 'empty' ? `The ${d.m[x.q][0]} stands empty for ${n}. ${other}` : x.kind === 'tail' ? `The ${d.m[x.q][0]} runs alone for ${n}. ${other}` : x.kind === 'old' ? `${cap(W[0])} was done ${min(x.age)} before the end. It stays ${W[1]} for ${more(d, x.j).good}.` : x.kind === 'slow' ? `${cap(d.j[x.j][0])} takes ${min(d.j[x.j][1])} here. After ${d.j[more(d, x.j).quick[0]][0]} it takes ${more(d, x.j).quick[1]}.` : `Done at minute ${x.end}. ${other}`;
  }
  /** The best order, job by job; the bars grow while the clock goes on to the next one. */
  function tell(it) { const d = D(it), L = last || geo(d, box0), a = it.answer, P = play(d, a), u = scale(L, d, P.end), at = [...new Set(P.bars.map(b => b.h).concat(P.end))].sort((x, y) => x - y); let from = 0; return { say: 'This is the best order. ' + d.why, steps: at.flatMap((t, i) => { const s = [{ at: 'time', show: lanes(d, P, t, L, { u, grow: from, over: t === P.end }), ok: true, t: 'e' + i }, { at: 'plan', show: plan(d, a, L, P.bars.findIndex(b => b.h >= t && b.from < t)), ok: true, t: 'e' + i }]; from = t; return s; }), work: { o: a.slice() } }; }
  function refuted(it, a) { const d = D(it), x = valid(d, a) ? lost(d, a) : null; return x ? { at: 'c' + (x.kind === 'old' ? x.j : a[x.k]) } : null; }
  function words(it, w) { const d = D(it); return `Jobs: ${d.j.map(([n, h, m, q, a], j) => { const x = more(d, j); return `${n}, ${min(h)} by hand${x.quick ? `, or ${x.quick[1]} once ${d.j[x.quick[0]][0]} is done` : ''}${m ? `, then ${min(m)} alone in the ${d.m[q][0]}` : ''}${a.length ? `, after ${list(a.map(b => d.j[b][0]))}` : ''}${x.good !== undefined ? `, stays ${WARM[kind(n)][1]} for ${min(x.good)}, and it has to be so at the end` : ''}`; }).join('; ')}.${d.m.map(([n, x]) => x ? ` The ${n} ${x.open ? `opens at minute ${x.open}` : `rests ${min(x.rest)} after every load`}.` : '').join('')} Your order: ${w.o.map(j => d.j[j][0]).join(', ') || 'nothing yet'}.`; }
  function thumb(it, b) { const d = D(it), P = play(d, it.answer), L = { W: 160, H: 72, n: d.m.length + 1, x0: 3, top: 4, lane: 62 / (d.m.length + 1) }, u = 150 / P.end; return `<svg class="hands hands-thumb" viewBox="0 0 160 72" width="${b.w}" height="${b.h}">${tracks(d, L)}${lanes(d, P, P.end, L, { u }).replace(/<text[\s\S]*?<\/text>|<g class="hands-clock[\s\S]*$|<path class="hands-tick[^>]*>/g, '')}</svg>`; }

  TR.place({
    id: 'hands', name: 'Two hands', version: 1,
    how: 'Tap the jobs in the order in which you will do them. Tap one in your order to take it and all after it back. Every job needs your hands first; some then run alone on a machine, one load at a time, and need no hands at the end. You do one thing at a time. A job starts when your hands are free, all that it waits for is completely done and its machine is empty. Then “Start” runs the clock.',
    levels: ['Something runs alone', 'One waits for another', 'One machine, two loads', 'Rows of jobs', 'Three machines', 'Six jobs'],
    ideas: [], script: {}, play, solve, finish, lost, next, first, ready, after: start, empty, more, idle, valid, kind, load, num, cap, list, range, min, geo, lanes, NEVER,
    start: () => ({ o: [] }), plate, tools, toolsHeight(it, v) { const n = D(it).j.length > 3 ? 2 : 1, tall = D(it).j.some((x, j) => x[4].length || x[5]); return n * (v.wide || v.h < 600 ? tall ? 68 : 58 : tall ? 88 : 72) + (n - 1) * 6 + 6 + (it.guide ? 6 : 0); },
    tap, main, value: (it, w) => w.o, fill: (it, a) => ({ o: a.slice() }), judge, run, tell, refuted, words, thumb, why: it => D(it).why,
    same: (it, a, b) => TR.same(a, b) || (judge(it, a).right && judge(it, b).right), keys: it => Object.fromEntries(D(it).j.map((_, j) => [j + 1, 'c' + j])),
    looks: it => [{ o: it.answer.slice(0, 2) }, { o: it.answer.slice(0, -1) }]
  });
})();
