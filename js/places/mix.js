/* Mixtures: which is the strongest, which the weakest? Fastest, cheapest and darkest are the same question in another dress.
   item.data = {
     dress  syrup · paint · juice (cups for coins) · laps (rounds in minutes) · store (how many glasses a store fills)
     t      the things on the shelf, each { p: [[s, c], …] }: one jug, or two that are poured together. s things of the first sort (dots) on c of the second (squares)
              note: a word under it · veil: 1 = nobody saw this jug · big: 1 = its dots are big spoons (two small ones each) · torn: up to how many cups more there may be · coins: its price
     base   [s, c]: what every jug is poured into
     need   what one glass takes, for a store: [scoops, cups] or [scoops, cups, slices]; then a thing is { p: [[scoops, cups, slices]] }
     flow   1: the first thing is a pot, and the others go into it one after the other; a thing stands for the pot after it
     by     'coins': the question is about dots for a coin
     line   a sentence above the shelf · why: one sentence, worked out by the idea
   }
   answer = [the strongest, the weakest], counted from 0. All comparisons are exact: s · c' against s' · c. */
(function () {
  'use strict';
  const TR = globalThis.TR, range = n => Array.from({ length: n }, (_, i) => i), f1 = x => String(Math.round(x * 10) / 10), sum = l => l.reduce((a, b) => a + b, 0);
  const gcd = (a, b) => b ? gcd(b, a % b) : a, lcm = (a, b) => a / gcd(a, b) * b, cap = s => s[0].toUpperCase() + s.slice(1);

  /* ---------- how strong ---------- */
  /** What a thing comes to: [dots, squares], after everything that goes with it was poured in. */
  function all(d, i, cups) {
    const x = d.t[i]; if (d.need) return [Math.min(...d.need.map((n, k) => Math.floor(x.p[0][k] / n))), 1];
    if (d.flow) return [0, 1].map(k => sum(d.t.slice(0, i + 1).map(y => y.p[0][k])));
    const s = sum(x.p.map(p => p[0])) * (x.big ? 2 : 1) + (d.base ? d.base[0] : 0), c = sum(x.p.map(p => p[1])) + (d.base ? d.base[1] : 0) + (cups || 0); return d.by === 'coins' ? [s, x.coins] : [s, c];
  }
  /** a against b: above 0 if a is stronger. */
  const cmp = ([s, c], [u, v]) => s * v - u * c;
  const order = d => { const v = d.t.map((_, i) => all(d, i)); return range(d.t.length).sort((a, b) => cmp(v[a], v[b]) || a - b); };
  /** The two ends, or null if one of them is shared. A torn label is tried with every number it may hide. */
  function ends(d) {
    const torn = d.t.findIndex(x => x.torn); let out = null;
    for (let more = 0; more <= (torn < 0 ? 0 : d.t[torn].torn); more++) {
      const v = d.t.map((_, i) => all(d, i, i === torn ? more : 0)), l = range(v.length).sort((a, b) => cmp(v[a], v[b])), n = l.length; if (!cmp(v[l[0]], v[l[1]]) || !cmp(v[l[n - 1]], v[l[n - 2]])) return null;
      const e = [l[n - 1], l[0]]; if (out && (out[0] !== e[0] || out[1] !== e[1])) return null; out = e;
    }
    return out;
  }

  /* ---------- words of each dress ---------- */
  const DRESS = {
    syrup: { up: 'Strongest', down: 'Weakest', more: 'stronger', less: 'weaker', hi: 'strong', lo: 'weak', dot: ['scoop', 'scoops'], cell: ['cup', 'cups'], sign: ['syrup', 'water'], in: 'in', ask: 'Which mix is strongest, which is weakest?' },
    paint: { up: 'Darkest', down: 'Lightest', more: 'darker', less: 'lighter', hi: 'dark', lo: 'pale', dot: ['spoon', 'spoons'], cell: ['cup', 'cups'], sign: ['blue', 'white'], in: 'in', ask: 'Which paint gets darkest, which lightest?' },
    juice: { up: 'Costs least', down: 'Costs most', more: 'cheaper', less: 'more expensive', dot: ['glass', 'glasses'], cell: ['coin', 'coins'], sign: ['glasses', 'coins'], in: 'for', ask: 'Where does one glass cost least, where does it cost most?' },
    laps: { up: 'Fastest', down: 'Slowest', more: 'faster', less: 'slower', dot: ['lap', 'laps'], cell: ['minute', 'minutes'], sign: ['laps', 'minutes'], in: 'in', ask: 'Who is fastest, who is slowest?' },
    store: { up: 'Most', down: 'Fewest', more: 'more', less: 'fewer', dot: ['glass', 'glasses'], cell: ['', ''], sign: ['scoops', 'cups'], in: 'and', ask: 'Which store fills most glasses, which fewest?' }
  };
  const COINS = Object.assign({}, DRESS.syrup, { up: 'Most', down: 'Least' }), W = d => d.by === 'coins' ? COINS : DRESS[d.dress], count = (n, w) => `${n} ${w[n === 1 ? 0 : 1]}`;
  /** A thing by its numbers: “3 in 5”, “the pot”. */
  function name(d, i) {
    const x = d.t[i]; if (d.flow) return ['at the start', 'after jug 1', 'after jug 2', 'after jug 3'][i]; if (x.veil) return 'the unseen jug'; if (x.p.length > 1) { const l = range(d.t.length).filter(j => d.t[j].p.length > 1); return l.length < 2 ? 'the pot' : l.length > 2 ? `the ${x.p[0].join(` ${W(d).in} `)} pot` : i === l[0] ? 'the first pot' : 'the second pot'; }
    if (d.need) return x.p[0].join(', ').replace(/, (\d+)$/, ' and $1'); return x.torn ? 'the torn one' : `${x.p[0][0]} ${W(d).in} ${x.p[0][1]}`;
  }

  /* ---------- pictures. One cell is 20 units; --u is its size on the screen, so the run can draw them, too ---------- */
  const SPOT = [[], [[10, 10]], [[6, 10], [14, 10]], [[6, 6], [14, 6], [10, 14]], [[6, 6], [14, 6], [6, 14], [14, 14]]];
  const svg = (w, h, inner, cls, by) => `<svg class="${cls || ''}" viewBox="0 0 ${w} ${h}" style="width:calc(var(--${by || 'u'})*${f1(w / 20)});height:calc(var(--${by || 'u'})*${f1(h / 20)})" aria-hidden="true">${inner}</svg>`;
  /* What is counted looks like what it is: scoops and cups, spoons of blue and white, glasses for coins, laps in minutes. */
  const DOT = { juice: (x, y, r) => `<path class="mix-dot" d="M${f1(x - r)} ${f1(y - r)}L${f1(x - r * 0.7)} ${f1(y + r)}h${f1(r * 1.4)}L${f1(x + r)} ${f1(y - r)}Z"/>`, laps: (x, y, r) => `<circle class="mix-dot ring" cx="${x}" cy="${y}" r="${f1(r * 0.86)}"/>` }, dot = (d, x, y, r, big) => (DOT[d] || ((x, y, r) => `<circle class="mix-dot${big ? ' big' : ''}" cx="${x}" cy="${y}" r="${r}"/>`))(x, y, r);
  const cell = (d, x, y, maybe, k) => k !== undefined && !maybe ? cell(d, x, y) + `<rect class="stir" style="--k:${k}%" x="${x + 0.8}" y="${y + 0.8}" width="18.4" height="18.4" rx="3"/>` : d === 'juice' ? `<circle class="cup coin" cx="${x + 10}" cy="${y + 10}" r="9.200"/>` : `<rect class="cup${maybe ? ' maybe' : ''}" x="${x + 0.8}" y="${y + 0.8}" width="18.4" height="18.4" rx="3"/>`;
  /** A jug: cups of water as squares, two in a row, from the bottom; the syrup lies at the bottom, one dot in a cup, then a second round. */
  function jug(s, c, o) {
    o = o || {}; const D = o.dress || 'syrup', n = c + (o.torn || 0), rows = Math.max(2, Math.ceil(n / 2)), h = rows * 20, top = 14, H = h + top + 6, at = k => [6 + (k % 2) * 20, top + h - 20 * (1 + (k >> 1))], pour = D === 'syrup' || D === 'paint'; let cells = '', dots = '';
    for (let k = 0; k < n; k++) cells += cell(D, ...at(k), k >= c, o.stir);
    for (let k = 0; k < Math.min(c, s); k++) { const [x, y] = at(k), m = Math.floor(s / c) + (k < s % c ? 1 : 0), r = (m > 2 ? 3.2 : m > 1 ? 3.7 : 4.8) * (o.big ? 1.5 : 1); for (const [a, b] of SPOT[Math.min(4, m)]) dots += dot(D, x + a, y + b, f1(r) * 1, o.big); }
    const glass = pour ? `<path class="glass" d="M2 4V${H - 9}a7 7 0 0 0 7 7H43a7 7 0 0 0 7-7V4"/>${o.pot ? '' : `<path class="glass ear" d="M50 ${f1(top + 2)}h5a5 5 0 0 1 5 5v${Math.min(22, h - 14)}a5 5 0 0 1-5 5h-5"/>`}` : `<path class="mix-tray" d="M2 ${H - 3 - h - 5}V${H - 9}a7 7 0 0 0 7 7H43a7 7 0 0 0 7-7V${H - 3 - h - 5}"/>`;
    if (o.stir !== undefined) dots = `<g class="melt">${dots}</g>`;
    return svg(o.pot || !pour ? 54 : 62, H, o.veil ? `${glass}<path class="cloth" d="M-2 10Q26-6 54 10L58 ${H - 6}Q44 ${H - 14} 40 ${H - 4}Q30 ${H - 13} 24 ${H - 4}Q14 ${H - 13} 8 ${H - 4}Q2 ${H - 12}-4 ${H - 6}Z"/><text class="what" x="27" y="${f1(H / 2 + 9)}" text-anchor="middle">?</text>` : cells + dots + glass, 'mix-jug');
  }
  /** After it was poured: the same water in every glass, and the colour says how strong. For coins a glass that is more or less full, for laps a track. part: 0 … 1 of the strongest one. */
  const deep = part => Math.round(8 + 92 * part), glass = (d, part, fresh) => {
    const k = deep(part), full = d.dress === 'syrup' || d.dress === 'paint', h = full ? 74 : 8 + 66 * part; if (d.dress === 'laps') return svg(62, 100, `<path class="track" d="M31 92V12"/><path class="way${fresh ? ' fresh' : ''}" d="M31 92V${f1(92 - 76 * part)}"/><path class="glass" d="M16 92h30M22 12h18"/><g class="runner" transform="translate(31 ${f1(92 - 76 * part)})"><circle class="mix-face" r="9"/><path class="ink" d="M-3-1.500v.6M3-1.500v.6M-3 3q3 3 6 0"/></g>`, 'mix-glass', 'g');
    return svg(62, 100, `<rect class="fill ${d.dress}${fresh ? ' fresh' : ''}" style="--k:${k}%" x="9" y="${f1(90 - h)}" width="44" height="${f1(h)}"/><path class="glass" d="M5 6 9 88a6 6 0 0 0 6 6H47a6 6 0 0 0 6-6L57 6"/>`, 'mix-glass', 'g');
  };
  /** What one glass takes, and a store that is laid out so that every row is one glass: the lowest pile decides. */
  const pile = (n, need, k) => { const rows = Math.ceil(n / need), h = rows * 20; let o = ''; for (let j = 0; j < n; j++) { const x = (j % need) * 20, y = h - 20 * (1 + Math.floor(j / need)); o += k === 0 ? `<circle class="mix-dot" cx="${x + 10}" cy="${y + 10}" r="6"/>` : k === 1 ? `<rect class="cup" x="${x + 1.5}" y="${y + 1.5}" width="17" height="17" rx="3"/>` : `<path class="slice" d="M${x + 3} ${y + 5}h14a7 8 0 0 1-14 0Z"/>`; } return svg(need * 20, h, o, 'mix-pile'); };

  /* ---------- the shelf ---------- */
  const UP = '<svg viewBox="0 0 24 20" aria-hidden="true"><path d="M12 2 22 18H2Z"/></svg>', DOWN = '<svg viewBox="0 0 24 20" aria-hidden="true"><path d="M12 18 2 2h20Z"/></svg>', SIGN = { ok: 'M-4.500 .5-1.200 4 5-4', no: 'M-4-4 4 4M4-4-4 4' };
  const label = (d, p, torn) => d.need ? p.map((n, k) => `<b style="--w:${d.need[k]}">${n}</b>`).join('') : `<b>${p[0]}</b><i>${W(d).in}</i><b>${p[1]}${torn ? '–' + (p[1] + torn) : ''}</b>`;
  /** The short name of a pot, under what became of it. */
  const tag = (d, i) => { const l = range(d.t.length).filter(j => d.t[j].p.length > 1); return l.length > 2 ? name(d, i).replace('the ', '') : name(d, i).replace(/^the (first|second) /, '$1 '); };
  /** One thing. how: undefined as it stands · 'sum' everything poured together · 'stir' the same, stirred · 'pour' into a glass, all with the same water · 'glass' as it stands there then. m: 0 or 1 = the mark on it; s: a sign. */
  function thing(d, i, m, how, s, part) {
    const fresh = how === 'pour'; if (fresh) how = 'glass';
    const x = d.t[i], v = all(d, i), mark = `<span class="mix-m${m === undefined ? '' : ' on'}">${m === 0 ? UP : m === 1 ? DOWN : ''}${s ? `<i class="${s}"><svg viewBox="-8 -8 16 16" aria-hidden="true"><path d="${SIGN[s]}"/></svg></i>` : ''}</span>`;
    let see, say;
    if (d.need) { see = how ? `<span class="mix-row">${glass(d, part, fresh)}</span>` : `<span class="mix-row store">${x.p[0].map((n, k) => pile(n, d.need[k], k)).join('')}</span>`; say = how ? `<span class="mix-n"><b>${v[0]}</b></span>` : `<span class="mix-n piles">${label(d, x.p[0])}</span>`; }
    else if (how === 'glass') { see = `<span class="mix-row">${glass(d, part, fresh)}</span>`; say = `<span class="mix-n">${d.by === 'coins' ? `<b>${v[0]}</b><i>for</i><b>${v[1]}</b>` : x.veil || x.p.length > 1 || d.base || d.flow ? label(d, v) : label(d, x.p[0])}</span>`; }
    else if (how) { see = `<span class="mix-row">${jug(v[0], v[1], { dress: d.dress, stir: how === 'stir' ? deep(part) : undefined })}</span>`; say = `<span class="mix-n">${label(d, v)}</span>`; }
    else { see = `<span class="mix-row">${d.flow && i ? '<i class="mix-in">+</i>' : ''}${x.p.map(p => jug(p[0], p[1], { dress: d.dress, veil: x.veil, big: x.big, torn: x.torn, pot: x.p.length > 1 })).join('')}</span>`; say = x.veil ? '<span class="mix-n"><b>?</b></span>' : `<span class="mix-n${x.p.length > 1 ? ' pot' : ''}">${x.p.map(p => `<span>${label(d, p, x.torn)}</span>`).join('')}</span>`; }
    return `${mark}${see}<span class="mix-foot">${say}${x.p.length > 1 && !how ? '<small class="pour"><i>poured </i>together</small>' : x.coins && !how ? `<small class="price">${range(x.coins).map(() => '<i></i>').join('')}</small>` : x.note ? `<small>${TR.esc(x.note)}</small>` : how && x.p.length > 1 ? `<small>${tag(d, i)}</small>` : ''}</span>`;
  }
  const markOf = (a, i) => a[0] === i ? 0 : a[1] === i ? 1 : undefined;
  const one = (d, i, a, how, s, part) => `<button class="mix-t" data-do="t${i}" data-at="t${i}" data-k="t${i}" aria-label="${cap(name(d, i))}${a[0] === i ? ', ' + W(d).up.toLowerCase() : a[1] === i ? ', ' + W(d).down.toLowerCase() : ''}">${thing(d, i, markOf(a, i), how, s, part)}</button>`;
  const tubes = (d, x) => d.need ? sum(d.need) + (d.need.length - 1) * 0.35 + 0.4 : x.p.length > 1 ? x.p.length * 2.7 + 0.2 : 3.3, tall = (d, i) => { const x = d.t[i]; return d.need ? Math.max(...d.need.map((n, k) => Math.ceil(x.p[0][k] / n))) - 0.6 : Math.max(2, ...x.p.map(p => Math.ceil((p[1] + (x.torn || 0)) / 2)), x.veil ? 2 : Math.ceil(all(Object.assign({}, d, { by: 0 }), i)[1] / 2)); };
  const chars = p => String(p[0]).length + String(p[1]).length, line2 = d => d.t.some(x => x.note || x.p.length > 1 || x.coins) || !!d.base;
  const LEAST = 12;      // no letters smaller than this, in px
  /** How wide the words under a thing are, in px. lf, nf: size of the numbers and of the note. */
  const wordy = (d, x, lf, nf) => d.need ? 0 : Math.max(sum(x.p.map(p => (chars(p) + (x.torn ? String(p[1] + x.torn).length + 1 : 0)) * 0.63 * lf + lf + 5)) + (x.p.length - 1) * 10, x.p.length > 1 ? 8 * 0.56 * nf : x.note ? x.note.length * 0.57 * nf : 0);
  /** One shelf, or two with two things each: whatever makes the jugs and the words bigger. u: one cup in px · g: the same for the glasses · lf, nf, lg: letters · high: the height of the shelf, the same from the first look to the last */
  function plan(d, box, fs) {
    const n = d.t.length, gap = d.flow ? 0.95 : 0.4, most = box.w >= 500 ? 44 : 40, w = d.t.map(x => tubes(d, x)), h = range(n).map(i => tall(d, i) + 1), base = d.base ? 4.6 : 0, bh = d.base ? Math.max(2, Math.ceil(d.base[1] / 2)) + 1 : 0, W = box.w - 6;
    const over = (d.line ? Math.ceil(d.line.length * 7.9 * fs / box.w) * 20 * fs + 6 : 0) + (d.need ? 32 : (box.w < 290 ? 44 : 22) * fs) + 8, foot = 21 * fs + (line2(d) ? 18 * fs : 0) + 32, room = Math.max(0, box.h - over);
    const lay = two => {
      const rows = two ? [[0, 1], [2, 3]] : [range(n)], hs = rows.map(r => Math.max(...r.map(i => h[i]), two ? 0 : bh)), apart = two ? 1 : gap, feet = rows.length * foot + (two ? 8 : 0), u = Math.max(7, Math.min(most, W / (Math.max(...rows.map(r => sum(r.map(i => w[i])) + (r.length - 1) * apart)) + base), (room - feet) / sum(hs)));
      const wide = q => Math.max(...rows.map(r => sum(r.map(i => Math.max(w[i] * u, wordy(d, d.t[i], Math.max(LEAST, 14.5 * fs * q), Math.max(LEAST, 12.5 * fs * q))))) + (r.length - 1) * Math.max(4, apart * u))) + base * u, bare = Math.max(...rows.map(r => sum(r.map(i => w[i] * u)) + (r.length - 1) * Math.max(4, apart * u))) + base * u;
      let q = 1; while (q > LEAST / (14.5 * fs) && wide(q) > Math.max(W, bare) + 1) q -= 0.03;      // the letters get smaller only where words would touch
      const hi = g => sum(hs.map(x => Math.max(x * u, 5 * g))) + feet; let g = Math.min(u, (W - base * u) / (n * 3.3 + (n - 1) * 0.45)); while (g > 8 && hi(g) > room) g -= 0.25;
      return { two, u, g, q, stack: n > 2 && d.t.some(x => x.p.length > 1) && wide(q) > W + 1, high: hi(g), good: u * Math.pow(Math.min(1, q), 1.5) * (wide(q) > W + 4 ? 0.6 : 1) };
    };
    const a = lay(false), b = n === 4 && !d.flow ? lay(true) : a, m = b.good > a.good * 1.15 && b.u > a.u * 0.9 ? b : a, slot = (W - base * m.u - (n - 1) * Math.max(4, 0.4 * m.g)) / n;
    const lg = Math.max(LEAST, d.need ? 17 * fs : Math.min(14.5 * fs, ...range(n).map(i => (Math.max(slot, 3.1 * m.g) - 5) / (chars(all(d, i)) * 0.63 + 1))));
    return Object.assign(m, { lf: Math.max(LEAST, 14.5 * fs * m.q), nf: Math.max(LEAST, 12.5 * fs * m.q), lg });
  }
  const key = d => `<div class="mix-key">${d.need ? '' : `<span><svg viewBox="0 0 20 20" aria-hidden="true">${dot(d.dress, 10, 10, 5.5)}</svg>${{ syrup: 'a scoop of syrup', paint: 'a spoon of blue', juice: 'a glass of juice', laps: 'one lap' }[d.dress]}</span><span><svg viewBox="0 0 20 20" aria-hidden="true">${cell(d.dress, 0, 0)}</svg>${{ syrup: 'a cup of water', paint: 'a cup of white', juice: 'one coin', laps: 'one minute' }[d.dress]}</span>`}</div>`;
  function plate(item, w, box) {
    const d = item.data, fs = TR.ui && TR.ui.fs || 1, n = d.t.length, a = w.a, m = plan(d, box, fs);
    return `<div class="mix ${d.dress}${d.flow ? ' flow' : ''}${line2(d) ? ' two' : ''}${m.two ? ' grid' : ''}${d.t.some(x => x.p.length > 1 && tubes(d, x) * m.u < 15.5 * 0.57 * m.nf) ? ' few' : ''}${m.q < 0.97 ? ' snug' : ''}${m.stack ? ' stack' : ''}" style="--u:${f1(m.u)}px;--g:${f1(m.g)}px;--lf:${f1(m.lf)}px;--lg:${f1(m.lg)}px;--nf:${f1(m.nf)}px;width:${Math.round(box.w)}px">${d.line ? `<p class="mix-line">${TR.esc(d.line)}</p>` : ''}${d.need ? `<p class="mix-need">One glass takes ${d.need.map((k, j) => pile(k, k, j)).join('')}</p>` : ''}`
      + `<div class="mix-shelf" style="min-height:${Math.round(m.high)}px">${d.base ? `<div class="mix-t base"><span class="mix-m"></span><span class="mix-row">${jug(...d.base, { dress: d.dress })}</span><span class="mix-foot"><span class="mix-n">${label(d, d.base)}</span><small>the pot</small></span></div><b class="mix-plus">+</b>` : ''}<div class="mix-all" data-at="row">${range(n).map(i => one(d, i, a)).join('')}</div></div>${key(d)}</div>`;
  }
  const tools = (item, w) => { const d = item.data, D = W(d); return `<div class="mix-tools">${[[UP, D.up, 'up'], [DOWN, D.down, 'down']].map(([g, t, id], k) => `<button class="key" data-do="${id}" aria-pressed="${w.s === k}">${g}<span><b>${t}</b><small>${w.a[k] === null ? w.s === k ? 'tap it above' : 'not yet' : name(d, w.a[k])}</small></span></button>`).join('')}</div>`; };

  /* ---------- the run: poured together, stirred, into equal glasses, and if both ends are right in a row from weak to strong ---------- */
  /** What beats thing j, the nearest first; the right end only if nothing else does by one part in twenty. If there is a choice, one that is told apart without large numbers. */
  function next(d, k, l, j, right) {
    const at = l.indexOf(j), v = i => { const p = all(d, i); return p[0] / p[1]; }, o = (k ? l.slice(0, at).reverse() : l.slice(at + 1)).filter(i => i !== right && (k ? v(i) < 0.95 * v(j) : v(i) > 1.05 * v(j)));
    const easy = o.find(i => !/ about |(?:With|In|For) (?:1[3-9]|[2-9]\d) /.test(beyond(d, k, i, j))); return easy !== undefined ? easy : o.length ? o[0] : right;
  }
  function film(item, a, blank) {
    const d = item.data, l = order(d), v = d.t.map((_, i) => all(d, i)), best = v[l[l.length - 1]], part = i => v[i][0] * best[1] / (v[i][1] * best[0]), marks = blank ? [null, null] : a, steps = [], step = (at, show, t, ok) => steps.push({ at, show, ok: ok !== false, t });
    const right = item.answer, k = a[0] !== right[0] ? 0 : a[1] !== right[1] ? 1 : -1, rival = k < 0 ? -1 : next(d, k, l, a[k], right[k]), pair = k < 0 ? null : [a[k], rival], seen = d.t.map((_, i) => i).filter(i => !pair || pair.includes(i));      // after a miss only two are poured: the marked one and one that beats it, if possible not the right end itself. The rest keeps its secret for the second try
    const mixed = !d.need && (d.base || d.t.some(x => x.p.length > 1 || x.veil)); if (mixed) seen.forEach(i => { const x = d.t[i]; if (d.base || x.p.length > 1 || x.veil) step('t' + i, thing(d, i, markOf(marks, i), 'sum'), 'sum'); });
    if ((d.dress === 'syrup' || d.dress === 'paint') && !d.flow && d.by !== 'coins') seen.forEach(i => step('t' + i, thing(d, i, markOf(marks, i), 'stir', null, part(i)), 'stir'));
    seen.forEach(i => step('t' + i, thing(d, i, markOf(marks, i), 'pour', null, part(i)), d.flow ? 'pour' + i : 'pour'));
    if (pair) { step('t' + a[k], thing(d, a[k], markOf(marks, a[k]), 'glass', 'no', part(a[k])), 'end', false); return { steps, bad: { k, i: rival, j: a[k] } }; }
    step('row', `<div class="mix-sorted">${l.map(i => one(d, i, marks, 'glass', null, part(i))).join('')}</div>`, 'sort'); right.forEach((i, j) => step('t' + i, thing(d, i, j, 'glass', 'ok', part(i)), 'end' + j)); return { steps, bad: null };
  }
  /** Why thing i goes beyond thing j, which was marked: by the plainest step there is. k: 0 = it is stronger, 1 = weaker. A pot goes by what it comes to; that stands under its glass by then. */
  function beyond(d, k, i, j) {
    const [s, c] = all(d, i), [u, v] = all(d, j), D = W(d); if (d.need) return `${cap(name(d, i))}: ${k ? 'only ' : ''}${count(s, D.dot)}. ${cap(name(d, j))}: ${k ? '' : 'only '}${u}.`;
    const coins = d.by === 'coins', cell = coins ? ['coin', 'coins'] : D.cell, dot = d.t.some(x => x.big) ? ['small scoop', 'small scoops'] : D.dot, N = lcm(c / gcd(s, c), v / gcd(u, v)), is = d.dress === 'laps' ? 'In' : coins || d.dress === 'juice' ? 'For' : 'With', a = `${s} ${D.in} ${c}`, b = `${u} ${D.in} ${v}`;
    if (c === v) return `The same ${count(c, cell)}, but ${count(s, dot)}, not ${u}.`;
    if (s === u) return `The same ${count(s, dot)}, but ${is === 'For' ? 'for' : 'in'} ${count(c, cell)}, not ${v}.`;
    if (!coins && !d.t.some(x => x.big)) {
      if (s > u && c < v || s < u && c > v) return `${a} has ${s > u ? 'more' : 'fewer'} ${dot[1]} ${D.in} ${c < v ? 'fewer' : 'more'} ${cell[1]}.`;
      for (const [q, r, t] of [[1, 1, 'one to one'], [1, 2, 'one to two']]) { const x = s * r - c * q, y = u * r - v * q; if (k ? x < 0 && y >= 0 : x > 0 && y <= 0) return `${a} is ${k ? 'below' : 'above'} ${t}, ${b} isn’t.`; }
    }
    if (N <= 40) return `${is} ${count(N, cell)}${is === 'In' ? '' : ' each'}, that is ${count(s * N / c, dot)} against ${u * N / v}.`;
    const T = [10, 20, 50].find(n => Math.round(n * s / c) !== Math.round(n * u / v)) || 100; return `${is} ${T} ${cell[1]}${is === 'In' ? '' : ' each'}, that is about ${Math.round(T * s / c)} ${dot[1]} against ${Math.round(T * u / v)}.`;
  }
  const judge = (item, a) => ({ right: TR.same(a, item.answer) }), low = s => s[0].toLowerCase() + s.slice(1);
  function run(item, a) { const d = item.data, f = film(item, a), D = W(d); return f.bad ? { end: 'breaks', say: beyond(d, f.bad.k, f.bad.i, f.bad.j), steps: f.steps } : { end: 'right', say: `${D.up}: ${name(d, a[0])}. ${D.down}: ${name(d, a[1])}.`, steps: f.steps }; }
  const tell = item => ({ say: item.data.why, steps: film(item, item.answer, true).steps, work: { a: item.answer.slice(), s: 0 } });

  /** “the strongest one”, “the one that costs most”. */
  const whose = (d, k) => { const t = low(k ? W(d).down : W(d).up); return d.need ? `the store that fills ${t}` : /^costs /.test(t) ? `the one that ${t}` : `the ${t} one`; };
  function words(item, w) {
    const d = item.data, D = W(d), full = p => d.need ? `${count(p[0], ['scoop', 'scoops'])}, ${count(p[1], ['cup', 'cups'])}${p.length > 2 ? `, ${count(p[2], ['slice', 'slices'])}` : ''}` : `${count(p[0], D.dot)} ${D.in} ${count(p[1], D.cell)}`;
    return `${d.line ? d.line + ' ' : ''}${d.need ? `One glass takes ${full(d.need)}. ` : ''}${d.base ? `The pot holds ${full(d.base)}. Each jug would be poured into it. ` : ''}${d.flow ? 'Number 1 is the pot. The others go into it one after the other. ' : ''}On the shelf: ${d.t.map((x, i) => `${i + 1}, ${x.veil ? 'a jug nobody saw' : x.p.length > 1 ? `a pot of two poured together, ${x.p.map(full).join(' and ')}` : x.torn ? `${count(x.p[0][0], D.dot)} in ${x.p[0][1]} to ${x.p[0][1] + x.torn} cups, the label is torn` : full(x.p[0])}${x.big ? ', big scoops that hold two small ones each' : ''}${x.coins ? `, ${count(x.coins, ['coin', 'coins'])}` : ''}${x.note ? `, ${x.note}` : ''}`).join('; ')}.${w.a[0] !== null ? ` ${D.up}: number ${w.a[0] + 1}.` : ''}${w.a[1] !== null ? ` ${D.down}: number ${w.a[1] + 1}.` : ''}`;
  }
  function thumb(item, b) {
    const d = item.data, l = order(d), v = d.t.map((_, i) => all(d, i)), best = v[l[l.length - 1]], w = 150 / l.length, full = d.dress === 'syrup' || d.dress === 'paint';
    return `<svg viewBox="0 0 160 72" width="${b.w}" height="${b.h}" class="mix-thumb">${l.map((i, k) => { const p = v[i][0] * best[1] / (v[i][1] * best[0]), h = full ? 40 : 8 + 34 * p, x = 5 + w * (k + 0.5) - 12; return `<rect class="fill ${d.dress}" style="--k:${Math.round(8 + 92 * p)}%" x="${f1(x)}" y="${f1(64 - h)}" width="24" height="${f1(h)}"/><path class="glass" d="M${f1(x - 1.5)} 20V62a3 3 0 0 0 3 3h21a3 3 0 0 0 3-3V20"/>${k === 0 || k === l.length - 1 ? `<path class="tip" d="${k ? `M${f1(x + 12)} 6l6 9h-12Z` : `M${f1(x + 12)} 15l-6-9h12Z`}"/>` : ''}`; }).join('')}</svg>`;
  }

  TR.place({
    id: 'mix', name: 'Mixtures', version: 1, low: 3,
    how: 'Tap one end first (▲, the strongest), then the other (▼, the weakest). A second tap takes a mark back. “Check” pours everything into equal glasses and puts them in a row.',
    levels: ['Same water, same syrup', 'More of everything', 'Half and half', 'Poured together', 'What goes in counts', 'The jug nobody saw'],
    ideas: [], script: {}, DRESS,
    start: () => ({ a: [null, null], s: 0 }), plate, tools, toolsHeight: () => Math.round(50 * Math.max(1, 0.9 * (TR.ui && TR.ui.fs || 1))) + 8,
    tap(item, w, id) {
      if (id === 'up' || id === 'down') { const s = id === 'up' ? 0 : 1; return w.s === s ? w : { a: w.a, s }; } const m = /^t(\d)$/.exec(id); if (!m || !item.data.t[+m[1]]) return w;
      const i = +m[1], a = w.a.slice(), s = w.s; if (a[s] === i) { a[s] = null; return { a, s }; } a[s] = i; if (a[1 - s] === i) a[1 - s] = null; return { a, s: a[1 - s] === null ? 1 - s : s };
    },
    main: (item, w) => ({ label: 'Check', ready: w.a[0] !== null && w.a[1] !== null, final: true, why: `${w.a[0] === null && w.a[1] === null ? 'First' : 'Now'} tap ${whose(item.data, w.a[0] === null ? 0 : 1)}.` }),
    value: (item, w) => w.a.slice(), fill: (item, a) => ({ a: a.slice(), s: 0 }), judge, run, tell,
    refuted: (item, a) => { if (judge(item, a).right || a.includes(null)) return null; const f = film(item, a); return { at: 't' + f.bad.i }; },
    why: item => item.data.why, words, thumb,
    keys: item => Object.assign({ ArrowUp: 'up', ArrowDown: 'down' }, Object.fromEntries(item.data.t.map((_, i) => [i + 1, 't' + i]))),
    looks: item => [{ a: [0, null], s: 1 }]
  });
  TR.places.mix.M = { all, cmp, order, ends, name, gcd, lcm, count, beyond, film };
})();
