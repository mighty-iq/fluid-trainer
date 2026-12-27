/* How sure? Four of a kind stand side by side, each with clues of its own: which one is most likely what is asked for?
   After Check a hundred that began just like each of the four are opened, and four columns of dots grow side by side.

   item.data = { c: the kind of clue, skin, four: [four things with their clues], why, … and what the clue needs: }
     c 'mix'    pieces out of one of two or three sources. src: [[pieces of each type among ten], …], the first source is the one that is asked for; four: [{ n: [how many of each type] , big: true if there were a hundred or so }]
                starts: [[a, b], …] how many of ten belong to each source where this one comes from, and four[i].at says from which; without it there are as many of each
                four[i].pick: pieces that somebody chose who had a look first; four[i].luck: pieces that somebody else took blindly
     c 'look'   one thing is in one of four places. four: [{ id, n: how often it was there before, l: looks in vain }], miss: a look overlooks it one time in so many
     c 'again'  few different ones or many? src: [4, 12], four: [{ t: [sign, sign, …] }]
     c 'say'    who has it from whom? four: [{ s: [[1 yes or 0 no, voices on this string, 1 = saw it from near], …] }], far and near: right so many times out of so many
     held back for the measurement, used by no other idea:
     c 'next'   the clue is the step from one bead to the next. src: [same again so many times in ten, …], four: [{ t: [0, 1, 1, …] }]
     c 'gone'   ten in a box, and nothing is put back. src and four as in 'mix'
     c 'crowd'  whom do you meet? four: [{ v: [people in each coach] }], full: so many are a full coach
     c 'road'   all of them have to be open. four: [{ v: [each bridge is open on so many days in ten] }]
   answer = the number of one of the four, 0 to 3
   work   = { pick: null | 0..3, open: true after the hundreds were opened, tell: true while it is explained } */
(function () {
  'use strict';
  const TR = globalThis.TR, D = it => it.data, F = 20, f1 = x => String(Math.round(x * 10) / 10), sum = TR.sum, FOUR = [0, 1, 2, 3], seq = n => Array.from({ length: n }, (_, i) => i);
  const NUM = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'], num = n => NUM[n] || String(n), cap = s => s[0].toUpperCase() + s.slice(1);

  /* ---------- the chances, exactly: only + − × ÷, so that every device gets the same ---------- */
  /** How well one of the four fits each source: numbers that are to be compared, nothing else. */
  function weights(d, x) {
    const w = d.c === 'mix' && d.starts ? d.starts[x.at].slice() : (d.src || [1, 1]).map(() => 1);
    if (d.c === 'mix') d.src.forEach((m, k) => { for (const l of [x.n, x.luck]) if (l) l.forEach((n, t) => { for (let i = 0; i < n; i++) w[k] *= m[t] / 10; }); });
    else if (d.c === 'gone') d.src.forEach((m, k) => { let left = 10; x.n.forEach((n, t) => { for (let i = 0; i < n; i++) w[k] *= Math.max(0, m[t] - i) / left--; }); });
    else if (d.c === 'again') d.src.forEach((n, k) => { x.t.forEach((v, i) => { const old = new Set(x.t.slice(0, i)); w[k] *= (old.has(v) ? 1 : Math.max(0, n - old.size)) / n; }); });
    else if (d.c === 'next') d.src.forEach((s, k) => { for (let i = 1; i < x.t.length; i++) w[k] *= (x.t[i] === x.t[i - 1] ? s : 10 - s) / 10; });
    else if (d.c === 'say') for (const [yes, , near] of x.s) { const [a, b] = near ? d.near : d.far; w[0] *= yes ? a : b - a; w[1] *= yes ? b - a : a; }
    return w;
  }
  /** The chance of each of the four, 0 to 1. With 'look' they share one hundred, else each has a hundred of its own. */
  function chance(d) {
    if (d.c === 'look') { const w = d.four.map(x => { let v = x.n; for (let i = 0; i < x.l; i++) v /= d.miss; return v; }), s = sum(w); return w.map(v => v / s); }
    if (d.c === 'road') return d.four.map(x => x.v.reduce((p, v) => p * v / 10, 1));
    if (d.c === 'crowd') return d.four.map(x => sum(x.v.filter(v => v >= d.full)) / sum(x.v));
    return d.four.map(x => { const w = weights(d, x), s = sum(w); return s ? w[0] / s : 0; });
  }
  const best = d => { const p = chance(d); let b = 0; p.forEach((v, i) => { if (v > p[b]) b = i; }); return b; };
  /** So many of a hundred. 'look': the four numbers make a hundred together. */
  function counts(d) {
    const p = chance(d).map(v => v * 100), n = p.map(v => Math.round(v + 1e-9)); if (d.c !== 'look') return n;
    const low = p.map(v => Math.floor(v)), rest = 100 - sum(low); p.map((v, i) => [v - low[i], i]).sort((a, b) => b[0] - a[0] || a[1] - b[1]).slice(0, rest).forEach(x => low[x[1]]++); return low;
  }

  /* ---------- small drawings, 24 × 24, ink on paper. evidence-a to -d: the four colours, -w: paper, -k: ink, -l: lamp, -n and -p: black and white in either look ---------- */
  const G = {
    star: '<path class="evidence-b" d="m12 2.500 2.800 6.200 6.700.8-5 4.600 1.400 6.700L12 17.400l-5.900 3.400 1.400-6.700-5-4.600 6.700-.8Z"/>', heart: '<path class="evidence-d" d="M12 20.500C1.500 13.500 3 4.500 8.300 4.500c2 0 3.200 1.200 3.700 2.700.5-1.500 1.700-2.700 3.700-2.700 5.300 0 6.800 9-3.700 16Z"/>',
    ring: '<circle class="evidence-c" cx="12" cy="12" r="9"/><circle class="evidence-w" cx="12" cy="12" r="3.400"/>', moon: '<path class="evidence-a" d="M14.500 3.200a9.300 9.300 0 1 0 6 13.300A9.800 9.800 0 0 1 14.500 3.200Z"/>',
    white: '<path class="evidence-p" d="M6.500 17.500C4.500 9 11 3 21 3c.5 9-5.500 15.500-14.500 14.500Z"/><path d="M3 21 15.500 8.500"/>', stripe: '<path class="evidence-b" d="M6.500 17.500C4.500 9 11 3 21 3c.5 9-5.500 15.500-14.500 14.500Z"/><path d="M3 21 15.500 8.500M8.300 9.500l6.200 6.200M12.200 5.500l6.300 6.300"/>', dark: '<path class="evidence-n" d="M6.500 17.500C4.500 9 11 3 21 3c.5 9-5.500 15.500-14.500 14.500Z"/><path d="M3 21l4-4"/>',
    guitar: '<path d="m12.500 11.500 7-7M17.500 3l3.500 3.500"/><path class="evidence-b" d="M9.500 9.200c1.700-1.700 4.200-1.300 5.300.2s.8 3.300-.3 4.300c-.8.8-.5 1.900-1 3.300-1.300 3.700-6.300 4.500-9 2s-2.400-7.300 1.200-8.700c1.400-.5 2.500-.2 3.800-1.100Z"/><circle class="evidence-k" cx="9.500" cy="14.500" r="1"/>',
    horn: '<path class="evidence-a" d="M2.500 9.500H13l7.500-5v13l-7.500-5H2.500Z"/><path d="M6 13.500v4.500h6v-4.500M6.500 9V6.500M10 9V6.500"/>', drum: '<path d="M7 3.500 11 8M18 3.500 14 8"/><path class="evidence-d" d="M3.500 10v7.500c0 4.500 17 4.500 17 0V10"/><ellipse class="evidence-w" cx="12" cy="10" rx="8.500" ry="3.200"/>',
    case: '<path d="M8.500 8V4.500h7V8"/><rect class="evidence-b" x="2.500" y="8" width="19" height="12.500" rx="2"/><path d="M7 8v12.500M17 8v12.500"/>', ball: '<circle class="evidence-w" cx="12" cy="12" r="9.500"/><path class="evidence-a" d="M12 2.500c-5 3-5 16 0 19 5-3 5-16 0-19Z"/><path d="M2.500 12h19"/>', shade: '<path d="M12 11v8.500c0 2.500-3.800 2.500-3.800 0"/><path class="evidence-c" d="M2.500 12.500c0-12.500 19-12.500 19 0-2-1.800-4.300-1.800-6.300 0-2-1.800-4.400-1.800-6.400 0-2-1.800-4.300-1.800-6.300 0Z"/>', pack: '<path d="M8.500 6.500c0-5 7-5 7 0"/><path class="evidence-d" d="M5 21V11c0-6 14-6 14 0v10Z"/><path class="evidence-w" d="M8 14.500h8V21H8Z"/>',
    win: '<circle class="evidence-k" cx="12" cy="12" r="8"/>', miss: '<circle class="evidence-w" cx="12" cy="12" r="8"/>',
    good: '<path d="M12 7c0-2.500 1.300-4.300 3.500-5"/><path class="evidence-c" d="M12 7C8.500 4.500 3 6.500 3 12.500S7 22 12 20.500c5 1.500 9-2 9-8S15.500 4.500 12 7Z"/>', bad: '<path d="M12 7c0-2.500 1.300-4.300 3.500-5"/><path class="evidence-p" d="M12 7C8.500 4.500 3 6.500 3 12.500S7 22 12 20.500c5 1.500 9-2 9-8S15.500 4.500 12 7Z"/><path class="evidence-n" d="M7 11.500c1.500-2 4-1 3.500 1.500S6 15 7 11.500ZM14 14.500c1-1.500 3-.8 2.700 1s-3.500 1-2.700-1Z"/>',
    dry: '<circle class="evidence-w" cx="12" cy="5.500" r="3.700"/><path class="evidence-b" d="M4.500 22c0-15.500 15-15.500 15 0Z"/>', wet: '<circle class="evidence-w" cx="12" cy="6" r="3.700"/><path class="evidence-a" d="M4.500 22c0-15 15-15 15 0Z"/><path d="M4 3.500 2.700 6.500M20 3.500l-1.300 3M3.700 10l-1.200 3M21.500 9.500l-1 3"/>', kid: '<path d="M18.500 9.500 16 18"/><circle class="evidence-l" cx="18.800" cy="5.800" r="3.700"/><circle class="evidence-w" cx="9.500" cy="12" r="3.400"/><path class="evidence-d" d="M5 22c0-8.500 9-8.500 9 0Z"/>', soaked: '<circle class="evidence-w" cx="12" cy="12" r="3.400"/><path class="evidence-a" d="M7.500 22c0-8.500 9-8.500 9 0Z"/><path d="M8 3.500 6.700 6.500M17 3.500l-1.300 3M4.700 10.500l-1.200 3M20.500 10.500l-1 3"/>',
    nut: '<path class="evidence-b" d="M5 10.500h14c0 6-3 10-7 11.500-4-1.500-7-5.500-7-11.500Z"/><path class="evidence-w" d="M3.500 10.500c0-7 17-7 17 0Z"/><path d="M12 5V2.500"/>', grape: '<path d="M12 7c0-2.500 1-4 3-5"/><g class="evidence-d"><circle class="evidence-d" cx="7.500" cy="10" r="3.600"/><circle class="evidence-d" cx="16.500" cy="10" r="3.600"/><circle class="evidence-d" cx="12" cy="10.500" r="3.600"/><circle class="evidence-d" cx="9.500" cy="15.500" r="3.600"/><circle class="evidence-d" cx="14.500" cy="15.500" r="3.600"/><circle class="evidence-d" cx="12" cy="19.500" r="3"/></g>',
    egg: '<path class="evidence-w" d="M12 2c5.500 0 8.700 7.500 8.700 12.300a8.700 7.700 0 0 1-17.400 0C3.300 9.500 6.500 2 12 2Z"/><circle class="evidence-l" cx="12" cy="14" r="4.300"/>',
    cat: '<path class="evidence-b" d="M4 4.500 8.500 8h7L20 4.500V15c0 8.500-16 8.500-16 0Z"/><path d="M8.800 12.500v.2M15.200 12.500v.2" stroke-width="3"/><path d="M10 16.500c1 1.200 3 1.200 4 0"/>', phone: '<rect class="evidence-a" x="6" y="2" width="12" height="20" rx="2.500"/><path class="evidence-w" d="M6 6h12v11H6Z"/><path d="M11 19.500h2"/>',
    key: '<circle class="evidence-l" cx="7" cy="9.500" r="5"/><circle class="evidence-w" cx="7" cy="9.500" r="1.500"/><path d="M11 12.500 21 20.500M17 17.500l-2.500 3M20.500 20l-2 2.500"/>', eye: '<path class="evidence-w" d="M1.500 12.500C6 5 18 5 22.500 12.500 18 20 6 20 1.500 12.500Z"/><circle class="evidence-k" cx="12" cy="12.500" r="3.200"/>', shut: '<path d="M2 11c5 6.500 15 6.500 20 0M5.500 14.500 4 17.500M12 16v3.500M18.500 14.500l1.500 3"/>',
    /* far away: binoculars, near by: the plain eye */
    far: '<circle class="evidence-w" cx="6.500" cy="15.500" r="5"/><circle class="evidence-w" cx="17.500" cy="15.500" r="5"/><path d="M5 10.500 6.500 4h4l1 9M19 10.500 17.500 4h-4l-1 9"/><circle class="evidence-k" cx="6.500" cy="15.500" r="1.500"/><circle class="evidence-k" cx="17.500" cy="15.500" r="1.500"/>', near: '<path class="evidence-w" d="M1.500 12.500C6 5 18 5 22.500 12.500 18 20 6 20 1.500 12.500Z"/><circle class="evidence-k" cx="12" cy="12.500" r="3.200"/>',
    /* what the sources look like */
    sun: '<circle class="evidence-l" cx="12" cy="12" r="5"/><path d="M12 1.500v3M12 19.500v3M1.500 12h3M19.500 12h3M4.600 4.600l2 2M17.400 17.400l2 2M4.600 19.400l2-2M17.400 6.600l2-2"/>', orb: '<path class="evidence-l" d="M14.500 3.200a9.300 9.300 0 1 0 6 13.300A9.800 9.800 0 0 1 14.500 3.200Z"/>', spark: '<path class="evidence-l" d="M12 1.500c1 7 3.500 9.500 10.500 10.500-7 1-9.500 3.500-10.500 10.500-1-7-3.500-9.500-10.500-10.500 7-1 9.500-3.500 10.500-10.500Z"/>',
    owl: '<path class="evidence-w" d="M4 21V8.500L3.500 3 8 5.500c2.500-1 5.500-1 8 0L20.500 3 20 8.500V21c-5 2-11 2-16 0Z"/><circle class="evidence-l" cx="8.300" cy="10.500" r="3.200"/><circle class="evidence-l" cx="15.700" cy="10.500" r="3.200"/><path d="M8.300 10.500v.1M15.700 10.500v.1" stroke-width="3.400"/><path class="evidence-k" d="m10.700 13.500 1.300 3 1.300-3Z"/>', crow: '<path class="evidence-n" d="M3 21c0-6 1-15 9-15.500 4-.2 6 2 6.500 4L23 11l-4.500 2c-1 5-4.500 8-9.500 8Z"/><circle class="evidence-p" cx="14" cy="9.500" r="2" stroke="none"/><circle class="evidence-n" cx="14.300" cy="9.500" r=".8" stroke="none"/>', duck: '<path class="evidence-l" d="M2.500 14c4 1 6-.5 7.500-1.500V8c0-6.500 9-6.500 9 0h3.500c0 2.500-2 3.500-4 3.500 2 9.500-15 12-16 2.500Z"/><path d="M14.500 7v.1" stroke-width="3"/>',
    plane: '<path class="evidence-w" d="M2 14.500 9.500 12 5 4.500h2.500l7 6 5-1.500c3-.7 3.500 2 1 3l-15 5.500Z"/><path d="M4 21h16"/>', beach: '<path class="evidence-b" d="M3.500 12.500C5 2.500 17 1 21 8.500Z"/><path d="M12.500 10.500 15 21M2 21.500h20"/>', hill: '<path class="evidence-c" d="M1.500 21 9 6l4 7 3-4.500L22.500 21Z"/><path d="m6.500 11 2.500 1.500 1.700-2.500"/>',
    luck: '<path d="M12.500 13c0 4 1.500 7 4 9"/><path class="evidence-c" d="M12 12c-7 2-9.500-2.500-7-4.500 1.500-1.200 3-.6 3.500.5C7 4.500 8.500 2 12 2s5 2.500 3.500 6c.5-1.100 2-1.700 3.500-.5 2.500 2 0 6.500-7 4.500Z"/>', plain: '<circle class="evidence-w" cx="12" cy="12" r="9.500"/><path d="M12 2.500v19M2.500 12h19"/><circle class="evidence-k" cx="12" cy="12" r="1.500"/>',
    crate: '<path class="evidence-w" d="M2.500 6h19v15h-19Z"/><path d="M2.500 11h19M2.500 16h19M6.500 6v15M17.500 6v15"/>', rotten: '<path class="evidence-w" d="M2.500 6h19v15h-19Z"/><path d="M2.500 11h19M2.500 16h19M6.500 6v15M17.500 6v15M10 3.500c-1-1 1-1.500 0-2.500M14 3.500c-1-1 1-1.500 0-2.500"/>',
    rain: '<path class="evidence-w" d="M6.500 14.500c-5 0-5-7-.5-7.500 1-6 9.500-6 10.500-.5 6-.5 6.500 8 .5 8Z"/><path class="evidence-a" d="M7.500 18 6 21.500M12.500 18 11 21.500M17.500 18 16 21.500"/>', wood: '<path d="M12 22v-5"/><path class="evidence-c" d="M12 1.500 18 9h-3l5 8H4l5-8H6Z"/>', pond: '<path d="M5 13V3.500M8.500 13V6M4 7h2"/><path class="evidence-a" d="M1.500 17c0-5.500 21-5.500 21 0s-21 5.500-21 0Z"/>',
    town: '<path class="evidence-w" d="M4 21V11l5-5 5 5v10Z"/><path d="M8 21v-4.500h2.500V21M14 21h7v-6.500l-3.500-3L14 14"/>', city: '<path class="evidence-w" d="M1.500 21V9h6v12M16.500 21v-9h6v9"/><path class="evidence-w" d="M7.500 21V3h9v18Z"/><path d="M10 7h4M10 11h4M10 15h4M4 13h1.500M19 16h1.500"/>', seat: '<path class="evidence-w" d="M3 7c0-3 18-3 18 0v11H3Z"/><path d="M6 10.500h12M3 18l-1 3M21 18l1 3"/>',
    fresh: '<circle class="evidence-w" cx="12" cy="12" r="9.500"/><path d="M7.500 12.500 11 16l6-7.500"/>'
  };
  const OBJ = {      // the four things, 64 × 44
    radio: '<path d="M18 11 40 2"/><rect class="evidence-w" x="3" y="11" width="58" height="31" rx="5"/><circle class="evidence-b" cx="18" cy="27" r="9.500"/><path d="M12 23.500h12M10.500 27h15M12 30.500h12"/><path class="evidence-l" d="M33 17h22v9H33Z"/><path d="M44 17v5"/><circle class="evidence-k" cx="38" cy="34" r="2.500"/><circle class="evidence-k" cx="50" cy="34" r="2.500"/>',
    nest: '<ellipse class="evidence-w" cx="24" cy="20" rx="7" ry="9"/><ellipse class="evidence-w" cx="39" cy="20" rx="7" ry="9"/><path class="evidence-b" d="M4 22c18 7 38 7 56 0-2 13-12 20-28 20S6 35 4 22Z"/><path d="M9 29c12 6 30 6 46 0M14 36c10 4 26 4 36-1M20 25l-4 12M34 26l3 14M48 25l-5 12"/>',
    plate: '<path class="evidence-w" d="M2 27h60c-3 10-13 15-30 15S5 37 2 27Z"/><path class="evidence-d" d="M12 27c0-22 40-22 40 0Z"/><path d="M8 32h48"/><circle class="evidence-w" cx="32" cy="8" r="3"/><path d="M20 21c1-4 4-6 7-7"/>',
    bus: '<path class="evidence-l" d="M4 9c0-4 2-6 6-6h44c4 0 6 2 6 6v27H4Z"/><path class="evidence-w" d="M9 10h11v11H9ZM24 10h11v11H24ZM40 10h14v26H40Z"/><path d="M47 10v26M4 28h36"/><circle class="evidence-k" cx="16" cy="37" r="5"/><circle class="evidence-k" cx="33" cy="37" r="5"/>',
    station: '<path class="evidence-w" d="M4 42V15L32 3l28 12v27Z"/><path class="evidence-k" d="M14 42V24h36v18Z"/><path d="M18 42l8-16M26 42l8-16M34 42l8-16M42 42l6-12" stroke="var(--panel)"/><path class="evidence-a" d="M26 9h12v8H26Z"/>',
    wheel: '<path d="M18 43l14-22 14 22"/><circle class="evidence-w" cx="32" cy="21" r="18"/><path class="evidence-k" d="M32 21V3a18 18 0 0 1 15.600 9ZM32 21l15.600 9A18 18 0 0 1 32 39ZM32 21l-15.600 9A18 18 0 0 1 16.400 12Z"/><circle class="evidence-l" cx="32" cy="21" r="4"/><path class="evidence-b" d="M28 0h8l-4 7Z"/>',
    crate: '<path class="evidence-c" d="M8 17c0-9 12-9 12-1 1-9 14-9 14 0 1-8 13-8 13 0 3-6 10-4 10 1v4H8Z"/><path class="evidence-b" d="M4 18h56l-3 24H7Z"/><path d="M5 26h54M6 34h52M17 18l1 24M47 18l-1 24"/>',
    trip: '<path class="evidence-l" d="M3 33V21l11-3 8-11h20l9 11 10 3v12Z"/><path class="evidence-w" d="M19 18l6-8h8v8ZM36 18v-8h5l6 8Z"/><path class="evidence-k" d="M26 7V2h13v5Z"/><circle class="evidence-k" cx="16" cy="34" r="6"/><circle class="evidence-k" cx="48" cy="34" r="6"/>',
    rumour: '<path class="evidence-w" d="M9 4h34c4 0 6 2 6 6v11c0 4-2 6-6 6H24l-11 9 1-9H9c-4 0-6-2-6-6V10c0-4 2-6 6-6Z"/><path class="evidence-w" d="M44 20h10c4 0 6 2 6 5v7c0 3-2 5-6 5l1 6-8-6h-9c-3 0-5-2-5-4"/><path d="M12 12h27M12 19h17"/>',
    string: '<path d="M3 8c10 34 48 34 58 0"/><circle class="evidence-w" cx="8" cy="19" r="4.500"/><circle class="evidence-k" cx="15" cy="27" r="4.500"/><circle class="evidence-k" cx="25" cy="32" r="4.500"/><circle class="evidence-w" cx="36" cy="32.500" r="4.500"/><circle class="evidence-w" cx="47" cy="28" r="4.500"/><circle class="evidence-k" cx="55" cy="20" r="4.500"/>',
    box: '<path d="M22 14V8c0-6 20-6 20 0v6"/><rect class="evidence-a" x="5" y="14" width="54" height="28" rx="5"/><path d="M5 25h54"/><path class="evidence-w" d="M27 21h10v9H27Z"/>',
    train: '<path class="evidence-d" d="M3 36V14C3 7 8 4 14 4h36c6 0 11 3 11 10v22Z"/><path class="evidence-w" d="M10 12h18v11H10ZM36 12h18v11H36Z"/><path d="M3 29h58M12 42l4-6M52 42l-4-6M24 42h16"/>',
    road: '<path class="evidence-a" d="M2 34c7-5 13 5 20 0s13 5 20 0 13 5 20 0v8H2Z"/><path class="evidence-b" d="M2 12c10-6 50-6 60 0v7H2Z"/><path d="M9 19v17M55 19v17M9 23c12 0 16 4 18 11M55 23c-12 0-16 4-18 11"/>',
    coat: '<path d="M32 9c0-3 5-3 5-6s-7-3-7 0"/><path class="evidence-b" d="m24 10 8 4 8-4 13 9 5 16-9 2-2-6v11H17V31l-2 6-9-2 5-16Z"/><path d="M32 14v28M38 26h6M20 26h6"/>', sofa: '<path class="evidence-d" d="M12 20V11c0-6 40-6 40 0v9Z"/><path class="evidence-d" d="M3 22c0-6 10-6 10 0v6h38v-6c0-6 10-6 10 0v15H3Z"/><path d="M32 8v20M9 37v5M55 37v5"/>', car: '<path class="evidence-a" d="M3 33V22l12-3 9-11h18l11 11 8 3v11Z"/><path class="evidence-w" d="m20 19 7-7h6v7ZM37 19v-7h4l7 7Z"/><circle class="evidence-k" cx="17" cy="34" r="6"/><circle class="evidence-k" cx="47" cy="34" r="6"/>', bag: '<path d="M22 15c0-15 20-15 20 0"/><path class="evidence-c" d="M10 14h44l4 28H6Z"/><path d="M8 24h48"/><circle class="evidence-l" cx="32" cy="24" r="3"/>',
    desk: '<path class="evidence-b" d="M4 12h56v6H4Z"/><path class="evidence-w" d="M36 18h20v18H36Z"/><path d="M8 18v24M56 36v6M36 27h20M44 22.500h4M44 31.500h4M36 36v6"/>', bed: '<path d="M4 6v36M60 24v18"/><path class="evidence-a" d="M4 24h56v11H4Z"/><path class="evidence-w" d="M8 24c0-9 16-9 16 0Z"/>', yard: '<path d="M2 42h60"/><path class="evidence-c" d="M8 40c-6-8 2-14 6-12 0-8 12-8 12 0 5-1 9 6 5 12Z"/><path class="evidence-b" d="M42 40V22l8-7 8 7v18Z"/><path d="M50 40V30"/>', hall: '<path class="evidence-w" d="M20 42V4h24v38Z"/><path d="M12 42h40"/><circle class="evidence-k" cx="39" cy="24" r="1.500"/><path class="evidence-b" d="M12 38h-8v4h10Z"/>'
  };
  const pic = (id, w, cls) => `<svg class="evidence-i ${cls || ''}" viewBox="0 0 24 24" width="${f1(w)}" height="${f1(w)}" aria-hidden="true">${G[id]}</svg>`;
  const at = (id, x, y, w, cls) => `<g class="evidence-i ${cls || ''}" transform="translate(${f1(x)} ${f1(y)}) scale(${Math.round(w / 24 * 1000) / 1000})">${G[id]}</g>`;
  const thing = (id, h) => `<svg class="evidence-i evidence-obj" viewBox="0 0 64 44" width="${f1(h * 64 / 44)}" height="${f1(h)}" aria-hidden="true">${OBJ[id]}</svg>`;
  const svg = (w, h, inner, cls) => `<svg class="${cls || ''}" viewBox="0 0 ${f1(w)} ${f1(h)}" width="${f1(w)}" height="${f1(h)}" aria-hidden="true">${inner}</svg>`;

  /* ---------- the stories: what the four are, what they may be, and how it is said ----------
     who: [id of a drawing (or a person), short name] of each source · even: that there are as many of each · are: "88 of 100 … are …" · types: the pieces, with their words */
  const HAIR = { Ada: { hair: 'bob', col: 0 }, Bo: { hair: 'bald', col: 1 }, Cem: { hair: 'curls', col: 2 }, Ida: { hair: 'long', col: 3 }, Oto: { hair: 'spikes', col: 2 } };
  const bare = w => w.replace(/^(the|an|a) /, '');
  const S = {
    radio: { obj: 'radio', one: 'radio', title: 'Of every ten songs on Radio …', who: { sun: ['sun', 'Sun'], moon: ['orb', 'Moon'], star: ['spark', 'Star'] }, even: (a, b) => b ? `There are as many radios on ${a} as on ${b}.` : 'As many radios on each of the three.', ask: w => `Four radios. Which one is most likely on Radio ${w}?`, are: w => `are on Radio ${w}`, by: w => `Radio ${w}`, does: 'plays', types: { guitar: ['guitar', 'guitars'], horn: ['trumpet', 'trumpets'], drum: ['drum', 'drums'] } },
    nest: { obj: 'nest', one: 'nest', more: 'Of every ten nests from the …', title: 'Of every ten feathers from the nest of …', who: { owl: ['owl', 'an owl'], crow: ['crow', 'a crow'], duck: ['duck', 'a duck'] }, even: (a, b) => b ? `There are as many ${bare(a)} nests as ${bare(b)} nests.` : 'As many nests of each of the three.', ask: w => `Four nests. Which one is most likely the nest of ${w}?`, are: w => `are the nest of ${w}`, by: w => w, does: 'loses', types: { white: ['white feather', 'white feathers'], stripe: ['striped feather', 'striped feathers'], dark: ['black feather', 'black feathers'] } },
    plate: { obj: 'plate', one: 'plate', title: 'Of every ten cookies by …', who: { Ada: ['Ada', 'Ada'], Bo: ['Bo', 'Bo'], Cem: ['Cem', 'Cem'] }, even: (a, b) => b ? `There are as many plates by ${a} as by ${b}.` : 'As many plates by each of the three.', ask: w => `Four plates of cookies. Which one is most likely by ${w}?`, are: w => `are by ${w}`, by: w => w, does: 'bakes', types: { star: ['star', 'stars'], heart: ['heart', 'hearts'], ring: ['ring', 'rings'], moon: ['moon', 'moons'] } },
    bus: { obj: 'bus', one: 'bus', more: 'Of every ten buses in the …', title: 'Of every ten people who come from …', who: { beach: ['beach', 'the beach'], plane: ['plane', 'the airport'], hill: ['hill', 'the hills'] }, even: (a, b) => b ? `As many from ${a} as from ${b}.` : 'As many buses from each of the three.', ask: w => `Four buses. Which one most likely comes from ${w}?`, are: w => `come from ${w}`, by: w => 'People from ' + w, does: 'carry', types: { case: ['suitcase', 'suitcases'], ball: ['ball', 'balls'], shade: ['umbrella', 'umbrellas'], pack: ['backpack', 'backpacks'] } },
    station: { obj: 'station', one: 'station', dot: 'dry outside', title: 'Of every ten people who come in, with …', who: { sun: ['sun', 'no rain'], rain: ['rain', 'rain'] }, even: () => 'There are as many days with rain as without.', ask: () => 'Four stations under the ground. Where is it most likely dry outside?', are: () => 'have dry weather', by: w => w, types: { dry: ['dry grown-up', 'dry grown-ups'], kid: ['dry child', 'dry children'], wet: ['wet grown-up', 'wet grown-ups'], soaked: ['wet child', 'wet children'] } },
    wheel: { obj: 'wheel', one: 'wheel', dot: 'a lucky one', title: 'Of every ten turns of a … wheel', who: { luck: ['luck', 'lucky'], plain: ['plain', 'plain'] }, even: () => 'There are as many lucky wheels as plain ones.', ask: () => 'Four wheels. Which one is most likely a lucky one?', are: () => 'are lucky ones', by: w => `A ${w} wheel`, does: 'wins', types: { win: ['win', 'wins'], miss: ['miss', 'misses'] } },
    crate: { obj: 'crate', one: 'crate', dot: 'a good crate', title: 'Of every ten apples from a … crate', who: { good: ['crate', 'good'], bad: ['rotten', 'bad'] }, even: () => 'There are as many good crates as bad ones.', ask: () => 'Four big crates of apples. Which one is most likely a good crate?', are: () => 'are good crates', by: w => `A ${w} crate`, does: 'holds', types: { good: ['good apple', 'good apples'], bad: ['bad apple', 'bad apples'] } },
    trip: { obj: 'trip', one: 'trip', dot: 'in the small town', who: { town: ['town', 'small town'], city: ['city', 'big town'] }, ask: () => 'Four trips by taxi. Which one was most likely in the small town?', are: () => 'were in the small town', by: w => 'The ' + w },
    rumour: { obj: 'rumour', one: 'rumour', dot: 'true', who: { true: ['fresh', 'true'], not: ['plain', 'not true'] }, ask: () => 'Four rumours. Which one is most likely true?', are: () => 'are true', by: w => w },
    look: { one: 'place', dot: 'it was there', ask: d => `The ${d.what || 'key'} is in one of four places. Where is it most likely now?`, are: () => 'have it there' },
    string: { obj: 'string', one: 'string', title: 'A bead and the one after it, ten times:', who: { Ida: ['Ida', 'Ida'], Oto: ['Oto', 'Oto'] }, even: (a, b) => `There are as many strings by ${a} as by ${b}.`, ask: w => `Four strings of beads. Which one is most likely by ${w}?`, are: w => `are by ${w}`, by: w => w },
    box: { obj: 'box', one: 'lunch box', title: 'Ten things in the lunch box of …', who: { Ada: ['Ada', 'Ada'], Bo: ['Bo', 'Bo'], Cem: ['Cem', 'Cem'] }, even: (a, b) => `Taken without looking. As many ${a}’s as ${b}’s.`, ask: w => `Four lunch boxes, partly eaten. You see what’s gone. Which is most likely ${w}’s?`, are: w => `are ${w}’s`, by: w => w, does: 'has', types: { nut: ['nut', 'nuts'], grape: ['grape', 'grapes'], egg: ['egg', 'eggs'] } },
    train: { obj: 'train', one: 'train', dot: 'says yes', ask: () => 'You ask any passenger: is your coach full? Where is “yes” most likely?', are: () => 'say yes' },
    road: { obj: 'road', one: 'road', dot: 'open all the way', ask: () => 'Four roads with bridges. Which one is most likely open all the way?', are: () => 'open all the way' }
  };
  const PLACE = { coat: 'the coat', sofa: 'the sofa', car: 'the car', bag: 'the bag', desk: 'the desk', bed: 'the bed', yard: 'the yard', hall: 'the hall' };
  const START = { morning: ['sun', 'in the morning', 'morning'], evening: ['orb', 'in the evening', 'evening'], wood: ['wood', 'in the wood', 'wood'], pond: ['pond', 'by the pond', 'pond'] };
  const sk = d => S[d.skin], who = (d, k) => sk(d).who[d.who[k]], name = (d, k) => who(d, k)[1], types = d => d.types.map(t => [t, ...sk(d).types[t]]);
  const face = (id, w) => HAIR[id] ? `<span class="evidence-head" style="width:${f1(w)}px;height:${f1(w)}px">${TR.truth.person({ hair: HAIR[id].hair, col: HAIR[id].col, has: [] }, null, true)}</span>` : pic(id, w);
  const many = (n, t) => `${num(n)} ${n === 1 ? t[1] : t[2]}`;

  /* ---------- sizes: all of it hangs on the box ---------- */
  let last = null;      // run() and tell() get no box: they draw as big as the plate did
  const mixed = d => d.c === 'mix' && !d.big || d.c === 'gone', sold = d => d.c === 'mix' && d.four.some(x => x.pick), top = l => Math.max(...l);
  /** How many lines each type of piece needs if `per` stand side by side: the same for all four, so that one can look along. */
  const lines = (d, per) => d.types.map((_, t) => Math.max(1, ...d.four.map(x => Math.ceil(x.n[t] / per))));
  /** The room the clues need with `per` pieces side by side: { ts: size of a piece, hand: height } */
  function room(d, inner, cap, per) {
    if (sold(d)) { const ts = Math.min(cap, (inner - 17) / per), l = [top(d.four.map(x => Math.ceil(sum(x.pick) / per))), Math.max(1, top(d.four.map(x => Math.ceil(sum(x.n) / per))))]; return { ts, l, hand: l.map(n => Math.max(17, n * (ts + 1))).reduce((a, b) => a + b) + 9 }; }
    const ts = Math.min(cap, inner / per), l = lines(d, per); return { ts, l, hand: sum(l) * (ts + 1) + (l.length - 1) * 3 + (d.starts ? 21 : 0) };
  }
  function plan(d, box) {
    const wide = !!box.wide, W = Math.floor(Math.min(box.w, 560)), gap = W > 420 ? 12 : wide ? 4 : 6, cw = Math.floor((W - 3 * gap) / 4), roomy = box.h > 420, inner = cw - (wide ? 7 : 10), L = { wide, W, gap, cw, inner, roomy, per: 4, l: [] };
    L.lh = roomy ? Math.min(30, 20 + box.h / 60) : d.starts ? 19 : 22; L.key = wide ? 0 : keyHeight(d, L); const capH = wide ? 0 : 19, air = roomy ? 26 : wide ? 0 : 10, pad = 10, foot = 19, rest = box.h - L.key - capH - air - pad - foot - 6, low = wide ? 18 : 20, fits = h => h + low + 54 <= rest;
    if (mixed(d)) { const cap = roomy ? 25 : 21, tries = [3, 4, 5].map(per => Object.assign({ per }, room(d, inner, cap, per))).sort((a, b) => b.ts - a.ts); Object.assign(L, tries.find(x => fits(x.hand)) || tries.sort((a, b) => a.hand - b.hand)[0]); }
    else if (d.big) { L.pp = Math.min(roomy ? 9 : 7, inner / 10); L.hand = 10 * L.pp + 18; L.ts = L.pp * 2.2; }
    else if (d.c === 'look') { const n = top(d.four.map(x => x.n)); for (const per of [3, 4]) { L.per = per; L.ts = Math.min(roomy ? 24 : 19, inner / per); L.l = [Math.ceil(n / per), 1]; L.hand = (L.l[0] + 1) * (L.ts + 2) + 5; if (fits(L.hand)) break; } }
    else if (d.c === 'again') { const n = top(d.four.map(x => x.t.length)); for (const per of [3, 4]) { L.per = per; L.ts = Math.min(roomy ? 26 : 21, inner / per); L.hand = Math.ceil(n / per) * (L.ts + 2); if (fits(L.hand)) break; } }
    else if (d.c === 'say') { const n = Math.max(3, ...d.four.map(x => x.s.length)), v = top(d.four.map(x => top(x.s.map(s => s[1])))); L.ts = Math.min(roomy ? 24 : 19, inner / n, Math.max(11, (rest - low - 54) / (1.25 * v + 1))); L.hand = v * L.ts * 1.25 + L.ts + 2; }
    else if (d.c === 'next') { const n = top(d.four.map(x => x.t.length)); L.ts = Math.floor(Math.min(roomy ? 19 : 14, Math.max(9.5, (rest - low - 56) / n)) * 10) / 10; L.hand = n * L.ts + 2; }
    else if (d.c === 'road') { L.five = wide ? 1.4 : 6; L.ts = Math.min(9, (inner - 1 - L.five) / 10); L.hand = top(d.four.map(x => x.v.length)) * (L.ts + 6.5); }
    else for (L.ts of [9.5, 9, 8.4, 7.8, 7.2, 6.4, 5.8]) { L.per = Math.max(2, Math.floor((inner + 3) / (2 * L.ts + 9))); L.hand = Math.ceil(top(d.four.map(x => x.v.length)) / L.per) * (Math.ceil(d.top / 2) * L.ts + 8); if (fits(L.hand)) break; }      // the dots are at least 4.6 across, and never more than two times three of them
    L.ts = Math.floor(L.ts * 10) / 10; L.hand = Math.ceil(L.hand); const free = rest - L.hand;
    L.fp = Math.floor(TR.clamp(Math.min((cw - 2) / 10, (free - (roomy ? 40 : low)) / 10), 5.2, 12.5) * 10) / 10; L.obj = Math.floor(TR.clamp(free - L.fp * 10, low, roomy ? 62 : 34)); L.cell = L.obj + L.hand + pad; L.H = Math.ceil(L.key + air + L.cell + 6 + L.fp * 10 + foot + capH); return L;
  }
  function keyHeight(d, L) {
    const h = L.lh + 2; if (d.c === 'mix' || d.c === 'gone') return Math.round(9 + 19 + d.src.length * h + (d.starts ? d.starts.length * h + 18 : 18) + (sold(d) ? 22 : 0));
    return Math.round(9 + (d.c === 'again' ? 2 * h + 34 : d.c === 'say' ? (d.near ? 3 : 2) * h + 18 : d.c === 'look' ? h + 36 : d.c === 'next' ? 19 + 2 * h + 18 : 2 * h));
  }

  /* ---------- what the sources are like ---------- */
  const even = d => sk(d).even(name(d, 0), d.src.length < 3 ? name(d, 1) : null);
  const label = (d, k, h) => { const w = who(d, k); return `<span class="evidence-name">${face(w[0], h)}<b>${bare(w[1])}</b></span>`; }, plain = (icon, text, cls) => `<div class="evidence-src evidence-fact${cls ? ' ' + cls : ''}">${icon}<span class="evidence-says">${text}</span></div>`;
  /** Ten pieces of each source. The same type stands in the same columns, so that the eye can compare. */
  function legend(it, L, width, tell) {
    const d = D(it), W = width - 20, nameW = W * (d.c === 'again' ? 0.35 : 0.27), out = [], line = (l, r, cls) => out.push(`<div class="evidence-src ${cls || ''}" style="height:${f1(L.lh)}px;grid-template-columns:${f1(nameW)}px minmax(0,1fr)">${l}${r}</div>`), i0 = L.lh - 3;
    if (d.c === 'mix' || d.c === 'gone') {
      const most = d.types.map((_, t) => top(d.src.map(m => m[t]))), g = 7, free = W - nameW - 6, s = Math.min(L.lh - 2, (free - g * (most.length - 1)) / sum(most)), x0 = t => sum(most.slice(0, t)) * s + t * g, w = x0(most.length - 1) + most[most.length - 1] * s, mark = tell ? t => d.mark ? 'evidence-' + d.mark[t] : '' : () => '';
      out.push(`<p class="evidence-title">${sk(d).title}</p>`);
      d.src.forEach((m, k) => line(label(d, k, i0), svg(w, s, m.map((n, t) => seq(n).map(i => at(d.types[t], x0(t) + i * s, 0, s, mark(t))).join('')).join(''))));
      if (d.starts) out.push(`<p class="evidence-title">${sk(d).more}</p>`);
      if (d.starts) d.starts.forEach((a, i) => { const st = START[d.at[i]], q = Math.min(L.lh - (L.wide ? 2 : 5), free / 10); line(`<span class="evidence-name">${pic(st[0], L.lh - 5)}<b>${st[2]}</b></span>`, `<span class="evidence-ten">${seq(10).map(j => { const k = j < a[0] ? 0 : 1; return `<i class="${k ? '' : 'evidence-of'}" style="width:${f1(q)}px;height:${f1(q)}px">${face(who(d, k)[0], q)}</i>`; }).join('')}</span>`, 'evidence-begin'); });
      else out.push(`<p class="evidence-start">${even(d)}</p>`);
      if (sold(d)) out.push(`<p class="evidence-note">${pic('eye', 19)}<span>the seller picked</span>${pic('shut', 19)}<span>without looking</span></p>`);
    } else if (d.c === 'again') { d.src.forEach((n, k) => { const s = Math.min(24, (W - nameW - 6) / 12); line(label(d, k, i0), svg(n * s, s * 0.9, seq(n).map(i => cab(i * s, -s * 0.12, s - 1.5, null)).join(''))); }); out.push(`<p class="evidence-start evidence-two">You take whichever taxi comes. There were as many trips in the one as in the other.</p>`); }
    else if (d.c === 'say') {
      if (d.near) out.push(plain(pic('near', i0), `saw it from near: right ${d.near[0]} times in ${d.near[1]}`));
      out.push(plain(pic(d.near ? 'far' : 'eye', i0), `${d.near ? 'saw it from far' : 'was there'}: right ${d.far[0]} times in ${d.far[1]}`), plain(svg(i0, i0, `<path class="evidence-rope" d="M${f1(i0 / 2)} 1V${f1(i0 - 2)}m-4-5 4 5 4-5"/>`), 'only has it from the one above'), '<p class="evidence-start">Half of all rumours are true.</p>');
    } else if (d.c === 'look') out.push(plain(pic(d.what, i0), 'it was there once before'), `<div class="evidence-src evidence-fact evidence-tall">${pic('eye', i0)}<span class="evidence-says">looked today, saw nothing. A quick look misses it ${d.miss === 2 ? 'half of the time' : 'one time in ' + num(d.miss)}.</span></div>`);
    else if (d.c === 'next') {
      out.push(`<p class="evidence-title">${sk(d).title}</p>`); const s = Math.min(26, (W - nameW - 16) / 10), X = i => i * s + (i > 4 ? 9 : 0);
      d.src.forEach((n, k) => line(label(d, k, i0), svg(s * 10 + 9, 16, seq(10).map(i => `<g transform="translate(${f1(X(i))} 0)"><circle class="evidence-bead evidence-${i % 2 ? 'w' : 'k'}" cx="6" cy="8" r="4.800"/><circle class="evidence-bead evidence-${i < n === !(i % 2) ? 'k' : 'w'}" cx="15.200" cy="8" r="4.800"/></g>`).join('')))); out.push(`<p class="evidence-start">${even(d)}</p>`);
    } else if (d.c === 'road') out.push(plain(svg(52, 16, deck(7, 0, 1, 4.7, 4)), 'open on seven days in ten', 'evidence-broad'), plain(svg(26, 20, `<path class="evidence-rope" d="M13 1v16m-5-6 5 6 5-6"/>`), 'you need every bridge on your road', 'evidence-broad'));
    else out.push(plain(coach(d.top, 4.8, d.top), `a full coach has ${num(d.full)} people`), plain(coach(3, 4.8, d.top), 'here seats are free'));
    return `<div class="evidence-key"${L.wide ? '' : ` style="width:${f1(width)}px;height:${L.key}px"`}>${out.join('')}</div>`;
  }
  const SIGNS = ['star', 'moon', 'heart', 'drop', 'bolt', 'leaf', 'cross', 'note'], SIGN = { star: 'm12 4 2.300 5 5.500.6-4 3.700 1.100 5.500L12 16l-4.900 2.800 1.100-5.500-4-3.700 5.500-.6Z', moon: 'M14 4.500a7.500 7.500 0 1 0 5 10.500 8 8 0 0 1-5-10.500Z', heart: 'M12 19C3 13 4.500 5.500 8.700 5.500c1.700 0 2.800 1 3.300 2.400.5-1.400 1.600-2.400 3.300-2.400C19.500 5.500 21 13 12 19Z', drop: 'M12 3.500c4 5.500 6 8 6 10.500a6 6 0 0 1-12 0c0-2.500 2-5 6-10.500Z', bolt: 'M14 3 6 13h5l-1.500 8L18 10.500h-5Z', leaf: 'M5 19C4 9 10 4.500 19.500 4.500 20 14 14.500 19.500 5 19Z', cross: 'M9.500 4h5v5.500H20v5h-5.500V20h-5v-5.500H4v-5h5.500Z', note: 'M9 17V5l10-2v12a3 2.500 0 1 1-2.500-2.500V7L11.500 8v9.500A3 2.500 0 1 1 9 17Z' };
  /** A taxi seen from the front; the sign on its roof tells it from the others. */
  const cab = (x, y, w, sign, cls) => sign === null ? `<g class="evidence-i" transform="translate(${f1(x)} ${f1(y)}) scale(${Math.round(w / 24 * 1000) / 1000})"><path class="evidence-l" d="M3 17v-6l3-6h12l3 6v6Z"/><path class="evidence-w" d="M6.500 10.500 8 7h8l1.500 3.500Z"/><path class="evidence-k" d="M4 17h4v2.500H4ZM16 17h4v2.500h-4Z"/></g>`
    : `<g class="evidence-i ${cls || ''}" transform="translate(${f1(x)} ${f1(y)}) scale(${Math.round(w / 24 * 1000) / 1000})"><rect class="evidence-l" x="1.500" y="1.500" width="21" height="21" rx="5"/><path class="evidence-k" stroke="none" d="${SIGN[SIGNS[sign]]}" transform="translate(1.200 1.200) scale(.9)"/></g>`;
  /** A bridge: two times five days, a dark dot for each on which it is open, a short stroke for each on which it isn't. */
  const deck = (n, x, y, p, five) => { const X = i => x + (i + 0.5) * p + (i > 4 ? five : 0), w = 10 * p + five; return seq(10).map(i => i < n ? `<circle class="evidence-day evidence-k" cx="${f1(X(i))}" cy="${f1(y + p / 2)}" r="${f1(p * 0.44)}"/>` : `<path class="evidence-shut" d="M${f1(X(i) - p * 0.26)} ${f1(y + p / 2)}h${f1(p * 0.52)}"/>`).join('') + `<path class="evidence-deck" d="M${f1(x)} ${f1(y + p + 1.8)}h${f1(w)}m${f1(-0.85 * w)} 0v2.500m${f1(0.7 * w)}-2.500v2.500"/>`; };
  /** A coach from above, a dot for everybody in it. */
  const coach = (n, s, seats, cls) => { const h = Math.ceil(seats / 2) * s + 5, w = 2 * s + 6; return svg(w, h, `<rect class="evidence-coach${n >= seats ? ' evidence-packed' : ''}" x="1" y="1" width="${f1(w - 2)}" height="${f1(h - 2)}" rx="3"/>` + seq(n).map(i => `<circle class="evidence-k" cx="${f1(3 + s * (i % 2 + 0.5))}" cy="${f1(2.500 + s * (Math.floor(i / 2) + 0.5))}" r="${f1(s * 0.42)}"/>`).join(''), cls); };

  /* ---------- the clues of one of the four ---------- */
  /** What a piece looks like while it is explained: d.mark names a class for each type ('key' it decides, 'off' it says nothing), d.cancel two types that cancel out, d.extra a type and how many of it the other box had. */
  function shade(d, x, t, i) { if (d.cancel && d.cancel.includes(t)) return i < Math.min(x.n[d.cancel[0]], x.n[d.cancel[1]]) ? 'evidence-off' : ''; if (d.extra && d.extra[0] === t) return i >= d.extra[1] ? 'evidence-key-t' : ''; return d.mark && d.mark[t] ? d.mark[t] === 'key' ? 'evidence-key-t' : 'evidence-' + d.mark[t] : ''; }
  function hand(it, i, L, tell) {
    const d = D(it), x = d.four[i], W = L.inner, s = L.ts, per = L.per, ring = (cls, cx, cy) => cls === 'evidence-key-t' ? `<circle class="evidence-ring" cx="${f1(cx)}" cy="${f1(cy)}" r="${f1(s * 0.56)}"/>` : '';
    /** pieces in lines of `per`, in the middle; [id, class] */
    const block = (l, y, h) => { const rows = Math.ceil(l.length / per), y0 = y + (h - rows * (s + 1)) / 2; return l.map((g, j) => { const r = Math.floor(j / per), n = Math.min(per, l.length - r * per), X = (W - n * s) / 2 + (j % per) * s, Y = y0 + r * (s + 1); return at(g[0], X, Y, s, g[1]) + ring(g[1], X + s / 2, Y + s / 2); }).join(''); };
    if (d.big) {
      const [a, b] = x.n, all = a + b, p = L.pp, text = `<text class="evidence-of-n" x="${f1(W / 2)}" y="${f1(10 * p + 14)}" text-anchor="middle">${a} of ${all}</text>`;
      if (all < 13) { const n = all > 8 ? 4 : all > 4 ? 3 : 2, q = Math.min(W / n, 3 * p, 26), h = Math.ceil(all / n) * q; return svg(W, L.hand, seq(all).map(j => { const r = Math.floor(j / n), m = Math.min(n, all - r * n); return at(j < a ? 'win' : 'miss', (W - m * q) / 2 + (j % n) * q, (10 * p - h) / 2 + r * q, q); }).join('') + text); }
      const l = TR.rng('field' + it.seed + i).shuffle(seq(all).map(j => j < a)), dots = q => l.map((v, j) => v === q ? `M${f1((W - 10 * p) / 2 + (j % 10 + 0.5) * p)} ${f1((Math.floor(j / 10) + 0.5) * p)}h0` : '').join('');
      return svg(W, L.hand, `<path class="evidence-dots" stroke-width="${f1(p * 0.74)}" d="${dots(true)}"/><path class="evidence-dots evidence-hole" stroke-width="${f1(p * 0.3)}" d="${dots(false)}"/>` + text);
    }
    if (sold(d)) {      // two groups: chosen by somebody who looked, and taken blindly
      const h = L.l.map(n => Math.max(17, n * (s + 1))), group = (n, y, h, eye) => { const l = n.flatMap((c, t) => Array(c).fill(d.types[t])), rows = Math.ceil(l.length / per); return at(eye, 0, y + h / 2 - 8, 15) + (l.length ? l.map((id, j) => at(id, 17 + (j % per) * s, y + (h - rows * (s + 1)) / 2 + Math.floor(j / per) * (s + 1), s, eye === 'eye' && tell ? 'evidence-off' : '')).join('') : `<path class="evidence-nil" d="M24 ${f1(y + h / 2)}h14"/>`); };
      return svg(W, L.hand, group(x.pick, 0, h[0], x.blind ? 'shut' : 'eye') + `<path class="evidence-fold" d="M0 ${f1(h[0] + 4)}h${W}"/>` + group(x.n, h[0] + 8, h[1], 'shut'));
    }
    if (mixed(d)) { let y = 0; return svg(W, L.hand, x.n.map((c, t) => { const h = L.l[t] * (s + 1), o = block(seq(c).map(j => [d.types[t], tell ? shade(d, x, t, j) : '']), y, h); y += h + 3; return o; }).join('') + (d.starts ? at(START[d.at[x.at]][0], W / 2 - 9, L.hand - 19, 18) : '')); }
    if (d.c === 'look') { let v = x.n; for (let j = 0; j < x.l; j++) v /= d.miss; const h = L.l[0] * (s + 2); return svg(W, L.hand, block(seq(x.n).map(j => [d.what, tell && j >= Math.floor(v) ? j < v ? 'evidence-dim' : 'evidence-off' : '']), 0, h) + `<path class="evidence-fold" d="M0 ${f1(h + 2)}h${W}"/>` + (x.l ? block(seq(x.l).map(() => ['eye', '']), h + 4, s + 1) : `<path class="evidence-nil" d="M${f1(W / 2 - 7)} ${f1(h + 5 + s / 2)}h14"/>`)); }
    if (d.c === 'again') { const seen = new Set(); return svg(W, L.hand, x.t.map((v, j) => { const old = seen.has(v); seen.add(v); return cab((W - per * s) / 2 + (j % per) * s + 1, Math.floor(j / per) * (s + 2), s - 2, v, tell && !old ? 'evidence-off' : ''); }).join('')); }
    if (d.c === 'say') {
      const n = x.s.length, sx = j => (W - n * s) / 2 + j * s, r = s * 0.4, dy = s * 1.25;
      return svg(W, L.hand, x.s.map(([yes, len, near], j) => at(d.near ? near ? 'near' : 'far' : 'eye', sx(j) + s * 0.04, 0, s * 0.92) + seq(len).map(k => { const cx = sx(j) + s / 2, cy = s + 1 + k * dy + s / 2; return (k ? `<path class="evidence-rope" d="M${f1(cx)} ${f1(cy - dy + r)}V${f1(cy - r)}"/>` : '') + `<g class="${tell && k ? 'evidence-off' : ''}"><circle class="evidence-voice${yes ? ' evidence-yes' : ''}" cx="${f1(cx)}" cy="${f1(cy)}" r="${f1(r)}"/><path class="evidence-mark${yes ? ' evidence-yes' : ''}" d="${yes ? `M${f1(cx - r * 0.5)} ${f1(cy + r * 0.05)}l${f1(r * 0.36)} ${f1(r * 0.4)} ${f1(r * 0.66)}-${f1(r * 0.85)}` : `M${f1(cx - r * 0.4)} ${f1(cy - r * 0.4)}l${f1(r * 0.8)} ${f1(r * 0.8)}m0-${f1(r * 0.8)}l-${f1(r * 0.8)} ${f1(r * 0.8)}`}"/></g>`; }).join('')).join(''));
    }
    if (d.c === 'next') { const y = j => (j + 0.5) * s + 1; return svg(W, L.hand, `<path class="evidence-rope" d="M${f1(W / 2)} ${f1(y(0))}V${f1(y(x.t.length - 1))}"/>` + x.t.map((v, j) => `<circle class="evidence-bead evidence-${v ? 'k' : 'w'}" cx="${f1(W / 2)}" cy="${f1(y(j))}" r="${f1(s * 0.42)}"/>` + (tell && j && (v === x.t[j - 1]) === d.src[0] > 5 ? `<path class="evidence-link" d="M${f1(W / 2 + s * 0.85)} ${f1(y(j) - s * 0.86)}v${f1(s * 0.72)}"/>` : '')).join('')); }
    if (d.c === 'road') return svg(W, L.hand, x.v.map((v, j) => deck(v, (W - 10 * s - L.five) / 2, j * (s + 6.5) + 0.5, s, L.five)).join(''));
    return `<span class="evidence-coaches" style="height:${L.hand}px">${x.v.map(v => coach(v, L.ts, d.top, tell && v < d.full ? 'evidence-off' : '')).join('')}</span>`;
  }

  /* ---------- the hundreds ---------- */
  /** The peg board after k of 20 steps. Full ones grow from the ground, the others come down from the top. */
  function field(it, i, k, L) {
    const d = D(it), n = counts(d)[i], p = L.fp, A = 10, B = 10, per = 100 / F, own = d.c !== 'look';
    const list = own ? TR.rng('hundred' + it.seed + '.' + i).shuffle(seq(100).map(j => j < n)) : TR.rng('hundred' + it.seed).shuffle(d.four.flatMap((_, q) => Array(counts(d)[q]).fill(q))).map(q => q === i);
    const got = list.slice(0, k * per).filter(Boolean).length, rest = own ? k * per - got : 0, xy = j => `M${f1((j % A + 0.5) * p + 1)} ${f1((B - Math.floor(j / A) - 0.5) * p + 1)}h0`;
    const full = seq(got).map(xy).join(''), other = seq(rest).map(j => xy(99 - j)).join(''), peg = seq(100 - got - rest).map(j => xy(got + j)).join('');
    return svg(A * p + 2, B * p + 2, `<path class="evidence-dots evidence-peg" stroke-width="${f1(p * 0.2)}" d="${peg}"/><path class="evidence-dots evidence-hole" stroke-width="${f1(p * 0.34)}" d="${other}"/><path class="evidence-dots evidence-full" stroke-width="${f1(p * 0.84)}" d="${full}"/>`) + `<b class="num">${k ? got : ''}</b>`;
  }
  const SIGNED = { ok: '<svg class="evidence-tick" viewBox="0 0 24 24" aria-hidden="true"><path d="m5 13 5 5L19 7"/></svg>', no: '<svg class="evidence-tick evidence-cross" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7l10 10M17 7 7 17"/></svg>' };
  const judged = (it, i, pick, L) => field(it, i, F, L).replace('</b>', '</b>' + (i === best(D(it)) ? SIGNED.ok : i === pick ? SIGNED.no : ''));

  /* ---------- the plate ---------- */
  const title = (d, i) => d.c === 'look' ? PLACE[d.four[i].id].replace('the ', '') : '';
  /** One of the four in words, for screen readers: what lies there, never what it means. */
  function says(d, i) {
    const x = d.four[i], T = d.types ? types(d) : [], l = n => n.map((c, t) => c ? many(c, T[t]) : '').filter(Boolean).join(', ') || 'nothing';
    if (d.big) return `${x.n[0]} wins in ${x.n[0] + x.n[1]} turns`; if (d.c === 'look') return `${PLACE[x.id]}: found there ${x.n === 1 ? 'once' : num(x.n) + ' times'} before, ${num(x.l)} ${x.l === 1 ? 'look' : 'looks'} today`; if (d.c === 'again') return 'taxis with these signs: ' + x.t.map(v => SIGNS[v]).join(', '); if (d.c === 'next') return 'beads: ' + x.t.map(v => v ? 'dark' : 'light').join(', '); if (d.c === 'crowd') return 'people in the coaches: ' + x.v.join(', ');
    if (d.c === 'road') return x.v.length < 2 ? `a bridge that is open on ${num(x.v[0])} days in ten` : `${num(x.v.length)} bridges, open on ${x.v.map(num).join(', ').replace(/, (\w+)$/, ' and $1')} days in ten`;
    if (d.c === 'say') return x.s.map(([yes, len, near]) => `one who saw it${d.near ? near ? ' from near' : ' from far' : ''} says ${yes ? 'yes' : 'no'}${len > 1 ? `, ${num(len - 1)} more ${len === 2 ? 'has' : 'have'} it from there` : ''}`).join('; ');
    return (x.pick ? `${x.blind ? 'the seller, without looking' : 'picked by the seller'}: ${l(x.pick)}; taken without looking: ` : '') + l(x.n) + (d.starts ? `, ${START[d.at[x.at]][1]}` : '');
  }
  const card = (it, i, w, L) => { const d = D(it); return `<button class="evidence-one${w.pick === i ? ' evidence-mine' : ''}" data-do="c${i}" aria-pressed="${w.pick === i}" aria-label="Number ${i + 1}: ${TR.esc(says(d, i))}" style="height:${f1(L.cell)}px"><i class="evidence-no">${i + 1}</i><span class="evidence-top" style="height:${L.obj}px">${thing(sk(d).obj || d.four[i].id, Math.min(L.obj - (L.obj < 30 ? 3 : 6), (L.cw - (L.obj < 30 || L.wide ? 30 : 8)) * 44 / 64))}</span><span class="evidence-hand" data-at="h${i}">${hand(it, i, L, w.tell)}</span></button>`; };
  function plate(it, w, box) {
    const d = D(it), L = plan(d, box); last = L;
    const cell = i => `<div class="evidence-cell${w.open && i === best(d) ? ' evidence-won' : ''}" data-at="c${i}">${card(it, i, w, L)}<div class="evidence-field" data-at="f${i}" style="height:${f1(L.fp * 10 + 21)}px">${w.open ? judged(it, i, w.pick, L) : field(it, i, 0, L)}</div></div>`;
    return `<div class="evidence${L.wide ? ' evidence-wide' : ''}${L.roomy ? ' evidence-roomy' : ''}${L.obj < 30 || L.wide ? ' evidence-low' : ''}" style="width:${L.W}px;height:${L.H}px">${L.wide ? '' : `<div data-at="key">${legend(it, L, L.W, w.tell)}</div>`}<div class="evidence-four" style="grid-template-columns:repeat(4,${L.cw}px);gap:${L.gap}px">${FOUR.map(cell).join('')}</div>${L.wide ? '' : `<p class="evidence-cap" data-at="cap">${w.open ? caption(d) : d.c === 'look' ? 'a hundred days like this' : d.c === 'road' ? 'a hundred days on each one' : 'a hundred like each one'}</p>`}</div>`;
  }
  const caption = d => `<b class="evidence-said">${d.c === 'look' ? 'One hundred days, for all four.' : d.c === 'road' ? 'A hundred days on each one.' : 'A hundred like each one.'} <i class="evidence-dot"></i> ${sk(d).dot || sk(d).are(name(d, 0)).replace(/^(are|come) (the nest of )?/, '')}</b>`;
  /** The four keys. On a phone held sideways what the kinds are like stands here too. */
  const keys = pick => `<div class="evidence-keys">${FOUR.map(i => `<button class="key${pick === i ? ' on' : ''}" data-do="c${i}" aria-pressed="${pick === i}" aria-label="Number ${i + 1}">${i + 1}</button>`).join('')}</div>`;
  function tools(it, w, box) {
    const d = D(it), low = `<div class="evidence-foot" data-at="keys">${keys(w.pick)}</div>`; if (!box || !box.wide) return low; const n = d.src && (d.c === 'mix' || d.c === 'gone') ? d.src.length : 2, more = TR.clamp(((box.h || 148) - 148) / (n + (d.starts ? d.starts.length : 0)), 0, 7);      // whatever a window has over 300 px goes into the lines
    return `<div class="evidence-side${d.starts ? ' evidence-tight' : ''}">${legend(it, { wide: true, lh: (d.starts ? 14.5 : n > 2 ? 17.5 : sold(d) ? 16.5 : 21) + more }, 330, false)}${low}</div>`;
  }

  /* ---------- the run: a hundred of each are opened ---------- */
  function race(it, pick) {
    const L = last || plan(D(it), { w: 366, h: 538 }), out = [{ at: 'cap', show: caption(D(it)), ok: true, t: 0 }, { at: 'keys', show: `<p class="evidence-now">${D(it).c === 'look' ? 'Now a hundred days like this one go by.' : D(it).c === 'road' ? 'Now a hundred days go by on each road.' : 'Now a hundred like each of them are opened.'}</p>`, ok: true, t: 0 }];
    for (let k = 1; k <= F; k++) for (const i of FOUR) out.push({ at: 'f' + i, show: k === F ? judged(it, i, pick, L) : field(it, i, k, L), ok: true, t: k });
    return out.concat({ at: 'keys', show: keys(pick), ok: true, t: 'z' });
  }
  const isBest = (it, a) => a === best(D(it));
  let mine = { recipe: null, pick: null };      // tell() gets no answer: run() keeps it
  function run(it, a) {
    const d = D(it), b = best(d), n = counts(d), right = a === b, steps = race(it, a), of = sk(d).are(d.who ? name(d, 0) : ''); mine = { recipe: it.recipe, pick: a };
    steps.push({ at: 'c' + (right ? b : a), ok: right, t: 'z' });
    const said = d.c === 'look' ? right ? `It was in ${PLACE[d.four[b].id]} on ${n[b]} of 100 days.` : `${cap(PLACE[d.four[a].id])}: ${n[a]} of 100 days. ${cap(PLACE[d.four[b].id])}: ${n[b]}.` : right ? d.c === 'road' ? `Number ${b + 1} is ${of} on ${n[b]} of 100 days.` : `${n[b]} of 100 like number ${b + 1} ${of}.` : `Number ${a + 1}: ${n[a]} of 100. Number ${b + 1}: ${n[b]}.`;
    return { end: right ? 'right' : 'breaks', say: said, steps, work: { pick: a, open: true } };
  }
  function tell(it, had) {
    const d = D(it), b = best(d), L = last || plan(d, { w: 366, h: 538 }), pick = had && had.pick >= 0 && had.pick !== null ? had.pick : mine.recipe === it.recipe ? mine.pick : b, w = { pick, open: true, tell: true };
    return { say: d.whys && d.whys[pick] || d.why, steps: (L.wide ? [] : [{ at: 'key', show: legend(it, L, L.W, true), ok: true, t: 0 }]).concat(FOUR.map(i => ({ at: 'h' + i, show: hand(it, i, L, true), ok: true, t: 0 })), { at: 'c' + b, ok: true, t: 1 }), work: w };
  }

  function words(it, w) {
    const d = D(it), T = d.types ? types(d) : [], src = d.c === 'mix' || d.c === 'gone' ? d.src.map((m, k) => `${sk(d).title.replace(/^Of every ten /, 'Ten of all the ').replace('…', name(d, k))}: ${m.map((n, t) => n ? many(n, T[t]) : '').filter(Boolean).join(', ')}.`).join(' ') + (d.starts ? ' ' + d.starts.map((a, i) => `${cap(START[d.at[i]][1])} ${num(a[0])} of ten ${a[0] === 1 ? sk(d).are(name(d, 0)).replace(/^are /, 'is ').replace(/^come /, 'comes ') : sk(d).are(name(d, 0))}.`).join(' ') : d.c === 'gone' ? ` The things were taken out without looking, and none was put back. There are as many boxes of ${name(d, 0)} as of ${name(d, 1)}.` : ' ' + even(d))
      : d.c === 'again' ? `The small town has ${num(d.src[0])} taxis, the big one ${num(d.src[1])}. There were as many trips in the one as in the other.` : d.c === 'say' ? `Who saw it${d.near ? ` from near is right ${d.near.join(' times in ')}, from far` : ' is'} ${d.near ? '' : 'right '}${d.far.join(' times in ')}. The others only heard it. Half of all rumours are true.` : d.c === 'look' ? `If it is there, a quick look misses it one time in ${num(d.miss)}.` : d.c === 'next' ? d.src.map((n, k) => `${name(d, k)} takes the same kind of bead again ${num(n)} times in ten`).join(', ') + '. ' + even(d) : d.c === 'road' ? 'Every bridge is open on so many days in ten. You need every bridge on your road.' : `A full coach has ${num(d.full)} people.`;
    return `${it.ask} ${src} ${FOUR.map(i => `Number ${i + 1}: ${says(d, i)}.`).join(' ')}${w.pick === null ? '' : ` Your choice: number ${w.pick + 1}.`}${w.open ? (d.c === 'look' ? ' Of one hundred days, for all four: ' : d.c === 'road' ? ' Of a hundred days on each one: ' : ' Of a hundred like each one: ') + counts(d).join(', ') + '.' : ''}`;
  }

  TR.place({
    id: 'evidence', name: 'How sure?', version: 1,
    how: 'Four things stand side by side, each with its own clues. On top you see what to expect of each kind. Tap the one that is most likely what the question asks for, then “Check”. After that a hundred things that began just like each of the four are opened, and the dots show how many of them were it.',
    levels: ['One clue is enough', 'For and against', 'Some clues weigh more', 'How it began', 'Who says so?', 'Against two others'],
    ideas: [], script: {},
    controls: () => ({ ask: S.plate.ask('Ada'), answer: 1, data: { c: 'mix', skin: 'plate', who: ['Ada', 'Bo'], types: ['star', 'heart'], src: [[8, 2], [2, 8]], four: [{ n: [1, 3] }, { n: [4, 0] }, { n: [0, 2] }, { n: [2, 2] }], why: 'Ada bakes mostly stars, Bo mostly hearts. Number 2 has four stars and no heart.' }, retry: false,
      guide: [{ say: 'Ada bakes many stars, Bo many hearts. Which plate has only stars? Tap it.', at: 'c1' }, { say: 'Check opens a hundred plates like each of these.', at: 'main' }] }),
    start: () => ({ pick: null }), plate, tools, toolsHeight: (it, v) => v.wide ? 148 + TR.clamp((v.h || 300) - 300, 0, 40) : it.guide ? 62 : 56,
    tap: (it, w, id) => /^c[0-3]$/.test(id) && !w.open ? { pick: w.pick === +id[1] ? null : +id[1] } : w,
    main: (it, w) => ({ label: 'Check', ready: w.pick !== null, final: true, why: 'Tap one of the four first.' }),
    value: (it, w) => w.pick, fill: (it, a) => ({ pick: a }), judge: (it, a) => ({ right: isBest(it, a) }), keys: () => ({ 1: 'c0', 2: 'c1', 3: 'c2', 4: 'c3' }),
    run, tell, refuted: (it, a) => a === null || isBest(it, a) ? null : { at: 'f' + best(D(it)) }, why: it => D(it).why, words,
    looks: it => [{ pick: (it.answer + 1) % 4, open: true }, { pick: (it.answer + 1) % 4, open: true, tell: true }],
    demo: it => { const L = last; return L ? FOUR.map(i => ({ at: 'h' + i, show: svg(L.inner, L.hand, ''), ok: true, t: 0 })).concat(FOUR.map(i => ({ at: 'h' + i, show: hand(it, i, L), ok: true, t: i + 1 }))) : []; },
    thumb(it, b) { const d = D(it), n = counts(d), p = 5.4, w = 38; return `<svg viewBox="0 0 160 72" width="${b.w}" height="${b.h}">${FOUR.map(i => { const x = i * 40 + 2, k = Math.round(n[i] / 100 * 25); return `<path class="evidence-dots evidence-peg" stroke-width="1.500" d="${seq(25).map(j => `M${f1(x + (j % 5 + 0.5) * 7)} ${f1(60 - Math.floor(j / 5) * 8)}h0`).join('')}"/><path class="evidence-dots ${i === best(d) ? 'evidence-full' : 'evidence-grey'}" stroke-width="6" d="${seq(k).map(j => `M${f1(x + (j % 5 + 0.5) * 7)} ${f1(60 - Math.floor(j / 5) * 8)}h0`).join('')}"/>`; }).join('')}<path class="evidence-ground" d="M2 67h156"/></svg>`; },
    /* for the ideas and the tests */
    E: { chance, counts, best, weights, S, PLACE, START, SIGNS, name, many, num, cap, plan, says }
  });
})();
