/* World Numbers: the number pad (first part, by the lead). Everything else is added by the builder of Keep it going (sequence) and Same rule, new things (carry); others only call it. */
(function () {
  'use strict';
  const TR = globalThis.TR, W = TR.worlds.numbers = {};
  /** The pad, two rows of six keys, 106 px high. v: the number that stands there, or null. */
  W.pad = v => `<div class="nu-pad">${[1, 2, 3, 4, 5, 'del', 6, 7, 8, 9, 0].map(k => k === 'del' ? `<button class="key" data-do="del" aria-label="delete"${v === null ? ' disabled' : ''}><svg viewBox="0 0 24 18" width="24" height="18" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="M8 2H22V16H8L2 9ZM12 6.500l5 5M17 6.500l-5 5"/></svg></button>` : `<button class="key num" data-do="d${k}">${k}</button>`).join('')}</div>`;
  /** The number after a key. old: it stands there from the last try, so the next digit replaces it. undefined: not a key of the pad. most: digits. */
  W.padTap = (v, old, id, most) => id === 'del' ? (v === null || old || v < 10 ? null : Math.floor(v / 10)) : /^d\d$/.test(id) ? (v === null || old || v === 0 || String(v).length >= (most || 2) ? +id[1] : v * 10 + +id[1]) : undefined;
  W.padKeys = () => Object.assign(Object.fromEntries([...'0123456789'].map(k => [k, 'd' + k])), { Delete: 'del' });

  /** Ten keys, 1 to 9 and delete, 106 px high: for rows of number cards. most: the highest number there is. */
  W.digits = most => `<div class="nu-pad nu-five">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(k => `<button class="key num" data-do="d${k}"${k > (most || 9) ? ' disabled' : ''}>${k}</button>`).join('')}<button class="key" data-do="del" aria-label="delete"><svg viewBox="0 0 24 18" width="24" height="18" fill="none" stroke="currentColor" stroke-width="1.900" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="M8 2H22V16H8L2 9ZM12 6.500l5 5M17 6.500l-5 5"/></svg></button></div>`;

  /* ---------- words ---------- */
  const WORD = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'], NTH = ['', 'first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth'];
  W.word = n => WORD[n] || String(n); W.nth = n => NTH[n] || n + 'th';

  /* ---------- what somebody may read in one row of numbers ----------
     readings(a) → [{ id, w, need, say, next(h, i) }]: next gives the number that this reading expects at place i when h stands before it (undefined: it says nothing there).
     w: how heavy it is (1 the lightest) · need: how many numbers must have come out right before somebody can rely on it · say: at most seven words, small first letter
     W.longer(a) gives the same kind of list for what is longer to say: nobody is told that they thought so, but if it fits all numbers, it fits */
  W.readings = function (a) {
    const out = [], n = a.length, step = i => a[i] - a[i - 1], steps = new Set(), bends = new Set(), add = (id, w, need, say, next) => out.push({ id, w, need, say, next });
    for (let i = 1; i < n; i++) steps.add(step(i)); for (let i = 2; i < n; i++) if (step(i) * step(i - 1) > 0) bends.add(step(i) - step(i - 1));
    add('same', 1, 2, 'the same number again', (h, i) => i ? h[i - 1] : undefined);
    for (const d of steps) if (d) add('step', 1, 2, `always ${Math.abs(d)} ${d > 0 ? 'more' : 'less'}`, (h, i) => i ? h[i - 1] + d : undefined);
    add('double', 2, 2, 'always double', (h, i) => i ? h[i - 1] * 2 : undefined);
    add('half', 2, 2, 'always half', (h, i) => i ? h[i - 1] / 2 : undefined);
    for (let p = 2; p <= 9; p++) {
      add('turns', p, 2, p === 2 ? 'two steps take turns' : `the same ${WORD[p]} steps again and again`, (h, i) => i > p ? h[i - 1] + h[i - p] - h[i - p - 1] : undefined);
      if (p < 7) add('again', p, 2, p === 2 ? 'two numbers take turns' : `the same ${WORD[p]} numbers again and again`, (h, i) => i >= p ? h[i - p] : undefined);
    }
    for (let q = 1; q < 4; q++) for (let p = 2; p <= 6; p++) if (n > q + p + 1) add('later', p + 1, 2, `the same ${WORD[p]} again, after a start`, (h, i) => i >= p + q ? h[i - p] : undefined);
    /* two or three doings take turns, and one of them is double or half */
    for (const p of [2, 3]) {
      const at = c => a.map((_, i) => i).filter(i => i && (i - 1) % p === c), kinds = Array.from({ length: p }, (_, c) => { const l = at(c); if (l.length < 2) return null; const d = step(l[0]); if (l.every(i => step(i) === d)) return x => x + d; const f = [x => 2 * x, x => Math.floor(x / 2), x => Math.ceil(x / 2)].find(g => l.every(i => g(a[i - 1]) === a[i])); return f || null; });
      if (kinds.every(Boolean)) add('doings', p + 1, 3, `${WORD[p]} different steps take turns`, (h, i) => i ? kinds[(i - 1) % p](h[i - 1]) : undefined);
    }
    for (const q of [2, 3]) add('rows', q + 1, 2, `${WORD[q]} rows take turns`, (h, i) => i >= 2 * q ? 2 * h[i - q] - h[i - 2 * q] : undefined);
    for (const c of bends) if (c && Math.abs(c) < 7) { const up = step(n - 1) > 0; add('grow', 3, 2, `each step ${WORD[Math.abs(c)]} ${c > 0 === up ? 'longer' : 'shorter'}`, (h, i) => i > 1 ? 2 * h[i - 1] - h[i - 2] + c : undefined); }
    add('sum', 4, 2, 'the last two together', (h, i) => i > 1 ? h[i - 1] + h[i - 2] : undefined);
    return out;
  };

  W.longer = function (a) {
    const out = [], n = a.length, st = a.slice(1).map((x, i) => x - a[i]), m = st.length, add = (id, w, next) => out.push({ id, w, need: 1, say: '', next }), kinds = [...new Set(st)], up = Math.max(...kinds), down = Math.min(...kinds), turn = v => +[...String(Math.abs(v))].reverse().join('');
    for (let p = 10; p < 13; p++) add('turns', p, (h, i) => i > p ? h[i - 1] + h[i - p] - h[i - p - 1] : undefined);
    for (const q of [4, 5]) add('rows', q + 1, (h, i) => i >= 2 * q ? 2 * h[i - q] - h[i - 2 * q] : undefined);
    for (let p = 2; p <= 8; p++) for (let q = 0; q < n - p; q++) if (a.slice(q + p).every((x, i) => x === a[q + i])) add('later', p + q / 2, (h, i) => i >= p + q ? h[i - p] : undefined);
    /* how high it stands decides, with one line or with two */
    if (kinds.length === 2) for (const [lo, hi] of [[up, down], [down, up]]) { const U = Math.max(...a.slice(0, m).filter((_, i) => st[i] === lo)), V = Math.min(...a.slice(0, m).filter((_, i) => st[i] === hi)); if (U < V) for (const T of new Set([U, V - 1])) add('line', 4, (h, i) => i ? h[i - 1] + (h[i - 1] > T ? hi : lo) : undefined); }
    if (kinds.length === 2 && up > 0 && down < 0) for (let H = Math.max(...a) - up - 1; H <= Math.max(...a) + 1; H++) for (let L = Math.min(...a) - 1; L <= Math.min(...a) - down + 1; L++) if (L <= H) { const next = (h, i) => { if (!i) return undefined; const v = h[i - 1], rising = i > 1 ? v > h[i - 2] : st[0] > 0; return (rising ? v <= H : v < L) ? v + up : v + down; }; if (a.every((x, i) => !i || next(a, i) === x)) add('lines', 5, next); }
    /* the steps, or the numbers, call each other: go on as the last time */
    for (let k = 1; k < 4; k++) add('calls', 3 + k, (h, i) => { const d = h.slice(1).map((x, j) => x - h[j]); if (d.length <= k) return undefined; for (let j = d.length - k - 1; j >= 0; j--) if (d.slice(j, j + k).every((x, c) => x === d[d.length - k + c])) return h[i - 1] + d[j + k]; return undefined; });
    add('after', 4, (h, i) => { const j = i > 1 ? h.lastIndexOf(h[i - 1], i - 2) : -1; return j < 0 ? undefined : h[j + 1]; });
    /* runs that get one longer, runs that start one higher, a mirror, a number turned round, times something and more */
    for (let j = 1; j < 5; j++) for (const u of new Set([st[0], j > 1 && st[0] % j === 0 ? st[0] / j : st[0]])) for (const back of [false, true]) { const f = i => { let l = j, k = i; while (k >= l) { k -= l; l++; } return back ? u * (l - k) : u * (k + 1); }; add('runs', 5, (h, i) => i ? h[i - 1] + f(i - 1) : undefined); }
    for (let p = 2; p < 6; p++) if (m > p) { const g = st[p] - st[0]; add('higher', p + 2, (h, i) => i > p ? h[i - 1] + h[i - p] - h[i - p - 1] + g : undefined); }
    if (kinds.length === 2 && up > 0 && down < 0) for (const long of [up, down]) for (let l0 = 1; l0 < 6; l0++) for (let c = 1; c < 5; c++) for (let from = 0; from < l0 + c; from++) { const seq = []; for (let l = l0; seq.length < 40; l++) { for (let k = 0; k < l; k++) seq.push(long); for (let k = 0; k < c; k++) seq.push(up + down - long); } if (st.every((x, i) => x === seq[from + i])) add('longer', 6, (h, i) => i ? h[i - 1] + seq[from + i - 1] : undefined); }
    for (let c = n; c < 2 * n - 3; c++) add('mirror', 5, (h, i) => c - i < i && c - i >= 0 ? h[c - i] : undefined);
    for (let e = 2; e < 5; e++) for (let o = 0; o < e; o++) { const p = a.map((x, i) => i % e === o ? turn(x) : x), d = p[1] - p[0]; add('flips', 5, (h, i) => i ? i % e === o ? turn(p[0] + d * i) : p[0] + d * i : undefined); }
    for (const f of [2, 3, 0.5, -1]) add('times', 4, (h, i) => i ? f * h[i - 1] + a[1] - f * a[0] : undefined); add('apart', 4, (h, i) => i > 1 ? Math.abs(h[i - 1] - h[i - 2]) : undefined);
    for (let x = 0; x < 10; x++) if (st[0]) add('without', 4, (h, i) => { if (!i) return undefined; const d = Math.sign(st[0]) * Math.min(...st.map(Math.abs)); let v = h[i - 1]; if (!d) return undefined; do v += d; while (String(Math.abs(v)).includes(x) && Math.abs(v) < 200); return v; });
    if (new Set(a.map(v => v % 2)).size > 1) { const by = [0, 1].map(c => { const at = a.map((_, i) => i).filter(i => i < m && a[i] % 2 === c); return at.length > 1 ? at.every(i => st[i] === st[at[0]]) ? v => v + st[at[0]] : at.every(i => a[i + 1] * 2 === a[i]) ? v => v / 2 : at.every(i => a[i + 1] === a[i] * 2) ? v => v * 2 : null : null; }); if (by.every(Boolean)) add('parity', 4, (h, i) => i ? by[Math.abs(h[i - 1]) % 2](h[i - 1]) : undefined); }
    return out;
  };

  /* ---------- the things that run along the numbers ----------
     Drawn in a square of 40, the ground at y = 0, the middle at x = 0, looking to the right. Classes: p paper, k ink, n only the line, f1 to f4 the four colours, fl light. */
  W.things = {
    snail: '<path class="f2" d="M-17 0C-18-5-13-6-8-6H8C11-6 11-10 11-14 11-19 17-20 18-15 19-7 15 0 8 0Z"/><circle class="p" cx="-4" cy="-13.500" r="10.500"/><path class="n" d="M-3.500-13.500a2.800 2.800 0 0 1 3 3.200 5.200 5.200 0 0 1-8.700-2.200A7.600 7.600 0 0 1 3.600-15"/><path class="n" d="M13-18 11-25M16-18 18-25"/><circle class="k" cx="11" cy="-26" r="1.200"/><circle class="k" cx="18.200" cy="-26" r="1.200"/>',
    sheep: '<path class="n" d="M-8-6V0M-3-6V0M4-6V0M9-6V0"/><path class="p" d="M-11-6A6 6 0 0 1-14-16 6.500 6.500 0 0 1-6-25 7 7 0 0 1 6-25 6 6 0 0 1 12-17 6 6 0 0 1 10-7 5 5 0 0 1 2-5 6 6 0 0 1-6-5 5 5 0 0 1-11-6Z"/><path class="k" d="M9-24C15-25 19-21 18-16 17-11 11-11 10-16 9-18 8-22 9-24Z"/><path class="w" d="M12.500-18q1.500 1.500 3 0"/>',
    parrot: '<path class="n" d="M-3-3V0M2-3V0"/><path class="f1" d="M-6-6-17-1-12-12Z"/><path class="f3" d="M-1-36C9-37 13-29 12-21 11-10 5-2-2-3-9-4-12-12-10-21-9-30-7-35-1-36Z"/><path class="f2" d="M8-32C15-33 19-28 17-22 12-22 8-25 8-32Z"/><path class="f4" d="M-9-20C-3-20 3-15 2-7-5-8-10-12-9-20Z"/><circle class="k" cx="3" cy="-29" r="1.700"/>',
    mouse: '<path class="n" d="M-13-3C-19-3-20-9-16-12"/><path class="p" d="M-14-2C-14-13-4-19 5-16 12-14 17-8 19-3 19-2 18-2 17-2Z"/><circle class="f4" cx="6" cy="-16" r="4.600"/><circle class="k" cx="12.500" cy="-7.500" r="1.400"/><circle class="k" cx="-8" cy="-2" r="2.600"/><circle class="k" cx="9" cy="-2" r="2.600"/><path class="n" d="M-5-17V-23"/><path class="f2" d="M-5-23C-11-19-15-23-14-27S-8-31-5-25C-2-31 3-31 4-27S1-19-5-23Z"/>',
    jar: '<path class="p" d="M-11-28H11V-25C14-23 14-21 14-18V-4C14-1 12 0 9 0H-9C-12 0-14-1-14-4V-18C-14-21-14-23-11-25Z"/><path class="f1" d="M-12-34H12V-28H-12Z"/><circle class="f2" cx="-7" cy="-6" r="4.600"/><circle class="f2" cx="4" cy="-6" r="4.600"/><circle class="f2" cx="-2" cy="-14" r="4.600"/><circle class="f2" cx="8" cy="-14.500" r="4.600"/>',
    moth: '<path class="n" d="M-1.500-26-6-34M1.500-26 6-34"/><path class="f4" d="M-1-16C-7-30-19-31-18-21-17-14-8-13-1-15Z"/><path class="f4" d="M1-16C7-30 19-31 18-21 17-14 8-13 1-15Z"/><path class="p" d="M-1-14C-9-13-13-6-10-3S-2-6-1-11Z"/><path class="p" d="M1-14C9-13 13-6 10-3S2-6 1-11Z"/><path class="k" d="M0-28C3-26 2.500-10 0-5-2.500-10-3-26 0-28Z"/>',
    phone: '<path class="p" d="M-9-19H9L15-4C15-1 14 0 11 0H-11C-14 0-15-1-15-4Z"/><path class="f1" d="M-17-24C-17-31-9-34 0-34S17-31 17-24V-20H8V-25C4-27-4-27-8-25V-20H-17Z"/><circle class="n" cx="0" cy="-9" r="5"/>',
    moon: '<path class="f2" d="M-9-12H9L13 0H-13Z"/><circle class="p" cx="0" cy="-22" r="13"/><path class="k" d="M-9-23C-9-29-4-30 0-30S9-29 9-23C9-18 4-16 0-16S-9-18-9-23Z"/><path class="w" d="M-5-25q1.500-2 4-2"/><path class="n" d="M-4-5H4"/>',
    bench: '<path class="f1" d="M-15-9V-14C-15-19-4-19-4-14V-9Z"/><circle class="p" cx="-9.500" cy="-23" r="4.800"/><path class="f2" d="M4-9V-14C4-19 15-19 15-14V-9Z"/><circle class="p" cx="9.500" cy="-23" r="4.800"/><path class="n" d="M-18-9H18M-14-9V0M14-9V0"/>',
    swing: '<path class="n" d="M-18 0-9-36H9L18 0"/><path class="n" d="M-3-36-6-9M4-36 1-9"/><path class="f2" d="M-6-19H0V-10H-8Z"/><circle class="p" cx="-1.500" cy="-23.500" r="4.300"/><path class="n" d="M-9-9H3M-2-11 6-9 8-3"/>',
    purse: '<path class="n" d="M-9-21C-9-32 9-32 9-21"/><path class="f1" d="M-13-20H13C18-12 17-1 11 0H-11C-17-1-18-12-13-20Z"/><circle class="p" cx="0" cy="-9" r="5"/><path class="n" d="M0-11.500V-6.500"/>',
    bag: '<path class="n" d="M-9-21C-9-32 9-32 9-21"/><path class="f2" d="M-13-20H13C18-12 17-1 11 0H-11C-17-1-18-12-13-20Z"/><path class="p" d="M-5-9 0-14 5-9 0-4Z"/>',
    lift: '<path class="n" d="M0-38V-33"/><rect class="p" x="-14" y="-33" width="28" height="33" rx="2"/><path class="f1" d="M-14-33H14V-25H-14Z"/><path class="k" d="M-6-27-3.500-31-1-27ZM6-31 3.500-27 1-31Z"/><path class="n" d="M0-25V0"/>',
    bird: '<path class="n" d="M-3-4V0M3-4V0"/><path class="f1" d="M-18-3C-13-6-14-14-11-18-7-25 4-26 9-20 13-14 9-4 0-3-6-3-11-1-18-3Z"/><path class="f2" d="M9-20 17-24 13-17.500 18-14 10-14Z"/><circle class="k" cx="4.500" cy="-18" r="1.600"/><path class="n" d="M14-28V-37L19-35"/><circle class="k" cx="12" cy="-28" r="2.300"/>',
    walker: '<path class="n" d="M-3-13-6 0M2-13 6 0"/><path class="f1" d="M-6-25H6L8-12H-8Z"/><path class="n" d="M6-22 13-17"/><circle class="p" cx="0" cy="-31" r="5.600"/>',
    dog: '<path class="n" d="M-15-4C-20-8-18-13-15-14"/><path class="f2" d="M-16 0C-18-9-12-14-4-13H2C3-21 13-24 16-17L20-15C20-11 16-10 13-10 13-6 13-3 14 0H9L7-5H-6L-8 0Z"/><path class="k" d="M6-20C2-20 0-14 2-11 6-11 7-15 6-20Z"/><circle class="k" cx="12" cy="-16.500" r="1.300"/>',
    acrobat: '<path class="n" d="M-7 0V-10M7 0V-10"/><circle class="p" cx="0" cy="-5.500" r="5"/><path class="f4" d="M-7-12H7L5-24H-5Z"/><path class="n" d="M-3-24-9-36M3-24 9-36"/>',
    heater: '<path class="n" d="M-8-24q3-2.500 0-5t0-5M0-24q3-2.500 0-5t0-5M8-24q3-2.500 0-5t0-5"/><path class="n" d="M-11-3V0M11-3V0"/><rect class="f2" x="-16" y="-20" width="32" height="17" rx="3"/><path class="n" d="M-8-20V-3M0-20V-3M8-20V-3"/>',
    flower1: '<path class="n" d="M0 0V-20"/><path class="f3" d="M0-4C-3-10-9-11-13-9-12-4-6-1 0-4Z"/><circle class="f2" cx="-6.500" cy="-26" r="5"/><circle class="f2" cx="6.500" cy="-26" r="5"/><circle class="f2" cx="0" cy="-32" r="5"/><circle class="f2" cx="0" cy="-20" r="5"/><circle class="p" cx="0" cy="-26" r="3.800"/>',
    flower2: '<path class="n" d="M0 0V-20"/><path class="f3" d="M0-4C3-10 9-11 13-9 12-4 6-1 0-4Z"/><path class="f4" d="M-9-34-4.500-28 0-36 4.500-28 9-34C11-24 8-18 0-18S-11-24-9-34Z"/>',
    flower3: '<path class="n" d="M0 0V-22"/><path class="f3" d="M0-4C-3-10-9-11-13-9-12-4-6-1 0-4Z"/><path class="f1" d="M0-37 3-30 11-31 6.500-24.500 11-18 3-19 0-12-3-19-11-18-6.500-24.500-11-31-3-30Z"/><circle class="p" cx="0" cy="-24.500" r="3.400"/>',
    flower4: '<path class="n" d="M0 0V-14"/><path class="f3" d="M0-4C3-10 9-11 13-9 12-4 6-1 0-4Z"/><circle class="fl" cx="0" cy="-25" r="11"/><path class="n" d="M0-32V-18M-6-28.500 6-21.500M-6-21.500 6-28.500"/>',
    pot1: '<path class="p" d="M-15-27H15L11 0H-11Z"/><path class="f1" d="M-13.500-17H13.500L11 0H-11Z"/><circle class="k" cx="0" cy="-22" r="1.700"/>',
    pot2: '<path class="p" d="M-15-27H15L11 0H-11Z"/><path class="f1" d="M-13.500-17H13.500L11 0H-11Z"/><circle class="k" cx="-4" cy="-22" r="1.700"/><circle class="k" cx="4" cy="-22" r="1.700"/>',
    pot3: '<path class="p" d="M-15-27H15L11 0H-11Z"/><path class="f1" d="M-13.500-17H13.500L11 0H-11Z"/><circle class="k" cx="-7" cy="-22" r="1.700"/><circle class="k" cx="0" cy="-22" r="1.700"/><circle class="k" cx="7" cy="-22" r="1.700"/>',
    beetle1: '<path class="n" d="M-9-3-12 0M-1-3V0M7-3 10 0M15-11 19-16"/><path class="f2" d="M-15-3C-15-22 12-22 12-3Z"/><path class="k" d="M12-3C12-7 12-11 10-13 16-14 19-9 18-3Z"/><circle class="k" cx="-8" cy="-9" r="2.200"/><circle class="k" cx="-1" cy="-13.500" r="2.200"/><circle class="k" cx="4" cy="-7" r="2.200"/>',
    beetle3: '<path class="n" d="M-9-3-12 0M-1-3V0M7-3 10 0M15-11 19-16"/><path class="f4" d="M-15-3C-15-22 12-22 12-3Z"/><path class="k" d="M12-3C12-7 12-11 10-13 16-14 19-9 18-3Z"/><path class="n" d="M-13-9 11-9M-8-14.500H6"/>',
    beetle2: '<path class="n" d="M-9-3-12 0M-1-3V0M7-3 10 0M15-11 19-16"/><path class="f1" d="M-15-3C-15-22 12-22 12-3Z"/><path class="k" d="M12-3C12-7 12-11 10-13 16-14 19-9 18-3Z"/><path class="n" d="M-9-13V-3M-1.500-17V-3M6-13.500V-3"/>',
    guest: '<path class="n" d="M-12 0V-32M-12-12H9V0"/><path class="f4" d="M-8-24H3L4-13H-9Z"/><path class="n" d="M1-13H10L9 0M2-21 9-27"/><circle class="p" cx="-2" cy="-30" r="5.600"/><path class="n" d="M-4.500-31H0"/>'
  };
  /** One thing in a square of s px. */
  W.thing = (name, s) => `<svg class="nu-thing" viewBox="-20 -38 40 40" width="${s}" height="${s}" aria-hidden="true">${W.things[name]}</svg>`;
  /** A light, lit or not. */
  W.light = (on, s) => `<svg class="nu-light${on ? ' on' : ''}" viewBox="-12 -12 24 24" width="${s}" height="${s}" aria-hidden="true">${on ? '<path class="ray" d="M0-11V-8M-8.500-7-6.300-5M8.500-7 6.300-5M-11 1H-8M11 1H8"/>' : ''}<path class="glass" d="M-2.800 5C-2.800 2-5.500 1.500-5.500-1.800A5.500 5.500 0 0 1 5.500-1.800C5.500 1.500 2.800 2 2.800 5Z"/><path class="n" d="M-2.500 8H2.500"/></svg>`;
})();
