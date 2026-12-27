/* Crack the lock: cut a key. Every tooth has a height, the lock answers every key, and one key opens it.

   item.data = { look: [lock, colour, ring of the keys], lock: 'fit' | 'high' | 'steps', n: teeth, h: tallest height, code: the key that opens it,
                 rows: keys that have been tried already: [{ k: [heights], a: what the lock said, or null if the answer is torn off }],
                 keys: how many the player may cut, fact: null | 'once' | 'all' | 'mirror' (printed on the lock), liar: number of the row whose answer is wrong, or null,
                 note: true if every key of the rows fitted all that was known before it, heap: the answers of the rows in order of size, if the tags fell off, good: keys of the player that settle it (without the last one), why, win }
   What the lock says:  fit: so many teeth are right · high: so many teeth are too high · steps: all teeth together are so many steps too high or too low
   answer = the key, [heights]
   work   = { k: the key being cut, null = not yet, i: the tooth that is cut next, own: [keys tried by the player], more: extra keys, won: true = it is open, fresh, fixed }
   Every key goes through the main button. It is final if it opens the lock or if it is the last one.
   A lock can open by luck, while several keys could still have been the right one. run() then hands back luck: { left: so many keys were possible, sure: true if the
   keys that were left would have been enough in any case }. Such an opening is a solved puzzle, but not one that was known the first time (item screen). */
(function () {
  'use strict';
  const TR = globalThis.TR, D = it => it.data, same = (a, b) => { if (!a || !b || a.length !== b.length) return false; for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false; return true; }, f1 = n => +n.toFixed(1), seq = n => Array.from({ length: n }, (_, i) => i);

  /* ---------- what a lock says, what may be a key ---------- */
  const SAY = {
    fit: (k, c) => { let n = 0; for (let i = 0; i < c.length; i++) if (k[i] === c[i]) n++; return n; },
    high: (k, c) => { let n = 0; for (let i = 0; i < c.length; i++) if (k[i] > c[i]) n++; return n; },
    steps: (k, c) => { let n = 0; for (let i = 0; i < c.length; i++) n += Math.abs(k[i] - c[i]); return n; }
  };
  const says = (d, k, c) => SAY[d.lock](k, c || d.code);
  const FACT = {
    once: c => new Set(c).size === c.length, all: (c, h) => new Set(c).size === h, mirror: c => c.every((v, i) => v === c[c.length - 1 - i])
  };
  const books = new Map();
  /** Every key there is with n teeth and h heights. */
  const every = (n, h) => { const key = n + '/' + h; let l = books.get(key); if (!l) { l = [[]]; for (let i = 0; i < n; i++) l = l.flatMap(c => seq(h).map(v => c.concat(v + 1))); books.set(key, l); } return l; };
  /** Every key the lock could have, going by what is printed on it. */
  const could = d => { const l = every(d.n, d.h); return d.fact ? l.filter(c => FACT[d.fact](c, d.h)) : l; };
  /** What the torn-off answers were if every key of the note fitted all before it: the next key tells. null: the last one. */
  const torn = (d, i) => i + 1 < d.rows.length ? says(d, d.rows[i].k, d.rows[i + 1].k) : null;
  /** The answers of the rack in order of size, if c were the key. */
  const pile = (d, c) => d.rows.map(r => says(d, r.k, c)).sort((a, b) => a - b);
  /** The first row that can't be if this were the key, or -1. For a lock that lied once: the second answer that would be wrong, or 'none' if no answer would be; 'heap': other tags; 'fact': against what is printed. */
  function against(d, c, own) {
    const rows = d.rows, wrong = [];
    const been = rows.findIndex(r => same(r.k, c)); if (been >= 0 && d.liar === null && !d.note) return been;      // it hangs there, so it did not open
    if (d.heap) { if (!same(pile(d, c), d.heap)) return 'heap'; }
    else     for (let i = 0; i < rows.length; i++) {
      if (d.note) { for (let j = i + 1; j < rows.length; j++) if (says(d, rows[i].k, rows[j].k) !== says(d, rows[i].k, c)) return i; if (same(rows[i].k, c)) return i; continue; }
      if (says(d, rows[i].k, c) !== rows[i].a) { if (d.liar === null) return i; wrong.push(i); if (wrong.length > 1) return i; }
    }
    if (d.liar !== null && been >= 0) return been; if (d.liar !== null && !wrong.length) return 'none';
    for (let i = 0; i < (own || []).length; i++) if (same(own[i], c) || says(d, own[i], c) !== says(d, own[i])) return rows.length + i;
    return d.fact && !FACT[d.fact](c, d.h) ? 'fact' : -1;
  }
  /** Every key that still fits everything. */
  const left = (d, own) => could(d).filter(c => against(d, c, own) === -1);
  const keysLeft = (it, w) => D(it).keys + (w.more || 0) - w.own.length;

  /* ---------- pictures ---------- */
  const X0 = 40;      // where the teeth begin
  /** The end one holds a key by, with a hole for its number. */
  const ring = (d, x, y, R) => ({ 1: `<rect class="code-bow" x="${f1(x - R)}" y="${f1(y - R)}" width="${f1(2 * R)}" height="${f1(2 * R)}" rx="${f1(R * 0.34)}"/>`, 2: `<path class="code-bow" d="M${f1(x)} ${f1(y - R)}${[[0.92, 0.4], [0.58, 1.2], [-0.58, 1.2], [-0.92, 0.4]].map(([a, b]) => `L${f1(x + a * R * 1.05)} ${f1(y - R + b * R + (b > 1 ? R * 0.8 : R * 0.3))}`).join('')}Z"/>` }[d.look[2]] || `<circle class="code-bow" cx="${f1(x)}" cy="${f1(y)}" r="${f1(R)}"/>`) + `<circle class="code-hole" cx="${f1(x)}" cy="${f1(d.look[2] === 2 ? y + R * 0.06 : y)}" r="${f1(R * 0.68)}"/>`;
  /** A key lying on its side. o: { cw: width of a tooth, H: height, no: its number, hit: [1 = counted, 0 = not], way: what stands on the teeth instead of their heights, cls } */
  function key(d, k, o) {
    const { cw, H } = o, low = Math.min(17, H * 0.5), step = (H - 2 - low) / Math.max(1, d.h - 1), R = Math.min(H * 0.44, 14.5), y0 = H - 1, cy = H - R - 1, fs = f1(Math.min(15.500, low - 1.500)), s = [];
    k.forEach((v, i) => {
      const x = X0 + i * cw, t = v ? y0 - low - step * (v - 1) : y0 - low, c = Math.min(2.500, step * 0.6), mark = o.hit ? o.hit[i] ? ' code-same' : ' code-other' : '';
      s.push(`<path class="code-tooth${mark}" d="M${f1(x)} ${y0}V${f1(t + c)}L${f1(x + c)} ${f1(t)}H${f1(x + cw - c)}L${f1(x + cw)} ${f1(t + c)}V${y0}Z"/>`);
      if (i) s.push(`<path class="code-cut" d="M${f1(x)} ${y0 - 1}V${f1(y0 - low + 1)}"/>`);
      s.push(`<text class="code-n${mark}" x="${f1(x + cw / 2)}" y="${f1(y0 - low * 0.26)}" text-anchor="middle" font-size="${fs}" font-weight="800">${o.way ? o.way[i] : v || ''}</text>`);
    });
    return `<svg class="code-key ${o.cls || ''}" viewBox="0 0 ${X0 + k.length * cw} ${H}" width="${X0 + k.length * cw}" height="${H}" aria-hidden="true"><path class="code-neck" d="M${f1(R)} ${f1(y0 - 9)}H${X0 + 1}V${y0 - 2}H${f1(R)}Z"/>${ring(d, R + 1, cy, R)}<text class="code-no" x="${f1(R + 1)}" y="${f1(cy + 4)}" text-anchor="middle" font-size="11.500" font-weight="700">${o.no || ''}</text>${s.join('')}</svg>`;
  }
  const FACE = {
    wait: '<circle class="code-eye" cx="38" cy="58" r="3.500"/><circle class="code-eye" cx="62" cy="58" r="3.500"/>', no: '<path d="M32 58h11M57 58h11"/>', yes: '<path d="M32 60q6-9 12 0M56 60q6-9 12 0"/>',
    look: '<circle class="code-eye" cx="38" cy="61" r="3.500"/><circle class="code-eye" cx="62" cy="61" r="3.500"/><path d="M33 52h9M58 52h9"/>', sly: '<circle class="code-eye" cx="43" cy="58" r="3.300"/><circle class="code-eye" cx="67" cy="58" r="3.300"/><path d="M32 51l11 2.500M59 53l11-2.500"/>'
  };
  const BODY = ['<rect x="16" y="42" width="68" height="54" rx="12"/>', '<circle cx="50" cy="66" r="32"/>', '<path d="M18 44h64v26c0 16-14 24-32 28-18-4-32-12-32-28Z"/>', '<path d="M22 42h56l7 14-7 40H22l-7-40Z"/>'], BOW = ['M30 44V28a20 20 0 0 1 40 0V44', 'M33 40V26a17 17 0 0 1 34 0V40', 'M32 45V24h36V45', 'M34 43V22a16 16 0 0 1 32 0V43'];
  /** The lock. mood: 'wait' | 'look' (a key has just been in it) | 'no' (stays shut) | 'yes' (open) | 'sly' (it lied once) */
  function lock(d, mood, go) {
    const [b, c] = d.look, open = mood === 'yes', mouth = open ? '<path class="code-mouth" d="M39 71q11 17 22 0Z"/>' : '<path class="code-mouth" d="M50 67a5.500 5.500 0 0 1 3.200 10l2 9h-10.400l2-9a5.500 5.500 0 0 1 3.200-10Z"/>';
    return `<svg class="code-lock${go ? ' code-go' : ''} code-${mood}" viewBox="4 -9 92 110" style="--lc:var(--c${c})" aria-hidden="true"><g class="code-shackle"><path d="${BOW[b]}"/></g>${open ? '<path class="code-rays" d="M8 20l8 6M92 20l-8 6M20 2l5 7M80 2l-5 7"/>' : ''}<g class="code-body">${BODY[b].replace('/>', ' class="code-base"/>')}${BODY[b].replace('/>', ' class="code-skin"/>')}${b === 0 ? '<path class="code-thin" d="M22 90h56"/>' : b === 3 ? '<path class="code-thin" d="M21 88h58"/>' : ''}<g class="code-face">${FACE[mood]}${mouth}</g></g></svg>`;
  }
  const num = n => ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen'][n] || String(n);
  /* The lock speaks for itself: what its number means, and what is printed on it. */
  const RULE = { fit: 'I count the right teeth.', high: 'I count the teeth that are too high.', steps: 'I add up how many steps each tooth is off.' };
  const PRINT = { once: () => 'No height comes twice.', all: d => `All ${num(d.h)} heights are in it.`, mirror: () => 'My key is the same from both ends.' };
  const big = s => s[0].toUpperCase() + s.slice(1);
  const and = l => l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' and ' + l[l.length - 1];
  const MISS = { once: 'a height comes twice', all: 'a height is missing', mirror: 'its halves don’t match' }, NTH = ['', 'first', 'first two', 'first three', 'first four', 'first five', 'first six'];
  /** The last key of the player, if what stood there before it already said that it can't be the one: { i: the row that says so, if it is one row, say }. Said without blame: it may have been the best question. Where there is one key only it was an answer and not a question, and the run has said why. */
  function vain(d, w) {
    const n = w.own.length; if (!n || w.won || d.keys < 2 || d.note || d.heap || d.liar !== null) return null; const i = against(d, w.own[n - 1], w.own.slice(0, n - 1)); if (i === -1) return null;
    return { i: i === 'fact' ? null : i, say: `Key ${d.rows.length + n} could ask, not open: ${i === 'fact' ? MISS[d.fact] : 'see key\u00a0' + (i + 1)}.` };
  }
  const speech = (d, w) => { const v = vain(d, w), small = v ? v.say : d.note || d.heap ? RULE[d.lock] : ''; return (d.heap ? `<p>My tags fell off: <b>${and(d.heap)}</b>. Which belongs where?</p>` : d.note ? `<p>My answers are torn off. Each new key was still possible after them.</p>` : `<p>${RULE[d.lock]}</p>`) + (d.fact ? `<p><b>${PRINT[d.fact](d)}</b></p>` : '') + (d.liar !== null ? `<p><b>One of my ${NTH[d.rows.length]} answers is a lie.</b></p>` : '') + (small ? `<p class="code-small">${small}</p>` : ''); };
  const UNIT = { fit: 'right', high: 'too high', steps: 'steps off' }, ONE = { steps: 'step off' };
  const TICK = '<svg viewBox="0 0 24 24" class="code-tick" aria-hidden="true"><path d="m5 13 5 5L19 7"/></svg>';
  /** The tag beside a key. o: { mark: 'ok' | 'no', was: what it would say, if that is something else, lie: true } */
  const tag = (d, a, o) => `<span class="code-tag${a === null ? ' code-torn' : ''}${o && o.lie ? ' code-lie' : ''}">${a === null ? '?' : a === 'open' ? 'open' : a}</span>` + (o && o.was !== undefined ? `<em>${o.was}</em>` : o && o.mark === 'ok' ? TICK : '');

  /* ---------- the plate ---------- */
  function layout(d, w, box) {
    const n = d.rows.length + Math.max(1, d.keys + (w.more || 0), w.own.length + 1), tall = box.h > 330, W = Math.min(box.w, 470), cw = TR.clamp((Math.min(W, 380) - X0 - 62) / d.n, 28, 58), long = d.note || d.heap, most = tall ? 42 : 34;
    const slim = W < 300, few = slim && long ? 20 : 22, head = slim && long ? Math.max(84, Math.min(112, box.h - 29 - n * few)) : long ? TR.clamp(box.h * 0.31, 84, box.w > 480 ? 150 : 126) : Math.max(58, box.h * 0.25, Math.min(160, box.h * 0.42, box.h - 27 - n * most)), rh = TR.clamp((box.h - head - 29) / n, few, most);      // a long speech needs the width, else the lock gets what the rack leaves
    return { W: Math.floor(W), cw: Math.floor(cw), rh: f1(rh), H: f1(Math.min(rh - 3, 34)), head: Math.floor(head), slim, lock: Math.floor(slim ? Math.min(long ? 58 : 74, head * 0.84) : head * 0.84), h: Math.floor(head + 27 + rh * n + 2) };      // in a box that is too small it gets taller, the preview scales it down
  }
  const line = (d, k, no, t, L, o) => `${key(d, k, Object.assign({ cw: L.cw, H: L.H, no }, o))}<span class="code-ans">${t}</span>`;
  const rowOf = (d, w, i) => i < d.rows.length ? d.rows[i] : { k: w.own[i - d.rows.length], a: says(d, w.own[i - d.rows.length]) };
  const cap = (d, l) => l > 1 ? `You have <b>${l}</b> keys.` : l === 1 ? d.keys > 1 ? '<b>1</b> key left.' : 'You have <b>1</b> key.' : 'No keys left.';
  const mood = (d, w) => w.won ? 'yes' : w.fresh ? 'look' : d.liar !== null ? 'sly' : 'wait';
  let last = { cw: 52, H: 30, rh: 34 };      // run() gets no box: it draws as big as the plate did
  function plate(it, w, box) {
    const d = D(it), L = layout(d, w, box), n = d.rows.length, l = keysLeft(it, w), v = vain(d, w); last = L;
    const rows = seq(n + w.own.length).map(i => { const r = rowOf(d, w, i); return `<div class="code-row${i >= n ? ' code-own' : ''}${w.fresh && i === n + w.own.length - 1 ? ' code-new' : ''}${v && v.i === i ? ' code-see' : ''}" data-at="r${i}" data-k="r${i}">${line(d, r.k, i + 1, tag(d, w.won ? says(d, r.k) : r.a), L, w.won ? { hit: hits(d, d.code, r.k) } : {})}</div>`; });
    if (w.won) rows.push(`<div class="code-row" data-at="new">${line(d, w.k, n + w.own.length + 1, tag(d, 'open'), L, { hit: w.k.map(() => 1) })}</div>`);
    else for (let j = 0; j < Math.max(1, l); j++) { const no = n + w.own.length + j + 1; rows.push(`<div class="code-row code-blank${l < 1 ? ' code-dim' : ''}" data-at="${j ? 'b' + j : 'new'}" data-k="r${no - 1}"><svg class="code-key" viewBox="0 0 ${X0 + d.n * L.cw} ${L.H}" width="${X0 + d.n * L.cw}" height="${L.H}" aria-hidden="true"><circle class="code-ghost" cx="${f1(Math.min(L.H * 0.44, 14.5) + 1)}" cy="${f1(L.H - Math.min(L.H * 0.44, 14.5) - 1)}" r="${f1(Math.min(L.H * 0.44, 14.5) - 1)}"/><path class="code-ghost" d="M${X0} ${L.H - 2}V${f1(L.H - Math.min(17, L.H * 0.5))}H${X0 + d.n * L.cw - 1}V${L.H - 2}Z"/></svg><span class="code-ans"></span></div>`); }
    return `<div class="code${L.slim ? ' code-slim' : ''}" style="width:${L.W}px;height:${L.h}px;--rh:${L.rh}px;--rack:${X0 + d.n * L.cw + 60}px;--head:${L.head}px;--lock:${L.lock}px"><div class="code-top"><div class="code-face0" data-at="lock">${lock(d, mood(d, w), w.fresh)}</div><div class="code-says" data-at="says">${speech(d, w)}</div></div>`
      + `<div class="code-rack"><div class="code-head"><span data-at="cap">${w.won ? 'It opens.' : cap(d, l)}</span><span class="code-unit">${UNIT[d.lock]}</span></div>${rows.join('')}</div></div>`;
  }

  /* ---------- the lower part: the key that is being cut, and the heights ---------- */
  function tools(it, w, box) {
    const d = D(it), W = Math.min(box && box.w || 366, 470), cw = Math.max(44, Math.floor(TR.clamp((Math.min(W, 380) - X0 - 62) / d.n, 40, 58))), H = 46, low = 20, step = (H - 4 - low) / Math.max(1, d.h - 1), done = !w.k.includes(null) && tried(d, w);
    const teeth = w.k.map((v, i) => `<button class="code-cell${i === w.i ? ' code-now' : ''}${done ? ' code-old' : ''}" data-do="t${i}" aria-label="tooth ${i + 1}: ${v ? 'height ' + v : 'not cut yet'}" aria-pressed="${i === w.i}"><span class="code-bar${v ? '' : ' code-none'}" style="height:${f1(v ? low + step * (v - 1) : low)}px">${v || ''}</span></button>`).join('');
    const cuts = seq(d.h).map(v => `<button class="key code-cutkey" data-do="h${v + 1}" aria-label="height ${v + 1}"><span class="code-bar" style="height:${f1(11 + 17 * v / Math.max(1, d.h - 1))}px"></span><b>${v + 1}</b></button>`).join('');
    return `<div class="code-cutter" style="--cw:${cw}px;width:${X0 + d.n * cw + 60}px"><svg class="code-ring" viewBox="0 0 40 50" width="40" height="50" aria-hidden="true"><path class="code-neck" d="M20 36h21v9H20Z"/>${ring(d, 17, 33, 15)}</svg>${teeth}</div><div class="code-heights">${cuts}</div>`;
  }

  /* ---------- taps ---------- */
  const put = (w, o) => { const n = Object.assign({}, w, o); delete n.fresh; delete n.fixed; return n; };
  const start = it => ({ k: seq(D(it).n).map(() => null), i: 0, own: [] });
  const tried = (d, w) => d.rows.some(r => same(r.k, w.k)) || w.own.some(k => same(k, w.k));
  function tap(it, w, id) {
    const d = D(it), v = +id.slice(1);
    if (id === 'main') return keysLeft(it, w) < 1 || w.k.includes(null) || tried(d, w) ? w : Object.assign(put(w, { own: w.own.concat([w.k]), i: 0 }), { fresh: true, fixed: true });
    if (/^t\d$/.test(id)) return v < d.n && v !== w.i ? put(w, { i: v }) : w;
    if (id === 'left' || id === 'right') return put(w, { i: (w.i + (id === 'left' ? d.n - 1 : 1)) % d.n });
    if (/^h\d$/.test(id) && v >= 1 && v <= d.h) {
      const k = w.k.slice(); k[w.i] = v; let i = w.i; do i = (i + 1) % d.n; while (k.includes(null) && k[i] !== null);
      return put(w, { k, i });
    }
    return w;
  }
  function main(it, w) {
    const d = D(it), full = !w.k.includes(null), old = full && tried(d, w);
    return { label: 'Try it', ready: full && !old, final: full && (same(w.k, d.code) || keysLeft(it, w) <= 1), why: !full ? 'Cut every tooth first: tap a height.' : old ? 'That key has been tried. Change a tooth.' : undefined };
  }
  function keys(it) { const m = { ArrowLeft: 'left', ArrowRight: 'right' }; for (let v = 1; v <= D(it).h; v++) m[v] = 'h' + v; return m; }
  const value = (it, w) => w.k, judge = (it, a) => ({ right: same(a, D(it).code) });
  const fill = (it, a) => ({ k: a.slice(), i: 0, own: D(it).good.slice(0, Math.max(0, D(it).keys - 1)) });

  /* ---------- the run: the key is held against every answer ---------- */
  const hits = (d, a, k) => k.map((v, i) => (d.lock === 'high' ? v > a[i] : v === a[i]) ? 1 : 0), apart = (d, a, k) => d.lock === 'steps' ? k.map((v, i) => v === a[i] ? '0' : v > a[i] ? '−' + (v - a[i]) : '+' + (a[i] - v)) : null;      // what is counted, or how far every tooth would have to go
  const unit = (d, n) => `${n} ${n === 1 && ONE[d.lock] || UNIT[d.lock]}`;
  /** One row held against the key a. */
  function held(d, w, a, i, o) {
    const r = rowOf(d, w, i), would = says(d, r.k, a), given = i < d.rows.length;
    return { at: 'r' + i, show: line(d, r.k, i + 1, tag(d, o && o.fill && r.a === null ? would : r.a, Object.assign({ mark: o && o.plain ? null : 'ok' }, o && o.was !== undefined ? { was: o.was } : {}, o && o.lie ? { lie: true } : {})), last, { hit: hits(d, a, r.k), way: apart(d, a, r.k) }), ok: !(o && o.bad), t: 'r' + i, given };
  }
  const lie = (d, c) => d.rows.findIndex(r => says(d, r.k, c) !== r.a);
  function rows(d, w, a, upto, plain) {      // everything that fits, one after the other
    return seq(upto).map(i => { const r = rowOf(d, w, i), would = says(d, r.k, a), off = i < d.rows.length && d.liar !== null && would !== r.a; return held(d, w, a, i, { fill: true, was: off ? would : undefined, lie: off, plain }); });
  }
  const opens = (it, w, a) => { const d = D(it), n = d.rows.length + w.own.length; return [{ at: 'new', show: line(d, a, n + 1, tag(d, 'open'), last, { hit: a.map(() => 1) }), ok: true, t: 'z' }, { at: 'lock', show: lock(d, 'yes', true), ok: true, t: 'z' }, { at: 'cap', show: 'It opens.', ok: true, t: 'z' }]; };
  /** Why this can't be the key: { i: the row, say } or null if it fits everything. */
  function broke(d, w, a) {
    const i = against(d, a, w.own); if (i === -1) return null;
    if (i === 'none') return { i: d.rows.length - 1, say: 'Then no answer would be a lie. But one is.' };
    if (i === 'heap') { const l = pile(d, a), n = v => l.filter(x => x === v).length, m = v => d.heap.filter(x => x === v).length, v = d.heap.find(v => m(v) > n(v)); return { i, say: n(v) ? `Then only ${num(n(v))} of the tags would say ${v}, not ${num(m(v))}.` : `Then no tag would say ${v}. But ${m(v) > 1 ? num(m(v)) + ' do' : 'one does'}.` }; }
    if (i === 'fact') return { i: 'fact', say: { once: 'It fits the answers. But a height comes twice.', all: 'It fits the answers. But a height is missing.', mirror: 'It fits the answers. But it isn’t the same from both ends.' }[d.fact] };
    const r = rowOf(d, w, i), would = says(d, r.k, a);
    if (i < d.rows.length && same(r.k, a)) return { i, say: `Key ${i + 1} has been tried. It didn’t open.` };
    if (d.note && i < d.rows.length) {
      const j = d.rows.findIndex((q, j) => j > i && says(d, r.k, q.k) !== would); return { i, j, say: `Key ${i + 1} would get ${would}. But key ${j + 1} shows that it got ${says(d, r.k, d.rows[j].k)}.` };
    }
    if (d.liar !== null && i < d.rows.length) return { i, first: lie(d, a), say: `Then keys ${lie(d, a) + 1} and ${i + 1} would both be lies. Only one is.` };
    return { i, say: `If this were it, key ${i + 1} would get ${would}, not ${r.a}.` };
  }
  /** How many keys could still have been the right one when this one went in, and whether the keys that were left would have been enough whatever the lock had said. */
  function chance(it, w) {
    const d = D(it), P = TR.places.code, l = left(d, w.own), m = keysLeft(it, w); if (l.length < 2) return null; if (m < 2) return { left: l.length, sure: false };
    const b = P.book(d), I = l.map(k => P.at(d, k)); return { left: l.length, sure: P.split(b, I, P.at(d, d.code)).every(x => P.sure(b, x, m - 1) >= 0) };
  }
  function run(it, a, w) {
    const d = D(it), n = d.rows.length + w.own.length;
    if (judge(it, a).right) { const c = chance(it, w); return Object.assign({ end: 'right', say: c ? `Open! ${big(num(c.left))} keys could still have been it.` : d.win, steps: rows(d, w, a, n).concat(opens(it, w, a)), work: put(w, { won: true }) }, c ? { luck: c } : {}); }
    const b = broke(d, w, a), next = () => put(w, { own: w.own.concat([a]), more: (w.more || 0) + 1, i: 0 }), mine = says(d, a);
    if (b) {
      const steps = b.i === 'fact' || b.i === 'heap' ? rows(d, w, a, n, b.i === 'heap').concat([{ at: 'says', show: speech(d, w).replace(/<b>/, '<b class="code-broken">'), ok: false, t: 'x' }, { at: 'lock', show: lock(d, 'no', true), ok: false, t: 'x' }]) : rows(d, w, a, b.i);
      if (b.i !== 'fact' && b.i !== 'heap') { const r = rowOf(d, w, b.i), would = says(d, r.k, a); steps.push(Object.assign(held(d, w, a, b.i, { bad: true, was: would, fill: false }), { t: 'x' }), { at: 'lock', show: lock(d, 'no', true), ok: false, t: 'x' }); }
      return { end: 'breaks', say: b.say, steps, work: next() };
    }
    const m = left(d, w.own).length;                                              // it fitted, and so did others: that is what a question would have been for
    return { end: 'breaks', say: `It fits everything, but so ${m > 2 ? `did ${num(m - 1)} other keys` : 'did another key'}.`, steps: rows(d, w, a, n).concat([{ at: 'new', show: line(d, a, n + 1, tag(d, mine), last, {}), ok: false, t: 'x' }, { at: 'lock', show: lock(d, 'no', true), ok: false, t: 'x' }]), work: next() };
  }
  function tell(it) { const d = D(it), w = Object.assign(fill(it, it.answer), {}), n = d.rows.length + w.own.length; return { say: d.why, steps: rows(d, w, d.code, n).concat(opens(it, w, d.code)), work: put(w, { won: true }) }; }
  function refuted(it, a, w) { if (judge(it, a).right || a.includes(null)) return null; const d = D(it), i = against(d, a, (w || fill(it, a)).own); return i === -1 ? null : { at: i === 'none' ? 'r' + (d.rows.length - 1) : i === 'fact' || i === 'heap' ? 'says' : 'r' + i }; }
  /** For the log: how good each key of the player was as a question, against the best one there was. */
  function tests(it, w) {
    const d = D(it), out = [], pool = every(d.n, d.h), rate = (l, k) => { const by = {}; for (const c of l) { const v = says(d, k, c); by[v] = (by[v] || 0) + 1; } let s = 0; for (const v in by) s += by[v] * by[v]; return 1 - s / (l.length * l.length); };
    w.own.forEach((k, i) => { const l = left(d, w.own.slice(0, i)); if (l.length < 2) return out.push(1); let best = 0; for (const q of pool) { const v = rate(l, q); if (v > best) best = v; } out.push(best > 0 ? +(rate(l, k) / best).toFixed(2) : 0); });
    return out;
  }

  /* ---------- words, small picture ---------- */
  const plain = s => s.replace(/<\/p><p[^>]*>/g, ' ').replace(/<[^>]+>/g, '');
  function words(it, w) {
    const d = D(it), n = d.rows.length;
    return `A lock. Its key has ${d.n} teeth, each with a height from 1 to ${d.h}. The lock: ${plain(speech(d, w))} ` + (n + w.own.length ? seq(n + w.own.length).map(i => { const r = rowOf(d, w, i); return `Key ${i + 1}${i >= n ? ', yours' : ''}: ${r.k.join(', ')}: ${r.a === null ? 'answer torn off' : unit(d, r.a)}`; }).join('. ') : 'No key has been tried yet') + `. ${keysLeft(it, w)} left. The key being cut: ${w.k.map(v => v || 'empty').join(', ')}.`;
  }
  /** On the card at the end of a round: the lock answers the keys of the rack one after the other. */
  const demo = it => { const d = D(it); return d.rows.map((r, i) => ({ at: 'r' + i, show: line(d, r.k, i + 1, '', last, {}), ok: true, t: 0 })).concat(d.rows.map((r, i) => ({ at: 'r' + i, show: line(d, r.k, i + 1, tag(d, r.a), last, {}), ok: true, t: i + 1 }))); };
  function thumb(it, box) {
    const d = D(it), cw = Math.min(26, 84 / d.n);
    return `<svg viewBox="0 0 160 72" width="${box.w}" height="${box.h}">${lock(d, 'yes').replace('<svg ', '<svg x="-2" y="2" width="58" height="68" ')}${key(d, d.code, { cw, H: 30 }).replace('<svg ', `<svg x="${f1(58 + (100 - 40 - d.n * cw) / 2)}" y="24" `)}</svg>`;
  }
  /** States the fit test should look at: all keys tried but one, and the longest rack after a miss. */
  function looks(it) {
    const d = D(it), l = every(d.n, d.h).filter(k => !same(k, d.code) && !d.rows.some(r => same(r.k, k))), own = l.slice(0, d.keys - 1);
    return [{ k: l[l.length - 1], i: 0, own }, { k: l[l.length - 1], i: d.n - 1, own: l.slice(0, d.keys), more: 1 }, { k: l[l.length - 1], i: d.n - 1, own: l.slice(0, d.keys + 1), more: 2, fresh: true }];
  }

  TR.place({
    id: 'code', name: 'Crack the lock', version: 1,
    how: 'Cut a key: tap a height for each tooth, then tap “Try it”. The lock answers every key, and the answers stay on the rack. Keys that were tried before hang there already. How many keys you may cut stands above them.',
    levels: ['Wrong keys tell a lot', 'Two answers together', 'Your own keys', 'What is printed on it', 'A key that can’t be it', 'Torn notes and a lie'],
    ideas: [], script: {}, controls: () => null,
    start, plate, tools, tap, main, value, fill, judge, keys, run, tell, refuted, tests, looks, words, demo, thumb,
    toolsHeight: () => 106, why: it => D(it).why,
    /* for the ideas and the tests */
    C: { SAY, says, FACT, every, could, torn, pile, against, left, keysLeft, rowOf, broke, tried, unit, num, PRINT, RULE }
  });
})();
